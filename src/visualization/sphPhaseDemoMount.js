import { SPH_ENVIRONMENT_CONTROL_DEFAULTS, sphEnvironmentOptionsFromControls } from '../runtime/sphEnvironmentControls.js';
import { buildBrowserIceConfiguration } from '../services/peerIceConfig.js';
import {
  SPH_SCENE_BACKGROUND_COLOR_DEFAULT,
  SPH_SCENE_LIGHTING_MODE_DARK_LAB,
  SPH_SCENE_LIGHTING_MODE_DEFAULT,
  SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
  SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
  SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
  SPH_RESIDENT_SURFACE_DRAW_OVERLAY_MODE_DEFAULT,
  ULG_WORKER_LANE_NATIVE_SURFACE_PRESENTATION_SOURCE_SCHEMA,
  compactPageVisibleGpuReadbackTelemetry,
  createSphPhaseScene,
  inspectExactSphSpatialGasPressureAuthorityImport,
  normalizeSphSceneBackgroundColorHex,
  normalizeSphSceneLightingMode,
  normalizeResidentSurfaceDrawOverlayMode,
  normalizeSphRendererBackend,
  resolveOpticalSurfaceVisibility,
  resolveSphSchroederHierarchyContactAdmission
} from './sphPhaseScene.js';
import { ELEMENT_MATERIAL_OPTIONS, MATERIAL_OPTIONS } from './sphMaterialOptions.js';
import {
  createSphPresentationCadenceTracker,
  installSphDashboardCadenceLifecycle,
  readVisiblePresentationObservation,
  resetSphDashboardFrameCounters,
  sampleSphDashboardFrameCounters,
  sphDashboardCadenceText
} from './sphPresentationCadence.js';
import {
  createSphPhaseDemo,
  gasPressureSummary,
  gasPressureSummaryFromResidentReaction,
  phaseMassSummary
} from '../runtime/sphPhaseDemo.js';
import { createSphPhaseViewState } from '../runtime/sphPhaseViewState.js';
import {
  SCHROEDER_DYNAMIC_LAW_ROUTING_DEFAULT_POLICY,
  SCHROEDER_DYNAMIC_LAW_ROUTING_POLICIES,
  SCHROEDER_DYNAMIC_LAW_ROUTING_POLICY_AUTHORITATIVE,
  SCHROEDER_DYNAMIC_LAW_ROUTING_POLICY_DISABLED,
  exactSchroederDynamicLawRoutingPolicy
} from '../runtime/sph/schroederDynamicLawRoutingContract.js';
import {
  buildUlgSphMlsMpmRemoteSeedTaskGraph,
  ensurePeerComputeResidentAuthorityHost,
  refreshUlgSphMlsMpmHotBuffersFromCompactSnapshot,
  summarizePeerComputeResidentAuthorityHost
} from '../runtime/peercomputeBrowserResidentHost.js';
import {
  ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES,
  normalizePeerComputeRenderOwnershipMode,
  resolvePeerComputeRenderOwnershipPolicy
} from '../runtime/peercomputeRenderOwnershipPolicy.js';
import {
  ULG_WORKER_LANE_COMPUTE_MANAGER_COMPLETION_SCHEMA,
  ULG_WORKER_OFFSCREEN_COMMITTED_RESIDENT_SCHEDULE_PRESENTATION_SCHEMA,
  resolveUlgWorkerOffscreenPresentationCapability
} from './offscreenPresentationBridge.js';
import {
  SPH_COLD_START_CACHE_SCHEMA,
  SPH_COLD_START_CACHE_STORAGE_KEY,
  SPH_GPU_WARMUP_CACHE_SCHEMA,
  SPH_PRODUCT_REUSE_RECORD_SCHEMA,
  SPH_STATIC_TABLE_CACHE_BUNDLE_SCHEMA,
  SPH_STATIC_TABLE_CACHE_STORAGE_KEY,
  SPH_STATIC_TABLE_CACHE_UPDATE_SCHEMA,
  SPH_TABLE_CACHE_RECORD_SCHEMA,
  createSphStaticTableCacheUpdate,
  emptySphColdStartCache,
  parseSphColdStartCacheSnapshot,
  parseSphStaticTableCacheSnapshot,
  rehydrateSphStaticTableBundle,
  sphStaticTableInputsFromScene
} from '../runtime/sph/sphColdStartCache.js';
import {
  applySphLocalCacheLookupToOptions,
  createSphLocalCacheLookup,
  createSphLocalCachePersistence
} from '../runtime/sph/sphLocalClosureCache.js';
import { createSphPhaseScenario } from '../runtime/thermoPreflight.js';
import {
  SPH_PHASE_SCENARIO_PRESETS,
  sphPhaseScenarioPresetById
} from '../runtime/sphPhaseScenarioPresets.js';
import {
  allocateNextSphInitialBodyIdentity,
  deriveSphInitialBodySizeM,
  duplicateSphInitialBody,
  moveSphInitialBody,
  normalizeSphInitialBodies,
  parseSphInitialBodies,
  preflightSphInitialBodiesForSimulation,
  serializeSphInitialBodies,
  sphInitialBodiesFromLegacyPhaseControls
} from '../runtime/sphInitialBodies.js';
import { sphTotals } from '../runtime/sph/sphConservation.js';
import { requestOpticalGpuDevice } from '../runtime/material/opticalGpuBuffers.js';
import { materialDerivationSummary } from '../runtime/material/propertyProvenance.js';
import { unpackSphPhaseViewStateFromTransport } from '../runtime/sphPhaseViewStateTransport.js';

import {
  BASE_MATERIAL_DEFAULT,
  BASE_PARTICLE_EDGE_DEFAULT,
  BASE_TEMP_DEFAULT_K,
  BLOB_SCALE_DEFAULT,
  BOX_DIM_DEFAULTS_M,
  DEFAULT_INTERACTIVE_RENDER_OWNERSHIP_USE_CASE,
  DROP_MATERIAL_DEFAULT,
  DROP_PARTICLE_EDGE_DEFAULT,
  DROP_TEMP_DEFAULT_K,
  ICE_BASE_DEFAULT_M,
  INITIAL_BODY_EDITOR_REBUILD_DEBOUNCE_MS,
  IRON_BASE_DEFAULT_M,
  MECHANICS_MODE_DEFAULT,
  MECHANICS_MODE_OPTIONS,
  NATIVE_SURFACE_CAMERA_PRESENTATION_RECOVERY_MAX_ATTEMPTS,
  NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_FRAME_COUNT,
  NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_WAIT_MS,
  NATIVE_SURFACE_CURRENT_PRESENTATION_WAIT_MS,
  PEER_CLOSURE_CACHE_APP_VERSION,
  PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT,
  PEER_CLOSURE_CACHE_GENERATOR_SCHEMA,
  PEER_CLOSURE_CACHE_METHOD_VERSION,
  PEER_CLOSURE_CACHE_RECORD_SCHEMA,
  PEER_CLOSURE_CACHE_SCHEMA,
  PEER_CLOSURE_CACHE_STORAGE_KEY,
  PHYSICAL_LAW_GROUPS,
  RESIDENT_CONTINUATION_CHAIN_BUDGET,
  RESIDENT_PARTICLE_BRIDGE_STEPS_PER_SCHEDULE_MAX,
  RESIDENT_PARTICLE_BRIDGE_TARGET_BATCH_TIME_S,
  RESIDENT_PENDING_SLOW_NOTICE_MS,
  RESIDENT_PENDING_WATCHDOG_MS,
  RESIDENT_RENDER_READBACK_CADENCE,
  RESIDENT_STEPS_PER_SCHEDULE_FALLBACK,
  RESIDENT_STEPS_PER_SCHEDULE_MAX,
  RESIDENT_SURFACE_RENDER_MODE_OPTIONS,
  SPH_BUNDLED_BACKGROUND_IMAGES,
  SPH_DEFAULT_BACKGROUND_IMAGE_URL,
  SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE,
  SPH_LOCAL_BACKGROUND_IMAGE_MIME_TYPES,
  SPH_NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_ABSOLUTE_TOLERANCE,
  SPH_PENDING_BODY_ENVELOPE_PREVIEW_SCHEMA,
  SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
  SPH_SIMULATION_RUNTIME_PREREQUISITE_SCHEMA,
  STANDALONE_MECHANICS_PREDICTION_DEFAULT,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,
  WALL_DEFAULT_K,
  WALL_FACES,
  appendResidentStageOrderTrace,
  buildOverlayShell,
  cacheLookupMaterialsForOptions,
  clearSphLocalDerivedCaches,
  compositePageVisibleGpuReadbackTelemetryEvidence,
  createSphPendingBodyEnvelopePreview,
  explicitAtmosphereReferenceDensityKgPerM3,
  finiteNumberOrNull,
  fmt,
  formatMaterialPhaseMasses,
  hideSphPendingBodyEnvelopePreview,
  isSphResidentTerminalAutoScheduleError,
  massStatusText,
  materialCacheKey,
  materialParticleCountsFromMaterials,
  materialParticleCountsFromParticles,
  materialParticleCountsText,
  materializeSphWorkerLaneNativeSurfacePresentationSource,
  moleculesPerMacroStatusText,
  nativeSurfaceCandidateCompletionHandoffExactInteger,
  normalizeResidentSurfaceDrawDiagnosticMode,
  normalizeSphBackgroundImageUrl,
  normalizeSphResidentPresentationProofWaitTimeout,
  normalizeUrlControlValue,
  nowMs,
  openElementPicker,
  phaseStatusText,
  reactionRecordFromDiscovery,
  reactionStatusText,
  readSphCacheStorageSnapshots,
  remoteResidentTaskGraphRefreshTelemetry,
  renderSphPendingBodyEnvelopePreview,
  residentGpuContinuationEvidenceReady,
  residentGpuResidencyWarningMessage,
  residentMotionDiagnostic,
  residentSurfaceDrawInitialVisualRefreshPlan,
  residentSurfaceDrawModeUsesCompactBridge,
  residentSurfaceDrawModeUsesNativeSurfaceConsumer,
  residentSurfaceDrawModeUsesParticleBridge,
  residentSurfaceDrawParticleRenderMode,
  residentWorkerLaneContinuationReady,
  residentWorkerLaneIsosurfacePendingPreviewRetirementReady,
  residentWorkerLaneNativeSurfacePresentationReady,
  resolveMountedWorkerPressureInterfaceGasCellImportDescriptor,
  resolveSphAdaptiveSyncScheduleStepCount,
  resolveSphCanonicalWorkerLanePostCommitFastContinuation,
  resolveSphConfiguredAutoplayStartup,
  resolveSphInitialPresentationSchedulePlan,
  resolveSphMountedArchitectureControlState,
  resolveSphMountedScheduleControlEvidence,
  resolveSphNativeSurfaceCadenceRefreshPolicy,
  resolveSphNativeSurfaceCameraPresentationRecoveryEligibility,
  resolveSphNativeSurfaceCameraRetryEligibility,
  resolveSphNativeSurfaceCandidateCompletionHandoff,
  resolveSphNativeSurfaceCandidateCompletionRequestSelection,
  resolveSphNativeSurfaceLatePresentationSuccessEligibility,
  resolveSphNativeSurfacePostStepPresentationGateSettlement,
  resolveSphNativeSurfaceStartupPresentationGateSettlement,
  resolveSphNativeSurfaceStartupRefreshCoalescing,
  resolveSphNativeWebGpuStartupPreflight,
  resolveSphReactionActivationConfiguration,
  resolveSphRendererSurfaceStartupSelection,
  resolveSphResidentInterfaceRefreshContinuationPolicy,
  resolveSphResidentParticleBridgeStartupPreflight,
  resolveSphResidentPresentationProof,
  resolveSphResidentScheduleAdmission,
  resolveSphResidentScheduleStepCount,
  resolveSphResidentSurfaceDrawModeRequest,
  resolveSphSimulationRuntimePrerequisite,
  resolveSphStatusRefreshDecision,
  resolveSphWorkerLanePostCommitFastContinuation,
  runRemoteResidentTaskGraphRefreshPrelude,
  shouldSkipSphResidentPressureInterfaceForRenderRefresh,
  solidFractionStatusText,
  sphNativeSurfaceCameraPresentationFingerprintsMatch,
  sphResidentChainedContinuationAllowed,
  sphResidentInterfaceSchedulePublicationIsCurrent,
  sphResidentPlaybackRestartAllowed,
  sphResidentRenderSchedulePublicationIsCurrent,
  sphResidentSchedulePublicationIsCurrent,
  storageAvailable,
  summarizeMountedPressureInterfaceGasCellImport,
  validateSphLocalBackgroundImageFile,
  workerCacheLookupInput,
  workerCachePersistenceInput,
  workerRebuildResetGate,
  workerStaticTableCacheInput
} from './sphPhaseDemoMountHelpers.js';

export {
  resolveSphReactionActivationConfiguration,
  SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
  SPH_PENDING_BODY_ENVELOPE_PREVIEW_SCHEMA,
  SPH_SIMULATION_RUNTIME_PREREQUISITE_SCHEMA,
  SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE,
  SPH_LOCAL_BACKGROUND_IMAGE_MAX_BYTES,
  SPH_LOCAL_BACKGROUND_IMAGE_MIME_TYPES,
  SPH_BUNDLED_BACKGROUND_IMAGES,
  SPH_DEFAULT_BACKGROUND_IMAGE_URL,
  normalizeSphBackgroundImageUrl,
  validateSphLocalBackgroundImageFile,
  SPH_NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_ABSOLUTE_TOLERANCE,
  sphNativeSurfaceCameraPresentationFingerprintsMatch,
  SPH_STATUS_REFRESH_MIN_INTERVAL_MS,
  resolveSphStatusRefreshDecision,
  resolveSphResidentScheduleStepCount,
  resolveSphMountedWorkerLaneScheduleStepCount,
  resolveSphAdaptiveSyncScheduleStepCount,
  resolveSphMountedScheduleControlEvidence,
  resolveSphMountedArchitectureControlState,
  resolveSphResidentInterfaceRefreshContinuationPolicy,
  sphResidentInterfaceRefreshPublicationIsCurrent,
  sphResidentSchedulePublicationIsCurrent,
  sphResidentRenderSchedulePublicationIsCurrent,
  sphResidentInterfaceSchedulePublicationIsCurrent,
  sphResidentPlaybackRestartAllowed,
  sphResidentChainedContinuationAllowed,
  shouldSkipSphResidentPressureInterfaceForRenderRefresh,
  resolveSphResidentScheduleAdmission,
  isSphResidentTerminalAutoScheduleError,
  resolveSphNativeSurfaceStartupPresentationGateSettlement,
  resolveSphNativeSurfacePostStepPresentationGateSettlement,
  SPH_REMOTE_RESIDENT_TASK_GRAPH_REFRESH_SCHEMA,
  SPH_RESIDENT_STAGE_ORDER_TRACE_SCHEMA,
  SPH_PHASE_URL_PARAM_KEYS,
  resolveSphResidentSurfaceDrawModeRequest,
  resolveSphRendererSurfaceStartupSelection,
  resolveSphNativeWebGpuStartupPreflight,
  resolveSphResidentParticleBridgeStartupPreflight,
  resolveSphSimulationRuntimePrerequisite,
  residentSurfaceDrawInitialVisualRefreshPlan,
  resolveSphInitialPresentationSchedulePlan,
  resolveSphConfiguredAutoplayStartup,
  resolveSphNativeSurfaceStartupRefreshCoalescing,
  createSphPendingBodyEnvelopePreview,
  resolveSphResidentPresentationProof,
  resolveSphNativeSurfaceCadenceRefreshPolicy,
  resolveSphNativeSurfaceCandidateCompletionRequestSelection,
  resolveSphNativeSurfaceCandidateCompletionHandoff,
  normalizeSphResidentPresentationProofWaitTimeout,
  isSphNativeSurfaceCameraPresentationSnapshotStale,
  resolveSphNativeSurfaceCameraRetryEligibility,
  resolveSphNativeSurfaceLatePresentationSuccessEligibility,
  resolveSphNativeSurfaceCameraPresentationRecoveryEligibility,
  residentMotionDiagnostic,
  compositePageVisibleGpuReadbackTelemetryEvidence,
  residentGpuResidencyWarningMessage,
  residentGpuContinuationEvidenceReady,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_RENDERED_STATUS,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,
  residentWorkerLaneIsosurfacePresentationEnqueued,
  residentWorkerLaneIsosurfacePresentationConsumerReady,
  residentWorkerLaneIsosurfacePendingPreviewRetirementReady,
  residentWorkerLaneContinuationReady,
  resolveSphWorkerLanePostCommitFastContinuation,
  resolveSphCanonicalWorkerLanePostCommitFastContinuation,
  residentWorkerLaneNativeSurfacePresentationReady,
  materializeSphWorkerLaneNativeSurfacePresentationSource,
  summarizeResidentStageOrderExecution,
  appendResidentStageOrderTrace,
  workerRebuildResetGate,
  runRemoteResidentTaskGraphRefreshPrelude,
  clearSphLocalDerivedCaches,
  resolveMountedWorkerPressureInterfaceGasCellImportDescriptor,
  summarizeMountedPressureInterfaceGasCellImport,
  createSphPhaseDemoApi
} from './sphPhaseDemoMountHelpers.js';

const OVERLAY_ESHKOL_LAW_HASH_RE = /^[0-9a-f]{16,64}$/i;
const OVERLAY_ESHKOL_LAW_MAX_WGSL_BYTES = 256 * 1024;
const OVERLAY_ESHKOL_LAW_DEFAULT_SCHEMA = 'ulg2.view.eshkol-live-law-panel.v1';
const FORBIDDEN_LAUNCH_PARAM_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const OVERLAY_ESHKOL_LAW_BINDING_STACKS = new WeakMap();

function stripWgslComments(source) {
  let out = '';
  let blockDepth = 0;
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';
    if (blockDepth === 0) {
      if (ch === '/' && next === '/') {
        i += 2;
        while (i < n && source[i] !== '\n' && source[i] !== '\r') i += 1;
        out += ' ';
      } else if (ch === '/' && next === '*') {
        blockDepth = 1;
        i += 2;
        out += ' ';
      } else {
        out += ch;
        i += 1;
      }
    } else if (ch === '/' && next === '*') {
      blockDepth += 1;
      i += 2;
    } else if (ch === '*' && next === '/') {
      blockDepth -= 1;
      i += 2;
    } else {
      i += 1;
    }
  }
  return blockDepth === 0 ? out : null;
}

function parsePositiveWgslIntLiteral(token) {
  if (!/^(?:0[xX][0-9a-fA-F]+|[0-9]+)[ui]?$/.test(token)) return null;
  const numeric = token.endsWith('u') || token.endsWith('i') ? token.slice(0, -1) : token;
  const parsed = numeric.startsWith('0x') || numeric.startsWith('0X')
    ? Number.parseInt(numeric.slice(2), 16)
    : Number.parseInt(numeric, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 0xffffffff) return null;
  return parsed;
}

export function hasScalarOrUnverifiedWorkgroupSize(wgsl) {
  if (typeof wgsl !== 'string') return true;
  const stripped = stripWgslComments(wgsl);
  if (stripped === null) return true;
  const attrRe = /@\s*workgroup_size\b/gi;
  let match;
  while ((match = attrRe.exec(stripped)) !== null) {
    let idx = match.index + match[0].length;
    while (idx < stripped.length && /\s/.test(stripped[idx])) idx += 1;
    if (stripped[idx] !== '(') return true;
    let depth = 1;
    let cursor = idx + 1;
    while (cursor < stripped.length && depth > 0) {
      if (stripped[cursor] === '(') depth += 1;
      else if (stripped[cursor] === ')') depth -= 1;
      cursor += 1;
    }
    if (depth !== 0) return true;
    const rawArgs = stripped.slice(idx + 1, cursor - 1);
    const parts = rawArgs.split(',').map((part) => part.trim());
    if (parts.length > 1 && parts[parts.length - 1] === '') {
      parts.pop();
    }
    if (parts.length < 1 || parts.length > 3) return true;
    let product = 1;
    for (const part of parts) {
      const dim = parsePositiveWgslIntLiteral(part);
      if (dim === null) return true;
      product *= dim;
    }
    if (!Number.isFinite(product) || product <= 1) return true;
  }
  return false;
}

export function normalizeOverlayEshkolLaw(rawLaw) {
  if (!rawLaw || typeof rawLaw !== 'object' || Array.isArray(rawLaw)) return null;
  if (typeof rawLaw.lawHashSha256 !== 'string' || !OVERLAY_ESHKOL_LAW_HASH_RE.test(rawLaw.lawHashSha256)) {
    return null;
  }
  if (typeof rawLaw.wgsl !== 'string' || rawLaw.wgsl.trim().length === 0) {
    return null;
  }
  const wgsl = rawLaw.wgsl;
  if (wgsl.length > OVERLAY_ESHKOL_LAW_MAX_WGSL_BYTES) {
    return null;
  }
  const wgslBytes = typeof TextEncoder === 'function'
    ? new TextEncoder().encode(wgsl).byteLength
    : wgsl.length;
  if (wgslBytes <= 0 || wgslBytes > OVERLAY_ESHKOL_LAW_MAX_WGSL_BYTES) {
    return null;
  }
  if (hasScalarOrUnverifiedWorkgroupSize(wgsl)) {
    return null;
  }
  if (!rawLaw.coupling || typeof rawLaw.coupling !== 'object' || Array.isArray(rawLaw.coupling)) {
    return null;
  }
  const rawBulk = rawLaw.coupling.bulkModulusFactor;
  const rawAlpha = rawLaw.coupling.thermalAlphaFactor;
  if (
    typeof rawBulk !== 'number' || !Number.isFinite(rawBulk) || rawBulk <= 0
    || typeof rawAlpha !== 'number' || !Number.isFinite(rawAlpha) || rawAlpha <= 0
  ) {
    return null;
  }
  if (
    rawLaw.schemaVersion !== undefined
    && (typeof rawLaw.schemaVersion !== 'string' || rawLaw.schemaVersion.trim().length === 0)
  ) {
    return null;
  }
  let wgslHashSha256 = null;
  if (rawLaw.wgslHashSha256 !== undefined && rawLaw.wgslHashSha256 !== null) {
    if (
      typeof rawLaw.wgslHashSha256 !== 'string'
      || !OVERLAY_ESHKOL_LAW_HASH_RE.test(rawLaw.wgslHashSha256)
    ) {
      return null;
    }
    wgslHashSha256 = rawLaw.wgslHashSha256.toLowerCase();
  }
  const bulkModulusFactor = Math.min(10.0, Math.max(0.1, rawBulk));
  const thermalAlphaFactor = Math.min(10.0, Math.max(0.1, rawAlpha));
  return Object.freeze({
    lawHashSha256: rawLaw.lawHashSha256.toLowerCase(),
    wgslHashSha256,
    wgsl,
    wgslChars: wgsl.length,
    wgslBytes,
    coupling: Object.freeze({
      bulkModulusFactor,
      thermalAlphaFactor
    }),
    schemaVersion: String(rawLaw.schemaVersion || OVERLAY_ESHKOL_LAW_DEFAULT_SCHEMA).trim()
  });
}

export function stripNonScalarLaunchParams(rawLaunchParams) {
  const scalarParams = Object.create(null);
  const strippedKeys = [];
  let eshkolLaw = null;
  if (rawLaunchParams instanceof URLSearchParams) {
    for (const [key, val] of rawLaunchParams.entries()) {
      if (FORBIDDEN_LAUNCH_PARAM_KEYS.has(key)) continue;
      if (key === 'eshkolLaw') {
        strippedKeys.push(key);
        continue;
      }
      scalarParams[key] = String(val);
    }
    return Object.freeze({
      scalarParams: Object.freeze(scalarParams),
      eshkolLaw,
      strippedKeys: Object.freeze(strippedKeys)
    });
  }
  if (!rawLaunchParams || typeof rawLaunchParams !== 'object' || Array.isArray(rawLaunchParams)) {
    return Object.freeze({
      scalarParams: Object.freeze(scalarParams),
      eshkolLaw,
      strippedKeys: Object.freeze(strippedKeys)
    });
  }
  for (const [key, val] of Object.entries(rawLaunchParams)) {
    if (!Object.hasOwn(rawLaunchParams, key) || FORBIDDEN_LAUNCH_PARAM_KEYS.has(key)) continue;
    if (key === 'eshkolLaw') {
      eshkolLaw = normalizeOverlayEshkolLaw(val);
      strippedKeys.push(key);
      continue;
    }
    if (val === null || val === undefined) {
      strippedKeys.push(key);
      continue;
    }
    if (typeof val === 'string') {
      scalarParams[key] = val;
      continue;
    }
    if (typeof val === 'number') {
      if (Number.isFinite(val)) scalarParams[key] = String(val);
      else strippedKeys.push(key);
      continue;
    }
    if (typeof val === 'boolean') {
      scalarParams[key] = String(val);
      continue;
    }
    strippedKeys.push(key);
  }
  return Object.freeze({
    scalarParams: Object.freeze(scalarParams),
    eshkolLaw,
    strippedKeys: Object.freeze(strippedKeys)
  });
}

export function bindOverlayEshkolLaw(overlay, rawLaunchParams, targetGlobal = globalThis) {
  const extracted = stripNonScalarLaunchParams(rawLaunchParams);
  const { scalarParams, eshkolLaw, strippedKeys } = extracted;
  if (!eshkolLaw) {
    return Object.freeze({
      scalarParams,
      eshkolLaw: null,
      strippedKeys,
      badgeEl: null,
      release() {}
    });
  }
  let badgeEl = null;
  const doc = overlay?.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (overlay && doc && typeof doc.createElement === 'function' && typeof overlay.appendChild === 'function') {
    const hash10 = eshkolLaw.lawHashSha256.slice(0, 10);
    const kStr = eshkolLaw.coupling.bulkModulusFactor.toFixed(2);
    const aStr = eshkolLaw.coupling.thermalAlphaFactor.toFixed(2);
    badgeEl = doc.createElement('span');
    badgeEl.id = 'sph-eshkol-law-badge';
    badgeEl.setAttribute('data-ulg-active-eshkol-law', eshkolLaw.lawHashSha256);
    if (badgeEl.style) {
      badgeEl.style.cssText =
        'position:absolute;right:12px;bottom:12px;z-index:66;pointer-events:none;'
        + 'border:1px solid #1d8b6d;background:rgba(4,12,14,0.88);color:#75f7b4;'
        + 'padding:3px 7px;border-radius:5px;font:600 10.5px ui-monospace,monospace;'
        + 'max-width:min(360px,calc(100vw - 24px));overflow-wrap:anywhere;';
    }
    badgeEl.textContent = `Eshkol Law: ${hash10} (k=${kStr}x, a=${aStr}x)`;
    overlay.appendChild(badgeEl);
    overlay.__sphActiveEshkolLaw = eshkolLaw;
  }
  const bindingToken = Symbol('overlayEshkolLawBinding');
  if (targetGlobal && typeof targetGlobal === 'object') {
    let stackState = OVERLAY_ESHKOL_LAW_BINDING_STACKS.get(targetGlobal);
    if (!stackState || stackState.entries.length === 0) {
      stackState = {
        hadBase: Object.prototype.hasOwnProperty.call(targetGlobal, '__ULG_ACTIVE_ESHKOL_LAW__'),
        baseValue: targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__,
        entries: []
      };
      OVERLAY_ESHKOL_LAW_BINDING_STACKS.set(targetGlobal, stackState);
    }
    stackState.entries.push({ token: bindingToken, law: eshkolLaw });
    targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__ = eshkolLaw;
  }
  let released = false;
  function release() {
    if (released) return;
    released = true;
    if (badgeEl) {
      try { badgeEl.remove?.(); } catch {}
      badgeEl = null;
    }
    if (overlay && overlay.__sphActiveEshkolLaw === eshkolLaw) {
      overlay.__sphActiveEshkolLaw = null;
    }
    if (targetGlobal && typeof targetGlobal === 'object') {
      const stackState = OVERLAY_ESHKOL_LAW_BINDING_STACKS.get(targetGlobal);
      if (stackState) {
        const entryIdx = stackState.entries.findIndex((entry) => entry.token === bindingToken);
        if (entryIdx >= 0) {
          const wasTop = entryIdx === stackState.entries.length - 1;
          stackState.entries.splice(entryIdx, 1);
          if (wasTop && targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__ === eshkolLaw) {
            if (stackState.entries.length > 0) {
              targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__ = stackState.entries[stackState.entries.length - 1].law;
            } else {
              targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__ = (
                stackState.hadBase && stackState.baseValue !== undefined
              )
                ? stackState.baseValue
                : null;
            }
          }
          if (stackState.entries.length === 0) {
            OVERLAY_ESHKOL_LAW_BINDING_STACKS.delete(targetGlobal);
          }
        }
      } else if (targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__ === eshkolLaw) {
        targetGlobal.__ULG_ACTIVE_ESHKOL_LAW__ = null;
      }
    }
  }
  return Object.freeze({
    scalarParams,
    eshkolLaw,
    strippedKeys,
    badgeEl,
    release
  });
}

/**
 * Open the visual SPH phase demo overlay. Returns a close handle.
 */
export async function mountSphPhaseDemoOverlay({
  autoStart = false,
  hideMenu = false,
  studioManaged = false,
  launchParams = null,
  runtime = null,
  residentComputeManager = null,
  residentStateManager = null,
  residentAuthorityHost = null,
  enablePeerComputeResidentHost = true,
  peercomputeModule = undefined,
  peercomputeModuleUrl = undefined,
  residentComputeTaskModulePath = undefined,
  residentMechanicsStageWorkerModuleUrl = undefined,
  enableRemoteResidentTaskGraphRefresh = false,
  remoteResidentTaskGraph = null,
  remoteResidentTaskGraphFactory = null,
  remoteResidentTaskGraphOptions = null,
  remoteResidentTaskGraphRefreshOptions = null
} = {}) {
  const overlay = buildOverlayShell();
  if (studioManaged) overlay.classList.add('ulg-studio-managed');
  const eshkolLawBinding = bindOverlayEshkolLaw(overlay, launchParams);
  const scalarLaunchParams = eshkolLawBinding.scalarParams;
  try {
  document.body.appendChild(overlay);
  const bootstrapPresentation = document.querySelector('#sph-bootstrap-presentation');
  if (bootstrapPresentation) {
    bootstrapPresentation.hidden = true;
    bootstrapPresentation.setAttribute('aria-busy', 'false');
    bootstrapPresentation.dataset.status = 'handed-off-to-sph-overlay';
  }
  let peerComputeResidentAuthorityHost = residentAuthorityHost || null;
  let peerComputeResidentAuthorityHostPromise = null;
  function currentResidentAuthorityHostForScene() {
    return peerComputeResidentAuthorityHost
      || residentAuthorityHost
      || runtime?.residentAuthorityHost
      || globalThis.__ulgResidentAuthorityHost
      || null;
  }

  const mechanicsModeEl = overlay.querySelector('#sph-mechanics-mode');
  const mechanicsModeSelect = document.createElement('select');
  mechanicsModeSelect.title = 'Choose the mechanical integrator';
  mechanicsModeSelect.setAttribute('aria-label', 'Choose mechanics integrator');
  for (const [value, label] of MECHANICS_MODE_OPTIONS) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    if (value === MECHANICS_MODE_DEFAULT) option.selected = true;
    mechanicsModeSelect.appendChild(option);
  }
  mechanicsModeEl.appendChild(mechanicsModeSelect);

  const scenarioPresetEl = overlay.querySelector('#sph-scenario-preset');
  const scenarioPresetSelect = document.createElement('select');
  scenarioPresetSelect.title = 'Choose a standard physics scenario';
  scenarioPresetSelect.setAttribute('aria-label', 'Choose scenario preset');
  scenarioPresetSelect.disabled = true;
  const customScenarioOption = document.createElement('option');
  customScenarioOption.value = 'custom';
  customScenarioOption.textContent = 'Custom controls';
  scenarioPresetSelect.appendChild(customScenarioOption);
  for (const entry of SPH_PHASE_SCENARIO_PRESETS) {
    const option = document.createElement('option');
    option.value = entry.id;
    option.textContent = entry.label;
    scenarioPresetSelect.appendChild(option);
  }
  scenarioPresetEl.appendChild(scenarioPresetSelect);

  const architectureProfileEl = overlay.querySelector('#sph-architecture-profile');
  const architectureProfileSelect = document.createElement('select');
  architectureProfileSelect.setAttribute('aria-label', 'Choose SS architecture profile');
  architectureProfileSelect.disabled = true;
  for (const [value, label] of [
    ['preset', 'Preset defaults'],
    ['ss-single-worker', 'SS worker · single-level'],
    ['ss-two-authoritative-worker', 'SS worker · two-level authoritative'],
    ['ss-two-observation-worker', 'SS worker · two-level observation'],
    ['main-thread-diagnostic', 'Main-thread diagnostic'],
    ['custom', 'Custom architecture']
  ]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    if (value === 'custom') option.disabled = true;
    architectureProfileSelect.appendChild(option);
  }
  architectureProfileEl.appendChild(architectureProfileSelect);

  const twoLevelAuthorityEl = overlay.querySelector('#sph-two-level-authority');
  const twoLevelAuthoritySelect = document.createElement('select');
  twoLevelAuthoritySelect.setAttribute('aria-label', 'Choose two-level mechanics authority');
  for (const [value, label] of [
    ['observation', 'Observation'],
    ['authoritative', 'Authoritative']
  ]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    twoLevelAuthoritySelect.appendChild(option);
  }
  twoLevelAuthorityEl.appendChild(twoLevelAuthoritySelect);

  const architectureTogglesEl = overlay.querySelector('#sph-architecture-toggles');
  const architectureInputs = {};
  const appendArchitectureToggle = (key, label, checked = false) => {
    const wrap = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.dataset.architectureControl = key;
    const text = document.createElement('span');
    text.textContent = label;
    wrap.append(input, text);
    architectureTogglesEl.appendChild(wrap);
    architectureInputs[key] = input;
  };
  appendArchitectureToggle('ss', 'Enable Schroeder hierarchy', false);
  appendArchitectureToggle('schroederTwoLevel', 'Two-level mechanics', false);
  appendArchitectureToggle('schroederActiveNodeIndex', 'Active-node index', true);
  appendArchitectureToggle('schroederActiveNodeSortedIndex', 'Sorted active-node index', true);
  appendArchitectureToggle('schroederLawQueue', 'Local law queue', true);
  appendArchitectureToggle('schroederLawNeighborCandidates', 'Law-neighbor candidates', true);
  appendArchitectureToggle(
    'schroederCrossLevelCoupling',
    'Generic coupling candidates (observation only)',
    false
  );
  appendArchitectureToggle('schroederPhaseVolumeMigration', 'Phase-volume migration proposals', true);
  appendArchitectureToggle('schroederMechanicsFieldPairV2', 'Paired two-level mechanics fields', false);
  appendArchitectureToggle('contactSolver', 'Contact solver (off = contact-free bulk)', true);
  appendArchitectureToggle('surfaceOverlay', 'Show native surface/debug overlay', false);
  appendArchitectureToggle('workerParticleOverlay', 'Show worker particle/debug overlay', false);

  const executionControlsEl = overlay.querySelector('#sph-execution-controls');
  const executionInputs = {};
  const appendExecutionNumber = ({ key, label, value, min, max, step }) => {
    const wrap = document.createElement('label');
    wrap.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(value);
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.dataset.architectureControl = key;
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input);
    executionControlsEl.appendChild(wrap);
    executionInputs[key] = input;
  };
  appendExecutionNumber({
    key: 'schroederTwoLevelSubsteps', label: 'fine substeps / macro step', value: 2,
    min: 1, max: 4, step: 1
  });
  appendExecutionNumber({
    key: 'residentStepsPerSchedule', label: 'authenticated steps / worker schedule',
    // Match currentResidentStepsPerSchedule()'s interactive SS default.  A
    // preset may still request a larger authenticated batch (for example the
    // sodium 64-step contact horizon), but an untouched control must describe
    // the schedule that this mount will actually submit.
    value: RESIDENT_STEPS_PER_SCHEDULE_MAX,
    min: 1, max: 128, step: 1
  });
  const residentScheduleEffectiveEl = document.createElement('output');
  residentScheduleEffectiveEl.id = 'sph-resident-schedule-effective';
  residentScheduleEffectiveEl.setAttribute('aria-live', 'polite');
  residentScheduleEffectiveEl.style.cssText =
    'grid-column:1/-1;color:#8fc7b2;font-size:10px;line-height:1.35;';
  residentScheduleEffectiveEl.textContent = 'effective schedule: resolving policy…';
  executionControlsEl.appendChild(residentScheduleEffectiveEl);
  appendExecutionNumber({ key: 'cfl', label: 'CFL factor', value: 0.6, min: 0.01, max: 2, step: 0.01 });
  appendExecutionNumber({ key: 'cflSafety', label: 'CFL stiffness safety', value: 0.4, min: 0.01, max: 2, step: 0.01 });

  const wallsEl = overlay.querySelector('#sph-walls');
  const lawsEl = overlay.querySelector('#sph-laws');
  const lawInputs = {};
  for (const [key, label, defaultEnabled = true] of PHYSICAL_LAW_GROUPS) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;align-items:center;gap:8px;min-height:28px;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = defaultEnabled !== false;
    input.style.cssText = 'width:16px;height:16px;accent-color:#1d8b6d;';
    const text = document.createElement('span');
    text.textContent = label;
    wrap.append(input, text);
    lawsEl.appendChild(wrap);
    lawInputs[key] = input;
  }
  const reactionActivationPolicyWrap = document.createElement('label');
  reactionActivationPolicyWrap.style.cssText =
    'font-size:11px;display:flex;flex-direction:column;gap:3px;margin-top:3px;';
  const reactionActivationPolicyLabel = document.createElement('span');
  reactionActivationPolicyLabel.textContent =
    'reaction activation policy (reload-applied)';
  const reactionActivationPolicySelect = document.createElement('select');
  reactionActivationPolicySelect.title =
    'Choose whether SS reaction activation is disabled, observed, or authoritative';
  reactionActivationPolicySelect.setAttribute(
    'aria-label',
    'Choose reaction activation policy'
  );
  const reactionActivationPolicyLabels = Object.freeze({
    disabled: 'Disabled selector · static reactions remain available',
    shadow: 'Shadow selector · static reactions remain active',
    authoritative: 'Authoritative selector · start adaptively dormant'
  });
  for (const policy of SCHROEDER_DYNAMIC_LAW_ROUTING_POLICIES) {
    const option = document.createElement('option');
    option.value = policy;
    option.textContent = reactionActivationPolicyLabels[policy] || policy;
    if (policy === SCHROEDER_DYNAMIC_LAW_ROUTING_DEFAULT_POLICY) {
      option.selected = true;
    }
    reactionActivationPolicySelect.appendChild(option);
  }
  reactionActivationPolicyWrap.append(
    reactionActivationPolicyLabel,
    reactionActivationPolicySelect
  );
  lawsEl.appendChild(reactionActivationPolicyWrap);

  const wallInputs = {};
  for (const face of WALL_FACES) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;';
    wrap.textContent = face;
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(WALL_DEFAULT_K);
    input.step = '5';
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input);
    wallsEl.appendChild(wrap);
    wallInputs[face] = input;
  }

  const environmentPanel = document.createElement('details');
  environmentPanel.id = 'sph-environment';
  const environmentTitle = document.createElement('summary');
  environmentTitle.textContent = 'Atmosphere';
  environmentPanel.appendChild(environmentTitle);
  wallsEl.after(environmentPanel);
  const environmentInputs = {};
  for (const [key, label] of [
    ['environmentMode', 'Surroundings'], ['environmentTemperatureK', 'Temperature (K)'],
    ['environmentPressurePa', 'Pressure (Pa)'], ['environmentHumidityPercent', 'Relative humidity (%)'],
    ['environmentCellsPerAxis', 'Gas cells per axis'], ['environmentNucleiPerCm3', 'Dry nuclei (per cm³)'],
    ['environmentRefineEdgeMm', 'Air refine edge near bodies (mm, blank = off)'],
    ['environmentAirParcels', 'Air parcels']
  ]) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;margin:4px 0;';
    wrap.textContent = label;
    const selectOptions = key === 'environmentMode'
      ? [['vacuum', 'Vacuum'], ['air', 'Humid air']]
      : key === 'environmentAirParcels'
        ? [['species', 'One row per species'], ['mixture', 'Mixture parcels']]
        : null;
    const input = document.createElement(selectOptions ? 'select' : 'input');
    if (selectOptions) {
      for (const [value, text] of selectOptions) {
        const option = document.createElement('option'); option.value = value; option.textContent = text;
        input.appendChild(option);
      }
    } else { input.type = 'number'; input.step = key === 'environmentCellsPerAxis' ? '1' : 'any'; }
    input.value = SPH_ENVIRONMENT_CONTROL_DEFAULTS[key];
    input.setAttribute('aria-label', label);
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input); environmentPanel.appendChild(wrap); environmentInputs[key] = input;
  }

  const heightsEl = overlay.querySelector('#sph-heights');
  const heightInputs = {};
  for (const [key, label, value] of [['ice', 'ice base', ICE_BASE_DEFAULT_M], ['iron', 'iron base', IRON_BASE_DEFAULT_M]]) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;';
    wrap.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(value);
    input.step = '0.25';
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input);
    heightsEl.appendChild(wrap);
    heightInputs[key] = input;
  }

  const boxEl = overlay.querySelector('#sph-box');
  const boxInputs = {};
  for (const [key, label, value] of [['x', 'X', BOX_DIM_DEFAULTS_M.x], ['y', 'Y', BOX_DIM_DEFAULTS_M.y], ['z', 'Z', BOX_DIM_DEFAULTS_M.z]]) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;';
    wrap.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(value);
    input.step = '0.5';
    input.min = '1';
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input);
    boxEl.appendChild(wrap);
    boxInputs[key] = input;
  }

  const countsEl = overlay.querySelector('#sph-counts');
  const countInputs = {};
  for (const [key, label, value] of [['drop', 'drop edge', DROP_PARTICLE_EDGE_DEFAULT], ['base', 'base edge', BASE_PARTICLE_EDGE_DEFAULT]]) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;';
    wrap.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(value);
    input.step = '1';
    input.min = '1';
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input);
    countsEl.appendChild(wrap);
    countInputs[key] = input;
  }

  const blobEl = overlay.querySelector('#sph-blob');
  const blobInput = document.createElement('input');
  blobInput.type = 'number';
  blobInput.value = String(BLOB_SCALE_DEFAULT);
  blobInput.step = '0.1';
  blobInput.min = '0.1';
  blobInput.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
  blobEl.appendChild(blobInput);

  const renderModeEl = overlay.querySelector('#sph-render-mode');
  const renderModeSelect = document.createElement('select');
  renderModeSelect.title = 'Choose the visible renderer mode';
  renderModeSelect.setAttribute('aria-label', 'Choose render mode');
  for (const [value, label] of RESIDENT_SURFACE_RENDER_MODE_OPTIONS) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    renderModeSelect.appendChild(option);
  }
  renderModeEl.appendChild(renderModeSelect);

  const lightingModeEl = overlay.querySelector('#sph-lighting-mode');
  const lightingQuickToggle = overlay.querySelector('#sph-lighting-toggle');
  const lightingModeSelect = document.createElement('select');
  lightingModeSelect.title = 'Choose scene lighting';
  lightingModeSelect.setAttribute('aria-label', 'Choose scene lighting');
  for (const [value, label] of [
    [SPH_SCENE_LIGHTING_MODE_DEFAULT, 'Lighting: normal'],
    ['dark-lab', 'Dark lab — dim ambient only']
  ]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    lightingModeSelect.appendChild(option);
  }
  lightingModeEl.appendChild(lightingModeSelect);

  const backgroundColorEl = overlay.querySelector('#sph-background-color');
  const backgroundColorInput = document.createElement('input');
  backgroundColorInput.type = 'color';
  backgroundColorInput.value = SPH_SCENE_BACKGROUND_COLOR_DEFAULT;
  backgroundColorInput.title = 'Choose the scene background color';
  backgroundColorInput.setAttribute('aria-label', 'Choose scene background color');
  backgroundColorInput.style.cssText = 'width:100%;height:40px;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;padding:4px;';
  backgroundColorEl.appendChild(backgroundColorInput);
  // Background image picker: the plan/ images ship with the repo and are
  // served in both dev and production builds; the first entry falls back to solid color.
  const BACKGROUND_IMAGE_OPTIONS = Object.freeze([
    ['', 'Background: solid color'],
    ...SPH_BUNDLED_BACKGROUND_IMAGES.map((item) => [item.url, item.label])
  ]);
  const backgroundImageSelect = document.createElement('select');
  backgroundImageSelect.title = 'Choose a background image (or the solid color)';
  backgroundImageSelect.setAttribute('aria-label', 'Choose scene background image');
  backgroundImageSelect.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;padding:6px;';
  for (const [value, label] of BACKGROUND_IMAGE_OPTIONS) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    backgroundImageSelect.appendChild(option);
  }
  backgroundImageSelect.value = SPH_DEFAULT_BACKGROUND_IMAGE_URL;
  const localBackgroundImageOption = document.createElement('option');
  localBackgroundImageOption.value = SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE;
  localBackgroundImageOption.textContent = 'Custom image (local session)';
  localBackgroundImageOption.hidden = true;
  localBackgroundImageOption.disabled = true;
  backgroundImageSelect.appendChild(localBackgroundImageOption);
  backgroundColorEl.appendChild(backgroundImageSelect);

  const localBackgroundImageRow = document.createElement('div');
  localBackgroundImageRow.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center;';
  const localBackgroundImageInput = document.createElement('input');
  localBackgroundImageInput.id = 'sph-background-image-file';
  localBackgroundImageInput.type = 'file';
  localBackgroundImageInput.accept = SPH_LOCAL_BACKGROUND_IMAGE_MIME_TYPES.join(',');
  localBackgroundImageInput.title = 'Choose a local background image; the file stays in this browser session';
  localBackgroundImageInput.setAttribute('aria-label', 'Choose a local background image');
  localBackgroundImageInput.style.cssText = 'min-width:0;width:100%;font-size:11px;color:#bfe9d8;';
  const clearBackgroundImageButton = document.createElement('button');
  clearBackgroundImageButton.id = 'sph-background-image-clear';
  clearBackgroundImageButton.type = 'button';
  clearBackgroundImageButton.textContent = 'clear image';
  clearBackgroundImageButton.title = 'Restore the solid background color';
  clearBackgroundImageButton.disabled = true;
  localBackgroundImageRow.append(localBackgroundImageInput, clearBackgroundImageButton);
  backgroundColorEl.appendChild(localBackgroundImageRow);

  const localBackgroundImageStatus = document.createElement('output');
  localBackgroundImageStatus.id = 'sph-background-image-status';
  localBackgroundImageStatus.setAttribute('role', 'status');
  localBackgroundImageStatus.setAttribute('aria-live', 'polite');
  localBackgroundImageStatus.style.cssText = 'min-height:1.25em;font-size:10px;line-height:1.25;color:#8fc7b2;overflow-wrap:anywhere;';
  localBackgroundImageStatus.textContent = 'Local images stay on this device and last for this session only.';
  backgroundColorEl.appendChild(localBackgroundImageStatus);

  let localBackgroundImageObjectUrl = null;
  let pendingLocalBackgroundImageObjectUrl = null;
  let localBackgroundImageFileName = null;
  let localBackgroundImageFileType = null;
  let localBackgroundImageFileSizeBytes = 0;
  let localBackgroundImageLoadGeneration = 0;
  const revokedLocalBackgroundImageObjectUrls = new Set();

  const elementsEl = overlay.querySelector('#sph-elements');
  const elementSelects = {};
  for (const [role, label, def] of [['drop', 'drop block', DROP_MATERIAL_DEFAULT], ['base', 'base block', BASE_MATERIAL_DEFAULT]]) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;';
    wrap.textContent = label;
    const row = document.createElement('div');
    row.className = 'sph-material-row';
    const select = document.createElement('select');
    select.className = 'sph-material-select';
    for (const opt of MATERIAL_OPTIONS) {
      const o = document.createElement('option');
      o.value = opt.key;
      o.textContent = opt.label;
      if (opt.key === def) o.selected = true;
      select.appendChild(o);
    }
    const pickerButton = document.createElement('button');
    pickerButton.type = 'button';
    pickerButton.className = 'sph-picker-button';
    pickerButton.textContent = 'PT';
    pickerButton.title = `Open periodic table for ${label}`;
    pickerButton.setAttribute('aria-label', `Open periodic table for ${label}`);
    pickerButton.addEventListener('click', () => openElementPicker({ overlay, select, roleLabel: label }));
    row.append(select, pickerButton);
    wrap.appendChild(row);
    elementsEl.appendChild(wrap);
    elementSelects[role] = select;
  }

  const tempsEl = overlay.querySelector('#sph-temps');
  const tempInputs = {};
  for (const [role, label, def] of [['drop', 'drop block T', DROP_TEMP_DEFAULT_K], ['base', 'base block T', BASE_TEMP_DEFAULT_K]]) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'font-size:11px;display:flex;flex-direction:column;gap:2px;';
    wrap.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(def);
    input.step = '10';
    input.style.cssText = 'width:100%;background:#0a1418;color:#bfe9d8;border:1px solid #14342c;';
    wrap.appendChild(input);
    tempsEl.appendChild(wrap);
    tempInputs[role] = input;
  }

  const initialBodiesEl = overlay.querySelector('#sph-initial-bodies');
  const initialBodiesErrorEl = overlay.querySelector('#sph-initial-bodies-error');
  const addInitialBodyButton = overlay.querySelector('#sph-add-body');
  let currentInitialBodies = null;
  let initialBodiesEditorReady = false;
  let stopPlaybackForInvalidInitialBodyDraft = null;
  let interactiveSimulationStateReady = false;
  let syncSphInteractiveControlAvailability = () => {};
  addInitialBodyButton.disabled = true;
  initialBodiesEl.inert = true;

  function setInitialBodiesEditorError(error = null, { blocksSimulation = false } = {}) {
    const message = error == null
      ? ''
      : (error instanceof Error ? error.message : String(error));
    initialBodiesErrorEl.textContent = message;
    initialBodiesErrorEl.classList.toggle('visible', message.length > 0);
    overlay.__sphInitialBodiesEditorError = message || null;
    const draftInvalid = Boolean(message && blocksSimulation);
    overlay.__sphInitialBodiesDraftInvalid = draftInvalid;
    syncSphInteractiveControlAvailability();
    if (draftInvalid) stopPlaybackForInvalidInitialBodyDraft?.();
  }

  function validateInitialBodiesEditorState(value) {
    const normalized = normalizeSphInitialBodies(value);
    const preflight = preflightSphInitialBodiesForSimulation(normalized);
    if (!preflight.feasible) {
      throw new RangeError(
        `Initial-body spatial preflight blocked: ${preflight.blockers.join(', ')}`
      );
    }
    const boxDimensionsM = boxDimensionsFromControls();
    const toleranceM = Math.max(1e-9, Math.max(...boxDimensionsM) * 1e-9);
    for (const body of normalized.bodies) {
      for (let axis = 0; axis < 3; axis += 1) {
        const minM = body.centerM[axis] - body.sizeM[axis] / 2;
        const maxM = body.centerM[axis] + body.sizeM[axis] / 2;
        if (minM < -toleranceM || maxM > boxDimensionsM[axis] + toleranceM) {
          throw new RangeError(
            `Initial body '${body.id}' is outside container axis ${axis}: `
            + `[${minM}, ${maxM}] is not within [0, ${boxDimensionsM[axis]}]`
          );
        }
      }
    }
    return normalized;
  }

  function legacyInitialBodiesFromProxyControls() {
    const scenario = scenarioFromControls();
    const safeParticleEdge = (input, fallback) => {
      const value = Math.round(Number(input.value));
      return Number.isFinite(value) && value >= 1 ? value : fallback;
    };
    const safeNumber = (input, fallback) => {
      const value = Number(input.value);
      return Number.isFinite(value) ? value : fallback;
    };
    const baseParticlesPerEdge = safeParticleEdge(countInputs.base, BASE_PARTICLE_EDGE_DEFAULT);
    const dropParticlesPerEdge = safeParticleEdge(countInputs.drop, DROP_PARTICLE_EDGE_DEFAULT);
    return sphInitialBodiesFromLegacyPhaseControls({
      baseMaterial: elementSelects.base.value,
      dropMaterial: elementSelects.drop.value,
      baseTemperatureK: safeNumber(tempInputs.base, BASE_TEMP_DEFAULT_K),
      dropTemperatureK: safeNumber(tempInputs.drop, DROP_TEMP_DEFAULT_K),
      baseParticlesPerEdge,
      dropParticlesPerEdge,
      referenceBaseEdgeM: scenario.referenceGeometry.iceEdgeM,
      referenceBaseParticlesPerEdge: BASE_PARTICLE_EDGE_DEFAULT,
      sceneLengthScale: initialSceneLengthScale,
      referenceBoxDimensionsM:
        scenario.referenceGeometry.boxDimensionsM,
      referenceBaseBottomM:
        safeNumber(heightInputs.ice, ICE_BASE_DEFAULT_M),
      referenceDropBottomM:
        safeNumber(heightInputs.iron, IRON_BASE_DEFAULT_M)
    });
  }

  function appendInitialBodyNumberField(container, {
    bodyId,
    field,
    axis = null,
    label,
    value,
    min = null,
    step = 'any'
  }) {
    const wrap = document.createElement('label');
    wrap.className = 'sph-initial-body-field';
    wrap.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    const numericValue = Number(value);
    input.value = Number.isFinite(numericValue)
      ? String(Number(numericValue.toPrecision(12)))
      : String(value);
    input.step = String(step);
    if (min != null) input.min = String(min);
    input.dataset.bodyId = bodyId;
    input.dataset.bodyField = field;
    if (axis != null) input.dataset.axis = String(axis);
    wrap.appendChild(input);
    container.appendChild(wrap);
    return input;
  }

  function createInitialBodyActionButton({ action, bodyId, text, label, disabled = false }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sph-initial-body-action';
    button.dataset.bodyAction = action;
    button.dataset.bodyId = bodyId;
    button.textContent = text;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.disabled = disabled;
    return button;
  }

  function createInitialBodyCard(body, index, bodyCount) {
    const card = document.createElement('article');
    card.className = 'sph-initial-body-card';
    card.dataset.bodyId = body.id;

    const head = document.createElement('div');
    head.className = 'sph-initial-body-card-head';
    const titleWrap = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'sph-initial-body-title';
    title.textContent = body.legacyRole ? `${body.id} (${body.legacyRole})` : body.id;
    const domain = document.createElement('div');
    domain.className = 'sph-initial-body-domain';
    const bodyParticleCount = body.particlesPerEdge.reduce(
      (count, particlesPerAxis) => count * particlesPerAxis,
      1
    );
    domain.textContent = `domain ${body.domainId} · ${bodyParticleCount.toLocaleString()} particles`;
    titleWrap.append(title, domain);
    const actions = document.createElement('div');
    actions.className = 'sph-initial-body-actions';
    actions.append(
      createInitialBodyActionButton({
        action: 'move-up', bodyId: body.id, text: '↑',
        label: `Move ${body.id} up`, disabled: index === 0
      }),
      createInitialBodyActionButton({
        action: 'move-down', bodyId: body.id, text: '↓',
        label: `Move ${body.id} down`, disabled: index === bodyCount - 1
      }),
      createInitialBodyActionButton({
        action: 'duplicate', bodyId: body.id, text: 'copy',
        label: `Duplicate ${body.id}`
      }),
      createInitialBodyActionButton({
        action: 'remove', bodyId: body.id, text: '−',
        label: `Remove ${body.id}`, disabled: bodyCount <= 1
      })
    );
    head.append(titleWrap, actions);

    const grid = document.createElement('div');
    grid.className = 'sph-initial-body-grid';
    const materialWrap = document.createElement('label');
    materialWrap.className = 'sph-initial-body-field sph-initial-body-material';
    materialWrap.textContent = 'material';
    const materialRow = document.createElement('div');
    materialRow.className = 'sph-material-row';
    const materialSelect = document.createElement('select');
    materialSelect.className = 'sph-material-select';
    materialSelect.dataset.bodyId = body.id;
    materialSelect.dataset.bodyField = 'material';
    let materialOptionFound = false;
    for (const option of MATERIAL_OPTIONS) {
      const item = document.createElement('option');
      item.value = option.key;
      item.textContent = option.label;
      if (option.key === body.material) {
        item.selected = true;
        materialOptionFound = true;
      }
      materialSelect.appendChild(item);
    }
    if (!materialOptionFound) {
      const item = document.createElement('option');
      item.value = body.material;
      item.textContent = `${body.material} (custom)`;
      item.selected = true;
      materialSelect.prepend(item);
    }
    const pickerButton = document.createElement('button');
    pickerButton.type = 'button';
    pickerButton.className = 'sph-picker-button';
    pickerButton.textContent = 'PT';
    pickerButton.title = `Open periodic table for ${body.id}`;
    pickerButton.setAttribute('aria-label', `Open periodic table for ${body.id}`);
    pickerButton.addEventListener('click', () => openElementPicker({
      overlay,
      select: materialSelect,
      roleLabel: body.id
    }));
    materialRow.append(materialSelect, pickerButton);
    materialWrap.appendChild(materialRow);
    grid.appendChild(materialWrap);

    const appendVector = ({ title: rowTitle, field, values, labels, min = null, step = 'any' }) => {
      const rowLabel = document.createElement('div');
      rowLabel.className = 'sph-initial-body-row-label';
      rowLabel.textContent = rowTitle;
      grid.appendChild(rowLabel);
      values.forEach((value, axis) => appendInitialBodyNumberField(grid, {
        bodyId: body.id,
        field,
        axis,
        label: labels[axis],
        value,
        min,
        step
      }));
    };
    const appendDerivedVector = ({ title: rowTitle, field, values, labels }) => {
      const rowLabel = document.createElement('div');
      rowLabel.className = 'sph-initial-body-row-label';
      rowLabel.textContent = rowTitle;
      grid.appendChild(rowLabel);
      values.forEach((value, axis) => {
        const wrap = document.createElement('label');
        wrap.className = 'sph-initial-body-field';
        wrap.textContent = labels[axis];
        const output = document.createElement('output');
        output.className = 'sph-initial-body-derived';
        output.dataset.bodyDerivedField = field;
        output.dataset.axis = String(axis);
        output.value = String(value);
        output.textContent = Number(value).toPrecision(6);
        wrap.appendChild(output);
        grid.appendChild(wrap);
      });
    };
    appendVector({
      title: 'particle count per edge', field: 'particlesPerEdge', values: body.particlesPerEdge,
      labels: ['X', 'Y', 'Z'], min: 1, step: 1
    });
    appendDerivedVector({
      title: 'derived edge length (m)', field: 'sizeM', values: body.sizeM,
      labels: ['X', 'Y', 'Z']
    });
    appendVector({
      title: 'center position (m)', field: 'centerM', values: body.centerM,
      labels: ['X', 'Y', 'Z']
    });
    const temperatureLabel = document.createElement('div');
    temperatureLabel.className = 'sph-initial-body-row-label';
    temperatureLabel.textContent = 'temperature';
    grid.appendChild(temperatureLabel);
    appendInitialBodyNumberField(grid, {
      bodyId: body.id,
      field: 'temperatureK',
      label: 'K',
      value: body.temperatureK,
      min: Number.EPSILON
    });
    const velocity = document.createElement('details');
    velocity.className = 'sph-initial-body-velocity';
    const velocitySummary = document.createElement('summary');
    velocitySummary.textContent = 'initial velocity (m/s)';
    const velocityGrid = document.createElement('div');
    velocityGrid.className = 'sph-initial-body-grid';
    body.velocityMPerS.forEach((value, axis) => appendInitialBodyNumberField(velocityGrid, {
      bodyId: body.id,
      field: 'velocityMPerS',
      axis,
      label: ['X', 'Y', 'Z'][axis],
      value
    }));
    velocity.append(velocitySummary, velocityGrid);
    grid.appendChild(velocity);
    card.append(head, grid);
    return card;
  }

  function renderInitialBodiesEditor() {
    initialBodiesEl.replaceChildren();
    const bodies = currentInitialBodies?.bodies || [];
    if (bodies.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'sph-initial-bodies-help';
      empty.textContent = 'No initial bodies. Add one to create material in the simulation.';
      initialBodiesEl.appendChild(empty);
    }
    for (let index = 0; index < bodies.length; index += 1) {
      initialBodiesEl.appendChild(createInitialBodyCard(bodies[index], index, bodies.length));
    }
    overlay.__sphInitialBodies = currentInitialBodies;
  }

  function bodyFromCommittedCard(card) {
    const bodyId = card.dataset.bodyId;
    const existing = currentInitialBodies.bodies.find((body) => body.id === bodyId);
    if (!existing) throw new Error(`Initial body '${bodyId}' no longer exists.`);
    const valueFor = (field, axis = null) => {
      const selector = axis == null
        ? `[data-body-field="${field}"]`
        : `[data-body-field="${field}"][data-axis="${axis}"]`;
      return card.querySelector(selector)?.value;
    };
    const particlesPerEdge = [0, 1, 2].map(
      (axis) => valueFor('particlesPerEdge', axis)
    );
    return {
      ...existing,
      material: valueFor('material'),
      sizeM: deriveSphInitialBodySizeM(existing, particlesPerEdge),
      centerM: [0, 1, 2].map((axis) => valueFor('centerM', axis)),
      temperatureK: valueFor('temperatureK'),
      particlesPerEdge,
      velocityMPerS: [0, 1, 2].map((axis) => valueFor('velocityMPerS', axis))
    };
  }

  function commitInitialBodyCard(card) {
    try {
      const nextBody = bodyFromCommittedCard(card);
      currentInitialBodies = validateInitialBodiesEditorState(
        currentInitialBodies.bodies.map((body) => body.id === nextBody.id ? nextBody : body)
      );
      setInitialBodiesEditorError();
      renderInitialBodiesEditor();
      scenarioPresetSelect.value = 'custom';
      scheduleDemoRebuild({ delayMs: INITIAL_BODY_EDITOR_REBUILD_DEBOUNCE_MS });
    } catch (error) {
      setInitialBodiesEditorError(error, { blocksSimulation: true });
    }
  }

  function applyInitialBodiesMutation(mutate) {
    try {
      currentInitialBodies = validateInitialBodiesEditorState(mutate(currentInitialBodies));
      setInitialBodiesEditorError();
      renderInitialBodiesEditor();
      scenarioPresetSelect.value = 'custom';
      scheduleDemoRebuild({ delayMs: INITIAL_BODY_EDITOR_REBUILD_DEBOUNCE_MS });
    } catch (error) {
      setInitialBodiesEditorError(error, { blocksSimulation: true });
    }
  }

  initialBodiesEl.addEventListener('change', (event) => {
    if (!initialBodiesEditorReady) return;
    const input = event.target.closest('[data-body-field]');
    if (!input || !initialBodiesEl.contains(input)) return;
    const card = input.closest('.sph-initial-body-card');
    if (card) commitInitialBodyCard(card);
  });
  initialBodiesEl.addEventListener('click', (event) => {
    if (!initialBodiesEditorReady) return;
    const button = event.target.closest('[data-body-action]');
    if (!button || !initialBodiesEl.contains(button)) return;
    const bodyId = button.dataset.bodyId;
    const index = currentInitialBodies.bodies.findIndex((body) => body.id === bodyId);
    if (index < 0) return;
    if (button.dataset.bodyAction === 'duplicate') {
      applyInitialBodiesMutation((value) => duplicateSphInitialBody(value, bodyId));
    } else if (button.dataset.bodyAction === 'remove' && currentInitialBodies.bodies.length > 1) {
      applyInitialBodiesMutation((value) => value.bodies.filter((body) => body.id !== bodyId));
    } else if (button.dataset.bodyAction === 'move-up' && index > 0) {
      applyInitialBodiesMutation((value) => moveSphInitialBody(value, bodyId, index - 1));
    } else if (button.dataset.bodyAction === 'move-down' && index < currentInitialBodies.bodies.length - 1) {
      applyInitialBodiesMutation((value) => moveSphInitialBody(value, bodyId, index + 1));
    }
  });
  addInitialBodyButton.addEventListener('click', () => {
    if (!initialBodiesEditorReady) return;
    applyInitialBodiesMutation((value) => {
      const identity = allocateNextSphInitialBodyIdentity(value);
      const boxDimensionsM = boxDimensionsFromControls();
      const template = value.bodies[value.bodies.length - 1] || {
        material: elementSelects.drop.value || DROP_MATERIAL_DEFAULT,
        sizeM: [0.6, 0.6, 0.6],
        centerM: [boxDimensionsM[0] / 2, 0.3, boxDimensionsM[2] / 2],
        temperatureK: DROP_TEMP_DEFAULT_K,
        particlesPerEdge: [3, 3, 3],
        velocityMPerS: [0, 0, 0]
      };
      const verticalPitchM = template.sizeM[1] / template.particlesPerEdge[1];
      return [
        ...value.bodies,
        {
          ...template,
          id: identity.id,
          domainId: identity.domainId,
          centerM: [
            template.centerM[0],
            template.centerM[1] + template.sizeM[1] + verticalPitchM,
            template.centerM[2]
          ],
          velocityMPerS: [0, 0, 0],
          legacyRole: undefined
        }
      ].map((body) => {
        if (body.legacyRole == null) {
          const { legacyRole, ...withoutLegacyRole } = body;
          return withoutLegacyRole;
        }
        return body;
      });
    });
  });

  const statusEl = overlay.querySelector('#sph-status');
  const warningBarEl = overlay.querySelector('#sph-warning-bar');
  const fpsEl = overlay.querySelector('#sph-fps');
  const sceneContainer = overlay.querySelector('#sph-scene');

  // URL state: every control is encoded in the location hash so a refresh restores the full setup.
  // Query params are also accepted for direct links, then normalized into the hash on first sync.
  const urlControls = {
    ...environmentInputs,
    scenario: scenarioPresetSelect,
    wxmin: wallInputs.xMin, wxmax: wallInputs.xMax, wymin: wallInputs.yMin, wymax: wallInputs.yMax, wzmin: wallInputs.zMin, wzmax: wallInputs.zMax,
    drop: elementSelects.drop, base: elementSelects.base,
    dropt: tempInputs.drop, baset: tempInputs.base,
    iceh: heightInputs.ice, ironh: heightInputs.iron,
    boxx: boxInputs.x, boxy: boxInputs.y, boxz: boxInputs.z,
    dropn: countInputs.drop, basen: countInputs.base,
    mech: mechanicsModeSelect,
    lawmech: lawInputs.mechanics,
    lawg: lawInputs.gravity,
    laweos: lawInputs.eos,
    lawp: lawInputs.pressure,
    lawt: lawInputs.thermal,
    lawr: lawInputs.reactions,
    reactionActivationPolicy: reactionActivationPolicySelect,
    lawv: lawInputs.viscosity,
    lawst: lawInputs.surfaceTension,
    ss: architectureInputs.ss,
    schroederTwoLevel: architectureInputs.schroederTwoLevel,
    schroederActiveNodeIndex: architectureInputs.schroederActiveNodeIndex,
    schroederActiveNodeSortedIndex:
      architectureInputs.schroederActiveNodeSortedIndex,
    schroederLawQueue: architectureInputs.schroederLawQueue,
    schroederLawNeighborCandidates:
      architectureInputs.schroederLawNeighborCandidates,
    schroederCrossLevelCoupling:
      architectureInputs.schroederCrossLevelCoupling,
    schroederPhaseVolumeMigration:
      architectureInputs.schroederPhaseVolumeMigration,
    schroederMechanicsFieldPairV2:
      architectureInputs.schroederMechanicsFieldPairV2,
    contactSolver: architectureInputs.contactSolver,
    surfaceOverlay: architectureInputs.surfaceOverlay,
    schroederTwoLevelAuthority: twoLevelAuthoritySelect,
    schroederTwoLevelSubsteps: executionInputs.schroederTwoLevelSubsteps,
    residentStepsPerSchedule: executionInputs.residentStepsPerSchedule,
    cfl: executionInputs.cfl,
    cflSafety: executionInputs.cflSafety,
    workerParticleOverlay: architectureInputs.workerParticleOverlay,
    blob: blobInput,
    lighting: lightingModeSelect,
    bg: backgroundColorInput,
    bgimg: backgroundImageSelect
  };
  function canonicalMountedLocationWithHash(
    params,
    { clearSearchKeys = [] } = {}
  ) {
    const search = new URLSearchParams(window.location.search);
    for (const key of clearSearchKeys) search.delete(key);
    const query = search.toString();
    const hash = params.toString();
    return `${window.location.pathname}${query ? `?${query}` : ''}${hash ? `#${hash}` : ''}`;
  }
  function urlValueForControl(key, el) {
    if (
      key === 'bgimg'
      && el?.value === SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE
    ) {
      // Local object URLs and filenames are intentionally session-only.
      return '';
    }
    if (key === 'bgimg' && el?.value === '') {
      return 'none';
    }
    return el?.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value;
  }
  function applyUrlValueToControl(key, el, value) {
    if (el?.type === 'checkbox') {
      el.checked = !['0', 'false', 'off', 'no'].includes(String(value).toLowerCase());
      return;
    }
    const previous = el.value;
    const normalized = normalizeUrlControlValue(key, value);
    el.value = normalized;
    if (key === 'bgimg' && normalized === '') {
      return;
    }
    // A select with no matching option collapses to '', which downstream
    // consumers treat as a real (empty) material/mode and hang or fail
    // silently. Unknown URL values keep the control's default instead.
    if (el.tagName === 'SELECT' && el.value === '' && previous !== '') {
      if (Object.hasOwn(environmentInputs, key)) {
        const invalid = document.createElement('option');
        invalid.value = String(value); invalid.textContent = `Invalid atmosphere: ${value}`;
        el.appendChild(invalid); el.value = String(value);
        return;
      }
      el.value = previous;
    }
  }
  let activeEshkolSse1EngineEnabled = false;
  function applyUrlToControls() {
    const query = (studioManaged || launchParams != null)
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);
    const hash = (studioManaged || launchParams != null)
      ? new URLSearchParams(Object.entries(scalarLaunchParams))
      : new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const rawEngineParam = String(hash.get('engine') ?? query.get('engine') ?? '').trim().toLowerCase();
    const rawSse1Param = hash.get('eshkolSse1Engine') ?? query.get('eshkolSse1Engine');
    activeEshkolSse1EngineEnabled = (
      rawEngineParam === 'eshkol-sse1'
      || (rawSse1Param != null && rawSse1Param !== '' && !['0', 'false', 'off', 'no'].includes(String(rawSse1Param).trim().toLowerCase()))
    );
    overlay.__sphEshkolSse1EngineEnabled = activeEshkolSse1EngineEnabled;
    // Same fallback as the mount-time preset: a `custom` hash (written by a
    // control edit) shadows the query's preset id but is not itself a preset.
    const requestedPreset = sphPhaseScenarioPresetById(hash.get('scenario'))
      ?? sphPhaseScenarioPresetById(query.get('scenario'));
    if (requestedPreset) {
      scenarioPresetSelect.value = requestedPreset.id;
      for (const [key, value] of Object.entries(requestedPreset.controls)) {
        const el = urlControls[key];
        if (el) applyUrlValueToControl(key, el, value);
      }
    }
    for (const [key, el] of Object.entries(urlControls)) {
      const v = hash.get(key) ?? query.get(key) ?? requestedPreset?.runtime?.[key];
      if (v != null && (v !== '' || Object.hasOwn(environmentInputs, key))) applyUrlValueToControl(key, el, v);
    }
    const legacyInitialBodies = legacyInitialBodiesFromProxyControls();
    const serializedInitialBodies = hash.get('bodies')
      ?? query.get('bodies')
      ?? requestedPreset?.runtime?.bodies;
    let explicitInitialBodiesDifferFromPreset = false;
    if (serializedInitialBodies != null && serializedInitialBodies !== '') {
      try {
        currentInitialBodies = validateInitialBodiesEditorState(
          parseSphInitialBodies(serializedInitialBodies)
        );
        const expectedPresetInitialBodies = requestedPreset?.runtime?.bodies
          ? validateInitialBodiesEditorState(
              parseSphInitialBodies(requestedPreset.runtime.bodies)
            )
          : legacyInitialBodies;
        explicitInitialBodiesDifferFromPreset =
          serializeSphInitialBodies(currentInitialBodies)
          !== serializeSphInitialBodies(expectedPresetInitialBodies);
        setInitialBodiesEditorError();
      } catch (error) {
        currentInitialBodies = legacyInitialBodies;
        setInitialBodiesEditorError(
          `The bodies URL value is invalid; legacy controls were restored instead. ${error instanceof Error ? error.message : String(error)}`
        );
      }
    } else {
      currentInitialBodies = legacyInitialBodies;
      setInitialBodiesEditorError();
    }
    renderInitialBodiesEditor();
    if (requestedPreset) {
      const presetDiffers = Object.entries(requestedPreset.controls).some(([key, expected]) => {
        const explicitValue = hash.get(key) ?? query.get(key);
        const control = urlControls[key];
        if (explicitValue == null || explicitValue === '' || !control) return false;
        return urlValueForControl(key, control) !== String(expected);
      });
      if (presetDiffers || explicitInitialBodiesDifferFromPreset) {
        scenarioPresetSelect.value = 'custom';
      }
    }
  }
  const mountedRuntimeControlKeys = new Set([
    'mech',
    'reactionActivationPolicy',
    'ss',
    'schroederTwoLevel',
    'schroederActiveNodeIndex',
    'schroederActiveNodeSortedIndex',
    'schroederLawQueue',
    'schroederLawNeighborCandidates',
    'schroederCrossLevelCoupling',
    'schroederPhaseVolumeMigration',
    'schroederMechanicsFieldPairV2',
    'contactSolver',
    'surfaceOverlay',
    'schroederTwoLevelAuthority',
    'schroederTwoLevelSubsteps',
    'residentStepsPerSchedule',
    'cfl',
    'cflSafety',
    'workerParticleOverlay'
  ]);
  const mountedPresentationPolicyResetKeys = Object.freeze([
    'renderer',
    'rendererPresentation',
    'rendererPresentationUnsafe',
    'rendererResidentDevice',
    'surfaceBufferPresentation',
    'surfaceDraw',
    'surfaceDrawDiagnostic',
    'surfaceOverlay',
    'renderOwnership',
    'renderOwner',
    'peercomputeRenderOwnership',
    'workerOffscreenPresentation',
    'workerParticleOverlay',
    'residentWorkers',
    'residentComputeManagerMode',
    'residentStepsPerScheduleMax',
    'residentMaxStepsPerSchedule',
    'residentVisualStepsMax'
  ]);
  const mountedHierarchyPolicyResetKeys = Object.freeze([
    'schroeder',
    'ss',
    'schroederSimulation',
    'schroederLevel',
    'schroederSelectedLevel',
    'ssLevel',
    'schroederMinLevel',
    'ssMinLevel',
    'schroederMaxLevel',
    'ssMaxLevel',
    'schroederBaseGridSpacing',
    'schroederBaseGridSpacingM',
    'schroederPortableSummary',
    'ssPortableSummary',
    'schroederActiveNodeIndex',
    'ssIndex',
    'schroederActiveNodeSortedIndex',
    'ssSortedIndex',
    'schroederActiveNodeSortedIndexPolicy',
    'schroederLawQueue',
    'schroederLawNeighbors',
    'schroederLawNeighborCandidates',
    'schroederCrossLevelCoupling',
    'schroederPhaseVolumeMigration',
    'ssPhaseVolumeMigration',
    'schroederPhaseSlotRefinement',
    'schroederLiquidPhaseSlotRefinement',
    'liquidPhaseSlotRefinement',
    'schroederTwoLevel',
    'ssTwoLevel',
    'schroederTwoLevelAuthority',
    'schroederTwoLevelSubsteps',
    'schroederMechanicsFieldPairV2',
    'ssMechanicsFieldPairV2'
  ]);
  const mountedPresetRuntimeResetKeys = Object.freeze([
    // Mechanics is a preset control rather than runtime metadata, but it must
    // be cleared alongside mount-time policy. Otherwise "Preset defaults"
    // can resurrect worker SS around a stale Plain-SPH opt-out.
    'mech',
    'sdt',
    'exactEnergyLedger',
    'thermalDormancyK',
    'reactionDormancy',
    'thermalPotential',
    'rigidSolids',
    'cfl',
    'cflSafety',
    'implicitPressure',
    'implicitCfl',
    'implicitIters',
    'implicitPrecond',
    'implicitTol',
    'avAlpha',
    'diffAlpha',
    'wallAlpha',
    'sep',
    'sepVel',
    'reactionProductReserveMinimumLiveFraction',
    'reactionProductReserveExactDiscovery',
    'splitSpareLineages',
    'reactionActivationPolicy',
    'hydroInit',
    'residentStepsPerSchedule',
    'residentStepBatch',
    'residentVisualSteps',
    'residentInterfaceRefreshMode',
    'residentInterfaceRefresh',
    'residentPostStepInterfaceRefresh',
    'sceneLengthScale',
    'wallModel',
    'cameraPositionNormalized',
    'cameraTargetNormalized',
    'bodies',
    'contactSolver',
    'contactJacobiIterations',
    'contactCleanupPasses',
    'contactInnerRounds',
    'ambientPressurePa',
    'submitBurstSteps',
    'realtimePacing',
    'workerLivePreview',
    'compactMechanicsView',
    'observeSpatialAuthority',
    'spatialChurnProfile',
    ...mountedPresentationPolicyResetKeys,
    ...mountedHierarchyPolicyResetKeys
  ]);
  let mountedRuntimeControlReloadPending = false;
  function readArchitectureControlState({ normalizeDependencies = false } = {}) {
    return resolveSphMountedArchitectureControlState({
      mechanicsMode: mechanicsModeSelect.value,
      ss: architectureInputs.ss.checked,
      twoLevel: architectureInputs.schroederTwoLevel.checked,
      activeNodeIndex: architectureInputs.schroederActiveNodeIndex.checked,
      activeNodeSortedIndex:
        architectureInputs.schroederActiveNodeSortedIndex.checked,
      lawQueue: architectureInputs.schroederLawQueue.checked,
      lawNeighborCandidates:
        architectureInputs.schroederLawNeighborCandidates.checked,
      crossLevelCoupling:
        architectureInputs.schroederCrossLevelCoupling.checked,
      phaseVolumeMigration:
        architectureInputs.schroederPhaseVolumeMigration.checked,
      mechanicsFieldPairV2:
        architectureInputs.schroederMechanicsFieldPairV2.checked,
      contactSolver: architectureInputs.contactSolver.checked,
      surfaceDraw: renderModeSelect.value || 'auto',
      surfaceOverlay: architectureInputs.surfaceOverlay.checked,
      workerParticleOverlay: architectureInputs.workerParticleOverlay.checked,
      twoLevelAuthority: twoLevelAuthoritySelect.value,
      fineSubsteps: executionInputs.schroederTwoLevelSubsteps.value,
      normalizeDependencies
    });
  }
  function syncArchitectureControlDependencies({ normalizeDependencies = false } = {}) {
    const state = readArchitectureControlState({ normalizeDependencies });
    if (normalizeDependencies) {
      architectureInputs.ss.checked = state.ss;
      architectureInputs.schroederTwoLevel.checked = state.twoLevel;
      architectureInputs.schroederActiveNodeIndex.checked = state.activeNodeIndex;
      architectureInputs.schroederActiveNodeSortedIndex.checked =
        state.activeNodeSortedIndex;
      architectureInputs.schroederLawQueue.checked = state.lawQueue;
      architectureInputs.schroederLawNeighborCandidates.checked =
        state.lawNeighborCandidates;
      architectureInputs.schroederCrossLevelCoupling.checked =
        state.crossLevelCoupling;
      architectureInputs.schroederPhaseVolumeMigration.checked =
        state.phaseVolumeMigration;
      architectureInputs.schroederMechanicsFieldPairV2.checked =
        state.mechanicsFieldPairV2;
      architectureInputs.contactSolver.checked = state.contactSolver;
      architectureInputs.surfaceOverlay.checked = state.surfaceOverlay;
      architectureInputs.workerParticleOverlay.checked = state.workerParticleOverlay;
      twoLevelAuthoritySelect.value = state.twoLevelAuthority;
      executionInputs.schroederTwoLevelSubsteps.value = String(state.fineSubsteps);
    }
    architectureInputs.ss.disabled = state.disabled.ss;
    architectureInputs.schroederTwoLevel.disabled = state.disabled.twoLevel;
    architectureInputs.schroederActiveNodeIndex.disabled = state.disabled.activeNodeIndex;
    architectureInputs.schroederActiveNodeSortedIndex.disabled =
      state.disabled.activeNodeSortedIndex;
    architectureInputs.schroederLawQueue.disabled = state.disabled.lawQueue;
    architectureInputs.schroederLawNeighborCandidates.disabled =
      state.disabled.lawNeighborCandidates;
    architectureInputs.schroederCrossLevelCoupling.disabled =
      state.disabled.crossLevelCoupling;
    architectureInputs.schroederPhaseVolumeMigration.disabled =
      state.disabled.phaseVolumeMigration;
    architectureInputs.schroederMechanicsFieldPairV2.disabled =
      state.disabled.mechanicsFieldPairV2;
    architectureInputs.contactSolver.disabled = state.disabled.contactSolver;
    architectureInputs.workerParticleOverlay.disabled =
      state.disabled.workerParticleOverlay;
    twoLevelAuthoritySelect.disabled = state.disabled.twoLevelAuthority;
    executionInputs.schroederTwoLevelSubsteps.disabled = state.disabled.fineSubsteps;
    executionInputs.schroederTwoLevelSubsteps.min = String(
      state.authoritativeFineSubstepMinimum
    );
    const invalidAuthoritativeFineSubsteps = Boolean(
      state.normalizedTwoLevel
      && state.twoLevelAuthority === 'authoritative'
      && state.fineSubsteps < 2
    );
    executionInputs.schroederTwoLevelSubsteps.setCustomValidity(
      invalidAuthoritativeFineSubsteps
        ? 'Authoritative two-level mechanics requires at least two fine substeps.'
        : ''
    );
    architectureProfileSelect.value = state.profile;
    overlay.__sphMountedArchitectureControlState = state;
    return state;
  }
  function architectureProfileFromControls() {
    return readArchitectureControlState().profile;
  }
  function validateMountedArchitectureControls() {
    const state = syncArchitectureControlDependencies({
      normalizeDependencies: false
    });
    for (const input of Object.values(executionInputs)) {
      if (typeof input.checkValidity === 'function' && !input.checkValidity()) {
        input.reportValidity?.();
        throw new RangeError(input.validationMessage || 'Invalid architecture execution value.');
      }
    }
    if (state.dependencyIssues.length > 0) {
      throw new RangeError(
        `Architecture controls are inconsistent: ${state.dependencyIssues.join(', ')}.`
      );
    }
    return state;
  }
  function replaceMountedRuntimeHashAndReload({
    reason = 'mounted-runtime-control-change',
    resetToPreset = false,
    architectureStateOverride = null
  } = {}) {
    syncUrlFromControls();
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const controlledKeys = [...mountedRuntimeControlKeys];
    const clearedSearchKeys = new Set([
      ...controlledKeys,
      ...mountedPresentationPolicyResetKeys,
      ...mountedHierarchyPolicyResetKeys
    ]);
    if (resetToPreset) {
      for (const key of mountedPresetRuntimeResetKeys) params.delete(key);
      for (const key of mountedPresetRuntimeResetKeys) clearedSearchKeys.add(key);
      // A mount-time architecture override intentionally marks the visible
      // scenario selector Custom. "Preset defaults" still means the scenario
      // named by the current URL, so fall back to the preset resolved when
      // this mount was created instead of restoring only its visible controls.
      const presetEntry = sphPhaseScenarioPresetById(scenarioPresetSelect.value)
        || initialScenarioPreset;
      for (const [key, value] of Object.entries(presetEntry?.runtime || {})) {
        if (value != null && value !== '') params.set(key, String(value));
      }
      // The selected scenario already supplies its surface mode at mount.
      // Keeping it in the hash would misrepresent preset runtime as a user
      // diagnostic override and steal display ownership from the SS worker.
      params.delete('surfaceDraw');
      params.delete('surfaceDrawDiagnostic');
    } else {
      const architectureState = architectureStateOverride
        ?? syncArchitectureControlDependencies({ normalizeDependencies: true });
      const architectureControlValues = {
        mech: architectureState.mechanicsMode,
        ss: architectureState.ss ? '1' : '0',
        schroederTwoLevel: architectureState.twoLevel ? '1' : '0',
        schroederActiveNodeIndex:
          architectureState.activeNodeIndex ? '1' : '0',
        schroederActiveNodeSortedIndex:
          architectureState.activeNodeSortedIndex ? '1' : '0',
        schroederLawQueue: architectureState.lawQueue ? '1' : '0',
        schroederLawNeighborCandidates:
          architectureState.lawNeighborCandidates ? '1' : '0',
        schroederCrossLevelCoupling:
          architectureState.crossLevelCoupling ? '1' : '0',
        schroederPhaseVolumeMigration:
          architectureState.phaseVolumeMigration ? '1' : '0',
        schroederMechanicsFieldPairV2:
          architectureState.mechanicsFieldPairV2 ? '1' : '0',
        contactSolver: architectureState.contactSolver ? '1' : '0',
        surfaceOverlay: architectureState.surfaceOverlay ? '1' : '0',
        workerParticleOverlay:
          architectureState.workerParticleOverlay ? '1' : '0',
        schroederTwoLevelAuthority: architectureState.twoLevelAuthority,
        schroederTwoLevelSubsteps: String(architectureState.fineSubsteps)
      };
      for (const key of controlledKeys) {
        const value = architectureControlValues[key];
        if (value != null) {
          params.set(key, value);
          continue;
        }
        const control = urlControls[key];
        if (control) params.set(key, urlValueForControl(key, control));
      }
      const workerProfile = architectureState.normalizedWorkerSs;
      params.set('renderer', workerProfile ? 'native-webgpu' : 'webgl');
      params.set(
        'renderOwnership',
        workerProfile
          ? 'worker-owned-resident-render-producer'
          : 'main-thread-renderer'
      );
      params.set('workerOffscreenPresentation', workerProfile ? '1' : '0');
      params.set(
        'surfaceDraw',
        workerProfile ? 'native-webgpu-surface-consumer' : 'auto'
      );
      params.set('surfaceOverlay', architectureState.surfaceOverlay ? '1' : '0');
      params.set('contactSolver', architectureState.contactSolver ? '1' : '0');
      // The interactive mount requires its supervised runtime Worker even
      // when presentation is a main-thread diagnostic.
      params.set('residentWorkers', '1');
      params.set(
        'residentComputeManagerMode',
        workerProfile ? 'worker-owned-resident-lane' : 'direct'
      );
      params.set('schroederLevel', '0');
      params.set('schroederMinLevel', '0');
      params.set(
        'schroederMaxLevel',
        architectureState.twoLevel ? '1' : '0'
      );
      params.set('schroederPortableSummary', workerProfile ? '1' : '0');
    }
    // Once the exact mount-time policy is serialized, freeze old-page URL
    // writers until navigation commits. Async rebuild/render callbacks can
    // otherwise run syncUrlFromControls() in this brief window and erase
    // non-visible architecture keys such as renderOwnership.
    mountedRuntimeControlReloadPending = true;
    overlay.__sphMountedRuntimeControlReload = {
      schema: 'peercompute.ulg.sph-mounted-runtime-control-reload.v0',
      status: 'mounted-runtime-controls-serialized-for-reload',
      reason,
      profile: resetToPreset ? 'preset' : architectureProfileFromControls(),
      updatedAtMs: performance.now()
    };
    window.history.replaceState(
      null,
      '',
      canonicalMountedLocationWithHash(params, {
        clearSearchKeys: [...clearedSearchKeys]
      })
    );
    window.location.reload();
  }
  function applyArchitectureProfile(profile) {
    if (profile === 'custom') {
      architectureProfileSelect.value = architectureProfileFromControls();
      return;
    }
    if (profile === 'preset') {
      replaceMountedRuntimeHashAndReload({
        reason: 'architecture-profile-preset-defaults',
        resetToPreset: true
      });
      return;
    }
    const workerProfile = profile !== 'main-thread-diagnostic';
    mechanicsModeSelect.value = 'mlsmpm';
    architectureInputs.ss.checked = workerProfile;
    architectureInputs.schroederTwoLevel.checked =
      profile === 'ss-two-authoritative-worker'
      || profile === 'ss-two-observation-worker';
    twoLevelAuthoritySelect.value = profile === 'ss-two-authoritative-worker'
      ? 'authoritative'
      : 'observation';
    architectureInputs.schroederActiveNodeIndex.checked = workerProfile;
    architectureInputs.schroederActiveNodeSortedIndex.checked = workerProfile;
    architectureInputs.schroederLawQueue.checked = workerProfile;
    architectureInputs.schroederLawNeighborCandidates.checked = workerProfile;
    architectureInputs.schroederCrossLevelCoupling.checked =
      profile === 'ss-two-observation-worker';
    architectureInputs.schroederPhaseVolumeMigration.checked = workerProfile;
    architectureInputs.schroederMechanicsFieldPairV2.checked =
      architectureInputs.schroederTwoLevel.checked;
    architectureInputs.contactSolver.checked = true;
    architectureInputs.surfaceOverlay.checked = false;
    architectureInputs.workerParticleOverlay.checked = false;
    executionInputs.schroederTwoLevelSubsteps.value = '2';
    renderModeSelect.value = workerProfile
      ? 'native-webgpu-surface-consumer'
      : 'auto';
    const architectureState = syncArchitectureControlDependencies({
      normalizeDependencies: true
    });
    replaceMountedRuntimeHashAndReload({
      reason: `architecture-profile-${profile}`,
      architectureStateOverride: architectureState
    });
  }
  const initialQuery = (studioManaged || launchParams != null)
    ? new URLSearchParams()
    : new URLSearchParams(window.location.search);
  const initialHash = (studioManaged || launchParams != null)
    ? new URLSearchParams(Object.entries(scalarLaunchParams))
    : new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const initialEngineParam = String(
    initialHash.get('engine')
      ?? initialQuery.get('engine')
      ?? ''
  ).trim().toLowerCase();
  const initialEshkolSse1Param = initialHash.get('eshkolSse1Engine') ?? initialQuery.get('eshkolSse1Engine');
  activeEshkolSse1EngineEnabled = (
    initialEngineParam === 'eshkol-sse1'
    || (initialEshkolSse1Param != null
      && initialEshkolSse1Param !== ''
      && !['0', 'false', 'off', 'no'].includes(String(initialEshkolSse1Param).trim().toLowerCase()))
  );
  overlay.__sphEshkolSse1EngineEnabled = activeEshkolSse1EngineEnabled;
  // The hash's scenario wins, but a control edit rewrites it to `custom`
  // (not a preset id). The query still names the preset the page was opened
  // with, so fall back to it — otherwise "Preset defaults" on an edited
  // `?scenario=X#scenario=custom` tab has no preset runtime to restore.
  const initialHashScenarioPreset =
    sphPhaseScenarioPresetById(initialHash.get('scenario'));
  const initialScenarioPreset =
    initialHashScenarioPreset
    ?? sphPhaseScenarioPresetById(initialQuery.get('scenario'));
  const initialScenarioRuntime = initialScenarioPreset?.runtime || {};
  const initialHashScenarioId = initialHash.get('scenario');
  const initialQueryScenarioId = initialQuery.get('scenario');
  const cameraQueryMatchesSelectedScenario = initialHashScenarioId == null
    || initialQueryScenarioId == null
    || initialHashScenarioId === initialQueryScenarioId;
  const initialCameraPositionNormalized =
    initialHash.get('cameraPositionNormalized')
    ?? (cameraQueryMatchesSelectedScenario
      ? initialQuery.get('cameraPositionNormalized')
      : null)
    ?? initialScenarioRuntime.cameraPositionNormalized
    ?? null;
  const initialCameraTargetNormalized =
    initialHash.get('cameraTargetNormalized')
    ?? (cameraQueryMatchesSelectedScenario
      ? initialQuery.get('cameraTargetNormalized')
      : null)
    ?? initialScenarioRuntime.cameraTargetNormalized
    ?? null;
  // The mechanics select only receives the URL value at applyUrlToControls()
  // (just before the first build) - init-time policy decisions that key on
  // the integrator must read the URL directly or they see the default.
  const initialMechanicsMode = (() => {
    const raw = String(
      initialHash.get('mech')
      ?? initialQuery.get('mech')
      ?? initialScenarioPreset?.controls?.mech
      ?? ''
    ).trim().toLowerCase();
    return MECHANICS_MODE_OPTIONS.some(([value]) => value === raw) ? raw : MECHANICS_MODE_DEFAULT;
  })();
  const preserveDrawingBufferForCapture = ['1', 'true', 'yes'].includes(
    String(initialHash.get('visualCapture') ?? initialQuery.get('visualCapture') ?? '').toLowerCase()
  );
  const initialResidentAutoParam = String(
    initialHash.get('residentAuto')
      ?? initialQuery.get('residentAuto')
      ?? '1'
  ).toLowerCase();
  const initialResidentAutoEnabled = !['0', 'false', 'off', 'no', 'manual'].includes(initialResidentAutoParam);
  function booleanUrlParam(value, fallback = false) {
    if (value == null || value === '') return fallback;
    return !['0', 'false', 'off', 'no', 'manual'].includes(String(value).toLowerCase());
  }
  function positiveIntegerUrlParam(value) {
    if (value == null || value === '') return null;
    const number = Math.round(Number(value));
    return Number.isFinite(number) && number > 0 ? number : null;
  }
  function nonNegativeIntegerUrlParam(value) {
    if (value == null || value === '') return null;
    const number = Math.round(Number(value));
    return Number.isFinite(number) && number >= 0 ? number : null;
  }
  function positiveNumberUrlParam(value) {
    if (value == null || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
  }
  const initialSceneLengthScale = positiveNumberUrlParam(
    initialHash.get('sceneLengthScale')
      ?? initialQuery.get('sceneLengthScale')
      ?? initialScenarioRuntime.sceneLengthScale
  ) ?? 1;
  // Wall models: a passive finite container by default (honest walls),
  // controlled fixed-temperature faces, or adiabatic.
  const initialWallModel = (() => {
    const value = String(
      initialHash.get('wallModel')
        ?? initialQuery.get('wallModel')
        ?? initialScenarioRuntime.wallModel
        ?? 'finite-heat-capacity-lumped-face'
    ).trim();
    return ['adiabatic', 'infinite-fixed-temperature-reservoir']
      .includes(value)
      ? value
      : 'finite-heat-capacity-lumped-face';
  })();
  const initialResidentWorkersEnabled = booleanUrlParam(
    initialHash.get('residentWorkers')
      ?? initialQuery.get('residentWorkers')
      ?? initialScenarioRuntime.residentWorkers,
    true
  );
  const initialResidentStageWorkersEnabled = booleanUrlParam(
    initialHash.get('residentStageWorkers') ?? initialQuery.get('residentStageWorkers'),
    false
  );
  const initialResidentActiveGridEnabled = booleanUrlParam(
    initialHash.get('residentActiveGrid') ?? initialQuery.get('residentActiveGrid'),
    false
  );
  const initialResidentFuseSequenceEnabled = initialResidentActiveGridEnabled || booleanUrlParam(
    initialHash.get('residentFuseSequence') ?? initialQuery.get('residentFuseSequence'),
    true
  );
  const initialResidentActiveGridSafetyCells = positiveIntegerUrlParam(
    initialHash.get('residentActiveGridSafety') ?? initialQuery.get('residentActiveGridSafety')
  );
  const initialResidentQueueFenceEnabled = booleanUrlParam(
    initialHash.get('residentQueueFence')
      ?? initialQuery.get('residentQueueFence')
      ?? initialHash.get('residentMeasureQueueFence')
      ?? initialQuery.get('residentMeasureQueueFence')
      ?? initialHash.get('residentGpuQueueFence')
      ?? initialQuery.get('residentGpuQueueFence'),
    false
  );
  // FIELD-0. The visible render field is built by the particle-parallel splat
  // rather than the dense per-cell gather. Measured on native Vulkan with the
  // queue-stage recorder, same scenario, identical output (466,033 triangles in
  // both arms, n=15): device render-field cost per build 24.3 ms dense versus
  // 3.8 ms splat, and renderRefreshTotalMs 40.8 ms versus 16.7 ms -- so the win
  // is at the total, not work moved between stages. ?sourceLocalField=0 falls
  // back to the dense gather, which the splat also does internally whenever it
  // refuses, so this default cannot lose a field.
  const initialSourceLocalRenderFieldEnabled = booleanUrlParam(
    initialHash.get('sourceLocalField')
      ?? initialQuery.get('sourceLocalField')
      ?? initialHash.get('sourceLocalRenderField')
      ?? initialQuery.get('sourceLocalRenderField'),
    true
  );
  const rawNativeRenderFieldMaxTotalCells = Number(
    initialHash.get('nativeRenderFieldMaxTotalCells')
      ?? initialQuery.get('nativeRenderFieldMaxTotalCells')
  );
  const initialNativeRenderFieldMaxTotalCells =
    Number.isFinite(rawNativeRenderFieldMaxTotalCells) && rawNativeRenderFieldMaxTotalCells >= 8
      ? Math.floor(rawNativeRenderFieldMaxTotalCells)
      : null;
  const rawNativeMcVertexRowsByteBudget = Number(
    initialHash.get('nativeMarchingCubesVertexRowsByteBudget')
      ?? initialQuery.get('nativeMarchingCubesVertexRowsByteBudget')
  );
  const initialNativeMarchingCubesVertexRowsByteBudget =
    Number.isFinite(rawNativeMcVertexRowsByteBudget) && rawNativeMcVertexRowsByteBudget >= 1024
      ? Math.floor(rawNativeMcVertexRowsByteBudget)
      : null;
  const initialResidentGpuTimestampProfilingEnabled = booleanUrlParam(
    initialHash.get('residentGpuTimestampProfile')
      ?? initialQuery.get('residentGpuTimestampProfile')
      ?? initialHash.get('residentGpuTimestamp')
      ?? initialQuery.get('residentGpuTimestamp'),
    false
  );
  const initialResidentGpuTimestampFeatureRequested = booleanUrlParam(
    initialHash.get('residentGpuTimestampFeature')
      ?? initialQuery.get('residentGpuTimestampFeature'),
    initialResidentGpuTimestampProfilingEnabled
  );
  const initialWorkerParticleOverlayEnabled = booleanUrlParam(
    initialHash.get('workerParticleOverlay')
      ?? initialQuery.get('workerParticleOverlay')
      ?? initialScenarioRuntime.workerParticleOverlay,
    false
  );
  const initialContactBinMetadataReadbackEnabled = booleanUrlParam(
    initialHash.get('contactBinMetadataReadback')
      ?? initialQuery.get('contactBinMetadataReadback')
      ?? initialHash.get('pressureInterfaceContactBinMetadataReadback')
      ?? initialQuery.get('pressureInterfaceContactBinMetadataReadback')
      ?? initialHash.get('contactKinematicsParticleBinMetadataReadback')
      ?? initialQuery.get('contactKinematicsParticleBinMetadataReadback'),
    false
  );
  const initialContactCleanupProfileReadbackEnabled = booleanUrlParam(
    initialHash.get('contactCleanupProfileReadback')
      ?? initialQuery.get('contactCleanupProfileReadback'),
    false
  );
  const initialReactionBinMetadataReadbackEnabled = booleanUrlParam(
    initialHash.get('reactionBinMetadataReadback')
      ?? initialQuery.get('reactionBinMetadataReadback')
      ?? initialHash.get('reactionParticleBinMetadataReadback')
      ?? initialQuery.get('reactionParticleBinMetadataReadback'),
    false
  );
  const initialGridCflFactor = (() => {
    const value = Number(
      initialHash.get('cfl')
      ?? initialQuery.get('cfl')
      ?? initialScenarioRuntime.cfl
    );
    return Number.isFinite(value) && value > 0 && value <= 2 ? value : null;
  })();
  const initialCflSafety = (() => {
    const value = Number(
      initialHash.get('cflSafety')
      ?? initialQuery.get('cflSafety')
      ?? initialScenarioRuntime.cflSafety
    );
    return Number.isFinite(value) && value > 0 && value <= 2 ? value : null;
  })();
  // A1 larger-dt slice: implicitPressure=1 turns the semi-implicit liquid
  // pressure solve on; implicitCfl = liquid c dt / dx (default 4, clamped to
  // the measured 6.4 envelope); implicitIters = CG iterations (default 10).
  const initialImplicitPressure = (() => {
    const pick = (key) => initialHash.get(key) ?? initialQuery.get(key) ?? initialScenarioRuntime[key];
    const raw = pick('implicitPressure');
    if (raw == null || !['1', 'true', 'on'].includes(String(raw))) return null;
    const cfl = Number(pick('implicitCfl'));
    const iters = Number(pick('implicitIters'));
    return {
      cflSafety: Number.isFinite(cfl) && cfl > 0 ? cfl : undefined,
      iterations: Number.isFinite(iters) && iters >= 1 ? Math.round(iters) : undefined,
      // implicitPrecond=1: Jacobi-preconditioned CG (A/B arm; off by default).
      jacobi: String(pick('implicitPrecond') ?? '0') === '1',
      // implicitTol = relative residual for the GPU-side early stop.
      relativeTolerance: Number.isFinite(Number(pick('implicitTol'))) && Number(pick('implicitTol')) > 0
        ? Number(pick('implicitTol')) : undefined
    };
  })();
  const initialSimDtS = (() => {
    const value = Number(
      initialHash.get('sdt')
      ?? initialQuery.get('sdt')
      ?? initialScenarioRuntime.sdt
    );
    return Number.isFinite(value) && value > 0 && value <= 0.01 ? value : null;
  })();
  // G2 integer energy ledger (g2-integer-ledger-proposal.md): the scene
  // declares exact mass and energy from its original cold state.
  let initialExactEnergyLedger = String(
    initialHash.get('exactEnergyLedger')
    ?? initialQuery.get('exactEnergyLedger')
    ?? initialScenarioRuntime.exactEnergyLedger
    ?? ''
  ) === '1';
  let initialDynamicHierarchyLod = String(
    initialHash.get('dynamicHierarchyLod')
    ?? initialQuery.get('dynamicHierarchyLod')
    ?? initialScenarioRuntime.dynamicHierarchyLod
    ?? ''
  ) === '1';
  const numericUrlOption = (key, { min = 0, max = 10 } = {}) => {
    const raw = initialHash.get(key) ?? initialQuery.get(key) ?? initialScenarioRuntime[key];
    // Absent params must stay null: Number(null) is 0, which silently
    // overrode tuned defaults (avAlpha/diffAlpha/wallAlpha) with 0.
    if (raw == null || raw === '') return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= min && value <= max ? value : null;
  };
  const initialArtificialViscosityAlpha = numericUrlOption('avAlpha');
  // G4 per-source thermal dormancy epsilon_T (K). The default is the exact
  // predicate, epsilon_T = 0 (bit-identical to ungated; plan/todo/
  // g4-dynamic-laws-proposal.md), so every configured preset routes its warm
  // thermal kernel through the same activation pipeline. epsilon_T > 0 is a
  // bounded approximation and stays an explicit opt-in;
  // thermalDormancyK=off restores the ungated route.
  const thermalDormancyRaw = String(initialHash.get('thermalDormancyK')
    ?? initialQuery.get('thermalDormancyK') ?? initialScenarioRuntime.thermalDormancyK ?? '');
  const initialThermalDormancyK = thermalDormancyRaw === 'off'
    ? null
    : (numericUrlOption('thermalDormancyK', { max: 1000 }) ?? 0);
  // G4 exact reaction node scope, on by default (exact, no epsilon);
  // reactionDormancy=0 restores the ungated route.
  const initialReactionDormancy = String(initialHash.get('reactionDormancy')
    ?? initialQuery.get('reactionDormancy') ?? initialScenarioRuntime.reactionDormancy ?? '1') !== '0';
  // G6 live caloric thermal potential closure loop, on by default for thermal
  // Schroeder scenes; thermalPotential=0 restores the direct-graph-only route.
  const initialThermalPotentialRaw = String(initialHash.get('thermalPotential')
    ?? initialQuery.get('thermalPotential') ?? initialScenarioRuntime.thermalPotential ?? '1');
  let initialThermalPotential = initialThermalPotentialRaw !== '0' && initialThermalPotentialRaw !== 'false';
  // G3 / A5 coherent rigid solids, on by default where physically admitted;
  // rigidSolids=0 restores continuum-only solids.
  const initialRigidSolidsRaw = String(initialHash.get('rigidSolids')
    ?? initialQuery.get('rigidSolids') ?? initialScenarioRuntime.rigidSolids ?? '1');
  const initialRigidSolids = initialRigidSolidsRaw !== '0' && initialRigidSolidsRaw !== 'false';
  const initialSolidFractureRaw = String(initialHash.get('solidFracture')
    ?? initialQuery.get('solidFracture') ?? initialScenarioRuntime.solidFracture ?? '1');
  const initialSolidFracture = initialSolidFractureRaw !== '0' && initialSolidFractureRaw !== 'false';
  const initialSolidMultilevelRaw = String(initialHash.get('solidMultilevel')
    ?? initialQuery.get('solidMultilevel') ?? initialScenarioRuntime.solidMultilevel ?? '1');
  const initialSolidMultilevel = initialSolidMultilevelRaw !== '0' && initialSolidMultilevelRaw !== 'false';
  const initialPeerRelayUrl = String(
    initialHash.get('peerRelay') ?? initialQuery.get('peerRelay') ?? initialScenarioRuntime.peerRelay ?? ''
  ).trim();
  const initialPeerRoomId = String(
    initialHash.get('peerRoom') ?? initialQuery.get('peerRoom') ?? initialScenarioRuntime.peerRoom ?? ''
  ).trim();
  const initialPeerIceConfig = buildBrowserIceConfiguration({
    stunUrls: String(initialHash.get('peerStun') ?? initialQuery.get('peerStun') ?? initialScenarioRuntime.peerStun ?? '').trim(),
    turnUrls: String(initialHash.get('peerTurn') ?? initialQuery.get('peerTurn') ?? initialScenarioRuntime.peerTurn ?? '').trim(),
    turnUsername: String(initialHash.get('peerTurnUser') ?? initialQuery.get('peerTurnUser') ?? initialScenarioRuntime.peerTurnUser ?? '').trim(),
    turnCredential: String(initialHash.get('peerTurnCred') ?? initialQuery.get('peerTurnCred') ?? initialScenarioRuntime.peerTurnCred ?? '').trim(),
    iceTransportPolicy: String(initialHash.get('icePolicy') ?? initialQuery.get('icePolicy') ?? initialScenarioRuntime.icePolicy ?? 'all').trim()
  });
  const initialPeerIceServers = initialPeerIceConfig.iceServers;
  const initialPeerIceTransportPolicy = initialPeerIceConfig.iceTransportPolicy;
  const initialHydrostaticInitialization = (() => {
    const raw = initialHash.get('hydroInit') ?? initialQuery.get('hydroInit');
    if (raw == null || raw === '') return null;
    return raw !== '0' && raw !== 'false';
  })();
  const initialLiquidVelocityDiffusionAlpha = numericUrlOption('diffAlpha');
  const initialLiquidWallDampingAlpha = numericUrlOption('wallAlpha');
  const initialParticleSeparationRelaxation = numericUrlOption('sep');
  const initialParticleSeparationVelocityDamping = numericUrlOption('sepVel', { max: 1 });
  const initialReactionProductReserveMinimumLiveFraction = numericUrlOption(
    'reactionProductReserveMinimumLiveFraction',
    { max: 1 }
  );
  // First-class air, slice 1: dormant lineages reserved for SS split children.
  const initialSplitSpareLineages = numericUrlOption('splitSpareLineages', { max: 1_000_000 });
  const initialReactionProductReserveExactDiscoveryRaw =
    initialHash.get('reactionProductReserveExactDiscovery')
    ?? initialQuery.get('reactionProductReserveExactDiscovery')
    ?? initialScenarioRuntime.reactionProductReserveExactDiscovery;
  const initialReactionProductReserveExactDiscovery = booleanUrlParam(
    initialReactionProductReserveExactDiscoveryRaw,
    false
  );
  // Contact-solver knobs. Absent params stay null so the scene's interactive
  // preset (16 Jacobi rounds, 512 cleanup passes) applies; out-of-range
  // values clamp, and the clamped value is what gets sealed into telemetry.
  const clampedContactUrlOption = (key, min, max) => {
    const raw = initialHash.get(key) ?? initialQuery.get(key) ?? initialScenarioRuntime[key];
    if (raw == null || raw === '') return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    return Math.min(max, Math.max(min, Math.round(value)));
  };
  const initialContactSolverEnabled = (() => {
    const raw = initialHash.get('contactSolver') ?? initialQuery.get('contactSolver') ?? initialScenarioRuntime.contactSolver;
    if (raw == null || raw === '') return true;
    return String(raw) !== '0' && String(raw) !== 'false';
  })();
  const initialContactJacobiIterations = clampedContactUrlOption('contactJacobiIterations', 1, 16);
  const initialContactCleanupPasses = clampedContactUrlOption('contactCleanupPasses', 16, 65536);
  // Opt-in inner solver rounds per cleanup pass (worker lane only):
  // each logical pass runs this many selection+apply+propagate rounds,
  // advancing several violation layers while paying the expansion, wall,
  // and evidence phases once. Compiled into the sealed solver-budget
  // shader variant; 1 preserves the historical pass bit-for-bit.
  const initialContactInnerRounds = clampedContactUrlOption(
    'contactInnerRounds',
    1,
    16
  );
  // Ambient (external) pressure is a physics boundary condition; it must be
  // an explicit input, never an implicit atmosphere. When present it takes
  // the explicit-ambient branch of resolveMlsMpmAmbientPressureEvidence and
  // wins over wall-ledger pressure feedback. '0' declares vacuum ambient.
  const initialAmbientPressurePaOverride = (() => {
    const raw = initialHash.get('ambientPressurePa')
      ?? initialQuery.get('ambientPressurePa')
      ?? initialScenarioRuntime.ambientPressurePa;
    if (raw == null || raw === '') return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  })();
  // M4 submit burst: K worker-lane steps per queue.submit flush. The worker
  // derives eligibility from its law-activation receipt; on ineligible lanes
  // the request is declared-and-ignored, never silently applied.
  const initialSubmitBurstSteps = clampedContactUrlOption(
    'submitBurstSteps',
    2,
    256
  );
  // A1 real-time pacing on the Tier-0 route (realtimePacing=1).
  const initialTier0RealtimePacing = ['1', 'true', 'on'].includes(String(
    initialHash.get('realtimePacing')
      ?? initialQuery.get('realtimePacing')
      ?? initialScenarioRuntime.realtimePacing
      ?? ''
  ));
  // Diagnostic: per-step canonical spatial-authority evidence readback.
  const initialObserveSpatialAuthority = (() => {
    const raw = initialHash.get('observeSpatialAuthority')
      ?? initialQuery.get('observeSpatialAuthority')
      ?? initialScenarioRuntime.observeSpatialAuthority;
    return String(raw ?? '') === '1';
  })();
  // Explicit consumer gate for the compact mechanics view (0 selects the
  // plain canonical V1 full-grid route).
  const initialConsumeCompactMechanicsView = (() => {
    const raw = initialHash.get('compactMechanicsView')
      ?? initialQuery.get('compactMechanicsView')
      ?? initialScenarioRuntime.compactMechanicsView;
    if (raw == null || raw === '') return true;
    return String(raw) !== '0' && String(raw) !== 'false';
  })();
  // Worker-canvas live preview: mid-schedule uncommitted draws of the
  // lane's retained state (worker canvas owns the display while on).
  const initialWorkerLivePreview = (() => {
    const raw = initialHash.get('workerLivePreview')
      ?? initialQuery.get('workerLivePreview')
      ?? initialScenarioRuntime.workerLivePreview;
    return String(raw ?? '') === '1';
  })();
  const peerSchroederSimulationPolicy =
    currentResidentAuthorityHostForScene()?.schroederSimulationPolicy
    || runtime?.peercomputeSchroederSimulationPolicy
    || runtime?.schroederSimulationPolicy
    || null;
  function initialUrlParamValue(keys = []) {
    for (const key of keys) {
      const value = initialHash.get(key) ?? initialQuery.get(key);
      if (value != null && value !== '') return value;
    }
    return null;
  }
  function policyParamValue(policy, keys = []) {
    if (!policy || typeof policy !== 'object') return null;
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(policy, key)) return policy[key];
    }
    return null;
  }
  function initialUrlOrSchroederPolicyValue(urlKeys = [], policyKeys = urlKeys) {
    const urlValue = initialUrlParamValue(urlKeys);
    if (urlValue != null) return urlValue;
    const policyValue = policyParamValue(
      peerSchroederSimulationPolicy,
      policyKeys
    );
    if (policyValue != null) return policyValue;
    // Preset-only hierarchy geometry (notably Cs/F base spacing and max
    // level) has no basic UI field. It is nevertheless executable policy and
    // must reach the immutable mount config instead of falling back to the
    // generic single-level grid.
    return policyParamValue(initialScenarioRuntime, [
      ...new Set([...urlKeys, ...policyKeys])
    ]);
  }
  function optionalStringParam(value) {
    if (value == null) return null;
    const text = String(value).trim();
    return text ? text : null;
  }
  const initialSchroederSimulationUrlValue = initialUrlParamValue(
    ['schroederSimulation', 'schroeder', 'ss']
  );
  const initialSchroederSimulationPolicyValue = policyParamValue(
    peerSchroederSimulationPolicy,
    ['enabled', 'schroederSimulation', 'sameLevelSimulation']
  );
  let initialSchroederSimulationEnabled = booleanUrlParam(
    initialSchroederSimulationUrlValue
      ?? initialSchroederSimulationPolicyValue
      ?? initialScenarioRuntime.ss,
    false
  );
  const initialSchroederSelectedLevel = nonNegativeIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederSelectedLevel', 'schroederLevel', 'ssLevel'],
      ['selectedLevel', 'level', 'schroederSelectedLevel']
    )
  ) ?? 0;
  const initialSchroederBaseGridSpacingM = positiveNumberUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederBaseGridSpacingM', 'schroederBaseGridSpacing'],
      ['baseGridSpacingM', 'baseGridSpacing', 'schroederBaseGridSpacingM']
    )
  );
  const initialSchroederMinLevel = nonNegativeIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederMinLevel', 'ssMinLevel'],
      ['minLevel', 'schroederMinLevel']
    )
  );
  const initialSchroederMaxLevel = nonNegativeIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederMaxLevel', 'ssMaxLevel'],
      ['maxLevel', 'schroederMaxLevel']
    )
  );
  const initialSchroederSpatialArenaCount = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederSpatialArenaCount', 'ssArenaCount'],
      ['spatialArenaCount', 'schroederSpatialArenaCount']
    )
  );
  const initialSchroederTileCellCount = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederTileCellCount', 'schroederTile'],
      ['tileCellCount', 'tileCellCountPerEdge', 'schroederTileCellCount']
    )
  );
  const initialSchroederPortableSummaryEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederPortableSummary', 'ssPortableSummary'],
      ['enablePortableSummary', 'portableSummary', 'schroederEnablePortableSummary']
    ),
    initialSchroederSimulationEnabled
  );
  const initialSchroederActiveNodeIndexEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederActiveNodeIndex', 'ssIndex'],
      ['enableActiveNodeIndex', 'activeNodeIndex', 'schroederEnableActiveNodeIndex']
    ),
    initialSchroederSimulationEnabled
  );
  const initialSchroederLawNeighborCandidatesEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederLawNeighborCandidates', 'schroederLawNeighbors'],
      ['enableLawNeighborCandidates', 'lawNeighborCandidates', 'schroederEnableLawNeighborCandidates']
    ),
    false
  );
  // Defaults to whatever the law-neighbour path is doing, because that path is
  // its only consumer and the cost is only worth paying when something reads it.
  //
  // Measured on ss=1 with the law-neighbour path on, 9,000 particles, three runs
  // per arm: batch wall time 3,890 ms -> 1,728 ms median of medians, a 2.25x
  // speedup, with identical output in every run. Enabling
  // it trades one radix sort per step for 288,512 exhaustive per-particle scans,
  // and the sort is far cheaper. Without this, the traversal falls back to
  // bucketed-active-node-index and misses about half its queries.
  const initialSchroederActiveNodeSortedIndexEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederActiveNodeSortedIndex', 'ssSortedIndex'],
      ['enableActiveNodeSortedIndex', 'activeNodeSortedIndex', 'schroederEnableActiveNodeSortedIndex']
    ),
    initialSchroederLawNeighborCandidatesEnabled
  );
  const initialSchroederCrossLevelCouplingEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederCrossLevelCoupling'],
      ['enableCrossLevelCoupling', 'crossLevelCoupling', 'schroederEnableCrossLevelCoupling']
    ),
    false
  );
  const initialSchroederLiquidPhaseSlotRefinementEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederLiquidPhaseSlotRefinement', 'liquidPhaseSlotRefinement'],
      ['enableLiquidPhaseSlotRefinement', 'schroederEnableLiquidPhaseSlotRefinement']
    ),
    false
  );
  const initialSchroederPhaseSlotRefinementEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederPhaseSlotRefinement'],
      ['enablePhaseSlotRefinement', 'schroederEnablePhaseSlotRefinement']
    ),
    initialSchroederLiquidPhaseSlotRefinementEnabled
  );
  const initialSchroederPhaseVolumeMigrationEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederPhaseVolumeMigration', 'ssPhaseVolumeMigration'],
      ['enablePhaseVolumeMigration', 'phaseVolumeMigration', 'schroederEnablePhaseVolumeMigration']
    ),
    initialSchroederPhaseSlotRefinementEnabled
  );
  const initialSchroederLawQueueEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederLawQueue'],
      ['enableLawQueue', 'lawQueue', 'schroederEnableLawQueue']
    ),
    false
  );
  // Diagnostic only. Serializes the post-mechanics stage pipeline, so it is
  // never on by default and never on in a timing run.
  const initialStageMechanicsTraceEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['stageMechanicsTrace'],
      ['stageMechanicsTrace', 'schroederStageMechanicsTrace']
    ),
    false
  );
  // Diagnostic only. This is URL/hash scoped rather than preset/policy
  // scoped because it adds GPU atomics and one compact terminal map and must
  // never silently contaminate a production throughput baseline.
  const initialSpatialKeyChurnProfileEnabled = booleanUrlParam(
    initialHash.get('spatialChurnProfile')
      ?? initialQuery.get('spatialChurnProfile'),
    false
  );
  const initialSchroederTwoLevelMechanicsEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederTwoLevel', 'ssTwoLevel'],
      ['enableTwoLevelMechanics', 'schroederEnableTwoLevelMechanics', 'twoLevelMechanics']
    ),
    false
  );
  const initialSchroederLevelChainMechanicsEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederLevelChain', 'ssLevelChain'],
      ['enableLevelChainMechanics', 'schroederEnableLevelChainMechanics', 'levelChainMechanics']
    ),
    false
  );
  const initialSchroederMechanicsFieldPairV2Enabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederMechanicsFieldPairV2', 'ssMechanicsFieldPairV2'],
      ['enableMechanicsFieldPairV2', 'schroederEnableMechanicsFieldPairV2']
    ),
    false
  );
  const initialSchroederTwoLevelMechanicsAuthority = (() => {
    const raw = String(initialUrlOrSchroederPolicyValue(
      ['schroederTwoLevelAuthority'],
      ['twoLevelMechanicsAuthority', 'schroederTwoLevelMechanicsAuthority']
    ) || 'observation').trim().toLowerCase();
    return raw === 'authoritative' ? 'authoritative' : 'observation';
  })();
  const initialSchroederTwoLevelFineSubstepCount = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederTwoLevelSubsteps'],
      ['twoLevelFineSubstepCount', 'schroederTwoLevelFineSubstepCount']
    )
  ) || 2;
  const initialSchroederParticleStorageMaterializationEnabled = booleanUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageMaterialization', 'ssParticleStorageMaterialization'],
      [
        'enableParticleStorageMaterialization',
        'schroederEnableParticleStorageMaterialization',
        'particleStorageMaterialization',
        'enableParticleStorageAdoption'
      ]
    ),
    initialSchroederPhaseSlotRefinementEnabled
  );
  const initialSchroederParticleStorageAdmissionRowBudget = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageRowBudget', 'schroederParticleStorageAdmissionRowBudget'],
      ['particleStorageAdmissionRowBudget', 'schroederParticleStorageAdmissionRowBudget']
    )
  );
  const initialSchroederParticleStorageRequiredCapacity = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageRequiredCapacity'],
      ['particleStorageRequiredCapacity', 'schroederParticleStorageRequiredCapacity']
    )
  );
  const initialSchroederParticleStorageCapacityMargin = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageCapacityMargin'],
      ['particleStorageCapacityMargin', 'schroederParticleStorageCapacityMargin']
    )
  );
  const initialSchroederParticleStorageFreeListSlotCapacity = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageFreeListSlotCapacity'],
      ['particleStorageFreeListSlotCapacity', 'schroederParticleStorageFreeListSlotCapacity']
    )
  );
  const initialSchroederParticleStorageFreeListAvailableSlotCount = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageFreeListAvailableSlotCount'],
      ['particleStorageFreeListAvailableSlotCount', 'schroederParticleStorageFreeListAvailableSlotCount']
    )
  );
  const initialSchroederParticleStorageFreeListMaxSlotsPerRow = positiveIntegerUrlParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederParticleStorageFreeListMaxSlotsPerRow'],
      ['particleStorageFreeListMaxSlotsPerRow', 'schroederParticleStorageFreeListMaxSlotsPerRow']
    )
  );
  const initialSchroederActiveNodeSortedIndexPolicyMode = optionalStringParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederActiveNodeSortedIndexPolicy'],
      ['activeNodeSortedIndexPolicyMode', 'schroederActiveNodeSortedIndexPolicyMode']
    )
  );
  const initialSchroederLawNeighborTraversalPolicyMode = optionalStringParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederLawNeighborTraversal', 'schroederTraversal'],
      ['lawNeighborTraversalPolicyMode', 'schroederLawNeighborTraversalPolicyMode']
    )
  );
  const initialSchroederLawNeighborCandidateReadbackMode = optionalStringParam(
    initialUrlOrSchroederPolicyValue(
      ['schroederLawNeighborCandidateReadback'],
      ['lawNeighborCandidateReadbackMode', 'schroederLawNeighborCandidateReadbackMode']
    )
  );
  const initialSchroederPortableSummaryPeerComputeUseCase =
    optionalStringParam(
      initialUrlOrSchroederPolicyValue(
        ['schroederUseCase'],
        ['portableSummaryPeerComputeUseCase', 'useCase', 'peerComputeUseCase']
      )
    ) || 'scene-native-schroeder-render-lod';
  let initialSchroederSimulationConfig = Object.freeze({
    schema: 'peercompute.ulg.sph-demo-schroeder-simulation-config.v0',
    enabled: initialSchroederSimulationEnabled,
    contactSolverEnabled: initialContactSolverEnabled,
    contactJacobiIterations: initialContactJacobiIterations,
    contactCleanupPassBudget: initialContactCleanupPasses,
    contactInnerRounds: initialContactInnerRounds,
    selectedLevel: initialSchroederSelectedLevel,
    baseGridSpacingM: initialSchroederBaseGridSpacingM,
    minLevel: initialSchroederMinLevel,
    maxLevel: initialSchroederMaxLevel,
    spatialArenaCount: initialSchroederSpatialArenaCount,
    tileCellCount: initialSchroederTileCellCount,
    enablePortableSummary: initialSchroederPortableSummaryEnabled,
    portableSummaryPeerComputeUseCase: initialSchroederPortableSummaryPeerComputeUseCase,
    enableActiveNodeIndex: initialSchroederActiveNodeIndexEnabled,
    enableActiveNodeSortedIndex: initialSchroederActiveNodeSortedIndexEnabled,
    activeNodeSortedIndexPolicyMode: initialSchroederActiveNodeSortedIndexPolicyMode,
    lawNeighborTraversalPolicyMode: initialSchroederLawNeighborTraversalPolicyMode,
    lawNeighborCandidateReadbackMode: initialSchroederLawNeighborCandidateReadbackMode,
    enableCrossLevelCoupling: initialSchroederCrossLevelCouplingEnabled,
    enablePhaseVolumeMigration: initialSchroederPhaseVolumeMigrationEnabled,
    enableLawQueue: initialSchroederLawQueueEnabled,
    enableLawNeighborCandidates: initialSchroederLawNeighborCandidatesEnabled,
    enableTwoLevelMechanics: initialSchroederTwoLevelMechanicsEnabled,
    enableLevelChainMechanics: initialSchroederLevelChainMechanicsEnabled,
    enableMechanicsFieldPairV2:
      initialSchroederMechanicsFieldPairV2Enabled,
    twoLevelMechanicsAuthority: initialSchroederTwoLevelMechanicsAuthority,
    twoLevelFineSubstepCount: initialSchroederTwoLevelFineSubstepCount,
    spatialKeyChurnProfileEnabled:
      initialSpatialKeyChurnProfileEnabled,
    enablePhaseSlotRefinement: initialSchroederPhaseSlotRefinementEnabled,
    enableLiquidPhaseSlotRefinement: Boolean(
      initialSchroederPhaseSlotRefinementEnabled && initialSchroederLiquidPhaseSlotRefinementEnabled
    ),
    enableParticleStorageMaterialization: initialSchroederParticleStorageMaterializationEnabled,
    particleStorageAdmissionRowBudget: initialSchroederParticleStorageAdmissionRowBudget,
    particleStorageRequiredCapacity: initialSchroederParticleStorageRequiredCapacity,
    particleStorageCapacityMargin: initialSchroederParticleStorageCapacityMargin,
    particleStorageFreeListSlotCapacity: initialSchroederParticleStorageFreeListSlotCapacity,
    particleStorageFreeListAvailableSlotCount: initialSchroederParticleStorageFreeListAvailableSlotCount,
    particleStorageFreeListMaxSlotsPerRow: initialSchroederParticleStorageFreeListMaxSlotsPerRow,
    source: initialSchroederSimulationUrlValue != null
      ? 'url'
      : (initialSchroederSimulationPolicyValue != null
          ? 'peercompute-policy'
          : (initialScenarioRuntime.ss != null ? 'scenario-preset' : 'default'))
  });
  overlay.__sphSchroederSimulationConfig = initialSchroederSimulationConfig;
  function sse1EnvironmentFromControls() {
    const mode = String(environmentInputs?.environmentMode?.value || 'vacuum').trim().toLowerCase();
    const tempK = Number(environmentInputs?.environmentTemperatureK?.value);
    const envPressurePa = Number(environmentInputs?.environmentPressurePa?.value);
    const humidityPct = Number(environmentInputs?.environmentHumidityPercent?.value);
    const nucleiPerCm3 = Number(environmentInputs?.environmentNucleiPerCm3?.value);
    const hasOverrideP = initialAmbientPressurePaOverride != null
      && String(initialAmbientPressurePaOverride).trim() !== ''
      && Number.isFinite(Number(initialAmbientPressurePaOverride))
      && Number(initialAmbientPressurePaOverride) >= 0;
    const pressurePa = mode === 'air'
      ? (Number.isFinite(envPressurePa) && envPressurePa >= 0 ? envPressurePa : 101325)
      : (hasOverrideP ? Number(initialAmbientPressurePaOverride) : undefined);
    return {
      mode,
      ...(Number.isFinite(tempK) && tempK >= 1.9 ? { temperatureK: tempK } : {}),
      ...(pressurePa != null ? { pressurePa } : {}),
      ...(Number.isFinite(humidityPct) && humidityPct >= 0 ? { relativeHumidity: Math.max(0, Math.min(1, humidityPct / 100)) } : {}),
      ...(Number.isFinite(nucleiPerCm3) && nucleiPerCm3 >= 0 ? { nucleiPerCm3 } : {})
    };
  }
  function residentExecutionPolicyFromUrl() {
    return {
      schema: 'peercompute.ulg.sph-demo-resident-execution-policy.v0',
      residentWorkersEnabled: initialResidentWorkersEnabled,
      residentStageWorkersEnabled: initialResidentStageWorkersEnabled,
      fuseNoFullResidentMechanicsSequence: initialResidentFuseSequenceEnabled,
      fuseNoFullResidentMechanicsActiveGrid: initialResidentActiveGridEnabled,
      activeGridSafetyCells: initialResidentActiveGridSafetyCells,
      measureFusedSequenceQueueFence: initialResidentQueueFenceEnabled,
      contactKinematicsParticleBinMetadataReadback:
        initialContactBinMetadataReadbackEnabled,
      contactCleanupProfileReadback:
        initialContactCleanupProfileReadbackEnabled,
      reactionParticleBinMetadataReadback:
        initialReactionBinMetadataReadbackEnabled,
      ...(activeEshkolSse1EngineEnabled
        ? {
            engine: 'eshkol-sse1',
            backend: 'eshkol-sse1',
            eshkolSse1Engine: true,
            eshkolSse1Options: {
              ...(eshkolLawBinding?.eshkolLaw?.wgsl
                ? {
                    wgslSource: eshkolLawBinding.eshkolLaw.wgsl,
                    lawHashSha256: eshkolLawBinding.eshkolLaw.lawHashSha256
                  }
                : {}),
              environment: sse1EnvironmentFromControls(),
              solidFractureEnabled: initialSolidFracture
            }
          }
        : {})
    };
  }
  function schroederResidentExecutionOptionsFromConfig(
    config = initialSchroederSimulationConfig
  ) {
    if (!config?.enabled) {
      return {
        schroederSimulation: false,
        schroederContactSolverEnabled: config?.contactSolverEnabled !== false
      };
    }
    return {
      schroederSimulation: true,
      // Preserve the explicit request so the scene can reject an invalid
      // SS-without-contact schedule. Never translate it into ss=false.
      schroederContactSolverEnabled: config.contactSolverEnabled !== false,
      schroederContactJacobiIterations: config.contactJacobiIterations,
      schroederContactCleanupPassBudget: config.contactCleanupPassBudget,
      schroederContactInnerRounds: config.contactInnerRounds,
      schroederSelectedLevel: config.selectedLevel,
      schroederBaseGridSpacingM: config.baseGridSpacingM,
      schroederMinLevel: config.minLevel,
      schroederMaxLevel: config.maxLevel,
      schroederSpatialArenaCount: config.spatialArenaCount,
      schroederTileCellCount: config.tileCellCount,
      schroederEnablePortableSummary: config.enablePortableSummary,
      schroederPortableSummaryPeerComputeUseCase: config.portableSummaryPeerComputeUseCase,
      schroederEnableActiveNodeIndex: config.enableActiveNodeIndex,
      schroederEnableActiveNodeSortedIndex: config.enableActiveNodeSortedIndex,
      schroederActiveNodeSortedIndexPolicyMode: config.activeNodeSortedIndexPolicyMode,
      schroederLawNeighborTraversalPolicyMode: config.lawNeighborTraversalPolicyMode,
      schroederLawNeighborCandidateReadbackMode: config.lawNeighborCandidateReadbackMode,
      schroederEnableCrossLevelCoupling: config.enableCrossLevelCoupling,
      schroederEnablePhaseVolumeMigration: config.enablePhaseVolumeMigration,
      schroederEnableLawQueue: config.enableLawQueue,
      schroederEnableLawNeighborCandidates: config.enableLawNeighborCandidates,
      schroederEnableTwoLevelMechanics: config.enableTwoLevelMechanics,
      schroederEnableLevelChainMechanics: config.enableLevelChainMechanics === true,
      schroederEnableMechanicsFieldPairV2:
        config.enableMechanicsFieldPairV2,
      schroederTwoLevelMechanicsAuthority: config.twoLevelMechanicsAuthority,
      schroederTwoLevelFineSubstepCount: config.twoLevelFineSubstepCount,
      schroederSpatialKeyChurnProfile:
        config.spatialKeyChurnProfileEnabled === true,
      schroederEnablePhaseSlotRefinement: config.enablePhaseSlotRefinement,
      schroederEnableLiquidPhaseSlotRefinement: Boolean(
        config.enablePhaseSlotRefinement && config.enableLiquidPhaseSlotRefinement
      ),
      schroederEnableParticleStorageMaterialization: config.enableParticleStorageMaterialization,
      schroederParticleStorageAdmissionRowBudget: config.particleStorageAdmissionRowBudget,
      schroederParticleStorageRequiredCapacity: config.particleStorageRequiredCapacity,
      schroederParticleStorageCapacityMargin: config.particleStorageCapacityMargin,
      schroederParticleStorageFreeListSlotCapacity: config.particleStorageFreeListSlotCapacity,
      schroederParticleStorageFreeListAvailableSlotCount: config.particleStorageFreeListAvailableSlotCount,
      schroederParticleStorageFreeListMaxSlotsPerRow: config.particleStorageFreeListMaxSlotsPerRow
    };
  }
  const residentSurfaceDrawOverlayMode = normalizeResidentSurfaceDrawOverlayMode(
    initialHash.get('surfaceOverlay')
      ?? initialQuery.get('surfaceOverlay')
      ?? initialScenarioRuntime.surfaceOverlay
      ?? SPH_RESIDENT_SURFACE_DRAW_OVERLAY_MODE_DEFAULT
  );
  const residentSurfaceDrawModeRequest =
    resolveSphResidentSurfaceDrawModeRequest({
      hashSurfaceDraw: studioManaged ? null : initialHash.get('surfaceDraw'),
      querySurfaceDraw: studioManaged ? null : initialQuery.get('surfaceDraw'),
      hashSurfaceDrawDiagnostic: initialHash.get('surfaceDrawDiagnostic'),
      querySurfaceDrawDiagnostic: initialQuery.get('surfaceDrawDiagnostic'),
      hashScenarioPresetSurfaceDraw:
        initialHashScenarioPreset?.runtime?.surfaceDraw ?? null
    });
  const explicitResidentSurfaceDrawDiagnosticMode =
    residentSurfaceDrawModeRequest.explicit
      ? residentSurfaceDrawModeRequest.requestedUrlMode
      : null;
  const rawResidentSurfaceDrawDiagnosticMode =
    residentSurfaceDrawModeRequest.requestedMode
    ?? initialScenarioRuntime.surfaceDraw;
  const rawRendererBackend =
    initialHash.get('renderer')
    ?? initialQuery.get('renderer')
    ?? initialHash.get('sphRenderer')
    ?? initialQuery.get('sphRenderer')
    ?? initialHash.get('threeRenderer')
    ?? initialQuery.get('threeRenderer')
    ?? initialScenarioRuntime.renderer;
  const rendererSurfaceStartupSelection =
    resolveSphRendererSurfaceStartupSelection({
      requestedRendererBackend: rawRendererBackend,
      requestedSurfaceDrawMode: rawResidentSurfaceDrawDiagnosticMode,
      mechanicsMode: initialMechanicsMode,
      webGpuAvailable: Boolean(globalThis?.navigator?.gpu)
    });
  const resolvedResidentSurfaceDrawDiagnosticMode =
    rendererSurfaceStartupSelection.surfaceDrawMode;
  const nativeSurfaceDrawRequested =
    rendererSurfaceStartupSelection.nativeSurfaceDrawRequested;
  let initialSphRendererBackend =
    rendererSurfaceStartupSelection.rendererBackend;
  overlay.__sphRendererSurfaceStartupSelection =
    rendererSurfaceStartupSelection;
  const initialThreeWebGpuRendererPresentationEnabled = booleanUrlParam(
    initialHash.get('rendererPresentation')
      ?? initialQuery.get('rendererPresentation')
      ?? initialHash.get('threeWebGpuPresentation')
      ?? initialQuery.get('threeWebGpuPresentation')
      ?? initialHash.get('webgpuPresentation')
      ?? initialQuery.get('webgpuPresentation'),
    false
  );
  const initialThreeWebGpuRendererResidentDeviceEnabled = booleanUrlParam(
    initialHash.get('rendererResidentDevice')
      ?? initialQuery.get('rendererResidentDevice')
      ?? initialHash.get('rendererWebGpuResidentDevice')
      ?? initialQuery.get('rendererWebGpuResidentDevice')
      ?? initialHash.get('threeWebGpuResidentDevice')
      ?? initialQuery.get('threeWebGpuResidentDevice')
      ?? initialHash.get('webgpuResidentDevice')
      ?? initialQuery.get('webgpuResidentDevice'),
    false
  );
  const initialThreeWebGpuRendererPresentationUnsafe = booleanUrlParam(
    initialHash.get('rendererPresentationUnsafe')
      ?? initialQuery.get('rendererPresentationUnsafe')
      ?? initialHash.get('threeWebGpuPresentationUnsafe')
      ?? initialQuery.get('threeWebGpuPresentationUnsafe')
      ?? initialHash.get('unsafeRendererPresentation')
      ?? initialQuery.get('unsafeRendererPresentation'),
    false
  );
  const initialThreeWebGpuSurfaceBufferPresentationEnabled = booleanUrlParam(
    initialHash.get('surfaceBufferPresentation')
      ?? initialQuery.get('surfaceBufferPresentation')
      ?? initialHash.get('rendererSurfaceBufferPresentation')
      ?? initialQuery.get('rendererSurfaceBufferPresentation')
      ?? initialHash.get('threeWebGpuSurfaceBufferPresentation')
      ?? initialQuery.get('threeWebGpuSurfaceBufferPresentation')
      ?? initialHash.get('externalBufferPresentation')
      ?? initialQuery.get('externalBufferPresentation'),
    false
  );
  const nativeSurfacePixelValidationEnabled = booleanUrlParam(
    initialHash.get('nativeSurfacePixelValidation')
      ?? initialQuery.get('nativeSurfacePixelValidation')
      ?? initialHash.get('nativeWebGpuSurfacePixelValidation')
      ?? initialQuery.get('nativeWebGpuSurfacePixelValidation')
      ?? initialHash.get('surfacePixelValidation')
      ?? initialQuery.get('surfacePixelValidation'),
    false
  );
  const explicitRenderOwnershipMode =
    initialHash.get('renderOwnership')
    ?? initialQuery.get('renderOwnership')
    ?? initialHash.get('renderOwner')
    ?? initialQuery.get('renderOwner')
    ?? initialHash.get('peercomputeRenderOwnership')
    ?? initialQuery.get('peercomputeRenderOwnership')
    ?? initialHash.get('rendererOwnership')
    ?? initialQuery.get('rendererOwnership');
  const rawRenderOwnershipMode =
    explicitRenderOwnershipMode
    ?? initialScenarioRuntime.renderOwnership;
  const rawRenderOwnershipModeExplicitNonAuto = Boolean(
    rawRenderOwnershipMode != null
    && String(rawRenderOwnershipMode).trim().toLowerCase() !== 'auto'
  );
  const rawRenderOwnershipUseCase =
    initialHash.get('renderUseCase')
    ?? initialQuery.get('renderUseCase')
    ?? initialHash.get('peercomputeRenderUseCase')
    ?? initialQuery.get('peercomputeRenderUseCase')
    ?? null;
  const renderOwnershipUseCase = rawRenderOwnershipUseCase
    ?? (rawRenderOwnershipModeExplicitNonAuto ? null : DEFAULT_INTERACTIVE_RENDER_OWNERSHIP_USE_CASE);
  const rawWorkerOffscreenPresentationParam =
    initialHash.get('workerOffscreenPresentation')
    ?? initialQuery.get('workerOffscreenPresentation')
    ?? initialHash.get('offscreenPresentation')
    ?? initialQuery.get('offscreenPresentation')
    ?? initialHash.get('workerCanvas')
    ?? initialQuery.get('workerCanvas')
    ?? initialScenarioRuntime.workerOffscreenPresentation;
  const directWorkerOffscreenPresentationEnabled = booleanUrlParam(
    rawWorkerOffscreenPresentationParam,
    false
  );
  const workerOffscreenPresentationExplicitlyDisabled = Boolean(
    rawWorkerOffscreenPresentationParam != null
    && !directWorkerOffscreenPresentationEnabled
  );
  const presentationWorkerResidentStagesRequested = booleanUrlParam(
    initialHash.get('presentationWorkerResidentStages')
      ?? initialQuery.get('presentationWorkerResidentStages')
      ?? initialHash.get('workerOffscreenResidentStages')
      ?? initialQuery.get('workerOffscreenResidentStages')
      ?? initialHash.get('workerResidentStages')
      ?? initialQuery.get('workerResidentStages')
      ?? initialHash.get('residentStageChainOnPresentationWorker')
      ?? initialQuery.get('residentStageChainOnPresentationWorker'),
    false
  );
  const retainedCompactSnapshotExportRequested = booleanUrlParam(
    initialHash.get('retainedCompactSnapshotExport')
      ?? initialQuery.get('retainedCompactSnapshotExport')
      ?? initialHash.get('retainedCompactSnapshot')
      ?? initialQuery.get('retainedCompactSnapshot')
      ?? initialHash.get('presentationWorkerRetainedCompactSnapshotExport')
      ?? initialQuery.get('presentationWorkerRetainedCompactSnapshotExport')
      ?? initialHash.get('portableSnapshotExport')
      ?? initialQuery.get('portableSnapshotExport')
      ?? initialHash.get('crossPeerSnapshotExport')
      ?? initialQuery.get('crossPeerSnapshotExport'),
    false
  );
  const hasExplicitUrlResidentStepsPerSchedule = Boolean(
    initialHash.get('residentStepsPerSchedule')
    ?? initialQuery.get('residentStepsPerSchedule')
    ?? initialHash.get('residentStepBatch')
    ?? initialQuery.get('residentStepBatch')
    ?? initialHash.get('residentVisualSteps')
    ?? initialQuery.get('residentVisualSteps')
    ?? initialHash.get('presentationStepsPerSchedule')
    ?? initialQuery.get('presentationStepsPerSchedule')
  );
  const explicitAdaptiveSyncParam = (
    initialHash.get('adaptiveSync')
    ?? initialQuery.get('adaptiveSync')
  );
  const adaptiveSyncCadenceEnabled = explicitAdaptiveSyncParam != null
    ? booleanUrlParam(explicitAdaptiveSyncParam, true)
    : !hasExplicitUrlResidentStepsPerSchedule;
  const residentStepsPerScheduleOverride = positiveIntegerUrlParam(
    initialHash.get('residentStepsPerSchedule')
      ?? initialQuery.get('residentStepsPerSchedule')
      ?? initialHash.get('residentStepBatch')
      ?? initialQuery.get('residentStepBatch')
      ?? initialHash.get('residentVisualSteps')
      ?? initialQuery.get('residentVisualSteps')
      ?? initialHash.get('presentationStepsPerSchedule')
      ?? initialQuery.get('presentationStepsPerSchedule')
      ?? initialScenarioRuntime.residentStepsPerSchedule
  );
  const residentStepsPerScheduleMax = positiveIntegerUrlParam(
    initialHash.get('residentStepsPerScheduleMax')
      ?? initialQuery.get('residentStepsPerScheduleMax')
      ?? initialHash.get('residentMaxStepsPerSchedule')
      ?? initialQuery.get('residentMaxStepsPerSchedule')
      ?? initialHash.get('residentVisualStepsMax')
      ?? initialQuery.get('residentVisualStepsMax')
      ?? initialHash.get('presentationStepsPerScheduleMax')
      ?? initialQuery.get('presentationStepsPerScheduleMax')
      ?? initialScenarioRuntime.residentStepsPerScheduleMax
  );
  const residentParticleBridgeTargetBatchTimeS = positiveNumberUrlParam(
    initialHash.get('residentParticleBridgeTargetBatchTimeS')
      ?? initialQuery.get('residentParticleBridgeTargetBatchTimeS')
      ?? initialHash.get('residentVisualTargetBatchTimeS')
      ?? initialQuery.get('residentVisualTargetBatchTimeS')
      ?? initialHash.get('presentationTargetBatchTimeS')
      ?? initialQuery.get('presentationTargetBatchTimeS')
  );
  const residentInterfaceRefreshMode = (
    initialHash.get('residentInterfaceRefreshMode')
    ?? initialQuery.get('residentInterfaceRefreshMode')
    ?? initialHash.get('residentInterfaceRefresh')
    ?? initialQuery.get('residentInterfaceRefresh')
    ?? initialHash.get('residentPostStepInterfaceRefresh')
    ?? initialQuery.get('residentPostStepInterfaceRefresh')
    ?? initialScenarioRuntime.residentInterfaceRefreshMode
    ?? null
  );
  const residentInterfaceRefreshWarmupFrames = nonNegativeIntegerUrlParam(
    initialHash.get('residentInterfaceRefreshWarmupFrames')
      ?? initialQuery.get('residentInterfaceRefreshWarmupFrames')
      ?? initialHash.get('residentInterfaceWarmupFrames')
      ?? initialQuery.get('residentInterfaceWarmupFrames')
  );
  const residentComputeManagerMode = (
    initialHash.get('residentComputeManagerMode')
    ?? initialQuery.get('residentComputeManagerMode')
    ?? initialHash.get('residentPlaybackComputeManagerMode')
    ?? initialQuery.get('residentPlaybackComputeManagerMode')
    ?? initialHash.get('residentPlaybackComputeMode')
    ?? initialQuery.get('residentPlaybackComputeMode')
    ?? initialHash.get('residentComputeMode')
    ?? initialQuery.get('residentComputeMode')
    ?? initialScenarioRuntime.residentComputeManagerMode
    ?? null
  );
  const urlMaterialInterfaceMaxFieldCells = positiveIntegerUrlParam(
    initialHash.get('materialInterfaceMaxFieldCells')
      ?? initialQuery.get('materialInterfaceMaxFieldCells')
      ?? initialHash.get('materialInterfaceFieldCells')
      ?? initialQuery.get('materialInterfaceFieldCells')
      ?? initialHash.get('miCells')
      ?? initialQuery.get('miCells')
  );
  const urlMaterialInterfaceMaxResolution = positiveIntegerUrlParam(
    initialHash.get('materialInterfaceMaxResolution')
      ?? initialQuery.get('materialInterfaceMaxResolution')
      ?? initialHash.get('materialInterfaceResolution')
      ?? initialQuery.get('materialInterfaceResolution')
      ?? initialHash.get('miRes')
      ?? initialQuery.get('miRes')
  );
  const peerMaterialInterfaceSurfaceTablePolicy =
    currentResidentAuthorityHostForScene()?.materialInterfaceSurfaceTablePolicy
    || runtime?.peercomputeMaterialInterfaceSurfaceTablePolicy
    || runtime?.materialInterfaceSurfaceTablePolicy
    || null;
  const initialMaterialInterfaceSurfaceTablePolicy = (
    peerMaterialInterfaceSurfaceTablePolicy
    || urlMaterialInterfaceMaxFieldCells
    || urlMaterialInterfaceMaxResolution
  )
    ? {
      ...(peerMaterialInterfaceSurfaceTablePolicy || {}),
      source: (urlMaterialInterfaceMaxFieldCells || urlMaterialInterfaceMaxResolution)
        ? 'url-material-interface-surface-table-policy'
        : (peerMaterialInterfaceSurfaceTablePolicy?.source || 'peercompute-material-interface-surface-table-policy'),
      maxFieldCells:
        urlMaterialInterfaceMaxFieldCells
        ?? peerMaterialInterfaceSurfaceTablePolicy?.maxFieldCells
        ?? peerMaterialInterfaceSurfaceTablePolicy?.materialInterfaceMaxFieldCells
        ?? null,
      maxResolution:
        urlMaterialInterfaceMaxResolution
        ?? peerMaterialInterfaceSurfaceTablePolicy?.maxResolution
        ?? peerMaterialInterfaceSurfaceTablePolicy?.materialInterfaceMaxResolution
        ?? null
    }
    : null;
  // W4b policy readiness: resolve the requested ownership mode once without
  // claiming producer readiness, probe only when that policy selects the SS
  // worker lane, then resolve the final policy with the measured capability.
  // This admits the same-device interactive default while preserving explicit
  // main-thread/offscreen choices and PeerCompute policy overrides.
  const explicitRenderOwnershipRequest = normalizePeerComputeRenderOwnershipMode(
    rawRenderOwnershipMode,
    null
  );
  const workerOwnedResidentLaneModeExplicitlyRequested = Boolean(
    explicitRenderOwnershipRequest
      === ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES.WORKER_OWNED_RESIDENT_RENDER_PRODUCER
    || explicitRenderOwnershipRequest
      === ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES
        .PRESENTATION_WORKER_RETAINED_OUTPUT_PRESENTATION_ONLY
  );
  const initialRenderOwnershipPolicyOptions = {
    peercomputePolicy:
      currentResidentAuthorityHostForScene()?.renderOwnershipPolicy
      || runtime?.peercomputeRenderOwnershipPolicy
      || runtime?.renderOwnershipPolicy
      || null,
    requestedMode: rawRenderOwnershipMode,
    workerOffscreenPresentationRequested: directWorkerOffscreenPresentationEnabled,
    workerOffscreenPresentationExplicitlyDisabled,
    presentationWorkerResidentStagesRequested,
    retainedCompactSnapshotExportRequested,
    residentStepsPerScheduleOverride,
    residentStepsPerScheduleMax,
    residentParticleBridgeTargetBatchTimeS,
    residentInterfaceRefreshMode,
    residentInterfaceRefreshWarmupFrames,
    residentComputeManagerMode,
    useCase: renderOwnershipUseCase,
    source: explicitRenderOwnershipMode != null
      ? 'sph-phase-demo-url'
      : initialScenarioRuntime.renderOwnership != null
        ? 'sph-phase-demo-preset'
        : 'sph-phase-demo'
  };
  const pendingPeerComputeRenderOwnershipPolicy =
    resolvePeerComputeRenderOwnershipPolicy({
      ...initialRenderOwnershipPolicyOptions,
      workerOwnedResidentProducerReady: false
    });
  const workerOwnedResidentLaneModeRequested = Boolean(
    pendingPeerComputeRenderOwnershipPolicy.workerOwnedResidentProducerRequested
  );
  const workerOwnedResidentLaneCapabilityProbe =
    workerOwnedResidentLaneModeRequested && initialSchroederSimulationEnabled
      ? resolveUlgWorkerOffscreenPresentationCapability({
          requested: true,
          canvas: typeof document?.createElement === 'function'
            ? document.createElement('canvas')
            : null,
          windowRef: window,
          navigatorRef: globalThis.navigator
        })
      : null;
  let initialWorkerOwnedResidentLaneReady = Boolean(
    workerOwnedResidentLaneModeRequested
    && initialSchroederSimulationEnabled
    && workerOwnedResidentLaneCapabilityProbe?.status
      === 'worker-offscreen-presentation-transfer-ready'
  );
  overlay.__sphWorkerOwnedResidentLaneAdmission = {
    schema: 'peercompute.ulg.sph-demo-worker-owned-resident-lane-admission.v0',
    ready: initialWorkerOwnedResidentLaneReady,
    explicitRenderOwnershipRequest,
    workerOwnedResidentLaneModeExplicitlyRequested,
    workerOwnedResidentLaneModeRequested,
    requestedRenderOwnershipMode:
      pendingPeerComputeRenderOwnershipPolicy.requestedMode ?? null,
    schroederSimulationRequested: initialSchroederSimulationEnabled,
    capabilityProbeStatus: workerOwnedResidentLaneCapabilityProbe?.status ?? null,
    capabilityProbeReason: workerOwnedResidentLaneCapabilityProbe?.reason ?? null,
    updatedAtMs: performance.now()
  };
  let initialPeerComputeRenderOwnershipPolicy = resolvePeerComputeRenderOwnershipPolicy({
    ...initialRenderOwnershipPolicyOptions,
    workerOwnedResidentProducerReady: initialWorkerOwnedResidentLaneReady,
  });
  let workerOffscreenPresentationEnabled = Boolean(
    initialPeerComputeRenderOwnershipPolicy.workerOffscreenPresentationRequested
  );
  overlay.__sphPeerComputeRenderOwnershipPolicy = initialPeerComputeRenderOwnershipPolicy;
  // Render-row bridge modes suppress the CPU meshes, so they must prove that
  // their resident WebGPU producer is usable before the scene is mounted.
  // Otherwise a browser which exposes navigator.gpu but cannot acquire an
  // adapter produces the same blank canvas as a failed native consumer.
  const defaultThreeResidentSurfaceDrawMode = initialMechanicsMode === 'sph'
    ? 'auto'
    : (window.innerWidth < 700
      ? 'three-render-row-spheres'
      : 'three-render-row-points');
  const provisionalResidentSurfaceDrawDiagnosticMode =
    normalizeResidentSurfaceDrawDiagnosticMode(
      resolvedResidentSurfaceDrawDiagnosticMode,
      residentSurfaceDrawOverlayMode === 'enabled'
        ? 'auto'
        : defaultThreeResidentSurfaceDrawMode
    );
  const residentParticleBridgeStartupRequested =
    residentSurfaceDrawModeUsesParticleBridge(
      provisionalResidentSurfaceDrawDiagnosticMode
    );
  // A live SPH simulation is admitted only with a resident WebGPU device.
  // Presentation choice must never downgrade this requirement to a visible
  // WebGL shell plus inline compute.
  const acquireInitialRendererWebGpuDevice = true;
  let initialRendererWebGpuDeviceResult = null;
  let initialSimulationRuntimePrerequisite = null;
  let nativeWebGpuStartupPreflight = null;
  let residentParticleBridgeStartupPreflight = null;
  if (acquireInitialRendererWebGpuDevice) {
    statusEl.textContent = 'acquiring shared WebGPU resident/render device...';
    initialRendererWebGpuDeviceResult = await requestOpticalGpuDevice(globalThis.navigator, {
      // The resident/render preflight is the first device acquisition for
      // particle-bridge and native-surface modes. Preserve an explicit
      // benchmark profiling request here; a later scene request cannot add
      // timestamp-query to an already-created GPUDevice.
      // Outer queue-interval probes need the timestamp-query device feature,
      // but must not turn on the serialized per-stage recorder. The latter is
      // controlled independently by residentGpuTimestampProfile.
      timestampProfilingRequested: initialResidentGpuTimestampFeatureRequested
    }).catch((error) => ({
      status: 'blocked-webgpu-error',
      reason: error instanceof Error ? error.message : String(error),
      device: null
    }));
    overlay.__sphRendererWebGpuDevicePreflight = {
      schema: 'peercompute.ulg.sph-renderer-webgpu-device-preflight.v0',
      status: initialRendererWebGpuDeviceResult?.status ?? null,
      reason: initialRendererWebGpuDeviceResult?.reason ?? null,
      appOwnedDeviceReady: Boolean(initialRendererWebGpuDeviceResult?.device),
      requiredLimits: initialRendererWebGpuDeviceResult?.requiredLimits || null,
      adapterLimits: initialRendererWebGpuDeviceResult?.adapterLimits || null,
      updatedAtMs: performance.now()
    };
    initialSimulationRuntimePrerequisite = resolveSphSimulationRuntimePrerequisite({
        workersEnabled: initialResidentWorkersEnabled,
        workerConstructorAvailable: typeof globalThis.Worker === 'function',
        deviceResult: initialRendererWebGpuDeviceResult
      });
    overlay.__sphSimulationRuntimePrerequisite = initialSimulationRuntimePrerequisite;
    if (!initialSimulationRuntimePrerequisite.ready) {
      const pendingPresentation = overlay.querySelector('#sph-pending-presentation');
      const pendingTitle = overlay.querySelector('#sph-pending-presentation-title');
      const pendingDetail = overlay.querySelector('#sph-pending-presentation-detail');
      const pendingEnvelope = overlay.querySelector('#sph-pending-body-envelope');
      if (pendingEnvelope) pendingEnvelope.replaceChildren();
      if (pendingTitle) pendingTitle.textContent = 'simulation blocked';
      if (pendingDetail) pendingDetail.textContent = initialSimulationRuntimePrerequisite.reason;
      if (pendingPresentation) {
        pendingPresentation.hidden = false;
        pendingPresentation.dataset.status = initialSimulationRuntimePrerequisite.status;
        pendingPresentation.setAttribute('aria-busy', 'false');
      }
      overlay.dataset.sphSimulationRuntime = 'blocked';
      statusEl.textContent = `simulation blocked — ${initialSimulationRuntimePrerequisite.reason}`;
      for (const selector of [
        '#sph-preflight', '#sph-play', '#sph-step', '#sph-reset', '#sph-clear-cache'
      ]) {
        const control = overlay.querySelector(selector);
        if (control) control.disabled = true;
      }
      const close = () => {
        initialRendererWebGpuDeviceResult?.device?.destroy?.();
        eshkolLawBinding.release();
        overlay.remove();
      };
      overlay.querySelector('#sph-close')?.addEventListener('click', close, { once: true });
      return {
        close,
        overlay,
        getActiveEshkolLaw: () => eshkolLawBinding.eshkolLaw,
        simulationRuntimePrerequisite: initialSimulationRuntimePrerequisite
      };
    }
    if (initialSphRendererBackend === 'native-webgpu') {
      nativeWebGpuStartupPreflight = resolveSphNativeWebGpuStartupPreflight({
        requestedRendererBackend: initialSphRendererBackend,
        requestedSurfaceDrawMode:
          resolvedResidentSurfaceDrawDiagnosticMode,
        deviceResult: initialRendererWebGpuDeviceResult,
        // A failed adapter/device preflight cannot fall back to either
        // render-row bridge: both bridges need resident GPU render rows and
        // therefore reproduce the same blank canvas when WebGPU is absent.
        // `auto` keeps the packed initial CPU surface meshes visible through
        // Three/WebGL while the warning explains that live resident physics
        // is unavailable.
        fallbackSurfaceDrawMode: 'auto'
      });
      if (nativeWebGpuStartupPreflight.fallbackApplied) {
        initialRendererWebGpuDeviceResult?.device?.destroy?.();
        initialRendererWebGpuDeviceResult = {
          ...(initialRendererWebGpuDeviceResult || {}),
          status: nativeWebGpuStartupPreflight.status,
          reason: nativeWebGpuStartupPreflight.reason,
          device: null,
          nativeStartupDeviceReleased: true
        };
        initialSphRendererBackend = nativeWebGpuStartupPreflight.rendererBackend;
      }
      overlay.__sphNativeWebGpuStartupPreflight = nativeWebGpuStartupPreflight;
    } else if (residentParticleBridgeStartupRequested) {
      residentParticleBridgeStartupPreflight =
        resolveSphResidentParticleBridgeStartupPreflight({
          requestedSurfaceDrawMode:
            provisionalResidentSurfaceDrawDiagnosticMode,
          deviceResult: initialRendererWebGpuDeviceResult,
          fallbackSurfaceDrawMode: 'auto'
        });
      if (residentParticleBridgeStartupPreflight.fallbackApplied) {
        initialRendererWebGpuDeviceResult?.device?.destroy?.();
        initialRendererWebGpuDeviceResult = {
          ...(initialRendererWebGpuDeviceResult || {}),
          status: residentParticleBridgeStartupPreflight.status,
          reason: residentParticleBridgeStartupPreflight.reason,
          device: null,
          residentParticleBridgeStartupDeviceReleased: true
        };
      }
      overlay.__sphResidentParticleBridgeStartupPreflight =
        residentParticleBridgeStartupPreflight;
    }
    const compactStorageProfileActive = Boolean(
      initialRendererWebGpuDeviceResult?.storageBindingTier === 'compact-8'
      || nativeWebGpuStartupPreflight?.storageBindingTier === 'compact-8'
      || residentParticleBridgeStartupPreflight?.storageBindingTier === 'compact-8'
    );
    overlay.__sphCompactStorageProfileActive = compactStorageProfileActive;
    if (compactStorageProfileActive) {
      // Compact 8-slot mobile GPU (e.g. Pixel 9 Pro ARM Mali-G715): route off
      // 11..21-slot desktop spatial-epoch proposal prepasses while preserving
      // full MLS-MPM, rigid solids, packed 6-slot thermal conduction/phase change,
      // implicit pressure, surface tension, and native WebGPU marching-cubes isosurfaces.
      initialExactEnergyLedger = false;
      initialDynamicHierarchyLod = false;
      initialThermalPotential = false;
      initialSchroederSimulationEnabled = false;
      initialSchroederSimulationConfig = Object.freeze({
        ...initialSchroederSimulationConfig,
        enabled: false,
        enableTwoLevelMechanics: false,
        enableLevelChainMechanics: false,
        enableMechanicsFieldPairV2: false,
        enablePhaseSlotRefinement: false,
        enableLiquidPhaseSlotRefinement: false,
        enableParticleStorageMaterialization: false,
        source: 'compact-8-mobile-gpu-adaptation'
      });
      overlay.__sphSchroederSimulationConfig = initialSchroederSimulationConfig;
      initialWorkerOwnedResidentLaneReady = false;
      overlay.__sphWorkerOwnedResidentLaneAdmission = {
        ...overlay.__sphWorkerOwnedResidentLaneAdmission,
        ready: false,
        schroederSimulationRequested: false,
        compactStorageProfileActive: true,
        updatedAtMs: performance.now()
      };
      initialPeerComputeRenderOwnershipPolicy = resolvePeerComputeRenderOwnershipPolicy({
        ...initialRenderOwnershipPolicyOptions,
        requestedMode: ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES.MAIN_THREAD_RENDERER,
        workerOffscreenPresentationRequested: false,
        workerOffscreenPresentationExplicitlyDisabled: true,
        presentationWorkerResidentStagesRequested: false,
        workerOwnedResidentProducerReady: false
      });
      workerOffscreenPresentationEnabled = Boolean(
        initialPeerComputeRenderOwnershipPolicy.workerOffscreenPresentationRequested
      );
      overlay.__sphPeerComputeRenderOwnershipPolicy = initialPeerComputeRenderOwnershipPolicy;
    }
  }
  initialSimulationRuntimePrerequisite ||= resolveSphSimulationRuntimePrerequisite({
    workersEnabled: initialResidentWorkersEnabled,
    workerConstructorAvailable: typeof globalThis.Worker === 'function',
    deviceResult: initialRendererWebGpuDeviceResult
  });
  let simulationRuntimeAdmission = Object.freeze({
    schema: SPH_SIMULATION_RUNTIME_PREREQUISITE_SCHEMA,
    status: 'sph-simulation-awaiting-worker-bootstrap',
    ready: false,
    reason: 'waiting for the required browser worker to acknowledge readiness',
    preflight: initialSimulationRuntimePrerequisite,
    workerCapability: null,
    updatedAtMs: performance.now()
  });
  let interactiveControlHandlersBound = false;
  syncSphInteractiveControlAvailability = () => {
    const commonReady = Boolean(
      simulationRuntimeAdmission.ready
      && interactiveControlHandlersBound
      && overlay.__sphInitialBodiesDraftInvalid !== true
    );
    const stateReady = interactiveSimulationStateReady;
    for (const selector of ['#sph-play', '#sph-step']) {
      const control = overlay.querySelector(selector);
      if (control) control.disabled = !(commonReady && stateReady);
    }
    const resetControl = overlay.querySelector('#sph-reset');
    if (resetControl) resetControl.disabled = !commonReady;
  };
  overlay.__sphSimulationRuntimeAdmission = simulationRuntimeAdmission;
  for (const selector of ['#sph-play', '#sph-step', '#sph-reset']) {
    const control = overlay.querySelector(selector);
    if (control) control.disabled = true;
  }

  function simulationRuntimeBlocked() {
    return simulationRuntimeAdmission?.status === 'blocked-sph-simulation-runtime';
  }

  function blockSphSimulationRuntime(reason, {
    source = 'resident-authority-host',
    errorCode = null
  } = {}) {
    const message = reason instanceof Error ? reason.message : String(reason || 'required runtime admission failed');
    simulationRuntimeAdmission = Object.freeze({
      ...simulationRuntimeAdmission,
      status: 'blocked-sph-simulation-runtime',
      ready: false,
      reason: message,
      source,
      errorCode,
      updatedAtMs: performance.now()
    });
    overlay.__sphSimulationRuntimeAdmission = simulationRuntimeAdmission;
    overlay.dataset.sphSimulationRuntime = 'blocked';
    stopPlaybackForInvalidInitialBodyDraft?.();
    const pendingPresentation = overlay.querySelector('#sph-pending-presentation');
    const pendingTitle = overlay.querySelector('#sph-pending-presentation-title');
    const pendingDetail = overlay.querySelector('#sph-pending-presentation-detail');
    const pendingEnvelope = overlay.querySelector('#sph-pending-body-envelope');
    if (pendingEnvelope) pendingEnvelope.replaceChildren();
    if (pendingTitle) pendingTitle.textContent = 'simulation blocked';
    if (pendingDetail) pendingDetail.textContent = message;
    if (pendingPresentation) {
      pendingPresentation.hidden = false;
      pendingPresentation.dataset.status = simulationRuntimeAdmission.status;
      pendingPresentation.setAttribute('aria-busy', 'false');
    }
    statusEl.textContent = `simulation blocked — ${message}`;
    for (const selector of [
      '#sph-preflight', '#sph-play', '#sph-step', '#sph-reset', '#sph-clear-cache'
    ]) {
      const control = overlay.querySelector(selector);
      if (control) control.disabled = true;
    }
    return simulationRuntimeAdmission;
  }

  const initialSchroederHierarchyContactAdmission =
    resolveSphSchroederHierarchyContactAdmission({
      schroederSimulation: initialSchroederSimulationConfig.enabled,
      contactSolver: initialSchroederSimulationConfig.contactSolverEnabled
    });
  overlay.__sphSchroederHierarchyContactAdmission =
    initialSchroederHierarchyContactAdmission;
  if (
    initialSchroederHierarchyContactAdmission.hierarchyRequested
    && !initialSchroederHierarchyContactAdmission.admitted
  ) {
    blockSphSimulationRuntime(
      'Schroeder hierarchy requires the canonical contact solver; '
      + 'disable SS before selecting the contact-off diagnostic.',
      {
        source: 'schroeder-hierarchy-contact-admission',
        errorCode: initialSchroederHierarchyContactAdmission.reason
      }
    );
  }

  function admitSphSimulationRuntime(workerCapability) {
    if (simulationRuntimeBlocked()) return false;
    if (workerCapability?.status !== 'worker-capability-ready') {
      blockSphSimulationRuntime(
        workerCapability?.blocker || 'the required browser worker did not finish bootstrap',
        { source: 'resident-authority-host-worker-capability' }
      );
      return false;
    }
    simulationRuntimeAdmission = Object.freeze({
      ...simulationRuntimeAdmission,
      status: 'sph-simulation-runtime-admitted',
      ready: true,
      reason: 'WebGPU device and required browser worker are ready',
      workerCapability,
      updatedAtMs: performance.now()
    });
    overlay.__sphSimulationRuntimeAdmission = simulationRuntimeAdmission;
    overlay.dataset.sphSimulationRuntime = 'ready';
    syncSphInteractiveControlAvailability();
    return true;
  }

  let residentSurfaceDrawDiagnosticMode = nativeWebGpuStartupPreflight?.fallbackApplied
    ? nativeWebGpuStartupPreflight.surfaceDrawMode
    : (residentParticleBridgeStartupPreflight?.fallbackApplied
      ? residentParticleBridgeStartupPreflight.surfaceDrawMode
      : provisionalResidentSurfaceDrawDiagnosticMode);
  // Explicit render-mode selections (a direct URL override or the render-mode
  // menu) must override the auto render-ownership policy's worker-owned
  // presentation; preset-authored runtime values must not.
  let residentSurfaceDrawDiagnosticModeExplicit =
    explicitResidentSurfaceDrawDiagnosticMode != null;
  renderModeSelect.value = residentSurfaceDrawDiagnosticMode;
  if (renderModeSelect.value !== residentSurfaceDrawDiagnosticMode) {
    renderModeSelect.value = defaultThreeResidentSurfaceDrawMode;
    residentSurfaceDrawDiagnosticMode = defaultThreeResidentSurfaceDrawMode;
  }
  function publishRenderModeSelection(status = 'render-mode-selected', extra = {}) {
    const mode = currentResidentSurfaceDrawDiagnosticMode();
    const particleRenderMode = residentSurfaceDrawParticleRenderMode(mode);
    overlay.__sphRenderModeSelection = {
      schema: 'peercompute.ulg.sph-demo-render-mode-selection.v0',
      status,
      requestedMode: mode,
      particleMode: particleRenderMode != null,
      particleRenderMode,
      variableSizeSphereMode: particleRenderMode === 'variable-size-spheres',
      requiresLivePhysicsRefresh: particleRenderMode != null,
      requiresFreshPhysicsReadback: particleRenderMode != null,
      selectedByUrl: residentSurfaceDrawDiagnosticModeExplicit,
      requestProvenance: residentSurfaceDrawModeRequest,
      updatedAtMs: performance.now(),
      ...extra
    };
    return overlay.__sphRenderModeSelection;
  }
  function currentResidentSurfaceDrawDiagnosticMode() {
    const mode = normalizeResidentSurfaceDrawDiagnosticMode(
      renderModeSelect.value,
      residentSurfaceDrawDiagnosticMode
    );
    if (renderModeSelect.value !== mode) renderModeSelect.value = mode;
    residentSurfaceDrawDiagnosticMode = mode;
    return mode;
  }
  function sphRendererBackendRequiredForRenderMode(mode) {
    return String(mode || '').trim().toLowerCase() === 'native-webgpu-surface-consumer'
      ? 'native-webgpu'
      : 'webgl';
  }
  publishRenderModeSelection('render-mode-initialized');
  const residentAutoStartEnabled = Boolean(autoStart && initialResidentAutoEnabled);
  function syncUrlFromControls() {
    if (mountedRuntimeControlReloadPending) return;
    const q = new URLSearchParams();
    for (const [key, el] of Object.entries(urlControls)) q.set(key, urlValueForControl(key, el));
    if (currentInitialBodies) {
      q.set('bodies', serializeSphInitialBodies(currentInitialBodies));
    }
    // Reopening the controls must preserve manual startup, not silently
    // restore autoplay when this canonical hash replaces the original URL.
    q.set('residentAuto', initialResidentAutoEnabled ? '1' : '0');
    // These policies have no visible inputs, but they are part of a preset's
    // simulation state. Keep them in the canonical hash when body edits turn
    // a preset into `custom`, otherwise the same body URL runs with different
    // dt/CFL/cadence after a reload.
    if (initialSimDtS != null) q.set('sdt', String(initialSimDtS));
    if (initialExactEnergyLedger) q.set('exactEnergyLedger', '1');
    // G4 exact dormancy is the default; persist only opt-outs and epsilon > 0.
    if (initialThermalDormancyK == null) q.set('thermalDormancyK', 'off');
    else if (initialThermalDormancyK !== 0) q.set('thermalDormancyK', String(initialThermalDormancyK));
    if (!initialReactionDormancy) q.set('reactionDormancy', '0');
    if (!initialThermalPotential) q.set('thermalPotential', '0');
    if (!initialRigidSolids) q.set('rigidSolids', '0');
    if (!initialSolidFracture) q.set('solidFracture', '0');
    if (!initialSolidMultilevel) q.set('solidMultilevel', '0');
    if (initialGridCflFactor != null) q.set('cfl', String(initialGridCflFactor));
    if (initialCflSafety != null) q.set('cflSafety', String(initialCflSafety));
    if (initialImplicitPressure) {
      q.set('implicitPressure', '1');
      if (initialImplicitPressure.cflSafety != null) {
        q.set('implicitCfl', String(initialImplicitPressure.cflSafety));
      }
      if (initialImplicitPressure.iterations != null) {
        q.set('implicitIters', String(initialImplicitPressure.iterations));
      }
      if (initialImplicitPressure.jacobi) q.set('implicitPrecond', '1');
      if (initialImplicitPressure.relativeTolerance != null) {
        q.set('implicitTol', String(initialImplicitPressure.relativeTolerance));
      }
    }
    if (initialArtificialViscosityAlpha != null) {
      q.set('avAlpha', String(initialArtificialViscosityAlpha));
    }
    if (initialLiquidVelocityDiffusionAlpha != null) {
      q.set('diffAlpha', String(initialLiquidVelocityDiffusionAlpha));
    }
    if (initialLiquidWallDampingAlpha != null) {
      q.set('wallAlpha', String(initialLiquidWallDampingAlpha));
    }
    if (initialParticleSeparationRelaxation != null) {
      q.set('sep', String(initialParticleSeparationRelaxation));
    }
    if (initialParticleSeparationVelocityDamping != null) {
      q.set('sepVel', String(initialParticleSeparationVelocityDamping));
    }
    if (initialReactionProductReserveMinimumLiveFraction != null) {
      q.set(
        'reactionProductReserveMinimumLiveFraction',
        String(initialReactionProductReserveMinimumLiveFraction)
      );
    }
    if (initialSchroederPhaseSlotRefinementEnabled) q.set('schroederPhaseSlotRefinement', '1');
    if (initialSchroederLiquidPhaseSlotRefinementEnabled) q.set('schroederLiquidPhaseSlotRefinement', '1');
    if (initialSplitSpareLineages != null) {
      q.set('splitSpareLineages', String(Math.round(initialSplitSpareLineages)));
    }
    if (
      initialReactionProductReserveExactDiscoveryRaw != null
      && initialReactionProductReserveExactDiscoveryRaw !== ''
    ) {
      q.set(
        'reactionProductReserveExactDiscovery',
        initialReactionProductReserveExactDiscovery ? '1' : '0'
      );
    }
    if (initialHydrostaticInitialization != null) {
      q.set('hydroInit', initialHydrostaticInitialization ? '1' : '0');
    }
    // Same contract for the runtime-only mechanics/presentation knobs: they
    // arrive via a preset's `runtime` (or an explicit URL) and have no
    // controls, so a control edit that turns the scenario `custom` must not
    // silently revert them. Losing workerLivePreview/compactMechanicsView
    // demotes a live preset to the per-schedule slideshow on reload.
    if (initialAmbientPressurePaOverride != null) {
      q.set('ambientPressurePa', String(initialAmbientPressurePaOverride));
    }
    if (initialTier0RealtimePacing) q.set('realtimePacing', '1');
    if (initialSubmitBurstSteps != null) {
      q.set('submitBurstSteps', String(initialSubmitBurstSteps));
    }
    if (initialContactJacobiIterations != null) {
      q.set('contactJacobiIterations', String(initialContactJacobiIterations));
    }
    if (initialContactCleanupPasses != null) {
      q.set('contactCleanupPasses', String(initialContactCleanupPasses));
    }
    if (initialContactInnerRounds != null) {
      q.set('contactInnerRounds', String(initialContactInnerRounds));
    }
    if (initialObserveSpatialAuthority) q.set('observeSpatialAuthority', '1');
    if (!initialConsumeCompactMechanicsView) q.set('compactMechanicsView', '0');
    if (initialWorkerLivePreview) q.set('workerLivePreview', '1');
    if (residentStepsPerScheduleOverride != null) {
      q.set('residentStepsPerSchedule', String(residentStepsPerScheduleOverride));
    }
    if (residentInterfaceRefreshMode) {
      q.set('residentInterfaceRefreshMode', String(residentInterfaceRefreshMode));
    }
    if (residentComputeManagerMode) {
      q.set('residentComputeManagerMode', String(residentComputeManagerMode));
    }
    if (initialSceneLengthScale !== 1) {
      q.set('sceneLengthScale', String(initialSceneLengthScale));
    }
    if (initialWallModel !== 'finite-heat-capacity-lumped-face') {
      q.set('wallModel', initialWallModel);
    }
    if (initialCameraPositionNormalized != null) {
      q.set('cameraPositionNormalized', String(initialCameraPositionNormalized));
    }
    if (initialCameraTargetNormalized != null) {
      q.set('cameraTargetNormalized', String(initialCameraTargetNormalized));
    }
    if (!initialResidentWorkersEnabled) q.set('residentWorkers', '0');
    if (initialResidentStageWorkersEnabled) q.set('residentStageWorkers', '1');
    q.set('residentFuseSequence', initialResidentFuseSequenceEnabled ? '1' : '0');
    // The renderer backend must follow an explicitly selected render mode
    // (the native surface consumer presents on the native-webgpu backend;
    // three-* modes need the WebGL renderer to rasterize scene meshes), so a
    // cross-backend mode change can reload into a working configuration.
    const urlRendererBackend = residentSurfaceDrawDiagnosticModeExplicit
      ? sphRendererBackendRequiredForRenderMode(currentResidentSurfaceDrawDiagnosticMode())
      : initialSphRendererBackend;
    if (urlRendererBackend !== 'webgl') q.set('renderer', urlRendererBackend);
    if (initialThreeWebGpuRendererPresentationEnabled) q.set('rendererPresentation', '1');
    if (initialThreeWebGpuRendererResidentDeviceEnabled) q.set('rendererResidentDevice', '1');
    if (initialThreeWebGpuRendererPresentationUnsafe) q.set('rendererPresentationUnsafe', '1');
    if (initialThreeWebGpuSurfaceBufferPresentationEnabled) q.set('surfaceBufferPresentation', '1');
    if (workerOffscreenPresentationEnabled) q.set('workerOffscreenPresentation', '1');
    if (presentationWorkerResidentStagesRequested) q.set('presentationWorkerResidentStages', '1');
    if (rawRenderOwnershipMode != null) q.set(
      'renderOwnership',
      initialPeerComputeRenderOwnershipPolicy.requestedMode
    );
    if (renderOwnershipUseCase) q.set('renderUseCase', renderOwnershipUseCase);
    if (nativeSurfacePixelValidationEnabled) q.set('nativeSurfacePixelValidation', '1');
    if (residentSurfaceDrawDiagnosticModeExplicit) {
      const explicitSurfaceDrawMode =
        currentResidentSurfaceDrawDiagnosticMode();
      q.set('surfaceDraw', explicitSurfaceDrawMode);
      // Preserve user intent when the selected diagnostic happens to equal a
      // scenario preset's default. Preset reloads clear both keys below.
      q.set('surfaceDrawDiagnostic', explicitSurfaceDrawMode);
    }
    if (initialResidentActiveGridEnabled) q.set('residentActiveGrid', '1');
    if (initialResidentActiveGridSafetyCells != null) q.set('residentActiveGridSafety', String(initialResidentActiveGridSafetyCells));
    if (initialContactBinMetadataReadbackEnabled) q.set('contactBinMetadataReadback', '1');
    if (initialReactionBinMetadataReadbackEnabled) q.set('reactionBinMetadataReadback', '1');
    if (initialSchroederSimulationEnabled) {
      q.set('ss', '1');
      q.set('schroederLevel', String(initialSchroederSelectedLevel));
      q.set('schroederPortableSummary', initialSchroederPortableSummaryEnabled ? '1' : '0');
      q.set('schroederActiveNodeIndex', initialSchroederActiveNodeIndexEnabled ? '1' : '0');
      if (initialSchroederBaseGridSpacingM != null) q.set('schroederBaseGridSpacingM', String(initialSchroederBaseGridSpacingM));
      if (initialSchroederMinLevel != null) q.set('schroederMinLevel', String(initialSchroederMinLevel));
      if (initialSchroederMaxLevel != null) q.set('schroederMaxLevel', String(initialSchroederMaxLevel));
      if (initialSchroederTileCellCount != null) q.set('schroederTileCellCount', String(initialSchroederTileCellCount));
      if (initialSchroederActiveNodeSortedIndexEnabled) q.set('schroederActiveNodeSortedIndex', '1');
      if (initialSchroederActiveNodeSortedIndexPolicyMode) {
        q.set('schroederActiveNodeSortedIndexPolicy', initialSchroederActiveNodeSortedIndexPolicyMode);
      }
      if (initialSchroederCrossLevelCouplingEnabled) q.set('schroederCrossLevelCoupling', '1');
      if (initialSchroederPhaseVolumeMigrationEnabled) q.set('schroederPhaseVolumeMigration', '1');
      if (initialSchroederLawQueueEnabled) q.set('schroederLawQueue', '1');
      if (initialSchroederLawNeighborCandidatesEnabled) q.set('schroederLawNeighborCandidates', '1');
      if (initialSchroederParticleStorageMaterializationEnabled) {
        q.set('schroederParticleStorageMaterialization', '1');
      }
      if (initialSchroederTwoLevelMechanicsEnabled) {
        q.set('schroederTwoLevel', '1');
        if (initialSchroederMechanicsFieldPairV2Enabled) {
          q.set('schroederMechanicsFieldPairV2', '1');
        }
        if (initialSchroederTwoLevelMechanicsAuthority !== 'observation') {
          q.set('schroederTwoLevelAuthority', initialSchroederTwoLevelMechanicsAuthority);
        }
        if (initialSchroederTwoLevelFineSubstepCount > 1) {
          q.set('schroederTwoLevelSubsteps', String(initialSchroederTwoLevelFineSubstepCount));
        }
      }
      if (initialSchroederLevelChainMechanicsEnabled) {
        q.set('schroederLevelChain', '1');
      }
      if (initialSpatialKeyChurnProfileEnabled) {
        q.set('spatialChurnProfile', '1');
      }
      if (initialSchroederParticleStorageAdmissionRowBudget != null) {
        q.set('schroederParticleStorageRowBudget', String(initialSchroederParticleStorageAdmissionRowBudget));
      }
      if (initialSchroederParticleStorageRequiredCapacity != null) {
        q.set('schroederParticleStorageRequiredCapacity', String(initialSchroederParticleStorageRequiredCapacity));
      }
      if (initialSchroederParticleStorageCapacityMargin != null) {
        q.set('schroederParticleStorageCapacityMargin', String(initialSchroederParticleStorageCapacityMargin));
      }
      if (initialSchroederParticleStorageFreeListSlotCapacity != null) {
        q.set('schroederParticleStorageFreeListSlotCapacity', String(initialSchroederParticleStorageFreeListSlotCapacity));
      }
      if (initialSchroederParticleStorageFreeListAvailableSlotCount != null) {
        q.set(
          'schroederParticleStorageFreeListAvailableSlotCount',
          String(initialSchroederParticleStorageFreeListAvailableSlotCount)
        );
      }
      if (initialSchroederParticleStorageFreeListMaxSlotsPerRow != null) {
        q.set('schroederParticleStorageFreeListMaxSlotsPerRow', String(initialSchroederParticleStorageFreeListMaxSlotsPerRow));
      }
      if (initialSchroederLawNeighborTraversalPolicyMode) q.set('schroederTraversal', initialSchroederLawNeighborTraversalPolicyMode);
      if (initialSchroederLawNeighborCandidateReadbackMode) {
        q.set('schroederLawNeighborCandidateReadback', initialSchroederLawNeighborCandidateReadbackMode);
      }
      q.set('schroederUseCase', initialSchroederPortableSummaryPeerComputeUseCase);
    }
    if (!studioManaged) {
      window.history.replaceState(null, '', canonicalMountedLocationWithHash(q));
    }
  }
  applyUrlToControls(); // restore from the URL before the first build
  syncArchitectureControlDependencies({ normalizeDependencies: false });
  syncUrlFromControls(); // and reflect the full current state in the URL

  function referenceBoxDimensionsFromControls() {
    const dim = (input, def) => { const v = Number(input.value); return Number.isFinite(v) && v > 0 ? v : def; };
    return [dim(boxInputs.x, BOX_DIM_DEFAULTS_M.x), dim(boxInputs.y, BOX_DIM_DEFAULTS_M.y), dim(boxInputs.z, BOX_DIM_DEFAULTS_M.z)];
  }

  function boxDimensionsFromControls() {
    return referenceBoxDimensionsFromControls().map(
      (dimensionM) => dimensionM * initialSceneLengthScale
    );
  }

  function scenarioFromControls() {
    const wallFaces = {};
    for (const face of WALL_FACES) wallFaces[face] = Number(wallInputs[face].value) || WALL_DEFAULT_K;
    // The canonical initial-body editor owns body geometry. Particle counts
    // are its editable authority; each body's existing per-axis particle pitch
    // determines the derived physical edge length. This scenario object owns
    // only container and wall configuration.
    return createSphPhaseScenario({
      wallFaces,
      wallModel: initialWallModel,
      sceneLengthScale: initialSceneLengthScale,
      boxDimensionsM: referenceBoxDimensionsFromControls()
    });
  }

  function physicalLawGroupsFromControls() {
    return Object.fromEntries(PHYSICAL_LAW_GROUPS.map(([key]) => [key, lawInputs[key]?.checked !== false]));
  }

  function reactionActivationConfigurationFromControls() {
    return resolveSphReactionActivationConfiguration({
      reactionsEnabled: lawInputs.reactions?.checked !== false,
      schroederSimulationEnabled: Boolean(
        architectureInputs.ss.checked
        && mechanicsModeSelect.value === 'mlsmpm'
      ),
      reactionActivationPolicy: activeEshkolSse1EngineEnabled
        ? SCHROEDER_DYNAMIC_LAW_ROUTING_POLICY_DISABLED
        : reactionActivationPolicySelect.value
    });
  }

  function physicalLawGroupsForInitialExecutionFromControls() {
    const requested = physicalLawGroupsFromControls();
    const reactionActivation = reactionActivationConfigurationFromControls();
    return {
      ...requested,
      reactions: reactionActivation.staticReactionExecution
    };
  }

  function effectivePhysicalLawGroups(
    admission = activeViewState?.surfaceTensionLawAdmission ?? null
  ) {
    const requested = physicalLawGroupsFromControls();
    const reactionActivation = reactionActivationConfigurationFromControls();
    return {
      ...requested,
      reactions: reactionActivation.staticReactionExecution,
      surfaceTension: Boolean(
        requested.surfaceTension
        && requested.mechanics
        && admission?.admitted === true
      )
    };
  }

  function mechanicsModeFromControls() {
    return MECHANICS_MODE_OPTIONS.some(([value]) => value === mechanicsModeSelect.value)
      ? mechanicsModeSelect.value
      : MECHANICS_MODE_DEFAULT;
  }

  function driverOptionsFromControls() {
    const iceBaseHeightM = Number(heightInputs.ice.value);
    const ironBaseHeightM = Number(heightInputs.iron.value);
    const dropTemperatureK = Number(tempInputs.drop.value);
    const baseTemperatureK = Number(tempInputs.base.value);
    const dropEdge = Math.round(Number(countInputs.drop.value));
    const baseEdge = Math.round(Number(countInputs.base.value));
    return {
      scenario: scenarioFromControls(),
      ...sphEnvironmentOptionsFromControls(Object.fromEntries(Object.entries(environmentInputs).map(([key, el]) => [key, el.value]))),
      initialBodies: currentInitialBodies,
      dropMaterial: elementSelects.drop.value,
      baseMaterial: elementSelects.base.value,
      dropTemperatureK: Number.isFinite(dropTemperatureK) ? dropTemperatureK : DROP_TEMP_DEFAULT_K,
      baseTemperatureK: Number.isFinite(baseTemperatureK) ? baseTemperatureK : BASE_TEMP_DEFAULT_K,
      iceBaseHeightM: Number.isFinite(iceBaseHeightM) ? iceBaseHeightM : ICE_BASE_DEFAULT_M,
      ironBaseHeightM: Number.isFinite(ironBaseHeightM) ? ironBaseHeightM : IRON_BASE_DEFAULT_M,
      dropParticleEdge: Number.isFinite(dropEdge) && dropEdge >= 1 ? dropEdge : DROP_PARTICLE_EDGE_DEFAULT,
      baseParticleEdge: Number.isFinite(baseEdge) && baseEdge >= 1 ? baseEdge : BASE_PARTICLE_EDGE_DEFAULT,
      mechanics: mechanicsModeFromControls(),
      reactionProductReserveMinimumLiveFraction:
        initialReactionProductReserveMinimumLiveFraction,
      splitSpareLineageCount: initialSplitSpareLineages == null
        ? (initialSchroederLiquidPhaseSlotRefinementEnabled
            ? Math.min(
                512,
                Math.max(
                  64,
                  Math.round(
                    ((Number.isFinite(dropEdge) && dropEdge >= 1 ? dropEdge : DROP_PARTICLE_EDGE_DEFAULT) ** 3)
                      + ((Number.isFinite(baseEdge) && baseEdge >= 1 ? baseEdge : BASE_PARTICLE_EDGE_DEFAULT) ** 3)
                  )
                )
              )
            : 0)
        : Math.round(initialSplitSpareLineages),
      reactionProductReserveExactDiscovery:
        initialReactionProductReserveExactDiscovery,
      // Authoritative dynamic activation begins with a genuinely dormant
      // reaction writer set. The requested checkbox remains independently
      // true and the discovered reaction catalog is handed to the scene,
      // which owns the authenticated next-schedule cutover.
      physicalLawGroups: physicalLawGroupsForInitialExecutionFromControls(),
      reactionsRequested: physicalLawGroupsFromControls().reactions,
      schroederSimulationConfig: initialSchroederSimulationConfig,
      allowReducedProductProperties: true,
      ...(initialGridCflFactor != null ? { gridCflFactor: initialGridCflFactor } : {}),
      ...(initialCflSafety != null ? { cflSafety: initialCflSafety } : {}),
      ...(initialImplicitPressure
        ? { implicitPressure: {
          ...(initialImplicitPressure.cflSafety != null ? { cflSafety: initialImplicitPressure.cflSafety } : {}),
          ...(initialImplicitPressure.iterations != null ? { iterations: initialImplicitPressure.iterations } : {}),
          jacobi: initialImplicitPressure.jacobi,
          ...(initialImplicitPressure.relativeTolerance != null
            ? { relativeTolerance: initialImplicitPressure.relativeTolerance } : {})
        } }
        : {}),
      ...(initialSimDtS != null ? { dt: initialSimDtS } : {}),
      ...(initialExactEnergyLedger ? { exactEnergyLedger: true } : {}),
      ...(initialDynamicHierarchyLod ? { dynamicHierarchyLod: true } : {}),
      ...(initialThermalDormancyK != null ? { thermalDormancyK: initialThermalDormancyK } : {}),
      ...(initialReactionDormancy ? { reactionDormancy: true } : {}),
      thermalPotentialEnabled: initialThermalPotential,
      coherentRigidSolids: initialRigidSolids,
      solidFractureEnabled: initialSolidFracture,
      solidMultilevelEnabled: initialSolidMultilevel,
      ...(initialArtificialViscosityAlpha != null
        ? { mlsMpmArtificialViscosityAlpha: initialArtificialViscosityAlpha }
        : {}),
      ...(initialLiquidVelocityDiffusionAlpha != null
        ? { mlsMpmLiquidVelocityDiffusionAlpha: initialLiquidVelocityDiffusionAlpha }
        : {}),
      ...(initialLiquidWallDampingAlpha != null
        ? { mlsMpmLiquidWallDampingAlpha: initialLiquidWallDampingAlpha }
        : {}),
      ...(initialParticleSeparationRelaxation != null
        ? { mlsMpmParticleSeparationRelaxation: initialParticleSeparationRelaxation }
        : {}),
      ...(initialParticleSeparationVelocityDamping != null
        ? { mlsMpmParticleSeparationVelocityDamping: initialParticleSeparationVelocityDamping }
        : {}),
      ...(initialHydrostaticInitialization != null
        ? { hydrostaticInitialization: initialHydrostaticInitialization }
        : {}),
      ...(activeEshkolSse1EngineEnabled
        ? {
            engine: 'eshkol-sse1',
            backend: 'eshkol-sse1',
            eshkolSse1Engine: true,
            eshkolSse1Options: {
              ...(eshkolLawBinding?.eshkolLaw?.wgsl
                ? {
                    wgslSource: eshkolLawBinding.eshkolLaw.wgsl,
                    lawHashSha256: eshkolLawBinding.eshkolLaw.lawHashSha256
                  }
                : {}),
              environment: sse1EnvironmentFromControls(),
              solidFractureEnabled: initialSolidFracture
            }
          }
        : {})
    };
  }

  const blobScaleOf = () => { const v = Number(blobInput.value); return Number.isFinite(v) && v > 0 ? v : BLOB_SCALE_DEFAULT; };
  const lightingModeOf = () => normalizeSphSceneLightingMode(lightingModeSelect.value);
  const backgroundColorOf = () => normalizeSphSceneBackgroundColorHex(backgroundColorInput.value);
  const backgroundImageUrlOf = () => (
    backgroundImageSelect.value === SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE
      ? localBackgroundImageObjectUrl
      : (backgroundImageSelect.value || null)
  );
  let renderModeRefreshToken = 0;
  let peerClosureCacheLookup = null;
  let peerClosureCacheWrite = null;
  let peerClosureCacheConsumed = false;
  let sphColdStartCacheLookup = null;
  let sphColdStartCacheWrite = null;
  let sphStaticTableCacheRead = null;
  let sphStaticTableCacheWrite = null;
  let sphStaticTableCacheSummary = null;
  let sphCacheClearStatus = null;
  let staticTableCacheGeneration = 0;
  let staticTableCacheReadGeneration = 0;
  let staticTableCacheBundle = null;
  let staticTableCacheBundleSignature = null;
  let staticTableCacheStorageSignature = 'empty';
  const sphPerformanceTrace = {
    schema: 'peercompute.ulg.sph-cold-start-performance-trace.v0',
    spans: [],
    updatedAtMs: performance.now()
  };
  let cpuClosureTask = null;
  const presentationCadenceTracker = createSphPresentationCadenceTracker();
  const frameCounters = {
    renderFrames: 0,
    physicsFrames: 0,
    residentFrames: 0,
    renderFps: 0,
    physicsFps: 0,
    residentFps: 0,
    uiCallbacksPerSecond: null,
    physicsStepsPerSecond: null,
    residentStepsPerSecond: null,
    simulatedSecondsPerWallSecond: null,
    ...presentationCadenceTracker.sample(),
    residentCompletionThroughputFps: null,
    residentCompletionThroughputEwmaFps: null,
    lastResidentCompletionAtMs: null,
    lastResidentCompletionStepCount: 0,
    lastResidentCompletionElapsedMs: null,
    lastSampleMs: performance.now()
  };
  let blockedError = null;
  let driver = null;
  let activeViewState = null;
  let activeViewStatePreflight = null;
  let activeViewStateTotals = null;
  let activeViewStatePhaseSummary = null;
  let activeViewStateGasPressure = null;
  let activeViewStateSource = 'main-thread-driver';
  let workerRebuildGeneration = 0;
  let activeWorkerRebuildTask = null;
  const pendingPresentationEl = overlay.querySelector('#sph-pending-presentation');
  let pendingBodyEnvelopePreviewSerial = 0;
  let pendingResidentPresentationProofWait = null;
  function publishPendingBodyEnvelopePreview({
    reason = 'material-closure-pending',
    generation = workerRebuildGeneration
  } = {}) {
    pendingBodyEnvelopePreviewSerial += 1;
    try {
      const preview = Object.freeze({
        ...createSphPendingBodyEnvelopePreview({
          initialBodies: currentInitialBodies,
          boxDimsM: boxDimensionsFromControls(),
          reason,
          generation,
          previewSerial: pendingBodyEnvelopePreviewSerial
        }),
        active: true,
        particleGeneration: null,
        createdAtMs: performance.now(),
        updatedAtMs: performance.now()
      });
      renderSphPendingBodyEnvelopePreview(pendingPresentationEl, preview);
      overlay.__sphPendingPresentation = preview;
      return preview;
    } catch (error) {
      const blocked = Object.freeze({
        schema: SPH_PENDING_BODY_ENVELOPE_PREVIEW_SCHEMA,
        status: 'physics-pending-control-envelope-preview-blocked',
        reason,
        generation:
          generation != null && Number.isSafeInteger(Number(generation))
            ? Number(generation)
            : null,
        previewSerial: pendingBodyEnvelopePreviewSerial,
        active: false,
        presentationOnly: true,
        authoritativePhysicsState: false,
        physicsStateCurrent: false,
        error: error instanceof Error ? error.message : String(error),
        updatedAtMs: performance.now(),
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      });
      hideSphPendingBodyEnvelopePreview(pendingPresentationEl);
      overlay.__sphPendingPresentation = blocked;
      return blocked;
    }
  }
  function bindPendingBodyEnvelopePreviewToParticleGeneration(generation) {
    const current = overlay.__sphPendingPresentation;
    if (!current?.active) return current || null;
    const next = Object.freeze({
      ...current,
      particleGeneration:
        generation != null && Number.isSafeInteger(Number(generation))
          ? Number(generation)
          : null,
      updatedAtMs: performance.now()
    });
    overlay.__sphPendingPresentation = next;
    return next;
  }
  function completePendingBodyEnvelopePreview({
    generation = particleSyncGeneration,
    reason = 'current-presentation-ready'
  } = {}) {
    const current = overlay.__sphPendingPresentation;
    if (!current?.active) return false;
    // A newly published rebuild preview is deliberately unbound until its
    // own particle generation arrives. An older in-flight resident render
    // must never retire that replacement preview.
    if (current.particleGeneration == null) return false;
    if (
      Number(current.particleGeneration) !== Number(generation)
    ) {
      return false;
    }
    hideSphPendingBodyEnvelopePreview(pendingPresentationEl);
    overlay.__sphPendingPresentation = Object.freeze({
      ...current,
      status: 'control-envelope-preview-retired-after-current-presentation',
      active: false,
      retiredReason: reason,
      retiredAtMs: performance.now(),
      updatedAtMs: performance.now()
    });
    return true;
  }
  function residentPresentationIsAdmitted(renderState, surfaceDraw, options = {}) {
    const proof = resolveSphResidentPresentationProof({
      renderState,
      surfaceDraw,
      ...options
    });
    overlay.__sphResidentPresentationProof = Object.freeze({
      ...proof,
      updatedAtMs: performance.now()
    });
    return proof.admitted === true;
  }
  function waitForCurrentResidentPresentationProof({
    generation = particleSyncGeneration,
    reason = 'resident-presentation-proof-ready',
    requirePresentationWithoutPreview = false,
    requireCurrentSource = false,
    timeoutMs = null
  } = {}) {
    const preview = overlay.__sphPendingPresentation;
    const waitsForBoundPreview = Boolean(preview?.active && preview.particleGeneration != null);
    const normalizedTimeoutMs =
      normalizeSphResidentPresentationProofWaitTimeout(timeoutMs);
    // A caller asking for the current resident source is explicitly waiting
    // for a presentation transition, even after the startup preview retired.
    // Returning the last proof here would let a retained prior-generation
    // surface bypass the exact-generation gate.
    if (
      !waitsForBoundPreview
      && !requirePresentationWithoutPreview
      && !requireCurrentSource
    ) {
      return Promise.resolve(overlay.__sphResidentPresentationProof || null);
    }
    if (
      pendingResidentPresentationProofWait
      && pendingResidentPresentationProofWait.generation === Number(generation)
      && pendingResidentPresentationProofWait.previewSerial === (waitsForBoundPreview
        ? preview.previewSerial
        : null)
      && pendingResidentPresentationProofWait.requireCurrentSource === Boolean(requireCurrentSource)
      && pendingResidentPresentationProofWait.timeoutMs === normalizedTimeoutMs
    ) {
      return pendingResidentPresentationProofWait.promise;
    }
    if (pendingResidentPresentationProofWait) {
      pendingResidentPresentationProofWait.settle?.({
        visible: false,
        admitted: false,
        foregroundProved: false,
        status: 'resident-presentation-proof-wait-superseded'
      });
    }
    let resolveWait;
    const wait = {
      generation: Number(generation),
      previewSerial: waitsForBoundPreview ? preview.previewSerial : null,
      requireCurrentSource: Boolean(requireCurrentSource),
      timeoutMs: normalizedTimeoutMs,
      startedAtMs: performance.now(),
      rafId: null,
      timeoutId: null,
      settled: false,
      resolve: null,
      settle: null,
      promise: new Promise((resolve) => {
        resolveWait = resolve;
      })
    };
    wait.resolve = resolveWait;
    pendingResidentPresentationProofWait = wait;
    const settle = (result) => {
      if (wait.settled) return;
      wait.settled = true;
      if (wait.rafId != null) {
        window.cancelAnimationFrame(wait.rafId);
        wait.rafId = null;
      }
      if (wait.timeoutId != null) {
        window.clearTimeout(wait.timeoutId);
        wait.timeoutId = null;
      }
      if (pendingResidentPresentationProofWait === wait) {
        pendingResidentPresentationProofWait = null;
      }
      const currentPreview = overlay.__sphPendingPresentation || null;
      // Keep compact liveness evidence on the mounted overlay: a stale
      // generation, preview replacement, or watchdog result otherwise leaves
      // the native startup gate looking merely "pending" after the wait has
      // already settled.
      overlay.__sphResidentPresentationProofWait = Object.freeze({
        schema: 'peercompute.ulg.sph-resident-presentation-proof-wait.v0',
        status: result?.status || 'resident-presentation-proof-wait-settled',
        visible: result?.visible === true,
        admitted: result?.admitted === true,
        foregroundProved: result?.foregroundProved === true,
        generation: wait.generation,
        currentParticleGeneration: particleSyncGeneration,
        previewSerial: wait.previewSerial,
        currentPreviewSerial: currentPreview?.previewSerial ?? null,
        currentPreviewParticleGeneration: currentPreview?.particleGeneration ?? null,
        requireCurrentSource: wait.requireCurrentSource,
        timeoutMs: wait.timeoutMs,
        elapsedMs: Math.max(0, performance.now() - wait.startedAtMs),
        updatedAtMs: performance.now()
      });
      resolveWait(result);
    };
    wait.settle = settle;
    const waitHasGoneStale = () => {
      const currentPreview = overlay.__sphPendingPresentation;
      return !overlay.isConnected
        || Number(generation) !== Number(particleSyncGeneration)
        || (wait.previewSerial != null && (
          !currentPreview?.active
          || currentPreview.previewSerial !== wait.previewSerial
          || Number(currentPreview.particleGeneration) !== Number(generation)
        ));
    };
    const timeoutResult = () => ({
      ...(overlay.__sphResidentPresentationProof || {}),
      visible: false,
      admitted: false,
      foregroundProved: false,
      status: 'resident-presentation-proof-wait-timeout',
      timeoutMs: wait.timeoutMs,
      requireCurrentSource: wait.requireCurrentSource
    });
    const poll = () => {
      if (waitHasGoneStale()) {
        settle({
          visible: false,
          admitted: false,
          foregroundProved: false,
          status: 'resident-presentation-proof-wait-stale-or-complete'
        });
        return;
      }
      const renderState = scene.getSphResidentRenderState?.()
        || overlay.__sphResidentRenderState
        || null;
      const surfaceDraw = scene.getSphResidentSurfaceDraw?.()
        || overlay.__sphResidentSurfaceDraw
        || null;
      if (residentPresentationIsAdmitted(renderState, surfaceDraw, {
        requireCurrentSource: wait.requireCurrentSource
      })) {
        overlay.__sphResidentRenderState = renderState;
        overlay.__sphResidentSurfaceDraw = surfaceDraw;
        completePendingBodyEnvelopePreview({ generation, reason });
        renderStatus();
        updateWarningBanner();
        settle(overlay.__sphResidentPresentationProof);
        return;
      }
      if (
        wait.timeoutMs != null
        && (performance.now() - wait.startedAtMs) >= wait.timeoutMs
      ) {
        settle(timeoutResult());
        return;
      }
      wait.rafId = window.requestAnimationFrame(poll);
    };
    // requestAnimationFrame is suspended in a background tab. Keep a real
    // wall-clock watchdog so a presentation-admission stall cannot retain the
    // mechanics scheduler indefinitely; the next foreground frame can retry.
    if (wait.timeoutMs != null) {
      wait.timeoutId = window.setTimeout(() => {
        if (wait.settled) return;
        if (waitHasGoneStale()) {
          settle({
            visible: false,
            admitted: false,
            foregroundProved: false,
            status: 'resident-presentation-proof-wait-stale-or-complete'
          });
          return;
        }
        const renderState = scene.getSphResidentRenderState?.()
          || overlay.__sphResidentRenderState
          || null;
        const surfaceDraw = scene.getSphResidentSurfaceDraw?.()
          || overlay.__sphResidentSurfaceDraw
          || null;
        if (residentPresentationIsAdmitted(renderState, surfaceDraw, {
          requireCurrentSource: wait.requireCurrentSource
        })) {
          overlay.__sphResidentRenderState = renderState;
          overlay.__sphResidentSurfaceDraw = surfaceDraw;
          completePendingBodyEnvelopePreview({ generation, reason });
          renderStatus();
          updateWarningBanner();
          settle(overlay.__sphResidentPresentationProof);
          return;
        }
        settle(timeoutResult());
      }, wait.timeoutMs);
    }
    wait.rafId = window.requestAnimationFrame(poll);
    return wait.promise;
  }
  function currentNativeSurfaceCandidateCompletionHandoff(
    execution = null,
    { allowSurfaceDrawRequestFallback = true } = {}
  ) {
    const surfaceDraw = scene.getSphResidentSurfaceDraw?.()
      || overlay.__sphResidentSurfaceDraw
      || null;
    const selection =
      resolveSphNativeSurfaceCandidateCompletionRequestSelection({
        surfaceRequest: surfaceDraw?.nativeSurfaceCandidateValidationRequest || null,
        scheduler: scene?.scene?.userData
          ?.sphNativeSurfaceCandidateValidationScheduler || null,
        execution,
        allowSurfaceDrawRequestFallback
      });
    const request = selection.request;
    const handoff = scene.getSphNativeSurfaceCandidateValidationCompletion?.({
      requestToken: request?.token ?? null,
      lifecycleGeneration: request?.lifecycleGeneration ?? null,
      candidateGeneration: request?.candidateGeneration ?? null,
      sourceResidentExecutionGeneration:
        selection.expectedResidentExecutionGeneration,
      sourceResidentStepsSignature:
        selection.expectedResidentStepsSignature,
      sourceResidentStepSignature:
        selection.expectedResidentStepSignature
    }) || null;
    return {
      request,
      handoff,
      expectedResidentExecutionGeneration:
        selection.expectedResidentExecutionGeneration,
      expectedResidentStepsSignature: selection.expectedResidentStepsSignature,
      expectedResidentStepSignature: selection.expectedResidentStepSignature,
      selection
    };
  }
  function waitForNativeSurfaceCandidateCompletionHandoff(
    handoff,
    { timeoutMs = null } = {}
  ) {
    const normalizedTimeoutMs =
      normalizeSphResidentPresentationProofWaitTimeout(timeoutMs);
    const startedAtMs = performance.now();
    if (!handoff?.completion || typeof handoff.completion.then !== 'function') {
      return Promise.resolve({
        schema: 'peercompute.ulg.sph-native-surface-candidate-completion-handoff-wait.v0',
        status: 'native-surface-candidate-completion-handoff-unavailable',
        handoffWaitStatus: 'unavailable',
        handoffAvailable: false,
        timedOut: false,
        elapsedMs: 0
      });
    }
    return new Promise((resolve) => {
      let settled = false;
      let timeoutId = null;
      const settle = (result) => {
        if (settled) return;
        settled = true;
        if (timeoutId != null) window.clearTimeout(timeoutId);
        resolve({
          ...result,
          handoffWaitStatus: result?.handoffWaitStatus || 'settled',
          handoffAvailable: true,
          timedOut: result?.timedOut === true,
          elapsedMs: Math.max(0, performance.now() - startedAtMs)
        });
      };
      if (normalizedTimeoutMs != null) {
        timeoutId = window.setTimeout(() => {
          settle({
            schema: 'peercompute.ulg.sph-native-surface-candidate-completion-handoff-wait.v0',
            status: 'native-surface-candidate-completion-handoff-timeout',
            handoffWaitStatus: 'timeout',
            published: false,
            timedOut: true
          });
        }, normalizedTimeoutMs);
      }
      Promise.resolve(handoff.completion).then((result) => {
        settle(result);
      }).catch((error) => {
        settle({
          schema: 'peercompute.ulg.sph-native-surface-candidate-completion-handoff-wait.v0',
          status: 'native-surface-candidate-completion-handoff-error',
          handoffWaitStatus: 'error',
          published: false,
          reason: error instanceof Error ? error.message : String(error)
        });
      });
    });
  }
  function residentExecutionIsCurrentForNativePresentationRecovery(execution) {
    const currentExecution = scene.getMlsMpmResidentSteps?.() || null;
    if (!execution || currentExecution !== execution) return false;
    const expectedGeneration = execution?.residentExecutionGeneration
      ?? execution?.finalStep?.residentExecutionGeneration
      ?? null;
    const currentGeneration = currentExecution?.residentExecutionGeneration
      ?? currentExecution?.finalStep?.residentExecutionGeneration
      ?? null;
    const expectedStepsSignature = execution?.signature ?? null;
    const currentStepsSignature = currentExecution?.signature ?? null;
    const expectedStepSignature = execution?.finalStep?.signature ?? null;
    const currentStepSignature = currentExecution?.finalStep?.signature ?? null;
    return Boolean(
      Number.isSafeInteger(Number(expectedGeneration))
      && Number(expectedGeneration) === Number(currentGeneration)
      && expectedStepsSignature != null
      && expectedStepsSignature === currentStepsSignature
      && expectedStepSignature != null
      && expectedStepSignature === currentStepSignature
    );
  }
  function nativeSurfaceCameraPresentationFingerprint() {
    const camera = scene?.camera || null;
    if (!camera?.projectionMatrix?.elements || !camera?.matrixWorld?.elements) {
      return null;
    }
    camera.updateMatrixWorld?.();
    return [
      ...Array.from(camera.projectionMatrix.elements, Number),
      ...Array.from(camera.matrixWorld.elements, Number),
      Number(camera.position?.x),
      Number(camera.position?.y),
      Number(camera.position?.z)
    ];
  }
  function waitForNativeSurfaceCameraPresentationToSettle({
    isCurrent = () => true,
    timeoutMs = NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_WAIT_MS
  } = {}) {
    const startedAtMs = performance.now();
    const normalizedTimeoutMs = Math.max(0, Number(timeoutMs) || 0);
    return new Promise((resolve) => {
      let settled = false;
      let rafId = null;
      let timeoutId = null;
      let anchorFingerprint = null;
      let stableFrameCount = 0;
      let interactionWaitFrameCount = 0;
      let settleWindowStartedAtMs = null;
      let snappedInteractionEndSequence = null;
      let lastCameraInteraction = null;
      let lastDampingSettle = null;
      let watchdogGeneration = 0;
      const readCameraInteraction = () => {
        if (typeof scene?.getNativeSurfaceCameraInteractionState !== 'function') {
          return null;
        }
        return scene.getNativeSurfaceCameraInteractionState();
      };
      const clearSettleWatchdog = () => {
        watchdogGeneration += 1;
        if (timeoutId != null) {
          window.clearTimeout(timeoutId);
          timeoutId = null;
        }
      };
      const resetPostInteractionSettleWindow = () => {
        clearSettleWatchdog();
        anchorFingerprint = null;
        stableFrameCount = 0;
        settleWindowStartedAtMs = null;
        snappedInteractionEndSequence = null;
      };
      const settle = (status, extra = {}) => {
        if (settled) return;
        settled = true;
        if (rafId != null) window.cancelAnimationFrame(rafId);
        clearSettleWatchdog();
        const completedAtMs = performance.now();
        resolve(Object.freeze({
          schema: 'peercompute.ulg.sph-native-surface-camera-presentation-settle.v0',
          status,
          settled: status === 'native-surface-camera-presentation-settled',
          stableFrameCount,
          anchorTolerance:
            SPH_NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_ABSOLUTE_TOLERANCE,
          // The bounded watchdog begins only after the controller has observed
          // an interaction end and deterministically consumed its damping
          // delta. An intentional long drag cannot spend the proof budget.
          elapsedMs: Math.max(
            0,
            completedAtMs - (settleWindowStartedAtMs ?? completedAtMs)
          ),
          totalElapsedMs: Math.max(0, completedAtMs - startedAtMs),
          interactionWaitElapsedMs: Math.max(
            0,
            (settleWindowStartedAtMs ?? completedAtMs) - startedAtMs
          ),
          interactionWaitFrameCount,
          cameraInteraction: lastCameraInteraction,
          dampingSettle: lastDampingSettle,
          ...extra
        }));
      };
      const armPostInteractionSettleWatchdog = () => {
        clearSettleWatchdog();
        const armGeneration = watchdogGeneration;
        timeoutId = window.setTimeout(() => {
          if (settled || armGeneration !== watchdogGeneration) return;
          const interaction = readCameraInteraction();
          lastCameraInteraction = interaction;
          // A fresh user gesture takes ownership of the controller. Leave the
          // native gate held and restart the bounded window only after its end
          // is observed and snapped on a later RAF.
          if (interaction?.active === true) {
            resetPostInteractionSettleWindow();
            rafId = window.requestAnimationFrame(poll);
            return;
          }
          settle('native-surface-camera-presentation-settle-timeout');
        }, normalizedTimeoutMs);
      };
      const poll = () => {
        rafId = null;
        if (!isCurrent()) {
          settle('native-surface-camera-presentation-settle-stale');
          return;
        }
        const interaction = readCameraInteraction();
        if (!interaction) {
          settle('native-surface-camera-presentation-settle-controller-unavailable');
          return;
        }
        lastCameraInteraction = interaction;
        if (interaction.active === true) {
          interactionWaitFrameCount += 1;
          resetPostInteractionSettleWindow();
          rafId = window.requestAnimationFrame(poll);
          return;
        }
        const interactionEndSequence = Number(interaction.endSequence);
        if (!Number.isSafeInteger(interactionEndSequence)) {
          settle('native-surface-camera-presentation-settle-controller-invalid');
          return;
        }
        if (snappedInteractionEndSequence !== interactionEndSequence) {
          if (typeof scene?.settleNativeSurfaceCameraDampingForPresentation !== 'function') {
            settle('native-surface-camera-presentation-settle-controller-unavailable');
            return;
          }
          lastDampingSettle =
            scene.settleNativeSurfaceCameraDampingForPresentation({
              expectedInteractionEndSequence: interactionEndSequence
            });
          if (lastDampingSettle?.settled !== true) {
            if (
              lastDampingSettle?.status
              === 'native-surface-camera-damping-settle-interaction-active'
            ) {
              resetPostInteractionSettleWindow();
              rafId = window.requestAnimationFrame(poll);
              return;
            }
            settle('native-surface-camera-presentation-settle-damping-snap-failed');
            return;
          }
          snappedInteractionEndSequence = interactionEndSequence;
          anchorFingerprint = null;
          stableFrameCount = 0;
          settleWindowStartedAtMs = performance.now();
          armPostInteractionSettleWatchdog();
        }
        const fingerprint = nativeSurfaceCameraPresentationFingerprint();
        if (!fingerprint) {
          settle('native-surface-camera-presentation-settle-unavailable');
          return;
        }
        // Compare every RAF to one fixed anchor, not merely its immediate
        // predecessor. Consecutive damping deltas can each be tiny while the
        // cumulative camera move remains large enough to invalidate a staged
        // candidate. Six anchored samples at 1e-7 bound the remaining tail
        // inside the scene's 1e-6 camera-only snapshot admission tolerance.
        if (!anchorFingerprint) {
          anchorFingerprint = fingerprint;
          stableFrameCount = 0;
        } else if (sphNativeSurfaceCameraPresentationFingerprintsMatch(
          anchorFingerprint,
          fingerprint
        )) {
          stableFrameCount += 1;
        } else {
          anchorFingerprint = fingerprint;
          stableFrameCount = 0;
        }
        if (stableFrameCount >= NATIVE_SURFACE_CAMERA_PRESENTATION_SETTLE_FRAME_COUNT) {
          settle('native-surface-camera-presentation-settled');
          return;
        }
        if (
          settleWindowStartedAtMs != null
          && (performance.now() - settleWindowStartedAtMs) >= normalizedTimeoutMs
        ) {
          settle('native-surface-camera-presentation-settle-timeout');
          return;
        }
        rafId = window.requestAnimationFrame(poll);
      };
      poll();
    });
  }
  function resolveNativeSurfaceCameraPresentationRecoveryFailure(
    context = residentNativeSurfaceCameraPresentationRecoveryContext
  ) {
    const gate = residentPostStepPresentationGate || null;
    const scheduler = scene?.scene?.userData
      ?.sphNativeSurfaceCandidateValidationScheduler || null;
    const sourceStillCurrent = Boolean(
      context?.isCurrent?.() === true
      && residentExecutionIsCurrentForNativePresentationRecovery(context?.execution)
    );
    const eligibility =
      resolveSphNativeSurfaceCameraPresentationRecoveryEligibility({
        context,
        gate,
        scheduler,
        sourceStillCurrent
      });
    return Object.freeze({
      ...eligibility,
      schema: 'peercompute.ulg.sph-native-surface-camera-presentation-recovery-failure.v0',
      schedulerStatus: scheduler?.status ?? null,
      schedulerReason: scheduler?.reason ?? null,
      terminalStatus: scheduler?.terminalStatus ?? null,
      terminalReason: scheduler?.terminalReason ?? null,
      updatedAtMs: performance.now()
    });
  }
  function recordPerformanceSpan(label, startMs, endMs, extra = {}) {
    const span = {
      label,
      startMs,
      endMs,
      durationMs: Math.max(0, endMs - startMs),
      ...extra
    };
    sphPerformanceTrace.spans = [
      ...sphPerformanceTrace.spans.slice(-23),
      span
    ];
    sphPerformanceTrace.updatedAtMs = endMs;
    overlay.__sphPerformanceTrace = sphPerformanceTrace;
    return span;
  }

  function publishPeerClosureCacheState() {
    overlay.__sphPeerClosureCache = {
      lookup: peerClosureCacheLookup,
      write: peerClosureCacheWrite,
      consumed: peerClosureCacheConsumed,
      coldStartLookup: sphColdStartCacheLookup,
      coldStartWrite: sphColdStartCacheWrite,
      staticTableRead: sphStaticTableCacheRead,
      staticTableWrite: sphStaticTableCacheWrite,
      staticTableSummary: sphStaticTableCacheSummary,
      clear: sphCacheClearStatus
    };
    return overlay.__sphPeerClosureCache;
  }

  function cacheMissDerivationPending() {
    const materialMisses = peerClosureCacheLookup?.missCount ?? 0;
    const reactionStatus = sphColdStartCacheLookup?.status || '';
    const coldStorage = sphColdStartCacheLookup?.storageStatus || '';
    const reactionMiss = reactionStatus === 'reaction-cache-miss'
      || reactionStatus === 'reaction-cache-unkeyed'
      || coldStorage === 'empty'
      || coldStorage === 'schema-mismatch'
      || coldStorage === 'generator-fingerprint-mismatch';
    return materialMisses > 0 || reactionMiss;
  }

  function cacheReadyForInteractiveDriver() {
    return !cpuClosureTask?.active && Boolean(
      sphColdStartCacheWrite?.status === 'stored'
      || sphColdStartCacheLookup?.status === 'reaction-cache-hit'
      || peerClosureCacheWrite?.status === 'stored'
    );
  }

  function coldStartCacheStatusText() {
    const writeCounts = sphColdStartCacheWrite?.counts || {};
    const reactionCount = writeCounts.reactions ?? sphColdStartCacheLookup?.reactionCount ?? 0;
    const productReuseCount = writeCounts.productReuse ?? sphColdStartCacheLookup?.productReuseCount ?? 0;
    const tableCount = writeCounts.tables ?? sphColdStartCacheLookup?.tableCount ?? 0;
    const gpuWarmupCount = writeCounts.gpuWarmup ?? sphColdStartCacheLookup?.gpuWarmupCount ?? 0;
    return [
      `lookup=${sphColdStartCacheLookup?.status || 'pending'}`,
      `storage=${sphColdStartCacheLookup?.storageStatus || sphColdStartCacheWrite?.status || 'pending'}`,
      `reactions=${reactionCount}`,
      `products=${productReuseCount}`,
      `tables=${tableCount}`,
      `table-read=${sphStaticTableCacheRead?.status || 'pending'}`,
      `table-status=${sphStaticTableCacheWrite?.status || 'pending'}`,
      `table-writes=${sphStaticTableCacheWrite?.tableWriteCount ?? 0}`,
      `gpu=${gpuWarmupCount}`,
      `gpu-writes=${sphStaticTableCacheWrite?.gpuWarmupWriteCount ?? 0}`
    ].join(' ');
  }

  function cacheClearStatusText() {
    if (!sphCacheClearStatus) return 'idle';
    return [
      sphCacheClearStatus.status || 'unknown',
      `materials=${sphCacheClearStatus.materialRecords ?? 0}`,
      `reactions=${sphCacheClearStatus.reactionRecords ?? 0}`,
      `products=${sphCacheClearStatus.productReuseRecords ?? 0}`,
      `tables=${sphCacheClearStatus.tableRecords ?? 0}`,
      `gpu=${sphCacheClearStatus.gpuWarmupRecords ?? 0}`
    ].join(' ');
  }

  function performanceTraceStatusText() {
    const last = sphPerformanceTrace.spans.at(-1);
    if (!last) return 'spans=0 last=none';
    return `spans=${sphPerformanceTrace.spans.length} last="${last.label}" ${fmt(last.durationMs, 1)}ms`;
  }

  function residentStageTimingStatusText(stageTiming) {
    const stageMs = stageTiming?.stageMs || {};
    if (!stageTiming?.schema) return 'pending';
    const activeGrid = stageTiming.activeGridDispatch || null;
    const activeGridText = activeGrid
      ? activeGrid.useActiveGrid
        ? `${activeGrid.activeNodeCount ?? 'unknown'}/${activeGrid.fullGridNodeCount ?? 'unknown'}`
        : (activeGrid.status || 'inactive')
      : 'n/a';
    return [
      `total=${fmt(stageTiming.totalMs, 1)}ms`,
      `fused-seq=${stageTiming.fusedResidentSequence ? stageTiming.fusedResidentSequenceStepCount ?? 'yes' : 'off'}`,
      `active-grid=${activeGridText}`,
      `device=${fmt(stageMs.deviceAcquire, 1)}ms`,
      `p2g=${fmt(stageMs.p2gGridProjection, 1)}ms`,
      `grid=${fmt(stageMs.gridUpdate, 1)}ms`,
      `g2p=${fmt(stageMs.g2pReconstruction, 1)}ms`,
      `therm=${fmt(stageMs.thermalStep, 1)}ms`,
      `react=${fmt(stageMs.reactionStep, 1)}ms`,
      `summary=${fmt(stageMs.compactSummary, 1)}ms`
    ].join(' ');
  }

  function residentExecutionPolicyStatusText(policy = null) {
    const effective = policy || residentExecutionPolicyFromUrl();
    return [
      `fuse-seq=${effective?.fuseNoFullResidentMechanicsSequence ? 'on' : 'off'}`,
      `active-grid=${effective?.fuseNoFullResidentMechanicsActiveGrid ? 'on' : 'off'}`,
      `safety=${effective?.activeGridSafetyCells ?? 'default'}`,
      `queue-fence=${effective?.measureFusedSequenceQueueFence ? 'on' : 'off'}`,
      `contact-bin=${effective?.contactKinematicsParticleBinMetadataReadback ? 'readback' : 'off'}`,
      `reaction-bin=${effective?.reactionParticleBinMetadataReadback ? 'readback' : 'off'}`
    ].join(' ');
  }

  function schroederSimulationStatusText({
    residentSteps = null,
    residentStep = null,
    residentRenderState = null,
    residentSurfaceDraw = null,
    schroederRenderSource = null,
    schroederDrawSource = null,
    schroederBackendSelection = null
  } = {}) {
    const config = initialSchroederSimulationConfig;
    const mechanics = residentSteps?.schroederSameLevelMechanics
      || residentStep?.schroederSameLevelMechanics
      || null;
    const portableSummary = residentSteps?.portableSummary
      || residentStep?.portableSummary
      || mechanics?.portableSummary
      || null;
    const renderLod = portableSummary?.renderLod
      || residentSteps?.renderLod
      || mechanics?.renderLod
      || null;
    const enabled = Boolean(
      config.enabled
      || residentSteps?.schroederSimulation
      || residentStep?.schroederSimulation
    );
    const sequenceStatus = residentSteps?.schroederSameLevelSequenceStatus
      || residentStep?.schroederSameLevelSequenceStatus
      || mechanics?.status
      || (enabled ? 'pending' : 'disabled');
    const selectedLevel = renderLod?.selectedLevel
      ?? schroederRenderSource?.selectedLevel
      ?? mechanics?.selectedLevel
      ?? residentSteps?.schroederSelectedLevel
      ?? config.selectedLevel;
    const nativeGridSpacingM = renderLod?.nativeGridSpacingM
      ?? schroederRenderSource?.nativeGridSpacingM
      ?? mechanics?.mechanicsGridSpacingM
      ?? null;
    const activeLeafProxyCount = renderLod?.activeLeafProxyCount
      ?? schroederRenderSource?.activeLeafProxyCount
      ?? schroederDrawSource?.activeLeafProxyCount
      ?? 0;
    const phaseVolumeFeedback = residentSteps?.schroederPhaseVolumeAssignmentOverlayFeedback
      || residentSteps?.phaseVolumeAssignmentOverlayFeedback
      || residentStep?.schroederPhaseVolumeAssignmentOverlayFeedback
      || residentStep?.phaseVolumeAssignmentOverlayFeedback
      || null;
    const phaseVolumeDiagnostics = residentSteps?.schroederPhaseVolumeDiagnostics
      || residentSteps?.phaseVolumeDiagnostics
      || residentStep?.schroederPhaseVolumeDiagnostics
      || residentStep?.phaseVolumeDiagnostics
      || null;
    const phaseLevelUpdateChanged = phaseVolumeDiagnostics?.phaseVolumeLevelUpdateChanged === true;
    const phaseExpansionDetected = phaseVolumeDiagnostics?.phaseVolumeExpansionDetected === true
      || phaseVolumeDiagnostics?.waterToSteamScaleMigrationObserved === true;
    const phaseMigrationStatus = phaseLevelUpdateChanged
      ? 'changed'
      : (phaseExpansionDetected
          ? 'detected'
          : (phaseVolumeDiagnostics?.phaseVolumeDiagnosticSummaryStatus
              ? 'noop'
              : (phaseVolumeFeedback?.ready ? 'pending' : 'off')));
    const phaseObservedDelta = Number(phaseVolumeDiagnostics?.observedPositiveLevelDelta);
    const phaseExpectedDelta = Number(phaseVolumeDiagnostics?.expectedLevelDeltaFromVolume);
    const phaseVolumeRatio = Number(phaseVolumeDiagnostics?.representedToRestVolumeRatio);
    const drawBatchCount = schroederDrawSource?.drawBatchCount ?? 0;
    const retainedRefCount = residentSteps?.schroederLocalRetainedRenderBuffers?.retainedBufferRefs?.length
      ?? residentSteps?.localRetainedRenderBuffers?.retainedBufferRefs?.length
      ?? residentRenderState?.surfaceDrawRenderBridgeSchroederRenderProxyLocalResolverRetainedBufferRefCount
      ?? residentSurfaceDraw?.renderBridgeSchroederRenderProxyLocalResolverRetainedBufferRefCount
      ?? 0;
    const nativeSubmitDrawCount =
      residentRenderState?.surfaceDrawRenderBridgeSchroederRenderProxyNativeLastSubmitDrawCommandCount
      ?? residentSurfaceDraw?.renderBridgeSchroederRenderProxyNativeLastSubmitDrawCommandCount
      ?? 0;
    const backendStatus = schroederBackendSelection?.status
      || residentRenderState?.surfaceDrawRenderBridgeSchroederRenderProxyBackendSelectionStatus
      || 'pending';
    return [
      `request=${enabled ? 'on' : 'off'}`,
      `source=${config.source}`,
      `status=${sequenceStatus}`,
      `level=${selectedLevel ?? 'pending'}`,
      `dx=${Number.isFinite(nativeGridSpacingM) ? fmt(nativeGridSpacingM, 4) : 'pending'}m`,
      `leaves=${activeLeafProxyCount}`,
      `phase-feedback=${phaseVolumeFeedback?.ready ? 'ready' : 'off'}`,
      `phase-feedback-rows=${phaseVolumeFeedback?.levelUpdateRowCount ?? 0}`,
      `phase-feedback-index=${phaseVolumeFeedback?.sparseOverlayIndexRequired ? 'required' : 'not-required'}`,
      `phase-migration=${phaseMigrationStatus}`,
      `phase-delta=${Number.isFinite(phaseExpectedDelta) ? fmt(phaseExpectedDelta, 2) : 'pending'}`,
      `phase-update-delta=${Number.isFinite(phaseObservedDelta) ? fmt(phaseObservedDelta, 2) : 'pending'}`,
      `phase-update=${phaseLevelUpdateChanged ? 'changed' : (phaseExpansionDetected ? 'preleveled-or-refine' : 'pending')}`,
      `phase-ratio=${Number.isFinite(phaseVolumeRatio) ? fmt(phaseVolumeRatio, 1) : 'pending'}`,
      `phase-no-full=${phaseVolumeDiagnostics?.noFullParticleReadback === true ? 'true' : 'pending'}`,
      `draw-batches=${drawBatchCount}`,
      `retained=${retainedRefCount}`,
      `native-draws=${nativeSubmitDrawCount}`,
      `backend=${backendStatus}`
    ].join(' ');
  }

  function cpuDriverStepTimingStatusText(timing) {
    const stageMs = timing?.stageMs || {};
    if (!timing?.schema) return 'pending';
    return [
      `total=${fmt(timing.totalMs, 1)}ms`,
      `mech=${fmt(stageMs.mechanics, 1)}ms`,
      `therm=${fmt(stageMs.thermal, 1)}ms`,
      `react=${fmt(stageMs.reaction, 1)}ms`,
      `walls=${fmt((stageMs.wallLedger || 0) + (stageMs.wallClamp || 0), 1)}ms`,
      `active-grid=${fmt(timing.mechanicsActiveGridNodes?.mean, 0)}/${fmt(timing.mechanicsActiveGridNodes?.max, 0)}`,
      `events=${timing.reactionEvents ?? 0}`
    ].join(' ');
  }

  function workerRebuildTimingStatusText(timing) {
    const stageMs = timing?.stageMs || {};
    if (!timing?.schema) return 'pending';
    return [
      `total=${fmt(timing.totalMs, 1)}ms`,
      `demo=${fmt(stageMs.createSphPhaseDemo, 1)}ms`,
      `view=${fmt(stageMs.createSphPhaseViewState, 1)}ms`,
      `preflight=${fmt(stageMs.preflight, 1)}ms`,
      `materials=${timing.materialCount ?? 0}`,
      `reactions=${timing.reactionCount ?? 0}`,
      `cache=${timing.cacheStatus || 'pending'}`
    ].join(' ');
  }

  function sceneSyncTimingStatusText(timing) {
    const stageMs = timing?.stageMs || {};
    if (!timing?.schema) return 'pending';
    return [
      `total=${fmt(timing.totalMs, 1)}ms`,
      `batch=${fmt(stageMs.surfaceBatching, 1)}ms`,
      `thermal=${fmt((stageMs.thermalMaterialTable || 0) + (stageMs.thermalClosureGraphs || 0) + (stageMs.thermalPhaseResponse || 0), 1)}ms`,
      `react=${fmt(stageMs.reactionTable, 1)}ms`,
      `optical=${fmt(stageMs.opticalState, 1)}ms`,
      `surface=${fmt(stageMs.surfaceApply, 1)}ms`
    ].join(' ');
  }

  function compactStaticTableCacheUpdate(update, extra = {}) {
    if (!update) return null;
    const { cacheSnapshot, ...compact } = update;
    return {
      ...compact,
      cacheSnapshotBytes: typeof cacheSnapshot === 'string' ? cacheSnapshot.length : 0,
      ...extra
    };
  }

  function readStaticTableCacheSnapshot() {
    if (!storageAvailable()) return null;
    try {
      const snapshot = window.localStorage.getItem(SPH_STATIC_TABLE_CACHE_STORAGE_KEY) || null;
      staticTableCacheStorageSignature = staticTableSnapshotSignature(snapshot);
      return snapshot;
    } catch {
      return null;
    }
  }

  function staticTableSnapshotSignature(snapshot) {
    if (typeof snapshot !== 'string' || snapshot.length === 0) return 'empty';
    return `${snapshot.length}:${snapshot.slice(0, 48)}:${snapshot.slice(-48)}`;
  }

  function workerRebuildTaskOptions(controlOptions) {
    const snapshots = readSphCacheStorageSnapshots();
    staticTableCacheStorageSignature = staticTableSnapshotSignature(snapshots.staticTableCacheSnapshot);
    recordPerformanceSpan('cache storage snapshot read', performance.now() - (snapshots.timing?.totalMs || 0), performance.now(), {
      materialBytes: snapshots.timing?.materialSnapshotBytes || 0,
      coldStartBytes: snapshots.timing?.coldStartSnapshotBytes || 0,
      staticTableBytes: snapshots.timing?.staticTableSnapshotBytes || 0
    });
    return {
      ...controlOptions,
      __cacheLookup: workerCacheLookupInput(controlOptions, snapshots),
      __cachePersistence: workerCachePersistenceInput(snapshots),
      __staticTableCache: workerStaticTableCacheInput(snapshots)
    };
  }

  function compactStaticTableBundleRead(bundle, extra = {}) {
    return {
      schema: SPH_STATIC_TABLE_CACHE_BUNDLE_SCHEMA,
      status: bundle?.status || 'static-table-cache-bundle-miss',
      storageStatus: bundle?.storageStatus || null,
      hitCount: bundle?.hitCount || 0,
      restoredFamilies: bundle?.restoredFamilies || [],
      tableCount: bundle?.tableCount || 0,
      gpuWarmupCount: bundle?.gpuWarmupCount || 0,
      staleCount: bundle?.staleCount || 0,
      generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT,
      ...extra
    };
  }

  function compactStaticTableSummary(summary) {
    if (!summary?.schema) return summary || null;
    return {
      schema: summary.schema,
      status: summary.status,
      storageStatus: summary.storageStatus || null,
      storageKey: summary.storageKey || SPH_STATIC_TABLE_CACHE_STORAGE_KEY,
      families: summary.families || [],
      tableCount: summary.tableCount ?? summary.records?.length ?? 0,
      gpuWarmupCount: summary.gpuWarmupCount ?? 0,
      hitCount: summary.hitCount ?? 0,
      staleCount: summary.staleCount ?? 0,
      generatorFingerprint: summary.generatorFingerprint || null,
      recordSummaries: (summary.records || []).map((record) => ({
        cacheKey: record.cacheKey,
        family: record.family,
        sourceSchema: record.sourceSchema,
        rowHash: record.rowHash,
        arrayCount: Object.keys(record.arrays || {}).length,
        generatorFingerprint: record.generatorFingerprint || null
      }))
    };
  }

  function rememberStaticTableCacheBundle(bundle, {
    signature,
    backend,
    durationMs = null,
    rootTaskId = null,
    artifactRef = null,
    timing = null,
    source = 'worker'
  } = {}) {
    staticTableCacheBundle = bundle?.hitCount > 0 ? bundle : null;
    staticTableCacheBundleSignature = staticTableCacheBundle ? signature : null;
    sphStaticTableCacheRead = compactStaticTableBundleRead(bundle, {
      status: staticTableCacheBundle ? bundle.status : bundle?.status || 'static-table-cache-bundle-miss',
      signature,
      backend,
      source,
      durationMs,
      rootTaskId,
      artifactRef,
      timing,
      ready: Boolean(staticTableCacheBundle)
    });
    if (staticTableCacheBundle) {
      recordPerformanceSpan('static table cache worker rehydrate', performance.now() - (durationMs || 0), performance.now(), {
        backend: backend || 'unknown',
        hitCount: staticTableCacheBundle.hitCount,
        restoredFamilies: staticTableCacheBundle.restoredFamilies.join(','),
        tableCount: staticTableCacheBundle.tableCount,
        gpuWarmupCount: staticTableCacheBundle.gpuWarmupCount
      });
    }
    publishPeerClosureCacheState();
    return staticTableCacheBundle;
  }

  function runStaticTableCacheReadFallback(snapshot, signature) {
    return new Promise((resolve) => {
      window.setTimeout(() => {
        const startMs = performance.now();
        const bundle = rehydrateSphStaticTableBundle(snapshot, {
          generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
        });
        resolve({
          bundle,
          bundleSummary: compactStaticTableBundleRead(bundle, {
            signature,
            backend: 'main-thread-deferred',
            durationMs: Math.max(0, performance.now() - startMs)
          }),
          artifact: {
            outputs: {
              timing: {
                schema: 'peercompute.ulg.sph-static-table-cache-worker-read-timing.v0',
                totalMs: Math.max(0, performance.now() - startMs),
                fallback: true
              }
            },
            execution: {
              backend: 'main-thread-deferred'
            }
          }
        });
      }, 0);
    });
  }

  function scheduleStaticTableCacheRead({ reason = 'preload', snapshot = null, force = false } = {}) {
    const cacheSnapshot = snapshot ?? readStaticTableCacheSnapshot();
    const signature = staticTableSnapshotSignature(cacheSnapshot);
    if (!cacheSnapshot) {
      staticTableCacheBundle = null;
      staticTableCacheBundleSignature = null;
      sphStaticTableCacheRead = compactStaticTableBundleRead(null, {
        status: storageAvailable() ? 'empty' : 'localstorage-unavailable',
        signature,
        reason,
        backend: 'none',
        ready: false
      });
      publishPeerClosureCacheState();
      return null;
    }
    if (!force && staticTableCacheBundle && staticTableCacheBundleSignature === signature) {
      sphStaticTableCacheRead = {
        ...sphStaticTableCacheRead,
        status: staticTableCacheBundle.status,
        reason,
        ready: true
      };
      publishPeerClosureCacheState();
      return staticTableCacheBundle;
    }
    const generation = staticTableCacheReadGeneration + 1;
    staticTableCacheReadGeneration = generation;
    const submittedAtMs = performance.now();
    const canUseWorker = typeof runtime?.runSphStaticTableCacheRehydrate === 'function';
    sphStaticTableCacheRead = compactStaticTableBundleRead(null, {
      status: 'submitted',
      signature,
      generation,
      reason,
      backend: canUseWorker ? 'ulg-runtime-worker' : 'main-thread-deferred',
      ready: false
    });
    publishPeerClosureCacheState();
    const taskPromise = canUseWorker
      ? runtime.runSphStaticTableCacheRehydrate({
        cacheSnapshot,
        generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
      })
      : runStaticTableCacheReadFallback(cacheSnapshot, signature);
    Promise.resolve(taskPromise).then((result) => {
      if (generation !== staticTableCacheReadGeneration) return;
      const artifact = result?.artifact || null;
      const bundle = result?.bundle || null;
      rememberStaticTableCacheBundle(bundle, {
        signature,
        backend: artifact?.execution?.backend || (canUseWorker ? 'cpu-worker' : 'main-thread-deferred'),
        durationMs: Math.max(0, performance.now() - submittedAtMs),
        rootTaskId: result?.rootTaskId || null,
        artifactRef: result?.artifactRef || null,
        timing: artifact?.outputs?.timing || artifact?.execution?.timing || null,
        source: canUseWorker ? 'worker-preloaded' : 'main-thread-deferred'
      });
      renderStatus();
      updateWarningBanner();
    }).catch((error) => {
      if (generation !== staticTableCacheReadGeneration) return;
      staticTableCacheBundle = null;
      staticTableCacheBundleSignature = null;
      sphStaticTableCacheRead = compactStaticTableBundleRead(null, {
        status: 'worker-error',
        signature,
        generation,
        reason: error instanceof Error ? error.message : String(error),
        backend: canUseWorker ? 'cpu-worker' : 'main-thread-deferred',
        ready: false
      });
      recordPerformanceSpan('static table cache worker rehydrate failed', submittedAtMs, performance.now(), {
        error: sphStaticTableCacheRead.reason
      });
      publishPeerClosureCacheState();
      renderStatus();
      updateWarningBanner();
    });
    return null;
  }

  function readStaticTableCacheBundle() {
    if (staticTableCacheBundle) {
      sphStaticTableCacheRead = {
        ...sphStaticTableCacheRead,
        status: staticTableCacheBundle.status,
        ready: true,
        consumedAtMs: performance.now()
      };
      publishPeerClosureCacheState();
      return staticTableCacheBundle;
    }
    sphStaticTableCacheRead = {
      ...(sphStaticTableCacheRead || compactStaticTableBundleRead(null, {
        signature: staticTableCacheStorageSignature,
        backend: 'none',
        ready: false
      })),
      status: sphStaticTableCacheRead?.status === 'submitted' ? 'submitted' : 'in-memory-miss',
      reason: sphStaticTableCacheRead?.status === 'submitted'
        ? sphStaticTableCacheRead.reason
        : 'scene-sync-no-storage-read',
      ready: false
    };
    publishPeerClosureCacheState();
    return null;
  }

  function persistStaticTableCacheSnapshot(update) {
    if (!storageAvailable() || typeof update?.cacheSnapshot !== 'string') {
      return { status: storageAvailable() ? 'no-snapshot' : 'localstorage-unavailable' };
    }
    try {
      window.localStorage.setItem(SPH_STATIC_TABLE_CACHE_STORAGE_KEY, update.cacheSnapshot);
      staticTableCacheStorageSignature = staticTableSnapshotSignature(update.cacheSnapshot);
      return { status: 'stored', bytes: update.cacheSnapshot.length };
    } catch (error) {
      return {
        status: 'write-error',
        reason: error instanceof Error ? error.message : String(error)
      };
    }
  }

  function staticTableCacheTaskPending() {
    return sphStaticTableCacheRead?.status === 'submitted' || sphStaticTableCacheWrite?.status === 'submitted';
  }

  function runStaticTableCacheFallback(tableInputs, previousSnapshot) {
    return new Promise((resolve) => {
      window.setTimeout(() => {
        const update = createSphStaticTableCacheUpdate({
          previousSnapshot,
          tableInputs,
          generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
        });
        resolve({
          artifact: {
            outputs: {
              update,
              summary: null,
              timing: {
                schema: 'peercompute.ulg.sph-static-table-cache-worker-timing.v0',
                totalMs: 0,
                fallback: true
              }
            },
            execution: {
              backend: 'main-thread-deferred'
            }
          }
        });
      }, 0);
    });
  }

  function scheduleStaticTableCacheUpdate({ reason = 'scene-setParticles' } = {}) {
    const generation = staticTableCacheGeneration + 1;
    staticTableCacheGeneration = generation;
    const submittedAtMs = performance.now();
    const tableInputs = sphStaticTableInputsFromScene(scene);
    const previousSnapshot = readStaticTableCacheSnapshot();
    const canUseWorker = typeof runtime?.runSphStaticTableCacheUpdate === 'function';
    sphStaticTableCacheWrite = {
      schema: SPH_STATIC_TABLE_CACHE_UPDATE_SCHEMA,
      status: 'submitted',
      storageKey: SPH_STATIC_TABLE_CACHE_STORAGE_KEY,
      generation,
      reason,
      backend: canUseWorker ? 'ulg-runtime-worker' : 'main-thread-deferred',
      submittedAtMs,
      counts: {
        tables: sphStaticTableCacheWrite?.counts?.tables ?? 0,
        gpuWarmup: sphStaticTableCacheWrite?.counts?.gpuWarmup ?? 0
      },
      tableWriteCount: 0,
      tableUnchangedCount: 0,
      gpuWarmupWriteCount: 0,
      generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
    };
    publishPeerClosureCacheState();
    const taskPromise = canUseWorker
      ? runtime.runSphStaticTableCacheUpdate({
        cacheSnapshot: previousSnapshot,
        tableInputs,
        generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
      })
      : runStaticTableCacheFallback(tableInputs, previousSnapshot);
    Promise.resolve(taskPromise).then((result) => {
      if (generation !== staticTableCacheGeneration) return;
      const artifact = result?.artifact || null;
      const update = result?.update
        ? { ...result.update, cacheSnapshot: result.cacheSnapshot || null }
        : artifact?.outputs?.update || null;
      const summary = compactStaticTableSummary(artifact?.outputs?.summary || null);
      const persist = persistStaticTableCacheSnapshot(update);
      sphStaticTableCacheSummary = summary;
      sphStaticTableCacheWrite = compactStaticTableCacheUpdate(update, {
        status: persist.status === 'stored' ? update?.status || 'stored' : persist.status,
        persist,
        generation,
        rootTaskId: result?.rootTaskId || null,
        artifactRef: result?.artifactRef || null,
        backend: artifact?.execution?.backend || (canUseWorker ? 'cpu-worker' : 'main-thread-deferred'),
        timing: artifact?.outputs?.timing || artifact?.execution?.timing || null
      });
      if (persist.status === 'stored' && result?.bundle?.hitCount > 0) {
        rememberStaticTableCacheBundle(result.bundle, {
          signature: staticTableSnapshotSignature(update?.cacheSnapshot || null),
          backend: artifact?.execution?.backend || (canUseWorker ? 'cpu-worker' : 'main-thread-deferred'),
          durationMs: artifact?.outputs?.timing?.totalMs ?? null,
          rootTaskId: result?.rootTaskId || null,
          artifactRef: result?.artifactRef || null,
          timing: artifact?.outputs?.timing || artifact?.execution?.timing || null,
          source: 'worker-post-write'
        });
      } else if (persist.status === 'stored') {
        scheduleStaticTableCacheRead({
          reason: 'post-write-preload',
          snapshot: update?.cacheSnapshot || null,
          force: true
        });
      }
      recordPerformanceSpan('static table cache worker update', submittedAtMs, performance.now(), {
        backend: sphStaticTableCacheWrite?.backend || 'unknown',
        status: sphStaticTableCacheWrite?.status || 'unknown',
        tableWrites: sphStaticTableCacheWrite?.tableWriteCount ?? 0,
        tableUnchanged: sphStaticTableCacheWrite?.tableUnchangedCount ?? 0,
        gpuWarmupWrites: sphStaticTableCacheWrite?.gpuWarmupWriteCount ?? 0,
        tableCount: sphStaticTableCacheWrite?.counts?.tables ?? 0,
        gpuWarmupCount: sphStaticTableCacheWrite?.counts?.gpuWarmup ?? 0
      });
      publishPeerClosureCacheState();
      renderStatus();
      updateWarningBanner();
    }).catch((error) => {
      if (generation !== staticTableCacheGeneration) return;
      sphStaticTableCacheWrite = {
        schema: SPH_STATIC_TABLE_CACHE_UPDATE_SCHEMA,
        status: 'worker-error',
        storageKey: SPH_STATIC_TABLE_CACHE_STORAGE_KEY,
        generation,
        reason: error instanceof Error ? error.message : String(error),
        backend: canUseWorker ? 'cpu-worker' : 'main-thread-deferred',
        generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
      };
      recordPerformanceSpan('static table cache worker update failed', submittedAtMs, performance.now(), {
        error: sphStaticTableCacheWrite.reason
      });
      publishPeerClosureCacheState();
      renderStatus();
      updateWarningBanner();
    });
  }

  function gasPressureStatusText(summary) {
    if (!summary?.schema) return 'pending';
    const feedback = summary.pressureFeedback || null;
    const speciesText = Object.values(summary.bySpecies || {})
      .sort((a, b) => b.partialPressurePa - a.partialPressurePa)
      .slice(0, 4)
      .map((item) => `${item.material}=${fmt(item.partialPressurePa, 1)}Pa`)
      .join(' ');
    return [
      `total=${fmt(summary.totalPressurePa, 1)}Pa`,
      `atm=${fmt(summary.totalPressureAtm, 3)}`,
      `vol=${fmt(summary.gasVolumeM3, 3)}m3`,
      `gauge=${feedback ? fmt(feedback.pressureGaugePa, 1) : 'pending'}Pa`,
      `wallF=${feedback ? fmt(feedback.totalAbsWallForceN, 1) : 'pending'}N`,
      `force=${feedback?.forceCouplingStatus || 'pending'}`,
      speciesText || 'species=none'
    ].join(' ');
  }

  function residentReactionSummaryFromStep(step) {
    const reactionResult = step?.reactionStep?.result || step?.reactionStep || null;
    return reactionResult?.reactionSummary || null;
  }

  function updateResidentGasPressureSummary(step = overlay.__mlsMpmResidentStep || null) {
    const baselineSummary = activeViewStateGasPressure
      || activeViewState?.gasPressureSummary
      || (driver?.demo ? gasPressureSummary(driver.demo) : null);
    const reactionSummary = residentReactionSummaryFromStep(step);
    const residentProductMass = step?.residentProductMass || step?.nextParticleUploads?.residentProductMass || null;
    if (!baselineSummary || (!reactionSummary && !residentProductMass?.gasSpeciesLedger)) {
      overlay.__sphResidentGasPressureSummary = null;
      return null;
    }
    const pressure = gasPressureSummaryFromResidentReaction({
      baselineSummary,
      reactionSummary,
      residentProductMass,
      // A direct scene refresh must derive pressure from this completed
      // reaction generation. Supplying the prior interface state here lets a
      // stale spatial ledger outrank the new compact H2 ledger indefinitely.
      pressureInterfaceState: currentResidentComputeManagerMode() === 'direct'
        ? null
        : (scene.getSphResidentPressureInterfaceState?.()
          || overlay.__sphResidentPressureInterfaceState
          || null),
      reactionTable: scene.getSphReactionTable?.() || overlay.__sphReactionTable || null,
      materialProperties: activeMaterialProperties(),
      fallbackTemperatureK: driver?.demo?.scenario?.gas?.initialTemperatureK
        || activeViewState?.gasPressureSummary?.bySpecies?.air?.temperatureK
        || 293.15
    });
    overlay.__sphResidentGasPressureSummary = pressure;
    return pressure;
  }

  function currentGasPressureSummary(fallback = null) {
    const residentPressure = overlay.__sphResidentGasPressureSummary;
    if (residentPressure?.source?.startsWith?.('gpu-resident-')) return residentPressure;
    return fallback || residentPressure || null;
  }

  function optionsWithCachedClosures(options) {
    const lookupStartMs = performance.now();
    const snapshots = readSphCacheStorageSnapshots();
    const lookup = createSphLocalCacheLookup({
      materialCacheSnapshot: snapshots.materialCacheSnapshot,
      coldStartCacheSnapshot: snapshots.coldStartCacheSnapshot,
      materials: cacheLookupMaterialsForOptions(options),
      options: {
        dropMaterial: options.dropMaterial,
        baseMaterial: options.baseMaterial,
        allowFixtureMaterialProperties: options.allowFixtureMaterialProperties === true,
        allowReducedProductProperties: options.allowReducedProductProperties === true,
        deriveCandidateEnergies: options.deriveCandidateEnergies !== false,
        strictEnergetics: options.strictEnergetics === true
      },
      generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT,
      cacheSchema: PEER_CLOSURE_CACHE_SCHEMA,
      recordSchema: PEER_CLOSURE_CACHE_RECORD_SCHEMA,
      methodVersion: PEER_CLOSURE_CACHE_METHOD_VERSION
    });
    peerClosureCacheLookup = lookup.peerClosureCacheLookup;
    sphColdStartCacheLookup = lookup.sphColdStartCacheLookup;
    const cachedClosureCount = Object.keys(peerClosureCacheLookup.closures || {}).length;
    peerClosureCacheConsumed = cachedClosureCount > 0;
    recordPerformanceSpan('cache lookup', lookupStartMs, performance.now(), {
      materialHits: peerClosureCacheLookup.hitCount,
      materialMisses: peerClosureCacheLookup.missCount,
      cachedClosureCount,
      reactionStatus: sphColdStartCacheLookup.status,
      reactionRecords: sphColdStartCacheLookup.reactionCount,
      productReuseRecords: sphColdStartCacheLookup.productReuseCount,
      materialSnapshotBytes: snapshots.timing?.materialSnapshotBytes || 0,
      coldStartSnapshotBytes: snapshots.timing?.coldStartSnapshotBytes || 0
    });
    return applySphLocalCacheLookupToOptions(options, lookup);
  }

  function workerViewStateClosureOptions(options, viewState) {
    const materialProperties = viewState?.materialProperties || null;
    if (!materialProperties || Object.keys(materialProperties).length === 0) return null;
    const closures = {};
    for (const [material, properties] of Object.entries(materialProperties)) {
      if (!properties) continue;
      closures[material] = {
        closureFamily: 'material',
        closureId: `peercompute-worker-view-state-${materialCacheKey(material)}`,
        material,
        properties,
        materialDerivation: materialDerivationSummary(properties),
        provenance: {
          source: 'peercompute-worker-view-state',
          generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT
        }
      };
    }
    const reactionDiscovery = viewState.reactionDiscovery || null;
    const reactionRecord = reactionRecordFromDiscovery(reactionDiscovery, materialProperties);
    const productClosures = {
      ...(reactionDiscovery?.productClosures || {})
    };
    return {
      ...options,
      closures,
      reactionDiscoveryCacheRecord: reactionRecord || undefined,
      cachedProductClosures: Object.keys(productClosures).length > 0 ? productClosures : undefined,
      __interactiveClosureSource: 'peercompute-worker-view-state'
    };
  }

  function writeLocalCachePersistence(materialProperties = {}, reactionDiscovery = null, source = 'main-thread-fallback') {
    if (!storageAvailable()) {
      peerClosureCacheWrite = {
        schema: PEER_CLOSURE_CACHE_SCHEMA,
        status: 'localstorage-unavailable',
        writeCount: 0,
        source
      };
      sphColdStartCacheWrite = emptySphColdStartCache('localstorage-unavailable', {
        generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT,
        source
      });
      return false;
    }
    const snapshots = readSphCacheStorageSnapshots();
    const persistence = createSphLocalCachePersistence({
      materialCacheSnapshot: snapshots.materialCacheSnapshot,
      coldStartCacheSnapshot: snapshots.coldStartCacheSnapshot,
      materialProperties,
      reactionDiscovery,
      generatorFingerprint: PEER_CLOSURE_CACHE_GENERATOR_FINGERPRINT,
      cacheSchema: PEER_CLOSURE_CACHE_SCHEMA,
      recordSchema: PEER_CLOSURE_CACHE_RECORD_SCHEMA,
      generatorSchema: PEER_CLOSURE_CACHE_GENERATOR_SCHEMA,
      appVersion: PEER_CLOSURE_CACHE_APP_VERSION,
      methodVersion: PEER_CLOSURE_CACHE_METHOD_VERSION
    });
    const materialStore = persistWorkerCacheSnapshot(
      PEER_CLOSURE_CACHE_STORAGE_KEY,
      persistence.material?.cacheSnapshot
    );
    const coldStore = persistWorkerCacheSnapshot(
      SPH_COLD_START_CACHE_STORAGE_KEY,
      persistence.coldStart?.cacheSnapshot
    );
    peerClosureCacheWrite = {
      ...(persistence.material?.summary || {}),
      storageWriteStatus: materialStore.status,
      storageWriteBytes: materialStore.bytes,
      storageWriteReason: materialStore.reason || null,
      source
    };
    sphColdStartCacheWrite = {
      ...(persistence.coldStart?.summary || {}),
      storageWriteStatus: coldStore.status,
      storageWriteBytes: coldStore.bytes,
      storageWriteReason: coldStore.reason || null,
      source
    };
    overlay.__sphLocalCachePersistenceFallback = {
      schema: persistence.schema,
      status: persistence.status,
      timing: persistence.timing || null,
      source,
      materialStore,
      coldStore,
      storageSnapshotTiming: snapshots.timing
    };
    return materialStore.status === 'stored' || coldStore.status === 'stored';
  }

  function createDriverFromControls({ preferActiveViewStateCache = false } = {}) {
    if (simulationRuntimeBlocked()) {
      blockedError = new Error(simulationRuntimeAdmission.reason);
      return null;
    }
    const startMs = performance.now();
    try {
      const controlOptions = driverOptionsFromControls();
      const workerOptions = preferActiveViewStateCache
        ? workerViewStateClosureOptions(controlOptions, activeViewState)
        : null;
      const driverOptions = workerOptions || optionsWithCachedClosures(controlOptions);
      const next = createSphPhaseDemo(driverOptions);
      recordPerformanceSpan('main-thread createSphPhaseDemo', startMs, performance.now(), {
        cacheStatus: next.demo.reactionDiscovery?.cache?.cacheStatus || null,
        reactionCount: next.demo.reactions?.length || 0,
        source: driverOptions.__interactiveClosureSource || 'localstorage-cache'
      });
      overlay.__sphInteractiveDriverSource = driverOptions.__interactiveClosureSource || 'localstorage-cache';
      if (!workerOptions) {
        writeLocalCachePersistence(next.demo.materialProperties, next.demo.reactionDiscovery, 'interactive-main-thread-driver');
      } else {
        peerClosureCacheWrite = {
          ...(peerClosureCacheWrite || {}),
          status: peerClosureCacheWrite?.status || 'worker-view-state-cache-reused',
          mainThreadWriteSkipped: true,
          reuseSource: 'peercompute-worker-view-state'
        };
        sphColdStartCacheWrite = {
          ...(sphColdStartCacheWrite || {}),
          status: sphColdStartCacheWrite?.status || 'worker-view-state-cache-reused',
          mainThreadWriteSkipped: true,
          reuseSource: 'peercompute-worker-view-state'
        };
      }
      publishPeerClosureCacheState();
      blockedError = null;
      return next;
    } catch (error) {
      recordPerformanceSpan('main-thread createSphPhaseDemo blocked', startMs, performance.now(), {
        error: error instanceof Error ? error.message : String(error)
      });
      peerClosureCacheConsumed = false;
      blockedError = error;
      return null;
    }
  }
  const initialWorkerRebuildAvailable = typeof runtime?.runSphPhaseRebuild === 'function';
  let initialWorkerRebuildPromise = null;
  if (initialWorkerRebuildAvailable) {
    activeViewStateSource = 'peercompute-worker-pending';
    const generation = workerRebuildGeneration + 1;
    workerRebuildGeneration = generation;
    const submittedAtMs = performance.now();
    const controlOptions = driverOptionsFromControls();
    const taskOptions = workerRebuildTaskOptions(controlOptions);
    activeWorkerRebuildTask = {
      generation,
      status: 'submitted',
      reason: 'initial-load',
      optionsHash: JSON.stringify({
        bodies: controlOptions.initialBodies,
        drop: controlOptions.dropMaterial,
        base: controlOptions.baseMaterial,
        counts: [controlOptions.dropParticleEdge, controlOptions.baseParticleEdge],
        box: controlOptions.scenario?.box?.dimensionsM
      }),
      submittedAtMs
    };
    cpuClosureTask = {
      schema: 'peercompute.ulg.sph-demo-cpu-closure-task.v0',
      active: true,
      label: 'material/reaction/closure rebuild',
      location: 'ulg-runtime worker',
      reason: 'supervised PeerCompute sph.phase.rebuild task',
      updatedAtMs: submittedAtMs
    };
    overlay.__sphCpuClosureTask = cpuClosureTask;
    overlay.__sphPhaseRebuildWorker = {
      schema: SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
      ...activeWorkerRebuildTask
    };
    publishPendingBodyEnvelopePreview({
      reason: 'initial-material-closure-pending',
      generation
    });
    statusEl.textContent = 'submitting initial material state and derived chemistry to ulg-runtime worker...';
    initialWorkerRebuildPromise = Promise.resolve(runtime.runSphPhaseRebuild(taskOptions))
      .then((result) => ({ result, generation, submittedAtMs, reason: 'initial-load' }))
      .catch((error) => ({ error, generation, submittedAtMs, reason: 'initial-load' }));
  } else {
    blockSphSimulationRuntime(
      'the required ULG runtime worker is unavailable; no main-thread simulation will be created',
      { source: 'initial-runtime-worker-admission' }
    );
  }
  const initialSchroederRenderProxyOverlayEnabled = booleanUrlParam(
    initialHash.get('schroederRenderProxy')
      ?? initialQuery.get('schroederRenderProxy')
      ?? initialHash.get('schroederRenderProxyOverlay')
      ?? initialQuery.get('schroederRenderProxyOverlay'),
    false
  );

  function applySchroederRenderProxyOverlayFlag(target) {
    if (target?.scene?.userData) {
      target.scene.userData.sphSchroederRenderProxyOverlayEnabled =
        initialSchroederRenderProxyOverlayEnabled;
    }
    return target;
  }
  let sceneBoxDimsM = driver?.demo.box.dimensionsM ?? boxDimensionsFromControls();
  let scene = createSphPhaseScene(sceneContainer, {
    presentationPlaying: false,
    stageMechanicsTraceEnabled: initialStageMechanicsTraceEnabled,
    boxDimsM: sceneBoxDimsM,
    surfaceRadiusScale: blobScaleOf(),
    preserveDrawingBuffer: preserveDrawingBufferForCapture,
    rendererBackend: initialSphRendererBackend,
    rendererWebGpuPresentation: initialThreeWebGpuRendererPresentationEnabled,
    rendererWebGpuResidentDevice: initialThreeWebGpuRendererResidentDeviceEnabled,
    rendererWebGpuPresentationUnsafe: initialThreeWebGpuRendererPresentationUnsafe,
    rendererWebGpuSurfaceBufferPresentation: initialThreeWebGpuSurfaceBufferPresentationEnabled,
    rendererWebGpuDeviceResult: initialRendererWebGpuDeviceResult,
    residentGpuTimestampProfiling:
      initialResidentGpuTimestampProfilingEnabled,
    sourceLocalRenderField: initialSourceLocalRenderFieldEnabled,
    nativeRenderFieldMaxTotalCells: initialNativeRenderFieldMaxTotalCells,
    nativeMarchingCubesVertexRowsByteBudget: initialNativeMarchingCubesVertexRowsByteBudget,
    residentSurfaceDrawOverlay: residentSurfaceDrawOverlayMode,
    residentSurfaceDrawDiagnosticMode: currentResidentSurfaceDrawDiagnosticMode(),
    backgroundColor: backgroundColorOf(),
    lightingMode: lightingModeOf(),
    nativeSurfacePixelValidation: nativeSurfacePixelValidationEnabled,
    workerOffscreenPresentation: workerOffscreenPresentationEnabled,
    workerParticleOverlay: initialWorkerParticleOverlayEnabled,
    renderOwnershipPolicy: initialPeerComputeRenderOwnershipPolicy,
    materialInterfaceSurfaceTablePolicy: initialMaterialInterfaceSurfaceTablePolicy,
    residentAuthorityHost: currentResidentAuthorityHostForScene(),
    a6PeerRelayUrl: initialPeerRelayUrl,
    a6PeerRoomId: initialPeerRoomId,
    a6PeerIceServers: initialPeerIceServers,
    a6PeerIceTransportPolicy: initialPeerIceTransportPolicy,
    cameraPositionNormalized: initialCameraPositionNormalized,
    cameraTargetNormalized: initialCameraTargetNormalized
  });
  applySchroederRenderProxyOverlayFlag(scene);
  overlay.__sphScene = scene;
  overlay.__sphSceneBackgroundColor = scene.scene?.userData?.sphSceneBackgroundColor || null;
  overlay.__sphSceneLighting = scene.getLightingMode?.() || null;
  applyBackgroundImageFromControl('initial-url-controls', { refresh: false });
  overlay.__sphPeerComputeRenderOwnershipPolicy =
    scene.getPeerComputeRenderOwnershipPolicy?.()
    || scene.scene?.userData?.sphPeerComputeRenderOwnershipPolicy
    || initialPeerComputeRenderOwnershipPolicy;
  overlay.__sphWorkerOffscreenPresentation = scene.getWorkerOffscreenPresentation?.() || null;
  overlay.__sphDriver = driver;
  overlay.__sphOpticalGpuLookup = scene.getOpticalGpuLookup?.() || null;
  overlay.__sphThermalMaterialTable = scene.getSphThermalMaterialTable?.() || null;
  overlay.__sphReactionTable = scene.getSphReactionTable?.() || null;
  overlay.__sphResidentRenderState = scene.getSphResidentRenderState?.() || null;
  overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
  overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
  overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
  overlay.__sphGpuParticleState = scene.getSphGpuParticleState?.() || null;
  overlay.__sphGpuParticleUpload = scene.getSphGpuParticleUpload?.() || null;
  // The authority host can become ready before the first particle upload and
  // attempt to start resident playback. A native surface has no safe visible
  // fallback at that point: hold those early schedules until the initial
  // runtime-admitted presentation has committed.
  let residentStartupPresentationGate = residentSurfaceDrawModeUsesNativeSurfaceConsumer(
    currentResidentSurfaceDrawDiagnosticMode()
  )
    ? {
      schema: 'peercompute.ulg.sph-native-surface-startup-presentation-gate.v0',
      status: 'native-surface-startup-awaiting-initial-particle-presentation',
      active: true,
      generation: null,
      reason: 'resident playback must not supersede the first native surface candidate before presentation admission',
      updatedAtMs: performance.now()
    }
    : null;
  overlay.__sphResidentStartupPresentationGate = residentStartupPresentationGate;
  // A completed resident batch may retain the last runtime-admitted native
  // surface while its exact successor is still validating. If that successor
  // fails the bounded proof, this independent gate prevents both the
  // continuation chain and the playback RAF from immediately superseding it.
  let residentPostStepPresentationGate = null;
  overlay.__sphResidentPostStepPresentationGate = residentPostStepPresentationGate;
  let residentStartupPresentationDeferredManualIntent = null;
  let residentStartupPresentationHandoff = null;

  function deferResidentStartupPresentationManualIntent({
    kind = 'resident-schedule',
    scheduleOptions = null,
    reason = 'manual resident action arrived before the first native presentation proof'
  } = {}) {
    const gateGenerationRaw = residentStartupPresentationGate?.generation;
    const gateGeneration = Number(gateGenerationRaw);
    if (
      !residentStartupPresentationGate?.active
      || gateGenerationRaw == null
      || !Number.isSafeInteger(gateGeneration)
      || gateGeneration !== Number(particleSyncGeneration)
    ) {
      return false;
    }
    const normalizedKind = kind === 'cpu-driver-step' ? 'cpu-driver-step' : 'resident-schedule';
    const normalizedScheduleOptions = normalizedKind === 'resident-schedule'
      ? Object.freeze({ ...(scheduleOptions || {}) })
      : null;
    residentStartupPresentationDeferredManualIntent = Object.freeze({
      schema: 'peercompute.ulg.sph-native-surface-startup-deferred-manual-intent.v0',
      status: 'resident-manual-action-deferred-for-initial-native-presentation',
      kind: normalizedKind,
      generation: gateGeneration,
      scheduleOptions: normalizedScheduleOptions,
      reason,
      updatedAtMs: performance.now()
    });
    overlay.__sphResidentStartupDeferredManualIntent = residentStartupPresentationDeferredManualIntent;
    return true;
  }

  function drainResidentStartupPresentationDeferredManualIntent({
    generation = particleSyncGeneration,
    gateStatus = residentStartupPresentationGate?.status || null
  } = {}) {
    const intent = residentStartupPresentationDeferredManualIntent;
    if (!intent || Number(intent.generation) !== Number(generation)) return false;
    residentStartupPresentationDeferredManualIntent = null;
    overlay.__sphResidentStartupDeferredManualIntent = Object.freeze({
      ...intent,
      status: 'resident-manual-action-deferred-intent-drained-after-native-startup-gate-release',
      startupGateStatus: gateStatus,
      drainedAtMs: performance.now(),
      updatedAtMs: performance.now()
    });
    window.requestAnimationFrame(() => {
      if (
        !overlay.isConnected
        || Number(generation) !== Number(particleSyncGeneration)
        || residentStartupPresentationGate?.active
      ) {
        return;
      }
      if (intent.kind === 'cpu-driver-step') {
        stepDemoForVisualTest(1);
        return;
      }
      scheduleMlsMpmResidentSteps({
        ...(intent.scheduleOptions || {}),
        generation
      });
    });
    return true;
  }

  function settleResidentStartupPresentationGate({
    generation = particleSyncGeneration,
    presentationAdmitted = null,
    presentationVisible = false,
    presentationProof = null,
    presentationProofWait = null,
    refreshError = null
  } = {}) {
    const priorGate = residentStartupPresentationGate;
    const settledGate = resolveSphNativeSurfaceStartupPresentationGateSettlement({
      gate: residentStartupPresentationGate,
      generation,
      currentGeneration: particleSyncGeneration,
      presentationAdmitted,
      presentationVisible,
      presentationProof,
      presentationProofWait,
      refreshError,
      updatedAtMs: performance.now()
    });
    if (settledGate === residentStartupPresentationGate) return false;
    residentStartupPresentationGate = settledGate;
    overlay.__sphResidentStartupPresentationGate = settledGate;
    drainResidentStartupPresentationDeferredManualIntent({
      generation,
      gateStatus: settledGate?.status || null
    });
    if (
      (residentAutoStartEnabled || studioManaged)
      && priorGate?.active === true
      && settledGate?.active !== true
    ) {
      window.requestAnimationFrame(() => {
        if (!overlay.isConnected || generation !== particleSyncGeneration) return;
        startConfiguredResidentAutoplay();
      });
    }
    return true;
  }

  function clearResidentStartupPresentationDeferredManualIntent(reason) {
    if (!residentStartupPresentationDeferredManualIntent) return false;
    const staleIntent = residentStartupPresentationDeferredManualIntent;
    residentStartupPresentationDeferredManualIntent = null;
    overlay.__sphResidentStartupDeferredManualIntent = Object.freeze({
      ...staleIntent,
      status: 'resident-manual-action-deferred-intent-cleared',
      clearedReason: reason,
      clearedAtMs: performance.now(),
      updatedAtMs: performance.now()
    });
    return true;
  }

  startPeerComputeResidentAuthorityHost();
  overlay.__mlsMpmGpuParticleState = scene.getMlsMpmGpuParticleState?.() || null;
  overlay.__mlsMpmGpuParticleUpload = scene.getMlsMpmGpuParticleUpload?.() || null;
  overlay.__mlsMpmMechanicsPrediction = scene.getMlsMpmMechanicsPrediction?.() || null;
  overlay.__mlsMpmP2gGridProjection = scene.getMlsMpmP2gGridProjection?.() || null;
  overlay.__mlsMpmGridUpdate = scene.getMlsMpmGridUpdate?.() || null;
  overlay.__mlsMpmG2pReconstruction = scene.getMlsMpmG2pReconstruction?.() || null;
  overlay.__mlsMpmResidentStep = scene.getMlsMpmResidentStep?.() || null;
  overlay.__mlsMpmResidentSteps = scene.getMlsMpmResidentSteps?.() || null;
  overlay.__mlsMpmResidentRequestedReadbackMode = scene.getMlsMpmResidentRequestedReadbackMode?.() || SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
  overlay.__sphRemoteResidentTaskGraphRefresh = remoteResidentTaskGraphRefreshTelemetry(
    enableRemoteResidentTaskGraphRefresh ? 'configured-waiting-for-resident-schedule' : 'disabled',
    { enabled: Boolean(enableRemoteResidentTaskGraphRefresh) }
  );
  overlay.__sphStandaloneMechanicsPredictionEnabled = STANDALONE_MECHANICS_PREDICTION_DEFAULT;
  let rebuildTimer = null;
  let pendingOpticalLookupSignature = null;
  let pendingSphGpuParticleUploadSignature = null;
  let pendingMlsMpmGpuParticleUploadSignature = null;
  let pendingMlsMpmMechanicsPredictionSignature = null;
  let pendingMlsMpmP2gGridProjectionSignature = null;
  let pendingMlsMpmGridUpdateSignature = null;
  let pendingMlsMpmG2pReconstructionSignature = null;
  let pendingMlsMpmResidentStepsSignature = null;
  let waitingForFirstWorkerVisualFrame = false;
  let pendingInitialResidentVisualRefreshSignature = null;
  let pendingInitialResidentVisualRefreshPromise = null;
  let pendingMlsMpmResidentStepsToken = 0;
  let pendingResidentInterfaceRefreshPromise = null;
  let residentInterfaceRefreshToken = 0;
  let pendingMountedMechanicsStageWorkerLanePromise = null;
  let mountedMechanicsStageWorkerRunner = null;
  let mountedMechanicsStageWorkerRunnerHost = null;
  let mountedMechanicsStageWorkerLaneSequence = 0;
  let particleSyncGeneration = 0;
  let residentNativeSurfaceCameraPresentationRecovery = null;
  let residentNativeSurfaceCameraPresentationRecoveryEpoch = 0;
  overlay.__sphNativeSurfaceCameraPresentationRecovery =
    residentNativeSurfaceCameraPresentationRecovery;
  let residentNativeSurfaceCameraPresentationRecoveryContext = null;
  let workerLaneNativeSurfacePresentationMirror = null;
  const releaseWorkerLaneNativeSurfacePresentationMirror = (
    source = workerLaneNativeSurfacePresentationMirror
  ) => {
    if (!source) return Promise.resolve(false);
    if (workerLaneNativeSurfacePresentationMirror === source) {
      workerLaneNativeSurfacePresentationMirror = null;
    }
    return Promise.resolve(source.releaseAfterQueue?.()).catch(() => false);
  };
  const adoptWorkerLaneNativeSurfacePresentationMirror = (source) => {
    const previous = workerLaneNativeSurfacePresentationMirror;
    workerLaneNativeSurfacePresentationMirror = source || null;
    if (previous && previous !== source) {
      void Promise.resolve(previous.releaseAfterQueue?.()).catch(() => false);
    }
    return workerLaneNativeSurfacePresentationMirror;
  };
  // A completed candidate can publish after the bounded post-step handoff
  // wait. Keep this recovery single-flight and generation-guarded: it may
  // only re-prove a scheduler-current exact receipt, never revive a reset or
  // a superseded gate.
  let residentNativeSurfaceLatePresentationRecovery = null;
  let residentNativeSurfaceLatePresentationRecoveryEpoch = 0;
  overlay.__sphNativeSurfaceLatePresentationRecovery =
    residentNativeSurfaceLatePresentationRecovery;
  let resetRebuildPending = false;
  let residentRenderReadbackSequence = 0;
  let residentRenderReadbackCount = 0;
  let residentRenderReadbackSkippedCount = 0;
  let residentAccumulatedSubvisibleMotionM = 0;
  let residentSubvisibleMotionBurstCount = 0;
  let residentStageOrderTrace = appendResidentStageOrderTrace(null, {
    status: 'resident-stage-order-trace-initialized',
    generation: particleSyncGeneration,
    updatedAtMs: performance.now()
  });
  let residentPerf = {
    schema: 'peercompute.ulg.sph-demo-resident-perf.v0',
    residentSubmissions: 0,
    residentStepsPerSchedule: RESIDENT_STEPS_PER_SCHEDULE_FALLBACK,
    renderReadbackCadence: RESIDENT_RENDER_READBACK_CADENCE,
    effectiveRenderReadbackCadence: RESIDENT_RENDER_READBACK_CADENCE,
    playbackVisualRefreshForced: false,
    renderReadbacks: 0,
    skippedRenderReadbacks: 0,
    residentInterfaceRefreshes: 0,
    skippedResidentInterfaceRefreshes: 0,
    deferredResidentInterfaceRefreshes: 0,
    residentInterfaceRefreshMode: initialPeerComputeRenderOwnershipPolicy?.residentInterfaceRefreshMode ?? null,
    residentInterfaceRefreshWarmupFrames:
      initialPeerComputeRenderOwnershipPolicy?.residentInterfaceRefreshWarmupFrames ?? 0,
    residentInterfaceRefreshPending: false,
    accumulatedSubvisibleMotionM: 0,
    subvisibleMotionBurstCount: 0,
    staleResidentSubmissions: 0,
    lastResidentMs: null,
    residentCompletionThroughputFps: null,
    residentCompletionThroughputEwmaFps: null,
    lastResidentCompletionAtMs: null,
    lastResidentCompletionStepCount: 0,
    lastResidentCompletionElapsedMs: null,
    lastResidentCycleMs: null,
    lastResidentPostComputeMs: null,
    lastResidentMaterialInterfaceRefreshMs: null,
    lastResidentPressureInterfaceRefreshMs: null,
    lastResidentInterfaceRefreshMs: null,
    lastRenderReadbackMs: null,
    lastResidentStageTiming: null,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
  overlay.__sphResidentPerf = residentPerf;
  overlay.__sphResidentStageOrderTrace = residentStageOrderTrace;
  if (scene?.scene?.userData) scene.scene.userData.sphResidentStageOrderTrace = residentStageOrderTrace;
  publishPeerClosureCacheState();
  overlay.__sphPerformanceTrace = sphPerformanceTrace;
  overlay.__sphCpuClosureTask = cpuClosureTask;
  overlay.__sphFrameCounters = frameCounters;
  overlay.__sphUpdateResidentGasPressureSummary = updateResidentGasPressureSummary;

  function publishPeerComputeResidentAuthorityHostStatus(status, extra = {}) {
    overlay.__sphPeerComputeResidentAuthorityHost = {
      ...summarizePeerComputeResidentAuthorityHost(peerComputeResidentAuthorityHost),
      status,
      updatedAtMs: performance.now(),
      ...extra
    };
  }

  function startPeerComputeResidentAuthorityHost() {
    if (!enablePeerComputeResidentHost) {
      blockSphSimulationRuntime('the required PeerCompute resident authority host was disabled', {
        source: 'mount-option'
      });
      publishPeerComputeResidentAuthorityHostStatus('blocked', {
        error: simulationRuntimeAdmission.reason
      });
      return Promise.resolve(null);
    }
    if (peerComputeResidentAuthorityHost || peerComputeResidentAuthorityHostPromise) {
      if (peerComputeResidentAuthorityHost) {
        if (!admitSphSimulationRuntime(peerComputeResidentAuthorityHost.workerCapability)) {
          publishPeerComputeResidentAuthorityHostStatus('blocked', {
            error: simulationRuntimeAdmission.reason
          });
          return Promise.resolve(null);
        }
        scene?.setResidentAuthorityHost?.(peerComputeResidentAuthorityHost);
        publishPeerComputeResidentAuthorityHostStatus('ready');
      }
      return peerComputeResidentAuthorityHostPromise;
    }
    publishPeerComputeResidentAuthorityHostStatus('initializing');
    peerComputeResidentAuthorityHostPromise = ensurePeerComputeResidentAuthorityHost({
      peercomputeModule,
      peercomputeModuleUrl,
      computeTaskModulePath: residentComputeTaskModulePath,
      mechanicsResidentStageWorkerModuleUrl: residentMechanicsStageWorkerModuleUrl,
      renderOwnershipPolicy: initialPeerComputeRenderOwnershipPolicy,
      enableWorkers: initialResidentWorkersEnabled,
      requireWorkers: true,
      workerBootstrapTimeoutMs: 20000,
      enableWebGPU: true,
      fallbackToDirectManagers: false
    })
      .then((host) => {
        if (!admitSphSimulationRuntime(host?.workerCapability)) {
          publishPeerComputeResidentAuthorityHostStatus('blocked', {
            error: simulationRuntimeAdmission.reason
          });
          return null;
        }
        peerComputeResidentAuthorityHost = host;
        globalThis.__ulgResidentAuthorityHost = host;
        scene?.setResidentAuthorityHost?.(host);
        overlay.__sphPeerComputeRenderOwnershipPolicy =
          scene?.getPeerComputeRenderOwnershipPolicy?.()
          || host?.renderOwnershipPolicy
          || initialPeerComputeRenderOwnershipPolicy;
        publishPeerComputeResidentAuthorityHostStatus('ready');
        if (overlay.isConnected && (residentAutoStartEnabled || studioManaged)) {
          startConfiguredResidentAutoplay();
        }
        return host;
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        blockSphSimulationRuntime(message, {
          source: 'resident-authority-host-bootstrap',
          errorCode: error?.code || null
        });
        publishPeerComputeResidentAuthorityHostStatus('blocked', { error: message });
        return null;
      })
      .finally(() => {
        peerComputeResidentAuthorityHostPromise = null;
      });
    return peerComputeResidentAuthorityHostPromise;
  }

  function resolveResidentComputeManager() {
    const candidates = [
      ['residentAuthorityHost.computeManager', residentAuthorityHost?.computeManager],
      ['runtime.residentAuthorityHost.computeManager', runtime?.residentAuthorityHost?.computeManager],
      ['mount-option', residentComputeManager],
      ['runtime.residentComputeManager', runtime?.residentComputeManager],
      ['runtime.computeManager', runtime?.computeManager],
      ['runtime.nodeKernel.computeManager', runtime?.nodeKernel?.computeManager],
      ['runtime.nodeKernel.getComputeManager', runtime?.nodeKernel?.getComputeManager?.()],
      ['global.__ulgResidentComputeManager', globalThis.__ulgResidentComputeManager],
      ['peercompute-resident-authority-host', peerComputeResidentAuthorityHost?.computeManager],
      ['global.__ulgResidentAuthorityHost.computeManager', globalThis.__ulgResidentAuthorityHost?.computeManager]
    ];
    for (const [source, value] of candidates) {
      let candidate = value;
      if (typeof candidate === 'function') {
        try {
          candidate = candidate({ overlay, scene, runtime });
        } catch (error) {
          overlay.__sphResidentComputeManager = {
            schema: 'peercompute.ulg.sph-demo-resident-compute-manager.v0',
            status: 'resolver-error',
            source,
            error: error instanceof Error ? error.message : String(error),
            updatedAtMs: performance.now()
          };
          continue;
        }
      }
      if (candidate && typeof candidate.submitTask === 'function') {
        overlay.__sphResidentComputeManager = {
          schema: 'peercompute.ulg.sph-demo-resident-compute-manager.v0',
          status: 'available',
          source,
          submitTask: true,
          updatedAtMs: performance.now()
        };
        return candidate;
      }
    }
    overlay.__sphResidentComputeManager = {
      schema: 'peercompute.ulg.sph-demo-resident-compute-manager.v0',
      status: 'not-configured',
      source: null,
      submitTask: false,
      updatedAtMs: performance.now()
    };
    return null;
  }

  function resolveResidentStateManager({ allowPeerComputeAuthorityHost = true } = {}) {
    const candidates = [
      ['residentAuthorityHost.stateManager', residentAuthorityHost?.stateManager],
      ['runtime.residentAuthorityHost.stateManager', runtime?.residentAuthorityHost?.stateManager],
      ['mount-option', residentStateManager],
      ['runtime.residentStateManager', runtime?.residentStateManager],
      ['runtime.stateManager', runtime?.stateManager],
      ['runtime.nodeKernel.stateManager', runtime?.nodeKernel?.stateManager],
      ['runtime.nodeKernel.getStateManager', runtime?.nodeKernel?.getStateManager?.()],
      ['global.__ulgResidentStateManager', globalThis.__ulgResidentStateManager],
      ...(allowPeerComputeAuthorityHost
        ? [
          ['peercompute-resident-authority-host', peerComputeResidentAuthorityHost?.stateManager],
          ['global.__ulgResidentAuthorityHost.stateManager', globalThis.__ulgResidentAuthorityHost?.stateManager]
        ]
        : [])
    ];
    for (const [source, value] of candidates) {
      let candidate = value;
      if (typeof candidate === 'function') {
        try {
          candidate = candidate({ overlay, scene, runtime });
        } catch (error) {
          overlay.__sphResidentStateManager = {
            schema: 'peercompute.ulg.sph-demo-resident-state-manager.v0',
            status: 'resolver-error',
            source,
            error: error instanceof Error ? error.message : String(error),
            updatedAtMs: performance.now()
          };
          continue;
        }
      }
      const canReadWarm = typeof candidate?.getWarmDeltas === 'function'
        || typeof candidate?.readWarm === 'function'
        || typeof candidate?.getDataState === 'function';
      if (candidate && canReadWarm) {
        overlay.__sphResidentStateManager = {
          schema: 'peercompute.ulg.sph-demo-resident-state-manager.v0',
          status: 'available',
          source,
          getWarmDeltas: typeof candidate.getWarmDeltas === 'function',
          readWarm: typeof candidate.readWarm === 'function',
          getDataState: typeof candidate.getDataState === 'function',
          updatedAtMs: performance.now()
        };
        return candidate;
      }
    }
    overlay.__sphResidentStateManager = {
      schema: 'peercompute.ulg.sph-demo-resident-state-manager.v0',
      status: 'not-configured',
      source: null,
      getWarmDeltas: false,
      readWarm: false,
      getDataState: false,
      updatedAtMs: performance.now()
    };
    return null;
  }

  function recordPhysicsFrame(count = 1) {
    frameCounters.physicsFrames += Math.max(1, count);
    overlay.__sphFrameCounters = frameCounters;
  }

  function recordResidentFrame(count = 1) {
    frameCounters.residentFrames += Math.max(1, count);
    overlay.__sphFrameCounters = frameCounters;
  }

  function recordResidentCompletion(count = 1, elapsedMs = null) {
    const completedStepCount = Math.max(1, Math.round(Number(count) || 1));
    const normalizedElapsedMs = Number(elapsedMs);
    const completionThroughputFps =
      Number.isFinite(normalizedElapsedMs) && normalizedElapsedMs > 0
        ? completedStepCount * 1000 / normalizedElapsedMs
        : null;
    const previousEwma = frameCounters.residentCompletionThroughputEwmaFps;
    const completionThroughputEwmaFps = Number.isFinite(completionThroughputFps)
      ? (
        Number.isFinite(previousEwma)
          ? previousEwma + 0.25 * (completionThroughputFps - previousEwma)
          : completionThroughputFps
      )
      : previousEwma;
    const completedAtMs = performance.now();
    Object.assign(frameCounters, {
      residentCompletionThroughputFps: completionThroughputFps,
      residentCompletionThroughputEwmaFps: completionThroughputEwmaFps,
      lastResidentCompletionAtMs: completedAtMs,
      lastResidentCompletionStepCount: completedStepCount,
      lastResidentCompletionElapsedMs:
        Number.isFinite(normalizedElapsedMs) ? normalizedElapsedMs : null
    });
    overlay.__sphFrameCounters = frameCounters;
    updateResidentPerf({
      residentCompletionThroughputFps: completionThroughputFps,
      residentCompletionThroughputEwmaFps: completionThroughputEwmaFps,
      lastResidentCompletionAtMs: completedAtMs,
      lastResidentCompletionStepCount: completedStepCount,
      lastResidentCompletionElapsedMs:
        Number.isFinite(normalizedElapsedMs) ? normalizedElapsedMs : null
    });
  }

  function residentCompletionRateStatusText() {
    const throughput = frameCounters.residentCompletionThroughputFps;
    const ewma = frameCounters.residentCompletionThroughputEwmaFps;
    const completedAtMs = frameCounters.lastResidentCompletionAtMs;
    const completionAgeS = Number.isFinite(completedAtMs)
      ? Math.max(0, (performance.now() - completedAtMs) / 1000)
      : null;
    return [
      `completion=${Number.isFinite(throughput) ? fmt(throughput, 1) : 'pending'} steps/s`,
      `ewma=${Number.isFinite(ewma) ? fmt(ewma, 1) : 'pending'} steps/s`,
      `last=${Number.isFinite(completionAgeS) ? `${fmt(completionAgeS, 1)}s ago` : 'pending'}`
    ].join(' ');
  }

  function sampleFrameCounters() {
    const now = performance.now();
    // This existing foreground loop delivers a completed worker receipt; its
    // RAF tick is not presentation evidence and never retires an enqueue-only
    // or superseded preview. There is no physics wait or new GPU submission.
    if (overlay.__sphPendingPresentation?.active) {
      const presentation = scene.getWorkerOffscreenPresentation?.() || null;
      if (
        presentation?.displayOwnerContentReady === true
        && residentWorkerLaneIsosurfacePendingPreviewRetirementReady({
          execution: scene.getMlsMpmResidentSteps?.()
            || overlay.__mlsMpmResidentSteps || null,
          presentation,
          observation: readVisiblePresentationObservation(now),
          pendingPresentation: overlay.__sphPendingPresentation,
          currentParticleGeneration: particleSyncGeneration,
          currentRebuildGeneration: workerRebuildGeneration,
          resetRebuildPending
        })
      ) {
        completePendingBodyEnvelopePreview({
          generation: particleSyncGeneration,
          reason: 'worker-committed-isosurface-display-ready'
        });
        renderStatus();
        updateWarningBanner();
      }
    }
    const sampled = sampleSphDashboardFrameCounters({
      frameCounters,
      presentationTracker: presentationCadenceTracker,
      observation: readVisiblePresentationObservation(now),
      simulationTimeS: currentSimulationTimeS(),
      scopeIdentity: `${particleSyncGeneration}:${workerRebuildGeneration}`
    });
    if (sampled) {
      overlay.__sphFrameCounters = frameCounters;
      renderStatus();
      updateWarningBanner();
    }
  }

  function currentSimulationTimeS() {
    return finiteNumberOrNull(
      scene.getMlsMpmResidentStep?.()?.particlePingPong?.nextTime
        ?? overlay.__mlsMpmResidentStep?.particlePingPong?.nextTime
        ?? scene.getMlsMpmResidentSteps?.()?.nextSphParticleState?.time
        ?? overlay.__mlsMpmResidentSteps?.nextSphParticleState?.time
        // W4b: the worker-owned resident lane retains its post-step state
        // worker-side (no page-device nextSphParticleState exists); the
        // truthful adopted clock is baseTime + completedStepCount * dt from
        // the terminal schedule envelope.
        ?? scene.getMlsMpmResidentSteps?.()?.workerLaneSimTime?.timeS
        ?? overlay.__mlsMpmResidentSteps?.workerLaneSimTime?.timeS
        ?? driver?.demo?.state?.time
        ?? activeViewState?.time
    );
  }

  function setCpuClosureTask(task) {
    cpuClosureTask = task ? {
      schema: 'peercompute.ulg.sph-demo-cpu-closure-task.v0',
      active: true,
      ...task,
      updatedAtMs: performance.now()
    } : null;
    overlay.__sphCpuClosureTask = cpuClosureTask;
    updateWarningBanner();
  }

  function updateResidentPerf(patch = {}) {
    residentPerf = {
      ...residentPerf,
      ...patch,
      updatedAtMs: performance.now()
    };
    overlay.__sphResidentPerf = residentPerf;
    return residentPerf;
  }

  function publishResidentStageOrderTrace(event = {}) {
    residentStageOrderTrace = appendResidentStageOrderTrace(residentStageOrderTrace, {
      generation: particleSyncGeneration,
      resetStatus: overlay.__sphResetStatus?.status || null,
      pendingStatus: overlay.__mlsMpmResidentStepsPending?.status || null,
      updatedAtMs: performance.now(),
      ...event
    });
    overlay.__sphResidentStageOrderTrace = residentStageOrderTrace;
    if (scene?.scene?.userData) scene.scene.userData.sphResidentStageOrderTrace = residentStageOrderTrace;
    return residentStageOrderTrace;
  }
  overlay.__sphAppendResidentStageOrderTrace = publishResidentStageOrderTrace;

  function resetResidentPerf(reason) {
    resetSphDashboardFrameCounters({
      frameCounters,
      presentationTracker: presentationCadenceTracker,
      nowMs: performance.now(),
      reason
    });
    residentRenderReadbackSequence = 0;
    residentRenderReadbackCount = 0;
    residentRenderReadbackSkippedCount = 0;
    residentAccumulatedSubvisibleMotionM = 0;
    residentSubvisibleMotionBurstCount = 0;
    updateResidentPerf({
      resetReason: reason,
      residentSubmissions: 0,
      residentStepsPerSchedule: currentResidentStepsPerSchedule(),
      renderReadbacks: 0,
      skippedRenderReadbacks: 0,
      residentInterfaceRefreshes: 0,
      skippedResidentInterfaceRefreshes: 0,
      residentInterfaceRefreshMode: currentResidentInterfaceRefreshMode(),
      residentInterfaceRefreshPending: false,
      accumulatedSubvisibleMotionM: 0,
      subvisibleMotionBurstCount: 0,
      staleResidentSubmissions: 0,
      effectiveRenderReadbackCadence: RESIDENT_RENDER_READBACK_CADENCE,
      playbackVisualRefreshForced: false,
      lastResidentMs: null,
      residentCompletionThroughputFps: null,
      residentCompletionThroughputEwmaFps: null,
      lastResidentCompletionAtMs: null,
      lastResidentCompletionStepCount: 0,
      lastResidentCompletionElapsedMs: null,
      lastResidentCycleMs: null,
      lastResidentPostComputeMs: null,
      lastResidentMaterialInterfaceRefreshMs: null,
      lastResidentPressureInterfaceRefreshMs: null,
      lastResidentInterfaceRefreshMs: null,
      lastRenderReadbackMs: null,
      lastResidentStageTiming: null,
      lastRenderReadbackSkipped: false
    });
    Object.assign(frameCounters, {
      residentCompletionThroughputFps: null,
      residentCompletionThroughputEwmaFps: null,
      lastResidentCompletionAtMs: null,
      lastResidentCompletionStepCount: 0,
      lastResidentCompletionElapsedMs: null
    });
    overlay.__sphFrameCounters = frameCounters;
  }

  function statusIndicatesCpuFallback(status) {
    return typeof status === 'string' && (
      status.includes('cpu-reference')
      || status.includes('fallback')
      || status.includes('blocked-webgpu')
      || status.includes('webgpu-unavailable')
    );
  }

  function currentResidentReadbackTelemetryPending() {
    const pending = overlay.__mlsMpmResidentStepsPending;
    return Boolean(
      pending
      && Number(pending.generation) === Number(particleSyncGeneration)
      && Number(pending.scheduleToken) === Number(pendingMlsMpmResidentStepsToken)
    );
  }

  function currentResidentReadbackTelemetrySources({
    residentSteps = null,
    residentStep = null
  } = {}) {
    const sources = [];
    if (residentSteps != null) sources.push(residentSteps);
    const workerLanePageMirrorsSealed = Boolean(
      residentWorkerLaneContinuationReady(residentSteps)
      && typeof residentSteps?.workerLaneSealedAbsentFields?.finalStep
        === 'string'
      && residentSteps.workerLaneSealedAbsentFields.finalStep.length > 0
    );
    if (
      residentSteps
      && typeof residentSteps === 'object'
      && !Array.isArray(residentSteps)
      && Object.prototype.hasOwnProperty.call(residentSteps, 'finalStep')
    ) {
      const finalStep = residentSteps.finalStep;
      // Worker-owned schedules intentionally seal the page-device finalStep
      // mirror absent. Their exact terminal lane receipt is the continuation
      // authority, so a deliberate null mirror is not a missing telemetry
      // participant. Direct/page-device schedules remain fail-closed.
      if (
        finalStep != null
        || !workerLanePageMirrorsSealed
      ) {
        sources.push(finalStep);
      }
    }
    if (residentStep != null && !workerLanePageMirrorsSealed) {
      sources.push(residentStep);
    }
    return sources;
  }

  function currentResidentExecutionEvidenceAvailable({
    residentSteps = null,
    residentStep = null
  } = {}) {
    return Boolean(
      residentSteps?.finalStep
      || Number(residentSteps?.completedStepCount) > 0
      || residentStep?.schema
    );
  }

  function currentResidentReadbackTelemetryEvidence({
    residentSteps = null,
    residentStep = null
  } = {}) {
    if (currentResidentReadbackTelemetryPending()) {
      return {
        readbackTelemetryComplete: null,
        normalHotLoopReadbackFree: null,
        productionHotLoopHostDependencyFree: null
      };
    }
    return compositePageVisibleGpuReadbackTelemetryEvidence(
      currentResidentReadbackTelemetrySources({ residentSteps, residentStep })
    );
  }

  function currentWarningMessages() {
    const messages = [];
    if (simulationRuntimeBlocked()) {
      messages.push(`Simulation blocked: ${simulationRuntimeAdmission.reason}`);
      return messages;
    }
    const residentAutoSchedule = overlay.__mlsMpmResidentAutoSchedule;
    // Retained execution/motion evidence does not mean the current schedule
    // is still stepping. A retry or reset retires this stop by token/generation.
    const terminalExecutionStopped = Boolean(
      residentAutoSchedule?.schema === 'peercompute.ulg.sph-demo-resident-auto-schedule.v0'
      && residentAutoSchedule.status === 'resident-auto-schedule-stopped-terminal-error'
      && Number.isSafeInteger(particleSyncGeneration)
      && particleSyncGeneration >= 0
      && residentAutoSchedule.generation === particleSyncGeneration
      && Number.isSafeInteger(pendingMlsMpmResidentStepsToken)
      && pendingMlsMpmResidentStepsToken > 0
      && residentAutoSchedule.scheduleToken === pendingMlsMpmResidentStepsToken
      && typeof overlay.__mlsMpmResidentStepsError === 'string'
      && overlay.__mlsMpmResidentStepsError.trim().length > 0
    );
    if (terminalExecutionStopped) {
      messages.push('Resident physics stopped after a terminal execution error.');
    }
    if (pendingControlEdit) {
      messages.push('Control changes staged — press Apply, Play, Step, or Reset to apply.');
    }
    if (!navigator?.gpu) {
      messages.push('WebGPU unavailable: simulation admission is blocked.');
    }
    if (overlay.__sphPendingPresentation?.active === true) {
      messages.push('Physics pending: showing control-body envelopes, not simulation output.');
    }
    if (
      cpuClosureTask?.active
      && (
        frameCounters.renderFps === 0
        || frameCounters.renderFps < 30
        || frameCounters.physicsFps < 30
      )
    ) {
      messages.push('deriving material or reaction properties');
    }
    if (cpuClosureTask?.active) {
      messages.push(`CPU closure task: ${cpuClosureTask.label || 'derived closure work'} (${cpuClosureTask.location || 'main thread'}).`);
    }
    if (cpuClosureTask?.active && cacheMissDerivationPending()) {
      messages.push('prepopulating cache with first principles derivations');
    }
    const lookup = scene.getOpticalGpuLookup?.();
    const thermalUpload = scene.getSphThermalResponseGraphUpload?.();
    const residentSteps = scene.getMlsMpmResidentSteps?.() || overlay.__mlsMpmResidentSteps || null;
    const residentStep = scene.getMlsMpmResidentStep?.() || overlay.__mlsMpmResidentStep || null;
    const p2gProjection = scene.getMlsMpmP2gGridProjection?.() || overlay.__mlsMpmP2gGridProjection || null;
    const gridUpdate = scene.getMlsMpmGridUpdate?.() || overlay.__mlsMpmGridUpdate || null;
    const renderState = scene.getSphResidentRenderState?.() || overlay.__sphResidentRenderState || null;
    const surfaceDraw = scene.getSphResidentSurfaceDraw?.()
      || overlay.__sphResidentSurfaceDraw
      || null;
    const workerLaneNativeSurfacePresentation =
      overlay.__sphWorkerLaneNativeSurfacePresentation || null;
    const workerLaneNativeSurfacePresentationCurrent =
      residentWorkerLaneNativeSurfacePresentationReady({
        execution: residentSteps,
        presentation: workerLaneNativeSurfacePresentation,
        renderState,
        surfaceDraw
      });
    const renderCadence = renderState?.renderReadbackCadence || overlay.__sphResidentRenderReadbackCadence || null;
    const particleBridgeLiveReadback = Boolean(
      renderCadence?.particleRenderModeRefresh === true
      && renderCadence?.skipped !== true
      && Number(renderCadence?.renderReadbackCount) > 0
    );
    const gridSpacingM = gridUpdate?.gridSpacingM || p2gProjection?.gridSpacingM || residentStep?.gridUpdate?.gridSpacingM || null;
    const motion = residentMotionDiagnostic({ residentStep, residentSteps, gridSpacingM });
    overlay.__sphResidentMotionDiagnostic = motion;
    const fallbackStatuses = [
      lookup?.execution?.backend,
      lookup?.execution?.webgpuStatus?.status,
      thermalUpload?.status,
      residentSteps?.backend,
      residentStep?.backend,
      renderState?.backend
    ].filter(Boolean);
    if (fallbackStatuses.some(statusIndicatesCpuFallback)) {
      messages.push('WebGPU fallback detected: at least one closure/runtime/render stage is CPU-backed.');
    }
    const readbackTelemetryEvidence =
      currentResidentReadbackTelemetryEvidence({
        residentSteps,
        residentStep
      });
    const {
      readbackTelemetryComplete,
      normalHotLoopReadbackFree,
      productionHotLoopHostDependencyFree
    } = readbackTelemetryEvidence;
    const gpuResidencyWarning = residentGpuResidencyWarningMessage({
      pending: currentResidentReadbackTelemetryPending(),
      completedExecutionAvailable: currentResidentExecutionEvidenceAvailable({
        residentSteps,
        residentStep
      }),
      telemetrySources: currentResidentReadbackTelemetrySources({
        residentSteps,
        residentStep
      }),
      readbackTelemetryComplete,
      normalHotLoopReadbackFree,
      productionHotLoopHostDependencyFree
    });
    if (gpuResidencyWarning) messages.push(gpuResidencyWarning);
    if (renderState?.renderFieldReadback) {
      messages.push('Render field readback is active: MarchingCubes still consumes CPU arrays.');
    }
    if (!terminalExecutionStopped && overlay.__mlsMpmResidentStepsStale?.status) {
      messages.push('Discarded stale resident physics; rescheduling current particle state.');
    }
    if (!terminalExecutionStopped && overlay.__mlsMpmResidentStepsSlow?.status) {
      messages.push('Resident physics is still deriving a GPU-resident step; waiting for the current batch.');
    }
    // Compact displacement summaries are optional on the worker-owned route.
    // Use the dashboard's exact visible-frame admission, not queue submission
    // or a retained execution result, to recognize either worker geometry.
    const visiblePresentation = readVisiblePresentationObservation(nowMs());
    const workerPresentationAdmitted = visiblePresentation.owner === 'worker'
      && visiblePresentation.admitted === true;
    if (
      !terminalExecutionStopped
      && (motion.status === 'motion-unknown-no-compact-summary' || motion.status === 'motion-unknown')
      && !particleBridgeLiveReadback
      && !workerLaneNativeSurfacePresentationCurrent
      && !workerPresentationAdmitted
    ) {
      messages.push(playing
        ? 'Resident physics is stepping, but compact motion proof is unavailable.'
        : 'Compact motion summary is unavailable.');
    } else if (!terminalExecutionStopped && motion.status === 'motion-below-visible-threshold') {
      messages.push(playing
        ? 'Resident physics is stepping, but displacement is below the visible threshold.'
        : 'Compact displacement is below the visible threshold.');
    }
    return [...new Set(messages)];
  }

  function updateWarningBanner() {
    const simTimeS = currentSimulationTimeS();
    const simText = Number.isFinite(simTimeS) ? ` | sim t ${fmt(simTimeS, 3)}s` : '';
    fpsEl.textContent = `${sphDashboardCadenceText(frameCounters)}${simText}`;
    const warnings = currentWarningMessages();
    const warningNodes = warnings.map((message) => {
      const chip = document.createElement('span');
      chip.className = 'sph-warning-chip';
      chip.textContent = message;
      return chip;
    });
    warningBarEl.replaceChildren(fpsEl, ...warningNodes);
    overlay.__sphWarnings = warnings;
  }

  function residentRenderReadbackDecision({
    continueFromResidentState = false,
    forceDue = false,
    forceReason = 'forced-visual-refresh',
    suppressDue = false,
    suppressReason = 'render-readback-suppressed'
  } = {}) {
    residentRenderReadbackSequence += 1;
    const hasRenderedState = Boolean(scene.getSphResidentRenderState?.()?.schema);
    const cadenceDue = !continueFromResidentState
      || !hasRenderedState
      || ((residentRenderReadbackSequence - 1) % RESIDENT_RENDER_READBACK_CADENCE === 0);
    const due = Boolean(forceDue) || cadenceDue;
    const suppressed = Boolean(suppressDue && !due);
    return {
      schema: 'peercompute.ulg.sph-demo-render-readback-cadence.v0',
      cadence: RESIDENT_RENDER_READBACK_CADENCE,
      effectiveCadence: forceDue ? 1 : RESIDENT_RENDER_READBACK_CADENCE,
      sequence: residentRenderReadbackSequence,
      due,
      skipped: !due,
      forced: Boolean(forceDue),
      suppressed,
      suppressionCandidate: Boolean(suppressDue),
      suppressionPolicy: 'subvisible-motion-cannot-suppress-cadence-refresh',
      skippedCount: residentRenderReadbackSkippedCount,
      renderReadbackCount: residentRenderReadbackCount,
      reason: forceDue ? forceReason : (cadenceDue ? 'cadence-due' : (suppressed ? suppressReason : 'cadence-skip')),
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }

  function annotateResidentRenderStateCadence(state, cadence) {
    overlay.__sphResidentRenderReadbackCadence = cadence;
    if (state && typeof state === 'object') {
      state.renderReadbackCadence = { ...cadence };
      scene.scene.userData.sphResidentRenderState = state;
    }
    return state;
  }

  function disabledStandaloneMechanicsPrediction(sphGpuParticleState, mlsMpmGpuParticleState) {
    return {
      schema: 'peercompute.ulg.mls-mpm-gpu-mechanics-execution.v0',
      predictionSchema: 'peercompute.ulg.mls-mpm-gpu-mechanics-prediction.v0',
      backend: 'disabled',
      status: 'standalone-mechanics-prediction-disabled',
      reason: 'default demo hot loop uses the resident MLS-MPM chain instead',
      defaultEnabled: STANDALONE_MECHANICS_PREDICTION_DEFAULT,
      particleCount: sphGpuParticleState?.particleCount ?? mlsMpmGpuParticleState?.particleCount ?? 0,
      stateStrideFloats: sphGpuParticleState?.stateStrideFloats ?? 8,
      mechanicsStrideFloats: mlsMpmGpuParticleState?.mechanicsStrideFloats ?? 32,
      normalHotLoopReadbackFree: true,
      p2gValidation: false,
      gridValidation: false,
      g2pValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }

  function scheduleOpticalGpuLookupRefresh() {
    const lookupState = scene.getOpticalGpuLookup?.();
    const signature = lookupState?.signature;
    if (!signature) return;
    if (lookupState.execution?.signature === signature || pendingOpticalLookupSignature === signature) return;
    pendingOpticalLookupSignature = signature;
    scene.refreshOpticalGpuLookup?.({ preferWebGpu: true }).then((nextLookupState) => {
      overlay.__sphOpticalGpuLookup = nextLookupState;
    }).catch((error) => {
      overlay.__sphOpticalGpuLookupError = error instanceof Error ? error.message : String(error);
    }).finally(() => {
      if (pendingOpticalLookupSignature === signature) pendingOpticalLookupSignature = null;
    });
  }

  function sphGpuParticleSignature(packed) {
    return packed
      ? [packed.particleCount, packed.step, packed.time, packed.state?.byteLength ?? 0, packed.thermo?.byteLength ?? 0].join('|')
      : null;
  }

  function scheduleSphGpuParticleUpload() {
    const packed = scene.getSphGpuParticleState?.();
    const signature = sphGpuParticleSignature(packed);
    if (!signature || pendingSphGpuParticleUploadSignature === signature) return null;
    pendingSphGpuParticleUploadSignature = signature;
    const promise = scene.refreshSphGpuParticleBuffers?.({ preferWebGpu: true }).then((upload) => {
      overlay.__sphGpuParticleUpload = upload;
      return upload;
    }).catch((error) => {
      overlay.__sphGpuParticleUploadError = error instanceof Error ? error.message : String(error);
      return null;
    }).finally(() => {
      if (pendingSphGpuParticleUploadSignature === signature) pendingSphGpuParticleUploadSignature = null;
    });
    return promise;
  }

  function mlsMpmGpuParticleSignature(packed) {
    return packed
      ? [
        packed.particleCount,
        packed.step,
        packed.time,
        packed.mechanics?.byteLength ?? 0,
        packed.mechanicsDtS ?? 0,
        packed.mechanicalSubsteps ?? 1,
        packed.soundSpeedScale ?? 0,
        packed.minGasSoundSpeedMPerS ?? 0
      ].join('|')
      : null;
  }

  function scheduleMlsMpmGpuParticleUpload() {
    const packed = scene.getMlsMpmGpuParticleState?.();
    const signature = mlsMpmGpuParticleSignature(packed);
    if (!signature || pendingMlsMpmGpuParticleUploadSignature === signature) return null;
    pendingMlsMpmGpuParticleUploadSignature = signature;
    const promise = scene.refreshMlsMpmGpuParticleBuffers?.({ preferWebGpu: true }).then((upload) => {
      overlay.__mlsMpmGpuParticleUpload = upload;
      return upload;
    }).catch((error) => {
      overlay.__mlsMpmGpuParticleUploadError = error instanceof Error ? error.message : String(error);
      return null;
    }).finally(() => {
      if (pendingMlsMpmGpuParticleUploadSignature === signature) pendingMlsMpmGpuParticleUploadSignature = null;
    });
    return promise;
  }

  function scheduleSphThermalResponseGraphUpload() {
    const promise = scene.refreshSphThermalResponseGraphBuffers?.({ preferWebGpu: true }).then((upload) => {
      overlay.__sphThermalResponseGraphUpload = upload;
      return upload;
    }).catch((error) => {
      overlay.__sphThermalResponseGraphUploadError = error instanceof Error ? error.message : String(error);
      return null;
    });
    return promise || null;
  }

  function scheduleInitialResidentVisualRefreshForBridge({
    generation = particleSyncGeneration,
    residentExecutionPolicy = residentExecutionPolicyFromUrl()
  } = {}) {
    const mode = currentResidentSurfaceDrawDiagnosticMode();
    const {
      required,
      particleRenderMode,
      nativeSurfaceConsumerRefresh
    } = residentSurfaceDrawInitialVisualRefreshPlan(mode);
    if (!required) return null;
    const signature = `${generation}|${mode}|${particleRenderMode}`;
    const initialRenderScene = scene;
    const initialRenderPublicationIsCurrent = () => Boolean(
      overlay.isConnected
      && !resetRebuildPending
      && scene === initialRenderScene
      && generation === particleSyncGeneration
      && pendingInitialResidentVisualRefreshSignature === signature
      && currentResidentSurfaceDrawDiagnosticMode() === mode
    );
    if (
      pendingInitialResidentVisualRefreshSignature === signature
      && pendingInitialResidentVisualRefreshPromise
    ) {
      return pendingInitialResidentVisualRefreshPromise;
    }
    pendingInitialResidentVisualRefreshSignature = signature;
    overlay.__mlsMpmResidentAutoSchedule = {
      schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
      status: 'resident-initial-visual-refresh-scheduled',
      residentAuto: Boolean(initialResidentAutoEnabled),
      residentInitialVisualRefresh: true,
      residentExecutionPolicy,
      generation,
      surfaceDrawDiagnosticMode: mode,
      particleRenderMode,
      updatedAtMs: performance.now()
    };
    publishRenderModeSelection('resident-initial-visual-refresh-scheduled', {
      reason: 'initial t=0 particle presentation is required before resident physics advances',
      generation,
      surfaceDrawDiagnosticMode: mode,
      particleRenderMode
    });
    updateResidentPerf({
      residentStepsPerSchedule: currentResidentStepsPerSchedule(),
      residentAutoScheduleStatus: 'resident-initial-visual-refresh-scheduled'
    });
    const residentAuthorityHostPrerequisite = simulationRuntimeAdmission.ready
      ? null
      : startPeerComputeResidentAuthorityHost();
    const prereqs = [
      residentAuthorityHostPrerequisite,
      scheduleSphGpuParticleUpload(),
      scheduleMlsMpmGpuParticleUpload(),
      scheduleSphThermalResponseGraphUpload()
    ].filter(Boolean);
    const runRefresh = async () => {
      if (!initialRenderPublicationIsCurrent()) return null;
      if (!simulationRuntimeAdmission.ready) {
        const message = simulationRuntimeAdmission.reason
          || 'resident authority host did not become ready for the initial presentation';
        if (nativeSurfaceConsumerRefresh) {
          settleResidentStartupPresentationGate({
            generation,
            presentationVisible: false,
            presentationProof: overlay.__sphResidentPresentationProof || null,
            refreshError: message
          });
        }
        overlay.__sphResidentRenderStateError = message;
        overlay.__mlsMpmResidentAutoSchedule = {
          ...(overlay.__mlsMpmResidentAutoSchedule || {}),
          status: 'resident-initial-visual-refresh-blocked-by-runtime-prerequisite',
          error: message,
          updatedAtMs: performance.now()
        };
        renderStatus();
        updateWarningBanner();
        return null;
      }
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        status: 'resident-initial-visual-refresh-pending',
        updatedAtMs: performance.now()
      };
      publishRenderModeSelection('resident-initial-visual-refresh-pending', {
        reason: 'refreshing initial t=0 particle presentation from uploaded buffers',
        generation,
        surfaceDrawDiagnosticMode: mode,
        particleRenderMode
      });
      const renderStartMs = performance.now();
      const cadence = residentRenderReadbackDecision({
        forceDue: true,
        forceReason: 'resident-initial-t0-visual-refresh'
      });
      try {
        const renderState = await initialRenderScene.refreshSphResidentRenderState?.({
          preferWebGpu: true,
          materialProperties: activeMaterialProperties(),
          gasPressureSummary: currentGasPressureSummary(
            overlay.__sphResidentGasPressureSummary
              || activeViewStateGasPressure
              || (driver?.demo ? gasPressureSummary(driver.demo) : null)
          ),
          residentAuthorityHost: currentResidentAuthorityHostForScene(),
          pressureInterfaceGasCellFieldImport:
            initialRenderScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldImport || null,
          pressureInterfaceGasCellFieldAdmission:
            initialRenderScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldAdmission || null,
          pressureInterfaceGasCellFieldImportStateKey: null,
          renderFieldReadbackMode: nativeSurfaceConsumerRefresh ? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT : undefined,
          renderRowsReadbackMode: nativeSurfaceConsumerRefresh ? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT : undefined,
          renderFieldSurfaceSummaryMode:
            (residentSurfaceDrawModeUsesCompactBridge(mode) || nativeSurfaceConsumerRefresh) ? 'skip' : 'auto',
          surfaceDrawDiagnosticMode: mode,
          surfaceDrawDiagnosticModeExplicit: residentSurfaceDrawDiagnosticModeExplicit,
          allowNativeSurfaceExtraction: nativeSurfaceConsumerRefresh ? true : undefined,
          // The t=0 presentation is a visual consumer. It must never publish
          // a competing pressure producer or overwrite a newer physics-owned
          // pressure-interface generation while startup work is in flight.
          skipPressureInterfaceRefresh: true,
          publicationGuard: initialRenderPublicationIsCurrent
        });
        if (!initialRenderPublicationIsCurrent()) return renderState;
        residentRenderReadbackCount += 1;
        overlay.__sphResidentRenderState = annotateResidentRenderStateCadence(renderState, {
          ...cadence,
          skipped: false,
          renderReadbackCount: residentRenderReadbackCount,
          skippedCount: residentRenderReadbackSkippedCount
        });
        overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
        overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
        overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
        overlay.__sphResidentRenderStateError = null;
        overlay.__mlsMpmResidentAutoSchedule = {
          ...(overlay.__mlsMpmResidentAutoSchedule || {}),
          status: 'resident-initial-visual-refresh-complete',
          visibleRendererBridge:
            overlay.__sphResidentSurfaceDraw?.visibleRendererBridge
            || renderState?.surfaceDrawVisibleRendererBridge
            || null,
          renderStateStatus: renderState?.status || null,
          completedAtMs: performance.now(),
          updatedAtMs: performance.now()
        };
        updateResidentPerf({
          renderReadbacks: residentRenderReadbackCount,
          skippedRenderReadbacks: residentRenderReadbackSkippedCount,
          effectiveRenderReadbackCadence: 1,
          playbackVisualRefreshForced: true,
          lastRenderReadbackMs: performance.now() - renderStartMs,
          lastRenderReadbackSkipped: false,
          residentAutoScheduleStatus: 'resident-initial-visual-refresh-complete'
        });
        publishRenderModeSelection('resident-initial-visual-refresh-complete', {
          reason: 'initial t=0 particle presentation refreshed from uploaded buffers',
          generation,
          surfaceDrawDiagnosticMode: mode,
          particleRenderMode,
          visibleRendererBridge:
            overlay.__sphResidentSurfaceDraw?.visibleRendererBridge
            || renderState?.surfaceDrawVisibleRendererBridge
            || null,
          renderStateStatus: renderState?.status || null
        });
        const initialPresentationProofOptions = nativeSurfaceConsumerRefresh
          ? { requireCurrentSource: true }
          : {};
        let initialPresentationAdmitted = residentPresentationIsAdmitted(
          renderState,
          overlay.__sphResidentSurfaceDraw,
          initialPresentationProofOptions
        );
        let initialPresentationProof = overlay.__sphResidentPresentationProof || null;
        let initialPresentationProofWait = null;
        if (initialPresentationAdmitted) {
          completePendingBodyEnvelopePreview({
            generation,
            reason: 'initial-t0-resident-presentation-ready'
          });
        }
        renderStatus();
        updateWarningBanner();
        if (!initialPresentationAdmitted) {
          initialPresentationProofWait = await waitForCurrentResidentPresentationProof({
            generation,
            reason: 'initial-t0-resident-presentation-admission-ready',
            requirePresentationWithoutPreview: nativeSurfaceConsumerRefresh,
            requireCurrentSource: nativeSurfaceConsumerRefresh,
            timeoutMs: nativeSurfaceConsumerRefresh
              ? NATIVE_SURFACE_CURRENT_PRESENTATION_WAIT_MS
              : null
          });
          if (!initialRenderPublicationIsCurrent()) {
            return renderState;
          }
          initialPresentationAdmitted = residentPresentationIsAdmitted(
            scene.getSphResidentRenderState?.() || renderState,
            scene.getSphResidentSurfaceDraw?.() || overlay.__sphResidentSurfaceDraw,
            initialPresentationProofOptions
          );
          initialPresentationProof = overlay.__sphResidentPresentationProof || null;
        }
        if (nativeSurfaceConsumerRefresh) {
          settleResidentStartupPresentationGate({
            generation,
            presentationAdmitted: initialPresentationAdmitted,
            presentationVisible:
              initialPresentationProof?.visible === true,
            presentationProof: initialPresentationProof,
            presentationProofWait: initialPresentationProofWait
          });
          renderStatus();
          updateWarningBanner();
        }
        return scene.getSphResidentRenderState?.() || renderState;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!initialRenderPublicationIsCurrent()) {
          return null;
        }
        if (nativeSurfaceConsumerRefresh) {
          settleResidentStartupPresentationGate({
            generation,
            presentationVisible: false,
            presentationProof: overlay.__sphResidentPresentationProof || null,
            refreshError: message
          });
        }
        overlay.__sphResidentRenderStateError = message;
        overlay.__mlsMpmResidentAutoSchedule = {
          ...(overlay.__mlsMpmResidentAutoSchedule || {}),
          status: 'resident-initial-visual-refresh-error',
          error: message,
          updatedAtMs: performance.now()
        };
        updateResidentPerf({
          residentAutoScheduleStatus: 'resident-initial-visual-refresh-error'
        });
        publishRenderModeSelection('resident-initial-visual-refresh-error', {
          reason: 'initial t=0 particle presentation refresh failed',
          generation,
          surfaceDrawDiagnosticMode: mode,
          particleRenderMode,
          error: message
        });
        renderStatus();
        updateWarningBanner();
        return null;
      }
    };
    const refreshWork = prereqs.length
      ? Promise.allSettled(prereqs).then(runRefresh)
      : Promise.resolve().then(runRefresh);
    // Do not fail open around an unresolved t=0 render refresh. The scene owns
    // one serialized presentation lane; releasing resident physics while that
    // exact startup request still owns the lane queues every current post-step
    // surface behind it and leaves the honest control-envelope preview stuck
    // over advancing physics. The presentation proof below remains bounded
    // once the render refresh itself settles, so an unadmitted completed
    // attempt still releases playback without allowing physics to outrun an
    // active presentation transaction.
    const refreshPromise = refreshWork;
    pendingInitialResidentVisualRefreshPromise = refreshPromise;
    const clearPendingRefresh = () => {
      if (pendingInitialResidentVisualRefreshSignature === signature) {
        pendingInitialResidentVisualRefreshSignature = null;
        pendingInitialResidentVisualRefreshPromise = null;
      }
    };
    refreshPromise.then(clearPendingRefresh, clearPendingRefresh);
    return refreshPromise;
  }

  function scheduleInitialMlsMpmResidentSteps({ generation = particleSyncGeneration } = {}) {
    const residentExecutionPolicy = residentExecutionPolicyFromUrl();
    const mode = currentResidentSurfaceDrawDiagnosticMode();
    const initialPresentationPlan = resolveSphInitialPresentationSchedulePlan({
      surfaceDrawMode: mode,
      residentAutoEnabled: initialResidentAutoEnabled
    });
    const skipInitialMainThreadVisualRefreshForWorkerLane = Boolean(
      studioManaged
      && initialSchroederSimulationConfig.enabled
      && initialWorkerOwnedResidentLaneReady
      && workerOffscreenPresentationEnabled
      && !residentSurfaceDrawDiagnosticModeExplicit
    );
    if (skipInitialMainThreadVisualRefreshForWorkerLane && initialPresentationPlan.required) {
      residentPostStepPresentationGate = null;
      overlay.__sphResidentPostStepPresentationGate = null;
      residentNativeSurfaceCameraPresentationRecovery = null;
      overlay.__sphNativeSurfaceCameraPresentationRecovery = null;
      residentNativeSurfaceCameraPresentationRecoveryEpoch += 1;
      residentNativeSurfaceCameraPresentationRecoveryContext = null;
      residentNativeSurfaceLatePresentationRecoveryEpoch += 1;
      residentNativeSurfaceLatePresentationRecovery = null;
      overlay.__sphNativeSurfaceLatePresentationRecovery = null;
      residentStartupPresentationHandoff = null;
      overlay.__sphResidentStartupPresentationHandoff = null;
      // Hold resident physics strictly during the fast upload/authority-host
      // prerequisites (~10 ms) so synchronous callers cannot race ahead of
      // sphParticleUpload, without compiling or drawing on GPU Device #1.
      residentStartupPresentationGate = {
        schema: 'peercompute.ulg.sph-native-surface-startup-presentation-gate.v0',
        status: 'worker-lane-bootstrap-prereqs-pending',
        active: true,
        generation,
        reason: 'awaiting particle buffer uploads and authority host before worker lane bootstrap',
        updatedAtMs: performance.now()
      };
      overlay.__sphResidentStartupPresentationGate = residentStartupPresentationGate;
      overlay.__mlsMpmResidentAutoSchedule = {
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: 'resident-auto-schedule-preparing-worker-lane-bootstrap',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentInitialVisualRefresh: false,
        residentPhysicsOrder: initialPresentationPlan.residentPhysicsOrder,
        generation,
        updatedAtMs: performance.now()
      };
      updateResidentPerf({
        residentStepsPerSchedule: currentResidentStepsPerSchedule(),
        residentAutoScheduleStatus: 'resident-auto-schedule-preparing-worker-lane-bootstrap'
      });
      renderStatus();
      updateWarningBanner();
      const residentAuthorityHostPrerequisite = simulationRuntimeAdmission.ready
        ? null
        : startPeerComputeResidentAuthorityHost();
      const prereqs = [
        residentAuthorityHostPrerequisite,
        scheduleSphGpuParticleUpload(),
        scheduleMlsMpmGpuParticleUpload(),
        scheduleSphThermalResponseGraphUpload()
      ].filter(Boolean);
      Promise.allSettled(prereqs).then(() => {
        if (!overlay.isConnected || generation !== particleSyncGeneration) return;
        residentStartupPresentationGate = null;
        overlay.__sphResidentStartupPresentationGate = null;
        completePendingBodyEnvelopePreview({
          generation,
          reason: 'worker-owned-studio-lane-skips-discarded-main-initial-refresh'
        });
        if (!simulationRuntimeAdmission.ready) {
          const message = simulationRuntimeAdmission.reason
            || 'resident authority host did not become ready for worker lane bootstrap';
          overlay.__mlsMpmResidentAutoSchedule = {
            ...(overlay.__mlsMpmResidentAutoSchedule || {}),
            status: 'resident-worker-lane-bootstrap-blocked-by-runtime-prerequisite',
            error: message,
            updatedAtMs: performance.now()
          };
          renderStatus();
          updateWarningBanner();
          return;
        }
        overlay.__mlsMpmResidentAutoSchedule = {
          ...(overlay.__mlsMpmResidentAutoSchedule || {}),
          status: 'resident-auto-schedule-enabled-for-worker-lane-bootstrap',
          residentAuto: Boolean(initialResidentAutoEnabled),
          residentInitialVisualRefresh: false,
          residentPhysicsOrder: initialPresentationPlan.residentPhysicsOrder,
          updatedAtMs: performance.now()
        };
        updateResidentPerf({
          residentStepsPerSchedule: currentResidentStepsPerSchedule(),
          residentAutoScheduleStatus: 'resident-auto-schedule-enabled-for-worker-lane-bootstrap'
        });
        renderStatus();
        updateWarningBanner();
        if (initialPresentationPlan.scheduleResidentPhysics || studioManaged) {
          startConfiguredResidentAutoplay();
        }
      });
      return;
    }
    if (initialPresentationPlan.nativeSurfaceConsumerRefresh) {
      residentPostStepPresentationGate = null;
      overlay.__sphResidentPostStepPresentationGate = residentPostStepPresentationGate;
      residentNativeSurfaceCameraPresentationRecovery = null;
      overlay.__sphNativeSurfaceCameraPresentationRecovery = null;
      residentNativeSurfaceCameraPresentationRecoveryEpoch += 1;
      residentNativeSurfaceCameraPresentationRecoveryContext = null;
      residentNativeSurfaceLatePresentationRecoveryEpoch += 1;
      residentNativeSurfaceLatePresentationRecovery = null;
      overlay.__sphNativeSurfaceLatePresentationRecovery = null;
      clearResidentStartupPresentationDeferredManualIntent(
        'a newer native startup presentation generation superseded the prior deferred manual intent'
      );
      residentStartupPresentationGate = {
        schema: 'peercompute.ulg.sph-native-surface-startup-presentation-gate.v0',
        status: 'native-surface-startup-initial-presentation-pending',
        active: true,
        generation,
        reason: 'resident playback is held until the first native surface has exact presentation admission',
        updatedAtMs: performance.now()
      };
      overlay.__sphResidentStartupPresentationGate = residentStartupPresentationGate;
      residentStartupPresentationHandoff = initialPresentationPlan.scheduleResidentPhysics
        ? {
          schema: 'peercompute.ulg.sph-native-surface-startup-handoff.v0',
          status: 'native-surface-startup-handoff-awaiting-initial-resident-schedule',
          active: true,
          generation,
          reason: 'the direct driver must not mutate the admitted t=0 generation before the initial resident batch is submitted',
          updatedAtMs: performance.now()
        }
        : null;
      overlay.__sphResidentStartupPresentationHandoff = residentStartupPresentationHandoff;
    } else {
      residentStartupPresentationGate = null;
      overlay.__sphResidentStartupPresentationGate = null;
      residentPostStepPresentationGate = null;
      overlay.__sphResidentPostStepPresentationGate = null;
      residentNativeSurfaceCameraPresentationRecovery = null;
      overlay.__sphNativeSurfaceCameraPresentationRecovery = null;
      residentNativeSurfaceCameraPresentationRecoveryEpoch += 1;
      residentNativeSurfaceCameraPresentationRecoveryContext = null;
      residentNativeSurfaceLatePresentationRecoveryEpoch += 1;
      residentNativeSurfaceLatePresentationRecovery = null;
      overlay.__sphNativeSurfaceLatePresentationRecovery = null;
      residentStartupPresentationHandoff = null;
      overlay.__sphResidentStartupPresentationHandoff = null;
    }
    if (initialPresentationPlan.required) {
      const initialPresentation = scheduleInitialResidentVisualRefreshForBridge({
        generation,
        residentExecutionPolicy
      });
      if (!initialPresentationPlan.scheduleResidentPhysics) return;
      Promise.resolve(initialPresentation).then(() => {
        if (!overlay.isConnected || generation !== particleSyncGeneration) return;
        if (residentStartupPresentationGate?.active) {
          overlay.__mlsMpmResidentAutoSchedule = {
            ...(overlay.__mlsMpmResidentAutoSchedule || {}),
            status: 'resident-auto-schedule-held-for-initial-native-presentation',
            residentAuto: true,
            residentInitialVisualRefresh: true,
            residentPhysicsOrder: initialPresentationPlan.residentPhysicsOrder,
            residentStartupPresentationGate,
            updatedAtMs: performance.now()
          };
          updateResidentPerf({
            residentStepsPerSchedule: currentResidentStepsPerSchedule(),
            residentAutoScheduleStatus: 'resident-auto-schedule-held-for-initial-native-presentation'
          });
          renderStatus();
          updateWarningBanner();
          return;
        }
        overlay.__mlsMpmResidentAutoSchedule = {
          ...(overlay.__mlsMpmResidentAutoSchedule || {}),
          status: 'resident-auto-schedule-enabled-after-initial-visual-refresh',
          residentAuto: true,
          residentInitialVisualRefresh: true,
          residentPhysicsOrder: initialPresentationPlan.residentPhysicsOrder,
          updatedAtMs: performance.now()
        };
        updateResidentPerf({
          residentStepsPerSchedule: currentResidentStepsPerSchedule(),
          residentAutoScheduleStatus: 'resident-auto-schedule-enabled-after-initial-visual-refresh'
        });
        window.requestAnimationFrame(() => {
          if (!overlay.isConnected || generation !== particleSyncGeneration) return;
          if (
            residentStartupPresentationHandoff?.active
            && Number(residentStartupPresentationHandoff.generation) === Number(generation)
          ) {
            residentStartupPresentationHandoff = {
              ...residentStartupPresentationHandoff,
              status: 'native-surface-startup-handoff-initial-resident-schedule-submitted',
              active: false,
              submittedAtMs: performance.now(),
              updatedAtMs: performance.now()
            };
            overlay.__sphResidentStartupPresentationHandoff = residentStartupPresentationHandoff;
          }
          startConfiguredResidentAutoplay();
        });
      });
      return;
    }
    completePendingBodyEnvelopePreview({
      generation,
      reason: 'synchronous-particle-surface-presentation-ready'
    });
    if (!initialPresentationPlan.scheduleResidentPhysics) {
      overlay.__mlsMpmResidentAutoSchedule = {
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: 'disabled-by-url-residentAuto',
        residentAuto: false,
        residentExecutionPolicy,
        generation,
        updatedAtMs: performance.now()
      };
      updateResidentPerf({
        residentStepsPerSchedule: currentResidentStepsPerSchedule(),
        residentAutoScheduleStatus: 'disabled-by-url-residentAuto'
      });
      return;
    }
    overlay.__mlsMpmResidentAutoSchedule = {
      schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
      status: 'resident-auto-schedule-enabled',
      residentAuto: true,
      residentExecutionPolicy,
      generation,
      updatedAtMs: performance.now()
    };
    const prereqs = [
      scheduleSphGpuParticleUpload(),
      scheduleMlsMpmGpuParticleUpload(),
      scheduleSphThermalResponseGraphUpload()
    ].filter(Boolean);
    updateResidentPerf({
      residentStepsPerSchedule: currentResidentStepsPerSchedule()
    });
    if (!prereqs.length) {
      startConfiguredResidentAutoplay();
      return;
    }
    Promise.allSettled(prereqs).finally(() => {
      if (!overlay.isConnected || generation !== particleSyncGeneration) return;
      startConfiguredResidentAutoplay();
    });
  }

  function mlsMpmMechanicsPredictionSignature() {
    const sph = scene.getSphGpuParticleState?.();
    const mls = scene.getMlsMpmGpuParticleState?.();
    const sphSignature = sphGpuParticleSignature(sph);
    const mlsSignature = mlsMpmGpuParticleSignature(mls);
    return sphSignature && mlsSignature ? `${sphSignature}|${mlsSignature}` : null;
  }

  function scheduleMlsMpmMechanicsPrediction() {
    const signature = mlsMpmMechanicsPredictionSignature();
    if (!signature || pendingMlsMpmMechanicsPredictionSignature === signature) return;
    pendingMlsMpmMechanicsPredictionSignature = signature;
    scene.refreshMlsMpmMechanicsPrediction?.({ preferWebGpu: true }).then((execution) => {
      overlay.__mlsMpmMechanicsPrediction = execution;
    }).catch((error) => {
      overlay.__mlsMpmMechanicsPredictionError = error instanceof Error ? error.message : String(error);
    }).finally(() => {
      if (pendingMlsMpmMechanicsPredictionSignature === signature) pendingMlsMpmMechanicsPredictionSignature = null;
    });
  }

  function mlsMpmP2gGridProjectionSignature() {
    const sph = scene.getSphGpuParticleState?.();
    const mls = scene.getMlsMpmGpuParticleState?.();
    const sphSignature = sphGpuParticleSignature(sph);
    const mlsSignature = mlsMpmGpuParticleSignature(mls);
    return sphSignature && mlsSignature ? `${sphSignature}|${mlsSignature}|${sph?.smoothingLengthM ?? 0}` : null;
  }

  function scheduleMlsMpmP2gGridProjection() {
    const signature = mlsMpmP2gGridProjectionSignature();
    if (!signature || pendingMlsMpmP2gGridProjectionSignature === signature) return;
    pendingMlsMpmP2gGridProjectionSignature = signature;
    scene.refreshMlsMpmP2gGridProjection?.({ preferWebGpu: true }).then((execution) => {
      overlay.__mlsMpmP2gGridProjection = execution;
      scheduleMlsMpmGridUpdate();
      renderStatus();
      updateWarningBanner();
    }).catch((error) => {
      overlay.__mlsMpmP2gGridProjectionError = error instanceof Error ? error.message : String(error);
      renderStatus();
      updateWarningBanner();
    }).finally(() => {
      if (pendingMlsMpmP2gGridProjectionSignature === signature) pendingMlsMpmP2gGridProjectionSignature = null;
    });
  }

  function mlsMpmGridUpdateSignature() {
    const p2g = scene.getMlsMpmP2gGridProjection?.();
    const mls = scene.getMlsMpmGpuParticleState?.();
    if (!p2g?.schema) return null;
    return [
      p2g.signature ?? `${p2g.schema}|${p2g.backend}|${p2g.gridNodeCount}|${p2g.dt ?? 0}`,
      mls?.mechanicsDtS ?? p2g.dt ?? 0,
      (mls?.gravityMPerS2 ?? [0, -9.80665, 0]).join(','),
      mls?.gridCflFactor ?? 0.6
    ].join('|');
  }

  function scheduleMlsMpmGridUpdate() {
    const signature = mlsMpmGridUpdateSignature();
    if (!signature || pendingMlsMpmGridUpdateSignature === signature) return;
    pendingMlsMpmGridUpdateSignature = signature;
    scene.refreshMlsMpmGridUpdate?.({ preferWebGpu: true }).then((execution) => {
      overlay.__mlsMpmGridUpdate = execution;
      scheduleMlsMpmG2pReconstruction();
      renderStatus();
      updateWarningBanner();
    }).catch((error) => {
      overlay.__mlsMpmGridUpdateError = error instanceof Error ? error.message : String(error);
      renderStatus();
      updateWarningBanner();
    }).finally(() => {
      if (pendingMlsMpmGridUpdateSignature === signature) pendingMlsMpmGridUpdateSignature = null;
    });
  }

  function mlsMpmG2pReconstructionSignature() {
    const sph = scene.getSphGpuParticleState?.();
    const mls = scene.getMlsMpmGpuParticleState?.();
    const grid = scene.getMlsMpmGridUpdate?.();
    const sphSignature = sphGpuParticleSignature(sph);
    const mlsSignature = mlsMpmGpuParticleSignature(mls);
    if (!sphSignature || !mlsSignature || !grid?.schema) return null;
    return `${sphSignature}|${mlsSignature}|${grid.signature ?? `${grid.schema}|${grid.backend}|${grid.gridNodeCount}|${grid.dt ?? 0}`}`;
  }

  function scheduleMlsMpmG2pReconstruction() {
    const signature = mlsMpmG2pReconstructionSignature();
    if (!signature || pendingMlsMpmG2pReconstructionSignature === signature) return;
    pendingMlsMpmG2pReconstructionSignature = signature;
    scene.refreshMlsMpmG2pReconstruction?.({ preferWebGpu: true }).then((execution) => {
      overlay.__mlsMpmG2pReconstruction = execution;
      renderStatus();
      updateWarningBanner();
    }).catch((error) => {
      overlay.__mlsMpmG2pReconstructionError = error instanceof Error ? error.message : String(error);
      renderStatus();
      updateWarningBanner();
    }).finally(() => {
      if (pendingMlsMpmG2pReconstructionSignature === signature) pendingMlsMpmG2pReconstructionSignature = null;
    });
  }

  function mlsMpmResidentStepsSignature({
    stepCount = currentResidentStepsPerSchedule(),
    workerLaneProgressEverySteps = 1,
    readbackMode = SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
    residentStageWorkersEnabled = false,
    fuseNoFullResidentMechanicsSequence = false,
    fuseNoFullResidentMechanicsActiveGrid = false,
    activeGridSafetyCells = null,
    measureFusedSequenceQueueFence = false,
    schroederSimulation = false,
    schroederContactSolverEnabled = true,
    schroederContactJacobiIterations = null,
    schroederContactCleanupPassBudget = null,
    schroederSelectedLevel = 0,
    schroederBaseGridSpacingM = null,
    schroederMinLevel = null,
    schroederMaxLevel = null,
    schroederSpatialArenaCount = null,
    schroederTileCellCount = null,
    schroederEnablePortableSummary = true,
    schroederEnableActiveNodeIndex = true,
    schroederEnableActiveNodeSortedIndex = false,
    schroederActiveNodeSortedIndexPolicyMode = null,
    schroederLawNeighborTraversalPolicyMode = null,
    schroederLawNeighborCandidateReadbackMode = null,
    schroederEnableCrossLevelCoupling = true,
    schroederEnablePhaseVolumeMigration = true,
    schroederEnableLawQueue = true,
    schroederEnableLawNeighborCandidates = true,
    schroederEnablePhaseSlotRefinement = false,
    schroederEnableLiquidPhaseSlotRefinement = false,
    schroederEnableParticleStorageMaterialization = false,
    schroederParticleStorageAdmissionRowBudget = null,
    schroederParticleStorageRequiredCapacity = null,
    schroederParticleStorageCapacityMargin = null,
    schroederParticleStorageFreeListSlotCapacity = null,
    schroederParticleStorageFreeListAvailableSlotCount = null,
    schroederParticleStorageFreeListMaxSlotsPerRow = null,
    schroederSpatialKeyChurnProfile = false
  } = {}) {
    const sph = scene.getSphGpuParticleState?.();
    const mls = scene.getMlsMpmGpuParticleState?.();
    const sphSignature = sphGpuParticleSignature(sph);
    const mlsSignature = mlsMpmGpuParticleSignature(mls);
    if (!sphSignature || !mlsSignature) return null;
    return [
      sphSignature,
      mlsSignature,
      sph?.smoothingLengthM ?? 0,
      mls?.mechanicsDtS ?? 0,
      (mls?.gravityMPerS2 ?? [0, -9.80665, 0]).join(','),
      mls?.gridCflFactor ?? 0.6,
      Math.max(1, Math.round(Number(stepCount) || 1)),
      `workerProgress=${Math.max(1, Math.round(Number(workerLaneProgressEverySteps) || 1))}`,
      readbackMode,
      Object.entries(physicalLawGroupsFromControls()).map(([key, enabled]) => `${key}:${enabled ? 1 : 0}`).join(','),
      `stageWorkers=${Boolean(residentStageWorkersEnabled) ? 1 : 0}`,
      `fuseSeq=${Boolean(fuseNoFullResidentMechanicsSequence) ? 1 : 0}`,
      `activeGrid=${Boolean(fuseNoFullResidentMechanicsActiveGrid) ? 1 : 0}`,
      `activeGridSafety=${activeGridSafetyCells ?? 'default'}`,
      `queueFence=${Boolean(measureFusedSequenceQueueFence) ? 1 : 0}`,
      `ss=${Boolean(schroederSimulation) ? 1 : 0}`,
      `ssContactSolver=${schroederContactSolverEnabled === false ? 0 : 1}`,
      `ssContactJacobi=${schroederContactJacobiIterations ?? 'preset'}`,
      `ssContactCleanup=${schroederContactCleanupPassBudget ?? 'preset'}`,
      `ssLevel=${schroederSelectedLevel ?? 0}`,
      `ssBaseDx=${schroederBaseGridSpacingM ?? 'auto'}`,
      `ssMin=${schroederMinLevel ?? 'auto'}`,
      `ssMax=${schroederMaxLevel ?? 'auto'}`,
      `ssArenas=${schroederSpatialArenaCount ?? 'default'}`,
      `ssTile=${schroederTileCellCount ?? 'auto'}`,
      `ssPortable=${Boolean(schroederEnablePortableSummary) ? 1 : 0}`,
      `ssIndex=${Boolean(schroederEnableActiveNodeIndex) ? 1 : 0}`,
      `ssSorted=${Boolean(schroederEnableActiveNodeSortedIndex) ? 1 : 0}`,
      `ssSortedPolicy=${schroederActiveNodeSortedIndexPolicyMode ?? 'default'}`,
      `ssTraversal=${schroederLawNeighborTraversalPolicyMode ?? 'default'}`,
      `ssCandidateReadback=${schroederLawNeighborCandidateReadbackMode ?? 'default'}`,
      `ssCross=${Boolean(schroederEnableCrossLevelCoupling) ? 1 : 0}`,
      `ssPhaseVolume=${Boolean(schroederEnablePhaseVolumeMigration) ? 1 : 0}`,
      `ssLawQueue=${Boolean(schroederEnableLawQueue) ? 1 : 0}`,
      `ssLawNeighbors=${Boolean(schroederEnableLawNeighborCandidates) ? 1 : 0}`,
      `ssSpatialChurnProfile=${Boolean(schroederSpatialKeyChurnProfile) ? 1 : 0}`,
      `ssPhaseSlotRefinement=${Boolean(schroederEnablePhaseSlotRefinement) ? 1 : 0}`,
      `ssLiquidPhaseSlotRefinement=${Boolean(schroederEnableLiquidPhaseSlotRefinement) ? 1 : 0}`,
      `ssParticleStorage=${Boolean(schroederEnableParticleStorageMaterialization) ? 1 : 0}`,
      `ssParticleStorageRows=${schroederParticleStorageAdmissionRowBudget ?? 'auto'}`,
      `ssParticleStorageCapacity=${schroederParticleStorageRequiredCapacity ?? 'auto'}`,
      `ssParticleStorageMargin=${schroederParticleStorageCapacityMargin ?? 'auto'}`,
      `ssParticleStorageFreeSlotCapacity=${schroederParticleStorageFreeListSlotCapacity ?? 'auto'}`,
      `ssParticleStorageFreeAvailable=${schroederParticleStorageFreeListAvailableSlotCount ?? 'auto'}`,
      `ssParticleStorageFreeSlotsPerRow=${schroederParticleStorageFreeListMaxSlotsPerRow ?? 'auto'}`
    ].join('|');
  }

  function residentGpuContinuationReady(execution = scene.getMlsMpmResidentSteps?.() || overlay.__mlsMpmResidentSteps) {
    return residentGpuContinuationEvidenceReady(execution);
  }

  function residentAnyContinuationReady(execution = scene.getMlsMpmResidentSteps?.() || overlay.__mlsMpmResidentSteps) {
    return residentGpuContinuationEvidenceReady(execution)
      || residentWorkerLaneContinuationReady(execution);
  }

  function currentPeerComputeRenderOwnershipPolicy() {
    return scene.getPeerComputeRenderOwnershipPolicy?.()
      || scene.scene?.userData?.sphPeerComputeRenderOwnershipPolicy
      || overlay.__sphPeerComputeRenderOwnershipPolicy
      || initialPeerComputeRenderOwnershipPolicy
      || null;
  }

  function currentResidentInterfaceRefreshMode() {
    const policy = currentPeerComputeRenderOwnershipPolicy();
    const rawMode = String(
      policy?.residentInterfaceRefreshMode
      ?? policy?.residentPlaybackCadencePolicy?.interfaceRefreshMode
      ?? ''
    ).trim().toLowerCase();
    if (rawMode === 'pipeline' || rawMode === 'pipelined' || rawMode === 'async') return 'pipelined';
    if (rawMode === 'blocking' || rawMode === 'sync' || rawMode === 'synchronous') return 'blocking';
    if (rawMode === 'disabled' || rawMode === 'off' || rawMode === 'none') return 'disabled';
    return policy?.effectiveMode === 'worker-owned-resident-render-producer'
      ? 'pipelined'
      : 'blocking';
  }

  function currentResidentComputeManagerMode() {
    const policy = currentPeerComputeRenderOwnershipPolicy();
    // The worker-owned SS producer is an admitted ComputeManager lane, not a
    // direct scene execution. Some scenario presets still carry the legacy
    // same-device `direct` cadence hint; allowing that hint to null the
    // manager here makes the worker route structurally impossible even after
    // its render-ownership admission is ready. Worker-lane authority wins
    // because it is the more specific execution contract.
    if (
      policy?.workerOwnedResidentProducerRequested === true
      && policy?.workerOwnedResidentProducerReady === true
    ) {
      return 'compute-manager';
    }
    const rawMode = String(
      policy?.residentComputeManagerMode
      ?? policy?.residentPlaybackCadencePolicy?.computeManagerMode
      ?? ''
    ).trim().toLowerCase();
    if (
      rawMode === 'direct'
      || rawMode === 'inline'
      || rawMode === 'local'
      || rawMode === 'same-device'
      || rawMode === 'same-thread'
      || rawMode === 'resident-direct'
    ) {
      return 'direct';
    }
    if (
      rawMode === 'compute-manager'
      || rawMode === 'computemanager'
      || rawMode === 'peercompute'
      || rawMode === 'peer-compute'
      || rawMode === 'task'
      || rawMode === 'task-submit'
      || rawMode === 'task-submission'
      || rawMode === 'state-manager'
    ) {
      return 'compute-manager';
    }
    return 'compute-manager';
  }

  function isWorkerOffscreenFirstFramePresented() {
    const offscreen = scene?.getWorkerOffscreenPresentation?.() || null;
    return Boolean(
      offscreen?.displayOwner === 'worker'
      && offscreen?.displayOwnerContentReady === true
      && offscreen?.displayCanvasVisible === true
      && Number(offscreen?.displayOwnerContentFrameSerial || 0) >= 1
    );
  }

  function currentResidentStepsPerSchedule() {
    if (initialSchroederSimulationConfig.enabled) {
      // The scenario override is a requested batch size resolved through the
      // interactive presentation policy. With no explicit batch request,
      // worker-owned committed-frame playback defaults to one step per
      // schedule (the retained presentation-only use case to four). An
      // explicit residentStepsPerSchedule request lifts those defaults so the
      // worker lane can amortize the schedule lifecycle across the batch; an
      // explicit residentStepsPerScheduleMax and the global bridge cap still
      // bind, and per-step progress render candidates keep presentation live
      // inside a batch.
      const playbackPolicy = currentPeerComputeRenderOwnershipPolicy();
      const workerLaneRequestedStepCount = positiveIntegerUrlParam(
        playbackPolicy?.residentStepsPerScheduleOverride
      ) ?? RESIDENT_STEPS_PER_SCHEDULE_MAX;
      const workerLanePolicyMax = positiveIntegerUrlParam(
        playbackPolicy?.residentStepsPerScheduleMax
      ) ?? RESIDENT_PARTICLE_BRIDGE_STEPS_PER_SCHEDULE_MAX;
      const evidence = resolveSphMountedScheduleControlEvidence({
        requestedStepCount: initialWorkerOwnedResidentLaneReady
          ? workerLaneRequestedStepCount
          : 1,
        residentStepsPerScheduleMax: workerLanePolicyMax,
        workerLaneActive: initialWorkerOwnedResidentLaneReady
      });
      const twoLevelReactingCadence = Boolean(
        architectureInputs.schroederTwoLevel?.checked && lawInputs.reactions?.checked
      );
      const authoritativeDynamicReactionLane = isAuthoritativeDynamicReactionLaneActive();
      const adaptiveFloorSteps = Math.min(
        evidence.effectiveStepCount,
        twoLevelReactingCadence ? 8 : (authoritativeDynamicReactionLane ? 16 : 8)
      );
      const bootstrapFirstWorkerFrame = Boolean(
        adaptiveSyncCadenceEnabled
        && !authoritativeDynamicReactionLane
        && evidence.workerLaneActive
        && !isWorkerOffscreenFirstFramePresented()
        && Number(frameCounters.lastResidentCompletionStepCount || 0) === 0
      );
      const adaptiveStepCount = bootstrapFirstWorkerFrame
        ? 1
        : (
            adaptiveSyncCadenceEnabled
            && !initialTier0RealtimePacing
            && evidence.workerLaneActive
            && evidence.effectiveStepCount > adaptiveFloorSteps
          )
            ? (
                authoritativeDynamicReactionLane
                  // Authoritative dynamic-reaction lanes seal motionEnvelope.maxFutureSubsteps
                  // inside predecessorTargetScheduleAuthority across consecutive schedules;
                  // varying stepCount mid-lane would fail prospective transition equality.
                  ? adaptiveFloorSteps
                  : resolveSphAdaptiveSyncScheduleStepCount({
                      baseEffectiveStepCount: evidence.effectiveStepCount,
                      throughputStepsPerS: frameCounters.residentCompletionThroughputEwmaFps,
                      targetScheduleWallS: 0.22,
                      minSteps: adaptiveFloorSteps,
                      warmupMaxSteps: adaptiveFloorSteps
                    })
              )
            : evidence.effectiveStepCount;
      overlay.__sphResidentScheduleControlEvidence = evidence;
      residentScheduleEffectiveEl.textContent = evidence.workerLaneActive
        ? `effective schedule: ${adaptiveStepCount} step${adaptiveStepCount === 1 ? '' : 's'} `
          + `(requested ${workerLaneRequestedStepCount}, policy maximum ${evidence.policyMaxStepCount}${adaptiveStepCount < evidence.effectiveStepCount ? ', adaptive sync' : ''})`
        : `effective schedule: waiting for worker lane (requested ${workerLaneRequestedStepCount})`;
      return adaptiveStepCount;
    }
    let baseCount = RESIDENT_STEPS_PER_SCHEDULE_FALLBACK;
    const candidates = [
      scene.getMlsMpmGpuParticleState?.()?.mechanicalSubsteps,
      activeViewState?.mlsMpmGpuParticleState?.mechanicalSubsteps,
      activeViewState?.gpuMechanics?.mechanicalSubsteps,
      driver?.demo?.gpuMechanics?.mechanicalSubsteps,
      RESIDENT_STEPS_PER_SCHEDULE_FALLBACK
    ];
    for (const candidate of candidates) {
      const count = Number(candidate);
      if (Number.isFinite(count) && count > 0) {
        baseCount = Math.max(1, Math.min(RESIDENT_STEPS_PER_SCHEDULE_MAX, Math.round(count)));
        break;
      }
    }
    const playbackPolicy = currentPeerComputeRenderOwnershipPolicy();
    const explicitStepCount = positiveIntegerUrlParam(
      playbackPolicy?.residentStepsPerScheduleOverride
    );
    if (explicitStepCount != null) {
      return Math.max(1, Math.min(RESIDENT_PARTICLE_BRIDGE_STEPS_PER_SCHEDULE_MAX, explicitStepCount));
    }
    const particleBridgePlayback = residentSurfaceDrawModeUsesParticleBridge(
      currentResidentSurfaceDrawDiagnosticMode()
    );
    if (!particleBridgePlayback) return baseCount;
    const dtCandidates = [
      scene.getMlsMpmGpuParticleState?.()?.mechanicsDtS,
      activeViewState?.mlsMpmGpuParticleState?.mechanicsDtS,
      activeViewState?.gpuMechanics?.dt,
      driver?.demo?.gpuMechanics?.dt
    ];
    const dt = dtCandidates.map(Number).find((value) => Number.isFinite(value) && value > 0);
    if (!Number.isFinite(dt) || dt <= 0) return baseCount;
    const policyTargetBatchTimeS = positiveNumberUrlParam(
      playbackPolicy?.residentParticleBridgeTargetBatchTimeS
    );
    const targetBatchTimeS = policyTargetBatchTimeS ?? RESIDENT_PARTICLE_BRIDGE_TARGET_BATCH_TIME_S;
    const targetCount = Math.ceil(targetBatchTimeS / dt);
    const throughputCount = Math.max(
      baseCount,
      Math.min(RESIDENT_PARTICLE_BRIDGE_STEPS_PER_SCHEDULE_MAX, targetCount)
    );
    const policyMax = positiveIntegerUrlParam(playbackPolicy?.residentStepsPerScheduleMax);
    const maxSteps = policyMax ?? RESIDENT_PARTICLE_BRIDGE_STEPS_PER_SCHEDULE_MAX;
    return Math.max(1, Math.min(maxSteps, throughputCount));
  }

  function currentResidentTargetSubsteps() {
    const candidates = [
      scene.getMlsMpmGpuParticleState?.()?.mechanicalSubsteps,
      activeViewState?.mlsMpmGpuParticleState?.mechanicalSubsteps,
      activeViewState?.gpuMechanics?.mechanicalSubsteps,
      driver?.demo?.gpuMechanics?.mechanicalSubsteps,
      currentResidentStepsPerSchedule()
    ];
    for (const candidate of candidates) {
      const count = Number(candidate);
      if (Number.isFinite(count) && count > 0) return Math.max(1, Math.round(count));
    }
    return currentResidentStepsPerSchedule();
  }

  function accumulateResidentSubvisibleMotion(motion) {
    const maxDx = finiteNumberOrNull(motion?.maxDisplacementM);
    if (motion?.status === 'motion-below-visible-threshold' && maxDx != null && maxDx > 0) {
      residentAccumulatedSubvisibleMotionM += maxDx;
      residentSubvisibleMotionBurstCount += 1;
    } else if (motion?.status === 'motion-proven') {
      residentAccumulatedSubvisibleMotionM = Math.max(0, maxDx ?? 0);
      residentSubvisibleMotionBurstCount = 0;
    }
    return {
      accumulatedSubvisibleMotionM: residentAccumulatedSubvisibleMotionM,
      subvisibleMotionBurstCount: residentSubvisibleMotionBurstCount,
      accumulatedMotionVisible: motion?.status === 'motion-below-visible-threshold'
        && residentAccumulatedSubvisibleMotionM >= (motion?.visibleThresholdM ?? Number.POSITIVE_INFINITY)
    };
  }

  async function buildDefaultRemoteResidentTaskGraph(context = {}) {
    const rawState = driver?.demo?.state?.particles ? driver.demo.state : null;
    if (!rawState) return null;
    const optionSource = typeof remoteResidentTaskGraphOptions === 'function'
      ? await remoteResidentTaskGraphOptions({ ...context, state: rawState })
      : (remoteResidentTaskGraphOptions || {});
    const remoteResidentGasPressure = currentGasPressureSummary(
      overlay.__sphResidentGasPressureSummary
        || activeViewStateGasPressure
        || (driver?.demo ? gasPressureSummary(driver.demo) : null)
    );
    return buildUlgSphMlsMpmRemoteSeedTaskGraph({
      ...optionSource,
      residentAmbientPressurePa: optionSource?.residentAmbientPressurePa
        ?? remoteResidentGasPressure?.pressureFeedback?.externalPressurePa
        ?? remoteResidentGasPressure?.externalPressurePa
        ?? 0,
      state: optionSource?.state || rawState,
      materialProperties: optionSource?.materialProperties || activeMaterialProperties(),
      extraCacheValues: {
        source: 'mounted-sph-phase-resident-scheduler',
        signature: context.signature || null,
        scheduleToken: context.scheduleToken || null,
        stepCount: context.stepCount || null,
        readbackMode: context.readbackMode || null,
        ...(optionSource?.extraCacheValues && typeof optionSource.extraCacheValues === 'object'
          ? optionSource.extraCacheValues
          : {})
      }
    });
  }

  async function refreshResidentInterfacesForExecution({
    execution,
    residentGasPressureForRefresh,
    residentProductMassForRefresh,
    residentReactionSummaryForRefresh,
    residentAuthorityHostForSchedule,
    residentComputeManagerMode = null,
    generation,
    scheduleToken,
    mode,
    interfaceRefreshToken,
    sourceCadence = 'resident-step-completed'
  }) {
    const refreshScene = scene;
    const ownsCurrentRefreshPublication = () =>
      sphResidentInterfaceSchedulePublicationIsCurrent({
        interfaceRefreshToken,
        currentInterfaceRefreshToken: residentInterfaceRefreshToken,
        generation,
        currentGeneration: particleSyncGeneration,
        overlayConnected: overlay.isConnected,
        resetRebuildPending,
        sceneCurrent: refreshScene === scene,
        scheduleToken,
        currentScheduleToken: pendingMlsMpmResidentStepsToken
      });
    const refreshStartMs = performance.now();
    const reportBase = {
      schema: 'peercompute.ulg.sph-demo-resident-interface-refresh.v0',
      status: 'resident-interface-refresh-pending',
      mode,
      interfaceRefreshToken,
      scheduleToken,
      generation,
      sourceCadence,
      startedAtMs: refreshStartMs,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
    if (ownsCurrentRefreshPublication()) {
      overlay.__sphResidentInterfaceRefresh = reportBase;
      publishResidentStageOrderTrace({
        status: 'resident-interface-refresh-pending',
        mode,
        scheduleToken,
        generation,
        sourceCadence
      });
    }
    try {
      const materialStartMs = performance.now();
      const materialInterfaceState = await refreshScene.refreshSphResidentMaterialInterfaceState?.({
        preferWebGpu: true,
        residentSteps: execution,
        materialProperties: activeMaterialProperties(),
        gasPressureSummary: residentGasPressureForRefresh,
        source: 'resident-physics-loop-material-interface-refresh',
        sourceCadence,
        publicationGuard: ownsCurrentRefreshPublication
      });
      const materialMs = performance.now() - materialStartMs;
      if (!ownsCurrentRefreshPublication()) {
        materialInterfaceState?.destroyMaterialInterfaceFieldBuffers?.({
          reason: 'stale-mounted-interface-refresh-after-material-stage'
        });
        return {
          ...reportBase,
          status: 'resident-interface-refresh-stale',
          materialInterfaceStatus: materialInterfaceState?.status ?? null,
          pressureInterfaceStatus: null,
          materialMs,
          pressureMs: 0,
          totalMs: performance.now() - refreshStartMs,
          completedAtMs: performance.now()
        };
      }
      const pressureStartMs = performance.now();
      const pressureInterfaceState = await refreshScene.refreshSphResidentPressureInterfaceState?.({
        preferWebGpu: true,
        gasPressureSummary: residentGasPressureForRefresh,
        residentProductMass: residentProductMassForRefresh,
        reactionSummary: residentReactionSummaryForRefresh,
        reactionTable: refreshScene.getSphReactionTable?.() || null,
        residentAuthorityHost: residentAuthorityHostForSchedule,
        residentComputeManagerMode,
        pressureInterfaceGasCellFieldImport: refreshScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldImport || null,
        pressureInterfaceGasCellFieldAdmission: refreshScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldAdmission || null,
        pressureInterfaceGasCellFieldImportStateKey: execution?.computeManagerTask?.stateKey || null,
        pressureInterfaceGasCellFieldImportSourceTaskId: execution?.computeManagerTask?.acceptedTaskId
          || execution?.commitDelta?.taskId
          || null,
        source: 'resident-physics-loop-pressure-interface-refresh',
        sourceCadence,
        publicationGuard: ownsCurrentRefreshPublication
      });
      const pressureMs = performance.now() - pressureStartMs;
      const totalMs = performance.now() - refreshStartMs;
      const currentRefreshPublication = ownsCurrentRefreshPublication();
      if (currentRefreshPublication) {
        overlay.__sphResidentMaterialInterfaceState = materialInterfaceState;
        overlay.__sphResidentPressureInterfaceState = pressureInterfaceState;
        updateResidentGasPressureSummary(overlay.__mlsMpmResidentStep);
        overlay.__sphResidentMaterialInterfaceStateError = null;
        overlay.__sphResidentPressureInterfaceStateError = null;
      }
      const report = {
        ...reportBase,
        status: currentRefreshPublication
          ? 'resident-interface-refresh-complete'
          : 'resident-interface-refresh-stale',
        materialInterfaceStatus: materialInterfaceState?.status ?? null,
        pressureInterfaceStatus: pressureInterfaceState?.status ?? null,
        materialMs,
        pressureMs,
        totalMs,
        completedAtMs: performance.now()
      };
      if (currentRefreshPublication) {
        overlay.__sphResidentInterfaceRefresh = report;
        updateResidentPerf({
          residentInterfaceRefreshes: (residentPerf.residentInterfaceRefreshes || 0) + 1,
          residentInterfaceRefreshMode: mode,
          residentInterfaceRefreshPending: mode === 'pipelined'
            && pendingResidentInterfaceRefreshPromise != null,
          lastResidentMaterialInterfaceRefreshMs: materialMs,
          lastResidentPressureInterfaceRefreshMs: pressureMs,
          lastResidentInterfaceRefreshMs: totalMs
        });
        publishResidentStageOrderTrace({
          status: report.status,
          mode,
          scheduleToken,
          generation,
          materialMs,
          pressureMs,
          totalMs,
          materialInterfaceStatus: report.materialInterfaceStatus,
          pressureInterfaceStatus: report.pressureInterfaceStatus
        });
      }
      return report;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const currentRefreshPublication = ownsCurrentRefreshPublication();
      const report = {
        ...reportBase,
        status: currentRefreshPublication
          ? 'resident-interface-refresh-error'
          : 'resident-interface-refresh-stale-error',
        error: message,
        totalMs: performance.now() - refreshStartMs,
        completedAtMs: performance.now()
      };
      if (currentRefreshPublication) {
        overlay.__sphResidentMaterialInterfaceStateError = message;
        overlay.__sphResidentPressureInterfaceStateError = message;
        overlay.__sphResidentInterfaceRefresh = report;
        updateResidentPerf({
          residentInterfaceRefreshMode: mode,
          residentInterfaceRefreshPending: mode === 'pipelined'
            && pendingResidentInterfaceRefreshPromise != null,
          lastResidentInterfaceRefreshMs: report.totalMs
        });
        publishResidentStageOrderTrace({
          status: 'resident-interface-refresh-error',
          mode,
          scheduleToken,
          generation,
          error: message,
          totalMs: report.totalMs
        });
      }
      return report;
    }
  }

  function startResidentInterfaceRefresh(context) {
    const mode = (
      context?.mode === 'blocking'
      || context?.mode === 'pipelined'
      || context?.mode === 'disabled'
    )
      ? context.mode
      : currentResidentInterfaceRefreshMode();
    const policy = currentPeerComputeRenderOwnershipPolicy();
    const warmupFrames = Math.max(
      0,
      Math.round(Number(
        policy?.residentInterfaceRefreshWarmupFrames
          ?? policy?.residentPlaybackCadencePolicy?.interfaceRefreshWarmupFrames
          ?? 0
      ) || 0)
    );
    if (mode === 'disabled') {
      residentInterfaceRefreshToken += 1;
      pendingResidentInterfaceRefreshPromise = null;
      overlay.__sphResidentInterfaceRefresh = {
        schema: 'peercompute.ulg.sph-demo-resident-interface-refresh.v0',
        status: 'resident-interface-refresh-disabled',
        mode,
        scheduleToken: context.scheduleToken,
        generation: context.generation,
        updatedAtMs: performance.now(),
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      updateResidentPerf({
        residentInterfaceRefreshMode: mode,
        residentInterfaceRefreshWarmupFrames: warmupFrames,
        residentInterfaceRefreshPending: false
      });
      return null;
    }
    if (mode === 'blocking') {
      const token = residentInterfaceRefreshToken + 1;
      residentInterfaceRefreshToken = token;
      pendingResidentInterfaceRefreshPromise = null;
      return refreshResidentInterfacesForExecution({
        ...context,
        mode,
        interfaceRefreshToken: token
      });
    }
    if (pendingResidentInterfaceRefreshPromise) {
      overlay.__sphResidentInterfaceRefresh = {
        schema: 'peercompute.ulg.sph-demo-resident-interface-refresh.v0',
        status: 'resident-interface-refresh-coalesced-pending',
        mode,
        scheduleToken: context.scheduleToken,
        generation: context.generation,
        reason: 'previous pipelined material/pressure interface refresh is still running',
        updatedAtMs: performance.now(),
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      updateResidentPerf({
        skippedResidentInterfaceRefreshes: (residentPerf.skippedResidentInterfaceRefreshes || 0) + 1,
        residentInterfaceRefreshMode: mode,
        residentInterfaceRefreshPending: true
      });
      return pendingResidentInterfaceRefreshPromise;
    }
    const residentSubmissionCount = Math.max(0, Math.round(Number(residentPerf.residentSubmissions) || 0));
    if (
      mode === 'pipelined'
      && context.requireBeforeNextResidentContinuation !== true
      && warmupFrames > 0
      && residentSubmissionCount < warmupFrames
    ) {
      overlay.__sphResidentInterfaceRefresh = {
        schema: 'peercompute.ulg.sph-demo-resident-interface-refresh.v0',
        status: 'resident-interface-refresh-deferred-for-presentation-warmup',
        mode,
        scheduleToken: context.scheduleToken,
        generation: context.generation,
        reason: 'initial worker-owned presentation frames are prioritized before cold material/pressure interface refresh',
        residentSubmissionCount,
        residentInterfaceRefreshWarmupFrames: warmupFrames,
        updatedAtMs: performance.now(),
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      updateResidentPerf({
        deferredResidentInterfaceRefreshes: (residentPerf.deferredResidentInterfaceRefreshes || 0) + 1,
        residentInterfaceRefreshMode: mode,
        residentInterfaceRefreshWarmupFrames: warmupFrames,
        residentInterfaceRefreshPending: false
      });
      publishResidentStageOrderTrace({
        status: 'resident-interface-refresh-deferred-for-presentation-warmup',
        mode,
        scheduleToken: context.scheduleToken,
        generation: context.generation,
        residentSubmissionCount,
        residentInterfaceRefreshWarmupFrames: warmupFrames
      });
      return null;
    }
    const token = residentInterfaceRefreshToken + 1;
    residentInterfaceRefreshToken = token;
    let promise = null;
    promise = refreshResidentInterfacesForExecution({
      ...context,
      mode,
      interfaceRefreshToken: token,
      sourceCadence: 'resident-step-completed-pipelined'
    }).finally(() => {
      if (
        pendingResidentInterfaceRefreshPromise === promise
        && residentInterfaceRefreshToken === token
      ) {
        pendingResidentInterfaceRefreshPromise = null;
        updateResidentPerf({
          residentInterfaceRefreshMode: currentResidentInterfaceRefreshMode(),
          residentInterfaceRefreshPending: false
        });
      }
    });
    pendingResidentInterfaceRefreshPromise = promise;
    updateResidentPerf({
      residentInterfaceRefreshMode: mode,
      residentInterfaceRefreshWarmupFrames: warmupFrames,
      residentInterfaceRefreshPending: true,
      residentInterfaceRefreshToken: token
    });
    return promise;
  }

  function mountedMechanicsStageWorkerLaneReport(status, extra = {}) {
    return {
      schema: 'peercompute.ulg.sph-demo-mounted-mechanics-stage-worker-lane.v0',
      enabled: initialResidentStageWorkersEnabled,
      status,
      source: 'mounted-sph-phase-resident-scheduler',
      updatedAtMs: performance.now(),
      ...extra
    };
  }

  function mountedWorkerPressureInterfaceGasCellImportDescriptor() {
    const pressureState = scene.getSphResidentPressureInterfaceState?.()
      || overlay.__sphResidentPressureInterfaceState
      || null;
    const publication = pressureState?.pressureInterfaceGasCellFieldImportPublication
      || scene.userData?.sphPressureInterfaceGasCellFieldImportPublication
      || null;
    const source = pressureState?.pressureInterfaceGasCellFieldImport
      || publication?.pressureInterfaceGasCellFieldImport
      || scene.userData?.sphPressureInterfaceGasCellFieldImport
      || null;
    return resolveMountedWorkerPressureInterfaceGasCellImportDescriptor({
      source,
      publication,
      device: initialRendererWebGpuDeviceResult?.device || null
    });
  }

  function mountedPressureInterfaceGasCellImportTelemetry() {
    const pressureState = scene.getSphResidentPressureInterfaceState?.()
      || overlay.__sphResidentPressureInterfaceState
      || null;
    const publication = pressureState?.pressureInterfaceGasCellFieldImportPublication
      || scene.userData?.sphPressureInterfaceGasCellFieldImportPublication
      || null;
    const importDescriptor = pressureState?.pressureInterfaceGasCellFieldImport
      || publication?.pressureInterfaceGasCellFieldImport
      || scene.userData?.sphPressureInterfaceGasCellFieldImport
      || null;
    return summarizeMountedPressureInterfaceGasCellImport({
      pressureState,
      publication,
      importDescriptor,
      device: initialRendererWebGpuDeviceResult?.device || null,
      schroederPromotionStatus:
        pressureState?.schroederPressureInterfaceGasCellFieldImportPromotionStatus
          || scene.userData?.sphPressureInterfaceGasCellFieldImportPublication?.status
          || null
    });
  }

  function currentSchroederAdoptedParticleStoragePublication(sourceExecution = null) {
    const sceneUserData = scene?.scene?.userData || scene?.userData || {};
    return sourceExecution?.schroederAdoptedParticleStoragePublication
      || sourceExecution?.finalStep?.schroederAdoptedParticleStoragePublication
      || sceneUserData.mlsMpmResidentSchroederAdoptedParticleStoragePublication
      || sceneUserData.schroederAdoptedParticleStoragePublication
      || overlay.__sphSchroederAdoptedParticleStoragePublication
      || null;
  }

  function schroederAdoptedParticleStorageTelemetry(sourceExecution = null, chain = null) {
    const publication = currentSchroederAdoptedParticleStoragePublication(sourceExecution);
    const hotBufferKey =
      publication?.hotBufferKey
      || sourceExecution?.schroederAdoptedParticleStorageContinuationHotBufferKey
      || sourceExecution?.finalStep?.schroederAdoptedParticleStorageContinuationHotBufferKey
      || null;
    const localResolverReady =
      publication?.schroederAdoptedParticleStorageLocalRetainedBufferResolverReady === true
      || publication?.schroederAdoptedParticleStorageLocalRetainedBufferResolver?.ready === true;
    const localResolver =
      publication?.schroederAdoptedParticleStorageLocalRetainedBufferResolver || null;
    const telemetry = {
      schema: 'peercompute.ulg.sph-demo-schroeder-adopted-particle-storage-telemetry.v0',
      status: publication?.status || 'schroeder-adopted-particle-storage-publication-pending',
      publicationAvailable: Boolean(publication),
      publicationStatus: publication?.status || null,
      publicationReason: publication?.reason || null,
      publicationHotBufferKey: hotBufferKey,
      descriptorStatus:
        publication?.descriptorStatus
        || publication?.schroederAdoptedParticleStorageDescriptor?.status
        || null,
      descriptorReady:
        publication?.descriptorReady === true
        || publication?.schroederAdoptedParticleStorageDescriptor?.ready === true,
      adopted:
        publication?.adopted === true
        || publication?.schroederAdoptedParticleStorageDescriptor?.adopted === true,
      // Adoption status straight off the executed step: distinguishes guard
      // skips (oscillation/no-topology-change/torn-group) from a storage
      // chain that never ran, which the publication skip reason cannot.
      adoptionStatus:
        sourceExecution?.finalStep?.schroederParticleStorageAdoptionStatus || null,
      localResolverStatus:
        publication?.schroederAdoptedParticleStorageLocalRetainedBufferResolverStatus
        || publication?.schroederAdoptedParticleStorageLocalRetainedBufferResolver?.status
        || null,
      localResolverReady,
      localResolverResolvedRefCount:
        publication?.schroederAdoptedParticleStorageLocalRetainedBufferResolvedRefCount
        ?? localResolver?.resolvedRetainedBufferRefCount
        ?? 0,
      continuationRequested: Boolean(hotBufferKey && localResolverReady),
      continuationScheduleStatus:
        chain?.schroederAdoptedParticleStorageContinuationScheduleStatus || null,
      workerRematerializationScheduled:
        chain?.schroederAdoptedParticleStorageWorkerRematerializationScheduled === true,
      workerRematerializationStatus:
        chain?.schroederAdoptedParticleStorageWorkerRematerializationStatus || null,
      workerRematerializationApplied:
        chain?.schroederAdoptedParticleStorageWorkerRematerializationApplied === true,
      continuationSourceHotBufferKey:
        chain?.schroederAdoptedParticleStorageContinuationSourceHotBufferKey || null,
      stageLocalResolverStatus:
        chain?.schroederAdoptedParticleStorageLocalResolverStatus || null,
      stageLocalResolverReady:
        chain?.schroederAdoptedParticleStorageLocalResolverReady === true,
      rawGpuBufferPeerComputeTransfer:
        publication?.rawGpuBufferTransferDetected === true
        || publication?.rawGpuBufferPeerComputeTransfer === true
        || chain?.schroederAdoptedParticleStorageLocalResolverRawGpuBufferPeerComputeTransfer === true,
      updatedAtMs: performance.now()
    };
    overlay.__sphSchroederAdoptedParticleStoragePublication = publication;
    overlay.__sphSchroederAdoptedParticleStorage = telemetry;
    if (scene?.scene?.userData) {
      scene.scene.userData.sphSchroederAdoptedParticleStorage = telemetry;
    }
    return telemetry;
  }

  function disposeMountedMechanicsStageWorkerRunner(reason = 'dispose') {
    try {
      mountedMechanicsStageWorkerRunner?.dispose?.();
    } catch {}
    mountedMechanicsStageWorkerRunner = null;
    mountedMechanicsStageWorkerRunnerHost = null;
    overlay.__sphMountedMechanicsStageWorkerRunnerStatus = {
      schema: 'peercompute.ulg.sph-demo-mounted-mechanics-stage-worker-runner.v0',
      status: 'disposed',
      reason,
      updatedAtMs: performance.now()
    };
  }

  function mountedMechanicsStageWorkerRunnerForHost(resolvedHost, sequence) {
    if (!mountedMechanicsStageWorkerRunner || mountedMechanicsStageWorkerRunnerHost !== resolvedHost) {
      disposeMountedMechanicsStageWorkerRunner(
        mountedMechanicsStageWorkerRunner ? 'host-changed' : 'initial-create'
      );
      mountedMechanicsStageWorkerRunner = resolvedHost.createUlgMechanicsResidentStageWorkerRunner({
        timeoutMs: 60000,
        requestIdPrefix: 'ulg-mounted-mechanics-stage-worker'
      });
      mountedMechanicsStageWorkerRunnerHost = resolvedHost;
      overlay.__sphMountedMechanicsStageWorkerRunnerStatus = {
        schema: 'peercompute.ulg.sph-demo-mounted-mechanics-stage-worker-runner.v0',
        status: 'ready',
        sequence,
        reusedAcrossSchedules: true,
        updatedAtMs: performance.now()
      };
    }
    return mountedMechanicsStageWorkerRunner;
  }

  function publishMountedMechanicsStageWorkerLane(status, extra = {}) {
    const report = mountedMechanicsStageWorkerLaneReport(status, extra);
    overlay.__sphMountedMechanicsStageWorkerLane = report;
    return report;
  }

  function maybeRunMountedMechanicsStageWorkerLane({
    host,
    signature,
    scheduleToken,
    generation,
    sourceExecution = null
  } = {}) {
    if (!initialResidentStageWorkersEnabled) return null;
    if (pendingMountedMechanicsStageWorkerLanePromise) {
      publishMountedMechanicsStageWorkerLane('worker-stage-lane-joining-pending-run', {
        signature,
        scheduleToken,
        generation
      });
      return pendingMountedMechanicsStageWorkerLanePromise;
    }
    const resolvedHost = host
      || peerComputeResidentAuthorityHost
      || residentAuthorityHost
      || runtime?.residentAuthorityHost
      || globalThis.__ulgResidentAuthorityHost
      || null;
    const adoptedStoragePendingTelemetry =
      schroederAdoptedParticleStorageTelemetry(sourceExecution);
    const sequence = mountedMechanicsStageWorkerLaneSequence + 1;
    mountedMechanicsStageWorkerLaneSequence = sequence;
    publishMountedMechanicsStageWorkerLane('worker-stage-lane-pending', {
      signature,
      scheduleToken,
      generation,
      sequence,
      workerCapabilityStatus: resolvedHost?.workerCapability?.status || null,
      schroederAdoptedParticleStoragePublicationStatus:
        adoptedStoragePendingTelemetry.publicationStatus,
      schroederAdoptedParticleStoragePublicationHotBufferKey:
        adoptedStoragePendingTelemetry.publicationHotBufferKey,
      schroederAdoptedParticleStorageLocalResolverReady:
        adoptedStoragePendingTelemetry.localResolverReady,
      schroederAdoptedParticleStorageContinuationRequested:
        adoptedStoragePendingTelemetry.continuationRequested,
      ...mountedPressureInterfaceGasCellImportTelemetry()
    });
    pendingMountedMechanicsStageWorkerLanePromise = (async () => {
      if (!resolvedHost || typeof resolvedHost.runMechanicsStageTaskChain !== 'function') {
        return publishMountedMechanicsStageWorkerLane('worker-stage-lane-blocked', {
          signature,
          scheduleToken,
          generation,
          sequence,
          blocker: 'resident-authority-host-stage-chain-required'
        });
      }
      if (typeof resolvedHost.createUlgMechanicsResidentStageWorkerRunner !== 'function') {
        return publishMountedMechanicsStageWorkerLane('worker-stage-lane-blocked', {
          signature,
          scheduleToken,
          generation,
          sequence,
          blocker: 'mechanics-stage-worker-runner-factory-required'
        });
      }
      if (typeof resolvedHost.publishWorkerRetainedMechanicsStageOutput !== 'function') {
        return publishMountedMechanicsStageWorkerLane('worker-stage-lane-blocked', {
          signature,
          scheduleToken,
          generation,
          sequence,
          blocker: 'worker-retained-publication-authority-required'
        });
      }
      const sphParticleState = scene.getSphGpuParticleState?.()
        || sourceExecution?.finalStep?.nextSphParticleState
        || null;
      const mlsMpmParticleState = scene.getMlsMpmGpuParticleState?.()
        || sourceExecution?.finalStep?.nextMlsMpmParticleState
        || null;
      if (!sphParticleState?.schema || !mlsMpmParticleState?.schema) {
        return publishMountedMechanicsStageWorkerLane('worker-stage-lane-blocked', {
          signature,
          scheduleToken,
          generation,
          sequence,
          blocker: 'scene-particle-states-required'
        });
      }
      const sameDeviceRetainedBufferImport = (
        sourceExecution?.sameDeviceRetainedBufferImport
        || sourceExecution?.finalStep?.sameDeviceRetainedBufferImport
        || sourceExecution?.finalStep?.g2pReconstruction?.sameDeviceRetainedBufferImport
        || sourceExecution?.finalStep?.g2pReconstruction?.gpuResult?.sameDeviceRetainedBufferImport
        || scene.userData?.mlsMpmResidentSameDeviceHotBufferSourcePublication?.sameDeviceRetainedBufferImport
        || null
      );
      const sameDeviceSourceHotBufferKey = sameDeviceRetainedBufferImport?.sameDevice === true
        ? (
            sameDeviceRetainedBufferImport.sourceHotBufferKey
            || sameDeviceRetainedBufferImport.hotBufferKey
            || sameDeviceRetainedBufferImport.hotBufferRecordKey
            || null
          )
        : null;
      const adoptedStorageBeforeStage =
        schroederAdoptedParticleStorageTelemetry(sourceExecution);
      const adoptedStorageContinuationHotBufferKey =
        adoptedStorageBeforeStage.localResolverReady
          ? adoptedStorageBeforeStage.publicationHotBufferKey
          : null;
      const workerRunner = mountedMechanicsStageWorkerRunnerForHost(resolvedHost, sequence);
      const pressureInterfaceGasCellFieldImportForWorkerLane =
        mountedWorkerPressureInterfaceGasCellImportDescriptor();
      const mountedWorkerGasPressureSummary = currentGasPressureSummary(
        overlay.__sphResidentGasPressureSummary
          || activeViewStateGasPressure
          || activeViewState?.gasPressureSummary
          || (driver?.demo ? gasPressureSummary(driver.demo) : null)
      );
      const mountedWorkerMaterialInterfaceState = scene.getSphResidentMaterialInterfaceState?.()
        || overlay.__sphResidentMaterialInterfaceState
        || scene.getSphResidentPressureInterfaceState?.()?.materialInterfaceField
        || null;
      const mountedWorkerMaterialInterfaceField =
        mountedWorkerMaterialInterfaceState?.materialInterfaceField
          || mountedWorkerMaterialInterfaceState;
      const includeMountedPressureInterfaceStage = Boolean(
        mountedWorkerMaterialInterfaceField?.schema
          && mountedWorkerGasPressureSummary
      );
      const includeMountedGasCellEosProducerStage = includeMountedPressureInterfaceStage
        && !pressureInterfaceGasCellFieldImportForWorkerLane
        && Boolean(
          mountedWorkerGasPressureSummary?.spatialGasSpeciesLedger
            || mountedWorkerGasPressureSummary?.pressureFeedback?.spatialGasSpeciesLedger
        );
      const stageResult = await resolvedHost.runMechanicsStageTaskChain({
          sphParticleState,
          mlsMpmParticleState,
          stageTaskIdPrefix: `ulg:mounted:mechanics-stage-worker:${sequence}`,
          preferWebGpu: true,
          useNativeTaskGraph: false,
          readbackMode: 'no-full-readback',
          compactSummaryScope: 'particle-visual',
          gridSpacingM: sphParticleState.smoothingLengthM,
          boxDimsM: scene.getBoxDimensionsM?.() || sceneBoxDimsM,
          dt: mlsMpmParticleState.mechanicsDtS ?? sphParticleState.dt ?? 0,
          gpuResidentLaneId: 'ulg:mounted:mechanics-stage-worker-lane',
          gpuResidentLaneStateKey: 'ulg:mounted:mechanics-stage-worker-state',
          gpuResidentLaneDomainKey: 'sph-phase-demo-mounted-stage-worker',
          gpuHubResidentStageWorkerRunner: workerRunner,
          gpuHubResidentStageWorkerModuleUrl: resolvedHost.ulgMechanicsResidentStageWorkerModulePath,
          sameDeviceRetainedBufferImport,
          includeGasCellEosProducerStage: includeMountedGasCellEosProducerStage,
          includePressureInterfaceStage: includeMountedPressureInterfaceStage,
          approveSameFramePressureInterfaceGridForces: includeMountedPressureInterfaceStage,
          gasPressureSummary: mountedWorkerGasPressureSummary,
          pressureSummary: mountedWorkerGasPressureSummary,
          pressureFeedback:
            mountedWorkerGasPressureSummary?.pressureFeedback
              || mountedWorkerGasPressureSummary
              || null,
          materialInterfaceField: mountedWorkerMaterialInterfaceField,
          pressureInterfaceGasCellFieldImport: pressureInterfaceGasCellFieldImportForWorkerLane,
          pressureInterfaceGasCellFieldAdmission:
            pressureInterfaceGasCellFieldImportForWorkerLane?.pressureInterfaceGasCellFieldAdmission
              || scene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldAdmission
              || null,
          ...(adoptedStorageContinuationHotBufferKey
            ? {
                schroederAdoptedParticleStorageContinuationHotBufferKey:
                  adoptedStorageContinuationHotBufferKey,
                schroederAdoptedParticleStorageContinuationConsumerMode: 'same-device'
              }
            : {}),
          gpuHubResidentStageWorkerOutputPublisher: (payload) => (
            resolvedHost.publishWorkerRetainedMechanicsStageOutput({
              ...payload,
              sameDeviceRetainedBufferImport
            })
          ),
          gpuHubResidentPressureInterfaceStageWorkerOutputPublisher:
            typeof resolvedHost.publishWorkerRetainedPressureInterfaceStageOutput === 'function'
              ? ((payload) => resolvedHost.publishWorkerRetainedPressureInterfaceStageOutput(payload))
              : null
      });
        const chain = stageResult?.mechanicsStageTaskChain || null;
        const adoptedStorageAfterStage =
          schroederAdoptedParticleStorageTelemetry(sourceExecution, chain);
        const hotBufferKey = chain?.workerCompactPublicationHotBufferKey || null;
        const hotBufferRecord = hotBufferKey
          ? resolvedHost.stateManager?.getHotBuffer?.(hotBufferKey)
          : null;
        const stateManagerWarmDeltas = resolvedHost.stateManager
          ?.getWarmDeltas?.('ulg-worker-retained-mechanics-publications') || {};
        const workerWarmDelta = Object.values(stateManagerWarmDeltas)
          .find((entry) => entry?.payload?.hotBufferKey === hotBufferKey) || null;
        const workerRetainedAccessContract = hotBufferRecord?.workerRetainedAccessContract
          || hotBufferRecord?.workerRetainedBufferImport?.workerRetainedAccessContract
          || workerWarmDelta?.payload?.workerRetainedAccessContract
          || null;
        const published = chain?.workerCompactPublicationCommitted === true;
        let workerRetainedContinuationPlan = null;
        if (
          hotBufferKey
          && published
          && typeof resolvedHost.planWorkerRetainedContinuation === 'function'
        ) {
          workerRetainedContinuationPlan = resolvedHost.planWorkerRetainedContinuation({
            hotBufferKey,
            workerRunner,
            requiredOutputFamilies: workerRetainedAccessContract?.outputFamilies
              || ['sph-particle-state', 'mls-mpm-mechanics'],
            consumerStageId: 'p2g',
            consumerLawNodeId: 'ulg-mls-mpm-mechanics-p2g-stage',
            requestedLaneId: 'ulg:mounted:mechanics-stage-worker-lane',
            requestedStateKey: 'ulg:mounted:mechanics-stage-worker-state'
          });
        }
        const stageLaneSummaries = chain?.gpuResidentLaneStageTaskLaneSummaries || {};
        const pressureStageLaneSummary = stageLaneSummaries.pressureInterface || null;
        const stageCopyBudgetPresent = Object.values(stageLaneSummaries)
          .some((summary) => Boolean(summary?.copyBudget));
        const stageCopyBudgetTotals = Object.values(stageLaneSummaries).reduce((totals, summary) => ({
          uploadBytes: totals.uploadBytes + Math.max(0, Number(summary?.copyBudgetUploadBytes) || 0),
          readbackBytes: totals.readbackBytes + Math.max(0, Number(summary?.copyBudgetReadbackBytes) || 0),
          retainedBytes: totals.retainedBytes + Math.max(0, Number(summary?.copyBudgetRetainedBytes) || 0),
          compactSummaryBytes:
            totals.compactSummaryBytes + Math.max(0, Number(summary?.copyBudgetCompactSummaryBytes) || 0)
        }), {
          uploadBytes: 0,
          readbackBytes: 0,
          retainedBytes: 0,
          compactSummaryBytes: 0
        });
        const stageBufferByteTotals = Object.values(stageLaneSummaries).reduce((totals, summary) => {
          const stateBytes = Math.max(0, Number(summary?.stateBufferByteLength) || 0);
          const thermoBytes = Math.max(0, Number(summary?.thermoBufferByteLength) || 0);
          const mechanicsBytes = Math.max(0, Number(summary?.mechanicsBufferByteLength) || 0);
          const gridBytes = Math.max(0, Number(summary?.gridBufferByteLength) || 0);
          const updatedGridBytes = Math.max(0, Number(summary?.updatedGridBufferByteLength) || 0);
          return {
            stateBufferByteLength: totals.stateBufferByteLength + stateBytes,
            thermoBufferByteLength: totals.thermoBufferByteLength + thermoBytes,
            mechanicsBufferByteLength: totals.mechanicsBufferByteLength + mechanicsBytes,
            gridBufferByteLength: totals.gridBufferByteLength + gridBytes,
            updatedGridBufferByteLength: totals.updatedGridBufferByteLength + updatedGridBytes,
            totalByteLength: totals.totalByteLength
              + stateBytes
              + thermoBytes
              + mechanicsBytes
              + gridBytes
              + updatedGridBytes
          };
        }, {
          stateBufferByteLength: 0,
          thermoBufferByteLength: 0,
          mechanicsBufferByteLength: 0,
          gridBufferByteLength: 0,
          updatedGridBufferByteLength: 0,
          totalByteLength: 0
        });
      return publishMountedMechanicsStageWorkerLane(
          published ? 'worker-stage-lane-published' : 'worker-stage-lane-executed',
          {
            signature,
            scheduleToken,
            generation,
            sequence,
            authorityHostStatus: resolvedHost.status || null,
            authorityHostSource: resolvedHost.source || null,
            authorityHostNodeId: resolvedHost.nodeKernel?.nodeId || resolvedHost.nodeId || null,
            stateManagerWarmDeltaScope: 'ulg-worker-retained-mechanics-publications',
            stateManagerWarmDeltaFound: Boolean(workerWarmDelta),
            stateManagerWarmDeltaStatus: workerWarmDelta?.payload?.status || null,
            sameDeviceRetainedBufferImportAvailable:
              sameDeviceRetainedBufferImport?.sameDevice === true && Boolean(sameDeviceSourceHotBufferKey),
            sameDeviceRetainedBufferImportSourceHotBufferKey: sameDeviceSourceHotBufferKey,
            schroederAdoptedParticleStoragePublicationStatus:
              adoptedStorageAfterStage.publicationStatus,
            schroederAdoptedParticleStoragePublicationHotBufferKey:
              adoptedStorageAfterStage.publicationHotBufferKey,
            schroederAdoptedParticleStorageDescriptorReady:
              adoptedStorageAfterStage.descriptorReady,
            schroederAdoptedParticleStorageLocalResolverStatus:
              adoptedStorageAfterStage.localResolverStatus,
            schroederAdoptedParticleStorageLocalResolverReady:
              adoptedStorageAfterStage.localResolverReady,
            schroederAdoptedParticleStorageLocalResolverResolvedRefCount:
              adoptedStorageAfterStage.localResolverResolvedRefCount,
            schroederAdoptedParticleStorageContinuationRequested:
              adoptedStorageAfterStage.continuationRequested,
            schroederAdoptedParticleStorageContinuationScheduleStatus:
              adoptedStorageAfterStage.continuationScheduleStatus,
            schroederAdoptedParticleStorageWorkerRematerializationScheduled:
              adoptedStorageAfterStage.workerRematerializationScheduled,
            schroederAdoptedParticleStorageWorkerRematerializationStatus:
              adoptedStorageAfterStage.workerRematerializationStatus,
            schroederAdoptedParticleStorageWorkerRematerializationApplied:
              adoptedStorageAfterStage.workerRematerializationApplied,
            schroederAdoptedParticleStorageContinuationSourceHotBufferKey:
              adoptedStorageAfterStage.continuationSourceHotBufferKey,
            schroederAdoptedParticleStorageStageLocalResolverStatus:
              adoptedStorageAfterStage.stageLocalResolverStatus,
            schroederAdoptedParticleStorageStageLocalResolverReady:
              adoptedStorageAfterStage.stageLocalResolverReady,
            schroederAdoptedParticleStorageRawGpuBufferPeerComputeTransfer:
              adoptedStorageAfterStage.rawGpuBufferPeerComputeTransfer,
            ...mountedPressureInterfaceGasCellImportTelemetry(),
            mountedWorkerLaneRunnerReusedAcrossSchedules: true,
            mountedWorkerLanePressureInterfaceStageIncluded: includeMountedPressureInterfaceStage,
            mountedWorkerLaneGasCellEosProducerStageIncluded: includeMountedGasCellEosProducerStage,
            mountedWorkerLanePressureInterfaceGasCellImportTransferStatus:
              pressureInterfaceGasCellFieldImportForWorkerLane
                ? 'worker-lane-retained-import-descriptor-posted'
                : mountedPressureInterfaceGasCellImportTelemetry().mountedWorkerLanePressureInterfaceGasCellImportTransferStatus,
            mountedWorkerLanePressureInterfaceGasCellImportDescriptorReady:
              Boolean(pressureInterfaceGasCellFieldImportForWorkerLane),
            mountedWorkerLanePressureInterfaceGasCellImportWorkerRetainedRefCount:
              pressureInterfaceGasCellFieldImportForWorkerLane?.workerRetainedGasPressureBufferRefs?.length ?? 0,
            mountedWorkerLanePressureInterfaceGasCellImportRetainedRefCount:
              pressureInterfaceGasCellFieldImportForWorkerLane?.retainedGasPressureBufferRefs?.length ?? 0,
            pressureInterfaceWorkerLaneSummaryPresent: Boolean(pressureStageLaneSummary),
            pressureInterfaceWorkerLaneGasCellFieldImportReady:
              pressureStageLaneSummary?.pressureInterfaceGasCellFieldImportReady === true,
            pressureInterfaceWorkerLaneRetainedLocalPressureGradientReady:
              pressureStageLaneSummary?.pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady === true,
            pressureInterfaceWorkerLaneRetainedGasPressureCellsBuffer:
              pressureStageLaneSummary?.pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer === true,
            pressureInterfaceWorkerLaneGasPressureCellRowsBufferRetained:
              pressureStageLaneSummary?.pressureInterfaceGasPressureCellRowsBufferRetained === true,
            pressureInterfaceWorkerLaneGasPressureCellRowsBufferBorrowed:
              pressureStageLaneSummary?.pressureInterfaceGasPressureCellRowsBufferBorrowed === true,
            pressureInterfaceWorkerLaneRetainedRowConsumptionStatus:
              pressureStageLaneSummary?.pressureInterfaceRetainedRowConsumptionStatus
                || chain?.pressureInterfaceRetainedRowConsumptionStatus
                || null,
            stageChainStatus: chain?.status || null,
            gpuResidentLaneStagePlanLaneId: chain?.gpuResidentLaneStagePlanLaneId || null,
            gpuResidentLaneStagePlanStateKey: chain?.gpuResidentLaneStagePlanStateKey || null,
            gpuResidentLaneStagePlanContractSchema: chain?.gpuResidentLaneStagePlanContractSchema || null,
            gpuHubResidentStageExecutorMode: chain?.gpuHubResidentStageExecutorMode || null,
            gpuResidentLaneStageExecutionStatus: chain?.gpuResidentLaneStageExecutionStatus || null,
            gpuResidentLaneStageExecutionStageOrder:
              chain?.gpuResidentLaneStageExecutionStageOrder || [],
            gpuResidentLaneStageExecutionAuthorityPath:
              chain?.gpuResidentLaneStageExecutionAuthorityPath || null,
            gpuResidentLaneStageExecutionUsedGpuHubExecutors:
              chain?.gpuResidentLaneStageExecutionUsedGpuHubExecutors ?? null,
            gpuResidentLaneStageExecutionWorkerRunnerSupplied:
              chain?.gpuResidentLaneStageExecutionWorkerRunnerSupplied ?? null,
            gpuResidentLaneStageExecutionWorkerResidencyStatuses:
              chain?.gpuResidentLaneStageExecutionWorkerResidencyStatuses || {},
            gpuResidentLaneStageExecutionStateFamilyConflictPolicy:
              chain?.gpuResidentLaneStageExecutionStateFamilyConflictPolicy || null,
            gpuResidentLaneStageExecutionStateFamilyConflictDeferralCount:
              chain?.gpuResidentLaneStageExecutionStateFamilyConflictDeferralCount ?? null,
            gpuResidentLaneStageTaskBackends: chain?.gpuResidentLaneStageTaskBackends || {},
            gpuResidentLaneStageTaskReadbackModes:
              chain?.gpuResidentLaneStageTaskReadbackModes || {},
            gpuResidentLaneStageTaskNormalHotLoopReadbackFree:
              chain?.gpuResidentLaneStageTaskNormalHotLoopReadbackFree || {},
            gpuResidentLaneStageTaskFenceSatisfied: chain?.gpuResidentLaneStageTaskFenceSatisfied || {},
            gpuResidentLaneStageTaskCopyBudgets: Object.fromEntries(
              Object.entries(stageLaneSummaries)
                .map(([stageId, summary]) => [stageId, summary?.copyBudget || null])
            ),
            gpuResidentLaneStageTaskCopyBudgetStatus: stageCopyBudgetPresent
              ? 'stage-copy-budgets-recorded'
              : 'stage-copy-budgets-not-present-worker-summary',
            gpuResidentLaneStageTaskCopyBudgetTotals: stageCopyBudgetTotals,
            gpuResidentLaneStageTaskBufferByteTotals: stageBufferByteTotals,
            workerCompactPublicationCandidateStatus: chain?.workerCompactPublicationCandidateStatus || null,
            workerCompactPublicationCandidateSameDeviceRetainedBufferImportAvailable:
              chain?.workerCompactPublicationCandidateSameDeviceRetainedBufferImportAvailable === true,
            workerCompactPublicationCandidateSameDeviceSourceHotBufferKey:
              chain?.workerCompactPublicationCandidateSameDeviceSourceHotBufferKey || null,
            workerCompactPublicationCandidateLocalMaterializationStatus:
              chain?.workerCompactPublicationCandidateLocalMaterializationStatus || null,
            workerCompactPublicationCandidateAcceptedMaterializationModes:
              chain?.workerCompactPublicationCandidateAcceptedMaterializationModes || [],
            workerCompactPublicationStatus: chain?.workerCompactPublicationStatus || null,
            workerCompactPublicationCommitted: published,
            workerCompactPublicationHotBufferKey: hotBufferKey,
            workerCompactPublicationCommitDeltaTaskId:
              chain?.workerCompactPublicationCommitDeltaTaskId || null,
            workerCompactPublicationSameDeviceRetainedBufferImportAvailable:
              chain?.workerCompactPublicationSameDeviceRetainedBufferImportAvailable === true,
            workerCompactPublicationSameDeviceSourceHotBufferKey:
              chain?.workerCompactPublicationSameDeviceSourceHotBufferKey || null,
            workerCompactPublicationRecordSchema: hotBufferRecord?.schema || null,
            workerCompactPublicationRecordStatus: hotBufferRecord?.status || null,
            workerCompactPublicationRecordStateKey: hotBufferRecord?.stateKey || null,
            workerCompactPublicationRecordSourceStage: hotBufferRecord?.sourceStage || null,
            workerCompactPublicationRecordWorkerLocal: hotBufferRecord?.workerLocal === true,
            workerCompactPublicationRecordSameDevice: hotBufferRecord?.sameDevice === true,
            workerCompactPublicationRecordCopyMode: hotBufferRecord?.copyMode || null,
            workerCompactPublicationRecordSameDeviceRetainedBufferImportAvailable:
              hotBufferRecord?.sameDeviceRetainedBufferImportAvailable === true,
            workerCompactPublicationRecordSameDeviceSourceHotBufferKey:
              hotBufferRecord?.sameDeviceSourceHotBufferKey || null,
            workerCompactPublicationRecordLocalBufferRefCount:
              hotBufferRecord?.localBufferRefs?.length ?? null,
            workerCompactPublicationRecordWorkerRetainedBufferRefCount:
              hotBufferRecord?.workerRetainedBufferRefs?.length ?? null,
            workerCompactPublicationRecordHasWorkerRunner: Boolean(hotBufferRecord?.workerRunner),
            workerRetainedAccessContractSchema: workerRetainedAccessContract?.schema || null,
            workerRetainedAccessContractStatus: workerRetainedAccessContract?.status || null,
            workerRetainedAccessContractWorkerContinuationRequired:
              workerRetainedAccessContract?.workerContinuationRequired === true,
            workerRetainedAccessContractMainThreadGpuHandlesAvailable:
              workerRetainedAccessContract?.mainThreadGpuHandlesAvailable === true,
            workerRetainedAccessContractSameDeviceRetainedBufferImportAvailable:
              workerRetainedAccessContract?.sameDeviceRetainedBufferImportAvailable === true,
            workerRetainedAccessContractSameDeviceSourceHotBufferKey:
              workerRetainedAccessContract?.sameDeviceSourceHotBufferKey || null,
            workerRetainedAccessContractLocalMaterializationStatus:
              workerRetainedAccessContract?.localMaterializationStatus || null,
            workerRetainedAccessContractLocalMaterializationBlocker:
              workerRetainedAccessContract?.localMaterializationBlocker || null,
            workerRetainedAccessContractAcceptedConsumerModes:
              workerRetainedAccessContract?.acceptedConsumerModes || [],
            workerRetainedAccessContractAcceptedMaterializationModes:
              workerRetainedAccessContract?.acceptedMaterializationModes || [],
            workerRetainedAccessContractOutputFamilies:
              workerRetainedAccessContract?.outputFamilies || [],
            workerRetainedAccessContractLocalBufferRefCount:
              workerRetainedAccessContract?.localBufferRefs?.length ?? null,
            workerRetainedAccessContractWorkerRetainedBufferRefCount:
              workerRetainedAccessContract?.workerRetainedBufferRefs?.length ?? null,
            workerRetainedContinuationPlanStatus:
              workerRetainedContinuationPlan?.status || null,
            workerRetainedContinuationPlanConsumerMode:
              workerRetainedContinuationPlan?.consumerMode || null,
            workerRetainedContinuationPlanWorkerRunnerAvailable:
              workerRetainedContinuationPlan?.workerRunnerAvailable === true,
            workerRetainedContinuationPlanSameDeviceRetainedBufferImportAvailable:
              workerRetainedContinuationPlan?.sameDeviceRetainedBufferImportAvailable === true,
            workerRetainedContinuationPlanSameDeviceSourceHotBufferKey:
              workerRetainedContinuationPlan?.sameDeviceSourceHotBufferKey || null,
            workerRetainedContinuationPlanUseWorkerInput:
              workerRetainedContinuationPlan?.useWorkerRetainedInput === true,
            workerRetainedContinuationPlanMissingOutputFamilies:
              workerRetainedContinuationPlan?.missingOutputFamilies || [],
            workerRetainedContinuationPlanWorkerRetainedBufferRefCount:
              workerRetainedContinuationPlan?.workerRetainedBufferRefCount ?? null,
            workerRetainedContinuationPlanLocalBufferRefCount:
              workerRetainedContinuationPlan?.localBufferRefCount ?? null,
            renderHandoffStatus: published
              ? 'blocked-worker-gpu-handles-not-main-thread-renderable'
              : 'blocked-worker-publication-required',
            nextRequiredImplementation:
              'main-thread-render-import-from-worker-retained-compact-surface-or-same-device-renderer'
          }
      );
    })().catch((error) => publishMountedMechanicsStageWorkerLane('worker-stage-lane-error', {
      signature,
      scheduleToken,
      generation,
      sequence,
      error: error instanceof Error ? error.message : String(error)
    })).finally(() => {
      pendingMountedMechanicsStageWorkerLanePromise = null;
      renderStatus();
      updateWarningBanner();
    });
    return pendingMountedMechanicsStageWorkerLanePromise;
  }

  let consecutiveStaleResidentSchedules = 0;
  const MAX_CONSECUTIVE_STALE_RESIDENT_SCHEDULES = 8;

  function scheduleMlsMpmResidentSteps({
    stepCount = currentResidentStepsPerSchedule(),
    workerLaneProgressEverySteps = 1,
    readbackMode = SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
    continueFromResidentState = false,
    continuationBudget = RESIDENT_CONTINUATION_CHAIN_BUDGET,
    generation = particleSyncGeneration,
    manualIntent = false,
    force = false
  } = {}) {
    if (!simulationRuntimeAdmission.ready) {
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: simulationRuntimeBlocked()
          ? 'resident-auto-schedule-blocked-by-runtime-prerequisite'
          : 'resident-auto-schedule-waiting-for-worker-bootstrap',
        residentAuto: Boolean(initialResidentAutoEnabled),
        runtimeAdmission: simulationRuntimeAdmission,
        updatedAtMs: performance.now()
      };
      return;
    }
    // Single authority: the plain SPH CPU reference owns its physics AND its
    // CPU surface rendering. Auto-scheduling resident mlsmpm steps alongside
    // it draws native webgpu surfaces UNDER the CPU particle geometry - the
    // mixed-source overlay the no-overlay architecture forbids. Explicit
    // scene.refreshMlsMpmResidentSteps calls (diagnostic proofs) bypass this.
    if (mechanicsModeFromControls() === 'sph') return;
    if (
      residentPostStepPresentationGate?.active
      && Number(residentPostStepPresentationGate.generation) === Number(generation)
    ) {
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: 'resident-auto-schedule-held-for-current-native-presentation',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentPostStepPresentationGate,
        updatedAtMs: performance.now()
      };
      return;
    }
    if (residentStartupPresentationGate?.active) {
      const deferredManualSchedule = (manualIntent === true || !initialResidentAutoEnabled)
        && !force && generation === particleSyncGeneration
        && deferResidentStartupPresentationManualIntent({
          kind: 'resident-schedule',
          scheduleOptions: {
            stepCount,
            workerLaneProgressEverySteps,
            readbackMode,
            continueFromResidentState,
            continuationBudget,
            manualIntent,
            force: false
          },
          reason: 'manual resident schedule arrived before the first native presentation proof'
        });
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: deferredManualSchedule
          ? 'resident-manual-schedule-deferred-for-initial-native-presentation'
          : 'resident-auto-schedule-held-for-initial-native-presentation',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentInitialVisualRefresh: true,
        deferredManualSchedule,
        residentStartupPresentationGate,
        updatedAtMs: performance.now()
      };
      return;
    }
    const requestedStepCount = Math.max(1, Math.round(Number(stepCount) || 1));
    const requestedWorkerLaneProgressEverySteps = Math.max(
      1,
      Math.round(Number(workerLaneProgressEverySteps) || 1)
    );
    const normalizedStepCount = resolveSphResidentScheduleStepCount({
      requestedStepCount,
      schroederSimulationEnabled: initialSchroederSimulationConfig.enabled,
      workerLaneActive: initialWorkerOwnedResidentLaneReady
    });
    const residentExecutionPolicy = residentExecutionPolicyFromUrl();
    const schroederExecutionOptions = schroederResidentExecutionOptionsFromConfig();
    const baseSignature = mlsMpmResidentStepsSignature({
      stepCount: normalizedStepCount,
      workerLaneProgressEverySteps: requestedWorkerLaneProgressEverySteps,
      readbackMode,
      ...residentExecutionPolicy,
      ...schroederExecutionOptions
    });
    const signature = baseSignature
      ? `${baseSignature}|sync=${generation}|continue=${Boolean(continueFromResidentState)}`
      : null;
    const scheduleAdmission = resolveSphResidentScheduleAdmission({
      signature,
      pendingSignature: pendingMlsMpmResidentStepsSignature,
      force
    });
    if (!scheduleAdmission.admit) return;
    overlay.__mlsMpmResidentRequestedReadbackMode = readbackMode;
    overlay.__mlsMpmResidentExecutionPolicy = residentExecutionPolicy;
    overlay.__sphSchroederSimulationConfig = initialSchroederSimulationConfig;
    overlay.__mlsMpmSchroederExecutionOptions = schroederExecutionOptions;
    const scheduleToken = pendingMlsMpmResidentStepsToken + 1;
    pendingMlsMpmResidentStepsToken = scheduleToken;
    const scheduledScene = scene;
    pendingMlsMpmResidentStepsSignature = signature;
    // Durable schedule trace: each stage of this schedule's lifecycle lands
    // here so a wedged refresh is diagnosable from the page (the pending
    // record alone cannot say WHERE a schedule stalled).
    const traceResidentSchedule = (stage, extra = {}) => {
      const trace = overlay.__sphResidentScheduleTrace || (overlay.__sphResidentScheduleTrace = []);
      trace.push({ scheduleToken, stage, atMs: performance.now(), ...extra });
      if (trace.length > 64) trace.splice(0, trace.length - 64);
    };
    traceResidentSchedule('scheduled', {
      continueFromResidentState: Boolean(continueFromResidentState),
      execPresent: Boolean(overlay.__mlsMpmResidentSteps)
    });
    overlay.__mlsMpmResidentStepsPending = {
      schema: 'peercompute.ulg.sph-demo-resident-pending.v0',
      status: force ? 'resident-execution-force-rescheduled' : 'resident-execution-pending',
      signature,
      scheduleToken,
      stepCount: normalizedStepCount,
      readbackMode,
      continueFromResidentState: Boolean(continueFromResidentState),
      residentExecutionPolicy,
      schroederSimulationConfig: initialSchroederSimulationConfig,
      schroederExecutionOptions,
      generation,
      startedAtMs: performance.now()
    };
    publishResidentStageOrderTrace({
      status: force ? 'resident-execution-force-rescheduled' : 'resident-execution-pending',
      signature,
      scheduleToken,
      stepCount: normalizedStepCount,
      readbackMode,
      continueFromResidentState: Boolean(continueFromResidentState),
      residentExecutionPolicy,
      schroederSimulationConfig: initialSchroederSimulationConfig,
      schroederExecutionOptions,
      generation
    });
    overlay.__mlsMpmResidentStepsSlow = null;
    let scheduleContinuation = false;
    let scheduleLatestGeneration = false;
    let restartPlaybackContinuation = false;
    // W4b: set when the settled execution is a worker-owned resident-lane
    // batch. Its continuation issues directly from schedule completion (the
    // batch itself is the pacing) instead of the per-step rAF chain.
    let workerLaneScheduleCompletionContinuation = false;
    // Any continuation that crosses an await must retain the exact mounted
    // scene and schedule identity it began with.  In particular, reset can
    // replace the scene and advance its generation while a native candidate
    // completion is settling; that old receipt must not publish into the new
    // scene's overlay state.
    const residentScheduleIsCurrent = () => (
      sphResidentSchedulePublicationIsCurrent({
        overlayConnected: overlay.isConnected,
        resetRebuildPending,
        sceneCurrent: scene === scheduledScene,
        generation,
        currentGeneration: particleSyncGeneration,
        scheduleToken,
        currentScheduleToken: pendingMlsMpmResidentStepsToken
      })
    );
    const discardStaleResidentPresentationContinuation = () => {
      scheduleContinuation = false;
      restartPlaybackContinuation = false;
    };
    const residentStartMs = performance.now();
    const slowNoticeTimer = window.setTimeout(() => {
      if (
        pendingMlsMpmResidentStepsSignature !== signature
        || pendingMlsMpmResidentStepsToken !== scheduleToken
        || scene.getMlsMpmResidentSteps?.()?.schema
        || !overlay.isConnected
        || generation !== particleSyncGeneration
      ) {
        return;
      }
      const elapsedMs = performance.now() - residentStartMs;
      overlay.__mlsMpmResidentStepsSlow = {
        schema: 'peercompute.ulg.sph-demo-slow-resident-execution.v0',
        status: 'resident-execution-slow-current-batch-retained',
        signature,
        scheduleToken,
        stepCount: normalizedStepCount,
        readbackMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        generation,
        elapsedMs,
        noticedAtMs: performance.now(),
        resubmitted: false,
        reason: 'normal cold resident submissions can exceed the short UI warning window'
      };
      updateResidentPerf({
        residentStepsPerSchedule: currentResidentStepsPerSchedule(),
        lastResidentSlowNoticeMs: elapsedMs
      });
      renderStatus();
      updateWarningBanner();
    }, RESIDENT_PENDING_SLOW_NOTICE_MS);
    const watchdogTimer = window.setTimeout(() => {
      if (
        pendingMlsMpmResidentStepsSignature !== signature
        || pendingMlsMpmResidentStepsToken !== scheduleToken
        || scene.getMlsMpmResidentSteps?.()?.schema
        || !overlay.isConnected
        || generation !== particleSyncGeneration
      ) {
        return;
      }
      const elapsedMs = performance.now() - residentStartMs;
      overlay.__mlsMpmResidentStepsPending = {
        ...(overlay.__mlsMpmResidentStepsPending || {}),
        status: 'resident-execution-watchdog-current-submission-retained',
        elapsedMs,
        noticedAtMs: performance.now(),
        resubmitted: false
      };
      overlay.__mlsMpmResidentStepsSlow = {
        ...(overlay.__mlsMpmResidentStepsSlow || {}),
        schema: 'peercompute.ulg.sph-demo-slow-resident-execution.v0',
        status: 'resident-execution-watchdog-current-submission-retained',
        signature,
        scheduleToken,
        stepCount: normalizedStepCount,
        readbackMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        generation,
        elapsedMs,
        noticedAtMs: performance.now(),
        resubmitted: false,
        reason:
          'resident execution exceeded the watchdog interval; the single in-flight GPU submission remains authoritative'
      };
      publishResidentStageOrderTrace({
        status: 'resident-execution-watchdog-current-submission-retained',
        reason:
          'resident execution exceeded the watchdog interval; the single in-flight GPU submission remains authoritative',
        signature,
        scheduleToken,
        stepCount: normalizedStepCount,
        readbackMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        schroederSimulationConfig: initialSchroederSimulationConfig,
        schroederExecutionOptions,
        generation
      });
      updateResidentPerf({
        residentStepsPerSchedule: currentResidentStepsPerSchedule(),
        lastResidentWatchdogMs: elapsedMs
      });
      renderStatus();
      updateWarningBanner();
    }, RESIDENT_PENDING_WATCHDOG_MS);
    const residentComputeManagerModeForSchedule = currentResidentComputeManagerMode();
    const residentComputeManagerForSchedule = residentComputeManagerModeForSchedule === 'direct'
      ? null
      : resolveResidentComputeManager();
    if (residentComputeManagerModeForSchedule === 'direct') {
      overlay.__sphResidentComputeManager = {
        schema: 'peercompute.ulg.sph-demo-resident-compute-manager.v0',
        status: 'policy-bypassed-direct-resident-execution',
        source: null,
        submitTask: false,
        mode: residentComputeManagerModeForSchedule,
        updatedAtMs: performance.now()
      };
    }
    const residentComputeManagerSource = overlay.__sphResidentComputeManager?.source || null;
    const allowPeerComputeStateManagerForSchedule =
      residentComputeManagerModeForSchedule !== 'direct'
      && (!residentComputeManagerForSchedule
      || residentComputeManagerSource === 'peercompute-resident-authority-host'
      || residentComputeManagerSource === 'residentAuthorityHost.computeManager'
      || residentComputeManagerSource === 'runtime.residentAuthorityHost.computeManager'
      || residentComputeManagerSource === 'global.__ulgResidentAuthorityHost.computeManager');
    const residentStateManagerForSchedule = resolveResidentStateManager({
      allowPeerComputeAuthorityHost: allowPeerComputeStateManagerForSchedule
    });
    const computeTaskModulePathForSchedule = residentComputeTaskModulePath
      || peerComputeResidentAuthorityHost?.computeTaskModulePath
      || residentComputeManagerForSchedule?.ulgResidentComputeTaskModulePath
      || undefined;
    const residentAuthorityHostForSchedule = peerComputeResidentAuthorityHost
      || residentAuthorityHost
      || runtime?.residentAuthorityHost
      || globalThis.__ulgResidentAuthorityHost
      || null;
    const gasPressureForSchedule = currentGasPressureSummary(
      overlay.__sphResidentGasPressureSummary
        || activeViewStateGasPressure
        || (driver?.demo ? gasPressureSummary(driver.demo) : null)
    );
    let residentStepsInvocationProgress = null;
    let remoteRefreshPreludePromise = Promise.resolve(null);
    if (enableRemoteResidentTaskGraphRefresh) {
      overlay.__sphRemoteResidentTaskGraphRefresh = remoteResidentTaskGraphRefreshTelemetry('pending', {
        enabled: true,
        signature,
        scheduleToken,
        stepCount: normalizedStepCount,
        readbackMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        schroederSimulationConfig: initialSchroederSimulationConfig,
        schroederExecutionOptions,
        generation
      });
      remoteRefreshPreludePromise = runRemoteResidentTaskGraphRefreshPrelude({
        enabled: true,
        host: residentAuthorityHostForSchedule,
        graph: remoteResidentTaskGraph,
        graphFactory: remoteResidentTaskGraphFactory || (remoteResidentTaskGraph ? null : buildDefaultRemoteResidentTaskGraph),
        refreshOptions: remoteResidentTaskGraphRefreshOptions,
        context: {
          overlay,
          scene,
          runtime,
          signature,
          scheduleToken,
          stepCount: normalizedStepCount,
          readbackMode,
          continueFromResidentState: Boolean(continueFromResidentState),
          continuationBudget,
          generation,
          force: Boolean(force),
          residentExecutionPolicy,
          schroederSimulationConfig: initialSchroederSimulationConfig,
          schroederExecutionOptions,
          computeManager: residentComputeManagerForSchedule,
          residentStateManager: residentStateManagerForSchedule,
          residentComputeManagerMode: residentComputeManagerModeForSchedule,
          computeTaskModulePath: computeTaskModulePathForSchedule
        }
      }).then((report) => {
        if (residentScheduleIsCurrent()) {
          overlay.__sphRemoteResidentTaskGraphRefresh = {
            ...report,
            signature,
            scheduleToken,
            stepCount: normalizedStepCount,
            readbackMode,
            continueFromResidentState: Boolean(continueFromResidentState),
            generation
          };
        }
        return report;
      });
    }
    const mountedResidentSchedulePromise = remoteRefreshPreludePromise.then(() => {
      if (!residentScheduleIsCurrent()) return null;
      traceResidentSchedule('refresh-invoked');
      const refreshPromise = scheduledScene.refreshMlsMpmResidentSteps?.({
      ambientPressurePa: initialAmbientPressurePaOverride,
      // The transport's implicit atmosphere stands in for the pressure support
      // that coarse explicit air parcels (~7 cm) cannot yet give each other:
      // they act on the grid only within ~5 mm (with it off, measured
      // 2026-11-16, the air sank into the lower 40% of the box). In room air
      // the stand-in takes the explicit atmosphere's own initial density, so
      // the box's air is neutral and only warmer or lighter gas rises; a dry
      // 1.2041 kg/m^3 stand-in lifted 50%-RH air by ~2 cm/s^2. Vacuum keeps
      // the default. Set it to 0 once air lives on SS levels matching its size
      // (plan/todo/first-class-air.md).
      ambientReferenceDensityKgPerM3:
        explicitAtmosphereReferenceDensityKgPerM3(activeViewState?.environmentInitialization, {
          multiLevelExplicitAir:
            (Number(activeViewState?.schroederConfig?.maxLevel ?? initialSchroederMaxLevel ?? 0)
              > Number(activeViewState?.schroederConfig?.minLevel ?? initialSchroederMinLevel ?? 0))
            || initialSchroederLevelChainMechanicsEnabled === true
            || initialSchroederTwoLevelMechanicsEnabled === true
        }),
      mechanicsSubmitBurstSteps: initialSubmitBurstSteps,
      tier0RealtimePacing: initialTier0RealtimePacing,
      observeCanonicalSpatialAuthority: initialObserveSpatialAuthority,
      consumeCompactMechanicsView: initialConsumeCompactMechanicsView,
      workerLiveParticlePreview: initialWorkerLivePreview,
      preferWebGpu: true,
      computeManager: residentComputeManagerForSchedule,
      residentStateManager: residentStateManagerForSchedule,
      residentAuthorityHost: residentAuthorityHostForSchedule,
      residentComputeManagerMode: residentComputeManagerModeForSchedule,
      computeTaskModulePath: computeTaskModulePathForSchedule,
      computeTaskLaneId: 'ulg:sph-resident:demo-auto',
      computeTaskDomainKey: 'sph-phase-demo',
      gasPressureSummary: gasPressureForSchedule,
      pressureInterfaceGasCellFieldImport: scheduledScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldImport || null,
      pressureInterfaceGasCellFieldAdmission: scheduledScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldAdmission || null,
      stepCount: normalizedStepCount,
      workerLaneProgressEverySteps: requestedWorkerLaneProgressEverySteps,
      readbackMode,
      // Mounted playback is a literal zero-map hot loop. Motion telemetry may
      // remain pending when the renderer consumes retained GPU buffers; it
      // must not insert a CPU queue fence merely to prove that a visible
      // presentation advanced. Explicit probes can still request final-only
      // or every-step compact diagnostics through the scene API.
      compactSummaryMode: readbackMode === 'no-full-readback' ? 'none' : undefined,
      continueFromResidentState,
      ...residentExecutionPolicy,
      ...schroederExecutionOptions,
      force: Boolean(force)
      });
      residentStepsInvocationProgress =
        scheduledScene.scene?.userData?.mlsMpmResidentStepsProgress || null;
      return refreshPromise;
    }).then(async (execution) => {
      traceResidentSchedule('refresh-settled', {
        status: execution?.status ?? null,
        stale: Boolean(execution?.stale)
      });
      const residentMs = performance.now() - residentStartMs;
      if (!residentScheduleIsCurrent()) {
        discardStaleResidentPresentationContinuation();
        scheduleLatestGeneration = Boolean(
          overlay.isConnected
          && !resetRebuildPending
          && Number(generation) !== Number(particleSyncGeneration)
        );
        return execution;
      }
      const stepSummaries = Array.isArray(execution?.stepSummaries) ? execution.stepSummaries : [];
      const lastStepSummary = stepSummaries.length ? stepSummaries[stepSummaries.length - 1] : null;
      const lastResidentStageTiming = execution?.finalStep?.stageTiming || lastStepSummary?.stageTiming || null;
      if (execution?.stale || generation !== particleSyncGeneration) {
        const staleReasonText = String(execution?.staleReason || execution?.reason || '');
        const terminalStale = /known-lost device|device[- ]lost/i.test(staleReasonText);
        if (generation !== particleSyncGeneration) {
          consecutiveStaleResidentSchedules = 0;
        } else {
          consecutiveStaleResidentSchedules += 1;
        }
        const staleRetriesExhausted = consecutiveStaleResidentSchedules > MAX_CONSECUTIVE_STALE_RESIDENT_SCHEDULES;
        scheduleLatestGeneration = !terminalStale && !staleRetriesExhausted;
        overlay.__mlsMpmResidentStepsPending = null;
        overlay.__mlsMpmResidentStepsSlow = null;
        if (terminalStale || staleRetriesExhausted) {
          overlay.__mlsMpmResidentStepsError = terminalStale
            ? (staleReasonText || 'known-lost device rejected before resident compute')
            : `resident schedule stalled after ${consecutiveStaleResidentSchedules} consecutive stale executions`;
        }
        overlay.__mlsMpmResidentStepsStale = {
          schema: 'peercompute.ulg.sph-demo-stale-resident-execution.v0',
          status: terminalStale
            ? 'aborted-terminal-stale-resident-execution'
            : (staleRetriesExhausted
              ? 'aborted-stale-retry-limit-exceeded'
              : 'discarded-stale-resident-execution'),
          requestedGeneration: generation,
          currentGeneration: particleSyncGeneration,
          backend: execution?.backend || 'missing',
          readbackMode: execution?.readbackMode || 'missing',
          residentMs,
          staleFlag: Boolean(execution?.stale),
          staleReason: staleReasonText || null,
          consecutiveStaleCount: consecutiveStaleResidentSchedules,
          scientificValidation: false,
          sphValidation: false,
          phaseChangeValidation: false,
          fullPhysicsValidation: false
        };
        publishResidentStageOrderTrace({
          status: 'resident-execution-stale-discarded',
          signature,
          scheduleToken,
          stepCount: normalizedStepCount,
          readbackMode,
          continueFromResidentState: Boolean(continueFromResidentState),
          residentExecutionPolicy,
          generation,
          execution
        });
        updateResidentPerf({
          staleResidentSubmissions: (residentPerf.staleResidentSubmissions || 0) + 1,
          lastStaleResidentMs: residentMs,
          lastStaleResidentBackend: execution?.backend || 'missing',
          lastStaleResidentReadbackMode: execution?.readbackMode || 'missing',
          lastStaleResidentStageTiming: lastResidentStageTiming
        });
        renderStatus();
        updateWarningBanner();
        return;
      }
      if (!execution?.schema) {
        overlay.__mlsMpmResidentStepsError = 'resident execution did not produce a step envelope';
        overlay.__mlsMpmResidentStepsPending = null;
        overlay.__mlsMpmResidentStepsSlow = null;
        publishResidentStageOrderTrace({
          status: 'resident-execution-missing-envelope',
          reason: overlay.__mlsMpmResidentStepsError,
          signature,
          scheduleToken,
          stepCount: normalizedStepCount,
          readbackMode,
          continueFromResidentState: Boolean(continueFromResidentState),
          residentExecutionPolicy,
          generation,
          execution
        });
        updateResidentPerf({
          lastResidentMs: residentMs,
          lastResidentBackend: execution?.backend || 'missing',
          lastResidentReadbackMode: execution?.readbackMode || 'missing',
          lastResidentStageTiming: null
        });
        renderStatus();
        updateWarningBanner();
        return;
      }
      consecutiveStaleResidentSchedules = 0;
      overlay.__mlsMpmResidentStepsError = null;
      overlay.__mlsMpmResidentStepsPending = null;
      overlay.__mlsMpmResidentStepsSlow = null;
      overlay.__mlsMpmResidentStepsStale = null;
      updateResidentPerf({
        residentSubmissions: residentPerf.residentSubmissions + 1,
        residentStepsPerSchedule: normalizedStepCount,
        lastResidentMs: residentMs,
        lastResidentBackend: execution?.backend || 'missing',
        lastResidentReadbackMode: execution?.readbackMode || 'missing',
        lastResidentStageTiming
      });
      const completedResidentSteps = execution?.completedStepCount || normalizedStepCount;
      recordResidentFrame(completedResidentSteps);
      recordPhysicsFrame(completedResidentSteps);
      recordResidentCompletion(completedResidentSteps, residentMs);
      overlay.__mlsMpmResidentSteps = execution;
      traceResidentSchedule('published', { schema: execution?.schema ?? null });
      {
        // Live thermal summary for the render side: the surface shader's
        // blackbody emission tracks the hottest live temperature instead of
        // static phase-transition anchors (hot SOLID iron must still glow).
        // Published here (every completed execution), NOT in the status
        // panel formatter, which only runs with the menu open.
        const liveDiagnostics = execution?.finalStep?.diagnostics || null;
        const liveMaxK = Number(liveDiagnostics?.maxTemperatureK);
        if (Number.isFinite(liveMaxK) && scene.scene?.userData) {
          scene.scene.userData.sphLiveThermalSummary = {
            maxTemperatureK: liveMaxK,
            minTemperatureK: Number(liveDiagnostics?.minTemperatureK) || null,
            meanTemperatureK: Number(liveDiagnostics?.temperatureMassWeightedMeanK) || null,
            updatedAtMs: performance.now()
          };
        }
      }
      overlay.__mlsMpmResidentStep = scene.getMlsMpmResidentStep?.() || execution?.finalStep || null;
      overlay.__mlsMpmP2gGridProjection = scene.getMlsMpmP2gGridProjection?.() || execution?.finalStep?.p2gGridProjection || null;
      overlay.__mlsMpmGridUpdate = scene.getMlsMpmGridUpdate?.() || execution?.finalStep?.gridUpdate || null;
      overlay.__mlsMpmG2pReconstruction = scene.getMlsMpmG2pReconstruction?.() || execution?.finalStep?.g2pReconstruction || null;
      overlay.__mlsMpmResidentRequestedReadbackMode = execution?.requestedReadbackMode || readbackMode;
      overlay.__mlsMpmResidentSourceMode = execution?.residentSourceMode || 'cpu-packed-state';
      overlay.__mlsMpmResidentContinuedFromResidentState = Boolean(execution?.continuedFromResidentState);
      overlay.__mlsMpmResidentContinuationAvailable = Boolean(execution?.continuationAvailable);
      publishResidentStageOrderTrace({
        status: 'resident-execution-complete',
        signature,
        scheduleToken,
        stepCount: normalizedStepCount,
        readbackMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        generation,
        execution
      });
      updateResidentGasPressureSummary(overlay.__mlsMpmResidentStep);
      const adoptedStorageForMountedStage =
        schroederAdoptedParticleStorageTelemetry(execution);
      if (
        initialResidentStageWorkersEnabled
        && (!continueFromResidentState || adoptedStorageForMountedStage.continuationRequested)
      ) {
        maybeRunMountedMechanicsStageWorkerLane({
          host: residentAuthorityHostForSchedule,
          signature,
          scheduleToken,
          generation,
          sourceExecution: execution
        });
      }
      const schedulerResidentInterfaceRefreshMode = currentResidentInterfaceRefreshMode();
      const activePhysicalLawGroups = physicalLawGroupsFromControls();
      const residentInterfaceRefreshContinuationPolicy =
        resolveSphResidentInterfaceRefreshContinuationPolicy({
          schroederSimulationEnabled: initialSchroederSimulationEnabled,
          eshkolSse1Engine: Boolean(
            activeEshkolSse1EngineEnabled
            || execution?.backend === 'eshkol-sse1'
            || execution?.engineBackend === 'eshkol-sse1'
          ),
          residentComputeManagerMode: residentComputeManagerModeForSchedule,
          workerOwnedResidentLaneActive:
            residentWorkerLaneContinuationReady(execution),
          pressureEnabled: activePhysicalLawGroups.pressure,
          reactionsEnabled: activePhysicalLawGroups.reactions,
          reactionCount: scene.getSphReactionTable?.()?.reactionCount ?? 0,
          interfaceRefreshMode: schedulerResidentInterfaceRefreshMode
        });
      const requireInterfaceBeforeNextResidentContinuation =
        residentInterfaceRefreshContinuationPolicy
          .requireInterfaceBeforeNextResidentContinuation;
      let residentInterfaceRefresh = null;
      if (
        residentInterfaceRefreshContinuationPolicy
          .startLegacyPostStepInterfaceRefresh
      ) {
        const residentStepForRefresh =
          overlay.__mlsMpmResidentStep || execution?.finalStep || null;
        const residentReactionResultForRefresh =
          residentStepForRefresh?.reactionStep?.result
          || residentStepForRefresh?.reactionStep
          || null;
        const residentReactionSummaryForRefresh =
          residentReactionResultForRefresh?.reactionSummary || null;
        const residentProductMassForRefresh =
          residentStepForRefresh?.residentProductMass
          || residentReactionResultForRefresh?.residentProductMass
          || null;
        const residentGasPressureForRefresh = currentGasPressureSummary(
          overlay.__sphResidentGasPressureSummary
            || activeViewStateGasPressure
            || (driver?.demo ? gasPressureSummary(driver.demo) : null)
        );
        residentInterfaceRefresh = startResidentInterfaceRefresh({
          execution,
          residentGasPressureForRefresh,
          residentProductMassForRefresh,
          residentReactionSummaryForRefresh,
          residentAuthorityHostForSchedule,
          residentComputeManagerMode: residentComputeManagerModeForSchedule,
          requireBeforeNextResidentContinuation:
            requireInterfaceBeforeNextResidentContinuation,
          mode: schedulerResidentInterfaceRefreshMode,
          generation,
          scheduleToken
        });
      } else {
        // Invalidate a prior pipelined refresh before publishing the excluded
        // canonical report. Its cleanup may finish, but neither the mount nor
        // the scene publication guards may let it overwrite this epoch.
        residentInterfaceRefreshToken += 1;
        pendingResidentInterfaceRefreshPromise = null;
        // The legacy refresh can map material/interface candidates back to the
        // host and then upload derived force rows. Those rows are diagnostic,
        // not an authority for the next immutable SS epoch, so neither their
        // readback nor their readiness may participate in the canonical hot
        // loop. A dedicated diagnostic refresh can run outside this scheduler.
        const excludedRefreshReport = {
          schema: 'peercompute.ulg.sph-demo-resident-interface-refresh.v0',
          status: 'resident-interface-refresh-excluded-from-canonical-schroeder-hot-loop',
          mode: 'diagnostic-only-outside-hot-loop',
          configuredMode: schedulerResidentInterfaceRefreshMode,
          scheduleToken,
          generation,
          reason: 'legacy post-step CPU-derived interface rows are not canonical SS continuation authority',
          updatedAtMs: performance.now(),
          scientificValidation: false,
          sphValidation: false,
          phaseChangeValidation: false,
          fullPhysicsValidation: false
        };
        overlay.__sphResidentInterfaceRefresh = excludedRefreshReport;
        updateResidentPerf({
          residentInterfaceRefreshMode: excludedRefreshReport.mode,
          residentInterfaceRefreshPending: false,
          excludedCanonicalSchroederInterfaceRefreshes:
            (residentPerf.excludedCanonicalSchroederInterfaceRefreshes || 0) + 1
        });
        publishResidentStageOrderTrace({
          status: excludedRefreshReport.status,
          mode: excludedRefreshReport.mode,
          configuredMode: schedulerResidentInterfaceRefreshMode,
          scheduleToken,
          generation
        });
      }
      let requiredInterfaceRefreshReady =
        !requireInterfaceBeforeNextResidentContinuation;
      if (
        residentInterfaceRefreshContinuationPolicy
          .awaitLegacyPostStepInterfaceRefresh
      ) {
        const interfaceRefreshReport = await residentInterfaceRefresh;
        if (!residentScheduleIsCurrent()) {
          discardStaleResidentPresentationContinuation();
          scheduleLatestGeneration = Boolean(
            overlay.isConnected
            && !resetRebuildPending
            && Number(generation) !== Number(particleSyncGeneration)
          );
          return execution;
        }
        if (requireInterfaceBeforeNextResidentContinuation) {
          const currentPressureInterfaceState =
            scene.getSphResidentPressureInterfaceState?.()
            || overlay.__sphResidentPressureInterfaceState
            || null;
          requiredInterfaceRefreshReady = Boolean(
            interfaceRefreshReport?.status === 'resident-interface-refresh-complete'
            && interfaceRefreshReport?.generation === generation
            && interfaceRefreshReport?.scheduleToken === scheduleToken
            && currentPressureInterfaceState?.status
              === 'resident-pressure-interface-force-rows-ready'
            && currentPressureInterfaceState?.pressureInterfaceForceRowsBufferRetained === true
            && currentPressureInterfaceState?.pressureInterfaceGridForceAdmissionApproved === true
          );
          if (!requiredInterfaceRefreshReady) {
            overlay.__sphResidentPressureInterfaceStateError =
              'current direct resident interface refresh did not publish approved same-device pressure rows';
          }
        }
      }
      // W4b: worker-lane continuation readiness is lane-resident evidence
      // (the presentation worker retains the post-step buffers); the direct
      // page-device continuation evidence stays byte-identical.
      const workerLaneContinuationReady =
        residentWorkerLaneContinuationReady(execution);
      // Publish the result of the full lane/presentation authority predicate
      // for diagnostics and release probes. Route-local continuation fields
      // are exact for Tier0, while canonical receipts deliberately keep those
      // counters sealed; consumers must not reinterpret a canonical null as a
      // failed worker-lane continuation.
      overlay.__sphWorkerLaneContinuationReady =
        workerLaneContinuationReady;
      workerLaneScheduleCompletionContinuation = workerLaneContinuationReady;
      scheduleContinuation = Boolean(
        (residentGpuContinuationReady(execution) || workerLaneContinuationReady)
        && continuationBudget > 0
        && generation === particleSyncGeneration
        && requiredInterfaceRefreshReady
        // Continuation chaining is playback: a paused page runs exactly one
        // bootstrap schedule to materialize resident render state, then
        // holds. Without this gate the paused default page burned its
        // continuation budget (visible fluid twitch) and froze mid-motion.
        && playing
      );
      const renderMotion = residentMotionDiagnostic({
        residentStep: execution?.finalStep || null,
        residentSteps: execution,
        gridSpacingM: scene.getSphGpuParticleState?.()?.smoothingLengthM
      });
      const accumulatedMotion = accumulateResidentSubvisibleMotion(renderMotion);
      const pressureForceRowsReady = Boolean(
        scene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceForceRowsBufferRetained
        || scene.getSphResidentRenderState?.()?.pressureInterfaceForceRowsBufferRetained
      );
      const suppressSubvisiblePlaybackRender = Boolean(
        renderMotion.status === 'motion-below-visible-threshold'
        && !accumulatedMotion.accumulatedMotionVisible
        && residentGpuContinuationReady(execution)
        && pressureForceRowsReady
      );
      restartPlaybackContinuation = sphResidentPlaybackRestartAllowed({
        scheduleContinuation,
        playing,
        continuationReady:
          residentGpuContinuationReady(execution) || workerLaneContinuationReady,
        generationCurrent: generation === particleSyncGeneration,
        requiredInterfaceRefreshReady
      });
      const workerLanePostCommitFastContinuation =
        resolveSphWorkerLanePostCommitFastContinuation({
          execution,
          workerLivePreviewEnabled: initialWorkerLivePreview
        });
      const canonicalWorkerLanePostCommitFastContinuation =
        workerLanePostCommitFastContinuation.eligible
          ? null
          : resolveSphCanonicalWorkerLanePostCommitFastContinuation({
              execution
            });
      const activeWorkerFastContinuation =
        workerLanePostCommitFastContinuation.eligible
          ? workerLanePostCommitFastContinuation
          : canonicalWorkerLanePostCommitFastContinuation?.eligible
          ? canonicalWorkerLanePostCommitFastContinuation
          : workerLanePostCommitFastContinuation;
      overlay.__sphWorkerLanePostCommitFastContinuation =
        activeWorkerFastContinuation;
      if (activeWorkerFastContinuation.eligible) {
        // The worker lane (Tier0 or canonical active-law) has already crossed
        // its terminal fence, ComputeManager completion, StateManager commit,
        // and exact committed worker presentation admission. Particle mode has
        // rendered pixels; true-isosurface mode has synchronously retained and
        // enqueued its exact source and finishes worker-locally on its own
        // OffscreenCanvas. A second page-device particle readback + upload +
        // duplicate surface extraction would serialize physics behind a
        // duplicate consumer.
        residentRenderReadbackSkippedCount += 1;
        if (activeWorkerFastContinuation.presentationCompletionReady) {
          completePendingBodyEnvelopePreview({
            generation,
            reason: 'tier0-worker-committed-presentation-ready'
          });
        }
        const isCanonicalFast =
          activeWorkerFastContinuation === canonicalWorkerLanePostCommitFastContinuation;
        const workerLanePostCommitPresentationReason = isCanonicalFast
          ? 'canonical-worker-owned-true-isosurface-enqueued'
          : activeWorkerFastContinuation.presentationConsumer
            === ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY
          ? 'tier0-worker-owned-true-isosurface-enqueued'
          : 'tier0-worker-live-preview-versioned-mailbox';
        updateResidentPerf({
          residentStepsPerSchedule: normalizedStepCount,
          renderReadbacks: residentRenderReadbackCount,
          skippedRenderReadbacks: residentRenderReadbackSkippedCount,
          lastRenderReadbackSkipped: true,
          lastRenderReadbackSkipReason: workerLanePostCommitPresentationReason,
          workerLanePostCommitFastContinuation: true
        });
        traceResidentSchedule(
          isCanonicalFast
            ? 'canonical-worker-post-commit-fast-continuation-ready'
            : 'tier0-post-commit-fast-continuation-ready',
          {
            route: activeWorkerFastContinuation.route,
            scheduleId: activeWorkerFastContinuation.scheduleId,
            presentationConsumer:
              activeWorkerFastContinuation.presentationConsumer,
            presentationCompletionReady:
              activeWorkerFastContinuation.presentationCompletionReady,
            presentationReason: workerLanePostCommitPresentationReason
          }
        );
        renderStatus();
        updateWarningBanner();
        return execution;
      }
      if (execution?.backend === 'webgpu' || execution?.backend === 'eshkol-sse1') {
        const selectedSurfaceDrawDiagnosticMode = currentResidentSurfaceDrawDiagnosticMode();
        const selectedParticleRenderMode = residentSurfaceDrawParticleRenderMode(selectedSurfaceDrawDiagnosticMode);
        const selectedNativeSurfaceConsumerRefresh = residentSurfaceDrawModeUsesNativeSurfaceConsumer(
          selectedSurfaceDrawDiagnosticMode
        );
        const workerLaneNativeSurfaceSnapshotRefresh = Boolean(
          selectedNativeSurfaceConsumerRefresh
          && workerLaneContinuationReady
        );
        const residentRenderScheduleIsCurrent = () => (
          sphResidentRenderSchedulePublicationIsCurrent({
            overlayConnected: overlay.isConnected,
            resetRebuildPending,
            sceneCurrent: scene === scheduledScene,
            generation,
            currentGeneration: particleSyncGeneration,
            scheduleToken,
            currentScheduleToken: pendingMlsMpmResidentStepsToken,
            residentComputeManagerMode: residentComputeManagerModeForSchedule,
            currentResidentComputeManagerMode: currentResidentComputeManagerMode(),
            surfaceDrawDiagnosticMode: selectedSurfaceDrawDiagnosticMode,
            currentSurfaceDrawDiagnosticMode:
              currentResidentSurfaceDrawDiagnosticMode()
          })
        );
        const forceParticleRenderModeRefresh = residentSurfaceDrawModeUsesParticleBridge(
          selectedSurfaceDrawDiagnosticMode
        );
        const currentResidentRenderState = scene.getSphResidentRenderState?.()
          || overlay.__sphResidentRenderState
          || null;
        const currentResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.()
          || overlay.__sphResidentSurfaceDraw
          || null;
        const hasResidentRenderState = Boolean(currentResidentRenderState?.schema);
        const forceInitialRenderStateRefresh = !hasResidentRenderState;
        const nativeSurfaceCadenceRefresh =
          resolveSphNativeSurfaceCadenceRefreshPolicy({
            nativeSurfaceConsumerRefresh: selectedNativeSurfaceConsumerRefresh,
            renderState: currentResidentRenderState,
            surfaceDraw: currentResidentSurfaceDraw
          });
        const forceNativeSurfacePresentationRecovery =
          nativeSurfaceCadenceRefresh.forceDue;
        const forceMotionProvenRefresh = renderMotion.status === 'motion-proven';
        const forceBatchMotionEstimateRefresh = renderMotion.batchMotionEstimateVisible === true;
        const forceAccumulatedMotionRefresh = accumulatedMotion.accumulatedMotionVisible;
        const forceResidentRenderRefreshReason = forceInitialRenderStateRefresh
          ? 'resident-initial-visual-refresh'
          : workerLaneNativeSurfaceSnapshotRefresh
          ? 'worker-lane-terminal-native-surface-snapshot'
          : forceNativeSurfacePresentationRecovery
          ? 'native-surface-visible-presentation-recovery-refresh'
          : forceMotionProvenRefresh
          ? 'resident-motion-proven-visual-refresh'
          : forceBatchMotionEstimateRefresh
          ? 'resident-batch-motion-estimate-visual-refresh'
          : forceAccumulatedMotionRefresh
          ? 'resident-accumulated-motion-visual-refresh'
          : forceParticleRenderModeRefresh
          ? 'resident-particle-render-mode-live-physics-refresh'
          : 'playback-initial-visual-refresh';
        const cadence = residentRenderReadbackDecision({
          continueFromResidentState,
          forceDue: forceInitialRenderStateRefresh
            || forceNativeSurfacePresentationRecovery
            || forceMotionProvenRefresh
            || forceBatchMotionEstimateRefresh
            || forceAccumulatedMotionRefresh
            || forceParticleRenderModeRefresh
            || workerLaneNativeSurfaceSnapshotRefresh,
          forceReason: forceResidentRenderRefreshReason,
          suppressDue: suppressSubvisiblePlaybackRender,
          suppressReason: 'resident-motion-below-visible-threshold'
        });
        const nativeSurfaceStartupRefresh =
          resolveSphNativeSurfaceStartupRefreshCoalescing({
            nativeSurfaceConsumerRefresh: selectedNativeSurfaceConsumerRefresh,
            surfaceDraw: currentResidentSurfaceDraw,
            validationScheduler: scene.scene?.userData
              ?.sphNativeSurfaceCandidateValidationScheduler
              || null
          });
        if (
          cadence.due
          && nativeSurfaceStartupRefresh.deferRefresh
          && !workerLaneNativeSurfaceSnapshotRefresh
        ) {
          // The active startup candidate is still the only presentation that
          // could retire the control-envelope preview. Do not enqueue a newer
          // candidate yet: the latest-wins scheduler correctly supersedes
          // successors after a first commit, but doing so before any commit
          // livelocks presentation admission and presents a blank canvas.
          cadence.due = false;
          cadence.skipped = true;
          cadence.forced = false;
          cadence.suppressed = true;
          cadence.suppressionCandidate = true;
          cadence.suppressionPolicy =
            'native-surface-first-publication-coalesces-playback-refreshes';
          cadence.reason = 'native-surface-first-publication-validation-pending';
        }
        cadence.motionStatus = renderMotion.status;
        cadence.maxDisplacementM = renderMotion.maxDisplacementM;
        cadence.visibleThresholdM = renderMotion.visibleThresholdM;
        cadence.estimatedBatchTimeS = renderMotion.estimatedBatchTimeS;
        cadence.estimatedBatchDisplacementUpperBoundM = renderMotion.estimatedBatchDisplacementUpperBoundM;
        cadence.batchMotionEstimateVisible = renderMotion.batchMotionEstimateVisible;
        cadence.accumulatedSubvisibleMotionM = accumulatedMotion.accumulatedSubvisibleMotionM;
        cadence.subvisibleMotionBurstCount = accumulatedMotion.subvisibleMotionBurstCount;
        cadence.accumulatedMotionVisible = accumulatedMotion.accumulatedMotionVisible;
        cadence.particleRenderModeRefresh = forceParticleRenderModeRefresh;
        cadence.particleRenderMode = selectedParticleRenderMode;
        cadence.surfaceDrawDiagnosticMode = selectedSurfaceDrawDiagnosticMode;
        cadence.nativeSurfaceStartupRefresh = nativeSurfaceStartupRefresh;
        cadence.nativeSurfaceCadenceRefresh = nativeSurfaceCadenceRefresh;
        cadence.nativeSurfacePresentationVisible =
          nativeSurfaceCadenceRefresh.presentationVisible;
        cadence.nativeSurfacePresentationAdmitted =
          nativeSurfaceCadenceRefresh.presentationAdmitted;
        cadence.nativeSurfacePresentationForegroundProved =
          nativeSurfaceCadenceRefresh.presentationForegroundProved;
        cadence.nativeSurfaceCurrentSourceForAdmission =
          nativeSurfaceCadenceRefresh.currentSourceForAdmission;
        // A camera-only private-candidate rejection may rebuild this exact
        // resident execution, but it must use precisely the same admission
        // inputs as the ordinary post-step render refresh. Keep the option
        // construction here so a recovery cannot accidentally render a CPU,
        // stale, or differently configured source.
        let workerLaneNativeSurfacePresentationSource = null;
        const refreshResidentRenderForExactExecution = () =>
          scheduledScene.refreshSphResidentRenderState?.({
            preferWebGpu: true,
            residentSteps: execution,
            workerLaneNativeSurfacePresentationSource,
            materialProperties: activeMaterialProperties(),
            gasPressureSummary: overlay.__sphResidentGasPressureSummary
              || activeViewStateGasPressure
              || (driver?.demo ? gasPressureSummary(driver.demo) : null),
            residentAuthorityHost: residentAuthorityHostForSchedule,
            pressureInterfaceGasCellFieldImport: scheduledScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldImport || null,
            pressureInterfaceGasCellFieldAdmission: scheduledScene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldAdmission || null,
            pressureInterfaceGasCellFieldImportStateKey: execution?.computeManagerTask?.stateKey || null,
            renderFieldReadbackMode: selectedNativeSurfaceConsumerRefresh
              ? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT
              : undefined,
            renderRowsReadbackMode: selectedNativeSurfaceConsumerRefresh
              ? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT
              : undefined,
            renderFieldSurfaceSummaryMode: (
              residentSurfaceDrawModeUsesCompactBridge(selectedSurfaceDrawDiagnosticMode)
              || selectedNativeSurfaceConsumerRefresh
            )
              ? 'skip'
              : 'auto',
            surfaceDrawDiagnosticMode: selectedSurfaceDrawDiagnosticMode,
            surfaceDrawDiagnosticModeExplicit: residentSurfaceDrawDiagnosticModeExplicit,
            allowNativeSurfaceExtraction: selectedNativeSurfaceConsumerRefresh ? true : undefined,
            skipPressureInterfaceRefresh: true,
            publicationGuard: residentRenderScheduleIsCurrent
          });
        try {
          if (cadence.due) {
            if (workerLaneNativeSurfaceSnapshotRefresh) {
              const materializedSource =
                await materializeSphWorkerLaneNativeSurfacePresentationSource({
                  sceneApi: scheduledScene,
                  execution,
                  generation,
                  scheduleToken,
                  materialProperties: activeMaterialProperties()
                });
              if (!residentRenderScheduleIsCurrent()) {
                await materializedSource.releaseAfterQueue?.();
                discardStaleResidentPresentationContinuation();
                return;
              }
              workerLaneNativeSurfacePresentationSource =
                adoptWorkerLaneNativeSurfacePresentationMirror(materializedSource);
              overlay.__sphWorkerLaneNativeSurfacePresentation = Object.freeze({
                schema: materializedSource.schema,
                status: materializedSource.status,
                scheduleId: materializedSource.scheduleId,
                laneId: materializedSource.laneId,
                stateKey: materializedSource.stateKey,
                requestId: materializedSource.requestId,
                cacheKey: materializedSource.cacheKey,
                sourceStageId: materializedSource.sourceStageId,
                sourceStep: materializedSource.sourceStep,
                sourceTimeS: materializedSource.sourceTimeS,
                particleCount: materializedSource.particleCount,
                readbackScope: materializedSource.readbackScope,
                terminalPresentationFullParticleReadbackPerformed: true,
                physicsHotLoopParticipation: false
              });
            }
            const renderStartMs = performance.now();
            const refreshedResidentRenderState =
              await refreshResidentRenderForExactExecution();
            if (!residentRenderScheduleIsCurrent()) {
              discardStaleResidentPresentationContinuation();
              return;
            }
            overlay.__sphResidentRenderState = refreshedResidentRenderState;
            overlay.__sphResidentRenderStateError = null;
            overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
            overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
            overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
            updateResidentGasPressureSummary(overlay.__mlsMpmResidentStep);
            residentRenderReadbackCount += 1;
            residentAccumulatedSubvisibleMotionM = 0;
            residentSubvisibleMotionBurstCount = 0;
            annotateResidentRenderStateCadence(overlay.__sphResidentRenderState, {
              ...cadence,
              skipped: false,
              renderReadbackCount: residentRenderReadbackCount,
              skippedCount: residentRenderReadbackSkippedCount,
              accumulatedSubvisibleMotionM: 0,
              subvisibleMotionBurstCount: 0
            });
            updateResidentPerf({
              residentStepsPerSchedule: normalizedStepCount,
              renderReadbacks: residentRenderReadbackCount,
              skippedRenderReadbacks: residentRenderReadbackSkippedCount,
              accumulatedSubvisibleMotionM: 0,
              subvisibleMotionBurstCount: 0,
              effectiveRenderReadbackCadence: cadence.effectiveCadence,
              playbackVisualRefreshForced: Boolean(cadence.forced),
              lastRenderReadbackMs: performance.now() - renderStartMs,
              lastRenderReadbackSkipped: false
            });
            let postStepPresentationWait = null;
            let postStepPresentationHandoffWait = null;
            let postStepPresentationHandoffAdmission = null;
            let postStepPresentationAdmitted = false;
            if (selectedNativeSurfaceConsumerRefresh) {
              if (!residentRenderScheduleIsCurrent()) {
                discardStaleResidentPresentationContinuation();
                return;
              }
              let candidateHandoff =
                currentNativeSurfaceCandidateCompletionHandoff(
                  execution,
                  { allowSurfaceDrawRequestFallback: false }
                );
              residentNativeSurfaceCameraPresentationRecoveryContext =
                Object.freeze({
                  schema:
                    'peercompute.ulg.sph-native-surface-camera-presentation-recovery-context.v0',
                  generation,
                  scheduleToken,
                  workerLaneProgressEverySteps:
                    requestedWorkerLaneProgressEverySteps,
                  execution,
                  sourceResidentExecutionGeneration:
                    candidateHandoff.expectedResidentExecutionGeneration ?? null,
                  sourceResidentStepsSignature:
                    candidateHandoff.expectedResidentStepsSignature ?? null,
                  sourceResidentStepSignature:
                    candidateHandoff.expectedResidentStepSignature ?? null,
                  gateRequestToken: candidateHandoff.request?.token ?? null,
                  gateCandidateGeneration:
                    candidateHandoff.request?.candidateGeneration ?? null,
                  gateLifecycleGeneration:
                    candidateHandoff.request?.lifecycleGeneration ?? null,
                  isCurrent: () => (
                    residentRenderScheduleIsCurrent()
                    && residentExecutionIsCurrentForNativePresentationRecovery(execution)
                  ),
                  refresh: refreshResidentRenderForExactExecution
                });
              const publishPostStepPresentationHandoff = ({
                cameraRecoveryAttempt = 0
              } = {}) => {
                overlay.__sphResidentPostStepPresentationHandoff = Object.freeze({
                  schema: 'peercompute.ulg.sph-native-surface-post-step-presentation-handoff.v0',
                  status: postStepPresentationHandoffAdmission?.status ?? null,
                  admitted: postStepPresentationHandoffAdmission?.admitted === true,
                  requestToken: candidateHandoff.request?.token ?? null,
                  candidateGeneration:
                    candidateHandoff.request?.candidateGeneration ?? null,
                  lifecycleGeneration:
                    candidateHandoff.request?.lifecycleGeneration ?? null,
                  waitStatus:
                    postStepPresentationHandoffWait?.handoffWaitStatus ?? null,
                  waitElapsedMs:
                    postStepPresentationHandoffWait?.elapsedMs ?? null,
                  timedOut: postStepPresentationHandoffWait?.timedOut === true,
                  requestMatches:
                    postStepPresentationHandoffAdmission?.requestMatches === true,
                  lifecycleMatches:
                    postStepPresentationHandoffAdmission?.lifecycleMatches === true,
                  candidateMatches:
                    postStepPresentationHandoffAdmission?.candidateMatches === true,
                  sourceExecutionGenerationMatches:
                    postStepPresentationHandoffAdmission
                      ?.sourceExecutionGenerationMatches === true,
                  sourceStepsSignatureMatches:
                    postStepPresentationHandoffAdmission
                      ?.sourceStepsSignatureMatches === true,
                  sourceStepSignatureMatches:
                    postStepPresentationHandoffAdmission
                      ?.sourceStepSignatureMatches === true,
                  sourceWasCurrent:
                    postStepPresentationHandoffAdmission?.sourceWasCurrent === true,
                  sourceResidentExecutionGeneration:
                    postStepPresentationHandoffAdmission
                      ?.sourceResidentExecutionGeneration ?? null,
                  cameraPresentationRecoveryAttempt: cameraRecoveryAttempt,
                  updatedAtMs: performance.now()
                });
              };
              // Publish the hold before awaiting any asynchronous candidate
              // work. A reset or manual scheduling intent cannot supersede
              // the exact source between its GPU validation and the final
              // live-state proof below.
              residentPostStepPresentationGate = Object.freeze({
                schema: 'peercompute.ulg.sph-native-surface-post-step-presentation-gate.v0',
                status: 'native-surface-post-step-presentation-proof-pending',
                active: true,
                generation,
                scheduleToken,
                requestToken: candidateHandoff.request?.token ?? null,
                candidateGeneration:
                  candidateHandoff.request?.candidateGeneration ?? null,
                lifecycleGeneration:
                  candidateHandoff.request?.lifecycleGeneration ?? null,
                sourceResidentExecutionGeneration:
                  candidateHandoff.expectedResidentExecutionGeneration ?? null,
                sourceResidentStepsSignature:
                  candidateHandoff.expectedResidentStepsSignature ?? null,
                sourceResidentStepSignature:
                  candidateHandoff.expectedResidentStepSignature ?? null,
                proofStatus: null,
                proofWaitStatus: null,
                sourceCurrent: false,
                handoffStatus: null,
                handoffAdmitted: null,
                handoffWaitStatus: null,
                postStepPresentationAdmitted: false,
                postStepPresentationProved: false,
                livenessFailOpen: false,
                residentPlaybackReleased: false,
                boundedAttemptComplete: false,
                reason:
                  'resident playback is held while the exact native candidate publishes and is runtime-admitted',
                updatedAtMs: performance.now()
              });
              overlay.__sphResidentPostStepPresentationGate =
                residentPostStepPresentationGate;
              const handoffStartedAtMs = performance.now();
              postStepPresentationHandoffWait =
                await waitForNativeSurfaceCandidateCompletionHandoff(
                  candidateHandoff.handoff,
                  { timeoutMs: NATIVE_SURFACE_CURRENT_PRESENTATION_WAIT_MS }
                );
              if (!residentRenderScheduleIsCurrent()) {
                discardStaleResidentPresentationContinuation();
                return;
              }
              postStepPresentationHandoffAdmission =
                resolveSphNativeSurfaceCandidateCompletionHandoff({
                  handoff: postStepPresentationHandoffWait,
                  expectedRequestToken: candidateHandoff.request?.token ?? null,
                  expectedLifecycleGeneration:
                    candidateHandoff.request?.lifecycleGeneration ?? null,
                  expectedCandidateGeneration:
                    candidateHandoff.request?.candidateGeneration ?? null,
                  expectedResidentExecutionGeneration:
                    candidateHandoff.expectedResidentExecutionGeneration,
                  expectedResidentStepsSignature:
                    candidateHandoff.expectedResidentStepsSignature,
                  expectedResidentStepSignature:
                    candidateHandoff.expectedResidentStepSignature
                });
              publishPostStepPresentationHandoff();
              recordPerformanceSpan(
                'resident-native-surface-candidate-completion-handoff',
                handoffStartedAtMs,
                performance.now(),
                {
                  scheduleToken,
                  generation,
                  requestToken: candidateHandoff.request?.token ?? null,
                  candidateGeneration:
                    candidateHandoff.request?.candidateGeneration ?? null,
                  status: postStepPresentationHandoffAdmission.status,
                  admitted: postStepPresentationHandoffAdmission.admitted,
                  timedOut: postStepPresentationHandoffWait?.timedOut === true
                }
              );
              updateResidentPerf({
                lastNativeSurfaceCandidateHandoffMs:
                  postStepPresentationHandoffWait?.elapsedMs ?? null,
                lastNativeSurfaceCandidateHandoffStatus:
                  postStepPresentationHandoffAdmission.status,
                lastNativeSurfaceCandidateHandoffAdmitted:
                  postStepPresentationHandoffAdmission.admitted === true
              });
              if (postStepPresentationHandoffAdmission.admitted) {
                const currentRenderState = scene.getSphResidentRenderState?.()
                  || overlay.__sphResidentRenderState
                  || null;
                const currentSurfaceDraw = scene.getSphResidentSurfaceDraw?.()
                  || overlay.__sphResidentSurfaceDraw
                  || null;
                postStepPresentationAdmitted = residentPresentationIsAdmitted(
                  currentRenderState,
                  currentSurfaceDraw,
                  { requireCurrentSource: true }
                );
                if (postStepPresentationAdmitted) {
                  overlay.__sphResidentRenderState = currentRenderState;
                  overlay.__sphResidentSurfaceDraw = currentSurfaceDraw;
                  completePendingBodyEnvelopePreview({
                    generation,
                    reason: 'resident-post-step-candidate-completion-handoff-ready'
                  });
                }
              }
              const resolvePostStepCameraRetryEligibility = () =>
                resolveSphNativeSurfaceCameraRetryEligibility({
                  handoff: postStepPresentationHandoffWait,
                  scheduler: scene?.scene?.userData
                    ?.sphNativeSurfaceCandidateValidationScheduler || null,
                  expectedRequestToken: candidateHandoff.request?.token ?? null,
                  expectedLifecycleGeneration:
                    candidateHandoff.request?.lifecycleGeneration ?? null,
                  expectedCandidateGeneration:
                    candidateHandoff.request?.candidateGeneration ?? null,
                  expectedResidentExecutionGeneration:
                    candidateHandoff.expectedResidentExecutionGeneration,
                  expectedResidentStepsSignature:
                    candidateHandoff.expectedResidentStepsSignature,
                  expectedResidentStepSignature:
                    candidateHandoff.expectedResidentStepSignature,
                  sourceStillCurrent: (
                    residentRenderScheduleIsCurrent()
                    && residentExecutionIsCurrentForNativePresentationRecovery(execution)
                  )
                });
              let postStepCameraRetryEligibility =
                resolvePostStepCameraRetryEligibility();
              if (
                !postStepPresentationAdmitted
                && postStepCameraRetryEligibility.eligible
              ) {
                const failedRequestToken =
                  postStepCameraRetryEligibility.requestToken;
                const failedCandidateGeneration =
                  postStepCameraRetryEligibility.candidateGeneration;
                const failedLifecycleGeneration =
                  postStepCameraRetryEligibility.lifecycleGeneration;
                const failureKey = [
                  failedRequestToken,
                  failedCandidateGeneration,
                  failedLifecycleGeneration
                ].join(':');
                let recoveryAttempt = 0;
                while (
                  !postStepPresentationAdmitted
                  && postStepCameraRetryEligibility.eligible
                  && recoveryAttempt < NATIVE_SURFACE_CAMERA_PRESENTATION_RECOVERY_MAX_ATTEMPTS
                ) {
                  recoveryAttempt += 1;
                  if (
                    !residentRenderScheduleIsCurrent()
                    || !residentExecutionIsCurrentForNativePresentationRecovery(execution)
                  ) {
                    discardStaleResidentPresentationContinuation();
                    return;
                  }
                  residentPostStepPresentationGate = Object.freeze({
                    ...residentPostStepPresentationGate,
                    status: 'native-surface-post-step-presentation-camera-retry-pending',
                    active: true,
                    retryAttempt: recoveryAttempt,
                    failureCode: SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
                    reason:
                      'the private native candidate changed camera inputs before its visible copy; the exact resident source is being revalidated after the camera settles',
                    updatedAtMs: performance.now()
                  });
                  overlay.__sphResidentPostStepPresentationGate =
                    residentPostStepPresentationGate;
                  residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                    schema: 'peercompute.ulg.sph-native-surface-camera-presentation-recovery.v0',
                    status: 'native-surface-camera-presentation-recovery-awaiting-camera-settle',
                    active: true,
                    generation,
                    scheduleToken,
                    failedRequestToken,
                    failedCandidateGeneration,
                    failedLifecycleGeneration,
                    failureKey,
                    retryAttempt: recoveryAttempt,
                    failureCode: SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
                    sourceExecutionGeneration:
                      candidateHandoff.expectedResidentExecutionGeneration ?? null,
                    sourceExecutionVerified: true,
                    updatedAtMs: performance.now()
                  });
                  overlay.__sphNativeSurfaceCameraPresentationRecovery =
                    residentNativeSurfaceCameraPresentationRecovery;
                  const cameraSettle =
                    await waitForNativeSurfaceCameraPresentationToSettle({
                      isCurrent: () => (
                        residentRenderScheduleIsCurrent()
                        && residentExecutionIsCurrentForNativePresentationRecovery(execution)
                      )
                    });
                  if (
                    !residentRenderScheduleIsCurrent()
                    || !residentExecutionIsCurrentForNativePresentationRecovery(execution)
                  ) {
                    discardStaleResidentPresentationContinuation();
                    return;
                  }
                  if (!cameraSettle.settled) {
                    residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                      ...residentNativeSurfaceCameraPresentationRecovery,
                      status: cameraSettle.status,
                      active: false,
                      cameraSettle,
                      updatedAtMs: performance.now()
                    });
                    overlay.__sphNativeSurfaceCameraPresentationRecovery =
                      residentNativeSurfaceCameraPresentationRecovery;
                    break;
                  }
                  residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                    ...residentNativeSurfaceCameraPresentationRecovery,
                    status: 'native-surface-camera-presentation-recovery-render-refresh-pending',
                    active: true,
                    cameraSettle,
                    updatedAtMs: performance.now()
                  });
                  overlay.__sphNativeSurfaceCameraPresentationRecovery =
                    residentNativeSurfaceCameraPresentationRecovery;
                  const priorRequestToken = candidateHandoff.request?.token ?? null;
                  const retryRenderStartedAtMs = performance.now();
                  let retryRenderState = null;
                  try {
                    retryRenderState = await refreshResidentRenderForExactExecution();
                  } catch (error) {
                    if (
                      !residentRenderScheduleIsCurrent()
                      || !residentExecutionIsCurrentForNativePresentationRecovery(execution)
                    ) {
                      discardStaleResidentPresentationContinuation();
                      return;
                    }
                    residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                      ...residentNativeSurfaceCameraPresentationRecovery,
                      status: 'native-surface-camera-presentation-recovery-render-refresh-error',
                      active: false,
                      error: error instanceof Error ? error.message : String(error),
                      updatedAtMs: performance.now()
                    });
                    overlay.__sphNativeSurfaceCameraPresentationRecovery =
                      residentNativeSurfaceCameraPresentationRecovery;
                    break;
                  }
                  if (
                    !residentRenderScheduleIsCurrent()
                    || !residentExecutionIsCurrentForNativePresentationRecovery(execution)
                  ) {
                    discardStaleResidentPresentationContinuation();
                    return;
                  }
                  overlay.__sphResidentRenderState = retryRenderState;
                  overlay.__sphResidentSurfaceDraw =
                    scene.getSphResidentSurfaceDraw?.() || null;
                  overlay.__sphResidentSurfaceDrawOverlayPolicy =
                    scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
                  overlay.__sphResidentPressureInterfaceState =
                    scene.getSphResidentPressureInterfaceState?.() || null;
                  residentRenderReadbackCount += 1;
                  annotateResidentRenderStateCadence(overlay.__sphResidentRenderState, {
                    ...cadence,
                    forced: true,
                    forceReason: 'native-surface-camera-presentation-recovery',
                    skipped: false,
                    renderReadbackCount: residentRenderReadbackCount,
                    skippedCount: residentRenderReadbackSkippedCount,
                    cameraPresentationRecovery: true,
                    retryAttempt: recoveryAttempt
                  });
                  updateResidentPerf({
                    residentStepsPerSchedule: normalizedStepCount,
                    renderReadbacks: residentRenderReadbackCount,
                    skippedRenderReadbacks: residentRenderReadbackSkippedCount,
                    playbackVisualRefreshForced: true,
                    lastRenderReadbackMs: performance.now() - retryRenderStartedAtMs,
                    lastRenderReadbackSkipped: false,
                    nativeSurfaceCameraPresentationRecoveryAttempt: recoveryAttempt
                  });
                  candidateHandoff =
                    currentNativeSurfaceCandidateCompletionHandoff(
                      execution,
                      { allowSurfaceDrawRequestFallback: false }
                    );
                  if (
                    candidateHandoff.request?.token == null
                    || candidateHandoff.request.token === priorRequestToken
                  ) {
                    residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                      ...residentNativeSurfaceCameraPresentationRecovery,
                      status: 'native-surface-camera-presentation-recovery-candidate-unavailable',
                      active: false,
                      requestToken: candidateHandoff.request?.token ?? null,
                      updatedAtMs: performance.now()
                    });
                    overlay.__sphNativeSurfaceCameraPresentationRecovery =
                      residentNativeSurfaceCameraPresentationRecovery;
                    break;
                  }
                  residentPostStepPresentationGate = Object.freeze({
                    ...residentPostStepPresentationGate,
                    requestToken: candidateHandoff.request?.token ?? null,
                    candidateGeneration:
                      candidateHandoff.request?.candidateGeneration ?? null,
                    retryAttempt: recoveryAttempt,
                    updatedAtMs: performance.now()
                  });
                  overlay.__sphResidentPostStepPresentationGate =
                    residentPostStepPresentationGate;
                  residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                    ...residentNativeSurfaceCameraPresentationRecovery,
                    status: 'native-surface-camera-presentation-recovery-candidate-handoff-pending',
                    active: true,
                    requestToken: candidateHandoff.request?.token ?? null,
                    candidateGeneration:
                      candidateHandoff.request?.candidateGeneration ?? null,
                    updatedAtMs: performance.now()
                  });
                  overlay.__sphNativeSurfaceCameraPresentationRecovery =
                    residentNativeSurfaceCameraPresentationRecovery;
                  const retryHandoffStartedAtMs = performance.now();
                  postStepPresentationHandoffWait =
                    await waitForNativeSurfaceCandidateCompletionHandoff(
                      candidateHandoff.handoff,
                      { timeoutMs: NATIVE_SURFACE_CURRENT_PRESENTATION_WAIT_MS }
                    );
                  if (!residentRenderScheduleIsCurrent()) {
                    discardStaleResidentPresentationContinuation();
                    return;
                  }
                  postStepPresentationHandoffAdmission =
                    resolveSphNativeSurfaceCandidateCompletionHandoff({
                      handoff: postStepPresentationHandoffWait,
                      expectedRequestToken: candidateHandoff.request?.token ?? null,
                      expectedLifecycleGeneration:
                        candidateHandoff.request?.lifecycleGeneration ?? null,
                      expectedCandidateGeneration:
                        candidateHandoff.request?.candidateGeneration ?? null,
                      expectedResidentExecutionGeneration:
                        candidateHandoff.expectedResidentExecutionGeneration,
                      expectedResidentStepsSignature:
                        candidateHandoff.expectedResidentStepsSignature,
                      expectedResidentStepSignature:
                        candidateHandoff.expectedResidentStepSignature
                    });
                  postStepCameraRetryEligibility =
                    resolvePostStepCameraRetryEligibility();
                  publishPostStepPresentationHandoff({
                    cameraRecoveryAttempt: recoveryAttempt
                  });
                  recordPerformanceSpan(
                    'resident-native-surface-camera-presentation-recovery-handoff',
                    retryHandoffStartedAtMs,
                    performance.now(),
                    {
                      scheduleToken,
                      generation,
                      retryAttempt: recoveryAttempt,
                      requestToken: candidateHandoff.request?.token ?? null,
                      candidateGeneration:
                        candidateHandoff.request?.candidateGeneration ?? null,
                      status: postStepPresentationHandoffAdmission.status,
                      admitted: postStepPresentationHandoffAdmission.admitted,
                      timedOut: postStepPresentationHandoffWait?.timedOut === true
                    }
                  );
                  if (postStepPresentationHandoffAdmission.admitted) {
                    const currentRenderState = scene.getSphResidentRenderState?.()
                      || overlay.__sphResidentRenderState
                      || null;
                    const currentSurfaceDraw = scene.getSphResidentSurfaceDraw?.()
                      || overlay.__sphResidentSurfaceDraw
                      || null;
                    postStepPresentationAdmitted = residentPresentationIsAdmitted(
                      currentRenderState,
                      currentSurfaceDraw,
                      { requireCurrentSource: true }
                    );
                    if (postStepPresentationAdmitted) {
                      overlay.__sphResidentRenderState = currentRenderState;
                      overlay.__sphResidentSurfaceDraw = currentSurfaceDraw;
                      completePendingBodyEnvelopePreview({
                        generation,
                        reason:
                          'resident-post-step-camera-presentation-recovery-ready'
                      });
                    }
                  }
                  residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
                    ...residentNativeSurfaceCameraPresentationRecovery,
                    status: postStepPresentationAdmitted
                      ? 'native-surface-camera-presentation-recovery-admitted'
                      : (postStepCameraRetryEligibility.eligible
                        ? 'native-surface-camera-presentation-recovery-camera-stale-again'
                        : 'native-surface-camera-presentation-recovery-not-admitted'),
                    active: !postStepPresentationAdmitted
                      && postStepCameraRetryEligibility.eligible
                      && recoveryAttempt < NATIVE_SURFACE_CAMERA_PRESENTATION_RECOVERY_MAX_ATTEMPTS,
                    handoffStatus: postStepPresentationHandoffAdmission.status,
                    proofStatus: overlay.__sphResidentPresentationProof?.status ?? null,
                    proofSourceCurrent:
                      overlay.__sphResidentPresentationProof?.sourceCurrent === true,
                    updatedAtMs: performance.now()
                  });
                  overlay.__sphNativeSurfaceCameraPresentationRecovery =
                    residentNativeSurfaceCameraPresentationRecovery;
                }
              }
            }
            if (!postStepPresentationAdmitted) {
              const handoffElapsedMs = Number(
                postStepPresentationHandoffWait?.elapsedMs
              );
              const remainingProofTimeoutMs = selectedNativeSurfaceConsumerRefresh
                ? Math.max(
                  0,
                  NATIVE_SURFACE_CURRENT_PRESENTATION_WAIT_MS
                    - (Number.isFinite(handoffElapsedMs) ? handoffElapsedMs : 0)
                )
                : null;
              postStepPresentationWait = await waitForCurrentResidentPresentationProof({
                generation,
                reason: 'resident-post-step-presentation-admission-ready',
                requirePresentationWithoutPreview:
                  selectedNativeSurfaceConsumerRefresh,
                requireCurrentSource: selectedNativeSurfaceConsumerRefresh,
                timeoutMs: remainingProofTimeoutMs
              });
              if (!residentRenderScheduleIsCurrent()) {
                discardStaleResidentPresentationContinuation();
                return;
              }
              postStepPresentationAdmitted = residentPresentationIsAdmitted(
                scene.getSphResidentRenderState?.() || overlay.__sphResidentRenderState,
                scene.getSphResidentSurfaceDraw?.() || overlay.__sphResidentSurfaceDraw,
                { requireCurrentSource: selectedNativeSurfaceConsumerRefresh }
              );
            }
            if (!residentRenderScheduleIsCurrent()) {
              discardStaleResidentPresentationContinuation();
              return;
            }
            const postStepPresentationProof = overlay.__sphResidentPresentationProof
            || postStepPresentationWait
            || null;
            overlay.__sphResidentPostStepPresentationProof = postStepPresentationProof;
            if (selectedNativeSurfaceConsumerRefresh) {
              residentPostStepPresentationGate =
                resolveSphNativeSurfacePostStepPresentationGateSettlement({
                  gate: residentPostStepPresentationGate,
                  generation,
                  currentGeneration: particleSyncGeneration,
                  scheduleToken,
                  currentScheduleToken: pendingMlsMpmResidentStepsToken,
                  presentationAdmitted: postStepPresentationAdmitted,
                  presentationVisible:
                    overlay.__sphResidentPresentationProof?.visible === true,
                  presentationProof:
                    overlay.__sphResidentPresentationProof || null,
                  presentationProofWait: postStepPresentationWait,
                  presentationHandoffAdmission:
                    postStepPresentationHandoffAdmission,
                  presentationHandoffWait:
                    postStepPresentationHandoffWait,
                  boundedAttemptComplete: true,
                  updatedAtMs: performance.now()
                });
              overlay.__sphResidentPostStepPresentationGate =
                residentPostStepPresentationGate;
              traceResidentSchedule(
                'native-surface-post-step-presentation-gate-settled',
                {
                  status: residentPostStepPresentationGate?.status ?? null,
                  active:
                    residentPostStepPresentationGate?.active === true,
                  postStepPresentationProved:
                    residentPostStepPresentationGate
                      ?.postStepPresentationProved === true,
                  livenessFailOpen:
                    residentPostStepPresentationGate
                      ?.livenessFailOpen === true,
                  proofStatus:
                    residentPostStepPresentationGate?.proofStatus ?? null,
                  proofWaitStatus:
                    residentPostStepPresentationGate
                      ?.proofWaitStatus ?? null
                }
              );
              if (
                residentPostStepPresentationGate?.active
                // W4b: worker-lane schedule issuance is never suppressed by
                // the native-surface presentation gate — the worker lane's
                // presentation flows through the resident render candidate
                // mailbox, so holding physics for a page-side presentation
                // proof would deadlock playback against a proof that this
                // route never produces.
                && !workerLaneScheduleCompletionContinuation
              ) {
                // A non-terminal exact-generation proof still owns the
                // continuation. Terminal unadmitted/error/timeout outcomes are
                // inactive fail-open receipts and preserve playback.
                scheduleContinuation = false;
                restartPlaybackContinuation = false;
                overlay.__mlsMpmResidentAutoSchedule = {
                  ...(overlay.__mlsMpmResidentAutoSchedule || {}),
                  schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
                  status: 'resident-auto-schedule-held-for-current-native-presentation',
                  residentAuto: Boolean(initialResidentAutoEnabled),
                  residentPostStepPresentationGate,
                  updatedAtMs: performance.now()
                };
              }
            }
            if (postStepPresentationAdmitted) {
              completePendingBodyEnvelopePreview({
                generation,
                reason: 'resident-post-step-presentation-ready'
              });
            }
          } else {
            residentRenderReadbackSkippedCount += 1;
            overlay.__sphResidentRenderState = annotateResidentRenderStateCadence(
              scene.getSphResidentRenderState?.() || overlay.__sphResidentRenderState || null,
              {
                ...cadence,
                skipped: true,
                renderReadbackCount: residentRenderReadbackCount,
                skippedCount: residentRenderReadbackSkippedCount
              }
            );
            overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || overlay.__sphResidentSurfaceDraw || null;
            overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.()
              || overlay.__sphResidentSurfaceDrawOverlayPolicy
              || null;
            overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.()
              || overlay.__sphResidentPressureInterfaceState
              || null;
            updateResidentGasPressureSummary(overlay.__mlsMpmResidentStep);
            updateResidentPerf({
              residentStepsPerSchedule: normalizedStepCount,
              renderReadbacks: residentRenderReadbackCount,
              skippedRenderReadbacks: residentRenderReadbackSkippedCount,
              accumulatedSubvisibleMotionM: residentAccumulatedSubvisibleMotionM,
              subvisibleMotionBurstCount: residentSubvisibleMotionBurstCount,
              effectiveRenderReadbackCadence: cadence.effectiveCadence,
              playbackVisualRefreshForced: false,
              lastRenderReadbackSkipped: true
            });
          }
        } catch (error) {
          if (!residentRenderScheduleIsCurrent()) {
            discardStaleResidentPresentationContinuation();
            return;
          }
          const renderStateError =
            error instanceof Error ? error.message : String(error);
          overlay.__sphResidentRenderStateError = renderStateError;
          if (
            selectedNativeSurfaceConsumerRefresh
            && residentPostStepPresentationGate?.active
          ) {
            const settledGate =
              resolveSphNativeSurfacePostStepPresentationGateSettlement({
                gate: residentPostStepPresentationGate,
                generation,
                currentGeneration: particleSyncGeneration,
                scheduleToken,
                currentScheduleToken: pendingMlsMpmResidentStepsToken,
                presentationProof:
                  overlay.__sphResidentPresentationProof || null,
                boundedAttemptComplete: true,
                refreshError: renderStateError,
                updatedAtMs: performance.now()
              });
            if (settledGate !== residentPostStepPresentationGate) {
              residentPostStepPresentationGate = settledGate;
              overlay.__sphResidentPostStepPresentationGate = settledGate;
              traceResidentSchedule(
                'native-surface-post-step-presentation-gate-settled',
                {
                  status: settledGate?.status ?? null,
                  active: settledGate?.active === true,
                  postStepPresentationProved:
                    settledGate?.postStepPresentationProved === true,
                  livenessFailOpen:
                    settledGate?.livenessFailOpen === true,
                  refreshError: renderStateError
                }
              );
            }
          }
        }
      } else {
        overlay.__sphResidentRenderState = scene.getSphResidentRenderState?.() || null;
        overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
        overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
        overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
      }
      renderStatus();
      updateWarningBanner();
      return execution;
    }).catch((error) => {
      if (!residentScheduleIsCurrent()) {
        discardStaleResidentPresentationContinuation();
        scheduleLatestGeneration = Boolean(
          overlay.isConnected
          && !resetRebuildPending
          && Number(generation) !== Number(particleSyncGeneration)
        );
        return;
      }
      overlay.__mlsMpmResidentStepsError = error instanceof Error ? error.message : String(error);
      overlay.__mlsMpmResidentStepsPending = null;
      overlay.__mlsMpmResidentStepsSlow = null;
      const residentStepsErrorProgress =
        scheduledScene.scene?.userData?.mlsMpmResidentStepsProgress || null;
      const terminalCurrentError = isSphResidentTerminalAutoScheduleError({
        scheduleIsCurrent: residentScheduleIsCurrent(),
        invocationProgress: residentStepsInvocationProgress,
        currentProgress: residentStepsErrorProgress
      });
      if (terminalCurrentError) {
        scheduleContinuation = false;
        scheduleLatestGeneration = false;
        restartPlaybackContinuation = false;
        setPlaying(false);
        const playButton = overlay.querySelector('#sph-play');
        if (playButton) playButton.textContent = 'Play';
        overlay.__mlsMpmResidentAutoSchedule = {
          ...(overlay.__mlsMpmResidentAutoSchedule || {}),
          schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
          status: 'resident-auto-schedule-stopped-terminal-error',
          residentAuto: Boolean(initialResidentAutoEnabled),
          signature: residentStepsErrorProgress.signature,
          scheduleToken,
          generation,
          progress: residentStepsErrorProgress,
          updatedAtMs: performance.now()
        };
      }
      publishResidentStageOrderTrace({
        status: terminalCurrentError
          ? 'resident-execution-terminal-error-autoplay-stopped'
          : 'resident-execution-error',
        reason: overlay.__mlsMpmResidentStepsError,
        signature,
        scheduleToken,
        stepCount: normalizedStepCount,
        readbackMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        generation
      });
      renderStatus();
      updateWarningBanner();
    }).finally(() => {
      window.clearTimeout(slowNoticeTimer);
      window.clearTimeout(watchdogTimer);
      if (residentScheduleIsCurrent()) {
        updateResidentPerf({
          residentInterfaceRefreshMode: currentResidentInterfaceRefreshMode(),
          residentInterfaceRefreshPending: Boolean(pendingResidentInterfaceRefreshPromise),
          lastResidentCycleMs: performance.now() - residentStartMs,
          lastResidentPostComputeMs: Math.max(
            0,
            (performance.now() - residentStartMs) - Number(residentPerf.lastResidentMs || 0)
          )
        });
      }
      if (
        pendingMlsMpmResidentStepsSignature === signature
        && pendingMlsMpmResidentStepsToken === scheduleToken
      ) {
        pendingMlsMpmResidentStepsSignature = null;
      }
      const nextAdaptiveStepCount = () => (
        adaptiveSyncCadenceEnabled
          ? currentResidentStepsPerSchedule()
          : normalizedStepCount
      );
      const shouldYieldForInitialWorkerVisualFrame = Boolean(
        workerLaneScheduleCompletionContinuation
        && !isWorkerOffscreenFirstFramePresented()
      );
      const runAfterWorkerFirstFramePresented = (launchNext) => {
        if (!shouldYieldForInitialWorkerVisualFrame || isWorkerOffscreenFirstFramePresented()) {
          waitingForFirstWorkerVisualFrame = false;
          launchNext();
          return;
        }
        waitingForFirstWorkerVisualFrame = true;
        const waitStartMs = performance.now();
        const MAX_FIRST_FRAME_PRESENT_WAIT_MS = 12000;
        const pollFirstFrame = () => {
          if (!overlay.isConnected || resetRebuildPending) {
            waitingForFirstWorkerVisualFrame = false;
            return;
          }
          if (
            isWorkerOffscreenFirstFramePresented()
            || (performance.now() - waitStartMs) >= MAX_FIRST_FRAME_PRESENT_WAIT_MS
          ) {
            waitingForFirstWorkerVisualFrame = false;
            launchNext();
            return;
          }
          window.requestAnimationFrame(pollFirstFrame);
        };
        window.requestAnimationFrame(pollFirstFrame);
      };
      if (scheduleLatestGeneration && overlay.isConnected && !resetRebuildPending) {
        window.requestAnimationFrame(() => {
          if (!overlay.isConnected || resetRebuildPending) return;
          scheduleMlsMpmResidentSteps({
            stepCount: nextAdaptiveStepCount(),
            workerLaneProgressEverySteps:
              requestedWorkerLaneProgressEverySteps,
            readbackMode,
            continueFromResidentState: false,
            continuationBudget,
            generation: particleSyncGeneration
          });
        });
      } else if (
        workerLaneScheduleCompletionContinuation
        && scheduleContinuation
        && residentScheduleIsCurrent()
      ) {
        // W4b: the worker lane issues its next batched schedule directly
        // from THIS schedule's completion. Before Frame #1 has painted on
        // the worker canvas, yield briefly so Schedule #2 does not retire
        // Frame #1's source family mid-isosurface compile.
        runAfterWorkerFirstFramePresented(() => {
          if (sphResidentChainedContinuationAllowed({
            scheduleContinuation,
            playing,
            scheduleCurrent: residentScheduleIsCurrent()
          })) {
            scheduleMlsMpmResidentSteps({
              stepCount: nextAdaptiveStepCount(),
              workerLaneProgressEverySteps:
                requestedWorkerLaneProgressEverySteps,
              readbackMode,
              continueFromResidentState: true,
              continuationBudget: continuationBudget - 1,
              generation
            });
          }
        });
      } else if (scheduleContinuation && residentScheduleIsCurrent()) {
        window.requestAnimationFrame(() => {
          if (!sphResidentChainedContinuationAllowed({
            scheduleContinuation,
            playing,
            scheduleCurrent: residentScheduleIsCurrent()
          })) return;
          scheduleMlsMpmResidentSteps({
            stepCount: nextAdaptiveStepCount(),
            workerLaneProgressEverySteps:
              requestedWorkerLaneProgressEverySteps,
            readbackMode,
            continueFromResidentState: true,
            continuationBudget: continuationBudget - 1,
            generation
          });
        });
      } else if (
        workerLaneScheduleCompletionContinuation
        && restartPlaybackContinuation
        && residentScheduleIsCurrent()
      ) {
        // W4b: worker-lane playback restart also issues from schedule
        // completion rather than a page frame.
        runAfterWorkerFirstFramePresented(() => {
          if (overlay.isConnected && playing && generation === particleSyncGeneration) {
            scheduleMlsMpmResidentSteps({
              stepCount: nextAdaptiveStepCount(),
              workerLaneProgressEverySteps:
                requestedWorkerLaneProgressEverySteps,
              readbackMode,
              continueFromResidentState: true,
              continuationBudget: RESIDENT_CONTINUATION_CHAIN_BUDGET,
              generation
            });
          }
        });
      } else if (restartPlaybackContinuation && residentScheduleIsCurrent()) {
        window.requestAnimationFrame(() => {
          if (!overlay.isConnected || !playing || generation !== particleSyncGeneration) return;
          scheduleMlsMpmResidentSteps({
            stepCount: nextAdaptiveStepCount(),
            workerLaneProgressEverySteps:
              requestedWorkerLaneProgressEverySteps,
            readbackMode,
            continueFromResidentState: true,
            continuationBudget: RESIDENT_CONTINUATION_CHAIN_BUDGET,
            generation
          });
        });
      }
    });
    return mountedResidentSchedulePromise;
  }

  // The long-horizon architecture probe must exercise the mounted scheduler,
  // not call the scene's compute method directly.  The mounted scheduler owns
  // the terminal worker-snapshot -> native-surface handoff and therefore is
  // the only path that can prove the preset does not reveal the worker's
  // diagnostic particle canvas after an authoritative schedule commits.
  overlay.__sphScheduleMlsMpmResidentSteps = (options = {}) =>
    scheduleMlsMpmResidentSteps(options);

  async function refreshResidentRenderForCurrentMode(reason = 'render-mode-change') {
    const mode = currentResidentSurfaceDrawDiagnosticMode();
    const token = renderModeRefreshToken + 1;
    renderModeRefreshToken = token;
    const renderModeScene = scene;
    const renderModeGeneration = particleSyncGeneration;
    const renderModeComputeManagerMode = currentResidentComputeManagerMode();
    const renderModeRefreshIsCurrent = () => Boolean(
      token === renderModeRefreshToken
      && renderModeScene === scene
      && renderModeGeneration === particleSyncGeneration
      && overlay.isConnected
      && !resetRebuildPending
      && currentResidentSurfaceDrawDiagnosticMode() === mode
      && currentResidentComputeManagerMode() === renderModeComputeManagerMode
    );
    publishRenderModeSelection('render-mode-refresh-pending', { reason, token });
    const execution = scene.getMlsMpmResidentSteps?.() || overlay.__mlsMpmResidentSteps || null;
    if (!execution?.schema || (execution?.backend !== 'webgpu' && execution?.backend !== 'eshkol-sse1')) {
      publishRenderModeSelection('render-mode-resident-state-pending', {
        reason,
        token,
        residentBackend: execution?.backend || 'pending'
      });
      scheduleMlsMpmResidentSteps({
        stepCount: currentResidentStepsPerSchedule(),
        generation: particleSyncGeneration,
        force: true
      });
      renderStatus();
      updateWarningBanner();
      return null;
    }
    const renderStartMs = performance.now();
    const nativeSurfaceConsumerRefresh = residentSurfaceDrawModeUsesNativeSurfaceConsumer(mode);
    try {
      const renderState = await renderModeScene.refreshSphResidentRenderState?.({
        preferWebGpu: true,
        residentSteps: execution,
        materialProperties: activeMaterialProperties(),
        gasPressureSummary: currentGasPressureSummary(
          overlay.__sphResidentGasPressureSummary
            || activeViewStateGasPressure
            || (driver?.demo ? gasPressureSummary(driver.demo) : null)
        ),
        residentAuthorityHost: currentResidentAuthorityHostForScene(),
        pressureInterfaceGasCellFieldImport:
          scene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldImport || null,
        pressureInterfaceGasCellFieldAdmission:
          scene.getSphResidentPressureInterfaceState?.()?.pressureInterfaceGasCellFieldAdmission || null,
        pressureInterfaceGasCellFieldImportStateKey: execution?.computeManagerTask?.stateKey || null,
        skipPressureInterfaceRefresh:
          shouldSkipSphResidentPressureInterfaceForRenderRefresh({
            schroederSimulationEnabled:
              initialSchroederSimulationConfig.enabled,
            residentComputeManagerMode: renderModeComputeManagerMode,
            workerOwnedResidentLaneActive:
              residentWorkerLaneContinuationReady(execution)
          }),
        renderFieldReadbackMode: nativeSurfaceConsumerRefresh ? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT : undefined,
        renderRowsReadbackMode: nativeSurfaceConsumerRefresh ? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT : undefined,
        renderFieldSurfaceSummaryMode:
          (residentSurfaceDrawModeUsesCompactBridge(mode) || nativeSurfaceConsumerRefresh) ? 'skip' : 'auto',
        surfaceDrawDiagnosticMode: mode,
        surfaceDrawDiagnosticModeExplicit: residentSurfaceDrawDiagnosticModeExplicit,
        allowNativeSurfaceExtraction: nativeSurfaceConsumerRefresh ? true : undefined,
        publicationGuard: renderModeRefreshIsCurrent
      });
      if (!renderModeRefreshIsCurrent()) return renderState;
      overlay.__sphResidentRenderState = annotateResidentRenderStateCadence(renderState, {
        cadence: RESIDENT_RENDER_READBACK_CADENCE,
        effectiveCadence: 1,
        forced: true,
        forceReason: reason,
        reason,
        sequence: residentRenderReadbackSequence + 1,
        skipped: false,
        renderReadbackCount: residentRenderReadbackCount + 1,
        skippedCount: residentRenderReadbackSkippedCount
      });
      overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
      overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
      overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
      overlay.__sphResidentRenderStateError = null;
      residentRenderReadbackSequence += 1;
      residentRenderReadbackCount += 1;
      updateResidentPerf({
        renderReadbacks: residentRenderReadbackCount,
        skippedRenderReadbacks: residentRenderReadbackSkippedCount,
        effectiveRenderReadbackCadence: 1,
        playbackVisualRefreshForced: true,
        lastRenderReadbackMs: performance.now() - renderStartMs,
        lastRenderReadbackSkipped: false
      });
      publishRenderModeSelection('render-mode-refresh-complete', {
        reason,
        token,
        visibleRendererBridge:
          overlay.__sphResidentSurfaceDraw?.visibleRendererBridge
          || renderState?.surfaceDrawVisibleRendererBridge
          || null,
        renderStateStatus: renderState?.status || null
      });
      renderStatus();
      updateWarningBanner();
      return renderState;
    } catch (error) {
      if (!renderModeRefreshIsCurrent()) return null;
      const message = error instanceof Error ? error.message : String(error);
      overlay.__sphResidentRenderStateError = message;
      publishRenderModeSelection('render-mode-refresh-error', {
        reason,
        token,
        error: message
      });
      renderStatus();
      updateWarningBanner();
      return null;
    }
  }

  // Blob size is presentation-only. Never call syncParticles() here: doing so
  // invalidates the worker-retained authority just to change an isosurface
  // radius. The next native presentation refresh consumes the new scale.
  blobInput.addEventListener('input', () => {
    scene.setSurfaceRadiusScale(blobScaleOf());
    renderStatus();
  });

  function revokeLocalBackgroundImageObjectUrl(url, reason = 'local-background-image-retired') {
    if (!url || revokedLocalBackgroundImageObjectUrls.has(url)) return false;
    revokedLocalBackgroundImageObjectUrls.add(url);
    try { URL.revokeObjectURL(url); } catch { /* browser teardown */ }
    overlay.__sphLocalBackgroundImageLastRevocation = {
      schema: 'peercompute.ulg.sph-local-background-image-revocation.v0',
      status: 'local-background-image-object-url-revoked',
      reason,
      updatedAtMs: performance.now()
    };
    return true;
  }

  function publishLocalBackgroundImageStatus({
    status,
    reason = null,
    message = null,
    error = null,
    width = null,
    height = null
  } = {}) {
    const activeUrl = backgroundImageUrlOf();
    const localActive = backgroundImageSelect.value === SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE
      && Boolean(localBackgroundImageObjectUrl);
    const builtInActive = Boolean(activeUrl) && !localActive;
    const defaultMessage = localActive
      ? `Using ${localBackgroundImageFileName || 'a local image'} — session only; nothing was uploaded.`
      : (builtInActive
          ? `Using ${backgroundImageSelect.selectedOptions?.[0]?.textContent || 'the selected background image'}.`
          : 'Using the solid background color. Local images stay on this device.');
    localBackgroundImageStatus.textContent = message || defaultMessage;
    localBackgroundImageStatus.style.color = error ? '#ffb7a1' : '#8fc7b2';
    clearBackgroundImageButton.disabled = !activeUrl && !pendingLocalBackgroundImageObjectUrl;
    overlay.__sphLocalBackgroundImage = {
      schema: 'peercompute.ulg.sph-local-background-image-control.v0',
      status: status || (
        localActive
          ? 'local-background-image-active'
          : (builtInActive ? 'bundled-background-image-active' : 'solid-background-active')
      ),
      reason,
      sessionOnly: true,
      localObjectUrlActive: localActive,
      localObjectUrlPending: Boolean(pendingLocalBackgroundImageObjectUrl),
      fileName: localActive ? localBackgroundImageFileName : null,
      fileType: localActive ? localBackgroundImageFileType : null,
      fileSizeBytes: localActive ? localBackgroundImageFileSizeBytes : 0,
      width,
      height,
      error: error ? String(error) : null,
      updatedAtMs: performance.now()
    };
    return overlay.__sphLocalBackgroundImage;
  }

  function applyBackgroundImageFromControl(
    reason = 'background-image-control-input',
    { refresh = true } = {}
  ) {
    overlay.__sphSceneBackgroundImage = scene.setBackgroundImage?.(
      backgroundImageUrlOf(),
      { reason, refresh }
    ) || null;
    publishLocalBackgroundImageStatus({ reason });
    return overlay.__sphSceneBackgroundImage;
  }

  function cancelPendingLocalBackgroundImage(reason) {
    localBackgroundImageLoadGeneration += 1;
    const pendingUrl = pendingLocalBackgroundImageObjectUrl;
    pendingLocalBackgroundImageObjectUrl = null;
    revokeLocalBackgroundImageObjectUrl(pendingUrl, reason);
  }

  function detachActiveLocalBackgroundImage() {
    const retiredUrl = localBackgroundImageObjectUrl;
    localBackgroundImageObjectUrl = null;
    localBackgroundImageFileName = null;
    localBackgroundImageFileType = null;
    localBackgroundImageFileSizeBytes = 0;
    localBackgroundImageOption.hidden = true;
    localBackgroundImageOption.disabled = true;
    localBackgroundImageOption.textContent = 'Custom image (local session)';
    localBackgroundImageInput.value = '';
    return retiredUrl;
  }

  backgroundImageSelect.addEventListener('change', () => {
    cancelPendingLocalBackgroundImage('local-background-image-selection-superseded');
    const retiredLocalUrl = backgroundImageSelect.value === SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE
      ? null
      : detachActiveLocalBackgroundImage();
    applyBackgroundImageFromControl('background-image-control-change');
    revokeLocalBackgroundImageObjectUrl(retiredLocalUrl, 'local-background-image-replaced-by-selector');
    syncUrlFromControls();
  });

  localBackgroundImageInput.addEventListener('change', () => {
    const file = localBackgroundImageInput.files?.[0] || null;
    if (!file) return;
    // Every non-null selection is authoritative, including an invalid file:
    // a prior candidate must never commit after the user has replaced it.
    cancelPendingLocalBackgroundImage('local-background-image-new-selection');
    const validation = validateSphLocalBackgroundImageFile(file);
    if (!validation.accepted) {
      localBackgroundImageInput.value = '';
      publishLocalBackgroundImageStatus({
        status: validation.status,
        reason: 'local-background-image-file-validation',
        message: validation.reason,
        error: validation.reason
      });
      return;
    }

    const loadGeneration = localBackgroundImageLoadGeneration;
    let candidateUrl = null;
    try {
      candidateUrl = URL.createObjectURL(file);
    } catch (error) {
      localBackgroundImageInput.value = '';
      publishLocalBackgroundImageStatus({
        status: 'local-background-image-object-url-failed',
        reason: 'local-background-image-file-selection',
        message: 'The browser could not open that local image.',
        error: error instanceof Error ? error.message : String(error)
      });
      return;
    }
    pendingLocalBackgroundImageObjectUrl = candidateUrl;
    publishLocalBackgroundImageStatus({
      status: 'local-background-image-loading',
      reason: 'local-background-image-file-selection',
      message: `Checking ${validation.name}…`
    });

    const candidateImage = new Image();
    candidateImage.onload = () => {
      if (
        loadGeneration !== localBackgroundImageLoadGeneration
        || pendingLocalBackgroundImageObjectUrl !== candidateUrl
        || !overlay.isConnected
      ) {
        revokeLocalBackgroundImageObjectUrl(candidateUrl, 'local-background-image-stale-candidate');
        return;
      }
      pendingLocalBackgroundImageObjectUrl = null;
      const previousLocalUrl = localBackgroundImageObjectUrl;
      localBackgroundImageObjectUrl = candidateUrl;
      localBackgroundImageFileName = validation.name;
      localBackgroundImageFileType = validation.type;
      localBackgroundImageFileSizeBytes = validation.sizeBytes;
      localBackgroundImageOption.hidden = false;
      localBackgroundImageOption.disabled = false;
      localBackgroundImageOption.textContent = `Custom: ${validation.name}`;
      backgroundImageSelect.value = SPH_LOCAL_BACKGROUND_IMAGE_CONTROL_VALUE;
      localBackgroundImageInput.value = '';
      applyBackgroundImageFromControl('local-background-image-loaded');
      revokeLocalBackgroundImageObjectUrl(previousLocalUrl, 'local-background-image-replaced');
      syncUrlFromControls();
      publishLocalBackgroundImageStatus({
        status: 'local-background-image-active',
        reason: 'local-background-image-loaded',
        width: Math.max(1, Number(candidateImage.naturalWidth || candidateImage.width) || 1),
        height: Math.max(1, Number(candidateImage.naturalHeight || candidateImage.height) || 1)
      });
    };
    candidateImage.onerror = () => {
      if (pendingLocalBackgroundImageObjectUrl === candidateUrl) {
        pendingLocalBackgroundImageObjectUrl = null;
      }
      revokeLocalBackgroundImageObjectUrl(candidateUrl, 'local-background-image-decode-failed');
      localBackgroundImageInput.value = '';
      if (loadGeneration !== localBackgroundImageLoadGeneration || !overlay.isConnected) return;
      publishLocalBackgroundImageStatus({
        status: 'local-background-image-decode-failed',
        reason: 'local-background-image-file-selection',
        message: `${validation.name} could not be decoded as an image. The current background was kept.`,
        error: 'image-decode-failed'
      });
    };
    candidateImage.src = candidateUrl;
  });

  clearBackgroundImageButton.addEventListener('click', () => {
    cancelPendingLocalBackgroundImage('local-background-image-cleared');
    const retiredLocalUrl = detachActiveLocalBackgroundImage();
    backgroundImageSelect.value = '';
    applyBackgroundImageFromControl('background-image-clear-button');
    revokeLocalBackgroundImageObjectUrl(retiredLocalUrl, 'local-background-image-cleared');
    syncUrlFromControls();
  });

  function applyBackgroundColorFromControl(reason = 'background-color-control-input') {
    overlay.__sphSceneBackgroundColor = scene.setBackgroundColor?.(backgroundColorOf(), { reason }) || null;
    syncUrlFromControls();
    renderStatus();
    updateWarningBanner();
    return overlay.__sphSceneBackgroundColor;
  }
  backgroundColorInput.addEventListener('input', () => {
    applyBackgroundColorFromControl('background-color-control-input');
  });
  function applyLightingModeFromControl(reason = 'lighting-mode-control-change') {
    overlay.__sphSceneLighting = scene.setLightingMode?.(lightingModeOf(), { reason }) || null;
    syncLightingQuickToggle();
    syncUrlFromControls();
    renderStatus();
    updateWarningBanner();
    return overlay.__sphSceneLighting;
  }
  lightingModeSelect.addEventListener('change', () => {
    applyLightingModeFromControl('lighting-mode-control-change');
  });
  function syncLightingQuickToggle() {
    const darkLab = lightingModeOf() === SPH_SCENE_LIGHTING_MODE_DARK_LAB;
    lightingQuickToggle.textContent = darkLab ? '☀ normal lights' : '☾ dark lab';
    lightingQuickToggle.title = darkLab
      ? 'Restore normal laboratory lighting'
      : 'Turn off incident lights and preserve only dim ambient plus physical emission';
    lightingQuickToggle.setAttribute('aria-pressed', String(darkLab));
  }
  lightingQuickToggle.addEventListener('click', () => {
    lightingModeSelect.value = lightingModeOf() === SPH_SCENE_LIGHTING_MODE_DARK_LAB
      ? SPH_SCENE_LIGHTING_MODE_DEFAULT
      : SPH_SCENE_LIGHTING_MODE_DARK_LAB;
    applyLightingModeFromControl('lighting-mode-quick-toggle');
  });
  syncLightingQuickToggle();
  renderModeSelect.addEventListener('change', () => {
    residentSurfaceDrawDiagnosticModeExplicit = true;
    const selectedMode = currentResidentSurfaceDrawDiagnosticMode();
    // Render mode is part of the architecture profile contract. Keep the
    // selector truthful even when the new mode uses the already-mounted
    // backend and therefore does not reload the page.
    syncArchitectureControlDependencies({ normalizeDependencies: false });
    syncUrlFromControls();
    const requiredBackend = sphRendererBackendRequiredForRenderMode(selectedMode);
    if (requiredBackend !== initialSphRendererBackend) {
      // The renderer backend is fixed at mount time; a cross-backend mode
      // change (e.g. native surface -> three-render-row spheres) would leave
      // the new bridge unrendered. The URL was just synced with the mode and
      // its required backend, so reload into the working configuration.
      publishRenderModeSelection('render-mode-renderer-backend-reload', {
        requiredRendererBackend: requiredBackend,
        mountedRendererBackend: initialSphRendererBackend
      });
      globalThis.location?.reload?.();
      return;
    }
    refreshResidentRenderForCurrentMode('render-mode-control-change');
  });

  function dimensionsEqual(a, b, tolerance = 1e-9) {
    return Array.isArray(a)
      && Array.isArray(b)
      && a.length >= 3
      && b.length >= 3
      && Math.abs(Number(a[0]) - Number(b[0])) <= tolerance
      && Math.abs(Number(a[1]) - Number(b[1])) <= tolerance
      && Math.abs(Number(a[2]) - Number(b[2])) <= tolerance;
  }

  function clearSceneDerivedSignatures() {
    pendingOpticalLookupSignature = null;
    pendingSphGpuParticleUploadSignature = null;
    pendingMlsMpmGpuParticleUploadSignature = null;
    pendingMlsMpmMechanicsPredictionSignature = null;
    pendingMlsMpmP2gGridProjectionSignature = null;
    pendingMlsMpmGridUpdateSignature = null;
    pendingMlsMpmG2pReconstructionSignature = null;
    pendingMlsMpmResidentStepsSignature = null;
    waitingForFirstWorkerVisualFrame = false;
  }

  function invalidateResidentRuntimeForReset(reason = 'demo-rebuild') {
    resetRebuildPending = true;
    clearResidentStartupPresentationDeferredManualIntent(
      `resident runtime invalidated for reset: ${reason}`
    );
    residentStartupPresentationHandoff = null;
    overlay.__sphResidentStartupPresentationHandoff = null;
    residentPostStepPresentationGate = null;
    overlay.__sphResidentPostStepPresentationGate = null;
    residentNativeSurfaceCameraPresentationRecovery = null;
    overlay.__sphNativeSurfaceCameraPresentationRecovery = null;
    residentNativeSurfaceCameraPresentationRecoveryEpoch += 1;
    residentNativeSurfaceCameraPresentationRecoveryContext = null;
    void releaseWorkerLaneNativeSurfacePresentationMirror();
    residentNativeSurfaceLatePresentationRecoveryEpoch += 1;
    residentNativeSurfaceLatePresentationRecovery = null;
    overlay.__sphNativeSurfaceLatePresentationRecovery = null;
    overlay.__sphResidentPostStepPresentationProof = null;
    overlay.__sphResidentPostStepPresentationHandoff = null;
    particleSyncGeneration += 1;
    consecutiveStaleResidentSchedules = 0;
    pendingMlsMpmResidentStepsToken += 1;
    residentInterfaceRefreshToken += 1;
    pendingResidentInterfaceRefreshPromise = null;
    renderModeRefreshToken += 1;
    disposeMountedMechanicsStageWorkerRunner(`${reason}-resident-reset`);
    clearSceneDerivedSignatures();
    scene.resetResidentStateForParticleReset?.({ reason, clearOverlay: true });
    overlay.__sphLastStepResult = null;
    overlay.__sphResidentRenderState = null;
    overlay.__sphResidentRenderStateError = null;
    overlay.__sphResidentRenderReadbackCadence = null;
    overlay.__sphResidentMaterialInterfaceState = null;
    overlay.__sphResidentMaterialInterfaceStateError = null;
    overlay.__sphResidentPressureInterfaceState = null;
    overlay.__sphResidentPressureInterfaceStateError = null;
    overlay.__sphResidentSurfaceDraw = null;
    overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
    overlay.__sphResidentGasPressureSummary = null;
    overlay.__sphSchroederAdoptedParticleStorage = null;
    overlay.__sphSchroederAdoptedParticleStoragePublication = null;
    overlay.__mlsMpmP2gGridProjection = null;
    overlay.__mlsMpmGridUpdate = null;
    overlay.__mlsMpmG2pReconstruction = null;
    overlay.__mlsMpmResidentStep = null;
    overlay.__mlsMpmResidentSteps = null;
    overlay.__mlsMpmResidentStepsError = null;
    overlay.__mlsMpmResidentStepsPending = null;
    overlay.__mlsMpmResidentStepsSlow = null;
    overlay.__mlsMpmResidentStepsStale = null;
    overlay.__mlsMpmResidentSourceMode = 'reset-pending-rebuild';
    overlay.__mlsMpmResidentContinuedFromResidentState = false;
    overlay.__mlsMpmResidentContinuationAvailable = false;
    overlay.__sphResetStatus = {
      schema: 'peercompute.ulg.sph-demo-reset-status.v0',
      status: 'resident-state-invalidated-for-reset',
      reason,
      generation: particleSyncGeneration,
      updatedAtMs: performance.now()
    };
    publishResidentStageOrderTrace({
      status: 'resident-reset-invalidated',
      reason,
      generation: particleSyncGeneration
    });
    residentRenderReadbackSequence = 0;
    residentRenderReadbackCount = 0;
    residentRenderReadbackSkippedCount = 0;
    residentAccumulatedSubvisibleMotionM = 0;
    residentSubvisibleMotionBurstCount = 0;
    resetResidentPerf(reason);
  }

  function resetSceneForDimensions(boxDimsM, resetReason) {
    const nextDims = Array.isArray(boxDimsM) ? [...boxDimsM] : boxDimensionsFromControls();
    disposeMountedMechanicsStageWorkerRunner(`${resetReason}-scene-reset`);
    if (dimensionsEqual(sceneBoxDimsM, nextDims)) {
      scene.setResidentAuthorityHost?.(currentResidentAuthorityHostForScene());
      scene.setSurfaceRadiusScale(blobScaleOf());
      overlay.__sphSceneBackgroundColor = scene.setBackgroundColor?.(backgroundColorOf(), {
        reason: `${resetReason}-scene-reused`,
        refresh: false
      }) || null;
      overlay.__sphSceneLighting = scene.setLightingMode?.(lightingModeOf(), {
        reason: `${resetReason}-scene-reused`,
        refresh: false
      }) || null;
      applyBackgroundImageFromControl(`${resetReason}-scene-reused`, { refresh: false });
      scene.resetResidentStateForParticleReset?.({
        reason: `${resetReason}-scene-reused`,
        clearOverlay: true
      });
      clearSceneDerivedSignatures();
      overlay.__sphResidentRenderState = null;
      overlay.__sphResidentRenderStateError = null;
      overlay.__sphResidentMaterialInterfaceState = null;
      overlay.__sphResidentMaterialInterfaceStateError = null;
      overlay.__sphResidentPressureInterfaceState = null;
      overlay.__sphResidentPressureInterfaceStateError = null;
      overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
      overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
      overlay.__sphSchroederAdoptedParticleStorage = null;
      overlay.__sphSchroederAdoptedParticleStoragePublication = null;
      overlay.__sphGpuParticleUpload = scene.getSphGpuParticleUpload?.() || null;
      overlay.__mlsMpmGpuParticleUpload = scene.getMlsMpmGpuParticleUpload?.() || null;
      resetResidentPerf(`${resetReason}-scene-reused`);
      overlay.__sphSceneReuseStatus = {
        schema: 'peercompute.ulg.sph-scene-reuse-status.v0',
        status: 'reused-existing-scene',
        reason: resetReason,
        dimensionsM: [...nextDims],
        updatedAtMs: performance.now()
      };
      return;
    }
    scene.dispose();
    sceneBoxDimsM = nextDims;
    scene = createSphPhaseScene(sceneContainer, {
      presentationPlaying: playing,
      stageMechanicsTraceEnabled: initialStageMechanicsTraceEnabled,
      boxDimsM: nextDims,
      surfaceRadiusScale: blobScaleOf(),
      preserveDrawingBuffer: preserveDrawingBufferForCapture,
      rendererBackend: initialSphRendererBackend,
      rendererWebGpuPresentation: initialThreeWebGpuRendererPresentationEnabled,
      rendererWebGpuResidentDevice: initialThreeWebGpuRendererResidentDeviceEnabled,
      rendererWebGpuPresentationUnsafe: initialThreeWebGpuRendererPresentationUnsafe,
      rendererWebGpuSurfaceBufferPresentation: initialThreeWebGpuSurfaceBufferPresentationEnabled,
      rendererWebGpuDeviceResult: initialRendererWebGpuDeviceResult,
      residentGpuTimestampProfiling:
        initialResidentGpuTimestampProfilingEnabled,
      nativeRenderFieldMaxTotalCells: initialNativeRenderFieldMaxTotalCells,
      nativeMarchingCubesVertexRowsByteBudget: initialNativeMarchingCubesVertexRowsByteBudget,
      residentSurfaceDrawOverlay: residentSurfaceDrawOverlayMode,
      residentSurfaceDrawDiagnosticMode: currentResidentSurfaceDrawDiagnosticMode(),
      backgroundColor: backgroundColorOf(),
      lightingMode: lightingModeOf(),
      nativeSurfacePixelValidation: nativeSurfacePixelValidationEnabled,
      workerOffscreenPresentation: workerOffscreenPresentationEnabled,
      workerParticleOverlay: initialWorkerParticleOverlayEnabled,
      renderOwnershipPolicy: initialPeerComputeRenderOwnershipPolicy,
      materialInterfaceSurfaceTablePolicy: initialMaterialInterfaceSurfaceTablePolicy,
      residentAuthorityHost: currentResidentAuthorityHostForScene(),
      a6PeerRelayUrl: initialPeerRelayUrl,
      a6PeerRoomId: initialPeerRoomId,
      a6PeerIceServers: initialPeerIceServers,
      a6PeerIceTransportPolicy: initialPeerIceTransportPolicy,
      cameraPositionNormalized: initialCameraPositionNormalized,
      cameraTargetNormalized: initialCameraTargetNormalized
    });
    applySchroederRenderProxyOverlayFlag(scene);
    overlay.__sphScene = scene;
    overlay.__sphSceneBackgroundColor = scene.scene?.userData?.sphSceneBackgroundColor || null;
    overlay.__sphSceneLighting = scene.getLightingMode?.() || null;
    applyBackgroundImageFromControl(`${resetReason}-scene-recreated`, { refresh: false });
    overlay.__sphPeerComputeRenderOwnershipPolicy =
      scene.getPeerComputeRenderOwnershipPolicy?.()
      || scene.scene?.userData?.sphPeerComputeRenderOwnershipPolicy
      || initialPeerComputeRenderOwnershipPolicy;
    overlay.__sphWorkerOffscreenPresentation = scene.getWorkerOffscreenPresentation?.() || null;
    overlay.__sphOpticalGpuLookup = scene.getOpticalGpuLookup?.() || null;
    overlay.__sphThermalMaterialTable = scene.getSphThermalMaterialTable?.() || null;
    overlay.__sphReactionTable = scene.getSphReactionTable?.() || null;
    overlay.__sphResidentRenderState = scene.getSphResidentRenderState?.() || null;
    overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
    overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
    overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
    overlay.__sphSchroederAdoptedParticleStorage = null;
    overlay.__sphSchroederAdoptedParticleStoragePublication = null;
    overlay.__sphGpuParticleState = scene.getSphGpuParticleState?.() || null;
    overlay.__sphGpuParticleUpload = scene.getSphGpuParticleUpload?.() || null;
    overlay.__mlsMpmGpuParticleState = scene.getMlsMpmGpuParticleState?.() || null;
    overlay.__mlsMpmGpuParticleUpload = scene.getMlsMpmGpuParticleUpload?.() || null;
    overlay.__mlsMpmMechanicsPrediction = scene.getMlsMpmMechanicsPrediction?.() || null;
    overlay.__mlsMpmP2gGridProjection = scene.getMlsMpmP2gGridProjection?.() || null;
    overlay.__mlsMpmGridUpdate = scene.getMlsMpmGridUpdate?.() || null;
    overlay.__mlsMpmG2pReconstruction = scene.getMlsMpmG2pReconstruction?.() || null;
    overlay.__mlsMpmResidentStep = scene.getMlsMpmResidentStep?.() || null;
    overlay.__mlsMpmResidentSteps = scene.getMlsMpmResidentSteps?.() || null;
    overlay.__mlsMpmResidentRequestedReadbackMode = scene.getMlsMpmResidentRequestedReadbackMode?.() || SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
    clearSceneDerivedSignatures();
    resetResidentPerf(resetReason);
    overlay.__sphSceneReuseStatus = {
      schema: 'peercompute.ulg.sph-scene-reuse-status.v0',
      status: 'recreated-scene',
      reason: resetReason,
      dimensionsM: [...nextDims],
      updatedAtMs: performance.now()
    };
  }

  function applyWorkerCacheLookup(lookup) {
    if (!lookup?.schema) return false;
    peerClosureCacheLookup = lookup.peerClosureCacheLookup || peerClosureCacheLookup;
    sphColdStartCacheLookup = lookup.sphColdStartCacheLookup || sphColdStartCacheLookup;
    peerClosureCacheConsumed = Object.keys(peerClosureCacheLookup?.closures || {}).length > 0;
    overlay.__sphWorkerCacheLookup = {
      schema: lookup.schema,
      status: lookup.status,
      timing: lookup.timing || null,
      materialHits: peerClosureCacheLookup?.hitCount ?? 0,
      materialMisses: peerClosureCacheLookup?.missCount ?? 0,
      reactionStatus: sphColdStartCacheLookup?.status || null,
      reactionRecords: sphColdStartCacheLookup?.reactionCount ?? 0,
      productReuseRecords: sphColdStartCacheLookup?.productReuseCount ?? 0
    };
    return true;
  }

  function persistWorkerCacheSnapshot(storageKey, snapshot) {
    if (!storageAvailable() || typeof snapshot !== 'string') {
      return { status: 'skipped', bytes: 0 };
    }
    try {
      window.localStorage.setItem(storageKey, snapshot);
      return { status: 'stored', bytes: snapshot.length };
    } catch (error) {
      return {
        status: 'write-error',
        bytes: snapshot.length,
        reason: error instanceof Error ? error.message : String(error)
      };
    }
  }

  function applyWorkerCachePersistence(persistence) {
    if (!persistence?.schema) return false;
    const materialStore = persistWorkerCacheSnapshot(
      PEER_CLOSURE_CACHE_STORAGE_KEY,
      persistence.material?.cacheSnapshot
    );
    const coldStore = persistWorkerCacheSnapshot(
      SPH_COLD_START_CACHE_STORAGE_KEY,
      persistence.coldStart?.cacheSnapshot
    );
    peerClosureCacheWrite = {
      ...(persistence.material?.summary || {}),
      storageWriteStatus: materialStore.status,
      storageWriteBytes: materialStore.bytes,
      storageWriteReason: materialStore.reason || null
    };
    sphColdStartCacheWrite = {
      ...(persistence.coldStart?.summary || {}),
      storageWriteStatus: coldStore.status,
      storageWriteBytes: coldStore.bytes,
      storageWriteReason: coldStore.reason || null
    };
    overlay.__sphWorkerCachePersistence = {
      schema: persistence.schema,
      status: persistence.status,
      timing: persistence.timing || null,
      materialStore,
      coldStore,
      material: persistence.material?.summary || null,
      coldStart: persistence.coldStart?.summary || null
    };
    return materialStore.status === 'stored' || coldStore.status === 'stored';
  }

  function applyWorkerStaticTableCache(result) {
    const update = result?.staticTableCacheUpdate || null;
    const snapshot = result?.staticTableCacheSnapshot || update?.cacheSnapshot || null;
    if (!update?.schema || typeof snapshot !== 'string') return false;
    const storage = persistStaticTableCacheSnapshot({ ...update, cacheSnapshot: snapshot });
    sphStaticTableCacheSummary = compactStaticTableSummary(result?.staticTableCacheSummary || null);
    sphStaticTableCacheWrite = compactStaticTableCacheUpdate(
      { ...update, cacheSnapshot: snapshot },
      {
        backend: 'cpu-worker-rebuild',
        storage,
        readyBundle: Boolean(result?.staticTableCacheBundle?.hitCount)
      }
    );
    if (result?.staticTableCacheBundle?.hitCount > 0) {
      rememberStaticTableCacheBundle(result.staticTableCacheBundle, {
        signature: staticTableSnapshotSignature(snapshot),
        durationMs: update?.timing?.totalMs || 0,
        backend: 'cpu-worker-rebuild'
      });
    } else {
      scheduleStaticTableCacheRead({ reason: 'worker-rebuild-static-cache', snapshot, force: true });
    }
    return true;
  }

  function applyWorkerRebuildResult(result, generation) {
    const artifact = result?.artifact || null;
    const outputs = artifact?.outputs || result?.outputs || {};
    // The worker packs the per-slot object arrays columnar for transport; this
    // restores exactly the arrays createSphPhaseViewState produced. Safe on an
    // unpacked value, so an older worker build still works.
    const viewState = unpackSphPhaseViewStateFromTransport(
      result?.viewState || outputs.viewState
    );
    if (!viewState?.positionsM || generation !== workerRebuildGeneration) {
      // A worker task that throws is reported as an error artifact, which lands
      // here with no positionsM and used to be discarded silently -- the app
      // then waited on initial-material-closure-pending forever with nothing
      // to show for it. Record why, so a failed rebuild is diagnosable instead
      // of looking like a hang.
      if (generation === workerRebuildGeneration && !viewState?.positionsM) {
        const outputError = outputs?.error
          ?? artifact?.outputs?.error
          ?? artifact?.validation?.blockers?.join?.(', ')
          ?? result?.error?.message
          ?? (viewState ? 'worker rebuild returned a view state without positionsM' : 'worker rebuild returned no view state');
        overlay.__sphPhaseRebuildWorkerError = {
          schema: 'peercompute.ulg.sph-phase-rebuild-worker-error.v0',
          generation,
          reason: String(outputError).slice(0, 800),
          artifactStatus: artifact?.execution?.status ?? null,
          validationStatus: artifact?.validation?.status ?? null,
          updatedAtMs: performance.now()
        };
        blockSphSimulationRuntime(String(outputError), { source: 'worker-rebuild-error-artifact' });
        renderStatus();
        updateWarningBanner();
      }
      return false;
    }
    driver = null;
    activeViewStatePreflight = result?.preflight || outputs.preflight || null;
    overlay.__sphPhasePreflight = activeViewStatePreflight;
    activeViewStateTotals = result?.totals || outputs.totals || viewState.totals || null;
    activeViewStatePhaseSummary = result?.phaseMassSummary || outputs.phaseMassSummary || viewState.phaseMassSummary || null;
    activeViewStateGasPressure = result?.gasPressureSummary || outputs.gasPressureSummary || viewState.gasPressureSummary || null;
    const workerTiming = outputs.timing || artifact?.execution?.timing || null;
    blockedError = null;
    applyWorkerCacheLookup(result?.cacheLookup || outputs.cacheLookup);
    const persistedWorkerCache = applyWorkerCachePersistence(result?.cachePersistence || outputs.cachePersistence);
    if (!persistedWorkerCache) {
      writeLocalCachePersistence(
        viewState.materialProperties || {},
        viewState.reactionDiscovery,
        'worker-result-persistence-fallback'
      );
    }
    applyWorkerStaticTableCache(result);
    publishPeerClosureCacheState();
    overlay.__sphPhaseWorkerTiming = workerTiming;
    overlay.__sphPhaseRebuildWorker = {
      schema: SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
      status: 'complete',
      rootTaskId: result?.rootTaskId || activeWorkerRebuildTask?.rootTaskId || null,
      artifactRef: result?.artifactRef || null,
      generation,
      backend: artifact?.execution?.backend || 'cpu-worker',
      materialKeys: outputs.materialKeys || outputs.viewStateSummary?.materialKeys || Object.keys(viewState.materialProperties || {}),
      timing: workerTiming,
      directViewState: Boolean(result?.viewState),
      artifactViewStateSummary: outputs.viewStateSummary || null,
      updatedAtMs: performance.now()
    };
    resetSceneForDimensions(viewState.box?.dimensionsM || boxDimensionsFromControls(), 'worker-rebuild');
    overlay.__sphDriver = null;
    syncParticles(viewState, 'peercompute-worker-packed-state');
    renderStatus();
    updateWarningBanner();
    const postRebuildIntent = consumePendingPostRebuildIntent();
    if (postRebuildIntent === 'play' || postRebuildIntent === 'step') {
      queueMicrotask(() => {
        if (!overlay.isConnected) return;
        overlay.querySelector(
          postRebuildIntent === 'play' ? '#sph-play' : '#sph-step'
        )?.click();
      });
    } else if (postRebuildIntent == null && (residentAutoStartEnabled || studioManaged)) {
      startConfiguredResidentAutoplay();
    }
    return true;
  }

  function rebuildDemoFromControls() {
    if (simulationRuntimeBlocked()) return false;
    setPlaying(false);
    overlay.querySelector('#sph-play').textContent = 'Play';
    driver = createDriverFromControls();
    activeViewStatePreflight = null;
    // The box dimensions may have changed, so rebuild the scene (its field/wireframe/camera are
    // sized to the box at creation) against the new driver's box.
    resetSceneForDimensions(driver?.demo.box.dimensionsM ?? boxDimensionsFromControls(), 'demo-rebuild');
    overlay.__sphDriver = driver;
    syncParticles();
    renderStatus();
    updateWarningBanner();
    return Boolean(driver);
  }

  function ensureInteractiveDriverFromCache() {
    if (simulationRuntimeBlocked()) return false;
    if (driver) return true;
    if (cpuClosureTask?.active || (cacheMissDerivationPending() && !cacheReadyForInteractiveDriver())) {
      renderStatus();
      updateWarningBanner();
      return false;
    }
    const startMs = performance.now();
    const next = createDriverFromControls({ preferActiveViewStateCache: true });
    recordPerformanceSpan('main-thread interactive driver from cache', startMs, performance.now(), {
      status: next ? 'ready' : 'blocked',
      cacheStatus: next?.demo?.reactionDiscovery?.cache?.cacheStatus || null
    });
    if (!next) {
      renderStatus();
      updateWarningBanner();
      return false;
    }
    driver = next;
    activeViewStatePreflight = null;
    resetSceneForDimensions(driver?.demo.box.dimensionsM ?? boxDimensionsFromControls(), 'interactive-driver-from-cache');
    overlay.__sphDriver = driver;
    syncParticles();
    renderStatus();
    updateWarningBanner();
    return true;
  }

  function cancelWorkerRebuildForReset(reason = 'demo-rebuild') {
    const gate = workerRebuildResetGate({
      currentGeneration: workerRebuildGeneration,
      activeTask: activeWorkerRebuildTask,
      reason,
      nowMs: performance.now()
    });
    workerRebuildGeneration = gate.generation;
    activeWorkerRebuildTask = gate.activeWorkerRebuildTask;
    overlay.__sphPhaseRebuildWorker = gate.workerStatus;
    return gate;
  }

  function scheduleWorkerDemoRebuild({ reason = 'control-rebuild' } = {}) {
    if (!simulationRuntimeAdmission.ready) return false;
    const generation = workerRebuildGeneration + 1;
    workerRebuildGeneration = generation;
    const pendingPreview = overlay.__sphPendingPresentation;
    if (pendingPreview?.active === true
      && pendingPreview.generation == null
      && pendingPreview.particleGeneration == null) {
      // Reset shows its replacement before a worker task has been allocated.
      // Bind that exact preview now; particle binding and displayed-source
      // admission still happen separately after this task's result arrives.
      overlay.__sphPendingPresentation = Object.freeze({
        ...pendingPreview,
        generation,
        updatedAtMs: performance.now()
      });
    }
    const submittedAtMs = performance.now();
    const controlOptions = driverOptionsFromControls();
    const taskOptions = workerRebuildTaskOptions(controlOptions);
    activeWorkerRebuildTask = {
      generation,
      status: 'submitted',
      reason,
      optionsHash: JSON.stringify({
        bodies: controlOptions.initialBodies,
        drop: controlOptions.dropMaterial,
        base: controlOptions.baseMaterial,
        counts: [controlOptions.dropParticleEdge, controlOptions.baseParticleEdge],
        box: controlOptions.scenario?.box?.dimensionsM
      }),
      submittedAtMs
    };
    overlay.__sphPhaseRebuildWorker = {
      schema: SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
      ...activeWorkerRebuildTask
    };
    setCpuClosureTask({
      label: 'material/reaction/closure rebuild',
      location: 'ulg-runtime worker',
      reason: 'supervised PeerCompute sph.phase.rebuild task'
    });
    statusEl.textContent = 'submitting material state and derived chemistry to ulg-runtime worker...';
    Promise.resolve(runtime.runSphPhaseRebuild(taskOptions)).then((result) => {
      if (generation !== workerRebuildGeneration) return;
      activeWorkerRebuildTask = {
        ...activeWorkerRebuildTask,
        rootTaskId: result?.rootTaskId || null,
        status: 'complete'
      };
      const artifact = result?.artifact || null;
      recordPerformanceSpan('ulg-runtime worker createSphPhaseDemo', submittedAtMs, performance.now(), {
        reason,
        backend: artifact?.execution?.backend || 'cpu-worker',
        reactionCount: result?.viewState?.reactions?.length
          ?? artifact?.outputs?.viewStateSummary?.reactionCount
          ?? artifact?.outputs?.viewState?.reactions?.length
          ?? 0,
        materialCount: Object.keys(result?.viewState?.materialProperties || {}).length
          || artifact?.outputs?.viewStateSummary?.materialKeys?.length
          || Object.keys(artifact?.outputs?.viewState?.materialProperties || {}).length
      });
      applyWorkerRebuildResult(result, generation);
    }).catch((error) => {
      if (generation !== workerRebuildGeneration) return;
      pendingPostRebuildIntent = null;
      recordPerformanceSpan('ulg-runtime worker createSphPhaseDemo failed', submittedAtMs, performance.now(), {
        reason,
        error: error instanceof Error ? error.message : String(error)
      });
      const message = error instanceof Error ? error.message : String(error);
      overlay.__sphPhaseRebuildWorker = {
        schema: SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
        status: 'blocked-runtime-worker',
        generation,
        reason: message,
        updatedAtMs: performance.now()
      };
      blockSphSimulationRuntime(message, {
        source: 'runtime-worker-rebuild',
        errorCode: error?.code || null
      });
    }).finally(() => {
      if (generation === workerRebuildGeneration) {
        activeWorkerRebuildTask = null;
        setCpuClosureTask(null);
        publishPeerClosureCacheState();
        renderStatus();
        updateWarningBanner();
      }
    });
  }

  function scheduleDemoRebuild({ delayMs = 0 } = {}) {
    if (!simulationRuntimeAdmission.ready) return false;
    pendingControlEdit = false;
    syncUrlFromControls();
    if (rebuildTimer != null) window.clearTimeout(rebuildTimer);
    setPlaying(false);
    interactiveSimulationStateReady = false;
    syncSphInteractiveControlAvailability();
    overlay.querySelector('#sph-play').textContent = 'Play';
    publishPendingBodyEnvelopePreview({
      reason: 'replacement-material-closure-pending',
      generation: null
    });
    invalidateResidentRuntimeForReset('demo-rebuild');
    const canUseWorkerRebuild = typeof runtime?.runSphPhaseRebuild === 'function';
    if (canUseWorkerRebuild) cancelWorkerRebuildForReset('demo-rebuild');
    const rebuildLocation = canUseWorkerRebuild ? 'ulg-runtime worker' : 'blocked';
    setCpuClosureTask({
      label: 'material/reaction/closure rebuild',
      location: rebuildLocation,
      reason: canUseWorkerRebuild
        ? 'supervised PeerCompute sph.phase.rebuild task'
        : 'the required ULG runtime worker is unavailable'
    });
    statusEl.textContent = 'rebuilding material state and derived chemistry...';
    rebuildTimer = window.setTimeout(() => {
      rebuildTimer = null;
      if (canUseWorkerRebuild) {
        scheduleWorkerDemoRebuild();
        return;
      }
      blockSphSimulationRuntime(
        'the required ULG runtime worker is unavailable; no main-thread rebuild will run',
        { source: 'runtime-worker-rebuild-admission' }
      );
      setCpuClosureTask(null);
      publishPeerClosureCacheState();
      updateWarningBanner();
    }, Math.max(0, Number(delayMs) || 0));
  }

  function clearLocalDerivedCachesAndRebuild() {
    const startMs = performance.now();
    sphCacheClearStatus = clearSphLocalDerivedCaches();
    peerClosureCacheLookup = null;
    peerClosureCacheWrite = null;
    peerClosureCacheConsumed = false;
    sphColdStartCacheLookup = null;
    sphColdStartCacheWrite = null;
    staticTableCacheReadGeneration += 1;
    staticTableCacheBundle = null;
    staticTableCacheBundleSignature = null;
    staticTableCacheStorageSignature = 'empty';
    sphStaticTableCacheRead = null;
    sphStaticTableCacheWrite = null;
    sphStaticTableCacheSummary = null;
    recordPerformanceSpan('clear local derived caches', startMs, performance.now(), {
      materialRecords: sphCacheClearStatus.materialRecords ?? 0,
      reactionRecords: sphCacheClearStatus.reactionRecords ?? 0,
      productReuseRecords: sphCacheClearStatus.productReuseRecords ?? 0,
      tableRecords: sphCacheClearStatus.tableRecords ?? 0,
      gpuWarmupRecords: sphCacheClearStatus.gpuWarmupRecords ?? 0
    });
    publishPeerClosureCacheState();
    renderStatus();
    updateWarningBanner();
    scheduleDemoRebuild();
  }

  const legacyInitialBodyControlKeys = new Set([
    'drop', 'base', 'dropt', 'baset', 'iceh', 'ironh', 'dropn', 'basen'
  ]);
  const initialBodyContainerControlKeys = new Set(['boxx', 'boxy', 'boxz']);
  function reloadWithScenarioPresetRuntime(entry) {
    // Runtime tuning (dt/CFL/cadence/manager mode) is resolved while the
    // resident renderer and authority host are created. Rebuilding only the
    // particle driver would leave those mount-time policies from the previous
    // preset alive until the next manual reload. Serialize the selected
    // preset's runtime alongside its visible controls and reload once so the
    // controls, driver, renderer, and resident host all share one authority.
    syncUrlFromControls();
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    for (const key of mountedPresetRuntimeResetKeys) {
      params.delete(key);
    }
    for (const [key, value] of Object.entries(entry.runtime || {})) {
      if (value != null && value !== '') params.set(key, String(value));
    }
    // `scenario=<id>` is the authority for the preset surface mode. Do not
    // serialize an ambiguous override that changes worker-lane ownership on
    // the reload we are about to perform.
    params.delete('surfaceDraw');
    params.delete('surfaceDrawDiagnostic');
    mountedRuntimeControlReloadPending = true;
    window.history.replaceState(
      null,
      '',
      canonicalMountedLocationWithHash(params, {
        clearSearchKeys: ['scenario', ...mountedPresetRuntimeResetKeys]
      })
    );
    window.location.reload();
  }
  architectureProfileSelect.disabled = false;
  architectureProfileSelect.addEventListener('change', () => {
    applyArchitectureProfile(architectureProfileSelect.value);
  });
  scenarioPresetSelect.disabled = false;
  initialBodiesEditorReady = true;
  initialBodiesEl.inert = false;
  addInitialBodyButton.disabled = false;
  for (const [key, el] of Object.entries(urlControls)) {
    if (key === 'scenario') {
      el.addEventListener('change', () => {
        const entry = sphPhaseScenarioPresetById(el.value);
        if (!entry) {
          syncUrlFromControls();
          return;
        }
        for (const [controlKey, value] of Object.entries(entry.controls)) {
          const control = urlControls[controlKey];
          if (control) applyUrlValueToControl(controlKey, control, value);
        }
        currentInitialBodies = legacyInitialBodiesFromProxyControls();
        setInitialBodiesEditorError();
        renderInitialBodiesEditor();
        reloadWithScenarioPresetRuntime(entry);
      });
    } else if (mountedRuntimeControlKeys.has(key)) {
      el.addEventListener('change', () => {
        if (typeof el.checkValidity === 'function' && !el.checkValidity()) {
          el.reportValidity?.();
          return;
        }
        replaceMountedRuntimeHashAndReload({
          reason: `mounted-runtime-control-${key}`
        });
      });
    } else if (key === 'blob') {
      el.addEventListener('change', syncUrlFromControls);
    } else if (key === 'bg') {
      el.addEventListener('change', () => applyBackgroundColorFromControl('background-color-control-change'));
    } else if (key === 'bgimg') {
      // Background image changes are render-only; the change listener added
      // at control creation already applies + syncs the URL. No demo rebuild.
    } else if (key === 'lighting') {
      // Lighting is render-only; the dedicated live listener applies it and
      // syncs the URL without rebuilding or resetting the physics state.
    } else {
      el.addEventListener('change', () => {
        if (legacyInitialBodyControlKeys.has(key)) {
          currentInitialBodies = legacyInitialBodiesFromProxyControls();
          setInitialBodiesEditorError();
          renderInitialBodiesEditor();
        }
        if (initialBodyContainerControlKeys.has(key)) {
          try {
            validateInitialBodiesEditorState(currentInitialBodies);
            setInitialBodiesEditorError();
          } catch (error) {
            setInitialBodiesEditorError(error, { blocksSimulation: true });
            return;
          }
        }
        scenarioPresetSelect.value = 'custom';
        stageControlEdit();
      });
    }
  }

  function activeMaterialProperties() {
    return driver?.demo?.materialProperties || activeViewState?.materialProperties || {};
  }

  function syncParticles(viewStateOverride = null, sourceMode = 'cpu-packed-state') {
    particleSyncGeneration += 1;
    consecutiveStaleResidentSchedules = 0;
    const viewState = viewStateOverride || (driver ? createSphPhaseViewState(driver) : null);
    if (!viewState) {
      interactiveSimulationStateReady = false;
      activeViewState = null;
      activeViewStateTotals = null;
      activeViewStatePhaseSummary = null;
      activeViewStateGasPressure = null;
      const requestedPhysicalLawGroups = physicalLawGroupsFromControls();
      const activePhysicalLawGroups = effectivePhysicalLawGroups(null);
      const reactionActivation = reactionActivationConfigurationFromControls();
      scene.setParticles({
        positionsM: new Float32Array(0),
        colorsRgb: new Float32Array(0),
        particleRadiiM: new Float32Array(0),
        materials: [],
        reactions: [],
        reactionActivationPolicy:
          reactionActivation.reactionActivationPolicy,
        physicalLawGroups: activePhysicalLawGroups,
        requestedPhysicalLawGroups,
        surfaceTensionLawAdmission: null,
        nuclearCherenkovSources: null,
        nuclearCherenkovSnapshot: null
      });
      overlay.__sphPhysicalLawGroups = requestedPhysicalLawGroups;
      overlay.__sphEffectivePhysicalLawGroups = activePhysicalLawGroups;
      overlay.__sphReactionActivationConfiguration = reactionActivation;
      overlay.__sphSurfaceTensionLawAdmission = null;
      overlay.__sphResidentRenderState = scene.getSphResidentRenderState?.() || null;
      overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
      overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
      overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
      syncSphInteractiveControlAvailability();
      return;
    }
    activeViewState = viewState;
    activeViewStateTotals = viewState.totals || null;
    activeViewStatePhaseSummary = viewState.phaseMassSummary || null;
    activeViewStateGasPressure = viewState.gasPressureSummary || null;
    activeViewStateSource = sourceMode;
    overlay.__sphPhaseViewState = viewState;
    overlay.__sphPhaseViewStateSource = sourceMode;
    const staticTableCache = readStaticTableCacheBundle();
    const requestedPhysicalLawGroups = physicalLawGroupsFromControls();
    const activePhysicalLawGroups = effectivePhysicalLawGroups(
      viewState.surfaceTensionLawAdmission
    );
    const reactionActivation = reactionActivationConfigurationFromControls();
    const sceneReactions = reactionActivation.authoritativeDynamicActivation
      ? (viewState.reactionDiscovery?.reactions ?? viewState.reactions)
      : viewState.reactions;
    scene.setParticles({
      positionsM: viewState.positionsM,
      colorsRgb: viewState.colorsRgb,
      particleRadiiM: viewState.particleRadiiM,
      materials: viewState.materials,
      emissiveByMaterial: viewState.emissiveByMaterial,
      emissiveTemperatureByMaterial: viewState.emissiveTemperatureByMaterial ?? null,
      materialProperties: viewState.materialProperties,
      // The authoritative route receives the discovered catalog while its
      // effective writer set is still dormant. This provisions the sealed
      // watch and successor table without executing reaction physics on the
      // page-side reference driver.
      reactions: sceneReactions,
      reactionActivationPolicy:
        reactionActivation.reactionActivationPolicy,
      reactionContactRadiusM: viewState.reactionContactRadiusM,
      sphGpuParticleState: viewState.sphGpuParticleState,
      mlsMpmGpuParticleState: viewState.mlsMpmGpuParticleState,
      renderDomainCounts: viewState.counts,
      physicalLawGroups: activePhysicalLawGroups,
      requestedPhysicalLawGroups,
      surfaceTensionLawAdmission: viewState.surfaceTensionLawAdmission,
      wallTemperaturesK: viewState.wallTemperaturesK || viewState.scenario?.walls?.faces || null,
      wallReservoirAuthority:
        viewState.wallReservoirAuthority
        ?? viewState.scenario?.walls?.authority
        ?? null,
      ambientTemperatureK:
        viewState.ambientTemperatureK
        ?? viewState.scenario?.ambientTemperatureK
        ?? null,
      thermalEnvironmentAuthority:
        viewState.thermalEnvironmentAuthority
        ?? viewState.scenario?.thermalEnvironment
        ?? null,
      nuclearCherenkovSources: viewState.nuclearCherenkovSources ?? null,
      nuclearCherenkovSnapshot: viewState.nuclearCherenkovSnapshot ?? null,
      staticTableCache
    });
    resetRebuildPending = false;
    if (overlay.__sphResetStatus?.status === 'resident-state-invalidated-for-reset') {
      overlay.__sphResetStatus = {
        ...overlay.__sphResetStatus,
        status: 'particle-state-resynced-after-reset',
        completedAtMs: performance.now()
      };
      publishResidentStageOrderTrace({
        status: 'resident-reset-particle-state-resynced',
        reason: sourceMode,
        generation: particleSyncGeneration,
        particleCount: Math.floor((viewState.positionsM?.length || 0) / 3)
      });
    }
    overlay.__sphPhysicalLawGroups = requestedPhysicalLawGroups;
    overlay.__sphEffectivePhysicalLawGroups = activePhysicalLawGroups;
    overlay.__sphReactionActivationConfiguration = reactionActivation;
    overlay.__sphSurfaceTensionLawAdmission =
      viewState.surfaceTensionLawAdmission;
    overlay.__sphOpticalGpuLookup = scene.getOpticalGpuLookup?.() || null;
    overlay.__sphThermalMaterialTable = scene.getSphThermalMaterialTable?.() || null;
    overlay.__sphReactionTable = scene.getSphReactionTable?.() || null;
    overlay.__sphResidentRenderState = scene.getSphResidentRenderState?.() || null;
    overlay.__sphResidentPressureInterfaceState = scene.getSphResidentPressureInterfaceState?.() || null;
    overlay.__sphResidentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || null;
    overlay.__sphResidentSurfaceDrawOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
    overlay.__sphGpuParticleState = scene.getSphGpuParticleState?.() || null;
    overlay.__mlsMpmGpuParticleState = scene.getMlsMpmGpuParticleState?.() || null;
    overlay.__mlsMpmGridUpdate = scene.getMlsMpmGridUpdate?.() || null;
    overlay.__mlsMpmG2pReconstruction = scene.getMlsMpmG2pReconstruction?.() || null;
    overlay.__mlsMpmResidentStep = scene.getMlsMpmResidentStep?.() || null;
    overlay.__mlsMpmResidentSteps = scene.getMlsMpmResidentSteps?.() || null;
    overlay.__sphSetParticlesTiming = scene.scene?.userData?.sphSetParticlesTiming || null;
    overlay.__sphSameMaterialDomainMergeDiagnostics =
      scene.scene?.userData?.sphSameMaterialDomainMergeDiagnostics || null;
    overlay.__sphSurfaceApplyTiming = scene.scene?.userData?.sphSurfaceApplyTiming || null;
    overlay.__mlsMpmResidentSourceMode = sourceMode;
    overlay.__mlsMpmResidentContinuedFromResidentState = false;
    overlay.__mlsMpmResidentContinuationAvailable = false;
    if (!staticTableCache?.hitCount && !staticTableCacheTaskPending()) {
      scheduleStaticTableCacheUpdate({ reason: sourceMode });
    }
    publishPeerClosureCacheState();
    scheduleOpticalGpuLookupRefresh();
    if (overlay.__sphStandaloneMechanicsPredictionEnabled) {
      scheduleMlsMpmMechanicsPrediction();
    } else {
      overlay.__mlsMpmMechanicsPrediction = disabledStandaloneMechanicsPrediction(
        viewState.sphGpuParticleState,
        viewState.mlsMpmGpuParticleState
      );
    }
    bindPendingBodyEnvelopePreviewToParticleGeneration(particleSyncGeneration);
    scheduleInitialMlsMpmResidentSteps({ generation: particleSyncGeneration });
    interactiveSimulationStateReady = true;
    syncSphInteractiveControlAvailability();
  }

  function stepDemoForVisualTest(steps = 1) {
    if (!driver && !ensureInteractiveDriverFromCache()) {
      return {
        blocked: true,
        reason: blockedError?.message || 'first-principles material resolution blocked',
        blockers: blockedError?.blockers || []
      };
    }
    const count = Math.max(1, Math.round(Number(steps) || 1));
    let reactionEventsStep = 0;
    for (let i = 0; i < count; i += 1) {
      driver.step();
      reactionEventsStep += driver.demo.lastStepTiming?.reactionEvents || 0;
    }
    recordPhysicsFrame(count);
    syncParticles();
    renderStatus();
    const reactionLedger = driver.demo.state.reactionLedger || null;
    const result = {
      step: driver.demo.state.step ?? 0,
      time: driver.demo.state.time ?? 0,
      reactionEventsStep,
      reactionEventsTotal: reactionLedger?.eventCount ?? reactionEventsStep,
      gasPressureSummary: gasPressureSummary(driver.demo),
      particlesByMaterial: driver.demo.state.particles.reduce((acc, particle) => {
        acc[particle.material] = (acc[particle.material] || 0) + 1;
        return acc;
      }, {}),
      phaseMassSummary: phaseMassSummary(driver.demo),
      reactionLedger: reactionLedger ? {
        schema: reactionLedger.schema || 'peercompute.ulg.sph-reaction-ledger.v0',
        eventCount: reactionLedger.eventCount ?? 0,
        productMassKgByMaterial: { ...(reactionLedger.productMassKgByMaterial || {}) },
        gasMassKgByMaterial: { ...(reactionLedger.gasMassKgByMaterial || {}) },
        heatJ: reactionLedger.heatJ ?? 0,
        massResidualKg: reactionLedger.massResidualKg ?? 0,
        maxAbsAtomResidualMol: reactionLedger.maxAbsAtomResidualMol ?? null,
        chargeResidualMol: reactionLedger.chargeResidualMol ?? null
      } : null
    };
    overlay.__sphLastStepResult = result;
    return result;
  }
  overlay.__sphStep = stepDemoForVisualTest;
  // Diagnostic hook: proofs that drive scene.refresh* directly (bypassing
  // the mount scheduler) re-render the status panel from the live scene
  // getters before asserting panel truth.
  overlay.__sphRenderStatus = renderStatus;

  function lawGroupStatusText() {
    const requested = physicalLawGroupsFromControls();
    const admission = activeViewState?.surfaceTensionLawAdmission ?? null;
    const effective = effectivePhysicalLawGroups(admission);
    return Object.entries(requested)
      .map(([key, enabled]) => {
        if (key !== 'surfaceTension' || !enabled) {
          return `${key}=${enabled ? 'on' : 'off'}`;
        }
        return effective.surfaceTension
          ? `${key}=on(admitted-single-level-s9ab)`
          : `${key}=pending(${admission?.reason || 'route-not-admitted'})`;
      })
      .join(' ');
  }

  // Explicit pure-vapor vs condensed-steam readout: summarizes the derived
  // optical visibility gates on gas/vapor surfaces (phase-resolved steam
  // optics plan). Reads mesh userData written by the visibility resolver.
  function vaporOpticalModeStatusText() {
    const rows = [];
    const describeVisibility = (key, visibility) => {
      const mode = visibility.reason === 'derived-droplet-scattering-visible'
        ? 'condensed-steam'
        : visibility.reason === 'derived-vapor-optical-depth-visible'
        ? 'optically-thick-vapor'
        : 'pure-vapor-thin';
      const tau = Number.isFinite(visibility.opticalDepth) ? visibility.opticalDepth.toFixed(3) : 'n/a';
      const sigma = Number.isFinite(visibility.scatteringCoefficientPerM)
        ? visibility.scatteringCoefficientPerM.toFixed(3)
        : 'n/a';
      rows.push(`${key}=${mode}(tau=${tau} sigma=${sigma}/m ${visibility.visible ? 'shown' : 'hidden'})`);
    };
    scene?.scene?.traverse?.((obj) => {
      const visibility = obj?.userData?.opticalSurfaceVisibility;
      const descriptor = obj?.userData?.renderDescriptor || obj?.userData?.descriptor || null;
      const phase = String(descriptor?.phase ?? obj?.userData?.phase ?? '').toLowerCase();
      if (!visibility || (phase !== 'gas' && phase !== 'vapor')) return;
      describeVisibility(descriptor?.renderKey || descriptor?.material || 'gas', visibility);
    });
    // Native WebGPU consumer surfaces never become Three meshes; report their
    // gas-phase entries from the retained drawState metadata instead. Steam
    // and other multi-material secondaries live in additionalSurfaceDraws
    // (surfaceKey embeds material|phase), not the primary surfaces list.
    const nativeDrawState = scene?.scene?.userData?.sphResidentSurfaceDrawRenderBridge?.drawState || null;
    const additionalDraws = Array.isArray(nativeDrawState?.additionalSurfaceDraws)
      ? nativeDrawState.additionalSurfaceDraws
      : [];
    for (const draw of additionalDraws) {
      const key = String(draw?.surfaceKey || '');
      if (!/\|gas\b|\bsteam\b|\|vapor\b/i.test(key)) continue;
      rows.push(`${key}[native-additional]=attached(vertex-count-gpu-resident)`);
    }
    const nativeSurfaces = nativeDrawState?.surfaces;
    if (Array.isArray(nativeSurfaces)) {
      for (const surface of nativeSurfaces) {
        const phase = String(surface?.phase ?? surface?.descriptor?.phase ?? '').toLowerCase();
        if (phase !== 'gas' && phase !== 'vapor') continue;
        const key = surface?.renderKey || surface?.material || surface?.surfaceKey || 'gas';
        const optics = surface?.optical || surface?.optics || surface?.descriptor?.optical || null;
        if (optics) {
          describeVisibility(`${key}[native]`, resolveOpticalSurfaceVisibility({
            optics,
            descriptorOrRow: surface?.descriptor || surface,
            wasVisible: true
          }));
        } else {
          rows.push(`${key}[native]=drawn(optics-metadata-unavailable)`);
        }
      }
    }
    return rows.length ? rows.join(' ') : 'no-gas-surfaces';
  }

  function renderModeStatusText(residentSurfaceDraw = null, residentRenderState = null) {
    const selection = overlay.__sphRenderModeSelection || null;
    const requestedMode = currentResidentSurfaceDrawDiagnosticMode();
    const particleRenderMode = residentSurfaceDraw?.renderBridgeParticleRenderMode
      || residentRenderState?.surfaceDrawRenderBridgeParticleRenderMode
      || selection?.particleRenderMode
      || 'surface';
    const sphereSizingMode = residentSurfaceDraw?.renderBridgeSphereSizingMode
      || residentRenderState?.surfaceDrawRenderBridgeSphereSizingMode
      || (particleRenderMode === 'variable-size-spheres' ? 'per-particle-radius' : 'n/a');
    const pbrSource = residentSurfaceDraw?.renderBridgeSpherePbrMaterialSource
      || residentRenderState?.surfaceDrawRenderBridgeSpherePbrMaterialSource
      || (particleRenderMode === 'variable-size-spheres' ? 'pending-closure-derived-pbr' : 'n/a');
    return `requested=${requestedMode} particle=${particleRenderMode} sizing=${sphereSizingMode} pbr=${pbrSource}`;
  }

  let statusRenderLastMs = 0;
  let statusRenderTimer = null;
  let statusRenderDirty = false;
  let studioDiagnosticsVisible = false;
  function statusPanelHidden() {
    if (studioManaged) return !studioDiagnosticsVisible;
    return overlay.querySelector('#sph-panel')?.classList?.contains('collapsed') === true;
  }
  function flushStatusRender() {
    if (statusRenderTimer) {
      clearTimeout(statusRenderTimer);
      statusRenderTimer = null;
    }
    statusRenderDirty = false;
    renderStatusNow();
  }
  function renderStatus() {
    const decision = resolveSphStatusRefreshDecision({
      panelHidden: statusPanelHidden(),
      lastRenderMs: statusRenderLastMs,
      nowMs: Date.now()
    });
    if (decision.action === 'skip-hidden') {
      statusRenderDirty = true;
      return;
    }
    if (decision.action === 'render-now') {
      statusRenderDirty = false;
      renderStatusNow();
      return;
    }
    statusRenderDirty = true;
    if (statusRenderTimer) return;
    statusRenderTimer = setTimeout(() => {
      statusRenderTimer = null;
      if (statusRenderDirty && !statusPanelHidden()) {
        statusRenderDirty = false;
        renderStatusNow();
      }
    }, decision.delayMs);
  }
  function renderStatusNow() {
    statusRenderLastMs = Date.now();
    currentResidentStepsPerSchedule();
    if (simulationRuntimeBlocked()) {
      statusEl.textContent = `simulation blocked — ${simulationRuntimeAdmission.reason}`;
      return;
    }
    if (!driver && activeViewState) {
      const pre = activeViewStatePreflight || {};
      const totals = activeViewStateTotals || activeViewState.totals || {};
      const phase = activeViewStatePhaseSummary || activeViewState.phaseMassSummary || { byMaterialPhase: {} };
      const gasPressure = currentGasPressureSummary(activeViewStateGasPressure || activeViewState.gasPressureSummary || null);
      const materialPhases = formatMaterialPhaseMasses(phase.byMaterialPhase || {});
      const particleCounts = materialParticleCountsText(materialParticleCountsFromMaterials(activeViewState.materials || []));
      const solidFractions = solidFractionStatusText(phase);
      const ledger = pre.energyBudget?.wallLedger?.map((w) => `  ${w.faceId} ${w.role} ${fmt(w.heatJ)}J`).join('\n') || '  pending';
      const residentSteps = scene.getMlsMpmResidentSteps?.() || overlay.__mlsMpmResidentSteps || null;
      const residentStep = scene.getMlsMpmResidentStep?.() || overlay.__mlsMpmResidentStep || null;
      const p2gProjection = scene.getMlsMpmP2gGridProjection?.() || overlay.__mlsMpmP2gGridProjection || null;
      const gridUpdate = scene.getMlsMpmGridUpdate?.() || overlay.__mlsMpmGridUpdate || null;
      const residentRenderState = scene.getSphResidentRenderState?.() || overlay.__sphResidentRenderState || null;
      const residentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || overlay.__sphResidentSurfaceDraw || null;
      const residentSurfaceOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.()
        || overlay.__sphResidentSurfaceDrawOverlayPolicy
        || null;
      const schroederRenderSource = scene.getSchroederRenderSource?.()
        || scene.scene?.userData?.schroederRenderSource
        || null;
      const schroederDrawSource = scene.getSchroederRenderProxyDrawSource?.()
        || scene.scene?.userData?.schroederRenderProxyDrawSource
        || null;
      const schroederBackendSelection = scene.getSchroederRenderProxyBackendSelection?.()
        || scene.scene?.userData?.schroederRenderProxyBackendSelection
        || null;
      const schroederAdoptedStorage = schroederAdoptedParticleStorageTelemetry(residentSteps);
      const reactionTable = scene.getSphReactionTable?.() || overlay.__sphReactionTable || null;
      const residentRequestedReadback = residentSteps?.requestedReadbackMode
        || residentStep?.requestedReadbackMode
        || overlay.__mlsMpmResidentRequestedReadbackMode
        || SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
      const residentActualReadback = residentSteps?.readbackMode || residentStep?.readbackMode || 'pending';
      const residentBackend = residentSteps?.backend || residentStep?.backend || 'pending';
      const renderStateReadbackAvailable = residentSteps?.renderStateReadbackAvailable
        ?? residentStep?.renderStateReadbackAvailable
        ?? null;
      const {
        normalHotLoopReadbackFree,
        productionHotLoopHostDependencyFree
      } = currentResidentReadbackTelemetryEvidence({
        residentSteps,
        residentStep
      });
      const gridDims = gridUpdate?.gridDims || p2gProjection?.gridDims || residentStep?.gridUpdate?.gridDims || null;
      const gridNodeCount = gridUpdate?.gridNodeCount || p2gProjection?.gridNodeCount || residentStep?.gridNodeCount || 0;
      const gridSpacingM = gridUpdate?.gridSpacingM || p2gProjection?.gridSpacingM || activeViewState.gpuMechanics?.gridSpacingM || null;
      const residentPerfSummary = overlay.__sphResidentPerf || residentPerf;
      const residentAutoSchedule = overlay.__mlsMpmResidentAutoSchedule || null;
      const residentExecutionPolicyStatus = residentExecutionPolicyStatusText(
        residentSteps?.residentExecutionPolicy
          || overlay.__mlsMpmResidentExecutionPolicy
          || residentAutoSchedule?.residentExecutionPolicy
          || null
      );
      const residentStageTiming = residentStep?.stageTiming
        || residentSteps?.finalStep?.stageTiming
        || residentPerfSummary?.lastResidentStageTiming
        || null;
      const residentMotion = residentMotionDiagnostic({ residentStep, residentSteps, gridSpacingM });
      overlay.__sphResidentMotionDiagnostic = residentMotion;
      const renderPressureSource = residentRenderState?.gasPressureSummarySource
        || overlay.__sphResidentGasPressureSummary?.source
        || gasPressure?.source
        || 'pending';
      const renderPressureOpticalState = residentRenderState?.residentPressureOpticalStateApplied ?? false;
      const renderCadence = residentRenderState?.renderReadbackCadence
        || overlay.__sphResidentRenderReadbackCadence
        || null;
      const residentRenderError = overlay.__sphResidentRenderStateError || null;
      const residentMaterialInterfaceState = scene.getSphResidentMaterialInterfaceState?.()
        || overlay.__sphResidentMaterialInterfaceState
        || residentRenderState?.materialInterfaceField
        || null;
      const residentProductMass = residentStep?.residentProductMass || residentSteps?.finalStep?.residentProductMass || null;
      const workerTiming = overlay.__sphPhaseWorkerTiming || overlay.__sphPhaseRebuildWorker?.timing || null;
      statusEl.textContent = [
        `preflight        : ${pre.status || 'worker-view-state'} (feasible=${pre.feasibility?.feasible ?? 'pending'})`,
        `final phase      : ${phaseStatusText(pre, activeViewState.dropMaterial, activeViewState.baseMaterial)}`,
        `heat to walls    : ${fmt(pre.energyBudget?.heatExportedToWallsJ)} J`,
        `masses (kg)      : ${massStatusText(pre, activeViewState.dropMaterial, activeViewState.baseMaterial)}`,
        `particles        : ${particleCounts}`,
        `reaction         : ${reactionStatusText(activeViewState.reactionNote)}`,
        `material phases  : ${materialPhases || '—'}`,
        `gas pressure     : ${gasPressureStatusText(gasPressure)}`,
        `solid fractions  : ${solidFractions || '—'}`,
        `total energy     : ${fmt(totals.totalEnergyJ)} J`,
        `momentum |p|     : ${fmt(totals.momentumMagnitudeKgMPerS)} kg·m/s`,
        `view state       : ${activeViewStateSource}`,
        `law groups       : ${lawGroupStatusText()}`,
        `resident auto    : ${residentAutoSchedule?.status || (initialResidentAutoEnabled ? 'enabled' : 'disabled')}`,
        `resident workers : ${initialResidentWorkersEnabled ? 'enabled' : 'disabled-by-url'}`,
        `resident policy  : ${residentExecutionPolicyStatus}`,
        `schroeder sim   : ${schroederSimulationStatusText({ residentSteps, residentStep, residentRenderState, residentSurfaceDraw, schroederRenderSource, schroederDrawSource, schroederBackendSelection })}`,
        `ss storage      : adoption=${schroederAdoptedStorage.adoptionStatus || 'pending'} pub=${schroederAdoptedStorage.publicationStatus || 'pending'} resolver=${schroederAdoptedStorage.localResolverStatus || 'pending'} ready=${Boolean(schroederAdoptedStorage.localResolverReady)} stage=${schroederAdoptedStorage.continuationScheduleStatus || 'pending'} raw-transfer=${Boolean(schroederAdoptedStorage.rawGpuBufferPeerComputeTransfer)}`,
        `resident backend : ${residentBackend}`,
        `mls grid         : dims=${gridDims ? gridDims.join('x') : 'pending'} nodes=${gridNodeCount || 'pending'} dx=${Number.isFinite(gridSpacingM) ? fmt(gridSpacingM, 3) : 'pending'}m`,
        `resident readback: requested=${residentRequestedReadback} actual=${residentActualReadback}`,
        `render readback  : available=${renderStateReadbackAvailable == null ? 'pending' : String(renderStateReadbackAvailable)} hot-loop-no-full=${normalHotLoopReadbackFree == null ? 'pending' : String(normalHotLoopReadbackFree)} production-host-free=${productionHotLoopHostDependencyFree == null ? 'pending' : String(productionHotLoopHostDependencyFree)}`,
        `resident motion  : status=${residentMotion.status} max-dx=${Number.isFinite(residentMotion.maxDisplacementM) ? fmt(residentMotion.maxDisplacementM, 6) : 'pending'}m max-v=${Number.isFinite(residentMotion.maxSpeedMPerS) ? fmt(residentMotion.maxSpeedMPerS, 6) : 'pending'}m/s threshold=${fmt(residentMotion.visibleThresholdM, 6)}m batch-est=${Number.isFinite(residentMotion.estimatedBatchDisplacementUpperBoundM) ? fmt(residentMotion.estimatedBatchDisplacementUpperBoundM, 6) : 'pending'}m accumulated=${fmt(renderCadence?.accumulatedSubvisibleMotionM ?? residentPerfSummary?.accumulatedSubvisibleMotionM ?? 0, 6)}m bursts=${renderCadence?.subvisibleMotionBurstCount ?? residentPerfSummary?.subvisibleMotionBurstCount ?? 0} pressure-impulse=${Number.isFinite(residentMotion.pressureImpulseNSeconds) ? fmt(residentMotion.pressureImpulseNSeconds, 6) : 'pending'}N*s`,
        `resident reaction: status=${residentStep?.stageStatus?.reaction || (reactionTable?.reactionCount > 0 ? 'pending' : 'no-derived-reactions')} backend=${residentStep?.stageBackends?.reaction || 'pending'} reactions=${reactionTable?.reactionCount ?? 0}`,
        `resident product : status=${residentProductMass?.status || 'pending'} rows=${residentProductMass?.productEventRowCount ?? 0} unplaced=${Number.isFinite(residentProductMass?.unplacedProductMassKg) ? fmt(residentProductMass.unplacedProductMassKg) : 'pending'}kg eos=${residentProductMass?.eosCouplingStatus || 'pending'}`,
        `material iface  : owner=${residentMaterialInterfaceState?.authority || 'pending'} source=${residentMaterialInterfaceState?.source || 'pending'} status=${residentMaterialInterfaceState?.status || 'pending'} ready=${residentMaterialInterfaceState?.readySurfaceCount ?? 0}/${residentMaterialInterfaceState?.surfaceCount ?? 0} source-field=${residentMaterialInterfaceState?.interfaceSourceFieldSchema || residentMaterialInterfaceState?.sourceFieldSchema || 'pending'} candidate-readback=${Boolean(residentMaterialInterfaceState?.candidateReadback)}`,
        `render source    : ${residentRenderState?.source || 'cpu-particles'} status=${residentRenderState?.status || 'pending'} backend=${residentRenderState?.backend || 'pending'} rows=${residentRenderState?.particleCount ?? 0} field-cells=${residentRenderState?.renderFieldTotalCells ?? 0} field-readback=${Boolean(residentRenderState?.renderFieldReadback)}`,
        `render mode      : ${renderModeStatusText(residentSurfaceDraw, residentRenderState)}`,
        `render error     : ${residentRenderError || 'none'}`,
        `surface draw     : status=${residentSurfaceDraw?.status || residentRenderState?.surfaceDrawStatus || 'pending'} policy=${residentSurfaceDraw?.overlayPolicyStatus || residentRenderState?.surfaceDrawOverlayPolicyStatus || residentSurfaceOverlayPolicy?.status || 'pending'} mode=${residentSurfaceDraw?.overlayPolicyMode || residentRenderState?.surfaceDrawOverlayPolicyMode || residentSurfaceOverlayPolicy?.mode || 'pending'} active=${residentSurfaceDraw?.activeSurfaceCount ?? residentRenderState?.surfaceDrawActiveSurfaceCount ?? 0} vertices=${residentSurfaceDraw?.vertexCount ?? residentRenderState?.surfaceDrawVertexCount ?? 0} draw-retained=${Boolean(residentSurfaceDraw?.drawRowsBufferRetained ?? residentRenderState?.surfaceDrawRowsBufferRetained)} indirect-retained=${Boolean(residentSurfaceDraw?.drawIndirectRowsBufferRetained ?? residentRenderState?.surfaceDrawIndirectRowsBufferRetained)} compact-retained=${Boolean(residentSurfaceDraw?.compactedVertexRowsBufferRetained ?? residentRenderState?.surfaceDrawCompactedVertexRowsBufferRetained)} readback=${Boolean(residentSurfaceDraw?.surfaceDrawReadback ?? residentRenderState?.surfaceDrawReadback)} bridge=${residentSurfaceDraw?.visibleRendererBridge || residentRenderState?.surfaceDrawVisibleRendererBridge || 'pending'} depth=${residentSurfaceDraw?.renderBridgeDepthPolicy || residentRenderState?.surfaceDrawRenderBridgeDepthPolicy || 'pending'} depth-ready=${Boolean(residentSurfaceDraw?.renderBridgeDepthAttachmentReady ?? residentRenderState?.surfaceDrawRenderBridgeDepthAttachmentReady)} transparent=${residentSurfaceDraw?.renderBridgeTransparencyCompositeMode || residentRenderState?.surfaceDrawRenderBridgeTransparencyCompositeMode || 'pending'} optics=${residentSurfaceDraw?.renderBridgeOpticalRenderSource || residentRenderState?.surfaceDrawRenderBridgeOpticalRenderSource || 'pending'} records=${residentSurfaceDraw?.renderBridgeOpticalRecordCount ?? residentRenderState?.surfaceDrawRenderBridgeOpticalRecordCount ?? 0} spectra=${residentSurfaceDraw?.renderBridgeOpticalSpectralSampleCount ?? residentRenderState?.surfaceDrawRenderBridgeOpticalSpectralSampleCount ?? 0} swap=${residentSurfaceDraw?.renderBridgeTemporalSwapPolicy || residentRenderState?.surfaceDrawRenderBridgeTemporalSwapPolicy || 'pending'} retained=${Boolean(residentSurfaceDraw?.renderBridgeRetainedPreviousOverlay ?? residentRenderState?.surfaceDrawRenderBridgeRetainedPreviousOverlay)}`,
        `render pressure  : source=${renderPressureSource} optical-state=${Boolean(renderPressureOpticalState)}`,
        `steam optics     : ${vaporOpticalModeStatusText()}`,
        `render cadence   : every=${renderCadence?.cadence ?? RESIDENT_RENDER_READBACK_CADENCE} effective=${renderCadence?.effectiveCadence ?? residentPerfSummary?.effectiveRenderReadbackCadence ?? RESIDENT_RENDER_READBACK_CADENCE} forced=${Boolean(renderCadence?.forced ?? residentPerfSummary?.playbackVisualRefreshForced)} reason=${renderCadence?.reason || 'pending'} sequence=${renderCadence?.sequence ?? 0} skipped=${renderCadence?.skippedCount ?? 0} last-skipped=${Boolean(renderCadence?.skipped)}`,
        `resident profile : submissions=${residentPerfSummary?.residentSubmissions ?? 0} stale=${residentPerfSummary?.staleResidentSubmissions ?? 0} substeps=${residentPerfSummary?.residentStepsPerSchedule ?? currentResidentStepsPerSchedule()} target=${currentResidentTargetSubsteps()} step-ms=${fmt(residentPerfSummary?.lastResidentMs, 1)} render-ms=${fmt(residentPerfSummary?.lastRenderReadbackMs, 1)} ${residentCompletionRateStatusText()}`,
        `resident stages  : ${residentStageTimingStatusText(residentStageTiming)}`,
        `scene sync       : ${sceneSyncTimingStatusText(overlay.__sphSetParticlesTiming)}`,
        `worker rebuild   : ${workerRebuildTimingStatusText(workerTiming)}`,
        `cadence          : ${sphDashboardCadenceText(frameCounters)}`,
        `closure cache    : lookup=${peerClosureCacheLookup?.status || 'pending'} hits=${peerClosureCacheLookup?.hitCount ?? 0} misses=${peerClosureCacheLookup?.missCount ?? 0} stale=${peerClosureCacheLookup?.staleCount ?? 0} stored=${peerClosureCacheWrite?.entryCount ?? 0} consumed=${Boolean(peerClosureCacheConsumed)}`,
        `cold cache       : ${coldStartCacheStatusText()}`,
        `cache clear      : ${cacheClearStatusText()}`,
        `perf trace       : ${performanceTraceStatusText()}`,
        `cpu closure task : ${cpuClosureTask?.active ? `${cpuClosureTask.label} (${cpuClosureTask.location})` : 'idle'}`,
        `per-wall ledger  :\n${ledger}`,
        ``,
        `validation       : scientific=false sph=false phase=false (worker view-state evidence-only)`
      ].join('\n');
      return;
    }
    const workerStatus = overlay.__sphPhaseRebuildWorker || null;
    if (!driver && workerStatus?.status && !blockedError) {
      const workerTiming = overlay.__sphPhaseWorkerTiming || workerStatus.timing || null;
      statusEl.textContent = [
        `preflight        : ${workerStatus.status}`,
        `worker           : generation=${workerStatus.generation ?? 'pending'} reason=${workerStatus.reason || 'initial-load'} backend=${workerStatus.backend || 'pending'}`,
        `view state       : ${activeViewStateSource}`,
        `worker rebuild   : ${workerRebuildTimingStatusText(workerTiming)}`,
        `closure cache    : lookup=${peerClosureCacheLookup?.status || 'pending'} hits=${peerClosureCacheLookup?.hitCount ?? 0} misses=${peerClosureCacheLookup?.missCount ?? 0} stale=${peerClosureCacheLookup?.staleCount ?? 0} stored=${peerClosureCacheWrite?.entryCount ?? 0} consumed=${Boolean(peerClosureCacheConsumed)}`,
        `cold cache       : ${coldStartCacheStatusText()}`,
        `cache clear      : ${cacheClearStatusText()}`,
        `perf trace       : ${performanceTraceStatusText()}`,
        `cpu closure task : ${cpuClosureTask?.active ? `${cpuClosureTask.label} (${cpuClosureTask.location})` : 'idle'}`,
        '',
        'validation       : pending worker view-state'
      ].join('\n');
      return;
    }
    if (!driver) {
      statusEl.textContent = [
        'preflight        : blocked',
        'reason           : first-principles material properties are required',
        `error            : ${blockedError?.message || 'material closure missing'}`,
        `blockers         : ${(blockedError?.blockers || []).join(', ') || 'first-principles-material-closure-not-produced'}`,
        '',
        'validation       : no fixture/reduced material properties consumed'
      ].join('\n');
      return;
    }
    const pre = driver.preflight();
    overlay.__sphPhasePreflight = pre;
    const totals = sphTotals(driver.demo.state);
    const phase = phaseMassSummary(driver.demo);
    const gasPressure = currentGasPressureSummary(gasPressureSummary(driver.demo));
    const ledger = pre.energyBudget.wallLedger.map((w) => `  ${w.faceId} ${w.role} ${fmt(w.heatJ)}J`).join('\n');
    const materialPhases = formatMaterialPhaseMasses(phase.byMaterialPhase);
    const solidFractions = solidFractionStatusText(phase);
    const particleCounts = materialParticleCountsText(materialParticleCountsFromParticles(driver.demo.state.particles));
    const reactionLedger = driver.demo.state.reactionLedger || null;
    const residentSteps = scene.getMlsMpmResidentSteps?.() || overlay.__mlsMpmResidentSteps || null;
    const residentStep = scene.getMlsMpmResidentStep?.() || overlay.__mlsMpmResidentStep || null;
    const p2gProjection = scene.getMlsMpmP2gGridProjection?.() || overlay.__mlsMpmP2gGridProjection || null;
    const gridUpdate = scene.getMlsMpmGridUpdate?.() || overlay.__mlsMpmGridUpdate || null;
    const residentRenderState = scene.getSphResidentRenderState?.() || overlay.__sphResidentRenderState || null;
    const residentRequestedReadback = residentSteps?.requestedReadbackMode
      || residentStep?.requestedReadbackMode
      || overlay.__mlsMpmResidentRequestedReadbackMode
      || SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
    const residentActualReadback = residentSteps?.readbackMode || residentStep?.readbackMode || 'pending';
    const residentBackend = residentSteps?.backend || residentStep?.backend || 'pending';
    const renderStateReadbackAvailable = residentSteps?.renderStateReadbackAvailable
      ?? residentStep?.renderStateReadbackAvailable
      ?? null;
    const {
      normalHotLoopReadbackFree,
      productionHotLoopHostDependencyFree
    } = currentResidentReadbackTelemetryEvidence({
      residentSteps,
      residentStep
    });
    const gpuAuthoritativeState = residentSteps?.gpuAuthoritativeState
      ?? residentStep?.gpuAuthoritativeState
      ?? false;
    const residentSourceMode = residentSteps?.residentSourceMode
      || overlay.__mlsMpmResidentSourceMode
      || 'cpu-packed-state';
    const residentContinued = residentSteps?.continuedFromResidentState
      ?? overlay.__mlsMpmResidentContinuedFromResidentState
      ?? false;
    const residentContinuationAvailable = residentSteps?.continuationAvailable
      ?? overlay.__mlsMpmResidentContinuationAvailable
      ?? false;
    const compactDiagnostics = residentStep?.diagnostics || null;
    const compactStatus = compactDiagnostics?.compactGpuSummaryStatus || 'pending';
    const compactMode = compactDiagnostics?.compactGpuSummaryReadbackMode
      || compactDiagnostics?.readbackMode
      || 'pending';
    const compactReduction = compactDiagnostics?.compactSummaryReductionStrategy || 'pending';
    const thermalPhaseMassKg = compactDiagnostics?.phaseMassKg || {};
    const thermalMeanK = compactDiagnostics?.temperatureMassWeightedMeanK;
    const thermalMinK = compactDiagnostics?.minTemperatureK;
    const thermalMaxK = compactDiagnostics?.maxTemperatureK;
    const thermalProblemCount = compactDiagnostics?.thermalProblemCount;
    const residentThermalStatus = residentStep?.stageStatus?.thermal
      || residentStep?.thermalStep?.status
      || residentStep?.thermalStep?.result?.status
      || 'pending';
    const residentThermalBackend = residentStep?.stageBackends?.thermal
      || residentStep?.thermalStep?.backend
      || residentStep?.thermalStep?.result?.backend
      || 'pending';
    const thermalResponseGraphUpload = scene.getSphThermalResponseGraphUpload?.()
      || scene.scene?.userData?.sphThermalResponseGraphUpload
      || null;
    const reactionTable = scene.getSphReactionTable?.() || overlay.__sphReactionTable || null;
    const residentReactionStatus = residentStep?.stageStatus?.reaction
      || residentStep?.reactionStep?.status
      || residentStep?.reactionStep?.result?.status
      || (reactionTable?.reactionCount > 0 ? 'pending' : 'no-derived-reactions');
    const residentReactionBackend = residentStep?.stageBackends?.reaction
      || residentStep?.reactionStep?.backend
      || residentStep?.reactionStep?.result?.backend
      || (reactionTable?.reactionCount > 0 ? 'pending' : 'not-required');
    const reactionSummaryStatus = compactDiagnostics?.reactionSummaryStatus || 'pending';
    const reactionSummaryMode = compactDiagnostics?.reactionSummaryReadbackMode || 'pending';
    const reactionVisibleProductKg = compactDiagnostics?.reactionVisibleProductMassKg;
    const reactionVisibleGasKg = compactDiagnostics?.reactionVisibleGasProductMassKg;
    const reactionOutputGasKg = compactDiagnostics?.reactionOutputGasPhaseMassKg;
    const reactionChangedMaterials = compactDiagnostics?.reactionChangedMaterialCount;
    const reactionChangedMasses = compactDiagnostics?.reactionChangedMassCount;
    const reactionLedgerEvents = compactDiagnostics?.reactionCanonicalEventCount;
    const reactionLedgerUnplacedKg = compactDiagnostics?.reactionLedgerUnplacedProductMassKg;
    const reactionLedgerGasKg = compactDiagnostics?.reactionLedgerGasProductMassKg;
    const reactionLedgerUnplacedGasKg = compactDiagnostics?.reactionLedgerUnplacedGasProductMassKg;
    const reactionLedgerGasMoles = compactDiagnostics?.reactionSealedBoxGasProductMoles;
    const reactionHeatJ = compactDiagnostics?.reactionHeatJ;
    const reactionLedgerResidualKg = compactDiagnostics?.reactionLedgerMassResidualKg;
	    const reactionProductInventoryCount = compactDiagnostics?.reactionProductInventoryCount;
	    const reactionProductInventoryBytes = compactDiagnostics?.reactionProductInventoryReadbackByteLength;
	    const reactionProductEventRows = compactDiagnostics?.reactionProductEventRowCount;
	    const reactionProductEventActive = compactDiagnostics?.reactionProductEventActiveEventCount;
	    const reactionProductEventReadbackBytes = compactDiagnostics?.reactionProductEventReadbackByteLength;
	    const reactionProductEventBufferBytes = compactDiagnostics?.reactionProductEventBufferByteLength;
	    const reactionProductEventRetained = compactDiagnostics?.reactionProductEventBufferRetained;
	    const reactionResidentProductMassStatus = compactDiagnostics?.reactionResidentProductMassStatus || residentStep?.residentProductMassStatus || 'pending';
	    const reactionResidentProductMassRows = compactDiagnostics?.reactionResidentProductMassProductEventRowCount ?? residentStep?.residentProductMassProductEventRowCount ?? 0;
	    const reactionResidentProductMassUnplacedKg = compactDiagnostics?.reactionResidentProductMassUnplacedProductMassKg ?? residentStep?.residentProductMassUnplacedProductMassKg;
	    const reactionResidentProductMassEosStatus = compactDiagnostics?.reactionResidentProductMassEosCouplingStatus || residentStep?.residentProductMassEosCouplingStatus || 'pending';
	    const reactionAtomResidualCount = compactDiagnostics?.reactionAtomResidualCount;
    const reactionAtomResidualBytes = compactDiagnostics?.reactionAtomResidualReadbackByteLength;
    const reactionStrictGateStatus = compactDiagnostics?.reactionStrictGateStatus;
    const reactionGasSpeciesCount = compactDiagnostics?.reactionGasSpeciesLedgerCount;
    const reactionGasSpeciesBytes = compactDiagnostics?.reactionGasSpeciesReadbackByteLength;
    const residentThermalBufferMode = residentStep?.nextParticleBufferMode || 'pending';
    const renderSource = residentRenderState?.source || 'cpu-particles';
    const renderRowsStatus = residentRenderState?.status || 'pending';
    const renderRowsBackend = residentRenderState?.backend || 'pending';
    const renderRowsCount = residentRenderState?.particleCount ?? 0;
    const renderFieldCells = residentRenderState?.renderFieldTotalCells ?? 0;
    const renderFieldReadback = residentRenderState?.renderFieldReadback ?? false;
    const residentSurfaceDraw = scene.getSphResidentSurfaceDraw?.() || overlay.__sphResidentSurfaceDraw || null;
    const residentSurfaceOverlayPolicy = scene.getSphResidentSurfaceDrawOverlayPolicy?.()
      || overlay.__sphResidentSurfaceDrawOverlayPolicy
      || null;
    const schroederRenderSource = scene.getSchroederRenderSource?.()
      || scene.scene?.userData?.schroederRenderSource
      || null;
    const schroederDrawSource = scene.getSchroederRenderProxyDrawSource?.()
      || scene.scene?.userData?.schroederRenderProxyDrawSource
      || null;
    const schroederBackendSelection = scene.getSchroederRenderProxyBackendSelection?.()
      || scene.scene?.userData?.schroederRenderProxyBackendSelection
      || null;
    const schroederAdoptedStorage = schroederAdoptedParticleStorageTelemetry(residentSteps);
    const renderPressureSource = residentRenderState?.gasPressureSummarySource
      || overlay.__sphResidentGasPressureSummary?.source
      || gasPressure?.source
      || 'pending';
    const renderPressureOpticalState = residentRenderState?.residentPressureOpticalStateApplied ?? false;
    const renderCadence = residentRenderState?.renderReadbackCadence
      || overlay.__sphResidentRenderReadbackCadence
      || null;
    const residentMaterialInterfaceState = scene.getSphResidentMaterialInterfaceState?.()
      || overlay.__sphResidentMaterialInterfaceState
      || residentRenderState?.materialInterfaceField
      || null;
    const residentRenderError = overlay.__sphResidentRenderStateError || null;
    const renderAuthoritative = Boolean(residentRenderState?.gpuAuthoritativeState);
    const residentPerfSummary = overlay.__sphResidentPerf || residentPerf;
    const residentAutoSchedule = overlay.__mlsMpmResidentAutoSchedule || null;
    const residentExecutionPolicyStatus = residentExecutionPolicyStatusText(
      residentSteps?.residentExecutionPolicy
        || overlay.__mlsMpmResidentExecutionPolicy
        || residentAutoSchedule?.residentExecutionPolicy
        || null
    );
    const residentStageTiming = residentStep?.stageTiming
      || residentSteps?.finalStep?.stageTiming
      || residentPerfSummary?.lastResidentStageTiming
      || null;
    const cpuDriverStepTiming = driver.demo.lastStepTiming || null;
    const workerTiming = overlay.__sphPhaseWorkerTiming || overlay.__sphPhaseRebuildWorker?.timing || null;
    const standaloneMechanics = overlay.__mlsMpmMechanicsPrediction || null;
    const gridDims = gridUpdate?.gridDims || p2gProjection?.gridDims || residentStep?.gridUpdate?.gridDims || null;
    const gridNodeCount = gridUpdate?.gridNodeCount || p2gProjection?.gridNodeCount || residentStep?.gridNodeCount || 0;
    const gridSpacingM = gridUpdate?.gridSpacingM || p2gProjection?.gridSpacingM || driver.demo.gpuMechanics?.gridSpacingM || null;
    const residentMotion = residentMotionDiagnostic({ residentStep, residentSteps, gridSpacingM });
    overlay.__sphResidentMotionDiagnostic = residentMotion;
    statusEl.textContent = [
      `preflight        : ${pre.status} (feasible=${pre.feasibility.feasible})`,
      `final phase      : ${phaseStatusText(pre, driver.demo.dropMaterial, driver.demo.baseMaterial)}`,
      `heat to walls    : ${fmt(pre.energyBudget.heatExportedToWallsJ)} J`,
      `masses (kg)      : ${massStatusText(pre, driver.demo.dropMaterial, driver.demo.baseMaterial)}`,
      `particles        : ${particleCounts}`,
      `reaction         : ${reactionStatusText(driver.demo.reactionNote, reactionLedger)}`,
      `material phases  : ${materialPhases || '—'}`,
      `molecules/macro  : ${moleculesPerMacroStatusText(pre, driver.demo.dropMaterial, driver.demo.baseMaterial)}`,
      `gas pressure     : ${gasPressureStatusText(gasPressure)}`,
      `solid fractions  : ${solidFractions || '—'}`,
      `total energy     : ${fmt(totals.totalEnergyJ)} J`,
      `momentum |p|     : ${fmt(totals.momentumMagnitudeKgMPerS)} kg·m/s`,
      `law groups       : ${lawGroupStatusText()}`,
      `resident auto    : ${residentAutoSchedule?.status || (initialResidentAutoEnabled ? 'enabled' : 'disabled')}`,
      `resident policy  : ${residentExecutionPolicyStatus}`,
      `schroeder sim   : ${schroederSimulationStatusText({ residentSteps, residentStep, residentRenderState, residentSurfaceDraw, schroederRenderSource, schroederDrawSource, schroederBackendSelection })}`,
      `ss storage      : adoption=${schroederAdoptedStorage.adoptionStatus || 'pending'} pub=${schroederAdoptedStorage.publicationStatus || 'pending'} resolver=${schroederAdoptedStorage.localResolverStatus || 'pending'} ready=${Boolean(schroederAdoptedStorage.localResolverReady)} stage=${schroederAdoptedStorage.continuationScheduleStatus || 'pending'} raw-transfer=${Boolean(schroederAdoptedStorage.rawGpuBufferPeerComputeTransfer)}`,
      `resident backend : ${residentBackend}`,
      `mls grid         : dims=${gridDims ? gridDims.join('x') : 'pending'} nodes=${gridNodeCount || 'pending'} dx=${Number.isFinite(gridSpacingM) ? fmt(gridSpacingM, 3) : 'pending'}m`,
      `resident readback: requested=${residentRequestedReadback} actual=${residentActualReadback}`,
      `resident source  : ${residentSourceMode} continued=${Boolean(residentContinued)} next=${Boolean(residentContinuationAvailable)}`,
      `resident motion  : status=${residentMotion.status} max-dx=${Number.isFinite(residentMotion.maxDisplacementM) ? fmt(residentMotion.maxDisplacementM, 6) : 'pending'}m max-v=${Number.isFinite(residentMotion.maxSpeedMPerS) ? fmt(residentMotion.maxSpeedMPerS, 6) : 'pending'}m/s threshold=${fmt(residentMotion.visibleThresholdM, 6)}m batch-est=${Number.isFinite(residentMotion.estimatedBatchDisplacementUpperBoundM) ? fmt(residentMotion.estimatedBatchDisplacementUpperBoundM, 6) : 'pending'}m accumulated=${fmt(renderCadence?.accumulatedSubvisibleMotionM ?? residentPerfSummary?.accumulatedSubvisibleMotionM ?? 0, 6)}m bursts=${renderCadence?.subvisibleMotionBurstCount ?? residentPerfSummary?.subvisibleMotionBurstCount ?? 0} pressure-impulse=${Number.isFinite(residentMotion.pressureImpulseNSeconds) ? fmt(residentMotion.pressureImpulseNSeconds, 6) : 'pending'}N*s`,
      `compact summary  : status=${compactStatus} mode=${compactMode} reduction=${compactReduction}`,
      `thermal summary  : mean=${Number.isFinite(thermalMeanK) ? fmt(thermalMeanK) : 'pending'}K min=${Number.isFinite(thermalMinK) ? fmt(thermalMinK) : 'pending'}K max=${Number.isFinite(thermalMaxK) ? fmt(thermalMaxK) : 'pending'}K solid=${fmt(thermalPhaseMassKg.solid ?? 0)}kg liquid=${fmt(thermalPhaseMassKg.liquid ?? 0)}kg gas=${fmt(thermalPhaseMassKg.gas ?? 0)}kg plasma=${fmt(thermalPhaseMassKg.plasma ?? 0)}kg problem=${thermalProblemCount ?? 'pending'}`,
      `thermal graph gpu: status=${thermalResponseGraphUpload?.status || 'pending'} responses=${thermalResponseGraphUpload?.responseCount ?? 0} graphs=${thermalResponseGraphUpload?.graphCount ?? 0} bytes=${thermalResponseGraphUpload?.responseBufferByteLength ?? 0}`,
      `resident thermal : status=${residentThermalStatus} backend=${residentThermalBackend} next=${residentThermalBufferMode}`,
      `resident reaction: status=${residentReactionStatus} backend=${residentReactionBackend} reactions=${reactionTable?.reactionCount ?? 0}`,
      `reaction summary: status=${reactionSummaryStatus} mode=${reactionSummaryMode} product=${Number.isFinite(reactionVisibleProductKg) ? fmt(reactionVisibleProductKg) : 'pending'}kg gas-product=${Number.isFinite(reactionVisibleGasKg) ? fmt(reactionVisibleGasKg) : 'pending'}kg output-gas=${Number.isFinite(reactionOutputGasKg) ? fmt(reactionOutputGasKg) : 'pending'}kg changed-material=${reactionChangedMaterials ?? 'pending'} changed-mass=${reactionChangedMasses ?? 'pending'}`,
	      `reaction ledger : events=${reactionLedgerEvents ?? 'pending'} gate=${reactionStrictGateStatus || 'pending'} inventory=${reactionProductInventoryCount ?? 'pending'} inventory-bytes=${reactionProductInventoryBytes ?? 0} product-event-rows=${reactionProductEventRows ?? 'pending'} product-event-active=${reactionProductEventActive ?? 'pending'} product-event-buffer=${reactionProductEventBufferBytes ?? 0} product-event-readback=${reactionProductEventReadbackBytes ?? 0} product-event-retained=${Boolean(reactionProductEventRetained)} atom-residuals=${reactionAtomResidualCount ?? 'pending'} atom-bytes=${reactionAtomResidualBytes ?? 0} species=${reactionGasSpeciesCount ?? 'pending'} species-bytes=${reactionGasSpeciesBytes ?? 0} unplaced=${Number.isFinite(reactionLedgerUnplacedKg) ? fmt(reactionLedgerUnplacedKg) : 'pending'}kg gas=${Number.isFinite(reactionLedgerGasKg) ? fmt(reactionLedgerGasKg) : 'pending'}kg unplaced-gas=${Number.isFinite(reactionLedgerUnplacedGasKg) ? fmt(reactionLedgerUnplacedGasKg) : 'pending'}kg gas-mol=${Number.isFinite(reactionLedgerGasMoles) ? fmt(reactionLedgerGasMoles) : 'pending'} heat=${Number.isFinite(reactionHeatJ) ? fmt(reactionHeatJ) : 'pending'}J residual=${Number.isFinite(reactionLedgerResidualKg) ? fmt(reactionLedgerResidualKg) : 'pending'}kg`,
      `resident product : status=${reactionResidentProductMassStatus} rows=${reactionResidentProductMassRows} unplaced=${Number.isFinite(reactionResidentProductMassUnplacedKg) ? fmt(reactionResidentProductMassUnplacedKg) : 'pending'}kg eos=${reactionResidentProductMassEosStatus}`,
      `render readback  : available=${renderStateReadbackAvailable == null ? 'pending' : String(renderStateReadbackAvailable)} hot-loop-no-full=${normalHotLoopReadbackFree == null ? 'pending' : String(normalHotLoopReadbackFree)} production-host-free=${productionHotLoopHostDependencyFree == null ? 'pending' : String(productionHotLoopHostDependencyFree)}`,
      `material iface  : owner=${residentMaterialInterfaceState?.authority || 'pending'} source=${residentMaterialInterfaceState?.source || 'pending'} status=${residentMaterialInterfaceState?.status || 'pending'} ready=${residentMaterialInterfaceState?.readySurfaceCount ?? 0}/${residentMaterialInterfaceState?.surfaceCount ?? 0} source-field=${residentMaterialInterfaceState?.interfaceSourceFieldSchema || residentMaterialInterfaceState?.sourceFieldSchema || 'pending'} candidate-readback=${Boolean(residentMaterialInterfaceState?.candidateReadback)}`,
      `render source    : ${renderSource} status=${renderRowsStatus} backend=${renderRowsBackend} rows=${renderRowsCount} field-cells=${renderFieldCells} field-readback=${Boolean(renderFieldReadback)}`,
      `render mode      : ${renderModeStatusText(residentSurfaceDraw, residentRenderState)}`,
      `render error     : ${residentRenderError || 'none'}`,
      `surface draw     : status=${residentSurfaceDraw?.status || residentRenderState?.surfaceDrawStatus || 'pending'} policy=${residentSurfaceDraw?.overlayPolicyStatus || residentRenderState?.surfaceDrawOverlayPolicyStatus || residentSurfaceOverlayPolicy?.status || 'pending'} mode=${residentSurfaceDraw?.overlayPolicyMode || residentRenderState?.surfaceDrawOverlayPolicyMode || residentSurfaceOverlayPolicy?.mode || 'pending'} active=${residentSurfaceDraw?.activeSurfaceCount ?? residentRenderState?.surfaceDrawActiveSurfaceCount ?? 0} vertices=${residentSurfaceDraw?.vertexCount ?? residentRenderState?.surfaceDrawVertexCount ?? 0} draw-retained=${Boolean(residentSurfaceDraw?.drawRowsBufferRetained ?? residentRenderState?.surfaceDrawRowsBufferRetained)} indirect-retained=${Boolean(residentSurfaceDraw?.drawIndirectRowsBufferRetained ?? residentRenderState?.surfaceDrawIndirectRowsBufferRetained)} compact-retained=${Boolean(residentSurfaceDraw?.compactedVertexRowsBufferRetained ?? residentRenderState?.surfaceDrawCompactedVertexRowsBufferRetained)} readback=${Boolean(residentSurfaceDraw?.surfaceDrawReadback ?? residentRenderState?.surfaceDrawReadback)} bridge=${residentSurfaceDraw?.visibleRendererBridge || residentRenderState?.surfaceDrawVisibleRendererBridge || 'pending'} depth=${residentSurfaceDraw?.renderBridgeDepthPolicy || residentRenderState?.surfaceDrawRenderBridgeDepthPolicy || 'pending'} depth-ready=${Boolean(residentSurfaceDraw?.renderBridgeDepthAttachmentReady ?? residentRenderState?.surfaceDrawRenderBridgeDepthAttachmentReady)} transparent=${residentSurfaceDraw?.renderBridgeTransparencyCompositeMode || residentRenderState?.surfaceDrawRenderBridgeTransparencyCompositeMode || 'pending'} optics=${residentSurfaceDraw?.renderBridgeOpticalRenderSource || residentRenderState?.surfaceDrawRenderBridgeOpticalRenderSource || 'pending'} records=${residentSurfaceDraw?.renderBridgeOpticalRecordCount ?? residentRenderState?.surfaceDrawRenderBridgeOpticalRecordCount ?? 0} spectra=${residentSurfaceDraw?.renderBridgeOpticalSpectralSampleCount ?? residentRenderState?.surfaceDrawRenderBridgeOpticalSpectralSampleCount ?? 0} swap=${residentSurfaceDraw?.renderBridgeTemporalSwapPolicy || residentRenderState?.surfaceDrawRenderBridgeTemporalSwapPolicy || 'pending'} retained=${Boolean(residentSurfaceDraw?.renderBridgeRetainedPreviousOverlay ?? residentRenderState?.surfaceDrawRenderBridgeRetainedPreviousOverlay)}`,
      `render pressure  : source=${renderPressureSource} optical-state=${Boolean(renderPressureOpticalState)}`,
      `steam optics     : ${vaporOpticalModeStatusText()}`,
      `render cadence   : every=${renderCadence?.cadence ?? RESIDENT_RENDER_READBACK_CADENCE} effective=${renderCadence?.effectiveCadence ?? residentPerfSummary?.effectiveRenderReadbackCadence ?? RESIDENT_RENDER_READBACK_CADENCE} forced=${Boolean(renderCadence?.forced ?? residentPerfSummary?.playbackVisualRefreshForced)} reason=${renderCadence?.reason || 'pending'} sequence=${renderCadence?.sequence ?? 0} skipped=${renderCadence?.skippedCount ?? 0} last-skipped=${Boolean(renderCadence?.skipped)}`,
      `resident profile : submissions=${residentPerfSummary?.residentSubmissions ?? 0} stale=${residentPerfSummary?.staleResidentSubmissions ?? 0} substeps=${residentPerfSummary?.residentStepsPerSchedule ?? currentResidentStepsPerSchedule()} target=${currentResidentTargetSubsteps()} step-ms=${fmt(residentPerfSummary?.lastResidentMs, 1)} render-ms=${fmt(residentPerfSummary?.lastRenderReadbackMs, 1)} ${residentCompletionRateStatusText()}`,
      `resident stages  : ${residentStageTimingStatusText(residentStageTiming)}`,
      `cpu step stages  : ${cpuDriverStepTimingStatusText(cpuDriverStepTiming)}`,
      `scene sync       : ${sceneSyncTimingStatusText(overlay.__sphSetParticlesTiming)}`,
      `worker rebuild   : ${workerRebuildTimingStatusText(workerTiming)}`,
      `cadence          : ${sphDashboardCadenceText(frameCounters)}`,
      `closure cache    : lookup=${peerClosureCacheLookup?.status || 'pending'} hits=${peerClosureCacheLookup?.hitCount ?? 0} misses=${peerClosureCacheLookup?.missCount ?? 0} stale=${peerClosureCacheLookup?.staleCount ?? 0} stored=${peerClosureCacheWrite?.entryCount ?? 0} consumed=${Boolean(peerClosureCacheConsumed)}`,
      `cold cache       : ${coldStartCacheStatusText()}`,
      `cache clear      : ${cacheClearStatusText()}`,
      `perf trace       : ${performanceTraceStatusText()}`,
      `cpu closure task : ${cpuClosureTask?.active ? `${cpuClosureTask.label} (${cpuClosureTask.location})` : 'idle'}`,
      `mechanics mode   : ${driver?.demo?.gpuMechanics?.integrator || activeViewState?.gpuMechanics?.integrator || mechanicsModeFromControls()}`,
      `standalone mech  : ${standaloneMechanics?.status || 'pending'} backend=${standaloneMechanics?.backend || 'pending'}`,
      `render authoritative: ${renderAuthoritative}`,
      `gpu authoritative: ${Boolean(gpuAuthoritativeState)}`,
      `per-wall ledger  :\n${ledger}`,
      ``,
      `validation       : scientific=false sph=false phase=false (evidence-only)`
    ].join('\n');
  }

  let playing = false;
  // One explicit state drives both scheduling and display interpolation.
  // Pausing the latter never cancels a legitimate source admission or Step.
  function setPlaying(nextPlaying) {
    if (typeof nextPlaying !== 'boolean') return false;
    playing = nextPlaying;
    scene?.setPresentationPlaying?.(playing);
    return true;
  }
  // Editing a control stages the change instead of rebuilding under the user.
  // A rebuild mid-run discards the state they were watching and, for controls
  // that move geometry, does it while the solver is mid-step. Changes apply on
  // Play or Reset.
  let pendingControlEdit = false;
  let pendingPostRebuildIntent = null;
  function stageControlEdit() {
    pendingControlEdit = true;
    if (playing) {
      setPlaying(false);
      const playButton = overlay.querySelector('#sph-play');
      if (playButton) playButton.textContent = 'Play';
    }
    syncUrlFromControls();
    renderStatus();
    updateWarningBanner();
  }
  function applyPendingControlEditIfAny(intent = 'preflight') {
    if (!pendingControlEdit) return false;
    pendingPostRebuildIntent = intent;
    scheduleDemoRebuild();
    return true;
  }
  function consumePendingPostRebuildIntent() {
    const intent = pendingPostRebuildIntent;
    pendingPostRebuildIntent = null;
    return intent;
  }
  let playbackLoopScheduled = false;
  stopPlaybackForInvalidInitialBodyDraft = () => {
    setPlaying(false);
    const playButton = overlay.querySelector('#sph-play');
    if (playButton) playButton.textContent = 'Play';
  };

  function requestPlaybackTick() {
    if (playbackLoopScheduled) return;
    playbackLoopScheduled = true;
    requestAnimationFrame(tick);
  }

  function startWorkerResidentPlayback({ force = false } = {}) {
    if (!simulationRuntimeAdmission.ready) return false;
    if (driver || !activeViewState) return false;
    if (activeViewState.gpuMechanics?.integrator && activeViewState.gpuMechanics.integrator !== 'mlsmpm') {
      driver = createDriverFromControls({ preferActiveViewStateCache: true });
      if (!driver) return false;
      syncParticles();
      setPlaying(true);
      overlay.querySelector('#sph-play').textContent = 'Pause';
      requestPlaybackTick();
      renderStatus();
      updateWarningBanner();
      return true;
    }
    if (playing && !force) return true;
    setPlaying(true);
    overlay.querySelector('#sph-play').textContent = 'Pause';
    scheduleMlsMpmResidentSteps({
      continueFromResidentState: residentAnyContinuationReady(),
      force
    });
    requestPlaybackTick();
    renderStatus();
    updateWarningBanner();
    return true;
  }

  // URL/preset autoplay is a durable startup intent, not a one-shot attempt.
  // The packed scene and the required resident authority host are prepared by
  // independent async paths; either may win the race. Every readiness edge
  // calls this coordinator, and playback starts only once both sides exist.
  // This prevents a normal preset from submitting one bootstrap schedule with
  // `playing === false` and then remaining forever on its t=0 body preview.
  function isAuthoritativeDynamicReactionLaneActive() {
    if (
      !lawInputs.reactions?.checked
      || String(reactionActivationPolicySelect.value || '').trim().toLowerCase() !== 'authoritative'
    ) {
      return false;
    }
    const reactionCount = Number(
      scene.getSphReactionTable?.()?.reactionCount
      ?? activeViewState?.reactionDiscovery?.reactions?.length
      ?? 0
    );
    return Number.isFinite(reactionCount) && reactionCount > 0;
  }

  let studioPausedBootstrapGeneration = -1;
  function startConfiguredResidentAutoplay({ force = false } = {}) {
    if (
      studioManaged
      && !residentAutoStartEnabled
      && !playing
      && simulationRuntimeAdmission.ready
      && overlay.__sphInitialBodiesDraftInvalid !== true
      && residentStartupPresentationGate?.active !== true
      && !resetRebuildPending
      && Boolean(activeViewState)
      && studioPausedBootstrapGeneration !== particleSyncGeneration
    ) {
      // Authoritative dynamic-reaction lanes seal motionEnvelope.maxFutureSubsteps
      // against predecessorTargetScheduleAuthority across consecutive schedules,
      // so paused bootstrap must match the lane's authoritative cadence rather
      // than hardcoding stepCount: 1. Only latch the generation once admission succeeds.
      const pausedBootstrapStepCount = isAuthoritativeDynamicReactionLaneActive()
        ? currentResidentStepsPerSchedule()
        : 1;
      const bootstrapPromise = scheduleMlsMpmResidentSteps({
        stepCount: pausedBootstrapStepCount,
        continueFromResidentState: false,
        manualIntent: true
      });
      if (bootstrapPromise) {
        studioPausedBootstrapGeneration = particleSyncGeneration;
      }
      return false;
    }
    const startup = resolveSphConfiguredAutoplayStartup({
      configured: residentAutoStartEnabled,
      runtimeReady: simulationRuntimeAdmission.ready,
      initialBodiesValid: overlay.__sphInitialBodiesDraftInvalid !== true,
      startupPresentationReady: residentStartupPresentationGate?.active !== true,
      resetPending: Boolean(resetRebuildPending),
      driverReady: Boolean(driver),
      workerViewReady: Boolean(activeViewState)
    });
    overlay.__sphConfiguredAutoplayStartup = {
      schema: 'peercompute.ulg.sph-configured-autoplay-startup.v0',
      ...startup,
      updatedAtMs: performance.now()
    };
    if (!startup.start) {
      return false;
    }
    if (startup.mode === 'driver') {
      setPlaying(true);
      overlay.querySelector('#sph-play').textContent = 'Pause';
      requestPlaybackTick();
      renderStatus();
      updateWarningBanner();
      return true;
    }
    return startWorkerResidentPlayback({ force });
  }

  function beginNativeSurfaceLatePresentationSuccessRecovery() {
    const context = residentNativeSurfaceCameraPresentationRecoveryContext;
    const gateSnapshot = residentPostStepPresentationGate || null;
    const scheduler = scene?.scene?.userData
      ?.sphNativeSurfaceCandidateValidationScheduler || null;
    const sourceStillCurrent = () => Boolean(
      context?.isCurrent?.() === true
      && residentExecutionIsCurrentForNativePresentationRecovery(context?.execution)
    );
    const resolveSuccess = (gate = residentPostStepPresentationGate || null) =>
      resolveSphNativeSurfaceLatePresentationSuccessEligibility({
        context,
        gate,
        scheduler: scene?.scene?.userData
          ?.sphNativeSurfaceCandidateValidationScheduler || null,
        sourceStillCurrent: sourceStillCurrent()
      });
    const success = resolveSuccess(gateSnapshot);
    if (!gateSnapshot || success.eligible !== true) return false;

    const recoveryKey = [
      context?.generation ?? null,
      context?.scheduleToken ?? null,
      success.requestToken,
      success.candidateGeneration,
      success.lifecycleGeneration
    ].join(':');
    const priorRecovery = residentNativeSurfaceLatePresentationRecovery;
    if (priorRecovery?.recoveryKey === recoveryKey) {
      // A pending exact receipt is already being awaited, or this exact
      // receipt already failed presentation admission. Do not create a polling
      // retry loop around the same successful scheduler terminal.
      return priorRecovery.active === true;
    }

    const candidateHandoff = currentNativeSurfaceCandidateCompletionHandoff(
      context?.execution,
      { allowSurfaceDrawRequestFallback: false }
    );
    const candidateMatchesTerminal = Boolean(
      candidateHandoff.selection?.selectedSchedulerLatest === true
      && candidateHandoff.request?.token === success.requestToken
      && candidateHandoff.request?.candidateGeneration
        === success.candidateGeneration
      && candidateHandoff.request?.lifecycleGeneration
        === success.lifecycleGeneration
      && candidateHandoff.expectedResidentExecutionGeneration
        === context?.sourceResidentExecutionGeneration
      && candidateHandoff.expectedResidentStepsSignature
        === context?.sourceResidentStepsSignature
      && candidateHandoff.expectedResidentStepSignature
        === context?.sourceResidentStepSignature
      && candidateHandoff.handoff?.completion
      && typeof candidateHandoff.handoff.completion.then === 'function'
    );
    if (!candidateMatchesTerminal) return false;

    // CAS the held lineage from N/N to the exact scheduler-current terminal
    // receipt (which can be a later N+1/N+1 within this same lifecycle).
    // From here on every asynchronous write is tied to this exact object.
    if (residentPostStepPresentationGate !== gateSnapshot) return false;
    const targetGate = Object.freeze({
      ...gateSnapshot,
      status: 'native-surface-post-step-presentation-unadmitted',
      active: true,
      requestToken: success.requestToken,
      candidateGeneration: success.candidateGeneration,
      lifecycleGeneration: success.lifecycleGeneration,
      latePresentationSuccessRecoveryKey: recoveryKey,
      latePresentationSuccessSupersedesGate: success.supersedesGate === true,
      latePresentationSuccessHeldRequestToken: success.gateRequestToken,
      latePresentationSuccessHeldCandidateGeneration:
        success.gateCandidateGeneration,
      latePresentationSuccessHeldLifecycleGeneration:
        success.gateLifecycleGeneration,
      reason:
        'resident playback remains held while a scheduler-current native candidate that settled after the bounded handoff wait is runtime-admitted',
      updatedAtMs: performance.now()
    });
    residentPostStepPresentationGate = targetGate;
    overlay.__sphResidentPostStepPresentationGate = targetGate;
    const recoveryEpoch = residentNativeSurfaceLatePresentationRecoveryEpoch + 1;
    residentNativeSurfaceLatePresentationRecoveryEpoch = recoveryEpoch;
    const recoveryOwnsTargetGate = () => Boolean(
      residentNativeSurfaceLatePresentationRecoveryEpoch === recoveryEpoch
      && residentPostStepPresentationGate === targetGate
      && sourceStillCurrent()
    );
    const exactTerminalIsStillCurrent = () => {
      if (!recoveryOwnsTargetGate()) return null;
      const current = resolveSuccess(targetGate);
      return current.eligible === true
        && current.requestToken === success.requestToken
        && current.candidateGeneration === success.candidateGeneration
        && current.lifecycleGeneration === success.lifecycleGeneration
        ? current
        : null;
    };
    const publishRecovery = (status, {
      active = false,
      ...extra
    } = {}) => {
      if (!recoveryOwnsTargetGate()) return null;
      const next = Object.freeze({
        schema: 'peercompute.ulg.sph-native-surface-late-presentation-recovery.v0',
        status,
        active,
        recoveryKey,
        recoveryEpoch,
        generation: context?.generation ?? null,
        scheduleToken: context?.scheduleToken ?? null,
        heldRequestToken: success.gateRequestToken,
        heldCandidateGeneration: success.gateCandidateGeneration,
        heldLifecycleGeneration: success.gateLifecycleGeneration,
        requestToken: success.requestToken,
        candidateGeneration: success.candidateGeneration,
        lifecycleGeneration: success.lifecycleGeneration,
        supersedesHeldGate: success.supersedesGate === true,
        sourceExecutionGeneration:
          context?.sourceResidentExecutionGeneration ?? null,
        sourceExecutionVerified: sourceStillCurrent(),
        ...extra,
        updatedAtMs: performance.now()
      });
      residentNativeSurfaceLatePresentationRecovery = next;
      overlay.__sphNativeSurfaceLatePresentationRecovery = next;
      return next;
    };
    publishRecovery('native-surface-late-presentation-recovery-handoff-pending', {
      active: true
    });
    void (async () => {
      const handoffWait = await waitForNativeSurfaceCandidateCompletionHandoff(
        candidateHandoff.handoff,
        // The public terminal proves the scheduler completion has already
        // settled; await the exact private derived receipt without inventing
        // a timer race between those two promise reactions. Object-identity
        // CAS checks below make a reset or newer terminal harmless.
        { timeoutMs: null }
      );
      if (!exactTerminalIsStillCurrent()) {
        publishRecovery('native-surface-late-presentation-recovery-terminal-no-longer-current');
        return;
      }
      const handoffAdmission =
        resolveSphNativeSurfaceCandidateCompletionHandoff({
          handoff: handoffWait,
          expectedRequestToken: success.requestToken,
          expectedLifecycleGeneration: success.lifecycleGeneration,
          expectedCandidateGeneration: success.candidateGeneration,
          expectedResidentExecutionGeneration:
            context?.sourceResidentExecutionGeneration ?? null,
          expectedResidentStepsSignature:
            context?.sourceResidentStepsSignature ?? null,
          expectedResidentStepSignature:
            context?.sourceResidentStepSignature ?? null
        });
      if (handoffAdmission.admitted !== true || !exactTerminalIsStillCurrent()) {
        publishRecovery('native-surface-late-presentation-recovery-handoff-not-admitted', {
          handoffStatus: handoffAdmission.status,
          handoffAdmitted: handoffAdmission.admitted === true
        });
        return;
      }
      const currentRenderState = scene.getSphResidentRenderState?.()
        || overlay.__sphResidentRenderState
        || null;
      const currentSurfaceDraw = scene.getSphResidentSurfaceDraw?.()
        || overlay.__sphResidentSurfaceDraw
        || null;
      const presentationAdmitted = residentPresentationIsAdmitted(
        currentRenderState,
        currentSurfaceDraw,
        { requireCurrentSource: true }
      );
      const proof = overlay.__sphResidentPresentationProof || null;
      if (!presentationAdmitted || !exactTerminalIsStillCurrent()) {
        publishRecovery('native-surface-late-presentation-recovery-not-admitted', {
          handoffStatus: handoffAdmission.status,
          handoffAdmitted: handoffAdmission.admitted === true,
          proofStatus: proof?.status ?? null,
          proofSourceCurrent: proof?.sourceCurrent === true
        });
        return;
      }
      // The object identity check is the final compare-and-swap. A reset,
      // newer gate, or competing recovery cannot be overwritten by this
      // late promise after its exact presentation admission returns.
      if (!recoveryOwnsTargetGate()) return;
      const admittedGate = Object.freeze({
        ...targetGate,
        status: 'native-surface-post-step-presentation-admitted',
        active: false,
        proofStatus: proof?.status ?? null,
        sourceCurrent: proof?.sourceCurrent === true,
        postStepPresentationAdmitted: true,
        postStepPresentationProved: proof?.foregroundProved === true,
        reason:
          'the scheduler-current exact native source was runtime-admitted after its bounded handoff wait elapsed',
        updatedAtMs: performance.now()
      });
      residentPostStepPresentationGate = admittedGate;
      overlay.__sphResidentPostStepPresentationGate = admittedGate;
      if (residentNativeSurfaceLatePresentationRecoveryEpoch !== recoveryEpoch
        || residentPostStepPresentationGate !== admittedGate) {
        return;
      }
      const admittedRecovery = Object.freeze({
        schema: 'peercompute.ulg.sph-native-surface-late-presentation-recovery.v0',
        status: 'native-surface-late-presentation-recovery-admitted',
        active: false,
        recoveryKey,
        recoveryEpoch,
        generation: context?.generation ?? null,
        scheduleToken: context?.scheduleToken ?? null,
        heldRequestToken: success.gateRequestToken,
        heldCandidateGeneration: success.gateCandidateGeneration,
        heldLifecycleGeneration: success.gateLifecycleGeneration,
        requestToken: success.requestToken,
        candidateGeneration: success.candidateGeneration,
        lifecycleGeneration: success.lifecycleGeneration,
        supersedesHeldGate: success.supersedesGate === true,
        sourceExecutionGeneration:
          context?.sourceResidentExecutionGeneration ?? null,
        sourceExecutionVerified: true,
        handoffStatus: handoffAdmission.status,
        handoffAdmitted: true,
        proofStatus: proof?.status ?? null,
        proofSourceCurrent: proof?.sourceCurrent === true,
        proofForegroundProved: proof?.foregroundProved === true,
        updatedAtMs: performance.now()
      });
      residentNativeSurfaceLatePresentationRecovery = admittedRecovery;
      overlay.__sphNativeSurfaceLatePresentationRecovery = admittedRecovery;
      overlay.__sphResidentRenderState = currentRenderState;
      overlay.__sphResidentSurfaceDraw = currentSurfaceDraw;
      completePendingBodyEnvelopePreview({
        generation: context?.generation,
        reason: 'resident-post-step-late-presentation-recovery-ready'
      });
      requestPlaybackTick();
    })().catch((error) => {
      publishRecovery('native-surface-late-presentation-recovery-error', {
        error: error instanceof Error ? error.message : String(error)
      });
    });
    return true;
  }

  function beginNativeSurfaceCameraPresentationRecoveryFromSchedulerFailure() {
    const context = residentNativeSurfaceCameraPresentationRecoveryContext;
    const failure = resolveNativeSurfaceCameraPresentationRecoveryFailure(context);
    const gate = residentPostStepPresentationGate || null;
    // The in-schedule handoff loop owns proof-pending and retry-pending
    // states. This late path exists only for the N -> N + 1 terminal race
    // after the original post-step attempt has already finalized unadmitted.
    if (
      gate?.status !== 'native-surface-post-step-presentation-unadmitted'
      || failure.eligible !== true
    ) {
      return false;
    }
    const failureKey = [
      failure.terminalRequestToken,
      failure.terminalLifecycleGeneration,
      failure.terminalCandidateGeneration
    ].join(':');
    const previousRecovery = residentNativeSurfaceCameraPresentationRecovery;
    const previousMatchesContext = Boolean(
      previousRecovery
      && Number(previousRecovery.generation) === Number(context?.generation)
      && Number(previousRecovery.scheduleToken) === Number(context?.scheduleToken)
    );
    if (previousRecovery?.active === true) return true;
    // Never issue a second render refresh for the exact same settled failure.
    // A later terminal receipt can be considered, but only within the bounded
    // per-gate retry budget below.
    if (
      previousMatchesContext
      && previousRecovery?.failureKey === failureKey
    ) {
      return false;
    }
    const priorAttempt = previousMatchesContext
      && Number.isSafeInteger(Number(previousRecovery?.retryAttempt))
      ? Math.max(0, Number(previousRecovery.retryAttempt))
      : 0;
    const retryAttempt = priorAttempt + 1;
    if (retryAttempt > NATIVE_SURFACE_CAMERA_PRESENTATION_RECOVERY_MAX_ATTEMPTS) {
      residentNativeSurfaceCameraPresentationRecovery = Object.freeze({
        ...(previousMatchesContext ? previousRecovery : {}),
        schema: 'peercompute.ulg.sph-native-surface-camera-presentation-recovery.v0',
        status: 'native-surface-camera-presentation-recovery-retry-limit-reached',
        active: false,
        generation: context?.generation ?? null,
        scheduleToken: context?.scheduleToken ?? null,
        failureKey,
        retryAttempt: priorAttempt,
        sourceExecutionVerified: failure.sourceStillCurrent === true,
        updatedAtMs: performance.now()
      });
      overlay.__sphNativeSurfaceCameraPresentationRecovery =
        residentNativeSurfaceCameraPresentationRecovery;
      return false;
    }
    const sourceExecutionIsStillCurrent = () => Boolean(
      context?.isCurrent?.() === true
      && residentExecutionIsCurrentForNativePresentationRecovery(context?.execution)
    );
    const contextIsStillCurrent = () => Boolean(
      sourceExecutionIsStillCurrent()
      && residentPostStepPresentationGate?.active === true
      && Number(residentPostStepPresentationGate?.generation)
        === Number(context?.generation)
      && Number(residentPostStepPresentationGate?.scheduleToken)
        === Number(context?.scheduleToken)
    );
    if (residentPostStepPresentationGate !== gate || !contextIsStillCurrent()) {
      return false;
    }
    let recoveryGate = Object.freeze({
      ...gate,
      status: 'native-surface-post-step-presentation-camera-retry-pending',
      active: true,
      retryAttempt,
      failureCode: SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
      failureRequestToken: failure.terminalRequestToken,
      failureCandidateGeneration: failure.terminalCandidateGeneration,
      failureLifecycleGeneration: failure.terminalLifecycleGeneration,
      reason:
        'the current exact native source hit a typed camera snapshot drift after an earlier candidate handoff; it is being revalidated without advancing physics',
      updatedAtMs: performance.now()
    });
    residentPostStepPresentationGate = recoveryGate;
    overlay.__sphResidentPostStepPresentationGate = recoveryGate;
    const recoveryEpoch = residentNativeSurfaceCameraPresentationRecoveryEpoch + 1;
    residentNativeSurfaceCameraPresentationRecoveryEpoch = recoveryEpoch;
    const recoveryOwnsGate = () => Boolean(
      residentNativeSurfaceCameraPresentationRecoveryEpoch === recoveryEpoch
      && residentPostStepPresentationGate === recoveryGate
      && contextIsStillCurrent()
    );
    const publishRecovery = (status, {
      active = false,
      ...extra
    } = {}) => {
      if (!recoveryOwnsGate()) return null;
      const next = Object.freeze({
        schema: 'peercompute.ulg.sph-native-surface-camera-presentation-recovery.v0',
        status,
        active,
        recoveryEpoch,
        generation: context?.generation ?? null,
        scheduleToken: context?.scheduleToken ?? null,
        failureKey,
        failedRequestToken: failure.terminalRequestToken,
        failedCandidateGeneration: failure.terminalCandidateGeneration,
        failedLifecycleGeneration: failure.terminalLifecycleGeneration,
        failureCode: SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
        retryAttempt,
        sourceExecutionGeneration:
          context?.sourceResidentExecutionGeneration ?? null,
        sourceExecutionVerified: recoveryOwnsGate(),
        ...extra,
        updatedAtMs: performance.now()
      });
      residentNativeSurfaceCameraPresentationRecovery = next;
      overlay.__sphNativeSurfaceCameraPresentationRecovery = next;
      return next;
    };
    publishRecovery('native-surface-camera-presentation-recovery-awaiting-camera-settle', {
      active: true
    });
    void (async () => {
      const cameraSettle = await waitForNativeSurfaceCameraPresentationToSettle({
        isCurrent: contextIsStillCurrent
      });
      if (!cameraSettle.settled) {
        publishRecovery(cameraSettle.status, {
          active: false,
          cameraSettle,
          sourceExecutionVerified: false
        });
        return;
      }
      if (!recoveryOwnsGate()) {
        publishRecovery('native-surface-camera-presentation-recovery-source-stale', {
          active: false,
          cameraSettle,
          sourceExecutionVerified: false
        });
        return;
      }
      publishRecovery('native-surface-camera-presentation-recovery-render-refresh-pending', {
        active: true,
        cameraSettle
      });
      const refreshStartedAtMs = performance.now();
      let renderState = null;
      try {
        renderState = await context.refresh?.();
      } catch (error) {
        publishRecovery('native-surface-camera-presentation-recovery-render-refresh-error', {
          active: false,
          cameraSettle,
          error: error instanceof Error ? error.message : String(error)
        });
        return;
      }
      if (!recoveryOwnsGate()) {
        publishRecovery('native-surface-camera-presentation-recovery-source-stale', {
          active: false,
          cameraSettle,
          sourceExecutionVerified: false
        });
        return;
      }
      overlay.__sphResidentRenderState = renderState
        || scene.getSphResidentRenderState?.()
        || overlay.__sphResidentRenderState
        || null;
      overlay.__sphResidentSurfaceDraw =
        scene.getSphResidentSurfaceDraw?.() || null;
      overlay.__sphResidentSurfaceDrawOverlayPolicy =
        scene.getSphResidentSurfaceDrawOverlayPolicy?.() || null;
      overlay.__sphResidentPressureInterfaceState =
        scene.getSphResidentPressureInterfaceState?.() || null;
      residentRenderReadbackCount += 1;
      updateResidentPerf({
        renderReadbacks: residentRenderReadbackCount,
        skippedRenderReadbacks: residentRenderReadbackSkippedCount,
        playbackVisualRefreshForced: true,
        lastRenderReadbackMs: performance.now() - refreshStartedAtMs,
        lastRenderReadbackSkipped: false,
        nativeSurfaceCameraPresentationRecoveryAttempt: retryAttempt
      });
      if (!recoveryOwnsGate()) {
        publishRecovery('native-surface-camera-presentation-recovery-source-stale', {
          active: false,
          cameraSettle,
          sourceExecutionVerified: false
        });
        return;
      }
      const candidateHandoff =
        currentNativeSurfaceCandidateCompletionHandoff(
          context.execution,
          { allowSurfaceDrawRequestFallback: false }
        );
      const retryRequestToken = nativeSurfaceCandidateCompletionHandoffExactInteger(
        candidateHandoff.request?.token
      );
      const retryCandidateGeneration = nativeSurfaceCandidateCompletionHandoffExactInteger(
        candidateHandoff.request?.candidateGeneration
      );
      const retryLifecycleGeneration = nativeSurfaceCandidateCompletionHandoffExactInteger(
        candidateHandoff.request?.lifecycleGeneration
      );
      const retrySourceMatchesContext = Boolean(
        candidateHandoff.expectedResidentExecutionGeneration
          === context?.sourceResidentExecutionGeneration
        && candidateHandoff.expectedResidentStepsSignature
          === context?.sourceResidentStepsSignature
        && candidateHandoff.expectedResidentStepSignature
          === context?.sourceResidentStepSignature
      );
      if (
        retryRequestToken == null
        || retryCandidateGeneration == null
        || retryLifecycleGeneration == null
        || retryRequestToken <= failure.terminalRequestToken
        || retryCandidateGeneration <= failure.terminalCandidateGeneration
        || retryLifecycleGeneration !== context?.gateLifecycleGeneration
        || !retrySourceMatchesContext
      ) {
        publishRecovery('native-surface-camera-presentation-recovery-candidate-unavailable', {
          active: false,
          cameraSettle,
          requestToken: retryRequestToken,
          candidateGeneration: retryCandidateGeneration,
          lifecycleGeneration: retryLifecycleGeneration,
          retrySourceMatchesContext
        });
        return;
      }
      if (!recoveryOwnsGate()) return;
      recoveryGate = Object.freeze({
        ...recoveryGate,
        requestToken: retryRequestToken,
        candidateGeneration: retryCandidateGeneration,
        lifecycleGeneration: retryLifecycleGeneration,
        sourceResidentExecutionGeneration:
          candidateHandoff.expectedResidentExecutionGeneration ?? null,
        sourceResidentStepsSignature:
          candidateHandoff.expectedResidentStepsSignature ?? null,
        sourceResidentStepSignature:
          candidateHandoff.expectedResidentStepSignature ?? null,
        updatedAtMs: performance.now()
      });
      residentPostStepPresentationGate = recoveryGate;
      overlay.__sphResidentPostStepPresentationGate = recoveryGate;
      publishRecovery('native-surface-camera-presentation-recovery-candidate-handoff-pending', {
        active: true,
        cameraSettle,
        requestToken: retryRequestToken,
        candidateGeneration: retryCandidateGeneration,
        lifecycleGeneration: retryLifecycleGeneration
      });
      const handoffStartedAtMs = performance.now();
      const handoffWait = await waitForNativeSurfaceCandidateCompletionHandoff(
        candidateHandoff.handoff,
        { timeoutMs: NATIVE_SURFACE_CURRENT_PRESENTATION_WAIT_MS }
      );
      if (!recoveryOwnsGate()) {
        publishRecovery('native-surface-camera-presentation-recovery-source-stale', {
          active: false,
          cameraSettle,
          sourceExecutionVerified: false
        });
        return;
      }
      const handoffAdmission =
        resolveSphNativeSurfaceCandidateCompletionHandoff({
          handoff: handoffWait,
          expectedRequestToken: retryRequestToken,
          expectedLifecycleGeneration: retryLifecycleGeneration,
          expectedCandidateGeneration: retryCandidateGeneration,
          expectedResidentExecutionGeneration:
            context?.sourceResidentExecutionGeneration ?? null,
          expectedResidentStepsSignature:
            context?.sourceResidentStepsSignature ?? null,
          expectedResidentStepSignature:
            context?.sourceResidentStepSignature ?? null
        });
      overlay.__sphResidentPostStepPresentationHandoff = Object.freeze({
        schema: 'peercompute.ulg.sph-native-surface-post-step-presentation-handoff.v0',
        status: handoffAdmission.status,
        admitted: handoffAdmission.admitted === true,
        requestToken: retryRequestToken,
        candidateGeneration: retryCandidateGeneration,
        lifecycleGeneration: retryLifecycleGeneration,
        waitStatus: handoffWait?.handoffWaitStatus ?? null,
        waitElapsedMs: handoffWait?.elapsedMs ?? null,
        timedOut: handoffWait?.timedOut === true,
        requestMatches: handoffAdmission.requestMatches === true,
        lifecycleMatches: handoffAdmission.lifecycleMatches === true,
        candidateMatches: handoffAdmission.candidateMatches === true,
        sourceExecutionGenerationMatches:
          handoffAdmission.sourceExecutionGenerationMatches === true,
        sourceStepsSignatureMatches:
          handoffAdmission.sourceStepsSignatureMatches === true,
        sourceStepSignatureMatches:
          handoffAdmission.sourceStepSignatureMatches === true,
        sourceWasCurrent: handoffAdmission.sourceWasCurrent === true,
        sourceResidentExecutionGeneration:
          handoffAdmission.sourceResidentExecutionGeneration ?? null,
        cameraPresentationRecoveryAttempt: retryAttempt,
        updatedAtMs: performance.now()
      });
      recordPerformanceSpan(
        'resident-native-surface-camera-presentation-late-recovery-handoff',
        handoffStartedAtMs,
        performance.now(),
        {
          generation: context?.generation ?? null,
          scheduleToken: context?.scheduleToken ?? null,
          retryAttempt,
          requestToken: retryRequestToken,
          candidateGeneration: retryCandidateGeneration,
          status: handoffAdmission.status,
          admitted: handoffAdmission.admitted === true,
          timedOut: handoffWait?.timedOut === true
        }
      );
      let presentationAdmitted = false;
      if (handoffAdmission.admitted === true) {
        const currentRenderState = scene.getSphResidentRenderState?.()
          || overlay.__sphResidentRenderState
          || null;
        const currentSurfaceDraw = scene.getSphResidentSurfaceDraw?.()
          || overlay.__sphResidentSurfaceDraw
          || null;
        presentationAdmitted = residentPresentationIsAdmitted(
          currentRenderState,
          currentSurfaceDraw,
          { requireCurrentSource: true }
        );
        if (presentationAdmitted) {
          overlay.__sphResidentRenderState = currentRenderState;
          overlay.__sphResidentSurfaceDraw = currentSurfaceDraw;
          completePendingBodyEnvelopePreview({
            generation: context?.generation,
            reason: 'resident-post-step-late-camera-presentation-recovery-ready'
          });
        }
      }
      const proof = overlay.__sphResidentPresentationProof || null;
      overlay.__sphResidentPostStepPresentationProof = proof;
      if (!presentationAdmitted) {
        if (!recoveryOwnsGate()) return;
        recoveryGate = Object.freeze({
          ...recoveryGate,
          status: 'native-surface-post-step-presentation-unadmitted',
          active: true,
          proofStatus: proof?.status ?? null,
          sourceCurrent: proof?.sourceCurrent === true,
          reason:
            'the render-only recovery did not runtime-admit the exact native source; resident physics remains held',
          updatedAtMs: performance.now()
        });
        residentPostStepPresentationGate = recoveryGate;
        overlay.__sphResidentPostStepPresentationGate = recoveryGate;
        publishRecovery('native-surface-camera-presentation-recovery-not-admitted', {
          active: false,
          cameraSettle,
          handoffStatus: handoffAdmission.status,
          proofStatus: proof?.status ?? null,
          proofSourceCurrent: proof?.sourceCurrent === true
        });
        return;
      }
      if (!recoveryOwnsGate()) return;
      // Publish while this recovery still owns the active gate; then perform
      // the final synchronous object-identity CAS to release it.
      publishRecovery('native-surface-camera-presentation-recovery-admitted', {
        active: false,
        cameraSettle,
        requestToken: retryRequestToken,
        candidateGeneration: retryCandidateGeneration,
        lifecycleGeneration: retryLifecycleGeneration,
        handoffStatus: handoffAdmission.status,
        proofStatus: proof?.status ?? null,
        proofSourceCurrent: proof?.sourceCurrent === true,
        proofForegroundProved: proof?.foregroundProved === true,
        sourceExecutionVerified: true
      });
      if (!recoveryOwnsGate()) return;
      const admittedGate = Object.freeze({
        ...recoveryGate,
        status: 'native-surface-post-step-presentation-admitted',
        active: false,
        proofStatus: proof?.status ?? null,
        sourceCurrent: proof?.sourceCurrent === true,
        postStepPresentationAdmitted: true,
        postStepPresentationProved: proof?.foregroundProved === true,
        reason:
          'the exact native source was runtime-admitted by a bounded camera-settle render-only recovery',
        updatedAtMs: performance.now()
      });
      residentPostStepPresentationGate = admittedGate;
      overlay.__sphResidentPostStepPresentationGate = admittedGate;
      window.requestAnimationFrame(() => {
        if (
          !overlay.isConnected
          || !playing
          || residentNativeSurfaceCameraPresentationRecoveryEpoch !== recoveryEpoch
          || !sourceExecutionIsStillCurrent()
          || residentPostStepPresentationGate !== admittedGate
          || admittedGate.active
        ) {
          return;
        }
        scheduleMlsMpmResidentSteps({
          workerLaneProgressEverySteps:
            context.workerLaneProgressEverySteps,
          continueFromResidentState:
            residentGpuContinuationReady(context.execution),
          generation: context.generation
        });
        requestPlaybackTick();
      });
    })().catch((error) => {
      publishRecovery('native-surface-camera-presentation-recovery-error', {
        active: false,
        error: error instanceof Error ? error.message : String(error)
      });
    });
    return true;
  }

  function tick() {
    playbackLoopScheduled = false;
    if (!simulationRuntimeAdmission.ready) {
      stopPlaybackForInvalidInitialBodyDraft();
      return;
    }
    if (!playing || overlay.__sphInitialBodiesDraftInvalid === true) {
      stopPlaybackForInvalidInitialBodyDraft();
      return;
    }
    if (
      residentPostStepPresentationGate?.active
      && Number(residentPostStepPresentationGate.generation) === Number(particleSyncGeneration)
    ) {
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: 'resident-auto-schedule-held-for-current-native-presentation',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentPostStepPresentationGate,
        updatedAtMs: performance.now()
      };
      renderStatus();
      updateWarningBanner();
      // A successful exact receipt that settled just after the bounded wait
      // is the narrowest way to release this gate. Only if no such receipt is
      // eligible may the typed camera-only recovery rebuild presentation.
      const lateSuccessRecoveryStarted =
        beginNativeSurfaceLatePresentationSuccessRecovery();
      if (!lateSuccessRecoveryStarted) {
        beginNativeSurfaceCameraPresentationRecoveryFromSchedulerFailure();
      }
      // A failed presentation admission is exceptional. Keep the page responsive
      // without burning a full playback RAF loop while the visible retained
      // surface remains on screen and the gate reports the exact blocker.
      window.setTimeout(() => {
        if (overlay.isConnected && playing) requestPlaybackTick();
      }, 100);
      return;
    }
    if (!driver) {
      if (activeViewState) {
        if (residentStartupPresentationHandoff?.active) {
          renderStatus();
          updateWarningBanner();
          requestPlaybackTick();
          return;
        }
        if (pendingMlsMpmResidentStepsSignature == null && !waitingForFirstWorkerVisualFrame) {
          scheduleMlsMpmResidentSteps({
            continueFromResidentState: residentAnyContinuationReady()
          });
        }
        renderStatus();
        updateWarningBanner();
        requestPlaybackTick();
      }
      return;
    }
    if (residentStartupPresentationGate?.active) {
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: 'resident-cpu-driver-playback-held-for-initial-native-presentation',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentStartupPresentationGate,
        updatedAtMs: performance.now()
      };
      renderStatus();
      updateWarningBanner();
      requestPlaybackTick();
      return;
    }
    if (residentStartupPresentationHandoff?.active) {
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: 'resident-cpu-driver-playback-held-for-native-startup-handoff',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentStartupPresentationHandoff,
        updatedAtMs: performance.now()
      };
      renderStatus();
      updateWarningBanner();
      requestPlaybackTick();
      return;
    }
    // A resident refresh in flight owns the next particle state; stepping the
    // CPU driver during it bumps particleSyncGeneration every tick, so any
    // resident backend slower than one playback tick lands stale and is
    // discarded forever (measured livelock on the ComputeManager commit
    // path: generations advanced ~13/s while each ~500ms execution came back
    // ~5 generations behind). Hold CPU stepping until the refresh resolves;
    // the pending watchdog still clears wedged refreshes.
    if (initialResidentAutoEnabled && mechanicsModeFromControls() !== 'sph' && overlay.__mlsMpmResidentStepsPending) {
      renderStatus();
      updateWarningBanner();
      requestPlaybackTick();
      return;
    }
    // Single-authority handoff: once resident GPU continuation is ready, the
    // resident execution owns physics and each CPU step would immediately
    // invalidate it (scene.setParticles clears the resident artifacts and the
    // following sync overwrites the committed execution with a null getter -
    // measured as a publish/null cycle every ~1.5s on the ComputeManager
    // path). Schedule resident continuation exactly like the driverless
    // branch; the CPU driver keeps stepping only while no resident
    // continuation exists (pre-first-execution, or CPU-only mechanics).
    if (initialResidentAutoEnabled && mechanicsModeFromControls() !== 'sph' && residentAnyContinuationReady()) {
      scheduleMlsMpmResidentSteps({ continueFromResidentState: true });
      renderStatus();
      updateWarningBanner();
      requestPlaybackTick();
      return;
    }
    driver.step();
    recordPhysicsFrame(1);
    syncParticles();
    renderStatus();
    updateWarningBanner();
    requestPlaybackTick();
  }

  overlay.querySelector('#sph-preflight').addEventListener('click', () => {
    try {
      const bodies = validateInitialBodiesEditorState(currentInitialBodies);
      const architecture = validateMountedArchitectureControls();
      overlay.__sphControlPreflight = {
        schema: 'peercompute.ulg.sph-mounted-control-preflight.v0',
        status: pendingControlEdit
          ? 'control-preflight-rebuild-submitted'
          : 'control-preflight-current-state-admitted',
        bodyCount: bodies.bodies.length,
        particleCount: bodies.bodies.reduce((sum, body) => (
          sum + body.particlesPerEdge.reduce((product, count) => product * count, 1)
        ), 0),
        architectureProfile: architecture.profile,
        architectureDependencyIssues: architecture.dependencyIssues,
        pendingControlEdit,
        simulationRuntimeReady: simulationRuntimeAdmission.ready === true,
        updatedAtMs: performance.now()
      };
      if (applyPendingControlEditIfAny('preflight')) return;
      renderStatus();
      updateWarningBanner();
    } catch (error) {
      setInitialBodiesEditorError(error, { blocksSimulation: true });
    }
  });
  overlay.querySelector('#sph-step').addEventListener('click', () => {
    if (!simulationRuntimeAdmission.ready) return;
    if (overlay.__sphInitialBodiesDraftInvalid === true) return;
    if (applyPendingControlEditIfAny('step')) return;
    if (!driver) {
      if (activeViewState?.gpuMechanics?.integrator && activeViewState.gpuMechanics.integrator !== 'mlsmpm') {
        driver = createDriverFromControls({ preferActiveViewStateCache: true });
        if (driver) {
          driver.step();
          recordPhysicsFrame(1);
          syncParticles();
        }
        renderStatus();
        updateWarningBanner();
        return;
      }
      if (activeViewState) {
        scheduleMlsMpmResidentSteps({
          manualIntent: true,
          continueFromResidentState: typeof residentAnyContinuationReady === 'function'
            ? residentAnyContinuationReady()
            : residentGpuContinuationReady()
        });
      }
      renderStatus();
      updateWarningBanner();
      return;
    }
    if (residentStartupPresentationGate?.active) {
      const deferredManualStep = deferResidentStartupPresentationManualIntent({
        kind: 'cpu-driver-step',
        reason: 'manual CPU driver step arrived before the first native presentation proof'
      });
      overlay.__mlsMpmResidentAutoSchedule = {
        ...(overlay.__mlsMpmResidentAutoSchedule || {}),
        schema: 'peercompute.ulg.sph-demo-resident-auto-schedule.v0',
        status: deferredManualStep
          ? 'resident-manual-cpu-step-deferred-for-initial-native-presentation'
          : 'resident-manual-step-held-for-initial-native-presentation',
        residentAuto: Boolean(initialResidentAutoEnabled),
        residentStartupPresentationGate,
        updatedAtMs: performance.now()
      };
      renderStatus();
      updateWarningBanner();
      return;
    }
    driver.step(); recordPhysicsFrame(1); syncParticles(); renderStatus(); updateWarningBanner();
  });
  overlay.querySelector('#sph-play').addEventListener('click', (e) => {
    if (!simulationRuntimeAdmission.ready) return;
    if (overlay.__sphInitialBodiesDraftInvalid === true) return;
    // One click applies a staged edit, then resumes this exact Play intent
    // after the supervised rebuild publishes the replacement state.
    if (applyPendingControlEditIfAny('play')) return;
    if (!driver) {
      if (activeViewState?.gpuMechanics?.integrator && activeViewState.gpuMechanics.integrator !== 'mlsmpm') {
        driver = createDriverFromControls({ preferActiveViewStateCache: true });
        if (driver) {
          syncParticles();
          setPlaying(!playing);
          e.target.textContent = playing ? 'Pause' : 'Play';
          if (playing) requestPlaybackTick();
        } else {
          setPlaying(false);
          e.target.textContent = 'Play';
        }
        renderStatus();
        updateWarningBanner();
        return;
      }
      if (activeViewState) {
        setPlaying(!playing);
        e.target.textContent = playing ? 'Pause' : 'Play';
        if (playing) {
          scheduleMlsMpmResidentSteps({
            continueFromResidentState: residentAnyContinuationReady()
          });
          requestPlaybackTick();
        }
      } else {
        setPlaying(false);
        e.target.textContent = 'Play';
        renderStatus();
      }
      return;
    }
    setPlaying(!playing);
    e.target.textContent = playing ? 'Pause' : 'Play';
    if (playing) requestPlaybackTick();
  });
  overlay.querySelector('#sph-reset').addEventListener('click', () => {
    pendingPostRebuildIntent = null;
    syncUrlFromControls();
    scheduleDemoRebuild();
  });
  interactiveControlHandlersBound = true;
  syncSphInteractiveControlAvailability();
  overlay.querySelector('#sph-clear-cache').addEventListener('click', () => {
    clearLocalDerivedCachesAndRebuild();
  });

  // Collapsible control drawer. Start collapsed on small/portrait screens so the scene is the
  // first thing visible; the toggle button reveals it.
  const panel = overlay.querySelector('#sph-panel');
  const toggle = overlay.querySelector('#sph-toggle');
  let collapsed = hideMenu || autoStart || window.innerWidth < 700;
  function applyCollapsed() {
    panel.classList.toggle('collapsed', collapsed);
    toggle.textContent = collapsed ? '☰ menu' : '✕ hide';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    // Deferred status work accumulated while hidden lands exactly once on
    // expand, so an opened panel is never stale and a hidden one costs zero.
    if (!collapsed && statusRenderDirty) flushStatusRender();
  }
  toggle.addEventListener('click', () => { collapsed = !collapsed; applyCollapsed(); });
  applyCollapsed();

  let fpsLoopRunning = true;
  const stopDashboardCadenceLifecycle = installSphDashboardCadenceLifecycle({
    frameCounters,
    presentationTracker: presentationCadenceTracker,
    onReset: () => {
      overlay.__sphFrameCounters = frameCounters;
      renderStatus();
      updateWarningBanner();
    }
  });
  function fpsLoop() {
    if (!fpsLoopRunning || !overlay.isConnected) return;
    sampleFrameCounters();
    requestAnimationFrame(fpsLoop);
  }
  updateWarningBanner();
  requestAnimationFrame(fpsLoop);
  if (!initialWorkerRebuildAvailable) {
    scheduleStaticTableCacheRead({ reason: 'initial-preload' });
  }

  function close() {
    setPlaying(false);
    fpsLoopRunning = false;
    stopDashboardCadenceLifecycle();
    staticTableCacheReadGeneration += 1;
    staticTableCacheGeneration += 1;
    if (statusRenderTimer != null) {
      clearTimeout(statusRenderTimer);
      statusRenderTimer = null;
    }
    if (rebuildTimer != null) window.clearTimeout(rebuildTimer);
    disposeMountedMechanicsStageWorkerRunner('demo-close');
    cancelPendingLocalBackgroundImage('sph-demo-close-pending-background-image');
    void releaseWorkerLaneNativeSurfacePresentationMirror();
    const retiredLocalBackgroundImageUrl = detachActiveLocalBackgroundImage();
    scene.dispose();
    revokeLocalBackgroundImageObjectUrl(
      retiredLocalBackgroundImageUrl,
      'sph-demo-close-active-background-image'
    );
    initialRendererWebGpuDeviceResult?.device?.destroy?.();
    eshkolLawBinding.release();
    overlay.remove();
  }
  overlay.querySelector('#sph-close').addEventListener('click', close);

  if (initialWorkerRebuildAvailable) {
    renderStatus();
    updateWarningBanner();
    Promise.resolve(initialWorkerRebuildPromise).then(({ result, error, generation, submittedAtMs, reason }) => {
      if (!overlay.isConnected || generation !== workerRebuildGeneration) return;
      if (error) {
        const message = error instanceof Error ? error.message : String(error);
        recordPerformanceSpan('ulg-runtime worker createSphPhaseDemo failed', submittedAtMs, performance.now(), {
          reason,
          error: message
        });
        overlay.__sphPhaseRebuildWorker = {
          schema: SPH_PHASE_REBUILD_WORKER_STATUS_SCHEMA,
          status: 'blocked-runtime-worker',
          generation,
          reason: message,
          updatedAtMs: performance.now()
        };
        blockSphSimulationRuntime(message, {
          source: 'initial-runtime-worker-rebuild',
          errorCode: error?.code || null
        });
        return;
      }
      activeWorkerRebuildTask = {
        ...activeWorkerRebuildTask,
        rootTaskId: result?.rootTaskId || null,
        status: 'complete'
      };
      const artifact = result?.artifact || null;
      recordPerformanceSpan('ulg-runtime worker createSphPhaseDemo', submittedAtMs, performance.now(), {
        reason,
        backend: artifact?.execution?.backend || 'cpu-worker',
        reactionCount: result?.viewState?.reactions?.length
          ?? artifact?.outputs?.viewStateSummary?.reactionCount
          ?? artifact?.outputs?.viewState?.reactions?.length
          ?? 0,
        materialCount: Object.keys(result?.viewState?.materialProperties || {}).length
          || artifact?.outputs?.viewStateSummary?.materialKeys?.length
          || Object.keys(artifact?.outputs?.viewState?.materialProperties || {}).length
      });
      applyWorkerRebuildResult(result, generation);
    }).finally(() => {
      if (overlay.isConnected) {
        activeWorkerRebuildTask = null;
        setCpuClosureTask(null);
        publishPeerClosureCacheState();
        renderStatus();
        updateWarningBanner();
      }
    });
  } else {
    syncParticles();
    renderStatus();
  }
  startConfiguredResidentAutoplay();
  return {
    close,
    overlay,
    isPlaying() {
      return playing;
    },
    isReady() {
      return interactiveSimulationStateReady;
    },
    play() {
      if (!playing) overlay.querySelector('#sph-play')?.click();
    },
    pause() {
      if (playing) overlay.querySelector('#sph-play')?.click();
    },
    togglePlay() {
      overlay.querySelector('#sph-play')?.click();
    },
    step() {
      overlay.querySelector('#sph-step')?.click();
    },
    setLightingMode(nextMode, options = {}) {
      lightingModeSelect.value = normalizeSphSceneLightingMode(nextMode);
      overlay.__sphSceneLighting = scene.setLightingMode?.(lightingModeSelect.value, options) || null;
      syncLightingQuickToggle();
      syncUrlFromControls();
      renderStatus();
      return overlay.__sphSceneLighting;
    },
    getLightingMode() {
      return scene.getLightingMode?.() || overlay.__sphSceneLighting || null;
    },
    setBackgroundColor(hex, options = {}) {
      backgroundColorInput.value = normalizeSphSceneBackgroundColorHex(hex);
      return applyBackgroundColorFromControl(options?.reason || 'studio-background-color');
    },
    setBackgroundImage(url, options = {}) {
      cancelPendingLocalBackgroundImage('studio-background-image-override');
      const retiredLocalUrl = detachActiveLocalBackgroundImage();
      backgroundImageSelect.value = normalizeSphBackgroundImageUrl(url, '');
      const result = applyBackgroundImageFromControl(options?.reason || 'studio-background-image');
      revokeLocalBackgroundImageObjectUrl(retiredLocalUrl, 'local-background-image-replaced-by-studio');
      return result;
    },
    setLocalBackgroundImageFile(file) {
      if (!file) return null;
      const dt = typeof DataTransfer === 'function' ? new DataTransfer() : null;
      if (dt) {
        dt.items.add(file);
        localBackgroundImageInput.files = dt.files;
        localBackgroundImageInput.dispatchEvent(new Event('change'));
        return overlay.__sphLocalBackgroundImage || null;
      }
      return null;
    },
    clearBackgroundImage() {
      clearBackgroundImageButton.click();
    },
    setBlobScale(scale) {
      const value = Number(scale);
      if (!Number.isFinite(value) || !(value > 0)) return false;
      blobInput.value = String(value);
      scene.setBlobScale?.(value);
      syncUrlFromControls();
      return true;
    },
    setDiagnosticsVisible(visible) {
      studioDiagnosticsVisible = visible === true;
      if (studioDiagnosticsVisible) flushStatusRender();
    },
    getTelemetrySnapshot() {
      const lane = overlay.__mlsMpmResidentSteps?.workerOwnedResidentLane || null;
      const offscreen = scene?.getWorkerOffscreenPresentation?.() || null;
      const mainDisplay = scene?.scene?.userData?.sphMainThreadSurfaceDrawDisplayOwnership || null;
      const candidateScheduler = scene?.scene?.userData?.sphNativeSurfaceCandidateValidationScheduler || null;
      const residentSurfaceDraw = scene?.getSphResidentSurfaceDraw?.() || overlay.__sphResidentSurfaceDraw || null;
      const postStepGate = overlay.__sphResidentPostStepPresentationGate || null;
      const residentRenderState = scene?.getSphResidentRenderState?.() || overlay.__sphResidentRenderState || null;
      const authHost = overlay.__sphPeerComputeResidentAuthorityHost || null;
      const autoSchedule = overlay.__mlsMpmResidentAutoSchedule || null;
      const startupGate = overlay.__sphResidentStartupPresentationGate || null;
      const rebuildStatus = overlay.__sphPhaseRebuildWorker?.status || null;
      const pendingPreviewActive = overlay.__sphPendingPresentation?.active === true;
      const workerFrameSerial = Number(offscreen?.displayOwnerContentFrameSerial || 0);
      const activeDisplayOwner = offscreen?.displayOwner || mainDisplay?.displayOwner || null;
      const workerVisualReady = Boolean(
        offscreen?.displayOwner === 'worker'
        && offscreen?.displayOwnerContentReady === true
        && offscreen?.displayCanvasVisible === true
        && workerFrameSerial >= 1
      );
      const workerLaneOwnsStudioDisplay = Boolean(
        initialSchroederSimulationConfig.enabled
        && initialWorkerOwnedResidentLaneReady
        && mainDisplay?.explicit !== true
        && !(offscreen?.displayOwner === 'main-native' && offscreen?.workerReady !== true)
      );
      const mainNativePublishedFrames = Number(candidateScheduler?.published || 0);
      const mainNativeVisualReady = Boolean(
        !workerLaneOwnsStudioDisplay
        && activeDisplayOwner === 'main-native'
        && mainDisplay?.displayOwner === 'main-native'
        && mainDisplay?.committedNativeSurfacePresentationAvailable === true
        && (
          mainNativePublishedFrames >= 1
          || postStepGate?.postStepPresentationAdmitted === true
          || residentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted === true
        )
      );
      const initialVisualReady = Boolean(
        interactiveSimulationStateReady
        && rebuildStatus === 'complete'
        && startupGate?.active !== true
        && !pendingPreviewActive
        && (
          autoSchedule?.status === 'resident-initial-visual-refresh-complete'
          || autoSchedule?.status === 'resident-auto-schedule-enabled-after-initial-visual-refresh'
          || autoSchedule?.status === 'resident-auto-schedule-enabled-for-worker-lane-bootstrap'
          || workerVisualReady
          || mainNativeVisualReady
        )
      );
      const visualUpdatesReady = Boolean(
        (workerVisualReady || mainNativeVisualReady)
        && !pendingPreviewActive
        && startupGate?.active !== true
      );
      const offscreenStatusText = String(offscreen?.status || '');
      const workerResidentStageStatus = String(
        offscreen?.workerResidentStage?.status
        ?? offscreen?.workerOffscreenResidentStage?.status
        ?? ''
      );
      const terminalWorkerOffscreenError = Boolean(
        /^worker-offscreen-presentation-(?:worker-error$|device-lost$|transfer-error$|blocked-|error$)/.test(offscreenStatusText)
        || /^worker-offscreen-resident-(?:stage|schedule|isosurface-presentation)-.*(?:failed|timeout|error|lost)$/.test(offscreenStatusText)
        || /^worker-offscreen-resident-(?:stage|schedule|isosurface-presentation)-.*(?:failed|timeout|error|lost)$/.test(workerResidentStageStatus)
      );
      const unsettledResidentStepsError = Boolean(
        pendingMlsMpmResidentStepsSignature == null
        && !workerVisualReady
        && !mainNativeVisualReady
        && typeof overlay.__mlsMpmResidentStepsError === 'string'
        && overlay.__mlsMpmResidentStepsError.trim().length > 0
      );
      const terminalExecutionError = Boolean(
        (
          autoSchedule?.status === 'resident-auto-schedule-stopped-terminal-error'
          && typeof overlay.__mlsMpmResidentStepsError === 'string'
          && overlay.__mlsMpmResidentStepsError.trim().length > 0
        )
        || unsettledResidentStepsError
      );
      const blocked = simulationRuntimeBlocked() || terminalExecutionError || terminalWorkerOffscreenError;
      const blockedReason = simulationRuntimeBlocked()
        ? simulationRuntimeAdmission.reason
        : (
          terminalExecutionError
            ? overlay.__mlsMpmResidentStepsError
            : (
              terminalWorkerOffscreenError
                ? (offscreen?.error || offscreen?.reason || workerResidentStageStatus || offscreenStatusText)
                : null
            )
        );
      const residentStepsProgressStatus =
        scene?.scene?.userData?.mlsMpmResidentStepsProgress?.status || null;
      const residentScheduleElapsedMs = (
        pendingMlsMpmResidentStepsSignature != null
        && Number.isFinite(overlay.__mlsMpmResidentStepsPending?.startedAtMs)
      )
        ? Math.max(0, Math.round(performance.now() - overlay.__mlsMpmResidentStepsPending.startedAtMs))
        : null;
      const residentStepCount = Number(
        lane?.laneCompletedStepTotal
        ?? residentRenderState?.surfaceDrawSourceResidentNextStep
        ?? scene?.getMlsMpmResidentStep?.()?.particlePingPong?.nextStep
        ?? overlay.__mlsMpmResidentStep?.particlePingPong?.nextStep
        ?? overlay.__mlsMpmResidentSteps?.nextSphParticleState?.step
        ?? driver?.demo?.state?.step
        ?? 0
      ) || 0;
      const residentSimTimeS = Number(
        lane?.laneSimTimeS
        ?? currentSimulationTimeS()
        ?? driver?.demo?.state?.time
        ?? 0
      ) || 0;
      return {
        playing,
        ready: interactiveSimulationStateReady,
        blocked,
        blockedReason,
        rebuildStatus,
        authorityHostStatus: authHost?.status || null,
        autoScheduleStatus: autoSchedule?.status || null,
        residentStepsProgressStatus,
        workerResidentStageStatus: workerResidentStageStatus || null,
        residentScheduleElapsedMs,
        startupGateActive: startupGate?.active === true,
        pendingPreviewActive,
        workerReady: offscreen?.workerReady === true,
        displayOwner: activeDisplayOwner,
        displayCanvasVisible: offscreen?.displayCanvasVisible === true || mainNativeVisualReady,
        workerFrameSerial,
        workerVisualReady,
        mainNativeVisualReady,
        mainNativePublishedFrames,
        initialVisualReady,
        visualUpdatesReady,
        presentedStatesPerSecond: overlay.__sphFrameCounters?.presentedStatesPerSecond ?? null,
        fpsText: fpsEl?.textContent || '',
        statusText: statusEl?.textContent || '',
        simTimeS: residentSimTimeS,
        stepCount: residentStepCount,
        ...(eshkolLawBinding.eshkolLaw ? { activeEshkolLaw: eshkolLawBinding.eshkolLaw } : {})
      };
    },
    getActiveEshkolLaw() {
      return eshkolLawBinding.eshkolLaw;
    },
    isVisualReady() {
      return this.getTelemetrySnapshot().visualUpdatesReady;
    },
    getBackgroundImage() {
      return scene.getBackgroundImage?.() || overlay.__sphSceneBackgroundImage || null;
    },
    getLocalBackgroundImageStatus() {
      return overlay.__sphLocalBackgroundImage || null;
    }
  };
  } catch (err) {
    try { eshkolLawBinding.release(); } catch {}
    try { overlay.remove?.(); } catch {}
    throw err;
  }
}

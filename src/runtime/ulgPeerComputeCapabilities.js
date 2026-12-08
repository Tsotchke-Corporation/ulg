// Canonical ULG PeerCompute Hardware & WebGPU Capabilities Service
// (`src/runtime/ulgPeerComputeCapabilities.js`)
//
// Strictly dogfoods PeerCompute's official capabilities module (`peercompute/core.js`):
//   - Read-only `probeCapabilities()` on launcher load (ZERO GPUDevice created until launch!)
//   - Optional cached `benchmarkCapabilities()` microbenchmark
//   - `sizeCountWorkload()` / `recommendPixelRatio()` / `selectQualityPreset()`
//   - Maps real WebGPU adapter limits (`maxStorageBuffersPerShaderStage`,
//     `maxStorageBufferBindingSize`, `maxBufferSize`, `maxComputeWorkgroupStorageSize`,
//     `maxComputeInvocationsPerWorkgroup`) to ULG's exact solver profiles:
//       * `canonical-12+`: full desktop 12..16-slot exact-ledger & derived-prepass path
//       * `compact-8`: mobile/baseline 8..11-slot GPU path (e.g. Pixel 9 Pro Mali-G715,
//         Adreno, compact Metal) running packed <=8-slot shaders & mobile-safe VRAM budgets
//       * `unavailable`: explicit hardware/browser blocker surfaced BEFORE launch.

import {
  CAPABILITIES_SCHEMA,
  benchmarkCapabilities,
  createCapabilityBenchmarkCache,
  probeCapabilities,
  readCapabilityOverrides,
  recommendPixelRatio,
  selectQualityPreset,
  sizeCountWorkload
} from './peercomputeCore.js';
import {
  RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE,
  RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE,
  classifyResidentSphStorageBindingTier
} from './webgpuDeviceLimits.js';

export const ULG_PEERCOMPUTE_CAPABILITY_PROFILE_SCHEMA =
  'peercompute.ulg.capability-profile.v1';

const LAB_SPECS = Object.freeze([
  Object.freeze({ id: 'studio', label: 'Continuum Studio (MLS-MPM)', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'dynamics', label: 'Material Dynamics Toychest', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'workshop', label: '3D Emergent Material Workshop', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'nuclear', label: 'Nuclear Infrastructure (Fusion/Fission/Collider)', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'tokamak', label: 'Nuclear Infrastructure (Tokamak Alias)', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'locomotive', label: 'SNCF 242 A 1 Steam Locomotive (Coal & Steam)', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'universes', label: 'ULG Universes (40-OOM)', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'elements', label: 'Material Physics Lab', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'organic', label: 'Organic Chemistry Lab', minStorageSlots: 8, supportsCompact8: true }),
  Object.freeze({ id: 'life', label: 'Emergent Biology Lab', minStorageSlots: 8, supportsCompact8: true })
]);

let cachedProbePromise = null;
let cachedProfile = null;
let cachedBenchmark = null;
const benchmarkCache = createCapabilityBenchmarkCache();

function formatBytesMB(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n / (1024 * 1024));
}

function adapterDisplayName(webgpu = {}) {
  const info = webgpu?.info || {};
  const parts = [info.description, info.device, info.vendor, info.architecture]
    .map((s) => String(s || '').trim())
    .filter((s) => s && s.toLowerCase() !== 'unknown');
  if (parts.length === 0) {
    return webgpu?.available ? 'Hardware WebGPU Adapter' : 'No WebGPU Adapter';
  }
  const dedup = [];
  for (const part of parts) {
    if (!dedup.some((prev) => prev.toLowerCase().includes(part.toLowerCase()) || part.toLowerCase().includes(prev.toLowerCase()))) {
      dedup.push(part);
    }
  }
  return dedup.slice(0, 2).join(' · ');
}

/**
 * Derive a deterministic ULG runtime profile from a PeerCompute `probeCapabilities()`
 * snapshot and optional `benchmarkCapabilities()` result.
 */
export function buildUlgCapabilityProfile(capabilities, { benchmark = null, overrides = null } = {}) {
  const caps = capabilities && typeof capabilities === 'object' ? capabilities : {};
  const webgpu = caps.webgpu || {};
  const limits = webgpu.limits || {};
  const storageSlots = Number(limits.maxStorageBuffersPerShaderStage) || 0;
  const maxStorageBindingBytes = Number(limits.maxStorageBufferBindingSize) || 0;
  const maxBufferBytes = Number(limits.maxBufferSize) || 0;
  const maxWorkgroupStorageBytes = Number(limits.maxComputeWorkgroupStorageSize) || 0;
  const maxWorkgroupInvocations = Number(limits.maxComputeInvocationsPerWorkgroup) || 0;
  const gpuAvailable = webgpu.available === true;
  const storageBindingTier = gpuAvailable
    ? classifyResidentSphStorageBindingTier(storageSlots || RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE)
    : 'blocked';
  const isMobile = caps.tier === 'mobile'
    || caps.environment?.os === 'android'
    || caps.environment?.os === 'ios';
  const compactMobileGpuMode = Boolean(
    gpuAvailable && (
      storageBindingTier === 'compact-8'
      || (isMobile && maxStorageBindingBytes > 0 && maxStorageBindingBytes <= 134_217_728)
    )
  );
  // ALL phones/tablets (`isMobile === true`, even modern 12/16-slot Adreno or Mali
  // Vulkan 1.3 devices) must stay on ULG's single-device mobile lane instead of
  // opening dual GPUDevices + >580 MB triple-buffered multi-level SS worker arenas,
  // which trigger Android GPU process OOM/TDR (`mapAsync` external-Instance loss).
  const singleDeviceMobileMode = Boolean(gpuAvailable && (compactMobileGpuMode || isMobile));

  // Use PeerCompute's official workload sizer to right-size GPU vertex/particle budgets.
  const marchingCubesBudgetSizing = sizeCountWorkload(
    {
      minCount: 16,
      baseCount: singleDeviceMobileMode ? 24 : 128,
      maxCount: singleDeviceMobileMode ? 32 : 256,
      multiple: 8,
      strideBytes: 1024 * 1024, // 1 MB units
      storageBufferBytesPerItem: 1024 * 1024,
      buffersCount: 1,
      memoryFraction: singleDeviceMobileMode ? 0.25 : 0.45,
      gpuRequired: true
    },
    { capabilities: caps, benchmark, overrides }
  );
  const singleBindingMB = formatBytesMB(maxStorageBindingBytes) || 128;
  const recommendedMarchingCubesBudgetMB = Math.max(
    16,
    Math.min(
      singleDeviceMobileMode ? 32 : 256,
      Math.floor(singleBindingMB * (singleDeviceMobileMode ? 0.25 : 0.9)),
      marchingCubesBudgetSizing.count
    )
  );
  // Mobile unified-memory render-field cap keeps source-local-accum (60 B/cell <= 16.8 MB)
  // and render-field-cells-pooled (32 B/cell <= 9.0 MB) well inside phone RAM budgets.
  const recommendedRenderFieldMaxTotalCells = singleDeviceMobileMode ? 280_000 : null;

  const dynamicsBodySizing = sizeCountWorkload(
    {
      minCount: 48,
      baseCount: isMobile ? 128 : 336,
      maxCount: 3200,
      multiple: 16,
      strideBytes: 1024,
      storageBufferBytesPerItem: 1024,
      buffersCount: 4,
      complexity: 'O(N)',
      gpuRequired: true
    },
    { capabilities: caps, benchmark, overrides }
  );

  const tokamakPicSizing = sizeCountWorkload(
    {
      minCount: 4096,
      baseCount: isMobile ? 8192 : (compactMobileGpuMode ? 12288 : 24576),
      maxCount: compactMobileGpuMode ? 16384 : 98304,
      multiple: 1024,
      strideBytes: 64,
      storageBufferBytesPerItem: 64,
      buffersCount: 2,
      complexity: 'O(N)',
      gpuRequired: true
    },
    { capabilities: caps, benchmark, overrides }
  );

  const machineElementSizing = sizeCountWorkload(
    {
      minCount: 1024,
      baseCount: isMobile ? 1024 : (compactMobileGpuMode ? 2048 : 4096),
      maxCount: compactMobileGpuMode ? 4096 : 24576,
      multiple: 256,
      strideBytes: 64,
      storageBufferBytesPerItem: 64,
      buffersCount: 3,
      complexity: 'O(N)',
      gpuRequired: true
    },
    { capabilities: caps, benchmark, overrides }
  );

  const qualityPreset = selectQualityPreset(
    {
      name: 'ulg-studio-quality',
      presets: [
        { id: 'mobile-compact', minTier: 'mobile', minPerformanceClass: 'low', label: 'Mobile Compact' },
        { id: 'balanced', minTier: 'laptop', minPerformanceClass: 'mid', label: 'Balanced' },
        { id: 'workstation', minTier: 'workstation', minPerformanceClass: 'high', label: 'Workstation High' }
      ]
    },
    { capabilities: caps, benchmark, overrides }
  );

  const resolvedQualityId = qualityPreset?.presetId || qualityPreset?.preset?.id || (compactMobileGpuMode ? 'mobile-compact' : 'balanced');
  const maxBindingMB = formatBytesMB(maxStorageBindingBytes) || 128;
  const nuclearAutoTier = compactMobileGpuMode || isMobile
    ? 'mobile-compact'
    : ((benchmark?.performanceClass === 'high' || resolvedQualityId === 'workstation') && maxBindingMB >= 512 && !webgpu.isFallbackAdapter
      ? (maxBindingMB >= 1024 && (caps.cpu?.cores ?? 0) >= 8 ? 'ultra' : 'workstation')
      : (maxBindingMB >= 512 && !webgpu.isFallbackAdapter ? 'workstation' : 'balanced'));

  const recommendedNuclearFidelity = resolveNuclearFidelityConfig(
    {
      compactMobileGpuMode,
      isMobile,
      tier: String(caps.tier || (isMobile ? 'mobile' : 'laptop')),
      webgpu: { maxStorageBufferBindingSizeMB: maxBindingMB, available: gpuAvailable },
      recommendedTokamakParticles: tokamakPicSizing.count,
      recommendedMachineElements: machineElementSizing.count,
      qualityPreset: resolvedQualityId,
      nuclearAutoTier
    },
    'auto'
  );

  const dpr = recommendPixelRatio(caps, benchmark, overrides);
  const blockers = [];
  const advisories = [];

  if (!gpuAvailable) {
    if (webgpu.status === 'fallback-only') {
      blockers.push('Only a software WebGPU fallback adapter was detected (hardware WebGPU required).');
    } else if (webgpu.status === 'timeout') {
      blockers.push('WebGPU adapter probe timed out; retry or reload with hardware acceleration enabled.');
    } else {
      blockers.push('WebGPU is unavailable in this browser/device context.');
    }
  } else if (storageSlots > 0 && storageSlots < RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE) {
    blockers.push(`Adapter exposes only ${storageSlots} storage buffers/stage (minimum ${RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE} required).`);
  } else if (storageBindingTier === 'compact-8') {
    advisories.push(
      `Compact ${storageSlots || 8}-slot WebGPU adapter detected (${adapterDisplayName(webgpu)}): `
      + `Continuum Studio will automatically use ULG's packed <=8-slot shaders & ${recommendedMarchingCubesBudgetMB} MB isosurface budget.`
    );
  }
  if (gpuAvailable && isMobile && maxStorageBindingBytes > 0 && maxStorageBindingBytes <= 134_217_728) {
    advisories.push(`Mobile 128 MB storage-binding envelope active (DPR capped at ${dpr.toFixed(2)}×).`);
  }
  if (caps.wasm && !caps.wasm.threads) {
    advisories.push('SharedArrayBuffer/COOP-COEP inactive; WASM SIMD single-thread worker mode active.');
  }

  const labs = Object.fromEntries(LAB_SPECS.map((spec) => {
    const supported = Boolean(
      gpuAvailable
      && (storageSlots === 0 || storageSlots >= spec.minStorageSlots)
    );
    const mode = !supported
      ? 'blocked'
      : (spec.id === 'studio' && compactMobileGpuMode
        ? 'compact-8'
        : (spec.id === 'studio' && singleDeviceMobileMode
          ? 'single-device-mobile'
          : 'full'));
    return [spec.id, Object.freeze({
      id: spec.id,
      label: spec.label,
      supported,
      mode,
      reason: !supported
        ? (blockers[0] || 'WebGPU unavailable')
        : (mode === 'compact-8'
          ? `Compact ${storageSlots || 8}-slot mobile GPU profile (${recommendedMarchingCubesBudgetMB} MB MC)`
          : (mode === 'single-device-mobile'
            ? `Single-device mobile GPU profile (${storageSlots || '?'} slots, ${recommendedMarchingCubesBudgetMB} MB MC)`
            : 'Full canonical WebGPU profile'))
    })];
  }));

  const tier = String(caps.tier || (isMobile ? 'mobile' : 'laptop'));
  const perfClass = benchmark?.performanceClass || null;
  const mobileBadgeSuffix = compactMobileGpuMode
    ? ' · COMPACT-8'
    : (singleDeviceMobileMode ? ' · MOBILE-1DEV' : '');
  const summaryBadge = !gpuAvailable
    ? `WEBGPU UNAVAILABLE · ${tier.toUpperCase()}`
    : `${tier.toUpperCase()}${perfClass ? `/${perfClass.toUpperCase()}` : ''} · ${storageSlots || '?'} SLOTS · ${singleBindingMB}MB${mobileBadgeSuffix}`;

  return Object.freeze({
    schema: ULG_PEERCOMPUTE_CAPABILITY_PROFILE_SCHEMA,
    peercomputeSchema: caps.schema || CAPABILITIES_SCHEMA,
    probedAt: caps.probedAt || Date.now(),
    hardwareFingerprint: caps.hardwareFingerprint || null,
    tier,
    isMobile,
    environment: caps.environment || { kind: 'browser', browser: 'other', os: 'other' },
    cpuCores: caps.cpu?.cores ?? null,
    deviceMemoryGiB: caps.memory?.deviceMemoryGiB ?? null,
    wasm: caps.wasm || { supported: false, simd: false, threads: false },
    webgpu: Object.freeze({
      available: gpuAvailable,
      status: webgpu.status || 'unavailable',
      adapterName: adapterDisplayName(webgpu),
      isFallbackAdapter: webgpu.isFallbackAdapter === true,
      maxStorageBuffersPerShaderStage: storageSlots || null,
      maxStorageBufferBindingSizeBytes: maxStorageBindingBytes || null,
      maxStorageBufferBindingSizeMB: formatBytesMB(maxStorageBindingBytes),
      maxBufferSizeBytes: maxBufferBytes || null,
      maxBufferSizeMB: formatBytesMB(maxBufferBytes),
      maxComputeWorkgroupStorageSize: maxWorkgroupStorageBytes || null,
      maxComputeInvocationsPerWorkgroup: maxWorkgroupInvocations || null,
      hasShaderF16: webgpu.hasShaderF16 === true,
      hasTimestampQuery: webgpu.hasTimestampQuery === true,
      hasSubgroups: webgpu.hasSubgroups === true,
      storageBindingTier,
      canonicalDesktopSlots: RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE,
      compactMobileSlots: RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE
    }),
    compactMobileGpuMode,
    singleDeviceMobileMode,
    recommendedPixelRatio: dpr,
    recommendedMarchingCubesVertexBudgetBytes: recommendedMarchingCubesBudgetMB * 1024 * 1024,
    recommendedMarchingCubesVertexBudgetMB: recommendedMarchingCubesBudgetMB,
    recommendedRenderFieldMaxTotalCells,
    recommendedDynamicsBodies: dynamicsBodySizing.count,
    recommendedTokamakParticles: tokamakPicSizing.count,
    recommendedMachineElements: machineElementSizing.count,
    recommendedNuclearFidelity,
    qualityPreset: resolvedQualityId,
    benchmark: benchmark
      ? Object.freeze({
          performanceClass: benchmark.performanceClass || null,
          overallScore: benchmark.scores?.overallScore ?? null,
          gpuScore: benchmark.scores?.gpuScore ?? null,
          cpuScore: benchmark.scores?.cpuScore ?? null,
          fromCache: benchmark.fromCache === true
        })
      : null,
    labs: Object.freeze(labs),
    blockers: Object.freeze(blockers),
    advisories: Object.freeze(advisories),
    summaryBadge,
    rawCapabilities: caps
  });
}

/**
 * Adapt Continuum Studio launch parameters cleanly for compact 8-slot mobile WebGPU
 * adapters (e.g. Pixel 9 Pro ARM Mali-G715 exposing 8..10 storage buffers/stage and
 * 128 MB storage binding limit) WITHOUT disabling any physical laws (gravity, MLS-MPM,
 * rigid solids, melting, boiling, steam, surface tension, thermal conduction, Planck emission).
 */
export function adaptStudioLaunchParamsForCapabilities(launchParams = {}, profile = null) {
  const adapted = { ...launchParams };
  if (!profile || profile.webgpu?.available !== true) return adapted;
  const slots = Number(profile.webgpu?.maxStorageBuffersPerShaderStage) || 0;
  const needsCompact8 = Boolean(
    profile.compactMobileGpuMode
    || (slots > 0 && slots < RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE)
  );
  const needsSingleDeviceMobile = Boolean(
    needsCompact8
    || profile.singleDeviceMobileMode
    || profile.isMobile
  );
  if (!needsSingleDeviceMobile) return adapted;

  // Compact single-device mobile profile (applies to ALL phones — 8-slot Mali, 10-slot
  // Metal, AND 12..16-slot Adreno/Mali Vulkan 1.3 — plus any desktop adapter with <12 slots):
  // - Keeps 100% of physical laws live (gravity, MLS-MPM, rigid solids, melting, boiling,
  //   steam, surface tension, thermal conduction, reactions, Planck emission).
  // - Eliminates dual-GPUDevice worker duplication and >580 MB triple-buffered multi-level
  //   SS arenas so mobile unified-memory GPUs never OOM/TDR mid-schedule (`mapAsync` loss).
  // - Caps marching-cubes vertex and render-field allocations to fit cleanly inside <100 MB.
  adapted.ss = '0';
  adapted.exactEnergyLedger = '0';
  adapted.dynamicHierarchyLod = '0';
  adapted.schroederPhaseSlotRefinement = '0';
  adapted.thermalPotential = '0';
  adapted.compactStorageProfile = '1';
  adapted.offscreenPresentation = '0';
  adapted.workerOffscreenPresentation = '0';
  if ('workerCanvas' in adapted) adapted.workerCanvas = '0';
  adapted.renderOwnership = 'main-thread-renderer';
  if (adapted.schroederLevelChain === '1' || Number(adapted.schroederMaxLevel || 0) > 0) {
    adapted.schroederLevelChain = '0';
    adapted.schroederTwoLevel = '0';
    adapted.schroederMaxLevel = '0';
    adapted.schroederMinLevel = '0';
    adapted.schroederMechanicsFieldPairV2 = '0';
    if (adapted.environmentMode === 'air') {
      adapted.environmentMode = 'vacuum';
    }
  }
  adapted.residentStepsPerSchedule = String(Math.min(Number(adapted.residentStepsPerSchedule) || 4, 4));
  adapted.submitBurstSteps = String(Math.min(Number(adapted.submitBurstSteps) || 2, 2));
  if (profile.recommendedMarchingCubesVertexBudgetBytes > 0) {
    adapted.nativeMarchingCubesVertexRowsByteBudget = String(
      profile.recommendedMarchingCubesVertexBudgetBytes
    );
  }
  if (profile.recommendedRenderFieldMaxTotalCells > 0) {
    adapted.nativeRenderFieldMaxTotalCells = String(
      profile.recommendedRenderFieldMaxTotalCells
    );
  }
  if (profile.recommendedPixelRatio > 0) {
    adapted.maxDevicePixelRatio = String(Number(profile.recommendedPixelRatio.toFixed(2)));
  }
  return adapted;
}

/**
 * Run read-only PeerCompute capability detection (memoized per session unless `force: true`).
 * Never allocates a GPUDevice or spawns workers.
 */
export async function probeUlgCapabilities({
  scope = globalThis,
  force = false,
  timeoutMs = 3000,
  includeWebGL = true,
  includeStorageEstimate = false
} = {}) {
  if (!force && cachedProfile) return cachedProfile;
  if (!force && cachedProbePromise) return cachedProbePromise;
  const search = typeof scope?.location?.search === 'string' ? scope.location.search : '';
  const overrides = readCapabilityOverrides(search);
  const run = probeCapabilities({
    scope,
    timeoutMs,
    includeWebGL,
    includeStorageEstimate,
    overrides
  }).then((caps) => {
    const profile = buildUlgCapabilityProfile(caps, {
      benchmark: cachedBenchmark,
      overrides
    });
    cachedProfile = profile;
    if (typeof scope === 'object' && scope) {
      scope.__ulgPeerComputeCapabilities = profile;
    }
    return profile;
  });
  if (!force) cachedProbePromise = run;
  try {
    return await run;
  } finally {
    if (cachedProbePromise === run) cachedProbePromise = null;
  }
}

/**
 * Run PeerCompute's official cached CPU/WASM/WebGPU microbenchmark on explicit user request
 * (e.g. from the Launcher capability card) and return an updated ULG capability profile.
 */
export async function runUlgCapabilityBenchmark({
  scope = globalThis,
  force = false
} = {}) {
  const baseProfile = await probeUlgCapabilities({ scope, force: false });
  const search = typeof scope?.location?.search === 'string' ? scope.location.search : '';
  const overrides = readCapabilityOverrides(search);
  const bench = await benchmarkCapabilities({
    capabilities: baseProfile.rawCapabilities,
    cache: benchmarkCache,
    force,
    runGpu: baseProfile.webgpu.available === true
  });
  cachedBenchmark = bench;
  const updated = buildUlgCapabilityProfile(baseProfile.rawCapabilities, {
    benchmark: bench,
    overrides
  });
  cachedProfile = updated;
  if (typeof scope === 'object' && scope) {
    scope.__ulgPeerComputeCapabilities = updated;
  }
  return updated;
}

export function getCachedUlgCapabilityProfile() {
  return cachedProfile;
}

export const NUCLEAR_FIDELITY_PRESETS = Object.freeze({
  'mobile-compact': Object.freeze({
    id: 'mobile-compact',
    label: 'Mobile Compact',
    picParticles: 8192,
    machineElements: 1024,
    machineSubsteps: 2,
    rbmkCompact: true,
    rbmkSphScale: 0.85
  }),
  balanced: Object.freeze({
    id: 'balanced',
    label: 'Balanced',
    picParticles: 24576,
    machineElements: 4096,
    machineSubsteps: 4,
    rbmkCompact: false,
    rbmkSphScale: 1.0
  }),
  workstation: Object.freeze({
    id: 'workstation',
    label: 'Workstation High',
    picParticles: 49152,
    machineElements: 12288,
    machineSubsteps: 6,
    rbmkCompact: false,
    rbmkSphScale: 1.2
  }),
  ultra: Object.freeze({
    id: 'ultra',
    label: 'Ultra Max',
    picParticles: 98304,
    machineElements: 24576,
    machineSubsteps: 8,
    rbmkCompact: false,
    rbmkSphScale: 1.35
  })
});

/**
 * Resolve Nuclear Infrastructure simulation fidelity (PIC particle count, GPU Machine-Material
 * conductor/vessel element count, and RBMK WCSPH density) from PeerCompute capabilities.
 */
export function resolveNuclearFidelityConfig(profile = null, scaleMode = 'auto') {
  const mode = String(scaleMode || 'auto').toLowerCase();
  const maxBindMB = Number(profile?.webgpu?.maxStorageBufferBindingSizeMB) || 128;
  const maxSafeParticles = Math.max(8192, Math.min(98304, Math.floor((maxBindMB * 1024 * 1024 * 0.20) / 64)));
  const maxSafeElements = Math.max(1024, Math.min(24576, Math.floor((maxBindMB * 1024 * 1024 * 0.12) / 64)));

  if (mode !== 'auto' && NUCLEAR_FIDELITY_PRESETS[mode]) {
    const p = NUCLEAR_FIDELITY_PRESETS[mode];
    return Object.freeze({
      ...p,
      mode,
      picParticles: Math.min(p.picParticles, maxSafeParticles),
      machineElements: Math.min(p.machineElements, maxSafeElements)
    });
  }

  const autoTier = profile?.nuclearAutoTier
    || (profile?.compactMobileGpuMode || profile?.isMobile ? 'mobile-compact' : (maxBindMB >= 512 ? 'workstation' : 'balanced'));
  const base = NUCLEAR_FIDELITY_PRESETS[autoTier] || NUCLEAR_FIDELITY_PRESETS.balanced;
  const picCount = Math.max(
    4096,
    Math.min(maxSafeParticles, Number(profile?.recommendedTokamakParticles) || base.picParticles)
  );
  const elemCount = Math.max(
    1024,
    Math.min(maxSafeElements, Math.max(base.machineElements, Number(profile?.recommendedMachineElements) || base.machineElements))
  );
  return Object.freeze({
    ...base,
    mode: 'auto',
    autoTier,
    picParticles: Math.max(base.picParticles, picCount) <= maxSafeParticles ? Math.max(base.picParticles, picCount) : picCount,
    machineElements: elemCount
  });
}

export function resetUlgCapabilityCacheForTests() {
  cachedProbePromise = null;
  cachedProfile = null;
  cachedBenchmark = null;
}

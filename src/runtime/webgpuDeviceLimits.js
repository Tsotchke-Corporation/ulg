const DEFAULT_STORAGE_BUFFERS_PER_STAGE = 8;
// WebGPU baseline spec floor (e.g. ARM Mali-G715 on Pixel 9 Pro / Android Chrome,
// mobile Adreno, and compact Metal adapters expose 8..10 storage buffers per stage).
// ULG's compact 8-slot shader path runs full physics natively on >= 8 slots, while
// >= 12-slot desktop/workstation adapters unlock the full 12..16-slot canonical
// exact-ledger & derived thermal-potential prepass.
export const RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE = DEFAULT_STORAGE_BUFFERS_PER_STAGE;
export const RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE = 12;
export const RESIDENT_SPH_PREFERRED_STORAGE_BUFFERS_PER_STAGE = 16;
const DEFAULT_WEBGPU_MAX_BUFFER_SIZE = 256 * 1024 * 1024;
const DEFAULT_WEBGPU_MAX_STORAGE_BUFFER_BINDING_SIZE = 128 * 1024 * 1024;
const WEBGPU_MAX_BUFFER_SIZE_CEILING = (4 * 1024 * 1024 * 1024) - 4;
export const WEBGPU_TIMESTAMP_QUERY_FEATURE = 'timestamp-query';

function finitePositiveLimit(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

export function classifyResidentSphStorageBindingTier(maxStorageBuffersPerShaderStage = 0) {
  const slots = finitePositiveLimit(maxStorageBuffersPerShaderStage);
  if (slots >= RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE) return 'canonical-12+';
  if (slots >= RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE) return 'compact-8';
  return 'blocked';
}

export function residentSphWebGpuLimitsForAdapter(adapterOrLimits = null) {
  const limits = adapterOrLimits?.limits || adapterOrLimits || {};
  const adapterStorageLimit = finitePositiveLimit(limits.maxStorageBuffersPerShaderStage);
  const adapterMaxBufferSize = finitePositiveLimit(limits.maxBufferSize);
  const adapterMaxStorageBufferBindingSize = finitePositiveLimit(limits.maxStorageBufferBindingSize);
  // Never request a storage-buffer limit higher than what a real adapter exposes
  // (Pixel 9 Pro Mali-G715 & mobile Android WebGPU adapters commonly expose 8..10).
  // Keep 12 as the synthetic fallback when a test stub omits adapter.limits.
  const requestedStorageBuffersPerStage = adapterStorageLimit >= RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE
    ? Math.min(adapterStorageLimit, RESIDENT_SPH_PREFERRED_STORAGE_BUFFERS_PER_STAGE)
    : (adapterStorageLimit > 0
      ? adapterStorageLimit
      : RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE);
  const requiredLimits = {
    maxStorageBuffersPerShaderStage: requestedStorageBuffersPerStage
  };
  if (adapterMaxBufferSize > DEFAULT_WEBGPU_MAX_BUFFER_SIZE) {
    requiredLimits.maxBufferSize = Math.min(adapterMaxBufferSize, WEBGPU_MAX_BUFFER_SIZE_CEILING);
  }
  if (adapterMaxStorageBufferBindingSize > DEFAULT_WEBGPU_MAX_STORAGE_BUFFER_BINDING_SIZE) {
    requiredLimits.maxStorageBufferBindingSize = Math.min(
      adapterMaxStorageBufferBindingSize,
      WEBGPU_MAX_BUFFER_SIZE_CEILING
    );
  }
  const effectiveSlots = adapterStorageLimit || requestedStorageBuffersPerStage;
  return {
    requiredLimits,
    storageBindingTier: classifyResidentSphStorageBindingTier(effectiveSlots),
    adapterLimits: {
      maxStorageBuffersPerShaderStage: adapterStorageLimit || null,
      maxBufferSize: adapterMaxBufferSize || null,
      maxStorageBufferBindingSize: adapterMaxStorageBufferBindingSize || null
    }
  };
}

function adapterFeatureNames(adapterOrFeatures = null) {
  const features = adapterOrFeatures?.features || adapterOrFeatures;
  if (!features) return [];
  try {
    return [...features].map((feature) => String(feature));
  } catch {
    return [];
  }
}

export function residentSphWebGpuFeaturesForAdapter(adapterOrFeatures = null, {
  timestampProfilingRequested = false
} = {}) {
  const adapterFeatures = adapterFeatureNames(adapterOrFeatures);
  const timestampQuerySupported = adapterFeatures.includes(
    WEBGPU_TIMESTAMP_QUERY_FEATURE
  );
  const requiredFeatures = timestampProfilingRequested && timestampQuerySupported
    ? [WEBGPU_TIMESTAMP_QUERY_FEATURE]
    : [];
  return {
    adapterFeatures,
    requiredFeatures,
    timestampProfilingRequested: timestampProfilingRequested === true,
    timestampQuerySupported,
    timestampQueryStatus: timestampProfilingRequested
      ? (timestampQuerySupported
        ? 'timestamp-query-supported-and-requested'
        : 'timestamp-query-unsupported-by-adapter')
      : (timestampQuerySupported
        ? 'timestamp-query-supported-not-requested'
        : 'timestamp-query-unsupported-not-requested')
  };
}

const attachedUncapturedErrorDevices = new WeakSet();
const MAX_RECORDED_UNCAPTURED_ERRORS = 32;

/**
 * Attach a single per-device WebGPU `uncapturederror` telemetry listener so
 * validation or OOM faults on any resident/demo device are never dropped silently.
 */
export function attachWebGpuUncapturedErrorTelemetry(device, { label = 'ulg-webgpu' } = {}) {
  if (!device || typeof device.addEventListener !== 'function') return false;
  if (attachedUncapturedErrorDevices.has(device)) return false;
  attachedUncapturedErrorDevices.add(device);
  try {
    device.addEventListener('uncapturederror', (event) => {
      const message = String(event?.error?.message ?? event?.error ?? event ?? 'unknown-webgpu-error');
      const ring = (globalThis.__ulgWebGpuUncapturedErrors ??= []);
      ring.push({
        label,
        message: message.slice(0, 500),
        timestampMs: Date.now()
      });
      if (ring.length > MAX_RECORDED_UNCAPTURED_ERRORS) {
        ring.splice(0, ring.length - MAX_RECORDED_UNCAPTURED_ERRORS);
      }
      if (typeof console?.error === 'function') {
        console.error(`[ULG WebGPU uncapturederror:${label}]`, message);
      }
    });
    return true;
  } catch {
    return false;
  }
}

export function webGpuDeviceDescriptorForResidentSph(adapterOrLimits = null, {
  timestampProfilingRequested = false
} = {}) {
  const { requiredLimits } = residentSphWebGpuLimitsForAdapter(adapterOrLimits);
  const { requiredFeatures } = residentSphWebGpuFeaturesForAdapter(
    adapterOrLimits,
    { timestampProfilingRequested }
  );
  const descriptor = {};
  if (Object.keys(requiredLimits).length > 0) descriptor.requiredLimits = requiredLimits;
  if (requiredFeatures.length > 0) descriptor.requiredFeatures = requiredFeatures;
  return Object.keys(descriptor).length > 0 ? descriptor : undefined;
}

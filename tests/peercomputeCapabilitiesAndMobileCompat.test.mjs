import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE,
  RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE,
  classifyResidentSphStorageBindingTier,
  residentSphWebGpuLimitsForAdapter
} from '../src/runtime/webgpuDeviceLimits.js';
import {
  ULG_PEERCOMPUTE_CAPABILITY_PROFILE_SCHEMA,
  adaptStudioLaunchParamsForCapabilities,
  buildUlgCapabilityProfile,
  probeUlgCapabilities,
  resetUlgCapabilityCacheForTests
} from '../src/runtime/ulgPeerComputeCapabilities.js';

function makePixel9ProCapabilities() {
  return {
    schema: 'peercompute.capabilities.v1',
    probedAt: 1_700_000_000_000,
    hardwareFingerprint: 'fp-pixel9pro-mali-g715',
    tier: 'mobile',
    environment: { kind: 'browser', browser: 'chromium', os: 'android', secureContext: true },
    cpu: { cores: 8, source: 'navigator.hardwareConcurrency' },
    memory: { deviceMemoryGiB: 8 },
    wasm: { supported: true, simd: true, threads: false },
    webgpu: {
      available: true,
      status: 'available',
      isFallbackAdapter: false,
      info: {
        vendor: 'arm',
        architecture: 'valhall',
        device: 'Mali-G715',
        description: 'ARM Mali-G715 Immortalis'
      },
      limits: {
        maxStorageBuffersPerShaderStage: 8,
        maxStorageBufferBindingSize: 134_217_728,
        maxBufferSize: 268_435_456,
        maxComputeWorkgroupStorageSize: 16_384,
        maxComputeInvocationsPerWorkgroup: 256
      },
      hasShaderF16: true,
      hasTimestampQuery: false,
      hasSubgroups: false
    }
  };
}

function makeDesktopWorkstationCapabilities() {
  return {
    schema: 'peercompute.capabilities.v1',
    probedAt: 1_700_000_000_000,
    hardwareFingerprint: 'fp-rtx-workstation',
    tier: 'workstation',
    environment: { kind: 'browser', browser: 'chromium', os: 'linux', secureContext: true },
    cpu: { cores: 24, source: 'navigator.hardwareConcurrency' },
    memory: { deviceMemoryGiB: 8 },
    wasm: { supported: true, simd: true, threads: true },
    webgpu: {
      available: true,
      status: 'available',
      isFallbackAdapter: false,
      info: {
        vendor: 'nvidia',
        architecture: 'blackwell',
        device: 'RTX 5090',
        description: 'NVIDIA GeForce RTX 5090'
      },
      limits: {
        maxStorageBuffersPerShaderStage: 16,
        maxStorageBufferBindingSize: 2_147_483_644,
        maxBufferSize: 4_294_967_296,
        maxComputeWorkgroupStorageSize: 49_152,
        maxComputeInvocationsPerWorkgroup: 1024
      },
      hasShaderF16: true,
      hasTimestampQuery: true,
      hasSubgroups: true
    }
  };
}

test('webgpuDeviceLimits classifies canonical-12+, compact-8, and blocked storage tiers honestly', () => {
  assert.equal(RESIDENT_SPH_COMPACT_STORAGE_BUFFERS_PER_STAGE, 8);
  assert.equal(RESIDENT_SPH_STORAGE_BUFFERS_PER_STAGE, 12);
  assert.equal(classifyResidentSphStorageBindingTier(16), 'canonical-12+');
  assert.equal(classifyResidentSphStorageBindingTier(12), 'canonical-12+');
  assert.equal(classifyResidentSphStorageBindingTier(10), 'compact-8');
  assert.equal(classifyResidentSphStorageBindingTier(8), 'compact-8');
  assert.equal(classifyResidentSphStorageBindingTier(6), 'blocked');

  const mobileAdapter = {
    limits: {
      maxStorageBuffersPerShaderStage: 8,
      maxStorageBufferBindingSize: 134_217_728,
      maxBufferSize: 268_435_456
    }
  };
  const mobileLimits = residentSphWebGpuLimitsForAdapter(mobileAdapter);
  assert.equal(mobileLimits.requiredLimits.maxStorageBuffersPerShaderStage, 8);
  assert.equal(mobileLimits.storageBindingTier, 'compact-8');
  assert.equal(mobileLimits.adapterLimits.maxStorageBufferBindingSize, 134_217_728);
  assert.equal(mobileLimits.requiredLimits.maxStorageBufferBindingSize, undefined);
});

test('PeerCompute capability profile detects Pixel 9 Pro 8-slot Mali-G715 and adapts iron-ice launch params cleanly', () => {
  const profile = buildUlgCapabilityProfile(makePixel9ProCapabilities());
  assert.equal(profile.schema, ULG_PEERCOMPUTE_CAPABILITY_PROFILE_SCHEMA);
  assert.equal(profile.tier, 'mobile');
  assert.equal(profile.isMobile, true);
  assert.equal(profile.compactMobileGpuMode, true);
  assert.equal(profile.webgpu.available, true);
  assert.equal(profile.webgpu.storageBindingTier, 'compact-8');
  assert.equal(profile.webgpu.maxStorageBuffersPerShaderStage, 8);
  assert.equal(profile.blockers.length, 0);
  assert.ok(profile.advisories.length >= 1);
  assert.ok(profile.recommendedMarchingCubesVertexBudgetMB <= 64);
  assert.equal(profile.labs.studio.supported, true);
  assert.equal(profile.labs.studio.mode, 'compact-8');
  assert.match(profile.summaryBadge, /COMPACT-8/);

  const ironIceParams = {
    preset: 'iron-ice-quench',
    ss: '1',
    exactEnergyLedger: '1',
    dynamicHierarchyLod: '1',
    thermalPotential: '1',
    schroederLevelChain: '1',
    schroederMaxLevel: '2',
    environmentMode: 'air',
    residentStepsPerSchedule: '64'
  };
  const adapted = adaptStudioLaunchParamsForCapabilities(ironIceParams, profile);
  assert.equal(adapted.ss, '0');
  assert.equal(adapted.exactEnergyLedger, '0');
  assert.equal(adapted.dynamicHierarchyLod, '0');
  assert.equal(adapted.thermalPotential, '0');
  assert.equal(adapted.compactStorageProfile, '1');
  assert.equal(adapted.schroederLevelChain, '0');
  assert.equal(adapted.environmentMode, 'vacuum');
  assert.ok(Number(adapted.residentStepsPerSchedule) <= 8);
  assert.ok(Number(adapted.nativeMarchingCubesVertexRowsByteBudget) <= 64 * 1024 * 1024);
});

test('PeerCompute capability profile preserves full canonical 12+ desktop Studio launch params untouched', () => {
  const profile = buildUlgCapabilityProfile(makeDesktopWorkstationCapabilities());
  assert.equal(profile.compactMobileGpuMode, false);
  assert.equal(profile.webgpu.storageBindingTier, 'canonical-12+');
  assert.equal(profile.labs.studio.mode, 'full');
  assert.equal(profile.blockers.length, 0);

  const ironIceParams = {
    preset: 'iron-ice-quench',
    ss: '1',
    exactEnergyLedger: '1',
    dynamicHierarchyLod: '1',
    residentStepsPerSchedule: '64'
  };
  const adapted = adaptStudioLaunchParamsForCapabilities(ironIceParams, profile);
  assert.deepEqual(adapted, ironIceParams);
});

test('probeUlgCapabilities is strictly read-only and never calls adapter.requestDevice()', async () => {
  resetUlgCapabilityCacheForTests();
  let requestDeviceCalls = 0;
  const fakeScope = {
    location: { search: '' },
    navigator: {
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpu: {
        async requestAdapter() {
          return {
            isFallbackAdapter: false,
            info: { vendor: 'arm', device: 'Mali-G715' },
            features: new Set(['shader-f16']),
            limits: {
              maxStorageBuffersPerShaderStage: 8,
              maxStorageBufferBindingSize: 134_217_728,
              maxBufferSize: 268_435_456,
              maxComputeWorkgroupStorageSize: 16_384,
              maxComputeInvocationsPerWorkgroup: 256
            },
            async requestDevice() {
              requestDeviceCalls += 1;
              throw new Error('probeUlgCapabilities must NEVER allocate a GPUDevice');
            }
          };
        }
      }
    }
  };
  const profile = await probeUlgCapabilities({ scope: fakeScope, force: true, includeWebGL: false });
  assert.equal(requestDeviceCalls, 0);
  assert.equal(profile.webgpu.available, true);
  assert.equal(profile.webgpu.storageBindingTier, 'compact-8');
  assert.equal(profile.compactMobileGpuMode, true);
  resetUlgCapabilityCacheForTests();
});

/**
 * @file ulgMothraAdmissionBridge.js
 * @brief Live MoThRA Portable Policy WASM Admission & Cellular-Automata Slab Migration
 *        Bridge for ULG 3D MPM Spatial Slabs.
 *
 * Imports the real `@tsotchkecorp/mothra` PeerCompute-MoThRA SDK
 * (`/Users/tyr/Desktop/mothra/packages/peercompute-mothra/src/index.mjs`) loading
 * the compiled freestanding WASM binary
 * (`/Users/tyr/Desktop/mothra/packages/peercompute-mothra/wasm/mothra_portable_policy.wasm`).
 *
 * Provides:
 *   1. Exact ULG MPM slab VRAM + WebGPU max-storage-buffer footprint estimation
 *   2. Fail-closed tile admission via live `mothra_wasm_admit_tile` (`admitTileWithWasm`)
 *   3. Cellular-Automata thermal/pressure slab migration scoring via live
 *      `mothra_wasm_ca_edge_conductance`, `mothra_wasm_ca_migration_potential`,
 *      and `mothra_wasm_ca_should_migrate`.
 */

import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveSiblingPath(envVar, relativeCandidates, fallbackRel) {
  if (envVar && process.env[envVar]) {
    const envPath = path.resolve(process.env[envVar]);
    if (fsSync.existsSync(envPath)) return envPath;
  }
  const parentHops = ['../..', '../../..', '../../../..', '../../../../..'];
  for (const hop of parentHops) {
    for (const rel of relativeCandidates) {
      const candidate = path.resolve(__dirname, hop, rel);
      if (fsSync.existsSync(candidate)) return candidate;
    }
  }
  return path.resolve(__dirname, fallbackRel);
}

const RESOLVED_MOTHRA_INDEX_PATH = resolveSiblingPath(
  'ULG_MOTHRA_INDEX_PATH',
  ['mothra/packages/peercompute-mothra/src/index.mjs'],
  '../../../../../mothra/packages/peercompute-mothra/src/index.mjs'
);

const RESOLVED_MOTHRA_WASM_PATH = resolveSiblingPath(
  'ULG_MOTHRA_WASM_PATH',
  ['mothra/packages/peercompute-mothra/wasm/mothra_portable_policy.wasm'],
  '../../../../../mothra/packages/peercompute-mothra/wasm/mothra_portable_policy.wasm'
);

const mothraSdk = await import(pathToFileURL(RESOLVED_MOTHRA_INDEX_PATH).href);

export const {
  loadMothraPolicyWasm,
  admitTileWithWasm,
  decodeBlockMask,
  MOTHRA_BLOCK_BITS,
  peerCapabilitiesFromWebGPU,
  reconcileCrdtTileReceipts,
} = mothraSdk;

export const DEFAULT_MOTHRA_WASM_URL = pathToFileURL(RESOLVED_MOTHRA_WASM_PATH);

let cachedMothraWasmPromise = null;

/**
 * Load and cache the compiled `mothra_portable_policy.wasm` module.
 */
export async function loadUlgMothraWasm(source = DEFAULT_MOTHRA_WASM_URL) {
  if (source === DEFAULT_MOTHRA_WASM_URL && cachedMothraWasmPromise) {
    return cachedMothraWasmPromise;
  }
  const promise = loadMothraPolicyWasm(source).catch((err) => {
    if (source === DEFAULT_MOTHRA_WASM_URL && cachedMothraWasmPromise === promise) {
      cachedMothraWasmPromise = null;
    }
    throw err;
  });
  if (source === DEFAULT_MOTHRA_WASM_URL) {
    cachedMothraWasmPromise = promise;
  }
  return promise;
}

const ALLOWED_PRECISIONS = new Set(['f32', 'f64', 'sf64']);
const U64_MAX = 0xFFFFFFFFFFFFFFFFn;
const U32_MAX = 0xFFFFFFFF;

function toSafeU64BigInt(value) {
  if (typeof value === 'bigint') {
    return value >= 0n && value <= U64_MAX ? value : null;
  }
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null;
  }
  return null;
}

function isValidU32(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= U32_MAX;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Estimate GPU VRAM and largest single WebGPU storage buffer byte footprint for
 * a ULG 3D MPM spatial slab (particles + Eulerian grid + ghost halos + UnifiedMatRow table).
 */
export function estimateUlgMpmSlabFootprint({
  nx,
  ny,
  nz,
  numParticles,
  precision = 'f32',
  ghostWidth = 2,
  numMaterials = 64,
} = {}) {
  if (
    !Number.isInteger(nx) || nx <= 0 ||
    !Number.isInteger(ny) || ny <= 0 ||
    !Number.isInteger(nz) || nz <= 0 ||
    !Number.isInteger(numParticles) || numParticles < 0
  ) {
    throw new RangeError('[ulgMothraAdmissionBridge] Invalid slab dimensions or particle count');
  }
  if (!Number.isInteger(ghostWidth) || ghostWidth < 0) {
    throw new RangeError(`[ulgMothraAdmissionBridge] Invalid ghostWidth: ${ghostWidth}`);
  }
  if (!Number.isInteger(numMaterials) || numMaterials < 0) {
    throw new RangeError(`[ulgMothraAdmissionBridge] Invalid numMaterials: ${numMaterials}`);
  }
  if (typeof precision !== 'string' || !ALLOWED_PRECISIONS.has(precision)) {
    throw new RangeError(`[ulgMothraAdmissionBridge] Invalid precision: ${precision} (expected 'f32', 'f64', or 'sf64')`);
  }
  const bytesPerScalar = precision === 'sf64' || precision === 'f64' ? 8 : 4;
  /* Per particle: pos(3) + vel(3) + C(9) + F(9) + J/mass/vol/T/enthalpy/matId(8) = 32 scalars */
  const particleBufferBytes = numParticles * 32 * bytesPerScalar;
  /* Per grid node (with X ghost layers): mass + momentum(3) + force(3) + enthalpy = 8 scalars */
  const gridCells = (nx + 2 * ghostWidth) * ny * nz;
  const gridBufferBytes = gridCells * 8 * bytesPerScalar;
  /* Halo staging buffers (west + east faces, 5 f64 fields per cell) */
  const haloBufferBytes = 2 * ghostWidth * ny * nz * 5 * 8;
  /* UnifiedMatRow table: 128 bytes per material */
  const matTableBytes = numMaterials * 128;

  const requiredBufferBytes = Math.max(particleBufferBytes, gridBufferBytes, haloBufferBytes, matTableBytes);
  const requiredVramBytes = particleBufferBytes + gridBufferBytes + haloBufferBytes + matTableBytes;
  if (!Number.isSafeInteger(requiredBufferBytes) || !Number.isSafeInteger(requiredVramBytes)) {
    throw new RangeError('[ulgMothraAdmissionBridge] Computed slab footprint exceeds MAX_SAFE_INTEGER');
  }

  return {
    particleBufferBytes,
    gridBufferBytes,
    haloBufferBytes,
    matTableBytes,
    requiredBufferBytes,
    requiredVramBytes,
    slabMb: requiredVramBytes / (1024 * 1024),
  };
}

/**
 * Admit or reject a ULG MPM slab on a PeerCompute node via live compiled
 * `mothra_wasm_admit_tile`. Fail-closed: `admitted === true` iff `wasm_block_mask === 0`.
 */
export function admitUlgMpmSlab(wasm, slab, peer, options = {}) {
  if (!wasm || typeof wasm.admitTileRaw !== 'function') {
    throw new TypeError('[ulgMothraAdmissionBridge] Loaded MoThRA WASM instance is required');
  }
  const footprint =
    slab.required_vram_bytes !== undefined && slab.required_buffer_bytes !== undefined
      ? {
          requiredVramBytes: slab.required_vram_bytes,
          requiredBufferBytes: slab.required_buffer_bytes,
          slabMb: slab.required_vram_bytes / (1024 * 1024),
        }
      : estimateUlgMpmSlabFootprint(slab);

  const tile = {
    tile_id: String(slab.tileId ?? slab.tile_id ?? 'ulg-mpm-slab-0'),
    model_family: String(slab.modelFamily ?? slab.model_family ?? 'ulg-mpm-3d'),
    required_vram_bytes: footprint.requiredVramBytes,
    required_buffer_bytes: footprint.requiredBufferBytes,
  };

  const rawVramBudget = peer.vramBudgetBytes ?? peer.vram_budget_bytes;
  const rawVramUsed = peer.vramUsedBytes ?? peer.vram_used_bytes ?? 0;
  let effectiveVramBudget = rawVramBudget;
  if (rawVramUsed !== 0) {
    if (
      typeof rawVramBudget !== 'number' || !Number.isFinite(rawVramBudget) || rawVramBudget < 0 ||
      typeof rawVramUsed !== 'number' || !Number.isFinite(rawVramUsed) || rawVramUsed < 0
    ) {
      effectiveVramBudget = Number.NaN;
    } else {
      effectiveVramBudget = Math.max(0, Math.floor(rawVramBudget - rawVramUsed));
    }
  }

  const normalizedPeer = {
    peer_id: String(peer.peerId ?? peer.peer_id ?? 'peer-0'),
    vram_budget_bytes: effectiveVramBudget,
    host_ram_budget_bytes: peer.hostRamBudgetBytes ?? peer.host_ram_budget_bytes ?? 0,
    max_buffer_bytes: peer.maxBufferBytes ?? peer.max_buffer_bytes,
  };

  const verdict = admitTileWithWasm(wasm, tile, normalizedPeer, options);
  return {
    ...verdict,
    decodedReasons: decodeBlockMask(verdict.wasm_block_mask),
    footprint,
    tile,
    peer: normalizedPeer,
  };
}

/**
 * Compute live MoThRA Cellular-Automata link conductance, Lyapunov reaction-diffusion
 * migration potential, and hysteresis-gated migration verdict in WASM.
 */
export function evaluateSlabMigrationCA(wasm, {
  linkTierWeight = 1.0,
  bwMbps = 2500.0,
  rttMs = 2.5,
  srcPressure,
  dstPressure,
  coactAffinity = 0.25,
  srcGravity = 1.0,
  dstGravity = 2.0,
  slabBytes,
  dstHeadroomBytes,
  deltaPressure = 0.12,
  maxPressure = 0.90,
  hysteresis = 0.08,
  dstOnline = true,
  cooldownTicks = 0,
  alpha = 1.0,
  beta = 0.35,
  gamma = 0.25,
  delta = 0.15,
} = {}) {
  if (
    !wasm ||
    typeof wasm.caEdgeConductanceRaw !== 'function' ||
    typeof wasm.caMigrationPotentialRaw !== 'function' ||
    typeof wasm.caShouldMigrateRaw !== 'function'
  ) {
    throw new TypeError('[ulgMothraAdmissionBridge] Loaded MoThRA WASM with CA exports is required');
  }

  const slabBytesU64 = toSafeU64BigInt(slabBytes);
  const dstHeadroomBytesU64 = toSafeU64BigInt(dstHeadroomBytes);
  if (slabBytesU64 === null || dstHeadroomBytesU64 === null) {
    return {
      conductance: 0.0,
      migrationPotential: 0.0,
      shouldMigrate: false,
      rawShouldMigrate: 0,
      slabMb: 0.0,
      reason: 'invalid-u64-arg',
    };
  }

  const slabMb = Number(slabBytesU64) / (1024 * 1024);

  if (!isValidU32(cooldownTicks)) {
    return {
      conductance: 0.0,
      migrationPotential: 0.0,
      shouldMigrate: false,
      rawShouldMigrate: 0,
      slabMb,
      reason: 'invalid-u32-arg',
    };
  }

  if (
    !isFiniteNumber(linkTierWeight) ||
    !isFiniteNumber(bwMbps) ||
    !isFiniteNumber(rttMs) ||
    !isFiniteNumber(srcPressure) ||
    !isFiniteNumber(dstPressure) ||
    !isFiniteNumber(coactAffinity) ||
    !isFiniteNumber(srcGravity) ||
    !isFiniteNumber(dstGravity) ||
    !isFiniteNumber(deltaPressure) ||
    !isFiniteNumber(maxPressure) ||
    !isFiniteNumber(hysteresis) ||
    !isFiniteNumber(alpha) ||
    !isFiniteNumber(beta) ||
    !isFiniteNumber(gamma) ||
    !isFiniteNumber(delta)
  ) {
    return {
      conductance: 0.0,
      migrationPotential: 0.0,
      shouldMigrate: false,
      rawShouldMigrate: 0,
      slabMb,
      reason: 'invalid-float-arg',
    };
  }

  const conductance = wasm.caEdgeConductanceRaw(linkTierWeight, bwMbps, rttMs);
  const migrationPotential = wasm.caMigrationPotentialRaw(
    srcPressure,
    dstPressure,
    coactAffinity,
    srcGravity,
    dstGravity,
    slabMb,
    bwMbps,
    alpha,
    beta,
    gamma,
    delta
  );
  if (!Number.isFinite(conductance) || !Number.isFinite(migrationPotential)) {
    return {
      conductance: Number.isFinite(conductance) ? conductance : 0.0,
      migrationPotential: Number.isFinite(migrationPotential) ? migrationPotential : 0.0,
      shouldMigrate: false,
      rawShouldMigrate: 0,
      slabMb,
      reason: 'non-finite-ca-output',
    };
  }
  const rawShouldMigrate = wasm.caShouldMigrateRaw(
    migrationPotential,
    hysteresis,
    dstOnline ? 1 : 0,
    cooldownTicks,
    slabBytesU64,
    dstHeadroomBytesU64,
    dstPressure,
    deltaPressure,
    maxPressure
  );

  return {
    conductance,
    migrationPotential,
    shouldMigrate: rawShouldMigrate === 1,
    rawShouldMigrate,
    slabMb,
  };
}

/**
 * Map ULG physical thermal/pressure load imbalance between source and destination
 * nodes through MoThRA WASM admission + CA migration decision.
 */
export function planThermalPressureSlabMigration(wasm, {
  slab,
  srcNode,
  dstNode,
  link = {},
  policy = {},
} = {}) {
  if (!srcNode || typeof srcNode !== 'object' || !dstNode || typeof dstNode !== 'object') {
    throw new TypeError('[ulgMothraAdmissionBridge] srcNode and dstNode objects are required');
  }
  const admission = admitUlgMpmSlab(wasm, slab, dstNode);

  /* Normalized physical pressure combines thermal load T/T_limit and mechanical/compute pressure */
  const computeNodePressure = (node) => {
    const tVal = node.temperatureK ?? 300.0;
    const tLim = node.thermalLimitK ?? 1000.0;
    const sVal = node.stressPa ?? 0.0;
    const sLim = node.yieldLimitPa ?? 1e9;
    const qRatio = node.computeLoad ?? 0.0;
    if (
      !isFiniteNumber(tVal) || !isFiniteNumber(tLim) ||
      !isFiniteNumber(sVal) || !isFiniteNumber(sLim) ||
      !isFiniteNumber(qRatio)
    ) {
      return Number.NaN;
    }
    const tRatio = tVal / Math.max(tLim, 1.0);
    const pRatio = sVal / Math.max(sLim, 1.0);
    return Math.max(0.0, 0.5 * tRatio + 0.3 * pRatio + 0.2 * qRatio);
  };

  const srcPressure = srcNode.pressure ?? computeNodePressure(srcNode);
  const dstPressure = dstNode.pressure ?? computeNodePressure(dstNode);
  const slabBytes = admission.footprint.requiredVramBytes;

  let dstHeadroomBytes;
  if (dstNode.vramHeadroomBytes !== undefined) {
    dstHeadroomBytes = dstNode.vramHeadroomBytes;
  } else {
    const budget = dstNode.vramBudgetBytes ?? dstNode.vram_budget_bytes;
    const used = dstNode.vramUsedBytes ?? 0;
    const budgetValid = isFiniteNumber(budget) && budget >= 0;
    const usedValid = isFiniteNumber(used) && used >= 0;
    if (!budgetValid || !usedValid || used > budget) {
      dstHeadroomBytes = 0;
    } else {
      dstHeadroomBytes = Math.floor(budget - used);
    }
  }

  const ca = evaluateSlabMigrationCA(wasm, {
    linkTierWeight: link.tierWeight ?? 1.0,
    bwMbps: link.bwMbps ?? 2500.0,
    rttMs: link.rttMs ?? 2.0,
    srcPressure,
    dstPressure,
    coactAffinity: policy.coactAffinity ?? 0.2,
    srcGravity: srcNode.gravity ?? 1.0,
    dstGravity: dstNode.gravity ?? 2.5,
    slabBytes,
    dstHeadroomBytes,
    deltaPressure: policy.deltaPressure ?? 0.12,
    maxPressure: policy.maxPressure ?? 0.90,
    hysteresis: policy.hysteresis ?? 0.08,
    dstOnline: dstNode.online !== false,
    cooldownTicks: dstNode.cooldownTicks ?? 0,
    alpha: policy.alpha ?? 1.0,
    beta: policy.beta ?? 0.35,
    gamma: policy.gamma ?? 0.25,
    delta: policy.delta ?? 0.15,
  });

  return {
    admittedOnDst: admission.admitted,
    admission,
    srcPressure,
    dstPressure,
    ca,
    migrateApproved: Boolean(admission.admitted && ca.shouldMigrate),
  };
}

/**
 * @file ulgClusterOffloadBridge.js
 * @brief ULG 2.0 Automatic Browser-WASM vs. MoThRA / `computer_mesh` Cluster
 *        Offload Router over authenticated `ulg.world.v2` Protobuf capsules.
 *
 * Routing policy (strict, fail-closed):
 *   1. MoonLab quantum circuits:
 *      - `numQubits <= 26` AND within local browser WASM/WebGPU budget
 *        -> `'local-browser-wasm'` (exact `16 * 2^numQubits` complex128 footprint)
 *      - `numQubits > 26` (dense `> 1 GiB` or TN/MPS circuit)
 *        -> `'cluster-mothra-offload'` via authenticated `ulg.world.v2` capsule
 *   2. Periodic DFT k-mesh sweeps:
 *      - `atomCount <= 16 && kPointCount <= 64 && ecutEv <= 600` AND fits local budget
 *        -> `'local-browser-wasm'`
 *      - Large k-mesh sweeps (`atomCount > 16 || kPointCount > 64 || ecutEv > 600`)
 *        -> `'cluster-mothra-offload'` partitioned across k-point bands
 *   3. Distributed MPM / Continuum particle partitions:
 *      - Admitted through live compiled `mothra_portable_policy.wasm` via
 *        `ulgMothraAdmissionBridge.js` (`admitUlgMpmSlab`, `evaluateSlabMigrationCA`)
 *      - Fail-closed budget enforcement: if NO local or cluster node passes live
 *        `mothra_wasm_admit_tile === 0`, the route returns `admitted: false` and
 *        never silently overflows VRAM or WebGPU max-storage-buffer limits.
 */

import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  admitUlgMpmSlab,
  decodeBlockMask,
  estimateUlgMpmSlabFootprint,
  evaluateSlabMigrationCA,
  loadUlgMothraWasm
} from './ulgMothraAdmissionBridge.js';

export const ULG_CLUSTER_OFFLOAD_SCHEMA = 'ulg2.cluster-offload-decision.v1';
export const ULG2_WORLD_SCHEMA = 'ulg.world.v2';
export const ULG2_WORLD_ABI_VERSION = 0x00020000;
export const ULG2_WORLD_ABI_FINGERPRINT = 'ulg-world-v2:abi2h32s6a16';

export const LOCAL_MOONLAB_MAX_QUBITS = 26;
export const LOCAL_DFT_MAX_ATOMS = 16;
export const LOCAL_DFT_MAX_KPOINTS = 64;
export const LOCAL_DFT_MAX_ECUT_EV = 600;

export const DEFAULT_LOCAL_BROWSER_CAPS = Object.freeze({
  peerId: 'browser-wasm-local',
  vramBudgetBytes: 2 * 1024 * 1024 * 1024,      // 2 GiB WebGPU adapter budget
  hostRamBudgetBytes: 4 * 1024 * 1024 * 1024,   // 4 GiB browser WASM heap ceiling
  maxBufferBytes: 1 * 1024 * 1024 * 1024        // 1 GiB maxStorageBufferBindingSize
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveComputerMeshNodesPath() {
  if (process.env.COMPUTER_MESH_NODES_PATH) {
    const p = path.resolve(process.env.COMPUTER_MESH_NODES_PATH);
    if (fsSync.existsSync(p)) return p;
  }
  if (process.env.COMPUTER_MESH_ROOT) {
    const p = path.resolve(process.env.COMPUTER_MESH_ROOT, 'nodes.json');
    if (fsSync.existsSync(p)) return p;
  }
  for (const hop of ['../..', '../../..', '../../../..', '../../../../..']) {
    const candidate = path.resolve(__dirname, hop, 'computer_mesh/nodes.json');
    if (fsSync.existsSync(candidate)) return candidate;
  }
  return path.resolve(__dirname, '../../../../../computer_mesh/nodes.json');
}

export const DEFAULT_COMPUTER_MESH_NODES_PATH = resolveComputerMeshNodesPath();

/* ── Strict ulg.world.v2 Protobuf Capsule Codec (matching ulg_world_v2.proto) ── */

function encodeVarint(val) {
  let n = typeof val === 'bigint' ? val : BigInt(val);
  if (n < 0n) throw new RangeError('Protobuf varint must be >= 0');
  const out = [];
  while (n >= 0x80n) {
    out.push(Number((n & 0x7fn) | 0x80n));
    n >>= 7n;
  }
  out.push(Number(n));
  return Uint8Array.from(out);
}

function decodeVarint(buf, offset) {
  let result = 0n;
  let shift = 0n;
  let pos = offset;
  while (pos < buf.length) {
    const b = buf[pos++];
    result |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) return { value: result, nextOffset: pos };
    shift += 7n;
    if (shift > 63n) throw new Error('Malformed protobuf varint');
  }
  throw new Error('Truncated protobuf varint');
}

function concatBytes(parts) {
  let len = 0;
  for (const p of parts) len += p.byteLength;
  const out = new Uint8Array(len);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.byteLength;
  }
  return out;
}

function fieldVarint(num, val) {
  return concatBytes([encodeVarint((BigInt(num) << 3n) | 0n), encodeVarint(val)]);
}

function fieldDouble(num, val) {
  const b = new ArrayBuffer(8);
  new DataView(b).setFloat64(0, Number(val), true);
  return concatBytes([encodeVarint((BigInt(num) << 3n) | 1n), new Uint8Array(b)]);
}

function fieldBytes(num, bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return concatBytes([encodeVarint((BigInt(num) << 3n) | 2n), encodeVarint(u8.byteLength), u8]);
}

function fieldString(num, s) {
  return fieldBytes(num, new TextEncoder().encode(String(s)));
}

/**
 * Serialize an offload workload envelope as a verified `ulg.world.v2` Protobuf
 * wire capsule (matching `ulg-core/sdk/ulg_world_v2.proto`, fields 1..21).
 */
export function encodeOffloadWorldV2Capsule(payload = {}) {
  const step = BigInt(payload.step ?? 0);
  const simTimeS = Number(payload.simTimeS ?? 0.0);
  if (!Number.isFinite(simTimeS)) {
    throw new RangeError(`[ulgClusterOffloadBridge] Non-finite simTimeS: ${payload.simTimeS}`);
  }
  const particleCount = Number(payload.particleCount ?? 0) >>> 0;
  const materialCount = Number(payload.materialCount ?? 0) >>> 0;
  const metaBytes = new TextEncoder().encode(JSON.stringify(payload.metadata || payload));
  const stateSha256 = crypto.createHash('sha256').update(metaBytes).digest('hex');

  const body = concatBytes([
    fieldVarint(1, ULG2_WORLD_ABI_VERSION),
    fieldString(2, ULG2_WORLD_ABI_FINGERPRINT),
    fieldVarint(3, step),
    fieldDouble(4, simTimeS),
    fieldVarint(5, particleCount),
    fieldVarint(6, materialCount),
    fieldString(19, stateSha256),
    fieldBytes(20, metaBytes)
  ]);
  const envelopeSha256 = new Uint8Array(crypto.createHash('sha256').update(body).digest());
  const wireBytes = concatBytes([body, fieldBytes(21, envelopeSha256)]);

  return {
    schema: ULG2_WORLD_SCHEMA,
    abiVersion: ULG2_WORLD_ABI_VERSION,
    abiFingerprint: ULG2_WORLD_ABI_FINGERPRINT,
    stateSha256,
    envelopeSha256Hex: Buffer.from(envelopeSha256).toString('hex'),
    byteLength: wireBytes.byteLength,
    wireBytes
  };
}

const EXPECTED_WIRE_TYPE_BY_FIELD = Object.freeze({
  1: 0,  // uint32 abi_version
  2: 2,  // string abi_fingerprint
  3: 0,  // uint64 step
  4: 1,  // double sim_time_s
  5: 0,  // uint32 particle_count
  6: 0,  // uint32 material_count
  7: 2,  // repeated double pos_x [packed]
  8: 2,  // repeated double pos_y [packed]
  9: 2,  // repeated double pos_z [packed]
  10: 2, // repeated double vel_x [packed]
  11: 2, // repeated double vel_y [packed]
  12: 2, // repeated double vel_z [packed]
  13: 2, // repeated double mass [packed]
  14: 2, // repeated double enthalpy [packed]
  15: 2, // repeated double temperature [packed]
  16: 2, // repeated double J [packed]
  17: 2, // repeated uint32 material_id [packed]
  18: 2, // repeated double apic_c [packed]
  19: 2, // string state_sha256
  20: 2, // bytes materials_blob
  21: 2  // bytes envelope_sha256
});

function hasRawBinaryControlBytes(u8) {
  for (let i = 0; i < u8.byteLength; i++) {
    const b = u8[i];
    if (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) {
      return true;
    }
  }
  return false;
}

/**
 * Decode and cryptographically verify a `ulg.world.v2` Protobuf offload capsule.
 */
export function decodeOffloadWorldV2Capsule(wireBytes, options = {}) {
  const requireJsonMetadata = Boolean(options?.requireJsonMetadata);
  const buf = wireBytes instanceof Uint8Array ? wireBytes : new Uint8Array(wireBytes);
  if (buf.byteLength === 0) {
    throw new Error('[ulgClusterOffloadBridge] Empty ulg.world.v2 protobuf capsule');
  }
  const dec = new TextDecoder('utf-8', { fatal: true });
  let pos = 0;
  let envStart = -1;
  let seenEnvelope = false;
  let seenStateSha256 = false;
  let seenMaterialsBlob = false;
  const seenFields = new Set();
  const rawSoaChunks = [];
  const out = {
    schema: ULG2_WORLD_SCHEMA,
    abiVersion: 0,
    abiFingerprint: '',
    step: 0n,
    simTimeS: 0,
    particleCount: 0,
    materialCount: 0,
    stateSha256: '',
    materialsBlob: new Uint8Array(0),
    metadata: null,
    envelopeSha256Hex: null
  };
  let envBytes = null;

  while (pos < buf.byteLength) {
    if (seenEnvelope) {
      throw new Error('[ulgClusterOffloadBridge] Trailing fields/bytes after envelope_sha256 (field 21) are forbidden');
    }
    const start = pos;
    const tag = decodeVarint(buf, pos);
    pos = tag.nextOffset;
    const fieldNumBig = tag.value >> 3n;
    if (fieldNumBig < 1n || fieldNumBig > 21n) {
      throw new Error(`[ulgClusterOffloadBridge] Unknown ulg.world.v2 protobuf field ${fieldNumBig}`);
    }
    const fieldNum = Number(fieldNumBig);
    const wireType = Number(tag.value & 7n);
    const expectedWireType = EXPECTED_WIRE_TYPE_BY_FIELD[fieldNum];
    if (expectedWireType === undefined || wireType !== expectedWireType) {
      throw new Error(
        `[ulgClusterOffloadBridge] Invalid wireType=${wireType} for field ${fieldNum} (expected ${expectedWireType})`
      );
    }
    if (seenFields.has(fieldNum)) {
      throw new Error(`[ulgClusterOffloadBridge] Duplicate ulg.world.v2 protobuf field ${fieldNum} forbidden`);
    }
    seenFields.add(fieldNum);

    if (wireType === 0) {
      const v = decodeVarint(buf, pos);
      pos = v.nextOffset;
      if (fieldNum === 1) out.abiVersion = Number(v.value) >>> 0;
      else if (fieldNum === 3) out.step = v.value;
      else if (fieldNum === 5) out.particleCount = Number(v.value) >>> 0;
      else if (fieldNum === 6) out.materialCount = Number(v.value) >>> 0;
    } else if (wireType === 1) {
      if (pos + 8 > buf.byteLength) throw new Error('Truncated fixed64');
      if (fieldNum === 4) out.simTimeS = new DataView(buf.buffer, buf.byteOffset + pos, 8).getFloat64(0, true);
      pos += 8;
    } else if (wireType === 2) {
      const lenRes = decodeVarint(buf, pos);
      const len = Number(lenRes.value);
      pos = lenRes.nextOffset;
      if (!Number.isSafeInteger(len) || len < 0 || pos + len > buf.byteLength) {
        throw new Error(`Truncated field ${fieldNum}`);
      }
      const slice = buf.subarray(pos, pos + len);
      pos += len;
      if (fieldNum === 2) {
        out.abiFingerprint = dec.decode(slice);
      } else if (fieldNum === 19) {
        seenStateSha256 = true;
        out.stateSha256 = dec.decode(slice);
      } else if (fieldNum === 20) {
        seenMaterialsBlob = true;
        out.materialsBlob = Uint8Array.from(slice);
      } else if (fieldNum === 21) {
        seenEnvelope = true;
        envStart = start;
        envBytes = Uint8Array.from(slice);
        out.envelopeSha256Hex = Buffer.from(slice).toString('hex');
      } else if (fieldNum >= 7 && fieldNum <= 18) {
        if (fieldNum !== 17 && slice.byteLength % 8 !== 0) {
          throw new Error(`[ulgClusterOffloadBridge] Malformed packed double field ${fieldNum}`);
        }
        rawSoaChunks.push(buf.subarray(start, pos));
      }
    }
  }

  if (out.abiVersion !== ULG2_WORLD_ABI_VERSION || out.abiFingerprint !== ULG2_WORLD_ABI_FINGERPRINT) {
    throw new Error('[ulgClusterOffloadBridge] ABI header mismatch');
  }
  if (!seenEnvelope || !envBytes || envBytes.byteLength !== 32 || envStart < 0) {
    throw new Error('[ulgClusterOffloadBridge] Missing envelope_sha256');
  }
  const expected = crypto.createHash('sha256').update(buf.subarray(0, envStart)).digest();
  if (!crypto.timingSafeEqual(expected, Buffer.from(envBytes))) {
    throw new Error('[ulgClusterOffloadBridge] envelope_sha256 tamper detected');
  }
  if (!Number.isFinite(out.simTimeS)) {
    throw new Error(`[ulgClusterOffloadBridge] Non-finite sim_time_s: ${out.simTimeS}`);
  }

  // Verify state_sha256 (field 19) against hashed state payload (SoA chunks + materials_blob)
  if (seenStateSha256) {
    if (typeof out.stateSha256 !== 'string' || !/^[0-9a-f]{64}$/i.test(out.stateSha256)) {
      throw new Error('[ulgClusterOffloadBridge] Malformed state_sha256 (field 19)');
    }
    const statePayload = rawSoaChunks.length > 0
      ? concatBytes([...rawSoaChunks, out.materialsBlob])
      : out.materialsBlob;
    const expectedStateSha = crypto.createHash('sha256').update(statePayload).digest('hex');
    if (
      !crypto.timingSafeEqual(
        Buffer.from(out.stateSha256.toLowerCase(), 'utf8'),
        Buffer.from(expectedStateSha, 'utf8')
      )
    ) {
      throw new Error('[ulgClusterOffloadBridge] state_sha256 mismatch');
    }
  }

  // Decode field 20 metadata: preserve raw binary materials_blob (non-UTF-8 / binary C structs),
  // but fail closed on corrupt/invalid JSON whenever JSON-encoded (or required).
  if (seenMaterialsBlob && out.materialsBlob.byteLength > 0) {
    let text = null;
    try {
      text = dec.decode(out.materialsBlob);
    } catch {
      if (requireJsonMetadata) {
        throw new Error('[ulgClusterOffloadBridge] Expected UTF-8 JSON metadata in field 20');
      }
      out.metadata = null;
    }
    if (text !== null) {
      const trimmed = text.trim();
      const looksJsonEncoded =
        trimmed.startsWith('{') ||
        trimmed.startsWith('[') ||
        !hasRawBinaryControlBytes(out.materialsBlob);
      if (looksJsonEncoded || requireJsonMetadata) {
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch (err) {
          throw new Error(`[ulgClusterOffloadBridge] Invalid JSON metadata in field 20: ${err.message}`);
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('[ulgClusterOffloadBridge] JSON metadata in field 20 must be an object');
        }
        out.metadata = parsed;
      } else {
        out.metadata = null;
      }
    }
  } else if (requireJsonMetadata) {
    throw new Error('[ulgClusterOffloadBridge] Missing JSON metadata in field 20');
  }

  if (out.metadata !== null && !seenStateSha256) {
    throw new Error('[ulgClusterOffloadBridge] Missing state_sha256 (field 19) for JSON metadata capsule');
  }

  return out;
}

/* ── Workload Footprint Estimators ─────────────────────────────────────────── */

/**
 * Exact footprint estimator for MoonLab quantum circuits:
 *   - dense statevector: `16 * 2^numQubits` bytes (complex128)
 *   - MPS / tensor-network (`method: 'mps'` or `'tn'`): `16 * numQubits * bondDim^2 * 2` bytes
 */
export function estimateMoonlabWorkloadFootprint({
  numQubits,
  method = 'auto',
  bondDim = 64
} = {}) {
  if (!Number.isInteger(numQubits) || numQubits < 1 || numQubits > 4096) {
    throw new RangeError(`[ulgClusterOffloadBridge] Invalid numQubits: ${numQubits}`);
  }
  const effectiveMethod = method === 'auto'
    ? (numQubits <= 34 ? 'statevector' : 'mps')
    : String(method).toLowerCase();

  let requiredVramBytes;
  if (effectiveMethod === 'mps' || effectiveMethod === 'tn') {
    if (typeof bondDim !== 'number' || !Number.isSafeInteger(bondDim) || bondDim < 2) {
      throw new RangeError(`[ulgClusterOffloadBridge] Invalid bondDim: ${bondDim}`);
    }
    requiredVramBytes = 16 * numQubits * bondDim * bondDim * 2;
    if (!Number.isSafeInteger(requiredVramBytes)) {
      throw new RangeError('[ulgClusterOffloadBridge] Computed MPS footprint exceeds MAX_SAFE_INTEGER');
    }
  } else {
    if (numQubits > 42) {
      return {
        method: effectiveMethod,
        numQubits,
        requiredVramBytes: Number.MAX_SAFE_INTEGER,
        requiredBufferBytes: Number.MAX_SAFE_INTEGER,
        exceedsDenseLimit: true
      };
    }
    requiredVramBytes = 16 * (2 ** numQubits);
  }
  return {
    method: effectiveMethod,
    numQubits,
    requiredVramBytes,
    requiredBufferBytes: requiredVramBytes,
    exceedsDenseLimit: false
  };
}

/**
 * Footprint estimator for periodic plane-wave / Kohn-Sham DFT k-mesh sweeps.
 */
export function estimatePeriodicDftWorkloadFootprint({
  atomCount = 2,
  kPointCount = 8,
  ecutEv = 400,
  bandsPerAtom = 6,
  spinPolarized = false
} = {}) {
  if (!Number.isInteger(atomCount) || atomCount < 1 || !Number.isInteger(kPointCount) || kPointCount < 1) {
    throw new RangeError('[ulgClusterOffloadBridge] Invalid DFT atomCount or kPointCount');
  }
  if (typeof ecutEv !== 'number' || !Number.isFinite(ecutEv) || ecutEv <= 0) {
    throw new RangeError(`[ulgClusterOffloadBridge] Invalid DFT ecutEv: ${ecutEv}`);
  }
  if (typeof bandsPerAtom !== 'number' || !Number.isSafeInteger(bandsPerAtom) || bandsPerAtom < 1) {
    throw new RangeError(`[ulgClusterOffloadBridge] Invalid DFT bandsPerAtom: ${bandsPerAtom}`);
  }
  const spinFactor = spinPolarized ? 2 : 1;
  // Plane waves scale as (E_cut)^{3/2} * V_cell (~15 A^3/atom -> ~24 G-vectors/atom at 400 eV)
  const nPw = Math.max(64, Math.round(atomCount * 24 * ((Math.max(50, ecutEv) / 400) ** 1.5)));
  const nBands = Math.max(4, atomCount * bandsPerAtom);
  // Complex128 wavefunctions + charge density / Hamiltonian workspace (3x multiplier)
  const wfcBytes = nPw * nBands * kPointCount * spinFactor * 16;
  const requiredVramBytes = wfcBytes * 3;
  const requiredBufferBytes = wfcBytes;
  if (!Number.isSafeInteger(requiredVramBytes) || !Number.isSafeInteger(requiredBufferBytes)) {
    throw new RangeError('[ulgClusterOffloadBridge] Computed DFT footprint exceeds MAX_SAFE_INTEGER');
  }
  return {
    atomCount,
    kPointCount,
    ecutEv,
    planeWaveCount: nPw,
    bandCount: nBands,
    requiredVramBytes,
    requiredBufferBytes
  };
}

/* ── computer_mesh Inventory Loader ────────────────────────────────────────── */

/**
 * Load cluster nodes from `/Users/tyr/Desktop/computer_mesh/nodes.json` and
 * normalize them into MoThRA-admissible peer capability records.
 */
export async function loadComputerMeshNodes(nodesJsonPath = DEFAULT_COMPUTER_MESH_NODES_PATH) {
  const raw = JSON.parse(await fs.readFile(nodesJsonPath, 'utf8'));
  const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  return nodes.map((node) => {
    const comp = node.capabilities?.compute || {};
    const accel = Array.isArray(comp.accelerators) ? comp.accelerators : ['cpu'];
    const isUnified = Boolean(comp.unified_memory);
    const hasCuda = accel.includes('cuda') || accel.includes('h100') || accel.includes('gpu');
    // Conservative default VRAM/host budgets if not explicitly stamped on node record
    const defaultVram = hasCuda
      ? 80 * 1024 * 1024 * 1024
      : (isUnified ? 48 * 1024 * 1024 * 1024 : 16 * 1024 * 1024 * 1024);
    const defaultHost = isUnified ? 64 * 1024 * 1024 * 1024 : 128 * 1024 * 1024 * 1024;
    const defaultMaxBuf = hasCuda ? 32 * 1024 * 1024 * 1024 : 16 * 1024 * 1024 * 1024;
    return Object.freeze({
      peerId: String(node.name || node.tailscale_name || 'mesh-node'),
      tailscaleIp: node.tailscale_ip || null,
      lanIp: node.lan_ip || null,
      os: node.os || 'unknown',
      arch: node.arch || 'unknown',
      computeClass: comp.class || 'generic',
      accelerators: Object.freeze([...accel]),
      offloadPriority: Number(comp.offload_priority ?? 50),
      preferredFor: Object.freeze([...(comp.preferred_for || [])]),
      avoidFor: Object.freeze([...(comp.avoid_for || [])]),
      vramBudgetBytes: Number(comp.vram_budget_bytes ?? defaultVram),
      hostRamBudgetBytes: Number(comp.host_ram_budget_bytes ?? defaultHost),
      maxBufferBytes: Number(comp.max_buffer_bytes ?? defaultMaxBuf),
      online: node.status !== 'stopped' && node.status !== 'offline'
    });
  });
}

/* ── Automatic Cluster Offload Router ──────────────────────────────────────── */

export class UlgClusterOffloadBridge {
  constructor(options = {}) {
    this.localCaps = { ...DEFAULT_LOCAL_BROWSER_CAPS, ...(options.localCaps || {}) };
    this.clusterNodes = Array.isArray(options.clusterNodes) ? [...options.clusterNodes] : [];
    this.localMoonlabMaxQubits = Number(options.localMoonlabMaxQubits ?? LOCAL_MOONLAB_MAX_QUBITS);
    this.localDftMaxAtoms = Number(options.localDftMaxAtoms ?? LOCAL_DFT_MAX_ATOMS);
    this.localDftMaxKPoints = Number(options.localDftMaxKPoints ?? LOCAL_DFT_MAX_KPOINTS);
    this.localDftMaxEcutEv = Number(options.localDftMaxEcutEv ?? LOCAL_DFT_MAX_ECUT_EV);
    this.mothraWasm = options.mothraWasm || null;
    this.wasmSource = options.wasmSource;
    this.dispatchTransport = options.dispatchTransport || null;
  }

  async ensureMothraWasm() {
    if (!this.mothraWasm) {
      this.mothraWasm = await loadUlgMothraWasm(this.wasmSource);
    }
    return this.mothraWasm;
  }

  async loadClusterNodesFromMesh(nodesJsonPath = DEFAULT_COMPUTER_MESH_NODES_PATH) {
    this.clusterNodes = await loadComputerMeshNodes(nodesJsonPath);
    return this.clusterNodes;
  }

  /**
   * Evaluate admission & route a workload (`moonlab`, `dft`, or `mpm_partition`).
   * Strictly fail-closed via live `mothra_portable_policy.wasm` admission.
   */
  async routeWorkload(workload = {}) {
    const wasm = await this.ensureMothraWasm();
    const kind = String(workload.kind || 'mpm_partition').toLowerCase();

    let footprint;
    let mustOffloadReason = null;
    let tileId = String(workload.tileId || `ulg-${kind}-${Date.now()}`);
    let partitionCount = 1;

    if (kind === 'moonlab') {
      footprint = estimateMoonlabWorkloadFootprint(workload);
      if (workload.numQubits > this.localMoonlabMaxQubits) {
        mustOffloadReason = `numQubits=${workload.numQubits} exceeds local browser WASM threshold (${this.localMoonlabMaxQubits})`;
      }
    } else if (kind === 'dft') {
      footprint = estimatePeriodicDftWorkloadFootprint(workload);
      if (
        footprint.atomCount > this.localDftMaxAtoms ||
        footprint.kPointCount > this.localDftMaxKPoints ||
        footprint.ecutEv > this.localDftMaxEcutEv
      ) {
        mustOffloadReason = `periodic DFT sweep (atoms=${footprint.atomCount}, kPoints=${footprint.kPointCount}, ecut=${footprint.ecutEv} eV) exceeds local browser threshold`;
      }
      partitionCount = Math.max(1, Math.min(footprint.kPointCount, Number(workload.kPartitions || 1)));
    } else if (kind === 'mpm_partition') {
      footprint = workload.requiredVramBytes !== undefined
        ? {
            requiredVramBytes: workload.requiredVramBytes,
            requiredBufferBytes: workload.requiredBufferBytes ?? workload.requiredVramBytes
          }
        : estimateUlgMpmSlabFootprint(workload);
      if (workload.forceClusterOffload === true || Number(workload.numSlabs || 1) > 1) {
        mustOffloadReason = `distributed MPM partition (${workload.numSlabs || 1} slabs) targets computer_mesh / MoThRA`;
      }
      partitionCount = Math.max(1, Number(workload.numSlabs || 1));
    } else {
      throw new RangeError(`[ulgClusterOffloadBridge] Unsupported workload kind: ${kind}`);
    }

    const slabSpec = {
      tileId,
      modelFamily: `ulg-${kind}`,
      required_vram_bytes: footprint.requiredVramBytes,
      required_buffer_bytes: footprint.requiredBufferBytes
    };

    // 1. Try local browser WASM when eligible
    const localAdmission = admitUlgMpmSlab(wasm, slabSpec, this.localCaps);
    if (!mustOffloadReason && localAdmission.admitted) {
      return {
        schema: ULG_CLUSTER_OFFLOAD_SCHEMA,
        kind,
        admitted: true,
        route: 'local-browser-wasm',
        selectedPeerId: this.localCaps.peerId,
        reason: 'within-local-wasm-threshold-and-mothra-admitted',
        footprint,
        localAdmission,
        clusterEvaluations: [],
        capsule: null
      };
    }

    // 2. Cluster offload path: rank online computer_mesh / MoThRA nodes by offloadPriority
    const candidates = [...this.clusterNodes]
      .filter((n) => n && n.online !== false)
      .sort((a, b) => (b.offloadPriority ?? 50) - (a.offloadPriority ?? 50));

    const clusterEvaluations = [];
    let chosen = null;

    for (const node of candidates) {
      const admission = admitUlgMpmSlab(wasm, slabSpec, node);
      const ca = evaluateSlabMigrationCA(wasm, {
        srcPressure: Number(workload.localPressure ?? 0.85),
        dstPressure: Number(node.pressure ?? 0.2),
        slabBytes: footprint.requiredVramBytes,
        dstHeadroomBytes: Math.max(0, (node.vramBudgetBytes ?? 0) - (node.vramUsedBytes ?? 0)),
        dstOnline: node.online !== false,
        cooldownTicks: node.cooldownTicks ?? 0,
        bwMbps: Number(node.bwMbps ?? 10000),
        rttMs: Number(node.rttMs ?? 1.5),
        srcGravity: 1.0,
        dstGravity: 2.5
      });
      const evalEntry = {
        peerId: node.peerId,
        offloadPriority: node.offloadPriority ?? 50,
        admitted: admission.admitted,
        blockMask: admission.wasm_block_mask,
        decodedReasons: decodeBlockMask(admission.wasm_block_mask),
        ca
      };
      clusterEvaluations.push(evalEntry);
      if (admission.admitted && ca.shouldMigrate && !chosen) {
        chosen = { node, admission, ca };
      }
    }

    // Fail-closed: if NO cluster node admits the workload within budget, REJECT!
    if (!chosen) {
      return {
        schema: ULG_CLUSTER_OFFLOAD_SCHEMA,
        kind,
        admitted: false,
        route: 'rejected-fail-closed',
        selectedPeerId: null,
        reason: mustOffloadReason || 'local-budget-exceeded-and-no-cluster-node-admitted',
        blockers: [
          'mothra-cluster-admission-denied',
          ...(localAdmission.admitted ? [] : localAdmission.decodedReasons),
          ...(candidates.length === 0 ? ['no-online-cluster-nodes'] : [])
        ],
        footprint,
        localAdmission,
        clusterEvaluations,
        capsule: null
      };
    }

    // Wrap the offloaded workload in an authenticated `ulg.world.v2` Protobuf capsule
    const capsule = encodeOffloadWorldV2Capsule({
      step: workload.step ?? 0,
      simTimeS: workload.simTimeS ?? 0.0,
      particleCount: workload.numParticles ?? 0,
      materialCount: workload.numMaterials ?? 0,
      metadata: {
        domain: kind === 'moonlab' ? 'moonlab' : kind,
        tileId,
        targetPeerId: chosen.node.peerId,
        partitionCount,
        workload,
        footprint,
        offloadReason: mustOffloadReason || 'local-wasm-budget-exceeded'
      }
    });

    let dispatchReceipt = null;
    if (typeof this.dispatchTransport === 'function') {
      dispatchReceipt = await this.dispatchTransport({
        peer: chosen.node,
        capsule,
        admission: chosen.admission,
        workload
      });
    }

    return {
      schema: ULG_CLUSTER_OFFLOAD_SCHEMA,
      kind,
      admitted: true,
      route: 'cluster-mothra-offload',
      selectedPeerId: chosen.node.peerId,
      reason: mustOffloadReason || 'local-wasm-budget-exceeded',
      footprint,
      localAdmission,
      selectedAdmission: chosen.admission,
      clusterEvaluations,
      capsule,
      dispatchReceipt
    };
  }
}

export async function routeUlgComputeWorkload(workload, options = {}) {
  const bridge = new UlgClusterOffloadBridge(options);
  return bridge.routeWorkload(workload);
}

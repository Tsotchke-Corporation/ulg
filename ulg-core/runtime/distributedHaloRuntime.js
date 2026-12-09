/**
 * @file distributedHaloRuntime.js
 * @brief ULG 2.0 Reusable Browser/Node Multi-Worker Distributed Halo Runtime.
 *
 * Bridges:
 *   - `../bridges/ulgPeerComputeHaloBridge.js` (2-cell X-slab decomposition,
 *     `packHaloSlabPayload`/`unpackHaloSlabPayload`, quadratic B-spline P2G,
 *     `SpatialTileLeaseBroker` epoch-fenced boundary admission)
 *   - `../bridges/ulgClusterOffloadBridge.js` (`ulg.world.v2` Protobuf capsule
 *     codec + MoThRA/`computer_mesh` automatic offload router)
 *   - `./dbspLawDag.js` (live incremental Z-set DBSP Law-DAG scheduler for
 *     dirty-cell halo invalidation and zero-transmission quiet-halo skipping)
 *
 * Features:
 *   - Transport-agnostic framing for PeerCompute WebWorkers (`MessagePort`),
 *     WebRTC `RTCDataChannel`, or in-memory serialized byte pipes
 *   - 2-cell ghost halo packing/unpacking with exact monolithic P2G parity
 *   - Atomic cut-plane particle ownership handoff (zero double-counting / drops)
 *   - DBSP dirty-cell invalidation (0 halo packets sent on quiet boundary steps)
 *   - Fail-closed SHA-256 / HMAC-SHA-256 capsule integrity, `ulg.world.v2`
 *     envelope verification, TTL expiry, and monotonic sequence-replay rejection
 */

import {
  SpatialTileLeaseBroker,
  ULG_HALO_FIELDS_PER_CELL,
  ULG_HALO_PAYLOAD_SCHEMA,
  packHaloSlabPayload,
  partitionDomainAlongX,
  scatterParticlesToMonolithicGrid,
  sha256Hex,
  sumGridConservedInvariants,
  unpackHaloSlabPayload,
} from '../bridges/ulgPeerComputeHaloBridge.js';

import {
  ULG2_WORLD_SCHEMA,
  UlgClusterOffloadBridge,
  decodeOffloadWorldV2Capsule,
  encodeOffloadWorldV2Capsule,
} from '../bridges/ulgClusterOffloadBridge.js';

import {
  ULG_DBSP_LAW_DAG_SCHEMA,
  createDbspLawDagScheduler,
  zsetFromWeighted,
} from './dbspLawDag.js';

export {
  SpatialTileLeaseBroker,
  ULG2_WORLD_SCHEMA,
  ULG_DBSP_LAW_DAG_SCHEMA,
  ULG_HALO_FIELDS_PER_CELL,
  ULG_HALO_PAYLOAD_SCHEMA,
  UlgClusterOffloadBridge,
  packHaloSlabPayload,
  partitionDomainAlongX,
  scatterParticlesToMonolithicGrid,
  sha256Hex,
  sumGridConservedInvariants,
  unpackHaloSlabPayload,
};

export const ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA = 'ulg2.distributed-halo-runtime.v1';
export const ULG_HALO_WIRE_MAGIC = 0x554c4732; /* 'ULG2' */
export const ULG_HALO_WIRE_VERSION = 2;

export const HALO_ERR_CODES = Object.freeze({
  TAMPER: 'ULG_HALO_ERR_TAMPER',
  AUTH_FAILED: 'ULG_HALO_ERR_AUTH_FAILED',
  REPLAY: 'ULG_HALO_ERR_REPLAY',
  EXPIRED: 'ULG_HALO_ERR_EXPIRED',
  EPOCH_MISMATCH: 'ULG_HALO_ERR_EPOCH_MISMATCH',
  DUPLICATE_PARTICLE: 'ULG_HALO_ERR_DUPLICATE_PARTICLE',
  INVALID_FRAME: 'ULG_HALO_ERR_INVALID_FRAME',
});

export class HaloSecurityError extends Error {
  constructor(code, message, details = null) {
    super(message || code);
    this.name = 'HaloSecurityError';
    this.code = String(code);
    this.details = details;
  }
}

/* ============================================================================
 * Browser/Node Crypto & Constant-Time Helpers
 * ============================================================================ */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

function toUint8Array(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new TypeError('[distributedHaloRuntime] Expected Uint8Array or ArrayBuffer');
}

function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function constantTimeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Hex(keyBytes, messageBytes) {
  const key = toUint8Array(keyBytes);
  const msg = toUint8Array(messageBytes);
  if (globalThis.crypto?.subtle?.importKey && globalThis.crypto?.subtle?.sign) {
    const cryptoKey = await globalThis.crypto.subtle.importKey(
      'raw',
      key,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, msg);
    return bytesToHex(new Uint8Array(sig));
  }
  const { createHmac } = await import('node:crypto');
  return createHmac('sha256', key).update(msg).digest('hex');
}

function randomNonceHex(byteLen = 16) {
  const buf = new Uint8Array(byteLen);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }
  throw new Error('[distributedHaloRuntime] CSPRNG unavailable');
}

function concatUint8Arrays(parts) {
  let total = 0;
  for (const p of parts) total += p.byteLength;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.byteLength;
  }
  return out;
}

const MIN_SESSION_KEY_BYTES = 32;

function normalizeSessionKey(sessionKey, allowUnkeyedTestHash = false) {
  if (sessionKey === null || sessionKey === undefined) {
    if (allowUnkeyedTestHash === true) {
      return null;
    }
    throw new HaloSecurityError(
      HALO_ERR_CODES.AUTH_FAILED,
      `sessionKey (>= ${MIN_SESSION_KEY_BYTES} bytes) is required unless allowUnkeyedTestHash: true is explicitly set`
    );
  }
  let keyBytes;
  try {
    keyBytes = toUint8Array(sessionKey);
  } catch {
    throw new HaloSecurityError(
      HALO_ERR_CODES.AUTH_FAILED,
      `sessionKey must be a Uint8Array or ArrayBuffer of at least ${MIN_SESSION_KEY_BYTES} bytes`
    );
  }
  if (keyBytes.byteLength < MIN_SESSION_KEY_BYTES) {
    throw new HaloSecurityError(
      HALO_ERR_CODES.AUTH_FAILED,
      `sessionKey must be at least ${MIN_SESSION_KEY_BYTES} bytes (got ${keyBytes.byteLength})`
    );
  }
  return new Uint8Array(keyBytes);
}

function makeExpectedPeerKey(senderId, faceSide, packetKind) {
  return `${String(senderId)}|${Number(faceSide)}|${String(packetKind)}`;
}

function reflectIntoBounds(pos, vel, lo, hi) {
  if (!Number.isFinite(pos) || !Number.isFinite(vel)) {
    throw new RangeError(`[distributedHaloRuntime] Non-finite advection state pos=${pos} vel=${vel}`);
  }
  const span = hi - lo;
  if (!(span > 0)) {
    return { pos: lo, vel: -vel };
  }
  let p = pos;
  let v = vel;
  if (p < lo || p > hi) {
    const period = 2.0 * span;
    const wraps = Math.floor((p - lo) / period);
    p -= wraps * period;
    // Even-multiple periodic fold preserves velocity sign; bounded reflection loop resolves remaining bounces cleanly
    let guard = 0;
    while ((p < lo || p > hi) && guard < 8) {
      if (p < lo) {
        p = lo + (lo - p);
        v = -v;
      } else if (p > hi) {
        p = hi - (p - hi);
        v = -v;
      }
      guard += 1;
    }
  }
  if (p < lo) p = lo;
  if (p > hi) p = hi;
  return { pos: p, vel: v };
}

function validateAndSanitizeMigrantList(rawPayload, expectedCount, worker, nx, ny, nz) {
  let incomingList;
  try {
    incomingList = JSON.parse(textDecoder.decode(rawPayload));
  } catch (err) {
    throw new HaloSecurityError(
      HALO_ERR_CODES.INVALID_FRAME,
      `Malformed particle migration JSON payload: ${err.message}`
    );
  }
  if (!Array.isArray(incomingList)) {
    throw new HaloSecurityError(
      HALO_ERR_CODES.INVALID_FRAME,
      'Particle migration payload must be a JSON array'
    );
  }
  if (expectedCount !== null && incomingList.length !== expectedCount) {
    throw new HaloSecurityError(
      HALO_ERR_CODES.INVALID_FRAME,
      `Migration particle count mismatch: payload has ${incomingList.length}, envelope claims ${expectedCount}`
    );
  }

  const minX = 0.5;
  const maxX = nx - 1.5;
  const minY = 0.5;
  const maxY = ny - 1.5;
  const minZ = 0.5;
  const maxZ = nz - 1.5;
  const batchIds = new Set();
  const sanitized = new Array(incomingList.length);

  for (let i = 0; i < incomingList.length; i++) {
    const pt = incomingList[i];
    if (!pt || typeof pt !== 'object' || Array.isArray(pt)) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Migrant[${i}] on ${worker.slab.peerId} must be a particle object`
      );
    }
    const id = pt.id;
    const validId =
      (typeof id === 'number' && Number.isSafeInteger(id)) ||
      (typeof id === 'string' && id.length > 0);
    if (!validId) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Migrant[${i}] on ${worker.slab.peerId} has invalid id=${String(id)}`
      );
    }
    if (batchIds.has(id) || worker.ownedParticles.has(id)) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.DUPLICATE_PARTICLE,
        `Worker ${worker.slab.peerId} rejected duplicate migrant particle id=${id}`
      );
    }
    batchIds.add(id);

    if (
      typeof pt.x !== 'number' || !Number.isFinite(pt.x) ||
      pt.x < minX || pt.x > maxX || !worker.ownsX(pt.x)
    ) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Worker ${worker.slab.peerId} received out-of-slab/invalid migrant id=${id} x=${pt.x}`
      );
    }
    if (
      typeof pt.y !== 'number' || !Number.isFinite(pt.y) ||
      pt.y < minY || pt.y > maxY
    ) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Worker ${worker.slab.peerId} received out-of-bounds/non-finite migrant id=${id} y=${pt.y}`
      );
    }
    if (
      typeof pt.z !== 'number' || !Number.isFinite(pt.z) ||
      pt.z < minZ || pt.z > maxZ
    ) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Worker ${worker.slab.peerId} received out-of-bounds/non-finite migrant id=${id} z=${pt.z}`
      );
    }
    if (
      typeof pt.vx !== 'number' || !Number.isFinite(pt.vx) ||
      typeof pt.vy !== 'number' || !Number.isFinite(pt.vy) ||
      typeof pt.vz !== 'number' || !Number.isFinite(pt.vz)
    ) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Worker ${worker.slab.peerId} received non-finite velocity on migrant id=${id}`
      );
    }
    if (typeof pt.mass !== 'number' || !Number.isFinite(pt.mass) || pt.mass <= 0) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Worker ${worker.slab.peerId} received non-positive/non-finite mass=${pt.mass} on migrant id=${id}`
      );
    }
    if (typeof pt.enthalpy !== 'number' || !Number.isFinite(pt.enthalpy)) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Worker ${worker.slab.peerId} received non-finite enthalpy=${pt.enthalpy} on migrant id=${id}`
      );
    }

    sanitized[i] = {
      id,
      x: pt.x,
      y: pt.y,
      z: pt.z,
      vx: pt.vx,
      vy: pt.vy,
      vz: pt.vz,
      mass: pt.mass,
      enthalpy: pt.enthalpy,
    };
  }
  return sanitized;
}

/* ============================================================================
 * Authenticated Wire Capsule Framing & Sequence-Replay Guard (Fail-Closed)
 * ============================================================================ */

const FRAME_PREAMBLE_BYTES = 20; /* magic(4) + ver(4) + metaLen(4) + pbLen(4) + rawLen(4) */
const FRAME_TAG_HEX_BYTES = 64;  /* UTF-8 hex SHA-256 / HMAC-SHA-256 tag */

/**
 * Seal a binary halo slab or particle-migration payload inside a verified
 * `ulg.world.v2` Protobuf envelope + SHA-256 / HMAC-SHA-256 authenticated wire frame.
 */
export async function sealDistributedHaloCapsule({
  channelId = 'ulg.peercompute.halo.v2',
  packetKind, /* 'halo-slab' | 'particle-migration' */
  senderId,
  receiverId,
  slabIndex = 0,
  faceSide = 0,
  step = 0,
  simTimeS = 0.0,
  epoch = 1,
  seq,
  timestampMs = Date.now(),
  ttlMs = 30_000,
  particleCount = 0,
  rawPayload, /* Uint8Array | ArrayBuffer */
  sessionKey = null, /* required Uint8Array (>= 32B) for HMAC-SHA-256 auth unless allowUnkeyedTestHash: true */
  allowUnkeyedTestHash = false,
}) {
  const normalizedKey = normalizeSessionKey(sessionKey, allowUnkeyedTestHash);
  if (!Number.isSafeInteger(seq) || seq < 1) {
    throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, `Sequence number must be >= 1 (got ${seq})`);
  }
  if (!Number.isSafeInteger(step) || step < 0) {
    throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, `step must be a non-negative safe integer (got ${step})`);
  }
  if (typeof simTimeS !== 'number' || !Number.isFinite(simTimeS)) {
    throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, `simTimeS must be finite (got ${simTimeS})`);
  }
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
    throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, `ttlMs must be > 0 (got ${ttlMs})`);
  }
  const rawBytes = toUint8Array(rawPayload);
  const payloadSha256 = await sha256Hex(rawBytes);
  const nonceHex = randomNonceHex(16);

  const worldCapsule = encodeOffloadWorldV2Capsule({
    step,
    simTimeS,
    particleCount,
    materialCount: 2,
    metadata: {
      schema: ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA,
      channelId: String(channelId),
      packetKind: String(packetKind),
      senderId: String(senderId),
      receiverId: String(receiverId),
      slabIndex: Number(slabIndex),
      faceSide: Number(faceSide),
      step: Number(step),
      simTimeS: Number(simTimeS),
      epoch: Number(epoch),
      seq: Number(seq),
      timestampMs: Number(timestampMs),
      ttlMs: Number(ttlMs),
      nonceHex,
      payloadSha256,
      rawByteLength: rawBytes.byteLength,
    },
  });

  const metaObj = {
    schema: ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA,
    channelId: String(channelId),
    packetKind: String(packetKind),
    senderId: String(senderId),
    receiverId: String(receiverId),
    slabIndex: Number(slabIndex),
    faceSide: Number(faceSide),
    step: Number(step),
    simTimeS: Number(simTimeS),
    epoch: Number(epoch),
    seq: Number(seq),
    timestampMs: Number(timestampMs),
    ttlMs: Number(ttlMs),
    nonceHex,
    payloadSha256,
    worldEnvelopeSha256: worldCapsule.envelopeSha256Hex,
    authMode: normalizedKey ? 'hmac-sha256' : 'sha256',
  };
  const metaBytes = textEncoder.encode(JSON.stringify(metaObj));
  const pbBytes = worldCapsule.wireBytes;

  const preamble = new ArrayBuffer(FRAME_PREAMBLE_BYTES);
  const dv = new DataView(preamble);
  dv.setUint32(0, ULG_HALO_WIRE_MAGIC, true);
  dv.setUint32(4, ULG_HALO_WIRE_VERSION, true);
  dv.setUint32(8, metaBytes.byteLength, true);
  dv.setUint32(12, pbBytes.byteLength, true);
  dv.setUint32(16, rawBytes.byteLength, true);

  const body = concatUint8Arrays([new Uint8Array(preamble), metaBytes, pbBytes, rawBytes]);
  const domainTagInput = concatUint8Arrays([
    textEncoder.encode(`ulg2.halo.capsule.v2|${channelId}|`),
    body,
  ]);
  const tagHex = normalizedKey
    ? await hmacSha256Hex(normalizedKey, domainTagInput)
    : await sha256Hex(domainTagInput);
  const tagBytes = textEncoder.encode(tagHex);
  const frameBytes = concatUint8Arrays([body, tagBytes]);

  return {
    frameBytes,
    tagHex,
    payloadSha256,
    worldEnvelopeSha256: worldCapsule.envelopeSha256Hex,
    seq,
    nonceHex,
    byteLength: frameBytes.byteLength,
  };
}

/**
 * Stateful per-receiver fail-closed SHA-256/HMAC integrity & monotonic
 * sequence-replay guard. Rejects any 1-byte tamper, stale epoch, expired TTL,
 * duplicate nonce, or replayed/non-monotonic sequence without mutating state.
 */
export class HaloSequenceReplayGuard {
  constructor({
    channelId = 'ulg.peercompute.halo.v2',
    receiverId,
    sessionKey = null,
    allowUnkeyedTestHash = false,
    maxClockSkewMs = 30_000,
    maxNonceHistory = 1024,
  } = {}) {
    this.channelId = String(channelId);
    this.receiverId = String(receiverId || 'worker');
    this.allowUnkeyedTestHash = allowUnkeyedTestHash === true;
    this.sessionKey = normalizeSessionKey(sessionKey, this.allowUnkeyedTestHash);
    this.maxClockSkewMs = Number(maxClockSkewMs);
    this.maxNonceHistory = Math.max(64, Math.trunc(Number(maxNonceHistory)));

    this.lastSeqByLink = new Map(); /* linkKey -> highest accepted seq */
    this.seenNonces = new Set();
    this.nonceOrder = [];

    this.counters = {
      verified: 0,
      tamperRejects: 0,
      replayRejects: 0,
      expiryRejects: 0,
      epochRejects: 0,
      authRejects: 0,
    };
  }

  async openAndVerify(
    frameInput,
    {
      expectedSenderId = null,
      expectedPacketKind = null,
      expectedEpoch = null,
      expectedMap = null,
      nowMs = Date.now(),
    } = {}
  ) {
    const frame = toUint8Array(frameInput);
    if (frame.byteLength < FRAME_PREAMBLE_BYTES + FRAME_TAG_HEX_BYTES) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, 'Truncated halo capsule frame');
    }

    const dv = new DataView(frame.buffer, frame.byteOffset, FRAME_PREAMBLE_BYTES);
    const magic = dv.getUint32(0, true);
    const version = dv.getUint32(4, true);
    const metaLen = dv.getUint32(8, true);
    const pbLen = dv.getUint32(12, true);
    const rawLen = dv.getUint32(16, true);
    if (magic !== ULG_HALO_WIRE_MAGIC || version !== ULG_HALO_WIRE_VERSION) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.TAMPER,
        `Invalid halo wire header magic=0x${magic.toString(16)} version=${version}`
      );
    }

    const bodyLen = FRAME_PREAMBLE_BYTES + metaLen + pbLen + rawLen;
    if (frame.byteLength !== bodyLen + FRAME_TAG_HEX_BYTES) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.TAMPER,
        `Halo capsule frame length mismatch: got ${frame.byteLength}, expected ${bodyLen + FRAME_TAG_HEX_BYTES}`
      );
    }

    const body = frame.subarray(0, bodyLen);
    let providedTagHex;
    try {
      providedTagHex = textDecoder.decode(frame.subarray(bodyLen));
    } catch {
      this.counters.tamperRejects += 1;
      this.counters.authRejects += 1;
      throw new HaloSecurityError(
        this.sessionKey ? HALO_ERR_CODES.AUTH_FAILED : HALO_ERR_CODES.TAMPER,
        'Malformed halo capsule integrity tag encoding'
      );
    }

    // 1. Constant-time authenticate ENTIRE frame before trusting any field
    const domainTagInput = concatUint8Arrays([
      textEncoder.encode(`ulg2.halo.capsule.v2|${this.channelId}|`),
      body,
    ]);
    const expectedTagHex = this.sessionKey
      ? await hmacSha256Hex(this.sessionKey, domainTagInput)
      : await sha256Hex(domainTagInput);
    if (!constantTimeEqualHex(providedTagHex, expectedTagHex)) {
      this.counters.tamperRejects += 1;
      this.counters.authRejects += 1;
      throw new HaloSecurityError(
        this.sessionKey ? HALO_ERR_CODES.AUTH_FAILED : HALO_ERR_CODES.TAMPER,
        'Halo capsule integrity tag mismatch (1-byte tamper or wrong key detected)'
      );
    }

    // 2. Decode metadata, embedded ulg.world.v2 Protobuf capsule, and raw payload
    const metaStart = FRAME_PREAMBLE_BYTES;
    const pbStart = metaStart + metaLen;
    const rawStart = pbStart + pbLen;

    let meta;
    try {
      meta = JSON.parse(textDecoder.decode(frame.subarray(metaStart, pbStart)));
    } catch (err) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, `Corrupt metadata JSON: ${err.message}`);
    }
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(HALO_ERR_CODES.INVALID_FRAME, 'Metadata JSON must be an object');
    }

    const expectedAuthMode = this.sessionKey ? 'hmac-sha256' : 'sha256';
    if (meta.authMode !== expectedAuthMode) {
      this.counters.authRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.AUTH_FAILED,
        `Halo capsule authMode mismatch: expected ${expectedAuthMode}, got ${meta.authMode}`
      );
    }

    let worldDecoded;
    try {
      worldDecoded = decodeOffloadWorldV2Capsule(frame.subarray(pbStart, rawStart), {
        requireJsonMetadata: true,
      });
    } catch (err) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(HALO_ERR_CODES.TAMPER, `ulg.world.v2 verification failed: ${err.message}`);
    }

    // Cross-check ALL header/metadata identity fields between outer meta, protobuf header, and worldDecoded.metadata
    const wm = worldDecoded.metadata;
    const metaStep = Number(meta.step);
    const metaSimTimeS = Number(meta.simTimeS);
    const pbStep = Number(worldDecoded.step);
    const pbSimTimeS = Number(worldDecoded.simTimeS);
    if (
      !wm ||
      typeof wm !== 'object' ||
      meta.schema !== ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA ||
      wm.schema !== meta.schema ||
      !constantTimeEqualHex(String(worldDecoded.envelopeSha256Hex || ''), String(meta.worldEnvelopeSha256 || '')) ||
      !constantTimeEqualHex(String(wm.payloadSha256 || ''), String(meta.payloadSha256 || '')) ||
      wm.seq !== meta.seq ||
      wm.nonceHex !== meta.nonceHex ||
      !Number.isSafeInteger(metaStep) || metaStep < 0 ||
      pbStep !== metaStep ||
      wm.step !== metaStep ||
      !Number.isFinite(metaSimTimeS) ||
      !Number.isFinite(pbSimTimeS) ||
      !Number.isFinite(Number(wm.simTimeS)) ||
      pbSimTimeS !== metaSimTimeS ||
      Number(wm.simTimeS) !== metaSimTimeS ||
      wm.epoch !== meta.epoch ||
      wm.senderId !== meta.senderId ||
      wm.receiverId !== meta.receiverId ||
      wm.packetKind !== meta.packetKind ||
      wm.channelId !== meta.channelId ||
      wm.slabIndex !== meta.slabIndex ||
      wm.faceSide !== meta.faceSide ||
      wm.timestampMs !== meta.timestampMs ||
      wm.ttlMs !== meta.ttlMs ||
      wm.rawByteLength !== rawLen
    ) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.TAMPER,
        'Metadata vs embedded ulg.world.v2 protobuf capsule identity mismatch'
      );
    }

    const rawPayload = frame.slice(rawStart, rawStart + rawLen);
    const computedPayloadSha = await sha256Hex(rawPayload);
    if (!constantTimeEqualHex(computedPayloadSha, meta.payloadSha256)) {
      this.counters.tamperRejects += 1;
      throw new HaloSecurityError(HALO_ERR_CODES.TAMPER, 'Raw payload SHA-256 mismatch');
    }

    // 3. Channel, receiver, sender, packetKind, expectedMap, and epoch checks
    if (meta.channelId !== this.channelId || meta.receiverId !== this.receiverId) {
      this.counters.authRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.AUTH_FAILED,
        `Channel/receiver binding mismatch (got ${meta.channelId}/${meta.receiverId})`
      );
    }

    let matchedExpected = null;
    let matchKey = null;
    let effExpectedSender = expectedSenderId;
    let effExpectedKind = expectedPacketKind;
    let effExpectedEpoch = expectedEpoch;

    if (expectedMap instanceof Map) {
      matchKey = makeExpectedPeerKey(meta.senderId, meta.faceSide, meta.packetKind);
      matchedExpected = expectedMap.get(matchKey) || null;
      if (!matchedExpected) {
        this.counters.authRejects += 1;
        throw new HaloSecurityError(
          HALO_ERR_CODES.AUTH_FAILED,
          `Unexpected peer frame on ${this.receiverId}: (${meta.senderId}, face=${meta.faceSide}, kind=${meta.packetKind})`
        );
      }
      if (effExpectedSender === null && matchedExpected.srcPeerId !== undefined) {
        effExpectedSender = matchedExpected.srcPeerId;
      }
      if (effExpectedKind === null && matchedExpected.packetKind !== undefined) {
        effExpectedKind = matchedExpected.packetKind;
      }
      if (effExpectedEpoch === null && matchedExpected.epoch !== undefined) {
        effExpectedEpoch = matchedExpected.epoch;
      }
      if (matchedExpected.srcSlab !== undefined && Number(meta.slabIndex) !== Number(matchedExpected.srcSlab)) {
        this.counters.authRejects += 1;
        throw new HaloSecurityError(
          HALO_ERR_CODES.AUTH_FAILED,
          `Source slab index mismatch: expected ${matchedExpected.srcSlab}, got ${meta.slabIndex}`
        );
      }
      if (matchedExpected.step !== undefined && metaStep !== Number(matchedExpected.step)) {
        this.counters.tamperRejects += 1;
        throw new HaloSecurityError(
          HALO_ERR_CODES.TAMPER,
          `Step mismatch: expected ${matchedExpected.step}, got ${metaStep}`
        );
      }
    }

    if (effExpectedSender !== null && meta.senderId !== effExpectedSender) {
      this.counters.authRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.AUTH_FAILED,
        `Sender identity mismatch: expected ${effExpectedSender}, got ${meta.senderId}`
      );
    }
    if (effExpectedKind !== null && meta.packetKind !== effExpectedKind) {
      this.counters.authRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.AUTH_FAILED,
        `Packet kind mismatch: expected ${effExpectedKind}, got ${meta.packetKind}`
      );
    }
    if (effExpectedEpoch !== null && Number(meta.epoch) !== Number(effExpectedEpoch)) {
      this.counters.epochRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.EPOCH_MISMATCH,
        `Epoch mismatch: expected ${effExpectedEpoch}, got ${meta.epoch}`
      );
    }

    // 4. Timestamp freshness & TTL expiry check
    const issuedMs = Number(meta.timestampMs);
    const ttlMs = Number(meta.ttlMs);
    if (!Number.isFinite(issuedMs) || !Number.isFinite(ttlMs) || ttlMs <= 0) {
      this.counters.expiryRejects += 1;
      throw new HaloSecurityError(HALO_ERR_CODES.EXPIRED, 'Invalid timestamp or TTL');
    }
    if (nowMs < issuedMs - this.maxClockSkewMs || nowMs > issuedMs + ttlMs) {
      this.counters.expiryRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.EXPIRED,
        `Halo capsule expired or skewed (now=${nowMs}, issued=${issuedMs}, ttl=${ttlMs})`
      );
    }

    // 5. Strict monotonic sequence & nonce replay protection (fail-closed)
    const seq = Number(meta.seq);
    const linkKey = `${meta.senderId}->${meta.receiverId}:${meta.packetKind}:${meta.faceSide}`;
    const lastSeq = this.lastSeqByLink.get(linkKey) ?? 0;
    if (!Number.isSafeInteger(seq) || seq <= lastSeq || this.seenNonces.has(meta.nonceHex)) {
      this.counters.replayRejects += 1;
      throw new HaloSecurityError(
        HALO_ERR_CODES.REPLAY,
        `Replayed or non-monotonic sequence rejected on ${linkKey} (seq=${seq}, lastAccepted=${lastSeq})`
      );
    }

    // Commit anti-replay state ONLY after all checks pass
    this.lastSeqByLink.set(linkKey, seq);
    this.seenNonces.add(meta.nonceHex);
    this.nonceOrder.push(meta.nonceHex);
    if (this.nonceOrder.length > this.maxNonceHistory) {
      const oldest = this.nonceOrder.shift();
      this.seenNonces.delete(oldest);
    }
    this.counters.verified += 1;

    return {
      meta,
      worldCapsule: worldDecoded,
      rawPayload,
      tagHex: providedTagHex,
      matchedExpected,
      matchKey,
    };
  }
}

/* ============================================================================
 * PeerCompute WebWorker / WebRTC DataChannel Transport Adapters
 * ============================================================================ */

/**
 * In-memory serialized wire transport mirroring WebWorker MessagePort / WebRTC
 * DataChannel semantics (every frame is cloned as an immutable `Uint8Array`,
 * with an optional `onWireFrame` interceptor for network telemetry or testing).
 */
export class InMemoryPeerChannelTransport {
  constructor({ onWireFrame = null } = {}) {
    this.onWireFrame = typeof onWireFrame === 'function' ? onWireFrame : null;
    this.inboxes = new Map(); /* peerId -> Uint8Array[] */
    this.framesSent = 0;
    this.bytesSent = 0;
  }

  async send(senderId, receiverId, frameBytes, meta = {}) {
    let wireCopy = new Uint8Array(toUint8Array(frameBytes));
    if (this.onWireFrame) {
      const maybeModified = await this.onWireFrame({
        senderId,
        receiverId,
        frameBytes: wireCopy,
        meta,
      });
      if (maybeModified instanceof Uint8Array) {
        wireCopy = new Uint8Array(maybeModified);
      }
    }
    let q = this.inboxes.get(receiverId);
    if (!q) {
      q = [];
      this.inboxes.set(receiverId, q);
    }
    q.push(wireCopy);
    this.framesSent += 1;
    this.bytesSent += wireCopy.byteLength;
    return { ok: true, byteLength: wireCopy.byteLength };
  }

  drain(receiverId) {
    const q = this.inboxes.get(receiverId);
    if (!q || q.length === 0) return [];
    this.inboxes.set(receiverId, []);
    return q;
  }
}

/**
 * Thin adapter wrapping a browser WebWorker `MessagePort` or WebRTC
 * `RTCDataChannel` so `DistributedHaloRuntime` can run unmodified across
 * real browser workers or P2P WebRTC peers.
 */
export function createMessagePortHaloTransport(portMap) {
  const inboxes = new Map();
  const waiters = new Map(); /* peerId -> Array<{count, resolve}> */
  const sendPorts = new Map();

  function notifyWaiters(peerId) {
    const q = inboxes.get(peerId);
    const list = waiters.get(peerId);
    if (!q || !list || list.length === 0) return;
    for (let i = list.length - 1; i >= 0; i--) {
      if (q.length >= list[i].count) {
        const w = list.splice(i, 1)[0];
        w.resolve();
      }
    }
  }

  for (const [peerId, entry] of Object.entries(portMap)) {
    const sendPort = entry?.sendPort ?? entry;
    const recvPort = entry?.recvPort ?? entry;
    sendPorts.set(peerId, sendPort);
    inboxes.set(peerId, []);
    waiters.set(peerId, []);
    const handler = (event) => {
      const data = event?.data ?? event;
      inboxes.get(peerId).push(new Uint8Array(toUint8Array(data)));
      notifyWaiters(peerId);
    };
    if (typeof recvPort.addEventListener === 'function') {
      recvPort.addEventListener('message', handler);
      if (typeof recvPort.start === 'function') recvPort.start();
    } else if (typeof recvPort.on === 'function') {
      recvPort.on('message', handler);
    }
  }
  return {
    async send(_senderId, receiverId, frameBytes) {
      const port = sendPorts.get(receiverId);
      if (!port) {
        throw new Error(`[distributedHaloRuntime] No MessagePort/RTCDataChannel for ${receiverId}`);
      }
      const copy = new Uint8Array(toUint8Array(frameBytes));
      const byteLength = copy.byteLength;
      if (typeof port.postMessage === 'function') {
        port.postMessage(copy.buffer, [copy.buffer]);
      } else if (typeof port.send === 'function') {
        port.send(copy);
      } else {
        throw new Error(`[distributedHaloRuntime] Unsupported port interface for ${receiverId}`);
      }
      return { ok: true, byteLength };
    },
    async waitForFrames(receiverId, expectedCount, timeoutMs = 5_000) {
      if (expectedCount <= 0) return;
      const q = inboxes.get(receiverId);
      if (q && q.length >= expectedCount) return;
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(
            new Error(
              `[distributedHaloRuntime] Timed out waiting for ${expectedCount} MessagePort frames on ${receiverId}`
            )
          );
        }, timeoutMs);
        waiters.get(receiverId).push({
          count: expectedCount,
          resolve: () => {
            clearTimeout(timer);
            resolve();
          },
        });
      });
    },
    drain(receiverId) {
      const q = inboxes.get(receiverId) || [];
      inboxes.set(receiverId, []);
      return q;
    },
  };
}

/* ============================================================================
 * DBSP Dirty-Cell Halo Invalidation Engine (Live `createDbspLawDagScheduler`)
 * ============================================================================ */

function quantizedCellSignature(fields, cellIndex, quantEps) {
  const base = cellIndex * ULG_HALO_FIELDS_PER_CELL;
  let allZero = true;
  const parts = new Array(ULG_HALO_FIELDS_PER_CELL);
  for (let k = 0; k < ULG_HALO_FIELDS_PER_CELL; k++) {
    const v = fields[base + k];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(
        `[distributedHaloRuntime] Non-finite halo field value (${v}) at cell=${cellIndex} field=${k}`
      );
    }
    const q = Math.abs(v) <= quantEps ? 0 : Math.round(v / quantEps);
    if (q !== 0) allZero = false;
    parts[k] = q;
  }
  return allZero ? null : parts.join(',');
}

/**
 * Tracks 2-cell halo boundary cells as a live DBSP Z-set (`dbspLawDag.js`).
 * Emits zero dispatches on quiet boundary steps so unchanged halo slabs incur
 * ZERO serialization and ZERO network transmission bytes, while tracking true
 * accumulated boundary drift against the last transmitted snapshot.
 */
export class DbspHaloInvalidator {
  constructor({
    epochId = 'ulg-distributed-halo-dbsp',
    quantEps = 1e-12,
    maxDrift = null,
    verifyBatch = true,
  } = {}) {
    this.epochId = String(epochId);
    this.quantEps = Number(quantEps);
    if (!Number.isFinite(this.quantEps) || this.quantEps <= 0) {
      throw new RangeError(`[distributedHaloRuntime] quantEps must be finite > 0 (got ${quantEps})`);
    }
    this.maxDrift = maxDrift !== null ? Number(maxDrift) : this.quantEps;
    if (!Number.isFinite(this.maxDrift) || this.maxDrift <= 0) {
      throw new RangeError(`[distributedHaloRuntime] maxDrift must be finite > 0 (got ${maxDrift})`);
    }
    this.verifyBatch = Boolean(verifyBatch);
    this.scheduler = createDbspLawDagScheduler({
      epochId: this.epochId,
      trackPolytopeAtlas: false,
      verifyBatch: this.verifyBatch,
    });
    this.faceState = new Map(); /* faceKey -> { synchronized, cellSigs, lastTransmittedFields, accumulatedDrift, driftVer } */
    this.totalEvaluations = 0;
    this.totalDirtyFaces = 0;
    this.totalQuietSkips = 0;
    this.maxObservedDrift = 0;
    this.driftTriggeredRefreshes = 0;
  }

  reset() {
    this.scheduler = createDbspLawDagScheduler({
      epochId: this.epochId,
      trackPolytopeAtlas: false,
      verifyBatch: this.verifyBatch,
    });
    this.faceState.clear();
    this.maxObservedDrift = 0;
  }

  /**
   * Evaluate a candidate outgoing 2-cell halo Float64Array against the last
   * transmitted state via live DBSP incremental join + boundary distinct.
   */
  async evaluateFace(faceKey, ghostFields) {
    if (!ghostFields || typeof ghostFields.length !== 'number' || ghostFields.length % ULG_HALO_FIELDS_PER_CELL !== 0) {
      throw new RangeError('[distributedHaloRuntime] ghostFields length must be a multiple of ULG_HALO_FIELDS_PER_CELL');
    }
    let state = this.faceState.get(faceKey);
    if (!state) {
      state = {
        synchronized: false,
        cellSigs: new Map(),
        lastTransmittedFields: null,
        accumulatedDrift: 0,
        driftVer: 0,
      };
      this.faceState.set(faceKey, state);
    }

    const nCells = Math.floor(ghostFields.length / ULG_HALO_FIELDS_PER_CELL);
    const nextSigs = new Array(nCells);
    const cellDiffs = new Float64Array(nCells);
    const baseline =
      state.lastTransmittedFields && state.lastTransmittedFields.length === ghostFields.length
        ? state.lastTransmittedFields
        : null;
    let faceDriftLinf = 0.0;
    let faceDriftL1 = 0.0;

    // Pass 1: validate finiteness, compute quantized signatures, and measure exact drift vs last transmitted snapshot
    for (let c = 0; c < nCells; c++) {
      nextSigs[c] = quantizedCellSignature(ghostFields, c, this.quantEps);
      if (baseline !== null) {
        const base = c * ULG_HALO_FIELDS_PER_CELL;
        let cellMax = 0.0;
        for (let k = 0; k < ULG_HALO_FIELDS_PER_CELL; k++) {
          const d = Math.abs(ghostFields[base + k] - baseline[base + k]);
          faceDriftL1 += d;
          if (d > cellMax) cellMax = d;
        }
        cellDiffs[c] = cellMax;
        if (cellMax > faceDriftLinf) faceDriftLinf = cellMax;
      }
    }

    const driftTriggered =
      baseline !== null && (faceDriftLinf > this.quantEps || faceDriftL1 > this.maxDrift);

    const cellDeltaPairs = [];
    const matDeltaPairs = [];
    let changedCells = 0;

    // Pass 2: emit exact DBSP cell/material deltas for quantized changes or drift-threshold refreshes
    for (let c = 0; c < nCells; c++) {
      const nextSig = nextSigs[c];
      const prev = state.cellSigs.get(c) || null;
      const cellId = `${faceKey}:c${c}`;
      const matId = `${faceKey}:m${c}`;

      if (nextSig === null && prev === null) {
        continue;
      }
      if (prev !== null && nextSig === prev.sig && !(driftTriggered && cellDiffs[c] > 0)) {
        continue;
      }

      changedCells += 1;
      if (prev === null && nextSig !== null) {
        const ver = 1;
        state.cellSigs.set(c, { sig: nextSig, ver });
        cellDeltaPairs.push([1, { cellId, matId }]);
        matDeltaPairs.push([1, { matId, closureVer: ver, lawTag: `halo:${nextSig}` }]);
      } else if (prev !== null && nextSig === null) {
        state.cellSigs.delete(c);
        cellDeltaPairs.push([-1, { cellId, matId }]);
        matDeltaPairs.push([-1, { matId, closureVer: prev.ver, lawTag: `halo:${prev.sig}` }]);
      } else {
        const nextVer = prev.ver + 1;
        state.cellSigs.set(c, { sig: nextSig, ver: nextVer });
        matDeltaPairs.push([-1, { matId, closureVer: prev.ver, lawTag: `halo:${prev.sig}` }]);
        matDeltaPairs.push([1, { matId, closureVer: nextVer, lawTag: `halo:${nextSig}` }]);
      }
    }

    // If drift crossed budget solely inside zero-deadband cells (where nextSig === null && prev === null),
    // advance the face-level drift sentinel row cleanly in DBSP without causing next-step retractions.
    if (driftTriggered && changedCells === 0) {
      changedCells += 1;
      const driftCellId = `${faceKey}:drift`;
      const driftMatId = `${faceKey}:drift`;
      const prevVer = state.driftVer;
      const nextVer = prevVer + 1;
      state.driftVer = nextVer;
      if (prevVer === 0) {
        cellDeltaPairs.push([1, { cellId: driftCellId, matId: driftMatId }]);
        matDeltaPairs.push([1, { matId: driftMatId, closureVer: nextVer, lawTag: `drift:${nextVer}` }]);
      } else {
        matDeltaPairs.push([-1, { matId: driftMatId, closureVer: prevVer, lawTag: `drift:${prevVer}` }]);
        matDeltaPairs.push([1, { matId: driftMatId, closureVer: nextVer, lawTag: `drift:${nextVer}` }]);
      }
    }

    const receipt = await this.scheduler.executeEpoch({
      cellDelta: zsetFromWeighted(cellDeltaPairs),
      materialDelta: zsetFromWeighted(matDeltaPairs),
      verifyBatch: this.verifyBatch,
    });

    const isDirty =
      !state.synchronized ||
      driftTriggered ||
      receipt.dispatchedCount > 0 ||
      receipt.evictedCount > 0 ||
      changedCells > 0;
    state.synchronized = true;

    if (faceDriftLinf > this.maxObservedDrift) {
      this.maxObservedDrift = faceDriftLinf;
    }

    this.totalEvaluations += 1;
    if (isDirty) {
      this.totalDirtyFaces += 1;
      if (driftTriggered) {
        this.driftTriggeredRefreshes += 1;
      }
      state.lastTransmittedFields = new Float64Array(ghostFields);
      state.accumulatedDrift = 0.0;
    } else {
      this.totalQuietSkips += 1;
      state.accumulatedDrift = faceDriftL1;
    }

    return {
      faceKey,
      isDirty,
      changedCells,
      driftLinf: faceDriftLinf,
      driftL1: faceDriftL1,
      driftTriggered,
      accumulatedDrift: state.accumulatedDrift,
      dbspDispatched: receipt.dispatchedCount,
      dbspEvicted: receipt.evictedCount,
      dbspUnchangedSkipped: receipt.unchangedSkippedCount,
      dbspRedundantDispatches: receipt.redundantDispatchCount,
      batchEquivalent: receipt.batchEquivalent,
    };
  }

  snapshot() {
    return {
      ...this.scheduler.snapshot({ verifyBatch: this.verifyBatch }),
      totalEvaluations: this.totalEvaluations,
      totalDirtyFaces: this.totalDirtyFaces,
      totalQuietSkips: this.totalQuietSkips,
      maxObservedDrift: this.maxObservedDrift,
      driftTriggeredRefreshes: this.driftTriggeredRefreshes,
    };
  }
}

/* ============================================================================
 * Quadratic B-Spline Stencil Helpers (1-to-1 with ulgPeerComputeHaloBridge)
 * ============================================================================ */

function quadraticBSplineWeights(fx) {
  const w0 = 0.5 * (1.5 - fx) * (1.5 - fx);
  const w1 = 0.75 - (fx - 1.0) * (fx - 1.0);
  const w2 = 0.5 * (fx - 0.5) * (fx - 0.5);
  return [w0, w1, w2];
}

function clampedBSplineStencil(coord, n) {
  const c = coord < 0.5 ? 0.5 : (coord > n - 1.5 ? n - 1.5 : coord);
  let b = Math.floor(c - 0.5);
  if (b < 0) b = 0;
  if (b > n - 3) b = n - 3;
  return { base: b, weights: quadraticBSplineWeights(c - b) };
}

function gridOffset(ix, iy, iz, ny, nz) {
  return ((ix * ny + iy) * nz + iz) * ULG_HALO_FIELDS_PER_CELL;
}

/* ============================================================================
 * Worker Node & Multi-Worker Distributed Halo Runtime
 * ============================================================================ */

export class DistributedHaloWorkerNode {
  constructor({
    slab,
    nx,
    ny,
    nz,
    ghostWidth = 2,
    channelId = 'ulg.peercompute.halo.v2',
    sessionKey = null,
    allowUnkeyedTestHash = false,
  }) {
    this.slab = slab;
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    this.ghostWidth = ghostWidth;
    this.channelId = channelId;
    this.allowUnkeyedTestHash = allowUnkeyedTestHash === true;
    this.sessionKey = normalizeSessionKey(sessionKey, this.allowUnkeyedTestHash);

    this.ownedParticles = new Map(); /* id -> particle */
    this.guard = new HaloSequenceReplayGuard({
      channelId,
      receiverId: slab.peerId,
      sessionKey: this.sessionKey,
      allowUnkeyedTestHash: this.allowUnkeyedTestHash,
    });
    this.txSeqByLink = new Map();
    this.cachedNeighborGhosts = new Map(); /* 'west'|'east' -> Float64Array */
    this.lastInteriorGrid = null;
    this.migrationsOut = 0;
    this.migrationsIn = 0;
  }

  nextSeq(receiverId, packetKind, faceSide) {
    const key = `${receiverId}:${packetKind}:${faceSide}`;
    const next = (this.txSeqByLink.get(key) ?? 0) + 1;
    this.txSeqByLink.set(key, next);
    return next;
  }

  ownsX(x) {
    return x >= this.slab.xStart && x < this.slab.xEnd;
  }

  insertOwnedParticle(pt) {
    const id = pt.id;
    if (this.ownedParticles.has(id)) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.DUPLICATE_PARTICLE,
        `Worker ${this.slab.peerId} rejected duplicate particle id=${id}`
      );
    }
    this.ownedParticles.set(id, { ...pt });
  }

  scatterLocalPaddedGrid() {
    const { nx, ny, nz, ghostWidth, slab } = this;
    const cellStride = ny * nz * ULG_HALO_FIELDS_PER_CELL;
    const localNx = slab.width + 2 * ghostWidth;
    const buf = new Float64Array(localNx * cellStride);

    for (const pt of this.ownedParticles.values()) {
      const sx = clampedBSplineStencil(pt.x, nx);
      const sy = clampedBSplineStencil(pt.y, ny);
      const sz = clampedBSplineStencil(pt.z, nz);
      const m = pt.mass;
      const ppx = m * pt.vx;
      const ppy = m * pt.vy;
      const ppz = m * pt.vz;
      const h = pt.enthalpy;

      for (let dx = 0; dx < 3; dx++) {
        const gx = sx.base + dx;
        const lx = gx - slab.xStart + ghostWidth;
        if (lx < 0 || lx >= localNx) {
          throw new RangeError(
            `[distributedHaloRuntime] Particle id=${pt.id} stencil gx=${gx} exceeded ghostWidth=${ghostWidth}`
          );
        }
        for (let dy = 0; dy < 3; dy++) {
          const gy = sy.base + dy;
          for (let dz = 0; dz < 3; dz++) {
            const gz = sz.base + dz;
            const w = sx.weights[dx] * sy.weights[dy] * sz.weights[dz];
            const off = gridOffset(lx, gy, gz, ny, nz);
            buf[off + 0] += w * m;
            buf[off + 1] += w * ppx;
            buf[off + 2] += w * ppy;
            buf[off + 3] += w * ppz;
            buf[off + 4] += w * h;
          }
        }
      }
    }
    return buf;
  }

  extractOutgoingGhostSlice(localBuf, faceSide) {
    const { ny, nz, ghostWidth, slab } = this;
    const cellStride = ny * nz * ULG_HALO_FIELDS_PER_CELL;
    if (faceSide === 0) {
      return new Float64Array(localBuf.subarray(0, ghostWidth * cellStride));
    }
    const eastStart = (ghostWidth + slab.width) * cellStride;
    return new Float64Array(localBuf.subarray(eastStart, eastStart + ghostWidth * cellStride));
  }

  reduceInteriorWithCachedGhosts(localBuf) {
    const { ny, nz, ghostWidth, slab } = this;
    const cellStride = ny * nz * ULG_HALO_FIELDS_PER_CELL;
    const interior = new Float64Array(
      localBuf.subarray(ghostWidth * cellStride, (ghostWidth + slab.width) * cellStride)
    );
    const westGhost = this.cachedNeighborGhosts.get('west');
    if (westGhost) {
      for (let i = 0; i < westGhost.length; i++) {
        interior[i] += westGhost[i];
      }
    }
    const eastGhost = this.cachedNeighborGhosts.get('east');
    if (eastGhost) {
      const dstBase = (slab.width - ghostWidth) * cellStride;
      for (let i = 0; i < eastGhost.length; i++) {
        interior[dstBase + i] += eastGhost[i];
      }
    }
    this.lastInteriorGrid = interior;
    return interior;
  }

  /**
   * Advect owned particles by `dt` (loop-reflecting strictly at outer domain walls
   * `[0.5, n - 1.5]` while crossing adjacent slab cut planes freely), rejecting
   * multi-slab CFL jumps fail-closed before mutating state, and atomically popping
   * particles that crossed into an adjacent neighboring slab.
   */
  advectAndExtractMigrants(dt, slabs) {
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt < 0) {
      throw new RangeError(`[distributedHaloRuntime] dt must be finite >= 0 (got ${dt})`);
    }
    const migrantsByDstSlab = new Map(); /* dstSlabIndex -> particle[] */
    const maxX = this.nx - 1.5;
    const maxY = this.ny - 1.5;
    const maxZ = this.nz - 1.5;

    // Pass 1: compute reflected updates and validate adjacent-slab CFL invariant before mutating ownedParticles
    const updates = [];
    for (const [id, pt] of this.ownedParticles.entries()) {
      const rx = reflectIntoBounds(pt.x + pt.vx * dt, pt.vx, 0.5, maxX);
      const ry = reflectIntoBounds(pt.y + pt.vy * dt, pt.vy, 0.5, maxY);
      const rz = reflectIntoBounds(pt.z + pt.vz * dt, pt.vz, 0.5, maxZ);

      let dstIdx = this.slab.slabIndex;
      if (!this.ownsX(rx.pos)) {
        dstIdx = -1;
        for (let s = 0; s < slabs.length; s++) {
          if (rx.pos >= slabs[s].xStart && rx.pos < slabs[s].xEnd) {
            dstIdx = s;
            break;
          }
        }
        if (dstIdx < 0) {
          throw new RangeError(
            `[distributedHaloRuntime] Migrating particle id=${id} x=${rx.pos} outside all slabs`
          );
        }
        if (Math.abs(dstIdx - this.slab.slabIndex) > 1) {
          throw new RangeError(
            `[distributedHaloRuntime] CFL violation: particle id=${id} jumped across multiple slabs (${this.slab.slabIndex} -> ${dstIdx})`
          );
        }
      }
      updates.push({ id, pt, rx, ry, rz, dstIdx });
    }

    // Pass 2: commit atomically
    for (const u of updates) {
      u.pt.x = u.rx.pos;
      u.pt.y = u.ry.pos;
      u.pt.z = u.rz.pos;
      u.pt.vx = u.rx.vel;
      u.pt.vy = u.ry.vel;
      u.pt.vz = u.rz.vel;

      if (u.dstIdx !== this.slab.slabIndex) {
        // Atomic removal from source worker BEFORE transmission (zero double-counting!)
        this.ownedParticles.delete(u.id);
        let bucket = migrantsByDstSlab.get(u.dstIdx);
        if (!bucket) {
          bucket = [];
          migrantsByDstSlab.set(u.dstIdx, bucket);
        }
        bucket.push({ ...u.pt });
        this.migrationsOut += 1;
      }
    }
    return migrantsByDstSlab;
  }
}

export class DistributedHaloRuntime {
  constructor({
    nx = 16,
    ny = 8,
    nz = 8,
    numSlabs = 2,
    peerIds = null,
    ghostWidth = 2,
    ttlMs = 30_000,
    channelId = 'ulg.peercompute.halo.v2',
    sessionKey = null,
    allowUnkeyedTestHash = false,
    transport = null,
    broker = null,
    verifyDbspBatch = true,
    offloadBridgeOptions = null,
  } = {}) {
    if (!Number.isInteger(ghostWidth) || ghostWidth < 2) {
      throw new RangeError(`[distributedHaloRuntime] ghostWidth must be integer >= 2 (got ${ghostWidth})`);
    }
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    this.ghostWidth = ghostWidth;
    this.ttlMs = ttlMs;
    this.channelId = String(channelId);
    this.allowUnkeyedTestHash = allowUnkeyedTestHash === true;
    this.sessionKey = normalizeSessionKey(sessionKey, this.allowUnkeyedTestHash);

    this.slabs = partitionDomainAlongX(nx, numSlabs, peerIds, ghostWidth);
    this.broker = broker || new SpatialTileLeaseBroker({
      name: 'ulg-distributed-halo-runtime-broker',
      defaultTtlMs: ttlMs,
    });
    this.transport = transport || new InMemoryPeerChannelTransport();
    this.dbsp = new DbspHaloInvalidator({
      epochId: `${this.channelId}:dbsp`,
      verifyBatch: verifyDbspBatch,
    });
    this.offloadBridge = offloadBridgeOptions !== null
      ? new UlgClusterOffloadBridge(offloadBridgeOptions)
      : null;

    this.workers = this.slabs.map(
      (slab) =>
        new DistributedHaloWorkerNode({
          slab,
          nx,
          ny,
          nz,
          ghostWidth,
          channelId: this.channelId,
          sessionKey: this.sessionKey,
          allowUnkeyedTestHash: this.allowUnkeyedTestHash,
        })
    );
    this.haloLeases = new Map(); /* hid -> lease */
    this.stepIndex = 0;
    this.simTimeS = 0.0;
    this.initialParticleIds = new Set();

    this.metrics = {
      stepsExecuted: 0,
      haloFramesSent: 0,
      haloBytesSent: 0,
      quietHaloSkips: 0,
      migrationFramesSent: 0,
      migrationBytesSent: 0,
      totalParticlesMigrated: 0,
      leasesRenewed: 0,
    };
  }

  _haloTileId(srcSlabIndex, faceSide) {
    return `ulg:mpm:halo:${srcSlabIndex}:${faceSide === 0 ? 'west' : 'east'}`;
  }

  acquireLeases({ now = Date.now() } = {}) {
    for (const slab of this.slabs) {
      for (const [neighbor, faceSide] of [
        [slab.westNeighbor, 0],
        [slab.eastNeighbor, 1],
      ]) {
        if (neighbor < 0) continue;
        const hid = this._haloTileId(slab.slabIndex, faceSide);
        if (this.haloLeases.has(hid)) continue;
        const res = this.broker.acquireTile({
          tileId: hid,
          peerId: slab.peerId,
          ttlMs: this.ttlMs,
          metadata: { slabIndex: slab.slabIndex, faceSide, targetSlab: neighbor },
          now,
        });
        if (!res.ok) {
          throw new Error(`[distributedHaloRuntime] Failed to acquire halo lease ${hid}: ${res.reason}`);
        }
        this.haloLeases.set(hid, res.lease);
      }
    }
  }

  renewExpiringLeases({ now = Date.now(), renewThresholdRatio = 0.5 } = {}) {
    const renewWindowMs = Math.max(1, Math.floor(this.ttlMs * renewThresholdRatio));
    let renewed = 0;
    for (const [hid, lease] of this.haloLeases.entries()) {
      const remainingMs = Number(lease.expiresAt) - Number(now);
      if (remainingMs <= renewWindowMs) {
        const res = this.broker.renewTile(lease, { ttlMs: this.ttlMs, now });
        if (!res.ok) {
          throw new HaloSecurityError(
            HALO_ERR_CODES.EXPIRED,
            `Failed to renew halo lease ${hid} before expiry: ${res.reason}`
          );
        }
        this.haloLeases.set(hid, res.lease);
        renewed += 1;
        this.metrics.leasesRenewed += 1;
      }
    }
    return renewed;
  }

  releaseLeases({ reason = 'runtime-close', now = Date.now() } = {}) {
    for (const [hid, lease] of this.haloLeases.entries()) {
      try {
        this.broker.releaseTile(lease, { reason, now });
      } catch {}
      this.haloLeases.delete(hid);
    }
  }

  /**
   * Partition global particles strictly by X-slab ownership (zero duplicates)
   * and reset all cached neighbor halos and DBSP state cleanly.
   */
  loadParticles(particles) {
    if (!Array.isArray(particles)) {
      throw new TypeError('[distributedHaloRuntime] particles array is required');
    }

    const validated = [];
    const seenIds = new Set();
    for (let i = 0; i < particles.length; i++) {
      const raw = particles[i];
      if (!raw || typeof raw !== 'object') {
        throw new TypeError(`[distributedHaloRuntime] particles[${i}] must be an object`);
      }
      const pt = { id: raw.id ?? i, ...raw };
      if (seenIds.has(pt.id)) {
        throw new HaloSecurityError(
          HALO_ERR_CODES.DUPLICATE_PARTICLE,
          `Duplicate particle id=${pt.id} in initial particles`
        );
      }
      seenIds.add(pt.id);
      if (
        typeof pt.x !== 'number' || !Number.isFinite(pt.x) ||
        typeof pt.y !== 'number' || !Number.isFinite(pt.y) ||
        typeof pt.z !== 'number' || !Number.isFinite(pt.z) ||
        typeof pt.vx !== 'number' || !Number.isFinite(pt.vx) ||
        typeof pt.vy !== 'number' || !Number.isFinite(pt.vy) ||
        typeof pt.vz !== 'number' || !Number.isFinite(pt.vz) ||
        typeof pt.mass !== 'number' || !Number.isFinite(pt.mass) || pt.mass <= 0 ||
        typeof pt.enthalpy !== 'number' || !Number.isFinite(pt.enthalpy)
      ) {
        throw new RangeError(`[distributedHaloRuntime] Particle id=${pt.id} has invalid or non-finite fields`);
      }
      if (pt.y < 0 || pt.y >= this.ny || pt.z < 0 || pt.z >= this.nz) {
        throw new RangeError(`[distributedHaloRuntime] Particle id=${pt.id} (y=${pt.y}, z=${pt.z}) out of domain`);
      }
      let ownerIdx = -1;
      for (let s = 0; s < this.slabs.length; s++) {
        if (pt.x >= this.slabs[s].xStart && pt.x < this.slabs[s].xEnd) {
          ownerIdx = s;
          break;
        }
      }
      if (ownerIdx < 0) {
        throw new RangeError(`[distributedHaloRuntime] Particle id=${pt.id} x=${pt.x} out of domain`);
      }
      validated.push({ ownerIdx, pt });
    }

    for (const w of this.workers) {
      w.ownedParticles.clear();
      w.cachedNeighborGhosts.clear();
      w.lastInteriorGrid = null;
    }
    this.dbsp.reset();
    this.initialParticleIds.clear();

    for (const { ownerIdx, pt } of validated) {
      this.initialParticleIds.add(pt.id);
      this.workers[ownerIdx].insertOwnedParticle(pt);
    }
    return this.workers.map((w) => ({
      slabIndex: w.slab.slabIndex,
      peerId: w.slab.peerId,
      ownedCount: w.ownedParticles.size,
    }));
  }

  getAllParticles() {
    const out = [];
    for (const w of this.workers) {
      for (const pt of w.ownedParticles.values()) {
        out.push({ ...pt });
      }
    }
    out.sort((a, b) => Number(a.id) - Number(b.id));
    return out;
  }

  /**
   * Execute one distributed halo exchange + optional advection & cut-plane
   * migration step. Only dirty boundary faces identified by the live DBSP
   * Law-DAG scheduler transmit halo slabs; quiet faces transmit 0 bytes!
   */
  async step({ dt = 0.0, advect = true, now = Date.now() } = {}) {
    if (this.haloLeases.size === 0) {
      this.acquireLeases({ now });
    } else {
      this.renewExpiringLeases({ now });
    }
    const step = this.stepIndex;
    const { nx, ny, nz, ghostWidth } = this;
    const cellStride = ny * nz * ULG_HALO_FIELDS_PER_CELL;

    // 1. Local padded P2G scatter on every worker
    const localGrids = this.workers.map((w) => w.scatterLocalPaddedGrid());

    // 2. DBSP dirty-cell halo invalidation + selective authenticated transmission
    let haloFramesThisStep = 0;
    let haloBytesThisStep = 0;
    let quietSkipsThisStep = 0;
    const dbspFaceReceipts = [];
    const expectedIncomingHalos = new Map(); /* dstSlabIndex -> Map<peerKey, {srcSlab, srcPeerId, faceSide, epoch, packetKind, step}> */

    for (const worker of this.workers) {
      const { slab } = worker;
      const localBuf = localGrids[slab.slabIndex];

      for (const [neighborIdx, faceSide] of [
        [slab.westNeighbor, 0],
        [slab.eastNeighbor, 1],
      ]) {
        if (neighborIdx < 0) continue;
        const ghostSlice = worker.extractOutgoingGhostSlice(localBuf, faceSide);
        const faceKey = `s${slab.slabIndex}:${faceSide === 0 ? 'west' : 'east'}`;
        const dbspRes = await this.dbsp.evaluateFace(faceKey, ghostSlice);
        dbspFaceReceipts.push(dbspRes);

        if (!dbspRes.isDirty) {
          quietSkipsThisStep += 1;
          this.metrics.quietHaloSkips += 1;
          continue;
        }

        const dstWorker = this.workers[neighborIdx];
        const hid = this._haloTileId(slab.slabIndex, faceSide);
        const lease = this.haloLeases.get(hid);
        const packedBuf = packHaloSlabPayload({
          slabIndex: slab.slabIndex,
          faceSide,
          step,
          ghostWidth,
          ny,
          nz,
          fields: ghostSlice,
        });

        // Epoch-fenced PeerCompute SpatialTileLeaseBroker admission
        const admitRes = this.broker.admitBoundarySummary({
          tileId: hid,
          peerId: slab.peerId,
          epoch: lease.epoch,
          token: lease.token,
          schema: ULG_HALO_PAYLOAD_SCHEMA,
          payload: packedBuf,
          metadata: { step, srcSlab: slab.slabIndex, dstSlab: neighborIdx },
          now,
        });
        if (!admitRes.ok) {
          throw new HaloSecurityError(
            HALO_ERR_CODES.EPOCH_MISMATCH,
            `Broker rejected halo admission on ${hid}: ${admitRes.reason}`
          );
        }

        const seq = worker.nextSeq(dstWorker.slab.peerId, 'halo-slab', faceSide);
        const sealed = await sealDistributedHaloCapsule({
          channelId: this.channelId,
          packetKind: 'halo-slab',
          senderId: slab.peerId,
          receiverId: dstWorker.slab.peerId,
          slabIndex: slab.slabIndex,
          faceSide,
          step,
          simTimeS: this.simTimeS,
          epoch: lease.epoch,
          seq,
          timestampMs: now,
          ttlMs: this.ttlMs,
          particleCount: worker.ownedParticles.size,
          rawPayload: packedBuf,
          sessionKey: this.sessionKey,
          allowUnkeyedTestHash: this.allowUnkeyedTestHash,
        });

        await this.transport.send(slab.peerId, dstWorker.slab.peerId, sealed.frameBytes, {
          packetKind: 'halo-slab',
          step,
          srcSlab: slab.slabIndex,
          dstSlab: neighborIdx,
          faceSide,
          seq,
        });

        haloFramesThisStep += 1;
        haloBytesThisStep += sealed.byteLength;
        this.metrics.haloFramesSent += 1;
        this.metrics.haloBytesSent += sealed.byteLength;

        let expectedMap = expectedIncomingHalos.get(neighborIdx);
        if (!expectedMap) {
          expectedMap = new Map();
          expectedIncomingHalos.set(neighborIdx, expectedMap);
        }
        const pkey = makeExpectedPeerKey(slab.peerId, faceSide, 'halo-slab');
        expectedMap.set(pkey, {
          srcSlab: slab.slabIndex,
          srcPeerId: slab.peerId,
          faceSide,
          epoch: lease.epoch,
          packetKind: 'halo-slab',
          step,
        });
      }
    }

    // 3. Receive & fail-closed verify dirty incoming halo frames (order-independent 1-to-1 peer matching)
    for (const worker of this.workers) {
      const expectedMap = expectedIncomingHalos.get(worker.slab.slabIndex) || new Map();
      if (typeof this.transport.waitForFrames === 'function' && expectedMap.size > 0) {
        await this.transport.waitForFrames(worker.slab.peerId, expectedMap.size);
      }
      const frames = this.transport.drain(worker.slab.peerId);
      if (frames.length !== expectedMap.size) {
        throw new HaloSecurityError(
          HALO_ERR_CODES.INVALID_FRAME,
          `Worker ${worker.slab.peerId} expected ${expectedMap.size} halo frames, received ${frames.length}`
        );
      }
      for (let i = 0; i < frames.length; i++) {
        const opened = await worker.guard.openAndVerify(frames[i], {
          expectedPacketKind: 'halo-slab',
          expectedMap,
          nowMs: now,
        });
        const exp = opened.matchedExpected;
        const unpacked = unpackHaloSlabPayload(opened.rawPayload);
        if (
          unpacked.slabIndex !== exp.srcSlab ||
          unpacked.faceSide !== exp.faceSide ||
          unpacked.step !== step ||
          unpacked.ghostWidth !== ghostWidth ||
          unpacked.ny !== ny ||
          unpacked.nz !== nz
        ) {
          throw new HaloSecurityError(
            HALO_ERR_CODES.TAMPER,
            `Unpacked halo header mismatch on ${worker.slab.peerId}`
          );
        }
        for (let k = 0; k < unpacked.fields.length; k++) {
          if (!Number.isFinite(unpacked.fields[k])) {
            throw new HaloSecurityError(
              HALO_ERR_CODES.TAMPER,
              `Non-finite halo field received on ${worker.slab.peerId} at index ${k}`
            );
          }
        }
        expectedMap.delete(opened.matchKey);
        /* src east ghost (faceSide=1) lands in dst west slot; src west ghost (faceSide=0) lands in dst east slot */
        const slot = exp.faceSide === 1 ? 'west' : 'east';
        worker.cachedNeighborGhosts.set(slot, new Float64Array(unpacked.fields));
      }
      if (expectedMap.size !== 0) {
        throw new HaloSecurityError(
          HALO_ERR_CODES.INVALID_FRAME,
          `Worker ${worker.slab.peerId} missing ${expectedMap.size} expected halo peer frame(s)`
        );
      }
    }

    // 4. Reduce local interior + cached/fresh 2-cell neighbor halos & stitch global grid
    const stitchedGrid = new Float64Array(nx * cellStride);
    for (const worker of this.workers) {
      const interior = worker.reduceInteriorWithCachedGhosts(localGrids[worker.slab.slabIndex]);
      stitchedGrid.set(interior, worker.slab.xStart * cellStride);
    }
    const gridInvariants = sumGridConservedInvariants(stitchedGrid);

    // 5. Optional advection + atomic cut-plane particle migration over authenticated capsules
    let migrationsThisStep = 0;
    let migrationFramesThisStep = 0;
    if (advect && dt > 0) {
      const expectedIncomingMigs = new Map(); /* dstSlabIndex -> Map<peerKey, {srcSlab, srcPeerId, faceSide, epoch, packetKind, step}> */

      for (const worker of this.workers) {
        const migrantsByDst = worker.advectAndExtractMigrants(dt, this.slabs);
        for (const [dstIdx, plist] of migrantsByDst.entries()) {
          if (plist.length === 0) continue;
          if (Math.abs(dstIdx - worker.slab.slabIndex) > 1) {
            throw new RangeError(
              `[distributedHaloRuntime] CFL violation: non-adjacent migration (${worker.slab.slabIndex} -> ${dstIdx})`
            );
          }
          const dstWorker = this.workers[dstIdx];
          const faceSide = dstIdx > worker.slab.slabIndex ? 1 : 0;
          const hid = this._haloTileId(worker.slab.slabIndex, faceSide);
          const lease = this.haloLeases.get(hid);
          const epoch = lease ? lease.epoch : 1;
          const seq = worker.nextSeq(dstWorker.slab.peerId, 'particle-migration', faceSide);
          const rawBytes = textEncoder.encode(JSON.stringify(plist));

          const sealed = await sealDistributedHaloCapsule({
            channelId: this.channelId,
            packetKind: 'particle-migration',
            senderId: worker.slab.peerId,
            receiverId: dstWorker.slab.peerId,
            slabIndex: worker.slab.slabIndex,
            faceSide,
            step,
            simTimeS: this.simTimeS + dt,
            epoch,
            seq,
            timestampMs: now,
            ttlMs: this.ttlMs,
            particleCount: plist.length,
            rawPayload: rawBytes,
            sessionKey: this.sessionKey,
            allowUnkeyedTestHash: this.allowUnkeyedTestHash,
          });

          await this.transport.send(worker.slab.peerId, dstWorker.slab.peerId, sealed.frameBytes, {
            packetKind: 'particle-migration',
            step,
            srcSlab: worker.slab.slabIndex,
            dstSlab: dstIdx,
            faceSide,
            count: plist.length,
            seq,
          });

          migrationsThisStep += plist.length;
          migrationFramesThisStep += 1;
          this.metrics.totalParticlesMigrated += plist.length;
          this.metrics.migrationFramesSent += 1;
          this.metrics.migrationBytesSent += sealed.byteLength;

          let expectedMap = expectedIncomingMigs.get(dstIdx);
          if (!expectedMap) {
            expectedMap = new Map();
            expectedIncomingMigs.set(dstIdx, expectedMap);
          }
          const pkey = makeExpectedPeerKey(worker.slab.peerId, faceSide, 'particle-migration');
          expectedMap.set(pkey, {
            srcSlab: worker.slab.slabIndex,
            srcPeerId: worker.slab.peerId,
            faceSide,
            epoch,
            packetKind: 'particle-migration',
            step,
          });
        }
      }

      // Receive & fail-closed verify migrated particle capsules (order-independent 1-to-1 peer matching)
      for (const worker of this.workers) {
        const expectedMap = expectedIncomingMigs.get(worker.slab.slabIndex) || new Map();
        if (typeof this.transport.waitForFrames === 'function' && expectedMap.size > 0) {
          await this.transport.waitForFrames(worker.slab.peerId, expectedMap.size);
        }
        const frames = this.transport.drain(worker.slab.peerId);
        if (frames.length !== expectedMap.size) {
          throw new HaloSecurityError(
            HALO_ERR_CODES.INVALID_FRAME,
            `Worker ${worker.slab.peerId} expected ${expectedMap.size} migration frames, got ${frames.length}`
          );
        }
        for (let i = 0; i < frames.length; i++) {
          const opened = await worker.guard.openAndVerify(frames[i], {
            expectedPacketKind: 'particle-migration',
            expectedMap,
            nowMs: now,
          });
          const sanitizedList = validateAndSanitizeMigrantList(
            opened.rawPayload,
            opened.worldCapsule.particleCount,
            worker,
            nx,
            ny,
            nz
          );
          expectedMap.delete(opened.matchKey);
          for (const pt of sanitizedList) {
            worker.insertOwnedParticle(pt);
            worker.migrationsIn += 1;
          }
        }
        if (expectedMap.size !== 0) {
          throw new HaloSecurityError(
            HALO_ERR_CODES.INVALID_FRAME,
            `Worker ${worker.slab.peerId} missing ${expectedMap.size} expected migration frame(s)`
          );
        }
      }
      this.simTimeS += dt;
    }

    // 6. Verify exact global particle bijection (0 duplicates, 0 drops)
    const seenIds = new Set();
    let totalOwned = 0;
    for (const w of this.workers) {
      totalOwned += w.ownedParticles.size;
      for (const id of w.ownedParticles.keys()) {
        if (seenIds.has(id)) {
          throw new HaloSecurityError(
            HALO_ERR_CODES.DUPLICATE_PARTICLE,
            `Global bijection violation: duplicate particle id=${id}`
          );
        }
        seenIds.add(id);
      }
    }
    if (totalOwned !== this.initialParticleIds.size) {
      throw new HaloSecurityError(
        HALO_ERR_CODES.INVALID_FRAME,
        `Particle conservation violation: owned=${totalOwned} != initial=${this.initialParticleIds.size}`
      );
    }

    this.stepIndex += 1;
    this.metrics.stepsExecuted += 1;

    return {
      schema: ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA,
      step,
      simTimeS: this.simTimeS,
      stitchedGrid,
      gridInvariants,
      haloFramesThisStep,
      haloBytesThisStep,
      quietSkipsThisStep,
      migrationsThisStep,
      migrationFramesThisStep,
      totalParticles: totalOwned,
      perSlabCounts: this.workers.map((w) => w.ownedParticles.size),
      dbspFaceReceipts,
    };
  }

  /**
   * Delegate workload offload routing to `UlgClusterOffloadBridge` (local
   * browser WebWorker/WASM vs MoThRA / `computer_mesh` cluster offload).
   */
  async evaluateOffloadRoute(workload) {
    if (!this.offloadBridge) {
      this.offloadBridge = new UlgClusterOffloadBridge();
    }
    return this.offloadBridge.routeWorkload(workload);
  }
}

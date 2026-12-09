/**
 * @file peercomputeRelayAdapter.js
 * @brief ULG 2.0 Relay & TURN Delegation Adapter matching PeerCompute `src/relay-go`
 *        (libp2p Circuit Relay v2 + GossipSub + peer-directory) and `exopute-supernode`
 *        (embedded pion/turn/v4 RFC 8489 ephemeral HMAC-SHA1 TURN credentials).
 *
 * Replaces ULG's retired standalone STUN/TURN implementation in
 * `src/services/localStunTurnServer.js` while preserving a backwards-compatible
 * loopback test shim for `tests/localStunTurnServer.test.mjs`.
 */

import crypto from 'node:crypto';
import dgram from 'node:dgram';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ULG_LOCAL_STUN_TURN_SCHEMA = 'peercompute.ulg.local-stun-turn.v1';
export const ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA = 'ulg2.peercompute.relay-adapter.v1';

/**
 * Exact wire constants mirroring `peercompute/src/relay-go/main.go`.
 */
export const PEERCOMPUTE_RELAY_GO_CONTRACT = Object.freeze({
  keepaliveProtocol: '/peercompute/keepalive/1.0.0',
  directoryTopic: 'peercompute-directory',
  pubsubType: 'gossipsub',
  defaultDirectoryTtlMs: 5 * 60 * 1000,
  defaultTopicIdleTtlMs: 10 * 60 * 1000,
  defaultCircuitDurationSec: 3600,
  defaultCircuitDataMB: 64,
  defaultMaxDynamicTopics: 512,
  defaultMaxTopicsPerPeer: 16,
  defaultMaxReservationsPerIp: 32,
  defaultMaxReservationsPerAsn: 128,
  keepaliveMaxChunkBytes: 4096,
  keepaliveMaxFrames: 1024,
  keepaliveMaxTotalBytes: 256 * 1024
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolvePeerComputeRelayConfigPath() {
  if (process.env.PEERCOMPUTE_RELAY_CONFIG_PATH) {
    const p = path.resolve(process.env.PEERCOMPUTE_RELAY_CONFIG_PATH);
    if (fsSync.existsSync(p)) return p;
  }
  if (process.env.PEERCOMPUTE_ROOT) {
    for (const rel of [
      'peercompute/src/relay-go/config/relay-config.json',
      'src/relay-go/config/relay-config.json'
    ]) {
      const p = path.resolve(process.env.PEERCOMPUTE_ROOT, rel);
      if (fsSync.existsSync(p)) return p;
    }
  }
  for (const hop of ['../..', '../../..', '../../../..', '../../../../..']) {
    for (const rel of [
      'peercompute/peercompute/src/relay-go/config/relay-config.json',
      'peercompute/src/relay-go/config/relay-config.json'
    ]) {
      const candidate = path.resolve(__dirname, hop, rel);
      if (fsSync.existsSync(candidate)) return candidate;
    }
  }
  return path.resolve(__dirname, '../../../../../peercompute/peercompute/src/relay-go/config/relay-config.json');
}

export const DEFAULT_PEERCOMPUTE_RELAY_CONFIG_PATH = resolvePeerComputeRelayConfigPath();

/**
 * Mint RFC 8489 / Coturn / pion/turn/v4 ephemeral HMAC-SHA1 TURN credentials
 * matching `peercompute/tests/runtime/cross-machine-chrome-supernode.mjs` and
 * `exopute-supernode -turn-secret <secret>`.
 *
 * Format:
 *   username   = `${expiryEpochSec}:${userTag}`
 *   credential = HMAC-SHA1(secret, username).toString('base64')
 */
export function mintExoputeEphemeralTurnCredentials(
  secret,
  { userTag = 'ulg-peer', ttlSec = 600, nowEpochSec = Math.floor(Date.now() / 1000) } = {}
) {
  if (typeof secret !== 'string' || secret.length < 8) {
    throw new RangeError('[peercomputeRelayAdapter] TURN shared secret must be a string of length >= 8');
  }
  if (typeof nowEpochSec !== 'number' || !Number.isFinite(nowEpochSec) || nowEpochSec < 0) {
    throw new RangeError('[peercomputeRelayAdapter] nowEpochSec must be a finite non-negative number');
  }
  if (typeof ttlSec !== 'number' || !Number.isFinite(ttlSec) || ttlSec <= 0) {
    throw new RangeError('[peercomputeRelayAdapter] ttlSec must be a finite positive number');
  }
  const ttl = Math.max(1, Math.min(86400, Math.trunc(ttlSec)));
  const cleanTag = String(userTag || 'ulg-peer').replace(/[^a-zA-Z0-9._-]/g, '-');
  const expiresAtEpochSec = Math.trunc(nowEpochSec) + ttl;
  const username = `${expiresAtEpochSec}:${cleanTag}`;
  const credential = crypto.createHmac('sha1', secret).update(username, 'utf8').digest('base64');
  return Object.freeze({
    schema: 'exopute.supernode.ephemeral-turn-cred.v1',
    username,
    credential,
    userTag: cleanTag,
    ttlSec: ttl,
    expiresAtEpochSec
  });
}

/**
 * Verify an `exopute-supernode` RFC 8489 ephemeral HMAC-SHA1 TURN credential
 * using constant-time digest comparison and strict expiry enforcement.
 */
export function verifyExoputeEphemeralTurnCredentials(
  secret,
  username,
  credential,
  { nowEpochSec = Math.floor(Date.now() / 1000) } = {}
) {
  if (typeof secret !== 'string' || secret.length < 8) {
    return { valid: false, reason: 'invalid_secret' };
  }
  if (typeof username !== 'string' || typeof credential !== 'string') {
    return { valid: false, reason: 'invalid_argument_types' };
  }
  if (typeof nowEpochSec !== 'number' || !Number.isFinite(nowEpochSec)) {
    return { valid: false, reason: 'invalid_now_epoch' };
  }
  const colonIdx = username.indexOf(':');
  if (colonIdx <= 0) {
    return { valid: false, reason: 'malformed_ephemeral_username' };
  }
  const expiryPart = username.slice(0, colonIdx);
  if (!/^\d+$/.test(expiryPart)) {
    return { valid: false, reason: 'malformed_ephemeral_username' };
  }
  const expiry = Number(expiryPart);
  if (!Number.isSafeInteger(expiry)) {
    return { valid: false, reason: 'malformed_ephemeral_username' };
  }
  if (expiry <= Math.trunc(nowEpochSec)) {
    return { valid: false, reason: 'credential_expired', expiresAtEpochSec: expiry };
  }
  const expected = crypto.createHmac('sha1', secret).update(username, 'utf8').digest('base64');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(credential, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'hmac_mismatch' };
  }
  return {
    valid: true,
    reason: 'ok',
    userTag: username.slice(colonIdx + 1),
    expiresAtEpochSec: expiry
  };
}

/**
 * Build CLI arguments for launching PeerCompute / Colin's native Go `exopute-supernode`.
 */
export function buildExoputeSupernodeArgs({
  turnBind = '0.0.0.0:3478',
  turnPublicIp = '127.0.0.1',
  turnSecret,
  listenWs = '/ip4/0.0.0.0/tcp/0/ws',
  listenTcp = '/ip4/0.0.0.0/tcp/0',
  wgUdp = '0.0.0.0:0',
  statusHttp = '127.0.0.1:9099'
} = {}) {
  if (!turnSecret || typeof turnSecret !== 'string') {
    throw new RangeError('[peercomputeRelayAdapter] turnSecret is required for exopute-supernode');
  }
  return Object.freeze([
    '-turn-udp', String(turnBind),
    '-turn-public-ip', String(turnPublicIp),
    '-turn-secret', String(turnSecret),
    '-listen-ws', String(listenWs),
    '-listen-tcp', String(listenTcp),
    '-wg-udp', String(wgUdp),
    '-status-http', String(statusHttp)
  ]);
}

/**
 * Load PeerCompute `src/relay-go/config/relay-config.json` and normalize its
 * Circuit Relay v2 / GossipSub / WebRTC ICE settings for ULG 2.0.
 */
export async function loadPeerComputeRelayConfig(configPath = DEFAULT_PEERCOMPUTE_RELAY_CONFIG_PATH) {
  const raw = JSON.parse(await fs.readFile(configPath, 'utf8'));
  return Object.freeze({
    schema: ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA,
    configPath,
    contract: PEERCOMPUTE_RELAY_GO_CONTRACT,
    bootstrapPeers: Object.freeze([...(raw.bootstrapPeers || [])]),
    pubsubType: String(raw.pubsubType || PEERCOMPUTE_RELAY_GO_CONTRACT.pubsubType),
    gossipsub: Object.freeze({ ...(raw.gossipsub || {}) }),
    webrtc: Object.freeze({ ...(raw.webrtc || {}) })
  });
}

/**
 * Build WebRTC `RTCIceServer[]` entries targeting an `exopute-supernode` or
 * `peercompute/src/relay-go` endpoint using ephemeral HMAC-SHA1 TURN credentials.
 */
export function buildExoputeIceConfiguration({
  host,
  port = 3478,
  turnSecret,
  userTag = 'ulg-peer',
  ttlSec = 600,
  includeTcp = true,
  iceTransportPolicy = 'all',
  extraStunUrls = []
} = {}) {
  if (!host) {
    throw new RangeError('[peercomputeRelayAdapter] host is required');
  }
  const creds = mintExoputeEphemeralTurnCredentials(turnSecret, { userTag, ttlSec });
  const stunUrls = [`stun:${host}:${port}`, ...extraStunUrls];
  const turnUrls = [`turn:${host}:${port}?transport=udp`];
  if (includeTcp) turnUrls.push(`turn:${host}:${port}?transport=tcp`);
  return Object.freeze({
    schema: ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA,
    delegationTarget: 'exopute-supernode',
    iceTransportPolicy: iceTransportPolicy === 'relay' ? 'relay' : 'all',
    expiresAtEpochSec: creds.expiresAtEpochSec,
    iceServers: Object.freeze([
      Object.freeze({ urls: Object.freeze(stunUrls) }),
      Object.freeze({
        urls: Object.freeze(turnUrls),
        username: creds.username,
        credential: creds.credential
      })
    ])
  });
}

/* ── RFC 5389 / RFC 5766 Wire Helpers + Loopback Compatibility Shim ────────── */

const STUN_MAGIC_COOKIE = 0x2112a442;
const FINGERPRINT_XOR = 0x5354554e;

const MSG_BINDING_REQUEST = 0x0001;
const MSG_BINDING_SUCCESS = 0x0101;
const MSG_ALLOCATE_REQUEST = 0x0003;
const MSG_ALLOCATE_SUCCESS = 0x0103;
const MSG_ALLOCATE_ERROR = 0x0113;
const MSG_REFRESH_REQUEST = 0x0004;
const MSG_REFRESH_SUCCESS = 0x0104;
const MSG_REFRESH_ERROR = 0x0114;
const MSG_CREATE_PERM_REQUEST = 0x0008;
const MSG_CREATE_PERM_SUCCESS = 0x0108;
const MSG_CREATE_PERM_ERROR = 0x0118;
const MSG_CHANNEL_BIND_REQUEST = 0x0009;
const MSG_CHANNEL_BIND_SUCCESS = 0x0109;
const MSG_CHANNEL_BIND_ERROR = 0x0119;
const MSG_SEND_INDICATION = 0x0016;
const MSG_DATA_INDICATION = 0x0017;

const ATTR_USERNAME = 0x0006;
const ATTR_MESSAGE_INTEGRITY = 0x0008;
const ATTR_ERROR_CODE = 0x0009;
const ATTR_CHANNEL_NUMBER = 0x000c;
const ATTR_LIFETIME = 0x000d;
const ATTR_XOR_PEER_ADDRESS = 0x0012;
const ATTR_DATA = 0x0013;
const ATTR_REALM = 0x0014;
const ATTR_NONCE = 0x0015;
const ATTR_XOR_RELAYED_ADDRESS = 0x0016;
const ATTR_REQUESTED_TRANSPORT = 0x0019;
const ATTR_XOR_MAPPED_ADDRESS = 0x0020;
const ATTR_FINGERPRINT = 0x8028;

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function ipv4ToUint32(ip) {
  const clean = String(ip || '127.0.0.1').replace(/^::ffff:/, '');
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10) & 0xff);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return 0x7f000001;
  }
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

function uint32ToIpv4(val) {
  return `${(val >>> 24) & 0xff}.${(val >>> 16) & 0xff}.${(val >>> 8) & 0xff}.${val & 0xff}`;
}

export function encodeXorAddressAttr(ip, port) {
  const buf = Buffer.alloc(8);
  buf[0] = 0x00;
  buf[1] = 0x01;
  buf.writeUInt16BE((port ^ (STUN_MAGIC_COOKIE >>> 16)) & 0xffff, 2);
  buf.writeUInt32BE((ipv4ToUint32(ip) ^ STUN_MAGIC_COOKIE) >>> 0, 4);
  return buf;
}

export function decodeXorAddressAttr(buf) {
  if (!buf || buf.length < 8 || buf[1] !== 0x01) return null;
  const port = (buf.readUInt16BE(2) ^ (STUN_MAGIC_COOKIE >>> 16)) & 0xffff;
  const ipNum = (buf.readUInt32BE(4) ^ STUN_MAGIC_COOKIE) >>> 0;
  return { ip: uint32ToIpv4(ipNum), port };
}

function encodeErrorCodeAttr(code, reason) {
  const reasonBuf = Buffer.from(String(reason || 'Error'), 'utf8');
  const buf = Buffer.alloc(4 + reasonBuf.length);
  buf[2] = Math.floor(code / 100) & 0x07;
  buf[3] = code % 100;
  reasonBuf.copy(buf, 4);
  return buf;
}

function encodeUInt32Attr(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(v >>> 0, 0);
  return b;
}

function packAttr(type, valBuf) {
  const len = valBuf.length;
  const pad = (4 - (len % 4)) % 4;
  const out = Buffer.alloc(4 + len + pad);
  out.writeUInt16BE(type, 0);
  out.writeUInt16BE(len, 2);
  valBuf.copy(out, 4);
  return out;
}

export function buildStunMessage(msgType, txId, attrs = [], { hmacKey = null, addFingerprint = true } = {}) {
  let body = Buffer.concat(attrs.map(({ type, value }) => packAttr(type, value)));
  const header = Buffer.alloc(20);
  header.writeUInt16BE(msgType & 0x3fff, 0);
  header.writeUInt32BE(STUN_MAGIC_COOKIE, 4);
  txId.copy(header, 8, 0, 12);

  if (hmacKey) {
    header.writeUInt16BE(body.length + 24, 2);
    const mac = crypto.createHmac('sha1', hmacKey).update(Buffer.concat([header, body])).digest();
    body = Buffer.concat([body, packAttr(ATTR_MESSAGE_INTEGRITY, mac)]);
  }
  if (addFingerprint) {
    header.writeUInt16BE(body.length + 8, 2);
    const crc = (crc32(Buffer.concat([header, body])) ^ FINGERPRINT_XOR) >>> 0;
    body = Buffer.concat([body, packAttr(ATTR_FINGERPRINT, encodeUInt32Attr(crc))]);
  } else {
    header.writeUInt16BE(body.length, 2);
  }
  return Buffer.concat([header, body]);
}

export function parseStunMessage(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 20) return null;
  if ((buf[0] & 0xc0) !== 0x00 || buf.readUInt32BE(4) !== STUN_MAGIC_COOKIE) return null;
  const msgType = buf.readUInt16BE(0);
  const msgLen = buf.readUInt16BE(2);
  if (20 + msgLen > buf.length) return null;
  const txId = Buffer.from(buf.subarray(8, 20));
  const attrs = [];
  let cursor = 20;
  const end = 20 + msgLen;
  let seenMessageIntegrity = false;
  while (cursor + 4 <= end) {
    const type = buf.readUInt16BE(cursor);
    const len = buf.readUInt16BE(cursor + 2);
    const valueStart = cursor + 4;
    if (valueStart + len > end) break;
    const attr = { type, offset: cursor, length: len, value: buf.subarray(valueStart, valueStart + len) };
    cursor = valueStart + len + ((4 - (len % 4)) % 4);
    if (seenMessageIntegrity) {
      if (type === ATTR_FINGERPRINT) {
        attrs.push(attr);
      }
      continue;
    }
    attrs.push(attr);
    if (type === ATTR_MESSAGE_INTEGRITY) {
      seenMessageIntegrity = true;
    }
  }
  return { msgType, msgLen, txId, attrs, raw: buf.subarray(0, end) };
}

function computeLongTermKey(username, realm, password) {
  return crypto.createHash('md5').update(`${username}:${realm}:${password}`, 'utf8').digest();
}

function verifyMessageIntegrity(parsed, hmacKey) {
  const mi = parsed.attrs.find((a) => a.type === ATTR_MESSAGE_INTEGRITY);
  if (!mi || mi.length !== 20) return false;
  const signedLen = mi.offset - 20 + 24;
  const prefix = Buffer.from(parsed.raw.subarray(0, mi.offset));
  prefix.writeUInt16BE(signedLen, 2);
  const expected = crypto.createHmac('sha1', hmacKey).update(prefix).digest();
  return crypto.timingSafeEqual(expected, mi.value);
}

/**
 * Create a delegated STUN/TURN handle backed by `exopute-supernode` / `peercompute/src/relay-go`
 * in external mode, or a loopback RFC 5389/5766 compatibility shim when no external supernode
 * endpoint is supplied (preserving full backwards compatibility for existing ULG unit tests).
 */
export async function createPeerComputeTurnDelegationServer({
  mode = 'auto',
  supernodeEndpoint = null,
  turnSecret = null,
  relayConfigPath = null,
  host = '127.0.0.1',
  relayAddress = null,
  port = 0,
  realm = 'ulg.local',
  username = 'ulg-peer',
  password = 'ulg-local-turn-secret',
  defaultLifetimeSec = 600
} = {}) {
  // External delegation path: delegate directly to PeerCompute relay-go / exopute-supernode
  if (mode === 'exopute-supernode' || supernodeEndpoint) {
    if (typeof turnSecret !== 'string' || turnSecret.length < 8) {
      throw new RangeError(
        '[peercomputeRelayAdapter] Explicit turnSecret (length >= 8) is required in exopute-supernode mode (no fallback secret allowed)'
      );
    }
    const endpoint = supernodeEndpoint || { host: relayAddress || host, port: port || 3478 };
    const secret = turnSecret;
    const ice = buildExoputeIceConfiguration({
      host: endpoint.host,
      port: endpoint.port,
      turnSecret: secret,
      userTag: username,
      ttlSec: defaultLifetimeSec
    });
    const relayConfig = relayConfigPath ? await loadPeerComputeRelayConfig(relayConfigPath) : null;
    const stunUrl = `stun:${endpoint.host}:${endpoint.port}`;
    const turnUrl = `turn:${endpoint.host}:${endpoint.port}?transport=udp`;
    return Object.freeze({
      schema: ULG_LOCAL_STUN_TURN_SCHEMA,
      adapterSchema: ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA,
      delegatedTo: 'exopute-supernode',
      relayContract: PEERCOMPUTE_RELAY_GO_CONTRACT,
      relayConfig,
      host: endpoint.host,
      port: endpoint.port,
      realm,
      username: ice.iceServers[1].username,
      password: ice.iceServers[1].credential,
      stunUrl,
      turnUrl,
      mintCredentials(userTag = username, ttlSec = defaultLifetimeSec) {
        return mintExoputeEphemeralTurnCredentials(secret, { userTag, ttlSec });
      },
      getIceServers() {
        return ice.iceServers;
      },
      getStats() {
        return Object.freeze({ delegatedTo: 'exopute-supernode', activeAllocations: 0 });
      },
      async close() { /* external supernode lifecycle managed by PeerCompute */ }
    });
  }

  // Loopback compatibility shim (for local RFC 5389/5766 unit verification)
  const socket = dgram.createSocket('udp4');
  const resolvedRelayAddr = String(relayAddress || (host === '0.0.0.0' ? '127.0.0.1' : host));
  const nonce = crypto.randomBytes(12).toString('hex');
  const staticHmacKey = computeLongTermKey(username, realm, password);
  const allocations = new Map();
  let closed = false;

  const stats = {
    stunBindingRequests: 0,
    turnAllocations: 0,
    turnRefreshes: 0,
    permissionsCreated: 0,
    channelBinds: 0,
    sendIndications: 0,
    dataIndications: 0,
    channelDataFramesIn: 0,
    channelDataFramesOut: 0,
    relayedPackets: 0,
    relayedBytes: 0,
    authChallenges: 0,
    authFailures: 0
  };

  const effectiveTurnSecret =
    typeof turnSecret === 'string' && turnSecret.length >= 8
      ? turnSecret
      : (typeof password === 'string' && password.length >= 8 ? password : null);

  function resolveHmacKeyForUser(reqUser) {
    if (reqUser === username) return staticHmacKey;
    if (effectiveTurnSecret && reqUser.includes(':')) {
      const colonIdx = reqUser.indexOf(':');
      const expiryPart = reqUser.slice(0, colonIdx);
      if (/^\d+$/.test(expiryPart)) {
        const expiry = Number(expiryPart);
        if (Number.isSafeInteger(expiry) && expiry > Math.floor(Date.now() / 1000)) {
          const ephemPass = crypto.createHmac('sha1', effectiveTurnSecret).update(reqUser, 'utf8').digest('base64');
          return computeLongTermKey(reqUser, realm, ephemPass);
        }
      }
    }
    return null;
  }

  function clientKey(rinfo) {
    return `${String(rinfo.address).replace(/^::ffff:/, '')}:${rinfo.port}`;
  }

  function destroyAllocation(key) {
    const alloc = allocations.get(key);
    if (!alloc) return;
    allocations.delete(key);
    if (alloc.timer) clearTimeout(alloc.timer);
    try { alloc.relaySocket.close(); } catch { /* ignore */ }
  }

  function refreshAllocationTimer(key, alloc, lifetimeSec) {
    if (alloc.timer) clearTimeout(alloc.timer);
    const sec = Math.max(0, Math.min(3600, Math.trunc(Number(lifetimeSec) || 0)));
    if (sec === 0) {
      destroyAllocation(key);
      return 0;
    }
    alloc.expiresAt = Date.now() + sec * 1000;
    alloc.timer = setTimeout(() => destroyAllocation(key), sec * 1000);
    alloc.timer.unref?.();
    return sec;
  }

  async function createAllocation(rinfo, lifetimeSec) {
    const key = clientKey(rinfo);
    const existing = allocations.get(key);
    if (existing) {
      const lt = refreshAllocationTimer(key, existing, lifetimeSec || defaultLifetimeSec);
      return { alloc: existing, lifetimeSec: lt };
    }
    const relaySocket = dgram.createSocket('udp4');
    await new Promise((resolve, reject) => {
      const onBindError = (err) => reject(err);
      relaySocket.once('error', onBindError);
      relaySocket.bind(0, host, () => {
        relaySocket.off('error', onBindError);
        resolve();
      });
    });
    relaySocket.on('error', () => {
      destroyAllocation(key);
    });
    const rAddr = relaySocket.address();
    const alloc = {
      key,
      clientIp: String(rinfo.address).replace(/^::ffff:/, ''),
      clientPort: rinfo.port,
      relayIp: resolvedRelayAddr,
      relayPort: rAddr.port,
      relaySocket,
      permissions: new Set(),
      channelsByNum: new Map(),
      channelsByPeer: new Map(),
      expiresAt: 0,
      timer: null
    };
    const lt = refreshAllocationTimer(key, alloc, lifetimeSec || defaultLifetimeSec);
    allocations.set(key, alloc);
    stats.turnAllocations += 1;

    relaySocket.on('message', (data, peerInfo) => {
      if (closed || !allocations.has(key)) return;
      const peerIp = String(peerInfo.address).replace(/^::ffff:/, '');
      const peerPort = peerInfo.port;
      if (!alloc.permissions.has(peerIp)) return;
      const chNum = alloc.channelsByPeer.get(`${peerIp}:${peerPort}`);
      stats.relayedPackets += 1;
      stats.relayedBytes += data.length;
      if (chNum !== undefined) {
        const frame = Buffer.alloc(4 + data.length);
        frame.writeUInt16BE(chNum, 0);
        frame.writeUInt16BE(data.length, 2);
        data.copy(frame, 4);
        stats.channelDataFramesOut += 1;
        socket.send(frame, alloc.clientPort, alloc.clientIp);
      } else {
        const msg = buildStunMessage(MSG_DATA_INDICATION, crypto.randomBytes(12), [
          { type: ATTR_XOR_PEER_ADDRESS, value: encodeXorAddressAttr(peerIp, peerPort) },
          { type: ATTR_DATA, value: data }
        ], { hmacKey: null, addFingerprint: false });
        stats.dataIndications += 1;
        socket.send(msg, alloc.clientPort, alloc.clientIp);
      }
    });
    return { alloc, lifetimeSec: lt };
  }

  function sendAuthChallenge(errorType, txId, rinfo) {
    stats.authChallenges += 1;
    const reply = buildStunMessage(errorType, txId, [
      { type: ATTR_ERROR_CODE, value: encodeErrorCodeAttr(401, 'Unauthorized') },
      { type: ATTR_REALM, value: Buffer.from(realm, 'utf8') },
      { type: ATTR_NONCE, value: Buffer.from(nonce, 'utf8') }
    ], { hmacKey: null, addFingerprint: true });
    socket.send(reply, rinfo.port, rinfo.address);
  }

  function authenticate(parsed, errorType, rinfo) {
    const userAttr = parsed.attrs.find((a) => a.type === ATTR_USERNAME);
    const realmAttr = parsed.attrs.find((a) => a.type === ATTR_REALM);
    const nonceAttr = parsed.attrs.find((a) => a.type === ATTR_NONCE);
    const miAttr = parsed.attrs.find((a) => a.type === ATTR_MESSAGE_INTEGRITY);
    if (!userAttr || !realmAttr || !nonceAttr || !miAttr) {
      sendAuthChallenge(errorType, parsed.txId, rinfo);
      return null;
    }
    if (realmAttr.value.toString('utf8') !== realm || nonceAttr.value.toString('utf8') !== nonce) {
      stats.authFailures += 1;
      sendAuthChallenge(errorType, parsed.txId, rinfo);
      return null;
    }
    const key = resolveHmacKeyForUser(userAttr.value.toString('utf8'));
    if (!key || !verifyMessageIntegrity(parsed, key)) {
      stats.authFailures += 1;
      sendAuthChallenge(errorType, parsed.txId, rinfo);
      return null;
    }
    return key;
  }

  socket.on('message', async (msg, rinfo) => {
    if (closed || !msg || msg.length < 4) return;
    if ((msg[0] & 0xc0) === 0x40) {
      const chNum = msg.readUInt16BE(0);
      const dataLen = msg.readUInt16BE(2);
      if (4 + dataLen > msg.length) return;
      const alloc = allocations.get(clientKey(rinfo));
      const target = alloc?.channelsByNum.get(chNum);
      if (!target) return;
      const payload = msg.subarray(4, 4 + dataLen);
      stats.channelDataFramesIn += 1;
      stats.relayedPackets += 1;
      stats.relayedBytes += payload.length;
      alloc.relaySocket.send(payload, target.port, target.ip);
      return;
    }
    const parsed = parseStunMessage(msg);
    if (!parsed) return;
    const srcIp = String(rinfo.address).replace(/^::ffff:/, '');

    if (parsed.msgType === MSG_BINDING_REQUEST) {
      stats.stunBindingRequests += 1;
      socket.send(buildStunMessage(MSG_BINDING_SUCCESS, parsed.txId, [
        { type: ATTR_XOR_MAPPED_ADDRESS, value: encodeXorAddressAttr(srcIp, rinfo.port) }
      ], { hmacKey: null, addFingerprint: true }), rinfo.port, rinfo.address);
      return;
    }
    if (parsed.msgType === MSG_ALLOCATE_REQUEST) {
      const key = authenticate(parsed, MSG_ALLOCATE_ERROR, rinfo);
      if (!key) return;
      const reqTrans = parsed.attrs.find((a) => a.type === ATTR_REQUESTED_TRANSPORT);
      if (reqTrans && reqTrans.length >= 1 && reqTrans.value[0] !== 17) {
        socket.send(buildStunMessage(MSG_ALLOCATE_ERROR, parsed.txId, [
          { type: ATTR_ERROR_CODE, value: encodeErrorCodeAttr(442, 'Unsupported Transport Protocol') }
        ], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
        return;
      }
      const ltAttr = parsed.attrs.find((a) => a.type === ATTR_LIFETIME);
      const reqLt = ltAttr && ltAttr.length >= 4 ? ltAttr.value.readUInt32BE(0) : defaultLifetimeSec;
      const { alloc, lifetimeSec } = await createAllocation(rinfo, reqLt || defaultLifetimeSec);
      socket.send(buildStunMessage(MSG_ALLOCATE_SUCCESS, parsed.txId, [
        { type: ATTR_XOR_RELAYED_ADDRESS, value: encodeXorAddressAttr(alloc.relayIp, alloc.relayPort) },
        { type: ATTR_LIFETIME, value: encodeUInt32Attr(lifetimeSec) },
        { type: ATTR_XOR_MAPPED_ADDRESS, value: encodeXorAddressAttr(srcIp, rinfo.port) }
      ], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
      return;
    }
    if (parsed.msgType === MSG_REFRESH_REQUEST) {
      const key = authenticate(parsed, MSG_REFRESH_ERROR, rinfo);
      if (!key) return;
      const cKey = clientKey(rinfo);
      const alloc = allocations.get(cKey);
      if (!alloc) {
        socket.send(buildStunMessage(MSG_REFRESH_ERROR, parsed.txId, [
          { type: ATTR_ERROR_CODE, value: encodeErrorCodeAttr(437, 'Allocation Mismatch') }
        ], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
        return;
      }
      stats.turnRefreshes += 1;
      const ltAttr = parsed.attrs.find((a) => a.type === ATTR_LIFETIME);
      const reqLt = ltAttr && ltAttr.length >= 4 ? ltAttr.value.readUInt32BE(0) : defaultLifetimeSec;
      const lt = refreshAllocationTimer(cKey, alloc, reqLt);
      socket.send(buildStunMessage(MSG_REFRESH_SUCCESS, parsed.txId, [
        { type: ATTR_LIFETIME, value: encodeUInt32Attr(lt) }
      ], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
      return;
    }
    if (parsed.msgType === MSG_CREATE_PERM_REQUEST) {
      const key = authenticate(parsed, MSG_CREATE_PERM_ERROR, rinfo);
      if (!key) return;
      const alloc = allocations.get(clientKey(rinfo));
      if (!alloc) {
        socket.send(buildStunMessage(MSG_CREATE_PERM_ERROR, parsed.txId, [
          { type: ATTR_ERROR_CODE, value: encodeErrorCodeAttr(437, 'Allocation Mismatch') }
        ], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
        return;
      }
      for (const a of parsed.attrs) {
        if (a.type === ATTR_XOR_PEER_ADDRESS) {
          const decoded = decodeXorAddressAttr(a.value);
          if (decoded) {
            alloc.permissions.add(decoded.ip);
            stats.permissionsCreated += 1;
          }
        }
      }
      socket.send(buildStunMessage(MSG_CREATE_PERM_SUCCESS, parsed.txId, [], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
      return;
    }
    if (parsed.msgType === MSG_CHANNEL_BIND_REQUEST) {
      const key = authenticate(parsed, MSG_CHANNEL_BIND_ERROR, rinfo);
      if (!key) return;
      const alloc = allocations.get(clientKey(rinfo));
      const chAttr = parsed.attrs.find((a) => a.type === ATTR_CHANNEL_NUMBER);
      const peerAttr = parsed.attrs.find((a) => a.type === ATTR_XOR_PEER_ADDRESS);
      const peer = peerAttr ? decodeXorAddressAttr(peerAttr.value) : null;
      const chNum = chAttr && chAttr.length >= 2 ? chAttr.value.readUInt16BE(0) : 0;
      if (!alloc || !peer || chNum < 0x4000 || chNum > 0x7fff) {
        socket.send(buildStunMessage(MSG_CHANNEL_BIND_ERROR, parsed.txId, [
          { type: ATTR_ERROR_CODE, value: encodeErrorCodeAttr(400, 'Bad Request') }
        ], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
        return;
      }
      alloc.permissions.add(peer.ip);
      alloc.channelsByNum.set(chNum, peer);
      alloc.channelsByPeer.set(`${peer.ip}:${peer.port}`, chNum);
      stats.channelBinds += 1;
      socket.send(buildStunMessage(MSG_CHANNEL_BIND_SUCCESS, parsed.txId, [], { hmacKey: key, addFingerprint: true }), rinfo.port, rinfo.address);
      return;
    }
    if (parsed.msgType === MSG_SEND_INDICATION) {
      const alloc = allocations.get(clientKey(rinfo));
      const peerAttr = parsed.attrs.find((a) => a.type === ATTR_XOR_PEER_ADDRESS);
      const dataAttr = parsed.attrs.find((a) => a.type === ATTR_DATA);
      const peer = peerAttr ? decodeXorAddressAttr(peerAttr.value) : null;
      if (!alloc || !peer || !dataAttr || !alloc.permissions.has(peer.ip)) return;
      stats.sendIndications += 1;
      stats.relayedPackets += 1;
      stats.relayedBytes += dataAttr.value.length;
      alloc.relaySocket.send(dataAttr.value, peer.port, peer.ip);
    }
  });

  await new Promise((resolve, reject) => {
    const onBindError = (err) => reject(err);
    socket.once('error', onBindError);
    socket.bind(port, host, () => {
      socket.off('error', onBindError);
      resolve();
    });
  });
  socket.on('error', () => { /* ignore transient UDP socket errors in loopback shim */ });
  const addr = socket.address();
  const bindIp = resolvedRelayAddr;
  const stunUrl = `stun:${bindIp}:${addr.port}`;
  const turnUrl = `turn:${bindIp}:${addr.port}?transport=udp`;

  return Object.freeze({
    schema: ULG_LOCAL_STUN_TURN_SCHEMA,
    adapterSchema: ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA,
    delegatedTo: 'peercompute-relay-adapter-loopback',
    relayContract: PEERCOMPUTE_RELAY_GO_CONTRACT,
    host: bindIp,
    port: addr.port,
    realm,
    username,
    password,
    stunUrl,
    turnUrl,
    mintCredentials(userTag = username, ttlSec = defaultLifetimeSec) {
      return mintExoputeEphemeralTurnCredentials(effectiveTurnSecret, { userTag, ttlSec });
    },
    getIceServers() {
      return Object.freeze([
        Object.freeze({ urls: [stunUrl] }),
        Object.freeze({ urls: [turnUrl], username, credential: password })
      ]);
    },
    getStats() {
      return Object.freeze({ ...stats, activeAllocations: allocations.size });
    },
    async close() {
      if (closed) return;
      closed = true;
      for (const k of [...allocations.keys()]) destroyAllocation(k);
      await new Promise((resolve) => {
        try { socket.close(() => resolve()); } catch { resolve(); }
      });
    }
  });
}

// Official PeerCompute Multiplayer Workbench & Distributed Compute Resource Pool
// for the ULG 3D Emergent Material Workshop (`src/runtime/unified/workshopPeerComputeMultiplayer.js`).
//
// Strictly dogfoods ULG's canonical `src/runtime/peercomputeCore.js`:
//   - `NodeKernel` (libp2p Gossipsub + direct WebRTC + STUN/TURN) + instant same-origin
//     `BroadcastChannel` + optional custom WebSocket relay (`?room=&relay=`) + injectable
//     loopback testBus for deterministic Node unit testing.
//   - `SpatialTileLeaseBroker`: leases BOTH the Shared Collaborative Main Bench (`bench:shared-main`)
//     AND non-overlapping Personal Peer Workbench Zones (`bench:peer-<id>`) in the shared 3D space,
//     plus authoritative GPU simulation ownership per bench with automatic failover on peer exit.
//   - `ComputeManager` + `ReservationLedger` + `StateManager` + `GPUHubManager` + `probeCapabilities`:
//     pools peer GPU/CPU compute resources across connected peers to shard heavy simulation & Eshkol
//     Tier-1 component closure distillation sweeps (`eshkol-distill-sample`) and delegate live bench
//     simulation steps (`sim-bench-step`) with epoch fencing, CAS single-winner claims, StateManager
//     admission, and automatic local GPU failover.
//
// Pure JS (zero DOM dependencies) — shared by `ulgWorkshopDemo.js` and Node unit tests.

import {
  ComputeManager,
  GPUHubManager,
  NodeKernel,
  ReservationLedger,
  SpatialTileLeaseBroker,
  StateManager,
  inferHardwareTier,
  probeCapabilities
} from '../peercomputeCore.js';

export const WORKSHOP_PEERCOMPUTE_MP_SCHEMA = 'ulg.workshop.peercompute-multiplayer.v1';
export const WORKSHOP_SHARED_BENCH_ID = 'bench:shared-main';

const PEERCOMPUTE_RELAY_CONFIG_PATHS = Object.freeze([
  './peercompute-relay.json',
  './relay-config.json',
  './net-config.json'
]);

const DEFAULT_PEERCOMPUTE_RELAY_CONFIG = Object.freeze({
  bootstrapPeers: Object.freeze([
    '/dns4/secretworkshop.net/tcp/443/wss/p2p/12D3KooWG27Q2pJ8X8v9wA3xF6x4sM3sW7v8M3W9b4N7Q2pJ8X8v'
  ]),
  pubsubType: 'gossipsub',
  gossipsub: Object.freeze({
    allowPublishToZeroTopicPeers: true,
    emitSelf: false
  }),
  webrtc: Object.freeze({
    iceServers: Object.freeze([
      Object.freeze({ urls: 'stun:stun.l.google.com:19302' }),
      Object.freeze({ urls: 'stun:stun1.l.google.com:19302' })
    ])
  })
});

const NO_FATAL_TRANSPORT_MANAGER = Object.freeze({
  faultTolerance: 1 // FaultTolerance.NO_FATAL
});

const PEERCOMPUTE_SCHEDULER_PROFILE = Object.freeze({
  tickRateHz: 15,
  maxEventsPerTick: 48
});

// Deterministic non-overlapping 3D spatial bench offsets around the shared [0, 0, 0] main bench
// (scaled automatically by `workingScaleM` so benches never collide at any Schroeder scale!)
export const WORKSHOP_PERSONAL_BENCH_RING = Object.freeze([
  Object.freeze([7.5, 0, 0]),
  Object.freeze([-7.5, 0, 0]),
  Object.freeze([0, 0, 7.5]),
  Object.freeze([0, 0, -7.5]),
  Object.freeze([7.5, 0, 7.5]),
  Object.freeze([-7.5, 0, 7.5]),
  Object.freeze([7.5, 0, -7.5]),
  Object.freeze([-7.5, 0, -7.5])
]);

const PEER_COLORS = Object.freeze([
  Object.freeze([0.22, 0.94, 0.70]), // Emerald
  Object.freeze([0.24, 0.80, 0.98]), // Cyan
  Object.freeze([0.98, 0.72, 0.18]), // Amber
  Object.freeze([0.98, 0.38, 0.58]), // Rose
  Object.freeze([0.74, 0.52, 0.98]), // Violet
  Object.freeze([0.44, 0.96, 0.36])  // Lime
]);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function tierScore(tier) {
  const t = String(tier || 'medium').toLowerCase();
  if (t === 'ultra' || t === 'desktop-high' || t === 'high') return 3;
  if (t === 'medium' || t === 'mid' || t === 'balanced') return 2;
  return 1;
}

function hashPeerSlot(peerId) {
  const s = String(peerId || '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function cloneJsonSafe(obj) {
  if (obj === null || obj === undefined) return null;
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch {
    return null;
  }
}

async function loadPeerComputeRelayConfig(explicitUrl = '') {
  if (typeof globalThis.fetch !== 'function') return DEFAULT_PEERCOMPUTE_RELAY_CONFIG;
  const urls = explicitUrl ? [explicitUrl, ...PEERCOMPUTE_RELAY_CONFIG_PATHS] : PEERCOMPUTE_RELAY_CONFIG_PATHS;
  for (const url of urls) {
    try {
      const resp = await globalThis.fetch(url, { cache: 'no-cache' });
      if (!resp.ok) continue;
      const parsed = await resp.json();
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_PEERCOMPUTE_RELAY_CONFIG,
          ...parsed
        };
      }
    } catch {}
  }
  return DEFAULT_PEERCOMPUTE_RELAY_CONFIG;
}

function normalizeBootstrapPeers(peers = []) {
  const out = [];
  const seen = new Set();
  for (const raw of peers || []) {
    const s = String(raw || '').trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

function createWsRelayTransport(wsUrl, roomId, selfId, onMessage) {
  if (typeof globalThis.WebSocket !== 'function' || !wsUrl) return null;
  let ws = null;
  let closed = false;
  let open = false;
  const queue = [];

  const connect = () => {
    if (closed) return;
    try {
      ws = new globalThis.WebSocket(wsUrl);
      ws.addEventListener('open', () => {
        open = true;
        try { ws.send(JSON.stringify({ type: 'join', roomId, peerId: selfId })); } catch {}
        while (queue.length > 0 && open) {
          try { ws.send(queue.shift()); } catch { break; }
        }
      });
      ws.addEventListener('message', (ev) => {
        try {
          const data = typeof ev.data === 'string' ? JSON.parse(ev.data) : null;
          if (data) onMessage(data);
        } catch {}
      });
      ws.addEventListener('close', () => { open = false; });
      ws.addEventListener('error', () => { open = false; });
    } catch {}
  };
  connect();

  return {
    send(payload) {
      if (closed) return false;
      const wire = JSON.stringify(payload);
      if (open && ws && ws.readyState === 1) {
        try { ws.send(wire); return true; } catch { return false; }
      }
      if (queue.length < 32) queue.push(wire);
      return false;
    },
    isOpen: () => open,
    close() {
      closed = true;
      open = false;
      try { ws?.close?.(); } catch {}
      ws = null;
    }
  };
}

/**
 * Create an in-memory multi-peer loopback bus for deterministic unit testing
 * of shared collaboration, personal spatial bench zones, compute pooling, and failover.
 */
export function createInMemoryWorkshopPeerBus() {
  const subscribers = new Map();
  return {
    subscribe(roomId, peerId, handler) {
      if (!subscribers.has(roomId)) subscribers.set(roomId, new Map());
      subscribers.get(roomId).set(peerId, handler);
      return () => {
        subscribers.get(roomId)?.delete(peerId);
      };
    },
    publish(roomId, fromPeerId, msg) {
      const room = subscribers.get(roomId);
      if (!room) return 0;
      let delivered = 0;
      for (const [pid, fn] of room.entries()) {
        if (pid === fromPeerId) continue;
        try {
          fn(cloneJsonSafe(msg));
          delivered += 1;
        } catch {}
      }
      return delivered;
    }
  };
}

export function createWorkshopPeerComputeMultiplayer({
  peerId = null,
  callsign = null,
  colorRgb = null,
  hardwareCaps = null,
  testBus = null,
  enableNodeKernel = true,
  onRemoteAssemblySync = null,
  onRemoteBenchUpdated = null,
  onRemoteSimControl = null,
  onRemoteBenchLiveState = null,
  onComputeTaskRequest = null,
  onStateChange = null
} = {}) {
  const selfId = peerId || `ws-${Math.random().toString(36).slice(2, 8)}`;
  const h = hashPeerSlot(selfId);
  let selfCallsign = String(callsign || `Maker-${selfId.slice(-4).toUpperCase()}`).slice(0, 24);
  let selfColorRgb = Array.isArray(colorRgb) && colorRgb.length === 3
    ? [clamp(Number(colorRgb[0]) || 0.22, 0, 1), clamp(Number(colorRgb[1]) || 0.94, 0, 1), clamp(Number(colorRgb[2]) || 0.70, 0, 1)]
    : [...PEER_COLORS[h % PEER_COLORS.length]];

  // Official PeerCompute Core Authorities!
  const stateManager = new StateManager(null, { enablePersistence: false, disableBroadcast: true });
  const gpuHub = new GPUHubManager();
  const computeManager = new ComputeManager({ enableGPU: false, maxWorkers: 2 });
  const reservationLedger = new ReservationLedger({
    name: `ulg-workshop-compute-pool:${selfId}`,
    defaultLeaseMs: 18_000,
    maxEntries: 256
  });
  const benchLeaseBroker = new SpatialTileLeaseBroker({
    name: `ulg-workshop-benches:${selfId}`,
    defaultTtlMs: 30_000,
    maxTiles: 32
  });

  // Probe real hardware capability profile for compute-resource pooling
  let selfCaps = hardwareCaps
    ? { ...hardwareCaps }
    : {
      hasWebGpu: Boolean(typeof globalThis.navigator !== 'undefined' && globalThis.navigator?.gpu),
      cores: Math.max(1, Number(typeof globalThis.navigator !== 'undefined' ? globalThis.navigator?.hardwareConcurrency : 4) || 4),
      maxStorageMB: 128,
      tier: 'medium',
      adapterName: 'Local WebGPU'
    };
  if (!hardwareCaps && typeof probeCapabilities === 'function') {
    try {
      const probed = probeCapabilities();
      if (probed && typeof probed === 'object') {
        const inferred = typeof inferHardwareTier === 'function' ? inferHardwareTier(probed) : null;
        selfCaps = {
          hasWebGpu: Boolean(probed.webgpu?.available ?? selfCaps.hasWebGpu),
          cores: Math.max(1, Number(probed.hardwareConcurrency) || selfCaps.cores),
          maxStorageMB: Math.max(32, Math.round((Number(probed.webgpu?.limits?.maxStorageBufferBindingSize) || (128 * 1024 * 1024)) / (1024 * 1024))),
          tier: String(inferred?.tier || inferred || (selfCaps.hasWebGpu ? 'high' : 'low')),
          adapterName: String(probed.webgpu?.adapterInfo?.description || probed.webgpu?.adapterInfo?.architecture || selfCaps.adapterName)
        };
      }
    } catch {}
  }

  let roomId = '';
  let relayUrl = '';
  let connected = false;
  let connectToken = 0;
  let bc = null;
  let wsTransport = null;
  let testBusUnsub = null;
  let pcNode = null;
  let pcNet = null;
  let pcLibp2p = null;
  let pcPeerId = null;
  let pcRelayPeerIds = [];
  let pcRelayConnected = false;
  let pcDirectPeerCount = 0;
  let pcStatus = 'offline';
  let pcError = null;
  let heartbeatTimer = null;

  // Shared Space & Personal Workbench State
  let workMode = 'shared'; // 'shared' | 'personal'
  let activeBenchId = WORKSHOP_SHARED_BENCH_ID;
  let personalBenchEditableByAll = false;
  let computePoolEnabled = true;
  let localActiveJobs = 0;
  let taskSeq = 1;
  let revisionSeq = 1;
  let assemblyEpoch = 1;
  let workingScaleM = 1.0;

  // Live Peer & Bench Maps
  const remotePeers = new Map(); // peerId -> { peerId, callsign, colorRgb, workMode, activeBenchId, selectedPartIds, selectedIdx, cursorWorld, cameraTarget, mode, simPlaying, caps, computePoolEnabled, activeJobs, lastSeenMs }
  const benches = new Map();     // benchId -> { benchId, kind: 'shared'|'personal', ownerPeerId, ownerCallsign, colorRgb, origin, halfExtentM, editableByAll, revision, updatedAtMs, assembly, liveBodyPoses, simSummary, computeOwnerPeerId }
  const activeLeases = new Map(); // tileId -> SpatialTileLeaseBroker lease
  const pendingComputeTasks = new Map(); // taskId -> { resolve, reject, timer, startMs, targetPeerId, reservationKey, leaseId }

  // Pool Telemetry Counters
  let messagesSent = 0;
  let messagesReceived = 0;
  let remoteJobsCompleted = 0;
  let localJobsCompleted = 0;
  let jobsExecutedForPeers = 0;
  let failovers = 0;
  let rttSampleSumMs = 0;
  let rttSampleCount = 0;

  // Register default Shared Collaborative Main Bench immediately
  benches.set(WORKSHOP_SHARED_BENCH_ID, {
    benchId: WORKSHOP_SHARED_BENCH_ID,
    kind: 'shared',
    ownerPeerId: null,
    ownerCallsign: 'Shared Space',
    colorRgb: [0.34, 0.94, 0.72],
    origin: [0, 0, 0],
    halfExtentM: 2.6,
    editableByAll: true,
    revision: 0,
    updatedAtMs: Date.now(),
    assembly: null,
    liveBodyPoses: null,
    simSummary: null,
    computeOwnerPeerId: selfId
  });

  const emitChange = () => {
    if (typeof onStateChange === 'function') {
      try { onStateChange(getStatus()); } catch {}
    }
  };

  function getPersonalBenchIdForPeer(pid) {
    return `bench:peer-${String(pid || selfId)}`;
  }

  function allocatePersonalBenchOrigin(pid, scaleM = workingScaleM) {
    const occupied = new Set();
    for (const b of benches.values()) {
      if (b.kind === 'personal' && b.ownerPeerId !== pid && Number.isInteger(b.slotIndex)) {
        occupied.add(b.slotIndex);
      }
    }
    let slot = hashPeerSlot(pid) % WORKSHOP_PERSONAL_BENCH_RING.length;
    for (let k = 0; k < WORKSHOP_PERSONAL_BENCH_RING.length; k += 1) {
      const cand = (slot + k) % WORKSHOP_PERSONAL_BENCH_RING.length;
      if (!occupied.has(cand)) {
        slot = cand;
        break;
      }
    }
    const base = WORKSHOP_PERSONAL_BENCH_RING[slot];
    const s = Math.max(1e-6, Number(scaleM) || 1.0);
    return {
      slotIndex: slot,
      origin: [base[0] * s, base[1] * s, base[2] * s],
      halfExtentM: 2.2 * s
    };
  }

  function acquireOrRenewBenchLease(tileId, ownerId, metadata = {}, forceReplace = false) {
    const existing = activeLeases.get(tileId);
    if (existing && (existing.peerId === ownerId)) {
      const ren = benchLeaseBroker.renewTile(existing, { ttlMs: 30_000 });
      if (ren?.ok && ren.lease) {
        activeLeases.set(tileId, ren.lease);
        return ren.lease;
      }
    }
    if (existing && forceReplace && existing.peerId !== ownerId) {
      try { benchLeaseBroker.releaseTile(existing, { reason: 'handover' }); } catch {}
      activeLeases.delete(tileId);
    }
    const acq = benchLeaseBroker.acquireTile({
      tileId,
      peerId: String(ownerId),
      ttlMs: 30_000,
      metadata
    });
    if (acq?.ok && acq.lease) {
      activeLeases.set(tileId, acq.lease);
      return acq.lease;
    }
    return existing || null;
  }

  function sendPacket(payload, { reliable = true } = {}) {
    if (!connected || !roomId) return false;
    const env = {
      ...payload,
      from: selfId,
      roomId,
      sentAtMs: Date.now()
    };
    let ok = false;
    if (testBus) {
      try { testBus.publish(roomId, selfId, env); ok = true; } catch {}
    }
    if (bc) {
      try { bc.postMessage(env); ok = true; } catch {}
    }
    if (wsTransport) {
      try { if (wsTransport.send(env)) ok = true; } catch {}
    }
    if (pcNet) {
      try {
        pcNet.queueEvent?.(env, { reliable: Boolean(reliable) });
        ok = true;
      } catch {}
    }
    if (ok) messagesSent += 1;
    return ok;
  }

  function upsertBenchRecord(incoming, fromPeerId) {
    if (!incoming || !incoming.benchId) return null;
    const existing = benches.get(incoming.benchId);
    const rev = Number(incoming.revision) || 0;
    if (existing && rev > 0 && existing.revision > rev) {
      return existing; // Ignore stale out-of-order revision (epoch/revision fencing!)
    }
    const next = {
      benchId: String(incoming.benchId),
      kind: incoming.kind === 'personal' ? 'personal' : 'shared',
      slotIndex: Number.isInteger(incoming.slotIndex) ? incoming.slotIndex : (existing?.slotIndex ?? null),
      ownerPeerId: incoming.ownerPeerId ?? existing?.ownerPeerId ?? (incoming.kind === 'personal' ? fromPeerId : null),
      ownerCallsign: incoming.ownerCallsign || existing?.ownerCallsign || (incoming.kind === 'personal' ? fromPeerId : 'Shared Space'),
      colorRgb: Array.isArray(incoming.colorRgb) ? [...incoming.colorRgb] : (existing?.colorRgb || [0.34, 0.94, 0.72]),
      origin: Array.isArray(incoming.origin) && incoming.origin.length >= 3 ? [...incoming.origin] : (existing?.origin || [0, 0, 0]),
      halfExtentM: Number.isFinite(Number(incoming.halfExtentM)) ? Number(incoming.halfExtentM) : (existing?.halfExtentM || 2.2),
      editableByAll: typeof incoming.editableByAll === 'boolean' ? incoming.editableByAll : (existing?.editableByAll ?? (incoming.kind !== 'personal')),
      revision: Math.max(rev, existing?.revision || 0),
      updatedAtMs: Date.now(),
      assembly: incoming.assembly !== undefined ? cloneJsonSafe(incoming.assembly) : (existing?.assembly || null),
      liveBodyPoses: incoming.liveBodyPoses !== undefined ? incoming.liveBodyPoses : (existing?.liveBodyPoses || null),
      simSummary: incoming.simSummary !== undefined ? incoming.simSummary : (existing?.simSummary || null),
      computeOwnerPeerId: incoming.computeOwnerPeerId || existing?.computeOwnerPeerId || fromPeerId || selfId
    };
    benches.set(next.benchId, next);
    try {
      stateManager.write(`bench:${next.benchId}`, {
        benchId: next.benchId,
        revision: next.revision,
        ownerPeerId: next.ownerPeerId,
        computeOwnerPeerId: next.computeOwnerPeerId,
        partCount: next.assembly?.parts?.length || 0,
        updatedAtMs: next.updatedAtMs
      });
    } catch {}
    if (next.computeOwnerPeerId) {
      acquireOrRenewBenchLease(
        `compute:${next.benchId}`,
        next.computeOwnerPeerId,
        { benchId: next.benchId, kind: next.kind },
        true
      );
    }
    return next;
  }

  function handlePeerDeparture(departedId) {
    if (!departedId || departedId === selfId) return;
    remotePeers.delete(departedId);
    try { benchLeaseBroker.evictPeer(departedId, { reason: 'peer-departed' }); } catch {}
    for (const [tileId, lease] of activeLeases.entries()) {
      if (lease?.peerId === departedId) activeLeases.delete(tileId);
    }
    // Fail-closed failover for any in-flight pooled compute tasks assigned to departed peer!
    for (const [taskId, pending] of pendingComputeTasks.entries()) {
      if (pending.targetPeerId === departedId) {
        clearTimeout(pending.timer);
        pendingComputeTasks.delete(taskId);
        failovers += 1;
        pending.reject(new Error(`Peer ${departedId} departed during compute task ${taskId}`));
      }
    }
    // Reclaim compute ownership of shared bench or any delegated bench if departed peer owned it!
    for (const b of benches.values()) {
      if (b.computeOwnerPeerId === departedId) {
        b.computeOwnerPeerId = selfId;
        acquireOrRenewBenchLease(`compute:${b.benchId}`, selfId, { benchId: b.benchId, failover: true }, true);
        failovers += 1;
      }
    }
    emitChange();
  }

  async function handleComputeTaskRequestPacket(msg) {
    const taskId = String(msg.taskId || '');
    const taskType = String(msg.taskType || '');
    if (!taskId || !taskType) return;
    if (msg.targetPeerId && msg.targetPeerId !== selfId) return;
    if (!computePoolEnabled) {
      sendPacket({
        type: 'compute-task-result',
        taskId,
        ok: false,
        error: 'peer-compute-pool-disabled',
        workerPeerId: selfId,
        epoch: msg.epoch
      });
      return;
    }
    const startedMs = Date.now();
    localActiveJobs += 1;
    emitChange();
    try {
      let result = null;
      if (typeof onComputeTaskRequest === 'function') {
        result = await onComputeTaskRequest({
          taskId,
          taskType,
          payload: msg.payload,
          fromPeerId: msg.from,
          epoch: msg.epoch
        });
      } else {
        throw new Error(`No workshop compute handler registered for ${taskType}`);
      }
      jobsExecutedForPeers += 1;
      sendPacket({
        type: 'compute-task-result',
        taskId,
        ok: true,
        result,
        workerPeerId: selfId,
        workerCallsign: selfCallsign,
        workerTier: selfCaps.tier,
        durationMs: Math.max(0, Date.now() - startedMs),
        epoch: msg.epoch
      });
    } catch (err) {
      sendPacket({
        type: 'compute-task-result',
        taskId,
        ok: false,
        error: String(err?.message || err),
        workerPeerId: selfId,
        durationMs: Math.max(0, Date.now() - startedMs),
        epoch: msg.epoch
      });
    } finally {
      localActiveJobs = Math.max(0, localActiveJobs - 1);
      emitChange();
    }
  }

  function handleEnvelope(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.from === selfId || (pcPeerId && msg.from === pcPeerId)) return;
    if (roomId && msg.roomId && msg.roomId !== roomId) return;
    messagesReceived += 1;
    const now = Date.now();

    if (msg.type === 'peer-presence' && msg.from) {
      const prev = remotePeers.get(msg.from) || {};
      remotePeers.set(msg.from, {
        ...prev,
        peerId: msg.from,
        callsign: String(msg.callsign || prev.callsign || msg.from).slice(0, 24),
        colorRgb: Array.isArray(msg.colorRgb) && msg.colorRgb.length === 3 ? [...msg.colorRgb] : (prev.colorRgb || [0.3, 0.85, 1.0]),
        workMode: msg.workMode === 'personal' ? 'personal' : 'shared',
        activeBenchId: String(msg.activeBenchId || WORKSHOP_SHARED_BENCH_ID),
        selectedPartIds: Array.isArray(msg.selectedPartIds) ? msg.selectedPartIds.slice(0, 32) : (prev.selectedPartIds || []),
        selectedIdx: Number.isInteger(msg.selectedIdx) ? msg.selectedIdx : -1,
        cursorWorld: Array.isArray(msg.cursorWorld) ? [...msg.cursorWorld] : (prev.cursorWorld || null),
        cameraTarget: Array.isArray(msg.cameraTarget) ? [...msg.cameraTarget] : (prev.cameraTarget || null),
        mode: msg.mode === 'simulate' ? 'simulate' : 'build',
        simPlaying: Boolean(msg.simPlaying),
        caps: msg.caps && typeof msg.caps === 'object' ? { ...msg.caps } : (prev.caps || { hasWebGpu: true, cores: 4, tier: 'medium' }),
        computePoolEnabled: typeof msg.computePoolEnabled === 'boolean' ? msg.computePoolEnabled : true,
        activeJobs: Math.max(0, Number(msg.activeJobs) || 0),
        lastSeenMs: now
      });
      if (msg.benchSummary && msg.benchSummary.benchId) {
        upsertBenchRecord(msg.benchSummary, msg.from);
      }
      emitChange();
      return;
    }

    if (msg.type === 'sync-request' && msg.from) {
      publishPresence();
      for (const b of benches.values()) {
        if (b.assembly && (b.ownerPeerId === selfId || (b.kind === 'shared' && b.revision > 0))) {
          sendPacket({
            type: 'bench-assembly-sync',
            bench: {
              benchId: b.benchId,
              kind: b.kind,
              slotIndex: b.slotIndex,
              ownerPeerId: b.ownerPeerId,
              ownerCallsign: b.ownerCallsign,
              colorRgb: b.colorRgb,
              origin: b.origin,
              halfExtentM: b.halfExtentM,
              editableByAll: b.editableByAll,
              revision: b.revision,
              computeOwnerPeerId: b.computeOwnerPeerId,
              assembly: b.assembly
            },
            reason: 'sync-response'
          });
        }
      }
      return;
    }

    if (msg.type === 'bench-assembly-sync' && msg.bench && msg.bench.benchId) {
      const updated = upsertBenchRecord(msg.bench, msg.from);
      if (updated) {
        if (updated.benchId === activeBenchId && updated.assembly && typeof onRemoteAssemblySync === 'function') {
          onRemoteAssemblySync(cloneJsonSafe(updated.assembly), {
            benchId: updated.benchId,
            fromPeerId: msg.from,
            revision: updated.revision,
            reason: msg.reason || 'edit'
          });
        }
        if (typeof onRemoteBenchUpdated === 'function') {
          onRemoteBenchUpdated(updated, msg.from);
        }
      }
      emitChange();
      return;
    }

    if (msg.type === 'bench-live-state' && msg.benchId) {
      const b = benches.get(msg.benchId);
      if (b) {
        b.liveBodyPoses = Array.isArray(msg.bodyPoses) ? msg.bodyPoses : b.liveBodyPoses;
        b.simSummary = msg.telemetrySummary || b.simSummary;
        b.updatedAtMs = now;
        try {
          stateManager.write(`live:${msg.benchId}`, {
            stepIndex: msg.stepIndex || 0,
            simTimeS: msg.simTimeS || 0,
            computePeerId: msg.from
          });
        } catch {}
      }
      if (typeof onRemoteBenchLiveState === 'function') {
        onRemoteBenchLiveState({
          benchId: msg.benchId,
          fromPeerId: msg.from,
          stepIndex: msg.stepIndex || 0,
          simTimeS: msg.simTimeS || 0,
          bodyPoses: msg.bodyPoses || [],
          telemetrySummary: msg.telemetrySummary || null
        });
      }
      return;
    }

    if (msg.type === 'sim-control' && msg.benchId) {
      if (msg.benchId === activeBenchId && typeof onRemoteSimControl === 'function') {
        onRemoteSimControl({
          benchId: msg.benchId,
          fromPeerId: msg.from,
          mode: msg.mode,
          simPlaying: msg.simPlaying,
          simDtSec: msg.simDtSec,
          reset: Boolean(msg.reset)
        });
      }
      emitChange();
      return;
    }

    if (msg.type === 'bench-compute-claim' && msg.benchId && msg.computeOwnerPeerId) {
      const b = benches.get(msg.benchId);
      if (b) {
        b.computeOwnerPeerId = String(msg.computeOwnerPeerId);
        acquireOrRenewBenchLease(`compute:${b.benchId}`, b.computeOwnerPeerId, { benchId: b.benchId }, true);
      }
      emitChange();
      return;
    }

    if (msg.type === 'compute-task-request') {
      void handleComputeTaskRequestPacket(msg);
      return;
    }

    if (msg.type === 'compute-task-result' && msg.taskId) {
      const pending = pendingComputeTasks.get(msg.taskId);
      if (!pending) return;
      clearTimeout(pending.timer);
      pendingComputeTasks.delete(msg.taskId);
      const rttMs = Math.max(0, Date.now() - pending.startMs);
      if (msg.ok) {
        remoteJobsCompleted += 1;
        rttSampleSumMs += rttMs;
        rttSampleCount += 1;
        try {
          reservationLedger.complete?.(pending.reservationKey, pending.leaseId, { status: 'done', workerPeerId: msg.workerPeerId });
        } catch {}
        try {
          stateManager.write(`compute:${msg.taskId}`, {
            ok: true,
            workerPeerId: msg.workerPeerId,
            durationMs: msg.durationMs || rttMs,
            rttMs
          });
        } catch {}
        pending.resolve({
          ok: true,
          remote: true,
          executedBy: 'remote-peer',
          workerPeerId: msg.workerPeerId || msg.from,
          workerCallsign: msg.workerCallsign || msg.from,
          workerTier: msg.workerTier || 'medium',
          durationMs: msg.durationMs || rttMs,
          rttMs,
          result: msg.result
        });
      } else {
        try {
          reservationLedger.release?.(pending.reservationKey, pending.leaseId, { reason: msg.error || 'remote-error' });
        } catch {}
        pending.reject(new Error(msg.error || 'Remote compute worker failed'));
      }
      emitChange();
      return;
    }

    if ((msg.type === 'peer-leave' || msg.type === 'peer-disconnect') && (msg.from || msg.peerId)) {
      handlePeerDeparture(msg.from || msg.peerId);
    }
  }

  let localPresenceCache = {
    selectedPartIds: [],
    selectedIdx: -1,
    cursorWorld: null,
    cameraTarget: [0, 0.5, 0],
    mode: 'build',
    simPlaying: false
  };

  function publishPresence(patch = null) {
    if (patch && typeof patch === 'object') {
      localPresenceCache = { ...localPresenceCache, ...patch };
    }
    if (!connected) return false;
    const curBench = benches.get(activeBenchId);
    return sendPacket({
      type: 'peer-presence',
      callsign: selfCallsign,
      colorRgb: selfColorRgb,
      workMode,
      activeBenchId,
      selectedPartIds: localPresenceCache.selectedPartIds,
      selectedIdx: localPresenceCache.selectedIdx,
      cursorWorld: localPresenceCache.cursorWorld,
      cameraTarget: localPresenceCache.cameraTarget,
      mode: localPresenceCache.mode,
      simPlaying: localPresenceCache.simPlaying,
      caps: selfCaps,
      computePoolEnabled,
      activeJobs: localActiveJobs,
      benchSummary: curBench ? {
        benchId: curBench.benchId,
        kind: curBench.kind,
        slotIndex: curBench.slotIndex,
        ownerPeerId: curBench.ownerPeerId,
        ownerCallsign: curBench.ownerCallsign,
        colorRgb: curBench.colorRgb,
        origin: curBench.origin,
        halfExtentM: curBench.halfExtentM,
        editableByAll: curBench.editableByAll,
        revision: curBench.revision,
        computeOwnerPeerId: curBench.computeOwnerPeerId
      } : null
    }, { reliable: false });
  }

  async function startNodeKernelMesh(token, cleanRoom, explicitRelayCfgUrl = '') {
    if (!enableNodeKernel || testBus || typeof globalThis.window === 'undefined' || typeof globalThis.WebSocket !== 'function') {
      pcStatus = testBus ? 'loopback-bus' : 'local-broadcast';
      emitChange();
      return;
    }
    pcStatus = 'connecting';
    pcError = null;
    emitChange();
    try {
      const cfg = await loadPeerComputeRelayConfig(explicitRelayCfgUrl);
      if (token !== connectToken || !connected) return;
      const bootstrapPeers = normalizeBootstrapPeers(cfg.bootstrapPeers || []);
      pcRelayPeerIds = bootstrapPeers.map((addr) => {
        const m = String(addr).match(/\/p2p\/([^/]+)$/);
        return m ? m[1] : null;
      }).filter(Boolean);

      const node = new NodeKernel({
        bootstrapPeers,
        enablePersistence: false,
        gameId: 'ulg-workshop',
        roomId: cleanRoom,
        maxConnections: 12,
        transportManager: NO_FATAL_TRANSPORT_MANAGER,
        ...(cfg.pubsubType ? { pubsubType: String(cfg.pubsubType).trim().toLowerCase() } : { pubsubType: 'gossipsub' }),
        ...(cfg.gossipsub && typeof cfg.gossipsub === 'object' ? { gossipsub: { ...cfg.gossipsub } } : {}),
        ...(cfg.webrtc && typeof cfg.webrtc === 'object' ? { webrtc: { ...cfg.webrtc } } : {})
      });
      await node.initialize();
      if (token !== connectToken || !connected) {
        try { await node.stop(); } catch {}
        return;
      }
      await node.start();
      if (token !== connectToken || !connected) {
        try { await node.stop(); } catch {}
        return;
      }

      const nm = node.getNetworkManager();
      const libp2p = nm?.getLibp2pNode?.() || null;
      pcNode = node;
      pcNet = nm;
      pcLibp2p = libp2p;
      pcPeerId = node.getStatus?.()?.network?.peerId || null;

      nm.configureScheduler?.(PEERCOMPUTE_SCHEDULER_PROFILE);
      nm.addEventHandler?.((peerIdFromNet, message) => {
        if (token !== connectToken || !connected) return;
        const fromNet = message?.header?.peerId || peerIdFromNet;
        if (!fromNet || fromNet === pcPeerId) return;
        const entries = Array.isArray(message?.payload) ? message.payload : [];
        for (const entry of entries) {
          const payload = entry?.payload;
          if (!payload || typeof payload !== 'object') continue;
          handleEnvelope({ ...payload, from: payload.from || fromNet });
        }
      });

      const refreshNetCounters = () => {
        if (!pcLibp2p) return;
        const rawConns = pcLibp2p.getConnections?.() || [];
        const list = Array.isArray(rawConns) ? rawConns : Array.from(rawConns.values?.() || []).flat();
        let hasRelay = false;
        const directIds = new Set();
        for (const c of list) {
          const pid = c?.remotePeer?.toString?.() || '';
          if (!pid) continue;
          if (pcRelayPeerIds.includes(pid)) hasRelay = true;
          else directIds.add(pid);
        }
        pcRelayConnected = hasRelay;
        pcDirectPeerCount = directIds.size;
        pcStatus = pcDirectPeerCount > 0 ? 'p2p-mesh' : (pcRelayConnected ? 'relay-online' : 'local-broadcast');
        emitChange();
      };
      if (libp2p) {
        libp2p.addEventListener('connection:open', refreshNetCounters);
        libp2p.addEventListener('connection:close', refreshNetCounters);
      }
      refreshNetCounters();
    } catch (err) {
      pcError = String(err?.message || err);
      pcStatus = 'local-broadcast';
      emitChange();
    }
  }

  function joinRoom(roomIdOrOpts, optsIn = {}) {
    const opts = (roomIdOrOpts && typeof roomIdOrOpts === 'object') ? roomIdOrOpts : (optsIn || {});
    const nextRoomId = (roomIdOrOpts && typeof roomIdOrOpts === 'object') ? opts.roomId : roomIdOrOpts;
    const {
      relayUrl: nextRelayUrl = '',
      callsign: nextCallsign = null,
      colorRgb: nextColor = null,
      initialMode = null,
      initialAssembly = null
    } = opts;
    leaveRoom();
    const cleanRoom = String(nextRoomId || 'ulg-workshop-public').trim().slice(0, 48) || 'ulg-workshop-public';
    if (nextCallsign) selfCallsign = String(nextCallsign).trim().slice(0, 24) || selfCallsign;
    if (Array.isArray(nextColor) && nextColor.length === 3) selfColorRgb = [...nextColor];
    roomId = cleanRoom;
    relayUrl = String(nextRelayUrl || '').trim();
    connected = true;
    const token = ++connectToken;

    if (testBus) {
      testBusUnsub = testBus.subscribe(cleanRoom, selfId, (msg) => handleEnvelope(msg));
      pcStatus = 'loopback-bus';
    } else if (typeof globalThis.BroadcastChannel === 'function') {
      try {
        bc = new globalThis.BroadcastChannel(`ulg-workshop-mp:${cleanRoom}`);
        bc.onmessage = (ev) => handleEnvelope(ev.data);
      } catch {}
    }

    if (relayUrl && /^wss?:\/\//i.test(relayUrl)) {
      wsTransport = createWsRelayTransport(relayUrl, cleanRoom, selfId, (msg) => handleEnvelope(msg));
    }

    // Lease the active bench tile via canonical SpatialTileLeaseBroker
    if (initialMode === 'personal') {
      claimPersonalBench(initialAssembly);
    } else {
      workMode = 'shared';
      activeBenchId = WORKSHOP_SHARED_BENCH_ID;
      const shared = benches.get(WORKSHOP_SHARED_BENCH_ID);
      if (shared && initialAssembly) {
        shared.assembly = cloneJsonSafe(initialAssembly);
      }
      acquireOrRenewBenchLease(`compute:${WORKSHOP_SHARED_BENCH_ID}`, selfId, { benchId: WORKSHOP_SHARED_BENCH_ID, kind: 'shared' });
    }

    void startNodeKernelMesh(token, cleanRoom, /^https?:\/\//i.test(relayUrl) ? relayUrl : '');

    publishPresence();
    sendPacket({ type: 'sync-request' });

    if (typeof globalThis.setInterval === 'function') {
      heartbeatTimer = globalThis.setInterval(() => {
        if (!connected) return;
        const now = Date.now();
        for (const [pid, peer] of remotePeers.entries()) {
          if (now - (peer.lastSeenMs || 0) > 18_000) {
            handlePeerDeparture(pid);
          }
        }
        for (const [tileId, lease] of activeLeases.entries()) {
          if (lease?.peerId === selfId) {
            try {
              const ren = benchLeaseBroker.renewTile(lease, { ttlMs: 30_000 });
              if (ren?.ok && ren.lease) activeLeases.set(tileId, ren.lease);
            } catch {}
          }
        }
        publishPresence();
      }, 2500);
      if (typeof heartbeatTimer?.unref === 'function') heartbeatTimer.unref();
    }

    emitChange();
    return getStatus();
  }

  function leaveRoom() {
    if (connected) {
      sendPacket({ type: 'peer-leave', peerId: selfId });
    }
    connectToken += 1;
    connected = false;
    pcStatus = 'offline';
    pcRelayConnected = false;
    pcDirectPeerCount = 0;
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (testBusUnsub) {
      try { testBusUnsub(); } catch {}
      testBusUnsub = null;
    }
    if (bc) {
      try { bc.close(); } catch {}
      bc = null;
    }
    if (wsTransport) {
      try { wsTransport.close(); } catch {}
      wsTransport = null;
    }
    if (pcNode) {
      const nodeRef = pcNode;
      pcNode = null;
      pcNet = null;
      pcLibp2p = null;
      pcPeerId = null;
      try { void nodeRef.stop?.(); } catch {}
    }
    for (const [taskId, pending] of pendingComputeTasks.entries()) {
      clearTimeout(pending.timer);
      pending.reject(new Error(`Left room during task ${taskId}`));
    }
    pendingComputeTasks.clear();
    try { benchLeaseBroker.evictPeer(selfId, { reason: 'self-leave' }); } catch {}
    activeLeases.clear();
    remotePeers.clear();
    emitChange();
  }

  function claimPersonalBench(initialAssembly = null) {
    const myBenchId = getPersonalBenchIdForPeer(selfId);
    let rec = benches.get(myBenchId);
    if (!rec) {
      const alloc = allocatePersonalBenchOrigin(selfId, workingScaleM);
      rec = {
        benchId: myBenchId,
        kind: 'personal',
        slotIndex: alloc.slotIndex,
        ownerPeerId: selfId,
        ownerCallsign: selfCallsign,
        colorRgb: [...selfColorRgb],
        origin: alloc.origin,
        halfExtentM: alloc.halfExtentM,
        editableByAll: personalBenchEditableByAll,
        revision: revisionSeq++,
        updatedAtMs: Date.now(),
        assembly: initialAssembly ? cloneJsonSafe(initialAssembly) : null,
        liveBodyPoses: null,
        simSummary: null,
        computeOwnerPeerId: selfId
      };
      benches.set(myBenchId, rec);
    } else if (initialAssembly) {
      rec.assembly = cloneJsonSafe(initialAssembly);
      rec.revision = Math.max(rec.revision + 1, revisionSeq++);
    }
    workMode = 'personal';
    activeBenchId = myBenchId;
    acquireOrRenewBenchLease(`zone:${myBenchId}`, selfId, { benchId: myBenchId, kind: 'personal', origin: rec.origin }, true);
    acquireOrRenewBenchLease(`compute:${myBenchId}`, rec.computeOwnerPeerId || selfId, { benchId: myBenchId, kind: 'personal' }, true);
    if (connected) {
      sendPacket({ type: 'bench-assembly-sync', bench: rec, reason: 'claim-personal-bench' });
      publishPresence();
    }
    emitChange();
    return rec;
  }

  function switchToBench(targetBenchId, { currentAssembly = null } = {}) {
    const target = benches.get(targetBenchId);
    if (!target) return null;
    if (target.kind === 'personal' && target.ownerPeerId !== selfId && !target.editableByAll) {
      return { ok: false, reason: 'bench-solo-locked', bench: target };
    }
    workMode = target.kind === 'personal' && target.ownerPeerId === selfId ? 'personal' : 'shared';
    activeBenchId = target.benchId;
    if (!target.assembly && currentAssembly) {
      target.assembly = cloneJsonSafe(currentAssembly);
    }
    if (connected) publishPresence();
    emitChange();
    return { ok: true, bench: target };
  }

  function switchToSharedBench() {
    workMode = 'shared';
    activeBenchId = WORKSHOP_SHARED_BENCH_ID;
    if (connected) publishPresence();
    emitChange();
    return benches.get(WORKSHOP_SHARED_BENCH_ID);
  }

  function setPersonalBenchCollab(editableByAll) {
    personalBenchEditableByAll = Boolean(editableByAll);
    const myBench = benches.get(getPersonalBenchIdForPeer(selfId));
    if (myBench) {
      myBench.editableByAll = personalBenchEditableByAll;
      myBench.revision = Math.max(myBench.revision + 1, revisionSeq++);
      if (connected) {
        sendPacket({ type: 'bench-assembly-sync', bench: myBench, reason: 'collab-policy' });
      }
    }
    emitChange();
  }

  function publishAssemblyEdit(assemblySnapshot, { reason = 'edit', benchId = activeBenchId } = {}) {
    assemblyEpoch += 1;
    const b = benches.get(benchId) || benches.get(WORKSHOP_SHARED_BENCH_ID);
    if (!b) return null;
    if (b.kind === 'personal' && b.ownerPeerId !== selfId && !b.editableByAll) {
      return null;
    }
    b.assembly = cloneJsonSafe(assemblySnapshot);
    b.revision = Math.max((b.revision || 0) + 1, revisionSeq++);
    b.updatedAtMs = Date.now();
    try {
      stateManager.write(`bench:${b.benchId}`, {
        benchId: b.benchId,
        revision: b.revision,
        partCount: b.assembly?.parts?.length || 0,
        updatedAtMs: b.updatedAtMs
      });
    } catch {}
    if (connected) {
      sendPacket({
        type: 'bench-assembly-sync',
        bench: {
          benchId: b.benchId,
          kind: b.kind,
          slotIndex: b.slotIndex,
          ownerPeerId: b.ownerPeerId,
          ownerCallsign: b.ownerCallsign,
          colorRgb: b.colorRgb,
          origin: b.origin,
          halfExtentM: b.halfExtentM,
          editableByAll: b.editableByAll,
          revision: b.revision,
          computeOwnerPeerId: b.computeOwnerPeerId,
          assembly: b.assembly
        },
        reason
      });
    }
    emitChange();
    return b;
  }

  function publishSimControl({ mode, simPlaying, simDtSec, reset = false, benchId = activeBenchId } = {}) {
    if (!connected) return false;
    return sendPacket({
      type: 'sim-control',
      benchId,
      mode,
      simPlaying,
      simDtSec,
      reset: Boolean(reset)
    });
  }

  function publishBenchLiveState({ benchId = activeBenchId, stepIndex = 0, simTimeS = 0, bodyPoses = [], telemetrySummary = null } = {}) {
    const b = benches.get(benchId);
    if (b) {
      b.liveBodyPoses = bodyPoses;
      b.simSummary = telemetrySummary;
      b.updatedAtMs = Date.now();
    }
    if (!connected) return false;
    return sendPacket({
      type: 'bench-live-state',
      benchId,
      stepIndex,
      simTimeS,
      bodyPoses,
      telemetrySummary
    }, { reliable: false });
  }

  // ---- PeerCompute Distributed Compute-Resource Pool Scheduler ----

  function getEligibleRemotePoolWorkers() {
    const workers = [];
    for (const peer of remotePeers.values()) {
      if (!peer.computePoolEnabled) continue;
      workers.push(peer);
    }
    workers.sort((a, b) => {
      const gpuDiff = (b.caps?.hasWebGpu ? 1 : 0) - (a.caps?.hasWebGpu ? 1 : 0);
      if (gpuDiff !== 0) return gpuDiff;
      const tDiff = tierScore(b.caps?.tier) - tierScore(a.caps?.tier);
      if (tDiff !== 0) return tDiff;
      const loadDiff = (a.activeJobs || 0) - (b.activeJobs || 0);
      if (loadDiff !== 0) return loadDiff;
      return (b.caps?.cores || 1) - (a.caps?.cores || 1);
    });
    return workers;
  }

  function delegateBenchComputeToStrongestPeer(benchId = activeBenchId) {
    const b = benches.get(benchId);
    if (!b) return null;
    const workers = getEligibleRemotePoolWorkers();
    const chosen = workers[0] ? workers[0].peerId : selfId;
    b.computeOwnerPeerId = chosen;
    acquireOrRenewBenchLease(`compute:${b.benchId}`, chosen, { benchId: b.benchId, delegated: chosen !== selfId }, true);
    if (connected) {
      sendPacket({
        type: 'bench-compute-claim',
        benchId: b.benchId,
        computeOwnerPeerId: chosen
      });
    }
    emitChange();
    return {
      benchId: b.benchId,
      computeOwnerPeerId: chosen,
      isRemote: chosen !== selfId,
      workerCallsign: chosen === selfId ? selfCallsign : (remotePeers.get(chosen)?.callsign || chosen)
    };
  }

  /**
   * Dispatch ONE compute task across the PeerCompute resource pool using canonical
   * `ReservationLedger` CAS single-winner claims + epoch fencing + automatic local fallback!
   */
  async function dispatchPooledTask(taskType, payload, {
    preferredWorkerIndex = 0,
    timeoutMs = 15_000,
    localExecutor = null,
    epoch = assemblyEpoch,
    allowRemote = true
  } = {}) {
    const taskId = `pc-task-${selfId.slice(-4)}-${taskSeq++}-${Date.now().toString(36).slice(-3)}`;
    const reservationKey = `task:${taskType}:${taskId}`;
    const workers = (connected && computePoolEnabled && allowRemote) ? getEligibleRemotePoolWorkers() : [];

    // Try remote pooled peer first when available (round-robin across top ranked workers)
    if (workers.length > 0) {
      const target = workers[Math.abs(preferredWorkerIndex) % workers.length];
      const claim = reservationLedger.tryClaim?.(reservationKey, target.peerId, {
        leaseMs: Math.max(5000, timeoutMs),
        metadata: { taskId, taskType, epoch }
      });
      const leaseId = claim?.leaseId || claim?.entry?.leaseId || taskId;
      try {
        const res = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            pendingComputeTasks.delete(taskId);
            failovers += 1;
            try { reservationLedger.release?.(reservationKey, leaseId, { reason: 'timeout' }); } catch {}
            reject(new Error(`Remote PeerCompute task ${taskId} timed out after ${timeoutMs} ms`));
          }, timeoutMs);
          if (typeof timer?.unref === 'function') timer.unref();
          pendingComputeTasks.set(taskId, {
            resolve,
            reject,
            timer,
            startMs: Date.now(),
            targetPeerId: target.peerId,
            reservationKey,
            leaseId
          });
          target.activeJobs = (target.activeJobs || 0) + 1;
          sendPacket({
            type: 'compute-task-request',
            taskId,
            taskType,
            payload,
            targetPeerId: target.peerId,
            epoch
          });
        });
        target.activeJobs = Math.max(0, (target.activeJobs || 1) - 1);
        return res;
      } catch (remoteErr) {
        target.activeJobs = Math.max(0, (target.activeJobs || 1) - 1);
        if (typeof localExecutor !== 'function') throw remoteErr;
        // Fail-closed automatic failover to local WebGPU!
      }
    }

    if (typeof localExecutor !== 'function') {
      throw new Error(`No pooled peer or local executor available for ${taskType}`);
    }
    const localStart = Date.now();
    localActiveJobs += 1;
    emitChange();
    try {
      const result = await localExecutor(payload);
      localJobsCompleted += 1;
      return {
        ok: true,
        remote: false,
        executedBy: 'local-gpu',
        workerPeerId: selfId,
        workerCallsign: selfCallsign,
        workerTier: selfCaps.tier,
        durationMs: Math.max(0, Date.now() - localStart),
        rttMs: 0,
        result
      };
    } finally {
      localActiveJobs = Math.max(0, localActiveJobs - 1);
      emitChange();
    }
  }

  /**
   * Shard a batch of independent simulation / closure jobs across ALL pooled peers + local GPU!
   * Used directly by Workshop's Eshkol Tier-1 Component Closure Distillation (`distillWorkshopAssemblyClosureWebGpu`).
   */
  async function executePooledSweep(items = [], {
    taskType = 'eshkol-distill-sample',
    localExecutor,
    timeoutMs = 25_000,
    epoch = assemblyEpoch
  } = {}) {
    const workers = (connected && computePoolEnabled) ? getEligibleRemotePoolWorkers() : [];
    const results = new Array(items.length);
    const totalSlots = workers.length + 1; // N remote peer GPUs + 1 local GPU

    if (workers.length === 0) {
      for (let i = 0; i < items.length; i += 1) {
        results[i] = await dispatchPooledTask(taskType, items[i], {
          localExecutor,
          timeoutMs,
          epoch,
          allowRemote: false
        });
      }
      return results;
    }

    // Partition items round-robin: remote workers run in parallel while local GPU processes its slice!
    const remotePromises = [];
    const localIndices = [];
    for (let i = 0; i < items.length; i += 1) {
      const slot = i % totalSlots;
      if (slot < workers.length) {
        remotePromises.push(
          dispatchPooledTask(taskType, items[i], {
            preferredWorkerIndex: slot,
            localExecutor,
            timeoutMs,
            epoch,
            allowRemote: true
          }).then((res) => { results[i] = res; })
        );
      } else {
        localIndices.push(i);
      }
    }
    const localPromise = (async () => {
      for (const idx of localIndices) {
        results[idx] = await dispatchPooledTask(taskType, items[idx], {
          localExecutor,
          timeoutMs,
          epoch,
          allowRemote: false
        });
      }
    })();
    await Promise.all([...remotePromises, localPromise]);
    return results;
  }

  // ---- 3D Shared-Space Overlay Geometry (Bench Zone Pads + Remote Peer Cursors & Assemblies) ----

  function buildPeer3dOverlayGeometry(localActiveAssembly = null) {
    if (!connected && benches.size <= 1) return null;
    const segs = [];
    const pushSeg = (ax, ay, az, bx, by, bz, r, g, b, a) => {
      segs.push(ax, ay, az, r, g, b, a, bx, by, bz, r, g, b, a);
    };
    const pushBoxWire = (cx, cy, cz, hx, hy, hz, r, g, b, a) => {
      const x0 = cx - hx, x1 = cx + hx;
      const y0 = cy - hy, y1 = cy + hy;
      const z0 = cz - hz, z1 = cz + hz;
      pushSeg(x0, y0, z0, x1, y0, z0, r, g, b, a);
      pushSeg(x1, y0, z0, x1, y0, z1, r, g, b, a);
      pushSeg(x1, y0, z1, x0, y0, z1, r, g, b, a);
      pushSeg(x0, y0, z1, x0, y0, z0, r, g, b, a);
      pushSeg(x0, y1, z0, x1, y1, z0, r, g, b, a);
      pushSeg(x1, y1, z0, x1, y1, z1, r, g, b, a);
      pushSeg(x1, y1, z1, x0, y1, z1, r, g, b, a);
      pushSeg(x0, y1, z1, x0, y1, z0, r, g, b, a);
      pushSeg(x0, y0, z0, x0, y1, z0, r, g, b, a);
      pushSeg(x1, y0, z0, x1, y1, z0, r, g, b, a);
      pushSeg(x1, y0, z1, x1, y1, z1, r, g, b, a);
      pushSeg(x0, y0, z1, x0, y1, z1, r, g, b, a);
    };

    // 1. Draw colored 3D spatial zone floor frames for ALL benches in the shared 3D space
    for (const bench of benches.values()) {
      const isMine = bench.benchId === activeBenchId;
      const [ox, oy, oz] = bench.origin || [0, 0, 0];
      const h = Math.max(0.25, Number(bench.halfExtentM) || 2.2);
      const [cr, cg, cb] = bench.colorRgb || [0.34, 0.94, 0.72];
      const alpha = isMine ? 0.92 : 0.68;
      const yPad = oy + 0.012;
      // Floor perimeter rectangle
      pushSeg(ox - h, yPad, oz - h, ox + h, yPad, oz - h, cr, cg, cb, alpha);
      pushSeg(ox + h, yPad, oz - h, ox + h, yPad, oz + h, cr, cg, cb, alpha);
      pushSeg(ox + h, yPad, oz + h, ox - h, yPad, oz + h, cr, cg, cb, alpha);
      pushSeg(ox - h, yPad, oz + h, ox - h, yPad, oz - h, cr, cg, cb, alpha);
      // Corner vertical beacon posts
      const postH = h * 0.14;
      for (const sx of [-h, h]) {
        for (const sz of [-h, h]) {
          pushSeg(ox + sx, yPad, oz + sz, ox + sx, yPad + postH, oz + sz, cr, cg, cb, alpha);
        }
      }
      // Render schematic 3D wireframes of parts on OTHER benches so peers see everyone's work live in 3D!
      if (bench.benchId !== activeBenchId && bench.assembly && Array.isArray(bench.assembly.parts)) {
        const parts = bench.assembly.parts;
        const poses = Array.isArray(bench.liveBodyPoses) ? bench.liveBodyPoses : null;
        for (let pi = 0; pi < parts.length && pi < 64; pi += 1) {
          const p = parts[pi];
          if (!p || !Array.isArray(p.pos) || !Array.isArray(p.scale)) continue;
          const liveP = poses && poses[pi] && Array.isArray(poses[pi].pos) ? poses[pi].pos : p.pos;
          pushBoxWire(
            ox + (Number(liveP[0]) || 0),
            oy + (Number(liveP[1]) || 0),
            oz + (Number(liveP[2]) || 0),
            Math.max(0.01, Math.abs(p.scale[0] || 0.1)),
            Math.max(0.01, Math.abs(p.scale[1] || 0.1)),
            Math.max(0.01, Math.abs(p.scale[2] || 0.1)),
            cr, cg, cb, 0.78
          );
        }
      }
    }

    // 2. Draw remote peer selection highlights & 3D cursor beacons
    for (const peer of remotePeers.values()) {
      const [cr, cg, cb] = peer.colorRgb || [0.24, 0.80, 0.98];
      const peerBench = benches.get(peer.activeBenchId);
      const bo = peerBench?.origin || [0, 0, 0];
      if (Array.isArray(peer.cursorWorld) && peer.cursorWorld.length >= 3) {
        const cx = peer.cursorWorld[0];
        const cy = peer.cursorWorld[1];
        const cz = peer.cursorWorld[2];
        const r = 0.08 * Math.max(1e-4, workingScaleM);
        pushSeg(cx - r, cy, cz, cx + r, cy, cz, cr, cg, cb, 0.96);
        pushSeg(cx, cy - r, cz, cx, cy + r, cz, cr, cg, cb, 0.96);
        pushSeg(cx, cy, cz - r, cx, cy, cz + r, cr, cg, cb, 0.96);
      }
      if (peer.activeBenchId === activeBenchId && localActiveAssembly && Array.isArray(localActiveAssembly.parts) && peer.selectedPartIds?.length > 0) {
        const selSet = new Set(peer.selectedPartIds);
        for (const part of localActiveAssembly.parts) {
          if (!selSet.has(part.id) || !Array.isArray(part.pos) || !Array.isArray(part.scale)) continue;
          pushBoxWire(
            bo[0] + part.pos[0],
            bo[1] + part.pos[1],
            bo[2] + part.pos[2],
            Math.abs(part.scale[0] || 0.1) * 1.06,
            Math.abs(part.scale[1] || 0.1) * 1.06,
            Math.abs(part.scale[2] || 0.1) * 1.06,
            cr, cg, cb, 0.95
          );
        }
      }
    }

    return segs.length > 0 ? new Float32Array(segs) : null;
  }

  function getStatus() {
    const peersArr = Array.from(remotePeers.values()).map((p) => ({ ...p }));
    const benchesArr = Array.from(benches.values()).map((b) => ({
      benchId: b.benchId,
      kind: b.kind,
      ownerPeerId: b.ownerPeerId,
      ownerCallsign: b.ownerCallsign,
      colorRgb: [...b.colorRgb],
      origin: [...b.origin],
      halfExtentM: b.halfExtentM,
      editableByAll: b.editableByAll,
      revision: b.revision,
      partCount: b.assembly?.parts?.length || 0,
      computeOwnerPeerId: b.computeOwnerPeerId,
      hasLiveSim: Boolean(b.liveBodyPoses && b.liveBodyPoses.length > 0),
      simSummary: b.simSummary
    }));
    const remotePoolWorkers = peersArr.filter((p) => p.computePoolEnabled);
    const totalPoolCores = (computePoolEnabled ? selfCaps.cores : 0)
      + remotePoolWorkers.reduce((s, p) => s + (Number(p.caps?.cores) || 1), 0);
    const transportKind = testBus
      ? 'PeerCompute Loopback Bus'
      : (pcStatus === 'p2p-mesh'
        ? `PeerCompute WebRTC P2P (${pcDirectPeerCount} direct)`
        : (pcStatus === 'relay-online'
          ? 'PeerCompute Relay + BroadcastChannel'
          : (wsTransport?.isOpen?.() ? 'Custom WS Relay + BroadcastChannel' : 'BroadcastChannel (Local Multi-Tab)')));
    return {
      schema: WORKSHOP_PEERCOMPUTE_MP_SCHEMA,
      connected,
      roomId,
      relayUrl,
      selfId,
      callsign: selfCallsign,
      colorRgb: [...selfColorRgb],
      selfCaps: { ...selfCaps },
      workMode,
      activeBenchId,
      personalBenchEditableByAll,
      computePoolEnabled,
      poolWorkerCount: (computePoolEnabled ? 1 : 0) + remotePoolWorkers.length,
      remotePoolWorkerCount: remotePoolWorkers.length,
      totalPoolCores,
      activeLeaseCount: activeLeases.size,
      remoteJobsCompleted,
      localJobsCompleted,
      jobsExecutedForPeers,
      failovers,
      avgRttMs: rttSampleCount > 0 ? (rttSampleSumMs / rttSampleCount) : 0,
      messagesSent,
      messagesReceived,
      peerCount: peersArr.length,
      peers: peersArr,
      benches: benchesArr,
      pcStatus,
      pcError,
      transportKind,
      hasOfficialPeerComputeCore: Boolean(stateManager && computeManager && gpuHub && reservationLedger && benchLeaseBroker)
    };
  }

  return Object.freeze({
    schema: WORKSHOP_PEERCOMPUTE_MP_SCHEMA,
    selfId,
    stateManager,
    computeManager,
    gpuHub,
    reservationLedger,
    benchLeaseBroker,
    getStatus,
    getBenches: () => Array.from(benches.values()),
    getBench: (id) => benches.get(id) || null,
    getActiveBench: () => benches.get(activeBenchId) || benches.get(WORKSHOP_SHARED_BENCH_ID),
    getRemotePeers: () => Array.from(remotePeers.values()),
    setIdentity({ callsign: nextCall, colorRgb: nextCol } = {}) {
      if (nextCall) selfCallsign = String(nextCall).trim().slice(0, 24) || selfCallsign;
      if (Array.isArray(nextCol) && nextCol.length === 3) selfColorRgb = [...nextCol];
      const myBench = benches.get(getPersonalBenchIdForPeer(selfId));
      if (myBench) {
        myBench.ownerCallsign = selfCallsign;
        myBench.colorRgb = [...selfColorRgb];
      }
      if (connected) publishPresence();
      emitChange();
    },
    setWorkingScaleM(scaleM) {
      const s = Math.max(1e-6, Number(scaleM) || 1.0);
      workingScaleM = s;
    },
    setComputePoolEnabled(enabled) {
      computePoolEnabled = Boolean(enabled);
      if (connected) publishPresence();
      emitChange();
      return computePoolEnabled;
    },
    joinRoom,
    leaveRoom,
    claimPersonalBench,
    switchToBench,
    switchToSharedBench,
    setPersonalBenchCollab,
    publishPresence,
    publishAssemblyEdit,
    publishSimControl,
    publishBenchLiveState,
    delegateBenchComputeToStrongestPeer,
    dispatchPooledTask,
    executePooledSweep,
    buildPeer3dOverlayGeometry,
    dispose() {
      leaveRoom();
      try { computeManager.shutdown?.(); } catch {}
    }
  });
}

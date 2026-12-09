/**
 * @file test_phase4b_part1.mjs
 * @brief End-to-End Verification Suite for Step 7A (Phase 4B Part 1) JS/WASM surfaces:
 *   1. Retired `src/services/localStunTurnServer.js` facade -> `peercomputeRelayAdapter.js`
 *      (`peercompute/src/relay-go` + `exopute-supernode` RFC 8489 ephemeral HMAC-SHA1 TURN)
 *   2. `ulg-core/bridges/ulgClusterOffloadBridge.js` (<=26q local vs >26q cluster offload,
 *      small vs large periodic DFT k-mesh sweeps, computer_mesh nodes.json inventory,
 *      live `mothra_portable_policy.wasm` admission & fail-closed budget enforcement,
 *      `ulg.world.v2` Protobuf capsule authentication)
 *   3. `ulg-core/integrations/eshkolEmacsLawIrBridge.js` (`eshkol.event/v1` protocol)
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import dgram from 'node:dgram';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PEERCOMPUTE_RELAY_GO_CONTRACT,
  ULG_LOCAL_STUN_TURN_SCHEMA,
  buildExoputeIceConfiguration,
  buildExoputeSupernodeArgs,
  createLocalStunTurnServer,
  loadPeerComputeRelayConfig,
  mintExoputeEphemeralTurnCredentials,
  verifyExoputeEphemeralTurnCredentials,
  buildStunMessage,
  parseStunMessage,
  encodeXorAddressAttr
} from '../../src/services/localStunTurnServer.js';
import {
  LOCAL_MOONLAB_MAX_QUBITS,
  ULG_CLUSTER_OFFLOAD_SCHEMA,
  UlgClusterOffloadBridge,
  decodeOffloadWorldV2Capsule,
  encodeOffloadWorldV2Capsule,
  estimateMoonlabWorkloadFootprint,
  estimatePeriodicDftWorkloadFootprint,
  loadComputerMeshNodes
} from '../bridges/ulgClusterOffloadBridge.js';
import {
  ESHKOL_EVENT_SPEC,
  EshkolEmacsLawIrBridge,
  parseLawIrSexp
} from './eshkolEmacsLawIrBridge.js';

let passed = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  passed += 1;
}

async function run() {
  // ── 1. PeerCompute relay-go & exopute-supernode TURN delegation ───────────
  const relayCfg = await loadPeerComputeRelayConfig();
  check(relayCfg.pubsubType === 'gossipsub', 'relay-go pubsubType must be gossipsub');
  check(relayCfg.bootstrapPeers.length >= 1, 'relay-go config must include bootstrapPeers');
  check(PEERCOMPUTE_RELAY_GO_CONTRACT.keepaliveProtocol === '/peercompute/keepalive/1.0.0', 'relay-go keepalive protocol');
  check(PEERCOMPUTE_RELAY_GO_CONTRACT.directoryTopic === 'peercompute-directory', 'relay-go directory topic');

  const secret = 'exopute-supernode-test-secret-key-2026';
  const now = 1_800_000_000;
  const creds = mintExoputeEphemeralTurnCredentials(secret, { userTag: 'ulg-atlas', ttlSec: 600, nowEpochSec: now });
  check(creds.username === `${now + 600}:ulg-atlas`, 'ephemeral TURN username format');
  const vOk = verifyExoputeEphemeralTurnCredentials(secret, creds.username, creds.credential, { nowEpochSec: now + 30 });
  check(vOk.valid === true && vOk.userTag === 'ulg-atlas', 'ephemeral HMAC-SHA1 TURN verification succeeds');
  const vExp = verifyExoputeEphemeralTurnCredentials(secret, creds.username, creds.credential, { nowEpochSec: now + 601 });
  check(vExp.valid === false && vExp.reason === 'credential_expired', 'expired TURN credential fails closed');
  const vBad = verifyExoputeEphemeralTurnCredentials(secret, creds.username, creds.credential + 'x', { nowEpochSec: now + 30 });
  check(vBad.valid === false && vBad.reason === 'hmac_mismatch', 'tampered TURN HMAC fails closed');

  const snArgs = buildExoputeSupernodeArgs({ turnSecret: secret, turnPublicIp: '100.96.130.16' });
  check(snArgs.includes('-turn-secret') && snArgs.includes('100.96.130.16'), 'exopute-supernode CLI args');

  const ice = buildExoputeIceConfiguration({ host: '100.96.130.16', port: 3478, turnSecret: secret, iceTransportPolicy: 'relay' });
  check(ice.iceTransportPolicy === 'relay' && ice.iceServers.length === 2, 'exopute ICE config');

  const delegated = await createLocalStunTurnServer({
    mode: 'exopute-supernode',
    supernodeEndpoint: { host: '100.96.130.16', port: 3478 },
    turnSecret: secret
  });
  check(delegated.schema === ULG_LOCAL_STUN_TURN_SCHEMA, 'backwards-compatible schema on delegated handle');
  check(delegated.delegatedTo === 'exopute-supernode', 'delegated to exopute-supernode');
  check(delegated.getIceServers().length === 2, 'delegated getIceServers()');
  await delegated.close();
  console.log('[PASS] 1. Retired localStunTurnServer facade + PeerCompute relay-go / exopute-supernode HMAC-SHA1 TURN verified');

  // ── 2. ulgClusterOffloadBridge with live mothra_portable_policy.wasm & computer_mesh ──
  const meshNodes = await loadComputerMeshNodes();
  check(meshNodes.length >= 2, 'loaded real computer_mesh/nodes.json inventory');
  check(meshNodes.some((n) => n.peerId === 'atlas'), 'computer_mesh inventory contains atlas');

  const dispatched = [];
  const bridge = new UlgClusterOffloadBridge({
    clusterNodes: meshNodes,
    dispatchTransport: async (req) => {
      dispatched.push(req);
      return { accepted: true, peerId: req.peer.peerId, bytes: req.capsule.byteLength };
    }
  });

  // 2a. <= 26q MoonLab circuit (16q = 1 MiB) stays local in browser WASM
  const qLocal = await bridge.routeWorkload({ kind: 'moonlab', numQubits: 16 });
  check(qLocal.schema === ULG_CLUSTER_OFFLOAD_SCHEMA, 'cluster offload schema');
  check(qLocal.admitted === true && qLocal.route === 'local-browser-wasm', '16q MoonLab stays local-browser-wasm');
  check(LOCAL_MOONLAB_MAX_QUBITS === 26, 'MoonLab threshold is exactly 26 qubits');

  // 2b. > 26q MoonLab circuit (28q dense = 4 GiB) offloads to computer_mesh over authenticated ulg.world.v2 capsule
  const qCluster = await bridge.routeWorkload({ kind: 'moonlab', numQubits: 28, step: 9 });
  check(qCluster.admitted === true && qCluster.route === 'cluster-mothra-offload', '28q MoonLab offloads to cluster');
  check(qCluster.capsule && qCluster.capsule.wireBytes instanceof Uint8Array, 'offloaded workload carries ulg.world.v2 protobuf capsule');
  const qDec = decodeOffloadWorldV2Capsule(qCluster.capsule.wireBytes);
  check(qDec.step === 9n && qDec.metadata.domain === 'moonlab', 'decoded ulg.world.v2 protobuf matches offloaded workload');
  const qTampered = Uint8Array.from(qCluster.capsule.wireBytes);
  qTampered[qTampered.length - 1] ^= 0xff;
  assert.throws(() => decodeOffloadWorldV2Capsule(qTampered), /envelope_sha256/, 'tampered offload capsule must fail closed');

  // 2c. Small periodic DFT cell stays local; large periodic DFT k-mesh sweep offloads
  const dftLocal = await bridge.routeWorkload({ kind: 'dft', atomCount: 4, kPointCount: 8, ecutEv: 400 });
  check(dftLocal.admitted === true && dftLocal.route === 'local-browser-wasm', 'small DFT cell stays local');
  const dftCluster = await bridge.routeWorkload({ kind: 'dft', atomCount: 32, kPointCount: 256, ecutEv: 800, kPartitions: 8 });
  check(dftCluster.admitted === true && dftCluster.route === 'cluster-mothra-offload', 'large DFT k-mesh sweep offloads');

  // 2d. Distributed MPM partition admitted via live mothra_portable_policy.wasm
  const mpmDist = await bridge.routeWorkload({
    kind: 'mpm_partition',
    nx: 64,
    ny: 64,
    nz: 64,
    numParticles: 250000,
    precision: 'f32',
    numSlabs: 4
  });
  check(mpmDist.admitted === true && mpmDist.route === 'cluster-mothra-offload', 'distributed MPM partition routes via MoThRA');
  check(dispatched.length === 3, 'transport received all 3 offloaded capsules');

  // 2e. 40q TN/MPS circuit offloads cleanly; 40q dense statevector (16 TiB) MUST fail closed!
  const qMps = await bridge.routeWorkload({ kind: 'moonlab', numQubits: 40, method: 'mps', bondDim: 64 });
  check(qMps.admitted === true && qMps.route === 'cluster-mothra-offload', '40q MPS circuit offloads to cluster');
  const impossible = await bridge.routeWorkload({ kind: 'moonlab', numQubits: 40, method: 'statevector' });
  check(impossible.admitted === false && impossible.route === 'rejected-fail-closed', '40q dense (16 TiB) MUST fail closed');
  check(impossible.blockers.includes('mothra-cluster-admission-denied'), 'fail-closed blocker reported');
  console.log('[PASS] 2. ulgClusterOffloadBridge routing, live mothra_portable_policy.wasm admission & fail-closed enforcement verified');

  // ── 3. eshkolEmacsLawIrBridge eshkol.event/v1 protocol ────────────────────
  const emacsBridge = new EshkolEmacsLawIrBridge();
  const sampleLaw = '(define-law iron-quench (conserve energy 1e-5) (conserve momentum 1e-6) (si-dim E "J") (mpm-step 1e-4))';

  const rInspect = emacsBridge.handleEvent({
    spec: ESHKOL_EVENT_SPEC,
    id: 'req-1',
    kind: 'ulg/law-ir-inspect',
    payload: { source: sampleLaw }
  });
  check(rInspect.spec === ESHKOL_EVENT_SPEC && rInspect.payload.valid === true, 'ulg/law-ir-inspect valid');
  check(rInspect.payload.laws[0].name === 'iron-quench', 'law name parsed');
  check(rInspect.payload.invariants.length === 2, 'both conservation invariants extracted');

  for (const target of ['wgsl', 'metal', 'c11', 'cuda', 'llvm']) {
    const rEmit = emacsBridge.handleEvent({
      spec: ESHKOL_EVENT_SPEC,
      id: `emit-${target}`,
      kind: 'ulg/emit-target',
      payload: { source: sampleLaw, target }
    });
    check(rEmit.payload.target === target && rEmit.payload.code.length > 40, `ulg/emit-target(${target})`);
  }

  const rRecPass = emacsBridge.handleEvent({
    spec: ESHKOL_EVENT_SPEC,
    id: 'rec-1',
    kind: 'ulg/receipt-ledger',
    payload: { action: 'record', entry: { lawSha256: rInspect.payload.lawSha256, solver: 'mpm', step: 1, relEnergyDrift: 2e-7, momentumDrift: 1e-10, divB: 0 } }
  });
  check(rRecPass.payload.entry.passed === true && rRecPass.payload.ledger.allPassed === true, 'passing conservation receipt recorded');

  const rRecFail = emacsBridge.handleEvent({
    spec: ESHKOL_EVENT_SPEC,
    id: 'rec-2',
    kind: 'ulg/receipt-ledger',
    payload: { action: 'record', entry: { lawSha256: rInspect.payload.lawSha256, solver: 'mhd', step: 2, relEnergyDrift: 0.05, momentumDrift: 0, divB: 1e-2 } }
  });
  check(rRecFail.payload.entry.passed === false && rRecFail.payload.ledger.allPassed === false, 'violating conservation receipt flagged fail-closed');
  console.log('[PASS] 3. eshkolEmacsLawIrBridge eshkol.event/v1 inspect/emit(5 targets)/receipt-ledger verified');

  // ── 4. Adversarial Exploit Regression Tests (CRIT-1, HIGH-9, HIGH-11, MED-15, LOW-16) ──

  // 4a. CRIT-1: Protobuf trailing fields after field 21, unknown fields, wrong wireType, binary materials_blob
  {
    const trail = Uint8Array.from([0x28, 0xe7, 0x07]); // forged field 5 after field 21
    const forged = new Uint8Array(qCluster.capsule.wireBytes.byteLength + trail.byteLength);
    forged.set(qCluster.capsule.wireBytes, 0);
    forged.set(trail, qCluster.capsule.wireBytes.byteLength);
    assert.throws(() => decodeOffloadWorldV2Capsule(forged), /Trailing fields|field 21/);
    passed += 1;

    const unk = Uint8Array.from([0x98, 0x06, 0x01]); // field 99 varint 1
    const withUnk = new Uint8Array(unk.byteLength + qCluster.capsule.wireBytes.byteLength);
    withUnk.set(unk, 0);
    withUnk.set(qCluster.capsule.wireBytes, unk.byteLength);
    assert.throws(() => decodeOffloadWorldV2Capsule(withUnk), /Unknown ulg\.world\.v2 protobuf field/);
    passed += 1;

    // Binary non-JSON materials_blob (e.g., C ulg_ckpt_meta_t bytes) must decode cleanly without crashing
    const rawBinMeta = Uint8Array.from([0x00, 0xfe, 0xed, 0xfa, 0xce, 0xff]);
    const enc0 = encodeOffloadWorldV2Capsule({ step: 1 });
    // Build a valid capsule carrying raw binary bytes in field 20
    const bodyParts = [
      Uint8Array.from([0x08, 0x80, 0x80, 0x08]), // field 1 = 0x20000
      Uint8Array.from([0x12, Buffer.from('ulg-world-v2:abi2h32s6a16').length, ...Buffer.from('ulg-world-v2:abi2h32s6a16')]), // field 2
      Uint8Array.from([0x18, 0x01]), // field 3 = 1
      Uint8Array.from([0xa2, 0x01, rawBinMeta.length, ...rawBinMeta]) // field 20 raw binary
    ];
    const body = Buffer.concat(bodyParts);
    const digest = crypto.createHash('sha256').update(body).digest();
    const binWire = Buffer.concat([body, Buffer.from([0xaa, 0x01, 32]), digest]);
    const decBin = decodeOffloadWorldV2Capsule(binWire);
    check(decBin.metadata === null && decBin.materialsBlob.byteLength === rawBinMeta.length, 'binary materials_blob handled cleanly');
    void enc0;
  }

  // 4b. HIGH-11: TURN NaN expiry, non-digit expiry suffix, short secret, missing turnSecret in exopute-supernode mode,
  //     STUN post-MESSAGE-INTEGRITY ignoring (RFC 5389 §15.4), wrong REALM/NONCE rejection, loopback mintCredentials()
  {
    const vNan = verifyExoputeEphemeralTurnCredentials(secret, creds.username, creds.credential, { nowEpochSec: Number.NaN });
    check(vNan.valid === false && vNan.reason === 'invalid_now_epoch', 'TURN NaN nowEpochSec fails closed');

    const suffixUser = `${now + 600}abc:ulg-atlas`;
    const suffixCred = crypto.createHmac('sha1', secret).update(suffixUser, 'utf8').digest('base64');
    const vSuf = verifyExoputeEphemeralTurnCredentials(secret, suffixUser, suffixCred, { nowEpochSec: now });
    check(vSuf.valid === false && vSuf.reason === 'malformed_ephemeral_username', 'TURN 1800000000abc expiry suffix fails closed');

    const vShort = verifyExoputeEphemeralTurnCredentials('short', creds.username, creds.credential, { nowEpochSec: now });
    check(vShort.valid === false && vShort.reason === 'invalid_secret', 'TURN short secret fails closed');

    await assert.rejects(
      () => createLocalStunTurnServer({ mode: 'exopute-supernode', supernodeEndpoint: { host: '127.0.0.1', port: 3478 } }),
      /turnSecret/
    );
    passed += 1;

    // STUN parseStunMessage MUST ignore attributes appearing AFTER MESSAGE-INTEGRITY (except FINGERPRINT)
    const txId = crypto.randomBytes(12);
    const key = crypto.createHash('md5').update('alice:ulg.test:secret-pass').digest();
    const signed = buildStunMessage(0x0008, txId, [
      { type: 0x0006, value: Buffer.from('alice', 'utf8') }
    ], { hmacKey: key, addFingerprint: false });
    // Append a forged XOR-PEER-ADDRESS (0x0012) after MESSAGE-INTEGRITY and update msgLen
    const forgedPeerAttr = Buffer.alloc(12);
    forgedPeerAttr.writeUInt16BE(0x0012, 0);
    forgedPeerAttr.writeUInt16BE(8, 2);
    encodeXorAddressAttr('10.0.0.99', 9999).copy(forgedPeerAttr, 4);
    const smuggled = Buffer.concat([signed, forgedPeerAttr]);
    smuggled.writeUInt16BE(smuggled.length - 20, 2);
    const parsedSmuggled = parseStunMessage(smuggled);
    check(!parsedSmuggled.attrs.some((a) => a.type === 0x0012), 'STUN parser ignores attributes after MESSAGE-INTEGRITY');

    // Loopback server mintCredentials() MUST authenticate cleanly against resolveHmacKeyForUser
    const lb = await createLocalStunTurnServer({
      host: '127.0.0.1',
      port: 0,
      realm: 'ulg.loop',
      username: 'static-user',
      password: 'loopback-shared-password'
    });
    try {
      const ephem = lb.mintCredentials('ephem-peer', 300);
      check(ephem.username.includes(':ephem-peer'), 'loopback mintCredentials produces ephemeral username');
      const vEphem = verifyExoputeEphemeralTurnCredentials('loopback-shared-password', ephem.username, ephem.credential);
      check(vEphem.valid === true, 'loopback minted credentials verify with consistent secret');
    } finally {
      await lb.close();
    }
  }

  // 4c. HIGH-9 & MED-15: Law-IR comment injection, reserved kernelName, null/""/false drift, over-cap tol, depth > 256, stdio correlation_id echo
  {
    const rCmtInj = emacsBridge.handleEvent({
      spec: ESHKOL_EVENT_SPEC,
      id: 'inj-1',
      kind: 'ulg/emit-target',
      payload: { source: '(define-law ok (conserve "energy*/void evil(){}//" 1e-5))', target: 'c11' }
    });
    check(rCmtInj.kind === 'ulg/error', 'C comment injection in invComment rejected fail-closed');

    const rKwName = emacsBridge.handleEvent({
      spec: ESHKOL_EVENT_SPEC,
      id: 'inj-2',
      kind: 'ulg/emit-target',
      payload: { source: '(define-law void (conserve energy 1e-5))', target: 'c11' }
    });
    check(rKwName.kind === 'ulg/error', 'reserved C keyword kernelName rejected fail-closed');

    const rNullDrift = emacsBridge.handleEvent({
      spec: ESHKOL_EVENT_SPEC,
      id: 'rec-null',
      kind: 'ulg/receipt-ledger',
      payload: { action: 'record', entry: { solver: 'mpm', step: 3, relEnergyDrift: null, momentumDrift: '', divB: false } }
    });
    check(rNullDrift.payload.entry.passed === false, 'null/empty/false drift values fail closed');

    const rOverCap = emacsBridge.handleEvent({
      spec: ESHKOL_EVENT_SPEC,
      id: 'rec-cap',
      kind: 'ulg/receipt-ledger',
      payload: { action: 'record', entry: { solver: 'mpm', step: 4, relEnergyDrift: 0.5, momentumDrift: 0, divB: 0, maxRelEnergyDrift: 1.0 } }
    });
    check(rOverCap.payload.entry.passed === false, 'over-cap maxRelEnergyDrift fails closed');

    const deepSexp = '('.repeat(300) + 'a' + ')'.repeat(300);
    assert.throws(() => parseLawIrSexp(deepSexp), /nesting depth/);
    passed += 1;

    // Stdio parse-error correlation_id echo check
    const bridgeScript = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'eshkolEmacsLawIrBridge.js');
    const sp = spawnSync(process.execPath, [bridgeScript, '--stdio'], {
      input: '{"correlation_id":"corr-broken-json", broken\n',
      encoding: 'utf8'
    });
    const parsedErr = JSON.parse(sp.stdout.trim());
    check(parsedErr.id === 'ulg-evt-parse-error' && parsedErr.correlation_id === 'corr-broken-json', 'stdio parse-error echoes correlation_id');
  }

  // 4d. LOW-16: ulgClusterOffloadBridge honors ca.shouldMigrate, vramUsedBytes, and validates ecutEv/bondDim
  {
    assert.throws(() => estimatePeriodicDftWorkloadFootprint({ atomCount: 4, kPointCount: 8, ecutEv: Number.NaN }), RangeError);
    assert.throws(() => estimateMoonlabWorkloadFootprint({ numQubits: 40, method: 'mps', bondDim: Number.NaN }), RangeError);
    passed += 2;

    const busyBridge = new UlgClusterOffloadBridge({
      clusterNodes: [
        {
          peerId: 'saturated-node',
          vramBudgetBytes: 16 * 1024 * 1024 * 1024,
          vramUsedBytes: 15 * 1024 * 1024 * 1024, // only 1 GiB free!
          hostRamBudgetBytes: 64 * 1024 * 1024 * 1024,
          maxBufferBytes: 8 * 1024 * 1024 * 1024,
          pressure: 0.2,
          online: true
        },
        {
          peerId: 'overheated-node',
          vramBudgetBytes: 80 * 1024 * 1024 * 1024,
          vramUsedBytes: 0,
          hostRamBudgetBytes: 128 * 1024 * 1024 * 1024,
          maxBufferBytes: 32 * 1024 * 1024 * 1024,
          pressure: 0.92, // exceeds CA maxPressure=0.90 -> ca.shouldMigrate=false!
          online: true
        }
      ]
    });
    // 28q = 4 GiB: saturated-node fails VRAM (only 1 GiB free), overheated-node fails CA migration!
    const rej = await busyBridge.routeWorkload({ kind: 'moonlab', numQubits: 28 });
    check(rej.admitted === false && rej.route === 'rejected-fail-closed', 'cluster offload accounts for vramUsedBytes and ca.shouldMigrate');
  }
  console.log('[PASS] 4. Adversarial exploit regression checks (CRIT-1, HIGH-9, HIGH-11, MED-15, LOW-16) verified');

  console.log(`\nALL PHASE 4B PART 1 JS/WASM CHECKS PASSED (${passed} assertions)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

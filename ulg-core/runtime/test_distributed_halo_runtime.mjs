#!/usr/bin/env node
/**
 * @file test_distributed_halo_runtime.mjs
 * @brief Verification suite for `ulg-core/runtime/distributedHaloRuntime.js`.
 *
 * Tests:
 *   1. Multi-worker 2-cell halo exchange & atomic bidirectional cut-plane
 *      particle migration with exact monolithic P2G parity (< 1e-13) and
 *      conserved mass/momentum/enthalpy (0 duplicates, 0 drops)
 *   2. Live DBSP dirty-cell halo invalidation: quiet boundary steps transmit
 *      ZERO halo frames & ZERO bytes while maintaining exact monolithic parity
 *   3. Adversarial fail-closed capsule integrity & sequence-replay rejection:
 *      1-byte in-flight tamper, wrong HMAC key, replayed sequence, stale epoch,
 *      expired TTL, and duplicate particle ID rejection
 *   4. Standard MessagePort transferable ArrayBuffer transport adapter
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { MessageChannel } from 'node:worker_threads';

import {
  DbspHaloInvalidator,
  DistributedHaloRuntime,
  HALO_ERR_CODES,
  HaloSecurityError,
  HaloSequenceReplayGuard,
  InMemoryPeerChannelTransport,
  ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA,
  ULG_HALO_FIELDS_PER_CELL,
  ULG_HALO_WIRE_MAGIC,
  ULG_HALO_WIRE_VERSION,
  createMessagePortHaloTransport,
  packHaloSlabPayload,
  scatterParticlesToMonolithicGrid,
  sealDistributedHaloCapsule,
  sha256Hex,
  sumGridConservedInvariants,
} from './distributedHaloRuntime.js';
import {
  ULG2_WORLD_ABI_FINGERPRINT,
  ULG2_WORLD_ABI_VERSION,
  decodeOffloadWorldV2Capsule,
  encodeOffloadWorldV2Capsule,
} from '../bridges/ulgClusterOffloadBridge.js';

function maxAbsGridDiff(a, b) {
  assert.equal(a.length, b.length, 'grid lengths must match');
  let maxErr = 0.0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i] - b[i]);
    if (d > maxErr) maxErr = d;
  }
  return maxErr;
}

async function testMultiWorkerHaloAndBidirectionalMigration() {
  const nx = 16;
  const ny = 8;
  const nz = 8;
  const sessionKey = crypto.randomBytes(32);
  const runtime = new DistributedHaloRuntime({
    nx,
    ny,
    nz,
    numSlabs: 2,
    ghostWidth: 2,
    sessionKey,
    verifyDbspBatch: true,
  });

  // Seed particles on both sides of cut x=8: some crossing L->R, some R->L, plus interior particles
  const particles = [];
  let id = 0;
  // West stream crossing x=8 -> east
  for (let k = 0; k < 6; k++) {
    particles.push({
      id: id++,
      x: 7.4 + 0.08 * k,
      y: 3.2 + 0.3 * (k % 3),
      z: 3.5 + 0.2 * (k % 2),
      vx: 3.0,
      vy: 0.1,
      vz: -0.05,
      mass: 0.25,
      enthalpy: 120.0 + 5.0 * k,
    });
  }
  // East stream crossing x=8 -> west
  for (let k = 0; k < 6; k++) {
    particles.push({
      id: id++,
      x: 8.15 + 0.08 * k,
      y: 4.4 + 0.2 * (k % 3),
      z: 3.8 + 0.2 * (k % 2),
      vx: -3.2,
      vy: -0.1,
      vz: 0.05,
      mass: 0.2,
      enthalpy: 95.0 + 4.0 * k,
    });
  }
  // Far-interior particles far from x=8
  particles.push(
    { id: id++, x: 2.0, y: 4.0, z: 4.0, vx: 0.2, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 200.0 },
    { id: id++, x: 14.0, y: 4.0, z: 4.0, vx: -0.2, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 200.0 }
  );

  const totalN = particles.length;
  runtime.loadParticles(particles);

  const initGrid = scatterParticlesToMonolithicGrid(particles, { nx, ny, nz });
  const initInv = sumGridConservedInvariants(initGrid);

  let worstGridErr = 0.0;
  let totalMigrations = 0;
  const dt = 0.1;
  const t0 = 1_796_827_200_000;

  for (let s = 0; s < 8; s++) {
    const preParticles = runtime.getAllParticles();
    const monoGrid = scatterParticlesToMonolithicGrid(preParticles, { nx, ny, nz });

    const res = await runtime.step({ dt, advect: true, now: t0 + s * 10 });
    const err = maxAbsGridDiff(res.stitchedGrid, monoGrid);
    if (err > worstGridErr) worstGridErr = err;
    totalMigrations += res.migrationsThisStep;

    assert.equal(res.totalParticles, totalN, `step ${s}: exact particle conservation`);
    assert.equal(
      res.perSlabCounts[0] + res.perSlabCounts[1],
      totalN,
      `step ${s}: perSlabCounts sum == N_total`
    );
    assert.ok(err < 1e-13, `step ${s}: grid parity err=${err} >= 1e-13`);

    const massErr = Math.abs(res.gridInvariants.mass - initInv.mass) / initInv.mass;
    const hErr = Math.abs(res.gridInvariants.enthalpy - initInv.enthalpy) / initInv.enthalpy;
    assert.ok(massErr < 1e-13, `step ${s}: mass drift ${massErr}`);
    assert.ok(hErr < 1e-13, `step ${s}: enthalpy drift ${hErr}`);
  }

  assert.ok(totalMigrations >= 8, `expected bidirectional migrations >= 8, got ${totalMigrations}`);
  assert.ok(runtime.workers[0].migrationsOut > 0, 'expected west->east migrations > 0');
  assert.ok(runtime.workers[1].migrationsOut > 0, 'expected east->west migrations > 0');

  // Verify exact ID bijection at end
  const finalIds = new Set(runtime.getAllParticles().map((p) => p.id));
  assert.equal(finalIds.size, totalN, 'zero duplicate or lost IDs after multi-step crossing');

  runtime.releaseLeases();
  return {
    totalN,
    totalMigrations,
    westToEast: runtime.workers[0].migrationsOut,
    eastToWest: runtime.workers[1].migrationsOut,
    worstGridErr,
    haloFramesSent: runtime.metrics.haloFramesSent,
    migrationFramesSent: runtime.metrics.migrationFramesSent,
  };
}

async function testDbspQuietHaloZeroTransmissionOptimization() {
  const nx = 16;
  const ny = 8;
  const nz = 8;
  const runtime = new DistributedHaloRuntime({
    nx,
    ny,
    nz,
    numSlabs: 2,
    ghostWidth: 2,
    sessionKey: crypto.randomBytes(32),
    verifyDbspBatch: true,
  });

  // Two stationary boundary particles straddling x=8 PLUS two moving far-interior particles!
  // On steps 1..4, only far-interior particles move (x=1.5..2.3 and x=14.5..13.7), so boundary
  // 2-cell halo faces around x=8 are completely QUIET -> DBSP must transmit 0 frames / 0 bytes!
  const particles = [
    { id: 1, x: 7.75, y: 4.0, z: 4.0, vx: 0.0, vy: 0.0, vz: 0.0, mass: 1.0, enthalpy: 300.0 },
    { id: 2, x: 8.25, y: 4.0, z: 4.0, vx: 0.0, vy: 0.0, vz: 0.0, mass: 1.0, enthalpy: 250.0 },
    { id: 3, x: 1.50, y: 4.0, z: 4.0, vx: 0.5, vy: 0.0, vz: 0.0, mass: 0.4, enthalpy: 150.0 },
    { id: 4, x: 14.5, y: 4.0, z: 4.0, vx: -0.5, vy: 0.0, vz: 0.0, mass: 0.4, enthalpy: 150.0 },
  ];
  runtime.loadParticles(particles);

  const t0 = 1_796_827_300_000;
  // Step 0: initial halo sync transmits both faces
  const r0 = await runtime.step({ dt: 0.1, advect: true, now: t0 });
  assert.equal(r0.haloFramesThisStep, 2, 'initial step must transmit 2 dirty halo faces');
  assert.equal(r0.quietSkipsThisStep, 0, 'initial step has 0 quiet skips');

  // Steps 1..4: boundary cells unchanged -> ZERO halo frames, ZERO halo bytes!
  let quietFrames = 0;
  let quietBytes = 0;
  let quietSkips = 0;
  let maxQuietParityErr = 0.0;
  for (let s = 1; s <= 4; s++) {
    const pre = runtime.getAllParticles();
    const mono = scatterParticlesToMonolithicGrid(pre, { nx, ny, nz });
    const rs = await runtime.step({ dt: 0.1, advect: true, now: t0 + s * 10 });
    quietFrames += rs.haloFramesThisStep;
    quietBytes += rs.haloBytesThisStep;
    quietSkips += rs.quietSkipsThisStep;
    const err = maxAbsGridDiff(rs.stitchedGrid, mono);
    if (err > maxQuietParityErr) maxQuietParityErr = err;
    assert.equal(rs.haloFramesThisStep, 0, `quiet step ${s}: expected 0 halo frames transmitted`);
    assert.equal(rs.haloBytesThisStep, 0, `quiet step ${s}: expected 0 halo bytes transmitted`);
    assert.equal(rs.quietSkipsThisStep, 2, `quiet step ${s}: expected 2 quiet-halo skips`);
    assert.ok(err < 1e-13, `quiet step ${s}: cached halo parity err=${err}`);
  }

  // Step 5: perturb ONLY west boundary particle #1 (give it vx=+1.5 so it moves into halo) ->
  // ONLY west->east face should become dirty (1 frame sent, 1 face still skipped!)
  runtime.workers[0].ownedParticles.get(1).vx = 1.5;
  await runtime.step({ dt: 0.1, advect: true, now: t0 + 50 }); // advects particle #1 from 7.75 -> 7.90
  const pre6 = runtime.getAllParticles();
  const mono6 = scatterParticlesToMonolithicGrid(pre6, { nx, ny, nz });
  const r6 = await runtime.step({ dt: 0.0, advect: false, now: t0 + 60 });
  const err6 = maxAbsGridDiff(r6.stitchedGrid, mono6);
  assert.equal(r6.haloFramesThisStep, 1, 'asymmetric boundary change must transmit ONLY 1 dirty face');
  assert.equal(r6.quietSkipsThisStep, 1, 'unchanged opposite face must remain skipped (quiet)');
  assert.ok(err6 < 1e-13, `post-dirty step parity err=${err6}`);

  const dbspSnap = runtime.dbsp.snapshot();
  assert.equal(dbspSnap.totalRedundantDispatches, 0, 'DBSP must have 0 redundant dispatches');
  assert.equal(dbspSnap.batchEquivalent, true, 'DBSP I(incremental) === batch invariant must hold');

  runtime.releaseLeases();
  return {
    quietFrames,
    quietBytes,
    quietSkips,
    asymmetricDirtyFrames: r6.haloFramesThisStep,
    asymmetricQuietSkips: r6.quietSkipsThisStep,
    maxQuietParityErr,
    dbspBatchEquivalent: dbspSnap.batchEquivalent,
  };
}

async function testAdversarialTamperReplayAndSecurity() {
  const sessionKey = crypto.randomBytes(32);
  const wrongKey = crypto.randomBytes(32);
  const channelId = 'ulg.peercompute.halo.v2.test';
  const now = 1_796_827_500_000;

  const rawSlab = packHaloSlabPayload({
    slabIndex: 0,
    faceSide: 1,
    step: 1,
    ghostWidth: 2,
    ny: 4,
    nz: 4,
    fields: new Float64Array(2 * 4 * 4 * ULG_HALO_FIELDS_PER_CELL).fill(1.25),
  });

  const guard = new HaloSequenceReplayGuard({
    channelId,
    receiverId: 'node-east',
    sessionKey,
  });

  const s1 = await sealDistributedHaloCapsule({
    channelId,
    packetKind: 'halo-slab',
    senderId: 'node-west',
    receiverId: 'node-east',
    slabIndex: 0,
    faceSide: 1,
    step: 1,
    epoch: 7,
    seq: 1,
    timestampMs: now,
    ttlMs: 10_000,
    particleCount: 12,
    rawPayload: rawSlab,
    sessionKey,
  });

  // 1. Tamper 1 byte of the sealed binary halo payload -> REJECTED fail-closed
  const tampered = new Uint8Array(s1.frameBytes);
  tampered[tampered.byteLength - 80] ^= 0x01;
  await assert.rejects(
    () => guard.openAndVerify(tampered, { expectedSenderId: 'node-west', expectedEpoch: 7, nowMs: now + 50 }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED
  );

  // 2. Wrong HMAC key -> REJECTED fail-closed
  const wrongKeyGuard = new HaloSequenceReplayGuard({
    channelId,
    receiverId: 'node-east',
    sessionKey: wrongKey,
  });
  await assert.rejects(
    () => wrongKeyGuard.openAndVerify(s1.frameBytes, { expectedSenderId: 'node-west', expectedEpoch: 7, nowMs: now + 50 }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED
  );

  // 3. Stale/mismatched lease epoch -> REJECTED fail-closed (does NOT consume seq=1!)
  await assert.rejects(
    () => guard.openAndVerify(s1.frameBytes, { expectedSenderId: 'node-west', expectedEpoch: 8, nowMs: now + 50 }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.EPOCH_MISMATCH
  );

  // 4. Expired TTL timestamp -> REJECTED fail-closed
  await assert.rejects(
    () => guard.openAndVerify(s1.frameBytes, { expectedSenderId: 'node-west', expectedEpoch: 7, nowMs: now + 15_000 }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.EXPIRED
  );

  // 5. Authentic frame seq=1 -> ACCEPTED
  const ok1 = await guard.openAndVerify(s1.frameBytes, {
    expectedSenderId: 'node-west',
    expectedPacketKind: 'halo-slab',
    expectedEpoch: 7,
    nowMs: now + 100,
  });
  assert.equal(ok1.meta.seq, 1);

  // 6. Replay exact previously accepted frame seq=1 -> REJECTED fail-closed (ULG_HALO_ERR_REPLAY)
  await assert.rejects(
    () => guard.openAndVerify(s1.frameBytes, { expectedSenderId: 'node-west', expectedEpoch: 7, nowMs: now + 150 }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.REPLAY
  );

  // 7. Live in-flight 1-byte tamper inside DistributedHaloRuntime transport -> REJECTED fail-closed!
  let flippedOnce = false;
  const hostileTransport = new InMemoryPeerChannelTransport({
    onWireFrame({ frameBytes }) {
      if (!flippedOnce) {
        flippedOnce = true;
        const copy = new Uint8Array(frameBytes);
        copy[copy.byteLength - 75] ^= 0x04;
        return copy;
      }
      return frameBytes;
    },
  });
  const rtHostile = new DistributedHaloRuntime({
    nx: 16,
    ny: 6,
    nz: 6,
    numSlabs: 2,
    ghostWidth: 2,
    sessionKey,
    transport: hostileTransport,
  });
  rtHostile.loadParticles([
    { id: 1, x: 7.5, y: 3.0, z: 3.0, vx: 0.5, vy: 0.0, vz: 0.0, mass: 1.0, enthalpy: 100.0 },
    { id: 2, x: 8.5, y: 3.0, z: 3.0, vx: -0.5, vy: 0.0, vz: 0.0, mass: 1.0, enthalpy: 100.0 },
  ]);
  await assert.rejects(
    () => rtHostile.step({ dt: 0.1, advect: false, now }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED
  );
  rtHostile.releaseLeases();

  // 8. Duplicate particle ID load rejected fail-closed
  const rtDup = new DistributedHaloRuntime({
    nx: 16,
    ny: 6,
    nz: 6,
    numSlabs: 2,
    ghostWidth: 2,
    sessionKey,
  });
  assert.throws(
    () =>
      rtDup.loadParticles([
        { id: 42, x: 3.0, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 1, enthalpy: 10 },
        { id: 42, x: 12.0, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 1, enthalpy: 10 },
      ]),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.DUPLICATE_PARTICLE
  );

  return {
    verified: guard.counters.verified,
    tamperRejects: guard.counters.tamperRejects,
    replayRejects: guard.counters.replayRejects,
    expiryRejects: guard.counters.expiryRejects,
    epochRejects: guard.counters.epochRejects,
    inFlightTamperRejected: true,
    duplicatePidRejected: true,
  };
}

async function testMessagePortTransportAdapterAndThreeSlabs() {
  // Real WebWorker-compatible MessageChannel transferable ArrayBuffer full DistributedHaloRuntime run!
  const ch0 = new MessageChannel();
  const ch1 = new MessageChannel();
  const ch2 = new MessageChannel();
  try {
    const transport = createMessagePortHaloTransport({
      'node-slab-0': { sendPort: ch0.port1, recvPort: ch0.port2 },
      'node-slab-1': { sendPort: ch1.port1, recvPort: ch1.port2 },
      'node-slab-2': { sendPort: ch2.port1, recvPort: ch2.port2 },
    });

    const nx = 18;
    const ny = 6;
    const nz = 6;
    const rt = new DistributedHaloRuntime({
      nx,
      ny,
      nz,
      numSlabs: 3,
      ghostWidth: 2,
      sessionKey: crypto.randomBytes(32),
      transport,
      verifyDbspBatch: true,
    });

    const particles = [
      { id: 0, x: 5.85, y: 3.0, z: 3.0, vx: 2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 110.0 },
      { id: 1, x: 6.15, y: 3.0, z: 3.0, vx: -2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 120.0 },
      { id: 2, x: 11.85, y: 3.0, z: 3.0, vx: 2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 130.0 },
      { id: 3, x: 12.15, y: 3.0, z: 3.0, vx: -2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 140.0 },
    ];
    rt.loadParticles(particles);

    let worstErr = 0.0;
    let migs = 0;
    const now = 1_796_827_900_000;
    for (let s = 0; s < 3; s++) {
      const pre = rt.getAllParticles();
      const mono = scatterParticlesToMonolithicGrid(pre, { nx, ny, nz });
      const res = await rt.step({ dt: 0.1, advect: true, now: now + s * 10 });
      const err = maxAbsGridDiff(res.stitchedGrid, mono);
      if (err > worstErr) worstErr = err;
      migs += res.migrationsThisStep;
      assert.ok(err < 1e-13, `3-slab MessagePort step ${s}: grid parity err=${err}`);
      assert.equal(res.totalParticles, 4);
    }
    assert.ok(migs >= 4, `expected 3-slab cross-cut migrations >= 4, got ${migs}`);

    // Also verify UlgClusterOffloadBridge integration routes a local small MPM slab cleanly
    const route = await rt.evaluateOffloadRoute({
      kind: 'mpm_partition',
      numParticles: 4096,
      nx: 16,
      ny: 16,
      nz: 16,
      ghostWidth: 2,
      numSlabs: 1,
    });
    assert.equal(route.admitted, true, 'local small MPM slab must be MoThRA-admitted');
    assert.equal(route.route, 'local-browser-wasm');

    rt.releaseLeases();
    return {
      threeSlabMessagePortOk: true,
      threeSlabMigrations: migs,
      threeSlabMaxGridErr: worstErr,
      offloadRoute: route.route,
    };
  } finally {
    ch0.port1.close(); ch0.port2.close();
    ch1.port1.close(); ch1.port2.close();
    ch2.port1.close(); ch2.port2.close();
  }
}

async function testPhase6AuditRegressions() {
  const sessionKey = crypto.randomBytes(32);
  const now0 = 1_796_828_000_000;

  // ── 1. [HIGH-5] 3-slab OUT-OF-ORDER arrival (west & east reversed for BOTH halos & migrations!) ──
  let reversedDrainEvents = 0;
  class ReverseOrderTransport extends InMemoryPeerChannelTransport {
    drain(receiverId) {
      const q = super.drain(receiverId);
      if (q.length > 1) {
        reversedDrainEvents += 1;
        return q.slice().reverse();
      }
      return q;
    }
  }
  const oooTransport = new ReverseOrderTransport();
  const oooRt = new DistributedHaloRuntime({
    nx: 18,
    ny: 6,
    nz: 6,
    numSlabs: 3,
    ghostWidth: 2,
    sessionKey,
    transport: oooTransport,
    verifyDbspBatch: true,
  });
  // Particles crossing BOTH 0->1 AND 2->1 simultaneously so node-slab-1 receives BOTH west & east
  // halo frames AND BOTH west & east migration frames in REVERSED order!
  oooRt.loadParticles([
    { id: 0, x: 5.85, y: 3.0, z: 3.0, vx: 2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 110.0 },
    { id: 1, x: 6.15, y: 3.0, z: 3.0, vx: -2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 120.0 },
    { id: 2, x: 11.85, y: 3.0, z: 3.0, vx: 2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 130.0 },
    { id: 3, x: 12.15, y: 3.0, z: 3.0, vx: -2.5, vy: 0.0, vz: 0.0, mass: 0.5, enthalpy: 140.0 },
  ]);
  let oooMaxErr = 0.0;
  let oooMigrations = 0;
  for (let s = 0; s < 3; s++) {
    const pre = oooRt.getAllParticles();
    const mono = scatterParticlesToMonolithicGrid(pre, { nx: 18, ny: 6, nz: 6 });
    const res = await oooRt.step({ dt: 0.1, advect: true, now: now0 + s * 10 });
    const err = maxAbsGridDiff(res.stitchedGrid, mono);
    if (err > oooMaxErr) oooMaxErr = err;
    oooMigrations += res.migrationsThisStep;
    assert.ok(err < 1e-13, `out-of-order 3-slab step ${s}: grid parity err=${err}`);
    assert.equal(res.totalParticles, 4);
  }
  assert.ok(reversedDrainEvents >= 2, `expected reversed multi-frame deliveries >= 2 (halo + migration), got ${reversedDrainEvents}`);
  assert.ok(oooMigrations >= 4, `expected out-of-order migrations >= 4, got ${oooMigrations}`);
  oooRt.releaseLeases();

  // ── 2. [HIGH-6 #1] Require sessionKey >= 32B by default; allow explicit allowUnkeyedTestHash opt-in ──
  for (const badKey of [null, undefined, new Uint8Array(0), new Uint8Array(16), new Uint8Array(31)]) {
    assert.throws(
      () => new DistributedHaloRuntime({ nx: 16, ny: 6, nz: 6, sessionKey: badKey }),
      (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED,
      'DistributedHaloRuntime must reject missing/short sessionKey'
    );
    assert.throws(
      () => new HaloSequenceReplayGuard({ receiverId: 'node-east', sessionKey: badKey }),
      (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED,
      'HaloSequenceReplayGuard must reject missing/short sessionKey'
    );
    await assert.rejects(
      () =>
        sealDistributedHaloCapsule({
          packetKind: 'halo-slab',
          senderId: 'node-west',
          receiverId: 'node-east',
          seq: 1,
          rawPayload: new Uint8Array([1, 2, 3]),
          sessionKey: badKey,
        }),
      (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED,
      'sealDistributedHaloCapsule must reject missing/short sessionKey'
    );
  }
  // Even with allowUnkeyedTestHash: true, short non-null key must still fail closed!
  assert.throws(
    () =>
      new DistributedHaloRuntime({
        nx: 16,
        ny: 6,
        nz: 6,
        sessionKey: new Uint8Array(16),
        allowUnkeyedTestHash: true,
      }),
    (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.AUTH_FAILED
  );
  // Explicit allowUnkeyedTestHash: true with null sessionKey works for test-only SHA-256
  const unkeyedRt = new DistributedHaloRuntime({
    nx: 16,
    ny: 6,
    nz: 6,
    sessionKey: null,
    allowUnkeyedTestHash: true,
  });
  unkeyedRt.loadParticles([
    { id: 1, x: 7.5, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
  ]);
  await unkeyedRt.step({ dt: 0, advect: false, now: now0 });
  unkeyedRt.releaseLeases();

  // ── 3. [HIGH-6 #2] ulgClusterOffloadBridge.decodeOffloadWorldV2Capsule hardening ──
  const buildSignedPb = (bodyParts) => {
    const body = Buffer.concat(bodyParts);
    const digest = crypto.createHash('sha256').update(body).digest();
    return Buffer.concat([body, Buffer.from([0xaa, 0x01, 32]), digest]);
  };
  const fpBuf = Buffer.from(ULG2_WORLD_ABI_FINGERPRINT, 'utf8');
  const pbField1 = Buffer.from([0x08, 0x80, 0x80, 0x08]); // abi_version = 0x20000
  const pbField2 = Buffer.concat([Buffer.from([0x12, fpBuf.length]), fpBuf]);
  const goodMeta = Buffer.from('{"ok":true}', 'utf8');
  const goodStateHex = crypto.createHash('sha256').update(goodMeta).digest('hex');

  // 3a. Mismatched state_sha256 (even with valid recomputed envelope_sha256!) -> rejected
  const wrongStateHex = '0'.repeat(64);
  const badStatePb = buildSignedPb([
    pbField1,
    pbField2,
    Buffer.concat([Buffer.from([0x9a, 0x01, 64]), Buffer.from(wrongStateHex, 'utf8')]),
    Buffer.concat([Buffer.from([0xa2, 0x01, goodMeta.length]), goodMeta]),
  ]);
  assert.throws(() => decodeOffloadWorldV2Capsule(badStatePb), /state_sha256/);

  // 3b. Non-finite sim_time_s (NaN) -> rejected
  const nanBuf = Buffer.alloc(8);
  nanBuf.writeDoubleLE(Number.NaN, 0);
  const nanTimePb = buildSignedPb([
    pbField1,
    pbField2,
    Buffer.concat([Buffer.from([0x21]), nanBuf]),
    Buffer.concat([Buffer.from([0x9a, 0x01, 64]), Buffer.from(goodStateHex, 'utf8')]),
    Buffer.concat([Buffer.from([0xa2, 0x01, goodMeta.length]), goodMeta]),
  ]);
  assert.throws(() => decodeOffloadWorldV2Capsule(nanTimePb), /Non-finite sim_time_s/);
  assert.throws(() => encodeOffloadWorldV2Capsule({ simTimeS: Number.NaN }), RangeError);

  // 3c. Invalid JSON in field 20 (JSON-encoded text) -> fails closed instead of silently null!
  const badJsonMeta = Buffer.from('{"broken": ', 'utf8');
  const badJsonSha = crypto.createHash('sha256').update(badJsonMeta).digest('hex');
  const badJsonPb = buildSignedPb([
    pbField1,
    pbField2,
    Buffer.concat([Buffer.from([0x9a, 0x01, 64]), Buffer.from(badJsonSha, 'utf8')]),
    Buffer.concat([Buffer.from([0xa2, 0x01, badJsonMeta.length]), badJsonMeta]),
  ]);
  assert.throws(() => decodeOffloadWorldV2Capsule(badJsonPb), /Invalid JSON metadata/);

  // ── 4. [HIGH-6 #3] openAndVerify cross-checks ALL header/metadata identity fields ──
  {
    const te = new TextEncoder();
    const rawBytes = new Uint8Array([1, 2, 3, 4]);
    const payloadSha256 = await sha256Hex(rawBytes);
    const nonceHex = crypto.randomBytes(16).toString('hex');
    const channelId = 'ulg.peercompute.halo.v2.crosscheck';
    const worldCap = encodeOffloadWorldV2Capsule({
      step: 5,
      simTimeS: 0.25,
      particleCount: 1,
      materialCount: 2,
      metadata: {
        schema: ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA,
        channelId,
        packetKind: 'halo-slab',
        senderId: 'node-west',
        receiverId: 'node-east',
        slabIndex: 0,
        faceSide: 1,
        step: 5,
        simTimeS: 0.25,
        epoch: 3,
        seq: 1,
        timestampMs: now0,
        ttlMs: 10_000,
        nonceHex,
        payloadSha256,
        rawByteLength: rawBytes.byteLength,
      },
    });
    // Outer meta claims different step/epoch/senderId/simTimeS than inner worldCap.metadata, signed with valid key!
    for (const mismatch of [
      { step: 6 },
      { epoch: 99 },
      { senderId: 'spoofed-peer' },
      { simTimeS: 0.99 },
    ]) {
      const outerMeta = {
        schema: ULG_DISTRIBUTED_HALO_RUNTIME_SCHEMA,
        channelId,
        packetKind: 'halo-slab',
        senderId: 'node-west',
        receiverId: 'node-east',
        slabIndex: 0,
        faceSide: 1,
        step: 5,
        simTimeS: 0.25,
        epoch: 3,
        seq: 1,
        timestampMs: now0,
        ttlMs: 10_000,
        nonceHex,
        payloadSha256,
        worldEnvelopeSha256: worldCap.envelopeSha256Hex,
        authMode: 'hmac-sha256',
        ...mismatch,
      };
      const metaBytes = te.encode(JSON.stringify(outerMeta));
      const pbBytes = worldCap.wireBytes;
      const pre = new ArrayBuffer(20);
      const dv = new DataView(pre);
      dv.setUint32(0, ULG_HALO_WIRE_MAGIC, true);
      dv.setUint32(4, ULG_HALO_WIRE_VERSION, true);
      dv.setUint32(8, metaBytes.byteLength, true);
      dv.setUint32(12, pbBytes.byteLength, true);
      dv.setUint32(16, rawBytes.byteLength, true);
      const body = Buffer.concat([Buffer.from(pre), Buffer.from(metaBytes), Buffer.from(pbBytes), Buffer.from(rawBytes)]);
      const tagHex = crypto
        .createHmac('sha256', sessionKey)
        .update(Buffer.concat([Buffer.from(`ulg2.halo.capsule.v2|${channelId}|`, 'utf8'), body]))
        .digest('hex');
      const forgedFrame = new Uint8Array(Buffer.concat([body, Buffer.from(tagHex, 'utf8')]));
      const g = new HaloSequenceReplayGuard({ channelId, receiverId: 'node-east', sessionKey });
      await assert.rejects(
        () => g.openAndVerify(forgedFrame, { nowMs: now0 + 10 }),
        (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.TAMPER
      );
    }
  }

  // ── 5. [HIGH-6 #4] loadParticles() resets ghost caches + DBSP; NaN rejected; accumulated drift tracked ──
  {
    const reloadRt = new DistributedHaloRuntime({
      nx: 16,
      ny: 6,
      nz: 6,
      numSlabs: 2,
      ghostWidth: 2,
      sessionKey,
      verifyDbspBatch: true,
    });
    // First load: heavy particles right at boundary x=7.8 / x=8.2 -> populates cachedNeighborGhosts & DBSP
    reloadRt.loadParticles([
      { id: 1, x: 7.8, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 10.0, enthalpy: 5000.0 },
      { id: 2, x: 8.2, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 10.0, enthalpy: 5000.0 },
    ]);
    await reloadRt.step({ dt: 0, advect: false, now: now0 });
    assert.ok(reloadRt.workers[0].cachedNeighborGhosts.size > 0, 'cached ghosts populated before reload');

    // Second load: ONLY far-interior particles (ZERO boundary ghost contribution!)
    const setB = [
      { id: 10, x: 2.0, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
      { id: 11, x: 14.0, y: 3.0, z: 3.0, vx: 0, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
    ];
    reloadRt.loadParticles(setB);
    assert.equal(reloadRt.workers[0].cachedNeighborGhosts.size, 0, 'loadParticles must clear cachedNeighborGhosts');
    assert.equal(reloadRt.workers[0].lastInteriorGrid, null, 'loadParticles must clear lastInteriorGrid');
    assert.equal(reloadRt.dbsp.faceState.size, 0, 'loadParticles must reset DBSP faceState');

    const monoB = scatterParticlesToMonolithicGrid(setB, { nx: 16, ny: 6, nz: 6 });
    const resB = await reloadRt.step({ dt: 0, advect: false, now: now0 + 10 });
    assert.equal(maxAbsGridDiff(resB.stitchedGrid, monoB), 0.0, 'reloaded grid must have ZERO stale ghost leakage');
    reloadRt.releaseLeases();

    // NaN in quantizedCellSignature rejected fail-closed + accumulated boundary drift triggers DBSP refresh!
    const dbspInv = new DbspHaloInvalidator({ quantEps: 1e-6, maxDrift: 1e-6, verifyBatch: true });
    const nanFields = new Float64Array(2 * ULG_HALO_FIELDS_PER_CELL);
    nanFields[0] = Number.NaN;
    await assert.rejects(() => dbspInv.evaluateFace('s0:east', nanFields), RangeError);

    // Zero-deadband drift (-0.8*eps -> +0.8*eps = 1.6*eps > eps) MUST trigger dirty refresh!
    const f0 = new Float64Array(4 * ULG_HALO_FIELDS_PER_CELL);
    f0[0] = -0.8e-6;
    const d0 = await dbspInv.evaluateFace('s0:east', f0);
    assert.equal(d0.isDirty, true);
    const f1 = new Float64Array(4 * ULG_HALO_FIELDS_PER_CELL);
    f1[0] = +0.8e-6;
    const d1 = await dbspInv.evaluateFace('s0:east', f1);
    assert.equal(d1.isDirty, true, 'deadband drift 1.6*eps must trigger dirty refresh');
    assert.equal(d1.driftTriggered, true);
    assert.equal(d1.batchEquivalent, true);
    // Next stationary step must be quiet again (0 redundant dispatches)
    const d2 = await dbspInv.evaluateFace('s0:east', new Float64Array(f1));
    assert.equal(d2.isDirty, false, 'stationary step after drift refresh must be quiet');
    assert.equal(dbspInv.snapshot().totalRedundantDispatches, 0);
  }

  // ── 6. [MEDIUM-6 #1] Incoming migrant NaN/OOB/non-array/bad-mass rejection ──
  {
    const badMigrantPayloads = [
      '{"not":"an-array"}',
      JSON.stringify([{ id: 99, x: 8.2, y: 0.1, z: 3.0, vx: 1, vy: 0, vz: 0, mass: 1, enthalpy: 10 }]), // y < 0.5 OOB
      JSON.stringify([{ id: 99, x: 8.2, y: 3.0, z: 5.9, vx: 1, vy: 0, vz: 0, mass: 1, enthalpy: 10 }]), // z > nz-1.5 OOB
      JSON.stringify([{ id: 99, x: 8.2, y: 3.0, z: 3.0, vx: 1, vy: 0, vz: 0, mass: 0, enthalpy: 10 }]), // mass <= 0
      JSON.stringify([{ id: 99, x: 8.2, y: 3.0, z: 3.0, vx: 'NaN', vy: 0, vz: 0, mass: 1, enthalpy: 10 }]), // non-finite vx
      JSON.stringify([{ id: 99, x: 8.2, y: 3.0, z: 3.0, vx: 1, vy: 0, vz: 0, mass: 1, enthalpy: null }]), // non-finite enthalpy
    ];
    for (const badJson of badMigrantPayloads) {
      let rtMig = null;
      const injectTransport = new InMemoryPeerChannelTransport({
        async onWireFrame({ senderId, receiverId, frameBytes, meta }) {
          if (meta.packetKind === 'particle-migration') {
            // Re-seal a validly authenticated migration capsule carrying the malicious migrant payload!
            const lease = rtMig.haloLeases.get(rtMig._haloTileId(meta.srcSlab, meta.faceSide));
            const rawBytes = new TextEncoder().encode(badJson);
            const forged = await sealDistributedHaloCapsule({
              channelId: 'ulg.peercompute.halo.v2',
              packetKind: 'particle-migration',
              senderId,
              receiverId,
              slabIndex: meta.srcSlab,
              faceSide: meta.faceSide,
              step: meta.step,
              simTimeS: 0.1,
              epoch: lease.epoch,
              seq: meta.seq,
              timestampMs: now0,
              ttlMs: 30_000,
              particleCount: 1,
              rawPayload: rawBytes,
              sessionKey,
            });
            return forged.frameBytes;
          }
          return frameBytes;
        },
      });
      rtMig = new DistributedHaloRuntime({
        nx: 16,
        ny: 6,
        nz: 6,
        numSlabs: 2,
        ghostWidth: 2,
        sessionKey,
        transport: injectTransport,
      });
      rtMig.loadParticles([
        { id: 1, x: 7.9, y: 3.0, z: 3.0, vx: 2.0, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
      ]);
      await assert.rejects(
        () => rtMig.step({ dt: 0.1, advect: true, now: now0 }),
        (err) => err instanceof HaloSecurityError && err.code === HALO_ERR_CODES.INVALID_FRAME,
        `malformed migrant payload must fail closed: ${badJson}`
      );
      assert.equal(rtMig.workers[1].ownedParticles.size, 0, 'rejected migrant batch must not mutate receiver');
      rtMig.releaseLeases();
    }
  }

  // ── 7. [MEDIUM-6 #2] Approaching-expiry lease auto-renewal inside step() ──
  {
    const renewRt = new DistributedHaloRuntime({
      nx: 16,
      ny: 6,
      nz: 6,
      numSlabs: 2,
      ghostWidth: 2,
      ttlMs: 100,
      sessionKey,
    });
    renewRt.loadParticles([
      { id: 1, x: 7.5, y: 3.0, z: 3.0, vx: 0.1, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
      { id: 2, x: 8.5, y: 3.0, z: 3.0, vx: -0.1, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
    ]);
    for (let s = 0; s < 5; s++) {
      // Advance wall clock by 60ms per step (> 50% of ttlMs=100ms, spanning 240ms total > initial 100ms TTL!)
      await renewRt.step({ dt: 0.01, advect: true, now: now0 + s * 60 });
    }
    assert.ok(renewRt.metrics.leasesRenewed >= 4, `expected leasesRenewed >= 4, got ${renewRt.metrics.leasesRenewed}`);
    assert.ok(renewRt.broker.counters.renewed >= 4, 'broker must record lease renewals');
    renewRt.releaseLeases({ now: now0 + 300 });
  }

  // ── 8. [MEDIUM-6 #3] Multi-slab CFL jump rejection & outer-wall loop reflection ──
  {
    // 8a. Multi-slab jump (slab 0 -> slab 2 in 1 step) rejected fail-closed without losing particles!
    const cflRt = new DistributedHaloRuntime({
      nx: 18,
      ny: 6,
      nz: 6,
      numSlabs: 3,
      ghostWidth: 2,
      sessionKey,
    });
    cflRt.loadParticles([
      { id: 1, x: 5.5, y: 3.0, z: 3.0, vx: 80.0, vy: 0, vz: 0, mass: 1.0, enthalpy: 100.0 },
    ]);
    await assert.rejects(
      () => cflRt.step({ dt: 0.1, advect: true, now: now0 }),
      /CFL violation|multiple slabs/
    );
    assert.equal(cflRt.workers[0].ownedParticles.size, 1, 'failed CFL step must not lose particle');
    cflRt.releaseLeases();

    // 8b. Large |v * dt| loop-reflects cleanly off outer walls into [0.5, n - 1.5]
    const bounceRt = new DistributedHaloRuntime({
      nx: 16,
      ny: 6,
      nz: 6,
      numSlabs: 2,
      ghostWidth: 2,
      sessionKey,
    });
    bounceRt.loadParticles([
      { id: 1, x: 2.0, y: 3.0, z: 3.0, vx: -50.0, vy: 120.0, vz: -95.0, mass: 1.0, enthalpy: 100.0 },
    ]);
    await bounceRt.step({ dt: 0.5, advect: true, now: now0 });
    const [bounced] = bounceRt.getAllParticles();
    assert.ok(bounced.x >= 0.5 && bounced.x <= 14.5, `reflected x=${bounced.x} in [0.5, 14.5]`);
    assert.ok(bounced.y >= 0.5 && bounced.y <= 4.5, `reflected y=${bounced.y} in [0.5, 4.5]`);
    assert.ok(bounced.z >= 0.5 && bounced.z <= 4.5, `reflected z=${bounced.z} in [0.5, 4.5]`);
    bounceRt.releaseLeases();
  }

  return {
    outOfOrderMaxErr: oooMaxErr,
    reversedDrainEvents,
    keyValidationOk: true,
    reloadResetOk: true,
    migrantValidationOk: true,
    leaseRenewalOk: true,
    cflAndWallReflectOk: true,
  };
}

async function main() {
  const mig = await testMultiWorkerHaloAndBidirectionalMigration();
  const dbsp = await testDbspQuietHaloZeroTransmissionOptimization();
  const sec = await testAdversarialTamperReplayAndSecurity();
  const mp = await testMessagePortTransportAdapterAndThreeSlabs();
  const reg = await testPhase6AuditRegressions();

  console.log(
    'PASS: test_distributed_halo_runtime\n' +
    `  Multi-Worker Halo : N=${mig.totalN} migrations=${mig.totalMigrations} (W->E=${mig.westToEast}, E->W=${mig.eastToWest}) maxGridErr=${mig.worstGridErr.toExponential(3)} haloFrames=${mig.haloFramesSent} migFrames=${mig.migrationFramesSent}\n` +
    `  DBSP Quiet-Halo   : quietStepsFrames=${dbsp.quietFrames} quietStepsBytes=${dbsp.quietBytes} quietSkips=${dbsp.quietSkips} asymDirty=${dbsp.asymmetricDirtyFrames} asymQuiet=${dbsp.asymmetricQuietSkips} maxQuietParityErr=${dbsp.maxQuietParityErr.toExponential(3)} batchEquiv=${dbsp.dbspBatchEquivalent}\n` +
    `  Security FailCls  : verified=${sec.verified} tamperRejects=${sec.tamperRejects} replayRejects=${sec.replayRejects} expiryRejects=${sec.expiryRejects} epochRejects=${sec.epochRejects} inFlightTamper=${sec.inFlightTamperRejected} dupPidRejected=${sec.duplicatePidRejected}\n` +
    `  3-Slab MsgPort+OR : ok=${mp.threeSlabMessagePortOk} migrations=${mp.threeSlabMigrations} maxGridErr=${mp.threeSlabMaxGridErr.toExponential(3)} offloadRoute=${mp.offloadRoute}\n` +
    `  Phase6 Audit Fix  : ooo3SlabErr=${reg.outOfOrderMaxErr.toExponential(3)} reversedDrains=${reg.reversedDrainEvents} keyCheck=${reg.keyValidationOk} reloadReset=${reg.reloadResetOk} migrantCheck=${reg.migrantValidationOk} leaseRenew=${reg.leaseRenewalOk} cflReflect=${reg.cflAndWallReflectOk}`
  );
}

main().catch((err) => {
  console.error('FAIL: test_distributed_halo_runtime', err);
  process.exit(1);
});

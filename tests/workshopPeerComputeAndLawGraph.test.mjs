import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  WORKSHOP_FULL_LAW_DAG_EDGES,
  WORKSHOP_FULL_LAW_TIERS,
  buildWorkshopPresets,
  compileWorkshopAssembly,
  inspectWorkshopEntityLawGraph,
  inspectWorkshopFullLawGraph,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  WORKSHOP_PEERCOMPUTE_MP_SCHEMA,
  WORKSHOP_SHARED_BENCH_ID,
  createInMemoryWorkshopPeerBus,
  createWorkshopPeerComputeMultiplayer
} from '../src/runtime/unified/workshopPeerComputeMultiplayer.js';
import {
  buildWorkshopPresetUrl,
  parseWorkshopUrlOptions
} from '../src/runtime/unified/workshopUrlState.js';

const presets = buildWorkshopPresets();
const getPreset = (id) => {
  const found = presets.find((p) => p.id === id);
  assert.ok(found, `Missing workshop preset "${id}"`);
  return found;
};

test('Dynamic EM/MHD compiler activation: u235-critical-drop armed (0 passes cold) & deuterium-xray-fusion active only on ionizing drive (>= 8,000 K)', () => {
  const critCompiled = compileWorkshopAssembly(getPreset('u235-critical-drop'));
  assert.equal(critCompiled.activePhysics.neutronics, true);
  assert.equal(critCompiled.activePhysics.em, false, 'Cold u235-critical-drop must not waste EM passes before prompt criticality');
  assert.equal(critCompiled.activePhysics.emDynamicCapable, true, 'Fissile u235-critical-drop must arm dynamic Compton EMP + plasma MHD operator');

  const icfHot = getPreset('deuterium-xray-fusion');
  const icfHotCompiled = compileWorkshopAssembly(icfHot);
  assert.equal(icfHotCompiled.activePhysics.icfRadiationHydro, true);
  assert.equal(icfHotCompiled.icfHydroConfig.hasIonizingDrive, true);
  assert.ok(icfHotCompiled.icfHydroConfig.maxEmitterTempK >= 1e6);
  assert.equal(icfHotCompiled.activePhysics.em, true, 'Ionizing 3.5 MK hohlraum ICF drive must activate EM/MHD Biermann plasma physics');
  assert.equal(icfHotCompiled.activePhysics.emDynamicCapable, true);

  // Strip-all-labels invariance on ICF EM activation
  const icfStrippedCompiled = compileWorkshopAssembly(stripAllCosmeticLabels(icfHot));
  assert.equal(icfStrippedCompiled.activePhysics.em, true);
  assert.equal(icfStrippedCompiled.activePhysics.icfRadiationHydro, true);

  // Cold 300 K hohlraum control MUST keep EM strictly dormant (zero hardcoded preset activation!)
  const icfCold = {
    ...icfHot,
    parts: icfHot.parts.map((p) => ({ ...p, tempK: p.material === 'H' ? 20 : 300 }))
  };
  const icfColdCompiled = compileWorkshopAssembly(icfCold);
  assert.equal(icfColdCompiled.activePhysics.icfRadiationHydro, true);
  assert.equal(icfColdCompiled.icfHydroConfig.hasIonizingDrive, false);
  assert.equal(icfColdCompiled.activePhysics.em, false, 'Cold 300 K ICF control must NOT activate EM/MHD');
});

test('12-node sidebar Entity Law Graph stays backward-compatible while reflecting dynamic EM/MHD wake & Armed state', () => {
  const critCompiled = compileWorkshopAssembly(getPreset('u235-critical-drop'));
  const coldGraph = inspectWorkshopEntityLawGraph(critCompiled, -1, null);
  assert.equal(coldGraph.totalCount, 12);
  const emCold = coldGraph.nodes.find((n) => n.id === 'em-mhd');
  assert.ok(emCold);
  assert.equal(emCold.status, 'dormant');
  assert.equal(emCold.armed, true);
  assert.equal(emCold.dynamicWake, false);

  // Simulate live GPU telemetry after prompt-supercritical Compton EMP wake
  const wakeTel = {
    emActiveLive: true,
    emWakeReason: 'compton-emp-plasma-mhd',
    emPeakBT: 0.42,
    emPeakJ: 85000,
    emLorentzTorqueNm: 1.2,
    nucFissionPowerW: 1.2e14,
    nucPeakKInf: 1.38,
    fvmPeakTempK: 34000,
    fvmPeakPressurePa: 5.5e7,
    activePhysicsLive: { ...critCompiled.activePhysics, em: true }
  };
  const hotGraph = inspectWorkshopEntityLawGraph(critCompiled, -1, wakeTel);
  const emHot = hotGraph.nodes.find((n) => n.id === 'em-mhd');
  assert.equal(emHot.status, 'active');
  assert.equal(emHot.dynamicWake, true);
  assert.match(emHot.reason, /Compton EMP|Spitzer/i);
});

test('Full 19-Family Universal Law Graph displays all 19 distinct ULG law families simultaneously with accurate per-regime states', () => {
  assert.equal(WORKSHOP_FULL_LAW_TIERS.length, 5);
  assert.ok(WORKSHOP_FULL_LAW_DAG_EDGES.length >= 28);

  const check19 = (graph, label) => {
    assert.equal(graph.totalCount, 19, `${label}: expected 19 total law families`);
    assert.equal(graph.nodes.length, 19, `${label}: expected 19 nodes`);
    const ids = new Set(graph.nodes.map((n) => n.id));
    assert.equal(ids.size, 19, `${label}: all 19 node IDs must be unique`);
    assert.equal(ids.has('self-grav-hydro'), false, `${label}: collapsed self-grav-hydro node must be split into distinct law families`);
    for (const req of [
      'gate1-mat', 'ss-atlas', 'gravity-floor', 'peercompute-pool',
      'rigid-ppf', 'mpm-melt', 'fvm-fsi', 'gate2-chem',
      'em-mhd', 'plasma-mhd', 'neutronics-2g', 'rad-hydro-icf', 'bosch-hale',
      'proto-disk', 'stellar-hydro', 'galactic-ss', 'flrw-treepm',
      'rad-sb', 'eshkol-closures'
    ]) {
      assert.ok(ids.has(req), `${label}: missing law family "${req}"`);
    }
    for (const n of graph.nodes) {
      assert.ok(n.operatorId && n.operatorId.length > 0, `${n.id} missing operatorId`);
      assert.ok(n.equation && n.equation.length > 0, `${n.id} missing equation`);
    }
  };

  // 1. Deuterium X-Ray Fusion ICF preset
  const icfComp = compileWorkshopAssembly(getPreset('deuterium-xray-fusion'));
  const icfGraph = inspectWorkshopFullLawGraph(icfComp, -1, {
    emActiveLive: true,
    emWakeReason: 'icf-biermann-mhd',
    emPeakBT: 14.2,
    emPeakJ: 2.5e7,
    fusionPowerW: 4.1e14,
    activePhysicsLive: { ...icfComp.activePhysics, em: true },
    icfHydro: {
      mhdActive: true,
      emPeakBT: 14.2,
      emPeakJ: 2.5e7,
      peakSpitzerSigmaSPerM: 1.8e6,
      peakHallParam: 0.42,
      magEnergyJ: 120.5,
      compressionRatio: 28.4,
      coreTempK: 5.2e7,
      fusionPowerW: 4.1e14,
      xrayDriveFluxWM2: 8.5e18
    }
  });
  check19(icfGraph, 'deuterium-xray-fusion');
  assert.equal(icfGraph.nodes.find((n) => n.id === 'rad-hydro-icf').status, 'active');
  assert.equal(icfGraph.nodes.find((n) => n.id === 'bosch-hale').status, 'active');
  assert.equal(icfGraph.nodes.find((n) => n.id === 'em-mhd').status, 'active');
  assert.equal(icfGraph.nodes.find((n) => n.id === 'plasma-mhd').status, 'active');
  assert.equal(icfGraph.nodes.find((n) => n.id === 'flrw-treepm').status, 'dormant');

  // 2. u235-critical-drop dynamic wake
  const critComp = compileWorkshopAssembly(getPreset('u235-critical-drop'));
  const critWakeGraph = inspectWorkshopFullLawGraph(critComp, -1, {
    emActiveLive: true,
    emWakeReason: 'compton-emp-plasma-mhd',
    emPeakBT: 0.35,
    emPeakJ: 45000,
    nucFissionPowerW: 2.0e14,
    nucPeakKInf: 1.41,
    activePhysicsLive: { ...critComp.activePhysics, em: true }
  });
  check19(critWakeGraph, 'u235-critical-drop-wake');
  assert.equal(critWakeGraph.nodes.find((n) => n.id === 'neutronics-2g').status, 'active');
  assert.equal(critWakeGraph.nodes.find((n) => n.id === 'em-mhd').dynamicWake, true);
  assert.equal(critWakeGraph.nodes.find((n) => n.id === 'em-mhd').status, 'active');
  assert.equal(critWakeGraph.nodes.find((n) => n.id === 'plasma-mhd').status, 'active');
  assert.ok(critWakeGraph.dynamicWakeCount >= 1);

  // 3. Supergalactic Cosmic Web + active PeerCompute pool
  const cosmoComp = compileWorkshopAssembly(getPreset('big-bang-cosmic-web'));
  const cosmoGraph = inspectWorkshopFullLawGraph(cosmoComp, -1, null, null, {
    connected: true,
    roomId: 'astro-pool',
    peerCount: 2,
    poolWorkerCount: 3,
    totalPoolCores: 24,
    activeLeaseCount: 3,
    remoteJobsCompleted: 8,
    failovers: 0
  });
  check19(cosmoGraph, 'big-bang-cosmic-web');
  assert.equal(cosmoGraph.nodes.find((n) => n.id === 'flrw-treepm').status, 'active');
  assert.equal(cosmoGraph.nodes.find((n) => n.id === 'galactic-ss').status, 'dormant');
  assert.equal(cosmoGraph.nodes.find((n) => n.id === 'peercompute-pool').status, 'active');
});

test('PeerCompute Multiplayer: shared collab, disjoint personal spatial benches, solo lock, compute pooling & automatic failover', async () => {
  const bus = createInMemoryWorkshopPeerBus();
  const baseAsm = {
    id: 'mp-test-asm',
    name: 'Test Rig',
    environment: 'earth_lab',
    parts: [
      { id: 'p0', name: 'Cu Block', shape: 'Box', material: 'Cu', pos: [0, 0.2, 0], scale: [0.15, 0.15, 0.15] }
    ]
  };

  let peerBSyncedAsm = null;
  let peerBSimCtrl = null;
  const peerBExecutedTasks = [];

  const peerA = createWorkshopPeerComputeMultiplayer({
    peerId: 'peer-alpha',
    callsign: 'Alpha',
    hardwareCaps: { hasWebGpu: true, cores: 4, maxStorageMB: 128, tier: 'medium', adapterName: 'Laptop GPU' },
    testBus: bus,
    enableNodeKernel: false
  });
  const peerB = createWorkshopPeerComputeMultiplayer({
    peerId: 'peer-beta',
    callsign: 'Beta',
    hardwareCaps: { hasWebGpu: true, cores: 16, maxStorageMB: 1024, tier: 'ultra', adapterName: 'Desktop RTX' },
    testBus: bus,
    enableNodeKernel: false,
    onRemoteAssemblySync: (asm) => { peerBSyncedAsm = asm; },
    onRemoteSimControl: (ctrl) => { peerBSimCtrl = ctrl; },
    onComputeTaskRequest: async ({ taskType, payload }) => {
      peerBExecutedTasks.push({ taskType, xVal: payload.xVal });
      return { executedBy: 'peer-beta', xVal: payload.xVal, value: payload.xVal * 2.5 };
    }
  });

  try {
    assert.equal(peerA.schema, WORKSHOP_PEERCOMPUTE_MP_SCHEMA);
    assert.equal(peerA.getStatus().hasOfficialPeerComputeCore, true);
    assert.equal(peerB.getStatus().hasOfficialPeerComputeCore, true);

    await peerA.joinRoom({ roomId: 'lab-42', initialAssembly: baseAsm });
    await peerB.joinRoom({ roomId: 'lab-42', initialAssembly: baseAsm });

    assert.equal(peerA.getStatus().peerCount, 1);
    assert.equal(peerB.getStatus().peerCount, 1);
    assert.equal(peerA.getStatus().poolWorkerCount, 2);
    assert.equal(peerA.getStatus().totalPoolCores, 20);

    // 1. Shared collaborative editing + sim control convergence
    const editedAsm = {
      ...baseAsm,
      parts: [
        ...baseAsm.parts,
        { id: 'p1', name: 'Fe Gear', shape: 'Gear', material: 'Fe', pos: [0.4, 0.2, 0], scale: [0.2, 0.05, 0.2] }
      ]
    };
    peerA.publishAssemblyEdit(editedAsm, { reason: 'add-part' });
    assert.ok(peerBSyncedAsm, 'Peer B must receive shared bench edit immediately');
    assert.equal(peerBSyncedAsm.parts.length, 2);
    assert.equal(peerBSyncedAsm.parts[1].material, 'Fe');

    peerA.publishSimControl({ mode: 'simulate', simPlaying: true, simDtSec: 0.005, reset: false });
    assert.ok(peerBSimCtrl);
    assert.equal(peerBSimCtrl.mode, 'simulate');
    assert.equal(peerBSimCtrl.simPlaying, true);
    assert.equal(peerBSimCtrl.simDtSec, 0.005);

    // 2. Disjoint personal spatial bench zones + Solo Lock vs Open Collab
    const benchA = peerA.claimPersonalBench(editedAsm);
    const benchB = peerB.claimPersonalBench(baseAsm);
    assert.notEqual(benchA.benchId, WORKSHOP_SHARED_BENCH_ID);
    assert.notEqual(benchB.benchId, WORKSHOP_SHARED_BENCH_ID);
    assert.notEqual(benchA.benchId, benchB.benchId);
    const distZones = Math.hypot(
      benchA.origin[0] - benchB.origin[0],
      benchA.origin[2] - benchB.origin[2]
    );
    assert.ok(distZones >= 5.0, `Personal bench zones must not overlap (got ${distZones} m)`);

    // Solo-locked personal bench must block Peer B from switching into Peer A's bench
    const lockedAttempt = peerB.switchToBench(benchA.benchId);
    assert.equal(lockedAttempt.ok, false);
    assert.equal(lockedAttempt.reason, 'bench-solo-locked');

    // Unlocking personal bench lets Peer B collaborate inside Peer A's spatial zone!
    peerA.setPersonalBenchCollab(true);
    const unlockedAttempt = peerB.switchToBench(benchA.benchId);
    assert.equal(unlockedAttempt.ok, true);

    // 3D peer spatial overlay geometry renders non-empty floor frames + neighbor wireframes
    const overlayLines = peerA.buildPeer3dOverlayGeometry(editedAsm);
    assert.ok(overlayLines instanceof Float32Array && overlayLines.length > 0 && overlayLines.length % 14 === 0);

    // 3. Compute Resource Pooling: strongest peer delegation + CAS-sharded sweep offload
    const delRes = peerA.delegateBenchComputeToStrongestPeer(benchA.benchId);
    assert.equal(delRes.isRemote, true, 'Stronger ultra/16-core Peer B must win delegation');
    assert.equal(delRes.computeOwnerPeerId, 'peer-beta');

    const sweepItems = [300, 450, 600, 750, 900].map((xVal) => ({ xVal }));
    const sweepRes = await peerA.executePooledSweep(sweepItems, {
      taskType: 'eshkol-distill-sample',
      localExecutor: async (payload) => ({ executedBy: 'peer-alpha', xVal: payload.xVal, value: payload.xVal * 2.5 })
    });
    assert.equal(sweepRes.length, 5);
    const remoteWins = sweepRes.filter((r) => r.remote).length;
    const localWins = sweepRes.filter((r) => !r.remote).length;
    assert.ok(remoteWins >= 2, `Expected pooled sweep to offload shards to Peer B (got ${remoteWins})`);
    assert.ok(localWins >= 1, `Expected local GPU to also process its slice (got ${localWins})`);
    assert.equal(peerBExecutedTasks.length, remoteWins);
    assert.equal(peerA.getStatus().remoteJobsCompleted, remoteWins);
    assert.equal(peerB.getStatus().jobsExecutedForPeers, remoteWins);

    // 4. Automatic Fail-Closed Failover when Peer B disconnects mid-task!
    const hangingPeerC = createWorkshopPeerComputeMultiplayer({
      peerId: 'peer-gamma',
      callsign: 'Gamma',
      hardwareCaps: { hasWebGpu: true, cores: 32, maxStorageMB: 2048, tier: 'ultra' },
      testBus: bus,
      enableNodeKernel: false,
      onComputeTaskRequest: async () => new Promise(() => {}) // never resolves
    });
    peerB.leaveRoom();
    await hangingPeerC.joinRoom({ roomId: 'lab-42', initialAssembly: baseAsm });
    assert.equal(peerA.getStatus().peerCount, 1);

    const failoverPromise = peerA.dispatchPooledTask('eshkol-distill-sample', { xVal: 500 }, {
      timeoutMs: 250,
      localExecutor: async (payload) => ({ executedBy: 'peer-alpha-failover', xVal: payload.xVal })
    });
    // Disconnect Gamma immediately to test immediate peer-departure failover!
    hangingPeerC.leaveRoom();
    const failoverRes = await failoverPromise;
    assert.equal(failoverRes.remote, false);
    assert.equal(failoverRes.result.executedBy, 'peer-alpha-failover');
    assert.ok(peerA.getStatus().failovers >= 1);
    hangingPeerC.dispose();
  } finally {
    peerA.dispose();
    peerB.dispose();
  }
});

test('Workshop URL state round-trips ?room=, ?relay=, and ?bench=personal cleanly', () => {
  const href = buildWorkshopPresetUrl('https://ulg.local/workshop.html', {
    presetId: 'deuterium-xray-fusion',
    sim: true,
    roomId: 'fusion-room-7',
    relayUrl: 'wss://relay.ulg.test/ws',
    benchMode: 'personal'
  });
  const parsed = parseWorkshopUrlOptions(new URL(href).search, '', presets);
  assert.equal(parsed.resolvedPresetId, 'deuterium-xray-fusion');
  assert.equal(parsed.autoStartSim, true);
  assert.equal(parsed.mpRoomId, 'fusion-room-7');
  assert.equal(parsed.mpRelayUrl, 'wss://relay.ulg.test/ws');
  assert.equal(parsed.mpBenchMode, 'personal');
});

test('Strict zero-innerHTML & zero-AI-attribution check on new Workshop modal & multiplayer files', () => {
  const files = [
    'src/demos/workshopLawGraphModal.js',
    'src/demos/workshopMultiplayerUi.js',
    'src/runtime/unified/workshopPeerComputeMultiplayer.js'
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(/\.innerHTML\s*=/.test(src), false, `${rel} must not use innerHTML`);
    assert.equal(/insertAdjacentHTML/.test(src), false, `${rel} must not use insertAdjacentHTML`);
    assert.equal(/Co-Authored-By:/i.test(src), false, `${rel} must contain zero AI attribution`);
  }
});

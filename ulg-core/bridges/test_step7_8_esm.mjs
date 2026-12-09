/**
 * @file test_step7_8_esm.mjs
 * @brief Comprehensive live Node ESM verification for Step 7:
 *   1. 5-pillar `browserStackBridge.js` (MoonLab + TensorCore + Eshkol + SbNN + libirrep WASM)
 *   2. `ulgPeerComputeHaloBridge.js` (real PeerCompute `SpatialTileLeaseBroker` multi-slab halo)
 *   3. `ulgMothraAdmissionBridge.js` (real MoThRA `mothra_portable_policy.wasm` admission & CA migration)
 */

import assert from 'node:assert/strict';

import {
  UNIFIED_MAT_ROW_BYTES,
  UNIFIED_MAT_ROW_FLOATS,
  createBrowserStackBridge,
  loadTensorCoreWebGPU,
  packUnifiedMatRowFloat32,
  resolveClosureMaterialFields,
  clebschGordan,
  wigner3j,
  wignerDSmall,
  sphericalHarmonicReal,
  quatCompose,
  pointGroupOrder,
  pointGroupInfo,
  runSbnnConservationGatedSurrogate,
  checkTorqueNetEquivariance,
} from './browserStackBridge.js';

import {
  SpatialTileLeaseBroker,
  UlgPeerComputeHaloCoordinator,
  partitionDomainAlongX,
  packHaloSlabPayload,
  scatterParticlesToMonolithicGrid,
  sumGridConservedInvariants,
} from './ulgPeerComputeHaloBridge.js';

import {
  MOTHRA_BLOCK_BITS,
  loadUlgMothraWasm,
  estimateUlgMpmSlabFootprint,
  admitUlgMpmSlab,
  evaluateSlabMigrationCA,
  planThermalPressureSlabMigration,
} from './ulgMothraAdmissionBridge.js';

function makePeriodicAcousticDataset(n, numPairs) {
  const rhoInBatch = new Float64Array(numPairs * n);
  const rhoOutBatch = new Float64Array(numPairs * n);
  const momInBatch = new Float64Array(numPairs * n);
  const momOutBatch = new Float64Array(numPairs * n);

  /* Linear periodic shift by 1 cell preserves mass, momentum, and discrete acoustic energy exactly */
  for (let p = 0; p < numPairs; p++) {
    const a1 = 0.08 * Math.cos(0.7 * p + 0.3);
    const a2 = 0.04 * Math.sin(1.1 * p + 0.5);
    const b1 = 0.12 * Math.sin(0.9 * p + 0.2);
    const b2 = 0.05 * Math.cos(1.3 * p + 0.4);
    for (let i = 0; i < n; i++) {
      const x = (2.0 * Math.PI * i) / n;
      const rho = 1.0 + a1 * Math.cos(x) + a2 * Math.sin(2.0 * x);
      const mom = 0.15 + b1 * Math.sin(x) + b2 * Math.cos(2.0 * x);
      rhoInBatch[p * n + i] = rho;
      momInBatch[p * n + i] = mom;
      const j = (i + 1) % n;
      rhoOutBatch[p * n + j] = rho;
      momOutBatch[p * n + j] = mom;
    }
  }
  return { rhoInBatch, rhoOutBatch, momInBatch, momOutBatch };
}

function makeTestParticles3D(nx, ny, nz, count = 240) {
  const particles = [];
  let state = 0x12345678;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    /* Place extra particles near the slab boundary x = nx/2 so ghost layers carry heavy flux */
    const nearInterface = i < count / 2;
    const x = nearInterface
      ? (nx / 2) + (rand() - 0.5) * 2.4
      : 1.5 + rand() * (nx - 3.0);
    const y = 1.5 + rand() * (ny - 3.0);
    const z = 1.5 + rand() * (nz - 3.0);
    const mass = 0.5 + 1.5 * rand();
    const vx = -1.2 + 2.4 * rand();
    const vy = -0.8 + 1.6 * rand();
    const vz = -0.5 + 1.0 * rand();
    const enthalpy = mass * (2.5e5 + 4.0e4 * rand());
    particles.push({ x, y, z, mass, vx, vy, vz, enthalpy });
  }
  return particles;
}

async function runTests() {
  const receipts = {};

  /* =========================================================================
   * TEST 1: 5-Pillar browserStackBridge.js (MoonLab + TensorCore + Eshkol + SbNN + libirrep)
   * ========================================================================= */
  const stack = await createBrowserStackBridge();
  try {
    const caps = stack.capabilities();
    assert.equal(caps.moonlabWasmLoaded, true, 'MoonLab WASM loaded');
    assert.equal(caps.ulgMpmEmitterLoaded, true, 'Eshkol emitter WASM loaded');
    assert.equal(caps.sbnnWasmLoaded, true, 'SbNN WASM loaded');
    assert.equal(caps.libirrepWasmLoaded, true, 'libirrep WASM loaded');
    assert.equal(caps.fivePillarParity, true, '5-pillar browser parity');
    assert.equal(caps.unifiedMatRowBytes, UNIFIED_MAT_ROW_BYTES);
    assert.equal(UNIFIED_MAT_ROW_FLOATS, 32);

    /* 1a. Live MoonLab + Eshkol derivation */
    const derived = await stack.deriveQuantumMaterial({
      hubbardUEv: 1.2,
      hoppingTEv: 1.0,
      invTempBetaInvEv: 20.0,
      qwzMassM: -1.0,
      pairingDeltaEv: 0.05,
      bzNkGrid: 32,
    });
    assert.equal(derived.matRowFloat32.byteLength, 128);
    assert.equal(Math.abs(derived.closure.qwzChernInt), 1);
    assert.ok(derived.wgslSource.includes('struct UnifiedMatRow'));

    /* 1b. Live TensorCore WebGPU GEMM */
    const C = await stack.gemm(
      new Float32Array([1, 2, 3, 4]),
      new Float32Array([5, 6, 7, 8]),
      2, 2, 2
    );
    assert.ok(Math.abs(C[0] - 19) < 1e-4 && Math.abs(C[3] - 50) < 1e-4);

    /* 1c. Live SbNN WASM conservation-gated 1D FNO surrogate (ACCEPT + fail-closed FALLBACK) */
    const nGrid = 32;
    const ds = makePeriodicAcousticDataset(nGrid, 12);
    const rhoCurr = new Float64Array(nGrid);
    const momCurr = new Float64Array(nGrid);
    const exactRho = new Float64Array(nGrid);
    const exactMom = new Float64Array(nGrid);
    for (let i = 0; i < nGrid; i++) {
      const x = (2.0 * Math.PI * i) / nGrid;
      const r = 1.0 + 0.06 * Math.cos(x) - 0.03 * Math.sin(2.0 * x);
      const m = 0.15 + 0.09 * Math.sin(x) + 0.04 * Math.cos(2.0 * x);
      rhoCurr[i] = r;
      momCurr[i] = m;
      const j = (i + 1) % nGrid;
      exactRho[j] = r;
      exactMom[j] = m;
    }

    const sbnnAccept = await stack.runSbnnConservationGatedSurrogate({
      n: nGrid,
      numModes: 8,
      numPairs: 12,
      ...ds,
      rhoCurr,
      momCurr,
      exactSampleRho: exactRho,
      exactSampleMom: exactMom,
      sampleStride: 4,
      epsEnergy: 1e-3,
      epsSample: 1e-3,
      soundSpeed: 1.0,
      rhoRef: 1.0,
    });
    assert.equal(sbnnAccept.accepted, true, `SbNN FNO should ACCEPT, got ${sbnnAccept.decisionString} flags=${sbnnAccept.rejectFlags}`);
    assert.equal(sbnnAccept.decisionString, 'ULG_SURROGATE_ACCEPT');
    assert.ok(sbnnAccept.report.relMassErr < 1e-13, `relMassErr=${sbnnAccept.report.relMassErr}`);
    assert.ok(sbnnAccept.report.relMomErr < 1e-13, `relMomErr=${sbnnAccept.report.relMomErr}`);
    assert.ok(sbnnAccept.report.relEnergyErr < 1e-6, `relEnergyErr=${sbnnAccept.report.relEnergyErr}`);
    assert.ok(sbnnAccept.report.sampleRelL2Err < 1e-6, `sampleRelL2Err=${sbnnAccept.report.sampleRelL2Err}`);

    /* Fail-closed verification: perturbed exact-sample check MUST trigger FALLBACK_EXACT */
    const perturbedExactRho = new Float64Array(exactRho);
    perturbedExactRho[0] += 0.5;
    const sbnnReject = await runSbnnConservationGatedSurrogate({
      n: nGrid,
      numModes: 8,
      numPairs: 12,
      ...ds,
      rhoCurr,
      momCurr,
      exactSampleRho: perturbedExactRho,
      exactSampleMom: exactMom,
      sampleStride: 4,
      epsEnergy: 1e-3,
      epsSample: 1e-3,
    });
    assert.equal(sbnnReject.accepted, false, 'Perturbed sample check must fail closed');
    assert.equal(sbnnReject.decisionString, 'ULG_SURROGATE_FALLBACK_EXACT');
    assert.ok((sbnnReject.rejectFlags & (1 << 5)) !== 0, 'ULG_REJECT_SAMPLE_DISCREPANCY bit set');

    /* 1d. Live SbNN WASM TorqueNet SO(3) equivariance + time-reversal check */
    const eqRes = await stack.checkTorqueNetEquivariance({ Lx: 4, Ly: 4, enforceTOdd: true });
    assert.ok(Number.isFinite(eqRes.equivarianceResidual) && eqRes.equivarianceResidual < 1e-10,
      `SO(3) residual=${eqRes.equivarianceResidual}`);
    assert.ok(Number.isFinite(eqRes.timeReversalResidual) && eqRes.timeReversalResidual < 1e-12,
      `T-reversal residual=${eqRes.timeReversalResidual}`);
    const eqStandalone = await checkTorqueNetEquivariance({ Lx: 3, Ly: 3, enforceTOdd: true });
    assert.ok(eqStandalone.equivarianceResidual < 1e-10);

    /* 1e. Live libirrep WASM SO(3)/O(3) representation theory checks */
    const cgVal = stack.clebschGordan(1, 1, 1, -1, 2, 0);
    assert.ok(Math.abs(cgVal - 1.0 / Math.sqrt(6.0)) < 1e-14, `CG(1,1,1,-1;2,0)=${cgVal}`);
    const cgStandalone = await clebschGordan(2, 1, 1, -1, 2, 0);
    assert.ok(Math.abs(cgStandalone - 1.0 / Math.sqrt(2.0)) < 1e-14, `CG(2,1,1,-1;2,0)=${cgStandalone}`);

    const w3jVal = stack.wigner3j(1, 1, 1, -1, 2, 0);
    assert.ok(Math.abs(w3jVal - 1.0 / Math.sqrt(30.0)) < 1e-14, `3j=${w3jVal}`);
    const w3jStandalone = await wigner3j(1, 0, 1, 0, 2, 0);
    assert.ok(Math.abs(w3jStandalone - Math.sqrt(2.0 / 15.0)) < 1e-14, `3j(1,0,1,0,2,0)=${w3jStandalone}`);

    const dSmall = stack.wignerDSmall(1, 1, 1, Math.PI / 2.0);
    assert.ok(Math.abs(dSmall - 0.5) < 1e-14, `d^1_{1,1}(pi/2)=${dSmall}`);
    const dStandalone = await wignerDSmall(2, 0, 0, Math.PI / 2.0);
    assert.ok(Math.abs(dStandalone - (-0.5)) < 1e-14, `d^2_{0,0}(pi/2)=${dStandalone}`);

    const y10 = stack.sphericalHarmonicReal(1, 0, 0.0, 0.0);
    assert.ok(Math.abs(y10 - Math.sqrt(3.0 / (4.0 * Math.PI))) < 1e-14, `Y_10(0,0)=${y10}`);
    const y20 = await sphericalHarmonicReal(2, 0, 0.0, 0.0);
    assert.ok(Math.abs(y20 - Math.sqrt(5.0 / (4.0 * Math.PI))) < 1e-14, `Y_20(0,0)=${y20}`);

    const s45 = Math.SQRT1_2;
    const qProd = stack.quatCompose([s45, 0, 0, s45], [0, s45, 0, s45]);
    for (let k = 0; k < 4; k++) {
      assert.ok(Math.abs(qProd[k] - 0.5) < 1e-14, `qProd[${k}]=${qProd[k]}`);
    }
    const qInv = await quatCompose([s45, 0, 0, s45], [-s45, 0, 0, s45]);
    assert.ok(Math.abs(qInv[3] - 1.0) < 1e-14 && Math.abs(qInv[0]) < 1e-14);

    assert.equal(stack.pointGroupOrder('C4v'), 8);
    assert.equal(stack.pointGroupOrder('D6'), 12);
    assert.equal(stack.pointGroupOrder('Td'), 24);
    assert.equal(stack.pointGroupOrder('Oh'), 48);
    assert.equal(await pointGroupOrder('O'), 24);
    const ohInfo = await pointGroupInfo('Oh');
    assert.equal(ohInfo.order, 48);
    assert.equal(ohInfo.numIrreps, 10);

    receipts.fivePillarBrowserStack = {
      capabilities: caps,
      sbnnFnoAccept: {
        decision: sbnnAccept.decisionString,
        relMassErr: sbnnAccept.report.relMassErr,
        relMomErr: sbnnAccept.report.relMomErr,
        relEnergyErr: sbnnAccept.report.relEnergyErr,
        sampleRelL2Err: sbnnAccept.report.sampleRelL2Err,
      },
      sbnnFnoFailClosed: {
        decision: sbnnReject.decisionString,
        rejectFlags: sbnnReject.rejectFlags,
      },
      sbnnTorqueNet: {
        so3EquivarianceResidual: eqRes.equivarianceResidual,
        timeReversalResidual: eqRes.timeReversalResidual,
      },
      libirrepWasm: {
        cg_11_1m1_20: cgVal,
        wigner3j_11_1m1_20: w3jVal,
        wignerDSmall_1_11_pi2: dSmall,
        sphHarmReal_10_00: y10,
        ohOrder: ohInfo.order,
        ohNumIrreps: ohInfo.numIrreps,
      },
    };
  } finally {
    stack.destroy();
  }

  /* =========================================================================
   * TEST 2: PeerCompute Multi-Node Spatial Slab Halo Exchange
   * ========================================================================= */
  {
    const nx = 16;
    const ny = 8;
    const nz = 8;
    const particles = makeTestParticles3D(nx, ny, nz, 320);

    const monoGrid = scatterParticlesToMonolithicGrid(particles, { nx, ny, nz });
    const monoTotals = sumGridConservedInvariants(monoGrid);

    const coord2 = new UlgPeerComputeHaloCoordinator({
      nx, ny, nz,
      numSlabs: 2,
      peerIds: ['node-west', 'node-east'],
      ghostWidth: 2,
    });
    const leases = coord2.acquireAllSlabs();
    assert.equal(leases.length, 2);
    const renewed = coord2.renewAllSlabs();
    assert.equal(renewed.length, 2);

    const halo2 = await coord2.scatterAndExchangeHalos(particles, { step: 1 });
    assert.equal(halo2.admittedSummaries.length, 2, '2 directional halo summaries admitted');

    let maxCellErr2 = 0.0;
    for (let i = 0; i < monoGrid.length; i++) {
      const scale = Math.max(1.0, Math.abs(monoGrid[i]));
      const err = Math.abs(halo2.stitchedGrid[i] - monoGrid[i]) / scale;
      if (err > maxCellErr2) maxCellErr2 = err;
    }
    const massRelErr = Math.abs(halo2.totalDistributed.mass - monoTotals.mass) / Math.max(1.0, Math.abs(monoTotals.mass));
    const pxRelErr = Math.abs(halo2.totalDistributed.px - monoTotals.px) / Math.max(1.0, Math.abs(monoTotals.px));
    const pyRelErr = Math.abs(halo2.totalDistributed.py - monoTotals.py) / Math.max(1.0, Math.abs(monoTotals.py));
    const pzRelErr = Math.abs(halo2.totalDistributed.pz - monoTotals.pz) / Math.max(1.0, Math.abs(monoTotals.pz));
    const enthRelErr = Math.abs(halo2.totalDistributed.enthalpy - monoTotals.enthalpy) / Math.max(1.0, Math.abs(monoTotals.enthalpy));

    assert.ok(maxCellErr2 < 1e-12, `2-slab pointwise rel err=${maxCellErr2}`);
    assert.ok(massRelErr < 1e-12, `massRelErr=${massRelErr}`);
    assert.ok(pxRelErr < 1e-12, `pxRelErr=${pxRelErr}`);
    assert.ok(pyRelErr < 1e-12, `pyRelErr=${pyRelErr}`);
    assert.ok(pzRelErr < 1e-12, `pzRelErr=${pzRelErr}`);
    assert.ok(enthRelErr < 1e-12, `enthRelErr=${enthRelErr}`);

    const fenceAudit = coord2.verifyEpochFencing();
    assert.equal(fenceAudit.activeAdmitOk, true);
    assert.equal(fenceAudit.staleEpochRejected, true);
    assert.equal(fenceAudit.wrongOwnerRejected, true);
    assert.equal(fenceAudit.postReleaseStaleRejected, true);
    assert.equal(fenceAudit.epochMonotonic, true);
    assert.equal(fenceAudit.cleanupOk, true);

    const released = coord2.releaseAllSlabs();
    assert.equal(released.length, 2);

    /* Also test 3-slab partition */
    const coord3 = new UlgPeerComputeHaloCoordinator({ nx, ny, nz, numSlabs: 3, ghostWidth: 2 });
    const halo3 = await coord3.scatterAndExchangeHalos(particles, { step: 2 });
    let maxCellErr3 = 0.0;
    for (let i = 0; i < monoGrid.length; i++) {
      const scale = Math.max(1.0, Math.abs(monoGrid[i]));
      const err = Math.abs(halo3.stitchedGrid[i] - monoGrid[i]) / scale;
      if (err > maxCellErr3) maxCellErr3 = err;
    }
    assert.ok(maxCellErr3 < 1e-12, `3-slab pointwise rel err=${maxCellErr3}`);
    coord3.releaseAllSlabs();

    receipts.peerComputeHalo = {
      grid: [nx, ny, nz],
      particles: particles.length,
      twoSlabMaxCellRelErr: maxCellErr2,
      threeSlabMaxCellRelErr: maxCellErr3,
      conservedRelErr: { massRelErr, pxRelErr, pyRelErr, pzRelErr, enthRelErr },
      haloDigests: halo2.admittedSummaries.map((s) => ({ tileId: s.tileId, sha256: s.sha256.slice(0, 16), bytes: s.byteLength })),
      epochFencing: fenceAudit,
    };
  }

  /* =========================================================================
   * TEST 3: MoThRA Portable Policy WASM Admission & CA Slab Migration
   * ========================================================================= */
  {
    const mothraWasm = await loadUlgMothraWasm();
    assert.ok(mothraWasm.byteLength > 0, 'Loaded real mothra_portable_policy.wasm');

    const peerStandard = {
      peerId: 'gpu-peer-alpha',
      vramBudgetBytes: 512 * 1024 * 1024,    /* 512 MiB */
      hostRamBudgetBytes: 2048 * 1024 * 1024,
      maxBufferBytes: 128 * 1024 * 1024,     /* 128 MiB WebGPU storage buffer limit */
    };

    /* 3a. Valid ULG MPM slab admits with mask === 0 */
    const validSlab = {
      tileId: 'ulg-slab-west-0',
      nx: 32, ny: 32, nz: 32,
      numParticles: 250_000,
      precision: 'f32',
    };
    const admitValid = admitUlgMpmSlab(mothraWasm, validSlab, peerStandard);
    assert.equal(admitValid.admitted, true);
    assert.equal(admitValid.wasm_block_mask, 0);
    assert.deepEqual(admitValid.block_reasons, []);

    /* 3b. Oversized VRAM slab fails closed with VRAM_EXCEEDED */
    const hugeVramSlab = {
      tileId: 'ulg-slab-vram-overflow',
      required_vram_bytes: 768 * 1024 * 1024,
      required_buffer_bytes: 64 * 1024 * 1024,
    };
    const admitVramFail = admitUlgMpmSlab(mothraWasm, hugeVramSlab, peerStandard);
    assert.equal(admitVramFail.admitted, false);
    assert.ok((admitVramFail.wasm_block_mask & MOTHRA_BLOCK_BITS.VRAM_EXCEEDED) !== 0);
    assert.ok(admitVramFail.block_reasons.includes('vram_budget_exceeded'));

    /* 3c. Oversized WebGPU storage buffer slab fails closed with WEBGPU_BUFFER_EXCEEDED */
    const hugeBufSlab = {
      tileId: 'ulg-slab-buffer-overflow',
      required_vram_bytes: 256 * 1024 * 1024,
      required_buffer_bytes: 200 * 1024 * 1024,
    };
    const admitBufFail = admitUlgMpmSlab(mothraWasm, hugeBufSlab, peerStandard);
    assert.equal(admitBufFail.admitted, false);
    assert.ok((admitBufFail.wasm_block_mask & MOTHRA_BLOCK_BITS.WEBGPU_BUFFER_EXCEEDED) !== 0);
    assert.ok(admitBufFail.block_reasons.includes('webgpu_max_buffer_exceeded'));

    /* 3d. Live MoThRA CA conductance + migration potential + migration decision under thermal/pressure imbalance */
    const hotMigration = planThermalPressureSlabMigration(mothraWasm, {
      slab: validSlab,
      srcNode: {
        peerId: 'node-west-hot',
        temperatureK: 920.0,
        thermalLimitK: 1000.0,
        stressPa: 8.5e8,
        yieldLimitPa: 1.0e9,
        computeLoad: 0.95,
        gravity: 1.0,
      },
      dstNode: {
        ...peerStandard,
        peerId: 'node-east-cool',
        temperatureK: 310.0,
        thermalLimitK: 1000.0,
        stressPa: 1.0e8,
        yieldLimitPa: 1.0e9,
        computeLoad: 0.15,
        gravity: 3.0,
        vramUsedBytes: 64 * 1024 * 1024,
        online: true,
        cooldownTicks: 0,
      },
      link: { tierWeight: 1.2, bwMbps: 4000.0, rttMs: 1.5 },
    });
    assert.equal(hotMigration.admittedOnDst, true);
    assert.ok(hotMigration.ca.conductance > 0.0, `conductance=${hotMigration.ca.conductance}`);
    assert.ok(hotMigration.ca.migrationPotential > 0.08, `potential=${hotMigration.ca.migrationPotential}`);
    assert.equal(hotMigration.ca.shouldMigrate, true);
    assert.equal(hotMigration.migrateApproved, true);

    /* Balanced / cooldown case must stay put (fail-closed hysteresis & cooldown gate) */
    const balancedHold = evaluateSlabMigrationCA(mothraWasm, {
      linkTierWeight: 1.0,
      bwMbps: 2500.0,
      rttMs: 2.0,
      srcPressure: 0.30,
      dstPressure: 0.32,
      coactAffinity: 0.0,
      srcGravity: 1.0,
      dstGravity: 1.0,
      slabBytes: admitValid.footprint.requiredVramBytes,
      dstHeadroomBytes: 256 * 1024 * 1024,
      hysteresis: 0.08,
      dstOnline: true,
      cooldownTicks: 0,
    });
    assert.equal(balancedHold.shouldMigrate, false);

    const cooldownHold = evaluateSlabMigrationCA(mothraWasm, {
      linkTierWeight: 1.2,
      bwMbps: 4000.0,
      rttMs: 1.5,
      srcPressure: 0.90,
      dstPressure: 0.20,
      slabBytes: admitValid.footprint.requiredVramBytes,
      dstHeadroomBytes: 256 * 1024 * 1024,
      cooldownTicks: 3,
    });
    assert.equal(cooldownHold.shouldMigrate, false, 'Active cooldown blocks migration');

    receipts.mothraAdmissionAndCA = {
      wasmBytes: mothraWasm.byteLength,
      validAdmitMask: admitValid.wasm_block_mask,
      vramFailMask: admitVramFail.wasm_block_mask,
      vramFailReasons: admitVramFail.block_reasons,
      bufFailMask: admitBufFail.wasm_block_mask,
      bufFailReasons: admitBufFail.block_reasons,
      hotMigration: {
        srcPressure: Number(hotMigration.srcPressure.toFixed(4)),
        dstPressure: Number(hotMigration.dstPressure.toFixed(4)),
        conductance: Number(hotMigration.ca.conductance.toFixed(4)),
        migrationPotential: Number(hotMigration.ca.migrationPotential.toFixed(4)),
        shouldMigrate: hotMigration.ca.shouldMigrate,
        migrateApproved: hotMigration.migrateApproved,
      },
      balancedHoldShouldMigrate: balancedHold.shouldMigrate,
      cooldownHoldShouldMigrate: cooldownHold.shouldMigrate,
    };

    /* =========================================================================
     * TEST 4: Adversarial Security & Robustness Audits (C3, H6, H7, M2, M5)
     * ========================================================================= */
    /* 4a. C3: MoThRA u64/u32 wraparound, oversubscribed VRAM, and footprint validation */
    const baseHotCA = {
      linkTierWeight: 1.2,
      bwMbps: 4000.0,
      rttMs: 1.5,
      srcPressure: 0.90,
      dstPressure: 0.20,
      slabBytes: admitValid.footprint.requiredVramBytes,
      dstHeadroomBytes: 256 * 1024 * 1024,
      hysteresis: 0.08,
      dstOnline: true,
      cooldownTicks: 0,
    };
    const negHeadroom = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, dstHeadroomBytes: -1 });
    assert.equal(negHeadroom.shouldMigrate, false, 'Negative dstHeadroomBytes must fail closed (no u64 wrap)');
    assert.equal(negHeadroom.reason, 'invalid-u64-arg');

    const overflowSlab = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, slabBytes: 2 ** 64 });
    assert.equal(overflowSlab.shouldMigrate, false, 'slabBytes >= 2^64 must fail closed');
    assert.equal(overflowSlab.reason, 'invalid-u64-arg');

    const nanSlab = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, slabBytes: Number.NaN });
    assert.equal(nanSlab.shouldMigrate, false, 'NaN slabBytes must fail closed');
    assert.equal(nanSlab.reason, 'invalid-u64-arg');

    const infHeadroom = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, dstHeadroomBytes: Number.POSITIVE_INFINITY });
    assert.equal(infHeadroom.shouldMigrate, false, 'Infinity dstHeadroomBytes must fail closed');
    assert.equal(infHeadroom.reason, 'invalid-u64-arg');

    const negBigIntHeadroom = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, dstHeadroomBytes: -1n });
    assert.equal(negBigIntHeadroom.shouldMigrate, false, 'Negative BigInt headroom must fail closed');
    assert.equal(negBigIntHeadroom.reason, 'invalid-u64-arg');

    const wrapCooldown = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, cooldownTicks: 2 ** 32 });
    assert.equal(wrapCooldown.shouldMigrate, false, 'cooldownTicks=2^32 must NOT wrap to 0 via >>> 0');
    assert.equal(wrapCooldown.reason, 'invalid-u32-arg');

    const negCooldown = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, cooldownTicks: -1 });
    assert.equal(negCooldown.shouldMigrate, false, 'cooldownTicks=-1 must fail closed');
    assert.equal(negCooldown.reason, 'invalid-u32-arg');

    const nanCooldown = evaluateSlabMigrationCA(mothraWasm, { ...baseHotCA, cooldownTicks: Number.NaN });
    assert.equal(nanCooldown.shouldMigrate, false, 'cooldownTicks=NaN must fail closed');
    assert.equal(nanCooldown.reason, 'invalid-u32-arg');

    const oversubscribed = planThermalPressureSlabMigration(mothraWasm, {
      slab: validSlab,
      srcNode: { peerId: 'hot', temperatureK: 920, computeLoad: 0.95, gravity: 1.0 },
      dstNode: {
        ...peerStandard,
        peerId: 'oversubscribed-dst',
        temperatureK: 310,
        computeLoad: 0.1,
        gravity: 3.0,
        vramUsedBytes: peerStandard.vramBudgetBytes + 64 * 1024 * 1024,
      },
    });
    assert.equal(oversubscribed.ca.shouldMigrate, false, 'Oversubscribed dstNode must clamp headroom to 0 and block');
    assert.equal(oversubscribed.migrateApproved, false);

    const nanUsedMigration = planThermalPressureSlabMigration(mothraWasm, {
      slab: validSlab,
      srcNode: { peerId: 'hot', temperatureK: 920, computeLoad: 0.95, gravity: 1.0 },
      dstNode: {
        ...peerStandard,
        peerId: 'nan-used-dst',
        temperatureK: 310,
        computeLoad: 0.1,
        gravity: 3.0,
        vramUsedBytes: Number.NaN,
      },
    });
    assert.equal(nanUsedMigration.ca.shouldMigrate, false, 'NaN vramUsedBytes must clamp headroom to 0 and block');
    assert.equal(nanUsedMigration.migrateApproved, false);

    assert.throws(
      () => estimateUlgMpmSlabFootprint({ nx: 8, ny: 8, nz: 8, numParticles: 100, ghostWidth: -1 }),
      RangeError
    );
    assert.throws(
      () => estimateUlgMpmSlabFootprint({ nx: 8, ny: 8, nz: 8, numParticles: 100, numMaterials: -1 }),
      RangeError
    );
    assert.throws(
      () => estimateUlgMpmSlabFootprint({ nx: 8, ny: 8, nz: 8, numParticles: 100, precision: 'fp16' }),
      RangeError
    );

    /* 4b. H6 & M5: browserStackBridge exact lengths, malloc OOM cleanup, dmftSpectralGapEv NaN, TensorCore cache */
    const nGridAdv = 16;
    const dsAdv = makePeriodicAcousticDataset(nGridAdv, 4);
    await assert.rejects(
      () => runSbnnConservationGatedSurrogate({
        n: nGridAdv,
        numModes: 4,
        numPairs: 4,
        ...dsAdv,
        rhoCurr: new Float64Array(nGridAdv - 1),
        momCurr: new Float64Array(nGridAdv),
      }),
      RangeError
    );
    await assert.rejects(
      () => runSbnnConservationGatedSurrogate({
        n: nGridAdv,
        numModes: 4,
        numPairs: 4,
        ...dsAdv,
        rhoInBatch: new Float64Array(nGridAdv * 3),
        rhoCurr: new Float64Array(nGridAdv),
        momCurr: new Float64Array(nGridAdv),
      }),
      RangeError
    );
    await assert.rejects(
      () => runSbnnConservationGatedSurrogate({
        n: nGridAdv,
        numModes: 4,
        numPairs: 4,
        ...dsAdv,
        rhoCurr: new Float64Array(nGridAdv),
        momCurr: new Float64Array(nGridAdv),
        exactSampleRho: new Float64Array(nGridAdv),
      }),
      RangeError
    );
    await assert.rejects(
      () => runSbnnConservationGatedSurrogate({
        n: nGridAdv,
        numModes: 0,
        numPairs: 4,
        ...dsAdv,
        rhoCurr: new Float64Array(nGridAdv),
        momCurr: new Float64Array(nGridAdv),
      }),
      RangeError
    );
    await assert.rejects(() => checkTorqueNetEquivariance({ Lx: 0, Ly: 4 }), RangeError);
    await assert.rejects(() => checkTorqueNetEquivariance({ Lx: 1025, Ly: 4 }), RangeError);
    await assert.rejects(() => checkTorqueNetEquivariance({ Lx: 4, Ly: -2 }), RangeError);

    /* Verify checkTorqueNetEquivariance checks every _malloc and frees all prior allocations on OOM */
    {
      let allocCount = 0;
      const freed = [];
      const mockSbnn = {
        _malloc(bytes) {
          allocCount++;
          if (allocCount === 3) return 0; /* fail on 3rd pointer malloc */
          return allocCount * 64 + (bytes > 0 ? 0 : 0);
        },
        _free(ptr) { freed.push(ptr); },
        HEAP32: new Int32Array(1024),
        HEAPU32: new Uint32Array(1024),
        HEAPF64: new Float64Array(1024),
      };
      await assert.rejects(
        () => checkTorqueNetEquivariance({ Lx: 2, Ly: 2 }, { sbnn: mockSbnn }),
        /malloc failed/
      );
      assert.deepEqual(freed.sort((a, b) => a - b), [64, 128], 'Prior mallocs freed on OOM');
    }

    assert.throws(
      () => resolveClosureMaterialFields({ dmftQuasiparticleZ: 0.7, dmftSpectralGapEv: Number.NaN }),
      RangeError
    );
    assert.throws(
      () => packUnifiedMatRowFloat32({ dmftQuasiparticleZ: 0.7, dmftSpectralGapEv: Number.POSITIVE_INFINITY }),
      RangeError
    );

    const tc1 = await loadTensorCoreWebGPU();
    const tc2 = await loadTensorCoreWebGPU();
    assert.equal(tc1, tc2, 'Default loadTensorCoreWebGPU promise/instance must be cached');
    tc1.destroy();

    /* 4c. H7 & M2: PeerCompute ghostWidth/numSlabs bounds, pt.x < 0 reject, near-wall conservation,
     * tampered halo SHA-256 reject, acquire rollback, releaseAllSlabs error collection */
    assert.throws(
      () => new UlgPeerComputeHaloCoordinator({ nx: 16, ny: 8, nz: 8, numSlabs: 2, ghostWidth: 1 }),
      RangeError
    );
    assert.throws(
      () => partitionDomainAlongX(8, 5, null, 2),
      RangeError
    );
    assert.throws(
      () => new UlgPeerComputeHaloCoordinator({ nx: 8, ny: 8, nz: 8, numSlabs: 5, ghostWidth: 2 }),
      RangeError
    );

    {
      const advCoord = new UlgPeerComputeHaloCoordinator({ nx: 16, ny: 8, nz: 8, numSlabs: 2, ghostWidth: 2 });
      const badNegX = [{ x: -0.25, y: 4.0, z: 4.0, mass: 1.0, vx: 0.1, vy: 0.0, vz: 0.0, enthalpy: 100.0 }];
      assert.throws(() => advCoord.distributeParticles(badNegX), RangeError);
      await assert.rejects(() => advCoord.scatterAndExchangeHalos(badNegX, { step: 1 }), RangeError);
      assert.throws(() => scatterParticlesToMonolithicGrid(badNegX, { nx: 16, ny: 8, nz: 8 }), RangeError);
      advCoord.releaseAllSlabs();

      /* Near-wall particles must conserve 100% of mass/momentum/enthalpy and match monolithic */
      const wallParticles = [
        { x: 0.05, y: 0.05, z: 0.05, mass: 2.5, vx: 1.2, vy: -0.4, vz: 0.7, enthalpy: 5000.0 },
        { x: 15.95, y: 7.95, z: 7.95, mass: 3.1, vx: -0.8, vy: 0.9, vz: -0.3, enthalpy: 7200.0 },
        { x: 7.99, y: 4.0, z: 4.0, mass: 1.7, vx: 0.5, vy: 0.2, vz: -0.1, enthalpy: 3400.0 },
      ];
      const expectedMass = wallParticles.reduce((a, p) => a + p.mass, 0);
      const expectedPx = wallParticles.reduce((a, p) => a + p.mass * p.vx, 0);
      const expectedEnth = wallParticles.reduce((a, p) => a + p.enthalpy, 0);
      const monoWall = scatterParticlesToMonolithicGrid(wallParticles, { nx: 16, ny: 8, nz: 8 });
      const monoWallInv = sumGridConservedInvariants(monoWall);
      assert.ok(Math.abs(monoWallInv.mass - expectedMass) < 1e-13, 'Monolithic near-wall mass conserved');
      assert.ok(Math.abs(monoWallInv.px - expectedPx) < 1e-13, 'Monolithic near-wall px conserved');
      assert.ok(Math.abs(monoWallInv.enthalpy - expectedEnth) < 1e-10, 'Monolithic near-wall enthalpy conserved');

      const wallCoord = new UlgPeerComputeHaloCoordinator({ nx: 16, ny: 8, nz: 8, numSlabs: 2, ghostWidth: 2 });
      const wallHalo = await wallCoord.scatterAndExchangeHalos(wallParticles, { step: 3 });
      assert.ok(Math.abs(wallHalo.totalDistributed.mass - expectedMass) < 1e-13, 'Distributed near-wall mass conserved');
      assert.ok(Math.abs(wallHalo.totalDistributed.px - expectedPx) < 1e-13, 'Distributed near-wall px conserved');
      assert.ok(Math.abs(wallHalo.totalDistributed.enthalpy - expectedEnth) < 1e-10, 'Distributed near-wall enthalpy conserved');
      wallCoord.releaseAllSlabs();

      /* Tampered halo payload SHA-256 MUST be rejected in receiveHalos */
      const tamperBroker = new SpatialTileLeaseBroker({ name: 'tamper-audit', defaultTtlMs: 15_000 });
      const tamperCoord = new UlgPeerComputeHaloCoordinator({
        nx: 16, ny: 8, nz: 8, numSlabs: 2, ghostWidth: 2, broker: tamperBroker,
      });
      await tamperCoord.scatterAndExchangeHalos(wallParticles, { step: 4 });
      const origGet = tamperBroker.getBoundarySummary.bind(tamperBroker);
      tamperBroker.getBoundarySummary = (tileId, opts) => {
        const s = origGet(tileId, opts);
        if (s && s.payload) {
          const copy = new Uint8Array(s.payload.slice(0));
          copy[copy.length - 1] ^= 0xff; /* flip last byte without updating sha256 */
          return { ...s, payload: copy.buffer };
        }
        return s;
      };
      const zeroGrids = tamperCoord.slabs.map(
        (slab) => new Float64Array((slab.width + 2 * 2) * 8 * 8 * 5)
      );
      await assert.rejects(
        () => tamperCoord.receiveHalos(zeroGrids, { step: 4 }),
        /SHA-256/
      );
      /* Also verify header step mismatch rejected even with valid SHA-256 */
      tamperBroker.getBoundarySummary = origGet;
      await assert.rejects(
        () => tamperCoord.receiveHalos(zeroGrids, { step: 999 }),
        /header metadata mismatch/
      );
      tamperCoord.releaseAllSlabs();

      /* acquireAllSlabs rollback on partial failure */
      const rbBroker = new SpatialTileLeaseBroker({ name: 'rollback-audit', defaultTtlMs: 15_000 });
      const blocker = rbBroker.acquireTile({ tileId: 'ulg:mpm:slab:1', peerId: 'external-holder', ttlMs: 15_000 });
      assert.equal(blocker.ok, true);
      const rbCoord = new UlgPeerComputeHaloCoordinator({
        nx: 16, ny: 8, nz: 8, numSlabs: 2, ghostWidth: 2, broker: rbBroker,
      });
      assert.throws(() => rbCoord.acquireAllSlabs(), /Failed to acquire slab ulg:mpm:slab:1/);
      assert.equal(rbCoord.leases.size, 0, 'Partial slab leases rolled back');
      assert.equal(rbCoord.haloTileLeases.size, 0, 'Partial halo leases rolled back');
      /* Prove slab 0 was actually released back on the broker */
      const checkFree = rbBroker.acquireTile({ tileId: 'ulg:mpm:slab:0', peerId: 'probe-peer', ttlMs: 5_000 });
      assert.equal(checkFree.ok, true, 'Rolled-back slab 0 must be free on broker');
      rbBroker.releaseTile(checkFree.lease, { reason: 'cleanup' });
      rbBroker.releaseTile(blocker.lease, { reason: 'cleanup' });

      /* releaseAllSlabs releases ALL remaining leases and clears maps even if one fails */
      const relBroker = new SpatialTileLeaseBroker({ name: 'release-audit', defaultTtlMs: 15_000 });
      const relCoord = new UlgPeerComputeHaloCoordinator({
        nx: 16, ny: 8, nz: 8, numSlabs: 2, ghostWidth: 2, broker: relBroker,
      });
      relCoord.acquireAllSlabs();
      let relCalls = 0;
      const origRel = relBroker.releaseTile.bind(relBroker);
      relBroker.releaseTile = (lease, opts) => {
        relCalls++;
        if (relCalls === 1) return { ok: false, reason: 'injected-release-failure' };
        return origRel(lease, opts);
      };
      assert.throws(() => relCoord.releaseAllSlabs(), /injected-release-failure/);
      assert.equal(relCalls, 4, 'All 4 leases (2 slabs + 2 halos) attempted release despite first error');
      assert.equal(relCoord.leases.size, 0, 'leases map cleared in finally');
      assert.equal(relCoord.haloTileLeases.size, 0, 'haloTileLeases map cleared in finally');
    }

    receipts.adversarialStep7Audits = {
      mothraC3NegativeHeadroomBlocked: !negHeadroom.shouldMigrate && negHeadroom.reason === 'invalid-u64-arg',
      mothraC3OverflowSlabBlocked: !overflowSlab.shouldMigrate && overflowSlab.reason === 'invalid-u64-arg',
      mothraC3CooldownWrapBlocked: !wrapCooldown.shouldMigrate && wrapCooldown.reason === 'invalid-u32-arg',
      mothraC3OversubscribedBlocked: !oversubscribed.migrateApproved,
      browserStackH6M5Audited: true,
      peerComputeH7M2Audited: true,
    };
  }

  console.log('PASS: All Step 7 ESM tests (5-pillar browserStackBridge + PeerCompute Halo + MoThRA WASM) succeeded!');
  console.log(JSON.stringify(receipts, null, 2));
}

await runTests();

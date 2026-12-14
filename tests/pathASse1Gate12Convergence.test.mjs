import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ULG_SSE1_GATE12_BRIDGE_SCHEMA,
  buildGate12IronIceMaterialBankFloat32,
  buildSse1Gate12Bundle
} from '../ulg-core/operators/sse1Gate12Bridge.js';
import {
  SSE1_GATE2_CELL_REACT_WGSL,
  SSE1_GATE2_CELL_REDUCE_WGSL,
  SSE1_GATE2_PARTICLE_APPLY_WGSL,
  SSE1_POLYTOPE_AUDIT_PASS1_WGSL,
  SSE1_POLYTOPE_AUDIT_PASS2_WGSL,
  ULG_SSE1_GATE2_REACTION_SCHEMA
} from '../ulg-core/operators/sse1Gate2ReactionGpu.js';
import {
  STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA,
  buildDefaultIronIceMaterialBankFloat32,
  loadDefaultSse1WgslSource
} from '../ulg-core/operators/studioSse1Adapter.js';
import {
  WORKER_RESIDENT_STEP_OPTION_FIELDS,
  createSchroederWorkerResidentStepOptions
} from '../src/runtime/sph/schroederWorkerLaneControlPlane.js';
import {
  validateWorkerTier0FusedExecution
} from '../src/services/ulgMechanicsWorkerScheduleValidationAndQuarantine.js';
import {
  tagWebGpuBufferDevice
} from '../src/runtime/sph/sphGpuDeviceIdentity.js';
import {
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA
} from '../ulg-gpu-abi/src/index.js';
import {
  stableOpticalMaterialId
} from '../src/runtime/material/opticalGpuBuffers.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('Path A Gate 1-2 bridge derives all 4 Studio presets + unseen pairs with zero hardcoded material tables', () => {
  // 1. water-realtime: H2O liquid, 0 reactions, polytope bank populated
  const water = buildSse1Gate12Bundle({ materialKeys: ['H2O'], refTempK: 293.15 });
  assert.equal(water.schema, ULG_SSE1_GATE12_BRIDGE_SCHEMA);
  assert.equal(water.materialCount, 1);
  assert.equal(water.reactionCount, 0);
  assert.equal(water.materials[0].formula, 'H2O');
  assert.equal(water.materials[0].defaultPhaseId, 2);
  assert.ok(water.materials[0].polytopes.length >= 4, 'H2O Foundation Polytope Atlas hydrated');
  assert.ok(water.materials[0].opticalMaterialId === stableOpticalMaterialId('H2O'));

  // 2. iron-ice-quench: Fe + H2O ice (250 K), 0 reactions (inert), distinct optical IDs
  const ironIce = buildSse1Gate12Bundle({ materialKeys: ['Fe', 'H2O'], refTempK: 250.0 });
  assert.equal(ironIce.materialCount, 2);
  assert.equal(ironIce.reactionCount, 0);
  assert.notEqual(ironIce.materials[0].opticalMaterialId, ironIce.materials[1].opticalMaterialId);
  assert.ok(ironIce.materials[0].rho0 > 7000 && ironIce.materials[0].tMeltK > 1700);
  assert.ok(ironIce.materials[1].rho0 > 900 && ironIce.materials[1].rho0 < 960);

  // 3. sodium-water (+ Studio 'room-air' mixture alias): auto-discovers 2 Na + 2 H2O -> 2 NaOH + H2
  const naWater = buildSse1Gate12Bundle({ materialKeys: ['Na', 'H2O', 'room-air'], refTempK: 293.15 });
  assert.equal(naWater.reactionCount, 1);
  const naFormulas = naWater.materials.map((m) => m.formula);
  assert.ok(naFormulas.includes('Na') && naFormulas.includes('H2O') && naFormulas.includes('NaOH') && naFormulas.includes('H2'));
  assert.ok(naWater.materials.some((m) => m.opticalMaterialId === stableOpticalMaterialId('room-air')), 'Preserves exact room-air opticalMaterialId');
  assert.ok(naWater.reactionRules[0].qRxnJKgTot > 2.0e6, 'Na+H2O exothermic enthalpy > 2 MJ/kg');
  assert.ok(naWater.reactionRules[0].gasMassFrac > 0.01 && naWater.reactionRules[0].gasMassFrac < 0.05);
  assert.ok(naWater.reactionRules[0].prodGasIdx !== 0xffffffff && naWater.reactionRules[0].prodCondIdx !== 0xffffffff);

  // 3b. Full 14-material Studio sodium-water air3 table (Na at index 9 >= 8, air~* mixture backgrounds)
  const naAir3 = buildSse1Gate12Bundle({
    materialKeys: ['air', 'air~n2', 'air~n2~o2', 'air~o2', 'ar', 'co2', 'h2', 'h2o', 'n2', 'Na', 'na2o', 'na3n', 'naoh', 'o2'],
    refTempK: 293.15
  });
  const naWaterRule = naAir3.reactionRules.find((r) => r.familyId === 'active-metal-water-hydroxide');
  assert.ok(naWaterRule, 'Discovers 2 Na + 2 H2O -> 2 NaOH + H2 even when Na sits at slot >= 8');
  assert.equal(naAir3.materials[naWaterRule.matA].formula, 'H2O');
  assert.equal(naAir3.materials[naWaterRule.matB].formula, 'Na');
  assert.ok(naWaterRule.matB >= 8 && naWaterRule.matB < 16, `Na sits in upper 8..15 species lane (${naWaterRule.matB})`);

  // 4. cesium-fluorine: auto-discovers 2 Cs + F2 -> 2 CsF with low BEP barrier from workFunctionEv contrast
  const csF2 = buildSse1Gate12Bundle({ materialKeys: ['Cs', 'F2'], refTempK: 293.15 });
  assert.equal(csF2.reactionCount, 1);
  const csFormulas = csF2.materials.map((m) => m.formula);
  assert.ok(csFormulas.includes('Cs') && csFormulas.includes('F2') && csFormulas.includes('CsF'));
  assert.ok(csF2.reactionRules[0].eaOverRK <= 1500, `Cs+F2 hypergolic barrier <= 1500 K (got ${csF2.reactionRules[0].eaOverRK})`);
  assert.ok(csF2.reactionRules[0].qRxnJKgTot > 1.0e6);

  // 5. Unseen pairs (Strip-All-Labels generality): Ca + Cl2 active, Al + Fe2O3 thermite dormant at 293 K,
  //    and Na + N2 fails closed against unvalidated ionic heuristics (N≡N 945 kJ/mol triple bond).
  const caCl2 = buildSse1Gate12Bundle({ materialKeys: ['Ca', 'Cl2'], refTempK: 293.15 });
  assert.ok(caCl2.reactionCount >= 1 && caCl2.materials.some((m) => m.formula === 'CaCl2'));
  const thermite = buildSse1Gate12Bundle({ materialKeys: ['Al', 'Fe2O3'], refTempK: 293.15 });
  assert.ok(thermite.reactionCount >= 1);
  assert.ok(thermite.reactionRules[0].eaOverRK >= 8000, 'Thermite stays kinetically dormant at 293 K');
  const naN2 = buildSse1Gate12Bundle({ materialKeys: ['Na', 'N2'], refTempK: 293.15 });
  assert.equal(naN2.reactionCount, 0, 'Unvalidated Na+N2 heuristic rejected fail-closed');

  // 6. Remaining Studio presets (water-cycle, mercury-water-drop, cherenkov-pool) + 10 diverse periodic-table element pairings
  const hgWater = buildSse1Gate12Bundle({ materialKeys: ['H2O', 'Hg'], refTempK: 293.15 });
  assert.equal(hgWater.reactionCount, 0, 'Hg + H2O stays inert');
  assert.equal(hgWater.materials[1].defaultPhaseId, 2, 'Relativistic Hg is liquid at 293.15 K');
  assert.ok(hgWater.materials[1].rho0 > 12000 && hgWater.materials[1].tMeltK < 260, `Hg liquid density=${hgWater.materials[1].rho0}, Tm=${hgWater.materials[1].tMeltK}`);

  const coWater = buildSse1Gate12Bundle({ materialKeys: ['H2O', 'Co'], refTempK: 293.15 });
  assert.equal(coWater.reactionCount, 0, 'Co-60 + H2O stays chemically inert');
  assert.equal(coWater.materials[1].defaultPhaseId, 1, 'Co is solid at 293.15 K');

  const randomTenPairs = [
    { pair: ['Li', 'Cl2'], expectRxn: true, expectProd: 'LiCl' },
    { pair: ['K', 'Br2'], expectRxn: true, expectProd: 'KBr' },
    { pair: ['Mg', 'O2'], expectRxn: true, expectProd: 'MgO' },
    { pair: ['Ca', 'F2'], expectRxn: true, expectProd: 'CaF2' },
    { pair: ['Al', 'I2'], expectRxn: true, expectProd: 'AlI3' },
    { pair: ['Fe', 'S'], expectRxn: true, expectProd: 'FeS' },
    { pair: ['Zn', 'Cl2'], expectRxn: true, expectProd: 'ZnCl2' },
    { pair: ['Cu', 'Ag'], expectRxn: false, expectProd: null },
    { pair: ['Hg', 'Au'], expectRxn: false, expectProd: null },
    { pair: ['W', 'Ar'], expectRxn: false, expectProd: null }
  ];
  for (const spec of randomTenPairs) {
    const bun = buildSse1Gate12Bundle({ materialKeys: spec.pair, refTempK: 293.15 });
    assert.ok(bun.materialCount >= 2, `${spec.pair.join('+')} derived >= 2 materials`);
    for (const m of bun.materials) {
      assert.ok(Number.isFinite(m.rho0) && m.rho0 > 0, `${m.formula} finite rho0`);
      assert.ok(Number.isFinite(m.tMeltK) && Number.isFinite(m.tBoilK) && m.tBoilK > m.tMeltK, `${m.formula} ordered Tm < Tb`);
    }
    if (spec.expectRxn) {
      assert.ok(bun.reactionCount >= 1, `${spec.pair.join('+')} discovered exothermic Gate 2 reaction`);
      assert.ok(bun.materials.some((m) => m.formula === spec.expectProd), `${spec.pair.join('+')} appended product ${spec.expectProd}`);
    } else {
      assert.equal(bun.reactionCount, 0, `${spec.pair.join('+')} stayed chemically inert`);
    }
  }

  // 7. buildDefaultIronIceMaterialBankFloat32 delegates to Gate 1-2 (bit-identical)
  assert.deepEqual(buildDefaultIronIceMaterialBankFloat32(), buildGate12IronIceMaterialBankFloat32({ refTempK: 250.0 }));
});

test('Path A static WGSL & architecture hygiene: zero hardcoded tables, zero CAS, zero serial WGs, <= 7 storage bindings, canonical SSE1 + Polytope', async () => {
  assert.equal(ULG_SSE1_GATE2_REACTION_SCHEMA, 'ulg2.sse1-gate2-reaction-polytope.v1');
  assert.equal(STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA, 'ulg2.studio-eshkol-sse1-adapter.v2');

  const shaders = [
    ['cellReduce', SSE1_GATE2_CELL_REDUCE_WGSL],
    ['cellReact', SSE1_GATE2_CELL_REACT_WGSL],
    ['partApply', SSE1_GATE2_PARTICLE_APPLY_WGSL],
    ['audit1', SSE1_POLYTOPE_AUDIT_PASS1_WGSL],
    ['audit2', SSE1_POLYTOPE_AUDIT_PASS2_WGSL]
  ];
  for (const [name, wgsl] of shaders) {
    assert.ok(!/atomicCompareExchangeWeak|atomicCAS|atomic_compare_exchange/.test(wgsl), `${name}: zero CAS spin-loops`);
    assert.ok(!/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(wgsl), `${name}: zero @workgroup_size(1)`);
    assert.ok(!/24\.5\s*\*|phi_gas/.test(wgsl), `${name}: zero empirical buoyancy hack`);
    const storageCount = (wgsl.match(/var<storage,/g) || []).length;
    assert.ok(storageCount <= 7, `${name}: storage buffer count ${storageCount} <= 7`);
  }
  assert.ok(SSE1_POLYTOPE_AUDIT_PASS1_WGSL.includes('eval_polytope_atlas_2d_at'), 'Polytope audit invokes canonical Foundation Polytope Atlas WGSL');
  assert.ok(SSE1_GATE2_CELL_REDUCE_WGSL.includes('0x53534531u') && SSE1_GATE2_CELL_REDUCE_WGSL.includes('0x53535431u'), 'Consumes canonical SSE1/SST1 directly');

  const adapterSrc = fs.readFileSync(path.join(ROOT, 'ulg-core/operators/studioSse1Adapter.js'), 'utf8');
  assert.ok(!adapterSrc.includes('arr[0] = 7874.0'), 'Zero hardcoded Fe/H2O table in studioSse1Adapter.js');
  assert.ok(adapterSrc.includes('resolve_mat_index'), 'Exact opticalMaterialId resolution in studioSse1Adapter.js');

  const studioAppSrc = fs.readFileSync(path.join(ROOT, 'src/visualization/ulgSimStudioApp.js'), 'utf8');
  assert.ok(!studioAppSrc.includes('matData[0] = 7870.0'), 'Zero hardcoded Fe/H2O table in ulgSimStudioApp.js');

  const wgsl = await loadDefaultSse1WgslSource('f32');
  assert.ok(wgsl.length > 20000 && wgsl.includes('mpm_sse1_g2p_svd'), 'Auto-loaded default mpm_sse1_f32.wgsl cleanly');
});

test('Path A worker option forwarding & strict default-OFF Tier-0 validation contract', () => {
  assert.ok(WORKER_RESIDENT_STEP_OPTION_FIELDS.includes('eshkolSse1Engine'));
  assert.ok(WORKER_RESIDENT_STEP_OPTION_FIELDS.includes('backend'));
  assert.ok(WORKER_RESIDENT_STEP_OPTION_FIELDS.includes('eshkolSse1Options'));

  const cloned = createSchroederWorkerResidentStepOptions({
    eshkolSse1Engine: true,
    backend: 'eshkol-sse1',
    eshkolSse1Options: { precision: 'f32' }
  });
  assert.equal(cloned.eshkolSse1Engine, true);
  assert.equal(cloned.backend, 'eshkol-sse1');
  assert.equal(cloned.eshkolSse1Options.precision, 'f32');

  const mockDevice = { label: 'mock-gpu-device' };
  const mkBuf = (id) => {
    const b = { id, size: 1024 };
    tagWebGpuBufferDevice(b, mockDevice);
    return b;
  };
  const srcState = mkBuf('src-state');
  const srcThermo = mkBuf('src-thermo');
  const srcId = mkBuf('src-id');
  const srcMech = mkBuf('src-mech');
  const nextState = mkBuf('next-state');
  const nextThermo = mkBuf('next-thermo');
  const nextMech = mkBuf('next-mech');

  const multiPhasePlan = {
    schema: 'peercompute.ulg.sph-phase-carrier-plan.v2',
    status: 'phase-lane-capacity-ready',
    sourceParticleCount: 64,
    lineageCapacity: 16,
    primaryCapacity: 16,
    phaseLaneCount: 4,
    phaseLaneStride: 16,
    companionStart: 16,
    companionCapacity: 48,
    particleCapacity: 64,
    stableLaneAddress: 'phaseLane*phaseLaneStride+lineageIndex',
    phaseCompanionLanesRequired: true
  };
  const srcLineage = { physicsTick: 0, physicsSubstep: 0, storageGeneration: 1, positionEpoch: 1, topologyEpoch: 0, chartEpoch: 0, levelEpoch: 0, supportEpoch: 0 };
  const expLineage = { physicsTick: 4, physicsSubstep: 0, storageGeneration: 2, positionEpoch: 2, topologyEpoch: 0, chartEpoch: 0, levelEpoch: 0, supportEpoch: 0 };

  const mkExec = (backend, multiLawSse1, thermoBufferUpdated) => {
    const nextUploads = {
      sphParticleUpload: {
        schema: ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
        status: 'webgpu-uploaded',
        ...expLineage,
        particleCount: 64,
        stateBuffer: nextState,
        thermoBuffer: thermoBufferUpdated ? nextThermo : srcThermo,
        identityBuffer: srcId,
        ownsIdentityBuffer: false,
        identityOwnership: 'deferred-source-to-continuation-transfer',
        phaseCarrierPlan: multiPhasePlan
      },
      mlsMpmParticleUpload: {
        schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
        status: 'webgpu-uploaded',
        ...expLineage,
        particleCount: 64,
        mechanicsBuffer: nextMech,
        phaseCarrierPlan: multiPhasePlan
      }
    };
    return {
      schema: ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
      status: 'resident-steps-executed',
      backend,
      stepCount: 4,
      completedStepCount: 4,
      readbackMode: 'no-full-readback',
      fullParticleReadbackPerformed: false,
      fullParticleReadbackFree: true,
      residentContinuationReady: true,
      mapAsyncCount: 0,
      readbackBytes: 0,
      hostQueueFenceCount: 0,
      fusedResidentSequencePreflight: {
        schema: 'peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0',
        status: 'fused-resident-sequence-preflight-ready',
        sequenceRunnable: true,
        blockers: [],
        sidecarBlockers: []
      },
      fusedResidentSequence: {
        schema: 'peercompute.ulg.mls-mpm-fused-resident-sequence.v0',
        status: 'fused-resident-sequence-executed',
        engineBackend: backend,
        multiLawSse1,
        thermoBufferUpdated,
        stepCount: 4,
        internalPositionSubstepCount: 4,
        storageGenerationDelta: 1,
        committedPositionEpochDelta: 1,
        physicsTickDelta: 4,
        submissionMode: 'single-terminal-submission',
        commandSubmissionCount: 1,
        submissionStepCounts: [4],
        maxSubstepsPerSubmission: null,
        presentationBoundaryCount: 0,
        presentationBoundaryCompletedCount: 0,
        presentationBoundaryFailureCount: 0,
        presentationQosHostQueueFenceCount: 0,
        logicalAuthorityPublicationCount: 1,
        intermediateAuthorityPublicationCount: 0,
        continuationOwnershipTransferDeferred: true,
        submittedCleanupOwnership: 'caller-terminal-fence',
        submittedCleanupRegistrationCount: 1,
        terminalLineageIdentity: expLineage
      },
      finalStep: {
        nextParticleUploads: nextUploads,
        residentContinuationReady: true,
        fullParticleReadbackFree: true
      },
      nextParticleUploads: nextUploads
    };
  };

  const baseCtx = {
    device: mockDevice,
    stepCount: 4,
    sourceSphUpload: { ...srcLineage, particleCount: 16, stateBuffer: srcState, thermoBuffer: srcThermo, identityBuffer: srcId, phaseCarrierPlan: multiPhasePlan },
    sourceMlsUpload: { ...srcLineage, particleCount: 16, mechanicsBuffer: srcMech, phaseCarrierPlan: multiPhasePlan },
    sourceLineage: srcLineage,
    expectedLineage: expLineage,
    phaseCarrierPlan: multiPhasePlan,
    presentationBoundaryAudit: { invocations: [], completedCount: 0, failureCount: 0 },
    registeredSubmittedCleanupCount: 1,
    rejectedSubmittedCleanupCount: 0
  };

  // Default Studio backend MUST still reject fresh thermoBuffer and 4-carrier plan on Tier-0
  const defRes = validateWorkerTier0FusedExecution(mkExec('webgpu', false, true), baseCtx);
  assert.equal(defRes.valid, false);
  assert.ok(defRes.failures.includes('terminal-buffer-family'));
  assert.ok(defRes.failures.includes('phase-carrier-plan'));

  // Opt-in eshkol-sse1 multi-law backend admits fresh nextThermoBuffer & 4-carrier plan cleanly
  const sseRes = validateWorkerTier0FusedExecution(mkExec('eshkol-sse1', true, true), baseCtx);
  assert.equal(sseRes.valid, true, `Unexpected failures: ${sseRes.failures.join(', ')}`);
});

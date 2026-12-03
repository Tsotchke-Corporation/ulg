import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  STELLARATOR_LAW_ADAPTER,
  ULG_STELLARATOR_FUSION_SCHEMA,
  computeStellaratorEquilibriumMetrics,
  evaluateStellaratorAxis,
  evaluateStellaratorB3d,
  evaluateStellaratorPsi3d,
  registerStellaratorFusionClosure,
  registerStellaratorFusionModule
} from '../src/runtime/plasma/stellaratorFusionGpu.js';
import {
  ACCELERATOR_LAW_ADAPTER,
  ACCELERATOR_SPECIES,
  ULG_PARTICLE_ACCELERATOR_SCHEMA,
  computeSynchrotronMetrics,
  registerParticleAcceleratorClosure,
  registerParticleAcceleratorModule,
  resolveAcceleratorSpeciesBank
} from '../src/runtime/plasma/particleAcceleratorGpu.js';
import {
  KEEPIN_U235_BETA_TOTAL,
  RBMK_LAW_ADAPTER,
  ULG_RBMK_FISSION_SCHEMA,
  evaluateRbmkReactivity,
  registerRbmkFissionClosure,
  registerRbmkFissionModule,
  resolveRbmkNuclearBank
} from '../src/runtime/nuclear/rbmkFissionDynamicsGpu.js';
import {
  FLIBE_BOIL_TEMP_K,
  FLIBE_MELT_TEMP_K,
  MSR_LAW_ADAPTER,
  U233_BETA_TOTAL,
  ULG_THORIUM_MSR_SCHEMA,
  evaluateThoriumMsrReactivity,
  registerThoriumMsrClosure,
  registerThoriumMsrModule,
  resolveThoriumMsrNuclearBank
} from '../src/runtime/nuclear/thoriumMsrGpu.js';
import {
  CERN_RING_CONSTANTS,
  computeFodoTuneQ,
  buildMatched6DBeamInit
} from '../src/runtime/unified/operators/relativisticAcceleratorOpticsGpu.js';
import { computeRbmkRodVerticalGeometry } from '../src/runtime/unified/assemblies/rbmk1000Assembly.js';
import {
  ULG_NUCLEAR_RENDERER_SCHEMA,
  NUCLEAR_BASE_PBR_MATERIAL_IDS
} from '../src/demos/ulgNuclearInfrastructureRenderer.js';
import { LAW_SPATIAL_AUTHORITIES } from '../src/runtime/sph/lawAdapterContract.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import {
  ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA,
  createSimulationModuleRegistry
} from '../src/runtime/simulationModuleRegistry.js';

test('Unified Stellarator: 3D helical geometry, Sudo density limit, & zero-Ip rotational transform', () => {
  assert.equal(STELLARATOR_LAW_ADAPTER.spatialAuthority, LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D);
  const w7x = computeStellaratorEquilibriumMetrics({
    majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5, iotaEdge: 0.96, toroidalFieldB0T: 3.0, electronDensity1e20: 1.0
  });
  assert.ok(w7x.sudoLimit1e20 > 0.5 && w7x.sudoLimit1e20 < 4.0);
  assert.ok(w7x.sudoFraction < 1.0, `W7-X operating density must stay below Sudo limit (${w7x.sudoFraction})`);
  const helias = computeStellaratorEquilibriumMetrics({
    majorRadiusM: 7.8, minorRadiusM: 1.35, fieldPeriods: 5, iotaEdge: 0.98, toroidalFieldB0T: 7.2,
    electronDensity1e20: 1.85, auxHeatingMW: 38.0, alphaPowerMW: 430.0
  });
  assert.ok(helias.sudoFraction < 0.75, `Burning HELIAS Sudo limit must include P_alpha (${helias.sudoFraction})`);
  const ax = evaluateStellaratorAxis(0, w7x);
  assert.ok(evaluateStellaratorPsi3d(ax.R, 0, ax.Z, w7x) < 1e-6);
  const b = evaluateStellaratorB3d(5.5, 0.2, 0.0, w7x);
  assert.ok(Math.hypot(b[0], b[1], b[2]) > 2.5);
});

test('Unified CERN Accelerator: exact 26,658.883 m ring, Sands LEP U_0 = 3.76 GeV/turn, & 6D matched distribution', () => {
  assert.equal(ACCELERATOR_LAW_ADAPTER.spatialAuthority, LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D);
  assert.equal(CERN_RING_CONSTANTS.circumferenceM, 26658.883);
  assert.equal(CERN_RING_CONSTANTS.pipeApertureM, 0.022);

  const lhc = computeSynchrotronMetrics({ species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.089 });
  assert.ok(lhc.gamma > 7000 && lhc.gamma < 7600, `LHC gamma=${lhc.gamma}`);
  assert.ok(lhc.syncLossMeVPerTurn < 0.02, `LHC proton sync loss << 1 MeV/turn: ${lhc.syncLossMeVPerTurn}`);

  const lep = computeSynchrotronMetrics({ species: ACCELERATOR_SPECIES.ELECTRON, dipoleFieldT: 0.1243 });
  assert.ok(lep.gamma > 200000, `LEP gamma=${lep.gamma}`);
  assert.ok(lep.syncLossMeVPerTurn > 3500 && lep.syncLossMeVPerTurn < 4000, `LEP U_0 ~ 3,762 MeV/turn: ${lep.syncLossMeVPerTurn}`);

  const lep2RealRho = computeSynchrotronMetrics({
    species: ACCELERATOR_SPECIES.ELECTRON,
    bendingRadiusM: 3096.175,
    dipoleFieldT: 0.1126
  });
  assert.ok(Math.abs(lep2RealRho.beamEnergyGeV - 104.5) < 0.2, `LEP2 real rho=3096.175m @ 0.1126T => 104.5 GeV: ${lep2RealRho.beamEnergyGeV}`);
  assert.ok(lep2RealRho.syncLossMeVPerTurn > 3350 && lep2RealRho.syncLossMeVPerTurn < 3460, `LEP2 U_0 ~ 3,410 MeV/turn: ${lep2RealRho.syncLossMeVPerTurn}`);

  const zeroB = computeSynchrotronMetrics({ species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 0.0 });
  assert.equal(zeroB.rigidityTm, 0, 'B=0 T must report exact 0 T*m rigidity');
  assert.equal(zeroB.syncPowerMW, 0, 'B=0 T must report 0 MW synchrotron power');
  assert.equal(zeroB.storedEnergyMJ, 0, 'B=0 T must report 0 MJ stored beam energy');
  assert.equal(zeroB.fodoStable, false, 'B=0 T must report unstable lattice');

  const spBank = resolveAcceleratorSpeciesBank();
  const beam = buildMatched6DBeamInit({ count: 512, species: spBank.LHC_PROTON });
  assert.equal(beam.length, 512 * 12);

  // Verify CERN_RING_CONSTANTS FODO exports produce exact non-zero horizontal dispersion & stable betatron tune
  const fodo = computeFodoTuneQ(
    CERN_RING_CONSTANTS.nFodoCells,
    CERN_RING_CONSTANTS.fodoCellLengthM,
    CERN_RING_CONSTANTS.quadLengthM,
    CERN_RING_CONSTANTS.quadKNomM2
  );
  assert.equal(fodo.isStableLattice, true);
  assert.ok(fodo.betatronTuneQ > 55 && fodo.betatronTuneQ < 75, `LHC FODO Q=${fodo.betatronTuneQ}`);
  assert.ok(fodo.dispersionXM > 1.2 && fodo.dispersionXM < 2.6, `LHC FODO D_x=${fodo.dispersionXM} m`);
});

test('Unified RBMK-1000 Coaxial Rod Geometry: 1:1 Neutronics Alignment & Zero B4C/Displacer Overlap across [0, 1]', () => {
  for (const ins of [0.0, 0.25, 0.64, 0.82, 0.85, 0.95, 1.0]) {
    const g = computeRbmkRodVerticalGeometry(ins, 0.0);
    assert.ok(Math.abs(g.b4cBottomY - (3.5 - 7.0 * ins)) < 1e-6);
    if (g.dispVisible) {
      assert.ok(g.dispTopY <= g.b4cBottomY - 0.015, `Displacer top (${g.dispTopY}) must stay strictly below B4C bottom (${g.b4cBottomY}) at ins=${ins}`);
      assert.ok(g.dispBotY >= -3.5001, `Displacer bottom (${g.dispBotY}) must stay >= -3.5 m core floor at ins=${ins}`);
    }
    assert.ok(g.uspBotY >= -7.1001 && g.uspTopY <= -3.4999, `0% USP rod must sit flush inside sub-reactor pit [-7.10, -3.50]`);
  }
  const gFull = computeRbmkRodVerticalGeometry(1.0, 1.0);
  assert.equal(gFull.dispVisible, false, 'At 100% insertion displacer must clip cleanly at -3.5 m floor with zero overlap');
  assert.ok(Math.abs(gFull.uspTopY - (-3.5 + 4.06)) < 1e-6, '100% USP must reach +58% core height');
});

test('Unified RBMK-1000 & Thorium MSR: positive void vs negative thermal coefficient & Keepin data', () => {
  assert.equal(RBMK_LAW_ADAPTER.spatialAuthority, LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D);
  assert.equal(MSR_LAW_ADAPTER.spatialAuthority, LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D);
  assert.ok(KEEPIN_U235_BETA_TOTAL > 0.006 && KEEPIN_U235_BETA_TOTAL < 0.007);
  assert.ok(U233_BETA_TOTAL > 0.0024 && U233_BETA_TOTAL < 0.003);

  const rbmkWet = evaluateRbmkReactivity({ voidFraction: 0.14, rodInsertionFrac: 0.32 });
  const rbmkBoil = evaluateRbmkReactivity({ voidFraction: 0.85, rodInsertionFrac: 0.32 });
  assert.ok(rbmkBoil.reactivityDollars > rbmkWet.reactivityDollars + 2.0, 'RBMK must have positive void coefficient');

  const msrHot = evaluateThoriumMsrReactivity({ saltTempK: 1050, coreSaltFraction: 1.0 });
  const msrNom = evaluateThoriumMsrReactivity({ saltTempK: 920, coreSaltFraction: 1.0 });
  const msrDrain = evaluateThoriumMsrReactivity({ saltTempK: 920, coreSaltFraction: 0.1 });
  assert.ok(msrHot.reactivityPcm < msrNom.reactivityPcm - 500, 'MSR must have strong negative thermal feedback');
  assert.ok(msrDrain.kEff < 0.90, 'MSR passive gravity drain must be deeply subcritical');
  assert.ok(FLIBE_MELT_TEMP_K > 725 && FLIBE_MELT_TEMP_K < 745, `Derived FLiBe T_m=${FLIBE_MELT_TEMP_K}`);
  assert.ok(FLIBE_BOIL_TEMP_K > 1680 && FLIBE_BOIL_TEMP_K < 1730, `Derived FLiBe T_b=${FLIBE_BOIL_TEMP_K}`);

  assert.equal(resolveRbmkNuclearBank().scientificValidation, false);
  assert.equal(resolveThoriumMsrNuclearBank().scientificValidation, false);
});

test('Unified Nuclear Infrastructure Renderer & Registry Wiring (Zero Legacy Silos)', async () => {
  assert.equal(ULG_NUCLEAR_RENDERER_SCHEMA, 'ulg.unified.nuclear-renderer.v2');
  assert.ok(NUCLEAR_BASE_PBR_MATERIAL_IDS.length >= 12);
  const renSrc = fs.readFileSync(new URL('../src/demos/ulgNuclearInfrastructureRenderer.js', import.meta.url), 'utf8');
  assert.ok(renSrc.includes('createUnifiedWorldRenderer'));
  assert.ok(!renSrc.includes('machineSolidRenderWgsl'));

  const reg = createSimulationModuleRegistry();
  assert.equal(registerStellaratorFusionModule(reg).schema, ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA);
  assert.equal(registerParticleAcceleratorModule(reg).schema, ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA);
  assert.equal(registerRbmkFissionModule(reg).schema, ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA);
  assert.equal(registerThoriumMsrModule(reg).schema, ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA);

  const store = new Map();
  const cReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const uri = `mem://${a.closureId}`; store.set(uri, a); return { uri }; },
      async get(u) { return store.get(u) ?? null; }
    }
  });
  assert.equal((await registerStellaratorFusionClosure(cReg)).scientificValidation, false);
  assert.equal((await registerParticleAcceleratorClosure(cReg)).scientificValidation, false);
  assert.equal((await registerRbmkFissionClosure(cReg)).scientificValidation, false);
  assert.equal((await registerThoriumMsrClosure(cReg)).scientificValidation, false);
});

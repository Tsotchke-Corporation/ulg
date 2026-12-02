import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildStellaratorPicParticlesBuffer,
  computeStellaratorEquilibriumMetrics,
  evaluateStellaratorB3d,
  evaluateStellaratorPsi3d,
  registerStellaratorFusionClosure,
  registerStellaratorFusionModule
} from '../src/runtime/plasma/stellaratorFusionGpu.js';
import {
  ACCELERATOR_SPECIES,
  buildAcceleratorPicParticlesBuffer,
  computeSynchrotronMetrics,
  registerParticleAcceleratorClosure,
  registerParticleAcceleratorModule,
  resolveAcceleratorSpeciesBank
} from '../src/runtime/plasma/particleAcceleratorGpu.js';
import {
  KEEPIN_U235_BETA_TOTAL,
  buildRbmkDynamicsSceneSpecs,
  evaluateRbmkReactivity,
  registerRbmkFissionClosure,
  registerRbmkFissionModule,
  resolveRbmkMaterials,
  resolveRbmkNuclearBank
} from '../src/runtime/nuclear/rbmkFissionDynamicsGpu.js';
import {
  FLIBE_BOIL_TEMP_K,
  FLIBE_MELT_TEMP_K,
  FLIBE_PRESSURE_MPA,
  buildThoriumMsrParticlesBuffer,
  evaluateThoriumMsrReactivity,
  registerThoriumMsrClosure,
  registerThoriumMsrModule,
  resolveThoriumMsrMaterials,
  resolveThoriumMsrNuclearBank
} from '../src/runtime/nuclear/thoriumMsrGpu.js';
import {
  buildAcceleratorGuideLinesMesh,
  buildAcceleratorRingMesh,
  buildRbmkControlRodsMesh,
  buildRbmkElenaLidMesh,
  buildRbmkFacilityCutawayMesh,
  buildRbmkSteamFlowLinesMesh,
  buildStellaratorCutawayMesh,
  buildStellaratorFieldLinesMesh,
  buildThoriumMsrCutawayMesh
} from '../src/demos/ulgNuclearInfrastructureRenderer.js';
import {
  buildFacilityMachineElements,
  evaluateMachineBiotSavartHost,
  registerMachineMaterialsClosure,
  registerMachineMaterialsModule,
  resolveMachineMaterialBank
} from '../src/runtime/nuclear/infrastructureMachineMaterialsGpu.js';
import {
  NUCLEAR_FIDELITY_PRESETS,
  resolveNuclearFidelityConfig
} from '../src/runtime/ulgPeerComputeCapabilities.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

test('Stellarator: exact div(B) = 0 3D helical field, zero plasma current (I_p = 0), QI vs LHD ripple & twisted coil mesh', () => {
  const w7x = computeStellaratorEquilibriumMetrics({
    majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5, iotaEdge: 0.96,
    toroidalFieldB0T: 3.0, effectiveRippleEps: 0.008
  });
  const lhd = computeStellaratorEquilibriumMetrics({
    majorRadiusM: 5.8, minorRadiusM: 0.92, fieldPeriods: 10, iotaEdge: 1.45,
    toroidalFieldB0T: 3.6, effectiveRippleEps: 0.045
  });
  assert.equal(w7x.Ip, 0.0, 'Stellarator must have strictly zero toroidal plasma current');
  assert.ok(w7x.qiOptimizationFactor > lhd.qiOptimizationFactor * 1.2, 'Quasi-isodynamic W7-X must outperform higher-ripple LHD');

  // Verify exact div(B) = 0 numerically in 3D Cartesian coordinates at multiple non-planar points!
  const h = 1e-3;
  for (const [x, y, z] of [[5.6, 0.18, 0.45], [-3.2, -0.22, 4.6], [1.9, 0.31, -5.2]]) {
    const bxp = evaluateStellaratorB3d(x + h, y, z, w7x);
    const bxm = evaluateStellaratorB3d(x - h, y, z, w7x);
    const byp = evaluateStellaratorB3d(x, y + h, z, w7x);
    const bym = evaluateStellaratorB3d(x, y - h, z, w7x);
    const bzp = evaluateStellaratorB3d(x, y, z + h, w7x);
    const bzm = evaluateStellaratorB3d(x, y, z - h, w7x);
    const b0 = evaluateStellaratorB3d(x, y, z, w7x);
    const divB = (bxp.Bx - bxm.Bx + byp.By - bym.By + bzp.Bz - bzm.Bz) / (2 * h);
    const bMag = Math.hypot(b0.Bx, b0.By, b0.Bz);
    assert.ok(Math.abs(divB) / bMag < 5e-3, `3D Stellarator field must satisfy div(B) ~ 0, got |divB|/|B|=${Math.abs(divB) / bMag}`);
  }

  // Cross-section rotates between phi=0 (bean) and phi=pi/N_p (triangle)
  const psi0 = evaluateStellaratorPsi3d(w7x.R0 + w7x.a * 0.6, 0.0, 0.0, w7x);
  const psiHalf = evaluateStellaratorPsi3d(w7x.R0 + w7x.a * 0.6, Math.PI / w7x.fieldPeriods, 0.0, w7x);
  assert.notEqual(Math.round(psi0 * 100), Math.round(psiHalf * 100), '3D stellarator flux surface must twist across half field period');

  const mesh = buildStellaratorCutawayMesh(w7x, 250);
  assert.ok(mesh.vertices.length > 10000 && mesh.indexCount > 6000);
  const lines = buildStellaratorFieldLinesMesh(w7x);
  assert.ok(lines.vertexCount > 400);
  const pic = buildStellaratorPicParticlesBuffer({ particleCount: 512, eq: w7x });
  assert.equal(pic.length, 512 * 12);
});

test('Circular Particle Accelerator: exact LHC 7 TeV rigidity, LEP Larmor gamma^4 radiation & Gate 1 Pb-208 heavy ions', () => {
  const bank = resolveAcceleratorSpeciesBank();
  assert.equal(bank.pb208.chargeZ, 82);
  assert.equal(bank.pb208.nucleonsA, 208);
  assert.ok(bank.pb208.restMassGeV > 192.0 && bank.pb208.restMassGeV < 196.0, `Gate 1 Pb-208 mass ~193.7 GeV, got ${bank.pb208.restMassGeV}`);

  const lhc = computeSynchrotronMetrics({
    species: ACCELERATOR_SPECIES.PROTON,
    circumferenceM: 26658.883, bendingRadiusM: 2803.95, dipoleFieldT: 8.33, quadGradientTM: 220.0
  });
  // LHC 8.33 T * 2803.95 m -> B*rho = 23,357 T*m -> E_beam = 7.002 TeV, sqrt(s) = 14.0 TeV!
  assert.ok(lhc.beamEnergyTeV > 6.8 && lhc.beamEnergyTeV < 7.2, `LHC 8.33T proton energy ~7.0 TeV, got ${lhc.beamEnergyTeV}`);
  assert.ok(lhc.gamma > 7200 && lhc.beta > 0.999999);
  assert.equal(lhc.fodoStable, true);
  assert.ok(lhc.luminosityCm2S > 1e33, `LHC luminosity should exceed 1e33 cm^-2 s^-1, got ${lhc.luminosityCm2S}`);
  assert.ok(lhc.syncLossMeVPerTurn < 0.02, `Protons at 7 TeV radiate only ~6.7 keV/turn, got ${lhc.syncLossMeVPerTurn} MeV`);

  const lep = computeSynchrotronMetrics({
    species: ACCELERATOR_SPECIES.ELECTRON,
    circumferenceM: 26658.883, bendingRadiusM: 3096.0, dipoleFieldT: 0.112, quadGradientTM: 3.4, rfVoltageMV: 3500.0
  });
  // LEP ~104 GeV electrons (gamma > 200,000) radiate >2,500 MeV/turn via exact Larmor gamma^4!
  assert.equal(lep.fodoStable, true, 'LEP 3.4 T/m FODO quadrupoles must lock 104 GeV electron beam');
  assert.ok(lep.beamEnergyGeV > 95 && lep.beamEnergyGeV < 115, `LEP beam ~104 GeV, got ${lep.beamEnergyGeV}`);
  assert.ok(lep.syncLossMeVPerTurn > 2500, `LEP e- Larmor gamma^4 loss must exceed 2,500 MeV/turn, got ${lep.syncLossMeVPerTurn}`);
  assert.ok(lep.syncLossMeVPerTurn > lhc.syncLossMeVPerTurn * 1e5, 'Electron synchrotron loss must dwarf proton loss');

  const noQuad = computeSynchrotronMetrics({ species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 0.0 });
  assert.equal(noQuad.fodoStable, false, 'G = 0 quadrupoles must lose FODO strong focusing');

  const mesh = buildAcceleratorRingMesh({ ringR: lhc.visualRingRadiusM, pipeR: lhc.visualPipeRadiusM, cutawayDeg: 270 });
  assert.ok(mesh.vertices.length > 8000 && mesh.indexCount > 5000);
  const guides = buildAcceleratorGuideLinesMesh({ ringR: lhc.visualRingRadiusM, quadGradientTM: 220 });
  assert.ok(guides.vertexCount > 400);
  const pic = buildAcceleratorPicParticlesBuffer({ particleCount: 512, metrics: lhc });
  assert.equal(pic.length, 512 * 12);
});

test('Chernobyl RBMK Fission + Dynamics Steam Chambers: Gate 1 U-235 Q, positive void coeff, AZ-5 graphite-tip spike & WCSPH specs', () => {
  const bank = resolveRbmkNuclearBank();
  assert.ok(bank.qRecoverableMeV >= 185 && bank.qRecoverableMeV <= 212, `Gate 1 U-235 fission Q ~200 MeV, got ${bank.qRecoverableMeV}`);
  assert.ok(Math.abs(KEEPIN_U235_BETA_TOTAL - 0.0065) < 0.0002);

  const mats = resolveRbmkMaterials();
  assert.ok(mats.uranium.rhoSolid > 500 && Number.isFinite(mats.uranium.rhoSolid), 'Gate 1-2 Uranium record must resolve cleanly');
  assert.ok(mats.graphite.meltTempK > 3000, 'Gate 1-2 Carbon/Graphite must be refractory');
  assert.ok(mats.steel.rhoSolid > 7000, 'Gate 1-2 Iron/Steel Elena shield must be dense (>7,000 kg/m^3)');
  assert.ok(mats.water.boilTempK > 360 && mats.water.boilTempK < 390, 'Gate 1-2 H2O boiling point ~373 K');

  // Verify POSITIVE void coefficient (alpha_V > 0): higher steam void -> higher reactivity!
  const lowVoid = evaluateRbmkReactivity({ rodInsertionFrac: 0.45, voidFraction: 0.10, fuelTempK: 900, xenonNorm: 0.5 });
  const highVoid = evaluateRbmkReactivity({ rodInsertionFrac: 0.45, voidFraction: 0.75, fuelTempK: 900, xenonNorm: 0.5 });
  assert.ok(highVoid.reactivityDollars > lowVoid.reactivityDollars + 2.5, 'RBMK positive void coefficient must add >+$2.5 across 65% voiding');

  // Verify AZ-5 Graphite displacer tip positive spike when rods were withdrawn (low ORM)!
  const preAz5 = evaluateRbmkReactivity({ rodInsertionFrac: 0.08, voidFraction: 0.25, fuelTempK: 850, xenonNorm: 1.25, az5ElapsedS: -1 });
  const duringAz5 = evaluateRbmkReactivity({ rodInsertionFrac: 0.14, voidFraction: 0.35, fuelTempK: 850, xenonNorm: 1.25, az5ElapsedS: 1.8, initialRodInsertionAtAz5: 0.08, graphiteTippedRods: true });
  const duringAz5Safe = evaluateRbmkReactivity({ rodInsertionFrac: 0.14, voidFraction: 0.35, fuelTempK: 850, xenonNorm: 1.25, az5ElapsedS: 1.8, initialRodInsertionAtAz5: 0.08, graphiteTippedRods: false });
  assert.ok(duringAz5.rhoGraphiteTip > 0.006, 'AZ-5 graphite tips must inject positive scram reactivity spike');
  assert.ok(duringAz5.reactivityDollars > preAz5.reactivityDollars + 1.0, 'AZ-5 graphite tip must drive reactivity upward into prompt criticality');
  assert.equal(duringAz5Safe.rhoGraphiteTip, 0.0, 'Post-1986 retrofitted Boron-only rods must eliminate the AZ-5 graphite-tip positive spike');

  // Verify 3D cutaway Chernobyl RBMK-1000 facility, 21 moving control rods, Elena biological shield & steam flow guides!
  const rbmkMesh = buildRbmkFacilityCutawayMesh(235);
  assert.ok(rbmkMesh.vertices.length > 20000 && rbmkMesh.indexCount > 12000, 'Cutaway Chernobyl RBMK facility mesh must contain rich architectural geometry');
  const rodsMesh = buildRbmkControlRodsMesh();
  assert.ok(rodsMesh.vertices.length > 6000 && rodsMesh.indexCount > 3000, 'RBMK must build 21 multi-section moving control rods');
  const elenaMesh = buildRbmkElenaLidMesh(235);
  assert.ok(elenaMesh.vertices.length > 2000 && elenaMesh.indexCount > 1000, 'RBMK must build Elena checkerboard biological shield mesh');
  const steamGuides = buildRbmkSteamFlowLinesMesh();
  assert.ok(steamGuides.vertexCount >= 18, 'RBMK must expose steam/coolant flow circuit guides');

  // Verify canonical Material Dynamics WCSPH + rigid core & Elena lid specs + 3D Spatial Core Grid + Zero Math.sin Elena!
  const specs = buildRbmkDynamicsSceneSpecs({ compactMobile: true });
  assert.ok(specs.rigidBodySpecs.length >= 35, 'RBMK must contain Graphite, UO2 fuel, B4C rods & Stainless Steel Elena lid rigid bodies');
  assert.ok(specs.freeFluidParticles.length >= 160, 'RBMK must contain live WCSPH H2O coolant particles');
  assert.ok(specs.rigidBodySpecs.some((b) => b.materialKey === 'UO2'), 'RBMK fuel must use real ULG-derived UO2 (zero W proxy!)');
  assert.ok(!specs.rigidBodySpecs.some((b) => b.materialKey === 'W'), 'RBMK fuel must NOT fall back to Tungsten W proxy');
  assert.ok(specs.rigidBodySpecs.some((b) => b.materialKey === 'C'));
  assert.ok(specs.rigidBodySpecs.some((b) => b.materialKey === 'B4C'), 'RBMK control rods must use real ULG-derived B4C');
  assert.ok(specs.rigidBodySpecs.some((b) => b.materialKey === 'Fe70Cr19Ni11'), 'RBMK structural caps must use real ULG-derived Fe70Cr19Ni11 steel');
});

test('Chernobyl RBMK 3D Spatial Core Grid, 4 Rod Banks & Zero Fake-Animation Source Audit', async () => {
  const fs = await import('node:fs');
  const {
    RBMK_GRID_CELLS,
    RBMK_ROD_BANK_POSITIONS,
    buildRbmk3dCoreBuffers,
    buildRbmkPlantFlowBuffer
  } = await import('../src/runtime/nuclear/rbmkSpatialCoreGpu.js');

  assert.equal(RBMK_GRID_CELLS, 1728);
  assert.equal(
    RBMK_ROD_BANK_POSITIONS.rr.length + RBMK_ROD_BANK_POSITIONS.usp.length + RBMK_ROD_BANK_POSITIONS.ar.length + RBMK_ROD_BANK_POSITIONS.az5.length,
    21,
    'All 21 rods must map to 4 independent banks (8 RR + 4 USP + 4 AR + 5 AZ5)'
  );
  const core = buildRbmk3dCoreBuffers({ initialPowerMW: 3200 });
  assert.ok(core.activeFuelCols >= 60, `Must initialize realistic circular core fuel channels, got ${core.activeFuelCols}`);
  assert.equal(core.state.length, RBMK_GRID_CELLS * 8);

  const flow = buildRbmkPlantFlowBuffer({ particleCount: 8192 });
  assert.equal(flow.length, 8192 * 12);

  // Star Spec Anti-Fake-Animation Audit: ZERO Math.sin Elena blowoff script, ZERO magic wrecking-ball sphereRadius=1.95!
  const rbmkSrc = fs.readFileSync(new URL('../src/runtime/nuclear/rbmkFissionDynamicsGpu.js', import.meta.url), 'utf8');
  assert.ok(!rbmkSrc.includes('launchArch'), 'Elena blowoff must use real Newton-Euler rigid-body integration, never scripted launchArch');
  assert.ok(!rbmkSrc.includes('sphereRadius = 1.95'), 'Must not use an invisible magic wrecking-ball sphere hack');

  // Star Spec Anti-Shortcut Audit across MSR & 3D Biot-Savart PIC engines!
  const msrSrc = fs.readFileSync(new URL('../src/runtime/nuclear/thoriumMsrGpu.js', import.meta.url), 'utf8');
  assert.ok(msrSrc.includes('createHybridRigidSphSessionWebGpu'), 'Thorium MSR must run molten FLiBe & solid 732 K Freeze Plug through ULG Core WCSPH');
  assert.ok(!msrSrc.includes('phase += dt * 0.24'), 'Thorium MSR must not use scripted HX spline animation');

  for (const rel of [
    '../src/runtime/plasma/tokamakFusionGpu.js',
    '../src/runtime/plasma/stellaratorFusionGpu.js',
    '../src/runtime/plasma/particleAcceleratorGpu.js'
  ]) {
    const picSrc = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.ok(picSrc.includes('SAMPLE_BIOT_SAVART_GRID_WGSL'), `${rel} must consume live 3D GPU Biot-Savart field grid`);
    assert.ok(picSrc.includes('sample_biot_savart_toroidal'), `${rel} must trilinearly sample toroidal 3D Biot-Savart grid`);
    assert.ok(picSrc.includes('attachBiotSavartGrid'), `${rel} must expose attachBiotSavartGrid(machineSession)`);
    if (rel.includes('particleAcceleratorGpu.js')) {
      assert.ok(picSrc.includes('gamma_real') && picSrc.includes('dphi_bunch'), `${rel} must use exact relativistic Frenet-Serret / Courant-Snyder dynamics at true gamma_real`);
    } else {
      assert.ok(picSrc.includes('(vel / gamma_p)'), `${rel} must use exact relativistic 4-velocity Boris push (vel / gamma_p)`);
    }
    assert.ok(picSrc.includes('createMachineSolidAssemblySessionWebGpu'), `${rel} must dogfood ULG 3D volumetric multi-material continuum solids`);
    assert.ok(!picSrc.includes('createConvexSolidFeaSessionWebGpu'), `${rel} must NOT keep a duplicate legacy convexSolidFeaSession cylinder`);
  }

  // Zero-shortcut first-principles audits across all 5 nuclear engines & renderer
  const rbmkSpatialSrc = fs.readFileSync(new URL('../src/runtime/nuclear/rbmkSpatialCoreGpu.js', import.meta.url), 'utf8');
  assert.ok(!rbmkSpatialSrc.includes('-0.085'), 'RBMK spatial core must never use unphysical negative absorption cross-section');
  assert.ok(!rbmkSpatialSrc.includes('p_chan >= 12.6 || t_fuel >= 2150'), 'RBMK tube rupture must use pure hoop vs softened yield, not hardcoded thresholds');
  assert.ok(rbmkSrc.includes('createMachineSolidAssemblySessionWebGpu'), 'RBMK must dogfood ULG 3D volumetric multi-material continuum solids');
  assert.ok(!rbmkSrc.includes('createConvexSolidFeaSessionWebGpu'), 'RBMK must NOT keep a duplicate legacy pressureTubeFea cylinder');
  assert.ok(!rbmkSrc.includes('Math.min(34.0'), 'RBMK must NOT clamp real channel pressure at 34 MPa');
  assert.ok(!rbmkSrc.includes('tTubeInnerK > 1350'), 'RBMK must NOT use a binary 1350 K trigger hack');
  assert.ok(rbmkSrc.includes('waterBathChemical: true'), 'RBMK must enable Gate 2 Zr + 2 H2O -> ZrO2 + 2 H2 oxidation chemistry');
  assert.ok(msrSrc.includes('createMachineSolidAssemblySessionWebGpu'), 'Thorium MSR must dogfood ULG 3D volumetric multi-material continuum solids');
  assert.ok(!msrSrc.includes('createConvexSolidFeaSessionWebGpu'), 'Thorium MSR must NOT keep a duplicate legacy vesselFea cylinder');
  assert.ok(!msrSrc.includes('blackoutOn ? 950'), 'Thorium MSR must NOT use a fake 950 MW/m^3 blackout heater');
  assert.ok(!msrSrc.includes('sin(mp.time_s * 3.5'), 'Thorium MSR must not use scripted sin(time) Xe bubble wobble');
  const tokSrc = fs.readFileSync(new URL('../src/runtime/plasma/tokamakFusionGpu.js', import.meta.url), 'utf8');
  assert.ok(!tokSrc.includes('divMeltDrive'), 'Tokamak must NOT use a binary divMeltDrive trigger hack');
  assert.ok(!tokSrc.includes('eq.Ip / 15.0'), 'Tokamak must NOT scale self-consistent EM-PIC bScale by host eq.Ip / 15.0');
  const accSrc = fs.readFileSync(new URL('../src/runtime/plasma/particleAcceleratorGpu.js', import.meta.url), 'utf8');
  assert.ok(!accSrc.includes('G_focus'), 'Accelerator must use pure div(B)=0, curl(B)=0 FODO quadrupoles without Maxwell-violating G_focus');
  assert.ok(!accSrc.includes('(ap.v_ref - v_now) * 0.65'), 'Accelerator must use oscillating RF phase stability, not an artificial speed thermostat');
  assert.ok(!accSrc.includes('exp(-(c_phi * c_phi) * 28.0)'), 'Accelerator must sample live GPU TM_010 Nb RF cavity buffer, not analytic exp(-cos^2*28)');
  const renSrc = fs.readFileSync(new URL('../src/demos/ulgNuclearInfrastructureRenderer.js', import.meta.url), 'utf8');
  assert.ok(!renSrc.includes('cam_pos_time.w * 18.0'), 'Renderer must not animate RBMK cap hop with sin(time)');
  assert.ok(!renSrc.includes('cam_pos_time.w * 7.5'), 'Renderer must not animate RF cavities with sin(time)');
  assert.ok(!renSrc.includes('temp_k + 850.0'), 'Renderer must not add fake +850 K Planck temperature offset to coil quench');
  assert.ok(!renSrc.includes('temp_k + 340.0'), 'Renderer must not add fake +340 K Planck temperature offset to MSR salt');
});

test('Thorium Molten Salt Reactor (LFTR/MSR): Gate 1 Th-232->U-233 Q, atmospheric FLiBe, negative alpha_T & freeze-plug subcriticality', () => {
  const bank = resolveThoriumMsrNuclearBank();
  assert.ok(bank.qU233FissionMeV >= 188 && bank.qU233FissionMeV <= 208, `Gate 1 U-233 fission Q ~198 MeV, got ${bank.qU233FissionMeV}`);
  assert.ok(bank.etaThermal > 2.0, 'U-233 thermal eta must exceed 2.0 to enable Thorium breeding');
  assert.ok(FLIBE_MELT_TEMP_K > 700 && FLIBE_MELT_TEMP_K < 765, `ULG-derived FLiBe eutectic T_m ~735 K, got ${FLIBE_MELT_TEMP_K}`);
  assert.ok(FLIBE_BOIL_TEMP_K > 1600 && FLIBE_BOIL_TEMP_K < 1800, `ULG-derived FLiBe T_b ~1708 K, got ${FLIBE_BOIL_TEMP_K}`);
  assert.ok(FLIBE_PRESSURE_MPA < 0.12, 'MSR operates at atmospheric 1 atm pressure');

  const mats = resolveThoriumMsrMaterials();
  assert.ok(mats.thorium.rhoSolid > 15000, `Gate 1 DFT Thorium density must be actinide-dense (>15,000 kg/m^3), got ${mats.thorium.rhoSolid}`);
  assert.ok(mats.uranium.rhoSolid > 15000, `Gate 1 DFT Uranium density must be actinide-dense (>15,000 kg/m^3), got ${mats.uranium.rhoSolid}`);
  assert.ok(mats.hastelloyNi.rhoSolid > 8500, `ULG Hastelloy-N density must reflect Ni-Mo-Cr-Fe alloy (>8,500 kg/m^3), got ${mats.hastelloyNi.rhoSolid}`);
  assert.ok(mats.flibe.rhoSolid > 1800 && mats.flibe.rhoSolid < 2300, `ULG FLiBe density ~1,960 kg/m^3, got ${mats.flibe.rhoSolid}`);

  // Verify NEGATIVE thermal expansion reactivity coefficient (alpha_T < 0)!
  const cool = evaluateThoriumMsrReactivity({ saltTempK: 850, refTempK: 923, coreSaltFraction: 1.0 });
  const hot = evaluateThoriumMsrReactivity({ saltTempK: 1050, refTempK: 923, coreSaltFraction: 1.0 });
  assert.ok(hot.reactivityPcm < cool.reactivityPcm - 1000, 'MSR alpha_T = -6.8 pcm/K must insert strong negative reactivity on heating');

  // Verify Passive Freeze-Plug Drain forces deep subcriticality!
  const drained = evaluateThoriumMsrReactivity({ saltTempK: 923, refTempK: 923, coreSaltFraction: 0.25 });
  assert.equal(drained.inherentlySubcritical, true);
  assert.ok(drained.kEff < 0.90, `Draining fuel salt into dump tank must drop k_eff < 0.90, got ${drained.kEff}`);

  const mesh = buildThoriumMsrCutawayMesh(240);
  assert.ok(mesh.vertices.length > 4000 && mesh.indexCount > 2500);
  const parts = buildThoriumMsrParticlesBuffer({ particleCount: 512 });
  assert.equal(parts.length, 512 * 12);
});

test('Nuclear Infrastructure: PeerCompute fidelity scaling & ULG real Machine-Material Biot-Savart superconducting coils', async () => {
  const mobFid = resolveNuclearFidelityConfig({ compactMobileGpuMode: true, isMobile: true, webgpu: { maxStorageBufferBindingSizeMB: 128 } }, 'auto');
  const wsFid = resolveNuclearFidelityConfig({ compactMobileGpuMode: false, isMobile: false, nuclearAutoTier: 'workstation', webgpu: { maxStorageBufferBindingSizeMB: 1024 } }, 'auto');
  const ultraFid = resolveNuclearFidelityConfig({ webgpu: { maxStorageBufferBindingSizeMB: 1024 } }, 'ultra');
  assert.ok(mobFid.picParticles < wsFid.picParticles && wsFid.picParticles < ultraFid.picParticles, 'PeerCompute capabilities must scale PIC particles cleanly from mobile to ultra');
  assert.ok(mobFid.machineElements < wsFid.machineElements && wsFid.machineElements < ultraFid.machineElements, 'PeerCompute capabilities must scale GPU machine elements cleanly');
  assert.equal(NUCLEAR_FIDELITY_PRESETS.ultra.machineElements, 24576);

  const bank = resolveMachineMaterialBank();
  assert.equal(bank.length, 8, 'Machine material bank must derive all 8 Gate 1-2 structural/superconducting materials');
  assert.ok(bank.every((m) => Number.isFinite(m.rhoSolid) && m.rhoSolid >= 500 && m.meltTempK >= 900));

  // Verify real superconducting electric currents generate exact RAW Biot-Savart magnetic fields (scale == 1.0!) on all 3 magnetic machines!
  for (const [fac, geom, expectedB] of [
    ['tokamak', { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3 }, 5.3],
    ['stellarator', { R0: 5.5, a: 0.85, kappa: 1.95, delta: 0.48, fieldPeriods: 5, B0: 3.0 }, 3.0],
    ['accelerator', { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 8.33, quadGradientTM: 220.0 }, 8.33]
  ]) {
    const built = buildFacilityMachineElements({ facility: fac, elementCount: 2048, geom });
    assert.equal(built.isMagneticMachine, true);
    assert.equal(built.currentScaleTurns, 1.0, `${fac} must use strict currentScaleTurns === 1.0 (zero rescale hack!)`);
    const bsLive = evaluateMachineBiotSavartHost(built.data, built.probePos, 1.0);
    assert.ok(Math.abs(bsLive.Bmag - expectedB) / expectedB < 0.08, `${fac} raw Biot-Savart field (scale=1.0) must match ${expectedB} T within 8% discrete-coil ripple, got ${bsLive.Bmag}`);
    // Zeroing real electric current in all elements must drop Biot-Savart B to strictly 0!
    const zeroed = new Float32Array(built.data);
    for (let i = 0; i < built.elementCount; i += 1) zeroed[i * 16 + 9] = 0.0;
    const bsZero = evaluateMachineBiotSavartHost(zeroed, built.probePos, 1.0);
    assert.equal(bsZero.Bmag, 0.0, `${fac} with I = 0 A must generate 0.0 T Biot-Savart field`);
  }

  for (const fac of ['rbmk', 'msr']) {
    const built = buildFacilityMachineElements({ facility: fac, elementCount: 2048 });
    assert.equal(built.elementCount, 2048);
    assert.equal(built.isMagneticMachine, false);
  }
});

test('Nuclear Infrastructure: all 4 new facility modules, machine solver & closures register cleanly on ULG registries', async () => {
  const modReg = createSimulationModuleRegistry();
  assert.ok(registerStellaratorFusionModule(modReg));
  assert.ok(registerParticleAcceleratorModule(modReg));
  assert.ok(registerRbmkFissionModule(modReg));
  assert.ok(registerThoriumMsrModule(modReg));
  assert.ok(registerMachineMaterialsModule(modReg));
  assert.equal(modReg.hasModule('stellarator-fusion-pic-3d@1'), true);
  assert.equal(modReg.hasModule('circular-synchrotron-pic@1'), true);
  assert.equal(modReg.hasModule('rbmk-fission-sph-steam@1'), true);
  assert.equal(modReg.hasModule('thorium-msr-flibe-gpu@1'), true);
  assert.equal(modReg.hasModule('nuclear-machine-materials-em-thermal@1'), true);

  const store = new Map();
  const clReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const u = `test://${a.closureId}`; store.set(u, a); return u; },
      async get(u) { return store.get(u) ?? null; },
      async has(u) { return store.has(u); }
    }
  });
  assert.ok(await registerStellaratorFusionClosure(clReg));
  assert.ok(await registerParticleAcceleratorClosure(clReg));
  assert.ok(await registerRbmkFissionClosure(clReg));
  assert.ok(await registerThoriumMsrClosure(clReg));
  assert.ok(await registerMachineMaterialsClosure(clReg));
});

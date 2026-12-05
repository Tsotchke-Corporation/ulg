// CERN LHC / LEP / Pb-208 26.66 km Relativistic Particle Collider — Unified First-Principles WebGPU Engine
// (`src/runtime/plasma/particleAcceleratorGpu.js`).
//
// Backed 100% by ULG's Unified First-Principles Substrate (`src/runtime/unified/`):
//   - ONE `SpatialWorld` (`UNIFIED_ACTIVE_GRID_3D`)
//   - Operator 5 (`relativisticAcceleratorOpticsGpu`): EXACT real 26,658.883 m CERN ring, 248 thick-lens
//     symplectic det(M) === 1.000 FODO cells with live quad gradient & live V_RF, real 22 mm aperture,
//     exact Sands/Larmor synchrotron radiation, 1/gamma^2 space charge, & per-step collimator energy!
//   - Operator 4 (`createCoupledScEddyCircuit`): Coupled NbTi SC dipole circuit at 1.9 K superfluid He-II!
//   - Operator 2 (`unifiedStructuralFsiGpu`): 316LN cryostat collar + W primary collimator jaw!

import {
  CERN_RING_CONSTANTS,
  ACCELERATOR_SPECIES as UNIFIED_SPECIES,
  computeFodoTuneQ
} from '../unified/operators/relativisticAcceleratorOpticsGpu.js';
import {
  resolveUnifiedSpecies,
  createAcceleratorUnifiedAssembly
} from '../unified/assemblies/acceleratorAssembly.js';
import { ULG_MPM_CONTINUUM_OPERATOR_ID } from '../unified/operators/unifiedMlsMpmContinuumGpu.js';
import { buildUnifiedMaterialClosureBank } from '../unified/materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import { UNIFIED_BEAM_PARTICLE_BYTES, UNIFIED_BEAM_PARTICLE_FLOATS } from '../unified/unifiedAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_PARTICLE_ACCELERATOR_SCHEMA = 'ulg.unified.cern-collider.v2';
export const ACCELERATOR_PARTICLE_STRIDE_FLOATS = UNIFIED_BEAM_PARTICLE_FLOATS;
export const ACCELERATOR_PARTICLE_STRIDE_BYTES = UNIFIED_BEAM_PARTICLE_BYTES;

export const ACCELERATOR_SPECIES = Object.freeze({
  PROTON: 'proton',
  ELECTRON: 'electron',
  PB208: 'pb208',
  LEAD208: 'pb208'
});

export const ACCELERATOR_LAW_ADAPTER = Object.freeze({
  id: 'accelerator-unified-6d-symplectic-law',
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  operators: Object.freeze([
    'unified-relativistic-accelerator-optics',
    'unified-structural-shell-fsi',
    ULG_MPM_CONTINUUM_OPERATOR_ID
  ]),
  scientificValidation: false
});

export function resolveAcceleratorSpeciesBank() {
  return UNIFIED_SPECIES;
}

export function resolveAcceleratorHardwareMaterials() {
  return buildUnifiedMaterialClosureBank();
}

export function computeSynchrotronMetrics({
  species = ACCELERATOR_SPECIES.PROTON,
  circumferenceM = CERN_RING_CONSTANTS.circumferenceM,
  bendingRadiusM = CERN_RING_CONSTANTS.bendingRadiusM,
  dipoleFieldT = 8.089,
  quadGradientTM,
  dipoleQuenchFrac = 0.0
} = {}) {
  const sp = resolveUnifiedSpecies(species);
  const bEff = Math.max(0.0, dipoleFieldT * (1.0 - dipoleQuenchFrac));
  const rigidityTm = bEff * bendingRadiusM;
  const pGeV = 0.299792458 * sp.chargeZ * rigidityTm;
  const beamEnergyGeV = Math.hypot(sp.restMassGeV, pGeV);
  const gamma = beamEnergyGeV / sp.restMassGeV;
  const beta = pGeV / Math.max(1e-12, beamEnergyGeV);
  // Exact relativistic Larmor energy loss per turn: U_0 = C_gamma * beta^3 * E^4 / rho = C_gamma * p^3 * E / rho (0 at rest!)
  const u0GeV = pGeV > 1e-6 ? (sp.cGammaMPerGeV3 * Math.pow(pGeV, 3) * beamEnergyGeV) / bendingRadiusM : 0.0;
  const fRevHz = (beta * CERN_RING_CONSTANTS.cLightMs) / circumferenceM;
  const storedEnergyMJ = pGeV > 1e-6 ? sp.nBunchParticles * sp.nBunches * beamEnergyGeV * 1.602176634e-10 * 1e-6 : 0.0;
  const syncPowerMW = sp.nBunchParticles * sp.nBunches * u0GeV * 1.602176634e-10 * fRevHz * 1e-6;
  const nCells = CERN_RING_CONSTANTS.nFodoCells;
  const lCell = circumferenceM / nCells;
  const lQuad = sp.quadLengthM || CERN_RING_CONSTANTS.quadLengthM;
  const bRhoNom = Math.max(1e-3, dipoleFieldT * bendingRadiusM);
  const defaultG = (Math.SQRT2 / (0.5 * lCell * lQuad)) * bRhoNom;
  const gUse = Number.isFinite(quadGradientTM) ? Math.max(0, quadGradientTM) : defaultG;
  const kEff = dipoleFieldT > 1e-6 ? (gUse / bRhoNom) * (1.0 - dipoleQuenchFrac) : 0.0;
  const fodo = computeFodoTuneQ(nCells, lCell, lQuad, kEff);
  return {
    speciesLabel: sp.label,
    beamEnergyGeV,
    beamEnergyTeV: beamEnergyGeV * 1e-3,
    comEnergyTeV: beamEnergyGeV * 2e-3,
    gamma,
    beta,
    rigidityTm,
    effectiveDipoleT: bEff,
    syncLossMeVPerTurn: u0GeV * 1e3,
    syncPowerMW,
    fRevHz,
    storedEnergyMJ,
    quadGradientTM: gUse,
    betatronTuneQ: fodo.betatronTuneQ,
    fodoStable: fodo.isStableLattice && dipoleFieldT > 1e-6 && gUse > 0.5 && dipoleQuenchFrac < 0.25
  };
}

export function createParticleAcceleratorSessionWebGpu(device, options = {}) {
  const assembly = createAcceleratorUnifiedAssembly(device, options);
  const speciesKey = String(options.species || ACCELERATOR_SPECIES.PROTON);
  let collidingMode = options.collidingMode !== false;

  const mapTelemetry = (t) => {
    const st = assembly.getStateParams();
    const sp = resolveUnifiedSpecies(t.speciesId);
    const rhoM = st.bendingRadiusM || CERN_RING_CONSTANTS.bendingRadiusM;
    const bLive = Math.max(0.0, Number(t.dipoleFieldT) || 0.0);
    // t.dipoleFieldT ALREADY reflects live SC circuit + dipoleQuenchFrac decay; pass dipoleQuenchFrac: 0
    // into computeSynchrotronMetrics to avoid double-compounding (1 - q)^2!
    const syn = computeSynchrotronMetrics({
      species: t.speciesId,
      bendingRadiusM: rhoM,
      dipoleFieldT: bLive,
      quadGradientTM: st.quadGradientTM,
      dipoleQuenchFrac: 0.0
    });
    const hasGpu = Boolean(t.hasGpuTelemetry);
    const qFrac = st.dipoleQuenchFrac || 0;
    const surv = hasGpu ? Math.max(0.0, Math.min(1.0, Number(t.survivalFrac) || 0.0)) : 0.0;
    const liveBeamEnergyGeV = Number(t.beamEnergyGeV) || syn.beamEnergyGeV;
    const liveGamma = Number(t.gamma) || (liveBeamEnergyGeV / sp.restMassGeV);
    const liveBeta = Math.sqrt(Math.max(0.0, 1.0 - 1.0 / Math.max(1.0, liveGamma * liveGamma)));
    const liveFRevHz = (liveBeta * CERN_RING_CONSTANTS.cLightMs) / CERN_RING_CONSTANTS.circumferenceM;
    const liveSyncLossMeV = (hasGpu && bLive > 1e-6) ? Math.max(0.0, Number(t.synchLossMeVPerTurn) || 0.0) : 0.0;
    // Exact 1:1 physical consistency with live GPU survival & live GPU synchrotron loss per turn (0 MW & 0 MJ at 0% survival!)
    const liveStoredEnergyMJ = hasGpu
      ? sp.nBunchParticles * sp.nBunches * surv * liveBeamEnergyGeV * 1.602176634e-10 * 1e-6
      : 0.0;
    const liveSyncPowerMW = hasGpu
      ? sp.nBunchParticles * sp.nBunches * surv * (liveSyncLossMeV * 1e-3) * 1.602176634e-10 * liveFRevHz * 1e-6
      : 0.0;
    return {
      ...syn,
      ...t,
      effectiveDipoleT: bLive,
      rigidityTm: bLive * rhoM,
      beamEnergyGeV: liveBeamEnergyGeV,
      beamEnergyTeV: liveBeamEnergyGeV * 1e-3,
      comEnergyTeV: liveBeamEnergyGeV * 2e-3,
      gamma: liveGamma,
      beta: liveBeta,
      fRevHz: liveFRevHz,
      storedEnergyMJ: liveStoredEnergyMJ,
      // Strictly live GPU-reduced synchrotron radiation & beam survival (ZERO silent fallback to analytical syn!)
      syncLossMeVPerTurn: liveSyncLossMeV,
      syncPowerMW: liveSyncPowerMW,
      beamSurvivalFrac: surv,
      meanTurns: hasGpu ? Number(t.meanTurns) || 0.0 : 0.0,
      betatronTuneQ: t.betatronTuneQ ?? syn.betatronTuneQ,
      effectiveLuminosityCm2S: (collidingMode && hasGpu) ? (t.luminosityCm2S || 0) : 0,
      rmsEmittanceNorm: hasGpu ? Math.min(2.0, t.emittanceXNmRad / 5.0) : 0,
      collimatorMeltTempK: 3695.0,
      dipoleQuenchFrac: qFrac,
      fodoStable: Boolean(t.isStableLattice) && bLive > 1e-6 && qFrac < 0.25 && (!hasGpu || surv > 0.35),
      visualRingRadiusM: 6.0,
      visualPipeRadiusM: 0.42
    };
  };

  let lastMapped = mapTelemetry(assembly.getTelemetry());

  return Object.freeze({
    schema: ULG_PARTICLE_ACCELERATOR_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    getWorld: assembly.getWorld,
    getLawGraph: assembly.getLawGraph,
    getRigidInstances: assembly.getRigidInstances,
    readParticleSample: assembly.readParticleSample,
    getMetrics: () => ({ ...lastMapped }),
    async step(opts = {}) {
      const t = await assembly.step({ dtMacroS: opts.dtMacroS ?? 0.04, readTelemetry: opts.readTelemetry });
      lastMapped = mapTelemetry(t);
      return lastMapped;
    },
    triggerMagnetQuench() {
      assembly.triggerMagnetQuench();
      lastMapped = mapTelemetry(assembly.getTelemetry());
      return lastMapped;
    },
    triggerCoilQuench() {
      assembly.triggerCoilQuench();
      lastMapped = mapTelemetry(assembly.getTelemetry());
      return lastMapped;
    },
    restoreCryo() {
      assembly.restoreCryo();
      lastMapped = mapTelemetry(assembly.getTelemetry());
      return lastMapped;
    },
    setRuntimeParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      if (patch.collidingMode !== undefined) collidingMode = Boolean(patch.collidingMode);
      assembly.setParams(patch);
      lastMapped = mapTelemetry(assembly.getTelemetry());
    },
    setParams(patch = {}) { this.setRuntimeParams(patch); },
    getStateParams: () => ({
      ...assembly.getStateParams(),
      species: speciesKey,
      collidingMode,
      allowRespawn: false
    }),
    getTelemetry: () => ({ ...lastMapped }),
    attachBiotSavartGrid() {},
    isBiotSavartGridAttached: () => false,
    dispose: assembly.dispose
  });
}

export function registerParticleAcceleratorModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('cern-collider-unified-6d@2')) return registry.getModule?.('cern-collider-unified-6d@2') ?? null;
  return registry.registerModule({
    method: { model: 'cern-collider-unified-6d', version: 2 },
    kernel: { sourceModule: 'src/runtime/unified/operators/relativisticAcceleratorOpticsGpu.js', entryPoint: 'track_6d_symplectic', workgroupSize: 64 },
    scaleRangeM: [1e-3, 26659.0],
    stepCapsule: async (capsule = {}, { device } = {}) => {
      if (device && typeof device.createBuffer === 'function') {
        const s = createParticleAcceleratorSessionWebGpu(device, capsule.params || {});
        return { schema: ULG_PARTICLE_ACCELERATOR_SCHEMA, session: s };
      }
      return { schema: ULG_PARTICLE_ACCELERATOR_SCHEMA, metrics: computeSynchrotronMetrics(capsule.params || {}), gpuReady: false };
    }
  });
}

export async function registerParticleAcceleratorClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const base = createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: 'cern-collider-sands-symplectic-closure',
    material: 'NbTi,W,316LN',
    producer: { service: 'ulg-runtime', toolchain: 'unified-248cell-thick-fodo+sands-larmor', commit: null },
    validityDomain: { temperatureK: [1.5, 4000.0], beamEnergyGeV: [1.0, 14000.0], dipoleFieldT: [0.05, 16.0] },
    units: { circumference: 'm', energyLoss: 'MeV/turn' },
    properties: { schema: ULG_PARTICLE_ACCELERATOR_SCHEMA, circumferenceM: CERN_RING_CONSTANTS.circumferenceM, scientificValidation: false },
    derivatives: false,
    provenance: { source: 'cern-lhc-design-report-2004+sands-1970' }
  });
  const inputHash = hashPayload({ closureId: base.closureId, circumferenceM: CERN_RING_CONSTANTS.circumferenceM });
  const methodHash = hashPayload({ schema: ULG_PARTICLE_ACCELERATOR_SCHEMA });
  const ref = await closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    scientificValidation: false,
    execution: { mode: 'webgpu-unified-6d-accelerator', backend: 'webgpu' },
    validity: { beamEnergyGeV: [1.0, 14000.0] },
    provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
  });
  return { ref, scientificValidation: false, schema: ULG_PARTICLE_ACCELERATOR_SCHEMA };
}

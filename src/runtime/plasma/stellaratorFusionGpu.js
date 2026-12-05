// Wendelstein 7-X / HELIAS 5-B / LHD 3D Helical Stellarator — Unified First-Principles WebGPU Engine
// (`src/runtime/plasma/stellaratorFusionGpu.js`).
//
// Backed 100% by ULG's Unified First-Principles Substrate (`src/runtime/unified/`):
//   - ONE `SpatialWorld` (`UNIFIED_ACTIVE_GRID_3D`)
//   - Operator 4 (`unifiedMhdPlasmaEmGpu` + `createCoupledScEddyCircuit`): Disruption-free I_p === 0 MA
//     3D helical field, GLM div(B) cleaning, conservative Braginskii with continuous 1/B^2 transport,
//     3-fuel Bosch-Hale fusion, & RK4 guiding-center alphas!
//   - Operator 2 (`unifiedStructuralFsiGpu`): Twisted 3D 45 mm 316LN stellarator vacuum vessel shell!

import { createStellaratorUnifiedAssembly } from '../unified/assemblies/stellaratorAssembly.js';
import { ULG_MPM_CONTINUUM_OPERATOR_ID } from '../unified/operators/unifiedMlsMpmContinuumGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import { UNIFIED_TRACER_BYTES, UNIFIED_TRACER_FLOATS } from '../unified/unifiedAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_STELLARATOR_FUSION_SCHEMA = 'ulg.unified.stellarator.v2';
export const STELLARATOR_PARTICLE_STRIDE_FLOATS = UNIFIED_TRACER_FLOATS;
export const STELLARATOR_PARTICLE_STRIDE_BYTES = UNIFIED_TRACER_BYTES;

export const STELLARATOR_LAW_ADAPTER = Object.freeze({
  id: 'stellarator-unified-mhd-shell-law',
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  operators: Object.freeze(['unified-mhd-plasma-em', 'unified-structural-shell-fsi', ULG_MPM_CONTINUUM_OPERATOR_ID]),
  scientificValidation: false
});

export function evaluateStellaratorAxis(phi, eq = {}) {
  const R0 = eq.R0 || 5.5;
  const Np = eq.fieldPeriods || 5;
  const shift = 0.08 * (eq.a || 0.85);
  return {
    R: R0 + shift * Math.cos(Np * phi),
    Z: shift * Math.sin(Np * phi)
  };
}

export function evaluateStellaratorPsi3d(R, phi, Z, eq = {}) {
  const ax = evaluateStellaratorAxis(phi, eq);
  const a = eq.a || 0.85;
  const kappa = eq.kappa || 1.9;
  const Np = eq.fieldPeriods || 5;
  const twist = 0.5 * Np * phi;
  const ct = Math.cos(twist), st = Math.sin(twist);
  const dr = R - ax.R;
  const dz = Z - ax.Z;
  const u = (dr * ct + dz * st) / a;
  const v = (-dr * st + dz * ct) / (a * kappa);
  return u * u + v * v;
}

export function evaluateStellaratorB3d(x, y, z, eq = {}) {
  const R = Math.max(0.2, Math.hypot(x, z));
  const phi = Math.atan2(z, x);
  const R0 = eq.R0 || 5.5;
  const B0 = eq.B0 || 3.0;
  const iota = eq.iotaEdge || 0.96;
  const bPhi = B0 * (R0 / R);
  const dr = R - R0;
  const rMin = Math.max(0.05, Math.hypot(dr, y));
  const bPol = bPhi * (rMin / R0) * iota;
  const cp = Math.cos(phi), sp = Math.sin(phi);
  return [
    -bPhi * sp + bPol * (-y / rMin) * cp,
    bPol * (dr / rMin),
    bPhi * cp + bPol * (-y / rMin) * sp
  ];
}

export function computeStellaratorEquilibriumMetrics({
  majorRadiusM = 5.5,
  minorRadiusM = 0.85,
  elongationKappa = 1.90,
  fieldPeriods = 5,
  iotaEdge = 0.96,
  toroidalFieldB0T = 3.0,
  effectiveRippleEps = 0.008,
  electronDensity1e20 = 1.4,
  auxHeatingMW = 26.0,
  alphaPowerMW = 0.0
} = {}) {
  const R0 = majorRadiusM, a = minorRadiusM;
  const vol = 2 * Math.PI * Math.PI * R0 * a * a * elongationKappa;
  // Exact Sudo (1990) stellarator density limit uses total absorbed heating power P_heat = P_aux + P_alpha!
  const pHeatMW = Math.max(0.1, auxHeatingMW + Math.max(0.0, Number(alphaPowerMW) || 0.0));
  const sudoLimit1e20 = 0.25 * Math.sqrt(Math.max(0.1, pHeatMW * Math.max(0.1, toroidalFieldB0T) / (a * a * R0)));
  return {
    R0, a, kappa: elongationKappa, fieldPeriods, iotaEdge,
    iotaTwoThirds: iotaEdge * 0.86,
    B0: toroidalFieldB0T,
    effectiveRippleEps,
    qiOptimizationFactor: Math.max(0.1, 1.0 - effectiveRippleEps * 10.0),
    islandOrder: `${fieldPeriods}/5`,
    sudoLimit1e20,
    sudoFraction: electronDensity1e20 / Math.max(0.05, sudoLimit1e20),
    plasmaVolumeM3: vol
  };
}

export function createStellaratorFusionSessionWebGpu(device, options = {}) {
  const assembly = createStellaratorUnifiedAssembly(device, options);

  const mapTelemetry = (t) => {
    const st = assembly.getStateParams();
    const eq = computeStellaratorEquilibriumMetrics({
      ...st,
      toroidalFieldB0T: t.toroidalFieldB0T,
      alphaPowerMW: t.hasGpuTelemetry ? (t.alphaPowerMW || 0) : 0
    });
    const ne = (st.electronDensity1e20 || 1.4) * 1e20;
    const wThMJ = 3.0 * ne * ((t.coreTiKeV || 0) * 1e3 * 1.602176634e-19) * eq.plasmaVolumeM3 * 0.4 * 1e-6;
    const pHeatMW = Math.max(0.5, (t.alphaPowerMW || 0) + (st.auxHeatingMW || 0));
    const tauE = t.hasGpuTelemetry ? Math.min(6.0, wThMJ / pHeatMW) : 0;
    const lawson = ne * (t.coreTiKeV || 0) * tauE;
    const b2 = Math.max(1e-4, t.toroidalFieldB0T * t.toroidalFieldB0T);
    const betaPct = (2 * 4e-7 * Math.PI * 2 * ne * (t.coreTiKeV || 0) * 1e3 * 1.602176634e-19 / b2) * 100.0;
    const divAreaM2 = Math.max(12.0, 2.4 * eq.fieldPeriods * eq.a * eq.R0 * 0.45);
    const pSepMW = Math.max(0, (t.alphaPowerMW || 0) + (st.auxHeatingMW || 0) - (t.radiatedPowerMW || 0));
    const pDivMW = 0.65 * pSepMW;
    return {
      ...t,
      ...eq,
      B0: t.toroidalFieldB0T,
      fusionGainQ: t.qGain || 0,
      ignited: (t.qGain || 0) >= 3.0 && t.toroidalFieldB0T >= 0.5,
      coreTempKev: t.coreTiKeV || 0,
      lawsonTriple: lawson,
      tauES: tauE,
      betaPct: Math.min(20, betaPct),
      confinementFrac: t.confinementFrac || 0,
      trappedHelicalFrac: t.trappedHelicalFrac || 0,
      divertorTempK: t.hasGpuTelemetry ? (t.mpmMaxTempK || t.vesselTempK || 0) : 0,
      divertorHeatFluxMWm2: t.hasGpuTelemetry ? (pDivMW / divAreaM2) : 0
    };
  };

  let lastMapped = mapTelemetry(assembly.getTelemetry());

  return Object.freeze({
    schema: ULG_STELLARATOR_FUSION_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    getWorld: assembly.getWorld,
    getLawGraph: assembly.getLawGraph,
    getRigidInstances: assembly.getRigidInstances,
    readParticleSample: assembly.readParticleSample,
    getEquilibrium: () => computeStellaratorEquilibriumMetrics({
      ...assembly.getStateParams(),
      toroidalFieldB0T: lastMapped.B0,
      alphaPowerMW: lastMapped.hasGpuTelemetry ? (lastMapped.alphaPowerMW || 0) : 0
    }),
    async step(opts = {}) {
      const t = await assembly.step({ dtMacroS: opts.dtMacroS ?? 0.04, readTelemetry: opts.readTelemetry });
      lastMapped = mapTelemetry(t);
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
      assembly.setParams(patch);
      lastMapped = mapTelemetry(assembly.getTelemetry());
    },
    setParams(patch = {}) { this.setRuntimeParams(patch); },
    getStateParams: () => ({ ...assembly.getStateParams(), allowRespawn: false }),
    getTelemetry: () => ({ ...lastMapped }),
    attachBiotSavartGrid() {},
    isBiotSavartGridAttached: () => false,
    dispose: assembly.dispose
  });
}

export function registerStellaratorFusionModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('stellarator-unified-mhd@2')) return registry.getModule?.('stellarator-unified-mhd@2') ?? null;
  return registry.registerModule({
    method: { model: 'stellarator-unified-mhd', version: 2 },
    kernel: { sourceModule: 'src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js', entryPoint: 'step_mhd_and_braginskii', workgroupSize: 64 },
    scaleRangeM: [0.1, 20.0],
    stepCapsule: async (capsule = {}, { device } = {}) => {
      if (device && typeof device.createBuffer === 'function') {
        const s = createStellaratorFusionSessionWebGpu(device, capsule.params || {});
        return { schema: ULG_STELLARATOR_FUSION_SCHEMA, session: s };
      }
      return { schema: ULG_STELLARATOR_FUSION_SCHEMA, equilibrium: computeStellaratorEquilibriumMetrics(capsule.params || {}), gpuReady: false };
    }
  });
}

export async function registerStellaratorFusionClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const base = createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: 'stellarator-helical-mhd-closure',
    material: 'D-T,316LN,NbTi',
    producer: { service: 'ulg-runtime', toolchain: 'unified-helical-glm-induction+braginskii', commit: null },
    validityDomain: { temperatureK: [2.3e6, 9.3e8], magneticFieldT: [0.0, 15.0] },
    units: { density: '1e20 m^-3', power: 'MW' },
    properties: { schema: ULG_STELLARATOR_FUSION_SCHEMA, scientificValidation: false },
    derivatives: false,
    provenance: { source: 'bosch-hale-1992+braginskii-1965+dedner-glm' }
  });
  const inputHash = hashPayload({ closureId: base.closureId, fieldPeriods: 5 });
  const methodHash = hashPayload({ schema: ULG_STELLARATOR_FUSION_SCHEMA });
  const ref = await closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    scientificValidation: false,
    execution: { mode: 'webgpu-unified-mhd-stellarator', backend: 'webgpu' },
    validity: { temperatureKeV: [0.2, 80.0] },
    provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
  });
  return { ref, scientificValidation: false, schema: ULG_STELLARATOR_FUSION_SCHEMA };
}

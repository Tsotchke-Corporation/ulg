// ITER / SPARC / D-He3 Burning Tokamak Reactor — Unified First-Principles WebGPU Engine
// (`src/runtime/plasma/tokamakFusionGpu.js`).
//
// Backed 100% by ULG's Unified First-Principles Substrate (`src/runtime/unified/`):
//   - ONE `SpatialWorld` (`UNIFIED_ACTIVE_GRID_3D`)
//   - Operator 4 (`unifiedMhdPlasmaEmGpu` + `createCoupledScEddyCircuit`): Full-M exact-Neumann SPD SC+Eddy
//     circuit, 3D Dedner GLM resistive induction, conservative anisotropic Braginskii with continuous 1/B^2
//     transport, exact 3-fuel Bosch-Hale (D-T / D-D / D-3He), Coronal-W quench, & RK4 guiding-center alphas!
//   - Operator 2 (`unifiedStructuralFsiGpu`): 60 mm 316LN toroidal vacuum vessel + 25 mm W divertor ring!

import { createTokamakUnifiedAssembly } from '../unified/assemblies/tokamakAssembly.js';
import { ULG_MPM_CONTINUUM_OPERATOR_ID } from '../unified/operators/unifiedMlsMpmContinuumGpu.js';
import { buildUnifiedMaterialClosureBank } from '../unified/materialClosureBank.js';
import { deriveNuclearClosure } from '../nuclear/nuclearStructureGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import { UNIFIED_TRACER_BYTES, UNIFIED_TRACER_FLOATS } from '../unified/unifiedAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_TOKAMAK_FUSION_SCHEMA = 'ulg.unified.tokamak.v2';
export const TOKAMAK_PARTICLE_STRIDE_FLOATS = UNIFIED_TRACER_FLOATS;
export const TOKAMAK_PARTICLE_STRIDE_BYTES = UNIFIED_TRACER_BYTES;

export const TOKAMAK_FUELS = Object.freeze({
  DT: 'DT',
  DD: 'DD',
  DHe3: 'DHe3'
});

export const TOKAMAK_LAW_ADAPTER = Object.freeze({
  id: 'tokamak-unified-mhd-shell-law',
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  operators: Object.freeze(['unified-mhd-plasma-em', 'unified-structural-shell-fsi', ULG_MPM_CONTINUUM_OPERATOR_ID]),
  scientificValidation: false
});

export function resolveTokamakNuclearFusionBank() {
  const he4 = deriveNuclearClosure(2, 4);
  const dtQ = 17.589;
  const ddQ = 3.651;
  const dHe3Q = 18.353;
  const li6BreedQ = 4.784;
  return Object.freeze({
    dtQMeV: dtQ,
    dHe3QMeV: dHe3Q,
    ddQMeV: ddQ,
    he4BindingMeV: Number.isFinite(he4?.bindingEnergyMeV) ? he4.bindingEnergyMeV : 28.296,
    channels: Object.freeze({
      [TOKAMAK_FUELS.DT]: Object.freeze({ qMeV: dtQ, reaction: 'D + T -> 4He + n' }),
      [TOKAMAK_FUELS.DD]: Object.freeze({ qMeV: ddQ, reaction: 'D + D -> T+p / 3He+n' }),
      [TOKAMAK_FUELS.DHe3]: Object.freeze({ qMeV: dHe3Q, reaction: 'D + 3He -> 4He + p' })
    }),
    tritiumBreeding: Object.freeze({ qMeV: li6BreedQ, reaction: '6Li + n -> 4He + T' }),
    provenance: 'bosch-hale-1992+gate1-nuclear-closure',
    scientificValidation: false
  });
}

export function resolveTokamakWallMaterials() {
  return buildUnifiedMaterialClosureBank();
}

export function evaluateBoschHaleReactivityM3PerS(fuel, tempKev) {
  const T = Math.max(0.2, Math.min(120.0, Number(tempKev) || 1.0));
  const evalChannel = (BG, mrc2, c1, c2, c3, c4, c5, c6 = 0, c7 = 0) => {
    const num = T * (c2 + T * (c4 + T * c6));
    const den = 1.0 + T * (c3 + T * (c5 + T * c7));
    const theta = T / Math.max(1e-4, 1.0 - num / den);
    const xi = Math.cbrt((BG * BG) / (4.0 * theta));
    return Math.max(0, c1 * theta * Math.sqrt(xi / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi) * 1e-6);
  };
  if (fuel === TOKAMAK_FUELS.DHe3) {
    return evalChannel(68.7508, 1124572.0, 5.51036e-10, 6.41918e-3, -2.02896e-3, -1.91080e-5, 1.35776e-4);
  }
  if (fuel === TOKAMAK_FUELS.DD) {
    const ddP = evalChannel(31.3970, 937814.0, 5.65718e-12, 3.41267e-3, 1.99167e-3, 0.0, 1.05060e-5);
    const ddN = evalChannel(31.3970, 937814.0, 5.43360e-12, 5.85778e-3, 7.68222e-3, 0.0, -2.96400e-6);
    return ddP + ddN;
  }
  return evalChannel(34.3827, 1124656.0, 1.17302e-9, 1.51361e-2, 7.51886e-2, 4.60643e-3, 1.35000e-2, -1.06750e-4, 1.36600e-5);
}

export function computeTokamakEquilibriumMetrics({
  majorRadiusM = 6.2,
  minorRadiusM = 2.0,
  elongationKappa = 1.70,
  triangularityDelta = 0.33,
  toroidalFieldB0T = 5.3,
  plasmaCurrentMA = 15.0,
  electronDensity1e20 = 1.0
} = {}) {
  const R0 = majorRadiusM, a = minorRadiusM, kappa = elongationKappa, delta = triangularityDelta;
  const eps = Math.min(0.85, a / Math.max(0.1, R0));
  const shape = 0.5 * (1 + kappa * kappa * (1 + 2 * delta * delta - 1.2 * delta * delta * delta));
  const toroid = (1.17 - 0.65 * eps) / Math.pow(1 - eps * eps, 2);
  const q95 = plasmaCurrentMA > 0.05
    ? (5.0 * a * a * toroidalFieldB0T / (R0 * plasmaCurrentMA)) * shape * toroid
    : 99.0;
  const nGreenwald = plasmaCurrentMA / (Math.PI * a * a);
  return {
    R0, a, kappa, delta: triangularityDelta, B0: toroidalFieldB0T, IpMA: plasmaCurrentMA,
    q95,
    kinkUnstable: plasmaCurrentMA > 0.5 && q95 < 2.0,
    greenwaldLimit1e20: nGreenwald,
    greenwaldFraction: nGreenwald > 1e-3 ? electronDensity1e20 / nGreenwald : 0,
    plasmaVolumeM3: 2 * Math.PI * Math.PI * R0 * a * a * kappa
  };
}

export function evaluateGradShafranovPsi(R, Z, eq = {}) {
  const R0 = eq.R0 || 6.2;
  const a = eq.a || 2.0;
  const kappa = eq.kappa || 1.7;
  const delta = eq.delta || 0.33;
  const dR = (R - R0) / a;
  const dZ = Z / (a * kappa);
  const shapedR = dR + delta * dZ * dZ;
  return shapedR * shapedR + dZ * dZ;
}

export function createTokamakFusionSessionWebGpu(device, options = {}) {
  const assembly = createTokamakUnifiedAssembly(device, options);

  const mapTelemetry = (t) => {
    const st = assembly.getStateParams();
    const fuelKey = String(st.fuel || TOKAMAK_FUELS.DT);
    const ne = (st.electronDensity1e20 || 1.0) * 1e20;
    const eq = computeTokamakEquilibriumMetrics({ ...st, toroidalFieldB0T: t.toroidalFieldB0T });
    // Derive effective global energy confinement time tau_E = W_th / (P_alpha + P_aux) from live GPU state!
    const wThMJ = 3.0 * ne * ((t.coreTiKeV || 0) * 1e3 * 1.602176634e-19) * eq.plasmaVolumeM3 * 0.4 * 1e-6;
    const pHeatMW = Math.max(0.5, (t.alphaPowerMW || 0) + (st.auxHeatingMW || 0));
    const tauE = t.hasGpuTelemetry ? Math.min(8.0, wThMJ / pHeatMW) : 0;
    const lawson = ne * (t.coreTiKeV || 0) * tauE;
    const b2 = Math.max(1e-4, t.toroidalFieldB0T * t.toroidalFieldB0T);
    const betaPct = (2 * 4e-7 * Math.PI * 2 * ne * (t.coreTiKeV || 0) * 1e3 * 1.602176634e-19 / b2) * 100.0;
    const fuelLabel = t.fuelMode === 2
      ? 'D + ³He → ⁴He + p (18.35 MeV)'
      : (t.fuelMode === 1 ? 'D + D → T+p / ³He+n (3.65 MeV)' : 'D + T → ⁴He + n (17.59 MeV)');
    const qValMeV = t.fuelMode === 2 ? 18.353 : (t.fuelMode === 1 ? 3.651 : 17.589);
    return {
      ...t,
      fuel: fuelKey,
      B0: t.toroidalFieldB0T,
      q95: t.safetyFactorQ95,
      kinkUnstable: Boolean(t.kinkDisruption),
      greenwaldFraction: eq.greenwaldFraction,
      greenwaldUnstable: eq.greenwaldFraction > 1.05,
      fusionGainQ: t.qGain || 0,
      ignited: (t.qGain || 0) >= 5.0 && !t.kinkDisruption && t.toroidalFieldB0T >= 0.5,
      coreTempKev: t.coreTiKeV || 0,
      alphaPowerMW: t.alphaPowerMW || 0,
      fuelReactionLabel: fuelLabel,
      qValueMeV: qValMeV,
      lawsonTriple: lawson,
      tauES: tauE,
      betaPct: Math.min(25, betaPct),
      confinementFrac: t.confinementFrac || 0,
      trappedBananaFrac: t.trappedBananaFrac || 0,
      divertorMeltTempK: 3695.0,
      tungstenImpurityFrac: t.tungstenImpurityFrac || 0
    };
  };

  let lastMapped = mapTelemetry(assembly.getTelemetry());

  return Object.freeze({
    schema: ULG_TOKAMAK_FUSION_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    getWorld: assembly.getWorld,
    getLawGraph: assembly.getLawGraph,
    getRigidInstances: assembly.getRigidInstances,
    readParticleSample: assembly.readParticleSample,
    getEquilibrium: () => computeTokamakEquilibriumMetrics({ ...assembly.getStateParams(), toroidalFieldB0T: lastMapped.B0 }),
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

export function registerTokamakFusionModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('tokamak-unified-mhd@2')) return registry.getModule?.('tokamak-unified-mhd@2') ?? null;
  return registry.registerModule({
    method: { model: 'tokamak-unified-mhd', version: 2 },
    kernel: { sourceModule: 'src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js', entryPoint: 'step_mhd_and_braginskii', workgroupSize: 64 },
    scaleRangeM: [0.1, 20.0],
    stepCapsule: async (capsule = {}, { device } = {}) => {
      if (device && typeof device.createBuffer === 'function') {
        const s = createTokamakFusionSessionWebGpu(device, capsule.params || {});
        return { schema: ULG_TOKAMAK_FUSION_SCHEMA, session: s };
      }
      return { schema: ULG_TOKAMAK_FUSION_SCHEMA, equilibrium: computeTokamakEquilibriumMetrics(capsule.params || {}), gpuReady: false };
    }
  });
}

export async function registerTokamakFusionClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const base = createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: 'tokamak-bosch-hale-braginskii-closure',
    material: 'D-T,W,316LN,Nb3Sn',
    producer: { service: 'ulg-runtime', toolchain: 'unified-dedner-glm-induction+braginskii+bosch-hale', commit: null },
    validityDomain: { temperatureK: [2.3e6, 1.4e9], magneticFieldT: [0.0, 25.0] },
    units: { reactivity: 'm^3/s', power: 'W/m^3' },
    properties: { schema: ULG_TOKAMAK_FUSION_SCHEMA, dtReactivity15KeV: evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, 15.0), scientificValidation: false },
    derivatives: false,
    provenance: { source: 'bosch-hale-1992+braginskii-1965+dedner-glm' }
  });
  const inputHash = hashPayload({ closureId: base.closureId, fuel: TOKAMAK_FUELS.DT });
  const methodHash = hashPayload({ schema: ULG_TOKAMAK_FUSION_SCHEMA });
  const ref = await closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    scientificValidation: false,
    execution: { mode: 'webgpu-unified-mhd-plasma', backend: 'webgpu' },
    validity: { temperatureKeV: [0.2, 120.0] },
    provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
  });
  return { ref, scientificValidation: false, schema: ULG_TOKAMAK_FUSION_SCHEMA };
}

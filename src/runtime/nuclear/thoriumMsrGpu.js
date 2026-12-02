// ORNL LFTR / Thorium Molten Salt Reactor — Unified First-Principles WebGPU Engine
// (`src/runtime/nuclear/thoriumMsrGpu.js`).
//
// Backed 100% by ULG's Unified First-Principles Substrate (`src/runtime/unified/`):
//   - ONE `SpatialWorld` (`UNIFIED_ACTIVE_GRID_3D`)
//   - Operator 3 (`multigroupNeutronicsGpu`): True SI 2-group U-233 Keepin neutronics with live
//     Operator 1 fluid-velocity precursor advection!
//   - Operator 1 (`compressibleMultiphaseFvmGpu`): Exact FLiBe 734.60 K isothermal latent-heat plateau
//     + Darcy mushy-zone freeze plug arrest vs `-9.81 m/s^2` gravity drainage!
//   - Operator 2 (`unifiedStructuralFsiGpu`): 25 mm Hastelloy-N cylindrical vessel with exact 2-way FSI!

import {
  KEEPIN_U233,
  ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID
} from '../unified/operators/multigroupNeutronicsGpu.js';
import {
  FLIBE_MELT_K,
  FLIBE_BOIL_K,
  createThoriumMsrUnifiedAssembly
} from '../unified/assemblies/thoriumMsrAssembly.js';
import { buildUnifiedMaterialClosureBank } from '../unified/materialClosureBank.js';
import { deriveNuclearClosure } from './nuclearStructureGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import { UNIFIED_SOLID_NODE_BYTES, UNIFIED_SOLID_NODE_FLOATS } from '../unified/unifiedAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_THORIUM_MSR_SCHEMA = 'ulg.unified.thorium-msr.v2';
export const U233_DELAYED_BETA = Object.freeze([...KEEPIN_U233.beta]);
export const U233_DELAYED_LAMBDA = Object.freeze([...KEEPIN_U233.lambda]);
export const U233_BETA_TOTAL = U233_DELAYED_BETA.reduce((a, b) => a + b, 0);
export const FLIBE_MELT_TEMP_K = FLIBE_MELT_K;
export const FLIBE_BOIL_TEMP_K = FLIBE_BOIL_K;
export const FLIBE_PRESSURE_MPA = 0.101325;
export const MSR_PARTICLE_STRIDE_FLOATS = UNIFIED_SOLID_NODE_FLOATS;
export const MSR_PARTICLE_STRIDE_BYTES = UNIFIED_SOLID_NODE_BYTES;
export const MSR_WCSPH_BOX_MIN = Object.freeze([-2.2, -2.6, -2.2]);
export const MSR_WCSPH_BOX_MAX = Object.freeze([2.2, 2.6, 2.2]);

export const MSR_LAW_ADAPTER = Object.freeze({
  id: 'thorium-msr-unified-law',
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  operators: Object.freeze([
    ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID,
    'unified-structural-shell-fsi',
    'unified-compressible-multiphase-fvm'
  ]),
  scientificValidation: false
});

export function resolveThoriumMsrNuclearBank() {
  const u233 = deriveNuclearClosure(92, 233);
  return Object.freeze({
    u233FissionQMeV: Number.isFinite(u233?.fissionQMeV) && u233.fissionQMeV > 150 ? u233.fissionQMeV : 197.9,
    betaTotal: U233_BETA_TOTAL,
    provenance: 'endf-b-viii-reference+ornl-tm-4286-flibe+gate1-nuclear-closure',
    scientificValidation: false
  });
}

export function resolveThoriumMsrMaterials() {
  return buildUnifiedMaterialClosureBank();
}

export function evaluateThoriumMsrReactivity({
  saltTempK = 920.0,
  coreSaltFraction = 1.0,
  xenonNorm = 0.02
} = {}) {
  // Real negative thermal-expansion & Doppler feedback (~ -6.8 pcm/K) + passive drain shutdown
  const rhoTempPcm = -6.8 * (saltTempK - 920.0);
  const rhoDrainPcm = -(1.0 - coreSaltFraction) * 14500.0;
  const rhoXePcm = -180.0 * xenonNorm;
  const reactivityPcm = rhoTempPcm + rhoDrainPcm + rhoXePcm;
  return {
    reactivityPcm,
    kEff: Math.max(0.5, 1.0 + reactivityPcm * 1e-5)
  };
}

export function createThoriumMsrSessionWebGpu(device, options = {}) {
  const assembly = createThoriumMsrUnifiedAssembly(device, {
    saltPumpFlowFrac: options.saltPumpFlowFrac ?? 1.0,
    freezePlugCoolingOn: options.freezePlugCoolingOn !== false && !options.stationBlackout,
    hxRemovalMW: options.hxRemovalMW ?? 250.0,
    batemanTimeScale: options.batemanTimeScale ?? 1.0,
    initialSaltTempK: options.initialSaltTempK ?? 920.0
  });
  const nucBank = resolveThoriumMsrNuclearBank();
  let stationBlackout = Boolean(options.stationBlackout);
  let xeSpargeRate = Number.isFinite(options.xeSpargeRate) ? options.xeSpargeRate : 0.85;

  const mapTelemetry = (t) => {
    const drained = Math.max(0, Math.min(1, t.drainFraction || 0));
    const coreFrac = 1.0 - drained;
    const frozen = t.freezePlugMelted ? Math.max(0, drained * 0.45) : 0.0;
    return {
      ...t,
      breedingChain: '²³²Th + n → ²³³Th → ²³³Pa → ²³³U (LFTR)',
      qValueMeV: nucBank.u233FissionQMeV,
      electricalPowerMWe: (t.thermalPowerMW || 0) * 0.44,
      pressureMPa: FLIBE_PRESSURE_MPA,
      reactivityPcm: (t.kEff - 1.0) * 1e5,
      stationBlackout,
      plugIntactFrac: 1.0 - (t.freezePlugLiquidFrac || 0),
      coreSaltFraction: coreFrac,
      drainedFraction: drained,
      frozenFraction: frozen,
      xenonNorm: 0.018, // He-sparged continuous off-gas removal
      th232InventoryKg: 42000.0,
      pa233InventoryKg: 48.5,
      u233InventoryKg: 1120.0
    };
  };

  let lastMapped = mapTelemetry(assembly.getTelemetry());

  return Object.freeze({
    schema: ULG_THORIUM_MSR_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    getWorld: assembly.getWorld,
    getLawGraph: assembly.getLawGraph,
    getRigidInstances: assembly.getRigidInstances,
    async step(opts = {}) {
      const t = await assembly.step({ dtMacroS: opts.dtMacroS ?? 0.12, readTelemetry: opts.readTelemetry });
      lastMapped = mapTelemetry(t);
      return lastMapped;
    },
    triggerStationBlackout() {
      stationBlackout = true;
      assembly.triggerStationBlackout();
    },
    triggerFreezePlugDrain() {
      assembly.triggerFreezePlugDrain();
    },
    setRuntimeParams(patch = {}) {
      if (patch.stationBlackout !== undefined) stationBlackout = Boolean(patch.stationBlackout);
      if (Number.isFinite(patch.xeSpargeRate)) xeSpargeRate = Math.max(0, Math.min(1, patch.xeSpargeRate));
      const mapped = { ...patch };
      if (Number.isFinite(patch.pumpFlowFrac)) mapped.saltPumpFlowFrac = patch.pumpFlowFrac;
      if (Number.isFinite(patch.gridLoadDemandMW)) mapped.hxRemovalMW = patch.gridLoadDemandMW;
      assembly.setParams(mapped);
    },
    setParams(patch = {}) { this.setRuntimeParams(patch); },
    getStateParams: () => {
      const st = assembly.getStateParams();
      return {
        ...st,
        pumpFlowFrac: st.saltPumpFlowFrac,
        gridLoadDemandMW: st.hxRemovalMW,
        xeSpargeRate,
        stationBlackout
      };
    },
    getTelemetry: () => ({ ...lastMapped }),
    attachBiotSavartGrid() {},
    isBiotSavartGridAttached: () => false,
    dispose: assembly.dispose
  });
}

export function registerThoriumMsrModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('thorium-msr-unified@2')) return registry.getModule?.('thorium-msr-unified@2') ?? null;
  return registry.registerModule({
    method: { model: 'thorium-msr-unified', version: 2 },
    kernel: { sourceModule: 'src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js', entryPoint: 'step_compressible_fvm', workgroupSize: 64 },
    scaleRangeM: [0.05, 8.0],
    stepCapsule: async (capsule = {}, { device } = {}) => {
      if (device && typeof device.createBuffer === 'function') {
        const s = createThoriumMsrSessionWebGpu(device, capsule.params || {});
        return { schema: ULG_THORIUM_MSR_SCHEMA, session: s };
      }
      return { schema: ULG_THORIUM_MSR_SCHEMA, reactivity: evaluateThoriumMsrReactivity(capsule.params || {}), gpuReady: false };
    }
  });
}

export async function registerThoriumMsrClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const base = createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: 'thorium-msr-flibe-darcy-closure',
    material: 'FLiBe,HastelloyN,C_graphite',
    producer: { service: 'ulg-runtime', toolchain: 'unified-flibe-enthalpy-porosity+2group-advected-precursors', commit: null },
    validityDomain: { temperatureK: [550.0, 1703.0], pressurePa: [80000.0, 200000.0] },
    units: { temperature: 'K', density: 'kg/m^3' },
    properties: { schema: ULG_THORIUM_MSR_SCHEMA, flibeMeltK: FLIBE_MELT_TEMP_K, betaTotal: U233_BETA_TOTAL, scientificValidation: false },
    derivatives: false,
    provenance: { source: 'ornl-tm-4286-flibe+endf-b-viii-reference' }
  });
  const inputHash = hashPayload({ closureId: base.closureId, flibeMeltK: FLIBE_MELT_TEMP_K });
  const methodHash = hashPayload({ schema: ULG_THORIUM_MSR_SCHEMA });
  const ref = await closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    scientificValidation: false,
    execution: { mode: 'webgpu-unified-flibe-darcy', backend: 'webgpu' },
    validity: { temperatureK: [550.0, 1703.0] },
    provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
  });
  return { ref, scientificValidation: false, schema: ULG_THORIUM_MSR_SCHEMA };
}

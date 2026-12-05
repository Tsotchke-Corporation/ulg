// SNCF 242 A 1 Chapelon Steam Locomotive — Unified First-Principles WebGPU Engine
// (`src/runtime/steam/locomotive242A1Gpu.js`).
//
// Backed 100% by ULG's Unified First-Principles Substrate (`src/runtime/unified/`):
//   - ONE `SpatialWorld` (`UNIFIED_ACTIVE_GRID_3D`)
//   - Operator 1 (`compressibleMultiphaseFvmGpu`): Exact IAPWS-97 two-phase water/steam FVM
//   - Operator 2 (`unifiedStructuralFsiGpu`): Locking-free Kirchhoff-Love 22 mm Fe97Ni3 boiler
//     barrel + 15 mm Cu Belpaire crown sheet with exact 2-way local FSI & rupture blowdown!
// ZERO 7-world Frankensteins, ZERO 0D boiler manifold ODEs, ZERO fake vapor dust!

import {
  ULG_UNIFIED_MATERIAL_BANK_SCHEMA,
  iapwsSatTempK,
  iapwsSatPressurePa,
  iapwsLatentHeatJKg,
  buildUnifiedMaterialClosureBank,
  UNIFIED_MAT_IDS
} from '../unified/materialClosureBank.js';
import {
  SNCF_242A1_UNIFIED_SPECS,
  createLocomotive242A1UnifiedAssembly
} from '../unified/assemblies/locomotive242A1Assembly.js';
import { ULG_MPM_CONTINUUM_OPERATOR_ID } from '../unified/operators/unifiedMlsMpmContinuumGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import { UNIFIED_SOLID_NODE_BYTES, UNIFIED_SOLID_NODE_FLOATS } from '../unified/unifiedAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_LOCOMOTIVE_242A1_SCHEMA = 'ulg.unified.chapelon-242a1.v2';
export const LOCO_PARTICLE_STRIDE_FLOATS = UNIFIED_SOLID_NODE_FLOATS;
export const LOCO_PARTICLE_STRIDE_BYTES = UNIFIED_SOLID_NODE_BYTES;
export const LOCO_MATERIAL_STRIDE_FLOATS = UNIFIED_SOLID_NODE_FLOATS;
export const LOCO_MATERIAL_STRIDE_BYTES = UNIFIED_SOLID_NODE_BYTES;

export const SNCF_242A1_SPECS = Object.freeze({
  ...SNCF_242A1_UNIFIED_SPECS,
  driverRadiusM: SNCF_242A1_UNIFIED_SPECS.driverDiameterM * 0.5,
  boilerPressureBar: SNCF_242A1_UNIFIED_SPECS.timbreGaugeBar,
  hpBoreM: 0.600,
  lpBoreM: 0.680,
  strokeM: 0.720
});

export const LOCO_BOILER_BOX_MIN = Object.freeze([-4.8, 1.8, -1.6]);
export const LOCO_BOILER_BOX_MAX = Object.freeze([4.0, 4.5, 1.6]);
export const LOCO_MAT_IDS = UNIFIED_MAT_IDS;

export const LOCOMOTIVE_LAW_ADAPTER = Object.freeze({
  id: 'locomotive-242a1-unified-law',
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  operators: Object.freeze(['unified-structural-shell-fsi', 'unified-compressible-multiphase-fvm', ULG_MPM_CONTINUUM_OPERATOR_ID]),
  scientificValidation: false
});

export function resolveLocomotiveMaterialBank() {
  return buildUnifiedMaterialClosureBank();
}

export function waterSaturationTempK(pAbsBar) {
  return iapwsSatTempK(Math.max(0.01, Number(pAbsBar) || 1.01325) * 1e5);
}

export function waterSaturationPressureBar(tempK) {
  return iapwsSatPressurePa(Number(tempK) || 373.15) * 1e-5;
}

export function waterLatentHeatJPerKg(pAbsBar) {
  return iapwsLatentHeatJKg(waterSaturationTempK(pAbsBar));
}

export function createLocomotive242A1SessionWebGpu(device, options = {}) {
  const assembly = createLocomotive242A1UnifiedAssembly(device, options);
  return Object.freeze({
    schema: ULG_LOCOMOTIVE_242A1_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    specs: SNCF_242A1_SPECS,
    particleCount: assembly.particleCount,
    materialElementCount: assembly.materialElementCount,
    getWorld: assembly.getWorld,
    getLawGraph: assembly.getLawGraph,
    getRigidInstances: assembly.getRigidInstances,
    step: assembly.step,
    setRuntimeParams: assembly.setParams,
    setParams: assembly.setParams,
    getStateParams: assembly.getStateParams,
    getTelemetry: assembly.getTelemetry,
    shovelCoalBoost: assembly.shovelCoalBoost,
    dispose: assembly.dispose
  });
}

export function registerLocomotive242A1Module(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('chapelon-242a1-unified@2')) return registry.getModule?.('chapelon-242a1-unified@2') ?? null;
  return registry.registerModule({
    method: { model: 'chapelon-242a1-unified', version: 2 },
    kernel: { sourceModule: 'src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js', entryPoint: 'step_compressible_fvm', workgroupSize: 64 },
    scaleRangeM: [1e-2, 30],
    stepCapsule: async (capsule = {}, { device } = {}) => {
      if (device && typeof device.createBuffer === 'function') {
        const s = createLocomotive242A1SessionWebGpu(device, capsule.params || {});
        return { schema: ULG_LOCOMOTIVE_242A1_SCHEMA, session: s };
      }
      return { schema: ULG_LOCOMOTIVE_242A1_SCHEMA, specs: SNCF_242A1_SPECS, gpuReady: false };
    }
  });
}

export async function registerLocomotive242A1Closure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const base = createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: 'chapelon-242a1-iapws-fvm-shell-closure',
    material: 'H2O,Fe97Ni3,Cu,C_graphite',
    producer: { service: 'ulg-runtime', toolchain: 'unified-iapws97-fvm+kirchhoff-love-shell', commit: null },
    validityDomain: { temperatureK: [273.15, 2200.0], pressureBar: [0.5, 60.0] },
    units: { temperature: 'K', pressure: 'Pa', enthalpy: 'J/kg' },
    properties: {
      schema: ULG_UNIFIED_MATERIAL_BANK_SCHEMA,
      tSat20BarK: waterSaturationTempK(21.01325),
      hFg1AtmJKg: waterLatentHeatJPerKg(1.01325),
      scientificValidation: false
    },
    derivatives: false,
    provenance: { source: 'iapws-97-steam-table+crc-engineering-handbook+gate1-optics' }
  });
  const inputHash = hashPayload({ closureId: base.closureId, timbreBar: SNCF_242A1_SPECS.timbreGaugeBar });
  const methodHash = hashPayload({ schema: ULG_LOCOMOTIVE_242A1_SCHEMA });
  const ref = await closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    scientificValidation: false,
    execution: { mode: 'webgpu-unified-fvm-shell', backend: 'webgpu' },
    validity: { temperatureK: [273.15, 2200.0] },
    provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
  });
  return { ref, scientificValidation: false, schema: ULG_UNIFIED_MATERIAL_BANK_SCHEMA };
}

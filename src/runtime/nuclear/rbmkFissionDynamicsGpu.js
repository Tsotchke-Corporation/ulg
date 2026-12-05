// Chernobyl RBMK-1000 Cutaway Nuclear Reactor — Unified First-Principles WebGPU Engine
// (`src/runtime/nuclear/rbmkFissionDynamicsGpu.js`).
//
// Backed 100% by ULG's Unified First-Principles Substrate (`src/runtime/unified/`):
//   - ONE `SpatialWorld` (`UNIFIED_ACTIVE_GRID_3D`)
//   - Operator 3 (`multigroupNeutronicsGpu`): True SI 2-group implicit Backward-Euler diffusion
//     (v_1 = 1.9e7, v_2 = 2,200 m/s), 3D axial B4C/graphite-tip/USP rods, real H2O positive void,
//     Keepin U-235 delayed precursors, & exact 1:1 SI Xe-135 Bateman!
//   - Operator 1 (`compressibleMultiphaseFvmGpu`): Exact IAPWS-97 70-bar water/steam + L/R MCP loops + Zr Baker-Just!
//   - Operator 2 (`unifiedStructuralFsiGpu`): Perforated Zr2.5Nb pressure tubes + 316LN containment casing!

import {
  KEEPIN_U235,
  ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID
} from '../unified/operators/multigroupNeutronicsGpu.js';
import { createRbmk1000UnifiedAssembly } from '../unified/assemblies/rbmk1000Assembly.js';
import { ULG_MPM_CONTINUUM_OPERATOR_ID } from '../unified/operators/unifiedMlsMpmContinuumGpu.js';
import {
  buildUnifiedMaterialClosureBank,
  deriveGate1FissionQMeV
} from '../unified/materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_RBMK_FISSION_SCHEMA = 'ulg.unified.rbmk1000.v2';
export const KEEPIN_U235_BETA = Object.freeze([...KEEPIN_U235.beta]);
export const KEEPIN_U235_LAMBDA = Object.freeze([...KEEPIN_U235.lambda]);
export const KEEPIN_U235_BETA_TOTAL = KEEPIN_U235_BETA.reduce((a, b) => a + b, 0);
export const RBMK_PROMPT_GEN_TIME_S = 5.0e-4;

export const RBMK_LAW_ADAPTER = Object.freeze({
  id: 'rbmk1000-unified-law',
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
  operators: Object.freeze([
    ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID,
    'unified-structural-shell-fsi',
    'unified-compressible-multiphase-fvm',
    ULG_MPM_CONTINUUM_OPERATOR_ID
  ]),
  scientificValidation: false
});

export function resolveRbmkNuclearBank() {
  return Object.freeze({
    u235FissionQMeV: deriveGate1FissionQMeV(92, 235),
    betaTotal: KEEPIN_U235_BETA_TOTAL,
    provenance: 'gate1-nuclear-binding-mass-defect+endf-b-viii-reference',
    scientificValidation: false
  });
}

export function resolveRbmkMaterials() {
  return buildUnifiedMaterialClosureBank();
}

export function evaluateRbmkReactivity({
  voidFraction = 0.14,
  rodInsertionFrac = 0.32,
  fuelTempK = 900.0,
  xenonNorm = 0.15,
  graphiteTippedRods = true
} = {}) {
  const rhoVoid = (voidFraction - 0.14) * 0.045;
  const rhoDoppler = -1.2e-5 * (fuelTempK - 900.0);
  const rhoXe = -0.025 * Math.max(0, xenonNorm - 0.15);
  const tipPulse = (graphiteTippedRods && rodInsertionFrac > 0.02 && rodInsertionFrac < 0.25)
    ? 0.011 * Math.sin((rodInsertionFrac / 0.25) * Math.PI) : 0;
  const rhoRods = -(rodInsertionFrac - 0.32) * 0.085 + tipPulse;
  const rhoTotal = rhoVoid + rhoDoppler + rhoXe + rhoRods;
  return {
    rhoTotal,
    reactivityDollars: rhoTotal / KEEPIN_U235_BETA_TOTAL,
    rhoVoidDollars: rhoVoid / KEEPIN_U235_BETA_TOTAL,
    promptCritical: rhoTotal >= KEEPIN_U235_BETA_TOTAL
  };
}

export function createRbmkFissionDynamicsSessionWebGpu(device, options = {}) {
  const initFlow = options.coolantFlowFrac ?? options.coolantPumpFlowFrac ?? options.pumpFlowFrac ?? 1.0;
  const scramDesignInit = options.scramDesign
    ?? (options.graphiteTippedRods === false ? 'post-1986-baz' : '1986-graphite-tip');
  const assembly = createRbmk1000UnifiedAssembly(device, {
    controlRodInsertionFrac: options.rodInsertionFrac ?? options.controlRodInsertionFrac ?? 0.64,
    uspInsertionFrac: options.uspInsertionFrac ?? options.uspRodIns ?? 0.25,
    coolantFlowFrac: initFlow,
    leftPumpFlowFrac: options.leftPumpFlowFrac ?? initFlow,
    rightPumpFlowFrac: options.rightPumpFlowFrac ?? initFlow,
    condenserTempK: options.condenserTempK ?? 310.0,
    autoRegulatorEnabled: options.autoRegulatorEnabled === true,
    scramDesign: scramDesignInit,
    batemanTimeScale: options.batemanTimeScale ?? 1.0,
    initialPowerMW: options.initialPowerMW ?? 3200.0,
    initialVoidFrac: options.initialVoidFrac ?? 0.14,
    xenonLoadFrac: options.xenonLoadFrac ?? options.initialXenonNorm ?? 0.55
  });

  let graphiteTippedRods = scramDesignInit === '1986-graphite-tip';
  let az5Triggered = false;
  let rodsJammed = false;

  const mapTelemetry = (t) => {
    const st = assembly.getStateParams();
    const hasGpu = Boolean(t.hasGpuTelemetry);
    const rhoFrac = (hasGpu && t.kEff > 0.05) ? ((t.kEff - 1.0) / t.kEff) : 0;
    const rhoDollars = rhoFrac / KEEPIN_U235_BETA_TOTAL;
    const voidFrac = hasGpu ? Math.max(0, Math.min(1, t.voidFraction)) : 0;
    const rodIns = st.controlRodInsertionFrac ?? 0.32;
    const uspIns = st.uspInsertionFrac ?? 0.25;
    return {
      ...t,
      reactivityDollars: rhoDollars,
      rhoVoidDollars: hasGpu ? (((voidFrac - 0.14) * 0.045) / KEEPIN_U235_BETA_TOTAL) : 0,
      promptCritical: hasGpu && rhoDollars >= 1.0,
      rodInsertionFrac: rodIns,
      rrRodIns: rodIns,
      uspRodIns: uspIns,
      arRodIns: st.autoRegulatorEnabled ? Math.max(0.1, Math.min(0.9, rodIns)) : 0.0,
      az5RodIns: az5Triggered ? rodIns : 0.0,
      ormRods: Math.max(0, Math.round((1 - rodIns) * 180)),
      autoRegulatorEnabled: Boolean(st.autoRegulatorEnabled),
      graphiteTippedRods,
      az5Triggered,
      rodsJammed,
      electricalPowerMWe: t.electricPowerMW || 0,
      elenaBlownOff: Boolean(t.elenaBlowoff),
      elenaDisplacementY: t.elenaHeightM || 0,
      elenaTiltRad: Number(t.elenaTiltRad) || 0,
      capHopHeightM: (hasGpu && t.steamPressureBar > 78) ? Math.min(0.35, (t.steamPressureBar - 78) * 0.015) : 0.0,
      coreCellCount: t.coreCellCount || 1000,
      fvmCellCount: t.fvmCellCount || 2000,
      leftPowerFrac: t.leftPowerFrac ?? 0.5,
      bottomPowerFrac: t.bottomPowerFrac ?? 0.5,
      axialPeakRatio: t.axialPeakRatio ?? 1.0,
      leftPumpFlowFrac: st.leftPumpFlowFrac ?? 1.0,
      rightPumpFlowFrac: st.rightPumpFlowFrac ?? 1.0,
      flowParticleCount: t.fvmCellCount || 2000,
      steamPressureMPa: hasGpu ? (t.steamPressureBar * 0.1) : 0,
      hallSteamMassKg: t.hallSteamMassKg || 0,
      upwardBreachAreaM2: t.upwardBreachAreaM2 || 0,
      maxShellDamage: t.maxShellDamage || 0,
      shellElementCount: t.shellElementCount || 1240,
      rupturedChannels: t.rupturedElemCount ?? 0,
      voidFractionEffective: voidFrac,
      fuelTempK: hasGpu ? (t.coreTempK + 340.0 * Math.min(3.0, t.thermalPowerMW / 3200.0)) : 0,
      graphiteTempK: hasGpu ? (t.coreTempK + 180.0 * Math.min(3.0, t.thermalPowerMW / 3200.0)) : 0,
      xenonNorm: hasGpu ? Math.min(3.0, t.xenonConcM3 / 1e19) : 0,
      hydrogenKg: t.hydrogenMassKg || 0,
      fracturedCount: (t.rupturedElemCount ?? 0) + (t.mpmFracturedCount ?? 0),
      mpmActiveParticles: t.mpmActiveParticles ?? 0,
      mpmMoltenCount: t.mpmMoltenCount ?? 0,
      mpmMoltenMassKg: t.mpmMoltenMassKg ?? 0,
      mpmCoriumMassKg: t.mpmCoriumMassKg ?? 0,
      mpmFracturedCount: t.mpmFracturedCount ?? 0,
      mpmGantryFracturedCount: t.mpmGantryFracturedCount ?? 0,
      mpmCollarFracturedCount: t.mpmCollarFracturedCount ?? 0,
      mpmMaxTempK: t.mpmMaxTempK ?? 0
    };
  };

  let lastMapped = mapTelemetry(assembly.getTelemetry());

  return Object.freeze({
    schema: ULG_RBMK_FISSION_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    getWorld: assembly.getWorld,
    getLawGraph: assembly.getLawGraph,
    getRigidInstances: assembly.getRigidInstances,
    async step(opts = {}) {
      const t = await assembly.step({ dtMacroS: opts.dtMacroS ?? 0.06, readTelemetry: opts.readTelemetry });
      lastMapped = mapTelemetry(t);
      return lastMapped;
    },
    triggerAz5Scram() {
      az5Triggered = true;
      assembly.triggerAz5Scram();
      lastMapped = mapTelemetry(assembly.getTelemetry());
      return lastMapped;
    },
    nudgeControlRods(delta = 0) {
      const cur = assembly.getStateParams().controlRodInsertionFrac ?? 0.32;
      const next = Math.max(0.0, Math.min(1.0, cur + Number(delta || 0)));
      assembly.setParams({ autoRegulatorEnabled: false, controlRodInsertionFrac: next });
      lastMapped = mapTelemetry(assembly.getTelemetry());
      return lastMapped;
    },
    setRuntimeParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      if (patch.graphiteTippedRods !== undefined) {
        graphiteTippedRods = Boolean(patch.graphiteTippedRods);
      } else if (patch.scramDesign !== undefined) {
        graphiteTippedRods = patch.scramDesign === '1986-graphite-tip';
      }
      const mapped = { ...patch };
      if (Number.isFinite(patch.rodInsertionFrac)) mapped.controlRodInsertionFrac = patch.rodInsertionFrac;
      if (Number.isFinite(patch.uspRodIns)) mapped.uspInsertionFrac = patch.uspRodIns;
      if (Number.isFinite(patch.coolantPumpFlowFrac)) mapped.coolantFlowFrac = patch.coolantPumpFlowFrac;
      else if (Number.isFinite(patch.pumpFlowFrac)) mapped.coolantFlowFrac = patch.pumpFlowFrac;
      mapped.scramDesign = graphiteTippedRods ? '1986-graphite-tip' : 'post-1986-baz';
      assembly.setParams(mapped);
      lastMapped = mapTelemetry(assembly.getTelemetry());
    },
    setParams(patch = {}) { this.setRuntimeParams(patch); },
    getStateParams: () => {
      const st = assembly.getStateParams();
      return {
        ...st,
        rodInsertionFrac: st.controlRodInsertionFrac,
        rrRodIns: st.controlRodInsertionFrac,
        uspRodIns: st.uspInsertionFrac,
        coolantPumpFlowFrac: st.coolantFlowFrac,
        graphiteTippedRods,
        az5Triggered
      };
    },
    getTelemetry: () => ({ ...lastMapped }),
    getSkalaSnapshot: () => assembly.getSkalaSnapshot(),
    attachBiotSavartGrid() {},
    isBiotSavartGridAttached: () => false,
    dispose: assembly.dispose
  });
}

export function registerRbmkFissionModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('rbmk1000-unified@2')) return registry.getModule?.('rbmk1000-unified@2') ?? null;
  return registry.registerModule({
    method: { model: 'rbmk1000-unified', version: 2 },
    kernel: { sourceModule: 'src/runtime/unified/operators/multigroupNeutronicsGpu.js', entryPoint: 'sor_sweep_2group', workgroupSize: 64 },
    scaleRangeM: [0.1, 15.0],
    stepCapsule: async (capsule = {}, { device } = {}) => {
      if (device && typeof device.createBuffer === 'function') {
        const s = createRbmkFissionDynamicsSessionWebGpu(device, capsule.params || {});
        return { schema: ULG_RBMK_FISSION_SCHEMA, session: s };
      }
      return { schema: ULG_RBMK_FISSION_SCHEMA, reactivity: evaluateRbmkReactivity(capsule.params || {}), gpuReady: false };
    }
  });
}

export async function registerRbmkFissionClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const base = createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: 'rbmk1000-2group-implicit-closure',
    material: 'UO2,C_graphite,H2O,Zr2.5Nb,B4C',
    producer: { service: 'ulg-runtime', toolchain: 'unified-2group-implicit-diffusion+iapws97', commit: null },
    validityDomain: { temperatureK: [300.0, 3200.0], voidFraction: [0.0, 1.0] },
    units: { flux: '1/(m^2*s)', power: 'W/m^3' },
    properties: { schema: ULG_RBMK_FISSION_SCHEMA, betaTotal: KEEPIN_U235_BETA_TOTAL, scientificValidation: false },
    derivatives: false,
    provenance: { source: 'endf-b-viii-reference+iapws-97-steam-table' }
  });
  const inputHash = hashPayload({ closureId: base.closureId, betaTotal: KEEPIN_U235_BETA_TOTAL });
  const methodHash = hashPayload({ schema: ULG_RBMK_FISSION_SCHEMA });
  const ref = await closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    scientificValidation: false,
    execution: { mode: 'webgpu-unified-2group-neutronics', backend: 'webgpu' },
    validity: { temperatureK: [300.0, 3200.0] },
    provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
  });
  return { ref, scientificValidation: false, schema: ULG_RBMK_FISSION_SCHEMA };
}

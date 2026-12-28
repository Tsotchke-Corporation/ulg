// ULG 5-Facility Nuclear Infrastructure Renderer Adapter (`src/demos/ulgNuclearInfrastructureRenderer.js`).
//
// Zero duplicate WebGPU shaders, zero CAD-prop skinning, zero 48B/64B stride mismatches!
// Routes ALL 5 nuclear & high-energy facilities (`tokamak`, `stellarator`, `accelerator`, `rbmk`, `msr`)
// 100% directly to ULG's ONE canonical direct-buffer PBR renderer (`unifiedWorldRenderer.js`)
// consuming each facility's live `SpatialWorld` GPU buffers.

import { createUnifiedWorldRenderer } from '../runtime/unified/unifiedWorldRenderer.js';
import { UNIFIED_MAT_IDS } from '../runtime/unified/materialClosureBank.js';

export const ULG_NUCLEAR_RENDERER_SCHEMA = 'ulg.unified.nuclear-renderer.v2';
export const NUCLEAR_BASE_PBR_MATERIAL_IDS = Object.freeze([
  '316LN', 'W', 'Nb3Sn', 'NbTi', 'Nb', 'Zr2.5Nb', 'UO2', 'C_graphite', 'B4C',
  'HastelloyN', 'FLiBe', 'H2O', 'REBCO', 'Concrete',
  'CoAl2O4_enamel', 'Fe2O3_enamel', 'FeOOH_enamel', 'Fe3O4', 'Cu70Zn30', 'SerpentiniteSteel'
]);

export function createUlgNuclearInfrastructureRenderer(device, canvas, {
  existingContext = null,
  existingFormat = null
} = {}) {
  const worldRenderer = createUnifiedWorldRenderer(device, canvas, {
    maxRigidInstances: 512,
    existingContext,
    existingFormat
  });

  return Object.freeze({
    schema: ULG_NUCLEAR_RENDERER_SCHEMA,
    matIds: UNIFIED_MAT_IDS,
    render({
      facility = 'tokamak',
      session,
      showFeaStressMesh = false,
      showMachineOverlay = false,
      showNeutrons = true,
      camera = { yaw: 0.65, pitch: 0.35, distance: 16.0, target: [0, 0, 0] },
      cutawayDeg = 250,
      lightMode = false,
      mainLights = true,
      emSensor = null,
      timeS = 0
    } = {}) {
      const world = session?.getWorld?.();
      if (!world) return;
      const rigids = session?.getRigidInstances?.() || { instances: null, count: 0 };
      const cutRad = (Math.max(45, Math.min(360, Number(cutawayDeg) || 250)) * Math.PI) / 180.0;
      const cutMode = cutRad < 6.15 ? 1 : 0;

      // Volume raymarch mode strictly from live SpatialWorld PDE fields:
      //   - tokamak / stellarator -> volMode = 2 (live 3D MHD burning plasma T_i, T_e, n_e!)
      //   - rbmk / msr            -> volMode = 3 (live 3D multigroup neutron Cherenkov + boiling H2O / FLiBe!)
      //   - accelerator           -> volMode = 0 (live 6D relativistic beam particles drawn via beamPipe!)
      let volMode = 0;
      let volDensityGain = 1.1;
      if (facility === 'tokamak' || facility === 'stellarator') {
        volMode = 2;
        volDensityGain = 1.25;
      } else if (facility === 'rbmk' || facility === 'msr') {
        volMode = showNeutrons ? 3 : 1;
        volDensityGain = 1.15;
      }

      worldRenderer.renderWorld({
        world,
        camera,
        cutawayMode: cutMode,
        cutawayParam: cutRad,
        cutawayCenter: [0, 0],
        showStressXray: Boolean(showFeaStressMesh || showMachineOverlay),
        volMode,
        volDensityGain,
        beamVisualRingRadiusM: 6.0,
        rigidInstances: rigids.instances,
        rigidCount: rigids.count,
        lightMode,
        mainLights,
        emSensor,
        timeS
      });
    },
    dispose() {
      worldRenderer.dispose();
    }
  });
}

// SNCF 242 A 1 Chapelon Steam Locomotive Renderer Adapter (`src/demos/ulgLocomotiveRenderer.js`).
//
// Zero duplicate WebGPU shaders, zero CAD-prop skinning, zero 48B/64B stride mismatches!
// Routes 100% directly to ULG's ONE canonical direct-buffer PBR renderer (`unifiedWorldRenderer.js`)
// consuming the live `SpatialWorld` GPU buffers (64 B UnifiedSolidNode + 80 B UnifiedShellElem +
// ActiveGrid3D IAPWS-97 fluid volume + articulated Walschaerts driving gear).

import { createUnifiedWorldRenderer } from '../runtime/unified/unifiedWorldRenderer.js';
import { UNIFIED_MAT_IDS } from '../runtime/unified/materialClosureBank.js';

export const ULG_LOCOMOTIVE_RENDERER_SCHEMA = 'ulg.unified.locomotive-renderer.v2';
export const LOCOMOTIVE_PBR_MATERIAL_IDS = Object.freeze([
  'Cr2O3_enamel', 'Fe3O4', 'Cu70Zn30', 'Cu', 'Fe97Ni3', 'Fe2O3_enamel',
  'Firebrick', 'Ballast', 'CreosoteOak', 'TungstenFilament', 'C_graphite', 'H2O', 'Concrete'
]);

export function createUlgLocomotiveRenderer(device, canvas) {
  const worldRenderer = createUnifiedWorldRenderer(device, canvas, { maxRigidInstances: 512 });

  return Object.freeze({
    schema: ULG_LOCOMOTIVE_RENDERER_SCHEMA,
    matIds: UNIFIED_MAT_IDS,
    render({
      session,
      camera = { yaw: 0.45, pitch: 0.22, distance: 15.0, target: [-0.5, 2.3, 0] },
      cutawayFrac = 0.72,
      showMaterialOverlay = false,
      lightMode = false,
      mainLights = true,
      timeS = 0
    } = {}) {
      const world = session?.getWorld?.();
      if (!world) return;
      const rigids = session?.getRigidInstances?.() || { instances: null, count: 0 };
      // Map cutawayFrac [0..1] cleanly to a world-space Z slice plane revealing the boiling boiler interior
      const cutawayZ = 1.25 - Math.max(0, Math.min(1, Number(cutawayFrac) || 0)) * 1.45;
      worldRenderer.renderWorld({
        world,
        camera: {
          yaw: camera.yaw ?? 0.45,
          pitch: camera.pitch ?? 0.22,
          distance: camera.distance ?? 15.0,
          target: camera.target || [-0.5, 2.3, 0]
        },
        cutawayMode: cutawayFrac > 0.02 ? 2 : 0,
        cutawayParam: cutawayZ,
        showStressXray: Boolean(showMaterialOverlay),
        volMode: 1, // Live ActiveGrid3D IAPWS water/steam + combustion flame raymarch!
        volDensityGain: 1.35,
        rigidInstances: rigids.instances,
        rigidCount: rigids.count,
        lightMode,
        mainLights,
        timeS
      });
    },
    dispose() {
      worldRenderer.dispose();
    }
  });
}

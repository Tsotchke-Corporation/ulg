/**
 * @file index.js
 * @brief Workshop & Fabrication Application Vertical (`ulg-apps/workshop/`).
 *
 * Imports ONLY `ulg-core` and `ulg-view` (zero imports into `src/runtime/sph/`,
 * `src/visualization/`, or `three`).
 *
 * Supports four physical manufacturing scenarios:
 *   - `forging`   (hot 1350 K BCC iron billet + rigid anvil/hammer IPC contact)
 *   - `quenching` (1250 K incandescent iron immersed in 293 K water bath)
 *   - `casting`   (1850 K molten iron pouring into refractory cavity)
 *   - `machining` (high-speed rigid cutting tool shearing copper/steel stock)
 */

import {
  createCanonicalEshkolMpmOperator,
  compileEskLawModule,
} from '../../ulg-core/operators/canonicalMpmEngine.js';
import {
  IPC_STATUS_BITS,
  computeRigidSystemInvariants,
  createIpcPpfContactOperator,
} from '../../ulg-core/operators/ipcPpfContactGpu.js';
import {
  createImplicitThermalPcgOperator,
} from '../../ulg-core/operators/implicitThermalPcgGpu.js';

import {
  ULG_PHASE_CODES,
  createStandardOpticalDescriptors,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
} from '../../ulg-view/renderContract.js';
import {
  createStudioEngineToggle,
  renderMultiPassFrame,
  summarizeMultiPassStats,
} from '../../ulg-view/browserWebGpuView.js';

export const WORKSHOP_PROCESS_PRESETS = Object.freeze({
  forging: Object.freeze({
    id: 'forging',
    title: 'Hot Die Forging (BCC Iron Billet)',
    workpieceTempK: 1350.0,
    ambientTempK: 300.0,
    toolVelocityMS: [0.0, -2.4, 0.0],
    yieldStressPa: 1.15e8,
    bulkModulusPa: 1.60e11,
    shearModulusPa: 6.80e10,
    thermalCondWMK: 32.0,
    densityKgM3: 7870.0,
    phase: ULG_PHASE_CODES.SOLID,
    materialIndex: 1,
  }),
  quenching: Object.freeze({
    id: 'quenching',
    title: 'Incandescent Iron-Water Thermal Quench',
    workpieceTempK: 1250.0,
    ambientTempK: 293.15,
    toolVelocityMS: [0.0, -0.65, 0.0],
    yieldStressPa: 1.45e8,
    bulkModulusPa: 1.65e11,
    shearModulusPa: 7.40e10,
    thermalCondWMK: 42.0,
    densityKgM3: 7870.0,
    phase: ULG_PHASE_CODES.SOLID,
    materialIndex: 1,
    includeQuenchBath: true,
  }),
  casting: Object.freeze({
    id: 'casting',
    title: 'Molten Metal Gravity Casting (Stefan Latent Heat)',
    workpieceTempK: 1850.0,
    ambientTempK: 340.0,
    toolVelocityMS: [0.15, -1.25, 0.0],
    yieldStressPa: 0.0,
    bulkModulusPa: 8.5e10,
    shearModulusPa: 0.0,
    thermalCondWMK: 35.0,
    densityKgM3: 7020.0,
    phase: ULG_PHASE_CODES.LIQUID,
    materialIndex: 1,
  }),
  machining: Object.freeze({
    id: 'machining',
    title: 'Orthogonal High-Speed Metal Machining',
    workpieceTempK: 315.0,
    ambientTempK: 298.0,
    toolVelocityMS: [-3.8, -0.05, 0.0],
    yieldStressPa: 2.20e8,
    bulkModulusPa: 1.40e11,
    shearModulusPa: 4.80e10,
    thermalCondWMK: 385.0,
    densityKgM3: 8960.0,
    phase: ULG_PHASE_CODES.SOLID,
    materialIndex: 4,
  }),
});

export const WORKSHOP_APP_MANIFEST = Object.freeze({
  id: 'workshop',
  name: 'ULG Fabrication & Multiphysics Workshop',
  version: '2.0.0',
  processes: Object.freeze(Object.keys(WORKSHOP_PROCESS_PRESETS)),
  coreDependencies: Object.freeze([
    'ulg-core/operators/canonicalMpmEngine.js',
    'ulg-core/operators/ipcPpfContactGpu.js',
    'ulg-core/operators/implicitThermalPcgGpu.js',
  ]),
  viewDependencies: Object.freeze([
    'ulg-view/renderContract.js',
    'ulg-view/browserWebGpuView.js',
  ]),
  capabilities: Object.freeze([
    'mpm-elastoplastic-forging',
    'ipc-ppf-rigid-tooling-contact',
    'implicit-thermal-pcg-quenching',
    'stefan-solidification-casting',
    'orthogonal-machining-shear',
    'opt-in-eshkol-sse1-toggle',
  ]),
  zeroLegacySphImports: true,
});

/**
 * Build a physical particle + rigid-tooling scene and read-only `ulg-view` frame
 * descriptor for any of the 4 workshop manufacturing processes.
 */
export function buildWorkshopScene(processId = 'quenching', {
  gridResolution = 4,
  search = '',
  renderPreview = false,
} = {}) {
  if (typeof processId !== 'string' || !Object.hasOwn(WORKSHOP_PROCESS_PRESETS, processId)) {
    throw new RangeError(`[ulg-apps/workshop] Unknown workshop process '${processId}'`);
  }
  const preset = WORKSHOP_PROCESS_PRESETS[processId];
  if (!Number.isFinite(gridResolution) || gridResolution <= 0) {
    throw new RangeError(`[ulg-apps/workshop] gridResolution must be a finite positive number (got ${gridResolution})`);
  }

  const g = Math.max(2, Math.min(8, Math.round(gridResolution)));
  const billetCount = g * g * g;
  const bathCount = preset.includeQuenchBath ? g * g * 2 : 0;
  const totalCount = billetCount + bathCount;

  const positions = new Float32Array(totalCount * 3);
  const velocities = new Float32Array(totalCount * 3);
  const temperatures = new Float32Array(totalCount);
  const phases = new Uint8Array(totalCount);
  const radii = new Float32Array(totalCount);
  const pressures = new Float32Array(totalCount);
  const densities = new Float32Array(totalCount);
  const materialIds = new Uint16Array(totalCount);

  const spacing = 0.14;
  const half = (g - 1) * 0.5;
  const billetRadius = 0.068;
  const bathRadius = 0.074;
  const billetCenterY = preset.includeQuenchBath ? 0.24 : 0.08;
  const billetMinY = billetCenterY - half * spacing;
  const billetMaxY = billetCenterY + half * spacing;
  const bathLayerPitch = spacing * 0.9;
  const bathTopY = Math.min(-0.214, billetMinY - (billetRadius + bathRadius + 0.04));
  const bathBaseY = bathTopY - bathLayerPitch;
  let k = 0;

  /* Workpiece particles */
  for (let ix = 0; ix < g; ix += 1) {
    for (let iy = 0; iy < g; iy += 1) {
      for (let iz = 0; iz < g; iz += 1) {
        positions[k * 3 + 0] = (ix - half) * spacing;
        positions[k * 3 + 1] = (iy - half) * spacing + billetCenterY;
        positions[k * 3 + 2] = (iz - half) * spacing;
        velocities[k * 3 + 0] = preset.toolVelocityMS[0] * 0.15;
        velocities[k * 3 + 1] = preset.toolVelocityMS[1] * 0.15;
        velocities[k * 3 + 2] = preset.toolVelocityMS[2] * 0.15;
        temperatures[k] = preset.workpieceTempK;
        phases[k] = preset.phase;
        radii[k] = billetRadius;
        pressures[k] = 101325.0 + 0.002 * preset.yieldStressPa;
        densities[k] = preset.densityKgM3;
        materialIds[k] = preset.materialIndex;
        k += 1;
      }
    }
  }

  /* Optional liquid water quench bath strictly separated underneath billet */
  if (preset.includeQuenchBath) {
    for (let ix = 0; ix < g; ix += 1) {
      for (let iy = 0; iy < 2; iy += 1) {
        for (let iz = 0; iz < g; iz += 1) {
          positions[k * 3 + 0] = (ix - half) * spacing * 1.45;
          positions[k * 3 + 1] = bathBaseY + iy * bathLayerPitch;
          positions[k * 3 + 2] = (iz - half) * spacing * 1.45;
          velocities[k * 3 + 0] = 0.08 * (ix - half);
          velocities[k * 3 + 1] = 0.12;
          velocities[k * 3 + 2] = 0.08 * (iz - half);
          temperatures[k] = preset.ambientTempK;
          phases[k] = ULG_PHASE_CODES.LIQUID;
          radii[k] = bathRadius;
          pressures[k] = 101325.0;
          densities[k] = 998.0;
          materialIds[k] = 0; /* water-liquid */
          k += 1;
        }
      }
    }
  }

  /* Rigid tooling body descriptor matching ipcPpfContactGpu.js 16-float ABI layout:
   * [x, y, z, radius, vx, vy, vz, invMass, wx, wy, wz, invInertia, 0, 0, 0, mass] */
  const upperHammerY = Math.max(0.55, billetMaxY + billetRadius + 0.12 + 0.04);
  const lowerSupportY = preset.includeQuenchBath ? (bathBaseY - bathRadius) : (billetMinY - billetRadius);
  const lowerAnvilY = Math.min(-0.55, lowerSupportY - 0.20 - 0.04);
  const rigidBodiesF32 = new Float32Array(2 * 16);
  /* Body 0: Upper hammer / cutting tool (dynamic, r = 0.12 m, m = 15 kg) */
  rigidBodiesF32[0] = 0.0; rigidBodiesF32[1] = upperHammerY; rigidBodiesF32[2] = 0.0; rigidBodiesF32[3] = 0.12;
  rigidBodiesF32[4] = preset.toolVelocityMS[0];
  rigidBodiesF32[5] = preset.toolVelocityMS[1];
  rigidBodiesF32[6] = preset.toolVelocityMS[2];
  rigidBodiesF32[7] = 1.0 / 15.0; /* invMass */
  rigidBodiesF32[11] = 4.0;       /* invInertia */
  rigidBodiesF32[15] = 15.0;      /* mass kg */
  /* Body 1: Lower anvil / fixture (static, r = 0.20 m, invMass = 0) */
  rigidBodiesF32[16 + 1] = lowerAnvilY;
  rigidBodiesF32[16 + 3] = 0.20;
  rigidBodiesF32[16 + 7] = 0.0;
  rigidBodiesF32[16 + 15] = 250.0;
  const rigidInvariants = computeRigidSystemInvariants(rigidBodiesF32, 2);

  const boundHalf = Math.max(
    1.0,
    Math.abs(upperHammerY) + 0.2,
    Math.abs(lowerAnvilY) + 0.25,
    half * spacing * 1.45 + 0.2
  );

  const engineToggle = createStudioEngineToggle({ search });
  const viewFrame = createViewFrameDescriptor({
    particleCount: totalCount,
    positions,
    velocities,
    temperatures,
    phases,
    radii,
    pressures,
    densities,
    materialIds,
    opticalDescriptors: createStandardOpticalDescriptors(),
    camera: {
      position: [0.95, 0.48, 1.55],
      target: [0, 0.0, 0],
      up: [0, 1, 0],
      fovYDeg: 45,
      near: 0.05,
      far: 40,
    },
    bounds: { min: [-boundHalf, -boundHalf, -boundHalf], max: [boundHalf, boundHalf, boundHalf] },
    timeS: 0,
    dtS: 1 / 60,
    metadata: {
      sourceApp: `workshop:${processId}`,
      engine: engineToggle.resolveEffectiveEngine(),
      coordinateUnits: 'm',
    },
  });
  const viewValidation = validateViewFrameDescriptor(viewFrame);

  const preview = renderPreview
    ? summarizeMultiPassStats(renderMultiPassFrame(viewFrame, { width: 96, height: 72 }))
    : null;

  return Object.freeze({
    manifest: WORKSHOP_APP_MANIFEST,
    process: preset,
    operatorBindings: Object.freeze({
      mpmOperatorFactory: createCanonicalEshkolMpmOperator,
      eskLawCompiler: compileEskLawModule,
      ipcContactFactory: createIpcPpfContactOperator,
      implicitThermalFactory: createImplicitThermalPcgOperator,
      ipcStatusBits: IPC_STATUS_BITS,
    }),
    engineState: engineToggle.getState(),
    rigidInvariants,
    viewFrame,
    viewValidation,
    preview,
  });
}

export function createWorkshopApp(defaultProcess = 'quenching') {
  return Object.freeze({
    manifest: WORKSHOP_APP_MANIFEST,
    listProcesses: () => Object.values(WORKSHOP_PROCESS_PRESETS),
    buildScene: (processId = defaultProcess, opts = {}) => buildWorkshopScene(processId, opts),
  });
}

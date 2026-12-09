/**
 * @file index.js
 * @brief Multi-Scale Astrophysical & Orbital `sf64` Application Vertical (`ulg-apps/universes-astro/`).
 *
 * Imports ONLY `ulg-core` and `ulg-view` (zero imports into `src/runtime/sph/`,
 * `src/visualization/`, or `three`).
 *
 * Demonstrates ULG 2.0's full-state double-single (`sf64`, 48-53 bit precision)
 * representation (`mpmFullSf64Gpu.js`) resolving a 1 mm local perturbation at
 * 1 AU (`1.495978707e11 m`) where standard float32 loses 7+ orders of magnitude!
 */

import {
  splitF64ToDs,
  packSf64MaterialTable,
  packSf64Particles,
  createMpmFullSf64Operator,
} from '../../ulg-core/operators/mpmFullSf64Gpu.js';
import {
  createScalarPressureMgPcgOperator,
} from '../../ulg-core/operators/scalarPressureMgPcgGpu.js';

import {
  ULG_PHASE_CODES,
  createStandardOpticalDescriptors,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
} from '../../ulg-view/renderContract.js';
import {
  renderMultiPassFrame,
  summarizeMultiPassStats,
} from '../../ulg-view/browserWebGpuView.js';

export const AU_METERS = 1.495978707e11;
export const GM_SUN_M3_S2 = 1.32712440018e20;

export const UNIVERSES_ASTRO_MANIFEST = Object.freeze({
  id: 'universes-astro',
  name: 'ULG Multi-Scale Astrophysical & Orbital sf64 Lab',
  version: '2.0.0',
  coreDependencies: Object.freeze([
    'ulg-core/operators/mpmFullSf64Gpu.js',
    'ulg-core/operators/scalarPressureMgPcgGpu.js',
  ]),
  viewDependencies: Object.freeze([
    'ulg-view/renderContract.js',
    'ulg-view/browserWebGpuView.js',
  ]),
  capabilities: Object.freeze([
    'sf64-1au-plus-1mm-coordinate-preservation',
    'keplerian-orbital-body-cluster',
    'multigrid-poisson-self-gravity',
    'camera-relative-floating-origin-view',
  ]),
  zeroLegacySphImports: true,
});

/**
 * Construct an orbital cluster at 1 AU with millimeter-scale spacing, pack it
 * through `ulg-core`'s real `splitF64ToDs` & `packSf64Particles`, verify exact
 * 1 mm separation recovery in `(hi, lo)` double-single coordinates, and emit
 * a floating-origin read-only `ulg-view` frame descriptor.
 */
export function buildAstroSf64Scene({
  orbitalRadiusM = AU_METERS,
  localPerturbationM = 1.0e-3, /* 1 mm at 1 AU! */
  clusterCount = 24,
  renderPreview = false,
} = {}) {
  if (
    !Number.isFinite(orbitalRadiusM) || orbitalRadiusM <= 0
    || !Number.isFinite(localPerturbationM) || localPerturbationM <= 0
    || !Number.isFinite(clusterCount) || clusterCount <= 0
  ) {
    throw new RangeError(
      '[ulg-apps/universes-astro] orbitalRadiusM, localPerturbationM, and clusterCount must be finite positive numbers'
    );
  }
  const n = Math.max(4, Math.min(256, Math.round(clusterCount)));
  const vCircMS = Math.sqrt(GM_SUN_M3_S2 / orbitalRadiusM);
  const orbitalPeriodDays = (2.0 * Math.PI * orbitalRadiusM) / (vCircMS * 86400.0);

  const particles = [];
  for (let i = 0; i < n; i += 1) {
    const theta = (2.0 * Math.PI * i) / n;
    /* Particle 0 sits at exact orbitalRadiusM; Particle 1 sits at orbitalRadiusM + 1 mm */
    const dx = i === 0 ? 0.0 : (i === 1 ? localPerturbationM : localPerturbationM * (2.0 + 4.0 * Math.cos(theta)));
    const dy = i <= 1 ? 0.0 : localPerturbationM * 3.5 * Math.sin(theta);
    const dz = i <= 1 ? 0.0 : localPerturbationM * 2.0 * Math.sin(2.0 * theta);
    particles.push({
      x: orbitalRadiusM + dx,
      y: dy,
      z: dz,
      vx: -0.02 * Math.sin(theta),
      vy: vCircMS + 0.02 * Math.cos(theta),
      vz: 0.01 * Math.cos(2.0 * theta),
      mass: 2.5e3,
      tempK: i % 5 === 0 ? 920.0 : 278.0,
      vol0: 1.0,
      matId: 0,
    });
  }

  const sf64Materials = packSf64MaterialTable([
    { rho0: 3300.0, kBulk: 6.5e10, gShear: 3.2e10, cp: 840.0, kCond: 2.5, tMelt: 1550.0, dhFus: 4.0e5 },
  ]);
  const sf64Soa = packSf64Particles(particles, n);

  /* Recover exact dx between particle 1 and particle 0 directly from packed sf64 SoA */
  const x0Hi = sf64Soa[0];
  const x0Lo = sf64Soa[n * 4 + 0];
  const x1Hi = sf64Soa[1 * 4 + 0];
  const x1Lo = sf64Soa[(n + 1) * 4 + 0];
  const recoveredDeltaM = (x1Hi - x0Hi) + (x1Lo - x0Lo);
  const f32CollapsedDeltaM = Math.fround(particles[1].x) - Math.fround(particles[0].x);
  const sf64PrecisionErrorM = Math.abs(recoveredDeltaM - localPerturbationM);

  /* Camera-relative floating-origin view frame (scaled so mm cluster is visible at camera) */
  const viewScale = 0.08 / Math.max(1e-6, localPerturbationM);
  const positions = new Float32Array(n * 3);
  const velocities = new Float32Array(n * 3);
  const temperatures = new Float32Array(n);
  const phases = new Uint8Array(n);
  const radii = new Float32Array(n);
  const densities = new Float32Array(n);
  const pressures = new Float32Array(n);
  const materialIds = new Uint16Array(n);

  for (let i = 0; i < n; i += 1) {
    const pxHi = sf64Soa[i * 4 + 0];
    const pxLo = sf64Soa[(n + i) * 4 + 0];
    const pyHi = sf64Soa[i * 4 + 1];
    const pyLo = sf64Soa[(n + i) * 4 + 1];
    const pzHi = sf64Soa[i * 4 + 2];
    const pzLo = sf64Soa[(n + i) * 4 + 2];
    positions[i * 3 + 0] = ((pxHi - x0Hi) + (pxLo - x0Lo)) * viewScale;
    positions[i * 3 + 1] = ((pyHi - 0) + (pyLo - 0)) * viewScale;
    positions[i * 3 + 2] = ((pzHi - 0) + (pzLo - 0)) * viewScale;
    velocities[i * 3 + 0] = particles[i].vx * 12.0;
    velocities[i * 3 + 1] = (particles[i].vy - vCircMS) * 12.0;
    velocities[i * 3 + 2] = particles[i].vz * 12.0;
    temperatures[i] = particles[i].tempK;
    phases[i] = ULG_PHASE_CODES.SOLID;
    radii[i] = 0.075;
    densities[i] = 3300.0;
    pressures[i] = 101325.0;
    materialIds[i] = i % 5 === 0 ? 1 : 2;
  }

  const viewFrame = createViewFrameDescriptor({
    particleCount: n,
    positions,
    velocities,
    temperatures,
    phases,
    radii,
    densities,
    pressures,
    materialIds,
    opticalDescriptors: createStandardOpticalDescriptors(),
    camera: { position: [0.35, 0.45, 2.25], target: [0.15, 0, 0], up: [0, 1, 0], fovYDeg: 45, near: 0.05, far: 50 },
    metadata: { sourceApp: 'universes-astro', engine: 'mpm-full-sf64-floating-origin' },
  });

  const preview = renderPreview
    ? summarizeMultiPassStats(renderMultiPassFrame(viewFrame, { width: 96, height: 72 }))
    : null;

  return Object.freeze({
    manifest: UNIVERSES_ASTRO_MANIFEST,
    orbitalMetrics: Object.freeze({
      orbitalRadiusM,
      orbitalVelocityMS: vCircMS,
      orbitalPeriodDays,
      targetPerturbationM: localPerturbationM,
      recoveredDeltaM,
      sf64PrecisionErrorM,
      f32CollapsedDeltaM,
      sf64OriginDsX: splitF64ToDs(orbitalRadiusM),
    }),
    sf64Buffers: Object.freeze({
      materialFloatCount: sf64Materials.length,
      particleSoaFloatCount: sf64Soa.length,
    }),
    operatorBindings: Object.freeze({
      mpmFullSf64Factory: createMpmFullSf64Operator,
      pressureMgPcgFactory: createScalarPressureMgPcgOperator,
      splitF64ToDs,
    }),
    viewFrame,
    viewValidation: validateViewFrameDescriptor(viewFrame),
    preview,
  });
}

export function createUniversesAstroApp() {
  return Object.freeze({
    manifest: UNIVERSES_ASTRO_MANIFEST,
    buildScene: buildAstroSf64Scene,
  });
}

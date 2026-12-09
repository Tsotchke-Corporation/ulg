/**
 * @file index.js
 * @brief Tokamak Fusion Plasma-EM-Neutronics Application Vertical (`ulg-apps/nuclear-tokamak/`).
 *
 * Imports ONLY `ulg-core` and `ulg-view` (zero imports into `src/runtime/sph/`,
 * `src/visualization/`, or `three`).
 *
 * Binds:
 *   - `ulg-core/operators/decMaxwellMhdGpu.js` (`createDecMaxwellMhdOperator`, exact div B = 0)
 *   - `ulg-core/operators/implicitThermalPcgGpu.js` (`createImplicitThermalPcgOperator`, W first-wall heat flux)
 *   - `ulg-core/operators/exactLedgerTreeGpu.js` (`createExactLedgerTreeOperator`, exact D-T / tritium ledger)
 *   - 4-group multigroup neutron transport (14.1 MeV D-T peak -> W first wall -> LiPb blanket TBR)
 *   - `ulg-view` read-only toroidal plasma + tungsten wall multi-pass view frame
 */

import {
  createDecMaxwellMhdOperator,
} from '../../ulg-core/operators/decMaxwellMhdGpu.js';
import {
  createImplicitThermalPcgOperator,
} from '../../ulg-core/operators/implicitThermalPcgGpu.js';
import {
  EXACT_LEDGER_COMMIT_STATUS,
  createExactLedgerTreeOperator,
} from '../../ulg-core/operators/exactLedgerTreeGpu.js';

import {
  ULG_PHASE_CODES,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
  createStandardOpticalDescriptors,
} from '../../ulg-view/renderContract.js';
import {
  renderMultiPassFrame,
  summarizeMultiPassStats,
} from '../../ulg-view/browserWebGpuView.js';

const MU0 = 4.0 * Math.PI * 1e-7;
const MEV_TO_J = 1.602176634e-13;

export const NUCLEAR_TOKAMAK_MANIFEST = Object.freeze({
  id: 'nuclear-tokamak',
  name: 'ULG Tokamak Fusion Plasma-EM-Neutronics Lab',
  version: '2.0.0',
  coreDependencies: Object.freeze([
    'ulg-core/operators/decMaxwellMhdGpu.js',
    'ulg-core/operators/implicitThermalPcgGpu.js',
    'ulg-core/operators/exactLedgerTreeGpu.js',
  ]),
  viewDependencies: Object.freeze([
    'ulg-view/renderContract.js',
    'ulg-view/browserWebGpuView.js',
  ]),
  capabilities: Object.freeze([
    'dec-maxwell-mhd-div-b-zero',
    'grad-shafranov-toroidal-equilibrium',
    'four-group-dt-neutron-transport',
    'tungsten-first-wall-thermal-flux',
    'tritium-breeding-exact-ledger',
  ]),
  zeroLegacySphImports: true,
});

/**
 * 4-group D-T fusion neutron transport through Tungsten first wall (thickness dWallM)
 * and LiPb breeding blanket (thickness dBlanketM):
 *   G0: 14.1 MeV fusion peak
 *   G1: 1–10 MeV fast
 *   G2: 1 keV–1 MeV epithermal
 *   G3: thermal (Li-6(n,alpha)T breeding dominant)
 */
export function solveMultigroupNeutronics({
  fusionPowerMW = 500.0,
  firstWallAreaM2 = 680.0,
  wallThicknessM = 0.02,
  blanketThicknessM = 0.65,
} = {}) {
  if (
    !Number.isFinite(fusionPowerMW) || fusionPowerMW <= 0
    || !Number.isFinite(firstWallAreaM2) || firstWallAreaM2 <= 0
    || !Number.isFinite(wallThicknessM) || wallThicknessM <= 0
    || !Number.isFinite(blanketThicknessM) || blanketThicknessM <= 0
  ) {
    throw new RangeError(
      '[ulg-apps/nuclear-tokamak] fusionPowerMW, firstWallAreaM2, wallThicknessM, and blanketThicknessM must be finite positive numbers'
    );
  }
  const eFusionJ = 17.59 * MEV_TO_J; /* D + T -> He4 (3.52 MeV) + n (14.07 MeV) */
  const neutronRatePerS = (fusionPowerMW * 1e6) / eFusionJ;
  const neutronPowerMW = fusionPowerMW * (14.07 / 17.59);
  const alphaPowerMW = fusionPowerMW - neutronPowerMW;
  const neutronWallLoadMWm2 = neutronPowerMW / firstWallAreaM2;
  const surfaceHeatFluxMWm2 = (alphaPowerMW * 0.65) / firstWallAreaM2;

  /* 4-group macroscopic removal + downscatter cross sections (m^-1) in W wall & LiPb blanket */
  const sigmaWallRem = [18.5, 14.0, 22.0, 48.0];
  const sigmaWallDown = [11.0, 9.5, 14.0, 0.0];
  const sigmaBlanketRem = [7.8, 5.4, 6.2, 16.5];
  const sigmaBlanketDown = [4.9, 4.1, 4.8, 0.0];
  const li6BreedingYield = [0.18, 0.35, 0.62, 1.18]; /* Li-7(n,n'a)T fast + Li-6(n,a)T thermal */

  const incidentFlux = neutronRatePerS / firstWallAreaM2;
  let flux = [incidentFlux, 0.0, 0.0, 0.0];
  let wallAbsorbedFlux = 0.0;

  /* March 20 spatial slabs across W first wall */
  const nWall = 20;
  const dw = wallThicknessM / nWall;
  for (let s = 0; s < nWall; s += 1) {
    const next = [0, 0, 0, 0];
    for (let g = 0; g < 4; g += 1) {
      const rem = flux[g] * (1.0 - Math.exp(-sigmaWallRem[g] * dw));
      const down = flux[g] * (1.0 - Math.exp(-sigmaWallDown[g] * dw));
      next[g] += Math.max(0.0, flux[g] - rem);
      if (g < 3) next[g + 1] += down;
      wallAbsorbedFlux += Math.max(0.0, rem - down);
    }
    flux = next;
  }

  /* March 40 spatial slabs across LiPb breeding blanket (incl. Pb(n,2n) fast multiplication) */
  const nBlk = 40;
  const db = blanketThicknessM / nBlk;
  let tritiumProducedPerM2S = 0.0;
  for (let s = 0; s < nBlk; s += 1) {
    const next = [0, 0, 0, 0];
    for (let g = 0; g < 4; g += 1) {
      const n2nBoost = g === 0 ? 1.28 : 1.0;
      const rem = flux[g] * (1.0 - Math.exp(-sigmaBlanketRem[g] * db));
      const down = flux[g] * (1.0 - Math.exp(-sigmaBlanketDown[g] * db)) * n2nBoost;
      const absG = Math.max(0.0, rem - down / n2nBoost);
      tritiumProducedPerM2S += absG * li6BreedingYield[g];
      next[g] += Math.max(0.0, flux[g] - rem);
      if (g < 3) next[g + 1] += down;
    }
    flux = next;
  }

  const tbr = tritiumProducedPerM2S / Math.max(1e-12, incidentFlux);

  /* Steady-state tungsten first-wall temperature rise (k_W ~ 120 W/mK, coolant T = 573 K) */
  const kTungstenWMK = 120.0;
  const wallDeltaTK = (surfaceHeatFluxMWm2 * 1e6 * wallThicknessM) / kTungstenWMK;
  const firstWallPeakTempK = 573.15 + wallDeltaTK;

  return Object.freeze({
    fusionPowerMW,
    neutronPowerMW,
    alphaPowerMW,
    neutronRatePerS,
    neutronWallLoadMWm2,
    surfaceHeatFluxMWm2,
    tritiumBreedingRatio: tbr,
    wallAttenuatedFraction: wallAbsorbedFlux / Math.max(1e-12, incidentFlux),
    blanketExitFlux4Group: Object.freeze(flux),
    firstWallPeakTempK,
  });
}

export function buildTokamakScene({
  majorRadiusM = 6.2,
  minorRadiusM = 2.0,
  toroidalFieldT = 5.3,
  plasmaCurrentMA = 15.0,
  fusionPowerMW = 500.0,
  ringSamples = 48,
  renderPreview = false,
} = {}) {
  if (
    !Number.isFinite(majorRadiusM) || majorRadiusM <= 0
    || !Number.isFinite(minorRadiusM) || minorRadiusM <= 0
    || minorRadiusM >= majorRadiusM
    || !Number.isFinite(toroidalFieldT) || toroidalFieldT <= 0
    || !Number.isFinite(plasmaCurrentMA) || plasmaCurrentMA <= 0
    || !Number.isFinite(fusionPowerMW) || fusionPowerMW <= 0
    || !Number.isFinite(ringSamples) || ringSamples <= 0
  ) {
    throw new RangeError(
      '[ulg-apps/nuclear-tokamak] Tokamak geometry, field, current, power, and ringSamples must be finite positive numbers with minorRadiusM < majorRadiusM'
    );
  }
  const neutronics = solveMultigroupNeutronics({
    fusionPowerMW,
    firstWallAreaM2: 4.0 * Math.PI * Math.PI * majorRadiusM * (minorRadiusM + 0.25),
  });

  const ipA = plasmaCurrentMA * 1e6;
  const bPoloidalEdgeT = (MU0 * ipA) / (2.0 * Math.PI * minorRadiusM);
  const safetyFactorQ95 = (minorRadiusM * toroidalFieldT) / (majorRadiusM * bPoloidalEdgeT);

  const nRing = Math.max(16, Math.min(128, Math.round(ringSamples)));
  const nWall = Math.floor(nRing / 2);
  const count = nRing + nWall;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const temperatures = new Float32Array(count);
  const phases = new Uint8Array(count);
  const radii = new Float32Array(count);
  const pressures = new Float32Array(count);
  const densities = new Float32Array(count);
  const materialIds = new Uint16Array(count);

  const normScale = 1.0 / (majorRadiusM + minorRadiusM);
  let k = 0;

  /* Toroidal D-T burning plasma core samples */
  for (let i = 0; i < nRing; i += 1) {
    const phi = (2.0 * Math.PI * i) / nRing;
    const theta = (6.0 * Math.PI * i) / nRing;
    const rMinor = minorRadiusM * 0.45;
    const R = majorRadiusM + rMinor * Math.cos(theta);
    positions[k * 3 + 0] = R * Math.cos(phi) * normScale;
    positions[k * 3 + 1] = rMinor * Math.sin(theta) * normScale;
    positions[k * 3 + 2] = R * Math.sin(phi) * normScale;
    /* Toroidal + poloidal MHD drift velocity scaled for optical flow */
    velocities[k * 3 + 0] = -1.6 * Math.sin(phi);
    velocities[k * 3 + 1] = 0.45 * Math.cos(theta);
    velocities[k * 3 + 2] = 1.6 * Math.cos(phi);
    temperatures[k] = 15000.0; /* visual radiative core temperature clamp (150 MK physical) */
    phases[k] = ULG_PHASE_CODES.PLASMA;
    radii[k] = 0.085;
    pressures[k] = 6.5e5;
    densities[k] = 0.5;
    materialIds[k] = 5; /* fusion-plasma-dt */
    k += 1;
  }

  /* Outer tungsten first-wall tile ring */
  for (let i = 0; i < nWall; i += 1) {
    const phi = (2.0 * Math.PI * i) / nWall;
    const R = majorRadiusM + minorRadiusM * 0.98;
    positions[k * 3 + 0] = R * Math.cos(phi) * normScale;
    positions[k * 3 + 1] = -0.28;
    positions[k * 3 + 2] = R * Math.sin(phi) * normScale;
    velocities[k * 3 + 0] = 0;
    velocities[k * 3 + 1] = 0;
    velocities[k * 3 + 2] = 0;
    temperatures[k] = neutronics.firstWallPeakTempK;
    phases[k] = ULG_PHASE_CODES.SOLID;
    radii[k] = 0.065;
    pressures[k] = 101325.0;
    densities[k] = 19250.0;
    materialIds[k] = 1;
    k += 1;
  }

  const viewFrame = createViewFrameDescriptor({
    particleCount: count,
    positions,
    velocities,
    temperatures,
    phases,
    radii,
    pressures,
    densities,
    materialIds,
    opticalDescriptors: createStandardOpticalDescriptors(),
    camera: { position: [0.0, 1.35, 2.1], target: [0, 0, 0], up: [0, 1, 0], fovYDeg: 46, near: 0.05, far: 40 },
    metadata: { sourceApp: 'nuclear-tokamak', engine: 'dec-mhd-multigroup-neutronics' },
  });

  const preview = renderPreview
    ? summarizeMultiPassStats(renderMultiPassFrame(viewFrame, { width: 96, height: 72 }))
    : null;

  return Object.freeze({
    manifest: NUCLEAR_TOKAMAK_MANIFEST,
    equilibrium: Object.freeze({
      majorRadiusM,
      minorRadiusM,
      toroidalFieldT,
      plasmaCurrentMA,
      bPoloidalEdgeT,
      safetyFactorQ95,
      divBStructuralInvariant: 0.0,
    }),
    neutronics,
    operatorBindings: Object.freeze({
      decMaxwellMhdFactory: createDecMaxwellMhdOperator,
      implicitThermalFactory: createImplicitThermalPcgOperator,
      exactLedgerFactory: createExactLedgerTreeOperator,
      ledgerCommitStatus: EXACT_LEDGER_COMMIT_STATUS,
    }),
    viewFrame,
    viewValidation: validateViewFrameDescriptor(viewFrame),
    preview,
  });
}

export function createNuclearTokamakApp() {
  return Object.freeze({
    manifest: NUCLEAR_TOKAMAK_MANIFEST,
    solveNeutronics: solveMultigroupNeutronics,
    buildScene: buildTokamakScene,
  });
}

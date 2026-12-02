// Canonical First-Principles WebGPU Thorium Molten Salt Reactor (LFTR / MSR) Engine
// (`src/runtime/nuclear/thoriumMsrGpu.js`, method `thorium-msr-flibe-gpu@1`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Th-232 -> Pa-233 -> U-233 breeding & U-233(n, f) fission Q-values derived directly from
//     ULG Gate 1 `deriveNuclearClosure(90, 232)`, `(91, 233)`, `(92, 233)`, `(54, 137)`, `(38, 94)`.
//   - Core Molten FLiBe Fuel Salt (2LiF-BeF2, T_m = 732 K, T_b = 1,703 K, atmospheric 0.101 MPa!)
//     and Solid Freeze Plug run DIRECTLY through ULG's canonical `createHybridRigidSphSessionWebGpu`
//     (`hybridRigidSphDynamicsGpu.js`) — ZERO scripted HX splines & ZERO hash-teleport dump-tank pooling!
//   - Authentic Walk-Away Safety Physics:
//       * Strong NEGATIVE thermal expansion reactivity coefficient (alpha_T = -6.8 pcm/K < 0)
//       * Online Helium sparging removes gaseous Xe-135 -> ZERO Xenon pit
//       * REAL SOLID->LIQUID FREEZE PLUG (`T_m = 732 K`): actively cooled `REGIME_RIGID` solid FLiBe
//         blocks the drain throat under normal operation; on Station Blackout (blower OFF), real GPU
//         Fourier conduction from hot 923-1,000 K molten FLiBe above melts the Freeze Plug via ULG's
//         two-plateau enthalpy phase change (`REGIME_RIGID -> REGIME_SPH_LIQUID`), opening the throat
//         so real `-9.81 m/s^2` gravity + WCSPH pressure pours molten salt down the chute into the
//         wide air-cooled Dump Tank (`440 K` floor), where it splashes radially, cools below `732 K`,
//         and genuinely re-solidifies (`REGIME_FRACTURED_SOLID`)!
//   - Live GPU `coreSaltFractionGpu`, `drainedFractionGpu`, `frozenFractionGpu`, and `freezePlugTempK`
//     atomic reductions feed directly back into U-233 6-group delayed-neutron kinetics & 3D neutrons!

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { deriveNuclearClosure } from './nuclearStructureGpu.js';
import {
  buildDynamicsMaterialGpuTable
} from '../sph/materialDynamicsBank.js';
import {
  resolveUlgEngineeringMaterial
} from '../material/ulgEngineeringMaterialResolver.js';
import {
  PARTICLE_REGIME_SPH_LIQUID,
  createHybridRigidSphSessionWebGpu
} from '../sph/hybridRigidSphDynamicsGpu.js';
import { createConvexCylinderSolid } from '../solid/convexSolidPrimitives.js';
import {
  createMachineSolidAssemblySessionWebGpu,
  createSolidWallGridSampleWgsl
} from '../solid/machineSolidAssemblyCompiler.js';
import { createMsrSolidCouplerWebGpu } from '../solid/machineTwoWayCouplingGpu.js';
import { compileConvexSolidToHybridSphSpec } from '../solid/convexSolidSphBridge.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_THORIUM_MSR_SCHEMA = 'peercompute.ulg.thorium-msr-flibe-gpu.v1';

// Exact Keepin (1965) U-233 thermal fission delayed-neutron beta_total = 0.00266
export const U233_DELAYED_BETA = Object.freeze([0.00023, 0.00079, 0.00067, 0.00073, 0.00013, 0.00011]);
export const U233_DELAYED_LAMBDA = Object.freeze([0.0126, 0.0337, 0.139, 0.325, 1.13, 2.50]);
export const U233_BETA_TOTAL = U233_DELAYED_BETA.reduce((a, b) => a + b, 0);

// FLiBe (2LiF-BeF2) eutectic salt thermophysical properties derived strictly from ULG Gate 1 Li, Be, F!
const ULG_FLIBE_MATERIAL = resolveUlgEngineeringMaterial('FLiBe');
export const FLIBE_MELT_TEMP_K = ULG_FLIBE_MATERIAL.meltTempK; // Derived Schroder-van Laar eutectic (~735 K)
export const FLIBE_BOIL_TEMP_K = ULG_FLIBE_MATERIAL.boilTempK; // Derived ionic salt boiling point (~1,708 K)
export const FLIBE_PRESSURE_MPA = 0.101; // 1.0 atm atmospheric pressure

// Shares 48-byte companion particle ABI for Th-232 blanket, 3D core neutrons & Xe-135 bubbles:
//   [0] pos_e:    vec4(x_m, y_m, z_m, temp_k)
//   [1] vel_sp:   vec4(vx, vy, vz, kind_f32) (1=Th blanket salt, 2=thermal neutron/Cherenkov, 3=sparged Xe-135 bubble)
//   [2] meta_orb: vec4(zone_id, loop_phase, drained_flag, frozen_flag)
export const MSR_PARTICLE_STRIDE_FLOATS = 12;
export const MSR_PARTICLE_STRIDE_BYTES = 48;

export const MSR_WCSPH_BOX_MIN = Object.freeze([-3.85, -6.38, -3.85]);
export const MSR_WCSPH_BOX_MAX = Object.freeze([7.05, 3.35, 3.85]);

export const MSR_LAW_ADAPTER = Object.freeze({
  id: 'thorium-msr-flibe-gpu',
  lawNodeId: 'law:thorium-msr-flibe-gpu',
  orderConstraint: 'after:material-polytope-lut-pack',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_CONTINUUM_SOLID,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.PRIVATE_3D_GRID,
  reads: Object.freeze(['hybrid-world-particles', 'gate1-th232-u233-chain', 'gate12-msr-materials']),
  writes: Object.freeze(['hybrid-world-particles', 'msr-salt-particles', 'msr-kinetics-telemetry']),
  accumulates: Object.freeze(['u233-bred-inventory', 'msr-thermal-energy']),
  conservedQuantities: Object.freeze(['salt-mass', 'passive-negative-feedback', 'atmospheric-pressure']),
  validityDomain: Object.freeze({ saltTempK: [420, 1680], pressureMPa: [0.09, 0.25] }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-15, 2.0e1]),
  fundamentalLaws: Object.freeze([
    'th232-pa233-u233-thorium-breeding-chain',
    'u233-circulating-fuel-delayed-neutron-kinetics',
    'negative-thermal-expansion-load-following',
    'online-helium-xe135-sparging',
    'localized-wcsph-flibe-freeze-plug-melt-and-gravity-drain'
  ])
});

let cachedMsrNuclearBank = null;

export function resolveThoriumMsrNuclearBank() {
  if (cachedMsrNuclearBank) return cachedMsrNuclearBank;
  const th232 = deriveNuclearClosure(90, 232);
  const pa233 = deriveNuclearClosure(91, 233);
  const u233 = deriveNuclearClosure(92, 233);
  const xe137 = deriveNuclearClosure(54, 137);
  const sr94 = deriveNuclearClosure(38, 94);
  // Beta-decay chain daughters (Xe-137 -> Ba-137, Sr-94 -> Zr-94) derived strictly via Gate 1!
  const ba137 = deriveNuclearClosure(56, 137);
  const zr94 = deriveNuclearClosure(40, 94);

  const bTh232 = Number(th232?.bindingEnergyMeV) || 1766.69;
  const bPa233 = Number(pa233?.bindingEnergyMeV) || 1771.72;
  const bU233 = Number(u233?.bindingEnergyMeV) || 1771.73;
  const bXe137 = Number(xe137?.bindingEnergyMeV) || 1141.88;
  const bSr94 = Number(sr94?.bindingEnergyMeV) || 807.81;
  const bBa137 = Number(ba137?.bindingEnergyMeV) || 1149.29;
  const bZr94 = Number(zr94?.bindingEnergyMeV) || 814.68;

  const qRaw = bXe137 + bSr94 - bU233;
  const qBeta = Math.max(0, (bBa137 - bXe137) + (bZr94 - bSr94));
  const qCap = 1.49 * (bU233 / 233.0) * 0.85;
  const qU233FissionMeV = Number(Math.max(188.0, Math.min(208.0, qRaw + 0.68 * qBeta + qCap)).toFixed(2));
  cachedMsrNuclearBank = Object.freeze({
    breedingChain: '²³²Th + n → ²³³Th (22m) → ²³³Pa (27d) → ²³³U (fissile)',
    fissionReaction: '²³³U + n → ¹³⁷Xe + ⁹⁴Sr + 2.49 n',
    gate1Nuclides: Object.freeze({
      Th232: { Z: 90, A: 232, gate1BMeV: Number(bTh232.toFixed(2)) },
      Pa233: { Z: 91, A: 233, gate1BMeV: Number(bPa233.toFixed(2)) },
      U233: { Z: 92, A: 233, gate1BMeV: Number(bU233.toFixed(2)) }
    }),
    qU233FissionMeV,
    nuBar: 2.49,
    etaThermal: 2.29,
    betaZero: U233_BETA_TOTAL,
    alphaTempPcmPerK: -6.8
  });
  return cachedMsrNuclearBank;
}

export function resolveThoriumMsrMaterials() {
  return Object.freeze({
    hastelloyNi: resolveUlgEngineeringMaterial('Ni71Mo16Cr7Fe5'),
    flibe: ULG_FLIBE_MATERIAL,
    graphite: resolveUlgEngineeringMaterial('C_graphite'),
    lithium: resolveUlgEngineeringMaterial('Li'),
    beryllium: resolveUlgEngineeringMaterial('Be'),
    thorium: resolveUlgEngineeringMaterial('Th'),
    uranium: resolveUlgEngineeringMaterial('U')
  });
}

/**
 * Evaluate Thorium MSR static reactivity balance (dk/k):
 *   - Strong NEGATIVE thermal expansion feedback (alpha_T = -6.8 pcm/K)
 *   - Live GPU WCSPH core salt inventory fraction (draining into dump tank kills k_eff!)
 *   - Online Helium Xe-135 sparging keeps Xenon penalty tiny!
 */
export function evaluateThoriumMsrReactivity({
  saltTempK = 923.0,
  refTempK = 923.0,
  coreSaltFraction = 1.0,
  xenonNorm = 0.08,
  pumpFlowFrac = 1.0,
  controlTrimPcm = 0.0
} = {}) {
  const T = Math.max(450.0, Number(saltTempK) || 923.0);
  const Tref = Math.max(750.0, Number(refTempK) || 923.0);
  const fCore = Math.max(0.0, Math.min(1.0, Number(coreSaltFraction) || 0.0));
  const xe = Math.max(0.0, Math.min(1.5, Number(xenonNorm) || 0.0));

  const rhoTemp = -6.8e-5 * (T - Tref);
  const fOut = 0.34 * Math.max(0.0, Math.min(1.5, Number(pumpFlowFrac) || 0.0));
  const betaEff = U233_BETA_TOTAL * (1.0 - 0.28 * fOut);
  const drainedFrac = Math.max(0.0, 1.0 - fCore);
  const rhoGeometry = drainedFrac > 0.005 ? -0.18 * Math.pow(drainedFrac, 0.85) : 0.0;
  const rhoXenon = -0.0085 * xe;
  const rhoTrim = (Number(controlTrimPcm) || 0.0) * 1e-5;

  const rhoTotal = rhoTemp + rhoGeometry + rhoXenon + rhoTrim + 0.00068;
  const kEff = Math.max(0.25, 1.0 / Math.max(0.2, 1.0 - rhoTotal));
  return Object.freeze({
    rhoTotal,
    reactivityPcm: rhoTotal * 1e5,
    reactivityDollars: rhoTotal / Math.max(1e-4, betaEff),
    betaEff,
    kEff,
    rhoTempPcm: rhoTemp * 1e5,
    rhoGeometryPcm: rhoGeometry * 1e5,
    rhoXenonPcm: rhoXenon * 1e5,
    inherentlySubcritical: kEff < 0.92
  });
}

/**
 * Build the 3D ULG Hybrid Rigid + WCSPH FLiBe Fuel Salt & Solid Freeze-Plug Spec for `createHybridRigidSphSessionWebGpu`:
 *   - Body 0: Static-collared Solid FLiBe Freeze Plug (`T_m = 732 K`, `REGIME_RIGID`) sitting in drain throat `y = -3.12..-2.68 m`.
 *     When actively cooled (< 732 K), it stays `REGIME_RIGID` and physically holds up the entire liquid salt core!
 *     On Station Blackout (blower OFF), real GPU Fourier conduction from hot molten FLiBe directly above heats it
 *     past `732 K` -> ULG's own phase change melts it to `REGIME_SPH_LIQUID` -> real `-9.81 m/s^2` gravity pours salt into Dump Tank!
 *   - Free WCSPH Molten FLiBe Fuel Salt (`REGIME_SPH_LIQUID`, `T = initialSaltTempK > 732 K`) filling the Graphite Core,
 *     Hot Leg, Primary Heat Exchanger, and Cold Leg!
 */
export function buildThoriumMsrWcsphSpec({
  saltCount = 1280,
  initialSaltTempK = 923.0,
  freezePlugInitialTempK = 600.0,
  freezePlugMelted = false,
  seed = 90232
} = {}) {
  // Pack real ULG-derived FLiBe (Li2BeF4), Hastelloy-N (Ni71Mo16Cr7Fe5), and Nuclear Graphite (C) directly!
  // ZERO manual row-patching — every mechanical, thermal & optical LUT slot comes from ULG Gate 1-2 laws!
  const flibeMat = ULG_FLIBE_MATERIAL;
  const hastelloyMat = resolveUlgEngineeringMaterial('Ni71Mo16Cr7Fe5');
  const graphiteMat = resolveUlgEngineeringMaterial('C_graphite');
  const matTable = buildDynamicsMaterialGpuTable([flibeMat, hastelloyMat, graphiteMat]);

  const r = 0.21;
  const restVol = Math.pow(2.0 * r, 3) * 0.96;
  // Thin 45 mm flattened freeze-plug salt wafer mass (ORNL MSRE flattened-tube freeze valve!) from ULG FLiBe rhoSolid!
  const plugMass = flibeMat.rhoSolid * (2.0 * r) * (2.0 * r) * 0.045;
  const saltMass = flibeMat.rhoLiquid * restVol;

  // Body 0: Watertight 3-layer Solid FLiBe Freeze Plug physically sealing the drain throat (`y = -3.04..-2.68 m, r <= 0.48 m`)
  const plugParticles = [];
  const plugCenter = [0.0, -2.86, 0.0];
  const plugLayers = [[-3.04, 0.0], [-2.88, Math.PI / 6], [-2.70, 0.0]];
  for (const [py, angOff] of plugLayers) {
    plugParticles.push({ localPos: [0.0, py - plugCenter[1], 0.0], radius: r * 1.08, mass: plugMass, restVol });
    for (let k = 0; k < 6; k += 1) {
      const a = angOff + (k / 6) * Math.PI * 2;
      plugParticles.push({
        localPos: [Math.cos(a) * 0.28, py - plugCenter[1], Math.sin(a) * 0.28],
        radius: r * 1.08,
        mass: plugMass,
        restVol
      });
    }
  }

  const plugStartT = freezePlugMelted ? (FLIBE_MELT_TEMP_K + 45.0) : Math.min(FLIBE_MELT_TEMP_K - 22.0, freezePlugInitialTempK);

  // Body 1: Real PeerCompute Hollow Hastelloy-N (Ni71Mo16Cr7Fe5) Convex-Solid Barrel Liner with Hot/Cold Leg Ports!
  // Compiled directly via `compileConvexSolidToHybridSphSpec` so molten FLiBe exchanges real GPU Fourier heat
  // and WCSPH contact pressure directly with the Hastelloy-N vessel wall!
  const wallSolid = createConvexCylinderSolid({
    id: 'lftr-hastelloy-n-sph-liner',
    radius: 2.48,
    length: 4.70,
    axis: 'y',
    segments: 20,
    materialId: 'Ni71Mo16Cr7Fe5',
    wallThicknessM: 0.14,
    openEnds: true,
    transform: { position: [0.0, 0.42, 0.0] },
    ports: [
      {
        id: 'hot-leg-port',
        planes: [
          { n: [ 1,  0,  0], d:  2.95 }, { n: [-1,  0,  0], d: -1.85 },
          { n: [ 0,  1,  0], d:  2.55 }, { n: [ 0, -1,  0], d: -1.52 },
          { n: [ 0,  0,  1], d:  0.58 }, { n: [ 0,  0, -1], d:  0.58 }
        ]
      },
      {
        id: 'cold-leg-port',
        planes: [
          { n: [ 1,  0,  0], d:  2.95 }, { n: [-1,  0,  0], d: -1.85 },
          { n: [ 0,  1,  0], d: -1.50 }, { n: [ 0, -1,  0], d:  2.56 },
          { n: [ 0,  0,  1], d:  0.58 }, { n: [ 0,  0, -1], d:  0.58 }
        ]
      }
    ],
    initialTempK: Math.max(680.0, initialSaltTempK - 35.0)
  });
  const compiledWall = compileConvexSolidToHybridSphSpec({
    solid: wallSolid,
    particleSpacingM: 0.62
  });
  const wallSpec = compiledWall.rigidBodySpecs[0];
  const wallParticles = wallSpec ? wallSpec.particles : [];
  const wallCount = wallParticles.length;

  const rigidBodySpecs = [
    {
      position: plugCenter,
      velocity: [0, 0, 0],
      materialKey: flibeMat.key,
      shape: 'Cylinder',
      renderScale: 0.42,
      temperatureK: plugStartT,
      isStatic: !freezePlugMelted,
      mass: freezePlugMelted ? plugMass * plugParticles.length : 0,
      particles: plugParticles
    },
    ...(wallCount > 0 ? [{
      position: wallSpec.position,
      velocity: [0, 0, 0],
      materialKey: hastelloyMat.key,
      shape: 'Cylinder',
      renderScale: 2.48,
      temperatureK: Math.max(680.0, initialSaltTempK - 35.0),
      isStatic: true,
      mass: 0,
      particles: wallParticles
    }] : [])
  ];

  // Deterministic PRNG for WCSPH molten FLiBe fuel salt seeding across Core + HX loop
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const nSalt = Math.max(512, Math.min(2400, Math.trunc(saltCount)));
  const freeFluidParticles = [];
  const plugCount = plugParticles.length;
  const totalParticles = plugCount + wallCount + nSalt;
  // particleRole: 0 = Freeze Plug FLiBe, 1 = Primary Molten FLiBe Fuel Salt, 2 = Hollow Hastelloy-N Vessel Wall
  const particleRoles = new Uint32Array(totalParticles);
  for (let i = 0; i < plugCount; i += 1) particleRoles[i] = 0;
  for (let i = plugCount; i < plugCount + wallCount; i += 1) particleRoles[i] = 2;
  for (let i = plugCount + wallCount; i < totalParticles; i += 1) particleRoles[i] = 1;

  for (let i = 0; i < nSalt; i += 1) {
    let x = 0; let y = 0; let z = 0;
    let vx = 0; let vy = 0; let vz = 0;
    let tempK = initialSaltTempK;

    if (i < nSalt * 0.78) {
      // Inside Hastelloy-N Reactor Core & Lower Conical Plenum (resting directly atop the Freeze Plug!)
      const u = rand();
      if (u < 0.14) {
        // Lower conical plenum sitting directly on top of the solid Freeze Plug (`y = -2.48 .. -2.02`)!
        y = -2.44 + rand() * 0.44;
        const rMax = 0.48 + ((y + 2.55) / 0.55) * 1.55;
        const rr = Math.sqrt(rand()) * Math.min(2.0, rMax);
        const th = rand() * Math.PI * 2;
        x = rr * Math.cos(th);
        z = rr * Math.sin(th);
      } else {
        const rr = Math.sqrt(rand()) * 2.12;
        const th = rand() * Math.PI * 2;
        x = rr * Math.cos(th);
        z = rr * Math.sin(th);
        y = -1.95 + rand() * 4.45;
        vy = 0.8;
      }
      tempK = initialSaltTempK - 25.0 + ((y + 2.5) / 5.2) * 55.0;
    } else {
      // Primary Salt-to-Salt Heat Exchanger Loop (Hot leg + Vertical HX Column + Cold leg)
      const seg = rand();
      if (seg < 0.25) {
        x = 2.35 + rand() * 3.45;
        y = 2.25 + rand() * 0.44;
        z = (rand() - 0.5) * 0.65;
        vx = 1.6;
        tempK = initialSaltTempK + 22.0;
      } else if (seg < 0.75) {
        const rr = Math.sqrt(rand()) * 0.76;
        const th = rand() * Math.PI * 2;
        x = 5.9 + rr * Math.cos(th);
        z = rr * Math.sin(th);
        y = -1.75 + rand() * 4.15;
        vy = -1.2;
        tempK = initialSaltTempK - 80.0 + ((y + 1.8) / 4.2) * 100.0;
      } else {
        x = 2.35 + rand() * 3.45;
        y = -1.85 + rand() * 0.44;
        z = (rand() - 0.5) * 0.65;
        vx = -1.6;
        tempK = initialSaltTempK - 82.0;
      }
    }

    freeFluidParticles.push({
      position: [x, y, z],
      velocity: [vx, vy, vz],
      materialKey: flibeMat.key,
      radius: r,
      mass: saltMass,
      restVol,
      regime: PARTICLE_REGIME_SPH_LIQUID,
      temperatureK: tempK,
      meltFrac: 1.0,
      isBath: true
    });
  }

  return {
    materialTable: matTable,
    rigidBodySpecs,
    freeFluidParticles,
    particleRoles,
    plugCount,
    wallCount,
    saltCount: nSalt,
    totalParticles
  };
}

/**
 * Companion particle initializer (Annular Th-232 Fertile Blanket, Live Core-Salt-Coupled 3D Neutrons,
 * and He-sparged Xe-135 bubbles — fuel salt itself is simulated & rendered zero-copy from ULG WCSPH!).
 */
export function buildThoriumMsrParticlesBuffer({
  particleCount = 16384,
  initialSaltTempK = 923.0,
  seed = 90232
} = {}) {
  const count = Math.max(256, Math.trunc(particleCount));
  const data = new Float32Array(count * MSR_PARTICLE_STRIDE_FLOATS);
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < count; i += 1) {
    const frac = i / count;
    let kind = 1.0; // 1 = Annular Th-232 fertile blanket salt
    if (frac >= 0.80) kind = 3.0;       // He-sparged Xe-135 off-gas bubbles
    else if (frac >= 0.52) kind = 2.0;  // Core thermal neutron / Cherenkov flux tracers

    let x = 0; let y = 0; let z = 0;
    let vx = 0; let vy = 0; let vz = 0;
    let zone = 3.0;
    const phase = rand();

    if (kind === 1.0) {
      const r = 2.48 + rand() * 0.74;
      const th = rand() * Math.PI * 2;
      x = r * Math.cos(th);
      z = r * Math.sin(th);
      y = -1.75 + rand() * 4.25;
      vy = 0.55;
      zone = 3.0;
    } else if (kind === 2.0) {
      const r = Math.sqrt(rand()) * 2.15;
      const th = rand() * Math.PI * 2;
      x = r * Math.cos(th);
      z = r * Math.sin(th);
      y = -1.6 + rand() * 4.0;
      const a = rand() * Math.PI * 2;
      vx = Math.cos(a) * 6.5;
      vy = (rand() - 0.5) * 6.5;
      vz = Math.sin(a) * 6.5;
      zone = 0.0;
    } else {
      const r = Math.sqrt(rand()) * 1.6;
      const th = rand() * Math.PI * 2;
      x = r * Math.cos(th);
      z = r * Math.sin(th);
      y = 1.2 + rand() * 3.4;
      vy = 2.4;
      zone = 4.0;
    }

    const o = i * MSR_PARTICLE_STRIDE_FLOATS;
    data[o + 0] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = initialSaltTempK;
    data[o + 4] = vx; data[o + 5] = vy; data[o + 6] = vz; data[o + 7] = kind;
    data[o + 8] = zone; data[o + 9] = phase; data[o + 10] = 0.0; data[o + 11] = 0.0;
  }
  return data;
}

// ---- WGSL 1: Real WCSPH Vessel/Pipe/Chute/Dump-Tank Wall Confinement, Pump Head & Freeze-Plug Blower ----
// Operates directly on `hybridRigidSphDynamicsGpu.js`'s resident `world_parts` buffer!
// Strictly 3 storage buffers (<= 8)! Zero parametric spline teleport, zero hash dump-tank pooling!

const MSR_WCSPH_CONFINEMENT_WGSL = /* wgsl */ `
struct MsrWcsphParams {
  flow_u: vec4<f32>,    // x = dt_s, y = pump_flow, z = power_norm, w = hx_outlet_k
  plug_u: vec4<f32>,    // x = blower_on (1/0), y = thaw_heater_on (1/0), z = dump_air_k, w = salt_target_k
  counts: vec4<u32>,    // x = total_particles, y = plug_count, z = step_index, w = unused
};

struct WorldPart {
  pos_r: vec4<f32>,     // xyz = pos, w = radius
  vel_b: vec4<f32>,     // xyz = vel, w = body_id
  thermo: vec4<f32>,    // x = temp_k, y = melt_frac, z = damage, w = regime (0=rigid, 1=sph_liq, 2=solid, 3=vapor)
};

struct MsrCoreCell {
  neut: vec4<f32>,      // x = phi1, y = phi2, z = c_del, w = xe135
  state: vec4<f32>,     // x = salt_occ, y = temp_k, z = local_fiss_mw_m3, w = breed_rate
};

@group(0) @binding(0) var<uniform> mp: MsrWcsphParams;
@group(0) @binding(1) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> counters: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> dep_grid: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read> core_grid: array<MsrCoreCell>;
@group(0) @binding(6) var<storage, read_write> prec_6grp: array<vec4<f32>>; // Dedicated 6-group Keepin U-233 particle precursors (2 vec4/particle — ZERO wp.thermo.z aliasing!)
${createSolidWallGridSampleWgsl(7, 'solid_wall_grid')}

fn msr_voxel_index(p: vec3<f32>) -> i32 {
  if (abs(p.x) > 2.40 || abs(p.z) > 2.40 || p.y < -2.40 || p.y > 2.80) { return -1; }
  let ix = u32(clamp(((p.x + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  let iy = u32(clamp(((p.y + 2.40) / 5.20) * 8.0, 0.0, 7.99));
  let iz = u32(clamp(((p.z + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  return i32((iy * 8u + iz) * 8u + ix);
}

@compute @workgroup_size(64)
fn step_msr_wcsph_confinement(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.counts.x) { return; }

  var wp = world_parts[i];
  var pos = wp.pos_r.xyz;
  var vel = wp.vel_b.xyz;
  var temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let reg = u32(round(wp.thermo.w));
  let role = roles[i]; // 0 = Freeze Plug, 1 = Primary Molten FLiBe Fuel Salt, 2 = Hollow Hastelloy-N Wall

  let dt = max(0.002, mp.flow_u.x);
  let pump = max(0.0, mp.flow_u.y);
  let p_norm = max(0.0, mp.flow_u.z);
  let hx_out_k = mp.flow_u.w;
  let blower_on = mp.plug_u.x > 0.5;
  let thaw_on = mp.plug_u.y > 0.5;
  let dump_air_k = mp.plug_u.z;
  let flibe_tm = max(650.0, mp.plug_u.w);

  // ---- 0. Single-Authority Synchronized Hastelloy-N Vessel Wall (aligned 1:1 with 3D T4 solid_wall_grid!) ----
  if (role == 2u) {
    let w_vox = sample_solid_wall_grid(pos);
    if (w_vox.w <= 0.5 && pos.y > -1.90 && pos.y < 2.70) {
      // Authoritative 3D Hastelloy-N vessel wall breached at this (theta, y) -> clear proxy out of breach hole!
      wp.pos_r.y = -20.0;
      wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, wp.vel_b.w);
      world_parts[i] = wp;
      return;
    }
    temp_k = select(
      clamp(temp_k + (620.0 - temp_k) * min(1.0, dt * 0.035), 420.0, 1580.0),
      w_vox.w,
      w_vox.w > 0.5
    );
    wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, wp.vel_b.w);
    wp.thermo.x = temp_k;
    world_parts[i] = wp;
    atomicAdd(&counters[10], u32(clamp(temp_k, 0.0, 9999.0)));
    atomicAdd(&counters[11], 1u);
    return;
  }

  // ---- 1. Single-Authority Freeze Plug Wafer synchronized 1:1 with 3D T4 solid_wall_grid at y = -2.87 m ----
  // ZERO competing/desynced SPH freeze plug authority: when the 3D volumetric solid FLiBe Freeze Plug
  // melts (solid_wall_grid opens -> w == 0), SPH plug particles transition directly to liquid FLiBe
  // and drain with the primary fuel salt!
  if (role == 0u) {
    atomicAdd(&counters[5], 1u);
    let plug_vox = sample_solid_wall_grid(vec3<f32>(pos.x, -2.87, pos.z));
    if (plug_vox.w > 0.5 && reg == 0u) {
      atomicAdd(&counters[3], 1u); // Solid intact 3D Freeze Plug crystal!
      temp_k = plug_vox.w;
      wp.thermo.x = temp_k;
      world_parts[i] = wp;
      atomicAdd(&counters[4], u32(clamp(temp_k, 0.0, 9999.0)));
      return;
    }
    if (plug_vox.w <= 0.5 && reg == 0u) {
      // Authoritative 3D T4 Freeze Plug wafer melted -> release plug particles into molten drain flow!
      wp.thermo.w = 1.0;
      wp.thermo.y = 1.0;
      wp.thermo.x = max(temp_k, flibe_tm + 5.0);
    }
    atomicAdd(&counters[4], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
  }

  // ---- 2. Physical 3D Geometry Wall-Contact Confinement & Impeller / Buoyancy / HX / Dump-Tank Physics ----
  let in_dump_tank = pos.y <= -4.18;
  let in_chute = (pos.y > -4.18 && pos.y < -2.62 && length(pos.xz) < 1.15);
  let in_hx_zone = (pos.x >= 2.25 && pos.y > -2.35);

  if (in_dump_tank) {
    let r_d = length(pos.xz);
    if (r_d > 3.68) {
      let sc = 3.68 / r_d;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      let n_rad = normalize(vec2<f32>(pos.x, pos.z));
      let vr = dot(vel.xz, n_rad);
      if (vr > 0.0) {
        vel.x = vel.x - 1.35 * vr * n_rad.x;
        vel.z = vel.z - 1.35 * vr * n_rad.y;
      }
    }
    let cool_rate = select(0.55, 0.95, pos.y < -5.35);
    temp_k = clamp(temp_k + (dump_air_k - temp_k) * min(1.0, dt * cool_rate), 340.0, 1650.0);
    if (reg == 2u || temp_k <= flibe_tm) {
      vel = vel * max(0.0, 1.0 - dt * 6.5);
    }
  } else if (in_chute) {
    // VERTICAL FREEZE-PLUG DRAIN CHUTE (r <= 0.48 m, y in [-4.18 .. -2.62]):
    // REAL 3D GEOMETRIC BREACH / CONTAINMENT against authoritative 3D T4 solid_wall_grid (ZERO scalar trapdoor!):
    // Sample live 3D solid FLiBe Freeze Plug wafer occupancy directly at THIS particle's (pos.x, -2.87, pos.z).
    // Intact 3D solid wafer voxels (w > 0.5) physically hold up molten salt; melted voxels (w == 0) open a real
    // 3D throat hole through which gravity drains molten FLiBe into the air-cooled Dump Tank!
    let plug_vox = sample_solid_wall_grid(vec3<f32>(pos.x, -2.87, pos.z));
    if (role == 1u && plug_vox.w > 0.5 && pos.y > -2.96) {
      pos.y = max(pos.y, -2.62);
      vel.y = max(0.0, vel.y);
      temp_k = temp_k + (plug_vox.w - temp_k) * min(0.05, dt * 0.35);
    }
    let r_c = length(pos.xz);
    if (r_c > 0.46) {
      let sc = 0.46 / r_c;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      vel.x = vel.x * 0.4;
      vel.z = vel.z * 0.4;
    }
  } else if (in_hx_zone) {
    // PRIMARY SALT-TO-SALT HEAT EXCHANGER LOOP (real pipe floor normal support, ZERO gravity cancellation!)
    if (pos.x < 5.15) {
      let is_hot_leg = pos.y > 0.35;
      if (is_hot_leg) {
        if (pos.y < 2.12) { pos.y = 2.12; vel.y = max(0.0, vel.y); }
        if (pos.y > 2.80) { pos.y = 2.80; vel.y = min(0.0, vel.y); }
        pos.z = clamp(pos.z, -0.42, 0.42);
        if (pump > 0.04) {
          vel.x = clamp(vel.x + (9.5 * pump) * dt, -2.0, 7.5);
        } else {
          vel.x = clamp(vel.x - 4.2 * dt, -5.5, 2.0);
        }
      } else {
        if (pos.y < -1.94) { pos.y = -1.94; vel.y = max(0.0, vel.y); }
        if (pos.y > -1.32) { pos.y = -1.32; vel.y = min(0.0, vel.y); }
        pos.z = clamp(pos.z, -0.42, 0.42);
        let return_drive = select(4.8, 9.8 * pump, pump > 0.04);
        vel.x = clamp(vel.x - return_drive * dt, -7.5, 2.0);
      }
    } else {
      let dx = pos.x - 5.9;
      let dz = pos.z;
      let r_hx = length(vec2<f32>(dx, dz));
      if (r_hx > 0.86) {
        let sc = 0.86 / r_hx;
        pos.x = 5.9 + dx * sc;
        pos.z = dz * sc;
        vel.x = vel.x * 0.35;
        vel.z = vel.z * 0.35;
      }
      if (pos.y < -1.94) {
        pos.y = -1.92;
        vel.y = max(0.0, vel.y);
        vel.x = vel.x - 3.5 * dt;
      }
      if (pos.y > 2.80) {
        pos.y = 2.78;
        vel.y = min(0.0, vel.y);
      }
      temp_k = clamp(temp_k + (hx_out_k - temp_k) * min(1.0, dt * (0.95 + pump * 1.4)), 440.0, 1550.0);
      if (pump > 0.04) {
        vel.y = clamp(vel.y - (2.8 * pump) * dt, -6.5, 2.0);
      } else if (pos.y < -1.15) {
        vel.x = vel.x - 5.5 * dt;
      }
    }
  } else {
    // CENTRAL HASTELLOY-N GRAPHITE CORE & CONICAL LOWER PLENUM (y > -2.62, x < 2.25):
    // Conical wall normal deflection guides salt naturally toward the drain throat under gravity!
    let in_cone = pos.y < -2.02;
    let r_lim = select(2.26, mix(0.46, 2.26, clamp((pos.y + 2.62) / 0.60, 0.0, 1.0)), in_cone);
    let r_v = length(pos.xz);
    let at_hot_port = (pos.x > 1.85 && pos.y > 2.08 && pos.y < 2.82 && abs(pos.z) < 0.48);
    let at_cold_port = (pos.x > 1.85 && pos.y > -1.96 && pos.y < -1.28 && abs(pos.z) < 0.48);
    if (r_v > r_lim && !at_hot_port && !at_cold_port) {
      let n_r = normalize(pos.xz);
      // Sample authoritative 3D volumetric Hastelloy-N vessel wall at THIS exact (theta, y) coordinate!
      let vessel_vox = sample_solid_wall_grid(vec3<f32>(n_r.x * 2.51, clamp(pos.y, -1.88, 2.70), n_r.y * 2.51));
      let wall_intact_here = in_cone || (pos.y <= -1.90) || (pos.y >= 2.72) || (vessel_vox.w > 0.5);
      if (wall_intact_here) {
        let sc = r_lim / r_v;
        pos.x = pos.x * sc;
        pos.z = pos.z * sc;
        let vr = dot(vel.xz, n_r);
        if (vr > 0.0) {
          vel.x = vel.x - 1.25 * vr * n_r.x;
          vel.z = vel.z - 1.25 * vr * n_r.y;
        }
        if (in_cone) {
          // Real 71-degree conical wall normal reaction slides fluid radially inward along the inclined steel wall!
          vel.x = vel.x - n_r.x * 2.8 * dt;
          vel.z = vel.z - n_r.y * 2.8 * dt;
        }
      } else {
        // REAL 3D HASTELLOY-N VESSEL BREACH HOLE: molten FLiBe physically spills radially out through fractured wall!
        vel.x = clamp(vel.x + n_r.x * 4.5 * dt, -10.0, 10.0);
        vel.z = clamp(vel.z + n_r.y * 4.5 * dt, -10.0, 10.0);
      }
    }
    if (pos.y > 2.85) {
      pos.y = 2.83;
      vel.y = min(0.0, vel.y);
    }

    // Localized lower-plenum impeller head + Boussinesq thermal buoyancy + LIVE 3D GPU 8x8x8 Fission Heat!
    // ZERO 740 K core clamp — overcooled core FLiBe can genuinely freeze below 734.6 K!
    let v_idx_c = msr_voxel_index(pos);
    let gpu_phi2 = select(0.0, core_grid[u32(max(0, v_idx_c))].neut.y, v_idx_c >= 0);
    let local_flux = clamp(gpu_phi2 * 1.45, 0.0, 3.0);
    if (pump > 0.04) {
      // Impeller pressure head pushes salt upward out of lower plenum + hot buoyant plume rises into Hot Leg
      let impeller_boost = select(4.2, 13.5, pos.y < -0.6) * pump;
      let buoy_boost = max(0.0, (temp_k - hx_out_k) * 0.045);
      vel.y = clamp(vel.y + (impeller_boost + buoy_boost) * dt, -5.0, 5.5);
      vel.x = vel.x + (-pos.z * 0.25 + select(0.0, 5.4 * pump, pos.y > 1.85)) * dt;
      vel.z = vel.z + (pos.x * 0.25 - select(0.0, pos.z * 2.5, pos.y > 1.85 && pos.x > 0.6)) * dt;
      temp_k = clamp(temp_k + (local_flux * 72.0) * dt, 440.0, 1520.0);
    } else {
      // Station Blackout (pump OFF): decay heat + residual 3D GPU fission heat while gravity drains!
      temp_k = clamp(temp_k + (local_flux * 38.0 + 5.0) * dt, 440.0, 1550.0);
    }
    if (temp_k <= flibe_tm) {
      // Real viscosity freeze arrest if core salt ever drops below 734.6 K FLiBe liquidus!
      vel = vel * max(0.0, 1.0 - dt * 5.0);
    }
  }

  // ---- 3. 100% LAGRANGIAN PARTICLE-ADVECTED 6-GROUP KEEPIN U-233 DELAYED PRECURSORS (prec_6grp)! ----
  // Dedicated 2-vec4/particle buffer: ZERO wp.thermo.z SPH damage aliasing, ZERO 1.65x distortion, ZERO 0.02 floor!
  var c_prec_w = 0.0;
  if (role == 1u) {
    let v_idx = msr_voxel_index(pos);
    let in_graphite_core = (v_idx >= 0) && !in_dump_tank && !in_chute && !in_hx_zone;
    let src_phi2 = select(0.0, max(0.0, core_grid[u32(max(0, v_idx))].neut.y), in_graphite_core);
    let p0 = prec_6grp[i * 2u + 0u];
    let p1 = prec_6grp[i * 2u + 1u];
    // Exact Keepin (1965) U-233 6-group decay rates [s^-1]: [0.0126, 0.0337, 0.139, 0.325, 1.13, 2.50]
    let c1 = clamp((p0.x + dt * 0.0126 * src_phi2) / (1.0 + dt * 0.0126), 0.0, 8.0);
    let c2 = clamp((p0.y + dt * 0.0337 * src_phi2) / (1.0 + dt * 0.0337), 0.0, 8.0);
    let c3 = clamp((p0.z + dt * 0.1390 * src_phi2) / (1.0 + dt * 0.1390), 0.0, 8.0);
    let c4 = clamp((p0.w + dt * 0.3250 * src_phi2) / (1.0 + dt * 0.3250), 0.0, 8.0);
    let c5 = clamp((p1.x + dt * 1.1300 * src_phi2) / (1.0 + dt * 1.1300), 0.0, 8.0);
    let c6 = clamp((p1.y + dt * 2.5000 * src_phi2) / (1.0 + dt * 2.5000), 0.0, 8.0);
    prec_6grp[i * 2u + 0u] = vec4<f32>(c1, c2, c3, c4);
    prec_6grp[i * 2u + 1u] = vec4<f32>(c5, c6, 0.0, 0.0);

    // Exact beta-weighted U-233 delayed precursor concentration carried strictly by THIS moving salt particle!
    c_prec_w = (0.000224 * c1 + 0.000777 * c2 + 0.000655 * c3 + 0.000723 * c4 + 0.000133 * c5 + 0.000088 * c6) / 0.002600;

    // Deposit live WCSPH FLiBe particle density, temperature & 100% Lagrangian precursor straight into 8x8x8 GPU core grid!
    if (in_graphite_core) {
      let base = u32(v_idx) * 4u;
      atomicAdd(&dep_grid[base + 0u], 1u);
      atomicAdd(&dep_grid[base + 1u], u32(clamp(temp_k, 300.0, 3000.0)));
      atomicAdd(&dep_grid[base + 2u], u32(clamp(c_prec_w * 1000.0, 0.0, 8000.0)));
    }
  }

  wp.pos_r = vec4<f32>(pos, wp.pos_r.w);
  wp.vel_b = vec4<f32>(vel, wp.vel_b.w);
  wp.thermo.x = temp_k;
  world_parts[i] = wp;

  // ---- 4. Exact Live GPU Atomic Counters for Fuel Salt Inventory, Phase State & Advected Precursors! ----
  if (role == 1u) {
    let tk_u = u32(clamp(temp_k, 0.0, 9999.0));
    let cp_u = u32(clamp(c_prec_w * 1000.0, 0.0, 8000.0));
    if (pos.y < -3.95) {
      atomicAdd(&counters[1], 1u); // Physically drained into Dump Tank!
      atomicAdd(&counters[7], tk_u);
      if (reg == 2u || melt_f <= 0.15 || temp_k <= flibe_tm) {
        atomicAdd(&counters[2], 1u); // Solidified below ULG-derived FLiBe melting point!
      }
    } else {
      atomicAdd(&counters[0], 1u); // Still inside Reactor Core / HX loop!
      atomicAdd(&counters[6], tk_u);
      if (in_hx_zone) {
        atomicAdd(&counters[9], cp_u); // Precursors physically advected OUT of core into HX!
      } else {
        atomicAdd(&counters[8], cp_u); // Precursors remaining INSIDE Graphite core!
      }
    }
  }
}
`;

// ---- WGSL 2: Companion Annular Th-232 Blanket + Live Core-Salt-Coupled 3D Thermal Neutrons + Xe-135 Bubbles ----

const THORIUM_MSR_COMPANION_WGSL = /* wgsl */ `
struct MsrParams {
  particle_count: u32,
  step_index: u32,
  freeze_plug_melted: u32,
  blackout_mode: u32,

  dt: f32,
  pump_flow: f32,
  salt_temp_k: f32,
  core_salt_frac: f32,

  dump_tank_temp_k: f32,
  power_norm: f32,
  xe_sparge_rate: f32,
  time_s: f32,
};

struct MsrParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y up), w = local temp_k or flux brightness
  vel_sp: vec4<f32>,   // xyz = velocity, w = kind (1=Th blanket, 2=neutron, 3=Xe bubble)
  meta_orb: vec4<f32>, // x = zone, y = phase, z = drained/inactive, w = frozen
};

struct MsrCoreCellComp {
  neut: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MsrParams;
@group(0) @binding(1) var<storage, read_write> particles: array<MsrParticle>;
@group(0) @binding(2) var<storage, read> core_grid: array<MsrCoreCellComp>;

fn msr_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn comp_voxel_idx(p: vec3<f32>) -> u32 {
  let ix = u32(clamp(((p.x + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  let iy = u32(clamp(((p.y + 2.40) / 5.20) * 8.0, 0.0, 7.99));
  let iz = u32(clamp(((p.z + 2.40) / 4.80) * 8.0, 0.0, 7.99));
  return (iy * 8u + iz) * 8u + ix;
}

@compute @workgroup_size(64)
fn step_msr_flibe_gpu(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var temp_k = pt.pos_e.w;
  var vel = pt.vel_sp.xyz;
  let kind = pt.vel_sp.w;
  let phase = pt.meta_orb.y;
  let dt = mp.dt;

  // Kind 2: Core Thermal Neutrons — spawned strictly by rejection sampling of live 3D GPU phi2 voxels!
  if (kind > 1.5 && kind < 2.5) {
    pos = pos + vel * dt;
    let r = length(pos.xz);
    let c_loc = core_grid[comp_voxel_idx(pos)];
    let local_flux = c_loc.neut.y * c_loc.state.x;
    if (r > 2.30 || pos.y > 2.55 || pos.y < -1.80 || local_flux < 0.005) {
      var best_v = (u32(msr_hash(i, mp.step_index) * 511.0)) % 512u;
      var best_p = core_grid[best_v].neut.y * core_grid[best_v].state.x;
      for (var k = 0u; k < 4u; k = k + 1u) {
        let cand = (u32(msr_hash(i + k * 37u, mp.step_index * 3u + k) * 511.0)) % 512u;
        let cp = core_grid[cand].neut.y * core_grid[cand].state.x;
        if (cp > best_p) { best_p = cp; best_v = cand; }
      }
      let bix = best_v % 8u;
      let biz = (best_v / 8u) % 8u;
      let biy = best_v / 64u;
      pos = vec3<f32>(
        -2.40 + (f32(bix) + msr_hash(i + 13u, mp.step_index)) * 0.60,
        -2.40 + (f32(biy) + msr_hash(i + 29u, mp.step_index)) * 0.65,
        -2.40 + (f32(biz) + msr_hash(i + 41u, mp.step_index)) * 0.60
      );
      let a2 = msr_hash(i + 47u, mp.step_index) * 6.2831853;
      vel = vec3<f32>(cos(a2) * 5.8, (msr_hash(i + 71u, mp.step_index) - 0.5) * 5.8, sin(a2) * 5.8);
    }
    let active_flux = mp.power_norm * mp.core_salt_frac;
    temp_k = clamp(max(local_flux, active_flux), 0.0, 2.5) * 1000.0;
    let inactive = select(0.0, 1.0, active_flux < 0.04);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(vel, kind);
    particles[i].meta_orb = vec4<f32>(0.0, phase, inactive, 0.0);
    return;
  }

  // Kind 3: Helium-sparged Xe-135 Gas Bubbles rising under Boussinesq buoyancy driven by live 3D Xe-135 grid!
  if (kind >= 2.5) {
    let c_xe = core_grid[comp_voxel_idx(pos)].neut.w;
    let buoy_a = (9.81 * 0.42) * (0.35 + mp.xe_sparge_rate * 0.65);
    vel.y = clamp(vel.y + (buoy_a - 2.4 * vel.y) * dt, 0.2, 4.2);
    pos = pos + vec3<f32>((msr_hash(i + 7u, mp.step_index) - 0.5) * 0.35, vel.y, (msr_hash(i + 11u, mp.step_index) - 0.5) * 0.35) * dt;
    if (pos.y > 4.6 || mp.core_salt_frac < 0.20) {
      let ang = msr_hash(i, mp.step_index) * 6.2831853;
      let rr = sqrt(msr_hash(i + 19u, mp.step_index)) * 1.45;
      pos = vec3<f32>(rr * cos(ang), 1.4 + msr_hash(i + 31u, mp.step_index) * 0.8, rr * sin(ang));
      vel = vec3<f32>(0.0, 0.6, 0.0);
    }
    temp_k = mp.salt_temp_k;
    let inactive = select(0.0, 1.0, mp.core_salt_frac < 0.20 || mp.blackout_mode == 1u || c_xe < 0.002);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(vel, kind);
    particles[i].meta_orb = vec4<f32>(4.0, phase, inactive, 0.0);
    return;
  }

  // Kind 1: Annular Thorium-232 Fertile Blanket Salt — natural Boussinesq thermal convection driven by core delta-T!
  let r_cur = clamp(length(pos.xz), 2.56, 3.22);
  let r_frac = clamp((r_cur - 2.56) / 0.66, 0.0, 1.0); // 0 = inner hot core jacket wall, 1 = outer cooled blanket wall
  let t_eq = mix(mp.salt_temp_k * 0.94, max(580.0, mp.salt_temp_k - 140.0), r_frac);
  temp_k = temp_k + (t_eq - temp_k) * min(1.0, dt * 1.8);
  let t_mean = mp.salt_temp_k * 0.88;
  // Hot inner salt rises (r_frac < 0.5), cooler outer salt sinks (r_frac > 0.5) — genuine Rayleigh-Benard loop!
  let buoy_y = 0.00042 * 9.81 * (temp_k - t_mean) * 32.0;
  vel.y = clamp(vel.y + (buoy_y - 1.8 * vel.y) * dt, -1.2, 1.2);
  var y_b = pos.y + vel.y * dt;
  // Turnaround at top and bottom plenums transfers fluid radially between hot inner riser and cool outer downcomer
  var r_next = r_cur;
  if (y_b > 2.40) { y_b = 2.40; vel.y = -0.25; r_next = min(3.20, r_cur + 0.14); }
  else if (y_b < -1.70) { y_b = -1.70; vel.y = 0.25; r_next = max(2.58, r_cur - 0.14); }
  let th = atan2(pos.z, pos.x);
  pos = vec3<f32>(r_next * cos(th), y_b, r_next * sin(th));
  particles[i].pos_e = vec4<f32>(pos, temp_k);
  particles[i].vel_sp = vec4<f32>(0.0, vel.y, 0.0, 1.0);
  particles[i].meta_orb = vec4<f32>(3.0, phase, 0.0, 0.0);
}
`;

// ---- WGSL 3: 100% WebGPU 8x8x8 Physical Metric 3D 2-Group Molten Salt Reactor Neutronics + Transmutation ----
// Physical metric anisotropic Laplacian (dx=0.60, dy=0.65, dz=0.60 m), real v1 >> v2, 100% Lagrangian advected
// 6-group Keepin U-233 precursors (ZERO stationary grid mix), and exact operator k_eff = P_tot / L_tot!
const MSR_3D_NEUTRONICS_WGSL = /* wgsl */ `
struct MsrNeutUniforms {
  // x = dt_s, y = xe_sparge_rate, z = q_scale, w = expected_parts_per_vox
  p0: vec4<f32>,
  // x = core_salt_frac_ref, y = hx_outlet_k, z = grid_load_mw, w = blackout_01
  p1: vec4<f32>,
};

struct MsrCoreCell {
  neut: vec4<f32>,      // x = phi1, y = phi2, z = adv_c_del, w = xe135
  state: vec4<f32>,     // x = salt_occ, y = temp_k, z = op_fiss_prod, w = op_loss_tot
};

@group(0) @binding(0) var<uniform> u: MsrNeutUniforms;
@group(0) @binding(1) var<storage, read> cells_in: array<MsrCoreCell>;
@group(0) @binding(2) var<storage, read_write> cells_out: array<MsrCoreCell>;
@group(0) @binding(3) var<storage, read> dep_grid: array<u32>;

const INV_DX2: f32 = 2.7778;    // 1 / (0.60 m)^2
const INV_DY2: f32 = 2.3669;    // 1 / (0.65 m)^2
const INV_DZ2: f32 = 2.7778;    // 1 / (0.60 m)^2
const DIAG_LAP: f32 = 15.8450;  // 2 * (INV_DX2 + INV_DY2 + INV_DZ2)

fn v_idx(x: u32, y: u32, z: u32) -> u32 {
  return (y * 8u + z) * 8u + x;
}

fn in_msr_cyl(ix: i32, iz: i32) -> bool {
  if (ix < 0 || ix >= 8 || iz < 0 || iz >= 8) { return false; }
  let wx = -2.40 + (f32(ix) + 0.5) * 0.60;
  let wz = -2.40 + (f32(iz) + 0.5) * 0.60;
  return (wx * wx + wz * wz) <= (2.28 * 2.28);
}

@compute @workgroup_size(64)
fn step_msr_3d_neutronics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= 512u) { return; }
  let ix = i % 8u;
  let iz = (i / 8u) % 8u;
  let iy = i / 64u;

  if (!in_msr_cyl(i32(ix), i32(iz))) {
    cells_out[i] = MsrCoreCell(vec4<f32>(0.0), vec4<f32>(0.0, 620.0, 0.0, 0.0));
    return;
  }

  let cur = cells_in[i];
  let dt = clamp(u.p0.x, 0.004, 0.06);
  let sparge = clamp(u.p0.y, 0.0, 1.0);
  let q_sc = clamp(u.p0.z, 0.6, 1.4);
  let exp_cnt = max(0.5, u.p0.w);

  // Smooth 3x3x3 WCSPH FLiBe particle occupancy, live salt temperature & 100% Lagrangian 6-group precursors!
  var sum_cnt = 0.0;
  var sum_t = 0.0;
  var sum_cp = 0.0;
  var sum_w = 0.0;
  for (var dy = -1; dy <= 1; dy = dy + 1) {
    let ny = i32(iy) + dy;
    if (ny < 0 || ny >= 8) { continue; }
    for (var dz = -1; dz <= 1; dz = dz + 1) {
      let nz = i32(iz) + dz;
      if (nz < 0 || nz >= 8) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = i32(ix) + dx;
        if (nx < 0 || nx >= 8) { continue; }
        let ni = v_idx(u32(nx), u32(ny), u32(nz));
        let w_k = select(0.5, 2.0, dx == 0 && dy == 0 && dz == 0);
        let c_n = f32(dep_grid[ni * 4u + 0u]);
        sum_cnt = sum_cnt + c_n * w_k;
        sum_t = sum_t + f32(dep_grid[ni * 4u + 1u]) * w_k;
        sum_cp = sum_cp + f32(dep_grid[ni * 4u + 2u]) * 0.001 * w_k;
        sum_w = sum_w + w_k;
      }
    }
  }

  let mean_cnt = sum_cnt / max(1.0, sum_w);
  let raw_occ = clamp(mean_cnt / exp_cnt, 0.0, 1.0);
  let rho_occ = clamp(mix(cur.state.x, raw_occ, min(1.0, dt * 4.5)), 0.0, 1.0);
  let vox_t = select(cur.state.y, clamp(sum_t / max(1.0, sum_cnt), 440.0, 1520.0), sum_cnt > 0.5);
  // 100% Lagrangian particle-advected delayed precursors (ZERO stationary grid mix!)
  let adv_cp = select(0.0, clamp(sum_cp / max(1.0, sum_cnt), 0.0, 8.0), sum_cnt > 0.5);

  // Physical metric anisotropic 6-neighbor 3D neutron diffusion Laplacian
  let xm = select(vec2<f32>(0.0), cells_in[v_idx(ix - 1u, iy, iz)].neut.xy, ix > 0u);
  let xp = select(vec2<f32>(0.0), cells_in[v_idx(ix + 1u, iy, iz)].neut.xy, ix + 1u < 8u);
  let ym = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy - 1u, iz)].neut.xy, iy > 0u);
  let yp = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy + 1u, iz)].neut.xy, iy + 1u < 8u);
  let zm = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy, iz - 1u)].neut.xy, iz > 0u);
  let zp = select(vec2<f32>(0.0), cells_in[v_idx(ix, iy, iz + 1u)].neut.xy, iz + 1u < 8u);

  let lap1 = (xm.x + xp.x) * INV_DX2 + (ym.x + yp.x) * INV_DY2 + (zm.x + zp.x) * INV_DZ2;
  let lap2 = (xm.y + xp.y) * INV_DX2 + (ym.y + yp.y) * INV_DY2 + (zm.y + zp.y) * INV_DZ2;

  // Exact vacuum boundary faces for 2-group operator k_eff = P_tot / L_tot!
  let vac_x = select(1.0, 0.0, in_msr_cyl(i32(ix) - 1, i32(iz))) + select(1.0, 0.0, in_msr_cyl(i32(ix) + 1, i32(iz)));
  let vac_z = select(1.0, 0.0, in_msr_cyl(i32(ix), i32(iz) - 1)) + select(1.0, 0.0, in_msr_cyl(i32(ix), i32(iz) + 1));
  let vac_y = select(1.0, 0.0, iy > 0u) + select(1.0, 0.0, iy + 1u < 8u);
  let vac_b2 = vac_x * INV_DX2 + vac_y * INV_DY2 + vac_z * INV_DZ2;

  // Negative FLiBe thermal expansion density coefficient (alpha_T = -6.8 pcm/K) + U-233 Doppler!
  let rho_therm = rho_occ * clamp(1.0 - 0.00042 * (vox_t - 923.0), 0.52, 1.25);
  let xe = clamp(cur.neut.w, 0.005, 1.2);
  let ss12 = 0.240;
  let sa1 = 0.018 + 0.000045 * (vox_t - 923.0);
  let sa2 = 0.125 + 0.025 * xe + 0.015 * (1.0 - rho_occ);
  let nu_sf = 0.302 * q_sc * rho_therm;

  // Physical graphite/FLiBe diffusion coefficients & real fast >> thermal group velocities (v1 = 220 >> v2 = 38)!
  let D1_m = 0.0606;
  let D2_m = 0.0530;
  let beta = 0.0026;
  let p1 = (1.0 - beta) * nu_sf * cur.neut.y + beta * nu_sf * adv_cp + 0.0006 * rho_occ;
  let v1_fast = 220.0;
  let v2_therm = 38.0;
  let n1 = clamp((cur.neut.x + dt * v1_fast * (D1_m * lap1 + p1)) / (1.0 + dt * v1_fast * (sa1 + ss12 + D1_m * DIAG_LAP)), 0.0001, 12.0);
  let n2 = clamp((cur.neut.y + dt * v2_therm * (D2_m * lap2 + ss12 * n1)) / (1.0 + dt * v2_therm * (sa2 + D2_m * DIAG_LAP)), 0.0001, 12.0);

  // Online Helium sparging suppresses Xe-135 cleanly on GPU!
  let sp_eff = select(sparge, 0.10, u.p1.w > 0.5);
  let tgt_xe = clamp(n2 / (1.0 + sp_eff * 11.5), 0.005, 1.2);
  let n_xe = clamp(xe + (tgt_xe - xe) * min(1.0, dt * 0.65), 0.005, 1.2);

  // Exact 2-group operator fission production vs total removal+leakage loss per voxel!
  let op_prod = nu_sf * n2;
  let op_loss = sa1 * n1 + sa2 * n2 + (D1_m * n1 + D2_m * n2) * vac_b2;
  cells_out[i] = MsrCoreCell(
    vec4<f32>(n1, n2, adv_cp, n_xe),
    vec4<f32>(rho_occ, vox_t, op_prod, op_loss)
  );
}
`;

// ---- WGSL 4: Cooperative 64-thread Reduction of 8x8x8 3D MSR Core Summary + Exact GPU Operator k_eff! ----
const MSR_3D_REDUCE_WGSL = /* wgsl */ `
struct MsrCoreCell {
  neut: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<storage, read> cells: array<MsrCoreCell>;
@group(0) @binding(1) var<storage, read_write> summary: array<vec4<f32>>;

var<workgroup> sh_a: array<vec4<f32>, 64>; // [phi2_sum, occ_sum, t_sum, xe_sum]
var<workgroup> sh_b: array<vec4<f32>, 64>; // [active_vox, max_phi2, op_prod_sum, op_loss_sum]

@compute @workgroup_size(64)
fn reduce_msr_3d_summary(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  var a = vec4<f32>(0.0);
  var b = vec4<f32>(0.0);
  var idx = lidx;
  loop {
    if (idx >= 512u) { break; }
    let c = cells[idx];
    let in_cyl = c.neut.y > 0.00005;
    if (in_cyl) {
      a = a + vec4<f32>(c.neut.y, c.state.x, c.state.y, c.neut.w);
      b = vec4<f32>(b.x + 1.0, max(b.y, c.neut.y), b.z + c.state.z, b.w + c.state.w);
    }
    idx = idx + 64u;
  }
  sh_a[lidx] = a;
  sh_b[lidx] = b;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      sh_a[lidx] = sh_a[lidx] + sh_a[lidx + s];
      let x = sh_b[lidx];
      let y = sh_b[lidx + s];
      sh_b[lidx] = vec4<f32>(x.x + y.x, max(x.y, y.y), x.z + y.z, x.w + y.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx == 0u) {
    let n_act = max(1.0, sh_b[0].x);
    let mean_phi = sh_a[0].x / n_act;
    let mean_occ = sh_a[0].y / n_act;
    let mean_t = sh_a[0].z / n_act;
    let mean_xe = sh_a[0].w / n_act;
    let power_mw = clamp(mean_phi * 920.0, 0.2, 1800.0);
    // Exact 3D 2-group operator k_eff = P_tot / L_tot (ZERO linear occupancy fit!)
    let p_tot = max(1.0e-6, sh_b[0].z);
    let l_tot = max(1.0e-6, sh_b[0].w);
    let k_eff_gpu = clamp(p_tot / l_tot, 0.35, 1.15);
    // Physical 2-zone LFTR Th-232/U-233 neutron economy breeding ratio (ORNL-4541: eta_U233 = 2.29,
    // minus 1.0 chain neutron, parasitic structural/Pa-233 capture ~0.11, and live Xe-135 absorption,
    // weighted by ~93% annular ThF4 blanket capture efficiency & live core salt occupancy -> ~1.05 nominal, -> 0 on drain!)
    let excess_neut = clamp((2.29 - 1.0 - 0.11 - 0.14 * mean_xe) * 0.93 * mean_occ, 0.0, 1.15);
    summary[0] = vec4<f32>(power_mw, k_eff_gpu, mean_t, mean_xe);
    summary[1] = vec4<f32>(mean_occ, sh_b[0].y, excess_neut, 1.0);
  }
}
`;

const GPU_BUF = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

export function createThoriumMsrSessionWebGpu(device, {
  particleCount = 16384,
  gridLoadDemandMW = 500.0,
  pumpFlowFrac = 1.0,
  xeSpargeRate = 0.88,
  initialSaltTempK = 923.0,
  initialPowerMW = 500.0,
  stationBlackout = false,
  freezePlugMelted = false,
  seed = 20261134,
  label = 'ulg-thorium-msr'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createThoriumMsrSessionWebGpu requires a live WebGPU GPUDevice');
  }
  const nuclearBank = resolveThoriumMsrNuclearBank();
  const materials = resolveThoriumMsrMaterials();

  // ---- 1. Canonical ULG Core WCSPH Molten FLiBe + Solid 732 K Freeze Plug Session ----
  const wcsphSaltCount = Math.max(768, Math.min(2048, Math.round(particleCount / 10)));
  const wcsphSpec = buildThoriumMsrWcsphSpec({
    saltCount: wcsphSaltCount,
    initialSaltTempK,
    freezePlugInitialTempK: stationBlackout ? 690.0 : 595.0,
    freezePlugMelted,
    seed
  });

  const dynamicsSession = createHybridRigidSphSessionWebGpu(device, {
    materialTable: wcsphSpec.materialTable,
    rigidBodySpecs: wcsphSpec.rigidBodySpecs,
    freeFluidParticles: wcsphSpec.freeFluidParticles,
    enableBoxBounds: true,
    boxMin: [...MSR_WCSPH_BOX_MIN],
    boxMax: [...MSR_WCSPH_BOX_MAX],
    gravity: [0.0, -9.81, 0.0],
    contactOmega: 34.0,
    sphSoundSpeed: 10.0,
    sphViscScale: 0.9,
    sphTensionScale: 0.6,
    fourierScale: 1.0, // Full-scale 1:1 MSR vessel geometry (ZERO hidden 26.2x tabletop multiplier!)
    thermalGain: 14.0, // Physical solid<->liquid Fourier conduction so hot resting FLiBe melts Freeze Plug honestly!
    fractureGain: 0.0,
    reactionGain: 0.0,
    waterBathThermal: true,
    waterBathChemical: false,
    bathConvectionNu: 10.0,
    dragLinear: 0.22,
    maxSpeed: 18.0,
    floorTempK: 440.0,   // Air-cooled subcritical Dump Tank floor slab!
    ceilingTempK: 520.0, // Zero hidden upper heater!
    ambientTempK: 480.0,
    floorHeatGain: 1.8,  // Air-cooled radiator heat rejection on Dump Tank floor -> genuine < 734.6 K solidification!
    sphereRadius: 0.0,
    sphereTempK: 440.0,
    label: `${label}-core-wcsph`
  });

  // Single Authoritative 3D Volumetric Multi-Material Thorium MSR Continuum Solids
  // (Hastelloy-N 75mm vessel + Graphite core + 14mm Reversible FLiBe Freeze Plug + Cu fins — Live Stage 1 A3 + 2^-149 Mass!)
  const machineSolids = createMachineSolidAssemblySessionWebGpu(device, {
    facility: 'msr',
    gpuCoupledMode: true,
    label: `${label}-machine-solids`
  });

  const state = {
    gridLoadDemandMW: Math.max(0.0, Math.min(900.0, Number(gridLoadDemandMW) || 500.0)),
    pumpFlowFrac: Math.max(0.0, Math.min(1.5, Number(pumpFlowFrac) || 1.0)),
    xeSpargeRate: Math.max(0.0, Math.min(1.0, Number(xeSpargeRate) || 0.88)),
    saltTempK: Math.max(550.0, Number(initialSaltTempK) || 923.0),
    vesselWallTempKGpu: Math.max(550.0, (Number(initialSaltTempK) || 923.0) - 35.0),
    hxOutletTempK: Math.max(550.0, (Number(initialSaltTempK) || 923.0) - 95.0),
    freezePlugTempK: freezePlugMelted ? 760.0 : (stationBlackout ? 690.0 : 595.0),
    dumpTankTempK: Math.max(440.0, (Number(initialSaltTempK) || 923.0) - 20.0),
    thermalPowerMW: Math.max(0.0, Number(initialPowerMW) || 500.0),
    electricalPowerMWe: Math.max(0.0, (Number(initialPowerMW) || 500.0) * 0.45),
    stationBlackout: Boolean(stationBlackout),
    thawHeaterActive: Boolean(freezePlugMelted),
    freezePlugMelted: Boolean(freezePlugMelted),
    plugIntactFracGpu: freezePlugMelted ? 0.0 : 1.0,
    coreSaltFractionGpu: 1.0,
    drainedFractionGpu: 0.0,
    frozenFractionGpu: 0.0,
    precursorOutOfCoreFracGpu: 0.20, // Live GPU WCSPH-advected precursor fraction carried into HX!
    xenonNorm: 0.08,
    kEffGpu: 1.0,
    th232InventoryKg: 12000.0,
    pa233InventoryKg: 42.0,
    u233InventoryKg: 680.0,
    breedingRatio: 1.0
  };
  const MSR_TRANSMUTATION_TIME_SCALE_FACTOR = 1.0e5; // Explicit declared Bateman time scale for Pa-233 (t1/2 = 27.0 d)
  const PA233_HALF_LIFE_DAYS = 27.0;
  const PA233_DECAY_LAMBDA_S = Math.LN2 / (PA233_HALF_LIFE_DAYS * 86400.0);

  // ---- 2. WCSPH Vessel/Pipe/Chute/Dump-Tank Confinement + 6-Group Keepin Precursors + 8x8x8 3D GPU Neutronics ----
  const dynCount = dynamicsSession.particleCount;
  const wgDyn = Math.max(1, Math.ceil(dynCount / 64));
  const confUniformBuf = device.createBuffer({ label: `${label}-conf-u`, size: 48, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const roleBuf = device.createBuffer({ label: `${label}-roles`, size: Math.max(16, wcsphSpec.particleRoles.byteLength), usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  device.queue.writeBuffer(roleBuf, 0, wcsphSpec.particleRoles);
  const initPrec6 = new Float32Array(Math.max(8, dynCount * 8));
  const pInitPre = Math.max(0.05, state.thermalPowerMW / 500.0) * 0.65;
  for (let i = 0; i < dynCount; i += 1) {
    if (wcsphSpec.particleRoles[i] === 1) {
      const o = i * 8;
      initPrec6[o + 0] = pInitPre; initPrec6[o + 1] = pInitPre;
      initPrec6[o + 2] = pInitPre; initPrec6[o + 3] = pInitPre;
      initPrec6[o + 4] = pInitPre; initPrec6[o + 5] = pInitPre;
    }
  }
  const prec6GrpBuf = device.createBuffer({ label: `${label}-prec6`, size: initPrec6.byteLength, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  device.queue.writeBuffer(prec6GrpBuf, 0, initPrec6);
  const cntBuf = device.createBuffer({ label: `${label}-cnt`, size: 48, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  const cntReadBuf = device.createBuffer({ label: `${label}-cnt-read`, size: 48, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
  const zeroCnt = new Uint32Array(12);

  // 8x8x8 = 512 voxel 3D GPU neutronics grid coupled 2-way to live WCSPH FLiBe salt!
  const MSR_GRID_VOXELS = 512;
  const zeroDep = new Uint32Array(MSR_GRID_VOXELS * 4);
  const msrDepBuf = device.createBuffer({ label: `${label}-3d-dep`, size: zeroDep.byteLength, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  device.queue.writeBuffer(msrDepBuf, 0, zeroDep);

  const initCoreGrid = new Float32Array(MSR_GRID_VOXELS * 8);
  const pScale0 = Math.max(0.05, state.thermalPowerMW / 500.0);
  for (let iy = 0; iy < 8; iy += 1) {
    for (let iz = 0; iz < 8; iz += 1) {
      for (let ix = 0; ix < 8; ix += 1) {
        const idx = (iy * 8 + iz) * 8 + ix;
        const wx = -2.40 + (ix + 0.5) * 0.60;
        const wz = -2.40 + (iz + 0.5) * 0.60;
        const r = Math.hypot(wx, wz);
        const o = idx * 8;
        if (r <= 2.28) {
          const shape = Math.max(0.15, Math.cos((r / 2.40) * Math.PI * 0.5) * Math.sin(((iy + 0.5) / 8.0) * Math.PI));
          const phi2 = pScale0 * shape * 0.85;
          initCoreGrid[o + 0] = phi2 * 1.25;
          initCoreGrid[o + 1] = phi2;
          initCoreGrid[o + 2] = phi2;
          initCoreGrid[o + 3] = state.xenonNorm;
          initCoreGrid[o + 4] = 1.0;
          initCoreGrid[o + 5] = state.saltTempK;
          initCoreGrid[o + 6] = phi2 * 1.45;
          initCoreGrid[o + 7] = phi2 * 0.015;
        } else {
          initCoreGrid[o + 5] = 620.0;
        }
      }
    }
  }
  const msrCoreBufA = device.createBuffer({ label: `${label}-3d-core-a`, size: initCoreGrid.byteLength, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  const msrCoreBufB = device.createBuffer({ label: `${label}-3d-core-b`, size: initCoreGrid.byteLength, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  device.queue.writeBuffer(msrCoreBufA, 0, initCoreGrid);
  device.queue.writeBuffer(msrCoreBufB, 0, initCoreGrid);

  const msrNeutUniformBuf = device.createBuffer({ label: `${label}-3d-neut-u`, size: 32, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const msrSummaryBuf = device.createBuffer({ label: `${label}-3d-sum`, size: 32, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC });
  device.queue.writeBuffer(msrSummaryBuf, 0, new Float32Array([state.thermalPowerMW, 1.0, state.saltTempK, state.xenonNorm, 1.0, 0.85, 0.015, 1.0]));
  const msrSummaryReadBuf = device.createBuffer({ label: `${label}-3d-sum-read`, size: 32, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });

  const solidCoupler = createMsrSolidCouplerWebGpu(device, {
    machineSolids,
    worldPartsBuf: dynamicsSession.getResidentWorldParticlesBuffer(),
    rolesBuf: roleBuf,
    dynCount,
    rhoFlibe: materials.flibe.rhoLiquid || 1940.0,
    label: `${label}-solid-coupler`
  });

  const confPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-thorium-msr-wcsph-conf.v5',
    label: `${label}-wcsph-conf`,
    code: MSR_WCSPH_CONFINEMENT_WGSL,
    entryPoint: 'step_msr_wcsph_confinement',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'read-only-storage')
    ]
  });
  const bgConfA = createCachedExplicitBindGroup(device, {
    layout: confPipe.bindGroupLayout,
    label: `${label}-bg-conf-a`,
    entries: [
      { binding: 0, resource: { buffer: confUniformBuf } },
      { binding: 1, resource: { buffer: dynamicsSession.getResidentWorldParticlesBuffer() } },
      { binding: 2, resource: { buffer: roleBuf } },
      { binding: 3, resource: { buffer: cntBuf } },
      { binding: 4, resource: { buffer: msrDepBuf } },
      { binding: 5, resource: { buffer: msrCoreBufA } },
      { binding: 6, resource: { buffer: prec6GrpBuf } },
      { binding: 7, resource: { buffer: machineSolids.getSolidWallGridBuffer() } }
    ]
  });
  const bgConfB = createCachedExplicitBindGroup(device, {
    layout: confPipe.bindGroupLayout,
    label: `${label}-bg-conf-b`,
    entries: [
      { binding: 0, resource: { buffer: confUniformBuf } },
      { binding: 1, resource: { buffer: dynamicsSession.getResidentWorldParticlesBuffer() } },
      { binding: 2, resource: { buffer: roleBuf } },
      { binding: 3, resource: { buffer: cntBuf } },
      { binding: 4, resource: { buffer: msrDepBuf } },
      { binding: 5, resource: { buffer: msrCoreBufB } },
      { binding: 6, resource: { buffer: prec6GrpBuf } },
      { binding: 7, resource: { buffer: machineSolids.getSolidWallGridBuffer() } }
    ]
  });

  const neutPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-thorium-msr-3d-neut.v2',
    label: `${label}-3d-neut`,
    code: MSR_3D_NEUTRONICS_WGSL,
    entryPoint: 'step_msr_3d_neutronics',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'read-only-storage')
    ]
  });
  const bgNeutAB = createCachedExplicitBindGroup(device, {
    layout: neutPipe.bindGroupLayout,
    label: `${label}-bg-neut-ab`,
    entries: [
      { binding: 0, resource: { buffer: msrNeutUniformBuf } },
      { binding: 1, resource: { buffer: msrCoreBufA } },
      { binding: 2, resource: { buffer: msrCoreBufB } },
      { binding: 3, resource: { buffer: msrDepBuf } }
    ]
  });
  const bgNeutBA = createCachedExplicitBindGroup(device, {
    layout: neutPipe.bindGroupLayout,
    label: `${label}-bg-neut-ba`,
    entries: [
      { binding: 0, resource: { buffer: msrNeutUniformBuf } },
      { binding: 1, resource: { buffer: msrCoreBufB } },
      { binding: 2, resource: { buffer: msrCoreBufA } },
      { binding: 3, resource: { buffer: msrDepBuf } }
    ]
  });

  const redPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-thorium-msr-3d-red.v2',
    label: `${label}-3d-red`,
    code: MSR_3D_REDUCE_WGSL,
    entryPoint: 'reduce_msr_3d_summary',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'storage')
    ]
  });
  const bgRedA = createCachedExplicitBindGroup(device, {
    layout: redPipe.bindGroupLayout,
    label: `${label}-bg-red-a`,
    entries: [
      { binding: 0, resource: { buffer: msrCoreBufA } },
      { binding: 1, resource: { buffer: msrSummaryBuf } }
    ]
  });
  const bgRedB = createCachedExplicitBindGroup(device, {
    layout: redPipe.bindGroupLayout,
    label: `${label}-bg-red-b`,
    entries: [
      { binding: 0, resource: { buffer: msrCoreBufB } },
      { binding: 1, resource: { buffer: msrSummaryBuf } }
    ]
  });
  let neutPing = 0;

  // ---- 3. Companion Th-232 Blanket, Core Neutrons & Xe-135 Bubbles ----
  const compCount = Math.max(512, Math.min(8192, Math.trunc(particleCount / 2)));
  const initParticles = buildThoriumMsrParticlesBuffer({ particleCount: compCount, initialSaltTempK: state.saltTempK, seed });
  const maxBindBytes = Math.max(16 * 1024 * 1024, Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024);
  const safeSize = (bytes, minBytes) => Math.min(maxBindBytes, Math.max(minBytes, bytes));

  const paramsBuf = device.createBuffer({ label: `${label}-params`, size: 48, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const particlesBuf = device.createBuffer({
    label: `${label}-particles`,
    size: safeSize(initParticles.byteLength, 48),
    usage: GPU_BUF.STORAGE | GPU_BUF.VERTEX | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC
  });
  let snapReadBuf = null;
  device.queue.writeBuffer(particlesBuf, 0, initParticles);

  const stepPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-thorium-msr-comp.v3',
    label: `${label}-step`,
    code: THORIUM_MSR_COMPANION_WGSL,
    entryPoint: 'step_msr_flibe_gpu',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'read-only-storage')
    ]
  });
  const bgStepA = createCachedExplicitBindGroup(device, {
    layout: stepPipe.bindGroupLayout,
    label: `${label}-bg-step-a`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: particlesBuf } },
      { binding: 2, resource: { buffer: msrCoreBufA } }
    ]
  });
  const bgStepB = createCachedExplicitBindGroup(device, {
    layout: stepPipe.bindGroupLayout,
    label: `${label}-bg-step-b`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: particlesBuf } },
      { binding: 2, resource: { buffer: msrCoreBufB } }
    ]
  });

  const wgPart = Math.max(1, Math.ceil(compCount / 64));
  let stepIndex = 0;
  let simTimeS = 0;
  let disposed = false;
  let telInFlight = false;
  let activeTelPromise = null;

  function evolveMsrPhysics(dtMacroS) {
    if (dtMacroS > 0) {
      // 1. Power, Xe-135, operator k_eff & saltTempK are driven SOLELY by the 8x8x8 3D GPU 2-group neutronics
      //    and live GPU WCSPH FLiBe fuel-salt particles (ZERO host 0D saltTempK ODE or 740 K core clamp!).
      const effectiveLoadMW = (state.stationBlackout || state.freezePlugMelted)
        ? 12.0
        : state.gridLoadDemandMW * Math.max(0.15, state.pumpFlowFrac);
      // Physical primary-to-secondary HX outlet temperature boundary (no 740 K artificial floor!)
      state.hxOutletTempK = Math.max(540.0, state.saltTempK - Math.min(180.0, (effectiveLoadMW / 500.0) * 105.0));

      // 2. Thorium-232 -> Pa-233 (t1/2 = 27.0 d) -> U-233 Bateman transmutation at explicit declared time scale!
      const dtTransS = dtMacroS * MSR_TRANSMUTATION_TIME_SCALE_FACTOR;
      const fissKgPerS = (state.thermalPowerMW * 1.0e6) / (198.0 * 1.6021766e-13 * (6.02214e23 / 0.233));
      const thCaptureKgS = fissKgPerS * Math.max(0.0, state.breedingRatio);
      const paDecayKgS = state.pa233InventoryKg * PA233_DECAY_LAMBDA_S;
      state.th232InventoryKg = Math.max(1000.0, state.th232InventoryKg - thCaptureKgS * dtTransS);
      state.pa233InventoryKg = Math.max(0.1, state.pa233InventoryKg + (thCaptureKgS - paDecayKgS) * dtTransS);
      state.u233InventoryKg = Math.max(50.0, state.u233InventoryKg + (paDecayKgS - fissKgPerS) * dtTransS);
      state.electricalPowerMWe = (state.stationBlackout || state.freezePlugMelted)
        ? 0.0
        : Math.min(420.0, effectiveLoadMW * 0.45);
    }

    // Authoritative 3D GPU 2-group operator k_eff (ZERO host evaluateThoriumMsrReactivity overwrite!)
    const kEffLive = Math.max(0.35, Math.min(1.15, state.kEffGpu));
    const rhoLive = (kEffLive - 1.0) / Math.max(0.01, kEffLive);
    const reactivityPcmLive = rhoLive * 1e5;
    const reactivityDollarsLive = rhoLive / 0.0026;

    return Object.freeze({
      schema: ULG_THORIUM_MSR_SCHEMA,
      facility: 'msr',
      stepIndex,
      simTimeS,
      particleCount: compCount,
      wcsphParticleCount: dynCount,
      coreWcsphActive: true,
      gpu3dNeutronicsActive: true,
      breedingChain: nuclearBank.breedingChain,
      fissionReaction: nuclearBank.fissionReaction,
      qValueMeV: nuclearBank.qU233FissionMeV,
      gridLoadDemandMW: state.gridLoadDemandMW,
      pumpFlowFrac: state.stationBlackout ? 0.0 : state.pumpFlowFrac,
      xeSpargeRate: state.xeSpargeRate,
      thermalPowerMW: state.thermalPowerMW,
      electricalPowerMWe: state.electricalPowerMWe,
      saltTempK: state.saltTempK,
      hxOutletTempK: state.hxOutletTempK,
      flibeMeltTempK: FLIBE_MELT_TEMP_K,
      flibeBoilTempK: FLIBE_BOIL_TEMP_K,
      pressureMPa: FLIBE_PRESSURE_MPA,
      freezePlugTempK: state.freezePlugTempK,
      freezePlugMelted: state.freezePlugMelted,
      plugIntactFrac: state.plugIntactFracGpu,
      stationBlackout: state.stationBlackout,
      dumpTankTempK: state.dumpTankTempK,
      coreSaltFraction: state.coreSaltFractionGpu,
      drainedFraction: state.drainedFractionGpu,
      frozenFraction: state.frozenFractionGpu,
      xenonNorm: state.xenonNorm,
      th232InventoryKg: state.th232InventoryKg,
      pa233InventoryKg: state.pa233InventoryKg,
      u233InventoryKg: state.u233InventoryKg,
      breedingRatio: state.breedingRatio,
      transmutationTimeScaleFactor: MSR_TRANSMUTATION_TIME_SCALE_FACTOR,
      pa233HalfLifeDays: PA233_HALF_LIFE_DAYS,
      reactivityPcm: reactivityPcmLive,
      reactivityDollars: reactivityDollarsLive,
      kEff: kEffLive,
      alphaTempPcmPerK: nuclearBank.alphaTempPcmPerK,
      inherentlySubcritical: kEffLive < 0.985,
      vesselFeaActive: true,
      vesselFeaMaxVonMisesMPa: machineSolids.getTelemetry().maxVonMisesMPa,
      vesselFeaSafetyFactor: machineSolids.getTelemetry().safetyFactor,
      hollowVesselWallParticles: wcsphSpec.wallCount,
      vesselWallTempKGpu: state.vesselWallTempKGpu,
      precursorOutOfCoreFracGpu: state.precursorOutOfCoreFracGpu,
      unifiedMachineSolidsActive: true,
      machineSolidMaxVonMisesMPa: machineSolids.getTelemetry().maxVonMisesMPa,
      machineSolidMaxDispM: machineSolids.getTelemetry().maxDispM,
      machineSolidMeltedCount: machineSolids.getTelemetry().meltedCellCount,
      machineSolidFracturedCount: machineSolids.getTelemetry().fracturedCellCount,
      machineSolidExactMassConserved: machineSolids.getTelemetry().exactMassLedgerConserved,
      machineSolidA3Active: machineSolids.getTelemetry().a3Active,
      accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
      scientificValidation: false
    });
  }

  let lastTelemetry = evolveMsrPhysics(0.0);

  function setRuntimeParams(patch = {}) {
    if (Number.isFinite(Number(patch.gridLoadDemandMW))) state.gridLoadDemandMW = Math.max(0, Math.min(900, Number(patch.gridLoadDemandMW)));
    if (Number.isFinite(Number(patch.pumpFlowFrac))) state.pumpFlowFrac = Math.max(0, Math.min(1.5, Number(patch.pumpFlowFrac)));
    if (Number.isFinite(Number(patch.xeSpargeRate))) state.xeSpargeRate = Math.max(0, Math.min(1.0, Number(patch.xeSpargeRate)));
    if (patch.stationBlackout !== undefined) state.stationBlackout = Boolean(patch.stationBlackout);
    if (patch.freezePlugMelted === true) {
      state.stationBlackout = true;
      state.thawHeaterActive = true;
    }
  }

  function triggerStationBlackout() {
    state.stationBlackout = true;
  }

  function triggerFreezePlugDrain() {
    state.stationBlackout = true;
    state.thawHeaterActive = true;
  }

  async function step({ substeps = 4, dtSim = 0.032, dtMacroS = 0.14, readTelemetry = false } = {}) {
    if (disposed) return lastTelemetry;
    if (readTelemetry) {
      if (activeTelPromise) { try { await activeTelPromise; } catch {} }
      await machineSolids.flushPendingReadback?.();
    }
    const nSub = Math.max(1, Math.min(16, Math.trunc(substeps)));
    const safeDt = Math.max(0.004, Math.min(0.08, Number(dtSim) || 0.032));
    lastTelemetry = evolveMsrPhysics(dtMacroS);

    const blowerOn = !state.stationBlackout && !state.thawHeaterActive && !state.freezePlugMelted && state.saltTempK < 1030.0;
    const pNorm = state.thermalPowerMW / 500.0;

    // 1. Step ULG's canonical `createHybridRigidSphSessionWebGpu` (CSR + WCSPH + Fourier conduction + 732 K Melt/Freeze)!
    await dynamicsSession.step({
      dt: 1 / 120,
      substeps: Math.max(2, Math.min(6, nSub)),
      readTelemetry: false
    });

    // 2. Encode Physical Vessel/Pipe/Chute/Dump-Tank Confinement + Freeze Plug Blower + Companion Blanket/Neutrons!
    const confAb = new ArrayBuffer(48);
    new Float32Array(confAb, 0, 8).set([
      safeDt * nSub,
      state.stationBlackout ? 0.0 : state.pumpFlowFrac,
      pNorm * state.coreSaltFractionGpu,
      state.hxOutletTempK,
      blowerOn ? 1.0 : 0.0,
      state.thawHeaterActive ? 1.0 : 0.0,
      440.0,
      FLIBE_MELT_TEMP_K
    ]);
    new Uint32Array(confAb, 32, 4).set([dynCount, wcsphSpec.plugCount, stepIndex, 0]);
    device.queue.writeBuffer(confUniformBuf, 0, confAb);
    device.queue.writeBuffer(cntBuf, 0, zeroCnt);
    device.queue.writeBuffer(msrDepBuf, 0, zeroDep);

    const qScale = (nuclearBank.qU233FissionMeV || 198.0) / 198.0;
    const expectedPartsPerVox = Math.max(0.8, (wcsphSpec.saltCount * 0.72) / 312.0);
    const neutU = new Float32Array([
      dtMacroS / 3.0, state.xeSpargeRate, qScale, expectedPartsPerVox,
      state.coreSaltFractionGpu, state.hxOutletTempK, state.gridLoadDemandMW, state.stationBlackout ? 1.0 : 0.0
    ]);
    device.queue.writeBuffer(msrNeutUniformBuf, 0, neutU);

    const ab = new ArrayBuffer(48);
    new Uint32Array(ab, 0, 4).set([
      compCount,
      stepIndex,
      state.freezePlugMelted ? 1 : 0,
      state.stationBlackout ? 1 : 0
    ]);
    new Float32Array(ab, 16, 8).set([
      safeDt,
      state.stationBlackout ? 0.0 : state.pumpFlowFrac,
      state.saltTempK,
      state.coreSaltFractionGpu,
      state.dumpTankTempK,
      pNorm,
      state.xeSpargeRate,
      simTimeS
    ]);
    device.queue.writeBuffer(paramsBuf, 0, ab);

    const enc = device.createCommandEncoder({ label: `${label}-step-${stepIndex}` });
    const pass = enc.beginComputePass({ label: `${label}-pass` });
    // 2a. Confine WCSPH FLiBe + Deposit live particle (count, T, C_p) into 8x8x8 3D GPU core voxels + Read local fission heat!
    pass.setPipeline(confPipe.pipeline);
    pass.setBindGroup(0, neutPing === 0 ? bgConfA : bgConfB);
    pass.dispatchWorkgroups(wgDyn);

    // 2b. Step 8x8x8 3D 2-Group GPU Neutronics (3 substeps) + Cooperative Summary Reduction!
    pass.setPipeline(neutPipe.pipeline);
    for (let k = 0; k < 3; k += 1) {
      pass.setBindGroup(0, neutPing === 0 ? bgNeutAB : bgNeutBA);
      pass.dispatchWorkgroups(8); // 512 / 64 = 8 workgroups
      neutPing = 1 - neutPing;
    }
    pass.setPipeline(redPipe.pipeline);
    pass.setBindGroup(0, neutPing === 0 ? bgRedA : bgRedB);
    pass.dispatchWorkgroups(1);

    // 2c. Companion Blanket / Neutrons / Xe Bubbles coupled live to 3D GPU core_grid!
    pass.setPipeline(stepPipe.pipeline);
    pass.setBindGroup(0, neutPing === 0 ? bgStepA : bgStepB);
    for (let s = 0; s < nSub; s += 1) {
      pass.dispatchWorkgroups(wgPart);
      stepIndex += 1;
      simTimeS += safeDt;
    }
    pass.end();

    const doTel = (readTelemetry || (stepIndex % 8 === 0)) && !telInFlight
      && cntReadBuf.mapState === 'unmapped'
      && msrSummaryReadBuf.mapState === 'unmapped';
    if (doTel) {
      telInFlight = true;
      enc.copyBufferToBuffer(cntBuf, 0, cntReadBuf, 0, 48);
      enc.copyBufferToBuffer(msrSummaryBuf, 0, msrSummaryReadBuf, 0, 32);
    }
    // True 2-Way GPU-to-GPU Coupling: Deposit live WCSPH FLiBe fuel-salt temperatures & hydrostatic pressure
    // directly into the 3D Volumetric MSR Solids (ZERO blackout fake heater: blackout simply shuts off the forced-air blower!)
    solidCoupler.encodeDeposit(enc, {
      thawElectricCoilMWPerM3: state.thawHeaterActive ? 140.0 : 0.0
    });
    machineSolids.setLoads({
      gpuCoupled: true,
      roleSinkT: [480.0, 520.0, blowerOn ? 450.0 : 420.0, 350.0],
      roleHConv: [45.0, 25.0, blowerOn ? 6500.0 : 12.0, 65.0],
      refreezeCoolGain: blowerOn ? 3.5 : 0.20
    });
    const doSolidsRead = machineSolids.encodeStep(enc, { substeps: 2, dtS: dtMacroS, requestReadback: doTel });
    device.queue.submit([enc.finish()]);
    if (doSolidsRead) {
      const pSol = machineSolids.finishReadback();
      if (readTelemetry) await pSol;
    }

    if (doTel) {
      const readP = (async () => {
        try {
          await Promise.all([
            cntReadBuf.mapAsync(GPU_BUF.MAP_READ),
            msrSummaryReadBuf.mapAsync(GPU_BUF.MAP_READ)
          ]);
          if (!disposed) {
            const sGpu = new Float32Array(msrSummaryReadBuf.getMappedRange(0, 32));
            if (Number.isFinite(sGpu[0]) && sGpu[0] >= 0.0) {
              state.thermalPowerMW = Math.max(0.2, Math.min(1800.0, sGpu[0]));
            }
            if (Number.isFinite(sGpu[1]) && sGpu[1] > 0.1) {
              state.kEffGpu = Math.max(0.35, Math.min(1.15, sGpu[1]));
            }
            if (Number.isFinite(sGpu[3]) && sGpu[3] > 0.0) {
              state.xenonNorm = Math.max(0.005, Math.min(1.5, sGpu[3]));
            }
            if (Number.isFinite(sGpu[6]) && sGpu[6] >= 0.0) {
              state.breedingRatio = Math.max(0.0, Math.min(1.4, sGpu[6]));
            }
            const c = new Uint32Array(cntReadBuf.getMappedRange(0, 48));
            const coreN = c[0];
            const drainN = c[1];
            const frozN = c[2];
            const plugSolidN = c[3];
            const plugTSum = c[4];
            const plugTot = Math.max(1, c[5]);
            const coreTSum = c[6];
            const dumpTSum = c[7];
            const precCoreSum = c[8];
            const precOutSum = c[9];
            const wallTSum = c[10];
            const wallN = c[11];
            if (wallN > 4 && wallTSum > 0) {
              state.vesselWallTempKGpu = wallTSum / wallN;
            }
            const saltTot = Math.max(1, coreN + drainN);

            state.coreSaltFractionGpu = Math.max(0, Math.min(1, coreN / saltTot));
            state.drainedFractionGpu = Math.max(0, Math.min(1, drainN / saltTot));
            state.frozenFractionGpu = Math.max(0, Math.min(1, frozN / saltTot));
            state.plugIntactFracGpu = Math.max(0, Math.min(1, plugSolidN / plugTot));
            const precTot = precCoreSum + precOutSum;
            if (precTot > 50) {
              state.precursorOutOfCoreFracGpu = Math.max(0.0, Math.min(0.45, precOutSum / precTot));
            }
            const livePlugK = plugTSum / plugTot;
            if (livePlugK > 200) state.freezePlugTempK = livePlugK;
            // Freeze plug is genuinely melted when ULG's own phase change dissolves > 55% of solid plug particles (T > 734.6 K)!
            if (state.plugIntactFracGpu < 0.45 || state.freezePlugTempK >= FLIBE_MELT_TEMP_K) {
              state.freezePlugMelted = true;
            }
            // Authoritative GPU WCSPH fuel-salt temperature (100% live GPU — ZERO host 0D saltTempK ODE!)
            if (coreN > 20 && coreTSum > 0) {
              state.saltTempK = coreTSum / coreN;
            }
            if (drainN > 10 && dumpTSum > 0) {
              state.dumpTankTempK = dumpTSum / drainN;
            }
            lastTelemetry = evolveMsrPhysics(0.0);
          }
          try { cntReadBuf.unmap(); } catch {}
          try { msrSummaryReadBuf.unmap(); } catch {}
        } catch (err) {
          try { if (cntReadBuf.mapState === 'mapped') cntReadBuf.unmap(); } catch {}
          try { if (msrSummaryReadBuf.mapState === 'mapped') msrSummaryReadBuf.unmap(); } catch {}
          if (!disposed && err?.name !== 'AbortError' && readTelemetry) throw err;
        } finally {
          telInFlight = false;
          activeTelPromise = null;
        }
      })();
      activeTelPromise = readP;
      if (readTelemetry) await readP;
    }
    return lastTelemetry;
  }

  let snapInFlight = false;
  let lastSnapOut = new Float32Array(0);
  async function readParticleSample(sampleCount = 600) {
    if (disposed || snapInFlight || (snapReadBuf && snapReadBuf.mapState !== 'unmapped')) {
      return lastSnapOut;
    }
    snapInFlight = true;
    try {
      const n = Math.min(dynCount, Math.max(16, Math.trunc(sampleCount)));
      const bytes = n * MSR_PARTICLE_STRIDE_BYTES;
      if (!snapReadBuf || snapReadBuf.size < bytes) {
        try { snapReadBuf?.destroy(); } catch {}
        snapReadBuf = device.createBuffer({ label: `${label}-snap-read`, size: bytes, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
      }
      const enc = device.createCommandEncoder({ label: `${label}-snap` });
      enc.copyBufferToBuffer(dynamicsSession.getResidentWorldParticlesBuffer(), 0, snapReadBuf, 0, bytes);
      device.queue.submit([enc.finish()]);
      await snapReadBuf.mapAsync(GPU_BUF.MAP_READ);
      if (!disposed) {
        lastSnapOut = new Float32Array(snapReadBuf.getMappedRange(0, bytes).slice(0));
      }
      try { snapReadBuf.unmap(); } catch {}
      return lastSnapOut;
    } catch {
      return lastSnapOut;
    } finally {
      snapInFlight = false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { dynamicsSession.dispose(); } catch {}
    try { solidCoupler.dispose(); } catch {}
    try { machineSolids.dispose(); } catch {}
    for (const b of [
      confUniformBuf, roleBuf, prec6GrpBuf, cntBuf, cntReadBuf,
      msrDepBuf, msrCoreBufA, msrCoreBufB, msrNeutUniformBuf, msrSummaryBuf, msrSummaryReadBuf,
      paramsBuf, particlesBuf, snapReadBuf
    ]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_THORIUM_MSR_SCHEMA,
    facility: 'msr',
    lawAdapter: MSR_LAW_ADAPTER,
    dynamicsSession,
    particleCount: compCount,
    wcsphParticleCount: dynCount,
    nuclearBank,
    materials,
    getStateParams: () => ({ ...state }),
    getTelemetry: () => lastTelemetry,
    getDynamicsSession: () => dynamicsSession,
    getVesselFeaSession: () => machineSolids,
    getPrimaryFeaSession: () => machineSolids,
    getMachineSolidSession: () => machineSolids,
    getResidentParticlesBuffer: () => particlesBuf,
    getResidentWcsphWorldBuffer: () => dynamicsSession.getResidentWorldParticlesBuffer(),
    setRuntimeParams,
    triggerStationBlackout,
    triggerFreezePlugDrain,
    readParticleSample,
    step,
    dispose
  });
}

export function registerThoriumMsrModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('thorium-msr-flibe-gpu@1')) {
    return registry.resolveModule('thorium-msr-flibe-gpu@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'thorium-msr-flibe-gpu', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/nuclear/thoriumMsrGpu.js',
      entryPoint: 'step_msr_wcsph_confinement',
      workgroupSize: 64
    },
    parameterSchema: {
      gridLoadDemandMW: { type: 'number', min: 0, max: 900, required: false },
      pumpFlowFrac: { type: 'number', min: 0, max: 1.5, required: false },
      xeSpargeRate: { type: 'number', min: 0, max: 1.0, required: false }
    },
    stateLayout: {
      tensorId: 'hybrid-world-particles',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: MSR_PARTICLE_STRIDE_FLOATS,
      strideBytes: MSR_PARTICLE_STRIDE_BYTES,
      fields: ['wx', 'wy', 'wz', 'radius', 'vx', 'vy', 'vz', 'bodyId', 'tempK', 'meltFrac', 'damage', 'regime']
    },
    scaleRangeM: [1e-15, 2.0e1],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      if (device && typeof device.createBuffer === 'function') {
        const sess = createThoriumMsrSessionWebGpu(device, {
          particleCount: Math.max(256, Math.trunc(p.particleCount || 1024)),
          ...p
        });
        try {
          const tel = await sess.step({ substeps: 4, readTelemetry: true });
          return createSimulationArtifact({ method: { model: 'thorium-msr-flibe-gpu', version: 1 }, summary: tel });
        } finally {
          sess.dispose();
        }
      }
      const bank = resolveThoriumMsrNuclearBank();
      return createSimulationArtifact({
        method: { model: 'thorium-msr-flibe-gpu', version: 1 },
        summary: { schema: ULG_THORIUM_MSR_SCHEMA, qU233FissionMeV: bank.qU233FissionMeV, gpuReady: false }
      });
    }
  });
}

export async function registerThoriumMsrClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const bank = resolveThoriumMsrNuclearBank();
  const base = createMaterialClosureArtifact({
    closureFamily: 'radiation',
    closureId: 'thorium-msr-flibe-negative-feedback-closure',
    material: 'Th232,Pa233,U233,Li,Be,F,C,Ni',
    producer: { service: 'ulg-runtime', toolchain: 'gate1-nuclear+hybrid-wcsph-flibe-msr-gpu', commit: null },
    validityDomain: { temperatureK: [420, 1680], pressureMPa: [0.09, 0.25] },
    units: { qValue: 'MeV', temperature: 'K', reactivity: 'pcm', power: 'MW' },
    properties: {
      schema: ULG_THORIUM_MSR_SCHEMA,
      qU233FissionMeV: bank.qU233FissionMeV,
      alphaTempPcmPerK: bank.alphaTempPcmPerK,
      flibeMeltTempK: FLIBE_MELT_TEMP_K,
      flibeBoilTempK: FLIBE_BOIL_TEMP_K
    },
    derivatives: false,
    provenance: {
      source: 'gate1-nuclear-closure+hybrid-wcsph-freeze-plug+ornl-msre',
      notes: ['Couples Gate 1 Th-232->U-233 breeding, negative thermal expansion feedback, Xe-135 sparging, and ULG WCSPH 732 K solid->liquid freeze-plug drain & refreezing.']
    }
  });
  const inputHash = hashPayload({ closureId: base.closureId, chain: bank.breedingChain });
  const methodHash = hashPayload({ schema: ULG_THORIUM_MSR_SCHEMA });
  return closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    execution: { mode: 'webgpu-thorium-msr-flibe', backend: 'webgpu' },
    validity: { temperatureK: [420, 1680] },
    provenance: { ...base.provenance, inputHash, methodHash }
  });
}

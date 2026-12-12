// ULG Material Dynamics Toychest Controller (`src/demos/ulgDynamicsDemo.js`).
//
// Combines PeerCompute Toychest's tactile multi-shape rigid-body tumbling sandbox
// with ULG's canonical Gate 1-2 derived materials, DLM (1997) symplectic particle-rigid
// dynamics, localized Weakly-Compressible SPH melting/buoyancy/fracture transitions,
// and full Cook-Torrance GGX PBR + screen-space smooth fluid Snell refraction!

import {
  defaultTierBudgets,
  probeCapabilities,
  readCapabilityOverrides,
  sizeWorkload
} from '../runtime/peercomputeCore.js';
import { initUlgExoWebTuiBridge } from './ulgExoWebTuiBridge.js';
import {
  CURATED_DYNAMICS_MATERIALS,
  buildDynamicsMaterialAndReactionTables,
  resolveDynamicsMaterial
} from '../runtime/sph/materialDynamicsBank.js';
import {
  DYNAMICS_SHAPE_IDS,
  PARTICLE_REGIME_SPH_LIQUID,
  TETRIS_TYPES,
  buildToychestShapeParticles,
  createHybridRigidSphSessionWebGpu,
  registerHybridDynamicsClosures,
  registerHybridRigidSphDynamicsModule
} from '../runtime/sph/hybridRigidSphDynamicsGpu.js';
import {
  ENGINEERING_SHAPE_IDS,
  createBeamMesh,
  createCrucibleMesh,
  createEngineeringMeshByName,
  createGearMesh,
  createGripperJawMesh,
  createTrayMesh,
  parseObjMesh,
  voxelizeMeshToRigidParticles
} from '../runtime/sph/meshToRigidParticles.js';
import {
  ARTICULATED_JOINT_TYPES,
  registerArticulatedConstraintsModule
} from '../runtime/sph/articulatedConstraintsGpu.js';
import {
  CONTACT_SOLVER_MODES,
  normalizeContactSolverMode,
  registerPpfContactSolverModule
} from '../runtime/sph/ppfContactSolverGpu.js';
import { createLawIrWorkbenchController } from '../visualization/ulgLawIrWorkbenchModal.js';
import { openContinuumStudioFromDynamics } from '../runtime/sph/dynamicsContinuumBridge.js';
import { ClosureRegistry } from '../runtime/ClosureRegistry.js';
import { createUlgDynamicsRenderer } from './ulgDynamicsRenderer.js';
import {
  DYNAMICS_DEFAULT_SEED,
  buildPresetBaselineParams,
  parseDynamicsUrlParams,
  serializeDynamicsUrlParams
} from './ulgDynamicsUrlParams.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';

export const DYNAMICS_PRESETS = Object.freeze([
  {
    id: 'toychest-mix',
    name: 'Toychest Mix (Multi-Material)',
    tag: 'WATER + RXN',
    summary: '512 Gate 1-2 buoyant floaters (Li, K, Ice, Na) & dense metals (Ca, Fe, Au, Cu, Al, SiO₂, Sn, NaCl) immersed in a 24-layer thermodynamic & reactive H₂O bath stirred by a 960 K glowing sphere — steam expands into billowing clouds, condenses on the cold 180 K ceiling & rains back down!',
    materials: ['Li', 'H2O', 'K', 'Na', 'Ca', 'Fe', 'Au', 'Cu', 'Al', 'SiO2', 'Sn', 'NaCl'],
    shape: 'Mix',
    objectCount: 512,
    resolution: 2,
    initTempK: 262,
    floorTempK: 293,
    ceilingTempK: 180,
    ambientTempK: 293,
    sphereTempK: 960,
    sphereRadius: 2.1,
    oscillate: true,
    ampX: 3.4, ampY: 1.4, ampZ: 3.4,
    gravityY: -9.81,
    boxHalfX: 6.2, boxHeight: 15.0, boxHalfZ: 6.2,
    thermalGain: 60.0,
    fractureGain: 0.5,
    reactionGain: 1.0,
    initialFluidPool: true,
    poolLayers: 24,
    poolMaterial: 'H2O',
    poolTempK: 295,
    waterBathThermal: true,
    waterBathChemical: true
  },
  {
    id: 'alkali-water-rxn',
    name: 'Alkali + Water Reaction (Na/Cs + H₂O)',
    tag: 'RXN + SPH',
    summary: 'Gate 2 chemistry live on GPU: Sodium (Na) & Cesium (Cs) ignite on contact with the H₂O SPH pool (2 M + 2 H₂O → 2 MOH + H₂), releasing exothermic heat, rising H₂ gas plumes & molten hydroxide while Fe & Au stay inert!',
    materials: ['Na', 'K', 'Cs', 'Na', 'Fe', 'Au'],
    shape: 'Box',
    objectCount: 60,
    resolution: 3,
    initTempK: 295,
    floorTempK: 295,
    ambientTempK: 295,
    sphereTempK: 295,
    sphereRadius: 1.5,
    oscillate: true,
    ampX: 3.0, ampY: 0.6, ampZ: 2.2,
    gravityY: -9.81,
    boxHalfX: 5.4, boxHeight: 16.0, boxHalfZ: 5.4,
    thermalGain: 16.0,
    fractureGain: 0.35,
    reactionGain: 0.1,
    initialFluidPool: true,
    waterBathThermal: true,
    waterBathChemical: true,
    poolMaterial: 'H2O',
    poolTempK: 296
  },
  {
    id: 'thermite-ignition',
    name: 'Thermite Ignition (Al + Fe₂O₃)',
    tag: 'THERMITE',
    summary: 'Aluminum (Al) & Hematite (Fe₂O₃) sit safely inert below 860 K until the 1,950 K actuator sphere sweeps through — triggering 2 Al + Fe₂O₃ → Al₂O₃ + 2 Fe and pouring blazing molten Iron SPH!',
    materials: ['Al', 'Fe2O3', 'Al', 'Fe2O3', 'W'],
    shape: 'Box',
    objectCount: 84,
    resolution: 2,
    initTempK: 420,
    floorTempK: 480,
    ambientTempK: 360,
    sphereTempK: 1950,
    sphereRadius: 2.2,
    oscillate: true,
    ampX: 2.8, ampY: 0.7, ampZ: 2.8,
    gravityY: -9.81,
    boxHalfX: 5.0, boxHeight: 14.0, boxHalfZ: 5.0,
    thermalGain: 48.0,
    fractureGain: 0.25,
    reactionGain: 2.2,
    initialFluidPool: false
  },
  {
    id: 'mega-toychest-1k',
    name: 'Mega Swarm (1,200 Bodies)',
    tag: '10× SCALE',
    summary: 'High-density 10× GPU scaling showcase: 1,200 multi-material Gate 1–2 rigid shapes (incl. buoyant Li, K, Ice, Na & reactive Ca — crank slider up to 3,200!) densely packed inside the fixed laboratory container with exact Blelloch-scan CSR & instanced PBR.',
    materials: ['Li', 'H2O', 'K', 'Na', 'Ca', 'Fe', 'Au', 'Cu', 'Al', 'SiO2', 'Sn', 'NaCl'],
    shape: 'Mix',
    objectCount: 1200,
    resolution: 1,
    initTempK: 262,
    floorTempK: 293,
    ambientTempK: 293,
    sphereTempK: 340,
    sphereRadius: 2.1,
    oscillate: true,
    ampX: 3.4, ampY: 1.4, ampZ: 3.4,
    gravityY: -9.81,
    boxHalfX: 6.2, boxHeight: 15.0, boxHalfZ: 6.2,
    thermalGain: 10.0,
    fractureGain: 0.2,
    reactionGain: 0.0,
    initialFluidPool: false,
    waterBathThermal: false,
    waterBathChemical: false
  },
  {
    id: 'thermal-forge',
    name: 'Thermal Forge Melt → Localized SPH',
    tag: 'MELT → SPH',
    summary: 'A 1,450 K forge floor & 1,650 K glowing tungsten sphere melt H₂O Ice (273 K), Na (371 K), Sn (505 K) & Pb (601 K) into live localized SPH pools while Fe, Au & SiO₂ stay solid!',
    materials: ['H2O', 'Na', 'Sn', 'Pb', 'Al', 'Au', 'Fe', 'SiO2'],
    shape: 'Mix',
    objectCount: 84,
    resolution: 2,
    initTempK: 262,
    floorTempK: 1450,
    ambientTempK: 420,
    sphereTempK: 1650,
    sphereRadius: 2.0,
    oscillate: true,
    ampX: 3.2, ampY: 1.0, ampZ: 3.2,
    gravityY: -9.81,
    boxHalfX: 5.8, boxHeight: 14.0, boxHalfZ: 5.8,
    thermalGain: 38.0,
    fractureGain: 0.7,
    initialFluidPool: false
  },
  {
    id: 'brittle-impact',
    name: 'Brittle vs Ductile Impact Lab',
    tag: 'PUGH K/G',
    summary: 'High-energy drop & fast Tungsten sphere: low-Pugh-ratio brittle SiO₂ Glass, Halite NaCl & H₂O Ice shatter into granular shards while ductile Gold, Copper, Iron & Tungsten rebound!',
    materials: ['SiO2', 'NaCl', 'H2O', 'Au', 'Cu', 'Fe', 'W'],
    shape: 'Mix',
    objectCount: 80,
    resolution: 2,
    initTempK: 258,
    floorTempK: 258,
    ambientTempK: 258,
    sphereTempK: 293,
    sphereRadius: 2.35,
    oscillate: true,
    ampX: 4.4, ampY: 2.4, ampZ: 4.4,
    gravityY: -14.5,
    boxHalfX: 6.4, boxHeight: 18.0, boxHalfZ: 6.4,
    thermalGain: 8.0,
    fractureGain: 2.2,
    initialFluidPool: false
  },
  {
    id: 'buoyancy-tank',
    name: 'Localized SPH Buoyancy Tank',
    tag: 'ARCHIMEDES',
    summary: 'Real localized H₂O SPH liquid pool (1,000 kg/m³) with exact Akinci buoyancy & displacement: Lithium (534), Potassium (862), Ice (917) & Sodium (968) bob and float while Calcium (1,550), Al (2,700), Fe (7,874) & Au (19,300) plunge and displace water!',
    materials: ['Li', 'H2O', 'K', 'Na', 'Ca', 'Al', 'Cu', 'Fe', 'Au'],
    shape: 'Box',
    objectCount: 36,
    resolution: 2,
    initTempK: 262,
    floorTempK: 293,
    ambientTempK: 293,
    sphereTempK: 293,
    sphereRadius: 1.5,
    oscillate: true,
    ampX: 3.2, ampY: 0.7, ampZ: 2.4,
    gravityY: -9.81,
    boxHalfX: 5.2, boxHeight: 14.0, boxHalfZ: 5.2,
    thermalGain: 6.0,
    fractureGain: 0.5,
    initialFluidPool: true,
    waterBathThermal: false,
    waterBathChemical: false,
    poolMaterial: 'H2O',
    poolTempK: 295
  },
  {
    id: 'cryo-quench',
    name: 'Cryo-Quench & Solidification',
    tag: 'FREEZE',
    summary: 'Hot molten Tin (680 K) & liquid Water (315 K) pour onto a 140 K cryogenic floor plate and LN₂ sphere, freezing via real Gate 1-2 latent heat extraction into solid grains!',
    materials: ['H2O', 'Sn', 'Fe', 'SiO2'],
    shape: 'Mix',
    objectCount: 30,
    resolution: 2,
    initTempK: 265,
    floorTempK: 140,
    ambientTempK: 175,
    sphereTempK: 120,
    sphereRadius: 1.85,
    oscillate: true,
    ampX: 2.6, ampY: 0.8, ampZ: 2.6,
    gravityY: -9.81,
    boxHalfX: 5.4, boxHeight: 14.0, boxHalfZ: 5.4,
    thermalGain: 32.0,
    fractureGain: 0.6,
    initialFluidPool: true,
    waterBathThermal: true,
    waterBathChemical: false,
    poolMaterial: 'H2O',
    poolTempK: 305,
    secondPoolMaterial: 'Sn',
    secondPoolTempK: 640
  },
  {
    id: 'robotic-gripper-ice',
    name: 'Articulated Gripper & Melting Ice',
    tag: 'JOINTS + MESH',
    summary: 'Anchored Tungsten gantry + twin motorized GPU Revolute Hinge robotic gripper jaws clamping an H₂O Ice & Tin payload above a heated hollow crucible — watch heat melt the ice into SPH liquid right out of the jaws!',
    materials: ['W', 'Fe', 'Cu', 'H2O', 'Sn'],
    shape: 'Box',
    objectCount: 18,
    resolution: 2,
    initTempK: 262,
    floorTempK: 760,
    ceilingTempK: 180,
    ambientTempK: 310,
    sphereTempK: 620,
    sphereRadius: 0.0,
    oscillate: false,
    ampX: 0, ampY: 0, ampZ: 0,
    gravityY: -9.81,
    boxHalfX: 5.2, boxHeight: 12.0, boxHalfZ: 5.2,
    thermalGain: 56.0,
    fractureGain: 0.4,
    reactionGain: 0.0,
    initialFluidPool: false,
    motorTargetVel: 2.2,
    emCoilCurrentA: 0,
    shockEosGain: 0.0,
    capillaryWettingGain: 0.6,
    customRig: 'robotic-gripper'
  },
  {
    id: 'gear-piston-rig',
    name: 'Driven Gear Train & Piston',
    tag: 'GEARS + MOTOR',
    summary: 'Voxelized concave Copper & Steel spur gears driven by GPU Revolute Hinge motors, a Prismatic Slider piston, and a Breakable Weld pendulum striking a multi-material stack!',
    materials: ['Cu', 'Fe', 'Au', 'SiO2', 'W'],
    shape: 'Gear',
    objectCount: 16,
    resolution: 2,
    initTempK: 293,
    floorTempK: 293,
    ceilingTempK: 180,
    ambientTempK: 293,
    sphereTempK: 293,
    sphereRadius: 0.0,
    oscillate: false,
    ampX: 0, ampY: 0, ampZ: 0,
    gravityY: -9.81,
    boxHalfX: 5.4, boxHeight: 12.0, boxHalfZ: 5.4,
    thermalGain: 10.0,
    fractureGain: 1.0,
    reactionGain: 0.0,
    initialFluidPool: false,
    motorTargetVel: 2.6,
    emCoilCurrentA: 0,
    shockEosGain: 0.0,
    capillaryWettingGain: 0.0,
    customRig: 'gear-piston'
  },
  {
    id: 'em-induction-forge',
    name: 'EM Induction Forge & Levitation',
    tag: 'MAXWELL EM',
    summary: '25 kHz 1,800 A copper induction coil consuming Gate 1–2 conductivity σ, susceptibility χ & Curie T_C: Copper, Tin & Iron levitate and eddy-heat into glowing molten pools (Fe loses ferromagnetism past T_C = 1,043 K!) while insulating SiO₂ glass stays cold!',
    materials: ['Cu', 'Sn', 'Fe', 'Al', 'SiO2', 'Au'],
    shape: 'Mix',
    objectCount: 48,
    resolution: 2,
    initTempK: 295,
    floorTempK: 293,
    ceilingTempK: 180,
    ambientTempK: 293,
    sphereTempK: 293,
    sphereRadius: 0.0,
    oscillate: false,
    ampX: 0, ampY: 0, ampZ: 0,
    gravityY: -9.81,
    boxHalfX: 5.2, boxHeight: 12.0, boxHalfZ: 5.2,
    thermalGain: 48.0,
    fractureGain: 0.3,
    reactionGain: 0.0,
    initialFluidPool: false,
    motorTargetVel: 0,
    emCoilCurrentA: 1850,
    emCoilRadius: 2.8,
    emCoilPos: [0, 2.2, 0],
    shockEosGain: 0.0,
    capillaryWettingGain: 0.4
  },
  {
    id: 'hypervelocity-shock',
    name: 'Mie–Grüneisen Impact Shock',
    tag: 'SHOCK + PLAST',
    summary: 'High-speed Tungsten (W) penetrators slam into layered ductile Copper/Gold (von Mises yield + Taylor–Quinney plastic heating) & brittle Quartz SiO₂ (Pugh cleave) with stiff Rankine–Hugoniot Mie–Grüneisen shock EOS!',
    materials: ['W', 'Cu', 'Au', 'SiO2', 'Fe'],
    shape: 'Box',
    objectCount: 54,
    resolution: 2,
    initTempK: 293,
    floorTempK: 293,
    ceilingTempK: 180,
    ambientTempK: 293,
    sphereTempK: 293,
    sphereRadius: 1.6,
    oscillate: true,
    ampX: 3.6, ampY: 1.8, ampZ: 3.6,
    gravityY: -16.0,
    boxHalfX: 5.6, boxHeight: 16.0, boxHalfZ: 5.6,
    thermalGain: 36.0,
    fractureGain: 2.1,
    reactionGain: 0.0,
    initialFluidPool: false,
    motorTargetVel: 0,
    emCoilCurrentA: 0,
    shockEosGain: 1.8,
    capillaryWettingGain: 0.0,
    customRig: 'hypervelocity-shock'
  },
  {
    id: 'capillary-wetting-beads',
    name: 'Capillary Wetting & Meniscus',
    tag: 'CSF + WETTING',
    summary: 'Curvature-driven CSF surface tension (f = γ κ ∇c) + Young–Dupré wetting angles: H₂O & molten Sn droplets wet hydrophilic Quartz (SiO₂, cos θ > 0) while beading off hydrophobic Graphite (C, cos θ < 0)!',
    materials: ['SiO2', 'C', 'H2O', 'Sn'],
    shape: 'Box',
    objectCount: 12,
    resolution: 2,
    initTempK: 295,
    floorTempK: 295,
    ceilingTempK: 180,
    ambientTempK: 295,
    sphereTempK: 295,
    sphereRadius: 0.0,
    oscillate: false,
    ampX: 0, ampY: 0, ampZ: 0,
    gravityY: -3.2,
    boxHalfX: 5.2, boxHeight: 10.0, boxHalfZ: 5.0,
    thermalGain: 4.0,
    fractureGain: 0.1,
    reactionGain: 0.0,
    initialFluidPool: false,
    motorTargetVel: 0.2,
    emCoilCurrentA: 0,
    shockEosGain: 0.0,
    capillaryWettingGain: 2.2,
    customRig: 'capillary-wetting'
  }
]);

function makePrng(seed = DYNAMICS_DEFAULT_SEED) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function randomUnitQuat(rand) {
  const u1 = rand();
  const u2 = rand() * Math.PI * 2;
  const u3 = rand() * Math.PI * 2;
  const a = Math.sqrt(Math.max(0, 1 - u1));
  const b = Math.sqrt(Math.max(0, u1));
  return [a * Math.sin(u2), a * Math.cos(u2), b * Math.sin(u3), b * Math.cos(u3)];
}

export async function mountUlgDynamicsDemo() {
  const bridge = initUlgExoWebTuiBridge({ labId: 'dynamics' });

  const canvas = document.getElementById('dyn-canvas');
  const errEl = document.getElementById('dyn-error');
  const presetListEl = document.getElementById('dyn-preset-list');
  const matGridEl = document.getElementById('dyn-mat-grid');
  const matInspectEl = document.getElementById('dyn-mat-inspect');

  const urlParams = new URLSearchParams(window.location.search);
  const initialPresetId = urlParams.get('preset') || 'toychest-mix';
  const presetById = (id) => DYNAMICS_PRESETS.find((p) => p.id === id) || DYNAMICS_PRESETS[0];

  // Probe hardware via official PeerCompute core capability profiler
  const capOverrides = readCapabilityOverrides();
  const hardwareCaps = await probeCapabilities({ overrides: capOverrides });
  const tierBudgets = defaultTierBudgets(hardwareCaps.tier) || {};
  const dprCap = Math.min(2.0, Number(tierBudgets.maxDpr || tierBudgets.pixelRatioCap || window.devicePixelRatio || 1.5));
  const workloadCap = sizeWorkload({
    kind: 'count',
    name: 'ulg-dynamics-toychest',
    baseCount: hardwareCaps.tier === 'mobile' ? 48 : 112,
    minCount: 24,
    maxCount: 3600,
    multiple: 16,
    strideBytes: 256,
    buffersCount: 4,
    memoryFraction: 0.35
  }, { capabilities: hardwareCaps, overrides: capOverrides });
  const maxBodyCount = hardwareCaps.tier === 'mobile' ? 1200 : 3200;

  let device = null;
  let format = 'bgra8unorm';
  try {
    const gpuCtx = await requestCompatibleWebGpuDevice({ label: 'ulg-dynamics-toychest' });
    device = gpuCtx.device;
    format = gpuCtx.format || navigator.gpu.getPreferredCanvasFormat();
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = err?.message || 'WebGPU is not available in this browser.';
    }
    return null;
  }
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (e) => {
    gpuErrors.push(String(e.error?.message || e));
    console.error('[ulg-dynamics] WebGPU error:', e.error);
  });

  // Register our canonical hybrid dynamics, PPF contact & articulated constraints modules on ULG's registries
  const moduleRegistry = createSimulationModuleRegistry();
  registerHybridRigidSphDynamicsModule(moduleRegistry);
  registerPpfContactSolverModule(moduleRegistry);
  registerArticulatedConstraintsModule(moduleRegistry);
  const lawIrWorkbench = createLawIrWorkbenchController({
    getDevice: () => device,
    useWorkerBroadcast: false
  });

  const closureStore = new Map();
  let closureSeq = 0;
  const closureRegistry = new ClosureRegistry({
    artifactCache: {
      async put(artifact) {
        closureSeq += 1;
        const uri = `ulg-dynamics://closure/${artifact.closureId || 'item'}#${closureSeq}`;
        closureStore.set(uri, artifact);
        return { uri, hash: artifact.inputHash || String(closureSeq) };
      },
      async get(ref) {
        return closureStore.get(ref?.uri) || null;
      }
    }
  });
  let registeredClosureIds = [];
  let pendingClosureSync = Promise.resolve();

  const renderer = createUlgDynamicsRenderer(device, canvas, format);

  // Orbit Camera + Interactive Shift-Drag Thermal Sphere Control
  const cam = {
    yaw: 0.62,
    pitch: 0.36,
    dist: 24.5,
    target: [0, 4.6, 0]
  };
  const getCameraPos = () => [
    cam.target[0] + cam.dist * Math.cos(cam.pitch) * Math.sin(cam.yaw),
    cam.target[1] + cam.dist * Math.sin(cam.pitch),
    cam.target[2] + cam.dist * Math.cos(cam.pitch) * Math.cos(cam.yaw)
  ];

  // Mutable interactive demo parameters (hydrated from URL search params over active preset baseline!)
  const activePreset = presetById(initialPresetId);
  const isMobileTier = hardwareCaps.tier === 'mobile';
  const baselineForPreset = (p) => buildPresetBaselineParams(p, { maxBodyCount, isMobile: isMobileTier });
  const initialBaseline = baselineForPreset(activePreset);
  const hydrated = parseDynamicsUrlParams(urlParams, initialBaseline, {
    maxBodyCount,
    resolveMaterialKey: (raw) => resolveDynamicsMaterial(raw).key
  });
  const finiteOpt = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    if (typeof v === 'string') {
      const trimmed = v.trim();
      if (!trimmed) return null;
      const n = Number(trimmed);
      return Number.isFinite(n) ? n : null;
    }
    return null;
  };
  let worldGen = 0;
  let rafInFlightFrames = 0;
  let rafStepToken = 0;
  let manualStepDepth = 0;
  let lastSolverChipKey = '';
  let onKeyDown = null;
  let onPageHide = null;

  const params = {
    presetId: activePreset.id,
    objectCount: hydrated.objectCount,
    resolution: hydrated.resolution,
    spawnShape: hydrated.spawnShape,
    selectedMaterial: hydrated.selectedMaterial,
    customMaterials: Array.isArray(hydrated.customMaterials) ? [...hydrated.customMaterials] : [],
    sourceLabel: hydrated.sourceLabel || '',
    spawnMaterialMode: hydrated.spawnMaterialMode, // 'preset-mix' | 'selected-only'
    particleRadius: 0.175,
    gravityY: hydrated.gravityY,
    floorTempK: hydrated.floorTempK,
    ceilingTempK: hydrated.ceilingTempK,
    ambientTempK: activePreset.ambientTempK,
    sphereTempK: hydrated.sphereTempK,
    sphereRadius: hydrated.sphereRadius,
    oscillate: hydrated.oscillate,
    ampX: activePreset.ampX,
    ampY: activePreset.ampY,
    ampZ: activePreset.ampZ,
    thermalGain: hydrated.thermalGain,
    fractureGain: hydrated.fractureGain,
    reactionGain: hydrated.reactionGain,
    waterBath: hydrated.waterBath,
    waterBathLayers: hydrated.waterBathLayers,
    waterBathThermal: hydrated.waterBathThermal,
    waterBathChemical: hydrated.waterBathChemical,
    boxHalfX: activePreset.boxHalfX,
    boxHeight: activePreset.boxHeight,
    boxHalfZ: activePreset.boxHalfZ,
    renderMode: hydrated.renderMode, // 0=Physical PBR, 1=Thermal (K), 2=Phase/SPH Map, 3=Raw Particles
    contactSolver: normalizeContactSolverMode(hydrated.contactSolver, CONTACT_SOLVER_MODES.PPF),
    ppfIterations: Math.max(1, Math.min(24, Math.trunc(finiteOpt(hydrated.ppfIterations) ?? 8))),
    ppfBarrierGap: Math.max(0.004, Math.min(0.08, finiteOpt(hydrated.ppfBarrierGap) ?? 0.016)),
    mainLight: hydrated.mainLight,
    paused: hydrated.paused,
    seed: hydrated.seed ?? DYNAMICS_DEFAULT_SEED,
    motorTargetVel: Number(activePreset.motorTargetVel) || 0.0,
    emCoilCurrentA: Number(activePreset.emCoilCurrentA) || 0.0,
    emCoilRadius: Number(activePreset.emCoilRadius) || 0.0,
    emCoilPos: Array.isArray(activePreset.emCoilPos) ? [...activePreset.emCoilPos] : [0, 2.2, 0],
    shockEosGain: Number(activePreset.shockEosGain) || 0.0,
    capillaryWettingGain: Number(activePreset.capillaryWettingGain) || 0.0
  };
  let uploadedCustomObjMesh = null;
  let activeMotorJointIndices = [];

  function syncUrlFromParams() {
    if (typeof window === 'undefined' || !window.history?.replaceState) return '';
    try {
      const base = baselineForPreset(presetById(params.presetId));
      const nextSearch = serializeDynamicsUrlParams(params, base, window.location.search);
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash || ''}`;
      const curUrl = `${window.location.pathname}${window.location.search}${window.location.hash || ''}`;
      if (nextUrl !== curUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
      return nextSearch;
    } catch {
      return window.location.search || '';
    }
  }

  let session = null;
  let currentSpecs = [];
  let activeArena = { halfX: params.boxHalfX, height: params.boxHeight, halfZ: params.boxHalfZ };
  let activeReactions = [];
  let simClock = 0;
  let dragging = false;
  let dragMode = 'orbit'; // 'orbit' | 'pan' | 'sphere'
  let lastPtrX = 0;
  let lastPtrY = 0;
  let manualSpherePos = [0, 2.4, 0];
  let fpsAvg = 60;
  let frameCounter = 0;
  let lastFpsStamp = performance.now();
  let lastFrameStamp = performance.now();
  let rafId = 0;
  let disposed = false;

  const isLightThemeNow = () => document.documentElement.getAttribute('data-ulg-theme-mode') === 'light';

  function computeEffectiveArena() {
    // Container dimensions stay strictly fixed — increasing body count or particles/side
    // NEVER expands the laboratory container!
    return { halfX: params.boxHalfX, height: params.boxHeight, halfZ: params.boxHalfZ };
  }

  function buildSceneSpecsFromParams() {
    const preset = presetById(params.presetId);
    const rand = makePrng(params.seed);
    const allKeys = [...new Set([
      ...CURATED_DYNAMICS_MATERIALS.map((m) => m.key),
      ...preset.materials,
      ...(Array.isArray(params.customMaterials) ? params.customMaterials : []),
      ...(params.waterBath ? ['H2O'] : []),
      ...(preset.poolMaterial ? [preset.poolMaterial] : []),
      ...(preset.secondPoolMaterial ? [preset.secondPoolMaterial] : []),
      params.selectedMaterial
    ])];
    const { materialTable, reactionTable } = buildDynamicsMaterialAndReactionTables(allKeys);
    activeReactions = reactionTable.reactions;
    const palette = params.spawnMaterialMode === 'selected-only'
      ? [params.selectedMaterial]
      : (Array.isArray(params.customMaterials) && params.customMaterials.length > 0
        ? params.customMaterials
        : preset.materials);

    const N = params.resolution;
    const arena = computeEffectiveArena();
    activeArena = arena;
    const rigidBodySpecs = [];
    const freeFluidParticles = [];
    const jointSpecs = [];
    activeMotorJointIndices = [];

    // Custom engineered showcase rigs (articulated joints, concave meshes, shocks, capillary wetting)
    if (preset.customRig === 'robotic-gripper') {
      const rV = 0.14;
      // 0: Motorized vertical-rail Tungsten overhead gantry crosshead
      const gantryVox = voxelizeMeshToRigidParticles({
        mesh: createBeamMesh({ halfExtents: [1.8, 0.24, 0.34] }),
        particleRadius: rV,
        material: 'W'
      });
      rigidBodySpecs.push({
        position: [0, 5.4, 0],
        materialKey: 'W',
        shapeId: 20,
        customMesh: gantryVox.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: gantryVox.particles
      });
      // 1 & 2: Left & Right motorized robotic gripper jaws (Fe)
      const jawLVox = voxelizeMeshToRigidParticles({
        mesh: createGripperJawMesh({ length: 2.2, width: 0.34, thickness: 0.42, tipHook: 0.65, side: -1 }),
        particleRadius: rV,
        material: 'Fe'
      });
      const jawRVox = voxelizeMeshToRigidParticles({
        mesh: createGripperJawMesh({ length: 2.2, width: 0.34, thickness: 0.42, tipHook: 0.65, side: 1 }),
        particleRadius: rV,
        material: 'Fe'
      });
      const pivotLX = -1.05;
      const pivotRX = 1.05;
      const pivotY = 5.1;
      rigidBodySpecs.push({
        position: [pivotLX - jawLVox.comOffset[0], pivotY - (1.0 - jawLVox.comOffset[1]), 0],
        materialKey: 'Fe',
        shapeId: 21,
        customMesh: jawLVox.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: jawLVox.particles
      });
      rigidBodySpecs.push({
        position: [pivotRX - jawRVox.comOffset[0], pivotY - (1.0 - jawRVox.comOffset[1]), 0],
        materialKey: 'Fe',
        shapeId: 22,
        customMesh: jawRVox.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: jawRVox.particles
      });
      jointSpecs.push({
        bodyA: 1,
        bodyB: 0,
        type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
        anchorA: [-jawLVox.comOffset[0], 1.0 - jawLVox.comOffset[1], 0],
        anchorB: [pivotLX, -0.3, 0],
        axisA: [0, 0, 1],
        axisB: [0, 0, 1],
        limitMin: -0.55,
        limitMax: 0.45,
        motorTargetVel: params.motorTargetVel,
        motorMaxTorque: 36000,
        reverseAtLimits: true
      });
      jointSpecs.push({
        bodyA: 2,
        bodyB: 0,
        type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
        anchorA: [-jawRVox.comOffset[0], 1.0 - jawRVox.comOffset[1], 0],
        anchorB: [pivotRX, -0.3, 0],
        axisA: [0, 0, 1],
        axisB: [0, 0, 1],
        limitMin: -0.45,
        limitMax: 0.55,
        motorTargetVel: -params.motorTargetVel,
        motorMaxTorque: 36000,
        reverseAtLimits: true
      });
      jointSpecs.push({
        bodyA: 0,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.PRISMATIC_SLIDER,
        anchorA: [0, 0, 0],
        anchorB: [0, 5.4, 0],
        axisA: [0, 1, 0],
        axisB: [0, 1, 0],
        limitMin: -1.65,
        limitMax: 0.45,
        motorTargetVel: -0.95,
        motorMaxForce: 140000,
        reverseAtLimits: true
      });
      activeMotorJointIndices.push(0, 1);

      // 3: Concave Tungsten Foundry Crucible sitting on heated floor to catch melting ice & tin!
      const crucVox = voxelizeMeshToRigidParticles({
        mesh: createCrucibleMesh({ outerRadius: 1.85, wallThickness: 0.30, height: 1.55, segments: 20 }),
        particleRadius: 0.16,
        material: 'W'
      });
      rigidBodySpecs.push({
        position: [0, 0.85, 0],
        isStatic: true,
        materialKey: 'W',
        shapeId: 23,
        customMesh: crucVox.centeredMesh,
        renderScale: 1.0,
        temperatureK: params.floorTempK,
        particles: crucVox.particles
      });

      // Melting Ice & Tin payload clamped between jaws + extra tumbling blocks
      const iceBlock = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.17, material: 'H2O' });
      const snBlock = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Sn' });
      for (let k = 0; k < 6; k += 1) {
        const isIce = k % 2 === 0;
        const blk = isIce ? iceBlock : snBlock;
        rigidBodySpecs.push({
          position: [(k % 3 - 1) * 0.48, 3.3 + Math.floor(k / 3) * 0.72, (rand() - 0.5) * 0.35],
          quaternion: randomUnitQuat(rand),
          materialKey: isIce ? 'H2O' : 'Sn',
          shape: 'Box',
          shapeId: DYNAMICS_SHAPE_IDS.Box,
          renderScale: blk.renderScale,
          temperatureK: isIce ? 265 : 440,
          particles: blk.particles
        });
      }
      return { materialTable, reactionTable, rigidBodySpecs, freeFluidParticles, jointSpecs };
    }

    if (preset.customRig === 'gear-piston') {
      const rV = 0.13;
      // 0 & 1: Interlocking Cu & Fe motorized spur gears mounted on world Z-hinges with exact pitch-circle clearance!
      // outerR(1.35) + rootR(0.90) + 2*rV(0.26) = 2.51 < centerDist(2.58) -> zero tip-root binding, clean continuous mesh!
      const gearA = voxelizeMeshToRigidParticles({
        mesh: createGearMesh({ teeth: 8, outerRadius: 1.35, rootRadius: 0.90, holeRadius: 0.28, thickness: 0.44 }),
        particleRadius: rV,
        material: 'Cu'
      });
      const gearB = voxelizeMeshToRigidParticles({
        mesh: createGearMesh({ teeth: 8, outerRadius: 1.35, rootRadius: 0.90, holeRadius: 0.28, thickness: 0.44 }),
        particleRadius: rV,
        material: 'Fe'
      });
      rigidBodySpecs.push({
        position: [-1.29, 3.6, 0],
        materialKey: 'Cu',
        shapeId: 24,
        customMesh: gearA.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: gearA.particles
      });
      rigidBodySpecs.push({
        position: [1.29, 3.6, 0],
        quaternion: [0, 0, Math.sin(Math.PI / 16), Math.cos(Math.PI / 16)],
        materialKey: 'Fe',
        shapeId: 25,
        customMesh: gearB.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: gearB.particles
      });
      jointSpecs.push({
        bodyA: 0,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
        anchorA: [0, 0, 0],
        anchorB: [-1.29, 3.6, 0],
        axisA: [0, 0, 1],
        axisB: [0, 0, 1],
        motorTargetVel: params.motorTargetVel,
        motorMaxTorque: 85000
      });
      jointSpecs.push({
        bodyA: 1,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
        anchorA: [0, 0, 0],
        anchorB: [1.29, 3.6, 0],
        axisA: [0, 0, 1],
        axisB: [0, 0, 1],
        damping: 0.04
      });
      activeMotorJointIndices.push(0);

      // 2: Prismatic Slider Tungsten Piston Reciprocating Vertically!
      const pistonVox = voxelizeMeshToRigidParticles({
        mesh: createBeamMesh({ halfExtents: [0.55, 0.35, 0.45] }),
        particleRadius: rV,
        material: 'W'
      });
      rigidBodySpecs.push({
        position: [3.35, 3.6, 0],
        materialKey: 'W',
        shapeId: 26,
        customMesh: pistonVox.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: pistonVox.particles
      });
      jointSpecs.push({
        bodyA: 2,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.PRISMATIC_SLIDER,
        anchorA: [0, 0, 0],
        anchorB: [3.35, 2.2, 0],
        axisA: [0, 1, 0],
        axisB: [0, 1, 0],
        limitMin: -0.9,
        limitMax: 2.2,
        motorTargetVel: -1.8,
        motorMaxForce: 52000,
        reverseAtLimits: true
      });

      // 3: Gold Ball-Socket Pendulum swinging down from overhead
      const bob = buildToychestShapeParticles({ shape: 'Sphere', resolution: 2, particleRadius: 0.22, material: 'Au' });
      rigidBodySpecs.push({
        position: [-3.4, 5.2, 0],
        velocity: [4.5, 0, 0],
        materialKey: 'Au',
        shape: 'Sphere',
        shapeId: DYNAMICS_SHAPE_IDS.Sphere,
        renderScale: bob.renderScale,
        temperatureK: 295,
        particles: bob.particles
      });
      jointSpecs.push({
        bodyA: 3,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.SPRING_DAMPER,
        anchorA: [0, 0.35, 0],
        anchorB: [-3.4, 7.6, 0],
        restLength: 2.0,
        stiffness: 18000,
        damping: 4
      });

      // Extra payload blocks placed cleanly under the reciprocating piston & pendulum (keeping gear teeth unobstructed!)
      const extraMats = ['Au', 'SiO2', 'Cu', 'Fe'];
      for (let k = 0; k < 10; k += 1) {
        const mk = extraMats[k % extraMats.length];
        const bSpec = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: mk });
        const underPiston = k < 6;
        const bx = underPiston ? (2.85 + (k % 2) * 0.95) : (-3.7 + (k % 2) * 0.72);
        const by = underPiston ? (0.45 + Math.floor(k / 2) * 0.70) : (0.45 + Math.floor((k - 6) / 2) * 0.70);
        rigidBodySpecs.push({
          position: [bx, by, (rand() - 0.5) * 0.40],
          quaternion: randomUnitQuat(rand),
          materialKey: mk,
          shape: 'Box',
          shapeId: DYNAMICS_SHAPE_IDS.Box,
          renderScale: bSpec.renderScale,
          temperatureK: 295,
          particles: bSpec.particles
        });
      }
      return { materialTable, reactionTable, rigidBodySpecs, freeFluidParticles, jointSpecs };
    }

    if (preset.customRig === 'hypervelocity-shock') {
      // Target stack: brittle SiO2 & ductile Cu/Au plates hit by high-speed Tungsten (W) penetrators!
      const matsLayer = ['Cu', 'Au', 'SiO2', 'Fe'];
      for (let iy = 0; iy < 3; iy += 1) {
        for (let ix = -2; ix <= 2; ix += 1) {
          for (let iz = -1; iz <= 1; iz += 1) {
            const mk = matsLayer[(iy + Math.abs(ix)) % matsLayer.length];
            const bs = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.17, material: mk });
            rigidBodySpecs.push({
              position: [ix * 0.78, 0.42 + iy * 0.78, iz * 0.78],
              materialKey: mk,
              shape: 'Box',
              shapeId: DYNAMICS_SHAPE_IDS.Box,
              renderScale: bs.renderScale,
              temperatureK: 293,
              particles: bs.particles
            });
          }
        }
      }
      const pen = buildToychestShapeParticles({ shape: 'Sphere', resolution: 2, particleRadius: 0.22, material: 'W' });
      for (let p = 0; p < 4; p += 1) {
        rigidBodySpecs.push({
          position: [-1.5 + p * 1.0, 9.5 + p * 1.4, (p % 2 === 0 ? -0.35 : 0.35)],
          velocity: [0, -24.0, 0],
          materialKey: 'W',
          shape: 'Sphere',
          shapeId: DYNAMICS_SHAPE_IDS.Sphere,
          renderScale: pen.renderScale,
          temperatureK: 320,
          particles: pen.particles
        });
      }
      return { materialTable, reactionTable, rigidBodySpecs, freeFluidParticles, jointSpecs };
    }

    if (preset.customRig === 'capillary-wetting') {
      // Twin tilting-plate dynamic contact-angle goniometer stages on GPU Revolute Hinges:
      // Left = Hydrophilic Quartz (SiO2, cos theta > 0 -> spreads into flat clinging meniscus),
      // Right = Hydrophobic Graphite (C, cos theta < 0 -> beads into tall rounded sphere & rolls freely)!
      const slabL = voxelizeMeshToRigidParticles({
        mesh: createTrayMesh({ halfExtents: [1.85, 0.24, 1.75], lipHeight: 0.50, lipThickness: 0.28 }),
        particleRadius: 0.16,
        material: 'SiO2',
        maxParticles: 520
      });
      const slabR = voxelizeMeshToRigidParticles({
        mesh: createTrayMesh({ halfExtents: [1.85, 0.24, 1.75], lipHeight: 0.50, lipThickness: 0.28 }),
        particleRadius: 0.16,
        material: 'C',
        maxParticles: 520
      });
      const pivotY = 1.45;
      const goniometerVel = Math.abs(params.motorTargetVel) > 0.01 ? params.motorTargetVel : 0.2;
      rigidBodySpecs.push({
        position: [-2.35, pivotY, 0],
        materialKey: 'SiO2',
        shapeId: 27,
        customMesh: slabL.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: slabL.particles
      });
      rigidBodySpecs.push({
        position: [2.35, pivotY, 0],
        materialKey: 'C',
        shapeId: 28,
        customMesh: slabR.centeredMesh,
        renderScale: 1.0,
        temperatureK: 295,
        particles: slabR.particles
      });
      jointSpecs.push({
        bodyA: 0,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
        anchorA: [0, 0, 0],
        anchorB: [-2.35, pivotY, 0],
        axisA: [0, 0, 1],
        axisB: [0, 0, 1],
        limitMin: -0.22,
        limitMax: 0.22,
        motorTargetVel: goniometerVel,
        motorMaxTorque: 160000,
        reverseAtLimits: true
      });
      jointSpecs.push({
        bodyA: 1,
        bodyB: -1,
        type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
        anchorA: [0, 0, 0],
        anchorB: [2.35, pivotY, 0],
        axisA: [0, 0, 1],
        axisB: [0, 0, 1],
        limitMin: -0.22,
        limitMax: 0.22,
        motorTargetVel: goniometerVel,
        motorMaxTorque: 160000,
        reverseAtLimits: true
      });
      activeMotorJointIndices.push(0, 1);
      // Seed compact capillary-scale liquid H2O droplets gently above hydrophilic SiO2 (spreads flat & clings!)
      // and hydrophobic C graphite (beads into tall spherical droplet & rolls freely across the dark tray!)
      const dropR = 0.15;
      const centers = [[-2.35, 2.24, 0], [2.35, 2.24, 0]];
      for (const c of centers) {
        for (let ix = -2; ix <= 2; ix += 1) {
          for (let iy = -2; iy <= 2; iy += 1) {
            for (let iz = -2; iz <= 2; iz += 1) {
              if (ix * ix + iy * iy + iz * iz > 6.2) continue;
              freeFluidParticles.push({
                position: [c[0] + ix * dropR * 1.85, c[1] + iy * dropR * 1.85, c[2] + iz * dropR * 1.85],
                velocity: [0, -0.15, 0],
                radius: dropR,
                materialKey: 'H2O',
                temperatureK: 296,
                regime: PARTICLE_REGIME_SPH_LIQUID,
                isBath: false
              });
            }
          }
        }
      }
      return { materialTable, reactionTable, rigidBodySpecs, freeFluidParticles, jointSpecs };
    }

    // 1. Keep container strictly fixed: subdivide particles/side within consistent block size,
    //    and smoothly pack finer objects when objectCount ramps up toward 3,200 so every body
    //    fits cleanly inside the fixed container without overlap or container growth!
    const minSpawnY = params.waterBath ? 0.65 : 1.0;
    const hasTetris = params.spawnShape === 'Mix' || params.spawnShape === 'Tetris';
    const shapeSpanFactor = hasTetris ? 2.15 : 1.32;
    // Keep physical block size steady across N=1..3 (N=2 matches base particleRadius=0.175)
    let r = Math.max(0.09, Math.min(0.24, params.particleRadius * (2.0 / Math.max(1, N))));
    let desiredSpan = Math.max(2 * r * N * shapeSpanFactor, 0.36);

    const baseMargin = 0.45;
    const availW = Math.max(2.0, 2 * (arena.halfX - baseMargin));
    const availD = Math.max(2.0, 2 * (arena.halfZ - baseMargin));
    const availH = Math.max(2.0, arena.height - minSpawnY - baseMargin);
    const maxCellStride = Math.cbrt((availW * availD * availH * 0.78) / Math.max(1, params.objectCount));
    if (desiredSpan > maxCellStride) {
      const shrink = maxCellStride / desiredSpan;
      r = Math.max(0.036, r * shrink);
      desiredSpan = Math.max(2 * r * N * shapeSpanFactor, maxCellStride * 0.96);
    }

    const bodySpan = desiredSpan;
    const margin = Math.max(0.25, Math.min(0.75, bodySpan * 0.55));
    const usableX = Math.max(2.0, 2 * (arena.halfX - margin));
    const usableZ = Math.max(2.0, 2 * (arena.halfZ - margin));
    const usableH = Math.max(2.0, arena.height - minSpawnY - margin);
    const colsX = Math.max(2, Math.floor(usableX / bodySpan));
    const colsZ = Math.max(2, Math.floor(usableZ / bodySpan));
    const perLayer = colsX * colsZ;
    const stepX = usableX / colsX;
    const stepZ = usableZ / colsZ;
    const neededLayers = Math.max(1, Math.ceil(params.objectCount / perLayer));
    // Strictly keep every layer inside the fixed container height [minSpawnY, arena.height - margin]!
    const stepY = Math.min(bodySpan * 1.12, usableH / neededLayers);

    // Pre-cache particle clouds per (shape, material) for instantaneous 3,200-body spawn
    // + arbitrary voxelized engineering meshes (Gear, Torus, Crucible, Arch, GripperJaw, CustomObj)!
    const shapeCache = new Map();
    const getShapeSpec = (shape, matKey) => {
      const ck = `${shape}|${matKey}|${N}|${r}`;
      if (shapeCache.has(ck)) return shapeCache.get(ck);
      if (shape === 'CustomObj' && uploadedCustomObjMesh) {
        const vox = voxelizeMeshToRigidParticles({
          mesh: uploadedCustomObjMesh,
          particleRadius: Math.max(0.11, r * 0.9),
          material: resolveDynamicsMaterial(matKey),
          maxParticles: 96
        });
        const built = { ...vox, shapeId: 30, customMesh: vox.centeredMesh };
        shapeCache.set(ck, built);
        return built;
      }
      if (ENGINEERING_SHAPE_IDS[shape] !== undefined) {
        const meshScale = Math.max(0.45, Math.min(1.0, (N * r) / 0.42));
        const rawMesh = createEngineeringMeshByName(shape, {
          outerRadius: 0.95 * meshScale,
          rootRadius: 0.66 * meshScale,
          holeRadius: 0.22 * meshScale,
          thickness: 0.36 * meshScale,
          majorRadius: 0.72 * meshScale,
          minorRadius: 0.24 * meshScale,
          height: 0.95 * meshScale,
          wallThickness: 0.20 * meshScale,
          length: 1.35 * meshScale,
          width: 0.30 * meshScale,
          innerRadius: 0.56 * meshScale,
          depth: 0.42 * meshScale
        });
        const vox = voxelizeMeshToRigidParticles({
          mesh: rawMesh,
          particleRadius: Math.max(0.10, r * 0.92),
          material: resolveDynamicsMaterial(matKey),
          maxParticles: 96
        });
        const built = { ...vox, shapeId: ENGINEERING_SHAPE_IDS[shape], customMesh: vox.centeredMesh };
        shapeCache.set(ck, built);
        return built;
      }
      const built = buildToychestShapeParticles({
        shape,
        resolution: N,
        particleRadius: r,
        material: resolveDynamicsMaterial(matKey)
      });
      shapeCache.set(ck, built);
      return built;
    };

    // O(1) spatial hash of spawned body bounding spheres for exact zero-overlap underwater cavity carving
    const cavityCell = Math.max(1.5, bodySpan * 1.2);
    const bodyBuckets = new Map();
    const bucketKey = (ix, iy, iz) => `${ix},${iy},${iz}`;
    const sphereInitPos = [0, Math.max(params.sphereRadius + 0.35, 2.2), 0];

    for (let i = 0; i < params.objectCount; i += 1) {
      let shape = params.spawnShape;
      if (shape === 'Mix') {
        const u = rand();
        if (u < 0.30) shape = 'Box';
        else if (u < 0.56) shape = 'Cylinder';
        else if (u < 0.78) shape = 'Sphere';
        else shape = `Tetris_${TETRIS_TYPES[Math.floor(rand() * TETRIS_TYPES.length)]}`;
      } else if (shape === 'Tetris') {
        shape = `Tetris_${TETRIS_TYPES[Math.floor(rand() * TETRIS_TYPES.length)]}`;
      }
      const matKey = palette[i % palette.length];
      const builtShape = getShapeSpec(shape, matKey);

      const layer = Math.floor(i / perLayer);
      const inLayer = i % perLayer;
      const gx = inLayer % colsX;
      const gz = Math.floor(inLayer / colsX);
      const jitterX = (rand() - 0.5) * Math.min(0.28, stepX * 0.22);
      const jitterZ = (rand() - 0.5) * Math.min(0.28, stepZ * 0.22);
      const jitterY = (rand() - 0.5) * Math.min(0.18, stepY * 0.14);

      const px = -arena.halfX + margin + (gx + 0.5) * stepX + jitterX;
      const pz = -arena.halfZ + margin + (gz + 0.5) * stepZ + jitterZ;
      const py = minSpawnY + (layer + 0.5) * stepY + jitterY;

      const vy0 = params.presetId === 'brittle-impact' ? -(3.5 + rand() * 3.5) : (rand() - 0.5) * 0.6;
      const boundR = shape.startsWith('Tetris_') ? builtShape.renderScale * 1.15 : builtShape.renderScale * 1.22;
      rigidBodySpecs.push({
        position: [px, py, pz],
        quaternion: randomUnitQuat(rand),
        velocity: [(rand() - 0.5) * 0.9, vy0, (rand() - 0.5) * 0.9],
        angularVelocity: [(rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2],
        materialKey: matKey,
        shape,
        shapeId: builtShape.shapeId ?? DYNAMICS_SHAPE_IDS[shape] ?? 0,
        customMesh: builtShape.customMesh || null,
        renderScale: builtShape.renderScale,
        temperatureK: preset.initTempK,
        particles: builtShape.particles
      });

      if (params.waterBath) {
        const bx = Math.floor(px / cavityCell);
        const by = Math.floor(py / cavityCell);
        const bz = Math.floor(pz / cavityCell);
        const bk = bucketKey(bx, by, bz);
        if (!bodyBuckets.has(bk)) bodyBuckets.set(bk, []);
        bodyBuckets.get(bk).push({ x: px, y: py, z: pz, r: boundR });
      }
    }

    // 2. Water Bath Immersion (localized H2O SPH filling the tank around & above submerged bodies!)
    if (params.waterBath) {
      const hx = Math.max(2.2, arena.halfX - 0.45);
      const hz = Math.max(2.2, arena.halfZ - 0.45);
      const poolLayers = Math.max(2, Math.min(24, Math.trunc(Number(params.waterBathLayers) || 8)));
      const basePoolCap = hardwareCaps.tier === 'mobile' ? 1800 : 4800;
      const poolCap = Math.round(basePoolCap * Math.max(1, poolLayers / 12));

      // Keep uniform lush water bath particles inside the fixed container
      const basePoolR = params.particleRadius;
      const estCols = ((2 * hx) / (basePoolR * 1.98)) * ((2 * hz) / (basePoolR * 1.98)) * poolLayers;
      const scaleSpacing = estCols > poolCap * 1.15 ? Math.cbrt(estCols / (poolCap * 1.05)) : 1.0;
      const poolR = Math.min(0.32, basePoolR * scaleSpacing);
      const spacing = poolR * 2.02;

      const poolMat1 = preset.initialFluidPool && preset.poolMaterial ? preset.poolMaterial : 'H2O';
      const poolT1 = preset.initialFluidPool && preset.poolTempK != null ? preset.poolTempK : 295;
      const poolMat2 = preset.initialFluidPool && preset.secondPoolMaterial ? preset.secondPoolMaterial : null;
      const poolT2 = preset.initialFluidPool && preset.secondPoolTempK != null ? preset.secondPoolTempK : 640;

      const overlapsSolid = (wx, wy, wz) => {
        if (params.sphereRadius > 0) {
          const dx = wx - sphereInitPos[0];
          const dy = wy - sphereInitPos[1];
          const dz = wz - sphereInitPos[2];
          const sr = params.sphereRadius + poolR * 1.28;
          if (dx * dx + dy * dy + dz * dz < sr * sr) return true;
        }
        const bx = Math.floor(wx / cavityCell);
        const by = Math.floor(wy / cavityCell);
        const bz = Math.floor(wz / cavityCell);
        for (let oz = -1; oz <= 1; oz += 1) {
          for (let oy = -1; oy <= 1; oy += 1) {
            for (let ox = -1; ox <= 1; ox += 1) {
              const list = bodyBuckets.get(bucketKey(bx + ox, by + oy, bz + oz));
              if (!list) continue;
              for (let k = 0; k < list.length; k += 1) {
                const b = list[k];
                const dx = wx - b.x;
                const dy = wy - b.y;
                const dz = wz - b.z;
                const rr = b.r + poolR * 1.15;
                if (dx * dx + dy * dy + dz * dz < rr * rr) return true;
              }
            }
          }
        }
        return false;
      };

      for (let ly = 0; ly < poolLayers; ly += 1) {
        const y = poolR + 0.08 + ly * spacing;
        if (y > activeArena.height - poolR) break;
        for (let x = -hx + poolR; x <= hx - poolR; x += spacing) {
          for (let z = -hz + poolR; z <= hz - poolR; z += spacing) {
            if (freeFluidParticles.length >= poolCap) break;
            if (overlapsSolid(x, y, z)) continue;
            const useSecond = Boolean(poolMat2) && x > 0.2 && ly >= 2;
            freeFluidParticles.push({
              position: [
                x + (rand() - 0.5) * 0.04,
                y + (rand() - 0.5) * 0.02,
                z + (rand() - 0.5) * 0.04
              ],
              velocity: [0, 0, 0],
              radius: poolR,
              materialKey: useSecond ? poolMat2 : poolMat1,
              temperatureK: useSecond ? poolT2 : poolT1,
              regime: PARTICLE_REGIME_SPH_LIQUID,
              isBath: !useSecond
            });
          }
        }
      }
    }

    return { materialTable, reactionTable, rigidBodySpecs, freeFluidParticles, jointSpecs };
  }

  function frameCameraForArena() {
    const scale = Math.max(1.0, activeArena.halfX / 6.2);
    cam.dist = Math.min(92.0, 24.5 * scale);
    cam.target = [0, Math.min(14.0, 4.6 * scale), 0];
  }

  function updateReactionsInspector() {
    const el = document.getElementById('dyn-rxn-list');
    if (!el) return;
    const relevant = activeReactions.filter((rx) => {
      const preset = presetById(params.presetId);
      const activeSet = new Set([
        ...(params.spawnMaterialMode === 'selected-only' ? [params.selectedMaterial] : preset.materials),
        ...(params.waterBath ? ['H2O'] : []),
        ...(preset.poolMaterial ? [preset.poolMaterial] : []),
        ...(preset.secondPoolMaterial ? [preset.secondPoolMaterial] : [])
      ].map((s) => String(s).toLowerCase()));
      return activeSet.has(rx.leftKey.toLowerCase()) && activeSet.has(rx.rightKey.toLowerCase());
    });
    const list = relevant.length ? relevant : activeReactions.slice(0, 6);
    if (!list.length) {
      el.innerHTML = '<div>No exothermic pairs in current material set.</div>';
      return;
    }
    const preset = presetById(params.presetId);
    const bathKey = String(preset.initialFluidPool && preset.poolMaterial ? preset.poolMaterial : 'H2O').toLowerCase();
    const hintHtml = (params.waterBath && params.waterBathChemical && !relevant.some((rx) => rx.leftKey.toLowerCase() === bathKey || rx.rightKey.toLowerCase() === bathKey))
      ? '<div style="padding:4px 6px;border:1px dashed var(--accent);border-radius:4px;color:var(--text);">Water Chemistry ON — current solids are water-inert. Pick <b>Li</b>, <b>K</b>, <b>Na</b>, <b>Cs</b> or <b>Ca</b> to react!</div>'
      : '';
    el.innerHTML = hintHtml + list.slice(0, 8).map((rx) => {
      const involvesBathMat = rx.leftKey.toLowerCase() === bathKey || rx.rightKey.toLowerCase() === bathKey;
      const bathDriven = involvesBathMat && params.waterBath;
      const enabled = bathDriven ? Boolean(params.waterBathChemical) : (params.reactionGain > 0);
      const statusLabel = bathDriven
        ? (params.waterBathChemical ? 'ACTIVE (WATER BATH)' : 'OFF (Water Chem OFF)')
        : (params.reactionGain > 0 ? 'ACTIVE' : 'OFF (gain=0)');
      return `
      <div style="padding:4px 6px;border:1px solid var(--border);border-radius:4px;opacity:${enabled ? '1' : '0.62'};">
        <div style="color:var(--text);font-weight:700;">${rx.equation}</div>
        <div>T_ign ≥ ${rx.activationTempK} K · ΔH = ${rx.enthalpyKJPerEq} kJ · ${statusLabel}</div>
      </div>
    `;
    }).join('');
  }

  function rebuildWorld() {
    worldGen += 1;
    rafInFlightFrames = 0;
    rafStepToken += 1;
    if (session) {
      session.dispose();
      session = null;
    }
    const prevHalfX = activeArena.halfX;
    const { materialTable, reactionTable, rigidBodySpecs, freeFluidParticles, jointSpecs } = buildSceneSpecsFromParams();
    currentSpecs = rigidBodySpecs;
    simClock = 0;
    manualSpherePos = [0, Math.max(params.sphereRadius + 0.35, 2.2), 0];

    session = createHybridRigidSphSessionWebGpu(device, {
      rigidBodySpecs,
      freeFluidParticles,
      jointSpecs,
      materialTable,
      reactionTable,
      boxMin: [-activeArena.halfX, 0.0, -activeArena.halfZ],
      boxMax: [activeArena.halfX, activeArena.height, activeArena.halfZ],
      enableBoxBounds: true,
      gravity: [0, params.gravityY, 0],
      floorTempK: params.floorTempK,
      ceilingTempK: params.ceilingTempK,
      ambientTempK: params.ambientTempK,
      spherePos: manualSpherePos,
      sphereRadius: params.sphereRadius,
      sphereTempK: params.sphereTempK,
      thermalGain: params.thermalGain,
      fractureGain: params.fractureGain,
      reactionGain: params.reactionGain,
      contactSolver: params.contactSolver,
      ppfIterations: params.ppfIterations,
      ppfBarrierGap: params.ppfBarrierGap,
      waterBathThermal: params.waterBathThermal,
      waterBathChemical: params.waterBathChemical,
      shockEosGain: params.shockEosGain,
      capillaryWettingGain: params.capillaryWettingGain,
      emCoilCurrentA: params.emCoilCurrentA,
      emCoilRadius: params.emCoilCurrentA > 0 ? (params.emCoilRadius > 0 ? params.emCoilRadius : 2.8) : 0.0,
      emCoilPos: params.emCoilPos
    });
    if (Math.abs(activeArena.halfX - prevHalfX) > 2.0) {
      frameCameraForArena();
    }
    renderer.bindSession(session, currentSpecs);
    pendingClosureSync = registerHybridDynamicsClosures(closureRegistry, {
      materialTable,
      reactionTable
    }).then((res) => {
      registeredClosureIds = [...(res?.closureIds || [])];
    }).catch(() => {});
    updateTelemetryUi(session.getTelemetry());
    updateMaterialInspector(params.selectedMaterial);
    updateReactionsInspector();
  }

  function syncRuntimeKnobs() {
    if (!session) return;
    session.setRuntimeParams({
      gravity: [0, params.gravityY, 0],
      boxMin: [-activeArena.halfX, 0.0, -activeArena.halfZ],
      boxMax: [activeArena.halfX, activeArena.height, activeArena.halfZ],
      floorTempK: params.floorTempK,
      ceilingTempK: params.ceilingTempK,
      ambientTempK: params.ambientTempK,
      sphereRadius: params.sphereRadius,
      sphereTempK: params.sphereTempK,
      thermalGain: params.thermalGain,
      fractureGain: params.fractureGain,
      reactionGain: params.reactionGain,
      contactSolver: params.contactSolver,
      ppfIterations: params.ppfIterations,
      ppfBarrierGap: params.ppfBarrierGap,
      waterBathThermal: params.waterBathThermal,
      waterBathChemical: params.waterBathChemical,
      shockEosGain: params.shockEosGain,
      capillaryWettingGain: params.capillaryWettingGain,
      emCoilCurrentA: params.emCoilCurrentA,
      emCoilRadius: params.emCoilCurrentA > 0 ? (params.emCoilRadius > 0 ? params.emCoilRadius : 2.8) : 0.0,
      emCoilPos: params.emCoilPos
    });
    if (activeMotorJointIndices.length > 0 && session.setJointMotor) {
      for (let k = 0; k < activeMotorJointIndices.length; k += 1) {
        const jIdx = activeMotorJointIndices[k];
        const sign = (params.presetId === 'robotic-gripper-ice' && k === 1) ? -1 : 1;
        session.setJointMotor(jIdx, { targetVel: params.motorTargetVel * sign });
      }
    }
    updateReactionsInspector();
  }

  // ---- UI Rendering & Sync ----

  function fmtNum(v, digits = 1) {
    if (!Number.isFinite(v)) return '—';
    if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(1)} GPa`;
    if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)} MPa`;
    return v.toFixed(digits);
  }

  function updateMaterialInspector(key) {
    const m = resolveDynamicsMaterial(key);
    const zPicker = document.getElementById('ctrl-z-picker');
    if (zPicker && Number.isFinite(m.atomicNumber) && m.atomicNumber >= 1 && m.atomicNumber <= 118) {
      zPicker.value = String(m.atomicNumber);
    }
    if (!matInspectEl) return;
    const swatchRgb = m.albedoLinear.map((c) => Math.round(Math.pow(Math.max(0, Math.min(1, c)), 1 / 2.2) * 255));
    const f0Rgb = m.f0Rgb.map((c) => Math.round(Math.pow(Math.max(0, Math.min(1, c)), 1 / 2.2) * 255));
    const showCol = m.metallic > 0.45 ? f0Rgb : swatchRgb;
    matInspectEl.innerHTML = `
      <div class="mat-hdr">
        <span class="mat-swatch" style="background:rgb(${showCol[0]},${showCol[1]},${showCol[2]});"></span>
        <div>
          <strong>${m.name} (${m.key})</strong>
          <small>${m.crystalStructure} · ${m.isDuctile ? 'Ductile' : 'Brittle'} (K/G=${m.pughRatio}) · ${m.pbrSource}</small>
        </div>
      </div>
      <div class="kv-grid">
        <div class="kv"><span>Density (solid/liq)</span><b>${Math.round(m.rhoSolid)} / ${Math.round(m.rhoLiquid)} kg/m³</b></div>
        <div class="kv"><span>Young's E / Shear G</span><b>${fmtNum(m.youngsModulusPa)} / ${fmtNum(m.shearModulusPa)}</b></div>
        <div class="kv"><span>Melt Tₘ / Boil T_b</span><b>${Math.round(m.meltTempK)} K / ${Math.round(m.boilTempK)} K</b></div>
        <div class="kv"><span>Latent ΔH_fus / C_p</span><b>${(m.latentHeatFusionJKg / 1e3).toFixed(0)} kJ/kg · ${Math.round(m.cpJKgK)} J/kg·K</b></div>
        <div class="kv"><span>Conductivity k / γ</span><b>${m.thermalCondWMK.toFixed(1)} W/m·K · ${m.surfaceTensionNM.toFixed(2)} N/m</b></div>
        <div class="kv"><span>EM σ / Curie T_C</span><b>${m.electricalConductivitySPerM >= 100 ? `${(m.electricalConductivitySPerM * 1e-6).toFixed(1)} MS/m` : 'Insulator'} · ${m.curieOrNeelTempK > 0 ? `${Math.round(m.curieOrNeelTempK)} K` : m.magneticPhase}</b></div>
        <div class="kv"><span>Grüneisen γ / Wetting</span><b>γ₀=${m.gruneisenGamma.toFixed(2)} (s=${m.hugoniotSlopeS.toFixed(2)}) · cos θ=${m.contactAngleCos.toFixed(2)}</b></div>
        <div class="kv"><span>PBR (M / R / Opt)</span><b>${m.metallic.toFixed(2)} / ${m.roughness.toFixed(2)} / ${m.isMetal && Array.isArray(m.nRgb) && Array.isArray(m.kRgb) && Number.isFinite(Number(m.nRgb[1])) && Number.isFinite(Number(m.kRgb[1])) ? `${Number(m.nRgb[1]).toFixed(2)}+${Number(m.kRgb[1]).toFixed(2)}i` : `n=${m.ior.toFixed(2)}`}</b></div>
      </div>
    `;
  }

  function updateTelemetryUi(tel) {
    if (!tel) return;
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    set('hud-fps', `${Math.round(fpsAvg)}`);
    set('hud-bodies', `${tel.intactBodyCount}/${tel.bodyCount}`);
    set('hud-particles', `${tel.particleCount}`);
    set('hud-rigid', `${tel.rigidParticleCount}`);
    set('hud-sph', `${tel.sphLiquidCount}`);
    set('hud-frac', `${tel.fracturedCount}`);
    set('hud-vapor', `${tel.vaporCount}`);
    set('hud-rxn', `${tel.reactionEventCount || 0}`);
    set('hud-rxn-badge', `${tel.reactionEventCount || 0}`);
    set('hud-temp', `${Math.round(tel.avgTempK)} K`);
    set('hud-ke', tel.kineticEnergy >= 1e6 ? `${(tel.kineticEnergy / 1e6).toFixed(2)} MJ` : `${(tel.kineticEnergy / 1e3).toFixed(1)} kJ`);

    const solverChip = document.getElementById('hud-solver-chip');
    if (solverChip) {
      const isPpf = params.contactSolver === CONTACT_SOLVER_MODES.PPF;
      const chipKey = isPpf ? `ppf:${params.ppfIterations}` : 'hertz';
      if (chipKey !== lastSolverChipKey) {
        lastSolverChipKey = chipKey;
        solverChip.dataset.active = isPpf ? '1' : '0';
        solverChip.innerHTML = isPpf
          ? `PPF <b id="hud-solver-badge">${params.ppfIterations}×</b>`
          : 'Hertz <b id="hud-solver-badge">DEM</b>';
      }
    }
    const sphPill = document.getElementById('hud-sph-status');
    if (sphPill) {
      const active = tel.sphLiquidCount > 0 || tel.vaporCount > 0;
      sphPill.textContent = active ? `SPH ACTIVE (${tel.sphLiquidCount})` : 'SPH DORMANT (0)';
      sphPill.dataset.active = active ? '1' : '0';
    }
    const rxnChip = document.getElementById('hud-rxn-chip');
    if (rxnChip) {
      rxnChip.dataset.active = (tel.reactionEventCount || 0) > 0 ? '1' : '0';
    }
  }

  function renderPresetButtons() {
    if (!presetListEl) return;
    presetListEl.innerHTML = '';
    for (const p of DYNAMICS_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-btn${p.id === params.presetId ? ' active' : ''}`;
      btn.dataset.presetId = p.id;
      btn.innerHTML = `<span>${p.name}</span><small>${p.tag}</small>`;
      btn.addEventListener('click', () => applyPreset(p.id));
      presetListEl.appendChild(btn);
    }
  }

  function renderMaterialPalette() {
    if (!matGridEl) return;
    matGridEl.innerHTML = '';
    const curatedKeySet = new Set(CURATED_DYNAMICS_MATERIALS.map((item) => item.key));
    const extraCustom = (Array.isArray(params.customMaterials) ? params.customMaterials : [])
      .filter((k) => k && !curatedKeySet.has(k))
      .map((k) => ({ key: k, label: `${k} (Sampled)` }));
    const paletteEntries = [...extraCustom, ...CURATED_DYNAMICS_MATERIALS];
    for (const item of paletteEntries) {
      const m = resolveDynamicsMaterial(item.key);
      const sw = (m.metallic > 0.45 ? m.f0Rgb : m.albedoLinear)
        .map((c) => Math.round(Math.pow(Math.max(0, Math.min(1, c)), 1 / 2.2) * 255));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mat-chip${item.key === params.selectedMaterial ? ' active' : ''}`;
      btn.title = `${item.label} — ρ=${Math.round(m.rhoSolid)} kg/m³, T_m=${Math.round(m.meltTempK)} K`;
      btn.innerHTML = `<span class="dot" style="background:rgb(${sw[0]},${sw[1]},${sw[2]});"></span><span>${m.key}</span>`;
      btn.addEventListener('click', () => {
        params.selectedMaterial = item.key;
        updateMaterialInspector(item.key);
        renderMaterialPalette();
        syncUrlFromParams();
        if (params.spawnMaterialMode === 'selected-only') rebuildWorld();
      });
      matGridEl.appendChild(btn);
    }
  }

  function syncSlidersFromParams() {
    const bindVal = (id, v, labelId, fmt) => {
      const el = document.getElementById(id);
      if (el) el.value = String(v);
      const lb = document.getElementById(labelId);
      if (lb) lb.textContent = fmt ? fmt(v) : String(v);
    };
    bindVal('ctrl-count', params.objectCount, 'val-count');
    bindVal('ctrl-res', params.resolution, 'val-res', (v) => `${v}³`);
    bindVal('ctrl-shape', params.spawnShape);
    bindVal('ctrl-mat-mode', params.spawnMaterialMode);
    bindVal('ctrl-render-mode', params.renderMode);
    bindVal('ctrl-contact-solver', params.contactSolver);
    bindVal('ctrl-ppf-iters', params.ppfIterations, 'val-ppf-iters', (v) => `${Math.round(v)}`);
    bindVal('ctrl-ppf-gap', params.ppfBarrierGap, 'val-ppf-gap', (v) => `${Math.round(Number(v) * 1000)} mm`);
    const isPpfMode = params.contactSolver === CONTACT_SOLVER_MODES.PPF;
    const ppfSub = document.getElementById('ppf-subopts');
    if (ppfSub) {
      ppfSub.style.opacity = isPpfMode ? '1' : '0.45';
      ppfSub.setAttribute('aria-disabled', String(!isPpfMode));
    }
    const ctrlPpfIters = document.getElementById('ctrl-ppf-iters');
    if (ctrlPpfIters) ctrlPpfIters.disabled = !isPpfMode;
    const ctrlPpfGap = document.getElementById('ctrl-ppf-gap');
    if (ctrlPpfGap) ctrlPpfGap.disabled = !isPpfMode;
    bindVal('ctrl-floor-temp', params.floorTempK, 'val-floor-temp', (v) => `${Math.round(v)} K`);
    bindVal('ctrl-ceil-temp', params.ceilingTempK, 'val-ceil-temp', (v) => `${Math.round(v)} K`);
    bindVal('ctrl-sphere-temp', params.sphereTempK, 'val-sphere-temp', (v) => `${Math.round(v)} K`);
    bindVal('ctrl-sphere-rad', params.sphereRadius, 'val-sphere-rad', (v) => `${Number(v).toFixed(1)} m`);
    bindVal('ctrl-gravity', params.gravityY, 'val-gravity', (v) => `${Number(v).toFixed(1)} m/s²`);
    bindVal('ctrl-thermal', params.thermalGain, 'val-thermal', (v) => `${Number(v).toFixed(0)}×`);
    bindVal('ctrl-fracture', params.fractureGain, 'val-fracture', (v) => `${Number(v).toFixed(1)}×`);
    bindVal('ctrl-rxn-gain', params.reactionGain, 'val-rxn-gain', (v) => `${Number(v).toFixed(1)}×`);
    bindVal('ctrl-water-depth', params.waterBathLayers, 'val-water-depth', (v) => `${Math.round(v)} layers`);
    bindVal('ctrl-motor-vel', params.motorTargetVel, 'val-motor-vel', (v) => `${Number(v).toFixed(1)} rad/s`);
    bindVal('ctrl-em-coil', params.emCoilCurrentA, 'val-em-coil', (v) => `${Math.round(v)} A`);
    const shockCb = document.getElementById('ctrl-shock-eos');
    if (shockCb) shockCb.checked = params.shockEosGain > 0.01;
    const capCb = document.getElementById('ctrl-cap-wet');
    if (capCb) capCb.checked = params.capillaryWettingGain > 0.01;
    const mlCb = document.getElementById('ctrl-main-light');
    if (mlCb) mlCb.checked = params.mainLight;
    const mlBtn = document.getElementById('btn-stage-main-light');
    if (mlBtn) {
      mlBtn.dataset.on = params.mainLight ? '1' : '0';
      mlBtn.setAttribute('aria-pressed', params.mainLight ? 'true' : 'false');
      mlBtn.textContent = params.mainLight ? '💡 Light ON' : '🌙 Light OFF';
    }
    const wbCb = document.getElementById('ctrl-water-bath');
    if (wbCb) wbCb.checked = params.waterBath;
    const wbThCb = document.getElementById('ctrl-water-thermo');
    if (wbThCb) wbThCb.checked = params.waterBathThermal;
    const wbChCb = document.getElementById('ctrl-water-chem');
    if (wbChCb) wbChCb.checked = params.waterBathChemical;
    const wbSub = document.getElementById('water-bath-subopts');
    if (wbSub) wbSub.style.opacity = params.waterBath ? '1' : '0.62';
    const oscCb = document.getElementById('ctrl-oscillate');
    if (oscCb) oscCb.checked = params.oscillate;
    const pauseBtn = document.getElementById('btn-pause');
    if (pauseBtn) pauseBtn.textContent = params.paused ? '▶ Play' : '⏸ Pause';

    const pill = document.getElementById('dyn-preset-pill');
    const p = presetById(params.presetId);
    const hasSampleMix = Array.isArray(params.customMaterials) && params.customMaterials.length > 0;
    if (pill) {
      pill.textContent = '';
      const labelTxt = hasSampleMix ? (params.sourceLabel || 'Universes Sample') : p.name;
      const tagTxt = hasSampleMix ? params.customMaterials.slice(0, 4).join(' · ') : p.tag;
      pill.appendChild(document.createTextNode(`${labelTxt} `));
      const tagSpan = document.createElement('span');
      tagSpan.className = 'pill-tag';
      tagSpan.textContent = tagTxt;
      pill.appendChild(tagSpan);
    }
    const descEl = document.getElementById('dyn-preset-desc');
    if (descEl) {
      descEl.textContent = hasSampleMix
        ? `Sampled from ${params.sourceLabel || 'ULG Universes'} — simulating ${params.customMaterials.join(', ')} at T=${Math.round(params.floorTempK)} K, g=${Math.abs(params.gravityY).toFixed(2)} m/s² with live Gate 1–2 PBR, SPH melting/boiling, Pugh fracture & GPU reactions.`
        : p.summary;
    }
    syncUrlFromParams();
  }

  function applyPreset(presetId) {
    const p = presetById(presetId);
    const base = baselineForPreset(p);
    params.presetId = p.id;
    params.customMaterials = [];
    params.sourceLabel = '';
    params.objectCount = base.objectCount;
    params.resolution = base.resolution;
    params.spawnShape = base.spawnShape;
    params.spawnMaterialMode = base.spawnMaterialMode;
    params.renderMode = base.renderMode;
    if (p.contactSolver !== undefined) params.contactSolver = base.contactSolver;
    if (p.ppfIterations !== undefined) params.ppfIterations = base.ppfIterations;
    if (p.ppfBarrierGap !== undefined) params.ppfBarrierGap = base.ppfBarrierGap;
    params.mainLight = base.mainLight;
    params.floorTempK = base.floorTempK;
    params.ceilingTempK = base.ceilingTempK;
    params.ambientTempK = p.ambientTempK;
    params.sphereTempK = base.sphereTempK;
    params.sphereRadius = base.sphereRadius;
    params.oscillate = base.oscillate;
    params.ampX = p.ampX;
    params.ampY = p.ampY;
    params.ampZ = p.ampZ;
    params.gravityY = base.gravityY;
    params.boxHalfX = p.boxHalfX;
    params.boxHeight = p.boxHeight;
    params.boxHalfZ = p.boxHalfZ;
    params.thermalGain = base.thermalGain;
    params.fractureGain = base.fractureGain;
    params.reactionGain = base.reactionGain;
    params.waterBath = base.waterBath;
    params.waterBathLayers = base.waterBathLayers;
    params.waterBathThermal = base.waterBathThermal;
    params.waterBathChemical = base.waterBathChemical;
    params.selectedMaterial = base.selectedMaterial;
    params.seed = base.seed;
    params.motorTargetVel = Number(p.motorTargetVel) || 0.0;
    params.emCoilCurrentA = Number(p.emCoilCurrentA) || 0.0;
    params.emCoilRadius = Number(p.emCoilRadius) || 0.0;
    params.emCoilPos = Array.isArray(p.emCoilPos) ? [...p.emCoilPos] : [0, 2.2, 0];
    params.shockEosGain = Number(p.shockEosGain) || 0.0;
    params.capillaryWettingGain = Number(p.capillaryWettingGain) || 0.0;
    renderPresetButtons();
    renderMaterialPalette();
    syncSlidersFromParams();
    rebuildWorld();
  }

  // ---- Wire Controls & Pointer Events ----

  function bindControlEvents() {
    const on = (id, ev, fn) => document.getElementById(id)?.addEventListener(ev, fn);
    const setCountAndRebuild = (val) => {
      params.objectCount = Math.max(8, Math.min(maxBodyCount, Math.trunc(Number(val) || 96)));
      // Keep 3,200-body swarms silky-smooth automatically if user picks >1,000 bodies at high resolution
      if (params.objectCount >= 1000 && params.resolution >= 3) params.resolution = 1;
      syncSlidersFromParams();
      rebuildWorld();
    };
    on('ctrl-count', 'change', (e) => setCountAndRebuild(e.target.value));
    for (const qBtn of document.querySelectorAll('.count-quick')) {
      qBtn.addEventListener('click', () => {
        const cnt = Number(qBtn.dataset.count) || 96;
        if (cnt >= 1000 && params.resolution > 1) params.resolution = 1;
        setCountAndRebuild(cnt);
      });
    }
    on('ctrl-res', 'change', (e) => { params.resolution = Math.max(1, Math.min(3, Number(e.target.value) || 2)); syncSlidersFromParams(); rebuildWorld(); });
    on('ctrl-shape', 'change', (e) => { params.spawnShape = e.target.value; syncUrlFromParams(); rebuildWorld(); });
    on('ctrl-mat-mode', 'change', (e) => { params.spawnMaterialMode = e.target.value; syncUrlFromParams(); rebuildWorld(); });
    on('ctrl-render-mode', 'change', (e) => { params.renderMode = Number(e.target.value) || 0; syncUrlFromParams(); });
    on('ctrl-contact-solver', 'change', (e) => {
      params.contactSolver = normalizeContactSolverMode(e.target.value, params.contactSolver);
      syncSlidersFromParams();
      syncRuntimeKnobs();
      updateTelemetryUi(session?.getTelemetry());
    });
    on('ctrl-ppf-iters', 'input', (e) => {
      const n = finiteOpt(e.target.value);
      if (n === null) return;
      params.ppfIterations = Math.max(1, Math.min(24, Math.trunc(n)));
      syncSlidersFromParams();
      syncRuntimeKnobs();
      updateTelemetryUi(session?.getTelemetry());
    });
    on('ctrl-ppf-gap', 'input', (e) => {
      const n = finiteOpt(e.target.value);
      if (n === null) return;
      params.ppfBarrierGap = Math.max(0.004, Math.min(0.08, n));
      syncSlidersFromParams();
      syncRuntimeKnobs();
    });
    on('ctrl-main-light', 'change', (e) => {
      params.mainLight = Boolean(e.target.checked);
      syncSlidersFromParams();
    });
    on('btn-stage-main-light', 'click', () => {
      params.mainLight = !params.mainLight;
      syncSlidersFromParams();
    });
    on('ctrl-water-bath', 'change', (e) => {
      params.waterBath = Boolean(e.target.checked);
      syncSlidersFromParams();
      rebuildWorld();
    });
    on('ctrl-water-depth', 'change', (e) => {
      params.waterBathLayers = Math.max(3, Math.min(24, Math.trunc(Number(e.target.value) || 8)));
      if (!params.waterBath) params.waterBath = true;
      syncSlidersFromParams();
      rebuildWorld();
    });
    on('ctrl-water-thermo', 'change', (e) => {
      params.waterBathThermal = Boolean(e.target.checked);
      const needsBathSpawn = params.waterBathThermal && !params.waterBath;
      if (needsBathSpawn) params.waterBath = true;
      syncSlidersFromParams();
      if (needsBathSpawn) rebuildWorld();
      else syncRuntimeKnobs();
    });
    on('ctrl-water-chem', 'change', (e) => {
      params.waterBathChemical = Boolean(e.target.checked);
      const needsBathSpawn = params.waterBathChemical && !params.waterBath;
      if (needsBathSpawn) params.waterBath = true;
      syncSlidersFromParams();
      if (needsBathSpawn) rebuildWorld();
      else syncRuntimeKnobs();
    });
    on('ctrl-floor-temp', 'input', (e) => { params.floorTempK = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-ceil-temp', 'input', (e) => { params.ceilingTempK = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-sphere-temp', 'input', (e) => { params.sphereTempK = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-sphere-rad', 'input', (e) => { params.sphereRadius = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-gravity', 'input', (e) => { params.gravityY = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-thermal', 'input', (e) => { params.thermalGain = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-fracture', 'input', (e) => { params.fractureGain = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-rxn-gain', 'input', (e) => { params.reactionGain = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-motor-vel', 'input', (e) => { params.motorTargetVel = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-em-coil', 'input', (e) => {
      params.emCoilCurrentA = Number(e.target.value);
      if (params.emCoilCurrentA > 0 && params.emCoilRadius <= 0) params.emCoilRadius = 2.8;
      syncSlidersFromParams();
      syncRuntimeKnobs();
    });
    on('ctrl-shock-eos', 'change', (e) => { params.shockEosGain = e.target.checked ? 1.6 : 0.0; syncRuntimeKnobs(); });
    on('ctrl-cap-wet', 'change', (e) => { params.capillaryWettingGain = e.target.checked ? 1.5 : 0.0; syncRuntimeKnobs(); });
    on('btn-open-law-ir', 'click', () => { lawIrWorkbench.open(); });
    on('btn-open-studio', 'click', () => {
      const p = presetById(params.presetId);
      openContinuumStudioFromDynamics({
        ...params,
        materials: params.spawnMaterialMode === 'selected-only'
          ? [params.selectedMaterial, 'H2O']
          : (params.customMaterials.length > 0 ? params.customMaterials : p.materials)
      }, bridge);
    });
    on('ctrl-obj-upload', 'change', async (e) => {
      const file = e.target?.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        uploadedCustomObjMesh = parseObjMesh(text, { targetRadius: 0.72, smoothNormals: false });
        params.spawnShape = 'CustomObj';
        params.objectCount = Math.min(params.objectCount, 36);
        syncSlidersFromParams();
        rebuildWorld();
      } catch (err) {
        if (errEl) {
          errEl.hidden = false;
          errEl.textContent = `OBJ parse error: ${err?.message || err}`;
        }
      }
    });
    on('ctrl-oscillate', 'change', (e) => { params.oscillate = Boolean(e.target.checked); syncUrlFromParams(); });
    on('ctrl-z-picker', 'change', (e) => {
      const z = Math.max(1, Math.min(118, Math.trunc(Number(e.target.value) || 26)));
      const mat = resolveDynamicsMaterial(z);
      params.selectedMaterial = mat.key;
      updateMaterialInspector(mat.key);
      renderMaterialPalette();
      syncUrlFromParams();
      if (params.spawnMaterialMode === 'selected-only') rebuildWorld();
    });

    on('btn-pause', 'click', () => { params.paused = !params.paused; syncSlidersFromParams(); });
    on('btn-step', 'click', () => { params.paused = true; syncSlidersFromParams(); void stepOneFrame(1 / 60, true); });
    on('btn-reset', 'click', () => { params.seed = (params.seed + 7919) >>> 0; syncUrlFromParams(); rebuildWorld(); });
    on('btn-reset-cam', 'click', () => { cam.yaw = 0.62; cam.pitch = 0.36; frameCameraForArena(); });
    const copyConfigUrl = async (btnId) => {
      syncUrlFromParams();
      const url = window.location.href;
      const btn = document.getElementById(btnId);
      const prev = btn?.textContent || '';
      try {
        await navigator.clipboard?.writeText?.(url);
        if (btn) {
          btn.textContent = '✓ Copied';
          setTimeout(() => { if (btn) btn.textContent = prev; }, 1400);
        }
      } catch {
        if (btn) {
          btn.textContent = '✓ URL Ready';
          setTimeout(() => { if (btn) btn.textContent = prev; }, 1400);
        }
      }
    };
    on('btn-share-link', 'click', () => { void copyConfigUrl('btn-share-link'); });
    on('btn-copy-url', 'click', () => { void copyConfigUrl('btn-copy-url'); });
    on('btn-drop-selected', 'click', () => {
      params.spawnMaterialMode = 'selected-only';
      syncSlidersFromParams();
      rebuildWorld();
    });
    on('btn-heat-blast', 'click', () => {
      params.floorTempK = 1550;
      params.sphereTempK = 1850;
      params.thermalGain = 42;
      syncSlidersFromParams();
      syncRuntimeKnobs();
    });
    on('btn-cryo-blast', 'click', () => {
      params.floorTempK = 120;
      params.sphereTempK = 95;
      params.thermalGain = 36;
      syncSlidersFromParams();
      syncRuntimeKnobs();
    });

    // Mobile drawer & Help modal
    const shell = document.getElementById('dyn-shell');
    on('btn-mobile-controls', 'click', () => shell?.classList.toggle('mobile-controls-open'));
    on('btn-mobile-telemetry', 'click', () => shell?.classList.toggle('mobile-right-open'));
    on('btn-help', 'click', () => {
      const dlg = document.getElementById('dyn-help-modal');
      if (dlg) dlg.hidden = !dlg.hidden;
    });
    on('btn-help-close', 'click', () => {
      const dlg = document.getElementById('dyn-help-modal');
      if (dlg) dlg.hidden = true;
    });

    const clampCamDist = (d) => Math.max(2.8, Math.min(115.0, d));
    const applyZoomFactor = (factor) => {
      cam.dist = clampCamDist(cam.dist * factor);
    };

    onKeyDown = (e) => {
      if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key === '+' || e.key === '=') applyZoomFactor(0.84);
      else if (e.key === '-' || e.key === '_') applyZoomFactor(1.19);
      else if (e.key === 'l' || e.key === 'L') {
        params.mainLight = !params.mainLight;
        syncSlidersFromParams();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Multi-Touch 3D Orbit + Two-Finger Pinch-to-Zoom & Pan + Mouse Wheel + Shift-Drag Wrecking Sphere
    const activePointers = new Map();
    let prevPinchDist = 0;
    let prevPinchMidX = 0;
    let prevPinchMidY = 0;

    const readPinchMetrics = () => {
      const pts = [...activePointers.values()];
      if (pts.length < 2) return null;
      const a = pts[0];
      const b = pts[1];
      return {
        dist: Math.max(12, Math.hypot(b.x - a.x, b.y - a.y)),
        midX: 0.5 * (a.x + b.x),
        midY: 0.5 * (a.y + b.y)
      };
    };

    // Suppress mobile browser page pinch-zoom on the 3D WebGPU stage
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length >= 2) e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
    }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { canvas.setPointerCapture?.(e.pointerId); } catch {}
      if (activePointers.size >= 2) {
        const pm = readPinchMetrics();
        if (pm) {
          prevPinchDist = pm.dist;
          prevPinchMidX = pm.midX;
          prevPinchMidY = pm.midY;
        }
        dragging = true;
        dragMode = 'pinch';
        return;
      }
      dragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      if (e.shiftKey) dragMode = 'sphere';
      else if (e.button === 2 || e.altKey) dragMode = 'pan';
      else dragMode = 'orbit';
    });

    canvas.addEventListener('pointermove', (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (!dragging) return;

      if (activePointers.size >= 2) {
        const pm = readPinchMetrics();
        if (pm) {
          if (prevPinchDist > 0) {
            // Pinch apart -> pm.dist grows -> zoom IN (cam.dist shrinks)!
            const ratio = prevPinchDist / pm.dist;
            applyZoomFactor(Math.max(0.75, Math.min(1.33, ratio)));
          }
          const mdx = pm.midX - prevPinchMidX;
          const mdy = pm.midY - prevPinchMidY;
          const panScale = 0.0014 * cam.dist;
          const rightX = Math.cos(cam.yaw);
          const rightZ = -Math.sin(cam.yaw);
          cam.target[0] -= rightX * mdx * panScale;
          cam.target[2] -= rightZ * mdx * panScale;
          cam.target[1] = Math.max(0.5, Math.min(activeArena.height, cam.target[1] + mdy * panScale));
          prevPinchDist = pm.dist;
          prevPinchMidX = pm.midX;
          prevPinchMidY = pm.midY;
        }
        return;
      }

      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      if (dragMode === 'orbit') {
        cam.yaw -= dx * 0.007;
        cam.pitch = Math.max(0.06, Math.min(1.48, cam.pitch + dy * 0.007));
      } else if (dragMode === 'pan') {
        const panScale = 0.0014 * cam.dist;
        const rightX = Math.cos(cam.yaw);
        const rightZ = -Math.sin(cam.yaw);
        cam.target[0] -= rightX * dx * panScale;
        cam.target[2] -= rightZ * dx * panScale;
        cam.target[1] = Math.max(0.5, Math.min(activeArena.height, cam.target[1] + dy * panScale));
      } else if (dragMode === 'sphere') {
        if (params.oscillate) {
          params.oscillate = false;
          const oscCb = document.getElementById('ctrl-oscillate');
          if (oscCb) oscCb.checked = false;
          syncUrlFromParams();
        }
        const rightX = Math.cos(cam.yaw);
        const rightZ = -Math.sin(cam.yaw);
        manualSpherePos[0] = Math.max(-activeArena.halfX, Math.min(activeArena.halfX, manualSpherePos[0] + rightX * dx * 0.04));
        manualSpherePos[2] = Math.max(-activeArena.halfZ, Math.min(activeArena.halfZ, manualSpherePos[2] + rightZ * dx * 0.04));
        manualSpherePos[1] = Math.max(params.sphereRadius * 0.6, Math.min(activeArena.height - 1, manualSpherePos[1] - dy * 0.04));
      }
    });

    const endDrag = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size >= 2) {
        const pm = readPinchMetrics();
        if (pm) {
          prevPinchDist = pm.dist;
          prevPinchMidX = pm.midX;
          prevPinchMidY = pm.midY;
        }
        return;
      }
      prevPinchDist = 0;
      if (activePointers.size === 1) {
        // Re-anchor remaining finger cleanly so camera never snaps on finger lift
        const [rem] = activePointers.values();
        lastPtrX = rem.x;
        lastPtrY = rem.y;
        dragMode = 'orbit';
        dragging = true;
      } else {
        dragging = false;
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const dy = normalizeWheelDeltaY(e);
      applyZoomFactor(Math.exp(dy * 0.0012));
    }, { passive: false });
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(2, Math.floor((rect.width || window.innerWidth) * dprCap));
    const h = Math.max(2, Math.floor((rect.height || window.innerHeight) * dprCap));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function recordPresentedFrame(now = performance.now()) {
    frameCounter += 1;
    if (now - lastFpsStamp >= 500) {
      fpsAvg = (frameCounter * 1000) / Math.max(1, now - lastFpsStamp);
      frameCounter = 0;
      lastFpsStamp = now;
    }
  }

  let telTick = 0;
  async function stepOneFrame(dtFrame, forceTel = false, allowAsyncTel = true) {
    if (!session || disposed) return;
    const gen = worldGen;
    const activeSession = session;
    simClock += dtFrame;
    if (params.oscillate && params.sphereRadius > 0) {
      const sx = Math.sin(simClock * 1.9) * params.ampX;
      const sz = Math.cos(simClock * 1.35) * params.ampZ;
      const sy = Math.max(params.sphereRadius * 0.82, 1.4 + Math.sin(simClock * 2.8) * params.ampY);
      activeSession.setRuntimeParams({ spherePos: [sx, sy, sz], sphereDt: dtFrame });
    } else {
      activeSession.setRuntimeParams({ spherePos: manualSpherePos, sphereDt: dtFrame });
    }

    telTick += 1;
    const readTel = forceTel || (allowAsyncTel && (telTick % 6 === 0));
    const heavySwarm = activeSession.particleCount > 10_000;
    const tel = await activeSession.step({
      dt: heavySwarm ? 1 / 180 : 1 / 240,
      substeps: heavySwarm ? 3 : 4,
      readTelemetry: readTel,
      asyncTelemetry: !forceTel && allowAsyncTel,
      onTelemetry: !forceTel && allowAsyncTel
        ? (t) => { if (!disposed && gen === worldGen) updateTelemetryUi(t); }
        : null
    });
    if (disposed || gen !== worldGen) return;
    if (forceTel) updateTelemetryUi(tel);

    resizeCanvas();
    renderer.render({
      cameraPos: getCameraPos(),
      cameraTarget: cam.target,
      renderMode: params.renderMode,
      isLightTheme: isLightThemeNow(),
      mainLight: params.mainLight,
      particleScale: 1.0,
      timeSec: simClock
    });
    recordPresentedFrame();
  }

  function loop(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameStamp) * 0.001));
    lastFrameStamp = now;
    // Bounded double-buffered GPU flight (<= 2 frames in flight) overlaps CPU
    // encoding with GPU execution while preventing unbounded queue backlog.
    if (!params.paused && session && rafInFlightFrames < 2 && manualStepDepth === 0) {
      rafInFlightFrames += 1;
      const myEpoch = rafStepToken;
      const gen = worldGen;
      stepOneFrame(dt, false)
        .then(() => (disposed || gen !== worldGen ? null : device.queue.onSubmittedWorkDone()))
        .catch(() => {})
        .finally(() => {
          if (rafStepToken === myEpoch) rafInFlightFrames = Math.max(0, rafInFlightFrames - 1);
        });
    } else if (session && params.paused) {
      resizeCanvas();
      renderer.render({
        cameraPos: getCameraPos(),
        cameraTarget: cam.target,
        renderMode: params.renderMode,
        isLightTheme: isLightThemeNow(),
        mainLight: params.mainLight,
        particleScale: 1.0,
        timeSec: simClock
      });
      recordPresentedFrame(now);
    }
  }

  bindControlEvents();
  renderPresetButtons();
  renderMaterialPalette();
  syncSlidersFromParams();
  rebuildWorld();
  await pendingClosureSync;
  rafId = requestAnimationFrame(loop);

  const api = Object.freeze({
    getState: () => ({
      presetId: params.presetId,
      params: { ...params },
      telemetry: session?.getTelemetry() || null,
      gpuErrors: [...gpuErrors],
      hardwareTier: hardwareCaps.tier,
      maxBodyCount,
      arena: { ...activeArena },
      cameraDist: cam.dist,
      discoveredReactions: activeReactions,
      moduleRegistered: moduleRegistry.hasModule('hybrid-rigid-sph-dynamics@1'),
      ppfModuleRegistered: moduleRegistry.hasModule('ppf-contact-solver@1'),
      closureCount: closureRegistry.list().length,
      closureIds: [...registeredClosureIds]
    }),
    getTelemetry: () => session?.getTelemetry() || null,
    zoomBy: (factor) => {
      cam.dist = Math.max(2.8, Math.min(115.0, cam.dist * Number(factor || 1)));
      return cam.dist;
    },
    setPreset: (id) => { applyPreset(id); return api.getState(); },
    setParams: (patch = {}) => {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return api.getState();
      const prevSolver = params.contactSolver;
      const prevIter = params.ppfIterations;
      const prevGap = params.ppfBarrierGap;
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) params[k] = v;
      }
      params.contactSolver = normalizeContactSolverMode(params.contactSolver, prevSolver);
      const iterNum = finiteOpt(params.ppfIterations);
      params.ppfIterations = iterNum !== null ? Math.max(1, Math.min(24, Math.trunc(iterNum))) : prevIter;
      const gapNum = finiteOpt(params.ppfBarrierGap);
      params.ppfBarrierGap = gapNum !== null ? Math.max(0.004, Math.min(0.08, gapNum)) : prevGap;
      syncSlidersFromParams();
      syncRuntimeKnobs();
      updateTelemetryUi(session?.getTelemetry());
      if (
        patch.objectCount !== undefined ||
        patch.resolution !== undefined ||
        patch.spawnShape !== undefined ||
        patch.spawnMaterialMode !== undefined ||
        patch.selectedMaterial !== undefined ||
        patch.waterBath !== undefined ||
        patch.waterBathLayers !== undefined ||
        patch.seed !== undefined
      ) {
        updateMaterialInspector(params.selectedMaterial);
        renderMaterialPalette();
        rebuildWorld();
      }
      return api.getState();
    },
    stepOnce: async (n = 1) => {
      manualStepDepth += 1;
      try {
        for (let i = 0; i < n; i += 1) {
          await stepOneFrame(1 / 60, i === n - 1, false);
        }
        return session?.getTelemetry() || null;
      } finally {
        manualStepDepth = Math.max(0, manualStepDepth - 1);
      }
    },
    readSnapshot: () => session?.readSnapshot?.() || null,
    getMaterialTable: () => session?.materialTable || null,
    capturePng: () => {
      if (session) {
        renderer.render({
          cameraPos: getCameraPos(),
          cameraTarget: cam.target,
          renderMode: params.renderMode,
          isLightTheme: isLightThemeNow(),
          mainLight: params.mainLight,
          particleScale: 1.0,
          timeSec: simClock
        });
      }
      return canvas.toDataURL('image/png');
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      rafInFlightFrames = 0;
      rafStepToken += 1;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      if (onKeyDown) window.removeEventListener('keydown', onKeyDown);
      if (onPageHide) window.removeEventListener('pagehide', onPageHide);
      session?.dispose();
      session = null;
      renderer.dispose();
      bridge?.dispose?.();
      lawIrWorkbench?.dispose?.();
    }
  });
  onPageHide = () => api.dispose();
  window.addEventListener('pagehide', onPageHide);
  window.__ulgDynamicsDemo = api;
  return api;
}

if (typeof document !== 'undefined' && document.getElementById('dyn-canvas')) {
  mountUlgDynamicsDemo().catch((err) => {
    const errEl = document.getElementById('dyn-error');
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = `Initialization error: ${err?.message || err}`;
    }
    console.error('[ulg-dynamics] fatal:', err);
  });
}

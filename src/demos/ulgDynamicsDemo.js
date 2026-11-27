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
  buildDynamicsMaterialGpuTable,
  resolveDynamicsMaterial
} from '../runtime/sph/materialDynamicsBank.js';
import {
  DYNAMICS_SHAPE_IDS,
  PARTICLE_REGIME_SPH_LIQUID,
  TETRIS_TYPES,
  buildToychestShapeParticles,
  createHybridRigidSphSessionWebGpu,
  registerHybridRigidSphDynamicsModule
} from '../runtime/sph/hybridRigidSphDynamicsGpu.js';
import { createUlgDynamicsRenderer } from './ulgDynamicsRenderer.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';

export const DYNAMICS_PRESETS = Object.freeze([
  {
    id: 'toychest-mix',
    name: 'Toychest Mix (Multi-Material)',
    tag: 'PBR + RIGID',
    summary: 'Boxes, Cylinders, Spheres & 3D Tetris pieces made of real Gate 1-2 Iron, Gold, Copper, Aluminum, Ice, Silica Glass, Tin & Salt tumbled by an interactive actuator sphere.',
    materials: ['Fe', 'Au', 'Cu', 'Al', 'H2O', 'SiO2', 'Sn', 'NaCl'],
    shape: 'Mix',
    objectCount: 96,
    resolution: 2,
    initTempK: 262,
    floorTempK: 293,
    ambientTempK: 293,
    sphereTempK: 340,
    sphereRadius: 2.1,
    oscillate: true,
    ampX: 3.4, ampY: 1.4, ampZ: 3.4,
    gravityY: -9.81,
    boxHalfX: 6.2, boxHeight: 15.0, boxHalfZ: 6.2,
    thermalGain: 14.0,
    fractureGain: 0.22,
    initialFluidPool: false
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
    summary: 'Real localized H₂O SPH liquid pool (1,000 kg/m³) with two-way Akinci buoyancy: Ice (917) & Sodium (968) float on the refracting water while Al (2,700), Fe (7,874) & Au (19,300) sink!',
    materials: ['H2O', 'Na', 'Al', 'Cu', 'Fe', 'Au'],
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
    poolMaterial: 'H2O',
    poolTempK: 305,
    secondPoolMaterial: 'Sn',
    secondPoolTempK: 640
  }
]);

function makePrng(seed = 20261127) {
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
    maxCount: 360,
    multiple: 8,
    strideBytes: 256,
    buffersCount: 4,
    memoryFraction: 0.25
  }, { capabilities: hardwareCaps, overrides: capOverrides });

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

  // Register our canonical hybrid dynamics module on ULG's SimulationModuleRegistry
  const moduleRegistry = createSimulationModuleRegistry();
  registerHybridRigidSphDynamicsModule(moduleRegistry);

  const renderer = createUlgDynamicsRenderer(device, canvas, format);

  // Orbit Camera + Interactive Shift-Drag Thermal Sphere Control
  const cam = {
    yaw: 0.62,
    pitch: 0.42,
    dist: 17.5,
    target: [0, 3.0, 0]
  };
  const getCameraPos = () => [
    cam.target[0] + cam.dist * Math.cos(cam.pitch) * Math.sin(cam.yaw),
    cam.target[1] + cam.dist * Math.sin(cam.pitch),
    cam.target[2] + cam.dist * Math.cos(cam.pitch) * Math.cos(cam.yaw)
  ];

  // Mutable interactive demo parameters
  const activePreset = presetById(initialPresetId);
  const params = {
    presetId: activePreset.id,
    objectCount: Math.min(workloadCap.count, activePreset.objectCount),
    resolution: hardwareCaps.tier === 'mobile' ? 1 : activePreset.resolution,
    spawnShape: activePreset.shape,
    selectedMaterial: 'H2O',
    spawnMaterialMode: 'preset-mix', // 'preset-mix' | 'selected-only'
    particleRadius: 0.175,
    gravityY: activePreset.gravityY,
    floorTempK: activePreset.floorTempK,
    ambientTempK: activePreset.ambientTempK,
    sphereTempK: activePreset.sphereTempK,
    sphereRadius: activePreset.sphereRadius,
    oscillate: activePreset.oscillate,
    ampX: activePreset.ampX,
    ampY: activePreset.ampY,
    ampZ: activePreset.ampZ,
    thermalGain: activePreset.thermalGain,
    fractureGain: activePreset.fractureGain,
    boxHalfX: activePreset.boxHalfX,
    boxHeight: activePreset.boxHeight,
    boxHalfZ: activePreset.boxHalfZ,
    renderMode: 0, // 0=Physical PBR, 1=Thermal (K), 2=Phase/SPH Map, 3=Raw Particles
    paused: false,
    seed: 20261127
  };

  let session = null;
  let currentSpecs = [];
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

  function buildSceneSpecsFromParams() {
    const preset = presetById(params.presetId);
    const rand = makePrng(params.seed);
    const allKeys = [...new Set([
      ...CURATED_DYNAMICS_MATERIALS.map((m) => m.key),
      ...preset.materials,
      params.selectedMaterial
    ])];
    const materialTable = buildDynamicsMaterialGpuTable(allKeys);
    const palette = params.spawnMaterialMode === 'selected-only'
      ? [params.selectedMaterial]
      : preset.materials;

    const r = params.particleRadius;
    const N = params.resolution;
    const rigidBodySpecs = [];
    const freeFluidParticles = [];

    // Optional initial localized SPH liquid pool (e.g., Buoyancy Tank or Cryo Quench)
    let minSpawnY = 1.4;
    if (preset.initialFluidPool) {
      const poolR = r;
      const spacing = poolR * 1.98;
      const hx = Math.max(2.2, params.boxHalfX - 0.65);
      const hz = Math.max(2.2, params.boxHalfZ - 0.65);
      const poolLayers = hardwareCaps.tier === 'mobile' ? 4 : 6;
      const poolMat1 = preset.poolMaterial || 'H2O';
      const poolT1 = preset.poolTempK ?? 295;
      const poolMat2 = preset.secondPoolMaterial || null;
      const poolT2 = preset.secondPoolTempK ?? 640;

      for (let ly = 0; ly < poolLayers; ly += 1) {
        const y = poolR + 0.1 + ly * spacing;
        for (let x = -hx + poolR; x <= hx - poolR; x += spacing) {
          for (let z = -hz + poolR; z <= hz - poolR; z += spacing) {
            if (freeFluidParticles.length >= 2200) break;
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
              regime: PARTICLE_REGIME_SPH_LIQUID
            });
          }
        }
      }
      minSpawnY = poolLayers * spacing + 1.2;
    }

    // Build Toychest compound rigid objects (Boxes, Cylinders, Spheres, 3D Tetris polyominoes)
    const spawnRad = Math.max(1.8, Math.min(params.boxHalfX, params.boxHalfZ) - 1.2);
    const vStep = Math.max(0.28, N * 2 * r * 0.42);
    for (let i = 0; i < params.objectCount; i += 1) {
      let shape = params.spawnShape;
      if (shape === 'Mix') {
        const u = rand();
        if (u < 0.28) shape = 'Box';
        else if (u < 0.52) shape = 'Cylinder';
        else if (u < 0.72) shape = 'Sphere';
        else shape = `Tetris_${TETRIS_TYPES[Math.floor(rand() * TETRIS_TYPES.length)]}`;
      } else if (shape === 'Tetris') {
        shape = `Tetris_${TETRIS_TYPES[Math.floor(rand() * TETRIS_TYPES.length)]}`;
      }
      const matKey = palette[i % palette.length];
      const mat = resolveDynamicsMaterial(matKey);
      const builtShape = buildToychestShapeParticles({
        shape,
        resolution: N,
        particleRadius: r,
        material: mat
      });

      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * spawnRad;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const py = Math.min(params.boxHeight - 1.2, minSpawnY + (i % 24) * vStep + Math.floor(i / 24) * 0.35);

      // Brittle impact preset drops objects with crisp initial downward speed for immediate shattering contrast
      const vy0 = params.presetId === 'brittle-impact' ? -(3.5 + rand() * 3.5) : (rand() - 0.5) * 0.6;
      rigidBodySpecs.push({
        position: [px, py, pz],
        quaternion: randomUnitQuat(rand),
        velocity: [(rand() - 0.5) * 0.9, vy0, (rand() - 0.5) * 0.9],
        angularVelocity: [(rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2, (rand() - 0.5) * 1.2],
        materialKey: matKey,
        shape,
        shapeId: DYNAMICS_SHAPE_IDS[shape] ?? 0,
        renderScale: builtShape.renderScale,
        temperatureK: preset.initTempK,
        particles: builtShape.particles
      });
    }

    return { materialTable, rigidBodySpecs, freeFluidParticles };
  }

  function rebuildWorld() {
    if (session) {
      session.dispose();
      session = null;
    }
    const { materialTable, rigidBodySpecs, freeFluidParticles } = buildSceneSpecsFromParams();
    currentSpecs = rigidBodySpecs;
    simClock = 0;
    manualSpherePos = [0, Math.max(params.sphereRadius + 0.35, 2.2), 0];

    session = createHybridRigidSphSessionWebGpu(device, {
      rigidBodySpecs,
      freeFluidParticles,
      materialTable,
      boxMin: [-params.boxHalfX, 0.0, -params.boxHalfZ],
      boxMax: [params.boxHalfX, params.boxHeight, params.boxHalfZ],
      enableBoxBounds: true,
      gravity: [0, params.gravityY, 0],
      floorTempK: params.floorTempK,
      ambientTempK: params.ambientTempK,
      spherePos: manualSpherePos,
      sphereRadius: params.sphereRadius,
      sphereTempK: params.sphereTempK,
      thermalGain: params.thermalGain,
      fractureGain: params.fractureGain
    });
    renderer.bindSession(session, currentSpecs);
    updateTelemetryUi(session.getTelemetry());
    updateMaterialInspector(params.selectedMaterial);
  }

  function syncRuntimeKnobs() {
    if (!session) return;
    session.setRuntimeParams({
      gravity: [0, params.gravityY, 0],
      boxMin: [-params.boxHalfX, 0.0, -params.boxHalfZ],
      boxMax: [params.boxHalfX, params.boxHeight, params.boxHalfZ],
      floorTempK: params.floorTempK,
      ambientTempK: params.ambientTempK,
      sphereRadius: params.sphereRadius,
      sphereTempK: params.sphereTempK,
      thermalGain: params.thermalGain,
      fractureGain: params.fractureGain
    });
  }

  // ---- UI Rendering & Sync ----

  function fmtNum(v, digits = 1) {
    if (!Number.isFinite(v)) return '—';
    if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(1)} GPa`;
    if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)} MPa`;
    return v.toFixed(digits);
  }

  function updateMaterialInspector(key) {
    if (!matInspectEl) return;
    const m = resolveDynamicsMaterial(key);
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
        <div class="kv"><span>PBR (M / R / IOR)</span><b>${m.metallic.toFixed(2)} / ${m.roughness.toFixed(2)} / n=${m.ior.toFixed(2)}</b></div>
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
    set('hud-temp', `${Math.round(tel.avgTempK)} K`);
    set('hud-ke', tel.kineticEnergy >= 1e6 ? `${(tel.kineticEnergy / 1e6).toFixed(2)} MJ` : `${(tel.kineticEnergy / 1e3).toFixed(1)} kJ`);

    const sphPill = document.getElementById('hud-sph-status');
    if (sphPill) {
      const active = tel.sphLiquidCount > 0 || tel.vaporCount > 0;
      sphPill.textContent = active ? `SPH ACTIVE (${tel.sphLiquidCount})` : 'SPH DORMANT (0)';
      sphPill.dataset.active = active ? '1' : '0';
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
    for (const item of CURATED_DYNAMICS_MATERIALS) {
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
    bindVal('ctrl-floor-temp', params.floorTempK, 'val-floor-temp', (v) => `${Math.round(v)} K`);
    bindVal('ctrl-sphere-temp', params.sphereTempK, 'val-sphere-temp', (v) => `${Math.round(v)} K`);
    bindVal('ctrl-sphere-rad', params.sphereRadius, 'val-sphere-rad', (v) => `${Number(v).toFixed(1)} m`);
    bindVal('ctrl-gravity', params.gravityY, 'val-gravity', (v) => `${Number(v).toFixed(1)} m/s²`);
    bindVal('ctrl-thermal', params.thermalGain, 'val-thermal', (v) => `${Number(v).toFixed(0)}×`);
    bindVal('ctrl-fracture', params.fractureGain, 'val-fracture', (v) => `${Number(v).toFixed(1)}×`);
    const oscCb = document.getElementById('ctrl-oscillate');
    if (oscCb) oscCb.checked = params.oscillate;
    const pauseBtn = document.getElementById('btn-pause');
    if (pauseBtn) pauseBtn.textContent = params.paused ? '▶ Play' : '⏸ Pause';

    const pill = document.getElementById('dyn-preset-pill');
    const p = presetById(params.presetId);
    if (pill) pill.innerHTML = `${p.name} <span class="pill-tag">${p.tag}</span>`;
    const descEl = document.getElementById('dyn-preset-desc');
    if (descEl) descEl.textContent = p.summary;
  }

  function applyPreset(presetId) {
    const p = presetById(presetId);
    params.presetId = p.id;
    params.objectCount = Math.min(workloadCap.count, p.objectCount);
    params.resolution = hardwareCaps.tier === 'mobile' ? 1 : p.resolution;
    params.spawnShape = p.shape;
    params.floorTempK = p.floorTempK;
    params.ambientTempK = p.ambientTempK;
    params.sphereTempK = p.sphereTempK;
    params.sphereRadius = p.sphereRadius;
    params.oscillate = p.oscillate;
    params.ampX = p.ampX;
    params.ampY = p.ampY;
    params.ampZ = p.ampZ;
    params.gravityY = p.gravityY;
    params.boxHalfX = p.boxHalfX;
    params.boxHeight = p.boxHeight;
    params.boxHalfZ = p.boxHalfZ;
    params.thermalGain = p.thermalGain;
    params.fractureGain = p.fractureGain;
    params.selectedMaterial = p.materials[0] || 'Fe';
    renderPresetButtons();
    renderMaterialPalette();
    syncSlidersFromParams();
    rebuildWorld();
  }

  // ---- Wire Controls & Pointer Events ----

  function bindControlEvents() {
    const on = (id, ev, fn) => document.getElementById(id)?.addEventListener(ev, fn);
    on('ctrl-count', 'change', (e) => { params.objectCount = Math.max(8, Math.min(360, Number(e.target.value) || 64)); syncSlidersFromParams(); rebuildWorld(); });
    on('ctrl-res', 'change', (e) => { params.resolution = Math.max(1, Math.min(3, Number(e.target.value) || 2)); syncSlidersFromParams(); rebuildWorld(); });
    on('ctrl-shape', 'change', (e) => { params.spawnShape = e.target.value; rebuildWorld(); });
    on('ctrl-mat-mode', 'change', (e) => { params.spawnMaterialMode = e.target.value; rebuildWorld(); });
    on('ctrl-render-mode', 'change', (e) => { params.renderMode = Number(e.target.value) || 0; });
    on('ctrl-floor-temp', 'input', (e) => { params.floorTempK = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-sphere-temp', 'input', (e) => { params.sphereTempK = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-sphere-rad', 'input', (e) => { params.sphereRadius = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-gravity', 'input', (e) => { params.gravityY = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-thermal', 'input', (e) => { params.thermalGain = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-fracture', 'input', (e) => { params.fractureGain = Number(e.target.value); syncSlidersFromParams(); syncRuntimeKnobs(); });
    on('ctrl-oscillate', 'change', (e) => { params.oscillate = Boolean(e.target.checked); });
    on('ctrl-z-picker', 'change', (e) => {
      const z = Math.max(1, Math.min(118, Math.trunc(Number(e.target.value) || 26)));
      const mat = resolveDynamicsMaterial(z);
      params.selectedMaterial = mat.key;
      updateMaterialInspector(mat.key);
      renderMaterialPalette();
      if (params.spawnMaterialMode === 'selected-only') rebuildWorld();
    });

    on('btn-pause', 'click', () => { params.paused = !params.paused; syncSlidersFromParams(); });
    on('btn-step', 'click', () => { params.paused = true; syncSlidersFromParams(); void stepOneFrame(1 / 60, true); });
    on('btn-reset', 'click', () => { params.seed = (params.seed + 7919) >>> 0; rebuildWorld(); });
    on('btn-reset-cam', 'click', () => { cam.yaw = 0.62; cam.pitch = 0.42; cam.dist = 17.5; cam.target = [0, 3.0, 0]; });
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

    // 3D Orbit + Pan + Shift-Drag Wrecking Sphere
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      if (e.shiftKey) dragMode = 'sphere';
      else if (e.button === 2 || e.altKey) dragMode = 'pan';
      else dragMode = 'orbit';
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      if (dragMode === 'orbit') {
        cam.yaw -= dx * 0.007;
        cam.pitch = Math.max(0.06, Math.min(1.48, cam.pitch + dy * 0.007));
      } else if (dragMode === 'pan') {
        const rightX = Math.cos(cam.yaw);
        const rightZ = -Math.sin(cam.yaw);
        cam.target[0] -= rightX * dx * 0.025;
        cam.target[2] -= rightZ * dx * 0.025;
        cam.target[1] = Math.max(0.5, Math.min(14, cam.target[1] + dy * 0.025));
      } else if (dragMode === 'sphere') {
        params.oscillate = false;
        const oscCb = document.getElementById('ctrl-oscillate');
        if (oscCb) oscCb.checked = false;
        const rightX = Math.cos(cam.yaw);
        const rightZ = -Math.sin(cam.yaw);
        manualSpherePos[0] = Math.max(-params.boxHalfX, Math.min(params.boxHalfX, manualSpherePos[0] + rightX * dx * 0.04));
        manualSpherePos[2] = Math.max(-params.boxHalfZ, Math.min(params.boxHalfZ, manualSpherePos[2] + rightZ * dx * 0.04));
        manualSpherePos[1] = Math.max(params.sphereRadius * 0.6, Math.min(params.boxHeight - 1, manualSpherePos[1] - dy * 0.04));
      }
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const dy = normalizeWheelDeltaY(e);
      cam.dist = Math.max(5.5, Math.min(48.0, cam.dist * Math.exp(dy * 0.0012)));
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

  let telTick = 0;
  async function stepOneFrame(dtFrame, forceTel = false) {
    if (!session || disposed) return;
    simClock += dtFrame;
    if (params.oscillate && params.sphereRadius > 0) {
      const sx = Math.sin(simClock * 1.9) * params.ampX;
      const sz = Math.cos(simClock * 1.35) * params.ampZ;
      const sy = Math.max(params.sphereRadius * 0.82, 1.4 + Math.sin(simClock * 2.8) * params.ampY);
      session.setRuntimeParams({ spherePos: [sx, sy, sz], sphereDt: dtFrame });
    } else {
      session.setRuntimeParams({ spherePos: manualSpherePos, sphereDt: dtFrame });
    }

    telTick += 1;
    const readTel = forceTel || (telTick % 6 === 0);
    const tel = await session.step({ dt: 1 / 240, substeps: 4, readTelemetry: readTel });
    if (readTel) updateTelemetryUi(tel);

    resizeCanvas();
    renderer.render({
      cameraPos: getCameraPos(),
      cameraTarget: cam.target,
      renderMode: params.renderMode,
      isLightTheme: isLightThemeNow(),
      particleScale: 1.0,
      timeSec: simClock
    });
  }

  function loop(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameStamp) * 0.001));
    lastFrameStamp = now;
    frameCounter += 1;
    if (now - lastFpsStamp >= 500) {
      fpsAvg = (frameCounter * 1000) / Math.max(1, now - lastFpsStamp);
      frameCounter = 0;
      lastFpsStamp = now;
    }
    if (!params.paused && session) {
      void stepOneFrame(dt, false);
    } else if (session) {
      resizeCanvas();
      renderer.render({
        cameraPos: getCameraPos(),
        cameraTarget: cam.target,
        renderMode: params.renderMode,
        isLightTheme: isLightThemeNow(),
        particleScale: 1.0,
        timeSec: simClock
      });
    }
  }

  bindControlEvents();
  renderPresetButtons();
  renderMaterialPalette();
  syncSlidersFromParams();
  rebuildWorld();
  rafId = requestAnimationFrame(loop);

  const api = Object.freeze({
    getState: () => ({
      presetId: params.presetId,
      params: { ...params },
      telemetry: session?.getTelemetry() || null,
      gpuErrors: [...gpuErrors],
      hardwareTier: hardwareCaps.tier,
      moduleRegistered: moduleRegistry.hasModule('hybrid-rigid-sph-dynamics@1')
    }),
    getTelemetry: () => session?.getTelemetry() || null,
    setPreset: (id) => { applyPreset(id); return api.getState(); },
    setParams: (patch = {}) => {
      Object.assign(params, patch);
      syncSlidersFromParams();
      syncRuntimeKnobs();
      if (patch.objectCount || patch.resolution || patch.spawnShape || patch.spawnMaterialMode) {
        rebuildWorld();
      }
      return api.getState();
    },
    stepOnce: async (n = 1) => {
      for (let i = 0; i < n; i += 1) {
        await stepOneFrame(1 / 60, i === n - 1);
      }
      return session?.getTelemetry() || null;
    },
    capturePng: () => {
      if (session) {
        renderer.render({
          cameraPos: getCameraPos(),
          cameraTarget: cam.target,
          renderMode: params.renderMode,
          isLightTheme: isLightThemeNow(),
          particleScale: 1.0,
          timeSec: simClock
        });
      }
      return canvas.toDataURL('image/png');
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      session?.dispose();
      renderer.dispose();
      bridge?.dispose?.();
    }
  });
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

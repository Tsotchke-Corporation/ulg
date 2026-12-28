// ULG Nuclear Infrastructure Workstation Controller (`src/demos/ulgNuclearInfrastructureDemo.js`).
//
// Unifies all 5 first-principles WebGPU nuclear & high-energy physics facilities inside one
// cohesive workstation (with dark & Paper Light Theme, mobile responsive drawers, PeerCompute
// capability-aware particle sizing, ExoWebTUI bridge, and shareable URL state):
//   1. Tokamak Fusion Reactor (`tokamak`)
//   2. 3D Helical Stellarator (`stellarator`)
//   3. Circular Particle Accelerator / Collider (`accelerator`)
//   4. Chernobyl-Style RBMK-1000 Fission + Unified IAPWS-97 FVM Steam Cycle (`rbmk`)
//   5. Thorium Molten Salt Reactor — LFTR / MSR (`msr`)

import '../styles/ulgRetroTheme.css';
import { initUlgExoWebTuiBridge } from './ulgExoWebTuiBridge.js';
import {
  ACCELERATOR_SPECIES,
  FLIBE_MELT_TEMP_K,
  NUCLEAR_FACILITIES,
  NUCLEAR_FACILITY_META,
  NUCLEAR_PRESETS,
  NUCLEAR_PRESET_BY_ID,
  TOKAMAK_FUELS,
  TOKAMAK_PRESETS,
  buildNuclearFacilityTelemetrySnapshot,
  buildUnifiedMachineSummary,
  createNuclearFacilitySession,
  drawAcceleratorBeamScope,
  drawLawsonScope,
  drawMultiTraceScope,
  drawRbmkAxialProfileScope,
  drawRbmkSkalaCoreMapScope,
  drawStellaratorPoincareScope,
  drawTokamakPoloidalScope,
  getNuclearFacilityCameraPose,
  isMagneticFacility,
  registerNuclearClosures,
  registerNuclearModules,
  resolveUnifiedTierCounts
} from './nuclearInfrastructureShared.js';
import { createUlgNuclearInfrastructureRenderer } from './ulgNuclearInfrastructureRenderer.js';
import { createTargetOrbitControls } from '../runtime/shared/targetOrbitControls.js';
import { ClosureRegistry } from '../runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import {
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';
import {
  probeUlgCapabilities,
  resolveNuclearFidelityConfig,
  runUlgCapabilityBenchmark
} from '../runtime/ulgPeerComputeCapabilities.js';

export { NUCLEAR_FACILITIES, NUCLEAR_PRESETS, TOKAMAK_PRESETS };
const PRESET_BY_ID = NUCLEAR_PRESET_BY_ID;
const FACILITY_META = NUCLEAR_FACILITY_META;

function isPaperLightMode() {
  return document.documentElement.getAttribute('data-ulg-theme-mode') === 'light';
}

function parseUrlOverrides() {
  const sp = new URLSearchParams(window.location.search);
  const presetRaw = sp.get('preset');
  const facRaw = sp.get('facility');
  let base = presetRaw && PRESET_BY_ID.has(presetRaw) ? PRESET_BY_ID.get(presetRaw) : null;
  if (!base && facRaw && NUCLEAR_FACILITIES.includes(facRaw)) {
    base = NUCLEAR_PRESETS.find((p) => p.facility === facRaw);
  }
  if (!base) base = NUCLEAR_PRESETS[0];

  const num = (k, fb) => {
    const raw = sp.get(k);
    if (raw === null || raw === '') return fb;
    const v = Number(raw);
    return Number.isFinite(v) ? v : fb;
  };
  const cfg = { ...base };
  if (base.facility === 'tokamak') {
    const f = sp.get('fuel');
    if (f && Object.values(TOKAMAK_FUELS).includes(f)) cfg.fuel = f;
    cfg.toroidalFieldB0T = num('B0', base.toroidalFieldB0T);
    cfg.plasmaCurrentMA = num('Ip', base.plasmaCurrentMA);
    cfg.electronDensity1e20 = num('ne', base.electronDensity1e20);
    cfg.auxHeatingMW = num('Paux', base.auxHeatingMW);
  }
  if (cfg.cutawayDeg !== undefined) {
    cfg.cutawayDeg = num('cutaway', cfg.cutawayDeg);
  }
  if (sp.has('lights')) cfg.mainLights = sp.get('lights') !== '0';
  if (sp.has('machine')) cfg.simulateMachineMaterials = sp.get('machine') !== '0';
  if (sp.get('fidelity')) cfg.fidelityScale = sp.get('fidelity');
  return cfg;
}

// ---- Main Workstation Boot ----

export async function bootNuclearInfrastructureDemo() {
  const exoBridge = initUlgExoWebTuiBridge({
    labId: 'nuclear',
    title: 'ULG Nuclear Infrastructure (Fusion · Stellarator · Collider · RBMK · Thorium MSR)'
  });

  const canvas = document.getElementById('tok-canvas');
  const scope1Canvas = document.getElementById('scope-poloidal');
  const scope2Canvas = document.getElementById('scope-lawson');
  const shellEl = document.getElementById('tok-shell');
  const errEl = document.getElementById('tok-error');

  const facTabsEl = document.getElementById('nuc-facility-tabs');
  const presetListEl = document.getElementById('tok-preset-list');
  const presetDescEl = document.getElementById('tok-preset-desc');
  const presetPillEl = document.getElementById('tok-preset-pill');
  const controlsMountEl = document.getElementById('nuc-controls-mount');
  const machineMountEl = document.getElementById('nuc-machine-mount');
  const capBadgeEl = document.getElementById('nuc-cap-badge');
  const kvGridEl = document.getElementById('nuc-kv-grid');

  // Probe PeerCompute hardware capabilities before creating sessions to maximize simulation fidelity!
  let capProfile = null;
  try {
    capProfile = await probeUlgCapabilities();
  } catch {
    capProfile = null;
  }

  let device;
  try {
    const gpuCtx = await requestCompatibleWebGpuDevice({ label: 'ulg-nuclear-infrastructure-device' });
    device = gpuCtx.device;
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = `WebGPU unavailable: ${err?.message || err}`;
    }
    return;
  }

  // Register ALL 5 facility modules + real Machine-Material WebGPU solver on ULG canonical registries!
  const modRegistry = createSimulationModuleRegistry();
  registerNuclearModules(modRegistry);

  const closureStore = new Map();
  let closureSeq = 0;
  const closureRegistry = new ClosureRegistry({
    artifactCache: {
      async put(artifact) {
        closureSeq += 1;
        const uri = `ulg-nuclear://closure/${artifact.closureId || 'item'}#${closureSeq}`;
        closureStore.set(uri, artifact);
        return uri;
      },
      async get(uri) { return closureStore.get(uri) ?? null; },
      async has(uri) { return closureStore.has(uri); }
    }
  });
  await registerNuclearClosures(closureRegistry);

  const renderer = createUlgNuclearInfrastructureRenderer(device, canvas);
  const initialCfg = parseUrlOverrides();

  let activeFacility = initialCfg.facility;
  let activePresetId = initialCfg.id;
  let cutawayDeg = initialCfg.cutawayDeg ?? 250;
  let showNeutrons = true;
  let mainLights = initialCfg.mainLights !== undefined ? Boolean(initialCfg.mainLights) : true;
  let fidelityScaleMode = initialCfg.fidelityScale || 'auto';
  let fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
  let simulateMachineMaterials = initialCfg.simulateMachineMaterials !== undefined
    ? Boolean(initialCfg.simulateMachineMaterials)
    : true;
  // Boot in authentic ULG Gate 1-2 Cook-Torrance GGX PBR vessel materials (Stress X-Ray is opt-in!)
  let showMachineOverlay = false;
  let showFeaStressMesh = false;
  let operatorTargetFieldT = Number(initialCfg.toroidalFieldB0T ?? initialCfg.dipoleFieldT ?? 0);
  let paused = false;
  let simElapsedS = 0;
  let frameCounter = 0;
  let lastFpsMs = performance.now();
  let fpsVal = 60;
  let disposed = false;
  let latestSample = new Float32Array(0);
  let stepPromise = Promise.resolve();
  let samplePromise = Promise.resolve();
  let stepInFlightCount = 0;
  function scheduleSessionDispose(oldSess) {
    if (!oldSess) return;
    Promise.allSettled([stepPromise, samplePromise]).then(() => {
      try { oldSess.dispose?.(); } catch {}
    });
  }
  const historyA = [];
  const historyB = [];
  const historyC = [];
  const historyD = [];
  const lawsonTrail = [];

  const camera = { yaw: 0.78, pitch: 0.42, distance: 26.0, target: [0, -0.35, 0] };
  let orbitControls = null;

  function fitCameraToPreset(p) {
    const pose = getNuclearFacilityCameraPose(p);
    camera.yaw = pose.yaw;
    camera.pitch = pose.pitch;
    camera.distance = pose.distance;
    camera.target = [...pose.target];
    orbitControls?.setPose(
      { yaw: camera.yaw, pitch: camera.pitch, dist: camera.distance, target: camera.target },
      { immediate: true, updateHome: true }
    );
  }

  function createSessionForConfig(cfg) {
    return createNuclearFacilitySession(device, cfg, fidelityCfg.id);
  }

  let session = createSessionForConfig(initialCfg);
  if (initialCfg.autoTriggerAz5 && typeof session.triggerAz5Scram === 'function') {
    session.triggerAz5Scram();
  }
  operatorTargetFieldT = Number(initialCfg.toroidalFieldB0T ?? initialCfg.dipoleFieldT ?? 0);
  fitCameraToPreset(initialCfg);

  function rebuildActiveSessionWithPatch(patch = {}) {
    const basePreset = PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0];
    const prevSt = session?.getStateParams?.() || {};
    const nextCfg = { ...basePreset, ...prevSt, ...patch, facility: activeFacility };
    if (activeFacility === 'accelerator' && patch.species !== undefined) {
      const prevSp = String(prevSt.species || basePreset.species || '').toLowerCase();
      const nextSp = String(patch.species).toLowerCase();
      const wasLepton = prevSp === ACCELERATOR_SPECIES.ELECTRON;
      const isLepton = nextSp === ACCELERATOR_SPECIES.ELECTRON;
      if (isLepton !== wasLepton) {
        const defs = isLepton
          ? { bendingRadiusM: 3096.175, dipoleFieldT: 0.1126, quadGradientTM: 4.5, rfVoltageMV: 4200.0 }
          : { bendingRadiusM: 2803.95, dipoleFieldT: 8.33, quadGradientTM: 220.0, rfVoltageMV: 16.0 };
        if (patch.bendingRadiusM === undefined) nextCfg.bendingRadiusM = defs.bendingRadiusM;
        if (patch.dipoleFieldT === undefined) nextCfg.dipoleFieldT = defs.dipoleFieldT;
        if (patch.quadGradientTM === undefined) nextCfg.quadGradientTM = defs.quadGradientTM;
        if (patch.rfVoltageMV === undefined) nextCfg.rfVoltageMV = defs.rfVoltageMV;
      }
    }
    const oldSess = session;
    historyA.length = 0; historyB.length = 0; historyC.length = 0; historyD.length = 0; lawsonTrail.length = 0;
    latestSample = new Float32Array(0);
    session = createSessionForConfig(nextCfg);
    scheduleSessionDispose(oldSess);
    operatorTargetFieldT = Number(nextCfg.toroidalFieldB0T ?? nextCfg.dipoleFieldT ?? 0);
    rebuildControlsUi();
    syncUrlState();
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
  }

  function syncUrlState() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('facility', activeFacility);
      u.searchParams.set('preset', activePresetId);
      if (!mainLights) u.searchParams.set('lights', '0'); else u.searchParams.delete('lights');
      if (!simulateMachineMaterials) u.searchParams.set('machine', '0'); else u.searchParams.delete('machine');
      if (fidelityScaleMode !== 'auto') u.searchParams.set('fidelity', fidelityScaleMode); else u.searchParams.delete('fidelity');
      if (activeFacility === 'tokamak') {
        const st = session.getStateParams();
        u.searchParams.set('fuel', st.fuel);
        u.searchParams.set('B0', st.toroidalFieldB0T.toFixed(1));
        u.searchParams.set('Ip', st.plasmaCurrentMA.toFixed(1));
      } else {
        u.searchParams.delete('fuel'); u.searchParams.delete('B0'); u.searchParams.delete('Ip');
      }
      window.history.replaceState(null, '', u.toString());
    } catch {}
    const wsLink = document.getElementById('link-open-in-workshop');
    if (wsLink) wsLink.setAttribute('href', `./workshop.html?slab=nuclear:${encodeURIComponent(activePresetId)}`);
  }

  // ---- Dynamic Facility Control Builder ----

  function makeSlider(labelText, id, min, max, step, val, fmt, onChange) {
    const row = document.createElement('div');
    row.className = 'ctrl-row';
    const head = document.createElement('div');
    head.className = 'ctrl-head';
    const sp = document.createElement('span'); sp.textContent = labelText;
    const b = document.createElement('b'); b.id = `val-${id}`; b.textContent = fmt(val);
    head.append(sp, b);
    const inp = document.createElement('input');
    inp.type = 'range'; inp.id = `ctrl-${id}`;
    inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(val);
    const handler = () => {
      const v = Number(inp.value);
      b.textContent = fmt(v);
      onChange(v);
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    };
    inp.addEventListener('input', handler);
    inp.addEventListener('change', handler);
    row.append(head, inp);
    return row;
  }

  function makeSelect(labelText, id, options, val, onChange) {
    const row = document.createElement('div');
    row.className = 'ctrl-row';
    const head = document.createElement('div'); head.className = 'ctrl-head';
    const sp = document.createElement('span'); sp.textContent = labelText;
    head.append(sp);
    const sel = document.createElement('select'); sel.id = `ctrl-${id}`;
    for (const [ov, ol] of options) {
      const o = document.createElement('option'); o.value = ov; o.textContent = ol;
      if (ov === val) o.selected = true;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => {
      onChange(sel.value);
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    });
    row.append(head, sel);
    return row;
  }

  function makeCheckbox(labelText, id, checked, onChange) {
    const lbl = document.createElement('label');
    lbl.className = 'chk-row';
    const sp = document.createElement('span'); sp.textContent = labelText;
    const inp = document.createElement('input');
    inp.type = 'checkbox'; inp.id = `ctrl-${id}`; inp.checked = Boolean(checked);
    inp.addEventListener('change', () => {
      onChange(Boolean(inp.checked));
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    });
    lbl.append(sp, inp);
    return lbl;
  }

  function rebuildControlsUi() {
    if (!controlsMountEl) return;
    controlsMountEl.innerHTML = '';
    const st = session.getStateParams();

    if (activeFacility === 'tokamak') {
      controlsMountEl.append(
        makeSelect('Fusion Fuel Channel (Gate 1 Q)', 'fuel', [
          [TOKAMAK_FUELS.DT, 'D + T → ⁴He + n (17.589 MeV)'],
          [TOKAMAK_FUELS.DD, 'D + D → ³He+n / T+p (3.651 MeV)'],
          [TOKAMAK_FUELS.DHe3, 'D + ³He → ⁴He + p (18.353 MeV)']
        ], st.fuel, (v) => session.setRuntimeParams({ fuel: v })),
        makeSlider('Toroidal Field B₀', 'b0', 0, 16, 0.1, st.toroidalFieldB0T, (v) => `${v.toFixed(1)} T`, (v) => {
          operatorTargetFieldT = v;
          session.setRuntimeParams({ toroidalFieldB0T: v });
        }),
        makeSlider('Plasma Current I_p', 'ip', 0, 24, 0.5, st.plasmaCurrentMA, (v) => `${v.toFixed(1)} MA`, (v) => session.setRuntimeParams({ plasmaCurrentMA: v })),
        makeSlider('Electron Density n_e', 'ne', 0.2, 3.5, 0.05, st.electronDensity1e20, (v) => `${v.toFixed(2)}×10²⁰`, (v) => session.setRuntimeParams({ electronDensity1e20: v })),
        makeSlider('Aux Heating (NBI+ECRH)', 'paux', 0, 150, 2, st.auxHeatingMW, (v) => `${Math.round(v)} MW`, (v) => session.setRuntimeParams({ auxHeatingMW: v })),
        makeSlider('3D Vessel Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; })
      );
    } else if (activeFacility === 'stellarator') {
      controlsMountEl.append(
        makeSelect('Fusion Fuel Channel (Gate 1 Q)', 'fuel', [
          [TOKAMAK_FUELS.DT, 'D + T → ⁴He + n (17.589 MeV)'],
          [TOKAMAK_FUELS.DD, 'D + D → ³He+n / T+p (3.651 MeV)'],
          [TOKAMAK_FUELS.DHe3, 'D + ³He → ⁴He + p (18.353 MeV)']
        ], st.fuel, (v) => session.setRuntimeParams({ fuel: v })),
        makeSlider('Modular Coil Field B₀', 'b0', 0, 12, 0.1, st.toroidalFieldB0T, (v) => `${v.toFixed(1)} T`, (v) => {
          operatorTargetFieldT = v;
          session.setRuntimeParams({ toroidalFieldB0T: v });
        }),
        makeSlider('Rotational Transform ι_edge', 'iota', 0.35, 1.75, 0.02, st.iotaEdge, (v) => v.toFixed(2), (v) => session.setRuntimeParams({ iotaEdge: v })),
        makeSlider('Helical Ripple ε_eff', 'ripple', 0.004, 0.10, 0.002, st.effectiveRippleEps, (v) => `${(v * 100).toFixed(1)}%`, (v) => session.setRuntimeParams({ effectiveRippleEps: v })),
        makeSlider('Aux ECRH Heating', 'paux', 0, 120, 2, st.auxHeatingMW, (v) => `${Math.round(v)} MW`, (v) => session.setRuntimeParams({ auxHeatingMW: v })),
        makeSlider('3D Twisted Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; })
      );
    } else if (activeFacility === 'accelerator') {
      const isLepton = String(st.species || '').toLowerCase() === ACCELERATOR_SPECIES.ELECTRON;
      controlsMountEl.append(
        makeSelect('Beam Particle Species', 'species', [
          [ACCELERATOR_SPECIES.PROTON, 'Protons (p⁺ + p⁺ · 938 MeV)'],
          [ACCELERATOR_SPECIES.ELECTRON, 'Electrons / Positrons (e⁻ + e⁺ · γ⁴)'],
          [ACCELERATOR_SPECIES.LEAD208, 'Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)']
        ], st.species, (v) => rebuildActiveSessionWithPatch({ species: v })),
        makeSlider('Dipole Field B', 'bdip', 0, isLepton ? 0.5 : 14, isLepton ? 0.0002 : 0.01, st.dipoleFieldT, (v) => `${isLepton || v < 1.0 ? v.toFixed(4) : v.toFixed(2)} T`, (v) => {
          operatorTargetFieldT = v;
          session.setRuntimeParams({ dipoleFieldT: v });
        }),
        makeSlider('FODO Quadrupole G (Focus)', 'quad', 0, isLepton ? 15 : 360, isLepton ? 0.25 : 5, st.quadGradientTM, (v) => `${isLepton || v < 20 ? v.toFixed(1) : Math.round(v)} T/m`, (v) => session.setRuntimeParams({ quadGradientTM: v })),
        makeSlider('Nb RF Cavity Voltage', 'vrf', 0, 4500, 2, st.rfVoltageMV, (v) => `${Math.round(v)} MV`, (v) => session.setRuntimeParams({ rfVoltageMV: v })),
        makeSlider('Dipole Magnet Quench', 'quench', 0, 100, 2, Math.round(st.dipoleQuenchFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ dipoleQuenchFrac: v / 100 })),
        makeCheckbox('Counter-Rotating Collisions (IP1/IP2)', 'collide', st.collidingMode, (v) => session.setRuntimeParams({ collidingMode: v }))
      );
    } else if (activeFacility === 'rbmk') {
      const rodBtnRow = document.createElement('div'); rodBtnRow.className = 'btn-row';
      const raiseBtn = document.createElement('button');
      raiseBtn.type = 'button'; raiseBtn.id = 'btn-rbmk-raise-rods'; raiseBtn.className = 'hdr-btn amber-btn';
      raiseBtn.textContent = '▲ Raise RR (−10%)';
      raiseBtn.addEventListener('click', () => {
        session.nudgeControlRods(-0.10);
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      const lowerBtn = document.createElement('button');
      lowerBtn.type = 'button'; lowerBtn.id = 'btn-rbmk-lower-rods'; lowerBtn.className = 'hdr-btn';
      lowerBtn.textContent = '▼ Lower RR (+10%)';
      lowerBtn.addEventListener('click', () => {
        session.nudgeControlRods(+0.10);
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      rodBtnRow.append(raiseBtn, lowerBtn);

      const az5Row = document.createElement('div'); az5Row.className = 'btn-row';
      const az5Btn = document.createElement('button');
      az5Btn.type = 'button'; az5Btn.id = 'btn-rbmk-az5'; az5Btn.className = 'hdr-btn danger-btn';
      az5Btn.textContent = '☢ PRESS AZ-5 EMERGENCY SCRAM';
      az5Btn.addEventListener('click', () => {
        session.triggerAz5Scram();
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      az5Row.appendChild(az5Btn);

      controlsMountEl.append(
        rodBtnRow,
        az5Row,
        makeSlider('Manual Rods (RR · Top)', 'rods', 0, 100, 1, Math.round((st.rrRodIns ?? st.rodInsertionFrac) * 100), (v) => `${Math.round(v)}%`, (v) => {
          session.setRuntimeParams({ autoRegulatorEnabled: false, rodInsertionFrac: v / 100 });
          const arChk = document.getElementById('ctrl-auto-reg');
          if (arChk) arChk.checked = false;
        }),
        makeSlider('Bottom Short Rods (USP)', 'usp-rods', 0, 100, 1, Math.round((st.uspRodIns ?? 0.28) * 100), (v) => `${Math.round(v)}%`, (v) => {
          session.setRuntimeParams({ uspInsertionFrac: v / 100 });
        }),
        makeCheckbox('Auto Power Regulator (LAC-LAR / AR)', 'auto-reg', st.autoRegulatorEnabled, (v) => session.setRuntimeParams({ autoRegulatorEnabled: v })),
        makeCheckbox('1986 Graphite-Tipped Rods (vs B₄C)', 'graphite-tips', st.graphiteTippedRods, (v) => session.setRuntimeParams({ graphiteTippedRods: v })),
        makeSlider('Left Loop MCPs (x < 0)', 'pumps-left', 0, 150, 5, Math.round((st.leftPumpFlowFrac ?? st.coolantPumpFlowFrac) * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ leftPumpFlowFrac: v / 100 })),
        makeSlider('Right Loop MCPs (x ≥ 0)', 'pumps-right', 0, 150, 5, Math.round((st.rightPumpFlowFrac ?? st.coolantPumpFlowFrac) * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ rightPumpFlowFrac: v / 100 })),
        makeSlider('Steam Condenser Temp', 'cond', 120, 540, 10, Math.round(st.condenserTempK), (v) => `${Math.round(v)} K`, (v) => session.setRuntimeParams({ condenserTempK: v })),
        makeSlider('3D Facility Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; }),
        makeCheckbox('Live 3D Transport Neutrons', 'rbmk-neutrons', showNeutrons, (v) => { showNeutrons = v; })
      );
    } else if (activeFacility === 'msr') {
      const btnRow = document.createElement('div'); btnRow.className = 'btn-row';
      const blkBtn = document.createElement('button');
      blkBtn.type = 'button'; blkBtn.id = 'btn-msr-blackout'; blkBtn.className = st.stationBlackout ? 'hdr-btn' : 'hdr-btn amber-btn';
      blkBtn.textContent = st.stationBlackout ? '⚡ Restore Power' : '⚡ Blackout';
      blkBtn.addEventListener('click', () => {
        if (session.getStateParams().stationBlackout) {
          session.setRuntimeParams({ stationBlackout: false, freezePlugCoolingOn: true, pumpFlowFrac: 1.0 });
        } else {
          session.triggerStationBlackout();
        }
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      const drainBtn = document.createElement('button');
      const blowerOn = st.freezePlugCoolingOn !== false;
      drainBtn.type = 'button'; drainBtn.id = 'btn-msr-drain'; drainBtn.className = blowerOn ? 'hdr-btn danger-btn' : 'hdr-btn';
      drainBtn.textContent = blowerOn ? '🔥 Melt Freeze Plug' : '❄ Refreeze Plug';
      drainBtn.addEventListener('click', () => {
        if (session.getStateParams().freezePlugCoolingOn !== false) {
          session.triggerFreezePlugDrain();
        } else {
          session.setRuntimeParams({ freezePlugCoolingOn: true });
        }
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      btnRow.append(blkBtn, drainBtn);

      controlsMountEl.append(
        btnRow,
        makeSlider('Grid Load Demand (HX)', 'gridload', 50, 900, 10, Math.round(st.gridLoadDemandMW), (v) => `${Math.round(v)} MWth`, (v) => session.setRuntimeParams({ gridLoadDemandMW: v })),
        makeSlider('FLiBe Salt Pump Flow', 'msrpump', 0, 150, 5, Math.round(st.pumpFlowFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ pumpFlowFrac: v / 100 })),
        makeSlider('Online He ¹³⁵Xe Sparging', 'sparge', 0, 100, 5, Math.round(st.xeSpargeRate * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ xeSpargeRate: v / 100 })),
        makeSlider('3D Vessel Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; })
      );
    }
    rebuildMachineControlsUi();
  }

  function rebuildMachineControlsUi() {
    if (!machineMountEl) return;
    machineMountEl.innerHTML = '';
    const mSt = buildUnifiedMachineSummary(activeFacility, session);
    const isMag = mSt.isMagneticMachine;
    const autoTierLabel = (fidelityCfg.autoTier || fidelityCfg.id || 'balanced').toUpperCase();
    const world = session?.getWorld?.();
    const liveGridCells = world?.grid?.cellCount || 0;
    const hasScalableParticles = activeFacility === 'tokamak' || activeFacility === 'stellarator' || activeFacility === 'accelerator';
    const liveParticleLabel = activeFacility === 'accelerator'
      ? `${world?.beamParticleCount || 0} beam`
      : ((activeFacility === 'tokamak' || activeFacility === 'stellarator')
        ? `${world?.tracerCount || 0} α`
        : `${liveGridCells} cells`);
    if (capBadgeEl) {
      const tierBadge = hasScalableParticles
        ? (fidelityScaleMode === 'auto' ? `AUTO:${autoTierLabel}` : fidelityCfg.id.toUpperCase())
        : 'FIXED GRID';
      capBadgeEl.textContent = `${tierBadge} · ${liveParticleLabel} · ${mSt.elementCount} tri`;
    }

    const hwSummary = document.createElement('div');
    hwSummary.style.cssText = 'font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;';
    hwSummary.textContent = capProfile
      ? `PeerCompute: ${capProfile.summaryBadge}`
      : 'PeerCompute: Default WebGPU Profile';

    const probedAutoCfg = resolveNuclearFidelityConfig(capProfile, 'auto');
    const probedAutoLabel = (probedAutoCfg.autoTier || probedAutoCfg.id || 'balanced').toUpperCase();
    const autoCounts = resolveUnifiedTierCounts(probedAutoCfg.id);
    const scaleSel = hasScalableParticles
      ? makeSelect('PeerCompute Particle Fidelity', 'fidelity-scale', [
          ['auto', `Auto (${probedAutoLabel} · ${autoCounts.tracers} α / ${autoCounts.beam} Beam)`],
          ['mobile-compact', 'Mobile Compact (256 α · 1,024 Beam)'],
          ['balanced', 'Balanced (512 α · 2,048 Beam)'],
          ['workstation', 'Workstation High (1,024 α · 4,096 Beam)'],
          ['ultra', 'Ultra Max (2,048 α · 8,192 Beam)']
        ], fidelityScaleMode, (v) => {
          fidelityScaleMode = v;
          fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
          applyPreset(activePresetId);
        })
      : null;

    const machChk = makeCheckbox('⚡ Unified Machine Telemetry (ULG GPU)', 'machine-sim', simulateMachineMaterials, (v) => {
      simulateMachineMaterials = v;
      syncUrlState();
      rebuildMachineControlsUi();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    });
    if (scaleSel) machineMountEl.append(hwSummary, scaleSel, machChk);
    else machineMountEl.append(hwSummary, machChk);

    if (activeFacility === 'msr' || activeFacility === 'rbmk') {
      const feaChk = makeCheckbox('✦ 3D Vessel Stress X-Ray Overlay', 'fea-stress-mesh', showFeaStressMesh, (v) => {
        showFeaStressMesh = v;
        showMachineOverlay = v;
      });
      machineMountEl.append(feaChk);
    } else {
      const ovlChk = makeCheckbox('✦ 3D Vessel Stress X-Ray Overlay', 'machine-overlay', showMachineOverlay, (v) => {
        showMachineOverlay = v;
        showFeaStressMesh = v;
      });
      machineMountEl.append(ovlChk);
    }

    if (simulateMachineMaterials && isMag) {
      machineMountEl.append(
        makeSlider('Cryo He Magnet Cooling', 'cryo-cool', 0, 150, 5, Math.round(mSt.cryoCoolPowerFrac * 100), (v) => `${Math.round(v)}%`, (v) => {
          session.setRuntimeParams({ cryoCoolPowerFrac: v / 100 });
        })
      );
      const qRow = document.createElement('div'); qRow.className = 'btn-row';
      const qBtn = document.createElement('button');
      qBtn.type = 'button'; qBtn.id = 'btn-machine-quench'; qBtn.className = 'hdr-btn danger-btn';
      qBtn.textContent = '⚡ Test Coil Quench';
      qBtn.addEventListener('click', () => {
        session.triggerCoilQuench?.();
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      const cBtn = document.createElement('button');
      cBtn.type = 'button'; cBtn.id = 'btn-machine-cool'; cBtn.className = 'hdr-btn';
      cBtn.textContent = '❄ Restore Cryo';
      cBtn.addEventListener('click', () => {
        session.restoreCryo?.();
        if (activeFacility === 'tokamak' || activeFacility === 'stellarator') {
          session.setRuntimeParams({ toroidalFieldB0T: operatorTargetFieldT });
        } else if (activeFacility === 'accelerator') {
          session.setRuntimeParams({ dipoleFieldT: operatorTargetFieldT, dipoleQuenchFrac: 0.0 });
        }
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      qRow.append(qBtn, cBtn);
      machineMountEl.append(qRow);
    }

    const benchRow = document.createElement('div'); benchRow.className = 'btn-row';
    const benchBtn = document.createElement('button');
    benchBtn.type = 'button'; benchBtn.id = 'btn-peercompute-bench'; benchBtn.className = 'hdr-btn';
    benchBtn.textContent = capProfile?.benchmark?.overallScore
      ? `⚡ Re-Benchmark (Score ${Math.round(capProfile.benchmark.overallScore)})`
      : '⚡ Benchmark GPU (PeerCompute)';
    benchBtn.addEventListener('click', async () => {
      benchBtn.disabled = true;
      benchBtn.textContent = 'Benchmarking…';
      try {
        capProfile = await runUlgCapabilityBenchmark({ force: true });
        fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
        applyPreset(activePresetId);
      } catch {
        benchBtn.disabled = false;
        benchBtn.textContent = '⚡ Benchmark GPU';
      }
    });
    benchRow.appendChild(benchBtn);
    machineMountEl.append(benchRow);
  }

  function renderLegendsAndHeaders() {
    const meta = FACILITY_META[activeFacility];
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('nuc-presets-heading', meta.presetsTitle);
    setT('nuc-controls-heading', meta.controlsTitle);
    setT('nuc-stage-hint', meta.hint);
    setT('scope1-title', meta.scope1Title);
    setT('scope2-title', meta.scope2Title);
    setT('kv-title', `${meta.label} Telemetry`);
    const fillLegend = (id, items) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = items.map(([c, t]) => `<span><i class="lg-dot" style="background:${c};"></i>${t}</span>`).join('');
    };
    fillLegend('scope1-legend', meta.scope1Legend);
    fillLegend('scope2-legend', meta.scope2Legend);

    for (const btn of facTabsEl?.querySelectorAll('.fac-btn') || []) {
      btn.classList.toggle('active', btn.dataset.facility === activeFacility);
    }

    if (presetListEl) {
      presetListEl.innerHTML = '';
      for (const p of NUCLEAR_PRESETS.filter((x) => x.facility === activeFacility)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mode-btn' + (p.id === activePresetId ? ' active' : '');
        btn.dataset.preset = p.id;
        btn.innerHTML = `<span>${p.name}</span><small>${p.tag}</small>`;
        btn.addEventListener('click', () => applyPreset(p.id));
        presetListEl.appendChild(btn);
      }
    }
    const p = PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0];
    if (presetDescEl) presetDescEl.textContent = p.summary;
    if (presetPillEl) presetPillEl.innerHTML = `${p.name} <span class="pill-tag">${p.tag}</span>`;
  }

  function applyPreset(presetId) {
    const p = PRESET_BY_ID.get(presetId) || NUCLEAR_PRESETS[0];
    activeFacility = p.facility;
    activePresetId = p.id;
    if (p.cutawayDeg !== undefined) cutawayDeg = p.cutawayDeg;
    const oldSess = session;
    historyA.length = 0; historyB.length = 0; historyC.length = 0; historyD.length = 0; lawsonTrail.length = 0;
    latestSample = new Float32Array(0);
    session = createSessionForConfig(p);
    scheduleSessionDispose(oldSess);
    if (p.autoTriggerAz5 && typeof session.triggerAz5Scram === 'function') {
      session.triggerAz5Scram();
    }
    operatorTargetFieldT = Number(p.toroidalFieldB0T ?? p.dipoleFieldT ?? 0);
    fitCameraToPreset(p);
    renderLegendsAndHeaders();
    rebuildControlsUi();
    syncUrlState();
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
  }

  function setFacility(facId) {
    if (!NUCLEAR_FACILITIES.includes(facId)) return;
    const first = NUCLEAR_PRESETS.find((p) => p.facility === facId);
    if (first) applyPreset(first.id);
  }

  for (const btn of facTabsEl?.querySelectorAll('.fac-btn') || []) {
    btn.addEventListener('click', () => setFacility(btn.dataset.facility));
  }

  // ---- Telemetry & Scope Updater for All 5 Facilities ----

  function updateTelemetryUi(tel, { recordHistory = true } = {}) {
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('hud-fps', String(Math.round(fpsVal)));
    const chip = document.getElementById('hud-mhd-chip');
    const snap = buildNuclearFacilityTelemetrySnapshot(activeFacility, tel, session, { simulateMachineMaterials });
    if (snap.hudChips.length >= 3) {
      setT('hud-lbl-1', snap.hudChips[0][0]); setT('hud-val-1', snap.hudChips[0][1]);
      setT('hud-lbl-2', snap.hudChips[1][0]); setT('hud-val-2', snap.hudChips[1][1]);
      setT('hud-lbl-3', snap.hudChips[2][0]); setT('hud-val-3', snap.hudChips[2][1]);
    }
    if (chip) {
      chip.textContent = snap.statusText;
      chip.dataset.state = snap.statusState;
    }
    if (snap.scope1TitleOverride) setT('scope1-title', snap.scope1TitleOverride);
    if (kvGridEl) {
      kvGridEl.replaceChildren();
      for (const [k, v] of snap.kvRows) {
        const row = document.createElement('div');
        row.className = 'kv';
        const sp = document.createElement('span'); sp.textContent = k;
        const b = document.createElement('b'); b.textContent = v;
        row.append(sp, b);
        kvGridEl.appendChild(row);
      }
    }
    const light = isPaperLightMode();
    if (activeFacility === 'tokamak') {
      if (recordHistory) {
        lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
        if (lawsonTrail.length > 60) lawsonTrail.shift();
      }
      drawTokamakPoloidalScope(scope1Canvas, session.getEquilibrium(), tel, latestSample, light);
      drawLawsonScope(scope2Canvas, tel, lawsonTrail, light);
    } else if (activeFacility === 'stellarator') {
      if (recordHistory) {
        lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
        if (lawsonTrail.length > 60) lawsonTrail.shift();
      }
      drawStellaratorPoincareScope(scope1Canvas, session.getEquilibrium(), tel, latestSample, light);
      drawLawsonScope(scope2Canvas, tel, lawsonTrail, light);
    } else if (activeFacility === 'accelerator') {
      if (recordHistory) {
        historyA.push(tel.beamSurvivalFrac * 100);
        historyB.push(Math.min(100, Math.log10(1 + tel.syncLossMeVPerTurn) * 28));
        historyC.push(Math.min(100, tel.rmsEmittanceNorm * 100));
        if (historyA.length > 60) { historyA.shift(); historyB.shift(); historyC.shift(); }
      }
      drawAcceleratorBeamScope(scope1Canvas, tel, latestSample, light);
      drawMultiTraceScope(scope2Canvas, [
        { values: historyA, min: 0, max: 100, color: '#38bdf8' },
        { values: historyB, min: 0, max: 100, color: '#facc15' },
        { values: historyC, min: 0, max: 100, color: '#56f0b8' }
      ], 'Survival % · Log Sync Rad · Emittance', null, '', light);
    } else if (activeFacility === 'rbmk') {
      const rodSlider = document.getElementById('ctrl-rods');
      const rodValEl = document.getElementById('val-rods');
      const arChk = document.getElementById('ctrl-auto-reg');
      const rodPct = Math.round(tel.rodInsertionFrac * 100);
      if (rodSlider && document.activeElement !== rodSlider) rodSlider.value = String(rodPct);
      if (rodValEl) rodValEl.textContent = `${rodPct}%${tel.rodsJammed ? ' JAM' : ''}`;
      if (arChk) arChk.checked = Boolean(tel.autoRegulatorEnabled);
      const skala = session.getSkalaSnapshot?.();
      if (skala) {
        drawRbmkSkalaCoreMapScope(scope1Canvas, skala, tel, light);
        drawRbmkAxialProfileScope(scope2Canvas, skala, tel, light);
      }
    } else if (activeFacility === 'msr') {
      if (recordHistory) {
        historyA.push(tel.saltTempK);
        historyB.push(tel.thermalPowerMW);
        historyC.push(tel.coreSaltFraction * 100);
        historyD.push((tel.kEff || 0) * 100);
        if (historyA.length > 60) { historyA.shift(); historyB.shift(); historyC.shift(); historyD.shift(); }
      }
      drawMultiTraceScope(scope1Canvas, [
        { values: historyA, min: 550, max: 1300, color: '#fb923c' },
        { values: historyB, min: 0, max: 950, color: '#56f0b8' }
      ], 'Salt Temp (550..1300 K) & Power (MWth)', (FLIBE_MELT_TEMP_K - 550) / 750, `${Math.round(FLIBE_MELT_TEMP_K)} K Melt`, light);
      drawMultiTraceScope(scope2Canvas, [
        { values: historyC, min: 0, max: 100, color: '#56f0b8' },
        { values: historyC.map((v) => 100 - v), min: 0, max: 100, color: '#facc15' },
        { values: historyD, min: 0, max: 120, color: '#c084fc' }
      ], 'GPU Core Salt % vs Dump Tank % & k_eff', null, '', light);
    }
  }

  // ---- Header, Modal, Mobile Drawers, Pointer Orbit & Pinch Zoom ----

  const btnPause = document.getElementById('btn-pause');
  const btnStep = document.getElementById('btn-step');
  const btnReset = document.getElementById('btn-reset');
  const btnMainLights = document.getElementById('btn-main-lights');
  const btnStageLights = document.getElementById('btn-stage-lights');
  const btnShare = document.getElementById('btn-share-link');
  const btnCopy = document.getElementById('btn-copy-url');
  const btnResetCam = document.getElementById('btn-reset-cam');
  const btnHelp = document.getElementById('btn-help');
  const helpModal = document.getElementById('tok-help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnMobCtrl = document.getElementById('btn-mobile-controls');
  const btnMobData = document.getElementById('btn-mobile-telemetry');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');

  function syncLightsUi() {
    if (btnMainLights) {
      btnMainLights.textContent = mainLights ? '💡 Lights: ON' : '🌙 Lights: OFF';
      btnMainLights.classList.toggle('amber-btn', !mainLights);
    }
    if (btnStageLights) {
      btnStageLights.textContent = mainLights ? '💡' : '🌙';
      btnStageLights.title = mainLights
        ? 'Main lights ON — click to turn lights out & see pure plasma/core glow'
        : 'Lights OUT — pure plasma/Cherenkov/blackbody glow (click to restore hall lights)';
    }
  }
  function setMainLights(on) {
    mainLights = Boolean(on);
    syncLightsUi();
    syncUrlState();
  }
  btnMainLights?.addEventListener('click', () => setMainLights(!mainLights));
  btnStageLights?.addEventListener('click', () => setMainLights(!mainLights));
  syncLightsUi();

  btnPause?.addEventListener('click', () => {
    paused = !paused;
    btnPause.textContent = paused ? '▶ Play' : '⏸ Pause';
  });

  async function stepActiveSession(count = 1, readTel = true) {
    const sessSnap = session;
    const facSnap = activeFacility;
    stepInFlightCount += 1;
    const run = async () => {
      try {
        for (let i = 0; i < count; i += 1) {
          if (disposed || sessSnap !== session) return session.getTelemetry();
          const doRead = readTel && (i === count - 1 || i % 4 === 3);
          if (facSnap === 'rbmk') {
            await sessSnap.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: doRead });
          } else if (facSnap === 'msr') {
            await sessSnap.step({ substeps: 4, dtSim: 0.032, dtMacroS: 0.14, readTelemetry: doRead });
          } else {
            await sessSnap.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: doRead });
          }
        }
        if (!disposed && sessSnap === session && typeof sessSnap.readParticleSample === 'function') {
          try {
            const s = await sessSnap.readParticleSample(520);
            if (!disposed && sessSnap === session) latestSample = s;
          } catch {}
        }
        return sessSnap === session ? sessSnap.getTelemetry() : session.getTelemetry();
      } finally {
        stepInFlightCount = Math.max(0, stepInFlightCount - 1);
      }
    };
    const next = stepPromise.then(run, run);
    stepPromise = next.then(() => {}, () => {});
    return next;
  }

  btnStep?.addEventListener('click', async () => {
    paused = true;
    if (btnPause) btnPause.textContent = '▶ Play';
    const sessSnap = session;
    try {
      const tel = await stepActiveSession(1, true);
      if (!disposed && sessSnap === session) updateTelemetryUi(tel);
    } catch (err) {
      if (!disposed && sessSnap === session) {
        console.error('[ulgNuclearDemo] single step error:', err);
      }
    }
  });
  btnReset?.addEventListener('click', () => applyPreset(activePresetId));
  const copyShareUrl = () => {
    syncUrlState();
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
  };
  btnShare?.addEventListener('click', copyShareUrl);
  btnCopy?.addEventListener('click', copyShareUrl);
  btnResetCam?.addEventListener('click', () => fitCameraToPreset(PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0]));
  btnZoomIn?.addEventListener('click', () => { orbitControls?.dollyByFactor(0.84); });
  btnZoomOut?.addEventListener('click', () => { orbitControls?.dollyByFactor(1.18); });
  btnZoomReset?.addEventListener('click', () => fitCameraToPreset(PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0]));
  btnHelp?.addEventListener('click', () => { if (helpModal) helpModal.hidden = false; });
  btnHelpClose?.addEventListener('click', () => { if (helpModal) helpModal.hidden = true; });
  btnMobCtrl?.addEventListener('click', () => {
    shellEl?.classList.remove('mobile-right-open');
    shellEl?.classList.toggle('mobile-controls-open');
  });
  btnMobData?.addEventListener('click', () => {
    shellEl?.classList.remove('mobile-controls-open');
    shellEl?.classList.toggle('mobile-right-open');
  });

  // Unified ULG Target-Anchored OrbitControls (desktop orbit/pan/wheel + mobile 1-finger orbit / 2-finger pinch+pan + keyboard zoom!)
  orbitControls = createTargetOrbitControls(canvas, {
    yaw: camera.yaw,
    pitch: camera.pitch,
    dist: camera.distance,
    target: camera.target,
    minDist: 4.5,
    maxDist: 68.0,
    minPitch: -1.25,
    maxPitch: 1.25,
    enablePan: true,
    enableDamping: true,
    onChange: (pose) => {
      camera.yaw = pose.yaw;
      camera.pitch = pose.pitch;
      camera.distance = pose.dist;
      camera.target = [...pose.target];
    }
  });

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(64, Math.round(rect.width * dpr));
    const h = Math.max(64, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  renderLegendsAndHeaders();
  rebuildControlsUi();
  updateTelemetryUi(session.getTelemetry(), { recordHistory: false });

  // Main WebGPU Frame Loop — strictly synchronous swapchain render inside rAF,
  // with an async stepInFlightCount guard serialized onto stepPromise so unified GPU steps never overlap!
  let sampleInFlight = false;
  function tick() {
    if (disposed) return;
    resizeCanvas();
    frameCounter += 1;
    const now = performance.now();
    if (now - lastFpsMs >= 500) {
      fpsVal = (frameCounter * 1000) / (now - lastFpsMs);
      frameCounter = 0; lastFpsMs = now;
    }

    if (!paused && stepInFlightCount === 0) {
      stepInFlightCount += 1;
      simElapsedS += 0.016;
      const sessSnap = session;
      const facSnap = activeFacility;
      const readTel = (frameCounter % 6) === 0 || !sessSnap.getTelemetry().hasGpuTelemetry;
      const tickRun = async () => {
        try {
          if (disposed || sessSnap !== session) return;
          const tel = facSnap === 'rbmk'
            ? await sessSnap.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.024, readTelemetry: readTel })
            : (facSnap === 'msr'
              ? await sessSnap.step({ substeps: 4, dtSim: 0.032, dtMacroS: 0.032, readTelemetry: readTel })
              : await sessSnap.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.04, readTelemetry: readTel }));
          if (readTel && !disposed && sessSnap === session) updateTelemetryUi(tel);
        } catch (err) {
          if (!disposed && sessSnap === session) {
            console.error('[ulgNuclearDemo] live rAF step error:', err);
          }
        } finally {
          stepInFlightCount = Math.max(0, stepInFlightCount - 1);
        }
      };
      stepPromise = stepPromise.then(tickRun, tickRun);
      if ((frameCounter % 12) === 0 && !sampleInFlight && typeof session.readParticleSample === 'function') {
        sampleInFlight = true;
        const sampleSess = session;
        samplePromise = sampleSess.readParticleSample(520).then((s) => {
          if (!disposed && sampleSess === session) latestSample = s;
        }).catch(() => {}).finally(() => { sampleInFlight = false; });
      }
    }

    orbitControls?.update(1 / 60);
    renderer.render({
      facility: activeFacility,
      session,
      machineSession: null,
      showMachineOverlay: simulateMachineMaterials && showMachineOverlay,
      showFeaStressMesh: simulateMachineMaterials && showFeaStressMesh,
      showNeutrons,
      camera,
      cutawayDeg,
      lightMode: isPaperLightMode(),
      mainLights,
      timeS: simElapsedS
    });
    if (!disposed) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Unified Automation & Vulkan Verification API (preserved under BOTH __ulgNuclearDemo and __ulgTokamakDemo!)
  const demoApi = {
    getState: () => ({
      facility: activeFacility,
      presetId: activePresetId,
      paused,
      cutawayDeg,
      lightMode: isPaperLightMode(),
      mainLights,
      fidelityScaleMode,
      fidelityCfg,
      simulateMachineMaterials,
      showMachineOverlay,
      showFeaStressMesh,
      telemetry: session.getTelemetry(),
      machineTelemetry: buildUnifiedMachineSummary(activeFacility, session),
      params: session.getStateParams(),
      camera: { ...camera }
    }),
    setFacility: (facId) => { setFacility(facId); return session.getTelemetry(); },
    setPreset: (id) => { applyPreset(id); return session.getTelemetry(); },
    setMainLights: (on) => { setMainLights(on); return mainLights; },
    setMachineOverlay: (on) => {
      showMachineOverlay = Boolean(on);
      showFeaStressMesh = Boolean(on);
      rebuildMachineControlsUi();
      syncUrlState();
      return showMachineOverlay;
    },
    setFeaStressMesh: (on) => {
      showFeaStressMesh = Boolean(on);
      showMachineOverlay = Boolean(on);
      rebuildMachineControlsUi();
      return showFeaStressMesh;
    },
    setFidelityScale: (mode) => {
      fidelityScaleMode = String(mode || 'auto');
      fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
      applyPreset(activePresetId);
      return fidelityCfg;
    },
    setMachineSimEnabled: (on) => {
      simulateMachineMaterials = Boolean(on);
      rebuildMachineControlsUi();
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return simulateMachineMaterials;
    },
    setParams: (patch) => {
      if (activeFacility === 'accelerator' && patch?.species !== undefined) {
        rebuildActiveSessionWithPatch(patch);
        return session.getTelemetry();
      }
      session.setRuntimeParams(patch);
      if (patch?.toroidalFieldB0T !== undefined && Number.isFinite(Number(patch.toroidalFieldB0T))) {
        operatorTargetFieldT = Number(patch.toroidalFieldB0T);
      }
      if (patch?.dipoleFieldT !== undefined && Number.isFinite(Number(patch.dipoleFieldT))) {
        operatorTargetFieldT = Number(patch.dipoleFieldT);
      }
      if (patch?.cutawayDeg !== undefined && Number.isFinite(Number(patch.cutawayDeg))) {
        cutawayDeg = Number(patch.cutawayDeg);
      }
      if (patch?.mainLights !== undefined) setMainLights(patch.mainLights);
      rebuildControlsUi();
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return session.getTelemetry();
    },
    triggerAction: (action) => {
      if (action === 'az5' && typeof session.triggerAz5Scram === 'function') {
        session.triggerAz5Scram();
        rebuildControlsUi();
      }
      if (action === 'raise-rods' && typeof session.nudgeControlRods === 'function') {
        session.nudgeControlRods(-0.15);
        rebuildControlsUi();
      }
      if (action === 'lower-rods' && typeof session.nudgeControlRods === 'function') {
        session.nudgeControlRods(+0.15);
        rebuildControlsUi();
      }
      if (action === 'blackout' && typeof session.triggerStationBlackout === 'function') {
        session.triggerStationBlackout();
        rebuildControlsUi();
      }
      if (action === 'freeze-plug' && typeof session.triggerFreezePlugDrain === 'function') {
        session.triggerFreezePlugDrain();
        rebuildControlsUi();
      }
      if (action === 'coil-quench' && typeof session.triggerCoilQuench === 'function') {
        session.triggerCoilQuench();
        rebuildControlsUi();
      }
      if (action === 'restore-cryo' && typeof session.restoreCryo === 'function') {
        session.restoreCryo();
        if (activeFacility === 'tokamak' || activeFacility === 'stellarator') {
          session.setRuntimeParams({ toroidalFieldB0T: operatorTargetFieldT });
        } else if (activeFacility === 'accelerator') {
          session.setRuntimeParams({ dipoleFieldT: operatorTargetFieldT, dipoleQuenchFrac: 0.0 });
        }
        rebuildControlsUi();
      }
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return session.getTelemetry();
    },
    stepOnce: async (n = 6) => {
      const sessSnap = session;
      const tel = await stepActiveSession(n, true);
      if (!disposed && sessSnap === session) {
        updateTelemetryUi(tel);
        renderer.render({
          facility: activeFacility,
          session,
          machineSession: null,
          showMachineOverlay: simulateMachineMaterials && showMachineOverlay,
          showFeaStressMesh: simulateMachineMaterials && showFeaStressMesh,
          showNeutrons,
          camera,
          cutawayDeg,
          lightMode: isPaperLightMode(),
          mainLights,
          timeS: simElapsedS
        });
      }
      return tel;
    },
    setPaused: (p) => {
      paused = Boolean(p);
      if (btnPause) btnPause.textContent = paused ? '▶ Play' : '⏸ Pause';
      return paused;
    },
    capturePng: () => canvas.toDataURL('image/png'),
    dispose: () => {
      disposed = true;
      orbitControls?.dispose?.();
      const oldSess = session;
      Promise.allSettled([stepPromise, samplePromise]).then(() => {
        try { oldSess?.dispose?.(); } catch {}
        try { renderer.dispose(); } catch {}
      });
      exoBridge?.dispose?.();
    }
  };
  window.__ulgNuclearDemo = demoApi;
  window.__ulgTokamakDemo = demoApi;
}

if (typeof document !== 'undefined') {
  bootNuclearInfrastructureDemo();
}

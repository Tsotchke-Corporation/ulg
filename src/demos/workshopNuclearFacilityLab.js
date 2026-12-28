// Native In-Workshop 5-Facility Nuclear Infrastructure Lab Controller
// (`src/demos/workshopNuclearFacilityLab.js`).
//
// Strict ULG Dogfooding (ZERO iframes, ZERO innerHTML, ZERO duplicated WebGPU shaders):
// mounts all 5 canonical ULG Nuclear Infrastructure facilities (`tokamak`, `stellarator`,
// `accelerator`, `rbmk`, `msr` — 19 scenarios total) directly on Workshop's single `#ws-canvas`
// WebGPU swapchain by reusing Workshop's `GPUDevice`, `GPUCanvasContext`, and `format` through
// `createUlgNuclearInfrastructureRenderer` -> `createUnifiedWorldRenderer`.

import {
  ACCELERATOR_SPECIES,
  FLIBE_MELT_TEMP_K,
  NUCLEAR_FACILITIES,
  NUCLEAR_FACILITY_META,
  NUCLEAR_PRESETS,
  NUCLEAR_PRESET_BY_ID,
  TOKAMAK_FUELS,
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
  resolveUnifiedTierCounts,
  stepNuclearFacilitySingle
} from './nuclearInfrastructureShared.js';
import { createUlgNuclearInfrastructureRenderer } from './ulgNuclearInfrastructureRenderer.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import { ClosureRegistry } from '../runtime/ClosureRegistry.js';
import {
  probeUlgCapabilities,
  resolveNuclearFidelityConfig,
  runUlgCapabilityBenchmark
} from '../runtime/ulgPeerComputeCapabilities.js';

function domEl(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

export function createWorkshopNuclearFacilityLab({
  device,
  canvas,
  existingContext = null,
  existingFormat = null,
  isLightTheme = () => false,
  onApplyCameraPose = null,
  onStateChange = null,
  showToast = () => {},
  signal = null
} = {}) {
  let active = false;
  let activeFacility = 'tokamak';
  let activePresetId = 'iter-q10';
  let paused = false;
  let cutawayDeg = 250;
  let showNeutrons = true;
  let simulateMachineMaterials = true;
  let showMachineOverlay = false;
  let fidelityScaleMode = 'auto';
  let capProfile = null;
  let fidelityCfg = resolveNuclearFidelityConfig(null, 'auto');
  let operatorTargetFieldT = 5.3;
  let simElapsedS = 0;
  let frameCounter = 0;
  let disposed = false;

  let registriesReady = false;
  let registriesPromise = null;
  let nuclearRenderer = null;
  let session = null;
  let latestSample = new Float32Array(0);
  let stepPromise = Promise.resolve();
  let samplePromise = Promise.resolve();
  let stepInFlightCount = 0;
  let sampleInFlight = false;

  const historyA = [];
  const historyB = [];
  const historyC = [];
  const historyD = [];
  const lawsonTrail = [];

  // Mounted dock DOM handles (rebuilt strictly via DOM API, zero innerHTML!)
  let mountContainerEl = null;
  let controlsWrapEl = null;
  let statusChipEl = null;
  let hudStripEl = null;
  let kvGridEl = null;
  let scope1TitleEl = null;
  let scope2TitleEl = null;
  let scope1CanvasEl = null;
  let scope2CanvasEl = null;
  let scope1LegendEl = null;
  let scope2LegendEl = null;
  let descEl = null;
  let capBadgeEl = null;
  let playBtnEl = null;
  let facBtns = new Map();
  let presetSelectEl = null;

  function clearHistories() {
    historyA.length = 0;
    historyB.length = 0;
    historyC.length = 0;
    historyD.length = 0;
    lawsonTrail.length = 0;
    latestSample = new Float32Array(0);
  }

  function scheduleSessionDispose(oldSess) {
    if (!oldSess) return;
    Promise.allSettled([stepPromise, samplePromise]).then(() => {
      try { oldSess.dispose?.(); } catch {}
    });
  }

  function ensureRenderer() {
    if (nuclearRenderer || disposed || !device || !canvas) return nuclearRenderer;
    nuclearRenderer = createUlgNuclearInfrastructureRenderer(device, canvas, {
      existingContext,
      existingFormat
    });
    return nuclearRenderer;
  }

  async function ensureRegistriesAndCaps() {
    if (registriesReady) return;
    if (!registriesPromise) {
      registriesPromise = (async () => {
        try {
          capProfile = await probeUlgCapabilities();
          fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
        } catch {
          capProfile = null;
        }
        const modRegistry = createSimulationModuleRegistry();
        registerNuclearModules(modRegistry);
        const closureStore = new Map();
        let closureSeq = 0;
        const closureRegistry = new ClosureRegistry({
          artifactCache: {
            async put(artifact) {
              closureSeq += 1;
              const uri = `ulg-workshop-nuclear://closure/${artifact.closureId || 'item'}#${closureSeq}`;
              closureStore.set(uri, artifact);
              return uri;
            },
            async get(uri) { return closureStore.get(uri) ?? null; },
            async has(uri) { return closureStore.has(uri); }
          }
        });
        await registerNuclearClosures(closureRegistry);
        registriesReady = true;
      })();
    }
    await registriesPromise;
  }

  function resolvePreset(targetIdOrFacility) {
    const raw = String(targetIdOrFacility || '').trim();
    if (raw && NUCLEAR_PRESET_BY_ID.has(raw)) {
      return NUCLEAR_PRESET_BY_ID.get(raw);
    }
    if (raw && NUCLEAR_FACILITIES.includes(raw)) {
      return NUCLEAR_PRESETS.find((p) => p.facility === raw) || NUCLEAR_PRESETS[0];
    }
    return NUCLEAR_PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0];
  }

  function applyPose(preset) {
    const pose = getNuclearFacilityCameraPose(preset);
    onApplyCameraPose?.(pose);
    return pose;
  }

  function mountPresetSync(preset) {
    activeFacility = preset.facility;
    activePresetId = preset.id;
    if (preset.cutawayDeg !== undefined) cutawayDeg = preset.cutawayDeg;
    const oldSess = session;
    clearHistories();
    session = createNuclearFacilitySession(device, preset, fidelityCfg.id);
    scheduleSessionDispose(oldSess);
    if (preset.autoTriggerAz5 && typeof session.triggerAz5Scram === 'function') {
      session.triggerAz5Scram();
    }
    operatorTargetFieldT = Number(preset.toroidalFieldB0T ?? preset.dipoleFieldT ?? 0);
    applyPose(preset);
    if (mountContainerEl) {
      rebuildUi(mountContainerEl);
    }
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    onStateChange?.(getState());
  }

  function rebuildSessionWithPatch(patch = {}) {
    const basePreset = resolvePreset(activePresetId);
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
    clearHistories();
    session = createNuclearFacilitySession(device, nextCfg, fidelityCfg.id);
    scheduleSessionDispose(oldSess);
    operatorTargetFieldT = Number(nextCfg.toroidalFieldB0T ?? nextCfg.dipoleFieldT ?? 0);
    if (mountContainerEl) rebuildControls();
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    onStateChange?.(getState());
  }

  function makeSlider(labelText, min, max, step, val, fmt, onChange) {
    const row = domEl('div', { className: 'field-row' });
    const head = domEl('div', { className: 'dt-header' });
    head.appendChild(domEl('label', {}, labelText));
    const badge = domEl('span', { className: 'badge' }, fmt(val));
    head.appendChild(badge);
    const inp = domEl('input', {
      type: 'range',
      min: String(min),
      max: String(max),
      step: String(step),
      value: String(val),
      'aria-label': labelText
    });
    const handle = () => {
      const v = Number(inp.value);
      badge.textContent = fmt(v);
      onChange(v);
      if (session) updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    };
    inp.addEventListener('input', handle, { signal });
    inp.addEventListener('change', handle, { signal });
    row.appendChild(head);
    row.appendChild(inp);
    return row;
  }

  function makeSelect(labelText, options, val, onChange, id = null) {
    const row = domEl('div', { className: 'field-row' });
    row.appendChild(domEl('label', {}, labelText));
    const attrs = { 'aria-label': labelText };
    if (id) attrs.id = id;
    const sel = domEl('select', attrs);
    for (const [ov, ol] of options) {
      const o = domEl('option', { value: ov }, ol);
      if (ov === val) o.selected = true;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => {
      onChange(sel.value);
      if (session) updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    }, { signal });
    row.appendChild(sel);
    return row;
  }

  function makeCheckbox(labelText, checked, onChange, id = null) {
    const lbl = domEl('label', {
      className: 'note-muted',
      style: 'display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;'
    });
    lbl.appendChild(domEl('span', {}, labelText));
    const attrs = { type: 'checkbox' };
    if (id) attrs.id = id;
    const inp = domEl('input', attrs);
    inp.checked = Boolean(checked);
    inp.addEventListener('change', () => {
      onChange(Boolean(inp.checked));
      if (session) updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    }, { signal });
    lbl.appendChild(inp);
    return lbl;
  }

  function rebuildControls() {
    if (!controlsWrapEl || !session) return;
    controlsWrapEl.replaceChildren();
    const st = session.getStateParams();

    if (activeFacility === 'tokamak') {
      controlsWrapEl.appendChild(makeSelect('Fusion Fuel Channel', [
        [TOKAMAK_FUELS.DT, 'D + T → ⁴He + n (17.589 MeV)'],
        [TOKAMAK_FUELS.DD, 'D + D → ³He+n / T+p (3.651 MeV)'],
        [TOKAMAK_FUELS.DHe3, 'D + ³He → ⁴He + p (18.353 MeV)']
      ], st.fuel, (v) => session.setRuntimeParams({ fuel: v }), 'ws-nuc-fuel'));
      controlsWrapEl.appendChild(makeSlider('Toroidal Field B₀', 0, 16, 0.1, st.toroidalFieldB0T, (v) => `${v.toFixed(1)} T`, (v) => {
        operatorTargetFieldT = v;
        session.setRuntimeParams({ toroidalFieldB0T: v });
      }));
      controlsWrapEl.appendChild(makeSlider('Plasma Current I_p', 0, 24, 0.5, st.plasmaCurrentMA, (v) => `${v.toFixed(1)} MA`, (v) => session.setRuntimeParams({ plasmaCurrentMA: v })));
      controlsWrapEl.appendChild(makeSlider('Electron Density n_e', 0.2, 3.5, 0.05, st.electronDensity1e20, (v) => `${v.toFixed(2)}×10²⁰`, (v) => session.setRuntimeParams({ electronDensity1e20: v })));
      controlsWrapEl.appendChild(makeSlider('Aux Heating (NBI+ECRH)', 0, 150, 2, st.auxHeatingMW, (v) => `${Math.round(v)} MW`, (v) => session.setRuntimeParams({ auxHeatingMW: v })));
      controlsWrapEl.appendChild(makeSlider('3D Vessel Cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; }));
    } else if (activeFacility === 'stellarator') {
      controlsWrapEl.appendChild(makeSelect('Fusion Fuel Channel', [
        [TOKAMAK_FUELS.DT, 'D + T → ⁴He + n (17.589 MeV)'],
        [TOKAMAK_FUELS.DD, 'D + D → ³He+n / T+p (3.651 MeV)'],
        [TOKAMAK_FUELS.DHe3, 'D + ³He → ⁴He + p (18.353 MeV)']
      ], st.fuel, (v) => session.setRuntimeParams({ fuel: v }), 'ws-nuc-fuel'));
      controlsWrapEl.appendChild(makeSlider('Modular Coil Field B₀', 0, 12, 0.1, st.toroidalFieldB0T, (v) => `${v.toFixed(1)} T`, (v) => {
        operatorTargetFieldT = v;
        session.setRuntimeParams({ toroidalFieldB0T: v });
      }));
      controlsWrapEl.appendChild(makeSlider('Rotational Transform ι', 0.35, 1.75, 0.02, st.iotaEdge, (v) => v.toFixed(2), (v) => session.setRuntimeParams({ iotaEdge: v })));
      controlsWrapEl.appendChild(makeSlider('Helical Ripple ε_eff', 0.004, 0.10, 0.002, st.effectiveRippleEps, (v) => `${(v * 100).toFixed(1)}%`, (v) => session.setRuntimeParams({ effectiveRippleEps: v })));
      controlsWrapEl.appendChild(makeSlider('Aux ECRH Heating', 0, 120, 2, st.auxHeatingMW, (v) => `${Math.round(v)} MW`, (v) => session.setRuntimeParams({ auxHeatingMW: v })));
      controlsWrapEl.appendChild(makeSlider('3D Twisted Cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; }));
    } else if (activeFacility === 'accelerator') {
      const isLepton = String(st.species || '').toLowerCase() === ACCELERATOR_SPECIES.ELECTRON;
      controlsWrapEl.appendChild(makeSelect('Beam Particle Species', [
        [ACCELERATOR_SPECIES.PROTON, 'Protons (p⁺ + p⁺ · 938 MeV)'],
        [ACCELERATOR_SPECIES.ELECTRON, 'Electrons / Positrons (e⁻ + e⁺ · γ⁴)'],
        [ACCELERATOR_SPECIES.LEAD208, 'Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)']
      ], st.species, (v) => rebuildSessionWithPatch({ species: v }), 'ws-nuc-species'));
      controlsWrapEl.appendChild(makeSlider('Dipole Field B', 0, isLepton ? 0.5 : 14, isLepton ? 0.0002 : 0.01, st.dipoleFieldT, (v) => `${isLepton || v < 1.0 ? v.toFixed(4) : v.toFixed(2)} T`, (v) => {
        operatorTargetFieldT = v;
        session.setRuntimeParams({ dipoleFieldT: v });
      }));
      controlsWrapEl.appendChild(makeSlider('FODO Quadrupole G', 0, isLepton ? 15 : 360, isLepton ? 0.25 : 5, st.quadGradientTM, (v) => `${isLepton || v < 20 ? v.toFixed(1) : Math.round(v)} T/m`, (v) => session.setRuntimeParams({ quadGradientTM: v })));
      controlsWrapEl.appendChild(makeSlider('Nb RF Cavity Voltage', 0, 4500, 2, st.rfVoltageMV, (v) => `${Math.round(v)} MV`, (v) => session.setRuntimeParams({ rfVoltageMV: v })));
      controlsWrapEl.appendChild(makeSlider('Dipole Magnet Quench', 0, 100, 2, Math.round(st.dipoleQuenchFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ dipoleQuenchFrac: v / 100 })));
      controlsWrapEl.appendChild(makeCheckbox('Counter-Rotating Collisions (IP1/IP2)', st.collidingMode, (v) => session.setRuntimeParams({ collidingMode: v })));
    } else if (activeFacility === 'rbmk') {
      const rodRow = domEl('div', { className: 'grid-2' });
      const raiseBtn = domEl('button', { className: 'btn', type: 'button', id: 'btn-ws-rbmk-raise' }, '▲ Raise RR (−10%)');
      raiseBtn.addEventListener('click', () => {
        session.nudgeControlRods(-0.10);
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      const lowerBtn = domEl('button', { className: 'btn', type: 'button', id: 'btn-ws-rbmk-lower' }, '▼ Lower RR (+10%)');
      lowerBtn.addEventListener('click', () => {
        session.nudgeControlRods(+0.10);
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      rodRow.appendChild(raiseBtn);
      rodRow.appendChild(lowerBtn);
      controlsWrapEl.appendChild(rodRow);

      const az5Btn = domEl('button', { className: 'btn danger', type: 'button', id: 'btn-ws-rbmk-az5' }, '☢ PRESS AZ-5 EMERGENCY SCRAM');
      az5Btn.addEventListener('click', () => {
        session.triggerAz5Scram();
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      controlsWrapEl.appendChild(az5Btn);

      controlsWrapEl.appendChild(makeSlider('Manual Rods (RR · Top)', 0, 100, 1, Math.round((st.rrRodIns ?? st.rodInsertionFrac) * 100), (v) => `${Math.round(v)}%`, (v) => {
        session.setRuntimeParams({ autoRegulatorEnabled: false, rodInsertionFrac: v / 100 });
      }));
      controlsWrapEl.appendChild(makeSlider('Bottom Short Rods (USP)', 0, 100, 1, Math.round((st.uspRodIns ?? 0.28) * 100), (v) => `${Math.round(v)}%`, (v) => {
        session.setRuntimeParams({ uspInsertionFrac: v / 100 });
      }));
      controlsWrapEl.appendChild(makeCheckbox('Auto Power Regulator (LAC-LAR)', st.autoRegulatorEnabled, (v) => session.setRuntimeParams({ autoRegulatorEnabled: v })));
      controlsWrapEl.appendChild(makeCheckbox('1986 Graphite-Tipped Rods', st.graphiteTippedRods, (v) => session.setRuntimeParams({ graphiteTippedRods: v })));
      controlsWrapEl.appendChild(makeSlider('Left Loop MCPs', 0, 150, 5, Math.round((st.leftPumpFlowFrac ?? st.coolantPumpFlowFrac) * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ leftPumpFlowFrac: v / 100 })));
      controlsWrapEl.appendChild(makeSlider('Right Loop MCPs', 0, 150, 5, Math.round((st.rightPumpFlowFrac ?? st.coolantPumpFlowFrac) * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ rightPumpFlowFrac: v / 100 })));
      controlsWrapEl.appendChild(makeSlider('Steam Condenser Temp', 120, 540, 10, Math.round(st.condenserTempK), (v) => `${Math.round(v)} K`, (v) => session.setRuntimeParams({ condenserTempK: v })));
      controlsWrapEl.appendChild(makeSlider('3D Facility Cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; }));
      controlsWrapEl.appendChild(makeCheckbox('Live 3D Transport Neutrons', showNeutrons, (v) => { showNeutrons = v; }));
    } else if (activeFacility === 'msr') {
      const emRow = domEl('div', { className: 'grid-2' });
      const blkBtn = domEl('button', {
        className: st.stationBlackout ? 'btn' : 'btn cyan',
        type: 'button',
        id: 'btn-ws-msr-blackout'
      }, st.stationBlackout ? '⚡ Restore Power' : '⚡ Blackout');
      blkBtn.addEventListener('click', () => {
        if (session.getStateParams().stationBlackout) {
          session.setRuntimeParams({ stationBlackout: false, freezePlugCoolingOn: true, pumpFlowFrac: 1.0 });
        } else {
          session.triggerStationBlackout();
        }
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      const blowerOn = st.freezePlugCoolingOn !== false;
      const drainBtn = domEl('button', {
        className: blowerOn ? 'btn danger' : 'btn',
        type: 'button',
        id: 'btn-ws-msr-drain'
      }, blowerOn ? '🔥 Melt Freeze Plug' : '❄ Refreeze Plug');
      drainBtn.addEventListener('click', () => {
        if (session.getStateParams().freezePlugCoolingOn !== false) {
          session.triggerFreezePlugDrain();
        } else {
          session.setRuntimeParams({ freezePlugCoolingOn: true });
        }
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      emRow.appendChild(blkBtn);
      emRow.appendChild(drainBtn);
      controlsWrapEl.appendChild(emRow);
      controlsWrapEl.appendChild(makeSlider('Grid Load Demand (HX)', 50, 900, 10, Math.round(st.gridLoadDemandMW), (v) => `${Math.round(v)} MWth`, (v) => session.setRuntimeParams({ gridLoadDemandMW: v })));
      controlsWrapEl.appendChild(makeSlider('FLiBe Salt Pump Flow', 0, 150, 5, Math.round(st.pumpFlowFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ pumpFlowFrac: v / 100 })));
      controlsWrapEl.appendChild(makeSlider('Online He ¹³⁵Xe Sparge', 0, 100, 5, Math.round(st.xeSpargeRate * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ xeSpargeRate: v / 100 })));
      controlsWrapEl.appendChild(makeSlider('3D Vessel Cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; }));
    }

    // Shared Machine Material Stress X-Ray & PeerCompute fidelity controls
    controlsWrapEl.appendChild(makeCheckbox('3D Vessel Stress X-Ray Overlay', showMachineOverlay, (v) => {
      showMachineOverlay = v;
    }, 'chk-ws-nuc-xray'));
    controlsWrapEl.appendChild(makeCheckbox('Unified Machine Telemetry', simulateMachineMaterials, (v) => {
      simulateMachineMaterials = v;
      rebuildControls();
    }));

    const hasScalable = activeFacility === 'tokamak' || activeFacility === 'stellarator' || activeFacility === 'accelerator';
    const world = session?.getWorld?.();
    const liveParticleLabel = activeFacility === 'accelerator'
      ? `${world?.beamParticleCount || 0} beam`
      : (hasScalable ? `${world?.tracerCount || 0} α` : `${world?.grid?.cellCount || 0} cells`);
    const mSt = buildUnifiedMachineSummary(activeFacility, session);
    if (capBadgeEl) {
      capBadgeEl.textContent = `${hasScalable ? fidelityCfg.id.toUpperCase() : 'FIXED GRID'} · ${liveParticleLabel} · ${mSt.elementCount} tri`;
    }
    if (hasScalable) {
      const probedAutoCfg = resolveNuclearFidelityConfig(capProfile, 'auto');
      const autoCounts = resolveUnifiedTierCounts(probedAutoCfg.id);
      controlsWrapEl.appendChild(makeSelect('PeerCompute Particle Fidelity', [
        ['auto', `Auto (${autoCounts.tracers} α / ${autoCounts.beam} Beam)`],
        ['mobile-compact', 'Mobile Compact (256 α · 1,024 Beam)'],
        ['balanced', 'Balanced (512 α · 2,048 Beam)'],
        ['workstation', 'Workstation High (1,024 α · 4,096 Beam)'],
        ['ultra', 'Ultra Max (2,048 α · 8,192 Beam)']
      ], fidelityScaleMode, (v) => {
        fidelityScaleMode = v;
        fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
        mountPresetSync(resolvePreset(activePresetId));
      }, 'ws-nuc-fidelity'));
    }

    if (simulateMachineMaterials && isMagneticFacility(activeFacility)) {
      controlsWrapEl.appendChild(makeSlider('Cryo He Magnet Cooling', 0, 150, 5, Math.round(mSt.cryoCoolPowerFrac * 100), (v) => `${Math.round(v)}%`, (v) => {
        session.setRuntimeParams({ cryoCoolPowerFrac: v / 100 });
      }));
      const qRow = domEl('div', { className: 'grid-2' });
      const qBtn = domEl('button', { className: 'btn danger', type: 'button', id: 'btn-ws-nuc-quench' }, '⚡ Test Coil Quench');
      qBtn.addEventListener('click', () => {
        session.triggerCoilQuench?.();
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      const cBtn = domEl('button', { className: 'btn', type: 'button', id: 'btn-ws-nuc-cryo' }, '❄ Restore Cryo');
      cBtn.addEventListener('click', () => {
        session.restoreCryo?.();
        if (activeFacility === 'tokamak' || activeFacility === 'stellarator') {
          session.setRuntimeParams({ toroidalFieldB0T: operatorTargetFieldT });
        } else if (activeFacility === 'accelerator') {
          session.setRuntimeParams({ dipoleFieldT: operatorTargetFieldT, dipoleQuenchFrac: 0.0 });
        }
        rebuildControls();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }, { signal });
      qRow.appendChild(qBtn);
      qRow.appendChild(cBtn);
      controlsWrapEl.appendChild(qRow);
    }

    const benchBtn = domEl('button', { className: 'btn', type: 'button', id: 'btn-ws-nuc-bench' },
      capProfile?.benchmark?.overallScore
        ? `⚡ Re-Benchmark GPU (${Math.round(capProfile.benchmark.overallScore)})`
        : '⚡ Benchmark GPU (PeerCompute)');
    benchBtn.addEventListener('click', async () => {
      benchBtn.disabled = true;
      benchBtn.textContent = 'Benchmarking…';
      try {
        capProfile = await runUlgCapabilityBenchmark({ force: true });
        fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
        mountPresetSync(resolvePreset(activePresetId));
      } catch {
        benchBtn.disabled = false;
        benchBtn.textContent = '⚡ Benchmark GPU';
      }
    }, { signal });
    controlsWrapEl.appendChild(benchBtn);
  }

  function fillLegend(el, items) {
    if (!el) return;
    el.replaceChildren();
    for (const [color, label] of items || []) {
      const wrap = domEl('span', { style: 'display:inline-flex;align-items:center;gap:3px;' });
      const dot = domEl('i', { style: `display:inline-block;width:7px;height:7px;border-radius:50%;background:${color};` });
      wrap.appendChild(dot);
      wrap.appendChild(document.createTextNode(label));
      el.appendChild(wrap);
    }
  }

  function rebuildUi(containerEl) {
    mountContainerEl = containerEl;
    if (!containerEl) return;
    containerEl.replaceChildren();

    const meta = NUCLEAR_FACILITY_META[activeFacility] || NUCLEAR_FACILITY_META.tokamak;
    const preset = resolvePreset(activePresetId);

    // 5 facility tabs
    const facGrid = domEl('div', { className: 'grid-3', 'aria-label': 'Nuclear Infrastructure Facilities' });
    facBtns = new Map();
    for (const facId of NUCLEAR_FACILITIES) {
      const fMeta = NUCLEAR_FACILITY_META[facId];
      const b = domEl('button', {
        className: `btn${facId === activeFacility ? ' primary active' : ''}`,
        type: 'button',
        'data-ws-nuc-fac': facId,
        style: 'font-size:9.5px;padding:4px 4px;min-height:26px;'
      }, `${fMeta.icon} ${fMeta.shortLabel}`);
      b.addEventListener('click', () => {
        const first = NUCLEAR_PRESETS.find((p) => p.facility === facId);
        if (first) mountPresetSync(first);
      }, { signal });
      facBtns.set(facId, b);
      facGrid.appendChild(b);
    }
    containerEl.appendChild(facGrid);

    // Scenario selector (all presets for active facility)
    const pWrap = domEl('div', { className: 'field-row' });
    pWrap.appendChild(domEl('label', {}, meta.presetsTitle));
    presetSelectEl = domEl('select', { id: 'sel-ws-nuc-preset', 'aria-label': 'Nuclear Facility Scenario' });
    for (const p of NUCLEAR_PRESETS.filter((x) => x.facility === activeFacility)) {
      const o = domEl('option', { value: p.id }, `${p.name} [${p.tag}]`);
      if (p.id === activePresetId) o.selected = true;
      presetSelectEl.appendChild(o);
    }
    presetSelectEl.addEventListener('change', () => {
      const p = resolvePreset(presetSelectEl.value);
      mountPresetSync(p);
    }, { signal });
    pWrap.appendChild(presetSelectEl);
    containerEl.appendChild(pWrap);

    descEl = domEl('div', { className: 'note-muted' }, preset.summary);
    containerEl.appendChild(descEl);

    // Play/Pause, Step, Reset, Refit Camera
    const actRow = domEl('div', { className: 'grid-4' });
    playBtnEl = domEl('button', { className: 'btn primary', type: 'button', id: 'btn-ws-nuc-play' }, paused ? '▶ Play' : '⏸ Pause');
    playBtnEl.addEventListener('click', () => {
      paused = !paused;
      playBtnEl.textContent = paused ? '▶ Play' : '⏸ Pause';
      onStateChange?.(getState());
    }, { signal });
    const stepBtn = domEl('button', { className: 'btn', type: 'button', id: 'btn-ws-nuc-step' }, '⏭ Step');
    stepBtn.addEventListener('click', async () => {
      paused = true;
      if (playBtnEl) playBtnEl.textContent = '▶ Play';
      await stepNow(2);
    }, { signal });
    const resetBtn = domEl('button', { className: 'btn', type: 'button', id: 'btn-ws-nuc-reset' }, '↺ Reset');
    resetBtn.addEventListener('click', () => mountPresetSync(resolvePreset(activePresetId)), { signal });
    const camBtn = domEl('button', { className: 'btn cyan', type: 'button', id: 'btn-ws-nuc-cam', title: 'Refit camera to active nuclear facility' }, '⌖ Fit');
    camBtn.addEventListener('click', () => applyPose(resolvePreset(activePresetId)), { signal });
    actRow.appendChild(playBtnEl);
    actRow.appendChild(stepBtn);
    actRow.appendChild(resetBtn);
    actRow.appendChild(camBtn);
    containerEl.appendChild(actRow);

    // Live status + HUD chips
    const stWrap = domEl('div', { className: 'row', style: 'justify-content:space-between;' });
    statusChipEl = domEl('span', { className: 'badge', id: 'ws-nuc-status' }, 'INIT');
    capBadgeEl = domEl('span', { className: 'muted', style: 'font-size:9px;' }, 'AUTO');
    stWrap.appendChild(statusChipEl);
    stWrap.appendChild(capBadgeEl);
    containerEl.appendChild(stWrap);

    hudStripEl = domEl('div', { className: 'tel-grid' });
    containerEl.appendChild(hudStripEl);

    // Per-facility live physics controls
    controlsWrapEl = domEl('div', { className: 'part-form' });
    containerEl.appendChild(controlsWrapEl);
    rebuildControls();

    // Live telemetry grid
    kvGridEl = domEl('div', { className: 'tel-grid' });
    containerEl.appendChild(kvGridEl);

    // Both live 2D scientific scope canvases
    scope1TitleEl = domEl('div', { className: 'note-muted', style: 'font-weight:700;margin-top:4px;' }, meta.scope1Title);
    scope1CanvasEl = domEl('canvas', { className: 'ws-scale-lab-plot', id: 'ws-nuc-scope-1', width: 280, height: 116 });
    scope1LegendEl = domEl('div', { className: 'row', style: 'font-size:9px;gap:6px;color:var(--muted);font-family:ui-monospace,monospace;' });
    fillLegend(scope1LegendEl, meta.scope1Legend);

    scope2TitleEl = domEl('div', { className: 'note-muted', style: 'font-weight:700;margin-top:4px;' }, meta.scope2Title);
    scope2CanvasEl = domEl('canvas', { className: 'ws-scale-lab-plot', id: 'ws-nuc-scope-2', width: 280, height: 116 });
    scope2LegendEl = domEl('div', { className: 'row', style: 'font-size:9px;gap:6px;color:var(--muted);font-family:ui-monospace,monospace;' });
    fillLegend(scope2LegendEl, meta.scope2Legend);

    containerEl.appendChild(scope1TitleEl);
    containerEl.appendChild(scope1CanvasEl);
    containerEl.appendChild(scope1LegendEl);
    containerEl.appendChild(scope2TitleEl);
    containerEl.appendChild(scope2CanvasEl);
    containerEl.appendChild(scope2LegendEl);
  }

  function updateTelemetryUi(tel, { recordHistory = true } = {}) {
    if (!tel || !active) return;
    const snap = buildNuclearFacilityTelemetrySnapshot(activeFacility, tel, session, { simulateMachineMaterials });
    if (statusChipEl) {
      statusChipEl.textContent = snap.statusText;
      statusChipEl.dataset.state = snap.statusState;
    }
    if (snap.scope1TitleOverride && scope1TitleEl) {
      scope1TitleEl.textContent = snap.scope1TitleOverride;
    }
    if (hudStripEl) {
      hudStripEl.replaceChildren();
      for (const [k, v] of snap.hudChips) {
        const box = domEl('div', { className: 'tel-box' });
        box.appendChild(domEl('span', { className: 'tel-k' }, k));
        box.appendChild(domEl('span', { className: 'tel-v' }, v));
        hudStripEl.appendChild(box);
      }
    }
    if (kvGridEl) {
      kvGridEl.replaceChildren();
      for (const [k, v] of snap.kvRows) {
        const box = domEl('div', { className: 'tel-box' });
        box.appendChild(domEl('span', { className: 'tel-k' }, k));
        box.appendChild(domEl('span', { className: 'tel-v', style: 'font-size:9.5px;' }, v));
        kvGridEl.appendChild(box);
      }
    }

    const light = Boolean(isLightTheme());
    if (activeFacility === 'tokamak') {
      if (recordHistory) {
        lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
        if (lawsonTrail.length > 60) lawsonTrail.shift();
      }
      drawTokamakPoloidalScope(scope1CanvasEl, session?.getEquilibrium?.(), tel, latestSample, light);
      drawLawsonScope(scope2CanvasEl, tel, lawsonTrail, light);
    } else if (activeFacility === 'stellarator') {
      if (recordHistory) {
        lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
        if (lawsonTrail.length > 60) lawsonTrail.shift();
      }
      drawStellaratorPoincareScope(scope1CanvasEl, session?.getEquilibrium?.(), tel, latestSample, light);
      drawLawsonScope(scope2CanvasEl, tel, lawsonTrail, light);
    } else if (activeFacility === 'accelerator') {
      if (recordHistory) {
        historyA.push((tel.beamSurvivalFrac || 0) * 100);
        historyB.push(Math.min(100, Math.log10(1 + (tel.syncLossMeVPerTurn || 0)) * 28));
        historyC.push(Math.min(100, (tel.rmsEmittanceNorm || 0) * 100));
        if (historyA.length > 60) { historyA.shift(); historyB.shift(); historyC.shift(); }
      }
      drawAcceleratorBeamScope(scope1CanvasEl, tel, latestSample, light);
      drawMultiTraceScope(scope2CanvasEl, [
        { values: historyA, min: 0, max: 100, color: '#38bdf8' },
        { values: historyB, min: 0, max: 100, color: '#facc15' },
        { values: historyC, min: 0, max: 100, color: '#56f0b8' }
      ], 'Survival % · Log Sync Rad · Emittance', null, '', light);
    } else if (activeFacility === 'rbmk') {
      const skala = session?.getSkalaSnapshot?.();
      if (skala) {
        drawRbmkSkalaCoreMapScope(scope1CanvasEl, skala, tel, light);
        drawRbmkAxialProfileScope(scope2CanvasEl, skala, tel, light);
      }
    } else if (activeFacility === 'msr') {
      if (recordHistory) {
        historyA.push(tel.saltTempK);
        historyB.push(tel.thermalPowerMW);
        historyC.push((tel.coreSaltFraction || 0) * 100);
        historyD.push((tel.kEff || 0) * 100);
        if (historyA.length > 60) { historyA.shift(); historyB.shift(); historyC.shift(); historyD.shift(); }
      }
      drawMultiTraceScope(scope1CanvasEl, [
        { values: historyA, min: 550, max: 1300, color: '#fb923c' },
        { values: historyB, min: 0, max: 950, color: '#56f0b8' }
      ], 'Salt Temp (K) & Power (MWth)', (FLIBE_MELT_TEMP_K - 550) / 750, `${Math.round(FLIBE_MELT_TEMP_K)} K Melt`, light);
      drawMultiTraceScope(scope2CanvasEl, [
        { values: historyC, min: 0, max: 100, color: '#56f0b8' },
        { values: historyC.map((v) => 100 - v), min: 0, max: 100, color: '#facc15' },
        { values: historyD, min: 0, max: 120, color: '#c084fc' }
      ], 'Core Salt % vs Dump % & k_eff', null, '', light);
    }
  }

  async function activate(presetOrFacilityId = null, containerEl = null) {
    if (disposed) return null;
    if (containerEl) mountContainerEl = containerEl;
    active = true;
    ensureRenderer();
    await ensureRegistriesAndCaps();
    if (disposed || !active) return null;
    const preset = resolvePreset(presetOrFacilityId || activePresetId);
    mountPresetSync(preset);
    showToast(`Loaded ${NUCLEAR_FACILITY_META[preset.facility].shortLabel}: ${preset.name}`, 2000);
    return getState();
  }

  function deactivate() {
    if (!active && !session) return;
    active = false;
    const oldSess = session;
    session = null;
    clearHistories();
    scheduleSessionDispose(oldSess);
    onStateChange?.(getState());
  }

  function stepFrame(dtSec = 1 / 60) {
    if (!active || paused || !session || disposed || stepInFlightCount > 0) return;
    stepInFlightCount += 1;
    frameCounter += 1;
    simElapsedS += Math.max(1e-3, Math.min(0.05, Number(dtSec) || (1 / 60)));
    const sessSnap = session;
    const facSnap = activeFacility;
    const readTel = (frameCounter % 6) === 0 || !sessSnap.getTelemetry().hasGpuTelemetry;
    const dtMacro = facSnap === 'rbmk' ? 0.024 : (facSnap === 'msr' ? 0.032 : 0.04);
    const run = async () => {
      try {
        if (disposed || !active || sessSnap !== session) return;
        const tel = await stepNuclearFacilitySingle(facSnap, sessSnap, { readTelemetry: readTel, dtMacroS: dtMacro });
        if (readTel && !disposed && active && sessSnap === session && tel) {
          updateTelemetryUi(tel);
        }
      } catch (err) {
        if (!disposed && sessSnap === session) {
          console.error('[workshopNuclearFacilityLab] step error:', err);
        }
      } finally {
        stepInFlightCount = Math.max(0, stepInFlightCount - 1);
      }
    };
    stepPromise = stepPromise.then(run, run);
    if ((frameCounter % 12) === 0 && !sampleInFlight && typeof session.readParticleSample === 'function') {
      sampleInFlight = true;
      const sampleSess = session;
      samplePromise = sampleSess.readParticleSample(520).then((s) => {
        if (!disposed && active && sampleSess === session) latestSample = s;
      }).catch(() => {}).finally(() => { sampleInFlight = false; });
    }
  }

  async function stepNow(count = 2) {
    if (!active || !session || disposed) return null;
    const sessSnap = session;
    const facSnap = activeFacility;
    stepInFlightCount += 1;
    const run = async () => {
      try {
        let tel = null;
        for (let i = 0; i < count; i += 1) {
          if (disposed || !active || sessSnap !== session) break;
          const doRead = i === count - 1 || (i % 4) === 3;
          tel = await stepNuclearFacilitySingle(facSnap, sessSnap, { readTelemetry: doRead });
        }
        if (!disposed && active && sessSnap === session && typeof sessSnap.readParticleSample === 'function') {
          try {
            const s = await sessSnap.readParticleSample(520);
            if (!disposed && active && sessSnap === session) latestSample = s;
          } catch {}
        }
        return (sessSnap === session ? (tel || sessSnap.getTelemetry()) : null);
      } finally {
        stepInFlightCount = Math.max(0, stepInFlightCount - 1);
      }
    };
    const next = stepPromise.then(run, run);
    stepPromise = next.then(() => {}, () => {});
    const out = await next;
    if (out && !disposed && active && sessSnap === session) {
      updateTelemetryUi(out);
    }
    return out;
  }

  function renderFrame({ camera, lightMode = false, lightsOut = false, emSensor = null, timeS = null } = {}) {
    if (!active || !session || disposed) return false;
    const rend = ensureRenderer();
    if (!rend) return false;
    rend.render({
      facility: activeFacility,
      session,
      showFeaStressMesh: simulateMachineMaterials && showMachineOverlay,
      showMachineOverlay: simulateMachineMaterials && showMachineOverlay,
      showNeutrons,
      camera,
      cutawayDeg,
      lightMode: Boolean(lightMode),
      mainLights: !lightsOut,
      emSensor: emSensor?.active ? emSensor : null,
      timeS: timeS ?? simElapsedS
    });
    return true;
  }

  function triggerAction(action) {
    if (!session) return null;
    if (action === 'az5' && typeof session.triggerAz5Scram === 'function') session.triggerAz5Scram();
    else if (action === 'raise-rods' && typeof session.nudgeControlRods === 'function') session.nudgeControlRods(-0.15);
    else if (action === 'lower-rods' && typeof session.nudgeControlRods === 'function') session.nudgeControlRods(+0.15);
    else if (action === 'blackout' && typeof session.triggerStationBlackout === 'function') session.triggerStationBlackout();
    else if (action === 'freeze-plug' && typeof session.triggerFreezePlugDrain === 'function') session.triggerFreezePlugDrain();
    else if (action === 'coil-quench' && typeof session.triggerCoilQuench === 'function') session.triggerCoilQuench();
    else if (action === 'restore-cryo' && typeof session.restoreCryo === 'function') {
      session.restoreCryo();
      if (activeFacility === 'tokamak' || activeFacility === 'stellarator') session.setRuntimeParams({ toroidalFieldB0T: operatorTargetFieldT });
      else if (activeFacility === 'accelerator') session.setRuntimeParams({ dipoleFieldT: operatorTargetFieldT, dipoleQuenchFrac: 0.0 });
    }
    if (mountContainerEl) rebuildControls();
    const tel = session.getTelemetry();
    updateTelemetryUi(tel, { recordHistory: false });
    return tel;
  }

  function getState() {
    return {
      active,
      facility: activeFacility,
      presetId: activePresetId,
      paused,
      cutawayDeg,
      showNeutrons,
      showMachineOverlay,
      simulateMachineMaterials,
      hasSession: Boolean(session),
      telemetry: session ? session.getTelemetry() : null,
      params: session ? session.getStateParams() : null,
      machineTelemetry: session ? buildUnifiedMachineSummary(activeFacility, session) : null
    };
  }

  return {
    activate,
    deactivate,
    renderDockInto: (containerEl) => {
      if (active && containerEl) {
        rebuildUi(containerEl);
        if (session) updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      }
    },
    isActive: () => active,
    getCameraPose: () => getNuclearFacilityCameraPose(resolvePreset(activePresetId)),
    stepFrame,
    stepNow,
    renderFrame,
    triggerAction,
    syncTheme: () => {
      if (active && session) updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    },
    getState,
    dispose() {
      disposed = true;
      active = false;
      const oldSess = session;
      const oldRend = nuclearRenderer;
      session = null;
      nuclearRenderer = null;
      clearHistories();
      Promise.allSettled([stepPromise, samplePromise]).then(() => {
        try { oldSess?.dispose?.(); } catch {}
        try { oldRend?.dispose?.(); } catch {}
      });
    }
  };
}

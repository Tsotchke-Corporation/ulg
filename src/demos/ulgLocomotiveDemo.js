// ULG Steam Locomotive Workstation Controller — SNCF 242 A 1 (André Chapelon, 1946)
// (`src/demos/ulgLocomotiveDemo.js`).

import '../styles/ulgRetroTheme.css';
import { initUlgExoWebTuiBridge } from './ulgExoWebTuiBridge.js';
import {
  SNCF_242A1_SPECS,
  createLocomotive242A1SessionWebGpu,
  registerLocomotive242A1Closure,
  registerLocomotive242A1Module
} from '../runtime/steam/locomotive242A1Gpu.js';
import { createUlgLocomotiveRenderer } from './ulgLocomotiveRenderer.js';
import { ClosureRegistry } from '../runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';
import {
  probeUlgCapabilities,
  resolveNuclearFidelityConfig,
  runUlgCapabilityBenchmark
} from '../runtime/ulgPeerComputeCapabilities.js';

export const LOCOMOTIVE_PRESETS = Object.freeze([
  {
    id: 'chapelon-rapide-130',
    name: 'Paris–Lyon Rapide (130 km/h · 650 t)',
    tag: '20 BAR · EXPRESS',
    summary: 'Classic 1948 SNCF express cruise: 20 bar boiler steaming at 400 °C Houlet superheat, balanced HP 42% / LP 52% Walschaerts cut-offs hauling a 650 t passenger train effortlessly at 130 km/h (~3,800 ihp).',
    regulatorFrac: 0.78, hpCutoffFrac: 0.42, lpCutoffFrac: 0.52, coalStokerFrac: 0.80,
    damperFrac: 0.88, injectorFrac: 0.46, brakeFrac: 0.0, trackGradePermille: 0.0,
    trainConsistTonnes: 650.0, wetRails: false, sandingEnabled: false, startingValveOpen: false,
    initialBoilerBar: 19.8, initialFireboxTempK: 1580.0, initialSpeedKmh: 118.0, initialWaterLevelFrac: 0.74,
    cutawayFrac: 0.72
  },
  {
    id: 'blaisy-bas-climb',
    name: 'Blaisy-Bas 8‰ Climb (1,000 t · 5,500 ihp)',
    tag: 'MAX POWER · 8‰',
    summary: 'The historic Dijon–Blaisy-Bas 8‰ mountain trial! Mechanical stoker roaring, Kylchap triple blastpipe pulling fierce O₂ draft through the 5.0 m² coal bed, pushing the 3-cylinder compound past 5,000+ ihp up the grade!',
    regulatorFrac: 1.0, hpCutoffFrac: 0.58, lpCutoffFrac: 0.64, coalStokerFrac: 1.25,
    damperFrac: 1.0, injectorFrac: 0.68, brakeFrac: 0.0, trackGradePermille: 8.0,
    trainConsistTonnes: 1000.0, wetRails: false, sandingEnabled: true, startingValveOpen: false,
    initialBoilerBar: 20.0, initialFireboxTempK: 1740.0, initialSpeedKmh: 96.0, initialWaterLevelFrac: 0.70,
    cutawayFrac: 0.72
  },
  {
    id: 'cold-fireup-depart',
    name: 'Depot Coal Fire-Up & Standing Start',
    tag: 'COAL → STEAM',
    summary: 'Start from warm coals at 0 km/h with low 4 bar steam pressure! Stoker feeds coal, Copper firebox heats the water past saturation, pressure climbs toward 20 bar, then open Regulator + Starting Valve to pull away smoothly.',
    regulatorFrac: 0.35, hpCutoffFrac: 0.68, lpCutoffFrac: 0.70, coalStokerFrac: 1.10,
    damperFrac: 1.0, injectorFrac: 0.15, brakeFrac: 0.0, trackGradePermille: 0.0,
    trainConsistTonnes: 550.0, wetRails: false, sandingEnabled: false, startingValveOpen: true,
    initialBoilerBar: 5.5, initialFireboxTempK: 1120.0, initialSpeedKmh: 0.0, initialWaterLevelFrac: 0.78,
    cutawayFrac: 0.78
  },
  {
    id: 'wet-rail-wheelslip',
    name: 'Wet-Rail Adhesion Limit & 158 km/h Sprint',
    tag: 'SLIP · SPARKS',
    summary: 'Slick rainy French rails (μ = 0.115) under full Regulator & 70% cut-off: tractive effort exceeds 84 t adhesive limit, making the 1.95 m driving wheels slip with bright orange rail sparks! Enable Sanding or ease Regulator to grip.',
    regulatorFrac: 1.0, hpCutoffFrac: 0.70, lpCutoffFrac: 0.72, coalStokerFrac: 0.95,
    damperFrac: 0.92, injectorFrac: 0.45, brakeFrac: 0.0, trackGradePermille: 2.0,
    trainConsistTonnes: 750.0, wetRails: true, sandingEnabled: false, startingValveOpen: true,
    initialBoilerBar: 19.9, initialFireboxTempK: 1620.0, initialSpeedKmh: 28.0, initialWaterLevelFrac: 0.72,
    cutawayFrac: 0.65
  }
]);

const PRESET_BY_ID = new Map(LOCOMOTIVE_PRESETS.map((p) => [p.id, p]));

function isPaperLightMode() {
  return document.documentElement.getAttribute('data-ulg-theme-mode') === 'light';
}

function parseUrlOverrides() {
  const sp = new URLSearchParams(window.location.search);
  const pid = sp.get('preset');
  const base = (pid && PRESET_BY_ID.has(pid)) ? PRESET_BY_ID.get(pid) : LOCOMOTIVE_PRESETS[0];
  const cfg = { ...base };
  if (sp.has('lights')) cfg.mainLights = sp.get('lights') !== '0';
  if (sp.has('cutaway')) {
    const c = Number(sp.get('cutaway'));
    if (Number.isFinite(c)) cfg.cutawayFrac = Math.max(0, Math.min(1, c));
  }
  if (sp.get('fidelity')) cfg.fidelityScale = sp.get('fidelity');
  return cfg;
}

// ---- Live 2D Scopes ----

function drawCompoundPvScope(canvas, tel) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const padL = 30; const padR = 10; const padT = 16; const padB = 18;
  const mapX = (u) => padL + Math.max(0, Math.min(1, u)) * (w - padL - padR);
  const mapY = (pBar) => h - padB - (Math.max(0, Math.min(23, pBar)) / 23.0) * (h - padT - padB);

  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  for (const p of [0, 5, 10, 15, 20]) {
    const y = mapY(p);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillStyle = light ? '#475569' : '#64748b'; ctx.font = '8.5px ui-monospace, monospace';
    ctx.fillText(`${p}b`, 4, y + 3);
  }
  // 20 bar Timbre dashed line
  ctx.save(); ctx.strokeStyle = '#facc15'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(padL, mapY(21.0)); ctx.lineTo(w - padR, mapY(21.0)); ctx.stroke(); ctx.restore();

  const drawLoop = (pts, strokeCol, fillCol) => {
    if (!pts || pts.length < 4) return;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 1) {
      const x = mapX(pts[i][0]); const y = mapY(pts[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fillCol; ctx.fill();
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.8; ctx.stroke();
  };
  drawLoop(tel.hpPvLoop, '#fb923c', 'rgba(251,146,60,0.18)');
  drawLoop(tel.lpPvLoop, '#38bdf8', 'rgba(56,189,248,0.18)');

  ctx.fillStyle = light ? '#334155' : '#94a3b8'; ctx.font = '9px ui-monospace, monospace';
  ctx.fillText(`HP MEP ${tel.hpMepBar.toFixed(1)}b · LP ${tel.lpMepBar.toFixed(1)}b · Rec ${tel.pReceiverBar.toFixed(1)}b`, padL, 11);
  ctx.fillText('0% Stroke', padL, h - 4);
  ctx.fillText('100% V_cyl', w - 58, h - 4);
}

function drawBoilerPowerScope(canvas, histP, histHp, histFire) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const padL = 26; const padR = 8; const padT = 16; const padB = 14;
  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k += 1) {
    const y = padT + (k / 4) * (h - padT - padB);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
  }
  const plot = (vals, mn, mx, col) => {
    if (vals.length < 2) return;
    ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i < vals.length; i += 1) {
      const x = padL + (i / (vals.length - 1)) * (w - padL - padR);
      const vn = Math.max(0, Math.min(1, (vals[i] - mn) / Math.max(1e-6, mx - mn)));
      const y = h - padB - vn * (h - padT - padB);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  plot(histP, 0, 22, '#56f0b8');
  plot(histHp, 0, 6000, '#f43f5e');
  plot(histFire, 300, 2000, '#fb923c');
  ctx.fillStyle = light ? '#334155' : '#94a3b8'; ctx.font = '9px ui-monospace, monospace';
  ctx.fillText('0..22 bar · 0..6000 ihp · 300..2000 K', 6, 11);
}

// ---- Main Workstation Boot ----

export async function bootLocomotiveDemo() {
  const exoBridge = initUlgExoWebTuiBridge({
    labId: 'locomotive',
    title: 'ULG Steam Locomotive — SNCF 242 A 1 (Chapelon 1946)'
  });

  const canvas = document.getElementById('loco-canvas');
  const pvCanvas = document.getElementById('scope-pv');
  const boilerCanvas = document.getElementById('scope-boiler');
  const shellEl = document.getElementById('loco-shell');
  const errEl = document.getElementById('loco-error');
  const presetListEl = document.getElementById('loco-preset-list');
  const presetDescEl = document.getElementById('loco-preset-desc');
  const presetPillEl = document.getElementById('loco-preset-pill');
  const controlsMountEl = document.getElementById('loco-controls-mount');
  const machineMountEl = document.getElementById('loco-machine-mount');
  const capBadgeEl = document.getElementById('loco-cap-badge');
  const kvGridEl = document.getElementById('loco-kv-grid');

  let capProfile = null;
  try { capProfile = await probeUlgCapabilities(); } catch { capProfile = null; }

  let device;
  try {
    const gpuCtx = await requestCompatibleWebGpuDevice({ label: 'ulg-locomotive-242a1-device' });
    device = gpuCtx.device;
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = `WebGPU unavailable: ${err?.message || err}`;
    }
    return;
  }

  const modRegistry = createSimulationModuleRegistry();
  registerLocomotive242A1Module(modRegistry);
  const closureStore = new Map();
  let cSeq = 0;
  const closureRegistry = new ClosureRegistry({
    artifactCache: {
      async put(a) { cSeq += 1; const u = `ulg-loco://closure/${a.closureId}#${cSeq}`; closureStore.set(u, a); return u; },
      async get(u) { return closureStore.get(u) ?? null; },
      async has(u) { return closureStore.has(u); }
    }
  });
  await registerLocomotive242A1Closure(closureRegistry);

  const renderer = createUlgLocomotiveRenderer(device, canvas);
  const initialCfg = parseUrlOverrides();

  let activePresetId = initialCfg.id;
  let cutawayFrac = initialCfg.cutawayFrac ?? 0.72;
  let mainLights = initialCfg.mainLights !== undefined ? Boolean(initialCfg.mainLights) : true;
  let showMaterialOverlay = false;
  let fidelityScaleMode = initialCfg.fidelityScale || 'auto';
  let fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
  let paused = false;
  let simElapsedS = 0;
  let frameCounter = 0;
  let lastFpsMs = performance.now();
  let fpsVal = 60;
  let disposed = false;

  const histP = [];
  const histHp = [];
  const histFire = [];

  // Default dramatic 3/4 starboard cutaway framing showing entire unified 4-8-4 locomotive (boiler, Belpaire firebox, spinning wheels & tender!)
  const camera = { yaw: 0.42, pitch: 0.22, distance: 21.5, target: [-0.8, 2.2, 0.0] };
  function resetCamera() {
    camera.yaw = 0.42; camera.pitch = 0.22; camera.distance = 21.5; camera.target = [-0.8, 2.2, 0.0];
  }

  function createSession(cfg) {
    return createLocomotive242A1SessionWebGpu(device, {
      particleCount: Math.min(65536, fidelityCfg.picParticles),
      materialElementCount: Math.min(24576, fidelityCfg.machineElements),
      ...cfg
    });
  }

  let session = createSession(initialCfg);
  let stepInFlightCount = 0;
  let stepPromise = Promise.resolve();
  function scheduleSessionDispose(oldSess) {
    if (!oldSess) return;
    stepPromise.then(() => {
      try { oldSess.dispose?.(); } catch {}
    }, () => {
      try { oldSess.dispose?.(); } catch {}
    });
  }

  function syncUrlState() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('preset', activePresetId);
      if (!mainLights) u.searchParams.set('lights', '0'); else u.searchParams.delete('lights');
      u.searchParams.set('cutaway', cutawayFrac.toFixed(2));
      if (fidelityScaleMode !== 'auto') u.searchParams.set('fidelity', fidelityScaleMode); else u.searchParams.delete('fidelity');
      window.history.replaceState(null, '', u.toString());
    } catch {}
  }

  function makeSlider(labelText, id, min, max, step, val, fmt, onChange) {
    const row = document.createElement('div'); row.className = 'ctrl-row';
    const head = document.createElement('div'); head.className = 'ctrl-head';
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

  function makeCheckbox(labelText, id, checked, onChange) {
    const lbl = document.createElement('label'); lbl.className = 'chk-row';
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

  function rebuildUi() {
    if (presetListEl) {
      presetListEl.innerHTML = '';
      for (const p of LOCOMOTIVE_PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mode-btn' + (p.id === activePresetId ? ' active' : '');
        btn.innerHTML = `<span>${p.name}</span><small>${p.tag}</small>`;
        btn.addEventListener('click', () => applyPreset(p.id));
        presetListEl.appendChild(btn);
      }
    }
    const p = PRESET_BY_ID.get(activePresetId) || LOCOMOTIVE_PRESETS[0];
    if (presetDescEl) presetDescEl.textContent = p.summary;
    if (presetPillEl) presetPillEl.innerHTML = `${p.name} <span class="pill-tag">${p.tag}</span>`;

    const st = session.getStateParams();
    if (controlsMountEl) {
      controlsMountEl.innerHTML = '';
      const btnRow = document.createElement('div'); btnRow.className = 'btn-row';
      const coalBtn = document.createElement('button');
      coalBtn.type = 'button'; coalBtn.id = 'btn-shovel-coal'; coalBtn.className = 'hdr-btn amber-btn';
      coalBtn.textContent = '⛏ Shovel Coal (+85 kg)';
      coalBtn.addEventListener('click', () => { session.shovelCoalBoost(85); updateTelemetryUi(session.getTelemetry(), { recordHistory: false }); });
      const cylCamBtn = document.createElement('button');
      cylCamBtn.type = 'button'; cylCamBtn.id = 'btn-cam-cylinders'; cylCamBtn.className = 'hdr-btn';
      cylCamBtn.textContent = '🔍 Cylinders & Gear';
      cylCamBtn.addEventListener('click', () => {
        if (cutawayFrac < 0.5) {
          cutawayFrac = 0.72;
          const cutInp = document.getElementById('ctrl-cutaway');
          const cutVal = document.getElementById('val-cutaway');
          if (cutInp) cutInp.value = String(Math.round(cutawayFrac * 100));
          if (cutVal) cutVal.textContent = `${Math.round(cutawayFrac * 100)}%`;
          syncUrlState();
        }
        camera.yaw = 0.08; camera.pitch = 0.06; camera.distance = 6.8; camera.target = [3.85, 1.24, 0.75];
      });
      btnRow.append(coalBtn, cylCamBtn);

      controlsMountEl.append(
        btnRow,
        makeSlider('Regulator / Steam Throttle', 'reg', 0, 100, 1, Math.round(st.regulatorFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ regulatorFrac: v / 100 })),
        makeSlider('Walschaerts Reverser / Cut-Off', 'hpcut', -75, 75, 1, Math.round(st.hpCutoffFrac * 100), (v) => (v < 0 ? `${Math.round(v)}% REV` : (v === 0 ? '0% MID' : `+${Math.round(v)}% FWD`)), (v) => {
          session.setRuntimeParams({ cutoffFrac: v / 100 });
          const nextLp = Math.round(session.getStateParams().lpCutoffFrac * 100);
          const lpInp = document.getElementById('ctrl-lpcut');
          const lpVal = document.getElementById('val-lpcut');
          if (lpInp) lpInp.value = String(nextLp);
          if (lpVal) lpVal.textContent = `${nextLp}%`;
        }),
        makeSlider('LP Cut-Off Trim (2× 680×760)', 'lpcut', -75, 75, 1, Math.round(st.lpCutoffFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ lpCutoffFrac: v / 100 })),
        makeSlider('Mechanical Coal Stoker', 'stoker', 0, 150, 5, Math.round(st.coalStokerFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ coalStokerFrac: v / 100 })),
        makeSlider('Firebox Air Damper (O₂ Draft)', 'damper', 0, 100, 2, Math.round(st.damperFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ damperFrac: v / 100 })),
        makeSlider('ACFI Feedwater Injector', 'inj', 0, 100, 2, Math.round(st.injectorFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ injectorFrac: v / 100 })),
        makeSlider('Westinghouse Air Brake', 'brake', 0, 100, 2, Math.round(st.brakeFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ brakeFrac: v / 100 })),
        makeSlider('Track Grade (‰)', 'grade', -10, 15, 0.5, st.trackGradePermille, (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}‰`, (v) => session.setRuntimeParams({ trackGradePermille: v })),
        makeSlider('Express Consist Mass', 'mass', 0, 1200, 25, Math.round(st.trainConsistTonnes), (v) => `${Math.round(v)} t`, (v) => session.setRuntimeParams({ trainConsistTonnes: v })),
        makeSlider('3D Boiler & Cylinder Cutaway', 'cutaway', 0, 100, 5, Math.round(cutawayFrac * 100), (v) => `${Math.round(v)}%`, (v) => { cutawayFrac = v / 100; }),
        makeCheckbox('Compound Starting Valve (Live → LP)', 'startv', st.startingValveOpen, (v) => session.setRuntimeParams({ startingValveOpen: v })),
        makeCheckbox('Wet Rails (Low Adhesion μ=0.115)', 'wet', st.wetRails, (v) => session.setRuntimeParams({ wetRails: v })),
        makeCheckbox('Rail Sanding (+Adhesion)', 'sand', st.sandingEnabled, (v) => session.setRuntimeParams({ sandingEnabled: v }))
      );
    }

    if (machineMountEl) {
      machineMountEl.innerHTML = '';
      if (capBadgeEl) {
        capBadgeEl.textContent = `FIXED GRID · ${session.particleCount} FVM · ${session.materialElementCount} tri`;
      }
      const hw = document.createElement('div');
      hw.style.cssText = 'font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;';
      hw.textContent = capProfile
        ? `PeerCompute: ${capProfile.summaryBadge} · Unified 16×10×10 FVM + ${session.materialElementCount}-tri Shell`
        : `PeerCompute: Default WebGPU · Unified 16×10×10 FVM + ${session.materialElementCount}-tri Shell`;

      const ovlChk = makeCheckbox('✦ Structural Thermal / Hoop-Stress Overlay', 'mat-overlay', showMaterialOverlay, (v) => { showMaterialOverlay = v; });
      const benchRow = document.createElement('div'); benchRow.className = 'btn-row';
      const benchBtn = document.createElement('button');
      benchBtn.type = 'button'; benchBtn.className = 'hdr-btn';
      benchBtn.textContent = capProfile?.benchmark?.overallScore
        ? `⚡ Re-Benchmark (Score ${Math.round(capProfile.benchmark.overallScore)})`
        : '⚡ Benchmark GPU (PeerCompute)';
      benchBtn.addEventListener('click', async () => {
        benchBtn.disabled = true; benchBtn.textContent = 'Benchmarking…';
        try {
          capProfile = await runUlgCapabilityBenchmark({ force: true });
          fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
          applyPreset(activePresetId);
        } catch {
          benchBtn.disabled = false; benchBtn.textContent = '⚡ Benchmark GPU';
        }
      });
      benchRow.appendChild(benchBtn);
      machineMountEl.append(hw, ovlChk, benchRow);
    }
  }

  function applyPreset(id) {
    const p = PRESET_BY_ID.get(id) || LOCOMOTIVE_PRESETS[0];
    activePresetId = p.id;
    if (p.cutawayFrac !== undefined) cutawayFrac = p.cutawayFrac;
    const oldSess = session;
    histP.length = 0; histHp.length = 0; histFire.length = 0;
    session = createSession(p);
    scheduleSessionDispose(oldSess);
    rebuildUi();
    syncUrlState();
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
  }

  function updateTelemetryUi(tel, { recordHistory = true } = {}) {
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('hud-fps', String(Math.round(fpsVal)));
    setT('hud-speed', `${tel.speedKmh.toFixed(1)} km/h`);
    setT('hud-boiler', `${tel.boilerPressureGaugeBar.toFixed(1)} bar`);
    setT('hud-power', `${Math.round(tel.indicatedHP)} ihp`);
    const chip = document.getElementById('hud-status-chip');
    if (chip) {
      if (tel.crownSheetOverheat) { chip.textContent = '🔥 CROWN SHEET LOW WATER!'; chip.dataset.state = 'danger'; }
      else if (tel.wheelSlipRatio > 0.12) { chip.textContent = `⚡ WHEEL SLIP (${Math.round(tel.wheelSlipRatio * 100)}%)`; chip.dataset.state = 'danger'; }
      else if (tel.safetyValveOpen) { chip.textContent = '💨 SAFETY VALVES LIFTING (20.4b)'; chip.dataset.state = 'ignited'; }
      else if (tel.indicatedHP > 4200) { chip.textContent = `🔥 CHAPELON FULL POWER (${Math.round(tel.indicatedHP)} ihp)`; chip.dataset.state = 'ignited'; }
      else { chip.textContent = 'COMPOUND STEAMING'; chip.dataset.state = 'stable'; }
    }
    if (kvGridEl) {
      const rows = [
        ['Speed / Drivers', `${tel.speedKmh.toFixed(1)} km/h · ${Math.round(tel.wheelRpm)} RPM (1.95 m)`],
        ['Indicated / Drawbar', `${Math.round(tel.indicatedHP)} ihp (${Math.round(tel.indicatedPowerKW)} kW) · ${Math.round(tel.drawbarHP)} dbhp`],
        ['Tractive / Adhesion', `${tel.indicatedTractiveKN.toFixed(1)} kN / ${tel.railAdhesionKN.toFixed(1)} kN max`],
        ['Boiler / Superheat', `${tel.boilerPressureGaugeBar.toFixed(2)} bar · ${Math.round(tel.superheatTempC)} °C (Houlet)`],
        ['3-Cyl Pressures', `HP ${tel.pAdmHpBar.toFixed(1)}b → Rec ${tel.pReceiverBar.toFixed(1)}b → Exh ${tel.pExhLpBar.toFixed(2)}b`],
        ['Walschaerts Rods', `F_p ${(tel.pistonRightForceKN ?? 0).toFixed(0)} kN · τ ${(tel.crankTorqueKNm ?? 0).toFixed(0)} kN·m · V ${(tel.valveRightDisplacementMm ?? 0).toFixed(0)} mm`],
        ['Coal Combustion (C)', `${Math.round(tel.coalBurnRateKgPerHr)} kg/h · ${tel.coalThermalMW.toFixed(1)} MWth (${tel.thermalEfficiencyPct.toFixed(1)}% η)`],
        ['GPU Arrhenius C+O₂', `${(tel.gpuCo2MassKg || 0).toFixed(2)} kg CO₂ (${(tel.reactionRatePerS || 0).toFixed(0)} g/s)`],
        ['Flue Exhaust Chem', tel.exhaustComposition?.active
          ? `CO₂ ${tel.exhaustComposition.co2Pct.toFixed(1)}% · O₂ ${(tel.exhaustComposition.o2Pct ?? 0).toFixed(1)}% · N₂ ${tel.exhaustComposition.n2Pct.toFixed(1)}% · CO ${tel.exhaustComposition.coPct.toFixed(2)}% · SO₂ ${Math.round(tel.exhaustComposition.so2Ppm)}ppm · NOx ${Math.round(tel.exhaustComposition.noxPpm)}ppm · Opacity ${Math.round(tel.exhaustComposition.sootFrac * 100)}%`
          : 'Idle / Ambient Air (21% O₂ · 79% N₂)'],
        ['3D FVM Boiler H₂O', `${tel.gpuLiquidCellCount || 0} liq cells @ ${Math.round(tel.gpuAvgWaterTempK || tel.boilerWaterTempK)} K (IAPWS-97)`],
        ['Firebox / Kylchap', `${Math.round(tel.fireboxTempK)} K · Draft ${(tel.kylchapDraftNorm * 100).toFixed(0)}% · ${tel.steamFlowKgS.toFixed(2)} kg/s`],
        ['Water / Tender Coal', `Boiler ${Math.round(tel.boilerWaterLevelFrac * 100)}% · ${(tel.tenderCoalKg * 1e-3).toFixed(2)} t C · ${(tel.tenderWaterKg * 1e-3).toFixed(1)} m³`],
        ['Cu Crown / Fe Barrel', `Cu ${Math.round(tel.gpuMaxCopperFireboxK)} K · Fe ${Math.round(tel.gpuMaxSteelBoilerK)} K (${Math.round(tel.gpuPeakHoopStressNorm * 100)}% σ_y)`],
        ['Kirchhoff-Love Shell', `σ_θ ${(tel.boilerFeaAvgHoopMPa ?? 0).toFixed(1)} MPa · σ_vM ${(tel.boilerFeaMaxVonMisesMPa ?? 0).toFixed(1)} MPa · ΔR ${(tel.boilerFeaRadialExpansionMm ?? 0).toFixed(2)} mm · SF ${(tel.boilerFeaSafetyFactor ?? 99).toFixed(1)}× · ${(tel.materialElementCount || 0).toLocaleString()} el`],
        ['GPU MLS-MPM Cu Crown', tel.hasGpuTelemetry
          ? `${(tel.mpmActiveParticles || 0).toLocaleString()} pts · ${tel.mpmFracturedCount || 0} frac · ${(tel.mpmMoltenMassKg || 0).toFixed(1)} kg melt · ${Math.round(tel.mpmMaxTempK || 0)} K`
          : 'Pending GPU…']
      ];
      kvGridEl.innerHTML = rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join('');
    }
    if (recordHistory) {
      histP.push(tel.boilerPressureGaugeBar);
      histHp.push(tel.indicatedHP);
      histFire.push(tel.fireboxTempK);
      if (histP.length > 60) { histP.shift(); histHp.shift(); histFire.shift(); }
    }
    drawCompoundPvScope(pvCanvas, tel);
    drawBoilerPowerScope(boilerCanvas, histP, histHp, histFire);
  }

  // ---- Header, Lights-Out, Mobile Drawers, Orbit & Pinch Zoom ----
  const btnPause = document.getElementById('btn-pause');
  const btnStep = document.getElementById('btn-step');
  const btnReset = document.getElementById('btn-reset');
  const btnMainLights = document.getElementById('btn-main-lights');
  const btnStageLights = document.getElementById('btn-stage-lights');
  const btnShare = document.getElementById('btn-share-link');
  const btnCopy = document.getElementById('btn-copy-url');
  const btnResetCam = document.getElementById('btn-reset-cam');
  const btnHelp = document.getElementById('btn-help');
  const helpModal = document.getElementById('loco-help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnMobCtrl = document.getElementById('btn-mobile-controls');
  const btnMobData = document.getElementById('btn-mobile-telemetry');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');

  function syncLightsUi() {
    if (btnMainLights) {
      btnMainLights.textContent = mainLights ? '💡 Lights: ON' : '🌙 Night Run';
      btnMainLights.classList.toggle('amber-btn', !mainLights);
    }
    if (btnStageLights) btnStageLights.textContent = mainLights ? '💡' : '🌙';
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
  btnStep?.addEventListener('click', () => {
    paused = true; if (btnPause) btnPause.textContent = '▶ Play';
    const sessSnap = session;
    stepInFlightCount += 1;
    const runSingle = async () => {
      try {
        if (disposed || sessSnap !== session) return;
        const tel = await sessSnap.step({ substeps: 4, dtS: 0.08, readTelemetry: true });
        if (!disposed && sessSnap === session) updateTelemetryUi(tel);
      } catch (err) {
        if (!disposed && sessSnap === session) {
          console.error('[ulgLocomotiveDemo] single step error:', err);
        }
      } finally {
        stepInFlightCount = Math.max(0, stepInFlightCount - 1);
      }
    };
    stepPromise = stepPromise.then(runSingle, runSingle);
  });
  btnReset?.addEventListener('click', () => applyPreset(activePresetId));
  const copyUrl = () => { syncUrlState(); navigator.clipboard?.writeText(window.location.href).catch(() => {}); };
  btnShare?.addEventListener('click', copyUrl);
  btnCopy?.addEventListener('click', copyUrl);
  btnResetCam?.addEventListener('click', resetCamera);
  btnZoomIn?.addEventListener('click', () => { camera.distance = Math.max(5.5, camera.distance * 0.84); });
  btnZoomOut?.addEventListener('click', () => { camera.distance = Math.min(55, camera.distance * 1.18); });
  btnZoomReset?.addEventListener('click', resetCamera);
  btnHelp?.addEventListener('click', () => { if (helpModal) helpModal.hidden = false; });
  btnHelpClose?.addEventListener('click', () => { if (helpModal) helpModal.hidden = true; });
  btnMobCtrl?.addEventListener('click', () => { shellEl?.classList.remove('mobile-right-open'); shellEl?.classList.toggle('mobile-controls-open'); });
  btnMobData?.addEventListener('click', () => { shellEl?.classList.remove('mobile-controls-open'); shellEl?.classList.toggle('mobile-right-open'); });

  const pointers = new Map();
  let prevPinchDist = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      prevPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x; const dy = e.clientY - prev.y;
    prev.x = e.clientX; prev.y = e.clientY;
    if (pointers.size === 1) {
      camera.yaw -= dx * 0.0075;
      camera.pitch = Math.max(-0.45, Math.min(1.25, camera.pitch + dy * 0.0065));
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (prevPinchDist && dist > 10) camera.distance = Math.max(5.5, Math.min(55, camera.distance * (prevPinchDist / dist)));
      prevPinchDist = dist;
    }
  });
  const endPtr = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) prevPinchDist = null; };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = normalizeWheelDeltaY(e);
    camera.distance = Math.max(5.5, Math.min(55, camera.distance * Math.exp(dy * 0.0012)));
  }, { passive: false });

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(64, Math.round(rect.width * dpr));
    const h = Math.max(64, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  rebuildUi();
  updateTelemetryUi(session.getTelemetry(), { recordHistory: false });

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
      const readTel = (frameCounter % 4) === 0 || !sessSnap.getTelemetry().hasGpuTelemetry;
      const runTickStep = async () => {
        try {
          if (disposed || sessSnap !== session) return;
          // Exact 1:1 60 Hz real-time interactive dtS = 0.016 s (never over-substeps mobile GPUs!)
          const tel = await sessSnap.step({ substeps: 4, dtS: 0.016, readTelemetry: readTel });
          if (!disposed && sessSnap === session && (readTel || tel.hasGpuTelemetry)) updateTelemetryUi(tel);
        } catch (err) {
          if (!disposed && sessSnap === session) {
            console.error('[ulgLocomotiveDemo] live rAF step error:', err);
          }
        } finally {
          stepInFlightCount = Math.max(0, stepInFlightCount - 1);
        }
      };
      stepPromise = stepPromise.then(runTickStep, runTickStep);
    }
    renderer.render({
      session,
      camera,
      cutawayFrac,
      showMaterialOverlay,
      lightMode: isPaperLightMode(),
      mainLights,
      timeS: simElapsedS
    });
    if (!disposed) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.__ulgLocomotiveDemo = {
    specs: SNCF_242A1_SPECS,
    getState: () => ({
      presetId: activePresetId,
      paused,
      cutawayFrac,
      mainLights,
      showMaterialOverlay,
      lightMode: isPaperLightMode(),
      fidelityScaleMode,
      fidelityCfg,
      telemetry: session.getTelemetry(),
      params: session.getStateParams(),
      camera: { ...camera }
    }),
    setPreset: (id) => { applyPreset(id); return session.getTelemetry(); },
    setMainLights: (on) => { setMainLights(on); return mainLights; },
    setCutaway: (f) => {
      const v = Number(f);
      if (Number.isFinite(v)) {
        cutawayFrac = Math.max(0, Math.min(1, v));
        const cutInp = document.getElementById('ctrl-cutaway');
        const cutVal = document.getElementById('val-cutaway');
        if (cutInp) cutInp.value = String(Math.round(cutawayFrac * 100));
        if (cutVal) cutVal.textContent = `${Math.round(cutawayFrac * 100)}%`;
        syncUrlState();
      }
      return cutawayFrac;
    },
    setCamera: ({ yaw, pitch, distance, target } = {}) => {
      if (Number.isFinite(yaw)) camera.yaw = yaw;
      if (Number.isFinite(pitch)) camera.pitch = pitch;
      if (Number.isFinite(distance)) camera.distance = distance;
      if (Array.isArray(target) && target.length === 3) camera.target = [...target];
      return { ...camera };
    },
    setMaterialOverlay: (on) => { showMaterialOverlay = Boolean(on); rebuildUi(); return showMaterialOverlay; },
    setFidelityScale: (mode) => {
      fidelityScaleMode = String(mode || 'auto');
      fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
      applyPreset(activePresetId);
      return fidelityCfg;
    },
    setParams: (patch) => {
      session.setRuntimeParams(patch);
      rebuildUi();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return session.getTelemetry();
    },
    stepOnce: async (n = 6) => {
      const sessSnap = session;
      stepInFlightCount += 1;
      const runOnce = async () => {
        try {
          let tel = sessSnap.getTelemetry();
          for (let i = 0; i < n; i += 1) {
            if (disposed || sessSnap !== session) return session.getTelemetry();
            tel = await sessSnap.step({ substeps: 4, dtS: 0.08, readTelemetry: i === n - 1 || i % 3 === 2 });
          }
          if (!disposed && sessSnap === session) {
            updateTelemetryUi(tel);
            renderer.render({
              session,
              camera,
              cutawayFrac,
              showMaterialOverlay,
              lightMode: isPaperLightMode(),
              mainLights,
              timeS: simElapsedS
            });
          }
          return tel;
        } finally {
          stepInFlightCount = Math.max(0, stepInFlightCount - 1);
        }
      };
      const out = stepPromise.then(runOnce, runOnce);
      stepPromise = out.catch(() => {});
      return out;
    },
    setPaused: (p) => {
      paused = Boolean(p);
      if (btnPause) btnPause.textContent = paused ? '▶ Play' : '⏸ Pause';
      return paused;
    },
    capturePng: () => canvas.toDataURL('image/png'),
    dispose: () => {
      disposed = true;
      const oldSess = session;
      stepPromise.then(() => {
        try { oldSess?.dispose?.(); } catch {}
        try { renderer.dispose(); } catch {}
      }, () => {
        try { oldSess?.dispose?.(); } catch {}
        try { renderer.dispose(); } catch {}
      });
      exoBridge?.dispose?.();
    }
  };
}

if (typeof document !== 'undefined') {
  bootLocomotiveDemo();
}

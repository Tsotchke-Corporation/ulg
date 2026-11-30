// ULG First-Principles WebGPU Tokamak Fusion Reactor Workstation Controller
// (`src/demos/ulgTokamakDemo.js`).
//
// Combines ULG's Gate 1 nuclear fusion Q-values, Bosch-Hale (1992) Gamow-peak
// reactivity, exact div(B)=0 Grad-Shafranov Solov'ev X-point equilibrium,
// 100% WebGPU 3D Relativistic Boris-Pusher PIC ions/alphas/W-impurities,
// Gate 1-2 plasma-facing materials (W, Be, Cu, Li-6), cutaway GGX PBR 3D vessel,
// and live Poloidal (R, Z) & Lawson Triple-Product diagnostic scopes!

import '../styles/ulgRetroTheme.css';
import { initUlgExoWebTuiBridge } from './ulgExoWebTuiBridge.js';
import {
  TOKAMAK_FUELS,
  TOKAMAK_PARTICLE_STRIDE_FLOATS,
  createTokamakFusionSessionWebGpu,
  evaluateBoschHaleReactivityM3PerS,
  evaluateGradShafranovPsi,
  registerTokamakFusionClosure,
  registerTokamakFusionModule
} from '../runtime/plasma/tokamakFusionGpu.js';
import { createUlgTokamakRenderer } from './ulgTokamakRenderer.js';
import { ClosureRegistry } from '../runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';

export const TOKAMAK_PRESETS = Object.freeze([
  {
    id: 'iter-q10',
    name: 'ITER Q=10 Burning Plasma (D–T)',
    tag: 'D–T · Q≥10',
    summary: 'Full-scale D–T tokamak (R₀=6.2 m, a=2.0 m, B₀=5.3 T, I_p=15 MA, P_aux=50 MW): q_95 ≈ 3.0 stable H-mode burning plasma generating ~500+ MW fusion power, 3.5 MeV alpha self-heating & ⁶Li tritium breeding (TBR > 1.1).',
    fuel: TOKAMAK_FUELS.DT,
    majorRadiusM: 6.2,
    minorRadiusM: 2.0,
    elongationKappa: 1.70,
    triangularityDelta: 0.33,
    toroidalFieldB0T: 5.3,
    plasmaCurrentMA: 15.0,
    electronDensity1e20: 1.0,
    auxHeatingMW: 50.0,
    initialCoreTempKev: 16.5,
    allowRespawn: true,
    li6EnrichmentFrac: 0.60,
    cutawayDeg: 250
  },
  {
    id: 'sparc-high-field',
    name: 'SPARC Compact High-Field (12.2 T)',
    tag: 'HTS · 12.2 T',
    summary: 'Compact high-field REBCO tokamak (R₀=1.85 m, a=0.57 m, B₀=12.2 T, I_p=8.7 MA, n_e=3.1×10²⁰ m⁻³): intense B⁴ fusion power density reaches Q > 8 inside a compact 22 m³ chamber.',
    fuel: TOKAMAK_FUELS.DT,
    majorRadiusM: 1.85,
    minorRadiusM: 0.57,
    elongationKappa: 1.97,
    triangularityDelta: 0.54,
    toroidalFieldB0T: 12.2,
    plasmaCurrentMA: 8.7,
    electronDensity1e20: 3.1,
    auxHeatingMW: 11.0,
    initialCoreTempKev: 15.5,
    allowRespawn: true,
    li6EnrichmentFrac: 0.65,
    cutawayDeg: 250
  },
  {
    id: 'd-he3-aneutronic',
    name: 'D–³He Aneutronic High-B Reactor',
    tag: 'ANEUTRONIC',
    summary: 'Advanced D + ³He → ⁴He + p (18.35 MeV, 98% charged!) at B₀=14.0 T & T_i ≈ 62 keV: near-zero 14 MeV neutron wall load while synchrotron & Bremsstrahlung challenge confinement.',
    fuel: TOKAMAK_FUELS.DHe3,
    majorRadiusM: 5.4,
    minorRadiusM: 1.7,
    elongationKappa: 1.80,
    triangularityDelta: 0.42,
    toroidalFieldB0T: 14.0,
    plasmaCurrentMA: 19.0,
    electronDensity1e20: 1.4,
    auxHeatingMW: 110.0,
    initialCoreTempKev: 62.0,
    allowRespawn: true,
    li6EnrichmentFrac: 0.30,
    cutawayDeg: 250
  },
  {
    id: 'disruption-tungsten',
    name: 'Kruskal–Shafranov Disruption & W Melt',
    tag: 'q₉₅ < 2 KINK',
    summary: 'Overdriven I_p=22.5 MA pushes safety factor q_95 < 2.0, triggering m=2/n=1 MHD kink collapse! Heat flux floods the Gate 1–2 Tungsten (W, T_m=3,695 K) divertor, making it blaze incandescent & sputter W impurities into the core.',
    fuel: TOKAMAK_FUELS.DT,
    majorRadiusM: 6.2,
    minorRadiusM: 2.0,
    elongationKappa: 1.70,
    triangularityDelta: 0.33,
    toroidalFieldB0T: 4.2,
    plasmaCurrentMA: 22.5,
    electronDensity1e20: 1.45,
    auxHeatingMW: 95.0,
    initialCoreTempKev: 14.5,
    allowRespawn: true,
    li6EnrichmentFrac: 0.60,
    cutawayDeg: 250
  },
  {
    id: 'null-field-test',
    name: 'Null-Field Ballistic Loss Test (B₀ = 0)',
    tag: 'PROOF: B=0',
    summary: 'Star Spec honesty verification: turning off magnetic confinement (B₀=0 T, I_p=0 MA, recycling OFF) causes every Relativistic Boris PIC ion to stream straight out into the first wall — proving zero scripted orbits!',
    fuel: TOKAMAK_FUELS.DT,
    majorRadiusM: 6.2,
    minorRadiusM: 2.0,
    elongationKappa: 1.70,
    triangularityDelta: 0.33,
    toroidalFieldB0T: 0.0,
    plasmaCurrentMA: 0.0,
    electronDensity1e20: 1.0,
    auxHeatingMW: 0.0,
    initialCoreTempKev: 12.0,
    allowRespawn: false,
    li6EnrichmentFrac: 0.60,
    cutawayDeg: 250
  }
]);

const PRESET_BY_ID = new Map(TOKAMAK_PRESETS.map((p) => [p.id, p]));

function parseUrlOverrides() {
  const sp = new URLSearchParams(window.location.search);
  const presetId = sp.get('preset');
  const base = PRESET_BY_ID.get(presetId) || TOKAMAK_PRESETS[0];
  const num = (k, fb) => {
    const raw = sp.get(k);
    if (raw === null || raw === '') return fb;
    const v = Number(raw);
    return Number.isFinite(v) ? v : fb;
  };
  const fuelRaw = sp.get('fuel');
  const fuel = fuelRaw && Object.values(TOKAMAK_FUELS).includes(fuelRaw) ? fuelRaw : base.fuel;
  return {
    presetId: base.id,
    fuel,
    majorRadiusM: base.majorRadiusM,
    minorRadiusM: base.minorRadiusM,
    elongationKappa: base.elongationKappa,
    triangularityDelta: base.triangularityDelta,
    toroidalFieldB0T: num('B0', base.toroidalFieldB0T),
    plasmaCurrentMA: num('Ip', base.plasmaCurrentMA),
    electronDensity1e20: num('ne', base.electronDensity1e20),
    auxHeatingMW: num('Paux', base.auxHeatingMW),
    initialCoreTempKev: base.initialCoreTempKev,
    allowRespawn: sp.has('respawn') ? sp.get('respawn') !== '0' : base.allowRespawn,
    li6EnrichmentFrac: base.li6EnrichmentFrac,
    cutawayDeg: num('cutaway', base.cutawayDeg)
  };
}

function isPaperLightMode() {
  return document.documentElement.getAttribute('data-ulg-theme-mode') === 'light';
}

// ---- Live 2D Scope 1: Poloidal (R, Z) Grad-Shafranov Flux Contours + Live GPU PIC Particles ----

function drawPoloidalScope(canvas, eq, tel, particleSample) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const light = isPaperLightMode();

  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const rMin = Math.max(0.15, eq.R0 - eq.a * 1.48);
  const rMax = eq.R0 + eq.a * 1.48;
  const zSpan = eq.a * eq.kappa * 1.52;
  const pad = 16;
  const mapX = (R) => pad + ((R - rMin) / Math.max(0.1, rMax - rMin)) * (w - pad * 2);
  const mapY = (Z) => h - pad - ((Z + zSpan) / Math.max(0.1, 2 * zSpan)) * (h - pad * 2);

  // Grid & magnetic axis crosshair
  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mapX(eq.R0), pad);
  ctx.lineTo(mapX(eq.R0), h - pad);
  ctx.moveTo(pad, mapY(0));
  ctx.lineTo(w - pad, mapY(0));
  ctx.stroke();

  // Sample psi(R, Z) contours (0.25, 0.55, 0.85, 1.0 separatrix) via clean marching-cell line plot
  const nx = 44;
  const ny = 44;
  const psiGrid = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j += 1) {
    const Z = -zSpan + (j / ny) * (2 * zSpan);
    for (let i = 0; i <= nx; i += 1) {
      const R = rMin + (i / nx) * (rMax - rMin);
      psiGrid[j * (nx + 1) + i] = evaluateGradShafranovPsi(R, Z, eq);
    }
  }
  const levels = [
    { v: 0.25, col: light ? 'rgba(18,94,138,0.45)' : 'rgba(86,194,255,0.42)', lw: 1 },
    { v: 0.55, col: light ? 'rgba(18,94,138,0.55)' : 'rgba(86,240,184,0.48)', lw: 1 },
    { v: 0.96, col: light ? 'rgba(180,38,90,0.92)' : 'rgba(244,114,182,0.85)', lw: 1.6 }
  ];
  for (const lv of levels) {
    ctx.strokeStyle = lv.col;
    ctx.lineWidth = lv.lw;
    ctx.beginPath();
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        const idx = j * (nx + 1) + i;
        const v00 = psiGrid[idx] - lv.v;
        const v10 = psiGrid[idx + 1] - lv.v;
        const v01 = psiGrid[idx + nx + 1] - lv.v;
        const v11 = psiGrid[idx + nx + 2] - lv.v;
        const pts = [];
        const interp = (va, vb) => Math.max(0, Math.min(1, va / (va - vb)));
        if ((v00 < 0) !== (v10 < 0)) pts.push([i + interp(v00, v10), j]);
        if ((v10 < 0) !== (v11 < 0)) pts.push([i + 1, j + interp(v10, v11)]);
        if ((v01 < 0) !== (v11 < 0)) pts.push([i + interp(v01, v11), j + 1]);
        if ((v00 < 0) !== (v01 < 0)) pts.push([i, j + interp(v00, v01)]);
        if (pts.length >= 2) {
          const x0 = pad + (pts[0][0] / nx) * (w - pad * 2);
          const y0 = h - pad - (pts[0][1] / ny) * (h - pad * 2);
          const x1 = pad + (pts[1][0] / nx) * (w - pad * 2);
          const y1 = h - pad - (pts[1][1] / ny) * (h - pad * 2);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
      }
    }
    ctx.stroke();
  }

  // First-wall D boundary outline
  ctx.strokeStyle = light ? 'rgba(60,65,75,0.65)' : 'rgba(180,200,215,0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let k = 0; k <= 48; k += 1) {
    const th = (k / 48) * Math.PI * 2;
    const R = eq.R0 + eq.a * 1.18 * Math.cos(th + eq.delta * Math.sin(th));
    const Z = eq.a * eq.kappa * 1.24 * Math.sin(th);
    const x = mapX(R);
    const y = mapY(Z);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Lower X-Point Tungsten Divertor Cassette
  const rx = eq.R0 - 0.28 * eq.a;
  const zx = -1.16 * eq.a * eq.kappa;
  const divGlow = Math.max(0, Math.min(1, (tel.divertorTempK - 800) / 2600));
  ctx.strokeStyle = divGlow > 0.15
    ? `rgb(${Math.round(215 + 40 * divGlow)}, ${Math.round(135 - 55 * divGlow + 90 * divGlow * divGlow)}, ${Math.round(40 + 160 * divGlow * divGlow)})`
    : (light ? '#4b5563' : '#94a3b8');
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(mapX(rx - eq.a * 0.48), mapY(zx + eq.a * eq.kappa * 0.14));
  ctx.lineTo(mapX(rx - eq.a * 0.20), mapY(zx - eq.a * eq.kappa * 0.08));
  ctx.lineTo(mapX(rx), mapY(zx + eq.a * eq.kappa * 0.04));
  ctx.lineTo(mapX(rx + eq.a * 0.22), mapY(zx - eq.a * eq.kappa * 0.08));
  ctx.lineTo(mapX(rx + eq.a * 0.50), mapY(zx + eq.a * eq.kappa * 0.15));
  ctx.stroke();

  // Live Sampled GPU Boris-Pusher PIC Particles projected into Poloidal (R, Z)
  if (particleSample && particleSample.length >= TOKAMAK_PARTICLE_STRIDE_FLOATS) {
    const n = Math.floor(particleSample.length / TOKAMAK_PARTICLE_STRIDE_FLOATS);
    for (let i = 0; i < n; i += 1) {
      const o = i * TOKAMAK_PARTICLE_STRIDE_FLOATS;
      const x = particleSample[o + 0];
      const Z = particleSample[o + 1];
      const z = particleSample[o + 2];
      const sp = particleSample[o + 7];
      const bounces = particleSample[o + 10];
      const hit = particleSample[o + 11];
      const R = Math.hypot(x, z);
      const px = mapX(R);
      const py = mapY(Z);
      if (px < 2 || px > w - 2 || py < 2 || py > h - 2) continue;
      if (hit > 0.5) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      } else if (sp >= 1.5) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(px - 1.8, py - 1.8, 3.6, 3.6);
      } else if (sp > 0.5) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      } else if (bounces >= 1.0) {
        ctx.fillStyle = light ? '#9333ea' : '#e879f9';
        ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
      } else {
        ctx.fillStyle = light ? 'rgba(18,94,138,0.68)' : 'rgba(86,216,255,0.72)';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    }
  }

  // Axis annotations
  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.font = '9.5px ui-monospace, monospace';
  ctx.fillText(`HFS`, pad + 2, 12);
  ctx.fillText(`LFS (R₀=${eq.R0.toFixed(1)}m)`, w - 92, 12);
  ctx.fillText(`X-Point W Divertor`, pad + 2, h - 4);
}

// ---- Live 2D Scope 2: Lawson Triple Product (n T tau_E vs T_i) Ignition Diagram ----

function drawLawsonScope(canvas, tel, historyPts) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const light = isPaperLightMode();

  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const padL = 32;
  const padR = 10;
  const padT = 14;
  const padB = 20;
  // log10(T_i [keV]) in [0 .. 2.1] (1 .. 125 keV), log10(n*T*tau [keV*s/m^3]) in [19 .. 23]
  const mapX = (tKev) => {
    const lx = Math.max(0, Math.min(2.1, Math.log10(Math.max(1.0, tKev))));
    return padL + (lx / 2.1) * (w - padL - padR);
  };
  const mapY = (triple) => {
    const ly = Math.max(19.0, Math.min(23.0, Math.log10(Math.max(1e19, triple))));
    return h - padB - ((ly - 19.0) / 4.0) * (h - padT - padB);
  };

  // Grid lines
  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  for (let exp = 19; exp <= 23; exp += 1) {
    const y = mapY(10 ** exp);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = light ? '#475569' : '#64748b';
    ctx.font = '8.5px ui-monospace, monospace';
    ctx.fillText(`1e${exp}`, 2, y + 3);
  }
  for (const tMark of [1, 10, 50, 100]) {
    const x = mapX(tMark);
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, h - padB);
    ctx.stroke();
    ctx.fillStyle = light ? '#475569' : '#64748b';
    ctx.fillText(`${tMark}keV`, x - 11, h - 5);
  }

  // Exact Bosch-Hale D-T Ignition (Q=inf) & Breakeven (Q=1) curves!
  // Ignition: n*T*tau = 12 * k_B * T^2 / (E_alpha * <sigma v>(T))
  const eAlphaJ = 3.518e6 * 1.602176634e-19;
  const eTotDTJ = 17.589e6 * 1.602176634e-19;
  const kevToJ = 1.602176634e-16;
  const drawCurve = (eDepJ, strokeCol, dash) => {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.5;
    ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    for (let k = 0; k <= 50; k += 1) {
      const T = Math.pow(10, 0.35 + (k / 50) * 1.72);
      const sv = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, T);
      if (sv <= 1e-30) continue;
      const reqTriple = (12.0 * (T * T) * kevToJ) / (eDepJ * sv);
      const x = mapX(T);
      const y = mapY(reqTriple);
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  };

  drawCurve(eAlphaJ, light ? '#b91c1c' : '#fb7185', []);         // D-T Ignition (Q = inf)
  drawCurve(eTotDTJ, light ? '#0369a1' : '#38bdf8', [4, 3]);     // D-T Breakeven (Q = 1)

  // Live operating history trail
  if (historyPts.length > 1) {
    ctx.strokeStyle = light ? 'rgba(18,128,72,0.55)' : 'rgba(86,240,184,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < historyPts.length; i += 1) {
      const x = mapX(historyPts[i][0]);
      const y = mapY(historyPts[i][1]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Live glowing operating point marker
  const ox = mapX(tel.coreTempKev);
  const oy = mapY(tel.lawsonTriple);
  ctx.fillStyle = tel.ignited ? '#facc15' : (tel.kinkUnstable ? '#f43f5e' : '#56f0b8');
  ctx.beginPath();
  ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = light ? '#0f172a' : '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = light ? '#b91c1c' : '#fda4af';
  ctx.font = '8.5px ui-monospace, monospace';
  ctx.fillText('Ignition', w - 48, padT + 10);
  ctx.fillStyle = light ? '#0369a1' : '#7dd3fc';
  ctx.fillText('Q=1', w - 30, padT + 22);
}

// ---- Main Interactive Workstation Boot ----

async function bootTokamakDemo() {
  const exoBridge = initUlgExoWebTuiBridge({
    labId: 'tokamak',
    title: 'ULG Tokamak Fusion Reactor (Grad-Shafranov + Boris PIC)'
  });

  const canvas = document.getElementById('tok-canvas');
  const poloidalCanvas = document.getElementById('scope-poloidal');
  const lawsonCanvas = document.getElementById('scope-lawson');
  const shellEl = document.getElementById('tok-shell');
  const errEl = document.getElementById('tok-error');

  const presetListEl = document.getElementById('tok-preset-list');
  const presetDescEl = document.getElementById('tok-preset-desc');
  const presetPillEl = document.getElementById('tok-preset-pill');

  const ctrlFuel = document.getElementById('ctrl-fuel');
  const ctrlB0 = document.getElementById('ctrl-b0');
  const ctrlIp = document.getElementById('ctrl-ip');
  const ctrlNe = document.getElementById('ctrl-ne');
  const ctrlPaux = document.getElementById('ctrl-paux');
  const ctrlCutaway = document.getElementById('ctrl-cutaway');
  const ctrlFieldLines = document.getElementById('ctrl-field-lines');
  const ctrlRespawn = document.getElementById('ctrl-respawn');

  const valB0 = document.getElementById('val-b0');
  const valIp = document.getElementById('val-ip');
  const valNe = document.getElementById('val-ne');
  const valPaux = document.getElementById('val-paux');
  const valCutaway = document.getElementById('val-cutaway');

  let device;
  try {
    const gpuCtx = await requestCompatibleWebGpuDevice({ label: 'ulg-tokamak-device' });
    device = gpuCtx.device;
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = `WebGPU unavailable: ${err?.message || err}`;
    }
    return;
  }

  // Register on canonical ULG SimulationModuleRegistry & ClosureRegistry
  const modRegistry = createSimulationModuleRegistry();
  registerTokamakFusionModule(modRegistry);
  const closureStore = new Map();
  let closureSeq = 0;
  const closureRegistry = new ClosureRegistry({
    artifactCache: {
      async put(artifact) {
        closureSeq += 1;
        const uri = `ulg-tokamak://closure/${artifact.closureId || 'item'}#${closureSeq}`;
        closureStore.set(uri, artifact);
        return uri;
      },
      async get(uri) { return closureStore.get(uri) ?? null; },
      async has(uri) { return closureStore.has(uri); }
    }
  });
  await registerTokamakFusionClosure(closureRegistry);

  const initial = parseUrlOverrides();
  let activePresetId = initial.presetId;
  let cutawayDeg = initial.cutawayDeg;
  let showFieldLines = true;
  let paused = false;
  let simElapsedS = 0;
  let frameCounter = 0;
  let lastFpsMs = performance.now();
  let fpsVal = 60;
  let disposed = false;
  let latestSample = new Float32Array(0);
  const lawsonTrail = [];

  let session = createTokamakFusionSessionWebGpu(device, {
    particleCount: 16384,
    ...initial
  });
  const renderer = createUlgTokamakRenderer(device, canvas, session.wallMaterials);

  const camera = {
    yaw: 0.78,
    pitch: 0.42,
    distance: Math.max(8.5, (initial.majorRadiusM + initial.minorRadiusM * 1.8) * 2.85),
    target: [0, -0.35, 0]
  };

  function fitCameraToPreset(p) {
    camera.yaw = 0.78;
    camera.pitch = 0.42;
    camera.distance = Math.max(8.5, (p.majorRadiusM + p.minorRadiusM * 1.8) * 2.85);
    camera.target = [0, -0.35, 0];
  }

  function syncUrlState() {
    try {
      const u = new URL(window.location.href);
      const st = session.getStateParams();
      u.searchParams.set('preset', activePresetId);
      u.searchParams.set('fuel', st.fuel);
      u.searchParams.set('B0', st.toroidalFieldB0T.toFixed(1));
      u.searchParams.set('Ip', st.plasmaCurrentMA.toFixed(1));
      u.searchParams.set('ne', st.electronDensity1e20.toFixed(2));
      u.searchParams.set('Paux', Math.round(st.auxHeatingMW).toString());
      u.searchParams.set('cutaway', Math.round(cutawayDeg).toString());
      window.history.replaceState(null, '', u.toString());
    } catch {}
  }

  function syncControlsFromSession() {
    const st = session.getStateParams();
    const p = PRESET_BY_ID.get(activePresetId) || TOKAMAK_PRESETS[0];
    if (ctrlFuel) ctrlFuel.value = st.fuel;
    if (ctrlB0) ctrlB0.value = String(st.toroidalFieldB0T);
    if (ctrlIp) ctrlIp.value = String(st.plasmaCurrentMA);
    if (ctrlNe) ctrlNe.value = String(st.electronDensity1e20);
    if (ctrlPaux) ctrlPaux.value = String(st.auxHeatingMW);
    if (ctrlCutaway) ctrlCutaway.value = String(Math.round(cutawayDeg));
    if (ctrlFieldLines) ctrlFieldLines.checked = showFieldLines;
    if (ctrlRespawn) ctrlRespawn.checked = st.allowRespawn;
    if (valB0) valB0.textContent = `${st.toroidalFieldB0T.toFixed(1)} T`;
    if (valIp) valIp.textContent = `${st.plasmaCurrentMA.toFixed(1)} MA`;
    if (valNe) valNe.textContent = `${st.electronDensity1e20.toFixed(2)}×10²⁰`;
    if (valPaux) valPaux.textContent = `${Math.round(st.auxHeatingMW)} MW`;
    if (valCutaway) valCutaway.textContent = `${Math.round(cutawayDeg)}°`;
    if (presetDescEl) presetDescEl.textContent = p.summary;
    if (presetPillEl) {
      presetPillEl.innerHTML = `${p.name} <span class="pill-tag">${p.tag}</span>`;
    }
    for (const btn of presetListEl?.querySelectorAll('.mode-btn') || []) {
      btn.classList.toggle('active', btn.dataset.preset === activePresetId);
    }
  }

  function rebuildSession(cfg) {
    try { session?.dispose(); } catch {}
    lawsonTrail.length = 0;
    latestSample = new Float32Array(0);
    session = createTokamakFusionSessionWebGpu(device, {
      particleCount: 16384,
      ...cfg
    });
    syncControlsFromSession();
    syncUrlState();
  }

  function applyPreset(presetId) {
    const p = PRESET_BY_ID.get(presetId) || TOKAMAK_PRESETS[0];
    activePresetId = p.id;
    cutawayDeg = p.cutawayDeg;
    fitCameraToPreset(p);
    rebuildSession(p);
  }

  // Render preset buttons
  if (presetListEl) {
    presetListEl.innerHTML = '';
    for (const p of TOKAMAK_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mode-btn';
      btn.dataset.preset = p.id;
      btn.innerHTML = `<span>${p.name}</span><small>${p.tag}</small>`;
      btn.addEventListener('click', () => applyPreset(p.id));
      presetListEl.appendChild(btn);
    }
  }

  function bindInput(el, handler) {
    if (!el) return;
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  }

  bindInput(ctrlFuel, () => {
    session.setRuntimeParams({ fuel: ctrlFuel.value });
    syncControlsFromSession();
    syncUrlState();
  });
  bindInput(ctrlB0, () => {
    session.setRuntimeParams({ toroidalFieldB0T: Number(ctrlB0.value) });
    syncControlsFromSession();
    syncUrlState();
  });
  bindInput(ctrlIp, () => {
    session.setRuntimeParams({ plasmaCurrentMA: Number(ctrlIp.value) });
    syncControlsFromSession();
    syncUrlState();
  });
  bindInput(ctrlNe, () => {
    session.setRuntimeParams({ electronDensity1e20: Number(ctrlNe.value) });
    syncControlsFromSession();
    syncUrlState();
  });
  bindInput(ctrlPaux, () => {
    session.setRuntimeParams({ auxHeatingMW: Number(ctrlPaux.value) });
    syncControlsFromSession();
    syncUrlState();
  });
  bindInput(ctrlCutaway, () => {
    cutawayDeg = Number(ctrlCutaway.value);
    syncControlsFromSession();
    syncUrlState();
  });
  bindInput(ctrlFieldLines, () => {
    showFieldLines = Boolean(ctrlFieldLines.checked);
  });
  bindInput(ctrlRespawn, () => {
    session.setRuntimeParams({ allowRespawn: Boolean(ctrlRespawn.checked) });
  });

  // Header & mobile drawer buttons
  const btnPause = document.getElementById('btn-pause');
  const btnStep = document.getElementById('btn-step');
  const btnReset = document.getElementById('btn-reset');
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

  btnPause?.addEventListener('click', () => {
    paused = !paused;
    btnPause.textContent = paused ? '▶ Play' : '⏸ Pause';
  });
  btnStep?.addEventListener('click', async () => {
    paused = true;
    if (btnPause) btnPause.textContent = '▶ Play';
    await session.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: true });
    latestSample = await session.readParticleSample(520);
    updateTelemetryUi(session.getTelemetry());
  });
  btnReset?.addEventListener('click', () => applyPreset(activePresetId));
  const copyShareUrl = () => {
    syncUrlState();
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
  };
  btnShare?.addEventListener('click', copyShareUrl);
  btnCopy?.addEventListener('click', copyShareUrl);
  btnResetCam?.addEventListener('click', () => fitCameraToPreset(PRESET_BY_ID.get(activePresetId) || TOKAMAK_PRESETS[0]));
  btnZoomIn?.addEventListener('click', () => { camera.distance = Math.max(3.5, camera.distance * 0.84); });
  btnZoomOut?.addEventListener('click', () => { camera.distance = Math.min(60, camera.distance * 1.18); });
  btnZoomReset?.addEventListener('click', () => fitCameraToPreset(PRESET_BY_ID.get(activePresetId) || TOKAMAK_PRESETS[0]));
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

  // Pointer Orbit + Two-Finger Pinch Zoom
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
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;
    if (pointers.size === 1) {
      camera.yaw -= dx * 0.0075;
      camera.pitch = Math.max(-1.25, Math.min(1.25, camera.pitch + dy * 0.0065));
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (prevPinchDist && dist > 10) {
        camera.distance = Math.max(3.5, Math.min(60, camera.distance * (prevPinchDist / dist)));
      }
      prevPinchDist = dist;
    }
  });
  const endPtr = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) prevPinchDist = null;
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = normalizeWheelDeltaY(e);
    camera.distance = Math.max(3.5, Math.min(60, camera.distance * Math.exp(dy * 0.0012)));
  }, { passive: false });

  // Resize observer
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(64, Math.round(rect.width * dpr));
    const h = Math.max(64, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Telemetry UI helper
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  function updateTelemetryUi(tel) {
    setText('hud-fps', String(Math.round(fpsVal)));
    setText('hud-pfus', `${tel.fusionPowerMW.toFixed(1)} MW`);
    setText('hud-q', tel.fusionGainQ.toFixed(2));
    setText('hud-ti', `${tel.coreTempKev.toFixed(1)} keV (${Math.round(tel.coreTempMK)} MK)`);

    const statusChip = document.getElementById('hud-mhd-chip');
    if (statusChip) {
      if (tel.B0 < 0.05) {
        statusChip.textContent = `UNCONFINED (B₀=0)`;
        statusChip.dataset.state = 'danger';
      } else if (tel.kinkUnstable || tel.greenwaldUnstable) {
        statusChip.textContent = `MHD DISRUPTION (q₉₅=${tel.q95.toFixed(2)})`;
        statusChip.dataset.state = 'danger';
      } else if (tel.ignited) {
        statusChip.textContent = `🔥 IGNITED BURN (Q=${tel.fusionGainQ.toFixed(1)})`;
        statusChip.dataset.state = 'ignited';
      } else {
        statusChip.textContent = `H-MODE STABLE (q₉₅=${tel.q95.toFixed(2)})`;
        statusChip.dataset.state = 'stable';
      }
    }

    setText('kv-rxn', tel.fuelReactionLabel);
    setText('kv-qval', `${tel.qValueMeV.toFixed(3)} MeV`);
    setText('kv-pfus', `${tel.fusionPowerMW.toFixed(1)} MW (α: ${tel.alphaPowerMW.toFixed(1)} MW)`);
    setText('kv-gain', `Q = ${tel.fusionGainQ.toFixed(2)}${tel.ignited ? ' (IGNITED)' : ''}`);
    setText('kv-lawson', `${(tel.lawsonTriple / 1e21).toFixed(2)}×10²¹ keV·s/m³`);
    setText('kv-taue', `${tel.tauES.toFixed(2)} s · β=${tel.betaPct.toFixed(2)}%`);
    setText('kv-q95', `${tel.q95.toFixed(2)} · n/n_G=${tel.greenwaldFraction.toFixed(2)}`);
    setText('kv-conf', `${(tel.confinementFrac * 100).toFixed(1)}% (Banana ${(tel.trappedBananaFrac * 100).toFixed(1)}%)`);
    setText('kv-div', `${Math.round(tel.divertorTempK)} K / ${Math.round(tel.divertorMeltTempK)} K (${tel.divertorHeatFluxMWm2.toFixed(1)} MW/m²)`);
    setText('kv-wimp', `${(tel.tungstenImpurityFrac * 1e4).toFixed(2)}×10⁻⁴ (Rad ${tel.tungstenRadLossMW.toFixed(1)} MW)`);
    setText('kv-tbr', tel.tritiumBreedingRatio > 0 ? `TBR = ${tel.tritiumBreedingRatio.toFixed(2)} (⁶Li Q=${tel.tritiumBreedingQMeV} MeV)` : 'N/A (Aneutronic)');
    setText('kv-wall', `${tel.neutronWallLoadMWm2.toFixed(2)} MW/m²`);

    lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
    if (lawsonTrail.length > 60) lawsonTrail.shift();
    drawPoloidalScope(poloidalCanvas, session.getEquilibrium(), tel, latestSample);
    drawLawsonScope(lawsonCanvas, tel, lawsonTrail);
  }

  syncControlsFromSession();
  updateTelemetryUi(session.getTelemetry());

  // Main WebGPU Frame Loop — strictly synchronous inside requestAnimationFrame so
  // the WebGPU swapchain texture is always written & presented inside the browser frame!
  let sampleInFlight = false;
  function tick() {
    if (disposed) return;
    resizeCanvas();
    frameCounter += 1;
    const now = performance.now();
    if (now - lastFpsMs >= 500) {
      fpsVal = (frameCounter * 1000) / (now - lastFpsMs);
      frameCounter = 0;
      lastFpsMs = now;
    }

    if (!paused) {
      simElapsedS += 0.016;
      const readTel = (frameCounter % 6) === 0;
      // Submit GPU Boris PIC compute synchronously, resolve optional readback async!
      const stepPromise = session.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.06, readTelemetry: readTel });
      if (readTel) {
        stepPromise.then((tel) => {
          if (!disposed) updateTelemetryUi(tel);
        }).catch(() => {});
      }
      if ((frameCounter % 12) === 0 && !sampleInFlight) {
        sampleInFlight = true;
        session.readParticleSample(520).then((s) => {
          if (!disposed) latestSample = s;
        }).catch(() => {}).finally(() => {
          sampleInFlight = false;
        });
      }
    }

    renderer.render({
      session,
      camera,
      cutawayDeg,
      showFieldLines,
      lightMode: isPaperLightMode(),
      timeS: simElapsedS
    });
    if (!disposed) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Automation / Vulkan verification API
  window.__ulgTokamakDemo = {
    getState: () => ({
      presetId: activePresetId,
      paused,
      cutawayDeg,
      showFieldLines,
      lightMode: isPaperLightMode(),
      telemetry: session.getTelemetry(),
      params: session.getStateParams(),
      camera: { ...camera }
    }),
    setPreset: (id) => { applyPreset(id); return session.getTelemetry(); },
    setParams: (patch) => {
      session.setRuntimeParams(patch);
      if (patch?.cutawayDeg !== undefined) cutawayDeg = Number(patch.cutawayDeg);
      if (patch?.showFieldLines !== undefined) showFieldLines = Boolean(patch.showFieldLines);
      syncControlsFromSession();
      syncUrlState();
      return session.getTelemetry();
    },
    stepOnce: async (n = 6) => {
      for (let i = 0; i < n; i += 1) {
        await session.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: true });
      }
      latestSample = await session.readParticleSample(520);
      const tel = session.getTelemetry();
      updateTelemetryUi(tel);
      renderer.render({ session, camera, cutawayDeg, showFieldLines, lightMode: isPaperLightMode(), timeS: simElapsedS });
      return tel;
    },
    capturePng: () => canvas.toDataURL('image/png'),
    dispose: () => {
      disposed = true;
      session.dispose();
      renderer.dispose();
      exoBridge?.dispose?.();
    }
  };
}

if (typeof document !== 'undefined') {
  bootTokamakDemo();
}

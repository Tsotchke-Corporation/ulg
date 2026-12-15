// ULG Universes Continuous 40-Order-of-Magnitude Controller (`src/demos/ulgUniversesDemo.js`).
//
// True continuous logarithmic scale zoom (`log10ViewSpanM` from +25.4 -> -14.8, 40.2 OOM)
// driven directly by mouse wheel, trackpad pinch, continuous scrubber slider, or smooth
// fly-to transitions — with simultaneous multi-scale 3D crossfading and true astronomical
// relative scales (`R_earth / R_sun = 0.00916`, `R_jup / R_sun = 0.1005`) on live WebGPU
// double-float symplectic N-body gravity.

import { initUlgExoWebTuiBridge } from './ulgExoWebTuiBridge.js';
const exoBridge = initUlgExoWebTuiBridge({ labId: 'universes', title: 'ULG Universes (40-OOM)' });
import { attachWebGpuUncapturedErrorTelemetry } from '../runtime/webgpuDeviceLimits.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';
import {
  buildStereoSbsEyePair,
  composeXrRigEyeTransform,
  createWebXrWebGpuBridge,
  extractAsymmetricFrustumFromXrProjection
} from '../runtime/shared/webxrWebGpuBridge.js';
import { createWebXrInteractionController } from '../runtime/shared/webxrInteractionController.js';
import {
  createSpatialUiPanelController,
  evaluateSpatialPanelPointAtUv
} from '../runtime/shared/webxrSpatialUiPanel.js';
import { createUniversesMultiplayerUi } from '../runtime/astrophysics/universesMultiplayerUi.js';
import { createDeployedWorkshopMachineRuntime } from '../runtime/astrophysics/deployedWorkshopMachineRuntime.js';
import { createUniversesSideWorkshopBridge } from '../runtime/unified/workshopAstrophysicsBridge.js';
import { derivePbrOpticsFromMaterialBundle } from '../runtime/material/materialPbrOpticsBridge.js';
import {
  appendIconicUfoGeometry,
  appendMissileGeometry,
  appendVonNeumannProbeGeometry,
  computeAntimatterMassRateKgS,
  computeBodyBindingEnergyJ,
  evaluateAntimatterAnnihilation,
  evaluateEmWavelengthInfo
} from '../runtime/astrophysics/ufoWeaponsAndPhysicsGpu.js';
import {
  buildUniverseShareUrl,
  createKardashevProgressionState,
  createUfoMultiplayerMesh,
  parseUniverseShareParams
} from '../runtime/astrophysics/ufoMultiplayerMesh.js';
import {
  GPU_PICK_LAYOUT,
  createGpuEntityPickerWebGpu
} from '../runtime/gpuMath/gpuEntityPickerWebGpu.js';
import {
  AU_METERS,
  G_AU_SOLAR_YR,
  REAL_SOLAR_SYSTEM_CATALOG
} from '../runtime/astrophysics/solarSystemNBodyGpu.js';
import {
  LOG10_SPAN_MAX,
  LOG10_SPAN_MIN,
  QUALITY_PRESETS,
  UNIVERSES_ELEMENT_CHOICES,
  UNIVERSES_SCALES,
  buildAboutScaleHtml,
  buildAboutUlgUniversesHtml,
  formatPhysicalSpan
} from './ulgUniversesDocs.js';
import {
  buildEmissionLinesForContext,
  createUlgUniversesPhysics
} from './ulgUniversesPhysics.js';
import { createUlgUniversesRenderer } from './ulgUniversesRenderer.js';
import {
  buildLiveSurfaceCelestialSky,
  buildOrbitalCfdStreamlines,
  computeOrbitalSeasonalState,
  sampleOrbitalBodySurfaceAtNormal
} from '../runtime/astrophysics/surfaceCelestialSkyAndSeasons.js';
import {
  appendStarVisuals,
  computeHostStarIllumination
} from '../runtime/astrophysics/starlightAndExoticOptics.js';
import { analyzeOrbitalBodySpectroscopy } from '../runtime/astrophysics/orbitalRemoteSensing.js';
import {
  resolvePeerComputeSimulationProfile
} from '../runtime/astrophysics/peercomputeSimulationScaler.js';
import { createUfoFlightController } from './ufoFlightController.js';
import { buildLifeLabXenobiologyUrl } from '../runtime/biology/xenobiologySynthesizer.js';
import { symbolForZ } from '../runtime/electronicStructure/periodicTable.js';
import { resolvePeerIceConfigFromSearch } from '../services/peerIceConfig.js';

const FORMULA_SUBSCRIPTS = Object.freeze({
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
});

export function normalizeFormulaForUrl(raw) {
  const s = String(raw || '')
    .replace(/[₀-₉]/g, (ch) => FORMULA_SUBSCRIPTS[ch] || ch)
    .replace(/\s+/g, '')
    .trim();
  if (!s || s.length > 48 || !/^[A-Za-z0-9()[\]+-]+$/.test(s)) return '';
  return s;
}

/**
 * Build a direct URL into ULG Material Physics Lab (`elements-lab.html`) that loads
 * a discovered molecule via `?formula=...` and automatically runs the full 6-tab
 * Recursive Compound Backfeed (or loads a single element/isotope when atomic).
 */
export function buildMaterialPhysicsLabUrl({
  formula = null,
  Z = null,
  A = null,
  tab = null,
  view = null,
  tempK = null
} = {}) {
  const sp = new URLSearchParams();
  const cleanFormula = normalizeFormulaForUrl(formula);
  const hasStoichDigits = /\d/.test(cleanFormula);
  const zNum = Math.trunc(Number(Z));
  if (cleanFormula && hasStoichDigits) {
    sp.set('formula', cleanFormula);
    sp.set('tab', tab || 'compound');
  } else if (cleanFormula && /^[A-Z][a-z]?$/.test(cleanFormula)) {
    sp.set('el', cleanFormula);
    if (tab) sp.set('tab', tab);
  } else if (Number.isFinite(zNum) && zNum >= 1 && zNum <= 118) {
    sp.set('z', String(zNum));
    if (Number.isFinite(Number(A)) && Number(A) >= zNum) sp.set('a', String(Math.trunc(Number(A))));
    if (tab) sp.set('tab', tab);
  } else if (cleanFormula) {
    sp.set('formula', cleanFormula);
    sp.set('tab', tab || 'compound');
  } else {
    sp.set('z', '26');
  }
  if (view) sp.set('view', String(view));
  if (Number.isFinite(Number(tempK)) && Number(tempK) > 0) {
    sp.set('T', String(Math.max(1, Math.min(12000, Math.round(Number(tempK))))));
  }
  return `./elements-lab.html?${sp.toString()}`;
}

/**
 * Build a direct URL into ULG Material Dynamics (`dynamics.html`) pre-loaded with
 * the discovered planetary molecule mixture, surface temperature, and local gravity.
 */
export function buildMaterialDynamicsUrl({
  formulas = [],
  primaryFormula = null,
  Z = null,
  tempK = null,
  gravityMS2 = null,
  hasWaterOcean = false,
  worldName = null,
  locationTag = null
} = {}) {
  const sp = new URLSearchParams();
  const uniq = [];
  const pushTok = (raw) => {
    const clean = normalizeFormulaForUrl(raw);
    if (clean && !uniq.includes(clean)) uniq.push(clean);
  };
  if (primaryFormula) pushTok(primaryFormula);
  if (Array.isArray(formulas)) {
    for (const f of formulas) pushTok(typeof f === 'string' ? f : f?.formula);
  }
  const zNum = Math.trunc(Number(Z));
  if (uniq.length === 0 && Number.isFinite(zNum) && zNum >= 1 && zNum <= 118) {
    pushTok(symbolForZ(zNum));
  }
  if (uniq.length === 0) pushTok('SiO2');
  const mats = uniq.slice(0, 6);
  sp.set('preset', 'toychest-mix');
  sp.set('mats', mats.join(','));
  sp.set('mat', mats[0]);
  sp.set('matMode', mats.length === 1 ? 'selected-only' : 'preset-mix');
  sp.set('count', '256');
  const tClamped = Number.isFinite(Number(tempK))
    ? Math.max(100, Math.min(2200, Math.round(Number(tempK))))
    : 295;
  sp.set('floorT', String(tClamped));
  const gMag = Number.isFinite(Number(gravityMS2))
    ? Math.max(0.4, Math.min(24.0, Math.abs(Number(gravityMS2))))
    : 9.81;
  sp.set('grav', (-gMag).toFixed(2));
  const includeWaterBath = Boolean(hasWaterOcean || (mats.includes('H2O') && tClamped >= 230 && tClamped <= 430));
  sp.set('bath', includeWaterBath ? '1' : '0');
  if (includeWaterBath) {
    sp.set('bathThermo', '1');
    sp.set('bathChem', '1');
  }
  sp.set('rxn', '1');
  const srcParts = [worldName, locationTag].filter((x) => typeof x === 'string' && x.trim().length > 0);
  if (srcParts.length > 0) {
    sp.set('source', srcParts.join(' · ').slice(0, 64));
  }
  return `./dynamics.html?${sp.toString()}`;
}

// ---- Pure Linear Algebra for Column-Major WebGPU [0, 1] Perspective Camera ----
function vec3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vec3Cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function vec3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vec3Norm(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

// Reversed-Z Infinite Far Plane Column-Major WebGPU [0, 1] Perspective Projection!
// Maps z = -near -> ndcZ = 1.0, z = -infinity -> ndcZ = 0.0 (eliminates depth z-fighting from 0.2 m -> 10^12 m!).
function mat4PerspectiveWebGpu(fovYRad, aspect, near, _far = Infinity) {
  const f = 1.0 / Math.tan(fovYRad * 0.5);
  const m = new Float32Array(16);
  m[0] = f / Math.max(0.25, aspect);
  m[5] = f;
  m[10] = 0.0;
  m[11] = -1.0;
  m[14] = near;
  return m;
}

function mat4LookAt(eye, target, upHint) {
  const fwd = vec3Norm(vec3Sub(target, eye));
  const right = vec3Norm(vec3Cross(fwd, upHint));
  const up = vec3Cross(right, fwd);
  const m = new Float32Array(16);
  m[0] = right[0]; m[4] = right[1]; m[8] = right[2]; m[12] = -vec3Dot(right, eye);
  m[1] = up[0];    m[5] = up[1];    m[9] = up[2];    m[13] = -vec3Dot(up, eye);
  m[2] = -fwd[0];  m[6] = -fwd[1];  m[10] = -fwd[2]; m[14] = vec3Dot(fwd, eye);
  m[3] = 0;        m[7] = 0;        m[11] = 0;       m[15] = 1;
  return { mat: m, right, up, fwd };
}

function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0]
        + a[1 * 4 + r] * b[c * 4 + 1]
        + a[2 * 4 + r] * b[c * 4 + 2]
        + a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function projectWorldToScreen(worldPos, viewProj, cssW, cssH) {
  const x = worldPos[0]; const y = worldPos[1]; const z = worldPos[2];
  const cx = viewProj[0] * x + viewProj[4] * y + viewProj[8] * z + viewProj[12];
  const cy = viewProj[1] * x + viewProj[5] * y + viewProj[9] * z + viewProj[13];
  const cz = viewProj[2] * x + viewProj[6] * y + viewProj[10] * z + viewProj[14];
  const cw = viewProj[3] * x + viewProj[7] * y + viewProj[11] * z + viewProj[15];
  if (cw <= 0.02) return { visible: false, sx: -999, sy: -999, uvX: 0.5, uvY: 0.5, depth: 1 };
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const ndcZ = cz / cw;
  const uvX = ndcX * 0.5 + 0.5;
  const uvY = 0.5 - ndcY * 0.5;
  return {
    visible: ndcZ >= 0 && ndcZ <= 1 && uvX >= -0.15 && uvX <= 1.15 && uvY >= -0.15 && uvY <= 1.15,
    sx: uvX * cssW,
    sy: uvY * cssH,
    uvX,
    uvY,
    depth: ndcZ,
    w: cw
  };
}

function wavelengthNmToRgb(nm) {
  let r = 0; let g = 0; let b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm <= 740) { r = 1; }
  const edge = nm < 420 ? 0.3 + 0.7 * ((nm - 380) / 40) : (nm > 680 ? 0.3 + 0.7 * ((740 - nm) / 60) : 1);
  return [
    Math.round(Math.max(0, Math.min(1, r * edge)) * 255),
    Math.round(Math.max(0, Math.min(1, g * edge)) * 255),
    Math.round(Math.max(0, Math.min(1, b * edge)) * 255)
  ];
}

function clamp01(x) { return Math.max(0, Math.min(1, x)); }
function smoothstep(e0, e1, x) {
  if (e0 > e1) return 1 - smoothstep(e1, e0, x);
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
}

// Smooth bell weight across [loFadeOut .. loFull .. hiFull .. hiFadeOut]
function bandWeight(x, loOut, loIn, hiIn, hiOut) {
  if (x <= loOut || x >= hiOut) return 0;
  if (x < loIn) return smoothstep(loOut, loIn, x);
  if (x > hiIn) return 1 - smoothstep(hiIn, hiOut, x);
  return 1;
}

function buildBoxWireframeLines(halfBox, color = [0.28, 0.72, 0.96, 0.32]) {
  const [hx, hy, hz] = halfBox;
  const c = [
    [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
    [-hx, -hy, hz],  [hx, -hy, hz],  [hx, hy, hz],  [-hx, hy, hz]
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  const out = new Float32Array(edges.length * 2 * 7);
  let k = 0;
  for (const [a, b] of edges) {
    out.set([...c[a], ...color], k); k += 7;
    out.set([...c[b], ...color], k); k += 7;
  }
  return out;
}

/**
 * Compute live osculating Keplerian ellipses directly from instantaneous GPU N-body
 * double-precision `(r_rel, v_rel)` around each body's gravitational parent (Sun for planets,
 * host planet for moons!) — zero hardcoded circles, purely instantaneous orbital visualization!
 */
function buildSolarOsculatingOrbitLines(solarEngine, focusPosAu, scaleAuToWorld, log10SpanM, alphaMul = 1.0) {
  if (!solarEngine || alphaMul < 0.02) return [];
  const out = [];
  const segs = 72;
  const cat = solarEngine.catalog || REAL_SOLAR_SYSTEM_CATALOG;
  const mCount = Math.min(solarEngine.massiveCount, cat.length);
  const states = Array.from({ length: mCount }, (_, i) => solarEngine.getMassiveBodyState64(i));

  // Inner binary barycenter helper for circumbinary (`parent === -2`) planets & hierarchical trinary outer star!
  let binComPos = states[0]?.posAu || [0, 0, 0];
  let binComVel = states[0]?.velAuPerYr || [0, 0, 0];
  let binMass = states[0]?.massSolar || 1.0;
  if (mCount >= 2 && (cat[1]?.isStar || cat[1]?.orbitRole === 'binary-companion')) {
    const m0 = states[0].massSolar;
    const m1 = states[1].massSolar;
    binMass = Math.max(1e-12, m0 + m1);
    binComPos = [
      (m0 * states[0].posAu[0] + m1 * states[1].posAu[0]) / binMass,
      (m0 * states[0].posAu[1] + m1 * states[1].posAu[1]) / binMass,
      (m0 * states[0].posAu[2] + m1 * states[1].posAu[2]) / binMass
    ];
    binComVel = [
      (m0 * states[0].velAuPerYr[0] + m1 * states[1].velAuPerYr[0]) / binMass,
      (m0 * states[0].velAuPerYr[1] + m1 * states[1].velAuPerYr[1]) / binMass,
      (m0 * states[0].velAuPerYr[2] + m1 * states[1].velAuPerYr[2]) / binMass
    ];
  }

  for (let i = 1; i < mCount; i += 1) {
    const spec = cat[i];
    const isCircumbinary = spec.parent === -2;
    const pIdx = isCircumbinary ? -2 : (spec.parent >= 0 ? spec.parent : 0);
    const isStarBody = Boolean(spec.isStar);
    const isMoon = !isStarBody && pIdx >= 0 && !cat[pIdx]?.isStar && pIdx > 0;
    // Show moon orbits when zoomed inside ~10^10.6 m; show planet/star orbits across system scale
    if (isMoon && log10SpanM > 10.6) continue;
    if (!isMoon && log10SpanM < 8.4) continue;

    const pPos = isCircumbinary ? binComPos : states[pIdx].posAu;
    const pVel = isCircumbinary ? binComVel : states[pIdx].velAuPerYr;
    const pMass = isCircumbinary ? binMass : states[pIdx].massSolar;
    const bSt = states[i];
    const rx = bSt.posAu[0] - pPos[0];
    const ry = bSt.posAu[1] - pPos[1];
    const rz = bSt.posAu[2] - pPos[2];
    const vx = bSt.velAuPerYr[0] - pVel[0];
    const vy = bSt.velAuPerYr[1] - pVel[1];
    const vz = bSt.velAuPerYr[2] - pVel[2];
    const r = Math.hypot(rx, ry, rz);
    const v2 = vx * vx + vy * vy + vz * vz;
    const mu = G_AU_SOLAR_YR * (pMass + bSt.massSolar);
    if (!(r > 1e-8 && mu > 1e-12)) continue;
    const energy = 0.5 * v2 - mu / r;
    if (energy >= -1e-6) continue;
    const a = -mu / (2 * energy);
    const h = vec3Cross([rx, ry, rz], [vx, vy, vz]);
    const hMag = Math.hypot(h[0], h[1], h[2]);
    if (!(hMag > 1e-10)) continue;
    const hHat = [h[0] / hMag, h[1] / hMag, h[2] / hMag];
    const vxh = vec3Cross([vx, vy, vz], h);
    const eVec = [vxh[0] / mu - rx / r, vxh[1] / mu - ry / r, vxh[2] / mu - rz / r];
    const ecc = Math.min(0.985, Math.hypot(eVec[0], eVec[1], eVec[2]));
    const pHat = ecc > 1e-5 ? [eVec[0] / ecc, eVec[1] / ecc, eVec[2] / ecc] : vec3Norm([rx, ry, rz]);
    const qHat = vec3Cross(hHat, pHat);
    const bSemi = a * Math.sqrt(Math.max(0.01, 1 - ecc * ecc));

    const ox = pPos[0] - focusPosAu[0];
    const oy = pPos[1] - focusPosAu[1];
    const oz = pPos[2] - focusPosAu[2];
    const col = spec.color0 || [0.38, 0.72, 1.0];
    const aLine = (isStarBody ? 0.52 : (isMoon ? 0.34 : (spec.id === 'halley' ? 0.16 : 0.28))) * alphaMul;
    let prev = null;
    for (let s = 0; s <= segs; s += 1) {
      const E = (s / segs) * Math.PI * 2;
      const ca = a * (Math.cos(E) - ecc);
      const sb = bSemi * Math.sin(E);
      const pt = [
        (ox + ca * pHat[0] + sb * qHat[0]) * scaleAuToWorld,
        (oy + ca * pHat[1] + sb * qHat[1]) * scaleAuToWorld,
        (oz + ca * pHat[2] + sb * qHat[2]) * scaleAuToWorld
      ];
      if (prev) {
        out.push(...prev, col[0], col[1], col[2], aLine);
        out.push(...pt, col[0], col[1], col[2], aLine);
      }
      prev = pt;
    }
  }
  return out;
}

/**
 * Determine the primary active scale level (0..7) from the continuous `log10ViewSpanM`
 * and current focus target (`focusedSolarBodyIndex` = 0 -> Sun => L3; planet => L4!).
 */
export function resolvePrimaryLevelFromSpan(log10SpanM, {
  focusedSolarBodyIndex = 3,
  focusedBodyIsStar = null,
  focusedBodyRadiusKm = null,
  galaxyBranch = 'solar-system'
} = {}) {
  const isStar = focusedBodyIsStar != null ? Boolean(focusedBodyIsStar) : focusedSolarBodyIndex === 0;
  if (log10SpanM >= 22.3) return 0; // Cosmic Web
  if (log10SpanM >= 16.2) return 1; // Spiral Galaxy
  const rM = Number.isFinite(Number(focusedBodyRadiusKm)) && Number(focusedBodyRadiusKm) > 0
    ? Number(focusedBodyRadiusKm) * 1000
    : (isStar ? 6.9634e8 : 6.371e6);
  const starMaxSpan = Math.max(9.95, Math.min(11.8, Math.log10(rM * 12.0)));
  const starMinSpan = Math.max(5.5, Math.min(7.2, Math.log10(rM * 0.08)));
  if (galaxyBranch !== 'smbh-core' && isStar && log10SpanM <= starMaxSpan && log10SpanM >= starMinSpan) {
    return 3; // Stellar Core!
  }
  if (log10SpanM >= 8.75) {
    return 2; // Real-Scale Solar System (or SMBH Core)
  }
  if (log10SpanM >= -5.6) {
    if (isStar && log10SpanM >= starMinSpan) return 3;
    return 4; // Planetary World & Interior
  }
  if (log10SpanM >= -9.1) return 5; // Crystal/Fluid MD
  if (log10SpanM >= -12.8) return 6; // Relativistic Dirac-KS Atom
  return 7; // Atomic Nucleus
}

/**
 * Scale-invariant comfortable whole-body approach framing across 0.25 km asteroids -> 100 R_sun giants.
 * Camera stands at dist=18, fovY=48 deg (visible height ≈ 16.0 world units = WORLD_VIEW_SPAN):
 *   diameterScreenFrac ≈ 2 * rMeters / spanMeters.
 */
export function idealBodyFramingLog10Span(bodySpec) {
  const isStar = Boolean(bodySpec?.isStar);
  const rKm = Math.max(0.05, Number(bodySpec?.radiusKm) || (isStar ? 696340 : 6371));
  const rMeters = rKm * 1000;
  if (isStar) {
    // Frame entire star comfortably (~29% photosphere height, ~46% with corona & magnetic dynamo loops)
    return Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, Math.log10(rMeters * 6.8)));
  }
  if (bodySpec?.ringed) {
    // Frame the full planetary ring system cleanly (~64% viewport span, globe ~26%) without clipping
    const outerKm = Math.max(rKm * 2.2, Number(bodySpec?.ringOuterKm) || (rKm * 2.45));
    return Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, Math.log10(outerKm * 1000 * 3.1)));
  }
  // Bare worlds, moons, dwarfs, comets & asteroids: comfortable ~37% viewport height at EVERY radius!
  return Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, Math.log10(rMeters * 5.4)));
}

export function idealPlanetaryFramingLog10Span(bodySpec) {
  return idealBodyFramingLog10Span(bodySpec);
}

/**
 * Physical radius-relative auto-landing threshold when wheel/pinch zooming inward on an L4 body.
 * Triggers ONLY when camera actually skims the body's surface/atmosphere horizon (rWorld ≈ 18.8 vs dist=18),
 * giving ~6.35x smooth close-up inspection headroom for EVERY body from 250 m asteroids to gas giants!
 */
export function autoLandLog10SpanForBody(bodySpec) {
  if (bodySpec?.isStar) return -Infinity;
  const rKm = Math.max(0.05, Number(bodySpec?.radiusKm) || 6371);
  const rMeters = rKm * 1000;
  return Math.max(1.8, Math.min(8.2, Math.log10(rMeters * 0.85)));
}

function mapLog10ScaleToInitialSpan(log10Val) {
  return Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, Number(log10Val)));
}

export async function mountUlgUniversesDemo() {
  const { device } = await requestCompatibleWebGpuDevice({ label: 'ulg-universes-demo', xrCompatible: true });
  const gpuErrorBucket = [];
  device.addEventListener('uncapturederror', (e) => {
    gpuErrorBucket.push(String(e?.error?.message ?? e));
  });
  attachWebGpuUncapturedErrorTelemetry(device, 'ulg-universes-demo');

  // Parse seedable Universe Share-Link & URL params!
  const urlParams = new URLSearchParams(window.location.search);
  const shareParams = parseUniverseShareParams(window.location.search);
  const initialZ = Math.max(1, Math.min(118, Number.parseInt(urlParams.get('Z') || urlParams.get('z') || '26', 10) || 26));
  const initialSeed = shareParams.seed != null ? Math.trunc(shareParams.seed) : (Number.parseInt(urlParams.get('seed') || '20261125', 10) || 20261125);
  const urlQualityParam = urlParams.get('quality');
  const initialQuality = (urlQualityParam === 'auto' || QUALITY_PRESETS[urlQualityParam]) ? urlQualityParam : 'auto';
  const initialCapabilityProfile = await resolvePeerComputeSimulationProfile({
    device,
    qualityMode: initialQuality,
    search: window.location.search
  });

  let log10ViewSpanM = UNIVERSES_SCALES[0].log10SpanM;
  if (shareParams.log10SpanM != null) {
    log10ViewSpanM = mapLog10ScaleToInitialSpan(shareParams.log10SpanM);
  } else if (urlParams.has('scale')) {
    log10ViewSpanM = mapLog10ScaleToInitialSpan(Number.parseFloat(urlParams.get('scale')) || 24.8);
  } else if (urlParams.has('level')) {
    const reqLvl = Math.max(0, Math.min(7, Number.parseInt(urlParams.get('level'), 10) || 0));
    log10ViewSpanM = UNIVERSES_SCALES[reqLvl].log10SpanM;
  }

  const requestedUrlLevel = urlParams.has('level')
    ? Math.max(0, Math.min(7, Number.parseInt(urlParams.get('level'), 10) || 0))
    : null;
  const requestedStarSpanWithoutBody = !shareParams.bodyId && (
    requestedUrlLevel === 3
    || ((shareParams.log10SpanM != null || urlParams.has('scale')) && log10ViewSpanM <= 9.95 && log10ViewSpanM >= 8.75)
  );

  // DOM References
  const canvas = document.getElementById('uv-canvas');
  const reticleCanvas = document.getElementById('uv-reticle-canvas');
  const reticleCtx = reticleCanvas?.getContext('2d');
  const scaleRail = document.getElementById('uv-scale-rail');
  const epochRail = document.getElementById('uv-epoch-rail');
  const zoomSlider = document.getElementById('uv-zoom-slider');
  const zoomReadout = document.getElementById('uv-zoom-readout');
  const statusDot = document.getElementById('uv-status-dot');
  const scaleBadge = document.getElementById('uv-scale-badge');
  const clockBadge = document.getElementById('uv-clock-badge');
  const fpsBadge = document.getElementById('uv-fps-badge');
  const cockpitTopBtn = document.getElementById('uv-cockpit-btn');
  const xrTopBtn = document.getElementById('uv-xr-btn');
  const workshopTopBtn = document.getElementById('uv-workshop-btn');
  const shareTopBtn = document.getElementById('uv-share-btn');
  const roomTopBtn = document.getElementById('uv-room-btn');
  const autopilotBtn = document.getElementById('uv-autopilot-btn');
  const simBtn = document.getElementById('uv-sim-btn');
  const configBtn = document.getElementById('uv-config-btn');
  const helpBtn = document.getElementById('uv-help-btn');
  const simDrawer = document.getElementById('uv-sim-drawer');
  const configDrawer = document.getElementById('uv-config-drawer');
  const cargoBtn = document.getElementById('uv-cargo-btn');
  const cargoDrawer = document.getElementById('uv-cargo-drawer');
  const cargoSpecimensEl = document.getElementById('uv-cargo-specimens');
  const cargoSamplesEl = document.getElementById('uv-cargo-samples');
  const cargoResourcesEl = document.getElementById('uv-cargo-resources');
  const cargoProbeBtn = document.getElementById('uv-cargo-probe-btn');
  const cargoDysonBtn = document.getElementById('uv-cargo-dyson-btn');
  const helpDrawer = document.getElementById('uv-help-drawer');
  const pauseBtn = document.getElementById('uv-pause-btn');
  const orbitUpBtn = document.getElementById('uv-orbit-up-btn');
  const timeScaleSlider = document.getElementById('uv-timescale-slider');
  const timeScaleVal = document.getElementById('uv-timescale-val');
  const bigBangBtn = document.getElementById('uv-bigbang-btn');
  const reseedBtn = document.getElementById('uv-reseed-btn');
  const scaleControlsEl = document.getElementById('uv-scale-controls');
  const qualityGroup = document.getElementById('uv-quality-group');
  const peercomputeCapBadgeEl = document.getElementById('uv-peercompute-cap-badge');
  const lensingToggle = document.getElementById('uv-lensing-toggle');
  const orbitsToggle = document.getElementById('uv-orbits-toggle');
  const travelToggle = document.getElementById('uv-travel-toggle');
  const autoSpinToggle = document.getElementById('uv-autospin-toggle');
  const crtToggle = document.getElementById('uv-crt-toggle');
  const pixelSlider = document.getElementById('uv-pixel-slider');
  const pixelVal = document.getElementById('uv-pixel-val');
  const peerUrlInput = document.getElementById('uv-peer-url');
  const peerRoleSelect = document.getElementById('uv-peer-role');
  const peerConnectBtn = document.getElementById('uv-peer-connect-btn');
  const peerStatusEl = document.getElementById('uv-peer-status');

  const inspectorEl = document.getElementById('uv-inspector');
  const commandDeckEl = document.getElementById('uv-command-deck');
  const deckCollapseBtn = document.getElementById('uv-deck-collapse-btn');
  const scanTabBtn = document.getElementById('uv-scan-btn');
  const flightTabBtn = document.getElementById('uv-flight-btn');
  const flightPaneEl = document.getElementById('uv-flight-pane');
  const modeOrbitBtn = document.getElementById('uv-mode-orbit-btn');
  const modeUfoBtn = document.getElementById('uv-mode-ufo-btn');
  const flightOrbitBtn = document.getElementById('uv-flight-orbit-btn');
  const flightUfoBtn = document.getElementById('uv-flight-ufo-btn');
  const gamepadBadgeEl = document.getElementById('uv-gamepad-badge');
  const flightRegimeEl = document.getElementById('uv-flight-regime-lbl');
  const flightSpeedEl = document.getElementById('uv-flight-speed-lbl');
  const flightAttitudeEl = document.getElementById('uv-flight-attitude-lbl');
  const flightLevelBtn = document.getElementById('uv-flight-level-btn');
  const flightResetBtn = document.getElementById('uv-flight-reset-btn');
  const flightCockpitBtn = document.getElementById('uv-flight-cockpit-btn');
  const flightChaseSlider = document.getElementById('uv-flight-chase-slider');
  const flightChaseVal = document.getElementById('uv-flight-chase-val');
  const chasePresetsEl = document.getElementById('uv-chase-presets');
  const flightFireBtn = document.getElementById('uv-flight-fire-btn');
  const flightMissileBtn = document.getElementById('uv-flight-missile-btn');
  const flightTractorBtn = document.getElementById('uv-flight-tractor-btn');
  const flightGamepadStatusEl = document.getElementById('uv-flight-gamepad-status');
  const remoteSensingBox = document.getElementById('uv-remote-sensing-box');
  const contextSpotlightEl = document.getElementById('uv-context-spotlight');
  const topbarEl = document.getElementById('uv-topbar');
  const mobileToolsBtn = document.getElementById('uv-mobile-tools-btn');
  const deckPeekBar = document.getElementById('uv-deck-peek-bar');
  const peekTitleEl = document.getElementById('uv-peek-title');
  const peekActionBtn = document.getElementById('uv-peek-action-btn');
  const peekToggleBtn = document.getElementById('uv-peek-toggle-btn');
  const collapseBtn = document.getElementById('uv-collapse-btn');
  const infoQuickBtn = document.getElementById('uv-info-quick-btn');
  const targetKicker = document.getElementById('uv-target-kicker');
  const targetName = document.getElementById('uv-target-name');
  const targetSub = document.getElementById('uv-target-sub');
  const specTitle = document.getElementById('uv-spec-title');
  const compText = document.getElementById('uv-comp-text');
  const specCanvas = document.getElementById('uv-spectrograph-canvas');
  const statsGrid = document.getElementById('uv-stats-grid');
  const sampleStripEl = document.getElementById('uv-sample-strip');
  const plotTitle = document.getElementById('uv-plot-title');
  const plotMeta = document.getElementById('uv-plot-meta');
  const plotCanvas = document.getElementById('uv-plot-canvas');
  const diveBtn = document.getElementById('uv-dive-btn');
  const focusMoteBtn = document.getElementById('uv-focus-mote-btn');
  const surfaceQuickBtn = document.getElementById('uv-surface-quick-btn');
  const returnBtn = document.getElementById('uv-return-btn');
  const engineTag = document.getElementById('uv-engine-tag');
  const breadcrumbEl = document.getElementById('uv-breadcrumb');
  const hintPillEl = document.getElementById('uv-hint-pill');
  const genesisHudEl = document.getElementById('uv-genesis-hud');
  const genesisTitleEl = document.getElementById('uv-genesis-title');
  const genesisDetailEl = document.getElementById('uv-genesis-detail');
  const genesisBarFillEl = document.getElementById('uv-genesis-bar-fill');
  const genesisSkipBtn = document.getElementById('uv-genesis-skip-btn');
  const tourHudEl = document.getElementById('uv-tour-hud');
  const tourBadgeEl = document.getElementById('uv-tour-badge');
  const tourTitleEl = document.getElementById('uv-tour-title');
  const tourCaptionEl = document.getElementById('uv-tour-caption');
  const tourBarFillEl = document.getElementById('uv-tour-bar-fill');
  const tourPrevBtn = document.getElementById('uv-tour-prev-btn');
  const tourPauseBtn = document.getElementById('uv-tour-pause-btn');
  const tourNextBtn = document.getElementById('uv-tour-next-btn');
  const tourStopBtn = document.getElementById('uv-tour-stop-btn');
  const surfaceHudEl = document.getElementById('uv-surface-hud');
  const surfaceTelemetryEl = document.getElementById('uv-surf-telemetry');
  const surfaceChemBarEl = document.getElementById('uv-surf-chem-bar');
  const surfaceReactionBarEl = document.getElementById('uv-surf-reaction-bar');
  const surfaceWeaponBarEl = document.getElementById('uv-surf-weapon-bar');
  const weaponFireBtn = document.getElementById('uv-weapon-fire-btn');
  const tractorBtn = document.getElementById('uv-tractor-btn');
  const lambdaSlider = document.getElementById('uv-lambda-slider');
  const lambdaReadout = document.getElementById('uv-lambda-readout');
  const powerSlider = document.getElementById('uv-power-slider');
  const powerReadout = document.getElementById('uv-power-readout');
  const probeBtn = document.getElementById('uv-probe-btn');
  const kardashevBadge = document.getElementById('uv-kardashev-badge');
  const surfaceSampleBtn = document.getElementById('uv-surf-sample-btn');
  const surfaceTimewarpBtn = document.getElementById('uv-surf-timewarp-btn');
  const surfaceMatLabBtn = document.getElementById('uv-surf-matlab-btn');
  const surfaceDynamicsBtn = document.getElementById('uv-surf-dynamics-btn');
  const surfaceXenoBtn = document.getElementById('uv-surf-xeno-btn');
  const surfaceJumpBtn = document.getElementById('uv-surf-jump-btn');
  const surfaceDescendBtn = document.getElementById('uv-surf-descend-btn');
  const surfaceVehicleBtn = document.getElementById('uv-surf-vehicle-btn');
  const surfaceCamBtn = document.getElementById('uv-surf-cam-btn');
  const surfaceOrbitBtn = document.getElementById('uv-surf-orbit-btn');
  const emSensorBtn = document.getElementById('uv-em-sensor-btn');
  const emSensorBar = document.getElementById('uv-em-sensor-bar');
  const emReadoutEl = document.getElementById('uv-em-readout');
  const emCloseBtn = document.getElementById('uv-em-close-btn');
  const emTrackEl = document.getElementById('uv-em-track');
  const emWindowEl = document.getElementById('uv-em-window');
  const emCaretMinEl = document.getElementById('uv-em-caret-min');
  const emCaretMaxEl = document.getElementById('uv-em-caret-max');
  const emPresetsEl = document.getElementById('uv-em-presets');
  const touchPadsEl = document.getElementById('uv-touch-pads');
  const joyMoveEl = document.getElementById('uv-joy-move');
  const joyMoveKnob = document.getElementById('uv-joy-move-knob');
  const joyLookEl = document.getElementById('uv-joy-look');
  const joyLookKnob = document.getElementById('uv-joy-look-knob');
  const warpOverlay = document.getElementById('uv-warp-overlay');
  const helpScaleTag = document.getElementById('uv-help-scale-tag');
  const aboutScaleBtn = document.getElementById('uv-about-scale-btn');
  const aboutUlgBtn = document.getElementById('uv-about-ulg-btn');
  const modalBackdrop = document.getElementById('uv-modal-backdrop');
  const modalTitle = document.getElementById('uv-modal-title');
  const modalSub = document.getElementById('uv-modal-sub');
  const modalContent = document.getElementById('uv-modal-content');
  const modalClose = document.getElementById('uv-modal-close');

  const renderer = createUlgUniversesRenderer(device, canvas);
  const entityPicker = createGpuEntityPickerWebGpu(device);
  const physics = createUlgUniversesPhysics(device, {
    seed: initialSeed,
    qualityId: initialQuality,
    capabilityProfile: initialCapabilityProfile,
    rawCapabilities: initialCapabilityProfile?.capabilities || null,
    initialElementZ: initialZ
  });

  function syncPeerComputeCapBadge() {
    if (!peercomputeCapBadgeEl) return;
    const cp = physics.capabilityProfile;
    if (!cp) return;
    const w = cp.workloads;
    const modeTag = cp.mode === 'auto' ? `AUTO → ${cp.tier.toUpperCase()}` : `MANUAL ${cp.qualityId.toUpperCase()} (${cp.tier.toUpperCase()})`;
    const gpuTag = cp.gpuLabel || 'Hardware WebGPU';
    const memTag = cp.maxStorageMB ? `${cp.maxStorageMB} MB SSBO` : 'WebGPU';
    peercomputeCapBadgeEl.innerHTML =
      `<strong>PeerCompute ${modeTag}</strong> · ${cp.cpuCores} cores · ${memTag}<br/>` +
      `${gpuTag}<br/>` +
      `L4 SPH: <strong>${w.sphParcels.toLocaleString()}</strong> · <strong>${w.sphGridN}³</strong> grid · <strong>${w.sphMapWidth}×${w.sphMapHeight}</strong> · L2: <strong>${w.nebularParcels.toLocaleString()}</strong> · L3: <strong>${w.stellarParcels.toLocaleString()}</strong> (<strong>${w.stellarGridN}³</strong>) · SS Multipole`;
  }
  syncPeerComputeCapBadge();

  // Global 6-DOF Quaternion UFO Free-Flight Controller + Xbox Gamepad + Perspective-Aware Bridge Deck!
  const ufoFlight = createUfoFlightController({
    initialMode: urlParams.get('flight') === 'ufo' ? 'ufo' : 'orbit'
  });
  let lastStarIllumination = computeHostStarIllumination();
  let lastOrbitalRemoteSensing = null;
  let userExplicitStellarOverride = false;
  let injectedMockGamepads = null;
  let activeDeckTab = 'scan';

  // Cosmic UFO Cockpit, WebXR WebGPU (`XRGPUBinding`), Kardashev/Von Neumann Progression & PeerCompute Multiplayer!
  let cosmicCockpitMode = Boolean(shareParams.cockpit);
  let spaceWeaponMode = 'laser';
  let spaceLambdaLog10 = -6.27;
  let spacePowerW = 2.5e8;
  let spaceWeaponFiring = false;
  let spaceTractorOn = false;
  let simElapsedSec = shareParams.simTimeS ?? 0;
  let lastSurfaceSkyCount = 0;
  let lastSurfaceAuroraStrength = 0;
  let lastGasGiantSkyTransmittance = 1.0;
  let lastL4GlobeMeta = null;
  let lastL4CamMeta = null;
  let selectedLandingSite = null;
  let pickedSurfaceOrganism = null;
  let lastContextSpotlight = null;
  let lastSpotlightMarkupKey = '';
  const abductedSpecimens = [];
  const collectedMaterialSamples = [];

  // Full-Spectrum Dual-Caret EM Sensor Stack (`10^-13 m` Gamma -> `10^1 m` Radio mapped onto human visible spectrum).
  // When `active === false` (Human Visible default `[-6.42, -6.12]`), shaders execute bit-exact passthrough!
  const EM_LOG10_MIN = -13.0;
  const EM_LOG10_MAX = 1.0;
  const EM_LOG10_SPAN = EM_LOG10_MAX - EM_LOG10_MIN;
  const EM_SENSOR_PRESETS = {
    vis:   { min: -6.42, max: -6.12, active: false, label: '👁 Human Visible (380–750 nm)' },
    jwst:  { min: -6.00, max: -4.70, active: true,  label: '🔭 JWST NIRCam / MIRI IR (1–20 μm)' },
    ir:    { min: -5.45, max: -4.60, active: true,  label: '🔥 Thermal IR (3.5–25 μm)' },
    uv:    { min: -7.90, max: -6.50, active: true,  label: '⚡ UV / Aurora (12–320 nm)' },
    xray:  { min: -12.0, max: -8.20, active: true,  label: '☢️ X-Ray / Gamma (1 pm–6 nm)' },
    radio: { min: -1.10, max:  0.80, active: true,  label: '📡 21 cm Radio / Synchrotron (8 cm–6 m)' },
    cmb:   { min: -3.20, max: -2.00, active: true,  label: '🌌 CMB / mm Microwave (0.6–10 mm)' }
  };
  const emSensorState = {
    log10LambdaMin: -6.42,
    log10LambdaMax: -6.12,
    active: false,
    gain: 1.0,
    preset: 'vis'
  };

  function formatEmWavelengthShort(log10M) {
    const m = Math.pow(10, log10M);
    if (m < 1e-11) return `${(m * 1e12).toFixed(1)} pm`;
    if (m < 1e-9) return `${(m * 1e12).toFixed(0)} pm`;
    if (m < 1e-6) return `${(m * 1e9).toFixed(0)} nm`;
    if (m < 1e-3) return `${(m * 1e6).toFixed(1)} μm`;
    if (m < 1e-1) return `${(m * 1e3).toFixed(1)} mm`;
    if (m < 1.0) return `${(m * 1e2).toFixed(1)} cm`;
    return `${m.toFixed(1)} m`;
  }

  function syncEmSensorUi() {
    const pMin = Math.max(0, Math.min(1, (emSensorState.log10LambdaMin - EM_LOG10_MIN) / EM_LOG10_SPAN)) * 100;
    const pMax = Math.max(0, Math.min(1, (emSensorState.log10LambdaMax - EM_LOG10_MIN) / EM_LOG10_SPAN)) * 100;
    if (emCaretMinEl) emCaretMinEl.style.left = `${pMin.toFixed(2)}%`;
    if (emCaretMaxEl) emCaretMaxEl.style.left = `${pMax.toFixed(2)}%`;
    if (emWindowEl) {
      emWindowEl.style.left = `${pMin.toFixed(2)}%`;
      emWindowEl.style.width = `${Math.max(0.8, pMax - pMin).toFixed(2)}%`;
    }
    if (emReadoutEl) {
      const presetInfo = emSensorState.preset && EM_SENSOR_PRESETS[emSensorState.preset];
      emReadoutEl.textContent = !emSensorState.active
        ? '👁 Human Visible (380–750 nm)'
        : (presetInfo?.label || `${formatEmWavelengthShort(emSensorState.log10LambdaMin)} – ${formatEmWavelengthShort(emSensorState.log10LambdaMax)} (10^${emSensorState.log10LambdaMin.toFixed(1)}..10^${emSensorState.log10LambdaMax.toFixed(1)} m)`);
    }
    if (emSensorBtn) {
      const emActiveNow = emSensorState.active || activeDeckTab === 'em';
      emSensorBtn.classList.toggle('active', emActiveNow);
      const lbl = emSensorBtn.querySelector('.uv-tab-lbl');
      const txt = emSensorState.active
        ? formatEmWavelengthShort(0.5 * (emSensorState.log10LambdaMin + emSensorState.log10LambdaMax))
        : 'EM';
      if (lbl) lbl.textContent = txt;
      else emSensorBtn.textContent = `🌈 ${txt}`;
    }
    if (emPresetsEl) {
      for (const b of emPresetsEl.querySelectorAll('[data-em-preset]')) {
        b.classList.toggle('active', b.dataset.emPreset === emSensorState.preset);
      }
    }
  }

  function setEmSensorWindow(minLog10, maxLog10, { active = null, preset = 'custom', gain = 1.0 } = {}) {
    let lo = Math.max(EM_LOG10_MIN, Math.min(EM_LOG10_MAX - 0.15, Number(minLog10)));
    let hi = Math.max(lo + 0.15, Math.min(EM_LOG10_MAX, Number(maxLog10)));
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      lo = -6.42;
      hi = -6.12;
    }
    emSensorState.log10LambdaMin = lo;
    emSensorState.log10LambdaMax = hi;
    const isHumanVis = Math.abs(lo - (-6.42)) < 0.08 && Math.abs(hi - (-6.12)) < 0.08;
    emSensorState.active = active !== null ? Boolean(active) : !isHumanVis;
    emSensorState.preset = !emSensorState.active ? 'vis' : preset;
    emSensorState.gain = Math.max(0.2, Math.min(4.0, Number(gain) || 1.0));
    syncEmSensorUi();
    return { ...emSensorState };
  }

  emSensorBtn?.addEventListener('click', () => {
    setCommandDeckTab(activeDeckTab === 'em' ? 'scan' : 'em');
    syncEmSensorUi();
  });
  emCloseBtn?.addEventListener('click', () => {
    setCommandDeckTab('scan');
    syncEmSensorUi();
  });
  if (emPresetsEl) {
    for (const b of emPresetsEl.querySelectorAll('[data-em-preset]')) {
      b.addEventListener('click', () => {
        const key = b.dataset.emPreset;
        const p = EM_SENSOR_PRESETS[key];
        if (!p) return;
        setEmSensorWindow(p.min, p.max, { active: p.active, preset: key });
        renderNow(performance.now());
      });
    }
  }
  if (emTrackEl) {
    let emDragMode = null; // 'min' | 'max' | 'window'
    let emDragStartLog = 0;
    let emDragOrigMin = -6.42;
    let emDragOrigMax = -6.12;
    const clientXToLog10 = (clientX) => {
      const r = emTrackEl.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
      return EM_LOG10_MIN + t * EM_LOG10_SPAN;
    };
    const startEmDrag = (mode, ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      emDragMode = mode;
      emDragStartLog = clientXToLog10(ev.clientX);
      emDragOrigMin = emSensorState.log10LambdaMin;
      emDragOrigMax = emSensorState.log10LambdaMax;
      emTrackEl.setPointerCapture?.(ev.pointerId);
    };
    emCaretMinEl?.addEventListener('pointerdown', (e) => startEmDrag('min', e));
    emCaretMaxEl?.addEventListener('pointerdown', (e) => startEmDrag('max', e));
    emWindowEl?.addEventListener('pointerdown', (e) => startEmDrag('window', e));
    emTrackEl.addEventListener('pointerdown', (e) => {
      if (e.target === emCaretMinEl || e.target === emCaretMaxEl || e.target === emWindowEl) return;
      const clickLog = clientXToLog10(e.clientX);
      const dMin = Math.abs(clickLog - emSensorState.log10LambdaMin);
      const dMax = Math.abs(clickLog - emSensorState.log10LambdaMax);
      const mode = dMin <= dMax ? 'min' : 'max';
      startEmDrag(mode, e);
      if (mode === 'min') {
        setEmSensorWindow(Math.min(clickLog, emSensorState.log10LambdaMax - 0.15), emSensorState.log10LambdaMax, { active: true, preset: 'custom' });
      } else {
        setEmSensorWindow(emSensorState.log10LambdaMin, Math.max(clickLog, emSensorState.log10LambdaMin + 0.15), { active: true, preset: 'custom' });
      }
      renderNow(performance.now());
    });
    emTrackEl.addEventListener('pointermove', (e) => {
      if (!emDragMode) return;
      const cur = clientXToLog10(e.clientX);
      if (emDragMode === 'min') {
        setEmSensorWindow(Math.min(cur, emSensorState.log10LambdaMax - 0.15), emSensorState.log10LambdaMax, { active: true, preset: 'custom' });
      } else if (emDragMode === 'max') {
        setEmSensorWindow(emSensorState.log10LambdaMin, Math.max(cur, emSensorState.log10LambdaMin + 0.15), { active: true, preset: 'custom' });
      } else if (emDragMode === 'window') {
        const spanW = emDragOrigMax - emDragOrigMin;
        const delta = cur - emDragStartLog;
        let nextMin = Math.max(EM_LOG10_MIN, Math.min(EM_LOG10_MAX - spanW, emDragOrigMin + delta));
        setEmSensorWindow(nextMin, nextMin + spanW, { active: true, preset: 'custom' });
      }
      renderNow(performance.now());
    });
    const endEmDrag = (e) => {
      if (!emDragMode) return;
      emDragMode = null;
      emTrackEl.releasePointerCapture?.(e.pointerId);
    };
    emTrackEl.addEventListener('pointerup', endEmDrag);
    emTrackEl.addEventListener('pointercancel', endEmDrag);
  }
  syncEmSensorUi();

  const SURFACE_TIMEWARP_STEPS = [1, 360, 1800, 1e4, 1e5, 1e7];
  function formatSurfaceTimeWarp(w) {
    if (w >= 1e7) return '10⁷× SEASONS';
    if (w >= 1e5) return '10⁵× SKY';
    if (w >= 1e4) return '10⁴× SKY';
    if (w >= 1800) return '1800× FAST';
    if (w >= 300) return '360× DAY';
    return '1× REAL';
  }
  surfaceTimewarpBtn?.addEventListener('click', () => {
    const cur = physics.surfaceTimeWarp || 1;
    const idx = SURFACE_TIMEWARP_STEPS.findIndex((v) => v > cur * 1.05);
    const next = idx >= 0 ? SURFACE_TIMEWARP_STEPS[idx] : SURFACE_TIMEWARP_STEPS[0];
    physics.setSurfaceTimeWarp(next);
    syncSurfaceHud();
  });

  const kardashev = createKardashevProgressionState();
  const xrController = createWebXrInteractionController({
    radialItems: ['Land/Orbit', 'Scale +', 'Scale -', 'Vehicle', 'Tractor', 'Missile', 'Cockpit', 'Laser'],
    rayLengthM: 18.0,
    initialTurnMode: 'snap'
  });
  const xrPanel = createSpatialUiPanelController({
    title: 'ULG UNIVERSES VR',
    accentHex: '#38bdf8',
    tabs: [
      { id: 'scales', label: 'Scales (40 OOM)' },
      { id: 'bodies', label: 'Targets' },
      { id: 'craft', label: 'Craft & FX' },
      { id: 'sensors', label: 'Sensors & VR' }
    ],
    initialOpen: true,
    initialDockMode: 'floating',
    defaultSideOffset: -0.48,
    defaultDistanceM: 1.04,
    defaultDropM: 0.30,
    defaultWidthM: 0.54
  });
  let xrActiveOverlayLines = null;
  let xrLastHeadAvatar = null;
  let lastXrFrameMs = 0;
  let xrTargetedBody = null;
  let xrSpaceOffset = [0, 0, 0];
  let lastXrFinalRig = { rigOrigin: [0, 0, 0], rigQuat: [0, 0, 0, 1], rigScale: 1.0, surfRigYaw: 0 };

  function quatFromYaw(yawRad) {
    const h = (Number(yawRad) || 0) * 0.5;
    return [0, Math.sin(h), 0, Math.cos(h)];
  }

  function yawFacingDir(dx, dz) {
    if (!Number.isFinite(dx) || !Number.isFinite(dz) || Math.hypot(dx, dz) < 1e-6) return 0;
    return Math.atan2(-dx, -dz);
  }

  function appendXrTargetReticleLines(outArr, pos, radius = 0.6) {
    const r = Math.max(0.18, Number(radius) || 0.6);
    const segs = 20;
    const col = [0.22, 0.98, 0.78, 0.92];
    const brkCol = [1.0, 0.84, 0.24, 0.98];
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      outArr.push(
        pos[0] + Math.cos(a0) * r, pos[1], pos[2] + Math.sin(a0) * r, ...col,
        pos[0] + Math.cos(a1) * r, pos[1], pos[2] + Math.sin(a1) * r, ...col,
        pos[0] + Math.cos(a0) * r, pos[1] + Math.sin(a0) * r, pos[2], ...col,
        pos[0] + Math.cos(a1) * r, pos[1] + Math.sin(a1) * r, pos[2], ...col
      );
    }
    // Crisp 3D Orbital Target-Lock Corner Brackets around the targeted celestial body!
    const b = r * 1.18;
    const arm = r * 0.34;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = pos[0] + sx * b;
        const cy = pos[1] + sy * b;
        outArr.push(
          cx, cy, pos[2], ...brkCol,
          cx - sx * arm, cy, pos[2], ...brkCol,
          cx, cy, pos[2], ...brkCol,
          cx, cy - sy * arm, pos[2], ...brkCol
        );
      }
    }
  }

  const xrBridge = createWebXrWebGpuBridge(device, {
    onStateChange: (st) => {
      if (xrTopBtn) {
        xrTopBtn.classList.toggle('active', st.active);
        xrTopBtn.textContent = st.active ? (st.mode === 'webxr-ar' ? '🥽 Exit AR' : '🥽 Exit XR') : '🥽 XR';
        xrTopBtn.title = st.statusText;
      }
      if (st.active) {
        xrPanel.setOpen(false);
        xrPanel.setOpen(true);
        xrController.setRadialMenuOpen(true);
        xrSpaceOffset = [0, 0, 0];
      }
    }
  });

  let deployedMachines = null;
  let mpUi = null;

  const ufoMultiplayer = createUfoMultiplayerMesh({
    onWeaponHitLocal: (hit) => {
      kardashev.applyDamage(hit.damage || 10);
      bigBangFlash = Math.max(bigBangFlash, 0.25);
    },
    onRemoteMissile: (missile) => {
      if (physics.surfaceActive && missile?.pos) {
        physics.launchSurfaceMissile({
          fromPos: missile.pos,
          vel: missile.vel,
          aimWorldPos: missile.target,
          isRemote: true
        });
      }
    },
    onRemoteCraterStamp: (stamp) => {
      if (physics.surfaceActive && stamp) {
        physics.applyRemoteCraterStamp(stamp);
      }
    },
    onRemoteCosmicCacheEntry: (entry) => {
      if (entry) void physics.ingestRemoteRootCacheEntry(entry);
    },
    onRemoteMachineSpawn: (mach) => {
      if (!deployedMachines || !mach?.assembly) return;
      deployedMachines.deployMachine(mach.assembly, {
        id: mach.id,
        systemKey: mach.systemKey || getActiveSystemKey(),
        bodyId: mach.bodyId || 'earth',
        anchorPos: mach.anchorPos || [0, 0, 0],
        ownerPeerId: mach.ownerPeerId,
        leaseEpoch: mach.leaseEpoch || 1,
        broadcast: false
      });
      mpUi?.refresh?.();
    },
    onRemoteMachineState: (machId, bodyPoses, fromPeerId, leaseEpoch) => {
      deployedMachines?.applyRemoteMachineState(machId, bodyPoses, fromPeerId, leaseEpoch);
    },
    onRemoteMachineRemove: (machId) => {
      deployedMachines?.removeMachine(machId, { broadcast: false });
      mpUi?.refresh?.();
    },
    onRemoteMachineClaim: (machId, newOwnerPeerId, leaseEpoch) => {
      deployedMachines?.handleRemoteClaim(machId, newOwnerPeerId, leaseEpoch);
      mpUi?.refresh?.();
    },
    onMachineSyncRequest: () => {
      broadcastCurrentMultiplayerState(true);
      deployedMachines?.rebroadcastAllOwnedMachines();
    },
    onStateChange: () => {
      syncMultiplayerChrome();
      mpUi?.refresh?.();
    }
  });

  deployedMachines = createDeployedWorkshopMachineRuntime(device, {
    multiplayer: ufoMultiplayer,
    onMachinesChanged: () => { mpUi?.refresh?.(); }
  });

  function broadcastCurrentMultiplayerState(force = false) {
    if (!ufoMultiplayer.isConnected) return;
    const cat = physics.getActiveSystemCatalog?.() || [];
    const bId = physics.surfaceActive
      ? (physics.surfaceBodySpec?.id || cat[physics.planetaryBodyIndex]?.id || cat[physics.focusedSolarBodyIndex]?.id || 'earth')
      : (cat[physics.focusedSolarBodyIndex]?.id || 'earth');
    const tel = physics.surfaceTelemetry;
    ufoMultiplayer.broadcastLocalState({
      level: currentLevel,
      systemKey: getActiveSystemKey(),
      log10SpanM: log10ViewSpanM,
      useSol: physics.useSolReference,
      seed: physics.seed,
      bodyId: bId,
      surfaceActive: physics.surfaceActive,
      vehicleMode: xrBridge.isNativeXr ? 'xr' : (physics.surfaceActive ? (physics.surfaceSession?.activeVehicle || 'ufo') : 'ufo'),
      pos: physics.surfaceActive ? (tel?.ufoPos || tel?.roverPos || [0, 30, 0]) : [...lastLocalSpaceUfoPos],
      vel: physics.surfaceActive ? (tel?.ufoVel || tel?.roverVel || [0, 0, 0]) : [0, 0, 0],
      yaw: physics.surfaceActive ? (tel?.ufoYaw ?? tel?.roverYaw ?? 0) : lastLocalSpaceUfoYaw,
      pitch: physics.surfaceActive ? (tel?.ufoPitch || 0) : 0,
      roll: physics.surfaceActive ? (tel?.ufoRoll || 0) : 0,
      vertThrust: physics.surfaceActive ? (tel?.ufoVertThrust || 0) : 0,
      tractorActive: physics.surfaceActive ? Boolean(tel?.tractorActive) : spaceTractorOn,
      beam: physics.surfaceActive ? (tel?.activeBeam || null) : lastLocalSpaceBeam,
      xrAvatar: xrBridge.isNativeXr ? xrLastHeadAvatar : null,
      shieldFlash: kardashev.state.shieldFlash
    }, force);
  }

  function buildActivePlanetContextForWorkshop({ editMachineId = null } = {}) {
    const cat = physics.getActiveSystemCatalog?.() || [];
    const spec = physics.surfaceBodySpec || cat[physics.planetaryBodyIndex] || cat[physics.focusedSolarBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3];
    const s = physics.surfaceSession;
    const env = s?.env || {};
    const tel = physics.surfaceTelemetry;
    const shipP = tel?.ufoPos || tel?.roverPos || [0, 8, 0];
    const yaw = tel?.ufoYaw ?? tel?.roverYaw ?? 0;
    const ax = (shipP[0] || 0) + Math.sin(yaw) * 7.5;
    const az = (shipP[2] || 0) + Math.cos(yaw) * 7.5;
    const groundY = s && typeof s.evaluateGroundHeight === 'function' ? s.evaluateGroundHeight(ax, az) : 0;
    return {
      planetName: spec?.name || 'Planet Surface',
      gravityMS2: Number(env.gravityMS2 ?? spec?.surfaceGravityMS2 ?? 9.81),
      surfaceTempK: Number(physics.surfaceClimate?.surfaceTempK ?? env.surfaceTempK ?? spec?.tempK ?? 288),
      pressurePa: Number(env.pressurePa ?? spec?.surfacePressurePa ?? 101325),
      rhoAtmKgM3: Number(env.rhoAtmKgM3 ?? 1.225),
      hasSolidCrust: env.hasSolidCrust !== false,
      deployPos: [ax, groundY, az],
      editMachineId
    };
  }

  async function deployWorkshopAssemblyIntoWorld(assembly, { editMachineId = null } = {}) {
    const cat = physics.getActiveSystemCatalog?.() || [];
    const targetIdx = physics.surfaceActive ? physics.planetaryBodyIndex : physics.focusedSolarBodyIndex;
    const bSpec = physics.surfaceBodySpec || cat[targetIdx] || cat[3] || REAL_SOLAR_SYSTEM_CATALOG[3];
    // Auto-land on the focused planet surface if currently in orbit so the user sees their live machine immediately!
    if (!physics.surfaceActive) {
      const landTarget = (bSpec && !bSpec.isStar) ? (bSpec.id || targetIdx) : 'earth';
      await enterSurfaceViewUi({ bodyIndex: landTarget });
    }
    const ctx = buildActivePlanetContextForWorkshop({ editMachineId });
    const s = physics.surfaceSession;
    const groundNormal = s && typeof s.evaluateGroundNormal === 'function'
      ? s.evaluateGroundNormal(ctx.deployPos[0], ctx.deployPos[2])
      : [0, 1, 0];
    const bId = physics.surfaceBodySpec?.id || cat[physics.planetaryBodyIndex]?.id || 'earth';
    const rec = deployedMachines.deployMachine(assembly, {
      id: editMachineId || null,
      systemKey: getActiveSystemKey(),
      bodyId: bId,
      anchorPos: ctx.deployPos,
      broadcast: true,
      surfaceEnv: {
        gravityMS2: ctx.gravityMS2,
        surfaceTempK: ctx.surfaceTempK,
        pressurePa: ctx.pressurePa,
        rhoAtmKgM3: ctx.rhoAtmKgM3,
        groundNormal
      }
    });
    mpUi?.refresh?.();
    return rec;
  }

  const workshopBridge = createUniversesSideWorkshopBridge({
    onDeployAssembly: (asm, meta) => {
      void deployWorkshopAssemblyIntoWorld(asm, meta);
    },
    getTheme: () => (document.documentElement.getAttribute('data-ulg-theme') === 'paper-light' ? 'paper-light' : 'section9')
  });

  function openWorkshopFromUniverses({ editMachineId = null } = {}) {
    const ctx = buildActivePlanetContextForWorkshop({ editMachineId });
    const editAssembly = editMachineId ? deployedMachines.getMachineAssembly(editMachineId) : null;
    workshopBridge.openWorkshopModal(ctx, { editAssembly });
  }

  mpUi = createUniversesMultiplayerUi({
    multiplayer: ufoMultiplayer,
    getShareUrl: () => buildCurrentShareUrl(),
    onWarpToPeer: async (peer) => {
      if (!peer) return;
      if (typeof peer.useSol === 'boolean' && peer.useSol !== physics.useSolReference) {
        await physics.setUseSolReference(peer.useSol);
      }
      if (peer.surfaceActive) {
        const px = Array.isArray(peer.pos) ? peer.pos[0] + 18 : 18;
        const py = Array.isArray(peer.pos) ? Math.max(18, peer.pos[1]) : 26;
        const pz = Array.isArray(peer.pos) ? peer.pos[2] + 14 : 14;
        await enterSurfaceViewUi({
          bodyIndex: peer.bodyId || 'earth',
          restoreCheckpoint: { activeVehicle: 'ufo', ufoPos: [px, py, pz], ufoYaw: peer.yaw || 0 }
        });
      } else {
        if (physics.surfaceActive) exitSurfaceViewUi();
        if (peer.bodyId) physics.setFocusedSolarBody(peer.bodyId);
        if (Number.isFinite(peer.level)) await jumpToLevel(peer.level, true);
      }
    },
    onOpenWorkshop: () => openWorkshopFromUniverses(),
    getDeployedMachines: () => deployedMachines.listMachines(),
    onEditMachine: (id) => openWorkshopFromUniverses({ editMachineId: id }),
    onRemoveMachine: (id) => deployedMachines.removeMachine(id, { broadcast: true }),
    onClaimMachine: (id) => deployedMachines.claimMachine(id)
  });
  if (shareParams.roomId) mpUi.setRoomValue(shareParams.roomId);
  physics.setRootCachePeerPublisher((entry) => {
    if (ufoMultiplayer.isConnected) ufoMultiplayer.broadcastCosmicCacheEntry(entry);
  });

  // P5 Orbital Space Weapons (L2/L4 missiles, laser/antimatter mining & catastrophic shatter)
  const spaceMissiles = [];
  const spaceBodyEnergyMap = new Map();
  let shatterTransitionInFlight = false;

  function getActiveSystemKey() {
    if (physics.galaxyBranch === 'smbh-core') return 'smbh-core';
    return physics.useSolReference
      ? 'sol'
      : String(physics.activeCausalSystem?.systemName || `site-${physics.activeStarSite?.starIndex ?? 0}`);
  }

  function syncKardashevSystemContext() {
    const cat = physics.getActiveSystemCatalog?.() || [];
    const star0 = cat[0];
    const lumSolar = Math.max(0.02, Number(star0?.luminositySolar) || 1.0);
    kardashev.setActiveSystemContext({
      systemKey: getActiveSystemKey(),
      starPosGal: physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1],
      starLumW: lumSolar * 3.828e26
    });
  }

  function handleLeaveStarSystem() {
    // Cleanly unload ALL star-system transient GPU regimes (Black Holes, Quasars, X-Ray Binaries,
    // Pulsars, Planetary Surfaces & Airborne Fauna, Missiles, Landing Sites, Stale Overrides)
    // whenever exiting a star system back to L1 Galaxy / L0 Cosmic Web!
    if (physics.surfaceActive) {
      physics.exitSurfaceView();
      syncSurfaceHud();
    }
    physics.unloadStarSystemRegimes({ resetModes: true });
    userExplicitStellarOverride = false;
    selectedLandingSite = null;
    pickedSurfaceOrganism = null;
    savedSurfaceCheckpoint = null;
    lastL4GlobeMeta = null;
    lastOrbitalRemoteSensing = null;
    spaceMissiles.length = 0;
    spaceBodyEnergyMap.clear();
    spaceWeaponFiring = false;
    spaceTractorOn = false;
    if (ufoFlight.mode === 'ufo') {
      ufoFlight.recenter([0, 1.8, 12.0]);
    }
    syncKardashevSystemContext();
  }

  function buildCustomBodySpecFromAsteroidMote(mote) {
    if (!mote) return null;
    const isComet = /comet|kuiper|icy|ice|volatile/i.test(`${mote.name || ''} ${mote.subtitle || ''}`);
    const isMetallic = /metal|iron|fe|nickel|m-type/i.test(`${mote.name || ''} ${mote.subtitle || ''}`);
    const seedNum = (Number(mote.index) || 41) * 197 + (physics.seed % 997);
    const radiusKm = isComet ? (6 + (seedNum % 14)) : (isMetallic ? (22 + (seedNum % 55)) : (1.5 + (seedNum % 18)));
    const rho = isComet ? 650 : (isMetallic ? 4200 : 1850);
    const volM3 = (4 / 3) * Math.PI * Math.pow(radiusKm * 1000, 3);
    const massKg = rho * volM3;
    const massSolar = massKg / 1.98847e30;
    const gSurface = Math.max(0.005, Math.min(0.45, (6.6743e-11 * massKg) / Math.pow(radiusKm * 1000, 2)));
    return {
      id: `belt-ast-${mote.index ?? seedNum}`,
      name: mote.name || `Belt Asteroid #${mote.index ?? 1}`,
      subtitle: mote.subtitle || (isComet ? 'Active Sublimating Ice Nucleus' : (isMetallic ? 'Fe-Ni Metallic Planetesimal' : 'Carbonaceous Rubble-Pile Asteroid')),
      massSolar,
      radiusKm,
      surfaceGravityMS2: gSurface,
      surfacePressurePa: 0,
      tempK: isComet ? 175 : 210,
      aAu: 2.7,
      kind: isComet ? 3 : 1,
      atm: isComet ? 0.06 : 0.0,
      color0: isComet ? [0.76, 0.84, 0.92] : (isMetallic ? [0.64, 0.62, 0.60] : [0.34, 0.32, 0.30]),
      color1: isComet ? [0.42, 0.56, 0.70] : (isMetallic ? [0.44, 0.42, 0.40] : [0.22, 0.20, 0.19]),
      coreZ: isMetallic ? 26 : (isComet ? 8 : 14),
      mantleZ: isMetallic ? 28 : 14,
      surfZ: isComet ? 8 : (isMetallic ? 26 : 6),
      isMinorBody: true,
      isComet,
      isMetallicAsteroid: isMetallic,
      composition: mote.sampleMaterial?.name || (isComet ? 'H₂O/CO Ice · Dust' : (isMetallic ? 'Fe-Ni Alloy · Silicates' : 'Carbonaceous Chondrite'))
    };
  }

  function resolveSpaceWeaponTarget() {
    if (pickedGpuMote && pickedGpuMote.level === currentLevel && Array.isArray(pickedGpuMote.worldPos)) {
      const spec = pickedGpuMote.kind === 'solar-asteroid'
        ? buildCustomBodySpecFromAsteroidMote(pickedGpuMote)
        : (physics.getActiveSystemCatalog()[physics.focusedSolarBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3]);
      return { pos: [...pickedGpuMote.worldPos], spec, id: spec.id || `mote-${pickedGpuMote.index}` };
    }
    const cat = physics.getActiveSystemCatalog();
    const safeIdx = Math.max(0, Math.min(cat.length - 1, physics.focusedSolarBodyIndex));
    const spec = cat[safeIdx] || REAL_SOLAR_SYSTEM_CATALOG[3];
    if (currentLevel === 2 && physics.solarEngine) {
      const refOrigin = physics.getSolarReferenceOriginAu(log10ViewSpanM, safeIdx, { lockToTarget: targetFocusActive });
      const oAu = Array.isArray(lastWorldScaleInfo.solarOriginAu) ? lastWorldScaleInfo.solarOriginAu : refOrigin.originAu;
      const scaleAu = lastWorldScaleInfo.solarScaleAuToWorld ?? (WORLD_VIEW_SPAN / Math.max(1e-9, Math.pow(10, log10ViewSpanM) / AU_METERS));
      const relPos = [
        (refOrigin.focusPosAu[0] - oAu[0]) * scaleAu,
        (refOrigin.focusPosAu[1] - oAu[1]) * scaleAu,
        (refOrigin.focusPosAu[2] - oAu[2]) * scaleAu
      ];
      return { pos: relPos, spec, id: spec?.id || 'focused-body' };
    }
    return { pos: [...camTarget], spec, id: spec?.id || 'focused-body' };
  }

  async function triggerShatterFromUi(targetSpec, excessRatio = 1.65) {
    if (shatterTransitionInFlight) return null;
    shatterTransitionInFlight = true;
    try {
      if (physics.surfaceActive) {
        exitSurfaceViewUi();
      }
      spaceMissiles.length = 0;
      currentLevel = 2;
      log10ViewSpanM = 12.2;
      flyTargetLog10 = null;
      bigBangFlash = 0.55;
      const tel = await physics.triggerCatastrophicShatter(targetSpec, { excessRatio });
      selectDefaultTarget();
      syncScaleChrome();
      syncSurfaceHud();
      updateInspectorCard();
      renderNow(performance.now());
      return tel;
    } finally {
      shatterTransitionInFlight = false;
    }
  }

  function launchSpaceMissile(targetOverride = null) {
    const tgt = targetOverride || resolveSpaceWeaponTarget();
    const cp = Math.cos(camState.pitch);
    const sp = Math.sin(camState.pitch);
    const cy = Math.cos(camState.yaw);
    const sy = Math.sin(camState.yaw);
    const camPos = [
      camTarget[0] + camState.dist * cp * sy,
      camTarget[1] + camState.dist * sp,
      camTarget[2] + camState.dist * cp * cy
    ];
    const look = mat4LookAt(camPos, camTarget, [0, 1, 0]);
    const shipPos = [
      camPos[0] + look.fwd[0] * 5.9 - look.up[0] * 1.72,
      camPos[1] + look.fwd[1] * 5.9 - look.up[1] * 1.72,
      camPos[2] + look.fwd[2] * 5.9 - look.up[2] * 1.72
    ];
    const d = vec3Norm(vec3Sub(tgt.pos, shipPos));
    const dist = Math.max(2.0, Math.hypot(tgt.pos[0] - shipPos[0], tgt.pos[1] - shipPos[1], tgt.pos[2] - shipPos[2]));
    const spd = Math.max(12.0, Math.min(48.0, dist * 1.45));
    const m = {
      pos: [shipPos[0] + d[0] * 0.5, shipPos[1] + d[1] * 0.5, shipPos[2] + d[2] * 0.5],
      vel: [d[0] * spd, d[1] * spd, d[2] * spd],
      target: [...tgt.pos],
      targetSpec: tgt.spec,
      targetId: tgt.id,
      age: 0,
      alive: true
    };
    spaceMissiles.push(m);
    if (spaceMissiles.length > 16) spaceMissiles.shift();
    return m;
  }

  function formatPowerW(pW) {
    if (pW >= 1e24) return `${(pW * 1e-24).toFixed(1)} YW`;
    if (pW >= 1e21) return `${(pW * 1e-21).toFixed(1)} ZW`;
    if (pW >= 1e18) return `${(pW * 1e-18).toFixed(1)} EW`;
    if (pW >= 1e15) return `${(pW * 1e-15).toFixed(1)} PW`;
    if (pW >= 1e12) return `${(pW * 1e-12).toFixed(1)} TW`;
    if (pW >= 1e9) return `${(pW * 1e-9).toFixed(1)} GW`;
    if (pW >= 1e6) return `${(pW * 1e-6).toFixed(0)} MW`;
    return `${(pW * 1e-3).toFixed(0)} kW`;
  }

  function formatCompactCount(n) {
    const v = Math.max(0, Number(n) || 0);
    if (v >= 1e12) return `${(v * 1e-12).toFixed(1)}T`;
    if (v >= 1e9) return `${(v * 1e-9).toFixed(1)}B`;
    if (v >= 1e6) return `${(v * 1e-6).toFixed(1)}M`;
    if (v >= 1e3) return `${(v * 1e-3).toFixed(1)}k`;
    return `${Math.round(v)}`;
  }

  function syncMultiplayerChrome() {
    const ms = ufoMultiplayer.getStatus();
    if (ms.timescaleLocked) {
      timeScale = 1.0;
    }
    if (timeScaleSlider) {
      timeScaleSlider.disabled = ms.timescaleLocked;
      if (ms.timescaleLocked) timeScaleSlider.value = '1.0';
    }
    if (timeScaleVal) {
      timeScaleVal.textContent = ms.timescaleLocked ? '🔒 1.0×' : `${timeScale.toFixed(1)}×`;
    }
    if (roomTopBtn) {
      roomTopBtn.classList.toggle('active', ms.connected);
      const netTag = ms.peerComputeStatus === 'p2p-mesh'
        ? 'P2P'
        : (ms.peerComputeStatus === 'relay-online'
          ? 'Relay'
          : (ms.peerComputeStatus === 'connecting' ? 'Sync...' : 'Local'));
      roomTopBtn.textContent = ms.connected
        ? `🌐 ${ms.roomId} (${ms.remotePeerCount + 1} · ${netTag})`
        : '🌐 Solo';
      const allPeers = ufoMultiplayer.getAllRemotePeers?.() || [];
      const peerSummary = allPeers.length > 0
        ? ` | Online: ${allPeers.map((p) => `${p.peerId}@${p.surfaceActive ? `${p.bodyId || 'surface'}` : `L${p.level ?? 2}`}`).join(', ')}`
        : '';
      roomTopBtn.title = ms.connected
        ? `PeerCompute multiplayer room "${ms.roomId}" (${ms.transportKind}, ${ms.libp2pPeerCount} libp2p links) — timescale locked at 1.0×${peerSummary}. Click to leave.`
        : 'Join PeerCompute public multiplayer UFO room (libp2p/WebRTC + same-browser tabs; locks timescale to 1.0×!)';
    }
  }

  function syncWeaponControlsUi() {
    const em = evaluateEmWavelengthInfo(spaceLambdaLog10);
    if (lambdaReadout) {
      lambdaReadout.textContent = `${em.shortBand} · ${em.displayLabel.split(' ')[0]}${em.displayLabel.split(' ')[1] ? ' ' + em.displayLabel.split(' ')[1] : ''}`;
      const r = Math.round(em.rgb[0] * 255);
      const g = Math.round(em.rgb[1] * 255);
      const b = Math.round(em.rgb[2] * 255);
      lambdaReadout.style.color = `rgb(${r},${g},${b})`;
    }
    if (powerSlider) {
      const maxExp = Math.max(14, Math.min(26, Math.round(Math.log10(Math.max(1e14, kardashev.state.maxPowerW)))));
      powerSlider.max = String(maxExp);
    }
    if (powerReadout) powerReadout.textContent = formatPowerW(spacePowerW);
    if (surfaceWeaponBarEl) {
      for (const btn of surfaceWeaponBarEl.querySelectorAll('[data-weapon]')) {
        btn.classList.toggle('active', btn.dataset.weapon === spaceWeaponMode);
      }
    }
    if (tractorBtn) tractorBtn.classList.toggle('active', spaceTractorOn);
    if (weaponFireBtn) weaponFireBtn.classList.toggle('firing', spaceWeaponFiring);
    if (kardashevBadge) {
      const ks = kardashev.state;
      const fleetStr = formatCompactCount(ks.totalProbeCount || ks.probes.length);
      const tauStr = ks.dysonTau > 0.01 ? ` · τD ${ks.dysonTau.toFixed(2)}` : '';
      kardashevBadge.textContent = `K ${ks.kardashevIndex.toFixed(2)} · ${fleetStr} Probes${tauStr} · 🛡${Math.round(ks.shieldHp)}%`;
    }
    if (cockpitTopBtn) {
      const inCockpit = physics.surfaceActive
        ? physics.surfaceSession?.cameraMode === 'first-person'
        : cosmicCockpitMode;
      cockpitTopBtn.classList.toggle('active', inCockpit);
      cockpitTopBtn.textContent = inCockpit ? '🛸 3rd View' : '🛸 Cockpit';
    }
  }

  function buildCurrentShareUrl() {
    const cat = physics.getActiveSystemCatalog();
    const bodyId = cat[physics.focusedSolarBodyIndex]?.id || 'earth';
    const tel = physics.surfaceTelemetry;
    const ms = ufoMultiplayer.getStatus();
    return buildUniverseShareUrl(window.location.href, {
      seed: physics.seed,
      epoch: physics.cosmicEpoch?.id || 'present',
      log10SpanM: log10ViewSpanM,
      useSol: physics.useSolReference,
      bodyId,
      surfaceActive: physics.surfaceActive,
      pos: physics.surfaceActive ? (tel?.ufoPos || tel?.roverPos) : null,
      yaw: physics.surfaceActive ? (tel?.ufoYaw ?? 0.35) : null,
      simTimeS: simElapsedSec,
      roomId: ms.connected ? ms.roomId : null,
      relayUrl: ms.connected && ms.relayUrl ? ms.relayUrl : null
    });
  }

  // App State
  const getFocusedSolarBodySpec = () => {
    const cat = physics.getActiveSystemCatalog();
    const idx = Math.max(0, Math.min(cat.length - 1, physics.focusedSolarBodyIndex || 0));
    return cat[idx] || null;
  };
  const isFocusedSolarBodyStar = () => {
    const spec = getFocusedSolarBodySpec();
    return Boolean(spec?.isStar) || physics.focusedSolarBodyIndex === 0;
  };
  let currentLevel = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
    focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
    focusedBodyIsStar: isFocusedSolarBodyStar(),
    focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
    galaxyBranch: physics.galaxyBranch
  });
  let savedSurfaceCheckpoint = null; // Preserves Rover/Drone/UFO world + pose when sampling down to L5/L6/L7!
  let selectedTargetId = null;
  let hoveredTargetId = null;
  let pickedGpuMote = null;     // Live GPU-picked individual mote (star, asteroid, plasma parcel, atom, nucleon!)
  let moteFocusLocked = false;  // When true, camera tracks pickedGpuMote.worldPos smoothly!
  let targetFocusActive = false; // When true, zooming smoothly approaches the selected target across L0/L1/L2!
  let pendingHaloEnv = null;    // Unsimulated L0 halo queued when picked — collapses live on L0->L1 approach!
  let pendingGalaxyStarSite = null; // Unsimulated L1 star mote queued when picked — coalesces live on L1->L2 approach!
  let lastGenesisToastTimestamp = 0;
  let wasGenesisStageActive = false;
  let camTarget = [0, 0, 0];
  // Smooth frame-rate-independent orbit-control anchor states (ZERO jitter on COM updates or focus transitions,
  // and ZERO orbital-velocity lag when tracking fast-moving planets at L4!)
  let lastAnchorSec = 0;
  let smoothCosmoFocus = [0, 0, 0];
  let smoothGalOff = null;
  let smoothGalEngineRef = null;
  let smoothNebCom = null;
  let smoothNebSessRef = null;
  let lastSolarEngineRef = null;
  let lastSolarFocusKey = null;
  let lastRawSolarOriginAu = null;
  let solarSwitchOffsetAu = [0, 0, 0];
  let smoothSolarSpanLog10 = null;
  function smoothAnchorVec3(cur, target, dtSec, ratePerSec, snap = false) {
    if (!cur || snap) return [target[0], target[1], target[2]];
    const alpha = 1.0 - Math.exp(-Math.max(0.001, Math.min(0.12, dtSec)) * ratePerSec);
    return [
      cur[0] + (target[0] - cur[0]) * alpha,
      cur[1] + (target[1] - cur[1]) * alpha,
      cur[2] + (target[2] - cur[2]) * alpha
    ];
  }
  let lastNucleonSpheres = [];
  let moteTrackAccum = 0;
  let running = true;
  let timeScale = 1.0;
  let lensingEnabled = true;
  let showOrbits = true;
  let showTravelPath = true;
  let cameraAutoSpin = urlParams.get('cameraAutoSpin') === '1';
  let retroCrt = urlParams.get('crt') === '1' || document.documentElement.dataset.ulgCrt === '1';
  let pixelSize = 3;
  const bootAutopilotRequested = urlParams.get('autopilot') === '1';
  let autopilot = false;
  const tourState = {
    active: false,
    paused: false,
    stops: [],
    stopIndex: 0,
    phase: 'travel',
    travelElapsedSec: 0,
    travelStartSpan: UNIVERSES_SCALES[0].log10SpanM,
    dwellElapsedSec: 0,
    genesisWaitSec: 0,
    coalescenceTriggered: false,
    coalescenceDone: false,
    wantCoalescence: true,
    mhdStartStep: 0,
    managedStellarMode: false,
    surfaceReady: false,
    surfaceEntering: false,
    abductionStartCount: 0,
    abductionTargetCount: null,
    abductionTargetOrgId: null,
    abductionTargetName: null,
    abductionElapsedSec: 0,
    abductionPostHoldSec: 0,
    managedSurfaceTractor: false,
    cutawayEngaged: false,
    managedCutaway: false,
    pendingPrep: false,
    runToken: 0,
    targetYaw: null,
    lastHudKey: ''
  };
  let bigBangFlash = 0;
  let disposed = false;
  let rafId = 0;

  // Smooth Continuous Zoom Flight Target (`null` when resting / manual scrolling)
  let flyTargetLog10 = null;
  let zoomVelocityLog10PerSec = 0;

  // Fixed camera distance in normalized virtual view units (`dist = 18.0`);
  // ALL continuous zooming scales the 3D scene exponentially via `log10ViewSpanM`!
  const camState = {
    yaw: 0.56,
    pitch: 0.42,
    dist: 18.0
  };
  let lastViewProj = new Float32Array(16);
  let lastCssW = window.innerWidth;
  let lastCssH = window.innerHeight;
  let lastWorldScaleInfo = {};

  const pathHistory = ['Cosmic Web', 'Spiral Galaxy', 'Solar System', 'Sun Core', 'Earth', 'Fe Lattice', 'Fe Atom', '⁵⁶Fe Nucleus'];

  if (autoSpinToggle) autoSpinToggle.checked = cameraAutoSpin;
  if (crtToggle) crtToggle.checked = retroCrt;
  if (qualityGroup) {
    for (const b of qualityGroup.querySelectorAll('[data-quality]')) {
      b.classList.toggle('active', b.dataset.quality === initialQuality);
    }
  }

  // Build clickable 8-rung Scale Rail (smoothly flies `log10ViewSpanM`!)
  if (scaleRail) {
    scaleRail.innerHTML = UNIVERSES_SCALES.map((s) => (
      `<button class="uv-rung-btn" data-level="${s.level}" type="button" title="Smoothly fly continuously to L${s.level}: ${s.name} (${s.exponentLabel})">` +
      `<span class="uv-rung-exp">${s.exponentLabel}</span>` +
      `<span>L${s.level} ${s.shortLabel}</span>` +
      `</button>`
    )).join('');
    for (const btn of scaleRail.querySelectorAll('[data-level]')) {
      btn.addEventListener('click', () => {
        const lvl = Number.parseInt(btn.dataset.level, 10);
        if (Number.isFinite(lvl)) {
          stopTour();
          if (physics.surfaceActive) exitSurfaceViewUi();
          if (lvl === 3) {
            userExplicitStellarOverride = false;
            physics.setFocusedSolarBody(0);
            void physics.syncStellarRegimeForStar(null, { initializeNow: true });
          } else if (lvl === 4) {
            const cat = physics.getActiveSystemCatalog();
            if (cat[physics.focusedSolarBodyIndex]?.isStar || physics.focusedSolarBodyIndex === 0) {
              physics.setFocusedSolarBody(physics.getDefaultPlanetIndex(cat));
            }
          }
          flyToLog10Span(UNIVERSES_SCALES[lvl].log10SpanM);
        }
      });
    }
  }

  // Build clickable 5-Era Cosmic Epoch Rail (orthogonal physical `(z, t_sys)` timeline!)
  function syncEpochChrome() {
    if (!epochRail) return;
    for (const b of epochRail.querySelectorAll('[data-epoch]')) {
      b.classList.toggle('active', b.dataset.epoch === physics.cosmicEpochId);
    }
  }
  if (epochRail) {
    epochRail.innerHTML = physics.COSMIC_EPOCH_PRESETS.map((ep) => (
      `<button class="uv-epoch-btn ${ep.id === physics.cosmicEpochId ? 'active' : ''}" data-epoch="${ep.id}" type="button" title="${ep.summary}">${ep.shortLabel}</button>`
    )).join('');
    for (const btn of epochRail.querySelectorAll('[data-epoch]')) {
      btn.addEventListener('click', async () => {
        await physics.setCosmicEpoch(btn.dataset.epoch, { alignActiveLevel: currentLevel });
        syncEpochChrome();
        selectDefaultTarget();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
    }
  }

  // Continuous 40-OOM Scrubber Slider!
  zoomSlider?.addEventListener('input', (e) => {
    stopTour();
    if (physics.surfaceActive) exitSurfaceViewUi();
    flyTargetLog10 = null;
    log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, Number(e.target.value)));
    void warmVisibleLevels(log10ViewSpanM);
  });

  let wasNarrowViewport = typeof window !== 'undefined' && window.innerWidth <= 920;
  function syncCanvasSize() {
    const capMaxDpr = Number(physics?.hardwareProfile?.maxDpr) || (window.innerWidth <= 920 ? 1.75 : 2.0);
    const maxDim = Number(device?.limits?.maxTextureDimension2D) || 8192;
    const dpr = Math.min(window.devicePixelRatio || 1, capMaxDpr);
    lastCssW = Math.max(320, window.innerWidth);
    lastCssH = Math.max(240, window.innerHeight);
    const pw = Math.min(maxDim, Math.max(2, Math.floor(lastCssW * dpr)));
    const ph = Math.min(maxDim, Math.max(2, Math.floor(lastCssH * dpr)));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    if (reticleCanvas && (reticleCanvas.width !== lastCssW || reticleCanvas.height !== lastCssH)) {
      reticleCanvas.width = lastCssW;
      reticleCanvas.height = lastCssH;
    }
    const isNowNarrow = lastCssW <= 920;
    if (isNowNarrow && !wasNarrowViewport && typeof setMobileDeckState === 'function') {
      setMobileDeckState('collapsed');
    }
    wasNarrowViewport = isNowNarrow;
  }
  syncCanvasSize();
  window.addEventListener('resize', syncCanvasSize);

  // ---- Unified Perspective-Aware Command Deck Tabs (ZERO overlapping drawers!) ----
  const DECK_PANES = [
    { id: 'scan', el: inspectorEl, btn: scanTabBtn },
    { id: 'em', el: emSensorBar, btn: emSensorBtn },
    { id: 'flight', el: flightPaneEl, btn: flightTabBtn },
    { id: 'cargo', el: cargoDrawer, btn: cargoBtn },
    { id: 'sim', el: simDrawer, btn: simBtn },
    { id: 'config', el: configDrawer, btn: configBtn },
    { id: 'help', el: helpDrawer, btn: helpBtn }
  ];
  const ALL_DRAWERS = DECK_PANES.filter((p) => p.id !== 'scan');

  function isMobileViewport() {
    return typeof window !== 'undefined' && (window.innerWidth <= 920 || window.matchMedia?.('(max-width: 920px)').matches);
  }

  let mobileDeckState = isMobileViewport() ? 'collapsed' : 'expanded';

  function setMobileDeckState(nextState = 'collapsed') {
    const valid = nextState === 'collapsed' || nextState === 'peek' || nextState === 'expanded' ? nextState : 'collapsed';
    mobileDeckState = valid;
    if (!commandDeckEl) return mobileDeckState;
    if (valid === 'collapsed') {
      commandDeckEl.classList.add('collapsed');
      commandDeckEl.classList.remove('mobile-peek');
      document.body.classList.add('deck-collapsed');
      if (deckCollapseBtn) deckCollapseBtn.textContent = isMobileViewport() ? '▲' : '❮';
      if (peekToggleBtn) peekToggleBtn.textContent = '▲';
    } else if (valid === 'peek') {
      commandDeckEl.classList.remove('collapsed');
      commandDeckEl.classList.add('mobile-peek');
      document.body.classList.remove('deck-collapsed');
      if (deckCollapseBtn) deckCollapseBtn.textContent = '▼';
      if (peekToggleBtn) peekToggleBtn.textContent = '⤢';
    } else {
      commandDeckEl.classList.remove('collapsed');
      commandDeckEl.classList.remove('mobile-peek');
      document.body.classList.remove('deck-collapsed');
      if (deckCollapseBtn) deckCollapseBtn.textContent = isMobileViewport() ? '▼' : '❯';
      if (peekToggleBtn) peekToggleBtn.textContent = '▼';
    }
    return mobileDeckState;
  }

  function setCommandDeckTab(tabId = 'scan', { autoExpand = true, preferPeek = false } = {}) {
    const valid = DECK_PANES.some((p) => p.id === tabId) ? tabId : 'scan';
    activeDeckTab = valid;
    if (autoExpand && (commandDeckEl?.classList.contains('collapsed') || (isMobileViewport() && !preferPeek && commandDeckEl?.classList.contains('mobile-peek')))) {
      setMobileDeckState(isMobileViewport() && preferPeek ? 'peek' : 'expanded');
    } else if (preferPeek && isMobileViewport()) {
      setMobileDeckState('peek');
    }
    for (const p of DECK_PANES) {
      const isOpen = p.id === valid;
      p.el?.classList.toggle('open', isOpen);
      p.btn?.classList.toggle('active', isOpen);
    }
    if (valid === 'cargo') renderCargoInventory();
    if (valid === 'flight') syncFlightConsoleUi();
    if (valid === 'em') syncEmSensorUi();
    return activeDeckTab;
  }

  // Mobile-first boot: start Command Deck collapsed to a slim bottom context bar (~80% open 3D cosmos!),
  // while desktop (>920px) keeps the full right-hand Saucer Bridge Command Deck visible.
  if (isMobileViewport()) {
    setMobileDeckState('collapsed');
  }
  mobileToolsBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = topbarEl?.classList.toggle('mobile-tools-open');
    mobileToolsBtn.classList.toggle('active', Boolean(isOpen));
    mobileToolsBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
  peekTitleEl?.addEventListener('click', () => {
    setCommandDeckTab('scan', { autoExpand: false });
    setMobileDeckState(mobileDeckState === 'collapsed' ? 'peek' : (mobileDeckState === 'peek' ? 'expanded' : 'collapsed'));
  });
  peekToggleBtn?.addEventListener('click', () => {
    if (mobileDeckState === 'collapsed') {
      setCommandDeckTab(activeDeckTab || 'scan', { autoExpand: false });
      setMobileDeckState('peek');
    } else if (mobileDeckState === 'peek') {
      setMobileDeckState('expanded');
    } else {
      setMobileDeckState('collapsed');
    }
  });
  peekActionBtn?.addEventListener('click', () => {
    if (typeof lastContextSpotlight?.primaryAction === 'function') {
      lastContextSpotlight.primaryAction();
    } else {
      void initiateHyperdrive();
    }
  });

  function getOrbitEyeAndTarget() {
    const cp = Math.cos(camState.pitch);
    const sp = Math.sin(camState.pitch);
    const cy = Math.cos(camState.yaw);
    const sy = Math.sin(camState.yaw);
    return {
      eye: [
        camTarget[0] + camState.dist * cp * sy,
        camTarget[1] + camState.dist * sp,
        camTarget[2] + camState.dist * cp * cy
      ],
      target: [...camTarget]
    };
  }

  function syncFlightConsoleUi() {
    const st = ufoFlight.getState(log10ViewSpanM, physics.surfaceActive);
    const isUfo = st.mode === 'ufo';
    modeOrbitBtn?.classList.toggle('active', !isUfo);
    modeUfoBtn?.classList.toggle('active', isUfo);
    flightOrbitBtn?.classList.toggle('active', !isUfo);
    flightUfoBtn?.classList.toggle('active', isUfo);
    if (flightRegimeEl) flightRegimeEl.textContent = st.regime.label.toUpperCase();
    if (flightSpeedEl) {
      const surfSpd = physics.surfaceActive && physics.surfaceTelemetry
        ? `${(physics.surfaceTelemetry.ufoSpeedMS ?? physics.surfaceTelemetry.roverSpeedMS ?? 0).toFixed(1)} m/s`
        : st.speedLabel;
      flightSpeedEl.textContent = surfSpd;
    }
    if (flightAttitudeEl) {
      const e = st.eulerDeg;
      const fmt = (v) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}°`;
      flightAttitudeEl.textContent = `X ${fmt(e.pitchDeg)} · Y ${fmt(e.yawDeg)} · Z ${fmt(e.rollDeg)}`;
    }
    if (flightChaseSlider && document.activeElement !== flightChaseSlider) {
      flightChaseSlider.value = String(st.chaseDistMul);
    }
    if (flightChaseVal) flightChaseVal.textContent = `${st.chaseDistMul.toFixed(st.chaseDistMul >= 10 ? 0 : 1)}×`;
    if (chasePresetsEl) {
      for (const b of chasePresetsEl.querySelectorAll('[data-chase-zoom]')) {
        const z = Number(b.dataset.chaseZoom);
        b.classList.toggle('active', Math.abs(z - st.chaseDistMul) < Math.max(0.25, z * 0.18));
      }
    }
    if (gamepadBadgeEl) {
      gamepadBadgeEl.classList.toggle('connected', st.gamepadConnected);
      gamepadBadgeEl.textContent = st.gamepadConnected ? '🎮 Xbox Pad' : '🎮 No Pad';
      gamepadBadgeEl.title = st.gamepadConnected
        ? `Connected: ${st.gamepadId} — Left Stick thrust, Right Stick pitch/yaw, LB/RB roll Z, D-Pad zoom`
        : 'Connect an Xbox or standard gamepad and press any button to fly in 6-DOF!';
    }
    if (flightGamepadStatusEl) {
      const head = st.gamepadConnected
        ? `<strong style="color:#6ee7b7;">Connected:</strong> ${st.gamepadId.slice(0, 40)}`
        : '<strong>Status:</strong> Connect Xbox controller &amp; press any button.';
      flightGamepadStatusEl.innerHTML = `${head}<br/>
        <strong>Left Stick:</strong> Thrust Fwd/Back + Strafe · <strong>Right Stick:</strong> Pitch X + Yaw Y<br/>
        <strong>LB / RB:</strong> Full 360° Roll Z · <strong>RT / LT:</strong> Warp Boost / Brake<br/>
        <strong>A / B:</strong> Ascend / Descend · <strong>X / Y:</strong> Fire / Tractor Beam<br/>
        <strong>D-Pad ↑/↓:</strong> Chase Zoom (0.55×–45×) · <strong>←/→:</strong> 40-OOM Scale<br/>
        <strong>View:</strong> UFO ↔ Orbit · <strong>Menu:</strong> Cockpit · <strong>L3:</strong> Level · <strong>R3:</strong> Missile<br/>
        <strong>Keys (UFO):</strong> WASD thrust · Space/C up/dn · Q/E roll Z · Arrows/Drag pitch &amp; yaw · Wheel chase zoom (Shift+Wheel scale).`;
    }
    if (hintPillEl && !physics.surfaceActive) {
      hintPillEl.textContent = isUfo
        ? `🛸 6-DOF UFO (${st.regime.shortLabel} · Chase ${st.chaseDistMul.toFixed(1)}×) · WASD Thrust · Q/E Roll Z · Drag/Arrows Pitch/Yaw · Wheel: Chase Zoom · Shift+Wheel: 40-OOM · Tab: Orbit`
        : '🪐 Orbit Mode · Tab: 6-DOF UFO Free-Flight · Scroll: 40-OOM Zoom · Drag: Orbit · Click ANY Mote: Inspect GPU Data';
    }
  }

  function setGlobalFlightMode(nextMode) {
    if (nextMode === 'ufo' && autopilot) stopTour();
    const orbitSync = getOrbitEyeAndTarget();
    ufoFlight.setMode(nextMode, orbitSync);
    syncFlightConsoleUi();
    renderNow(performance.now());
    return ufoFlight.mode;
  }

  function toggleGlobalFlightMode() {
    return setGlobalFlightMode(ufoFlight.mode === 'ufo' ? 'orbit' : 'ufo');
  }

  modeOrbitBtn?.addEventListener('click', () => setGlobalFlightMode('orbit'));
  modeUfoBtn?.addEventListener('click', () => setGlobalFlightMode('ufo'));
  flightOrbitBtn?.addEventListener('click', () => setGlobalFlightMode('orbit'));
  flightUfoBtn?.addEventListener('click', () => setGlobalFlightMode('ufo'));
  flightLevelBtn?.addEventListener('click', () => { ufoFlight.levelHorizon(); syncFlightConsoleUi(); renderNow(performance.now()); });
  flightResetBtn?.addEventListener('click', () => {
    const o = getOrbitEyeAndTarget();
    ufoFlight.resetPosition(o.eye, o.target);
    syncFlightConsoleUi();
    renderNow(performance.now());
  });
  flightCockpitBtn?.addEventListener('click', () => toggleCockpitView());
  flightChaseSlider?.addEventListener('input', (e) => {
    const val = Number(e.target.value) || 1.0;
    ufoFlight.setChaseZoom(val);
    if (physics.surfaceActive) {
      // Also scale surface chase camera cleanly when on a planet!
      const cur = physics.adjustSurfaceChaseDistance(1.0);
      if (cur > 0) physics.adjustSurfaceChaseDistance(Math.min(18.0, Math.max(0.45, val)) / cur);
    }
    syncFlightConsoleUi();
    renderNow(performance.now());
  });
  if (chasePresetsEl) {
    for (const b of chasePresetsEl.querySelectorAll('[data-chase-zoom]')) {
      b.addEventListener('click', () => {
        const z = Number(b.dataset.chaseZoom) || 1.0;
        ufoFlight.setChaseZoom(z);
        if (ufoFlight.mode !== 'ufo' && !physics.surfaceActive) setGlobalFlightMode('ufo');
        syncFlightConsoleUi();
        renderNow(performance.now());
      });
    }
  }
  flightFireBtn?.addEventListener('pointerdown', (e) => { e.preventDefault(); setFiringState(true); });
  flightFireBtn?.addEventListener('pointerup', () => setFiringState(false));
  flightFireBtn?.addEventListener('pointerleave', () => setFiringState(false));
  flightMissileBtn?.addEventListener('click', () => {
    if (physics.surfaceActive) {
      const m = physics.launchSurfaceMissile({});
      if (m && ufoMultiplayer.isConnected) ufoMultiplayer.broadcastMissileLaunch(m);
    } else {
      launchSpaceMissile();
    }
  });
  flightTractorBtn?.addEventListener('click', () => {
    spaceTractorOn = !spaceTractorOn;
    physics.setSurfaceTractorBeam(spaceTractorOn);
    syncWeaponControlsUi();
    renderNow(performance.now());
  });
  deckCollapseBtn?.addEventListener('click', () => {
    const isNowCollapsed = !commandDeckEl?.classList.contains('collapsed');
    setMobileDeckState(isNowCollapsed ? 'collapsed' : 'expanded');
  });
  scanTabBtn?.addEventListener('click', () => {
    if (isMobileViewport() && activeDeckTab === 'scan' && mobileDeckState !== 'collapsed') {
      setMobileDeckState('collapsed');
    } else {
      setCommandDeckTab('scan');
    }
  });
  flightTabBtn?.addEventListener('click', () => {
    if (isMobileViewport() && activeDeckTab === 'flight' && mobileDeckState !== 'collapsed') {
      setMobileDeckState('collapsed');
    } else {
      setCommandDeckTab(activeDeckTab === 'flight' ? 'scan' : 'flight');
    }
  });
  function renderCargoInventory() {
    const totalCount = abductedSpecimens.length + collectedMaterialSamples.length;
    if (cargoBtn) {
      const lbl = cargoBtn.querySelector('.uv-tab-lbl');
      if (lbl) lbl.textContent = totalCount > 0 ? `Cargo (${totalCount})` : 'Cargo';
      else cargoBtn.textContent = totalCount > 0 ? `🎒 Cargo (${totalCount})` : '🎒 Cargo';
    }
    if (cargoSpecimensEl) {
      if (!abductedSpecimens.length) {
        cargoSpecimensEl.innerHTML = '<div class="uv-cargo-item-sub">No life forms aboard yet. Land on a living world and hold <strong>T</strong> (Tractor Beam) over trees or roaming animals to abduct &amp; examine them in Bio Lab.</div>';
      } else {
        cargoSpecimensEl.innerHTML = abductedSpecimens.map((sp, i) => {
          const icon = sp.kingdom === 'flora' || sp.kind === 'flora'
            ? '🌿'
            : (sp.kingdom === 'fungi' || sp.kind === 'fungi'
              ? '🍄'
              : (sp.bodyPlan === 'aero-gasbag' ? '🎈' : (sp.bodyPlan === 'aquatic-swimmer' ? '🐟' : '🐾')));
          const bioHref = buildLifeLabXenobiologyUrl(sp.profile || null, 'organism-overview', sp);
          const dgTxt = Number.isFinite(sp.deltaGKjMol) ? ` · ΔG=${sp.deltaGKjMol} kJ/mol` : '';
          const xnaTxt = sp.xnaBackbone ? ` · ${sp.xnaAlphabetSize || 4}-base ${sp.xnaBackbone.split(' ')[0]}` : '';
          return `
            <div class="uv-cargo-item">
              <div class="uv-cargo-item-head">
                <span>${icon} <em>${sp.speciesName}</em></span>
                <span style="font-family:var(--mono);font-size:9.5px;color:#6ee7b7;">${sp.solventFormula || sp.solvent}</span>
              </div>
              <div class="uv-cargo-item-sub">${sp.morphClass} · ${sp.worldName} (${sp.latDeg}°, ${sp.lonDeg}°) · ${sp.tempK} K · g=${sp.gravityMS2} m/s²${dgTxt}${xnaTxt}</div>
              <div class="uv-cargo-item-sub">FASTA: <code>${String(sp.fasta || '').slice(0, 22)}…</code></div>
              <div class="uv-cargo-item-actions">
                <a href="${bioHref}" target="_blank" rel="noopener">🫧 Examine in Bio Lab Aquarium ↗</a>
                <button type="button" class="release" data-release-spec="${i}">✕ Release</button>
              </div>
            </div>`;
        }).join('');
        cargoSpecimensEl.querySelectorAll('[data-release-spec]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-release-spec'));
            if (Number.isInteger(idx) && idx >= 0 && idx < abductedSpecimens.length) {
              abductedSpecimens.splice(idx, 1);
              renderCargoInventory();
              syncSurfaceHud();
            }
          });
        });
      }
    }
    if (cargoSamplesEl) {
      if (!collectedMaterialSamples.length) {
        cargoSamplesEl.innerHTML = '<div class="uv-cargo-item-sub">No material samples collected yet. Press <strong>G</strong> on any surface, asteroid, comet, or cloud deck to sample.</div>';
      } else {
        cargoSamplesEl.innerHTML = collectedMaterialSamples.map((sm, i) => {
          const z0 = Number(sm.primaryZ) || Number(sm.elements?.[0]?.Z ?? sm.elements?.[0]) || 14;
          const compList = Array.isArray(sm.compounds) ? sm.compounds : [];
          const primaryFormula = sm.formula || compList[0]?.formula || symbolForZ(z0);
          const matLabHref = buildMaterialPhysicsLabUrl({
            formula: primaryFormula,
            Z: z0,
            tab: /\d/.test(normalizeFormulaForUrl(primaryFormula)) ? 'compound' : 'md',
            tempK: sm.tempK
          });
          const dynamicsHref = buildMaterialDynamicsUrl({
            primaryFormula,
            formulas: compList,
            Z: z0,
            tempK: sm.tempK,
            gravityMS2: sm.gravityMS2,
            hasWaterOcean: Boolean(sm.hasWaterOcean || /ocean|sea|lake/i.test(String(sm.locationTag || sm.name || ''))),
            worldName: sm.worldName,
            locationTag: sm.locationTag
          });
          return `
            <div class="uv-cargo-item">
              <div class="uv-cargo-item-head">
                <span>🧪 ${sm.name || sm.shortLabel}</span>
                <span style="font-family:var(--mono);font-size:9.5px;color:#7dd3fc;">${primaryFormula}</span>
              </div>
              <div class="uv-cargo-item-sub">${sm.worldName || 'World'} · ${sm.locationTag || 'Surface'} · ${Math.round(Number(sm.tempK) || 288)} K</div>
              <div class="uv-cargo-item-actions">
                <a href="${matLabHref}" data-sibling-lab="1" target="_blank" rel="noopener" title="Load ${primaryFormula} into Material Physics Lab &amp; run full 6-tab Recursive Compound Backfeed">⚛️ Material Lab (${primaryFormula}) ↗</a>
                <a href="${dynamicsHref}" data-sibling-lab="1" target="_blank" rel="noopener" title="Simulate ${primaryFormula} rigid/SPH/thermal/chemical dynamics in ULG Material Dynamics">🧱 Dynamics ↗</a>
                <a href="./organic-lab.html" data-sibling-lab="1" target="_blank" rel="noopener">🧫 Organic Lab ↗</a>
                <button type="button" data-inspect-sample="${i}">🔬 L5 Lattice</button>
              </div>
            </div>`;
        }).join('');
        cargoSamplesEl.querySelectorAll('a[data-sibling-lab]').forEach((a) => {
          a.addEventListener('click', (ev) => {
            const href = a.getAttribute('href');
            if (href && exoBridge.openSiblingLab(href)) ev.preventDefault();
          });
        });
        cargoSamplesEl.querySelectorAll('[data-inspect-sample]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const idx = Number(btn.getAttribute('data-inspect-sample'));
            const sm = collectedMaterialSamples[idx];
            if (!sm) return;
            closeAllDrawers();
            await physics.applySampledMaterialToLattice(sm);
            if (physics.surfaceActive) physics.exitSurfaceView();
            await jumpToLevel(5, true);
          });
        });
      }
    }
    if (cargoResourcesEl) {
      const ks = kardashev.state || {};
      const silKg = Number(ks.silicatesKg) || 0;
      const metKg = Number(ks.metalsKg) || 0;
      const volKg = Number(ks.volatilesKg) || 0;
      const exoKg = Number(ks.exoticsKg) || 0;
      const kIdx = Number(ks.kardashevIndex ?? ks.kardashevK ?? 0.725);
      const tier = Number(ks.reactorTier) || 1;
      const dysonPct = (Number(ks.dysonCoveringFrac ?? ks.dysonTau) || 0) * 100;
      const nProbes = Math.max(Number(ks.totalProbeCount) || 0, ks.probes?.length || 0);
      cargoResourcesEl.innerHTML = `
        <div class="uv-cargo-res-cell"><span>Silicates</span><strong>${Math.round(silKg).toLocaleString()} kg</strong></div>
        <div class="uv-cargo-res-cell"><span>Fe-Ni Metals</span><strong>${Math.round(metKg).toLocaleString()} kg</strong></div>
        <div class="uv-cargo-res-cell"><span>Volatiles</span><strong>${Math.round(volKg).toLocaleString()} kg</strong></div>
        <div class="uv-cargo-res-cell"><span>Exotics / AM</span><strong>${exoKg.toFixed(1)} kg</strong></div>
        <div class="uv-cargo-res-cell"><span>Kardashev Index</span><strong>K ${kIdx.toFixed(2)} (Tier ${tier})</strong></div>
        <div class="uv-cargo-res-cell"><span>Dyson / Probes</span><strong>${dysonPct.toFixed(1)}% · ${Math.round(nProbes).toLocaleString()} 🤖</strong></div>
      `;
    }
  }
  function toggleDrawer(targetDrawer) {
    const entry = DECK_PANES.find((p) => p.el === targetDrawer);
    if (!entry) return;
    setCommandDeckTab(activeDeckTab === entry.id ? 'scan' : entry.id);
  }
  function closeAllDrawers() {
    setCommandDeckTab('scan', { autoExpand: false });
  }
  cargoBtn?.addEventListener('click', () => toggleDrawer(cargoDrawer));
  simBtn?.addEventListener('click', () => toggleDrawer(simDrawer));
  configBtn?.addEventListener('click', () => toggleDrawer(configDrawer));
  helpBtn?.addEventListener('click', () => toggleDrawer(helpDrawer));
  cargoProbeBtn?.addEventListener('click', () => {
    const cat = physics.getActiveSystemCatalog();
    syncKardashevSystemContext();
    kardashev.deployVonNeumannProbe({
      bodyId: cat[physics.focusedSolarBodyIndex]?.id || 'earth',
      systemKey: getActiveSystemKey(),
      starPosGal: physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1]
    });
    syncWeaponControlsUi();
    renderCargoInventory();
  });
  cargoDysonBtn?.addEventListener('click', () => {
    kardashev.addHarvest({ metals: 1200, silicates: 900, exotics: 12 });
    kardashev.step(1.5);
    syncWeaponControlsUi();
    renderCargoInventory();
  });
  for (const b of document.querySelectorAll('[data-close-drawer]')) {
    b.addEventListener('click', () => closeAllDrawers());
  }

  function openModal(title, sub, html) {
    closeAllDrawers();
    if (modalTitle) modalTitle.textContent = title;
    if (modalSub) modalSub.textContent = sub;
    if (modalContent) modalContent.innerHTML = html;
    modalBackdrop?.classList.add('open');
  }
  modalClose?.addEventListener('click', () => modalBackdrop?.classList.remove('open'));
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) modalBackdrop.classList.remove('open');
  });
  aboutScaleBtn?.addEventListener('click', () => {
    const sc = UNIVERSES_SCALES[currentLevel];
    openModal(`L${sc.level} · ${sc.name}`, `${sc.exponentLabel} · ${sc.engineSchema}`, buildAboutScaleHtml(sc));
  });
  infoQuickBtn?.addEventListener('click', () => {
    const sc = UNIVERSES_SCALES[currentLevel];
    openModal(`L${sc.level} · ${sc.name}`, `${sc.exponentLabel} · ${sc.engineSchema}`, buildAboutScaleHtml(sc));
  });
  aboutUlgBtn?.addEventListener('click', () => {
    openModal('About ULG Universes', 'Universal Law Graph · Continuous 40-OOM WebGPU Physics', buildAboutUlgUniversesHtml());
  });
  collapseBtn?.addEventListener('click', () => {
    const collapsed = inspectorEl?.classList.toggle('collapsed');
    if (collapseBtn) collapseBtn.textContent = collapsed ? '+' : '−';
  });

  function syncGenesisHud() {
    if (!genesisHudEl) return;
    const stage = physics.activeGenesisStage;
    const ev = physics.lastGenesisEvent;
    if (stage && !physics.surfaceActive) {
      wasGenesisStageActive = true;
      genesisHudEl.classList.add('active');
      genesisHudEl.classList.remove('toast');
      const pct = Math.round(Math.max(0, Math.min(1, stage.progress || 0)) * 100);
      const etaTag = (typeof stage.etaSec === 'number' && stage.etaSec > 1) ? ` · ~${stage.etaSec}s left` : '';
      if (genesisTitleEl) genesisTitleEl.textContent = `${stage.title} · ${pct}%${etaTag}`;
      if (genesisDetailEl) genesisDetailEl.textContent = `${stage.entityName} — ${stage.detail}`;
      if (genesisBarFillEl) genesisBarFillEl.style.width = `${Math.max(4, pct)}%`;
      if (genesisSkipBtn) genesisSkipBtn.textContent = stage.skipLabel || '⏩ Finish Now';
      return;
    }
    if (wasGenesisStageActive && !stage) {
      wasGenesisStageActive = false;
      selectDefaultTarget();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
    }
    const now = Date.now();
    const showToast = Boolean(
      ev
      && !physics.surfaceActive
      && (ev.kind === 'cache-hit' || ev.kind === 'genesis-complete')
      && (now - (ev.timestampMs || 0)) < 2800
    );
    if (showToast) {
      genesisHudEl.classList.remove('active');
      genesisHudEl.classList.add('toast');
      if (genesisTitleEl) {
        genesisTitleEl.textContent = ev.kind === 'cache-hit'
          ? `✅ Root Cache Hit · Instant Restore`
          : `✅ GPU Genesis Converged & Cached on Root`;
      }
      if (genesisDetailEl) {
        genesisDetailEl.textContent = ev.detail ? `${ev.label} — ${ev.detail}` : `${ev.label} (${ev.source || 'root-cache'})`;
      }
      lastGenesisToastTimestamp = ev.timestampMs || now;
    } else {
      genesisHudEl.classList.remove('active');
      genesisHudEl.classList.remove('toast');
    }
  }

  async function finalizeActiveGenesisUi() {
    if (!physics.activeGenesisStage) return null;
    const res = await physics.finalizeActiveGenesis();
    wasGenesisStageActive = false;
    if (res?.stage === 'l2-nebular-coalescence') {
      syncKardashevSystemContext();
    }
    if (currentLevel === 4 && !physics.surfaceActive) {
      const cat = physics.getActiveSystemCatalog();
      if (cat[physics.planetaryBodyIndex]) {
        orientCameraToSunlitPhase(physics.planetaryBodyIndex);
      }
    }
    selectDefaultTarget();
    syncScaleChrome();
    syncGenesisHud();
    updateInspectorCard();
    renderNow(performance.now());
    return res;
  }

  genesisSkipBtn?.addEventListener('click', () => {
    void finalizeActiveGenesisUi();
  });

  // ---- Background Pre-Warming of Active, Adjacent & Parent-Perspective Continuous Zoom Regimes ----
  async function warmVisibleLevels(spanLog10, { observeLive = false } = {}) {
    const isStar = isFocusedSolarBodyStar();
    const lvl = resolvePrimaryLevelFromSpan(spanLog10, {
      focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
      focusedBodyIsStar: isStar,
      focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
      galaxyBranch: physics.galaxyBranch
    });
    const toWarm = new Set([lvl]);
    // Keep parent-scale GPU simulations warm so every scale renders its REAL rescaled parent background!
    if (lvl === 1) toWarm.add(0);
    if (lvl === 2 || lvl === 3 || lvl === 4) toWarm.add(1);
    if (lvl === 6) toWarm.add(5);
    if (lvl === 7) toWarm.add(6);

    // Inverted First-Principles Rule: NEVER silently pre-compute deeper unsimulated macroscopic scales
    // (L1 Galaxy, L2 Star System, L4 Planet SPH) BEFORE the user actually enters that level!
    if (spanLog10 >= 20.5 && lvl >= 0) toWarm.add(0);
    if (spanLog10 >= 14.8 && spanLog10 <= 23.5 && lvl >= 1) toWarm.add(1);
    if (spanLog10 >= 6.5 && spanLog10 <= 18.2 && lvl >= 2) toWarm.add(2);
    if (spanLog10 >= 6.8 && spanLog10 <= 10.8 && isStar && lvl >= 3) toWarm.add(3);
    if (spanLog10 >= -6.2 && spanLog10 <= 9.2 && !isStar && lvl >= 4) toWarm.add(4);
    if (spanLog10 >= -10.0 && spanLog10 <= -4.5) toWarm.add(5);
    if (spanLog10 >= -13.5 && spanLog10 <= -8.4) toWarm.add(6);
    if (spanLog10 <= -11.5) toWarm.add(7);

    const prevNuc = physics.nuclearResult;
    for (const l of toWarm) {
      const liveForL = Boolean(observeLive && l === lvl && (l === 1 || l === 2 || l === 4));
      await physics.ensureLevelInitialized(l, { observeLive: liveForL });
    }
    if (physics.nuclearResult && physics.nuclearResult !== prevNuc && physics.nuclearResult.volumeData) {
      renderer.uploadNuclearVolume(physics.nuclearResult.volumeData);
    }
    syncGenesisHud();
  }

  function orientCameraToSunlitPhase(bodyIdx = physics.focusedSolarBodyIndex) {
    if (!physics.solarEngine || bodyIdx <= 0) return;
    const fSt = physics.solarEngine.getMassiveBodyState64(bodyIdx);
    const sSt = physics.solarEngine.getMassiveBodyState64(0);
    const dx = sSt.posAu[0] - fSt.posAu[0];
    const dz = sSt.posAu[2] - fSt.posAu[2];
    const sunYaw = Math.atan2(dx, dz);
    // Position observer at a dramatic ~52 deg gibbous phase angle (~72% sunlit oceans/storms + crisp terminator + ~28% nightside lightning & aurorae!)
    camState.yaw = sunYaw - 0.92;
    camState.pitch = 0.24;
  }

  function flyToLog10Span(targetSpan) {
    flyTargetLog10 = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, Number(targetSpan)));
    void warmVisibleLevels(flyTargetLog10);
  }

  async function jumpToLevel(lvl, instant = true) {
    const idx = Math.max(0, Math.min(7, Math.trunc(Number(lvl) || 0)));
    if (physics.surfaceActive) exitSurfaceViewUi();
    const cat = physics.getActiveSystemCatalog();
    if (idx === 3) physics.setFocusedSolarBody(0);
    else if (idx === 4 && (cat[physics.focusedSolarBodyIndex]?.isStar || physics.focusedSolarBodyIndex === 0)) {
      physics.setFocusedSolarBody(physics.getDefaultPlanetIndex(cat));
    }
    const focusedSpec = getFocusedSolarBodySpec();
    const targetSpan = (idx === 3 || idx === 4) && focusedSpec
      ? idealBodyFramingLog10Span(focusedSpec)
      : UNIVERSES_SCALES[idx].log10SpanM;
    if (!instant) {
      flyToLog10Span(targetSpan);
      return;
    }
    flyTargetLog10 = null;
    const prevL = currentLevel;
    log10ViewSpanM = mapLog10ScaleToInitialSpan(targetSpan);
    currentLevel = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
      focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
      focusedBodyIsStar: isFocusedSolarBodyStar(),
      focusedBodyRadiusKm: focusedSpec?.radiusKm,
      galaxyBranch: physics.galaxyBranch
    });
    if (currentLevel !== prevL) {
      pickedGpuMote = null;
      moteFocusLocked = false;
      camTarget = [0, 0, 0];
      if (prevL >= 2 && currentLevel <= 1) {
        handleLeaveStarSystem();
      }
    }
    await warmVisibleLevels(log10ViewSpanM);
    if (idx === 4) orientCameraToSunlitPhase(physics.focusedSolarBodyIndex);
    selectDefaultTarget();
    syncScaleChrome();
    updateInspectorCard();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
  }

  // ---- Scale-Specific Physics Controls inside Sim Drawer ----
  function renderScaleControls() {
    if (!scaleControlsEl) return;
    if (currentLevel === 0) {
      scaleControlsEl.innerHTML = `
        <div class="uv-row">
          <span>Cosmology Regime</span>
          <select id="uv-cosmo-mode">
            <option value="web" ${physics.cosmoMode === 'web' ? 'selected' : ''}>2LPT Cosmic Web (FLRW TreePM)</option>
            <option value="cmb" ${physics.cosmoMode === 'cmb' ? 'selected' : ''}>CMB Recombination (z=1100 BAO ΔT/T)</option>
            <option value="reionization" ${physics.cosmoMode === 'reionization' ? 'selected' : ''}>Cosmic Dawn Reionization Bubbles (z=10)</option>
            <option value="cluster-merger" ${physics.cosmoMode === 'cluster-merger' ? 'selected' : ''}>Bullet-Cluster Merger (X-Ray ICM + Lensing)</option>
          </select>
        </div>
        <div style="font-size:11px;color:var(--muted);line-height:1.35;">${
          physics.cosmoMode === 'cmb'
            ? 'Eisenstein–Hu BAO + Peebles Recombination surface at <code>z = 1100</code> (<code>T_CMB = 3,001 K</code>, <code>r_s ≈ 147 Mpc</code>).'
            : physics.cosmoMode === 'reionization'
              ? 'Pop III UV radiation percolating ionized <code>H II</code> bubbles through the neutral <code>z = 10</code> IGM.'
              : physics.cosmoMode === 'cluster-merger'
                ? 'Shock-heated X-ray ICM gas (magenta-gold) colliding behind collisionless dark-matter lensing halos (blue).'
                : `FLRW 3D-FFT TreePM running <code>${physics.quality.cosmoGridPerSide}³</code> particles on a <code>${physics.quality.cosmoFftN}³</code> periodic FFT mesh (${physics.cosmoTargets.filter((c) => c.gpuCoalescedHalo).length} live GPU-extracted halos).`
        }</div>
        <button id="uv-cosmo-bigbang-btn" class="uv-btn primary" type="button" style="justify-content:center;" title="Re-run FLRW cosmic expansion from early Big Bang perturbations to watch filaments &amp; galaxy halos coalesce">💥 Replay Big Bang Expansion (FLRW)</button>`;
      scaleControlsEl.querySelector('#uv-cosmo-mode')?.addEventListener('change', async (e) => {
        await physics.setCosmoMode(e.target.value);
        selectDefaultTarget();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-cosmo-bigbang-btn')?.addEventListener('click', async () => {
        bigBangFlash = 1.0;
        await physics.setCosmoMode('web');
        await physics.initCosmicWeb({ bigBang: true });
        selectDefaultTarget();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
    } else if (currentLevel === 1) {
      scaleControlsEl.innerHTML = `
        <div class="uv-row">
          <span>Morphology</span>
          <select id="uv-gal-preset-sel">
            <option value="disk" ${physics.galaxyPreset === 'disk' ? 'selected' : ''}>Grand-Design Spiral (Sc/Sb)</option>
            <option value="coalesce" ${physics.galaxyPreset === 'coalesce' ? 'selected' : ''}>Live GPU Halo Collapse &amp; Coalescence</option>
            <option value="barred" ${physics.galaxyPreset === 'barred' ? 'selected' : ''}>Barred Spiral (SBb · Secular m=2 Bar)</option>
            <option value="ring" ${physics.galaxyPreset === 'ring' ? 'selected' : ''}>Cartwheel Collisional Ring Galaxy</option>
            <option value="lenticular" ${physics.galaxyPreset === 'lenticular' ? 'selected' : ''}>Lenticular Disk (S0 · Sombrero)</option>
            <option value="irregular" ${physics.galaxyPreset === 'irregular' ? 'selected' : ''}>Starburst Irregular (Magellanic / M82)</option>
            <option value="open-cluster" ${physics.galaxyPreset === 'open-cluster' ? 'selected' : ''}>Open Cluster + Reflection Veil (M45)</option>
            <option value="binary" ${physics.galaxyPreset === 'binary' ? 'selected' : ''}>Interacting Major Merger Pair</option>
            <option value="sphere" ${physics.galaxyPreset === 'sphere' ? 'selected' : ''}>Giant Elliptical Spheroid</option>
            <option value="proto" ${physics.galaxyPreset === 'proto' ? 'selected' : ''}>High-z Clumpy Starburst Protogalaxy</option>
            <option value="dwarf-stream" ${physics.galaxyPreset === 'dwarf-stream' ? 'selected' : ''}>Tidally Disrupted Dwarf &amp; Halo Stream</option>
            <option value="globular" ${physics.galaxyPreset === 'globular' ? 'selected' : ''}>Core-Collapsed Globular Cluster</option>
          </select>
        </div>
        <button id="uv-gal-coalesce-btn" class="uv-btn primary" type="button" style="justify-content:center;" title="Collapse this cosmic-web dark-matter &amp; gas halo live on WebGPU to form a spinning galaxy">🌀 Form Galaxy (GPU Collapse)</button>
        <div class="uv-row">
          <span>Zoom Destination</span>
          <select id="uv-gal-branch">
            <option value="solar-system" ${physics.galaxyBranch === 'solar-system' ? 'selected' : ''}>Solar System (Orion Spur)</option>
            <option value="smbh-core" ${physics.galaxyBranch === 'smbh-core' ? 'selected' : ''}>Galactic Core SMBH (Sgr A*)</option>
          </select>
        </div>
        <div class="uv-row">
          <span>ISM Z/Z☉</span>
          <input id="uv-gal-z-slider" type="range" min="0.1" max="2.5" step="0.1" value="${physics.galaxyMetallicity.toFixed(1)}" />
          <span id="uv-gal-z-val" style="font-family:var(--mono);font-size:11px;">${physics.galaxyMetallicity.toFixed(1)}</span>
        </div>
        <div class="uv-row" title="Seed field B₀ for the live GPU 24³ 3D α–ω galactic dynamo (0 = strictly zero B-field!)">
          <span>Dynamo B₀</span>
          <input id="uv-gal-b0-slider" type="range" min="0.0" max="0.8" step="0.05" value="${physics.galacticB0.toFixed(2)}" />
          <span id="uv-gal-b0-val" style="font-family:var(--mono);font-size:11px;">${physics.galacticB0.toFixed(2)}</span>
        </div>
        <label class="uv-row" title="Overlay 3D emergent α–Ω MHD magnetic field lines traced through the live GPU B(x,y,z) grid">
          <span>Show B-Field Lines</span>
          <input id="uv-gal-bfield-toggle" type="checkbox" ${physics.showGalacticBField ? 'checked' : ''} />
        </label>`;
      scaleControlsEl.querySelector('#uv-gal-preset-sel')?.addEventListener('change', async (e) => {
        await physics.initGalaxy({ preset: e.target.value });
        pickedGpuMote = null;
        moteFocusLocked = false;
        selectDefaultTarget();
        renderScaleControls();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-gal-coalesce-btn')?.addEventListener('click', async () => {
        await physics.triggerGalaxyCoalescence();
        pickedGpuMote = null;
        moteFocusLocked = false;
        selectDefaultTarget();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-gal-branch')?.addEventListener('change', (e) => {
        const br = e.target.value;
        physics.setGalaxyBranch(br, br === 'smbh-core' ? [0, 0, 0] : [4.8, 0.04, 2.1]);
        void warmVisibleLevels(log10ViewSpanM);
      });
      scaleControlsEl.querySelector('#uv-gal-z-slider')?.addEventListener('input', async (e) => {
        const zMet = Number(e.target.value);
        const vEl = scaleControlsEl.querySelector('#uv-gal-z-val');
        if (vEl) vEl.textContent = zMet.toFixed(1);
        await physics.initGalaxy({ preset: physics.galaxyPreset, metallicity: zMet });
      });
      scaleControlsEl.querySelector('#uv-gal-b0-slider')?.addEventListener('change', async (e) => {
        const b0 = Number(e.target.value);
        const vEl = scaleControlsEl.querySelector('#uv-gal-b0-val');
        if (vEl) vEl.textContent = b0.toFixed(2);
        await physics.setGalacticB0(b0);
        updateInspectorCard();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-gal-bfield-toggle')?.addEventListener('change', (e) => {
        physics.setShowGalacticBField(e.target.checked);
        renderNow(performance.now());
      });
    } else if (currentLevel === 2) {
      if (physics.galaxyBranch === 'smbh-core') {
        scaleControlsEl.innerHTML = `
          <div style="font-size:11.5px;color:var(--muted);line-height:1.4;">Live GPU N-body hypervelocity S-stars orbiting a <code>4.3×10⁶ M☉</code> Kerr-Schwarzschild SMBH with Doppler-beamed accretion disk &amp; WGSL gravitational lensing.</div>
          <button id="uv-switch-solar-btn" class="uv-btn subtle" type="button" style="justify-content:center;">Switch to Solar System</button>`;
        scaleControlsEl.querySelector('#uv-switch-solar-btn')?.addEventListener('click', async () => {
          physics.setGalaxyBranch('solar-system', [4.8, 0.04, 2.1]);
          await physics.ensureLevelInitialized(2);
          renderScaleControls();
        });
      } else {
        scaleControlsEl.innerHTML = `
          <div class="uv-row">
            <span>System Regime</span>
            <select id="uv-solar-mode-sel">
              <optgroup label="Planetary &amp; Small-Body Systems">
                <option value="nbody" ${physics.solarMode === 'nbody' ? 'selected' : ''}>Real-Scale Solar System (f32x2 N-Body)</option>
                <option value="formation" ${physics.solarMode === 'formation' ? 'selected' : ''}>Protoplanetary Accretion Disk &amp; Snow Line</option>
                <option value="roche-rings" ${physics.solarMode === 'roche-rings' ? 'selected' : ''}>Roche-Limit Ring Disruption &amp; Shepherd Moon</option>
                <option value="giant-impact" ${physics.solarMode === 'giant-impact' ? 'selected' : ''}>Giant Moon-Forming Impact (Hadean Disk)</option>
                <option value="comet-tails" ${physics.solarMode === 'comet-tails' ? 'selected' : ''}>Active Dual-Tail Comet (Dust + CO⁺ Ion)</option>
                <option value="hot-jupiter" ${physics.solarMode === 'hot-jupiter' ? 'selected' : ''}>Hot Jupiter XUV Photoevaporation Tail</option>
                <option value="red-giant" ${physics.solarMode === 'red-giant' ? 'selected' : ''}>Red-Giant Engulfment (+5 Gyr RGB)</option>
              </optgroup>
              <optgroup label="Relativistic &amp; High-Energy Systems">
                <option value="quasar-jet" ${physics.solarMode === 'quasar-jet' ? 'selected' : ''}>Quasar / Blazar Kerr BZ Relativistic Jets</option>
                <option value="tde" ${physics.solarMode === 'tde' ? 'selected' : ''}>Tidal Disruption Event (TDE · Star Spaghettified by SMBH)</option>
                <option value="xray-binary" ${physics.solarMode === 'xray-binary' ? 'selected' : ''}>X-Ray Binary (Roche L1 Overflow onto BH)</option>
                <option value="bns-kilonova" ${physics.solarMode === 'bns-kilonova' ? 'selected' : ''}>BNS GW Merger &amp; r-Process Kilonova</option>
                <option value="type-ia" ${physics.solarMode === 'type-ia' ? 'selected' : ''}>Type Ia White-Dwarf Detonation (M_Ch)</option>
                <option value="bbh-merger" ${physics.solarMode === 'bbh-merger' ? 'selected' : ''}>Binary Black Hole 2.5PN GW Inspiral</option>
              </optgroup>
            </select>
          </div>
          ${physics.solarMode === 'formation' ? `
            <label class="uv-row" title="Toggle sub-Keplerian Epstein/Stokes gas drag &amp; streaming instability">
              <span>Gas Drag &amp; Drift</span>
              <input id="uv-disk-drag" type="checkbox" ${physics.protoplanetaryGasDrag ? 'checked' : ''} />
            </label>
            <button id="uv-crystallize-disk-btn" class="uv-btn primary" type="button" style="justify-content:center;" title="Crystallize the live GPU-coalesced nebular disk peaks directly into orbiting N-body planets, asteroid belts &amp; comets">⏩ Crystallize Into N-Body Orbits</button>
            <div style="font-size:11px;color:var(--muted);line-height:1.35;">Live GPU whole-system nebular coalescence condensing Fe, SiO₂, C, H₂O &amp; CO/CH₄ across the <code>${(physics.nebularCoalescenceSession?.snowLineAu || physics.protoplanetarySession?.snowLineAu || 2.71).toFixed(2)} AU</code> snow line.</div>
          ` : physics.solarMode === 'quasar-jet' ? `
            <div class="uv-row" title="Dimensionless Kerr spin parameter a* (0 = Schwarzschild, no BZ jet; 0.94 = blazing Blazar jet!)">
              <span>Kerr Spin a*</span>
              <input id="uv-kerr-spin" type="range" min="0.0" max="0.98" step="0.02" value="${physics.kerrSpinA.toFixed(2)}" />
              <span id="uv-kerr-spin-val" style="font-family:var(--mono);font-size:11px;">${physics.kerrSpinA.toFixed(2)}</span>
            </div>
            <div style="font-size:11px;color:var(--muted);line-height:1.35;">Blandford–Znajek power <code>P_BZ ∝ Φ_B² Ω_H²</code>. Drag camera near the jet axis to watch relativistic Doppler beaming turn the Quasar into a blazing Blazar!</div>
          ` : physics.solarMode === 'nbody' ? (() => {
            const cat = physics.getActiveSystemCatalog();
            const cSys = physics.activeCausalSystem;
            const neb = cSys?.starSystem?.nebulaEnv;
            const fronts = cSys?.condensationFrontsAu;
            const archLbl = physics.useSolReference
              ? 'Sol Reference (G2V · 8 Planets)'
              : `${cSys?.systemName || 'System'} · ${cSys?.architecture || 'single'} (${cSys?.starCount || 1}★, ${cSys?.planetCount || 0} worlds${cSys?.gpuCoalesced ? ' · GPU Coalesced' : ''})`;
            return `
            <div style="font-size:10.5px;color:#cbd5e1;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.25);border-radius:6px;padding:6px 7px;line-height:1.35;">
              <div><strong>${archLbl}</strong></div>
              ${!physics.useSolReference && neb ? `<div style="color:var(--muted);margin-top:2px;">Nebula: <code>${neb.nebulaSummary}</code> · Snow <code>${fronts?.rSnowLineAu} AU</code> · HZ <code>${fronts?.rHzInnerAu}–${fronts?.rHzOuterAu} AU</code></div>` : `<div style="color:var(--muted);margin-top:2px;">Reference J2000 Solar System (exact astronomical radii: Earth = 0.00916 R☉).</div>`}
            </div>
            <div class="uv-seg-group">
              <button id="uv-sample-star-btn" class="uv-seg-btn" type="button" title="Sample a new star from the live galaxy and coalesce its whole planetary system on WebGPU">🎲 New Star</button>
              <button id="uv-replay-nebula-btn" class="uv-seg-btn" type="button" title="Watch this star system coalesce live from a rotating multi-species GPU nebular disk">🌌 Nebular Birth</button>
              <button id="uv-toggle-sol-btn" class="uv-seg-btn ${physics.useSolReference ? 'active' : ''}" type="button" title="Toggle between Causal GPU Nebular Coalescence and Sol Reference">${physics.useSolReference ? '🌌 Causal' : '☀ Sol'}</button>
            </div>
            <div class="uv-row">
              <span>Focus World</span>
              <select id="uv-solar-focus">${cat.map((b, i) => (
                `<option value="${i}" ${i === physics.focusedSolarBodyIndex ? 'selected' : ''}>${b.name}</option>`
              )).join('')}</select>
            </div>`;
          })() : `<div style="font-size:11px;color:var(--muted);line-height:1.35;">Active ULG general-law regime running live on WebGPU — drag to orbit, inspect live telemetry &amp; plots on the right.</div>`}`;
        scaleControlsEl.querySelector('#uv-solar-mode-sel')?.addEventListener('change', async (e) => {
          await physics.setSolarMode(e.target.value);
          selectDefaultTarget();
          renderScaleControls();
          updateInspectorCard();
          renderNow(performance.now());
        });
        scaleControlsEl.querySelector('#uv-sample-star-btn')?.addEventListener('click', async () => {
          await physics.sampleNewGalacticSector({ observeLive: true });
          selectDefaultTarget();
          syncScaleChrome();
          syncGenesisHud();
          updateInspectorCard();
          renderNow(performance.now());
        });
        scaleControlsEl.querySelector('#uv-toggle-sol-btn')?.addEventListener('click', async () => {
          await physics.setUseSolReference(!physics.useSolReference);
          selectDefaultTarget();
          syncScaleChrome();
          updateInspectorCard();
          renderNow(performance.now());
        });
        scaleControlsEl.querySelector('#uv-replay-nebula-btn')?.addEventListener('click', async () => {
          await physics.setSolarMode('formation');
          selectDefaultTarget();
          renderScaleControls();
          updateInspectorCard();
          renderNow(performance.now());
        });
        scaleControlsEl.querySelector('#uv-crystallize-disk-btn')?.addEventListener('click', async () => {
          await physics.crystallizeCoalescedSystem();
          selectDefaultTarget();
          syncScaleChrome();
          syncGenesisHud();
          updateInspectorCard();
          renderNow(performance.now());
        });
        scaleControlsEl.querySelector('#uv-disk-drag')?.addEventListener('change', (e) => {
          physics.setProtoplanetaryGasDrag(e.target.checked);
          physics.nebularCoalescenceSession?.setEnableGasDrag?.(e.target.checked);
        });
        scaleControlsEl.querySelector('#uv-kerr-spin')?.addEventListener('change', async (e) => {
          const v = Number(e.target.value);
          const lbl = scaleControlsEl.querySelector('#uv-kerr-spin-val');
          if (lbl) lbl.textContent = v.toFixed(2);
          await physics.setKerrSpinA(v);
          updateInspectorCard();
          renderNow(performance.now());
        });
        scaleControlsEl.querySelector('#uv-solar-focus')?.addEventListener('change', async (e) => {
          const idx = Number(e.target.value);
          const cat = physics.getActiveSystemCatalog();
          physics.setFocusedSolarBody(idx);
          selectedTargetId = cat[idx]?.id || null;
          updateInspectorCard();
          renderNow(performance.now());
        });
      }
    } else if (currentLevel === 3) {
      scaleControlsEl.innerHTML = `
        <div class="uv-row">
          <span>Stellar / Remnant Regime</span>
          <select id="uv-stellar-mode-sel">
            <option value="fusion" ${physics.stellarMode === 'fusion' ? 'selected' : ''}>3D MLS-MPM Thermonuclear Fusion Star (pp/CNO/3α)</option>
            <option value="nebular-mhd" ${physics.stellarMode === 'nebular-mhd' ? 'selected' : ''}>3D Resistive MHD Nebular Collapse &amp; Jets</option>
            <option value="h2-pillars" ${physics.stellarMode === 'h2-pillars' ? 'selected' : ''}>H II Star-Forming Pillars (M16 · Optical vs JWST IR)</option>
            <option value="planetary-nebula" ${physics.stellarMode === 'planetary-nebula' ? 'selected' : ''}>Planetary Nebula &amp; Hot White Dwarf</option>
            <option value="snr-pwn" ${physics.stellarMode === 'snr-pwn' ? 'selected' : ''}>Supernova Remnant / Crab PWN (M1)</option>
            <option value="reflection-nebula" ${physics.stellarMode === 'reflection-nebula' ? 'selected' : ''}>Reflection Nebula (M45 Pleiades / Iris Dust Veil)</option>
            <option value="wr-bubble" ${physics.stellarMode === 'wr-bubble' ? 'selected' : ''}>Wolf–Rayet / Eta Carinae Bipolar Homunculus</option>
            <option value="pulsar" ${physics.stellarMode === 'pulsar' ? 'selected' : ''}>Millisecond Pulsar (Lighthouse Dipole)</option>
            <option value="magnetar" ${physics.stellarMode === 'magnetar' ? 'selected' : ''}>Magnetar Giant Flare (Hall Crust Yield)</option>
            <option value="white-dwarf-tov" ${physics.stellarMode === 'white-dwarf-tov' ? 'selected' : ''}>White Dwarf / NS / BH (GR TOV EOS)</option>
            <option value="black-hole" ${physics.stellarMode === 'black-hole' ? 'selected' : ''}>Kerr Stellar-Mass Black Hole &amp; Relativistic Jet</option>
          </select>
        </div>
        ${physics.stellarMode === 'nebular-mhd' ? `
          <div class="uv-row" title="Initial poloidal magnetic field B₀ threading the rotating molecular cloud (0 = hydro-only, no jets!)">
            <span>Magnetic B₀</span>
            <input id="uv-neb-b0" type="range" min="0.0" max="1.2" step="0.05" value="${physics.nebulaB0.toFixed(2)}" />
            <span id="uv-neb-b0-val" style="font-family:var(--mono);font-size:11px;">${physics.nebulaB0.toFixed(2)}</span>
          </div>
          <div style="font-size:11px;color:var(--muted);line-height:1.35;">3D self-gravitating resistive MHD winding helical B-towers &amp; launching magnetocentrifugal J×B jets.</div>
        ` : physics.stellarMode === 'fusion' ? (() => {
          const stTel = physics.stellarTelemetry;
          const genLbl = stTel?.generationLabel || physics.stellarEngine?.generationLabel || '3rd-Gen Pop I';
          const domCh = stTel?.dominantChannel || 'pp-chain (4 ¹H → ⁴He)';
          const xH = ((stTel?.meanXH ?? 0.72) * 100).toFixed(1);
          const xHe = ((stTel?.meanXHe ?? 0.26) * 100).toFixed(1);
          const xCno = ((stTel?.meanXCNO ?? 0) * 100).toFixed(3);
          const xAFe = ((stTel?.meanXAlphaFe ?? 0) * 100).toFixed(3);
          const dZ = ((stTel?.synthesizedMetalsDelta ?? 0) * 100).toFixed(4);
          const stN = (physics.stellarEngine?.count || 0).toLocaleString();
          const stG = physics.stellarEngine?.gridN || 24;
          const nextGenNum = Math.min(3, (stTel?.generation ?? physics.stellarEngine?.generation ?? 3) + 1);
          const nextGenLabel = nextGenNum === 2 ? '2nd-Gen Pop II' : '3rd-Gen Pop I';
          return `
          <div class="uv-seg-group" style="flex-wrap:wrap;">
            <button class="uv-seg-btn ${physics.stellarPreset === 'pop3-first-gen' ? 'active' : ''}" data-st-preset="pop3-first-gen" type="button" title="1st-Generation Pop III primordial zero-metal star (65 M☉, Z=0): ignites 3α→¹²C first, then self-catalyzes CNO!">✨ 1st-Gen Pop III (Z=0)</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'pop2-second-gen' ? 'active' : ''}" data-st-preset="pop2-second-gen" type="button" title="2nd-Generation Pop II α-enhanced halo star (4.5 M☉, [Fe/H]=-2.1) born from Pop III supernova ejecta">⭐ 2nd-Gen Pop II (α-rich)</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'main-sequence-star' ? 'active' : ''}" data-st-preset="main-sequence-star" type="button">G2V Sun</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'blue-supergiant' ? 'active' : ''}" data-st-preset="blue-supergiant" type="button">O/B Blue</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'red-supergiant' ? 'active' : ''}" data-st-preset="red-supergiant" type="button">Betelgeuse</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'agb-carbon' ? 'active' : ''}" data-st-preset="agb-carbon" type="button">AGB Carbon</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'brown-dwarf' ? 'active' : ''}" data-st-preset="brown-dwarf" type="button">Brown Dwarf</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'solar-nebula' ? 'active' : ''}" data-st-preset="solar-nebula" type="button">Nebula</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'massive-supernova' ? 'active' : ''}" data-st-preset="massive-supernova" type="button">18 M☉ SN</button>
            <button class="uv-seg-btn ${physics.stellarPreset === 'binary-nursery' ? 'active' : ''}" data-st-preset="binary-nursery" type="button">Binary</button>
          </div>
          <div style="font-size:10.5px;color:#fde68a;background:rgba(245,158,11,0.09);border:1px solid rgba(245,158,11,0.28);border-radius:6px;padding:6px 8px;line-height:1.4;">
            <strong>${genLbl}</strong> · <code>${stN}</code> parcels · <code>${stG}³</code> MLS-MPM + <strong>SS Multipole</strong><br/>
            Dominant Core Burn: <strong>${domCh}</strong><br/>
            H <code>${xH}%</code> · He <code>${xHe}%</code> · CNO <code>${xCno}%</code> · α/Fe <code>${xAFe}%</code> (ΔZ <code>+${dZ}%</code>)
          </div>
          <button id="uv-st-supernova-seed-btn" class="uv-btn subtle" type="button" style="justify-content:center;" title="Detonate this core and launch live L2 GPU Nebular Coalescence seeded from its REAL GPU-fused CNO &amp; α/Fe metals">💥 Detonate Core → Seed ${nextGenLabel} Nebula</button>
          <div class="uv-row">
            <span>Burn Accel</span>
            <input id="uv-st-accel" type="range" min="0.5" max="6.0" step="0.25" value="${physics.stellarTimeAccel}" />
            <span id="uv-st-accel-val" style="font-family:var(--mono);font-size:11px;">${physics.stellarTimeAccel.toFixed(1)}×</span>
          </div>
          <div class="uv-row" title="Seed B₀ for the live GPU 24³ 3D stellar convective dynamo (0 = zero coronal B-field!)">
            <span>Dynamo B₀</span>
            <input id="uv-st-b0" type="range" min="0.0" max="0.9" step="0.05" value="${physics.stellarB0.toFixed(2)}" />
            <span id="uv-st-b0-val" style="font-family:var(--mono);font-size:11px;">${physics.stellarB0.toFixed(2)}</span>
          </div>
          <label class="uv-row" title="Slice an octant out of the opaque photosphere to inspect live interior convective layers &amp; nuclear fusion heart (or switch EM Sensor to X-Ray/Gamma!)">
            <span>3D Core Cutaway (Optical)</span>
            <input id="uv-st-cutaway-toggle" type="checkbox" ${physics.stellarCutaway ? 'checked' : ''} />
          </label>`;
        })() : `<div style="font-size:11px;color:var(--muted);line-height:1.35;">Live first-principles GPU regime from ULG’s Universal Law Graph — inspect spectra, TOV M(R), or flare light curve on the right.</div>`}`;
      scaleControlsEl.querySelector('#uv-stellar-mode-sel')?.addEventListener('change', async (e) => {
        await physics.setStellarMode(e.target.value);
        pickedGpuMote = null;
        moteFocusLocked = false;
        selectDefaultTarget();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-neb-b0')?.addEventListener('change', async (e) => {
        const v = Number(e.target.value);
        const lbl = scaleControlsEl.querySelector('#uv-neb-b0-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        await physics.setNebulaB0(v);
      });
      for (const b of scaleControlsEl.querySelectorAll('[data-st-preset]')) {
        b.addEventListener('click', async () => {
          userExplicitStellarOverride = true;
          await physics.setStellarMode('fusion');
          await physics.initStellarCore({ preset: b.dataset.stPreset });
          pickedGpuMote = null;
          moteFocusLocked = false;
          renderScaleControls();
          updateInspectorCard();
          renderNow(performance.now());
        });
      }
      scaleControlsEl.querySelector('#uv-st-supernova-seed-btn')?.addEventListener('click', async () => {
        userExplicitStellarOverride = false;
        await physics.detonateCoreSeedNextGeneration();
        pickedGpuMote = null;
        moteFocusLocked = false;
        flyToLog10Span(12.8);
        selectDefaultTarget();
        syncGenesisHud();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-st-accel')?.addEventListener('input', (e) => {
        physics.setStellarTimeAccel(Number(e.target.value));
        const v = scaleControlsEl.querySelector('#uv-st-accel-val');
        if (v) v.textContent = `${physics.stellarTimeAccel.toFixed(1)}×`;
      });
      scaleControlsEl.querySelector('#uv-st-b0')?.addEventListener('change', async (e) => {
        const v = Number(e.target.value);
        const lbl = scaleControlsEl.querySelector('#uv-st-b0-val');
        if (lbl) lbl.textContent = v.toFixed(2);
        await physics.setStellarB0(v);
        updateInspectorCard();
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-st-cutaway-toggle')?.addEventListener('change', (e) => {
        physics.setStellarCutaway(e.target.checked);
        updateInspectorCard();
        renderNow(performance.now());
      });
    } else if (currentLevel === 4) {
      const atmoAct = physics.planetaryAtmoState?.activation;
      scaleControlsEl.innerHTML = `
        <div class="uv-row">
          <span>Planetary Regime</span>
          <select id="uv-planetary-mode-sel">
            <option value="standard" ${physics.planetaryMode === 'standard' ? 'selected' : ''}>Solar System Worlds (Live Baroclinic + EM)</option>
            <option value="magma-ocean" ${physics.planetaryMode === 'magma-ocean' ? 'selected' : ''}>Hadean Magma Ocean (Molten Crust)</option>
            <option value="cryo-plumes" ${physics.planetaryMode === 'cryo-plumes' ? 'selected' : ''}>Cryovolcanic Icy Moon (Tidal Plumes)</option>
            <option value="eyeball-locked" ${physics.planetaryMode === 'eyeball-locked' ? 'selected' : ''}>Tidally Locked Eyeball Exoplanet</option>
            <option value="rogue" ${physics.planetaryMode === 'rogue' ? 'selected' : ''}>Rogue Free-Floating Dark World</option>
          </select>
        </div>
        <div class="uv-row">
          <span>World</span>
          <select id="uv-planet-sel">${physics.getActiveSystemCatalog().map((b, i) => (
            b.isStar || i === 0 ? '' : `<option value="${i}" ${i === physics.planetaryBodyIndex ? 'selected' : ''}>${b.name} (${b.radiusKm.toLocaleString()} km)</option>`
          )).join('')}</select>
        </div>
        <label class="uv-row" title="Toggle non-inductive triboelectric dust/cloud charging &amp; GPU Poisson Paschen lightning breakdown">
          <span>Triboelectric Lightning</span>
          <input id="uv-tribo-toggle" type="checkbox" ${physics.planetaryTriboelectric ? 'checked' : ''} ${atmoAct?.triboelectricActive ? '' : 'disabled'} />
        </label>
        <label class="uv-row" title="Slice an octant out of the planet to inspect the live GPU Polytope Atlas hydrostatic core &amp; SPH mantle plumes">
          <span>3D Interior Cutaway</span>
          <input id="uv-cutaway-toggle" type="checkbox" ${physics.planetaryCutaway ? 'checked' : ''} />
        </label>
        ${physics.planetaryGenesisSphSession ? (() => {
          const st = physics.planetaryGenesisSphTelemetry;
          const diffIdx = st ? Number(st.differentiationIndex || 0).toFixed(2) : '—';
          const mobPct = Math.round((physics.planetaryGenesisSphSession.genesisParams?.tectonicMobility || 0) * 100);
          const dynE = physics.planetaryDynamoTelemetry?.magneticEnergy;
          const dipUt = (physics.planetaryAtmoSession ? physics.planetaryAtmoTelemetry?.dipoleFieldMicroT : null)
            ?? ((Number(physics.planetaryAtmoState?.dynamo?.bEquatorialT) || 0) * 1e6);
          const dynTxt = Number.isFinite(dynE) && dynE > 1e-4
            ? ` · Geodynamo E_B <code>${dynE.toFixed(2)}</code> (${dipUt > 0.1 ? `${Math.round(dipUt)} µT` : 'active'})`
            : ' · Geodynamo <code>0 µT (quiescent)</code>';
          return `
        <label class="uv-row" title="Step 3D multi-material GPU SPH differentiation, mantle convection &amp; continental drift in real time">
          <span>Live Geologic Time (SPH)</span>
          <input id="uv-sph-live-toggle" type="checkbox" ${physics.planetaryGenesisLiveForm ? 'checked' : ''} />
        </label>
        <button id="uv-sph-replay-btn" class="uv-btn subtle" type="button" style="justify-content:center;" title="Reset to protoplanet and watch live 3D GPU SPH core sinking, mantle plumes, continental rafting &amp; impact cratering">🪐 Form / Evolve Planet (3D SPH)</button>
        <div style="font-size:10.5px;color:#a7f3d0;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:6px;padding:5px 7px;line-height:1.35;">
          <strong>Continuous 3D GPU SPH + SS Multipole</strong> · Diff <code>${diffIdx}</code> · Mobility <code>${mobPct}%</code> · <code>${physics.planetaryGenesisSphSession.parcelCount.toLocaleString()}</code> parcels · <code>${physics.planetaryGenesisSphSession.gridN}³</code>${dynTxt}
        </div>`;
        })() : ''}
        <button id="uv-land-surface-btn" class="uv-btn primary" type="button" style="justify-content:center;" title="Land on the live GPU planetary surface with a 6-Wheel Jump-Rocket Rover and Coaxial Atmospheric Drone (Shortcut: L)">${physics.surfaceActive ? '🚀 Launch Back to Orbit (Esc)' : '🚙 Land on Surface (Rover + Drone)'}</button>
        <div style="font-size:10.5px;color:var(--muted);line-height:1.35;">Dynamic Law Graph: <code>${physics.surfaceActive ? 'planetary-surface-vehicles · ' : ''}${atmoAct?.anyActive ? atmoAct.activeLaws.join(' · ') : 'Vacuum body — atmospheric &amp; EM laws dormant (0 dispatches)'}</code></div>`;
      scaleControlsEl.querySelector('#uv-planetary-mode-sel')?.addEventListener('change', async (e) => {
        await physics.setPlanetaryMode(e.target.value);
        if (physics.surfaceActive) {
          await enterSurfaceViewUi({ bodyIndex: physics.planetaryBodyIndex });
        } else {
          selectDefaultTarget();
          renderScaleControls();
          updateInspectorCard();
          renderNow(performance.now());
        }
      });
      scaleControlsEl.querySelector('#uv-planet-sel')?.addEventListener('change', async (e) => {
        const idx = Number(e.target.value);
        physics.setFocusedSolarBody(idx);
        await physics.initPlanetaryInterior({ bodyIndex: idx, observeLive: !physics.surfaceActive });
        if (physics.surfaceActive) {
          await enterSurfaceViewUi({ bodyIndex: idx });
        } else {
          const cat = physics.getActiveSystemCatalog();
          log10ViewSpanM = idealPlanetaryFramingLog10Span(cat[idx]);
          orientCameraToSunlitPhase(idx);
          selectDefaultTarget();
          syncScaleChrome();
          syncGenesisHud();
        }
      });
      scaleControlsEl.querySelector('#uv-land-surface-btn')?.addEventListener('click', async () => {
        if (physics.surfaceActive) exitSurfaceViewUi();
        else await enterSurfaceViewUi({ bodyIndex: physics.planetaryBodyIndex });
      });
      scaleControlsEl.querySelector('#uv-tribo-toggle')?.addEventListener('change', (e) => {
        physics.setPlanetaryTriboelectric(e.target.checked);
      });
      scaleControlsEl.querySelector('#uv-cutaway-toggle')?.addEventListener('change', (e) => {
        physics.setPlanetaryCutaway(e.target.checked);
      });
      scaleControlsEl.querySelector('#uv-sph-live-toggle')?.addEventListener('change', (e) => {
        physics.setPlanetaryGenesisLiveForm(e.target.checked);
        renderNow(performance.now());
      });
      scaleControlsEl.querySelector('#uv-sph-replay-btn')?.addEventListener('click', async () => {
        await physics.triggerPlanetSphGenesisReplay();
        renderScaleControls();
        updateInspectorCard();
        renderNow(performance.now());
      });
    } else if (currentLevel === 5) {
      scaleControlsEl.innerHTML = `
        <div class="uv-row">
          <span>Element</span>
          <select id="uv-md-el-sel">${UNIVERSES_ELEMENT_CHOICES.map((e) => (
            `<option value="${e.Z}" ${e.Z === physics.mdElementZ ? 'selected' : ''}>${e.sym} · ${e.name}</option>`
          )).join('')}</select>
        </div>
        <div class="uv-seg-group">
          <button class="uv-seg-btn ${physics.mdPhasePreset === 'solid' ? 'active' : ''}" data-md-phase="solid" type="button">Solid</button>
          <button class="uv-seg-btn ${physics.mdPhasePreset === 'melt' ? 'active' : ''}" data-md-phase="melt" type="button">Melt</button>
          <button class="uv-seg-btn ${physics.mdPhasePreset === 'vapor' ? 'active' : ''}" data-md-phase="vapor" type="button">Vapor</button>
        </div>
        <div class="uv-row">
          <span>Temp (K)</span>
          <input id="uv-md-temp" type="range" min="40" max="6000" step="20" value="${Math.min(6000, physics.mdTempK)}" />
          <span id="uv-md-temp-val" style="font-family:var(--mono);font-size:11px;">${physics.mdTempK} K</span>
        </div>
        <label class="uv-row" title="Toggle live downward GPU gravity inside the MD chamber">
          <span>MD Gravity</span>
          <input id="uv-md-grav" type="checkbox" ${physics.mdGravity ? 'checked' : ''} />
        </label>`;
      scaleControlsEl.querySelector('#uv-md-el-sel')?.addEventListener('change', async (e) => {
        await physics.initMolecularDynamics({ Z: Number(e.target.value), phasePreset: 'solid' });
        selectDefaultTarget();
        renderScaleControls();
      });
      for (const b of scaleControlsEl.querySelectorAll('[data-md-phase]')) {
        b.addEventListener('click', async () => {
          await physics.initMolecularDynamics({ Z: physics.mdElementZ, phasePreset: b.dataset.mdPhase });
          renderScaleControls();
        });
      }
      scaleControlsEl.querySelector('#uv-md-temp')?.addEventListener('input', (e) => {
        physics.setMdTemp(Number(e.target.value));
        const v = scaleControlsEl.querySelector('#uv-md-temp-val');
        if (v) v.textContent = `${physics.mdTempK} K`;
      });
      scaleControlsEl.querySelector('#uv-md-grav')?.addEventListener('change', (e) => {
        physics.setMdGravity(e.target.checked);
      });
    } else if (currentLevel === 6) {
      scaleControlsEl.innerHTML = `
        <div class="uv-seg-group">
          <button class="uv-seg-btn ${physics.quantumMode === 'atom' ? 'active' : ''}" data-qm-mode="atom" type="button">Atom (Dirac-KS)</button>
          <button class="uv-seg-btn ${physics.quantumMode === 'molecule' ? 'active' : ''}" data-qm-mode="molecule" type="button">Molecule (RHF)</button>
        </div>
        ${physics.quantumMode === 'atom' ? `
          <div class="uv-row">
            <span>Element</span>
            <select id="uv-qm-el-sel">${UNIVERSES_ELEMENT_CHOICES.map((e) => (
              `<option value="${e.Z}" ${e.Z === physics.quantumZ ? 'selected' : ''}>${e.sym} (Z=${e.Z})</option>`
            )).join('')}</select>
          </div>
          <div class="uv-row">
            <span>Orbital n/l</span>
            <select id="uv-qm-n">${[1, 2, 3, 4, 5, 6].map((v) => `<option value="${v}" ${v === physics.quantumN ? 'selected' : ''}>n=${v}</option>`).join('')}</select>
            <select id="uv-qm-l">${[0, 1, 2, 3].filter((v) => v < physics.quantumN).map((v) => `<option value="${v}" ${v === physics.quantumL ? 'selected' : ''}>${['s', 'p', 'd', 'f'][v]}</option>`).join('')}</select>
          </div>
          <label class="uv-row">
            <span>Relativistic Dirac–KS</span>
            <input id="uv-qm-rel" type="checkbox" ${physics.quantumRelativistic ? 'checked' : ''} />
          </label>
        ` : `
          <div class="uv-seg-group">
            ${Object.keys(physics.MOLECULE_SPECS).map((k) => (
              `<button class="uv-seg-btn ${physics.quantumMoleculeKey === k ? 'active' : ''}" data-mol-key="${k}" type="button">${physics.MOLECULE_SPECS[k].formula}</button>`
            )).join('')}
          </div>
        `}`;
      for (const b of scaleControlsEl.querySelectorAll('[data-qm-mode]')) {
        b.addEventListener('click', async () => {
          await physics.initQuantumAtom({ mode: b.dataset.qmMode });
          selectDefaultTarget();
          renderScaleControls();
        });
      }
      scaleControlsEl.querySelector('#uv-qm-el-sel')?.addEventListener('change', async (e) => {
        await physics.initQuantumAtom({ Z: Number(e.target.value), n: null, l: null, m: 0 });
        selectDefaultTarget();
        renderScaleControls();
      });
      scaleControlsEl.querySelector('#uv-qm-n')?.addEventListener('change', async (e) => {
        const nn = Number(e.target.value);
        await physics.initQuantumAtom({ n: nn, l: Math.min(physics.quantumL, nn - 1), m: 0 });
        renderScaleControls();
      });
      scaleControlsEl.querySelector('#uv-qm-l')?.addEventListener('change', async (e) => {
        await physics.initQuantumAtom({ l: Number(e.target.value), m: 0 });
        renderScaleControls();
      });
      scaleControlsEl.querySelector('#uv-qm-rel')?.addEventListener('change', async (e) => {
        await physics.initQuantumAtom({ relativistic: e.target.checked });
        selectDefaultTarget();
      });
      for (const b of scaleControlsEl.querySelectorAll('[data-mol-key]')) {
        b.addEventListener('click', async () => {
          await physics.initQuantumAtom({ mode: 'molecule', moleculeKey: b.dataset.molKey });
          selectDefaultTarget();
          renderScaleControls();
        });
      }
    } else if (currentLevel === 7) {
      scaleControlsEl.innerHTML = `
        <div class="uv-row">
          <span>Isotope</span>
          <select id="uv-nuc-sel">${UNIVERSES_ELEMENT_CHOICES.map((e) => (
            `<option value="${e.Z}:${e.A}" ${e.Z === physics.nuclearZ ? 'selected' : ''}>${e.A}${e.sym} (Z=${e.Z})</option>`
          )).join('')}</select>
        </div>
        <button id="uv-tdse-reset" class="uv-btn subtle" type="button" style="justify-content:center;">↻ Reset Tunneling Wavepacket</button>`;
      scaleControlsEl.querySelector('#uv-nuc-sel')?.addEventListener('change', async (e) => {
        const [zStr, aStr] = e.target.value.split(':');
        await physics.initAtomicNucleus({ Z: Number(zStr), A: Number(aStr) });
        if (physics.nuclearResult?.volumeData) renderer.uploadNuclearVolume(physics.nuclearResult.volumeData);
        selectDefaultTarget();
      });
      scaleControlsEl.querySelector('#uv-tdse-reset')?.addEventListener('click', () => {
        physics.tdseSession?.resetWavepacket?.();
      });
    }
  }

  function getSelectedTarget() {
    const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo);
    return targets.find((t) => t.id === selectedTargetId) || targets[0] || null;
  }

  function selectDefaultTarget() {
    const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo);
    if (currentLevel === 1) {
      // Never preselect a frozen reticle on L1 Galaxy — let user click any real orbiting GPU star or Sgr-ULG*!
      selectedTargetId = null;
    } else if (currentLevel === 2 && physics.galaxyBranch !== 'smbh-core') {
      const cat = physics.getActiveSystemCatalog();
      selectedTargetId = cat[physics.focusedSolarBodyIndex]?.id || targets[0]?.id || null;
    } else {
      selectedTargetId = targets[0]?.id || null;
    }
  }

  function syncScaleChrome() {
    const sc = UNIVERSES_SCALES[currentLevel];
    if (scaleBadge) scaleBadge.textContent = `10^${log10ViewSpanM.toFixed(1)} m`;
    if (zoomReadout) zoomReadout.textContent = formatPhysicalSpan(log10ViewSpanM);
    if (zoomSlider && document.activeElement !== zoomSlider) {
      zoomSlider.value = log10ViewSpanM.toFixed(2);
    }
    if (helpScaleTag) helpScaleTag.textContent = `L${sc.level}`;
    if (engineTag) engineTag.textContent = sc.engineSchema;
    if (plotTitle) plotTitle.textContent = sc.plotTitle;
    if (diveBtn) {
      if (currentLevel === 4 && !physics.surfaceActive) {
        const cat = physics.getActiveSystemCatalog();
        const specQ = cat[physics.planetaryBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3];
        const isGiant = (Number(specQ?.radiusKm) || 6371) >= 16000;
        diveBtn.textContent = isGiant ? '🛸 DIVE INTO ATMOSPHERE' : '🚙 LAND TO SAMPLE SURFACE';
      } else if (physics.surfaceActive) {
        diveBtn.textContent = '🔬 SAMPLE BELOW → LATTICE';
      } else if (currentLevel === 2 && pickedGpuMote?.kind === 'solar-asteroid') {
        diveBtn.textContent = '🛸 LAND & MINE ASTEROID';
      } else {
        diveBtn.textContent = sc.diveButton;
      }
    }
    if (surfaceQuickBtn) {
      const cat = physics.getActiveSystemCatalog();
      const focSpec = cat[physics.focusedSolarBodyIndex];
      const canLandFromL2 = currentLevel === 2 && !physics.surfaceActive && (
        pickedGpuMote?.kind === 'solar-asteroid'
        || Boolean(focSpec && !focSpec.isStar && (focSpec.isMinorBody || focSpec.isComet))
      );
      surfaceQuickBtn.style.display = ((currentLevel === 4 || canLandFromL2) && !physics.surfaceActive) ? 'inline-flex' : 'none';
    }
    if (returnBtn) {
      returnBtn.disabled = currentLevel === 0 && !physics.surfaceActive;
      if (currentLevel === 5 && savedSurfaceCheckpoint && !physics.surfaceActive) {
        returnBtn.textContent = `↑ ${savedSurfaceCheckpoint.vehicleLabel}`;
        returnBtn.title = `Return directly back to your parked ${savedSurfaceCheckpoint.vehicleLabel} on ${savedSurfaceCheckpoint.worldName}`;
      } else {
        returnBtn.textContent = '↑ Orbit';
        returnBtn.title = 'Return one scale level outward';
      }
    }
    if (orbitUpBtn) orbitUpBtn.disabled = currentLevel === 0 && !physics.surfaceActive;
    if (scaleRail) {
      for (const b of scaleRail.querySelectorAll('[data-level]')) {
        b.classList.toggle('active', Number(b.dataset.level) === currentLevel);
      }
    }
    if (breadcrumbEl) {
      const cat = physics.getActiveSystemCatalog();
      pathHistory[2] = physics.galaxyBranch === 'smbh-core'
        ? 'Sgr A* SMBH'
        : (physics.useSolReference ? 'Sol Reference' : (physics.activeCausalSystem?.systemName || 'Star System'));
      const starModeNow = physics.stellarMode;
      pathHistory[3] = starModeNow === 'pulsar'
        ? 'Pulsar Core'
        : (starModeNow === 'magnetar'
          ? 'Magnetar Core'
          : (starModeNow === 'black-hole'
            ? 'Stellar Black Hole'
            : (starModeNow === 'white-dwarf-tov'
              ? 'White Dwarf'
              : (physics.useSolReference ? 'Sun Core' : (cat[0]?.name || 'Star Core')))));
      pathHistory[4] = cat[physics.planetaryBodyIndex]?.name || 'World';
      const trimmed = pathHistory.slice(0, currentLevel + 1);
      breadcrumbEl.innerHTML = trimmed
        .map((seg, i) => (i === trimmed.length - 1 ? `<strong>${seg}</strong>` : seg))
        .join(' › ');
    }
    renderScaleControls();
  }

  // ---- Sample Local Surface / Atmospheric Stratum Below Rover/Drone/UFO -> L5 Lattice -> Compounds -> Elements -> Nucleus! ----
  async function sampleLocalSurfaceAndDiveToLattice() {
    if (!physics.surfaceActive || !physics.surfaceSession) return null;
    const sess = physics.surfaceSession;
    const spec = physics.getActiveSystemCatalog()[physics.planetaryBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3];
    const worldName = physics.planetaryMode === 'magma-ocean'
      ? 'Hadean Magma Ocean'
      : (physics.planetaryMode === 'cryo-plumes' ? 'Cryovolcanic Moon' : (spec?.name || 'World'));
    const veh = sess.activeVehicle;
    const vehicleLabel = veh === 'ufo' ? '🛸 UFO' : (veh === 'drone' ? '🚁 Drone' : '🚙 Rover');
    savedSurfaceCheckpoint = {
      bodyIndex: physics.planetaryBodyIndex,
      planetaryMode: physics.planetaryMode,
      worldName,
      vehicleLabel,
      checkpoint: sess.getCheckpoint ? sess.getCheckpoint() : null
    };
    const sample = {
      ...sess.getLocalSample(),
      worldName,
      gravityMS2: sess.env?.gravityMS2 ?? 9.81,
      hasWaterOcean: Boolean(sess.env?.hasLiquidOcean && String(sess.xenobiology?.solvent || '').includes('H2O'))
    };
    if (!collectedMaterialSamples.some((s) => s.id === sample.id && s.worldName === sample.worldName)) {
      collectedMaterialSamples.unshift(sample);
      if (collectedMaterialSamples.length > 24) collectedMaterialSamples.pop();
    }
    renderCargoInventory();
    await physics.applySampledMaterialToLattice(sample);
    physics.exitSurfaceView();
    flyTargetLog10 = null;
    currentLevel = 5;
    log10ViewSpanM = UNIVERSES_SCALES[5].log10SpanM;
    pathHistory[4] = worldName;
    pathHistory[5] = `${sample.shortLabel} Lattice`;
    await warmVisibleLevels(log10ViewSpanM);
    selectDefaultTarget();
    syncScaleChrome();
    syncSurfaceHud();
    updateInspectorCard();
    renderNow(performance.now());
    return sample;
  }

  async function returnToSavedSurface() {
    if (!savedSurfaceCheckpoint) return null;
    const cp = savedSurfaceCheckpoint;
    return enterSurfaceViewUi({
      bodyIndex: cp.bodyIndex,
      planetaryModeOverride: cp.planetaryMode,
      restoreCheckpoint: cp.checkpoint
    });
  }

  async function inspectSampledCompound(compound) {
    if (!compound) return null;
    const molKey = compound.moleculeKey && physics.MOLECULE_SPECS[compound.moleculeKey] ? compound.moleculeKey : 'H2O';
    await physics.initQuantumAtom({
      Z: compound.primaryZ || physics.quantumZ,
      mode: 'molecule',
      moleculeKey: molKey
    });
    flyTargetLog10 = null;
    currentLevel = 6;
    log10ViewSpanM = UNIVERSES_SCALES[6].log10SpanM;
    pathHistory[6] = `${compound.formula} (RHF)`;
    await warmVisibleLevels(log10ViewSpanM);
    selectDefaultTarget();
    syncScaleChrome();
    updateInspectorCard();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
    return compound;
  }

  async function inspectSampledElement(Z, { targetLevel = null } = {}) {
    const zUse = Math.max(1, Math.min(118, Math.trunc(Number(Z) || 14)));
    const nextL = targetLevel != null ? targetLevel : (currentLevel === 5 ? 6 : currentLevel);
    if (nextL <= 5) {
      await physics.initMolecularDynamics({
        Z: zUse,
        phasePreset: physics.activeSampledMaterial?.phasePreset || 'solid'
      });
      currentLevel = 5;
      log10ViewSpanM = UNIVERSES_SCALES[5].log10SpanM;
    } else if (nextL === 6) {
      await physics.initQuantumAtom({ Z: zUse, mode: 'atom', n: null, l: null, m: 0 });
      currentLevel = 6;
      log10ViewSpanM = UNIVERSES_SCALES[6].log10SpanM;
    } else {
      await physics.initAtomicNucleus({ Z: zUse });
      if (physics.nuclearResult?.volumeData) renderer.uploadNuclearVolume(physics.nuclearResult.volumeData);
      currentLevel = 7;
      log10ViewSpanM = UNIVERSES_SCALES[7].log10SpanM;
    }
    flyTargetLog10 = null;
    await warmVisibleLevels(log10ViewSpanM);
    selectDefaultTarget();
    syncScaleChrome();
    updateInspectorCard();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
    return zUse;
  }

  // ---- Wire Top / Drawer Controls ----
  async function initiateHyperdrive() {
    if (physics.surfaceActive) {
      await sampleLocalSurfaceAndDiveToLattice();
      return;
    }
    if (currentLevel === 2 && physics.solarMode === 'formation' && physics.activeGenesisStage?.stage === 'l2-nebular-coalescence') {
      await finalizeActiveGenesisUi();
      return;
    }
    const t = getSelectedTarget();
    if (currentLevel === 0 && pickedGpuMote?.kind === 'cosmo-web') {
      const dens = Number(pickedGpuMote.localOverdensity) || 1.2;
      const gEnv = physics.deriveGalaxyEnvironmentFromCosmicContext({
        cosmicEpoch: physics.cosmicEpoch,
        regionPosMpc: pickedGpuMote.rawPos,
        localOverdensity: dens,
        seed: physics.seed
      });
      pendingHaloEnv = null;
      await physics.initGalaxy({ galaxyEnvOverride: gEnv, observeLive: true });
    } else if (currentLevel === 0 && t?.galaxyEnv) {
      pendingHaloEnv = null;
      await physics.initGalaxy({ galaxyEnvOverride: t.galaxyEnv, observeLive: true });
    } else if (currentLevel === 0 && t?.morphology) {
      pendingHaloEnv = null;
      await physics.initGalaxy({ preset: t.morphology, metallicity: t.metallicity ?? 1.0, observeLive: true });
    } else if (currentLevel === 1) {
      if (pickedGpuMote?.kind === 'galaxy-star' && pickedGpuMote.exoticKind) {
        // Diving into an EM-picked blinking Pulsar or X-Ray Binary synthesizes a REAL pulsar/BH causal system
        // (with fallback-disk planets!) so its identity stays 100% consistent across L3 <-> L2 <-> L4 orbit!
        userExplicitStellarOverride = false;
        pendingGalaxyStarSite = null;
        physics.setGalaxyBranch('solar-system', pickedGpuMote.rawPos);
        const isPulsarPick = pickedGpuMote.exoticKind === 'pulsar';
        await physics.selectCausalStarSite({
          posGal: pickedGpuMote.rawPos,
          popTag: pickedGpuMote.popTag ?? 0.5,
          starIndex: pickedGpuMote.index ?? 0,
          forceExoticStage: isPulsarPick ? 'neutron-star' : 'stellar-black-hole'
        });
        syncKardashevSystemContext();
        physics.setFocusedSolarBody(0);
        await physics.syncStellarRegimeForStar(null, { initializeNow: true });
        if (isPulsarPick) {
          await jumpToLevel(3, true);
        } else {
          await physics.setSolarMode('xray-binary');
          await jumpToLevel(2, true);
        }
        return;
      }
      if (pickedGpuMote?.kind === 'galaxy-star' && pickedGpuMote.starSite) {
        userExplicitStellarOverride = false;
        pendingGalaxyStarSite = null;
        physics.setGalaxyBranch('solar-system', pickedGpuMote.rawPos);
        await physics.selectCausalStarSite({ ...pickedGpuMote.starSite, observeLive: true });
        syncKardashevSystemContext();
        if (physics.activeGenesisStage?.stage === 'l2-nebular-coalescence') {
          syncGenesisHud();
          flyToLog10Span(UNIVERSES_SCALES[2].log10SpanM);
          return;
        }
        const recL3 = physics.activeCausalSystem?.recommendedL3Regime;
        if (recL3 && recL3 !== 'fusion') {
          physics.setFocusedSolarBody(0);
          await physics.setStellarMode(recL3);
          await jumpToLevel(3, true);
          return;
        }
      } else if (t?.branch) {
        userExplicitStellarOverride = false;
        pendingGalaxyStarSite = null;
        physics.setGalaxyBranch(t.branch, t.rawPos || t.pos);
        if (t.branch === 'solar-system' && t.starSite) {
          await physics.selectCausalStarSite({ ...t.starSite, observeLive: true });
          syncKardashevSystemContext();
        }
      } else if (physics.galaxyBranch === 'solar-system') {
        userExplicitStellarOverride = false;
        const siteUse = pendingGalaxyStarSite || physics.activeStarSite;
        pendingGalaxyStarSite = null;
        await physics.selectCausalStarSite({ ...siteUse, observeLive: true });
        syncKardashevSystemContext();
        if (physics.activeGenesisStage?.stage === 'l2-nebular-coalescence') {
          syncGenesisHud();
          flyToLog10Span(UNIVERSES_SCALES[2].log10SpanM);
          return;
        }
      }
    }
    // Selecting an individual GPU Belt/Kuiper Asteroid on L2 lets you LAND & MINE its micro-gravity surface directly!
    if (currentLevel === 2 && pickedGpuMote?.kind === 'solar-asteroid') {
      const customSpec = buildCustomBodySpecFromAsteroidMote(pickedGpuMote);
      await enterSurfaceViewUi({ customBodySpec: customSpec });
      return;
    }
    if (currentLevel === 2 && t?.bodyIndex != null) {
      const cat = physics.getActiveSystemCatalog();
      physics.setFocusedSolarBody(t.bodyIndex);
      if (cat[t.bodyIndex]?.isStar || t.bodyIndex === 0) {
        userExplicitStellarOverride = false;
        await physics.syncStellarRegimeForStar(cat[t.bodyIndex], { initializeNow: true });
      } else {
        await physics.initPlanetaryInterior({ bodyIndex: t.bodyIndex, observeLive: true });
      }
    }
    // Planet Zoom Hierarchy: L4 Orbital Planet MUST land / dive onto the planet FIRST so you can
    // explore & sample directly beneath the Rover / Drone / UFO before diving into its atomic lattice!
    if (currentLevel === 4 && !physics.surfaceActive) {
      await enterSurfaceViewUi({ bodyIndex: physics.planetaryBodyIndex });
      return;
    }
    if (currentLevel === 5) {
      const sm = physics.activeSampledMaterial;
      if (sm?.compounds?.length) {
        await inspectSampledCompound(sm.compounds[0]);
        return;
      }
      if (t?.sampleZ) await physics.initQuantumAtom({ Z: t.sampleZ, mode: 'atom' });
    }
    if (currentLevel === 6 && t?.sampleZ) {
      await physics.initAtomicNucleus({ Z: t.sampleZ });
      if (physics.nuclearResult?.volumeData) renderer.uploadNuclearVolume(physics.nuclearResult.volumeData);
    }
    const nextLvl = t?.nextLevel != null ? t.nextLevel : ((currentLevel + 1) % 8);
    if (nextLvl === 4) {
      const cat = physics.getActiveSystemCatalog();
      if (cat[physics.focusedSolarBodyIndex]?.isStar || physics.focusedSolarBodyIndex === 0) {
        physics.setFocusedSolarBody(physics.getDefaultPlanetIndex(cat));
      }
    }
    syncGenesisHud();
    if (t || pickedGpuMote) targetFocusActive = true;
    const approachSpec = (nextLvl === 3 || nextLvl === 4) ? getFocusedSolarBodySpec() : null;
    const approachSpan = approachSpec ? idealBodyFramingLog10Span(approachSpec) : UNIVERSES_SCALES[nextLvl].log10SpanM;
    flyToLog10Span(approachSpan);
  }

  async function returnToOrbit() {
    if (physics.surfaceActive) {
      exitSurfaceViewUi();
      return;
    }
    // Returning upward from a sampled L5 Lattice restores your exact parked Rover / Drone / UFO on the planet!
    if (currentLevel === 5 && savedSurfaceCheckpoint) {
      await returnToSavedSurface();
      return;
    }
    if (currentLevel <= 0) return;
    flyToLog10Span(UNIVERSES_SCALES[currentLevel - 1].log10SpanM);
  }

  // ---- Planetary Surface & 3D Atmospheric CFD Explorer (Universal 60-ft Emerald-Dome UFO + Beam-Down Rover + Coaxial Drone!) ----
  function cycleSurfaceVehicle() {
    if (!physics.surfaceSession) return;
    const sess = physics.surfaceSession;
    const env = sess.env;
    const cur = sess.activeVehicle;
    let next = cur;
    if (!env.hasSolidCrust) {
      next = cur === 'ufo' ? 'drone' : 'ufo';
    } else {
      // UFO -> Beam Down Rover (with yellow tractor beam!) -> Deploy Drone -> Return to UFO!
      next = cur === 'ufo' ? 'rover' : (cur === 'rover' ? 'drone' : 'ufo');
    }
    if (next !== 'ufo' && spaceTractorOn) {
      spaceTractorOn = false;
      physics.setSurfaceTractorBeam(false);
    }
    physics.setSurfaceVehicle(next);
    syncSurfaceHud();
    syncWeaponControlsUi();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
  }

  function toggleCockpitView() {
    if (physics.surfaceActive && physics.surfaceSession) {
      const next = physics.surfaceSession.cameraMode === 'chase' ? 'first-person' : 'chase';
      physics.setSurfaceCameraMode(next);
      syncSurfaceHud();
    } else {
      cosmicCockpitMode = !cosmicCockpitMode;
    }
    syncWeaponControlsUi();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
  }

  function syncSurfaceHud() {
    const active = Boolean(physics.surfaceActive && physics.surfaceSession);
    surfaceHudEl?.classList.toggle('active', active);
    touchPadsEl?.classList.toggle('active', active);
    if (surfaceQuickBtn) {
      const cat = physics.getActiveSystemCatalog();
      const focSpec = cat[physics.focusedSolarBodyIndex];
      const specQ = currentLevel === 2
        ? (pickedGpuMote?.kind === 'solar-asteroid' ? buildCustomBodySpecFromAsteroidMote(pickedGpuMote) : focSpec)
        : (cat[physics.planetaryBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3]);
      const isGiant = (Number(specQ?.radiusKm) || 6371) >= 16000;
      const isMinor = Boolean(specQ?.isMinorBody || specQ?.isComet || pickedGpuMote?.kind === 'solar-asteroid');
      const canLandFromL2 = currentLevel === 2 && !active && (
        pickedGpuMote?.kind === 'solar-asteroid'
        || Boolean(focSpec && !focSpec.isStar && (focSpec.isMinorBody || focSpec.isComet))
      );
      const hasChosenSite = currentLevel === 4 && selectedLandingSite && selectedLandingSite.bodyIndex === physics.planetaryBodyIndex;
      const siteTag = hasChosenSite
        ? ` (${Math.abs(selectedLandingSite.latDeg).toFixed(0)}°${selectedLandingSite.latDeg >= 0 ? 'N' : 'S'} ${selectedLandingSite.biomeLabel.split(' ')[0]})`
        : '';
      surfaceQuickBtn.textContent = isMinor
        ? '☄️ Land / Mine'
        : (isGiant ? `🛸 Dive${siteTag}` : (hasChosenSite ? `🛸 Land${siteTag}` : '🚙 Land'));
      surfaceQuickBtn.title = hasChosenSite
        ? `Touch down at ${selectedLandingSite.latDeg.toFixed(1)}°, ${selectedLandingSite.lonDeg.toFixed(1)}° (${selectedLandingSite.biomeLabel}${selectedLandingSite.isNightSide ? ' · Night' : ' · Day'})`
        : (isMinor
          ? 'Land 60-ft UFO / Rover / Von Neumann Probe on this Asteroid or Comet to mine & blast craters (L)'
          : (isGiant
            ? 'Deploy Buoyant 3D CFD Research UFO into deep planetary atmosphere (L)'
            : 'Land 6-Wheel Rover / Drone / 3D CFD UFO on planetary surface (L)'));
      surfaceQuickBtn.style.display = ((currentLevel === 4 || canLandFromL2) && !active) ? 'inline-flex' : 'none';
    }
    if (hintPillEl) {
      hintPillEl.style.display = active ? 'none' : '';
    }
    if (!active) return;
    const sess = physics.surfaceSession;
    const tel = physics.surfaceTelemetry || sess.getTelemetry();
    const env = sess.env;
    const isUfo = sess.activeVehicle === 'ufo';
    const isDrone = sess.activeVehicle === 'drone';
    const spec = physics.surfaceBodySpec || physics.getActiveSystemCatalog()[physics.planetaryBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3];
    const worldName = physics.planetaryMode === 'magma-ocean'
      ? 'Hadean Magma Ocean'
      : (physics.planetaryMode === 'cryo-plumes' ? 'Cryovolcanic Moon' : spec.name);
    const localRho = tel.rhoAtmKgM3 ?? env.rhoAtmKgM3;
    const atmStr = localRho > 1e-4 ? `ρ=${localRho.toFixed(localRho < 0.1 ? 3 : 2)} kg/m³` : '<span class="warn">VACUUM (0 Pa)</span>';
    const cfd = tel.cfdTelemetry;
    const chem = cfd?.chemistry;
    const vehBadge = isUfo ? '🛸 60ft UFO' : (isDrone ? '🚁 DRONE' : '🚙 ROVER');
    let vehMetrics;
    if (isUfo && chem) {
      const pStr = chem.pressureBar >= 0.1 ? `${chem.pressureBar.toFixed(2)} bar` : `${(chem.pressureBar * 101.325).toFixed(1)} kPa`;
      const windSpd = cfd?.craftWindSpeedMS || 0;
      vehMetrics = `Alt ${env.hasSolidCrust ? `${(tel.ufoAltitudeM || 0).toFixed(1)} m` : `${chem.altKm.toFixed(1)} km`} · <strong>${pStr}</strong> · ${Math.round(chem.tempK)} K · <span class="good">3D Wind ${windSpd.toFixed(1)} m/s</span> · Rocks: ${tel.aliveBoulderCount ?? 0} · Craters: ${tel.totalCratersCarved ?? 0}`;
    } else if (isUfo) {
      vehMetrics = `Alt ${(tel.ufoAltitudeM || 0).toFixed(1)} m · Spd ${(tel.ufoSpeedMS || 0).toFixed(1)} m/s · Rocks: ${tel.aliveBoulderCount ?? 0} · Craters: ${tel.totalCratersCarved ?? 0}`;
    } else if (isDrone) {
      vehMetrics = env.droneFlightCapable
        ? `Alt ${(tel.droneAltitudeM || 0).toFixed(1)} m · Spd ${(tel.droneSpeedMS || 0).toFixed(1)} m/s · <span class="good">Lift ${(tel.droneAeroLiftN || 0).toFixed(1)}/${env.maxAeroLiftN.toFixed(1)} N</span>`
        : `Alt ${(tel.droneAltitudeM || 0).toFixed(1)} m · <span class="warn">0.0 N AERO LIFT (VACUUM!)</span>`;
    } else {
      vehMetrics = `Alt ${(tel.roverAltitudeM || 0).toFixed(1)} m · Spd ${(tel.roverSpeedMS || 0).toFixed(1)} m/s · Fuel ${Math.round((tel.roverRocketFuel ?? 1) * 100)}%`;
    }
    if (surfaceTelemetryEl) {
      const cl = physics.surfaceClimate;
      const hr = Number.isFinite(cl?.localHour) ? cl.localHour : 12.0;
      const ls = physics.surfaceLandingSite;
      const sitePart = ls ? ` · <strong>${ls.biomeLabel || ls.label || 'Surface LZ'}</strong> (${ls.latDeg.toFixed(1)}°, ${ls.lonDeg.toFixed(1)}°)` : '';
      const abdPart = tel.abductingOrganismName
        ? ` · <span class="good">🛸 BEAMING ${tel.abductingOrganismName.toUpperCase()}…</span>`
        : (abductedSpecimens.length > 0 ? ` · <span class="good">🧬 Abducted: ${abductedSpecimens.length}</span>` : '');
      const clockPart = cl
        ? ` · <strong>${cl.seasonName}</strong> ${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor((hr % 1) * 60)).padStart(2, '0')} · ${Math.round(cl.surfaceTempK)} K${cl.eclipseFactor < 0.92 ? ' · <span class="warn">🌑 ECLIPSE</span>' : ''}${cl.iceCoverFrac >= 0.72 ? ' · <span class="good">❄️ Frozen Sea</span>' : ''}`
        : '';
      surfaceTelemetryEl.innerHTML =
        `<span><strong>${vehBadge}</strong> · ${worldName}${sitePart} · g=${env.gravityMS2.toFixed(2)} m/s² · ${atmStr} · ${vehMetrics}${clockPart}${abdPart}</span>`;
    }
    if (surfaceTimewarpBtn) {
      const tw = physics.surfaceTimeWarp || 1;
      surfaceTimewarpBtn.textContent = `⏩ ${formatSurfaceTimeWarp(tw)}`;
      surfaceTimewarpBtn.classList.toggle('active', tw > 1.5);
    }
    if (surfaceMatLabBtn || surfaceDynamicsBtn) {
      const sampleNow = tel.localSample || sess.getLocalSample?.();
      const compList = Array.isArray(sampleNow?.compounds) ? sampleNow.compounds : [];
      const primaryFormula = sampleNow?.formula || compList[0]?.formula || symbolForZ(sampleNow?.primaryZ || 14);
      const tNow = sampleNow?.tempK ?? cl?.surfaceTempK ?? env.tempK;
      const matLabHref = buildMaterialPhysicsLabUrl({
        formula: primaryFormula,
        Z: sampleNow?.primaryZ || 14,
        tab: /\d/.test(normalizeFormulaForUrl(primaryFormula)) ? 'compound' : 'md',
        tempK: tNow
      });
      const dynHref = buildMaterialDynamicsUrl({
        primaryFormula,
        formulas: compList,
        Z: sampleNow?.primaryZ || 14,
        tempK: tNow,
        gravityMS2: env.gravityMS2,
        hasWaterOcean: Boolean(env.hasLiquidOcean && /H2O/i.test(String(sess.xenobiology?.solvent || primaryFormula))),
        worldName,
        locationTag: sampleNow?.locationTag || sampleNow?.shortLabel || ''
      });
      if (surfaceMatLabBtn) {
        surfaceMatLabBtn.href = matLabHref;
        surfaceMatLabBtn.style.display = 'inline-flex';
        surfaceMatLabBtn.textContent = `⚛️ MAT LAB: ${primaryFormula} ↗`;
        surfaceMatLabBtn.title = `Load ${primaryFormula} into Material Physics Lab & run full 6-tab Recursive Compound Backfeed`;
      }
      if (surfaceDynamicsBtn) {
        surfaceDynamicsBtn.href = dynHref;
        surfaceDynamicsBtn.style.display = 'inline-flex';
        surfaceDynamicsBtn.textContent = `🧱 DYNAMICS: ${primaryFormula} ↗`;
        surfaceDynamicsBtn.title = `Simulate ${primaryFormula} rigid/SPH/thermal/chemical dynamics at ${Math.round(tNow || 288)} K, g=${env.gravityMS2.toFixed(2)} m/s²`;
      }
    }
    if (surfaceXenoBtn) {
      const xp = sess.xenobiology;
      const latestSpec = abductedSpecimens.length ? abductedSpecimens[abductedSpecimens.length - 1] : null;
      if (latestSpec) {
        surfaceXenoBtn.href = buildLifeLabXenobiologyUrl(latestSpec.profile || xp, latestSpec.recommendedBioMode, latestSpec);
        surfaceXenoBtn.style.display = 'inline-flex';
        surfaceXenoBtn.textContent = `🛸 BIO LAB: ${latestSpec.speciesName} (${abductedSpecimens.length}) ↗`;
        surfaceXenoBtn.title = `Examine abducted ${latestSpec.kind} (${latestSpec.speciesName} · ${latestSpec.morphClass}) from ${latestSpec.worldName} in ULG Biology Lab`;
      } else if (xp && xp.solvent && xp.solvent !== 'none') {
        surfaceXenoBtn.href = buildLifeLabXenobiologyUrl(xp);
        surfaceXenoBtn.style.display = 'inline-flex';
        surfaceXenoBtn.textContent = `🧬 ${xp.solventFormula} BIO LAB ↗`;
        surfaceXenoBtn.title = `Open ${xp.worldName} (${xp.solventLabel}, ${Math.round(xp.labParams?.memTempK || env.tempK)} K, ${xp.membraneType}) in Biophysics & Xenobiology Lab`;
      } else {
        surfaceXenoBtn.style.display = 'none';
      }
    }
    if (surfaceReactionBarEl) {
      const wr = tel.weaponReaction;
      if (wr?.reactionOutcome) {
        surfaceReactionBarEl.innerHTML = `<span><strong>${wr.phaseState || 'ACTIVE'}</strong>: ${wr.reactionOutcome}${tel.mpmActive ? ' · <span class="good">GPU MLS-MPM Active</span>' : ''}</span>`;
        surfaceReactionBarEl.style.display = 'flex';
      } else {
        surfaceReactionBarEl.style.display = 'none';
      }
    }
    syncWeaponControlsUi();
    if (surfaceChemBarEl) {
      const sample = tel.localSample || sess.getLocalSample?.();
      if (cfd && chem && chem.species?.length > 0) {
        const spHtml = chem.species.slice(0, 4).map((s) => {
          const pct = s.moleFrac * 100;
          const pctStr = pct >= 1 ? `${pct.toFixed(1)}%` : (pct >= 0.01 ? `${pct.toFixed(2)}%` : `${(pct * 1e4).toFixed(0)} ppm`);
          const condTag = s.condensedFrac > 1e-6 ? ' <span class="warn">(☁)</span>' : '';
          return `<span><strong>${s.id}</strong> ${pctStr}${condTag}</span>`;
        }).join(' · ');
        const cw = cfd?.craftWindMS || [0, 0, 0];
        const sampleTag = sample ? ` · <span>Below: <strong>${sample.shortLabel}</strong></span>` : '';
        surfaceChemBarEl.innerHTML = `<span>3D CFD: v=(${cw[0].toFixed(1)}, ${cw[1].toFixed(1)}, ${cw[2].toFixed(1)}) m/s · |ω|=${(cfd?.craftVorticity || 0).toFixed(2)}</span> · ${spHtml}${sampleTag}`;
        surfaceChemBarEl.style.display = 'flex';
      } else if (sample) {
        surfaceChemBarEl.innerHTML = `<span>Direct Below Craft: <strong>${sample.name}</strong> · ${sample.locationTag}</span>`;
        surfaceChemBarEl.style.display = 'flex';
      } else {
        surfaceChemBarEl.style.display = 'none';
      }
    }
    if (surfaceSampleBtn) {
      const sample = tel.localSample || sess.getLocalSample?.();
      surfaceSampleBtn.textContent = sample
        ? `🔬 SAMPLE: ${sample.shortLabel} (G)`
        : '🔬 SAMPLE BELOW (G)';
    }
    if (surfaceJumpBtn) {
      surfaceJumpBtn.textContent = isUfo ? '⬆ ASCEND (Space)' : (isDrone ? '⬆ ASCEND (Space)' : '🔥 ROCKET JUMP');
      surfaceJumpBtn.classList.toggle('firing', Boolean(physics.surfaceControls.jump));
    }
    if (surfaceDescendBtn) {
      surfaceDescendBtn.style.display = (isUfo || isDrone) ? 'inline-flex' : 'none';
      surfaceDescendBtn.classList.toggle('active', Boolean(physics.surfaceControls.down));
    }
    if (surfaceVehicleBtn) {
      if (!env.hasSolidCrust) {
        surfaceVehicleBtn.textContent = isUfo ? '🛸 3D CFD UFO (F→Drone)' : '🚁 DRONE (F→UFO)';
      } else if (sess.cfdProfile) {
        surfaceVehicleBtn.textContent = isUfo
          ? '🛸 3D CFD UFO (F→Rover)'
          : (isDrone ? '🚁 DRONE (F→UFO)' : '🚙 ROVER (F→Drone)');
      } else {
        surfaceVehicleBtn.textContent = isDrone ? '🚙 SWITCH ROVER (F)' : '🚁 DEPLOY DRONE (F)';
      }
      surfaceVehicleBtn.classList.toggle('active', isUfo || isDrone);
    }
    if (surfaceCamBtn) {
      surfaceCamBtn.textContent = sess.cameraMode === 'first-person' ? '📷 1ST CAM (V)' : '📷 3RD CAM (V)';
      surfaceCamBtn.classList.toggle('active', sess.cameraMode === 'first-person');
    }
  }

  async function enterSurfaceViewUi({ bodyIndex = null, customBodySpec = null, planetaryModeOverride = null, landingSite = null, restoreCheckpoint = null, initialVehicle = 'ufo', keepTour = false } = {}) {
    if (!keepTour) stopTour();
    flyTargetLog10 = null;
    let idx = bodyIndex;
    if (!customBodySpec) {
      if (typeof idx === 'string') {
        const cat = physics.getActiveSystemCatalog();
        const foundActive = cat.findIndex((b) => b.id === idx);
        if (foundActive >= 0 && !cat[foundActive].isStar) {
          idx = foundActive;
        } else {
          const foundSol = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === idx);
          if (foundSol > 0) {
            idx = idx; // Pass string straight to physics.enterSurfaceView so it switches to Sol Reference cleanly!
          } else {
            idx = physics.planetaryBodyIndex;
          }
        }
      } else if (!(idx > 0)) {
        const cat = physics.getActiveSystemCatalog();
        idx = (!cat[physics.focusedSolarBodyIndex]?.isStar && physics.focusedSolarBodyIndex > 0)
          ? physics.focusedSolarBodyIndex
          : physics.getDefaultPlanetIndex(cat);
      }
    }
    pickedGpuMote = null;
    pickedSurfaceOrganism = null;
    moteFocusLocked = false;
    camTarget = [0, 0, 0];
    currentLevel = 4;
    document.body.classList.add('surface-active');
    if (isMobileViewport()) setMobileDeckState('collapsed');
    let effectiveCheckpoint = restoreCheckpoint;
    if (!effectiveCheckpoint && ufoMultiplayer.isConnected) {
      // Spread multiplayer peers around a 22 m landing ring so friends spawn clearly side-by-side instead of clipping!
      const sid = String(ufoMultiplayer.getStatus().selfId || 'ufo');
      let h = 2166136261;
      for (let i = 0; i < sid.length; i += 1) h = Math.imul(h ^ sid.charCodeAt(i), 16777619);
      const ang = ((h >>> 0) % 360) * (Math.PI / 180);
      const rad = 18.0 + ((h >>> 8) % 16);
      effectiveCheckpoint = {
        activeVehicle: initialVehicle || 'ufo',
        ufoPos: [Math.cos(ang) * rad, 32.0, Math.sin(ang) * rad],
        ufoYaw: ang + Math.PI
      };
    }
    let effectiveLandingSite = landingSite
      || (selectedLandingSite && !customBodySpec && (selectedLandingSite.bodyIndex === idx || selectedLandingSite.bodyId === idx)
        ? selectedLandingSite
        : null);
    // When diving/zooming straight into a planet or clicking Land from orbit without a clicked pin,
    // sample the exact camera-facing hemisphere (day, twilight, OR pitch-black dark side!) so you
    // touch down on the exact side of the globe you approached!
    if (!effectiveLandingSite && !customBodySpec && !restoreCheckpoint && lastL4GlobeMeta && lastL4CamMeta
      && (lastL4GlobeMeta.bodyIndex === idx || lastL4GlobeMeta.spec?.id === idx)) {
      const nCam = vec3Norm([
        lastL4CamMeta.pos[0] - lastL4GlobeMeta.center[0],
        lastL4CamMeta.pos[1] - lastL4GlobeMeta.center[1],
        lastL4CamMeta.pos[2] - lastL4GlobeMeta.center[2]
      ]);
      const sphSnap = physics.getSphGeologySnapshot?.() || null;
      const autoSample = sampleOrbitalBodySurfaceAtNormal(
        nCam,
        lastL4GlobeMeta.spec,
        lastL4GlobeMeta.seedFloat,
        lastL4GlobeMeta.lightDir,
        sphSnap
      );
      effectiveLandingSite = Object.freeze({
        ...autoSample,
        bodyIndex: lastL4GlobeMeta.bodyIndex,
        bodyId: lastL4GlobeMeta.spec?.id
      });
    }
    await physics.enterSurfaceView({
      bodyIndex: idx,
      customBodySpec,
      planetaryModeOverride,
      landingSite: effectiveLandingSite,
      restoreCheckpoint: effectiveCheckpoint,
      initialVehicle,
      onCraterStamp: (stamp, tileKey) => {
        if (ufoMultiplayer.isConnected) {
          ufoMultiplayer.broadcastCraterStamp({ ...stamp, tileKey });
        }
      }
    });
    log10ViewSpanM = 2.0; // Set ~100 m surface scale AFTER surfaceActive is live to prevent orbital zoom flash!
    physics.setSurfaceWeaponConfig({
      mode: spaceWeaponMode,
      log10WavelengthM: spaceLambdaLog10,
      powerW: spacePowerW,
      maxPowerW: kardashev.state.maxPowerW
    });
    physics.setSurfaceTractorBeam(spaceTractorOn);
    if (cosmicCockpitMode) physics.setSurfaceCameraMode('first-person');
    if (xrBridge.isNativeXr && xrPanel.getDockMode() === 'floating') {
      xrPanel.requestRecenter();
    }
    selectDefaultTarget();
    syncScaleChrome();
    syncSurfaceHud();
    syncWeaponControlsUi();
    updateInspectorCard();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
    return physics.surfaceTelemetry;
  }

  function exitSurfaceViewUi({ keepTour = false } = {}) {
    if (!keepTour && autopilot) stopTour();
    if (!physics.surfaceActive) return;
    document.body.classList.remove('surface-active');
    pickedSurfaceOrganism = null;
    spaceTractorOn = false;
    spaceWeaponFiring = false;
    physics.setSurfaceTractorBeam(false);
    physics.setSurfaceWeaponFire({ firing: false });
    physics.exitSurfaceView();
    const spec = physics.getActiveSystemCatalog()[physics.planetaryBodyIndex] || REAL_SOLAR_SYSTEM_CATALOG[3];
    currentLevel = 4;
    log10ViewSpanM = idealPlanetaryFramingLog10Span(spec);
    orientCameraToSunlitPhase(physics.planetaryBodyIndex);
    if (xrBridge.isNativeXr && xrPanel.getDockMode() === 'floating') {
      xrPanel.requestRecenter();
    }
    syncScaleChrome();
    syncSurfaceHud();
    syncWeaponControlsUi();
    updateInspectorCard();
    if (!xrBridge.isNativeXr) renderNow(performance.now());
  }

  // ---- Physics-Aware 40-OOM Guided Tour Controller (`U8` · Coalescence-First SPH + Creature Abduction) ----
  function resolveTourBodyForRole(role) {
    const cat = physics.getActiveSystemCatalog();
    if (!Array.isArray(cat) || cat.length === 0) return -1;
    if (role === 'ringed') {
      const sat = cat.findIndex((b) => !b.isStar && b.id === 'saturn');
      if (sat > 0) return sat;
      const ringed = cat.findIndex((b) => !b.isStar && b.ringed);
      if (ringed > 0) return ringed;
      return cat.findIndex((b) => !b.isStar && (Number(b.radiusKm) || 0) >= 18000);
    }
    if (role === 'terrestrial') {
      const bestLiving = typeof physics.findBestLivingWorldIndex === 'function'
        ? physics.findBestLivingWorldIndex()
        : -1;
      if (bestLiving > 0 && cat[bestLiving] && !cat[bestLiving].isStar) return bestLiving;
      const earth = cat.findIndex((b) => !b.isStar && b.id === 'earth');
      if (earth > 0) return earth;
      const defIdx = physics.getDefaultPlanetIndex(cat);
      if (defIdx > 0 && cat[defIdx] && !cat[defIdx].isStar && (Number(cat[defIdx].radiusKm) || 6371) < 14000) return defIdx;
      const solid = cat.findIndex((b) => !b.isStar && (Number(b.radiusKm) || 0) >= 1000 && (Number(b.radiusKm) || 0) < 14000);
      if (solid > 0) return solid;
      return cat.findIndex((b) => !b.isStar);
    }
    if (role === 'comet') {
      const halley = cat.findIndex((b) => !b.isStar && b.id === 'halley');
      if (halley > 0) return halley;
      const named = cat.findIndex((b) => !b.isStar && (
        b.bodyClass === 'comet' || b.type === 'comet' || /comet|halley|67p/i.test(`${b.id || ''} ${b.name || ''}`)
      ));
      if (named > 0) return named;
      return cat.findIndex((b) => !b.isStar && (Number(b.radiusKm) || 9999) < 450);
    }
    return 0;
  }

  function pickSunlitLivingLandingSite(bodyIndex) {
    const cat = physics.getActiveSystemCatalog();
    const spec = bodyIndex > 0 ? cat[bodyIndex] : null;
    if (!spec || spec.isStar) return null;
    const sphSnap = physics.getSphGeologySnapshot?.() || null;
    let lightDir = (lastL4GlobeMeta && lastL4GlobeMeta.bodyIndex === bodyIndex && Array.isArray(lastL4GlobeMeta.lightDir))
      ? lastL4GlobeMeta.lightDir
      : null;
    if (!lightDir && physics.solarEngine && bodyIndex > 0) {
      const fSt = physics.solarEngine.getMassiveBodyState64(bodyIndex);
      const sSt = physics.solarEngine.getMassiveBodyState64(0);
      lightDir = vec3Norm([sSt.posAu[0] - fSt.posAu[0], sSt.posAu[1] - fSt.posAu[1], sSt.posAu[2] - fSt.posAu[2]]);
    }
    if (!lightDir) lightDir = vec3Norm([0.65, 0.25, 0.70]);
    const seedFloat = (lastL4GlobeMeta && lastL4GlobeMeta.bodyIndex === bodyIndex && Number.isFinite(lastL4GlobeMeta.seedFloat))
      ? lastL4GlobeMeta.seedFloat
      : (((physics.seed % 997) * 0.13) + 1.7);

    // Sample 24 sunlit mid-latitude points on the live SPH / orbital globe and pick a bright continental/coastal
    // habitat so the UFO lands right above thriving flora & roaming fauna instead of deep ocean or dark night!
    const noonLon = Math.atan2(lightDir[2], lightDir[0]);
    const latChoicesDeg = [-32, -16, 0, 16, 30, 40];
    const dLonChoicesDeg = [-45, -18, 12, 38];
    let bestSample = null;
    let bestScore = -1e9;
    for (const latD of latChoicesDeg) {
      const latR = latD * (Math.PI / 180);
      const cLat = Math.cos(latR);
      const sLat = Math.sin(latR);
      for (const dLonD of dLonChoicesDeg) {
        const lonR = noonLon + dLonD * (Math.PI / 180);
        const nCand = [cLat * Math.cos(lonR), sLat, cLat * Math.sin(lonR)];
        const sample = sampleOrbitalBodySurfaceAtNormal(nCand, spec, seedFloat, lightDir, sphSnap);
        let sc = (sample.sunDot || 0) * 32.0;
        if (!sample.isOcean && !sample.isPolarIce) sc += 125.0;
        if (sample.isLush) sc += 38.0;
        if (sample.isCoast) sc += 24.0;
        if (sample.isMountain) sc -= 8.0;
        if (sample.isOcean) sc -= 85.0;
        if (sample.isPolarIce) sc -= 55.0;
        if (sample.isNightSide) sc -= 140.0;
        if (sc > bestScore) {
          bestScore = sc;
          bestSample = sample;
        }
      }
    }
    if (!bestSample) return null;
    return Object.freeze({
      ...bestSample,
      bodyIndex,
      bodyId: spec.id
    });
  }

  function releaseTourSurfaceAutopilot() {
    physics.setSurfaceControls({
      forward: false,
      backward: false,
      left: false,
      right: false,
      jump: false,
      down: false,
      turbo: false,
      yawLeft: false,
      yawRight: false,
      moveX: 0,
      moveY: 0
    });
    if (tourState.managedSurfaceTractor) {
      tourState.managedSurfaceTractor = false;
      spaceTractorOn = false;
      physics.setSurfaceTractorBeam(false);
      syncWeaponControlsUi();
    }
  }

  function buildTourStops() {
    const base = [
      {
        id: 'cosmic-web',
        level: 0,
        targetSpan: UNIVERSES_SCALES[0].log10SpanM,
        dwellSec: 5.5,
        pitch: 0.34,
        yawRate: 0.14,
        label: 'L0 · 93 Gly',
        title: 'Observable Universe & CMB Horizon',
        caption: 'Expanding FLRW 3D-FFT TreePM cosmic web inside the 93-Gly Planck CMB last-scattering shell.'
      },
      {
        id: 'spiral-galaxy',
        level: 1,
        targetSpan: 20.55,
        dwellSec: 3.5,
        coalesceStage: 'l1-galaxy-collapse',
        pitch: 0.56,
        yawRate: 0.16,
        label: 'L1 · Galaxy SPH',
        title: 'Protogalactic Collapse & α–ω Dynamo',
        caption: 'Live GPU protogalactic halo collapsing via SS multipole gravity + compressible SPH ISM into a spiral galaxy.'
      },
      {
        id: 'star-system',
        level: 2,
        targetSpan: 12.75,
        dwellSec: 4.0,
        coalesceStage: 'l2-nebular-coalescence',
        pitch: 0.52,
        yawRate: 0.14,
        label: 'L2 · Nebula SPH',
        title: 'Protoplanetary Disk Coalescence',
        caption: 'Live WebGPU nebular coalescence condensing Fe, SiO₂, C & H₂O across the snow line into orbiting worlds.'
      },
      {
        id: 'protostar-mhd',
        level: 3,
        targetSpan: 9.85,
        dwellSec: 6.5,
        stellarMode: 'nebular-mhd',
        mhdMinSteps: 40,
        pitch: 0.34,
        yawRate: 0.18,
        label: 'L3 · Protostar MHD',
        title: '3D Resistive MHD Collapse & Bipolar Jets',
        caption: 'Self-gravitating magnetized molecular cloud winding helical B-field towers and magnetocentrifugal jets.'
      },
      {
        id: 'stellar-core',
        level: 3,
        targetSpan: 9.22,
        dwellSec: 7.0,
        stellarMode: 'fusion',
        cutawayAtSec: 3.1,
        pitch: 0.28,
        yawRate: 0.20,
        label: 'L3 · Star MPM',
        title: 'Thermonuclear Stellar Fusion Core',
        caption: 'Live 32³ MLS-MPM volumetric star — engaging 3D octant cutaway to reveal pp/CNO nuclear fusion.'
      },
      {
        id: 'ringed-giant',
        level: 4,
        role: 'ringed',
        dwellSec: 5.5,
        pitch: 0.28,
        yawRate: 0.17,
        label: 'L4 · Giant',
        title: 'Ringed Giant & Shadow Optics',
        caption: 'Oblate planet-on-ring umbra, ring-on-planet shadows, and icy back-scattering ring photometry.'
      },
      {
        id: 'active-comet',
        level: 4,
        role: 'comet',
        dwellSec: 5.5,
        pitch: 0.22,
        yawRate: 0.20,
        label: 'L4 · Comet',
        title: 'Active Comet & Anti-Solar Dual Tails',
        caption: 'Bilobed 3D SPH nucleus sublimating a straight CO⁺ ion tail and curved Keplerian dust syndyne.'
      },
      {
        id: 'terrestrial-world',
        level: 4,
        role: 'terrestrial',
        dwellSec: 3.5,
        coalesceStage: 'l4-planetary-sph',
        pitch: 0.24,
        yawRate: 0.18,
        label: 'L4 · Planet SPH',
        title: '3D SPH Planetary Coalescence & Geodynamo',
        caption: 'Live 10,240-parcel 3D GPU SPH iron catastrophe, magma ocean cooling, bimodal oceans & 3D Geodynamo.'
      },
      {
        id: 'planetary-surface',
        level: 4,
        surface: true,
        role: 'terrestrial',
        dwellSec: 18.0,
        abductCount: 3,
        maxAbductionSec: 34.0,
        pitch: 0.14,
        yawRate: 0.18,
        label: 'L4 · Surface UFO',
        title: 'Landed Surface & Tractor-Beam Abduction',
        caption: '1:1 SPH relief, 3D CFD clouds & alien biosphere — flying UFO overhead to abduct living creatures.'
      },
      {
        id: 'crystal-lattice',
        level: 5,
        targetSpan: -8.40,
        dwellSec: 5.5,
        pitch: 0.40,
        yawRate: 0.22,
        label: 'L5 · Crystal MD',
        title: 'Solid-State Crystal Lattice (WebGPU MD)',
        caption: 'Real-time WebGPU Velocity-Verlet atomic lattice dynamics sampled from planetary crust matter.'
      },
      {
        id: 'atomic-orbital',
        level: 6,
        targetSpan: -10.30,
        dwellSec: 5.0,
        pitch: 0.32,
        yawRate: 0.24,
        label: 'L6 · Atom QM',
        title: 'Relativistic Dirac–KS Atomic Orbital',
        caption: 'Self-consistent GPU quantum electron probability cloud, radial nodes, and spin-orbit structure.'
      },
      {
        id: 'atomic-nucleus',
        level: 7,
        targetSpan: -14.20,
        dwellSec: 5.5,
        pitch: 0.36,
        yawRate: 0.26,
        label: 'L7 · Nucleus',
        title: 'Atomic Nucleus & WKB Tunneling',
        caption: 'Femtometer Woods–Saxon nucleon core and quantum barrier tunneling — spanning all 40 orders of magnitude.'
      }
    ];
    return base.filter((st) => !st.role || resolveTourBodyForRole(st.role) > 0);
  }

  function getActiveTourStop() {
    if (!tourState.active || tourState.stops.length === 0) return null;
    return tourState.stops[Math.max(0, Math.min(tourState.stops.length - 1, tourState.stopIndex))] || null;
  }

  function isTourWaitingForCoalescence(stop) {
    if (!stop || tourState.phase !== 'dwell') return false;
    if (tourState.pendingPrep) return true;
    const activeGen = physics.activeGenesisStage;
    if (stop.coalesceStage && activeGen?.stage === stop.coalesceStage && tourState.genesisWaitSec < 95.0) {
      return true;
    }
    if (stop.id === 'terrestrial-world' && tourState.wantCoalescence
      && (physics.planetaryCoolingHeat || 0) > 0.14 && tourState.genesisWaitSec < 110.0) {
      return true;
    }
    if (stop.id === 'protostar-mhd' && tourState.wantCoalescence && physics.nebulaMhdSession) {
      const mhdDoneSteps = (physics.nebulaMhdSession.stepIndex || 0) - tourState.mhdStartStep;
      if (mhdDoneSteps < (stop.mhdMinSteps || 40) && tourState.genesisWaitSec < 22.0) {
        return true;
      }
    }
    return false;
  }

  function computeTourStopProgress(stop) {
    if (!stop) return 0;
    if (stop.surface) {
      if (tourState.surfaceEntering || !tourState.surfaceReady) return 0.12;
      const targetCnt = tourState.abductionTargetCount ?? (stop.abductCount || 3);
      if (targetCnt > 0) {
        const abSoFar = Math.max(0, abductedSpecimens.length - tourState.abductionStartCount);
        const abFrac = Math.min(1, abSoFar / targetCnt);
        const postFrac = abSoFar >= targetCnt ? Math.min(1, tourState.abductionPostHoldSec / 2.2) : 0;
        return Math.max(0.12, Math.min(1, 0.12 + 0.78 * abFrac + 0.10 * postFrac));
      }
      return Math.max(0.12, Math.min(1, 0.12 + 0.88 * (tourState.dwellElapsedSec / Math.max(1, stop.dwellSec))));
    }
    if (tourState.phase === 'travel') {
      const target = stop.resolvedTargetSpan ?? stop.targetSpan ?? log10ViewSpanM;
      const totalDist = Math.max(0.25, Math.abs(target - tourState.travelStartSpan));
      const frac = 1.0 - Math.min(1.0, Math.abs(target - log10ViewSpanM) / totalDist);
      return Math.max(0.03, Math.min(0.22, frac * 0.22));
    }
    if (stop.coalesceStage) {
      const activeGen = physics.activeGenesisStage;
      if (activeGen?.stage === stop.coalesceStage) {
        const gp = Math.max(0, Math.min(1, Number(activeGen.progress) || 0));
        return Math.max(0.22, Math.min(0.84, 0.22 + 0.62 * gp));
      }
      if (stop.id === 'terrestrial-world' && tourState.wantCoalescence && (physics.planetaryCoolingHeat || 0) > 0.14) {
        const coolFrac = Math.max(0, Math.min(1, (0.52 - (physics.planetaryCoolingHeat || 0)) / 0.38));
        return Math.max(0.84, Math.min(0.92, 0.84 + 0.08 * coolFrac));
      }
      return Math.max(0.84, Math.min(1, 0.84 + 0.16 * (tourState.dwellElapsedSec / Math.max(1, stop.dwellSec))));
    }
    if (stop.id === 'protostar-mhd' && physics.nebulaMhdSession && tourState.wantCoalescence) {
      const mhdDoneSteps = Math.max(0, (physics.nebulaMhdSession.stepIndex || 0) - tourState.mhdStartStep);
      const mhdFrac = Math.min(1, mhdDoneSteps / Math.max(1, stop.mhdMinSteps || 40));
      const dwFrac = Math.min(1, tourState.dwellElapsedSec / Math.max(1, stop.dwellSec));
      return Math.max(0.22, Math.min(1, 0.22 + 0.78 * Math.min(mhdFrac, dwFrac)));
    }
    return Math.max(0.22, Math.min(1, 0.22 + 0.78 * (tourState.dwellElapsedSec / Math.max(1, stop.dwellSec))));
  }

  function getTourSnapshot() {
    const stop = getActiveTourStop();
    const abductedInStop = stop?.surface
      ? Math.max(0, abductedSpecimens.length - tourState.abductionStartCount)
      : 0;
    return {
      active: tourState.active,
      paused: tourState.paused,
      phase: tourState.phase,
      stopIndex: tourState.stopIndex,
      stopCount: tourState.stops.length,
      stopId: stop?.id ?? null,
      title: stop ? (stop.resolvedTitle || stop.title) : null,
      caption: stop ? (stop.resolvedCaption || stop.caption) : null,
      level: stop?.level ?? null,
      surface: Boolean(stop?.surface),
      progress: Number(computeTourStopProgress(stop).toFixed(3)),
      cutawayActive: Boolean(physics.stellarCutaway),
      coalesceStage: stop?.coalesceStage ?? null,
      coalescenceTriggered: Boolean(tourState.coalescenceTriggered),
      waitingForCoalescence: isTourWaitingForCoalescence(stop),
      abductedInStop,
      abductionTargetCount: stop?.surface ? (tourState.abductionTargetCount ?? (stop.abductCount || 3)) : 0,
      abductionTargetName: stop?.surface ? tourState.abductionTargetName : null,
      stops: tourState.stops.map((s) => s.id)
    };
  }

  function syncTourHud() {
    if (!tourHudEl) return;
    if (!tourState.active) {
      tourHudEl.classList.remove('active', 'paused');
      tourState.lastHudKey = '';
      return;
    }
    const stop = getActiveTourStop();
    if (!stop) return;
    tourHudEl.classList.add('active');
    tourHudEl.classList.toggle('paused', tourState.paused);
    if (topbarEl) {
      const tbRect = topbarEl.getBoundingClientRect();
      if (tbRect && tbRect.bottom > 10) {
        tourHudEl.style.top = `${Math.ceil(tbRect.bottom + 8)}px`;
      }
    }
    const total = tourState.stops.length;
    const badge = `STOP ${tourState.stopIndex + 1}/${total} · ${stop.label}`;
    const title = stop.resolvedTitle || stop.title;
    let caption = stop.resolvedCaption || stop.caption;
    if (tourState.paused) {
      caption = `Tour paused · ${caption}`;
    } else if (stop.surface && tourState.surfaceEntering) {
      caption = `Descending onto ${stop.resolvedBodyName || 'world'} sunlit 1:1 SPH biosphere…`;
    } else if (stop.surface && tourState.surfaceReady) {
      const targetCnt = tourState.abductionTargetCount ?? (stop.abductCount || 3);
      const abSoFar = Math.max(0, abductedSpecimens.length - tourState.abductionStartCount);
      if (targetCnt > 0 && abSoFar >= targetCnt) {
        caption = `🧬 Abducted ${abSoFar}/${targetCnt} creatures into UFO Cargo Bay — ascending to L5 Crystal Lattice…`;
      } else if (targetCnt > 0) {
        const tgtLbl = tourState.abductionTargetName || 'living creature';
        caption = spaceTractorOn
          ? `🛸 Tractor Beam locked on ${tgtLbl} — abducting (${abSoFar}/${targetCnt})…`
          : `🛸 Flying UFO toward ${tgtLbl} for abduction (${abSoFar}/${targetCnt})…`;
      } else {
        caption = `🛸 Surveying ${stop.resolvedBodyName || 'world'} 1:1 SPH geology & atmosphere…`;
      }
    } else if (tourState.phase === 'travel') {
      const target = stop.resolvedTargetSpan ?? stop.targetSpan ?? log10ViewSpanM;
      const dir = target > log10ViewSpanM ? 'Pulling out' : 'Gliding inward';
      caption = `${dir} across ${formatPhysicalSpan(log10ViewSpanM)} → ${title}…`;
    } else if (physics.activeGenesisStage) {
      const pct = Math.round(Math.max(0, Math.min(1, physics.activeGenesisStage.progress || 0)) * 100);
      caption = `Coalescing live GPU SPH (${pct}%) — ${physics.activeGenesisStage.detail || physics.activeGenesisStage.title}`;
    } else if (stop.id === 'protostar-mhd' && physics.nebulaMhdSession) {
      const mhdDone = Math.max(0, (physics.nebulaMhdSession.stepIndex || 0) - tourState.mhdStartStep);
      const mhdPct = Math.round(Math.min(1, mhdDone / Math.max(1, stop.mhdMinSteps || 40)) * 100);
      caption = `3D Resistive MHD cloud collapsing (${mhdPct}%) — helical B-field towers & bipolar jets launching…`;
    } else if (stop.id === 'stellar-core' && tourState.cutawayEngaged) {
      caption = '3D Octant Cutaway active — live pp/CNO thermonuclear fusion core & magnetic dynamo.';
    } else if (stop.id === 'terrestrial-world' && (physics.planetaryCoolingHeat || 0) > 0.14) {
      const coolPct = Math.round(Math.max(0, Math.min(1, (0.52 - (physics.planetaryCoolingHeat || 0)) / 0.38)) * 100);
      caption = `Cooling differentiated SPH magma ocean (${coolPct}%) into solid crust, oceans & 3D Geodynamo…`;
    }
    const pct = Math.round(computeTourStopProgress(stop) * 100);
    const key = `${badge}|${title}|${caption}|${tourState.paused ? 1 : 0}`;
    if (key !== tourState.lastHudKey) {
      tourState.lastHudKey = key;
      if (tourBadgeEl) tourBadgeEl.textContent = badge;
      if (tourTitleEl) tourTitleEl.textContent = title;
      if (tourCaptionEl) tourCaptionEl.textContent = caption;
      if (tourPauseBtn) {
        tourPauseBtn.textContent = tourState.paused ? '▶' : '⏸';
        tourPauseBtn.title = tourState.paused ? 'Resume tour progression' : 'Pause tour progression';
      }
    }
    if (tourBarFillEl) tourBarFillEl.style.width = `${Math.max(3, pct)}%`;
  }

  function stopTour() {
    const wasActive = autopilot || tourState.active;
    tourState.runToken += 1;
    autopilot = false;
    tourState.active = false;
    tourState.paused = false;
    tourState.surfaceEntering = false;
    tourState.surfaceReady = false;
    tourState.pendingPrep = false;
    tourState.coalescenceTriggered = false;
    tourState.coalescenceDone = false;
    tourState.abductionTargetOrgId = null;
    tourState.abductionTargetName = null;
    tourState.targetYaw = null;
    releaseTourSurfaceAutopilot();
    if (tourState.managedStellarMode) {
      tourState.managedStellarMode = false;
      userExplicitStellarOverride = false;
    }
    if (tourState.managedCutaway) {
      tourState.managedCutaway = false;
      tourState.cutawayEngaged = false;
      if (physics.stellarCutaway) {
        physics.setStellarCutaway(false);
        renderScaleControls();
      }
    }
    autopilotBtn?.classList.remove('active');
    if (autopilotBtn) autopilotBtn.textContent = '▶ Tour';
    syncTourHud();
    if (wasActive) renderNow(performance.now());
  }

  function triggerTourCoalescenceForStop(stop, token) {
    if (!stop || !stop.coalesceStage || !tourState.wantCoalescence || tourState.coalescenceTriggered) return null;
    tourState.coalescenceTriggered = true;
    // If the exact live coalescence stage is already actively running (e.g. kicked off on approach), watch it finish!
    if (physics.activeGenesisStage?.stage === stop.coalesceStage) {
      syncGenesisHud();
      syncTourHud();
      return null;
    }
    tourState.pendingPrep = true;
    const p = (async () => {
      if (stop.coalesceStage === 'l1-galaxy-collapse') {
        await physics.triggerGalaxyCoalescence();
      } else if (stop.coalesceStage === 'l2-nebular-coalescence') {
        await physics.triggerSolarCoalescence();
      } else if (stop.coalesceStage === 'l4-planetary-sph') {
        const bIdx = stop.resolvedBodyIndex > 0 ? stop.resolvedBodyIndex : resolveTourBodyForRole('terrestrial');
        if (bIdx > 0) {
          physics.setFocusedSolarBody(bIdx);
          await physics.triggerPlanetSphGenesisReplay({ bodyIndex: bIdx });
        }
      }
      if (token !== tourState.runToken || !tourState.active) return;
      selectDefaultTarget();
      renderScaleControls();
      syncGenesisHud();
      syncTourHud();
    })().finally(() => {
      if (token === tourState.runToken) tourState.pendingPrep = false;
    });
    return p;
  }

  function enterTourStop(index, { direction = 1, instant = false, triggerCoalescence = null } = {}) {
    if (!tourState.active || tourState.stops.length === 0) return null;
    const n = tourState.stops.length;
    let idx = ((index % n) + n) % n;
    let guard = 0;
    while (guard < n) {
      const cand = tourState.stops[idx];
      if (!cand.role || resolveTourBodyForRole(cand.role) > 0) break;
      idx = (((idx + (direction >= 0 ? 1 : -1)) % n) + n) % n;
      guard += 1;
    }
    const stop = tourState.stops[idx];
    if (!stop) return null;

    const token = ++tourState.runToken;
    tourState.stopIndex = idx;
    tourState.phase = 'travel';
    tourState.travelElapsedSec = 0;
    tourState.travelStartSpan = log10ViewSpanM;
    tourState.dwellElapsedSec = 0;
    tourState.genesisWaitSec = 0;
    tourState.coalescenceTriggered = false;
    tourState.coalescenceDone = false;
    tourState.wantCoalescence = triggerCoalescence != null ? Boolean(triggerCoalescence) : !instant;
    tourState.mhdStartStep = 0;
    tourState.surfaceReady = false;
    tourState.surfaceEntering = false;
    tourState.abductionStartCount = abductedSpecimens.length;
    tourState.abductionTargetCount = null;
    tourState.abductionTargetOrgId = null;
    tourState.abductionTargetName = null;
    tourState.abductionElapsedSec = 0;
    tourState.abductionPostHoldSec = 0;
    tourState.cutawayEngaged = false;
    tourState.pendingPrep = false;
    tourState.targetYaw = null;
    flyTargetLog10 = null;

    if (!stop.surface) {
      releaseTourSurfaceAutopilot();
    }
    if (tourState.managedStellarMode && stop.id !== 'protostar-mhd') {
      tourState.managedStellarMode = false;
      userExplicitStellarOverride = false;
    }
    if (tourState.managedCutaway && stop.id !== 'stellar-core') {
      tourState.managedCutaway = false;
      if (physics.stellarCutaway) {
        physics.setStellarCutaway(false);
        renderScaleControls();
      }
    }
    if (physics.surfaceActive && !stop.surface) {
      exitSurfaceViewUi({ keepTour: true });
      tourState.travelStartSpan = log10ViewSpanM;
    }

    const cat = physics.getActiveSystemCatalog();
    stop.resolvedBodyIndex = null;
    stop.resolvedBodyName = null;
    stop.resolvedTitle = stop.title;
    stop.resolvedCaption = stop.caption;
    stop.resolvedTargetSpan = stop.targetSpan ?? log10ViewSpanM;

    if (stop.id === 'protostar-mhd') {
      userExplicitStellarOverride = true;
      tourState.managedStellarMode = true;
      physics.setFocusedSolarBody(0);
      const starSpec = cat[0] || null;
      const starName = starSpec?.name || 'Host Star';
      stop.resolvedBodyIndex = 0;
      stop.resolvedBodyName = starName;
      stop.resolvedTitle = `${starName} — Protostellar MHD Collapse`;
      if (starSpec) {
        stop.resolvedTargetSpan = Math.max(8.8, Math.min(10.8, idealBodyFramingLog10Span(starSpec) + 0.08));
      }
      tourState.pendingPrep = true;
      const mhdPromise = physics.setStellarMode('nebular-mhd', { reset: tourState.wantCoalescence }).then(() => {
        if (token !== tourState.runToken || !tourState.active) return;
        tourState.mhdStartStep = physics.nebulaMhdSession?.stepIndex || 0;
        renderScaleControls();
      }).finally(() => {
        if (token === tourState.runToken) tourState.pendingPrep = false;
      });
      if (instant) {
        return mhdPromise.then(async () => {
          if (token !== tourState.runToken || !tourState.active) return;
          log10ViewSpanM = stop.resolvedTargetSpan;
          camState.pitch = stop.pitch;
          await warmVisibleLevels(log10ViewSpanM);
          tourState.phase = 'dwell';
          tourState.dwellElapsedSec = 0;
          syncTourHud();
        });
      }
      syncTourHud();
      return mhdPromise;
    }
    if (stop.id === 'stellar-core') {
      userExplicitStellarOverride = false;
      physics.setFocusedSolarBody(0);
      const starSpec = cat[0] || null;
      const starName = starSpec?.name || 'Host Star';
      stop.resolvedBodyIndex = 0;
      stop.resolvedBodyName = starName;
      stop.resolvedTitle = `${starName} — Stellar Fusion Core`;
      if (starSpec) {
        stop.resolvedTargetSpan = Math.max(8.2, Math.min(11.0, idealBodyFramingLog10Span(starSpec) - 0.16));
      }
      tourState.pendingPrep = true;
      const starPromise = (async () => {
        if (physics.stellarMode !== 'fusion') {
          await physics.setStellarMode('fusion');
        }
        await physics.syncStellarRegimeForStar(null, { initializeNow: true });
        if (token === tourState.runToken && tourState.active) renderScaleControls();
      })().finally(() => {
        if (token === tourState.runToken) tourState.pendingPrep = false;
      });
      if (instant) {
        return starPromise.then(async () => {
          if (token !== tourState.runToken || !tourState.active) return;
          log10ViewSpanM = stop.resolvedTargetSpan;
          camState.pitch = stop.pitch;
          await warmVisibleLevels(log10ViewSpanM);
          tourState.phase = 'dwell';
          tourState.dwellElapsedSec = 0;
          syncTourHud();
        });
      }
      syncTourHud();
      return starPromise;
    } else if (stop.role) {
      const bIdx = resolveTourBodyForRole(stop.role);
      const spec = bIdx > 0 ? cat[bIdx] : null;
      stop.resolvedBodyIndex = bIdx;
      stop.resolvedBodyName = spec?.name || 'World';
      if (spec) {
        stop.resolvedTargetSpan = idealPlanetaryFramingLog10Span(spec);
        if (stop.id === 'ringed-giant') stop.resolvedTitle = `${spec.name} — Ringed Giant & Shadows`;
        else if (stop.id === 'terrestrial-world') stop.resolvedTitle = `${spec.name} — 3D SPH Coalescence & Geodynamo`;
        else if (stop.id === 'active-comet') stop.resolvedTitle = `${spec.name} — Anti-Solar Dual Tails`;
        else if (stop.id === 'planetary-surface') stop.resolvedTitle = `${spec.name} Surface — UFO Creature Abduction`;
      }
      if (stop.surface) {
        tourState.surfaceEntering = true;
        tourState.pendingPrep = true;
        const landingSite = pickSunlitLivingLandingSite(bIdx);
        const enterPromise = enterSurfaceViewUi({
          bodyIndex: bIdx,
          landingSite,
          initialVehicle: 'ufo',
          keepTour: true
        }).then(() => {
          if (token !== tourState.runToken || !tourState.active) return;
          if (physics.surfaceSession) {
            if (physics.surfaceSession.activeVehicle !== 'ufo') physics.setSurfaceVehicle('ufo');
            if (physics.surfaceSession.cameraMode !== 'third-person') physics.setSurfaceCameraMode('third-person');
            const aliveInit = (physics.surfaceSession.getOrganisms?.() || []).filter((o) => !o.abducted);
            tourState.abductionTargetCount = Math.min(stop.abductCount || 3, aliveInit.length);
          } else {
            tourState.abductionTargetCount = 0;
          }
          tourState.abductionStartCount = abductedSpecimens.length;
          tourState.surfaceEntering = false;
          tourState.surfaceReady = true;
          tourState.pendingPrep = false;
          tourState.phase = 'dwell';
          tourState.dwellElapsedSec = 0;
          syncTourHud();
        }).catch(() => {
          if (token !== tourState.runToken) return;
          tourState.surfaceEntering = false;
          tourState.pendingPrep = false;
        });
        syncTourHud();
        return enterPromise;
      }
      if (bIdx > 0) {
        physics.setFocusedSolarBody(bIdx);
        tourState.pendingPrep = true;
        const prepPromise = (async () => {
          await physics.ensureLevelInitialized(2);
          if (token !== tourState.runToken || !tourState.active) return;
          physics.setFocusedSolarBody(bIdx);
          const wantFreshSph = Boolean(stop.coalesceStage === 'l4-planetary-sph' && tourState.wantCoalescence);
          if (wantFreshSph) {
            await physics.triggerPlanetSphGenesisReplay({ bodyIndex: bIdx });
            tourState.coalescenceTriggered = true;
          } else {
            await physics.initPlanetaryInterior({ bodyIndex: bIdx, observeLive: true });
          }
          if (token !== tourState.runToken || !tourState.active) return;
          if (physics.solarEngine && bIdx > 0) {
            const fSt = physics.solarEngine.getMassiveBodyState64(bIdx);
            const sSt = physics.solarEngine.getMassiveBodyState64(0);
            const sunYaw = Math.atan2(sSt.posAu[0] - fSt.posAu[0], sSt.posAu[2] - fSt.posAu[2]);
            tourState.targetYaw = sunYaw - 0.92;
          }
          renderScaleControls();
          syncGenesisHud();
        })().finally(() => {
          if (token === tourState.runToken) tourState.pendingPrep = false;
        });
        if (instant) {
          return prepPromise.then(async () => {
            if (token !== tourState.runToken || !tourState.active) return;
            log10ViewSpanM = stop.resolvedTargetSpan;
            if (tourState.targetYaw != null) camState.yaw = tourState.targetYaw;
            camState.pitch = stop.pitch;
            await warmVisibleLevels(log10ViewSpanM);
            tourState.phase = 'dwell';
            tourState.dwellElapsedSec = 0;
            syncTourHud();
          });
        }
        syncTourHud();
        return prepPromise;
      }
    } else if (stop.level === 0 || stop.level === 1 || stop.level === 2 || stop.level >= 5) {
      void warmVisibleLevels(stop.resolvedTargetSpan);
    }

    if (instant) {
      log10ViewSpanM = stop.resolvedTargetSpan;
      camState.pitch = stop.pitch;
      tourState.phase = 'dwell';
      tourState.dwellElapsedSec = 0;
      const p = warmVisibleLevels(log10ViewSpanM).then(async () => {
        if (token !== tourState.runToken || !tourState.active) return;
        const cp = triggerTourCoalescenceForStop(stop, token);
        if (cp && typeof cp.then === 'function') await cp;
        if (token !== tourState.runToken || !tourState.active) return;
        tourState.pendingPrep = false;
        syncTourHud();
      });
      syncTourHud();
      return p;
    }

    syncTourHud();
    return null;
  }

  function startTour(startIndex = 0) {
    if (ufoFlight.mode === 'ufo') setGlobalFlightMode('orbit');
    if (!running) {
      running = true;
      if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
      statusDot?.classList.remove('paused');
    }
    if (topbarEl?.classList.contains('mobile-tools-open')) {
      topbarEl.classList.remove('mobile-tools-open');
      mobileToolsBtn?.classList.remove('active');
      mobileToolsBtn?.setAttribute('aria-expanded', 'false');
    }
    tourState.stops = buildTourStops();
    tourState.active = true;
    tourState.paused = false;
    autopilot = true;
    autopilotBtn?.classList.add('active');
    if (autopilotBtn) autopilotBtn.textContent = '⏹ Stop Tour';
    void enterTourStop(startIndex, { direction: 1, instant: false });
    syncTourHud();
    return getTourSnapshot();
  }

  function advanceTourStop(delta = 1) {
    if (!tourState.active) return startTour(0);
    tourState.paused = false;
    void enterTourStop(tourState.stopIndex + delta, { direction: delta >= 0 ? 1 : -1, instant: false });
    return getTourSnapshot();
  }

  function toggleTourPause() {
    if (!tourState.active) return getTourSnapshot();
    tourState.paused = !tourState.paused;
    if (tourState.paused && physics.surfaceActive) {
      physics.setSurfaceControls({
        forward: false, backward: false, left: false, right: false,
        jump: false, down: false, turbo: false, yawLeft: false, yawRight: false,
        moveX: 0, moveY: 0
      });
    }
    syncTourHud();
    return getTourSnapshot();
  }

  async function goToTourStop(indexOrId, { instant = false, triggerCoalescence = null } = {}) {
    if (!tourState.active) startTour(0);
    let idx = Number.isInteger(indexOrId) ? indexOrId : tourState.stops.findIndex((s) => s.id === String(indexOrId));
    if (idx < 0) idx = 0;
    tourState.paused = false;
    const p = enterTourStop(idx, { direction: 1, instant, triggerCoalescence });
    if (p && typeof p.then === 'function') await p;
    if (instant) {
      const nextLvl = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
        focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
        focusedBodyIsStar: isFocusedSolarBodyStar(),
        focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
        galaxyBranch: physics.galaxyBranch
      });
      if (!physics.surfaceActive && nextLvl !== currentLevel) {
        currentLevel = nextLvl;
        selectDefaultTarget();
        syncScaleChrome();
      }
      renderNow(performance.now());
    }
    syncTourHud();
    return getTourSnapshot();
  }

  function stepTourSurfaceAbduction(dtSec, stop) {
    const sess = physics.surfaceSession;
    if (!sess) return;
    if (sess.activeVehicle !== 'ufo') physics.setSurfaceVehicle('ufo');
    if (sess.cameraMode !== 'third-person') physics.setSurfaceCameraMode('third-person');

    const alive = (sess.getOrganisms?.() || []).filter((o) => !o.abducted && Array.isArray(o.pos));
    if (tourState.abductionTargetCount == null) {
      tourState.abductionTargetCount = Math.min(stop.abductCount || 3, alive.length);
    }
    const targetCnt = tourState.abductionTargetCount;
    const abductedSoFar = Math.max(0, abductedSpecimens.length - tourState.abductionStartCount);
    tourState.abductionElapsedSec += dtSec;

    const maxSec = stop.maxAbductionSec || 34.0;
    if (targetCnt > 0 && abductedSoFar < targetCnt && alive.length > 0 && tourState.abductionElapsedSec < maxSec) {
      const ck = sess.getCheckpoint?.() || null;
      const ufoPos = ck?.ufoPos || physics.surfaceTelemetry?.ufoPos || [0, 26, 0];
      const ufoYaw = Number.isFinite(ck?.ufoYaw) ? ck.ufoYaw : (physics.surfaceTelemetry?.ufoYaw || 0);

      // Keep tracking the currently targeted creature until abducted; otherwise lock nearest prioritizing fauna!
      let targetOrg = tourState.abductionTargetOrgId
        ? alive.find((o) => o.id === tourState.abductionTargetOrgId)
        : null;
      if (!targetOrg) {
        let bestSc = 1e9;
        for (const o of alive) {
          const hd = Math.hypot(o.pos[0] - ufoPos[0], o.pos[2] - ufoPos[2]);
          const kindWeight = o.kingdom === 'fauna' ? 0.55 : (o.kingdom === 'fungi' ? 0.85 : 1.05);
          const sc = hd * kindWeight;
          if (sc < bestSc) {
            bestSc = sc;
            targetOrg = o;
          }
        }
      }
      if (targetOrg) {
        tourState.abductionTargetOrgId = targetOrg.id;
        tourState.abductionTargetName = targetOrg.speciesRecord?.commonName
          || targetOrg.speciesRecord?.speciesName
          || targetOrg.name
          || (targetOrg.kingdom === 'fauna' ? 'Alien Fauna' : 'Alien Organism');

        const dx = targetOrg.pos[0] - ufoPos[0];
        const dz = targetOrg.pos[2] - ufoPos[2];
        const distXZ = Math.hypot(dx, dz);
        if (distXZ > 2.5) {
          const desiredYaw = Math.atan2(dx, dz);
          const dYaw = Math.atan2(Math.sin(desiredYaw - ufoYaw), Math.cos(desiredYaw - ufoYaw));
          const maxTurn = 2.6 * dtSec;
          physics.addSurfaceLookDelta(Math.max(-maxTurn, Math.min(maxTurn, dYaw)), 0);
        } else {
          physics.addSurfaceLookDelta(dtSec * 0.24, 0);
        }

        // Transform world XZ displacement into UFO's exact local (fwd, right) thrust basis!
        const sy = Math.sin(ufoYaw);
        const cy = Math.cos(ufoYaw);
        const localFwd = dx * sy + dz * cy;
        const localRight = dx * (-cy) + dz * sy;
        const gain = distXZ > 14.0 ? 14.0 : 8.5;
        const moveY = Math.max(-1, Math.min(1, localFwd / gain));
        const moveX = Math.max(-1, Math.min(1, localRight / gain));
        const desiredY = targetOrg.pos[1] + 13.5;
        const dy = desiredY - ufoPos[1];
        physics.setSurfaceControls({
          forward: false,
          backward: false,
          left: false,
          right: false,
          yawLeft: false,
          yawRight: false,
          moveX,
          moveY,
          jump: dy > 2.0,
          down: dy < -2.4,
          turbo: distXZ > 36.0
        });

        const wantBeam = distXZ < 28.0 || Boolean(targetOrg.abducting);
        if (wantBeam !== spaceTractorOn || (wantBeam && !tourState.managedSurfaceTractor)) {
          spaceTractorOn = wantBeam;
          physics.setSurfaceTractorBeam(wantBeam);
          tourState.managedSurfaceTractor = wantBeam;
          syncWeaponControlsUi();
        }
      }
      tourState.dwellElapsedSec = Math.min(
        stop.dwellSec * 0.86,
        stop.dwellSec * 0.86 * (abductedSoFar / Math.max(1, targetCnt))
      );
      return;
    }

    // Done abducting (or sterile world / safety ceiling reached): release controls & tractor beam, hold briefly, then lift off!
    releaseTourSurfaceAutopilot();
    physics.addSurfaceLookDelta(dtSec * (stop.yawRate || 0.20), 0);
    tourState.abductionPostHoldSec += dtSec;
    tourState.dwellElapsedSec += dtSec;
    const holdTarget = targetCnt > 0 ? 2.2 : 5.5;
    if (tourState.abductionPostHoldSec >= holdTarget) {
      void enterTourStop(tourState.stopIndex + 1, { direction: 1, instant: false });
    }
  }

  function stepTour(dtSec) {
    if (!tourState.active || !autopilot) return;
    const stop = getActiveTourStop();
    if (!stop) {
      stopTour();
      return;
    }

    if (!physics.surfaceActive) {
      const distAlpha = 1 - Math.exp(-dtSec * 3.0);
      camState.dist += (18.0 - camState.dist) * distAlpha;
    }

    if (tourState.paused) {
      if (!physics.surfaceActive && !pointerDown) camState.yaw += dtSec * 0.08;
      syncTourHud();
      return;
    }

    if (stop.surface) {
      if (tourState.surfaceReady && physics.surfaceActive) {
        stepTourSurfaceAbduction(dtSec, stop);
      }
      syncTourHud();
      return;
    }

    const targetSpan = stop.resolvedTargetSpan ?? stop.targetSpan ?? log10ViewSpanM;
    const camEase = 1 - Math.exp(-dtSec * 2.6);

    if (tourState.phase === 'travel') {
      const diff = targetSpan - log10ViewSpanM;
      const speed = Math.max(1.45, Math.min(11.5, Math.abs(diff) * 1.85));
      const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dtSec);
      log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, log10ViewSpanM + step));
      zoomVelocityLog10PerSec = Math.abs(step) / Math.max(0.001, dtSec);
      void warmVisibleLevels(log10ViewSpanM);

      camState.pitch += (stop.pitch - camState.pitch) * camEase;
      if (tourState.targetYaw != null) {
        const dYaw = Math.atan2(Math.sin(tourState.targetYaw - camState.yaw), Math.cos(tourState.targetYaw - camState.yaw));
        camState.yaw += dYaw * camEase;
      } else {
        camState.yaw += dtSec * (stop.yawRate || 0.15) * 0.65;
      }
      tourState.travelElapsedSec += dtSec;

      if (Math.abs(targetSpan - log10ViewSpanM) < 0.035 && !tourState.pendingPrep) {
        log10ViewSpanM = targetSpan;
        tourState.phase = 'dwell';
        tourState.dwellElapsedSec = 0;
        tourState.genesisWaitSec = 0;
        if (stop.coalesceStage && tourState.wantCoalescence && !tourState.coalescenceTriggered) {
          void triggerTourCoalescenceForStop(stop, tourState.runToken);
        }
      }
    } else {
      camState.pitch += (stop.pitch - camState.pitch) * camEase;
      camState.yaw += dtSec * (stop.yawRate || 0.16);

      if (stop.id === 'stellar-core' && !tourState.cutawayEngaged && tourState.dwellElapsedSec >= (stop.cutawayAtSec || 3.1)) {
        tourState.cutawayEngaged = true;
        tourState.managedCutaway = true;
        physics.setStellarCutaway(true);
        renderScaleControls();
      }

      // Hold until live GPU coalescence / SPH differentiation & cooling finish completely (never cut off mid-sim!)
      const activeGen = physics.activeGenesisStage;
      if (stop.coalesceStage && tourState.coalescenceTriggered && !tourState.coalescenceDone
        && !tourState.pendingPrep && activeGen?.stage !== stop.coalesceStage) {
        tourState.coalescenceDone = true;
        // Once L2 protoplanetary disk crystallizes into planets, rebuild downstream stops for the newly formed catalog!
        if (stop.coalesceStage === 'l2-nebular-coalescence') {
          const rebuilt = buildTourStops();
          const curIdx = rebuilt.findIndex((s) => s.id === stop.id);
          if (curIdx >= 0) {
            tourState.stops = rebuilt;
            tourState.stopIndex = curIdx;
          }
          selectDefaultTarget();
          syncScaleChrome();
        }
      }

      if (isTourWaitingForCoalescence(stop)) {
        tourState.genesisWaitSec += dtSec;
      } else {
        tourState.dwellElapsedSec += dtSec;
      }

      if (tourState.dwellElapsedSec >= stop.dwellSec) {
        void enterTourStop(tourState.stopIndex + 1, { direction: 1, instant: false });
      }
    }
    syncTourHud();
  }

  tourPrevBtn?.addEventListener('click', () => advanceTourStop(-1));
  tourPauseBtn?.addEventListener('click', () => toggleTourPause());
  tourNextBtn?.addEventListener('click', () => advanceTourStop(1));
  tourStopBtn?.addEventListener('click', () => stopTour());

  surfaceQuickBtn?.addEventListener('click', () => {
    if (currentLevel === 2 && pickedGpuMote?.kind === 'solar-asteroid') {
      void enterSurfaceViewUi({ customBodySpec: buildCustomBodySpecFromAsteroidMote(pickedGpuMote) });
      return;
    }
    const targetIdx = currentLevel === 2 ? physics.focusedSolarBodyIndex : physics.planetaryBodyIndex;
    void enterSurfaceViewUi({ bodyIndex: targetIdx });
  });
  window.addEventListener('pagehide', () => { void physics.flushSurfaceCraters(); });
  window.addEventListener('beforeunload', () => { void physics.flushSurfaceCraters(); });
  surfaceSampleBtn?.addEventListener('click', () => {
    void sampleLocalSurfaceAndDiveToLattice();
  });
  for (const labAnchor of [surfaceMatLabBtn, surfaceDynamicsBtn, surfaceXenoBtn]) {
    labAnchor?.addEventListener('click', (ev) => {
      const href = labAnchor.getAttribute('href');
      if (href && exoBridge.openSiblingLab(href)) ev.preventDefault();
    });
  }
  surfaceJumpBtn?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    physics.setSurfaceControls({ jump: true });
    syncSurfaceHud();
  });
  const stopSurfaceJump = () => {
    if (physics.surfaceControls.jump) {
      physics.setSurfaceControls({ jump: false });
      syncSurfaceHud();
    }
  };
  surfaceJumpBtn?.addEventListener('pointerup', stopSurfaceJump);
  surfaceJumpBtn?.addEventListener('pointerleave', stopSurfaceJump);
  surfaceJumpBtn?.addEventListener('pointercancel', stopSurfaceJump);
  surfaceDescendBtn?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    physics.setSurfaceControls({ down: true });
    syncSurfaceHud();
  });
  const stopSurfaceDescend = () => {
    if (physics.surfaceControls.down) {
      physics.setSurfaceControls({ down: false });
      syncSurfaceHud();
    }
  };
  surfaceDescendBtn?.addEventListener('pointerup', stopSurfaceDescend);
  surfaceDescendBtn?.addEventListener('pointerleave', stopSurfaceDescend);
  surfaceDescendBtn?.addEventListener('pointercancel', stopSurfaceDescend);
  surfaceVehicleBtn?.addEventListener('click', () => cycleSurfaceVehicle());
  surfaceCamBtn?.addEventListener('click', () => toggleCockpitView());
  surfaceOrbitBtn?.addEventListener('click', () => exitSurfaceViewUi());

  // Wire Cosmic UFO Cockpit, Embedded Workshop, WebXR, Seedable Share-Link, PeerCompute Multiplayer Room, Rim Weapons & Von Neumann Probes!
  cockpitTopBtn?.addEventListener('click', () => toggleCockpitView());
  workshopTopBtn?.addEventListener('click', () => openWorkshopFromUniverses());

  function buildUniversesXrPanelModel() {
    const activeTab = xrPanel.getActiveTab();
    const cat = physics.getActiveSystemCatalog?.() || [];
    const focusBody = cat[physics.focusedSolarBodyIndex] || cat[0];
    const scaleMeta = UNIVERSES_SCALES[currentLevel] || { shortName: `L${currentLevel}` };
    const subtitle = physics.surfaceActive
      ? `${focusBody?.name || 'Planet'} Surface • ${(physics.surfaceSession?.activeVehicle || 'ufo').toUpperCase()}`
      : `L${currentLevel} ${scaleMeta.shortName || ''} • 10^${log10ViewSpanM.toFixed(1)} m`;
    const surfTel = physics.surfaceTelemetry;
    const surfSpd = Math.round(Number(surfTel?.ufoSpeedMS ?? surfTel?.roverSpeedMS ?? surfTel?.droneSpeedMS ?? 0));
    const surfG = Number(physics.surfaceSession?.env?.gravityMS2 || 9.81).toFixed(1);
    const bimanualPinch = Boolean(xrController.getSnapshot()?.worldGrab?.mode === 'two-hand');
    const statusLine = bimanualPinch
      ? `PINCH-ZOOM: 10^${log10ViewSpanM.toFixed(2)} m  •  Spread hands to zoom 40 OOM  •  Twist to orbit`
      : (physics.surfaceActive
        ? `Alt ${Math.round(surfTel?.ufoAltitudeM || 0)}m • ${surfSpd}m/s • g=${surfG} • ${spaceWeaponMode.toUpperCase()}`
        : `Focus: ${focusBody?.name || 'Universe'} • EM:${emSensorState.preset.toUpperCase()} • ${running ? `${timeScale}×` : 'PAUSED'}`);
    const tgtSpec = xrTargetedBody && Number.isInteger(xrTargetedBody.bodyIndex) ? cat[xrTargetedBody.bodyIndex] : null;
    const tgtMetrics = tgtSpec && Number.isFinite(tgtSpec.radiusKm)
      ? ` (R=${Math.round(tgtSpec.radiusKm).toLocaleString()} km${Number.isFinite(tgtSpec.gravityMS2) ? `, g=${tgtSpec.gravityMS2.toFixed(1)} m/s²` : ''})`
      : '';
    const hoverHint = xrTargetedBody
      ? `Target Lock: ${xrTargetedBody.name || xrTargetedBody.id}${tgtMetrics} — Trigger: Focus · A: Land`
      : '';

    let buttons = [];
    let columns = 4;
    if (activeTab === 'scales') {
      const scaleLabels = [
        ['L0 Cosmic Web', '10^25 m'],
        ['L1 Galaxy', '10^21 m'],
        ['L2 Solar Sys', '10^12 m'],
        ['L3 Star Core', '10^9 m'],
        ['L4 Planet', '10^7 m'],
        ['L5 Crystal MD', '10^-9 m'],
        ['L6 Atom QM', '10^-10 m'],
        ['L7 Nucleus', '10^-15 m']
      ];
      buttons = scaleLabels.map(([label, sub], idx) => ({
        id: `scale:${idx}`,
        label,
        sublabel: sub,
        active: !physics.surfaceActive && currentLevel === idx
      }));
      buttons.push(
        {
          id: 'act:land-toggle',
          label: physics.surfaceActive ? 'Return to Orbit' : 'Land on Planet',
          sublabel: physics.surfaceActive ? 'Launch to L4' : (focusBody?.name || 'Surface'),
          tone: 'primary',
          active: physics.surfaceActive
        },
        { id: 'act:zoom-in', label: 'Zoom In (+)', sublabel: '10× Closer' },
        { id: 'act:zoom-out', label: 'Zoom Out (-)', sublabel: '10× Wider' },
        { id: 'act:new-seed', label: 'New Cosmos', sublabel: 'Random Seed' }
      );
    } else if (activeTab === 'bodies') {
      const bodyList = cat.slice(0, 10);
      buttons = bodyList.map((b, idx) => ({
        id: `body:${idx}`,
        label: String(b.name || b.id || `Body ${idx}`).slice(0, 15),
        sublabel: b.isStar ? 'Host Star' : `${Number(b.aAu || 0).toFixed(2)} AU`,
        active: physics.focusedSolarBodyIndex === idx
      }));
      buttons.push(
        {
          id: 'act:land-toggle',
          label: physics.surfaceActive ? 'Return to Orbit' : 'Land Here',
          sublabel: focusBody?.name || 'Planet',
          tone: 'primary'
        },
        { id: 'act:recenter', label: 'Recenter', sublabel: 'Reset View' }
      );
    } else if (activeTab === 'craft') {
      const veh = physics.surfaceSession?.activeVehicle || 'ufo';
      buttons = [
        { id: 'veh:cycle', label: `Vehicle: ${veh.toUpperCase()}`, sublabel: 'UFO / Rover / Drone', active: physics.surfaceActive },
        { id: 'veh:cockpit', label: 'Cockpit / Chase', sublabel: 'Camera View', active: Boolean(cosmicCockpitMode || physics.surfaceSession?.cameraMode === 'first-person') },
        { id: 'wpn:laser', label: 'EM Laser', sublabel: 'Trigger Beam', active: spaceWeaponMode === 'laser' },
        { id: 'wpn:tractor', label: 'Tractor Beam', sublabel: spaceTractorOn ? 'ACTIVE' : 'Standby', active: spaceTractorOn },
        { id: 'wpn:missile', label: 'Launch Missile', sublabel: 'Ballistic', tone: 'danger' },
        { id: 'wpn:antimatter', label: 'Antimatter', sublabel: '511 keV Beam', active: spaceWeaponMode === 'antimatter' },
        { id: 'sim:pause', label: running ? 'Pause Sim' : 'Resume Sim', sublabel: running ? 'Live GPU' : 'Paused', active: running },
        { id: 'sim:speed', label: `Time: ${timeScale}×`, sublabel: 'Cycle Speed' },
        { id: 'act:land-toggle', label: physics.surfaceActive ? 'To Orbit' : 'Land UFO', sublabel: 'Surface Mode', tone: 'primary' },
        { id: 'act:probe', label: 'Deploy Probe', sublabel: `Fleet: ${kardashev.state.totalProbeCount || 0}` },
        { id: 'act:sol', label: 'Sol System', sublabel: 'Earth & Mars' },
        { id: 'vr:turn', label: `Turn: ${xrController.getTurnMode() === 'snap' ? 'Snap 30°' : 'Smooth'}`, sublabel: 'Right Stick X' }
      ];
    } else {
      const emKeys = [
        ['vis', 'Human Visible', '380–750 nm'],
        ['jwst', 'JWST Infrared', '1–20 μm'],
        ['ir', 'Thermal IR', '3.5–25 μm'],
        ['uv', 'UV / Aurora', '12–320 nm'],
        ['xray', 'X-Ray / Gamma', '1 pm–6 nm'],
        ['radio', '21cm Radio', '8 cm–6 m'],
        ['cmb', 'CMB Microwave', '0.6–10 mm']
      ];
      buttons = emKeys.map(([key, label, sub]) => ({
        id: `em:${key}`,
        label,
        sublabel: sub,
        active: emSensorState.preset === key
      }));
      buttons.push(
        { id: 'vr:turn', label: `Turn: ${xrController.getTurnMode() === 'snap' ? 'Snap 30°' : 'Smooth'}`, sublabel: 'Comfort Mode', active: xrController.getTurnMode() === 'snap' },
        { id: 'vr:dock', label: `Dock: ${xrPanel.getDockMode() === 'wrist' ? 'Wrist' : 'Float'}`, sublabel: 'Panel Anchor', active: xrPanel.getDockMode() === 'wrist' },
        { id: 'act:recenter', label: 'Recenter', sublabel: 'Reset VR Pose' },
        { id: 'sim:pause', label: running ? 'Pause Sim' : 'Play Sim', sublabel: running ? 'Running' : 'Paused' },
        { id: '__panel_exit__', label: 'Exit VR', sublabel: 'Back to 2D', tone: 'danger' }
      );
    }

    return {
      subtitle,
      statusLine,
      hoverHint,
      scaleProgress: (log10ViewSpanM - LOG10_SPAN_MIN) / Math.max(1e-4, LOG10_SPAN_MAX - LOG10_SPAN_MIN),
      footerHint: physics.surfaceActive
        ? 'L-Stick: Fly (Head-Dir)  •  R-Stick: Snap Turn / Alt  •  Trigger: Laser  •  Grip: Tractor  •  Y: Menu'
        : 'L-Stick: 3D Fly  •  R-Stick: Snap Turn / 40-OOM Zoom  •  Grip: Grab Space  •  2×Grip: Pinch Zoom  •  Y: Menu',
      columns,
      buttons
    };
  }

  function handleUniversesXrPanelClick(clickedId, headInfo, rigScale) {
    if (!clickedId) return;
    xrController.pulseHaptic('right', 0.45, 20);
    if (clickedId === '__panel_exit__') {
      void xrBridge.exitXr();
      return;
    }
    if (clickedId === '__panel_hide__') {
      xrController.setRadialMenuOpen(false);
      return;
    }
    if (clickedId.startsWith('scale:')) {
      const lvl = Number(clickedId.slice(6));
      if (Number.isInteger(lvl)) {
        if (physics.surfaceActive) exitSurfaceViewUi();
        xrSpaceOffset = [0, 0, 0];
        const cl = Math.max(0, Math.min(7, lvl));
        xrPanel.showBanner?.(`✓ Scale L${cl}: ${UNIVERSES_SCALES[cl]?.shortName || ''}`, 'success', 1900);
        void jumpToLevel(cl, true);
      }
      return;
    }
    if (clickedId.startsWith('body:')) {
      const idx = Number(clickedId.slice(5));
      if (Number.isInteger(idx)) {
        if (physics.surfaceActive) exitSurfaceViewUi();
        physics.setFocusedSolarBody(idx);
        const spec = getFocusedSolarBodySpec();
        if (spec) flyToLog10Span(idealBodyFramingLog10Span(spec));
        xrSpaceOffset = [0, 0, 0];
      }
      return;
    }
    if (clickedId === 'act:land-toggle') {
      if (physics.surfaceActive) {
        xrPanel.showBanner?.('✓ Launching Back to Orbital Space!', 'success', 2000);
        exitSurfaceViewUi();
      } else {
        const cat = physics.getActiveSystemCatalog();
        const landIdx = (physics.focusedSolarBodyIndex > 0 && !cat[physics.focusedSolarBodyIndex]?.isStar)
          ? physics.focusedSolarBodyIndex
          : physics.getDefaultPlanetIndex(cat);
        xrSpaceOffset = [0, 0, 0];
        xrPanel.showBanner?.(`✓ Touching Down on ${cat[landIdx]?.name || 'Planet'}...`, 'success', 2200);
        void enterSurfaceViewUi({ bodyIndex: landIdx });
      }
      return;
    }
    if (clickedId === 'act:zoom-in') {
      flyTargetLog10 = null;
      log10ViewSpanM = Math.max(LOG10_SPAN_MIN, log10ViewSpanM - 1.0);
      void warmVisibleLevels(log10ViewSpanM);
      return;
    }
    if (clickedId === 'act:zoom-out') {
      flyTargetLog10 = null;
      const xrSpanMax = Math.min(LOG10_SPAN_MAX, UNIVERSES_SCALES[0].log10SpanM + 0.25);
      log10ViewSpanM = Math.min(xrSpanMax, log10ViewSpanM + 1.0);
      void warmVisibleLevels(log10ViewSpanM);
      return;
    }
    if (clickedId === 'act:recenter') {
      xrSpaceOffset = [0, 0, 0];
      xrPanel.recenter(headInfo, rigScale, { centered: false });
      return;
    }
    if (clickedId === 'act:new-seed') {
      if (physics.surfaceActive) exitSurfaceViewUi();
      bigBangFlash = 0.7;
      xrSpaceOffset = [0, 0, 0];
      physics.setSeed((physics.seed + 7919) >>> 0);
      xrPanel.showBanner?.(`✓ New Cosmos Seed #${physics.seed}`, 'success', 2200);
      void physics.initCosmicWeb().then(() => {
        if (physics.galaxyEngine) void physics.initGalaxy();
        if (physics.solarEngine) void physics.initSolarSystem();
        selectDefaultTarget();
      });
      return;
    }
    if (clickedId === 'act:probe') {
      const cat = physics.getActiveSystemCatalog();
      const bId = cat[physics.focusedSolarBodyIndex]?.id || 'earth';
      syncKardashevSystemContext();
      kardashev.deployVonNeumannProbe({
        bodyId: bId,
        systemKey: getActiveSystemKey(),
        starPosGal: physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1],
        orbitRadius: 1.8 + Math.random() * 1.4
      });
      xrPanel.showBanner?.(`✓ Von Neumann Probe Deployed (${kardashev.state.totalProbeCount || 1} active)`, 'success', 2400);
      return;
    }
    if (clickedId === 'act:sol') {
      if (physics.surfaceActive) exitSurfaceViewUi();
      void physics.setUseSolReference?.(true);
      xrSpaceOffset = [0, 0, 0];
      return;
    }
    if (clickedId === 'veh:cycle') {
      if (physics.surfaceActive) {
        cycleSurfaceVehicle();
        const nextV = String(physics.surfaceSession?.activeVehicle || 'ufo').toUpperCase();
        xrPanel.showBanner?.(`✓ Active Craft: ${nextV}`, 'success', 2000);
      }
      return;
    }
    if (clickedId === 'veh:cockpit') {
      toggleCockpitView();
      const inCockpit = Boolean(cosmicCockpitMode || physics.surfaceSession?.cameraMode === 'first-person');
      xrPanel.showBanner?.(`✓ Camera: ${inCockpit ? '1st-Person Cockpit' : '3rd-Person Chase'}`, 'success', 1900);
      return;
    }
    if (clickedId === 'wpn:laser') {
      spaceWeaponMode = 'laser';
      physics.setSurfaceWeaponConfig({ mode: 'laser' });
      xrPanel.showBanner?.('✓ Weapon: Coherent EM Laser', 'success', 1800);
      return;
    }
    if (clickedId === 'wpn:antimatter') {
      spaceWeaponMode = 'antimatter';
      physics.setSurfaceWeaponConfig({ mode: 'antimatter' });
      xrPanel.showBanner?.('✓ Weapon: 511 keV Antimatter Beam', 'warn', 1800);
      return;
    }
    if (clickedId === 'wpn:tractor') {
      spaceTractorOn = !spaceTractorOn;
      physics.setSurfaceTractorBeam(spaceTractorOn);
      xrPanel.showBanner?.(`✓ Tractor Beam: ${spaceTractorOn ? 'ENGAGED' : 'STANDBY'}`, 'success', 1800);
      return;
    }
    if (clickedId === 'wpn:missile') {
      if (physics.surfaceActive) physics.launchSurfaceMissile({});
      else launchSpaceMissile();
      xrPanel.showBanner?.('✓ Ballistic Missile Launched!', 'warn', 2000);
      return;
    }
    if (clickedId === 'sim:pause') {
      running = !running;
      return;
    }
    if (clickedId === 'sim:speed') {
      const speeds = [1, 5, 25, 100];
      const idx = speeds.findIndex((s) => s > timeScale * 1.05);
      timeScale = idx >= 0 ? speeds[idx] : speeds[0];
      return;
    }
    if (clickedId.startsWith('em:')) {
      const pKey = clickedId.slice(3);
      const p = EM_SENSOR_PRESETS[pKey];
      if (p) setEmSensorWindow(p.min, p.max, { active: p.active, preset: pKey });
      return;
    }
    if (clickedId === 'vr:turn') {
      xrController.setTurnMode(xrController.getTurnMode() === 'snap' ? 'smooth' : 'snap');
      return;
    }
    if (clickedId === 'vr:dock') {
      xrPanel.setDockMode(xrPanel.getDockMode() === 'wrist' ? 'floating' : 'wrist', headInfo, rigScale);
    }
  }

  function computeUniversesXrRig(floorOffsetY) {
    if (physics.surfaceActive && physics.surfaceSession) {
      const sp = physics.surfaceSession.getCameraPose();
      const surfRigYaw = yawFacingDir(sp.target[0] - sp.eye[0], sp.target[2] - sp.eye[2]);
      return {
        rigOrigin: [sp.eye[0], sp.eye[1] - floorOffsetY, sp.eye[2]],
        rigQuat: quatFromYaw(surfRigYaw),
        rigScale: 1.0,
        surfRigYaw
      };
    }
    if (ufoFlight.mode === 'ufo') {
      const up = ufoFlight.getSpaceCameraPose({ cockpit: true });
      return {
        rigOrigin: [up.eye[0], up.eye[1] - floorOffsetY, up.eye[2]],
        rigQuat: quatFromYaw(yawFacingDir(up.target[0] - up.eye[0], up.target[2] - up.eye[2])),
        rigScale: 1.0,
        surfRigYaw: 0
      };
    }
    // Keep Space VR elevation near eye-level so planets/galaxies spawn dead-center in front of the headset!
    const xrPitch = Math.max(-0.42, Math.min(0.42, camState.pitch)) * 0.28;
    const cp = Math.cos(xrPitch), sp = Math.sin(xrPitch);
    const cy = Math.cos(camState.yaw), sy = Math.sin(camState.yaw);
    const rigScale = Math.max(0.35, camState.dist * 0.14);
    const baseEye = [
      camTarget[0] + camState.dist * cp * sy + xrSpaceOffset[0],
      camTarget[1] + camState.dist * sp + xrSpaceOffset[1],
      camTarget[2] + camState.dist * cp * cy + xrSpaceOffset[2]
    ];
    return {
      rigOrigin: [baseEye[0], baseEye[1] - floorOffsetY * rigScale, baseEye[2]],
      rigQuat: quatFromYaw(yawFacingDir(camTarget[0] - (baseEye[0] - xrSpaceOffset[0]), camTarget[2] - (baseEye[2] - xrSpaceOffset[2]))),
      rigScale,
      surfRigYaw: 0
    };
  }

  function onUniversesXrFrame(_t, eyeViews, pose, frame, refSpace, xrSession) {
    if (disposed) return;
    const nowMs = performance.now();
    const dtSec = lastXrFrameMs > 0
      ? Math.max(1 / 180, Math.min(1 / 20, (nowMs - lastXrFrameMs) * 0.001))
      : (1 / 72);
    lastXrFrameMs = nowMs;

    // Compose controller, hand-tracking & headset rig pose with real heading orientation (rigQuat)!
    const floorOffsetY = (eyeViews?.[0]?.refSpaceType === 'local' || eyeViews?.[0]?.refSpaceType === 'viewer') ? 0.0 : 1.5;
    const initRig = computeUniversesXrRig(floorOffsetY);
    const { rigOrigin, rigQuat, rigScale, surfRigYaw } = initRig;

    const snap = xrController.update(frame, refSpace, xrSession, {
      rigOrigin,
      rigQuat,
      rigScale,
      headPose: pose,
      dtSec,
      nowMs
    });

    // Left Y toggles the labeled 3D Spatial VR Cosmic Tablet on/off!
    if (snap.left.secondaryPressed) {
      const nowOpen = xrPanel.toggleOpen(snap.head, rigScale);
      xrController.setRadialMenuOpen(nowOpen);
    }

    // Update 3D Spatial VR Panel FIRST so panel clicks never leak into weapons or target locks!
    const panelRes = xrPanel.update({
      model: buildUniversesXrPanelModel(),
      head: snap.head,
      leftHand: snap.left,
      rightHand: snap.right,
      rigOrigin,
      rigQuat,
      rigScale
    });
    if (panelRes.hoveredChanged) xrController.pulseHaptic('right', 0.16, 8);
    if (panelRes.clickedId) {
      handleUniversesXrPanelClick(panelRes.clickedId, snap.head, rigScale);
    }

    // VR Right-Controller Laser Ray Picking in Space (L0-L5) when NOT pointing at the VR tablet!
    xrTargetedBody = null;
    let targetHitDist = null;
    let targetHitPos = null;
    if (!panelRes.panelCapturedInput && !physics.surfaceActive && snap.right.rayOrigin && snap.right.rayDir) {
      const ro = snap.right.rayOrigin;
      const rd = snap.right.rayDir;
      const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo) || [];
      let bestScore = Infinity;
      for (const t of targets) {
        if (!Array.isArray(t?.pos) || t.pos.length < 3) continue;
        const vx = t.pos[0] - ro[0], vy = t.pos[1] - ro[1], vz = t.pos[2] - ro[2];
        const proj = vx * rd[0] + vy * rd[1] + vz * rd[2];
        if (proj <= 0.1) continue;
        const perp = Math.hypot(vx - rd[0] * proj, vy - rd[1] * proj, vz - rd[2] * proj);
        const pickR = Math.max(0.45 * rigScale, (Number(t.radius) || 0.35) * 2.4, proj * 0.09);
        if (perp <= pickR && perp / pickR < bestScore) {
          bestScore = perp / pickR;
          xrTargetedBody = t;
          targetHitDist = Math.max(0.2, proj - (Number(t.radius) || 0.3));
          targetHitPos = [ro[0] + rd[0] * targetHitDist, ro[1] + rd[1] * targetHitDist, ro[2] + rd[2] * targetHitDist];
        }
      }
    }

    // Apply First-Class VR Locomotion, Comfort Snap-Turn & World-in-Hand 1H/2H Manipulation!
    let xrSpanChanged = false;
    if (physics.surfaceActive) {
      // Head-relative UFO / Rover movement: pushing Left Stick forward ALWAYS flies where your headset is looking!
      const rigFwd = [-Math.sin(surfRigYaw), 0, -Math.cos(surfRigYaw)];
      const rigRgt = [Math.cos(surfRigYaw), 0, -Math.sin(surfRigYaw)];
      const hFwd = snap.head.forwardFlat;
      const hRgt = snap.head.rightFlat;
      const sx = snap.left.thumbstick[0];
      const sy = -snap.left.thumbstick[1]; // +1 = forward
      const worldMoveX = hRgt[0] * sx + hFwd[0] * sy;
      const worldMoveZ = hRgt[2] * sx + hFwd[2] * sy;
      const localMoveX = worldMoveX * rigRgt[0] + worldMoveZ * rigRgt[2];
      const localMoveY = worldMoveX * rigFwd[0] + worldMoveZ * rigFwd[2];

      physics.setSurfaceControls({
        moveX: Math.max(-1, Math.min(1, localMoveX)),
        moveY: Math.max(-1, Math.min(1, localMoveY)),
        jump: snap.right.primaryDown || snap.right.thumbstick[1] < -0.35,
        down: snap.left.squeezeDown || snap.right.thumbstick[1] > 0.35,
        turbo: snap.left.triggerDown
      });
      // Right Stick X: Comfort 30° Snap-Turn (or Smooth Turn)!
      if (Math.abs(snap.turnDeltaYawRad) > 1e-5) {
        physics.addSurfaceLookDelta(-snap.turnDeltaYawRad, 0);
      }
      if (!panelRes.panelCapturedInput) {
        if (snap.right.triggerPressed) setFiringState(true);
        else if (snap.right.triggerReleased) setFiringState(false);
        if (snap.right.squeezePressed) {
          spaceTractorOn = !spaceTractorOn;
          physics.setSurfaceTractorBeam(spaceTractorOn);
          xrController.pulseHaptic('right', 0.45, 20);
        }
      } else if (snap.right.triggerReleased) {
        setFiringState(false);
      }
      if (snap.right.secondaryPressed) {
        exitSurfaceViewUi();
        xrController.pulseHaptic('right', 0.45, 25);
      }
      if (snap.twoHand.active) {
        physics.adjustSurfaceChaseDistance(1.0 / Math.max(0.6, Math.min(1.6, snap.twoHand.scaleRatio)));
      }
    } else {
      // Space Mode:
      //  - Left Stick: Pure head-relative 3D flight/strafe (zero accidental scale drift + planet surface clearance!)
      //  - Right Stick X: 30° Comfort Snap-Turn (or Smooth)
      //  - Right Stick Y: Progressive Smooth 41.75-OOM Cosmic Scale Zoom!
      //  - 1-Hand Grip: World-in-Hand 3D grab-pan; 2-Hand Grip: 41.75-OOM pinch-zoom + rotate!
      if (Math.abs(snap.left.thumbstick[0]) > 0.06 || Math.abs(snap.left.thumbstick[1]) > 0.06) {
        const flySpeed = 3.6 * rigScale * dtSec;
        const moveF = -snap.left.thumbstick[1] * flySpeed;
        const moveR = snap.left.thumbstick[0] * flySpeed;
        let nx = Math.max(-40, Math.min(40, xrSpaceOffset[0] + snap.head.forward[0] * moveF + snap.head.rightFlat[0] * moveR));
        let ny = Math.max(-25, Math.min(25, xrSpaceOffset[1] + snap.head.forward[1] * moveF));
        let nz = Math.max(-40, Math.min(40, xrSpaceOffset[2] + snap.head.forward[2] * moveF + snap.head.rightFlat[2] * moveR));
        // Prevent flying straight inside the solid globe of a planet or star at L3/L4!
        if (currentLevel === 4 || currentLevel === 3) {
          const xrPitchC = Math.max(-0.42, Math.min(0.42, camState.pitch)) * 0.28;
          const cpC = Math.cos(xrPitchC), spC = Math.sin(xrPitchC);
          const cyC = Math.cos(camState.yaw), syC = Math.sin(camState.yaw);
          const relX = camState.dist * cpC * syC + nx;
          const relY = camState.dist * spC + ny;
          const relZ = camState.dist * cpC * cyC + nz;
          const distFromCenter = Math.hypot(relX, relY, relZ);
          const minClearance = Math.max(7.2, camState.dist * 0.48);
          if (distFromCenter < minClearance && distFromCenter > 1e-4) {
            const push = minClearance / distFromCenter;
            nx = relX * push - camState.dist * cpC * syC;
            ny = relY * push - camState.dist * spC;
            nz = relZ * push - camState.dist * cpC * cyC;
          }
        }
        xrSpaceOffset[0] = nx;
        xrSpaceOffset[1] = ny;
        xrSpaceOffset[2] = nz;
      }
      if (Math.abs(snap.turnDeltaYawRad) > 1e-5) {
        camState.yaw += snap.turnDeltaYawRad;
      }
      const xrSpanMax = Math.min(LOG10_SPAN_MAX, UNIVERSES_SCALES[0].log10SpanM + 0.25);
      if (Math.abs(snap.right.thumbstick[1]) > 0.08) {
        flyTargetLog10 = null;
        const sy = snap.right.thumbstick[1];
        const mag = Math.abs(sy);
        const zoomRate = (2.2 + 6.4 * mag * mag) * Math.sign(sy);
        log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(xrSpanMax, log10ViewSpanM + zoomRate * dtSec));
        xrSpanChanged = true;
      }
      if (!panelRes.panelCapturedInput && snap.worldGrab.active) {
        xrSpaceOffset[0] = Math.max(-40, Math.min(40, xrSpaceOffset[0] + snap.worldGrab.deltaRigOrigin[0]));
        xrSpaceOffset[1] = Math.max(-25, Math.min(25, xrSpaceOffset[1] + snap.worldGrab.deltaRigOrigin[1]));
        xrSpaceOffset[2] = Math.max(-40, Math.min(40, xrSpaceOffset[2] + snap.worldGrab.deltaRigOrigin[2]));
        if (snap.worldGrab.mode === 'two-hand') {
          flyTargetLog10 = null;
          log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(xrSpanMax, log10ViewSpanM - Math.log10(snap.worldGrab.scaleRatio) * 1.8));
          camState.yaw += snap.worldGrab.deltaYaw;
          xrSpanChanged = true;
        }
      }
      if (!panelRes.panelCapturedInput) {
        // Trigger on a hovered planet/star focuses it cleanly; Trigger on open space fires weapon!
        if (snap.right.triggerPressed && xrTargetedBody) {
          if (Number.isInteger(xrTargetedBody.bodyIndex)) {
            physics.setFocusedSolarBody(xrTargetedBody.bodyIndex);
            const spec = getFocusedSolarBodySpec();
            if (spec) flyToLog10Span(idealBodyFramingLog10Span(spec));
            xrSpaceOffset = [0, 0, 0];
          } else if (Array.isArray(xrTargetedBody.pos)) {
            camTarget = [...xrTargetedBody.pos];
            xrSpaceOffset = [0, 0, 0];
          }
          xrController.pulseHaptic('right', 0.45, 22);
        } else if (snap.right.triggerPressed) {
          setFiringState(true);
        } else if (snap.right.triggerReleased) {
          setFiringState(false);
        }
        // A button on a hovered planet lands immediately; B button lands on focused planet!
        if (snap.right.primaryPressed && xrTargetedBody && Number.isInteger(xrTargetedBody.bodyIndex) && xrTargetedBody.bodyIndex > 0) {
          physics.setFocusedSolarBody(xrTargetedBody.bodyIndex);
          xrSpaceOffset = [0, 0, 0];
          void enterSurfaceViewUi({ bodyIndex: xrTargetedBody.bodyIndex });
          xrController.pulseHaptic('right', 0.55, 25);
        } else if (snap.right.secondaryPressed && (currentLevel === 2 || currentLevel === 4)) {
          const cat = physics.getActiveSystemCatalog();
          const landIdx = (physics.focusedSolarBodyIndex > 0 && !cat[physics.focusedSolarBodyIndex]?.isStar)
            ? physics.focusedSolarBodyIndex
            : physics.getDefaultPlanetIndex(cat);
          xrSpaceOffset = [0, 0, 0];
          void enterSurfaceViewUi({ bodyIndex: landIdx });
          xrController.pulseHaptic('right', 0.55, 25);
        }
      } else if (snap.right.triggerReleased) {
        setFiringState(false);
      }

      // Step smooth fly-to transitions (from Targets tab or planet focus) inside native XR too!
      if (flyTargetLog10 !== null) {
        const diff = flyTargetLog10 - log10ViewSpanM;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), Math.max(1.2, Math.abs(diff) * 3.4) * dtSec);
        log10ViewSpanM += step;
        zoomVelocityLog10PerSec = Math.abs(step) / Math.max(0.001, dtSec);
        if (Math.abs(flyTargetLog10 - log10ViewSpanM) < 0.015) {
          log10ViewSpanM = flyTargetLog10;
          flyTargetLog10 = null;
        }
        xrSpanChanged = true;
      }
      if (xrSpanChanged) {
        if (log10ViewSpanM > 9.5 && !physics.galaxyEngine) {
          void physics.ensureLevelInitialized(1);
        }
        if (log10ViewSpanM > 14.0 && !physics.cosmoSession) {
          void physics.ensureLevelInitialized(0);
        }
        void warmVisibleLevels(log10ViewSpanM);
      }

      // Transition primary scale regime cleanly as VR stick/pinch/fly-to crosses 41.75-OOM boundaries!
      const nextLvl = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
        focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
        focusedBodyIsStar: isFocusedSolarBodyStar(),
        focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
        galaxyBranch: physics.galaxyBranch
      });
      if (nextLvl !== currentLevel) {
        const prevLvl = currentLevel;
        currentLevel = nextLvl;
        pickedGpuMote = null;
        moteFocusLocked = false;
        targetFocusActive = false;
        camTarget = [0, 0, 0];
        camState.dist = 18.0;
        xrSpaceOffset = [0, 0, 0];
        if (prevLvl >= 2 && currentLevel <= 1) {
          handleLeaveStarSystem();
        }
        if (currentLevel === 4 && prevLvl !== 4) {
          orientCameraToSunlitPhase(physics.focusedSolarBodyIndex);
        }
        if (currentLevel === 3 && prevLvl !== 3 && !userExplicitStellarOverride) {
          void physics.syncStellarRegimeForStar(null, { initializeNow: true });
        }
        if (nextLvl > prevLvl) {
          if (currentLevel === 1 && prevLvl === 0 && (pendingHaloEnv || !physics.galaxyEngine)) {
            const envGo = pendingHaloEnv || physics.activeGalaxyEnv;
            pendingHaloEnv = null;
            void physics.initGalaxy({ galaxyEnvOverride: envGo, observeLive: true }).then(() => {
              selectDefaultTarget();
              syncScaleChrome();
              syncGenesisHud();
            });
          } else if (currentLevel === 2 && prevLvl <= 1 && physics.galaxyBranch !== 'smbh-core' && !physics.useSolReference && (pendingGalaxyStarSite || (!physics.solarEngine && physics.solarMode !== 'formation'))) {
            const siteGo = pendingGalaxyStarSite || physics.activeStarSite;
            pendingGalaxyStarSite = null;
            void physics.selectCausalStarSite({ ...siteGo, observeLive: true }).then(() => {
              syncKardashevSystemContext();
              selectDefaultTarget();
              syncScaleChrome();
              syncGenesisHud();
            });
          } else if (currentLevel === 4 && prevLvl <= 3 && !physics.surfaceActive) {
            const cat = physics.getActiveSystemCatalog();
            const targetIdx = (!cat[physics.focusedSolarBodyIndex]?.isStar && physics.focusedSolarBodyIndex > 0)
              ? physics.focusedSolarBodyIndex
              : physics.getDefaultPlanetIndex(cat);
            if (targetIdx > 0 && (!physics.planetaryResult || physics.planetaryBodyIndex !== targetIdx)) {
              physics.setFocusedSolarBody(targetIdx);
              void physics.initPlanetaryInterior({ bodyIndex: targetIdx, observeLive: true }).then(() => {
                orientCameraToSunlitPhase(targetIdx);
                selectDefaultTarget();
                syncScaleChrome();
                syncGenesisHud();
              });
            }
          }
        }
        selectDefaultTarget();
        syncScaleChrome();
        void warmVisibleLevels(log10ViewSpanM, { observeLive: nextLvl > prevLvl });
      }
    }

    // Recompute the final post-movement / post-snap-turn / post-scale-shift rig pose and sync
    // controllers, lasers, AND the 3D spatial VR tablet into exact unison with zero 1-frame lag!
    const finalRig = computeUniversesXrRig(floorOffsetY);
    lastXrFinalRig = finalRig;
    xrController.resyncRig({
      rigOrigin: finalRig.rigOrigin,
      rigQuat: finalRig.rigQuat,
      rigScale: finalRig.rigScale
    });
    xrPanel.syncWorldPose({
      rigOrigin: finalRig.rigOrigin,
      rigQuat: finalRig.rigQuat,
      rigScale: finalRig.rigScale,
      head: snap.head,
      leftHand: snap.left
    });

    let finalRightHitDist = targetHitDist;
    let finalRightHitPos = targetHitPos;
    let finalRightHitNormal = null;
    if (panelRes.hit) {
      const syncedPose = xrPanel.getPose();
      const syncedPos = syncedPose ? evaluateSpatialPanelPointAtUv(syncedPose, panelRes.hit.u, panelRes.hit.v) : null;
      if (syncedPos && snap.right.rayOrigin) {
        finalRightHitPos = syncedPos;
        finalRightHitDist = Math.hypot(
          syncedPos[0] - snap.right.rayOrigin[0],
          syncedPos[1] - snap.right.rayOrigin[1],
          syncedPos[2] - snap.right.rayOrigin[2]
        );
        finalRightHitNormal = syncedPose.normal;
      } else {
        finalRightHitDist = panelRes.hit.dist;
        finalRightHitPos = panelRes.hit.worldPos;
        finalRightHitNormal = panelRes.hit.normal;
      }
    }

    const spaceWeaponFx = (spaceWeaponFiring && !panelRes.panelCapturedInput && snap.right.rayOrigin && snap.right.rayDir)
      ? (() => {
        const beamLen = Number.isFinite(finalRightHitDist) && finalRightHitDist > 0.1
          ? finalRightHitDist
          : 18.0 * finalRig.rigScale;
        const endPt = finalRightHitPos || [
          snap.right.rayOrigin[0] + snap.right.rayDir[0] * beamLen,
          snap.right.rayOrigin[1] + snap.right.rayDir[1] * beamLen,
          snap.right.rayOrigin[2] + snap.right.rayDir[2] * beamLen
        ];
        return {
          mode: spaceWeaponMode === 'antimatter' ? 'antimatter' : 'laser',
          origin: [...snap.right.rayOrigin],
          hitPos: [...endPt],
          timeSec: nowMs * 0.001
        };
      })()
      : null;

    const baseOverlay = xrController.buildXrOverlayGeometry({
      rigScale: finalRig.rigScale,
      rightHitDist: finalRightHitDist,
      rightHitPos: finalRightHitPos,
      rightHitNormal: finalRightHitNormal,
      bimanualRing: (!panelRes.panelCapturedInput && snap.worldGrab.mode === 'two-hand' && snap.left.gripPos && snap.right.gripPos)
        ? { leftPos: [...snap.left.gripPos], rightPos: [...snap.right.gripPos], color: [0.32, 0.86, 1.0, 0.92] }
        : null,
      simToolFx: spaceWeaponFx,
      hideRadialWheel: true
    });
    const baseOverlayLines = baseOverlay?.lines || null;

    if (xrTargetedBody && baseOverlayLines) {
      const extra = [];
      appendXrTargetReticleLines(extra, xrTargetedBody.pos, Math.max(0.32 * finalRig.rigScale, (Number(xrTargetedBody.radius) || 0.3) * 1.45));
      const merged = new Float32Array(baseOverlayLines.length + extra.length);
      merged.set(baseOverlayLines, 0);
      merged.set(extra, baseOverlayLines.length);
      xrActiveOverlayLines = merged;
    } else {
      xrActiveOverlayLines = baseOverlayLines;
    }

    if (pose?.transform?.position) {
      xrLastHeadAvatar = {
        headPos: [...snap.head.pos],
        leftPos: snap.left.gripPos ? [...snap.left.gripPos] : null,
        rightPos: snap.right.gripPos ? [...snap.right.gripPos] : null
      };
    }

    // Single-flight 90/120 Hz Quest-safe physics stepping: never stack overlapping async GPU steps!
    if (running && !physics.busy) {
      const effTs = ufoMultiplayer.timescaleLocked ? 1.0 : timeScale;
      void physics.stepActiveRegimes(currentLevel, log10ViewSpanM, effTs);
      if (physics.surfaceActive && physics.surfaceSession && deployedMachines.count > 0) {
        const cat = physics.getActiveSystemCatalog();
        const bId = physics.surfaceBodySpec?.id || cat[physics.planetaryBodyIndex]?.id || 'earth';
        deployedMachines.stepSurfaceMachines(dtSec, {
          systemKey: getActiveSystemKey(),
          bodyId: bId,
          surfaceSession: physics.surfaceSession,
          climate: physics.surfaceClimate
        });
      }
    }

    for (let i = 0; i < eyeViews.length; i += 1) {
      const ev = eyeViews[i];
      renderNow(nowMs, {
        ...ev,
        rigOrigin: finalRig.rigOrigin,
        rigQuat: finalRig.rigQuat,
        rigScale: finalRig.rigScale,
        xrPanel: xrPanel.isOpen() ? xrPanel : null
      });
    }
  }

  xrTopBtn?.addEventListener('click', () => {
    void xrBridge.toggleXr(onUniversesXrFrame);
  });
  shareTopBtn?.addEventListener('click', async () => {
    const shareUrl = buildCurrentShareUrl();
    try {
      window.history?.replaceState?.(null, '', shareUrl);
      await navigator.clipboard?.writeText?.(shareUrl);
    } catch {}
    if (shareTopBtn) {
      shareTopBtn.textContent = '✓ Copied!';
      setTimeout(() => { if (shareTopBtn) shareTopBtn.textContent = '🔗 Share'; }, 1600);
    }
  });
  roomTopBtn?.addEventListener('click', () => {
    mpUi?.toggle?.();
  });

  if (surfaceWeaponBarEl) {
    for (const btn of surfaceWeaponBarEl.querySelectorAll('[data-weapon]')) {
      btn.addEventListener('click', () => {
        spaceWeaponMode = btn.dataset.weapon || 'laser';
        physics.setSurfaceWeaponConfig({ mode: spaceWeaponMode });
        syncWeaponControlsUi();
      });
    }
  }
  const setFiringState = (on) => {
    spaceWeaponFiring = Boolean(on);
    if (spaceWeaponMode === 'missile' && on) {
      if (physics.surfaceActive) {
        const launched = physics.launchSurfaceMissile({});
        if (launched && ufoMultiplayer.isConnected) ufoMultiplayer.broadcastMissileLaunch(launched);
      } else if (currentLevel === 2 || currentLevel === 4) {
        launchSpaceMissile();
      }
      spaceWeaponFiring = false;
    } else {
      physics.setSurfaceWeaponFire({ firing: spaceWeaponFiring });
    }
    syncWeaponControlsUi();
  };
  weaponFireBtn?.addEventListener('pointerdown', (e) => { e.preventDefault(); setFiringState(true); });
  weaponFireBtn?.addEventListener('pointerup', () => setFiringState(false));
  weaponFireBtn?.addEventListener('pointerleave', () => setFiringState(false));
  tractorBtn?.addEventListener('click', () => {
    spaceTractorOn = !spaceTractorOn;
    physics.setSurfaceTractorBeam(spaceTractorOn);
    syncWeaponControlsUi();
  });
  lambdaSlider?.addEventListener('input', (e) => {
    spaceLambdaLog10 = Number(e.target.value);
    physics.setSurfaceWeaponConfig({ log10WavelengthM: spaceLambdaLog10 });
    syncWeaponControlsUi();
  });
  powerSlider?.addEventListener('input', (e) => {
    const exp = Number(e.target.value);
    spacePowerW = Math.min(kardashev.state.maxPowerW, Math.pow(10, exp));
    physics.setSurfaceWeaponConfig({ powerW: spacePowerW, maxPowerW: kardashev.state.maxPowerW });
    syncWeaponControlsUi();
  });
  probeBtn?.addEventListener('click', () => {
    const cat = physics.getActiveSystemCatalog();
    const bId = cat[physics.focusedSolarBodyIndex]?.id || 'earth';
    syncKardashevSystemContext();
    kardashev.deployVonNeumannProbe({
      bodyId: bId,
      systemKey: getActiveSystemKey(),
      starPosGal: physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1],
      orbitRadius: 1.8 + Math.random() * 1.4
    });
    syncWeaponControlsUi();
  });

  // Touch Dual-Joysticks (modeled on peercompute/demos/planetgen TinyPlanetControls)
  function bindTouchJoystick(padEl, knobEl, onMove) {
    if (!padEl || !knobEl) return;
    let activePid = null;
    const maxR = 36;
    const updateFromEvent = (e) => {
      const rect = padEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knobEl.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
      onMove(dx / maxR, -dy / maxR);
    };
    padEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      activePid = e.pointerId;
      padEl.setPointerCapture?.(e.pointerId);
      updateFromEvent(e);
    });
    padEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePid) return;
      updateFromEvent(e);
    });
    const resetJoy = (e) => {
      if (e.pointerId !== activePid) return;
      activePid = null;
      knobEl.style.transform = 'translate(-50%, -50%)';
      onMove(0, 0);
    };
    padEl.addEventListener('pointerup', resetJoy);
    padEl.addEventListener('pointercancel', resetJoy);
  }
  let joyLookState = { nx: 0, ny: 0 };
  bindTouchJoystick(joyMoveEl, joyMoveKnob, (nx, ny) => {
    physics.setSurfaceControls({ moveX: nx, moveY: ny });
  });
  bindTouchJoystick(joyLookEl, joyLookKnob, (nx, ny) => {
    joyLookState = { nx, ny };
    if (Math.abs(nx) > 0.02 || Math.abs(ny) > 0.02) {
      physics.addSurfaceLookDelta(-nx * 0.04, -ny * 0.025);
    }
  });
  window.addEventListener('blur', () => {
    joyLookState = { nx: 0, ny: 0 };
    pointerDown = false;
    activePointerId = null;
    spaceWeaponFiring = false;
    ufoFlight.clearKeys();
    physics.setSurfaceWeaponFire({ firing: false });
    physics.setSurfaceControls({
      forward: false, backward: false, left: false, right: false,
      jump: false, down: false, turbo: false, yawLeft: false, yawRight: false,
      moveX: 0, moveY: 0
    });
  });

  // Desktop TinyPlanetControls + Global 6-DOF UFO & Cosmic Keyboard Handlers!
  const handleSurfaceKeyDown = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'Tab' && !e.repeat) {
      e.preventDefault();
      toggleGlobalFlightMode();
      return;
    }
    if (e.code === 'KeyV' && !e.repeat) {
      toggleCockpitView();
      return;
    }
    if (e.code === 'KeyI' && !e.repeat) {
      toggleDrawer(cargoDrawer);
      return;
    }
    if (e.code === 'KeyT' && !e.repeat) {
      spaceTractorOn = !spaceTractorOn;
      physics.setSurfaceTractorBeam(spaceTractorOn);
      syncWeaponControlsUi();
      return;
    }
    if (e.code === 'KeyX' && !e.repeat) {
      setFiringState(true);
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) {
      if (physics.surfaceActive) {
        const launched = physics.launchSurfaceMissile({});
        if (launched && ufoMultiplayer.isConnected) ufoMultiplayer.broadcastMissileLaunch(launched);
      } else if (currentLevel === 2 || currentLevel === 4) {
        launchSpaceMissile();
      }
      return;
    }
    if (e.code === 'Digit1') { spaceWeaponMode = 'laser'; physics.setSurfaceWeaponConfig({ mode: 'laser' }); syncWeaponControlsUi(); return; }
    if (e.code === 'Digit2') { spaceWeaponMode = 'missile'; physics.setSurfaceWeaponConfig({ mode: 'missile' }); syncWeaponControlsUi(); return; }
    if (e.code === 'Digit3') { spaceWeaponMode = 'antimatter'; physics.setSurfaceWeaponConfig({ mode: 'antimatter' }); syncWeaponControlsUi(); return; }
    if (e.code === 'KeyP' && !e.repeat) {
      const cat = physics.getActiveSystemCatalog();
      syncKardashevSystemContext();
      kardashev.deployVonNeumannProbe({
        bodyId: cat[physics.focusedSolarBodyIndex]?.id || 'earth',
        systemKey: getActiveSystemKey(),
        starPosGal: physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1]
      });
      syncWeaponControlsUi();
      return;
    }
    if (e.code === 'Escape' && autopilot) {
      stopTour();
      if (physics.surfaceActive) exitSurfaceViewUi();
      e.preventDefault();
      return;
    }
    if (!physics.surfaceActive) {
      if (ufoFlight.mode === 'ufo') {
        if (e.code === 'KeyW') { ufoFlight.setKeys({ forward: true }); e.preventDefault(); return; }
        if (e.code === 'KeyS') { ufoFlight.setKeys({ backward: true }); e.preventDefault(); return; }
        if (e.code === 'KeyA') { ufoFlight.setKeys({ left: true }); e.preventDefault(); return; }
        if (e.code === 'KeyD') { ufoFlight.setKeys({ right: true }); e.preventDefault(); return; }
        if (e.code === 'Space') { ufoFlight.setKeys({ ascend: true }); e.preventDefault(); return; }
        if (e.code === 'KeyC') { ufoFlight.setKeys({ descend: true }); return; }
        if (e.code === 'KeyQ') { ufoFlight.setKeys({ rollLeft: true }); return; }
        if (e.code === 'KeyE') { ufoFlight.setKeys({ rollRight: true }); return; }
        if (e.code === 'ArrowUp') { ufoFlight.setKeys({ pitchUp: true }); e.preventDefault(); return; }
        if (e.code === 'ArrowDown') { ufoFlight.setKeys({ pitchDown: true }); e.preventDefault(); return; }
        if (e.code === 'ArrowLeft') { ufoFlight.setKeys({ yawLeft: true }); e.preventDefault(); return; }
        if (e.code === 'ArrowRight') { ufoFlight.setKeys({ yawRight: true }); e.preventDefault(); return; }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { ufoFlight.setKeys({ boost: true }); return; }
        if (e.code === 'ControlLeft' || e.code === 'ControlRight') { ufoFlight.setKeys({ brake: true }); return; }
        if (e.code === 'KeyR' && !e.repeat) { ufoFlight.levelHorizon(); syncFlightConsoleUi(); return; }
      }
      if (e.code === 'KeyL' && !e.repeat) {
        if (currentLevel === 2 && pickedGpuMote?.kind === 'solar-asteroid') {
          void enterSurfaceViewUi({ customBodySpec: buildCustomBodySpecFromAsteroidMote(pickedGpuMote) });
        } else if (currentLevel === 2) {
          const cat = physics.getActiveSystemCatalog();
          const fSpec = cat[physics.focusedSolarBodyIndex];
          if (fSpec && !fSpec.isStar) void enterSurfaceViewUi({ bodyIndex: physics.focusedSolarBodyIndex });
        } else if (currentLevel === 4) {
          void enterSurfaceViewUi({ bodyIndex: physics.planetaryBodyIndex });
        }
      }
      return;
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') { physics.setSurfaceControls({ forward: true }); e.preventDefault(); }
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') { physics.setSurfaceControls({ backward: true }); e.preventDefault(); }
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') { physics.setSurfaceControls({ left: true }); e.preventDefault(); }
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') { physics.setSurfaceControls({ right: true }); e.preventDefault(); }
    else if (e.code === 'Space') { physics.setSurfaceControls({ jump: true }); e.preventDefault(); }
    else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') { physics.setSurfaceControls({ down: true }); }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { physics.setSurfaceControls({ turbo: true }); }
    else if (e.code === 'KeyQ') { physics.setSurfaceControls({ yawLeft: true }); }
    else if (e.code === 'KeyE') { physics.setSurfaceControls({ yawRight: true }); }
    else if (e.code === 'KeyF' && !e.repeat && physics.surfaceSession) {
      cycleSurfaceVehicle();
    } else if (e.code === 'KeyG' && !e.repeat && physics.surfaceSession) {
      physics.triggerSurfaceTractorPulse(2.0);
      void sampleLocalSurfaceAndDiveToLattice();
    } else if (e.code === 'Escape') {
      exitSurfaceViewUi();
    }
  };
  const handleSurfaceKeyUp = (e) => {
    if (e.code === 'KeyX') setFiringState(false);
    if (e.code === 'KeyW') ufoFlight.setKeys({ forward: false });
    else if (e.code === 'KeyS') ufoFlight.setKeys({ backward: false });
    else if (e.code === 'KeyA') ufoFlight.setKeys({ left: false });
    else if (e.code === 'KeyD') ufoFlight.setKeys({ right: false });
    else if (e.code === 'Space') ufoFlight.setKeys({ ascend: false });
    else if (e.code === 'KeyC') ufoFlight.setKeys({ descend: false });
    else if (e.code === 'KeyQ') ufoFlight.setKeys({ rollLeft: false });
    else if (e.code === 'KeyE') ufoFlight.setKeys({ rollRight: false });
    else if (e.code === 'ArrowUp') ufoFlight.setKeys({ pitchUp: false });
    else if (e.code === 'ArrowDown') ufoFlight.setKeys({ pitchDown: false });
    else if (e.code === 'ArrowLeft') ufoFlight.setKeys({ yawLeft: false });
    else if (e.code === 'ArrowRight') ufoFlight.setKeys({ yawRight: false });
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') ufoFlight.setKeys({ boost: false });
    else if (e.code === 'ControlLeft' || e.code === 'ControlRight') ufoFlight.setKeys({ brake: false });
    if (!physics.surfaceActive) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') physics.setSurfaceControls({ forward: false });
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') physics.setSurfaceControls({ backward: false });
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') physics.setSurfaceControls({ left: false });
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') physics.setSurfaceControls({ right: false });
    else if (e.code === 'Space') physics.setSurfaceControls({ jump: false });
    else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyC') physics.setSurfaceControls({ down: false });
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') physics.setSurfaceControls({ turbo: false });
    else if (e.code === 'KeyQ') physics.setSurfaceControls({ yawLeft: false });
    else if (e.code === 'KeyE') physics.setSurfaceControls({ yawRight: false });
  };
  window.addEventListener('keydown', handleSurfaceKeyDown);
  window.addEventListener('keyup', handleSurfaceKeyUp);

  diveBtn?.addEventListener('click', () => {
    stopTour();
    void initiateHyperdrive();
  });
  returnBtn?.addEventListener('click', () => {
    stopTour();
    void returnToOrbit();
  });
  orbitUpBtn?.addEventListener('click', () => {
    stopTour();
    void returnToOrbit();
  });
  autopilotBtn?.addEventListener('click', () => {
    if (autopilot || tourState.active) stopTour();
    else startTour(0);
  });
  pauseBtn?.addEventListener('click', () => {
    running = !running;
    pauseBtn.textContent = running ? '⏸ Pause' : '▶ Resume';
    statusDot?.classList.toggle('paused', !running);
  });
  timeScaleSlider?.addEventListener('input', (e) => {
    if (ufoMultiplayer.timescaleLocked) {
      timeScale = 1.0;
      if (timeScaleSlider) timeScaleSlider.value = '1.0';
      if (timeScaleVal) timeScaleVal.textContent = '🔒 1.0×';
      return;
    }
    timeScale = Number(e.target.value) || 1.0;
    if (timeScaleVal) timeScaleVal.textContent = `${timeScale.toFixed(1)}×`;
  });
  bigBangBtn?.addEventListener('click', async () => {
    bigBangFlash = 1.0;
    await physics.setCosmoMode('web');
    await physics.initCosmicWeb({ bigBang: true });
    flyTargetLog10 = null;
    log10ViewSpanM = UNIVERSES_SCALES[0].log10SpanM;
    currentLevel = 0;
    selectDefaultTarget();
    syncScaleChrome();
    renderNow(performance.now());
  });
  reseedBtn?.addEventListener('click', async () => {
    bigBangFlash = 0.75;
    physics.setSeed((physics.seed + 7919) >>> 0);
    await physics.initCosmicWeb();
    if (physics.galaxyEngine) await physics.initGalaxy();
    if (physics.solarEngine) await physics.initSolarSystem();
    selectDefaultTarget();
  });
  if (qualityGroup) {
    for (const btn of qualityGroup.querySelectorAll('[data-quality]')) {
      btn.addEventListener('click', async () => {
        const q = btn.dataset.quality;
        if (!physics.setQuality(q)) return;
        for (const other of qualityGroup.querySelectorAll('[data-quality]')) {
          other.classList.toggle('active', other.dataset.quality === q);
        }
        syncPeerComputeCapBadge();
        if (currentLevel === 0) await physics.initCosmicWeb();
        else if (currentLevel === 1) await physics.initGalaxy();
        else if (currentLevel === 2 && physics.galaxyBranch !== 'smbh-core') await physics.initSolarSystem();
        else if (currentLevel === 3) await physics.initStellarCore();
        else if (currentLevel === 4 && !physics.surfaceActive) await physics.initPlanetaryInterior({ bodyIndex: physics.planetaryBodyIndex });
        else if (currentLevel === 5) await physics.initMolecularDynamics();
        else if (currentLevel === 6) await physics.initQuantumAtom();
        else if (currentLevel === 7) {
          await physics.initAtomicNucleus();
          if (physics.nuclearResult?.volumeData) renderer.uploadNuclearVolume(physics.nuclearResult.volumeData);
        }
        renderScaleControls();
      });
    }
  }
  lensingToggle?.addEventListener('change', (e) => { lensingEnabled = e.target.checked; });
  orbitsToggle?.addEventListener('change', (e) => { showOrbits = e.target.checked; });
  travelToggle?.addEventListener('change', (e) => { showTravelPath = e.target.checked; });
  autoSpinToggle?.addEventListener('change', (e) => { cameraAutoSpin = e.target.checked; });
  crtToggle?.addEventListener('change', (e) => { retroCrt = e.target.checked; });
  window.addEventListener('ulg-exowebtui-crt-change', (ev) => {
    retroCrt = Boolean(ev?.detail?.enabled);
    if (crtToggle) crtToggle.checked = retroCrt;
  });
  pixelSlider?.addEventListener('input', (e) => {
    pixelSize = Number(e.target.value) || 3;
    if (pixelVal) pixelVal.textContent = `${pixelSize}×`;
  });
  const urlPeerIceCfg = resolvePeerIceConfigFromSearch(window.location.search);
  const peerIcePolicySelect = document.getElementById('uv-peer-ice-policy');
  if (peerIcePolicySelect && urlPeerIceCfg.iceTransportPolicy) {
    peerIcePolicySelect.value = urlPeerIceCfg.iceTransportPolicy;
  }
  peerConnectBtn?.addEventListener('click', async () => {
    const pm = physics.getPeerMeshState();
    if (pm.connected) await physics.disconnectPeerMesh();
    else {
      await physics.connectPeerMesh({
        relayUrl: peerUrlInput?.value || '',
        roomId: urlParams.get('peerRoom') || 'ulg-universes-mesh-v1',
        role: peerRoleSelect?.value || 'requester',
        rtcIceServers: urlPeerIceCfg.iceServers,
        iceTransportPolicy: peerIcePolicySelect?.value || urlPeerIceCfg.iceTransportPolicy
      });
    }
    updatePeerStatusUi();
  });

  function updatePeerStatusUi() {
    const pm = physics.getPeerMeshState();
    if (peerConnectBtn) peerConnectBtn.textContent = pm.connected ? 'Leave' : 'Join Mesh';
    if (peerStatusEl) {
      const rtcCnt = pm.webrtcDataChannelPeers?.length || 0;
      const iceTag = pm.iceTransportPolicy === 'relay' ? 'TURN-ONLY' : 'STUN/TURN';
      peerStatusEl.textContent = pm.connected
        ? `${pm.role} · ${pm.remotePeers} peers (${rtcCnt} WebRTC · ${iceTag}) · ${pm.quorumReady ? '2-of-2 QUORUM READY' : 'waiting'}`
        : (pm.error ? `Error: ${pm.error}` : 'Local GPU · 0 remote peers');
    }
  }

  // ---- Interactive 3D Pointer Orbit, Continuous Wheel Zoom & Universal GPU Mote Picking ----
  let pointerDown = false;
  let pointerMoved = false;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;

  function getActiveGpuPickDescriptor() {
    const span = log10ViewSpanM;
    if (currentLevel === 0) {
      if (physics.cosmoMode !== 'web' && physics.cosmoBaryonSession) {
        const bScale = (12.2 / Math.max(100, physics.cosmoBaryonSession.boxSizeMpc || 260.0)) * Math.pow(10, Math.max(-0.6, Math.min(1.8, 24.8 - span)));
        return {
          kind: 'cosmo-baryon',
          buffer: physics.cosmoBaryonSession.getResidentTracersBuffer(),
          count: physics.cosmoBaryonSession.tracerCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.STANDARD,
          worldScale: bScale,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (physics.cosmoSession) {
        return {
          kind: 'cosmo-web',
          buffer: physics.cosmoSession.particlesBuffer,
          count: physics.cosmoSession.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.STANDARD,
          worldScale: lastWorldScaleInfo.cosmoPickScale ?? lastWorldScaleInfo.cosmoScale ?? 0.09,
          offsetHi: lastWorldScaleInfo.cosmoPickOffset ?? lastWorldScaleInfo.cosmoOffset ?? [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
    } else if (currentLevel === 1 && physics.galaxyEngine) {
      return {
        kind: 'galaxy-star',
        buffer: physics.galaxyEngine.getResidentBuffer(),
        count: physics.galaxyEngine.count,
        strideFloats: 8,
        layoutMode: GPU_PICK_LAYOUT.GALAXY_VISIBLE,
        worldScale: lastWorldScaleInfo.galaxyScale ?? 0.85,
        offsetHi: lastWorldScaleInfo.galaxyOffset ?? [0, 0, 0],
        offsetLo: [0, 0, 0],
        skipFirst: 0
      };
    } else if (currentLevel === 2 && physics.galaxyBranch !== 'smbh-core') {
      if (physics.solarMode === 'formation' && physics.protoplanetarySession) {
        const dScale = 0.92 * Math.pow(10, Math.max(-1.2, Math.min(1.2, 12.6 - span)));
        return {
          kind: 'proto-pebble',
          buffer: physics.protoplanetarySession.getResidentPebblesBuffer(),
          count: physics.protoplanetarySession.pebbleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: dScale,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (physics.solarMode === 'quasar-jet' && physics.kerrJetSession) {
        const qScale = 0.85 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        return {
          kind: 'kerr-parcel',
          buffer: physics.kerrJetSession.getResidentParcelsBuffer(),
          count: physics.kerrJetSession.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: qScale,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (['xray-binary', 'bns-kilonova', 'type-ia', 'bbh-merger'].includes(physics.solarMode) && physics.relBinarySession) {
        const bScale = 1.12 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        return {
          kind: 'relbin-parcel',
          buffer: physics.relBinarySession.getResidentParcelsBuffer(),
          count: physics.relBinarySession.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: bScale,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (['comet-tails', 'hot-jupiter'].includes(physics.solarMode) && physics.radWindL2Session) {
        const rScale = 1.05 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        return {
          kind: 'radwind-parcel',
          buffer: physics.radWindL2Session.getResidentParcelsBuffer(),
          count: physics.radWindL2Session.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: rScale,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (['roche-rings', 'giant-impact', 'red-giant', 'tde'].includes(physics.solarMode) && physics.tidalRocheSession) {
        const tScale = 1.06 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        return {
          kind: 'roche-parcel',
          buffer: physics.tidalRocheSession.getResidentParticlesBuffer(),
          count: physics.tidalRocheSession.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: tScale,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (physics.solarEngine) {
        const refOrigin = physics.getSolarReferenceOriginAu(span, null, { lockToTarget: targetFocusActive });
        const oAu = Array.isArray(lastWorldScaleInfo.solarOriginAu) ? lastWorldScaleInfo.solarOriginAu : refOrigin.originAu;
        const fHi = [Math.fround(oAu[0]), Math.fround(oAu[1]), Math.fround(oAu[2])];
        const fLo = [Math.fround(oAu[0] - fHi[0]), Math.fround(oAu[1] - fHi[1]), Math.fround(oAu[2] - fHi[2])];
        const spanAuFallback = Math.pow(10, span) / AU_METERS;
        const scaleAuFallback = 16.0 / Math.max(1e-9, spanAuFallback);
        return {
          kind: 'solar-asteroid',
          buffer: physics.solarEngine.getResidentBuffer(),
          count: physics.solarEngine.totalCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.SOLAR_DOUBLE_FLOAT,
          worldScale: lastWorldScaleInfo.solarScaleAuToWorld ?? scaleAuFallback,
          offsetHi: fHi,
          offsetLo: fLo,
          skipFirst: physics.solarEngine.massiveCount
        };
      }
    } else if (currentLevel === 3) {
      const stScale = 0.92 * Math.pow(10, Math.max(-1.0, Math.min(1.0, 9.2 - span)));
      if (physics.stellarMode === 'nebular-mhd' && physics.nebulaMhdSession) {
        return {
          kind: 'nebula-mhd-parcel',
          buffer: physics.nebulaMhdSession.getResidentTracersBuffer(),
          count: physics.nebulaMhdSession.tracerCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.STANDARD,
          worldScale: stScale * 1.15,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (['h2-pillars', 'planetary-nebula', 'snr-pwn', 'reflection-nebula', 'wr-bubble'].includes(physics.stellarMode) && physics.radWindL3Session) {
        return {
          kind: 'radwind-parcel',
          buffer: physics.radWindL3Session.getResidentParcelsBuffer(),
          count: physics.radWindL3Session.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: stScale * 1.05,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if ((physics.stellarMode === 'pulsar' || physics.stellarMode === 'magnetar') && physics.magnetosphereSession) {
        return {
          kind: 'mag-parcel',
          buffer: physics.magnetosphereSession.getResidentParcelsBuffer(),
          count: physics.magnetosphereSession.particleCount,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.FLAGGED_LIVE_16F,
          worldScale: stScale * 1.12,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
      if (physics.stellarEngine) {
        return {
          kind: 'stellar-hydro-parcel',
          buffer: physics.stellarEngine.getResidentBuffer(),
          count: physics.stellarEngine.count,
          strideFloats: 16,
          layoutMode: GPU_PICK_LAYOUT.STANDARD,
          worldScale: stScale * 0.95,
          offsetHi: [0, 0, 0],
          offsetLo: [0, 0, 0],
          skipFirst: 0
        };
      }
    } else if (currentLevel === 5 && physics.mdSession) {
      const box = physics.mdSession.boxLengthsA;
      const maxDim = Math.max(box[0], box[1], box[2], 6.0);
      const baseScale = 8.4 / maxDim;
      const mdZoomFactor = Math.pow(10, Math.max(-1.2, Math.min(1.4, -8.2 - span)));
      return {
        kind: 'md-atom',
        buffer: physics.mdSession.positionsBuffer,
        velBuffer: physics.mdSession.velocitiesBuffer,
        count: physics.mdSession.atomCount,
        strideFloats: 4,
        layoutMode: GPU_PICK_LAYOUT.MD_PERIODIC_4F,
        worldScale: baseScale * mdZoomFactor,
        offsetHi: [0, 0, 0],
        offsetLo: [box[0] * 0.5, box[1] * 0.5, box[2] * 0.5],
        skipFirst: 0
      };
    }
    return null;
  }

  function decodePickedGpuMote(desc, index, rawFloats) {
    const f = rawFloats;
    const sc = desc.worldScale || 1.0;
    const offHi = desc.offsetHi || [0, 0, 0];
    const offLo = desc.offsetLo || [0, 0, 0];
    let rawPos = [f[0] || 0, f[1] || 0, f[2] || 0];
    let worldPos;
    if (desc.layoutMode === GPU_PICK_LAYOUT.SOLAR_DOUBLE_FLOAT) {
      rawPos = [f[0] + f[4], f[1] + f[5], f[2] + f[6]];
      worldPos = [
        ((f[0] - offHi[0]) + (f[4] - offLo[0])) * sc,
        ((f[1] - offHi[1]) + (f[5] - offLo[1])) * sc,
        ((f[2] - offHi[2]) + (f[6] - offLo[2])) * sc
      ];
    } else if (desc.layoutMode === GPU_PICK_LAYOUT.MD_PERIODIC_4F) {
      worldPos = [(f[0] - offLo[0]) * sc, (f[1] - offLo[1]) * sc, (f[2] - offLo[2]) * sc];
    } else {
      worldPos = [(f[0] - offHi[0]) * sc, (f[1] - offHi[1]) * sc, (f[2] - offHi[2]) * sc];
    }

    if (desc.kind === 'cosmo-web') {
      const vMag = Math.hypot(f[4] || 0, f[5] || 0, f[6] || 0);
      const rhoRaw = Math.max(0.05, Number(f[7]) || 0.5);
      // Map normalized GPU density field across full cosmic-web overdensity range (void 0.22x -> cluster knot 4.8x)
      const dens = Math.max(0.22, Math.min(4.8, Math.pow(rhoRaw, 1.65) * 4.2));
      const cachedGal = physics.peekCachedHaloGalaxy(rawPos);
      const envTag = dens > 2.2 ? 'Overdense Cluster Knot' : (dens < 0.7 ? 'Underdense Cosmic Void' : 'Filamentary Bridge');
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        localOverdensity: dens,
        cachedHaloGalaxy: cachedGal?.payload || null,
        name: `Cosmic-Web Halo Mote #${index}`,
        subtitle: cachedGal?.payload
          ? `✅ Collapsed (Root Cache) · ${cachedGal.payload.morphologyLabel} · δ/ρ̄=${dens.toFixed(2)}×`
          : `${envTag} · δ/ρ̄=${dens.toFixed(2)}× · Galaxy: ⏳ Unsimulated`,
        composition: cachedGal?.payload
          ? `Cached GPU Galaxy (${cachedGal.payload.starCount?.toLocaleString?.() || '32,768'} stars · Z=${Number(cachedGal.payload.meanMetallicitySolar || 1).toFixed(2)} Z☉) · Click Dive to re-enter`
          : `Live FLRW TreePM density tracer — Zoom in / Dive to collapse this halo on WebGPU and cache its galaxy`,
        tempK: 8500,
        stats: [
          ['Comoving r', `${Math.hypot(...rawPos).toFixed(1)} Mpc`],
          ['Peculiar |v|', `${(vMag * 120).toFixed(0)} km/s`],
          ['Local δ/ρ̄', `${dens.toFixed(2)}×`],
          ['Galaxy State', cachedGal?.payload ? `✅ ${cachedGal.payload.morphology}` : '⏳ Unsimulated']
        ]
      };
    }
    if (desc.kind === 'cosmo-baryon') {
      const isDm = (f[11] || 0) > 0.5;
      const tK = Number(f[8]) || 3000;
      const xHii = Number(f[9]) || 0;
      const rho = Number(f[7]) || 1.0;
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `${isDm ? 'Dark-Matter Lensing Halo' : 'Baryon / IGM Parcel'} #${index}`,
        subtitle: `Live GPU Cosmological Tracer · (${rawPos[0].toFixed(1)}, ${rawPos[1].toFixed(1)}, ${rawPos[2].toFixed(1)}) Mpc`,
        composition: isDm ? 'Collisionless CDM Mass Tracer' : `H/He Plasma · x_HII=${(xHii * 100).toFixed(1)}% · T=${tK > 1e5 ? `${(tK / 1e6).toFixed(1)} MK` : `${Math.round(tK)} K`}`,
        tempK: Math.max(2500, Math.min(35000, tK)),
        stats: [
          ['Species', isDm ? 'Dark Matter' : 'Baryon Gas'],
          ['Temp T', tK > 1e5 ? `${(tK / 1e6).toFixed(2)} MK` : `${Math.round(tK)} K`],
          ['Ionized x_HII', `${(xHii * 100).toFixed(1)}%`],
          ['Density ρ', `${rho.toFixed(2)} ρ̄`]
        ]
      };
    }
    if (desc.kind === 'galaxy-star') {
      const pop = Number(f[7]) || 0;
      const rKly = Math.hypot(rawPos[0], rawPos[2]) * 5.2;
      const zKly = rawPos[1] * 5.2;
      const vOrb = Math.hypot(f[4] || 0, f[5] || 0, f[6] || 0);
      const bVec = physics.galacticDynamoSession?.sampleBAt?.(rawPos[0], rawPos[1], rawPos[2]) || [0, 0, 0];
      const bLocal = Math.hypot(bVec[0], bVec[1], bVec[2]);
      const starSite = { posGal: [...rawPos], popTag: pop, starIndex: index };
      // Bit-identical 32-bit integer Murmur3 avalanche hash matching PARTICLE_CLOUD_WGSL & gpuEntityPickerWebGpu!
      const galHashU32 = (vIn) => {
        let x = vIn >>> 0;
        x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
        x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
        x = (x ^ (x >>> 16)) >>> 0;
        return (x & 0x00ffffff) / 16777216.0;
      };
      const gh = galHashU32((index >>> 0) ^ 0x13579bdf);
      const isPulsar = gh > 0.986 && pop >= 0.20;
      const isXrayBinary = gh > 0.974 && gh <= 0.986 && pop >= 0.10;
      if (isPulsar) {
        const hFreq = galHashU32((index >>> 0) ^ 0x9e3779b9);
        const hField = galHashU32((index >>> 0) ^ 0x243f6a88);
        const spinHz = 0.22 * Math.pow(22.0, hFreq);
        const periodMs = Math.max(1.4, (1.0 / (spinHz * 32.0)) * 1000.0);
        const bGauss = (0.8 + hField * 14.0) * 1e11;
        const raH = String(Math.floor((index * 7) % 24)).padStart(2, '0');
        const raM = String(Math.floor((index * 13) % 60)).padStart(2, '0');
        const decD = String(Math.floor((index * 11) % 75)).padStart(2, '0');
        return {
          kind: desc.kind, level: currentLevel, index, rawPos, worldPos, starSite,
          exoticKind: 'pulsar',
          name: `PSR J${raH}${raM}+${decD} · Relativistic Pulsar #${index}`,
          subtitle: `Blinking Radio & γ-Ray Lighthouse · R=${rKly.toFixed(1)} kly · z=${zKly.toFixed(2)} kly`,
          composition: `Magnetized Neutron Star (1.42 M☉, R=11.4 km) · Sweeping relativistic synchrotron & γ-ray beams · Click Dive for 3D Pulsar!`,
          tempK: 8.5e5,
          stats: [
            ['Type', 'Radio / γ Pulsar'],
            ['Spin Period P', `${periodMs.toFixed(2)} ms`],
            ['Surface |B|', `${(bGauss / 1e11).toFixed(1)}×10¹¹ G`],
            ['Orbital |v|', `${(vOrb * 24.5).toFixed(0)} km/s`]
          ]
        };
      }
      if (isXrayBinary) {
        return {
          kind: desc.kind, level: currentLevel, index, rawPos, worldPos, starSite,
          exoticKind: 'xray-binary',
          name: `ULG X-${index % 999} · Accreting X-Ray Binary (BH)`,
          subtitle: `Relativistic Corona & QPO Shimmer · R=${rKly.toFixed(1)} kly · Eddington Accretion`,
          composition: `Stellar-mass Kerr Black Hole (8.4 M☉) accreting from OB donor · Blazes in X-Ray (0.1–10 nm) · Click Dive for Kerr Disk!`,
          tempK: 2.2e7,
          stats: [
            ['Type', 'X-Ray Binary (BH)'],
            ['Corona T', '22.0 MK'],
            ['Peak Band', '0.1–2.0 nm X-Ray'],
            ['Orbital |v|', `${(vOrb * 24.5).toFixed(0)} km/s`]
          ]
        };
      }
      // Strictly honest top-to-bottom multiscale physics:
      // From 30,000 ly away we observe ONLY what exists in the live GPU galaxy particle + local ISM field
      // (position R_gal, velocity |v_orb|, photospheric popTag color/T_eff, local dynamo |B|).
      // Planetary architecture & worlds CANNOT be known until WebGPU Nebular Coalescence runs & caches on Root!
      const cachedNeb = physics.peekCachedStarSystemForSite(starSite);
      const baseFeH = Number(physics.activeGalaxyEnv?.baseFeH ?? 0.0);
      const localFeH = Math.max(-3.2, Math.min(0.55, baseFeH - (rKly - 8.2) * 0.045 - Math.abs(zKly) * 0.14));
      const approxTeffK = pop > 0.72
        ? Math.round(9200 + (pop - 0.72) * 32000)
        : (pop > 0.42 ? Math.round(5100 + (pop - 0.42) * 9500) : Math.round(3100 + pop * 4500));
      const spectralBand = approxTeffK >= 10000 ? 'OB Blue-White Giant'
        : (approxTeffK >= 6100 ? 'A/F Main-Sequence Star'
          : (approxTeffK >= 4800 ? 'G/K Solar-Band Star' : 'M-Type Red Dwarf'));
      const cachedDisk = cachedNeb?.payload || null;
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos, starSite,
        systemSimulated: Boolean(cachedDisk),
        cachedNebularDisk: cachedDisk,
        name: `Galactic Star Mote #${index} (${spectralBand})`,
        subtitle: cachedDisk
          ? `✅ Coalesced (Root Cache) · ${cachedDisk.bodies?.length || 0} GPU-coalesced worlds · Snow Line ${Number(cachedDisk.snowLineAu || 0).toFixed(2)} AU`
          : `R = ${rKly.toFixed(1)} kly · z = ${zKly.toFixed(2)} kly · Planetary System: ⏳ Unsimulated`,
        composition: cachedDisk
          ? `Cached from WebGPU Nebular Coalescence (${cachedNeb.source}) · Click Dive to enter coalesced system`
          : `Unresolved from galactic scale — Zoom in / Dive to coalesce its entire protoplanetary nebula on WebGPU (local ISM [Fe/H] ≈ ${localFeH >= 0 ? '+' : ''}${localFeH.toFixed(2)})`,
        tempK: approxTeffK,
        stats: [
          ['Galactic R', `${rKly.toFixed(1)} kly`],
          ['Orbital |v|', `${(vOrb * 24.5).toFixed(0)} km/s`],
          ['ISM [Fe/H]', `${localFeH >= 0 ? '+' : ''}${localFeH.toFixed(2)}`],
          ['Planets', cachedDisk ? `✅ ${cachedDisk.bodies?.length || 0} (Cached)` : '⏳ Unsimulated']
        ]
      };
    }
    if (desc.kind === 'solar-asteroid') {
      const rAu = Math.hypot(rawPos[0], rawPos[1], rawPos[2]);
      const vAuYr = Math.hypot(f[8] || 0, f[9] || 0, f[10] || 0);
      const vKmS = vAuYr * 4.7405;
      const snowAu = physics.activeCausalSystem?.condensationFrontsAu?.rSnowLineAu || 2.7;
      const isKbo = (f[11] || 0) > 6.5 || rAu > Math.max(8.5, snowAu * 3.5);
      const starMass = physics.getActiveSystemCatalog()?.[0]?.massSolar || 1.0;
      const periodYr = Math.pow(Math.max(0.05, rAu), 1.5) / Math.sqrt(Math.max(0.08, starMass));
      const tEq = Math.max(35, Math.round(280 / Math.sqrt(Math.max(0.2, rAu))));
      const sampleMaterial = isKbo
        ? {
          id: `kbo-${index}`,
          worldName: `Kuiper Belt Object #${index}`,
          category: 'minor-body',
          name: 'Kuiper Volatile Ice & Tholin Planetesimal (H₂O · CH₄ · CO)',
          shortLabel: 'KBO Ice',
          locationTag: `r = ${rAu.toFixed(2)} AU`,
          phasePreset: 'solid',
          tempK: tEq,
          primaryZ: 8,
          formula: 'H₂O/CH₄',
          moleculeKey: 'H2O',
          compounds: [
            { id: 'H2O', formula: 'H₂O', name: 'Amorphous Water Ice', moleFrac: 0.68, primaryZ: 8, moleculeKey: 'H2O', elements: [8, 1] },
            { id: 'CH4', formula: 'CH₄', name: 'Frozen Methane', moleFrac: 0.20, primaryZ: 6, moleculeKey: 'CH4', elements: [6, 1] },
            { id: 'CO', formula: 'CO', name: 'Carbon Monoxide Frost', moleFrac: 0.12, primaryZ: 6, moleculeKey: 'CO', elements: [6, 8] }
          ],
          elements: [{ Z: 8, sym: 'O', name: 'Oxygen' }, { Z: 1, sym: 'H', name: 'Hydrogen' }, { Z: 6, sym: 'C', name: 'Carbon' }]
        }
        : {
          id: `asteroid-${index}`,
          worldName: `Main-Belt Asteroid #${index}`,
          category: 'minor-body',
          name: 'Chondritic Silicate & Fe-Ni Asteroid (SiO₂ · Mg₂SiO₄ · Fe)',
          shortLabel: 'Chondrite Rock',
          locationTag: `r = ${rAu.toFixed(2)} AU`,
          phasePreset: 'solid',
          tempK: tEq,
          primaryZ: 14,
          formula: 'SiO₂/Fe',
          moleculeKey: 'SiO2',
          compounds: [
            { id: 'SiO2', formula: 'SiO₂', name: 'Olivine/Pyroxene Silicate', moleFrac: 0.62, primaryZ: 14, moleculeKey: 'SiO2', elements: [14, 8] },
            { id: 'FeNi', formula: 'Fe-Ni', name: 'Metallic Chondrule Grains', moleFrac: 0.26, primaryZ: 26, moleculeKey: 'O2', elements: [26, 28] },
            { id: 'CO2', formula: 'C-Org', name: 'Carbonaceous Matrix', moleFrac: 0.12, primaryZ: 6, moleculeKey: 'CO2', elements: [6, 8, 1] }
          ],
          elements: [{ Z: 14, sym: 'Si', name: 'Silicon' }, { Z: 8, sym: 'O', name: 'Oxygen' }, { Z: 26, sym: 'Fe', name: 'Iron' }, { Z: 28, sym: 'Ni', name: 'Nickel' }, { Z: 6, sym: 'C', name: 'Carbon' }]
        };
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        sampleZ: sampleMaterial.primaryZ,
        sampleMaterial,
        name: `${isKbo ? 'Kuiper Belt Object' : 'Main-Belt Asteroid'} #${index}`,
        subtitle: `f32x2 Symplectic N-Body · r = ${rAu.toFixed(3)} AU · T = ${periodYr.toFixed(2)} yr`,
        composition: isKbo ? 'H₂O / CH₄ / CO Outer-System Icy Planetesimal' : 'Silicate Chondrite + Fe-Ni Metallic Asteroid',
        tempK: tEq,
        stats: [
          ['Helio r', `${rAu.toFixed(3)} AU`],
          ['Speed |v|', `${vKmS.toFixed(2)} km/s`],
          ['Period T', `${periodYr.toFixed(2)} yr`],
          ['Type', isKbo ? 'Icy KBO' : 'Silicate/Fe']
        ]
      };
    }
    if (desc.kind === 'proto-pebble') {
      const rAu = Math.hypot(rawPos[0], rawPos[1], rawPos[2]);
      const tK = Number(f[8]) || 180;
      const ice = Number(f[9]) || 0;
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `${ice > 0.5 ? 'Icy Outer' : 'Rocky Silicate'} Pebble #${index}`,
        subtitle: `Epstein/Stokes Gas-Drag Disk Tracer · r = ${rAu.toFixed(2)} AU`,
        composition: ice > 0.5 ? 'Condensed H₂O/CO Ice + Silicate Core (Beyond Snow Line)' : 'Refractory Silicate + Fe-Ni Chondrule Dust',
        tempK: Math.max(50, Math.min(2000, tK)),
        stats: [
          ['Disk r', `${rAu.toFixed(2)} AU`],
          ['Temp T(r)', `${Math.round(tK)} K`],
          ['Ice Frac', `${(ice * 100).toFixed(0)}%`],
          ['Speed |v|', `${Math.hypot(f[4] || 0, f[5] || 0, f[6] || 0).toFixed(2)}`]
        ]
      };
    }
    if (desc.kind === 'stellar-hydro-parcel') {
      const logT = Number(f[8]) || 4.0;
      const logRho = Number(f[9]) || -5.0;
      const tK = Math.pow(10, logT);
      const xH = Number(f[10]) || 0.72;
      const logEps = Number(f[11]) || -30;
      const xIon = Number(f[13]) || 0;
      const xHe = Number(f[14]) || 0.26;
      const xZ = Number(f[15]) || 0.02;
      const bVec = physics.stellarDynamoSession?.sampleBAt?.(rawPos[0], rawPos[1], rawPos[2]) || [0, 0, 0];
      const bLoc = Math.hypot(bVec[0], bVec[1], bVec[2]);
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `Stellar Plasma Parcel #${index}`,
        subtitle: `self-gravitating-hydro@1 · r = ${Math.hypot(...rawPos).toFixed(2)} · x_ion = ${(xIon * 100).toFixed(0)}%`,
        composition: `H ${(xH * 100).toFixed(1)}% · He ${(xHe * 100).toFixed(1)}% · Z ${(xZ * 100).toFixed(2)}%`,
        tempK: Math.max(2000, Math.min(40000, tK)),
        stats: [
          ['Parcel T', tK >= 1e6 ? `${(tK / 1e6).toFixed(2)} MK` : `${Math.round(tK).toLocaleString()} K`],
          ['log₁₀ ρ', `${logRho.toFixed(2)} kg/m³`],
          ['Fusion ε', logEps > -12 ? `10^${logEps.toFixed(1)} W/kg` : 'Inactive'],
          ['Dynamo |B|', `${bLoc.toFixed(3)} B_sim`]
        ]
      };
    }
    if (desc.kind === 'nebula-mhd-parcel') {
      const bMag = Number(f[7]) || 0;
      const rho = Number(f[11]) || 0;
      const jetV = Number(f[13]) || 0;
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `MHD Nebula Parcel #${index}`,
        subtitle: `3D Resistive MHD · B = (${(f[8] || 0).toFixed(2)}, ${(f[9] || 0).toFixed(2)}, ${(f[10] || 0).toFixed(2)})`,
        composition: jetV > 0.15 ? 'Magnetocentrifugal (J×B) Bipolar Jet Plasma' : 'Rotating Magnetized Molecular Cloud Gas & Dust',
        tempK: jetV > 0.15 ? 14000 : 4200,
        stats: [
          ['Local |B|', `${bMag.toFixed(3)}`],
          ['Density ρ', `${rho.toFixed(2)}`],
          ['Jet Outflow', `${jetV.toFixed(2)}`],
          ['Speed |v|', `${Math.hypot(f[4] || 0, f[5] || 0, f[6] || 0).toFixed(2)}`]
        ]
      };
    }
    if (desc.kind === 'mag-parcel' || desc.kind === 'kerr-parcel' || desc.kind === 'relbin-parcel') {
      const role = Number(f[3]) || 0;
      const gamma = Math.max(1.0, Number(f[7]) || 1.0);
      const aux = Number(f[9]) || 0;
      const roleLbl = desc.kind === 'mag-parcel'
        ? (role > 1.5 ? 'Reconnection Flare / PWN' : (role > 0.5 ? 'Polar-Cap Open Beam' : 'Closed Magnetosphere Loop'))
        : (desc.kind === 'kerr-parcel'
          ? (role > 0.5 && role < 1.5 ? 'Blandford–Znajek Jet' : 'Novikov–Thorne Disk')
          : (role > 1.5 ? 'r-Process Ejecta' : 'Relativistic Stream'));
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `${roleLbl} Parcel #${index}`,
        subtitle: `Persistent GPU Plasma Mote · Lorentz Γ = ${gamma.toFixed(2)}×`,
        composition: `Speed |v| = ${Math.hypot(f[4] || 0, f[5] || 0, f[6] || 0).toFixed(2)} · r = ${Math.hypot(...rawPos).toFixed(2)}`,
        tempK: 22000,
        stats: [
          ['Role', roleLbl.slice(0, 14)],
          ['Lorentz Γ', `${gamma.toFixed(2)}×`],
          [desc.kind === 'mag-parcel' ? 'Local |B|' : 'Y_e / Aux', `${aux.toFixed(3)}`],
          ['Emissivity', `${(f[10] || 0).toFixed(2)}`]
        ]
      };
    }
    if (desc.kind === 'radwind-parcel' || desc.kind === 'roche-parcel') {
      const spd = Math.hypot(f[4] || 0, f[5] || 0, f[6] || 0);
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `${desc.kind === 'radwind-parcel' ? 'Photoionized Nebula/Tail' : 'Tidal Debris/Ring'} Parcel #${index}`,
        subtitle: `Live GPU Parcel · r = ${Math.hypot(...rawPos).toFixed(2)} · |v| = ${spd.toFixed(2)}`,
        composition: desc.kind === 'radwind-parcel'
          ? `Hα=${(f[8] || 0).toFixed(2)} · [O III]=${(f[9] || 0).toFixed(2)} · [S II]=${(f[10] || 0).toFixed(2)}`
          : `Intact=${(f[7] || 0) > 0.5 ? 'Cohesive' : 'Disrupted'} · T_norm=${(f[8] || 0).toFixed(2)}`,
        tempK: 11000,
        stats: [
          ['Radius r', `${Math.hypot(...rawPos).toFixed(2)}`],
          ['Speed |v|', `${spd.toFixed(2)}`],
          [desc.kind === 'radwind-parcel' ? 'Hα / [O III]' : 'Temp Norm', desc.kind === 'radwind-parcel' ? `${(f[8] || 0).toFixed(1)} / ${(f[9] || 0).toFixed(1)}` : `${(f[8] || 0).toFixed(2)}`],
          ['GPU Index', `#${index}`]
        ]
      };
    }
    if (desc.kind === 'md-atom') {
      const b = physics.getCachedElementBundle(physics.mdElementZ, true)?.bundle;
      const sym = b?.symbol || `Z=${physics.mdElementZ}`;
      return {
        kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
        name: `Atom #${index} · ${sym} (Z=${physics.mdElementZ})`,
        subtitle: `Live WebGPU MD Atom · (${rawPos[0].toFixed(2)}, ${rawPos[1].toFixed(2)}, ${rawPos[2].toFixed(2)}) Å`,
        composition: `${b?.mechanical?.crystalStructure || 'lattice'} · m = ${(b?.nuclear?.atomicMassU || 55.8).toFixed(2)} u`,
        tempK: physics.mdTelemetry?.temperatureK || physics.mdTempK,
        stats: [
          ['Element', `${sym} (Z=${physics.mdElementZ})`],
          ['Lattice x,y', `${rawPos[0].toFixed(1)}, ${rawPos[1].toFixed(1)} Å`],
          ['Lattice z', `${rawPos[2].toFixed(2)} Å`],
          ['Bath Temp', `${Math.round(physics.mdTelemetry?.temperatureK || physics.mdTempK)} K`]
        ]
      };
    }
    return {
      kind: desc.kind, level: currentLevel, index, rawPos, worldPos,
      name: `GPU Mote #${index}`,
      subtitle: `Live Resident WebGPU Entity`,
      composition: '',
      tempK: 6000,
      stats: [['Index', `#${index}`], ['X', rawPos[0].toFixed(2)], ['Y', rawPos[1].toFixed(2)], ['Z', rawPos[2].toFixed(2)]]
    };
  }

  function pickTargetAt(clientX, clientY) {
    const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo);
    let best = null;
    // Tighter hit radius on L2 so clicking nearby Main-Belt / Kuiper-Belt asteroids is NEVER stolen by planets/hidden moons!
    let bestDist = currentLevel === 2 ? 26 : 42;
    for (const t of targets) {
      // Skip generic origin placeholder targets when clicking on rich GPU particle clouds!
      if (currentLevel === 0 && physics.cosmoMode !== 'web') continue;
      if (currentLevel === 2 && !['nbody', 'smbh-core'].includes(physics.solarMode) && physics.galaxyBranch !== 'smbh-core') continue;
      if (currentLevel === 2 && t.spec?.parent > 0 && log10ViewSpanM > 10.5) continue;
      if (currentLevel === 3 || currentLevel === 5) continue;
      const proj = projectWorldToScreen(t.pos, lastViewProj, lastCssW, lastCssH);
      if (!proj.visible) continue;
      const d = Math.hypot(proj.sx - clientX, proj.sy - clientY);
      if (d < bestDist) {
        bestDist = d;
        best = { ...t, hitDistPx: d };
      }
    }
    return best;
  }

  async function pickAnyEntityAt(clientX, clientY, { preferGpuMote = false } = {}) {
    // 1. At L7 Atomic Nucleus, allow clicking ANY individual quantized proton (p+) or neutron (n0)!
    if (currentLevel === 7 && lastNucleonSpheres.length > 0) {
      let bestNuc = null;
      let bestD = 36;
      for (let i = 0; i < lastNucleonSpheres.length; i += 1) {
        const s = lastNucleonSpheres[i];
        const proj = projectWorldToScreen(s.pos, lastViewProj, lastCssW, lastCssH);
        if (!proj.visible) continue;
        const d = Math.hypot(proj.sx - clientX, proj.sy - clientY);
        if (d < bestD) {
          bestD = d;
          bestNuc = { idx: i, sphere: s };
        }
      }
      if (bestNuc) {
        const isProton = bestNuc.sphere.color0[0] > 0.7;
        const rFm = Math.hypot(...bestNuc.sphere.pos) * (Number(physics.nuclearResult?.chargeRadiusFm || 3.7) / 2.2);
        pickedGpuMote = {
          kind: 'nucleon',
          level: 7,
          index: bestNuc.idx,
          rawPos: [...bestNuc.sphere.pos],
          worldPos: [...bestNuc.sphere.pos],
          name: `${isProton ? 'Proton p⁺' : 'Neutron n⁰'} #${bestNuc.idx + 1} (${physics.nuclearA}${physics.nuclearResult?.isotope?.split('-')[0] || ''})`,
          subtitle: isProton ? 'Valence Quarks u-u-d · Charge +1e · Spin ½' : 'Valence Quarks u-d-d · Charge 0 · Spin ½',
          composition: `Bound inside Woods–Saxon nuclear potential (B/A = ${(physics.nuclearResult?.bindingPerNucleonMeV || 8.79).toFixed(3)} MeV)`,
          tempK: 1e10,
          stats: [
            ['Baryon', isProton ? 'Proton (p⁺)' : 'Neutron (n⁰)'],
            ['Shell r', `${rFm.toFixed(2)} fm`],
            ['Mass', isProton ? '938.27 MeV' : '939.57 MeV'],
            ['Quarks', isProton ? 'u u d' : 'u d d']
          ]
        };
        updateInspectorCard();
        renderNow(performance.now());
        return pickedGpuMote;
      }
    }

    // 1B. At L4 Orbital Planet/Moon/Comet view, clicking ANY point on the 3D globe selects the exact
    // (lat, lon) touchdown site with bit-matched orbital-to-surface biome & day/night correspondence!
    if (currentLevel === 4 && !physics.surfaceActive && lastL4GlobeMeta && lastL4CamMeta) {
      const ndcX = (clientX / Math.max(1, lastCssW)) * 2 - 1;
      const ndcY = 1 - (clientY / Math.max(1, lastCssH)) * 2;
      const { pos: ro, right: cR, up: cU, fwd: cF, fovTanHalf, aspect } = lastL4CamMeta;
      const rd = vec3Norm([
        cF[0] + cR[0] * (ndcX * aspect * fovTanHalf) + cU[0] * (ndcY * fovTanHalf),
        cF[1] + cR[1] * (ndcX * aspect * fovTanHalf) + cU[1] * (ndcY * fovTanHalf),
        cF[2] + cR[2] * (ndcX * aspect * fovTanHalf) + cU[2] * (ndcY * fovTanHalf)
      ]);
      const { center, radius, spec, bodyIndex, seedFloat, lightDir: gLight } = lastL4GlobeMeta;
      const oc = [ro[0] - center[0], ro[1] - center[1], ro[2] - center[2]];
      const b = oc[0] * rd[0] + oc[1] * rd[1] + oc[2] * rd[2];
      const c = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - radius * radius;
      const disc = b * b - c;
      if (disc >= 0) {
        const tHit = -b - Math.sqrt(disc);
        if (tHit > 0) {
          const hitPos = [ro[0] + rd[0] * tHit, ro[1] + rd[1] * tHit, ro[2] + rd[2] * tHit];
          const nHit = vec3Norm([hitPos[0] - center[0], hitPos[1] - center[1], hitPos[2] - center[2]]);
          const sphSnap = physics.getSphGeologySnapshot?.() || null;
          const sample = sampleOrbitalBodySurfaceAtNormal(nHit, spec, seedFloat, gLight, sphSnap);
          selectedLandingSite = Object.freeze({
            ...sample,
            bodyIndex,
            bodyId: spec.id,
            worldPos: hitPos
          });
          pickedGpuMote = {
            kind: 'landing-site',
            level: 4,
            index: bodyIndex,
            rawPos: [...nHit],
            worldPos: [...hitPos],
            name: `🎯 Landing Site · ${sample.biomeLabel}`,
            subtitle: `${spec.name} · ${Math.abs(sample.latDeg).toFixed(1)}°${sample.latDeg >= 0 ? 'N' : 'S'}, ${Math.abs(sample.lonDeg).toFixed(1)}°${sample.lonDeg >= 0 ? 'E' : 'W'} · ${sample.isNightSide ? 'Night Side' : (sample.isTwilight ? 'Terminator Sunset' : 'Daylight')}`,
            composition: `Click 🛸 Land or Dive to touch down right on this ${sample.biomeLabel.toLowerCase()} with matching orbital terrain, ocean, ice & sunlight!`,
            tempK: Math.max(40, (Number(spec.tempK) || 288) + sample.tempOffsetK),
            stats: [
              ['Latitude', `${Math.abs(sample.latDeg).toFixed(1)}°${sample.latDeg >= 0 ? 'N' : 'S'}`],
              ['Longitude', `${Math.abs(sample.lonDeg).toFixed(1)}°${sample.lonDeg >= 0 ? 'E' : 'W'}`],
              ['Biome', sample.biomeLabel],
              ['Lighting', sample.isNightSide ? 'Night Side' : (sample.isTwilight ? 'Twilight' : 'Sunlit')]
            ]
          };
          syncSurfaceHud();
          syncScaleChrome();
          updateInspectorCard();
          renderNow(performance.now());
          return selectedLandingSite;
        }
      }
    }

    // 2. Check named macro bodies (Planets/Moons on L2, Sgr A* on L1, named Superclusters on L0)
    // On L2, only immediately commit macroHit if clicked dead-center (<= 16px) so nearby GPU asteroids win when closer!
    const macroHit = !preferGpuMote ? pickTargetAt(clientX, clientY) : null;
    if (macroHit && (
      currentLevel === 4
      || (currentLevel === 1 && macroHit.isSmbh)
      || (currentLevel === 2 && (macroHit.hitDistPx ?? 99) <= 16)
    )) {
      pickedGpuMote = null;
      moteFocusLocked = false;
      targetFocusActive = true;
      selectedTargetId = macroHit.id;
      if (currentLevel === 0) {
        const rMpc = macroHit.rawPosMpc || macroHit.posMpc;
        if (Array.isArray(rMpc)) physics.setCosmoFocusMpc(rMpc);
        if (macroHit.galaxyEnv) pendingHaloEnv = macroHit.galaxyEnv;
      } else if (currentLevel === 1 && macroHit.branch) {
        physics.setGalaxyBranch(macroHit.branch, macroHit.rawPos || macroHit.pos);
      } else if (currentLevel === 2 && macroHit.bodyIndex != null) {
        physics.setFocusedSolarBody(macroHit.bodyIndex);
      }
      renderScaleControls();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return macroHit;
    }

    // 3. Universal WebGPU Entity Ray-Picker directly on the active scale's live resident GPU buffer!
    const desc = getActiveGpuPickDescriptor();
    if (desc && desc.buffer && desc.count > 0) {
      const ndcX = (clientX / Math.max(1, lastCssW)) * 2 - 1;
      const ndcY = 1 - (clientY / Math.max(1, lastCssH)) * 2;
      const aspect = lastCssW / Math.max(1, lastCssH);
      // When EM Sensor Stack is active on L1 Galaxy, prioritize clicking the EM-highlighted exotic population
      // (blinking Pulsars in Radio/Gamma, Accreting X-Ray Binaries in X-Ray, OB Clusters in UV)!
      let emPrefFlags = 0;
      if (desc.kind === 'galaxy-star' && emSensorState.active) {
        const lMin = Math.min(emSensorState.log10LambdaMin, emSensorState.log10LambdaMax);
        const lMax = Math.max(emSensorState.log10LambdaMin, emSensorState.log10LambdaMax);
        if (lMax > -2.5 || lMin < -10.8) emPrefFlags |= 4;
        if (lMax > -11.5 && lMin < -7.8) emPrefFlags |= 8;
        if (lMax > -8.2 && lMin < -6.3) emPrefFlags |= 16;
      }
      const hit = await entityPicker.pickEntity({
        buffer: desc.buffer,
        count: desc.count,
        strideFloats: desc.strideFloats,
        layoutMode: desc.layoutMode,
        skipFirst: desc.skipFirst || 0,
        viewProj: lastViewProj,
        clickNdcX: ndcX,
        clickNdcY: ndcY,
        aspect,
        maxPickNdc: desc.kind === 'solar-asteroid' ? 0.18 : (emPrefFlags ? 0.16 : 0.14),
        offsetHi: desc.offsetHi,
        offsetLo: desc.offsetLo,
        worldScale: desc.worldScale,
        reversedZ: true,
        emPreferenceFlags: emPrefFlags
      });
      if (hit) {
        const raw = new Float32Array([...hit.vec0, ...hit.vec1, ...hit.vec2, ...hit.vec3]);
        const decoded = decodePickedGpuMote(desc, hit.index, raw);
        const moteProj = decoded?.worldPos ? projectWorldToScreen(decoded.worldPos, lastViewProj, lastCssW, lastCssH) : null;
        const moteDistPx = moteProj?.visible ? Math.hypot(moteProj.sx - clientX, moteProj.sy - clientY) : 999;
        // On L2, if both a planet and an asteroid were in range, pick whichever is genuinely closer to cursor!
        if (!macroHit || currentLevel !== 2 || moteDistPx <= (macroHit.hitDistPx ?? 999)) {
          selectedTargetId = null;
          pickedGpuMote = decoded;
          targetFocusActive = true;
          moteFocusLocked = true;
          if (decoded?.kind === 'cosmo-web' && Array.isArray(decoded.rawPos)) {
            const tileMpc = physics.cosmoSession?.boxLengthMpc || 1425.0;
            const pitchRatio = (28500.0 / 5.0) / Math.max(10.0, tileMpc);
            const obsMpc = [
              decoded.rawPos[0] * pitchRatio,
              decoded.rawPos[1] * pitchRatio,
              decoded.rawPos[2] * pitchRatio
            ];
            physics.setCosmoFocusMpc(obsMpc);
            pendingHaloEnv = physics.deriveGalaxyEnvironmentFromCosmicContext({
              cosmicEpoch: physics.cosmicEpoch,
              regionPosMpc: obsMpc,
              localOverdensity: Number(decoded.localOverdensity) || 1.2,
              seed: physics.seed
            });
          } else if (decoded?.kind === 'galaxy-star' && decoded.starSite) {
            pendingGalaxyStarSite = decoded.starSite;
            physics.setGalaxyBranch('solar-system', decoded.rawPos);
          }
          syncScaleChrome();
          updateInspectorCard();
          renderNow(performance.now());
          return pickedGpuMote;
        }
      }
    }

    // 4. Fallback to macro target if GPU buffer pick found nothing closer
    if (macroHit) {
      pickedGpuMote = null;
      moteFocusLocked = false;
      targetFocusActive = true;
      selectedTargetId = macroHit.id;
      if (currentLevel === 0) {
        const rMpc = macroHit.rawPosMpc || macroHit.posMpc;
        if (Array.isArray(rMpc)) physics.setCosmoFocusMpc(rMpc);
        if (macroHit.galaxyEnv) pendingHaloEnv = macroHit.galaxyEnv;
      } else if (currentLevel === 1 && macroHit.branch) {
        physics.setGalaxyBranch(macroHit.branch, macroHit.rawPos || macroHit.pos);
      } else if (currentLevel === 2 && macroHit.bodyIndex != null) {
        physics.setFocusedSolarBody(macroHit.bodyIndex);
      }
      renderScaleControls();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return macroHit;
    }
    // Clicked empty space: release target lock smoothly back to scale COM/barycenter!
    if (targetFocusActive || moteFocusLocked) {
      targetFocusActive = false;
      moteFocusLocked = false;
      pickedGpuMote = null;
      updateInspectorCard();
      renderNow(performance.now());
    }
    return null;
  }

  function pullTargetFocusOnZoomIn(deltaLog) {
    if (!(deltaLog < 0) || !(targetFocusActive || moteFocusLocked)) return;
    // Projective convergence factor: shrinks remaining world-offset faster than 10^(-deltaLog)
    // so screen distance to the selected target STRICTLY shrinks on every scroll/pinch/fly-in tick!
    const keep = Math.max(0.02, Math.min(0.85, Math.pow(10, deltaLog * 2.1)));
    if (currentLevel === 0) {
      const targetMpc = physics.cosmoFocusMpc || [0, 0, 0];
      smoothCosmoFocus = [
        targetMpc[0] + (smoothCosmoFocus[0] - targetMpc[0]) * keep,
        targetMpc[1] + (smoothCosmoFocus[1] - targetMpc[1]) * keep,
        targetMpc[2] + (smoothCosmoFocus[2] - targetMpc[2]) * keep
      ];
    } else if (currentLevel === 1) {
      const targetGal = physics.galaxyFocusPos || [0, 0, 0];
      if (smoothGalOff) {
        smoothGalOff = [
          targetGal[0] + (smoothGalOff[0] - targetGal[0]) * keep,
          targetGal[1] + (smoothGalOff[1] - targetGal[1]) * keep,
          targetGal[2] + (smoothGalOff[2] - targetGal[2]) * keep
        ];
      } else {
        smoothGalOff = [...targetGal];
      }
    } else if (currentLevel === 2) {
      solarSwitchOffsetAu = [
        solarSwitchOffsetAu[0] * keep,
        solarSwitchOffsetAu[1] * keep,
        solarSwitchOffsetAu[2] * keep
      ];
      if (moteFocusLocked && pickedGpuMote?.worldPos && pickedGpuMote.kind === 'solar-asteroid') {
        const wp = pickedGpuMote.worldPos;
        camTarget = [
          wp[0] + (camTarget[0] - wp[0]) * keep,
          wp[1] + (camTarget[1] - wp[1]) * keep,
          wp[2] + (camTarget[2] - wp[2]) * keep
        ];
      }
    } else if (moteFocusLocked && pickedGpuMote?.worldPos) {
      const wp = pickedGpuMote.worldPos;
      camTarget = [
        wp[0] + (camTarget[0] - wp[0]) * keep,
        wp[1] + (camTarget[1] - wp[1]) * keep,
        wp[2] + (camTarget[2] - wp[2]) * keep
      ];
    }
  }

  async function refreshTrackedPickedMote() {
    if (!pickedGpuMote || pickedGpuMote.level !== currentLevel || pickedGpuMote.kind === 'nucleon') return;
    const desc = getActiveGpuPickDescriptor();
    if (!desc || desc.kind !== pickedGpuMote.kind || !desc.buffer) return;
    const raw = await entityPicker.readSingleEntity(desc.buffer, pickedGpuMote.index, desc.strideFloats);
    if (raw && pickedGpuMote && pickedGpuMote.kind === desc.kind) {
      const updated = decodePickedGpuMote(desc, pickedGpuMote.index, raw);
      pickedGpuMote = updated;
      if (updated?.kind === 'galaxy-star' && Array.isArray(updated.rawPos)) {
        physics.setGalaxyBranch('solar-system', updated.rawPos);
        if (updated.starSite) pendingGalaxyStarSite = updated.starSite;
      } else if (updated?.kind === 'cosmo-web' && Array.isArray(updated.rawPos)) {
        const tileMpc = physics.cosmoSession?.boxLengthMpc || 1425.0;
        const pitchRatio = (28500.0 / 5.0) / Math.max(10.0, tileMpc);
        physics.setCosmoFocusMpc([
          updated.rawPos[0] * pitchRatio,
          updated.rawPos[1] * pitchRatio,
          updated.rawPos[2] * pitchRatio
        ]);
      }
    }
  }

  function focusPickedMote({ zoomIn = false } = {}) {
    if (!pickedGpuMote) return false;
    targetFocusActive = true;
    if (currentLevel === 0 && pickedGpuMote.kind === 'cosmo-web') {
      const tileMpc = physics.cosmoSession?.boxLengthMpc || 1425.0;
      const pitchRatio = (28500.0 / 5.0) / Math.max(10.0, tileMpc);
      const obsMpc = [
        pickedGpuMote.rawPos[0] * pitchRatio,
        pickedGpuMote.rawPos[1] * pitchRatio,
        pickedGpuMote.rawPos[2] * pitchRatio
      ];
      physics.setCosmoFocusMpc(obsMpc);
      pendingHaloEnv = physics.deriveGalaxyEnvironmentFromCosmicContext({
        cosmicEpoch: physics.cosmicEpoch,
        regionPosMpc: obsMpc,
        localOverdensity: Number(pickedGpuMote.localOverdensity) || 1.2,
        seed: physics.seed
      });
      moteFocusLocked = true;
      if (zoomIn) flyToLog10Span(Math.max(21.2, log10ViewSpanM - 1.6));
    } else if (currentLevel === 1 && pickedGpuMote.kind === 'galaxy-star') {
      physics.setGalaxyBranch('solar-system', pickedGpuMote.rawPos);
      if (pickedGpuMote.starSite) pendingGalaxyStarSite = pickedGpuMote.starSite;
      moteFocusLocked = true;
      if (zoomIn) flyToLog10Span(Math.max(17.5, log10ViewSpanM - 1.5));
    } else {
      moteFocusLocked = !moteFocusLocked || zoomIn;
      if (moteFocusLocked) {
        camTarget = [...pickedGpuMote.worldPos];
        if (zoomIn) camState.dist = Math.max(6.5, camState.dist * 0.62);
      } else {
        targetFocusActive = false;
        camTarget = [0, 0, 0];
        camState.dist = 18.0;
      }
    }
    updateInspectorCard();
    renderNow(performance.now());
    return true;
  }

  focusMoteBtn?.addEventListener('click', () => {
    focusPickedMote({ zoomIn: !moteFocusLocked });
  });

  function getSurfaceOrganismCurvedCenter(org, s) {
    if (!org || !s) return null;
    const pose = s.getCameraPose?.();
    const focus = pose?.focusPos || [0, 0, 0];
    const R = s.env?.hasSolidCrust ? Math.max(100, Number(s.env.tinyPlanetCurvatureRadiusM) || 2800) : 0;
    const dx = org.pos[0] - focus[0];
    const dz = org.pos[2] - focus[2];
    const drop = R > 0 ? (dx * dx + dz * dz) / (2.0 * R) : 0.0;
    const sc = Math.max(0.5, Number(org.scale) || 1.0);
    const yOff = org.kingdom === 'flora' ? sc * 2.2 : (org.kingdom === 'fungi' ? sc * 1.15 : sc * 0.95);
    return [org.pos[0], org.pos[1] - drop + yOff, org.pos[2]];
  }

  function selectSurfaceOrganism(org) {
    if (!org) return null;
    const s = physics.surfaceSession;
    const env = s?.env;
    const xeno = s?.xenobiology || env?.xenobiology || null;
    const sp = org.speciesRecord || {};
    const kingdom = org.kingdom || org.kind || sp.kingdom || 'fauna';
    const worldName = physics.surfaceBodySpec?.name || physics.getActiveSystemCatalog()[physics.planetaryBodyIndex]?.name || 'World';
    const latDeg = physics.surfaceClimate?.observerLatDeg ?? physics.surfaceLandingSite?.latDeg ?? 32.0;
    const lonDeg = (physics.surfaceLandingSite?.lonDeg ?? 0.0) + (physics.surfaceClimate?.observerLonOffsetDeg ?? 0.0);
    pickedSurfaceOrganism = {
      id: org.id,
      orgRef: org,
      kingdom,
      bodyPlan: org.bodyPlan || sp.bodyPlan || 'organism',
      trophicGuild: org.trophicGuild || sp.trophicGuild || (kingdom === 'flora' ? 'autotroph' : 'heterotroph'),
      speciesName: sp.speciesName || (kingdom === 'flora' ? 'Xenophyte Tree' : (kingdom === 'fungi' ? 'Myco-Organism' : 'Xeno-Fauna')),
      morphClass: sp.morphClass || org.bodyPlan || kingdom,
      solventFormula: xeno?.solventFormula || 'H₂O',
      solventLabel: xeno?.solventLabel || 'Water',
      xnaBackbone: sp.xnaBackbone || xeno?.xnaBackbone || 'RNA/DNA',
      xnaAlphabetSize: sp.xnaAlphabetSize || xeno?.xnaAlphabetSize || 4,
      skeleton: sp.skeleton || 'Structural Matrix',
      metabolicPowerW: sp.metabolicPowerW ?? null,
      redEdgeNm: sp.redEdgeNm ?? xeno?.photobiology?.redEdgeNm ?? null,
      deltaGKjMol: sp.deltaGKjMol ?? xeno?.redox?.deltaGKjMol ?? null,
      heightM: Number((Math.max(0.6, Number(org.scale) || 1.0) * (kingdom === 'flora' ? 4.4 : 1.7)).toFixed(1)),
      primaryRgb: org.primaryRgb || sp.primaryRgb || [0.32, 0.82, 0.56],
      secondaryRgb: org.secondaryRgb || sp.secondaryRgb || [0.52, 0.42, 0.30],
      accentRgb: org.accentRgb || sp.accentRgb || [0.96, 0.84, 0.32],
      biolumRgb: org.biolumRgb || sp.biolumRgb || [0.24, 0.96, 0.76],
      biolumIntensity: org.biolumIntensity ?? sp.biolumIntensity ?? 0.22,
      developmentalGenome: org.developmentalGenome || sp.developmentalGenome || null,
      seed: sp.seed ?? org.seed,
      speciesRecord: sp,
      fasta: sp.fasta || xeno?.labParams?.foldSeq || 'HPPHH+PHHPPHH-P',
      worldName,
      latDeg: Number(latDeg.toFixed(1)),
      lonDeg: Number(lonDeg.toFixed(1)),
      tempK: Math.round(physics.surfaceClimate?.surfaceTempK ?? env?.tempK ?? 288),
      gravityMS2: Number((env?.gravityMS2 ?? 9.81).toFixed(2)),
      profile: xeno,
      abducted: Boolean(org.abducted),
      abductedRecord: null
    };
    setCommandDeckTab('scan', { autoExpand: !isMobileViewport(), preferPeek: isMobileViewport() });
    updateInspectorCard();
    renderNow(performance.now());
    return pickedSurfaceOrganism;
  }

  function pickSurfaceOrganismAt(clientX, clientY) {
    if (!physics.surfaceActive || !physics.surfaceSession || !lastViewProj) return null;
    const s = physics.surfaceSession;
    const orgs = s.getOrganisms?.() || [];
    if (!orgs.length) return null;
    const hitRadiusPx = isMobileViewport() ? 56 : 46;
    let best = null;
    let bestDist = hitRadiusPx;
    for (const org of orgs) {
      if (!org || org.abducted) continue;
      const wp = getSurfaceOrganismCurvedCenter(org, s);
      if (!wp) continue;
      const proj = projectWorldToScreen(wp, lastViewProj, lastCssW, lastCssH);
      if (!proj.visible) continue;
      const d = Math.hypot(proj.sx - clientX, proj.sy - clientY);
      if (d < bestDist) {
        bestDist = d;
        best = org;
      }
    }
    if (best) return selectSurfaceOrganism(best);
    return null;
  }

  function abductPickedSurfaceOrganism(orgId = null) {
    if (!physics.surfaceActive || !physics.surfaceSession) return null;
    const targetId = orgId ?? pickedSurfaceOrganism?.id;
    if (targetId == null) return null;
    const rec = physics.surfaceSession.abductOrganismById?.(targetId, { queueEvent: false });
    if (!rec) return null;
    abductedSpecimens.push(rec);
    if (pickedSurfaceOrganism && (pickedSurfaceOrganism.id === targetId || pickedSurfaceOrganism.orgRef?.abducted)) {
      pickedSurfaceOrganism.abducted = true;
      pickedSurfaceOrganism.abductedRecord = rec;
    }
    renderCargoInventory();
    syncSurfaceHud();
    updateInspectorCard();
    renderNow(performance.now());
    return rec;
  }

  // Multi-touch pointer tracking: 1-finger orbit/look + click-pick (space & surface aliens/trees!),
  // 2-finger smooth pinch-to-zoom across 40-OOM space, 6-DOF UFO chase zoom, and planetary surfaces!
  const activePointers = new Map();
  let activePointerId = null;
  let lastPinchDist = 0;
  let lastTouchPinchDist = 0;
  let lastGestureScale = 1.0;

  function applyCosmicPinchRatio(ratio) {
    if (physics.surfaceActive) {
      physics.adjustSurfaceChaseDistance(ratio);
      renderNow(performance.now());
    } else if (ufoFlight.mode === 'ufo') {
      ufoFlight.adjustChaseZoom(ratio);
      syncFlightConsoleUi();
      renderNow(performance.now());
    } else {
      stopTour();
      flyTargetLog10 = null;
      const deltaLog = Math.max(-0.45, Math.min(0.45, Math.log10(ratio) * 2.6));
      if (deltaLog < 0 && (pickedGpuMote || selectedTargetId)) {
        targetFocusActive = true;
        if (pickedGpuMote) moteFocusLocked = true;
        pullTargetFocusOnZoomIn(deltaLog);
      }
      const nextSpan = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, log10ViewSpanM + deltaLog));
      const focusedL4Spec = getFocusedSolarBodySpec();
      const autoLandSpan = autoLandLog10SpanForBody(focusedL4Spec);
      if (currentLevel === 4 && deltaLog < 0 && !focusedL4Spec?.isStar && nextSpan < autoLandSpan && !surfaceAutoEntryPending) {
        surfaceAutoEntryPending = true;
        void enterSurfaceViewUi({ bodyIndex: physics.planetaryBodyIndex }).finally(() => {
          surfaceAutoEntryPending = false;
        });
      } else {
        log10ViewSpanM = nextSpan;
        zoomVelocityLog10PerSec = Math.abs(deltaLog) * 10.0;
        void warmVisibleLevels(log10ViewSpanM);
      }
    }
  }

  // Prevent mobile browser page pinch-zoom + TouchEvent fallback for multi-touch pinch consistency across all ULG demos
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length >= 2) {
      e.preventDefault();
      const a = e.touches[0];
      const b = e.touches[1];
      lastTouchPinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pointerMoved = true;
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length >= 2) {
      e.preventDefault();
      if (activePointers.size < 2) {
        const a = e.touches[0];
        const b = e.touches[1];
        const nextDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (lastTouchPinchDist > 8 && nextDist > 8) {
          pointerMoved = true;
          applyCosmicPinchRatio(Math.max(0.75, Math.min(1.35, lastTouchPinchDist / nextDist)));
        }
        lastTouchPinchDist = nextDist;
      }
    } else if (pointerDown) {
      e.preventDefault();
    }
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => { if (!e.touches || e.touches.length < 2) lastTouchPinchDist = 0; }, { passive: true });
  canvas.addEventListener('touchcancel', (e) => { if (!e.touches || e.touches.length < 2) lastTouchPinchDist = 0; }, { passive: true });
  canvas.addEventListener('gesturestart', (e) => { e.preventDefault(); lastGestureScale = Number(e.scale) || 1.0; }, { passive: false });
  canvas.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    const nextScale = Number(e.scale) || 1.0;
    if (activePointers.size < 2 && nextScale > 0.05 && lastGestureScale > 0.05) {
      applyCosmicPinchRatio(Math.max(0.75, Math.min(1.35, lastGestureScale / nextScale)));
    }
    lastGestureScale = nextScale;
  }, { passive: false });

  canvas.addEventListener('pointerdown', (e) => {
    topbarEl?.classList.remove('mobile-tools-open');
    mobileToolsBtn?.classList.remove('active');
    mobileToolsBtn?.setAttribute('aria-expanded', 'false');
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture?.(e.pointerId); } catch {}
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pointerMoved = true;
      return;
    }
    if (activePointerId !== null && activePointerId !== e.pointerId) return;
    activePointerId = e.pointerId;
    pointerDown = true;
    pointerMoved = false;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const nextDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 8 && nextDist > 8) {
        const ratio = Math.max(0.75, Math.min(1.35, lastPinchDist / nextDist));
        pointerMoved = true;
        applyCosmicPinchRatio(ratio);
      }
      lastPinchDist = nextDist;
      return;
    }
    if (pointerDown && (activePointerId === null || e.pointerId === activePointerId)) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
        pointerMoved = true;
        if (autopilot) stopTour();
      }
      if (physics.surfaceActive) {
        physics.addSurfaceLookDelta(-dx * 0.0055, dy * 0.0055);
      } else if (ufoFlight.mode === 'ufo') {
        // Full 6-DOF X/Y/Z Quaternion ship rotation (Shift+Drag or right-button drag rolls around Z!)
        if (e.shiftKey || (e.buttons & 2)) {
          ufoFlight.rotateLocal(0, 0, -dx * 0.008);
        } else {
          ufoFlight.rotateLocal(-dy * 0.006, -dx * 0.006, 0);
        }
        syncFlightConsoleUi();
      } else {
        const orbitSens = e.pointerType === 'touch' ? 0.0068 * 1.25 : 0.0068;
        camState.yaw -= dx * orbitSens;
        camState.pitch = Math.max(-1.42, Math.min(1.42, camState.pitch + dy * orbitSens));
      }
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (!physics.surfaceActive) {
      const hit = pickTargetAt(e.clientX, e.clientY);
      hoveredTargetId = hit?.id || null;
      canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    }
  });
  const endCanvasPointer = (e, allowClick) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
    if (activePointerId !== null && e.pointerId !== activePointerId) {
      if (activePointers.size === 1) {
        const [remId, remPt] = activePointers.entries().next().value;
        activePointerId = remId;
        lastX = remPt.x;
        lastY = remPt.y;
      }
      return;
    }
    if (allowClick && pointerDown && !pointerMoved) {
      if (physics.surfaceActive) {
        const orgHit = pickSurfaceOrganismAt(e.clientX, e.clientY);
        if (!orgHit && pickedSurfaceOrganism) {
          pickedSurfaceOrganism = null;
          updateInspectorCard();
          renderNow(performance.now());
        }
      } else {
        stopTour();
        void pickAnyEntityAt(e.clientX, e.clientY).then((picked) => {
          if (picked && isMobileViewport()) {
            setCommandDeckTab('scan', { autoExpand: false, preferPeek: true });
          }
        });
      }
    }
    pointerDown = false;
    activePointerId = null;
  };
  canvas.addEventListener('pointerup', (e) => endCanvasPointer(e, true));
  canvas.addEventListener('pointercancel', (e) => endCanvasPointer(e, false));
  canvas.addEventListener('dblclick', async (e) => {
    if (physics.surfaceActive) return;
    stopTour();
    const picked = await pickAnyEntityAt(e.clientX, e.clientY);
    if (picked && picked === pickedGpuMote) {
      focusPickedMote({ zoomIn: true });
    } else {
      void initiateHyperdrive();
    }
  });

  // TRUE CONTINUOUS 40-ORDER-OF-MAGNITUDE MOUSE-WHEEL & MACOS TRACKPAD PINCH ZOOM!
  // Zooming inward past an L4 planet's orbital horizon lands/dives onto its surface/atmosphere FIRST
  // so you can drive/fly and sample the exact local terrain or cloud deck beneath you before diving to L5!
  let surfaceAutoEntryPending = false;
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = normalizeWheelDeltaY(e);
    if (physics.surfaceActive) {
      const factor = Math.pow(1.12, Math.max(-2.5, Math.min(2.5, dy / 120)));
      physics.adjustSurfaceChaseDistance(factor);
      renderNow(performance.now());
      return;
    }
    if (ufoFlight.mode === 'ufo' && !e.shiftKey) {
      // In 6-DOF UFO mode, scroll wheel zooms the chase camera smoothly from 0.55x -> 45.0x WAY OUT!
      // (Hold Shift + Wheel to continuously change the 40-OOM cosmic scale span!)
      const factor = Math.pow(1.22, Math.max(-3.0, Math.min(3.0, dy / 120)));
      ufoFlight.adjustChaseZoom(factor);
      syncFlightConsoleUi();
      renderNow(performance.now());
      return;
    }
    stopTour();
    flyTargetLog10 = null;
    // Scroll up (dy < 0) zooms IN (smaller log10SpanM); scroll down zooms OUT
    const deltaLog = Math.max(-0.55, Math.min(0.55, dy * 0.0024));
    if (deltaLog < 0 && (pickedGpuMote || selectedTargetId)) {
      targetFocusActive = true;
      if (pickedGpuMote) moteFocusLocked = true;
      pullTargetFocusOnZoomIn(deltaLog);
    }
    const nextSpan = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, log10ViewSpanM + deltaLog));
    const focusedL4Spec = getFocusedSolarBodySpec();
    const autoLandSpan = autoLandLog10SpanForBody(focusedL4Spec);
    if (currentLevel === 4 && deltaLog < 0 && !focusedL4Spec?.isStar && nextSpan < autoLandSpan && !surfaceAutoEntryPending) {
      surfaceAutoEntryPending = true;
      void enterSurfaceViewUi({ bodyIndex: physics.planetaryBodyIndex }).finally(() => {
        surfaceAutoEntryPending = false;
      });
      return;
    }
    log10ViewSpanM = nextSpan;
    zoomVelocityLog10PerSec = Math.abs(deltaLog) * 10.0;
    void warmVisibleLevels(log10ViewSpanM);
  }, { passive: false });

  // Safari macOS native trackpad pinch gestures (`gesturestart`/`gesturechange`)
  let lastUvGestureScale = 1.0;
  canvas.addEventListener('gesturestart', (e) => {
    e.preventDefault();
    lastUvGestureScale = Number(e.scale) || 1.0;
  }, { passive: false });
  canvas.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    const nextScale = Number(e.scale) || 1.0;
    if (nextScale > 0.05 && lastUvGestureScale > 0.05) {
      const ratio = lastUvGestureScale / nextScale;
      if (physics.surfaceActive) {
        physics.adjustSurfaceChaseDistance(ratio);
        renderNow(performance.now());
      } else {
        flyTargetLog10 = null;
        const deltaLog = Math.max(-0.45, Math.min(0.45, Math.log10(ratio) * 2.2));
        log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, log10ViewSpanM + deltaLog));
        void warmVisibleLevels(log10ViewSpanM);
      }
    }
    lastUvGestureScale = nextScale;
  }, { passive: false });

  // ---- 2D Emission Spectrograph & Live Scientific Plots ----
  function drawSpectrograph(target) {
    if (!specCanvas) return;
    const ctx2 = specCanvas.getContext('2d');
    if (!ctx2) return;
    const w = specCanvas.width;
    const h = specCanvas.height;
    ctx2.fillStyle = '#040812';
    ctx2.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const nm = 380 + (x / w) * 340;
      const [r, g, b] = wavelengthNmToRgb(nm);
      ctx2.fillStyle = `rgba(${r},${g},${b},0.16)`;
      ctx2.fillRect(x, 0, 2, h);
    }
    const activeBundle = currentLevel >= 5
      ? physics.getCachedElementBundle(currentLevel === 5 ? physics.mdElementZ : physics.quantumZ, physics.quantumRelativistic)
      : null;
    const lines = buildEmissionLinesForContext(currentLevel, target, activeBundle);
    for (const ln of lines) {
      const x = ((ln.wavelengthNm - 380) / 340) * w;
      if (x < 0 || x > w) continue;
      const [r, g, b] = wavelengthNmToRgb(ln.wavelengthNm);
      const a = Math.max(0.25, Math.min(1, ln.intensity));
      ctx2.fillStyle = `rgba(${r},${g},${b},${a.toFixed(2)})`;
      ctx2.fillRect(x - 1.5, 0, 3, h);
      ctx2.fillStyle = `rgba(255,255,255,${(a * 0.45).toFixed(2)})`;
      ctx2.fillRect(x - 0.5, 2, 1, h - 4);
    }
    // Overlay orbital remote-sensing absorption / photosynthetic red-edge markers at L2 & L4!
    if ((currentLevel === 2 || currentLevel === 4) && lastOrbitalRemoteSensing?.spectralFeaturesNm?.length) {
      for (const feat of lastOrbitalRemoteSensing.spectralFeaturesNm) {
        const x = ((feat.nm - 380) / 340) * w;
        if (x < 2 || x > w - 2) continue;
        ctx2.fillStyle = feat.isBio ? '#34d399' : '#fbbf24';
        ctx2.fillRect(x - 1, 0, 2, h);
        ctx2.fillStyle = 'rgba(2, 6, 23, 0.78)';
        ctx2.fillRect(Math.min(w - 38, x + 2), 1, 36, 9);
        ctx2.fillStyle = feat.isBio ? '#a7f3d0' : '#fde68a';
        ctx2.font = '700 7.5px monospace';
        ctx2.fillText(feat.label.slice(0, 7), Math.min(w - 36, x + 3), 8);
      }
    }
  }

  function drawScientificPlot() {
    if (!plotCanvas) return;
    const ctx2 = plotCanvas.getContext('2d');
    if (!ctx2) return;
    const w = plotCanvas.width;
    const h = plotCanvas.height;
    ctx2.fillStyle = '#050b16';
    ctx2.fillRect(0, 0, w, h);
    ctx2.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx2.lineWidth = 1;
    ctx2.strokeRect(8, 8, w - 16, h - 18);
    if (plotMeta) plotMeta.textContent = '—';

    const drawCurve = (xs, ys, color, fillRgba = null, dashed = false) => {
      if (!xs.length) return;
      ctx2.beginPath();
      if (dashed) ctx2.setLineDash([3, 3]);
      for (let i = 0; i < xs.length; i += 1) {
        if (i === 0) ctx2.moveTo(xs[i], ys[i]);
        else ctx2.lineTo(xs[i], ys[i]);
      }
      ctx2.strokeStyle = color;
      ctx2.lineWidth = dashed ? 1.2 : 2.0;
      ctx2.stroke();
      ctx2.setLineDash([]);
      if (fillRgba) {
        ctx2.lineTo(xs[xs.length - 1], h - 10);
        ctx2.lineTo(xs[0], h - 10);
        ctx2.closePath();
        ctx2.fillStyle = fillRgba;
        ctx2.fill();
      }
    };

    if (currentLevel === 0) {
      const pk = physics.cosmoTelemetry?.powerSpectrumPk;
      if (!pk?.kBins?.length) return;
      if (plotMeta) plotMeta.textContent = `D/D₀ = ${(pk.linearGrowthRatio || 1).toFixed(2)}× · ${pk.kBins.length} k-bins`;
      const logK = pk.kBins.map((k) => Math.log10(Math.max(1e-4, k)));
      const logP = pk.pkValues.map((p) => Math.log10(Math.max(1e-6, p)));
      const kMin = Math.min(...logK);
      const kMax = Math.max(kMin + 0.2, ...logK);
      const p0 = physics.cosmoFirstPk?.pkValues?.map((p) => Math.log10(Math.max(1e-6, p))) || [];
      const allP = [...logP, ...p0];
      const pMin = Math.min(...allP) - 0.3;
      const pMax = Math.max(pMin + 1.0, ...allP) + 0.3;
      const mx = (lk) => 12 + ((lk - kMin) / (kMax - kMin)) * (w - 24);
      const my = (lp) => (h - 12) - ((lp - pMin) / (pMax - pMin)) * (h - 24);
      if (p0.length === logK.length) drawCurve(logK.map(mx), p0.map(my), 'rgba(148,163,184,0.6)', null, true);
      drawCurve(logK.map(mx), logP.map(my), '#38bdf8', 'rgba(56,189,248,0.16)', false);
    } else if (currentLevel === 1) {
      if (plotMeta) plotMeta.textContent = `Gate 1 H/He/C/O · Z=${physics.galaxyMetallicity.toFixed(1)} Z☉`;
      const n = 48;
      const xs = []; const ys = [];
      for (let i = 0; i < n; i += 1) {
        const logT = 2.0 + (i / (n - 1)) * 6.0;
        const lam = physics.evaluateIsmRadiativeCoolingErgCm3PerS(Math.pow(10, logT), physics.galaxyMetallicity, physics.ismCoolingAnchors);
        const logL = Math.log10(Math.max(1e-28, lam));
        xs.push(12 + (i / (n - 1)) * (w - 24));
        ys.push((h - 12) - ((logL - (-26.5)) / 5.5) * (h - 24));
      }
      drawCurve(xs, ys.map((y) => Math.max(10, Math.min(h - 12, y))), '#a78bfa', 'rgba(167,139,250,0.18)', false);
    } else if (currentLevel === 2) {
      if (['xray-binary', 'bns-kilonova', 'type-ia', 'bbh-merger'].includes(physics.solarMode) && physics.relBinaryTelemetry?.gwStrainHistory?.length) {
        const hist = physics.relBinaryTelemetry.gwStrainHistory;
        if (plotTitle) plotTitle.textContent = '2.5PN GRAVITATIONAL-WAVE STRAIN h_+(t)';
        if (plotMeta) plotMeta.textContent = `f_GW=${(physics.relBinaryTelemetry.gwFrequency || 0).toFixed(2)} · sep=${(physics.relBinaryTelemetry.separation || 0).toFixed(2)}`;
        const hMax = Math.max(0.08, ...hist.map((v) => Math.abs(v)));
        const xs = hist.map((_, i) => 12 + (i / Math.max(1, hist.length - 1)) * (w - 24));
        const ys = hist.map((v) => (h * 0.5) - (v / hMax) * (h * 0.38));
        drawCurve(xs, ys, '#38bdf8', 'rgba(56,189,248,0.14)', false);
      } else if (physics.solarMode === 'quasar-jet') {
        if (plotTitle) plotTitle.textContent = 'NOVIKOV–THORNE DISK T(r) & BZ JET';
        const kt = physics.kerrJetTelemetry;
        if (!kt) return;
        const spinStr = Number.isFinite(kt.spinA) ? kt.spinA.toFixed(2) : '—';
        const iscoStr = Number.isFinite(kt.rIscoRg) ? kt.rIscoRg.toFixed(2) : '—';
        const gamStr = Number.isFinite(kt.maxLorentzGamma) ? kt.maxLorentzGamma.toFixed(1) : '—';
        if (plotMeta) plotMeta.textContent = `a*=${spinStr} · r_ISCO=${iscoStr} r_g · Γ=${gamStr}`;
        const xs = []; const ys = [];
        for (let i = 0; i < 48; i += 1) {
          const rRatio = 1.02 + (i / 47) * 9.0;
          const nt = Math.pow(1 / rRatio, 0.75) * Math.pow(Math.max(0.01, 1 - Math.sqrt(1 / rRatio)), 0.25);
          xs.push(12 + (i / 47) * (w - 24));
          ys.push((h - 12) - Math.min(1, nt * 2.2) * (h - 24));
        }
        drawCurve(xs, ys, '#f472b6', 'rgba(244,114,182,0.20)', false);
      } else {
        if (plotTitle) plotTitle.textContent = UNIVERSES_SCALES[2].plotTitle;
        const c0 = physics.solarConservation0;
        const c1 = physics.solarConservation;
        const dERel = c0 && c1 ? Math.abs(c1.totalEnergy - c0.totalEnergy) / Math.max(1e-12, Math.abs(c0.totalEnergy)) : 0;
        if (plotMeta) plotMeta.textContent = `|ΔE/E₀|=${dERel.toExponential(1)} · ${physics.solarEngine?.totalCount || 0} bodies`;
        const cat = physics.getActiveSystemCatalog();
        const planets = cat.filter((b) => !b.isStar && (b.parent === 0 || b.parent === -2) && b.id !== 'halley');
        const barW = (w - 32) / Math.max(1, planets.length);
        planets.forEach((p, i) => {
          const frac = Math.min(1, Math.log10(Math.max(30, p.tempK)) / 3.3);
          const bh = frac * (h - 28);
          const bx = 16 + i * barW + 2;
          ctx2.fillStyle = `rgb(${Math.round(p.color0[0] * 255)},${Math.round(p.color0[1] * 255)},${Math.round(p.color0[2] * 255)})`;
          ctx2.fillRect(bx, h - 12 - bh, Math.max(6, barW - 6), bh);
          ctx2.fillStyle = '#94a3b8';
          ctx2.font = '8.5px monospace';
          ctx2.fillText(p.name.split(' ').slice(-1)[0].replace(/[()]/g, '').slice(0, 4), bx, h - 14 - bh);
        });
      }
    } else if (currentLevel === 3) {
      if (physics.stellarMode === 'pulsar' || physics.stellarMode === 'magnetar') {
        if (plotTitle) plotTitle.textContent = physics.stellarMode === 'magnetar' ? 'MAGNETAR HALL-YIELD FLARE LIGHT CURVE' : 'PULSAR SPIN-DOWN BEAM FLUX';
        const hist = physics.magnetosphereTelemetry?.flareHistory;
        if (!hist?.length) return;
        const bT = Number(physics.magnetosphereTelemetry.surfaceBFieldTesla);
        if (plotMeta) plotMeta.textContent = `B=${Number.isFinite(bT) ? bT.toExponential(1) : '—'} T · Flares=${physics.magnetosphereTelemetry.flareCount ?? 0}`;
        const fMax = Math.max(0.4, ...hist);
        const xs = hist.map((_, i) => 12 + (i / Math.max(1, hist.length - 1)) * (w - 24));
        const ys = hist.map((v) => (h - 12) - (v / fMax) * (h - 24));
        drawCurve(xs, ys, physics.stellarMode === 'magnetar' ? '#f472b6' : '#38bdf8', 'rgba(244,114,182,0.18)', false);
      } else if (physics.stellarMode === 'white-dwarf-tov') {
        if (plotTitle) plotTitle.textContent = 'WEBGPU GR TOV MASS–RADIUS M(R) SEQUENCE';
        if (!physics.tovCurve?.length) return;
        const pts = physics.tovCurve.filter((p) => p.radiusKm > 1 && p.massSolar > 0.05);
        if (plotMeta) plotMeta.textContent = `${pts.length} GR TOV solutions · WD → NS → BH`;
        if (pts.length < 2) return;
        const xs = pts.map((p) => 12 + ((Math.log10(p.radiusKm) - 0.8) / 3.6) * (w - 24));
        const ys = pts.map((p) => (h - 12) - Math.min(1, p.massSolar / 3.2) * (h - 24));
        drawCurve(xs, ys, '#34d399', 'rgba(52,211,153,0.18)', false);
      } else if (physics.stellarMode === 'black-hole') {
        if (plotTitle) plotTitle.textContent = 'NOVIKOV–THORNE DISK T(r) & BZ JET';
        const kt = physics.stellarBhJetTelemetry;
        if (!kt) return;
        const spinStr = Number.isFinite(kt.spinA) ? kt.spinA.toFixed(2) : '—';
        const iscoStr = Number.isFinite(kt.rIscoRg) ? kt.rIscoRg.toFixed(2) : '—';
        const gamStr = Number.isFinite(kt.maxLorentzGamma) ? kt.maxLorentzGamma.toFixed(1) : '—';
        if (plotMeta) plotMeta.textContent = `a*=${spinStr} · r_ISCO=${iscoStr} r_g · Γ=${gamStr}`;
        const xs = []; const ys = [];
        for (let i = 0; i < 48; i += 1) {
          const rRatio = 1.02 + (i / 47) * 9.0;
          const nt = Math.pow(1 / rRatio, 0.75) * Math.pow(Math.max(0.01, 1 - Math.sqrt(1 / rRatio)), 0.25);
          xs.push(12 + (i / 47) * (w - 24));
          ys.push((h - 12) - Math.min(1, nt * 2.2) * (h - 24));
        }
        drawCurve(xs, ys, '#f472b6', 'rgba(244,114,182,0.20)', false);
      } else {
        if (plotTitle) plotTitle.textContent = UNIVERSES_SCALES[3].plotTitle;
        const tel = physics.stellarTelemetry;
        const T = Math.max(2e6, tel?.coreTempK || 1.5e7);
        const kTKeV = T * 8.617333262e-8;
        const EgKeV = 493.0;
        const peakKeV = 1.22 * Math.pow(Math.max(1e-2, T * 1e-6), 2 / 3);
        if (plotMeta) plotMeta.textContent = `E₀=${peakKeV.toFixed(1)} keV · LE ξ₁=${(physics.stellarLaneEmden?.solutions?.[1]?.xi1 || 6.9).toFixed(2)}`;
        const eMax = Math.max(20, peakKeV * 3.0);
        const n = 48;
        const xs = []; const mbY = []; const gamRaw = [];
        let gMax = 1e-300;
        for (let i = 1; i <= n; i += 1) {
          const e = (i / n) * eMax;
          const x = 12 + (i / n) * (w - 24);
          const mb = Math.exp(-Math.min(50, e / Math.max(1e-3, kTKeV)));
          const tun = Math.exp(-Math.min(60, Math.sqrt(EgKeV / Math.max(0.05, e))));
          const g = mb * tun;
          if (g > gMax) gMax = g;
          xs.push(x);
          mbY.push((h - 12) - Math.min(1, mb) * (h - 24));
          gamRaw.push(g);
        }
        const gamY = gamRaw.map((g) => (h - 12) - (g / Math.max(1e-300, gMax)) * (h - 24));
        drawCurve(xs, mbY, 'rgba(251,191,36,0.65)', null, true);
        drawCurve(xs, gamY, '#34d399', 'rgba(52,211,153,0.28)', false);
      }
    } else if (currentLevel === 4) {
      const prof = physics.planetaryResult?.profile || [];
      if (prof.length < 2) return;
      const rMax = Math.max(1, physics.planetaryResult.radiusM || prof[prof.length - 1]?.radiusM || 6.37e6);
      const pMax = Math.max(1e5, prof[0].pressurePa || 0);
      const rhoMax = Math.max(100, ...prof.map((p) => p.densityKgPerM3 || 0));
      const pLbl = pMax >= 1e9 ? `${(pMax / 1e9).toFixed(0)} GPa` : `${(pMax / 1e6).toFixed(1)} MPa`;
      const moiLbl = Number.isFinite(physics.planetaryResult?.moiFactor) ? physics.planetaryResult.moiFactor.toFixed(3) : '—';
      if (plotMeta) plotMeta.textContent = `P_c=${pLbl} · MoI=${moiLbl}`;
      const xs = prof.map((p) => 12 + Math.min(1, p.radiusM / rMax) * (w - 24));
      const pYs = prof.map((p) => (h - 12) - Math.min(1, Math.max(0, p.pressurePa / pMax)) * (h - 24));
      const rYs = prof.map((p) => (h - 12) - Math.min(1, Math.max(0, p.densityKgPerM3 / rhoMax)) * (h - 24));
      drawCurve(xs, pYs, '#fb923c', 'rgba(251,146,60,0.16)', false);
      drawCurve(xs, rYs, '#38bdf8', null, false);
    } else if (currentLevel === 5) {
      const rdf = physics.mdRdfHistory;
      if (!rdf?.length) return;
      if (plotMeta) plotMeta.textContent = `Phase: ${physics.mdTelemetry?.emergentPhase || '—'} · ⟨Z⟩=${(physics.mdTelemetry?.meanCoordination || 0).toFixed(1)}`;
      const peak = Math.max(1, ...rdf);
      const xs = rdf.map((_, i) => 12 + (i / (rdf.length - 1)) * (w - 24));
      const ys = rdf.map((v) => (h - 12) - (v / peak) * (h - 24));
      drawCurve(xs, ys, '#34d399', 'rgba(52,211,153,0.22)', false);
    } else if (currentLevel === 6) {
      const res = physics.getCachedElementBundle(physics.quantumZ, physics.quantumRelativistic);
      const atom = res?.visualData?.atom;
      const rGrid = atom?.radialGrid?.r || atom?.rGrid;
      const rhoGrid = atom?.radialGrid?.rho || atom?.rho;
      if (!rGrid?.length || !rhoGrid?.length) return;
      const n = Math.min(rGrid.length, rhoGrid.length);
      if (n < 2) return;
      if (plotMeta) plotMeta.textContent = `Dirac–KS ${physics.quantumRelativistic ? 'Rel ON' : 'Rel OFF'} · Z=${physics.quantumZ}`;
      const raw = [];
      let vmax = 1e-9;
      for (let i = 0; i < n; i += 1) {
        const r = Number(rGrid[i]) || 0;
        const v = 4 * Math.PI * r * r * Math.max(0, Number(rhoGrid[i]) || 0);
        if (v > vmax) vmax = v;
        raw.push([r, v]);
      }
      // Valence-aware cutoff (4πr²ρ >= 0.2% peak) + sqrt(r/rCut) radial display scale so BOTH
      // deep 1s/2s core shells AND diffuse outer valence shells (e.g. Cs 6s / Au 6s / U 7s) resolve crisply!
      let rCut = Math.max(2.0, raw[n - 1][0]);
      for (let i = n - 1; i >= 0; i -= 1) {
        if (raw[i][1] >= vmax * 0.002) {
          rCut = Math.max(2.0, Math.min(14.0, raw[i][0] * 1.15));
          break;
        }
      }
      let active = raw.filter(([r]) => r <= rCut);
      if (active.length < 2) {
        active = raw;
        rCut = Math.max(1e-3, raw[n - 1][0]);
      }
      const stride = Math.max(1, Math.floor(active.length / 220));
      const xs = [];
      const ys = [];
      for (let i = 0; i < active.length; i += stride) {
        const [r, v] = active[i];
        xs.push(12 + Math.sqrt(Math.max(0, Math.min(1, r / rCut))) * (w - 24));
        ys.push((h - 12) - (v / vmax) * (h - 24));
      }
      if (xs.length >= 2) {
        drawCurve(xs, ys, '#38bdf8', 'rgba(56,189,248,0.22)', false);
      }
    } else if (currentLevel === 7) {
      const td = physics.tdseTelemetry;
      if (!td?.prob?.length) return;
      if (plotMeta) plotMeta.textContent = `P_in=${(td.pInside * 100).toFixed(1)}% · P_tun=${(td.pTunneled * 100).toFixed(2)}%`;
      const n = td.prob.length;
      const pMax = Math.max(1e-4, ...td.prob);
      const vMax = Math.max(1, ...td.potRawMeV);
      const xs = Array.from({ length: n }, (_, i) => 12 + (i / (n - 1)) * (w - 24));
      const vYs = Array.from({ length: n }, (_, i) => (h - 12) - Math.max(0, td.potRawMeV[i] / vMax) * (h - 26));
      const pYs = Array.from({ length: n }, (_, i) => (h - 12) - (td.prob[i] / pMax) * (h - 24));
      drawCurve(xs, vYs, 'rgba(251,191,36,0.72)', null, true);
      drawCurve(xs, pYs, '#34d399', 'rgba(52,211,153,0.28)', false);
    }
  }

  let lastSampleStripSig = '';
  function renderSampleDrilldownStrip() {
    if (!sampleStripEl) return;
    const sm = physics.activeSampledMaterial;
    const show = Boolean(sm && currentLevel >= 5 && !physics.surfaceActive);
    sampleStripEl.classList.toggle('active', show);
    if (!show) {
      lastSampleStripSig = '';
      return;
    }
    const sig = `${sm.id}:${currentLevel}:${physics.mdElementZ}:${physics.quantumMode}:${physics.quantumMoleculeKey}:${physics.quantumZ}:${physics.nuclearZ}:${savedSurfaceCheckpoint ? savedSurfaceCheckpoint.vehicleLabel : 'none'}`;
    if (sig === lastSampleStripSig) return;
    lastSampleStripSig = sig;
    const compBtns = (sm.compounds || []).slice(0, 4).map((c, idx) => {
      const isAct = currentLevel === 6 && physics.quantumMode === 'molecule' && physics.quantumMoleculeKey === c.moleculeKey;
      const pct = Number.isFinite(c.moleFrac) ? ` ${(c.moleFrac * 100).toFixed(c.moleFrac >= 0.1 ? 0 : 1)}%` : '';
      return `<button class="uv-chip compound ${isAct ? 'active' : ''}" data-sample-comp="${idx}" type="button" title="Inspect ${c.name} (${c.formula}) molecular orbitals on L6">${c.formula}${pct}</button>`;
    }).join('');
    const elBtns = (sm.elements || []).slice(0, 6).map((el) => {
      const isAct = (currentLevel === 5 && physics.mdElementZ === el.Z)
        || (currentLevel === 6 && physics.quantumMode === 'atom' && physics.quantumZ === el.Z)
        || (currentLevel === 7 && physics.nuclearZ === el.Z);
      return `<button class="uv-chip ${isAct ? 'active' : ''}" data-sample-el="${el.Z}" type="button" title="Examine ${el.name} (Z=${el.Z}) at this scale">${el.sym}(${el.Z})</button>`;
    }).join('');
    const backBtnHtml = savedSurfaceCheckpoint
      ? `<button class="uv-chip active" id="uv-back-to-surface-btn" data-return-surface="1" type="button" style="border-color:rgba(52,211,153,0.75);background:rgba(16,185,129,0.28);color:#ecfdf5;" title="Return directly to your parked ${savedSurfaceCheckpoint.vehicleLabel} on ${savedSurfaceCheckpoint.worldName}">↩ Back to ${savedSurfaceCheckpoint.vehicleLabel}</button>`
      : '';
    const activeCompFormula = (currentLevel === 6 && physics.quantumMode === 'molecule')
      ? (physics.MOLECULE_SPECS?.[physics.quantumMoleculeKey]?.formula || sm.compounds?.[0]?.formula || sm.formula)
      : (sm.compounds?.[0]?.formula || sm.formula || symbolForZ(physics.mdElementZ || sm.primaryZ || 14));
    const matLabHref = buildMaterialPhysicsLabUrl({
      formula: (currentLevel === 6 && physics.quantumMode === 'atom') ? null : activeCompFormula,
      Z: currentLevel === 7 ? physics.nuclearZ : (currentLevel === 6 ? physics.quantumZ : (physics.mdElementZ || sm.primaryZ || 14)),
      tab: currentLevel === 7 ? 'nuclear' : (currentLevel === 6 && physics.quantumMode === 'atom' ? 'atomic' : (currentLevel === 5 ? 'md' : 'compound')),
      tempK: sm.tempK
    });
    const dynamicsHref = buildMaterialDynamicsUrl({
      primaryFormula: activeCompFormula,
      formulas: sm.compounds || [],
      Z: physics.mdElementZ || sm.primaryZ || 14,
      tempK: sm.tempK,
      gravityMS2: sm.gravityMS2,
      hasWaterOcean: Boolean(sm.hasWaterOcean),
      worldName: sm.worldName,
      locationTag: sm.locationTag
    });
    const matLabChipLbl = (currentLevel === 6 && physics.quantumMode === 'atom') || currentLevel === 7
      ? `⚛️ Material Lab (${symbolForZ(currentLevel === 7 ? physics.nuclearZ : physics.quantumZ)}) ↗`
      : `⚛️ Material Lab (${activeCompFormula}) ↗`;
    sampleStripEl.innerHTML = `
      <div class="uv-sample-head">
        <span>🔬 ${sm.worldName} · ${sm.shortLabel}</span>
        ${backBtnHtml || `<span style="color:var(--muted);">${sm.locationTag}</span>`}
      </div>
      <div class="uv-chip-row"><span class="uv-chip-lbl">Compounds:</span>${compBtns}</div>
      <div class="uv-chip-row"><span class="uv-chip-lbl">Elements:</span>${elBtns}</div>
      <div class="uv-chip-row">
        <span class="uv-chip-lbl">Step:</span>
        <button class="uv-chip ${currentLevel === 5 ? 'active' : ''}" data-sample-step="5" type="button">L5 Lattice</button>
        <button class="uv-chip ${currentLevel === 6 && physics.quantumMode === 'molecule' ? 'active' : ''}" data-sample-step="6m" type="button">L6 Compound</button>
        <button class="uv-chip ${currentLevel === 6 && physics.quantumMode === 'atom' ? 'active' : ''}" data-sample-step="6a" type="button">L6 Element</button>
        <button class="uv-chip ${currentLevel === 7 ? 'active' : ''}" data-sample-step="7" type="button">L7 Nucleus</button>
        <a class="uv-chip" data-sibling-lab="1" href="${matLabHref}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:rgba(96,165,250,0.7);color:#bfdbfe;" title="Load ${activeCompFormula} into Material Physics Lab &amp; run full 6-tab Recursive Compound Backfeed">${matLabChipLbl}</a>
        <a class="uv-chip" data-sibling-lab="1" href="${dynamicsHref}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:rgba(251,191,36,0.7);color:#fde68a;" title="Simulate ${activeCompFormula} rigid/SPH/thermal/chemical dynamics in ULG Material Dynamics">🧱 Dynamics ↗</a>
        <a class="uv-chip" data-sibling-lab="1" href="./organic-lab.html" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:rgba(52,211,153,0.65);color:#a7f3d0;" title="Open Organic Chemistry Lab">🧫 Chem Lab ↗</a>
        ${sm.xenoUrl ? `<a class="uv-chip" data-sibling-lab="1" href="${sm.xenoUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:rgba(167,139,250,0.65);color:#ddd6fe;" title="Synthesize native alien membranes &amp; biopolymers for this world in Life Lab">🧬 Bio Lab ↗</a>` : ''}
      </div>`;
    for (const a of sampleStripEl.querySelectorAll('a[data-sibling-lab]')) {
      a.addEventListener('click', (ev) => {
        const href = a.getAttribute('href');
        if (href && exoBridge.openSiblingLab(href)) ev.preventDefault();
      });
    }
    sampleStripEl.querySelector('[data-return-surface]')?.addEventListener('click', () => {
      void returnToSavedSurface();
    });
    for (const b of sampleStripEl.querySelectorAll('[data-sample-comp]')) {
      b.addEventListener('click', () => {
        const comp = sm.compounds?.[Number(b.dataset.sampleComp)];
        if (comp) void inspectSampledCompound(comp);
      });
    }
    for (const b of sampleStripEl.querySelectorAll('[data-sample-el]')) {
      b.addEventListener('click', () => {
        const z = Number(b.dataset.sampleEl);
        if (z > 0) void inspectSampledElement(z, { targetLevel: currentLevel });
      });
    }
    for (const b of sampleStripEl.querySelectorAll('[data-sample-step]')) {
      b.addEventListener('click', () => {
        const st = b.dataset.sampleStep;
        if (st === '5') void inspectSampledElement(physics.mdElementZ || sm.primaryZ, { targetLevel: 5 });
        else if (st === '6m') void inspectSampledCompound(sm.compounds?.[0]);
        else if (st === '6a') void inspectSampledElement(physics.quantumZ || sm.primaryZ, { targetLevel: 6 });
        else if (st === '7') void inspectSampledElement(physics.nuclearZ || physics.quantumZ || sm.primaryZ, { targetLevel: 7 });
      });
    }
  }

  function updateInspectorCard() {
    const sc = UNIVERSES_SCALES[currentLevel];
    const hasMote = Boolean(pickedGpuMote && pickedGpuMote.level === currentLevel);
    const target = hasMote ? pickedGpuMote : getSelectedTarget();
    const dilation = physics.computeScaleAdaptiveTimeDilation(log10ViewSpanM, {
      surfaceActive: physics.surfaceActive,
      userTimeScale: timeScale
    });
    if (scaleBadge) scaleBadge.textContent = `10^${log10ViewSpanM.toFixed(1)} m`;
    if (clockBadge) clockBadge.textContent = dilation.clockLabel;
    if (zoomReadout) zoomReadout.textContent = formatPhysicalSpan(log10ViewSpanM);
    if (zoomSlider && document.activeElement !== zoomSlider) zoomSlider.value = log10ViewSpanM.toFixed(2);
    if (targetKicker) {
      targetKicker.textContent = hasMote
        ? `GPU MOTE INSPECTOR · L${sc.level} · ${formatPhysicalSpan(log10ViewSpanM)}`
        : `L${sc.level} · ${sc.name.toUpperCase()} · ${formatPhysicalSpan(log10ViewSpanM)}`;
    }
    if (targetName) targetName.textContent = target?.name || sc.name;
    if (targetSub) targetSub.textContent = target?.subtitle || sc.engineSchema;
    if (compText) compText.textContent = target?.composition || '';
    if (specTitle) specTitle.textContent = currentLevel >= 5 ? 'GATE 1 OPTICAL SPECTRUM' : 'EMISSION SPECTROGRAPH';
    if (focusMoteBtn) {
      focusMoteBtn.style.display = hasMote && !physics.surfaceActive ? 'inline-flex' : 'none';
      focusMoteBtn.textContent = moteFocusLocked ? '🎯 Locked' : '🎯 Focus';
      focusMoteBtn.classList.toggle('active', moteFocusLocked);
    }

    let cells = [];
    if (hasMote && Array.isArray(pickedGpuMote.stats) && pickedGpuMote.stats.length) {
      cells = pickedGpuMote.stats;
    } else if (currentLevel === 0) {
      if (physics.cosmoMode !== 'web' && physics.cosmoBaryonTelemetry) {
        const bt = physics.cosmoBaryonTelemetry;
        const tempLabel = bt.redshiftZ > 100
          ? `${bt.cmbTempK.toFixed(0)} K`
          : (bt.maxGasTempK >= 1e5 ? `${(bt.maxGasTempK / 1e6).toFixed(1)} MK` : `${Math.round(bt.maxGasTempK).toLocaleString()} K`);
        cells = [
          ['Redshift z', `${bt.redshiftZ.toFixed(bt.redshiftZ > 100 ? 0 : 2)}`],
          ['T_CMB / Gas', tempLabel],
          ['Ionized x_HII', `${(bt.meanIonizedFraction * 100).toFixed(1)}%`],
          ['Lensing κ_max', `${bt.maxLensingKappa.toFixed(2)}`]
        ];
      } else {
        const ct = physics.cosmoTelemetry;
        cells = [
          ['Scale a(t)', ct ? ct.scaleFactorA.toFixed(3) : '—'],
          ['Redshift z', ct ? ct.redshiftZ.toFixed(2) : '—'],
          ['Density σ', ct ? ct.sigmaDensity.toFixed(3) : '—'],
          ['GPU Submits', ct ? `${ct.submitsPerStep}/step` : '—']
        ];
      }
    } else if (currentLevel === 1) {
      cells = [
        ['GPU Particles', `${(physics.galaxyEngine?.count || 0).toLocaleString()}`],
        ['Morphology', physics.galaxyPreset],
        ['DM Halo', 'NFW / Hernquist'],
        ['GPU Steps', `${physics.galaxyEngine?.stepIndex || 0}`]
      ];
    } else if (currentLevel === 2) {
      if (physics.solarMode === 'formation' && physics.protoplanetarySession && physics.protoplanetaryTelemetry) {
        const pt = physics.protoplanetaryTelemetry;
        cells = [
          ['Snow Line', `${pt.snowLineAu.toFixed(2)} AU`],
          ['Rocky / Icy', `${pt.rockyPebbles} / ${pt.icyPebbles}`],
          ['Accreted', `${pt.accretedPebbles} peb`],
          ['Rigid Bodies', `${pt.rigidBodyCount} (DLM)`]
        ];
      } else if (physics.solarMode === 'quasar-jet') {
        const kt = physics.kerrJetTelemetry;
        cells = [
          ['Kerr Spin a*', kt && Number.isFinite(kt.spinA) ? kt.spinA.toFixed(2) : '—'],
          ['Lorentz Γ_max', kt && Number.isFinite(kt.maxLorentzGamma) ? `${kt.maxLorentzGamma.toFixed(2)}×` : '—'],
          ['r_ISCO / r_g', kt && Number.isFinite(kt.rIscoRg) ? `${kt.rIscoRg.toFixed(2)}` : '—'],
          ['BZ Jet Parcels', kt && Number.isFinite(kt.activeJetParcels) ? `${kt.activeJetParcels}` : '—']
        ];
      } else if (['xray-binary', 'bns-kilonova', 'type-ia', 'bbh-merger'].includes(physics.solarMode) && physics.relBinaryTelemetry) {
        const rt = physics.relBinaryTelemetry;
        cells = [
          ['Separation', rt.merged ? 'MERGED' : rt.separation.toFixed(2)],
          ['GW Strain h_+', rt.gwStrainPlus.toFixed(3)],
          ['Remnant', rt.remnantType.slice(0, 14)],
          ['r-Proc Parcels', `${rt.rProcessEjectaCount}`]
        ];
      } else if (['comet-tails', 'hot-jupiter'].includes(physics.solarMode) && physics.radWindL2Telemetry) {
        const wt = physics.radWindL2Telemetry;
        cells = [
          ['Regime', wt.regime],
          ['Ionized x_HII', `${(wt.meanIonizedFraction * 100).toFixed(1)}%`],
          ['Mean Outflow', `${wt.meanOutflowSpeed.toFixed(2)}`],
          ['Live Parcels', `${wt.activeParcels}`]
        ];
      } else if (['roche-rings', 'giant-impact', 'red-giant', 'tde'].includes(physics.solarMode) && physics.tidalRocheTelemetry) {
        const tt = physics.tidalRocheTelemetry;
        cells = [
          ['Ruptured', `${(tt.rupturedFraction * 100).toFixed(0)}%`],
          ['Max Strain', tt.maxTidalStrain.toFixed(2)],
          ['Mean Radius', tt.meanRadiusSim.toFixed(2)],
          ['Live Debris', `${tt.activeParticles}`]
        ];
      } else {
        const c1 = physics.solarConservation;
        const cat = physics.getActiveSystemCatalog();
        const spec = cat[physics.focusedSolarBodyIndex] || cat[0];
        const arch = physics.useSolReference ? 'Sol (1★)' : `${physics.activeCausalSystem?.starCount || 1}★ ${physics.activeCausalSystem?.architecture || 'single'}`;
        cells = [
          ['Focus', (spec?.name || 'World').slice(0, 18)],
          ['Architecture', arch],
          ['True Radius', spec ? `${spec.radiusKm.toLocaleString()} km` : '—'],
          ['Sim Time', `${(physics.solarEngine?.simTimeYr || 0).toFixed(3)} yr`]
        ];
        if (c1 && physics.galaxyBranch === 'smbh-core') {
          cells[0] = ['SMBH Mass', '4.3×10⁶ M☉'];
          cells[1] = ['Lensing', lensingEnabled ? 'Active WGSL' : 'OFF'];
        }
      }
    } else if (currentLevel === 3) {
      if (physics.stellarMode === 'nebular-mhd' && physics.nebulaMhdTelemetry) {
        const nt = physics.nebulaMhdTelemetry;
        cells = [
          ['Mag Energy', `${nt.magneticEnergy.toFixed(1)}`],
          ['Toroidal B_φ', `${nt.peakToroidalB.toFixed(3)}`],
          ['Max |B|', `${nt.maxBField.toFixed(3)}`],
          ['|∇·B| GLM', `${nt.meanAbsDivB.toExponential(1)}`]
        ];
      } else if (['h2-pillars', 'planetary-nebula', 'snr-pwn', 'reflection-nebula', 'wr-bubble'].includes(physics.stellarMode) && physics.radWindL3Telemetry) {
        const wt = physics.radWindL3Telemetry;
        cells = [
          ['Ionized x_HII', `${(wt.meanIonizedFraction * 100).toFixed(1)}%`],
          ['Outflow Speed', wt.meanOutflowSpeed.toFixed(2)],
          ['Line Flux', wt.meanLineEmission.toFixed(2)],
          ['Live Parcels', `${wt.activeParcels}`]
        ];
      } else if ((physics.stellarMode === 'pulsar' || physics.stellarMode === 'magnetar') && physics.magnetosphereTelemetry) {
        const mt = physics.magnetosphereTelemetry;
        cells = [
          ['Surface B', `${mt.surfaceBFieldTesla.toExponential(1)} T`],
          ['Spin-Down Ė', `${mt.spinDownLumW.toExponential(1)} W`],
          ['Starquakes', `${mt.flareCount} flares`],
          ['Crust Strain', `${(mt.crustStrain * 100).toFixed(0)}%`]
        ];
      } else if (physics.stellarMode === 'white-dwarf-tov' && physics.tovCurve?.length) {
        const pickClosest = (branch, targetM) => {
          const pts = physics.tovCurve.filter((p) => p.branch === branch && Number.isFinite(p.massSolar) && Number.isFinite(p.radiusKm) && p.massSolar > 0.05);
          if (!pts.length) return null;
          return pts.reduce((best, p) => (Math.abs(p.massSolar - targetM) < Math.abs(best.massSolar - targetM) ? p : best), pts[0]);
        };
        const wd = pickClosest('white-dwarf', 0.75);
        const ns = pickClosest('neutron-star', 1.40);
        cells = [
          ['WD Sample', wd ? `${wd.massSolar.toFixed(2)} M☉` : '—'],
          ['WD Radius', wd ? `${Math.round(wd.radiusKm).toLocaleString()} km` : '—'],
          ['NS Sample', ns ? `${ns.massSolar.toFixed(2)} M☉` : '—'],
          ['NS Radius', ns ? `${ns.radiusKm.toFixed(1)} km` : '—']
        ];
      } else if (physics.stellarMode === 'black-hole') {
        const kt = physics.stellarBhJetTelemetry;
        cells = [
          ['Kerr Spin a*', kt && Number.isFinite(kt.spinA) ? kt.spinA.toFixed(2) : '—'],
          ['r_ISCO / r_g', kt && Number.isFinite(kt.rIscoRg) ? kt.rIscoRg.toFixed(2) : '—'],
          ['Lorentz Γ', kt && Number.isFinite(kt.maxLorentzGamma) ? `${kt.maxLorentzGamma.toFixed(2)}×` : '—'],
          ['Stage', 'Kerr Black Hole']
        ];
      } else {
        const st = physics.stellarTelemetry;
        const domCh = st?.dominantChannel || st?.stellarLabel || physics.stellarPreset || 'pp-chain';
        const cnoPct = ((st?.meanXCNO ?? 0) * 100).toFixed(3);
        const aFePct = ((st?.meanXAlphaFe ?? 0) * 100).toFixed(3);
        cells = [
          ['Core Temp', st ? `${(st.coreTempK / 1e6).toFixed(2)} MK` : '—'],
          ['Fusion Burn', String(domCh).slice(0, 22)],
          ['CNO / α-Fe', `${cnoPct}% / ${aFePct}%`],
          ['SS Grid/Step', `${physics.stellarEngine?.gridN || 24}³ · #${physics.stellarEngine?.stepIndex || 0}`]
        ];
      }
    } else if (currentLevel === 4) {
      if (physics.surfaceActive && physics.surfaceSession) {
        const st = physics.surfaceTelemetry || physics.surfaceSession.getTelemetry();
        const env = physics.surfaceSession.env;
        cells = [
          ['Surface g', `${env.gravityMS2.toFixed(2)} m/s²`],
          ['Air ρ_atm', env.rhoAtmKgM3 > 1e-4 ? `${env.rhoAtmKgM3.toFixed(3)} kg/m³` : '0 (Vacuum)'],
          ['Rover Alt/Fuel', `${st.roverAltitudeM.toFixed(1)}m / ${Math.round(st.roverRocketFuel * 100)}%`],
          ['Drone Max Lift', env.droneFlightCapable ? `${env.maxAeroLiftN.toFixed(1)} N (OK)` : '0.0 N (Vac)']
        ];
      } else {
        const pr = physics.planetaryResult;
        const at = physics.planetaryAtmoSession ? physics.planetaryAtmoTelemetry : null;
        const cat = physics.getActiveSystemCatalog();
        const spec = cat[physics.planetaryBodyIndex] || cat[0];
        cells = [
          ['World', (spec?.name || 'World').slice(0, 18)],
          ['MoI I/MR²', Number.isFinite(pr?.moiFactor) ? pr.moiFactor.toFixed(4) : '—'],
          ['Lightning', at ? `${at.activeLightningCells} cells` : 'Dormant (Vac)'],
          ['Peak |E|', at ? `${(at.peakElectricFieldVPerM / 1e3).toFixed(0)} kV/m` : '0 kV/m']
        ];
      }
    } else if (currentLevel === 5) {
      const mt = physics.mdTelemetry;
      cells = [
        ['Temp', mt ? `${Math.round(mt.temperatureK)} K` : `${physics.mdTempK} K`],
        ['Pressure', mt ? `${mt.pressureGPa.toFixed(2)} GPa` : '—'],
        ['Coord ⟨Z⟩', mt ? mt.meanCoordination.toFixed(2) : '—'],
        ['Gravity', physics.mdGravity ? 'ON (GPU)' : 'Zero-G']
      ];
    } else if (currentLevel === 6) {
      const b = physics.getCachedElementBundle(physics.quantumZ, physics.quantumRelativistic)?.bundle;
      const rgb = Array.isArray(b?.electromagnetic?.opticalSrgb) ? b.electromagnetic.opticalSrgb : [0.8, 0.85, 0.9];
      const eHa = Number(b?.atomic?.totalEnergyHa);
      cells = [
        ['Samples', `${(physics.orbitalCloud?.pointCount || 0).toLocaleString()} pts`],
        ['Dirac E_tot', Number.isFinite(eHa) ? `${eHa.toFixed(1)} Ha` : '—'],
        ['Magnetic', b?.electromagnetic?.magneticPhase || '—'],
        ['Gate 1 sRGB', `[${rgb.map((v) => Number(v || 0).toFixed(2)).join(',')}]`]
      ];
    } else if (currentLevel === 7) {
      const nr = physics.nuclearResult;
      const td = physics.tdseTelemetry;
      const ba = Number(nr?.bindingPerNucleonMeV);
      const rc = Number(nr?.chargeRadiusFm);
      cells = [
        ['B / A', Number.isFinite(ba) ? `${ba.toFixed(3)} MeV` : '—'],
        ['Radius R_c', Number.isFinite(rc) ? `${rc.toFixed(2)} fm` : '—'],
        ['TDSE Steps', `${td?.stepCount || 0}`],
        ['P_tunneled', td ? `${(td.pTunneled * 100).toFixed(2)}%` : '—']
      ];
    }

    // E3: Orbital Remote-Sensing Biosignature & Crust Mineral/Compound Spectroscopy Card on L2 & L4!
    if ((currentLevel === 2 || currentLevel === 4) && !physics.surfaceActive) {
      const catRs = physics.getActiveSystemCatalog();
      const rsIdx = currentLevel === 4 ? physics.planetaryBodyIndex : physics.focusedSolarBodyIndex;
      const rsSpec = (currentLevel === 2 && pickedGpuMote?.kind === 'solar-asteroid')
        ? buildCustomBodySpecFromAsteroidMote(pickedGpuMote)
        : (catRs[rsIdx] || catRs[0]);
      const star0Rs = catRs[0] || null;
      lastOrbitalRemoteSensing = analyzeOrbitalBodySpectroscopy(rsSpec, star0Rs, {
        planetaryMode: physics.planetaryMode,
        cToO: physics.activeCausalSystem?.starSystem?.nebulaEnv?.cToO ?? 0.55,
        seed: physics.seed
      });
      if (remoteSensingBox && lastOrbitalRemoteSensing) {
        const rs = lastOrbitalRemoteSensing;
        remoteSensingBox.className = `uv-remote-box active level-${rs.biosignatureLevel}`;
        const gasHtml = rs.atmosphericGases.map((g) => (
          `<span class="uv-remote-pill ${g.isBio ? 'bio' : ''}" title="${g.name}">${g.formula} ${g.amount}</span>`
        )).join('');
        const minHtml = rs.mineralHints.map((m) => (
          `<span class="uv-remote-pill mineral" title="${m.name} (${m.tag})">${m.formula}</span>`
        )).join('');
        const fluxStr = lastStarIllumination && Number.isFinite(lastStarIllumination.irradianceWm2)
          ? (lastStarIllumination.irradianceWm2 >= 10
            ? `${Math.round(lastStarIllumination.irradianceWm2).toLocaleString()} W/m²`
            : `${lastStarIllumination.irradianceWm2.toFixed(2)} W/m²`)
          : 'Interstellar';
        const relSolarRatio = lastStarIllumination && Number.isFinite(lastStarIllumination.irradianceWm2)
          ? lastStarIllumination.irradianceWm2 / 1361.0
          : null;
        const relSolarStr = relSolarRatio === null
          ? '—'
          : (relSolarRatio <= 0
            ? '0× S⊕'
            : (relSolarRatio < 0.01
              ? `${relSolarRatio.toExponential(1)}× S⊕`
              : (relSolarRatio < 100
                ? `${relSolarRatio.toFixed(2)}× S⊕`
                : `${Math.round(relSolarRatio).toLocaleString()}× S⊕`)));
        remoteSensingBox.innerHTML = `
          <div class="uv-remote-badge">${rs.biosignatureBadge}</div>
          <div class="uv-remote-summary">${rs.biosignatureSummary}</div>
          ${gasHtml ? `<div class="uv-remote-tags"><span class="uv-chip-lbl">Atm:</span>${gasHtml}</div>` : ''}
          ${minHtml ? `<div class="uv-remote-tags"><span class="uv-chip-lbl">Minerals:</span>${minHtml}</div>` : ''}
          <div class="uv-remote-flux-row">
            <span>☀️ Starlight: ${fluxStr} (${relSolarStr})</span>
            <span>Solvent: ${rs.solventFormula || rs.solventLabel}</span>
          </div>`;
      }
    } else {
      lastOrbitalRemoteSensing = null;
      if (remoteSensingBox) remoteSensingBox.className = 'uv-remote-box';
    }

    if (statsGrid) {
      statsGrid.innerHTML = cells.map(([k, v]) => (
        `<div class="uv-stat-cell"><div class="uv-stat-k">${k}</div><div class="uv-stat-v">${v}</div></div>`
      )).join('');
    }
    const ssSnap = physics.syncSchroederScaleChart?.(currentLevel, log10ViewSpanM);
    const activeLawGraph = physics.getActiveUniversalLaws?.(currentLevel, log10ViewSpanM);
    if (engineTag && ssSnap && activeLawGraph) {
      const lvlSign = ssSnap.activeGlobalLevel >= 0 ? `+${ssSnap.activeGlobalLevel}` : `${ssSnap.activeGlobalLevel}`;
      engineTag.textContent = `${sc.engineSchema} · SS L${lvlSign} (${ssSnap.chartCount}c/${ssSnap.spanOrdersOfMagnitude.toFixed(0)} OOM) · ${activeLawGraph.active.length}/${physics.lawGraphValidation?.nodeCount || 32} laws`;
    }
    renderSampleDrilldownStrip();
    renderContextSpotlight(target, hasMote);
    drawSpectrograph(target);
    drawScientificPlot();
  }

  function renderContextSpotlight(target, hasMote) {
    if (!contextSpotlightEl && !peekTitleEl) return;
    let ctxType = 'generic';
    let badge = `L${currentLevel}`;
    let swatchRgb = null;
    let headline = target?.name || UNIVERSES_SCALES[currentLevel]?.name || 'Cosmos';
    let sub = target?.subtitle || '';
    const chips = [];
    const actions = [];
    let primaryLabel = '⚡ Dive';
    let primaryAction = () => { void initiateHyperdrive(); };

    const cat = physics.getActiveSystemCatalog();
    const focusedSpec = cat[currentLevel === 4 ? physics.planetaryBodyIndex : physics.focusedSolarBodyIndex] || cat[0];

    if (physics.surfaceActive && pickedSurfaceOrganism) {
      const org = pickedSurfaceOrganism;
      const isFauna = org.kingdom === 'fauna';
      const isFungi = org.kingdom === 'fungi';
      ctxType = isFauna ? 'alien' : (isFungi ? 'fungi' : 'flora');
      const icon = isFauna ? (org.bodyPlan === 'aero-gasbag' ? '🎈' : (org.bodyPlan === 'aquatic-swimmer' ? '🐟' : '🐾')) : (isFungi ? '🍄' : '🌿');
      badge = `${icon} ${isFauna ? 'LIVING ALIEN · FAUNA' : (isFungi ? 'LIVING FUNGUS · MYCO' : 'LIVING FLORA · TREE')}`;
      swatchRgb = org.primaryRgb;
      headline = org.speciesName;
      sub = `${org.morphClass} · ${org.trophicGuild} · ${org.worldName} (${org.tempK} K, g=${org.gravityMS2} m/s²)`;
      chips.push({ text: `Solvent: ${org.solventFormula}`, cls: 'bio' });
      chips.push({ text: `${org.xnaAlphabetSize}-base ${String(org.xnaBackbone).split(' ')[0]}`, cls: '' });
      if (isFauna && Number.isFinite(org.metabolicPowerW)) {
        chips.push({ text: `Kleiber ${org.metabolicPowerW.toFixed(1)} W`, cls: 'gold' });
      } else if (!isFauna && Number.isFinite(org.redEdgeNm)) {
        chips.push({ text: `Red-Edge ${Math.round(org.redEdgeNm)} nm`, cls: 'gold' });
      } else if (Number.isFinite(org.deltaGKjMol)) {
        chips.push({ text: `ΔG ${org.deltaGKjMol} kJ/mol`, cls: 'gold' });
      }
      chips.push({ text: `Size ~${org.heightM} m`, cls: '' });

      const bioRecord = org.abductedRecord || {
        kind: org.kingdom,
        kingdom: org.kingdom,
        seed: org.seed,
        speciesName: org.speciesName,
        morphClass: org.morphClass,
        bodyPlan: org.bodyPlan,
        trophicGuild: org.trophicGuild,
        developmentalGenome: org.developmentalGenome || org.speciesRecord?.developmentalGenome || null,
        solventFormula: org.solventFormula,
        xnaBackbone: org.xnaBackbone,
        xnaAlphabetSize: org.xnaAlphabetSize,
        skeleton: org.skeleton,
        fasta: org.fasta,
        worldName: org.worldName,
        latDeg: org.latDeg,
        lonDeg: org.lonDeg,
        tempK: org.tempK,
        gravityMS2: org.gravityMS2,
        primaryRgb: org.primaryRgb,
        secondaryRgb: org.secondaryRgb,
        accentRgb: org.accentRgb,
        biolumRgb: org.biolumRgb,
        biolumIntensity: org.biolumIntensity
      };
      const bioHref = buildLifeLabXenobiologyUrl(org.profile || physics.surfaceSession?.xenobiology || null, 'organism-overview', bioRecord);
      if (org.abducted) {
        actions.push({ id: 'open-bio', label: '🫧 Bio Aquarium ↗', href: bioHref, cls: 'bio-cta' });
        actions.push({ id: 'open-cargo', label: '🎒 Cargo Bay', cls: '', onClick: () => setCommandDeckTab('cargo') });
        primaryLabel = '🫧 Aquarium';
        primaryAction = () => {
          if (!exoBridge.openSiblingLab(bioHref)) {
            window.open(bioHref, '_blank', 'noopener');
          }
        };
      } else {
        actions.push({ id: 'abduct-org', label: '🛸 Abduct to Cargo', cls: 'primary', onClick: () => abductPickedSurfaceOrganism(org.id) });
        actions.push({ id: 'open-bio', label: '🫧 Bio Aquarium ↗', href: bioHref, cls: 'bio-cta' });
        actions.push({ id: 'sample-tissue', label: '🔬 Tissue → L5', cls: '', onClick: () => { void sampleLocalSurfaceAndDiveToLattice(); } });
        primaryLabel = '🛸 Abduct';
        primaryAction = () => { abductPickedSurfaceOrganism(org.id); };
      }
    } else if (physics.surfaceActive && physics.surfaceSession) {
      ctxType = 'planet';
      const s = physics.surfaceSession;
      const tel = physics.surfaceTelemetry || s.getTelemetry();
      const env = s.env;
      const worldName = physics.surfaceBodySpec?.name || focusedSpec?.name || 'Planetary Surface';
      const liveOrgs = tel.livingOrganismCount ?? 0;
      badge = `🚙 SURFACE EXPLORATION · ${s.activeVehicle.toUpperCase()}`;
      headline = worldName;
      sub = liveOrgs > 0
        ? `${liveOrgs} live organisms nearby — tap any alien or tree on screen to inspect & abduct!`
        : `${env.hasSolidCrust ? 'Solid crust' : 'Deep atmosphere'} · g=${env.gravityMS2.toFixed(2)} m/s² · T=${Math.round(tel.tempK ?? env.tempK)} K`;
      chips.push({ text: `g=${env.gravityMS2.toFixed(2)} m/s²`, cls: '' });
      chips.push({ text: `${Math.round(tel.tempK ?? env.tempK)} K`, cls: '' });
      if (liveOrgs > 0) chips.push({ text: `🧬 ${liveOrgs} Organisms`, cls: 'bio' });
      const localSm = tel.localSample || s.getLocalSample?.();
      const surfCompList = Array.isArray(localSm?.compounds) ? localSm.compounds : [];
      const surfFormula = localSm?.formula || surfCompList[0]?.formula || symbolForZ(localSm?.primaryZ || 14);
      const surfMatLabHref = buildMaterialPhysicsLabUrl({
        formula: surfFormula,
        Z: localSm?.primaryZ || 14,
        tab: /\d/.test(normalizeFormulaForUrl(surfFormula)) ? 'compound' : 'md',
        tempK: localSm?.tempK ?? tel.tempK ?? env.tempK
      });
      const surfDynHref = buildMaterialDynamicsUrl({
        primaryFormula: surfFormula,
        formulas: surfCompList,
        Z: localSm?.primaryZ || 14,
        tempK: localSm?.tempK ?? tel.tempK ?? env.tempK,
        gravityMS2: env.gravityMS2,
        hasWaterOcean: Boolean(env.hasLiquidOcean && /H2O/i.test(String(s.xenobiology?.solvent || surfFormula))),
        worldName,
        locationTag: localSm?.locationTag || localSm?.shortLabel || ''
      });
      actions.push({ id: 'surf-sample', label: '🔬 Sample → L5', cls: 'primary', onClick: () => { void sampleLocalSurfaceAndDiveToLattice(); } });
      actions.push({ id: 'surf-mat-lab', label: `⚛️ Material Lab (${surfFormula}) ↗`, href: surfMatLabHref, cls: '' });
      actions.push({ id: 'surf-dynamics', label: '🧱 Dynamics ↗', href: surfDynHref, cls: '' });
      actions.push({ id: 'surf-orbit', label: '🚀 Orbit', cls: '', onClick: () => exitSurfaceViewUi() });
      primaryLabel = '🔬 Sample';
      primaryAction = () => { void sampleLocalSurfaceAndDiveToLattice(); };
    } else if (currentLevel === 2 && pickedGpuMote?.kind === 'solar-asteroid') {
      ctxType = 'asteroid';
      const aSpec = buildCustomBodySpecFromAsteroidMote(pickedGpuMote);
      badge = aSpec.isComet ? '☄️ ACTIVE COMET' : (aSpec.isMetallicAsteroid ? '⛏️ FE-NI ASTEROID' : '🪨 CARBONACEOUS ASTEROID');
      headline = aSpec.name;
      sub = aSpec.subtitle;
      chips.push({ text: `Ø ${Math.round(aSpec.radiusKm * 2)} km`, cls: 'gold' });
      chips.push({ text: `g=${aSpec.surfaceGravityMS2.toFixed(3)} m/s²`, cls: '' });
      chips.push({ text: aSpec.isMetallicAsteroid ? 'High Fe/Ni Ore' : (aSpec.isComet ? 'H₂O/CO Volatiles' : 'Silicates + Organics'), cls: 'bio' });
      actions.push({ id: 'land-ast', label: '🚙 Land & Mine', cls: 'primary', onClick: () => { void enterSurfaceViewUi({ customBodySpec: aSpec }); } });
      actions.push({ id: 'missile-ast', label: '🚀 Missile', cls: '', onClick: () => launchSpaceMissile() });
      actions.push({ id: 'tractor-ast', label: '🛸 Tractor', cls: '', onClick: () => { spaceTractorOn = !spaceTractorOn; syncWeaponControlsUi(); } });
      primaryLabel = '🚙 Mine';
      primaryAction = () => { void enterSurfaceViewUi({ customBodySpec: aSpec }); };
    } else if (currentLevel === 2 && physics.solarMode === 'formation') {
      ctxType = 'star';
      const nebSess = physics.nebularCoalescenceSession;
      const pFrac = physics.activeGenesisStage?.stage === 'l2-nebular-coalescence' ? (physics.activeGenesisStage.progress || 0) : 1.0;
      const nClumps = nebSess?.getCoalescedDisk?.()?.bodies?.length || 0;
      badge = '🌌 LIVE GPU NEBULAR COALESCENCE';
      headline = `${physics.useSolReference ? 'Sol Solar Nebula' : (physics.activeCausalSystem?.systemName || 'Proto-System')} Disk`;
      sub = pFrac < 0.28
        ? `Spiral density waves collapsing under SS 3D multipole gravity (planets not yet settled — let SPH run)`
        : `Condensing ${nClumps} unstable proto-clumps across ${(nebSess?.snowLineAu || 2.71).toFixed(2)} AU snow line (settling into orbits)`;
      chips.push({ text: `Snow ${(nebSess?.snowLineAu || 2.71).toFixed(2)} AU`, cls: 'gold' });
      chips.push({ text: `${(nebSess?.parcelCount || 0).toLocaleString()} Parcels`, cls: '' });
      chips.push({ text: pFrac < 0.28 ? 'Density Waves' : `${nClumps} Clumps Settling`, cls: 'bio' });
      actions.push({ id: 'crystallize-now', label: '⏩ Fast-Forward SPH', cls: 'primary', onClick: () => { void finalizeActiveGenesisUi(); } });
      primaryLabel = '⏩ Settle SPH';
      primaryAction = () => { void finalizeActiveGenesisUi(); };
    } else if (currentLevel === 3 || (currentLevel === 2 && focusedSpec?.isStar) || (currentLevel === 1 && pickedGpuMote?.kind === 'galaxy-star')) {
      const starSpec = currentLevel === 1 ? pickedGpuMote?.starSite : focusedSpec;
      const exoticHint = `${physics.stellarMode || ''} ${starSpec?.stellarClass || ''} ${starSpec?.name || ''} ${target?.name || ''}`;
      const isPulsar = /pulsar|magnetar|neutron/i.test(exoticHint);
      const isBh = /black[\s-]?hole|kerr|smbh|quasar/i.test(exoticHint);
      const isWd = /white[\s-]?dwarf|wd/i.test(exoticHint);
      ctxType = (isPulsar || isBh) ? 'exotic' : 'star';
      badge = isBh ? '🕳️ RELATIVISTIC BLACK HOLE' : (isPulsar ? '⚡ MAGNETIZED PULSAR' : (isWd ? '💎 DEGENERATE WHITE DWARF' : '☀️ STELLAR ENGINE'));
      headline = target?.name || starSpec?.name || 'Host Star';
      sub = target?.subtitle || (isPulsar ? 'Relativistic lighthouse beams & dipole magnetosphere' : 'Self-gravitating GPU fusion & plasma');
      if (starSpec?.teffK) chips.push({ text: `T_eff ${Math.round(starSpec.teffK).toLocaleString()} K`, cls: 'gold' });
      if (starSpec?.massSolar) chips.push({ text: `${Number(starSpec.massSolar).toFixed(2)} M☉`, cls: '' });
      if (isPulsar || isBh) chips.push({ text: isBh ? 'Event Horizon + Jets' : 'Radio / γ Beams', cls: 'gold' });
      if (currentLevel === 1) {
        actions.push({ id: 'enter-sys', label: '⚡ Enter Star System', cls: 'primary', onClick: () => { void initiateHyperdrive(); } });
        actions.push({ id: 'focus-star', label: '🎯 Focus', cls: '', onClick: () => focusPickedMote({ zoomIn: true }) });
        primaryLabel = '⚡ System';
        primaryAction = () => { void initiateHyperdrive(); };
      } else if (currentLevel === 2) {
        actions.push({ id: 'inspect-core', label: '⚡ Inspect Core (L3)', cls: 'primary', onClick: () => { void initiateHyperdrive(); } });
        if (isPulsar || isBh) {
          actions.push({ id: 'em-xray', label: '☢️ X-Ray View', cls: '', onClick: () => { const p = EM_SENSOR_PRESETS.xray; setEmSensorWindow(p.min, p.max, { active: true, preset: 'xray' }); renderNow(performance.now()); } });
        }
        primaryLabel = '⚡ Core';
        primaryAction = () => { void initiateHyperdrive(); };
      } else {
        actions.push({ id: 'go-planet', label: '🌍 Visit Planet (L4)', cls: 'primary', onClick: () => { void initiateHyperdrive(); } });
        actions.push({
          id: 'toggle-st-cutaway',
          label: physics.stellarCutaway ? '☀️ Full Star' : '✂ Cutaway Core',
          cls: '',
          onClick: () => {
            physics.setStellarCutaway(!physics.stellarCutaway);
            renderScaleControls();
            updateInspectorCard();
            renderNow(performance.now());
          }
        });
        actions.push({
          id: 'st-xray-view',
          label: emSensorState.preset === 'xray' ? '👁 Optical' : '☢️ X-Ray Core',
          cls: '',
          onClick: () => {
            const nextP = emSensorState.preset === 'xray' ? EM_SENSOR_PRESETS.vis : EM_SENSOR_PRESETS.xray;
            setEmSensorWindow(nextP.min, nextP.max, { active: nextP.active, preset: emSensorState.preset === 'xray' ? 'vis' : 'xray' });
            renderNow(performance.now());
          }
        });
        primaryLabel = '🌍 Planets';
        primaryAction = () => { void initiateHyperdrive(); };
      }
    } else if (currentLevel === 2 || currentLevel === 4) {
      ctxType = 'planet';
      const isGiant = Boolean(focusedSpec && (
        focusedSpec.isGasGiant
        || focusedSpec.planetClass === 'gas-giant'
        || focusedSpec.planetClass === 'hot-jupiter'
        || focusedSpec.planetClass === 'ice-giant'
        || (Number(focusedSpec.radiusKm) || 0) >= 16000
      ));
      const rs = lastOrbitalRemoteSensing;
      badge = rs?.biosignatureBadge || (isGiant ? '🌀 GAS GIANT WORLD' : '🌍 PLANETARY WORLD');
      headline = focusedSpec?.name || target?.name || 'Planet';
      const fluxW = lastStarIllumination?.irradianceWm2;
      const fluxTxt = Number.isFinite(fluxW) ? (fluxW >= 10 ? `${Math.round(fluxW).toLocaleString()} W/m²` : `${fluxW.toFixed(2)} W/m²`) : null;
      const targetBodyIdx = currentLevel === 4 ? physics.planetaryBodyIndex : physics.focusedSolarBodyIndex;
      const cachedSphPeek = (!isGiant && currentLevel === 2) ? physics.peekCachedPlanetSph(targetBodyIdx) : null;
      sub = selectedLandingSite && currentLevel === 4
        ? `LZ Locked: ${selectedLandingSite.biomeLabel} (${selectedLandingSite.latDeg.toFixed(1)}°, ${selectedLandingSite.lonDeg.toFixed(1)}°) — tap Land!`
        : (currentLevel === 4
          ? 'Tap anywhere on the 3D SPH globe to pick a touchdown zone, or land now.'
          : (!isGiant
            ? (cachedSphPeek
              ? '3D SPH crust cached on Root Node — Orbit (L4) for instant restore or Land now.'
              : '3D SPH crust: ⏳ Unsimulated — Orbit (L4) to watch 10,240-parcel 3D SPH genesis live!')
            : 'Tap Dive Clouds to descend, or Orbit (L4) to scan the atmosphere.'));
      if (fluxTxt) chips.push({ text: `☀️ ${fluxTxt}`, cls: 'gold' });
      if (focusedSpec?.tempK) chips.push({ text: `${Math.round(focusedSpec.tempK)} K`, cls: '' });
      if (!isGiant && currentLevel === 2) {
        chips.push({ text: cachedSphPeek ? '✅ SPH Cached' : '⏳ SPH Unsimulated', cls: cachedSphPeek ? 'bio' : 'gold' });
      }
      if (rs?.solventFormula) chips.push({ text: `Solvent: ${rs.solventFormula}`, cls: rs.biosignatureLevel === 'strong' ? 'bio' : '' });
      const landLbl = isGiant ? '🛸 Dive Clouds' : '🚙 Land on Surface';
      actions.push({ id: 'land-world', label: landLbl, cls: 'primary', onClick: () => { void enterSurfaceViewUi({ bodyIndex: targetBodyIdx }); } });
      if (currentLevel === 2) {
        actions.push({ id: 'orbit-world', label: cachedSphPeek ? '⚡ Orbit (L4)' : '🪐 Form & Orbit (L4)', cls: '', onClick: () => { void initiateHyperdrive(); } });
      } else {
        actions.push({
          id: 'toggle-cutaway',
          label: physics.planetaryCutaway ? '🌐 Full Globe' : '✂ Cutaway Core',
          cls: '',
          onClick: () => {
            physics.setPlanetaryCutaway(!physics.planetaryCutaway);
            renderScaleControls();
            updateInspectorCard();
            renderNow(performance.now());
          }
        });
      }
      primaryLabel = isGiant ? '🛸 Clouds' : '🚙 Land';
      primaryAction = () => { void enterSurfaceViewUi({ bodyIndex: targetBodyIdx }); };
    } else if (currentLevel === 0 || currentLevel === 1) {
      ctxType = 'galaxy';
      badge = currentLevel === 0 ? '🌌 COSMIC WEB · L0' : `🌀 GALAXY · ${String(physics.galaxyPreset || 'spiral').toUpperCase()}`;
      headline = target?.name || (currentLevel === 0 ? 'Supergalactic Web' : 'Spiral Galaxy');
      sub = currentLevel === 0
        ? 'Tap any halo cluster to focus or dive into a live 32,768-star galaxy.'
        : 'Tap any star, pulsar, or SMBH core — try JWST IR or 21cm Radio in EM!';
      if (currentLevel === 0 && physics.cosmoTelemetry) {
        const aCur = Number(physics.cosmoTelemetry.scaleFactorA) || 1.0;
        const zLbl = aCur > 1.02 ? `Future Λ (${aCur.toFixed(2)}×)` : `z = ${physics.cosmoTelemetry.redshiftZ.toFixed(2)}`;
        chips.push({ text: zLbl, cls: 'gold' });
        chips.push({ text: `a = ${aCur.toFixed(3)}`, cls: '' });
      } else if (currentLevel === 1) {
        chips.push({ text: `${(physics.galaxyEngine?.count || 0).toLocaleString()} Stars`, cls: '' });
        chips.push({ text: physics.galaxyIcRegimeLabel || physics.galaxyPreset, cls: 'gold' });
      }
      actions.push({
        id: 'dive-gal',
        label: currentLevel === 0 ? '⚡ Enter Galaxy' : '⚡ Enter System',
        cls: 'primary',
        onClick: () => { void initiateHyperdrive(); }
      });
      if (currentLevel === 1) {
        actions.push({
          id: 'jwst-ir',
          label: '🔭 JWST IR',
          cls: '',
          onClick: () => {
            const p = emSensorState.preset === 'jwst' ? EM_SENSOR_PRESETS.vis : EM_SENSOR_PRESETS.jwst;
            setEmSensorWindow(p.min, p.max, { active: p.active, preset: emSensorState.preset === 'jwst' ? 'vis' : 'jwst' });
            renderNow(performance.now());
          }
        });
      } else if (hasMote) {
        actions.push({ id: 'focus-web', label: '🎯 Focus Halo', cls: '', onClick: () => focusPickedMote({ zoomIn: true }) });
      }
      primaryLabel = currentLevel === 0 ? '⚡ Galaxy' : '⚡ System';
      primaryAction = () => { void initiateHyperdrive(); };
    } else {
      ctxType = 'quantum';
      badge = currentLevel === 5 ? '🧊 ATOMIC LATTICE · L5' : (currentLevel === 6 ? '⚛️ DIRAC–KS ATOM · L6' : '☢️ ATOMIC NUCLEUS · L7');
      headline = target?.name || UNIVERSES_SCALES[currentLevel].name;
      sub = target?.subtitle || 'Live Gate 1 first-principles WebGPU quantum & MD simulation';
      const activeZ = currentLevel === 5 ? physics.mdElementZ : (currentLevel === 6 ? physics.quantumZ : physics.nuclearZ);
      const smCur = physics.activeSampledMaterial;
      const isMolL6 = currentLevel === 6 && physics.quantumMode === 'molecule';
      const activeMolFormula = isMolL6
        ? (physics.MOLECULE_SPECS?.[physics.quantumMoleculeKey]?.formula || smCur?.compounds?.[0]?.formula || 'H2O')
        : (currentLevel === 5 ? (smCur?.formula || smCur?.compounds?.[0]?.formula || symbolForZ(activeZ)) : symbolForZ(activeZ));
      const matLabHref = buildMaterialPhysicsLabUrl({
        formula: (isMolL6 || (currentLevel === 5 && /\d/.test(normalizeFormulaForUrl(activeMolFormula)))) ? activeMolFormula : null,
        Z: activeZ,
        A: currentLevel === 7 ? physics.nuclearA : null,
        tab: currentLevel === 7 ? 'nuclear' : (isMolL6 ? 'compound' : (currentLevel === 6 ? 'atomic' : 'md')),
        tempK: currentLevel === 5 ? (physics.mdTempK || smCur?.tempK) : smCur?.tempK
      });
      const dynHref = buildMaterialDynamicsUrl({
        primaryFormula: activeMolFormula,
        formulas: smCur?.compounds || [activeMolFormula],
        Z: activeZ,
        tempK: currentLevel === 5 ? (physics.mdTempK || smCur?.tempK) : smCur?.tempK,
        gravityMS2: smCur?.gravityMS2,
        hasWaterOcean: Boolean(smCur?.hasWaterOcean),
        worldName: smCur?.worldName || pathHistory[4] || 'ULG Universes',
        locationTag: smCur?.locationTag || (isMolL6 ? 'RHF Molecule' : `L${currentLevel}`)
      });
      chips.push({ text: isMolL6 ? `Molecule: ${activeMolFormula}` : `Z = ${activeZ}`, cls: 'gold' });
      if (savedSurfaceCheckpoint) {
        actions.push({ id: 'back-surf', label: '↩ Back to Rover/UFO', cls: 'bio-cta', onClick: () => { void returnToSavedSurfaceUi(); } });
        primaryLabel = '↩ Surface';
        primaryAction = () => { void returnToSavedSurfaceUi(); };
      }
      if (currentLevel < 7) {
        actions.push({ id: 'dive-q', label: currentLevel === 5 ? '⚛️ Atom (L6)' : '☢️ Nucleus (L7)', cls: 'primary', onClick: () => { void initiateHyperdrive(); } });
        actions.push({ id: 'open-elem-lab', label: `⚛️ Material Lab (${activeMolFormula}) ↗`, href: matLabHref, cls: '' });
        actions.push({ id: 'open-dynamics-lab', label: '🧱 Dynamics ↗', href: dynHref, cls: '' });
        if (!savedSurfaceCheckpoint) {
          primaryLabel = currentLevel === 5 ? '⚛️ Atom' : '☢️ Nucleus';
          primaryAction = () => { void initiateHyperdrive(); };
        }
      } else {
        actions.push({ id: 'open-elem-lab', label: `⚛️ Material Lab (${symbolForZ(activeZ)}) ↗`, href: matLabHref, cls: 'primary' });
        actions.push({ id: 'open-dynamics-lab', label: '🧱 Dynamics ↗', href: dynHref, cls: '' });
        if (!savedSurfaceCheckpoint) {
          primaryLabel = '↑ Orbit';
          primaryAction = () => returnToOrbit();
        }
      }
    }

    lastContextSpotlight = {
      ctxType,
      badge,
      headline,
      sub,
      chips: chips.map((c) => c.text),
      actionIds: actions.map((a) => a.id),
      primaryLabel,
      primaryAction,
      organismId: pickedSurfaceOrganism?.id || null
    };

    if (peekTitleEl) {
      const prefix = ctxType === 'alien' ? '🐾 ' : (ctxType === 'flora' ? '🌿 ' : (ctxType === 'fungi' ? '🍄 ' : (ctxType === 'exotic' ? '⚡ ' : '')));
      peekTitleEl.textContent = `${prefix}${headline}`;
    }
    if (peekActionBtn) {
      peekActionBtn.textContent = primaryLabel;
    }

    if (contextSpotlightEl) {
      const nextCls = `uv-spotlight-card active ctx-${ctxType}`;
      const swatchHtml = Array.isArray(swatchRgb)
        ? `<span class="uv-spotlight-swatch" style="background:rgb(${Math.round((swatchRgb[0] ?? 0.3) * 255)},${Math.round((swatchRgb[1] ?? 0.8) * 255)},${Math.round((swatchRgb[2] ?? 0.5) * 255)});"></span>`
        : '';
      const clearBtnHtml = (physics.surfaceActive && pickedSurfaceOrganism)
        ? '<button type="button" class="uv-btn subtle icon-only" data-spotlight-clear="1" title="Clear organism selection" style="min-height:22px;padding:2px 6px;">✕</button>'
        : '';
      const chipsHtml = chips.map((c) => `<span class="uv-spotlight-chip ${c.cls}">${c.text}</span>`).join('');
      const actsHtml = actions.map((a) => (
        a.href
          ? `<a class="uv-btn ${a.cls}" data-spotlight-act="${a.id}" href="${a.href}" target="_blank" rel="noopener">${a.label}</a>`
          : `<button type="button" class="uv-btn ${a.cls}" data-spotlight-act="${a.id}">${a.label}</button>`
      )).join('');
      const nextHtml = `
        <div class="uv-spotlight-top">
          <span class="uv-spotlight-badge">${swatchHtml}${badge}</span>
          ${clearBtnHtml}
        </div>
        <div class="uv-spotlight-headline">${headline}</div>
        <div class="uv-spotlight-sub">${sub}</div>
        ${chipsHtml ? `<div class="uv-spotlight-facts">${chipsHtml}</div>` : ''}
        ${actsHtml ? `<div class="uv-spotlight-actions">${actsHtml}</div>` : ''}`;
      const markupKey = `${nextCls}|${nextHtml}`;
      if (markupKey !== lastSpotlightMarkupKey) {
        lastSpotlightMarkupKey = markupKey;
        contextSpotlightEl.className = nextCls;
        contextSpotlightEl.innerHTML = nextHtml;
      }
      contextSpotlightEl._spotlightActions = actions;
    }
  }

  contextSpotlightEl?.addEventListener('click', (e) => {
    const clearEl = e.target?.closest?.('[data-spotlight-clear]');
    if (clearEl) {
      pickedSurfaceOrganism = null;
      updateInspectorCard();
      renderNow(performance.now());
      return;
    }
    const actEl = e.target?.closest?.('[data-spotlight-act]');
    if (!actEl) return;
    const actId = actEl.getAttribute('data-spotlight-act');
    const act = (contextSpotlightEl._spotlightActions || []).find((a) => a.id === actId);
    if (act && typeof act.onClick === 'function') {
      act.onClick();
    } else if (act?.href && exoBridge.openSiblingLab(act.href)) {
      e.preventDefault();
    }
  });

  function drawReticles(viewProj) {
    if (!reticleCtx) return;
    reticleCtx.clearRect(0, 0, lastCssW, lastCssH);
    // Clip 3D reticle labels strictly to the open cosmos viewport left of the Command Deck so nothing peeks behind the deck!
    const deckRect = commandDeckEl?.getBoundingClientRect?.();
    const safeMaxX = deckRect && deckRect.left > 160 ? Math.max(160, deckRect.left - 6) : lastCssW;
    reticleCtx.save();
    reticleCtx.beginPath();
    reticleCtx.rect(0, 0, safeMaxX, lastCssH);
    reticleCtx.clip();
    const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo);
    const hasActiveMote = Boolean(pickedGpuMote && pickedGpuMote.level === currentLevel && pickedGpuMote.worldPos);
    for (const t of targets) {
      // At outer Solar System scale, keep moon reticles hidden until zoomed in (< 10^10.5 m)
      if (currentLevel === 2 && t.spec?.parent > 0 && log10ViewSpanM > 10.5) continue;
      // Don't draw bracket right over full-screen planet globe at L4
      if (currentLevel === 4 && !physics.planetaryCutaway) continue;
      const p = projectWorldToScreen(t.pos, viewProj, lastCssW, lastCssH);
      if (!p.visible) continue;
      const isSel = !hasActiveMote && t.id === selectedTargetId;
      const isHov = t.id === hoveredTargetId;
      if (!isSel && !isHov && (currentLevel >= 3 || currentLevel === 1)) continue;
      const r = isSel ? 18 : (isHov ? 15 : 8);
      reticleCtx.strokeStyle = isSel ? 'rgba(56, 189, 248, 0.90)' : (isHov ? 'rgba(186, 230, 253, 0.78)' : 'rgba(148, 163, 184, 0.42)');
      reticleCtx.lineWidth = isSel ? 1.6 : 1.0;
      const arm = Math.max(4, r * 0.45);
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        reticleCtx.beginPath();
        reticleCtx.moveTo(p.sx + sx * r, p.sy + sy * (r - arm));
        reticleCtx.lineTo(p.sx + sx * r, p.sy + sy * r);
        reticleCtx.lineTo(p.sx + sx * (r - arm), p.sy + sy * r);
        reticleCtx.stroke();
      }
      if (isSel || isHov || (currentLevel === 2 && t.spec?.parent === 0 && log10ViewSpanM > 9.5)) {
        reticleCtx.font = isSel ? '600 11px monospace' : '500 9.5px monospace';
        reticleCtx.fillStyle = isSel ? '#e0f2fe' : 'rgba(203, 213, 225, 0.78)';
        reticleCtx.fillText(t.name, p.sx + r + 6, p.sy + 3.5);
      }
    }
    if (pickedGpuMote && pickedGpuMote.level === currentLevel && pickedGpuMote.worldPos && pickedGpuMote.kind !== 'landing-site') {
      const mp = projectWorldToScreen(pickedGpuMote.worldPos, viewProj, lastCssW, lastCssH);
      if (mp.visible) {
        const mr = 14;
        reticleCtx.save();
        reticleCtx.strokeStyle = 'rgba(250, 204, 21, 0.96)';
        reticleCtx.lineWidth = 1.9;
        // Crisp rotated diamond + crosshair locked directly onto the live GPU mote!
        reticleCtx.beginPath();
        reticleCtx.moveTo(mp.sx, mp.sy - mr);
        reticleCtx.lineTo(mp.sx + mr, mp.sy);
        reticleCtx.lineTo(mp.sx, mp.sy + mr);
        reticleCtx.lineTo(mp.sx - mr, mp.sy);
        reticleCtx.closePath();
        reticleCtx.stroke();
        reticleCtx.beginPath();
        reticleCtx.arc(mp.sx, mp.sy, 3.0, 0, Math.PI * 2);
        reticleCtx.fillStyle = '#fde047';
        reticleCtx.fill();
        reticleCtx.font = '600 11px monospace';
        reticleCtx.fillStyle = '#fef08a';
        reticleCtx.fillText(pickedGpuMote.name, mp.sx + mr + 7, mp.sy + 3.5);
        reticleCtx.restore();
      }
    }
    // Draw chosen orbital L4 touchdown crosshair directly on the 3D planet/moon/comet surface (front hemisphere only — occluded behind globe!)
    if (currentLevel === 4 && !physics.surfaceActive && selectedLandingSite && lastL4GlobeMeta && selectedLandingSite.bodyIndex === lastL4GlobeMeta.bodyIndex) {
      const { center, radius } = lastL4GlobeMeta;
      const nH = selectedLandingSite.nHit;
      const camP = lastL4CamMeta?.pos || [0, 0, 18];
      const toCam = vec3Norm([camP[0] - center[0], camP[1] - center[1], camP[2] - center[2]]);
      const frontDot = nH[0] * toCam[0] + nH[1] * toCam[1] + nH[2] * toCam[2];
      const wp = [center[0] + nH[0] * radius * 1.005, center[1] + nH[1] * radius * 1.005, center[2] + nH[2] * radius * 1.005];
      if (pickedGpuMote?.kind === 'landing-site') {
        pickedGpuMote.worldPos = [...wp];
      }
      if (frontDot > 0.04) {
        const lp = projectWorldToScreen(wp, viewProj, lastCssW, lastCssH);
        if (lp.visible) {
          reticleCtx.save();
          reticleCtx.strokeStyle = 'rgba(52, 211, 153, 0.96)';
          reticleCtx.lineWidth = 2.0;
          reticleCtx.beginPath();
          reticleCtx.arc(lp.sx, lp.sy, 11, 0, Math.PI * 2);
          reticleCtx.stroke();
          reticleCtx.beginPath();
          reticleCtx.moveTo(lp.sx - 16, lp.sy); reticleCtx.lineTo(lp.sx - 6, lp.sy);
          reticleCtx.moveTo(lp.sx + 6, lp.sy); reticleCtx.lineTo(lp.sx + 16, lp.sy);
          reticleCtx.moveTo(lp.sx, lp.sy - 16); reticleCtx.lineTo(lp.sx, lp.sy - 6);
          reticleCtx.moveTo(lp.sx, lp.sy + 6); reticleCtx.lineTo(lp.sx, lp.sy + 16);
          reticleCtx.stroke();
          reticleCtx.font = '600 11px monospace';
          reticleCtx.fillStyle = '#6ee7b7';
          const latS = `${Math.abs(selectedLandingSite.latDeg).toFixed(1)}°${selectedLandingSite.latDeg >= 0 ? 'N' : 'S'}`;
          const lonS = `${Math.abs(selectedLandingSite.lonDeg).toFixed(1)}°${selectedLandingSite.lonDeg >= 0 ? 'E' : 'W'}`;
          reticleCtx.fillText(`🎯 ${latS}, ${lonS} · ${selectedLandingSite.biomeLabel}`, lp.sx + 16, lp.sy + 4);
          reticleCtx.restore();
        }
      }
    }
    // Draw live PeerCompute Multiplayer Remote UFO callout brackets!
    if (ufoMultiplayer.isConnected) {
      const cat = physics.getActiveSystemCatalog();
      const bId = cat[physics.focusedSolarBodyIndex]?.id || 'earth';
      const activePeers = ufoMultiplayer.getRemotePeersForContext({
        level: currentLevel,
        bodyId: bId,
        surfaceActive: physics.surfaceActive
      });
      for (const rp of activePeers) {
        const pos3 = Array.isArray(rp.renderPos) ? rp.renderPos : rp.pos;
        if (!Array.isArray(pos3) || pos3.length < 3) continue;
        const proj = projectWorldToScreen(pos3, viewProj, lastCssW, lastCssH);
        if (!proj.visible || proj.sx < -40 || proj.sx > lastCssW + 40 || proj.sy < -40 || proj.sy > lastCssH + 40) continue;
        reticleCtx.save();
        reticleCtx.strokeStyle = 'rgba(244, 114, 182, 0.92)';
        reticleCtx.lineWidth = 1.6;
        const r = 14;
        reticleCtx.beginPath();
        reticleCtx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
        reticleCtx.stroke();
        reticleCtx.font = '700 10.5px monospace';
        reticleCtx.fillStyle = '#fbcfe8';
        reticleCtx.fillText(`🛸 ${String(rp.peerId || 'peer').slice(0, 10)}`, proj.sx + r + 6, proj.sy + 3.5);
        reticleCtx.restore();
      }
    }
    reticleCtx.restore();
  }

  // ---- Build Seamless Continuous-Zoom Multi-Scale Scene Payload ----
  function buildContinuousScenePayload(camera, nowSec) {
    const span = log10ViewSpanM;
    const spanMeters = Math.pow(10, span);
    // Visible world-space width at origin for dist=18, fov=48 deg is ~16 world units!
    const WORLD_VIEW_SPAN = 16.0;

    const particleClouds = [];
    const spheres = [];
    const disks = [];
    const lineChunks = [];
    let lightDir = [0.62, 0.55, 0.55];
    let atmoEm = null;
    let sphGeology = null;
    let orbitalSeasonDecl = 0.0;
    let mdCloud = null;
    let nuclearVol = null;
    let astroVol = null;
    const post = {
      bhUv: [0.5, 0.5],
      bhStrength: 0,
      warpAmount: Math.min(0.65, zoomVelocityLog10PerSec * 0.08),
      flashAmount: bigBangFlash,
      crtEnabled: retroCrt,
      pixelSize,
      timeSec: nowSec
    };

    // 0. RESCALED PARENT-SCALE PERSPECTIVE BACKDROPS (Every scale sits inside its live rescaled parent GPU simulation!)
    const cosmoFocusRaw = physics.cosmoFocusMpc || [0, 0, 0];
    const starGalPos = physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1];
    //   - L1 Galaxy sits inside the live L0 Cosmic Web from THIS galaxy's exact Cosmic-Web coordinates!
    if (currentLevel === 1 && physics.cosmoSession && span > 15.8 && span < 22.8) {
      const cosmoBgFade = 1.0 - smoothstep(21.6, 22.8, span) * 0.72;
      particleClouds.push({
        buffer: physics.cosmoSession.particlesBuffer,
        count: physics.cosmoSession.particleCount,
        mode: 0,
        isBackdrop: true,
        worldScale: -185.0, // Negative => exact celestial skybox sphere from galaxy's Cosmic-Web location!
        pointSize: 1.35,
        alphaGain: 0.44 * cosmoBgFade,
        extra1: [cosmoFocusRaw[0], cosmoFocusRaw[1], cosmoFocusRaw[2], physics.cosmoSession.boxSizeMpc || 200.0]
      });
    }
    //   - L2 Star System, L3 Star, & L4 Planet Orbit sit inside the live 32,768-star L1 Spiral Galaxy
    //     viewed from THIS star's exact 3D galactocentric coordinates (true Milky Way band & core perspective!)
    if ((currentLevel === 2 || currentLevel === 3 || currentLevel === 4) && physics.galaxyEngine && span < 16.8 && span > -5.2) {
      const galSkyFade = (1.0 - smoothstep(15.4, 16.8, span) * 0.78) * smoothstep(-5.2, 4.0, span);
      if (galSkyFade > 0.02) {
        particleClouds.push({
          buffer: physics.galaxyEngine.getResidentBuffer(),
          count: physics.galaxyEngine.count,
          mode: 1,
          isBackdrop: true,
          worldScale: -185.0, // Exact celestial projection of all 32K stars from starGalPos!
          pointSize: 1.02,
          alphaGain: 0.34 * galSkyFade,
          extra1: [starGalPos[0], starGalPos[1], starGalPos[2], 0]
        });
      }
    }
    //   - L6 Quantum Atom sits softly framed by its parent L5 Crystal Lattice neighbor cloud!
    if (currentLevel === 6 && physics.mdSession && span < -8.8 && span > -13.0) {
      const boxL5 = physics.mdSession.boxLengthsA;
      const bL5 = physics.getCachedElementBundle(physics.mdElementZ, true)?.bundle;
      const rgbL5 = bL5?.electromagnetic?.opticalSrgb || [0.55, 0.78, 0.96];
      particleClouds.push({
        buffer: physics.mdSession.positionsBuffer,
        count: physics.mdSession.atomCount,
        mode: 12,
        isBackdrop: true,
        worldScale: -175.0,
        pointSize: 2.35,
        alphaGain: 0.065 * bandWeight(span, -13.0, -11.6, -9.5, -8.8),
        extra1: [boxL5[0] * 0.5, boxL5[1] * 0.5, boxL5[2] * 0.5, 0],
        extra2: [rgbL5[0], rgbL5[1], rgbL5[2], 0]
      });
    }
    //   - L7 Femtometer Atomic Nucleus sits inside its distant parent L6 Electron Orbital Shell cloud!
    if (currentLevel === 7 && physics.orbitalCloud && span < -12.4) {
      particleClouds.push({
        buffer: physics.orbitalCloud.pointsBuffer,
        count: physics.orbitalCloud.pointCount,
        mode: 3,
        isBackdrop: true,
        worldScale: -175.0,
        pointSize: 0.92,
        alphaGain: 0.024 * bandWeight(span, -15.5, -14.6, -13.1, -12.4),
        colorPos: [0.18, 0.86, 1.0],
        colorNeg: [0.95, 0.58, 0.32]
      });
    }

    // 1. L0: Full 93-Gly (28,500 Mpc, R_H = 46.5 Gly) Observable-Universe Lightcone Cosmic Web + Planck CMB Horizon Shell!
    const anchorDtSec = lastAnchorSec > 0 ? Math.max(0.001, Math.min(0.10, nowSec - lastAnchorSec)) : 0.016;
    lastAnchorSec = nowSec;
    const wCosmo = bandWeight(span, 20.8, 22.0, 27.05, 27.4);
    const cosmoTargetMpc = (targetFocusActive || moteFocusLocked || span < 24.4)
      ? cosmoFocusRaw
      : [0, 0, 0];
    smoothCosmoFocus = smoothAnchorVec3(smoothCosmoFocus, cosmoTargetMpc, anchorDtSec, 4.8, false);
    const cosmoFocus = smoothCosmoFocus;
    const cosmoTileMpc = physics.cosmoSession?.boxLengthMpc || 1425.0;
    const OBS_DIAM_MPC = 28500.0;
    const OBS_RAD_MPC = 14250.0;
    const aScaleLive = Math.max(0.02, physics.cosmoScaleFactorA || 1.0);
    const aExpVis = physics.cosmoBigBangMode
      ? Math.max(0.05, aScaleLive)
      : (aScaleLive > 2.2 ? 2.2 + 1.45 * Math.log(Math.max(1.0, aScaleLive / 2.2)) : Math.max(0.18, aScaleLive));
    // Boot inside the middle of the 3D Cosmic Web (span 25.45 -> rHorWorld ~ 62 >> camDist 18);
    // scrolling OUT to 26.60..26.95 frames the full 93-Gly Observable Universe & Planck CMB Horizon Shell!
    const cosmoScale = (8.8 / OBS_DIAM_MPC) * Math.pow(10, Math.min(3.4, 26.60 - span));
    const cosmoPitchRatio = (OBS_DIAM_MPC / 5.0) / Math.max(10.0, cosmoTileMpc);
    lastWorldScaleInfo.cosmoScale = cosmoScale * aExpVis;
    lastWorldScaleInfo.cosmoPickScale = cosmoScale * aExpVis * cosmoPitchRatio;
    lastWorldScaleInfo.cosmoPickOffset = [
      cosmoFocus[0] / cosmoPitchRatio,
      cosmoFocus[1] / cosmoPitchRatio,
      cosmoFocus[2] / cosmoPitchRatio
    ];
    lastWorldScaleInfo.cosmoOffset = cosmoFocus;
    if (wCosmo > 0.01) {
      if (physics.cosmoMode !== 'web' && physics.cosmoBaryonSession && span >= 22.0) {
        const wBay = bandWeight(span, 22.0, 22.7, 27.05, 27.4);
        const bScale = (12.2 / Math.max(100, physics.cosmoBaryonSession.boxSizeMpc || 260.0)) * Math.pow(10, Math.max(-0.6, Math.min(2.2, 26.5 - span)));
        particleClouds.push({
          buffer: physics.cosmoBaryonSession.getResidentTracersBuffer(),
          count: physics.cosmoBaryonSession.tracerCount,
          mode: 10,
          worldScale: bScale,
          pointSize: physics.cosmoMode === 'cmb' ? 0.16 : (physics.cosmoMode === 'cluster-merger' ? 0.12 : 0.145),
          alphaGain: (physics.cosmoMode === 'cmb' ? 0.15 : (physics.cosmoMode === 'cluster-merger' ? 0.18 : 0.28)) * wBay,
          extra1: [0, 0, 0, physics.cosmoBaryonSession.boxSizeMpc || 260.0]
        });
        if (physics.cosmoMode === 'cluster-merger' && lensingEnabled && wBay > 0.25) {
          const projC = projectWorldToScreen([0, 0, 0], camera.viewProj, lastCssW, lastCssH);
          if (projC.visible) {
            post.bhUv = [projC.uvX, projC.uvY];
            post.bhStrength = 0.0009 * wBay;
          }
        }
      } else if (physics.cosmoSession && physics.cosmoMode === 'web') {
        const rawCosmoCnt = physics.cosmoSession.particleCount;
        const tiledCount = Math.min(180000, rawCosmoCnt * 6);
        particleClouds.push({
          buffer: physics.cosmoSession.particlesBuffer,
          count: tiledCount,
          mode: 0,
          worldScale: cosmoScale,
          pointSize: Math.max(0.044, Math.min(0.145, 0.062 * Math.pow(10, Math.max(-0.35, Math.min(0.55, 26.5 - span))))),
          alphaGain: (span < 26.0 ? 0.27 : 0.24) * wCosmo,
          extra1: [cosmoFocus[0], cosmoFocus[1], cosmoFocus[2], cosmoTileMpc],
          extra2: [aScaleLive, physics.cosmoBigBangMode ? 1.0 : 0.0, rawCosmoCnt, OBS_RAD_MPC]
        });
        // Translucent Spherical Planck CMB Last-Scattering Horizon Shell at R_H = 46.5 Gly (14,250 Mpc)!
        if (span >= 24.8) {
          const rHorWorld = OBS_RAD_MPC * cosmoScale * aExpVis;
          if (rHorWorld > 1.8 && rHorWorld < 95.0) {
            const hAlpha = 0.34 * smoothstep(24.8, 26.1, span) * wCosmo;
            const segsH = 84;
            const fOffX = cosmoFocus[0] * cosmoScale * aExpVis;
            const fOffY = cosmoFocus[1] * cosmoScale * aExpVis;
            const fOffZ = cosmoFocus[2] * cosmoScale * aExpVis;
            for (const plane of [0, 1, 2]) {
              for (let k = 0; k < segsH; k += 1) {
                const a0 = (k / segsH) * Math.PI * 2;
                const a1 = ((k + 1) / segsH) * Math.PI * 2;
                const p0 = plane === 0 ? [Math.cos(a0) * rHorWorld, 0, Math.sin(a0) * rHorWorld]
                  : (plane === 1 ? [Math.cos(a0) * rHorWorld, Math.sin(a0) * rHorWorld, 0]
                    : [0, Math.cos(a0) * rHorWorld, Math.sin(a0) * rHorWorld]);
                const p1 = plane === 0 ? [Math.cos(a1) * rHorWorld, 0, Math.sin(a1) * rHorWorld]
                  : (plane === 1 ? [Math.cos(a1) * rHorWorld, Math.sin(a1) * rHorWorld, 0]
                    : [0, Math.cos(a1) * rHorWorld, Math.sin(a1) * rHorWorld]);
                lineChunks.push(
                  p0[0] - fOffX, p0[1] - fOffY, p0[2] - fOffZ, 0.98, 0.56, 0.24, hAlpha,
                  p1[0] - fOffX, p1[1] - fOffY, p1[2] - fOffZ, 0.98, 0.56, 0.24, hAlpha
                );
              }
            }
            for (const latSign of [-1, 1]) {
              const yLat = latSign * rHorWorld * 0.70710678;
              const rLat = rHorWorld * 0.70710678;
              for (let k = 0; k < segsH; k += 1) {
                const a0 = (k / segsH) * Math.PI * 2;
                const a1 = ((k + 1) / segsH) * Math.PI * 2;
                lineChunks.push(
                  Math.cos(a0) * rLat - fOffX, yLat - fOffY, Math.sin(a0) * rLat - fOffZ, 0.92, 0.44, 0.28, hAlpha * 0.65,
                  Math.cos(a1) * rLat - fOffX, yLat - fOffY, Math.sin(a1) * rLat - fOffZ, 0.92, 0.44, 0.28, hAlpha * 0.65
                );
              }
            }
          }
        }
      }
    }

    // 2. L1: Flat-Rotation Spiral Galaxy (22.8 -> 15.4, HDR golden bulge + crisp fine star sprites!)
    // Smoothly re-anchors orbit controls onto live GPU galaxy Center of Mass (or picked star when approaching — U2 + U9)!
    const wGal = bandWeight(span, 15.4, 16.6, 22.0, 22.8);
    const galExp = Math.max(-1.8, Math.min(2.5, 21.0 - span));
    const galScale = Math.pow(10, galExp) * 0.85;
    const galOff = physics.galaxyFocusPos || [4.8, 0.04, 2.1];
    const liveGalCom = physics.galaxyCenterOfMass || [0, 0, 0];
    const offBlend = (targetFocusActive || moteFocusLocked) ? 1.0 : smoothstep(20.6, 18.8, span);
    const targetGalOff = [
      liveGalCom[0] * (1.0 - offBlend) + galOff[0] * offBlend,
      liveGalCom[1] * (1.0 - offBlend) + galOff[1] * offBlend,
      liveGalCom[2] * (1.0 - offBlend) + galOff[2] * offBlend
    ];
    const galSwapped = physics.galaxyEngine !== smoothGalEngineRef;
    smoothGalEngineRef = physics.galaxyEngine;
    const galRate = (targetFocusActive || moteFocusLocked) ? 14.0 : 4.8;
    smoothGalOff = smoothAnchorVec3(smoothGalOff, targetGalOff, anchorDtSec, galRate, galSwapped);
    const effGalOff = smoothGalOff;
    lastWorldScaleInfo.galaxyScale = galScale;
    lastWorldScaleInfo.galaxyOffset = effGalOff;
    if (wGal > 0.01 && physics.galaxyEngine) {
      particleClouds.push({
        buffer: physics.galaxyEngine.getResidentBuffer(),
        count: physics.galaxyEngine.count,
        mode: 1,
        worldScale: galScale,
        pointSize: Math.max(0.028, Math.min(0.14, 0.056 * Math.pow(10, Math.max(-1.2, Math.min(0.6, 21.0 - span))))),
        alphaGain: 0.34 * wGal,
        extra1: [effGalOff[0], effGalOff[1], effGalOff[2], 0]
      });
      // 100% EMERGENT 3D GPU α–ω Galactic Dynamo magnetic streamlines traced through live GPU B(x,y,z)!
      // (Zero hardcoded analytic spiral formulas; B₀ = 0 produces 0 streamlines!)
      if (showOrbits && physics.showGalacticBField && physics.galacticDynamoStreamlines?.length >= 14 && span > 18.8) {
        const bFade = wGal * smoothstep(18.8, 20.2, span);
        const rawG = physics.galacticDynamoStreamlines;
        for (let i = 0; i < rawG.length; i += 7) {
          lineChunks.push(
            (rawG[i] - effGalOff[0]) * galScale,
            (rawG[i + 1] - effGalOff[1]) * galScale,
            (rawG[i + 2] - effGalOff[2]) * galScale,
            rawG[i + 3], rawG[i + 4], rawG[i + 5], rawG[i + 6] * bFade
          );
        }
      }
      // Kardashev II -> III Multi-System Interstellar Von Neumann Colony Expansion Wavefront Arcs!
      if (kardashev.state.colonyLinks?.length > 0 && span > 17.5) {
        const cFade = wGal * smoothstep(17.5, 19.2, span);
        for (const lk of kardashev.state.colonyLinks) {
          const a = lk.fromPosGal || lk.fromPos;
          const b = lk.toPosGal || lk.toPos;
          if (!a || !b) continue;
          const prog = Math.max(0.05, Math.min(1.0, lk.progress || 1.0));
          const segs = 12;
          let prevP = null;
          for (let s = 0; s <= segs; s += 1) {
            const u = (s / segs) * prog;
            const arcY = Math.sin(u * Math.PI) * 0.65;
            const px = (a[0] + (b[0] - a[0]) * u - effGalOff[0]) * galScale;
            const py = (a[1] + (b[1] - a[1]) * u + arcY - effGalOff[1]) * galScale;
            const pz = (a[2] + (b[2] - a[2]) * u - effGalOff[2]) * galScale;
            if (prevP) {
              lineChunks.push(prevP[0], prevP[1], prevP[2], 0.28, 0.96, 0.72, 0.78 * cFade);
              lineChunks.push(px, py, pz, 0.56, 0.92, 1.0, 0.88 * cFade);
            }
            prevP = [px, py, pz];
          }
        }
      }
    }

    // 3. L2 / L4: REAL-SCALE DOUBLE-FLOAT SYMPLECTIC SOLAR SYSTEM (15.95 -> 5.2) OR GALACTIC SMBH CORE!
    // Strictly gated to `currentLevel >= 2` so Black Holes, Accretion Disks, Lensing & Star Systems
    // unload immediately when exiting back out to L1 Spiral Galaxy or L0 Cosmic Web!
    if (currentLevel >= 2 && physics.galaxyBranch === 'smbh-core') {
      const wSmbh = bandWeight(span, 9.2, 10.6, 15.0, 15.85);
      if (wSmbh > 0.01) {
        const smbhScale = Math.pow(10, Math.max(-1.4, Math.min(1.4, 12.6 - span)));
        const rBh = 0.72 * smbhScale;
        spheres.push({ pos: [0, 0, 0], radius: rBh, color0: [0, 0, 0], color1: [0, 0, 0], kind: 5 });
        disks.push({
          center: [0, 0, 0],
          rIn: rBh * 1.18,
          normal: [0.08, 0.96, 0.24],
          rOut: rBh * 4.4,
          color: [1.0, 0.85, 0.55],
          kind: 0
        });
        if (physics.smbhBodies) {
          const nS = Math.floor(physics.smbhBodies.length / 8);
          for (let i = 1; i < nS; i += 1) {
            const o = i * 8;
            spheres.push({
              pos: [physics.smbhBodies[o] * smbhScale, physics.smbhBodies[o + 1] * smbhScale, physics.smbhBodies[o + 2] * smbhScale],
              radius: Math.max(0.05, 0.14 * smbhScale),
              color0: [0.68, 0.88, 1.0],
              color1: [0.35, 0.62, 1.0],
              kind: 0
            });
          }
        }
        if (lensingEnabled) {
          const projBh = projectWorldToScreen([0, 0, 0], camera.viewProj, lastCssW, lastCssH);
          if (projBh.visible) {
            post.bhUv = [projBh.uvX, projBh.uvY];
            post.bhStrength = 0.0024 * Math.min(2.2, smbhScale) * wSmbh;
          }
        }
      }
    } else if (physics.solarMode === 'formation' && currentLevel === 2 && (physics.nebularCoalescenceSession || physics.protoplanetarySession)) {
      // L2 FORMATION MODE: Continuous Whole-System GPU Nebular Coalescence (Fe/SiO2/C/H2O/CO) -> Smooth Linear-AU Settling!
      const wDisk = bandWeight(span, 9.6, 10.6, 15.6, 16.8);
      if (wDisk > 0.01) {
        const dScale = 0.92 * Math.pow(10, Math.max(-1.2, Math.min(1.2, 12.6 - span)));
        const spanAuForm = spanMeters / AU_METERS;
        const scaleAuForm = WORLD_VIEW_SPAN / Math.max(1e-9, spanAuForm);
        const nebSess = physics.nebularCoalescenceSession;
        const diskSess = physics.protoplanetarySession;
        const progForm = physics.activeGenesisStage?.stage === 'l2-nebular-coalescence'
          ? Math.max(0, Math.min(1, Number(physics.activeGenesisStage.progress) || 0))
          : 1.0;
        // During the final 28% of settling, smoothly glide parcels & emergent protoplanets from log-disk overview
        // into exact 1:1 physical linear-AU coordinates matching the N-body solar system (ZERO abrupt jump!)
        const linearAuBlend = smoothstep(0.72, 1.0, progForm);
        const xuvThin = 1.0 - 0.42 * smoothstep(0.68, 1.0, progForm);
        if (nebSess) {
          const liveNebCom = physics.nebulaCenterOfMass || [0, 0, 0];
          const nebSwapped = nebSess !== smoothNebSessRef;
          smoothNebSessRef = nebSess;
          smoothNebCom = smoothAnchorVec3(smoothNebCom, liveNebCom, anchorDtSec, 3.8, nebSwapped);
          const comScaleW = (1.0 - linearAuBlend) * dScale;
          const nebComW = [smoothNebCom[0] * comScaleW, smoothNebCom[1] * comScaleW, smoothNebCom[2] * comScaleW];
          particleClouds.push({
            buffer: nebSess.getResidentParcelsBuffer(),
            count: nebSess.parcelCount,
            mode: 6,
            worldScale: dScale,
            pointSize: Math.max(0.032, Math.min(0.11, 0.052 * dScale)),
            alphaGain: 0.44 * xuvThin * wDisk,
            extra1: [nebComW[0], nebComW[1], nebComW[2], linearAuBlend],
            extra2: [scaleAuForm, 0, 0, 0]
          });
          const catForm = physics.getActiveSystemCatalog();
          const stRadAu = ((catForm?.[0]?.radiusKm || 696340) * 1000) / AU_METERS;
          const nebSpheres = nebSess.getCoalescedRenderSpheres(dScale, {
            progress: progForm,
            linearAuBlend,
            scaleAuToWorld: scaleAuForm,
            starRadiusWorld: Math.max(0.14, stRadAu * scaleAuForm * 8.0)
          });
          for (const ns of nebSpheres) {
            ns.pos = [ns.pos[0] - nebComW[0], ns.pos[1] - nebComW[1], ns.pos[2] - nebComW[2]];
            spheres.push(ns);
          }
        } else if (diskSess) {
          particleClouds.push({
            buffer: diskSess.getResidentPebblesBuffer(),
            count: diskSess.pebbleCount,
            mode: 6,
            worldScale: dScale,
            pointSize: Math.max(0.036, Math.min(0.13, 0.060 * dScale)),
            alphaGain: 0.52 * wDisk,
            extra1: [0, 0, 0, 0]
          });
          spheres.push(...diskSess.getEmbryoRenderSpheres(dScale));
        }
        // Radiative H2O Snow Line circle guide (T = 170 K from Host Star L_*!)
        if (showOrbits) {
          const snowAu = nebSess?.snowLineAu || diskSess?.snowLineAu || 2.71;
          const rMinAu = nebSess?.rMinStableAu || 0.14;
          const rMaxAu = nebSess?.rMaxStableAu || 28.0;
          const uSnow = Math.max(0, Math.min(1, Math.log(Math.max(rMinAu, snowAu) / rMinAu) / Math.log(Math.max(1.5, rMaxAu / rMinAu))));
          const rSnowLog = (0.88 + uSnow * 8.72) * dScale;
          const rSnowLin = snowAu * scaleAuForm;
          const rSnowVis = rSnowLog * (1 - linearAuBlend) + rSnowLin * linearAuBlend;
          const segs = 72;
          let prev = null;
          for (let s = 0; s <= segs; s += 1) {
            const a = (s / segs) * Math.PI * 2;
            const pt = [Math.cos(a) * rSnowVis, 0, Math.sin(a) * rSnowVis];
            if (prev) {
              lineChunks.push(...prev, 0.36, 0.84, 1.0, 0.45 * xuvThin * wDisk);
              lineChunks.push(...pt, 0.36, 0.84, 1.0, 0.45 * xuvThin * wDisk);
            }
            prev = pt;
          }
        }
      }
    } else if (physics.solarMode === 'quasar-jet' && currentLevel === 2 && physics.kerrJetSession) {
      // L2 QUASAR / BLAZAR: Live Kerr BH + Novikov–Thorne Accretion Disk + Blandford–Znajek Doppler-Beamed Jets!
      const wQ = bandWeight(span, 9.6, 10.6, 15.0, 15.85);
      if (wQ > 0.01) {
        const qScale = 0.85 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        const rH = physics.kerrJetSession.horizonVisualRadius * qScale;
        spheres.push({ pos: [0, 0, 0], radius: rH * 1.05, color0: [0, 0, 0], color1: [0, 0, 0], kind: 5 });
        particleClouds.push({
          buffer: physics.kerrJetSession.getResidentParcelsBuffer(),
          count: physics.kerrJetSession.particleCount,
          mode: 7,
          worldScale: qScale,
          pointSize: Math.max(0.05, Math.min(0.16, 0.095 * qScale)),
          alphaGain: 0.26 * wQ,
          extra1: [0, 0, 0, 0]
        });
        if (lensingEnabled) {
          const projQ = projectWorldToScreen([0, 0, 0], camera.viewProj, lastCssW, lastCssH);
          if (projQ.visible) {
            post.bhUv = [projQ.uvX, projQ.uvY];
            post.bhStrength = 0.0014 * wQ;
          }
        }
      }
    } else if (['xray-binary', 'bns-kilonova', 'type-ia', 'bbh-merger'].includes(physics.solarMode) && currentLevel === 2 && physics.relBinarySession) {
      // L2 RELATIVISTIC BINARY MERGERS: X-Ray Binary / BNS Kilonova r-Process / Type Ia Detonation / BBH GW Chirp!
      const wB = bandWeight(span, 9.6, 10.6, 15.0, 15.85);
      if (wB > 0.01) {
        const bScale = 1.12 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        spheres.push(...physics.relBinarySession.getRenderSpheres(bScale));
        particleClouds.push({
          buffer: physics.relBinarySession.getResidentParcelsBuffer(),
          count: physics.relBinarySession.particleCount,
          mode: 7,
          worldScale: bScale,
          pointSize: Math.max(0.05, Math.min(0.16, 0.092 * bScale)),
          alphaGain: 0.24 * wB,
          extra1: [0, 0, 0, 0]
        });
        if (lensingEnabled && (physics.solarMode === 'bbh-merger' || physics.solarMode === 'xray-binary')) {
          const projB = projectWorldToScreen([0, 0, 0], camera.viewProj, lastCssW, lastCssH);
          if (projB.visible) {
            post.bhUv = [projB.uvX, projB.uvY];
            post.bhStrength = (physics.solarMode === 'bbh-merger' ? 0.0014 : 0.0007) * wB;
          }
        }
      }
    } else if (['comet-tails', 'hot-jupiter'].includes(physics.solarMode) && currentLevel === 2 && physics.radWindL2Session) {
      // L2 ACTIVE DUAL-TAIL COMET OR HOT-JUPITER XUV PHOTOEVAPORATION!
      const wR = bandWeight(span, 9.6, 10.6, 15.6, 16.8);
      if (wR > 0.01) {
        const rScale = 1.05 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        const isComet = physics.solarMode === 'comet-tails';
        lightDir = isComet ? [0.76, 0.24, 0.60] : [0.82, 0.14, 0.55];
        spheres.push(isComet
          ? { pos: [0, 0, 0], radius: 0.34 * rScale, color0: [0.82, 0.88, 0.94], color1: [0.42, 0.48, 0.56], kind: 3, atm: 0.28 }
          : { pos: [0, 0, 0], radius: 1.02 * rScale, color0: [1.0, 0.48, 0.16], color1: [0.68, 0.20, 0.08], kind: 2, atm: 0.72 });
        particleClouds.push({
          buffer: physics.radWindL2Session.getResidentParcelsBuffer(),
          count: physics.radWindL2Session.particleCount,
          mode: 8,
          worldScale: rScale,
          pointSize: Math.max(0.05, Math.min(0.15, 0.095 * rScale)),
          alphaGain: 0.25 * wR,
          extra1: [0, 0, 0, 0]
        });
      }
    } else if (['roche-rings', 'giant-impact', 'red-giant', 'catastrophic-shatter', 'tde'].includes(physics.solarMode) && currentLevel === 2 && physics.tidalRocheSession) {
      // L2 TIDAL ROCHE DISRUPTION RINGS + SHEPHERD MOON / GIANT IMPACT / RED-GIANT / CATASTROPHIC SHATTER / TDE!
      const wT = bandWeight(span, 9.6, 10.6, 15.6, 16.8);
      if (wT > 0.01) {
        const tScale = 1.06 * Math.pow(10, Math.max(-1.0, Math.min(1.2, 12.6 - span)));
        spheres.push(...physics.tidalRocheSession.getRenderSpheres(tScale));
        if (physics.solarMode === 'tde') {
          disks.push({
            center: [0, 0, 0],
            rIn: 1.05 * tScale,
            normal: [0.06, 0.99, 0.08],
            rOut: 3.45 * tScale,
            color: [1.0, 0.72, 0.34],
            kind: 0
          });
        }
        particleClouds.push({
          buffer: physics.tidalRocheSession.getResidentParticlesBuffer(),
          count: physics.tidalRocheSession.particleCount,
          mode: 9,
          shardModeCode: physics.tidalRocheSession.modeCode,
          hotLight: physics.tidalRocheSession.getHotCoreLight?.(tScale) || [0, 0, 0, 0],
          worldScale: tScale,
          pointSize: Math.max(0.045, Math.min(0.14, 0.078 * tScale)),
          alphaGain: 0.28 * wT,
          extra1: [0, 0, 0, 0]
        });
      }
    } else if (currentLevel >= 2) {
      // REAL-SCALE SOLAR SYSTEM CONTINUOUSLY SPANNING 10^15.95 m -> 10^1.4 m (Stars/Planets/Moons/Asteroids/250 m Bennu & 5.5 km Comets!)
      const wSolar = bandWeight(span, 1.4, 2.0, 15.0, 15.95);
      const spanAu = spanMeters / AU_METERS;
      const scaleAuToWorld = WORLD_VIEW_SPAN / Math.max(1e-9, spanAu);
      lastWorldScaleInfo.solarScaleAuToWorld = scaleAuToWorld;

      if (wSolar > 0.01 && physics.solarEngine) {
        const cat = physics.solarEngine.catalog || physics.getActiveSystemCatalog();
        const focusIdx = Math.max(0, Math.min(cat.length - 1, physics.focusedSolarBodyIndex));
        const focusSpec = cat[focusIdx];
        const isFocusStar = Boolean(focusSpec?.isStar) || focusIdx === 0;
        const refOrigin = physics.getSolarReferenceOriginAu(span, focusIdx, { lockToTarget: targetFocusActive });
        const solarFocusKey = `${focusIdx}:${refOrigin.frameMode}`;
        const solarSwapped = physics.solarEngine !== lastSolarEngineRef
          || smoothSolarSpanLog10 == null
          || Math.abs(span - smoothSolarSpanLog10) > 0.65;
        if (solarSwapped || !lastRawSolarOriginAu) {
          solarSwitchOffsetAu = [0, 0, 0];
        } else if (solarFocusKey !== lastSolarFocusKey) {
          // Only smooth discrete focus/frame transitions (never lag behind a planet's live orbital velocity!)
          const prevEff = [
            lastRawSolarOriginAu[0] + solarSwitchOffsetAu[0],
            lastRawSolarOriginAu[1] + solarSwitchOffsetAu[1],
            lastRawSolarOriginAu[2] + solarSwitchOffsetAu[2]
          ];
          const dxS = prevEff[0] - refOrigin.originAu[0];
          const dyS = prevEff[1] - refOrigin.originAu[1];
          const dzS = prevEff[2] - refOrigin.originAu[2];
          const dJump = Math.hypot(dxS, dyS, dzS);
          // Snap cleanly at close-up L4 planetary scale (where a sibling planet is thousands of radii away);
          // glide smoothly across L2 system overview!
          solarSwitchOffsetAu = (span < 9.8 && dJump > spanAu * 2.5) ? [0, 0, 0] : [dxS, dyS, dzS];
        } else if (Math.abs(solarSwitchOffsetAu[0]) + Math.abs(solarSwitchOffsetAu[1]) + Math.abs(solarSwitchOffsetAu[2]) > 1e-12) {
          const dec = Math.exp(-anchorDtSec * 6.0);
          solarSwitchOffsetAu = [
            solarSwitchOffsetAu[0] * dec,
            solarSwitchOffsetAu[1] * dec,
            solarSwitchOffsetAu[2] * dec
          ];
          if (Math.hypot(solarSwitchOffsetAu[0], solarSwitchOffsetAu[1], solarSwitchOffsetAu[2]) < spanAu * 1e-4) {
            solarSwitchOffsetAu = [0, 0, 0];
          }
        }
        lastSolarEngineRef = physics.solarEngine;
        lastSolarFocusKey = solarFocusKey;
        lastRawSolarOriginAu = [refOrigin.originAu[0], refOrigin.originAu[1], refOrigin.originAu[2]];
        smoothSolarSpanLog10 = span;
        const originAu = [
          refOrigin.originAu[0] + solarSwitchOffsetAu[0],
          refOrigin.originAu[1] + solarSwitchOffsetAu[1],
          refOrigin.originAu[2] + solarSwitchOffsetAu[2]
        ];
        lastWorldScaleInfo.solarOriginAu = originAu;
        lastWorldScaleInfo.solarSpanLog10M = span;
        lastWorldScaleInfo.solarReferenceFrame = refOrigin.frameMode;
        const focusSt = physics.solarEngine.getMassiveBodyState64(focusIdx);
        const sunSt = physics.solarEngine.getMassiveBodyState64(0);
        const fHi = [Math.fround(originAu[0]), Math.fround(originAu[1]), Math.fround(originAu[2])];
        const fLo = [Math.fround(originAu[0] - fHi[0]), Math.fround(originAu[1] - fHi[1]), Math.fround(originAu[2] - fHi[2])];

        // Primary host-star light direction, physical spectrum & inverse-square distance irradiance!
        const star0Spec = cat[0] || REAL_SOLAR_SYSTEM_CATALOG[0];
        const liveDysonCov = Math.min(0.992, Math.max(0, Number(kardashev.state.dysonCoveringFrac) || 0));
        const liveDysonWasteK = Number(kardashev.state.dysonWasteTempK) || 0;
        let activeStarLight = computeHostStarIllumination({
          starSpec: star0Spec,
          bodySpec: focusSpec,
          distanceAu: 1.0,
          timeSec: nowSec,
          isRogue: false,
          stellarModeHint: physics.stellarMode,
          dysonCoveringFrac: liveDysonCov
        });
        let orbitalSeasonState = null;
        if (!isFocusStar) {
          const dxS = sunSt.posAu[0] - focusSt.posAu[0];
          const dyS = sunSt.posAu[1] - focusSt.posAu[1];
          const dzS = sunSt.posAu[2] - focusSt.posAu[2];
          const distToStar0Au = Math.max(0.012, Math.hypot(dxS, dyS, dzS));
          const toStarUnit = vec3Norm([dxS, dyS, dzS]);
          if (currentLevel === 4 && physics.planetaryMode === 'eyeball-locked') {
            lightDir = [1.0, 0.0, 0.0];
            orbitalSeasonState = computeOrbitalSeasonalState({ bodySpec: { ...focusSpec, tidallyLocked: true }, toStarUnit });
          } else if (currentLevel === 4 && physics.planetaryMode === 'rogue') {
            lightDir = [0.15, 0.96, 0.22];
            orbitalSeasonState = { obliquityDeg: 0, sinDecl: 0, declDeg: 0, seasonLabel: 'Rogue', tiltedLightDir: lightDir };
          } else {
            orbitalSeasonState = computeOrbitalSeasonalState({ bodySpec: focusSpec, toStarUnit });
            // Smoothly tilt orbital sunlight into the focused planet's spin-axis frame at L4 so axial obliquity
            // physically tilts the day/night terminator (midnight sun at summer pole, polar night at winter pole!)
            const oblBlend = smoothstep(10.2, 8.8, span);
            lightDir = vec3Norm([
              toStarUnit[0] * (1 - oblBlend) + orbitalSeasonState.tiltedLightDir[0] * oblBlend,
              toStarUnit[1] * (1 - oblBlend) + orbitalSeasonState.tiltedLightDir[1] * oblBlend,
              toStarUnit[2] * (1 - oblBlend) + orbitalSeasonState.tiltedLightDir[2] * oblBlend
            ]);
          }
          orbitalSeasonDecl = Number(orbitalSeasonState?.sinDecl) || 0.0;
          // Smooth irradiance ramp from mild L2 system overview -> exact 1/r^2 L4 planetary flux (ZERO 10x-100x snap at span=9.2!)
          const l4IrradBlend = smoothstep(10.2, 8.8, span);
          const l2ClampedDistAu = Math.max(0.45, Math.min(2.8, distToStar0Au));
          const effDistAu = l2ClampedDistAu * (1 - l4IrradBlend) + distToStar0Au * l4IrradBlend;
          activeStarLight = computeHostStarIllumination({
            starSpec: star0Spec,
            bodySpec: focusSpec,
            distanceAu: effDistAu,
            timeSec: nowSec,
            isRogue: currentLevel === 4 && physics.planetaryMode === 'rogue',
            stellarModeHint: physics.stellarMode,
            dysonCoveringFrac: liveDysonCov
          });
        }
        lastStarIllumination = activeStarLight;

        const meta0 = physics.getTargetsForLevel(4)[0];
        const rCoreNorm = meta0?.rCoreNorm ?? 0.54;
        const rMantleNorm = meta0?.rMantleNorm ?? 0.94;

        // Render ALL massive stars (single, binary, trinary!), planets & moons at 100% TRUE astronomical radii!
        // In overall Solar System view (`L2`), the reference origin is the System Center of Mass (Barycenter),
        // smoothly transitioning to the selected object only when entering orbit around it (`L4`/`L3`) or landing.
        let star0WorldPos = [0, 0, 0];
        let focusedRingShadow = null;
        const shatteredSet = new Set(physics.getShatteredBodyIds ? physics.getShatteredBodyIds() : []);
        const mLim = Math.min(physics.solarEngine.massiveCount, cat.length);
        for (let i = 0; i < mLim; i += 1) {
          const spec = cat[i];
          if (spec?.id && shatteredSet.has(spec.id)) continue; // Shattered world replaced by live GPU stratified debris cloud!
          const st = physics.solarEngine.getMassiveBodyState64(i);
          let wx = (st.posAu[0] - originAu[0]) * scaleAuToWorld;
          let wy = (st.posAu[1] - originAu[1]) * scaleAuToWorld;
          let wz = (st.posAu[2] - originAu[2]) * scaleAuToWorld;
          if (i === 0) star0WorldPos = [wx, wy, wz];
          const distW = Math.hypot(wx, wy, wz);
          let trueRWorld = st.radiusAu * scaleAuToWorld;
          const bodyIsStar = Boolean(spec.isStar) || i === 0;
          if (distW > 145 && i !== focusIdx) {
            if (!bodyIsStar && spec.parent > 0) continue; // Skip distant tiny moons of other planets
            // Smooth continuous sky-shell clamp (zero abrupt 28x-145x radius snap at distW=155!)
            const skyBlend = smoothstep(145.0, 210.0, distW);
            const effDist = distW * (1 - skyBlend) + 175.0 * skyBlend;
            const invD = effDist / distW;
            wx *= invD;
            wy *= invD;
            wz *= invD;
            const angularR = trueRWorld * (175.0 / distW);
            const clampedR = bodyIsStar
              ? Math.max(1.35, Math.min(4.6, angularR * 2.6))
              : Math.max(0.24, Math.min(0.95, angularR * 4.5));
            trueRWorld = trueRWorld * (1 - skyBlend) + clampedR * skyBlend;
          }
          // Hide focused star's opaque photosphere at L3 so live 3D MHD / Fusion Plasma shines unobstructed!
          const starHandoffSpan = bodyIsStar ? (idealBodyFramingLog10Span(spec) + 0.35) : 9.9;
          if (i === focusIdx && bodyIsStar && span <= starHandoffSpan) continue;

          const isFocusL4 = (!bodyIsStar && span < 10.4 && (i === physics.planetaryBodyIndex || i === focusIdx));
          const l4DispBlend = smoothstep(10.4, 9.1, span);
          if (isFocusL4) {
            lastL4GlobeMeta = {
              center: [wx, wy, wz],
              radius: trueRWorld,
              spec,
              bodyIndex: i,
              seedFloat: i * 2.17 + 1.3,
              lightDir: [...lightDir]
            };
          }
          const isCutPlanet = (isFocusL4 && physics.planetaryCutaway);
          const isMagmaOcean = (isFocusL4 && !isCutPlanet && (physics.planetaryMode === 'magma-ocean' || spec.kind === 7));
          const isCryoMoon = (isFocusL4 && !isCutPlanet && physics.planetaryMode === 'cryo-plumes');
          const isRogue = (isFocusL4 && !isCutPlanet && physics.planetaryMode === 'rogue');
          const sphereIdx = spheres.length;
          const dysonCov = bodyIsStar ? liveDysonCov : 0;
          if (bodyIsStar) {
            // Render exotic host/companion stars (Pulsars with spinning lighthouse beams & dipole loops,
            // Black Holes with EHT photon ring + Novikov-Thorne disk + jets, White Dwarfs with ionized shells!)
            // authentically in BOTH L2 System view AND L4 Planetary Orbit sky!
            appendStarVisuals({
              spec,
              pos: [wx, wy, wz],
              radius: trueRWorld,
              timeSec: nowSec,
              dysonCoverage: dysonCov,
              dysonWasteTempK: bodyIsStar ? liveDysonWasteK : 0,
              seed: i * 2.17 + 1.3,
              spheres,
              disks,
              lineChunks,
              alphaMul: wSolar,
              stellarModeHint: i === 0 ? physics.stellarMode : null
            });
          } else {
            // Continuous Natural Hot 3D SPH Protoplanet -> Cooling Coalesced Planet Transition (U7 — ZERO 1-frame snap!):
            //   - Phase A (prog < 0.45): pure 3D volumetric SPH density-isosurface molten protoplanet (`ASTRO_VOL_WGSL` Mode 1)
            //   - Phase B (0.45 <= prog < 1.0): continuous premultiplied crossfade from volumetric magma onto the live
            //     displaced SPH globe (with glowing cooling lava fissures + rising rainout oceans via `coolingHeat`)!
            //   - Phase C (post-genesis): `physics.planetaryCoolingHeat` cools continuously from ~0.42 -> 0.0 via T^4!
            const sphSess = physics.planetaryGenesisSphSession;
            const isVolLiveForm = Boolean(
              isFocusL4
              && !isCutPlanet
              && physics.planetaryGenesisLiveForm
              && sphSess
              && i === physics.planetaryBodyIndex
              && typeof sphSess.getResident3dGridBuffer === 'function'
            );
            const ageFrac = isVolLiveForm
              ? Math.max(0, Math.min(1, (sphSess.stepIndex || 0) / Math.max(1, physics.activeGenesisStage?.targetSteps || 240)))
              : 1.0;
            const emitDisplacedGlobe = !isVolLiveForm || ageFrac >= 0.45;
            if (isVolLiveForm) {
              const gp = sphSess.genesisParams || {};
              const volFade = ageFrac < 0.45 ? 1.0 : (1.0 - smoothstep(0.45, 0.98, ageFrac));
              if (volFade > 0.015) {
                astroVol = {
                  mode: 1,
                  buffer: sphSess.getResident3dGridBuffer(),
                  dim: sphSess.gridN || 40,
                  boxRadius: trueRWorld * 1.55,
                  center: [wx, wy, wz],
                  alphaMul: wSolar * volFade,
                  paramA: ageFrac,
                  lightDir: [...lightDir],
                  extra2: [gp.hasOcean ? 1.0 : 0.0, isCutPlanet ? 1.0 : 0.0, nowSec, (isMagmaOcean || gp.isMagmaOcean) ? 1.0 : 0.0]
                };
              }
            }
            if (emitDisplacedGlobe) {
              // True 3D Ray-Marched SPH Surface Displacement (flags > 0) for solid bodies
              // OR physical rotational equatorial oblateness (flags < 0) for fast-spinning gas/ice giants!
              const isSolidSphFocus = Boolean(isFocusL4 && !isCutPlanet && sphSess && i === physics.planetaryBodyIndex);
              let bodyShapeFlags = 0.0;
              if (isSolidSphFocus) {
                const gp = sphSess.genesisParams;
                const rKm = Number(spec.radiusKm) || 6371;
                if (gp?.isMinorBody || spec.isMinorBody || spec.isComet || rKm < 550) {
                  bodyShapeFlags = 0.38 * l4DispBlend; // Smoothly morph into Rosetta 67P / Halley 2:1 bilobed contact-binary 3D comet/asteroid!
                } else if (rKm < 1250) {
                  bodyShapeFlags = 0.048 * l4DispBlend; // Medium icy/rocky moon with prominent 3D impact basins & ridges!
                } else if (gp?.hasOcean) {
                  bodyShapeFlags = 0.014 * l4DispBlend; // Hydrostatic ocean planet: smooth geoid sea + realistic 3D mountain chains!
                } else {
                  bodyShapeFlags = 0.022 * l4DispBlend; // Hydrostatic rocky planet: realistic 3D crater rims, canyons & cordilleras!
                }
              } else if ((spec.kind === 2 || spec.kind === 3) && (Number(spec.radiusKm) || 0) >= 16000) {
                const rotHr = Math.max(5.0, Number(spec.rotationPeriodHr) || 10.5);
                const oblate = Math.max(0.025, Math.min(0.098, 0.72 / rotHr));
                bodyShapeFlags = -oblate;
              }
              const bodyHasOcean = Boolean(
                !isMagmaOcean && !isCryoMoon && spec.hasOcean !== false
                && (spec.hasOcean === true || (Number(spec.volatileFrac) || 0) >= 0.01 && (Number(spec.tempK) || 288) >= 240 && (Number(spec.tempK) || 288) <= 420 && (Number(spec.atm) || 0) >= 0.05)
              );
              const bodyIsSulfurVolc = Boolean(
                !isCryoMoon && !bodyHasOcean && (spec.isSulfurVolcanic || ((Number(spec.tidalHeatWm2 ?? spec.tidalHeatingWm2) || 0) > 0.5 && (Number(spec.atm) || 0) < 0.05))
              );
              spheres.push({
                pos: [wx, wy, wz],
                radius: trueRWorld,
                color0: isMagmaOcean ? [1.0, 0.44, 0.10] : (isCryoMoon ? [0.86, 0.92, 0.98] : (isRogue ? [0.16, 0.24, 0.36] : spec.color0)),
                color1: isMagmaOcean ? [0.22, 0.08, 0.05] : (isCryoMoon ? [0.48, 0.68, 0.86] : (isRogue ? [0.06, 0.10, 0.18] : spec.color1)),
                kind: isCutPlanet ? 4 : (isMagmaOcean ? 7 : (isCryoMoon ? 3 : spec.kind)),
                atm: isMagmaOcean ? 0.55 : (isCryoMoon ? 0.18 : (spec.atm ?? 0.35)),
                rCore: rCoreNorm,
                rMantle: rMantleNorm,
                cutaway: isCutPlanet,
                tempK: Number(spec.tempK) || 288,
                civTechK: Number(spec.civTechK) || 0,
                dysonCoverage: 0,
                flags: bodyShapeFlags,
                hasOcean: bodyHasOcean,
                isSulfurVolcanic: bodyIsSulfurVolc,
                isCryoVolcanic: Boolean(isCryoMoon || spec.isCryoMoon),
                pbrOptics: spec.pbrOptics || null,
                seed: i * 2.17 + 1.3
              });
            }
          }
          // Bind zero-copy 3D Multi-Material GPU SPH Planetary/Moon/Asteroid/Comet Geology directly onto the L4 globe!
          // (Replaces Perlin fbm5 continents with real GPU SPH core/mantle/crust/cratering/erosion!)
          if (isFocusL4 && physics.planetaryGenesisSphSession && i === physics.planetaryBodyIndex) {
            const sphS = physics.planetaryGenesisSphSession;
            const isVolLiveNow = Boolean(!isCutPlanet && physics.planetaryGenesisLiveForm && typeof sphS.getResident3dGridBuffer === 'function');
            const ageFNow = isVolLiveNow
              ? Math.max(0, Math.min(1, (sphS.stepIndex || 0) / Math.max(1, physics.activeGenesisStage?.targetSteps || 240)))
              : 1.0;
            if (!isVolLiveNow || ageFNow >= 0.45) {
              sphGeology = {
                buffer: sphS.getResidentSphGeologyBuffer(),
                width: sphS.mapWidth,
                height: sphS.mapHeight,
                sphereIndex: sphereIdx,
                seaLevelNorm: sphS.genesisParams?.seaLevelNorm ?? -1.5
              };
            }
            // Render live 3D GPU SPH planetary parcels:
            //   - During volumetric live formation (`only_impactors = 1.0`): ONLY crisp fiery LHB meteor streaks & impact sparks!
            //   - During 3D Interior Cutaway (`only_impactors = 0.0`): interior convective parcel tracers inside the cut octant!
            if (physics.planetaryGenesisLiveForm || isCutPlanet) {
              particleClouds.push({
                buffer: sphS.getResidentParcelsBuffer(),
                count: sphS.parcelCount,
                mode: 13,
                worldScale: trueRWorld * (isVolLiveNow ? 0.96 : 0.98),
                pointSize: isVolLiveNow
                  ? Math.max(0.032, Math.min(0.11, trueRWorld * 0.028))
                  : Math.max(0.045, Math.min(0.18, trueRWorld * 0.038)),
                alphaGain: (isVolLiveNow ? 0.72 : 0.44) * wSolar,
                extra1: [wx, wy, wz, isVolLiveNow ? 1.0 : 0.0]
              });
            }
          }
          // Active Comet anti-solar ion tail + curved dust syndyne visible at BOTH L4 close-up AND L2 system view (U3)!
          if ((isFocusL4 || (currentLevel === 2 && span < 13.8)) && spec.isComet && physics.radWindL2Session) {
            const cScale = isFocusL4 ? Math.max(0.45, trueRWorld * 2.6) : Math.max(0.28, trueRWorld * 18.0);
            particleClouds.push({
              buffer: physics.radWindL2Session.getResidentParcelsBuffer(),
              count: physics.radWindL2Session.particleCount,
              mode: 8,
              worldScale: cScale,
              pointSize: Math.max(0.028, Math.min(0.095, 0.045 * cScale)),
              alphaGain: (isFocusL4 ? 0.58 : 0.48) * wSolar,
              extra1: [wx, wy, wz, 1.0]
            });
          }
          // Bind zero-copy live GPU spherical baroclinic atmosphere + triboelectric lightning + polar aurorae + CFD flow onto the focused world!
          if (isFocusL4 && !isMagmaOcean && !isCryoMoon && physics.planetaryAtmoSession) {
            atmoEm = {
              buffer: physics.planetaryAtmoSession.getResidentEmVisBuffer(),
              width: physics.planetaryAtmoSession.width,
              height: physics.planetaryAtmoSession.height,
              sphereIndex: sphereIdx
            };
            // Visible 3D spherical atmospheric CFD wind-flow streamlines advected strictly through live GPU CFD velocity!
            if (showOrbits && !isCutPlanet && physics.planetaryAtmoState?.surfacePressurePa >= 20.0) {
              lineChunks.push(...buildOrbitalCfdStreamlines({
                center: [wx, wy, wz],
                radius: trueRWorld,
                atmoState: physics.planetaryAtmoState,
                cfdField: physics.planetaryAtmoSession.getLatestVelocityField?.() || null,
                timeSec: nowSec,
                seed: i * 2.17 + 1.3,
                alphaMul: wSolar * 0.85
              }));
            }
          }
          // Live 3D GPU Planetary Geodynamo magnetic streamlines driven directly by the continuously-running SPH Fe-Ni core!
          if (isFocusL4 && i === physics.planetaryBodyIndex
            && physics.planetaryDynamoStreamlines?.length >= 14
            && (showOrbits || isCutPlanet || emSensorState.active)) {
            const rawPD = physics.planetaryDynamoStreamlines;
            const scPD = trueRWorld * 1.08;
            const boostPD = emSensorState.active ? 1.45 : (isCutPlanet ? 1.25 : 0.92);
            for (let k = 0; k < rawPD.length; k += 7) {
              lineChunks.push(
                wx + rawPD[k] * scPD,
                wy + rawPD[k + 1] * scPD,
                wz + rawPD[k + 2] * scPD,
                0.24 + rawPD[k + 3] * 0.35,
                0.86 + rawPD[k + 4] * 0.14,
                0.76 + rawPD[k + 5] * 0.24,
                Math.min(0.95, rawPD[k + 6] * boostPD * wSolar)
              );
            }
          }
          // Supersonic Cryovolcanic Ice Plumes erupting from south pole of the focused icy moon!
          if (isCryoMoon && physics.cryoPlumeSession) {
            const pScale = trueRWorld / 2.35;
            particleClouds.push({
              buffer: physics.cryoPlumeSession.getResidentParticlesBuffer(),
              count: physics.cryoPlumeSession.particleCount,
              mode: 9,
              shardModeCode: 2,
              enableShards: false,
              worldScale: pScale,
              pointSize: Math.max(0.05, 0.085 * pScale),
              alphaGain: 0.34 * wSolar,
              extra1: [wx, wy, wz, 0]
            });
          }
          if (spec.ringed && trueRWorld > 0.008) {
            const rNorm = Array.isArray(spec.ringNormal) ? spec.ringNormal : [0.16, 0.89, 0.42];
            const rotHrR = Math.max(5.0, Number(spec.rotationPeriodHr) || 10.5);
            const oblateR = ((spec.kind === 2 || spec.kind === 3) && (Number(spec.radiusKm) || 0) >= 16000)
              ? Math.max(0.025, Math.min(0.098, 0.72 / rotHrR))
              : 0.0;
            const rInRatio = spec.ringInnerKm / spec.radiusKm;
            const rOutRatio = spec.ringOuterKm / spec.radiusKm;
            const ringSpanKm = Math.max(1.0, spec.ringOuterKm - spec.ringInnerKm);
            // Derive live Lindblad 2:1 and 3:2 orbital resonance divisions directly from orbiting moons!
            const resGaps = [];
            for (let mIdx = 0; mIdx < cat.length; mIdx += 1) {
              const mSpec = cat[mIdx];
              if (!mSpec || mIdx === i) continue;
              if (mSpec.parentId !== spec.id && mSpec.parentIndex !== i) continue;
              const aMoonKm = (Number(mSpec.aAu) || 0) * AU_METERS * 1e-3;
              if (!(aMoonKm > spec.ringInnerKm)) continue;
              for (const ratio of [0.6299605249, 0.7631428284]) {
                const uGap = (aMoonKm * ratio - spec.ringInnerKm) / ringSpanKm;
                if (uGap > 0.14 && uGap < 0.94) resGaps.push(uGap);
              }
            }
            resGaps.sort((a, b) => a - b);
            const gap1U = resGaps.length > 0 ? resGaps[0] : 0.0;
            const gap2U = resGaps.find((g) => Math.abs(g - gap1U) > 0.08) || 0.0;
            disks.push({
              center: [wx, wy, wz],
              rIn: rInRatio * trueRWorld,
              normal: rNorm,
              rOut: rOutRatio * trueRWorld,
              color: Array.isArray(spec.ringColor) ? spec.ringColor : [0.88, 0.78, 0.62],
              kind: 1,
              planetRadius: trueRWorld,
              oblateF: oblateR,
              gap1U,
              gap2U
            });
            if (isFocusL4) {
              focusedRingShadow = {
                normal: rNorm,
                rInRatio,
                rOutRatio,
                sphereIndex: sphereIdx
              };
            }
          }
        }
        // In L2 multi-planet overview, illuminate EVERY planet radially outward from the live host star world position!
        if (currentLevel === 2 && span >= 9.5) {
          lightDir = star0WorldPos;
          var solarLightIsPoint = true;
        }
        if (focusedRingShadow) {
          var activeRingShadow = focusedRingShadow;
        }

        // Continuous post-settling residual nebular gas dissipation in N-body view (1:1 linear AU, ZERO abrupt cut!)
        if (physics.nebularSettleBlend > 0.005 && physics.nebularCoalescenceSession && span > 9.5) {
          const nebS = physics.nebularCoalescenceSession;
          const offX = (originAu[0] - sunSt.posAu[0]) * scaleAuToWorld;
          const offY = (originAu[1] - sunSt.posAu[1]) * scaleAuToWorld;
          const offZ = (originAu[2] - sunSt.posAu[2]) * scaleAuToWorld;
          particleClouds.push({
            buffer: nebS.getResidentParcelsBuffer(),
            count: nebS.parcelCount,
            mode: 6,
            worldScale: 0.92,
            pointSize: Math.max(0.030, Math.min(0.10, 0.048 * Math.min(1.5, scaleAuToWorld * 2.0))),
            alphaGain: 0.28 * physics.nebularSettleBlend * wSolar,
            extra1: [offX, offY, offZ, 1.0],
            extra2: [scaleAuToWorld, 0, 0, 0]
          });
        }

        // Zero-copy GPU N-body Main Belt & Kuiper Belt asteroids (crisp, bright, & clickable!)
        const wAst = bandWeight(span, 8.8, 9.6, 15.0, 16.5);
        if (wAst > 0.01) {
          particleClouds.push({
            buffer: physics.solarEngine.getResidentBuffer(),
            count: physics.solarEngine.totalCount,
            mode: 4,
            worldScale: scaleAuToWorld,
            pointSize: 0.085,
            alphaGain: 0.62 * wAst,
            extra1: [fHi[0], fHi[1], fHi[2], physics.solarEngine.massiveCount],
            extra2: [fLo[0], fLo[1], fLo[2], 0]
          });
        }

        if (showOrbits && span > (isFocusStar ? 9.8 : 8.1) && currentLevel !== 3) {
          const wOrb = bandWeight(span, 8.1, 8.8, 15.2, 16.4);
          lineChunks.push(...buildSolarOsculatingOrbitLines(physics.solarEngine, originAu, scaleAuToWorld, span, wOrb));
        }
      }
    }

    // 4. L3: MHD Nebular Collapse & Bipolar Jets OR Stellar Core Fusion Plasma (`self-gravitating-hydro@1`)
    const focusedStarSpecL3 = isFocusedSolarBodyStar() ? getFocusedSolarBodySpec() : null;
    const idealStarSpanL3 = focusedStarSpecL3 ? idealBodyFramingLog10Span(focusedStarSpecL3) : 9.675;
    const wStarCore = (isFocusedSolarBodyStar() && physics.galaxyBranch !== 'smbh-core')
      ? bandWeight(span, idealStarSpanL3 - 2.4, idealStarSpanL3 - 1.6, idealStarSpanL3 + 0.35, idealStarSpanL3 + 0.85)
      : 0;
    if (wStarCore > 0.01) {
      const stScale = 0.62 * Math.pow(10, Math.max(-1.0, Math.min(1.0, idealStarSpanL3 - span)));
      if (physics.stellarMode === 'nebular-mhd' && physics.nebulaMhdSession) {
        particleClouds.push({
          buffer: physics.nebulaMhdSession.getResidentTracersBuffer(),
          count: physics.nebulaMhdSession.tracerCount,
          mode: 5,
          worldScale: stScale * 1.15,
          pointSize: Math.max(0.06, Math.min(0.24, 0.14 * stScale)),
          alphaGain: 0.56 * wStarCore,
          extra1: [0, 0, 0, 0]
        });
        if (physics.nebulaMhdStreamlines?.length >= 14) {
          // Live 3D magnetic field streamlines traced through GPU B(x,y,z)!
          const rawL = physics.nebulaMhdStreamlines;
          const scL = stScale * 1.15;
          for (let i = 0; i < rawL.length; i += 7) {
            lineChunks.push(rawL[i] * scL, rawL[i + 1] * scL, rawL[i + 2] * scL, rawL[i + 3], rawL[i + 4], rawL[i + 5], rawL[i + 6] * wStarCore);
          }
        }
      } else if (['h2-pillars', 'planetary-nebula', 'snr-pwn', 'reflection-nebula', 'wr-bubble'].includes(physics.stellarMode) && physics.radWindL3Session) {
        // L3 PHOTOIONIZED / REFLECTION / WOLF-RAYET NEBULAE!
        particleClouds.push({
          buffer: physics.radWindL3Session.getResidentParcelsBuffer(),
          count: physics.radWindL3Session.particleCount,
          mode: 8,
          worldScale: stScale * 1.05,
          pointSize: Math.max(0.06, Math.min(0.20, 0.115 * stScale)),
          alphaGain: (physics.stellarMode === 'reflection-nebula' ? 0.14 : 0.18) * wStarCore,
          extra1: [0, 0, 0, 0]
        });
        if (physics.stellarMode === 'planetary-nebula') {
          spheres.push({ pos: [0, 0, 0], radius: 0.24 * stScale, color0: [0.76, 0.94, 1.0], color1: [0.42, 0.78, 1.0], kind: 0 });
        } else if (physics.stellarMode === 'snr-pwn') {
          spheres.push({ pos: [0, 0, 0], radius: 0.22 * stScale, color0: [0.62, 0.88, 1.0], color1: [0.85, 0.48, 1.0], kind: 0 });
        } else if (physics.stellarMode === 'reflection-nebula') {
          // Embedded hot B-type cluster (Seven Sisters / Merope) illuminating sapphire Mie/Rayleigh dust veils!
          spheres.push({ pos: [0, 0.2 * stScale, 0], radius: 0.34 * stScale, color0: [0.72, 0.88, 1.0], color1: [0.38, 0.64, 1.0], kind: 0 });
          spheres.push({ pos: [-2.1 * stScale, 0.6 * stScale, -1.1 * stScale], radius: 0.24 * stScale, color0: [0.76, 0.90, 1.0], color1: [0.42, 0.68, 1.0], kind: 0 });
          spheres.push({ pos: [2.2 * stScale, -0.5 * stScale, 1.2 * stScale], radius: 0.22 * stScale, color0: [0.78, 0.92, 1.0], color1: [0.46, 0.70, 1.0], kind: 0 });
        } else if (physics.stellarMode === 'wr-bubble') {
          // Blazing luminous blue variable / Wolf-Rayet binary core pinching Eta Carinae's Homunculus!
          spheres.push({ pos: [0, 0, 0], radius: 0.36 * stScale, color0: [1.0, 0.96, 0.84], color1: [0.62, 0.86, 1.0], kind: 0 });
        } else {
          // Ionizing OB star cluster illuminating H II Pillar tips!
          spheres.push({ pos: [3.6 * stScale, 3.2 * stScale, 2.4 * stScale], radius: 0.30 * stScale, color0: [0.72, 0.90, 1.0], color1: [0.45, 0.72, 1.0], kind: 0 });
        }
      } else if ((physics.stellarMode === 'pulsar' || physics.stellarMode === 'magnetar') && physics.magnetosphereSession) {
        // L3 COMPACT MAGNETOSPHERE: Millisecond Pulsar Lighthouse & Magnetar Hall-Yield Giant Flare!
        const isMag = physics.stellarMode === 'magnetar';
        spheres.push({
          pos: [0, 0, 0],
          radius: 0.44 * stScale,
          color0: isMag ? [1.0, 0.78, 0.96] : [0.72, 0.94, 1.0],
          color1: isMag ? [0.86, 0.32, 0.94] : [0.34, 0.68, 1.0],
          kind: 0
        });
        particleClouds.push({
          buffer: physics.magnetosphereSession.getResidentParcelsBuffer(),
          count: physics.magnetosphereSession.particleCount,
          mode: 7,
          worldScale: stScale * 1.12,
          pointSize: Math.max(0.05, Math.min(0.15, 0.088 * stScale)),
          alphaGain: 0.25 * wStarCore,
          extra1: [0, 0, 0, 0]
        });
        if (physics.magnetosphereFieldLines?.length >= 14) {
          const rawM = physics.magnetosphereFieldLines;
          const scM = stScale * 1.12;
          for (let i = 0; i < rawM.length; i += 7) {
            lineChunks.push(rawM[i] * scM, rawM[i + 1] * scM, rawM[i + 2] * scM, rawM[i + 3], rawM[i + 4], rawM[i + 5], rawM[i + 6] * wStarCore);
          }
        }
      } else if (physics.stellarMode === 'black-hole') {
        // L3 RELATIVISTIC KERR STELLAR BLACK HOLE: Pitch-black horizon + EHT n=1 photon ring + Novikov-Thorne disk + BZ jets!
        spheres.push({
          pos: [0, 0, 0],
          radius: 1.35 * stScale,
          color0: [0.0, 0.0, 0.0],
          color1: [1.0, 0.72, 0.28],
          kind: 5
        });
        disks.push({
          center: [0, 0, 0],
          rIn: 2.05 * stScale,
          normal: [0.14, 0.96, 0.24],
          rOut: 6.4 * stScale,
          color: [1.0, 0.72, 0.34],
          kind: 0
        });
        if (physics.stellarBhJetSession) {
          particleClouds.push({
            buffer: physics.stellarBhJetSession.getResidentParcelsBuffer(),
            count: physics.stellarBhJetSession.particleCount,
            mode: 7,
            worldScale: stScale * 1.15,
            pointSize: Math.max(0.05, Math.min(0.16, 0.095 * stScale)),
            alphaGain: 0.26 * wStarCore,
            extra1: [0, 0, 0, 0]
          });
        }
      } else if (physics.stellarMode === 'white-dwarf-tov') {
        // L3 GR TOV DEGENERATE WHITE DWARF: Ultradense glowing diamond-sapphire C/O crystal core + degeneracy shells!
        spheres.push({
          pos: [0, 0, 0],
          radius: 2.15 * stScale,
          color0: [0.86, 0.95, 1.0],
          color1: [0.46, 0.74, 1.0],
          kind: 0
        });
        for (let ring = 0; ring < 3; ring += 1) {
          const rr = (2.75 + ring * 0.95) * stScale;
          let prev = null;
          for (let s = 0; s <= 48; s += 1) {
            const a = (s / 48) * Math.PI * 2;
            const tilt = ring * 0.52;
            const pt = [Math.cos(a) * rr, Math.sin(a) * rr * Math.sin(tilt), Math.sin(a) * rr * Math.cos(tilt)];
            if (prev) {
              lineChunks.push(...prev, 0.42, 0.84, 1.0, (0.34 - ring * 0.08) * wStarCore);
              lineChunks.push(...pt, 0.42, 0.84, 1.0, (0.34 - ring * 0.08) * wStarCore);
            }
            prev = pt;
          }
        }
      } else if (physics.stellarEngine) {
        const stEng = physics.stellarEngine;
        const teffLog = Math.log10(Math.max(900, Number(stEng.surfaceTempK) || 5778));
        const rStarNorm = Math.max(0.45, Math.min(0.92, (stEng.rStar || 5.3) / (stEng.boxHalf || 7.5)));
        const defaultBoxR = (stEng.boxHalf || 7.5) * stScale * 0.72;
        let astroBoxR = defaultBoxR;
        if (physics.solarEngine) {
          const catL3 = physics.getActiveSystemCatalog();
          const fIdxL3 = Math.max(0, Math.min(catL3.length - 1, physics.focusedSolarBodyIndex || 0));
          const fStL3 = physics.solarEngine.getMassiveBodyState64(fIdxL3);
          const scaleAuL3 = WORLD_VIEW_SPAN / Math.max(1e-9, spanMeters / AU_METERS);
          const trueStarRWorld = (Number(fStL3?.radiusAu) || 0.00465) * scaleAuL3;
          const exactBoxR = trueStarRWorld / (rStarNorm * 0.935);
          // Match L2 photosphere radius 1:1 at handoff (0% jump across all spectral classes),
          // then smoothly frame even tiny M-dwarfs or giant supergiants at a comfortable distance!
          const l3FrameBlend = smoothstep(idealStarSpanL3 + 0.20, idealStarSpanL3 - 0.85, span);
          astroBoxR = exactBoxR * (1 - l3FrameBlend) + Math.max(0.45, Math.min(14.0, defaultBoxR)) * l3FrameBlend;
        }
        const stDynamoScale = astroBoxR / (stEng.boxHalf || 7.5);
        if (stEng.solver === 'webgpu-3d-mls-mpm-nuclear-fusion' && typeof stEng.getResidentGridBuffer === 'function') {
          // True Zero-Copy 3D Volumetric Radiative-Transfer Star (`ASTRO_VOL_WGSL` Mode 0) directly reading
          // the live 32^3 MLS-MPM stellar density/temperature/velocity/4-channel nuclear burn grid!
          // (Retires blown-out flat cotton-ball point-sprite puff!)
          astroVol = {
            mode: 0,
            buffer: stEng.getResidentGridBuffer(),
            dim: stEng.gridN || 24,
            boxRadius: astroBoxR,
            center: [0, 0, 0],
            alphaMul: wStarCore,
            paramA: teffLog,
            extra2: [rStarNorm, physics.stellarCutaway ? 1.0 : 0.0, nowSec, stEng.generation ?? 3]
          };
        } else {
          particleClouds.push({
            buffer: stEng.getResidentBuffer(),
            count: stEng.count,
            mode: 2,
            worldScale: stDynamoScale,
            pointSize: Math.max(0.045, Math.min(0.20, 0.125 * stDynamoScale)),
            alphaGain: 0.30 * wStarCore,
            extra1: [0, 0, 0, teffLog]
          });
        }
        // 100% EMERGENT 3D GPU Stellar Convective Dynamo magnetic streamlines traced through live GPU B(x,y,z)!
        // (Zero hardcoded analytic dipole loops; B₀ = 0 produces 0 streamlines!)
        if ((showOrbits || emSensorState.active || physics.stellarCutaway) && physics.stellarDynamoStreamlines?.length >= 14) {
          const rawS = physics.stellarDynamoStreamlines;
          const scS = stDynamoScale;
          const emBoostS = emSensorState.active ? 1.65 : 1.0;
          for (let i = 0; i < rawS.length; i += 7) {
            lineChunks.push(
              rawS[i] * scS,
              rawS[i + 1] * scS,
              rawS[i + 2] * scS,
              rawS[i + 3], rawS[i + 4], rawS[i + 5], Math.min(0.95, rawS[i + 6] * emBoostS * wStarCore)
            );
          }
        }
      }
    }

    // 5. L5: Zero-Copy Crystal & Fluid Molecular Dynamics (-5.4 -> -9.6, anchor -8.2)
    const wMd = bandWeight(span, -9.6, -8.9, -6.2, -5.2);
    if (wMd > 0.01 && physics.mdSession) {
      const box = physics.mdSession.boxLengthsA;
      const maxDim = Math.max(box[0], box[1], box[2], 6.0);
      const baseScale = 8.4 / maxDim;
      const mdZoomFactor = Math.pow(10, Math.max(-1.2, Math.min(1.4, -8.2 - span)));
      const worldScale = baseScale * mdZoomFactor;
      const b = physics.getCachedElementBundle(physics.mdElementZ, true)?.bundle;
      const pbrOptics = derivePbrOpticsFromMaterialBundle(b, { surfaceFinish: 'crystal', fallbackZ: physics.mdElementZ });
      const rgb = b?.electromagnetic?.opticalSrgb || pbrOptics.albedoSrgb || [0.76, 0.80, 0.86];
      mdCloud = {
        positionsBuffer: physics.mdSession.positionsBuffer,
        velocitiesBuffer: physics.mdSession.velocitiesBuffer,
        count: physics.mdSession.atomCount,
        halfBox: [box[0] * 0.5, box[1] * 0.5, box[2] * 0.5],
        worldScale,
        radius: Math.max(0.045, Math.min(1.3, (physics.mdSession.rNearestNeighborA || 2.5) * 0.285 * worldScale)),
        baseRgb: rgb,
        pbrOptics,
        alphaFade: wMd,
        idealCoord: physics.mdSession.idealCoordination || 12
      };
      if (showOrbits && wMd > 0.3) {
        lineChunks.push(...buildBoxWireframeLines(
          [box[0] * 0.5 * worldScale, box[1] * 0.5 * worldScale, box[2] * 0.5 * worldScale],
          [0.32, 0.80, 1.0, 0.28 * wMd]
        ));
      }
    }

    // 6. L6: Relativistic 4-Component Dirac-KS Quantum Atom (-8.9 -> -13.2, anchor -10.0)
    const wAtom = bandWeight(span, -13.2, -12.0, -9.4, -8.8);
    if (wAtom > 0.01 && physics.orbitalCloud) {
      const b = physics.getCachedElementBundle(physics.quantumZ, physics.quantumRelativistic)?.bundle;
      const rgb = b?.electromagnetic?.opticalSrgb || [0.22, 0.86, 1.0];
      const atomZoom = Math.pow(10, Math.max(-1.1, Math.min(1.8, -10.0 - span)));
      particleClouds.push({
        buffer: physics.orbitalCloud.pointsBuffer,
        count: physics.orbitalCloud.pointCount,
        mode: 3,
        worldScale: 5.4 * atomZoom,
        pointSize: Math.max(0.025, Math.min(0.14, 0.044 * Math.sqrt(atomZoom))),
        alphaGain: 0.074 * wAtom,
        colorPos: physics.quantumMode === 'atom' ? [0.18, 0.86, 1.0] : [0.26, 0.92, 0.86],
        colorNeg: physics.quantumMode === 'atom' ? [Math.max(0.68, rgb[0]), Math.max(0.48, rgb[1]), Math.min(0.45, rgb[2])] : [1.0, 0.42, 0.62]
      });
      if (physics.quantumMode === 'molecule') {
        const spec = physics.MOLECULE_SPECS[physics.quantumMoleculeKey];
        const scale = (3.8 / 4.2) * atomZoom;
        for (const a of spec.atoms) {
          spheres.push({
            pos: [a.position[0] * scale, a.position[1] * scale, a.position[2] * scale],
            radius: (a.Z === 1 ? 0.22 : 0.36) * atomZoom,
            color0: a.Z === 8 ? [0.95, 0.28, 0.28] : (a.Z === 6 ? [0.45, 0.52, 0.60] : [0.92, 0.96, 1.0]),
            color1: [0.6, 0.8, 1.0],
            kind: 5
          });
        }
      } else if (span > -12.6) {
        spheres.push({
          pos: [0, 0, 0],
          radius: Math.max(0.05, 0.10 * atomZoom),
          color0: [1.0, 0.72, 0.32],
          color1: [1.0, 0.94, 0.72],
          kind: 0
        });
      }
    }

    // 7. L7: Quantized Protons + Neutrons inside Translucent Woods-Saxon Well & Live Visscher TDSE (-12.5 -> -15.2)
    const wNuc = bandWeight(span, -15.5, -14.8, -13.3, -12.4);
    if (wNuc > 0.01 && physics.nuclearResult) {
      const nucZoom = Math.pow(10, Math.max(-1.2, Math.min(0.9, -14.3 - span)));
      const nucleons = physics.buildQuantizedNucleonSpheres(physics.nuclearResult, 2.2 * nucZoom, nowSec);
      lastNucleonSpheres = nucleons;
      spheres.push(...nucleons);
      const td = physics.tdseTelemetry;
      let peakIdx = 20;
      let peakVal = -1;
      if (td?.prob?.length) {
        for (let i = 0; i < td.prob.length; i += 1) {
          if (td.prob[i] > peakVal) { peakVal = td.prob[i]; peakIdx = i; }
        }
      }
      nuclearVol = {
        dim: physics.nuclearResult.volDim || 28,
        boxRadius: 3.8 * nucZoom,
        tdseTunneled: td?.pTunneled || 0,
        tdseCrestNorm: Math.max(0.45, Math.min(0.94, peakIdx / Math.max(1, (td?.prob?.length || 128) - 1))),
        alphaMul: wNuc
      };
    }

    // 8. 3D WebGPU Golden Diamond Selection Beacon around the currently clicked & tracked GPU mote!
    // (Skip for L4 `landing-site` — that renders as a surface-locked emerald LZ crosshair pinned directly to the globe!)
    if (pickedGpuMote && pickedGpuMote.worldPos && pickedGpuMote.level === currentLevel && pickedGpuMote.kind !== 'landing-site') {
      const tp = pickedGpuMote.worldPos;
      const distCam = Math.max(0.4, Math.hypot(camera.pos[0] - tp[0], camera.pos[1] - tp[1], camera.pos[2] - tp[2]));
      const sz = Math.max(0.14, Math.min(2.2, distCam * 0.032));
      const cR = 1.0; const cG = 0.84; const cB = 0.30; const cA = 0.96;
      // 3D Octahedron diamond frame (12 edges) + cardinal crosshair ticks (6 segments)
      const vPx = [tp[0] + sz, tp[1], tp[2]];
      const vNx = [tp[0] - sz, tp[1], tp[2]];
      const vPy = [tp[0], tp[1] + sz, tp[2]];
      const vNy = [tp[0], tp[1] - sz, tp[2]];
      const vPz = [tp[0], tp[1], tp[2] + sz];
      const vNz = [tp[0], tp[1], tp[2] - sz];
      const pushEdge = (a, b, r = cR, g = cG, bl = cB, al = cA) => {
        lineChunks.push(a[0], a[1], a[2], r, g, bl, al, b[0], b[1], b[2], r, g, bl, al);
      };
      pushEdge(vPy, vPx); pushEdge(vPy, vNx); pushEdge(vPy, vPz); pushEdge(vPy, vNz);
      pushEdge(vNy, vPx); pushEdge(vNy, vNx); pushEdge(vNy, vPz); pushEdge(vNy, vNz);
      pushEdge(vPx, vPz); pushEdge(vPz, vNx); pushEdge(vNx, vNz); pushEdge(vNz, vPx);
      const szOut = sz * 1.65;
      pushEdge([tp[0] + sz * 1.15, tp[1], tp[2]], [tp[0] + szOut, tp[1], tp[2]], 0.45, 0.92, 1.0, 0.88);
      pushEdge([tp[0] - sz * 1.15, tp[1], tp[2]], [tp[0] - szOut, tp[1], tp[2]], 0.45, 0.92, 1.0, 0.88);
      pushEdge([tp[0], tp[1] + sz * 1.15, tp[2]], [tp[0], tp[1] + szOut, tp[2]], 0.45, 0.92, 1.0, 0.88);
      pushEdge([tp[0], tp[1] - sz * 1.15, tp[2]], [tp[0], tp[1] - szOut, tp[2]], 0.45, 0.92, 1.0, 0.88);
    }

    return {
      camera,
      particleClouds,
      spheres: spheres.length ? spheres : null,
      atmoEm,
      sphGeology,
      lightDir,
      lightIsPoint: Boolean(typeof solarLightIsPoint !== 'undefined' && solarLightIsPoint),
      coolingHeat: (currentLevel === 4 && physics.planetaryGenesisSphSession) ? (physics.planetaryCoolingHeat || 0.0) : 0.0,
      orbitalSeasonDecl,
      orbitalTidallyLocked: Boolean(
        currentLevel === 4
        && (physics.planetaryMode === 'eyeball-locked' || physics.solarCatalog?.[physics.planetaryBodyIndex]?.tidallyLocked)
      ),
      orbitalBiosphereViable: (() => {
        const bSpec = physics.solarCatalog?.[physics.planetaryBodyIndex];
        if (!bSpec) return true;
        if (typeof bSpec.biosphereViability === 'number') return bSpec.biosphereViability >= 0.12;
        if (typeof bSpec.habitability === 'number') return bSpec.habitability >= 0.25;
        const tk = Number(bSpec.tempK) || 288;
        return tk >= 220 && tk <= 365 && (Number(bSpec.atm) || 0) >= 0.12;
      })(),
      ringShadow: (typeof activeRingShadow !== 'undefined' && activeRingShadow) ? activeRingShadow : null,
      starLight: lastStarIllumination?.vec4 || [1.0, 0.97, 0.92, 1.0],
      mdCloud,
      disks: disks.length ? disks : null,
      lines: lineChunks.length >= 14 ? new Float32Array(lineChunks) : null,
      nuclearVol,
      astroVol,
      post
    };
  }

  // ---- Main Render & Continuous-Zoom Loop ----
  let lastFrameMs = performance.now();
  let lastStaticRenderMs = 0;
  let hudTickAccum = 0;
  let fpsAccum = 0;
  let fpsFrames = 0;
  let fpsDisplay = 60;

  let lastLocalSpaceUfoPos = [0, 2.2, 8.5];
  let lastLocalSpaceUfoYaw = 0;
  let lastLocalSpaceBeam = null;

  function buildCosmicUfoMeshes(camera, nowSec) {
    // Render our iconic smooth 60-ft silver saucer + glowing emerald-green glass bubble
    // across ALL cosmic exploration scales (L0 Cosmic Web -> L4 Planet Orbit)!
    // In 6-DOF UFO mode, render with exact full-3D quaternion basis so the ship physically
    // pitches, yaws, and barrel-rolls along X, Y, Z even when chase-zoomed 45x out!
    if (currentLevel >= 5) return null;
    const opaqueOut = [];
    const fxOut = [];
    const isFreeUfo = ufoFlight.mode === 'ufo';
    const ufoBasis = isFreeUfo ? ufoFlight.getState(log10ViewSpanM, false).basis : null;
    const yawShip = isFreeUfo
      ? Math.atan2(ufoBasis.fwd[0], ufoBasis.fwd[2])
      : Math.atan2(camera.fwd[0], camera.fwd[2]);
    const shipPos = isFreeUfo
      ? [...ufoFlight.pos]
      : (cosmicCockpitMode
        ? [
          camera.pos[0] + camera.fwd[0] * 0.15 - camera.up[0] * 0.28,
          camera.pos[1] + camera.fwd[1] * 0.15 - camera.up[1] * 0.28,
          camera.pos[2] + camera.fwd[2] * 0.15 - camera.up[2] * 0.28
        ]
        : [
          camera.pos[0] + camera.fwd[0] * 5.9 - camera.up[0] * 1.72,
          camera.pos[1] + camera.fwd[1] * 5.9 - camera.up[1] * 1.72,
          camera.pos[2] + camera.fwd[2] * 5.9 - camera.up[2] * 1.72
        ]);
    const emInfo = evaluateEmWavelengthInfo(spaceLambdaLog10);
    const beamTarget = pickedGpuMote?.worldPos || camTarget || [0, 0, 0];
    const beamObj = spaceWeaponFiring
      ? {
        targetPos: beamTarget,
        rgb: spaceWeaponMode === 'antimatter' ? [0.85, 0.34, 1.0] : emInfo.rgb,
        isAntimatter: spaceWeaponMode === 'antimatter',
        thicknessMul: 1.15
      }
      : null;
    lastLocalSpaceUfoPos = [shipPos[0], shipPos[1], shipPos[2]];
    lastLocalSpaceUfoYaw = yawShip;
    lastLocalSpaceBeam = beamObj;

    appendIconicUfoGeometry(opaqueOut, fxOut, {
      pos: shipPos,
      yaw: yawShip,
      pitch: Math.max(-0.22, Math.min(0.22, -camera.fwd[1] * 0.45)),
      roll: Math.sin(nowSec * 0.9) * 0.04,
      basisRight: isFreeUfo ? ufoBasis.right : null,
      basisUp: isFreeUfo ? ufoBasis.up : null,
      basisFwd: isFreeUfo ? ufoBasis.fwd : null,
      radius: 0.52, // Crisp ship-chase foreground scale framed cleanly above bottom rim!
      rimAngle: nowSec * 2.2,
      vertThrust: flyTargetLog10 !== null ? 0.65 : (isFreeUfo ? Math.min(1.0, ufoFlight.getState(log10ViewSpanM, false).speedWorld * 0.12) : 0.0),
      tractorActive: Boolean(spaceTractorOn || (flyTargetLog10 !== null && currentLevel === 4)),
      tractorHeight: 3.4,
      beam: beamObj,
      isCockpit: cosmicCockpitMode,
      isRemote: false,
      shieldFlash: kardashev.state.shieldFlash
    });

    // Render Remote PeerCompute Multiplayer Saucers in the same cosmic scale AND active star system!
    const activeSysKey = getActiveSystemKey();
    const peers = ufoMultiplayer.getRemotePeersForContext({
      level: currentLevel,
      systemKey: currentLevel >= 2 ? activeSysKey : null,
      surfaceActive: false
    });
    for (let i = 0; i < peers.length; i += 1) {
      const rp = peers[i];
      const rawPos = Array.isArray(rp.pos) && rp.pos.length === 3 ? rp.pos : null;
      const rawDistOrigin = rawPos ? Math.hypot(rawPos[0], rawPos[1], rawPos[2]) : 0;
      const distToSelf = rawPos
        ? Math.hypot(rawPos[0] - shipPos[0], rawPos[1] - shipPos[1], rawPos[2] - shipPos[2])
        : 0;
      const rPos = (rawPos && rawDistOrigin > 0.35 && distToSelf > 0.75)
        ? rawPos
        : [
          shipPos[0] + camera.right[0] * (2.6 + i * 1.8),
          shipPos[1] + camera.up[1] * (0.45 + (i % 2) * 0.35),
          shipPos[2] + camera.right[2] * (2.6 + i * 1.8)
        ];
      rp.renderPos = rPos;
      appendIconicUfoGeometry(opaqueOut, fxOut, {
        pos: rPos,
        yaw: rp.yaw ?? yawShip,
        pitch: rp.pitch || 0,
        roll: rp.roll || 0,
        radius: 0.62,
        rimAngle: nowSec * 2.5 + i,
        tractorActive: Boolean(rp.tractorActive),
        tractorHeight: 2.8,
        beam: rp.beam || null,
        isRemote: true,
        shieldFlash: rp.shieldFlash || 0
      });
    }

    // Render Deployed Self-Replicating Von Neumann Probes ONLY inside their home star system (L2..L4)!
    // Never leak flying probes/drones into L0 Cosmic Web, L1 Spiral Galaxy, or other star systems!
    if (currentLevel >= 2 && currentLevel <= 4) {
      for (let i = 0; i < kardashev.state.probes.length; i += 1) {
        const pr = kardashev.state.probes[i];
        if ((pr.systemKey || 'sol') !== activeSysKey) continue;
        const ang = pr.angle || 0;
        const rad = 2.6 + (pr.orbitRadius || 1.8) * 0.75;
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        const py = Math.sin(ang * 1.7 + i) * rad * Math.sin(pr.inclination || 0.25);
        appendVonNeumannProbeGeometry(opaqueOut, fxOut, [px, py, pz], ang * 2.0, 0.32);
      }

      // Render live rim-launched 3D space missiles ONLY inside active star system (L2..L4)!
      for (const sm of spaceMissiles) {
        if (!sm.alive) continue;
        appendMissileGeometry(opaqueOut, fxOut, { pos: sm.pos, vel: sm.vel, scale: 0.22 });
      }
    }

    return {
      opaque: new Float32Array(opaqueOut),
      fx: new Float32Array(fxOut)
    };
  }

  function renderNow(nowMs = performance.now(), xrEyeView = null) {
    syncCanvasSize();
    const aspect = xrEyeView?.viewport
      ? xrEyeView.viewport.width / Math.max(1, xrEyeView.viewport.height)
      : (xrBridge.isStereoPreview ? (canvas.width * 0.5) / Math.max(1, canvas.height) : canvas.width / Math.max(1, canvas.height));

    // Planetary Surface View (60-ft Emerald-Dome UFO + Yellow Tractor Beam + 64 Rigid Boulders + Active-Zone GPU MLS-MPM + Live Deployed Workshop Machines!)
    if (physics.surfaceActive && physics.surfaceSession) {
      const s = physics.surfaceSession;
      const pose = s.getCameraPose();
      const fovRad = (58 * Math.PI) / 180;
      let camEye = pose.eye;
      let camRight;
      let camUp;
      let camFwd;
      let viewProj;
      let fovTanHalf = Math.tan(fovRad * 0.5);
      let effAspect = aspect;
      let camFrustum = null;

      if (xrEyeView && xrEyeView.projectionMatrix && xrEyeView.transform) {
        // Exact native WebXR asymmetric frustum + 6-DOF headset pose in Infinite Reversed-Z!
        const xrFrust = extractAsymmetricFrustumFromXrProjection(xrEyeView.projectionMatrix);
        const composed = composeXrRigEyeTransform({
          rigOrigin: xrEyeView.rigOrigin || [pose.eye[0], pose.eye[1] - 1.5, pose.eye[2]],
          rigQuat: xrEyeView.rigQuat || [0, 0, 0, 1],
          rigScale: xrEyeView.rigScale || 1.0,
          xrEyeView,
          reversedZ: true,
          nearOverride: 0.25
        });
        camEye = composed.eye;
        camRight = composed.right;
        camUp = composed.up;
        camFwd = composed.forward;
        viewProj = composed.vp;
        camFrustum = composed.frustum;
        fovTanHalf = Math.max(0.1, 0.5 * (xrFrust.tanTop - xrFrust.tanBottom));
        effAspect = xrFrust.aspect;
      } else {
        const proj = mat4PerspectiveWebGpu(fovRad, aspect, 0.25, 2400.0);
        const look = mat4LookAt(pose.eye, pose.target, pose.up);
        camRight = look.right;
        camUp = look.up;
        camFwd = look.fwd;
        viewProj = mat4Mul(proj, look.mat);
      }
      lastViewProj = viewProj;

      const camera = {
        viewProj,
        pos: camEye,
        right: camRight,
        up: camUp,
        fwd: camFwd,
        aspect: effAspect,
        fovTanHalf,
        frustum: camFrustum,
        timeSec: nowMs * 0.001,
        level: 4,
        log10SpanM: 2.0
      };
      const catSurf = physics.getActiveSystemCatalog();
      const skyData = buildLiveSurfaceCelestialSky({
        solarEngine: physics.solarEngine,
        catalog: catSurf,
        focusIdx: physics.planetaryBodyIndex,
        cameraPos: camEye,
        craftPosM: pose.focusPos,
        navRadiusM: s.env.tinyPlanetCurvatureRadiusM,
        env: s.env,
        surfaceSimSec: physics.surfaceSimSec,
        observerLatDeg: 42.0,
        landingSite: physics.surfaceLandingSite,
        altitudeKm: physics.surfaceTelemetry?.ufoAltitudeKm,
        dysonCoverage: Math.min(0.992, Math.max(0, Number(kardashev.state.dysonCoveringFrac) || 0))
      });
      physics.setSurfaceClimate(skyData.climate);
      const surfLightDir = skyData.lightDir;
      lastSurfaceSkyCount = skyData.spheres.length;
      lastGasGiantSkyTransmittance = skyData.gasGiantSkyTransmittance ?? 1.0;

      const skyEnv = s.getActiveSkyEnv ? s.getActiveSkyEnv() : s.env;
      const surfaceClouds = [];
      const dayVisFactor = smoothstep(-0.10, 0.22, surfLightDir[1]) * (skyData.climate.eclipseFactor ?? 1.0);
      if (physics.galaxyEngine && lastGasGiantSkyTransmittance > 0.14 && ((skyEnv.skyOpticalDepth ?? 1.0) * dayVisFactor) < 0.36) {
        const starGalPos = physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1];
        const skyStarVis = Math.max(0.10, 1.0 - (skyEnv.skyOpticalDepth ?? 0) * dayVisFactor * 2.5) * lastGasGiantSkyTransmittance;
        surfaceClouds.push({
          buffer: physics.galaxyEngine.getResidentBuffer(),
          count: physics.galaxyEngine.count,
          mode: 1,
          isBackdrop: true,
          worldScale: -240000.0,
          pointSize: 1350.0,
          alphaGain: 0.38 * skyStarVis,
          extra1: [starGalPos[0], starGalPos[1], starGalPos[2], 0]
        });
      }
      const surfHotLight = s.getActiveHotLight?.() || [0, 0, 0, 0];
      const surfCloudLightMeta = [
        surfLightDir[1],
        skyData.climate.eclipseFactor ?? 1.0,
        skyEnv.skyOpticalDepth ?? 0.0,
        1.0
      ];
      surfaceClouds.push({
        buffer: s.getResidentPlumesBuffer(),
        count: s.particleCount,
        mode: 11,
        hotLight: surfHotLight,
        worldScale: 1.0,
        pointSize: 0.85,
        alphaGain: 0.92,
        extra1: [pose.focusPos[0], 0, pose.focusPos[2], s.env.hasSolidCrust ? (1.0 / (2.0 * s.env.tinyPlanetCurvatureRadiusM)) : 0.0],
        extra2: surfCloudLightMeta
      });
      // Active-Zone Dormant-Zero GPU MLS-MPM Blast / Crater-Slump / Molten Ejecta Cloud (0 overhead when idle!)
      const mpmBuf = s.getResidentMpmPointsBuffer?.();
      if (mpmBuf && s.mpmPointCount > 0) {
        surfaceClouds.push({
          buffer: mpmBuf,
          count: s.mpmPointCount,
          mode: 11,
          hotLight: surfHotLight,
          worldScale: 1.0,
          pointSize: 1.45,
          alphaGain: 1.0,
          extra1: [pose.focusPos[0], 0, pose.focusPos[2], s.env.hasSolidCrust ? (1.0 / (2.0 * s.env.tinyPlanetCurvatureRadiusM)) : 0.0],
          extra2: surfCloudLightMeta
        });
      }
      const cfdMotesBuf = s.getResidentCfdMotesBuffer?.();
      if (cfdMotesBuf && s.cfdMoteCount > 0) {
        surfaceClouds.push({
          buffer: cfdMotesBuf,
          count: s.cfdMoteCount,
          mode: 11,
          hotLight: surfHotLight,
          worldScale: 1.0,
          pointSize: s.env.hasSolidCrust ? 0.95 : 1.05,
          alphaGain: 1.0,
          extra1: [pose.focusPos[0], 0, pose.focusPos[2], 0.0],
          extra2: surfCloudLightMeta
        });
      }

      const amFlash = physics.surfaceTelemetry?.antimatterFlash || 0;
      const floraInstBuf = s.getResidentFloraInstancesBuffer?.();
      const floraVertBuf = s.getResidentFloraTemplateVertBuffer?.();
      const surfBodySpec = physics.surfaceBodySpec || catSurf[physics.planetaryBodyIndex];
      const surfStarLight = computeHostStarIllumination({
        starSpec: catSurf[0] || REAL_SOLAR_SYSTEM_CATALOG[0],
        bodySpec: surfBodySpec,
        distanceAu: skyData.primaryStarDistAu || (catSurf[physics.planetaryBodyIndex]?.aAu || 1.0),
        timeSec: nowMs * 0.001,
        isRogue: Boolean(s.env?.isRogue),
        stellarModeHint: physics.stellarMode,
        dysonCoveringFrac: Math.min(0.992, Math.max(0, Number(kardashev.state.dysonCoveringFrac) || 0))
      });
      lastStarIllumination = surfStarLight;
      // Live Geodynamo Surface Sky Aurora strength: strictly driven by live 3D GPU Geodynamo + dipole field
      // + atmospheric optical depth + landing latitude + host-star wind flux (0 on dead/unmagnetized/vacuum worlds!).
      const liveDipoleUt = Number(
        (physics.planetaryAtmoSession ? physics.planetaryAtmoTelemetry?.dipoleFieldMicroT : null)
        || ((Number(physics.planetaryAtmoState?.dynamo?.bEquatorialT) || 0) * 1e6)
        || surfBodySpec?.magneticFieldMicroT
        || 0.0
      ) || 0.0;
      const dynEnergyBoost = physics.planetaryDynamoTelemetry?.magneticEnergy > 1e-4
        ? Math.max(0.65, Math.min(1.65, 0.85 + Math.log10(1.0 + physics.planetaryDynamoTelemetry.magneticEnergy * 18.0) * 0.45))
        : (liveDipoleUt > 0.5 ? 1.0 : 0.0);
      const surfAtmoGate = (skyEnv?.skyOpticalDepth ?? 0) > 0.04
        ? smoothstep(0.03, 0.22, skyEnv.skyOpticalDepth)
        : 0.0;
      const surfLatDeg = Number.isFinite(Number(skyData?.climate?.observerLatDeg))
        ? Number(skyData.climate.observerLatDeg)
        : (Number.isFinite(Number(physics.surfaceLandingSite?.latDeg))
          ? Number(physics.surfaceLandingSite.latDeg)
          : 58.0);
      const surfLatFactor = 0.52 + 0.92 * smoothstep(22.0, 66.0, Math.abs(surfLatDeg));
      const solarWindFactor = Math.max(0.35, Math.min(1.75, 0.68 + 0.42 * Math.sqrt(Math.max(0.05, (surfStarLight?.irradianceWm2 ?? 1361.0) / 1361.0))));
      const magNorm = liveDipoleUt > 0.5 ? Math.min(1.55, Math.log10(1.0 + liveDipoleUt) / Math.log10(45.0)) : 0.0;
      const surfaceAuroraStrength = Number((magNorm * dynEnergyBoost * surfAtmoGate * surfLatFactor * solarWindFactor).toFixed(4));
      lastSurfaceAuroraStrength = surfaceAuroraStrength;
      const bIdSurf = physics.surfaceBodySpec?.id || catSurf[physics.planetaryBodyIndex]?.id || 'earth';
      const deployedBufInfo = deployedMachines
        ? deployedMachines.buildSurfaceRenderBuffer({
          systemKey: getActiveSystemKey(),
          bodyId: bIdSurf,
          focusPos: pose.focusPos,
          curvInv2R: s.env.hasSolidCrust ? (1.0 / (2.0 * s.env.tinyPlanetCurvatureRadiusM)) : 0.0
        })
        : { buffer: null, vertCount: 0 };

      const surfaceRenderPayload = {
        camera,
        lightDir: surfLightDir,
        starLight: surfStarLight.vec4,
        spheres: skyData.spheres.length ? skyData.spheres : null,
        disks: skyData.disks.length ? skyData.disks : null,
        lines: skyData.lines || null,
        xrLines: xrEyeView ? xrActiveOverlayLines : null,
        emSensor: emSensorState,
        surfaceScene: {
          terrainVertBuf: s.getResidentTerrainVertBuffer(),
          terrainIdxBuf: s.getResidentTerrainIndexBuffer(),
          indexCount: s.indexCount,
          hideTerrain: false,
          flora: (floraInstBuf && floraVertBuf && s.floraInstanceCount > 0)
            ? {
              instanceBuf: floraInstBuf,
              templateVertBuf: floraVertBuf,
              instanceCount: s.floraInstanceCount,
              templateVertCount: s.floraTemplateVertCount
            }
            : null,
          boulderVertBuf: s.getResidentBoulderVertBuffer?.(),
          boulderVertCount: s.boulderVertCount || 0,
          vehicleVertBuf: s.getResidentVehicleVertBuffer(),
          vehicleVertCount: s.vehicleVertCount,
          deployedMachineVertBuf: deployedBufInfo.buffer,
          deployedMachineVertCount: deployedBufInfo.vertCount,
          fxVertBuf: s.getResidentFxVertBuffer?.(),
          fxVertCount: s.fxVertCount || 0,
          env: skyEnv,
          focusPos: pose.focusPos,
          lightDir: surfLightDir,
          ambientTempK: skyData.climate.surfaceTempK,
          eclipseFactor: skyData.climate.eclipseFactor,
          auroraStrength: surfaceAuroraStrength,
          observerLatRad: (surfLatDeg * Math.PI) / 180.0,
          dynamoMicroT: liveDipoleUt,
          hotLight: surfHotLight
        },
        particleClouds: surfaceClouds,
        stereoSbs: false,
        xrEyeTarget: xrEyeView,
        xrPanel: xrEyeView?.xrPanel || null,
        post: {
          bhUv: [0.5, 0.5],
          bhStrength: 0,
          warpAmount: 0,
          flashAmount: Math.max(bigBangFlash, amFlash * 0.55),
          crtEnabled: retroCrt,
          pixelSize,
          timeSec: nowMs * 0.001
        }
      };

      if (!xrEyeView && xrBridge.isStereoPreview) {
        // True ±IPD Stereoscopic Side-by-Side Surface Rendering (replaces monoscopic double-blit!)
        const halfW = Math.max(1, Math.floor(canvas.width * 0.5));
        const eyePair = buildStereoSbsEyePair({
          eye: camEye,
          right: camRight,
          up: camUp,
          forward: camFwd,
          fovYRad: fovRad,
          aspect: Math.max(0.25, halfW / Math.max(1, canvas.height)),
          ipdM: 0.14,
          near: 0.25,
          reversedZ: true
        });
        for (let ei = 0; ei < 2; ei += 1) {
          const vpX = ei === 0 ? 0 : halfW;
          const vpW = ei === 0 ? halfW : (canvas.width - halfW);
          renderer.renderFrame({
            ...surfaceRenderPayload,
            camera: { ...camera, pos: eyePair[ei].eye, right: eyePair[ei].right, up: eyePair[ei].up, fwd: eyePair[ei].forward, viewProj: eyePair[ei].vp },
            xrEyeTarget: { viewport: { x: vpX, y: 0, width: vpW, height: canvas.height }, preserve: ei > 0 }
          });
        }
      } else {
        renderer.renderFrame(surfaceRenderPayload);
      }
      if (reticleCtx) {
        reticleCtx.clearRect(0, 0, lastCssW, lastCssH);
        // Subtle green holographic cockpit crosshair reticle in 1st-person UFO Cockpit View!
        if (s.activeVehicle === 'ufo' && s.cameraMode === 'first-person') {
          const cx = lastCssW * 0.5; const cy = lastCssH * 0.5;
          reticleCtx.save();
          reticleCtx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
          reticleCtx.lineWidth = 1.6;
          reticleCtx.beginPath();
          reticleCtx.arc(cx, cy, 18, 0, Math.PI * 2);
          reticleCtx.moveTo(cx - 28, cy); reticleCtx.lineTo(cx - 10, cy);
          reticleCtx.moveTo(cx + 10, cy); reticleCtx.lineTo(cx + 28, cy);
          reticleCtx.moveTo(cx, cy - 28); reticleCtx.lineTo(cx, cy - 10);
          reticleCtx.moveTo(cx, cy + 10); reticleCtx.lineTo(cx, cy + 28);
          reticleCtx.stroke();
          reticleCtx.restore();
        }
        // Highlight picked live Alien (fauna), Tree (flora), or Fungus directly in 3D surface space!
        if (pickedSurfaceOrganism?.orgRef && !pickedSurfaceOrganism.orgRef.abducted) {
          const wp = getSurfaceOrganismCurvedCenter(pickedSurfaceOrganism.orgRef, s);
          const proj = wp ? projectWorldToScreen(wp, viewProj, lastCssW, lastCssH) : null;
          if (proj?.visible) {
            const r = 18;
            const arm = 7;
            const isFauna = pickedSurfaceOrganism.kingdom === 'fauna';
            const strokeCol = isFauna ? 'rgba(52, 211, 153, 0.96)' : 'rgba(250, 204, 21, 0.96)';
            reticleCtx.save();
            reticleCtx.strokeStyle = strokeCol;
            reticleCtx.lineWidth = 2.0;
            for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
              reticleCtx.beginPath();
              reticleCtx.moveTo(proj.sx + sx * r, proj.sy + sy * (r - arm));
              reticleCtx.lineTo(proj.sx + sx * r, proj.sy + sy * r);
              reticleCtx.lineTo(proj.sx + sx * (r - arm), proj.sy + sy * r);
              reticleCtx.stroke();
            }
            const icon = isFauna ? '🐾' : (pickedSurfaceOrganism.kingdom === 'fungi' ? '🍄' : '🌿');
            const label = `${icon} ${pickedSurfaceOrganism.speciesName}`;
            reticleCtx.font = '700 11px monospace';
            const tw = Math.min(220, reticleCtx.measureText(label).width + 12);
            const lx = Math.max(8, Math.min(lastCssW - tw - 8, proj.sx + r + 8));
            const ly = Math.max(20, Math.min(lastCssH - 12, proj.sy + 4));
            reticleCtx.fillStyle = 'rgba(4, 12, 24, 0.82)';
            reticleCtx.fillRect(lx - 4, ly - 12, tw, 17);
            reticleCtx.fillStyle = isFauna ? '#a7f3d0' : '#fef08a';
            reticleCtx.fillText(label, lx + 2, ly);
            reticleCtx.restore();
          }
        }
      }
      return;
    }

    const camTgtDt = lastFrameMs > 0 ? Math.max(0.001, Math.min(0.10, (nowMs - lastFrameMs) * 0.001)) : 0.016;
    const useCamTargetMote = moteFocusLocked
      && pickedGpuMote
      && pickedGpuMote.level === currentLevel
      && pickedGpuMote.worldPos
      && pickedGpuMote.kind !== 'cosmo-web'
      && pickedGpuMote.kind !== 'galaxy-star';
    if (useCamTargetMote) {
      camTarget = smoothAnchorVec3(camTarget, pickedGpuMote.worldPos, camTgtDt, 6.5, false);
    } else {
      camTarget = smoothAnchorVec3(camTarget, [0, 0, 0], camTgtDt, 6.5, false);
    }
    let eye;
    let look;
    if (ufoFlight.mode === 'ufo') {
      const uPose = ufoFlight.getSpaceCameraPose({ cockpit: cosmicCockpitMode });
      eye = uPose.eye;
      look = mat4LookAt(uPose.eye, uPose.target, uPose.up);
    } else {
      const cp = Math.cos(camState.pitch);
      const sp = Math.sin(camState.pitch);
      const cy = Math.cos(camState.yaw);
      const sy = Math.sin(camState.yaw);
      eye = [
        camTarget[0] + camState.dist * cp * sy,
        camTarget[1] + camState.dist * sp,
        camTarget[2] + camState.dist * cp * cy
      ];
      look = mat4LookAt(eye, camTarget, [0, 1, 0]);
    }
    const fovRad = (48 * Math.PI) / 180;
    let spaceEye = eye;
    let spaceRight = look.right;
    let spaceUp = look.up;
    let spaceFwd = look.fwd;
    let viewProj;
    let spaceFovTanHalf = Math.tan(fovRad * 0.5);
    let spaceAspect = aspect;
    let spaceFrustum = null;

    if (xrEyeView && xrEyeView.projectionMatrix && xrEyeView.transform) {
      const xrFrust = extractAsymmetricFrustumFromXrProjection(xrEyeView.projectionMatrix);
      const composed = composeXrRigEyeTransform({
        rigOrigin: xrEyeView.rigOrigin || eye,
        rigQuat: xrEyeView.rigQuat || [0, 0, 0, 1],
        rigScale: xrEyeView.rigScale || 1.0,
        xrEyeView,
        reversedZ: true,
        nearOverride: 0.05
      });
      spaceEye = composed.eye;
      spaceRight = composed.right;
      spaceUp = composed.up;
      spaceFwd = composed.forward;
      viewProj = composed.vp;
      spaceFrustum = composed.frustum;
      spaceFovTanHalf = Math.max(0.1, 0.5 * (xrFrust.tanTop - xrFrust.tanBottom));
      spaceAspect = xrFrust.aspect;
    } else {
      const proj = mat4PerspectiveWebGpu(fovRad, aspect, 0.05, 520.0);
      viewProj = mat4Mul(proj, look.mat);
    }
    lastViewProj = viewProj;

    const camera = {
      viewProj,
      pos: spaceEye,
      right: spaceRight,
      up: spaceUp,
      fwd: spaceFwd,
      aspect: spaceAspect,
      fovTanHalf: spaceFovTanHalf,
      frustum: spaceFrustum,
      timeSec: nowMs * 0.001,
      level: currentLevel,
      log10SpanM: log10ViewSpanM
    };
    lastL4CamMeta = { pos: spaceEye, right: spaceRight, up: spaceUp, fwd: spaceFwd, fovTanHalf: spaceFovTanHalf, aspect: spaceAspect };

    const scenePayload = buildContinuousScenePayload(camera, nowMs * 0.001);
    scenePayload.cosmicMeshes = buildCosmicUfoMeshes(camera, nowMs * 0.001);
    scenePayload.xrLines = xrEyeView ? xrActiveOverlayLines : null;
    scenePayload.emSensor = emSensorState;
    if (!xrEyeView && xrBridge.isStereoPreview) {
      // True parallel off-axis Stereoscopic Side-by-Side VR Preview (zero toe-in vertical parallax!)
      const halfW = Math.max(1, Math.floor(canvas.width * 0.5));
      const eyePair = buildStereoSbsEyePair({
        eye,
        right: look.right,
        up: look.up,
        forward: look.fwd,
        fovYRad: fovRad,
        aspect: Math.max(0.25, halfW / Math.max(1, canvas.height)),
        ipdM: Math.max(0.16, camState.dist * 0.044),
        near: 0.05,
        reversedZ: true
      });
      for (let ei = 0; ei < 2; ei += 1) {
        const vpX = ei === 0 ? 0 : halfW;
        const vpW = ei === 0 ? halfW : (canvas.width - halfW);
        renderer.renderFrame({
          ...scenePayload,
          camera: { ...camera, pos: eyePair[ei].eye, right: eyePair[ei].right, up: eyePair[ei].up, fwd: eyePair[ei].forward, viewProj: eyePair[ei].vp },
          stereoSbs: false,
          xrEyeTarget: { viewport: { x: vpX, y: 0, width: vpW, height: canvas.height }, preserve: ei > 0 }
        });
      }
    } else {
      scenePayload.stereoSbs = false;
      scenePayload.xrEyeTarget = xrEyeView;
      scenePayload.xrPanel = xrEyeView?.xrPanel || null;
      renderer.renderFrame(scenePayload);
    }
    drawReticles(viewProj);
  }

  function frame(nowMs) {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    // Yield desktop rAF render while native WebXR (`XRGPUBinding`) drives headset display cadence!
    if (xrBridge.isNativeXr) return;

    const dtSec = Math.min(0.1, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    fpsAccum += dtSec;
    fpsFrames += 1;
    if (fpsAccum >= 0.45) {
      fpsDisplay = Math.round(fpsFrames / fpsAccum);
      fpsAccum = 0;
      fpsFrames = 0;
    }

    // Poll Standard Xbox / HTML5 Gamepad + Step Global 6-DOF UFO Free-Flight Controller!
    const { gp: padInput, actions: padActions } = ufoFlight.pollGamepads(injectedMockGamepads);
    if (padActions.toggleModePressed) toggleGlobalFlightMode();
    if (padActions.toggleCockpitPressed) toggleCockpitView();
    if (padActions.tractorPressed) {
      spaceTractorOn = !spaceTractorOn;
      physics.setSurfaceTractorBeam(spaceTractorOn);
      syncWeaponControlsUi();
    }
    if (padActions.launchMissilePressed) {
      if (physics.surfaceActive) {
        const lm = physics.launchSurfaceMissile({});
        if (lm && ufoMultiplayer.isConnected) ufoMultiplayer.broadcastMissileLaunch(lm);
      } else {
        launchSpaceMissile();
      }
    }
    if (padActions.levelHorizonPressed) ufoFlight.levelHorizon();
    if (padInput.connected) {
      if (padInput.fire !== spaceWeaponFiring && padInput.fire) setFiringState(true);
      else if (!padInput.fire && spaceWeaponFiring && !pointerDown) {
        // Release fire if triggered by pad (don't fight held X key)
      }
      if (physics.surfaceActive) {
        physics.setSurfaceControls({
          moveX: padInput.strafe,
          moveY: padInput.thrust,
          jump: padInput.ascend > 0.25,
          down: padInput.ascend < -0.25,
          turbo: padInput.warpBoost > 0.35
        });
        if (Math.abs(padInput.yawRate) > 0.02 || Math.abs(padInput.pitchRate) > 0.02) {
          physics.addSurfaceLookDelta(padInput.yawRate * 2.2 * dtSec, -padInput.pitchRate * 1.6 * dtSec);
        }
        if (Math.abs(padInput.chaseZoomDir) > 0.1) {
          physics.adjustSurfaceChaseDistance(Math.pow(2.2, padInput.chaseZoomDir * dtSec));
        }
      } else if (ufoFlight.mode === 'orbit') {
        if (Math.abs(padInput.yawRate) > 0.02 || Math.abs(padInput.pitchRate) > 0.02) {
          camState.yaw += padInput.yawRate * 2.0 * dtSec;
          camState.pitch = Math.max(-1.42, Math.min(1.42, camState.pitch - padInput.pitchRate * 1.5 * dtSec));
        }
        if (Math.abs(padInput.scaleZoomDir) > 0.1 || Math.abs(padInput.thrust) > 0.1) {
          const dl = (padInput.scaleZoomDir * 1.8 - padInput.thrust * 1.4) * dtSec;
          log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, log10ViewSpanM + dl));
          void warmVisibleLevels(log10ViewSpanM);
        }
      }
    }
    if (!physics.surfaceActive && ufoFlight.mode === 'ufo') {
      const uStep = ufoFlight.stepSpace(dtSec, { log10SpanM: log10ViewSpanM, gamepadInput: padInput });
      if (Math.abs(uStep.deltaLog10Scale) > 1e-4) {
        flyTargetLog10 = null;
        log10ViewSpanM = Math.max(LOG10_SPAN_MIN, Math.min(LOG10_SPAN_MAX, log10ViewSpanM + uStep.deltaLog10Scale));
        void warmVisibleLevels(log10ViewSpanM);
      }
    }

    if (cameraAutoSpin && !pointerDown && ufoFlight.mode !== 'ufo') camState.yaw += dtSec * 0.22;
    if (physics.surfaceActive && (Math.abs(joyLookState.nx) > 0.02 || Math.abs(joyLookState.ny) > 0.02)) {
      physics.addSurfaceLookDelta(-joyLookState.nx * 2.1 * dtSec, -joyLookState.ny * 1.4 * dtSec);
    }
    if (bigBangFlash > 0) bigBangFlash = Math.max(0, bigBangFlash - dtSec * 1.45);
    zoomVelocityLog10PerSec = Math.max(0, zoomVelocityLog10PerSec - dtSec * 12.0);

    // Smooth continuous fly-to flight
    if (flyTargetLog10 !== null) {
      const diff = flyTargetLog10 - log10ViewSpanM;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), Math.max(1.2, Math.abs(diff) * 3.4) * dtSec);
      if (step < 0 && (targetFocusActive || moteFocusLocked)) pullTargetFocusOnZoomIn(step);
      log10ViewSpanM += step;
      zoomVelocityLog10PerSec = Math.abs(step) / Math.max(0.001, dtSec);
      if (Math.abs(flyTargetLog10 - log10ViewSpanM) < 0.015) {
        log10ViewSpanM = flyTargetLog10;
        flyTargetLog10 = null;
      }
      void warmVisibleLevels(log10ViewSpanM);
    }

    // Physics-Aware Cinematic 40-OOM Guided Tour!
    if (autopilot && tourState.active && flyTargetLog10 === null) {
      stepTour(dtSec);
    }

    // Update primary level cleanly as `log10ViewSpanM` crosses scale thresholds
    const nextLvl = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
      focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
      focusedBodyIsStar: isFocusedSolarBodyStar(),
      focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
      galaxyBranch: physics.galaxyBranch
    });
    if (nextLvl !== currentLevel) {
      const prevLvl = currentLevel;
      currentLevel = nextLvl;
      pickedGpuMote = null;
      moteFocusLocked = false;
      targetFocusActive = false;
      camTarget = [0, 0, 0];
      camState.dist = 18.0;
      if (prevLvl >= 2 && currentLevel <= 1) {
        // Leaving a star system back to L1 Galaxy / L0 Cosmic Web: unload black holes, exotic sessions, missiles & surface state!
        handleLeaveStarSystem();
      }
      if (currentLevel === 4 && prevLvl !== 4 && !pointerDown) {
        orientCameraToSunlitPhase(physics.focusedSolarBodyIndex);
      }
      if (currentLevel === 3 && prevLvl !== 3 && !userExplicitStellarOverride) {
        // Preserve authentic Pulsar / Magnetar / Black Hole / White Dwarf / Supergiant identity when returning from planet orbit!
        void physics.syncStellarRegimeForStar(null, { initializeNow: true });
      }
      // Inverted First-Principles Approach Trigger: crossing deeper into an unsimulated halo, star, or planet
      // launches its live observable WebGPU simulation right on screen (or hits Root Cache instantaneously)!
      if (nextLvl > prevLvl) {
        if (currentLevel === 1 && prevLvl === 0 && (pendingHaloEnv || !physics.galaxyEngine)) {
          const envGo = pendingHaloEnv || physics.activeGalaxyEnv;
          pendingHaloEnv = null;
          void physics.initGalaxy({ galaxyEnvOverride: envGo, observeLive: true }).then(() => {
            selectDefaultTarget();
            syncScaleChrome();
            syncGenesisHud();
          });
        } else if (currentLevel === 2 && prevLvl <= 1 && physics.galaxyBranch !== 'smbh-core' && !physics.useSolReference && (pendingGalaxyStarSite || (!physics.solarEngine && physics.solarMode !== 'formation'))) {
          const siteGo = pendingGalaxyStarSite || physics.activeStarSite;
          pendingGalaxyStarSite = null;
          void physics.selectCausalStarSite({ ...siteGo, observeLive: true }).then(() => {
            syncKardashevSystemContext();
            selectDefaultTarget();
            syncScaleChrome();
            syncGenesisHud();
          });
        } else if (currentLevel === 4 && prevLvl <= 3 && !physics.surfaceActive) {
          const cat = physics.getActiveSystemCatalog();
          const targetIdx = (!cat[physics.focusedSolarBodyIndex]?.isStar && physics.focusedSolarBodyIndex > 0)
            ? physics.focusedSolarBodyIndex
            : physics.getDefaultPlanetIndex(cat);
          if (targetIdx > 0 && (!physics.planetaryResult || physics.planetaryBodyIndex !== targetIdx)) {
            physics.setFocusedSolarBody(targetIdx);
            void physics.initPlanetaryInterior({ bodyIndex: targetIdx, observeLive: true }).then(() => {
              orientCameraToSunlitPhase(targetIdx);
              selectDefaultTarget();
              syncScaleChrome();
              syncGenesisHud();
            });
          }
        }
      }
      selectDefaultTarget();
      syncScaleChrome();
      void warmVisibleLevels(log10ViewSpanM, { observeLive: nextLvl > prevLvl });
    }

    if (running) {
      const effectiveTimeScale = ufoMultiplayer.timescaleLocked ? 1.0 : timeScale;
      simElapsedSec += dtSec * effectiveTimeScale;
      void physics.stepActiveRegimes(currentLevel, log10ViewSpanM, effectiveTimeScale);
      kardashev.step(dtSec);

      // Drain harvested surface elements & multiplayer UFO-vs-UFO shield hits!
      if (physics.surfaceActive) {
        const ev = physics.drainSurfaceEvents();
        kardashev.addHarvest(ev.harvested);
        for (const h of ev.peerHits) {
          ufoMultiplayer.sendWeaponHit(h.targetPeerId, h);
        }
        if (Array.isArray(ev.abductions) && ev.abductions.length > 0) {
          for (const specRec of ev.abductions) abductedSpecimens.push(specRec);
          renderCargoInventory();
          syncSurfaceHud();
        }
        const cat = physics.getActiveSystemCatalog();
        const bId = physics.surfaceBodySpec?.id || cat[physics.planetaryBodyIndex]?.id || 'earth';
        const sysKeySurf = getActiveSystemKey();
        const remotePeers = ufoMultiplayer.getRemotePeersForContext({ level: 4, systemKey: sysKeySurf, bodyId: bId, surfaceActive: true });
        physics.setSurfaceExternalEntities({
          remoteUfos: remotePeers,
          probes: kardashev.state.probes.filter((pr) => (pr.systemKey || 'sol') === sysKeySurf),
          shieldFlash: kardashev.state.shieldFlash
        });
        // Step deployed Workshop machines live on this planet's real gravity, terrain, temperature, wind & weapons!
        if (physics.surfaceSession && deployedMachines.count > 0) {
          const telNow = physics.surfaceTelemetry;
          const tractorTgt = telNow?.tractorActive && Array.isArray(telNow?.ufoPos)
            ? [telNow.ufoPos[0], Math.max(1.5, telNow.ufoPos[1] - 8), telNow.ufoPos[2]]
            : null;
          const beamHit = telNow?.activeBeam?.target || null;
          deployedMachines.stepSurfaceMachines(dtSec, {
            systemKey: sysKeySurf,
            bodyId: bId,
            surfaceSession: physics.surfaceSession,
            climate: physics.surfaceClimate,
            tractorTarget: tractorTgt,
            laserHitPos: beamHit,
            laserPowerW: spaceWeaponFiring ? spacePowerW : 0
          });
        }
        // Check if sustained high-power surface antimatter/weapons exceeded the body's binding energy!
        if (physics.surfaceTelemetry?.shatterTriggered && !shatterTransitionInFlight) {
          const sSpec = physics.surfaceBodySpec || cat[physics.planetaryBodyIndex];
          void triggerShatterFromUi(sSpec, 1.85);
        }
      } else if (currentLevel === 2 || currentLevel === 4) {
        // Step Orbital Space Missiles + Space EM Laser / Antimatter / Tractor Beam harvesting & Catastrophic Shatter!
        for (let si = spaceMissiles.length - 1; si >= 0; si -= 1) {
          const sm = spaceMissiles[si];
          if (!sm.alive) { spaceMissiles.splice(si, 1); continue; }
          sm.age += dtSec;
          sm.pos[0] += sm.vel[0] * dtSec;
          sm.pos[1] += sm.vel[1] * dtSec;
          sm.pos[2] += sm.vel[2] * dtSec;
          const dT = Math.hypot(sm.target[0] - sm.pos[0], sm.target[1] - sm.pos[1], sm.target[2] - sm.pos[2]);
          if (dT < 1.2 || sm.age > 2.2) {
            sm.alive = false;
            const tSpec = sm.targetSpec;
            const oreMul = tSpec?.isMetallicAsteroid ? 4.5 : (tSpec?.isComet ? 3.2 : 1.5);
            kardashev.addHarvest({
              silicates: 28 * oreMul,
              metals: 22 * oreMul,
              volatiles: (tSpec?.isComet ? 42 : 14) * oreMul,
              exotics: 2.0
            });
            const uBind = computeBodyBindingEnergyJ(tSpec);
            const prevE = spaceBodyEnergyMap.get(sm.targetId) || 0;
            const nextE = prevE + Math.max(4.0e12, spacePowerW * 0.25);
            spaceBodyEnergyMap.set(sm.targetId, nextE);
            bigBangFlash = Math.max(bigBangFlash, 0.14);
            if (nextE >= 0.85 * uBind && !shatterTransitionInFlight) {
              void triggerShatterFromUi(tSpec, nextE / Math.max(1, uBind));
            }
          }
        }
        if (spaceWeaponFiring && (spaceWeaponMode === 'laser' || spaceWeaponMode === 'antimatter')) {
          const tgt = resolveSpaceWeaponTarget();
          const tSpec = tgt.spec;
          const oreMul = tSpec?.isMetallicAsteroid ? 4.0 : (tSpec?.isComet ? 3.0 : 1.0);
          const coupledE = spaceWeaponMode === 'antimatter'
            ? evaluateAntimatterAnnihilation({ massRateKgS: computeAntimatterMassRateKgS(Math.max(1e10, spacePowerW)), dt: dtSec }).coupledEnergyJ
            : Math.max(0, spacePowerW * 0.45 * dtSec);
          kardashev.addHarvest({
            silicates: 16 * oreMul * dtSec,
            metals: 14 * oreMul * dtSec,
            volatiles: (tSpec?.isComet ? 28 : 8) * oreMul * dtSec,
            exotics: (spaceWeaponMode === 'antimatter' ? 4.0 : 0.6) * dtSec
          });
          const uBind = computeBodyBindingEnergyJ(tSpec);
          const nextE = (spaceBodyEnergyMap.get(tgt.id) || 0) + coupledE;
          spaceBodyEnergyMap.set(tgt.id, nextE);
          if (nextE >= 0.85 * uBind && !shatterTransitionInFlight) {
            void triggerShatterFromUi(tSpec, nextE / Math.max(1, uBind));
          }
        }
        if (spaceTractorOn) {
          const tgt = resolveSpaceWeaponTarget();
          const tSpec = tgt.spec;
          const oreMul = tSpec?.isMetallicAsteroid ? 3.5 : (tSpec?.isComet ? 2.8 : 1.0);
          kardashev.addHarvest({
            silicates: 18 * oreMul * dtSec,
            metals: 15 * oreMul * dtSec,
            volatiles: (tSpec?.isComet ? 24 : 10) * oreMul * dtSec,
            exotics: 0.4 * dtSec
          });
        }
      }

      if (ufoMultiplayer.isConnected) {
        broadcastCurrentMultiplayerState(false);
      }
    }

    moteTrackAccum += dtSec;
    if (moteTrackAccum >= 0.032 && pickedGpuMote && pickedGpuMote.level === currentLevel) {
      moteTrackAccum = 0;
      void refreshTrackedPickedMote();
    }

    const isStaticScale = (currentLevel === 6)
      && !pointerDown && !cameraAutoSpin && flyTargetLog10 === null && !autopilot && bigBangFlash <= 0;
    if (!isStaticScale || (nowMs - lastStaticRenderMs) >= 120) {
      lastStaticRenderMs = nowMs;
      renderNow(nowMs);
    }

    hudTickAccum += dtSec;
    if (hudTickAccum >= 0.18) {
      hudTickAccum = 0;
      if (fpsBadge) fpsBadge.textContent = `${fpsDisplay} FPS · WebGPU`;
      if (physics.surfaceActive) syncSurfaceHud();
      syncGenesisHud();
      syncFlightConsoleUi();
      syncWeaponControlsUi();
      updateInspectorCard();
      updatePeerStatusUi();
    }
  }

  // ---- Initial Boot + Seedable URL Share-Link Hydration ----
  warpOverlay?.classList.remove('active');
  if (shareParams.epoch) {
    await physics.setCosmicEpoch(shareParams.epoch);
    syncEpochChrome();
  }
  if (shareParams.useSol !== null) {
    await physics.setUseSolReference(shareParams.useSol);
  }
  if (requestedStarSpanWithoutBody && !shareParams.bodyId) {
    physics.setFocusedSolarBody(0);
    const catBootStar = physics.getActiveSystemCatalog();
    await physics.syncStellarRegimeForStar(catBootStar[0] || null, { initializeNow: true });
    currentLevel = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
      focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
      focusedBodyIsStar: isFocusedSolarBodyStar(),
      focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
      galaxyBranch: physics.galaxyBranch
    });
  }
  await warmVisibleLevels(log10ViewSpanM);
  if (shareParams.bodyId) {
    physics.setFocusedSolarBody(shareParams.bodyId);
    const catBoot = physics.getActiveSystemCatalog();
    // If URL explicitly targeted a star (`sun` or `star-N`) that isn't in a single-star causal catalog, fall back to primary star `0`!
    const wantsStar = shareParams.bodyId === 'sun' || String(shareParams.bodyId).startsWith('star-');
    if (wantsStar && !(catBoot[physics.focusedSolarBodyIndex]?.isStar || physics.focusedSolarBodyIndex === 0)) {
      physics.setFocusedSolarBody(0);
    }
    const bSpec = catBoot[physics.focusedSolarBodyIndex];
    if (bSpec?.isStar || physics.focusedSolarBodyIndex === 0) {
      await physics.syncStellarRegimeForStar(bSpec, { initializeNow: true });
    }
    currentLevel = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
      focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
      focusedBodyIsStar: isFocusedSolarBodyStar(),
      focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
      galaxyBranch: physics.galaxyBranch
    });
    await warmVisibleLevels(log10ViewSpanM);
  }
  if (shareParams.roomId) {
    ufoMultiplayer.connect({ room: shareParams.roomId, relay: shareParams.relayUrl || '' });
    syncMultiplayerChrome();
  }
  if (shareParams.surfaceActive) {
    const ck = shareParams.pos ? {
      activeVehicle: 'ufo',
      ufoPos: shareParams.pos,
      ufoYaw: shareParams.yaw ?? 0.35,
      cameraMode: shareParams.cockpit ? 'first-person' : 'chase'
    } : null;
    await enterSurfaceViewUi({ bodyIndex: shareParams.bodyId || physics.planetaryBodyIndex, restoreCheckpoint: ck });
  }
  selectDefaultTarget();
  syncScaleChrome();
  syncFlightConsoleUi();
  syncWeaponControlsUi();
  syncMultiplayerChrome();

  const urlPeerRelay = urlParams.get('peerRelay');
  if (urlPeerRelay) {
    if (peerUrlInput) peerUrlInput.value = urlPeerRelay;
    const role = urlParams.get('peerRole') || 'requester';
    if (peerRoleSelect) peerRoleSelect.value = role;
    await physics.connectPeerMesh({
      relayUrl: urlPeerRelay,
      roomId: urlParams.get('peerRoom') || 'ulg-universes-mesh-v1',
      role,
      rtcIceServers: urlPeerIceCfg.iceServers,
      iceTransportPolicy: peerIcePolicySelect?.value || urlPeerIceCfg.iceTransportPolicy
    });
    updatePeerStatusUi();
  }
  updateInspectorCard();
  if (bootAutopilotRequested) {
    startTour(0);
  }
  const handleUnload = () => {
    ufoMultiplayer.disconnect();
    void physics.disconnectPeerMesh();
  };
  window.addEventListener('pagehide', handleUnload);
  window.addEventListener('beforeunload', handleUnload);
  rafId = requestAnimationFrame(frame);

  return Object.freeze({
    getState() {
      const sc = UNIVERSES_SCALES[currentLevel];
      const cosmoSt = physics.cosmoSession?.getState?.() || null;
      const sunSpec = REAL_SOLAR_SYSTEM_CATALOG[0];
      const earthSpec = REAL_SOLAR_SYSTEM_CATALOG[3];
      const jupSpec = REAL_SOLAR_SYSTEM_CATALOG[6];
      const c0 = physics.solarConservation0;
      const c1 = physics.solarConservation;
      return {
        ready: true,
        continuousZoom: true,
        level: currentLevel,
        scaleId: sc.id,
        scaleName: sc.name,
        log10ViewSpanM,
        physicalSpanLabel: formatPhysicalSpan(log10ViewSpanM),
        solarReferenceFrame: lastWorldScaleInfo.solarReferenceFrame || physics.getSolarReferenceOriginAu(log10ViewSpanM).frameMode,
        selectedLandingSite,
        surfaceLandingSite: physics.surfaceLandingSite,
        gasGiantSkyTransmittance: lastGasGiantSkyTransmittance,
        abductedSpecimens: [...abductedSpecimens],
        collectedMaterialSamples: [...collectedMaterialSamples],
        cargoOpen: Boolean(cargoDrawer?.classList.contains('open')),
        totalSpanOom: Number((LOG10_SPAN_MAX - LOG10_SPAN_MIN).toFixed(1)),
        gpuBackend: 'webgpu',
        cameraAutoSpin,
        running,
        autopilot,
        tour: getTourSnapshot(),
        retroCrt,
        lensingEnabled,
        qualityId: physics.quality.id,
        seed: physics.seed,
        gpuErrorCount: gpuErrorBucket.length,
        gpuErrors: [...gpuErrorBucket],
        scientificValidation: false,
        // Live metrics across all 8 real WebGPU engines + 15-node Universal Law Graph
        cosmicEpochId: physics.cosmicEpochId,
        cosmicEpochRedshiftZ: physics.cosmicEpoch?.redshiftZ ?? 0,
        cosmoMode: physics.cosmoMode,
        cosmoBaryonSteps: physics.cosmoBaryonSession?.stepIndex ?? 0,
        cosmoBaryonIonFrac: physics.cosmoBaryonTelemetry?.meanIonizedFraction ?? null,
        cosmoBaryonXray: physics.cosmoBaryonTelemetry?.meanXrayEmissivity ?? null,
        cosmoBaryonKappa: physics.cosmoBaryonTelemetry?.maxLensingKappa ?? null,
        cosmicWebSteps: cosmoSt?.stepIndex ?? 0,
        scaleFactorA: cosmoSt?.aScale ?? null,
        redshiftZ: cosmoSt?.redshiftZ ?? null,
        submitsPerStep: physics.cosmoTelemetry?.submitsPerStep ?? cosmoSt?.submitsPerStep ?? null,
        sigmaDensity: physics.cosmoTelemetry?.sigmaDensity ?? null,
        powerSpectrumPk: physics.cosmoTelemetry?.powerSpectrumPk ?? null,
        galacticSteps: physics.galaxyEngine?.stepIndex ?? 0,
        galaxyPreset: physics.galaxyPreset,
        galacticBodyCount: physics.galaxyEngine?.count ?? 0,
        galacticGravityMode: physics.galaxyEngine?.gravityMode ?? null,
        galacticDynamoMagEnergy: physics.galacticDynamoTelemetry?.magneticEnergy ?? null,
        galacticDynamoStreamlineFloats: physics.galacticDynamoStreamlines?.length ?? 0,
        galacticB0: physics.galacticB0,
        galaxyBranch: physics.galaxyBranch,
        planetarySteps: physics.solarEngine?.stepIndex ?? 0,
        solarSimTimeYr: physics.solarEngine?.simTimeYr ?? 0,
        solarTotalBodies: physics.solarEngine?.totalCount ?? 0,
        focusedSolarBody: physics.getActiveSystemCatalog()[physics.focusedSolarBodyIndex]?.id ?? 'star-0',
        useSolReference: physics.useSolReference,
        causalSystemName: physics.useSolReference ? 'Sol Reference' : (physics.activeCausalSystem?.systemName ?? null),
        causalArchitecture: physics.useSolReference ? 'single' : (physics.activeCausalSystem?.architecture ?? 'single'),
        causalStarCount: physics.useSolReference ? 1 : (physics.activeCausalSystem?.starCount ?? 1),
        causalPlanetCount: physics.useSolReference ? 8 : (physics.activeCausalSystem?.planetCount ?? 0),
        causalHasEarthLike: physics.useSolReference ? true : Boolean(physics.activeCausalSystem?.hasEarthLike),
        causalFeH: physics.useSolReference ? 0.0 : (physics.activeCausalSystem?.starSystem?.nebulaEnv?.feH ?? 0),
        causalCToO: physics.useSolReference ? 0.55 : (physics.activeCausalSystem?.starSystem?.nebulaEnv?.cToO ?? 0.55),
        earthToSunRadiusRatio: earthSpec.radiusKm / sunSpec.radiusKm,
        jupiterToSunRadiusRatio: jupSpec.radiusKm / sunSpec.radiusKm,
        solarRelEnergyDrift: c0 && c1 ? Math.abs(c1.totalEnergy - c0.totalEnergy) / Math.max(1e-12, Math.abs(c0.totalEnergy)) : null,
        solarRelMomentumError: c1?.relMomentumError ?? null,
        stellarSteps: physics.stellarEngine?.stepIndex ?? 0,
        stellarSolver: physics.stellarEngine?.solver ?? (physics.stellarEngine ? 'self-gravitating-hydro' : null),
        stellarSpatialAuthority: physics.stellarEngine?.spatialAuthority ?? null,
        stellarGeneration: physics.stellarTelemetry?.generation ?? physics.stellarEngine?.generation ?? null,
        stellarGenerationLabel: physics.stellarTelemetry?.generationLabel ?? physics.stellarEngine?.generationLabel ?? null,
        stellarDominantChannel: physics.stellarTelemetry?.dominantChannel ?? null,
        stellarFusedXCNO: physics.stellarTelemetry?.meanXCNO ?? null,
        stellarFusedXAlphaFe: physics.stellarTelemetry?.meanXAlphaFe ?? null,
        stellarSynthesizedDeltaZ: physics.stellarTelemetry?.synthesizedMetalsDelta ?? null,
        stellarGridN: physics.stellarEngine?.gridN ?? null,
        stellarParticleCount: physics.stellarEngine?.count ?? null,
        stellarMode: physics.stellarMode,
        stellarPreset: physics.stellarPreset,
        stellarCoreTempK: physics.stellarTelemetry?.coreTempK ?? null,
        stellarConvectiveRmsVel: physics.stellarTelemetry?.convectiveRmsVel ?? null,
        stellarActiveFusionParcels: physics.stellarTelemetry?.activeFusionParcels ?? null,
        lastSupernovaYields: physics.lastSupernovaYields ?? null,
        qualityMode: physics.qualityMode,
        capabilityProfile: physics.capabilityProfile ? {
          tier: physics.capabilityProfile.tier,
          detectedTier: physics.capabilityProfile.detectedTier,
          mode: physics.capabilityProfile.mode,
          qualityId: physics.capabilityProfile.qualityId,
          cpuCores: physics.capabilityProfile.cpuCores,
          maxStorageMB: physics.capabilityProfile.maxStorageMB,
          summaryLabel: physics.capabilityProfile.summaryLabel,
          workloads: physics.capabilityProfile.workloads
        } : null,
        sphSpatialAuthority: physics.planetaryGenesisSphSession?.spatialAuthority ?? null,
        sphParcelCount: physics.planetaryGenesisSphSession?.parcelCount ?? null,
        sphGridN: physics.planetaryGenesisSphSession?.gridN ?? null,
        sphMapWidth: physics.planetaryGenesisSphSession?.mapWidth ?? null,
        sphMapHeight: physics.planetaryGenesisSphSession?.mapHeight ?? null,
        nebularSpatialAuthority: physics.nebularCoalescenceSession?.spatialAuthority ?? null,
        nebularParcelCount: physics.nebularCoalescenceSession?.parcelCount ?? null,
        cosmoScaleFactorA: physics.cosmoScaleFactorA ?? 1.0,
        cosmoBigBangMode: Boolean(physics.cosmoBigBangMode),
        stellarDynamoMagEnergy: physics.stellarDynamoTelemetry?.magneticEnergy ?? null,
        stellarDynamoStreamlineFloats: physics.stellarDynamoStreamlines?.length ?? 0,
        stellarB0: physics.stellarB0,
        stellarCutaway: physics.stellarCutaway,
        galaxyIcRegimeLabel: physics.galaxyIcRegimeLabel ?? null,
        galaxyCenterOfMass: physics.galaxyCenterOfMass ?? [0, 0, 0],
        solarBarycenterAu: physics.computeSolarBarycenterAu?.() ?? [0, 0, 0],
        nebulaCenterOfMass: physics.nebulaCenterOfMass ?? [0, 0, 0],
        planetaryCoolingHeat: physics.planetaryCoolingHeat ?? 0,
        cosmoObsDiameterMpc: 28500.0,
        cosmoTileMpc: physics.cosmoSession?.boxLengthMpc ?? 1425.0,
        nebularSettleBlend: physics.nebularSettleBlend ?? 0,
        planetaryDynamoMagEnergy: physics.planetaryDynamoTelemetry?.magneticEnergy ?? null,
        planetaryDynamoStreamlineFloats: physics.planetaryDynamoStreamlines?.length ?? 0,
        surfaceAuroraStrength: lastSurfaceAuroraStrength,
        magnetosphereStreamlineFloats: physics.magnetosphereFieldLines?.length ?? 0,
        pickedGpuMote: pickedGpuMote ? { kind: pickedGpuMote.kind, index: pickedGpuMote.index, name: pickedGpuMote.name, subtitle: pickedGpuMote.subtitle } : null,
        moteFocusLocked,
        nebulaMhdSteps: physics.nebulaMhdSession?.stepIndex ?? 0,
        nebulaMhdMagneticEnergy: physics.nebulaMhdTelemetry?.magneticEnergy ?? null,
        nebulaMhdPeakToroidalB: physics.nebulaMhdTelemetry?.peakToroidalB ?? null,
        solarMode: physics.solarMode,
        kerrSpinA: physics.kerrSpinA,
        kerrMaxGamma: (currentLevel === 3 && physics.stellarMode === 'black-hole')
          ? (physics.stellarBhJetTelemetry?.maxLorentzGamma ?? null)
          : (physics.kerrJetTelemetry?.maxLorentzGamma ?? null),
        kerrActiveJets: (currentLevel === 3 && physics.stellarMode === 'black-hole')
          ? (physics.stellarBhJetTelemetry?.activeJetParcels ?? 0)
          : (physics.kerrJetTelemetry?.activeJetParcels ?? 0),
        relBinaryMerged: physics.relBinaryTelemetry?.merged ?? false,
        relBinaryRemnant: physics.relBinaryTelemetry?.remnantType ?? null,
        relBinaryGwStrain: physics.relBinaryTelemetry?.gwStrainPlus ?? null,
        magnetarFlares: physics.magnetosphereTelemetry?.flareCount ?? 0,
        magnetarBeamFlux: physics.magnetosphereTelemetry?.beamFluxProxy ?? 0,
        tovCount: physics.tovCurve?.length ?? 0,
        tidalRupturedFrac: physics.tidalRocheTelemetry?.rupturedFraction ?? null,
        protoplanetarySteps: physics.protoplanetarySession?.stepIndex ?? 0,
        protoplanetaryAccreted: physics.protoplanetaryTelemetry?.accretedPebbles ?? null,
        nebularCoalescenceSteps: physics.nebularCoalescenceSession?.stepIndex ?? 0,
        activeGenesisStage: physics.activeGenesisStage ?? null,
        lastGenesisEvent: physics.lastGenesisEvent ?? null,
        planetaryGenesisLiveForm: physics.planetaryGenesisLiveForm,
        planetaryMode: physics.planetaryMode,
        planetaryInteriorValid: Boolean(physics.planetaryResult?.valid),
        planetaryMoiFactor: physics.planetaryResult?.moiFactor ?? null,
        planetaryCutaway: physics.planetaryCutaway,
        planetaryAtmoActive: Boolean(physics.planetaryAtmoSession),
        planetaryAtmoSteps: physics.planetaryAtmoSession?.stepIndex ?? 0,
        planetaryLightningCells: physics.planetaryAtmoSession ? (physics.planetaryAtmoTelemetry?.activeLightningCells ?? 0) : 0,
        planetaryPeakElectricVPerM: physics.planetaryAtmoSession ? (physics.planetaryAtmoTelemetry?.peakElectricFieldVPerM ?? 0) : 0,
        surfaceActive: physics.surfaceActive,
        surfaceVehicle: physics.surfaceSession?.activeVehicle ?? null,
        surfaceCameraMode: physics.surfaceSession?.cameraMode ?? null,
        surfaceGravityMS2: physics.surfaceSession?.env?.gravityMS2 ?? null,
        surfaceAtmoDensityKgM3: physics.surfaceSession?.env?.rhoAtmKgM3 ?? null,
        surfaceDroneFlightCapable: physics.surfaceSession?.env?.droneFlightCapable ?? null,
        surfaceDroneMaxAeroLiftN: physics.surfaceSession?.env?.maxAeroLiftN ?? null,
        surfaceTelemetry: physics.surfaceTelemetry ?? null,
        surfaceLocalSample: physics.surfaceSession?.getLocalSample?.() ?? null,
        surfaceClimate: physics.surfaceClimate ?? null,
        surfaceSkyBodyCount: lastSurfaceSkyCount,
        surfaceTimeWarp: physics.surfaceTimeWarp ?? 1,
        surfaceSimSec: physics.surfaceSimSec ?? 0,
        surfaceXenobiology: physics.surfaceSession?.xenobiology ?? null,
        emSensor: { ...emSensorState },
        flightState: ufoFlight.getState(log10ViewSpanM, physics.surfaceActive),
        starIllumination: lastStarIllumination,
        orbitalRemoteSensing: lastOrbitalRemoteSensing,
        commandDeckTab: activeDeckTab,
        hasSavedSurfaceCheckpoint: Boolean(savedSurfaceCheckpoint),
        savedSurfaceWorld: savedSurfaceCheckpoint?.worldName ?? null,
        activeSampledMaterial: physics.activeSampledMaterial ?? null,
        cosmicCockpitMode,
        xrState: xrBridge.getState(),
        ufoMultiplayer: ufoMultiplayer.getStatus(),
        timescaleLocked: ufoMultiplayer.timescaleLocked,
        kardashev: {
          index: kardashev.state.kardashevIndex,
          harvestedPowerW: kardashev.state.harvestedPowerW,
          maxPowerW: kardashev.state.maxPowerW,
          probeCount: kardashev.state.probes.length,
          totalProbeCount: kardashev.state.totalProbeCount,
          dysonTau: kardashev.state.dysonTau,
          dysonCoveringFrac: kardashev.state.dysonCoveringFrac,
          colonyLinksCount: kardashev.state.colonyLinks.length,
          systemCount: kardashev.state.systems.size,
          reactorTier: kardashev.state.reactorTier,
          shieldHp: kardashev.state.shieldHp,
          silicatesKg: kardashev.state.silicatesKg,
          metalsKg: kardashev.state.metalsKg,
          volatilesKg: kardashev.state.volatilesKg
        },
        schroederAtlas: physics.syncSchroederScaleChart?.(currentLevel, log10ViewSpanM) ?? null,
        activeUniversalLaws: physics.getActiveUniversalLaws?.(currentLevel, log10ViewSpanM) ?? null,
        lawGraphContracts: physics.lawGraphValidation ?? null,
        shatteredBodies: physics.getShatteredBodyIds(),
        spaceMissileCount: spaceMissiles.length,
        surfaceCraterTileKey: physics.surfaceCraterTileKey ?? null,
        surfaceCraterReplayCount: physics.surfaceTelemetry?.craterReplayCount ?? 0,
        boulderSkinGpuActive: Boolean(physics.surfaceTelemetry?.boulderSkinGpuActive),
        weaponState: {
          mode: spaceWeaponMode,
          log10WavelengthM: spaceLambdaLog10,
          powerW: spacePowerW,
          firing: spaceWeaponFiring,
          tractorOn: spaceTractorOn
        },
        scaleTimeDilation: physics.computeScaleAdaptiveTimeDilation(log10ViewSpanM, {
          surfaceActive: physics.surfaceActive,
          userTimeScale: timeScale
        }),
        parentBackdropActive: Boolean(
          (currentLevel === 1 && physics.cosmoSession)
          || ((currentLevel === 2 || currentLevel === 3 || currentLevel === 4) && physics.galaxyEngine)
          || (currentLevel === 6 && physics.mdSession)
          || (currentLevel === 7 && physics.orbitalCloud)
        ),
        activeUniversalLaws: physics.getActiveUniversalLaws(currentLevel, log10ViewSpanM).active.map((l) => l.id),
        mdSteps: physics.mdTelemetry?.totalSteps ?? 0,
        mdAtomCount: physics.mdSession?.atomCount ?? 0,
        mdGravity: physics.mdGravity,
        mdElementZ: physics.mdElementZ,
        quantumZ: physics.quantumZ,
        quantumRelativistic: physics.quantumRelativistic,
        orbitalPointCount: physics.orbitalCloud?.pointCount ?? 0,
        nuclearZ: physics.nuclearZ,
        nuclearA: physics.nuclearA,
        nuclearBindingPerNucleonMeV: physics.nuclearResult?.bindingPerNucleonMeV ?? null,
        tdseSteps: physics.tdseTelemetry?.stepCount ?? 0,
        selectedTarget: getSelectedTarget()?.id ?? null,
        activeSystemKey: getActiveSystemKey(),
        hasActiveBlackHoleSession: Boolean(physics.kerrJetSession || physics.stellarBhJetSession || physics.relBinarySession || physics.smbhBodies),
        visibleProbesInScene: (currentLevel >= 2 && currentLevel <= 4)
          ? kardashev.state.probes.filter((pr) => (pr.systemKey || 'sol') === getActiveSystemKey()).length
          : 0,
        peerMeshState: physics.getPeerMeshState()
      };
    },
    async setLog10Span(val) {
      flyTargetLog10 = null;
      if (physics.surfaceActive) exitSurfaceViewUi();
      const prevL = currentLevel;
      log10ViewSpanM = mapLog10ScaleToInitialSpan(val);
      currentLevel = resolvePrimaryLevelFromSpan(log10ViewSpanM, {
        focusedSolarBodyIndex: physics.focusedSolarBodyIndex,
        focusedBodyIsStar: isFocusedSolarBodyStar(),
        focusedBodyRadiusKm: getFocusedSolarBodySpec()?.radiusKm,
        galaxyBranch: physics.galaxyBranch
      });
      if (currentLevel !== prevL) {
        pickedGpuMote = null;
        moteFocusLocked = false;
        camTarget = [0, 0, 0];
        if (prevL >= 2 && currentLevel <= 1) {
          handleLeaveStarSystem();
        }
      }
      await warmVisibleLevels(log10ViewSpanM);
      selectDefaultTarget();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    flyToLog10Span,
    async setLevel(lvl, { instant = true } = {}) {
      const idx = Math.max(0, Math.min(7, Math.trunc(Number(lvl) || 0)));
      if (physics.surfaceActive) exitSurfaceViewUi();
      const cat = physics.getActiveSystemCatalog();
      if (idx === 3) {
        if (!cat[physics.focusedSolarBodyIndex]?.isStar) {
          physics.setFocusedSolarBody(0);
        }
        if (!userExplicitStellarOverride) {
          await physics.syncStellarRegimeForStar(cat[physics.focusedSolarBodyIndex] || cat[0], { initializeNow: true });
        }
      } else if (idx === 4 && (cat[physics.focusedSolarBodyIndex]?.isStar || physics.focusedSolarBodyIndex === 0)) {
        physics.setFocusedSolarBody(physics.getDefaultPlanetIndex(cat));
      }
      const focusedSpec = getFocusedSolarBodySpec();
      const targetSpan = (idx === 3 || idx === 4) && focusedSpec
        ? idealBodyFramingLog10Span(focusedSpec)
        : UNIVERSES_SCALES[idx].log10SpanM;
      if (instant) {
        const res = await this.setLog10Span(targetSpan);
        if (idx === 4) {
          orientCameraToSunlitPhase(physics.focusedSolarBodyIndex);
          renderNow(performance.now());
        }
        return res;
      }
      flyToLog10Span(targetSpan);
      return this.getState();
    },
    async sampleNewGalacticSector(opts = {}) {
      if (physics.surfaceActive) exitSurfaceViewUi();
      userExplicitStellarOverride = false;
      selectedLandingSite = null;
      spaceMissiles.length = 0;
      await physics.sampleNewGalacticSector(opts);
      syncKardashevSystemContext();
      selectDefaultTarget();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async selectCausalStarSite(opts = {}) {
      if (physics.surfaceActive) exitSurfaceViewUi();
      userExplicitStellarOverride = false;
      selectedLandingSite = null;
      spaceMissiles.length = 0;
      await physics.selectCausalStarSite(opts);
      syncKardashevSystemContext();
      selectDefaultTarget();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setUseSolReference(enabled) {
      if (physics.surfaceActive) exitSurfaceViewUi();
      userExplicitStellarOverride = false;
      selectedLandingSite = null;
      spaceMissiles.length = 0;
      await physics.setUseSolReference(enabled);
      await physics.syncStellarRegimeForStar(null, { initializeNow: currentLevel === 3 });
      syncKardashevSystemContext();
      selectDefaultTarget();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async focusSolarBody(idxOrId) {
      pickedGpuMote = null;
      moteFocusLocked = false;
      camTarget = [0, 0, 0];
      const wasSol = physics.useSolReference;
      physics.setFocusedSolarBody(idxOrId);
      if (physics.useSolReference !== wasSol) {
        await physics.initSolarSystem({ solReference: physics.useSolReference });
        physics.setFocusedSolarBody(idxOrId);
      }
      const cat = physics.getActiveSystemCatalog();
      const safeIdx = Math.max(0, Math.min(cat.length - 1, physics.focusedSolarBodyIndex));
      if (cat[safeIdx]?.isStar || safeIdx === 0) {
        userExplicitStellarOverride = false;
        await physics.syncStellarRegimeForStar(cat[safeIdx], { initializeNow: true });
      } else {
        await physics.initPlanetaryInterior({ bodyIndex: safeIdx });
      }
      if (currentLevel === 4 && !cat[safeIdx]?.isStar && safeIdx > 0) {
        log10ViewSpanM = idealBodyFramingLog10Span(cat[safeIdx]);
        orientCameraToSunlitPhase(safeIdx);
      } else if (currentLevel === 3 && (cat[safeIdx]?.isStar || safeIdx === 0)) {
        log10ViewSpanM = idealBodyFramingLog10Span(cat[safeIdx]);
      }
      selectDefaultTarget();
      syncScaleChrome();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setCosmicEpoch(presetIdOrObj, opts = {}) {
      await physics.setCosmicEpoch(presetIdOrObj, opts);
      syncEpochChrome();
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setCosmoMode(mode) {
      await physics.setCosmoMode(mode);
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setGalaxyPreset(preset) {
      await physics.initGalaxy({ preset });
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setSolarMode(mode) {
      await physics.setSolarMode(mode);
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setKerrSpinA(val) {
      await physics.setKerrSpinA(val);
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setStellarMode(mode) {
      userExplicitStellarOverride = true;
      await physics.setStellarMode(mode);
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setStellarPreset(preset) {
      userExplicitStellarOverride = true;
      await physics.setStellarMode('fusion');
      await physics.initStellarCore({ preset });
      pickedGpuMote = null;
      moteFocusLocked = false;
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async detonateCoreSeedNextGeneration() {
      userExplicitStellarOverride = false;
      const res = await physics.detonateCoreSeedNextGeneration();
      pickedGpuMote = null;
      moteFocusLocked = false;
      selectDefaultTarget();
      syncGenesisHud();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return { ...res, state: this.getState() };
    },
    setFlightMode(mode = 'ufo') {
      setGlobalFlightMode(mode);
      return this.getState();
    },
    toggleFlightMode() {
      toggleGlobalFlightMode();
      return this.getState();
    },
    orientCameraTowardHostStar(bodyIdx = physics.focusedSolarBodyIndex) {
      if (!physics.solarEngine || bodyIdx <= 0) return false;
      const fSt = physics.solarEngine.getMassiveBodyState64(bodyIdx);
      const sSt = physics.solarEngine.getMassiveBodyState64(0);
      const dx = sSt.posAu[0] - fSt.posAu[0];
      const dz = sSt.posAu[2] - fSt.posAu[2];
      const sunYaw = Math.atan2(dx, dz);
      // Place camera slightly off the anti-solar axis so BOTH the crescent planet AND its host star/pulsar/black hole are visibly framed together!
      camState.yaw = sunYaw + Math.PI - 0.34;
      camState.pitch = 0.08;
      renderNow(performance.now());
      return true;
    },
    getFlightState() {
      return ufoFlight.getState(log10ViewSpanM, physics.surfaceActive);
    },
    setUfoChaseZoom(mul = 1.0) {
      ufoFlight.setChaseZoom(mul);
      syncFlightConsoleUi();
      renderNow(performance.now());
      return ufoFlight.getState(log10ViewSpanM, physics.surfaceActive);
    },
    rotateUfoLocal(dPitchX = 0, dYawY = 0, dRollZ = 0) {
      ufoFlight.rotateLocal(dPitchX, dYawY, dRollZ);
      syncFlightConsoleUi();
      renderNow(performance.now());
      return ufoFlight.getState(log10ViewSpanM, physics.surfaceActive);
    },
    setUfoKeys(partial = {}) {
      ufoFlight.setKeys(partial);
      return ufoFlight.getState(log10ViewSpanM, physics.surfaceActive);
    },
    stepUfoSpace(dtSec = 0.05) {
      const { gp } = ufoFlight.pollGamepads(injectedMockGamepads);
      const res = ufoFlight.stepSpace(dtSec, { log10SpanM: log10ViewSpanM, gamepadInput: gp });
      syncFlightConsoleUi();
      renderNow(performance.now());
      return res;
    },
    applyMockGamepad(mockPadOrNull = null) {
      injectedMockGamepads = mockPadOrNull ? [mockPadOrNull] : null;
      const poll = ufoFlight.pollGamepads(injectedMockGamepads);
      syncFlightConsoleUi();
      return poll;
    },
    setCommandDeckTab(tabId = 'scan') {
      setCommandDeckTab(tabId);
      renderNow(performance.now());
      return activeDeckTab;
    },
    getOrbitalRemoteSensing() {
      updateInspectorCard();
      return lastOrbitalRemoteSensing;
    },
    getStarIllumination() {
      return lastStarIllumination;
    },
    async setPlanetaryMode(mode) {
      await physics.setPlanetaryMode(mode);
      if (mode === 'cryo-plumes' && currentLevel === 4) {
        log10ViewSpanM = Math.max(log10ViewSpanM, 7.56);
        orientCameraToSunlitPhase(physics.focusedSolarBodyIndex);
        camState.pitch = -0.18;
      }
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    setCameraAngles(yaw, pitch) {
      if (Number.isFinite(Number(yaw))) camState.yaw = Number(yaw);
      if (Number.isFinite(Number(pitch))) camState.pitch = Math.max(-1.42, Math.min(1.42, Number(pitch)));
      renderNow(performance.now());
      return this.getState();
    },
    async setNebulaB0(val) {
      await physics.setNebulaB0(val);
      renderScaleControls();
      renderNow(performance.now());
      return this.getState();
    },
    async setGalacticB0(val) {
      await physics.setGalacticB0(val);
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async setStellarB0(val) {
      await physics.setStellarB0(val);
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async pickAtCanvasFraction(fx = 0.5, fy = 0.5, { preferGpuMote = true } = {}) {
      renderNow(performance.now());
      return pickAnyEntityAt(fx * lastCssW, fy * lastCssH, { preferGpuMote });
    },
    focusPickedMote(opts = { zoomIn: true }) {
      return focusPickedMote(opts);
    },
    getPickedMote() {
      return pickedGpuMote;
    },
    async readGalaxyDiagnostics() {
      if (!physics.galaxyEngine) return null;
      const b = await physics.galaxyEngine.readbackBodies();
      const n = Math.floor(b.length / 8);
      let mSum = 0; let cx = 0; let cy = 0; let cz = 0;
      for (let i = 0; i < n; i += 1) {
        const o = i * 8;
        const m = Math.max(0, b[o + 3] || 0);
        if (m > 0) {
          mSum += m;
          cx += b[o] * m;
          cy += b[o + 1] * m;
          cz += b[o + 2] * m;
        }
      }
      if (mSum > 1e-6) { cx /= mSum; cy /= mSum; cz /= mSum; }
      let visCount = 0; let sumR = 0; let sumR3 = 0; let sumZ2 = 0; let maxR = 0; let escaped = 0;
      for (let i = 1; i < n; i += 1) {
        const o = i * 8;
        if (b[o + 7] < -0.5) continue;
        const dx = b[o] - cx;
        const dy = b[o + 1] - cy;
        const dz = b[o + 2] - cz;
        const r = Math.hypot(dx, dz);
        const r3 = Math.hypot(dx, dy, dz);
        visCount += 1;
        sumR += r;
        sumR3 += r3;
        sumZ2 += dy * dy;
        if (r3 > maxR) maxR = r3;
        if (r3 > 22.0) escaped += 1;
      }
      const smbhDist = Math.hypot(b[0] - cx, b[1] - cy, b[2] - cz);
      return {
        preset: physics.galaxyPreset,
        stepIndex: physics.galaxyEngine.stepIndex,
        visibleStars: visCount,
        meanRadius: sumR / Math.max(1, visCount),
        meanRadius3d: sumR3 / Math.max(1, visCount),
        rmsHeightZ: Math.sqrt(sumZ2 / Math.max(1, visCount)),
        maxRadius: maxR,
        comDist: Math.hypot(cx, cy, cz),
        smbhDist,
        escapedFrac: escaped / Math.max(1, visCount)
      };
    },
    async readStellarDiagnostics() {
      if (!physics.stellarEngine || typeof physics.stellarEngine.readbackBodies !== 'function') return null;
      const b = await physics.stellarEngine.readbackBodies();
      const n = Math.floor(b.length / 16);
      let sumR = 0; let sumV2 = 0; let maxSpd = 0; let boundCount = 0;
      let sumMx = 0; let sumMy = 0; let sumMz = 0; let sumM = 0;
      for (let i = 0; i < n; i += 1) {
        const o = i * 16;
        const m = Math.max(1e-6, b[o + 3] || 1);
        sumMx += b[o] * m;
        sumMy += b[o + 1] * m;
        sumMz += b[o + 2] * m;
        sumM += m;
        const r = Math.hypot(b[o], b[o + 1], b[o + 2]);
        const spd = Math.hypot(b[o + 4], b[o + 5], b[o + 6]);
        sumR += r;
        sumV2 += spd * spd;
        if (spd > maxSpd) maxSpd = spd;
        if (r < 6.5) boundCount += 1;
      }
      const invM = 1.0 / Math.max(1e-6, sumM);
      return {
        stepIndex: physics.stellarEngine.stepIndex,
        count: n,
        meanRadius: sumR / Math.max(1, n),
        comDist: Math.hypot(sumMx * invM, sumMy * invM, sumMz * invM),
        rmsSpeed: Math.sqrt(sumV2 / Math.max(1, n)),
        maxSpeed: maxSpd,
        boundFrac: boundCount / Math.max(1, n),
        coreTempK: physics.stellarTelemetry?.coreTempK ?? null
      };
    },
    setPlanetaryTriboelectric(enabled) {
      physics.setPlanetaryTriboelectric(enabled);
      renderScaleControls();
      return this.getState();
    },
    getActiveUniversalLaws() {
      return physics.getActiveUniversalLaws(currentLevel, log10ViewSpanM);
    },
    async setGalaxyBranch(branch) {
      physics.setGalaxyBranch(branch, branch === 'smbh-core' ? [0, 0, 0] : [4.8, 0.04, 2.1]);
      await warmVisibleLevels(log10ViewSpanM);
      syncScaleChrome();
      return this.getState();
    },
    setPlanetaryCutaway(enabled) {
      physics.setPlanetaryCutaway(enabled);
      renderNow(performance.now());
    },
    setStellarCutaway(enabled) {
      physics.setStellarCutaway(enabled);
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    async enterSurfaceView(opts = {}) {
      await enterSurfaceViewUi(opts);
      return this.getState();
    },
    exitSurfaceView() {
      exitSurfaceViewUi();
      return this.getState();
    },
    async sampleSurfaceAndDiveToLattice() {
      const sample = await sampleLocalSurfaceAndDiveToLattice();
      return { sample, state: this.getState() };
    },
    async returnToSavedSurface() {
      await returnToSavedSurface();
      return this.getState();
    },
    async inspectSampledCompound(compoundIndex = 0) {
      const comp = typeof compoundIndex === 'object'
        ? compoundIndex
        : physics.activeSampledMaterial?.compounds?.[compoundIndex];
      await inspectSampledCompound(comp);
      return this.getState();
    },
    async inspectSampledElement(Z, opts = {}) {
      await inspectSampledElement(Z, opts);
      return this.getState();
    },
    setSurfaceVehicle(mode) {
      physics.setSurfaceVehicle(mode);
      syncSurfaceHud();
      renderNow(performance.now());
      return this.getState();
    },
    setSurfaceUfoAltitudeKm(altKm) {
      physics.setSurfaceUfoAltitudeKm(altKm);
      syncSurfaceHud();
      renderNow(performance.now());
      return this.getState();
    },
    setSurfaceCameraMode(mode) {
      physics.setSurfaceCameraMode(mode);
      syncSurfaceHud();
      syncWeaponControlsUi();
      renderNow(performance.now());
      return this.getState();
    },
    toggleCockpit() {
      toggleCockpitView();
      return this.getState();
    },
    async toggleXr() {
      await xrBridge.toggleXr(onUniversesXrFrame);
      renderNow(performance.now());
      return this.getState();
    },
    setTractorBeam(on) {
      spaceTractorOn = Boolean(on);
      physics.setSurfaceTractorBeam(spaceTractorOn);
      syncWeaponControlsUi();
      renderNow(performance.now());
      return this.getState();
    },
    setWeaponConfig(cfg = {}) {
      if (cfg.mode) spaceWeaponMode = cfg.mode;
      if (Number.isFinite(Number(cfg.log10WavelengthM))) spaceLambdaLog10 = Number(cfg.log10WavelengthM);
      if (Number.isFinite(Number(cfg.powerW))) spacePowerW = Number(cfg.powerW);
      physics.setSurfaceWeaponConfig({
        mode: spaceWeaponMode,
        log10WavelengthM: spaceLambdaLog10,
        powerW: spacePowerW,
        maxPowerW: cfg.maxPowerW ?? kardashev.state.maxPowerW
      });
      syncWeaponControlsUi();
      return this.getState();
    },
    setWeaponFire(opts = {}) {
      spaceWeaponFiring = Boolean(opts.firing);
      physics.setSurfaceWeaponFire(opts);
      syncWeaponControlsUi();
      return this.getState();
    },
    launchMissile(opts = {}) {
      if (physics.surfaceActive) {
        const m = physics.launchSurfaceMissile(opts);
        if (m && ufoMultiplayer.isConnected) ufoMultiplayer.broadcastMissileLaunch(m);
        return m;
      }
      return launchSpaceMissile();
    },
    async flushSurfaceCraters() {
      return physics.flushSurfaceCraters();
    },
    async triggerCatastrophicShatter(bodySpec = null, opts = {}) {
      await triggerShatterFromUi(bodySpec, opts.excessRatio ?? 1.65);
      return this.getState();
    },
    async visitPickedAsteroid() {
      if (pickedGpuMote?.kind === 'solar-asteroid') {
        await enterSurfaceViewUi({ customBodySpec: buildCustomBodySpecFromAsteroidMote(pickedGpuMote) });
      } else {
        await enterSurfaceViewUi({ bodyIndex: physics.focusedSolarBodyIndex });
      }
      return this.getState();
    },
    advanceKardashev(dtSec = 60, steps = 1) {
      const dtArg = Math.max(0.1, Number(dtSec) || 60);
      const stepDt = Math.min(0.5, dtArg);
      const mul = Math.max(1.0, dtArg / stepDt);
      for (let i = 0; i < Math.max(1, Math.trunc(steps)); i += 1) {
        kardashev.step(stepDt, { growthTimeMul: mul });
      }
      syncWeaponControlsUi();
      renderNow(performance.now());
      return this.getState();
    },
    addKardashevHarvest(res = {}) {
      kardashev.addHarvest(res);
      syncWeaponControlsUi();
      return this.getState();
    },
    buildShareUrl: () => buildCurrentShareUrl(),
    joinMultiplayerRoom(roomId = 'ulg-cosmos-public', relayUrl = '', opts = {}) {
      const st = ufoMultiplayer.connect({ room: roomId, relay: relayUrl, ...opts });
      syncMultiplayerChrome();
      return st;
    },
    async warpToPeer(targetPeerId = null) {
      const all = ufoMultiplayer.getAllRemotePeers();
      const peer = targetPeerId ? all.find((p) => p.peerId === targetPeerId) : all[0];
      if (!peer) return null;
      if (typeof peer.useSol === 'boolean' && peer.useSol !== physics.useSolReference) {
        await physics.setUseSolReference(peer.useSol);
      }
      if (peer.surfaceActive) {
        const px = Array.isArray(peer.pos) ? peer.pos[0] + 22 : 22;
        const py = Array.isArray(peer.pos) ? Math.max(22, peer.pos[1]) : 30;
        const pz = Array.isArray(peer.pos) ? peer.pos[2] + 16 : 16;
        await enterSurfaceViewUi({
          bodyIndex: peer.bodyId || 'earth',
          restoreCheckpoint: { activeVehicle: 'ufo', ufoPos: [px, py, pz], ufoYaw: peer.yaw || 0 }
        });
      } else {
        if (physics.surfaceActive) exitSurfaceViewUi();
        if (peer.bodyId) physics.setFocusedSolarBody(peer.bodyId);
        if (Number.isFinite(peer.level)) await this.setLevel(peer.level, { instant: true });
      }
      return peer;
    },
    leaveMultiplayerRoom() {
      const st = ufoMultiplayer.disconnect();
      syncMultiplayerChrome();
      return st;
    },
    deployVonNeumannProbe() {
      const cat = physics.getActiveSystemCatalog();
      syncKardashevSystemContext();
      const pr = kardashev.deployVonNeumannProbe({
        bodyId: cat[physics.focusedSolarBodyIndex]?.id || 'earth',
        systemKey: getActiveSystemKey(),
        starPosGal: physics.activeStarSite?.posGal || physics.galaxyFocusPos || [4.8, 0.04, 2.1]
      });
      syncWeaponControlsUi();
      return pr;
    },
    upgradeReactor() {
      const ok = kardashev.upgradeReactor();
      syncWeaponControlsUi();
      return ok;
    },
    setSurfaceControls(partial = {}) {
      physics.setSurfaceControls(partial);
      syncSurfaceHud();
      return this.getState();
    },
    setEmSensorWindow(minLog10, maxLog10, opts = {}) {
      setEmSensorWindow(minLog10, maxLog10, opts);
      renderNow(performance.now());
      return this.getState();
    },
    setEmSensorPreset(presetKey = 'vis') {
      const p = EM_SENSOR_PRESETS[presetKey] || EM_SENSOR_PRESETS.vis;
      setEmSensorWindow(p.min, p.max, { active: p.active, preset: presetKey });
      renderNow(performance.now());
      return this.getState();
    },
    setSurfaceTimeWarp(warp = 1.0) {
      physics.setSurfaceTimeWarp(warp);
      syncSurfaceHud();
      renderNow(performance.now());
      return this.getState();
    },
    advanceSurfaceSimSec(deltaSec = 0) {
      physics.advanceSurfaceSimSec(deltaSec);
      renderNow(performance.now());
      syncSurfaceHud();
      return this.getState();
    },
    addSurfaceLookDelta(dYaw, dPitch) {
      physics.addSurfaceLookDelta(dYaw, dPitch);
      renderNow(performance.now());
      return this.getState();
    },
    async setMdPhase(phasePreset) {
      await physics.initMolecularDynamics({ Z: physics.mdElementZ, phasePreset });
      renderScaleControls();
      return this.getState();
    },
    selectTarget(id) {
      const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo);
      const found = targets.find((t) => t.id === id);
      if (found) {
        selectedTargetId = id;
        pickedGpuMote = null;
        moteFocusLocked = false;
        targetFocusActive = true;
        if (currentLevel === 0) {
          const rMpc = found.rawPosMpc || found.posMpc;
          if (Array.isArray(rMpc)) physics.setCosmoFocusMpc(rMpc);
          if (found.galaxyEnv) pendingHaloEnv = found.galaxyEnv;
        } else if (currentLevel === 1 && found.branch) {
          physics.setGalaxyBranch(found.branch, found.rawPos || found.pos);
        } else if (currentLevel === 2 && found.bodyIndex != null) {
          physics.setFocusedSolarBody(found.bodyIndex);
        }
        updateInspectorCard();
        renderNow(performance.now());
        return true;
      }
      return false;
    },
    getTargetScreenCoords(idOrMote = null) {
      renderNow(performance.now());
      if (idOrMote === 'picked-mote' || (!idOrMote && pickedGpuMote?.worldPos)) {
        if (!pickedGpuMote?.worldPos) return null;
        // Recompute live worldPos from latest smoothed offset for L0/L1 motes
        let wp = pickedGpuMote.worldPos;
        if (pickedGpuMote.kind === 'galaxy-star' && Array.isArray(pickedGpuMote.rawPos)) {
          const sc = lastWorldScaleInfo.galaxyScale ?? 0.85;
          const off = lastWorldScaleInfo.galaxyOffset ?? [0, 0, 0];
          wp = [(pickedGpuMote.rawPos[0] - off[0]) * sc, (pickedGpuMote.rawPos[1] - off[1]) * sc, (pickedGpuMote.rawPos[2] - off[2]) * sc];
        } else if (pickedGpuMote.kind === 'cosmo-web' && Array.isArray(pickedGpuMote.rawPos)) {
          const sc = lastWorldScaleInfo.cosmoPickScale ?? lastWorldScaleInfo.cosmoScale ?? 0.09;
          const off = lastWorldScaleInfo.cosmoPickOffset ?? [0, 0, 0];
          wp = [(pickedGpuMote.rawPos[0] - off[0]) * sc, (pickedGpuMote.rawPos[1] - off[1]) * sc, (pickedGpuMote.rawPos[2] - off[2]) * sc];
        }
        const p = projectWorldToScreen(wp, lastViewProj, lastCssW, lastCssH);
        return { ...p, cssW: lastCssW, cssH: lastCssH, dxCenter: Math.hypot(p.sx - lastCssW * 0.5, p.sy - lastCssH * 0.5) };
      }
      const targets = physics.getTargetsForLevel(currentLevel, lastWorldScaleInfo);
      const t = idOrMote ? targets.find((x) => x.id === idOrMote) : targets.find((x) => x.id === selectedTargetId);
      if (!t || !Array.isArray(t.pos)) return null;
      const p = projectWorldToScreen(t.pos, lastViewProj, lastCssW, lastCssH);
      return { ...p, cssW: lastCssW, cssH: lastCssH, dxCenter: Math.hypot(p.sx - lastCssW * 0.5, p.sy - lastCssH * 0.5) };
    },
    async initGalaxyPreset(preset, opts = {}) {
      await physics.initGalaxy({ preset, bypassCache: true, ...opts });
      selectDefaultTarget();
      renderScaleControls();
      updateInspectorCard();
      renderNow(performance.now());
      return this.getState();
    },
    pickSurfaceOrganism(idOrIndex = 0) {
      if (!physics.surfaceActive || !physics.surfaceSession) return null;
      const alive = (physics.surfaceSession.getOrganisms?.() || []).filter((o) => !o.abducted);
      const target = typeof idOrIndex === 'number'
        ? alive[idOrIndex]
        : alive.find((o) => o.id === String(idOrIndex) || o.kingdom === String(idOrIndex));
      return target ? selectSurfaceOrganism(target) : null;
    },
    abductSurfaceOrganism(idOrIndex = null) {
      const id = idOrIndex ?? pickedSurfaceOrganism?.id ?? 0;
      return abductPickedSurfaceOrganism(id);
    },
    getContextSpotlight() {
      return lastContextSpotlight ? { ...lastContextSpotlight, primaryAction: undefined } : null;
    },
    setMobileDeckState(state) {
      return setMobileDeckState(state);
    },
    initiateHyperdrive,
    returnToOrbit,
    setAutopilot(enabled) {
      if (enabled) startTour(0);
      else stopTour();
      return getTourSnapshot();
    },
    startTour(startIdx = 0) {
      return startTour(startIdx);
    },
    stopTour() {
      stopTour();
      return getTourSnapshot();
    },
    nextTourStop() {
      return advanceTourStop(1);
    },
    prevTourStop() {
      return advanceTourStop(-1);
    },
    toggleTourPause() {
      return toggleTourPause();
    },
    async goToTourStop(indexOrId, opts = {}) {
      return goToTourStop(indexOrId, opts);
    },
    stepTourNow(dtSec = 0.25) {
      stepTour(Math.max(0.01, Math.min(5.0, Number(dtSec) || 0.25)));
      renderNow(performance.now());
      return getTourSnapshot();
    },
    setRetroCrt(enabled, px = pixelSize) {
      retroCrt = Boolean(enabled);
      pixelSize = Math.max(1, Math.min(6, Math.trunc(Number(px) || 3)));
      if (crtToggle) crtToggle.checked = retroCrt;
      if (pixelSlider) pixelSlider.value = String(pixelSize);
      if (pixelVal) pixelVal.textContent = `${pixelSize}×`;
    },
    setCameraAutoSpin(enabled) {
      cameraAutoSpin = Boolean(enabled);
      if (autoSpinToggle) autoSpinToggle.checked = cameraAutoSpin;
    },
    async bigBang() {
      bigBangFlash = 1.0;
      await physics.setCosmoMode('web');
      await physics.initCosmicWeb({ bigBang: true });
      return this.setLog10Span(UNIVERSES_SCALES[0].log10SpanM);
    },
    async triggerPlanetSphGenesisReplay() {
      const tel = await physics.triggerPlanetSphGenesisReplay();
      renderScaleControls();
      renderNow(performance.now());
      return tel;
    },
    setPlanetaryGenesisLiveForm(enabled) {
      const v = physics.setPlanetaryGenesisLiveForm(enabled);
      renderScaleControls();
      renderNow(performance.now());
      return v;
    },
    getSphGenesisTelemetry() {
      return physics.planetaryGenesisSphTelemetry || physics.planetaryGenesisSphSession?.getTelemetry?.() || null;
    },
    getRootLineageCacheStats() {
      return physics.getRootLineageCacheStats();
    },
    getTargets(lvl = currentLevel) {
      return physics.getTargetsForLevel(lvl, lastWorldScaleInfo);
    },
    async crystallizeCoalescedSystem() {
      const sys = await physics.crystallizeCoalescedSystem();
      selectDefaultTarget();
      syncScaleChrome();
      renderNow(performance.now());
      return sys;
    },
    async triggerGalaxyCoalescence() {
      const env = await physics.triggerGalaxyCoalescence();
      selectDefaultTarget();
      renderScaleControls();
      syncGenesisHud();
      renderNow(performance.now());
      return env;
    },
    async triggerSolarCoalescence() {
      const stage = await physics.triggerSolarCoalescence();
      selectDefaultTarget();
      renderScaleControls();
      syncGenesisHud();
      renderNow(performance.now());
      return stage;
    },
    async finalizeActiveGenesis() {
      return finalizeActiveGenesisUi();
    },
    peekCachedStarSystemForSite: (site) => physics.peekCachedStarSystemForSite(site),
    peekCachedPlanetSph: (idx) => physics.peekCachedPlanetSph(idx),
    peekCachedHaloGalaxy: (posMpc) => physics.peekCachedHaloGalaxy(posMpc),
    async reseed(nextSeed = null) {
      physics.setSeed(nextSeed ?? ((physics.seed + 7919) >>> 0));
      await physics.initCosmicWeb();
      return this.getState();
    },
    connectPeerMesh: (opts) => physics.connectPeerMesh(opts),
    disconnectPeerMesh: () => physics.disconnectPeerMesh(),
    getPeerMeshState: () => physics.getPeerMeshState(),
    getPeerIceDiagnostics: () => physics.getPeerIceDiagnostics(),
    dispatchPeerDerivation: (Z) => physics.dispatchPeerDerivation(Z),
    async stepOnce() {
      let guard = 0;
      while (physics.busy && guard < 100) {
        guard += 1;
        await new Promise((r) => setTimeout(r, 4));
      }
      await physics.stepActiveRegimes(currentLevel, log10ViewSpanM, timeScale);
      if (pickedGpuMote && pickedGpuMote.level === currentLevel) {
        await refreshTrackedPickedMote();
      }
      if (bigBangFlash > 0) bigBangFlash = Math.max(0, bigBangFlash - 0.14);
      if (physics.surfaceActive) {
        const ev = physics.drainSurfaceEvents();
        kardashev.addHarvest(ev.harvested);
        if (Array.isArray(ev.abductions) && ev.abductions.length > 0) {
          for (const specRec of ev.abductions) abductedSpecimens.push(specRec);
          renderCargoInventory();
          syncSurfaceHud();
        }
        if (physics.surfaceSession && deployedMachines.count > 0) {
          const catNow = physics.getActiveSystemCatalog();
          const bIdNow = physics.surfaceBodySpec?.id || catNow[physics.planetaryBodyIndex]?.id || 'earth';
          const telNow = physics.surfaceTelemetry;
          const tractorTgt = telNow?.tractorActive && Array.isArray(telNow?.ufoPos)
            ? [telNow.ufoPos[0], Math.max(1.5, telNow.ufoPos[1] - 8), telNow.ufoPos[2]]
            : null;
          await deployedMachines.stepSurfaceMachines(1 / 60, {
            systemKey: getActiveSystemKey(),
            bodyId: bIdNow,
            surfaceSession: physics.surfaceSession,
            climate: physics.surfaceClimate,
            tractorTarget: tractorTgt,
            laserHitPos: telNow?.activeBeam?.target || null,
            laserPowerW: spaceWeaponFiring ? spacePowerW : 0
          });
        }
      }
      syncGenesisHud();
      if (ufoMultiplayer.isConnected) broadcastCurrentMultiplayerState(true);
      updateInspectorCard();
      return this.getState();
    },
    openWorkshop: (opts = {}) => openWorkshopFromUniverses(opts),
    closeWorkshop: () => workshopBridge.closeModal(),
    isWorkshopOpen: () => workshopBridge.isOpen(),
    deployWorkshopAssembly: (asm, opts = {}) => deployWorkshopAssemblyIntoWorld(asm, opts),
    getDeployedMachines: () => deployedMachines.listMachines(),
    getDeployedMachineVertCount: () => deployedMachines.lastVertCount,
    claimDeployedMachine: (id) => deployedMachines.claimMachine(id),
    removeDeployedMachine: (id) => deployedMachines.removeMachine(id),
    getMultiplayerUi: () => mpUi,
    getXrBridge: () => xrBridge,
    getXrController: () => xrController,
    getXrPanel: () => xrPanel,
    getXrRig: () => ({
      rigOrigin: [...lastXrFinalRig.rigOrigin],
      rigQuat: [...lastXrFinalRig.rigQuat],
      rigScale: lastXrFinalRig.rigScale
    }),
    capturePng() {
      renderNow(performance.now());
      return canvas.toDataURL('image/png');
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncCanvasSize);
      window.removeEventListener('keydown', handleSurfaceKeyDown);
      window.removeEventListener('keyup', handleSurfaceKeyUp);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
      workshopBridge.dispose();
      deployedMachines.dispose();
      mpUi?.dispose?.();
      ufoMultiplayer.disconnect();
      void xrBridge.exitXr();
      entityPicker.dispose();
      physics.dispose();
      renderer.dispose();
    }
  });
}

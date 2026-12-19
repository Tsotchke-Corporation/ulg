// ============================================================================
// ULG Workshop URL State, Direct Preset Deep-Linking, & Camera Zoom Bounds
// Pure JS (zero DOM dependencies) — shared by `ulgWorkshopDemo.js` and Node tests.
// ============================================================================

export const WORKSHOP_CAMERA_MIN_DIST = 0.6;
export const WORKSHOP_CAMERA_MAX_DIST = 48.0;
export const WORKSHOP_CAMERA_ABS_MIN_DIST = 1e-16;
export const WORKSHOP_CAMERA_ABS_MAX_DIST = 1e26;
export const WORKSHOP_SCALE_MIN_M = 1e-15; // 1 fm (nuclear scale)
export const WORKSHOP_SCALE_MAX_M = 1e25;  // 10^25 m (supergalactic cosmic-web scale)
export const WORKSHOP_SCALE_MIN_LEVEL = -64;
export const WORKSHOP_SCALE_MAX_LEVEL = 96;
export const WORKSHOP_SIM_DT_DEFAULT_S = 1 / 60;
export const WORKSHOP_SIM_DT_MIN_S = 0.0001; // 0.1 ms (0.006x bullet-time slow-mo for shockwaves & prompt criticality)
export const WORKSHOP_SIM_DT_MAX_S = 0.025;  // 25.0 ms (1.5x)

export const WORKSHOP_SCALE_REGIMES = Object.freeze([
  Object.freeze({ id: 'nuclear', label: 'Nuclear', shortLabel: '1 fm', scaleM: 1e-15, log10: -15 }),
  Object.freeze({ id: 'atomic', label: 'Atomic', shortLabel: '1 Å', scaleM: 1e-10, log10: -10 }),
  Object.freeze({ id: 'nano', label: 'Nanoscale', shortLabel: '1 nm', scaleM: 1e-9, log10: -9 }),
  Object.freeze({ id: 'micro', label: 'Microscale', shortLabel: '1 µm', scaleM: 1e-6, log10: -6 }),
  Object.freeze({ id: 'milli', label: 'Millimeter', shortLabel: '1 mm', scaleM: 1e-3, log10: -3 }),
  Object.freeze({ id: 'lab', label: 'Lab Bench', shortLabel: '1 m', scaleM: 1.0, log10: 0 }),
  Object.freeze({ id: 'geo', label: 'Kilometer', shortLabel: '1 km', scaleM: 1e3, log10: 3 }),
  Object.freeze({ id: 'planetary', label: 'Planetary', shortLabel: '10 Mm', scaleM: 1e7, log10: 7 }),
  Object.freeze({ id: 'solar', label: 'Solar System', shortLabel: '1 AU', scaleM: 1.495978707e11, log10: 11.1749 }),
  Object.freeze({ id: 'stellar', label: 'Interstellar', shortLabel: '1 ly', scaleM: 9.4607304725808e15, log10: 15.9759 }),
  Object.freeze({ id: 'galactic', label: 'Galactic', shortLabel: '10 kpc', scaleM: 3.08567758149e20, log10: 20.4894 }),
  Object.freeze({ id: 'cosmic', label: 'Cosmic Web', shortLabel: '10²⁵ m', scaleM: 1e25, log10: 25 })
]);

const SI_LENGTH_UNITS = Object.freeze({
  fm: 1e-15,
  pm: 1e-12,
  'å': 1e-10,
  angstrom: 1e-10,
  ang: 1e-10,
  nm: 1e-9,
  'µm': 1e-6,
  'μm': 1e-6,
  um: 1e-6,
  mm: 1e-3,
  cm: 1e-2,
  dm: 1e-1,
  m: 1.0,
  km: 1e3,
  mm_big: 1e6,
  au: 1.495978707e11,
  ly: 9.4607304725808e15,
  pc: 3.085677581491367e16,
  kpc: 3.085677581491367e19,
  mpc: 3.085677581491367e22,
  gpc: 3.085677581491367e25
});

const SI_LENGTH_CASE_SENSITIVE = Object.freeze({
  A: 1e-10,
  'Å': 1e-10,
  Mm: 1e6,
  Gm: 1e9,
  Tm: 1e12,
  Pm: 1e15,
  Em: 1e18,
  Zm: 1e21,
  Ym: 1e24,
  Mpc: 3.085677581491367e22,
  Gpc: 3.085677581491367e25,
  kpc: 3.085677581491367e19
});

export function clampWorkshopScaleM(scaleM) {
  const n = Number(scaleM);
  if (!Number.isFinite(n) || n <= 0) return 1.0;
  return Math.max(WORKSHOP_SCALE_MIN_M, Math.min(WORKSHOP_SCALE_MAX_M, n));
}

export function scaleMToDyadicLevel(scaleM) {
  const s = clampWorkshopScaleM(scaleM);
  return Math.max(
    WORKSHOP_SCALE_MIN_LEVEL,
    Math.min(WORKSHOP_SCALE_MAX_LEVEL, Math.round(Math.log2(s)))
  );
}

export function dyadicLevelToScaleM(level) {
  const lv = Math.max(
    WORKSHOP_SCALE_MIN_LEVEL,
    Math.min(WORKSHOP_SCALE_MAX_LEVEL, Math.round(Number(level) || 0))
  );
  return Math.pow(2, lv);
}

export function workshopScaleRegimeLabel(scaleM) {
  const s = clampWorkshopScaleM(scaleM);
  const lg = Math.log10(s);
  if (lg < -13.5) return 'Nuclear';
  if (lg < -10.5) return 'Subatomic';
  if (lg < -9.3) return 'Atomic';
  if (lg < -7.0) return 'Nanoscale';
  if (lg < -4.0) return 'Microscale';
  if (lg < -1.2) return 'Millimeter';
  if (lg < 1.8) return 'Lab Bench';
  if (lg < 5.2) return 'Kilometer';
  if (lg < 9.2) return 'Planetary';
  if (lg < 13.5) return 'Solar System';
  if (lg < 18.2) return 'Interstellar';
  if (lg < 22.0) return 'Galactic';
  return 'Cosmic Web';
}

export function parseSiLengthM(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;
  // Direct numeric / scientific literal (e.g. "0.14", "1e-15", "-6.37e+6")
  const direct = Number(s);
  if (Number.isFinite(direct)) return direct;
  const m = s.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zA-ZµμÅå]+)$/);
  if (!m) return null;
  const val = Number(m[1]);
  if (!Number.isFinite(val)) return null;
  const unitRaw = m[2];
  if (Object.prototype.hasOwnProperty.call(SI_LENGTH_CASE_SENSITIVE, unitRaw)) {
    return val * SI_LENGTH_CASE_SENSITIVE[unitRaw];
  }
  const unitLow = unitRaw.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(SI_LENGTH_UNITS, unitLow)) {
    return val * SI_LENGTH_UNITS[unitLow];
  }
  return null;
}

export function formatSiLengthM(valueM, digits = 3) {
  const n = Number(valueM);
  if (!Number.isFinite(n)) return '0 m';
  const a = Math.abs(n);
  if (a === 0) return '0 m';
  const sign = n < 0 ? '-' : '';
  const fmt = (v) => {
    const absV = Math.abs(v);
    if (absV >= 100) return v.toFixed(Math.max(0, digits - 2));
    if (absV >= 10) return v.toFixed(Math.max(1, digits - 1));
    return v.toFixed(Math.max(1, digits));
  };
  if (a < 1e-15) return `${n.toExponential(2)} m`;
  if (a < 1e-12) return `${sign}${fmt(a * 1e15)} fm`;
  if (a < 1e-10) return `${sign}${fmt(a * 1e12)} pm`;
  if (a < 1e-9) return `${sign}${fmt(a * 1e10)} Å`;
  if (a < 1e-6) return `${sign}${fmt(a * 1e9)} nm`;
  if (a < 1e-3) return `${sign}${fmt(a * 1e6)} µm`;
  if (a < 0.01) return `${sign}${fmt(a * 1e3)} mm`;
  if (a < 1000) return `${sign}${fmt(a)} m`;
  if (a < 1e6) return `${sign}${fmt(a * 1e-3)} km`;
  if (a < 1e9) return `${sign}${fmt(a * 1e-6)} Mm`;
  if (a < 1e11) return `${sign}${fmt(a * 1e-9)} Gm`;
  if (a < 9.46e14) return `${sign}${fmt(a / 1.495978707e11)} AU`;
  if (a < 3.085e18) return `${sign}${fmt(a / 9.4607304725808e15)} ly`;
  if (a < 3.085e21) return `${sign}${fmt(a / 3.085677581491367e19)} kpc`;
  if (a < 3.085e24) return `${sign}${fmt(a / 3.085677581491367e22)} Mpc`;
  return `${n.toExponential(2)} m`;
}

export function formatSiInputM(valueM) {
  const n = Number(valueM);
  if (!Number.isFinite(n) || n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e-3 && a < 1e4) {
    return String(Number(n.toFixed(4)));
  }
  return n.toExponential(3);
}

export function formatSiTimeS(timeS) {
  const n = Number(timeS);
  if (!Number.isFinite(n)) return '0 s';
  const a = Math.abs(n);
  if (a === 0) return '0.00 s';
  if (a < 1e-12) return `${(n * 1e15).toFixed(2)} fs`;
  if (a < 1e-9) return `${(n * 1e12).toFixed(2)} ps`;
  if (a < 1e-6) return `${(n * 1e9).toFixed(2)} ns`;
  if (a < 1e-3) return `${(n * 1e6).toFixed(2)} µs`;
  if (a < 1) return `${(n * 1e3).toFixed(2)} ms`;
  if (a < 3600) return `${n.toFixed(2)} s`;
  if (a < 86400) return `${(n / 3600).toFixed(2)} hr`;
  if (a < 3.15576e7) return `${(n / 86400).toFixed(2)} d`;
  if (a < 3.15576e13) return `${(n / 3.15576e7).toFixed(2)} yr`;
  return `${(n / 3.15576e13).toFixed(2)} Myr`;
}

export function parseWorkshopScaleParam(raw) {
  if (raw === null || raw === undefined) return null;
  const parsed = parseSiLengthM(raw);
  if (parsed === null || !(parsed > 0)) return null;
  return clampWorkshopScaleM(parsed);
}

export function clampWorkshopSimDtS(dtSec) {
  const n = Number(dtSec);
  if (!Number.isFinite(n) || n <= 0) return WORKSHOP_SIM_DT_DEFAULT_S;
  return Math.max(WORKSHOP_SIM_DT_MIN_S, Math.min(WORKSHOP_SIM_DT_MAX_S, n));
}

export function parseWorkshopSimDtParam(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  if (s.endsWith('ms')) {
    const ms = Number(s.slice(0, -2));
    if (!Number.isFinite(ms) || ms <= 0) return null;
    return clampWorkshopSimDtS(ms * 1e-3);
  }
  if (s.endsWith('s')) {
    const sec = Number(s.slice(0, -1));
    if (!Number.isFinite(sec) || sec <= 0) return null;
    return clampWorkshopSimDtS(sec);
  }
  const num = Number(s);
  if (!Number.isFinite(num) || num <= 0) return null;
  // Values > 0.05 without unit suffix are treated as milliseconds (e.g. ?dt=0.5 or ?dt=2 -> 0.5 ms / 2 ms)
  return clampWorkshopSimDtS(num > 0.05 ? num * 1e-3 : num);
}

export function formatWorkshopSimDtLabel(dtSec) {
  const safe = clampWorkshopSimDtS(dtSec);
  const ms = safe * 1e3;
  const rate = safe / WORKSHOP_SIM_DT_DEFAULT_S;
  const msStr = ms < 1 ? ms.toFixed(2) : (ms < 10 ? ms.toFixed(1) : ms.toFixed(1));
  const rateStr = rate < 0.1 ? rate.toFixed(3) : rate.toFixed(2);
  return `${msStr} ms · ${rateStr}×`;
}

export const WORKSHOP_PRESET_ALIASES = Object.freeze({
  '1': 'gear-bearing-bench',
  gears: 'gear-bearing-bench',
  gear: 'gear-bearing-bench',
  'gear-bench': 'gear-bearing-bench',
  '2': 'electric-motor-cart',
  cart: 'electric-motor-cart',
  'motor-cart': 'electric-motor-cart',
  'ev-cart': 'electric-motor-cart',
  '3': 'fission-reactor-turbine',
  fission: 'fission-reactor-turbine',
  reactor: 'fission-reactor-turbine',
  bwr: 'fission-reactor-turbine',
  'fission-reactor': 'fission-reactor-turbine',
  '4': 'fusion-tokamak',
  fusion: 'fusion-tokamak',
  tokamak: 'fusion-tokamak',
  '5': 'steam-piston-engine',
  steam: 'steam-piston-engine',
  'steam-engine': 'steam-piston-engine',
  '6': 'two-stroke-engine',
  'two-stroke': 'two-stroke-engine',
  '2-stroke': 'two-stroke-engine',
  '2stroke': 'two-stroke-engine',
  '7': 'four-stroke-engine',
  'four-stroke': 'four-stroke-engine',
  '4-stroke': 'four-stroke-engine',
  '4stroke': 'four-stroke-engine',
  '8': 'diesel-engine',
  diesel: 'diesel-engine',
  '9': 'u235-critical-drop',
  critical: 'u235-critical-drop',
  criticality: 'u235-critical-drop',
  'critical-mass': 'u235-critical-drop',
  u235: 'u235-critical-drop',
  'u235-drop': 'u235-critical-drop'
});

export function parseWorkshopBooleanParam(raw) {
  if (raw === null || raw === undefined) return null;
  const norm = String(raw).trim().toLowerCase();
  if (!norm) return null;
  if (norm === 'true' || norm === '1' || norm === 'yes' || norm === 'on') return true;
  if (norm === 'false' || norm === '0' || norm === 'no' || norm === 'off') return false;
  return null;
}

export function resolveWorkshopPresetByQuery(presets, rawPreset) {
  if (!Array.isArray(presets) || presets.length === 0) return null;
  if (rawPreset === null || rawPreset === undefined) return null;
  const raw = String(rawPreset).trim().toLowerCase();
  if (!raw) return null;

  const exact = presets.find((p) => String(p?.id || '').toLowerCase() === raw);
  if (exact) return exact;

  const aliasTarget = WORKSHOP_PRESET_ALIASES[raw];
  if (aliasTarget) {
    const aliased = presets.find((p) => String(p?.id || '').toLowerCase() === aliasTarget);
    if (aliased) return aliased;
  }

  if (/^\d+$/.test(raw)) {
    const idx = Number.parseInt(raw, 10) - 1;
    if (idx >= 0 && idx < presets.length) return presets[idx];
  }

  const compact = raw.replace(/[^a-z0-9]/g, '');
  if (compact) {
    const slugMatch = presets.find(
      (p) => String(p?.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === compact
    );
    if (slugMatch) return slugMatch;
  }

  return null;
}

export function parseWorkshopUrlOptions(
  search = '',
  hash = '',
  presets = [],
  defaultPresetId = 'electric-motor-cart'
) {
  const query = new URLSearchParams(String(search || ''));
  const hashStr = String(hash || '').replace(/^#/, '');
  const hashParams = new URLSearchParams(hashStr);

  const rawEmpty = query.has('empty') ? query.get('empty') : hashParams.get('empty');
  const startEmpty = parseWorkshopBooleanParam(rawEmpty) === true;

  const rawPreset = query.has('preset') ? query.get('preset') : hashParams.get('preset');
  const matchedPreset = resolveWorkshopPresetByQuery(presets, rawPreset);
  const fallbackPreset = resolveWorkshopPresetByQuery(presets, defaultPresetId) || presets[0] || null;
  const resolvedPreset = matchedPreset || fallbackPreset;

  const rawSim = query.has('sim') ? query.get('sim') : hashParams.get('sim');
  const autoStartSim = !startEmpty && parseWorkshopBooleanParam(rawSim) === true;

  const rawDt = query.has('dt') ? query.get('dt') : hashParams.get('dt');
  const parsedDtS = parseWorkshopSimDtParam(rawDt);

  const rawScale = query.has('scale') ? query.get('scale') : hashParams.get('scale');
  const parsedScaleM = parseWorkshopScaleParam(rawScale);

  return {
    startEmpty,
    rawPreset: rawPreset == null ? null : String(rawPreset),
    presetMatched: Boolean(matchedPreset),
    resolvedPreset,
    resolvedPresetId: resolvedPreset?.id ?? null,
    autoStartSim,
    simDtSec: parsedDtS ?? WORKSHOP_SIM_DT_DEFAULT_S,
    hasCustomDt: parsedDtS !== null,
    workingScaleM: parsedScaleM ?? 1.0,
    hasCustomScale: parsedScaleM !== null
  };
}

export function buildWorkshopPresetUrl(currentHref, { presetId = null, empty = false, sim = false, dtSec = null, scaleM = null } = {}) {
  const url = new URL(String(currentHref || 'http://localhost/workshop.html'));
  if (empty) {
    url.searchParams.delete('preset');
    url.searchParams.set('empty', '1');
  } else {
    url.searchParams.delete('empty');
    if (presetId) {
      url.searchParams.set('preset', String(presetId));
    } else {
      url.searchParams.delete('preset');
    }
  }
  if (sim && !empty) {
    url.searchParams.set('sim', 'true');
  } else {
    url.searchParams.delete('sim');
  }
  if (dtSec !== null && dtSec !== undefined) {
    const safeDt = clampWorkshopSimDtS(dtSec);
    if (Math.abs(safeDt - WORKSHOP_SIM_DT_DEFAULT_S) > 0.00025) {
      const ms = safeDt * 1e3;
      url.searchParams.set('dt', `${ms < 1 ? ms.toFixed(2) : ms.toFixed(1)}ms`);
    } else {
      url.searchParams.delete('dt');
    }
  }
  if (scaleM !== null && scaleM !== undefined) {
    const safeScale = clampWorkshopScaleM(scaleM);
    if (Math.abs(Math.log10(safeScale)) > 0.05) {
      url.searchParams.set('scale', safeScale.toExponential(2));
    } else {
      url.searchParams.delete('scale');
    }
  }
  return url.toString();
}

export function buildWorkshopRelativePresetHref({ presetId = null, empty = false, sim = false, dtSec = null, scaleM = null, baseSearch = '' } = {}) {
  const params = new URLSearchParams(String(baseSearch || ''));
  if (empty) {
    params.delete('preset');
    params.set('empty', '1');
  } else {
    params.delete('empty');
    if (presetId) {
      params.set('preset', String(presetId));
    } else {
      params.delete('preset');
    }
  }
  if (sim && !empty) {
    params.set('sim', 'true');
  } else {
    params.delete('sim');
  }
  if (dtSec !== null && dtSec !== undefined) {
    const safeDt = clampWorkshopSimDtS(dtSec);
    if (Math.abs(safeDt - WORKSHOP_SIM_DT_DEFAULT_S) > 0.00025) {
      const ms = safeDt * 1e3;
      params.set('dt', `${ms < 1 ? ms.toFixed(2) : ms.toFixed(1)}ms`);
    } else {
      params.delete('dt');
    }
  }
  if (scaleM !== null && scaleM !== undefined) {
    const safeScale = clampWorkshopScaleM(scaleM);
    if (Math.abs(Math.log10(safeScale)) > 0.05) {
      params.set('scale', safeScale.toExponential(2));
    } else {
      params.delete('scale');
    }
  }
  const qs = params.toString();
  return qs ? `./workshop.html?${qs}` : './workshop.html';
}

export function clampWorkshopCameraDistance(
  distance,
  maxDist = WORKSHOP_CAMERA_MAX_DIST,
  minDist = WORKSHOP_CAMERA_MIN_DIST
) {
  const d = Number(distance);
  const hasExplicitMin = arguments.length >= 3 && Number.isFinite(Number(minDist)) && Number(minDist) > 0;
  const lo = hasExplicitMin
    ? Math.max(WORKSHOP_CAMERA_ABS_MIN_DIST, Math.min(WORKSHOP_CAMERA_ABS_MAX_DIST, Number(minDist)))
    : WORKSHOP_CAMERA_MIN_DIST;
  const hiRaw = Number(maxDist);
  const hi = Number.isFinite(hiRaw) && hiRaw > 0
    ? Math.min(WORKSHOP_CAMERA_ABS_MAX_DIST, hasExplicitMin ? Math.max(lo, hiRaw) : Math.max(WORKSHOP_CAMERA_MAX_DIST, hiRaw))
    : Math.max(lo, WORKSHOP_CAMERA_MAX_DIST);
  if (!Number.isFinite(d) || d <= 0) {
    return hasExplicitMin ? Math.min(hi, Math.max(lo, Math.sqrt(lo * hi))) : 2.65;
  }
  return Math.max(lo, Math.min(hi, d));
}

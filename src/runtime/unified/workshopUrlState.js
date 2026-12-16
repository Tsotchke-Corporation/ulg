// ============================================================================
// ULG Workshop URL State, Direct Preset Deep-Linking, & Camera Zoom Bounds
// Pure JS (zero DOM dependencies) — shared by `ulgWorkshopDemo.js` and Node tests.
// ============================================================================

export const WORKSHOP_CAMERA_MIN_DIST = 0.6;
export const WORKSHOP_CAMERA_MAX_DIST = 48.0;
export const WORKSHOP_SIM_DT_DEFAULT_S = 1 / 60;
export const WORKSHOP_SIM_DT_MIN_S = 0.0001; // 0.1 ms (0.006x bullet-time slow-mo for shockwaves & prompt criticality)
export const WORKSHOP_SIM_DT_MAX_S = 0.025;  // 25.0 ms (1.5x)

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

  return {
    startEmpty,
    rawPreset: rawPreset == null ? null : String(rawPreset),
    presetMatched: Boolean(matchedPreset),
    resolvedPreset,
    resolvedPresetId: resolvedPreset?.id ?? null,
    autoStartSim,
    simDtSec: parsedDtS ?? WORKSHOP_SIM_DT_DEFAULT_S,
    hasCustomDt: parsedDtS !== null
  };
}

export function buildWorkshopPresetUrl(currentHref, { presetId = null, empty = false, sim = false, dtSec = null } = {}) {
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
  return url.toString();
}

export function buildWorkshopRelativePresetHref({ presetId = null, empty = false, sim = false, dtSec = null, baseSearch = '' } = {}) {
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
  const qs = params.toString();
  return qs ? `./workshop.html?${qs}` : './workshop.html';
}

export function clampWorkshopCameraDistance(distance, maxDist = WORKSHOP_CAMERA_MAX_DIST) {
  const d = Number(distance);
  if (!Number.isFinite(d)) return 2.65;
  const hi = Number.isFinite(Number(maxDist)) ? Math.max(WORKSHOP_CAMERA_MAX_DIST, Number(maxDist)) : WORKSHOP_CAMERA_MAX_DIST;
  return Math.max(WORKSHOP_CAMERA_MIN_DIST, Math.min(hi, d));
}

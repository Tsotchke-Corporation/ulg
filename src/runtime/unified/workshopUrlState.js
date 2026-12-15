// ============================================================================
// ULG Workshop URL State, Direct Preset Deep-Linking, & Camera Zoom Bounds
// Pure JS (zero DOM dependencies) — shared by `ulgWorkshopDemo.js` and Node tests.
// ============================================================================

export const WORKSHOP_CAMERA_MIN_DIST = 0.6;
export const WORKSHOP_CAMERA_MAX_DIST = 48.0;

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

  return {
    startEmpty,
    rawPreset: rawPreset == null ? null : String(rawPreset),
    presetMatched: Boolean(matchedPreset),
    resolvedPreset,
    resolvedPresetId: resolvedPreset?.id ?? null,
    autoStartSim
  };
}

export function buildWorkshopPresetUrl(currentHref, { presetId = null, empty = false, sim = false } = {}) {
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
  return url.toString();
}

export function buildWorkshopRelativePresetHref({ presetId = null, empty = false, sim = false, baseSearch = '' } = {}) {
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
  const qs = params.toString();
  return qs ? `./workshop.html?${qs}` : './workshop.html';
}

export function clampWorkshopCameraDistance(distance) {
  const d = Number(distance);
  if (!Number.isFinite(d)) return 2.65;
  return Math.max(WORKSHOP_CAMERA_MIN_DIST, Math.min(WORKSHOP_CAMERA_MAX_DIST, d));
}

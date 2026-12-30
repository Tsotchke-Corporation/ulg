// ============================================================================
// ULG Workshop URL State, Direct Preset Deep-Linking, & Camera Zoom Bounds
// Pure JS (zero DOM dependencies) — shared by `ulgWorkshopDemo.js` and Node tests.
// ============================================================================

import {
  formatEmSensorQueryParam,
  parseEmSensorQueryParam
} from '../../visualization/ulgEmSpectrumWgsl.js';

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
export const WORKSHOP_SIM_DT_MAX_S = 0.025;  // 25.0 ms (1.5x lab-scale real-time ceiling)
export const WORKSHOP_SIM_DT_ABS_MIN_S = 1e-12;       // 1 ps (sub-atomic / nuclear scales)
export const WORKSHOP_SIM_DT_ABS_MAX_S = 3.15576e15;  // 100 Myr (galactic / cosmological timescales)
export const WORKSHOP_SECONDS_PER_DAY = 86400;
export const WORKSHOP_SECONDS_PER_YEAR = 3.15576e7;   // Julian year (365.25 d)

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
  if (a < 3.15576e10) return `${(n / 3.15576e7).toFixed(2)} yr`;
  if (a < 3.15576e13) return `${(n / 3.15576e10).toFixed(2)} kyr`;
  if (a < 3.15576e16) return `${(n / 3.15576e13).toFixed(2)} Myr`;
  return `${(n / 3.15576e16).toFixed(2)} Gyr`;
}

const SI_TIME_UNITS = Object.freeze({
  fs: 1e-15,
  ps: 1e-12,
  ns: 1e-9,
  us: 1e-6,
  'µs': 1e-6,
  'μs': 1e-6,
  ms: 1e-3,
  s: 1.0,
  sec: 1.0,
  secs: 1.0,
  min: 60.0,
  mins: 60.0,
  m: 60.0,
  h: 3600.0,
  hr: 3600.0,
  hrs: 3600.0,
  hour: 3600.0,
  hours: 3600.0,
  d: 86400.0,
  day: 86400.0,
  days: 86400.0,
  wk: 604800.0,
  week: 604800.0,
  weeks: 604800.0,
  mo: 2629800.0,
  mon: 2629800.0,
  month: 2629800.0,
  months: 2629800.0,
  y: 3.15576e7,
  yr: 3.15576e7,
  yrs: 3.15576e7,
  year: 3.15576e7,
  years: 3.15576e7,
  ky: 3.15576e10,
  kyr: 3.15576e10,
  my: 3.15576e13,
  myr: 3.15576e13,
  gy: 3.15576e16,
  gyr: 3.15576e16
});

export function parseSiTimeS(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : null;
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const m = s.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zA-Zµμ]+)$/);
  if (m) {
    const val = Number(m[1]);
    if (!Number.isFinite(val) || val <= 0) return null;
    const unit = m[2].toLowerCase();
    if (Object.prototype.hasOwnProperty.call(SI_TIME_UNITS, unit)) {
      return val * SI_TIME_UNITS[unit];
    }
    return null;
  }
  const num = Number(s);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

/**
 * Resolve scale-appropriate simulation time-step (`dt`) slider bounds, defaults,
 * and quick-select presets across ULG's 40-OOM Schroeder Scale Atlas:
 *   - Lab Bench (1 m): exact 0.1 ms .. 25 ms (`0.2ms / 1ms / 5ms / 1x`)
 *   - Geo / Planetary: seconds -> minutes -> hours -> days
 *   - Solar System (1 AU): hours -> days -> years -> decades
 *   - Interstellar (1 ly star formation): days -> years -> kyr -> Myr
 *   - Galactic / Cosmic: years -> kyr -> Myr -> 100 Myr
 */
export function getWorkshopSimDtBoundsForScale(scaleM = 1.0) {
  const s = clampWorkshopScaleM(scaleM);
  if (s <= 12.0) {
    return Object.freeze({
      regimeId: s < 0.08 ? 'sub-lab' : 'lab',
      isLab: true,
      minS: WORKSHOP_SIM_DT_MIN_S,
      maxS: WORKSHOP_SIM_DT_MAX_S,
      defaultS: WORKSHOP_SIM_DT_DEFAULT_S,
      presets: Object.freeze([
        Object.freeze({ label: '0.2ms', dtS: 0.0002, dtMs: '0.2', title: '0.2 ms ultra slow-motion (0.012×)' }),
        Object.freeze({ label: '1ms', dtS: 0.001, dtMs: '1', title: '1.0 ms slow-motion (0.06×)' }),
        Object.freeze({ label: '5ms', dtS: 0.005, dtMs: '5', title: '5.0 ms slow-motion (0.30×)' }),
        Object.freeze({ label: '1×', dtS: WORKSHOP_SIM_DT_DEFAULT_S, dtMs: '16.6667', title: '16.7 ms real-time (1.00×)' })
      ])
    });
  }
  if (s <= 1e5) {
    return Object.freeze({
      regimeId: 'geo',
      isLab: false,
      minS: 0.001,
      maxS: 3600.0,
      defaultS: 0.2,
      presets: Object.freeze([
        Object.freeze({ label: '0.1s', dtS: 0.1, dtMs: null, title: '0.1 s per step' }),
        Object.freeze({ label: '0.2s', dtS: 0.2, dtMs: null, title: '0.2 s per step (smooth real-time macro)' }),
        Object.freeze({ label: '1s', dtS: 1.0, dtMs: null, title: '1.0 s per step' }),
        Object.freeze({ label: '10s', dtS: 10.0, dtMs: null, title: '10 s per step' })
      ])
    });
  }
  if (s <= 1e9) {
    return Object.freeze({
      regimeId: 'planetary',
      isLab: false,
      minS: 1.0,
      maxS: 86400.0 * 30.0,
      defaultS: 600.0,
      presets: Object.freeze([
        Object.freeze({ label: '1min', dtS: 60.0, dtMs: null, title: '1 minute per step' }),
        Object.freeze({ label: '1hr', dtS: 3600.0, dtMs: null, title: '1 hour per step' }),
        Object.freeze({ label: '1d', dtS: 86400.0, dtMs: null, title: '1 day (86,400 s) per step' }),
        Object.freeze({ label: '10d', dtS: 864000.0, dtMs: null, title: '10 days per step' })
      ])
    });
  }
  if (s <= 1e14) {
    return Object.freeze({
      regimeId: 'solar',
      isLab: false,
      minS: 3600.0,
      maxS: WORKSHOP_SECONDS_PER_YEAR * 100.0,
      defaultS: 86400.0 * 7.0,
      presets: Object.freeze([
        Object.freeze({ label: '1d', dtS: 86400.0, dtMs: null, title: '1 day per step' }),
        Object.freeze({ label: '30d', dtS: 86400.0 * 30.0, dtMs: null, title: '30 days per step' }),
        Object.freeze({ label: '1yr', dtS: WORKSHOP_SECONDS_PER_YEAR, dtMs: null, title: '1 Julian year per step' }),
        Object.freeze({ label: '10yr', dtS: WORKSHOP_SECONDS_PER_YEAR * 10.0, dtMs: null, title: '10 years per step' })
      ])
    });
  }
  if (s <= 1e18) {
    return Object.freeze({
      regimeId: 'stellar',
      isLab: false,
      minS: 86400.0,
      maxS: WORKSHOP_SECONDS_PER_YEAR * 1e6,
      defaultS: WORKSHOP_SECONDS_PER_YEAR * 5000.0,
      presets: Object.freeze([
        Object.freeze({ label: '1d', dtS: 86400.0, dtMs: null, title: '1 day per step' }),
        Object.freeze({ label: '1yr', dtS: WORKSHOP_SECONDS_PER_YEAR, dtMs: null, title: '1 year per step' }),
        Object.freeze({ label: '5kyr', dtS: WORKSHOP_SECONDS_PER_YEAR * 5000.0, dtMs: null, title: '5,000 years per step (nebula collapse)' }),
        Object.freeze({ label: '50kyr', dtS: WORKSHOP_SECONDS_PER_YEAR * 50000.0, dtMs: null, title: '50,000 years per step (stellar evolution)' })
      ])
    });
  }
  return Object.freeze({
    regimeId: 'cosmic',
    isLab: false,
    minS: WORKSHOP_SECONDS_PER_YEAR,
    maxS: WORKSHOP_SIM_DT_ABS_MAX_S,
    defaultS: WORKSHOP_SECONDS_PER_YEAR * 5e5,
    presets: Object.freeze([
      Object.freeze({ label: '1kyr', dtS: WORKSHOP_SECONDS_PER_YEAR * 1e3, dtMs: null, title: '1,000 years per step' }),
      Object.freeze({ label: '100kyr', dtS: WORKSHOP_SECONDS_PER_YEAR * 1e5, dtMs: null, title: '100,000 years per step' }),
      Object.freeze({ label: '1Myr', dtS: WORKSHOP_SECONDS_PER_YEAR * 1e6, dtMs: null, title: '1 million years per step' }),
      Object.freeze({ label: '10Myr', dtS: WORKSHOP_SECONDS_PER_YEAR * 1e7, dtMs: null, title: '10 million years per step' })
    ])
  });
}

export function parseWorkshopScaleParam(raw) {
  if (raw === null || raw === undefined) return null;
  const parsed = parseSiLengthM(raw);
  if (parsed === null || !(parsed > 0)) return null;
  return clampWorkshopScaleM(parsed);
}

export function clampWorkshopSimDtS(dtSec, opts = null) {
  const n = Number(dtSec);
  const bounds = opts && typeof opts === 'object'
    ? (opts.scaleM != null
      ? getWorkshopSimDtBoundsForScale(opts.scaleM)
      : {
        minS: opts.allowExtended ? WORKSHOP_SIM_DT_ABS_MIN_S : (Number.isFinite(Number(opts.minS)) ? Number(opts.minS) : WORKSHOP_SIM_DT_MIN_S),
        maxS: opts.allowExtended ? WORKSHOP_SIM_DT_ABS_MAX_S : (Number.isFinite(Number(opts.maxS)) ? Number(opts.maxS) : WORKSHOP_SIM_DT_MAX_S),
        defaultS: WORKSHOP_SIM_DT_DEFAULT_S
      })
    : null;
  const lo = bounds ? Math.max(WORKSHOP_SIM_DT_ABS_MIN_S, bounds.minS) : WORKSHOP_SIM_DT_MIN_S;
  const hi = bounds ? Math.min(WORKSHOP_SIM_DT_ABS_MAX_S, Math.max(lo, bounds.maxS)) : WORKSHOP_SIM_DT_MAX_S;
  if (!Number.isFinite(n) || n <= 0) {
    return bounds ? bounds.defaultS : WORKSHOP_SIM_DT_DEFAULT_S;
  }
  return Math.max(lo, Math.min(hi, n));
}

export function parseWorkshopSimDtParam(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  if (s.endsWith('ms')) {
    const ms = Number(s.slice(0, -2));
    if (!Number.isFinite(ms) || ms <= 0) return null;
    return clampWorkshopSimDtS(ms * 1e-3, { allowExtended: ms > 25 });
  }
  const unitMatch = s.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zµμ]+)$/);
  if (unitMatch) {
    const val = Number(unitMatch[1]);
    const unit = unitMatch[2];
    if (!Number.isFinite(val) || val <= 0 || !Object.prototype.hasOwnProperty.call(SI_TIME_UNITS, unit)) return null;
    const sec = val * SI_TIME_UNITS[unit];
    return clampWorkshopSimDtS(sec, { allowExtended: sec > WORKSHOP_SIM_DT_MAX_S || sec < WORKSHOP_SIM_DT_MIN_S });
  }
  const num = Number(s);
  if (!Number.isFinite(num) || num <= 0) return null;
  // Bare numbers > 0.05 without unit suffix preserve legacy millisecond convention (?dt=0.5 / ?dt=2 -> 0.5 ms / 2 ms)
  return clampWorkshopSimDtS(num > 0.05 ? num * 1e-3 : num);
}

export function formatWorkshopSimDtQueryParam(dtSec) {
  const safe = clampWorkshopSimDtS(dtSec, { allowExtended: true });
  if (safe < WORKSHOP_SIM_DT_MIN_S - 1e-9) {
    if (safe < 1e-9) return `${Number((safe * 1e12).toFixed(2))}ps`;
    if (safe < 1e-6) return `${Number((safe * 1e9).toFixed(2))}ns`;
    return `${Number((safe * 1e6).toFixed(2))}us`;
  }
  if (safe <= WORKSHOP_SIM_DT_MAX_S + 1e-9) {
    const ms = safe * 1e3;
    return `${ms < 1 ? ms.toFixed(2) : ms.toFixed(1)}ms`;
  }
  if (safe < 60) return `${Number(safe.toFixed(2))}s`;
  if (safe < 3600) return `${Number((safe / 60).toFixed(2))}min`;
  if (safe < 86400) return `${Number((safe / 3600).toFixed(2))}hr`;
  if (safe < WORKSHOP_SECONDS_PER_YEAR) return `${Number((safe / 86400).toFixed(2))}d`;
  if (safe < 3.15576e10) return `${Number((safe / WORKSHOP_SECONDS_PER_YEAR).toFixed(2))}yr`;
  if (safe < 3.15576e13) return `${Number((safe / 3.15576e10).toFixed(2))}kyr`;
  return `${Number((safe / 3.15576e13).toFixed(2))}Myr`;
}

export function formatWorkshopSimDtLabel(dtSec) {
  const safe = clampWorkshopSimDtS(dtSec, { allowExtended: true });
  if (safe < WORKSHOP_SIM_DT_MIN_S - 1e-9) {
    return `${formatSiTimeS(safe)} / step`;
  }
  if (safe <= WORKSHOP_SIM_DT_MAX_S + 1e-9) {
    const clampedLab = clampWorkshopSimDtS(safe);
    const ms = clampedLab * 1e3;
    const rate = clampedLab / WORKSHOP_SIM_DT_DEFAULT_S;
    const msStr = ms < 1 ? ms.toFixed(2) : ms.toFixed(1);
    const rateStr = rate < 0.1 ? rate.toFixed(3) : rate.toFixed(2);
    return `${msStr} ms · ${rateStr}×`;
  }
  return `${formatSiTimeS(safe)} / step`;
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
  'u235-drop': 'u235-critical-drop',
  '10': 'nano-atp-synthase',
  atp: 'nano-atp-synthase',
  'atp-synthase': 'nano-atp-synthase',
  protein: 'nano-atp-synthase',
  nanomotor: 'nano-atp-synthase',
  '11': 'nano-diamondoid-gears',
  nanogear: 'nano-diamondoid-gears',
  diamondoid: 'nano-diamondoid-gears',
  'nano-gears': 'nano-diamondoid-gears',
  '12': 'hoover-dam-hydro',
  hoover: 'hoover-dam-hydro',
  'hoover-dam': 'hoover-dam-hydro',
  dam: 'hoover-dam-hydro',
  hydro: 'hoover-dam-hydro',
  '13': 'protoplanetary-disk-planet',
  planet: 'protoplanetary-disk-planet',
  protoplanetary: 'protoplanetary-disk-planet',
  'planetary-nebula': 'protoplanetary-disk-planet',
  '14': 'stellar-nebula-star',
  star: 'stellar-nebula-star',
  'stellar-nebula': 'stellar-nebula-star',
  nebula: 'stellar-nebula-star',
  '15': 'stellar-dyson-ring',
  dyson: 'stellar-dyson-ring',
  'dyson-ring': 'stellar-dyson-ring',
  '16': 'galactic-nebula-spiral',
  galaxy: 'galactic-nebula-spiral',
  'galactic-nebula': 'galactic-nebula-spiral',
  'spiral-galaxy': 'galactic-nebula-spiral',
  '17': 'big-bang-cosmic-web',
  'big-bang': 'big-bang-cosmic-web',
  bigbang: 'big-bang-cosmic-web',
  'cosmic-web': 'big-bang-cosmic-web',
  cosmology: 'big-bang-cosmic-web',
  '18': 'deuterium-xray-fusion',
  icf: 'deuterium-xray-fusion',
  deuterium: 'deuterium-xray-fusion',
  'deuterium-sphere': 'deuterium-xray-fusion',
  'deuterium-fusion': 'deuterium-xray-fusion',
  'xray-fusion': 'deuterium-xray-fusion',
  'x-ray-fusion': 'deuterium-xray-fusion',
  hohlraum: 'deuterium-xray-fusion',
  '19': 'thermonuclear-two-stage-drop',
  hb: 'thermonuclear-two-stage-drop',
  thermonuclear: 'thermonuclear-two-stage-drop',
  'two-stage': 'thermonuclear-two-stage-drop',
  'h-bomb': 'thermonuclear-two-stage-drop',
  hbomb: 'thermonuclear-two-stage-drop',
  'thermonuclear-drop': 'thermonuclear-two-stage-drop'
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

  const rawTemplate = query.has('template')
    ? query.get('template')
    : (query.has('tpl')
      ? query.get('tpl')
      : (hashParams.has('template') ? hashParams.get('template') : hashParams.get('tpl')));
  const templateId = rawTemplate && String(rawTemplate).trim()
    ? String(rawTemplate).trim().slice(0, 64)
    : null;
  const hasExplicitTemplate = Boolean(templateId);

  const rawPreset = query.has('preset') ? query.get('preset') : hashParams.get('preset');
  const hasExplicitPreset = Boolean(rawPreset && String(rawPreset).trim());
  const matchedPreset = resolveWorkshopPresetByQuery(presets, rawPreset);
  const fallbackPreset = resolveWorkshopPresetByQuery(presets, defaultPresetId) || presets[0] || null;
  const resolvedPreset = matchedPreset || fallbackPreset;

  const rawSim = query.has('sim') ? query.get('sim') : hashParams.get('sim');
  const autoStartSim = !startEmpty && parseWorkshopBooleanParam(rawSim) === true;

  const rawDt = query.has('dt') ? query.get('dt') : hashParams.get('dt');
  const parsedDtS = parseWorkshopSimDtParam(rawDt);

  const rawScale = query.has('scale') ? query.get('scale') : hashParams.get('scale');
  const parsedScaleM = parseWorkshopScaleParam(rawScale);

  const rawEm = query.has('em') ? query.get('em') : hashParams.get('em');
  const parsedEmSensor = parseEmSensorQueryParam(rawEm);

  const rawRoom = query.has('room') ? query.get('room') : hashParams.get('room');
  const mpRoomId = rawRoom ? String(rawRoom).trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 48) : '';
  const rawRelay = query.has('relay') ? query.get('relay') : hashParams.get('relay');
  const mpRelayUrl = rawRelay ? String(rawRelay).trim().slice(0, 256) : '';
  const rawBench = query.has('bench') ? query.get('bench') : hashParams.get('bench');
  const mpBenchMode = String(rawBench || '').trim().toLowerCase() === 'personal' ? 'personal' : 'shared';

  return {
    startEmpty,
    rawPreset: rawPreset == null ? null : String(rawPreset),
    hasExplicitPreset,
    presetMatched: Boolean(matchedPreset),
    templateId,
    hasExplicitTemplate,
    resolvedPreset,
    resolvedPresetId: resolvedPreset?.id ?? null,
    autoStartSim,
    simDtSec: parsedDtS ?? WORKSHOP_SIM_DT_DEFAULT_S,
    hasCustomDt: parsedDtS !== null,
    workingScaleM: parsedScaleM ?? 1.0,
    hasCustomScale: parsedScaleM !== null,
    emSensor: parsedEmSensor,
    hasCustomEmSensor: Boolean(parsedEmSensor && parsedEmSensor.active),
    mpRoomId,
    mpRelayUrl,
    mpBenchMode
  };
}

export function buildWorkshopPresetUrl(currentHref, { presetId = null, templateId = null, empty = false, sim = false, dtSec = null, scaleM = null, emSensor = null, roomId = undefined, relayUrl = undefined, benchMode = undefined } = {}) {
  const url = new URL(String(currentHref || 'http://localhost/workshop.html'));
  url.searchParams.delete('tpl');
  if (empty) {
    url.searchParams.delete('preset');
    url.searchParams.delete('template');
    url.searchParams.set('empty', '1');
  } else if (templateId) {
    url.searchParams.delete('empty');
    url.searchParams.delete('preset');
    url.searchParams.set('template', String(templateId));
  } else {
    url.searchParams.delete('empty');
    url.searchParams.delete('template');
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
    const safeDt = clampWorkshopSimDtS(dtSec, { allowExtended: true });
    if (Math.abs(safeDt - WORKSHOP_SIM_DT_DEFAULT_S) > 0.00025) {
      url.searchParams.set('dt', formatWorkshopSimDtQueryParam(safeDt));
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
  if (emSensor !== null && emSensor !== undefined) {
    const emToken = formatEmSensorQueryParam(emSensor);
    if (emToken) {
      url.searchParams.set('em', emToken);
    } else {
      url.searchParams.delete('em');
    }
  }
  if (roomId !== undefined) {
    const cleanRoom = String(roomId || '').trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 48);
    if (cleanRoom) url.searchParams.set('room', cleanRoom);
    else url.searchParams.delete('room');
  }
  if (relayUrl !== undefined) {
    const cleanRelay = String(relayUrl || '').trim().slice(0, 256);
    if (cleanRelay) url.searchParams.set('relay', cleanRelay);
    else url.searchParams.delete('relay');
  }
  if (benchMode !== undefined) {
    const bm = String(benchMode || '').trim().toLowerCase();
    if (bm === 'personal') url.searchParams.set('bench', 'personal');
    else url.searchParams.delete('bench');
  }
  return url.toString();
}

export function buildWorkshopRelativePresetHref({ presetId = null, templateId = null, empty = false, sim = false, dtSec = null, scaleM = null, emSensor = null, baseSearch = '' } = {}) {
  const params = new URLSearchParams(String(baseSearch || ''));
  params.delete('tpl');
  if (empty) {
    params.delete('preset');
    params.delete('template');
    params.set('empty', '1');
  } else if (templateId) {
    params.delete('empty');
    params.delete('preset');
    params.set('template', String(templateId));
  } else {
    params.delete('empty');
    params.delete('template');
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
    const safeDt = clampWorkshopSimDtS(dtSec, { allowExtended: true });
    if (Math.abs(safeDt - WORKSHOP_SIM_DT_DEFAULT_S) > 0.00025) {
      params.set('dt', formatWorkshopSimDtQueryParam(safeDt));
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
  if (emSensor !== null && emSensor !== undefined) {
    const emToken = formatEmSensorQueryParam(emSensor);
    if (emToken) {
      params.set('em', emToken);
    } else {
      params.delete('em');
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

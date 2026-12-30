// ============================================================================
// ULG Canonical Full-Spectrum Dual-Caret EM Sensor Stack Math, Presets & WGSL
// (`10^-13 m` Gamma -> `10^+1 m` Radio mapped continuously onto human RGB)
//
// Pure zero-DOM module shared across ULG Universes (`ulgUniversesRenderer.js`),
// ULG Workshop (`ulgWorkshopRenderer.js`, `workshopUrlState.js`), and Unified
// MPM/Isosurface World Renderers (`unifiedWorldRenderer.js`).
//
// When `em_sensor.z < 0.5` (default Human Visible 380-750 nm), EVERY shader executes
// a strict bit-exact passthrough (`return vis_rgb;`).
// ============================================================================

export const ULG_EM_SPECTRUM_WGSL_SCHEMA = 'ulg.em-spectrum-wgsl.v1';

export const EM_LOG10_MIN = -13.0; // 0.1 pm (Gamma)
export const EM_LOG10_MAX = 1.0;   // 10 m (HF Radio)
export const EM_LOG10_SPAN = EM_LOG10_MAX - EM_LOG10_MIN;
export const EM_DEFAULT_MIN = -6.42; // 380 nm
export const EM_DEFAULT_MAX = -6.12; // 750 nm
export const EM_MIN_WINDOW_DECADES = 0.15;

export const EM_SENSOR_PRESET_ORDER = Object.freeze([
  'vis',
  'jwst',
  'ir',
  'uv',
  'xray',
  'radio',
  'cmb'
]);

export const EM_SENSOR_PRESETS = Object.freeze({
  vis: Object.freeze({
    key: 'vis',
    min: EM_DEFAULT_MIN,
    max: EM_DEFAULT_MAX,
    active: false,
    shortLabel: 'VIS',
    buttonLabel: '👁 Visible',
    label: '👁 Human Visible (380–750 nm)'
  }),
  jwst: Object.freeze({
    key: 'jwst',
    min: -6.00,
    max: -4.70,
    active: true,
    shortLabel: 'JWST IR',
    buttonLabel: '🔭 JWST IR',
    label: '🔭 JWST NIRCam / MIRI IR (1–20 μm)'
  }),
  ir: Object.freeze({
    key: 'ir',
    min: -5.45,
    max: -4.60,
    active: true,
    shortLabel: 'Thermal IR',
    buttonLabel: '🔥 Thermal IR',
    label: '🔥 Thermal IR (3.5–25 μm)'
  }),
  uv: Object.freeze({
    key: 'uv',
    min: -7.90,
    max: -6.50,
    active: true,
    shortLabel: 'UV',
    buttonLabel: '⚡ UV / Aurora',
    label: '⚡ UV / Aurora (12–320 nm)'
  }),
  xray: Object.freeze({
    key: 'xray',
    min: -12.0,
    max: -8.20,
    active: true,
    shortLabel: 'X-Ray / γ',
    buttonLabel: '☢️ X-Ray / γ',
    label: '☢️ X-Ray / Gamma (1 pm–6 nm)'
  }),
  radio: Object.freeze({
    key: 'radio',
    min: -1.10,
    max: 0.80,
    active: true,
    shortLabel: '21cm Radio',
    buttonLabel: '📡 21cm Radio',
    label: '📡 21 cm Radio / Synchrotron (8 cm–6 m)'
  }),
  cmb: Object.freeze({
    key: 'cmb',
    min: -3.20,
    max: -2.00,
    active: true,
    shortLabel: 'CMB μW',
    buttonLabel: '🌌 CMB μW',
    label: '🌌 CMB / mm Microwave (0.6–10 mm)'
  })
});

export function createDefaultEmSensorState() {
  return {
    log10LambdaMin: EM_DEFAULT_MIN,
    log10LambdaMax: EM_DEFAULT_MAX,
    active: false,
    gain: 1.0,
    preset: 'vis'
  };
}

export function formatEmWavelengthShort(log10M) {
  const n = Number(log10M);
  if (!Number.isFinite(n)) return '550 nm';
  const m = Math.pow(10, n);
  if (m < 1e-11) return `${(m * 1e12).toFixed(1)} pm`;
  if (m < 1e-9) return `${(m * 1e12).toFixed(0)} pm`;
  if (m < 1e-6) return `${(m * 1e9).toFixed(0)} nm`;
  if (m < 1e-3) return `${(m * 1e6).toFixed(1)} μm`;
  if (m < 1e-1) return `${(m * 1e3).toFixed(1)} mm`;
  if (m < 1.0) return `${(m * 1e2).toFixed(1)} cm`;
  return `${m.toFixed(1)} m`;
}

export function formatEmSensorReadout(state) {
  if (!state || !state.active) {
    return EM_SENSOR_PRESETS.vis.label;
  }
  const presetInfo = state.preset && Object.prototype.hasOwnProperty.call(EM_SENSOR_PRESETS, state.preset)
    ? EM_SENSOR_PRESETS[state.preset]
    : null;
  if (presetInfo) return presetInfo.label;
  return `${formatEmWavelengthShort(state.log10LambdaMin)} – ${formatEmWavelengthShort(state.log10LambdaMax)} (10^${state.log10LambdaMin.toFixed(1)}..10^${state.log10LambdaMax.toFixed(1)} m)`;
}

export function formatEmSensorShortBadge(state) {
  if (!state || !state.active) return 'VIS';
  const presetInfo = state.preset && Object.prototype.hasOwnProperty.call(EM_SENSOR_PRESETS, state.preset)
    ? EM_SENSOR_PRESETS[state.preset]
    : null;
  if (presetInfo) return presetInfo.shortLabel;
  return formatEmWavelengthShort(0.5 * (state.log10LambdaMin + state.log10LambdaMax));
}

export function normalizeEmSensorWindow(
  minLog10,
  maxLog10,
  { active = null, preset = 'custom', gain = 1.0 } = {}
) {
  const rawMin = Number(minLog10);
  const rawMax = Number(maxLog10);
  let lo = Number.isFinite(rawMin)
    ? Math.max(EM_LOG10_MIN, Math.min(EM_LOG10_MAX - EM_MIN_WINDOW_DECADES, rawMin))
    : EM_DEFAULT_MIN;
  let hi = Number.isFinite(rawMax)
    ? Math.max(lo + EM_MIN_WINDOW_DECADES, Math.min(EM_LOG10_MAX, rawMax))
    : EM_DEFAULT_MAX;
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = EM_DEFAULT_MIN;
    hi = EM_DEFAULT_MAX;
  }
  const isHumanVis = Math.abs(lo - EM_DEFAULT_MIN) < 0.08 && Math.abs(hi - EM_DEFAULT_MAX) < 0.08;
  const resolvedActive = active !== null ? Boolean(active) : !isHumanVis;
  let resolvedPreset = !resolvedActive ? 'vis' : String(preset || 'custom');
  if (resolvedActive && resolvedPreset === 'custom') {
    for (const key of EM_SENSOR_PRESET_ORDER) {
      const p = EM_SENSOR_PRESETS[key];
      if (p.active && Math.abs(lo - p.min) < 0.04 && Math.abs(hi - p.max) < 0.04) {
        resolvedPreset = key;
        break;
      }
    }
  }
  const gNum = Number(gain);
  const resolvedGain = Number.isFinite(gNum) ? Math.max(0.2, Math.min(4.0, gNum)) : 1.0;
  return {
    log10LambdaMin: lo,
    log10LambdaMax: hi,
    active: resolvedActive,
    gain: resolvedGain,
    preset: resolvedPreset
  };
}

export function resolveEmSensorPreset(key, { gain = 1.0 } = {}) {
  const k = String(key || '').trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(EM_SENSOR_PRESETS, k)) return null;
  const p = EM_SENSOR_PRESETS[k];
  return normalizeEmSensorWindow(p.min, p.max, { active: p.active, preset: k, gain });
}

export function parseEmSensorQueryParam(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  const presetMatch = resolveEmSensorPreset(s);
  if (presetMatch) return presetMatch;
  const parts = s.split(/[,:]/).map((tok) => Number(tok.trim()));
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    const lo = Math.min(parts[0], parts[1]);
    const hi = Math.max(parts[0], parts[1]);
    const g = parts.length >= 3 && Number.isFinite(parts[2]) ? parts[2] : 1.0;
    return normalizeEmSensorWindow(lo, hi, { active: null, preset: 'custom', gain: g });
  }
  return null;
}

export function formatEmSensorQueryParam(state) {
  if (!state || !state.active) return null;
  if (state.preset && state.preset !== 'custom' && Object.prototype.hasOwnProperty.call(EM_SENSOR_PRESETS, state.preset)) {
    return state.preset;
  }
  return `${state.log10LambdaMin.toFixed(2)},${state.log10LambdaMax.toFixed(2)}`;
}

export function packEmSensorUniformVec4(state) {
  const s = state && typeof state === 'object' ? state : createDefaultEmSensorState();
  const active = s.active ? 1.0 : 0.0;
  return [
    Number.isFinite(s.log10LambdaMin) ? s.log10LambdaMin : EM_DEFAULT_MIN,
    Number.isFinite(s.log10LambdaMax) ? s.log10LambdaMax : EM_DEFAULT_MAX,
    active,
    Number.isFinite(s.gain) ? Math.max(0.2, Math.min(4.0, s.gain)) : 1.0
  ];
}

/**
 * Shared Overflow-Safe Full-Spectrum EM Sensor Spectral Mapper (`10^-13 m` Gamma -> `10^+1 m` Radio).
 * Strictly bit-exact bypass when `${uniformExpr}.z < 0.5` (native Human Visible mode)!
 */
export function buildEmSensorWgsl(uniformExpr = 'cam.em_sensor') {
  const u = String(uniformExpr || 'cam.em_sensor').trim();
  return /* wgsl */ `
fn em_band_weight(log_lam: f32, center: f32, half_w: f32) -> f32 {
  let d = (log_lam - center) / max(0.08, half_w);
  return exp(-(d * d));
}

fn em_planck_response(log_lam: f32, temp_k: f32) -> f32 {
  let t_safe = max(2.7, temp_k);
  // x = h c / (lambda k_B T); log10(h c / k_B) = -1.842006
  let log10_x = clamp(-1.842006 - log_lam - log(t_safe) * 0.43429448, -8.0, 1.86);
  let x = pow(10.0, log10_x);
  // Exact dimensionless Planck spectral brightness B_nu(x) / B_nu(x_peak) = (x^3 / (exp(x) - 1)) / 1.421435:
  //   - Peaks cleanly at 1.0 when x = 2.82144 (exact Wien frequency peak!)
  //   - Falls smoothly as x^2 -> 0 in Rayleigh-Jeans radio (so 2.725 K empty space is pitch-black in 21cm Radio!)
  //   - Falls exponentially as x^3 exp(-x) -> 0 on the Wien short-wavelength side (honest thermal contrast!)
  var rel = 0.0;
  if (x < 0.01) {
    rel = (x * x) / (1.421435 * (1.0 + 0.5 * x));
  } else {
    rel = ((x * x * x) / max(1e-6, exp(x) - 1.0)) / 1.421435;
  }
  return clamp(pow(max(0.0, rel), 0.55) * 1.15, 0.0, 2.4);
}

fn em_channel_at(
  log_lam: f32,
  vis_lum: f32,
  temp_k: f32,
  uv_aur: f32,
  xray_synch: f32,
  radio_hi: f32,
  gamma_511: f32
) -> f32 {
  let w_vis = em_band_weight(log_lam, -6.26, 0.28);
  let w_uv  = em_band_weight(log_lam, -7.25, 0.72);
  let w_xr  = em_band_weight(log_lam, -9.45, 1.25);
  let w_gam = clamp((1.0 - smoothstep(-13.1, -10.8, log_lam)) * 0.65 + em_band_weight(log_lam, -13.35, 0.52) * 0.85, 0.0, 1.65);
  let w_rad = smoothstep(-2.4, -0.6, log_lam);
  let thermal = em_planck_response(log_lam, temp_k);
  return vis_lum * w_vis * 1.15
    + thermal
    + uv_aur * w_uv * 1.65
    + xray_synch * w_xr * 1.85
    + radio_hi * w_rad * 1.75
    + gamma_511 * w_gam * 2.10;
}

fn em_sensor_map_rgb(
  vis_rgb: vec3<f32>,
  temp_k: f32,
  uv_aur: f32,
  xray_synch: f32,
  radio_hi: f32,
  gamma_511: f32
) -> vec3<f32> {
  if (${u}.z < 0.5) {
    return vis_rgb;
  }
  let l_min = min(${u}.x, ${u}.y);
  let l_max = max(l_min + 0.12, max(${u}.x, ${u}.y));
  let gain = max(0.2, ${u}.w);
  let vis_lum = dot(vis_rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
  // Shortest wavelength caret (lambda_min, highest energy) -> Blue/Violet; Mid -> Green; Longest (lambda_max) -> Red
  let l_b = mix(l_min, l_max, 0.17);
  let l_g = mix(l_min, l_max, 0.50);
  let l_r = mix(l_min, l_max, 0.83);
  let sb = em_channel_at(l_b, vis_rgb.b, temp_k, uv_aur, xray_synch, radio_hi, gamma_511);
  let sg = em_channel_at(l_g, vis_rgb.g, temp_k, uv_aur, xray_synch, radio_hi, gamma_511);
  let sr = em_channel_at(l_r, vis_rgb.r, temp_k, uv_aur, xray_synch, radio_hi, gamma_511);
  // Subtle spectral false-color contrast boost when the active window is narrowband
  let base_e = vec3<f32>(sr, sg, sb) * gain;
  let mean_e = (sr + sg + sb) * 0.333333;
  let vivid = mix(vec3<f32>(mean_e), base_e, 1.28);
  return max(vec3<f32>(0.0), vivid) + vec3<f32>(0.003, 0.005, 0.010) * clamp(vis_lum, 0.0, 0.25);
}
`;
}

export const EM_SENSOR_WGSL = buildEmSensorWgsl('cam.em_sensor');

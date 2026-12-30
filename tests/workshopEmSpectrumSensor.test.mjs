// Host-side Unit Verification for Shared ULG Full-Spectrum Dual-Caret EM Sensor Stack
// (`src/visualization/ulgEmSpectrumWgsl.js`, `src/demos/ulgEmSpectrumSensor.js`,
//  `src/runtime/unified/workshopUrlState.js`, Workshop & Universes dogfooding parity).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  EM_DEFAULT_MAX,
  EM_DEFAULT_MIN,
  EM_LOG10_MAX,
  EM_LOG10_MIN,
  EM_SENSOR_PRESETS,
  EM_SENSOR_PRESET_ORDER,
  EM_SENSOR_WGSL,
  buildEmSensorWgsl,
  createDefaultEmSensorState,
  formatEmSensorQueryParam,
  formatEmSensorReadout,
  formatEmSensorShortBadge,
  formatEmWavelengthShort,
  normalizeEmSensorWindow,
  packEmSensorUniformVec4,
  parseEmSensorQueryParam,
  resolveEmSensorPreset
} from '../src/visualization/ulgEmSpectrumWgsl.js';
import {
  buildWorkshopPresetUrl,
  buildWorkshopRelativePresetHref,
  parseWorkshopUrlOptions
} from '../src/runtime/unified/workshopUrlState.js';

test('Shared EM Sensor presets, wavelength formatting, window clamping, and GPU uniform packing', () => {
  const def = createDefaultEmSensorState();
  assert.equal(def.active, false);
  assert.equal(def.preset, 'vis');
  assert.equal(def.log10LambdaMin, EM_DEFAULT_MIN);
  assert.equal(def.log10LambdaMax, EM_DEFAULT_MAX);
  assert.deepEqual(packEmSensorUniformVec4(def), [EM_DEFAULT_MIN, EM_DEFAULT_MAX, 0.0, 1.0]);
  assert.equal(formatEmSensorShortBadge(def), 'VIS');
  assert.match(formatEmSensorReadout(def), /Human Visible/i);

  // All 7 canonical presets resolve cleanly with strict ordering min < max inside [-13, +1]
  assert.equal(EM_SENSOR_PRESET_ORDER.length, 7);
  for (const key of EM_SENSOR_PRESET_ORDER) {
    const p = resolveEmSensorPreset(key);
    assert.ok(p, `Preset ${key} must resolve`);
    assert.equal(p.preset, key);
    assert.equal(p.active, key !== 'vis');
    assert.ok(p.log10LambdaMin >= EM_LOG10_MIN && p.log10LambdaMax <= EM_LOG10_MAX);
    assert.ok(p.log10LambdaMax - p.log10LambdaMin >= 0.15);
    const vec = packEmSensorUniformVec4(p);
    assert.equal(vec[2], key === 'vis' ? 0.0 : 1.0);
  }

  // Clamping & NaN resilience
  const clamped = normalizeEmSensorWindow(-99, 99, { active: true, gain: 99 });
  assert.equal(clamped.log10LambdaMin, EM_LOG10_MIN);
  assert.equal(clamped.log10LambdaMax, EM_LOG10_MAX);
  assert.equal(clamped.gain, 4.0);

  const narrow = normalizeEmSensorWindow(-5.0, -5.0, { active: true });
  assert.ok(narrow.log10LambdaMax - narrow.log10LambdaMin >= 0.149);

  const nanSafe = normalizeEmSensorWindow(NaN, undefined);
  assert.equal(nanSafe.log10LambdaMin, EM_DEFAULT_MIN);
  assert.equal(nanSafe.log10LambdaMax, EM_DEFAULT_MAX);
  assert.equal(nanSafe.active, false);

  // Wavelength short formatter across all 14 decades
  assert.match(formatEmWavelengthShort(-12.5), /pm$/);
  assert.match(formatEmWavelengthShort(-7.0), /nm$/);
  assert.match(formatEmWavelengthShort(-5.0), /μm$/);
  assert.match(formatEmWavelengthShort(-2.5), /mm$/);
  assert.match(formatEmWavelengthShort(-0.68), /cm$/);
  assert.match(formatEmWavelengthShort(0.5), /m$/);
});

test('Workshop ?em= URL persistence round-trips presets and custom spectral windows cleanly', () => {
  const fakePresets = [
    { id: 'fission-reactor-turbine', name: 'Fission Reactor' },
    { id: 'electric-motor-cart', name: 'Electric Cart' }
  ];

  // Default Human Visible omits ?em= from URL
  const visUrl = buildWorkshopPresetUrl('https://localhost/workshop.html', {
    presetId: 'fission-reactor-turbine',
    emSensor: createDefaultEmSensorState()
  });
  assert.equal(visUrl.includes('em='), false);

  // Named preset round-trip (?em=xray)
  const xrayState = resolveEmSensorPreset('xray');
  const xrayUrl = buildWorkshopPresetUrl('https://localhost/workshop.html', {
    presetId: 'fission-reactor-turbine',
    sim: true,
    emSensor: xrayState
  });
  assert.match(xrayUrl, /[?&]em=xray\b/);
  const parsedXray = parseWorkshopUrlOptions(new URL(xrayUrl).search, '', fakePresets);
  assert.equal(parsedXray.hasCustomEmSensor, true);
  assert.equal(parsedXray.emSensor.preset, 'xray');
  assert.equal(parsedXray.emSensor.active, true);
  assert.equal(parsedXray.emSensor.log10LambdaMin, EM_SENSOR_PRESETS.xray.min);

  // Custom dual-caret window round-trip (?em=-9.20,-4.40)
  const customState = normalizeEmSensorWindow(-9.2, -4.4, { active: true, preset: 'custom' });
  const relHref = buildWorkshopRelativePresetHref({
    presetId: 'electric-motor-cart',
    sim: true,
    emSensor: customState
  });
  assert.match(relHref, /em=-9\.20%2C-4\.40|em=-9\.20,-4\.40/);
  const qPart = relHref.slice(relHref.indexOf('?'));
  const parsedCustom = parseWorkshopUrlOptions(qPart, '', fakePresets);
  assert.equal(parsedCustom.emSensor.active, true);
  assert.equal(parsedCustom.emSensor.preset, 'custom');
  assert.ok(Math.abs(parsedCustom.emSensor.log10LambdaMin - (-9.2)) < 0.02);
  assert.ok(Math.abs(parsedCustom.emSensor.log10LambdaMax - (-4.4)) < 0.02);

  // Format helper returns null on inactive visible default
  assert.equal(formatEmSensorQueryParam(createDefaultEmSensorState()), null);
  assert.equal(parseEmSensorQueryParam('invalid-band'), null);
});

test('Strict ULG Dogfooding: single canonical EM sensor WGSL shared across Universes, Workshop, and Unified MPM with zero innerHTML', () => {
  const wgslCam = EM_SENSOR_WGSL;
  const wgslFr = buildEmSensorWgsl('fr.em_sensor');
  const wgslRu = buildEmSensorWgsl('ru.em_sensor');

  assert.match(wgslCam, /if\s*\(cam\.em_sensor\.z\s*<\s*0\.5\)\s*\{\s*return vis_rgb;/);
  assert.match(wgslFr, /if\s*\(fr\.em_sensor\.z\s*<\s*0\.5\)\s*\{\s*return vis_rgb;/);
  assert.match(wgslRu, /if\s*\(ru\.em_sensor\.z\s*<\s*0\.5\)\s*\{\s*return vis_rgb;/);

  const widgetSrc = readFileSync(new URL('../src/demos/ulgEmSpectrumSensor.js', import.meta.url), 'utf8');
  assert.equal(/innerHTML/.test(widgetSrc), false, 'ulgEmSpectrumSensor.js must use strict DOM APIs with zero innerHTML');

  const univRendSrc = readFileSync(new URL('../src/demos/ulgUniversesRenderer.js', import.meta.url), 'utf8');
  assert.match(univRendSrc, /from\s+['"]\.\.\/visualization\/ulgEmSpectrumWgsl\.js['"]/, 'ulgUniversesRenderer.js must dogfood shared EM_SENSOR_WGSL');
  assert.equal(/fn\s+em_planck_response\s*\(/.test(univRendSrc), false, 'ulgUniversesRenderer.js must NOT duplicate inline em_planck_response WGSL');

  const wsRendSrc = readFileSync(new URL('../src/demos/ulgWorkshopRenderer.js', import.meta.url), 'utf8');
  assert.match(wsRendSrc, /buildEmSensorWgsl\s*\(\s*['"]fr\.em_sensor['"]\s*\)/, 'ulgWorkshopRenderer.js must dogfood shared buildEmSensorWgsl');

  const uniRendSrc = readFileSync(new URL('../src/runtime/unified/unifiedWorldRenderer.js', import.meta.url), 'utf8');
  assert.match(uniRendSrc, /buildEmSensorWgsl\s*\(\s*['"]ru\.em_sensor['"]\s*\)/, 'unifiedWorldRenderer.js must dogfood shared buildEmSensorWgsl');

  // Gamma volumetric optics invariants: downward-sloping gamma weight, column-depth scaling, and ellipsoidal fade
  assert.match(wgslFr, /let\s+w_gam\s*=.*smoothstep\(/, 'Gamma band mapping must use downward-sloping w_gam');
  assert.match(wsRendSrc, /let\s+is_gamma_band_v\s*=/, 'ulgWorkshopRenderer.js must guard gamma volumetric emission via is_gamma_band_v');
  assert.match(wsRendSrc, /let\s+rad_col_scale\s*=/, 'ulgWorkshopRenderer.js must scale radiative volumetric optical depth by coarse cell size');
  assert.match(wsRendSrc, /let\s+r_ellip\s*=/, 'ulgWorkshopRenderer.js must apply ellipsoidal outer fade to eliminate cube/roof cutoffs');
});

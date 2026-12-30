// ============================================================================
// ULG Shared Full-Spectrum Dual-Caret EM Sensor Stack Widget
// Re-exports canonical math/presets/WGSL from `../visualization/ulgEmSpectrumWgsl.js`
// and provides ONE reusable strict-DOM dual-caret interactive UI control.
// ============================================================================

import {
  EM_DEFAULT_MAX,
  EM_DEFAULT_MIN,
  EM_LOG10_MAX,
  EM_LOG10_MIN,
  EM_LOG10_SPAN,
  EM_MIN_WINDOW_DECADES,
  EM_SENSOR_PRESETS,
  EM_SENSOR_PRESET_ORDER,
  EM_SENSOR_WGSL,
  ULG_EM_SPECTRUM_WGSL_SCHEMA,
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
} from '../visualization/ulgEmSpectrumWgsl.js';

export const ULG_EM_SPECTRUM_SENSOR_SCHEMA = 'ulg.em-spectrum-sensor.v1';

export {
  EM_DEFAULT_MAX,
  EM_DEFAULT_MIN,
  EM_LOG10_MAX,
  EM_LOG10_MIN,
  EM_LOG10_SPAN,
  EM_MIN_WINDOW_DECADES,
  EM_SENSOR_PRESETS,
  EM_SENSOR_PRESET_ORDER,
  EM_SENSOR_WGSL,
  ULG_EM_SPECTRUM_WGSL_SCHEMA,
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
};

/**
 * Mount ULG's reusable strict-DOM (`createElement` + `textContent`) Full-Spectrum Dual-Caret EM Sensor Stack widget
 * inside `container`. Supports pointer-capture drag of λ_min caret, λ_max caret, or the
 * whole spectral passband window, keyboard arrow nudging, gain slider, and all 7 presets.
 */
export function mountEmSpectrumSensorWidget(container, {
  initialState = null,
  showGain = true,
  lightSwitchesOnly = false,
  bandEditor = null,
  tipText = '',
  idPrefix = 'ulg-em',
  onChange = null,
  fieldLines = null,
  roomLights = null,
  blackbodyLights = null
} = {}) {
  if (!container) {
    throw new Error('mountEmSpectrumSensorWidget requires a valid DOM container');
  }
  const doc = container.ownerDocument;
  const abortCtrl = new AbortController();
  const sig = abortCtrl.signal;

  const mk = (tag, attrs = null, text = null) => {
    const node = doc.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== null && v !== undefined) node.setAttribute(k, String(v));
      }
    }
    if (text !== null && text !== undefined) node.textContent = String(text);
    return node;
  };

  let state = initialState
    ? normalizeEmSensorWindow(initialState.log10LambdaMin, initialState.log10LambdaMax, {
      active: initialState.active,
      preset: initialState.preset,
      gain: initialState.gain
    })
    : createDefaultEmSensorState();

  const root = mk('div', { class: 'ulg-em-widget', id: `${idPrefix}-widget` });

  const head = mk('div', { class: 'ulg-em-head' });
  const readoutEl = mk('span', { class: 'ulg-em-readout', id: `${idPrefix}-readout` }, formatEmSensorReadout(state));
  head.appendChild(readoutEl);
  root.appendChild(head);

  const trackEl = mk('div', {
    class: 'ulg-em-track',
    id: `${idPrefix}-track`,
    title: 'Drag left/right carets [λ_min, λ_max] or slide the spectral window across 14 decades of EM wavelengths'
  });
  const windowEl = mk('div', { class: 'ulg-em-window', id: `${idPrefix}-window` });
  const caretMinEl = mk('div', {
    class: 'ulg-em-caret',
    id: `${idPrefix}-caret-min`,
    role: 'slider',
    tabindex: '0',
    'aria-label': 'Short-wavelength caret λ_min (log10 meters)',
    'aria-valuemin': String(EM_LOG10_MIN),
    'aria-valuemax': String(EM_LOG10_MAX),
    title: 'Short-wavelength caret λ_min (Violet/Blue)'
  }, '◀');
  const caretMaxEl = mk('div', {
    class: 'ulg-em-caret',
    id: `${idPrefix}-caret-max`,
    role: 'slider',
    tabindex: '0',
    'aria-label': 'Long-wavelength caret λ_max (log10 meters)',
    'aria-valuemin': String(EM_LOG10_MIN),
    'aria-valuemax': String(EM_LOG10_MAX),
    title: 'Long-wavelength caret λ_max (Red)'
  }, '▶');
  trackEl.append(windowEl, caretMinEl, caretMaxEl);
  root.appendChild(trackEl);

  const ticksEl = mk('div', { class: 'ulg-em-ticks' });
  const tickSpecs = [
    ['γ 10⁻¹³m', false],
    ['X-Ray', false],
    ['UV', false],
    ['VIS', true],
    ['IR', false],
    ['μW', false],
    ['Radio 10m', false]
  ];
  for (const [txt, isVis] of tickSpecs) {
    ticksEl.appendChild(mk('span', isVis ? { class: 'ulg-em-tick-vis' } : null, txt));
  }
  root.appendChild(ticksEl);
  if (bandEditor) root.appendChild(bandEditor);

  const secLbl = mk('div', { class: 'ulg-em-section-label' }, 'Spectral Band Presets');
  root.appendChild(secLbl);

  const presetsEl = mk('div', { class: 'ulg-em-presets', id: `${idPrefix}-presets`, role: 'group', 'aria-label': 'EM Spectral Band Presets' });
  const presetButtons = new Map();
  for (const key of EM_SENSOR_PRESET_ORDER) {
    const p = EM_SENSOR_PRESETS[key];
    const btn = mk('button', {
      type: 'button',
      'data-em-preset': key,
      title: p.label,
      'aria-pressed': state.preset === key ? 'true' : 'false'
    }, p.buttonLabel);
    btn.addEventListener('click', () => {
      setPreset(key);
    }, { signal: sig });
    presetsEl.appendChild(btn);
    presetButtons.set(key, btn);
  }
  root.appendChild(presetsEl);

  let gainInput = null;
  let gainReadout = null;
  if (showGain) {
    const gainRow = mk('div', { class: 'ulg-em-gain-row' });
    const gainHdr = mk('div', { class: 'ulg-em-gain-head' });
    gainHdr.appendChild(mk('label', { for: `${idPrefix}-gain` }, 'Sensor Gain / Exposure'));
    gainReadout = mk('span', { class: 'ulg-em-gain-val', id: `${idPrefix}-gain-val` }, `${state.gain.toFixed(2)}×`);
    gainHdr.appendChild(gainReadout);
    gainInput = mk('input', {
      id: `${idPrefix}-gain`,
      type: 'range',
      min: '0.3',
      max: '3.0',
      step: '0.05',
      value: String(state.gain),
      'aria-label': 'EM Sensor Exposure Gain'
    });
    gainInput.addEventListener('input', () => {
      const nextG = Number(gainInput.value);
      setWindow(state.log10LambdaMin, state.log10LambdaMax, {
        active: state.active,
        preset: state.preset,
        gain: nextG
      });
    }, { signal: sig });
    gainRow.append(gainHdr, gainInput);
    root.appendChild(gainRow);
  }

  let flState = fieldLines
    ? {
      enabled: Boolean(fieldLines.enabled),
      mode: fieldLines.mode === 'b' || fieldLines.mode === 'j' ? fieldLines.mode : 'both'
    }
    : null;
  let flToggleInput = null;
  let flModeButtons = null;
  let flLegendEl = null;

  if (flState) {
    const flBox = mk('div', { class: 'ulg-em-fieldlines', id: `${idPrefix}-field-lines-box` });
    const flRow = mk('div', { class: 'ulg-em-fl-row' });
    const flLabel = mk('label', { class: 'ulg-em-fl-toggle', for: `${idPrefix}-field-lines-toggle` });
    flToggleInput = mk('input', {
      id: `${idPrefix}-field-lines-toggle`,
      type: 'checkbox',
      'aria-label': 'Show 3D EM Field Lines'
    });
    flToggleInput.checked = flState.enabled;
    const flTitle = mk('span', null, '3D EM Field Lines');
    flLabel.append(flToggleInput, flTitle);

    const flModes = mk('div', {
      class: 'ulg-em-fl-modes',
      role: 'group',
      'aria-label': 'EM Field Line Vector Selection'
    });
    flModeButtons = new Map();
    for (const [mKey, mLabel, mTitle] of [
      ['b', 'B', 'Magnetic flux density B streamlines (Tesla)'],
      ['j', 'J', 'Electric current density J streamlines (A/m²)'],
      ['both', 'B+J', 'Both magnetic B and current J streamlines']
    ]) {
      const mBtn = mk('button', {
        type: 'button',
        'data-em-fl-mode': mKey,
        title: mTitle,
        'aria-pressed': flState.mode === mKey ? 'true' : 'false'
      }, mLabel);
      mBtn.addEventListener('click', () => {
        setFieldLinesState({ enabled: true, mode: mKey }, { silent: false });
      }, { signal: sig });
      flModes.appendChild(mBtn);
      flModeButtons.set(mKey, mBtn);
    }
    flToggleInput.addEventListener('change', () => {
      setFieldLinesState({ enabled: Boolean(flToggleInput.checked), mode: flState.mode }, { silent: false });
    }, { signal: sig });

    flLegendEl = mk(
      'div',
      { class: 'ulg-em-fl-legend', id: `${idPrefix}-field-lines-legend` },
      fieldLines.hint || 'Live GPU streamlines: B (cyan→gold) · J (magenta→amber)'
    );
    flRow.append(flLabel, flModes);
    flBox.append(flRow, flLegendEl);
    root.appendChild(flBox);
  }

  let rlState = roomLights ? { lightsOut: Boolean(roomLights.lightsOut) } : null;
  let rlToggleInput = null;
  let rlButtons = null;
  let rlLegendEl = null;

  if (rlState) {
    const rlBox = mk('div', { class: 'ulg-em-fieldlines', id: `${idPrefix}-lights-out-box` });
    const rlRow = mk('div', { class: 'ulg-em-fl-row' });
    const rlLabel = mk('label', { class: 'ulg-em-fl-toggle', for: `${idPrefix}-lights-out-toggle` });
    rlToggleInput = mk('input', {
      id: `${idPrefix}-lights-out-toggle`,
      type: 'checkbox',
      'aria-label': 'Turn out lab room lights (Darkroom mode)'
    });
    rlToggleInput.checked = rlState.lightsOut;
    rlLabel.append(rlToggleInput, mk('span', null, '🌙 Lights Out'));

    const rlModes = mk('div', {
      class: 'ulg-em-fl-modes',
      role: 'group',
      'aria-label': 'Lab Room Illumination'
    });
    rlButtons = new Map();
    for (const [isOut, bLabel, bTitle] of lightSwitchesOnly ? [] : [
      [false, 'Room On', 'Keep overhead lab lighting on'],
      [true, 'Darkroom', 'Turn out overhead lab lights so only live emissions glow']
    ]) {
      const bEl = mk('button', {
        type: 'button',
        'data-em-lights': isOut ? 'off' : 'on',
        title: bTitle,
        'aria-pressed': rlState.lightsOut === isOut ? 'true' : 'false'
      }, bLabel);
      bEl.addEventListener('click', () => {
        setLightsOutState(isOut, { silent: false });
      }, { signal: sig });
      rlModes.appendChild(bEl);
      rlButtons.set(isOut, bEl);
    }
    rlToggleInput.addEventListener('change', () => {
      setLightsOutState(Boolean(rlToggleInput.checked), { silent: false });
    }, { signal: sig });

    rlLegendEl = mk(
      'div',
      { class: 'ulg-em-fl-legend', id: `${idPrefix}-lights-out-legend` },
      roomLights.hint || 'Turns off overhead lab lighting so only real thermal, plasma, Cherenkov & EM emissions glow'
    );
    rlRow.appendChild(rlLabel);
    if (!lightSwitchesOnly) rlRow.appendChild(rlModes);
    rlBox.append(rlRow, rlLegendEl);
    root.appendChild(rlBox);
  }

  let bbState = blackbodyLights ? { enabled: Boolean(blackbodyLights.enabled) } : null;
  let bbToggleInput = null;
  let bbButtons = null;
  let bbLegendEl = null;

  if (bbState) {
    const bbBox = mk('div', { class: 'ulg-em-fieldlines', id: `${idPrefix}-bb-lights-box` });
    const bbRow = mk('div', { class: 'ulg-em-fl-row' });
    const bbLabel = mk('label', { class: 'ulg-em-fl-toggle', for: `${idPrefix}-bb-lights-toggle` });
    bbToggleInput = mk('input', {
      id: `${idPrefix}-bb-lights-toggle`,
      type: 'checkbox',
      'aria-label': 'Enable spectral blackbody point lights from glowing bodies'
    });
    bbToggleInput.checked = bbState.enabled;
    bbLabel.append(bbToggleInput, mk('span', null, '🔥 Blackbody Lights'));

    const bbModes = mk('div', {
      class: 'ulg-em-fl-modes',
      role: 'group',
      'aria-label': 'Blackbody Point Lights'
    });
    bbButtons = new Map();
    for (const [isOn, bLabel, bTitle] of lightSwitchesOnly ? [] : [
      [true, 'On', 'Glowing bodies & fireballs cast Planck spectral point lights'],
      [false, 'Off', 'Disable point lights cast by blackbody radiation']
    ]) {
      const bEl = mk('button', {
        type: 'button',
        'data-em-bb-lights': isOn ? 'on' : 'off',
        title: bTitle,
        'aria-pressed': bbState.enabled === isOn ? 'true' : 'false'
      }, bLabel);
      bEl.addEventListener('click', () => {
        setBlackbodyLightsState(isOn, { silent: false });
      }, { signal: sig });
      bbModes.appendChild(bEl);
      bbButtons.set(isOn, bEl);
    }
    bbToggleInput.addEventListener('change', () => {
      setBlackbodyLightsState(Boolean(bbToggleInput.checked), { silent: false });
    }, { signal: sig });

    bbLegendEl = mk(
      'div',
      { class: 'ulg-em-fl-legend', id: `${idPrefix}-bb-lights-legend` },
      blackbodyLights.hint || 'Glowing objects & fireballs cast Planck spectral point lights matching their emission temperature'
    );
    bbRow.appendChild(bbLabel);
    if (!lightSwitchesOnly) bbRow.appendChild(bbModes);
    bbBox.append(bbRow, bbLegendEl);
    root.appendChild(bbBox);
  }

  if (tipText) {
    const tipEl = mk('div', { class: 'ulg-em-tip' }, tipText);
    root.appendChild(tipEl);
  }

  container.replaceChildren(root);

  function syncUi() {
    const pMin = Math.max(0, Math.min(1, (state.log10LambdaMin - EM_LOG10_MIN) / EM_LOG10_SPAN)) * 100;
    const pMax = Math.max(0, Math.min(1, (state.log10LambdaMax - EM_LOG10_MIN) / EM_LOG10_SPAN)) * 100;
    caretMinEl.style.left = `${pMin.toFixed(2)}%`;
    caretMaxEl.style.left = `${pMax.toFixed(2)}%`;
    caretMinEl.setAttribute('aria-valuetext', formatEmWavelengthShort(state.log10LambdaMin));
    caretMaxEl.setAttribute('aria-valuetext', formatEmWavelengthShort(state.log10LambdaMax));
    caretMinEl.setAttribute('aria-valuenow', state.log10LambdaMin.toFixed(2));
    caretMaxEl.setAttribute('aria-valuenow', state.log10LambdaMax.toFixed(2));
    windowEl.style.left = `${pMin.toFixed(2)}%`;
    windowEl.style.width = `${Math.max(0.8, pMax - pMin).toFixed(2)}%`;
    readoutEl.textContent = formatEmSensorReadout(state);
    for (const [key, btn] of presetButtons.entries()) {
      const isCur = key === state.preset;
      btn.classList.toggle('active', isCur);
      btn.setAttribute('aria-pressed', isCur ? 'true' : 'false');
    }
    if (gainInput) {
      gainInput.value = state.gain.toFixed(2);
      gainInput.disabled = !state.active;
    }
    if (gainReadout) {
      gainReadout.textContent = `${state.gain.toFixed(2)}×`;
    }
    if (flState && flToggleInput) {
      flToggleInput.checked = Boolean(flState.enabled);
      if (flModeButtons) {
        for (const [mKey, mBtn] of flModeButtons.entries()) {
          const isCur = flState.enabled && flState.mode === mKey;
          mBtn.classList.toggle('active', isCur);
          mBtn.setAttribute('aria-pressed', isCur ? 'true' : 'false');
        }
      }
      if (flLegendEl) {
        flLegendEl.classList.toggle('active', Boolean(flState.enabled));
      }
    }
    if (rlState && rlToggleInput) {
      rlToggleInput.checked = Boolean(rlState.lightsOut);
      if (rlButtons) {
        for (const [isOut, bEl] of rlButtons.entries()) {
          const isCur = rlState.lightsOut === isOut;
          bEl.classList.toggle('active', isCur);
          bEl.setAttribute('aria-pressed', isCur ? 'true' : 'false');
        }
      }
      if (rlLegendEl) {
        rlLegendEl.classList.toggle('active', Boolean(rlState.lightsOut));
      }
    }
    if (bbState && bbToggleInput) {
      bbToggleInput.checked = Boolean(bbState.enabled);
      if (bbButtons) {
        for (const [isOn, bEl] of bbButtons.entries()) {
          const isCur = bbState.enabled === isOn;
          bEl.classList.toggle('active', isCur);
          bEl.setAttribute('aria-pressed', isCur ? 'true' : 'false');
        }
      }
      if (bbLegendEl) {
        bbLegendEl.classList.toggle('active', Boolean(bbState.enabled));
      }
    }
  }

  function setBlackbodyLightsState(nextEnabled, { silent = true } = {}) {
    if (!bbState) return false;
    bbState = { enabled: Boolean(nextEnabled) };
    syncUi();
    if (!silent && typeof blackbodyLights?.onChange === 'function') {
      blackbodyLights.onChange(bbState.enabled);
    }
    return bbState.enabled;
  }

  function setLightsOutState(nextLightsOut, { silent = true } = {}) {
    if (!rlState) return false;
    rlState = { lightsOut: Boolean(nextLightsOut) };
    syncUi();
    if (!silent && typeof roomLights?.onChange === 'function') {
      roomLights.onChange(rlState.lightsOut);
    }
    return rlState.lightsOut;
  }

  function setFieldLinesState(nextFl, { silent = true } = {}) {
    if (!flState || !nextFl) return flState ? { ...flState } : null;
    const nextEnabled = nextFl.enabled !== undefined ? Boolean(nextFl.enabled) : flState.enabled;
    const nextMode = nextFl.mode === 'b' || nextFl.mode === 'j' || nextFl.mode === 'both'
      ? nextFl.mode
      : flState.mode;
    flState = { enabled: nextEnabled, mode: nextMode };
    syncUi();
    if (!silent && typeof fieldLines?.onChange === 'function') {
      fieldLines.onChange({ ...flState });
    }
    return { ...flState };
  }

  function emit() {
    syncUi();
    if (typeof onChange === 'function') {
      onChange({ ...state });
    }
  }

  function setWindow(minLog10, maxLog10, { active = null, preset = 'custom', gain = state.gain, silent = false } = {}) {
    state = normalizeEmSensorWindow(minLog10, maxLog10, { active, preset, gain });
    if (silent) syncUi();
    else emit();
    return { ...state };
  }

  function setPreset(key, { gain = state.gain, silent = false } = {}) {
    const resolved = resolveEmSensorPreset(key, { gain });
    if (!resolved) return { ...state };
    state = resolved;
    if (silent) syncUi();
    else emit();
    return { ...state };
  }

  function setState(nextState, { silent = true } = {}) {
    if (!nextState) return { ...state };
    state = normalizeEmSensorWindow(nextState.log10LambdaMin, nextState.log10LambdaMax, {
      active: nextState.active,
      preset: nextState.preset,
      gain: nextState.gain
    });
    if (silent) syncUi();
    else emit();
    return { ...state };
  }

  let dragMode = null;
  let dragStartLog = 0;
  let dragOrigMin = EM_DEFAULT_MIN;
  let dragOrigMax = EM_DEFAULT_MAX;

  const clientXToLog10 = (clientX) => {
    const r = trackEl.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    return EM_LOG10_MIN + t * EM_LOG10_SPAN;
  };

  const startDrag = (mode, ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    dragMode = mode;
    dragStartLog = clientXToLog10(ev.clientX);
    dragOrigMin = state.log10LambdaMin;
    dragOrigMax = state.log10LambdaMax;
    try { trackEl.setPointerCapture?.(ev.pointerId); } catch {}
  };

  caretMinEl.addEventListener('pointerdown', (e) => startDrag('min', e), { signal: sig });
  caretMaxEl.addEventListener('pointerdown', (e) => startDrag('max', e), { signal: sig });
  windowEl.addEventListener('pointerdown', (e) => startDrag('window', e), { signal: sig });
  trackEl.addEventListener('pointerdown', (e) => {
    if (e.target === caretMinEl || e.target === caretMaxEl || e.target === windowEl) return;
    const clickLog = clientXToLog10(e.clientX);
    const dMin = Math.abs(clickLog - state.log10LambdaMin);
    const dMax = Math.abs(clickLog - state.log10LambdaMax);
    const mode = dMin <= dMax ? 'min' : 'max';
    startDrag(mode, e);
    if (mode === 'min') {
      setWindow(Math.min(clickLog, state.log10LambdaMax - EM_MIN_WINDOW_DECADES), state.log10LambdaMax, { active: true, preset: 'custom' });
    } else {
      setWindow(state.log10LambdaMin, Math.max(clickLog, state.log10LambdaMin + EM_MIN_WINDOW_DECADES), { active: true, preset: 'custom' });
    }
  }, { signal: sig });

  trackEl.addEventListener('pointermove', (e) => {
    if (!dragMode) return;
    const cur = clientXToLog10(e.clientX);
    if (dragMode === 'min') {
      setWindow(Math.min(cur, state.log10LambdaMax - EM_MIN_WINDOW_DECADES), state.log10LambdaMax, { active: true, preset: 'custom' });
    } else if (dragMode === 'max') {
      setWindow(state.log10LambdaMin, Math.max(cur, state.log10LambdaMin + EM_MIN_WINDOW_DECADES), { active: true, preset: 'custom' });
    } else if (dragMode === 'window') {
      const spanW = dragOrigMax - dragOrigMin;
      const delta = cur - dragStartLog;
      const nextMin = Math.max(EM_LOG10_MIN, Math.min(EM_LOG10_MAX - spanW, dragOrigMin + delta));
      setWindow(nextMin, nextMin + spanW, { active: true, preset: 'custom' });
    }
  }, { signal: sig });

  const endDrag = (e) => {
    if (!dragMode) return;
    dragMode = null;
    try { trackEl.releasePointerCapture?.(e.pointerId); } catch {}
  };
  trackEl.addEventListener('pointerup', endDrag, { signal: sig });
  trackEl.addEventListener('pointercancel', endDrag, { signal: sig });

  const onCaretKey = (which, ev) => {
    const step = ev.shiftKey ? 0.5 : 0.15;
    let delta = 0;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') delta = -step;
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') delta = step;
    else return;
    ev.preventDefault();
    if (which === 'min') {
      setWindow(Math.min(state.log10LambdaMin + delta, state.log10LambdaMax - EM_MIN_WINDOW_DECADES), state.log10LambdaMax, { active: true, preset: 'custom' });
    } else {
      setWindow(state.log10LambdaMin, Math.max(state.log10LambdaMax + delta, state.log10LambdaMin + EM_MIN_WINDOW_DECADES), { active: true, preset: 'custom' });
    }
  };
  caretMinEl.addEventListener('keydown', (e) => onCaretKey('min', e), { signal: sig });
  caretMaxEl.addEventListener('keydown', (e) => onCaretKey('max', e), { signal: sig });

  syncUi();

  return {
    schema: ULG_EM_SPECTRUM_SENSOR_SCHEMA,
    root,
    getState: () => ({ ...state }),
    setState,
    setWindow,
    setPreset,
    getFieldLinesState: () => (flState ? { ...flState } : null),
    setFieldLinesState,
    getLightsOutState: () => (rlState ? Boolean(rlState.lightsOut) : false),
    setLightsOutState,
    getBlackbodyLightsState: () => (bbState ? Boolean(bbState.enabled) : false),
    setBlackbodyLightsState,
    syncUi,
    dispose() {
      abortCtrl.abort();
      if (root.parentNode === container) {
        container.removeChild(root);
      }
    }
  };
}

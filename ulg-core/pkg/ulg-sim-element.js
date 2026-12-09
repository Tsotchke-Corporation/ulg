/**
 * @file ulg-sim-element.js
 * @brief Standards-compliant `<ulg-sim>` Web Component (`@tsotchkecorp/ulg-core/web-component`).
 *
 * Declarative attributes:
 *   - `scenario`:  simulation scenario identifier (default `"iron-ice-quench"`)
 *   - `engine`:    `"eshkol-sse1"` | `"legacy"` (default `"eshkol-sse1"`)
 *   - `particles`: active particle count (default `64`)
 *   - `autoplay`:  boolean attribute enabling animation loop in browser environments
 *
 * Methods:
 *   - `step(dt, substeps)` -> advances continuum operator, updates Shadow DOM,
 *     and dispatches `ulg-frame` & `ulg-receipt` CustomEvents
 *   - `reset()` -> deterministically resets simulation state & receipt
 *   - `getReceipt()` -> returns current RLVR-verified receipt object
 *
 * Strictly guarded so importing in Node.js / SSR without a DOM succeeds cleanly.
 */

import {
  DEFAULT_IRON_ROW,
  VALID_ENGINES,
  createContinuumOperator
} from './operators.js';

const HAS_DOM_ELEMENT = typeof globalThis.HTMLElement === 'function';
const BaseElement = HAS_DOM_ELEMENT
  ? globalThis.HTMLElement
  : class UlgNodeElementBase {
      constructor() {
        this._attrs = new Map();
        this._listeners = new Map();
        this.shadowRoot = null;
        this.isConnected = false;
      }
      getAttribute(name) {
        return this._attrs.has(name) ? this._attrs.get(name) : null;
      }
      setAttribute(name, value) {
        const oldVal = this.getAttribute(name);
        const nextVal = String(value);
        this._attrs.set(name, nextVal);
        if (typeof this.attributeChangedCallback === 'function' && oldVal !== nextVal) {
          this.attributeChangedCallback(name, oldVal, nextVal);
        }
      }
      hasAttribute(name) {
        return this._attrs.has(name);
      }
      removeAttribute(name) {
        const oldVal = this.getAttribute(name);
        this._attrs.delete(name);
        if (typeof this.attributeChangedCallback === 'function' && oldVal !== null) {
          this.attributeChangedCallback(name, oldVal, null);
        }
      }
      addEventListener(type, fn) {
        if (!this._listeners.has(type)) this._listeners.set(type, new Set());
        this._listeners.get(type).add(fn);
      }
      removeEventListener(type, fn) {
        this._listeners.get(type)?.delete(fn);
      }
      dispatchEvent(evt) {
        const set = this._listeners.get(evt?.type);
        if (set) {
          for (const fn of set) fn(evt);
        }
        return true;
      }
    };

function makeCustomEvent(type, detail) {
  if (typeof globalThis.CustomEvent === 'function') {
    return new globalThis.CustomEvent(type, {
      detail,
      bubbles: true,
      composed: true
    });
  }
  return { type, detail, bubbles: true, composed: true };
}

export class UlgSimElement extends BaseElement {
  static get observedAttributes() {
    return ['scenario', 'engine', 'particles', 'autoplay'];
  }

  constructor() {
    super();
    this._material = { ...DEFAULT_IRON_ROW };
    this._operator = null;
    this._rafId = null;
    this._hudEl = null;
    this._canvasEl = null;

    if (typeof this.attachShadow === 'function') {
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = [
        '<style>',
        ':host { display: block; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; border: 1px solid #2b3240; border-radius: 8px; overflow: hidden; background: #0d1117; color: #e6edf3; }',
        '.hud { display: flex; justify-content: space-between; gap: 12px; padding: 8px 12px; font-size: 12px; background: #161b22; border-bottom: 1px solid #2b3240; }',
        'canvas { display: block; width: 100%; height: 220px; background: #090d12; }',
        '</style>',
        '<div class="hud" part="hud">ULG 2.0 initializing...</div>',
        '<canvas part="viewport" width="480" height="220"></canvas>'
      ].join('');
      this._hudEl = root.querySelector('.hud');
      this._canvasEl = root.querySelector('canvas');
    }
    // Defer initial _rebuildOperator() to connectedCallback() / first operator access
  }

  get scenario() {
    return this.getAttribute('scenario') || 'iron-ice-quench';
  }

  set scenario(val) {
    this.setAttribute('scenario', String(val));
  }

  get engine() {
    const raw = this.getAttribute('engine') || 'eshkol-sse1';
    return VALID_ENGINES.includes(raw) ? raw : 'eshkol-sse1';
  }

  set engine(val) {
    if (!VALID_ENGINES.includes(val)) {
      throw new RangeError(`<ulg-sim> invalid engine="${val}"; expected "eshkol-sse1" or "legacy"`);
    }
    this.setAttribute('engine', val);
  }

  get particles() {
    const n = Number(this.getAttribute('particles'));
    return Number.isFinite(n) && n >= 2 ? Math.min(4096, Math.floor(n)) : 64;
  }

  set particles(val) {
    this.setAttribute('particles', String(Math.max(2, Math.floor(Number(val) || 64))));
  }

  get autoplay() {
    return this.hasAttribute('autoplay') && this.getAttribute('autoplay') !== 'false';
  }

  set autoplay(flag) {
    if (flag) this.setAttribute('autoplay', '');
    else this.removeAttribute('autoplay');
  }

  setMaterial(materialObj) {
    if (materialObj && typeof materialObj === 'object') {
      this._material = { ...DEFAULT_IRON_ROW, ...materialObj };
      if (this._operator !== null || this.isConnected) {
        this._rebuildOperator();
      }
    }
  }

  _ensureOperator() {
    if (!this._operator) {
      this._rebuildOperator();
    }
    return this._operator;
  }

  _rebuildOperator() {
    this._operator = createContinuumOperator({
      scenario: this.scenario,
      engine: this.engine,
      particles: this.particles,
      material: this._material
    });
    this._renderHud(this._operator.getReceipt());
  }

  _renderHud(receipt) {
    if (this._hudEl && receipt) {
      this._hudEl.textContent =
        `scenario=${receipt.scenario} | engine=${receipt.engine} | ` +
        `N=${receipt.particleCount} | step=${receipt.step} | ` +
        `T=${receipt.meanTempK.toFixed(1)}K | drift=${receipt.conservationDriftRel.toExponential(2)} | ` +
        `RLVR=${receipt.rlvrPass ? 'PASS' : 'FAIL'}`;
    }
  }

  connectedCallback() {
    if (!HAS_DOM_ELEMENT) this.isConnected = true;
    this._rebuildOperator();
    if (this.autoplay) {
      this.start();
    }
  }

  disconnectedCallback() {
    if (!HAS_DOM_ELEMENT) this.isConnected = false;
    this.stop();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === 'autoplay') {
      if (this.autoplay) this.start();
      else this.stop();
      return;
    }
    if (name === 'scenario' || name === 'engine' || name === 'particles') {
      if (this._operator !== null || this.isConnected) {
        this._rebuildOperator();
      }
    }
  }

  start() {
    if (
      !this.isConnected ||
      this._rafId !== null ||
      typeof globalThis.requestAnimationFrame !== 'function'
    ) {
      return;
    }
    const tick = () => {
      if (!this.isConnected || !this.autoplay) {
        this._rafId = null;
        return;
      }
      this.step(1e-4, 1);
      this._rafId = globalThis.requestAnimationFrame(tick);
    };
    this._rafId = globalThis.requestAnimationFrame(tick);
  }

  stop() {
    if (this._rafId !== null && typeof globalThis.cancelAnimationFrame === 'function') {
      globalThis.cancelAnimationFrame(this._rafId);
    }
    this._rafId = null;
  }

  reset() {
    const receipt = this._ensureOperator().reset();
    this._renderHud(receipt);
    this.dispatchEvent(makeCustomEvent('ulg-receipt', receipt));
    return receipt;
  }

  step(dt = 1e-4, substeps = 1) {
    const { frame, receipt } = this._ensureOperator().step(dt, substeps);
    this._renderHud(receipt);
    this.dispatchEvent(makeCustomEvent('ulg-frame', frame));
    this.dispatchEvent(makeCustomEvent('ulg-receipt', receipt));
    return { frame, receipt };
  }

  getReceipt() {
    return this._ensureOperator().getReceipt();
  }
}

export function registerUlgSimElement(registry = globalThis.customElements) {
  if (
    HAS_DOM_ELEMENT &&
    registry &&
    typeof registry.define === 'function' &&
    typeof registry.get === 'function' &&
    !registry.get('ulg-sim')
  ) {
    registry.define('ulg-sim', UlgSimElement);
    return true;
  }
  return false;
}

registerUlgSimElement();

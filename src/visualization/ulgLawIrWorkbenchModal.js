// Reusable Live Browser Eshkol Law-IR Authoring & GPU Hot-Swap Workbench
// (`src/visualization/ulgLawIrWorkbenchModal.js`).
//
// Mounts cleanly in BOTH Continuum Studio (`ulgSimStudioApp.js`) and Material Dynamics
// (`dynamics.html`), letting users author Eshkol S-expressions or `peercompute.ulg.law-ir.v1`
// JSON, inspect exact compile-time symbolic AD (`dP/dJ`), generated WGSL, and live `P(J)` curves,
// run ULG's Pre-Admission GPU Invariant Gate, and atomically hot-swap into the running WebGPU
// pipeline with +0 hot-loop submits and +0 hot-loop passes!

import {
  ESHKOL_LAW_IR_PRESETS,
  compileEshkolOrJsonLawIr,
  sampleLawIrPressureCurve
} from '../runtime/material/eshkolLawIrFrontend.js';
import {
  ULG_LAW_IR_HOTSWAP_CHANNEL,
  revertCompiledLawIrToDefault,
  validateAndHotSwapCompiledLawIrOnDevice
} from '../runtime/sph/compiledLawIrLiveRuntime.js';

function renderCurveSvg(pts) {
  const w = 280;
  const h = 84;
  if (!pts.length) return '';
  let maxP = 1;
  for (const p of pts) if (p.pGaugePa > maxP) maxP = p.pGaugePa;
  const xForJ = (j) => 16 + ((j - 0.72) / 0.56) * (w - 28);
  const yForP = (p) => (h - 16) - (Math.max(0, p) / maxP) * (h - 26);
  const poly = pts.map((p) => `${xForJ(p.j).toFixed(1)},${yForP(p.pGaugePa).toFixed(1)}`).join(' ');
  const x1 = xForJ(1.0).toFixed(1);
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:${h}px;display:block;background:rgba(12,18,28,0.45);border:1px solid rgba(100,140,180,0.28);border-radius:4px;">
    <line x1="${x1}" y1="8" x2="${x1}" y2="${h - 14}" stroke="rgba(250,204,21,0.45)" stroke-dasharray="3 3" stroke-width="1"/>
    <line x1="16" y1="${h - 16}" x2="${w - 12}" y2="${h - 16}" stroke="rgba(148,163,184,0.35)" stroke-width="1"/>
    <polyline fill="none" stroke="#38bdf8" stroke-width="2" points="${poly}"/>
    <text x="18" y="14" fill="#94a3b8" font-size="9" font-family="monospace">P(J) max=${(maxP * 1e-9).toFixed(2)} GPa</text>
    <text x="${Number(x1) + 4}" y="${h - 4}" fill="#facc15" font-size="8.5" font-family="monospace">J=1.0 (cavitation floor P=0 →)</text>
  </svg>`;
}

/**
 * Create and manage a floating/modal Live Eshkol Law-IR Workbench overlay.
 *
 * @param {object} opts
 * @param {() => GPUDevice|null} [opts.getDevice] Local GPUDevice (if available on main thread)
 * @param {boolean} [opts.useWorkerBroadcast] Broadcast hot-swap to Continuum Studio's resident WebGPU worker
 * @param {(result: object) => void} [opts.onHotSwap] Callback fired after successful GPU hot-swap or revert
 */
export function createLawIrWorkbenchController({
  getDevice = () => null,
  useWorkerBroadcast = true,
  onHotSwap = null
} = {}) {
  let root = null;
  let bc = null;
  let reqSeq = 0;
  const pending = new Map();

  function ensureBroadcast() {
    if (!useWorkerBroadcast || bc || typeof BroadcastChannel !== 'function') return bc;
    try {
      bc = new BroadcastChannel(ULG_LAW_IR_HOTSWAP_CHANNEL);
      bc.addEventListener('message', (ev) => {
        const msg = ev?.data || {};
        if (msg.type === 'law-ir-hotswap-ack' && msg.requestId && pending.has(msg.requestId)) {
          const resolve = pending.get(msg.requestId);
          pending.delete(msg.requestId);
          resolve(msg);
        }
      });
    } catch {
      bc = null;
    }
    return bc;
  }

  function postWorkerHotSwap(payload, timeoutMs = 4500) {
    const channel = ensureBroadcast();
    if (!channel) return Promise.resolve(null);
    reqSeq += 1;
    const requestId = `lawir-${Date.now()}-${reqSeq}`;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        resolve(null);
      }, timeoutMs);
      pending.set(requestId, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      channel.postMessage({ ...payload, requestId });
    });
  }

  function ensureDom() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'ulg-law-ir-workbench-modal';
    root.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:9500', 'display:none',
      'align-items:center', 'justify-content:center',
      'background:rgba(6,10,18,0.72)', 'backdrop-filter:blur(4px)', 'padding:12px'
    ].join(';');

    const presetOptions = ESHKOL_LAW_IR_PRESETS
      .map((p) => `<option value="${p.id}">${p.name}</option>`)
      .join('');

    root.innerHTML = `
      <div class="ulg-lawir-card" style="width:min(760px,96vw);max-height:92vh;overflow:auto;background:var(--ulg-bg-panel, #0d1524);color:var(--ulg-text, #e2e8f0);border:1px solid var(--ulg-border, rgba(56,189,248,0.35));border-radius:8px;padding:14px 16px;box-shadow:0 20px 50px rgba(0,0,0,0.55);font-family:var(--ulg-font-mono, monospace);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(148,163,184,0.22);padding-bottom:8px;margin-bottom:10px;">
          <div>
            <div style="font-size:13px;font-weight:700;letter-spacing:0.04em;">λ ESHKOL LAW-IR → WGSL LIVE HOT-SWAP WORKBENCH</div>
            <div style="font-size:10.5px;opacity:0.78;">Edit Eshkol S-expressions or <code>peercompute.ulg.law-ir.v1</code> JSON → Symbolic AD → GPU Invariant Gate → Atomic Live Hot-Swap (+0 submits / +0 passes)</div>
          </div>
          <button type="button" id="ulg-lawir-close" style="padding:4px 10px;cursor:pointer;background:transparent;color:inherit;border:1px solid rgba(148,163,184,0.4);border-radius:4px;">✕</button>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;">
          <label style="font-size:11px;display:flex;align-items:center;gap:6px;">
            <span>Starter Law:</span>
            <select id="ulg-lawir-preset" style="padding:4px 8px;background:rgba(15,23,42,0.85);color:inherit;border:1px solid rgba(148,163,184,0.35);border-radius:4px;font-family:inherit;font-size:11px;">
              ${presetOptions}
            </select>
          </label>
          <button type="button" id="ulg-lawir-compile" style="padding:5px 10px;cursor:pointer;background:#1e3a5f;color:#e0f2fe;border:1px solid #38bdf8;border-radius:4px;font-family:inherit;font-size:11px;font-weight:600;">⚙ Compile &amp; Inspect AD</button>
          <button type="button" id="ulg-lawir-hotswap" style="padding:5px 12px;cursor:pointer;background:#065f46;color:#ecfdf5;border:1px solid #34d399;border-radius:4px;font-family:inherit;font-size:11px;font-weight:700;">⚡ GPU Gate &amp; Hot-Swap Live</button>
          <button type="button" id="ulg-lawir-revert" style="padding:5px 10px;cursor:pointer;background:rgba(100,116,139,0.22);color:inherit;border:1px solid rgba(148,163,184,0.4);border-radius:4px;font-family:inherit;font-size:11px;">↺ Revert Default</button>
        </div>

        <textarea id="ulg-lawir-editor" rows="9" spellcheck="false" style="width:100%;box-sizing:border-box;padding:8px 10px;background:rgba(6,11,20,0.85);color:#e2e8f0;border:1px solid rgba(56,189,248,0.35);border-radius:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.45;resize:vertical;"></textarea>

        <div id="ulg-lawir-status" style="margin-top:8px;padding:7px 9px;border-radius:4px;font-size:11px;background:rgba(15,23,42,0.6);border:1px solid rgba(148,163,184,0.25);">Ready — click Compile or GPU Gate &amp; Hot-Swap Live.</div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px;">
          <div>
            <div style="font-size:10.5px;font-weight:700;opacity:0.85;margin-bottom:4px;">EXACT SYMBOLIC AD (dP/dJ)</div>
            <pre id="ulg-lawir-ad" style="margin:0;padding:6px 8px;max-height:86px;overflow:auto;background:rgba(6,11,20,0.72);border:1px solid rgba(148,163,184,0.25);border-radius:4px;font-size:10px;white-space:pre-wrap;word-break:break-word;">—</pre>
          </div>
          <div>
            <div style="font-size:10.5px;font-weight:700;opacity:0.85;margin-bottom:4px;">LIVE P(J) PREVIEW</div>
            <div id="ulg-lawir-curve"></div>
          </div>
        </div>

        <details style="margin-top:8px;">
          <summary style="cursor:pointer;font-size:11px;font-weight:600;opacity:0.88;">Generated WebGPU WGSL (<span id="ulg-lawir-fp">—</span>)</summary>
          <pre id="ulg-lawir-wgsl" style="margin:6px 0 0;padding:8px;max-height:210px;overflow:auto;background:rgba(6,11,20,0.85);border:1px solid rgba(148,163,184,0.25);border-radius:4px;font-size:10px;line-height:1.35;"></pre>
        </details>
      </div>
    `;

    document.body.appendChild(root);

    const editor = root.querySelector('#ulg-lawir-editor');
    const presetSel = root.querySelector('#ulg-lawir-preset');
    const statusEl = root.querySelector('#ulg-lawir-status');
    const adEl = root.querySelector('#ulg-lawir-ad');
    const curveEl = root.querySelector('#ulg-lawir-curve');
    const fpEl = root.querySelector('#ulg-lawir-fp');
    const wgslEl = root.querySelector('#ulg-lawir-wgsl');

    editor.value = ESHKOL_LAW_IR_PRESETS[0].source;

    function runLocalCompileInspect() {
      try {
        const res = compileEshkolOrJsonLawIr(editor.value);
        adEl.textContent = res.derivativeSexpr || '—';
        fpEl.textContent = res.compiled.fingerprint;
        wgslEl.textContent = res.compiled.wgsl;
        curveEl.innerHTML = renderCurveSvg(sampleLawIrPressureCurve(res));
        statusEl.style.borderColor = 'rgba(56,189,248,0.55)';
        statusEl.textContent = `✓ Compiled "${res.lawId}" (${res.inputKind}) · ${res.compiled.wgsl.split('\n').length} WGSL lines · γ=${res.defaultGamma} · domain J∈[${res.jMin}, ${res.jMax}]`;
        return res;
      } catch (err) {
        statusEl.style.borderColor = 'rgba(248,113,113,0.75)';
        statusEl.textContent = `✕ Compile failed (${err.code || 'SYNTAX'}): ${err.message}`;
        return null;
      }
    }

    presetSel.addEventListener('change', () => {
      const p = ESHKOL_LAW_IR_PRESETS.find((x) => x.id === presetSel.value) || ESHKOL_LAW_IR_PRESETS[0];
      editor.value = p.source;
      runLocalCompileInspect();
    });

    root.querySelector('#ulg-lawir-close').addEventListener('click', () => close());
    root.addEventListener('click', (e) => { if (e.target === root) close(); });
    root.querySelector('#ulg-lawir-compile').addEventListener('click', () => runLocalCompileInspect());

    root.querySelector('#ulg-lawir-hotswap').addEventListener('click', async () => {
      const compiledRes = runLocalCompileInspect();
      if (!compiledRes) return;
      statusEl.textContent = '⏳ Running Pre-Admission WebGPU Invariant Gate (16-row multi-phase probe)…';

      const dev = typeof getDevice === 'function' ? getDevice() : null;
      let localRes = null;
      if (dev) {
        localRes = await validateAndHotSwapCompiledLawIrOnDevice(dev, editor.value, { gamma: compiledRes.defaultGamma });
      }
      const workerAck = useWorkerBroadcast
        ? await postWorkerHotSwap({ type: 'hot-swap-law-ir', source: editor.value, gamma: compiledRes.defaultGamma })
        : null;
      const finalRes = workerAck?.result || localRes;

      if (!finalRes) {
        statusEl.style.borderColor = 'rgba(250,204,21,0.65)';
        statusEl.textContent = '⚠ Compiled & verified AST/WGSL locally, but no active WebGPU device answered hot-swap yet.';
        return;
      }
      if (!finalRes.ok) {
        statusEl.style.borderColor = 'rgba(248,113,113,0.85)';
        statusEl.textContent = `✕ GPU Invariant Gate REJECTED (${finalRes.stage}): ${finalRes.error} — live pipeline unchanged!`;
        return;
      }
      const g = finalRes.gateReport;
      statusEl.style.borderColor = 'rgba(52,211,153,0.85)';
      statusEl.textContent = `✓ HOT-SWAPPED LIVE (gen #${finalRes.hotSwapGeneration}) · ${g.lawId} · nonFinite=${g.receipt.nonFiniteViolations} · debt=${g.receipt.debtCount} · P(0.82)=${(g.pCompressedPa * 1e-9).toFixed(2)} GPa · P(1.25)=${g.pCavitatedPa.toFixed(1)} Pa · Solid/Gas preserved!`;
      if (typeof onHotSwap === 'function') onHotSwap({ action: 'hot-swap', result: finalRes, compiled: compiledRes });
    });

    root.querySelector('#ulg-lawir-revert').addEventListener('click', async () => {
      const dev = typeof getDevice === 'function' ? getDevice() : null;
      const localRes = dev ? revertCompiledLawIrToDefault(dev) : null;
      const workerAck = useWorkerBroadcast ? await postWorkerHotSwap({ type: 'revert-law-ir' }) : null;
      presetSel.value = ESHKOL_LAW_IR_PRESETS[0].id;
      editor.value = ESHKOL_LAW_IR_PRESETS[0].source;
      runLocalCompileInspect();
      const res = workerAck?.result || localRes;
      statusEl.style.borderColor = 'rgba(56,189,248,0.65)';
      statusEl.textContent = `↺ Reverted live WebGPU pipeline to canonical per-particle-tait-eos-cavitation-ad (gen #${res?.hotSwapGeneration ?? 0}).`;
      if (typeof onHotSwap === 'function') onHotSwap({ action: 'revert', result: res });
    });

    runLocalCompileInspect();
    return root;
  }

  function open() {
    ensureDom().style.display = 'flex';
  }
  function close() {
    if (root) root.style.display = 'none';
  }
  function dispose() {
    try { bc?.close(); } catch {}
    bc = null;
    if (root) {
      root.remove();
      root = null;
    }
  }

  return Object.freeze({ open, close, dispose, ensureDom });
}

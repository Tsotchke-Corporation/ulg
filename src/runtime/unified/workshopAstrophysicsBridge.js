// Seamless Workshop <-> Astrophysics (`universes.html`) Machine Deployment Bridge
// (`src/runtime/unified/workshopAstrophysicsBridge.js`).
//
// Dual transport (works both when Workshop is opened inside `universes.html`'s modal iframe
// AND when Workshop is open in a separate same-origin browser tab):
//   1. `window.postMessage` (origin-verified) between embedded `./workshop.html?embedded=universes` iframe and parent.
//   2. `BroadcastChannel('ulg-workshop-universes-bridge-v1')` for same-origin tab-to-tab handoff.
//
// All transferred assemblies are strictly validated via `normalizeWorkshopAssembly`
// (`ulg.workshop.emergent-assembly.v1` — zero functional role tags, pure ULG Gate 1-2 materials + geometry).

import {
  ULG_WORKSHOP_ASSEMBLY_SCHEMA,
  normalizeWorkshopAssembly
} from './workshopAssemblyCompiler.js';

export const ULG_WORKSHOP_UNIVERSES_CHANNEL = 'ulg-workshop-universes-bridge-v1';
export const ULG_WORKSHOP_BRIDGE_MSG_DEPLOY = 'ulg-workshop-deploy-machine';
export const ULG_WORKSHOP_BRIDGE_MSG_PLANET_CTX = 'ulg-universes-planet-context';
export const ULG_WORKSHOP_BRIDGE_MSG_CLOSE = 'ulg-workshop-close-embedded';
export const ULG_WORKSHOP_BRIDGE_MSG_READY = 'ulg-workshop-embedded-ready';

function sanitizePlanetContext(ctx = {}) {
  if (!ctx || typeof ctx !== 'object') return null;
  return {
    planetName: String(ctx.planetName || 'Planet').slice(0, 64),
    gravityMS2: Math.max(0, Math.min(200, Number(ctx.gravityMS2) || 9.81)),
    surfaceTempK: Math.max(2.7, Math.min(4000, Number(ctx.surfaceTempK) || 288)),
    pressurePa: Math.max(0, Math.min(1e8, Number(ctx.pressurePa) || 101325)),
    rhoAtmKgM3: Math.max(0, Math.min(1000, Number(ctx.rhoAtmKgM3) || 1.225)),
    hasSolidCrust: ctx.hasSolidCrust !== false,
    deployPos: Array.isArray(ctx.deployPos) && ctx.deployPos.length === 3
      ? [Number(ctx.deployPos[0]) || 0, Number(ctx.deployPos[1]) || 0, Number(ctx.deployPos[2]) || 0]
      : [0, 0, 0],
    editMachineId: typeof ctx.editMachineId === 'string' ? ctx.editMachineId.slice(0, 64) : null
  };
}

/**
 * Client-side hook mounted inside `workshop.html`.
 * Detects `?embedded=universes`, receives planetary environment context & optional
 * re-edit assembly from `universes.html`, and sends validated assemblies back to deploy!
 */
export function createWorkshopSideAstrophysicsBridge({
  onPlanetContext = null,
  onLoadEditAssembly = null,
  signal = null
} = {}) {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const isEmbeddedFromUniverses = params.get('embedded') === 'universes';
  const sameOrigin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '*';

  let planetContext = isEmbeddedFromUniverses
    ? sanitizePlanetContext({
      planetName: params.get('planet') || 'World Surface',
      gravityMS2: Number(params.get('g')) || 9.81,
      surfaceTempK: Number(params.get('t')) || 288,
      pressurePa: Number(params.get('p')) || 101325,
      rhoAtmKgM3: Number(params.get('rho')) || 1.225
    })
    : null;

  let bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(ULG_WORKSHOP_UNIVERSES_CHANNEL);
    }
  } catch {
    bc = null;
  }

  const handleIncoming = (data) => {
    if (!data || typeof data !== 'object') return;
    if (data.type === ULG_WORKSHOP_BRIDGE_MSG_PLANET_CTX) {
      const ctx = sanitizePlanetContext(data.context);
      if (ctx) {
        planetContext = ctx;
        onPlanetContext?.(ctx);
      }
      if (data.editAssembly && typeof onLoadEditAssembly === 'function') {
        const norm = normalizeWorkshopAssembly(data.editAssembly);
        if (norm.parts.length > 0) onLoadEditAssembly(norm, ctx?.editMachineId || null);
      }
    }
  };

  const onWindowMessage = (ev) => {
    if (sameOrigin !== '*' && ev.origin && ev.origin !== sameOrigin) return;
    handleIncoming(ev.data);
  };
  const onBcMessage = (ev) => handleIncoming(ev.data);

  if (typeof window !== 'undefined') {
    window.addEventListener('message', onWindowMessage, signal ? { signal } : undefined);
  }
  if (bc) {
    bc.addEventListener('message', onBcMessage);
  }

  // Announce readiness to parent universes.html modal immediately
  if (isEmbeddedFromUniverses && typeof window !== 'undefined' && window.parent && window.parent !== window) {
    try {
      window.parent.postMessage({ type: ULG_WORKSHOP_BRIDGE_MSG_READY }, sameOrigin === 'null' ? '*' : sameOrigin);
    } catch {}
  }

  function deployAssemblyToWorld(assembly, { editMachineId = null } = {}) {
    const clean = normalizeWorkshopAssembly(assembly);
    if (clean.parts.length === 0) return { ok: false, reason: 'empty-assembly' };
    const payload = {
      type: ULG_WORKSHOP_BRIDGE_MSG_DEPLOY,
      schema: ULG_WORKSHOP_ASSEMBLY_SCHEMA,
      assembly: clean,
      editMachineId: editMachineId || planetContext?.editMachineId || null,
      planetContext,
      deployedAtMs: Date.now()
    };
    let sent = false;
    if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(payload, sameOrigin === 'null' ? '*' : sameOrigin);
        sent = true;
      } catch {}
    }
    if (bc) {
      try {
        bc.postMessage(payload);
        sent = true;
      } catch {}
    }
    return { ok: sent, assembly: clean };
  }

  function requestCloseEmbedded() {
    if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: ULG_WORKSHOP_BRIDGE_MSG_CLOSE }, sameOrigin === 'null' ? '*' : sameOrigin);
      } catch {}
    }
  }

  function dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('message', onWindowMessage);
    }
    if (bc) {
      try { bc.removeEventListener('message', onBcMessage); bc.close(); } catch {}
      bc = null;
    }
  }

  return {
    isEmbeddedFromUniverses,
    getPlanetContext: () => planetContext,
    deployAssemblyToWorld,
    requestCloseEmbedded,
    dispose
  };
}

/**
 * Host-side Workshop modal overlay & BroadcastChannel receiver mounted inside `universes.html`.
 * Uses strictly relative `./workshop.html?embedded=universes&...` (GitHub Pages safe!)
 * and explicitly calls `iframe.contentWindow.__ulgWorkshop?.dispose()` on close so the
 * secondary GPUDevice is cleanly destroyed with zero VRAM leak!
 */
export function createUniversesSideWorkshopBridge({
  onDeployAssembly = null,
  getTheme = () => 'section9',
  signal = null
} = {}) {
  const sameOrigin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '*';
  let modalEl = null;
  let iframeEl = null;
  let pendingContext = null;
  let pendingEditAssembly = null;
  let bc = null;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(ULG_WORKSHOP_UNIVERSES_CHANNEL);
    }
  } catch {
    bc = null;
  }

  const sendContextToIframe = () => {
    if (!iframeEl?.contentWindow || !pendingContext) return;
    const targetOrigin = sameOrigin === 'null' ? '*' : sameOrigin;
    try {
      iframeEl.contentWindow.postMessage({
        type: ULG_WORKSHOP_BRIDGE_MSG_PLANET_CTX,
        context: pendingContext,
        editAssembly: pendingEditAssembly
      }, targetOrigin);
      // Also forward current theme via canonical ExoWebTUI message
      iframeEl.contentWindow.postMessage({
        type: 'ulg-exowebtui-theme',
        themeId: getTheme()
      }, targetOrigin);
    } catch {}
  };

  let lastDeployTimestamp = 0;
  const handleIncoming = (data, fromIframe = false) => {
    if (!data || typeof data !== 'object') return;
    if (data.type === ULG_WORKSHOP_BRIDGE_MSG_READY && fromIframe) {
      sendContextToIframe();
      return;
    }
    if (data.type === ULG_WORKSHOP_BRIDGE_MSG_CLOSE && fromIframe) {
      closeModal();
      return;
    }
    if (data.type === ULG_WORKSHOP_BRIDGE_MSG_DEPLOY && data.assembly) {
      // Deduplicate dual postMessage + BroadcastChannel delivery of the exact same deployment
      const ts = Number(data.deployedAtMs) || Date.now();
      if (ts === lastDeployTimestamp) return;
      lastDeployTimestamp = ts;
      const clean = normalizeWorkshopAssembly(data.assembly);
      if (clean.parts.length > 0) {
        onDeployAssembly?.(clean, {
          editMachineId: data.editMachineId || null,
          planetContext: data.planetContext || pendingContext
        });
        if (modalEl && !modalEl.classList.contains('hidden')) {
          closeModal();
        }
      }
    }
  };

  const onWindowMessage = (ev) => {
    if (sameOrigin !== '*' && ev.origin && ev.origin !== sameOrigin) return;
    const fromIframe = Boolean(iframeEl && ev.source === iframeEl.contentWindow);
    handleIncoming(ev.data, fromIframe);
  };
  const onBcMessage = (ev) => handleIncoming(ev.data, false);

  if (typeof window !== 'undefined') {
    window.addEventListener('message', onWindowMessage, signal ? { signal } : undefined);
  }
  if (bc) {
    bc.addEventListener('message', onBcMessage);
  }

  function closeModal() {
    if (iframeEl) {
      try { iframeEl.contentWindow?.__ulgWorkshop?.dispose?.(); } catch {}
      iframeEl.src = 'about:blank';
      iframeEl.remove();
      iframeEl = null;
    }
    if (modalEl) {
      modalEl.classList.add('hidden');
      modalEl.remove();
      modalEl = null;
    }
  }

  function openWorkshopModal(planetCtx = {}, { editAssembly = null } = {}) {
    closeModal();
    pendingContext = sanitizePlanetContext(planetCtx) || sanitizePlanetContext({});
    pendingEditAssembly = editAssembly ? normalizeWorkshopAssembly(editAssembly) : null;

    const themeParam = getTheme() === 'paper-light' ? 'paper' : 'dark';
    const q = new URLSearchParams({
      embedded: 'universes',
      theme: themeParam,
      planet: pendingContext.planetName,
      g: pendingContext.gravityMS2.toFixed(2),
      t: pendingContext.surfaceTempK.toFixed(1),
      p: pendingContext.pressurePa.toFixed(0),
      rho: pendingContext.rhoAtmKgM3.toFixed(3)
    });

    // Strictly relative ./ URL so GitHub Pages subpath hosting works seamlessly!
    const src = `./workshop.html?${q.toString()}`;

    const overlay = document.createElement('div');
    overlay.id = 'uv-workshop-modal';
    overlay.className = 'uv-workshop-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'ULG 3D Material Workshop');

    const bar = document.createElement('div');
    bar.className = 'uv-workshop-modal-bar';

    const title = document.createElement('span');
    title.className = 'uv-workshop-modal-title';
    title.textContent = `ULG 3D MATERIAL WORKSHOP · ${pendingContext.planetName} (g=${pendingContext.gravityMS2.toFixed(2)} m/s², T=${pendingContext.surfaceTempK.toFixed(0)} K)`;

    const closeBtn = document.createElement('button');
    closeBtn.id = 'uv-workshop-modal-close';
    closeBtn.type = 'button';
    closeBtn.className = 'uv-workshop-modal-close';
    closeBtn.textContent = '✕ Return to World';
    closeBtn.addEventListener('click', () => closeModal());

    bar.append(title, closeBtn);

    const frame = document.createElement('iframe');
    frame.id = 'uv-workshop-iframe';
    frame.className = 'uv-workshop-iframe';
    frame.setAttribute('title', 'ULG 3D Material Workshop');
    frame.src = src;
    frame.addEventListener('load', () => sendContextToIframe());

    overlay.append(bar, frame);
    document.body.appendChild(overlay);
    modalEl = overlay;
    iframeEl = frame;
    return overlay;
  }

  function dispose() {
    closeModal();
    if (typeof window !== 'undefined') {
      window.removeEventListener('message', onWindowMessage);
    }
    if (bc) {
      try { bc.removeEventListener('message', onBcMessage); bc.close(); } catch {}
      bc = null;
    }
  }

  return {
    openWorkshopModal,
    closeModal,
    isOpen: () => Boolean(modalEl),
    dispose
  };
}

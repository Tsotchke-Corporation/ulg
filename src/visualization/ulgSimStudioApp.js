import './ulgSimStudioStyles.css';
import { initUlgExoWebTuiBridge } from '../demos/ulgExoWebTuiBridge.js';
import {
  SPH_PHASE_SCENARIO_PRESETS,
  sphPhaseScenarioPresetById
} from '../runtime/sphPhaseScenarioPresets.js';
import {
  allocateNextSphInitialBodyIdentity,
  clampSphInitialBodyToContainer,
  containerBoundsForFrame,
  deriveSphInitialBodySizeM,
  duplicateSphInitialBody,
  findNonOverlappingPlacementForBody,
  moveSphInitialBody,
  separateOverlappingSphInitialBodies
} from '../runtime/sphInitialBodies.js';
import { ELEMENT_MATERIAL_OPTIONS, MATERIAL_OPTIONS } from './sphMaterialOptions.js';
import {
  SPH_SCENE_LIGHTING_MODE_DARK_LAB,
  SPH_SCENE_LIGHTING_MODE_DEFAULT,
  normalizeSphSceneBackgroundColorHex
} from './sphPhaseScene.js';
import {
  clearSphLocalDerivedCaches,
  mountSphPhaseDemoOverlay,
  validateSphLocalBackgroundImageFile
} from './sphPhaseDemoMount.js';
import {
  SPH_BUNDLED_BACKGROUND_IMAGES,
  SPH_DEFAULT_BACKGROUND_IMAGE_URL,
  STUDIO_CUSTOM_TEMPLATES,
  autoResolveStagedConfigLayout,
  buildBlankCustomConfig,
  buildLaunchParamsFromStagedConfig,
  buildStagedConfigFromCustomTemplate,
  buildStagedConfigFromPreset,
  deriveSimulationLoadingStatus,
  fmtMeters,
  fmtTempC,
  hasSimulationUrlParams,
  normalizeSphBackgroundImageUrl,
  parseStagedConfigFromUrlSearchParams,
  roundNice,
  serializeStagedConfigToUrlSearchParams,
  totalParticlesOf,
  validateStagedSimulationConfig
} from './ulgSimStudioModel.js';
import {
  discoverGate1IsotopesForMaterial,
  resolveBodyIsotopeChannel
} from '../runtime/sph/sphNuclearCherenkovBridge.js';
import { createLawIrWorkbenchController } from './ulgLawIrWorkbenchModal.js';
import {
  adaptStudioLaunchParamsForCapabilities,
  probeUlgCapabilities,
  runUlgCapabilityBenchmark
} from '../runtime/ulgPeerComputeCapabilities.js';
import {
  ULG_STUDIO_ENGINE_MODES,
  createStudioEngineToggle
} from '../../ulg-view/browserWebGpuView.js';
import {
  createMpmStudioWorkerEngine,
  MPM_STUDIO_WORKER_ENGINE_SCHEMA
} from '../../ulg-core/runtime/mpmStudioWorkerEngine.js';
import {
  buildGate12IronIceMaterialBankFloat32
} from '../../ulg-core/operators/sse1Gate12Bridge.js';
import {
  ESHKOL_LIVE_LAW_PANEL_SCHEMA,
  mountEshkolLiveLawPanel
} from '../../ulg-view/eshkolLiveLawPanel.js';

export {
  buildBlankCustomConfig,
  buildLaunchParamsFromStagedConfig,
  buildStagedConfigFromPreset,
  deriveSimulationLoadingStatus,
  hasSimulationUrlParams,
  parseStagedConfigFromUrlSearchParams,
  serializeStagedConfigToUrlSearchParams,
  validateStagedSimulationConfig
};

const WALL_FACES = Object.freeze([
  ['xMin', 'Left (X−)'],
  ['xMax', 'Right (X+)'],
  ['yMin', 'Floor (Y−)'],
  ['yMax', 'Ceiling (Y+)'],
  ['zMin', 'Back (Z−)'],
  ['zMax', 'Front (Z+)']
]);

const CURATED_BG_SWATCHES = Object.freeze([
  ['#091018', 'Obsidian'],
  ['#101a24', 'Dark Lab'],
  ['#16222c', 'Slate'],
  ['#05080d', 'Deep Void'],
  ['#1e293b', 'Steel'],
  ['#f1f5f9', 'Studio Light']
]);

const FORWARD_LAW_TOGGLES = Object.freeze([
  ['gravity', 'Gravity'],
  ['thermal', 'Thermal & Phase Change'],
  ['reactions', 'Chemical Reactions'],
  ['viscosity', 'Viscosity'],
  ['surfaceTension', 'Surface Tension'],
  ['rigidSolids', 'Coherent Rigid Solids'],
  ['cohesiveFracture', 'Cohesive Fracture & Refreeze (SOL-5)'],
  ['multilevelSolids', 'Multilevel Solid Proxies (SOL-6)']
]);

const BODY_MECHANICS_MODE_OPTIONS = Object.freeze([
  ['auto', 'Auto (phase-admitted)'],
  ['rigid', 'Coherent Rigid Solid (SOL-1/5/6)'],
  ['deformable', 'Deformable Solid Carrier (SOL-4)'],
  ['continuum', 'Continuum MLS-MPM']
]);

function configSignature(config) {
  return JSON.stringify({
    presetId: config.presetId,
    engine: config.engine || ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1,
    boxDimensionsM: config.boxDimensionsM,
    wallModel: config.wallModel,
    walls: config.walls,
    environment: config.environment,
    laws: config.laws,
    bodies: config.bodies
  });
}

function openPeriodicTableDialog({ root, currentValue, title, onSelect }) {
  root.querySelector('.ulg-pt-backdrop')?.remove();
  const backdrop = document.createElement('div');
  backdrop.className = 'ulg-pt-backdrop';
  const dialog = document.createElement('section');
  dialog.className = 'ulg-pt-modal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', `Periodic table for ${title}`);

  const head = document.createElement('div');
  head.className = 'ulg-section-head';
  head.style.marginBottom = '0';
  const heading = document.createElement('div');
  const modalTitleEl = document.createElement('div');
  modalTitleEl.className = 'ulg-modal-title';
  modalTitleEl.textContent = `Periodic Table · ${String(title ?? '')}`;
  const modalHelpEl = document.createElement('div');
  modalHelpEl.className = 'ulg-section-help';
  modalHelpEl.style.margin = '2px 0 0';
  modalHelpEl.textContent = 'Every element resolves from first-principles atomic & electronic closures.';
  heading.append(modalTitleEl, modalHelpEl);
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ulg-modal-close';
  closeBtn.setAttribute('aria-label', 'Close periodic table');
  closeBtn.textContent = '✕';
  head.append(heading, closeBtn);

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'ulg-input';
  search.placeholder = 'Search by element name, symbol, or atomic number…';

  const scroll = document.createElement('div');
  scroll.className = 'ulg-pt-scroll';
  const grid = document.createElement('div');
  grid.className = 'ulg-pt-grid';
  scroll.appendChild(grid);

  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    backdrop.remove();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  };
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  window.addEventListener('keydown', onKey, true);

  function renderGrid() {
    const query = search.value.trim().toLowerCase();
    grid.replaceChildren();
    for (const option of ELEMENT_MATERIAL_OPTIONS) {
      const hay = `${option.name} ${option.symbol} ${option.Z}`.toLowerCase();
      if (query && !hay.includes(query)) continue;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `ulg-pt-cell ulg-pt-cat-${option.category}`;
      cell.dataset.selected = String(option.key === currentValue);
      cell.style.gridColumn = String(option.group);
      cell.style.gridRow = String(option.period);
      cell.title = option.label;
      cell.innerHTML = `<span class="ulg-pt-z">${option.Z}</span><span class="ulg-pt-sym">${option.symbol}</span><span class="ulg-pt-name">${option.name}</span>`;
      cell.addEventListener('click', () => {
        onSelect(option.key);
        close();
      });
      grid.appendChild(cell);
    }
  }
  search.addEventListener('input', renderGrid);
  dialog.append(head, search, scroll);
  backdrop.appendChild(dialog);
  root.appendChild(backdrop);
  renderGrid();
  search.focus();
}

function seedOptInEshkolMpmParticles(cap) {
  const soa = new Float32Array(cap * 9 * 4);
  const meta = new Uint32Array(cap * 4);
  const side = Math.ceil(Math.cbrt(cap));
  for (let i = 0; i < cap; i += 1) {
    const ix = i % side;
    const iy = Math.floor(i / side) % side;
    const iz = Math.floor(i / (side * side));
    const isHot = i >= (cap >> 1);
    const x = (isHot ? 1.75 : 0.65) + 0.85 * (ix / side);
    const y = 0.80 + 1.20 * (iy / side);
    const z = 0.65 + 1.70 * (iz / side);
    const mass = isHot ? 0.5 : 2.0;
    const vol0 = mass / (isHot ? 1000.0 : 7870.0);

    const o0 = i * 4;
    soa[o0 + 0] = x; soa[o0 + 1] = y; soa[o0 + 2] = z; soa[o0 + 3] = mass;
    const o1 = (cap + i) * 4;
    soa[o1 + 0] = isHot ? -2.2 : 2.2; soa[o1 + 1] = -0.5; soa[o1 + 2] = 0.0; soa[o1 + 3] = vol0;
    const o2 = (2 * cap + i) * 4;
    soa[o2 + 0] = isHot ? 1.0 : 0.0; soa[o2 + 1] = 0.0; soa[o2 + 2] = 0.0; soa[o2 + 3] = isHot ? 1200.0 : 320.0;
    const o3 = (3 * cap + i) * 4;
    soa[o3 + 0] = 1.0; soa[o3 + 3] = 1.0;
    const o4 = (4 * cap + i) * 4;
    soa[o4 + 1] = 1.0; soa[o4 + 3] = 0.02;
    const o5 = (5 * cap + i) * 4;
    soa[o5 + 2] = 1.0; soa[o5 + 3] = 1.0;

    meta[i * 4 + 0] = isHot ? 1 : 0;
    meta[i * 4 + 1] = isHot ? 1 : 0;
    meta[i * 4 + 2] = 0;
    meta[i * 4 + 3] = 0xffffffff;
  }
  return { soa, meta };
}

function createOptInStudioEshkolSse1Controller({ root, studioEngineToggle }) {
  const doc = root.ownerDocument || document;
  let disposed = false;
  let drawerOpen = false;
  let attachEpoch = 0;
  let attachQueue = Promise.resolve();
  let lastCompiledReceipt = null;
  let stepTelemetry = Object.freeze({
    schema: MPM_STUDIO_WORKER_ENGINE_SCHEMA,
    attached: false,
    error: null,
    mode: 'sse1',
    precision: 'f32',
    capacity: 0,
    computePassesPerFrame: 0,
    innerLoopFences: 0,
    perFrameAllocations: 0,
    lastStepMs: null,
    estimatedHz: null,
    gpuErrorCount: 0
  });
  let activeWorkerEngine = null;
  let ownedBuffers = [];
  let ownedDevice = null;
  let ownedDevicePromise = null;
  let gpuErrorCount = 0;

  const onDeviceError = () => {
    gpuErrorCount += 1;
  };

  /* Strictly XSS-safe collapsible drawer created via createElement / textContent ONLY */
  const toggleBtn = doc.createElement('button');
  toggleBtn.id = 'ulg-eshkol-live-law-toggle';
  toggleBtn.type = 'button';
  toggleBtn.className = 'ulg-btn ulg-btn-subtle';
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.setAttribute('aria-controls', 'ulg-eshkol-live-law-drawer');
  toggleBtn.textContent = 'Eshkol Live Law (.esk)';
  toggleBtn.style.cssText = [
    'position:fixed', 'right:16px', 'bottom:72px', 'z-index:9500', 'pointer-events:auto',
    'background:#0e1626', 'color:#38bdf8', 'border:1px solid rgba(56,189,248,0.45)',
    'border-radius:999px', 'padding:7px 14px', 'font-size:12px', 'font-weight:700',
    'cursor:pointer', 'box-shadow:0 8px 24px rgba(0,0,0,0.45)'
  ].join(';');

  const drawer = doc.createElement('section');
  drawer.id = 'ulg-eshkol-live-law-drawer';
  drawer.setAttribute('aria-label', 'Eshkol Live Law (.esk) Drawer');
  drawer.hidden = true;
  drawer.style.cssText = [
    'position:fixed', 'right:16px', 'bottom:114px', 'z-index:9500', 'pointer-events:auto', 'user-select:text',
    'width:min(660px, calc(100vw - 32px))', 'max-height:calc(100vh - 140px)',
    'overflow:auto', 'background:#070d1a', 'color:#e6eefb',
    'border:1px solid rgba(56,189,248,0.4)', 'border-radius:10px',
    'padding:12px 14px', 'box-shadow:0 20px 54px rgba(0,0,0,0.6)'
  ].join(';');

  const drawerHead = doc.createElement('div');
  drawerHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;';
  const drawerTitleWrap = doc.createElement('div');
  const drawerTitle = doc.createElement('div');
  drawerTitle.style.cssText = 'font-size:12.5px;font-weight:700;letter-spacing:0.04em;color:#38bdf8;text-transform:uppercase;';
  drawerTitle.textContent = 'Eshkol Live Law (.esk) · SSE1 MPM Preview Engine (4096p)';
  const drawerSubtitle = doc.createElement('div');
  drawerSubtitle.id = 'ulg-eshkol-engine-subtitle';
  drawerSubtitle.style.cssText = 'font-size:11px;color:#cbd5e1;margin-top:2px;';
  drawerSubtitle.textContent = 'SSE1 MPM Preview Engine (4096p) — isolated preview worker; compiled WGSL law attaches to staged Studio launch';
  const telemetryLine = doc.createElement('div');
  telemetryLine.id = 'ulg-eshkol-engine-telemetry';
  telemetryLine.style.cssText = 'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#94a3b8;margin-top:2px;';
  telemetryLine.textContent = `SSE1 MPM Preview Engine (4096p) | schema=${MPM_STUDIO_WORKER_ENGINE_SCHEMA} | awaiting compile`;
  drawerTitleWrap.append(drawerTitle, drawerSubtitle, telemetryLine);

  const closeBtn = doc.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Collapse Eshkol Live Law drawer');
  closeBtn.textContent = 'Close';
  closeBtn.style.cssText = [
    'background:#131e33', 'color:#e6eefb', 'border:1px solid #2b4570',
    'border-radius:6px', 'padding:4px 10px', 'font-size:11.5px', 'cursor:pointer'
  ].join(';');
  drawerHead.append(drawerTitleWrap, closeBtn);

  const panelHost = doc.createElement('div');
  drawer.append(drawerHead, panelHost);
  root.append(drawer, toggleBtn);

  function resetDetachedTelemetry(errMsg = null) {
    stepTelemetry = Object.freeze({
      ...stepTelemetry,
      attached: false,
      error: errMsg,
      capacity: 0,
      computePassesPerFrame: 0,
      innerLoopFences: 0,
      perFrameAllocations: 0,
      lastStepMs: null,
      estimatedHz: null,
      gpuErrorCount
    });
    if (errMsg) {
      telemetryLine.textContent = `SSE1 MPM Preview Engine (4096p) | DETACHED (fail-closed): ${errMsg}`;
    } else {
      telemetryLine.textContent = `SSE1 MPM Preview Engine (4096p) | schema=${MPM_STUDIO_WORKER_ENGINE_SCHEMA} | detached`;
    }
  }

  function disposeWorkerEngineOnly(errMsg = null) {
    if (activeWorkerEngine) {
      try { activeWorkerEngine.dispose(); } catch { /* best-effort teardown */ }
      activeWorkerEngine = null;
    }
    for (const buf of ownedBuffers) {
      try { buf.destroy(); } catch { /* best-effort teardown */ }
    }
    ownedBuffers = [];
    resetDetachedTelemetry(errMsg);
  }

  async function drainAndDisposeWorkerEngine(errMsg = null) {
    const prevEngine = activeWorkerEngine;
    if (prevEngine && typeof prevEngine.drain === 'function') {
      try {
        await prevEngine.drain();
      } catch {
        /* best-effort GPU drain prior to releasing buffers */
      }
    }
    disposeWorkerEngineOnly(errMsg);
  }

  async function ensureWebGpuDevice() {
    if (disposed) return null;
    if (ownedDevice) return ownedDevice;
    if (ownedDevicePromise) return ownedDevicePromise;
    if (typeof navigator === 'undefined' || !navigator.gpu) return null;
    ownedDevicePromise = (async () => {
      let adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        await new Promise((r) => setTimeout(r, 120));
        adapter = await navigator.gpu.requestAdapter();
      }
      if (!adapter || disposed) {
        ownedDevicePromise = null;
        return null;
      }
      const dev = await adapter.requestDevice();
      if (disposed) {
        ownedDevicePromise = null;
        try { dev.destroy?.(); } catch { /* best-effort teardown */ }
        return null;
      }
      dev.addEventListener?.('uncapturederror', onDeviceError);
      ownedDevice = dev;
      return dev;
    })();
    ownedDevicePromise.catch(() => {
      ownedDevicePromise = null;
    });
    return ownedDevicePromise;
  }

  function setDrawerOpen(next) {
    drawerOpen = Boolean(next);
    drawer.hidden = !drawerOpen;
    toggleBtn.setAttribute('aria-expanded', String(drawerOpen));
  }

  toggleBtn.addEventListener('click', () => setDrawerOpen(!drawerOpen));
  closeBtn.addEventListener('click', () => setDrawerOpen(false));

  function attachWorkerEngine({
    wgslSource,
    mode = 'sse1',
    precision = 'f32',
    capacity = 4096,
    substeps = 20
  }) {
    const epoch = ++attachEpoch;
    const queuedTask = attachQueue.then(async () => {
      if (disposed || epoch !== attachEpoch) return null;

      const dev = await ensureWebGpuDevice();
      if (disposed || epoch !== attachEpoch) return null;
      if (!dev) {
        const errMsg = 'WebGPU GPUDevice unavailable';
        await drainAndDisposeWorkerEngine(errMsg);
        throw new Error(`[studio-eshkol-sse1] ${errMsg}`);
      }

      // Drain prior active worker engine completely before disposing its GPU buffers
      await drainAndDisposeWorkerEngine(null);
      if (disposed || epoch !== attachEpoch) return null;

      const nx = 32;
      const ny = 32;
      const nz = 32;
      const dx = 3.2 / (nx - 1);
      const { soa, meta } = seedOptInEshkolMpmParticles(capacity);

      const matData = buildGate12IronIceMaterialBankFloat32({ refTempK: 293.15 });

      const gpuErrBefore = gpuErrorCount;
      try {
        const materialBuf = dev.createBuffer({
          size: matData.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        dev.queue.writeBuffer(materialBuf, 0, matData);

        const mpmMetaBuf = dev.createBuffer({
          size: meta.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        dev.queue.writeBuffer(mpmMetaBuf, 0, meta);
        ownedBuffers.push(materialBuf, mpmMetaBuf);

        const engine = createMpmStudioWorkerEngine({
          label: 'studio-eshkol-sse1',
          device: dev,
          hasMpm: true,
          mpmCapacity: capacity,
          gravityY: -9.81,
          materialBuf,
          mpmMetaBuf,
          mpmGrid: { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] }
        }, {
          wgslSource,
          mode,
          precision,
          substeps,
          kSlots: 4,
          preloadedSoa: true,
          syncAosEachStep: false,
          massRefKg: 1.0,
          floorYM: 0.05,
          muFriction: 0.45,
          velDragS1: 0.0,
          ambientTempK: 300.0
        });
        activeWorkerEngine = engine;
        engine.uploadSoa(soa);

        const t0 = performance.now();
        await engine.runBurst(1, 1 / 60, { waitCompletion: true });
        const stepMs = Number((performance.now() - t0).toFixed(3));
        if (disposed || epoch !== attachEpoch) {
          await drainAndDisposeWorkerEngine(null);
          return null;
        }

        const burstGpuErrors = Math.max(0, gpuErrorCount - gpuErrBefore);
        if (burstGpuErrors > 0) {
          const errMsg = `WebGPU uncaptured error during preview burst (${burstGpuErrors})`;
          await drainAndDisposeWorkerEngine(errMsg);
          throw new Error(`[studio-eshkol-sse1] ${errMsg}`);
        }

        const engStats = engine.getStats();
        stepTelemetry = Object.freeze({
          ...engStats,
          attached: true,
          error: null,
          lastStepMs: stepMs,
          estimatedHz: stepMs > 0 ? Number((1000 / stepMs).toFixed(1)) : null,
          gpuErrorCount
        });
        telemetryLine.textContent =
          `SSE1 MPM Preview Engine (${capacity}p) | ${stepMs.toFixed(2)} ms (${stepTelemetry.estimatedHz ?? 0} Hz) | passes/frame=${engStats.computePassesPerFrame.toFixed(2)} | fences=${engStats.innerLoopFences}`;
        return engine;
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        await drainAndDisposeWorkerEngine(errMsg);
        throw err;
      }
    });
    attachQueue = queuedTask.then(() => undefined, () => undefined);
    return queuedTask;
  }

  function getCompiledLaw() {
    if (!lastCompiledReceipt || !lastCompiledReceipt.ok || typeof lastCompiledReceipt.wgsl !== 'string') {
      return null;
    }
    return Object.freeze({
      lawHashSha256: lastCompiledReceipt.lawHashSha256,
      wgsl: lastCompiledReceipt.wgsl,
      coupling: lastCompiledReceipt.coupling,
      schemaVersion: lastCompiledReceipt.schemaVersion
    });
  }

  const isViteProd = Boolean(import.meta.env && import.meta.env.PROD);
  const emitterHref = isViteProd
    ? new URL('./service-assets/eshkol/ulg_mpm_emitter.mjs', document.baseURI).href
    : new URL('../../ulg-core/generated/ulg_mpm_emitter.mjs', import.meta.url).href;
  const vmBaseUrl = isViteProd
    ? new URL('./service-assets/eshkol/vm', document.baseURI).href
    : '/eshkol-vm';
  const panel = mountEshkolLiveLawPanel(panelHost, {
    emitterUrl: emitterHref,
    vmBaseUrl,
    getGpuDevice: ensureWebGpuDevice,
    onCompiled(receipt) {
      const schemaVersion = receipt.schema || ESHKOL_LIVE_LAW_PANEL_SCHEMA;
      const coupling = receipt.coupling
        ? Object.freeze({
            bulkModulusFactor: receipt.coupling.bulkModulusFactor,
            thermalAlphaFactor: receipt.coupling.thermalAlphaFactor
          })
        : null;
      lastCompiledReceipt = Object.freeze({
        schema: receipt.schema,
        schemaVersion,
        ok: receipt.ok,
        status: receipt.status,
        target: receipt.target,
        precision: receipt.precision,
        sse1: receipt.sse1,
        compileMs: receipt.compileMs,
        lawHashSha256: receipt.lawHashSha256,
        wgslHashSha256: receipt.wgslHashSha256,
        wgslBytes: receipt.wgslBytes,
        wgslErrors: receipt.wgslErrors,
        gpuValidated: receipt.gpuValidated,
        gpuErrorCount: receipt.gpuErrorCount,
        coupling,
        wgsl: typeof receipt.wgsl === 'string' ? receipt.wgsl : null
      });
      if (receipt.ok && typeof receipt.wgsl === 'string') {
        const expectedEpoch = attachEpoch + 1;
        void attachWorkerEngine({
          wgslSource: receipt.wgsl,
          mode: receipt.sse1 ? 'sse1' : 'standalone',
          precision: receipt.precision
        }).catch((err) => {
          if (disposed || expectedEpoch !== attachEpoch) return;
          const errMsg = err instanceof Error ? err.message : String(err);
          resetDetachedTelemetry(errMsg);
        });
      }
    }
  });

  const diagnosticHook = Object.freeze({
    get engineMode() {
      return studioEngineToggle.resolveEffectiveEngine();
    },
    get schema() {
      return MPM_STUDIO_WORKER_ENGINE_SCHEMA;
    },
    get lastCompiledReceipt() {
      return lastCompiledReceipt;
    },
    get stepTelemetry() {
      return stepTelemetry;
    },
    getCompiledLaw
  });

  if (typeof window !== 'undefined') {
    window.__ULG_STUDIO_ESHKOL_ENGINE__ = diagnosticHook;
  }

  return Object.freeze({
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
    isDrawerOpen: () => drawerOpen,
    attachWorkerEngine,
    getLastCompiledReceipt: () => lastCompiledReceipt,
    getCompiledLaw,
    getStepTelemetry: () => stepTelemetry,
    panel,
    dispose() {
      if (disposed) return;
      disposed = true;
      attachEpoch += 1;
      panel.dispose();
      disposeWorkerEngineOnly(null);
      ownedDevicePromise = null;
      if (ownedDevice) {
        try { ownedDevice.removeEventListener?.('uncapturederror', onDeviceError); } catch {}
        try { ownedDevice.destroy?.(); } catch {}
        ownedDevice = null;
      }
      drawer.remove();
      toggleBtn.remove();
      if (typeof window !== 'undefined' && window.__ULG_STUDIO_ESHKOL_ENGINE__ === diagnosticHook) {
        delete window.__ULG_STUDIO_ESHKOL_ENGINE__;
      }
    }
  });
}

/**
 * Mount the forward-looking ULG Simulation Studio directly on the page.
 * Starts completely empty with zero simulation workers or GPU buffers allocated
 * until the user launches a scenario.
 */
export function mountUlgSimStudioApp({
  container = document.querySelector('#app'),
  createRuntime = null,
  peercomputeModule = undefined,
  residentMechanicsStageWorkerModuleUrl = undefined,
  residentComputeTaskModulePath = undefined
} = {}) {
  if (!container) throw new Error('ULG Studio mount requires a container element');

  const urlParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search)
    : new URLSearchParams();
  const isEmbeddedExo = Boolean(
    urlParams.get('embedded') === 'exowebtui'
    || (typeof window !== 'undefined' && window.parent && window.parent !== window)
  );
  const isDirectStudioEntry = Boolean(
    (typeof document !== 'undefined' && document.body?.dataset?.ulgDirectStudio === '1')
    || urlParams.get('studio') === '1'
    || isEmbeddedExo
  );
  const exoBridge = initUlgExoWebTuiBridge({ labId: 'studio', title: 'ULG Continuum Studio' });
  const lawIrWorkbench = createLawIrWorkbenchController({ useWorkerBroadcast: true });
  const studioEngineToggle = createStudioEngineToggle({
    search: typeof window !== 'undefined' ? window.location.search : '',
    defaultEngine: ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1,
    supportsWebGpu: Boolean(typeof navigator !== 'undefined' && navigator?.gpu),
    requireWebGpu: true
  });
  if (typeof globalThis === 'object' && globalThis) {
    globalThis.__ulgStudioEngineToggle = studioEngineToggle;
  }

  const initialUrlParsed = typeof window !== 'undefined'
    ? parseStagedConfigFromUrlSearchParams(window.location.search)
    : null;

  let stagedConfig = initialUrlParsed
    ? initialUrlParsed.config
    : buildStagedConfigFromPreset('iron-ice-quench');
  stagedConfig.engine = studioEngineToggle.resolveEffectiveEngine();
  let activeSession = null;
  let activeSignature = null;
  let activePresetLabel = null;
  let activeEngineMode = null;
  let sharedRuntimePromise = null;
  let launchInFlight = false;
  let loadingActive = false;
  let loadingStartedAtMs = 0;
  let loadingMaxPercent = 0;
  let loadingAutoPlay = false;
  let loadingErrorMessage = null;
  let activeConfigSnapshot = null;
  let workerLaneFallbackAttemptedSig = null;
  let autoPlayWhenReady = false;
  let activeTab = 'presets';
  let modalOpen = false;
  let diagnosticsOpen = false;
  let miniHudPinned = true;
  let pendingLocalBgFile = null;
  let diagnosticsPollTimer = null;
  let capabilityProfile = null;
  let capabilityBenchmarkRunning = false;

  const capabilityPanelHtml = `
    <div id="ulg-peercompute-cap-panel" class="ulg-cap-panel" data-tier="probing" aria-live="polite">
      <div class="ulg-cap-head">
        <span class="ulg-cap-title">⚡ PEERCOMPUTE CAPABILITIES</span>
        <span id="ulg-cap-badge" class="ulg-cap-badge">PROBING HARDWARE…</span>
      </div>
      <div id="ulg-cap-metrics" class="ulg-cap-metrics">Inspecting WebGPU adapter limits, CPU cores, and WASM SIMD (0 GPU buffers allocated)…</div>
      <div id="ulg-cap-note" class="ulg-cap-note" hidden></div>
      <div class="ulg-cap-actions">
        <button id="ulg-cap-bench-btn" class="ulg-btn ulg-btn-subtle ulg-btn-sm" type="button">⚡ Benchmark Hardware</button>
      </div>
    </div>
  `;

  const root = document.createElement('div');
  root.id = 'ulg-sim-studio';
  root.className = 'ulg-studio-root';
  const emptyCardHtml = isDirectStudioEntry
    ? `
      <div class="ulg-empty-card">
        <div class="ulg-empty-topbar">
          <span>▣ ULG // CONTINUUM STUDIO (MLS-MPM)</span>
          <span id="ulg-empty-webgpu-tag">PROBING WEBGPU…</span>
        </div>
        <p class="ulg-empty-eyebrow">MESOSCALE CONTINUUM SOLVER · SCHROEDER SCALE ATLAS</p>
        <h1 class="ulg-empty-title">Simulation ready</h1>
        <p class="ulg-empty-copy">Nothing is allocated yet. Open the Mesoscale Continuum Solver (MLS-MPM) to launch a real-time preset or assemble custom physical bodies with exact 2^-149 conservation ledgers.</p>
        ${capabilityPanelHtml}
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <button id="ulg-empty-open-btn" class="ulg-btn ulg-btn-primary" type="button">[ ▶ Mesoscale Continuum Solver (MLS-MPM) ]</button>
          <a id="ulg-back-hub-btn" class="ulg-btn ulg-btn-subtle ulg-hide-when-embedded" href="./index.html" style="text-decoration:none;">← Back to Hub</a>
        </div>
      </div>
    `
    : `
      <div class="ulg-empty-card">
        <div class="ulg-empty-topbar">
          <span>⏻ ULG // UNIVERSAL LAW GRAPH v1.0</span>
          <span id="ulg-empty-webgpu-tag">10⁻¹⁵m → 10⁺²⁵m</span>
        </div>
        <p class="ulg-empty-eyebrow">FIRST-PRINCIPLES BROWSER-NATIVE WEBGPU PHYSICS ENGINE</p>
        <h1 class="ulg-empty-title">Launch inside ExoWebTUI Desktop?</h1>
        <p class="ulg-empty-copy">Zero GPU buffers are allocated until you choose a mode. Run every ULG lab simultaneously inside one multi-window retro workstation desktop, or boot directly into a standalone lab.</p>
        ${capabilityPanelHtml}

        <div class="ulg-exowebtui-prompt-box">
          <p class="ulg-exowebtui-prompt-q">❯ Would you like to launch ULG within the ExoWebTUI Desktop Interface?</p>
          <p class="ulg-exowebtui-prompt-sub">Opens ULG Universes, Continuum Studio, Material Dynamics Toychest, 3D Emergent Material Workshop, Nuclear Infrastructure, SNCF 242 A 1 Steam, Elements Lab, Organic Chemistry Lab &amp; Biophysics Lab as draggable, tileable, minimizable windows inside the shared ExoWebTUI workspace.</p>
          <div class="ulg-exowebtui-cta-row">
            <a id="ulg-launch-exowebtui-btn" class="ulg-btn ulg-btn-primary" href="./desktop.html" style="text-decoration:none;">[ ▣ YES — LAUNCH EXOWEB TUI DESKTOP ]</a>
            <a id="ulg-launch-exowebtui-dual-btn" class="ulg-btn ulg-btn-subtle" href="./desktop.html?open=universes,elements&amp;layout=tile" style="text-decoration:none;">[ ⊞ TILED MULTI-LAB DESKTOP ]</a>
          </div>
        </div>

        <div class="ulg-landing-divider">OR LAUNCH A STANDALONE LAB DIRECTLY</div>

        <div class="ulg-landing-lab-grid">
          <a id="ulg-empty-universes-link" class="ulg-btn ulg-btn-subtle ulg-landing-span-2" href="./universes.html" style="text-decoration:none;">✦ Astrophysics · ULG Universes (40-OOM Cosmos) ↗</a>
          <button id="ulg-empty-open-btn" class="ulg-btn ulg-btn-subtle" type="button">◈ Mesoscale Continuum Solver (MLS-MPM)</button>
          <a id="ulg-empty-dynamics-link" class="ulg-btn ulg-btn-subtle" href="./dynamics.html" style="text-decoration:none;">◫ Material Dynamics Toychest ↗</a>
          <a id="ulg-empty-workshop-link" class="ulg-btn ulg-btn-subtle" href="./workshop.html" style="text-decoration:none;">🔧 3D Emergent Material Workshop ↗</a>
          <a id="ulg-empty-tokamak-link" class="ulg-btn ulg-btn-subtle" href="./nuclear-infrastructure.html" style="text-decoration:none;">☢ Nuclear Infrastructure ↗</a>
          <a id="ulg-empty-locomotive-link" class="ulg-btn ulg-btn-subtle" href="./locomotive.html" style="text-decoration:none;">🚂 SNCF 242 A 1 Steam ↗</a>
          <a id="ulg-empty-lab-link" class="ulg-btn ulg-btn-subtle" href="./elements-lab.html" style="text-decoration:none;">⚛ Material Physics Lab ↗</a>
          <a id="ulg-empty-organic-link" class="ulg-btn ulg-btn-subtle" href="./organic-lab.html" style="text-decoration:none;">⬡ Organic Chemistry Lab ↗</a>
          <a id="ulg-empty-life-link" class="ulg-btn ulg-btn-subtle" href="./life-lab.html" style="text-decoration:none;">🧬 Emergent Biology Lab ↗</a>
        </div>
      </div>
    `;
  root.innerHTML = `
    <div id="ulg-stage" class="ulg-studio-stage"></div>
    <div id="ulg-empty-state" class="ulg-studio-empty">
      ${emptyCardHtml}
    </div>
    <div id="ulg-loading-overlay" class="ulg-loading-overlay" role="status" aria-live="polite" hidden>
      <div class="ulg-loading-card">
        <div class="ulg-spinner-wrap" aria-hidden="true">
          <div class="ulg-spinner"></div>
          <span id="ulg-loading-pct" class="ulg-spinner-pct">0%</span>
        </div>
        <h2 id="ulg-loading-phase" class="ulg-loading-phase">Initializing WebGPU runtime &amp; workers…</h2>
        <p id="ulg-loading-detail" class="ulg-loading-detail">Preparing first-principles closures and GPU pipelines.</p>
        <div class="ulg-loading-bar" aria-hidden="true">
          <div id="ulg-loading-bar-fill" class="ulg-loading-bar-fill"></div>
        </div>
        <button id="ulg-loading-settings-btn" class="ulg-btn ulg-btn-subtle ulg-btn-sm" type="button" hidden>Open Settings</button>
      </div>
    </div>
    <div id="ulg-mini-hud" class="ulg-mini-hud" hidden>idle</div>
    <div id="ulg-playback-bar" class="ulg-playback-bar" hidden>
      <a id="ulg-playback-back-hub" class="ulg-btn ulg-btn-subtle ulg-hide-when-embedded" href="./index.html" style="text-decoration:none;" title="Back to ULG Landing Hub">← Hub</a>
      <button id="ulg-play-btn" class="ulg-btn ulg-btn-primary" type="button">Play</button>
      <button id="ulg-step-btn" class="ulg-btn ulg-btn-subtle" type="button">Step</button>
      <button id="ulg-law-ir-btn" class="ulg-btn ulg-btn-subtle" type="button" title="Open Live Eshkol Law-IR → WGSL Hot-Swap Workbench">λ Law-IR</button>
    </div>
    <button id="ulg-menu-toggle" class="ulg-menu-btn" type="button" aria-label="Open simulation settings" aria-expanded="false" aria-controls="ulg-settings-modal">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3 5.5H17M3 10H17M3 14.5H17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span class="ulg-menu-btn-dot" aria-hidden="true"></span>
    </button>
    <div id="ulg-settings-backdrop" class="ulg-modal-backdrop" hidden>
      <section id="ulg-settings-modal" class="ulg-modal" role="dialog" aria-modal="true" aria-labelledby="ulg-modal-heading">
        <header class="ulg-modal-header">
          <div class="ulg-modal-brand">
            <a id="ulg-modal-back-hub" class="ulg-btn ulg-btn-subtle ulg-btn-sm ulg-hide-when-embedded" href="./index.html" style="text-decoration:none;" title="Back to ULG Landing Hub">← Hub</a>
            <h2 id="ulg-modal-heading" class="ulg-modal-title">Simulation Setup</h2>
            <span id="ulg-status-pill" class="ulg-status-pill" data-state="idle">Unallocated</span>
          </div>
          <button id="ulg-modal-close" class="ulg-modal-close" type="button" aria-label="Close settings">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </button>
        </header>
        <nav class="ulg-modal-tabs" role="tablist" aria-label="Simulation settings sections">
          <button class="ulg-tab-btn" type="button" role="tab" data-tab="presets" aria-selected="true">Presets</button>
          <button class="ulg-tab-btn" type="button" role="tab" data-tab="bodies" aria-selected="false">Bodies</button>
          <button class="ulg-tab-btn" type="button" role="tab" data-tab="container" aria-selected="false">Container &amp; Laws</button>
          <button class="ulg-tab-btn" type="button" role="tab" data-tab="display" aria-selected="false">Display</button>
        </nav>
        <div class="ulg-modal-body">
          <div id="ulg-validation-alert" class="ulg-alert" role="alert" hidden>
            <span id="ulg-validation-text"></span>
            <button id="ulg-fit-all-btn" class="ulg-btn ulg-btn-sm" type="button">Fit in Container</button>
          </div>
          <div class="ulg-tab-panel" data-panel="presets"></div>
          <div class="ulg-tab-panel" data-panel="bodies" hidden></div>
          <div class="ulg-tab-panel" data-panel="container" hidden></div>
          <div class="ulg-tab-panel" data-panel="display" hidden></div>
        </div>
        <div id="ulg-diagnostics-drawer" class="ulg-diagnostics-drawer" hidden>
          <div class="ulg-section-head" style="margin-bottom:4px;">
            <span class="ulg-section-title">Diagnostics</span>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ulg-text-muted);cursor:pointer;">
              <input id="ulg-pin-hud-toggle" type="checkbox" checked style="accent-color:var(--ulg-accent);" />
              Pin compact HUD
            </label>
          </div>
          <div id="ulg-diagnostics-summary" style="font-family:var(--ulg-font-mono);font-size:11.5px;color:var(--ulg-accent);">No simulation allocated.</div>
          <pre id="ulg-diagnostics-pre" class="ulg-diagnostics-pre"></pre>
        </div>
        <footer class="ulg-modal-footer">
          <div class="ulg-footer-group ulg-footer-tools">
            <button id="ulg-stop-btn" class="ulg-btn ulg-btn-subtle ulg-btn-danger" type="button" hidden>Unload</button>
            <button id="ulg-diagnostics-toggle" class="ulg-btn ulg-btn-subtle" type="button" aria-expanded="false">Diagnostics</button>
            <button id="ulg-modal-law-ir-btn" class="ulg-btn ulg-btn-subtle" type="button" title="Author & Hot-Swap Live Eshkol Law-IR Shaders">λ Law-IR</button>
          </div>
          <div class="ulg-footer-group ulg-footer-launch">
            <label class="ulg-autoplay-label">
              <input id="ulg-autoplay-toggle" type="checkbox" />
              Autoplay
            </label>
            <button id="ulg-launch-btn" class="ulg-btn ulg-btn-primary" type="button">Launch Simulation</button>
          </div>
        </footer>
      </section>
    </div>
  `;
  container.replaceChildren(root);

  const landingLabGrid = root.querySelector('.ulg-landing-lab-grid');
  if (landingLabGrid) {
    const swLink = document.createElement('a');
    swLink.id = 'ulg-empty-sodium-water-link';
    swLink.className = 'ulg-btn ulg-btn-subtle ulg-landing-span-2';
    swLink.href = './ulg-apps/sodium-water-lab/sodium-water-lab.html';
    swLink.style.textDecoration = 'none';
    swLink.textContent = '🔥 Sodium-Water Reacting Lab · Zero-Readback WebGPU (2 Na + 2 H2O) ↗';
    landingLabGrid.appendChild(swLink);
  }

  const emptyStateEl = root.querySelector('#ulg-empty-state');
  const emptyOpenBtn = root.querySelector('#ulg-empty-open-btn');
  const loadingOverlayEl = root.querySelector('#ulg-loading-overlay');
  const loadingPctEl = root.querySelector('#ulg-loading-pct');
  const loadingPhaseEl = root.querySelector('#ulg-loading-phase');
  const loadingDetailEl = root.querySelector('#ulg-loading-detail');
  const loadingBarFillEl = root.querySelector('#ulg-loading-bar-fill');
  const loadingSettingsBtn = root.querySelector('#ulg-loading-settings-btn');
  const menuToggleBtn = root.querySelector('#ulg-menu-toggle');
  const miniHudEl = root.querySelector('#ulg-mini-hud');
  const playbackBarEl = root.querySelector('#ulg-playback-bar');
  const modalBackdrop = root.querySelector('#ulg-settings-backdrop');
  const modalCloseBtn = root.querySelector('#ulg-modal-close');
  const statusPillEl = root.querySelector('#ulg-status-pill');
  const validationAlertEl = root.querySelector('#ulg-validation-alert');
  const validationTextEl = root.querySelector('#ulg-validation-text');
  const fitAllBtn = root.querySelector('#ulg-fit-all-btn');
  const playBtn = root.querySelector('#ulg-play-btn');
  const stepBtn = root.querySelector('#ulg-step-btn');
  const stopBtn = root.querySelector('#ulg-stop-btn');
  const autoplayToggle = root.querySelector('#ulg-autoplay-toggle');
  const launchBtn = root.querySelector('#ulg-launch-btn');
  const diagnosticsToggleBtn = root.querySelector('#ulg-diagnostics-toggle');
  const diagnosticsDrawerEl = root.querySelector('#ulg-diagnostics-drawer');
  const diagnosticsSummaryEl = root.querySelector('#ulg-diagnostics-summary');
  const diagnosticsPreEl = root.querySelector('#ulg-diagnostics-pre');
  const pinHudToggle = root.querySelector('#ulg-pin-hud-toggle');
  const capPanelEl = root.querySelector('#ulg-peercompute-cap-panel');
  const capBadgeEl = root.querySelector('#ulg-cap-badge');
  const capMetricsEl = root.querySelector('#ulg-cap-metrics');
  const capNoteEl = root.querySelector('#ulg-cap-note');
  const capBenchBtn = root.querySelector('#ulg-cap-bench-btn');
  const emptyWebGpuTagEl = root.querySelector('#ulg-empty-webgpu-tag');
  pinHudToggle.checked = miniHudPinned;
  autoplayToggle.checked = autoPlayWhenReady;

  let eshkolSse1Controller = null;
  function syncEshkolSse1Controller() {
    const enabled = studioEngineToggle.isEshkolSse1Active();
    if (enabled && !eshkolSse1Controller) {
      eshkolSse1Controller = createOptInStudioEshkolSse1Controller({ root, studioEngineToggle });
    } else if (!enabled && eshkolSse1Controller) {
      eshkolSse1Controller.dispose();
      eshkolSse1Controller = null;
    }
  }
  syncEshkolSse1Controller();

  function setStudioEngineMode(nextMode) {
    studioEngineToggle.setEngine(nextMode);
    stagedConfig.engine = studioEngineToggle.resolveEffectiveEngine();
    syncEshkolSse1Controller();
    if (hasSimulationUrlParams(window.location.search) || activeSession) {
      syncUrlFromStagedConfig();
    } else {
      clearBrowserUrlParams();
    }
    renderPresetsTab();
    renderContainerTab();
    updateChromeAndStatus();
    return stagedConfig.engine;
  }

  function renderCapabilityPanel(profile) {
    if (!capPanelEl || !capBadgeEl || !capMetricsEl || !capNoteEl) return;
    if (!profile) return;
    const gpu = profile.webgpu || {};
    const tierState = !gpu.available || profile.blockers?.length > 0
      ? 'blocked'
      : (profile.compactMobileGpuMode
          ? 'compact-8'
          : (profile.singleDeviceMobileMode ? 'single-device-mobile' : 'full'));
    capPanelEl.dataset.tier = tierState;
    capBadgeEl.textContent = profile.summaryBadge;
    if (emptyWebGpuTagEl && isDirectStudioEntry) {
      emptyWebGpuTagEl.textContent = tierState === 'blocked'
        ? 'WEBGPU BLOCKED'
        : (tierState === 'compact-8'
            ? 'COMPACT-8 MOBILE'
            : (tierState === 'single-device-mobile' ? 'MOBILE 1-DEV' : 'WEBGPU READY'));
    }
    const items = [
      `GPU: ${gpu.adapterName || 'Unavailable'}`,
      gpu.available
        ? `Storage: ${gpu.maxStorageBuffersPerShaderStage ?? '?'} slots/stage (${gpu.storageBindingTier})`
        : `Status: ${gpu.status || 'unavailable'}`,
      gpu.maxStorageBufferBindingSizeMB
        ? `Max Binding: ${gpu.maxStorageBufferBindingSizeMB} MB (MC ${profile.recommendedMarchingCubesVertexBudgetMB} MB)`
        : null,
      profile.cpuCores ? `CPU: ${profile.cpuCores} threads` : null,
      `WASM: ${profile.wasm?.simd ? 'SIMD' : 'base'}${profile.wasm?.threads ? '+SAB' : ''}`,
      profile.benchmark
        ? `Score: ${profile.benchmark.performanceClass?.toUpperCase() || 'OK'} (${Math.round(profile.benchmark.overallScore ?? 0)})`
        : null
    ].filter(Boolean);
    capMetricsEl.textContent = items.join(' · ');
    const noteText = profile.blockers?.[0] || profile.advisories?.[0] || '';
    if (noteText) {
      capNoteEl.hidden = false;
      capNoteEl.dataset.severity = profile.blockers?.length > 0 ? 'error' : 'advisory';
      capNoteEl.textContent = noteText;
    } else {
      capNoteEl.hidden = true;
      capNoteEl.textContent = '';
    }
    if (capBenchBtn) {
      capBenchBtn.disabled = capabilityBenchmarkRunning || !gpu.available;
      capBenchBtn.textContent = capabilityBenchmarkRunning
        ? '⚡ Benchmarking…'
        : (profile.benchmark ? '⚡ Re-Benchmark Hardware' : '⚡ Benchmark Hardware');
    }
  }

  async function refreshPeerComputeCapabilities({ force = false } = {}) {
    try {
      capabilityProfile = await probeUlgCapabilities({ force });
      renderCapabilityPanel(capabilityProfile);
      if (diagnosticsOpen) updateChromeAndStatus();
      return capabilityProfile;
    } catch {
      return null;
    }
  }

  if (capBenchBtn) {
    capBenchBtn.addEventListener('click', async () => {
      if (capabilityBenchmarkRunning) return;
      capabilityBenchmarkRunning = true;
      renderCapabilityPanel(capabilityProfile);
      try {
        capabilityProfile = await runUlgCapabilityBenchmark({ force: true });
      } finally {
        capabilityBenchmarkRunning = false;
        renderCapabilityPanel(capabilityProfile);
        if (diagnosticsOpen) updateChromeAndStatus();
      }
    });
  }
  void refreshPeerComputeCapabilities();

  const tabButtons = [...root.querySelectorAll('.ulg-tab-btn')];
  const tabPanels = Object.fromEntries(
    [...root.querySelectorAll('.ulg-tab-panel')].map((el) => [el.dataset.panel, el])
  );

  function clearBrowserUrlParams() {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    try {
      const keep = new URLSearchParams();
      if (isEmbeddedExo) keep.set('embedded', 'exowebtui');
      if (isDirectStudioEntry) keep.set('studio', '1');
      if (!studioEngineToggle.isEshkolSse1Active()) {
        keep.set('engine', ULG_STUDIO_ENGINE_MODES.LEGACY);
      }
      const keepQs = keep.toString();
      const targetUrl = `${window.location.pathname}${keepQs ? `?${keepQs}` : ''}`;
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.replaceState(null, '', targetUrl);
      }
    } catch {
      // History replacement may be restricted in sandboxed contexts.
    }
  }

  function syncUrlFromStagedConfig() {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    try {
      const params = serializeStagedConfigToUrlSearchParams(stagedConfig, {
        autoPlayWhenReady
      });
      if (isEmbeddedExo) params.set('embedded', 'exowebtui');
      if (isDirectStudioEntry) params.set('studio', '1');
      if (!studioEngineToggle.isEshkolSse1Active()) {
        params.set('engine', ULG_STUDIO_ENGINE_MODES.LEGACY);
      }
      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch {
      // History replacement may be restricted in sandboxed contexts.
    }
  }

  function hasStagedChanges() {
    if (!activeSession || !activeSignature) return false;
    return configSignature(stagedConfig) !== activeSignature;
  }

  function updateLoadingOverlay(snap) {
    if (!loadingActive && !launchInFlight) {
      loadingOverlayEl.hidden = true;
      return;
    }
    if (loadingErrorMessage) {
      loadingOverlayEl.hidden = false;
      loadingPctEl.textContent = `${loadingMaxPercent}%`;
      loadingBarFillEl.style.width = `${loadingMaxPercent}%`;
      loadingPhaseEl.textContent = 'Launch failed';
      loadingDetailEl.textContent = loadingErrorMessage;
      loadingSettingsBtn.hidden = false;
      return;
    }
    const elapsedMs = Math.max(0, performance.now() - loadingStartedAtMs);
    const status = deriveSimulationLoadingStatus(snap, {
      launchInFlight,
      elapsedMs,
      autoPlay: loadingAutoPlay,
      previousPercent: loadingMaxPercent
    });
    if (
      status.blocked
      && !launchInFlight
      && activeSignature
      && activeConfigSnapshot
      && workerLaneFallbackAttemptedSig !== activeSignature
      && /(?:worker-owned resident lane unavailable.*(?:external instance reference no longer exists|device.*lost|mapasync|schedule-step-stage-error|blocked-worker-unavailable|worker-error|worker-lane-bridge-unavailable|presentation-error|blocked-adapter-unavailable|blocked-webgpu-unavailable|blocked-context-unavailable|blocked-canvas-unavailable|transfer-error)|worker-offscreen-presentation-(?:device-lost(?=$|[\s:)])|worker-error(?=$|[\s:)])|transfer-error(?=$|[\s:)])|error(?=$|[\s:)])|blocked-)|worker-offscreen-resident-(?:stage|schedule|isosurface-presentation)-.*(?:failed|timeout|error|lost))/i.test(String(status.detail || ''))
    ) {
      const recoverySnapshot = structuredClone(activeConfigSnapshot);
      const recoverySig = activeSignature;
      workerLaneFallbackAttemptedSig = recoverySig;
      loadingPhaseEl.textContent = 'Recovering on single-device WebGPU lane…';
      loadingDetailEl.textContent = 'Worker GPUDevice was reclaimed by the OS/driver; relaunching in compact single-device mode.';
      loadingSettingsBtn.hidden = true;
      loadingOverlayEl.hidden = false;
      void launchFromStaged({
        closeModalAfter: true,
        autoStartOverride: loadingAutoPlay,
        syncUrl: false,
        configOverride: recoverySnapshot,
        forceSingleDeviceFallback: true
      });
      return;
    }
    loadingMaxPercent = status.percent;
    loadingPctEl.textContent = `${status.percent}%`;
    loadingBarFillEl.style.width = `${status.percent}%`;
    loadingPhaseEl.textContent = status.phase;
    loadingDetailEl.textContent = status.detail;
    loadingSettingsBtn.hidden = !status.blocked;
    if (status.ready) {
      loadingActive = false;
      loadingOverlayEl.hidden = true;
    } else {
      loadingOverlayEl.hidden = false;
    }
  }

  function updateChromeAndStatus() {
    const validation = validateStagedSimulationConfig(stagedConfig);
    const dirty = hasStagedChanges();
    const snap = activeSession?.getTelemetrySnapshot?.() || null;
    updateLoadingOverlay(snap);

    menuToggleBtn.classList.toggle('has-staged-changes', dirty);
    emptyStateEl.hidden = Boolean(activeSession || launchInFlight || loadingActive);

    if (!validation.valid) {
      validationAlertEl.hidden = false;
      validationTextEl.textContent = validation.errors[0];
      fitAllBtn.hidden = validation.bodyErrors.size === 0;
      fitAllBtn.textContent = validation.overlaps?.length > 0
        ? 'Fit & Separate Bodies'
        : 'Fit in Container';
    } else {
      validationAlertEl.hidden = true;
    }

    launchBtn.disabled = launchInFlight || !validation.valid;
    if (launchInFlight) {
      launchBtn.textContent = 'Launching…';
    } else if (activeSession) {
      launchBtn.textContent = dirty ? 'Relaunch (Apply Changes)' : 'Relaunch';
    } else {
      launchBtn.textContent = 'Launch Simulation';
    }

    const hasActive = Boolean(activeSession);
    const visuallyReady = Boolean(
      hasActive
      && !loadingActive
      && !launchInFlight
      && snap?.visualUpdatesReady === true
      && snap?.pendingPreviewActive !== true
    );
    stopBtn.hidden = !hasActive;
    playbackBarEl.hidden = !visuallyReady;

    if (hasActive) {
      playBtn.textContent = snap?.playing ? 'Pause' : 'Play';
      playBtn.disabled = !visuallyReady || Boolean(snap?.blocked);
      stepBtn.disabled = !visuallyReady || Boolean(snap?.blocked);
    }

    if (launchInFlight || loadingActive) {
      statusPillEl.dataset.state = 'staged';
      statusPillEl.textContent = `${loadingPhaseEl.textContent} (${loadingMaxPercent}%)`;
    } else if (!validation.valid) {
      statusPillEl.dataset.state = 'error';
      statusPillEl.textContent = validation.overlaps?.length > 0 ? 'Bodies overlap' : 'Fix setup bounds';
    } else if (snap?.blocked) {
      statusPillEl.dataset.state = 'error';
      statusPillEl.textContent = 'Blocked';
    } else if (dirty) {
      statusPillEl.dataset.state = 'staged';
      statusPillEl.textContent = 'Staged edits · Live unaffected';
    } else if (hasActive) {
      statusPillEl.dataset.state = 'running';
      const label = activePresetLabel || 'Custom';
      statusPillEl.textContent = snap?.playing ? `Running · ${label}` : `Paused · ${label}`;
    } else {
      statusPillEl.dataset.state = 'idle';
      statusPillEl.textContent = 'Unallocated';
    }

    miniHudEl.hidden = !miniHudPinned || !visuallyReady;
    const ncSnap = activeSession ? (globalThis.__ulgNuclearCherenkovStatus ?? null) : null;
    if (!activeSession) {
      globalThis.__ulgNuclearCherenkovStatus = null;
    }
    if (!miniHudEl.hidden && snap) {
      const label = activePresetLabel || 'Custom';
      const engineTag = activeEngineMode === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1 ? 'Eshkol SSE1' : 'Classic SS';
      if (snap.playing && !snap.workerVisualReady && !snap.mainNativeVisualReady && snap.stepCount === 0) {
        miniHudEl.textContent = `${label} · ${engineTag} · compiling WebGPU shaders…`;
      } else {
        const stateTag = snap.playing ? '▶' : '❚❚';
        const ncTag = ncSnap?.enabled
          ? (ncSnap.cherenkovActive
            ? ` · Cherenkov ${ncSnap.isotopes.join('+')} θ=${ncSnap.cherenkovAngleDeg.toFixed(1)}° (β=${ncSnap.cherenkovBeta.toFixed(2)}>1/n · sciVal=false)`
            : ` · Decay ${ncSnap.isotopes.join('+')} (below Cherenkov threshold · sciVal=false)`)
          : '';
        miniHudEl.textContent = `${stateTag} ${label} · ${engineTag} · t=${snap.simTimeS.toFixed(3)}s · ${snap.stepCount} steps${ncTag}`;
      }
    }

    if (diagnosticsOpen) {
      const capLine = capabilityProfile
        ? `PeerCompute capabilities: ${capabilityProfile.summaryBadge} | adapter=${capabilityProfile.webgpu?.adapterName || 'n/a'} | mcBudget=${capabilityProfile.recommendedMarchingCubesVertexBudgetMB}MB | dpr=${capabilityProfile.recommendedPixelRatio} | preset=${capabilityProfile.qualityPreset}`
        : 'PeerCompute capabilities: probing…';
      if (!snap) {
        diagnosticsSummaryEl.textContent = 'No simulation allocated (0 GPU buffers, 0 particles).';
        diagnosticsPreEl.textContent = capLine;
      } else {
        diagnosticsSummaryEl.textContent = snap.fpsText
          || `sim t=${snap.simTimeS.toFixed(3)}s · steps=${snap.stepCount} · rebuild=${snap.rebuildStatus || 'ready'}`;
        const archLines = [
          `Solver engine: ${activeEngineMode === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1 ? 'Eshkol SSE1 (Gate 1-2 + Polytope + Gate 2)' : 'Classic Canonical SS MLS-MPM'} (staged=${studioEngineToggle.resolveEffectiveEngine()})`,
          capLine
        ];
        const a2 = globalThis.__ulgA2IncrementalSpatialStatus;
        if (a2) {
          archLines.push(`A2 incremental CSR: hits=${a2.incrementalHits ?? 0} full=${a2.fullRadixBuilds ?? 0} mode=${a2.lastMode ?? 'n/a'}`);
        }
        const a3 = globalThis.__ulgA3RegionalClosureStatus;
        const a3t = globalThis.__ulgA3ThermalRegionalClosureStatus;
        if (a3 || a3t) {
          archLines.push(`A3 regional closures: pressure=${a3?.adoptedSchedules ?? 0} thermalG4=${a3t?.adoptedSchedules ?? 0} (${a3t?.regionCount ?? 0} regions)`);
        }
        const a4 = globalThis.__ulgA4GasResponseStatus;
        if (a4) {
          archLines.push(`A4 2-D gas closures: ${a4.functionCount ?? 0} fns / ${a4.materialCount ?? 0} mats (gpu=${Boolean(a4.gpuTableUploaded)})`);
        }
        const triadA4 = globalThis.__ulgTriadA4ClosureStatus;
        if (triadA4 && triadA4.active) {
          archLines.push(`Triad A4 GPU envelopes: gen=${triadA4.generation ?? 0} fns=${triadA4.functionCount ?? 0} triadMats=${triadA4.triadMaterialCount ?? 0} gasMats=${triadA4.gasMaterialCount ?? 0}`);
        }
        const dynLod = globalThis.__ulgDynamicHierarchyLodStatus;
        if (dynLod) {
          archLines.push(`Dynamic SS LOD: levels=${dynLod.activeLevelCount} (${dynLod.minLevel}..${dynLod.maxLevel}) action=${dynLod.action} util=${(Number(dynLod.hardwareBudgetUtilization) || 0).toFixed(2)} transitions=${dynLod.transitionCount ?? 0}`);
        }
        const atlas = globalThis.__ulgScaleAtlasStatus;
        if (atlas) {
          archLines.push(`40-OOM Scale Atlas: charts=${atlas.activeChartCount} span=${(Number(atlas.levelSpanOom) || 0).toFixed(2)} OOM [${atlas.globalMinLevel}..${atlas.globalMaxLevel}] multipolePairs=${atlas.multipoleCoupledPairs ?? 0}`);
        }
        const impT = globalThis.__ulgImplicitThermalStatus;
        if (impT) {
          archLines.push(`Implicit Thermal PCG: dispatched=${Boolean(impT.dispatchedOnGpu)} recommended=${Boolean(impT.recommended)} Fo=${(Number(impT.maxFourierNumber) || 0).toFixed(3)} (thr=${impT.thresholdFo}) passes=${impT.passCount ?? 0} reason=${impT.reason}`);
        }
        const dagEpoch = globalThis.__ulgLawDagEpochStatus;
        if (dagEpoch) {
          const irLive = dagEpoch.compiledLawIrLive ?? dagEpoch.compiledLawIr;
          const liveDispatches = Number(dagEpoch.compiledLawIrLive?.liveDispatchCount ?? dagEpoch.compiledLawIr?.liveDispatchCount ?? 0);
          archLines.push(`Law-DAG Epoch: valid=${Boolean(dagEpoch.valid)} stages=${dagEpoch.stageCount ?? 0} mode=${dagEpoch.executionMode ?? 'procedural'} lawIr=${Boolean(dagEpoch.compiledLawIr?.valid)} (gpuDispatches=${liveDispatches})`);
        }
        const lawWatch = globalThis.__ulgLawEnvelopeWatchStatus;
        if (lawWatch) {
          archLines.push(`Eshkol Law Envelopes: active=${Boolean(lawWatch.active)} gen=${lawWatch.generation ?? 0} fns=${lawWatch.functionCount ?? 0} homog=on domHash=on policy=${lawWatch.fallbackPolicy}`);
        }
        const rep = globalThis.__ulgRepresentativeParticlesStatus;
        if (rep) {
          const meanEnt = Number(rep.meanEntitiesPerCarrier || 0);
          const entText = meanEnt > 0 ? meanEnt.toExponential(2) : '0';
          archLines.push(`Representative Particles: carriers=${rep.activeCarrierCount} spares=${rep.spareLineageCapacity} meanEntities=${entText} stefanSkin=${Boolean(rep.stefanExactSkinLedgerActive)} bulkCoarsen=${Boolean(rep.bulkCoarsenEnabled)}`);
        }
        const cd = globalThis.__ulgChainDeepeningStatus;
        if (cd) {
          archLines.push(`N-Level Chain Deepening: subcycle=${cd.fineSubstepsPerCoarseStep}x ipEnv=${cd.implicitPressureEnvelope?.fallbackMode ?? 'n/a'} solidL0=on hydrostaticAir=${Boolean(cd.explicitHydrostaticAirActive)} (rhoRef=${cd.ambientReferenceDensityKgPerM3})`);
        }
        const a5 = globalThis.__ulgA5SolidStatus;
        if (a5) {
          archLines.push(`A5 solids: rigid=${a5.rigidBodyCount ?? 0} deformable=${a5.sol4DeformableSurfaceCount ?? 0} sol5=${Boolean(a5.sol5FractureActive)} sol6=${Boolean(a5.sol6MultilevelActive)}`);
        }
        const a6Mesh = globalThis.__ulgA6PeerMeshStatus;
        const a6Bridge = globalThis.__ulgA6ClosureBridgeStatus;
        if (a6Mesh || a6Bridge) {
          const rtcCount = Array.isArray(a6Mesh?.webrtcDataChannelPeers) ? a6Mesh.webrtcDataChannelPeers.length : 0;
          archLines.push(`A6 derivation: transport=${a6Mesh?.transport ?? 'local'} connected=${Boolean(a6Mesh?.connected)} peers=${a6Mesh?.remotePeerCount ?? 0} webrtc=${rtcCount} quorum=${Boolean(a6Mesh?.quorumReady)} debt=${a6Bridge?.remoteDebtCount ?? 0}`);
        }
        const nc = globalThis.__ulgNuclearCherenkovStatus;
        if (nc?.enabled) {
          archLines.push(`Phase 8 Nuclear/Cherenkov: isotopes=${nc.isotopes.join(',')} medium=${nc.medium}(n=${nc.refractiveIndex}) cherenkov=${nc.cherenkovActive ? `ON θ=${nc.cherenkovAngleDeg.toFixed(1)}°` : 'OFF'} β=${nc.cherenkovBeta.toFixed(3)} thr=${nc.cherenkovThresholdBeta.toFixed(3)} power=${nc.thermalPowerW.toExponential(2)}W nucleonErr=${nc.nucleonConservationRelError.toExponential(1)} scientificValidation=false`);
        }
        const archSuffix = archLines.length > 0 ? `\n\n--- Architecture ---\n${archLines.join('\n')}` : '';
        diagnosticsPreEl.textContent = `${snap.statusText || ''}${archSuffix}`.trim();
      }
    }
  }

  function setActiveTab(nextTab) {
    activeTab = nextTab;
    for (const btn of tabButtons) {
      btn.setAttribute('aria-selected', String(btn.dataset.tab === activeTab));
    }
    for (const [name, panel] of Object.entries(tabPanels)) {
      panel.hidden = name !== activeTab;
    }
    if (nextTab === 'presets') {
      clearBrowserUrlParams();
    }
  }

  function setModalOpen(nextOpen) {
    modalOpen = Boolean(nextOpen);
    modalBackdrop.hidden = !modalOpen;
    menuToggleBtn.setAttribute('aria-expanded', String(modalOpen));
    if (modalOpen) {
      renderAllTabs();
      updateChromeAndStatus();
      activeSession?.setDiagnosticsVisible?.(diagnosticsOpen);
    } else {
      activeSession?.setDiagnosticsVisible?.(false);
      const snap = activeSession?.getTelemetrySnapshot?.() || null;
      if (
        activeSession
        && !launchInFlight
        && !loadingErrorMessage
        && !snap?.blocked
        && !(snap?.visualUpdatesReady === true && snap?.pendingPreviewActive !== true)
      ) {
        loadingActive = true;
      }
      updateChromeAndStatus();
    }
  }

  function createSolverEngineBlock(scopeId) {
    const engineState = studioEngineToggle.getState();
    const isSse1 = engineState.eshkolSse1Enabled;
    const block = document.createElement('div');
    block.className = 'ulg-card-block';
    block.dataset.ulgSolverEngineBlock = scopeId;

    const head = document.createElement('div');
    head.className = 'ulg-section-head';
    head.style.marginBottom = '8px';

    const title = document.createElement('h3');
    title.className = 'ulg-section-title';
    title.textContent = 'MLS-MPM Physics Engine';

    const badge = document.createElement('span');
    badge.className = 'ulg-chip';
    badge.dataset.ulgEngineBadge = scopeId;
    badge.textContent = isSse1
      ? 'Eshkol SSE1 · Default (On)'
      : (engineState.fallbackReason === 'webgpu-unavailable'
          ? 'Classic MLS-MPM (WebGPU unavailable)'
          : 'Classic MLS-MPM');
    head.append(title, badge);
    block.appendChild(head);

    const toggleRow = document.createElement('label');
    toggleRow.className = 'ulg-toggle-item';
    toggleRow.style.marginBottom = '8px';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    if (scopeId === 'presets') cb.id = 'ulg-engine-sse1-toggle';
    cb.dataset.ulgEngineSse1Toggle = scopeId;
    cb.checked = isSse1;
    cb.disabled = engineState.fallbackReason === 'webgpu-unavailable';
    cb.addEventListener('change', () => {
      setStudioEngineMode(
        cb.checked ? ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1 : ULG_STUDIO_ENGINE_MODES.LEGACY
      );
    });
    const labelText = document.createElement('span');
    labelText.textContent = 'Eshkol SSE1 GPU Engine (Default) — zero-CAS active-grid MLS-MPM with Gate 1–2 materials, Polytope Atlas & Gate 2 reactions';
    toggleRow.append(cb, labelText);
    block.appendChild(toggleRow);

    const seg = document.createElement('div');
    seg.className = 'ulg-segmented';
    for (const [mode, label] of [
      [ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1, 'Eshkol SSE1 (Fast · Default)'],
      [ULG_STUDIO_ENGINE_MODES.LEGACY, 'Classic Canonical SS']
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.ulgEngineChoice = mode;
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(engineState.effectiveEngine === mode));
      if (mode === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1 && engineState.fallbackReason === 'webgpu-unavailable') {
        btn.disabled = true;
      }
      btn.addEventListener('click', () => {
        setStudioEngineMode(mode);
      });
      seg.appendChild(btn);
    }
    block.appendChild(seg);

    const help = document.createElement('p');
    help.className = 'ulg-section-help';
    help.style.margin = '8px 0 0';
    help.textContent = isSse1
      ? 'Eshkol SSE1 runs fused single-submit GPU bursts with live Gate 1–2 materials, Gate 2 reactions, and rigid-solid coupling. Toggle off to compare against the Classic Canonical SS solver (applied on Launch / Relaunch).'
      : 'Classic Canonical SS runs the original multi-level Schroeder MLS-MPM solver with exact 2⁻¹⁴⁹ mass/energy ledgers. Toggle Eshkol SSE1 back on for high-speed fused GPU stepping (applied on Launch / Relaunch).';
    block.appendChild(help);
    return block;
  }

  function renderPresetsTab() {
    const panel = tabPanels.presets;
    panel.replaceChildren();
    panel.appendChild(createSolverEngineBlock('presets'));
    const head = document.createElement('div');
    head.className = 'ulg-section-head';
    head.innerHTML = '<h3 class="ulg-section-title">Curated Scenarios</h3><span class="ulg-section-help" style="margin:0;">Selecting a preset only stages its setup — live runs stay untouched until you relaunch.</span>';
    panel.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'ulg-preset-grid';

    for (const entry of SPH_PHASE_SCENARIO_PRESETS) {
      const preview = buildStagedConfigFromPreset(entry.id);
      const count = totalParticlesOf(preview.bodies);
      const box = preview.boxDimensionsM;
      const materials = [...new Set(preview.bodies.map((b) => b.material.toUpperCase()))].join(' + ');
      const boxStr = box[0] < 0.5
        ? `${Math.round(box[0] * 1000)} mm cube`
        : `${fmtMeters(box[0])} m cube`;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ulg-preset-card';
      card.dataset.presetId = entry.id;
      card.dataset.selected = String(stagedConfig.presetId === entry.id);
      card.innerHTML = `
        <div class="ulg-preset-card-title">${entry.label}</div>
        <div class="ulg-preset-card-copy">${entry.summary || ''}</div>
        <div class="ulg-chip-row">
          <span class="ulg-chip">${materials}</span>
          <span class="ulg-chip">${count.toLocaleString()} particles</span>
          <span class="ulg-chip">${boxStr}</span>
          <span class="ulg-chip">Isosurface</span>
        </div>
      `;
      card.addEventListener('click', () => {
        const next = buildStagedConfigFromPreset(entry.id);
        next.display = { ...stagedConfig.display };
        next.engine = studioEngineToggle.resolveEffectiveEngine();
        stagedConfig = next;
        syncUrlFromStagedConfig();
        renderAllTabs();
        updateChromeAndStatus();
      });
      grid.appendChild(card);
    }

    const customCard = document.createElement('button');
    customCard.type = 'button';
    customCard.className = 'ulg-preset-card';
    customCard.dataset.presetId = 'custom';
    customCard.dataset.selected = String(stagedConfig.presetId === 'custom' && !stagedConfig.customTemplateId);
    customCard.innerHTML = `
      <div class="ulg-preset-card-title">Custom Sandbox</div>
      <div class="ulg-preset-card-copy">Start from a clean floor-centered container and assemble any materials from the periodic table.</div>
      <div class="ulg-chip-row">
        <span class="ulg-chip">118 Elements</span>
        <span class="ulg-chip">Floor Origin (0,0,0)</span>
      </div>
    `;
    customCard.addEventListener('click', () => {
      const next = buildBlankCustomConfig();
      next.display = { ...stagedConfig.display };
      next.engine = studioEngineToggle.resolveEffectiveEngine();
      stagedConfig = next;
      syncUrlFromStagedConfig();
      renderAllTabs();
      updateChromeAndStatus();
    });
    grid.appendChild(customCard);
    for (const tmpl of STUDIO_CUSTOM_TEMPLATES) {
      const tmplCard = document.createElement('button');
      tmplCard.type = 'button';
      tmplCard.className = 'ulg-preset-card';
      tmplCard.dataset.customTemplateId = tmpl.id;
      tmplCard.dataset.selected = String(stagedConfig.presetId === 'custom' && stagedConfig.customTemplateId === tmpl.id);
      tmplCard.innerHTML = `
        <div class="ulg-preset-card-title">${tmpl.label}</div>
        <div class="ulg-preset-card-copy">${tmpl.summary}</div>
        <div class="ulg-chip-row">
          ${tmpl.chips.map((c) => `<span class="ulg-chip">${c}</span>`).join('')}
        </div>
      `;
      tmplCard.addEventListener('click', () => {
        const next = buildStagedConfigFromCustomTemplate(tmpl.id);
        next.display = { ...stagedConfig.display };
        next.engine = studioEngineToggle.resolveEffectiveEngine();
        stagedConfig = next;
        syncUrlFromStagedConfig();
        renderAllTabs();
        updateChromeAndStatus();
      });
      grid.appendChild(tmplCard);
    }
    panel.appendChild(grid);
  }

  function markStagedCustom() {
    stagedConfig.presetId = 'custom';
    stagedConfig.customTemplateId = null;
    // Pause any running live simulation when controls are edited so nothing
    // dynamically mutates under the user until they press Play or Relaunch.
    const snap = activeSession?.getTelemetrySnapshot?.() || null;
    if (snap?.running === true) {
      activeSession?.togglePlay?.();
    }
    syncUrlFromStagedConfig();
  }

  function renderBodiesTab() {
    const panel = tabPanels.bodies;
    panel.replaceChildren();
    const validation = validateStagedSimulationConfig(stagedConfig);
    const bounds = containerBoundsForFrame(stagedConfig.boxDimensionsM, 'floor-centered');

    const head = document.createElement('div');
    head.className = 'ulg-section-head';
    const summary = document.createElement('div');
    summary.innerHTML = `
      <h3 class="ulg-section-title">Material Bodies (${stagedConfig.bodies.length}) · ${totalParticlesOf(stagedConfig.bodies).toLocaleString()} particles</h3>
      <p class="ulg-section-help" style="margin:3px 0 0;">
        Origin <code>(0, 0, 0)</code> is locked at the center of the container floor:
        X ∈ [${fmtMeters(bounds.minM[0])}, ${fmtMeters(bounds.maxM[0])}] m,
        Y ∈ [0, ${fmtMeters(bounds.maxM[1])}] m,
        Z ∈ [${fmtMeters(bounds.minM[2])}, ${fmtMeters(bounds.maxM[2])}] m.
      </p>
    `;
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.id = 'ulg-add-body-btn';
    addBtn.className = 'ulg-btn ulg-btn-sm';
    addBtn.textContent = '+ Add Body';
    addBtn.addEventListener('click', () => {
      const box = stagedConfig.boxDimensionsM;
      const template = stagedConfig.bodies[stagedConfig.bodies.length - 1] || {
        material: 'h2o',
        sizeM: [box[0] * 0.25, box[1] * 0.25, box[2] * 0.25],
        centerM: [0, box[1] * 0.125, 0],
        temperatureK: 293.15,
        particlesPerEdge: [3, 3, 3],
        velocityMPerS: [0, 0, 0]
      };
      const idInfo = stagedConfig.bodies.length > 0
        ? allocateNextSphInitialBodyIdentity(stagedConfig.bodies)
        : { id: 'body-1', domainId: 1 };
      const topY = stagedConfig.bodies.reduce(
        (maxY, b) => Math.max(maxY, b.centerM[1] + b.sizeM[1] / 2),
        0
      );
      const pitchY = template.sizeM[1] / template.particlesPerEdge[1];
      const desiredCenterY = Math.min(
        box[1] - template.sizeM[1] / 2,
        topY + pitchY * 0.5 + template.sizeM[1] / 2
      );
      const candidate = {
        id: idInfo.id,
        domainId: idInfo.domainId,
        material: template.material,
        sizeM: [...template.sizeM],
        centerM: [0, Math.max(template.sizeM[1] / 2, roundNice(desiredCenterY, 5)), 0],
        temperatureK: template.temperatureK,
        particlesPerEdge: [...template.particlesPerEdge],
        velocityMPerS: [0, 0, 0]
      };
      const placed = findNonOverlappingPlacementForBody(candidate, stagedConfig.bodies, box, {
        coordinateFrame: 'floor-centered'
      }) || clampSphInitialBodyToContainer(candidate, box, { coordinateFrame: 'floor-centered' }) || candidate;
      stagedConfig.bodies = [...stagedConfig.bodies, {
        ...placed,
        centerM: Array.from(placed.centerM).map((v) => roundNice(v, 6)),
        sizeM: Array.from(placed.sizeM).map((v) => roundNice(v, 6)),
        particlesPerEdge: [...placed.particlesPerEdge],
        velocityMPerS: [...placed.velocityMPerS]
      }];
      markStagedCustom();
      renderAllTabs();
      updateChromeAndStatus();
    });
    head.append(summary, addBtn);
    panel.appendChild(head);

    const list = document.createElement('div');
    list.className = 'ulg-body-list';

    stagedConfig.bodies.forEach((body, index) => {
      const card = document.createElement('article');
      card.className = 'ulg-body-card';
      card.dataset.bodyId = body.id;
      const errMsg = validation.bodyErrors.get(body.id) || null;
      if (errMsg) card.dataset.invalid = 'true';

      const count = body.particlesPerEdge.reduce((p, n) => p * n, 1);
      const cardHead = document.createElement('div');
      cardHead.className = 'ulg-body-card-head';
      const bodyMeta = document.createElement('div');
      bodyMeta.className = 'ulg-body-meta';
      const bodyNameEl = document.createElement('span');
      bodyNameEl.className = 'ulg-body-name';
      bodyNameEl.textContent = String(body.id ?? '');
      const bodyCountChip = document.createElement('span');
      bodyCountChip.className = 'ulg-chip';
      bodyCountChip.textContent = `${count.toLocaleString()} particles`;
      const bodySizeChip = document.createElement('span');
      bodySizeChip.className = 'ulg-chip';
      bodySizeChip.textContent = `${fmtMeters(body.sizeM[0])} × ${fmtMeters(body.sizeM[1])} × ${fmtMeters(body.sizeM[2])} m`;
      bodyMeta.append(bodyNameEl, bodyCountChip, bodySizeChip);
      cardHead.appendChild(bodyMeta);

      const actions = document.createElement('div');
      actions.className = 'ulg-body-actions';
      const mkBtn = (label, title, onClick, disabled = false, extraClass = '') => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ulg-btn ulg-btn-subtle ulg-btn-sm ${extraClass}`.trim();
        b.textContent = label;
        b.title = title;
        b.disabled = disabled;
        b.addEventListener('click', onClick);
        return b;
      };
      actions.append(
        mkBtn('Floor', 'Seat body bottom on floor (Y = sizeY/2)', () => {
          body.centerM = [body.centerM[0], roundNice(body.sizeM[1] / 2, 6), body.centerM[2]];
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }),
        mkBtn('Center', 'Center horizontally over floor origin (X=0, Z=0)', () => {
          body.centerM = [0, body.centerM[1], 0];
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }),
        mkBtn('↑', 'Move up', () => {
          stagedConfig.bodies = moveSphInitialBody(stagedConfig.bodies, body.id, index - 1).bodies.map((b) => ({
            ...b, centerM: [...b.centerM], sizeM: [...b.sizeM], particlesPerEdge: [...b.particlesPerEdge], velocityMPerS: [...b.velocityMPerS]
          }));
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }, index === 0),
        mkBtn('↓', 'Move down', () => {
          stagedConfig.bodies = moveSphInitialBody(stagedConfig.bodies, body.id, index + 1).bodies.map((b) => ({
            ...b, centerM: [...b.centerM], sizeM: [...b.sizeM], particlesPerEdge: [...b.particlesPerEdge], velocityMPerS: [...b.velocityMPerS]
          }));
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }, index === stagedConfig.bodies.length - 1),
        mkBtn('Copy', 'Duplicate body (placed without overlapping)', () => {
          const existingIds = new Set(stagedConfig.bodies.map((b) => b.id));
          const dupResult = duplicateSphInitialBody(stagedConfig.bodies, body.id);
          const duplicated = dupResult.bodies.find((b) => !existingIds.has(b.id))
            || dupResult.bodies[dupResult.bodies.length - 1];
          const placed = findNonOverlappingPlacementForBody(duplicated, stagedConfig.bodies, stagedConfig.boxDimensionsM, {
            coordinateFrame: 'floor-centered'
          }) || duplicated;
          stagedConfig.bodies = [
            ...stagedConfig.bodies,
            {
              ...placed,
              centerM: Array.from(placed.centerM).map((v) => roundNice(v, 6)),
              sizeM: Array.from(placed.sizeM).map((v) => roundNice(v, 6)),
              particlesPerEdge: [...placed.particlesPerEdge],
              velocityMPerS: [...placed.velocityMPerS]
            }
          ];
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }),
        mkBtn('Remove', 'Remove body', () => {
          stagedConfig.bodies = stagedConfig.bodies.filter((b) => b.id !== body.id);
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }, stagedConfig.bodies.length <= 1, 'ulg-btn-danger')
      );
      cardHead.appendChild(actions);
      card.appendChild(cardHead);

      if (errMsg) {
        const inlineErr = document.createElement('div');
        inlineErr.className = 'ulg-body-inline-error';
        inlineErr.textContent = errMsg;
        card.appendChild(inlineErr);
      }

      // Row 1: Material + Temperature
      const row1 = document.createElement('div');
      row1.className = 'ulg-grid-2';

      const matField = document.createElement('div');
      matField.className = 'ulg-field';
      matField.innerHTML = '<label class="ulg-field-label"><span>Material</span></label>';
      const matRow = document.createElement('div');
      matRow.className = 'ulg-material-row';
      const matSelect = document.createElement('select');
      matSelect.className = 'ulg-select';
      let found = false;
      for (const opt of MATERIAL_OPTIONS) {
        const o = document.createElement('option');
        o.value = opt.key;
        o.textContent = opt.label;
        if (opt.key === body.material) { o.selected = true; found = true; }
        matSelect.appendChild(o);
      }
      if (!found) {
        const o = document.createElement('option');
        o.value = body.material;
        o.textContent = `${body.material} (custom)`;
        o.selected = true;
        matSelect.prepend(o);
      }
      matSelect.addEventListener('change', () => {
        body.material = matSelect.value;
        markStagedCustom();
        renderPresetsTab();
        updateChromeAndStatus();
      });
      const ptBtn = document.createElement('button');
      ptBtn.type = 'button';
      ptBtn.className = 'ulg-btn ulg-btn-sm';
      ptBtn.textContent = 'PT';
      ptBtn.title = 'Choose from periodic table';
      ptBtn.addEventListener('click', () => {
        openPeriodicTableDialog({
          root,
          currentValue: body.material,
          title: body.id,
          onSelect: (materialKey) => {
            body.material = materialKey;
            markStagedCustom();
            renderAllTabs();
            updateChromeAndStatus();
          }
        });
      });
      matRow.append(matSelect, ptBtn);
      matField.appendChild(matRow);

      const tempField = document.createElement('label');
      tempField.className = 'ulg-field';
      tempField.innerHTML = `<span class="ulg-field-label"><span>Temperature (K)</span><span class="ulg-field-hint">${fmtTempC(body.temperatureK)}</span></span>`;
      const tempInput = document.createElement('input');
      tempInput.type = 'number';
      tempInput.className = 'ulg-input';
      tempInput.step = 'any';
      tempInput.min = '1';
      tempInput.value = String(body.temperatureK);
      tempInput.addEventListener('change', () => {
        const v = Number(tempInput.value);
        if (Number.isFinite(v) && v > 0) {
          body.temperatureK = v;
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        }
      });
      tempField.appendChild(tempInput);
      row1.append(matField, tempField);
      card.appendChild(row1);

      // Row 1b: Solid Mechanics Mode (Auto / Rigid / Deformable SOL-4 / Continuum)
      const mechField = document.createElement('label');
      mechField.className = 'ulg-field';
      mechField.innerHTML = '<span class="ulg-field-label"><span>Mechanics Carrier</span><span class="ulg-field-hint">Auto promotes cold non-reactive solids to coherent rigid frames</span></span>';
      const mechSelect = document.createElement('select');
      mechSelect.className = 'ulg-select';
      mechSelect.dataset.bodyMechanicsMode = body.id;
      const currentMode = body.mechanicsMode || 'auto';
      for (const [modeVal, modeLabel] of BODY_MECHANICS_MODE_OPTIONS) {
        const o = document.createElement('option');
        o.value = modeVal;
        o.textContent = modeLabel;
        if (modeVal === currentMode) o.selected = true;
        mechSelect.appendChild(o);
      }
      mechSelect.addEventListener('change', () => {
        if (mechSelect.value === 'auto') {
          delete body.mechanicsMode;
          delete body.angularVelocityRadPerS;
        } else {
          body.mechanicsMode = mechSelect.value;
          if (mechSelect.value !== 'rigid') delete body.angularVelocityRadPerS;
        }
        markStagedCustom();
        renderBodiesTab();
        updateChromeAndStatus();
      });
      mechField.appendChild(mechSelect);
      card.appendChild(mechField);

      // Row 1c: Optional Phase 8 Isotope selector derived live from Gate 1 nuclear closure across Z = 1..118
      const isotopeChoices = discoverGate1IsotopesForMaterial(body.material);
      if (isotopeChoices.length > 0) {
        const isoField = document.createElement('label');
        isoField.className = 'ulg-field';
        isoField.innerHTML = '<span class="ulg-field-label"><span>Isotope (Phase 8 Nuclear / Cherenkov)</span><span class="ulg-field-hint">Gate 1 (Z, A) exact nucleon ledger · scientificValidation=false</span></span>';
        const isoSelect = document.createElement('select');
        isoSelect.className = 'ulg-select';
        isoSelect.dataset.bodyIsotope = body.id;
        const naturalDefaultCh = resolveBodyIsotopeChannel({ material: body.material });
        const stableOpt = document.createElement('option');
        stableOpt.value = '';
        stableOpt.textContent = naturalDefaultCh
          ? `${naturalDefaultCh.isotope} (natural radioactive default)`
          : 'Stable (no decay)';
        if (!body.isotope) stableOpt.selected = true;
        isoSelect.appendChild(stableOpt);
        const choiceSet = new Set(isotopeChoices);
        if (body.isotope && !choiceSet.has(body.isotope)) {
          const customOpt = document.createElement('option');
          customOpt.value = body.isotope;
          customOpt.textContent = body.isotope;
          customOpt.selected = true;
          isoSelect.appendChild(customOpt);
        }
        for (const iso of isotopeChoices) {
          const o = document.createElement('option');
          o.value = iso;
          o.textContent = iso;
          if (body.isotope === iso) o.selected = true;
          isoSelect.appendChild(o);
        }
        isoSelect.addEventListener('change', () => {
          if (isoSelect.value) body.isotope = isoSelect.value;
          else delete body.isotope;
          markStagedCustom();
          renderBodiesTab();
          updateChromeAndStatus();
        });
        isoField.appendChild(isoSelect);
        card.appendChild(isoField);
      }

      // Row 2: Particles per edge (X, Y, Z) -> derives size
      const ppeField = document.createElement('div');
      ppeField.className = 'ulg-field';
      ppeField.innerHTML = '<span class="ulg-field-label"><span>Particles per Edge</span><span class="ulg-field-hint">Preserves particle pitch</span></span>';
      const ppeGrid = document.createElement('div');
      ppeGrid.className = 'ulg-grid-3';
      ['X', 'Y', 'Z'].forEach((axisLabel, axis) => {
        const wrap = document.createElement('label');
        wrap.className = 'ulg-field';
        wrap.innerHTML = `<span class="ulg-field-label"><span>${axisLabel}</span><span class="ulg-field-hint">${fmtMeters(body.sizeM[axis])} m</span></span>`;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'ulg-input';
        inp.min = '1';
        inp.step = '1';
        inp.value = String(body.particlesPerEdge[axis]);
        inp.addEventListener('change', () => {
          const nextCount = Math.max(1, Math.round(Number(inp.value) || 1));
          const nextPpe = [...body.particlesPerEdge];
          nextPpe[axis] = nextCount;
          try {
            const derivedSize = deriveSphInitialBodySizeM(body, nextPpe);
            body.particlesPerEdge = nextPpe;
            body.sizeM = Array.from(derivedSize).map((v) => roundNice(v, 6));
            markStagedCustom();
            renderAllTabs();
            updateChromeAndStatus();
          } catch {
            renderBodiesTab();
          }
        });
        wrap.appendChild(inp);
        ppeGrid.appendChild(wrap);
      });
      ppeField.appendChild(ppeGrid);
      card.appendChild(ppeField);

      // Row 3: Floor-centered Center Position (X, Y, Z) with live allowed ranges
      const posField = document.createElement('div');
      posField.className = 'ulg-field';
      posField.innerHTML = '<span class="ulg-field-label"><span>Center Position (m · floor origin)</span><span class="ulg-field-hint">Bounds must remain inside container</span></span>';
      const posGrid = document.createElement('div');
      posGrid.className = 'ulg-grid-3';
      ['X', 'Y', 'Z'].forEach((axisLabel, axis) => {
        const half = body.sizeM[axis] / 2;
        const minCenter = bounds.minM[axis] + half;
        const maxCenter = bounds.maxM[axis] - half;
        const wrap = document.createElement('label');
        wrap.className = 'ulg-field';
        wrap.innerHTML = `<span class="ulg-field-label"><span>${axisLabel}</span><span class="ulg-field-hint">[${fmtMeters(minCenter)}, ${fmtMeters(maxCenter)}]</span></span>`;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'ulg-input';
        inp.step = 'any';
        inp.min = String(roundNice(minCenter, 6));
        inp.max = String(roundNice(maxCenter, 6));
        inp.value = String(roundNice(body.centerM[axis], 6));
        inp.addEventListener('change', () => {
          const v = Number(inp.value);
          if (Number.isFinite(v)) {
            body.centerM[axis] = v;
            markStagedCustom();
            renderBodiesTab();
            updateChromeAndStatus();
          }
        });
        wrap.appendChild(inp);
        posGrid.appendChild(wrap);
      });
      posField.appendChild(posGrid);
      card.appendChild(posField);

      // Collapsible initial velocity
      const velDetails = document.createElement('details');
      velDetails.className = 'ulg-details';
      if (body.velocityMPerS.some((v) => v !== 0)) velDetails.open = true;
      velDetails.innerHTML = '<summary>Initial Velocity (m/s)</summary>';
      const velGrid = document.createElement('div');
      velGrid.className = 'ulg-grid-3';
      ['Vx', 'Vy', 'Vz'].forEach((axisLabel, axis) => {
        const wrap = document.createElement('label');
        wrap.className = 'ulg-field';
        wrap.innerHTML = `<span class="ulg-field-label"><span>${axisLabel}</span></span>`;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'ulg-input';
        inp.step = 'any';
        inp.value = String(body.velocityMPerS[axis]);
        inp.addEventListener('change', () => {
          const v = Number(inp.value);
          if (Number.isFinite(v)) {
            body.velocityMPerS[axis] = v;
            markStagedCustom();
            updateChromeAndStatus();
          }
        });
        wrap.appendChild(inp);
        velGrid.appendChild(wrap);
      });
      velDetails.appendChild(velGrid);
      card.appendChild(velDetails);

      list.appendChild(card);
    });
    panel.appendChild(list);
  }

  function renderContainerTab() {
    const panel = tabPanels.container;
    panel.replaceChildren();
    panel.appendChild(createSolverEngineBlock('container'));
    const bounds = containerBoundsForFrame(stagedConfig.boxDimensionsM, 'floor-centered');

    // Container Dimensions block
    const boxBlock = document.createElement('div');
    boxBlock.className = 'ulg-card-block';
    boxBlock.innerHTML = `
      <div class="ulg-section-head">
        <h3 class="ulg-section-title">Container Dimensions (m)</h3>
        <span class="ulg-chip">Floor center = (0, 0, 0)</span>
      </div>
      <p class="ulg-section-help">
        Active bounds: X ∈ [${fmtMeters(bounds.minM[0])}, ${fmtMeters(bounds.maxM[0])}] m ·
        Y ∈ [0, ${fmtMeters(bounds.maxM[1])}] m ·
        Z ∈ [${fmtMeters(bounds.minM[2])}, ${fmtMeters(bounds.maxM[2])}] m.
      </p>
    `;
    const boxGrid = document.createElement('div');
    boxGrid.className = 'ulg-grid-3';
    ['Width (X)', 'Height (Y)', 'Depth (Z)'].forEach((label, axis) => {
      const wrap = document.createElement('label');
      wrap.className = 'ulg-field';
      wrap.innerHTML = `<span class="ulg-field-label"><span>${label}</span></span>`;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'ulg-input';
      inp.step = 'any';
      inp.min = '0.01';
      inp.value = String(roundNice(stagedConfig.boxDimensionsM[axis], 6));
      inp.addEventListener('change', () => {
        const v = Number(inp.value);
        if (Number.isFinite(v) && v > 0) {
          stagedConfig.boxDimensionsM[axis] = v;
          markStagedCustom();
          renderContainerTab();
          renderBodiesTab();
          updateChromeAndStatus();
        }
      });
      wrap.appendChild(inp);
      boxGrid.appendChild(wrap);
    });
    boxBlock.appendChild(boxGrid);
    panel.appendChild(boxBlock);

    // Walls & Atmosphere block
    const envBlock = document.createElement('div');
    envBlock.className = 'ulg-card-block';
    envBlock.innerHTML = '<div class="ulg-section-head"><h3 class="ulg-section-title">Walls &amp; Atmosphere</h3></div>';

    const topGrid = document.createElement('div');
    topGrid.className = 'ulg-grid-2';

    const wallModelField = document.createElement('label');
    wallModelField.className = 'ulg-field';
    wallModelField.innerHTML = '<span class="ulg-field-label"><span>Wall Thermal Boundary</span></span>';
    const wallModelSel = document.createElement('select');
    wallModelSel.className = 'ulg-select';
    for (const [value, text] of [
      ['adiabatic', 'Adiabatic (insulated walls)'],
      ['finite-heat-capacity-lumped-face', 'Finite heat-capacity walls'],
      ['infinite-fixed-temperature-reservoir', 'Fixed-temperature walls']
    ]) {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = text;
      if (stagedConfig.wallModel === value) o.selected = true;
      wallModelSel.appendChild(o);
    }
    wallModelSel.addEventListener('change', () => {
      stagedConfig.wallModel = wallModelSel.value;
      markStagedCustom();
      renderContainerTab();
      updateChromeAndStatus();
    });
    wallModelField.appendChild(wallModelSel);

    const atmModeField = document.createElement('label');
    atmModeField.className = 'ulg-field';
    atmModeField.innerHTML = '<span class="ulg-field-label"><span>Atmosphere</span></span>';
    const atmModeSel = document.createElement('select');
    atmModeSel.className = 'ulg-select';
    for (const [value, text] of [['vacuum', 'Vacuum'], ['air', 'Humid room air']]) {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = text;
      if (stagedConfig.environment.mode === value) o.selected = true;
      atmModeSel.appendChild(o);
    }
    atmModeSel.addEventListener('change', () => {
      const prevMode = stagedConfig.environment.mode;
      stagedConfig.environment.mode = atmModeSel.value;
      // Switching interactively from vacuum to room air promotes to 3-level First-Class
      // Schroeder Chain air (`air3`) by default, retiring the single-level implicit stand-in.
      if (prevMode !== 'air' && atmModeSel.value === 'air' && !(Number(stagedConfig.environment.airHierarchyLevels) >= 2)) {
        stagedConfig.environment.airHierarchyLevels = 3;
        stagedConfig.environment.twoLevelAir = false;
      }
      markStagedCustom();
      renderContainerTab();
      updateChromeAndStatus();
    });
    atmModeField.appendChild(atmModeSel);
    topGrid.append(wallModelField, atmModeField);
    envBlock.appendChild(topGrid);

    if (stagedConfig.wallModel !== 'adiabatic') {
      const wallDetails = document.createElement('details');
      wallDetails.className = 'ulg-details';
      wallDetails.style.marginTop = '12px';
      wallDetails.open = stagedConfig.wallModel === 'infinite-fixed-temperature-reservoir';
      wallDetails.innerHTML = '<summary>Wall Temperatures (K)</summary>';
      const wallGrid = document.createElement('div');
      wallGrid.className = 'ulg-grid-3';
      for (const [faceKey, label] of WALL_FACES) {
        const wrap = document.createElement('label');
        wrap.className = 'ulg-field';
        wrap.innerHTML = `<span class="ulg-field-label"><span>${label}</span><span class="ulg-field-hint">${fmtTempC(stagedConfig.walls[faceKey])}</span></span>`;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'ulg-input';
        inp.step = '5';
        inp.min = '1';
        inp.value = String(stagedConfig.walls[faceKey]);
        inp.addEventListener('change', () => {
          const v = Number(inp.value);
          if (Number.isFinite(v) && v > 0) {
            stagedConfig.walls[faceKey] = v;
            markStagedCustom();
            renderContainerTab();
            updateChromeAndStatus();
          }
        });
        wrap.appendChild(inp);
        wallGrid.appendChild(wrap);
      }
      wallDetails.appendChild(wallGrid);
      envBlock.appendChild(wallDetails);
    }

    if (stagedConfig.environment.mode === 'air') {
      const airGrid = document.createElement('div');
      airGrid.className = 'ulg-grid-3';
      airGrid.style.marginTop = '12px';
      for (const [key, label] of [
        ['temperatureK', 'Air Temp (K)'],
        ['pressurePa', 'Pressure (Pa)'],
        ['humidityPercent', 'Humidity (%)']
      ]) {
        const wrap = document.createElement('label');
        wrap.className = 'ulg-field';
        wrap.innerHTML = `<span class="ulg-field-label"><span>${label}</span></span>`;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.className = 'ulg-input';
        inp.step = 'any';
        inp.value = String(stagedConfig.environment[key]);
        inp.addEventListener('change', () => {
          const v = Number(inp.value);
          if (Number.isFinite(v)) {
            stagedConfig.environment[key] = v;
            markStagedCustom();
            updateChromeAndStatus();
          }
        });
        wrap.appendChild(inp);
        airGrid.appendChild(wrap);
      }
      envBlock.appendChild(airGrid);

      // First-Class Air Schroeder Spatial hierarchy level selector (1, 2, or 3..16-level 2:1 chain)
      const currentAirLevels = (() => {
        const raw = Number(stagedConfig.environment.airHierarchyLevels);
        if (Number.isInteger(raw) && raw >= 1 && raw <= 16) return raw;
        return stagedConfig.environment.twoLevelAir === true ? 2 : 1;
      })();
      const airHierarchyWrap = document.createElement('div');
      airHierarchyWrap.className = 'ulg-field';
      airHierarchyWrap.style.marginTop = '10px';
      const airHierarchyLabel = document.createElement('label');
      airHierarchyLabel.textContent = 'First-Class Air Spatial Hierarchy';
      airHierarchyWrap.appendChild(airHierarchyLabel);
      const airHierarchySelect = document.createElement('select');
      airHierarchySelect.className = 'ulg-select';
      airHierarchySelect.setAttribute('aria-label', 'First-Class Air Spatial Hierarchy');
      const airLevelOptions = [
        [1, '1-Level (Single Grid, implicit ambient)'],
        [2, '2-Level First-Class Air (L0–L1, 2× dyadic span)'],
        [3, '3-Level Schroeder Chain (L0–L2, 4× dyadic span)'],
        [4, '4-Level Schroeder Chain (L0–L3, 8× dyadic span)'],
        [6, '6-Level Schroeder Chain (L0–L5, 32× dyadic span)']
      ];
      if (!airLevelOptions.some(([val]) => val === currentAirLevels)) {
        const span = 2 ** (currentAirLevels - 1);
        airLevelOptions.push([
          currentAirLevels,
          `${currentAirLevels}-Level Schroeder Chain (L0–L${currentAirLevels - 1}, ${span}× dyadic span)`
        ]);
      }
      for (const [val, text] of airLevelOptions) {
        const opt = document.createElement('option');
        opt.value = String(val);
        opt.textContent = text;
        if (val === currentAirLevels) opt.selected = true;
        airHierarchySelect.appendChild(opt);
      }
      airHierarchySelect.addEventListener('change', () => {
        const nextLevels = Math.max(1, Math.min(16, Math.round(Number(airHierarchySelect.value) || 1)));
        stagedConfig.environment.airHierarchyLevels = nextLevels;
        stagedConfig.environment.twoLevelAir = nextLevels === 2;
        markStagedCustom();
        updateChromeAndStatus();
      });
      airHierarchyWrap.appendChild(airHierarchySelect);
      const airHierarchyHint = document.createElement('p');
      airHierarchyHint.className = 'ulg-section-help';
      airHierarchyHint.style.margin = '4px 0 0 0';
      airHierarchyHint.textContent = currentAirLevels >= 3
        ? `N-level 2:1 Schroeder chain (${currentAirLevels} levels, O(1) GPU storage bindings, exact 2⁻¹⁴⁹ mass & energy ledger, retires implicit atmosphere).`
        : currentAirLevels === 2
          ? 'L1 coarse ambient + L0 fine interface, retires implicit atmosphere stand-in.'
          : 'Single fine lattice with implicit ambient atmosphere pressure.';
      airHierarchyWrap.appendChild(airHierarchyHint);
      envBlock.appendChild(airHierarchyWrap);
    }
    panel.appendChild(envBlock);

    // Physical Laws block
    const lawsBlock = document.createElement('div');
    lawsBlock.className = 'ulg-card-block';
    lawsBlock.style.marginBottom = '0';
    lawsBlock.innerHTML = `
      <div class="ulg-section-head">
        <h3 class="ulg-section-title">Physical Laws</h3>
        <span class="ulg-section-help" style="margin:0;">Applied on Launch / Relaunch</span>
      </div>
    `;
    const lawGrid = document.createElement('div');
    lawGrid.className = 'ulg-toggle-grid';
    for (const [key, label] of FORWARD_LAW_TOGGLES) {
      const item = document.createElement('label');
      item.className = 'ulg-toggle-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = Boolean(stagedConfig.laws[key]);
      cb.addEventListener('change', () => {
        stagedConfig.laws[key] = cb.checked;
        markStagedCustom();
        updateChromeAndStatus();
      });
      const span = document.createElement('span');
      span.textContent = label;
      item.append(cb, span);
      lawGrid.appendChild(item);
    }
    lawsBlock.appendChild(lawGrid);
    panel.appendChild(lawsBlock);
  }

  function renderDisplayTab() {
    const panel = tabPanels.display;
    panel.replaceChildren();

    // Lighting
    const lightBlock = document.createElement('div');
    lightBlock.className = 'ulg-card-block';
    lightBlock.innerHTML = '<div class="ulg-section-head"><h3 class="ulg-section-title">Scene Lighting</h3><span class="ulg-chip">Applies live</span></div>';
    const seg = document.createElement('div');
    seg.className = 'ulg-segmented';
    for (const [mode, label] of [
      [SPH_SCENE_LIGHTING_MODE_DEFAULT, 'Normal Lab'],
      [SPH_SCENE_LIGHTING_MODE_DARK_LAB, 'Dark Lab']
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(stagedConfig.display.lightingMode === mode));
      btn.addEventListener('click', () => {
        stagedConfig.display.lightingMode = mode;
        activeSession?.setLightingMode?.(mode, { reason: 'studio-display-lighting' });
        if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
        renderDisplayTab();
      });
      seg.appendChild(btn);
    }
    lightBlock.appendChild(seg);
    panel.appendChild(lightBlock);

    // Background & Surface
    const bgBlock = document.createElement('div');
    bgBlock.className = 'ulg-card-block';
    bgBlock.innerHTML = '<div class="ulg-section-head"><h3 class="ulg-section-title">Background &amp; Surface</h3><span class="ulg-chip">Applies live</span></div>';

    const activeBgImageUrl = pendingLocalBgFile
      ? '__local__'
      : normalizeSphBackgroundImageUrl(
        stagedConfig.display.backgroundImageUrl,
        SPH_DEFAULT_BACKGROUND_IMAGE_URL
      );

    // Bundled background image gallery (plan/background-1..4 + solid color)
    const bgGalleryField = document.createElement('div');
    bgGalleryField.className = 'ulg-field';
    bgGalleryField.style.marginBottom = '14px';
    bgGalleryField.innerHTML = '<span class="ulg-field-label"><span>Background Image</span><span class="ulg-field-hint">Drives live backdrop &amp; reflections</span></span>';
    const bgThumbGrid = document.createElement('div');
    bgThumbGrid.id = 'ulg-bg-image-gallery';
    bgThumbGrid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;margin-top:6px;';

    const makeBgChoiceCard = ({ id, url, label, isSolid = false }) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.bgChoice = id;
      card.dataset.bgUrl = url;
      const isActive = !pendingLocalBgFile && activeBgImageUrl === url;
      card.dataset.active = String(isActive);
      card.style.cssText = [
        'display:flex',
        'flex-direction:column',
        'gap:4px',
        'padding:4px',
        'border-radius:8px',
        `border:1.5px solid ${isActive ? 'var(--ulg-accent,#38d9a9)' : 'rgba(148,186,180,0.22)'}`,
        `background:${isActive ? 'rgba(56,217,169,0.12)' : 'rgba(10,20,26,0.7)'}`,
        'color:var(--ulg-text,#e4f4ef)',
        'cursor:pointer',
        'text-align:left',
        'font-size:11px',
        'transition:border-color 120ms ease,background 120ms ease'
      ].join(';');
      const preview = document.createElement('div');
      preview.style.cssText = [
        'width:100%',
        'aspect-ratio:16/10',
        'border-radius:5px',
        'overflow:hidden',
        `background:${isSolid ? normalizeSphSceneBackgroundColorHex(stagedConfig.display.backgroundColor) : '#0b141a'}`,
        'border:1px solid rgba(255,255,255,0.08)'
      ].join(';');
      if (!isSolid) {
        const thumb = document.createElement('img');
        thumb.src = url;
        thumb.alt = label;
        thumb.loading = 'lazy';
        thumb.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
        preview.appendChild(thumb);
      }
      const caption = document.createElement('span');
      caption.textContent = label;
      caption.style.cssText = 'padding:0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500;';
      card.append(preview, caption);
      card.addEventListener('click', () => {
        pendingLocalBgFile = null;
        stagedConfig.display.backgroundImageUrl = url;
        activeSession?.setBackgroundImage?.(url);
        if (isSolid) {
          activeSession?.setBackgroundColor?.(stagedConfig.display.backgroundColor);
        }
        if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
        renderDisplayTab();
      });
      return card;
    };

    for (const item of SPH_BUNDLED_BACKGROUND_IMAGES) {
      bgThumbGrid.appendChild(makeBgChoiceCard({
        id: item.id,
        url: item.url,
        label: item.label
      }));
    }
    bgThumbGrid.appendChild(makeBgChoiceCard({
      id: 'solid',
      url: '',
      label: 'Solid Color',
      isSolid: true
    }));
    bgGalleryField.appendChild(bgThumbGrid);
    bgBlock.appendChild(bgGalleryField);

    const bgGrid = document.createElement('div');
    bgGrid.className = 'ulg-grid-2';

    const colorCol = document.createElement('div');
    colorCol.className = 'ulg-field';
    colorCol.innerHTML = '<span class="ulg-field-label"><span>Solid Background Color</span></span>';
    const swatchRow = document.createElement('div');
    swatchRow.className = 'ulg-swatch-row';
    for (const [hex, name] of CURATED_BG_SWATCHES) {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'ulg-swatch';
      sw.style.background = hex;
      sw.title = name;
      sw.dataset.active = String(!activeBgImageUrl && stagedConfig.display.backgroundColor.toLowerCase() === hex.toLowerCase());
      sw.addEventListener('click', () => {
        pendingLocalBgFile = null;
        stagedConfig.display.backgroundImageUrl = '';
        stagedConfig.display.backgroundColor = hex;
        activeSession?.setBackgroundImage?.('');
        activeSession?.setBackgroundColor?.(hex);
        if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
        renderDisplayTab();
      });
      swatchRow.appendChild(sw);
    }
    const colorPicker = document.createElement('input');
    colorPicker.type = 'color';
    colorPicker.className = 'ulg-input';
    colorPicker.style.width = '48px';
    colorPicker.style.padding = '3px';
    colorPicker.value = normalizeSphSceneBackgroundColorHex(stagedConfig.display.backgroundColor);
    colorPicker.addEventListener('input', () => {
      pendingLocalBgFile = null;
      stagedConfig.display.backgroundImageUrl = '';
      stagedConfig.display.backgroundColor = colorPicker.value;
      activeSession?.setBackgroundImage?.('');
      activeSession?.setBackgroundColor?.(colorPicker.value);
      if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
    });
    swatchRow.appendChild(colorPicker);
    colorCol.appendChild(swatchRow);

    const scaleCol = document.createElement('label');
    scaleCol.className = 'ulg-field';
    scaleCol.innerHTML = `<span class="ulg-field-label"><span>Isosurface Scale</span><span class="ulg-field-hint">${stagedConfig.display.blobScale.toFixed(2)}×</span></span>`;
    const scaleInput = document.createElement('input');
    scaleInput.type = 'range';
    scaleInput.min = '0.5';
    scaleInput.max = '2.0';
    scaleInput.step = '0.05';
    scaleInput.value = String(stagedConfig.display.blobScale);
    scaleInput.style.accentColor = 'var(--ulg-accent)';
    scaleInput.addEventListener('input', () => {
      stagedConfig.display.blobScale = Number(scaleInput.value);
      activeSession?.setBlobScale?.(stagedConfig.display.blobScale);
      if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
      const hint = scaleCol.querySelector('.ulg-field-hint');
      if (hint) hint.textContent = `${stagedConfig.display.blobScale.toFixed(2)}×`;
    });
    scaleCol.appendChild(scaleInput);
    bgGrid.append(colorCol, scaleCol);
    bgBlock.appendChild(bgGrid);

    // Local background image upload
    const imgRow = document.createElement('div');
    imgRow.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap;';
    const imgInput = document.createElement('input');
    imgInput.type = 'file';
    imgInput.accept = 'image/avif,image/jpeg,image/png,image/webp';
    imgInput.style.cssText = 'font-size:12px;color:var(--ulg-text-muted);flex:1;min-width:180px;';
    const imgStatus = document.createElement('span');
    imgStatus.className = 'ulg-field-hint';
    imgStatus.textContent = pendingLocalBgFile ? `Loaded: ${pendingLocalBgFile.name}` : 'Optional local background image (stays on device)';
    const clearImgBtn = document.createElement('button');
    clearImgBtn.type = 'button';
    clearImgBtn.className = 'ulg-btn ulg-btn-subtle ulg-btn-sm';
    clearImgBtn.textContent = 'Clear Image';
    clearImgBtn.disabled = !pendingLocalBgFile && !activeBgImageUrl;
    imgInput.addEventListener('change', () => {
      const file = imgInput.files?.[0] || null;
      if (!file) return;
      const check = validateSphLocalBackgroundImageFile(file);
      if (!check.accepted) {
        imgStatus.textContent = check.reason;
        return;
      }
      pendingLocalBgFile = file;
      activeSession?.setLocalBackgroundImageFile?.(file);
      clearImgBtn.disabled = false;
      imgStatus.textContent = `Loaded: ${file.name}`;
      renderDisplayTab();
    });
    clearImgBtn.addEventListener('click', () => {
      pendingLocalBgFile = null;
      stagedConfig.display.backgroundImageUrl = '';
      imgInput.value = '';
      activeSession?.clearBackgroundImage?.();
      if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
      renderDisplayTab();
    });
    imgRow.append(imgInput, clearImgBtn);
    bgBlock.append(imgRow, imgStatus);
    panel.appendChild(bgBlock);

    // Scene HUD & Display toggles
    const hudBlock = document.createElement('div');
    hudBlock.className = 'ulg-card-block';
    hudBlock.innerHTML = '<div class="ulg-section-head"><h3 class="ulg-section-title">Viewport Overlay</h3><span class="ulg-chip">Applies live</span></div>';
    const hudToggleLabel = document.createElement('label');
    hudToggleLabel.className = 'ulg-toggle-item';
    const hudToggleCb = document.createElement('input');
    hudToggleCb.type = 'checkbox';
    hudToggleCb.checked = miniHudPinned;
    hudToggleCb.addEventListener('change', () => {
      miniHudPinned = hudToggleCb.checked;
      pinHudToggle.checked = miniHudPinned;
      updateChromeAndStatus();
    });
    const hudToggleText = document.createElement('span');
    hudToggleText.textContent = 'Pin compact HUD (shows active scenario, sim time, and step count)';
    hudToggleLabel.append(hudToggleCb, hudToggleText);
    hudBlock.appendChild(hudToggleLabel);
    panel.appendChild(hudBlock);

    // Remote Derivation Peers (A6 cross-machine WebRTC / STUN / TURN / signaling relay)
    stagedConfig.network = stagedConfig.network || {
      peerRelayUrl: '', peerRoomId: '', peerStunUrl: '', peerTurnUrl: '', peerTurnUser: '', peerTurnCred: '', icePolicy: 'all'
    };
    const peerBlock = document.createElement('div');
    peerBlock.className = 'ulg-card-block';
    const peerDetails = document.createElement('details');
    peerDetails.className = 'ulg-details';
    if (
      stagedConfig.network.peerRelayUrl
      || stagedConfig.network.peerRoomId
      || stagedConfig.network.peerStunUrl
      || stagedConfig.network.peerTurnUrl
      || stagedConfig.network.icePolicy === 'relay'
    ) peerDetails.open = true;
    peerDetails.innerHTML = '<summary>Remote Derivation Peers (A6 WebRTC / STUN / TURN / Signaling Relay)</summary><p class="ulg-section-help" style="margin-top:8px;">Optional WebSocket signaling relay plus STUN/TURN ICE settings for cross-machine PeerCompute 2-of-2 quorum derivation over WebRTC DataChannels. Leave blank to use local warm workers and sibling same-origin tabs.</p>';
    const peerGrid = document.createElement('div');
    peerGrid.className = 'ulg-grid-2';
    peerGrid.style.marginTop = '8px';

    const syncPeerNet = () => {
      if (hasSimulationUrlParams(window.location.search) || activeSession) syncUrlFromStagedConfig();
      updateChromeAndStatus();
    };

    const relayField = document.createElement('label');
    relayField.className = 'ulg-field';
    relayField.innerHTML = '<span class="ulg-field-label"><span>Signaling Relay URL</span><span class="ulg-field-hint">wss://…</span></span>';
    const relayInp = document.createElement('input');
    relayInp.type = 'text';
    relayInp.className = 'ulg-input';
    relayInp.placeholder = 'wss://relay.example/ws';
    relayInp.value = stagedConfig.network.peerRelayUrl || '';
    relayInp.addEventListener('change', () => {
      stagedConfig.network.peerRelayUrl = relayInp.value.trim();
      syncPeerNet();
    });
    relayField.appendChild(relayInp);

    const roomField = document.createElement('label');
    roomField.className = 'ulg-field';
    roomField.innerHTML = '<span class="ulg-field-label"><span>Mesh Room ID</span><span class="ulg-field-hint">optional</span></span>';
    const roomInp = document.createElement('input');
    roomInp.type = 'text';
    roomInp.className = 'ulg-input';
    roomInp.placeholder = 'ulg-a6-derivation-peers-v1';
    roomInp.value = stagedConfig.network.peerRoomId || '';
    roomInp.addEventListener('change', () => {
      stagedConfig.network.peerRoomId = roomInp.value.trim();
      syncPeerNet();
    });
    roomField.appendChild(roomInp);

    const stunField = document.createElement('label');
    stunField.className = 'ulg-field';
    stunField.innerHTML = '<span class="ulg-field-label"><span>STUN Server URL</span><span class="ulg-field-hint">stun:host:3478</span></span>';
    const stunInp = document.createElement('input');
    stunInp.type = 'text';
    stunInp.className = 'ulg-input';
    stunInp.placeholder = 'stun:127.0.0.1:3478';
    stunInp.value = stagedConfig.network.peerStunUrl || '';
    stunInp.addEventListener('change', () => {
      stagedConfig.network.peerStunUrl = stunInp.value.trim();
      syncPeerNet();
    });
    stunField.appendChild(stunInp);

    const turnField = document.createElement('label');
    turnField.className = 'ulg-field';
    turnField.innerHTML = '<span class="ulg-field-label"><span>TURN Relay URL</span><span class="ulg-field-hint">turn:host:3478</span></span>';
    const turnInp = document.createElement('input');
    turnInp.type = 'text';
    turnInp.className = 'ulg-input';
    turnInp.placeholder = 'turn:127.0.0.1:3478?transport=udp';
    turnInp.value = stagedConfig.network.peerTurnUrl || '';
    turnInp.addEventListener('change', () => {
      stagedConfig.network.peerTurnUrl = turnInp.value.trim();
      syncPeerNet();
    });
    turnField.appendChild(turnInp);

    const turnUserField = document.createElement('label');
    turnUserField.className = 'ulg-field';
    turnUserField.innerHTML = '<span class="ulg-field-label"><span>TURN Username</span><span class="ulg-field-hint">optional</span></span>';
    const turnUserInp = document.createElement('input');
    turnUserInp.type = 'text';
    turnUserInp.className = 'ulg-input';
    turnUserInp.placeholder = 'ulg-dev';
    turnUserInp.value = stagedConfig.network.peerTurnUser || '';
    turnUserInp.addEventListener('change', () => {
      stagedConfig.network.peerTurnUser = turnUserInp.value.trim();
      syncPeerNet();
    });
    turnUserField.appendChild(turnUserInp);

    const turnCredField = document.createElement('label');
    turnCredField.className = 'ulg-field';
    turnCredField.innerHTML = '<span class="ulg-field-label"><span>TURN Credential</span><span class="ulg-field-hint">local-dev</span></span>';
    const turnCredInp = document.createElement('input');
    turnCredInp.type = 'password';
    turnCredInp.className = 'ulg-input';
    turnCredInp.placeholder = 'local credential';
    turnCredInp.value = stagedConfig.network.peerTurnCred || '';
    turnCredInp.addEventListener('change', () => {
      stagedConfig.network.peerTurnCred = turnCredInp.value.trim();
      syncPeerNet();
    });
    turnCredField.appendChild(turnCredInp);

    const policyField = document.createElement('label');
    policyField.className = 'ulg-field';
    policyField.innerHTML = '<span class="ulg-field-label"><span>ICE Transport Policy</span><span class="ulg-field-hint">all | relay</span></span>';
    const policySel = document.createElement('select');
    policySel.className = 'ulg-input';
    policySel.innerHTML = '<option value="all">Auto (Direct + STUN + TURN)</option><option value="relay">Force TURN Relay Only</option>';
    policySel.value = stagedConfig.network.icePolicy === 'relay' ? 'relay' : 'all';
    policySel.addEventListener('change', () => {
      stagedConfig.network.icePolicy = policySel.value === 'relay' ? 'relay' : 'all';
      syncPeerNet();
    });
    policyField.appendChild(policySel);

    peerGrid.append(relayField, roomField, stunField, turnField, turnUserField, turnCredField, policyField);
    peerDetails.appendChild(peerGrid);
    peerBlock.appendChild(peerDetails);
    panel.appendChild(peerBlock);

    // Cache block
    const cacheBlock = document.createElement('div');
    cacheBlock.className = 'ulg-card-block';
    cacheBlock.style.marginBottom = '0';
    cacheBlock.innerHTML = '<div class="ulg-section-head" style="margin-bottom:6px;"><h3 class="ulg-section-title">Derived Closure Cache</h3></div><p class="ulg-section-help">First-principles material and reaction closures are cached locally in browser storage for instant relaunches.</p>';
    const cacheRow = document.createElement('div');
    cacheRow.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;';
    const clearCacheBtn = document.createElement('button');
    clearCacheBtn.type = 'button';
    clearCacheBtn.className = 'ulg-btn ulg-btn-subtle ulg-btn-sm';
    clearCacheBtn.textContent = 'Clear Derived Cache';
    const cacheMsg = document.createElement('span');
    cacheMsg.className = 'ulg-field-hint';
    clearCacheBtn.addEventListener('click', () => {
      const result = clearSphLocalDerivedCaches();
      cacheMsg.textContent = `Cleared ${(result.materialRecords || 0) + (result.reactionRecords || 0) + (result.tableRecords || 0)} cached records.`;
    });
    cacheRow.append(clearCacheBtn, cacheMsg);
    cacheBlock.appendChild(cacheRow);
    panel.appendChild(cacheBlock);
  }

  function renderAllTabs() {
    renderPresetsTab();
    renderBodiesTab();
    renderContainerTab();
    renderDisplayTab();
  }

  async function ensureRuntime() {
    if (typeof createRuntime !== 'function') return null;
    if (!sharedRuntimePromise) {
      sharedRuntimePromise = Promise.resolve().then(() => createRuntime());
    }
    return sharedRuntimePromise;
  }

  function unloadActiveSimulation() {
    loadingActive = false;
    loadingErrorMessage = null;
    loadingMaxPercent = 0;
    if (typeof globalThis === 'object' && globalThis) {
      globalThis.__ulgPeerComputeCapabilities = capabilityProfile ?? null;
    }
    if (!activeSession) {
      activeConfigSnapshot = null;
      updateChromeAndStatus();
      return;
    }
    const session = activeSession;
    activeSession = null;
    activeSignature = null;
    activeConfigSnapshot = null;
    activePresetLabel = null;
    activeEngineMode = null;
    globalThis.__ulgNuclearCherenkovStatus = null;
    try {
      session.close();
    } catch {
      // Best-effort cleanup of prior GPU session.
    }
    updateChromeAndStatus();
  }

  async function launchFromStaged({
    closeModalAfter = true,
    autoStartOverride = null,
    syncUrl = true,
    configOverride = null,
    forceSingleDeviceFallback = false
  } = {}) {
    if (launchInFlight) return false;
    const targetConfig = configOverride ? structuredClone(configOverride) : stagedConfig;
    const validation = validateStagedSimulationConfig(targetConfig);
    if (!validation.valid) {
      updateChromeAndStatus();
      return false;
    }
    if (syncUrl && !configOverride) syncUrlFromStagedConfig();

    const shouldAutoPlay = autoStartOverride != null ? Boolean(autoStartOverride) : autoPlayWhenReady;
    launchInFlight = true;
    loadingActive = true;
    loadingAutoPlay = shouldAutoPlay;
    loadingStartedAtMs = performance.now();
    loadingMaxPercent = forceSingleDeviceFallback ? 12 : 5;
    loadingErrorMessage = null;

    const snapshot = structuredClone(targetConfig);
    const sig = configSignature(snapshot);
    if (forceSingleDeviceFallback) {
      workerLaneFallbackAttemptedSig = sig;
    } else {
      workerLaneFallbackAttemptedSig = null;
    }
    const activeCapabilities = capabilityProfile ?? (await refreshPeerComputeCapabilities());
    const effectiveCapabilities = forceSingleDeviceFallback
      ? {
          ...(activeCapabilities || {}),
          isMobile: true,
          singleDeviceMobileMode: true,
          compactMobileGpuMode: true,
          recommendedMarchingCubesVertexBudgetBytes: Math.min(
            32 * 1024 * 1024,
            Number(activeCapabilities?.recommendedMarchingCubesVertexBudgetBytes) || (32 * 1024 * 1024)
          ),
          recommendedRenderFieldMaxTotalCells: 280_000,
          webgpu: { ...(activeCapabilities?.webgpu || {}), available: true }
        }
      : activeCapabilities;
    if (typeof globalThis === 'object' && globalThis) {
      globalThis.__ulgPeerComputeCapabilities = effectiveCapabilities ?? null;
    }
    const launchParams = adaptStudioLaunchParamsForCapabilities(
      buildLaunchParamsFromStagedConfig(snapshot),
      effectiveCapabilities
    );
    if (typeof window !== 'undefined') {
      const urlSearch = new URLSearchParams(window.location.search || '');
      const urlHash = new URLSearchParams(
        String(window.location.hash || '').replace(/^#/, '')
      );
      const urlParam = (key) => urlHash.get(key) ?? urlSearch.get(key);
      const explicitSteps = (
        urlParam('residentStepsPerSchedule')
        ?? urlParam('residentStepBatch')
        ?? urlParam('residentVisualSteps')
        ?? urlParam('presentationStepsPerSchedule')
      );
      const explicitAdaptiveSync = urlParam('adaptiveSync');
      if (explicitSteps != null && explicitSteps !== '') {
        launchParams.residentStepsPerSchedule = String(explicitSteps);
        if (explicitAdaptiveSync != null && explicitAdaptiveSync !== '') {
          launchParams.adaptiveSync = String(explicitAdaptiveSync);
        } else {
          delete launchParams.adaptiveSync;
        }
      } else if (explicitAdaptiveSync != null && explicitAdaptiveSync !== '') {
        launchParams.adaptiveSync = String(explicitAdaptiveSync);
      } else {
        launchParams.adaptiveSync = '1';
      }
    } else if (launchParams.adaptiveSync == null) {
      launchParams.adaptiveSync = '1';
    }
    const effectiveEngine = snapshot.engine || studioEngineToggle.resolveEffectiveEngine();
    snapshot.engine = effectiveEngine;
    if (effectiveEngine === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1) {
      launchParams.engine = 'eshkol-sse1';
      launchParams.eshkolSse1Engine = '1';
      const compiledLaw = eshkolSse1Controller?.getCompiledLaw?.();
      if (compiledLaw) {
        launchParams.eshkolLawHash = compiledLaw.lawHashSha256;
        launchParams.eshkolLaw = compiledLaw;
      }
    } else {
      launchParams.engine = ULG_STUDIO_ENGINE_MODES.LEGACY;
      launchParams.eshkolSse1Engine = '0';
    }
    const presetEntry = sphPhaseScenarioPresetById(snapshot.presetId);
    const customTemplateEntry = STUDIO_CUSTOM_TEMPLATES.find((t) => t.id === snapshot.customTemplateId) || null;
    const label = presetEntry ? presetEntry.label : (customTemplateEntry ? customTemplateEntry.label : 'Custom');

    if (closeModalAfter) setModalOpen(false);
    updateChromeAndStatus();

    try {
      if (activeSession) {
        const prior = activeSession;
        activeSession = null;
        activeSignature = null;
        activeConfigSnapshot = null;
        activePresetLabel = null;
        activeEngineMode = null;
        try { prior.close(); } catch { /* Best-effort prior GPU teardown. */ }
      }
      const runtime = await ensureRuntime();
      const session = await mountSphPhaseDemoOverlay({
        studioManaged: true,
        launchParams,
        autoStart: shouldAutoPlay,
        hideMenu: true,
        runtime,
        peercomputeModule,
        residentMechanicsStageWorkerModuleUrl,
        residentComputeTaskModulePath
      });
      activeSession = session;
      activeSignature = sig;
      activeConfigSnapshot = snapshot;
      activePresetLabel = label;
      activeEngineMode = effectiveEngine;
      if (pendingLocalBgFile) {
        session.setLocalBackgroundImageFile?.(pendingLocalBgFile);
      }
      session.setDiagnosticsVisible?.(modalOpen && diagnosticsOpen);
      return true;
    } catch (error) {
      if (typeof globalThis === 'object' && globalThis) {
        globalThis.__ulgPeerComputeCapabilities = capabilityProfile ?? null;
      }
      loadingErrorMessage = error instanceof Error ? error.message : String(error);
      statusPillEl.dataset.state = 'error';
      statusPillEl.textContent = `Launch failed: ${loadingErrorMessage}`;
      return false;
    } finally {
      launchInFlight = false;
      updateChromeAndStatus();
    }
  }

  // Event wiring
  menuToggleBtn.addEventListener('click', () => setModalOpen(!modalOpen));
  emptyOpenBtn.addEventListener('click', () => setModalOpen(true));
  loadingSettingsBtn.addEventListener('click', () => {
    loadingActive = false;
    loadingErrorMessage = null;
    setModalOpen(true);
    updateChromeAndStatus();
  });
  modalCloseBtn.addEventListener('click', () => setModalOpen(false));
  modalBackdrop.addEventListener('click', (event) => {
    if (event.target === modalBackdrop) setModalOpen(false);
  });
  const onWindowKeydown = (event) => {
    if (event.key === 'Escape' && modalOpen && !root.querySelector('.ulg-pt-backdrop')) {
      setModalOpen(false);
    } else if (
      event.code === 'Space'
      && !modalOpen
      && !loadingActive
      && activeSession
      && document.activeElement === document.body
    ) {
      const snap = activeSession.getTelemetrySnapshot?.() || null;
      if (snap?.visualUpdatesReady === true && snap?.pendingPreviewActive !== true) {
        event.preventDefault();
        activeSession.togglePlay?.();
        updateChromeAndStatus();
      }
    }
  };
  window.addEventListener('keydown', onWindowKeydown);

  for (const btn of tabButtons) {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  }

  fitAllBtn.addEventListener('click', () => {
    const resolved = autoResolveStagedConfigLayout(stagedConfig);
    if (resolved.resolved) {
      stagedConfig = resolved.config;
    }
    markStagedCustom();
    renderAllTabs();
    updateChromeAndStatus();
  });

  playBtn.addEventListener('click', () => {
    activeSession?.togglePlay?.();
    updateChromeAndStatus();
  });
  stepBtn.addEventListener('click', () => {
    activeSession?.step?.();
    updateChromeAndStatus();
  });
  root.querySelector('#ulg-law-ir-btn')?.addEventListener('click', () => {
    lawIrWorkbench.open();
  });
  root.querySelector('#ulg-modal-law-ir-btn')?.addEventListener('click', () => {
    lawIrWorkbench.open();
  });
  stopBtn.addEventListener('click', () => {
    unloadActiveSimulation();
  });
  autoplayToggle.addEventListener('change', () => {
    autoPlayWhenReady = autoplayToggle.checked;
    if (hasSimulationUrlParams(window.location.search) || activeSession) {
      syncUrlFromStagedConfig();
    }
  });
  launchBtn.addEventListener('click', () => {
    void launchFromStaged({ closeModalAfter: true });
  });

  diagnosticsToggleBtn.addEventListener('click', () => {
    diagnosticsOpen = !diagnosticsOpen;
    diagnosticsDrawerEl.hidden = !diagnosticsOpen;
    diagnosticsToggleBtn.setAttribute('aria-expanded', String(diagnosticsOpen));
    activeSession?.setDiagnosticsVisible?.(modalOpen && diagnosticsOpen);
    updateChromeAndStatus();
  });

  pinHudToggle.addEventListener('change', () => {
    miniHudPinned = pinHudToggle.checked;
    renderDisplayTab();
    updateChromeAndStatus();
  });

  diagnosticsPollTimer = window.setInterval(() => {
    if (loadingActive || launchInFlight || activeSession) {
      updateChromeAndStatus();
    }
  }, 180);

  renderAllTabs();
  updateChromeAndStatus();

  if (initialUrlParsed) {
    const initialValidation = validateStagedSimulationConfig(stagedConfig);
    if (initialValidation.valid) {
      void launchFromStaged({
        closeModalAfter: true,
        autoStartOverride: initialUrlParsed.autoPlay,
        syncUrl: false
      });
    } else {
      setModalOpen(true);
    }
  }

  const api = {
    root,
    openMenu: () => setModalOpen(true),
    closeMenu: () => setModalOpen(false),
    isMenuOpen: () => modalOpen,
    setActiveTab: (tab) => setActiveTab(tab),
    isLoading: () => Boolean(loadingActive || launchInFlight),
    getLoadingStatus: () => ({
      active: Boolean(loadingActive || launchInFlight),
      percent: loadingMaxPercent,
      phase: loadingPhaseEl.textContent,
      detail: loadingDetailEl.textContent
    }),
    getAutoPlayWhenReady: () => autoPlayWhenReady,
    setAutoPlayWhenReady(next) {
      autoPlayWhenReady = Boolean(next);
      autoplayToggle.checked = autoPlayWhenReady;
      return autoPlayWhenReady;
    },
    isMiniHudPinned: () => miniHudPinned,
    selectPreset(presetId) {
      const next = buildStagedConfigFromPreset(presetId);
      next.display = { ...stagedConfig.display };
      next.engine = studioEngineToggle.resolveEffectiveEngine();
      stagedConfig = next;
      syncUrlFromStagedConfig();
      renderAllTabs();
      updateChromeAndStatus();
      return stagedConfig;
    },
    getEngineMode: () => studioEngineToggle.resolveEffectiveEngine(),
    isEshkolSse1Enabled: () => studioEngineToggle.isEshkolSse1Active(),
    setEngineMode: (mode) => setStudioEngineMode(mode),
    getStagedConfig: () => structuredClone(stagedConfig),
    setStagedConfig(updater) {
      const prev = stagedConfig;
      const next = typeof updater === 'function' ? updater(structuredClone(prev)) : updater;
      if (!next || typeof next !== 'object') {
        return { valid: false, errors: ['Staged config must be a valid object'], bodyErrors: new Map() };
      }
      let validation;
      try {
        validation = validateStagedSimulationConfig(next);
      } catch (err) {
        return {
          valid: false,
          errors: [err instanceof Error ? err.message : String(err)],
          bodyErrors: new Map()
        };
      }
      if (!validation?.valid) {
        return validation;
      }
      stagedConfig = next;
      if (!stagedConfig.engine) {
        stagedConfig.engine = studioEngineToggle.resolveEffectiveEngine();
      } else {
        studioEngineToggle.setEngine(stagedConfig.engine);
        stagedConfig.engine = studioEngineToggle.resolveEffectiveEngine();
        syncEshkolSse1Controller();
      }
      syncUrlFromStagedConfig();
      renderAllTabs();
      updateChromeAndStatus();
      return validation;
    },
    launch: (opts) => launchFromStaged(opts),
    unload: unloadActiveSimulation,
    isAllocated: () => Boolean(activeSession),
    getActiveSession: () => activeSession,
    getTelemetry: () => activeSession?.getTelemetrySnapshot?.() || null,
    getCapabilities: () => capabilityProfile,
    refreshCapabilities: (opts) => refreshPeerComputeCapabilities(opts),
    runCapabilityBenchmark: (opts) => runUlgCapabilityBenchmark(opts).then((p) => {
      capabilityProfile = p;
      renderCapabilityPanel(p);
      return p;
    }),
    dispose() {
      window.removeEventListener('keydown', onWindowKeydown);
      window.clearInterval(diagnosticsPollTimer);
      eshkolSse1Controller?.dispose?.();
      unloadActiveSimulation();
      root.remove();
    }
  };
  globalThis.__ulgStudio = api;
  return api;
}

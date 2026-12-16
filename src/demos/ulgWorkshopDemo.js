// Interactive 3D Emergent Material Assembly & Machine Workshop Controller
// (`src/demos/ulgWorkshopDemo.js`).
//
// Strict DOM createElement + textContent only (zero HTML string injection),
// zero role-tag shortcuts, zero abstract joint UI, single delegated list handlers,
// synchronous inspector commit before navigation/mutations, serialized GPU command
// lifecycle with epoch cancellation, clean `AbortController` + `device.destroy()`
// teardown, and live ExoWebTUI postMessage theme synchronization!

import {
  applyRetroThemeTokens,
  initUlgExoWebTuiBridge
} from './ulgExoWebTuiBridge.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';
import { symbolForZ } from '../runtime/electronicStructure/periodicTable.js';
import {
  MAX_WORKSHOP_MATERIALS,
  WORKSHOP_MATERIAL_CATALOG,
  countDistinctWorkshopMaterials,
  listWorkshopIsotopesForMaterial,
  normalizeWorkshopIsotopeForMaterial,
  resolveWorkshopMaterial
} from '../runtime/unified/workshopMaterialPhysics.js';
import {
  MAX_WORKSHOP_BODIES,
  MAX_WORKSHOP_SUB_PRIMS,
  WORKSHOP_ENVIRONMENTS,
  WORKSHOP_SHAPE_LIST,
  buildWorkshopPresets,
  compileWorkshopAssembly,
  deleteTemplateFromStorageWithStatus,
  dropTemplateIntoAssembly,
  eulerDegToQuat,
  finiteNumOpt,
  loadSavedTemplates,
  normalizeWorkshopAssembly,
  normalizeWorkshopPrimitive,
  parseWorkshopAssemblyJson,
  partitionPhysicalWeldGroups,
  quatToEulerDeg,
  saveTemplateToStorageWithStatus,
  serializeWorkshopAssemblyJson
} from '../runtime/unified/workshopAssemblyCompiler.js';
import {
  WORKSHOP_SIM_DT_DEFAULT_S,
  WORKSHOP_SIM_DT_MAX_S,
  WORKSHOP_SIM_DT_MIN_S,
  buildWorkshopPresetUrl,
  buildWorkshopRelativePresetHref,
  clampWorkshopCameraDistance,
  clampWorkshopSimDtS,
  formatWorkshopSimDtLabel,
  parseWorkshopUrlOptions
} from '../runtime/unified/workshopUrlState.js';
import {
  createWorkshopMultiphysicsSessionWebGpu,
  prewarmWorkshopPpfPipelines,
  registerWorkshopMultiphysicsModule
} from '../runtime/unified/workshopMultiphysicsGpu.js';
import {
  distillWorkshopAssemblyClosureWebGpu
} from '../runtime/unified/workshopEshkolDistiller.js';
import {
  cameraRayFromNdc,
  createWorkshopRendererWebGpu,
  pickGizmoAxis,
  pickPartAtRay,
  pickPartHitAtRay,
  projectRayOntoAxis
} from './ulgWorkshopRenderer.js';
import { createWorkshopWingsController } from './ulgWorkshopWingsController.js';
import {
  cloneWingsMesh,
  convertWorkshopPartToWingsMesh,
  wingsBodyFreezeVirtualMirror,
  wingsBodyHollow,
  wingsBodyPutOnGround,
  wingsBodySmoothCatmullClark,
  wingsBodyVirtualMirror,
  wingsEdgeBevel,
  wingsEdgeCircularise,
  wingsEdgeConnect,
  wingsEdgeDissolve,
  wingsEdgeLoopCut,
  wingsEdgeSetHardness,
  wingsEdgeSlide,
  wingsFaceBevel,
  wingsFaceBridge,
  wingsFaceBump,
  wingsFaceDissolve,
  wingsFaceExtrude,
  wingsFaceFlatten,
  wingsFaceInset,
  wingsFaceIntrude,
  wingsGrowSelection,
  wingsSelectEdgeLoop,
  wingsSelectEdgeRing,
  wingsShrinkSelection,
  wingsTransformSelection,
  wingsVertexBevel,
  wingsVertexConnect,
  wingsVertexDissolve,
  wingsVertexInflate,
  wingsVertexTighten,
  wingsVertexWeld
} from '../runtime/unified/workshopWingsMeshEngine.js';
import {
  buildStereoSbsEyePair,
  composeXrRigEyeTransform,
  createWebXrWebGpuBridge
} from '../runtime/shared/webxrWebGpuBridge.js';
import {
  createWebXrInteractionController,
  xrQuatInv,
  xrQuatMul,
  xrQuatNorm
} from '../runtime/shared/webxrInteractionController.js';
import {
  createSpatialUiPanelController,
  evaluateSpatialPanelPointAtUv
} from '../runtime/shared/webxrSpatialUiPanel.js';
import { createWorkshopSideAstrophysicsBridge } from '../runtime/unified/workshopAstrophysicsBridge.js';
import {
  ESHKOL_LIVE_LAW_PANEL_SCHEMA,
  mountEshkolLiveLawPanel
} from '../../ulg-view/eshkolLiveLawPanel.js';

const WORKSHOP_LIGHT_THEME = Object.freeze({
  id: 'paper-light',
  label: 'Paper Light',
  background: [236, 234, 227],
  surface: [244, 242, 236],
  surfaceStrong: [255, 254, 250],
  border: [148, 160, 152],
  text: [21, 34, 30],
  muted: [75, 97, 90],
  accent: [12, 122, 87],
  onAccent: [255, 255, 255],
  isLight: true,
  success: [22, 128, 72],
  warning: [180, 83, 9],
  danger: [185, 28, 28]
});

const WORKSHOP_DARK_THEME = Object.freeze({
  id: 'section9',
  label: 'Section 9',
  background: [7, 13, 20],
  surface: [10, 17, 28],
  surfaceStrong: [16, 26, 42],
  border: [54, 118, 102],
  text: [230, 244, 240],
  muted: [143, 178, 170],
  accent: [86, 240, 184],
  onAccent: [4, 16, 13],
  isLight: false,
  success: [75, 232, 154],
  warning: [245, 158, 11],
  danger: [248, 113, 113]
});

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

function fmtNum(v, digits = 2) {
  return Number.isFinite(v) ? Number(v).toFixed(digits) : '0';
}

function fmtSi(v, unit) {
  const a = Math.abs(v || 0);
  if (a >= 1e9) return `${(v / 1e9).toFixed(2)} G${unit}`;
  if (a >= 1e6) return `${(v / 1e6).toFixed(2)} M${unit}`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(2)} k${unit}`;
  return `${(v || 0).toFixed(a < 10 ? 2 : 1)} ${unit}`;
}

function countDistinctBodies(parts) {
  return partitionPhysicalWeldGroups(parts).groups.length;
}

export async function mountUlgWorkshopDemo() {
  const bridge = initUlgExoWebTuiBridge({ labId: 'workshop' });
  registerWorkshopMultiphysicsModule();

  const canvas = document.getElementById('ws-canvas');
  if (!canvas) throw new Error('Missing #ws-canvas');

  // Size canvas to its real CSS layout BEFORE configuring the WebGPU swapchain!
  function syncCanvasSize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  syncCanvasSize();

  const abortCtrl = new AbortController();
  const sig = abortCtrl.signal;

  const { device } = await requestCompatibleWebGpuDevice({ label: 'ulg-workshop', xrCompatible: true });
  device.addEventListener('uncapturederror', (ev) => {
    console.error('[ulg-workshop-gpu-error]', ev?.error?.message || ev);
  }, { signal: sig });

  const renderer = createWorkshopRendererWebGpu(device, canvas);
  const presets = buildWorkshopPresets();

  // DOM References
  const $ = (id) => document.getElementById(id);
  const btnModeBuild = $('btn-mode-build');
  const btnModeSim = $('btn-mode-sim');
  const btnSimPlay = $('btn-sim-play');
  const btnSimStep = $('btn-sim-step');
  const btnSimReset = $('btn-sim-reset');
  const btnCamZoomIn = $('btn-cam-zoom-in');
  const btnCamZoomOut = $('btn-cam-zoom-out');
  const btnCamFrame = $('btn-cam-frame');
  const btnWorkshopXr = $('btn-workshop-xr');
  const embeddedDeployBar = $('embedded-deploy-bar');
  const embeddedPlanetChip = $('embedded-planet-chip');
  const btnDeployToWorld = $('btn-deploy-to-world');
  const btnThemeToggle = $('btn-theme-toggle');
  const btnMobileParts = $('btn-mobile-parts');
  const btnMobileInsp = $('btn-mobile-insp');
  const btnCloseLeft = $('btn-close-left');
  const btnCloseRight = $('btn-close-right');
  const mobileBackdrop = $('mobile-backdrop');
  const panelLeft = $('panel-left');
  const panelRight = $('panel-right');
  const selPreset = $('sel-preset');
  const btnLoadPreset = $('btn-load-preset');
  const btnEmptyCanvas = $('btn-empty-canvas');
  const linkPresetDirect = $('link-preset-direct');
  const linkPresetSim = $('link-preset-sim');
  const btnCopyPresetLink = $('btn-copy-preset-link');
  const presetDesc = $('preset-desc');
  const selAddMat = $('sel-add-mat');
  const selAddIsotope = $('sel-add-isotope');
  const chkGridSnap = $('chk-grid-snap');
  const btnSnapConcentric = $('btn-snap-concentric');
  const btnSnapFlush = $('btn-snap-flush');
  const partsList = $('parts-list');
  const partsCountBadge = $('parts-count-badge');
  const btnWeldSelected = $('btn-weld-selected');
  const btnUnweldSelected = $('btn-unweld-selected');
  const btnDupPart = $('btn-dup-part');
  const btnDelPart = $('btn-del-part');
  const inpTplName = $('inp-tpl-name');
  const btnSaveTpl = $('btn-save-tpl');
  const btnDistillEshkol = $('btn-distill-eshkol');
  const eshkolStatus = $('eshkol-status');
  const tplList = $('tpl-list');
  const btnExportJson = $('btn-export-json');
  const btnImportJson = $('btn-import-json');
  const jsonIoBox = $('json-io-box');
  const txtJsonIo = $('txt-json-io');
  const btnApplyImport = $('btn-apply-import');
  const btnCloseJson = $('btn-close-json');

  const noSelMsg = $('no-sel-msg');
  const partForm = $('part-form');
  const inpPartName = $('inp-part-name');
  const selPartShape = $('sel-part-shape');
  const selPartMat = $('sel-part-mat');
  const selPartIsotope = $('sel-part-isotope');
  const matPhysicsReadout = $('mat-physics-readout');
  const chkPartStatic = $('chk-part-static');
  const inpPartWeld = $('inp-part-weld');
  const inpPx = $('inp-px'); const inpPy = $('inp-py'); const inpPz = $('inp-pz');
  const inpSx = $('inp-sx'); const inpSy = $('inp-sy'); const inpSz = $('inp-sz');
  const inpRx = $('inp-rx'); const inpRy = $('inp-ry'); const inpRz = $('inp-rz');
  const inpInner = $('inp-inner'); const inpTeeth = $('inp-teeth');
  const inpTemp = $('inp-temp'); const inpWz = $('inp-wz');
  const inpMx = $('inp-mx'); const inpMy = $('inp-my'); const inpMz = $('inp-mz');
  const inpCoil = $('inp-coil'); const selCavity = $('sel-cavity');
  const rowShapeExtras = $('row-shape-extras');
  const fieldInner = $('field-inner');
  const fieldTeeth = $('field-teeth');
  const rowEmMag = $('row-em-mag');
  const rowEmCoilCavity = $('row-em-coil-cavity');
  const fieldCoil = $('field-coil');
  const fieldCavity = $('field-cavity');
  const selEnv = $('sel-env'); const selOverlay = $('sel-overlay');
  const rngSimDt = $('rng-sim-dt');
  const valSimDt = $('val-sim-dt');
  const dtPresets = $('dt-presets');

  const hudMode = $('hud-mode');
  const hudBodies = $('hud-bodies');
  const hudPhysics = $('hud-physics');
  const hudFps = $('hud-fps');
  const toastMsg = $('toast-msg');

  const telKe = $('tel-ke');
  const telVel = $('tel-vel');
  const telTemp = $('tel-temp');
  const telContacts = $('tel-contacts');
  const telEm = $('tel-em');
  const telTau = $('tel-tau');
  const telFvm = $('tel-fvm');
  const telNuc = $('tel-nuc');
  const cardEshkolLiveLaw = $('card-eshkol-live-law');
  const eshkolLawMount = $('workshop-eshkol-live-law-mount');
  const eshkolLawReadout = $('workshop-eshkol-law-readout');

  // Clear and populate static selects cleanly via DOM API (idempotent on remount!)
  selPreset.replaceChildren();
  for (const p of presets) {
    selPreset.appendChild(el('option', { value: p.id }, p.name));
  }
  function populateMaterialSelect(selectEl, { includeAuto = false } = {}) {
    if (!selectEl) return;
    selectEl.replaceChildren();
    if (includeAuto) {
      selectEl.appendChild(el('option', { value: '' }, 'Auto (By Shape)'));
    }
    const optGroupCurated = el('optgroup', { label: 'Curated Engineering & Physics Materials' });
    const curatedKeys = new Set();
    for (const m of WORKSHOP_MATERIAL_CATALOG) {
      curatedKeys.add(m.key);
      optGroupCurated.appendChild(el('option', { value: m.key }, m.label));
    }
    selectEl.appendChild(optGroupCurated);
    const optGroupAll = el('optgroup', { label: 'All Gate 1 Elements (Z = 1..118)' });
    for (let z = 1; z <= 118; z += 1) {
      const sym = symbolForZ(z);
      if (!sym || curatedKeys.has(sym)) continue;
      optGroupAll.appendChild(el('option', { value: sym }, `Z=${z} · ${sym}`));
    }
    selectEl.appendChild(optGroupAll);
  }

  function populateIsotopeSelect(selectEl, materialKey, selectedIsotope = null) {
    if (!selectEl) return;
    selectEl.replaceChildren();
    selectEl.appendChild(el('option', { value: '' }, 'Natural / Standard'));
    if (!materialKey) {
      selectEl.value = '';
      selectEl.disabled = true;
      return;
    }
    selectEl.disabled = false;
    const options = listWorkshopIsotopesForMaterial(materialKey);
    const normIso = normalizeWorkshopIsotopeForMaterial(materialKey, selectedIsotope);
    let hasSelected = false;
    for (const opt of options) {
      if (opt.isotope === normIso) hasSelected = true;
      selectEl.appendChild(el('option', { value: opt.isotope }, opt.label));
    }
    if (normIso && !hasSelected) {
      selectEl.appendChild(el('option', { value: normIso }, `${normIso} (Custom Gate 1)`));
    }
    selectEl.value = normIso || '';
  }

  selPartShape.replaceChildren();
  for (const sh of WORKSHOP_SHAPE_LIST) {
    selPartShape.appendChild(el('option', { value: sh }, sh));
  }
  populateMaterialSelect(selPartMat, { includeAuto: false });
  populateMaterialSelect(selAddMat, { includeAuto: true });
  populateIsotopeSelect(selAddIsotope, selAddMat?.value || '', null);
  selEnv.replaceChildren();
  for (const env of Object.values(WORKSHOP_ENVIRONMENTS)) {
    selEnv.appendChild(el('option', { value: env.id }, env.label));
  }

  // Mutable Application State (supports direct ?preset=<id|#>, ?empty=1, and ?sim=true across all 9 presets!)
  const urlOpts = parseWorkshopUrlOptions(window.location.search, window.location.hash, presets, 'electric-motor-cart');
  const startEmpty = urlOpts.startEmpty;
  let suppressUrlSync = false;

  let mode = 'build'; // 'build' | 'simulate'
  let simPlaying = true;
  let simDtSec = clampWorkshopSimDtS(urlOpts.simDtSec ?? WORKSHOP_SIM_DT_DEFAULT_S);
  let gpuBusy = false;
  let pendingGpuOps = 0;
  let distillInFlight = false;
  let inFlightGpuPromise = Promise.resolve();
  let deviceLost = false;
  let disposed = false;

  // Strict FIFO GPU operation serializer across tick(), btnSimStep, btnDistillEshkol & api.stepOnce!
  function enqueueGpuOp(fn) {
    pendingGpuOps += 1;
    gpuBusy = true;
    const run = inFlightGpuPromise.catch(() => {}).then(async () => {
      if (disposed || deviceLost) return null;
      return fn();
    });
    inFlightGpuPromise = run.catch(() => {}).finally(() => {
      pendingGpuOps = Math.max(0, pendingGpuOps - 1);
      gpuBusy = pendingGpuOps > 0;
    });
    return run;
  }
  let activeTool = 'orbit'; // 'orbit' | 'grab' | 'heat' | 'cryo'
  let overlayMode = 0;
  let assemblyEpoch = 1;
  let partSeq = 1;
  let inspectorDirty = false;
  let dragState = null;
  let gizmoHoverAxis = -1;

  let assembly = startEmpty
    ? normalizeWorkshopAssembly({ id: 'empty-workbench', name: 'Empty Workbench', description: 'Build from pure material primitives.', environment: 'earth_lab', parts: [] })
    : normalizeWorkshopAssembly(urlOpts.resolvedPreset || presets[0]);

  let compiledPreview = compileWorkshopAssembly(assembly);
  let session = null;
  let selectedIdx = assembly.parts.length > 0 ? 0 : -1;
  let prevSelectedIdx = -1;
  const multiSelected = new Set(selectedIdx >= 0 ? [selectedIdx] : []);
  let savedTemplates = loadSavedTemplates();
  let toastTimer = null;
  let lastRenderTs = performance.now();
  let fpsAvg = 60;
  let telemetryFrameMod = 0;
  let eshkolLawPanel = null;
  let activeCompiledEshkolLaw = null;
  const isViteProd = Boolean(import.meta.env && import.meta.env.PROD);
  const eshkolEmitterHref = isViteProd
    ? new URL('./service-assets/eshkol/ulg_mpm_emitter.mjs', document.baseURI).href
    : new URL('../../ulg-core/generated/ulg_mpm_emitter.mjs', import.meta.url).href;
  const eshkolVmBaseUrl = isViteProd
    ? new URL('./service-assets/eshkol/vm', document.baseURI).href
    : '/eshkol-vm';

  function ensureEshkolLawPanelMounted() {
    if (eshkolLawPanel || disposed || !eshkolLawMount) return eshkolLawPanel;
    eshkolLawPanel = mountEshkolLiveLawPanel(eshkolLawMount, {
      emitterUrl: eshkolEmitterHref,
      vmBaseUrl: eshkolVmBaseUrl,
      getGpuDevice: () => (disposed || deviceLost ? null : device),
      onCompiled(receipt) {
        if (
          !receipt
          || receipt.ok !== true
          || receipt.wgslErrors !== 0
          || typeof receipt.wgsl !== 'string'
          || receipt.wgsl.trim().length === 0
          || !receipt.lawHashSha256
        ) {
          return;
        }
        const rawBulk = Number(receipt.coupling?.bulkModulusFactor);
        const rawAlpha = Number(receipt.coupling?.thermalAlphaFactor);
        const bulkModulusFactor = Number.isFinite(rawBulk) && rawBulk > 0
          ? Math.min(10.0, Math.max(0.1, rawBulk))
          : 1.0;
        const thermalAlphaFactor = Number.isFinite(rawAlpha) && rawAlpha > 0
          ? Math.min(10.0, Math.max(0.1, rawAlpha))
          : 1.0;
        const compileMs = Number.isFinite(Number(receipt.compileMs)) ? Number(receipt.compileMs) : 0;
        const coupling = Object.freeze({
          bulkModulusFactor,
          thermalAlphaFactor
        });
        activeCompiledEshkolLaw = Object.freeze({
          lawHashSha256: String(receipt.lawHashSha256),
          wgslHashSha256: String(receipt.wgslHashSha256 || ''),
          wgslChars: receipt.wgsl.length,
          coupling,
          compileMs,
          schemaVersion: String(receipt.schema || ESHKOL_LIVE_LAW_PANEL_SCHEMA)
        });
        if (eshkolLawReadout) {
          const hash10 = activeCompiledEshkolLaw.lawHashSha256.slice(0, 10);
          eshkolLawReadout.textContent =
            `law: ${hash10} | k_eff=${bulkModulusFactor.toFixed(2)}x | alpha=${thermalAlphaFactor.toFixed(2)}x (${compileMs.toFixed(1)} ms)`;
        }
      }
    });
    return eshkolLawPanel;
  }

  if (cardEshkolLiveLaw) {
    cardEshkolLiveLaw.addEventListener('toggle', () => {
      if (cardEshkolLiveLaw.open) ensureEshkolLawPanelMounted();
    }, { signal: sig });
    const summaryEl = cardEshkolLiveLaw.querySelector('summary');
    summaryEl?.addEventListener('click', () => {
      if (!cardEshkolLiveLaw.open) ensureEshkolLawPanelMounted();
    }, { signal: sig });
    if (cardEshkolLiveLaw.open) ensureEshkolLawPanelMounted();
  }

  const camera = {
    yaw: 0.62,
    pitch: 0.42,
    distance: 2.65,
    target: [0, 0.55, 0]
  };

  function getDynamicCameraMaxDist() {
    const outer = session?.schroederFieldTree?.coarsestLevel;
    if (!outer) return 48.0;
    const span = Math.max(outer.domainMaxM[0] - outer.domainMinM[0], outer.domainMaxM[2] - outer.domainMinM[2]);
    return Math.max(48.0, Math.min(480.0, span * 1.6));
  }

  function sanitizeWorkshopCamera() {
    if (!Number.isFinite(camera.yaw)) camera.yaw = 0.62;
    if (!Number.isFinite(camera.pitch)) camera.pitch = 0.42;
    camera.pitch = Math.max(0.06, Math.min(1.48, camera.pitch));
    camera.distance = clampWorkshopCameraDistance(Number.isFinite(camera.distance) ? camera.distance : 2.65, getDynamicCameraMaxDist());
    if (!Array.isArray(camera.target) || camera.target.length < 3) {
      camera.target = [0, 0.55, 0];
    } else {
      if (!Number.isFinite(camera.target[0])) camera.target[0] = 0;
      if (!Number.isFinite(camera.target[1])) camera.target[1] = 0.55;
      if (!Number.isFinite(camera.target[2])) camera.target[2] = 0;
      camera.target[1] = Math.max(0.05, camera.target[1]);
    }
  }

  // Live theme reader — automatically stays in sync with standalone toggle AND ExoWebTUI postMessage!
  function isLightThemeNow() {
    const root = document.documentElement;
    const t = root.getAttribute('data-ulg-theme');
    return t === 'paper-light' || t === 'paper' || root.getAttribute('data-ulg-theme-mode') === 'light';
  }

  function syncThemeMetaAndButtons() {
    const light = isLightThemeNow();
    btnThemeToggle.setAttribute('aria-pressed', light ? 'true' : 'false');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#eceae3' : '#070d14');
  }

  const themeObserver = new MutationObserver(() => syncThemeMetaAndButtons());
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-ulg-theme', 'data-ulg-theme-mode']
  });
  syncThemeMetaAndButtons();

  let activeDistillAbort = null;
  device.lost.then((info) => {
    if (disposed) return;
    deviceLost = true;
    activeDistillAbort?.abort();
    activeDistillAbort = null;
    setSimPlayingUi(false);
    stopSimulation();
    if (mode === 'simulate') setMode('build');
    hudFps.textContent = 'GPU LOST';
    showToast(`WebGPU device lost (${info?.reason || 'unknown'}). Reload to recover.`, 6000);
  }).catch(() => {});

  function showToast(msg, ms = 2400) {
    toastMsg.textContent = String(msg);
    toastMsg.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastMsg.classList.add('hidden'); }, ms);
  }

  let lastJsonTrigger = null;

  function closeJsonIoBox({ restoreFocus = true } = {}) {
    if (!jsonIoBox || jsonIoBox.classList.contains('hidden')) return;
    const hadFocus = jsonIoBox.contains(document.activeElement);
    jsonIoBox.classList.add('hidden');
    if (restoreFocus && hadFocus && lastJsonTrigger && typeof lastJsonTrigger.focus === 'function') {
      lastJsonTrigger.focus();
    }
  }

  function closeMobileDrawers({ restoreFocus = true } = {}) {
    const wasLeftOpen = panelLeft.classList.contains('mobile-open');
    const wasRightOpen = panelRight.classList.contains('mobile-open');
    const activeEl = document.activeElement;
    const leftHadFocus = panelLeft.contains(activeEl);
    const rightHadFocus = panelRight.contains(activeEl);
    const activeIsBody = !activeEl || activeEl === document.body || activeEl === document.documentElement;
    panelLeft.classList.remove('mobile-open');
    panelRight.classList.remove('mobile-open');
    mobileBackdrop?.classList.add('hidden');
    btnMobileParts.setAttribute('aria-expanded', 'false');
    btnMobileInsp.setAttribute('aria-expanded', 'false');
    if (restoreFocus && window.innerWidth <= 980 && (wasLeftOpen || wasRightOpen) && (leftHadFocus || rightHadFocus || activeIsBody)) {
      if ((leftHadFocus || wasLeftOpen) && !rightHadFocus) {
        btnMobileParts.focus?.();
      } else if (rightHadFocus || wasRightOpen) {
        btnMobileInsp.focus?.();
      }
    }
  }

  function syncMobileBackdrop() {
    const leftOpen = panelLeft.classList.contains('mobile-open');
    const rightOpen = panelRight.classList.contains('mobile-open');
    mobileBackdrop?.classList.toggle('hidden', !leftOpen && !rightOpen);
    btnMobileParts.setAttribute('aria-expanded', leftOpen ? 'true' : 'false');
    btnMobileInsp.setAttribute('aria-expanded', rightOpen ? 'true' : 'false');
  }

  function updateCanvasCursor() {
    if (dragState) {
      canvas.style.cursor = dragState.kind === 'interact' ? 'crosshair' : 'grabbing';
      return;
    }
    if (mode === 'simulate' && activeTool !== 'orbit') {
      canvas.style.cursor = 'crosshair';
    } else if (mode === 'build' && gizmoHoverAxis >= 0) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'grab';
    }
  }

  function clearDrag({ releaseCapture = true } = {}) {
    if (releaseCapture && dragState && dragState.pointerId !== undefined && dragState.pointerType !== 'touch') {
      try {
        if (canvas.hasPointerCapture?.(dragState.pointerId)) {
          canvas.releasePointerCapture(dragState.pointerId);
        }
      } catch {}
    }
    dragState = null;
    if (session) session.setInteraction(null);
    updateCanvasCursor();
  }

  function frameCameraToAssembly() {
    if (!Number.isFinite(camera.yaw)) camera.yaw = 0.62;
    if (!Number.isFinite(camera.pitch)) camera.pitch = 0.42;
    if (!assembly.parts.length) {
      camera.target = [0, 0.35, 0];
      camera.distance = 2.4;
      sanitizeWorkshopCamera();
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of assembly.parts) {
      minX = Math.min(minX, p.pos[0] - p.scale[0]); maxX = Math.max(maxX, p.pos[0] + p.scale[0]);
      minY = Math.min(minY, p.pos[1] - p.scale[1]); maxY = Math.max(maxY, p.pos[1] + p.scale[1]);
      minZ = Math.min(minZ, p.pos[2] - p.scale[2]); maxZ = Math.max(maxZ, p.pos[2] + p.scale[2]);
    }
    camera.target = [0.5 * (minX + maxX), Math.max(0.25, 0.5 * (minY + maxY)), 0.5 * (minZ + maxZ)];
    const span = Math.max(0.9, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ));
    camera.distance = clampWorkshopCameraDistance(Math.max(1.6, Math.min(12.0, span * 1.55)));
    sanitizeWorkshopCamera();
  }

  function syncPresetLinksUi(presetId = null) {
    const resolvedId = presetId
      || (presets.some((p) => p.id === selPreset?.value) ? selPreset.value : null)
      || (presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0]?.id || 'electric-motor-cart');
    const baseSearch = window.location.search;
    if (linkPresetDirect) {
      linkPresetDirect.setAttribute('href', buildWorkshopRelativePresetHref({
        presetId: resolvedId,
        sim: false,
        dtSec: simDtSec,
        baseSearch
      }));
    }
    if (linkPresetSim) {
      linkPresetSim.setAttribute('href', buildWorkshopRelativePresetHref({
        presetId: resolvedId,
        sim: true,
        dtSec: simDtSec,
        baseSearch
      }));
    }
  }

  function syncBrowserUrl({ presetId = undefined, empty = undefined, sim = undefined } = {}) {
    if (suppressUrlSync) return;
    const isEmpty = empty !== undefined ? Boolean(empty) : (assembly.parts.length === 0);
    const activePresetId = presetId !== undefined
      ? presetId
      : (presets.some((p) => p.id === assembly.id) ? assembly.id : null);
    const isSim = sim !== undefined ? Boolean(sim) : (mode === 'simulate');
    try {
      const nextHref = buildWorkshopPresetUrl(window.location.href, {
        presetId: activePresetId,
        empty: isEmpty,
        sim: isSim,
        dtSec: simDtSec
      });
      if (nextHref !== window.location.href) {
        window.history.replaceState(null, '', nextHref);
      }
    } catch {
      // Sandboxed iframes or non-history origins: ignore gracefully
    }
    syncPresetLinksUi(activePresetId);
  }

  const LOG_DT_MIN = Math.log(WORKSHOP_SIM_DT_MIN_S);
  const LOG_DT_MAX = Math.log(WORKSHOP_SIM_DT_MAX_S);
  function dtSecToSliderPos(dtS) {
    const safe = clampWorkshopSimDtS(dtS);
    return Math.round(((Math.log(safe) - LOG_DT_MIN) / (LOG_DT_MAX - LOG_DT_MIN)) * 1000);
  }
  function sliderPosToDtSec(pos) {
    const frac = Math.max(0, Math.min(1, Number(pos) / 1000));
    return clampWorkshopSimDtS(Math.exp(LOG_DT_MIN + frac * (LOG_DT_MAX - LOG_DT_MIN)));
  }
  function syncSimDtUi() {
    if (valSimDt) valSimDt.textContent = formatWorkshopSimDtLabel(simDtSec);
    if (rngSimDt) rngSimDt.value = String(dtSecToSliderPos(simDtSec));
    if (dtPresets) {
      for (const btn of dtPresets.querySelectorAll('button[data-dt-ms]')) {
        const targetS = Number(btn.getAttribute('data-dt-ms')) * 1e-3;
        const isActive = Number.isFinite(targetS) && Math.abs(Math.log(simDtSec / targetS)) < 0.08;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }
    }
  }
  function setSimDt(nextDtSec, { syncUrl = true } = {}) {
    simDtSec = clampWorkshopSimDtS(nextDtSec);
    syncSimDtUi();
    if (syncUrl) syncBrowserUrl({});
    return simDtSec;
  }
  syncSimDtUi();

  function recompilePreview() {
    compiledPreview = compileWorkshopAssembly(assembly);
    const splitCnt = compiledPreview.disconnectedWeldSplits?.length || 0;
    hudBodies.textContent = splitCnt > 0
      ? `BODIES: ${compiledPreview.bodyCount} · PRIMS: ${compiledPreview.subCount} · ${splitCnt} UNTOUCHED SPLIT`
      : `BODIES: ${compiledPreview.bodyCount} · PRIMS: ${compiledPreview.subCount}`;
    const laws = ['PPF'];
    if (compiledPreview.activePhysics.em) laws.push('EM/MHD');
    if (compiledPreview.activePhysics.neutronics) laws.push('NUC-2G');
    if (compiledPreview.activePhysics.fluid) laws.push('FVM-FSI');
    if (compiledPreview.activePhysics.plasma) laws.push('BOSCH-HALE');
    hudPhysics.textContent = `LAWS: ${laws.join(' + ')}`;
    presetDesc.textContent = assembly.description || 'Pure material primitives — zero role tags, zero abstract joints.';
    if (assembly.eshkolClosure) {
      const c = assembly.eshkolClosure;
      const errPct = (c.maxRelError * 100).toFixed(2);
      eshkolStatus.textContent = c.certifiedWithinTolerance === true
        ? `Eshkol Tier-1: ${c.observable}(${c.axisName} ∈ [${fmtNum(c.validityBox[0], 0)}, ${fmtNum(c.validityBox[1], 0)}]) deg ${c.degree}, err ${errPct}% (sciVal=false)`
        : `WARN: UNCERTIFIED Eshkol fit — ${c.observable} err ${errPct}% > 25% (fail-closed to GPU PDEs, sciVal=false)`;
    } else {
      eshkolStatus.textContent = 'No distilled Tier-1 closure attached yet (runs full GPU PDEs).';
    }
    if (mode === 'build') {
      resetTelemetryDomToBuildPreview();
    }
  }

  function markAssemblyMutated({ restartIfSim = false, refreshList = false, refreshInspector = true } = {}) {
    assembly.eshkolClosure = null;
    assemblyEpoch += 1;
    recompilePreview();
    if (refreshList) renderPartsList();
    if (refreshInspector) syncInspectorFromSelection();
    if (restartIfSim && mode === 'simulate') restartSimulation();
  }

  function selectPartIndex(idx, { multi = false } = {}) {
    if (idx < 0 || idx >= assembly.parts.length) return;
    flushActiveInspectorEdit();
    if (multi) {
      if (multiSelected.has(idx)) {
        multiSelected.delete(idx);
        if (selectedIdx === idx) {
          selectedIdx = multiSelected.size > 0 ? [...multiSelected][0] : -1;
        }
      } else {
        multiSelected.add(idx);
        if (selectedIdx < 0) selectedIdx = idx;
      }
    } else {
      prevSelectedIdx = selectedIdx;
      selectedIdx = idx;
      multiSelected.clear();
      multiSelected.add(idx);
    }
    renderPartsList();
    syncInspectorFromSelection();
  }

  // Zero per-item listeners + in-place row patching when length is unchanged so Inspector blur-change NEVER detaches a clicked row before mouseup!
  function syncPartListRow(item, p, idx) {
    const isSel = idx === selectedIdx;
    const isMulti = multiSelected.has(idx);
    const nextClass = `list-item${isSel ? ' selected' : (isMulti ? ' multi-selected' : '')}`;
    if (item.className !== nextClass) item.className = nextClass;
    item.setAttribute('data-part-idx', String(idx));
    item.setAttribute('aria-selected', isSel || isMulti ? 'true' : 'false');
    let left = item.firstElementChild;
    let right = left?.nextElementSibling;
    if (!left || !right) {
      item.replaceChildren();
      left = el('span');
      right = el('span', { className: 'row' });
      item.appendChild(left);
      item.appendChild(right);
    }
    if (left.textContent !== p.name) left.textContent = p.name;
    let matBadge = right.firstElementChild;
    if (!matBadge) {
      matBadge = el('span', { className: 'badge' });
      right.appendChild(matBadge);
    }
    const matBadgeText = p.isotope
      ? (p.material === p.isotope.split('-')[0] ? p.isotope : `${p.material} (${p.isotope})`)
      : p.material;
    if (matBadge.textContent !== matBadgeText) matBadge.textContent = matBadgeText;
    let weldBadge = matBadge.nextElementSibling;
    if (p.weldGroupId) {
      const weldText = `W:${p.weldGroupId.slice(0, 8)}`;
      if (!weldBadge) {
        weldBadge = el('span', { className: 'badge' }, weldText);
        right.appendChild(weldBadge);
      } else if (weldBadge.textContent !== weldText) {
        weldBadge.textContent = weldText;
      }
    } else if (weldBadge) {
      weldBadge.remove();
    }
  }

  function renderPartsList() {
    partsCountBadge.textContent = String(assembly.parts.length);
    if (partsList.children.length === assembly.parts.length) {
      for (let idx = 0; idx < assembly.parts.length; idx += 1) {
        syncPartListRow(partsList.children[idx], assembly.parts[idx], idx);
      }
      return;
    }
    const activeEl = document.activeElement;
    const activeItem = activeEl && partsList.contains(activeEl) ? activeEl.closest('[data-part-idx]') : null;
    const focusedIdx = activeItem ? Number(activeItem.getAttribute('data-part-idx')) : -1;
    partsList.replaceChildren();
    assembly.parts.forEach((p, idx) => {
      const item = el('div', {
        className: 'list-item',
        'data-part-idx': String(idx),
        role: 'option',
        tabindex: '0',
        'aria-selected': 'false'
      });
      syncPartListRow(item, p, idx);
      partsList.appendChild(item);
    });
    if (focusedIdx >= 0 && assembly.parts.length > 0) {
      const clampedIdx = Math.min(focusedIdx, assembly.parts.length - 1);
      const targetRow = partsList.querySelector(`[data-part-idx="${clampedIdx}"]`);
      targetRow?.focus?.({ preventScroll: true });
    }
  }

  partsList.addEventListener('click', (ev) => {
    const item = ev.target?.closest?.('[data-part-idx]');
    if (!item || !partsList.contains(item)) return;
    const idx = Number(item.getAttribute('data-part-idx'));
    if (Number.isInteger(idx)) selectPartIndex(idx, { multi: ev.shiftKey });
  }, { signal: sig });

  partsList.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const item = ev.target?.closest?.('[data-part-idx]');
    if (!item || !partsList.contains(item)) return;
    ev.preventDefault();
    const idx = Number(item.getAttribute('data-part-idx'));
    if (Number.isInteger(idx)) selectPartIndex(idx, { multi: ev.shiftKey });
  }, { signal: sig });

  function syncSnapButtonHints() {
    const hasPrev = selectedIdx >= 0 && prevSelectedIdx >= 0 && prevSelectedIdx !== selectedIdx && prevSelectedIdx < assembly.parts.length;
    if (hasPrev) {
      const prevName = assembly.parts[prevSelectedIdx].name;
      btnSnapConcentric.title = `Align selected part concentrically with "${prevName}"`;
      btnSnapFlush.title = `Snap selected part flush against "${prevName}" (+X face)`;
    } else {
      btnSnapConcentric.title = 'Align selected part concentrically inside previous part bore';
      btnSnapFlush.title = 'Snap selected part flush against previous part +X face';
    }
  }

  function syncInspectorFromSelection() {
    inspectorDirty = false;
    syncSnapButtonHints();
    const p = selectedIdx >= 0 && selectedIdx < assembly.parts.length ? assembly.parts[selectedIdx] : null;
    if (!p) {
      noSelMsg.classList.remove('hidden');
      partForm.classList.add('hidden');
      return;
    }
    noSelMsg.classList.add('hidden');
    partForm.classList.remove('hidden');

    inpPartName.value = p.name;
    selPartShape.value = p.shape;
    if (!Array.from(selPartMat.options).some((o) => o.value === p.material)) {
      selPartMat.appendChild(el('option', { value: p.material }, p.material));
    }
    selPartMat.value = p.material;
    populateIsotopeSelect(selPartIsotope, p.material, p.isotope || null);
    chkPartStatic.checked = Boolean(p.isStatic);
    inpPartWeld.value = p.weldGroupId || '';
    inpPx.value = String(Number(p.pos[0].toFixed(3)));
    inpPy.value = String(Number(p.pos[1].toFixed(3)));
    inpPz.value = String(Number(p.pos[2].toFixed(3)));
    inpSx.value = String(Number(p.scale[0].toFixed(3)));
    inpSy.value = String(Number(p.scale[1].toFixed(3)));
    inpSz.value = String(Number(p.scale[2].toFixed(3)));
    inpRx.value = String(Number(p.rotDeg[0].toFixed(1)));
    inpRy.value = String(Number(p.rotDeg[1].toFixed(1)));
    inpRz.value = String(Number(p.rotDeg[2].toFixed(1)));
    inpInner.value = String(Number(p.innerRadiusRatio.toFixed(2)));
    inpTeeth.value = String(p.teeth);
    inpTemp.value = String(Number(p.tempK.toFixed(1)));
    inpWz.value = String(Number((p.initAngVel?.[2] || 0).toFixed(2)));
    inpMx.value = String(Number((p.magnetizationT?.[0] || 0).toFixed(2)));
    inpMy.value = String(Number((p.magnetizationT?.[1] || 0).toFixed(2)));
    inpMz.value = String(Number((p.magnetizationT?.[2] || 0).toFixed(2)));
    inpCoil.value = String(Math.round(p.coilCurrentA || 0));
    selCavity.value = p.cavityFill || 'none';

    const m = resolveWorkshopMaterial(p.material, p.isotope || null);
    const isFerro = m.mSatT > 0.01;
    const hasMagVal = Math.hypot(p.magnetizationT?.[0] || 0, p.magnetizationT?.[1] || 0, p.magnetizationT?.[2] || 0) > 1e-4;
    inpMx.disabled = !isFerro;
    inpMy.disabled = !isFerro;
    inpMz.disabled = !isFerro;

    // Contextual inspector rows: show only physically applicable fields for the selected shape & material
    const showInner = p.shape === 'Tube';
    const showTeeth = p.shape === 'Gear';
    fieldInner?.classList.toggle('hidden', !showInner);
    fieldTeeth?.classList.toggle('hidden', !showTeeth);
    rowShapeExtras?.classList.toggle('hidden', !showInner && !showTeeth);
    rowShapeExtras?.classList.toggle('single-col', showInner !== showTeeth);

    rowEmMag?.classList.toggle('hidden', !isFerro && !hasMagVal);

    const isConductor = m.sigmaSPerM > 10 || m.tcScK > 1;
    const showCoil = (isConductor && (p.shape === 'Torus' || p.shape === 'Tube' || p.shape === 'Cylinder'))
      || Math.abs(p.coilCurrentA || 0) > 0;
    const showCavity = p.shape === 'Tube' || p.shape === 'Torus' || (p.cavityFill && p.cavityFill !== 'none');
    fieldCoil?.classList.toggle('hidden', !showCoil);
    fieldCavity?.classList.toggle('hidden', !showCavity);
    rowEmCoilCavity?.classList.toggle('hidden', !showCoil && !showCavity);
    rowEmCoilCavity?.classList.toggle('single-col', showCoil !== showCavity);

    const isoPrefix = m.isotope && m.nuclearClosure
      ? `${m.isotope} (${m.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${m.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV, ${m.nuclearClosure.dominantMode}) · `
      : '';
    matPhysicsReadout.textContent =
      isoPrefix
      + `ρ=${Math.round(m.rhoSolid)} kg/m³ · Tm=${Math.round(m.meltTempK)} K · σ=${fmtSi(m.sigmaSPerM, 'S/m')} · E°=${m.stdPotentialV >= 0 ? '+' : ''}${m.stdPotentialV.toFixed(2)}V`
      + (isFerro ? ` · Ferromagnet B_r≤${m.mSatT.toFixed(2)}T (Tc=${Math.round(m.curieTK)}K)` : '')
      + (m.isElectrolyte ? ' · Ionic Electrolyte' : '')
      + (m.tcScK > 1 ? ` · SC Tc=${m.tcScK.toFixed(1)}K` : '')
      + (m.nuclear.macroSigF2 > 1e-4
        ? ` · Fissile Σf2=${m.nuclear.macroSigF2.toFixed(2)}/m`
        : (m.isotopeZ >= 90 ? ` · Fertile (Σf2=0, Σa2=${m.nuclear.macroSigA2.toFixed(1)}/m)` : ''))
      + (m.nuclear.macroSigA2 > 50 ? ` · Absorber Σa2=${m.nuclear.macroSigA2.toFixed(0)}/m` : '');
  }

  // Exact typed inspector values (zero forced grid-snap quantization on numeric inputs!)
  function applyInspectorToSelected() {
    inspectorDirty = false;
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) return;
    const prev = assembly.parts[selectedIdx];
    const nextMat = selPartMat.value;
    const nextIso = normalizeWorkshopIsotopeForMaterial(nextMat, selPartIsotope?.value || null);
    const nextShape = selPartShape.value;
    const customMeshNext = nextShape === 'CustomMesh'
      ? (prev.customMesh || convertWorkshopPartToWingsMesh(prev))
      : null;
    const updated = normalizeWorkshopPrimitive({
      ...prev,
      name: inpPartName.value.trim() || prev.name,
      shape: nextShape,
      customMesh: customMeshNext,
      material: nextMat,
      isotope: nextIso,
      isStatic: chkPartStatic.checked,
      weldGroupId: inpPartWeld.value.trim() || null,
      pos: [
        finiteNumOpt(inpPx.value) ?? prev.pos[0],
        Math.max(0.02, finiteNumOpt(inpPy.value) ?? prev.pos[1]),
        finiteNumOpt(inpPz.value) ?? prev.pos[2]
      ],
      scale: [
        finiteNumOpt(inpSx.value) ?? prev.scale[0],
        finiteNumOpt(inpSy.value) ?? prev.scale[1],
        finiteNumOpt(inpSz.value) ?? prev.scale[2]
      ],
      rotDeg: [
        finiteNumOpt(inpRx.value) ?? prev.rotDeg[0],
        finiteNumOpt(inpRy.value) ?? prev.rotDeg[1],
        finiteNumOpt(inpRz.value) ?? prev.rotDeg[2]
      ],
      innerRadiusRatio: finiteNumOpt(inpInner.value) ?? prev.innerRadiusRatio,
      teeth: finiteNumOpt(inpTeeth.value) ?? prev.teeth,
      tempK: finiteNumOpt(inpTemp.value) ?? prev.tempK,
      initAngVel: [
        prev.initAngVel?.[0] || 0,
        prev.initAngVel?.[1] || 0,
        finiteNumOpt(inpWz.value) ?? (prev.initAngVel?.[2] || 0)
      ],
      magnetizationT: [
        finiteNumOpt(inpMx.value) ?? (prev.magnetizationT?.[0] || 0),
        finiteNumOpt(inpMy.value) ?? (prev.magnetizationT?.[1] || 0),
        finiteNumOpt(inpMz.value) ?? (prev.magnetizationT?.[2] || 0)
      ],
      coilCurrentA: finiteNumOpt(inpCoil.value) ?? prev.coilCurrentA,
      cavityFill: selCavity.value
    }, selectedIdx);
    const candidateParts = assembly.parts.slice();
    candidateParts[selectedIdx] = updated;
    if (countDistinctBodies(candidateParts) > MAX_WORKSHOP_BODIES) {
      syncInspectorFromSelection();
      showToast(`Cannot change weld group: exceeds ${MAX_WORKSHOP_BODIES} rigid body limit.`);
      return;
    }
    if (countDistinctWorkshopMaterials(candidateParts) > MAX_WORKSHOP_MATERIALS) {
      syncInspectorFromSelection();
      showToast(`Cannot assign material "${updated.material}": exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit.`);
      return;
    }
    assembly.parts[selectedIdx] = updated;
    markAssemblyMutated({ restartIfSim: true, refreshList: true, refreshInspector: true });
  }

  function flushActiveInspectorEdit() {
    if (inspectorDirty && selectedIdx >= 0 && selectedIdx < assembly.parts.length) {
      applyInspectorToSelected();
    }
  }

  // Delegated template list (zero per-item listeners!)
  function renderTemplateList() {
    tplList.replaceChildren();
    if (!savedTemplates.length) {
      tplList.appendChild(el('div', { className: 'note-muted' }, 'No saved templates yet. Build parts and click Save Template.'));
      return;
    }
    for (const tpl of savedTemplates) {
      const row = el('div', { className: 'list-item', 'data-tpl-id': tpl.id });
      const label = el('span', {}, `${tpl.name} (${tpl.parts.length})`);
      const actions = el('span', { className: 'row' });
      actions.appendChild(el('button', {
        className: 'btn', type: 'button', 'data-tpl-act': 'load', 'data-tpl-id': tpl.id,
        style: 'padding:2px 6px;min-height:22px;', 'aria-label': `Load template ${tpl.name}`
      }, 'Load'));
      actions.appendChild(el('button', {
        className: 'btn cyan', type: 'button', 'data-tpl-act': 'drop', 'data-tpl-id': tpl.id,
        style: 'padding:2px 6px;min-height:22px;', 'aria-label': `Drop template ${tpl.name} into scene`
      }, '+Drop'));
      actions.appendChild(el('button', {
        className: 'btn danger', type: 'button', 'data-tpl-act': 'del', 'data-tpl-id': tpl.id,
        style: 'padding:2px 5px;min-height:22px;', 'aria-label': `Delete template ${tpl.name}`
      }, '×'));
      row.appendChild(label);
      row.appendChild(actions);
      tplList.appendChild(row);
    }
  }

  tplList.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('[data-tpl-act]');
    if (!btn || !tplList.contains(btn)) return;
    ev.stopPropagation();
    const act = btn.getAttribute('data-tpl-act');
    const tplId = btn.getAttribute('data-tpl-id');
    const tpl = savedTemplates.find((t) => t.id === tplId);
    if (!tpl && act !== 'del') return;
    if (act === 'load') {
      try {
        loadAssembly(tpl);
        showToast(`Loaded template "${tpl.name}"`);
      } catch (err) {
        showToast(`Cannot load template "${tpl.name}": ${err?.message || err}`);
      }
    } else if (act === 'drop') {
      flushActiveInspectorEdit();
      if (!Array.isArray(tpl.parts) || tpl.parts.length === 0) {
        showToast(`Template "${tpl.name}" has 0 parts — nothing to drop.`);
        return;
      }
      if (assembly.parts.length + tpl.parts.length > MAX_WORKSHOP_SUB_PRIMS) {
        showToast(`Cannot drop "${tpl.name}": exceeds ${MAX_WORKSHOP_SUB_PRIMS} primitive limit.`);
        return;
      }
      const nextAsm = dropTemplateIntoAssembly(assembly, tpl, {
        offset: [0.65, 0, 0],
        tagPrefix: `drop${partSeq++}`
      });
      if (countDistinctBodies(nextAsm.parts) > MAX_WORKSHOP_BODIES) {
        showToast(`Cannot drop "${tpl.name}": exceeds ${MAX_WORKSHOP_BODIES} rigid body limit.`);
        return;
      }
      if (countDistinctWorkshopMaterials(nextAsm.parts) > MAX_WORKSHOP_MATERIALS) {
        showToast(`Cannot drop "${tpl.name}": exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit.`);
        return;
      }
      setMode('build');
      assembly = nextAsm;
      selectedIdx = assembly.parts.length - 1;
      multiSelected.clear();
      if (selectedIdx >= 0) multiSelected.add(selectedIdx);
      markAssemblyMutated({ refreshList: true, refreshInspector: true });
      closeMobileDrawers();
      showToast(`Dropped "${tpl.name}" into scene (+${tpl.parts.length} parts)`);
    } else if (act === 'del') {
      const { templates, persisted } = deleteTemplateFromStorageWithStatus(tplId, undefined, savedTemplates);
      savedTemplates = templates;
      renderTemplateList();
      showToast(persisted
        ? 'Deleted saved template'
        : 'Deleted template in session only (browser storage unavailable or full)');
    }
  }, { signal: sig });

  function resetTelemetryDomToBuildPreview() {
    const env = WORKSHOP_ENVIRONMENTS[assembly.environment] || WORKSHOP_ENVIRONMENTS.earth_lab;
    const ambientK = Number(env.ambientTempK) || 300;
    const ambientBar = (Number(env.ambientPressurePa) || 101325) / 1e5;
    let peakTempK = assembly.parts.length > 0 ? 0 : ambientK;
    for (const p of assembly.parts) {
      if (Number.isFinite(p.tempK) && p.tempK > peakTempK) peakTempK = p.tempK;
    }
    if (peakTempK <= 0) peakTempK = ambientK;
    telKe.textContent = '0.00 J';
    telVel.textContent = '0.0 r/s · 0.00 m/s';
    telTemp.textContent = `${Math.round(peakTempK)} K`;
    telContacts.textContent = '0';
    telEm.textContent = '0 A/m² · 0.00 T';
    telTau.textContent = '0.00 N·m';
    telFvm.textContent = `${fmtNum(ambientBar, 2)} bar · 0 W`;
    telNuc.textContent = '0 W';
  }

  function updateTelemetryDom(tel) {
    if (!tel) return;
    telKe.textContent = fmtSi(tel.totalKeJ, 'J');
    telVel.textContent = `${fmtNum(tel.maxOmegaRadS, 1)} r/s · ${fmtNum(tel.maxSpeedMS, 2)} m/s`;
    const vapCnt = Number(tel.vaporizedBodyCount) || 0;
    const meltCnt = Number(tel.meltedBodyCount) || 0;
    const phaseTag = vapCnt > 0 || meltCnt > 0
      ? ` · ${vapCnt > 0 ? `${vapCnt} vap` : ''}${vapCnt > 0 && meltCnt > 0 ? ' · ' : ''}${meltCnt > 0 ? `${meltCnt} melt` : ''}`
      : '';
    telTemp.textContent = `${Math.round(tel.maxSolidTempK)} K${phaseTag}`;
    telContacts.textContent = String(tel.contactCount || 0);
    telEm.textContent = `${fmtSi(tel.emPeakJ, 'A/m²')} · ${fmtNum(tel.emPeakBT, 2)} T`;
    telTau.textContent = `${fmtNum(tel.emLorentzTorqueNm, 2)} N·m`;
    const fvmPBar = (tel.fvmPeakPressurePa || 101325) / 1e5;
    const ssTree = tel.schroederTree;
    const spanM = ssTree?.outerSpanM
      || (Array.isArray(tel.gridDomainMaxM) && Array.isArray(tel.gridDomainMinM)
        ? (tel.gridDomainMaxM[0] - tel.gridDomainMinM[0])
        : 0);
    const ssTag = ssTree && ssTree.activeLevelCount > 1
      ? ` · SS ${ssTree.activeLevelCount}L ${spanM.toFixed(0)}m (${(ssTree.finestDxM * 100).toFixed(0)}cm)`
      : (spanM > 0 && (tel.gridExpansionCount || 0) > 0 ? ` · ${spanM.toFixed(1)}m` : '');
    if ((tel.fvmPeakWindMS || 0) > 25 || (tel.gridExpansionCount || 0) > 0 || (ssTree?.activeLevelCount || 1) > 1) {
      telFvm.textContent = `${fmtNum(fvmPBar, fvmPBar >= 10 ? 1 : 2)} bar · ${Math.round(tel.fvmPeakWindMS || 0)}m/s${ssTag}`;
    } else {
      telFvm.textContent = `${fmtNum(fvmPBar, 2)} bar · ${fmtSi(tel.fvmCombustionPowerW, 'W')}`;
    }
    const nucW = (tel.nucFissionPowerW || 0) + (tel.fusionPowerW || 0);
    telNuc.textContent = (tel.nucPeakKInf || 0) > 0.01
      ? `${fmtSi(nucW, 'W')} · k=${fmtNum(tel.nucPeakKInf, 3)}`
      : `${fmtSi(nucW, 'W')}`;
  }

  function setSimPlayingUi(playing) {
    simPlaying = Boolean(playing);
    btnSimPlay.textContent = simPlaying ? 'Pause' : 'Play';
    btnSimPlay.setAttribute('aria-pressed', simPlaying ? 'true' : 'false');
  }

  function stopSimulation() {
    clearDrag();
    if (session) {
      session.dispose();
      session = null;
    }
    resetTelemetryDomToBuildPreview();
  }

  function restartSimulation() {
    stopSimulation();
    if (deviceLost) {
      setSimPlayingUi(false);
      setMode('build');
      showToast('WebGPU device lost — reload page to simulate.');
      return;
    }
    if (assembly.parts.length === 0) {
      showToast('Add at least one material primitive before simulating!');
      setMode('build');
      return;
    }
    session = createWorkshopMultiphysicsSessionWebGpu(device, assembly, {
      gridDims: [24, 22, 24],
      substepsPerFrame: 3,
      ppfIterations: 12
    });
    setSimPlayingUi(true);
    updateTelemetryDom(session.getTelemetry());
  }

  function setMode(nextMode) {
    const target = nextMode === 'simulate' ? 'simulate' : 'build';
    flushActiveInspectorEdit();
    if (target === mode && (target === 'build' || session !== null)) return;
    clearDrag();
    mode = target;
    gizmoHoverAxis = -1;
    panelRight?.setAttribute('data-mode', mode);
    if (panelRight) panelRight.scrollTop = 0;
    btnModeBuild.classList.toggle('active', mode === 'build');
    btnModeSim.classList.toggle('active', mode === 'simulate');
    btnModeBuild.setAttribute('aria-selected', mode === 'build' ? 'true' : 'false');
    btnModeSim.setAttribute('aria-selected', mode === 'simulate' ? 'true' : 'false');
    btnSimPlay.classList.toggle('hidden', mode !== 'simulate');
    btnSimStep.classList.toggle('hidden', mode !== 'simulate');
    btnSimReset.classList.toggle('hidden', mode !== 'simulate');
    hudMode.textContent = mode === 'simulate' ? 'MODE: LIVE GPU MULTIPHYSICS' : 'MODE: BUILD CAD';
    if (mode === 'simulate') {
      closeMobileDrawers({ restoreFocus: false });
      restartSimulation();
    } else {
      stopSimulation();
      recompilePreview();
    }
    wingsCtrl?.syncToolbarUi?.();
    updateCanvasCursor();
    syncBrowserUrl({ sim: mode === 'simulate' });
  }

  function loadAssembly(nextAsm, { preserveSimParam = false } = {}) {
    const candidate = normalizeWorkshopAssembly(nextAsm);
    if (candidate.parts.length > MAX_WORKSHOP_SUB_PRIMS) {
      throw new RangeError(`Assembly exceeds ${MAX_WORKSHOP_SUB_PRIMS} primitive limit`);
    }
    if (countDistinctBodies(candidate.parts) > MAX_WORKSHOP_BODIES) {
      throw new RangeError(`Assembly exceeds ${MAX_WORKSHOP_BODIES} rigid body limit`);
    }
    if (countDistinctWorkshopMaterials(candidate.parts) > MAX_WORKSHOP_MATERIALS) {
      throw new RangeError(`Assembly exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit`);
    }
    // Pre-compile before mutating live assembly so any error leaves current workbench untouched!
    const nextCompiled = compileWorkshopAssembly(candidate);
    inspectorDirty = false;
    clearDrag();
    const prevSuppress = suppressUrlSync;
    suppressUrlSync = true;
    try {
      setMode('build');
    } finally {
      suppressUrlSync = prevSuppress;
    }
    assembly = candidate;
    compiledPreview = nextCompiled;
    assemblyEpoch += 1;
    const isKnownPreset = presets.some((p) => p.id === assembly.id);
    if (isKnownPreset) selPreset.value = assembly.id;
    selEnv.value = assembly.environment;
    inpTplName.value = assembly.name;
    selectedIdx = assembly.parts.length > 0 ? 0 : -1;
    prevSelectedIdx = -1;
    multiSelected.clear();
    if (selectedIdx >= 0) multiSelected.add(selectedIdx);
    recompilePreview();
    renderPartsList();
    syncInspectorFromSelection();
    frameCameraToAssembly();
    wingsCtrl?.onPartSelectionChanged?.();
    closeMobileDrawers();
    syncBrowserUrl({
      presetId: isKnownPreset ? assembly.id : null,
      empty: assembly.parts.length === 0,
      sim: preserveSimParam && mode === 'simulate'
    });
  }

  function addCustomMeshPart(kindLabel, wingsMesh, overrides = {}) {
    flushActiveInspectorEdit();
    if (assembly.parts.length >= MAX_WORKSHOP_SUB_PRIMS) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_SUB_PRIMS} primitives.`);
      return -1;
    }
    if (countDistinctBodies(assembly.parts) >= MAX_WORKSHOP_BODIES) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_BODIES} rigid bodies.`);
      return -1;
    }
    const refPart = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
    const chosenAddMat = overrides.material || selAddMat?.value || 'Al';
    const chosenAddIso = overrides.isotope !== undefined
      ? normalizeWorkshopIsotopeForMaterial(chosenAddMat, overrides.isotope)
      : (selAddMat?.value ? normalizeWorkshopIsotopeForMaterial(chosenAddMat, selAddIsotope?.value || null) : null);
    setMode('build');
    const pos = Array.isArray(overrides.pos)
      ? [...overrides.pos]
      : (refPart
        ? [Math.max(-12, Math.min(12, Number((refPart.pos[0] + refPart.scale[0] + 0.24).toFixed(3)))), refPart.pos[1], refPart.pos[2]]
        : [0, 0.22, 0]);
    const seq = partSeq++;
    const nextPart = normalizeWorkshopPrimitive({
      id: `mesh-${seq}-${Date.now().toString(36).slice(-4)}`,
      name: `${chosenAddIso || chosenAddMat} ${kindLabel} ${assembly.parts.length + 1}`,
      shape: 'CustomMesh',
      customMesh: wingsMesh,
      material: chosenAddMat,
      isotope: chosenAddIso,
      pos,
      rotDeg: Array.isArray(overrides.rotDeg) ? [...overrides.rotDeg] : [0, 0, 0]
    }, assembly.parts.length);
    prevSelectedIdx = selectedIdx;
    assembly.parts.push(nextPart);
    selectedIdx = assembly.parts.length - 1;
    multiSelected.clear();
    multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    showToast(`Added editable Wings3D ${kindLabel}.`);
    return selectedIdx;
  }

  // ---- Wings3D Interactive Controller, Shared WebXR Engine & Universes Deploy Bridge ----
  const viewportEl = canvas.parentElement || document.body;
  const wingsCtrl = createWorkshopWingsController({
    viewportEl,
    getParts: () => assembly.parts,
    setParts: (nextParts) => {
      assembly.parts = nextParts;
      if (selectedIdx >= assembly.parts.length) selectedIdx = assembly.parts.length - 1;
      multiSelected.clear();
      if (selectedIdx >= 0) multiSelected.add(selectedIdx);
    },
    getSelectedIdx: () => selectedIdx,
    getMultiSelectedIndices: () => [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length),
    selectPartIndex: (idx, opts) => selectPartIndex(idx, opts),
    addCustomMeshPart,
    markAssemblyMutated: (opts) => {
      markAssemblyMutated(opts);
      wingsCtrl?.syncToolbarUi?.();
    },
    showToast,
    isBuildMode: () => mode === 'build',
    signal: sig
  });

  // Embedded Workshop <-> Universes bridge (relative ./workshop.html?embedded=universes)
  let embeddedEditMachineId = null;
  const updateEmbeddedBanner = (ctx) => {
    if (!ctx || !embeddedDeployBar) return;
    embeddedDeployBar.classList.remove('hidden');
    if (embeddedPlanetChip) {
      embeddedPlanetChip.textContent = `${ctx.planetName} · g=${ctx.gravityMS2.toFixed(1)} · ${Math.round(ctx.surfaceTempK)}K`;
    }
  };
  const astroBridge = createWorkshopSideAstrophysicsBridge({
    onPlanetContext: (ctx) => updateEmbeddedBanner(ctx),
    onLoadEditAssembly: (editAsm, machineId) => {
      embeddedEditMachineId = machineId || null;
      try {
        loadAssembly(editAsm);
        showToast(`Editing deployed machine "${editAsm.name}"`);
      } catch (err) {
        showToast(`Could not load machine for edit: ${err?.message || err}`);
      }
    },
    signal: sig
  });
  if (astroBridge.isEmbeddedFromUniverses) {
    updateEmbeddedBanner(astroBridge.getPlanetContext());
  }
  btnDeployToWorld?.addEventListener('click', () => {
    flushActiveInspectorEdit();
    const res = astroBridge.deployAssemblyToWorld(assembly, { editMachineId: embeddedEditMachineId });
    if (res.ok) {
      showToast(`Deployed "${res.assembly.name}" into Universes world!`);
    } else {
      showToast('Add at least one part before deploying to world.');
    }
  }, { signal: sig });

  // First-Class Shared WebXR + WebGPU Tabletop Bridge, Spatial VR Control Tablet & 6-DOF Manipulation
  // Standing local-floor eyes (~1.6 m) land at world [0, 0.82, 1.85] so even multi-meter machines
  // (Motor Cart, Steam Engine, Gear Bench) frame cleanly at comfortable tabletop distance!
  const xrRig = {
    origin: [0, -0.78, 1.85],
    yaw: 0,
    scale: 1.0
  };
  const xrController = createWebXrInteractionController({
    radialItems: ['Body', 'Face', 'Edge', 'Vert', 'Extrude', 'Inset', 'Smooth', 'Sim'],
    rayLengthM: 4.5,
    initialTurnMode: 'snap'
  });
  const xrPanel = createSpatialUiPanelController({
    title: 'ULG WORKSHOP VR',
    accentHex: '#10b981',
    tabs: [
      { id: 'build', label: 'Sculpt & CAD' },
      { id: 'mats', label: 'Materials' },
      { id: 'presets', label: 'Machines' },
      { id: 'sim', label: 'Sim & VR' }
    ],
    initialOpen: true,
    initialDockMode: 'floating',
    defaultSideOffset: -0.50,
    defaultDistanceM: 0.98,
    defaultDropM: 0.28,
    defaultWidthM: 0.54
  });
  let xrActiveOverlay = null;
  let xrGrabDrag = null;
  let xrModalDrag = null; // Interactive 6-DOF Wings3D modal drag session (`wings_drag.erl`)
  let xrAxisLock = 'normal'; // 'normal' | 'x' | 'y' | 'z'
  let xrGridSnap = false;
  let xrTweakMode = 'move'; // 'move' | 'move_normal' | 'scale' | 'relax'
  let xrProximitySphere = null;
  let xrBimanualRing = null;
  let xrSimTool = 1; // 1 = Poke/Pull, 2 = Heat Torch (3000K), 3 = Cryo Freeze (50K)
  let xrLastFrameMs = 0;
  let xrHoveredPartName = '';
  let xrSimToolIndicator = null;

  const xrBridge = createWebXrWebGpuBridge(device, {
    onStateChange: (st) => {
      if (!btnWorkshopXr) return;
      btnWorkshopXr.classList.toggle('active', st.active);
      btnWorkshopXr.setAttribute('aria-pressed', st.active ? 'true' : 'false');
      btnWorkshopXr.textContent = st.active
        ? (st.mode === 'webxr-ar' ? '🥽 Exit AR' : (st.mode === 'webxr-native' ? '🥽 Exit VR' : '🥽 Exit SBS'))
        : '🥽 VR/AR';
      if (st.active) {
        xrPanel.setOpen(false);
        xrPanel.setOpen(true);
        xrController.setRadialMenuOpen(true);
        showToast(`WebXR: ${st.statusText}`);
      }
    }
  });

  function resolveVrAxisVisual(axisName, normalWorld) {
    if (axisName === 'x') return { dir: [1, 0, 0], color: [1.0, 0.30, 0.30, 0.96] };
    if (axisName === 'y') return { dir: [0, 1, 0], color: [0.24, 0.96, 0.44, 0.96] };
    if (axisName === 'z') return { dir: [0, 0, 1], color: [0.30, 0.68, 1.0, 0.96] };
    return { dir: normalWorld || [0, 1, 0], color: [0.24, 0.96, 1.0, 0.96] };
  }

  function applyVrModalValue(val) {
    if (!xrModalDrag) return;
    const pt = assembly.parts[xrModalDrag.idx];
    if (!pt) return;
    const clamped = Math.max(xrModalDrag.minVal, Math.min(xrModalDrag.maxVal, val));
    const snapped = xrGridSnap && xrModalDrag.snapStep > 0
      ? Math.round(clamped / xrModalDrag.snapStep) * xrModalDrag.snapStep
      : clamped;
    xrModalDrag.currentVal = snapped;
    const res = xrModalDrag.applyFn(xrModalDrag.baseMesh, xrModalDrag.baseSel, snapped, xrModalDrag.axisLock);
    if (res?.mesh) {
      pt.customMesh = res.mesh;
      if (Array.isArray(res.selection)) wingsCtrl.setSubSelection(res.selection);
      markAssemblyMutated({ refreshInspector: false, refreshList: false });
    }
    wingsCtrl.setVrModalVisual?.({
      active: true,
      originWorld: xrModalDrag.originWorld,
      axisDirWorld: xrModalDrag.axisDirWorld,
      axisName: xrModalDrag.axisLock,
      deltaM: xrModalDrag.unit === 'm' ? snapped : snapped * 0.25,
      color: xrModalDrag.axisColor
    });
  }

  function commitVrModalOp({ silent = false } = {}) {
    if (!xrModalDrag) return false;
    const lbl = xrModalDrag.label;
    const val = xrModalDrag.currentVal;
    const unit = xrModalDrag.unit;
    xrModalDrag = null;
    wingsCtrl.setVrModalVisual?.(null);
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    if (!silent) {
      const disp = unit === 'm' ? `${(val * 1000).toFixed(0)} mm` : val.toFixed(2);
      showToast(`Applied ${lbl} (${disp})`);
      xrPanel.showBanner?.(`✓ Applied ${lbl} (${disp})`, 'success', 2200);
    }
    return true;
  }

  function cancelVrModalOp() {
    if (!xrModalDrag) return false;
    const lbl = xrModalDrag.label;
    const pt = assembly.parts[xrModalDrag.idx];
    if (pt) {
      pt.customMesh = cloneWingsMesh(xrModalDrag.baseMesh);
      wingsCtrl.setSubSelection(xrModalDrag.baseSel);
    }
    xrModalDrag = null;
    wingsCtrl.setVrModalVisual?.(null);
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    showToast('Cancelled VR modal drag.');
    xrPanel.showBanner?.(`Cancelled ${lbl}`, 'warn', 1800);
    return true;
  }

  function startVrModalOp({
    label,
    unit = 'm',
    initialVal = 0.06,
    minVal = -0.60,
    maxVal = 0.60,
    snapStep = 0.005,
    sensitivity = 1.0,
    axisOverride = null,
    applyFn
  }) {
    commitVrModalOp({ silent: true });
    setMode('build');
    const pt = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
    if (!pt) return false;
    const mesh = wingsCtrl.ensureEditableMesh(pt, { silent: true });
    if (!mesh) return false;
    const curSel = wingsCtrl.getSubSelection();
    const baseSel = curSel.length > 0 ? [...curSel] : [0];
    wingsCtrl.pushUndoSnapshot?.(`VR ${label}`);
    const frame = wingsCtrl.getSubSelectionWorldFrame?.() || { center: [...pt.pos], normal: [0, 1, 0] };
    const axName = axisOverride || xrAxisLock || 'normal';
    const axVis = resolveVrAxisVisual(axName, frame.normal);
    const snap = xrController.getSnapshot();
    const startH = snap?.right?.gripPos ? [...snap.right.gripPos] : (snap?.right?.rayOrigin ? [...snap.right.rayOrigin] : [0, 1.3, 0]);
    xrModalDrag = {
      idx: selectedIdx,
      label,
      unit,
      axisLock: axName,
      axisDirWorld: axVis.dir,
      axisColor: axVis.color,
      originWorld: [...frame.center],
      startHandPos: startH,
      baseMesh: cloneWingsMesh(mesh),
      baseSel,
      initialVal,
      currentVal: initialVal,
      minVal,
      maxVal,
      snapStep,
      sensitivity,
      applyFn
    };
    applyVrModalValue(initialVal);
    xrController.pulseHaptic('right', 0.45, 20);
    return true;
  }

  function clearAssemblyForVr() {
    cancelVrModalOp();
    flushActiveInspectorEdit();
    setMode('build');
    wingsCtrl.pushUndoSnapshot?.('Clear Workbench');
    assembly = normalizeWorkshopAssembly({
      id: 'custom-vr-bench',
      name: 'Custom VR Assembly',
      environment: assembly.environment || 'earth-lab',
      parts: []
    });
    selectedIdx = -1;
    prevSelectedIdx = -1;
    multiSelected.clear();
    wingsCtrl.onPartSelectionChanged();
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    showToast('Cleared workbench — ready to sculpt!');
  }

  function buildWorkshopXrPanelModel() {
    const activeTab = xrPanel.getActiveTab();
    const selPart = selectedIdx >= 0 && selectedIdx < assembly.parts.length ? assembly.parts[selectedIdx] : null;
    const tel = session ? session.getTelemetry?.() : null;
    const selMode = wingsCtrl.getSelectionMode();
    const subSelCount = wingsCtrl.getSubSelection().length;
    const hasMesh = Boolean(selPart);
    const hasMirror = Boolean(selPart?.customMesh?.virtualMirrorPlane);
    const subtitle = mode === 'simulate'
      ? `SIM ${simPlaying ? 'LIVE' : 'PAUSED'} • ${assembly.parts.length} parts`
      : `WINGS3D ${selMode.toUpperCase()} • ${assembly.parts.length} parts${subSelCount > 0 ? ` • ${subSelCount} sel` : ''}`;
    const tweakNames = { move: 'Free 3D', move_normal: 'Normal', scale: 'Scale', relax: 'Relax' };
    const axisLabels = { normal: 'NORMAL', x: 'X-AXIS', y: 'Y-AXIS', z: 'Z-AXIS' };
    const modalValTxt = xrModalDrag
      ? (xrModalDrag.unit === 'm'
        ? `${xrModalDrag.currentVal >= 0 ? '+' : ''}${(xrModalDrag.currentVal * 1000).toFixed(0)} mm`
        : `${xrModalDrag.currentVal.toFixed(2)}`)
      : '';
    const magSt = wingsCtrl.getMagnetState?.() || { enabled: false, radius: 0.22, profile: 'bell' };
    const magLabel = magSt.enabled ? `Mag: ${magSt.profile.toUpperCase()}` : 'Magnet: OFF';
    const magSub = magSt.enabled ? `r=${Math.round(magSt.radius * 100)} cm` : 'Soft Falloff';
    const ovNames = ['Fluid/Temp', 'EM/B-Field', 'Neutrons', 'Flux', 'Solid'];
    const moltenKg = Number(tel?.moltenMassKg || tel?.mpmMoltenKg || 0);
    const keJ = Number(tel?.totalKeJ ?? tel?.kineticEnergyJ ?? 0);
    const solidTempK = Math.round(Number(tel?.maxSolidTempK ?? tel?.maxTempK ?? 300));
    const statusLine = xrBimanualRing
      ? `BIMANUAL TURNTABLE  •  Scale ${xrRig.scale.toFixed(2)}×  •  Yaw ${Math.round((xrRig.yaw * 180) / Math.PI)}°  •  Spread hands to zoom`
      : (xrModalDrag
        ? `MODAL: ${xrModalDrag.label}  Δ=${modalValTxt}  •  ${axisLabels[xrModalDrag.axisLock] || 'NORMAL'}  •  Move Hand, Trigger=Apply, B=Cancel`
        : (mode === 'simulate' && tel
          ? `Tmax ${solidTempK}K • Contacts ${tel.contactCount || 0}${moltenKg > 0.05 ? ` • Melt ${moltenKg.toFixed(1)}kg` : ` • KE ${keJ.toFixed(1)}J`} • ${ovNames[overlayMode] || 'Solid'}`
          : (selPart
            ? `Selected: ${selPart.name} (${selPart.isotope || selPart.material})  •  ${selMode === 'body' ? `Snap: ${xrGridSnap ? '25mm' : 'Free'}` : `${subSelCount} ${selMode}(s) • ${magSt.enabled ? `Mag:${magSt.profile.toUpperCase()} ${Math.round(magSt.radius * 100)}cm` : `Tweak:${tweakNames[xrTweakMode]}`}`}`
            : 'Workbench empty — tap + Box / + Gear / + Sphere to sculpt from first principles')));
    const hoveredSub = wingsCtrl.getHoverHit?.();
    const hoverHint = xrModalDrag
      ? `Live 6-DOF Wings3D Drag active (${modalValTxt}) — Pull/Push Right Hand, Trigger to Apply, B to Cancel`
      : (hoveredSub && selMode !== 'body'
        ? `Hover ${selMode.toUpperCase()} #${hoveredSub.faceIdx ?? hoveredSub.edgeIdx ?? hoveredSub.vertIdx} — Hold Trigger & Move Hand to Direct Tweak (${tweakNames[xrTweakMode]})`
        : (xrHoveredPartName
          ? `Hovering: ${xrHoveredPartName} — ${selMode === 'body' ? 'Trigger to 6-DOF Grab' : `Trigger to Pick & Direct Tweak ${selMode}`}`
          : ''));

    let buttons = [];
    let columns = 4;
    if (activeTab === 'build') {
      // Row 1: When live Wings3D Modal Drag is active, pin Confirm / Cancel / Axis / Snap right at the top!
      const modeRow = xrModalDrag
        ? [
          { id: 'modal:apply', label: '✓ Apply', sublabel: `${modalValTxt}`, tone: 'primary', active: true },
          { id: 'modal:cancel', label: '✕ Cancel', sublabel: 'Restore Mesh', tone: 'danger' },
          { id: 'axis:cycle', label: `Axis: ${axisLabels[xrAxisLock]}`, sublabel: 'Constraint', active: true },
          { id: 'act:snap', label: 'Snap 5mm', sublabel: xrGridSnap ? 'ON' : 'Free', active: xrGridSnap }
        ]
        : [
          { id: 'sel:body', label: 'Body', sublabel: 'Whole Part', active: selMode === 'body' },
          { id: 'sel:face', label: 'Face', sublabel: 'Polygons', active: selMode === 'face' },
          { id: 'sel:edge', label: 'Edge', sublabel: 'Loops/Bevel', active: selMode === 'edge' },
          { id: 'sel:vertex', label: 'Vertex', sublabel: 'Points', active: selMode === 'vertex' }
        ];
      if (selMode === 'face') {
        buttons = [
          ...modeRow,
          { id: 'op:extrude', label: 'Extrude', sublabel: '6-DOF Pull', tone: 'primary', disabled: !hasMesh },
          { id: 'op:inset', label: 'Inset', sublabel: '6-DOF Ring', disabled: !hasMesh },
          { id: 'op:face-bevel', label: 'Bevel', sublabel: '6-DOF Chamfer', disabled: !hasMesh },
          { id: 'op:bridge', label: 'Bridge', sublabel: 'Join 2 Faces', disabled: !hasMesh || subSelCount < 2 },
          { id: 'op:bump', label: 'Bump', sublabel: '6-DOF Pad', disabled: !hasMesh },
          { id: 'op:intrude', label: 'Intrude', sublabel: 'Hollow Shell', disabled: !hasMesh },
          { id: 'axis:cycle', label: `Axis: ${axisLabels[xrAxisLock]}`, sublabel: 'Pull Dir', active: xrAxisLock !== 'normal' },
          { id: 'op:mirror-face', label: hasMirror ? 'Freeze Sym' : 'Mirror Face', sublabel: hasMirror ? 'Weld Halves' : 'Live Sym Plane', active: hasMirror, disabled: !hasMesh },
          { id: 'mag:cycle', label: magLabel, sublabel: magSub, active: magSt.enabled },
          { id: 'tweak:cycle', label: `Tweak: ${tweakNames[xrTweakMode]}`, sublabel: 'Hold Trigger', active: true },
          { id: 'op:smooth', label: 'Smooth CC', sublabel: 'Subdivide', disabled: !hasMesh },
          { id: 'act:undo', label: 'Undo', sublabel: 'CAD History' }
        ];
      } else if (selMode === 'edge') {
        buttons = [
          ...modeRow,
          { id: 'op:loop-sel', label: 'Edge Loop', sublabel: 'Select Loop', tone: 'primary', disabled: !hasMesh },
          { id: 'op:ring-sel', label: 'Edge Ring', sublabel: 'Select Ring', disabled: !hasMesh },
          { id: 'op:loop-cut', label: 'Loop Cut', sublabel: 'Split Loop', disabled: !hasMesh },
          { id: 'op:edge-bevel', label: 'Bevel Edge', sublabel: 'Chamfer', disabled: !hasMesh },
          { id: 'op:edge-connect', label: 'Connect', sublabel: 'Split Ring', disabled: !hasMesh },
          { id: 'op:edge-slide', label: 'Slide', sublabel: 'Shift Edge', disabled: !hasMesh },
          { id: 'op:circularise', label: 'Circularise', sublabel: 'Round Loop', disabled: !hasMesh },
          { id: 'op:hard-edge', label: 'Hard Crease', sublabel: 'Sharp Edge', disabled: !hasMesh },
          { id: 'mag:cycle', label: magLabel, sublabel: magSub, active: magSt.enabled },
          { id: 'tweak:cycle', label: `Tweak: ${tweakNames[xrTweakMode]}`, sublabel: 'Hold Trigger', active: true },
          { id: 'act:wire', label: 'Wireframe', sublabel: wingsCtrl.isWireframeEnabled() ? 'ON' : 'OFF', active: wingsCtrl.isWireframeEnabled() },
          { id: 'act:undo', label: 'Undo', sublabel: 'CAD History' }
        ];
      } else if (selMode === 'vertex') {
        buttons = [
          ...modeRow,
          { id: 'op:vert-connect', label: 'Connect', sublabel: 'Split Face', tone: 'primary', disabled: !hasMesh },
          { id: 'op:vert-bevel', label: 'Bevel Vert', sublabel: 'Facet Corner', disabled: !hasMesh },
          { id: 'op:vert-weld', label: 'Weld', sublabel: 'Merge Near', disabled: !hasMesh },
          { id: 'op:vert-tighten', label: 'Tighten', sublabel: 'Relax Mesh', disabled: !hasMesh },
          { id: 'op:vert-inflate', label: 'Inflate', sublabel: 'Push Normal', disabled: !hasMesh },
          { id: 'op:vert-dissolve', label: 'Dissolve', sublabel: 'Clean Vert', tone: 'danger', disabled: !hasMesh },
          { id: 'mag:cycle', label: magLabel, sublabel: magSub, active: magSt.enabled },
          { id: 'tweak:cycle', label: `Tweak: ${tweakNames[xrTweakMode]}`, sublabel: 'Hold Trigger', active: true },
          { id: 'mag:rad', label: `Mag R ${Math.round(magSt.radius * 100)}cm`, sublabel: 'Cycle Falloff R', active: magSt.enabled },
          { id: 'act:wire', label: 'Wireframe', sublabel: wingsCtrl.isWireframeEnabled() ? 'ON' : 'OFF', active: wingsCtrl.isWireframeEnabled() },
          { id: 'act:undo', label: 'Undo', sublabel: 'CAD History' },
          { id: 'mode:toggle', label: mode === 'simulate' ? 'To Build' : 'Simulate!', sublabel: 'GPU Physics', tone: 'primary', active: mode === 'simulate' }
        ];
      } else {
        buttons = [
          ...modeRow,
          { id: 'add:Box', label: '+ Box', sublabel: 'Cube Block' },
          { id: 'add:Cylinder', label: '+ Cylinder', sublabel: 'Shaft/Wheel' },
          { id: 'add:Sphere', label: '+ Sphere', sublabel: 'Ball' },
          { id: 'add:Gear', label: '+ Gear', sublabel: '12-Tooth' },
          { id: 'add:Tube', label: '+ Tube', sublabel: 'Hollow Bore' },
          { id: 'add:Blade', label: '+ Blade', sublabel: 'Turbine' },
          { id: 'op:smooth', label: 'Smooth CC', sublabel: 'Catmull-Clark', disabled: !hasMesh },
          { id: 'op:mirror-x', label: hasMirror ? 'Freeze Sym' : 'Mirror X', sublabel: hasMirror ? 'Commit Mirror' : 'Symmetry', active: hasMirror, disabled: !hasMesh },
          { id: 'act:snap', label: 'Grid Snap', sublabel: xrGridSnap ? '25mm ON' : 'Free 6-DOF', active: xrGridSnap },
          { id: 'act:dup', label: 'Duplicate', sublabel: 'Clone Part', disabled: !hasMesh },
          { id: 'act:clear', label: 'New Empty', sublabel: 'Clear Bench', tone: 'danger' },
          { id: 'mode:toggle', label: mode === 'simulate' ? 'To Build' : 'Simulate!', sublabel: 'Run GPU Physics', tone: 'primary', active: mode === 'simulate' }
        ];
      }
    } else if (activeTab === 'mats') {
      const vrMats = [
        ['Fe', 'Iron', 'Ferro Steel'],
        ['Al', 'Aluminum', 'Light Alloy'],
        ['Cu', 'Copper', 'Conductor'],
        ['Ti', 'Titanium', 'Aerospace'],
        ['W', 'Tungsten', '3695K Armor'],
        ['Au', 'Gold', 'Noble Metal'],
        ['SiO2', 'Glass', 'Dielectric'],
        ['H2O', 'Water/Ice', 'Thermal'],
        ['Na', 'Sodium', 'Reactive'],
        ['Li', 'Lithium', 'Fusion/Cell'],
        ['U', 'Uranium', 'Actinide'],
        ['NdFeB', 'Neodymium', 'Strong Magnet']
      ];
      const curBaseMat = selPart ? selPart.material : (selAddMat?.value || 'Fe');
      const curIso = selPart ? (selPart.isotope || null) : (selAddIsotope?.value || null);
      const isoList = listWorkshopIsotopesForMaterial(curBaseMat) || [];
      buttons = vrMats.map(([sym, label, sub]) => ({
        id: `mat:${sym}`,
        label: `${sym} ${label}`,
        sublabel: sub,
        active: curBaseMat === sym
      }));
      // Row 4: Dynamic Gate 1-2 Isotope Picker populated directly from ULG's nuclear catalog for the active element!
      if (isoList.length > 0) {
        const sortedIsos = [...isoList].sort((a, b) => {
          const prio = (x) => {
            const k = String(x.isotope || '');
            if (k === 'U-235' || k === 'Pu-239' || k === 'Li-6' || k === 'Co-60' || k === 'H-2' || k === 'H-3') return 0;
            if (k === 'U-238' || k === 'B-10' || k === 'Fe-56' || k === 'Cu-63') return 1;
            return x.fissile ? 1 : (x.absorber ? 2 : 3);
          };
          return prio(a) - prio(b);
        });
        const isoButtons = sortedIsos.slice(0, 4).map((iso) => {
          const isoKey = typeof iso === 'string' ? iso : (iso.isotope || iso.symbol || String(iso));
          const subTag = typeof iso === 'object' && iso ? (iso.roleHint || iso.detail || `${curBaseMat} Isotope`) : `${curBaseMat} Isotope`;
          return {
            id: `iso:${isoKey}`,
            label: isoKey.slice(0, 14),
            sublabel: curIso === isoKey ? 'Active Isotope' : String(subTag).slice(0, 15),
            tone: 'primary',
            active: curIso === isoKey
          };
        });
        while (isoButtons.length < 4) {
          const extra = [
            { id: 'mat:U-235', label: 'U-235 Fissile', sublabel: 'Reactor Core', active: curIso === 'U-235' },
            { id: 'mat:Co-60', label: 'Co-60 Gamma', sublabel: 'Cherenkov', active: curIso === 'Co-60' },
            { id: 'mat:Li-6', label: 'Li-6 Breeder', sublabel: 'Tritium Fuel', active: curIso === 'Li-6' },
            { id: 'mat:C', label: 'C Graphite', sublabel: 'Moderator', active: curBaseMat === 'C' }
          ][isoButtons.length];
          isoButtons.push(extra);
        }
        buttons.push(...isoButtons);
      } else {
        buttons.push(
          { id: 'mat:U-235', label: 'U-235 Fissile', sublabel: 'Reactor Core', active: curIso === 'U-235' },
          { id: 'mat:Co-60', label: 'Co-60 Gamma', sublabel: 'Cherenkov', active: curIso === 'Co-60' },
          { id: 'mat:Li-6', label: 'Li-6 Breeder', sublabel: 'Tritium Fuel', active: curIso === 'Li-6' },
          { id: 'mat:C', label: 'C Graphite', sublabel: 'Moderator', active: curBaseMat === 'C' }
        );
      }
    } else if (activeTab === 'presets') {
      columns = 4;
      buttons = presets.slice(0, 12).map((pr) => ({
        id: `preset:${pr.id}`,
        label: pr.name.replace(/\s*\(.*\)/, '').slice(0, 17),
        sublabel: `${pr.parts.length} parts`,
        active: assembly.id === pr.id
      }));
    } else {
      const ovLabels = ['Fluid/Temp', 'EM/B-Field', 'Neutrons', 'Flux', 'Solid Only'];
      buttons = [
        { id: 'mode:build', label: 'Build CAD', sublabel: 'Edit Parts', active: mode === 'build' },
        { id: 'mode:sim', label: 'Simulate', sublabel: 'Live GPU', tone: 'primary', active: mode === 'simulate' },
        { id: 'sim:play', label: simPlaying ? 'Pause Sim' : 'Play Sim', sublabel: simPlaying ? 'Running' : 'Paused', active: simPlaying },
        { id: 'sim:reset', label: 'Reset Sim', sublabel: 'Rebuild State' },
        { id: 'tool:1', label: 'Poke / Pull', sublabel: 'Trigger Force', active: xrSimTool === 1 },
        { id: 'tool:2', label: 'Heat Torch', sublabel: '3000K Melt', active: xrSimTool === 2 },
        { id: 'tool:3', label: 'Cryo Freeze', sublabel: '50K Quench', active: xrSimTool === 3 },
        { id: 'ov:cycle', label: 'Field View', sublabel: ovLabels[overlayMode] || 'Solid', active: overlayMode < 4 },
        { id: 'vr:turn', label: `Turn: ${xrController.getTurnMode() === 'snap' ? 'Snap 30°' : 'Smooth'}`, sublabel: 'Right Stick X', active: xrController.getTurnMode() === 'snap' },
        { id: 'vr:recenter', label: 'Recenter', sublabel: 'Reset Tabletop' },
        { id: 'vr:scale1', label: 'Scale 1:1', sublabel: `${xrRig.scale.toFixed(2)}× Scale` },
        { id: 'vr:deploy', label: 'Send to Space', sublabel: 'Universes World', tone: 'primary' }
      ];
    }

    return {
      subtitle,
      statusLine,
      hoverHint,
      footerHint: 'L-Stick: Walk  •  R-Stick: Turn / Height  •  Grip: Drag Table  •  2×Grip: Scale  •  Y: Menu',
      columns,
      buttons
    };
  }

  function handleWorkshopXrPanelClick(clickedId, headInfo) {
    if (!clickedId) return;
    xrController.pulseHaptic('right', 0.45, 20);
    if (clickedId === '__panel_exit__') {
      void xrBridge.exitXr();
      return;
    }
    if (clickedId === '__panel_hide__') {
      xrController.setRadialMenuOpen(false);
      return;
    }
    if (clickedId === 'modal:apply') {
      commitVrModalOp();
      return;
    }
    if (clickedId === 'modal:cancel') {
      cancelVrModalOp();
      return;
    }
    if (clickedId === 'axis:cycle') {
      const order = ['normal', 'x', 'y', 'z'];
      xrAxisLock = order[(order.indexOf(xrAxisLock) + 1) % order.length];
      if (xrModalDrag) {
        const frame = wingsCtrl.getSubSelectionWorldFrame?.() || { normal: [0, 1, 0] };
        const axVis = resolveVrAxisVisual(xrAxisLock, frame.normal);
        xrModalDrag.axisLock = xrAxisLock;
        xrModalDrag.axisDirWorld = axVis.dir;
        xrModalDrag.axisColor = axVis.color;
        applyVrModalValue(xrModalDrag.currentVal);
      }
      return;
    }
    // Auto-commit any live modal preview cleanly before running the next command!
    if (xrModalDrag && clickedId !== 'act:snap') {
      commitVrModalOp({ silent: true });
    }
    if (clickedId.startsWith('add:')) {
      addPrimitive(clickedId.slice(4));
      return;
    }
    if (clickedId === 'sel:grow') {
      const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
      if (p?.customMesh) {
        wingsCtrl.setSubSelection(wingsGrowSelection(p.customMesh, wingsCtrl.getSelectionMode(), wingsCtrl.getSubSelection()));
      }
      return;
    }
    if (clickedId === 'sel:shrink') {
      const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
      if (p?.customMesh) {
        wingsCtrl.setSubSelection(wingsShrinkSelection(p.customMesh, wingsCtrl.getSelectionMode(), wingsCtrl.getSubSelection()));
      }
      return;
    }
    if (clickedId.startsWith('sel:')) {
      setMode('build');
      wingsCtrl.setSelectionMode(clickedId.slice(4));
      return;
    }
    if (clickedId === 'op:extrude') {
      startVrModalOp({
        label: 'Extrude',
        unit: 'm',
        initialVal: 0.08,
        minVal: -0.45,
        maxVal: 0.55,
        snapStep: 0.005,
        sensitivity: 1.15,
        applyFn: (m, s, v, ax) => wingsFaceExtrude(m, s, v, ax)
      });
      return;
    }
    if (clickedId === 'op:inset') {
      startVrModalOp({
        label: 'Inset',
        unit: 'frac',
        initialVal: 0.25,
        minVal: 0.04,
        maxVal: 0.85,
        snapStep: 0.02,
        sensitivity: 1.6,
        applyFn: (m, s, v) => wingsFaceInset(m, s, v, true)
      });
      return;
    }
    if (clickedId === 'op:face-bevel') {
      startVrModalOp({
        label: 'Face Bevel',
        unit: 'm',
        initialVal: 0.025,
        minVal: 0.004,
        maxVal: 0.14,
        snapStep: 0.002,
        sensitivity: 0.35,
        applyFn: (m, s, v) => wingsFaceBevel(m, s, v)
      });
      return;
    }
    if (clickedId === 'op:bridge') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Bridge', (m, s) => wingsFaceBridge(m, s));
      return;
    }
    if (clickedId === 'op:bump') {
      startVrModalOp({
        label: 'Bump',
        unit: 'm',
        initialVal: 0.05,
        minVal: -0.25,
        maxVal: 0.35,
        snapStep: 0.005,
        sensitivity: 1.0,
        applyFn: (m, s, v) => wingsFaceBump(m, s, v)
      });
      return;
    }
    if (clickedId === 'op:intrude') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Intrude', (m, s) => wingsFaceIntrude(m, s.length ? s : [0], 0.04));
      return;
    }
    if (clickedId === 'op:face-flatten') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Flatten', (m, s) => wingsFaceFlatten(m, s.length ? s : [0], 'normal'));
      return;
    }
    if (clickedId === 'op:face-dissolve') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Face Dissolve', (m, s) => wingsFaceDissolve(m, s.length ? s : [0]));
      return;
    }
    if (clickedId === 'op:loop-sel') {
      const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
      if (p?.customMesh) {
        const cur = wingsCtrl.getSubSelection();
        wingsCtrl.setSubSelection(wingsSelectEdgeLoop(p.customMesh, cur));
      }
      return;
    }
    if (clickedId === 'op:ring-sel') {
      const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
      if (p?.customMesh) {
        const cur = wingsCtrl.getSubSelection();
        wingsCtrl.setSubSelection(wingsSelectEdgeRing(p.customMesh, cur));
      }
      return;
    }
    if (clickedId === 'op:loop-cut') {
      startVrModalOp({
        label: 'Loop Cut',
        unit: 'frac',
        initialVal: 0.50,
        minVal: 0.12,
        maxVal: 0.88,
        snapStep: 0.05,
        sensitivity: 1.4,
        applyFn: (m, s, v) => wingsEdgeLoopCut(m, s, v)
      });
      return;
    }
    if (clickedId === 'op:edge-bevel') {
      startVrModalOp({
        label: 'Edge Bevel',
        unit: 'm',
        initialVal: 0.02,
        minVal: 0.003,
        maxVal: 0.12,
        snapStep: 0.002,
        sensitivity: 0.30,
        applyFn: (m, s, v) => wingsEdgeBevel(m, s, Math.max(0.003, v))
      });
      return;
    }
    if (clickedId === 'op:edge-connect') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Edge Connect', (m, s) => wingsEdgeConnect(m, s, 0.5));
      return;
    }
    if (clickedId === 'op:edge-slide') {
      startVrModalOp({
        label: 'Edge Slide',
        unit: 'frac',
        initialVal: 0.15,
        minVal: -0.85,
        maxVal: 0.85,
        snapStep: 0.05,
        sensitivity: 1.8,
        applyFn: (m, s, v) => wingsEdgeSlide(m, s, v)
      });
      return;
    }
    if (clickedId === 'op:circularise') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Circularise', (m, s) => wingsEdgeCircularise(m, s, 1.0));
      return;
    }
    if (clickedId === 'op:hard-edge') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Hard Crease', (m, s) => wingsEdgeSetHardness(m, s, true));
      return;
    }
    if (clickedId === 'op:edge-dissolve') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Edge Dissolve', (m, s) => wingsEdgeDissolve(m, s));
      return;
    }
    if (clickedId === 'op:vert-connect') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Vertex Connect', (m, s) => wingsVertexConnect(m, s));
      return;
    }
    if (clickedId === 'op:vert-bevel') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Vertex Bevel', (m, s) => wingsVertexBevel(m, s.length ? s : [0], 0.025));
      return;
    }
    if (clickedId === 'op:vert-weld') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Vertex Weld', (m, s) => wingsVertexWeld(m, s, 0.05));
      return;
    }
    if (clickedId === 'op:vert-tighten') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Tighten', (m, s) => wingsVertexTighten(m, s, 0.35));
      return;
    }
    if (clickedId === 'op:vert-inflate') {
      startVrModalOp({
        label: 'Inflate',
        unit: 'm',
        initialVal: 0.03,
        minVal: -0.15,
        maxVal: 0.25,
        snapStep: 0.005,
        sensitivity: 0.6,
        applyFn: (m, s, v) => wingsVertexInflate(m, s, v)
      });
      return;
    }
    if (clickedId === 'op:vert-dissolve') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Vertex Dissolve', (m, s) => wingsVertexDissolve(m, s));
      return;
    }
    if (clickedId === 'op:smooth') {
      setMode('build');
      wingsCtrl.runImmediateOp('VR Catmull-Clark', (m) => wingsBodySmoothCatmullClark(m, 1));
      return;
    }
    if (clickedId === 'op:mirror-face') {
      setMode('build');
      const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
      if (p?.customMesh?.virtualMirrorPlane) {
        wingsCtrl.runImmediateOp('VR Freeze Mirror', (m) => wingsBodyFreezeVirtualMirror(m));
        xrPanel.showBanner?.('✓ Mirror Frozen into Watertight Solid!', 'success', 2400);
      } else {
        const curSel = wingsCtrl.getSubSelection();
        wingsCtrl.runImmediateOp('VR Mirror Face', (m) => wingsBodyVirtualMirror(m, curSel.length ? curSel[0] : 'x'));
        xrPanel.showBanner?.('✓ Live Virtual Mirror Symmetry Plane ON', 'success', 2200);
      }
      return;
    }
    if (clickedId === 'op:mirror-x') {
      setMode('build');
      const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
      if (p?.customMesh?.virtualMirrorPlane) {
        wingsCtrl.runImmediateOp('VR Freeze Mirror', (m) => wingsBodyFreezeVirtualMirror(m));
        xrPanel.showBanner?.('✓ Mirror Frozen into Watertight Solid!', 'success', 2400);
      } else {
        wingsCtrl.runImmediateOp('VR Virtual Mirror X', (m) => wingsBodyVirtualMirror(m, 'x'));
        xrPanel.showBanner?.('✓ Live X-Symmetry Mirror Plane ON', 'success', 2200);
      }
      return;
    }
    if (clickedId === 'op:hollow') {
      startVrModalOp({
        label: 'Hollow Shell',
        unit: 'm',
        initialVal: 0.025,
        minVal: 0.008,
        maxVal: 0.08,
        snapStep: 0.005,
        sensitivity: 0.25,
        applyFn: (m, _s, v) => wingsBodyHollow(m, Math.max(0.006, v))
      });
      return;
    }
    if (clickedId === 'mag:cycle') {
      const m = wingsCtrl.cycleMagnetMode?.();
      xrPanel.showBanner?.(
        m?.enabled ? `✓ Magnet Soft-Selection: ${m.profile.toUpperCase()} (r=${Math.round(m.radius * 100)} cm)` : 'Magnet Soft-Selection OFF',
        m?.enabled ? 'success' : 'warn',
        2000
      );
      return;
    }
    if (clickedId === 'mag:rad') {
      const cur = wingsCtrl.getMagnetState?.() || { enabled: false, radius: 0.22, profile: 'dome' };
      const steps = [0.16, 0.26, 0.38, 0.55];
      const nextR = steps.find((r) => r > cur.radius + 0.02) || steps[0];
      wingsCtrl.setMagnetState?.({ enabled: true, radius: nextR });
      xrPanel.showBanner?.(`✓ Magnet Radius: ${Math.round(nextR * 100)} cm`, 'success', 1800);
      return;
    }
    if (clickedId === 'tweak:cycle') {
      const order = ['move', 'move_normal', 'scale', 'relax'];
      xrTweakMode = order[(order.indexOf(xrTweakMode) + 1) % order.length];
      return;
    }
    if (clickedId === 'act:wire') {
      wingsCtrl.setWireframeEnabled(!wingsCtrl.isWireframeEnabled());
      return;
    }
    if (clickedId === 'act:clear') {
      clearAssemblyForVr();
      return;
    }
    if (clickedId === 'act:snap') {
      xrGridSnap = !xrGridSnap;
      return;
    }
    if (clickedId === 'act:dup') {
      btnDupPart?.click();
      return;
    }
    if (clickedId === 'act:del') {
      btnDeletePart?.click();
      return;
    }
    if (clickedId === 'act:undo') {
      wingsCtrl.undo?.();
      xrPanel.showBanner?.('↶ Undo Applied', 'warn', 1600);
      return;
    }
    if (clickedId.startsWith('iso:')) {
      const isoKey = clickedId.slice(4);
      const baseMat = selectedIdx >= 0 && assembly.parts[selectedIdx]
        ? assembly.parts[selectedIdx].material
        : (selAddMat?.value || isoKey.split('-')[0]);
      const normIso = normalizeWorkshopIsotopeForMaterial(baseMat, isoKey);
      if (selAddIsotope && normIso) selAddIsotope.value = normIso;
      if (selectedIdx >= 0 && assembly.parts[selectedIdx]) {
        assembly.parts[selectedIdx].isotope = normIso;
        markAssemblyMutated({ restartIfSim: mode === 'simulate', refreshList: true, refreshInspector: true });
      }
      xrPanel.showBanner?.(`✓ Isotope Assigned: ${normIso || isoKey}`, 'success', 2200);
      return;
    }
    if (clickedId.startsWith('mat:')) {
      const sym = clickedId.slice(4);
      const isIso = sym.includes('-');
      const baseMat = isIso ? sym.split('-')[0] : sym;
      if (selAddMat) selAddMat.value = baseMat;
      const normIso = isIso ? normalizeWorkshopIsotopeForMaterial(baseMat, sym) : null;
      if (selAddIsotope) selAddIsotope.value = normIso || '';
      if (selectedIdx >= 0 && assembly.parts[selectedIdx]) {
        assembly.parts[selectedIdx].material = baseMat;
        assembly.parts[selectedIdx].isotope = normIso;
        markAssemblyMutated({ restartIfSim: mode === 'simulate', refreshList: true, refreshInspector: true });
      }
      xrPanel.showBanner?.(`✓ Material Assigned: ${normIso || baseMat}`, 'success', 2000);
      return;
    }
    if (clickedId.startsWith('preset:')) {
      const pid = clickedId.slice(7);
      const found = presets.find((p) => p.id === pid);
      if (found) {
        cancelVrModalOp();
        wingsCtrl.setSelectionMode('body');
        loadAssembly(found);
      }
      return;
    }
    if (clickedId === 'mode:toggle') {
      setMode(mode === 'simulate' ? 'build' : 'simulate');
      return;
    }
    if (clickedId === 'mode:build') { setMode('build'); return; }
    if (clickedId === 'mode:sim') { setMode('simulate'); return; }
    if (clickedId === 'sim:play') {
      if (mode !== 'simulate') setMode('simulate');
      setSimPlayingUi(!simPlaying);
      return;
    }
    if (clickedId === 'sim:reset') {
      setMode('build');
      setMode('simulate');
      return;
    }
    if (clickedId.startsWith('tool:')) {
      xrSimTool = Number(clickedId.slice(5)) || 1;
      return;
    }
    if (clickedId === 'ov:cycle') {
      overlayMode = (overlayMode + 1) % 5;
      if (selOverlay) selOverlay.value = String(overlayMode);
      return;
    }
    if (clickedId === 'vr:turn') {
      xrController.setTurnMode(xrController.getTurnMode() === 'snap' ? 'smooth' : 'snap');
      return;
    }
    if (clickedId === 'vr:recenter') {
      xrRig.origin = [0, -0.78, 1.85];
      xrRig.yaw = 0;
      xrRig.scale = 1.0;
      xrPanel.recenter(headInfo, xrRig.scale, { centered: false });
      return;
    }
    if (clickedId === 'vr:scale1') {
      xrRig.scale = 1.0;
      return;
    }
    if (clickedId === 'vr:deploy') {
      const res = astroBridge.deployAssemblyToWorld(assembly, { editMachineId: embeddedEditMachineId });
      if (res?.ok) {
        xrPanel.showBanner?.(`✓ Deployed "${assembly.name}" to Space World!`, 'success', 2600);
      } else {
        xrPanel.showBanner?.('Add at least 1 part before deploying!', 'danger', 2200);
      }
    }
  }

  function handleWorkshopXrInput(snap, panelRes, dtSec) {
    // Sync Left Y toggle cleanly with the labeled 3D Spatial VR Tablet
    if (snap.left.secondaryPressed) {
      const nowOpen = xrPanel.toggleOpen(snap.head, xrRig.scale);
      xrController.setRadialMenuOpen(nowOpen);
    }

    // Handle 3D VR Panel clicks first — never pass panel clicks through to gears or sim tools!
    if (panelRes.hoveredChanged) {
      xrController.pulseHaptic('right', 0.16, 8);
    }
    if (panelRes.clickedId) {
      handleWorkshopXrPanelClick(panelRes.clickedId, snap.head);
    }

    // Head-relative Left-Stick walk/strafe around the workbench (natural VR locomotion!)
    if (Math.abs(snap.left.thumbstick[0]) > 0.06 || Math.abs(snap.left.thumbstick[1]) > 0.06) {
      const speed = 1.45 * xrRig.scale * Math.max(0.005, Math.min(0.05, dtSec));
      const fwd = snap.head.forwardFlat;
      const rgt = snap.head.rightFlat;
      // Forward stick is negative Y on WebXR gamepad (-snap.left.thumbstick[1])
      const moveF = -snap.left.thumbstick[1] * speed;
      const moveR = snap.left.thumbstick[0] * speed;
      xrRig.origin[0] += fwd[0] * moveF + rgt[0] * moveR;
      xrRig.origin[2] += fwd[2] * moveF + rgt[2] * moveR;
    }

    // Right Stick X: 30° Comfort Snap-Turn (or Smooth Turn) around headset position!
    if (Math.abs(snap.turnDeltaYawRad) > 1e-5) {
      const hx = snap.head.pos[0], hz = snap.head.pos[2];
      const dx = xrRig.origin[0] - hx, dz = xrRig.origin[2] - hz;
      const c = Math.cos(snap.turnDeltaYawRad), s = Math.sin(snap.turnDeltaYawRad);
      xrRig.origin[0] = hx + dx * c + dz * s;
      xrRig.origin[2] = hz - dx * s + dz * c;
      xrRig.yaw += snap.turnDeltaYawRad;
    }

    // Right Stick Y: Smooth workbench height adjustment
    if (Math.abs(snap.right.thumbstick[1]) > 0.08) {
      const vSpeed = 1.1 * xrRig.scale * Math.max(0.005, Math.min(0.05, dtSec));
      xrRig.origin[1] = Math.max(-2.5, Math.min(2.5, xrRig.origin[1] - snap.right.thumbstick[1] * vSpeed));
    }

    // Left X button: instant zero-look-away Undo in Build mode!
    if (mode === 'build' && snap.left.primaryPressed) {
      if (xrModalDrag) cancelVrModalOp();
      else wingsCtrl.undo?.();
      xrController.pulseHaptic('left', 0.35, 16);
    }

    // World-in-Hand 1-Hand & 2-Hand Grab/Pan/Scale/Rotate (only when not dragging panel or part!)
    xrBimanualRing = null;
    if (!panelRes.panelCapturedInput && !xrGrabDrag && snap.worldGrab.active) {
      xrRig.origin[0] += snap.worldGrab.deltaRigOrigin[0];
      xrRig.origin[1] = Math.max(-2.5, Math.min(2.5, xrRig.origin[1] + snap.worldGrab.deltaRigOrigin[1]));
      xrRig.origin[2] += snap.worldGrab.deltaRigOrigin[2];
      if (snap.worldGrab.mode === 'two-hand') {
        xrRig.scale = Math.max(0.25, Math.min(4.0, xrRig.scale / Math.max(0.5, Math.min(2.0, snap.worldGrab.scaleRatio))));
        xrRig.yaw += snap.worldGrab.deltaYaw;
        if (snap.left.gripPos && snap.right.gripPos) {
          xrBimanualRing = {
            leftPos: [...snap.left.gripPos],
            rightPos: [...snap.right.gripPos]
          };
        }
      }
    }

    // Panel captured the right laser — stop world raycast/grab cleanly!
    xrHoveredPartName = '';
    xrSimToolIndicator = null;
    xrProximitySphere = null;
    if (panelRes.panelCapturedInput) {
      wingsCtrl.setVrTweakVisual?.(null);
      if (xrGrabDrag && !snap.right.triggerDown) xrGrabDrag = null;
      return {
        rightHitDist: panelRes.hit?.dist ?? null,
        rightHitPos: panelRes.hit?.worldPos ?? null,
        rightHitNormal: panelRes.hit?.normal ?? null
      };
    }

    const rHand = snap.right;
    if (!rHand.connected || !rHand.rayOrigin || !rHand.rayDir) {
      wingsCtrl.setVrTweakVisual?.(null);
      return { rightHitDist: null, rightHitPos: null, rightHitNormal: null };
    }
    const ray = { origin: rHand.rayOrigin, dir: rHand.rayDir };
    const partHit = pickPartHitAtRay(ray, assembly.parts);
    if (partHit.index >= 0 && assembly.parts[partHit.index]) {
      const hp = assembly.parts[partHit.index];
      xrHoveredPartName = `${hp.name} (${hp.isotope || hp.material})`;
    }

    if (mode === 'build') {
      // Interactive 6-DOF Wings3D Modal Drag (`wings_drag.erl`): right-hand movement drives live extrusion/bevel/inset!
      if (xrModalDrag) {
        const curH = rHand.gripPos || rHand.rayOrigin;
        const dH = [
          curH[0] - xrModalDrag.startHandPos[0],
          curH[1] - xrModalDrag.startHandPos[1],
          curH[2] - xrModalDrag.startHandPos[2]
        ];
        const ax = xrModalDrag.axisDirWorld;
        const proj = dH[0] * ax[0] + dH[1] * ax[1] + dH[2] * ax[2];
        const sideDelta = (Math.abs(proj) > 1e-4 ? proj : (dH[1] + dH[0] * 0.5));
        applyVrModalValue(xrModalDrag.initialVal + sideDelta * xrModalDrag.sensitivity);
        if (rHand.triggerPressed) {
          commitVrModalOp();
          xrController.pulseHaptic('right', 0.55, 22);
        } else if (rHand.secondaryPressed) {
          cancelVrModalOp();
          xrController.pulseHaptic('right', 0.35, 16);
        }
        return {
          rightHitDist: partHit.index >= 0 ? partHit.dist : null,
          rightHitPos: partHit.point,
          rightHitNormal: null
        };
      }

      const selMode = wingsCtrl.getSelectionMode();
      const proxRad = 0.16 * xrRig.scale;
      let proxHit = null;
      if (selMode !== 'body' && !xrGrabDrag) {
        // Dual-Modality Wings3D + Gravity Sketch Smart Hover:
        // 1) Proximity Grab-Sphere around the right sculpting hand when reaching directly into the mesh
        // 2) Precision laser hover highlight when sculpting at tabletop distance!
        if (rHand.gripPos) {
          proxHit = wingsCtrl.updateHoverSubElementPoint?.(rHand.gripPos, proxRad) || null;
        }
        if (proxHit) {
          xrProximitySphere = { center: [...rHand.gripPos], radius: proxRad * 0.42, active: rHand.triggerDown };
        } else {
          wingsCtrl.updateHoverSubElement?.(ray);
        }
      } else if (selMode === 'body') {
        wingsCtrl.updateHoverSubElement?.(ray);
      }

      if (rHand.triggerPressed) {
        const pickedSub = selMode !== 'body' && (
          (proxHit && rHand.gripPos && wingsCtrl.pickSubElementByPoint?.(rHand.gripPos, proxRad, { shiftKey: rHand.squeezeDown }))
          || wingsCtrl.pickSubElement(ray, { shiftKey: rHand.squeezeDown })
        );
        if (pickedSub && selectedIdx >= 0 && assembly.parts[selectedIdx]?.customMesh) {
          xrController.pulseHaptic('right', 0.42, 18);
          wingsCtrl.pushUndoSnapshot?.(`VR Tweak (${xrTweakMode})`);
          const pt = assembly.parts[selectedIdx];
          const frame = wingsCtrl.getSubSelectionWorldFrame?.() || { center: [...pt.pos], normal: [0, 1, 0], normalLocal: [0, 1, 0] };
          xrGrabDrag = {
            kind: 'sub',
            idx: selectedIdx,
            viaProximity: Boolean(proxHit),
            startPos: [...(rHand.gripPos || rHand.rayOrigin)],
            startCenterWorld: [...frame.center],
            startNormalWorld: [...frame.normal],
            startNormalLocal: [...frame.normalLocal],
            baseMesh: cloneWingsMesh(pt.customMesh),
            baseSel: wingsCtrl.getSubSelection()
          };
        } else if (partHit.index >= 0) {
          selectPartIndex(partHit.index, { multi: false });
          wingsCtrl.onPartSelectionChanged();
          xrController.pulseHaptic('right', 0.45, 22);
          const pt = assembly.parts[partHit.index];
          xrGrabDrag = {
            kind: 'part',
            idx: partHit.index,
            startHandPos: [...(rHand.gripPos || rHand.rayOrigin)],
            startHandQuat: xrQuatNorm(rHand.gripQuat || rHand.rayQuat || [0, 0, 0, 1]),
            startPartPos: [...pt.pos],
            startPartQuat: eulerDegToQuat(pt.rotDeg)
          };
        }
      } else if (rHand.triggerDown && xrGrabDrag) {
        const curH = rHand.gripPos || rHand.rayOrigin;
        if (xrGrabDrag.kind === 'part' && assembly.parts[xrGrabDrag.idx]) {
          const pt = assembly.parts[xrGrabDrag.idx];
          const snapStep = xrGridSnap ? 0.025 : 0;
          const snapVal = (v) => (snapStep > 0 ? Math.round(v / snapStep) * snapStep : v);
          pt.pos = [
            snapVal(Math.max(-12, Math.min(12, xrGrabDrag.startPartPos[0] + (curH[0] - xrGrabDrag.startHandPos[0])))),
            snapVal(Math.max(0.02, Math.min(12, xrGrabDrag.startPartPos[1] + (curH[1] - xrGrabDrag.startHandPos[1])))),
            snapVal(Math.max(-12, Math.min(12, xrGrabDrag.startPartPos[2] + (curH[2] - xrGrabDrag.startHandPos[2]))))
          ];
          wingsCtrl.setVrSnapGuides?.({ pos: [...pt.pos] });
          // True 6-DOF wrist rotation: apply hand orientation delta to grabbed part!
          if (rHand.gripQuat || rHand.rayQuat) {
            const curQ = xrQuatNorm(rHand.gripQuat || rHand.rayQuat);
            const deltaQ = xrQuatNorm(xrQuatMul(curQ, xrQuatInv(xrGrabDrag.startHandQuat)));
            const nextQ = xrQuatNorm(xrQuatMul(deltaQ, xrGrabDrag.startPartQuat));
            const nextDeg = quatToEulerDeg(nextQ);
            pt.rotDeg = xrGridSnap
              ? nextDeg.map((d) => Math.round(d / 15) * 15)
              : nextDeg.map((d) => Number(d.toFixed(1)));
          }
          markAssemblyMutated({ refreshInspector: false });
        } else if (xrGrabDrag.kind === 'sub' && selectedIdx === xrGrabDrag.idx && assembly.parts[selectedIdx]?.customMesh) {
          const dWorld = [curH[0] - xrGrabDrag.startPos[0], curH[1] - xrGrabDrag.startPos[1], curH[2] - xrGrabDrag.startPos[2]];
          const dMag = Math.hypot(dWorld[0], dWorld[1], dWorld[2]);
          if (xrGrabDrag.viaProximity && rHand.gripPos) {
            xrProximitySphere = { center: [...rHand.gripPos], radius: proxRad * 0.45, active: true };
          }
          if (dMag > 0.002) {
            const pt = assembly.parts[selectedIdx];
            const partQ = eulerDegToQuat(pt.rotDeg);
            const invPartQ = [-partQ[0], -partQ[1], -partQ[2], partQ[3]];
            const qx = (q, v) => {
              const tx = 2 * (q[1] * v[2] - q[2] * v[1]);
              const ty = 2 * (q[2] * v[0] - q[0] * v[2]);
              const tz = 2 * (q[0] * v[1] - q[1] * v[0]);
              return [v[0] + q[3] * tx + (q[1] * tz - q[2] * ty), v[1] + q[3] * ty + (q[2] * tx - q[0] * tz), v[2] + q[3] * tz + (q[0] * ty - q[1] * tx)];
            };
            const dLocal = qx(invPartQ, dWorld);
            const activeMagnet = wingsCtrl.getMagnetState?.() || null;
            let res;
            if (xrTweakMode === 'move_normal') {
              const nW = xrGrabDrag.startNormalWorld;
              const proj = dWorld[0] * nW[0] + dWorld[1] * nW[1] + dWorld[2] * nW[2];
              const snappedProj = xrGridSnap ? Math.round(proj / 0.025) * 0.025 : proj;
              res = wingsTransformSelection(xrGrabDrag.baseMesh, {
                mode: selMode,
                selection: xrGrabDrag.baseSel,
                op: 'move',
                axis: 'normal',
                amount: snappedProj,
                magnet: activeMagnet
              });
              wingsCtrl.setVrTweakVisual?.({
                active: true,
                startWorld: xrGrabDrag.startCenterWorld,
                curWorld: [
                  xrGrabDrag.startCenterWorld[0] + nW[0] * snappedProj,
                  xrGrabDrag.startCenterWorld[1] + nW[1] * snappedProj,
                  xrGrabDrag.startCenterWorld[2] + nW[2] * snappedProj
                ]
              });
            } else if (xrTweakMode === 'scale') {
              const sAmt = Math.max(-0.85, Math.min(2.5, (dWorld[0] + dWorld[1]) * 3.2));
              res = wingsTransformSelection(xrGrabDrag.baseMesh, {
                mode: selMode,
                selection: xrGrabDrag.baseSel,
                op: 'scale',
                axis: 'uniform',
                amount: sAmt,
                magnet: activeMagnet
              });
              wingsCtrl.setVrTweakVisual?.({
                active: true,
                startWorld: xrGrabDrag.startCenterWorld,
                curWorld: [xrGrabDrag.startCenterWorld[0] + dWorld[0], xrGrabDrag.startCenterWorld[1] + dWorld[1], xrGrabDrag.startCenterWorld[2] + dWorld[2]]
              });
            } else if (xrTweakMode === 'relax') {
              const amt = Math.max(0.0, Math.min(1.0, dMag * 2.5));
              res = wingsVertexTighten(xrGrabDrag.baseMesh, xrGrabDrag.baseSel, amt);
              wingsCtrl.setVrTweakVisual?.({
                active: true,
                startWorld: xrGrabDrag.startCenterWorld,
                curWorld: [xrGrabDrag.startCenterWorld[0] + dWorld[0], xrGrabDrag.startCenterWorld[1] + dWorld[1], xrGrabDrag.startCenterWorld[2] + dWorld[2]]
              });
            } else {
              const snapD = xrGridSnap ? dLocal.map((v) => Math.round(v / 0.025) * 0.025) : dLocal;
              res = wingsTransformSelection(xrGrabDrag.baseMesh, {
                mode: selMode,
                selection: xrGrabDrag.baseSel,
                op: 'move',
                deltaVec: snapD,
                magnet: activeMagnet
              });
              wingsCtrl.setVrTweakVisual?.({
                active: true,
                startWorld: xrGrabDrag.startCenterWorld,
                curWorld: [xrGrabDrag.startCenterWorld[0] + dWorld[0], xrGrabDrag.startCenterWorld[1] + dWorld[1], xrGrabDrag.startCenterWorld[2] + dWorld[2]]
              });
            }
            if (res?.mesh) {
              pt.customMesh = res.mesh;
              markAssemblyMutated({ refreshInspector: false });
            }
          }
        }
      } else if (rHand.triggerReleased) {
        wingsCtrl.setVrTweakVisual?.(null);
        wingsCtrl.setVrSnapGuides?.(null);
        if (xrGrabDrag?.kind === 'sub') {
          markAssemblyMutated({ refreshInspector: true, refreshList: false });
        }
        xrGrabDrag = null;
      } else {
        wingsCtrl.setVrTweakVisual?.(null);
        wingsCtrl.setVrSnapGuides?.(null);
      }
      // Zero-look-away mode-aware Right A quick-sculpt button; Right B toggles Simulate!
      if (rHand.primaryPressed) {
        if (selMode === 'face') {
          startVrModalOp({
            label: 'Extrude',
            unit: 'm',
            initialVal: 0.06,
            minVal: -0.45,
            maxVal: 0.55,
            snapStep: 0.005,
            sensitivity: 1.15,
            applyFn: (m, s, v, ax) => wingsFaceExtrude(m, s, v, ax)
          });
        } else if (selMode === 'edge') {
          const p = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
          const curSel = wingsCtrl.getSubSelection();
          if (p?.customMesh && curSel.length === 1) {
            wingsCtrl.setSubSelection(wingsSelectEdgeLoop(p.customMesh, curSel));
            xrController.pulseHaptic('right', 0.45, 20);
          } else {
            startVrModalOp({
              label: 'Edge Bevel',
              unit: 'm',
              initialVal: 0.02,
              minVal: 0.003,
              maxVal: 0.12,
              snapStep: 0.002,
              sensitivity: 0.30,
              applyFn: (m, s, v) => wingsEdgeBevel(m, s, Math.max(0.003, v))
            });
          }
        } else if (selMode === 'vertex') {
          startVrModalOp({
            label: 'Vertex Bevel',
            unit: 'm',
            initialVal: 0.025,
            minVal: 0.004,
            maxVal: 0.12,
            snapStep: 0.002,
            sensitivity: 0.30,
            applyFn: (m, s, v) => wingsVertexBevel(m, s, Math.max(0.004, v))
          });
        } else {
          wingsCtrl.runImmediateOp('VR Catmull-Clark', (m) => wingsBodySmoothCatmullClark(m, 1));
          xrController.pulseHaptic('right', 0.55, 24);
        }
      } else if (rHand.secondaryPressed) {
        setMode('simulate');
        xrController.pulseHaptic('right', 0.45, 22);
      }
    } else if (mode === 'simulate' && session) {
      if (rHand.secondaryPressed) {
        setMode('build');
        xrController.pulseHaptic('right', 0.45, 22);
      }
      const aimDist = partHit.index >= 0 ? partHit.dist : 1.5 * xrRig.scale;
      const hitPos = partHit.point || [
        ray.origin[0] + ray.dir[0] * aimDist,
        Math.max(0.05, ray.origin[1] + ray.dir[1] * aimDist),
        ray.origin[2] + ray.dir[2] * aimDist
      ];
      if (rHand.triggerDown) {
        const toolCode = xrSimTool;
        xrSimToolIndicator = { code: toolCode, pos: hitPos };
        session.setInteraction({
          mode: toolCode,
          bodyIdx: -2,
          pos: hitPos,
          strength: toolCode === 2 ? 1.8e6 : (toolCode === 3 ? -1.4e6 : 75),
          radius: 0.48
        });
      } else if (rHand.triggerReleased) {
        session.setInteraction(null);
      }
    }

    return {
      rightHitDist: partHit.index >= 0 ? partHit.dist : null,
      rightHitPos: partHit.point,
      rightHitNormal: null
    };
  }

  function onWorkshopXrFrame(_time, eyeViews, pose, frame, refSpace, xrSession) {
    if (disposed || deviceLost) return;
    const nowMs = performance.now();
    const dtSec = xrLastFrameMs > 0 ? Math.max(1 / 180, Math.min(1 / 20, (nowMs - xrLastFrameMs) * 0.001)) : (1 / 72);
    xrLastFrameMs = nowMs;

    const floorFixY = (eyeViews?.[0]?.refSpaceType === 'local' || eyeViews?.[0]?.refSpaceType === 'viewer') ? 1.55 : 0.0;
    const effRigOrigin = [xrRig.origin[0], xrRig.origin[1] + floorFixY, xrRig.origin[2]];
    const rigQuat = [0, Math.sin(xrRig.yaw * 0.5), 0, Math.cos(xrRig.yaw * 0.5)];
    const snap = xrController.update(frame, refSpace, xrSession, {
      rigOrigin: effRigOrigin,
      rigQuat,
      rigScale: xrRig.scale,
      headPose: pose,
      dtSec,
      nowMs
    });

    const panelRes = xrPanel.update({
      model: buildWorkshopXrPanelModel(),
      head: snap.head,
      leftHand: snap.left,
      rightHand: snap.right,
      rigOrigin: effRigOrigin,
      rigQuat,
      rigScale: xrRig.scale
    });
    const rayFeedback = handleWorkshopXrInput(snap, panelRes, dtSec);
    // Re-read potentially updated rig origin/yaw/scale after locomotion/snap-turn/world-grab
    // and sync controllers, lasers, AND the 3D spatial VR tablet into zero-lag unison!
    const finalRigOrigin = [xrRig.origin[0], xrRig.origin[1] + floorFixY, xrRig.origin[2]];
    const finalRigQuat = [0, Math.sin(xrRig.yaw * 0.5), 0, Math.cos(xrRig.yaw * 0.5)];
    xrController.resyncRig({
      rigOrigin: finalRigOrigin,
      rigQuat: finalRigQuat,
      rigScale: xrRig.scale
    });
    xrPanel.syncWorldPose({
      rigOrigin: finalRigOrigin,
      rigQuat: finalRigQuat,
      rigScale: xrRig.scale,
      head: snap.head,
      leftHand: snap.left
    });

    let finalRightHitDist = rayFeedback.rightHitDist;
    let finalRightHitPos = rayFeedback.rightHitPos;
    let finalRightHitNormal = rayFeedback.rightHitNormal;
    if (panelRes.hit) {
      const syncedPose = xrPanel.getPose();
      const syncedPos = syncedPose ? evaluateSpatialPanelPointAtUv(syncedPose, panelRes.hit.u, panelRes.hit.v) : null;
      if (syncedPos && snap.right.rayOrigin) {
        finalRightHitPos = syncedPos;
        finalRightHitDist = Math.hypot(
          syncedPos[0] - snap.right.rayOrigin[0],
          syncedPos[1] - snap.right.rayOrigin[1],
          syncedPos[2] - snap.right.rayOrigin[2]
        );
        finalRightHitNormal = syncedPose.normal;
      }
    }

    xrActiveOverlay = xrController.buildXrOverlayGeometry({
      rigScale: xrRig.scale,
      rightHitDist: finalRightHitDist,
      rightHitPos: finalRightHitPos,
      rightHitNormal: finalRightHitNormal,
      proximitySphere: xrProximitySphere,
      bimanualRing: xrBimanualRing,
      simToolFx: (mode === 'simulate' && xrSimToolIndicator && snap.right.rayOrigin)
        ? {
          mode: xrSimToolIndicator.code,
          origin: [...snap.right.rayOrigin],
          hitPos: [...xrSimToolIndicator.pos],
          timeSec: nowMs * 0.001
        }
        : null,
      hideRadialWheel: true
    });

    const wingsOv = mode === 'build' ? wingsCtrl.buildOverlayGeometry() : null;
    const activeSubIdx = mode === 'build' && selectedIdx >= 0
      ? compiledPreview.subPrims.findIndex((s) => s.partIndex === selectedIdx)
      : -1;
    // Show the large 3D Body X/Y/Z axis gizmo ONLY in Body mode so Face/Edge/Vertex sculpting is completely unobstructed!
    const gizmoPos = mode === 'build' && wingsCtrl.getSelectionMode() === 'body'
      && selectedIdx >= 0 && selectedIdx < assembly.parts.length
      ? assembly.parts[selectedIdx].pos
      : null;

    for (let i = 0; i < eyeViews.length; i += 1) {
      const ev = eyeViews[i];
      const composed = composeXrRigEyeTransform({
        rigOrigin: finalRigOrigin,
        rigQuat: finalRigQuat,
        rigScale: xrRig.scale,
        xrEyeView: ev,
        reversedZ: false,
        nearOverride: 0.04,
        farOverride: 160.0
      });
      renderer.render({
        camera,
        compiled: compiledPreview,
        session: mode === 'simulate' ? session : null,
        selectedSubIdx: activeSubIdx,
        gizmoPos,
        gizmoHoverAxis: -1,
        toolIndicator: xrSimToolIndicator,
        overlayMode,
        lightTheme: isLightThemeNow(),
        wingsOverlay: wingsOv,
        xrOverlay: xrActiveOverlay,
        xrPanel: xrPanel.isOpen() ? xrPanel : null,
        xrEyeView: {
          ...ev,
          eye: composed.eye,
          vp: composed.vp,
          invVp: composed.invVp
        }
      });
    }

    // Step GPU multiphysics cleanly in XR simulate mode
    if (mode === 'simulate' && session && simPlaying && !gpuBusy && !distillInFlight) {
      const activeSess = session;
      enqueueGpuOp(async () => {
        if (disposed || deviceLost || session !== activeSess) return;
        const fastTrackXr = Boolean(activeSess.compiled?.activePhysics?.neutronics);
        const tel = await activeSess.step(simDtSec, { readTelemetry: fastTrackXr || (telemetryFrameMod++ % 6) === 0 });
        if (tel && session === activeSess) updateTelemetryDom(tel);
      }).catch(() => {});
    }
  }

  btnWorkshopXr?.addEventListener('click', () => {
    void xrBridge.toggleXr(onWorkshopXrFrame);
  }, { signal: sig });

  function addPrimitive(shapeName) {
    flushActiveInspectorEdit();
    if (assembly.parts.length >= MAX_WORKSHOP_SUB_PRIMS) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_SUB_PRIMS} primitives.`);
      return;
    }
    if (countDistinctBodies(assembly.parts) >= MAX_WORKSHOP_BODIES) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_BODIES} rigid bodies (weld parts together to add more).`);
      return;
    }
    const refPart = selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
    const chosenAddMat = selAddMat?.value || '';
    const defaultMat = chosenAddMat || (shapeName === 'Tube' ? 'Fe' : (shapeName === 'Torus' ? 'Cu' : 'Al'));
    const chosenAddIso = chosenAddMat
      ? normalizeWorkshopIsotopeForMaterial(defaultMat, selAddIsotope?.value || null)
      : null;
    const candidateMatCount = countDistinctWorkshopMaterials([
      ...assembly.parts,
      { material: defaultMat, isotope: chosenAddIso }
    ]);
    if (candidateMatCount > MAX_WORKSHOP_MATERIALS) {
      showToast(`Cannot add ${chosenAddIso || defaultMat} ${shapeName}: exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit.`);
      return;
    }
    const wasSim = mode === 'simulate';
    setMode('build');
    const defaultScale = shapeName === 'Tube'
      ? [0.16, 0.14, 0.16]
      : (shapeName === 'Cylinder'
        ? [0.09, 0.24, 0.09]
        : (shapeName === 'Gear'
          ? [0.24, 0.045, 0.24]
          : (shapeName === 'Blade' ? [0.025, 0.16, 0.08] : [0.14, 0.14, 0.14])));
    const pos = refPart
      ? [
        Math.max(-12, Math.min(12, Number((refPart.pos[0] + refPart.scale[0] + defaultScale[0] + 0.04).toFixed(3)))),
        refPart.pos[1],
        refPart.pos[2]
      ]
      : [0, Math.max(defaultScale[1] + 0.02, 0.20), 0];
    const seq = partSeq++;
    const labelMat = chosenAddIso && defaultMat !== chosenAddIso.split('-')[0]
      ? `${defaultMat} (${chosenAddIso})`
      : (chosenAddIso || defaultMat);
    const nextPart = normalizeWorkshopPrimitive({
      id: `part-${seq}-${Date.now().toString(36).slice(-4)}`,
      name: `${labelMat} ${shapeName} ${assembly.parts.length + 1}`,
      shape: shapeName,
      material: defaultMat,
      isotope: chosenAddIso,
      pos,
      scale: defaultScale
    }, assembly.parts.length);
    prevSelectedIdx = selectedIdx;
    assembly.parts.push(nextPart);
    selectedIdx = assembly.parts.length - 1;
    multiSelected.clear();
    multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    closeMobileDrawers();
    showToast(wasSim
      ? `Switched to Build CAD — added ${labelMat} ${shapeName}`
      : `Added ${labelMat} ${shapeName}`);
  }

  // ---- Wire Controls with AbortController signal ----
  btnModeBuild.addEventListener('click', () => setMode('build'), { signal: sig });
  btnModeSim.addEventListener('click', () => setMode('simulate'), { signal: sig });
  btnSimPlay.addEventListener('click', () => {
    if (deviceLost) {
      setSimPlayingUi(false);
      showToast('WebGPU device lost — reload page to simulate.');
      return;
    }
    setSimPlayingUi(!simPlaying);
  }, { signal: sig });

  btnSimStep.addEventListener('click', async () => {
    if (!session || deviceLost || distillInFlight) return;
    setSimPlayingUi(false);
    await enqueueGpuOp(async () => {
      if (disposed || deviceLost || distillInFlight || !session) return;
      const activeSess = session;
      const tel = await activeSess.step(simDtSec, { readTelemetry: true });
      if (!disposed && !deviceLost && session === activeSess) updateTelemetryDom(tel);
    });
  }, { signal: sig });

  rngSimDt?.addEventListener('input', () => {
    setSimDt(sliderPosToDtSec(rngSimDt.value), { syncUrl: false });
  }, { signal: sig });
  rngSimDt?.addEventListener('change', () => {
    setSimDt(sliderPosToDtSec(rngSimDt.value), { syncUrl: true });
  }, { signal: sig });
  dtPresets?.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('button[data-dt-ms]');
    if (!btn) return;
    const ms = Number(btn.getAttribute('data-dt-ms'));
    if (Number.isFinite(ms) && ms > 0) {
      setSimDt(ms * 1e-3, { syncUrl: true });
    }
  }, { signal: sig });

  btnSimReset.addEventListener('click', () => {
    if (!session || deviceLost) return;
    session.reset();
    updateTelemetryDom(session.getTelemetry());
    showToast('Reset simulation state');
  }, { signal: sig });

  btnThemeToggle.addEventListener('click', () => {
    const nextLight = !isLightThemeNow();
    applyRetroThemeTokens(nextLight ? WORKSHOP_LIGHT_THEME : WORKSHOP_DARK_THEME);
    syncThemeMetaAndButtons();
  }, { signal: sig });

  btnMobileParts.addEventListener('click', () => {
    panelRight.classList.remove('mobile-open');
    const nowOpen = panelLeft.classList.toggle('mobile-open');
    syncMobileBackdrop();
    if (nowOpen) btnCloseLeft?.focus?.();
  }, { signal: sig });
  btnMobileInsp.addEventListener('click', () => {
    panelLeft.classList.remove('mobile-open');
    const nowOpen = panelRight.classList.toggle('mobile-open');
    syncMobileBackdrop();
    if (nowOpen) btnCloseRight?.focus?.();
  }, { signal: sig });
  btnCloseLeft?.addEventListener('click', () => closeMobileDrawers({ restoreFocus: true }), { signal: sig });
  btnCloseRight?.addEventListener('click', () => closeMobileDrawers({ restoreFocus: true }), { signal: sig });
  mobileBackdrop?.addEventListener('click', () => closeMobileDrawers({ restoreFocus: true }), { signal: sig });

  selPreset?.addEventListener('change', () => {
    const found = presets.find((p) => p.id === selPreset.value);
    if (found) {
      syncPresetLinksUi(found.id);
      if (presetDesc) presetDesc.textContent = found.description || '';
    }
  }, { signal: sig });

  btnLoadPreset.addEventListener('click', () => {
    const found = presets.find((p) => p.id === selPreset.value) || presets[0];
    loadAssembly(found);
    showToast(`Loaded "${found.name}"`);
  }, { signal: sig });

  btnCopyPresetLink?.addEventListener('click', async () => {
    const targetPresetId = presets.some((p) => p.id === selPreset?.value)
      ? selPreset.value
      : (presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0]?.id);
    const shareUrl = buildWorkshopPresetUrl(window.location.href, {
      presetId: targetPresetId,
      empty: false,
      sim: mode === 'simulate',
      dtSec: simDtSec
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast(`Copied link: ?preset=${targetPresetId}${mode === 'simulate' ? '&sim=true' : ''}`);
      } else {
        showToast(shareUrl, 4000);
      }
    } catch {
      showToast(shareUrl, 4000);
    }
  }, { signal: sig });

  window.addEventListener('popstate', () => {
    const nextOpts = parseWorkshopUrlOptions(window.location.search, window.location.hash, presets, 'electric-motor-cart');
    const prevSuppress = suppressUrlSync;
    suppressUrlSync = true;
    try {
      if (nextOpts.startEmpty) {
        loadAssembly({
          id: 'empty-workbench',
          name: 'Empty Workbench',
          description: 'Build from pure material primitives.',
          environment: 'earth_lab',
          parts: []
        });
      } else if (nextOpts.resolvedPreset && nextOpts.resolvedPreset.id !== assembly.id) {
        loadAssembly(nextOpts.resolvedPreset);
      }
      if (nextOpts.autoStartSim && assembly.parts.length > 0 && mode !== 'simulate') {
        setMode('simulate');
      } else if (!nextOpts.autoStartSim && mode === 'simulate') {
        setMode('build');
      }
    } finally {
      suppressUrlSync = prevSuppress;
    }
    syncPresetLinksUi();
  }, { signal: sig });

  btnEmptyCanvas.addEventListener('click', () => {
    loadAssembly({
      id: `custom-${Date.now().toString(36)}`,
      name: 'Custom Machine',
      description: 'Built from scratch out of pure ULG Gate 1–2 material primitives.',
      environment: 'earth_lab',
      parts: []
    });
    showToast('Cleared workbench (0 parts) — add primitives to start building!');
  }, { signal: sig });

  for (const btn of document.querySelectorAll('[data-add-shape]')) {
    btn.addEventListener('click', () => addPrimitive(btn.getAttribute('data-add-shape')), { signal: sig });
  }

  btnSnapConcentric.addEventListener('click', () => {
    flushActiveInspectorEdit();
    if (selectedIdx < 0 || prevSelectedIdx < 0 || prevSelectedIdx === selectedIdx || prevSelectedIdx >= assembly.parts.length) {
      showToast('Select a second part after a Tube/reference part to align concentrically.');
      return;
    }
    const target = assembly.parts[prevSelectedIdx];
    const cur = assembly.parts[selectedIdx];
    cur.pos = [...target.pos];
    cur.rotDeg = [...target.rotDeg];
    markAssemblyMutated({ restartIfSim: true, refreshInspector: true });
    showToast(`Aligned "${cur.name}" concentrically with "${target.name}"`);
  }, { signal: sig });

  btnSnapFlush.addEventListener('click', () => {
    flushActiveInspectorEdit();
    if (selectedIdx < 0 || prevSelectedIdx < 0 || prevSelectedIdx === selectedIdx || prevSelectedIdx >= assembly.parts.length) {
      showToast('Select a second part after a reference part to snap flush.');
      return;
    }
    const target = assembly.parts[prevSelectedIdx];
    const cur = assembly.parts[selectedIdx];
    const nextX = Math.max(-12, Math.min(12, Number((target.pos[0] + target.scale[0] + cur.scale[0]).toFixed(3))));
    cur.pos = [nextX, target.pos[1], target.pos[2]];
    markAssemblyMutated({ restartIfSim: true, refreshInspector: true });
    showToast(`Snapped "${cur.name}" flush against "${target.name}" (+X)`);
  }, { signal: sig });

  btnWeldSelected.addEventListener('click', () => {
    flushActiveInspectorEdit();
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length);
    if (idxs.length < 2) {
      showToast('Shift-click at least 2 parts in the Parts list to weld them into one rigid body.');
      return;
    }
    const grpId = `w${partSeq++}-${Date.now().toString(36).slice(-3)}`;
    const candidateSubset = idxs.map((i) => ({ ...assembly.parts[i], weldGroupId: grpId }));
    const check = partitionPhysicalWeldGroups(candidateSubset);
    if (check.groups.length > 1) {
      showToast(`Cannot weld: ${check.groups.length} disconnected pieces do not physically touch (move together or add a bracket).`, 3600);
      return;
    }
    for (const i of idxs) assembly.parts[i].weldGroupId = grpId;
    markAssemblyMutated({ restartIfSim: true, refreshList: true, refreshInspector: true });
    showToast(`Welded ${idxs.length} touching primitives into solid group "${grpId}"`);
  }, { signal: sig });

  btnUnweldSelected.addEventListener('click', () => {
    flushActiveInspectorEdit();
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length);
    if (!idxs.length && selectedIdx >= 0) idxs.push(selectedIdx);
    if (!idxs.length) return;
    const candidateParts = assembly.parts.map((p, idx) => (idxs.includes(idx) ? { ...p, weldGroupId: null } : p));
    if (countDistinctBodies(candidateParts) > MAX_WORKSHOP_BODIES) {
      showToast(`Cannot unweld: exceeds ${MAX_WORKSHOP_BODIES} rigid body limit.`);
      return;
    }
    for (const i of idxs) assembly.parts[i].weldGroupId = null;
    markAssemblyMutated({ restartIfSim: true, refreshList: true, refreshInspector: true });
    showToast('Unwelded selected primitive(s)');
  }, { signal: sig });

  btnDupPart.addEventListener('click', () => {
    flushActiveInspectorEdit();
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) return;
    if (assembly.parts.length >= MAX_WORKSHOP_SUB_PRIMS) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_SUB_PRIMS} primitives.`);
      return;
    }
    const src = assembly.parts[selectedIdx];
    if (!src.weldGroupId && countDistinctBodies(assembly.parts) >= MAX_WORKSHOP_BODIES) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_BODIES} rigid bodies.`);
      return;
    }
    const wasSim = mode === 'simulate';
    setMode('build');
    const seq = partSeq++;
    const copy = normalizeWorkshopPrimitive({
      ...src,
      id: `part-${seq}-${Date.now().toString(36).slice(-4)}`,
      name: `${src.name} Copy`,
      pos: [Math.max(-12, Math.min(12, src.pos[0] + src.scale[0] * 2 + 0.04)), src.pos[1], src.pos[2]]
    }, assembly.parts.length);
    prevSelectedIdx = selectedIdx;
    assembly.parts.push(copy);
    selectedIdx = assembly.parts.length - 1;
    multiSelected.clear();
    multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    showToast(wasSim
      ? `Switched to Build CAD — duplicated "${src.name}"`
      : `Duplicated "${src.name}"`);
  }, { signal: sig });

  btnDelPart.addEventListener('click', () => {
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) return;
    const delName = assembly.parts[selectedIdx].name;
    const wasSim = mode === 'simulate';
    inspectorDirty = false;
    setMode('build');
    assembly.parts.splice(selectedIdx, 1);
    selectedIdx = Math.min(selectedIdx, assembly.parts.length - 1);
    prevSelectedIdx = selectedIdx > 0 ? selectedIdx - 1 : -1;
    multiSelected.clear();
    if (selectedIdx >= 0) multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    showToast(wasSim
      ? `Switched to Build CAD — deleted "${delName}"`
      : `Deleted "${delName}"`);
  }, { signal: sig });

  selAddMat?.addEventListener('change', () => {
    populateIsotopeSelect(selAddIsotope, selAddMat.value, selAddIsotope?.value || null);
  }, { signal: sig });

  // Inspector commit handlers (track dirty on `input`, commit on `change`)
  const inspectorControls = [
    inpPartName, selPartShape, selPartMat, selPartIsotope, chkPartStatic, inpPartWeld,
    inpPx, inpPy, inpPz, inpSx, inpSy, inpSz, inpRx, inpRy, inpRz,
    inpInner, inpTeeth, inpTemp, inpWz, inpMx, inpMy, inpMz, inpCoil, selCavity
  ].filter(Boolean);
  for (const ctrl of inspectorControls) {
    ctrl.addEventListener('input', () => { inspectorDirty = true; }, { signal: sig });
    ctrl.addEventListener('change', () => applyInspectorToSelected(), { signal: sig });
  }

  selEnv.addEventListener('change', () => {
    flushActiveInspectorEdit();
    assembly.environment = selEnv.value;
    markAssemblyMutated({ restartIfSim: true, refreshInspector: false });
  }, { signal: sig });

  selOverlay.addEventListener('change', () => {
    overlayMode = Math.max(0, Math.min(4, Math.trunc(Number(selOverlay.value) || 0)));
  }, { signal: sig });

  for (const btn of document.querySelectorAll('[data-tool]')) {
    btn.addEventListener('click', () => {
      clearDrag();
      activeTool = btn.getAttribute('data-tool') || 'orbit';
      for (const b of document.querySelectorAll('[data-tool]')) {
        const isOn = b === btn;
        b.classList.toggle('active', isOn);
        b.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      }
      updateCanvasCursor();
    }, { signal: sig });
  }

  btnSaveTpl.addEventListener('click', () => {
    flushActiveInspectorEdit();
    const title = inpTplName.value.trim() || assembly.name || 'Saved Assembly';
    const tplId = `tpl-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${partSeq++}-${Date.now().toString(36).slice(-4)}`;
    const snapshot = { ...assembly, id: tplId, name: title };
    const { templates, persisted } = saveTemplateToStorageWithStatus(snapshot, undefined, savedTemplates);
    savedTemplates = templates;
    renderTemplateList();
    showToast(persisted
      ? `Saved template "${title}" (${assembly.parts.length} parts)`
      : `Saved "${title}" in session only (browser storage unavailable or full)`);
  }, { signal: sig });

  btnDistillEshkol.addEventListener('click', async () => {
    flushActiveInspectorEdit();
    if (distillInFlight || deviceLost || disposed || assembly.parts.length === 0) return;
    distillInFlight = true;
    btnDistillEshkol.disabled = true;
    const reqEpoch = assemblyEpoch;
    const asmSnapshot = normalizeWorkshopAssembly(assembly);
    const distillAbort = new AbortController();
    activeDistillAbort = distillAbort;
    showToast('Running first-principles GPU sweep -> Eshkol Chebyshev distillation...', 4000);
    try {
      await enqueueGpuOp(async () => {
        if (disposed || deviceLost || distillAbort.signal.aborted) return;
        const closure = await distillWorkshopAssemblyClosureWebGpu(device, asmSnapshot, {
          axisName: 'temperatureK',
          axisUnit: 'K',
          range: [300, 900],
          sampleCount: 5,
          stepsPerSample: 6,
          degree: 4,
          signal: distillAbort.signal
        });
        if (!disposed && !deviceLost && assemblyEpoch === reqEpoch) {
          assembly.eshkolClosure = closure;
          recompilePreview();
          const errPct = (closure.maxRelError * 100).toFixed(2);
          showToast(closure.certifiedWithinTolerance === true
            ? `Distilled Eshkol closure: ${closure.observable}(T) · err ${errPct}%`
            : `WARN: Eshkol fit UNCERTIFIED (err ${errPct}% > 25%) — fail-closed to GPU PDEs`);
        } else if (!disposed && !deviceLost) {
          showToast('Assembly changed during distillation — discarded stale closure.');
        }
      });
    } catch (err) {
      if (!disposed && !deviceLost && err?.name !== 'AbortError') {
        showToast(`Distillation error: ${err?.message || err}`);
      }
    } finally {
      if (activeDistillAbort === distillAbort) activeDistillAbort = null;
      distillInFlight = false;
      btnDistillEshkol.disabled = false;
    }
  }, { signal: sig });

  btnExportJson.addEventListener('click', () => {
    flushActiveInspectorEdit();
    lastJsonTrigger = btnExportJson;
    txtJsonIo.value = serializeWorkshopAssemblyJson(assembly);
    txtJsonIo.readOnly = true;
    btnApplyImport?.classList.add('hidden');
    jsonIoBox?.classList.remove('hidden');
    txtJsonIo.focus();
    txtJsonIo.select();
    showToast('Exported assembly JSON below');
  }, { signal: sig });

  btnImportJson.addEventListener('click', () => {
    lastJsonTrigger = btnImportJson;
    txtJsonIo.value = '';
    txtJsonIo.readOnly = false;
    btnApplyImport?.classList.remove('hidden');
    jsonIoBox?.classList.remove('hidden');
    txtJsonIo.focus();
    showToast('Paste JSON into box and click Apply Import');
  }, { signal: sig });

  btnApplyImport?.addEventListener('click', () => {
    try {
      const imported = parseWorkshopAssemblyJson(txtJsonIo.value);
      loadAssembly(imported);
      closeJsonIoBox({ restoreFocus: true });
      showToast(`Imported "${imported.name}" (${imported.parts.length} parts)`);
    } catch (err) {
      showToast(`Import failed: ${err?.message || err}`);
    }
  }, { signal: sig });

  btnCloseJson?.addEventListener('click', () => {
    closeJsonIoBox({ restoreFocus: true });
  }, { signal: sig });

  // ---- Canvas Pointer Interaction (Orbit, 3D Gizmo Drag, Ray Pick, Grab/Torch/Cryo!) ----
  function canvasNdc(ev) {
    const r = canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    const y = 1 - ((ev.clientY - r.top) / Math.max(1, r.height)) * 2;
    return { ndcX: x, ndcY: y, aspect: Math.max(0.2, r.width / Math.max(1, r.height)) };
  }

  // Scale Torch/Cryo thermal flux to local body heat capacity (capped by lightest body in beam so small parts never spike!)
  function computeToolInteractionStrength(sess, toolCode, bodyIdx, hitPos) {
    if (toolCode === 1) return 65;
    const bodies = sess?.compiled?.bodies || [];
    const mats = sess?.compiled?.materialBank?.materials || [];
    const liveBodies = sess?.getTelemetry?.()?.bodies || [];
    const bodyCap = (b) => {
      if (!b) return 1200;
      const mat = mats[b.primaryMatIdx];
      const cp = Math.max(120, Number(mat?.heatCapacityJKgK) || 450);
      const mKg = Math.max(0.05, Number(b.initMass) || Number(b.mass) || 1.0);
      return Math.max(50, mKg * cp);
    };
    let effCapJK = bodyIdx >= 0 && bodies[bodyIdx] ? bodyCap(bodies[bodyIdx]) : (bodies[0] ? bodyCap(bodies[0]) : 1200);
    if (Array.isArray(hitPos)) {
      for (const lb of liveBodies) {
        const d = Math.hypot(lb.pos[0] - hitPos[0], lb.pos[1] - hitPos[1], lb.pos[2] - hitPos[2]);
        if (d < 0.45 && bodies[lb.bodyIdx]) {
          effCapJK = Math.min(effCapJK, bodyCap(bodies[lb.bodyIdx]));
        }
      }
    }
    const targetRateKS = toolCode === 2 ? 480 : 420;
    return Math.max(45_000, Math.min(8.0e7, effCapJK * targetRateKS));
  }

  const activeTouchPointers = new Map();
  let pinchState = null;
  let lastTouchPinchDist = 0;
  let lastTouchMidX = 0;
  let lastTouchMidY = 0;
  let lastGestureScale = 1.0;

  function applyWorkshopScreenPan(dxPx, dyPx) {
    if (!Number.isFinite(dxPx) || !Number.isFinite(dyPx)) return;
    sanitizeWorkshopCamera();
    // Canonical ULG targetOrbitControls screen-space pan (matches Organic/Life/Locomotive/Nuclear/Dynamics/Studio!)
    const cp = Math.cos(camera.pitch);
    const sp = Math.sin(camera.pitch);
    const sy = Math.sin(camera.yaw);
    const cy = Math.cos(camera.yaw);
    const rx = cy;
    const rz = -sy;
    const ux = -sp * sy;
    const uy = cp;
    const uz = -sp * cy;
    const scale = camera.distance * 0.0016;
    camera.target[0] += (-dxPx * rx + dyPx * ux) * scale;
    camera.target[1] = Math.max(0.05, camera.target[1] + (dyPx * uy) * scale);
    camera.target[2] += (-dxPx * rz + dyPx * uz) * scale;
    sanitizeWorkshopCamera();
  }

  function applyWorkshopZoomFactor(factor) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    sanitizeWorkshopCamera();
    camera.distance = clampWorkshopCameraDistance(camera.distance * factor, getDynamicCameraMaxDist());
  }

  btnCamZoomIn?.addEventListener('click', () => applyWorkshopZoomFactor(1 / 1.24), { signal: sig });
  btnCamZoomOut?.addEventListener('click', () => applyWorkshopZoomFactor(1.24), { signal: sig });
  btnCamFrame?.addEventListener('click', () => frameCameraToAssembly(), { signal: sig });

  // Suppress mobile browser page pinch-zoom AND provide zero-double-count TouchEvent 2-finger pinch+pan fallback
  // (matches targetOrbitControls.js so Android Chrome & iOS Safari NEVER hijack 2-finger pinch zoom-out!).
  canvas.addEventListener('touchstart', (ev) => {
    if (ev.touches && ev.touches.length >= 2) {
      ev.preventDefault();
      clearDrag({ releaseCapture: false });
      const a = ev.touches[0];
      const b = ev.touches[1];
      lastTouchPinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      lastTouchMidX = 0.5 * (a.clientX + b.clientX);
      lastTouchMidY = 0.5 * (a.clientY + b.clientY);
    }
  }, { passive: false, signal: sig });
  canvas.addEventListener('touchmove', (ev) => {
    if (ev.touches && ev.touches.length >= 2) {
      ev.preventDefault();
      if (activeTouchPointers.size < 2) {
        const a = ev.touches[0];
        const b = ev.touches[1];
        const distNow = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        const midX = 0.5 * (a.clientX + b.clientX);
        const midY = 0.5 * (a.clientY + b.clientY);
        if (lastTouchPinchDist > 4 && distNow > 4) {
          const ratio = Math.max(0.72, Math.min(1.38, lastTouchPinchDist / distNow));
          applyWorkshopZoomFactor(ratio);
          applyWorkshopScreenPan(midX - lastTouchMidX, midY - lastTouchMidY);
        }
        lastTouchPinchDist = distNow;
        lastTouchMidX = midX;
        lastTouchMidY = midY;
      }
    } else if (activeTouchPointers.size > 0 || dragState) {
      ev.preventDefault();
    }
  }, { passive: false, signal: sig });
  const onTouchEndOrCancel = (ev) => {
    if (!ev.touches || ev.touches.length < 2) {
      lastTouchPinchDist = 0;
    }
    if (!ev.touches || ev.touches.length === 0) {
      activeTouchPointers.clear();
      pinchState = null;
      if (dragState?.pointerType === 'touch') {
        clearDrag({ releaseCapture: false });
      }
    }
  };
  canvas.addEventListener('touchend', onTouchEndOrCancel, { passive: true, signal: sig });
  canvas.addEventListener('touchcancel', onTouchEndOrCancel, { passive: true, signal: sig });

  // Safari macOS/iOS native pinch gesture support
  canvas.addEventListener('gesturestart', (ev) => {
    ev.preventDefault();
    lastGestureScale = Number(ev.scale) || 1.0;
  }, { passive: false, signal: sig });
  canvas.addEventListener('gesturechange', (ev) => {
    ev.preventDefault();
    const nextScale = Number(ev.scale) || 1.0;
    if (activeTouchPointers.size < 2 && nextScale > 0.05 && lastGestureScale > 0.05) {
      applyWorkshopZoomFactor(Math.max(0.72, Math.min(1.38, lastGestureScale / nextScale)));
    }
    lastGestureScale = nextScale;
  }, { passive: false, signal: sig });

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'touch') {
      activeTouchPointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (activeTouchPointers.size >= 2) {
        const pts = [...activeTouchPointers.values()];
        clearDrag({ releaseCapture: false });
        pinchState = {
          lastSpan: Math.max(8, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
          lastMidX: 0.5 * (pts[0].x + pts[1].x),
          lastMidY: 0.5 * (pts[0].y + pts[1].y)
        };
        return;
      }
    }
    if (dragState && dragState.pointerId !== ev.pointerId) return;
    // Commit any active inspector edit BEFORE changing selection!
    flushActiveInspectorEdit();
    if (document.activeElement && typeof document.activeElement.blur === 'function' && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    // Live Wings3D modal op: LMB confirms, RMB cancels!
    if (mode === 'build' && wingsCtrl.isModalActive()) {
      if (ev.button === 0) wingsCtrl.commitModalOp();
      else if (ev.button === 2) wingsCtrl.cancelModalOp();
      return;
    }
    wingsCtrl.hideContextMenu();
    if (ev.pointerType !== 'touch') {
      try { canvas.setPointerCapture(ev.pointerId); } catch {}
    }
    const { ndcX, ndcY, aspect } = canvasNdc(ev);
    const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);

    if (mode === 'build' && ev.button === 0 && !ev.altKey) {
      // 1. Sub-element picking & Tweak direct-drag when in Face/Edge/Vertex Wings3D mode!
      if (wingsCtrl.getSelectionMode() !== 'body') {
        const hitSub = wingsCtrl.pickSubElement(ray, { shiftKey: ev.shiftKey });
        if (hitSub) {
          if (wingsCtrl.isTweakEnabled() && selectedIdx >= 0 && assembly.parts[selectedIdx]?.customMesh) {
            wingsCtrl.pushUndoSnapshot('Tweak');
            dragState = {
              pointerId: ev.pointerId,
              pointerType: ev.pointerType || 'mouse',
              kind: 'tweak',
              startX: ev.clientX,
              startY: ev.clientY,
              lastX: ev.clientX,
              lastY: ev.clientY
            };
          }
          return;
        }
      }
      // 2. Check 3D Gizmo axis hit on selected part (Move / Rotate / Scale!)
      if (selectedIdx >= 0 && selectedIdx < assembly.parts.length) {
        const selPart = assembly.parts[selectedIdx];
        const axis = pickGizmoAxis(ray, selPart.pos);
        if (axis !== null) {
          wingsCtrl.pushUndoSnapshot(`${wingsCtrl.getGizmoMode()} gizmo`);
          const startProj = projectRayOntoAxis(ray, selPart.pos, axis);
          dragState = {
            pointerId: ev.pointerId,
            pointerType: ev.pointerType || 'mouse',
            kind: 'gizmo',
            gizmoMode: wingsCtrl.getGizmoMode(),
            axis,
            partIdx: selectedIdx,
            startPos: [...selPart.pos],
            startRot: [...selPart.rotDeg],
            startScale: [...selPart.scale],
            startX: ev.clientX,
            startProj
          };
          return;
        }
      }
      // 3. Ray-pick part (exact CustomMesh + hollow-bore analytical Tube picking!)
      const hitIdx = pickPartAtRay(ray, assembly.parts);
      if (hitIdx >= 0) {
        const changed = hitIdx !== selectedIdx;
        selectPartIndex(hitIdx, { multi: false });
        if (changed) wingsCtrl.onPartSelectionChanged();
        dragState = {
          pointerId: ev.pointerId,
          pointerType: ev.pointerType || 'mouse',
          kind: 'orbit',
          wasRmb: false,
          movedPx: 0,
          startX: ev.clientX,
          startY: ev.clientY,
          lastX: ev.clientX,
          lastY: ev.clientY,
          startYaw: camera.yaw,
          startPitch: camera.pitch,
          startTarget: [...camera.target]
        };
        return;
      }
    }

    if (mode === 'simulate' && session && activeTool !== 'orbit' && ev.button === 0) {
      const tel = session.getTelemetry();
      let bestBi = -1;
      let bestT = Infinity;
      for (const b of tel.bodies || []) {
        const compiledBody = session.compiled.bodies[b.bodyIdx];
        const r = Math.max(0.18, compiledBody?.boundR || 0.25);
        const oc = [ray.origin[0] - b.pos[0], ray.origin[1] - b.pos[1], ray.origin[2] - b.pos[2]];
        const bDot = oc[0] * ray.dir[0] + oc[1] * ray.dir[1] + oc[2] * ray.dir[2];
        const cDot = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - r * r;
        const disc = bDot * bDot - cDot;
        if (disc >= 0) {
          const t = -bDot - Math.sqrt(disc);
          if (t > 0.05 && t < bestT) { bestT = t; bestBi = b.bodyIdx; }
        }
      }
      const distT = Number.isFinite(bestT) ? bestT : camera.distance;
      const hitPos = [ray.origin[0] + ray.dir[0] * distT, Math.max(0.05, ray.origin[1] + ray.dir[1] * distT), ray.origin[2] + ray.dir[2] * distT];
      if (bestBi < 0 && Array.isArray(tel.bodies) && tel.bodies.length > 0) {
        let nearDist = 0.72;
        for (const b of tel.bodies) {
          const d = Math.hypot(b.pos[0] - hitPos[0], b.pos[1] - hitPos[1], b.pos[2] - hitPos[2]);
          if (d < nearDist) { nearDist = d; bestBi = b.bodyIdx; }
        }
      }
      const toolCode = activeTool === 'grab' ? 1 : (activeTool === 'heat' ? 2 : 3);
      const strength = computeToolInteractionStrength(session, toolCode, bestBi, hitPos);
      session.setInteraction({
        mode: toolCode,
        bodyIdx: bestBi,
        pos: hitPos,
        strength,
        radius: 0.42
      });
      dragState = { pointerId: ev.pointerId, pointerType: ev.pointerType || 'mouse', kind: 'interact', bodyIdx: bestBi, distT, toolCode, strength, pos: hitPos };
      updateCanvasCursor();
      return;
    }

    dragState = {
      pointerId: ev.pointerId,
      pointerType: ev.pointerType || 'mouse',
      kind: ev.button === 2 || ev.button === 1 || ev.shiftKey ? 'pan' : 'orbit',
      wasRmb: ev.button === 2,
      movedPx: 0,
      startX: ev.clientX,
      startY: ev.clientY,
      lastX: ev.clientX,
      lastY: ev.clientY,
      startYaw: camera.yaw,
      startPitch: camera.pitch,
      startTarget: [...camera.target]
    };
    updateCanvasCursor();
  }, { signal: sig });

  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch' && activeTouchPointers.has(ev.pointerId)) {
      activeTouchPointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (activeTouchPointers.size >= 2) {
        const pts = [...activeTouchPointers.values()];
        const span = Math.max(8, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        const midX = 0.5 * (pts[0].x + pts[1].x);
        const midY = 0.5 * (pts[0].y + pts[1].y);
        if (pinchState && pinchState.lastSpan > 4) {
          const ratio = Math.max(0.72, Math.min(1.38, pinchState.lastSpan / span));
          applyWorkshopZoomFactor(ratio);
          applyWorkshopScreenPan(midX - pinchState.lastMidX, midY - pinchState.lastMidY);
        }
        pinchState = { lastSpan: span, lastMidX: midX, lastMidY: midY };
        return;
      }
    }
    if (mode === 'build' && wingsCtrl.isModalActive()) {
      wingsCtrl.handleModalPointerMove(ev.clientX, ev.clientY);
      return;
    }
    if (!dragState) {
      if (mode === 'build' && selectedIdx >= 0 && selectedIdx < assembly.parts.length) {
        const { ndcX, ndcY, aspect } = canvasNdc(ev);
        const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);
        wingsCtrl.updateHoverSubElement(ray);
        const ax = pickGizmoAxis(ray, assembly.parts[selectedIdx].pos);
        const nextHover = ax === null ? -1 : ax;
        if (nextHover !== gizmoHoverAxis) {
          gizmoHoverAxis = nextHover;
          updateCanvasCursor();
        }
      } else if (gizmoHoverAxis !== -1) {
        gizmoHoverAxis = -1;
        updateCanvasCursor();
      }
      return;
    }
    if (ev.pointerId !== dragState.pointerId) return;
    if (dragState.wasRmb) {
      dragState.movedPx = Math.max(dragState.movedPx || 0, Math.hypot(ev.clientX - dragState.startX, ev.clientY - dragState.startY));
    }
    if (dragState.kind === 'tweak') {
      const part = assembly.parts[selectedIdx];
      if (part?.customMesh) {
        const scale = 0.0022 * camera.distance;
        const dx = (ev.clientX - dragState.lastX) * scale;
        const dy = -(ev.clientY - dragState.lastY) * scale;
        dragState.lastX = ev.clientX;
        dragState.lastY = ev.clientY;
        const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
        const res = wingsTransformSelection(part.customMesh, {
          mode: wingsCtrl.getSelectionMode(),
          selection: wingsCtrl.getSubSelection(),
          op: 'move',
          deltaVec: [dx * cy, dy, -dx * sy],
          magnet: wingsCtrl.isMagnetEnabled() ? { enabled: true, radius: 0.22, profile: 'bell' } : null
        });
        part.customMesh = res.mesh;
        markAssemblyMutated({ refreshInspector: false });
      }
    } else if (dragState.kind === 'orbit') {
      const prevX = Number.isFinite(dragState.lastX) ? dragState.lastX : dragState.startX;
      const prevY = Number.isFinite(dragState.lastY) ? dragState.lastY : dragState.startY;
      const dx = ev.clientX - prevX;
      const dy = ev.clientY - prevY;
      dragState.lastX = ev.clientX;
      dragState.lastY = ev.clientY;
      if (Number.isFinite(dx) && Number.isFinite(dy)) {
        sanitizeWorkshopCamera();
        const sens = dragState.pointerType === 'touch' ? 0.0068 * 1.25 : 0.0068;
        camera.yaw -= dx * sens;
        camera.pitch = Math.max(0.06, Math.min(1.48, camera.pitch + dy * sens));
        sanitizeWorkshopCamera();
      }
    } else if (dragState.kind === 'pan') {
      const prevX = Number.isFinite(dragState.lastX) ? dragState.lastX : dragState.startX;
      const prevY = Number.isFinite(dragState.lastY) ? dragState.lastY : dragState.startY;
      const dx = ev.clientX - prevX;
      const dy = ev.clientY - prevY;
      dragState.lastX = ev.clientX;
      dragState.lastY = ev.clientY;
      applyWorkshopScreenPan(dx, dy);
    } else if (dragState.kind === 'gizmo') {
      const { ndcX, ndcY, aspect } = canvasNdc(ev);
      const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);
      const pNow = projectRayOntoAxis(ray, dragState.startPos, dragState.axis);
      let delta = pNow - dragState.startProj;
      const part = assembly.parts[dragState.partIdx];
      if (part) {
        if (dragState.gizmoMode === 'rotate') {
          let degDelta = (ev.clientX - dragState.startX) * 0.85;
          if (chkGridSnap.checked) degDelta = Math.round(degDelta / 5) * 5;
          part.rotDeg[dragState.axis] = Math.max(-360, Math.min(360, Number((dragState.startRot[dragState.axis] + degDelta).toFixed(1))));
        } else if (dragState.gizmoMode === 'scale') {
          const factor = Math.max(0.15, Math.min(4.0, 1 + delta * 1.8));
          if (part.shape === 'CustomMesh' && part.customMesh) {
            const axName = dragState.axis === 0 ? 'x' : (dragState.axis === 1 ? 'y' : 'z');
            const res = wingsTransformSelection(part.customMesh, {
              mode: 'body', selection: [0], op: 'scale', axis: axName, amount: (factor - 1) * 0.08
            });
            part.customMesh = res.mesh;
          } else {
            part.scale[dragState.axis] = Math.max(0.015, Math.min(4.0, Number((dragState.startScale[dragState.axis] * factor).toFixed(3))));
          }
        } else {
          if (chkGridSnap.checked) delta = Math.round(delta * 20) / 20;
          part.pos[dragState.axis] = dragState.axis === 1
            ? Math.max(0.02, Math.min(12, Number((dragState.startPos[1] + delta).toFixed(3))))
            : Math.max(-12, Math.min(12, Number((dragState.startPos[dragState.axis] + delta).toFixed(3))));
        }
        markAssemblyMutated({ refreshInspector: true });
      }
    } else if (dragState.kind === 'interact' && session) {
      const { ndcX, ndcY, aspect } = canvasNdc(ev);
      const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);
      const pos = [
        ray.origin[0] + ray.dir[0] * dragState.distT,
        Math.max(0.05, ray.origin[1] + ray.dir[1] * dragState.distT),
        ray.origin[2] + ray.dir[2] * dragState.distT
      ];
      dragState.pos = pos;
      session.setInteraction({
        mode: dragState.toolCode,
        bodyIdx: dragState.bodyIdx,
        pos,
        strength: dragState.strength,
        radius: 0.42
      });
    }
  }, { signal: sig });

  canvas.addEventListener('pointerleave', () => {
    if (!dragState && gizmoHoverAxis !== -1) {
      gizmoHoverAxis = -1;
      updateCanvasCursor();
    }
  }, { signal: sig });

  const onPointerEnd = (ev) => {
    if (ev.pointerType === 'touch') {
      activeTouchPointers.delete(ev.pointerId);
      if (activeTouchPointers.size < 2) {
        pinchState = null;
        if (activeTouchPointers.size === 1) {
          const [remId, remPt] = activeTouchPointers.entries().next().value;
          dragState = {
            pointerId: remId,
            pointerType: 'touch',
            kind: 'orbit',
            wasRmb: false,
            movedPx: 10,
            startX: remPt.x,
            startY: remPt.y,
            lastX: remPt.x,
            lastY: remPt.y,
            startYaw: camera.yaw,
            startPitch: camera.pitch,
            startTarget: [...camera.target]
          };
          return;
        }
      }
    }
    if (!dragState || ev.pointerId === dragState.pointerId) {
      const openWingsMenu = Boolean(mode === 'build' && dragState?.wasRmb && (dragState.movedPx || 0) < 5);
      clearDrag();
      if (openWingsMenu) {
        wingsCtrl.openContextMenu(ev.clientX, ev.clientY);
      }
    }
  };
  canvas.addEventListener('pointerup', onPointerEnd, { signal: sig });
  canvas.addEventListener('pointercancel', onPointerEnd, { signal: sig });
  canvas.addEventListener('lostpointercapture', onPointerEnd, { signal: sig });
  window.addEventListener('blur', () => {
    activeTouchPointers.clear();
    pinchState = null;
    lastTouchPinchDist = 0;
    clearDrag();
  }, { signal: sig });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault(), { signal: sig });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const dy = normalizeWheelDeltaY(ev);
    const norm = Math.max(-2.5, Math.min(2.5, dy / 120));
    applyWorkshopZoomFactor(Math.pow(1.11, norm));
  }, { passive: false, signal: sig });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (jsonIoBox && !jsonIoBox.classList.contains('hidden') && jsonIoBox.contains(document.activeElement)) {
        closeJsonIoBox({ restoreFocus: true });
        return;
      }
      closeMobileDrawers({ restoreFocus: true });
      closeJsonIoBox({ restoreFocus: true });
      return;
    }
    const activeEl = document.activeElement;
    const tag = String(activeEl?.tagName || '').toUpperCase();
    const roleAttr = String(activeEl?.getAttribute?.('role') || '').toLowerCase();
    const interactiveRoles = new Set(['button', 'tab', 'checkbox', 'switch', 'link', 'option', 'menuitem']);
    const isTypingTarget = Boolean(
      activeEl?.isContentEditable
      || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY'
      || interactiveRoles.has(roleAttr)
    );
    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && !isTypingTarget) {
      if (ev.key === '-' || ev.key === '_') {
        ev.preventDefault();
        applyWorkshopZoomFactor(1.18);
        return;
      }
      if (ev.key === '=' || ev.key === '+') {
        ev.preventDefault();
        applyWorkshopZoomFactor(1 / 1.18);
        return;
      }
      if (ev.key === '0') {
        ev.preventDefault();
        frameCameraToAssembly();
        return;
      }
    }
    if (ev.code !== 'Space' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || isTypingTarget) return;
    ev.preventDefault();
    if (deviceLost) {
      setSimPlayingUi(false);
      showToast('WebGPU device lost — reload page to simulate.');
      return;
    }
    if (mode === 'build') setMode('simulate');
    else setSimPlayingUi(!simPlaying);
  }, { signal: sig });

  const ro = new ResizeObserver(() => {
    syncCanvasSize();
    if (window.innerWidth > 980) closeMobileDrawers({ restoreFocus: false });
  });
  ro.observe(canvas);
  syncCanvasSize();

  // Initial UI render
  selPreset.value = presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0].id;
  selEnv.value = assembly.environment;
  inpTplName.value = assembly.name;
  recompilePreview();
  renderPartsList();
  syncInspectorFromSelection();
  renderTemplateList();
  frameCameraToAssembly();
  syncPresetLinksUi(presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0].id);
  if (urlOpts.autoStartSim && assembly.parts.length > 0) {
    setMode('simulate');
  } else {
    setTimeout(() => {
      if (!disposed && !deviceLost && !session) {
        try { prewarmWorkshopPpfPipelines(device); } catch {}
      }
    }, 80);
  }

  function renderCurrentFrame() {
    if (disposed || deviceLost) return;
    const activeSubIdx = mode === 'build' && selectedIdx >= 0
      ? compiledPreview.subPrims.findIndex((s) => s.partIndex === selectedIdx)
      : -1;
    const gizmoPos = mode === 'build' && selectedIdx >= 0 && selectedIdx < assembly.parts.length
      ? assembly.parts[selectedIdx].pos
      : null;
    const activeGizmoAxis = dragState?.kind === 'gizmo' ? dragState.axis : gizmoHoverAxis;
    const toolIndicator = mode === 'simulate' && dragState?.kind === 'interact' && Array.isArray(dragState.pos)
      ? { pos: dragState.pos, code: dragState.toolCode }
      : null;
    if (mode === 'simulate' && !dragState && session) {
      const telNow = session.getTelemetry?.();
      const hasStatic = compiledPreview?.bodies?.some((b) => b.isStatic || b.mass <= 0);
      if (!hasStatic && telNow?.bodies?.length > 0) {
        let mSum = 0;
        let cx = 0;
        let cz = 0;
        for (let bi = 0; bi < telNow.bodies.length; bi += 1) {
          const bSt = telNow.bodies[bi];
          const bDesc = compiledPreview.bodies[bi];
          const m = bDesc && !bDesc.isStatic ? (bDesc.mass || 0) : 0;
          if (m > 0 && bSt.intactFrac >= 0.05) {
            mSum += m;
            cx += bSt.pos[0] * m;
            cz += bSt.pos[2] * m;
          }
        }
        if (mSum > 0) {
          cx /= mSum;
          cz /= mSum;
          camera.target[0] += (cx - camera.target[0]) * 0.14;
          camera.target[2] += (cz - camera.target[2]) * 0.14;
        }
      }
    }
    const wingsOv = mode === 'build' ? wingsCtrl.buildOverlayGeometry() : null;
    if (xrBridge.isStereoPreview) {
      // True ±IPD Side-by-Side Stereo VR Preview (left + right half viewports on swapchain!)
      const w = Math.max(2, canvas.width || 800);
      const h = Math.max(2, canvas.height || 600);
      const halfW = Math.floor(w / 2);
      const dist = Math.max(0.4, camera.distance);
      const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
      const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
      const eye = [camera.target[0] + dist * cp * sy, camera.target[1] + dist * sp, camera.target[2] + dist * cp * cy];
      const fLen = Math.hypot(camera.target[0] - eye[0], camera.target[1] - eye[1], camera.target[2] - eye[2]) || 1;
      const fwd = [(camera.target[0] - eye[0]) / fLen, (camera.target[1] - eye[1]) / fLen, (camera.target[2] - eye[2]) / fLen];
      const rx = fwd[1] * 0 - fwd[2] * 1;
      const rz = fwd[0] * 1 - fwd[1] * 0;
      const rl = Math.hypot(rx, rz) || 1;
      const right = [rx / rl, 0, rz / rl];
      const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
      const eyePair = buildStereoSbsEyePair({
        eye, right, up, forward: fwd, fovYRad: 0.78, aspect: Math.max(0.25, halfW / h), ipdM: 0.064, near: 0.05, far: 160.0, reversedZ: false
      });
      const swapView = canvas.getContext('webgpu').getCurrentTexture().createView();
      for (let ei = 0; ei < 2; ei += 1) {
        renderer.render({
          camera,
          compiled: compiledPreview,
          session: mode === 'simulate' ? session : null,
          selectedSubIdx: activeSubIdx,
          gizmoPos,
          gizmoHoverAxis: activeGizmoAxis,
          toolIndicator,
          overlayMode,
          lightTheme: isLightThemeNow(),
          wingsOverlay: wingsOv,
          xrEyeView: {
            colorView: swapView,
            targetWidth: w,
            targetHeight: h,
            viewport: { x: ei * halfW, y: 0, width: halfW, height: h },
            preserve: ei > 0,
            eye: eyePair[ei].eye,
            vp: eyePair[ei].vp,
            invVp: eyePair[ei].invVp
          }
        });
      }
      return;
    }
    renderer.render({
      camera,
      compiled: compiledPreview,
      session: mode === 'simulate' ? session : null,
      selectedSubIdx: activeSubIdx,
      gizmoPos,
      gizmoHoverAxis: activeGizmoAxis,
      toolIndicator,
      overlayMode,
      lightTheme: isLightThemeNow(),
      wingsOverlay: wingsOv
    });
  }

  // Synchronous rAF render loop + single-flight async GPU physics step (yields automatically during native WebXR!)
  let rafId = 0;
  function tick(now) {
    if (disposed || deviceLost) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    if (xrBridge.isNativeXr) return;
    const dtMs = Math.max(1, now - lastRenderTs);
    lastRenderTs = now;
    fpsAvg = fpsAvg * 0.92 + (1000 / dtMs) * 0.08;

    renderCurrentFrame();

    if (mode === 'simulate' && session && simPlaying && !gpuBusy && !distillInFlight && !deviceLost) {
      telemetryFrameMod = (telemetryFrameMod + 1) % 6;
      const prevTel = session.getTelemetry?.();
      const fastTrackDomain = Boolean(
        session.compiled?.activePhysics?.neutronics
        || (prevTel && (
          prevTel.fvmPeakPressurePa > 1.5e5
          || prevTel.fvmMaxWaveSpeedMS > 750
          || prevTel.nucFissionPowerW > 1e6
        ))
      );
      const doRead = fastTrackDomain || telemetryFrameMod === 0;
      const doDom = telemetryFrameMod === 0;
      const activeSess = session;
      const stepDt = simDtSec;
      enqueueGpuOp(async () => {
        if (disposed || deviceLost || distillInFlight || session !== activeSess) return;
        const tel = await activeSess.step(stepDt, { readTelemetry: doRead });
        // Single-flight GPU backpressure so rAF never piles up multi-second unrendered frame backlogs
        // behind interactive Step/Pause/Tool actions on throttled or mobile GPUs.
        if (!doRead && !disposed && !deviceLost) await device.queue.onSubmittedWorkDone();
        if (!disposed && !deviceLost && session === activeSess && doRead && (doDom || tel?.gridExpansionCount !== prevTel?.gridExpansionCount)) {
          updateTelemetryDom(tel);
        }
      }).catch((err) => {
        console.error('[ulg-workshop-step-error]', err);
      });
    }

    const dtSuffix = Math.abs(simDtSec - WORKSHOP_SIM_DT_DEFAULT_S) > 0.00025
      ? ` · dt=${(simDtSec * 1e3).toFixed(simDtSec < 0.001 ? 2 : 1)}ms`
      : '';
    hudFps.textContent = mode === 'simulate' && session
      ? `${fpsAvg.toFixed(0)} FPS · t=${session.simTimeS.toFixed(simDtSec < 0.002 ? 3 : 2)}s${dtSuffix}`
      : `${fpsAvg.toFixed(0)} FPS · CAD${dtSuffix}`;
  }
  rafId = requestAnimationFrame(tick);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    themeObserver.disconnect();
    activeDistillAbort?.abort();
    activeDistillAbort = null;
    abortCtrl.abort();
    if (toastTimer) clearTimeout(toastTimer);
    eshkolLawPanel?.dispose?.();
    eshkolLawPanel = null;
    activeCompiledEshkolLaw = null;
    if (eshkolLawReadout) {
      eshkolLawReadout.textContent = 'Default canonical laws active';
    }
    stopSimulation();
    void xrBridge.exitXr();
    wingsCtrl.dispose();
    astroBridge.dispose();
    renderer.dispose();
    bridge?.dispose?.();
    try { device.destroy(); } catch {}
    if (window.__ulgWorkshop === api) {
      try { delete window.__ulgWorkshop; } catch { window.__ulgWorkshop = undefined; }
    }
  }

  window.addEventListener('pagehide', dispose, { once: true, signal: sig });

  // Read-only & test instrumentation handle (never used during pure hand-driven UX audit!)
  const api = {
    getMode: () => mode,
    isPlaying: () => simPlaying,
    isLightTheme: () => isLightThemeNow(),
    getAssembly: () => normalizeWorkshopAssembly(assembly),
    getCompiled: () => compiledPreview,
    getWingsController: () => wingsCtrl,
    getXrBridge: () => xrBridge,
    getXrController: () => xrController,
    getXrPanel: () => xrPanel,
    getXrRig: () => ({ rigOrigin: [...xrRig.origin], rigYaw: xrRig.yaw, rigScale: xrRig.scale }),
    deployToWorld: () => astroBridge.deployAssemblyToWorld(assembly, { editMachineId: embeddedEditMachineId }),
    getCompiledEshkolLaw: () => activeCompiledEshkolLaw,
    getEshkolLawPanel: () => eshkolLawPanel,
    getTelemetry: () => (session ? session.getTelemetry() : null),
    getCamera: () => ({
      target: [...camera.target],
      distance: camera.distance,
      yaw: camera.yaw,
      pitch: camera.pitch
    }),
    setCameraDistance: (distance) => {
      camera.distance = clampWorkshopCameraDistance(distance, getDynamicCameraMaxDist());
      return camera.distance;
    },
    getPresetUrl: (presetId = null, { sim = mode === 'simulate', dtSec = simDtSec } = {}) => buildWorkshopPresetUrl(
      window.location.href,
      {
        presetId: presetId || (presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0]?.id),
        empty: false,
        sim,
        dtSec
      }
    ),
    getSimDt: () => simDtSec,
    setSimDt: (dtSec) => setSimDt(dtSec, { syncUrl: true }),
    setMode,
    clearAssembly: clearAssemblyForVr,
    loadPreset: (id) => {
      const f = presets.find((p) => p.id === id);
      if (f) loadAssembly(f);
    },
    stepOnce: (n = 1, dtOverrideS = null) => {
      if (disposed || deviceLost) return Promise.resolve(null);
      setSimPlayingUi(false);
      const dtUse = dtOverrideS != null ? clampWorkshopSimDtS(dtOverrideS) : simDtSec;
      return enqueueGpuOp(async () => {
        if (disposed || deviceLost) return null;
        if (!session) setMode('simulate');
        setSimPlayingUi(false);
        if (disposed || deviceLost || !session) return null;
        const activeSess = session;
        let tel = null;
        for (let i = 0; i < n; i += 1) {
          if (disposed || deviceLost || session !== activeSess) break;
          tel = await activeSess.step(dtUse, { readTelemetry: i === n - 1 });
        }
        if (!disposed && !deviceLost && session === activeSess && tel) {
          updateTelemetryDom(tel);
          renderCurrentFrame();
        }
        return tel;
      });
    },
    capturePng: () => {
      renderCurrentFrame();
      return canvas.toDataURL('image/png');
    },
    dispose
  };
  window.__ulgWorkshop = api;
  return api;
}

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
  normalizeWorkshopPolytopeId,
  resolveWorkshopMaterial
} from '../runtime/unified/workshopMaterialPhysics.js';
import {
  listCustomCompounds,
  listPolytopeOptionsForMaterial,
  subscribeMaterialCatalogChanges,
  suggestDefaultPolytopeForFormula
} from '../runtime/material/materialCatalogStore.js';
import { createUlgMaterialPolytopeSelector } from './ulgMaterialPolytopeSelector.js';
import { NUCLEAR_FACILITIES, NUCLEAR_PRESETS } from './nuclearInfrastructureShared.js';
import {
  createDefaultEmSensorState,
  formatEmSensorShortBadge,
  mountEmSpectrumSensorWidget,
  normalizeEmSensorWindow,
  resolveEmSensorPreset
} from './ulgEmSpectrumSensor.js';
import {
  MAX_WORKSHOP_BODIES,
  MAX_WORKSHOP_SUB_PRIMS,
  ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY,
  ULG_WORKSHOP_CLIPBOARD_SCHEMA,
  ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY,
  ULG_WORKSHOP_TEMPLATE_STORAGE_KEY,
  ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY,
  WORKSHOP_ENVIRONMENTS,
  WORKSHOP_MAX_HALF_EXTENT_M,
  WORKSHOP_MAX_POS_M,
  WORKSHOP_MIN_HALF_EXTENT_M,
  WORKSHOP_SHAPE_LIST,
  buildWorkshopPresets,
  clearActiveWorkshopTemplateSelection,
  clearActiveWorkshopTemplateSelectionDurable,
  compileWorkshopAssembly,
  computePartGasCloudJeansPhysics,
  deleteTemplateDurableWithStatus,
  deleteTemplateFromStorageWithStatus,
  dropTemplateIntoAssembly,
  eulerDegToQuat,
  finiteNumOpt,
  inspectWorkshopEntityLawGraph,
  inspectWorkshopFullLawGraph,
  instantiateClipboardWorkshopParts,
  loadActiveWorkshopTemplateSelection,
  loadActiveWorkshopTemplateSelectionFromIdb,
  loadSavedTemplates,
  loadSavedTemplatesDurable,
  normalizeWorkshopAssembly,
  normalizeWorkshopPrimitive,
  parseWorkshopAssemblyJson,
  parseWorkshopPartsClipboard,
  partitionPhysicalWeldGroups,
  quatMul,
  quatNorm,
  quatRotateVec,
  quatToEulerDeg,
  resolveBootWorkshopTemplate,
  resolveWorkshopEnvironmentSettings,
  saveActiveWorkshopTemplateSelection,
  saveActiveWorkshopTemplateSelectionDurable,
  saveTemplateDurableWithStatus,
  saveTemplateToStorageWithStatus,
  serializeWorkshopAssemblyJson,
  serializeWorkshopPartsClipboard,
  validateWorkshopAssemblyBounds
} from '../runtime/unified/workshopAssemblyCompiler.js';
import {
  WORKSHOP_CAMERA_ABS_MAX_DIST,
  WORKSHOP_CAMERA_ABS_MIN_DIST,
  WORKSHOP_SIM_DT_ABS_MAX_S,
  WORKSHOP_SIM_DT_ABS_MIN_S,
  WORKSHOP_SIM_DT_DEFAULT_S,
  WORKSHOP_SIM_DT_MAX_S,
  WORKSHOP_SIM_DT_MIN_S,
  buildWorkshopPresetUrl,
  buildWorkshopRelativePresetHref,
  clampWorkshopCameraDistance,
  clampWorkshopScaleM,
  clampWorkshopSimDtS,
  formatSiInputM,
  formatSiLengthM,
  formatSiTimeS,
  formatWorkshopSimDtLabel,
  formatWorkshopSimDtQueryParam,
  getWorkshopSimDtBoundsForScale,
  parseSiLengthM,
  parseWorkshopSimDtParam,
  parseWorkshopUrlOptions,
  scaleMToDyadicLevel,
  workshopScaleRegimeLabel
} from '../runtime/unified/workshopUrlState.js';
import {
  createWorkshopMultiphysicsSessionWebGpu,
  prewarmWorkshopPpfPipelines,
  registerWorkshopMultiphysicsModule
} from '../runtime/unified/workshopMultiphysicsGpu.js';
import {
  distillWorkshopAssemblyClosureWebGpu,
  runWorkshopDistillSampleWebGpu
} from '../runtime/unified/workshopEshkolDistiller.js';
import {
  buildCameraViewProj,
  cameraRayFromNdc,
  createWorkshopRendererWebGpu,
  pickGizmoAxis,
  pickPartAtRay,
  pickPartHitAtRay,
  pickSimulatedObjectAtRay,
  projectPartScreenBounds,
  projectRayOntoAxis,
  resolveSimulatedHydroCloudState,
  resolveSimulatedSubWorldPose,
  stepSmoothOrbitTrackingTarget
} from './ulgWorkshopRenderer.js';
import { createWorkshopWingsController } from './ulgWorkshopWingsController.js';
import {
  cloneWingsMesh,
  convertWorkshopPartToWingsMesh,
  createWingsMeshFromIce9Polytope,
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
import { createWorkshopLawGraphModal } from './workshopLawGraphModal.js';
import {
  WORKSHOP_SHARED_BENCH_ID,
  createWorkshopPeerComputeMultiplayer
} from '../runtime/unified/workshopPeerComputeMultiplayer.js';
import { createWorkshopMultiplayerUi } from './workshopMultiplayerUi.js';
import {
  createWorkshopScaleLabController,
  resolveWorkshopScaleLabRecommendation
} from './workshopScaleLabController.js';
import { createWorkshopLayoutController } from './workshopLayoutController.js';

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
  const num = Number(v);
  if (!Number.isFinite(num)) return `0 ${unit}`;
  const a = Math.abs(num);
  if (a >= 1e21) return `${num.toExponential(2)} ${unit}`;
  if (a >= 1e18) return `${(num / 1e18).toFixed(2)} E${unit}`;
  if (a >= 1e15) return `${(num / 1e15).toFixed(2)} P${unit}`;
  if (a >= 1e12) return `${(num / 1e12).toFixed(2)} T${unit}`;
  if (a >= 1e9) return `${(num / 1e9).toFixed(2)} G${unit}`;
  if (a >= 1e6) return `${(num / 1e6).toFixed(2)} M${unit}`;
  if (a >= 1e3) return `${(num / 1e3).toFixed(2)} k${unit}`;
  return `${num.toFixed(a < 10 ? 2 : 1)} ${unit}`;
}

function fmtEnergySi(j) {
  return fmtSi(j, 'J');
}

function fmtYieldTnt(j) {
  const num = Number(j);
  if (!Number.isFinite(num) || num <= 0) return '0 g TNT';
  if (num >= 4.184e15) return `${(num / 4.184e15).toFixed(num >= 4.184e16 ? 1 : 2)} Mt TNT`;
  if (num >= 4.184e12) return `${(num / 4.184e12).toFixed(num >= 4.184e14 ? 0 : (num >= 4.184e13 ? 1 : 2))} kt TNT`;
  if (num >= 4.184e9) return `${(num / 4.184e9).toFixed(num >= 4.184e10 ? 1 : 2)} t TNT`;
  if (num >= 4.184e6) return `${(num / 4.184e6).toFixed(num >= 4.184e7 ? 1 : 2)} kg TNT`;
  return `${(num / 4184).toFixed(num >= 4.184e4 ? 0 : 1)} g TNT`;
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
  const btnOpenLawGraph = $('btn-open-law-graph');
  const btnWorkshopLabs = $('btn-workshop-labs');
  const btnWorkshopMp = $('btn-workshop-mp');
  const wsScaleLabStrip = $('ws-scale-lab-strip');
  const chkScaleAutoLab = $('chk-scale-auto-lab');
  const wsViewportLabStrip = $('ws-viewport-lab-strip');
  const btnWorkshopXr = $('btn-workshop-xr');
  const embeddedDeployBar = $('embedded-deploy-bar');
  const embeddedPlanetChip = $('embedded-planet-chip');
  const btnDeployToWorld = $('btn-deploy-to-world');
  const btnMobileParts = $('btn-mobile-parts');
  const btnMobileInsp = $('btn-mobile-insp');
  const btnCloseLeft = $('btn-close-left');
  const btnCloseRight = $('btn-close-right');
  const mobileBackdrop = $('mobile-backdrop');
  const panelLeft = $('panel-left');
  const panelRight = $('panel-right');
  const workspaceBody = $('workspace-body');
  const btnToggleLeftDock = $('btn-toggle-left-dock');
  const btnToggleRightDock = $('btn-toggle-right-dock');
  const btnReopenLeftDock = $('btn-reopen-left-dock');
  const btnReopenRightDock = $('btn-reopen-right-dock');
  const leftSectionNav = $('left-section-nav');
  const secPartsInspector = $('sec-parts-inspector');
  const secCreatePrimitive = $('sec-create-primitive');
  const secLibrary = $('sec-library');
  const paneSim = $('pane-sim');
  const paneEm = $('pane-em');
  const paneLaws = $('pane-laws');
  const paneLabs = $('pane-labs');
  const simToolBar = $('sim-tool-bar');
  const simBarDtBadge = $('sim-bar-dt-badge');
  const selPreset = $('sel-preset');
  const btnLoadPreset = $('btn-load-preset');
  const btnEmptyCanvas = $('btn-empty-canvas');
  const linkPresetDirect = $('link-preset-direct');
  const linkPresetSim = $('link-preset-sim');
  const btnCopyPresetLink = $('btn-copy-preset-link');
  const presetDesc = $('preset-desc');
  const selAddMat = $('sel-add-mat');
  const selAddIsotope = $('sel-add-isotope');
  const selAddPolytope = $('sel-add-polytope');
  const addMatPhysicsReadout = $('add-mat-physics-readout');
  const btnBrushMatchSel = $('btn-brush-match-sel');
  const btnBrushApplySel = $('btn-brush-apply-sel');
  const btnOpenAddMatSelector = $('btn-open-add-mat-selector');
  const btnAddPolytopeMesh = $('btn-add-polytope-mesh');
  const chkGridSnap = $('chk-grid-snap');
  const lblGridSnap = $('lbl-grid-snap');
  const rngWorkingScale = $('rng-working-scale');
  const scaleLevelBadge = $('scale-level-badge');
  const scaleRegimeBar = $('scale-regime-bar');
  const scaleAtlasReadout = $('scale-atlas-readout');
  const btnScaleFocus = $('btn-scale-focus');
  const btnToolBoxSelect = $('btn-tool-box-select');
  const wsMarqueeBox = $('ws-marquee-box');
  const wsMarqueeBadge = $('ws-marquee-badge');
  const inspectorSelBadge = $('inspector-sel-badge');
  const btnSnapConcentric = $('btn-snap-concentric');
  const btnSnapFlush = $('btn-snap-flush');
  const partsList = $('parts-list');
  const partsCountBadge = $('parts-count-badge');
  const btnWeldSelected = $('btn-weld-selected');
  const btnUnweldSelected = $('btn-unweld-selected');
  const btnCopyPart = $('btn-copy-part');
  const btnPastePart = $('btn-paste-part');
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
  const selPartPolytope = $('sel-part-polytope');
  const btnOpenPartMatSelector = $('btn-open-part-mat-selector');
  const btnApplyPolytopeHabit = $('btn-apply-polytope-habit');
  const matPhysicsReadout = $('mat-physics-readout');
  const chkPartStatic = $('chk-part-static');
  const inpPartWeld = $('inp-part-weld');
  const inpPx = $('inp-px'); const inpPy = $('inp-py'); const inpPz = $('inp-pz');
  const inpSx = $('inp-sx'); const inpSy = $('inp-sy'); const inpSz = $('inp-sz');
  const inpRx = $('inp-rx'); const inpRy = $('inp-ry'); const inpRz = $('inp-rz');
  const inpInner = $('inp-inner'); const inpTeeth = $('inp-teeth');
  const inpTemp = $('inp-temp'); const inpDensity = $('inp-density'); const inpWz = $('inp-wz');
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
  const chkEnvFloor = $('chk-env-floor');
  const chkEnvGravity = $('chk-env-gravity');
  const tabBtnInspector = $('tab-btn-inspector');
  const tabBtnLawGraph = $('tab-btn-law-graph');
  const tabBtnEm = $('tab-btn-em');
  const tabBtnScaleLab = $('tab-btn-scale-lab');
  const tabLawCount = $('tab-law-count');
  const tabEmBadge = $('tab-em-badge');
  const tabScaleLabBadge = $('tab-scale-lab-badge');
  const emCardBadge = $('em-card-badge');
  const scaleLabCardBadge = $('scale-lab-card-badge');
  const cardInspector = $('card-inspector');
  const cardLawGraph = $('card-law-graph');
  const cardEmSensor = $('card-em-sensor');
  const cardScaleLab = $('card-scale-lab');
  const emSensorMount = $('workshop-em-sensor-mount');
  const scaleLabMount = $('workshop-scale-lab-mount');
  const lawGraphEntityBadge = $('law-graph-entity-badge');
  const btnExpandLawGraph = $('btn-expand-law-graph');
  const lawGraphSvg = $('law-graph-svg');
  const lawGraphDetail = $('law-graph-detail');
  const rngSimDt = $('rng-sim-dt');
  const valSimDt = $('val-sim-dt');
  const dtPresets = $('dt-presets');
  const inpSimDt = $('inp-sim-dt');

  const hudMode = $('hud-mode');
  const hudBodies = $('hud-bodies');
  const hudScale = $('hud-scale');
  const hudPhysics = $('hud-physics');
  const elHudYield = $('hud-yield');
  const hudEm = $('hud-em');
  const hudFps = $('hud-fps');
  const hudTrack = $('hud-track');
  const hudTrackZoom = $('hud-track-zoom');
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
  const labGroup = el('optgroup', { label: 'Lab-Scale Emergent Machines (1–9 · 1 m)' });
  const ladderGroup = el('optgroup', { label: '40-OOM Scale-Ladder & ICF Defaults (10–18 · 6 nm → 200 Mpc)' });
  const nuclearGroup = el('optgroup', { label: 'Nuclear Infrastructure Facilities (5 Facilities · 19 Regimes)' });
  presets.forEach((p, idx) => {
    const opt = el('option', { value: p.id }, p.name);
    if (idx < 9) labGroup.appendChild(opt);
    else ladderGroup.appendChild(opt);
  });
  for (const np of NUCLEAR_PRESETS) {
    nuclearGroup.appendChild(el('option', { value: `nuclear:${np.id}` }, `[${np.facility.toUpperCase()}] ${np.name}`));
  }
  selPreset.appendChild(labGroup);
  if (ladderGroup.childElementCount > 0) selPreset.appendChild(ladderGroup);
  if (nuclearGroup.childElementCount > 0) selPreset.appendChild(nuclearGroup);
  function populateMaterialSelect(selectEl, { includeAuto = false } = {}) {
    if (!selectEl) return;
    const prevVal = selectEl.value;
    selectEl.replaceChildren();
    if (includeAuto) {
      selectEl.appendChild(el('option', { value: '' }, 'Auto (By Shape)'));
    }
    const curatedKeys = new Set();
    const customList = listCustomCompounds();
    if (customList.length > 0) {
      const optGroupCustom = el('optgroup', { label: 'Custom User Compounds & Molecules' });
      for (const c of customList) {
        curatedKeys.add(c.key);
        optGroupCustom.appendChild(el('option', { value: c.key }, `${c.name} (${c.displayFormula})`));
      }
      selectEl.appendChild(optGroupCustom);
    }
    const optGroupCurated = el('optgroup', { label: 'Curated Engineering & Physics Materials' });
    for (const m of WORKSHOP_MATERIAL_CATALOG) {
      if (curatedKeys.has(m.key)) continue;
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
    if (prevVal && Array.from(selectEl.options).some((o) => o.value === prevVal)) {
      selectEl.value = prevVal;
    }
  }

  function populatePolytopeSelect(selectEl, materialKey, selectedPolytope = null) {
    if (!selectEl) return;
    selectEl.replaceChildren();
    if (!materialKey) {
      selectEl.appendChild(el('option', { value: '' }, 'Auto (Default Crystal)'));
      selectEl.value = '';
      selectEl.disabled = true;
      return;
    }
    selectEl.disabled = false;
    const info = listPolytopeOptionsForMaterial(materialKey);
    const defId = info.suggestedStructureId || 'fcc-A1';
    selectEl.appendChild(el('option', { value: '' }, `Auto (${defId})`));
    if (info.knownPolymorphs.length > 0) {
      const grpKnown = el('optgroup', { label: `Known Polymorphs (${info.materialKey})` });
      for (const p of info.knownPolymorphs) {
        grpKnown.appendChild(el('option', { value: p.id }, `${p.label} [${p.structure.spaceGroup.symbol}]`));
      }
      selectEl.appendChild(grpKnown);
    }
    const grpWhatIf = el('optgroup', { label: 'All Ice9 Polytopes (What-If)' });
    for (const p of info.whatIfPolytopes) {
      grpWhatIf.appendChild(el('option', { value: p.id }, p.label));
    }
    selectEl.appendChild(grpWhatIf);
    const normPoly = normalizeWorkshopPolytopeId(selectedPolytope);
    selectEl.value = normPoly || '';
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
  populatePolytopeSelect(selAddPolytope, selAddMat?.value || '', null);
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
  let simDtSec = clampWorkshopSimDtS(urlOpts.simDtSec ?? WORKSHOP_SIM_DT_DEFAULT_S, { allowExtended: true });
  let userPinnedDt = Boolean(urlOpts.hasCustomDt);
  let scaleUrlSyncTimer = null;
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
  let emSensorState = urlOpts.emSensor
    ? normalizeEmSensorWindow(urlOpts.emSensor.log10LambdaMin, urlOpts.emSensor.log10LambdaMax, {
      active: urlOpts.emSensor.active,
      preset: urlOpts.emSensor.preset,
      gain: urlOpts.emSensor.gain
    })
    : createDefaultEmSensorState();
  let emSensorWidget = null;
  const wsSearchParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location?.search || '')
    : null;
  const rawEmLinesParam = wsSearchParams ? wsSearchParams.get('emlines') : null;
  let emFieldLinesState = {
    enabled: Boolean(rawEmLinesParam && rawEmLinesParam !== '0' && rawEmLinesParam !== 'false'),
    mode: (rawEmLinesParam === 'b' || rawEmLinesParam === 'j' || rawEmLinesParam === 'both') ? rawEmLinesParam : 'both'
  };
  let lightsOutState = Boolean(
    wsSearchParams && (wsSearchParams.get('lights') === 'off' || wsSearchParams.get('darkroom') === '1')
  );
  let blackbodyLightsState = !(
    wsSearchParams && (wsSearchParams.get('bblights') === 'off' || wsSearchParams.get('bblights') === '0')
  );
  let assemblyEpoch = 1;
  let partSeq = 1;
  let inspectorDirty = false;
  let dragState = null;
  let gizmoHoverAxis = -1;

  let savedTemplates = loadSavedTemplates();
  const bootTpl = resolveBootWorkshopTemplate({
    urlOpts,
    savedTemplates,
    storedActiveTemplateId: loadActiveWorkshopTemplateSelection()
  });
  let activeTemplateId = bootTpl.templateId;
  let pendingBootTemplateId = bootTpl.pendingIdbTemplateId;
  let bootIdbHydrated = false;
  const bootLoadedTemplateSnapshotJson = bootTpl.template
    ? JSON.stringify(normalizeWorkshopAssembly(bootTpl.template))
    : null;
  const bootLoadedSavedAtMs = Number(bootTpl.template?.savedAtMs) || 0;
  let tplOpChain = Promise.resolve();
  function enqueueTemplateOp(fn) {
    const next = tplOpChain.then(fn, fn);
    tplOpChain = next.then(() => undefined, () => undefined);
    return next;
  }
  const bootAssemblyEpoch = assemblyEpoch;

  function loadPartsClipboardFromStorage() {
    try {
      const raw = window.localStorage?.getItem?.(ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY);
      return raw ? parseWorkshopPartsClipboard(raw) : null;
    } catch {
      return null;
    }
  }
  let partsClipboard = loadPartsClipboardFromStorage();
  let partsClipboardPasteSeq = 0;

  let assembly = startEmpty
    ? normalizeWorkshopAssembly({
      id: 'empty-workbench',
      name: 'Empty Workbench',
      description: 'Build from pure material primitives.',
      environment: 'earth_lab',
      parts: [],
      workingScaleM: urlOpts.hasCustomScale ? urlOpts.workingScaleM : null
    })
    : (bootTpl.template
      ? normalizeWorkshopAssembly(bootTpl.template)
      : normalizeWorkshopAssembly(urlOpts.resolvedPreset || presets[0]));

  if (!urlOpts.hasCustomDt && bootTpl.template && Number.isFinite(assembly.simDtSec) && assembly.simDtSec > 0) {
    simDtSec = clampWorkshopSimDtS(assembly.simDtSec, { allowExtended: true });
    userPinnedDt = true;
  }

  let workingScaleM = clampWorkshopScaleM(
    urlOpts.hasCustomScale
      ? urlOpts.workingScaleM
      : (assembly.workingScaleM ?? 1.0)
  );
  let compiledPreview = compileWorkshopAssembly(assembly);
  let session = null;
  let selectedIdx = assembly.parts.length > 0 ? 0 : -1;
  let prevSelectedIdx = -1;
  let selectionAnchorIdx = selectedIdx;
  let boxSelectToolActive = false;
  const multiSelected = new Set(selectedIdx >= 0 ? [selectedIdx] : []);
  let simTrackTarget = null;
  let simTrackDesiredDist = null;
  let tplStorageHealthy = true;
  let tplMutationEpoch = 0;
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

  function isLabScaleContext() {
    const sc = session?.scaleChart || compiledPreview?.scaleChart;
    const isId = !sc || sc.isIdentityChart !== false;
    return isId && assembly.floorEnabled !== false && workingScaleM >= 0.02 && workingScaleM <= 5000.0;
  }

  function getGridSnapStepM() {
    if (workingScaleM >= 0.25 && workingScaleM <= 4.0) return 0.05;
    return 0.05 * Math.pow(10, Math.round(Math.log10(clampWorkshopScaleM(workingScaleM))));
  }

  function getGizmoPickParams() {
    const d = Math.max(1e-16, Number.isFinite(camera.distance) ? camera.distance : 2.65);
    return {
      threshold: d * 0.032,
      length: d * 0.168
    };
  }

  function getDynamicCameraMaxDist() {
    return WORKSHOP_CAMERA_ABS_MAX_DIST;
  }

  function getDynamicCameraMinDist() {
    return WORKSHOP_CAMERA_ABS_MIN_DIST;
  }

  function sanitizeWorkshopCamera() {
    if (!Number.isFinite(camera.yaw)) camera.yaw = 0.62;
    if (!Number.isFinite(camera.pitch)) camera.pitch = 0.42;
    if (scaleLabCtrl?.isNuclearActive?.()) {
      camera.pitch = Math.max(-1.45, Math.min(1.45, camera.pitch));
      camera.distance = clampWorkshopCameraDistance(
        Number.isFinite(camera.distance) ? camera.distance : 18.0,
        220.0,
        0.5
      );
      if (!Array.isArray(camera.target) || camera.target.length < 3) {
        camera.target = [0, 0, 0];
      } else {
        camera.target[0] = Number.isFinite(camera.target[0]) ? Math.max(-80, Math.min(80, camera.target[0])) : 0;
        camera.target[1] = Number.isFinite(camera.target[1]) ? Math.max(-25, Math.min(25, camera.target[1])) : 0;
        camera.target[2] = Number.isFinite(camera.target[2]) ? Math.max(-80, Math.min(80, camera.target[2])) : 0;
      }
      return;
    }
    const labMode = isLabScaleContext();
    camera.pitch = Math.max(labMode ? 0.06 : -1.48, Math.min(1.48, camera.pitch));
    camera.distance = clampWorkshopCameraDistance(
      Number.isFinite(camera.distance) ? camera.distance : (2.65 * workingScaleM),
      WORKSHOP_CAMERA_ABS_MAX_DIST,
      WORKSHOP_CAMERA_ABS_MIN_DIST
    );
    if (!Array.isArray(camera.target) || camera.target.length < 3) {
      camera.target = [0, 0.55 * workingScaleM, 0];
    } else {
      if (!Number.isFinite(camera.target[0])) camera.target[0] = 0;
      if (!Number.isFinite(camera.target[1])) camera.target[1] = 0.55 * workingScaleM;
      if (!Number.isFinite(camera.target[2])) camera.target[2] = 0;
      if (labMode) {
        camera.target[1] = Math.max(0.05, camera.target[1]);
      } else {
        camera.target[0] = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, camera.target[0]));
        camera.target[1] = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, camera.target[1]));
        camera.target[2] = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, camera.target[2]));
      }
    }
  }

  // Live theme reader — automatically stays in sync with standalone toggle AND ExoWebTUI postMessage!
  function isLightThemeNow() {
    const root = document.documentElement;
    const t = root.getAttribute('data-ulg-theme');
    return t === 'paper-light' || t === 'paper' || root.getAttribute('data-ulg-theme-mode') === 'light';
  }

  let scaleLabCtrl = null;
  let isLoadingAssembly = false;

  function syncThemeMetaAndButtons() {
    const light = isLightThemeNow();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#eceae3' : '#070d14');
    scaleLabCtrl?.syncTheme?.();
  }

  function setTheme(themeName) {
    const norm = String(themeName || '').toLowerCase();
    const nextLight = norm === 'paper-light' || norm === 'paper' || norm === 'light';
    applyRetroThemeTokens(nextLight ? WORKSHOP_LIGHT_THEME : WORKSHOP_DARK_THEME);
    syncThemeMetaAndButtons();
    return isLightThemeNow();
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

  const layoutCtrl = createWorkshopLayoutController({
    workspaceBody,
    panelLeft,
    panelRight,
    mobileBackdrop,
    btnMobileParts,
    btnMobileInsp,
    btnCloseLeft,
    btnCloseRight,
    btnToggleLeftDock,
    btnToggleRightDock,
    btnReopenLeftDock,
    btnReopenRightDock,
    leftSectionNav,
    leftSections: {
      parts: secPartsInspector,
      create: secCreatePrimitive,
      library: secLibrary
    },
    onLayoutChange: () => {
      syncCanvasSize();
      if (!disposed && !deviceLost) renderCurrentFrame();
    },
    signal: sig
  });

  function setMobileDrawer(side, opts = {}) {
    return layoutCtrl.setMobileDrawer(side, opts);
  }

  function closeMobileDrawers({ restoreFocus = true } = {}) {
    layoutCtrl.closeMobileDrawers({ restoreFocus });
  }

  function syncMobileBackdrop() {
    layoutCtrl.syncMobileBackdrop();
  }

  function updateCanvasCursor() {
    if (dragState) {
      canvas.style.cursor = (dragState.kind === 'interact' || dragState.kind === 'marquee-or-click')
        ? 'crosshair'
        : 'grabbing';
      return;
    }
    if (mode === 'simulate' && activeTool !== 'orbit') {
      canvas.style.cursor = 'crosshair';
    } else if (mode === 'build' && boxSelectToolActive && wingsCtrl?.getSelectionMode?.() === 'body') {
      canvas.style.cursor = 'crosshair';
    } else if (mode === 'build' && gizmoHoverAxis >= 0) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'grab';
    }
  }

  function hideMarqueeOverlay() {
    wsMarqueeBox?.classList.add('hidden');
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
    hideMarqueeOverlay();
    if (session) session.setInteraction(null);
    updateCanvasCursor();
  }

  function focusCameraOnWorkingScale() {
    if (!Number.isFinite(camera.yaw)) camera.yaw = 0.62;
    if (!Number.isFinite(camera.pitch)) camera.pitch = 0.42;
    const targetLog = Math.log10(clampWorkshopScaleM(workingScaleM));
    const matching = assembly.parts.filter((p) => {
      const ext = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, p.scale[0], p.scale[1], p.scale[2]);
      return Math.abs(Math.log10(ext / 0.14) - targetLog) <= 1.25;
    });
    if (matching.length > 0) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of matching) {
        minX = Math.min(minX, p.pos[0] - p.scale[0]); maxX = Math.max(maxX, p.pos[0] + p.scale[0]);
        minY = Math.min(minY, p.pos[1] - p.scale[1]); maxY = Math.max(maxY, p.pos[1] + p.scale[1]);
        minZ = Math.min(minZ, p.pos[2] - p.scale[2]); maxZ = Math.max(maxZ, p.pos[2] + p.scale[2]);
      }
      camera.target = [0.5 * (minX + maxX), 0.5 * (minY + maxY), 0.5 * (minZ + maxZ)];
      const span = Math.max(workingScaleM * 0.6, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ));
      camera.distance = span * 1.65;
    } else {
      camera.target = workingScaleM >= 1e6 ? [0, 0, 0] : [0, 0.55 * workingScaleM, 0];
      camera.distance = 2.85 * workingScaleM;
    }
    sanitizeWorkshopCamera();
  }

  function frameCameraToAssembly({ smooth = false } = {}) {
    if (!Number.isFinite(camera.yaw)) camera.yaw = 0.62;
    if (!Number.isFinite(camera.pitch)) camera.pitch = 0.42;
    if (mode === 'simulate' && simTrackTarget) {
      const live = resolveSimTrackWorldState(simTrackTarget);
      if (live) {
        simTrackTarget.lastPos = [...live.pos];
        simTrackTarget.boundRSi = live.boundRSi;
        const targetDist = clampWorkshopCameraDistance(
          Math.max(isLabScaleContext() ? 0.55 : (live.boundRSi * 3.8), live.boundRSi * 3.8),
          WORKSHOP_CAMERA_ABS_MAX_DIST,
          WORKSHOP_CAMERA_ABS_MIN_DIST
        );
        if (smooth) {
          simTrackDesiredDist = targetDist;
        } else {
          camera.target = [...live.pos];
          camera.distance = targetDist;
          simTrackDesiredDist = null;
          sanitizeWorkshopCamera();
          syncWorkingScaleFromCamera({ syncUrl: false });
        }
        return;
      }
    }
    if (mode === 'simulate' && session) {
      const comp = session.compiled || compiledPreview;
      const tel = session.getTelemetry?.();
      const chartScaleM = Number.isFinite(comp?.scaleChart?.chartScaleM) && comp.scaleChart.chartScaleM > 0
        ? comp.scaleChart.chartScaleM
        : 1.0;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      let liveCount = 0;
      const subs = Array.isArray(comp?.subPrims) ? comp.subPrims : [];
      const telBodies = Array.isArray(tel?.bodies) ? tel.bodies : [];
      for (let si = 0; si < subs.length; si += 1) {
        const sub = subs[si];
        const bSt = telBodies[sub.bodyIdx];
        if (!bSt || (Number.isFinite(bSt.intactFrac) && bSt.intactFrac < 0.05)) continue;
        const pose = resolveSimulatedSubWorldPose(sub, bSt, { chartScaleM });
        if (!pose) continue;
        const r = pose.boundRSi;
        minX = Math.min(minX, pose.pos[0] - r); maxX = Math.max(maxX, pose.pos[0] + r);
        minY = Math.min(minY, pose.pos[1] - r); maxY = Math.max(maxY, pose.pos[1] + r);
        minZ = Math.min(minZ, pose.pos[2] - r); maxZ = Math.max(maxZ, pose.pos[2] + r);
        liveCount += 1;
      }
      const hydroParts = Array.isArray(comp?.selfGravitatingHydroParts) ? comp.selfGravitatingHydroParts : [];
      for (let hi = 0; hi < hydroParts.length; hi += 1) {
        const cloud = resolveSimulatedHydroCloudState(hydroParts[hi], hi, hydroParts, tel?.stellarHydro || null, tel?.simTimeS || 0, assembly.parts);
        if (!cloud) continue;
        const r = cloud.boundRSi;
        minX = Math.min(minX, cloud.pos[0] - r); maxX = Math.max(maxX, cloud.pos[0] + r);
        minY = Math.min(minY, cloud.pos[1] - r); maxY = Math.max(maxY, cloud.pos[1] + r);
        minZ = Math.min(minZ, cloud.pos[2] - r); maxZ = Math.max(maxZ, cloud.pos[2] + r);
        liveCount += 1;
      }
      if (liveCount > 0 && Number.isFinite(minX)) {
        const rawSpan = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
        if (isLabScaleContext()) {
          camera.target = [0.5 * (minX + maxX), Math.max(0.25, 0.5 * (minY + maxY)), 0.5 * (minZ + maxZ)];
          const span = Math.max(0.9, rawSpan);
          camera.distance = clampWorkshopCameraDistance(Math.max(1.6, Math.min(12.0, span * 1.55)));
        } else {
          camera.target = [0.5 * (minX + maxX), 0.5 * (minY + maxY), 0.5 * (minZ + maxZ)];
          const refExt = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, rawSpan);
          camera.distance = clampWorkshopCameraDistance(refExt * 1.35, getDynamicCameraMaxDist(), getDynamicCameraMinDist());
        }
        sanitizeWorkshopCamera();
        syncWorkingScaleFromCamera({ syncUrl: false });
        return;
      }
    }
    if (!assembly.parts.length) {
      camera.target = [0, 0.35 * workingScaleM, 0];
      camera.distance = 2.4 * workingScaleM;
      sanitizeWorkshopCamera();
      return;
    }
    // Check if parts span > 5 OOM (multi-scale assembly): frame selected parts or parts near workingScaleM!
    let minExt = Infinity;
    let maxExt = 0;
    for (const p of assembly.parts) {
      const ext = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, p.scale[0], p.scale[1], p.scale[2]);
      if (ext < minExt) minExt = ext;
      if (ext > maxExt) maxExt = ext;
    }
    let frameParts = assembly.parts;
    const cpScale = compiledPreview?.scaleChart;
    const cpDomSpan = compiledPreview?.domainMaxM && compiledPreview?.domainMinM
      ? Math.max(
        compiledPreview.domainMaxM[0] - compiledPreview.domainMinM[0],
        compiledPreview.domainMaxM[2] - compiledPreview.domainMinM[2]
      )
      : 0;
    const cpFullSpan = compiledPreview?.assemblyBoundsMaxM && compiledPreview?.assemblyBoundsMinM
      ? Math.max(
        compiledPreview.assemblyBoundsMaxM[0] - compiledPreview.assemblyBoundsMinM[0],
        compiledPreview.assemblyBoundsMaxM[2] - compiledPreview.assemblyBoundsMinM[2]
      )
      : 0;
    if (maxExt / Math.max(WORKSHOP_MIN_HALF_EXTENT_M, minExt) > 1e5) {
      const selParts = [...multiSelected].map((i) => assembly.parts[i]).filter(Boolean);
      if (selParts.length > 0) {
        frameParts = selParts;
      } else {
        const targetLog = Math.log10(clampWorkshopScaleM(workingScaleM));
        const near = assembly.parts.filter((p) => {
          const ext = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, p.scale[0], p.scale[1], p.scale[2]);
          return Math.abs(Math.log10(ext / 0.14) - targetLog) <= 3.0;
        });
        if (near.length > 0) frameParts = near;
      }
    } else if (cpScale?.isIdentityChart && cpDomSpan > 0 && cpFullSpan > Math.max(30.0, cpDomSpan * 4.0)) {
      // Wide-range test arena around a compact lab-scale core (e.g. ground zero + 100 m..2 km buildings):
      // frame the active core arena on load so the user sees the mechanism clearly while zooming smoothly out to the horizon!
      const coreCx = 0.5 * (compiledPreview.domainMinM[0] + compiledPreview.domainMaxM[0]);
      const coreCz = 0.5 * (compiledPreview.domainMinM[2] + compiledPreview.domainMaxM[2]);
      const coreRadius = Math.max(4.5, cpDomSpan * 1.4);
      const nearCore = assembly.parts.filter((p) => Math.hypot(p.pos[0] - coreCx, p.pos[2] - coreCz) <= coreRadius);
      if (nearCore.length > 0) frameParts = nearCore;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of frameParts) {
      minX = Math.min(minX, p.pos[0] - p.scale[0]); maxX = Math.max(maxX, p.pos[0] + p.scale[0]);
      minY = Math.min(minY, p.pos[1] - p.scale[1]); maxY = Math.max(maxY, p.pos[1] + p.scale[1]);
      minZ = Math.min(minZ, p.pos[2] - p.scale[2]); maxZ = Math.max(maxZ, p.pos[2] + p.scale[2]);
    }
    const rawSpan = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ);
    if (isLabScaleContext()) {
      camera.target = [0.5 * (minX + maxX), Math.max(0.25, 0.5 * (minY + maxY)), 0.5 * (minZ + maxZ)];
      const span = Math.max(0.9, rawSpan);
      camera.distance = clampWorkshopCameraDistance(Math.max(1.6, Math.min(12.0, span * 1.55)));
    } else {
      camera.target = [0.5 * (minX + maxX), 0.5 * (minY + maxY), 0.5 * (minZ + maxZ)];
      const refExt = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, rawSpan);
      camera.distance = clampWorkshopCameraDistance(refExt * 1.65, getDynamicCameraMaxDist(), getDynamicCameraMinDist());
    }
    sanitizeWorkshopCamera();
    syncWorkingScaleFromCamera({ syncUrl: false });
  }

  function syncPresetLinksUi(presetId = null, templateId = undefined) {
    const useTemplateId = templateId !== undefined ? templateId : activeTemplateId;
    const resolvedId = presetId
      || (presets.some((p) => p.id === selPreset?.value) ? selPreset.value : null)
      || (presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0]?.id || 'electric-motor-cart');
    const baseSearch = window.location.search;
    if (linkPresetDirect) {
      linkPresetDirect.setAttribute('href', buildWorkshopRelativePresetHref({
        presetId: useTemplateId ? null : resolvedId,
        templateId: useTemplateId || null,
        sim: false,
        dtSec: simDtSec,
        emSensor: emSensorState,
        baseSearch
      }));
    }
    if (linkPresetSim) {
      linkPresetSim.setAttribute('href', buildWorkshopRelativePresetHref({
        presetId: useTemplateId ? null : resolvedId,
        templateId: useTemplateId || null,
        sim: true,
        dtSec: simDtSec,
        emSensor: emSensorState,
        baseSearch
      }));
    }
  }

  function syncScaleUi() {
    const lv = scaleMToDyadicLevel(workingScaleM);
    const lvStr = lv > 0 ? `+${lv}` : String(lv);
    const lenLabel = formatSiLengthM(workingScaleM, 2);
    const regime = workshopScaleRegimeLabel(workingScaleM);
    const sc = compiledPreview?.scaleChart;
    const chartCount = sc?.activeChartCount || 1;
    const spanOom = sc?.spanOrdersOfMagnitude || 0;
    if (scaleLevelBadge) scaleLevelBadge.textContent = `L=${lvStr} · ${lenLabel}`;
    if (rngWorkingScale) rngWorkingScale.value = Math.log10(clampWorkshopScaleM(workingScaleM)).toFixed(1);
    if (scaleAtlasReadout) {
      const spanTxt = spanOom > 0.1
        ? ` · ${spanOom.toFixed(1)} OOM (L=${sc.minPartLevel}..${sc.maxPartLevel})`
        : ' · 0.0 OOM';
      scaleAtlasReadout.textContent = `${regime} · ${chartCount} chart${chartCount === 1 ? '' : 's'}${spanTxt}`;
    }
    if (hudScale) {
      hudScale.textContent = chartCount > 1
        ? `SS: L=${lvStr} · ${lenLabel} (${chartCount} charts · ${spanOom.toFixed(1)} OOM)`
        : `SS: L=${lvStr} · ${lenLabel}`;
    }
    if (lblGridSnap) {
      lblGridSnap.textContent = `Gizmo Snap ${formatSiLengthM(getGridSnapStepM(), 2)}`;
    }
    if (scaleRegimeBar) {
      const curLog = Math.log10(clampWorkshopScaleM(workingScaleM));
      let bestBtn = null;
      let bestDiff = Infinity;
      for (const btn of scaleRegimeBar.querySelectorAll('button[data-scale-m]')) {
        const s = Number(btn.getAttribute('data-scale-m'));
        if (!Number.isFinite(s) || s <= 0) continue;
        const diff = Math.abs(Math.log10(s) - curLog);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestBtn = btn;
        }
      }
      for (const btn of scaleRegimeBar.querySelectorAll('button[data-scale-m]')) {
        const active = btn === bestBtn && bestDiff <= 0.9;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }
    scaleLabCtrl?.refreshForScaleAndPart?.({ allowAutoActivate: false });
    syncClipboardButtonsUi();
  }

  function scheduleScaleUrlSync() {
    if (scaleUrlSyncTimer) clearTimeout(scaleUrlSyncTimer);
    scaleUrlSyncTimer = setTimeout(() => {
      scaleUrlSyncTimer = null;
      if (!disposed) syncBrowserUrl({});
    }, 240);
  }

  /**
   * Continuous 40-OOM camera-driven scale tracking: scrolling the mousewheel
   * seamlessly updates `workingScaleM`, HUD `SS: L=...`, Gizmo Snap, and scale-appropriate
   * `dt` bounds across `[1e-15 m, 1e25 m]` without requiring discrete scale button clicks!
   * Preserves exact `L=0` (`workingScaleM = 1.0`) behavior inside the lab bench band `[0.45 m, 48 m]`.
   */
  function syncWorkingScaleFromCamera({ syncUrl = false } = {}) {
    const d = Number.isFinite(camera.distance) && camera.distance > 0 ? camera.distance : 2.65;
    const sc = session?.scaleChart || compiledPreview?.scaleChart;
    const hasLabIdentity = !sc || sc.isIdentityChart !== false;
    const inLabBand = d >= 0.45 && d <= 48.0;
    const nextScale = (inLabBand && hasLabIdentity) ? 1.0 : clampWorkshopScaleM(d / 2.65);
    const prevLog = Math.log10(clampWorkshopScaleM(workingScaleM));
    const nextLog = Math.log10(clampWorkshopScaleM(nextScale));
    if (Math.abs(nextLog - prevLog) < 0.015 && nextScale === workingScaleM) return workingScaleM;
    workingScaleM = nextScale;
    if (assembly.parts.length === 0 || !hasLabIdentity) {
      if (Math.abs(nextLog) > 0.05) {
        assembly.workingScaleM = workingScaleM;
      } else {
        delete assembly.workingScaleM;
      }
    }
    syncScaleUi();
    syncSimDtScaleProfile({ autoAdoptDefault: mode === 'build' });
    if (!isLoadingAssembly) {
      scaleLabCtrl?.refreshForScaleAndPart?.({ allowAutoActivate: false });
    }
    if (syncUrl) syncBrowserUrl({});
    else scheduleScaleUrlSync();
    return workingScaleM;
  }

  function setWorkingScaleM(nextScaleM, { focusCamera = false, syncUrl = true } = {}) {
    workingScaleM = clampWorkshopScaleM(nextScaleM);
    if (Math.abs(Math.log10(workingScaleM)) > 0.05) {
      assembly.workingScaleM = workingScaleM;
    } else {
      delete assembly.workingScaleM;
    }
    recompilePreview();
    if (focusCamera) focusCameraOnWorkingScale();
    else sanitizeWorkshopCamera();
    syncScaleUi();
    syncSimDtScaleProfile({ autoAdoptDefault: mode === 'build' });
    if (!isLoadingAssembly) {
      scaleLabCtrl?.refreshForScaleAndPart?.({ allowAutoActivate: true });
    }
    if (syncUrl) syncBrowserUrl({});
    return workingScaleM;
  }

  function syncBrowserUrl({ presetId = undefined, templateId = undefined, empty = undefined, sim = undefined } = {}) {
    if (suppressUrlSync) return;
    const preservedPendingTplId = (templateId === undefined && presetId === undefined && !activeTemplateId && pendingBootTemplateId && !bootIdbHydrated)
      ? pendingBootTemplateId
      : null;
    const resolvedTemplateId = templateId !== undefined
      ? templateId
      : (preservedPendingTplId || ((presetId === null || presetId === undefined) && (activeTemplateId || assembly.parts.length > 0) ? activeTemplateId : null));
    const isEmpty = empty !== undefined ? Boolean(empty) : (!resolvedTemplateId && assembly.parts.length === 0);
    const activePresetId = resolvedTemplateId
      ? null
      : (presetId !== undefined
        ? presetId
        : (presets.some((p) => p.id === assembly.id) ? assembly.id : null));
    const isSim = sim !== undefined ? Boolean(sim) : (mode === 'simulate');
    const mpSt = mp ? mp.getStatus() : null;
    try {
      const nextHref = buildWorkshopPresetUrl(window.location.href, {
        presetId: activePresetId,
        templateId: resolvedTemplateId,
        empty: isEmpty,
        sim: isSim,
        dtSec: simDtSec,
        scaleM: workingScaleM,
        emSensor: emSensorState,
        roomId: mpSt?.connected ? mpSt.roomId : '',
        relayUrl: mpSt?.connected ? mpSt.relayUrl : '',
        benchMode: mpSt?.connected ? mpSt.workMode : 'shared'
      });
      if (nextHref !== window.location.href) {
        window.history.replaceState(null, '', nextHref);
      }
    } catch {
      // Sandboxed iframes or non-history origins: ignore gracefully
    }
    syncPresetLinksUi(activePresetId, resolvedTemplateId);
  }

  function getEffectiveDtScaleM() {
    const shCfg = session?.selfGravitatingHydro?.config || compiledPreview?.selfGravitatingHydroConfig;
    const sc = session?.scaleChart || compiledPreview?.scaleChart;
    if (shCfg && Number.isFinite(shCfg.boundingRadiusM) && shCfg.boundingRadiusM > 0) {
      const chartSpan = (sc && !sc.isIdentityChart && Number.isFinite(sc.chartScaleM) && sc.chartScaleM > 0)
        ? sc.chartScaleM
        : 0;
      return clampWorkshopScaleM(Math.max(shCfg.boundingRadiusM * 2.0, chartSpan));
    }
    if (sc && !sc.isIdentityChart && Number.isFinite(sc.chartScaleM) && sc.chartScaleM > 0) {
      return clampWorkshopScaleM(Math.max(workingScaleM, sc.chartScaleM));
    }
    // Star Spec Camera-Invariance: zooming out to inspect downrange structures on a lab-core (L=0) assembly
    // must NOT silently switch the dt slider into a 200 ms geo regime that the L=0 solver clamps back to 25 ms!
    if (assembly.parts.length > 0 && sc && sc.isIdentityChart) {
      return 1.0;
    }
    return clampWorkshopScaleM(workingScaleM);
  }

  let activeDtBounds = getWorkshopSimDtBoundsForScale(getEffectiveDtScaleM());
  if (!urlOpts.hasCustomDt && !activeDtBounds.isLab) {
    simDtSec = activeDtBounds.defaultS;
  }
  function dtSecToSliderPos(dtS) {
    const lo = Math.log(activeDtBounds.minS);
    const hi = Math.log(activeDtBounds.maxS);
    const safe = Math.max(activeDtBounds.minS, Math.min(activeDtBounds.maxS, Number(dtS) || activeDtBounds.defaultS));
    return Math.round(((Math.log(safe) - lo) / Math.max(1e-6, hi - lo)) * 1000);
  }
  function sliderPosToDtSec(pos) {
    const lo = Math.log(activeDtBounds.minS);
    const hi = Math.log(activeDtBounds.maxS);
    const frac = Math.max(0, Math.min(1, Number(pos) / 1000));
    return clampWorkshopSimDtS(Math.exp(lo + frac * (hi - lo)), { allowExtended: true });
  }
  function renderDtPresetButtons() {
    if (!dtPresets) return;
    const btns = Array.from(dtPresets.querySelectorAll('button'));
    const list = activeDtBounds.presets || [];
    for (let i = 0; i < btns.length && i < list.length; i += 1) {
      const btn = btns[i];
      const spec = list[i];
      btn.textContent = spec.label;
      btn.title = spec.title;
      btn.setAttribute('data-dt-s', String(spec.dtS));
      if (spec.dtMs != null) btn.setAttribute('data-dt-ms', String(spec.dtMs));
      else btn.removeAttribute('data-dt-ms');
    }
    if (rngSimDt) {
      rngSimDt.setAttribute(
        'aria-label',
        `Simulation Time Step dt (${formatSiTimeS(activeDtBounds.minS)} to ${formatSiTimeS(activeDtBounds.maxS)})`
      );
    }
  }
  function syncSimDtUi() {
    const dtLabel = formatWorkshopSimDtLabel(simDtSec);
    if (valSimDt) valSimDt.textContent = dtLabel;
    if (simBarDtBadge) simBarDtBadge.textContent = `dt: ${dtLabel}`;
    if (rngSimDt) rngSimDt.value = String(dtSecToSliderPos(simDtSec));
    if (inpSimDt && document.activeElement !== inpSimDt) {
      inpSimDt.value = formatWorkshopSimDtQueryParam(simDtSec);
    }
    if (dtPresets) {
      for (const btn of dtPresets.querySelectorAll('button')) {
        const rawS = btn.getAttribute('data-dt-s');
        const rawMs = btn.getAttribute('data-dt-ms');
        const targetS = rawS !== null ? Number(rawS) : (rawMs !== null ? Number(rawMs) * 1e-3 : NaN);
        const isActive = Number.isFinite(targetS) && targetS > 0 && Math.abs(Math.log(simDtSec / targetS)) < 0.08;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }
    }
  }
  function syncSimDtScaleProfile({ autoAdoptDefault = false, forceReset = false } = {}) {
    const isIcfActive = Boolean(
      (session?.icfHydro || compiledPreview?.activePhysics?.icfRadiationHydro)
      && !compiledPreview?.activePhysics?.selfGravitatingHydro
    );
    const nextBounds = isIcfActive
      ? Object.freeze({
        regimeId: 'icf-ns',
        isLab: false,
        minS: 1e-11,
        maxS: 5e-9,
        defaultS: 1.0e-10,
        presets: Object.freeze([
          Object.freeze({ label: '50ps', dtS: 5e-11, dtMs: null, title: '50 ps ultra slow-motion (ablation front)' }),
          Object.freeze({ label: '100ps', dtS: 1.0e-10, dtMs: null, title: '100 ps per step (ICF implosion & bang time)' }),
          Object.freeze({ label: '0.5ns', dtS: 5e-10, dtMs: null, title: '0.5 ns per step' }),
          Object.freeze({ label: '1ns', dtS: 1e-9, dtMs: null, title: '1.0 ns per step (fast post-ignition blast)' })
        ])
      })
      : getWorkshopSimDtBoundsForScale(getEffectiveDtScaleM());
    const changedRegime = nextBounds.regimeId !== activeDtBounds.regimeId;
    activeDtBounds = nextBounds;
    if (changedRegime || forceReset) {
      renderDtPresetButtons();
      if ((autoAdoptDefault && !userPinnedDt) || forceReset) {
        simDtSec = nextBounds.defaultS;
      }
    }
    syncSimDtUi();
  }
  function setSimDt(nextDtSec, { syncUrl = true, pin = true } = {}) {
    const safe = clampWorkshopSimDtS(nextDtSec, { allowExtended: true });
    simDtSec = safe;
    if (pin) userPinnedDt = true;
    // Expand active slider bounds smoothly if user explicitly entered a dt outside current scale regime
    if (safe < activeDtBounds.minS || safe > activeDtBounds.maxS) {
      activeDtBounds = Object.freeze({
        ...activeDtBounds,
        minS: Math.min(activeDtBounds.minS, safe),
        maxS: Math.max(activeDtBounds.maxS, safe)
      });
    }
    syncSimDtUi();
    if (syncUrl) syncBrowserUrl({});
    return simDtSec;
  }
  renderDtPresetButtons();
  syncSimDtUi();

  let mp = null;
  let mpUi = null;
  let fullLawModal = null;
  let applyingRemoteSync = false;
  let lastPresencePubMs = 0;
  let lastLiveStatePubMs = 0;

  function updateHudPhysicsText(comp, tel = null) {
    if (!comp || !hudPhysics) return;
    const ap = tel?.activePhysicsLive || comp.activePhysics || {};
    const cp = comp.activePhysics || {};
    const laws = [];
    if (ap.icfRadiationHydro) {
      laws.push('X-RAY RAD', ap.icfRadiationHydro && !cp.icfRadiationHydro ? 'ICF-HYDRO⚡' : 'ICF-HYDRO', 'BOSCH-HALE D-D');
    }
    if (ap.selfGravitatingHydro) {
      const reg = ap.astroRegime;
      if (reg === 'protoplanetary-disk') laws.push('PROTO-DISK', 'SNOW-LINE', 'ACCRETION');
      else if (reg === 'galactic-pm') laws.push('SS-MULTIPOLE', 'NFW-DM', 'SMBH');
      else if (reg === 'cosmology-treepm') laws.push('FLRW-TREEPM', '3D-FFT', 'P(k)');
      else laws.push('SS-GRAV', 'HYDRO', 'EOS', 'FUSION');
    }
    if (comp.bodyCount > 0 || !ap.selfGravitatingHydro) {
      laws.push('PPF');
    }
    if (comp.bodyCount > 0 && comp.scaleChart && comp.scaleChart.selfGravityGChart > 0) laws.push('GRAV');
    if (ap.em) {
      laws.push(!cp.em ? 'EM/MHD⚡' : 'EM/MHD');
    }
    if (ap.neutronics) {
      laws.push(!cp.neutronics ? 'NUC-2G⚡' : 'NUC-2G');
    }
    if (ap.fluid) {
      laws.push(!cp.fluid ? 'FVM-FSI⚡' : 'FVM-FSI');
    }
    if (ap.plasma) {
      laws.push(!cp.plasma ? 'BOSCH-HALE⚡' : 'BOSCH-HALE');
    }
    hudPhysics.textContent = `LAWS: ${laws.join(' + ')}`;
  }

  function recompilePreview() {
    compiledPreview = compileWorkshopAssembly(assembly);
    const splitCnt = compiledPreview.disconnectedWeldSplits?.length || 0;
    const cloudCnt = compiledPreview.selfGravitatingHydroParts?.length || 0;
    const icfCnt = compiledPreview.icfHydroParts?.length || 0;
    const cloudTag = cloudCnt > 0
      ? ` · CLOUDS: ${cloudCnt}`
      : (icfCnt > 0 ? ` · ICF: ${icfCnt}` : '');
    hudBodies.textContent = splitCnt > 0
      ? `BODIES: ${compiledPreview.bodyCount} · PRIMS: ${compiledPreview.subCount}${cloudTag} · ${splitCnt} UNTOUCHED SPLIT`
      : `BODIES: ${compiledPreview.bodyCount} · PRIMS: ${compiledPreview.subCount}${cloudTag}`;
    const liveTel = mode === 'simulate' && session ? session.getTelemetry() : null;
    updateHudPhysicsText(compiledPreview, liveTel);
    syncScaleUi();
    syncSimDtScaleProfile({ autoAdoptDefault: mode === 'build' });
    presetDesc.textContent = assembly.description || 'Pure material primitives — zero role tags, zero abstract joints.';
    if (assembly.eshkolClosure) {
      const c = assembly.eshkolClosure;
      const errPct = (c.maxRelError * 100).toFixed(2);
      const poolNote = c.peerComputePool?.usedPool
        ? ` · Pool ${c.peerComputePool.remoteCount}R/${c.peerComputePool.localCount}L`
        : '';
      eshkolStatus.textContent = c.certifiedWithinTolerance === true
        ? `Eshkol Tier-1: ${c.observable}(${c.axisName} ∈ [${fmtNum(c.validityBox[0], 0)}, ${fmtNum(c.validityBox[1], 0)}]) deg ${c.degree}, err ${errPct}%${poolNote} (sciVal=false)`
        : `WARN: UNCERTIFIED Eshkol fit — ${c.observable} err ${errPct}% > 25% (fail-closed to GPU PDEs, sciVal=false)`;
    } else {
      eshkolStatus.textContent = 'No distilled Tier-1 closure attached yet (runs full GPU PDEs).';
    }
    if (mode === 'build') {
      resetTelemetryDomToBuildPreview();
    }
    syncEnvControlsFromAssembly();
    renderEntityLawGraph(liveTel, { force: true });
    fullLawModal?.refresh?.({ force: false, tel: liveTel });
  }

  let rightDockTab = 'inspector';
  let selectedLawNodeId = 'neutronics-2g';
  let lastLawGraphRenderMs = 0;

  function syncEnvControlsFromAssembly() {
    const resolvedEnv = resolveWorkshopEnvironmentSettings(assembly);
    if (selEnv && selEnv.value !== resolvedEnv.id) selEnv.value = resolvedEnv.id;
    if (chkEnvFloor) chkEnvFloor.checked = Boolean(resolvedEnv.floorEnabled);
    if (chkEnvGravity) chkEnvGravity.checked = Boolean(resolvedEnv.gravityEnabled);
  }

  function syncEmSensorBadges() {
    const shortLbl = formatEmSensorShortBadge(emSensorState);
    const flBadge = emFieldLinesState.enabled
      ? (emFieldLinesState.mode === 'b' ? '·B' : (emFieldLinesState.mode === 'j' ? '·J' : '·B+J'))
      : '';
    const dkBadge = lightsOutState ? '·🌙' : '';
    if (tabEmBadge) tabEmBadge.textContent = `${shortLbl}${flBadge}${dkBadge}`;
    if (emCardBadge) emCardBadge.textContent = `${shortLbl}${flBadge}${dkBadge}`;
    if (hudEm) {
      hudEm.textContent = emFieldLinesState.enabled
        ? `🌈 EM: ${shortLbl} · 🧲 ${emFieldLinesState.mode.toUpperCase()}${dkBadge}`
        : `🌈 EM: ${shortLbl}${dkBadge}`;
      hudEm.classList.toggle('active', Boolean(emSensorState.active || emFieldLinesState.enabled || lightsOutState));
    }
  }

  function applyLightsOutState(nextOut, { syncWidget = true } = {}) {
    lightsOutState = Boolean(nextOut);
    if (syncWidget && emSensorWidget && typeof emSensorWidget.setLightsOutState === 'function') {
      emSensorWidget.setLightsOutState(lightsOutState, { silent: true });
    }
    syncEmSensorBadges();
    renderCurrentFrame();
    return lightsOutState;
  }

  function applyBlackbodyLightsState(nextOn, { syncWidget = true } = {}) {
    blackbodyLightsState = Boolean(nextOn);
    if (syncWidget && emSensorWidget && typeof emSensorWidget.setBlackbodyLightsState === 'function') {
      emSensorWidget.setBlackbodyLightsState(blackbodyLightsState, { silent: true });
    }
    syncEmSensorBadges();
    renderCurrentFrame();
    return blackbodyLightsState;
  }

  function applyEmFieldLinesState(nextFl, { syncWidget = true } = {}) {
    if (!nextFl) return { ...emFieldLinesState };
    emFieldLinesState = {
      enabled: nextFl.enabled !== undefined ? Boolean(nextFl.enabled) : emFieldLinesState.enabled,
      mode: (nextFl.mode === 'b' || nextFl.mode === 'j' || nextFl.mode === 'both') ? nextFl.mode : emFieldLinesState.mode
    };
    if (syncWidget && emSensorWidget && typeof emSensorWidget.setFieldLinesState === 'function') {
      emSensorWidget.setFieldLinesState(emFieldLinesState, { silent: true });
    }
    syncEmSensorBadges();
    renderCurrentFrame();
    return { ...emFieldLinesState };
  }

  function applyEmSensorState(nextState, { syncUrl = true, syncWidget = true } = {}) {
    emSensorState = normalizeEmSensorWindow(nextState.log10LambdaMin, nextState.log10LambdaMax, {
      active: nextState.active,
      preset: nextState.preset,
      gain: nextState.gain
    });
    if (syncWidget && emSensorWidget) {
      emSensorWidget.setState(emSensorState, { silent: true });
    }
    syncEmSensorBadges();
    if (syncUrl) syncBrowserUrl({});
    renderCurrentFrame();
    return { ...emSensorState };
  }

  function setEmSensorWindow(minLog10, maxLog10, { active = null, preset = 'custom', gain = emSensorState.gain, syncUrl = true } = {}) {
    const next = normalizeEmSensorWindow(minLog10, maxLog10, { active, preset, gain });
    return applyEmSensorState(next, { syncUrl, syncWidget: true });
  }

  function setEmSensorPreset(key, { gain = emSensorState.gain, syncUrl = true } = {}) {
    const next = resolveEmSensorPreset(key, { gain });
    if (!next) return { ...emSensorState };
    return applyEmSensorState(next, { syncUrl, syncWidget: true });
  }

  if (emSensorMount) {
    emSensorWidget = mountEmSpectrumSensorWidget(emSensorMount, {
      initialState: emSensorState,
      showGain: true,
      idPrefix: 'ws-em',
      fieldLines: {
        enabled: emFieldLinesState.enabled,
        mode: emFieldLinesState.mode,
        hint: 'Live 3D GPU streamlines (Simulate): B (cyan→gold) · J (magenta→amber) with polarity arrows',
        onChange: (nextFl) => {
          applyEmFieldLinesState(nextFl, { syncWidget: false });
        }
      },
      roomLights: {
        lightsOut: lightsOutState,
        onChange: (isOut) => {
          applyLightsOutState(isOut, { syncWidget: false });
        }
      },
      blackbodyLights: {
        enabled: blackbodyLightsState,
        onChange: (isOn) => {
          applyBlackbodyLightsState(isOn, { syncWidget: false });
        }
      },
      tipText: 'Observatory Tip: Switch to 🔥 Thermal IR to see warm solids, friction & plumes; 🔭 JWST IR to pierce smoke & dust clouds; ☢️ X-Ray / γ to radiograph live fission & fusion cores through steel vessels; 📡 21cm Radio for live |J|/|B| coils & neutral H I; 🌌 CMB μW for cosmological T_CMB(z).',
      onChange: (next) => {
        applyEmSensorState(next, { syncUrl: true, syncWidget: false });
      }
    });
  }
  syncEmSensorBadges();

  function syncScaleLabBadges(st = null) {
    const cur = st || scaleLabCtrl?.getState?.();
    const label = cur?.active
      ? (cur.domain === 'materials' ? 'MAT' : (cur.domain === 'organic' ? 'ORG' : (cur.domain === 'nuclear' ? 'NUC' : 'BIO')))
      : 'OFF';
    if (tabScaleLabBadge) tabScaleLabBadge.textContent = label;
    if (scaleLabCardBadge) scaleLabCardBadge.textContent = cur?.active ? `${label} · LIVE` : 'OFF';
  }

  function setRightDockTab(nextTab) {
    const raw = String(nextTab || '').toLowerCase();
    rightDockTab = (raw === 'laws' || raw === 'law-graph')
      ? 'laws'
      : ((raw === 'em' || raw === 'view')
        ? 'em'
        : ((raw === 'scale-lab' || raw === 'labs') ? 'scale-lab' : 'inspector'));
    const isInsp = rightDockTab === 'inspector';
    const isLaws = rightDockTab === 'laws';
    const isEm = rightDockTab === 'em';
    const isSlab = rightDockTab === 'scale-lab';
    tabBtnInspector?.classList.toggle('active', isInsp);
    tabBtnLawGraph?.classList.toggle('active', isLaws);
    tabBtnEm?.classList.toggle('active', isEm);
    tabBtnScaleLab?.classList.toggle('active', isSlab);
    tabBtnInspector?.setAttribute('aria-selected', isInsp ? 'true' : 'false');
    tabBtnLawGraph?.setAttribute('aria-selected', isLaws ? 'true' : 'false');
    tabBtnEm?.setAttribute('aria-selected', isEm ? 'true' : 'false');
    tabBtnScaleLab?.setAttribute('aria-selected', isSlab ? 'true' : 'false');
    paneSim?.classList.toggle('hidden', !isInsp);
    paneEm?.classList.toggle('hidden', !isEm);
    paneLaws?.classList.toggle('hidden', !isLaws);
    paneLabs?.classList.toggle('hidden', !isSlab);
    cardLawGraph?.classList.toggle('hidden', !isLaws);
    cardEmSensor?.classList.toggle('hidden', !isEm);
    cardScaleLab?.classList.toggle('hidden', !isSlab);
    if (isLaws) {
      renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
    }
  }

  function getActiveLawGraphPartIdx() {
    if (mode === 'simulate' && simTrackTarget && Number.isInteger(simTrackTarget.partIdx) && simTrackTarget.partIdx >= 0 && simTrackTarget.partIdx < assembly.parts.length) {
      return simTrackTarget.partIdx;
    }
    if (Number.isInteger(selectedIdx) && selectedIdx >= 0 && selectedIdx < assembly.parts.length) {
      return selectedIdx;
    }
    return -1;
  }

  function computeCurrentFullLawGraph(partIdxOverride = -1, telOverride = null) {
    const comp = (mode === 'simulate' && session?.compiled) ? session.compiled : compiledPreview;
    const pIdx = Number.isInteger(partIdxOverride) ? partIdxOverride : -1;
    const tel = telOverride ?? (mode === 'simulate' && session ? session.getTelemetry() : null);
    const envLive = (mode === 'simulate' && session && typeof session.getEnvironment === 'function')
      ? {
        floorEnabled: session.getEnvironment().floorEnabled,
        gravityEnabled: session.getEnvironment().gravityEnabled
      }
      : {
        floorEnabled: typeof assembly.floorEnabled === 'boolean' ? assembly.floorEnabled : undefined,
        gravityEnabled: typeof assembly.gravityEnabled === 'boolean' ? assembly.gravityEnabled : undefined
      };
    const mpStatus = mp ? mp.getStatus() : null;
    return inspectWorkshopFullLawGraph(comp, pIdx, tel, envLive, mpStatus);
  }

  function computeCurrentEntityLawGraph(partIdxOverride = null, telOverride = null) {
    const comp = (mode === 'simulate' && session?.compiled) ? session.compiled : compiledPreview;
    const pIdx = Number.isInteger(partIdxOverride) ? partIdxOverride : getActiveLawGraphPartIdx();
    const tel = telOverride ?? (mode === 'simulate' && session ? session.getTelemetry() : null);
    const envLive = (mode === 'simulate' && session && typeof session.getEnvironment === 'function')
      ? {
        floorEnabled: session.getEnvironment().floorEnabled,
        gravityEnabled: session.getEnvironment().gravityEnabled
      }
      : {
        floorEnabled: typeof assembly.floorEnabled === 'boolean' ? assembly.floorEnabled : undefined,
        gravityEnabled: typeof assembly.gravityEnabled === 'boolean' ? assembly.gravityEnabled : undefined
      };
    return inspectWorkshopEntityLawGraph(comp, pIdx, tel, envLive);
  }

  function renderLawGraphDetailBox(graph) {
    if (!lawGraphDetail || !graph?.nodes?.length) return;
    let node = graph.nodes.find((n) => n.id === selectedLawNodeId) || null;
    if (!node) {
      node = graph.nodes.find((n) => n.activeForEntity && n.id !== 'gate1-mat' && n.id !== 'ss-atlas') || graph.nodes[0];
      selectedLawNodeId = node.id;
    }
    lawGraphDetail.replaceChildren();
    const hdr = el('div', { class: 'law-graph-detail-hdr' });
    hdr.appendChild(el('span', {}, node.label));
    const pillText = node.status === 'active'
      ? (node.dynamicWake ? '⚡ WAKE' : 'ACTIVE')
      : (node.status === 'scene' ? 'SCENE' : (node.armed ? 'ARMED' : 'DORMANT'));
    hdr.appendChild(el('span', { class: `law-status-pill ${node.status}${node.armed ? ' armed' : ''}` }, pillText));
    lawGraphDetail.appendChild(hdr);
    lawGraphDetail.appendChild(el('div', { class: 'note-muted' }, node.reason));
    if (Array.isArray(node.metrics) && node.metrics.length > 0) {
      const mg = el('div', { class: 'law-metrics-grid' });
      for (const m of node.metrics) {
        const cell = el('div', { class: 'law-metric-cell' });
        cell.appendChild(el('span', { class: 'tel-k' }, m.k));
        cell.appendChild(el('span', { class: 'tel-v', style: 'font-size:10px;' }, m.v));
        mg.appendChild(cell);
      }
      lawGraphDetail.appendChild(mg);
    }
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = String(text);
    return node;
  }

  function renderEntityLawGraph(tel = null, { force = false } = {}) {
    const nowMs = performance.now();
    if (!force && rightDockTab === 'laws' && (nowMs - lastLawGraphRenderMs) < 220) {
      return;
    }
    const graph = computeCurrentEntityLawGraph(null, tel);
    if (tabLawCount) {
      tabLawCount.textContent = `${graph.activeCount}/${graph.totalCount}`;
    }
    if (lawGraphEntityBadge) {
      lawGraphEntityBadge.textContent = String(graph.entityLabel || 'Scene').slice(0, 24);
    }
    if (rightDockTab !== 'laws' || !lawGraphSvg) return;
    lastLawGraphRenderMs = nowMs;

    if (!graph.nodes.some((n) => n.id === selectedLawNodeId)) {
      const defNode = graph.nodes.find((n) => n.activeForEntity && n.id !== 'gate1-mat' && n.id !== 'ss-atlas') || graph.nodes[0];
      if (defNode) selectedLawNodeId = defNode.id;
    }

    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    const NODE_W = 82;
    const NODE_H = 38;
    lawGraphSvg.replaceChildren();

    const edgeLayer = svgEl('g', { class: 'lg-edges' });
    for (const edge of graph.edges) {
      const src = byId.get(edge.from);
      const dst = byId.get(edge.to);
      if (!src || !dst) continue;
      const sx = src.x;
      const sy = src.y + (dst.y > src.y ? NODE_H * 0.5 : (dst.y < src.y ? -NODE_H * 0.5 : 0));
      const tx = dst.x;
      const ty = dst.y + (dst.y > src.y ? -NODE_H * 0.5 : (dst.y < src.y ? NODE_H * 0.5 : 0));
      const cy = 0.5 * (sy + ty);
      const d = Math.abs(src.y - dst.y) < 1
        ? `M ${src.x + (dst.x > src.x ? NODE_W * 0.5 : -NODE_W * 0.5)} ${src.y} L ${dst.x + (dst.x > src.x ? -NODE_W * 0.5 : NODE_W * 0.5)} ${dst.y}`
        : `M ${sx} ${sy} C ${sx} ${cy}, ${tx} ${cy}, ${tx} ${ty}`;
      const cls = edge.active ? 'lg-edge active' : (edge.sceneActive ? 'lg-edge scene' : 'lg-edge');
      edgeLayer.appendChild(svgEl('path', { class: cls, d }));
    }
    lawGraphSvg.appendChild(edgeLayer);

    const nodeLayer = svgEl('g', { class: 'lg-nodes' });
    for (const n of graph.nodes) {
      const cls = `lg-node ${n.status}${n.armed ? ' armed' : ''}${n.dynamicWake ? ' wake' : ''}${n.id === selectedLawNodeId ? ' selected' : ''}`;
      const g = svgEl('g', {
        class: cls,
        'data-law-node-id': n.id,
        'data-law-status': n.status,
        tabindex: '0',
        role: 'button',
        'aria-label': `${n.label}: ${n.status}`
      });
      g.appendChild(svgEl('rect', {
        x: n.x - NODE_W * 0.5,
        y: n.y - NODE_H * 0.5,
        width: NODE_W,
        height: NODE_H
      }));
      g.appendChild(svgEl('text', { class: 'lg-title', x: n.x, y: n.y - 3 }, n.shortLabel));
      g.appendChild(svgEl('text', { class: 'lg-sub', x: n.x, y: n.y + 11 }, String(n.summary || '').slice(0, 14)));
      g.addEventListener('click', () => {
        selectedLawNodeId = n.id;
        renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
      });
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectedLawNodeId = n.id;
          renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
        }
      });
      nodeLayer.appendChild(g);
    }
    lawGraphSvg.appendChild(nodeLayer);
    renderLawGraphDetailBox(graph);
  }

  function markAssemblyMutated({ restartIfSim = false, refreshList = false, refreshInspector = true } = {}) {
    assembly.eshkolClosure = null;
    assemblyEpoch += 1;
    recompilePreview();
    if (refreshList) renderPartsList();
    if (refreshInspector) syncInspectorFromSelection();
    if (restartIfSim && mode === 'simulate') restartSimulation();
    if (!applyingRemoteSync && mp && mp.getStatus().connected) {
      mp.publishAssemblyEdit(assembly, { reason: 'local-edit' });
    }
  }

  function syncSelectionStatusUi() {
    if (partsCountBadge) {
      partsCountBadge.textContent = multiSelected.size > 1
        ? `${multiSelected.size}/${assembly.parts.length}`
        : String(assembly.parts.length);
    }
    if (btnMobileParts) {
      btnMobileParts.textContent = assembly.parts.length > 0 ? `Build (${assembly.parts.length})` : 'Build';
    }
    if (inspectorSelBadge) {
      if (multiSelected.size > 1) {
        inspectorSelBadge.textContent = `${multiSelected.size} sel`;
        inspectorSelBadge.classList.remove('hidden');
      } else {
        inspectorSelBadge.classList.add('hidden');
      }
    }
    const statusEl = $('wings-sel-status');
    if (statusEl && mode === 'build' && wingsCtrl?.getSelectionMode?.() === 'body') {
      if (multiSelected.size > 1) {
        statusEl.textContent = `${multiSelected.size} parts selected · Gizmo moves group`;
      } else if (boxSelectToolActive) {
        statusEl.textContent = 'Box Select · Drag rect (Shift add, Ctrl toggle)';
      }
    }
    scaleLabCtrl?.refreshForScaleAndPart?.({ allowAutoActivate: false });
    syncClipboardButtonsUi();
  }

  function syncClipboardButtonsUi() {
    const hasSel = multiSelected.size > 0 || (selectedIdx >= 0 && selectedIdx < assembly.parts.length);
    if (btnCopyPart) btnCopyPart.disabled = !hasSel;
    if (btnPastePart) btnPastePart.disabled = !(partsClipboard && Array.isArray(partsClipboard.parts) && partsClipboard.parts.length > 0);
  }

  function setBoxSelectTool(active) {
    boxSelectToolActive = Boolean(active);
    if (btnToolBoxSelect) {
      btnToolBoxSelect.classList.toggle('active', boxSelectToolActive);
      btnToolBoxSelect.setAttribute('aria-pressed', boxSelectToolActive ? 'true' : 'false');
    }
    updateCanvasCursor();
    syncSelectionStatusUi();
    return boxSelectToolActive;
  }

  function clearSelection() {
    flushActiveInspectorEdit();
    selectedIdx = -1;
    selectionAnchorIdx = -1;
    multiSelected.clear();
    renderPartsList();
    syncInspectorFromSelection();
    syncSelectionStatusUi();
  }

  function selectPartIndices(indices, primaryIdx = null) {
    flushActiveInspectorEdit();
    multiSelected.clear();
    for (const raw of indices || []) {
      const idx = raw | 0;
      if (idx >= 0 && idx < assembly.parts.length) multiSelected.add(idx);
    }
    if (multiSelected.size === 0) {
      selectedIdx = -1;
      selectionAnchorIdx = -1;
    } else if (Number.isInteger(primaryIdx) && multiSelected.has(primaryIdx)) {
      selectedIdx = primaryIdx;
      selectionAnchorIdx = primaryIdx;
    } else {
      selectedIdx = [...multiSelected][multiSelected.size - 1];
      selectionAnchorIdx = selectedIdx;
    }
    renderPartsList();
    syncInspectorFromSelection();
    syncSelectionStatusUi();
  }

  function selectPartIndex(idx, { multi = false, mode: selModeOpt = null } = {}) {
    if (idx < 0 || idx >= assembly.parts.length) return;
    flushActiveInspectorEdit();
    const effMode = selModeOpt || (multi ? 'toggle' : 'replace');
    if (effMode === 'toggle') {
      if (multiSelected.has(idx)) {
        multiSelected.delete(idx);
        if (selectedIdx === idx) {
          selectedIdx = multiSelected.size > 0 ? [...multiSelected][multiSelected.size - 1] : -1;
        }
      } else {
        multiSelected.add(idx);
        selectedIdx = idx;
      }
      selectionAnchorIdx = idx;
    } else if (effMode === 'add') {
      multiSelected.add(idx);
      selectedIdx = idx;
      if (selectionAnchorIdx < 0) selectionAnchorIdx = idx;
    } else if (effMode === 'range') {
      const anchor = (selectionAnchorIdx >= 0 && selectionAnchorIdx < assembly.parts.length)
        ? selectionAnchorIdx
        : (selectedIdx >= 0 ? selectedIdx : idx);
      const lo = Math.min(anchor, idx);
      const hi = Math.max(anchor, idx);
      for (let k = lo; k <= hi; k += 1) multiSelected.add(k);
      selectedIdx = idx;
    } else {
      prevSelectedIdx = selectedIdx;
      selectedIdx = idx;
      selectionAnchorIdx = idx;
      multiSelected.clear();
      multiSelected.add(idx);
    }
    renderPartsList();
    syncInspectorFromSelection();
    syncSelectionStatusUi();
  }

  function getSelectionGizmoPos() {
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length);
    if (idxs.length === 0) {
      return (selectedIdx >= 0 && selectedIdx < assembly.parts.length) ? [...assembly.parts[selectedIdx].pos] : null;
    }
    if (idxs.length === 1) {
      return [...assembly.parts[idxs[0]].pos];
    }
    let cx = 0, cy = 0, cz = 0;
    for (const i of idxs) {
      cx += assembly.parts[i].pos[0];
      cy += assembly.parts[i].pos[1];
      cz += assembly.parts[i].pos[2];
    }
    const inv = 1 / idxs.length;
    return [cx * inv, cy * inv, cz * inv];
  }

  function syncHudTrackChip() {
    if (!hudTrack) return;
    if (mode === 'simulate' && simTrackTarget) {
      const lbl = String(simTrackTarget.label || `Part ${(simTrackTarget.partIdx ?? 0) + 1}`).slice(0, 28);
      hudTrack.textContent = `LOCK: ${lbl} ×`;
      hudTrack.classList.remove('hidden');
      hudTrackZoom?.classList.remove('hidden');
    } else {
      hudTrack.textContent = '';
      hudTrack.classList.add('hidden');
      hudTrackZoom?.classList.add('hidden');
    }
  }

  function resolveSimTrackWorldState(track) {
    if (!track || !session) return null;
    const comp = session.compiled || compiledPreview;
    const tel = session.getTelemetry?.();
    if (!comp || !tel) return null;
    if (track.kind === 'icf') {
      const icfParts = Array.isArray(comp.icfHydroParts) ? comp.icfHydroParts : [];
      const ii = Number.isInteger(track.icfIdx) && track.icfIdx >= 0 && track.icfIdx < icfParts.length
        ? track.icfIdx
        : icfParts.findIndex((ip) => ip.origPartIndex === track.partIdx);
      const ip = ii >= 0 ? icfParts[ii] : null;
      if (!ip) return null;
      const icfTel = tel.icfHydro || null;
      const pos = icfParts.length === 1 && Array.isArray(icfTel?.liveComSiM) ? [...icfTel.liveComSiM] : [...ip.pos];
      const boundRSi = Math.max(1e-6, icfParts.length === 1 && Number.isFinite(icfTel?.liveRadiusM) ? icfTel.liveRadiusM : ip.boundRSi);
      return {
        pos,
        boundRSi,
        label: ip.name || 'ICF Target'
      };
    }
    if (track.kind === 'hydro') {
      const hydroParts = Array.isArray(comp.selfGravitatingHydroParts) ? comp.selfGravitatingHydroParts : [];
      const hi = Number.isInteger(track.hydroIdx) && track.hydroIdx >= 0 && track.hydroIdx < hydroParts.length
        ? track.hydroIdx
        : hydroParts.findIndex((gp) => gp.origPartIndex === track.partIdx);
      const gp = hi >= 0 ? hydroParts[hi] : null;
      if (!gp) return null;
      const cloud = resolveSimulatedHydroCloudState(
        gp,
        hi,
        hydroParts,
        tel.stellarHydro || null,
        tel.simTimeS || 0,
        assembly.parts
      );
      if (!cloud) return null;
      return { pos: cloud.pos, boundRSi: cloud.boundRSi, intact: true };
    }
    const subs = Array.isArray(comp.subPrims) ? comp.subPrims : [];
    const sub = (Number.isInteger(track.subIdx) && track.subIdx >= 0 && track.subIdx < subs.length)
      ? subs[track.subIdx]
      : subs.find((s) => (Number.isInteger(s.origPartIndex) ? s.origPartIndex : s.partIndex) === track.partIdx);
    if (!sub) return null;
    const bSt = Array.isArray(tel.bodies) ? tel.bodies[sub.bodyIdx] : null;
    if (!bSt) return null;
    if (Number.isFinite(bSt.intactFrac) && bSt.intactFrac < 0.05) {
      return { pos: [...(track.lastPos || bSt.pos)], boundRSi: track.boundRSi || 0.2, intact: false };
    }
    const chartScaleM = Number.isFinite(comp.scaleChart?.chartScaleM) && comp.scaleChart.chartScaleM > 0
      ? comp.scaleChart.chartScaleM
      : 1.0;
    const pose = resolveSimulatedSubWorldPose(sub, bSt, { chartScaleM });
    if (!pose) return null;
    return { pos: pose.pos, boundRSi: pose.boundRSi, intact: true };
  }

  function clearSimTrackTarget({ silent = true } = {}) {
    const had = Boolean(simTrackTarget);
    simTrackTarget = null;
    simTrackDesiredDist = null;
    syncHudTrackChip();
    renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
    if (had && !silent) {
      showToast('Camera unlocked', 1400);
    }
  }

  function lockSimTrackOnTarget(hit, { frame = false, toast = true } = {}) {
    if (!hit || mode !== 'simulate' || !session) return null;
    if (Number.isInteger(hit.partIdx) && hit.partIdx >= 0 && hit.partIdx < assembly.parts.length) {
      selectPartIndex(hit.partIdx, { mode: 'replace' });
    }
    const startPos = Array.isArray(hit.pos) ? [...hit.pos] : [...camera.target];
    const boundRSi = Math.max(1e-16, Number(hit.boundRSi) || 0.25);
    const label = hit.name || assembly.parts[hit.partIdx]?.name || `Part ${(hit.partIdx ?? 0) + 1}`;
    simTrackTarget = {
      kind: hit.kind || 'sub',
      partIdx: Number.isInteger(hit.partIdx) ? hit.partIdx : -1,
      bodyIdx: Number.isInteger(hit.bodyIdx) ? hit.bodyIdx : -1,
      subIdx: Number.isInteger(hit.subIdx) ? hit.subIdx : -1,
      hydroIdx: Number.isInteger(hit.hydroIdx) ? hit.hydroIdx : -1,
      label,
      lastPos: startPos,
      smoothVel: [0, 0, 0],
      boundRSi
    };
    if (frame) {
      simTrackDesiredDist = clampWorkshopCameraDistance(
        Math.max(isLabScaleContext() ? 0.55 : (boundRSi * 3.6), boundRSi * 3.6),
        WORKSHOP_CAMERA_ABS_MAX_DIST,
        WORKSHOP_CAMERA_ABS_MIN_DIST
      );
    } else {
      simTrackDesiredDist = null;
    }
    syncHudTrackChip();
    renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
    if (toast) {
      showToast(`Tracking "${label}" — wheel to zoom, Esc or pan to unlock`, 2200);
    }
    return {
      kind: simTrackTarget.kind,
      partIdx: simTrackTarget.partIdx,
      bodyIdx: simTrackTarget.bodyIdx,
      subIdx: simTrackTarget.subIdx,
      label: simTrackTarget.label,
      pos: [...startPos]
    };
  }

  function trackPartIndex(partIdx, { frame = false, toast = true } = {}) {
    if (mode !== 'simulate' || !session || !Number.isInteger(partIdx) || partIdx < 0 || partIdx >= assembly.parts.length) {
      return null;
    }
    const comp = session.compiled || compiledPreview;
    const part = assembly.parts[partIdx];
    const subs = Array.isArray(comp?.subPrims) ? comp.subPrims : [];
    const subIdx = subs.findIndex((s) => (Number.isInteger(s.origPartIndex) ? s.origPartIndex : s.partIndex) === partIdx);
    if (subIdx >= 0) {
      const sub = subs[subIdx];
      const probe = { kind: 'sub', partIdx, bodyIdx: sub.bodyIdx, subIdx, hydroIdx: -1, lastPos: [...part.pos], boundRSi: 0.25 };
      const live = resolveSimTrackWorldState(probe);
      if (!live) return null;
      return lockSimTrackOnTarget({
        kind: 'sub',
        partIdx,
        bodyIdx: sub.bodyIdx,
        subIdx,
        hydroIdx: -1,
        pos: live.pos,
        boundRSi: live.boundRSi,
        name: part.name
      }, { frame, toast });
    }
    const hydroParts = Array.isArray(comp?.selfGravitatingHydroParts) ? comp.selfGravitatingHydroParts : [];
    const hi = hydroParts.findIndex((gp) => gp.origPartIndex === partIdx);
    if (hi >= 0) {
      const probe = { kind: 'hydro', partIdx, bodyIdx: -1, subIdx: subs.length + hi, hydroIdx: hi, lastPos: [...part.pos], boundRSi: 1e15 };
      const live = resolveSimTrackWorldState(probe);
      if (!live) return null;
      return lockSimTrackOnTarget({
        kind: 'hydro',
        partIdx,
        bodyIdx: -1,
        subIdx: subs.length + hi,
        hydroIdx: hi,
        pos: live.pos,
        boundRSi: live.boundRSi,
        name: part.name
      }, { frame, toast });
    }
    return null;
  }

  hudTrack?.addEventListener('click', () => clearSimTrackTarget({ silent: false }), { signal: sig });
  hudTrackZoom?.addEventListener('click', () => frameCameraToAssembly({ smooth: true }), { signal: sig });

  function getSelectedSubIndicesSet() {
    const out = new Set();
    if (mode === 'simulate') {
      if (simTrackTarget && Number.isInteger(simTrackTarget.subIdx) && simTrackTarget.subIdx >= 0) {
        out.add(simTrackTarget.subIdx);
      }
      return out;
    }
    if (mode !== 'build' || multiSelected.size === 0) return out;
    const subs = compiledPreview?.subPrims || [];
    for (let si = 0; si < subs.length; si += 1) {
      const pIdx = Number.isInteger(subs[si].origPartIndex) ? subs[si].origPartIndex : subs[si].partIndex;
      if (multiSelected.has(pIdx)) out.add(si);
    }
    const hydroParts = compiledPreview?.selfGravitatingHydroParts || [];
    for (let hi = 0; hi < hydroParts.length; hi += 1) {
      if (multiSelected.has(hydroParts[hi].origPartIndex)) out.add(subs.length + hi);
    }
    return out;
  }

  function computeMarqueeHitIndices(rectPx) {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, r.width);
    const h = Math.max(1, r.height);
    const aspect = Math.max(0.2, w / h);
    const x0 = Math.min(rectPx.x0, rectPx.x1);
    const x1 = Math.max(rectPx.x0, rectPx.x1);
    const y0 = Math.min(rectPx.y0, rectPx.y1);
    const y1 = Math.max(rectPx.y0, rectPx.y1);
    const cam = buildCameraViewProj(camera, aspect);
    const hits = [];
    for (let i = 0; i < assembly.parts.length; i += 1) {
      const sb = projectPartScreenBounds(assembly.parts[i], camera, aspect, w, h, cam);
      if (!sb || !sb.inFront) continue;
      if (sb.maxX >= x0 && sb.minX <= x1 && sb.maxY >= y0 && sb.minY <= y1) {
        hits.push(i);
      }
    }
    return hits;
  }

  function applyMarqueeSelection(rectPx, selectMode = 'replace') {
    flushActiveInspectorEdit();
    const hits = computeMarqueeHitIndices(rectPx);
    if (selectMode === 'replace') {
      multiSelected.clear();
      for (const idx of hits) multiSelected.add(idx);
    } else if (selectMode === 'add') {
      for (const idx of hits) multiSelected.add(idx);
    } else if (selectMode === 'toggle') {
      for (const idx of hits) {
        if (multiSelected.has(idx)) multiSelected.delete(idx);
        else multiSelected.add(idx);
      }
    }
    if (multiSelected.size === 0) {
      selectedIdx = -1;
      selectionAnchorIdx = -1;
    } else if (!multiSelected.has(selectedIdx)) {
      selectedIdx = [...multiSelected][multiSelected.size - 1];
      selectionAnchorIdx = selectedIdx;
    }
    renderPartsList();
    syncInspectorFromSelection();
    syncSelectionStatusUi();
    wingsCtrl?.onPartSelectionChanged?.();
    if (multiSelected.size > 0) {
      showToast(`Selected ${multiSelected.size} part${multiSelected.size === 1 ? '' : 's'}`, 1600);
    } else {
      showToast('Selection cleared', 1400);
    }
    return [...multiSelected].sort((a, b) => a - b);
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
    partsCountBadge.textContent = multiSelected.size > 1
      ? `${multiSelected.size}/${assembly.parts.length}`
      : String(assembly.parts.length);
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
    if (!Number.isInteger(idx)) return;
    if (ev.ctrlKey || ev.metaKey) {
      selectPartIndex(idx, { mode: 'toggle' });
    } else if (ev.shiftKey) {
      selectPartIndex(idx, { mode: 'range' });
    } else {
      selectPartIndex(idx, { mode: 'replace' });
      if (mode === 'simulate' && session) {
        trackPartIndex(idx, { frame: false, toast: true });
      }
    }
  }, { signal: sig });

  partsList.addEventListener('dblclick', (ev) => {
    const item = ev.target?.closest?.('[data-part-idx]');
    if (!item || !partsList.contains(item)) return;
    const idx = Number(item.getAttribute('data-part-idx'));
    if (!Number.isInteger(idx) || idx < 0 || idx >= assembly.parts.length) return;
    selectPartIndex(idx, { mode: 'replace' });
    if (mode === 'simulate' && session) {
      trackPartIndex(idx, { frame: true, toast: true });
    } else {
      frameCameraToAssembly();
    }
  }, { signal: sig });

  partsList.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const item = ev.target?.closest?.('[data-part-idx]');
    if (!item || !partsList.contains(item)) return;
    ev.preventDefault();
    const idx = Number(item.getAttribute('data-part-idx'));
    if (!Number.isInteger(idx)) return;
    if (ev.ctrlKey || ev.metaKey) {
      selectPartIndex(idx, { mode: 'toggle' });
    } else if (ev.shiftKey) {
      selectPartIndex(idx, { mode: 'range' });
    } else {
      selectPartIndex(idx, { mode: 'replace' });
      if (mode === 'simulate' && session) {
        trackPartIndex(idx, { frame: false, toast: true });
      }
    }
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
      renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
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
    populatePolytopeSelect(selPartPolytope, p.material, p.polytopeId || null);
    chkPartStatic.checked = Boolean(p.isStatic);
    inpPartWeld.value = p.weldGroupId || '';
    inpPx.value = formatSiInputM(p.pos[0]);
    inpPy.value = formatSiInputM(p.pos[1]);
    inpPz.value = formatSiInputM(p.pos[2]);
    inpSx.value = formatSiInputM(p.scale[0]);
    inpSy.value = formatSiInputM(p.scale[1]);
    inpSz.value = formatSiInputM(p.scale[2]);
    syncSelectionStatusUi();
    inpRx.value = String(Number(p.rotDeg[0].toFixed(1)));
    inpRy.value = String(Number(p.rotDeg[1].toFixed(1)));
    inpRz.value = String(Number(p.rotDeg[2].toFixed(1)));
    inpInner.value = String(Number(p.innerRadiusRatio.toFixed(2)));
    inpTeeth.value = String(p.teeth);
    inpTemp.value = String(Number(p.tempK.toFixed(1)));
    if (inpDensity) {
      inpDensity.value = (p.densityKgM3 != null && Number.isFinite(p.densityKgM3))
        ? p.densityKgM3.toExponential(2)
        : '';
    }
    inpWz.value = String(Number((p.initAngVel?.[2] || 0).toFixed(2)));
    inpMx.value = String(Number((p.magnetizationT?.[0] || 0).toFixed(2)));
    inpMy.value = String(Number((p.magnetizationT?.[1] || 0).toFixed(2)));
    inpMz.value = String(Number((p.magnetizationT?.[2] || 0).toFixed(2)));
    inpCoil.value = String(Math.round(p.coilCurrentA || 0));
    selCavity.value = p.cavityFill || 'none';

    const m = resolveWorkshopMaterial(p.material, p.isotope || null, p.polytopeId || null);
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

    const gasPhys = computePartGasCloudJeansPhysics(p, m, WORKSHOP_ENVIRONMENTS[assembly.environment] || null);
    const isoPrefix = m.isotope && m.nuclearClosure
      ? `${m.isotope} (${m.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${m.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV, ${m.nuclearClosure.dominantMode}) · `
      : '';
    const polyPrefix = m.polytope
      ? `Polytope ${m.polytope.id} [${m.polytope.spaceGroupSymbol}, ${m.polytope.bondingTopology}] · `
      : '';
    const cloudSuffix = gasPhys.isSelfGravitatingGasCloud
      ? ` · Self-Grav Gas Cloud: ρ=${gasPhys.densityKgM3.toExponential(2)} kg/m³ · M=${gasPhys.massSolar.toFixed(2)} M☉ (M_J=${gasPhys.jeansMassSolar.toFixed(2)} M☉, t_ff=${formatSiTimeS(gasPhys.freeFallTimeS)})`
      : '';
    matPhysicsReadout.textContent =
      isoPrefix
      + polyPrefix
      + `ρ=${Math.round(m.rhoSolid)} kg/m³ · Tm=${Math.round(m.meltTempK)} K · Tb=${Math.round(m.boilTempK)} K · σ=${fmtSi(m.sigmaSPerM, 'S/m')} · E°=${m.stdPotentialV >= 0 ? '+' : ''}${m.stdPotentialV.toFixed(2)}V`
      + (isFerro ? ` · Ferromagnet B_r≤${m.mSatT.toFixed(2)}T (Tc=${Math.round(m.curieTK)}K)` : '')
      + (m.isElectrolyte ? ' · Ionic Electrolyte' : '')
      + (m.tcScK > 1 ? ` · SC Tc=${m.tcScK.toFixed(1)}K` : '')
      + (m.nuclear.macroSigF2 > 1e-4
        ? ` · Fissile Σf2=${m.nuclear.macroSigF2.toFixed(2)}/m`
        : (m.isotopeZ >= 90 ? ` · Fertile (Σf2=0, Σa2=${m.nuclear.macroSigA2.toFixed(1)}/m)` : ''))
      + (m.nuclear.macroSigA2 > 50 ? ` · Absorber Σa2=${m.nuclear.macroSigA2.toFixed(0)}/m` : '')
      + cloudSuffix;
    renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
  }

  // Exact typed inspector values (SI lengths across all 40 OOM + batch shared-field apply when multi-selected!)
  function applyInspectorToSelected(changedControl = null) {
    inspectorDirty = false;
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) return;
    const prev = assembly.parts[selectedIdx];
    const nextMat = selPartMat.value;
    const nextIso = normalizeWorkshopIsotopeForMaterial(nextMat, selPartIsotope?.value || null);
    const nextPoly = normalizeWorkshopPolytopeId(selPartPolytope?.value || null);
    const nextShape = selPartShape.value;
    const customMeshNext = nextShape === 'CustomMesh'
      ? (prev.customMesh || convertWorkshopPartToWingsMesh(prev))
      : null;
    const parsedPx = parseSiLengthM(inpPx.value);
    const parsedPy = parseSiLengthM(inpPy.value);
    const parsedPz = parseSiLengthM(inpPz.value);
    const parsedSx = parseSiLengthM(inpSx.value);
    const parsedSy = parseSiLengthM(inpSy.value);
    const parsedSz = parseSiLengthM(inpSz.value);
    const parsedDensRaw = inpDensity ? String(inpDensity.value || '').trim() : '';
    const parsedDensityKgM3 = parsedDensRaw === '' ? null : finiteNumOpt(parsedDensRaw);
    const updated = normalizeWorkshopPrimitive({
      ...prev,
      name: inpPartName.value.trim() || prev.name,
      shape: nextShape,
      customMesh: customMeshNext,
      material: nextMat,
      isotope: nextIso,
      polytopeId: nextPoly,
      isStatic: chkPartStatic.checked,
      weldGroupId: inpPartWeld.value.trim() || null,
      pos: [
        parsedPx ?? prev.pos[0],
        parsedPy ?? prev.pos[1],
        parsedPz ?? prev.pos[2]
      ],
      scale: [
        (parsedSx !== null && parsedSx > 0) ? parsedSx : prev.scale[0],
        (parsedSy !== null && parsedSy > 0) ? parsedSy : prev.scale[1],
        (parsedSz !== null && parsedSz > 0) ? parsedSz : prev.scale[2]
      ],
      rotDeg: [
        finiteNumOpt(inpRx.value) ?? prev.rotDeg[0],
        finiteNumOpt(inpRy.value) ?? prev.rotDeg[1],
        finiteNumOpt(inpRz.value) ?? prev.rotDeg[2]
      ],
      innerRadiusRatio: finiteNumOpt(inpInner.value) ?? prev.innerRadiusRatio,
      teeth: finiteNumOpt(inpTeeth.value) ?? prev.teeth,
      tempK: finiteNumOpt(inpTemp.value) ?? prev.tempK,
      densityKgM3: parsedDensRaw === '' ? null : (parsedDensityKgM3 !== null && parsedDensityKgM3 > 0 ? parsedDensityKgM3 : prev.densityKgM3),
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

    // When multiple parts are selected, propagate changed shared physical attributes to every selected part!
    if (multiSelected.size > 1) {
      const matChanged = changedControl === selPartMat || updated.material !== prev.material;
      const isoChanged = changedControl === selPartIsotope || updated.isotope !== prev.isotope;
      const polyChanged = changedControl === selPartPolytope || (updated.polytopeId || null) !== (prev.polytopeId || null);
      const staticChanged = changedControl === chkPartStatic || updated.isStatic !== prev.isStatic;
      const weldChanged = changedControl === inpPartWeld || updated.weldGroupId !== prev.weldGroupId;
      const tempChanged = changedControl === inpTemp || updated.tempK !== prev.tempK;
      const densChanged = changedControl === inpDensity || updated.densityKgM3 !== prev.densityKgM3;
      const wzChanged = changedControl === inpWz || updated.initAngVel[2] !== prev.initAngVel[2];
      const magChanged = changedControl === inpMx || changedControl === inpMy || changedControl === inpMz
        || updated.magnetizationT[0] !== prev.magnetizationT[0]
        || updated.magnetizationT[1] !== prev.magnetizationT[1]
        || updated.magnetizationT[2] !== prev.magnetizationT[2];
      const coilChanged = changedControl === inpCoil || updated.coilCurrentA !== prev.coilCurrentA;
      const cavChanged = changedControl === selCavity || updated.cavityFill !== prev.cavityFill;
      for (const idx of multiSelected) {
        if (idx === selectedIdx || idx < 0 || idx >= candidateParts.length) continue;
        const p = candidateParts[idx];
        const nextP = { ...p };
        if (matChanged) {
          nextP.material = updated.material;
          nextP.isotope = normalizeWorkshopIsotopeForMaterial(updated.material, isoChanged ? updated.isotope : null);
          nextP.polytopeId = polyChanged ? (updated.polytopeId || null) : null;
        } else {
          if (isoChanged) {
            nextP.isotope = normalizeWorkshopIsotopeForMaterial(nextP.material, updated.isotope);
          }
          if (polyChanged) {
            nextP.polytopeId = updated.polytopeId || null;
          }
        }
        if (staticChanged) nextP.isStatic = updated.isStatic;
        if (weldChanged) nextP.weldGroupId = updated.weldGroupId;
        if (tempChanged) nextP.tempK = updated.tempK;
        if (densChanged) nextP.densityKgM3 = updated.densityKgM3;
        if (wzChanged) nextP.initAngVel = [p.initAngVel[0], p.initAngVel[1], updated.initAngVel[2]];
        if (magChanged) nextP.magnetizationT = [...updated.magnetizationT];
        if (coilChanged) nextP.coilCurrentA = updated.coilCurrentA;
        if (cavChanged) nextP.cavityFill = updated.cavityFill;
        candidateParts[idx] = normalizeWorkshopPrimitive(nextP, idx);
      }
    }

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
    assembly.parts = candidateParts;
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
      const isActiveTpl = Boolean(activeTemplateId && tpl.id === activeTemplateId);
      const row = el('div', { className: `list-item${isActiveTpl ? ' selected' : ''}`, 'data-tpl-id': tpl.id });
      const label = el('span', { className: 'row' }, `${tpl.name} (${tpl.parts.length})`);
      if (isActiveTpl) {
        label.appendChild(el('span', { className: 'badge' }, 'ACTIVE'));
      }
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
        loadAssembly(tpl, { activeTemplateId: tpl.id });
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
        offset: [0.65 * workingScaleM, 0, 0],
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
      const reqEpoch = ++tplMutationEpoch;
      try {
        const syncDel = deleteTemplateFromStorageWithStatus(tplId, undefined, savedTemplates);
        savedTemplates = syncDel.templates;
        tplStorageHealthy = syncDel.persisted;
        if (activeTemplateId === tplId) {
          activeTemplateId = null;
          pendingBootTemplateId = null;
          clearActiveWorkshopTemplateSelection();
          syncBrowserUrl({ templateId: null });
          void enqueueTemplateOp(() => clearActiveWorkshopTemplateSelectionDurable());
        }
        renderTemplateList();
      } catch (err) {
        showToast(`Delete failed: ${err?.message || err}`, 4500);
        return;
      }
      void enqueueTemplateOp(async () => {
        try {
          const { templates, persisted } = await deleteTemplateDurableWithStatus(tplId, undefined, tplStorageHealthy ? null : savedTemplates);
          if (disposed || reqEpoch !== tplMutationEpoch) return;
          savedTemplates = templates;
          tplStorageHealthy = persisted;
          renderTemplateList();
          showToast(persisted
            ? 'Deleted saved template'
            : 'Deleted template in session only (browser storage unavailable or full)');
        } catch (err) {
          if (!disposed) showToast(`Delete failed: ${err?.message || err}`, 4500);
        }
      });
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
    if (elHudYield) {
      elHudYield.style.display = 'none';
      elHudYield.textContent = 'Yield: 0 J';
    }
  }

  function updateTelemetryDom(tel) {
    if (!tel) return;
    updateHudPhysicsText(session?.compiled || compiledPreview, tel);
    const icf = tel.icfHydro;
    if (icf) {
      const compX = Number(icf.compressionRatio) || 1.0;
      const peakX = Number(icf.peakCompressionRatio) || compX;
      const pGbar = (Number(icf.peakPressurePa) || 0) * 1e-14;
      const coreK = Number(icf.coreTempK) || 20;
      const coreKeV = coreK / 1.1604518e7;
      const tStr = coreKeV >= 0.5
        ? `${coreKeV.toFixed(1)} keV (${(coreK / 1e6).toFixed(1)} MK)`
        : (coreK >= 1e6 ? `${(coreK / 1e6).toFixed(2)} MK` : `${Math.round(coreK)} K`);
      telKe.textContent = `${fmtNum(compX, 1)}× ρ (pk ${fmtNum(peakX, 1)}×) · r₅₀ ${formatSiLengthM(icf.r50M || icf.initialRadiusM, 2)}`;
      telVel.textContent = `X-Ray ${(icf.xrayDriveFluxWM2 || 0).toExponential(1)} W/m²`;
      telTemp.textContent = `${tStr} · ${icf.stageLabel || 'ICF Capsule'}`;
      telContacts.textContent = String(icf.emitterCount || 0);
      const icfB = Number(icf.emPeakBT) || 0;
      const icfJ = Number(icf.emPeakJ) || 0;
      telEm.textContent = (icf.mhdActive || icfB > 1e-4)
        ? `${fmtNum(icfB, icfB >= 10 ? 1 : 2)} T · ${fmtSi(icfJ, 'A/m²')} · D ${(100 * (icf.meanFD ?? 0)).toFixed(0)}%`
        : `D ${(100 * (icf.meanFD ?? 0)).toFixed(1)}% · T ${(100 * (icf.meanFT ?? 0)).toFixed(2)}% · ³He ${(100 * (icf.meanFHe3 ?? 0)).toFixed(2)}%`;
      telTau.textContent = `Eshkol hits ${Number(icf.eshkolReceipt?.hits || 0).toLocaleString()}`;
      telFvm.textContent = `${pGbar >= 0.01 ? `${fmtNum(pGbar, pGbar >= 10 ? 1 : 2)} Gbar` : `${fmtNum((icf.peakPressurePa || 0) * 1e-11, 2)} Mbar`} · ρ ${Math.round(icf.peakDensityKgM3 || 170).toLocaleString()} kg/m³`;
      telNuc.textContent = `${fmtSi(icf.fusionPowerW || 0, 'W')} · ${fmtSi(icf.totalFusionEnergyJ || 0, 'J')} · ${(icf.totalNeutronYield || 0).toExponential(1)} n`;
      renderEntityLawGraph(tel);
      fullLawModal?.refresh?.({ tel });
      return;
    }
    const sh = tel.stellarHydro;
    if (sh && !(tel.bodyCount > 0)) {
      if (sh.astroRegime === 'protoplanetary-disk') {
        telKe.textContent = `${fmtNum(sh.totalMassSolar, 2)} M☉ Star · ${sh.embryoCount || 18} Embryos`;
        telVel.textContent = `${sh.activePebbles || 0} pebbles · ${sh.accretedPebbles || 0} accreted`;
        telTemp.textContent = `${Math.round(sh.coreTempK || 200)} K · ${sh.stage?.label || 'Protoplanetary Disk'}`;
        telContacts.textContent = String(tel.contactCount || 0);
        telEm.textContent = `Snow Line ${fmtNum(sh.snowLineAu || 2.7, 2)} AU`;
        telTau.textContent = `Mean R ${fmtNum(sh.meanRadiusAu || 3.0, 2)} AU`;
        telFvm.textContent = `Rocky ${sh.rockyPebbles || 0} · Icy ${sh.icyPebbles || 0}`;
        telNuc.textContent = `${fmtNum((sh.fusionPowerW || 3.828e26) / 3.828e26, 2)} L☉`;
        renderEntityLawGraph(tel);
        return;
      }
      if (sh.astroRegime === 'galactic-pm') {
        telKe.textContent = `${fmtSi(sh.totalMassSolar || 3e11, 'M☉')} · ${sh.particleCount || 4096} bodies`;
        telVel.textContent = `Step ${sh.stepIndex || 0} · SS Multipole`;
        telTemp.textContent = sh.stage?.label || 'Spiral Galaxy (SS + NFW DM)';
        telContacts.textContent = '0';
        telEm.textContent = `NFW DM ${Math.round((sh.darkMatterFraction ?? 0.85) * 100)}%`;
        telTau.textContent = `Halo M ${Math.round(sh.darkMatterHaloMass || 2800)}`;
        telFvm.textContent = `R ${formatSiLengthM(sh.liveRadiusM || sh.boundingRadiusM, 2)}`;
        telNuc.textContent = 'SMBH + H-II Arms';
        renderEntityLawGraph(tel);
        return;
      }
      if (sh.astroRegime === 'cosmology-treepm') {
        telKe.textContent = `a=${fmtNum(sh.scaleFactorA || 0.08, 3)} · z=${fmtNum(sh.redshiftZ ?? 11.5, 2)}`;
        telVel.textContent = `H/H₀=${fmtNum(sh.hOverH0 || 1.0, 2)} · ${sh.particleCount || 4096} pts`;
        telTemp.textContent = `T_CMB ${fmtNum(sh.coreTempK || 34, 1)} K · ${sh.stage?.label || 'Cosmic Web'}`;
        telContacts.textContent = String(sh.pkModes || 0);
        telEm.textContent = `δ_max=${fmtNum(sh.maxOverdensity || 1.0, 2)}`;
        telTau.textContent = `σ_δ=${fmtNum(sh.sigmaDensity || 0, 3)}`;
        telFvm.textContent = `${Math.round(sh.boxLengthMpc || 200)} Mpc FLRW TreePM`;
        telNuc.textContent = `P(k) D=${fmtNum(sh.linearGrowthRatio || 1.0, 2)}×`;
        renderEntityLawGraph(tel);
        return;
      }
      telKe.textContent = `${fmtNum(sh.totalMassSolar, 2)} M☉ · t_ff ${formatSiTimeS(sh.freeFallTimeS)}`;
      telVel.textContent = `${sh.fusingCount || 0}/${sh.particleCount || 0} fusing`;
      const tCore = Number(sh.coreTempK) || 0;
      const tStr = tCore >= 1e9 ? `${(tCore / 1e9).toFixed(2)} GK`
        : (tCore >= 1e6 ? `${(tCore / 1e6).toFixed(2)} MK`
          : (tCore >= 1e4 ? `${(tCore / 1e3).toFixed(1)} kK` : `${Math.round(tCore)} K`));
      const stLbl = sh.stage?.label || 'Self-Grav Gas Cloud';
      telTemp.textContent = `${tStr} · ${stLbl}`;
      telContacts.textContent = String(tel.contactCount || 0);
      telEm.textContent = `H₂ ${(100 * (sh.coreFH2 ?? sh.meanFH2 ?? 0)).toFixed(0)}% · H⁺ ${(100 * (sh.coreXIonized ?? sh.meanXIonized ?? 0)).toFixed(0)}%`;
      telTau.textContent = `γ_eff ${fmtNum(sh.coreGammaEff || 1.67, 2)}`;
      telFvm.textContent = `ρ_c ${(Number(sh.coreRhoKgM3) || 0).toExponential(1)} kg/m³`;
      const fusW = Number(sh.fusionPowerW) || 0;
      const lSun = fusW / 3.828e26;
      const fusLabel = fusW >= 1e23
        ? (lSun >= 1e4 ? `${lSun.toExponential(2)} L☉` : `${lSun.toFixed(lSun >= 10 ? 1 : 2)} L☉`)
        : fmtSi(fusW, 'W');
      telNuc.textContent = `${fusLabel} · H ${(100 * (sh.meanXH || 0)).toFixed(1)}% He ${(100 * (sh.meanXHe || 0)).toFixed(1)}%`;
      renderEntityLawGraph(tel);
      return;
    }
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
    const fissE = Math.max(0, Number(tel.totalFissionEnergyJ) || 0);
    const fusE = Math.max(0, Number(tel.totalFusionEnergyJ) || 0);
    const totE = fissE + fusE;
    if (elHudYield) {
      if (mode === 'simulate' && totE >= 1e3) {
        const splitTxt = (fissE >= 1e3 && fusE >= 1e3)
          ? ` · Fiss ${fmtEnergySi(fissE)} · Fus ${fmtEnergySi(fusE)}`
          : '';
        elHudYield.textContent = `Yield: ${fmtEnergySi(totE)} (${fmtYieldTnt(totE)})${splitTxt}`;
        elHudYield.style.display = '';
      } else {
        elHudYield.style.display = 'none';
      }
    }
    const eParts = [];
    if (fissE >= 1e6) eParts.push(`E=${fmtEnergySi(fissE)}`);
    if (fusE >= 1e3) eParts.push(`Efus=${fmtEnergySi(fusE)}`);
    const tntTag = totE >= 1e3 ? ` (${fmtYieldTnt(totE)})` : '';
    const eTag = eParts.length > 0 ? ` · ${eParts.join(' ')}${tntTag}` : '';
    telNuc.textContent = (tel.nucPeakKInf || 0) > 0.01
      ? `${fmtSi(nucW, 'W')} · k=${fmtNum(tel.nucPeakKInf, 3)}${eTag}`
      : `${fmtSi(nucW, 'W')}${eTag}`;
    renderEntityLawGraph(tel);
    fullLawModal?.refresh?.({ tel });
  }

  function setSimPlayingUi(playing) {
    simPlaying = Boolean(playing);
    btnSimPlay.textContent = simPlaying ? 'Pause' : 'Play';
    btnSimPlay.setAttribute('aria-pressed', simPlaying ? 'true' : 'false');
  }

  function stopSimulation() {
    clearDrag();
    clearSimTrackTarget({ silent: true });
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
    if (scaleLabCtrl?.isNuclearActive?.()) {
      scaleLabCtrl.deactivate({ silent: true });
      frameCameraToAssembly();
    }
    if (target === mode && (target === 'build' || session !== null)) return;
    clearDrag();
    mode = target;
    gizmoHoverAxis = -1;
    panelRight?.setAttribute('data-mode', mode);
    const rightScroll = panelRight?.querySelector?.('.dock-scroll-body');
    if (rightScroll) rightScroll.scrollTop = 0;
    else if (panelRight) panelRight.scrollTop = 0;
    btnModeBuild.classList.toggle('active', mode === 'build');
    btnModeSim.classList.toggle('active', mode === 'simulate');
    btnModeBuild.setAttribute('aria-selected', mode === 'build' ? 'true' : 'false');
    btnModeSim.setAttribute('aria-selected', mode === 'simulate' ? 'true' : 'false');
    btnSimPlay.classList.toggle('hidden', mode !== 'simulate');
    btnSimStep.classList.toggle('hidden', mode !== 'simulate');
    btnSimReset.classList.toggle('hidden', mode !== 'simulate');
    simToolBar?.classList.toggle('hidden', mode !== 'simulate');
    hudMode.textContent = mode === 'simulate' ? 'MODE: LIVE GPU MULTIPHYSICS' : 'MODE: BUILD CAD';
    if (mode === 'simulate') {
      closeMobileDrawers({ restoreFocus: false });
      const keepObserverTab = (rightDockTab === 'em' && Boolean(emSensorState.active || emFieldLinesState.enabled))
        || (rightDockTab === 'scale-lab' && Boolean(scaleLabCtrl?.isActive?.()));
      if (!keepObserverTab && rightDockTab === 'scale-lab') {
        setRightDockTab('inspector');
      }
      restartSimulation();
    } else {
      stopSimulation();
      recompilePreview();
    }
    wingsCtrl?.syncToolbarUi?.();
    updateCanvasCursor();
    syncBrowserUrl({ sim: mode === 'simulate' });
    if (!applyingRemoteSync && mp && mp.getStatus().connected) {
      mp.publishSimControl({ mode, simPlaying, simDtSec, reset: false });
    }
  }

  function loadAssembly(nextAsm, { preserveSimParam = false, activeTemplateId: nextTplId = undefined } = {}) {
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
    workingScaleM = clampWorkshopScaleM(
      candidate.workingScaleM ?? (nextCompiled.scaleChart?.isIdentityChart ? 1.0 : nextCompiled.scaleChart.chartScaleM)
    );
    // Explicitly loading a new machine/template restores its saved dt when present, otherwise adopts its scale-regime dt
    const hasSavedDt = Number.isFinite(candidate.simDtSec) && candidate.simDtSec > 0;
    if (hasSavedDt) {
      simDtSec = clampWorkshopSimDtS(candidate.simDtSec, { allowExtended: true });
      userPinnedDt = true;
    } else {
      userPinnedDt = false;
    }
    assemblyEpoch += 1;
    const isKnownPreset = presets.some((p) => p.id === assembly.id);
    if (typeof nextTplId === 'string' && nextTplId.trim()) {
      activeTemplateId = nextTplId.trim();
      pendingBootTemplateId = null;
      saveActiveWorkshopTemplateSelection(activeTemplateId);
      const persistTplId = activeTemplateId;
      void enqueueTemplateOp(() => saveActiveWorkshopTemplateSelectionDurable(persistTplId));
    } else if (nextTplId === null || isKnownPreset || candidate.parts.length === 0) {
      activeTemplateId = null;
      pendingBootTemplateId = null;
      clearActiveWorkshopTemplateSelection();
      void enqueueTemplateOp(() => clearActiveWorkshopTemplateSelectionDurable());
    }
    if (isKnownPreset) selPreset.value = assembly.id;
    selEnv.value = assembly.environment;
    syncEnvControlsFromAssembly();
    inpTplName.value = assembly.name;
    selectedIdx = assembly.parts.length > 0 ? 0 : -1;
    prevSelectedIdx = -1;
    selectionAnchorIdx = selectedIdx;
    multiSelected.clear();
    if (selectedIdx >= 0) multiSelected.add(selectedIdx);
    recompilePreview();
    renderPartsList();
    renderTemplateList();
    syncInspectorFromSelection();
    syncClipboardButtonsUi();
    isLoadingAssembly = true;
    try {
      frameCameraToAssembly();
    } finally {
      isLoadingAssembly = false;
    }
    syncSimDtScaleProfile({ autoAdoptDefault: !hasSavedDt, forceReset: !userPinnedDt });
    wingsCtrl?.onPartSelectionChanged?.();
    scaleLabCtrl?.refreshForScaleAndPart?.({ allowAutoActivate: false });
    closeMobileDrawers();
    syncBrowserUrl({
      presetId: isKnownPreset ? assembly.id : null,
      templateId: activeTemplateId,
      empty: assembly.parts.length === 0,
      sim: preserveSimParam && mode === 'simulate'
    });
    if (!applyingRemoteSync && mp && mp.getStatus().connected) {
      mp.publishAssemblyEdit(assembly, { reason: 'load-assembly' });
    }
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
    const chosenAddPoly = overrides.polytopeId !== undefined
      ? normalizeWorkshopPolytopeId(overrides.polytopeId)
      : (selAddMat?.value ? normalizeWorkshopPolytopeId(selAddPolytope?.value || null) : null);
    setMode('build');
    const sMul = workingScaleM;
    const scaledMesh = overrides.alreadyScaled
      ? wingsMesh
      : (Math.abs(Math.log10(sMul)) > 0.05 && wingsMesh?.verts
        ? {
          ...wingsMesh,
          verts: wingsMesh.verts.map((v) => [v[0] * sMul, v[1] * sMul, v[2] * sMul])
        }
        : wingsMesh);
    const refMatchesScale = refPart
      && Math.abs(Math.log10(Math.max(WORKSHOP_MIN_HALF_EXTENT_M, refPart.scale[0], refPart.scale[1], refPart.scale[2]) / (0.14 * sMul))) <= 2.5;
    const pos = Array.isArray(overrides.pos)
      ? [...overrides.pos]
      : (refMatchesScale
        ? [
          Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, refPart.pos[0] + refPart.scale[0] + 0.24 * sMul)),
          refPart.pos[1],
          refPart.pos[2]
        ]
        : [0, 0.22 * sMul, 0]);
    const seq = partSeq++;
    const nextPart = normalizeWorkshopPrimitive({
      id: `mesh-${seq}-${Date.now().toString(36).slice(-4)}`,
      name: `${chosenAddIso || chosenAddMat} ${kindLabel} ${assembly.parts.length + 1}`,
      shape: 'CustomMesh',
      customMesh: scaledMesh,
      material: chosenAddMat,
      isotope: chosenAddIso,
      polytopeId: chosenAddPoly,
      pos,
      rotDeg: Array.isArray(overrides.rotDeg) ? [...overrides.rotDeg] : [0, 0, 0]
    }, assembly.parts.length);
    prevSelectedIdx = selectedIdx;
    assembly.parts.push(nextPart);
    selectedIdx = assembly.parts.length - 1;
    selectionAnchorIdx = selectedIdx;
    multiSelected.clear();
    multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    showToast(`Added editable Wings3D ${kindLabel} (${formatSiLengthM(sMul, 2)} scale).`);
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
      const xrAvailable = Boolean(st.active || st.immersiveVrSupported || st.immersiveArSupported);
      btnWorkshopXr.classList.toggle('hidden', !xrAvailable);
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
    activeTemplateId = null;
    clearActiveWorkshopTemplateSelection();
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
    renderTemplateList();
    syncBrowserUrl({ templateId: null, empty: true });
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
      btnDelPart?.click();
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

    const baseWingsOv = mode === 'build' ? wingsCtrl.buildOverlayGeometry() : null;
    const peerLines = mp ? mp.buildPeer3dOverlayGeometry(assembly) : null;
    let wingsOv = baseWingsOv;
    if (peerLines && peerLines.length > 0) {
      const baseLines = baseWingsOv?.lines;
      let mergedLines = peerLines;
      if (baseLines && baseLines.length > 0) {
        mergedLines = new Float32Array(baseLines.length + peerLines.length);
        mergedLines.set(baseLines, 0);
        mergedLines.set(peerLines, baseLines.length);
      }
      wingsOv = { lines: mergedLines, tris: baseWingsOv?.tris || null };
    }
    let activeSubIdx = -1;
    if (mode === 'build' && selectedIdx >= 0) {
      activeSubIdx = compiledPreview.subPrims.findIndex((s) => (Number.isInteger(s.origPartIndex) ? s.origPartIndex : s.partIndex) === selectedIdx);
      if (activeSubIdx < 0 && Array.isArray(compiledPreview.selfGravitatingHydroParts)) {
        const hi = compiledPreview.selfGravitatingHydroParts.findIndex((gp) => gp.origPartIndex === selectedIdx);
        if (hi >= 0) activeSubIdx = compiledPreview.subPrims.length + hi;
      }
    }
    const activeMultiSubIndices = getSelectedSubIndicesSet();
    // Show the large 3D Body X/Y/Z axis gizmo ONLY in Body mode so Face/Edge/Vertex sculpting is completely unobstructed!
    const gizmoPos = mode === 'build' && wingsCtrl.getSelectionMode() === 'body'
      ? getSelectionGizmoPos()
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
        selectedSubIndices: activeMultiSubIndices,
        gizmoPos,
        gizmoHoverAxis: -1,
        toolIndicator: xrSimToolIndicator,
        overlayMode,
        emSensor: emSensorState,
        emFieldLines: emFieldLinesState,
        lightTheme: isLightThemeNow(),
        lightsOut: lightsOutState,
        blackbodyLights: blackbodyLightsState,
        wingsOverlay: wingsOv,
        inVolumeScene: scaleLabCtrl?.getRenderScene?.() || null,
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
    const chosenAddPoly = chosenAddMat
      ? normalizeWorkshopPolytopeId(selAddPolytope?.value || null)
      : null;
    const candidateMatCount = countDistinctWorkshopMaterials([
      ...assembly.parts,
      { material: defaultMat, isotope: chosenAddIso, polytopeId: chosenAddPoly }
    ]);
    if (candidateMatCount > MAX_WORKSHOP_MATERIALS) {
      showToast(`Cannot add ${chosenAddIso || defaultMat} ${shapeName}: exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit.`);
      return;
    }
    const wasSim = mode === 'simulate';
    setMode('build');
    const sMul = workingScaleM;
    const matResolved = resolveWorkshopMaterial(defaultMat, chosenAddIso, chosenAddPoly);
    const isAstroGas = sMul >= 1e6 && matResolved.boilTempK < 120;
    if (assembly.parts.length === 0 && sMul >= 1e6 && assembly.environment === 'earth_lab') {
      assembly.environment = 'deep_space';
      if (selEnv) selEnv.value = 'deep_space';
    }
    const baseScale = shapeName === 'Tube'
      ? [0.16, 0.14, 0.16]
      : (shapeName === 'Cylinder'
        ? [0.09, 0.24, 0.09]
        : (shapeName === 'Gear'
          ? [0.24, 0.045, 0.24]
          : (shapeName === 'Blade'
            ? [0.025, 0.16, 0.08]
            : ((shapeName === 'Sphere' && isAstroGas) ? [0.5, 0.5, 0.5] : [0.14, 0.14, 0.14]))));
    const defaultScale = [
      Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(WORKSHOP_MAX_HALF_EXTENT_M, baseScale[0] * sMul)),
      Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(WORKSHOP_MAX_HALF_EXTENT_M, baseScale[1] * sMul)),
      Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(WORKSHOP_MAX_HALF_EXTENT_M, baseScale[2] * sMul))
    ];
    const refMatchesScale = refPart
      && Math.abs(Math.log10(Math.max(WORKSHOP_MIN_HALF_EXTENT_M, refPart.scale[0], refPart.scale[1], refPart.scale[2]) / Math.max(WORKSHOP_MIN_HALF_EXTENT_M, defaultScale[0], defaultScale[1], defaultScale[2]))) <= 2.5;
    const roundCoord = (v) => (Math.abs(v) >= 1e-3 && Math.abs(v) < 1e4 ? Number(v.toFixed(3)) : v);
    const pos = refMatchesScale
      ? [
        Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundCoord(refPart.pos[0] + refPart.scale[0] + defaultScale[0] + 0.04 * sMul))),
        refPart.pos[1],
        refPart.pos[2]
      ]
      : (sMul >= 1e6
        ? (assembly.parts.length === 0 ? [0, 0, 0] : [camera.target[0] || 0, camera.target[1] || 0, camera.target[2] || 0])
        : [0, roundCoord(Math.max(defaultScale[1] + 0.02 * sMul, 0.20 * sMul)), 0]);
    const seq = partSeq++;
    const labelMat = chosenAddIso && defaultMat !== chosenAddIso.split('-')[0]
      ? `${defaultMat} (${chosenAddIso})`
      : (chosenAddIso || defaultMat);
    const nextPart = normalizeWorkshopPrimitive({
      id: `part-${seq}-${Date.now().toString(36).slice(-4)}`,
      name: `${labelMat}${chosenAddPoly ? ` (${chosenAddPoly})` : ''} ${shapeName} ${assembly.parts.length + 1}`,
      shape: shapeName,
      material: defaultMat,
      isotope: chosenAddIso,
      polytopeId: chosenAddPoly,
      pos,
      scale: defaultScale,
      tempK: isAstroGas ? 12 : 300
    }, assembly.parts.length);
    prevSelectedIdx = selectedIdx;
    assembly.parts.push(nextPart);
    selectedIdx = assembly.parts.length - 1;
    selectionAnchorIdx = selectedIdx;
    multiSelected.clear();
    multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    wingsCtrl?.onPartSelectionChanged?.();
    closeMobileDrawers();
    showToast(wasSim
      ? `Switched to Build CAD — added ${labelMat} ${shapeName} (${formatSiLengthM(sMul, 2)})`
      : `Added ${labelMat} ${shapeName} (${formatSiLengthM(sMul, 2)} scale)`);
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
    if (!applyingRemoteSync && mp && mp.getStatus().connected) {
      mp.publishSimControl({ mode, simPlaying, simDtSec, reset: false });
    }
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
    setSimDt(sliderPosToDtSec(rngSimDt.value), { syncUrl: false, pin: true });
  }, { signal: sig });
  rngSimDt?.addEventListener('change', () => {
    setSimDt(sliderPosToDtSec(rngSimDt.value), { syncUrl: true, pin: true });
  }, { signal: sig });
  dtPresets?.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('button[data-dt-s], button[data-dt-ms]');
    if (!btn) return;
    const rawS = btn.getAttribute('data-dt-s');
    const rawMs = btn.getAttribute('data-dt-ms');
    const dtS = rawS !== null ? Number(rawS) : (rawMs !== null ? Number(rawMs) * 1e-3 : NaN);
    if (Number.isFinite(dtS) && dtS > 0) {
      setSimDt(dtS, { syncUrl: true, pin: true });
    }
  }, { signal: sig });
  inpSimDt?.addEventListener('change', () => {
    const parsed = parseWorkshopSimDtParam(inpSimDt.value);
    if (parsed !== null) {
      setSimDt(parsed, { syncUrl: true, pin: true });
    } else {
      syncSimDtUi();
    }
  }, { signal: sig });
  inpSimDt?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      inpSimDt.blur();
    }
  }, { signal: sig });

  btnSimReset.addEventListener('click', () => {
    if (!session || deviceLost) return;
    session.reset();
    updateTelemetryDom(session.getTelemetry());
    if (simTrackTarget) {
      const liveReset = resolveSimTrackWorldState(simTrackTarget);
      simTrackTarget.smoothVel = [0, 0, 0];
      if (liveReset) simTrackTarget.lastPos = [...liveReset.pos];
    }
    showToast('Reset simulation state');
    if (!applyingRemoteSync && mp && mp.getStatus().connected) {
      mp.publishSimControl({ mode, simPlaying, simDtSec, reset: true });
    }
  }, { signal: sig });

  selPreset?.addEventListener('change', () => {
    const rawVal = String(selPreset.value || '');
    if (rawVal.startsWith('nuclear:')) {
      const nucId = rawVal.slice('nuclear:'.length);
      const np = NUCLEAR_PRESETS.find((x) => x.id === nucId);
      if (np && presetDesc) presetDesc.textContent = np.summary || '';
      const qBase = `./workshop.html?slab=${encodeURIComponent(rawVal)}`;
      if (linkPresetDirect) linkPresetDirect.setAttribute('href', qBase);
      if (linkPresetSim) linkPresetSim.setAttribute('href', `${qBase}&sim=true`);
      return;
    }
    const found = presets.find((p) => p.id === rawVal);
    if (found) {
      syncPresetLinksUi(found.id);
      if (presetDesc) presetDesc.textContent = found.description || '';
    }
  }, { signal: sig });

  btnLoadPreset.addEventListener('click', () => {
    const rawVal = String(selPreset.value || '');
    if (rawVal.startsWith('nuclear:') && scaleLabCtrl) {
      const nucId = rawVal.slice('nuclear:'.length);
      void scaleLabCtrl.activate('nuclear', nucId, { snapScale: false, syncPart: false, focusDock: true });
      return;
    }
    const found = presets.find((p) => p.id === rawVal) || presets[0];
    loadAssembly(found, { activeTemplateId: null });
    showToast(`Loaded "${found.name}"`);
  }, { signal: sig });

  btnCopyPresetLink?.addEventListener('click', async () => {
    const useActiveTpl = Boolean(activeTemplateId && assembly.id === activeTemplateId);
    const targetPresetId = useActiveTpl
      ? null
      : (presets.some((p) => p.id === selPreset?.value)
        ? selPreset.value
        : (presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0]?.id));
    const shareUrl = buildWorkshopPresetUrl(window.location.href, {
      presetId: targetPresetId,
      templateId: useActiveTpl ? activeTemplateId : null,
      empty: false,
      sim: mode === 'simulate',
      dtSec: simDtSec
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast(useActiveTpl
          ? `Copied link: ?template=${activeTemplateId}${mode === 'simulate' ? '&sim=true' : ''}`
          : `Copied link: ?preset=${targetPresetId}${mode === 'simulate' ? '&sim=true' : ''}`);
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
        }, { activeTemplateId: null });
      } else if (nextOpts.hasExplicitTemplate) {
        const foundTpl = savedTemplates.find((t) => t.id === nextOpts.templateId);
        if (foundTpl) {
          loadAssembly(foundTpl, { activeTemplateId: foundTpl.id });
        }
      } else if (nextOpts.resolvedPreset && nextOpts.resolvedPreset.id !== assembly.id) {
        loadAssembly(nextOpts.resolvedPreset, { activeTemplateId: null });
      }
      if (nextOpts.emSensor) {
        applyEmSensorState(nextOpts.emSensor, { syncUrl: false, syncWidget: true });
      } else {
        applyEmSensorState(createDefaultEmSensorState(), { syncUrl: false, syncWidget: true });
      }
      if (nextOpts.autoStartSim && assembly.parts.length > 0 && mode !== 'simulate') {
        setMode('simulate');
      } else if (!nextOpts.autoStartSim && mode === 'simulate') {
        setMode('build');
      }
    } finally {
      suppressUrlSync = prevSuppress;
    }
    const popParams = new URLSearchParams(window.location.search);
    const popSlab = popParams.get('slab');
    const popLab = popParams.get('lab');
    const popFac = popParams.get('facility');
    if (popSlab && String(popSlab).toLowerCase().startsWith('nuclear:') && scaleLabCtrl) {
      const nucId = String(popSlab).slice('nuclear:'.length).trim();
      void scaleLabCtrl.activate('nuclear', nucId || 'iter-q10', { snapScale: false, syncPart: false, focusDock: true });
    } else if (popLab && String(popLab).toLowerCase() === 'nuclear' && scaleLabCtrl) {
      void scaleLabCtrl.activate('nuclear', 'iter-q10', { snapScale: false, syncPart: false, focusDock: true });
    } else if (popFac && NUCLEAR_FACILITIES.includes(String(popFac).toLowerCase()) && scaleLabCtrl) {
      void scaleLabCtrl.activate('nuclear', String(popFac).toLowerCase(), { snapScale: false, syncPart: false, focusDock: true });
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
    }, { activeTemplateId: null });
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

  // 40-OOM Schroeder Scale Atlas slider, quick-jump regime buttons, and Box Select toggle
  rngWorkingScale?.addEventListener('input', () => {
    const exp10 = Number(rngWorkingScale.value);
    if (Number.isFinite(exp10)) {
      setWorkingScaleM(Math.pow(10, exp10), { focusCamera: true, syncUrl: false });
    }
  }, { signal: sig });
  rngWorkingScale?.addEventListener('change', () => {
    const exp10 = Number(rngWorkingScale.value);
    if (Number.isFinite(exp10)) {
      setWorkingScaleM(Math.pow(10, exp10), { focusCamera: true, syncUrl: true });
    }
  }, { signal: sig });
  scaleRegimeBar?.addEventListener('click', (ev) => {
    const btn = ev.target?.closest?.('button[data-scale-m]');
    if (!btn) return;
    const s = Number(btn.getAttribute('data-scale-m'));
    if (Number.isFinite(s) && s > 0) {
      setWorkingScaleM(s, { focusCamera: true, syncUrl: true });
      showToast(`Schroeder Scale: ${formatSiLengthM(workingScaleM, 2)} (${workshopScaleRegimeLabel(workingScaleM)}, L=${scaleMToDyadicLevel(workingScaleM)})`);
    }
  }, { signal: sig });
  btnScaleFocus?.addEventListener('click', () => {
    focusCameraOnWorkingScale();
    showToast(`Focused camera at ${formatSiLengthM(workingScaleM, 2)} scale`);
  }, { signal: sig });
  btnToolBoxSelect?.addEventListener('click', () => {
    if (mode !== 'build') setMode('build');
    if (wingsCtrl.getSelectionMode() !== 'body') wingsCtrl.setSelectionMode('body');
    const next = setBoxSelectTool(!boxSelectToolActive);
    showToast(next
      ? 'Box Marquee Select ON — drag rectangle in 3D viewport (Shift adds, Ctrl toggles)'
      : 'Box Marquee Select OFF (Shift/Ctrl+Drag still draws marquee anytime)');
  }, { signal: sig });

  btnSnapFlush.addEventListener('click', () => {
    flushActiveInspectorEdit();
    if (selectedIdx < 0 || prevSelectedIdx < 0 || prevSelectedIdx === selectedIdx || prevSelectedIdx >= assembly.parts.length) {
      showToast('Select a second part after a reference part to snap flush.');
      return;
    }
    const target = assembly.parts[prevSelectedIdx];
    const cur = assembly.parts[selectedIdx];
    const rawX = target.pos[0] + target.scale[0] + cur.scale[0];
    const nextX = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, Math.abs(rawX) >= 1e-3 && Math.abs(rawX) < 1e4 ? Number(rawX.toFixed(3)) : rawX));
    cur.pos = [nextX, target.pos[1], target.pos[2]];
    markAssemblyMutated({ restartIfSim: true, refreshInspector: true });
    showToast(`Snapped "${cur.name}" flush against "${target.name}" (+X)`);
  }, { signal: sig });

  btnWeldSelected.addEventListener('click', () => {
    flushActiveInspectorEdit();
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length);
    if (idxs.length < 2) {
      showToast('Multi-select at least 2 parts (Box drag, Shift+Click, or Ctrl+Click) to weld into one rigid body.');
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

  function duplicateSelectedParts() {
    flushActiveInspectorEdit();
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length).sort((a, b) => a - b);
    if (idxs.length === 0 && selectedIdx >= 0 && selectedIdx < assembly.parts.length) idxs.push(selectedIdx);
    if (idxs.length === 0) return;
    if (assembly.parts.length + idxs.length > MAX_WORKSHOP_SUB_PRIMS) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_SUB_PRIMS} primitives.`);
      return;
    }
    const wasSim = mode === 'simulate';
    setMode('build');
    wingsCtrl.pushUndoSnapshot?.(`Duplicate ${idxs.length} part(s)`);
    let minX = Infinity, maxX = -Infinity;
    for (const i of idxs) {
      const p = assembly.parts[i];
      minX = Math.min(minX, p.pos[0] - p.scale[0]);
      maxX = Math.max(maxX, p.pos[0] + p.scale[0]);
    }
    const groupSpanX = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, maxX - minX);
    const offsetX = groupSpanX + Math.max(0.04 * workingScaleM, groupSpanX * 0.15);
    const weldMap = new Map();
    const tag = `dup${partSeq++}`;
    const copies = [];
    for (const i of idxs) {
      const src = assembly.parts[i];
      let nextWeld = null;
      if (src.weldGroupId && idxs.length > 1) {
        if (!weldMap.has(src.weldGroupId)) {
          weldMap.set(src.weldGroupId, `${tag}-${src.weldGroupId}`.slice(0, 48));
        }
        nextWeld = weldMap.get(src.weldGroupId);
      } else if (src.weldGroupId) {
        nextWeld = src.weldGroupId;
      }
      const seq = partSeq++;
      copies.push(normalizeWorkshopPrimitive({
        ...src,
        customMesh: src.customMesh ? cloneWingsMesh(src.customMesh) : null,
        id: `part-${seq}-${Date.now().toString(36).slice(-4)}`,
        name: `${src.name} Copy`,
        weldGroupId: nextWeld,
        pos: [
          Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, src.pos[0] + offsetX)),
          src.pos[1],
          src.pos[2]
        ]
      }, assembly.parts.length + copies.length));
    }
    const candidateParts = [...assembly.parts, ...copies];
    if (countDistinctBodies(candidateParts) > MAX_WORKSHOP_BODIES) {
      showToast(`Reached maximum of ${MAX_WORKSHOP_BODIES} rigid bodies.`);
      return;
    }
    const firstNewIdx = assembly.parts.length;
    assembly.parts.push(...copies);
    prevSelectedIdx = selectedIdx;
    multiSelected.clear();
    for (let k = 0; k < copies.length; k += 1) multiSelected.add(firstNewIdx + k);
    selectedIdx = assembly.parts.length - 1;
    selectionAnchorIdx = firstNewIdx;
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    syncSelectionStatusUi();
    showToast(wasSim
      ? `Switched to Build CAD — duplicated ${copies.length} part${copies.length === 1 ? '' : 's'}`
      : `Duplicated ${copies.length} part${copies.length === 1 ? '' : 's'}`);
  }

  function deleteSelectedParts() {
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length).sort((a, b) => b - a);
    if (idxs.length === 0 && selectedIdx >= 0 && selectedIdx < assembly.parts.length) idxs.push(selectedIdx);
    if (idxs.length === 0) return;
    const delCount = idxs.length;
    const delName = delCount === 1 ? assembly.parts[idxs[0]].name : `${delCount} parts`;
    const wasSim = mode === 'simulate';
    inspectorDirty = false;
    setMode('build');
    wingsCtrl.pushUndoSnapshot?.(`Delete ${delName}`);
    for (const idx of idxs) {
      assembly.parts.splice(idx, 1);
    }
    const lowestDel = idxs[idxs.length - 1];
    selectedIdx = Math.min(lowestDel, assembly.parts.length - 1);
    prevSelectedIdx = selectedIdx > 0 ? selectedIdx - 1 : -1;
    selectionAnchorIdx = selectedIdx;
    multiSelected.clear();
    if (selectedIdx >= 0) multiSelected.add(selectedIdx);
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    syncSelectionStatusUi();
    showToast(wasSim
      ? `Switched to Build CAD — deleted ${delName}`
      : `Deleted ${delName}`);
  }

  function copySelectedParts() {
    flushActiveInspectorEdit();
    const idxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length).sort((a, b) => a - b);
    if (idxs.length === 0 && selectedIdx >= 0 && selectedIdx < assembly.parts.length) idxs.push(selectedIdx);
    if (idxs.length === 0) {
      showToast('Select one or more parts to copy.');
      return { ok: false, count: 0 };
    }
    const selParts = idxs.map((i) => assembly.parts[i]);
    const json = serializeWorkshopPartsClipboard(selParts, { workingScaleM, sourceAssemblyId: assembly.id });
    partsClipboard = parseWorkshopPartsClipboard(json);
    partsClipboardPasteSeq = 0;
    try {
      window.localStorage?.setItem?.(ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY, json);
    } catch {}
    try {
      navigator.clipboard?.writeText?.(json)?.catch?.(() => {});
    } catch {}
    syncClipboardButtonsUi();
    showToast(`Copied ${selParts.length} part${selParts.length === 1 ? '' : 's'} — press Ctrl+V to paste`);
    return { ok: true, count: selParts.length, payload: partsClipboard };
  }

  function pasteCopiedParts({ rawText = null } = {}) {
    let payload = null;
    if (rawText !== null && rawText !== undefined) {
      payload = parseWorkshopPartsClipboard(rawText);
      if (payload) {
        partsClipboard = payload;
        partsClipboardPasteSeq = 0;
        try {
          window.localStorage?.setItem?.(ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY, serializeWorkshopPartsClipboard(payload.parts, {
            workingScaleM: payload.workingScaleM,
            sourceAssemblyId: payload.sourceAssemblyId
          }));
        } catch {}
      }
    } else {
      payload = partsClipboard || loadPartsClipboardFromStorage();
    }
    if (!payload || !payload.parts?.length) {
      showToast('Nothing copied yet — select part(s) and click Copy (Ctrl+C).');
      return { ok: false, count: 0 };
    }
    const nextSeq = partsClipboardPasteSeq + 1;
    const res = instantiateClipboardWorkshopParts(assembly, payload, {
      pasteCount: nextSeq,
      workingScaleM,
      tagPrefix: `paste${partSeq++}`
    });
    if (!res.ok) {
      showToast(res.error);
      return { ok: false, count: 0, error: res.error };
    }
    const wasSim = mode === 'simulate';
    if (scaleLabCtrl?.isNuclearActive?.()) {
      scaleLabCtrl.deactivate({ silent: true });
    }
    setMode('build');
    wingsCtrl.pushUndoSnapshot?.(`Paste ${res.parts.length} part(s)`);
    assembly.parts.push(...res.parts);
    partsClipboard = payload;
    partsClipboardPasteSeq = nextSeq;
    const indices = res.parts.map((_, k) => res.firstNewIdx + k);
    prevSelectedIdx = selectedIdx;
    multiSelected.clear();
    for (const ni of indices) multiSelected.add(ni);
    selectedIdx = indices[indices.length - 1];
    selectionAnchorIdx = res.firstNewIdx;
    markAssemblyMutated({ refreshList: true, refreshInspector: true });
    syncSelectionStatusUi();
    syncClipboardButtonsUi();
    showToast(wasSim
      ? `Switched to Build CAD — pasted ${res.parts.length} part${res.parts.length === 1 ? '' : 's'}`
      : `Pasted ${res.parts.length} part${res.parts.length === 1 ? '' : 's'}`);
    return { ok: true, count: res.parts.length, indices };
  }

  btnCopyPart?.addEventListener('click', () => { copySelectedParts(); }, { signal: sig });
  btnPastePart?.addEventListener('click', () => { pasteCopiedParts(); }, { signal: sig });
  btnDupPart.addEventListener('click', duplicateSelectedParts, { signal: sig });
  btnDelPart.addEventListener('click', deleteSelectedParts, { signal: sig });

  function addPolytopePart({ material = null, isotope = undefined, polytopeId = undefined } = {}) {
    const useMat = material || selAddMat?.value || 'C';
    const useIso = isotope !== undefined
      ? normalizeWorkshopIsotopeForMaterial(useMat, isotope)
      : normalizeWorkshopIsotopeForMaterial(useMat, selAddIsotope?.value || null);
    const usePoly = normalizeWorkshopPolytopeId(polytopeId !== undefined ? polytopeId : selAddPolytope?.value)
      || suggestDefaultPolytopeForFormula(useMat);
    const radiusM = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(WORKSHOP_MAX_HALF_EXTENT_M, 0.16 * workingScaleM));
    const mesh = createWingsMeshFromIce9Polytope(usePoly, { radiusM });
    const idx = addCustomMeshPart(usePoly, mesh, {
      material: useMat,
      isotope: useIso,
      polytopeId: usePoly,
      alreadyScaled: true
    });
    if (idx >= 0) {
      wingsCtrl?.onPartSelectionChanged?.();
      closeMobileDrawers();
    }
    return idx;
  }

  let materialSelectorTarget = 'add'; // 'add' | 'inspector'
  const materialSelector = createUlgMaterialPolytopeSelector({
    mode: 'modal',
    title: 'ULG Periodic Table, Compounds & Material Polytope Selector',
    allowSpawnPolytopeAction: true,
    onSelect: (sel) => {
      if (!sel || !sel.material) return;
      populateMaterialSelect(selAddMat, { includeAuto: true });
      populateMaterialSelect(selPartMat, { includeAuto: false });
      const ensureOpt = (selectEl, val) => {
        if (selectEl && !Array.from(selectEl.options).some((o) => o.value === val)) {
          selectEl.appendChild(el('option', { value: val }, val));
        }
      };
      if (sel.action === 'spawn-polytope') {
        ensureOpt(selAddMat, sel.material);
        if (selAddMat) selAddMat.value = sel.material;
        populateIsotopeSelect(selAddIsotope, sel.material, sel.isotope || null);
        populatePolytopeSelect(selAddPolytope, sel.material, sel.polytopeId || sel.effectivePolytopeId || null);
        syncAddMaterialPreview();
        addPolytopePart({
          material: sel.material,
          isotope: sel.isotope || null,
          polytopeId: sel.polytopeId || sel.effectivePolytopeId || null
        });
        return;
      }
      if (materialSelectorTarget === 'inspector' && selectedIdx >= 0 && selectedIdx < assembly.parts.length) {
        ensureOpt(selPartMat, sel.material);
        if (selPartMat) selPartMat.value = sel.material;
        populateIsotopeSelect(selPartIsotope, sel.material, sel.isotope || null);
        populatePolytopeSelect(selPartPolytope, sel.material, sel.polytopeId || null);
        applyInspectorToSelected(selPartMat);
        if (sel.polytopeId) applyInspectorToSelected(selPartPolytope);
        showToast(`Assigned ${sel.resolvedMaterial?.name || sel.material}`);
      } else {
        ensureOpt(selAddMat, sel.material);
        if (selAddMat) selAddMat.value = sel.material;
        populateIsotopeSelect(selAddIsotope, sel.material, sel.isotope || null);
        populatePolytopeSelect(selAddPolytope, sel.material, sel.polytopeId || null);
        syncAddMaterialPreview();
        showToast(`Selected ${sel.resolvedMaterial?.name || sel.material} for new primitives`);
      }
    }
  });

  function openMaterialSelector(target = 'add', opts = {}) {
    materialSelectorTarget = target === 'inspector' ? 'inspector' : 'add';
    const curPart = materialSelectorTarget === 'inspector' && selectedIdx >= 0 ? assembly.parts[selectedIdx] : null;
    const initSel = curPart
      ? { material: curPart.material, isotope: curPart.isotope || null, polytopeId: curPart.polytopeId || null }
      : { material: selAddMat?.value || 'C', isotope: selAddIsotope?.value || null, polytopeId: selAddPolytope?.value || null };
    materialSelector.open(initSel, opts);
    return materialSelector;
  }

  const unsubMaterialCatalog = subscribeMaterialCatalogChanges(() => {
    populateMaterialSelect(selAddMat, { includeAuto: true });
    populateMaterialSelect(selPartMat, { includeAuto: false });
    if (selectedIdx >= 0 && selectedIdx < assembly.parts.length) {
      const p = assembly.parts[selectedIdx];
      if (selPartMat && Array.from(selPartMat.options).some((o) => o.value === p.material)) {
        selPartMat.value = p.material;
      }
    }
    syncAddMaterialPreview();
  });

  btnOpenAddMatSelector?.addEventListener('click', () => openMaterialSelector('add'), { signal: sig });
  btnOpenPartMatSelector?.addEventListener('click', () => openMaterialSelector('inspector'), { signal: sig });
  btnAddPolytopeMesh?.addEventListener('click', () => addPolytopePart(), { signal: sig });
  btnApplyPolytopeHabit?.addEventListener('click', () => {
    flushActiveInspectorEdit();
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) return;
    const prev = assembly.parts[selectedIdx];
    const polyId = normalizeWorkshopPolytopeId(selPartPolytope?.value || prev.polytopeId)
      || suggestDefaultPolytopeForFormula(prev.material);
    const radiusM = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.max(prev.scale[0], prev.scale[1], prev.scale[2]));
    const mesh = createWingsMeshFromIce9Polytope(polyId, { radiusM });
    assembly.parts[selectedIdx] = normalizeWorkshopPrimitive({
      ...prev,
      shape: 'CustomMesh',
      customMesh: mesh,
      polytopeId: polyId
    }, selectedIdx);
    markAssemblyMutated({ restartIfSim: true, refreshList: true, refreshInspector: true });
    wingsCtrl?.onPartSelectionChanged?.();
    showToast(`Applied Ice9 crystal habit mesh (${polyId}) to ${prev.name}`);
  }, { signal: sig });

  function syncAddMaterialPreview() {
    if (!addMatPhysicsReadout) return;
    const rawMat = String(selAddMat?.value || '').trim();
    if (!rawMat) {
      addMatPhysicsReadout.textContent = 'Auto material by shape — pick an element or compound for live Gate 1–2 closure preview.';
      return;
    }
    const iso = normalizeWorkshopIsotopeForMaterial(rawMat, selAddIsotope?.value || null);
    const poly = normalizeWorkshopPolytopeId(selAddPolytope?.value || null);
    const m = resolveWorkshopMaterial(rawMat, iso, poly);
    const isoPrefix = m.isotope && m.nuclearClosure
      ? `${m.isotope} (${m.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${m.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV) · `
      : '';
    const polyPrefix = m.polytope ? `Polytope ${m.polytope.id} [${m.polytope.spaceGroupSymbol}] · ` : '';
    addMatPhysicsReadout.textContent =
      `${isoPrefix}${polyPrefix}ρ=${Math.round(m.rhoSolid)} kg/m³ · Tm=${Math.round(m.meltTempK)} K · σ=${fmtSi(m.sigmaSPerM, 'S/m')}`
      + (m.mSatT > 0.01 ? ` · B_r≤${m.mSatT.toFixed(2)}T` : '')
      + (m.nuclear.macroSigF2 > 1e-4 ? ` · Fissile Σf2=${m.nuclear.macroSigF2.toFixed(2)}/m` : '');
  }

  selAddMat?.addEventListener('change', () => {
    populateIsotopeSelect(selAddIsotope, selAddMat.value, selAddIsotope?.value || null);
    populatePolytopeSelect(selAddPolytope, selAddMat.value, selAddPolytope?.value || null);
    syncAddMaterialPreview();
  }, { signal: sig });
  selAddIsotope?.addEventListener('change', () => syncAddMaterialPreview(), { signal: sig });
  selAddPolytope?.addEventListener('change', () => syncAddMaterialPreview(), { signal: sig });

  btnBrushMatchSel?.addEventListener('click', () => {
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) {
      showToast('Select a part first to match its material into the brush.');
      return;
    }
    const p = assembly.parts[selectedIdx];
    if (selAddMat && !Array.from(selAddMat.options).some((o) => o.value === p.material)) {
      selAddMat.appendChild(el('option', { value: p.material }, p.material));
    }
    if (selAddMat) selAddMat.value = p.material;
    populateIsotopeSelect(selAddIsotope, p.material, p.isotope || null);
    populatePolytopeSelect(selAddPolytope, p.material, p.polytopeId || null);
    syncAddMaterialPreview();
    showToast(`Brush matched ${p.isotope || p.material}`);
  }, { signal: sig });

  btnBrushApplySel?.addEventListener('click', () => {
    if (selectedIdx < 0 || selectedIdx >= assembly.parts.length) {
      showToast('Select a part first to apply the brush material.');
      return;
    }
    const rawMat = String(selAddMat?.value || '').trim();
    if (!rawMat) {
      showToast('Pick a specific material in the brush (not Auto) first.');
      return;
    }
    const iso = normalizeWorkshopIsotopeForMaterial(rawMat, selAddIsotope?.value || null);
    const poly = normalizeWorkshopPolytopeId(selAddPolytope?.value || null);
    if (selPartMat && !Array.from(selPartMat.options).some((o) => o.value === rawMat)) {
      selPartMat.appendChild(el('option', { value: rawMat }, rawMat));
    }
    if (selPartMat) selPartMat.value = rawMat;
    populateIsotopeSelect(selPartIsotope, rawMat, iso);
    populatePolytopeSelect(selPartPolytope, rawMat, poly);
    applyInspectorToSelected(selPartMat);
    if (iso) applyInspectorToSelected(selPartIsotope);
    if (poly) applyInspectorToSelected(selPartPolytope);
    showToast(`Applied ${iso || rawMat} to selected part${multiSelected.size > 1 ? 's' : ''}`);
  }, { signal: sig });
  syncAddMaterialPreview();

  // Inspector commit handlers (track dirty on `input`, commit on `change`)
  const inspectorControls = [
    inpPartName, selPartShape, selPartMat, selPartIsotope, selPartPolytope, chkPartStatic, inpPartWeld,
    inpPx, inpPy, inpPz, inpSx, inpSy, inpSz, inpRx, inpRy, inpRz,
    inpInner, inpTeeth, inpTemp, inpDensity, inpWz, inpMx, inpMy, inpMz, inpCoil, selCavity
  ].filter(Boolean);
  for (const ctrl of inspectorControls) {
    ctrl.addEventListener('input', () => { inspectorDirty = true; }, { signal: sig });
    ctrl.addEventListener('change', () => applyInspectorToSelected(ctrl), { signal: sig });
  }

  tabBtnInspector?.addEventListener('click', () => setRightDockTab('inspector'), { signal: sig });
  tabBtnLawGraph?.addEventListener('click', () => setRightDockTab('laws'), { signal: sig });
  tabBtnEm?.addEventListener('click', () => setRightDockTab('em'), { signal: sig });
  tabBtnScaleLab?.addEventListener('click', () => setRightDockTab('scale-lab'), { signal: sig });
  hudEm?.addEventListener('click', () => {
    setRightDockTab('em');
    if (layoutCtrl.isMobileLayout()) setMobileDrawer('right');
    else layoutCtrl.setDockCollapsed('right', false);
  }, { signal: sig });
  hudScale?.addEventListener('click', () => {
    setRightDockTab('inspector');
    if (layoutCtrl.isMobileLayout()) setMobileDrawer('right');
    else layoutCtrl.setDockCollapsed('right', false);
    document.getElementById('card-scale-atlas')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, { signal: sig });
  simBarDtBadge?.addEventListener('click', () => {
    setRightDockTab('inspector');
    if (layoutCtrl.isMobileLayout()) setMobileDrawer('right');
    else layoutCtrl.setDockCollapsed('right', false);
  }, { signal: sig });

  function setEnvironmentFlags({ floorEnabled, gravityEnabled } = {}) {
    flushActiveInspectorEdit();
    if (typeof floorEnabled === 'boolean') assembly.floorEnabled = floorEnabled;
    if (typeof gravityEnabled === 'boolean') assembly.gravityEnabled = gravityEnabled;
    const resolvedEnv = resolveWorkshopEnvironmentSettings(assembly);
    syncEnvControlsFromAssembly();
    compiledPreview = compileWorkshopAssembly(assembly);
    if (mode === 'simulate' && session && typeof session.setEnvironment === 'function') {
      session.setEnvironment({
        floorEnabled: resolvedEnv.floorEnabled,
        gravityEnabled: resolvedEnv.gravityEnabled,
        gravityY: resolvedEnv.gravityY
      });
    }
    renderEntityLawGraph(mode === 'simulate' && session ? session.getTelemetry() : null, { force: true });
    return {
      environment: resolvedEnv.id,
      floorEnabled: resolvedEnv.floorEnabled,
      gravityEnabled: resolvedEnv.gravityEnabled,
      gravityY: resolvedEnv.gravityY
    };
  }

  selEnv.addEventListener('change', () => {
    flushActiveInspectorEdit();
    assembly.environment = selEnv.value;
    delete assembly.floorEnabled;
    delete assembly.gravityEnabled;
    syncEnvControlsFromAssembly();
    markAssemblyMutated({ restartIfSim: true, refreshInspector: false });
  }, { signal: sig });

  chkEnvFloor?.addEventListener('change', () => {
    setEnvironmentFlags({ floorEnabled: Boolean(chkEnvFloor.checked) });
  }, { signal: sig });

  chkEnvGravity?.addEventListener('change', () => {
    setEnvironmentFlags({ gravityEnabled: Boolean(chkEnvGravity.checked) });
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

  function buildCleanAssemblySnapshot(overrides = {}) {
    const snapshot = { ...assembly, ...overrides };
    delete snapshot.workingScaleM;
    delete snapshot.simDtSec;
    const hasExplicitScale = assembly.workingScaleM != null
      || assembly.parts.length === 0
      || compiledPreview?.scaleChart?.isIdentityChart === false;
    const clampedScale = clampWorkshopScaleM(workingScaleM);
    if (hasExplicitScale && Math.abs(Math.log10(clampedScale)) > 0.05) {
      snapshot.workingScaleM = clampedScale;
    }
    if (userPinnedDt && Number.isFinite(simDtSec) && simDtSec > 0) {
      snapshot.simDtSec = simDtSec;
    }
    return snapshot;
  }

  inpTplName?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      btnSaveTpl?.click();
    }
  }, { signal: sig });

  btnSaveTpl.addEventListener('click', () => {
    try {
      flushActiveInspectorEdit();
      const title = String(inpTplName.value || '').trim().slice(0, 80).trim()
        || String(assembly.name || '').trim().slice(0, 80).trim()
        || 'Saved Assembly';
      const titleKey = title.toLowerCase();
      const activeMatch = activeTemplateId
        ? savedTemplates.find((t) => t.id === activeTemplateId && String(t.name || '').trim().slice(0, 80).trim().toLowerCase() === titleKey)
        : null;
      const existingByName = activeMatch
        || savedTemplates.find((t) => String(t.name || '').trim().slice(0, 80).trim().toLowerCase() === titleKey)
        || null;
      const tplId = existingByName
        ? existingByName.id
        : `tpl-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${partSeq++}-${Date.now().toString(36).slice(-4)}`;
      const maxExistingTs = savedTemplates.reduce((m, t) => Math.max(m, Number(t?.savedAtMs) || 0), 0);
      const snapshot = buildCleanAssemblySnapshot({
        id: tplId,
        name: title,
        savedAtMs: Math.max(Date.now(), maxExistingTs + 1)
      });
      const bounds = validateWorkshopAssemblyBounds(snapshot);
      if (!bounds.ok) {
        showToast(`Cannot save "${title}": ${bounds.error}`, 4500);
        return;
      }
      // Synchronous local commit FIRST so an immediate page reload never loses the save
      const syncRes = saveTemplateToStorageWithStatus(snapshot, undefined, savedTemplates);
      if (!syncRes.ok) {
        showToast(`Cannot save "${title}": ${syncRes.error}`, 4500);
        return;
      }
      const reqEpoch = ++tplMutationEpoch;
      savedTemplates = syncRes.templates;
      tplStorageHealthy = syncRes.persisted;
      assembly.id = tplId;
      assembly.name = title;
      assembly.savedAtMs = syncRes.savedTemplate.savedAtMs;
      if (snapshot.workingScaleM != null) assembly.workingScaleM = snapshot.workingScaleM;
      else delete assembly.workingScaleM;
      if (snapshot.simDtSec != null) assembly.simDtSec = snapshot.simDtSec;
      else delete assembly.simDtSec;
      inpTplName.value = title;
      activeTemplateId = tplId;
      pendingBootTemplateId = null;
      saveActiveWorkshopTemplateSelection(tplId);
      renderTemplateList();
      syncBrowserUrl({ templateId: tplId });
      const verb = existingByName ? 'Updated' : 'Saved';
      const savedCopy = syncRes.savedTemplate;
      const partCount = assembly.parts.length;
      void enqueueTemplateOp(async () => {
        try {
          const durableRes = await saveTemplateDurableWithStatus(savedCopy, undefined, tplStorageHealthy ? null : savedTemplates);
          await saveActiveWorkshopTemplateSelectionDurable(tplId);
          if (disposed || reqEpoch !== tplMutationEpoch) return;
          if (!durableRes.ok) {
            showToast(`Cannot save "${title}": ${durableRes.error}`, 4500);
            return;
          }
          savedTemplates = durableRes.templates;
          tplStorageHealthy = durableRes.persisted;
          renderTemplateList();
          const backendSuffix = (!durableRes.localPersisted && durableRes.idbPersisted)
            ? ' · IndexedDB'
            : (durableRes.partialLocalPersisted ? ' · IndexedDB+Local' : '');
          showToast(durableRes.persisted
            ? `${verb} template "${title}" (${partCount} parts${backendSuffix})`
            : `Saved "${title}" in session only (browser storage unavailable or full)`);
        } catch (err) {
          if (!disposed) showToast(`Save failed: ${err?.message || err}`, 4500);
        }
      });
    } catch (err) {
      showToast(`Save failed: ${err?.message || err}`, 4500);
    }
  }, { signal: sig });

  // ---- Full 19-Family Universal Law Graph Window, In-Volume Scale Labs (Same Viewport!), & PeerCompute Multiplayer ----
  scaleLabCtrl = createWorkshopScaleLabController({
    device,
    canvas,
    existingContext: renderer.context,
    existingFormat: renderer.format,
    dockMountEl: scaleLabMount,
    scaleStripEl: wsScaleLabStrip,
    viewportBarEl: wsViewportLabStrip,
    autoCheckboxEl: chkScaleAutoLab,
    headerBtnEl: btnWorkshopLabs,
    getScaleM: () => workingScaleM,
    getCameraTarget: () => [...camera.target],
    getSelectedPart: () => (selectedIdx >= 0 && selectedIdx < assembly.parts.length ? assembly.parts[selectedIdx] : null),
    isLightTheme: isLightThemeNow,
    onSnapScale: (nextScaleM) => {
      setWorkingScaleM(nextScaleM, { focusCamera: true, syncUrl: true });
    },
    onApplyCameraPose: (pose) => {
      if (!pose) return;
      camera.yaw = pose.yaw;
      camera.pitch = pose.pitch;
      camera.distance = pose.distance;
      camera.target = [...pose.target];
      sanitizeWorkshopCamera();
    },
    onFocusDockTab: () => {
      setRightDockTab('scale-lab');
      if (layoutCtrl.isMobileLayout()) setMobileDrawer('right');
      else layoutCtrl.setDockCollapsed('right', false);
    },
    onStateChange: (st) => {
      syncScaleLabBadges(st);
    },
    showToast,
    signal: sig
  });
  syncScaleLabBadges();

  fullLawModal = createWorkshopLawGraphModal({
    getFullLawGraph: (partIdx, tel) => computeCurrentFullLawGraph(partIdx, tel),
    getAssemblyParts: () => assembly.parts,
    signal: sig
  });
  const openFullLawWindow = (opts = {}) => {
    if (layoutCtrl.isMobileLayout()) closeMobileDrawers({ restoreFocus: false });
    fullLawModal.open({
      partIdx: opts.partIdx !== undefined ? opts.partIdx : -1,
      focusNodeId: opts.focusNodeId || null
    });
  };
  btnOpenLawGraph?.addEventListener('click', () => openFullLawWindow({ partIdx: -1 }), { signal: sig });
  hudPhysics?.addEventListener('click', () => openFullLawWindow({ partIdx: -1 }), { signal: sig });
  btnExpandLawGraph?.addEventListener('click', () => openFullLawWindow({ partIdx: getActiveLawGraphPartIdx() }), { signal: sig });

  function syncMpHeaderButton(st) {
    if (!btnWorkshopMp || !st) return;
    btnWorkshopMp.classList.toggle('active', Boolean(st.connected));
    btnWorkshopMp.setAttribute('aria-pressed', st.connected ? 'true' : 'false');
    if (st.connected) {
      const modeTag = st.workMode === 'personal' ? 'Zone' : 'Shared';
      btnWorkshopMp.textContent = `🌐 ${st.peerCount + 1}P · ${st.poolWorkerCount}W (${modeTag})`;
    } else {
      btnWorkshopMp.textContent = '🌐 Multi';
    }
  }

  function applyRemoteAssemblySnapshot(remoteAsm, meta = {}) {
    if (!remoteAsm || typeof remoteAsm !== 'object' || !Array.isArray(remoteAsm.parts)) return;
    applyingRemoteSync = true;
    try {
      const candidate = normalizeWorkshopAssembly(remoteAsm);
      const nextCompiled = compileWorkshopAssembly(candidate);
      const wasSim = mode === 'simulate';
      assembly = candidate;
      compiledPreview = nextCompiled;
      assemblyEpoch += 1;
      if (selectedIdx >= assembly.parts.length) selectedIdx = assembly.parts.length - 1;
      multiSelected.clear();
      if (selectedIdx >= 0) multiSelected.add(selectedIdx);
      recompilePreview();
      renderPartsList();
      syncInspectorFromSelection();
      if (wasSim) restartSimulation();
      if (meta.reason && meta.reason !== 'sync-response') {
        showToast(`Synced bench update (${assembly.parts.length} parts) from peer`);
      }
    } catch (err) {
      console.warn('[ulg-workshop-mp-sync]', err);
    } finally {
      applyingRemoteSync = false;
    }
  }

  mp = createWorkshopPeerComputeMultiplayer({
    onRemoteAssemblySync: (remoteAsm, meta) => applyRemoteAssemblySnapshot(remoteAsm, meta),
    onRemoteSimControl: ({ mode: rMode, simPlaying: rPlay, simDtSec: rDt, reset }) => {
      applyingRemoteSync = true;
      try {
        if (Number.isFinite(Number(rDt)) && Number(rDt) > 0) {
          setSimDt(Number(rDt), { syncUrl: false, pin: true });
        }
        if (rMode === 'simulate' && mode !== 'simulate') setMode('simulate');
        else if (rMode === 'build' && mode !== 'build') setMode('build');
        if (reset && session && !deviceLost) {
          session.reset();
          updateTelemetryDom(session.getTelemetry());
        }
        if (typeof rPlay === 'boolean' && mode === 'simulate') {
          setSimPlayingUi(rPlay);
        }
      } finally {
        applyingRemoteSync = false;
      }
    },
    onComputeTaskRequest: async ({ taskType, payload }) => {
      if (disposed || deviceLost) throw new Error('Peer WebGPU device unavailable');
      return enqueueGpuOp(async () => {
        if (disposed || deviceLost) throw new Error('Peer WebGPU device disposed');
        if (taskType === 'eshkol-distill-sample') {
          const tel = await runWorkshopDistillSampleWebGpu(device, payload.strippedAssembly, {
            axisName: payload.axisName || 'temperatureK',
            xVal: Number(payload.xVal) || 300,
            stepsPerSample: Math.max(1, Math.min(12, Math.trunc(Number(payload.stepsPerSample) || 6))),
            dtFrame: Number(payload.dtFrame) || (1 / 60),
            probeTag: `pool-${payload.probeTag || 's'}`
          });
          return tel ? {
            simTimeS: tel.simTimeS || 0,
            totalKeJ: tel.totalKeJ || 0,
            maxSolidTempK: tel.maxSolidTempK || 300,
            emPeakBT: tel.emPeakBT || 0,
            emPeakJ: tel.emPeakJ || 0,
            emLorentzTorqueNm: tel.emLorentzTorqueNm || 0,
            fusionPowerW: tel.fusionPowerW || 0,
            nucFissionPowerW: tel.nucFissionPowerW || 0,
            fvmPeakPressurePa: tel.fvmPeakPressurePa || 101325,
            fvmPeakTempK: tel.fvmPeakTempK || 300
          } : null;
        }
        if (taskType === 'sim-bench-step') {
          const steps = Math.max(1, Math.min(20, Math.trunc(Number(payload?.steps) || 2)));
          const dtUse = clampWorkshopSimDtS(Number(payload?.dt) || (1 / 60), { allowExtended: true });
          const sess = createWorkshopMultiphysicsSessionWebGpu(device, normalizeWorkshopAssembly(payload.assembly), {
            gridDims: [20, 14, 20],
            substepsPerFrame: 2,
            ppfIterations: 8,
            label: 'ulg-ws-pooled-sim'
          });
          let tel = null;
          try {
            for (let s = 0; s < steps; s += 1) {
              tel = await sess.step(dtUse, { readTelemetry: s === steps - 1 });
            }
          } finally {
            sess.dispose();
          }
          return tel ? {
            simTimeS: tel.simTimeS || 0,
            stepCount: tel.stepCount || steps,
            totalKeJ: tel.totalKeJ || 0,
            maxSolidTempK: tel.maxSolidTempK || 300,
            emPeakBT: tel.emPeakBT || 0,
            emPeakJ: tel.emPeakJ || 0,
            fusionPowerW: tel.fusionPowerW || 0,
            nucFissionPowerW: tel.nucFissionPowerW || 0,
            fvmPeakPressurePa: tel.fvmPeakPressurePa || 101325,
            bodies: Array.isArray(tel.bodies) ? tel.bodies.slice(0, 64).map((b) => ({ pos: b.pos, quat: b.quat, tempK: b.tempK })) : []
          } : null;
        }
        throw new Error(`Unsupported pooled compute taskType: ${taskType}`);
      });
    },
    onStateChange: (st) => {
      syncMpHeaderButton(st);
      mpUi?.refresh?.();
      fullLawModal?.refresh?.({ force: false });
    }
  });

  function buildPooledDistillExecutor() {
    const st = mp.getStatus();
    if (!st.connected || !st.computePoolEnabled || st.remotePoolWorkerCount <= 0) return null;
    return async (tasks, localRunner) => {
      const payloads = tasks.map((t) => t.payload);
      const sweepArr = await mp.executePooledSweep(payloads, {
        taskType: 'eshkol-distill-sample',
        localExecutor: async (payload) => localRunner({ payload })
      });
      const remoteCount = sweepArr.filter((r) => r?.remote).length;
      const localCount = sweepArr.length - remoteCount;
      return {
        results: sweepArr.map((r) => ({
          result: r?.result || null,
          workerId: r?.workerPeerId || mp.selfId,
          remote: Boolean(r?.remote)
        })),
        remoteCount,
        localCount
      };
    };
  }

  async function runDistillEshkolAction({ usePool = true, sampleCount = 5, stepsPerSample = 6 } = {}) {
    flushActiveInspectorEdit();
    if (distillInFlight || deviceLost || disposed || assembly.parts.length === 0) return null;
    distillInFlight = true;
    btnDistillEshkol.disabled = true;
    const reqEpoch = assemblyEpoch;
    const asmSnapshot = normalizeWorkshopAssembly(assembly);
    const distillAbort = new AbortController();
    activeDistillAbort = distillAbort;
    const pooledExecutor = usePool ? buildPooledDistillExecutor() : null;
    showToast(
      pooledExecutor
        ? `Running PeerCompute pooled GPU sweep (${mp.getStatus().poolWorkerCount} workers) -> Eshkol distillation...`
        : 'Running first-principles GPU sweep -> Eshkol Chebyshev distillation...',
      4000
    );
    let resultClosure = null;
    try {
      await enqueueGpuOp(async () => {
        if (disposed || deviceLost || distillAbort.signal.aborted) return;
        const closure = await distillWorkshopAssemblyClosureWebGpu(device, asmSnapshot, {
          axisName: 'temperatureK',
          axisUnit: 'K',
          range: [300, 900],
          sampleCount,
          stepsPerSample,
          degree: Math.min(4, Math.max(2, sampleCount - 1)),
          signal: distillAbort.signal,
          pooledExecutor
        });
        resultClosure = closure;
        if (!disposed && !deviceLost && assemblyEpoch === reqEpoch) {
          assembly.eshkolClosure = closure;
          recompilePreview();
          const errPct = (closure.maxRelError * 100).toFixed(2);
          const poolStr = closure.peerComputePool?.usedPool
            ? ` [Pool ${closure.peerComputePool.remoteCount} remote / ${closure.peerComputePool.localCount} local]`
            : '';
          showToast(closure.certifiedWithinTolerance === true
            ? `Distilled Eshkol closure: ${closure.observable}(T) · err ${errPct}%${poolStr}`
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
    return resultClosure;
  }

  mpUi = createWorkshopMultiplayerUi({
    mp,
    getCurrentAssembly: () => assembly,
    onJoinRoom: async ({ roomId, relayUrl }) => {
      mp.setWorkingScaleM(workingScaleM);
      const st = await mp.joinRoom({ roomId, relayUrl, initialAssembly: assembly });
      syncBrowserUrl({});
      showToast(`Joined PeerCompute room "${st.roomId}" (${st.transportKind})`);
    },
    onLeaveRoom: () => {
      mp.leaveRoom();
      syncBrowserUrl({});
      showToast('Left PeerCompute multiplayer room');
    },
    onSwitchSharedBench: () => {
      const b = mp.switchToSharedBench();
      if (b?.assembly) applyRemoteAssemblySnapshot(b.assembly, { benchId: b.benchId, reason: 'switch-bench' });
      syncBrowserUrl({});
      showToast('Switched to Shared Main Collaborative Bench');
    },
    onClaimPersonalBench: () => {
      mp.setWorkingScaleM(workingScaleM);
      const b = mp.claimPersonalBench(assembly);
      syncBrowserUrl({});
      showToast(`Claimed Personal Bench Zone at (${b.origin[0].toFixed(1)}, ${b.origin[2].toFixed(1)}) m`);
    },
    onSwitchToBench: (benchId) => {
      const res = mp.switchToBench(benchId, { currentAssembly: assembly });
      if (!res?.ok) {
        showToast('That personal bench is Solo Locked by its owner.');
        return;
      }
      if (res.bench?.assembly) applyRemoteAssemblySnapshot(res.bench.assembly, { benchId, reason: 'switch-bench' });
      syncBrowserUrl({});
      showToast(`Entered bench "${benchId}"`);
    },
    onCopyBenchToLocal: (benchId) => {
      const b = mp.getBench(benchId);
      if (b?.assembly) {
        loadAssembly(b.assembly);
        showToast(`Copied assembly from "${benchId}" to your active bench`);
      }
    },
    onWarpToOrigin: (origin, benchId) => {
      if (Array.isArray(origin) && origin.length >= 3) {
        camera.target = [origin[0], Math.max(0.4, origin[1] + 0.4), origin[2]];
        sanitizeWorkshopCamera();
        renderCurrentFrame();
        showToast(`Camera warped to ${benchId} (${origin[0].toFixed(1)}, ${origin[2].toFixed(1)}) m`);
      }
    },
    onTogglePersonalCollab: (allow) => {
      mp.setPersonalBenchCollab(allow);
      showToast(allow ? 'Personal bench unlocked for peer collaboration' : 'Personal bench set to Solo Lock');
    },
    onToggleComputePool: (enabled) => {
      mp.setComputePoolEnabled(enabled);
      showToast(enabled ? 'Local GPU/CPU added to room compute pool' : 'Removed local node from room compute pool');
    },
    onDelegateStrongestPeer: () => {
      const res = mp.delegateBenchComputeToStrongestPeer();
      if (res) {
        showToast(res.isRemote
          ? `Delegated bench compute lease to peer "${res.workerCallsign}"`
          : 'Local node is currently the strongest available GPU worker');
      }
    },
    onDistillEshkolPooled: () => {
      void runDistillEshkolAction({ usePool: true });
    },
    onCopyInviteUrl: async ({ roomId, relayUrl }) => {
      const inviteUrl = buildWorkshopPresetUrl(window.location.href, {
        presetId: presets.some((p) => p.id === assembly.id) ? assembly.id : null,
        empty: assembly.parts.length === 0,
        sim: mode === 'simulate',
        dtSec: simDtSec,
        scaleM: workingScaleM,
        emSensor: emSensorState,
        roomId,
        relayUrl,
        benchMode: 'shared'
      });
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(inviteUrl);
          showToast(`Copied PeerCompute room invite: ?room=${roomId}`);
        } else {
          showToast(inviteUrl, 4500);
        }
      } catch {
        showToast(inviteUrl, 4500);
      }
    },
    signal: sig
  });
  btnWorkshopMp?.addEventListener('click', () => mpUi.toggle(), { signal: sig });

  btnDistillEshkol.addEventListener('click', () => {
    void runDistillEshkolAction({ usePool: true });
  }, { signal: sig });

  btnExportJson.addEventListener('click', () => {
    flushActiveInspectorEdit();
    lastJsonTrigger = btnExportJson;
    txtJsonIo.value = serializeWorkshopAssemblyJson(buildCleanAssemblySnapshot());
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
      loadAssembly(imported, { activeTemplateId: null });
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
    if (simTrackTarget && (Math.abs(dxPx) > 0.5 || Math.abs(dyPx) > 0.5)) {
      clearSimTrackTarget({ silent: true });
    }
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
    camera.target[1] = isLabScaleContext()
      ? Math.max(0.05, camera.target[1] + (dyPx * uy) * scale)
      : (camera.target[1] + (dyPx * uy) * scale);
    camera.target[2] += (-dxPx * rz + dyPx * uz) * scale;
    sanitizeWorkshopCamera();
  }

  function applyWorkshopZoomFactor(factor, { trackScale = true } = {}) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    simTrackDesiredDist = null;
    sanitizeWorkshopCamera();
    camera.distance = clampWorkshopCameraDistance(
      camera.distance * factor,
      WORKSHOP_CAMERA_ABS_MAX_DIST,
      WORKSHOP_CAMERA_ABS_MIN_DIST
    );
    if (trackScale) {
      syncWorkingScaleFromCamera({ syncUrl: false });
    }
  }

  btnCamZoomIn?.addEventListener('click', () => applyWorkshopZoomFactor(1 / 1.24), { signal: sig });
  btnCamZoomOut?.addEventListener('click', () => applyWorkshopZoomFactor(1.24), { signal: sig });
  btnCamFrame?.addEventListener('click', () => {
    if (scaleLabCtrl?.isNuclearActive?.()) {
      const pose = scaleLabCtrl.getNuclearCameraPose?.();
      if (pose) {
        camera.yaw = pose.yaw; camera.pitch = pose.pitch; camera.distance = pose.distance; camera.target = [...pose.target];
        sanitizeWorkshopCamera();
      }
      return;
    }
    frameCameraToAssembly();
  }, { signal: sig });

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
    // Live Wings3D modal op: mouse LMB confirms, RMB cancels; touch drags value live instead of instant-commit!
    if (mode === 'build' && wingsCtrl.isModalActive()) {
      if (ev.pointerType === 'touch') {
        dragState = {
          pointerId: ev.pointerId,
          pointerType: 'touch',
          kind: 'wings-modal-touch',
          startX: ev.clientX,
          startY: ev.clientY
        };
        return;
      }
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
      // 2. Check 3D Gizmo axis hit on selection centroid (single OR multi-selected group Move / Rotate / Scale!)
      const gPos = getSelectionGizmoPos();
      if (gPos && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey) {
        const { threshold, length } = getGizmoPickParams();
        const axis = pickGizmoAxis(ray, gPos, threshold, length);
        if (axis !== null) {
          const groupIdxs = [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length);
          if (groupIdxs.length === 0 && selectedIdx >= 0) groupIdxs.push(selectedIdx);
          wingsCtrl.pushUndoSnapshot(`${wingsCtrl.getGizmoMode()} gizmo`);
          const startProj = projectRayOntoAxis(ray, gPos, axis);
          const groupStarts = groupIdxs.map((idx) => {
            const pt = assembly.parts[idx];
            return {
              idx,
              pos: [...pt.pos],
              rotDeg: [...pt.rotDeg],
              quat: eulerDegToQuat(pt.rotDeg),
              scale: [...pt.scale],
              customMesh: pt.customMesh ? cloneWingsMesh(pt.customMesh) : null
            };
          });
          dragState = {
            pointerId: ev.pointerId,
            pointerType: ev.pointerType || 'mouse',
            kind: 'gizmo',
            gizmoMode: wingsCtrl.getGizmoMode(),
            axis,
            partIdx: selectedIdx,
            startPos: [...gPos],
            startRot: selectedIdx >= 0 && assembly.parts[selectedIdx] ? [...assembly.parts[selectedIdx].rotDeg] : [0, 0, 0],
            startScale: selectedIdx >= 0 && assembly.parts[selectedIdx] ? [...assembly.parts[selectedIdx].scale] : [0.14, 0.14, 0.14],
            groupStarts,
            startX: ev.clientX,
            startProj
          };
          return;
        }
      }

      // 3. Multi-Part Selection: Shift+Click/Drag (add), Ctrl/Cmd+Click/Drag (toggle), or Box Tool (replace)!
      const hitIdx = pickPartAtRay(ray, assembly.parts);
      if (ev.shiftKey || ev.ctrlKey || ev.metaKey || boxSelectToolActive) {
        const marqueeMode = (ev.ctrlKey || ev.metaKey) ? 'toggle' : (ev.shiftKey ? 'add' : 'replace');
        const rect = canvas.getBoundingClientRect();
        dragState = {
          pointerId: ev.pointerId,
          pointerType: ev.pointerType || 'mouse',
          kind: 'marquee-or-click',
          marqueeMode,
          hitIdx,
          movedPx: 0,
          startX: ev.clientX,
          startY: ev.clientY,
          localStartX: ev.clientX - rect.left,
          localStartY: ev.clientY - rect.top,
          localCurX: ev.clientX - rect.left,
          localCurY: ev.clientY - rect.top
        };
        updateCanvasCursor();
        return;
      }

      // 4. Plain LMB ray-pick part (preserves multi-select if user drags to orbit; narrows on click release)
      if (hitIdx >= 0) {
        const alreadyMulti = multiSelected.size > 1 && multiSelected.has(hitIdx);
        if (!alreadyMulti) {
          const changed = hitIdx !== selectedIdx || multiSelected.size > 1;
          selectPartIndex(hitIdx, { mode: 'replace' });
          if (changed) wingsCtrl.onPartSelectionChanged();
        }
        dragState = {
          pointerId: ev.pointerId,
          pointerType: ev.pointerType || 'mouse',
          kind: 'orbit',
          wasRmb: false,
          clickedPartIdx: alreadyMulti ? hitIdx : -1,
          clearOnClick: false,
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
      const scM = session?.scaleChart?.chartScaleM || 1.0;
      for (const b of tel.bodies || []) {
        const compiledBody = session.compiled.bodies[b.bodyIdx];
        const r = Math.max(0.18 * scM, compiledBody?.boundRSi || ((compiledBody?.boundR || 0.25) * scM));
        const oc = [ray.origin[0] - b.pos[0], ray.origin[1] - b.pos[1], ray.origin[2] - b.pos[2]];
        const bDot = oc[0] * ray.dir[0] + oc[1] * ray.dir[1] + oc[2] * ray.dir[2];
        const cDot = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - r * r;
        const disc = bDot * bDot - cDot;
        if (disc >= 0) {
          const t = -bDot - Math.sqrt(disc);
          if (t > 0.05 * scM && t < bestT) { bestT = t; bestBi = b.bodyIdx; }
        }
      }
      const distT = Number.isFinite(bestT) ? bestT : camera.distance;
      const hitPos = [
        ray.origin[0] + ray.dir[0] * distT,
        isLabScaleContext() ? Math.max(0.05, ray.origin[1] + ray.dir[1] * distT) : (ray.origin[1] + ray.dir[1] * distT),
        ray.origin[2] + ray.dir[2] * distT
      ];
      if (bestBi < 0 && Array.isArray(tel.bodies) && tel.bodies.length > 0) {
        let nearDist = 0.72 * scM;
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
        radius: 0.42 * scM
      });
      dragState = { pointerId: ev.pointerId, pointerType: ev.pointerType || 'mouse', kind: 'interact', bodyIdx: bestBi, distT, toolCode, strength, pos: hitPos, startTs: performance.now(), scM };
      updateCanvasCursor();
      return;
    }

    const isPanGesture = ev.button === 2 || ev.button === 1 || ev.altKey || (mode === 'simulate' && ev.shiftKey);
    const canSimSelect = Boolean(!isPanGesture && ev.button === 0 && mode === 'simulate' && session && activeTool === 'orbit');
    dragState = {
      pointerId: ev.pointerId,
      pointerType: ev.pointerType || 'mouse',
      kind: isPanGesture ? 'pan' : 'orbit',
      wasRmb: ev.button === 2,
      clearOnClick: !isPanGesture && ev.button === 0 && mode === 'build' && wingsCtrl.getSelectionMode() === 'body',
      simClickNdc: canSimSelect ? { ndcX, ndcY, aspect } : null,
      clickedPartIdx: -1,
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

  canvas.addEventListener('dblclick', (ev) => {
    if (mode !== 'simulate' || !session || activeTool !== 'orbit') return;
    const { ndcX, ndcY, aspect } = canvasNdc(ev);
    const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);
    const rectH = canvas.getBoundingClientRect().height || 720;
    const hit = pickSimulatedObjectAtRay(ray, {
      compiled: session.compiled || compiledPreview,
      telemetry: session.getTelemetry?.(),
      parts: assembly.parts,
      viewportH: rectH,
      minPickPx: 22
    });
    if (hit) {
      lockSimTrackOnTarget(hit, { frame: true, toast: true });
    }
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
      const hoverGizmoPos = mode === 'build' && wingsCtrl.getSelectionMode() === 'body' ? getSelectionGizmoPos() : null;
      if (hoverGizmoPos) {
        const { ndcX, ndcY, aspect } = canvasNdc(ev);
        const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);
        wingsCtrl.updateHoverSubElement(ray);
        const { threshold, length } = getGizmoPickParams();
        const ax = pickGizmoAxis(ray, hoverGizmoPos, threshold, length);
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
    dragState.movedPx = Math.max(dragState.movedPx || 0, Math.hypot(ev.clientX - dragState.startX, ev.clientY - dragState.startY));
    if (dragState.kind === 'marquee-or-click') {
      const rect = canvas.getBoundingClientRect();
      dragState.localCurX = Math.max(0, Math.min(rect.width, ev.clientX - rect.left));
      dragState.localCurY = Math.max(0, Math.min(rect.height, ev.clientY - rect.top));
      if (dragState.movedPx >= 5 && wsMarqueeBox) {
        const x0 = Math.min(dragState.localStartX, dragState.localCurX);
        const y0 = Math.min(dragState.localStartY, dragState.localCurY);
        const w = Math.max(2, Math.abs(dragState.localCurX - dragState.localStartX));
        const h = Math.max(2, Math.abs(dragState.localCurY - dragState.localStartY));
        wsMarqueeBox.style.left = `${x0}px`;
        wsMarqueeBox.style.top = `${y0}px`;
        wsMarqueeBox.style.width = `${w}px`;
        wsMarqueeBox.style.height = `${h}px`;
        wsMarqueeBox.setAttribute('data-mode', dragState.marqueeMode);
        wsMarqueeBox.classList.remove('hidden');
        if (wsMarqueeBadge) {
          const hitCnt = computeMarqueeHitIndices({ x0, y0, x1: x0 + w, y1: y0 + h }).length;
          const prefix = dragState.marqueeMode === 'add' ? '+' : (dragState.marqueeMode === 'toggle' ? '±' : '');
          wsMarqueeBadge.textContent = `${prefix}${hitCnt} part${hitCnt === 1 ? '' : 's'}`;
        }
      }
    } else if (dragState.kind === 'tweak') {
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
        const minPitch = isLabScaleContext() ? 0.06 : -1.48;
        camera.yaw -= dx * sens;
        camera.pitch = Math.max(minPitch, Math.min(1.48, camera.pitch + dy * sens));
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
      const groupStarts = Array.isArray(dragState.groupStarts) && dragState.groupStarts.length > 0
        ? dragState.groupStarts
        : [{ idx: dragState.partIdx, pos: dragState.startPos, rotDeg: dragState.startRot, quat: eulerDegToQuat(dragState.startRot), scale: dragState.startScale, customMesh: null }];
      const pivot = dragState.startPos;
      const snapStep = getGridSnapStepM();
      const roundLab = (v) => (isLabScaleContext() ? Number(v.toFixed(3)) : v);
      const axisVec = dragState.axis === 0 ? [1, 0, 0] : (dragState.axis === 1 ? [0, 1, 0] : [0, 0, 1]);

      if (dragState.gizmoMode === 'rotate') {
        let degDelta = (ev.clientX - dragState.startX) * 0.85;
        if (chkGridSnap.checked) degDelta = Math.round(degDelta / 5) * 5;
        const rad = (degDelta * Math.PI) / 180;
        const half = rad * 0.5;
        const qDelta = [axisVec[0] * Math.sin(half), axisVec[1] * Math.sin(half), axisVec[2] * Math.sin(half), Math.cos(half)];
        for (const st of groupStarts) {
          const pt = assembly.parts[st.idx];
          if (!pt) continue;
          if (groupStarts.length === 1) {
            pt.rotDeg[dragState.axis] = Math.max(-360, Math.min(360, Number((st.rotDeg[dragState.axis] + degDelta).toFixed(1))));
          } else {
            const rel = [st.pos[0] - pivot[0], st.pos[1] - pivot[1], st.pos[2] - pivot[2]];
            const rRot = quatRotateVec(qDelta, rel);
            pt.pos = [
              Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundLab(pivot[0] + rRot[0]))),
              Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundLab(pivot[1] + rRot[1]))),
              Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundLab(pivot[2] + rRot[2])))
            ];
            pt.rotDeg = quatToEulerDeg(quatNorm(quatMul(qDelta, st.quat)));
          }
        }
      } else if (dragState.gizmoMode === 'scale') {
        const refScaleSpan = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, camera.distance * 0.25);
        const factor = Math.max(0.15, Math.min(4.0, 1 + (delta / refScaleSpan) * 1.1));
        for (const st of groupStarts) {
          const pt = assembly.parts[st.idx];
          if (!pt) continue;
          if (pt.shape === 'CustomMesh' && st.customMesh) {
            const axName = dragState.axis === 0 ? 'x' : (dragState.axis === 1 ? 'y' : 'z');
            const res = wingsTransformSelection(cloneWingsMesh(st.customMesh), {
              mode: 'body', selection: [0], op: 'scale', axis: axName, amount: factor - 1
            });
            pt.customMesh = res.mesh;
          } else {
            pt.scale[dragState.axis] = Math.max(
              WORKSHOP_MIN_HALF_EXTENT_M,
              Math.min(WORKSHOP_MAX_HALF_EXTENT_M, roundLab(st.scale[dragState.axis] * factor))
            );
          }
          if (groupStarts.length > 1) {
            pt.pos[dragState.axis] = Math.max(
              -WORKSHOP_MAX_POS_M,
              Math.min(WORKSHOP_MAX_POS_M, roundLab(pivot[dragState.axis] + (st.pos[dragState.axis] - pivot[dragState.axis]) * factor))
            );
          }
        }
      } else {
        if (chkGridSnap.checked && snapStep > 0) delta = Math.round(delta / snapStep) * snapStep;
        for (const st of groupStarts) {
          const pt = assembly.parts[st.idx];
          if (!pt) continue;
          const nextV = st.pos[dragState.axis] + delta;
          pt.pos[dragState.axis] = (dragState.axis === 1 && isLabScaleContext())
            ? Math.max(0.02, Math.min(WORKSHOP_MAX_POS_M, roundLab(nextV)))
            : Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundLab(nextV)));
        }
      }
      markAssemblyMutated({ refreshInspector: true });
    } else if (dragState.kind === 'interact' && session) {
      const { ndcX, ndcY, aspect } = canvasNdc(ev);
      const ray = cameraRayFromNdc(camera, aspect, ndcX, ndcY);
      const scM = session?.scaleChart?.chartScaleM || 1.0;
      const pos = [
        ray.origin[0] + ray.dir[0] * dragState.distT,
        isLabScaleContext() ? Math.max(0.05, ray.origin[1] + ray.dir[1] * dragState.distT) : (ray.origin[1] + ray.dir[1] * dragState.distT),
        ray.origin[2] + ray.dir[2] * dragState.distT
      ];
      dragState.pos = pos;
      session.setInteraction({
        mode: dragState.toolCode,
        bodyIdx: dragState.bodyIdx,
        pos,
        strength: dragState.strength,
        radius: 0.42 * scM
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
      const finished = dragState;
      const openWingsMenu = Boolean(mode === 'build' && finished?.wasRmb && (finished.movedPx || 0) < 5);
      clearDrag();
      if (finished?.kind === 'marquee-or-click' && ev.type === 'pointerup') {
        if ((finished.movedPx || 0) >= 5) {
          applyMarqueeSelection({
            x0: finished.localStartX,
            y0: finished.localStartY,
            x1: finished.localCurX,
            y1: finished.localCurY
          }, finished.marqueeMode);
        } else if (finished.hitIdx >= 0) {
          selectPartIndex(finished.hitIdx, { mode: finished.marqueeMode });
          wingsCtrl.onPartSelectionChanged();
        } else if (finished.marqueeMode === 'replace') {
          clearSelection();
          wingsCtrl.onPartSelectionChanged();
        }
      } else if (finished?.kind === 'orbit' && ev.type === 'pointerup' && (finished.movedPx || 0) < 5) {
        if (finished.simClickNdc && mode === 'simulate' && session && activeTool === 'orbit') {
          const ray = cameraRayFromNdc(camera, finished.simClickNdc.aspect, finished.simClickNdc.ndcX, finished.simClickNdc.ndcY);
          const rectH = canvas.getBoundingClientRect().height || 720;
          const hit = pickSimulatedObjectAtRay(ray, {
            compiled: session.compiled || compiledPreview,
            telemetry: session.getTelemetry?.(),
            parts: assembly.parts,
            viewportH: rectH,
            minPickPx: 22
          });
          if (hit) {
            lockSimTrackOnTarget(hit, { frame: false, toast: true });
          } else if (simTrackTarget) {
            clearSimTrackTarget({ silent: false });
          }
        } else if (finished.clearOnClick) {
          clearSelection();
          wingsCtrl.onPartSelectionChanged();
        } else if (Number.isInteger(finished.clickedPartIdx) && finished.clickedPartIdx >= 0 && multiSelected.size > 1) {
          selectPartIndex(finished.clickedPartIdx, { mode: 'replace' });
          wingsCtrl.onPartSelectionChanged();
        }
      }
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
  let wheelStreakDir = 0;
  let wheelStreakNotches = 0;
  let lastWheelTs = 0;
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const dy = normalizeWheelDeltaY(ev);
    const dir = dy > 0 ? 1 : (dy < 0 ? -1 : 0);
    const nowTs = performance.now();
    const norm = Math.max(-2.5, Math.min(2.5, dy / 120));
    const streakDelta = Math.min(1.0, Math.abs(norm));
    if (dir !== 0 && dir === wheelStreakDir && (nowTs - lastWheelTs) < 650) {
      wheelStreakNotches += streakDelta;
    } else {
      wheelStreakDir = dir;
      wheelStreakNotches = streakDelta;
    }
    lastWheelTs = nowTs;
    const inLabPrecisionBand = camera.distance >= 0.05 && camera.distance <= 500.0;
    let zoomBase = inLabPrecisionBand ? 1.085 : 1.11;
    if (ev.shiftKey) {
      zoomBase = 3.50;
    } else if (inLabPrecisionBand) {
      if (wheelStreakNotches > 22) {
        const ramp = Math.min(1.0, (wheelStreakNotches - 22) / 26);
        zoomBase = 1.085 + 1.265 * ramp * ramp;
      }
    } else if (wheelStreakNotches > 10) {
      const ramp = Math.min(1.0, (wheelStreakNotches - 10) / 22);
      zoomBase = 1.11 + 1.34 * ramp * ramp;
    }
    applyWorkshopZoomFactor(Math.pow(zoomBase, norm));
  }, { passive: false, signal: sig });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (dragState?.kind === 'marquee-or-click') {
        clearDrag();
        return;
      }
      if (jsonIoBox && !jsonIoBox.classList.contains('hidden') && jsonIoBox.contains(document.activeElement)) {
        closeJsonIoBox({ restoreFocus: true });
        return;
      }
      closeMobileDrawers({ restoreFocus: true });
      closeJsonIoBox({ restoreFocus: true });
      if (boxSelectToolActive) {
        setBoxSelectTool(false);
        return;
      }
      if (mode === 'simulate' && simTrackTarget) {
        clearSimTrackTarget({ silent: false });
        return;
      }
      if (mode === 'build' && wingsCtrl.getSelectionMode() === 'body' && multiSelected.size > 0) {
        clearSelection();
        wingsCtrl.onPartSelectionChanged();
      }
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
    const isTextInput = Boolean(activeEl?.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !isTextInput) {
      const kLow = String(ev.key || '').toLowerCase();
      const hasTextSel = Boolean(window.getSelection?.()?.toString?.()?.trim());
      if (kLow === 'c' && !hasTextSel && wingsCtrl.getSelectionMode() === 'body' && !scaleLabCtrl?.isNuclearActive?.()) {
        if (multiSelected.size > 0 || (selectedIdx >= 0 && selectedIdx < assembly.parts.length)) {
          ev.preventDefault();
          copySelectedParts();
          return;
        }
      }
      if (kLow === 'v' && !hasTextSel && wingsCtrl.getSelectionMode() === 'body' && !scaleLabCtrl?.isNuclearActive?.()) {
        if (partsClipboard?.parts?.length || loadPartsClipboardFromStorage()?.parts?.length) {
          ev.preventDefault();
          pasteCopiedParts();
          return;
        }
      }
      if (mode === 'build') {
        if (kLow === 'a' && wingsCtrl.getSelectionMode() === 'body') {
          ev.preventDefault();
          selectPartIndices(assembly.parts.map((_, i) => i));
          showToast(`Selected all ${assembly.parts.length} parts`, 1400);
          return;
        }
        if (kLow === 'd') {
          ev.preventDefault();
          duplicateSelectedParts();
          return;
        }
      }
    }
    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && !isTypingTarget) {
      if (ev.key === '[') {
        ev.preventDefault();
        layoutCtrl.toggleDockCollapsed('left');
        return;
      }
      if (ev.key === ']') {
        ev.preventDefault();
        layoutCtrl.toggleDockCollapsed('right');
        return;
      }
      if ((ev.key === 'Delete' || ev.key === 'Backspace') && mode === 'build' && wingsCtrl.getSelectionMode() === 'body' && multiSelected.size > 0) {
        ev.preventDefault();
        deleteSelectedParts();
        return;
      }
      if (String(ev.key || '').toLowerCase() === 'q' && mode === 'build' && wingsCtrl.getSelectionMode() === 'body') {
        ev.preventDefault();
        setBoxSelectTool(!boxSelectToolActive);
        return;
      }
      const inSubElementMode = mode === 'build' && wingsCtrl.getSelectionMode() !== 'body';
      if ((ev.key === '-' || ev.key === '_') && !inSubElementMode) {
        ev.preventDefault();
        applyWorkshopZoomFactor(1.18);
        return;
      }
      if ((ev.key === '=' || ev.key === '+') && !inSubElementMode) {
        ev.preventDefault();
        applyWorkshopZoomFactor(1 / 1.18);
        return;
      }
      const isShiftF = String(ev.key || '').toLowerCase() === 'f' && (mode !== 'build' || ev.shiftKey);
      if (ev.key === '0' || isShiftF) {
        ev.preventDefault();
        if (scaleLabCtrl?.isNuclearActive?.()) {
          const pose = scaleLabCtrl.getNuclearCameraPose?.();
          if (pose) {
            camera.yaw = pose.yaw; camera.pitch = pose.pitch; camera.distance = pose.distance; camera.target = [...pose.target];
            sanitizeWorkshopCamera();
          }
          return;
        }
        frameCameraToAssembly({ smooth: Boolean(mode === 'simulate' && simTrackTarget) });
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
    if (!layoutCtrl.isMobileLayout()) closeMobileDrawers({ restoreFocus: false });
  });
  ro.observe(canvas);
  syncCanvasSize();

  // Initial UI render
  selPreset.value = presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0].id;
  selEnv.value = assembly.environment;
  syncEnvControlsFromAssembly();
  inpTplName.value = assembly.name;
  recompilePreview();
  renderPartsList();
  syncInspectorFromSelection();
  renderTemplateList();
  // Hydrate durable IndexedDB template backup asynchronously (recovers templates & newer updates even if origin localStorage was full)
  const bootTplEpoch = tplMutationEpoch;
  void enqueueTemplateOp(async () => {
    const [durableTemplates, idbActiveId] = await Promise.all([
      loadSavedTemplatesDurable(),
      loadActiveWorkshopTemplateSelectionFromIdb()
    ]);
    const wasPendingId = pendingBootTemplateId;
    bootIdbHydrated = true;
    pendingBootTemplateId = null;
    if (disposed || !Array.isArray(durableTemplates)) return;
    if (bootTplEpoch === tplMutationEpoch && JSON.stringify(durableTemplates) !== JSON.stringify(savedTemplates)) {
      savedTemplates = durableTemplates;
      renderTemplateList();
    }
    if (bootTplEpoch === tplMutationEpoch && assemblyEpoch === bootAssemblyEpoch) {
      const targetId = wasPendingId
        || activeTemplateId
        || ((!urlOpts.startEmpty && !urlOpts.hasExplicitPreset && !urlOpts.hasExplicitTemplate && idbActiveId) ? idbActiveId : null);
      const foundIdb = targetId ? durableTemplates.find((t) => t.id === targetId) : null;
      if (foundIdb) {
        const shouldUpgrade = Boolean(wasPendingId)
          || !activeTemplateId
          || (Number(foundIdb.savedAtMs) || 0) > bootLoadedSavedAtMs
          || (bootLoadedTemplateSnapshotJson !== null && JSON.stringify(normalizeWorkshopAssembly(foundIdb)) !== bootLoadedTemplateSnapshotJson);
        if (shouldUpgrade) {
          try {
            loadAssembly(foundIdb, { activeTemplateId: foundIdb.id, preserveSimParam: Boolean(urlOpts.autoStartSim) });
            if (urlOpts.hasCustomScale) {
              setWorkingScaleM(urlOpts.workingScaleM, { focusCamera: true, syncUrl: false });
            }
            if (urlOpts.hasCustomDt) {
              setSimDt(urlOpts.simDtSec, { syncUrl: false, pin: true });
            }
            syncBrowserUrl({ templateId: foundIdb.id, sim: Boolean(urlOpts.autoStartSim && foundIdb.parts.length > 0) });
            if (urlOpts.autoStartSim && foundIdb.parts.length > 0 && mode !== 'simulate') {
              setMode('simulate');
            }
            showToast(`Restored template "${foundIdb.name}"`);
          } catch (err) {
            showToast(`Cannot restore template "${foundIdb.name}": ${err?.message || err}`);
          }
        }
      } else if (wasPendingId) {
        syncBrowserUrl({});
        if (urlOpts.autoStartSim && assembly.parts.length > 0 && mode !== 'simulate') {
          setMode('simulate');
        }
      }
    }
  });
  window.addEventListener('paste', (ev) => {
    if (disposed) return;
    const activeEl = document.activeElement;
    const tag = String(activeEl?.tagName || '').toUpperCase();
    if (activeEl?.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (scaleLabCtrl?.isNuclearActive?.() || wingsCtrl.getSelectionMode() !== 'body') return;
    const raw = ev.clipboardData?.getData?.('text/plain') || '';
    if (!raw || !raw.includes(ULG_WORKSHOP_CLIPBOARD_SCHEMA)) return;
    const parsed = parseWorkshopPartsClipboard(raw);
    if (!parsed) return;
    ev.preventDefault();
    pasteCopiedParts({ rawText: raw });
  }, { signal: sig });
  window.addEventListener('storage', (ev) => {
    if (disposed) return;
    if (ev.key === ULG_WORKSHOP_TEMPLATE_STORAGE_KEY || ev.key === ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY || ev.key === null) {
      const reqEpoch = tplMutationEpoch;
      void enqueueTemplateOp(async () => {
        const durableTemplates = await loadSavedTemplatesDurable();
        if (disposed || reqEpoch !== tplMutationEpoch || !Array.isArray(durableTemplates)) return;
        savedTemplates = durableTemplates;
        renderTemplateList();
      });
    }
    if (ev.key === ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY || ev.key === null) {
      partsClipboard = loadPartsClipboardFromStorage();
      partsClipboardPasteSeq = 0;
      syncClipboardButtonsUi();
    }
  }, { signal: sig });
  isLoadingAssembly = true;
  try {
    frameCameraToAssembly();
  } finally {
    isLoadingAssembly = false;
  }
  scaleLabCtrl?.refreshForScaleAndPart?.({ allowAutoActivate: false });
  syncClipboardButtonsUi();
  if (bootTpl.source === 'storage' && activeTemplateId) {
    syncBrowserUrl({ templateId: activeTemplateId, sim: Boolean(urlOpts.autoStartSim) });
  } else {
    syncPresetLinksUi(presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0].id, activeTemplateId);
  }
  const urlSearchParams = new URLSearchParams(window.location.search);
  const rawUrlSlab = urlSearchParams.get('slab');
  const rawUrlLab = urlSearchParams.get('lab');
  const rawUrlFac = urlSearchParams.get('facility');
  if (rawUrlSlab && scaleLabCtrl) {
    const [domId, modeId] = String(rawUrlSlab).trim().toLowerCase().split(':');
    const isNuc = domId === 'nuclear';
    void scaleLabCtrl.activate(domId, modeId || null, { snapScale: !isNuc, syncPart: !isNuc, focusDock: true });
  } else if (rawUrlLab && scaleLabCtrl) {
    const k = String(rawUrlLab).trim().toLowerCase();
    const mappedDom = k === 'nuclear' ? 'nuclear'
      : ((k === 'elements' || k === 'materials') ? 'materials'
        : (k === 'organic' ? 'organic' : (k === 'life' || k === 'bio' ? 'life' : null)));
    if (mappedDom) {
      void scaleLabCtrl.activate(mappedDom, null, { snapScale: mappedDom !== 'nuclear', syncPart: mappedDom !== 'nuclear', focusDock: true });
    }
  } else if (rawUrlFac && NUCLEAR_FACILITIES.includes(String(rawUrlFac).trim().toLowerCase()) && scaleLabCtrl) {
    void scaleLabCtrl.activate('nuclear', String(rawUrlFac).trim().toLowerCase(), { snapScale: false, syncPart: false, focusDock: true });
  }
  if (urlOpts.mpRoomId && mp) {
    mp.setWorkingScaleM(workingScaleM);
    void mp.joinRoom({
      roomId: urlOpts.mpRoomId,
      relayUrl: urlOpts.mpRelayUrl || '',
      initialMode: urlOpts.mpBenchMode || 'shared',
      initialAssembly: assembly
    });
  }
  if (urlOpts.autoStartSim && assembly.parts.length > 0 && !pendingBootTemplateId) {
    setMode('simulate');
  } else {
    setTimeout(() => {
      if (!disposed && !deviceLost && !session) {
        try { prewarmWorkshopPpfPipelines(device); } catch {}
      }
    }, 80);
  }

  function renderCurrentFrame(frameDtSec = 1 / 60) {
    if (disposed || deviceLost) return;
    if (scaleLabCtrl?.isNuclearActive?.()) {
      scaleLabCtrl.renderNuclearFrame({
        camera,
        lightMode: isLightThemeNow(),
        lightsOut: lightsOutState,
        emSensor: emSensorState,
        timeS: performance.now() * 0.001
      });
      return;
    }
    let activeSubIdx = -1;
    if (mode === 'build' && selectedIdx >= 0) {
      activeSubIdx = compiledPreview.subPrims.findIndex((s) => (Number.isInteger(s.origPartIndex) ? s.origPartIndex : s.partIndex) === selectedIdx);
      if (activeSubIdx < 0 && Array.isArray(compiledPreview.selfGravitatingHydroParts)) {
        const hi = compiledPreview.selfGravitatingHydroParts.findIndex((gp) => gp.origPartIndex === selectedIdx);
        if (hi >= 0) activeSubIdx = compiledPreview.subPrims.length + hi;
      }
    } else if (mode === 'simulate' && simTrackTarget && Number.isInteger(simTrackTarget.subIdx) && simTrackTarget.subIdx >= 0) {
      activeSubIdx = simTrackTarget.subIdx;
    }
    const activeMultiSubIndices = getSelectedSubIndicesSet();
    const gizmoPos = mode === 'build' && wingsCtrl.getSelectionMode() === 'body'
      ? getSelectionGizmoPos()
      : null;
    const activeGizmoAxis = dragState?.kind === 'gizmo' ? dragState.axis : gizmoHoverAxis;
    const toolIndicator = mode === 'simulate' && dragState?.kind === 'interact' && Array.isArray(dragState.pos)
      ? { pos: dragState.pos, code: dragState.toolCode }
      : null;
    if (mode === 'simulate' && session && simTrackTarget && dragState?.kind !== 'pan') {
      const live = resolveSimTrackWorldState(simTrackTarget);
      if (live) {
        const dtSafe = Math.max(1e-3, Math.min(0.1, Number.isFinite(frameDtSec) ? frameDtSec : (1 / 60)));
        const floorOnNow = resolveWorkshopEnvironmentSettings(assembly).floorEnabled;
        const tracked = stepSmoothOrbitTrackingTarget(camera.target, live.pos, dtSafe, {
          prevDesiredTarget: simTrackTarget.lastPos,
          smoothVel: simTrackTarget.smoothVel,
          timeConstantS: 0.085,
          velTimeConstantS: 0.075,
          minY: (isLabScaleContext() && floorOnNow) ? 0.05 : null,
          maxAbsCoord: WORKSHOP_MAX_POS_M
        });
        camera.target = tracked.target;
        simTrackTarget.lastPos = [...live.pos];
        simTrackTarget.smoothVel = tracked.smoothVel;
        simTrackTarget.boundRSi = live.boundRSi;
        if (simTrackDesiredDist !== null && Number.isFinite(simTrackDesiredDist)) {
          const dAlpha = 1 - Math.exp(-dtSafe / 0.11);
          const logCur = Math.log(Math.max(WORKSHOP_CAMERA_ABS_MIN_DIST, camera.distance));
          const logDes = Math.log(Math.max(WORKSHOP_CAMERA_ABS_MIN_DIST, simTrackDesiredDist));
          const nextD = Math.exp(logCur + (logDes - logCur) * dAlpha);
          camera.distance = clampWorkshopCameraDistance(nextD, WORKSHOP_CAMERA_ABS_MAX_DIST, WORKSHOP_CAMERA_ABS_MIN_DIST);
          if (Math.abs(logDes - logCur) < 0.008) {
            camera.distance = simTrackDesiredDist;
            simTrackDesiredDist = null;
          }
          syncWorkingScaleFromCamera({ syncUrl: false });
        }
        sanitizeWorkshopCamera();
      }
    } else if (mode === 'simulate' && !dragState && session) {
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
    const baseWingsOv = mode === 'build' ? wingsCtrl.buildOverlayGeometry() : null;
    const peerLines = mp ? mp.buildPeer3dOverlayGeometry(assembly) : null;
    let wingsOv = baseWingsOv;
    if (peerLines && peerLines.length > 0) {
      const baseLines = baseWingsOv?.lines;
      let mergedLines = peerLines;
      if (baseLines && baseLines.length > 0) {
        mergedLines = new Float32Array(baseLines.length + peerLines.length);
        mergedLines.set(baseLines, 0);
        mergedLines.set(peerLines, baseLines.length);
      }
      wingsOv = { lines: mergedLines, tris: baseWingsOv?.tris || null };
    }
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
          selectedSubIndices: activeMultiSubIndices,
          gizmoPos,
          gizmoHoverAxis: activeGizmoAxis,
          toolIndicator,
          overlayMode,
          emSensor: emSensorState,
          emFieldLines: emFieldLinesState,
          lightTheme: isLightThemeNow(),
          lightsOut: lightsOutState,
          blackbodyLights: blackbodyLightsState,
          wingsOverlay: wingsOv,
          inVolumeScene: scaleLabCtrl?.getRenderScene?.() || null,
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
    const trackedOverlay = (mode === 'simulate' && session && simTrackTarget && Array.isArray(simTrackTarget.lastPos))
      ? { pos: simTrackTarget.lastPos, radiusSi: simTrackTarget.boundRSi }
      : null;
    renderer.render({
      camera,
      compiled: compiledPreview,
      session: mode === 'simulate' ? session : null,
      selectedSubIdx: activeSubIdx,
      selectedSubIndices: activeMultiSubIndices,
      gizmoPos,
      gizmoHoverAxis: activeGizmoAxis,
      toolIndicator,
      trackedOverlay,
      overlayMode,
      emSensor: emSensorState,
      emFieldLines: emFieldLinesState,
      lightTheme: isLightThemeNow(),
      lightsOut: lightsOutState,
      blackbodyLights: blackbodyLightsState,
      wingsOverlay: wingsOv,
      inVolumeScene: scaleLabCtrl?.getRenderScene?.() || null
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

    renderCurrentFrame(dtMs * 0.001);
    if (scaleLabCtrl?.isActive?.() && !deviceLost) {
      void scaleLabCtrl.stepFrame(dtMs * 0.001);
    }

    if (mode === 'simulate' && session && simPlaying && !gpuBusy && !distillInFlight && !deviceLost) {
      if (dragState?.kind === 'interact' && dragState.toolCode === 2) {
        const heldMs = now - (dragState.startTs || now);
        if (heldMs > 1500) {
          const rampedW = Math.min(2.0e14, dragState.strength * Math.pow(10, Math.min(9.0, (heldMs - 1500) / 350)));
          session.setInteraction({
            mode: 2,
            bodyIdx: dragState.bodyIdx,
            pos: dragState.pos,
            strength: rampedW,
            radius: 0.42 * (dragState.scM || 1.0)
          });
        }
      }
      telemetryFrameMod = (telemetryFrameMod + 1) % 6;
      const prevTel = session.getTelemetry?.();
      const fastTrackDomain = Boolean(
        simTrackTarget
        || session.compiled?.activePhysics?.neutronics
        || session.compiled?.activePhysics?.selfGravitatingHydro
        || session.compiled?.activePhysics?.icfRadiationHydro
        || session.compiled?.activePhysics?.hasAnyFusionFuelPart
        || session.compiled?.activePhysics?.plasma
        || (prevTel && (
          prevTel.fvmPeakPressurePa > 1.5e5
          || prevTel.fvmMaxWaveSpeedMS > 750
          || prevTel.nucFissionPowerW > 1e6
          || prevTel.fusionPowerW > 1e3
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
          if (mp && mp.getStatus().connected && (now - lastLiveStatePubMs) >= 180) {
            lastLiveStatePubMs = now;
            mp.publishBenchLiveState({
              stepIndex: tel?.stepCount || 0,
              simTimeS: tel?.simTimeS || 0,
              bodyPoses: Array.isArray(tel?.bodies) ? tel.bodies.slice(0, 48).map((b) => ({ pos: b.pos, quat: b.quat })) : [],
              telemetrySummary: {
                totalKeJ: tel?.totalKeJ || 0,
                maxSolidTempK: tel?.maxSolidTempK || 300,
                emPeakBT: tel?.emPeakBT || 0,
                fusionPowerW: tel?.fusionPowerW || 0,
                nucFissionPowerW: tel?.nucFissionPowerW || 0
              }
            });
          }
        }
      }).catch((err) => {
        console.error('[ulg-workshop-step-error]', err);
      });
    }
    if (mp && mp.getStatus().connected && (now - lastPresencePubMs) >= 350) {
      lastPresencePubMs = now;
      const selIds = [...multiSelected]
        .filter((i) => i >= 0 && i < assembly.parts.length)
        .map((i) => assembly.parts[i]?.id)
        .filter(Boolean);
      const primaryPart = selectedIdx >= 0 && selectedIdx < assembly.parts.length ? assembly.parts[selectedIdx] : null;
      const activeBench = mp.getActiveBench();
      const bOrig = activeBench?.origin || [0, 0, 0];
      mp.publishPresence({
        selectedPartIds: selIds,
        selectedIdx,
        cursorWorld: primaryPart ? [bOrig[0] + primaryPart.pos[0], bOrig[1] + primaryPart.pos[1], bOrig[2] + primaryPart.pos[2]] : [...camera.target],
        cameraTarget: [...camera.target],
        mode,
        simPlaying
      });
    }

    const dtSuffix = Math.abs(simDtSec - WORKSHOP_SIM_DT_DEFAULT_S) > 0.00025
      ? ` · dt=${formatWorkshopSimDtQueryParam(simDtSec)}`
      : '';
    const useSiClock = Boolean(
      (session?.scaleChart && !session.scaleChart.isIdentityChart)
      || session?.selfGravitatingHydro
      || session?.icfHydro
      || simDtSec > WORKSHOP_SIM_DT_MAX_S
      || simDtSec < WORKSHOP_SIM_DT_MIN_S
    );
    const simTimeLabel = useSiClock
      ? formatSiTimeS(session?.simTimeS || 0)
      : `${(session?.simTimeS || 0).toFixed(simDtSec < 0.002 ? 3 : 2)}s`;
    hudFps.textContent = mode === 'simulate' && session
      ? `${fpsAvg.toFixed(0)} FPS · t=${simTimeLabel}${dtSuffix}`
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
    if (scaleUrlSyncTimer) clearTimeout(scaleUrlSyncTimer);
    eshkolLawPanel?.dispose?.();
    eshkolLawPanel = null;
    emSensorWidget?.dispose?.();
    emSensorWidget = null;
    activeCompiledEshkolLaw = null;
    if (eshkolLawReadout) {
      eshkolLawReadout.textContent = 'Default canonical laws active';
    }
    stopSimulation();
    void xrBridge.exitXr();
    scaleLabCtrl?.dispose?.();
    fullLawModal?.dispose?.();
    mpUi?.dispose?.();
    mp?.dispose?.();
    unsubMaterialCatalog();
    materialSelector.destroy();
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
    setTheme,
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
      camera.distance = clampWorkshopCameraDistance(distance, WORKSHOP_CAMERA_ABS_MAX_DIST, WORKSHOP_CAMERA_ABS_MIN_DIST);
      if (camera.distance > 48.0 || camera.distance < 0.45) {
        syncWorkingScaleFromCamera({ syncUrl: false });
      }
      return camera.distance;
    },
    getSelectedIndices: () => [...multiSelected].filter((i) => i >= 0 && i < assembly.parts.length).sort((a, b) => a - b),
    getPrimarySelectedIdx: () => selectedIdx,
    getTrackedObject: () => (simTrackTarget
      ? {
        kind: simTrackTarget.kind,
        partIdx: simTrackTarget.partIdx,
        bodyIdx: simTrackTarget.bodyIdx,
        subIdx: simTrackTarget.subIdx,
        label: simTrackTarget.label,
        pos: [...(simTrackTarget.lastPos || camera.target)],
        boundRSi: simTrackTarget.boundRSi
      }
      : null),
    trackPartIndex,
    frameCamera: (opts = {}) => frameCameraToAssembly(opts),
    setCamera: ({ target = null, distance = null, yaw = null, pitch = null } = {}) => {
      if (Array.isArray(target) && target.length >= 3 && target.every(Number.isFinite)) {
        camera.target = [target[0], target[1], target[2]];
      }
      if (Number.isFinite(distance) && distance > 0) camera.distance = distance;
      if (Number.isFinite(yaw)) camera.yaw = yaw;
      if (Number.isFinite(pitch)) camera.pitch = pitch;
      sanitizeWorkshopCamera();
      syncWorkingScaleFromCamera({ syncUrl: false });
      renderCurrentFrame();
      return { ...camera, target: [...camera.target] };
    },
    clearTrackedObject: () => clearSimTrackTarget({ silent: true }),
    getEntityLawGraph: (partIdx = null) => computeCurrentEntityLawGraph(partIdx, mode === 'simulate' && session ? session.getTelemetry() : null),
    getFullLawGraph: (partIdx = -1) => computeCurrentFullLawGraph(partIdx, mode === 'simulate' && session ? session.getTelemetry() : null),
    openLawGraphModal: (opts = {}) => openFullLawWindow(opts),
    closeLawGraphModal: () => fullLawModal?.close?.(),
    getLawGraphModal: () => fullLawModal,
    activateScaleLab: (domainId, modeId = null, opts = {}) => scaleLabCtrl?.activate?.(domainId, modeId, opts) || null,
    deactivateScaleLab: () => scaleLabCtrl?.deactivate?.() || null,
    getScaleLabState: () => scaleLabCtrl?.getState?.() || null,
    setScaleLabParam: (key, val) => scaleLabCtrl?.setParam?.(key, val) || null,
    stepScaleLabNow: (dtSec = 1 / 60) => scaleLabCtrl?.stepNow?.(dtSec) || null,
    getRecommendedLabsForScale: (scaleM = workingScaleM) => resolveWorkshopScaleLabRecommendation(
      scaleM,
      selectedIdx >= 0 && selectedIdx < assembly.parts.length ? assembly.parts[selectedIdx] : null
    ),
    setAutoScaleLab: (enabled) => scaleLabCtrl?.setAutoByScale?.(enabled) || false,
    getMultiplayer: () => mp,
    openMultiplayerModal: () => mpUi?.open?.(),
    closeMultiplayerModal: () => mpUi?.close?.(),
    joinMultiplayerRoom: async ({ roomId, relayUrl = '', callsign = null, initialMode = 'shared' } = {}) => {
      if (!mp) return null;
      mp.setWorkingScaleM(workingScaleM);
      const st = await mp.joinRoom({ roomId, relayUrl, callsign, initialMode, initialAssembly: assembly });
      syncBrowserUrl({});
      return st;
    },
    leaveMultiplayerRoom: () => {
      mp?.leaveRoom?.();
      syncBrowserUrl({});
    },
    claimPersonalBench: () => {
      if (!mp) return null;
      mp.setWorkingScaleM(workingScaleM);
      const b = mp.claimPersonalBench(assembly);
      syncBrowserUrl({});
      return b;
    },
    switchToSharedBench: () => {
      const b = mp?.switchToSharedBench?.();
      if (b?.assembly) applyRemoteAssemblySnapshot(b.assembly, { benchId: b.benchId, reason: 'switch-bench' });
      syncBrowserUrl({});
      return b;
    },
    setComputePoolEnabled: (enabled) => mp?.setComputePoolEnabled?.(enabled),
    distillEshkolPooled: (opts = {}) => runDistillEshkolAction({ usePool: true, ...opts }),
    setRightDockTab,
    getRightDockTab: () => rightDockTab,
    setLeftSection: (sec, opts) => layoutCtrl.setLeftSection(sec, opts),
    setDockCollapsed: (side, collapsed) => layoutCtrl.setDockCollapsed(side, collapsed),
    toggleDockCollapsed: (side) => layoutCtrl.toggleDockCollapsed(side),
    setMobileDrawer: (side, opts) => layoutCtrl.setMobileDrawer(side, opts),
    getLayoutState: () => layoutCtrl.getLayoutState(),
    getEmSensorState: () => ({ ...emSensorState }),
    setEmSensorWindow,
    setEmSensorPreset,
    getEmFieldLinesState: () => ({ ...emFieldLinesState }),
    setEmFieldLinesState: (nextFl) => applyEmFieldLinesState(nextFl, { syncWidget: true }),
    getLightsOutState: () => Boolean(lightsOutState),
    setLightsOutState: (nextOut) => applyLightsOutState(nextOut, { syncWidget: true }),
    getBlackbodyLightsState: () => Boolean(blackbodyLightsState),
    setBlackbodyLightsState: (nextOn) => applyBlackbodyLightsState(nextOn, { syncWidget: true }),
    getLastBlackbodyLightCount: () => renderer?.getLastBlackbodyLightCount?.() || 0,
    getLastEmFieldLineBounds: () => renderer?.getLastEmFieldLineBounds?.() || null,
    getEnvironmentFlags: () => {
      const r = resolveWorkshopEnvironmentSettings(assembly);
      const live = (mode === 'simulate' && session && typeof session.getEnvironment === 'function') ? session.getEnvironment() : null;
      return {
        environment: r.id,
        floorEnabled: live ? live.floorEnabled : r.floorEnabled,
        gravityEnabled: live ? live.gravityEnabled : r.gravityEnabled,
        gravityY: r.gravityY
      };
    },
    setEnvironmentFlags,
    openMaterialSelector,
    getMaterialSelector: () => materialSelector,
    addPolytopePart,
    getCustomCompounds: () => listCustomCompounds(),
    selectPartIndices,
    clearSelection,
    applyMarqueeSelection,
    setBoxSelectTool,
    isBoxSelectToolActive: () => boxSelectToolActive,
    getScaleState: () => ({
      workingScaleM,
      dyadicLevel: scaleMToDyadicLevel(workingScaleM),
      regime: workshopScaleRegimeLabel(workingScaleM),
      scaleChart: compiledPreview?.scaleChart || null,
      scaleAtlas: compiledPreview?.scaleAtlas || null
    }),
    setWorkingScaleM,
    focusCameraOnWorkingScale,
    loadAssembly,
    getActiveTemplateId: () => activeTemplateId,
    getSavedTemplates: () => savedTemplates.map((t) => normalizeWorkshopAssembly(t)),
    flushTemplateStorage: () => tplOpChain,
    loadTemplate: (id) => {
      const t = savedTemplates.find((x) => x.id === id);
      if (!t) return false;
      loadAssembly(t, { activeTemplateId: t.id });
      return true;
    },
    copySelectedParts,
    pasteCopiedParts,
    getPartsClipboard: () => (partsClipboard ? parseWorkshopPartsClipboard(partsClipboard) : null),
    getPresetUrl: (presetId = null, { sim = mode === 'simulate', dtSec = simDtSec, emSensor = emSensorState } = {}) => buildWorkshopPresetUrl(
      window.location.href,
      {
        presetId: presetId || (presets.some((p) => p.id === assembly.id) ? assembly.id : presets[0]?.id),
        empty: false,
        sim,
        dtSec,
        emSensor
      }
    ),
    getSimDt: () => simDtSec,
    getSimDtBounds: () => activeDtBounds,
    setSimDt: (dtSec) => setSimDt(dtSec, { syncUrl: true, pin: true }),
    setMode,
    clearAssembly: clearAssemblyForVr,
    loadPreset: (id) => {
      const rawId = String(id || '');
      if (rawId.startsWith('nuclear:') && scaleLabCtrl) {
        const nucId = rawId.slice('nuclear:'.length);
        void scaleLabCtrl.activate('nuclear', nucId, { snapScale: false, syncPart: false, focusDock: true });
        return;
      }
      const f = presets.find((p) => p.id === rawId);
      if (f) loadAssembly(f, { activeTemplateId: null });
    },
    getNuclearLabState: () => scaleLabCtrl?.getState?.()?.nuclear || null,
    stepOnce: (n = 1, dtOverrideS = null) => {
      if (disposed || deviceLost) return Promise.resolve(null);
      setSimPlayingUi(false);
      const dtUse = dtOverrideS != null ? clampWorkshopSimDtS(dtOverrideS, { allowExtended: true }) : simDtSec;
      return enqueueGpuOp(async () => {
        if (disposed || deviceLost) return null;
        if (!session) setMode('simulate');
        setSimPlayingUi(false);
        if (disposed || deviceLost || !session) return null;
        const activeSess = session;
        const needsStepRead = Boolean(
          activeSess.compiled?.activePhysics?.neutronics
          || activeSess.compiled?.activePhysics?.emDynamicCapable
        );
        let tel = null;
        for (let i = 0; i < n; i += 1) {
          if (disposed || deviceLost || session !== activeSess) break;
          tel = await activeSess.step(dtUse, { readTelemetry: needsStepRead || i === n - 1 });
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

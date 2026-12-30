// Wings3D-Parity Interactive 3D Modeling Controller (`src/demos/ulgWorkshopWingsController.js`).
//
// Strict DOM createElement + textContent API only (zero HTML string injection).
// Provides:
//   - All 4 selection modes (Body, Face, Edge, Vertex) with seamless conversion
//   - Right-click context-sensitive Wings3D command menu with axis submenus
//   - Live interactive modal drag preview + numeric HUD + Tab exact-number entry
//   - 50-step Undo/Redo history stack
//   - Magnet soft-selection falloff, Tweak direct-drag, Virtual Mirror
//   - Sub-element WebGPU overlay geometry generator (faces, edges, vertices, wireframe,
//     hard edges, mirror plane, and 3-mode Move/Rotate/Scale gizmo markers)

import {
  WINGS_PRIMITIVE_KINDS,
  buildWingedTopology,
  cloneWingsMesh,
  computeFaceNormalAndCenter,
  convertWorkshopPartToWingsMesh,
  createWingsPrimitive,
  makeEdgeKey,
  pickWingsSubElementByPointLocal,
  raycastWingsMeshLocal,
  triangulateFace,
  wingsBodyAutoSmooth,
  wingsBodyCenterOrigin,
  wingsBodyCombine,
  wingsBodyFlipMirror,
  wingsBodyFreezeVirtualMirror,
  wingsBodyHollow,
  wingsBodyPutOnGround,
  wingsBodySeparate,
  wingsBodySmoothCatmullClark,
  wingsBodyVirtualMirror,
  wingsConvertSelection,
  wingsEdgeBevel,
  wingsEdgeCircularise,
  wingsEdgeCollapse,
  wingsEdgeConnect,
  wingsEdgeCut,
  wingsEdgeDissolve,
  wingsEdgeLoopCut,
  wingsEdgeSetCrease,
  wingsEdgeSetHardness,
  wingsEdgeSlide,
  wingsEdgeTurn,
  wingsFaceBevel,
  wingsFaceBridge,
  wingsFaceBump,
  wingsFaceCollapse,
  wingsFaceDissolve,
  wingsFaceExtrude,
  wingsFaceExtrudeRegion,
  wingsFaceFlatten,
  wingsFaceInset,
  wingsFaceIntrude,
  wingsFaceLift,
  wingsFaceMirror,
  wingsFaceTessellate,
  wingsGrowSelection,
  wingsInvertSelection,
  wingsSelectEdgeLoop,
  wingsSelectEdgeRing,
  wingsSelectSimilar,
  wingsShrinkSelection,
  wingsTransformSelection,
  wingsVertexBevel,
  wingsVertexConnect,
  wingsVertexDissolve,
  wingsVertexFlatten,
  wingsVertexInflate,
  wingsVertexTighten,
  wingsVertexWeld
} from '../runtime/unified/workshopWingsMeshEngine.js';
import {
  eulerDegToQuat,
  quatConj,
  quatRotateVec
} from '../runtime/unified/workshopAssemblyCompiler.js';

const MAX_UNDO_STEPS = 50;

function el(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

function clonePartsSnapshot(parts) {
  return parts.map((p) => ({
    ...p,
    pos: [...p.pos],
    rotDeg: [...p.rotDeg],
    scale: [...p.scale],
    initVel: [...p.initVel],
    initAngVel: [...p.initAngVel],
    magnetizationT: [...p.magnetizationT],
    customMesh: p.customMesh ? cloneWingsMesh(p.customMesh) : null
  }));
}

function localToWorldPt(part, lp) {
  const q = eulerDegToQuat(part.rotDeg);
  const r = quatRotateVec(q, lp);
  return [part.pos[0] + r[0], part.pos[1] + r[1], part.pos[2] + r[2]];
}

function worldToLocalRay(part, ray) {
  const q = eulerDegToQuat(part.rotDeg);
  const invQ = quatConj(q);
  const ro = quatRotateVec(invQ, [
    ray.origin[0] - part.pos[0],
    ray.origin[1] - part.pos[1],
    ray.origin[2] - part.pos[2]
  ]);
  const rd = quatRotateVec(invQ, ray.dir);
  return { ro, rd, q, invQ };
}

export function createWorkshopWingsController({
  viewportEl,
  getParts,
  setParts,
  getSelectedIdx,
  getMultiSelectedIndices,
  selectPartIndex,
  addCustomMeshPart,
  markAssemblyMutated,
  showToast,
  isBuildMode,
  signal
}) {
  let selMode = 'body';      // 'body' | 'face' | 'edge' | 'vertex'
  let gizmoMode = 'move';    // 'move' | 'rotate' | 'scale'
  let showWireframe = false;
  let magnetEnabled = false;
  let magnetRadius = 0.22;
  let magnetProfile = 'bell';
  let tweakEnabled = false;

  let subSelection = [];     // array of faceIdx (number), edgeKey (string), or vertIdx (number)
  let hoverHit = null;       // { mode, faceIdx?, edgeKey?, vertIdx?, point? }
  let vrTweakVisual = null;  // { startWorld, curWorld, modeLabel, active }
  let vrModalVisual = null;  // { active, originWorld, axisDirWorld, axisName, deltaM, color }
  let vrSnapGuides = null;   // { pos: [x,y,z], alignedX, alignedZ }
  let modalOp = null;        // { label, unit, scalePerPx, initialVal, currentVal, baseMesh, baseSel, applyFn, startX, startY, numericOpen }

  const undoStack = [];
  const redoStack = [];

  // ---- Floating Context Menu & Modal Numeric HUD (Strict DOM API only!) ----
  const ctxMenu = el('div', {
    id: 'wings-ctx-menu',
    className: 'wings-ctx-menu hidden',
    role: 'menu',
    'aria-label': 'Wings3D Context Commands'
  });
  viewportEl.appendChild(ctxMenu);

  const modalHud = el('div', {
    id: 'wings-modal-hud',
    className: 'wings-modal-hud hidden',
    role: 'status'
  });
  const modalLabelEl = el('span', { className: 'wings-modal-label' });
  const modalValueEl = el('span', { className: 'wings-modal-val' });
  const modalNumInp = el('input', {
    id: 'wings-modal-num',
    className: 'wings-modal-num hidden',
    type: 'number',
    step: '0.01',
    'aria-label': 'Exact numeric parameter'
  });
  const isCoarsePointer = (typeof window !== 'undefined' && typeof window.matchMedia === 'function')
    ? window.matchMedia('(pointer: coarse)').matches
    : false;
  const modalHintEl = el(
    'span',
    { className: 'wings-modal-hint' },
    isCoarsePointer ? 'Drag canvas or tap Exact #' : 'LMB confirm · RMB/Esc cancel · Tab exact'
  );
  const modalExactBtn = el('button', { id: 'btn-wings-modal-exact', className: 'btn wings-mini-btn', type: 'button', title: 'Type exact numeric value (Tab)' }, 'Exact #');
  const modalOkBtn = el('button', { className: 'btn primary wings-mini-btn', type: 'button' }, 'Apply');
  const modalCancelBtn = el('button', { className: 'btn wings-mini-btn', type: 'button' }, 'Cancel');
  modalHud.append(modalLabelEl, modalValueEl, modalNumInp, modalExactBtn, modalOkBtn, modalCancelBtn, modalHintEl);
  const overlayGridEl = viewportEl.querySelector?.('.viewport-overlay-grid') || null;
  (overlayGridEl || viewportEl).appendChild(modalHud);

  // Toolbar DOM hooks (populated from workshop.html)
  const toolbarEl = document.getElementById('wings-toolbar');
  const modeBtns = toolbarEl ? Array.from(toolbarEl.querySelectorAll('[data-wings-mode]')) : [];
  const gizmoBtns = toolbarEl ? Array.from(toolbarEl.querySelectorAll('[data-wings-gizmo]')) : [];
  const btnWire = document.getElementById('btn-wings-wire');
  const btnMagnet = document.getElementById('btn-wings-magnet');
  const btnTweak = document.getElementById('btn-wings-tweak');
  const btnUndo = document.getElementById('btn-wings-undo');
  const btnRedo = document.getElementById('btn-wings-redo');
  const btnActions = document.getElementById('btn-wings-actions');
  const btnConvert = document.getElementById('btn-wings-convert');
  const selWingsPrim = document.getElementById('sel-wings-prim');
  const btnAddWingsPrim = document.getElementById('btn-add-wings-prim');
  const wingsStatusChip = document.getElementById('wings-sel-status');

  if (selWingsPrim) {
    selWingsPrim.replaceChildren();
    for (const k of WINGS_PRIMITIVE_KINDS) {
      selWingsPrim.appendChild(el('option', { value: k }, k));
    }
  }

  function currentPart() {
    const parts = getParts();
    const idx = getSelectedIdx();
    return (idx >= 0 && idx < parts.length) ? parts[idx] : null;
  }

  function ensureEditableMesh(part = currentPart(), { silent = false } = {}) {
    if (!part) return null;
    if (part.shape === 'CustomMesh' && part.customMesh) return part.customMesh;
    pushUndoSnapshot(`Convert ${part.shape} to Editable Mesh`);
    part.customMesh = convertWorkshopPartToWingsMesh(part);
    part.shape = 'CustomMesh';
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    if (!silent) showToast(`Converted ${part.name} to editable Wings3D mesh.`);
    return part.customMesh;
  }

  function pushUndoSnapshot(label = 'Edit') {
    const parts = getParts();
    undoStack.push({
      label,
      parts: clonePartsSnapshot(parts),
      selectedIdx: getSelectedIdx(),
      selMode,
      subSelection: [...subSelection]
    });
    if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
    redoStack.length = 0;
    syncToolbarUi();
  }

  function applySnapshot(snap) {
    setParts(clonePartsSnapshot(snap.parts));
    selMode = snap.selMode || 'body';
    subSelection = [...(snap.subSelection || [])];
    if (snap.selectedIdx >= 0 && snap.selectedIdx < snap.parts.length) {
      selectPartIndex(snap.selectedIdx, { multi: false });
    }
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    syncToolbarUi();
  }

  function undo() {
    if (modalOp) cancelModalOp();
    if (undoStack.length === 0) {
      showToast('Nothing to undo.');
      return false;
    }
    const curParts = getParts();
    redoStack.push({
      label: 'Redo',
      parts: clonePartsSnapshot(curParts),
      selectedIdx: getSelectedIdx(),
      selMode,
      subSelection: [...subSelection]
    });
    const prev = undoStack.pop();
    applySnapshot(prev);
    showToast(`Undo: ${prev.label}`);
    return true;
  }

  function redo() {
    if (modalOp) cancelModalOp();
    if (redoStack.length === 0) {
      showToast('Nothing to redo.');
      return false;
    }
    const curParts = getParts();
    undoStack.push({
      label: 'Undo',
      parts: clonePartsSnapshot(curParts),
      selectedIdx: getSelectedIdx(),
      selMode,
      subSelection: [...subSelection]
    });
    const next = redoStack.pop();
    applySnapshot(next);
    showToast('Redo applied.');
    return true;
  }

  function syncToolbarUi() {
    if (toolbarEl) {
      toolbarEl.classList.toggle('hidden', !isBuildMode());
    }
    for (const b of modeBtns) {
      const active = b.dataset.wingsMode === selMode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    for (const b of gizmoBtns) {
      const active = b.dataset.wingsGizmo === gizmoMode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    btnWire?.classList.toggle('active', showWireframe);
    btnWire?.setAttribute('aria-pressed', showWireframe ? 'true' : 'false');
    btnMagnet?.classList.toggle('active', magnetEnabled);
    btnMagnet?.setAttribute('aria-pressed', magnetEnabled ? 'true' : 'false');
    btnTweak?.classList.toggle('active', tweakEnabled);
    btnTweak?.setAttribute('aria-pressed', tweakEnabled ? 'true' : 'false');
    if (btnUndo) btnUndo.disabled = undoStack.length === 0;
    if (btnRedo) btnRedo.disabled = redoStack.length === 0;
    if (wingsStatusChip) {
      const p = currentPart();
      if (!p) {
        wingsStatusChip.textContent = isCoarsePointer
          ? 'No part · Actions ▾'
          : 'No part selected · RMB menu';
      } else if (p.shape === 'CustomMesh' && p.customMesh) {
        const topo = buildWingedTopology(p.customMesh);
        const selCnt = selMode === 'body' ? 1 : subSelection.length;
        const vmTag = p.customMesh.virtualMirrorPlane ? ' · Mirror' : '';
        wingsStatusChip.textContent = `${selMode.toUpperCase()} (${selCnt}) · V:${topo.V} E:${topo.E} F:${topo.F} χ:${topo.eulerChi}${vmTag}`;
      } else {
        wingsStatusChip.textContent = `${p.shape} · Switch to F/E/V to sculpt`;
      }
    }
  }

  function setSelectionMode(nextMode) {
    if (!['body', 'face', 'edge', 'vertex'].includes(nextMode)) return;
    if (modalOp) commitModalOp();
    const p = currentPart();
    if (nextMode !== 'body' && p) {
      const mesh = ensureEditableMesh(p, { silent: false });
      if (mesh) {
        subSelection = wingsConvertSelection(mesh, selMode, nextMode, subSelection);
      }
    } else if (nextMode === 'body') {
      subSelection = p ? [0] : [];
    }
    selMode = nextMode;
    hoverHit = null;
    syncToolbarUi();
  }

  function setGizmoMode(nextGizmo) {
    if (!['move', 'rotate', 'scale'].includes(nextGizmo)) return;
    gizmoMode = nextGizmo;
    syncToolbarUi();
  }

  function hideContextMenu() {
    ctxMenu.classList.add('hidden');
    ctxMenu.replaceChildren();
  }

  // ---- Interactive Modal Drag Engine (Live 60 FPS Preview + Tab Exact Numeric Entry!) ----

  function updateModalHud() {
    if (!modalOp) {
      modalHud.classList.add('hidden');
      return;
    }
    modalHud.classList.remove('hidden');
    modalLabelEl.textContent = `${modalOp.label}:`;
    const disp = modalOp.unit === '°'
      ? `${(modalOp.currentVal * 180 / Math.PI).toFixed(1)}°`
      : (modalOp.unit === 'x' ? `${(1 + modalOp.currentVal).toFixed(3)}x` : `${modalOp.currentVal.toFixed(3)} ${modalOp.unit}`);
    modalValueEl.textContent = disp;
    modalNumInp.classList.toggle('hidden', !modalOp.numericOpen);
  }

  function applyModalValue(val) {
    if (!modalOp) return;
    const p = currentPart();
    if (!p || !p.customMesh) { cancelModalOp(); return; }
    modalOp.currentVal = val;
    const res = modalOp.applyFn(modalOp.baseMesh, modalOp.baseSel, val);
    if (res && res.mesh) {
      p.customMesh = res.mesh;
      subSelection = res.selection ? [...res.selection] : [...modalOp.baseSel];
      if (res.mode) selMode = res.mode;
      markAssemblyMutated({ refreshInspector: true, refreshList: false });
    }
    updateModalHud();
    syncToolbarUi();
  }

  function startModalOp({ label, unit = 'm', scalePerPx = 0.0025, initialVal = 0.05, clientX = 0, clientY = 0, applyFn }) {
    const p = currentPart();
    if (!p) return;
    const mesh = ensureEditableMesh(p, { silent: true });
    if (!mesh) return;
    if (modalOp) commitModalOp();
    hideContextMenu();
    const baseMesh = cloneWingsMesh(mesh);
    const baseSel = [...subSelection];
    pushUndoSnapshot(label);
    modalOp = {
      label,
      unit,
      scalePerPx,
      initialVal,
      currentVal: initialVal,
      baseMesh,
      baseSel,
      applyFn,
      startX: clientX,
      startY: clientY,
      numericOpen: false
    };
    applyModalValue(initialVal);
  }

  function commitModalOp() {
    if (!modalOp) return;
    const lbl = modalOp.label;
    modalOp = null;
    modalHud.classList.add('hidden');
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    syncToolbarUi();
    showToast(`Applied ${lbl}.`);
  }

  function cancelModalOp() {
    if (!modalOp) return;
    const p = currentPart();
    if (p) {
      p.customMesh = cloneWingsMesh(modalOp.baseMesh);
      subSelection = [...modalOp.baseSel];
    }
    if (undoStack.length > 0) undoStack.pop();
    modalOp = null;
    modalHud.classList.add('hidden');
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    syncToolbarUi();
    showToast('Cancelled operation.');
  }

  function openModalNumericInput() {
    if (!modalOp) return;
    modalOp.numericOpen = true;
    modalNumInp.value = modalOp.unit === '°'
      ? (modalOp.currentVal * 180 / Math.PI).toFixed(2)
      : modalOp.currentVal.toFixed(4);
    updateModalHud();
    modalNumInp.focus();
    modalNumInp.select();
  }

  modalExactBtn.addEventListener('click', () => openModalNumericInput(), { signal });
  modalOkBtn.addEventListener('click', () => commitModalOp(), { signal });
  modalCancelBtn.addEventListener('click', () => cancelModalOp(), { signal });
  modalNumInp.addEventListener('input', () => {
    if (!modalOp) return;
    const n = Number(modalNumInp.value);
    if (!Number.isFinite(n)) return;
    const v = modalOp.unit === '°' ? (n * Math.PI / 180) : n;
    applyModalValue(v);
  }, { signal });
  modalNumInp.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); commitModalOp(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); cancelModalOp(); }
  }, { signal });

  // ---- Immediate Non-Modal Operation Runner ----
  function runImmediateOp(label, fn) {
    const p = currentPart();
    if (!p) { showToast('Select a part first.'); return; }
    const mesh = ensureEditableMesh(p, { silent: true });
    if (!mesh) return;
    hideContextMenu();
    pushUndoSnapshot(label);
    const res = fn(mesh, subSelection);
    if (res && res.mesh) {
      p.customMesh = res.mesh;
      if (res.mode) selMode = res.mode;
      if (Array.isArray(res.selection)) subSelection = [...res.selection];
      markAssemblyMutated({ refreshInspector: true, refreshList: true });
      syncToolbarUi();
      showToast(res.description || label);
    } else {
      undoStack.pop();
    }
  }

  function currentMagnetOpts() {
    return magnetEnabled ? { enabled: true, radius: magnetRadius, profile: magnetProfile } : null;
  }

  // ---- Right-Click Context-Sensitive Wings3D Command Menu Builder ----

  function buildContextMenuSpec(clientX, clientY) {
    const p = currentPart();
    const hasCustom = Boolean(p && p.shape === 'CustomMesh' && p.customMesh);
    const axisItems = (opName, unit, scalePerPx, initVal, makeFn) => [
      { label: 'Normal', run: () => startModalOp({ label: `${opName} Normal`, unit, scalePerPx, initialVal: initVal, clientX, clientY, applyFn: makeFn('normal') }) },
      { label: 'X Axis', run: () => startModalOp({ label: `${opName} X`, unit, scalePerPx, initialVal: initVal, clientX, clientY, applyFn: makeFn('x') }) },
      { label: 'Y Axis', run: () => startModalOp({ label: `${opName} Y`, unit, scalePerPx, initialVal: initVal, clientX, clientY, applyFn: makeFn('y') }) },
      { label: 'Z Axis', run: () => startModalOp({ label: `${opName} Z`, unit, scalePerPx, initialVal: initVal, clientX, clientY, applyFn: makeFn('z') }) }
    ];

    const transformItems = () => [
      {
        label: 'Move ▸',
        sub: axisItems('Move', 'm', 0.0025, 0.04, (ax) => (m, s, v) =>
          wingsTransformSelection(m, { mode: selMode, selection: s, op: 'move', axis: ax, amount: v, magnet: currentMagnetOpts() }))
      },
      {
        label: 'Rotate ▸',
        sub: axisItems('Rotate', '°', 0.012, Math.PI / 12, (ax) => (m, s, v) =>
          wingsTransformSelection(m, { mode: selMode, selection: s, op: 'rotate', axis: ax, amount: v, magnet: currentMagnetOpts() }))
      },
      {
        label: 'Scale ▸',
        sub: [
          { label: 'Uniform', run: () => startModalOp({ label: 'Scale Uniform', unit: 'x', scalePerPx: 0.005, initialVal: 0.15, clientX, clientY, applyFn: (m, s, v) => wingsTransformSelection(m, { mode: selMode, selection: s, op: 'scale', axis: 'uniform', amount: v, magnet: currentMagnetOpts() }) }) },
          { label: 'Radial (Normal)', run: () => startModalOp({ label: 'Scale Radial', unit: 'x', scalePerPx: 0.005, initialVal: 0.15, clientX, clientY, applyFn: (m, s, v) => wingsTransformSelection(m, { mode: selMode, selection: s, op: 'scale_radial', axis: 'normal', amount: v, magnet: currentMagnetOpts() }) }) },
          ...axisItems('Scale', 'x', 0.005, 0.15, (ax) => (m, s, v) =>
            wingsTransformSelection(m, { mode: selMode, selection: s, op: 'scale', axis: ax, amount: v, magnet: currentMagnetOpts() }))
        ]
      }
    ];

    const selectSubmenu = () => ({
      label: 'Select ▸',
      sub: [
        { label: 'Grow (+)', run: () => { if (hasCustom) { subSelection = wingsGrowSelection(p.customMesh, selMode, subSelection); syncToolbarUi(); } } },
        { label: 'Shrink (-)', run: () => { if (hasCustom) { subSelection = wingsShrinkSelection(p.customMesh, selMode, subSelection); syncToolbarUi(); } } },
        { label: 'Invert (Ctrl+I)', run: () => { if (hasCustom) { subSelection = wingsInvertSelection(p.customMesh, selMode, subSelection); syncToolbarUi(); } } },
        { label: 'Similar', run: () => { if (hasCustom) { subSelection = wingsSelectSimilar(p.customMesh, selMode, subSelection); syncToolbarUi(); } } },
        { sep: true },
        { label: 'Convert → Vertices (V)', run: () => setSelectionMode('vertex') },
        { label: 'Convert → Edges (E)', run: () => setSelectionMode('edge') },
        { label: 'Convert → Faces (F)', run: () => setSelectionMode('face') },
        { label: 'Convert → Body (B)', run: () => setSelectionMode('body') }
      ]
    });

    if (!p || selMode === 'body') {
      const addPrimSub = WINGS_PRIMITIVE_KINDS.map((kind) => ({
        label: kind,
        run: () => {
          hideContextMenu();
          pushUndoSnapshot(`Add ${kind}`);
          addCustomMeshPart(kind, createWingsPrimitive(kind, { sx: 0.16, sy: 0.16, sz: 0.16 }));
          syncToolbarUi();
        }
      }));
      const items = [
        { header: p ? `BODY: ${p.name}` : 'WORKSHOP SCENE' },
        { label: 'Add Wings3D Primitive ▸', sub: addPrimSub }
      ];
      if (p) {
        if (!hasCustom) {
          items.push({ label: 'Convert to Editable Mesh', run: () => { hideContextMenu(); ensureEditableMesh(p); syncToolbarUi(); } });
        }
        items.push(
          { sep: true },
          ...transformItems(),
          { sep: true },
          { label: 'Smooth (Catmull-Clark) (S)', run: () => runImmediateOp('Catmull-Clark Smooth', (m) => wingsBodySmoothCatmullClark(m, 1)) },
          { label: 'Hollow / Shell', run: () => startModalOp({ label: 'Hollow Thickness', unit: 'm', scalePerPx: 0.0005, initialVal: 0.025, clientX, clientY, applyFn: (m, _s, v) => wingsBodyHollow(m, Math.max(0.005, v)) }) },
          {
            label: 'Flip / Mirror ▸',
            sub: ['X', 'Y', 'Z'].map((ax) => ({
              label: `Mirror ${ax}`,
              run: () => runImmediateOp(`Mirror ${ax}`, (m) => wingsBodyFlipMirror(m, ax))
            }))
          },
          { label: 'Freeze Virtual Mirror', run: () => runImmediateOp('Freeze Virtual Mirror', (m) => wingsBodyFreezeVirtualMirror(m)) },
          { sep: true },
          { label: 'Combine Multi-Selected', run: () => combineSelectedParts() },
          { label: 'Separate Disconnected Shells', run: () => separateSelectedPart() },
          { label: 'Auto-Smooth (45°)', run: () => runImmediateOp('Auto-Smooth', (m) => wingsBodyAutoSmooth(m, 45)) },
          { label: 'Put On Ground', run: () => putSelectedOnGround() },
          { label: 'Center Local Origin', run: () => centerSelectedOrigin() }
        );
      }
      return items;
    }

    if (selMode === 'face') {
      return [
        { header: `FACE (${subSelection.length} selected)` },
        {
          label: 'Extrude (X) ▸',
          sub: axisItems('Extrude', 'm', 0.0025, 0.08, (ax) => (m, s, v) => wingsFaceExtrude(m, s, v, ax))
        },
        {
          label: 'Extrude Region ▸',
          sub: axisItems('Extrude Region', 'm', 0.0025, 0.08, (ax) => (m, s, v) => wingsFaceExtrudeRegion(m, s, v, ax))
        },
        { label: 'Inset (I)', run: () => startModalOp({ label: 'Inset', unit: 'frac', scalePerPx: 0.003, initialVal: 0.28, clientX, clientY, applyFn: (m, s, v) => wingsFaceInset(m, s, v, true) }) },
        { label: 'Inset Region', run: () => startModalOp({ label: 'Inset Region', unit: 'frac', scalePerPx: 0.003, initialVal: 0.25, clientX, clientY, applyFn: (m, s, v) => wingsFaceInset(m, s, v, false) }) },
        { label: 'Bevel (K)', run: () => startModalOp({ label: 'Face Bevel', unit: 'm', scalePerPx: 0.001, initialVal: 0.03, clientX, clientY, applyFn: (m, s, v) => wingsFaceBevel(m, s, v) }) },
        { label: 'Intrude (Hollow Shell)', run: () => startModalOp({ label: 'Intrude Wall', unit: 'm', scalePerPx: 0.0005, initialVal: 0.03, clientX, clientY, applyFn: (m, s, v) => wingsFaceIntrude(m, s, Math.max(0.005, v)) }) },
        { label: 'Bridge (2 Faces) (J)', run: () => runImmediateOp('Bridge Faces', (m, s) => wingsFaceBridge(m, s)) },
        { label: 'Bump', run: () => startModalOp({ label: 'Bump', unit: 'm', scalePerPx: 0.002, initialVal: 0.05, clientX, clientY, applyFn: (m, s, v) => wingsFaceBump(m, s, v) }) },
        { label: 'Lift (Hinge)', run: () => startModalOp({ label: 'Lift Angle', unit: '°', scalePerPx: 0.012, initialVal: Math.PI / 6, clientX, clientY, applyFn: (m, s, v) => wingsFaceLift(m, s, null, v) }) },
        {
          label: 'Flatten ▸',
          sub: ['Normal', 'X', 'Y', 'Z'].map((ax) => ({
            label: ax,
            run: () => runImmediateOp(`Flatten ${ax}`, (m, s) => wingsFaceFlatten(m, s, ax.toLowerCase()))
          }))
        },
        { sep: true },
        ...transformItems(),
        { sep: true },
        {
          label: 'Tessellate ▸',
          sub: [
            { label: 'Triangulate', run: () => runImmediateOp('Triangulate', (m, s) => wingsFaceTessellate(m, s, 'tri')) },
            { label: 'Quadrangulate', run: () => runImmediateOp('Quadrangulate', (m, s) => wingsFaceTessellate(m, s, 'quad')) }
          ]
        },
        { label: 'Mirror Across Face', run: () => runImmediateOp('Mirror Face', (m, s) => wingsFaceMirror(m, s)) },
        { label: 'Virtual Mirror on Face', run: () => runImmediateOp('Virtual Mirror', (m, s) => wingsBodyVirtualMirror(m, s[0] ?? 0)) },
        { label: 'Dissolve', run: () => runImmediateOp('Face Dissolve', (m, s) => wingsFaceDissolve(m, s)) },
        { label: 'Collapse', run: () => runImmediateOp('Face Collapse', (m, s) => wingsFaceCollapse(m, s)) },
        { sep: true },
        selectSubmenu()
      ];
    }

    if (selMode === 'edge') {
      return [
        { header: `EDGE (${subSelection.length} selected)` },
        ...transformItems(),
        { sep: true },
        { label: 'Slide', run: () => startModalOp({ label: 'Edge Slide', unit: 'frac', scalePerPx: 0.004, initialVal: 0.2, clientX, clientY, applyFn: (m, s, v) => wingsEdgeSlide(m, s, v) }) },
        { label: 'Bevel (K)', run: () => startModalOp({ label: 'Edge Bevel', unit: 'm', scalePerPx: 0.0008, initialVal: 0.025, clientX, clientY, applyFn: (m, s, v) => wingsEdgeBevel(m, s, Math.max(0.003, v)) }) },
        {
          label: 'Cut ▸',
          sub: [2, 3, 4, 5, 6].map((n) => ({
            label: `Cut into ${n}`,
            run: () => runImmediateOp(`Edge Cut (${n})`, (m, s) => wingsEdgeCut(m, s, n))
          }))
        },
        { label: 'Connect (C)', run: () => runImmediateOp('Edge Connect', (m, s) => wingsEdgeConnect(m, s, 0.5)) },
        { label: 'Loop Cut', run: () => startModalOp({ label: 'Loop Cut', unit: 'frac', scalePerPx: 0.003, initialVal: 0.5, clientX, clientY, applyFn: (m, s, v) => wingsEdgeLoopCut(m, s, v) }) },
        { sep: true },
        { label: 'Edge Loop (L)', run: () => { if (hasCustom) { subSelection = wingsSelectEdgeLoop(p.customMesh, subSelection); hideContextMenu(); syncToolbarUi(); } } },
        { label: 'Edge Ring (G)', run: () => { if (hasCustom) { subSelection = wingsSelectEdgeRing(p.customMesh, subSelection); hideContextMenu(); syncToolbarUi(); } } },
        { label: 'Circularise', run: () => runImmediateOp('Circularise', (m, s) => wingsEdgeCircularise(m, s, 1.0)) },
        { label: 'Turn Diagonal', run: () => runImmediateOp('Edge Turn', (m, s) => wingsEdgeTurn(m, s)) },
        {
          label: 'Hardness / Crease ▸',
          sub: [
            { label: 'Mark Hard', run: () => runImmediateOp('Hard Edge', (m, s) => wingsEdgeSetHardness(m, s, true)) },
            { label: 'Mark Soft', run: () => runImmediateOp('Soft Edge', (m, s) => wingsEdgeSetHardness(m, s, false)) },
            { label: 'Crease 1.0 (Sharp)', run: () => runImmediateOp('Crease 1.0', (m, s) => wingsEdgeSetCrease(m, s, 1.0)) },
            { label: 'Crease 0.5 (Semi)', run: () => runImmediateOp('Crease 0.5', (m, s) => wingsEdgeSetCrease(m, s, 0.5)) },
            { label: 'Clear Crease', run: () => runImmediateOp('Clear Crease', (m, s) => wingsEdgeSetCrease(m, s, 0.0)) }
          ]
        },
        { label: 'Dissolve (Backspace)', run: () => runImmediateOp('Edge Dissolve', (m, s) => wingsEdgeDissolve(m, s)) },
        { label: 'Collapse', run: () => runImmediateOp('Edge Collapse', (m, s) => wingsEdgeCollapse(m, s)) },
        { sep: true },
        selectSubmenu()
      ];
    }

    // Vertex mode
    return [
      { header: `VERTEX (${subSelection.length} selected)` },
      ...transformItems(),
      { sep: true },
      { label: 'Bevel (K)', run: () => startModalOp({ label: 'Vertex Bevel', unit: 'm', scalePerPx: 0.0008, initialVal: 0.03, clientX, clientY, applyFn: (m, s, v) => wingsVertexBevel(m, s, Math.max(0.003, v)) }) },
      { label: 'Connect (C)', run: () => runImmediateOp('Vertex Connect', (m, s) => wingsVertexConnect(m, s)) },
      { label: 'Weld Selected', run: () => runImmediateOp('Vertex Weld', (m, s) => wingsVertexWeld(m, s, Infinity)) },
      { label: 'Inflate', run: () => startModalOp({ label: 'Inflate', unit: 'm', scalePerPx: 0.001, initialVal: 0.025, clientX, clientY, applyFn: (m, s, v) => wingsVertexInflate(m, s, v) }) },
      { label: 'Tighten (Smooth)', run: () => startModalOp({ label: 'Tighten', unit: 'frac', scalePerPx: 0.004, initialVal: 0.4, clientX, clientY, applyFn: (m, s, v) => wingsVertexTighten(m, s, v) }) },
      {
        label: 'Flatten ▸',
        sub: ['Normal', 'X', 'Y', 'Z'].map((ax) => ({
          label: ax,
          run: () => runImmediateOp(`Flatten ${ax}`, (m, s) => wingsVertexFlatten(m, s, ax.toLowerCase()))
        }))
      },
      { label: 'Dissolve (Backspace)', run: () => runImmediateOp('Vertex Dissolve', (m, s) => wingsVertexDissolve(m, s)) },
      { sep: true },
      selectSubmenu()
    ];
  }

  function combineSelectedParts() {
    hideContextMenu();
    const parts = getParts();
    const idxs = getMultiSelectedIndices();
    if (idxs.length < 2) { showToast('Shift-click 2+ parts in the Parts list to Combine.'); return; }
    pushUndoSnapshot('Combine Parts');
    const basePart = parts[idxs[0]];
    const baseQ = eulerDegToQuat(basePart.rotDeg);
    const invBaseQ = quatConj(baseQ);
    const meshes = [];
    for (const idx of idxs) {
      const pt = parts[idx];
      const m = convertWorkshopPartToWingsMesh(pt);
      const q = eulerDegToQuat(pt.rotDeg);
      // Transform each mesh into basePart local space
      const transformed = cloneWingsMesh(m);
      transformed.verts = transformed.verts.map((v) => {
        const w = quatRotateVec(q, v);
        const rel = [pt.pos[0] + w[0] - basePart.pos[0], pt.pos[1] + w[1] - basePart.pos[1], pt.pos[2] + w[2] - basePart.pos[2]];
        return quatRotateVec(invBaseQ, rel);
      });
      meshes.push(transformed);
    }
    basePart.shape = 'CustomMesh';
    basePart.customMesh = wingsBodyCombine(meshes).mesh;
    // Remove absorbed parts in descending index order
    const toRemove = idxs.slice(1).sort((a, b) => b - a);
    for (const rIdx of toRemove) parts.splice(rIdx, 1);
    selectPartIndex(Math.min(idxs[0], parts.length - 1), { multi: false });
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    showToast(`Combined ${idxs.length} parts into one CustomMesh.`);
  }

  function separateSelectedPart() {
    hideContextMenu();
    const p = currentPart();
    if (!p || p.shape !== 'CustomMesh' || !p.customMesh) { showToast('Select a CustomMesh with multiple shells.'); return; }
    const sep = wingsBodySeparate(p.customMesh);
    if (sep.meshes.length <= 1) { showToast('Mesh is a single connected shell.'); return; }
    pushUndoSnapshot('Separate Shells');
    p.customMesh = sep.meshes[0];
    for (let i = 1; i < sep.meshes.length; i += 1) {
      addCustomMeshPart(`${p.name} Shell ${i + 1}`, sep.meshes[i], {
        material: p.material,
        isotope: p.isotope,
        pos: [...p.pos],
        rotDeg: [...p.rotDeg]
      });
    }
    markAssemblyMutated({ refreshInspector: true, refreshList: true });
    showToast(`Separated into ${sep.meshes.length} shells.`);
  }

  function putSelectedOnGround() {
    hideContextMenu();
    const p = currentPart();
    if (!p) return;
    pushUndoSnapshot('Put On Ground');
    if (p.shape === 'CustomMesh' && p.customMesh) {
      const q = eulerDegToQuat(p.rotDeg);
      let minY = Infinity;
      for (const v of p.customMesh.verts) {
        const w = quatRotateVec(q, v);
        if (p.pos[1] + w[1] < minY) minY = p.pos[1] + w[1];
      }
      if (Number.isFinite(minY)) p.pos[1] = Math.max(0.02, Number((p.pos[1] - minY).toFixed(4)));
    } else {
      const { deltaY } = wingsBodyPutOnGround(convertWorkshopPartToWingsMesh(p));
      p.pos[1] = Math.max(0.02, Number(deltaY.toFixed(4)));
    }
    markAssemblyMutated({ refreshInspector: true, refreshList: false });
    showToast('Placed on ground (y = 0).');
  }

  function centerSelectedOrigin() {
    hideContextMenu();
    const p = currentPart();
    if (!p) return;
    const mesh = ensureEditableMesh(p, { silent: true });
    if (!mesh) return;
    pushUndoSnapshot('Center Origin');
    const res = wingsBodyCenterOrigin(mesh);
    const wOff = quatRotateVec(eulerDegToQuat(p.rotDeg), res.offset);
    p.customMesh = res.mesh;
    p.pos = [
      Number((p.pos[0] + wOff[0]).toFixed(4)),
      Math.max(0.02, Number((p.pos[1] + wOff[1]).toFixed(4))),
      Number((p.pos[2] + wOff[2]).toFixed(4))
    ];
    markAssemblyMutated({ refreshInspector: true, refreshList: false });
    showToast('Centered mesh origin to exact COM.');
  }

  function renderMenuItems(container, items) {
    container.replaceChildren();
    for (const item of items) {
      if (item.sep) {
        container.appendChild(el('div', { className: 'wings-ctx-sep', role: 'separator' }));
        continue;
      }
      if (item.header) {
        container.appendChild(el('div', { className: 'wings-ctx-hdr' }, item.header));
        continue;
      }
      if (Array.isArray(item.sub)) {
        const wrap = el('div', { className: 'wings-ctx-subwrap' });
        const btn = el('button', { className: 'wings-ctx-item has-sub', type: 'button', role: 'menuitem' }, item.label);
        const subMenu = el('div', { className: 'wings-ctx-submenu' });
        renderMenuItems(subMenu, item.sub);
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          wrap.classList.toggle('open');
        }, { signal });
        wrap.append(btn, subMenu);
        container.appendChild(wrap);
      } else {
        const btn = el('button', { className: 'wings-ctx-item', type: 'button', role: 'menuitem' }, item.label);
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          hideContextMenu();
          item.run?.();
        }, { signal });
        container.appendChild(btn);
      }
    }
  }

  function openContextMenu(clientX, clientY, { anchorBottom = false } = {}) {
    if (!isBuildMode()) return;
    if (modalOp) { cancelModalOp(); return; }
    const items = buildContextMenuSpec(clientX, clientY);
    renderMenuItems(ctxMenu, items);
    ctxMenu.classList.remove('hidden');
    const vr = viewportEl.getBoundingClientRect();
    const mw = Math.min(220, vr.width - 16);
    const maxMh = Math.min(380, vr.height - 16);
    const measH = Math.min(maxMh, ctxMenu.scrollHeight || maxMh);
    const left = Math.max(8, Math.min(vr.width - mw - 8, clientX - vr.left));
    const rawTop = anchorBottom ? (clientY - vr.top - measH) : (clientY - vr.top);
    const top = Math.max(8, Math.min(vr.height - measH - 8, rawTop));
    ctxMenu.style.left = `${left}px`;
    ctxMenu.style.top = `${top}px`;
  }

  // ---- Viewport Pointer / Ray Sub-Element Picking & Tweak ----

  function pickSubElement(ray, { shiftKey = false } = {}) {
    const p = currentPart();
    if (!p || selMode === 'body') return false;
    const mesh = p.shape === 'CustomMesh' && p.customMesh ? p.customMesh : null;
    if (!mesh) return false;
    const { ro, rd } = worldToLocalRay(p, ray);
    const hit = raycastWingsMeshLocal(mesh, ro, rd, selMode, 0.035);
    if (!hit) {
      if (!shiftKey) subSelection = [];
      syncToolbarUi();
      return false;
    }
    const key = selMode === 'face' ? hit.faceIdx : (selMode === 'edge' ? hit.edgeKey : hit.vertIdx);
    if (shiftKey) {
      const idx = subSelection.indexOf(key);
      if (idx >= 0) subSelection.splice(idx, 1);
      else subSelection.push(key);
    } else {
      subSelection = [key];
    }
    syncToolbarUi();
    return true;
  }

  function updateHoverSubElement(ray) {
    if (!isBuildMode() || selMode === 'body' || modalOp) {
      hoverHit = null;
      return null;
    }
    const p = currentPart();
    if (!p || p.shape !== 'CustomMesh' || !p.customMesh) {
      hoverHit = null;
      return null;
    }
    const { ro, rd } = worldToLocalRay(p, ray);
    hoverHit = raycastWingsMeshLocal(p.customMesh, ro, rd, selMode, 0.048);
    return hoverHit;
  }

  function updateHoverSubElementPoint(worldPos, radiusM = 0.16) {
    if (!isBuildMode() || selMode === 'body' || modalOp || !Array.isArray(worldPos)) {
      hoverHit = null;
      return null;
    }
    const p = currentPart();
    if (!p || p.shape !== 'CustomMesh' || !p.customMesh) {
      hoverHit = null;
      return null;
    }
    const q = eulerDegToQuat(p.rotDeg);
    const invQ = quatConj(q);
    const ptLocal = quatRotateVec(invQ, [
      worldPos[0] - p.pos[0],
      worldPos[1] - p.pos[1],
      worldPos[2] - p.pos[2]
    ]);
    hoverHit = pickWingsSubElementByPointLocal(p.customMesh, ptLocal, selMode, radiusM);
    return hoverHit;
  }

  function pickSubElementByPoint(worldPos, radiusM = 0.16, { shiftKey = false } = {}) {
    const hit = updateHoverSubElementPoint(worldPos, radiusM);
    if (!hit) return false;
    const key = selMode === 'face' ? hit.faceIdx : (selMode === 'edge' ? hit.edgeKey : hit.vertIdx);
    if (shiftKey) {
      const idx = subSelection.indexOf(key);
      if (idx >= 0) subSelection.splice(idx, 1);
      else subSelection.push(key);
    } else if (!subSelection.includes(key)) {
      subSelection = [key];
    }
    syncToolbarUi();
    return true;
  }

  function getSubSelectionWorldFrame() {
    const p = currentPart();
    if (!p || p.shape !== 'CustomMesh' || !p.customMesh) return null;
    const topo = buildWingedTopology(p.customMesh);
    const q = eulerDegToQuat(p.rotDeg);
    const vSet = new Set();
    let nSum = [0, 0, 0];
    if (selMode === 'face') {
      for (const fi of subSelection) {
        const f = topo.faces[fi];
        if (!f) continue;
        for (const vi of f) vSet.add(vi);
        const fn = topo.faceNormals[fi];
        nSum[0] += fn[0]; nSum[1] += fn[1]; nSum[2] += fn[2];
      }
    } else if (selMode === 'edge') {
      for (const ek of subSelection) {
        const e = topo.edgeMap.get(ek);
        if (!e) continue;
        vSet.add(e.v0); vSet.add(e.v1);
        if (e.f0 >= 0) { const fn = topo.faceNormals[e.f0]; nSum[0] += fn[0]; nSum[1] += fn[1]; nSum[2] += fn[2]; }
        if (e.f1 >= 0) { const fn = topo.faceNormals[e.f1]; nSum[0] += fn[0]; nSum[1] += fn[1]; nSum[2] += fn[2]; }
      }
    } else if (selMode === 'vertex') {
      for (const vi of subSelection) {
        if (vi < 0 || vi >= topo.verts.length) continue;
        vSet.add(vi);
        for (const fi of topo.vertFaces[vi]) {
          const fn = topo.faceNormals[fi];
          nSum[0] += fn[0]; nSum[1] += fn[1]; nSum[2] += fn[2];
        }
      }
    }
    if (vSet.size === 0) return null;
    let cx = 0, cy = 0, cz = 0;
    for (const vi of vSet) {
      const wp = localToWorldPt(p, topo.verts[vi]);
      cx += wp[0]; cy += wp[1]; cz += wp[2];
    }
    const inv = 1 / vSet.size;
    const nLen = Math.hypot(nSum[0], nSum[1], nSum[2]);
    const nLocal = nLen > 1e-6 ? [nSum[0] / nLen, nSum[1] / nLen, nSum[2] / nLen] : [0, 1, 0];
    const nWorld = quatRotateVec(q, nLocal);
    return {
      center: [cx * inv, cy * inv, cz * inv],
      normal: nWorld,
      normalLocal: nLocal
    };
  }

  function handleModalPointerMove(clientX, clientY) {
    if (!modalOp || modalOp.numericOpen) return false;
    const dx = (clientX - modalOp.startX) - (clientY - modalOp.startY) * 0.35;
    const nextVal = modalOp.initialVal + dx * modalOp.scalePerPx;
    applyModalValue(nextVal);
    return true;
  }

  // ---- Build WebGPU Sub-Element Overlay Geometry (Lines + Translucent Triangles) ----

  function buildOverlayGeometry() {
    if (!isBuildMode()) return null;
    const p = currentPart();
    if (!p) return null;
    const mesh = (p.shape === 'CustomMesh' && p.customMesh) ? p.customMesh : null;
    if (!mesh && !showWireframe) return null;

    const lineFloats = []; // [x,y,z, r,g,b,a] x 2 per segment
    const triFloats = [];  // [x,y,z, r,g,b,a] x 3 per tri

    const pushLine = (a, b, r, g, bl, al) => {
      lineFloats.push(a[0], a[1], a[2], r, g, bl, al, b[0], b[1], b[2], r, g, bl, al);
    };
    const pushTri = (a, b, c, r, g, bl, al) => {
      triFloats.push(
        a[0], a[1], a[2], r, g, bl, al,
        b[0], b[1], b[2], r, g, bl, al,
        c[0], c[1], c[2], r, g, bl, al
      );
    };

    if (mesh) {
      const topo = buildWingedTopology(mesh);
      const worldVerts = topo.verts.map((v) => localToWorldPt(p, v));
      const hardSet = new Set(mesh.hardEdges || []);

      // 1. Wireframe + Hard-edge crease lines (always visible in F/E/V modes or when Wire toggled!)
      if (showWireframe || selMode !== 'body') {
        for (let ei = 0; ei < topo.edges.length; ei += 1) {
          const e = topo.edges[ei];
          const isHard = hardSet.has(e.key);
          const a = worldVerts[e.v0], b = worldVerts[e.v1];
          if (isHard) {
            pushLine(a, b, 0.28, 0.85, 1.0, 0.85);
          } else {
            pushLine(a, b, 0.65, 0.78, 0.85, 0.35);
          }
        }
      }

      // 2. Selected / hovered Faces (vivid amber fill + bright gold rim; hovered cyan-emerald!)
      const drawFaceHighlight = (fi, fillCol, rimCol) => {
        if (fi < 0 || fi >= topo.faces.length) return;
        const nW = quatRotateVec(eulerDegToQuat(p.rotDeg), topo.faceNormals[fi]);
        const lift = 0.0024;
        const fVerts = topo.faces[fi];
        const tris = triangulateFace(topo.verts, fVerts);
        for (const [i0, i1, i2] of tris) {
          const a = [worldVerts[i0][0] + nW[0] * lift, worldVerts[i0][1] + nW[1] * lift, worldVerts[i0][2] + nW[2] * lift];
          const b = [worldVerts[i1][0] + nW[0] * lift, worldVerts[i1][1] + nW[1] * lift, worldVerts[i1][2] + nW[2] * lift];
          const c = [worldVerts[i2][0] + nW[0] * lift, worldVerts[i2][1] + nW[1] * lift, worldVerts[i2][2] + nW[2] * lift];
          pushTri(a, b, c, fillCol[0], fillCol[1], fillCol[2], fillCol[3]);
        }
        if (rimCol) {
          const rLift = 0.0032;
          for (let k = 0; k < fVerts.length; k += 1) {
            const v0 = worldVerts[fVerts[k]];
            const v1 = worldVerts[fVerts[(k + 1) % fVerts.length]];
            pushLine(
              [v0[0] + nW[0] * rLift, v0[1] + nW[1] * rLift, v0[2] + nW[2] * rLift],
              [v1[0] + nW[0] * rLift, v1[1] + nW[1] * rLift, v1[2] + nW[2] * rLift],
              rimCol[0], rimCol[1], rimCol[2], rimCol[3]
            );
          }
        }
      };
      if (selMode === 'face') {
        for (const fi of subSelection) drawFaceHighlight(fi, [1.0, 0.56, 0.10, 0.56], [1.0, 0.88, 0.28, 1.0]);
        if (hoverHit && hoverHit.mode === 'face' && !subSelection.includes(hoverHit.faceIdx)) {
          drawFaceHighlight(hoverHit.faceIdx, [0.22, 0.98, 0.78, 0.44], [0.45, 1.0, 0.90, 1.0]);
        }
      }

      // 3. Selected / hovered Edges (multi-offset glowing rails so 1px lines pop in VR stereo!)
      const drawBoldEdge = (a, b, col, thick = 0.0022) => {
        pushLine(a, b, col[0], col[1], col[2], col[3]);
        for (const off of [[thick, 0, 0], [-thick, 0, 0], [0, thick, 0], [0, -thick, 0], [0, 0, thick]]) {
          pushLine(
            [a[0] + off[0], a[1] + off[1], a[2] + off[2]],
            [b[0] + off[0], b[1] + off[1], b[2] + off[2]],
            col[0], col[1], col[2], col[3] * 0.85
          );
        }
      };
      if (selMode === 'edge') {
        for (const ek of subSelection) {
          const e = topo.edgeMap.get(ek);
          if (!e) continue;
          drawBoldEdge(worldVerts[e.v0], worldVerts[e.v1], [1.0, 0.66, 0.10, 1.0], 0.0026);
        }
        if (hoverHit && hoverHit.mode === 'edge' && !subSelection.includes(hoverHit.edgeKey)) {
          const e = topo.edgeMap.get(hoverHit.edgeKey);
          if (e) drawBoldEdge(worldVerts[e.v0], worldVerts[e.v1], [0.25, 0.98, 0.80, 1.0], 0.0022);
        }
      }

      // 4. Vertices (3D glowing octahedral diamonds + crosshair ticks for unmistakable VR readability!)
      if (selMode === 'vertex') {
        const selV = new Set(subSelection);
        const drawVertDiamond = (wp, sz, col, fillAlpha = 0.0) => {
          const xp = [wp[0] + sz, wp[1], wp[2]], xm = [wp[0] - sz, wp[1], wp[2]];
          const yp = [wp[0], wp[1] + sz, wp[2]], ym = [wp[0], wp[1] - sz, wp[2]];
          const zp = [wp[0], wp[1], wp[2] + sz], zm = [wp[0], wp[1], wp[2] - sz];
          pushLine(xm, xp, col[0], col[1], col[2], col[3]);
          pushLine(ym, yp, col[0], col[1], col[2], col[3]);
          pushLine(zm, zp, col[0], col[1], col[2], col[3]);
          if (fillAlpha > 0.01) {
            pushTri(yp, xp, zp, col[0], col[1], col[2], fillAlpha);
            pushTri(yp, zp, xm, col[0], col[1], col[2], fillAlpha);
            pushTri(yp, xm, zm, col[0], col[1], col[2], fillAlpha);
            pushTri(yp, zm, xp, col[0], col[1], col[2], fillAlpha);
            pushTri(ym, zp, xp, col[0], col[1], col[2], fillAlpha);
            pushTri(ym, xm, zp, col[0], col[1], col[2], fillAlpha);
            pushTri(ym, zm, xm, col[0], col[1], col[2], fillAlpha);
            pushTri(ym, xp, zm, col[0], col[1], col[2], fillAlpha);
          }
        };
        for (let vi = 0; vi < worldVerts.length; vi += 1) {
          if (selV.has(vi)) drawVertDiamond(worldVerts[vi], 0.017, [1.0, 0.68, 0.10, 1.0], 0.82);
          else if (hoverHit && hoverHit.mode === 'vertex' && hoverHit.vertIdx === vi) {
            drawVertDiamond(worldVerts[vi], 0.015, [0.24, 0.98, 0.80, 1.0], 0.72);
          } else {
            drawVertDiamond(worldVerts[vi], 0.0085, [0.85, 0.92, 1.0, 0.72], 0.32);
          }
        }
      }

      // 4b. Active Direct VR Tweak displacement vector + origin/target rings
      if (vrTweakVisual && vrTweakVisual.active && vrTweakVisual.startWorld && vrTweakVisual.curWorld) {
        const s0 = vrTweakVisual.startWorld;
        const s1 = vrTweakVisual.curWorld;
        drawBoldEdge(s0, s1, [1.0, 0.88, 0.22, 1.0], 0.0024);
        const r = 0.016;
        for (let k = 0; k < 12; k += 1) {
          const a0 = (k / 12) * Math.PI * 2;
          const a1 = ((k + 1) / 12) * Math.PI * 2;
          pushLine(
            [s1[0] + Math.cos(a0) * r, s1[1] + Math.sin(a0) * r, s1[2]],
            [s1[0] + Math.cos(a1) * r, s1[1] + Math.sin(a1) * r, s1[2]],
            1.0, 0.86, 0.24, 0.95
          );
        }
      }

      // 4c. Active Interactive 6-DOF Wings3D Modal Drag Axis Guide Rail + Millimeter Scale Ticks!
      if (vrModalVisual && vrModalVisual.active && vrModalVisual.originWorld && vrModalVisual.axisDirWorld) {
        const o = vrModalVisual.originWorld;
        const d = vrModalVisual.axisDirWorld;
        const col = vrModalVisual.color || [0.24, 0.96, 1.0, 0.95];
        const railLen = 0.55;
        const pNeg = [o[0] - d[0] * railLen, o[1] - d[1] * railLen, o[2] - d[2] * railLen];
        const pPos = [o[0] + d[0] * railLen, o[1] + d[1] * railLen, o[2] + d[2] * railLen];
        drawBoldEdge(pNeg, pPos, col, 0.0020);
        const refUp = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const uRaw = [
          refUp[1] * d[2] - refUp[2] * d[1],
          refUp[2] * d[0] - refUp[0] * d[2],
          refUp[0] * d[1] - refUp[1] * d[0]
        ];
        const ul = Math.hypot(uRaw[0], uRaw[1], uRaw[2]) || 1;
        const uA = [uRaw[0] / ul, uRaw[1] / ul, uRaw[2] / ul];
        const vA = [d[1] * uA[2] - d[2] * uA[1], d[2] * uA[0] - d[0] * uA[2], d[0] * uA[1] - d[1] * uA[0]];
        for (let t = -0.40; t <= 0.401; t += 0.05) {
          const major = Math.abs(Math.round(t * 10) - t * 10) < 0.05;
          const tk = major ? 0.016 : 0.008;
          const c = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
          pushLine(
            [c[0] - uA[0] * tk, c[1] - uA[1] * tk, c[2] - uA[2] * tk],
            [c[0] + uA[0] * tk, c[1] + uA[1] * tk, c[2] + uA[2] * tk],
            col[0], col[1], col[2], major ? 0.92 : 0.55
          );
        }
        const dm = Number(vrModalVisual.deltaM) || 0;
        const curPt = [o[0] + d[0] * dm, o[1] + d[1] * dm, o[2] + d[2] * dm];
        const rr = 0.022;
        for (let k = 0; k < 12; k += 1) {
          const a0 = (k / 12) * Math.PI * 2;
          const a1 = ((k + 1) / 12) * Math.PI * 2;
          pushLine(
            [curPt[0] + (uA[0] * Math.cos(a0) + vA[0] * Math.sin(a0)) * rr, curPt[1] + (uA[1] * Math.cos(a0) + vA[1] * Math.sin(a0)) * rr, curPt[2] + (uA[2] * Math.cos(a0) + vA[2] * Math.sin(a0)) * rr],
            [curPt[0] + (uA[0] * Math.cos(a1) + vA[0] * Math.sin(a1)) * rr, curPt[1] + (uA[1] * Math.cos(a1) + vA[1] * Math.sin(a1)) * rr, curPt[2] + (uA[2] * Math.cos(a1) + vA[2] * Math.sin(a1)) * rr],
            1.0, 0.88, 0.22, 1.0
          );
        }
      }

      // 5. Virtual Mirror Symmetry Grid Plane + Live Holographic Mirrored Ghost Wireframe (`wings_mirror`)
      if (mesh.virtualMirrorPlane) {
        const { normal, d } = mesh.virtualMirrorPlane;
        const cLocal = [normal[0] * d, normal[1] * d, normal[2] * d];
        const up = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const uA = [
          up[1] * normal[2] - up[2] * normal[1],
          up[2] * normal[0] - up[0] * normal[2],
          up[0] * normal[1] - up[1] * normal[0]
        ];
        const ul = Math.hypot(...uA) || 1;
        uA[0] /= ul; uA[1] /= ul; uA[2] /= ul;
        const vA = [
          normal[1] * uA[2] - normal[2] * uA[1],
          normal[2] * uA[0] - normal[0] * uA[2],
          normal[0] * uA[1] - normal[1] * uA[0]
        ];
        const r = 0.44;
        const planePt = (uu, vv) => localToWorldPt(p, [
          cLocal[0] + uA[0] * uu + vA[0] * vv,
          cLocal[1] + uA[1] * uu + vA[1] * vv,
          cLocal[2] + uA[2] * uu + vA[2] * vv
        ]);
        const corners = [planePt(-r, -r), planePt(r, -r), planePt(r, r), planePt(-r, r)];
        pushTri(corners[0], corners[1], corners[2], 0.16, 0.88, 1.0, 0.20);
        pushTri(corners[0], corners[2], corners[3], 0.16, 0.88, 1.0, 0.20);
        for (let i = 0; i < 4; i += 1) {
          drawBoldEdge(corners[i], corners[(i + 1) % 4], [0.28, 0.96, 1.0, 0.96], 0.0018);
        }
        // Crisp 6x6 symmetry grid inside the mirror plane
        const gridN = 6;
        for (let g = 1; g < gridN; g += 1) {
          const t = -r + (g / gridN) * (2 * r);
          const isMid = g === Math.floor(gridN / 2);
          const al = isMid ? 0.65 : 0.34;
          pushLine(planePt(t, -r), planePt(t, r), 0.28, 0.96, 1.0, al);
          pushLine(planePt(-r, t), planePt(r, t), 0.28, 0.96, 1.0, al);
        }
        // Live Holographic Mirrored Ghost Wireframe reflected across (normal, d)!
        const reflectLocal = (v) => {
          const dist = v[0] * normal[0] + v[1] * normal[1] + v[2] * normal[2] - d;
          return [
            v[0] - 2 * dist * normal[0],
            v[1] - 2 * dist * normal[1],
            v[2] - 2 * dist * normal[2]
          ];
        };
        const mirrorWorldVerts = topo.verts.map((v) => localToWorldPt(p, reflectLocal(v)));
        for (let ei = 0; ei < topo.edges.length; ei += 1) {
          const e = topo.edges[ei];
          pushLine(mirrorWorldVerts[e.v0], mirrorWorldVerts[e.v1], 0.24, 0.94, 0.96, 0.58);
        }
      }

      // 5b. Wings3D Magnet Soft-Selection 3D Blue-Violet Falloff Dome (`wings_magnet.erl`)
      if (magnetEnabled && selMode !== 'body' && magnetRadius > 0.01) {
        const frame = getSubSelectionWorldFrame();
        const centerW = frame?.center || (hoverHit?.point ? localToWorldPt(p, hoverHit.point) : p.pos);
        const r = magnetRadius;
        const mCol = magnetProfile === 'spike'
          ? [0.78, 0.42, 1.0, 0.92]
          : (magnetProfile === 'straight'
            ? [0.34, 0.78, 1.0, 0.90]
            : (magnetProfile === 'dome' ? [0.22, 0.62, 1.0, 0.95] : [0.36, 0.56, 1.0, 0.95]));
        const drawMagRing = (rad, plane, col) => {
          const segs = 28;
          for (let k = 0; k < segs; k += 1) {
            const a0 = (k / segs) * Math.PI * 2;
            const a1 = ((k + 1) / segs) * Math.PI * 2;
            const pt = (ang) => {
              const ca = Math.cos(ang) * rad, sa = Math.sin(ang) * rad;
              if (plane === 0) return [centerW[0] + ca, centerW[1], centerW[2] + sa];
              if (plane === 1) return [centerW[0] + ca, centerW[1] + sa, centerW[2]];
              return [centerW[0], centerW[1] + ca, centerW[2] + sa];
            };
            pushLine(pt(a0), pt(a1), col[0], col[1], col[2], col[3]);
          }
        };
        drawMagRing(r, 0, mCol);
        drawMagRing(r, 1, mCol);
        drawMagRing(r, 2, mCol);
        // Inner 50% falloff reference ring
        drawMagRing(r * 0.5, 0, [mCol[0], mCol[1], mCol[2], 0.48]);
      }
    }

    // 5c. 3D Floor Plumb-Line & Axis Alignment Snap Guides when placing parts in Body mode!
    if (vrSnapGuides && Array.isArray(vrSnapGuides.pos)) {
      const gp = vrSnapGuides.pos;
      const floorPt = [gp[0], 0.004, gp[2]];
      pushLine(gp, floorPt, 0.30, 0.96, 0.78, 0.90);
      const arm = 0.45;
      pushLine([gp[0] - arm, 0.004, gp[2]], [gp[0] + arm, 0.004, gp[2]], 1.0, 0.42, 0.36, 0.72);
      pushLine([gp[0], 0.004, gp[2] - arm], [gp[0], 0.004, gp[2] + arm], 0.36, 0.72, 1.0, 0.72);
      const cr = 0.04;
      for (let k = 0; k < 16; k += 1) {
        const a0 = (k / 16) * Math.PI * 2;
        const a1 = ((k + 1) / 16) * Math.PI * 2;
        pushLine(
          [gp[0] + Math.cos(a0) * cr, 0.004, gp[2] + Math.sin(a0) * cr],
          [gp[0] + Math.cos(a1) * cr, 0.004, gp[2] + Math.sin(a1) * cr],
          0.30, 0.98, 0.80, 0.95
        );
      }
    }

    // 6. Rotate/Scale visual rings around gizmo origin when Rotate or Scale mode active
    if (gizmoMode === 'rotate' || gizmoMode === 'scale') {
      const gp = p.pos;
      const R = 0.34;
      const segs = 28;
      const ringCols = [[0.96, 0.32, 0.32, 0.85], [0.28, 0.92, 0.56, 0.85], [0.30, 0.66, 0.98, 0.85]];
      for (let ax = 0; ax < 3; ax += 1) {
        const col = ringCols[ax];
        for (let i = 0; i < segs; i += 1) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 1) / segs) * Math.PI * 2;
          const pt = (ang) => {
            const c = Math.cos(ang) * R, s = Math.sin(ang) * R;
            if (ax === 0) return [gp[0], gp[1] + c, gp[2] + s];
            if (ax === 1) return [gp[0] + c, gp[1], gp[2] + s];
            return [gp[0] + c, gp[1] + s, gp[2]];
          };
          if (gizmoMode === 'rotate' || (i % 2 === 0)) {
            pushLine(pt(a0), pt(a1), col[0], col[1], col[2], col[3]);
          }
        }
      }
    }

    if (lineFloats.length === 0 && triFloats.length === 0) return null;
    return {
      lines: new Float32Array(lineFloats),
      tris: new Float32Array(triFloats)
    };
  }

  // ---- Wire Toolbar Buttons & Keyboard Shortcuts ----

  for (const b of modeBtns) {
    b.addEventListener('click', () => setSelectionMode(b.dataset.wingsMode), { signal });
  }
  for (const b of gizmoBtns) {
    b.addEventListener('click', () => setGizmoMode(b.dataset.wingsGizmo), { signal });
  }
  btnWire?.addEventListener('click', () => { showWireframe = !showWireframe; syncToolbarUi(); }, { signal });
  btnMagnet?.addEventListener('click', () => {
    magnetEnabled = !magnetEnabled;
    syncToolbarUi();
    showToast(magnetEnabled ? `Magnet soft-selection ON (r=${magnetRadius.toFixed(2)}m)` : 'Magnet soft-selection OFF');
  }, { signal });
  btnTweak?.addEventListener('click', () => {
    tweakEnabled = !tweakEnabled;
    syncToolbarUi();
    showToast(tweakEnabled ? 'Tweak mode ON: drag sub-elements directly.' : 'Tweak mode OFF.');
  }, { signal });
  btnUndo?.addEventListener('click', () => undo(), { signal });
  btnRedo?.addEventListener('click', () => redo(), { signal });
  btnConvert?.addEventListener('click', () => {
    const p = currentPart();
    if (!p) { showToast('Select a part first.'); return; }
    ensureEditableMesh(p);
    syncToolbarUi();
  }, { signal });
  btnAddWingsPrim?.addEventListener('click', () => {
    const kind = selWingsPrim?.value || 'Cube';
    pushUndoSnapshot(`Add ${kind}`);
    addCustomMeshPart(kind, createWingsPrimitive(kind, { sx: 0.16, sy: 0.16, sz: 0.16 }));
    syncToolbarUi();
  }, { signal });
  btnActions?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const r = btnActions.getBoundingClientRect();
    openContextMenu(r.left, r.top - 8, { anchorBottom: true });
  }, { signal });

  document.addEventListener('pointerdown', (ev) => {
    if (!ctxMenu.classList.contains('hidden') && !ctxMenu.contains(ev.target) && ev.target !== btnActions) {
      hideContextMenu();
    }
  }, { signal });

  window.addEventListener('keydown', (ev) => {
    if (!isBuildMode() || ev.defaultPrevented || document.querySelector('dialog[open]')) return;
    const activeEl = document.activeElement;
    const tag = String(activeEl?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl?.isContentEditable) {
      return;
    }
    const key = ev.key.toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && key === 'z' && !ev.shiftKey) { ev.preventDefault(); undo(); return; }
    if ((ev.ctrlKey || ev.metaKey) && (key === 'y' || (key === 'z' && ev.shiftKey))) { ev.preventDefault(); redo(); return; }
    if ((ev.ctrlKey || ev.metaKey) && key === 'i') {
      ev.preventDefault();
      const p = currentPart();
      if (p?.shape === 'CustomMesh' && p.customMesh) {
        subSelection = wingsInvertSelection(p.customMesh, selMode, subSelection);
        syncToolbarUi();
      }
      return;
    }

    if (modalOp) {
      if (ev.key === 'Tab') { ev.preventDefault(); openModalNumericInput(); return; }
      if (ev.key === 'Enter') { ev.preventDefault(); commitModalOp(); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); cancelModalOp(); return; }
    }

    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (key === 'b') { setSelectionMode('body'); return; }
    if (key === 'f') { setSelectionMode('face'); return; }
    if (key === 'e') { setSelectionMode('edge'); return; }
    if (key === 'v') { setSelectionMode('vertex'); return; }
    if (key === 'w') { showWireframe = !showWireframe; syncToolbarUi(); return; }
    if (key === 'm') { magnetEnabled = !magnetEnabled; syncToolbarUi(); return; }
    if (key === 't') { tweakEnabled = !tweakEnabled; syncToolbarUi(); return; }
    if (ev.key === 'Escape') { hideContextMenu(); subSelection = []; syncToolbarUi(); return; }

    const p = currentPart();
    if (!p) return;
    const vr = viewportEl.getBoundingClientRect();
    const cx = vr.left + vr.width * 0.5;
    const cy = vr.top + vr.height * 0.5;

    if (key === 's' && selMode === 'body') {
      runImmediateOp('Catmull-Clark Smooth', (m) => wingsBodySmoothCatmullClark(m, 1));
    } else if (key === 'x' && selMode === 'face' && subSelection.length > 0) {
      startModalOp({ label: 'Extrude Normal', unit: 'm', scalePerPx: 0.0025, initialVal: 0.08, clientX: cx, clientY: cy, applyFn: (m, s, v) => wingsFaceExtrude(m, s, v, 'normal') });
    } else if (key === 'i' && selMode === 'face' && subSelection.length > 0) {
      startModalOp({ label: 'Inset', unit: 'frac', scalePerPx: 0.003, initialVal: 0.28, clientX: cx, clientY: cy, applyFn: (m, s, v) => wingsFaceInset(m, s, v, true) });
    } else if (key === 'j' && selMode === 'face' && subSelection.length === 2) {
      runImmediateOp('Bridge Faces', (m, s) => wingsFaceBridge(m, s));
    } else if (key === 'k' && subSelection.length > 0) {
      if (selMode === 'face') startModalOp({ label: 'Face Bevel', unit: 'm', scalePerPx: 0.001, initialVal: 0.03, clientX: cx, clientY: cy, applyFn: (m, s, v) => wingsFaceBevel(m, s, v) });
      else if (selMode === 'edge') startModalOp({ label: 'Edge Bevel', unit: 'm', scalePerPx: 0.0008, initialVal: 0.025, clientX: cx, clientY: cy, applyFn: (m, s, v) => wingsEdgeBevel(m, s, Math.max(0.003, v)) });
      else if (selMode === 'vertex') startModalOp({ label: 'Vertex Bevel', unit: 'm', scalePerPx: 0.0008, initialVal: 0.03, clientX: cx, clientY: cy, applyFn: (m, s, v) => wingsVertexBevel(m, s, Math.max(0.003, v)) });
    } else if (key === 'l' && selMode === 'edge' && p.customMesh) {
      subSelection = wingsSelectEdgeLoop(p.customMesh, subSelection);
      syncToolbarUi();
    } else if (key === 'g' && selMode === 'edge' && p.customMesh) {
      subSelection = wingsSelectEdgeRing(p.customMesh, subSelection);
      syncToolbarUi();
    } else if (key === 'c' && subSelection.length > 0) {
      if (selMode === 'edge') runImmediateOp('Edge Connect', (m, s) => wingsEdgeConnect(m, s, 0.5));
      else if (selMode === 'vertex') runImmediateOp('Vertex Connect', (m, s) => wingsVertexConnect(m, s));
    } else if ((ev.key === '+' || ev.key === '=') && p.customMesh) {
      subSelection = wingsGrowSelection(p.customMesh, selMode, subSelection);
      syncToolbarUi();
    } else if (ev.key === '-' && p.customMesh) {
      subSelection = wingsShrinkSelection(p.customMesh, selMode, subSelection);
      syncToolbarUi();
    } else if (ev.key === 'Backspace' && subSelection.length > 0) {
      ev.preventDefault();
      if (selMode === 'edge') runImmediateOp('Edge Dissolve', (m, s) => wingsEdgeDissolve(m, s));
      else if (selMode === 'face') runImmediateOp('Face Dissolve', (m, s) => wingsFaceDissolve(m, s));
      else if (selMode === 'vertex') runImmediateOp('Vertex Dissolve', (m, s) => wingsVertexDissolve(m, s));
    }
  }, { signal });

  syncToolbarUi();

  return {
    getSelectionMode: () => selMode,
    getGizmoMode: () => gizmoMode,
    getSubSelection: () => [...subSelection],
    setSubSelection: (next) => { subSelection = Array.isArray(next) ? [...next] : []; syncToolbarUi(); },
    setSelectionMode,
    setGizmoMode,
    isModalActive: () => Boolean(modalOp),
    isTweakEnabled: () => tweakEnabled,
    isWireframeEnabled: () => showWireframe,
    setWireframeEnabled: (v) => { showWireframe = Boolean(v); syncToolbarUi(); },
    isMagnetEnabled: () => magnetEnabled,
    getMagnetState: () => ({ enabled: magnetEnabled, radius: magnetRadius, profile: magnetProfile }),
    setMagnetState: ({ enabled, radius, profile } = {}) => {
      if (enabled !== undefined) magnetEnabled = Boolean(enabled);
      if (Number.isFinite(radius)) magnetRadius = Math.max(0.06, Math.min(1.20, Number(radius)));
      if (profile && ['dome', 'bell', 'straight', 'spike'].includes(profile)) magnetProfile = profile;
      syncToolbarUi();
    },
    cycleMagnetMode: () => {
      const order = [null, 'dome', 'bell', 'straight', 'spike'];
      const cur = magnetEnabled ? magnetProfile : null;
      const next = order[(order.indexOf(cur) + 1) % order.length];
      if (!next) {
        magnetEnabled = false;
      } else {
        magnetEnabled = true;
        magnetProfile = next;
      }
      syncToolbarUi();
      return { enabled: magnetEnabled, radius: magnetRadius, profile: magnetProfile };
    },
    getUndoDepth: () => undoStack.length,
    getRedoDepth: () => redoStack.length,
    pushUndoSnapshot,
    undo,
    redo,
    openContextMenu,
    hideContextMenu,
    pickSubElement,
    pickSubElementByPoint,
    updateHoverSubElement,
    updateHoverSubElementPoint,
    getHoverHit: () => hoverHit,
    getSubSelectionWorldFrame,
    setVrTweakVisual: (v) => { vrTweakVisual = v || null; },
    setVrModalVisual: (v) => { vrModalVisual = v || null; },
    setVrSnapGuides: (v) => { vrSnapGuides = v || null; },
    handleModalPointerMove,
    commitModalOp,
    cancelModalOp,
    runImmediateOp,
    startModalOp,
    ensureEditableMesh,
    buildOverlayGeometry,
    syncToolbarUi,
    onPartSelectionChanged: () => {
      if (modalOp) cancelModalOp();
      subSelection = [];
      hoverHit = null;
      syncToolbarUi();
    },
    dispose: () => {
      hideContextMenu();
      ctxMenu.remove();
      modalHud.remove();
    }
  };
}

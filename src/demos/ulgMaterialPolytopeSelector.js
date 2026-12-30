// Single Reusable ULG Periodic Table, Compound/Molecule, Isotope & Material Polytope Selector
// (`src/demos/ulgMaterialPolytopeSelector.js`).
//
// Shared across ULG 3D Material Workshop (`workshop.html`), ULG Material Physics Lab
// (`elements-lab.html`), and ULG Material Dynamics Toychest (`dynamics.html`).
//
// Features:
//   - Tab 1: Authentic 18-column IUPAC Periodic Table (Z = 1..118 + Lanthanides/Actinides),
//            live Gate 1 PBR swatch accents, search & family/property filters, Isotope (Z, A)
//            selector, and Ice9 Crystal / Polymorph Polytope selector.
//   - Tab 2: Curated bank of common compounds & molecules + inline "Define & Add New Compound"
//            creator (strictly Gate 1-2 formula-validated & derived, persisted in shared
//            `localStorage` across all ULG apps) with full Isotope & Polytope selection.
//   - Live 2D SVG Wulff/Hopper crystal polytope wireframe compiled directly from Ice9
//     `buildIce9WulffPolytopeMesh`, plus Gate 2 4-phase convex `(T, log10 P)` polytope ranges.
//   - Strict DOM APIs (`createElement`, `textContent`, `createElementNS`) — ZERO raw HTML string injection!
//   - Dark Lab, Paper Light, and mobile (320-390px) responsive scoped CSS.

import {
  ELEMENT_FAMILIES,
  buildIupacPeriodicTableEntries
} from './periodicTableMetadata.js';
import {
  mostStableMassNumberForZ
} from '../runtime/nuclear/nuclearStructureGpu.js';
import {
  buildIce9WulffPolytopeMesh,
  getSharedIce9RootNode
} from '../runtime/material/ice9CrystalCompendium.js';
import {
  listWorkshopIsotopesForMaterial,
  normalizeWorkshopIsotopeForMaterial,
  normalizeWorkshopPolytopeId,
  parseWorkshopIsotope,
  resolveWorkshopMaterial
} from '../runtime/unified/workshopMaterialPhysics.js';
import {
  COMPOUND_CATEGORIES,
  addCustomCompoundToCatalog,
  deriveMaterialPbrSwatchCss,
  formatFormulaSubscripts,
  listAllCatalogCompounds,
  listPolytopeOptionsForMaterial,
  removeCustomCompoundFromCatalog,
  subscribeMaterialCatalogChanges,
  validateAndPreviewCustomCompound,
  zForSymbol
} from '../runtime/material/materialCatalogStore.js';

export const ULG_MATERIAL_POLYTOPE_SELECTOR_SCHEMA = 'ulg.ui.material-polytope-selector.v1';

const STYLE_ELEMENT_ID = 'ulg-mat-polytope-selector-styles-v1';
const SVG_NS = 'http://www.w3.org/2000/svg';
const IUPAC_ENTRIES = buildIupacPeriodicTableEntries();

function domEl(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'className') node.className = String(v);
      else if (k === 'dataset' && typeof v === 'object') {
        for (const [dk, dv] of Object.entries(v)) {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        }
      } else if (k === 'style' && typeof v === 'object') {
        Object.assign(node.style, v);
      } else if (v === true) {
        node.setAttribute(k, '');
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  if (text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  return node;
}

function fmtCompactSi(val, unit = '') {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a === 0) return `0${unit ? ` ${unit}` : ''}`;
  if (a >= 1e9) return `${(n / 1e9).toFixed(2)} G${unit}`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(2)} M${unit}`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(2)} k${unit}`;
  if (a >= 1) return `${n.toFixed(a >= 100 ? 0 : 2)}${unit ? ` ${unit}` : ''}`;
  if (a >= 1e-3) return `${(n * 1e3).toFixed(2)} m${unit}`;
  return `${n.toExponential(1)}${unit ? ` ${unit}` : ''}`;
}

// Cache projected 2D Wulff wireframe segments per Ice9 structure so switching is instant
const WULFF_WIREFRAME_CACHE = new Map();

function getWulffWireframe2D(structureId) {
  const root = getSharedIce9RootNode();
  const struct = root.getStructure(structureId) || root.getStructure('fcc-A1');
  if (!struct) return [];
  if (WULFF_WIREFRAME_CACHE.has(struct.id)) return WULFF_WIREFRAME_CACHE.get(struct.id);
  const mesh = buildIce9WulffPolytopeMesh(struct, { scale: 1.0 });
  const ev = mesh.edgeVertices;
  const yaw = 0.62;
  const pitch = 0.44;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const segs = [];
  let maxAbs = 1e-4;
  const proj = (x, y, z) => {
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    return [x1, -y2, z2];
  };
  // Subsample cleanly if dense hopper mesh has > 180 edge segments
  const totalSegs = Math.floor(ev.length / 6);
  const step = Math.max(1, Math.floor(totalSegs / 180));
  for (let i = 0; i < totalSegs; i += step) {
    const o = i * 6;
    const a = proj(ev[o], ev[o + 1], ev[o + 2]);
    const b = proj(ev[o + 3], ev[o + 4], ev[o + 5]);
    maxAbs = Math.max(maxAbs, Math.abs(a[0]), Math.abs(a[1]), Math.abs(b[0]), Math.abs(b[1]));
    segs.push([a[0], a[1], b[0], b[1], 0.5 * (a[2] + b[2])]);
  }
  const norm = segs.map(([x0, y0, x1, y1, zMid]) => [
    36 + (x0 / maxAbs) * 28,
    36 + (y0 / maxAbs) * 28,
    36 + (x1 / maxAbs) * 28,
    36 + (y1 / maxAbs) * 28,
    zMid
  ]);
  WULFF_WIREFRAME_CACHE.set(struct.id, norm);
  return norm;
}

function renderWulffPolytopeSvg(svgEl, structureId, strokeColor) {
  if (!svgEl) return;
  while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
  const segs = getWulffWireframe2D(structureId);
  for (const [x1, y1, x2, y2, zMid] of segs) {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', x1.toFixed(1));
    line.setAttribute('y1', y1.toFixed(1));
    line.setAttribute('x2', x2.toFixed(1));
    line.setAttribute('y2', y2.toFixed(1));
    line.setAttribute('stroke', strokeColor || '#56f0b8');
    line.setAttribute('stroke-width', zMid >= 0 ? '1.35' : '0.75');
    line.setAttribute('stroke-opacity', zMid >= 0 ? '0.92' : '0.35');
    svgEl.appendChild(line);
  }
}

export function ensureMaterialPolytopeSelectorStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
.ulg-mps-modal {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 160;
  background: rgba(4, 8, 16, 0.80);
  backdrop-filter: blur(4px);
  padding: 14px;
  align-items: center;
  justify-content: center;
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.ulg-mps-modal.open {
  display: flex;
}
.ulg-mps-inline {
  display: flex;
  width: 100%;
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.ulg-mps-panel {
  --mps-bg: #08101c;
  --mps-card: rgba(14, 24, 38, 0.94);
  --mps-input: rgba(6, 12, 22, 0.96);
  --mps-border: rgba(86, 194, 255, 0.28);
  --mps-accent: #56f0b8;
  --mps-cyan: #56c2ff;
  --mps-amber: #f59e0b;
  --mps-danger: #f87171;
  --mps-text: #e6f4f0;
  --mps-muted: #8fb2aa;
  background: var(--mps-bg);
  color: var(--mps-text);
  border: 1px solid var(--mps-border);
  border-radius: 12px;
  box-shadow: 0 22px 64px rgba(0, 0, 0, 0.72);
  width: min(1140px, 96vw);
  max-height: 92dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
html[data-ulg-theme="paper-light"] .ulg-mps-panel,
html[data-ulg-theme="paper"] .ulg-mps-panel,
html[data-ulg-theme-mode="light"] .ulg-mps-panel {
  --mps-bg: #f6f4ee;
  --mps-card: #ffffff;
  --mps-input: #f8f7f3;
  --mps-border: rgba(20, 62, 52, 0.24);
  --mps-accent: #0c7a57;
  --mps-cyan: #0369a1;
  --mps-amber: #b45309;
  --mps-danger: #b91c1c;
  --mps-text: #162420;
  --mps-muted: #4b635c;
  box-shadow: 0 18px 48px rgba(15, 30, 24, 0.22);
}
.ulg-mps-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--mps-border);
  flex-wrap: wrap;
}
.ulg-mps-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-wrap: wrap;
}
.ulg-mps-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--mps-accent);
}
.ulg-mps-tabs {
  display: inline-flex;
  gap: 4px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  border-radius: 8px;
  padding: 3px;
}
.ulg-mps-tab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--mps-muted);
  font-size: 11px;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: 6px;
  cursor: pointer;
  min-height: 28px;
}
.ulg-mps-tab:hover { color: var(--mps-text); }
.ulg-mps-tab.active {
  background: rgba(86, 240, 184, 0.18);
  border-color: var(--mps-accent);
  color: var(--mps-text);
}
.ulg-mps-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ulg-mps-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  background: var(--mps-card);
  border: 1px solid var(--mps-border);
  color: var(--mps-text);
  border-radius: 7px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  min-height: 30px;
  white-space: nowrap;
}
.ulg-mps-btn:hover { border-color: var(--mps-accent); }
.ulg-mps-btn.primary {
  background: rgba(86, 240, 184, 0.20);
  border-color: var(--mps-accent);
}
.ulg-mps-btn.cyan {
  background: rgba(86, 194, 255, 0.18);
  border-color: var(--mps-cyan);
}
.ulg-mps-btn.danger {
  background: rgba(248, 113, 113, 0.14);
  border-color: var(--mps-danger);
  color: var(--mps-danger);
}
.ulg-mps-input, .ulg-mps-select {
  background: var(--mps-input);
  color: var(--mps-text);
  border: 1px solid var(--mps-border);
  border-radius: 6px;
  padding: 5px 8px;
  font-size: 11px;
  min-height: 30px;
}
.ulg-mps-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.ulg-mps-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ulg-mps-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.ulg-mps-chip {
  background: var(--mps-card);
  border: 1px solid var(--mps-border);
  color: var(--mps-muted);
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}
.ulg-mps-chip:hover { color: var(--mps-text); border-color: var(--mps-cyan); }
.ulg-mps-chip.active, .ulg-mps-chip.gold {
  background: rgba(86, 240, 184, 0.20);
  border-color: var(--mps-accent);
  color: var(--mps-text);
}
.ulg-mps-hover-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 9px;
  border-radius: 7px;
  background: var(--mps-card);
  border: 1px solid var(--mps-border);
  font-size: 11px;
  color: var(--mps-muted);
  flex-wrap: wrap;
}
.ulg-mps-pt-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}
.ulg-mps-pt-grid {
  display: grid;
  grid-template-columns: repeat(18, minmax(46px, 1fr));
  grid-template-rows: repeat(7, 48px) 8px repeat(2, 48px);
  gap: 3px;
  min-width: 870px;
}
.ulg-mps-pt-grid .pt-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  border: 1px dashed var(--mps-border);
  color: var(--mps-muted);
  font-size: 9px;
  font-family: ui-monospace, monospace;
}
.ulg-mps-pt-grid .pt-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2px;
  border-radius: 5px;
  border: 1px solid var(--mps-border);
  background: var(--mps-card);
  color: var(--mps-text);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.08s ease, border-color 0.08s ease;
}
.ulg-mps-pt-grid .pt-cell:hover {
  transform: translateY(-1px);
  border-color: var(--mps-accent);
  z-index: 2;
}
.ulg-mps-pt-grid .pt-cell.active {
  border-color: var(--mps-accent);
  box-shadow: 0 0 0 1.5px var(--mps-accent) inset;
  background: rgba(86, 240, 184, 0.18);
}
.ulg-mps-pt-grid .pt-cell.dimmed {
  opacity: 0.22;
}
.ulg-mps-pt-grid .pt-cell .c-z {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 8px;
  color: var(--mps-muted);
  font-family: ui-monospace, monospace;
}
.ulg-mps-pt-grid .pt-cell .c-sym {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.05;
  margin-top: 4px;
}
.ulg-mps-pt-grid .pt-cell .c-name {
  font-size: 7.5px;
  color: var(--mps-muted);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ulg-mps-pt-grid .pt-cell .c-pbr-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
}
.ulg-mps-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 9.5px;
  color: var(--mps-muted);
}
.ulg-mps-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ulg-mps-legend i {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 2px;
}
/* Compounds & Molecules Tab */
.ulg-mps-comp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
  gap: 6px;
}
.ulg-mps-comp-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--mps-border);
  background: var(--mps-card);
  color: var(--mps-text);
  cursor: pointer;
  text-align: left;
  position: relative;
}
.ulg-mps-comp-card:hover { border-color: var(--mps-cyan); }
.ulg-mps-comp-card.active {
  border-color: var(--mps-accent);
  background: rgba(86, 240, 184, 0.14);
  box-shadow: 0 0 0 1px var(--mps-accent) inset;
}
.ulg-mps-comp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ulg-mps-comp-formula {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ui-monospace, monospace;
  font-size: 13px;
  font-weight: 800;
}
.ulg-mps-swatch {
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  flex-shrink: 0;
}
.ulg-mps-comp-name {
  font-size: 10.5px;
  color: var(--mps-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ulg-mps-comp-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 9px;
  font-family: ui-monospace, monospace;
  color: var(--mps-cyan);
}
.ulg-mps-badge-custom {
  font-size: 8.5px;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid var(--mps-amber);
  color: var(--mps-amber);
}
.ulg-mps-del-btn {
  border: 1px solid rgba(248, 113, 113, 0.45);
  background: rgba(248, 113, 113, 0.12);
  color: var(--mps-danger);
  border-radius: 4px;
  font-size: 10px;
  padding: 0 5px;
  cursor: pointer;
  line-height: 16px;
}
/* Define New Compound Form */
.ulg-mps-creator {
  border: 1px solid var(--mps-cyan);
  background: var(--mps-card);
  border-radius: 9px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ulg-mps-creator.hidden { display: none; }
.ulg-mps-creator-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 7px;
}
.ulg-mps-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ulg-mps-field label {
  font-size: 9.5px;
  font-weight: 700;
  color: var(--mps-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.ulg-mps-creator-preview {
  font-size: 10.5px;
  font-family: ui-monospace, monospace;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  color: var(--mps-text);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ulg-mps-creator-preview.err {
  border-color: var(--mps-danger);
  color: var(--mps-danger);
}
/* Bottom Configurator Footer (Isotope + Polytope + Live SVG Wulff Preview + Actions) */
.ulg-mps-footer {
  border-top: 1px solid var(--mps-border);
  background: var(--mps-card);
  padding: 10px 14px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  align-items: center;
}
.ulg-mps-poly-preview {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ulg-mps-wulff-svg {
  width: 68px;
  height: 68px;
  border-radius: 8px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  flex-shrink: 0;
}
.ulg-mps-config-mid {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.ulg-mps-sel-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 800;
}
.ulg-mps-pickers-row {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 8px;
}
.ulg-mps-metrics-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 10px;
  font-family: ui-monospace, monospace;
  color: var(--mps-muted);
}
.ulg-mps-metric-pill {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  color: var(--mps-text);
}
.ulg-mps-actions-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 152px;
}
.ulg-mps-hidden { display: none !important; }
@media (max-width: 780px) {
  .ulg-mps-modal { padding: 6px; }
  .ulg-mps-panel { width: 98vw; max-height: 95dvh; overflow-y: auto; }
  .ulg-mps-body { min-height: 44dvh; }
  .ulg-mps-footer { grid-template-columns: 1fr; gap: 6px; padding: 8px 10px; }
  .ulg-mps-wulff-svg { width: 48px; height: 48px; }
  .ulg-mps-pickers-row { grid-template-columns: 1fr; gap: 6px; }
  .ulg-mps-actions-col { flex-direction: row; flex-wrap: wrap; min-width: 0; }
  .ulg-mps-actions-col .ulg-mps-btn { flex: 1; min-height: 36px; }
}
`;
  document.head.appendChild(style);
}

/**
 * Create ONE reusable ULG Periodic Table + Compound/Molecule + Isotope + Material Polytope
 * selector instance mountable as either a modal dialog or inline workbench panel.
 */
export function createUlgMaterialPolytopeSelector({
  mode = 'modal',
  container = null,
  title = 'ULG Material, Isotope & Polytope Selector',
  initialSelection = null,
  showIsotope = true,
  showPolytope = true,
  allowSpawnPolytopeAction = false,
  actionModes = null, // Optional e.g. [{ value:'solve', label:'Click: Solve on GPU' }, { value:'reactant-a', ... }]
  ids = {},           // Optional compatibility DOM IDs (e.g. Elements Lab `#pt-modal`, `#iupac-pt-grid`)
  onSelect = null,
  onClose = null
} = {}) {
  ensureMaterialPolytopeSelectorStyles();
  const mountTarget = container || document.body;

  let activeTab = 'elements'; // 'elements' | 'compounds'
  let activeElemFilter = 'all';
  let activeCompCategory = 'all';
  let creatorOpen = false;
  let disposed = false;

  const state = {
    kind: 'element',
    material: 'Fe',
    isotope: null,
    polytopeId: null
  };

  function normalizeSelectionInput(sel) {
    if (!sel || typeof sel !== 'object') return;
    const rawMat = String(sel.material || '').trim();
    if (!rawMat) return;
    const zHit = zForSymbol(rawMat) || (/^\d+$/.test(rawMat) ? Math.trunc(Number(rawMat)) : 0);
    const kind = sel.kind === 'compound' ? 'compound' : (sel.kind === 'element' ? 'element' : (zHit >= 1 && zHit <= 118 ? 'element' : 'compound'));
    state.kind = kind;
    state.material = rawMat;
    state.isotope = normalizeWorkshopIsotopeForMaterial(rawMat, sel.isotope || null);
    state.polytopeId = normalizeWorkshopPolytopeId(sel.polytopeId || null);
    activeTab = kind === 'compound' ? 'compounds' : 'elements';
  }
  if (initialSelection) normalizeSelectionInput(initialSelection);

  // ---- Build Root DOM strictly via createElement/textContent (ZERO raw HTML string injection!) ----
  const rootEl = domEl('div', {
    id: ids.modalId || undefined,
    className: mode === 'modal' ? 'ulg-mps-modal' : 'ulg-mps-inline',
    role: mode === 'modal' ? 'dialog' : 'region',
    'aria-modal': mode === 'modal' ? 'true' : undefined,
    'aria-label': title,
    dataset: { ulgMpsRoot: '1' }
  });

  const panelEl = domEl('div', { className: 'ulg-mps-panel' });
  rootEl.appendChild(panelEl);

  // Header
  const headEl = domEl('div', { className: 'ulg-mps-head' });
  const titleWrap = domEl('div', { className: 'ulg-mps-title-wrap' });
  const titleEl = domEl('h2', { id: ids.titleId || undefined, className: 'ulg-mps-title' }, title);
  titleWrap.appendChild(titleEl);

  const tabsEl = domEl('div', { className: 'ulg-mps-tabs', role: 'tablist', 'aria-label': 'Material Catalog Tabs' });
  const tabBtnElements = domEl('button', {
    type: 'button',
    className: 'ulg-mps-tab active',
    role: 'tab',
    'aria-selected': 'true',
    dataset: { mpsTab: 'elements' }
  }, '⚛ Periodic Table (118)');
  const tabBtnCompounds = domEl('button', {
    type: 'button',
    className: 'ulg-mps-tab',
    role: 'tab',
    'aria-selected': 'false',
    dataset: { mpsTab: 'compounds' }
  }, '⚗ Compounds & Molecules');
  tabsEl.appendChild(tabBtnElements);
  tabsEl.appendChild(tabBtnCompounds);
  titleWrap.appendChild(tabsEl);
  headEl.appendChild(titleWrap);

  const headActions = domEl('div', { className: 'ulg-mps-head-actions' });
  let actionModeSelect = null;
  if (Array.isArray(actionModes) && actionModes.length > 0) {
    actionModeSelect = domEl('select', {
      id: ids.actionModeId || undefined,
      className: 'ulg-mps-select',
      'aria-label': 'Selection Action Mode'
    });
    for (const am of actionModes) {
      actionModeSelect.appendChild(domEl('option', { value: am.value }, am.label));
    }
    headActions.appendChild(actionModeSelect);
  }
  const closeBtn = mode === 'modal'
    ? domEl('button', {
        id: ids.closeBtnId || undefined,
        type: 'button',
        className: 'ulg-mps-btn',
        'aria-label': 'Close Material Selector'
      }, '✕ Close')
    : null;
  if (closeBtn) headActions.appendChild(closeBtn);
  headEl.appendChild(headActions);
  panelEl.appendChild(headEl);

  // Body
  const bodyEl = domEl('div', { className: 'ulg-mps-body' });
  panelEl.appendChild(bodyEl);

  // ---- TAB 1: Periodic Table View ----
  const elemViewEl = domEl('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
  const elemToolbar = domEl('div', { className: 'ulg-mps-toolbar' });
  const ptSearchInput = domEl('input', {
    id: ids.searchId || undefined,
    type: 'search',
    className: 'ulg-mps-input',
    placeholder: 'Search symbol, name, or Z (1..118)...',
    'aria-label': 'Search elements',
    style: { flex: '1 1 220px' }
  });
  elemToolbar.appendChild(ptSearchInput);

  const ptFilterChips = domEl('div', {
    id: ids.filterChipsId || undefined,
    className: 'ulg-mps-chips'
  });
  const elemFilters = [
    ['all', 'All 118'],
    ['ferromagnet', 'Ferromagnets'],
    ['superconductor', 'Superconductors'],
    ['reactive-metal', 'Reactive Metals'],
    ['halogen', 'Halogens'],
    ['noble', 'Noble Gases'],
    ['nonmetal', 'Nonmetals'],
    ['lanthanide', 'Lanthanides'],
    ['actinide', 'Actinides']
  ];
  for (const [fKey, fLabel] of elemFilters) {
    const ch = domEl('button', {
      type: 'button',
      className: `ulg-mps-chip${fKey === 'all' ? ' active' : ''}`,
      dataset: { ptFilter: fKey }
    }, fLabel);
    ch.addEventListener('click', () => {
      activeElemFilter = fKey;
      for (const b of ptFilterChips.querySelectorAll('button')) {
        b.classList.toggle('active', b === ch);
      }
      applyElementFilters();
    });
    ptFilterChips.appendChild(ch);
  }
  elemToolbar.appendChild(ptFilterChips);
  elemViewEl.appendChild(elemToolbar);

  const hoverBar = domEl('div', { className: 'ulg-mps-hover-bar' });
  const hoverTextEl = domEl('span', { id: ids.hoverTextId || undefined }, 'Click any element to configure its Gate 1 isotope (Z, A) and Ice9 crystal polytope.');
  hoverBar.appendChild(hoverTextEl);
  let customAInput = null;
  if (showIsotope) {
    const aWrap = domEl('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '10.5px' } }, 'Isotope A:');
    customAInput = domEl('input', {
      id: ids.isotopeInputId || undefined,
      type: 'number',
      min: '1',
      max: '310',
      placeholder: 'Natural',
      className: 'ulg-mps-input',
      style: { width: '78px', minHeight: '24px', padding: '2px 6px' }
    });
    aWrap.appendChild(customAInput);
    hoverBar.appendChild(aWrap);
  }
  elemViewEl.appendChild(hoverBar);

  const ptScrollWrap = domEl('div', { className: 'ulg-mps-pt-scroll' });
  const ptGridEl = domEl('div', {
    id: ids.gridId || undefined,
    className: 'ulg-mps-pt-grid iupac-grid'
  });
  ptScrollWrap.appendChild(ptGridEl);
  elemViewEl.appendChild(ptScrollWrap);

  const ptLegendEl = domEl('div', {
    id: ids.legendId || undefined,
    className: 'ulg-mps-legend'
  });
  for (const [, info] of Object.entries(ELEMENT_FAMILIES)) {
    const sp = domEl('span');
    sp.appendChild(domEl('i', { style: { background: info.color } }));
    sp.appendChild(document.createTextNode(info.label));
    ptLegendEl.appendChild(sp);
  }
  elemViewEl.appendChild(ptLegendEl);
  bodyEl.appendChild(elemViewEl);

  // ---- TAB 2: Compounds & Molecules Bank + Define & Add New ----
  const compViewEl = domEl('div', { className: 'ulg-mps-hidden', style: { display: 'flex', flexDirection: 'column', gap: '9px' } });
  const compToolbar = domEl('div', { className: 'ulg-mps-toolbar' });
  const compSearchInput = domEl('input', {
    type: 'search',
    className: 'ulg-mps-input',
    placeholder: 'Search compounds & molecules (e.g. H2O, SiO2, AlON, NaCl, quartz)...',
    'aria-label': 'Search compounds and molecules',
    dataset: { mpsCompSearch: '1' },
    style: { flex: '1 1 240px' }
  });
  const btnToggleCreator = domEl('button', {
    type: 'button',
    className: 'ulg-mps-btn cyan',
    dataset: { mpsToggleCreator: '1' }
  }, '+ Define & Add Compound');
  compToolbar.appendChild(compSearchInput);
  compToolbar.appendChild(btnToggleCreator);
  compViewEl.appendChild(compToolbar);

  const compCatChips = domEl('div', { className: 'ulg-mps-chips' });
  for (const cat of COMPOUND_CATEGORIES) {
    const ch = domEl('button', {
      type: 'button',
      className: `ulg-mps-chip${cat.id === 'all' ? ' active' : ''}`,
      dataset: { compCat: cat.id }
    }, cat.label);
    ch.addEventListener('click', () => {
      activeCompCategory = cat.id;
      for (const b of compCatChips.querySelectorAll('button')) {
        b.classList.toggle('active', b === ch);
      }
      renderCompoundGrid();
    });
    compCatChips.appendChild(ch);
  }
  compViewEl.appendChild(compCatChips);

  // Inline "Define & Add New Compound / Molecule" Creator Card
  const creatorEl = domEl('div', { className: 'ulg-mps-creator hidden', dataset: { mpsCreator: '1' } });
  const creatorHdr = domEl('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } });
  creatorHdr.appendChild(domEl('strong', { style: { fontSize: '11.5px', color: 'var(--mps-cyan)' } }, 'Define New Compound / Molecule (Gate 1–2 First-Principles Derivation)'));
  const btnCloseCreator = domEl('button', { type: 'button', className: 'ulg-mps-btn', style: { minHeight: '24px', padding: '2px 7px' } }, 'Hide');
  creatorHdr.appendChild(btnCloseCreator);
  creatorEl.appendChild(creatorHdr);

  const creatorGrid = domEl('div', { className: 'ulg-mps-creator-grid' });
  const fFormula = domEl('div', { className: 'ulg-mps-field' });
  fFormula.appendChild(domEl('label', {}, 'Chemical Formula *'));
  const inpNewFormula = domEl('input', {
    type: 'text',
    className: 'ulg-mps-input',
    placeholder: 'e.g. TiB2, Mg2Si, C3H8, Li2CO3',
    dataset: { mpsNewFormula: '1' }
  });
  fFormula.appendChild(inpNewFormula);

  const fName = domEl('div', { className: 'ulg-mps-field' });
  fName.appendChild(domEl('label', {}, 'Display Name (Optional)'));
  const inpNewName = domEl('input', {
    type: 'text',
    className: 'ulg-mps-input',
    placeholder: 'e.g. Titanium Diboride',
    dataset: { mpsNewName: '1' }
  });
  fName.appendChild(inpNewName);

  const fCat = domEl('div', { className: 'ulg-mps-field' });
  fCat.appendChild(domEl('label', {}, 'Category'));
  const selNewCat = domEl('select', { className: 'ulg-mps-select', dataset: { mpsNewCategory: '1' } });
  for (const cat of COMPOUND_CATEGORIES) {
    if (cat.id === 'all') continue;
    selNewCat.appendChild(domEl('option', { value: cat.id }, cat.label));
  }
  fCat.appendChild(selNewCat);

  const fIso = domEl('div', { className: 'ulg-mps-field' });
  fIso.appendChild(domEl('label', {}, 'Default Isotope'));
  const selNewIso = domEl('select', { className: 'ulg-mps-select', dataset: { mpsNewIsotope: '1' } });
  selNewIso.appendChild(domEl('option', { value: '' }, 'Natural / Standard'));
  fIso.appendChild(selNewIso);

  const fPoly = domEl('div', { className: 'ulg-mps-field' });
  fPoly.appendChild(domEl('label', {}, 'Default Crystal Polytope'));
  const selNewPoly = domEl('select', { className: 'ulg-mps-select', dataset: { mpsNewPolytope: '1' } });
  selNewPoly.appendChild(domEl('option', { value: '' }, 'Auto (Derived from Bonding)'));
  for (const s of getSharedIce9RootNode().listAllStructures()) {
    selNewPoly.appendChild(domEl('option', { value: s.id }, `${s.name} (${s.spaceGroup.symbol})`));
  }
  fPoly.appendChild(selNewPoly);

  creatorGrid.appendChild(fFormula);
  creatorGrid.appendChild(fName);
  creatorGrid.appendChild(fCat);
  creatorGrid.appendChild(fIso);
  creatorGrid.appendChild(fPoly);
  creatorEl.appendChild(creatorGrid);

  const creatorPreview = domEl('div', { className: 'ulg-mps-creator-preview', dataset: { mpsCreatorPreview: '1' } });
  const creatorPreviewTxt = domEl('span', {}, 'Enter any valid chemical formula to preview Gate 1–2 derived properties.');
  const btnSaveNewComp = domEl('button', {
    type: 'button',
    className: 'ulg-mps-btn primary',
    disabled: true,
    dataset: { mpsSaveCompound: '1' }
  }, '+ Add to Shared Catalog & Select');
  creatorPreview.appendChild(creatorPreviewTxt);
  creatorPreview.appendChild(btnSaveNewComp);
  creatorEl.appendChild(creatorPreview);
  compViewEl.appendChild(creatorEl);

  const compGridEl = domEl('div', { className: 'ulg-mps-comp-grid', dataset: { mpsCompGrid: '1' } });
  compViewEl.appendChild(compGridEl);
  bodyEl.appendChild(compViewEl);

  // ---- Unified Bottom Configurator Footer ----
  const footerEl = domEl('div', { className: 'ulg-mps-footer' });

  const polyPrevWrap = domEl('div', { className: 'ulg-mps-poly-preview' });
  const wulffSvg = document.createElementNS(SVG_NS, 'svg');
  wulffSvg.setAttribute('viewBox', '0 0 72 72');
  wulffSvg.setAttribute('class', 'ulg-mps-wulff-svg');
  wulffSvg.setAttribute('role', 'img');
  wulffSvg.setAttribute('aria-label', 'Crystal Polytope Wulff Habit Preview');
  polyPrevWrap.appendChild(wulffSvg);
  footerEl.appendChild(polyPrevWrap);

  const configMid = domEl('div', { className: 'ulg-mps-config-mid' });
  const selHeadEl = domEl('div', { className: 'ulg-mps-sel-head' });
  const selSwatchEl = domEl('span', { className: 'ulg-mps-swatch' });
  const selTitleEl = domEl('span', { dataset: { mpsSelectedTitle: '1' } }, 'Iron (Fe)');
  const selSubEl = domEl('span', { style: { fontSize: '10px', color: 'var(--mps-muted)', fontWeight: '600' } });
  selHeadEl.appendChild(selSwatchEl);
  selHeadEl.appendChild(selTitleEl);
  selHeadEl.appendChild(selSubEl);
  configMid.appendChild(selHeadEl);

  const pickersRow = domEl('div', { className: 'ulg-mps-pickers-row' });
  const isoField = domEl('div', { className: 'ulg-mps-field' });
  isoField.appendChild(domEl('label', {}, 'Isotope (Gate 1 Z, A)'));
  const selFooterIso = domEl('select', { className: 'ulg-mps-select', dataset: { mpsIsotopeSelect: '1' } });
  isoField.appendChild(selFooterIso);
  if (!showIsotope) isoField.classList.add('ulg-mps-hidden');

  const polyField = domEl('div', { className: 'ulg-mps-field' });
  polyField.appendChild(domEl('label', {}, 'Material Polytope / Crystal Structure (Ice9)'));
  const selFooterPoly = domEl('select', { className: 'ulg-mps-select', dataset: { mpsPolytopeSelect: '1' } });
  polyField.appendChild(selFooterPoly);
  if (!showPolytope) polyField.classList.add('ulg-mps-hidden');

  pickersRow.appendChild(isoField);
  pickersRow.appendChild(polyField);
  configMid.appendChild(pickersRow);

  const metricsRow = domEl('div', { className: 'ulg-mps-metrics-row', dataset: { mpsMetrics: '1' } });
  configMid.appendChild(metricsRow);
  footerEl.appendChild(configMid);

  const actionsCol = domEl('div', { className: 'ulg-mps-actions-col' });
  const btnApply = domEl('button', {
    type: 'button',
    className: 'ulg-mps-btn primary',
    dataset: { mpsApply: '1' }
  }, '✓ Apply Selection');
  actionsCol.appendChild(btnApply);

  let btnSpawnPoly = null;
  if (allowSpawnPolytopeAction) {
    btnSpawnPoly = domEl('button', {
      type: 'button',
      className: 'ulg-mps-btn cyan',
      dataset: { mpsSpawnPolytope: '1' },
      title: 'Spawn this material directly as a watertight 3D Ice9 Wulff crystal polytope mesh at the active Schroeder scale'
    }, '◇ Spawn Crystal Polytope');
    actionsCol.appendChild(btnSpawnPoly);
  }
  footerEl.appendChild(actionsCol);
  panelEl.appendChild(footerEl);

  // ---- Build Periodic Table Grid Once ----
  const ptCellByZ = new Map();
  const makePlaceholder = (row, col, textMain, range) => {
    const ph = domEl('div', {
      className: 'pt-placeholder',
      style: { gridRow: String(row), gridColumn: String(col) }
    });
    ph.appendChild(domEl('span', {}, range));
    ph.appendChild(domEl('span', { style: { fontSize: '7.5px', opacity: '0.8' } }, textMain));
    return ph;
  };
  ptGridEl.appendChild(makePlaceholder(6, 3, 'La–Lu', '57–71'));
  ptGridEl.appendChild(makePlaceholder(7, 3, 'Ac–Lr', '89–103'));

  for (const entry of IUPAC_ENTRIES) {
    const btn = domEl('button', {
      type: 'button',
      className: `pt-cell pt-fam-${entry.family}`,
      dataset: { z: String(entry.Z), symbol: entry.symbol },
      title: `${entry.name} (${entry.symbol}, Z=${entry.Z}) · ${ELEMENT_FAMILIES[entry.family]?.label || entry.family} · ${entry.massU} u`,
      style: {
        gridRow: String(entry.row >= 8 ? entry.row + 1 : entry.row),
        gridColumn: String(entry.col)
      }
    });
    btn.appendChild(domEl('span', { className: 'c-z' }, String(entry.Z)));
    btn.appendChild(domEl('span', { className: 'c-sym' }, entry.symbol));
    btn.appendChild(domEl('span', { className: 'c-name' }, entry.name));
    const pbrColor = deriveMaterialPbrSwatchCss(entry.symbol);
    btn.appendChild(domEl('span', { className: 'c-pbr-bar', style: { background: pbrColor } }));

    btn.addEventListener('mouseenter', () => {
      const famLabel = ELEMENT_FAMILIES[entry.family]?.label || entry.family;
      const tags = [
        entry.isFerromagnet ? 'Ferromagnet' : null,
        entry.isSuperconductor ? 'Superconductor' : null,
        entry.isReactiveMetal ? 'Reactive' : null
      ].filter(Boolean).join(' · ');
      hoverTextEl.textContent = `${entry.symbol} (Z=${entry.Z}) · ${entry.name} — ${famLabel} · ${entry.massU} u · A*=${mostStableMassNumberForZ(entry.Z)}${tags ? ` · ${tags}` : ''}`;
    });

    btn.addEventListener('click', () => {
      const aMode = actionModeSelect?.value || 'select';
      if (aMode === 'reactant-a' || aMode === 'reactant-b') {
        emitSelection(aMode, { kind: 'element', material: entry.symbol, isotope: null, polytopeId: null });
        return;
      }
      state.kind = 'element';
      state.material = entry.symbol;
      state.isotope = null;
      if (customAInput) {
        const rawA = customAInput.value.trim();
        const parsedA = rawA ? Math.trunc(Number(rawA)) : null;
        if (parsedA && parsedA >= entry.Z && parsedA <= 310) {
          state.isotope = normalizeWorkshopIsotopeForMaterial(entry.symbol, { Z: entry.Z, A: parsedA });
        }
      }
      state.polytopeId = null;
      syncSelectionUi();
    });

    btn.addEventListener('dblclick', () => {
      state.kind = 'element';
      state.material = entry.symbol;
      syncSelectionUi();
      emitSelection('select');
    });

    ptCellByZ.set(entry.Z, btn);
    ptGridEl.appendChild(btn);
  }

  function applyElementFilters() {
    const q = String(ptSearchInput.value || '').trim().toLowerCase();
    for (const entry of IUPAC_ENTRIES) {
      const cell = ptCellByZ.get(entry.Z);
      if (!cell) continue;
      let matchFilter = true;
      if (activeElemFilter === 'ferromagnet') matchFilter = entry.isFerromagnet;
      else if (activeElemFilter === 'superconductor') matchFilter = entry.isSuperconductor;
      else if (activeElemFilter === 'reactive-metal') matchFilter = entry.isReactiveMetal;
      else if (activeElemFilter !== 'all') matchFilter = entry.family === activeElemFilter;
      let matchSearch = true;
      if (q) {
        matchSearch = String(entry.Z) === q
          || entry.symbol.toLowerCase().includes(q)
          || entry.name.toLowerCase().includes(q)
          || entry.family.includes(q);
      }
      cell.classList.toggle('dimmed', !(matchFilter && matchSearch));
    }
  }

  function renderCompoundGrid() {
    compGridEl.replaceChildren();
    const q = String(compSearchInput.value || '').trim().toLowerCase();
    const all = listAllCatalogCompounds();
    let shown = 0;
    for (const item of all) {
      if (activeCompCategory === 'custom' && !item.isCustom) continue;
      if (activeCompCategory !== 'all' && activeCompCategory !== 'custom' && item.category !== activeCompCategory) continue;
      if (q) {
        const hay = `${item.key} ${item.formula} ${item.name} ${(item.aliases || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      shown += 1;
      const isSelected = state.kind === 'compound' && state.material.toLowerCase() === item.key.toLowerCase();
      const card = domEl('div', {
        role: 'button',
        tabindex: '0',
        className: `ulg-mps-comp-card${isSelected ? ' active' : ''}`,
        dataset: { compoundKey: item.key }
      });

      const topRow = domEl('div', { className: 'ulg-mps-comp-top' });
      const formSpan = domEl('span', { className: 'ulg-mps-comp-formula' });
      formSpan.appendChild(domEl('span', {
        className: 'ulg-mps-swatch',
        style: { background: deriveMaterialPbrSwatchCss(item.key, item.defaultIsotope, item.defaultPolytopeId) }
      }));
      formSpan.appendChild(document.createTextNode(item.displayFormula || formatFormulaSubscripts(item.key)));
      topRow.appendChild(formSpan);

      if (item.isCustom) {
        const rightWrap = domEl('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } });
        rightWrap.appendChild(domEl('span', { className: 'ulg-mps-badge-custom' }, 'CUSTOM'));
        const delBtn = domEl('button', {
          type: 'button',
          className: 'ulg-mps-del-btn',
          title: `Remove ${item.key} from custom catalog`,
          'aria-label': `Remove ${item.key}`
        }, '×');
        delBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          removeCustomCompoundFromCatalog(item.key);
          renderCompoundGrid();
        });
        rightWrap.appendChild(delBtn);
        topRow.appendChild(rightWrap);
      }
      card.appendChild(topRow);
      card.appendChild(domEl('div', { className: 'ulg-mps-comp-name' }, item.name));
      const metaRow = domEl('div', { className: 'ulg-mps-comp-meta' });
      metaRow.appendChild(domEl('span', {}, item.defaultPolytopeId || 'auto polytope'));
      metaRow.appendChild(domEl('span', {}, item.inFoundationAtlas ? 'Gate 2 Atlas' : 'Gate 1–2 Live'));
      card.appendChild(metaRow);

      const pickCard = () => {
        const aMode = actionModeSelect?.value || 'select';
        if (aMode === 'reactant-a' || aMode === 'reactant-b') {
          emitSelection(aMode, { kind: 'compound', material: item.key, isotope: item.defaultIsotope || null, polytopeId: item.defaultPolytopeId || null });
          return;
        }
        state.kind = 'compound';
        state.material = item.key;
        state.isotope = item.defaultIsotope || null;
        state.polytopeId = item.defaultPolytopeId || null;
        syncSelectionUi();
        renderCompoundGrid();
      };
      card.addEventListener('click', pickCard);
      card.addEventListener('dblclick', () => {
        pickCard();
        emitSelection('select');
      });
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          pickCard();
        }
      });
      compGridEl.appendChild(card);
    }
    if (shown === 0) {
      compGridEl.appendChild(domEl('div', {
        style: { gridColumn: '1 / -1', padding: '16px', textAlign: 'center', color: 'var(--mps-muted)', fontSize: '11.5px' }
      }, 'No matching compounds in catalog — click "+ Define & Add Compound" above to derive and add any chemical formula!'));
    }
  }

  function updateCreatorPreview() {
    const formulaVal = inpNewFormula.value.trim();
    const res = validateAndPreviewCustomCompound({
      formula: formulaVal,
      name: inpNewName.value.trim(),
      category: selNewCat.value || 'custom',
      defaultIsotope: selNewIso.value || null,
      defaultPolytopeId: selNewPoly.value || null
    });
    if (!res.ok) {
      creatorPreview.classList.add('err');
      creatorPreviewTxt.textContent = res.error;
      btnSaveNewComp.disabled = true;
      return null;
    }
    creatorPreview.classList.remove('err');
    // Populate creator isotope options dynamically when formula changes
    const prevIso = selNewIso.value;
    selNewIso.replaceChildren();
    selNewIso.appendChild(domEl('option', { value: '' }, 'Natural / Standard'));
    for (const opt of res.isotopes) {
      selNewIso.appendChild(domEl('option', { value: opt.isotope }, opt.label));
    }
    selNewIso.value = res.isotopes.some((o) => o.isotope === prevIso) ? prevIso : '';

    const m = res.material;
    creatorPreviewTxt.textContent = `${formatFormulaSubscripts(res.entry.key)} (${res.molarMassGPerMol.toFixed(2)} g/mol) · ρ=${Math.round(m.rhoSolid)} kg/m³ · Tm=${Math.round(m.meltTempK)} K · Tb=${Math.round(m.boilTempK)} K · σ=${fmtCompactSi(m.sigmaSPerM, 'S/m')} · Polytope: ${res.entry.defaultPolytopeId}`;
    btnSaveNewComp.disabled = false;
    return res;
  }

  function setTab(nextTab) {
    activeTab = nextTab === 'compounds' ? 'compounds' : 'elements';
    const isComp = activeTab === 'compounds';
    tabBtnElements.classList.toggle('active', !isComp);
    tabBtnElements.setAttribute('aria-selected', String(!isComp));
    tabBtnCompounds.classList.toggle('active', isComp);
    tabBtnCompounds.setAttribute('aria-selected', String(isComp));
    elemViewEl.classList.toggle('ulg-mps-hidden', isComp);
    compViewEl.classList.toggle('ulg-mps-hidden', !isComp);
    if (isComp) renderCompoundGrid();
  }

  function syncSelectionUi() {
    const activeZ = state.kind === 'element' ? (zForSymbol(state.material) || 0) : 0;
    for (const [z, cell] of ptCellByZ.entries()) {
      cell.classList.toggle('active', activeZ > 0 && z === activeZ);
    }

    // Populate Isotope select
    const isoList = listWorkshopIsotopesForMaterial(state.material);
    selFooterIso.replaceChildren();
    selFooterIso.appendChild(domEl('option', { value: '' }, 'Natural / Standard'));
    for (const opt of isoList) {
      selFooterIso.appendChild(domEl('option', { value: opt.isotope }, opt.label));
    }
    const normIso = normalizeWorkshopIsotopeForMaterial(state.material, state.isotope);
    if (normIso && !isoList.some((o) => o.isotope === normIso)) {
      selFooterIso.appendChild(domEl('option', { value: normIso }, `${normIso} (Custom Gate 1)`));
    }
    state.isotope = normIso;
    selFooterIso.value = normIso || '';
    if (customAInput && activeZ > 0) {
      const parsed = normIso ? parseWorkshopIsotope(normIso) : null;
      if (document.activeElement !== customAInput) {
        customAInput.value = parsed && parsed.Z === activeZ ? String(parsed.A) : '';
      }
    }

    // Populate Material Polytope select (Auto + Known Ice9 Polymorphs + All Ice9 What-If)
    const polyInfo = listPolytopeOptionsForMaterial(state.material, state.isotope);
    selFooterPoly.replaceChildren();
    const defStructId = polyInfo.suggestedStructureId || 'fcc-A1';
    selFooterPoly.appendChild(domEl('option', { value: '' }, `Auto / Default (${defStructId})`));
    if (polyInfo.knownPolymorphs.length > 0) {
      const grpKnown = domEl('optgroup', { label: `Known Polymorphs (${polyInfo.materialKey})` });
      for (const p of polyInfo.knownPolymorphs) {
        grpKnown.appendChild(domEl('option', { value: p.id }, `${p.label} [${p.structure.spaceGroup.symbol}]`));
      }
      selFooterPoly.appendChild(grpKnown);
    }
    const grpAll = domEl('optgroup', { label: 'All Ice9 Crystal Polytopes (What-If)' });
    for (const p of polyInfo.whatIfPolytopes) {
      grpAll.appendChild(domEl('option', { value: p.id }, `${p.label} [${p.structure.spaceGroup.symbol}]`));
    }
    selFooterPoly.appendChild(grpAll);
    const normPoly = normalizeWorkshopPolytopeId(state.polytopeId);
    state.polytopeId = normPoly;
    selFooterPoly.value = normPoly || '';

    // Resolve full Gate 1-2 physical properties & render Wulff Polytope wireframe
    const resolved = resolveWorkshopMaterial(state.material, state.isotope, state.polytopeId);
    const visualPolyId = state.polytopeId || defStructId;
    const swatchCss = deriveMaterialPbrSwatchCss(state.material, state.isotope, state.polytopeId);
    selSwatchEl.style.background = swatchCss;
    selTitleEl.textContent = resolved.name;
    const structObj = getSharedIce9RootNode().getStructure(visualPolyId);
    selSubEl.textContent = structObj
      ? `${structObj.crystalSystem} · ${structObj.spaceGroup.symbol} · ${structObj.bondingTopology}`
      : '';
    // Ensure crisp Wulff wireframe contrast in both Dark Lab and Paper Light themes
    const isLight = typeof document !== 'undefined' && (
      document.documentElement.getAttribute('data-ulg-theme') === 'paper-light'
      || document.documentElement.getAttribute('data-ulg-theme') === 'paper'
      || document.documentElement.getAttribute('data-ulg-theme-mode') === 'light'
    );
    const wireStroke = isLight ? '#0c7a57' : '#56f0b8';
    renderWulffPolytopeSvg(wulffSvg, visualPolyId, wireStroke);

    metricsRow.replaceChildren();
    const kInfFast = (resolved.nuclear?.macroSigA1 > 1e-6)
      ? (resolved.nuclear.nuFiss * resolved.nuclear.macroSigF1) / resolved.nuclear.macroSigA1
      : 0;
    const pills = [
      `ρ ${Math.round(resolved.rhoSolid)} kg/m³`,
      `Tm/Tb ${Math.round(resolved.meltTempK)}/${Math.round(resolved.boilTempK)} K`,
      `σ ${fmtCompactSi(resolved.sigmaSPerM, 'S/m')}`,
      `K ${fmtCompactSi(resolved.bulkModulusPa, 'Pa')}`,
      resolved.transmission > 0.05 ? `IOR ${resolved.ior.toFixed(2)} · Transp` : `Metallic ${Math.round(resolved.metallic * 100)}%`,
      `μ ${resolved.frictionMu.toFixed(3)}`
    ];
    if (kInfFast > 0.05) pills.push(`Fast k∞ ${kInfFast.toFixed(2)}`);
    else if (resolved.mSatT > 0.05) pills.push(`Br ${resolved.mSatT.toFixed(2)} T`);
    else if (resolved.tcScK > 1) pills.push(`Tc ${resolved.tcScK.toFixed(1)} K`);

    const thermoPhases = polyInfo.thermodynamicPolytopes?.phases || [];
    if (thermoPhases.length > 0) {
      pills.push(`Atlas: ${thermoPhases.map((p) => p.phase).join('/')}`);
    }
    for (const txt of pills) {
      metricsRow.appendChild(domEl('span', { className: 'ulg-mps-metric-pill' }, txt));
    }
  }

  function getSelection() {
    const resolved = resolveWorkshopMaterial(state.material, state.isotope, state.polytopeId);
    const polyInfo = listPolytopeOptionsForMaterial(state.material, state.isotope);
    const compMeta = state.kind === 'compound'
      ? listAllCatalogCompounds().find((c) => c.key === state.material)
      : null;
    return {
      schema: ULG_MATERIAL_POLYTOPE_SELECTOR_SCHEMA,
      kind: state.kind,
      material: state.material,
      formula: compMeta?.formula || state.material,
      isotope: state.isotope,
      polytopeId: state.polytopeId,
      effectivePolytopeId: state.polytopeId || polyInfo.suggestedStructureId || 'fcc-A1',
      resolvedMaterial: resolved
    };
  }

  function emitSelection(action = 'select', overrideSel = null) {
    if (overrideSel) normalizeSelectionInput(overrideSel);
    const sel = { ...getSelection(), action };
    if (typeof onSelect === 'function') onSelect(sel);
    if (mode === 'modal') close();
    return sel;
  }

  function open(nextSel = null, { tab = null, actionMode = null } = {}) {
    if (disposed) return;
    if (nextSel) normalizeSelectionInput(nextSel);
    if (actionMode && actionModeSelect) actionModeSelect.value = actionMode;
    if (tab) setTab(tab);
    else setTab(state.kind === 'compound' ? 'compounds' : 'elements');
    syncSelectionUi();
    applyElementFilters();
    if (mode === 'modal') {
      rootEl.classList.add('open');
      if (activeTab === 'elements') ptSearchInput.focus();
      else compSearchInput.focus();
    }
  }

  function close() {
    if (mode === 'modal') {
      rootEl.classList.remove('open');
      if (typeof onClose === 'function') onClose();
    }
  }

  function isOpen() {
    return mode === 'modal' ? rootEl.classList.contains('open') : true;
  }

  // ---- Wire Events ----
  tabBtnElements.addEventListener('click', () => setTab('elements'));
  tabBtnCompounds.addEventListener('click', () => setTab('compounds'));
  ptSearchInput.addEventListener('input', applyElementFilters);
  compSearchInput.addEventListener('input', renderCompoundGrid);

  btnToggleCreator.addEventListener('click', () => {
    creatorOpen = !creatorOpen;
    creatorEl.classList.toggle('hidden', !creatorOpen);
    if (creatorOpen) {
      inpNewFormula.focus();
      updateCreatorPreview();
    }
  });
  btnCloseCreator.addEventListener('click', () => {
    creatorOpen = false;
    creatorEl.classList.add('hidden');
  });

  inpNewFormula.addEventListener('input', updateCreatorPreview);
  inpNewName.addEventListener('input', updateCreatorPreview);
  selNewCat.addEventListener('change', updateCreatorPreview);
  selNewIso.addEventListener('change', updateCreatorPreview);
  selNewPoly.addEventListener('change', updateCreatorPreview);

  btnSaveNewComp.addEventListener('click', () => {
    const added = addCustomCompoundToCatalog({
      formula: inpNewFormula.value.trim(),
      name: inpNewName.value.trim(),
      category: selNewCat.value || 'custom',
      defaultIsotope: selNewIso.value || null,
      defaultPolytopeId: selNewPoly.value || null
    });
    if (!added.ok || !added.entry) {
      creatorPreview.classList.add('err');
      creatorPreviewTxt.textContent = added.error || 'Could not add compound.';
      return;
    }
    state.kind = 'compound';
    state.material = added.entry.key;
    state.isotope = added.entry.defaultIsotope || null;
    state.polytopeId = added.entry.defaultPolytopeId || null;
    inpNewFormula.value = '';
    inpNewName.value = '';
    selNewIso.value = '';
    selNewPoly.value = '';
    creatorOpen = false;
    creatorEl.classList.add('hidden');
    activeCompCategory = 'all';
    for (const b of compCatChips.querySelectorAll('button')) {
      b.classList.toggle('active', b.dataset.compCat === 'all');
    }
    syncSelectionUi();
    renderCompoundGrid();
  });

  selFooterIso.addEventListener('change', () => {
    state.isotope = selFooterIso.value || null;
    syncSelectionUi();
  });
  selFooterPoly.addEventListener('change', () => {
    state.polytopeId = selFooterPoly.value || null;
    syncSelectionUi();
  });
  if (customAInput) {
    customAInput.addEventListener('change', () => {
      const activeZ = state.kind === 'element' ? (zForSymbol(state.material) || 0) : 0;
      const raw = customAInput.value.trim();
      if (!raw || activeZ <= 0) {
        state.isotope = null;
      } else {
        const aVal = Math.trunc(Number(raw));
        state.isotope = normalizeWorkshopIsotopeForMaterial(state.material, { Z: activeZ, A: aVal });
      }
      syncSelectionUi();
    });
  }

  btnApply.addEventListener('click', () => emitSelection('select'));
  if (btnSpawnPoly) {
    btnSpawnPoly.addEventListener('click', () => emitSelection('spawn-polytope'));
  }
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (mode === 'modal') {
    rootEl.addEventListener('click', (ev) => {
      if (ev.target === rootEl) close();
    });
  }

  const onKeyDown = (ev) => {
    if (ev.key === 'Escape' && mode === 'modal' && isOpen()) {
      ev.stopPropagation();
      close();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  const unsubscribeCatalog = subscribeMaterialCatalogChanges(() => {
    if (!disposed && activeTab === 'compounds') renderCompoundGrid();
  });

  mountTarget.appendChild(rootEl);
  syncSelectionUi();
  renderCompoundGrid();

  return Object.freeze({
    schema: ULG_MATERIAL_POLYTOPE_SELECTOR_SCHEMA,
    element: rootEl,
    open,
    close,
    isOpen,
    setTab,
    setSelection(sel) {
      normalizeSelectionInput(sel);
      syncSelectionUi();
      if (activeTab === 'compounds') renderCompoundGrid();
    },
    getSelection,
    refreshCatalog() {
      renderCompoundGrid();
      syncSelectionUi();
    },
    destroy() {
      disposed = true;
      document.removeEventListener('keydown', onKeyDown);
      unsubscribeCatalog();
      rootEl.remove();
    }
  });
}

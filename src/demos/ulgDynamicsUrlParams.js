// Pure URL Query-Parameter Persistence for ULG Material Dynamics Toychest
// (`src/demos/ulgDynamicsUrlParams.js`).
//
// Encodes/decodes every interactive control setting into concise, shareable
// URL search params while:
//   1. Emitting only overrides relative to the active preset defaults (clean URLs)
//   2. Preserving all unrelated params (`theme`, `embedded`, `crt`, `cap*`, etc.)
//   3. Strictly validating and clamping every numeric/enum/boolean parameter!

import {
  CONTACT_SOLVER_MODES,
  normalizeContactSolverMode
} from '../runtime/sph/ppfContactSolverGpu.js';

export const DYNAMICS_DEFAULT_SEED = 20284884;

const VALID_SHAPES = new Set(['Mix', 'Box', 'Cylinder', 'Sphere', 'Tetris', 'Gear', 'Torus', 'Crucible', 'Arch', 'GripperJaw', 'CustomObj']);
const VALID_MAT_MODES = new Set(['preset-mix', 'selected-only']);

export const DYNAMICS_OWNED_URL_KEYS = Object.freeze([
  'preset',
  'count',
  'res',
  'shape',
  'matMode',
  'mat',
  'mats',
  'source',
  'view',
  'solver',
  'ppfIter',
  'ppfGap',
  'light',
  'bath',
  'bathDepth',
  'bathThermo',
  'bathChem',
  'floorT',
  'ceilT',
  'sphereT',
  'sphereR',
  'osc',
  'grav',
  'therm',
  'frac',
  'rxn',
  'paused',
  'seed'
]);

const SUBSCRIPT_DIGITS = Object.freeze({
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
});

function normalizeMaterialToken(raw) {
  return String(raw || '').replace(/[₀-₉]/g, (ch) => SUBSCRIPT_DIGITS[ch] || ch).trim();
}

function clampNum(raw, lo, hi, fallback) {
  let n = NaN;
  if (typeof raw === 'number') {
    n = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    n = Number(trimmed);
  } else {
    return fallback;
  }
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function clampInt(raw, lo, hi, fallback) {
  const n = clampNum(raw, lo, hi, fallback);
  return Math.trunc(Math.round(n));
}

function parseBool(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  const s = String(raw).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true;
  if (s === '0' || s === 'false' || s === 'no' || s === 'off') return false;
  return fallback;
}

function approxEq(a, b, eps = 1e-3) {
  return Math.abs(Number(a) - Number(b)) <= eps;
}

function fmtCompact(v, digits = 2) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return Number(n.toFixed(digits)).toString();
}

/**
 * Compute canonical baseline defaults for a given preset object.
 */
export function buildPresetBaselineParams(preset, { maxBodyCount = 3200, isMobile = false } = {}) {
  return {
    presetId: preset.id,
    objectCount: Math.min(maxBodyCount, preset.objectCount),
    resolution: isMobile ? 1 : preset.resolution,
    spawnShape: preset.shape,
    selectedMaterial: preset.materials?.[0] || 'H2O',
    customMaterials: [],
    sourceLabel: '',
    spawnMaterialMode: 'preset-mix',
    renderMode: 0,
    contactSolver: normalizeContactSolverMode(preset.contactSolver, CONTACT_SOLVER_MODES.PPF),
    ppfIterations: clampInt(preset.ppfIterations, 1, 24, 8),
    ppfBarrierGap: clampNum(preset.ppfBarrierGap, 0.004, 0.08, 0.016),
    mainLight: true,
    waterBath: Boolean(preset.initialFluidPool),
    waterBathLayers: isMobile ? Math.min(8, preset.poolLayers || 8) : (preset.poolLayers || 8),
    waterBathThermal: Boolean(preset.waterBathThermal),
    waterBathChemical: Boolean(preset.waterBathChemical),
    floorTempK: preset.floorTempK,
    ceilingTempK: Number.isFinite(Number(preset.ceilingTempK)) ? Number(preset.ceilingTempK) : 180,
    sphereTempK: preset.sphereTempK,
    sphereRadius: preset.sphereRadius,
    oscillate: Boolean(preset.oscillate),
    gravityY: preset.gravityY,
    thermalGain: preset.thermalGain,
    fractureGain: preset.fractureGain,
    reactionGain: Number(preset.reactionGain) || 0.0,
    paused: false,
    seed: DYNAMICS_DEFAULT_SEED
  };
}

/**
 * Parse URL query parameters onto a preset baseline with strict range clamping.
 */
export function parseDynamicsUrlParams(
  search,
  baseline,
  { maxBodyCount = 3200, resolveMaterialKey = null } = {}
) {
  const sp = search instanceof URLSearchParams
    ? search
    : new URLSearchParams(typeof search === 'string' ? search : '');
  const out = { ...baseline };

  if (sp.has('count')) out.objectCount = clampInt(sp.get('count'), 8, maxBodyCount, out.objectCount);
  if (sp.has('res')) out.resolution = clampInt(sp.get('res'), 1, 3, out.resolution);
  if (sp.has('shape')) {
    const sh = String(sp.get('shape') || '').trim();
    if (VALID_SHAPES.has(sh)) out.spawnShape = sh;
  }
  if (sp.has('matMode')) {
    const mm = String(sp.get('matMode') || '').trim();
    if (VALID_MAT_MODES.has(mm)) out.spawnMaterialMode = mm;
  }
  if (sp.has('mats')) {
    const rawList = String(sp.get('mats') || '')
      .split(',')
      .map((tok) => normalizeMaterialToken(tok))
      .filter((tok) => tok && /^[A-Za-z0-9()[\]+-]+$/.test(tok))
      .slice(0, 8);
    const resolvedList = [];
    for (const tok of rawList) {
      const k = typeof resolveMaterialKey === 'function' ? resolveMaterialKey(tok) : tok;
      if (k && !resolvedList.includes(k)) resolvedList.push(k);
    }
    if (resolvedList.length > 0) {
      out.customMaterials = resolvedList;
      if (!sp.has('mat')) out.selectedMaterial = resolvedList[0];
    }
  }
  if (sp.has('source')) {
    out.sourceLabel = String(sp.get('source') || '').trim().slice(0, 64);
  }
  if (sp.has('mat') || sp.has('formula')) {
    const rawMat = normalizeMaterialToken(sp.get('mat') || sp.get('formula'));
    if (rawMat) {
      out.selectedMaterial = typeof resolveMaterialKey === 'function'
        ? (resolveMaterialKey(rawMat) || out.selectedMaterial)
        : rawMat;
      if (!out.customMaterials?.length && sp.has('formula')) {
        out.customMaterials = [out.selectedMaterial];
        if (!sp.has('matMode')) out.spawnMaterialMode = 'selected-only';
      }
    }
  }
  if (sp.has('view')) out.renderMode = clampInt(sp.get('view'), 0, 3, out.renderMode);
  if (sp.has('solver')) {
    out.contactSolver = normalizeContactSolverMode(sp.get('solver'), out.contactSolver);
  }
  if (sp.has('ppfIter')) out.ppfIterations = clampInt(sp.get('ppfIter'), 1, 24, out.ppfIterations);
  if (sp.has('ppfGap')) out.ppfBarrierGap = clampNum(sp.get('ppfGap'), 0.004, 0.08, out.ppfBarrierGap);
  if (sp.has('light')) out.mainLight = parseBool(sp.get('light'), out.mainLight);
  if (sp.has('bath')) out.waterBath = parseBool(sp.get('bath'), out.waterBath);
  if (sp.has('bathDepth')) out.waterBathLayers = clampInt(sp.get('bathDepth'), 3, 24, out.waterBathLayers);
  if (sp.has('bathThermo')) out.waterBathThermal = parseBool(sp.get('bathThermo'), out.waterBathThermal);
  if (sp.has('bathChem')) out.waterBathChemical = parseBool(sp.get('bathChem'), out.waterBathChemical);
  if (!sp.has('bath') && (out.waterBathThermal || out.waterBathChemical)) out.waterBath = true;
  if (sp.has('floorT')) out.floorTempK = clampNum(sp.get('floorT'), 100, 2200, out.floorTempK);
  if (sp.has('ceilT')) out.ceilingTempK = clampNum(sp.get('ceilT'), 80, 1200, out.ceilingTempK);
  if (sp.has('sphereT')) out.sphereTempK = clampNum(sp.get('sphereT'), 80, 2400, out.sphereTempK);
  if (sp.has('sphereR')) out.sphereRadius = clampNum(sp.get('sphereR'), 0, 4.5, out.sphereRadius);
  if (sp.has('osc')) out.oscillate = parseBool(sp.get('osc'), out.oscillate);
  if (sp.has('grav')) out.gravityY = clampNum(sp.get('grav'), -24, 6, out.gravityY);
  if (sp.has('therm')) out.thermalGain = clampNum(sp.get('therm'), 1, 120, out.thermalGain);
  if (sp.has('frac')) out.fractureGain = clampNum(sp.get('frac'), 0, 4, out.fractureGain);
  if (sp.has('rxn')) out.reactionGain = clampNum(sp.get('rxn'), 0, 3, out.reactionGain);
  if (sp.has('paused')) out.paused = parseBool(sp.get('paused'), out.paused);
  if (sp.has('seed')) {
    const s = Number(sp.get('seed'));
    if (Number.isFinite(s) && s >= 0) out.seed = (Math.trunc(s) >>> 0);
  }

  return out;
}

/**
 * Serialize active Dynamics control settings into a clean URLSearchParams string,
 * preserving all unrelated params (`theme`, `embedded`, `crt`, etc.) and emitting
 * only overrides relative to `baseline` (plus `preset`).
 */
export function serializeDynamicsUrlParams(params, baseline, existingSearch = '') {
  const sp = new URLSearchParams(typeof existingSearch === 'string' ? existingSearch : '');
  for (const key of DYNAMICS_OWNED_URL_KEYS) sp.delete(key);

  sp.set('preset', String(params.presetId || baseline.presetId || 'toychest-mix'));

  if (Math.trunc(params.objectCount) !== Math.trunc(baseline.objectCount)) {
    sp.set('count', String(Math.trunc(params.objectCount)));
  }
  if (Math.trunc(params.resolution) !== Math.trunc(baseline.resolution)) {
    sp.set('res', String(Math.trunc(params.resolution)));
  }
  if (params.spawnShape !== baseline.spawnShape) {
    sp.set('shape', String(params.spawnShape));
  }
  if (params.spawnMaterialMode !== baseline.spawnMaterialMode) {
    sp.set('matMode', String(params.spawnMaterialMode));
  }
  if (Array.isArray(params.customMaterials) && params.customMaterials.length > 0) {
    sp.set('mats', params.customMaterials.join(','));
  }
  if (params.sourceLabel) {
    sp.set('source', String(params.sourceLabel).slice(0, 64));
  }
  if (String(params.selectedMaterial || '').toLowerCase() !== String(baseline.selectedMaterial || '').toLowerCase()) {
    sp.set('mat', String(params.selectedMaterial));
  }
  if (Math.trunc(params.renderMode) !== Math.trunc(baseline.renderMode)) {
    sp.set('view', String(Math.trunc(params.renderMode)));
  }
  const baseSolver = normalizeContactSolverMode(baseline.contactSolver, CONTACT_SOLVER_MODES.PPF);
  const normSolver = normalizeContactSolverMode(params.contactSolver, baseSolver);
  if (normSolver !== baseSolver) {
    sp.set('solver', normSolver);
  }
  const serIter = clampInt(params.ppfIterations, 1, 24, clampInt(baseline.ppfIterations, 1, 24, 8));
  const baseIter = clampInt(baseline.ppfIterations, 1, 24, 8);
  if (serIter !== baseIter) {
    sp.set('ppfIter', String(serIter));
  }
  const serGap = clampNum(params.ppfBarrierGap, 0.004, 0.08, clampNum(baseline.ppfBarrierGap, 0.004, 0.08, 0.016));
  const baseGap = clampNum(baseline.ppfBarrierGap, 0.004, 0.08, 0.016);
  if (!approxEq(serGap, baseGap, 0.0005)) {
    sp.set('ppfGap', fmtCompact(serGap, 3));
  }
  if (Boolean(params.mainLight) !== Boolean(baseline.mainLight)) {
    sp.set('light', params.mainLight ? '1' : '0');
  }
  if (Boolean(params.waterBath) !== Boolean(baseline.waterBath)) {
    sp.set('bath', params.waterBath ? '1' : '0');
  }
  if (params.waterBath && Math.trunc(params.waterBathLayers) !== Math.trunc(baseline.waterBathLayers)) {
    sp.set('bathDepth', String(Math.trunc(params.waterBathLayers)));
  }
  if (Boolean(params.waterBathThermal) !== Boolean(baseline.waterBathThermal)) {
    sp.set('bathThermo', params.waterBathThermal ? '1' : '0');
  }
  if (Boolean(params.waterBathChemical) !== Boolean(baseline.waterBathChemical)) {
    sp.set('bathChem', params.waterBathChemical ? '1' : '0');
  }
  if (!approxEq(params.floorTempK, baseline.floorTempK, 0.5)) {
    sp.set('floorT', fmtCompact(params.floorTempK, 0));
  }
  if (!approxEq(params.ceilingTempK, baseline.ceilingTempK, 0.5)) {
    sp.set('ceilT', fmtCompact(params.ceilingTempK, 0));
  }
  if (!approxEq(params.sphereTempK, baseline.sphereTempK, 0.5)) {
    sp.set('sphereT', fmtCompact(params.sphereTempK, 0));
  }
  if (!approxEq(params.sphereRadius, baseline.sphereRadius, 0.02)) {
    sp.set('sphereR', fmtCompact(params.sphereRadius, 2));
  }
  if (Boolean(params.oscillate) !== Boolean(baseline.oscillate)) {
    sp.set('osc', params.oscillate ? '1' : '0');
  }
  if (!approxEq(params.gravityY, baseline.gravityY, 0.05)) {
    sp.set('grav', fmtCompact(params.gravityY, 2));
  }
  if (!approxEq(params.thermalGain, baseline.thermalGain, 0.2)) {
    sp.set('therm', fmtCompact(params.thermalGain, 1));
  }
  if (!approxEq(params.fractureGain, baseline.fractureGain, 0.02)) {
    sp.set('frac', fmtCompact(params.fractureGain, 2));
  }
  if (!approxEq(params.reactionGain, baseline.reactionGain, 0.02)) {
    sp.set('rxn', fmtCompact(params.reactionGain, 2));
  }
  if (Boolean(params.paused)) {
    sp.set('paused', '1');
  }
  if ((params.seed >>> 0) !== (baseline.seed >>> 0)) {
    sp.set('seed', String(params.seed >>> 0));
  }

  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

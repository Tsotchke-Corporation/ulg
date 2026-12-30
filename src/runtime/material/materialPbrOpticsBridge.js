// Canonical ULG Material-Physics -> PBR Optical Bridge
// (`src/runtime/material/materialPbrOpticsBridge.js`).
//
// Translates ULG's derived first-principles material physics layer:
//   - Gate 1/2 `bundle.electromagnetic` (complex n(lambda), k(lambda), reflectance R(lambda),
//     opticalSrgb, bandGapEv, dcConductivitySPerM)
//   - `conductor-optical-constants.json` (complex (n, k) at RGB 650/550/450 nm)
//   - `elements.json` (`opticalPbr`: baseColorSrgb, metalness, roughness, ior)
// into energy-conserving Cook-Torrance GGX + Complex Fresnel PBR uniforms consumed
// identically by MLS-MPM Studio, Elements Lab, Universes, Organic Lab, and Bio Lab!

import elementsBank from '../../../data/material-properties/elements.json' with { type: 'json' };
import foundationAtlasBank from '../../../data/material-properties/foundation-polytope-atlas.json' with { type: 'json' };
import {
  interpolateConductorOpticalConstants,
  normalIncidenceReflectanceFromComplexIndex
} from './conductorOpticalConstants.js';
import {
  extractAtomDescriptorsForBulk,
  isAmbientMetalForZ,
  resolveSolidMetallicState
} from '../electronicStructure/periodicBulkDftWebGpu.js';
import { ATOMIC_MASS_U } from '../electronicStructure/periodicTable.js';
import { BOHR_TO_M } from '../electronicStructure/uniformElectronGas.js';
import {
  computeConductionElectronCount,
  deriveMetallicTransportAndScClosure
} from './electromagneticClosureWebGpu.js';
import { describeChemicalFormula, describeIsotopologueFormula } from '../chemistry/formula.js';
import { mullikenElectronegativity } from '../electronicStructure/periodicTable.js';
import { ICE9_BONDING_TOPOLOGIES } from './ice9CrystalCompendium.js';

export const ULG_MATERIAL_PBR_OPTICS_SCHEMA = 'ulg.material-pbr-optics.v1';

// Visible RGB center photon energies: R = 650 nm (1.907 eV), G = 550 nm (2.254 eV), B = 450 nm (2.755 eV)
const RGB_WAVELENGTHS_NM = Object.freeze([650, 550, 450]);
const RGB_ENERGIES_EV = Object.freeze([1239.84193 / 650, 1239.84193 / 550, 1239.84193 / 450]);
const NOBLE_GAS_Z = new Set([2, 10, 18, 36, 54, 86, 118]);

const ELEMENTS_BY_Z = new Map();
const ELEMENTS_BY_SYMBOL = new Map();
for (const rec of (elementsBank?.records || [])) {
  const z = Math.trunc(Number(rec?.atomicNumber));
  if (z >= 1 && z <= 118) {
    ELEMENTS_BY_Z.set(z, rec);
    if (rec.symbol) ELEMENTS_BY_SYMBOL.set(String(rec.symbol).toLowerCase(), rec);
  }
}

const ATLAS_ELEMENTS_BY_Z = new Map();
for (const rec of (foundationAtlasBank?.elements || [])) {
  const z = Math.trunc(Number(rec?.atomicNumber));
  if (z >= 1 && z <= 118) {
    ATLAS_ELEMENTS_BY_Z.set(z, rec);
  }
}

const ATLAS_COMPOUNDS_BY_KEY = new Map();
for (const rec of (foundationAtlasBank?.compounds || [])) {
  if (rec?.formula) ATLAS_COMPOUNDS_BY_KEY.set(String(rec.formula).trim().toLowerCase(), rec);
  if (rec?.materialKey) ATLAS_COMPOUNDS_BY_KEY.set(String(rec.materialKey).trim().toLowerCase(), rec);
}

// Physical liquid/condensed-solvent refractive indices (589/550 nm) for planetary hydrospheres & xenobiology media
const SOLVENT_IOR_TABLE = Object.freeze({
  h2o: 1.333,
  water: 1.333,
  ch4: 1.29,
  methane: 1.29,
  'ch4-c2h6': 1.305,
  nh3: 1.325,
  ammonia: 1.325,
  'nh3-h2o': 1.33,
  h2so4: 1.43,
  sulfuric: 1.43,
  'h2so4-acid': 1.43,
  co2: 1.19,
  'supercritical-co2': 1.19,
  n2: 1.205,
  nitrogen: 1.205,
  hf: 1.16,
  formamide: 1.447,
  hcn: 1.267,
  silicate: 1.62,
  magma: 1.62
});

export function resolveSolventIor(solvent = 'H2O') {
  const key = String(solvent || 'H2O').trim().toLowerCase();
  if (Number.isFinite(SOLVENT_IOR_TABLE[key])) return SOLVENT_IOR_TABLE[key];
  const comp = ATLAS_COMPOUNDS_BY_KEY.get(key);
  const atlasN = Number(comp?.electromagnetic?.refractiveIndex550Nm);
  if (Number.isFinite(atlasN) && atlasN >= 1.05 && atlasN <= 3.5) return atlasN;
  if (key.includes('methane') || key.includes('ch4')) return 1.29;
  if (key.includes('ammonia') || key.includes('nh3')) return 1.325;
  if (key.includes('sulfuric') || key.includes('h2so4')) return 1.43;
  if (key.includes('co2')) return 1.19;
  return 1.333;
}

/**
 * Resolve ULG Gate 2 foundation-polytope-atlas optical closure (band gap,
 * 550 nm refractive index, and sRGB reflectance) for a compound formula or key.
 */
export function resolveAtlasCompoundOpticalClosure(formulaOrKey) {
  if (typeof formulaOrKey !== 'string') return null;
  const rawLower = formulaOrKey.trim().toLowerCase();
  const normalized = normalizePbrFormulaToken(formulaOrKey).toLowerCase();
  const rec = (normalized ? ATLAS_COMPOUNDS_BY_KEY.get(normalized) : null)
    || (rawLower ? ATLAS_COMPOUNDS_BY_KEY.get(rawLower) : null)
    || null;
  if (!rec) return null;
  const bandGapEv = Number(rec?.electromagnetic?.bandGapEv);
  if (!Number.isFinite(bandGapEv) || bandGapEv < 0) return null;
  const rawN = Number(rec?.electromagnetic?.refractiveIndex550Nm);
  const refractiveIndex550Nm = (Number.isFinite(rawN) && rawN > 1.0 && rawN <= 3.5) ? rawN : null;
  const opticalSrgb = Array.isArray(rec?.electromagnetic?.opticalSrgb) && rec.electromagnetic.opticalSrgb.length === 3
    ? rec.electromagnetic.opticalSrgb.map((v) => clamp01(Number(v)))
    : null;
  return {
    formula: rec.formula || rec.materialKey || normalized || rawLower,
    materialKey: rec.materialKey || normalized || rawLower,
    bandGapEv,
    refractiveIndex550Nm,
    opticalSrgb,
    closureHash: rec.closureHash || null,
    accuracyTier: rec.accuracyTier || null
  };
}

/**
 * Estimate a compound's electronic band gap (eV) from Gate 1 periodic-table
 * atomic/solid work functions and elemental gaps when an interactive reaction
 * product is not yet cached in the Gate 2 compound atlas.
 * Pure metal-metal alloys close the gap (0 eV); metal-nonmetal / polar
 * compounds open a Phillips-Van Vechten charge-transfer gap from ΔΦ_WF.
 */
export function estimateCompoundBandGapEvFromGate1Atlas(atomCounts = {}) {
  if (!atomCounts || typeof atomCounts !== 'object') return null;
  const zList = Object.entries(atomCounts)
    .filter(([, count]) => Number(count) > 0)
    .map(([z]) => Math.trunc(Number(z)))
    .filter((z) => z >= 1 && z <= 118);
  if (zList.length === 0) return null;
  let allMetals = true;
  let minWf = Infinity;
  let maxWf = -Infinity;
  let maxElemGap = 0;
  for (const z of zList) {
    const rec = ATLAS_ELEMENTS_BY_Z.get(z);
    const isMetal = rec?.electromagnetic?.isMetal ?? isAmbientMetalForZ(z);
    if (!isMetal) allMetals = false;
    const wf = Number(rec?.electromagnetic?.workFunctionEv);
    if (Number.isFinite(wf) && wf > 0) {
      if (wf < minWf) minWf = wf;
      if (wf > maxWf) maxWf = wf;
    }
    const g = Number(rec?.electromagnetic?.bandGapEv);
    if (Number.isFinite(g) && g > maxElemGap) maxElemGap = g;
  }
  if (allMetals) return 0;
  const deltaWf = (Number.isFinite(minWf) && Number.isFinite(maxWf) && maxWf >= minWf)
    ? (maxWf - minWf)
    : 0;
  const baseGap = maxElemGap > 0 ? maxElemGap : 3.0;
  return clamp(baseGap + 1.8 * deltaWf, 0.2, 10.5);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

export function srgbChannelToLinear(c) {
  const x = clamp01(c);
  return x <= 0.04045 ? (x / 12.92) : Math.pow((x + 0.055) / 1.055, 2.4);
}

export function linearChannelToSrgb(c) {
  const x = clamp01(c);
  return x <= 0.0031308 ? (x * 12.92) : (1.055 * Math.pow(x, 1 / 2.4) - 0.055);
}

function interpolateSpectrumAtNm(wavelengthsNm, values, targetNm) {
  if (!Array.isArray(wavelengthsNm) || !Array.isArray(values) || wavelengthsNm.length === 0 || wavelengthsNm.length !== values.length) {
    return null;
  }
  if (targetNm <= wavelengthsNm[0]) return Number(values[0]);
  const last = wavelengthsNm.length - 1;
  if (targetNm >= wavelengthsNm[last]) return Number(values[last]);
  for (let i = 1; i <= last; i += 1) {
    const w0 = Number(wavelengthsNm[i - 1]);
    const w1 = Number(wavelengthsNm[i]);
    if (targetNm > w1 && i < last) continue;
    const t = Math.abs(w1 - w0) > 1e-6 ? (targetNm - w0) / (w1 - w0) : 0;
    return Number(values[i - 1]) + (Number(values[i]) - Number(values[i - 1])) * t;
  }
  return Number(values[last]);
}

function dielectricF0FromIor(ior) {
  const n = Math.max(1.0, Number(ior) || 1.45);
  const r = (n - 1) / (n + 1);
  return clamp(r * r, 0.015, 0.35);
}

function defaultRoughnessFor({ phase = 'solid', metallic = 0, surfaceFinish = null } = {}) {
  if (surfaceFinish === 'liquid' || phase === 'liquid') return metallic > 0.5 ? 0.08 : 0.06;
  if (surfaceFinish === 'crystal') return metallic > 0.5 ? 0.16 : 0.22;
  if (surfaceFinish === 'machined') return 0.24;
  if (surfaceFinish === 'ice') return 0.28;
  if (surfaceFinish === 'organic') return 0.42;
  if (surfaceFinish === 'regolith') return 0.84;
  if (surfaceFinish === 'rock') return 0.72;
  return metallic > 0.65 ? 0.20 : (metallic > 0.2 ? 0.32 : 0.40);
}

function inferKFromNormalReflectance(n, refl) {
  const r = clamp(Number(refl), 0.0, 0.994);
  const nv = clamp(Number(n), 0.05, 8.0);
  const num = r * (nv + 1) * (nv + 1) - (nv - 1) * (nv - 1);
  if (num <= 0) return 0;
  return clamp(Math.sqrt(num / Math.max(1e-4, 1 - r)), 0, 12.0);
}

/**
 * Derive physical Cook-Torrance GGX + Complex (n, k) Fresnel PBR optics directly
 * from a live Gate 1/2 derived material bundle (`bundle.electromagnetic` / `bundle.bulk`)
 * or ULG's persisted `foundation-polytope-atlas.json` Gate 1-2 electromagnetic closure.
 */
const PBR_SUBSCRIPT_MAP = Object.freeze({
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
});

function unwrapMatchingOuterPbrParens(tok) {
  let s = tok;
  while (s.length >= 2 && s[0] === '(' && s[s.length - 1] === ')') {
    let depth = 0;
    let wrapsAll = true;
    for (let i = 0; i < s.length - 1; i += 1) {
      if (s[i] === '(') depth += 1;
      else if (s[i] === ')') depth -= 1;
      if (depth === 0) {
        wrapsAll = false;
        break;
      }
    }
    if (!wrapsAll || depth !== 1) break;
    s = s.slice(1, -1).trim();
  }
  return s.trim();
}

const PBR_NUMERIC_LITERAL_RE = /^[+-]?(?:(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+)$/;

function parseValidAtomicZ(v) {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const z = Math.trunc(v);
    return (z >= 1 && z <= 118) ? z : 0;
  }
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d+$/.test(s)) {
      const z = Math.trunc(Number(s));
      return (z >= 1 && z <= 118) ? z : 0;
    }
  }
  return 0;
}

function normalizePbrFormulaToken(raw) {
  if (typeof raw !== 'string') return '';
  let ascii = raw.replace(/[₀-₉]/g, (ch) => PBR_SUBSCRIPT_MAP[ch] || ch).trim();
  if (!ascii) return '';
  while (/\(\s*\)/.test(ascii)) ascii = ascii.replace(/\(\s*\)/g, ' ');
  ascii = ascii.trim();
  if (!ascii) return '';
  const unwrapped = unwrapMatchingOuterPbrParens(ascii);
  if (!unwrapped) return '';
  const prePlus = unwrapMatchingOuterPbrParens(unwrapped.split(/[\s/·,]+/).find(Boolean) || '');
  if (!prePlus || PBR_NUMERIC_LITERAL_RE.test(prePlus)) return '';
  const firstToken = prePlus.split('+').find(Boolean) || '';
  const clean = unwrapMatchingOuterPbrParens(firstToken);
  return (!clean || PBR_NUMERIC_LITERAL_RE.test(clean)) ? '' : clean;
}

function kubelkaMunkReflectance(ks) {
  const r = Math.max(0.0, ks);
  return clamp(1.0 + r - Math.sqrt(r * r + 2.0 * r), 0.015, 0.94);
}

/**
 * First-principles stoichiometric optical closure for uncataloged polyatomic compounds
 * (zero hardcoded material-name or color tables!).
 * Derives RGB complex index (n, k), optical gap E_g, Kubelka-Munk diffuse albedo, matte roughness,
 * and polycrystalline birefringent opacity strictly from:
 *   - C:H:O:Si stoichiometry, index of hydrogen deficiency (IHD), Huckel pi->pi* gap & lignin n->pi* tail
 *   - Open-shell 3d transition-metal (Fe, Mn, Cr, Cu, Co, Ni) ligand-field / O2-->Fe3+ charge transfer
 *   - Polycrystalline multi-cation grain-boundary scattering (vs #amorphous vitreous glasses)
 */
function deriveStoichiometricCompoundOptics(formulaRaw) {
  const raw = typeof formulaRaw === 'string' ? formulaRaw.trim() : '';
  if (!raw) return null;
  const isAmorphousTag = /#amorphous/i.test(raw);
  const cleanFormula = raw.split('#')[0].split('@')[0].trim();
  if (!cleanFormula) return null;
  let parsed = null;
  try {
    parsed = describeChemicalFormula(cleanFormula);
  } catch {
    return null;
  }
  if (!parsed || !Array.isArray(parsed.elements) || parsed.elementCount < 2) return null;

  const ac = parsed.atomCounts || {};
  const totalAtoms = parsed.elements.reduce((acc, el) => acc + (Number(el.count) || 0), 0);
  if (totalAtoms < 2) return null;

  const nC = Number(ac[6]) || 0;
  const nH = Number(ac[1]) || 0;
  const nO = Number(ac[8]) || 0;
  const nN = Number(ac[7]) || 0;
  const nSi = Number(ac[14]) || 0;
  const hasHalogen = [9, 17, 35, 53].some((hz) => (Number(ac[hz]) || 0) > 0);

  let zSum = 0;
  let chiMin = Infinity;
  let chiMax = -Infinity;
  for (const el of parsed.elements) {
    const cnt = Number(el.count) || 0;
    zSum += el.Z * cnt;
    const chi = Number(mullikenElectronegativity(el.Z));
    if (Number.isFinite(chi) && chi > 0) {
      if (chi < chiMin) chiMin = chi;
      if (chi > chiMax) chiMax = chi;
    }
  }
  const avgZ = zSum / totalAtoms;
  const deltaChi = Number.isFinite(chiMin) && Number.isFinite(chiMax) ? Math.max(0, chiMax - chiMin) : 1.0;

  // Branch 1: Organic C-H-(O-N-Si) macromolecular solids (conjugated bitumen/asphalt vs lignocellulose biopolymers)
  const isOrganic = totalAtoms >= 6 && nC >= 4 && nH >= 4 && ((nC + nH) / totalAtoms) >= 0.50;
  if (isOrganic) {
    const ihd = Math.max(0, (2 * nC + 2 + nN - nH) * 0.5);
    const unsatPerC = clamp(ihd / Math.max(1, nC), 0.0, 1.2);
    // Discount oxygen bound stoichiometrically to SiO2 mineral aggregate so asphalt+aggregate keeps aromatic optics!
    const nOOrg = Math.max(0, nO - 2 * nSi);
    const oToC = nOOrg / Math.max(1, nC);
    const siFrac = nSi / totalAtoms;
    const gapEv = clamp(7.2 / (1.0 + 7.2 * unsatPerC * unsatPerC) + 0.85 * clamp(oToC, 0.0, 1.2), 0.75, 7.5);
    const ior = clamp(1.46 + 0.16 * unsatPerC + 0.08 * siFrac, 1.44, 1.72);
    let ksRgb;
    if (oToC < 0.25) {
      // Conjugated sp2 aromatic bitumen / hydrocarbon (broadband pi->pi* absorption across visible RGB -> neutral charcoal)
      const piAbs = RGB_ENERGIES_EV.map((ev) => 1.85 + 2.4 * Math.exp((ev - gapEv) / 1.45) * clamp(unsatPerC, 0.2, 1.2));
      const aggDilute = 1.0 / (1.0 + 3.2 * siFrac);
      ksRgb = piAbs.map((v) => clamp(v * aggDilute, 0.25, 14.0));
    } else {
      // Oxygenated lignocellulose / phenolic biopolymer (blue-biased n->pi* chromophore Urbach tail)
      const fLignin = clamp((unsatPerC - 0.22) * (1.2 - 0.65 * clamp(oToC, 0.0, 1.2)) * 3.8, 0.0, 1.4);
      const cellBase = 0.24 + 0.18 * clamp(1.0 - oToC, 0.0, 0.6);
      const tailW = [0.22, 0.88, 2.85];
      ksRgb = tailW.map((w) => clamp(cellBase + fLignin * w, 0.12, 8.0));
    }
    const rLin = ksRgb.map(kubelkaMunkReflectance);
    const kRgb = ksRgb.map((ks) => clamp(0.015 + 0.045 * Math.sqrt(ks), 0.0, 0.55));
    return {
      source: 'gate1-stoichiometric-compound-optics',
      nRgb: [ior, ior, ior],
      kRgb,
      srgb: rLin.map(linearChannelToSrgb),
      gapEv,
      roughness: clamp(0.74 + 0.14 * unsatPerC + 0.06 * siFrac, 0.68, 0.92),
      transmission: 0.0,
      opticallyIsotropic: false
    };
  }

  // Branch 2: Inorganic polyatomic silicate/carbonate minerals & ceramics (excludes cubic oxynitride spinels like AlON!)
  const nC_inorg = Number(ac[6]) || 0;
  const isPolyOxideCeramic = parsed.elementCount >= 3 && nO > 0 && (nSi > 0 || nC_inorg > 0) && !hasHalogen && !isAmorphousTag;
  if (!isPolyOxideCeramic) return null;

  const gapEv = clamp(1.5 + 2.4 * deltaChi, 2.2, 9.0);
  const ior = clamp(Math.sqrt(1.0 + Math.pow(13.6 / (gapEv + 3.47), 2)), 1.42, 2.45);
  const fFe = (Number(ac[26]) || 0) / totalAtoms;
  const fMn = (Number(ac[25]) || 0) / totalAtoms;
  const fCr = (Number(ac[24]) || 0) / totalAtoms;
  const fCu = (Number(ac[29]) || 0) / totalAtoms;
  const fCo = (Number(ac[27]) || 0) / totalAtoms;
  const fNi = (Number(ac[28]) || 0) / totalAtoms;
  const fMg = (Number(ac[12]) || 0) / totalAtoms;
  const fCa = (Number(ac[20]) || 0) / totalAtoms;
  const fAl = (Number(ac[13]) || 0) / totalAtoms;
  const fK = (Number(ac[19]) || 0) / totalAtoms;

  // Baseline polycrystalline grain-boundary defect absorption (cool limestone/concrete vs warm feldspar granite)
  const ksBase = 0.24 + 0.34 * clamp((avgZ - 9.0) / 14.0, 0.0, 1.0) + 0.22 * fCa - 0.14 * clamp(fK * 4.0, 0.0, 1.0);
  const ksRgb = [
    ksBase + (fK > 0.03 ? -0.04 : 0.0),
    ksBase + (fK > 0.03 ? 0.01 : 0.0),
    ksBase + (fK > 0.03 ? 0.06 : 0.02)
  ];

  // Open-shell 3d ligand-field & O2- -> M charge-transfer absorption scaled continuously by atomic fraction!
  if (fFe > 0.0) {
    if (fMg > 0.04) {
      // Mafic octahedral Fe2+ crystal-field t2g->eg broadband absorption (basalt / olivine / pyroxene)
      const w = fFe * 28.0;
      ksRgb[0] += w * 1.02;
      ksRgb[1] += w * 1.08;
      ksRgb[2] += w * 1.16;
    } else {
      // Oxidized Fe3+ O2- -> Fe3+ charge-transfer edge absorbing blue/green strongly (fired clay brick / iron silicate)
      const w = fFe * 46.0;
      ksRgb[0] += w * 0.08;
      ksRgb[1] += w * 0.98;
      ksRgb[2] += w * 1.85;
    }
  }
  if (fMn > 0.0) {
    const w = fMn * 20.0;
    ksRgb[0] += w * 0.55; ksRgb[1] += w * 0.90; ksRgb[2] += w * 0.85;
  }
  if (fCr > 0.0) {
    const w = fCr * 22.0;
    ksRgb[0] += w * 0.85; ksRgb[1] += w * 0.20; ksRgb[2] += w * 0.95;
  }
  if (fCu > 0.0) {
    const w = fCu * 20.0;
    ksRgb[0] += w * 1.10; ksRgb[1] += w * 0.35; ksRgb[2] += w * 0.15;
  }
  if (fCo > 0.0) {
    const w = fCo * 22.0;
    ksRgb[0] += w * 1.15; ksRgb[1] += w * 0.85; ksRgb[2] += w * 0.12;
  }
  if (fNi > 0.0) {
    const w = fNi * 18.0;
    ksRgb[0] += w * 0.65; ksRgb[1] += w * 0.30; ksRgb[2] += w * 0.55;
  }

  const rLin = ksRgb.map((v) => kubelkaMunkReflectance(clamp(v, 0.04, 14.0)));
  const kRgb = ksRgb.map((ks) => clamp(0.004 + 0.018 * Math.sqrt(Math.max(0, ks)), 0.0, 0.25));
  const roughCeramic = clamp(0.76 + 0.08 * clamp(fFe * 6.0 + fCa * 0.8 + fAl * 0.6, 0.0, 1.2), 0.74, 0.88);
  return {
    source: 'gate1-stoichiometric-compound-optics',
    nRgb: [ior, ior, ior],
    kRgb,
    srgb: rLin.map(linearChannelToSrgb),
    gapEv,
    roughness: roughCeramic,
    transmission: 0.0,
    opticallyIsotropic: false
  };
}

export function derivePbrOpticsFromMaterialBundle(bundle, {
  phase = 'solid',
  surfaceFinish = null,
  fallbackZ = null,
  formula = null,
  forceCompound = false
} = {}) {
  const findElementBySymbol = (tok) => {
    if (!tok) return null;
    const low = tok.toLowerCase();
    for (const [z, rec] of ELEMENTS_BY_Z.entries()) {
      if (String(rec.symbol).toLowerCase() === low) return { z, rec };
    }
    return null;
  };
  const isTwoUpperDiatomic = (tok) => (
    tok.length === 2
    && /^[A-Z]{2}$/.test(tok)
    && Boolean(findElementBySymbol(tok[0]) && findElementBySymbol(tok[1]))
  );

  // Blank/whitespace/paren-only/non-string `formula` values must NOT wipe out valid fallback identity tokens.
  const trimmedFormulaOverride = typeof formula === 'string' ? formula.trim() : '';
  const explicitOverrideToken = trimmedFormulaOverride ? normalizePbrFormulaToken(trimmedFormulaOverride) : '';
  const bundleFormulaToken = normalizePbrFormulaToken(bundle?.formula);
  const bundleMatKeyToken = normalizePbrFormulaToken(bundle?.materialKey);
  const bundleSymbolToken = normalizePbrFormulaToken(bundle?.symbol);

  const bundleOwnZ = parseValidAtomicZ(bundle?.atomic?.Z)
    || parseValidAtomicZ(bundle?.atomicNumber)
    || parseValidAtomicZ(bundle?.Z);
  const bundleOwnElemRec = bundleOwnZ >= 1 ? ELEMENTS_BY_Z.get(bundleOwnZ) : null;
  const bundleToken = bundleFormulaToken || bundleMatKeyToken || bundleSymbolToken || bundleOwnElemRec?.symbol || '';
  const bundleIsTwoUpper = isTwoUpperDiatomic(bundleToken);
  const bundleOwnSymElemMatch = (
    bundle
    && bundle.family !== 'compound'
    && !bundleIsTwoUpper
    && !bundleOwnZ
    && bundleToken
  ) ? findElementBySymbol(bundleToken) : null;
  const bundleIsElement = Boolean(
    bundle && (bundle.family === 'element' || (bundle.family !== 'compound' && (bundleOwnZ >= 1 || Boolean(bundleOwnSymElemMatch))))
  );
  const canonicalFormulaTokenFor = (tok) => {
    if (!tok) return '';
    try {
      const desc = describeIsotopologueFormula(tok);
      return normalizePbrFormulaToken(desc?.canonicalFormula || '');
    } catch {
      return '';
    }
  };
  const bundleCanonicalToken = normalizePbrFormulaToken(bundle?.canonicalFormula)
    || (bundle?.family === 'compound' ? canonicalFormulaTokenFor(bundleFormulaToken || bundleMatKeyToken) : '');
  const bundleIdentityTokens = bundle?.family === 'compound'
    ? [bundleFormulaToken, bundleMatKeyToken, bundleCanonicalToken].filter(Boolean)
    : [bundleFormulaToken, bundleMatKeyToken, bundleCanonicalToken, bundleSymbolToken, bundleOwnElemRec?.symbol].filter(Boolean);

  // Never let a conflicting element bundle's symbol seed a `forceCompound` atlas lookup (`Hf` -> `HF`)!
  const bundleRawFormula = (forceCompound && bundleIsElement)
    ? ''
    : (bundleFormulaToken || bundleMatKeyToken);
  const rawFormula = explicitOverrideToken ? trimmedFormulaOverride : bundleRawFormula;
  const cleanRawFormula = normalizePbrFormulaToken(rawFormula);
  const formulaKey = cleanRawFormula ? cleanRawFormula.toLowerCase() : null;
  const isTwoUpperRaw = isTwoUpperDiatomic(cleanRawFormula);

  // Resolve explicit element symbol overrides BEFORE bundle conflict classification so nameless
  // or `materialKey`-bearing compound bundles never hijack explicit element overrides, while
  // matching ANY of the bundle's canonical identity tokens (e.g. Hill `O2Si` <-> `SiO2`, `Al23N5O27` <-> `N5O27Al23` <-> `AlON`).
  const overrideElemMatch = (!forceCompound && !isTwoUpperRaw && explicitOverrideToken)
    ? findElementBySymbol(explicitOverrideToken)
    : null;
  const overrideCanonicalToken = (explicitOverrideToken && !overrideElemMatch)
    ? canonicalFormulaTokenFor(explicitOverrideToken)
    : '';
  const overrideMatchesAnyBundleToken = Boolean(
    explicitOverrideToken && (
      bundleIdentityTokens.some((tok) => (
        explicitOverrideToken.toLowerCase() === tok.toLowerCase()
        && (forceCompound || isTwoUpperRaw === isTwoUpperDiatomic(tok))
      ))
      || (
        overrideCanonicalToken
        && bundleCanonicalToken
        && overrideCanonicalToken.toLowerCase() === bundleCanonicalToken.toLowerCase()
        && (forceCompound || (!bundleIsElement && !overrideElemMatch))
      )
    )
  );
  const explicitOverrideConflictsBundle = Boolean(
    bundle && explicitOverrideToken && (
      (bundleIdentityTokens.length > 0 && !overrideMatchesAnyBundleToken)
      || (bundle.family === 'compound' && Boolean(overrideElemMatch))
      || (bundleIsElement && !overrideElemMatch)
    )
  );
  const bundleElemMatch = (!forceCompound && !explicitOverrideConflictsBundle) ? bundleOwnSymElemMatch : null;

  const effectiveFallbackZ = parseValidAtomicZ(fallbackZ);
  let atomicZ = 0;
  if (overrideElemMatch) {
    atomicZ = overrideElemMatch.z;
  } else if (!explicitOverrideConflictsBundle && bundleOwnZ >= 1) {
    atomicZ = bundleOwnZ;
  } else if (bundleElemMatch) {
    atomicZ = bundleElemMatch.z;
  } else if (!explicitOverrideToken && effectiveFallbackZ >= 1) {
    atomicZ = effectiveFallbackZ;
  } else if (explicitOverrideToken && !isTwoUpperRaw && !forceCompound && effectiveFallbackZ >= 1) {
    const fbRec = ELEMENTS_BY_Z.get(effectiveFallbackZ);
    if (fbRec && String(fbRec.symbol).toLowerCase() === explicitOverrideToken.toLowerCase()) {
      atomicZ = effectiveFallbackZ;
    }
  }
  const candidateElemRec = atomicZ >= 1 ? ELEMENTS_BY_Z.get(atomicZ) : null;
  const explicitOverrideDisagrees = Boolean(
    explicitOverrideToken
    && (!candidateElemRec || explicitOverrideToken.toLowerCase() !== String(candidateElemRec.symbol).toLowerCase())
  );
  const isExplicitElement = Boolean(
    !forceCompound
    && !isTwoUpperRaw
    && !explicitOverrideDisagrees
    && (
      (!explicitOverrideConflictsBundle && bundleIsElement)
      || (explicitOverrideToken && candidateElemRec && explicitOverrideToken.toLowerCase() === String(candidateElemRec.symbol).toLowerCase())
    )
    && atomicZ >= 1
  );
  const isExplicitCompound = Boolean(
    forceCompound
    || (!explicitOverrideConflictsBundle && bundle?.family === 'compound')
    || isTwoUpperRaw
    || (!isExplicitElement && formulaKey && (!candidateElemRec || formulaKey !== String(candidateElemRec.symbol).toLowerCase()))
  );
  const isElementBundle = Boolean(!isExplicitCompound && atomicZ >= 1);
  const elemRec = isElementBundle ? candidateElemRec : null;
  const atlasRec = isElementBundle
    ? (ATLAS_ELEMENTS_BY_Z.get(atomicZ) || null)
    : (formulaKey ? (ATLAS_COMPOUNDS_BY_KEY.get(formulaKey) || null) : null);
  const bundleConflictsWithTarget = Boolean(
    bundle && (
      explicitOverrideConflictsBundle
      || (isExplicitCompound && bundleIsElement)
      || (isElementBundle && bundle?.family === 'compound')
    )
  );
  const liveEm = bundleConflictsWithTarget ? null : (bundle?.electromagnetic || null);
  const liveMech = bundleConflictsWithTarget ? null : (bundle?.mechanical || null);
  const em = liveEm || atlasRec?.electromagnetic || null;
  const symbol = isElementBundle
    ? ((!bundleConflictsWithTarget ? bundleSymbolToken : null) || elemRec?.symbol || (atlasRec?.family === 'element' ? atlasRec.formula : null) || null)
    : null;

  // 1. Extract RGB complex refractive index (n_rgb, k_rgb) and spectral normal reflectance F0_rgb:
  //    - Prefer live Gate 1/2 spectral closure arrays (`spectralNRe`, `spectralKIm`, `spectralAbsorptionPerM`, `spectralReflectance`)
  //    - For canonical noble/reference metals without a live bundle override, use `conductor-optical-constants.json`
  //    - For all 118 elements & 20 compounds offline, consume `foundation-polytope-atlas.json` `electromagnetic` closure!
  let nRgb = null;
  let kRgb = null;
  let spectralF0Rgb = null;
  let source = elemRec ? 'elements-bank-optical-pbr' : 'generic-dielectric-fallback';

  const tryExtractSpectralEm = (srcEm, srcTag) => {
    if (!srcEm || !Array.isArray(srcEm.spectralWavelengthsNm) || !Array.isArray(srcEm.spectralNRe)) return false;
    const nArr = RGB_WAVELENGTHS_NM.map((nm) => interpolateSpectrumAtNm(srcEm.spectralWavelengthsNm, srcEm.spectralNRe, nm));
    if (!nArr.every(Number.isFinite)) return false;
    const clampedN = nArr.map((v) => clamp(v, 0.05, 8.0));

    if (Array.isArray(srcEm.spectralKIm)) {
      const kArr = RGB_WAVELENGTHS_NM.map((nm) => interpolateSpectrumAtNm(srcEm.spectralWavelengthsNm, srcEm.spectralKIm, nm));
      if (kArr.every(Number.isFinite)) {
        nRgb = clampedN;
        kRgb = kArr.map((v) => clamp(v, 0.0, 12.0));
        source = srcTag;
        return true;
      }
    }
    if (Array.isArray(srcEm.spectralReflectance)) {
      const rArr = RGB_WAVELENGTHS_NM.map((nm) => interpolateSpectrumAtNm(srcEm.spectralWavelengthsNm, srcEm.spectralReflectance, nm));
      if (rArr.every(Number.isFinite)) {
        nRgb = clampedN;
        if (Array.isArray(srcEm.spectralAbsorptionPerM)) {
          const aArr = RGB_WAVELENGTHS_NM.map((nm) => interpolateSpectrumAtNm(srcEm.spectralWavelengthsNm, srcEm.spectralAbsorptionPerM, nm));
          kRgb = aArr.map((alpha, idx) => {
            const kAbs = Number.isFinite(alpha) && alpha > 0
              ? (alpha * (RGB_WAVELENGTHS_NM[idx] * 1e-9)) / (4 * Math.PI)
              : 0;
            const kRefl = srcEm.isMetal ? inferKFromNormalReflectance(clampedN[idx], rArr[idx]) : 0;
            return clamp(Math.max(kAbs, kRefl), 0.0, 12.0);
          });
        } else {
          kRgb = rArr.map((rv, idx) => inferKFromNormalReflectance(clampedN[idx], rv));
        }
        spectralF0Rgb = rArr.map((rv) => clamp(rv, 0.015, 0.99));
        source = srcTag;
        return true;
      }
    }
    if (Array.isArray(srcEm.spectralAbsorptionPerM)) {
      const aArr = RGB_WAVELENGTHS_NM.map((nm) => interpolateSpectrumAtNm(srcEm.spectralWavelengthsNm, srcEm.spectralAbsorptionPerM, nm));
      if (aArr.every(Number.isFinite)) {
        nRgb = clampedN;
        kRgb = aArr.map((alpha, idx) => clamp(Math.max(0, alpha) * (RGB_WAVELENGTHS_NM[idx] * 1e-9) / (4 * Math.PI), 0.0, 12.0));
        source = srcTag;
        return true;
      }
    }
    return false;
  };

  // Reconcile stale pre-baked atlas elements (lacking bulkDftVersion === 2 & live mottSdKasuyaApplied)
  // in BOTH directions via the single-source-of-truth quantum-shell classifier `isAmbientMetalForZ`:
  //   - n >= 5 p^2 elements (e.g. β-Sn): diamond insulator -> metallic Drude (n, k) derived from Gate 1 transport!
  //   - n = 2 p^1 covalent network (e.g. B): stale fcc metal -> covalent semiconductor!
  const isStalePrebakedBundle = Boolean(
    isElementBundle
    && (liveMech?.bulkDftVersion ?? atlasRec?.mechanical?.bulkDftVersion) !== 2
    && !liveEm?.mottSdKasuyaApplied
  );
  const reconciledAmbientMetal = Boolean(isStalePrebakedBundle && em?.isMetal === false && isAmbientMetalForZ(atomicZ));
  const reconciledAmbientNonMetal = Boolean(isStalePrebakedBundle && em?.isMetal === true && !isAmbientMetalForZ(atomicZ));
  const reconciledStaleNonMetalElement = Boolean(
    isStalePrebakedBundle
    && !isAmbientMetalForZ(atomicZ)
    && (!liveEm || reconciledAmbientNonMetal)
  );
  let reconciledNonmetalSrgb = null;
  let reconciledNonmetalGapEv = null;
  let stoichOpt = null;

  if (liveEm && !reconciledAmbientMetal && !reconciledAmbientNonMetal) {
    tryExtractSpectralEm(liveEm, 'gate1-electromagnetic-spectral-nk');
  }

  if (!nRgb && symbol && isElementBundle && !reconciledStaleNonMetalElement) {
    const nkSamples = RGB_ENERGIES_EV.map((ev) => interpolateConductorOpticalConstants(symbol, ev));
    if (nkSamples.every((s) => s && Number.isFinite(s.n) && Number.isFinite(s.k))) {
      nRgb = nkSamples.map((s) => clamp(s.n, 0.05, 8.0));
      kRgb = nkSamples.map((s) => clamp(s.k, 0.0, 12.0));
      source = 'conductor-optical-constants-nk';
    }
  }

  if (!nRgb && atlasRec?.electromagnetic && !reconciledAmbientMetal && !reconciledStaleNonMetalElement) {
    tryExtractSpectralEm(atlasRec.electromagnetic, 'foundation-polytope-atlas-spectral-nk');
  }
  if (!nRgb && isExplicitCompound && !em && cleanRawFormula) {
    stoichOpt = deriveStoichiometricCompoundOptics(rawFormula);
    if (stoichOpt) {
      nRgb = stoichOpt.nRgb;
      kRgb = stoichOpt.kRgb;
      reconciledNonmetalSrgb = stoichOpt.srgb;
      reconciledNonmetalGapEv = stoichOpt.gapEv;
      source = stoichOpt.source;
    }
  }
  if (!nRgb && reconciledAmbientMetal) {
    // Derive Drude plasma energy hbar*omega_p & scattering damping hbar/tau directly from atomic density,
    // `computeConductionElectronCount`, and `deriveMetallicTransportAndScClosure` (zero hardcoded wp/gamma!).
    const atomDesc = extractAtomDescriptorsForBulk(atomicZ, null);
    const ms = resolveSolidMetallicState(atomDesc);
    const bankSolidRho = Number(elemRec?.phases?.find((p) => p?.name === 'solid')?.densityKgPerM3);
    const rhoUse = (Number.isFinite(bankSolidRho) && bankSolidRho > 50)
      ? bankSolidRho
      : (Number(liveMech?.densityKgPerM3 ?? atlasRec?.mechanical?.densityKgPerM3) || 7000);
    const mAtomKg = (ATOMIC_MASS_U[atomicZ - 1] || atomicZ * 2.0) * 1.6605390666e-27;
    const nAtomM3 = rhoUse / Math.max(1e-28, mAtomKg);
    const rWsBohr = Math.cbrt((3.0 / Math.max(1e24, nAtomM3)) / (4.0 * Math.PI)) / BOHR_TO_M;
    const nCond = computeConductionElectronCount(atomDesc, ms);
    const nElecM3 = Math.max(1e26, nCond * nAtomM3);
    const HBAR_EV_S = 6.582119569e-16;
    const E_C = 1.602176634e-19;
    const M_E = 9.1093837015e-31;
    const EPS_0 = 8.8541878128e-12;
    const wpEv = clamp(HBAR_EV_S * Math.sqrt((nElecM3 * E_C * E_C) / (EPS_0 * M_E)), 3.0, 22.0);
    const eCohJ = Math.max(1.5, Number(liveMech?.cohesiveEnergyEv ?? atlasRec?.mechanical?.cohesiveEnergyEv) || 3.1) * E_C;
    const kEstPa = Math.max(1.5e10, (3.2 * eCohJ) * nAtomM3);
    const cSound = Math.sqrt(kEstPa / Math.max(200, rhoUse)) * 0.62;
    const thetaDEst = clamp((1.054571817e-34 / 1.380649e-23) * Math.cbrt(6.0 * Math.PI * Math.PI * nAtomM3) * cSound, 80, 600);
    const tr = deriveMetallicTransportAndScClosure({
      Z: atomicZ,
      isMetal: true,
      crystalStructure: 'fcc',
      wignerSeitzRadiusBohr: rWsBohr,
      debyeTemperatureK: thetaDEst,
      temperatureK: 298.15
    });
    const sigmaUse = Math.max(1e5, Number(tr.electricalConductivitySPerM) || 5e6);
    const tauInv = (nElecM3 * E_C * E_C) / (M_E * sigmaUse);
    const gEv = clamp(HBAR_EV_S * tauInv, 0.08, 2.5);
    const wp2 = wpEv * wpEv;
    nRgb = [];
    kRgb = [];
    for (const ev of RGB_ENERGIES_EV) {
      const denom = ev * ev + gEv * gEv;
      const epsRe = 1.0 - wp2 / denom;
      const epsIm = (wp2 * gEv) / (ev * denom);
      const mag = Math.hypot(epsRe, epsIm);
      nRgb.push(clamp(Math.sqrt(Math.max(0.0025, 0.5 * (mag + epsRe))), 0.05, 8.0));
      kRgb.push(clamp(Math.sqrt(Math.max(0.0, 0.5 * (mag - epsRe))), 0.0, 12.0));
    }
    source = 'gate1-reconciled-drude-metal-nk';
  } else if (!nRgb && reconciledStaleNonMetalElement) {
    // Reconcile stale pre-baked nonmetal/semiconductor/noble-gas atlas entries from the
    // derived Gate 1 elements.json opticalPbr bank (zero synchronous CPU SCF stall on page load!).
    const bankOpt = elemRec?.opticalPbr;
    const bankIor = Number(bankOpt?.ior);
    const hasBankColor = Array.isArray(bankOpt?.baseColorSrgb) && bankOpt.baseColorSrgb.length === 3;
    if (NOBLE_GAS_Z.has(atomicZ)) {
      // Closed-shell noble gases (He, Ne, Ar, Kr, Xe, Rn, Og)
      const nGas = Number.isFinite(bankIor) && bankIor >= 1.0 && bankIor <= 1.8
        ? bankIor
        : clamp(Number(atlasRec?.electromagnetic?.refractiveIndex550Nm) || 1.0005, 1.0, 1.8);
      nRgb = [nGas, nGas, nGas];
      kRgb = [0.0, 0.0, 0.0];
      reconciledNonmetalSrgb = hasBankColor ? bankOpt.baseColorSrgb : [0.96, 0.98, 1.0];
      source = 'gate1-reconciled-noble-gas-vdw-nk';
    } else if (bankOpt && bankOpt.ior != null && Number.isFinite(bankIor) && hasBankColor && bankIor >= 1.0 && bankIor <= 1.02) {
      // Ambient dilute molecular gases (e.g. H2, O2) carrying Clausius-Mossotti gas IORs (~1.0001..1.0003)
      const nGas = clamp(bankIor, 1.0, 1.02);
      nRgb = [nGas, nGas, nGas];
      kRgb = [0.0, 0.0, 0.0];
      reconciledNonmetalSrgb = bankOpt.baseColorSrgb;
      source = 'gate1-reconciled-molecular-gas-nk';
    } else if (bankOpt && Number.isFinite(bankIor) && hasBankColor && bankIor > 1.02) {
      const nHv = clamp(bankIor, 1.05, 3.5);
      // Invert Herve-Vandamme n = sqrt(1 + (13.6/(E_g + 3.47))^2) for consistent above-gap k(lambda)
      const derivedGapEv = Math.max(0.2, 13.6 / Math.sqrt(Math.max(1e-4, nHv * nHv - 1)) - 3.47);
      reconciledNonmetalGapEv = derivedGapEv;
      nRgb = [nHv, nHv, nHv];
      kRgb = RGB_ENERGIES_EV.map((ev) => (
        ev > derivedGapEv ? clamp(0.08 * Math.sqrt(ev - derivedGapEv) * (ev - derivedGapEv), 0.0, 0.85) : 0.0
      ));
      reconciledNonmetalSrgb = bankOpt.baseColorSrgb;
      source = 'gate1-reconciled-nonmetal-harrison-nk';
    } else if (atlasRec?.electromagnetic) {
      const nAtlas = clamp(Number(atlasRec.electromagnetic.refractiveIndex550Nm) || 1.15, 1.05, 1.8);
      nRgb = [nAtlas, nAtlas, nAtlas];
      kRgb = [0.0, 0.0, 0.0];
      reconciledNonmetalSrgb = [0.96, 0.98, 1.0];
      source = 'gate1-reconciled-nonmetal-atlas-nk';
    }
  }

  const n550 = Number(em?.refractiveIndex550Nm ?? elemRec?.opticalPbr?.ior ?? 1.48);
  let k550 = Number(em?.extinctionCoeff550Nm);
  if (!Number.isFinite(k550)) {
    if (em?.isMetal && Number.isFinite(Number(em?.reflectance550Nm))) {
      k550 = inferKFromNormalReflectance(n550, em.reflectance550Nm);
    } else {
      k550 = 0.0;
    }
  }
  if (!nRgb) {
    nRgb = [clamp(n550, 1.0, 6.0), clamp(n550, 1.0, 6.0), clamp(n550, 1.0, 6.0)];
    kRgb = [clamp(k550, 0.0, 10.0), clamp(k550, 0.0, 10.0), clamp(k550, 0.0, 10.0)];
    if (em) source = liveEm ? 'gate1-electromagnetic-550nm' : 'foundation-polytope-atlas-550nm';
  }

  // 2. Continuous physical metallicity from optical extinction k(550 nm), band gap E_g, DC conductivity, & Gate 1 isMetal!
  const kMid = kRgb[1];
  const bandGapEv = reconciledNonmetalGapEv != null
    ? reconciledNonmetalGapEv
    : Number(em?.bandGapEv ?? (!bundleConflictsWithTarget ? bundle?.bulk?.bandGapEv : undefined));
  const sigmaDc = Number(em?.dcConductivitySPerM ?? em?.electricalConductivitySPerM);
  let metallic;
  if (reconciledStaleNonMetalElement || (em?.isMetal === false && !reconciledAmbientMetal)) {
    metallic = 0.0;
  } else if (kMid > 0.08 || Number.isFinite(bandGapEv) || Number.isFinite(sigmaDc) || typeof em?.isMetal === 'boolean') {
    const kMetal = clamp01((kMid - 0.12) / 1.15);
    const gapMetal = Number.isFinite(bandGapEv) ? clamp01(1.0 - bandGapEv / 0.85) : 0;
    const sigMetal = Number.isFinite(sigmaDc) && sigmaDc > 1e2
      ? clamp01((Math.log10(sigmaDc) - 3.0) / 3.0)
      : 0;
    metallic = clamp01(Math.max(kMetal, Math.min(gapMetal, Math.max(kMetal, sigMetal * 0.95))));
    if ((em?.isMetal === true && (!Number.isFinite(bandGapEv) || bandGapEv < 0.25)) || reconciledAmbientMetal) {
      metallic = Math.max(metallic, 0.92);
    }
    if (source === 'conductor-optical-constants-nk') {
      metallic = Math.max(metallic, 0.92);
    }
  } else {
    metallic = clamp01(Number(elemRec?.opticalPbr?.metalness ?? 0.0));
  }

  // 3. Physical base albedo sRGB & exact complex normal-incidence Fresnel F0_rgb!
  const rawSrgb = reconciledNonmetalSrgb
    ? reconciledNonmetalSrgb
    : ((Array.isArray(em?.opticalSrgb) && em.opticalSrgb.length === 3)
      ? em.opticalSrgb
      : (Array.isArray(elemRec?.opticalPbr?.baseColorSrgb) && elemRec.opticalPbr.baseColorSrgb.length === 3
        ? elemRec.opticalPbr.baseColorSrgb
        : [0.68, 0.74, 0.82]));
  const albedoSrgb = [clamp01(rawSrgb[0]), clamp01(rawSrgb[1]), clamp01(rawSrgb[2])];
  const albedoLinear = [
    srgbChannelToLinear(albedoSrgb[0]),
    srgbChannelToLinear(albedoSrgb[1]),
    srgbChannelToLinear(albedoSrgb[2])
  ];

  // Exact complex Fresnel R_0(lambda) = ((n - 1)^2 + k^2) / ((n + 1)^2 + k^2)
  const complexF0 = spectralF0Rgb || [0, 1, 2].map((i) => {
    const r = normalIncidenceReflectanceFromComplexIndex({ n: nRgb[i], k: kRgb[i] });
    return Number.isFinite(r) ? clamp(r, 0.015, 0.99) : dielectricF0FromIor(n550);
  });

  // Use exact spectral complex Fresnel directly when spectral n/k/R is present; otherwise tint metal F0 with opticalSrgb * R550!
  let f0Rgb;
  const hasSpectralComplex = Boolean(spectralF0Rgb)
    || source === 'gate1-electromagnetic-spectral-nk'
    || source === 'conductor-optical-constants-nk'
    || source === 'foundation-polytope-atlas-spectral-nk'
    || source === 'gate1-reconciled-drude-metal-nk';
  if (metallic > 0.35 && !hasSpectralComplex) {
    const refl = clamp(Number(em?.reflectance550Nm ?? complexF0[1] ?? 0.72), 0.35, 0.98);
    const maxC = Math.max(0.15, albedoLinear[0], albedoLinear[1], albedoLinear[2]);
    const scale = refl / maxC;
    f0Rgb = [
      clamp(albedoLinear[0] * scale, 0.04, 0.99),
      clamp(albedoLinear[1] * scale, 0.04, 0.99),
      clamp(albedoLinear[2] * scale, 0.04, 0.99)
    ];
  } else {
    const f0Diel = dielectricF0FromIor(nRgb[1]);
    f0Rgb = [0, 1, 2].map((i) => clamp(f0Diel * (1 - metallic) + complexF0[i] * metallic, 0.015, 0.99));
  }

  const baseRough = Number(elemRec?.opticalPbr?.roughness);
  const mechTopo = (!bundleConflictsWithTarget ? bundle?.mechanical?.bondingTopology : null) || null;
  const mechHabit = (!bundleConflictsWithTarget ? bundle?.mechanical?.habitKind : null) || null;
  const isAmorphousMatte = mechTopo === ICE9_BONDING_TOPOLOGIES.AMORPHOUS_SP2_SP3 || mechHabit === 'nodular-amorphous';
  let roughness = clamp(
    isAmorphousMatte
      ? 0.84
      : (stoichOpt && (!surfaceFinish || surfaceFinish === 'crystal')
        ? stoichOpt.roughness
        : (surfaceFinish
          ? defaultRoughnessFor({ phase, metallic, surfaceFinish })
          : (Number.isFinite(baseRough) ? baseRough : defaultRoughnessFor({ phase, metallic })))),
    0.04,
    0.96
  );
  if (mechTopo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED && metallic > 0.4) {
    // Cleaved graphite basal planes have moderate semimetallic sheen
    roughness = clamp(Math.max(roughness, 0.34), 0.04, 0.96);
  }

  // First-principles dielectric crystal transparency (transmission in [0, 1]) & optical dispersion
  // derived strictly from bandGapEv, extinction k(550 nm), optical isotropy, and crystallinity!
  const opticallyIsotropic = stoichOpt
    ? stoichOpt.opticallyIsotropic
    : ((!bundleConflictsWithTarget && bundle?.mechanical?.opticallyIsotropic === false) ? false : true);
  const thinFilmOptics = (!bundleConflictsWithTarget ? em?.thinFilmOptics : null) || null;
  const gapForTrans = Number.isFinite(bandGapEv) ? bandGapEv : 0;
  let transmission = 0.0;
  if (stoichOpt) {
    transmission = clamp(stoichOpt.transmission, 0.0, 0.96);
  } else if (metallic < 0.08 && !isAmorphousMatte && gapForTrans > 2.95 && kMid < 0.025) {
    // Wide-gap crystalline dielectrics (Diamond 5.5 eV, AlON 6.2 eV, Al2O3 8.8 eV, SiO2 8.9 eV, H2O Ice ~8 eV)
    // transmit visible light with clarity modulated by isotropic grain-boundary scattering (AlON = cubic isotropic!)
    const gapClarity = clamp01((gapForTrans - 2.95) / 1.85);
    const isoFactor = opticallyIsotropic ? 0.96 : 0.86;
    transmission = clamp(gapClarity * isoFactor * Math.exp(-kMid * 40.0), 0.0, 0.96);
  }
  // Physical Cauchy chromatic dispersion (dn between blue 450 nm and red 650 nm) from nRgb or Penn gap
  const nSpread = Math.max(0, (nRgb[2] - nRgb[0]));
  const iorMid = clamp(nRgb[1], 1.0, 4.0);
  const dispersionDeltaN = nSpread > 0.002
    ? clamp(nSpread, 0.0, 0.18)
    : (transmission > 0.15 ? clamp(((iorMid - 1.0) * (iorMid - 1.0)) / Math.max(2.5, gapForTrans * 4.5), 0.004, 0.085) : 0.0);

  return Object.freeze({
    schema: ULG_MATERIAL_PBR_OPTICS_SCHEMA,
    source,
    albedoSrgb: Object.freeze(albedoSrgb),
    albedoLinear: Object.freeze(albedoLinear),
    nRgb: Object.freeze(nRgb),
    kRgb: Object.freeze(kRgb),
    f0Rgb: Object.freeze(f0Rgb),
    metallic: Number(metallic.toFixed(4)),
    roughness: Number(roughness.toFixed(4)),
    ior: Number(iorMid.toFixed(4)),
    transmission: Number(transmission.toFixed(4)),
    dispersionDeltaN: Number(dispersionDeltaN.toFixed(5)),
    opticallyIsotropic,
    thinFilmOptics
  });
}

const ELEMENT_PBR_CACHE = new Map();
const COMPOUND_PBR_CACHE = new Map();

/**
 * Fast cached lookup of derived ULG Material-Physics PBR optical parameters for any Z = 1..118.
 */
export function resolveElementPbrOptics(atomicNumber, {
  phase = 'solid',
  surfaceFinish = null,
  bundle = null
} = {}) {
  const z = parseValidAtomicZ(atomicNumber) || 14;
  if (bundle?.electromagnetic) {
    return derivePbrOpticsFromMaterialBundle(bundle, {
      phase,
      surfaceFinish,
      fallbackZ: z,
      formula: ELEMENTS_BY_Z.get(z)?.symbol || null
    });
  }
  const key = `${z}|${phase}|${surfaceFinish || ''}`;
  const hit = ELEMENT_PBR_CACHE.get(key);
  if (hit) return hit;
  const out = derivePbrOpticsFromMaterialBundle(null, { phase, surfaceFinish, fallbackZ: z });
  ELEMENT_PBR_CACHE.set(key, out);
  return out;
}

/**
 * Fast cached lookup of derived ULG Gate-2 Material-Physics PBR optics for any compound formula
 * (`H2O`, `SiO2`, `CH4`, `NH3`, `Fe2O3`, `NaCl`, `Al2O3`, etc.).
 */
export function resolveCompoundPbrOptics(formula, {
  phase = 'solid',
  surfaceFinish = null,
  bundle = null,
  fallbackZ = 14
} = {}) {
  const safeFormula = typeof formula === 'string' ? formula : '';
  if (bundle?.electromagnetic) {
    return derivePbrOpticsFromMaterialBundle(bundle, {
      phase,
      surfaceFinish,
      fallbackZ,
      formula: safeFormula || null,
      forceCompound: true
    });
  }
  const rawKey = normalizePbrFormulaToken(safeFormula) || 'H2O';
  const normKey = rawKey.toLowerCase();
  const key = `${normKey}|${phase}|${surfaceFinish || ''}`;
  const hit = COMPOUND_PBR_CACHE.get(key);
  if (hit) return hit;
  const out = derivePbrOpticsFromMaterialBundle(null, { phase, surfaceFinish, fallbackZ, formula: rawKey, forceCompound: true });
  COMPOUND_PBR_CACHE.set(key, out);
  return out;
}

let CACHED_ELEMENT_PBR_LUT = null;

/**
 * Packed 120-entry GPU storage buffer LUT (2 vec4s = 8 f32 per element Z = 0..119):
 *   entry[z*2 + 0] = vec4(f0_r, f0_g, f0_b, metallic)
 *   entry[z*2 + 1] = vec4(albedo_lin_r, albedo_lin_g, albedo_lin_b, roughness)
 * Eliminates hardcoded CPK tables & Z-range metallicity hacks across Elements Lab, Organic Lab, and Bio Lab!
 */
export function buildElementPbrLutFloats() {
  if (CACHED_ELEMENT_PBR_LUT) return CACHED_ELEMENT_PBR_LUT;
  const lut = new Float32Array(120 * 8);
  for (let z = 0; z < 120; z += 1) {
    const opt = resolveElementPbrOptics(Math.max(1, Math.min(118, z || 6)), { surfaceFinish: 'crystal' });
    const o = z * 8;
    lut[o + 0] = opt.f0Rgb[0];
    lut[o + 1] = opt.f0Rgb[1];
    lut[o + 2] = opt.f0Rgb[2];
    lut[o + 3] = opt.metallic;
    lut[o + 4] = opt.albedoLinear[0];
    lut[o + 5] = opt.albedoLinear[1];
    lut[o + 6] = opt.albedoLinear[2];
    lut[o + 7] = opt.roughness;
  }
  CACHED_ELEMENT_PBR_LUT = lut;
  return lut;
}

/**
 * Continuous planetary/asteroid surface PBR optics derived strictly from ULG's elemental & compound
 * optical banks (Fe Z=26, Si Z=14, C Z=6, H2O/O Z=8, S Z=16, and ocean solvent IOR) weighted by composition!
 */
export function resolvePlanetarySurfacePbrOptics({
  surfZ = 14,
  feFrac = 0.22,
  silicateFrac = 0.52,
  carbonFrac = 0.08,
  volatileFrac = 0.04,
  isMetallicAsteroid = false,
  isOceanic = false,
  isIcy = false,
  solvent = null
} = {}) {
  const feOpt = resolveElementPbrOptics(26, { surfaceFinish: isMetallicAsteroid ? 'machined' : 'rock' });
  const siOpt = resolveElementPbrOptics(14, { surfaceFinish: 'rock' });
  const cOpt = resolveElementPbrOptics(6, { surfaceFinish: 'rock' });
  const surfOpt = resolveElementPbrOptics(surfZ, { surfaceFinish: isIcy ? 'ice' : 'rock' });

  const wFe = clamp01(feFrac) * (isMetallicAsteroid ? 1.8 : 0.75);
  const wSil = clamp01(silicateFrac);
  const wC = clamp01(carbonFrac);
  const wIce = clamp01(volatileFrac) * (isIcy ? 1.6 : 0.55);
  const wSum = Math.max(1e-4, wFe + wSil + wC + wIce);

  // Metallicity reflects exposed Fe-Ni & dominant surface-element metallic fraction continuously (zero Z-literal checks!)
  const rawMetal = (wFe * feOpt.metallic + wC * 0.22 + wSil * 0.04) / wSum;
  const surfMetalBoost = surfOpt.metallic > 0.5 ? Math.max(surfOpt.metallic * 0.55, rawMetal) : rawMetal * 0.45;
  const metallic = clamp(isMetallicAsteroid ? Math.max(0.68, rawMetal) : surfMetalBoost, 0.0, 0.94);

  // Roughness: glossy ocean/ice vs matte dusty regolith vs metallic Fe-Ni core
  let roughness = (wFe * 0.34 + wSil * 0.78 + wC * 0.62 + wIce * 0.28) / wSum;
  if (isOceanic) roughness = Math.min(roughness, 0.14);
  if (isMetallicAsteroid) roughness = clamp(roughness * 0.58, 0.22, 0.48);

  const oceanIor = resolveSolventIor(solvent || 'H2O');
  const crustIor = isIcy ? 1.31 : clamp(surfOpt.ior, 1.35, 2.45);
  const ior = isOceanic ? oceanIor : crustIor;
  const f0Diel = dielectricF0FromIor(ior);
  const f0Rgb = [0, 1, 2].map((i) => clamp(
    f0Diel * (1 - metallic) + ((wFe * feOpt.f0Rgb[i] + wC * cOpt.f0Rgb[i] + wSil * siOpt.f0Rgb[i]) / Math.max(1e-4, wFe + wC + wSil)) * metallic,
    0.015,
    0.96
  ));

  return Object.freeze({
    schema: ULG_MATERIAL_PBR_OPTICS_SCHEMA,
    source: 'ulg-planetary-material-blend',
    f0Rgb: Object.freeze(f0Rgb),
    metallic: Number(metallic.toFixed(4)),
    roughness: Number(clamp(roughness, 0.06, 0.94).toFixed(4)),
    ior: Number(ior.toFixed(4)),
    oceanIor: Number(oceanIor.toFixed(4)),
    crustIor: Number(crustIor.toFixed(4))
  });
}

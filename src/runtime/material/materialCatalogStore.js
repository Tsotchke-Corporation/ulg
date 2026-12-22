// Shared First-Principles ULG Material, Isotope, Compound & Polytope Catalog Store
// (`src/runtime/material/materialCatalogStore.js`).
//
// Single authoritative cross-app catalog consumed by the reusable Periodic Table &
// Compound/Molecule/Polytope Selector across ULG Workshop, Material Physics Lab, and
// Material Dynamics Toychest.
//
// Strictly Star Spec v0.4 & ULG Dogfooding compliant:
//   - ZERO hardcoded densities, colors, band gaps, moduli, or melting points!
//   - Built-in compounds & user-defined custom compounds store ONLY chemical formulas,
//     cosmetic names/categories, and optional canonical isotope/Ice9 polytope choices;
//     EVERY physical, mechanical, thermal, EM, optical, and nuclear property is derived
//     live via ULG's Gate 1-2 engines (`resolveWorkshopMaterial`, `describeChemicalFormula`,
//     `listWorkshopIsotopesForMaterial`, `ice9CrystalCompendium`, `foundation-polytope-atlas`).

import compoundsBank from '../../../data/material-properties/compounds.json' with { type: 'json' };
import foundationAtlasBank from '../../../data/material-properties/foundation-polytope-atlas.json' with { type: 'json' };
import {
  ATOMIC_MASS_U,
  ELEMENT_SYMBOLS,
  mullikenElectronegativity,
  symbolForZ,
  zForSymbol
} from '../electronicStructure/periodicTable.js';
import {
  describeChemicalFormula,
  formulaMolarMassKgPerMol
} from '../chemistry/formula.js';
import {
  getSharedIce9RootNode,
  normalizeAsciiFormula,
  normalizeIce9StructureId,
  resolveIce9MaterialInput
} from './ice9CrystalCompendium.js';
import {
  formatWorkshopMaterialKey,
  listWorkshopIsotopesForMaterial,
  normalizeWorkshopIsotopeForMaterial,
  normalizeWorkshopPolytopeId,
  resolveWorkshopMaterial
} from '../unified/workshopMaterialPhysics.js';

export const ULG_MATERIAL_CATALOG_SCHEMA = 'ulg.material-catalog-store.v1';
export const ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY = 'ulg_custom_material_catalog_v1';
export const ULG_MATERIAL_CATALOG_EVENT = 'ulg-material-catalog-changed';
export const MAX_CUSTOM_COMPOUNDS = 64;
export const MAX_CUSTOM_CATALOG_BYTES = 131072;

export const COMPOUND_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'all', label: 'All Compounds' }),
  Object.freeze({ id: 'custom', label: 'Custom Added' }),
  Object.freeze({ id: 'fluids-volatiles', label: 'Fluids & Molecules' }),
  Object.freeze({ id: 'oxides-ceramics', label: 'Oxides & Ceramics' }),
  Object.freeze({ id: 'salts-electrolytes', label: 'Salts & Electrolytes' }),
  Object.freeze({ id: 'carbides-semis', label: 'Carbides & Semis' }),
  Object.freeze({ id: 'alloys-magnets', label: 'Alloys & Magnets' }),
  Object.freeze({ id: 'nuclear', label: 'Nuclear Fuels' })
]);

const VALID_CATEGORY_IDS = new Set(COMPOUND_CATEGORIES.map((c) => c.id).filter((id) => id !== 'all'));

const DIGIT_TO_SUBSCRIPT = Object.freeze({
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉'
});

/**
 * Format chemical formula numbers as Unicode subscripts for crisp display (`H2O` -> `H₂O`),
 * without mutating leading isotope mass numbers or engineering names like `316LN`.
 */
export function formatFormulaSubscripts(rawFormula) {
  const s = String(rawFormula || '').trim();
  if (!s || s === '316LN') return s;
  return s.replace(/([A-Za-z)])(\d+)/g, (_, prev, digits) => (
    prev + digits.replace(/[0-9]/g, (d) => DIGIT_TO_SUBSCRIPT[d] || d)
  ));
}

// Curated bank of common compounds, molecules, minerals, ceramics, salts, alloys & nuclear materials.
// ZERO physical constants stored here — every physical property derives live from ULG Gate 1-2!
const CURATED_COMPOUND_SEEDS = Object.freeze([
  // Fluids, Solvents & Common Molecules
  { key: 'H2O', formula: 'H2O', name: 'Water / Ice', category: 'fluids-volatiles', defaultPolytopeId: 'ice-Ih', aliases: ['water', 'ice', 'steam'] },
  { key: 'CO2', formula: 'CO2', name: 'Carbon Dioxide / Dry Ice', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['dry ice'] },
  { key: 'NH3', formula: 'NH3', name: 'Ammonia', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['ammonia'] },
  { key: 'CH4', formula: 'CH4', name: 'Methane', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['methane'] },
  { key: 'H2', formula: 'H2', name: 'Molecular Hydrogen', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['hydrogen gas'] },
  { key: 'O2', formula: 'O2', name: 'Molecular Oxygen', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['oxygen gas'] },
  { key: 'N2', formula: 'N2', name: 'Molecular Nitrogen', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['nitrogen gas'] },
  { key: 'Cl2', formula: 'Cl2', name: 'Molecular Chlorine', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['chlorine'] },
  { key: 'HF', formula: 'HF', name: 'Hydrogen Fluoride', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['hydrofluoric acid'] },
  { key: 'HCl', formula: 'HCl', name: 'Hydrogen Chloride', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['hydrochloric acid'] },
  { key: 'H2SO4', formula: 'H2SO4', name: 'Sulfuric Acid', category: 'fluids-volatiles', defaultPolytopeId: 'ice-Ih', aliases: ['sulfuric acid'] },
  { key: 'H2O2', formula: 'H2O2', name: 'Hydrogen Peroxide', category: 'fluids-volatiles', defaultPolytopeId: 'ice-Ih', aliases: ['peroxide'] },
  { key: 'CO', formula: 'CO', name: 'Carbon Monoxide', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['carbon monoxide'] },
  { key: 'C2H5OH', formula: 'C2H5OH', name: 'Ethanol', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['alcohol', 'ethanol'] },
  { key: 'C6H6', formula: 'C6H6', name: 'Benzene', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['benzene'] },
  { key: 'C8H18', formula: 'C8H18', name: 'Octane (Hydrocarbon Fuel)', category: 'fluids-volatiles', defaultPolytopeId: 'vdw-fcc', aliases: ['gasoline', 'octane'] },

  // Oxides & Ceramics
  { key: 'SiO2', formula: 'SiO2', name: 'Silica (Quartz / Glass)', category: 'oxides-ceramics', defaultPolytopeId: 'alpha-quartz', aliases: ['quartz', 'silica', 'glass'] },
  { key: 'Al2O3', formula: 'Al2O3', name: 'Alumina (Corundum / Sapphire)', category: 'oxides-ceramics', defaultPolytopeId: 'corundum-D51', aliases: ['sapphire', 'corundum', 'alumina'] },
  { key: 'AlON', formula: 'Al23O27N5', name: 'AlON Transparent Aluminum', category: 'oxides-ceramics', defaultPolytopeId: 'cubic-spinel-H11', aliases: ['transparent aluminum', 'alon'] },
  { key: 'TiO2', formula: 'TiO2', name: 'Titanium Dioxide (Rutile / Anatase)', category: 'oxides-ceramics', defaultPolytopeId: 'rutile-C4', aliases: ['rutile', 'anatase', 'titania'] },
  { key: 'MgO', formula: 'MgO', name: 'Magnesium Oxide (Periclase)', category: 'oxides-ceramics', defaultPolytopeId: 'rocksalt-B1', aliases: ['periclase', 'magnesia'] },
  { key: 'Fe2O3', formula: 'Fe2O3', name: 'Hematite (Iron(III) Oxide)', category: 'oxides-ceramics', defaultPolytopeId: 'corundum-D51', aliases: ['hematite', 'rust', 'thermite'] },
  { key: 'Fe3O4', formula: 'Fe3O4', name: 'Magnetite', category: 'oxides-ceramics', defaultPolytopeId: 'cubic-spinel-H11', aliases: ['magnetite'] },
  { key: 'FeO', formula: 'FeO', name: 'Wüstite (Iron(II) Oxide)', category: 'oxides-ceramics', defaultPolytopeId: 'rocksalt-B1', aliases: ['wustite'] },
  { key: 'Na2O', formula: 'Na2O', name: 'Sodium Oxide', category: 'oxides-ceramics', defaultPolytopeId: 'fluorite-C1', aliases: ['sodium oxide'] },
  { key: 'ZrO2', formula: 'ZrO2', name: 'Zirconia (Zirconium Dioxide)', category: 'oxides-ceramics', defaultPolytopeId: 'fluorite-C1', aliases: ['zirconia'] },
  { key: 'CaO', formula: 'CaO', name: 'Calcium Oxide (Quicklime)', category: 'oxides-ceramics', defaultPolytopeId: 'rocksalt-B1', aliases: ['lime', 'quicklime'] },
  { key: 'CuO', formula: 'CuO', name: 'Copper(II) Oxide (Tenorite)', category: 'oxides-ceramics', defaultPolytopeId: 'rocksalt-B1', aliases: ['cupric oxide'] },

  // Salts & Electrolytes
  { key: 'NaCl', formula: 'NaCl', name: 'Halite (Sodium Chloride)', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['salt', 'halite'] },
  { key: 'LiF', formula: 'LiF', name: 'Lithium Fluoride', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['lithium fluoride'] },
  { key: 'FLiBe', formula: 'Li2BeF4', name: 'FLiBe Molten Salt (Li₂BeF₄)', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['flibe', 'molten salt'] },
  { key: 'CsF', formula: 'CsF', name: 'Cesium Fluoride', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['cesium fluoride'] },
  { key: 'KCl', formula: 'KCl', name: 'Sylvite (Potassium Chloride)', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['sylvite'] },
  { key: 'CaF2', formula: 'CaF2', name: 'Fluorite (Calcium Fluoride)', category: 'salts-electrolytes', defaultPolytopeId: 'fluorite-C1', aliases: ['fluorite'] },
  { key: 'NaOH', formula: 'NaOH', name: 'Sodium Hydroxide', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['lye', 'caustic soda'] },
  { key: 'LiOH', formula: 'LiOH', name: 'Lithium Hydroxide', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['lithium hydroxide'] },
  { key: 'LiH', formula: 'LiH', name: 'Lithium Hydride', category: 'salts-electrolytes', defaultPolytopeId: 'rocksalt-B1', aliases: ['lithium hydride'] },
  { key: 'CaCO3', formula: 'CaCO3', name: 'Calcite (Calcium Carbonate)', category: 'salts-electrolytes', defaultPolytopeId: 'rhombohedral-A7-hopper', aliases: ['calcite', 'limestone'] },

  // Carbides, Nitrides & Semiconductors
  { key: 'BN', formula: 'BN', name: 'Boron Nitride (h-BN / c-BN)', category: 'carbides-semis', defaultPolytopeId: 'hexagonal-Bk', aliases: ['boron nitride', 'h-bn', 'c-bn'] },
  { key: 'SiC', formula: 'SiC', name: 'Silicon Carbide (Moissanite)', category: 'carbides-semis', defaultPolytopeId: 'zincblende-B3', aliases: ['carborundum', 'moissanite'] },
  { key: 'B4C', formula: 'B4C', name: 'Boron Carbide (Neutron Absorber)', category: 'carbides-semis', defaultPolytopeId: 'zincblende-B3', aliases: ['boron carbide'] },
  { key: 'WC', formula: 'WC', name: 'Tungsten Carbide', category: 'carbides-semis', defaultPolytopeId: 'hcp-A3', aliases: ['tungsten carbide'] },
  { key: 'TiN', formula: 'TiN', name: 'Titanium Nitride', category: 'carbides-semis', defaultPolytopeId: 'rocksalt-B1', aliases: ['titanium nitride'] },
  { key: 'GaAs', formula: 'GaAs', name: 'Gallium Arsenide', category: 'carbides-semis', defaultPolytopeId: 'zincblende-B3', aliases: ['gallium arsenide'] },
  { key: 'GaN', formula: 'GaN', name: 'Gallium Nitride', category: 'carbides-semis', defaultPolytopeId: 'lonsdaleite-2H', aliases: ['gallium nitride'] },

  // Electrochemistry, Magnets, Superconductors & Alloys
  { key: 'Nd2Fe14B', formula: 'Nd2Fe14B', name: 'Neodymium Hard Magnet', category: 'alloys-magnets', defaultPolytopeId: 'bct-A5', aliases: ['neodymium magnet'] },
  { key: 'Nb3Sn', formula: 'Nb3Sn', name: 'Niobium-Tin (High-Field SC)', category: 'alloys-magnets', defaultPolytopeId: 'bcc-A2', aliases: ['superconductor'] },
  { key: 'CoO2', formula: 'CoO2', name: 'Cobalt Dioxide (Layered Cathode)', category: 'alloys-magnets', defaultPolytopeId: 'hexagonal-Bk', aliases: ['cathode'] },
  { key: 'LiCoO2', formula: 'LiCoO2', name: 'Lithium Cobalt Oxide (LCO)', category: 'alloys-magnets', defaultPolytopeId: 'hexagonal-Bk', aliases: ['battery cathode', 'lco'] },
  { key: '316LN', formula: 'Fe70Cr19Ni11', name: '316LN Austenitic Stainless Steel', category: 'alloys-magnets', defaultPolytopeId: 'fcc-A1', aliases: ['stainless steel'] },
  { key: 'Steel', formula: 'Fe97Ni3', name: 'Carbon / Alloy Steel', category: 'alloys-magnets', defaultPolytopeId: 'bcc-A2', aliases: ['steel'] },
  { key: 'Brass', formula: 'Cu70Zn30', name: 'Cartridge Brass (Cu70Zn30)', category: 'alloys-magnets', defaultPolytopeId: 'fcc-A1', aliases: ['brass'] },

  // Nuclear Fuels & Blankets
  { key: 'UO2', formula: 'UO2', name: 'Uranium Dioxide (Nuclear Fuel)', category: 'nuclear', defaultPolytopeId: 'fluorite-C1', aliases: ['uranium oxide', 'nuclear fuel'] },
  { key: 'UF6', formula: 'UF6', name: 'Uranium Hexafluoride', category: 'nuclear', defaultPolytopeId: 'vdw-fcc', aliases: ['hex'] },
  { key: 'ThO2', formula: 'ThO2', name: 'Thorium Dioxide (Thoria)', category: 'nuclear', defaultPolytopeId: 'fluorite-C1', aliases: ['thoria'] },
  { key: 'PuO2', formula: 'PuO2', name: 'Plutonium Dioxide', category: 'nuclear', defaultPolytopeId: 'fluorite-C1', aliases: ['plutonia', 'mox'] },
  { key: 'Li2O', formula: 'Li2O', name: 'Lithium Oxide (Tritium Breeder)', category: 'nuclear', defaultPolytopeId: 'fluorite-C1', aliases: ['breeder blanket'] },
  { key: 'Li6D', formula: '6LiD', displayFormula: '⁶LiD', name: 'Lithium-6 Deuteride (⁶LiD · Breeder Salt)', category: 'nuclear', defaultIsotope: 'Li-6', defaultPolytopeId: 'rocksalt-B1', aliases: ['6lid', 'lid', 'lithium-6 deuteride', 'lithium deuteride', 'deuteride', 'breeder'] }
]);

// Index Gate 2 Foundation Polytope Atlas entries once at module load for instant 4-phase (T, log10 P) inspection
const ATLAS_ELEMENT_POLYTOPES = new Map();
for (const rec of (foundationAtlasBank?.elements || [])) {
  const z = Math.trunc(Number(rec?.atomicNumber));
  if (z >= 1 && z <= 118) ATLAS_ELEMENT_POLYTOPES.set(z, rec);
}

const ATLAS_COMPOUND_POLYTOPES = new Map();
for (const rec of (foundationAtlasBank?.compounds || [])) {
  if (rec?.formula) ATLAS_COMPOUND_POLYTOPES.set(String(rec.formula).trim().toLowerCase(), rec);
  if (rec?.materialKey) ATLAS_COMPOUND_POLYTOPES.set(String(rec.materialKey).trim().toLowerCase(), rec);
}

// Automatically merge any additional compound records from `compounds.json` or `foundation-polytope-atlas.json`
const BUILT_IN_COMPOUNDS = (() => {
  const seen = new Set();
  const list = [];
  const pushEntry = (raw) => {
    const key = String(raw.key || raw.formula || '').trim();
    if (!key) return;
    const low = key.toLowerCase();
    if (seen.has(low)) return;
    seen.add(low);
    const polyNorm = normalizeWorkshopPolytopeId(raw.defaultPolytopeId) || null;
    list.push(Object.freeze({
      key,
      formula: String(raw.formula || key).trim(),
      displayFormula: raw.displayFormula ? String(raw.displayFormula) : formatFormulaSubscripts(raw.key || raw.formula || key),
      name: String(raw.name || key).trim(),
      category: VALID_CATEGORY_IDS.has(raw.category) ? raw.category : 'fluids-volatiles',
      defaultIsotope: normalizeWorkshopIsotopeForMaterial(key, raw.defaultIsotope || null),
      defaultPolytopeId: polyNorm,
      aliases: Object.freeze(Array.isArray(raw.aliases) ? raw.aliases.map((a) => String(a).toLowerCase()) : []),
      isCustom: false,
      inFoundationAtlas: ATLAS_COMPOUND_POLYTOPES.has(low) || ATLAS_COMPOUND_POLYTOPES.has(String(raw.formula || '').toLowerCase())
    }));
  };
  for (const seed of CURATED_COMPOUND_SEEDS) pushEntry(seed);
  for (const rec of (compoundsBank?.records || [])) {
    if (!rec?.formula || zForSymbol(rec.formula)) continue;
    pushEntry({ key: rec.formula, formula: rec.formula, name: rec.name || rec.formula, category: 'fluids-volatiles' });
  }
  for (const rec of (foundationAtlasBank?.compounds || [])) {
    if (!rec?.formula || zForSymbol(rec.formula)) continue;
    pushEntry({ key: rec.formula, formula: rec.formula, name: rec.formula, category: 'fluids-volatiles' });
  }
  return Object.freeze(list);
})();

export const BUILT_IN_COMPOUND_CATALOG = BUILT_IN_COMPOUNDS;

/**
 * Derive a sensible default Ice9 crystal polytope strictly from elemental composition,
 * stoichiometry, and Mulliken electronegativity spread (zero material-name hacks!).
 */
export function suggestDefaultPolytopeForFormula(rawKeyOrFormula) {
  const root = getSharedIce9RootNode();
  const info = root.listPolymorphsForMaterial(rawKeyOrFormula);
  if (info?.defaultStructureId && root.getStructure(info.defaultStructureId)) {
    return info.defaultStructureId;
  }
  const clean = normalizeAsciiFormula(rawKeyOrFormula);
  if (!clean) return 'fcc-A1';
  const zSingle = zForSymbol(clean) || (/^\d+$/.test(clean) ? Math.trunc(Number(clean)) : 0);
  if (zSingle >= 1 && zSingle <= 118) {
    // Noble gases & molecular nonmetals -> vdW FCC; group-14 covalent -> diamond-A4; metals -> FCC/BCC/HCP
    if ([2, 10, 18, 36, 54, 86, 118, 1, 7, 8, 9, 17, 35, 53].includes(zSingle)) return 'vdw-fcc';
    if ([6, 14, 32].includes(zSingle)) return 'diamond-A4';
    if ([3, 11, 19, 23, 24, 26, 37, 41, 42, 55, 56, 73, 74, 87, 88].includes(zSingle)) return 'bcc-A2';
    if ([4, 12, 21, 22, 27, 30, 39, 40, 44, 48, 72, 75, 76].includes(zSingle)) return 'hcp-A3';
    return 'fcc-A1';
  }
  try {
    const expanded = resolveIce9MaterialInput(clean).expandedFormula || clean;
    const desc = describeChemicalFormula(expanded);
    const els = desc?.elements || [];
    if (els.length === 1) return suggestDefaultPolytopeForFormula(symbolForZ(els[0].Z));
    if (els.length >= 2) {
      let minChi = Infinity;
      let maxChi = -Infinity;
      let totalAtoms = 0;
      const nonmetalSet = new Set([1, 2, 6, 7, 8, 9, 10, 15, 16, 17, 18, 34, 35, 36, 53, 54]);
      let allNonmetals = true;
      let allMetals = true;
      for (const el of els) {
        const chi = mullikenElectronegativity(el.Z);
        if (chi < minChi) minChi = chi;
        if (chi > maxChi) maxChi = chi;
        totalAtoms += el.count;
        if (!nonmetalSet.has(el.Z)) allNonmetals = false;
        if (nonmetalSet.has(el.Z) || [5, 14, 32, 33, 51, 52].includes(el.Z)) allMetals = false;
      }
      const dChi = Math.max(0, maxChi - minChi);
      if (allMetals) return 'fcc-A1';
      if (allNonmetals) {
        return (desc.atomCounts?.[1] && desc.atomCounts?.[8]) ? 'ice-Ih' : 'vdw-fcc';
      }
      if (dChi >= 1.55) {
        if (els.length === 2 && els[0].count === 1 && els[1].count === 1) return 'rocksalt-B1';
        if (els.length === 2 && ((els[0].count === 1 && els[1].count === 2) || (els[0].count === 2 && els[1].count === 1))) {
          return 'fluorite-C1';
        }
        if (els.length === 2 && ((els[0].count === 2 && els[1].count === 3) || (els[0].count === 3 && els[1].count === 2))) {
          return 'corundum-D51';
        }
        return totalAtoms >= 7 ? 'cubic-spinel-H11' : 'rocksalt-B1';
      }
      if (els.length === 2 && els[0].count === 1 && els[1].count === 1) return 'zincblende-B3';
      return 'rutile-C4';
    }
  } catch {
    // fallback below
  }
  return 'rocksalt-B1';
}

/**
 * Retrieve the Gate 2 4-phase convex `(T, log10 P)` thermodynamic polytope envelope
 * from `foundation-polytope-atlas.json` (when precompiled) or derive clean phase
 * intervals directly from `resolveWorkshopMaterial(materialKey)`.
 */
export function getThermodynamicPolytopeSummary(materialKey, isotope = null, polytopeId = null) {
  const clean = normalizeAsciiFormula(materialKey);
  const zSingle = zForSymbol(clean) || (/^\d+$/.test(clean) ? Math.trunc(Number(clean)) : 0);
  const atlasRec = (zSingle >= 1 && zSingle <= 118)
    ? ATLAS_ELEMENT_POLYTOPES.get(zSingle)
    : ATLAS_COMPOUND_POLYTOPES.get(clean.toLowerCase());

  if (atlasRec && Array.isArray(atlasRec.polytopes) && atlasRec.polytopes.length > 0 && !polytopeId) {
    return Object.freeze({
      source: 'foundation-polytope-atlas',
      accuracyTier: atlasRec.accuracyTier || 'tier-2-representative-effective',
      closureHash: atlasRec.closureHash || null,
      phases: Object.freeze(atlasRec.polytopes.map((p) => Object.freeze({
        phase: String(p.phase || 'solid'),
        tMinK: Number(p.tRangeK?.[0] ?? 1),
        tMaxK: Number(p.tRangeK?.[1] ?? 6000),
        pMinPa: Number(p.pRangePa?.[0] ?? 1),
        pMaxPa: Number(p.pRangePa?.[1] ?? 1e9),
        facetCount: Array.isArray(p.inequalities) ? p.inequalities.length : 4
      })))
    });
  }

  const mat = resolveWorkshopMaterial(clean || 'Fe', isotope, polytopeId);
  const tm = Math.max(2, Number(mat.meltTempK) || 300);
  const tb = Math.max(tm + 5, Number(mat.boilTempK) || (tm + 200));
  return Object.freeze({
    source: polytopeId ? 'ice9-gate12-derived' : 'gate12-derived',
    accuracyTier: mat.accuracyTier || 'tier-2-representative-effective',
    closureHash: null,
    phases: Object.freeze([
      Object.freeze({ phase: 'solid', tMinK: 1, tMaxK: tm, pMinPa: 1e2, pMaxPa: 1e10, facetCount: 5 }),
      Object.freeze({ phase: 'liquid', tMinK: tm, tMaxK: tb, pMinPa: 1e2, pMaxPa: 1e10, facetCount: 6 }),
      Object.freeze({ phase: 'gas', tMinK: tb, tMaxK: Math.max(tb * 2.5, 6000), pMinPa: 1e2, pMaxPa: 1e10, facetCount: 5 })
    ])
  });
}

/**
 * List both known Ice9 crystallographic polymorphs and all Ice9 what-if polytope structures
 * for ANY element (`Z = 1..118`) or compound formula, along with its Gate 2 thermodynamic
 * 4-phase convex polytope summary.
 */
export function listPolytopeOptionsForMaterial(materialKey, isotope = null) {
  const root = getSharedIce9RootNode();
  const info = root.listPolymorphsForMaterial(materialKey);
  const suggestedId = info.defaultStructureId || suggestDefaultPolytopeForFormula(materialKey);
  const known = info.knownPolymorphs.map((p) => Object.freeze({
    id: p.structureId,
    label: p.label,
    regime: p.regime,
    pressureBandPa: p.pressureBandPa,
    isKnown: true,
    isDefault: p.structureId === suggestedId,
    structure: p.structure
  }));
  const knownSet = new Set(known.map((k) => k.id));
  const whatIf = info.allWhatIfStructures.map((s) => Object.freeze({
    id: s.id,
    label: s.name.includes(s.strukturbericht) ? s.name : `${s.name} (${s.strukturbericht})`,
    regime: 'what-if',
    pressureBandPa: Object.freeze([1e2, 1e11]),
    isKnown: false,
    isDefault: !knownSet.size && s.id === suggestedId,
    structure: s
  }));
  return Object.freeze({
    materialKey: info.materialKey || String(materialKey || ''),
    suggestedStructureId: suggestedId,
    knownPolymorphs: Object.freeze(known),
    whatIfPolytopes: Object.freeze(whatIf),
    thermodynamicPolytopes: getThermodynamicPolytopeSummary(materialKey, isotope, null)
  });
}

// ---- Shared Custom Compound Storage (Browser localStorage + safe in-memory fallback) ----

let memoryCustomCompounds = [];
const catalogListeners = new Set();

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeCustomCompoundEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rawFormula = normalizeAsciiFormula(raw.formula || raw.key || '').slice(0, 40).trim();
  if (!rawFormula || !/^[A-Za-z0-9()]+$/.test(rawFormula)) return null;
  let desc = null;
  try {
    desc = describeChemicalFormula(rawFormula);
  } catch {
    return null;
  }
  if (!desc || !Array.isArray(desc.elements) || desc.elements.length === 0) return null;
  if (desc.atomCount <= 0 || desc.atomCount > 500) return null;
  // Require at least 2 atoms (molecule or compound — single monatomic symbols belong in Periodic Table Tab 1)
  if (desc.elementCount === 1 && desc.atomCount < 2) return null;
  const key = desc.formula;
  const cleanName = String(raw.name || '').replace(/[\r\n\t<>]/g, ' ').trim().slice(0, 64) || formatFormulaSubscripts(key);
  const category = VALID_CATEGORY_IDS.has(raw.category) ? raw.category : 'custom';
  const defaultIsotope = normalizeWorkshopIsotopeForMaterial(key, raw.defaultIsotope || raw.isotope || null);
  const defaultPolytopeId = normalizeWorkshopPolytopeId(raw.defaultPolytopeId || raw.polytopeId || null)
    || suggestDefaultPolytopeForFormula(key);
  const createdAt = Number.isFinite(Number(raw.createdAt)) ? Math.trunc(Number(raw.createdAt)) : Date.now();
  return Object.freeze({
    key,
    formula: key,
    displayFormula: formatFormulaSubscripts(key),
    name: cleanName,
    category,
    defaultIsotope,
    defaultPolytopeId,
    aliases: Object.freeze([]),
    isCustom: true,
    inFoundationAtlas: ATLAS_COMPOUND_POLYTOPES.has(key.toLowerCase()),
    createdAt
  });
}

function readCustomCompoundsFromStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return [...memoryCustomCompounds];
  }
  try {
    const text = storage.getItem(ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY);
    if (!text || text.length > MAX_CUSTOM_CATALOG_BYTES) return [];
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.compounds) ? parsed.compounds : []);
    const out = [];
    const seen = new Set();
    for (const item of arr) {
      if (out.length >= MAX_CUSTOM_COMPOUNDS) break;
      const clean = sanitizeCustomCompoundEntry(item);
      if (!clean) continue;
      const low = clean.key.toLowerCase();
      if (seen.has(low)) continue;
      seen.add(low);
      out.push(clean);
    }
    return out;
  } catch {
    return [];
  }
}

function writeCustomCompoundsToStorage(list, storage) {
  const cleanList = list.slice(0, MAX_CUSTOM_COMPOUNDS);
  memoryCustomCompounds = cleanList;
  if (storage && typeof storage.setItem === 'function') {
    const payload = JSON.stringify({
      schema: ULG_MATERIAL_CATALOG_SCHEMA,
      compounds: cleanList
    });
    if (payload.length <= MAX_CUSTOM_CATALOG_BYTES) {
      try {
        storage.setItem(ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY, payload);
      } catch {
        // Reclaim origin localStorage space from rebuildable Studio derived caches and retry once
        if (typeof storage.removeItem === 'function') {
          const cacheKeys = [
            'peercompute.ulg.sph-static-table-cache.v1',
            'peercompute.ulg.sph-cold-start-cache.v1',
            'peercompute.ulg.sph-derived-closure-cache.v1'
          ];
          let evicted = false;
          for (const ck of cacheKeys) {
            try {
              if (typeof storage.getItem !== 'function' || storage.getItem(ck) !== null) {
                storage.removeItem(ck);
                evicted = true;
              }
            } catch { /* ignore */ }
          }
          if (evicted) {
            try { storage.setItem(ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY, payload); } catch { /* ignore */ }
          }
        }
      }
    }
  }
  for (const fn of catalogListeners) {
    try { fn(cleanList); } catch { /* ignore listener errors */ }
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(ULG_MATERIAL_CATALOG_EVENT, { detail: { count: cleanList.length } }));
    }
  } catch {
    // Non-DOM Node runtime
  }
  return cleanList;
}

/**
 * Validate a user-defined compound/molecule formula and derive a complete live Gate 1-2
 * preview (stoichiometry, exact molar mass, suggested Ice9 polytope, available isotopes,
 * and derived physical properties) without hardcoding a single constant.
 */
export function validateAndPreviewCustomCompound({
  formula = '',
  name = '',
  category = 'custom',
  defaultIsotope = null,
  defaultPolytopeId = null
} = {}) {
  const ascii = normalizeAsciiFormula(formula).slice(0, 40).trim();
  if (!ascii) {
    return { ok: false, error: 'Enter a chemical formula (e.g. SiC, TiB2, Mg2Si, C3H8, Li2CO3).' };
  }
  if (!/^[A-Za-z0-9()]+$/.test(ascii)) {
    return { ok: false, error: 'Formula may only contain element symbols, digits, and parentheses.' };
  }
  let desc = null;
  try {
    desc = describeChemicalFormula(ascii);
  } catch (err) {
    return { ok: false, error: err?.message || `Could not parse chemical formula "${ascii}".` };
  }
  if (!desc || !Array.isArray(desc.elements) || desc.elements.length === 0) {
    return { ok: false, error: `No valid Gate 1 elements found in "${ascii}".` };
  }
  if (desc.atomCount > 500) {
    return { ok: false, error: `Formula atom count (${desc.atomCount}) exceeds limit of 500.` };
  }
  if (desc.elementCount === 1 && desc.atomCount < 2) {
    return { ok: false, error: `"${desc.formula}" is a single element — select it directly in the Periodic Table tab (or enter a molecule like H2, O3, C60).` };
  }
  const key = desc.formula;
  const resolvedIso = normalizeWorkshopIsotopeForMaterial(key, defaultIsotope);
  const resolvedPoly = normalizeWorkshopPolytopeId(defaultPolytopeId) || suggestDefaultPolytopeForFormula(key);
  const resolvedMat = resolveWorkshopMaterial(key, resolvedIso, resolvedPoly);
  const molarMassGPerMol = formulaMolarMassKgPerMol(desc.atomCounts) * 1000.0;
  const isotopes = listWorkshopIsotopesForMaterial(key);
  const polytopeOptions = listPolytopeOptionsForMaterial(key, resolvedIso);
  const entry = sanitizeCustomCompoundEntry({
    key,
    formula: key,
    name: name || formatFormulaSubscripts(key),
    category,
    defaultIsotope: resolvedIso,
    defaultPolytopeId: resolvedPoly
  });
  return {
    ok: true,
    entry,
    description: desc,
    molarMassGPerMol,
    material: resolvedMat,
    isotopes,
    polytopeOptions,
    canonicalKey: formatWorkshopMaterialKey(key, resolvedIso, resolvedPoly)
  };
}

export function listCustomCompounds(storage = undefined) {
  return Object.freeze(readCustomCompoundsFromStorage(resolveStorage(storage)));
}

export function listAllCatalogCompounds(storage = undefined) {
  const custom = readCustomCompoundsFromStorage(resolveStorage(storage));
  const customMap = new Map(custom.map((c) => [c.key.toLowerCase(), c]));
  const merged = [];
  for (const c of custom) merged.push(c);
  for (const b of BUILT_IN_COMPOUNDS) {
    if (!customMap.has(b.key.toLowerCase())) merged.push(b);
  }
  return Object.freeze(merged);
}

export function addCustomCompoundToCatalog(draft, storage = undefined) {
  const preview = validateAndPreviewCustomCompound(draft);
  if (!preview.ok || !preview.entry) {
    return { ok: false, error: preview.error || 'Invalid compound definition.' };
  }
  const st = resolveStorage(storage);
  const existing = readCustomCompoundsFromStorage(st);
  const entry = preview.entry;
  const low = entry.key.toLowerCase();
  const filtered = existing.filter((c) => c.key.toLowerCase() !== low);
  if (filtered.length >= MAX_CUSTOM_COMPOUNDS) {
    return { ok: false, error: `Custom compound catalog reached max capacity (${MAX_CUSTOM_COMPOUNDS}). Remove an unused entry first.` };
  }
  const next = [entry, ...filtered];
  writeCustomCompoundsToStorage(next, st);
  return { ok: true, entry, material: preview.material, compounds: Object.freeze(next) };
}

export function removeCustomCompoundFromCatalog(keyOrFormula, storage = undefined) {
  const target = normalizeAsciiFormula(keyOrFormula).toLowerCase();
  if (!target) return { ok: false, removed: false, compounds: listCustomCompounds(storage) };
  const st = resolveStorage(storage);
  const existing = readCustomCompoundsFromStorage(st);
  const next = existing.filter((c) => c.key.toLowerCase() !== target && c.formula.toLowerCase() !== target);
  const removed = next.length !== existing.length;
  if (removed) writeCustomCompoundsToStorage(next, st);
  return { ok: true, removed, compounds: Object.freeze(next) };
}

export function subscribeMaterialCatalogChanges(listener) {
  if (typeof listener !== 'function') return () => {};
  catalogListeners.add(listener);
  const onStorage = (ev) => {
    if (!ev || ev.key === ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY || ev.key === null) {
      listener(listCustomCompounds());
    }
  };
  const onCustom = () => listener(listCustomCompounds());
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', onStorage);
    window.addEventListener(ULG_MATERIAL_CATALOG_EVENT, onCustom);
  }
  return () => {
    catalogListeners.delete(listener);
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(ULG_MATERIAL_CATALOG_EVENT, onCustom);
    }
  };
}

/**
 * Helper to derive a live sRGB hex/rgb CSS swatch strictly from ULG Gate 1-2 PBR optics
 * (ZERO hardcoded CPK or element color palettes!).
 */
export function deriveMaterialPbrSwatchCss(materialKey, isotope = null, polytopeId = null) {
  const mat = resolveWorkshopMaterial(materialKey, isotope, polytopeId);
  const rgbLin = mat.metallic > 0.45 ? mat.f0Rgb : mat.albedoLinear;
  const r = Math.round(Math.pow(Math.max(0, Math.min(1, rgbLin[0])), 1 / 2.2) * 255);
  const g = Math.round(Math.pow(Math.max(0, Math.min(1, rgbLin[1])), 1 / 2.2) * 255);
  const b = Math.round(Math.pow(Math.max(0, Math.min(1, rgbLin[2])), 1 / 2.2) * 255);
  return `rgb(${r}, ${g}, ${b})`;
}

export { ELEMENT_SYMBOLS, ATOMIC_MASS_U, symbolForZ, zForSymbol };

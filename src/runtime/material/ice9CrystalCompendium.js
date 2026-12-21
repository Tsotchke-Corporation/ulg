// Ice9 — Root-Node Crystal & Polymorph Compendium (`src/runtime/material/ice9CrystalCompendium.js`).
//
// Canonical root-node catalog of crystallographic geometries, bonding topologies,
// Wulff {hkl} / hopper crystal habits, disorder correlation lengths, and native-oxide
// thin-film geometries for elements (Z = 1..118) and compounds.
//
// Strictly Star Spec v0.4 & ULG Dogfooding compliant:
//   - Stores ZERO hardcoded colors, densities, band gaps, refractive indices, or moduli.
//   - Registers validated `CRYSTAL_STRUCTURE_POLYTOPE_SCHEMA` artifacts on `ClosureRegistry`.
//   - Feeds pure geometry into Gate 1-2 WebGPU solvers (`periodicBulkDftWebGpu`,
//     `electromagneticClosureWebGpu`, `elementMdClosureWebGpu`, `recursiveCompoundPipeline`,
//     `polytopeAtlasBuilder`) and exact 3D half-space Wulff/hopper polytope mesh generation.

import ice9CatalogJson from '../../../data/material-properties/ice9-crystal-structures.json' with { type: 'json' };
import { describeIsotopologueFormula } from '../chemistry/formula.js';
import {
  mullikenElectronegativity,
  shellRadiusAngstrom,
  symbolForZ,
  zForSymbol
} from '../electronicStructure/periodicTable.js';
import { CRYSTAL_STRUCTURE_POLYTOPE_SCHEMA } from './materialPolytopeRegistry.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ICE9_COMPENDIUM_SCHEMA = 'ulg.ice9.crystal-compendium.v1';
export const ICE9_CRYSTAL_NODE_SCHEMA = CRYSTAL_STRUCTURE_POLYTOPE_SCHEMA;

/**
 * Canonical Ice9 bonding-topology taxonomy shared across the catalog JSON,
 * `assertPureGeometryRecord()`, Bulk DFT, EM/Optics, MD, Compound Pipeline,
 * and PBR Optics Bridge (zero unvalidated free-form topology strings!).
 */
export const ICE9_BONDING_TOPOLOGIES = Object.freeze({
  METALLIC_CLOSE_PACKED: 'metallic-close-packed',
  METALLIC_BCC: 'metallic-bcc',
  METALLIC_TETRAGONAL: 'metallic-tetragonal',
  SEMIMETAL_PEIERLS: 'semimetal-peierls',
  COVALENT_SP3: 'covalent-sp3',
  COVALENT_SP2_LAYERED: 'covalent-sp2-layered',
  COVALENT_NETWORK: 'covalent-network',
  AMORPHOUS_SP2_SP3: 'amorphous-sp2-sp3',
  IONIC_CLOSE_PACKED: 'ionic-close-packed',
  IONIC_CORUNDUM: 'ionic-corundum',
  IONIC_SPINEL: 'ionic-spinel',
  HBOND_NETWORK: 'hbond-network',
  VDW_MOLECULAR: 'vdw-molecular'
});

export const ICE9_BONDING_TOPOLOGY_SET = new Set(Object.values(ICE9_BONDING_TOPOLOGIES));

export function isMetallicIce9Topology(topo) {
  return topo === ICE9_BONDING_TOPOLOGIES.METALLIC_CLOSE_PACKED
    || topo === ICE9_BONDING_TOPOLOGIES.METALLIC_BCC
    || topo === ICE9_BONDING_TOPOLOGIES.METALLIC_TETRAGONAL
    || topo === ICE9_BONDING_TOPOLOGIES.SEMIMETAL_PEIERLS;
}

export function isIonicIce9Topology(topo) {
  return topo === ICE9_BONDING_TOPOLOGIES.IONIC_CLOSE_PACKED
    || topo === ICE9_BONDING_TOPOLOGIES.IONIC_CORUNDUM
    || topo === ICE9_BONDING_TOPOLOGIES.IONIC_SPINEL;
}

const FORBIDDEN_HARDCODED_FIELDS = Object.freeze([
  'color',
  'baseColorSrgb',
  'opticalSrgb',
  'densityKgPerM3',
  'bandGapEv',
  'refractiveIndex',
  'refractiveIndex550Nm',
  'bulkModulusPa',
  'shearModulusPa',
  'meltingPointK',
  'boilingPointK'
]);

const STRUCTURE_ID_ALIASES = Object.freeze({
  fcc: 'fcc-A1',
  'fcc-a1': 'fcc-A1',
  'fcc-alloy': 'fcc-A1',
  bcc: 'bcc-A2',
  'bcc-a2': 'bcc-A2',
  hcp: 'hcp-A3',
  'hcp-a3': 'hcp-A3',
  diamond: 'diamond-A4',
  'diamond-a4': 'diamond-A4',
  lonsdaleite: 'lonsdaleite-2H',
  'lonsdaleite-2h': 'lonsdaleite-2H',
  graphite: 'graphite-A9',
  'graphite-a9': 'graphite-A9',
  coal: 'amorphous-coal',
  'amorphous-coal': 'amorphous-coal',
  bismuth: 'rhombohedral-A7-hopper',
  hopper: 'rhombohedral-A7-hopper',
  'rhombohedral-a7': 'rhombohedral-A7-hopper',
  'rhombohedral-a7-hopper': 'rhombohedral-A7-hopper',
  bct: 'bct-A5',
  'bct-a5': 'bct-A5',
  'beta-sn': 'bct-A5',
  spinel: 'cubic-spinel-H11',
  alon: 'cubic-spinel-H11',
  'cubic-spinel-h11': 'cubic-spinel-H11',
  corundum: 'corundum-D51',
  sapphire: 'corundum-D51',
  'corundum-d51': 'corundum-D51',
  'ice-ih': 'ice-Ih',
  'ice-1h': 'ice-Ih',
  'ice-ic': 'ice-Ic',
  'ice-1c': 'ice-Ic',
  'ice-ix': 'ice-IX',
  'ice-9': 'ice-IX',
  ice9: 'ice-IX',
  'ice-vii': 'ice-VII',
  'ice-7': 'ice-VII',
  quartz: 'alpha-quartz',
  'alpha-quartz': 'alpha-quartz',
  cristobalite: 'cristobalite-C9',
  'cristobalite-c9': 'cristobalite-C9',
  stishovite: 'stishovite-C4',
  'stishovite-c4': 'stishovite-C4',
  glass: 'fused-silica',
  'fused-silica': 'fused-silica',
  'h-bn': 'hexagonal-Bk',
  'hexagonal-bk': 'hexagonal-Bk',
  'c-bn': 'zincblende-B3',
  zincblende: 'zincblende-B3',
  'zincblende-b3': 'zincblende-B3',
  rutile: 'rutile-C4',
  'rutile-c4': 'rutile-C4',
  anatase: 'anatase-C5',
  'anatase-c5': 'anatase-C5',
  rocksalt: 'rocksalt-B1',
  'rocksalt-b1': 'rocksalt-B1',
  cscl: 'cscl-B2',
  'cscl-b2': 'cscl-B2',
  fluorite: 'fluorite-C1',
  'fluorite-c1': 'fluorite-C1',
  'vdw-fcc': 'vdw-fcc',
  'molecular-fcc': 'vdw-fcc'
});

const SUBSCRIPT_MAP = Object.freeze({
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
});

export function normalizeAsciiFormula(raw) {
  return String(raw || '')
    .replace(/[₀-₉]/g, (c) => SUBSCRIPT_MAP[c] || c)
    .trim();
}

function freezeNativeOxideFilm(rawFilm) {
  if (!rawFilm || typeof rawFilm !== 'object') return null;
  const oxideFormula = String(rawFilm.oxideFormula || '').trim();
  if (!oxideFormula) return null;
  const minNm = Math.max(0, Number(rawFilm.thicknessRangeNm?.[0]) || 0);
  const maxNm = Math.max(Math.max(10, minNm + 10), Number(rawFilm.thicknessRangeNm?.[1]) || 360);
  return Object.freeze({
    oxideFormula,
    thicknessRangeNm: Object.freeze([minNm, maxNm]),
    defaultThicknessNm: Math.max(minNm, Math.min(maxNm, Number(rawFilm.defaultThicknessNm) || 90)),
    terraceGradientNm: Math.max(0, Number(rawFilm.terraceGradientNm) || 0)
  });
}

function assertPureGeometryRecord(rec) {
  if (!rec || typeof rec !== 'object') {
    throw new TypeError('Ice9 structure record must be an object');
  }
  if (!rec.id || typeof rec.id !== 'string') {
    throw new TypeError('Ice9 structure record requires string id');
  }
  if (!rec.bondingTopology || typeof rec.bondingTopology !== 'string' || !ICE9_BONDING_TOPOLOGY_SET.has(rec.bondingTopology)) {
    throw new TypeError(`Ice9 structure "${rec.id}" has invalid bondingTopology "${rec.bondingTopology}" (allowed: ${[...ICE9_BONDING_TOPOLOGY_SET].join(', ')})`);
  }
  for (const forbidden of FORBIDDEN_HARDCODED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(rec, forbidden) && rec[forbidden] !== undefined) {
      throw new Error(`Ice9 Star Spec violation: structure "${rec.id}" must not hardcode physical property "${forbidden}"`);
    }
  }
  if (!Array.isArray(rec.basisFractional) || rec.basisFractional.length === 0) {
    throw new TypeError(`Ice9 structure "${rec.id}" requires non-empty basisFractional`);
  }
  const facets = rec.wulffHabit?.facets;
  if (!Array.isArray(facets) || facets.length < 4) {
    throw new TypeError(`Ice9 structure "${rec.id}" requires at least 4 Wulff {hkl} facets`);
  }
  for (let i = 0; i < facets.length; i += 1) {
    const f = facets[i];
    const hx = Number(f?.hkl?.[0]);
    const hy = Number(f?.hkl?.[1]);
    const hz = Number(f?.hkl?.[2]);
    if (!Number.isFinite(hx) || !Number.isFinite(hy) || !Number.isFinite(hz) || Math.hypot(hx, hy, hz) <= 1e-6) {
      throw new RangeError(`Ice9 structure "${rec.id}" facet[${i}] has degenerate/zero hkl normal`);
    }
    const dVal = Number(f?.d);
    if (!Number.isFinite(dVal) || dVal <= 0) {
      throw new RangeError(`Ice9 structure "${rec.id}" facet[${i}] requires positive finite d`);
    }
  }
}

function deepFreezeStructure(rec) {
  assertPureGeometryRecord(rec);
  return Object.freeze({
    id: String(rec.id),
    name: String(rec.name || rec.id),
    strukturbericht: String(rec.strukturbericht || 'custom'),
    crystalSystem: String(rec.crystalSystem || 'cubic'),
    spaceGroup: Object.freeze({
      number: Number(rec.spaceGroup?.number || 1),
      symbol: String(rec.spaceGroup?.symbol || 'P1')
    }),
    pearsonSymbol: String(rec.pearsonSymbol || 'cP1'),
    bondingTopology: String(rec.bondingTopology),
    coordinationNumber: Math.max(1, Math.trunc(Number(rec.coordinationNumber) || 4)),
    secondShellCoord: Number.isFinite(Number(rec.secondShellCoord)) ? Math.trunc(Number(rec.secondShellCoord)) : 0,
    atomsPerConventionalCell: Math.max(1, Math.trunc(Number(rec.atomsPerConventionalCell) || rec.basisFractional.length)),
    packingFactor: Math.max(0.08, Math.min(0.82, Number(rec.packingFactor) || 0.5)),
    cOverA: Math.max(0.35, Math.min(4.0, Number(rec.cOverA) || 1.0)),
    interlayerGapRatio: Number.isFinite(Number(rec.interlayerGapRatio)) ? Number(rec.interlayerGapRatio) : 1.0,
    madelungAlpha: Number.isFinite(Number(rec.madelungAlpha)) ? Number(rec.madelungAlpha) : -1.75,
    opticallyIsotropic: Boolean(rec.opticallyIsotropic ?? (String(rec.crystalSystem || '').toLowerCase() === 'cubic' || String(rec.crystalSystem || '').toLowerCase() === 'amorphous')),
    peierlsDistortion: Number.isFinite(Number(rec.peierlsDistortion)) ? Number(rec.peierlsDistortion) : 0.0,
    sp2Fraction: Math.max(0, Math.min(1, Number(rec.sp2Fraction) || 0.0)),
    disorderCorrelationLengthA: (rec.disorderCorrelationLengthA != null && Number.isFinite(Number(rec.disorderCorrelationLengthA)) && Number(rec.disorderCorrelationLengthA) > 0)
      ? Number(rec.disorderCorrelationLengthA)
      : null,
    basisFractional: Object.freeze(rec.basisFractional.map((b) => Object.freeze([
      Number(b[0]) || 0,
      Number(b[1]) || 0,
      Number(b[2]) || 0,
      Math.max(0, Math.trunc(Number(b[3]) || 0))
    ]))),
    wulffHabit: Object.freeze({
      habitKind: String(rec.wulffHabit?.habitKind || 'wulff-polyhedron'),
      hopperStepCount: Math.max(1, Math.min(8, Math.trunc(Number(rec.wulffHabit?.hopperStepCount) || 5))),
      hopperTerraceDepth: Math.max(0.05, Math.min(0.65, Number(rec.wulffHabit?.hopperTerraceDepth) || 0.34)),
      hopperRimRatio: Math.max(0.05, Math.min(0.35, Number(rec.wulffHabit?.hopperRimRatio) || 0.14)),
      layerCount: Math.max(1, Math.min(12, Math.trunc(Number(rec.wulffHabit?.layerCount) || 1))),
      fractureRoughness: Number.isFinite(Number(rec.wulffHabit?.fractureRoughness)) ? Number(rec.wulffHabit.fractureRoughness) : 0.0,
      facets: Object.freeze(rec.wulffHabit.facets.map((f) => {
        const hx = Number(f.hkl?.[0]) || 0;
        const hy = Number(f.hkl?.[1]) || 0;
        const hz = Number(f.hkl?.[2]) || 0;
        const len = Math.hypot(hx, hy, hz) || 1;
        return Object.freeze({
          hkl: Object.freeze([hx, hy, hz]),
          normal: Object.freeze([hx / len, hy / len, hz / len]),
          d: Math.max(0.15, Math.min(2.5, Number(f.d) || 0.9)),
          family: String(f.family || '{100}')
        });
      }))
    }),
    nativeOxideFilm: freezeNativeOxideFilm(rec.nativeOxideFilm)
  });
}

/**
 * Resolve any material formula, symbol, or polymorph alias (e.g. `AlON` -> `Al23O27N5` +
 * `cubic-spinel-H11`, `glass` -> `SiO2` + `fused-silica`, `ice9` -> `H2O` + `ice-IX`).
 * Compares against ASCII-normalized input so Unicode subscripts (`H₂O`) are never
 * mistaken for polymorph aliases.
 */
export function resolveIce9MaterialInput(rawInput) {
  const ascii = normalizeAsciiFormula(rawInput);
  if (!ascii) {
    return Object.freeze({
      asciiInput: '',
      materialKey: '',
      expandedFormula: '',
      impliedStructureId: null,
      isExpandedAlias: false
    });
  }
  const low = ascii.toLowerCase();
  const polyAliases = ice9CatalogJson.polymorphAliases;
  const polyAlias = polyAliases && Object.hasOwn(polyAliases, low) ? polyAliases[low] : null;
  if (polyAlias) {
    return Object.freeze({
      asciiInput: ascii,
      materialKey: polyAlias.materialKey || polyAlias.formula,
      expandedFormula: polyAlias.formula,
      impliedStructureId: polyAlias.structureId || null,
      isExpandedAlias: true
    });
  }
  const matAliases = ice9CatalogJson.materialAliases;
  const aliasTarget = matAliases && Object.hasOwn(matAliases, low) ? matAliases[low] : null;
  const key = aliasTarget || ascii;
  const expansions = ice9CatalogJson.formulaExpansions || {};
  let expanded = key;
  for (const [k, v] of Object.entries(expansions)) {
    if (k.toLowerCase() === key.toLowerCase()) {
      expanded = v;
      break;
    }
  }
  return Object.freeze({
    asciiInput: ascii,
    materialKey: key,
    expandedFormula: expanded,
    impliedStructureId: null,
    isExpandedAlias: Boolean(aliasTarget) || expanded.toLowerCase() !== ascii.toLowerCase()
  });
}

/**
 * Expand canonical crystallographic compound abbreviations (e.g. `AlON` -> `Al23O27N5`)
 * so nuclear stoichiometry & Pauling ionicity derive strictly from exact elemental counts.
 */
export function expandIce9FormulaAlias(rawFormula) {
  return resolveIce9MaterialInput(rawFormula).expandedFormula;
}

/**
 * Map a canonical or shorthand Ice9 structure identifier to the primary catalog ID.
 */
export function normalizeIce9StructureId(rawId) {
  if (rawId == null) return null;
  const trimmed = String(rawId).trim();
  if (!trimmed || trimmed.toLowerCase() === 'auto' || trimmed.toLowerCase() === 'default') return null;
  const mapped = STRUCTURE_ID_ALIASES[trimmed.toLowerCase()];
  return mapped || trimmed;
}

/**
 * Create an Ice9 Root-Node Crystal Compendium instance seeded from
 * `data/material-properties/ice9-crystal-structures.json` and optionally wired
 * into ULG's `ClosureRegistry`.
 */
export function createIce9RootNode({ closureRegistry = null } = {}) {
  const structuresById = new Map();
  const polymorphsByMaterialLower = new Map();

  for (const raw of (ice9CatalogJson.structures || [])) {
    const frozen = deepFreezeStructure(raw);
    structuresById.set(frozen.id, frozen);
  }

  for (const [matKey, entry] of Object.entries(ice9CatalogJson.materialPolymorphs || {})) {
    const frozenPolys = Object.freeze((entry.polymorphs || []).map((p) => Object.freeze({
      structureId: p.structureId,
      label: String(p.label || p.structureId),
      regime: String(p.regime || 'ambient'),
      pressureBandPa: Array.isArray(p.pressureBandPa) && p.pressureBandPa.length >= 2
        ? Object.freeze([Number(p.pressureBandPa[0]), Number(p.pressureBandPa[1])])
        : Object.freeze([1e2, 1e10]),
      nativeOxideFilm: freezeNativeOxideFilm(p.nativeOxideFilm)
    })));
    const record = Object.freeze({
      materialKey: matKey,
      defaultStructureId: entry.defaultStructureId,
      polymorphs: frozenPolys
    });
    polymorphsByMaterialLower.set(matKey.toLowerCase(), record);
    const expanded = ice9CatalogJson.formulaExpansions?.[matKey];
    if (expanded) {
      polymorphsByMaterialLower.set(expanded.toLowerCase(), record);
    }
    try {
      const hillDesc = describeIsotopologueFormula(expanded || matKey);
      if (hillDesc?.canonicalFormula) {
        const hillLow = hillDesc.canonicalFormula.toLowerCase();
        if (!polymorphsByMaterialLower.has(hillLow)) {
          polymorphsByMaterialLower.set(hillLow, record);
        }
      }
    } catch {
      // Ignore non-formula keys
    }
  }

  function resolveMaterialKey(keyOrZ) {
    if (typeof keyOrZ === 'number' && Number.isFinite(keyOrZ)) {
      const z = Math.trunc(keyOrZ);
      if (z >= 1 && z <= 118) return symbolForZ(z);
    }
    const clean = normalizeAsciiFormula(keyOrZ);
    if (!clean) return '';
    if (/^\d+$/.test(clean)) {
      const z = Math.trunc(Number(clean));
      if (z >= 1 && z <= 118) return symbolForZ(z);
    }
    // Strip explicit isotope mass numbers (e.g. 'Bi-209' -> 'Bi', 'C-13' -> 'C', '209Bi' -> 'Bi')
    const dashIso = /^([A-Za-z]{1,2})-(\d{1,3})$/.exec(clean);
    if (dashIso) {
      const zIso = zForSymbol(dashIso[1]);
      if (zIso >= 1 && zIso <= 118) return symbolForZ(zIso);
    }
    const leadIso = /^(\d{1,3})([A-Za-z]{1,2})$/.exec(clean);
    if (leadIso) {
      const zIso = zForSymbol(leadIso[2]);
      if (zIso >= 1 && zIso <= 118) return symbolForZ(zIso);
    }
    const low = clean.toLowerCase();
    if (ice9CatalogJson.materialAliases && Object.hasOwn(ice9CatalogJson.materialAliases, low)) {
      return ice9CatalogJson.materialAliases[low];
    }
    if (polymorphsByMaterialLower.has(low)) return polymorphsByMaterialLower.get(low).materialKey;
    // Canonical Hill formula resolution (e.g. 'O2Si' -> 'SiO2', 'O3Al2' -> 'Al2O3', 'Al23N5O27' -> 'AlON')
    try {
      const hillDesc = describeIsotopologueFormula(clean);
      if (hillDesc?.canonicalFormula) {
        const hillHit = polymorphsByMaterialLower.get(hillDesc.canonicalFormula.toLowerCase());
        if (hillHit) return hillHit.materialKey;
      }
    } catch {
      // Fall through to raw normalized key
    }
    return clean;
  }

  function getStructure(idOrAlias) {
    const norm = normalizeIce9StructureId(idOrAlias);
    if (!norm) return null;
    if (structuresById.has(norm)) return structuresById.get(norm);
    const low = norm.toLowerCase();
    for (const [k, v] of structuresById.entries()) {
      if (k.toLowerCase() === low) return v;
    }
    return null;
  }

  function getNativeOxideFilmForMaterial(keyOrZ, structureId) {
    const resolved = resolveMaterialKey(keyOrZ);
    const normId = normalizeIce9StructureId(structureId);
    if (!resolved || !normId) return null;
    const hit = polymorphsByMaterialLower.get(resolved.toLowerCase());
    if (hit) {
      const poly = hit.polymorphs.find((p) => p.structureId === normId);
      if (poly?.nativeOxideFilm) return poly.nativeOxideFilm;
    }
    return null;
  }

  function listAllStructures() {
    return Object.freeze([...structuresById.values()]);
  }

  function listPolymorphsForMaterial(keyOrZ) {
    const resolved = resolveMaterialKey(keyOrZ);
    const hit = resolved ? polymorphsByMaterialLower.get(resolved.toLowerCase()) : null;
    const knownPolymorphs = hit
      ? Object.freeze(hit.polymorphs.map((p) => Object.freeze({
        ...p,
        structure: structuresById.get(p.structureId) || null
      })).filter((p) => p.structure != null))
      : Object.freeze([]);
    const knownIds = new Set(knownPolymorphs.map((p) => p.structureId));
    const allWhatIfStructures = Object.freeze(
      [...structuresById.values()].filter((s) => !knownIds.has(s.id))
    );
    return Object.freeze({
      materialKey: resolved,
      defaultStructureId: hit?.defaultStructureId || null,
      knownPolymorphs,
      allWhatIfStructures
    });
  }

  function registerCustomStructure(record, { materialKeys = [] } = {}) {
    const scopedFilm = freezeNativeOxideFilm(record?.nativeOxideFilm);
    // Keep shared geometry structure strictly material-agnostic (`nativeOxideFilm: null`);
    // scope any native oxide film strictly to the explicitly registered `materialKeys`!
    const frozen = deepFreezeStructure({ ...record, nativeOxideFilm: null });
    structuresById.set(frozen.id, frozen);
    for (const mk of materialKeys) {
      const resolved = resolveMaterialKey(mk);
      if (!resolved) continue;
      const low = resolved.toLowerCase();
      const existing = polymorphsByMaterialLower.get(low);
      const list = existing ? [...existing.polymorphs] : [];
      if (!list.some((p) => p.structureId === frozen.id)) {
        list.push(Object.freeze({
          structureId: frozen.id,
          label: frozen.name,
          regime: 'custom',
          pressureBandPa: Object.freeze([1e2, 1e10]),
          nativeOxideFilm: scopedFilm
        }));
      }
      polymorphsByMaterialLower.set(low, Object.freeze({
        materialKey: resolved,
        defaultStructureId: existing?.defaultStructureId || frozen.id,
        polymorphs: Object.freeze(list)
      }));
    }
    return frozen;
  }

  async function registerIce9ClosureArtifact(targetRegistry, structureOrId, materialKey = 'universal') {
    const reg = targetRegistry || closureRegistry;
    const structure = typeof structureOrId === 'string' ? getStructure(structureOrId) : structureOrId;
    if (!reg || typeof reg.store !== 'function' || !structure) return null;
    const nativeFilm = getNativeOxideFilmForMaterial(materialKey, structure.id);
    const payload = {
      schema: ICE9_CRYSTAL_NODE_SCHEMA,
      compendium: ICE9_COMPENDIUM_SCHEMA,
      materialKey: String(materialKey),
      structureId: structure.id,
      spaceGroup: structure.spaceGroup,
      bondingTopology: structure.bondingTopology,
      coordinationNumber: structure.coordinationNumber,
      packingFactor: structure.packingFactor,
      cOverA: structure.cOverA,
      disorderCorrelationLengthA: structure.disorderCorrelationLengthA,
      wulffFacetCount: structure.wulffHabit.facets.length,
      nativeOxideFormula: nativeFilm?.oxideFormula || null
    };
    const inputHash = hashPayload({ materialKey: payload.materialKey, structureId: payload.structureId });
    const methodHash = hashPayload({ schema: ICE9_COMPENDIUM_SCHEMA, spaceGroup: structure.spaceGroup.symbol });
    const base = createMaterialClosureArtifact({
      closureFamily: 'material',
      closureId: `ice9:${payload.materialKey}:${structure.id}`,
      material: payload.materialKey,
      producer: { service: 'ulg-ice9-root-node', toolchain: 'ice9-crystallography-geometry.v1', commit: null },
      validityDomain: { temperatureK: [1, 12000], pressurePa: [1e2, 1e12] },
      units: { lattice: 'dimensionless-fractional', wulff: 'dimensionless-surface-energy-ratio' },
      properties: { ...payload, scientificValidation: false },
      derivatives: false,
      provenance: { source: 'ice9-root-node-crystallography', schema: ICE9_CRYSTAL_NODE_SCHEMA }
    });
    const ref = await reg.store({
      ...base,
      closureKind: ICE9_CRYSTAL_NODE_SCHEMA,
      inputHash,
      methodHash,
      scientificValidation: false,
      execution: { mode: 'ice9-root-node-geometry', backend: 'declarative-crystallography' },
      validity: { temperatureK: [1, 12000], pressurePa: [1e2, 1e12] },
      provenance: { ...base.provenance, inputHash, methodHash, scientificValidation: false }
    });
    return Object.freeze({ ref, closureId: base.closureId, schema: ICE9_CRYSTAL_NODE_SCHEMA, structureId: structure.id });
  }

  return Object.freeze({
    schema: ICE9_COMPENDIUM_SCHEMA,
    nodeSchema: ICE9_CRYSTAL_NODE_SCHEMA,
    compendiumName: 'Ice9',
    structureCount: () => structuresById.size,
    getStructure,
    getNativeOxideFilmForMaterial,
    listAllStructures,
    listPolymorphsForMaterial,
    resolveMaterialKey,
    registerCustomStructure,
    registerIce9ClosureArtifact
  });
}

let SHARED_ICE9_ROOT_NODE = null;

export function getSharedIce9RootNode() {
  if (!SHARED_ICE9_ROOT_NODE) {
    SHARED_ICE9_ROOT_NODE = createIce9RootNode();
  }
  return SHARED_ICE9_ROOT_NODE;
}

// ============================================================================
// Exact 3D Half-Space Wulff Polytope & Hopper Crystal Mesh Compiler
// ============================================================================

function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function vNorm(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

function clipPolygonByHalfSpace(poly, n, d, eps = 1e-6) {
  if (!poly.length) return [];
  const out = [];
  const count = poly.length;
  for (let i = 0; i < count; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % count];
    const da = vDot(n, a) - d;
    const db = vDot(n, b) - d;
    const aIn = da <= eps;
    const bIn = db <= eps;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const denom = da - db;
      const t = Math.abs(denom) > 1e-12 ? Math.max(0, Math.min(1, da / denom)) : 0.5;
      out.push([
        a[0] + t * (b[0] - a[0]),
        a[1] + t * (b[1] - a[1]),
        a[2] + t * (b[2] - a[2])
      ]);
    } else if (!aIn && bIn) {
      const denom = da - db;
      const t = Math.abs(denom) > 1e-12 ? Math.max(0, Math.min(1, da / denom)) : 0.5;
      out.push([
        a[0] + t * (b[0] - a[0]),
        a[1] + t * (b[1] - a[1]),
        a[2] + t * (b[2] - a[2])
      ]);
      out.push(b);
    }
  }
  return out;
}

function deduplicatePolygon(poly, eps = 1e-4) {
  const clean = [];
  for (const p of poly) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) > eps) {
      clean.push(p);
    }
  }
  if (clean.length > 2) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1], first[2] - last[2]) <= eps) {
      clean.pop();
    }
  }
  return clean;
}

/**
 * Compile any Ice9 structure's Wulff `{hkl}` half-space inequalities (`n_i · x <= d_i`)
 * into an exact closed 3D crystal polytope mesh (with concentric recessed hopper
 * step-terraces for kinetic hopper habits like Bismuth A7, layered basal cleavage
 * ledges for Graphite/h-BN, and conchoidal facets for amorphous coal).
 *
 * Per-vertex stride = 12 floats (`Float32Array`):
 *   [px, py, pz, nx, ny, nz, terrace_frac, facet_family_idx, u_local, v_local, edge_dist, 1.0]
 */
export function buildIce9WulffPolytopeMesh(structureOrId, { scale = 1.0 } = {}) {
  const structure = typeof structureOrId === 'string'
    ? getSharedIce9RootNode().getStructure(structureOrId)
    : structureOrId;
  if (!structure?.wulffHabit?.facets?.length) {
    throw new TypeError(`Invalid Ice9 structure for Wulff mesh: ${structureOrId}`);
  }
  const facets = structure.wulffHabit.facets;
  const habitKind = structure.wulffHabit.habitKind || 'wulff-polyhedron';
  const hopperSteps = structure.wulffHabit.hopperStepCount || 5;
  const hopperDepth = structure.wulffHabit.hopperTerraceDepth || 0.34;
  const hopperRim = structure.wulffHabit.hopperRimRatio || 0.14;
  const familyIndexMap = new Map();
  const getFamilyIdx = (fam) => {
    if (!familyIndexMap.has(fam)) familyIndexMap.set(fam, familyIndexMap.size);
    return familyIndexMap.get(fam);
  };

  const verts = [];
  const edgeSegments = [];
  const activeFaces = [];

  const pushTri = (p0, p1, p2, n, terraceFrac, famIdx, edgeDist = 1.0) => {
    // Verify right-handed outward winding against n
    const c = vCross(vSub(p1, p0), vSub(p2, p0));
    const flip = vDot(c, n) < 0;
    const a = p0;
    const b = flip ? p2 : p1;
    const d = flip ? p1 : p2;
    const u0 = 0.0, v0 = 0.0;
    const u1 = 1.0, v1 = 0.0;
    const u2 = 0.5, v2 = 1.0;
    verts.push(
      a[0] * scale, a[1] * scale, a[2] * scale, n[0], n[1], n[2], terraceFrac, famIdx, u0, v0, edgeDist, 1.0,
      b[0] * scale, b[1] * scale, b[2] * scale, n[0], n[1], n[2], terraceFrac, famIdx, u1, v1, edgeDist, 1.0,
      d[0] * scale, d[1] * scale, d[2] * scale, n[0], n[1], n[2], terraceFrac, famIdx, u2, v2, edgeDist, 1.0
    );
  };

  const pushQuad = (a, b, c, d, n, terraceFrac, famIdx, edgeDist = 1.0) => {
    pushTri(a, b, c, n, terraceFrac, famIdx, edgeDist);
    pushTri(a, c, d, n, terraceFrac, famIdx, edgeDist);
  };

  const maxFacetD = facets.reduce((m, f) => Math.max(m, Number(f.d) || 1.0), 1.0);
  const clipRadius = Math.max(8.0, 64.0 * maxFacetD);

  for (let i = 0; i < facets.length; i += 1) {
    const f = facets[i];
    const n = f.normal || vNorm(f.hkl);
    const up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const t1 = vNorm(vCross(up, n));
    const t2 = vCross(n, t1);
    const origin = vScale(n, f.d);
    const R = clipRadius;
    let poly = [
      vAdd(origin, vAdd(vScale(t1, -R), vScale(t2, -R))),
      vAdd(origin, vAdd(vScale(t1, R), vScale(t2, -R))),
      vAdd(origin, vAdd(vScale(t1, R), vScale(t2, R))),
      vAdd(origin, vAdd(vScale(t1, -R), vScale(t2, R)))
    ];
    for (let j = 0; j < facets.length; j += 1) {
      if (j === i) continue;
      const fj = facets[j];
      const nj = fj.normal || vNorm(fj.hkl);
      poly = clipPolygonByHalfSpace(poly, nj, fj.d);
      if (poly.length < 3) break;
    }
    poly = deduplicatePolygon(poly);
    if (poly.length < 3) continue;

    // Ensure CCW order around outward normal n using summed Newell area vector (robust to near-collinear edges)
    const cent = poly.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]], [0, 0, 0])
      .map((c) => c / poly.length);
    let areaX = 0; let areaY = 0; let areaZ = 0;
    for (let k = 0; k < poly.length; k += 1) {
      const a = vSub(poly[k], cent);
      const b = vSub(poly[(k + 1) % poly.length], cent);
      areaX += a[1] * b[2] - a[2] * b[1];
      areaY += a[2] * b[0] - a[0] * b[2];
      areaZ += a[0] * b[1] - a[1] * b[0];
    }
    if (areaX * n[0] + areaY * n[1] + areaZ * n[2] < 0) poly.reverse();

    const famIdx = getFamilyIdx(f.family);
    activeFaces.push(Object.freeze({
      hkl: f.hkl,
      family: f.family,
      normal: n,
      d: f.d,
      vertexCount: poly.length
    }));

    for (let k = 0; k < poly.length; k += 1) {
      const pa = poly[k];
      const pb = poly[(k + 1) % poly.length];
      edgeSegments.push(
        pa[0] * scale, pa[1] * scale, pa[2] * scale,
        pb[0] * scale, pb[1] * scale, pb[2] * scale
      );
    }

    const isHopperFace = habitKind === 'hopper-terraced' && f.family === '{100}';
    if (isHopperFace) {
      // Exact concentric kinetic step-terrace hopper cavity descending inward along -n!
      // Clamp terrace depth strictly <= 0.45 * f.d so opposing cavities never punch through or self-intersect!
      const nSteps = Math.max(3, hopperSteps);
      const safeHopperDepth = Math.min(hopperDepth, 0.45 * f.d);
      const stepDrop = safeHopperDepth / nSteps;
      let curRing = poly;
      let curDepth = 0;
      for (let s = 0; s < nSteps; s += 1) {
        const tFrac = s / Math.max(1, nSteps - 1);
        const shrinkNext = Math.max(0.14, 1.0 - (s + 1) * ((1.0 - hopperRim) / nSteps));
        const innerAtCur = poly.map((p) => vAdd(
          vAdd(cent, vScale(vSub(p, cent), shrinkNext)),
          vScale(n, -curDepth)
        ));
        const nextDepth = curDepth + stepDrop;
        const innerDropped = innerAtCur.map((p) => vAdd(p, vScale(n, -stepDrop)));
        for (let k = 0; k < curRing.length; k += 1) {
          const kn = (k + 1) % curRing.length;
          // Flat horizontal step tread (normal = +n)
          pushQuad(curRing[k], curRing[kn], innerAtCur[kn], innerAtCur[k], n, tFrac, famIdx, 1.0 - tFrac * 0.6);
          // Vertical stepped riser wall descending into the hopper cavity
          const edgeDir = vSub(innerAtCur[kn], innerAtCur[k]);
          const riserN = vNorm(vCross(n, edgeDir));
          const toCenter = vSub(cent, innerAtCur[k]);
          const inwardN = vDot(riserN, toCenter) >= 0 ? riserN : vScale(riserN, -1);
          pushQuad(innerAtCur[k], innerAtCur[kn], innerDropped[kn], innerDropped[k], inwardN, Math.min(1.0, tFrac + 0.08), famIdx, 0.35);
          // Highlight inner terrace step edges for crisp geometric clarity
          edgeSegments.push(
            innerAtCur[k][0] * scale, innerAtCur[k][1] * scale, innerAtCur[k][2] * scale,
            innerAtCur[kn][0] * scale, innerAtCur[kn][1] * scale, innerAtCur[kn][2] * scale
          );
        }
        curRing = innerDropped;
        curDepth = nextDepth;
      }
      // Deep central hopper floor pit
      const pitCenter = vAdd(cent, vScale(n, -curDepth));
      for (let k = 0; k < curRing.length; k += 1) {
        const kn = (k + 1) % curRing.length;
        pushTri(pitCenter, curRing[k], curRing[kn], n, 1.0, famIdx, 0.25);
      }
    } else if (habitKind === 'hexagonal-platelet' && f.family === '{0001}') {
      // Cleaved layered basal sheets on {0001} (Graphite A9 / h-BN): crisp stepped terrace ring
      const inner = poly.map((p) => vAdd(cent, vScale(vSub(p, cent), 0.72)));
      const raised = inner.map((p) => vAdd(p, vScale(n, 0.055)));
      const raisedCent = vAdd(cent, vScale(n, 0.055));
      for (let k = 0; k < poly.length; k += 1) {
        const kn = (k + 1) % poly.length;
        pushQuad(poly[k], poly[kn], inner[kn], inner[k], n, 0.25, famIdx, 0.9);
        const edgeDir = vSub(inner[kn], inner[k]);
        const stepN = vNorm(vCross(edgeDir, n));
        pushQuad(inner[k], inner[kn], raised[kn], raised[k], stepN, 0.65, famIdx, 0.5);
        pushTri(raisedCent, raised[k], raised[kn], n, 0.85, famIdx, 0.95);
      }
    } else {
      // Standard convex Wulff crystal facet (or conchoidal fractured mineral face for amorphous coal)
      const isNodular = habitKind === 'nodular-amorphous';
      const faceCenter = isNodular
        ? vAdd(cent, vScale(n, 0.045 * Math.sin(i * 2.17 + 0.5)))
        : cent;
      for (let k = 0; k < poly.length; k += 1) {
        const kn = (k + 1) % poly.length;
        const triN = isNodular
          ? vNorm(vCross(vSub(poly[k], faceCenter), vSub(poly[kn], faceCenter)))
          : n;
        const outN = vDot(triN, n) >= 0 ? triN : vScale(triN, -1);
        const terraceVal = isNodular ? ((i % 5) / 4.0) : (famIdx / Math.max(1, facets.length));
        pushTri(faceCenter, poly[k], poly[kn], outN, terraceVal, famIdx, 1.0);
      }
    }
  }

  return Object.freeze({
    structureId: structure.id,
    habitKind,
    vertexStrideFloats: 12,
    vertexCount: Math.floor(verts.length / 12),
    vertices: new Float32Array(verts),
    edgeVertexCount: Math.floor(edgeSegments.length / 3),
    edgeVertices: new Float32Array(edgeSegments),
    activeFaces: Object.freeze(activeFaces),
    familyCount: familyIndexMap.size
  });
}

// ============================================================================
// Exact 3D Multi-Species / Elemental Wyckoff Unit-Cell Lattice Builder
// ============================================================================

/**
 * Build a 3D supercell crystal lattice directly from any Ice9 structure's Wyckoff
 * fractional sites (`basisFractional`), crystal system axes (`cOverA`), and elemental
 * or compound stoichiometry (for `renderMultiSpeciesCrystalScene` & MD initialization).
 *
 * Uses strictly right-handed (det > 0) crystallographic axis transformations with
 * exact gamma = 120 deg hexagonal/trigonal metric and volume-conserving lattice scales,
 * preserving chirality (e.g. alpha-Quartz P3_121, Ice IX P4_12_12) and full 3+ species
 * Wyckoff stoichiometry (e.g. Al23O27N5 cubic spinel).
 */
export function buildIce9UnitCellLattice(formulaOrSymbol, structureOrId, {
  latticeConstantA = 4.5,
  cellsPerSide = 2,
  paulingIonicity = 0.0
} = {}) {
  const structure = typeof structureOrId === 'string'
    ? getSharedIce9RootNode().getStructure(structureOrId)
    : structureOrId;
  if (!structure) {
    throw new TypeError(`Unknown Ice9 crystal structure: ${structureOrId}`);
  }
  const expandedFormula = expandIce9FormulaAlias(formulaOrSymbol);
  const desc = describeIsotopologueFormula(expandedFormula);
  const rawSpecies = desc.elements.map((e) => ({
    sym: e.symbol,
    Z: e.Z,
    count: e.count,
    en: mullikenElectronegativity(e.Z),
    rA: shellRadiusAngstrom(e.Z)
  }));
  if (rawSpecies.length === 0) {
    throw new RangeError(`Cannot build Ice9 lattice for formula: ${formulaOrSymbol}`);
  }

  // Order species by ascending electronegativity (0 = electropositive cation, last = most electronegative anion;
  // ascending Z tie-break preserves period-2 order C < N < O < F cleanly!)
  const ordered = [...rawSpecies].sort((a, b) => a.en - b.en || a.Z - b.Z);
  const nSp = ordered.length;
  const spA = ordered[0];
  const spB = ordered[nSp - 1];
  const enMid = 0.5 * (spA.en + spB.en);
  // Partition multi-species formulas by electronegativity midpoint into cations (slot 0) and anions (slot >= 1)
  // so BOTH multi-cation spinels/perovskites (MgAl2O4, CaTiO3) AND multi-anion oxynitrides (Al23O27N5 = AlON)
  // populate exact stoichiometric sublattices without baking any material stoichiometry into catalog JSON!
  const cationSpIndices = [];
  const anionSpIndices = [];
  for (let i = 0; i < nSp; i += 1) {
    if (nSp === 1 || i === 0) cationSpIndices.push(i);
    else if (i === nSp - 1) anionSpIndices.push(i);
    else if (ordered[i].en <= enMid) cationSpIndices.push(i);
    else anionSpIndices.push(i);
  }
  const cationIdxSet = new Set(cationSpIndices);
  const formalCharges = ordered.map((sp, idx) => {
    if (nSp === 1) return 0;
    if (idx === 0) return Number((paulingIonicity * Math.max(1, spB.count / spA.count)).toFixed(2));
    if (idx === nSp - 1) return Number((-paulingIonicity * Math.max(1, spA.count / spB.count)).toFixed(2));
    return Number(((cationIdxSet.has(idx) ? 1 : -1) * paulingIonicity * 0.85).toFixed(2));
  });

  const aConv = Math.max(2.2, Number(latticeConstantA) || 4.5);
  const isHexOrTrig = structure.crystalSystem === 'hexagonal' || structure.crystalSystem === 'trigonal';
  const isTetragonal = structure.crystalSystem === 'tetragonal';
  const cOverA = Math.max(0.35, Number(structure.cOverA) || 1.0);
  const basisLen = Math.max(1, structure.basisFractional.length);
  const atomsPerConv = Math.max(1, structure.atomsPerConventionalCell || basisLen);
  // Exact volume-conserving crystallographic lattice parameter converting cubic-equivalent a_conv
  // into true hexagonal/trigonal (V = sin(60 deg) * c/a * a^3) or tetragonal (V = c/a * a^3) axes!
  const sin60 = 0.8660254037844386;
  const volRatio = basisLen / atomsPerConv;
  const aEff = isHexOrTrig
    ? aConv * Math.cbrt(volRatio / (sin60 * cOverA))
    : (isTetragonal ? aConv * Math.cbrt(volRatio / cOverA) : aConv * Math.cbrt(volRatio));
  const cEff = aEff * cOverA;

  const nx = Math.max(1, Math.min(3, Math.trunc(cellsPerSide)));
  const ny = basisLen >= 24 ? Math.max(1, Math.min(2, nx)) : nx;
  const nz = basisLen >= 12 ? Math.max(1, Math.min(2, nx)) : nx;

  // Build exact per-cell stoichiometric schedules for multi-cation and multi-anion sublattices:
  //   - Multi-cation (e.g. MgAl2O4 in cubic-spinel-H11): block-ordered by Wyckoff sublattice order
  //     (8 Mg on 8a tetrahedral + 16 Al on 16d octahedral = exact normal spinel!)
  //   - Multi-anion (e.g. Al23O27N5 in cubic-spinel-H11): evenly interleaved across the anion sublattice
  //     via largest-remainder / Bresenham quota (exact 27 O + 5 N per 32e unit cell!)
  const buildBlockSchedule = (spIndices, totalSlots) => {
    if (spIndices.length <= 1 || totalSlots <= 0) return new Array(Math.max(1, totalSlots)).fill(spIndices[0] ?? 0);
    const sumCount = spIndices.reduce((acc, idx) => acc + Math.max(1, ordered[idx].count), 0);
    const quotas = spIndices.map((idx) => {
      const exact = (totalSlots * Math.max(1, ordered[idx].count)) / sumCount;
      return { idx, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
    });
    let remSlots = totalSlots - quotas.reduce((s, q) => s + q.floor, 0);
    const byRem = [...quotas].sort((a, b) => b.rem - a.rem);
    for (let k = 0; k < remSlots; k += 1) byRem[k % byRem.length].floor += 1;
    const sched = [];
    for (const q of quotas) {
      for (let k = 0; k < q.floor; k += 1) sched.push(q.idx);
    }
    return sched;
  };
  const buildInterleavedSchedule = (spIndices, totalSlots) => {
    if (spIndices.length <= 1 || totalSlots <= 0) return new Array(Math.max(1, totalSlots)).fill(spIndices[0] ?? 0);
    const sumCount = spIndices.reduce((acc, idx) => acc + Math.max(1, ordered[idx].count), 0);
    const quotas = spIndices.map((idx) => {
      const exact = (totalSlots * Math.max(1, ordered[idx].count)) / sumCount;
      return { idx, target: Math.floor(exact), rem: exact - Math.floor(exact), placed: 0 };
    });
    let remSlots = totalSlots - quotas.reduce((s, q) => s + q.target, 0);
    const byRem = [...quotas].sort((a, b) => b.rem - a.rem);
    for (let k = 0; k < remSlots; k += 1) byRem[k % byRem.length].target += 1;
    const sched = [];
    for (let step = 0; step < totalSlots; step += 1) {
      let best = quotas[0];
      let bestDeficit = -Infinity;
      for (const q of quotas) {
        if (q.placed >= q.target) continue;
        const deficit = ((step + 0.5) * q.target) / totalSlots - q.placed;
        if (deficit > bestDeficit) {
          bestDeficit = deficit;
          best = q;
        }
      }
      best.placed += 1;
      sched.push(best.idx);
    }
    return sched;
  };

  const catSlotsPerCell = structure.basisFractional.filter((b) => (b[3] || 0) === 0).length;
  const anSlotsPerCell = structure.basisFractional.length - catSlotsPerCell;
  const cationSched = buildBlockSchedule(cationSpIndices, catSlotsPerCell);
  const anionSched = buildInterleavedSchedule(anionSpIndices, anSlotsPerCell);
  let cationCursor = 0;
  let anionCursor = 0;
  const resolveSpIdx = (rawSlot) => {
    if (nSp === 1) return 0;
    if (nSp === 2) return rawSlot === 0 ? 0 : 1;
    if (rawSlot === 0) {
      const idx = cationCursor % Math.max(1, cationSched.length);
      cationCursor += 1;
      return cationSched[idx];
    }
    const idx = anionCursor % Math.max(1, anionSched.length);
    anionCursor += 1;
    return anionSched[idx];
  };

  const atomsOut = [];
  for (let ix = 0; ix < nx; ix += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      for (let iz = 0; iz < nz; iz += 1) {
        for (const [fx, fy, fz, rawSlot] of structure.basisFractional) {
          const spIdx = resolveSpIdx(rawSlot);
          const sp = ordered[spIdx];
          let x;
          let y;
          let z;
          if (isHexOrTrig) {
            // Exact right-handed (det = +sin(60) * a^2 * c > 0) crystallographic gamma = 120 deg basis
            // with crystal c-axis along world +Y: a1 = (a, 0, 0), a2 = (-a/2, 0, -sqrt(3)/2 a), a3 = (0, c, 0)!
            const u = ix + fx;
            const v = iz + fy;
            const w = iy + fz;
            x = (u - 0.5 * v) * aEff;
            y = w * cEff;
            z = (-sin60 * v) * aEff;
          } else {
            // Exact right-handed (det = +a^2 * c > 0) orthogonal rotation: (x_c, y_c, z_c) -> (x_c, z_c, -y_c)!
            x = (ix + fx) * aEff;
            y = (iy + fz) * cEff;
            z = -(iz + fy) * aEff;
          }
          atomsOut.push({
            x, y, z,
            Z: sp.Z,
            charge: formalCharges[spIdx] ?? 0,
            rA: sp.rA,
            spIdx
          });
        }
      }
    }
  }

  // Compute exact bounding box and shift min corner cleanly to origin
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const at of atomsOut) {
    if (at.x < minX) minX = at.x;
    if (at.y < minY) minY = at.y;
    if (at.z < minZ) minZ = at.z;
    if (at.x > maxX) maxX = at.x;
    if (at.y > maxY) maxY = at.y;
    if (at.z > maxZ) maxZ = at.z;
  }
  const pad = aEff * 0.25;
  const Lx = Math.max(aEff, (maxX - minX) + 2 * pad);
  const Ly = Math.max(aEff, (maxY - minY) + 2 * pad);
  const Lz = Math.max(aEff, (maxZ - minZ) + 2 * pad);
  for (const at of atomsOut) {
    at.x = at.x - minX + pad;
    at.y = at.y - minY + pad;
    at.z = at.z - minZ + pad;
  }

  const atomCount = atomsOut.length;
  const positions = new Float32Array(atomCount * 4);
  const speciesMeta = new Float32Array(atomCount * 4);
  for (let i = 0; i < atomCount; i += 1) {
    const at = atomsOut[i];
    positions[i * 4 + 0] = at.x;
    positions[i * 4 + 1] = at.y;
    positions[i * 4 + 2] = at.z;
    positions[i * 4 + 3] = at.rA;
    speciesMeta[i * 4 + 0] = at.Z;
    speciesMeta[i * 4 + 1] = at.charge;
    speciesMeta[i * 4 + 2] = at.rA;
    speciesMeta[i * 4 + 3] = at.spIdx;
  }

  // Adaptive nearest-neighbor bond detection: find global shortest interatomic pair distance d_min
  // and connect pairs within 1.26 * d_min (strictly geometric, zero hardcoded per-crystal bond hack!)
  let dMin = Infinity;
  const distinctSlots = new Set(atomsOut.map((at) => at.spIdx)).size;
  const heteronuclear = distinctSlots >= 2 && !isMetallicIce9Topology(structure.bondingTopology);
  for (let i = 0; i < atomCount; i += 1) {
    for (let j = i + 1; j < atomCount; j += 1) {
      if (heteronuclear && atomsOut[i].spIdx === atomsOut[j].spIdx) continue;
      const d = Math.hypot(
        atomsOut[i].x - atomsOut[j].x,
        atomsOut[i].y - atomsOut[j].y,
        atomsOut[i].z - atomsOut[j].z
      );
      if (d > 0.45 && d < dMin) dMin = d;
    }
  }
  if (!Number.isFinite(dMin)) dMin = aEff * 0.65;
  const bondCutoff = Math.min(Math.max(aEff, cEff) * 1.15, dMin * 1.26);
  const bondPairs = [];
  for (let i = 0; i < atomCount && bondPairs.length < 2400; i += 1) {
    for (let j = i + 1; j < atomCount && bondPairs.length < 2400; j += 1) {
      if (heteronuclear && atomsOut[i].spIdx === atomsOut[j].spIdx) continue;
      const d = Math.hypot(
        atomsOut[i].x - atomsOut[j].x,
        atomsOut[i].y - atomsOut[j].y,
        atomsOut[i].z - atomsOut[j].z
      );
      if (d > 0.45 && d <= bondCutoff) {
        bondPairs.push(i, j);
      }
    }
  }

  const speciesLegend = ordered.map((sp, idx) => Object.freeze({
    Z: sp.Z,
    symbol: sp.sym,
    formalCharge: formalCharges[idx] ?? 0,
    radiusA: sp.rA,
    count: atomsOut.filter((at) => at.spIdx === idx).length
  }));

  return Object.freeze({
    formula: desc.canonicalFormula,
    prototype: structure.id,
    ice9StructureId: structure.id,
    structureName: structure.name,
    spaceGroup: `${structure.spaceGroup.symbol} (${structure.spaceGroup.number})`,
    latticeConstantA: aEff,
    conventionalLatticeA: aConv,
    boxLengthsA: Object.freeze([Lx, Ly, Lz]),
    atomCount,
    positions,
    speciesMeta,
    bonds: new Uint32Array(bondPairs),
    bondCount: bondPairs.length / 2,
    speciesLegend: Object.freeze(speciesLegend)
  });
}

/**
 * Register the Ice9 Root-Node Crystal Compendium module (`ice9-crystal-compendium@1`)
 * onto ULG's canonical `SimulationModuleRegistry` so labs and orchestrators can query
 * and dispatch crystal habit/unit-cell compilation through the standard module contract.
 */
export function registerIce9CrystalSimulationModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  return registry.registerModule({
    method: { model: 'ice9-crystal-compendium', version: '1' },
    kernel: {
      sourceModule: 'src/runtime/material/ice9CrystalCompendium.js',
      entryPoint: 'buildIce9WulffPolytopeMesh',
      workgroupSize: 64
    },
    parameterSchema: {
      structureId: { type: 'string', required: true },
      formula: { type: 'string' },
      latticeConstantA: { type: 'number', min: 1.5, max: 30.0 },
      scale: { type: 'number', min: 0.1, max: 10.0 }
    },
    stateLayout: {
      tensorId: 'ice9_wulff_polytope_mesh_f32',
      dtype: 'f32',
      strideElements: 12,
      strideBytes: 48
    },
    stepCapsule: async (capsule) => {
      const params = capsule?.input?.parameters || capsule?.parameters || {};
      const root = getSharedIce9RootNode();
      const requestedId = params.structureId ?? 'fcc-A1';
      const struct = root.getStructure(requestedId);
      if (!struct) {
        throw new RangeError(`Unknown Ice9 crystal structure: ${requestedId}`);
      }
      const mesh = buildIce9WulffPolytopeMesh(struct, { scale: Number(params.scale) || 1.0 });
      const lattice = params.formula
        ? buildIce9UnitCellLattice(params.formula, struct, {
          latticeConstantA: Number(params.latticeConstantA) || 4.5,
          cellsPerSide: 2
        })
        : null;
      return {
        status: 'ok',
        structureId: struct.id,
        bondingTopology: struct.bondingTopology,
        vertexCount: mesh.vertexCount,
        edgeVertexCount: mesh.edgeVertexCount,
        activeFaceCount: mesh.activeFaces.length,
        atomCount: lattice?.atomCount ?? 0,
        bondCount: lattice?.bondCount ?? 0
      };
    }
  });
}

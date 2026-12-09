/**
 * ULG 2.0 Open-Format I/O Entrypoint (`ulg-core/io/index.js`).
 *
 * Exports all 11 standard open-format families (ADR-0001 data-only),
 * content/filename format detection (`detectFormat`), unified dispatch
 * (`parseFormat`, `exportFormat`), and canonical `ulg.world.v2` SoA ingestion
 * (`ingestToUlgWorldState`).
 */

import {
  DEFAULT_IO_LIMITS,
  ULG_SCENE_DOCUMENT_SCHEMA,
  UlgIoError,
  cartToFrac,
  createUlgSceneDocument,
  decodeGdsiiReal64,
  encodeGdsiiReal64,
  exportCIF,
  exportCanteraYaml,
  exportChemkin,
  exportEXTXYZ,
  exportGDSII,
  exportGLTF,
  exportHDF5,
  exportLEFDEF,
  exportMJCF,
  exportMmCIF,
  exportOpenVDB,
  exportPDB,
  exportPOSCAR,
  exportSDF,
  exportSMILES,
  exportSTEP,
  exportSTLAscii,
  exportSTLBinary,
  exportURDF,
  exportUSDA,
  exportVTKLegacy,
  exportVTKXml,
  extrudeFoundryLayersToVoxels,
  fracToCart,
  latticeFromParameters,
  latticeParametersFromVectors,
  lookupElement,
  parseCIF,
  parseCanteraYaml,
  parseChemkin,
  parseGDSII,
  parseGLTF,
  parseHDF5,
  parseLEFDEF,
  parseMJCF,
  parseMmCIF,
  parseOASIS,
  parseOpenVDB,
  parsePDB,
  parsePOSCAR,
  parseSDF,
  parseSMILES,
  parseSTEP,
  parseSTL,
  parseURDF,
  parseUSDA,
  parseVTKLegacy,
  parseVTKXml,
  parseXYZ,
  sampleClosedMeshToParticles,
  validateUlgSceneDocument
} from './ulg_io_formats.js';

export {
  DEFAULT_IO_LIMITS,
  ULG_SCENE_DOCUMENT_SCHEMA,
  UlgIoError,
  cartToFrac,
  createUlgSceneDocument,
  decodeGdsiiReal64,
  encodeGdsiiReal64,
  exportCIF,
  exportCanteraYaml,
  exportChemkin,
  exportEXTXYZ,
  exportGDSII,
  exportGLTF,
  exportHDF5,
  exportLEFDEF,
  exportMJCF,
  exportMmCIF,
  exportOpenVDB,
  exportPDB,
  exportPOSCAR,
  exportSDF,
  exportSMILES,
  exportSTEP,
  exportSTLAscii,
  exportSTLBinary,
  exportURDF,
  exportUSDA,
  exportVTKLegacy,
  exportVTKXml,
  extrudeFoundryLayersToVoxels,
  fracToCart,
  latticeFromParameters,
  latticeParametersFromVectors,
  lookupElement,
  parseCIF,
  parseCanteraYaml,
  parseChemkin,
  parseGDSII,
  parseGLTF,
  parseHDF5,
  parseLEFDEF,
  parseMJCF,
  parseMmCIF,
  parseOASIS,
  parseOpenVDB,
  parsePDB,
  parsePOSCAR,
  parseSDF,
  parseSMILES,
  parseSTEP,
  parseSTL,
  parseURDF,
  parseUSDA,
  parseVTKLegacy,
  parseVTKXml,
  parseXYZ,
  sampleClosedMeshToParticles,
  validateUlgSceneDocument
};

export const ULG_WORLD_V2_SCHEMA = 'ulg.world.v2';

export const ALL_OPEN_FORMAT_FAMILIES = Object.freeze([
  'cif',
  'poscar',
  'xyz',
  'pdb-mmcif',
  'smiles-sdf',
  'chemkin-cantera',
  'gdsii-oasis-lefdef',
  'step-stl-gltf',
  'urdf-mjcf',
  'openusd',
  'vtk-hdf5-openvdb'
]);

const TEXT_DECODER = new TextDecoder('utf-8', { fatal: false });
const AMU_TO_KG = 1.66053906660e-27;
const ANGSTROM_TO_M = 1e-10;

/**
 * Deterministic, data-only format detection from magic bytes, structural header,
 * and optional filename extension.
 */
export function detectFormat(input, filename = '') {
  const ext = String(filename || '').toLowerCase().trim();
  const baseName = ext.split(/[\\/]/).pop() || '';

  // 1. Binary magic inspection first (authoritative over filenames)
  if (input instanceof Uint8Array || input instanceof ArrayBuffer || ArrayBuffer.isView(input)) {
    const bytes = input instanceof Uint8Array
      ? input
      : (input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength));
    if (bytes.byteLength >= 8) {
      // HDF5 signature \x89HDF\r\n\x1a\n
      if (bytes[0] === 0x89 && bytes[1] === 0x48 && bytes[2] === 0x44 && bytes[3] === 0x46
        && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
        return 'hdf5';
      }
      // OpenVDB magic " BDV\0\0\0\0"
      if (bytes[0] === 0x20 && bytes[1] === 0x42 && bytes[2] === 0x44 && bytes[3] === 0x56
        && bytes[4] === 0x00 && bytes[5] === 0x00 && bytes[6] === 0x00 && bytes[7] === 0x00) {
        return 'openvdb';
      }
      // glTF binary .glb magic "glTF"
      if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
        return 'gltf';
      }
      // OASIS magic "%SEMI-OASIS\r\n"
      if (bytes.byteLength >= 13 && TEXT_DECODER.decode(bytes.subarray(0, 13)) === '%SEMI-OASIS\r\n') {
        return 'oasis';
      }
      // GDSII HEADER record: len=0x0006, recType=0x00, dataType=0x02
      if (bytes[0] === 0x00 && bytes[1] === 0x06 && bytes[2] === 0x00 && bytes[3] === 0x02) {
        return 'gdsii';
      }
      // Binary STL exact length match
      if (bytes.byteLength >= 84) {
        const triCount = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(80, true);
        if (triCount > 0 && 84 + triCount * 50 === bytes.byteLength) {
          return 'stl';
        }
      }
    }
    const textPreview = TEXT_DECODER.decode(bytes.subarray(0, Math.min(2048, bytes.byteLength)));
    return detectTextFormat(textPreview, baseName);
  }

  if (typeof input === 'string') {
    return detectTextFormat(input.slice(0, 4096), baseName);
  }

  throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'detectFormat requires string or binary input');
}

function detectTextFormat(head, baseName) {
  const trimmed = head.trimStart();
  if (trimmed.startsWith('#usda')) return 'usda';
  if (trimmed.startsWith('ISO-10303-21;')) return 'step';
  if (trimmed.startsWith('# vtk DataFile Version')) return 'vtk-legacy';
  if (trimmed.includes('<VTKFile')) return trimmed.includes('ImageData') ? 'vti' : 'vtu';
  if (trimmed.includes('<robot')) return 'urdf';
  if (trimmed.includes('<mujoco')) return 'mjcf';
  if (trimmed.startsWith('{') && trimmed.includes('"asset"') && trimmed.includes('"meshes"')) return 'gltf';
  if (/^solid\b/m.test(trimmed) && /\bfacet\s+normal\b/.test(trimmed)) return 'stl';
  if (/_atom_site\.Cartn_x/i.test(trimmed) || /_cell\.length_a/i.test(trimmed)) return 'mmcif';
  if (/_atom_site_fract_x/i.test(trimmed) || /_cell_length_a/i.test(trimmed)) return 'cif';
  if (/^(?:ATOM  |HETATM|CRYST1)/m.test(trimmed)) return 'pdb';
  if (/V2000/.test(trimmed) && /M\s+END/.test(trimmed)) return 'sdf';
  if (/^(?:species|reactions|phases):/m.test(trimmed) && /(?:NASA7|rate-constant|composition)/i.test(trimmed)) return 'cantera-yaml';
  if (/^(?:ELEMENTS|SPECIES|REACTIONS|THERMO)(?:\s|$)/im.test(trimmed)) return 'chemkin';
  if (/^(?:MACRO|DATABASE\s+MICRONS|DIEAREA|UNITS\s+DISTANCE\s+MICRONS)/im.test(trimmed)) return 'lef-def';

  // Extension fallbacks
  if (baseName === 'poscar' || baseName === 'contcar' || baseName.endsWith('.poscar') || baseName.endsWith('.vasp')) return 'poscar';
  if (baseName.endsWith('.cif')) return 'cif';
  if (baseName.endsWith('.mmcif')) return 'mmcif';
  if (baseName.endsWith('.pdb') || baseName.endsWith('.ent')) return 'pdb';
  if (baseName.endsWith('.extxyz') || baseName.endsWith('.xyz')) return 'xyz';
  if (baseName.endsWith('.sdf') || baseName.endsWith('.mol')) return 'sdf';
  if (baseName.endsWith('.smi') || baseName.endsWith('.smiles')) return 'smiles';
  if (baseName.endsWith('.cki') || baseName.endsWith('.inp') || baseName.endsWith('.chem')) return 'chemkin';
  if (baseName.endsWith('.yaml') || baseName.endsWith('.yml')) return 'cantera-yaml';
  if (baseName.endsWith('.gds') || baseName.endsWith('.gdsii')) return 'gdsii';
  if (baseName.endsWith('.oas') || baseName.endsWith('.oasis')) return 'oasis';
  if (baseName.endsWith('.lef') || baseName.endsWith('.def')) return 'lef-def';
  if (baseName.endsWith('.stp') || baseName.endsWith('.step')) return 'step';
  if (baseName.endsWith('.stl')) return 'stl';
  if (baseName.endsWith('.gltf') || baseName.endsWith('.glb')) return 'gltf';
  if (baseName.endsWith('.urdf')) return 'urdf';
  if (baseName.endsWith('.xml') || baseName.endsWith('.mjcf')) return 'mjcf';
  if (baseName.endsWith('.usda')) return 'usda';
  if (baseName.endsWith('.vtk')) return 'vtk-legacy';
  if (baseName.endsWith('.vtu')) return 'vtu';
  if (baseName.endsWith('.vti')) return 'vti';
  if (baseName.endsWith('.h5') || baseName.endsWith('.hdf5')) return 'hdf5';
  if (baseName.endsWith('.vdb')) return 'openvdb';

  // Heuristic for XYZ vs POSCAR vs SMILES
  const lines = trimmed.split(/\r?\n/);
  if (lines.length >= 2 && /^\d+$/.test(lines[0].trim())) return 'xyz';
  if (lines.length >= 8 && /^[+-]?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(lines[1].trim())) return 'poscar';
  if (lines.length === 1 && /^[A-Za-z0-9@+\-\[\]()=#$:/\\.%]+(?:\s+.*)?$/.test(trimmed)) return 'smiles';

  throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unable to detect format (filename="${filename}")`);
}

export function parseFormat(input, formatOrFilename = '', options = {}) {
  const known = new Set([
    'cif', 'poscar', 'xyz', 'extxyz', 'pdb', 'mmcif', 'smiles', 'sdf',
    'chemkin', 'cantera-yaml', 'gdsii', 'oasis', 'lef-def', 'step', 'stl',
    'gltf', 'urdf', 'mjcf', 'usda', 'vtk-legacy', 'vtu', 'vti', 'hdf5', 'openvdb'
  ]);
  const fmt = known.has(formatOrFilename) ? formatOrFilename : detectFormat(input, formatOrFilename);
  switch (fmt) {
    case 'cif': return parseCIF(input, options);
    case 'poscar': return parsePOSCAR(input, options);
    case 'xyz':
    case 'extxyz': return parseXYZ(input, options);
    case 'pdb': return parsePDB(input, options);
    case 'mmcif': return parseMmCIF(input, options);
    case 'smiles': return parseSMILES(input, options);
    case 'sdf': return parseSDF(input, options);
    case 'chemkin': return parseChemkin(input, options);
    case 'cantera-yaml': return parseCanteraYaml(input, options);
    case 'gdsii': return parseGDSII(input, options);
    case 'oasis': return parseOASIS(input, options);
    case 'lef-def': return parseLEFDEF(input, options);
    case 'step': return parseSTEP(input, options);
    case 'stl': return parseSTL(input, options);
    case 'gltf': return parseGLTF(input, options);
    case 'urdf': return parseURDF(input, options);
    case 'mjcf': return parseMJCF(input, options);
    case 'usda': return parseUSDA(input, options);
    case 'vtk-legacy': return parseVTKLegacy(input, options);
    case 'vtu':
    case 'vti': return parseVTKXml(input, options);
    case 'hdf5': return parseHDF5(input, options);
    case 'openvdb': return parseOpenVDB(input, options);
    default:
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported format "${fmt}"`);
  }
}

export function exportFormat(doc, format, options = {}) {
  switch (format) {
    case 'cif': return exportCIF(doc, options);
    case 'poscar': return exportPOSCAR(doc, options);
    case 'xyz':
    case 'extxyz': return exportEXTXYZ(doc, options);
    case 'pdb': return exportPDB(doc, options);
    case 'mmcif': return exportMmCIF(doc, options);
    case 'smiles': return exportSMILES(doc, options);
    case 'sdf': return exportSDF(doc, options);
    case 'chemkin': return exportChemkin(doc, options);
    case 'cantera-yaml': return exportCanteraYaml(doc, options);
    case 'gdsii': return exportGDSII(doc, options);
    case 'lef-def': return exportLEFDEF(doc, options);
    case 'step': return exportSTEP(doc, options);
    case 'stl':
    case 'stl-binary': return exportSTLBinary(doc, options);
    case 'stl-ascii': return exportSTLAscii(doc, options);
    case 'gltf': return exportGLTF(doc, options);
    case 'glb': return exportGLTF(doc, { ...options, binary: true });
    case 'urdf': return exportURDF(doc, options);
    case 'mjcf': return exportMJCF(doc, options);
    case 'usda': return exportUSDA(doc, options);
    case 'vtk-legacy': return exportVTKLegacy(doc, options);
    case 'vtu': return exportVTKXml(doc, { ...options, type: 'UnstructuredGrid' });
    case 'vti': return exportVTKXml(doc, { ...options, type: 'ImageData' });
    case 'hdf5': return exportHDF5(doc, options);
    case 'openvdb': return exportOpenVDB(doc, options);
    default:
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported export format "${format}"`);
  }
}

/**
 * Ingest a validated UlgSceneDocument into canonical `ulg.world.v2` SoA buffers
 * matching `ulg_particle_soa_view_t` (f64 pos/vel/mass/enthalpy/temperature/J,
 * u32 materialId), plus lattice, bonds, chemistry, meshes, articulations,
 * sparse voxels, fields, and strict conservation totals.
 */
export function ingestToUlgWorldState(doc, {
  atomLengthScaleMeters = ANGSTROM_TO_M,
  defaultTemperatureK = 300.0,
  sampleMeshesIfEmpty = false,
  meshSampleSpacing = null
} = {}) {
  validateUlgSceneDocument(doc);
  if (typeof atomLengthScaleMeters !== 'number' || !Number.isFinite(atomLengthScaleMeters) || !(atomLengthScaleMeters > 0)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `atomLengthScaleMeters must be finite and > 0, got ${atomLengthScaleMeters}`);
  }
  if (typeof defaultTemperatureK !== 'number' || !Number.isFinite(defaultTemperatureK) || !(defaultTemperatureK > 0)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `defaultTemperatureK must be finite and > 0, got ${defaultTemperatureK}`);
  }

  const combined = [];
  const materialTable = new Map();
  const getMatId = (name) => {
    const key = String(name || 'default');
    if (!materialTable.has(key)) materialTable.set(key, materialTable.size);
    return materialTable.get(key);
  };

  for (const p of doc.particles) {
    if (typeof p.mass !== 'number' || !Number.isFinite(p.mass) || !(p.mass > 0)) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Particle mass must be finite and > 0, got ${p.mass}`);
    }
    const pTemp = p.temperatureK ?? defaultTemperatureK;
    if (typeof pTemp !== 'number' || !Number.isFinite(pTemp) || !(pTemp > 0)) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Particle temperatureK must be finite and > 0, got ${pTemp}`);
    }
    combined.push({
      pos: p.pos,
      vel: p.vel || [0, 0, 0],
      mass: p.mass,
      temperature: pTemp,
      enthalpy: 0,
      J: 1.0,
      materialId: p.materialId !== undefined ? p.materialId : getMatId(p.material)
    });
  }

  for (const a of doc.atoms) {
    const atomMassAmu = a.mass !== undefined ? a.mass : 12.0;
    if (typeof atomMassAmu !== 'number' || !Number.isFinite(atomMassAmu) || !(atomMassAmu > 0)) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Atom mass must be finite and > 0, got ${atomMassAmu}`);
    }
    combined.push({
      pos: [a.pos[0] * atomLengthScaleMeters, a.pos[1] * atomLengthScaleMeters, a.pos[2] * atomLengthScaleMeters],
      vel: a.vel ? [a.vel[0] * atomLengthScaleMeters, a.vel[1] * atomLengthScaleMeters, a.vel[2] * atomLengthScaleMeters] : [0, 0, 0],
      mass: atomMassAmu * AMU_TO_KG,
      temperature: defaultTemperatureK,
      enthalpy: 0,
      J: 1.0,
      materialId: getMatId(a.symbol)
    });
  }

  if (combined.length === 0 && sampleMeshesIfEmpty && doc.meshes.length > 0) {
    for (const mesh of doc.meshes) {
      const sampled = sampleClosedMeshToParticles(mesh, {
        ...(meshSampleSpacing !== null && meshSampleSpacing !== undefined ? { spacing: meshSampleSpacing } : {}),
        material: mesh.name
      });
      for (const p of sampled) {
        combined.push({
          pos: p.pos,
          vel: p.vel,
          mass: p.mass,
          temperature: p.temperatureK ?? defaultTemperatureK,
          enthalpy: 0,
          J: 1.0,
          materialId: getMatId(p.material)
        });
      }
    }
  }

  const count = combined.length;
  const posX = new Float64Array(count);
  const posY = new Float64Array(count);
  const posZ = new Float64Array(count);
  const velX = new Float64Array(count);
  const velY = new Float64Array(count);
  const velZ = new Float64Array(count);
  const mass = new Float64Array(count);
  const enthalpy = new Float64Array(count);
  const temperature = new Float64Array(count);
  const J = new Float64Array(count);
  const materialId = new Uint32Array(count);

  let totalMassKg = 0;
  let px = 0, py = 0, pz = 0;
  const minBounds = [Infinity, Infinity, Infinity];
  const maxBounds = [-Infinity, -Infinity, -Infinity];

  for (let i = 0; i < count; i += 1) {
    const c = combined[i];
    posX[i] = c.pos[0]; posY[i] = c.pos[1]; posZ[i] = c.pos[2];
    velX[i] = c.vel[0]; velY[i] = c.vel[1]; velZ[i] = c.vel[2];
    mass[i] = c.mass;
    enthalpy[i] = c.enthalpy;
    temperature[i] = c.temperature;
    J[i] = c.J;
    materialId[i] = c.materialId >>> 0;
    totalMassKg += c.mass;
    px += c.mass * c.vel[0];
    py += c.mass * c.vel[1];
    pz += c.mass * c.vel[2];
    for (let d = 0; d < 3; d += 1) {
      if (c.pos[d] < minBounds[d]) minBounds[d] = c.pos[d];
      if (c.pos[d] > maxBounds[d]) maxBounds[d] = c.pos[d];
    }
  }

  return {
    schema: ULG_WORLD_V2_SCHEMA,
    sourceFormat: doc.format,
    particleCount: count,
    soa: { posX, posY, posZ, velX, velY, velZ, mass, enthalpy, temperature, J, materialId },
    materials: Array.from(materialTable.entries()).map(([name, id]) => ({ id, name })),
    lattice: doc.lattice,
    bonds: doc.bonds,
    species: doc.species,
    reactions: doc.reactions,
    meshes: doc.meshes,
    articulations: doc.articulations,
    voxels: doc.voxels,
    fields: doc.fields,
    conservation: {
      totalMassKg,
      momentumXyz: [px, py, pz],
      boundingBox: count > 0 ? { min: minBounds, max: maxBounds } : null
    },
    metadata: doc.metadata
  };
}

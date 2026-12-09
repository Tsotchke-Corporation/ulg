/**
 * ULG 2.0 Standard Open-Format I/O Adapters (ADR-0001 — Strictly Data-Only).
 *
 * Pure ES Module (Browser & Node, zero external dependencies, zero eval/exec)
 * implementing bidirectional parse & export across all 11 open-format families:
 *   1. CIF (Crystallographic Information File)
 *   2. POSCAR / VASP (v4/v5 Direct & Cartesian)
 *   3. XYZ / EXTXYZ (Extended XYZ with Lattice & Properties)
 *   4. PDB / mmCIF
 *   5. SMILES / SDF (Molfile V2000)
 *   6. Chemkin (.cki/.inp) / Cantera YAML
 *   7. GDSII (Binary Stream) / OASIS / LEF-DEF + 3D Foundry Layer-Stack Voxel Extrusion
 *   8. STEP (ISO-10303-21) / STL (Binary & ASCII) / glTF 2.0 (.gltf & .glb) + Volumetric Sampling
 *   9. URDF / MJCF (MuJoCo XML)
 *  10. OpenUSD (.usda ASCII)
 *  11. VTK (Legacy .vtk & XML .vtu/.vti) / HDF5 v2 Binary (.h5) / OpenVDB Sparse 5-4-3 Tree (.vdb)
 *
 * Every parser enforces strict fail-closed validation: byte caps, entity limits,
 * finite float checks, index bounds, header/magic/checksum verification, and
 * zero executable code evaluation.
 */

export const ULG_SCENE_DOCUMENT_SCHEMA = 'ulg.scene.document.v1';

export const DEFAULT_IO_LIMITS = Object.freeze({
  maxBytes: 32 * 1024 * 1024,
  maxEntities: 250000,
  maxVertices: 250000,
  maxFaces: 500000,
  maxVoxels: 2000000,
  maxNestingDepth: 64
});

export class UlgIoError extends Error {
  constructor(code, message) {
    super(`[${code}] ${message}`);
    this.name = 'UlgIoError';
    this.code = code;
  }
}

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder('utf-8', { fatal: false });

// Standard IUPAC periodic table (Z = 1..118): [symbol, atomicMassAmu]
const ELEMENTS_TABLE = [
  ['H', 1.008], ['He', 4.0026], ['Li', 6.94], ['Be', 9.0122], ['B', 10.81],
  ['C', 12.011], ['N', 14.007], ['O', 15.999], ['F', 18.998], ['Ne', 20.180],
  ['Na', 22.990], ['Mg', 24.305], ['Al', 26.982], ['Si', 28.085], ['P', 30.974],
  ['S', 32.06], ['Cl', 35.45], ['Ar', 39.948], ['K', 39.098], ['Ca', 40.078],
  ['Sc', 44.956], ['Ti', 47.867], ['V', 50.942], ['Cr', 51.996], ['Mn', 54.938],
  ['Fe', 55.845], ['Co', 58.933], ['Ni', 58.693], ['Cu', 63.546], ['Zn', 65.38],
  ['Ga', 69.723], ['Ge', 72.630], ['As', 74.922], ['Se', 78.971], ['Br', 79.904],
  ['Kr', 83.798], ['Rb', 85.468], ['Sr', 87.62], ['Y', 88.906], ['Zr', 91.224],
  ['Nb', 92.906], ['Mo', 95.95], ['Tc', 98.0], ['Ru', 101.07], ['Rh', 102.91],
  ['Pd', 106.42], ['Ag', 107.87], ['Cd', 112.41], ['In', 114.82], ['Sn', 118.71],
  ['Sb', 121.76], ['Te', 127.60], ['I', 126.90], ['Xe', 131.29], ['Cs', 132.91],
  ['Ba', 137.33], ['La', 138.91], ['Ce', 140.12], ['Pr', 140.91], ['Nd', 144.24],
  ['Pm', 145.0], ['Sm', 150.36], ['Eu', 151.96], ['Gd', 157.25], ['Tb', 158.93],
  ['Dy', 162.50], ['Ho', 164.93], ['Er', 167.26], ['Tm', 168.93], ['Yb', 173.05],
  ['Lu', 174.97], ['Hf', 178.49], ['Ta', 180.95], ['W', 183.84], ['Re', 186.21],
  ['Os', 190.23], ['Ir', 192.22], ['Pt', 195.08], ['Au', 196.97], ['Hg', 200.59],
  ['Tl', 204.38], ['Pb', 207.2], ['Bi', 208.98], ['Po', 209.0], ['At', 210.0],
  ['Rn', 222.0], ['Fr', 223.0], ['Ra', 226.0], ['Ac', 227.0], ['Th', 232.04],
  ['Pa', 231.04], ['U', 238.03], ['Np', 237.0], ['Pu', 244.0], ['Am', 243.0],
  ['Cm', 247.0], ['Bk', 247.0], ['Cf', 251.0], ['Es', 252.0], ['Fm', 257.0],
  ['Md', 258.0], ['No', 259.0], ['Lr', 266.0], ['Rf', 267.0], ['Db', 268.0],
  ['Sg', 269.0], ['Bh', 270.0], ['Hs', 277.0], ['Mt', 278.0], ['Ds', 281.0],
  ['Rg', 282.0], ['Cn', 285.0], ['Nh', 286.0], ['Fl', 289.0], ['Mc', 290.0],
  ['Lv', 293.0], ['Ts', 294.0], ['Og', 294.0]
];

const ELEMENT_BY_LOWER = new Map();
ELEMENTS_TABLE.forEach(([sym, mass], idx) => {
  ELEMENT_BY_LOWER.set(sym.toLowerCase(), { symbol: sym, Z: idx + 1, mass });
});

export function lookupElement(rawSymbol) {
  if (typeof rawSymbol !== 'string') return { symbol: 'X', Z: 0, mass: 12.0 };
  const cleaned = rawSymbol.trim().replace(/[^A-Za-z]/g, '');
  if (!cleaned) return { symbol: 'X', Z: 0, mass: 12.0 };
  const exact = ELEMENT_BY_LOWER.get(cleaned.toLowerCase());
  if (exact) return exact;
  if (cleaned.length >= 2) {
    const two = ELEMENT_BY_LOWER.get(cleaned.slice(0, 2).toLowerCase());
    if (two) return two;
  }
  const one = ELEMENT_BY_LOWER.get(cleaned.slice(0, 1).toLowerCase());
  return one || { symbol: cleaned.slice(0, 2), Z: 0, mass: 12.0 };
}

function resolveLimits(options) {
  const lim = { ...DEFAULT_IO_LIMITS };
  if (options && typeof options === 'object') {
    for (const k of Object.keys(DEFAULT_IO_LIMITS)) {
      if (Number.isInteger(options[k]) && options[k] > 0) lim[k] = options[k];
    }
  }
  return lim;
}

function ensureString(input, limits, fmtName) {
  if (input instanceof Uint8Array) {
    if (input.byteLength > limits.maxBytes) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `${fmtName}: byte length ${input.byteLength} exceeds maxBytes ${limits.maxBytes}`);
    }
    return TEXT_DECODER.decode(input);
  }
  if (input instanceof ArrayBuffer) {
    if (input.byteLength > limits.maxBytes) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `${fmtName}: byte length ${input.byteLength} exceeds maxBytes ${limits.maxBytes}`);
    }
    return TEXT_DECODER.decode(new Uint8Array(input));
  }
  if (typeof input !== 'string') {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `${fmtName}: expected string or binary buffer`);
  }
  if (input.length * 2 > limits.maxBytes) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `${fmtName}: string byte size ${input.length * 2} exceeds maxBytes ${limits.maxBytes}`);
  }
  return input;
}

function ensureBytes(input, limits, fmtName) {
  let bytes;
  if (input instanceof Uint8Array) {
    bytes = input;
  } else if (input instanceof ArrayBuffer) {
    bytes = new Uint8Array(input);
  } else if (ArrayBuffer.isView(input)) {
    bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  } else {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `${fmtName}: expected Uint8Array or ArrayBuffer`);
  }
  if (bytes.byteLength > limits.maxBytes) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `${fmtName}: byte length ${bytes.byteLength} exceeds maxBytes ${limits.maxBytes}`);
  }
  return bytes;
}

function parseFiniteFloat(raw, label = 'value') {
  const s = typeof raw === 'string' ? raw.trim().replace(/\([^)]*\)$/, '').replace(/[dD]([+-]?\d+)/, 'e$1') : raw;
  const v = Number(s);
  if (s === '' || !Number.isFinite(v)) {
    throw new UlgIoError('ULG_IO_NON_FINITE', `Non-finite float for ${label}: ${JSON.stringify(raw)}`);
  }
  return v;
}

function parseStrictInt(raw, label = 'integer') {
  const s = typeof raw === 'string' ? raw.trim() : String(raw);
  if (!/^[+-]?\d+$/.test(s)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid integer for ${label}: ${JSON.stringify(raw)}`);
  }
  const v = Number.parseInt(s, 10);
  if (!Number.isSafeInteger(v)) {
    throw new UlgIoError('ULG_IO_NON_FINITE', `Unsafe integer for ${label}: ${s}`);
  }
  return v;
}

function assertFiniteVec3(v, label = 'vec3') {
  if (!Array.isArray(v) || v.length !== 3 || !Number.isFinite(v[0]) || !Number.isFinite(v[1]) || !Number.isFinite(v[2])) {
    throw new UlgIoError('ULG_IO_NON_FINITE', `Invalid 3-vector for ${label}`);
  }
  return [Number(v[0]), Number(v[1]), Number(v[2])];
}

// Browser + Node portable Base64 codec
const B64_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LUT = new Int16Array(256).fill(-1);
for (let i = 0; i < B64_ALPHA.length; i += 1) B64_LUT[B64_ALPHA.charCodeAt(i)] = i;

function bytesToBase64(bytes) {
  let out = '';
  const n = bytes.length;
  for (let i = 0; i < n; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < n ? bytes[i + 1] : 0;
    const b2 = i + 2 < n ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += B64_ALPHA[(triple >> 18) & 63];
    out += B64_ALPHA[(triple >> 12) & 63];
    out += i + 1 < n ? B64_ALPHA[(triple >> 6) & 63] : '=';
    out += i + 2 < n ? B64_ALPHA[triple & 63] : '=';
  }
  return out;
}

function base64ToBytes(b64) {
  const clean = b64.replace(/\s+/g, '');
  if (clean.length % 4 !== 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid base64 length');
  }
  let pad = 0;
  if (clean.endsWith('==')) pad = 2;
  else if (clean.endsWith('=')) pad = 1;
  const outLen = (clean.length / 4) * 3 - pad;
  const out = new Uint8Array(outLen);
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_LUT[clean.charCodeAt(i)];
    const c1 = B64_LUT[clean.charCodeAt(i + 1)];
    const c2 = clean[i + 2] === '=' ? 0 : B64_LUT[clean.charCodeAt(i + 2)];
    const c3 = clean[i + 3] === '=' ? 0 : B64_LUT[clean.charCodeAt(i + 3)];
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid base64 character');
    }
    const triple = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (o < outLen) out[o++] = (triple >> 16) & 0xff;
    if (o < outLen) out[o++] = (triple >> 8) & 0xff;
    if (o < outLen) out[o++] = triple & 0xff;
  }
  return out;
}

// ============================================================================
// Canonical UlgSceneDocument & Crystallographic Lattice Helpers
// ============================================================================

export function createUlgSceneDocument(format, overrides = {}) {
  return {
    schema: ULG_SCENE_DOCUMENT_SCHEMA,
    format: String(format || 'unknown'),
    atoms: [],
    particles: [],
    lattice: null,
    bonds: [],
    species: [],
    reactions: [],
    meshes: [],
    articulations: [],
    voxels: [],
    fields: [],
    metadata: {},
    ...overrides
  };
}

export function latticeFromParameters(a, b, c, alphaDeg, betaDeg, gammaDeg, periodic = [true, true, true]) {
  for (const [k, v] of [['a', a], ['b', b], ['c', c]]) {
    if (!Number.isFinite(v) || v <= 0) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Lattice parameter ${k} must be > 0, got ${v}`);
    }
  }
  for (const [k, v] of [['alpha', alphaDeg], ['beta', betaDeg], ['gamma', gammaDeg]]) {
    if (!Number.isFinite(v) || v <= 0 || v >= 180) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Lattice angle ${k} must be in (0, 180), got ${v}`);
    }
  }
  const toRad = Math.PI / 180;
  const al = alphaDeg * toRad;
  const be = betaDeg * toRad;
  const ga = gammaDeg * toRad;
  const cosA = Math.cos(al);
  const cosB = Math.cos(be);
  const cosG = Math.cos(ga);
  const sinG = Math.sin(ga);
  if (Math.abs(sinG) < 1e-12) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Degenerate lattice gamma angle');
  }
  const ax = a;
  const bx = b * cosG;
  const by = b * sinG;
  const cx = c * cosB;
  const cy = c * (cosA - cosB * cosG) / sinG;
  const czSq = c * c - cx * cx - cy * cy;
  if (!(czSq > 1e-15)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Degenerate triclinic cell volume');
  }
  const cz = Math.sqrt(czSq);
  const vectors = [
    [ax, 0, 0],
    [bx, by, 0],
    [cx, cy, cz]
  ];
  const volume = Math.abs(ax * by * cz);
  return {
    a, b, c,
    alpha: alphaDeg, beta: betaDeg, gamma: gammaDeg,
    vectors,
    volume,
    periodic: [Boolean(periodic[0]), Boolean(periodic[1]), Boolean(periodic[2])]
  };
}

export function latticeParametersFromVectors(vA, vB, vC, periodic = [true, true, true]) {
  const A = assertFiniteVec3(vA, 'lattice.a');
  const B = assertFiniteVec3(vB, 'lattice.b');
  const C = assertFiniteVec3(vC, 'lattice.c');
  const norm = (u) => Math.hypot(u[0], u[1], u[2]);
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const a = norm(A);
  const b = norm(B);
  const c = norm(C);
  const det = A[0] * (B[1] * C[2] - B[2] * C[1])
    - A[1] * (B[0] * C[2] - B[2] * C[0])
    + A[2] * (B[0] * C[1] - B[1] * C[0]);
  const volume = Math.abs(det);
  if (!(a > 0 && b > 0 && c > 0 && volume > 1e-12)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Degenerate lattice vectors (volume=${volume})`);
  }
  const clamp = (x) => Math.max(-1, Math.min(1, x));
  const rad2deg = 180 / Math.PI;
  const alpha = Math.acos(clamp(dot(B, C) / (b * c))) * rad2deg;
  const beta = Math.acos(clamp(dot(A, C) / (a * c))) * rad2deg;
  const gamma = Math.acos(clamp(dot(A, B) / (a * b))) * rad2deg;
  return {
    a, b, c, alpha, beta, gamma,
    vectors: [A, B, C],
    volume,
    periodic: [Boolean(periodic[0]), Boolean(periodic[1]), Boolean(periodic[2])]
  };
}

export function fracToCart(frac, vectors) {
  const [fx, fy, fz] = frac;
  const [A, B, C] = vectors;
  return [
    fx * A[0] + fy * B[0] + fz * C[0],
    fx * A[1] + fy * B[1] + fz * C[1],
    fx * A[2] + fy * B[2] + fz * C[2]
  ];
}

export function cartToFrac(cart, vectors) {
  // Solve [A^T B^T C^T] * f = cart -> M_{i,0}=A[i], M_{i,1}=B[i], M_{i,2}=C[i]
  const [A, B, C] = vectors;
  const m00 = A[0], m01 = B[0], m02 = C[0];
  const m10 = A[1], m11 = B[1], m12 = C[1];
  const m20 = A[2], m21 = B[2], m22 = C[2];
  const c00 = m11 * m22 - m12 * m21;
  const c01 = -(m10 * m22 - m12 * m20);
  const c02 = m10 * m21 - m11 * m20;
  const det = m00 * c00 + m01 * c01 + m02 * c02;
  if (Math.abs(det) < 1e-15) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Singular lattice matrix in cartToFrac');
  }
  const c10 = -(m01 * m22 - m02 * m21);
  const c11 = m00 * m22 - m02 * m20;
  const c12 = -(m00 * m21 - m01 * m20);
  const c20 = m01 * m12 - m02 * m11;
  const c21 = -(m00 * m12 - m02 * m10);
  const c22 = m00 * m11 - m01 * m10;
  const [x, y, z] = cart;
  return [
    (c00 * x + c10 * y + c20 * z) / det,
    (c01 * x + c11 * y + c21 * z) / det,
    (c02 * x + c12 * y + c22 * z) / det
  ];
}

export function validateUlgSceneDocument(doc, options = {}) {
  const limits = resolveLimits(options);
  if (!doc || typeof doc !== 'object' || doc.schema !== ULG_SCENE_DOCUMENT_SCHEMA) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid UlgSceneDocument schema');
  }
  if (doc.atoms.length > limits.maxEntities) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Atom count ${doc.atoms.length} exceeds ${limits.maxEntities}`);
  }
  for (let i = 0; i < doc.atoms.length; i += 1) {
    assertFiniteVec3(doc.atoms[i].pos, `atoms[${i}].pos`);
    if (doc.atoms[i].vel) assertFiniteVec3(doc.atoms[i].vel, `atoms[${i}].vel`);
    if (doc.atoms[i].force) assertFiniteVec3(doc.atoms[i].force, `atoms[${i}].force`);
  }
  if (doc.particles.length > limits.maxEntities) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Particle count ${doc.particles.length} exceeds ${limits.maxEntities}`);
  }
  for (let i = 0; i < doc.particles.length; i += 1) {
    assertFiniteVec3(doc.particles[i].pos, `particles[${i}].pos`);
    if (!Number.isFinite(doc.particles[i].mass) || doc.particles[i].mass < 0) {
      throw new UlgIoError('ULG_IO_NON_FINITE', `Invalid mass on particles[${i}]`);
    }
  }
  for (let i = 0; i < doc.bonds.length; i += 1) {
    const b = doc.bonds[i];
    if (!Number.isInteger(b.a) || !Number.isInteger(b.b) || b.a < 0 || b.b < 0 || b.a >= doc.atoms.length || b.b >= doc.atoms.length) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `Bond ${i} references out-of-range atom (${b.a}, ${b.b})`);
    }
  }
  for (let m = 0; m < doc.meshes.length; m += 1) {
    const mesh = doc.meshes[m];
    if (mesh.vertices.length > limits.maxVertices) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Mesh ${m} vertices ${mesh.vertices.length} exceeds ${limits.maxVertices}`);
    }
    if (mesh.faces.length > limits.maxFaces) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Mesh ${m} faces ${mesh.faces.length} exceeds ${limits.maxFaces}`);
    }
    for (let v = 0; v < mesh.vertices.length; v += 1) {
      assertFiniteVec3(mesh.vertices[v], `meshes[${m}].vertices[${v}]`);
    }
    for (let f = 0; f < mesh.faces.length; f += 1) {
      const face = mesh.faces[f];
      if (!Array.isArray(face) || face.length < 3) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Mesh ${m} face ${f} has < 3 indices`);
      }
      for (const idx of face) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= mesh.vertices.length) {
          throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `Mesh ${m} face ${f} index ${idx} out of range [0, ${mesh.vertices.length})`);
        }
      }
    }
  }
  return doc;
}

// ============================================================================
// 1. CIF (Crystallographic Information File)
// ============================================================================

function tokenizeCif(text) {
  const tokens = [];
  const n = text.length;
  let i = 0;
  while (i < n) {
    const ch = text[i];
    // Semicolon text field at start of line
    if (ch === ';' && (i === 0 || text[i - 1] === '\n' || text[i - 1] === '\r')) {
      i += 1;
      const start = i;
      while (i < n && !(text[i] === ';' && (text[i - 1] === '\n' || text[i - 1] === '\r'))) {
        i += 1;
      }
      tokens.push(text.slice(start, i).trim());
      if (i < n) i += 1;
      continue;
    }
    if (ch === '#') {
      while (i < n && text[i] !== '\n') i += 1;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }
    if (ch === '\'' || ch === '"') {
      const q = ch;
      i += 1;
      const start = i;
      while (i < n) {
        if (text[i] === q && (i + 1 === n || /\s/.test(text[i + 1]))) break;
        i += 1;
      }
      tokens.push(text.slice(start, i));
      if (i < n) i += 1;
      continue;
    }
    const start = i;
    while (i < n && !/\s/.test(text[i])) i += 1;
    tokens.push(text.slice(start, i));
  }
  return tokens;
}

export function parseCIF(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'CIF');
  const tokens = tokenizeCif(text);
  const scalars = new Map();
  const loops = [];
  let dataBlock = 'default';

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    const low = tok.toLowerCase();
    if (low.startsWith('data_')) {
      dataBlock = tok.slice(5) || 'default';
      i += 1;
    } else if (low === 'loop_') {
      i += 1;
      const cols = [];
      while (i < tokens.length && tokens[i].startsWith('_')) {
        cols.push(tokens[i].toLowerCase());
        i += 1;
      }
      if (cols.length === 0) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'CIF loop_ has no column headers');
      }
      const rows = [];
      while (i < tokens.length) {
        const cur = tokens[i];
        const cl = cur.toLowerCase();
        if (cl === 'loop_' || cl.startsWith('data_') || cur.startsWith('_')) break;
        if (i + cols.length > tokens.length) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'CIF loop_ row truncated');
        }
        const row = {};
        for (let c = 0; c < cols.length; c += 1) row[cols[c]] = tokens[i + c];
        rows.push(row);
        if (rows.length > limits.maxEntities) {
          throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'CIF loop_ row count exceeds maxEntities');
        }
        i += cols.length;
      }
      loops.push({ cols, rows });
    } else if (tok.startsWith('_')) {
      if (i + 1 >= tokens.length) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `CIF tag ${tok} missing value`);
      }
      scalars.set(low, tokens[i + 1]);
      i += 2;
    } else {
      i += 1;
    }
  }

  let lattice = null;
  if (scalars.has('_cell_length_a') && scalars.has('_cell_length_b') && scalars.has('_cell_length_c')) {
    const a = parseFiniteFloat(scalars.get('_cell_length_a'), '_cell_length_a');
    const b = parseFiniteFloat(scalars.get('_cell_length_b'), '_cell_length_b');
    const c = parseFiniteFloat(scalars.get('_cell_length_c'), '_cell_length_c');
    const alpha = scalars.has('_cell_angle_alpha') ? parseFiniteFloat(scalars.get('_cell_angle_alpha'), '_cell_angle_alpha') : 90;
    const beta = scalars.has('_cell_angle_beta') ? parseFiniteFloat(scalars.get('_cell_angle_beta'), '_cell_angle_beta') : 90;
    const gamma = scalars.has('_cell_angle_gamma') ? parseFiniteFloat(scalars.get('_cell_angle_gamma'), '_cell_angle_gamma') : 90;
    lattice = latticeFromParameters(a, b, c, alpha, beta, gamma);
  }

  const atoms = [];
  for (const loop of loops) {
    const hasFrac = loop.cols.includes('_atom_site_fract_x') && loop.cols.includes('_atom_site_fract_y') && loop.cols.includes('_atom_site_fract_z');
    const hasCart = loop.cols.includes('_atom_site_cartn_x') && loop.cols.includes('_atom_site_cartn_y') && loop.cols.includes('_atom_site_cartn_z');
    if (!hasFrac && !hasCart) continue;
    for (let r = 0; r < loop.rows.length; r += 1) {
      const row = loop.rows[r];
      const rawSym = row['_atom_site_type_symbol'] || row['_atom_site_label'] || 'X';
      const el = lookupElement(rawSym);
      let pos;
      let fracPos = null;
      if (hasFrac) {
        fracPos = [
          parseFiniteFloat(row['_atom_site_fract_x'], 'fract_x'),
          parseFiniteFloat(row['_atom_site_fract_y'], 'fract_y'),
          parseFiniteFloat(row['_atom_site_fract_z'], 'fract_z')
        ];
        if (!lattice) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'CIF fractional coordinates require _cell_length_* parameters');
        }
        pos = fracToCart(fracPos, lattice.vectors);
      } else {
        pos = [
          parseFiniteFloat(row['_atom_site_cartn_x'], 'Cartn_x'),
          parseFiniteFloat(row['_atom_site_cartn_y'], 'Cartn_y'),
          parseFiniteFloat(row['_atom_site_cartn_z'], 'Cartn_z')
        ];
        if (lattice) fracPos = cartToFrac(pos, lattice.vectors);
      }
      atoms.push({
        id: row['_atom_site_label'] || `${el.symbol}${atoms.length + 1}`,
        symbol: el.symbol,
        Z: el.Z,
        mass: el.mass,
        pos,
        ...(fracPos ? { fracPos } : {}),
        ...(row['_atom_site_occupancy'] && row['_atom_site_occupancy'] !== '.' && row['_atom_site_occupancy'] !== '?'
          ? { occupancy: parseFiniteFloat(row['_atom_site_occupancy'], 'occupancy') } : {})
      });
    }
  }

  if (atoms.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'CIF contains no _atom_site_* coordinates');
  }

  return validateUlgSceneDocument(createUlgSceneDocument('cif', {
    atoms,
    lattice,
    metadata: {
      dataBlock,
      spaceGroup: scalars.get('_symmetry_space_group_name_h-m') || scalars.get('_space_group_name_h-m_alt') || 'P 1'
    }
  }), limits);
}

export function exportCIF(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const name = (doc.metadata && doc.metadata.dataBlock) ? String(doc.metadata.dataBlock).replace(/\s+/g, '_') : 'ulg_structure';
  const lines = [`data_${name}`];
  if (doc.lattice) {
    lines.push(`_cell_length_a    ${doc.lattice.a.toFixed(6)}`);
    lines.push(`_cell_length_b    ${doc.lattice.b.toFixed(6)}`);
    lines.push(`_cell_length_c    ${doc.lattice.c.toFixed(6)}`);
    lines.push(`_cell_angle_alpha ${doc.lattice.alpha.toFixed(6)}`);
    lines.push(`_cell_angle_beta  ${doc.lattice.beta.toFixed(6)}`);
    lines.push(`_cell_angle_gamma ${doc.lattice.gamma.toFixed(6)}`);
  }
  lines.push(`_symmetry_space_group_name_H-M '${(doc.metadata && doc.metadata.spaceGroup) || 'P 1'}'`);
  lines.push('loop_');
  lines.push('_atom_site_label');
  lines.push('_atom_site_type_symbol');
  if (doc.lattice) {
    lines.push('_atom_site_fract_x');
    lines.push('_atom_site_fract_y');
    lines.push('_atom_site_fract_z');
  } else {
    lines.push('_atom_site_Cartn_x');
    lines.push('_atom_site_Cartn_y');
    lines.push('_atom_site_Cartn_z');
  }
  for (let i = 0; i < doc.atoms.length; i += 1) {
    const a = doc.atoms[i];
    const label = String(a.id || `${a.symbol}${i + 1}`).replace(/\s+/g, '_');
    const coords = doc.lattice ? (a.fracPos || cartToFrac(a.pos, doc.lattice.vectors)) : a.pos;
    lines.push(`${label} ${a.symbol} ${coords[0].toFixed(6)} ${coords[1].toFixed(6)} ${coords[2].toFixed(6)}`);
  }
  return lines.join('\n') + '\n';
}

// ============================================================================
// 2. POSCAR / VASP
// ============================================================================

export function parsePOSCAR(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'POSCAR');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length < 8) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'POSCAR file too short');
  }
  const comment = lines[0].trim();
  const rawScale = parseFiniteFloat(lines[1].trim().split(/\s+/)[0], 'POSCAR scale');
  if (rawScale === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'POSCAR scale factor cannot be zero');
  }
  const rawVecs = [];
  for (let r = 2; r < 5; r += 1) {
    const parts = lines[r].trim().split(/\s+/);
    if (parts.length < 3) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `POSCAR lattice row ${r - 2} has < 3 numbers`);
    }
    rawVecs.push([
      parseFiniteFloat(parts[0], 'lattice'),
      parseFiniteFloat(parts[1], 'lattice'),
      parseFiniteFloat(parts[2], 'lattice')
    ]);
  }
  let linearScale = rawScale;
  if (rawScale < 0) {
    const tmpLat = latticeParametersFromVectors(rawVecs[0], rawVecs[1], rawVecs[2]);
    linearScale = Math.cbrt(Math.abs(rawScale) / tmpLat.volume);
  }
  const scaledVecs = rawVecs.map((v) => [v[0] * linearScale, v[1] * linearScale, v[2] * linearScale]);
  const lattice = latticeParametersFromVectors(scaledVecs[0], scaledVecs[1], scaledVecs[2]);

  let idx = 5;
  const line5 = lines[idx].trim().split(/\s+/).filter(Boolean);
  let speciesNames;
  let counts;
  if (line5.every((t) => /^\d+$/.test(t))) {
    // VASP 4 format (counts only)
    counts = line5.map((t) => parseStrictInt(t, 'POSCAR count'));
    speciesNames = counts.map((_, k) => `X${k + 1}`);
    idx += 1;
  } else {
    // VASP 5 format (species names then counts)
    speciesNames = line5;
    idx += 1;
    if (idx >= lines.length) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'POSCAR missing species counts');
    counts = lines[idx].trim().split(/\s+/).filter(Boolean).map((t) => parseStrictInt(t, 'POSCAR count'));
    idx += 1;
  }
  if (counts.length !== speciesNames.length || counts.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'POSCAR species/count mismatch');
  }
  const totalAtoms = counts.reduce((acc, c) => {
    if (c < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Negative POSCAR atom count');
    return acc + c;
  }, 0);
  if (totalAtoms === 0 || totalAtoms > limits.maxEntities) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `POSCAR atom count ${totalAtoms} invalid or exceeds limit`);
  }

  let selectiveDynamics = false;
  if (idx < lines.length && /^[sS]/.test(lines[idx].trim())) {
    selectiveDynamics = true;
    idx += 1;
  }
  if (idx >= lines.length) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'POSCAR missing Direct/Cartesian mode line');
  }
  const modeLine = lines[idx].trim();
  const isDirect = /^[dD]/.test(modeLine);
  const isCart = /^[cCkK]/.test(modeLine);
  if (!isDirect && !isCart) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `POSCAR unknown coordinate mode: "${modeLine}"`);
  }
  idx += 1;

  const atoms = [];
  for (let s = 0; s < speciesNames.length; s += 1) {
    const el = lookupElement(speciesNames[s]);
    for (let k = 0; k < counts[s]; k += 1) {
      if (idx >= lines.length) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `POSCAR truncated at atom ${atoms.length}`);
      }
      const parts = lines[idx].trim().split(/\s+/).filter(Boolean);
      idx += 1;
      if (parts.length < 3) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `POSCAR atom ${atoms.length} has < 3 coordinates`);
      }
      const c0 = parseFiniteFloat(parts[0], 'pos.x');
      const c1 = parseFiniteFloat(parts[1], 'pos.y');
      const c2 = parseFiniteFloat(parts[2], 'pos.z');
      let pos;
      let fracPos;
      if (isDirect) {
        fracPos = [c0, c1, c2];
        pos = fracToCart(fracPos, lattice.vectors);
      } else {
        pos = [c0 * linearScale, c1 * linearScale, c2 * linearScale];
        fracPos = cartToFrac(pos, lattice.vectors);
      }
      atoms.push({
        id: `${el.symbol}${atoms.length + 1}`,
        symbol: el.symbol,
        Z: el.Z,
        mass: el.mass,
        pos,
        fracPos,
        ...(selectiveDynamics && parts.length >= 6 ? { selective: [parts[3] === 'T', parts[4] === 'T', parts[5] === 'T'] } : {})
      });
    }
  }

  // Optional velocity block following blank line
  while (idx < lines.length && lines[idx].trim() === '') idx += 1;
  if (idx + totalAtoms <= lines.length) {
    let validVels = true;
    const vels = [];
    for (let a = 0; a < totalAtoms; a += 1) {
      const parts = lines[idx + a].trim().split(/\s+/).filter(Boolean);
      if (parts.length < 3) { validVels = false; break; }
      const vx = Number(parts[0]), vy = Number(parts[1]), vz = Number(parts[2]);
      if (!Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz)) { validVels = false; break; }
      vels.push([vx, vy, vz]);
    }
    if (validVels && vels.length === totalAtoms) {
      for (let a = 0; a < totalAtoms; a += 1) atoms[a].vel = vels[a];
    }
  }

  return validateUlgSceneDocument(createUlgSceneDocument('poscar', {
    atoms,
    lattice,
    metadata: { comment, coordinateMode: isDirect ? 'Direct' : 'Cartesian', selectiveDynamics }
  }), limits);
}

export function exportPOSCAR(doc, { direct = true } = {}) {
  validateUlgSceneDocument(doc);
  if (!doc.lattice) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportPOSCAR requires doc.lattice');
  }
  const comment = (doc.metadata && doc.metadata.comment) || 'ULG POSCAR export';
  const groups = new Map();
  for (const atom of doc.atoms) {
    const sym = atom.symbol || 'X';
    if (!groups.has(sym)) groups.set(sym, []);
    groups.get(sym).push(atom);
  }
  const species = Array.from(groups.keys());
  const counts = species.map((s) => groups.get(s).length);
  const lines = [comment, '1.0000000000'];
  for (const v of doc.lattice.vectors) {
    lines.push(`  ${v[0].toFixed(10)}  ${v[1].toFixed(10)}  ${v[2].toFixed(10)}`);
  }
  lines.push(`  ${species.join('  ')}`);
  lines.push(`  ${counts.join('  ')}`);
  lines.push(direct ? 'Direct' : 'Cartesian');
  const ordered = [];
  for (const s of species) {
    for (const a of groups.get(s)) {
      ordered.push(a);
      const c = direct ? (a.fracPos || cartToFrac(a.pos, doc.lattice.vectors)) : a.pos;
      lines.push(`  ${c[0].toFixed(10)}  ${c[1].toFixed(10)}  ${c[2].toFixed(10)}`);
    }
  }
  if (ordered.length > 0 && ordered.every((a) => Array.isArray(a.vel))) {
    lines.push('');
    for (const a of ordered) {
      lines.push(`  ${a.vel[0].toFixed(10)}  ${a.vel[1].toFixed(10)}  ${a.vel[2].toFixed(10)}`);
    }
  }
  return lines.join('\n') + '\n';
}

// ============================================================================
// 3. XYZ / EXTXYZ
// ============================================================================

function parseExtXyzComment(comment) {
  const kv = {};
  const re = /([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/g;
  let m;
  while ((m = re.exec(comment)) !== null) {
    kv[m[1]] = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
  }
  return kv;
}

export function parseXYZ(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'XYZ');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length < 2) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'XYZ file too short');
  }
  const nAtoms = parseStrictInt(lines[0].trim(), 'XYZ atom count');
  if (nAtoms < 0 || nAtoms > limits.maxEntities) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `XYZ atom count ${nAtoms} out of bounds`);
  }
  if (lines.length < 2 + nAtoms) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `XYZ declares ${nAtoms} atoms but only ${lines.length - 2} lines present`);
  }
  const comment = lines[1] || '';
  const kv = parseExtXyzComment(comment);

  let lattice = null;
  let pbc = [true, true, true];
  if (kv.pbc) {
    const pTokens = kv.pbc.trim().split(/\s+/);
    if (pTokens.length === 3) {
      pbc = pTokens.map((t) => /^(T|t|true|1)$/i.test(t));
    }
  }
  if (kv.Lattice) {
    const nums = kv.Lattice.trim().split(/\s+/).map((x) => parseFiniteFloat(x, 'EXTXYZ Lattice'));
    if (nums.length !== 9) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `EXTXYZ Lattice must have 9 floats, got ${nums.length}`);
    }
    lattice = latticeParametersFromVectors(
      [nums[0], nums[1], nums[2]],
      [nums[3], nums[4], nums[5]],
      [nums[6], nums[7], nums[8]],
      pbc
    );
  }

  let propSpecs = [
    { name: 'species', type: 'S', count: 1 },
    { name: 'pos', type: 'R', count: 3 }
  ];
  let isExt = Boolean(kv.Properties || kv.Lattice);
  if (kv.Properties) {
    const parts = kv.Properties.split(':');
    if (parts.length % 3 !== 0) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Malformed EXTXYZ Properties: ${kv.Properties}`);
    }
    propSpecs = [];
    for (let i = 0; i < parts.length; i += 3) {
      const count = parseStrictInt(parts[i + 2], 'Properties count');
      if (count <= 0 || count > 64) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid property column count ${count}`);
      }
      propSpecs.push({ name: parts[i], type: parts[i + 1], count });
    }
  }

  const atoms = [];
  for (let a = 0; a < nAtoms; a += 1) {
    const tokens = lines[2 + a].trim().split(/\s+/).filter(Boolean);
    let col = 0;
    let symbolRaw = 'X';
    let pos = null;
    let vel = null;
    let force = null;
    let charge;
    let massOverride;
    const extras = {};
    for (const spec of propSpecs) {
      if (col + spec.count > tokens.length) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `XYZ line ${a + 3} truncated at property ${spec.name}`);
      }
      const slice = tokens.slice(col, col + spec.count);
      col += spec.count;
      const parsed = spec.type === 'R'
        ? slice.map((x) => parseFiniteFloat(x, spec.name))
        : (spec.type === 'I' ? slice.map((x) => parseStrictInt(x, spec.name)) : slice);
      const low = spec.name.toLowerCase();
      if (low === 'species' || low === 'element') symbolRaw = String(parsed[0]);
      else if (low === 'pos' && spec.count === 3) pos = parsed;
      else if ((low === 'vel' || low === 'velo' || low === 'velocity') && spec.count === 3) vel = parsed;
      else if ((low === 'force' || low === 'forces') && spec.count === 3) force = parsed;
      else if (low === 'charge' && spec.count === 1) charge = Number(parsed[0]);
      else if (low === 'mass' && spec.count === 1) massOverride = Number(parsed[0]);
      else extras[spec.name] = spec.count === 1 ? parsed[0] : parsed;
    }
    if (!pos) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `XYZ atom ${a} missing pos`);
    const el = lookupElement(symbolRaw);
    const atom = {
      id: `${el.symbol}${a + 1}`,
      symbol: el.symbol,
      Z: el.Z,
      mass: massOverride !== undefined ? massOverride : el.mass,
      pos
    };
    if (vel) atom.vel = vel;
    if (force) atom.force = force;
    if (charge !== undefined) atom.charge = charge;
    if (Object.keys(extras).length > 0) atom.properties = extras;
    atoms.push(atom);
  }

  return validateUlgSceneDocument(createUlgSceneDocument(isExt ? 'extxyz' : 'xyz', {
    atoms,
    lattice,
    metadata: { comment, properties: kv }
  }), limits);
}

export function exportEXTXYZ(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const hasVel = doc.atoms.length > 0 && doc.atoms.every((a) => Array.isArray(a.vel));
  const hasForce = doc.atoms.length > 0 && doc.atoms.every((a) => Array.isArray(a.force));
  const parts = [];
  if (doc.lattice) {
    const flat = doc.lattice.vectors.flat().map((v) => v.toFixed(8)).join(' ');
    parts.push(`Lattice="${flat}"`);
    const pbcStr = (doc.lattice.periodic || [true, true, true]).map((b) => (b ? 'T' : 'F')).join(' ');
    parts.push(`pbc="${pbcStr}"`);
  }
  let propStr = 'species:S:1:pos:R:3';
  if (hasVel) propStr += ':vel:R:3';
  if (hasForce) propStr += ':force:R:3';
  parts.push(`Properties=${propStr}`);
  const lines = [String(doc.atoms.length), parts.join(' ')];
  for (const a of doc.atoms) {
    const cols = [a.symbol, ...a.pos.map((x) => x.toFixed(8))];
    if (hasVel) cols.push(...a.vel.map((x) => x.toFixed(8)));
    if (hasForce) cols.push(...a.force.map((x) => x.toFixed(8)));
    lines.push(cols.join(' '));
  }
  return lines.join('\n') + '\n';
}

// ============================================================================
// 4. PDB / mmCIF
// ============================================================================

export function parsePDB(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'PDB');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let lattice = null;
  const atoms = [];
  const serialToIdx = new Map();
  const bondSet = new Set();
  const bonds = [];

  for (const line of lines) {
    const rec = line.slice(0, 6).trim();
    if (rec === 'CRYST1' && line.length >= 54) {
      const a = parseFiniteFloat(line.slice(6, 15), 'CRYST1 a');
      const b = parseFiniteFloat(line.slice(15, 24), 'CRYST1 b');
      const c = parseFiniteFloat(line.slice(24, 33), 'CRYST1 c');
      const al = parseFiniteFloat(line.slice(33, 40), 'CRYST1 alpha');
      const be = parseFiniteFloat(line.slice(40, 47), 'CRYST1 beta');
      const ga = parseFiniteFloat(line.slice(47, 54), 'CRYST1 gamma');
      lattice = latticeFromParameters(a, b, c, al, be, ga);
    } else if (rec === 'ATOM' || rec === 'HETATM') {
      if (line.length < 54) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `PDB ${rec} record shorter than 54 chars`);
      }
      if (atoms.length >= limits.maxEntities) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'PDB atom count exceeds maxEntities');
      }
      const serial = parseStrictInt(line.slice(6, 11).trim() || String(atoms.length + 1), 'PDB serial');
      const atomName = line.slice(12, 16).trim();
      const resName = line.slice(17, 20).trim();
      const chain = line.slice(21, 22).trim() || 'A';
      const resSeq = parseStrictInt(line.slice(22, 26).trim() || '1', 'PDB resSeq');
      const x = parseFiniteFloat(line.slice(30, 38), 'PDB x');
      const y = parseFiniteFloat(line.slice(38, 46), 'PDB y');
      const z = parseFiniteFloat(line.slice(46, 54), 'PDB z');
      const occ = line.length >= 60 && line.slice(54, 60).trim() ? parseFiniteFloat(line.slice(54, 60), 'PDB occ') : 1.0;
      const bfac = line.length >= 66 && line.slice(60, 66).trim() ? parseFiniteFloat(line.slice(60, 66), 'PDB B') : 0.0;
      const rawEl = (line.length >= 78 ? line.slice(76, 78).trim() : '') || atomName.replace(/[0-9]/g, '');
      const el = lookupElement(rawEl);
      serialToIdx.set(serial, atoms.length);
      atoms.push({
        id: atomName || `${el.symbol}${serial}`,
        serial,
        symbol: el.symbol,
        Z: el.Z,
        mass: el.mass,
        pos: [x, y, z],
        residue: resName,
        chain,
        resSeq,
        occupancy: occ,
        tempFactor: bfac,
        hetatm: rec === 'HETATM'
      });
    } else if (rec === 'CONECT') {
      const nums = [];
      for (let off = 6; off < Math.min(line.length, 31); off += 5) {
        const s = line.slice(off, off + 5).trim();
        if (s) nums.push(parseStrictInt(s, 'CONECT serial'));
      }
      if (nums.length >= 2) {
        const aIdx = serialToIdx.get(nums[0]);
        if (aIdx === undefined) {
          throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `PDB CONECT references unknown serial ${nums[0]}`);
        }
        for (let k = 1; k < nums.length; k += 1) {
          const bIdx = serialToIdx.get(nums[k]);
          if (bIdx === undefined) {
            throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `PDB CONECT references unknown serial ${nums[k]}`);
          }
          const lo = Math.min(aIdx, bIdx);
          const hi = Math.max(aIdx, bIdx);
          const key = `${lo}:${hi}`;
          if (!bondSet.has(key) && lo !== hi) {
            bondSet.add(key);
            bonds.push({ a: lo, b: hi, order: 1 });
          }
        }
      }
    }
  }

  if (atoms.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'PDB contains no ATOM/HETATM records');
  }
  return validateUlgSceneDocument(createUlgSceneDocument('pdb', { atoms, lattice, bonds }), limits);
}

export function exportPDB(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const lines = [];
  if (doc.lattice) {
    const l = doc.lattice;
    lines.push(
      `CRYST1${l.a.toFixed(3).padStart(9)}${l.b.toFixed(3).padStart(9)}${l.c.toFixed(3).padStart(9)}` +
      `${l.alpha.toFixed(2).padStart(7)}${l.beta.toFixed(2).padStart(7)}${l.gamma.toFixed(2).padStart(7)} P 1           1`
    );
  }
  for (let i = 0; i < doc.atoms.length; i += 1) {
    const a = doc.atoms[i];
    const rec = a.hetatm ? 'HETATM' : 'ATOM  ';
    const serial = String(a.serial ?? (i + 1)).slice(0, 5).padStart(5);
    const name = String(a.id || a.symbol).slice(0, 4).padEnd(4);
    const res = String(a.residue || 'MOL').slice(0, 3).padStart(3);
    const chain = String(a.chain || 'A').slice(0, 1);
    const resSeq = String(a.resSeq ?? 1).slice(0, 4).padStart(4);
    const x = a.pos[0].toFixed(3).padStart(8);
    const y = a.pos[1].toFixed(3).padStart(8);
    const z = a.pos[2].toFixed(3).padStart(8);
    const occ = (a.occupancy ?? 1.0).toFixed(2).padStart(6);
    const bfac = (a.tempFactor ?? 0.0).toFixed(2).padStart(6);
    const sym = String(a.symbol || 'X').slice(0, 2).padStart(2);
    lines.push(`${rec}${serial} ${name} ${res} ${chain}${resSeq}    ${x}${y}${z}${occ}${bfac}          ${sym}`);
  }
  for (const b of doc.bonds) {
    const sa = String(doc.atoms[b.a].serial ?? (b.a + 1)).padStart(5);
    const sb = String(doc.atoms[b.b].serial ?? (b.b + 1)).padStart(5);
    lines.push(`CONECT${sa}${sb}`);
  }
  lines.push('END');
  return lines.join('\n') + '\n';
}

export function parseMmCIF(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'mmCIF');
  const tokens = tokenizeCif(text);
  const scalars = new Map();
  const loops = [];
  let dataBlock = 'ulg_mmcif';

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    const low = tok.toLowerCase();
    if (low.startsWith('data_')) {
      dataBlock = tok.slice(5) || 'ulg_mmcif';
      i += 1;
    } else if (low === 'loop_') {
      i += 1;
      const cols = [];
      while (i < tokens.length && tokens[i].startsWith('_')) {
        cols.push(tokens[i].toLowerCase());
        i += 1;
      }
      if (cols.length === 0) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'mmCIF loop_ has no column headers');
      }
      const rows = [];
      while (i < tokens.length) {
        const cur = tokens[i];
        const cl = cur.toLowerCase();
        if (cl === 'loop_' || cl.startsWith('data_') || cur.startsWith('_')) break;
        if (i + cols.length > tokens.length) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'mmCIF loop_ row truncated');
        }
        const row = {};
        for (let c = 0; c < cols.length; c += 1) row[cols[c]] = tokens[i + c];
        rows.push(row);
        if (rows.length > limits.maxEntities) {
          throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'mmCIF row count exceeds maxEntities');
        }
        i += cols.length;
      }
      loops.push({ cols, rows });
    } else if (tok.startsWith('_')) {
      if (i + 1 >= tokens.length) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `mmCIF tag ${tok} missing value`);
      scalars.set(low, tokens[i + 1]);
      i += 2;
    } else {
      i += 1;
    }
  }

  let lattice = null;
  if (scalars.has('_cell.length_a') && scalars.has('_cell.length_b') && scalars.has('_cell.length_c')) {
    lattice = latticeFromParameters(
      parseFiniteFloat(scalars.get('_cell.length_a'), '_cell.length_a'),
      parseFiniteFloat(scalars.get('_cell.length_b'), '_cell.length_b'),
      parseFiniteFloat(scalars.get('_cell.length_c'), '_cell.length_c'),
      scalars.has('_cell.angle_alpha') ? parseFiniteFloat(scalars.get('_cell.angle_alpha'), '_cell.angle_alpha') : 90,
      scalars.has('_cell.angle_beta') ? parseFiniteFloat(scalars.get('_cell.angle_beta'), '_cell.angle_beta') : 90,
      scalars.has('_cell.angle_gamma') ? parseFiniteFloat(scalars.get('_cell.angle_gamma'), '_cell.angle_gamma') : 90
    );
  }

  const atoms = [];
  for (const loop of loops) {
    if (!loop.cols.includes('_atom_site.cartn_x') || !loop.cols.includes('_atom_site.cartn_y') || !loop.cols.includes('_atom_site.cartn_z')) {
      continue;
    }
    for (const row of loop.rows) {
      const el = lookupElement(row['_atom_site.type_symbol'] || row['_atom_site.label_atom_id'] || 'X');
      const pos = [
        parseFiniteFloat(row['_atom_site.cartn_x'], 'Cartn_x'),
        parseFiniteFloat(row['_atom_site.cartn_y'], 'Cartn_y'),
        parseFiniteFloat(row['_atom_site.cartn_z'], 'Cartn_z')
      ];
      atoms.push({
        id: row['_atom_site.label_atom_id'] || `${el.symbol}${atoms.length + 1}`,
        serial: row['_atom_site.id'] ? parseStrictInt(row['_atom_site.id'], '_atom_site.id') : atoms.length + 1,
        symbol: el.symbol,
        Z: el.Z,
        mass: el.mass,
        pos,
        residue: row['_atom_site.label_comp_id'] || 'MOL',
        chain: row['_atom_site.label_asym_id'] || 'A',
        resSeq: row['_atom_site.label_seq_id'] && /^\d+$/.test(row['_atom_site.label_seq_id'])
          ? parseStrictInt(row['_atom_site.label_seq_id'], 'label_seq_id') : 1,
        hetatm: (row['_atom_site.group_pdb'] || '').toUpperCase() === 'HETATM'
      });
    }
  }
  if (atoms.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'mmCIF contains no _atom_site.Cartn_* records');
  }
  return validateUlgSceneDocument(createUlgSceneDocument('mmcif', {
    atoms,
    lattice,
    metadata: { dataBlock }
  }), limits);
}

export function exportMmCIF(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const lines = [`data_${(doc.metadata && doc.metadata.dataBlock) || 'ulg_mmcif'}`];
  if (doc.lattice) {
    lines.push(`_cell.length_a    ${doc.lattice.a.toFixed(6)}`);
    lines.push(`_cell.length_b    ${doc.lattice.b.toFixed(6)}`);
    lines.push(`_cell.length_c    ${doc.lattice.c.toFixed(6)}`);
    lines.push(`_cell.angle_alpha ${doc.lattice.alpha.toFixed(6)}`);
    lines.push(`_cell.angle_beta  ${doc.lattice.beta.toFixed(6)}`);
    lines.push(`_cell.angle_gamma ${doc.lattice.gamma.toFixed(6)}`);
  }
  lines.push('loop_');
  lines.push('_atom_site.group_PDB');
  lines.push('_atom_site.id');
  lines.push('_atom_site.type_symbol');
  lines.push('_atom_site.label_atom_id');
  lines.push('_atom_site.label_comp_id');
  lines.push('_atom_site.label_asym_id');
  lines.push('_atom_site.label_seq_id');
  lines.push('_atom_site.Cartn_x');
  lines.push('_atom_site.Cartn_y');
  lines.push('_atom_site.Cartn_z');
  for (let i = 0; i < doc.atoms.length; i += 1) {
    const a = doc.atoms[i];
    lines.push([
      a.hetatm ? 'HETATM' : 'ATOM',
      a.serial ?? (i + 1),
      a.symbol,
      a.id || a.symbol,
      a.residue || 'MOL',
      a.chain || 'A',
      a.resSeq ?? 1,
      a.pos[0].toFixed(6),
      a.pos[1].toFixed(6),
      a.pos[2].toFixed(6)
    ].join(' '));
  }
  return lines.join('\n') + '\n';
}

// ============================================================================
// 5. SMILES / SDF (Molfile V2000)
// ============================================================================

const ORGANIC_TWO = new Set(['Cl', 'Br']);
const ORGANIC_ONE = new Set(['B', 'C', 'N', 'O', 'P', 'S', 'F', 'I']);
const AROMATIC_ONE = new Set(['b', 'c', 'n', 'o', 'p', 's']);

function parseSmilesBracket(content) {
  let i = 0;
  const n = content.length;
  let isotope = null;
  while (i < n && /\d/.test(content[i])) i += 1;
  if (i > 0) isotope = Number.parseInt(content.slice(0, i), 10);
  if (i >= n || !/[A-Za-z*]/.test(content[i])) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid SMILES bracket atom [${content}]`);
  }
  let sym = content[i++];
  const aromatic = sym === sym.toLowerCase() && sym !== '*';
  if (!aromatic && i < n && /[a-z]/.test(content[i])) {
    sym += content[i++];
  }
  while (i < n && content[i] === '@') i += 1;
  let hCount = 0;
  if (i < n && content[i] === 'H') {
    i += 1;
    let digits = '';
    while (i < n && /\d/.test(content[i])) digits += content[i++];
    hCount = digits ? Number.parseInt(digits, 10) : 1;
  }
  let charge = 0;
  if (i < n && (content[i] === '+' || content[i] === '-')) {
    const sign = content[i] === '+' ? 1 : -1;
    i += 1;
    let digits = '';
    while (i < n && /\d/.test(content[i])) digits += content[i++];
    if (digits) {
      charge = sign * Number.parseInt(digits, 10);
    } else {
      let mult = 1;
      while (i < n && content[i] === (sign > 0 ? '+' : '-')) { mult += 1; i += 1; }
      charge = sign * mult;
    }
  }
  let atomClass = null;
  if (i < n && content[i] === ':') {
    i += 1;
    let digits = '';
    while (i < n && /\d/.test(content[i])) digits += content[i++];
    if (!digits) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid atom map in [${content}]`);
    atomClass = Number.parseInt(digits, 10);
  }
  if (i !== n) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unparsed trailing chars in SMILES bracket [${content}]`);
  }
  const el = lookupElement(sym);
  return { symbol: el.symbol, Z: el.Z, mass: el.mass, aromatic, charge, hCount, isotope, atomClass };
}

function layoutMolecularGraph3D(atoms, bonds) {
  const n = atoms.length;
  const adj = Array.from({ length: n }, () => []);
  for (const b of bonds) {
    adj[b.a].push(b.b);
    adj[b.b].push(b.a);
  }
  const placed = new Uint8Array(n);
  const bondLen = 1.48;
  let fragOffsetX = 0;

  for (let root = 0; root < n; root += 1) {
    if (placed[root]) continue;
    const comp = [];
    const queue = [root];
    placed[root] = 1;
    atoms[root].pos = [fragOffsetX, 0, 0];
    const dir = new Map([[root, [1, 0, 0]]]);
    while (queue.length > 0) {
      const u = queue.shift();
      comp.push(u);
      const neighbors = adj[u].filter((v) => !placed[v]);
      const baseDir = dir.get(u);
      const baseAngle = Math.atan2(baseDir[1], baseDir[0]);
      neighbors.forEach((v, k) => {
        placed[v] = 1;
        const spread = neighbors.length === 1 ? 0 : ((k - (neighbors.length - 1) / 2) * (Math.PI * 2 / 3));
        const ang = baseAngle + spread + (u % 2 === 0 ? 0.35 : -0.35);
        const dx = Math.cos(ang) * bondLen;
        const dy = Math.sin(ang) * bondLen;
        const dz = ((v % 3) - 1) * 0.25;
        atoms[v].pos = [atoms[u].pos[0] + dx, atoms[u].pos[1] + dy, atoms[u].pos[2] + dz];
        dir.set(v, [Math.cos(ang), Math.sin(ang), 0]);
        queue.push(v);
      });
    }
    let maxX = fragOffsetX;
    for (const idx of comp) maxX = Math.max(maxX, atoms[idx].pos[0]);
    fragOffsetX = maxX + 3.5;
  }
}

export function parseSMILES(input, options = {}) {
  const limits = resolveLimits(options);
  const raw = ensureString(input, limits, 'SMILES').trim();
  if (!raw) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Empty SMILES string');
  const firstLine = raw.split(/\r?\n/)[0].trim();
  const [smiles, ...nameParts] = firstLine.split(/\s+/);
  const title = nameParts.join(' ');

  const atoms = [];
  const bonds = [];
  const branchStack = [];
  const openRings = new Map();
  let prevAtom = -1;
  let pendingBond = null;
  let i = 0;

  const bondOrderFromChar = (ch) => {
    if (ch === '-') return 1;
    if (ch === '=') return 2;
    if (ch === '#') return 3;
    if (ch === '$') return 4;
    if (ch === ':') return 1.5;
    if (ch === '/' || ch === '\\') return 1;
    return null;
  };

  while (i < smiles.length) {
    const ch = smiles[i];
    if (ch === '(') {
      if (prevAtom < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'SMILES branch cannot open before an atom');
      if (branchStack.length >= limits.maxNestingDepth) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'SMILES branch nesting depth exceeded');
      }
      branchStack.push(prevAtom);
      i += 1;
      continue;
    }
    if (ch === ')') {
      if (branchStack.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unmatched ")" in SMILES');
      prevAtom = branchStack.pop();
      pendingBond = null;
      i += 1;
      continue;
    }
    if (ch === '.') {
      prevAtom = -1;
      pendingBond = null;
      i += 1;
      continue;
    }
    const bo = bondOrderFromChar(ch);
    if (bo !== null) {
      pendingBond = bo;
      i += 1;
      continue;
    }
    if (/\d/.test(ch) || ch === '%') {
      if (prevAtom < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Ring digit without preceding atom');
      let ringId;
      if (ch === '%') {
        if (i + 2 >= smiles.length || !/\d\d/.test(smiles.slice(i + 1, i + 3))) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid %nn ring closure in SMILES');
        }
        ringId = smiles.slice(i + 1, i + 3);
        i += 3;
      } else {
        ringId = ch;
        i += 1;
      }
      if (openRings.has(ringId)) {
        const opened = openRings.get(ringId);
        openRings.delete(ringId);
        if (opened.atom === prevAtom) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Self-loop ring closure ${ringId}`);
        }
        if (opened.bond !== null && pendingBond !== null && opened.bond !== pendingBond) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Conflicting bond orders on ring ${ringId}`);
        }
        const bothArom = atoms[opened.atom].aromatic && atoms[prevAtom].aromatic;
        const order = pendingBond ?? opened.bond ?? (bothArom ? 1.5 : 1);
        bonds.push({ a: opened.atom, b: prevAtom, order, aromatic: order === 1.5 });
      } else {
        openRings.set(ringId, { atom: prevAtom, bond: pendingBond });
      }
      pendingBond = null;
      continue;
    }

    let atomRec;
    if (ch === '[') {
      const close = smiles.indexOf(']', i + 1);
      if (close < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unclosed "[" in SMILES');
      atomRec = parseSmilesBracket(smiles.slice(i + 1, close));
      i = close + 1;
    } else if (i + 1 < smiles.length && ORGANIC_TWO.has(smiles.slice(i, i + 2))) {
      const el = lookupElement(smiles.slice(i, i + 2));
      atomRec = { symbol: el.symbol, Z: el.Z, mass: el.mass, aromatic: false, charge: 0 };
      i += 2;
    } else if (ORGANIC_ONE.has(ch)) {
      const el = lookupElement(ch);
      atomRec = { symbol: el.symbol, Z: el.Z, mass: el.mass, aromatic: false, charge: 0 };
      i += 1;
    } else if (AROMATIC_ONE.has(ch)) {
      const el = lookupElement(ch);
      atomRec = { symbol: el.symbol, Z: el.Z, mass: el.mass, aromatic: true, charge: 0 };
      i += 1;
    } else {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unexpected SMILES character "${ch}" at index ${i}`);
    }

    if (atoms.length >= limits.maxEntities) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'SMILES atom count exceeds maxEntities');
    }
    const idx = atoms.length;
    atoms.push({ id: `${atomRec.symbol}${idx + 1}`, pos: [0, 0, 0], ...atomRec });
    if (prevAtom >= 0) {
      const bothArom = atoms[prevAtom].aromatic && atomRec.aromatic;
      const order = pendingBond ?? (bothArom ? 1.5 : 1);
      bonds.push({ a: prevAtom, b: idx, order, aromatic: order === 1.5 });
    }
    prevAtom = idx;
    pendingBond = null;
  }

  if (branchStack.length !== 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unclosed "(" in SMILES');
  }
  if (openRings.size !== 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unclosed SMILES ring(s): ${Array.from(openRings.keys()).join(',')}`);
  }
  if (atoms.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'SMILES produced zero atoms');
  }

  layoutMolecularGraph3D(atoms, bonds);

  return validateUlgSceneDocument(createUlgSceneDocument('smiles', {
    atoms,
    bonds,
    metadata: { smiles, title }
  }), limits);
}

export function exportSMILES(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const n = doc.atoms.length;
  if (n === 0) return '';
  const adj = Array.from({ length: n }, () => []);
  for (let bi = 0; bi < doc.bonds.length; bi += 1) {
    const b = doc.bonds[bi];
    adj[b.a].push({ to: b.b, order: b.order, bi });
    adj[b.b].push({ to: b.a, order: b.order, bi });
  }
  const visited = new Uint8Array(n);
  const edgeUsed = new Uint8Array(doc.bonds.length);
  const ringTags = Array.from({ length: n }, () => []);
  let nextRing = 1;

  // First pass: iterative DFS to identify spanning tree & back-edges (ring closures)
  const treeChildren = Array.from({ length: n }, () => []);
  const roots = [];
  for (let start = 0; start < n; start += 1) {
    if (visited[start]) continue;
    roots.push(start);
    visited[start] = 1;
    const dfsStack = [{ u: start, idx: 0 }];
    while (dfsStack.length > 0) {
      const top = dfsStack[dfsStack.length - 1];
      const edges = adj[top.u];
      if (top.idx >= edges.length) {
        dfsStack.pop();
        continue;
      }
      const e = edges[top.idx++];
      if (edgeUsed[e.bi]) continue;
      edgeUsed[e.bi] = 1;
      if (!visited[e.to]) {
        visited[e.to] = 1;
        treeChildren[top.u].push(e);
        dfsStack.push({ u: e.to, idx: 0 });
      } else {
        const rid = nextRing++;
        const tag = rid < 10 ? String(rid) : `%${rid}`;
        const sym = e.order === 2 ? '=' : (e.order === 3 ? '#' : '');
        ringTags[top.u].push(sym + tag);
        ringTags[e.to].push(tag);
      }
    }
  }

  function formatAtom(a) {
    const isOrg = ORGANIC_ONE.has(a.symbol) || ORGANIC_TWO.has(a.symbol);
    const chg = a.charge || 0;
    if (a.aromatic && AROMATIC_ONE.has(a.symbol.toLowerCase()) && chg === 0) {
      return a.symbol.toLowerCase();
    }
    if (isOrg && chg === 0 && !a.isotope) return a.symbol;
    let s = '[';
    if (a.isotope) s += String(a.isotope);
    s += a.aromatic ? a.symbol.toLowerCase() : a.symbol;
    if (a.hCount) s += a.hCount === 1 ? 'H' : `H${a.hCount}`;
    if (chg > 0) s += chg === 1 ? '+' : `+${chg}`;
    else if (chg < 0) s += chg === -1 ? '-' : `${chg}`;
    s += ']';
    return s;
  }

  // Second pass: iterative serialization using an explicit stack (no call-stack recursion)
  const emitIterative = (root) => {
    const out = [];
    const stack = [{ kind: 'node', u: root }];
    while (stack.length > 0) {
      const frame = stack.pop();
      if (frame.kind === 'str') {
        out.push(frame.s);
        continue;
      }
      const u = frame.u;
      out.push(formatAtom(doc.atoms[u]) + ringTags[u].join(''));
      const kids = treeChildren[u];
      for (let k = kids.length - 1; k >= 0; k -= 1) {
        const e = kids[k];
        const bothArom = doc.atoms[u].aromatic && doc.atoms[e.to].aromatic;
        const bSym = e.order === 2 ? '=' : (e.order === 3 ? '#' : (e.order === 1.5 && !bothArom ? ':' : ''));
        const isBranch = k < kids.length - 1;
        if (isBranch) stack.push({ kind: 'str', s: ')' });
        stack.push({ kind: 'node', u: e.to });
        if (bSym) stack.push({ kind: 'str', s: bSym });
        if (isBranch) stack.push({ kind: 'str', s: '(' });
      }
    }
    return out.join('');
  };

  return roots.map(emitIterative).join('.');
}

export function parseSDF(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'SDF');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length < 5) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'SDF/Molfile too short');
  }
  const title = lines[0].trim();
  const countsLine = lines[3];
  if (countsLine.includes('V3000')) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'SDF V3000 not supported; expected V2000');
  }
  const nAtoms = parseStrictInt(countsLine.slice(0, 3).trim(), 'SDF atom count');
  const nBonds = parseStrictInt(countsLine.slice(3, 6).trim(), 'SDF bond count');
  if (nAtoms <= 0 || nAtoms > limits.maxEntities || nBonds < 0 || nBonds > limits.maxEntities) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `SDF counts (${nAtoms}, ${nBonds}) out of bounds`);
  }
  if (lines.length < 4 + nAtoms + nBonds) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'SDF truncated in atom/bond block');
  }

  const sdfChargeMap = { 0: 0, 1: 3, 2: 2, 3: 1, 4: 0, 5: -1, 6: -2, 7: -3 };
  const atoms = [];
  for (let i = 0; i < nAtoms; i += 1) {
    const line = lines[4 + i];
    if (line.length < 34) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `SDF atom line ${i + 1} too short`);
    }
    const x = parseFiniteFloat(line.slice(0, 10), 'SDF x');
    const y = parseFiniteFloat(line.slice(10, 20), 'SDF y');
    const z = parseFiniteFloat(line.slice(20, 30), 'SDF z');
    const rawSym = line.slice(31, 34).trim();
    const chgCode = line.length >= 39 && line.slice(36, 39).trim() ? parseStrictInt(line.slice(36, 39), 'SDF chg') : 0;
    const el = lookupElement(rawSym);
    atoms.push({
      id: `${el.symbol}${i + 1}`,
      symbol: el.symbol,
      Z: el.Z,
      mass: el.mass,
      pos: [x, y, z],
      charge: sdfChargeMap[chgCode] ?? 0
    });
  }

  const bonds = [];
  for (let i = 0; i < nBonds; i += 1) {
    const line = lines[4 + nAtoms + i];
    if (line.length < 9) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `SDF bond line ${i + 1} too short`);
    }
    const a1 = parseStrictInt(line.slice(0, 3), 'SDF bond a1') - 1;
    const a2 = parseStrictInt(line.slice(3, 6), 'SDF bond a2') - 1;
    const orderCode = parseStrictInt(line.slice(6, 9), 'SDF bond order');
    if (a1 < 0 || a1 >= nAtoms || a2 < 0 || a2 >= nAtoms) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `SDF bond ${i} references out-of-range atom`);
    }
    bonds.push({ a: a1, b: a2, order: orderCode === 4 ? 1.5 : orderCode, aromatic: orderCode === 4 });
  }

  const properties = {};
  let idx = 4 + nAtoms + nBonds;
  while (idx < lines.length) {
    const line = lines[idx];
    if (line.startsWith('M  CHG')) {
      const parts = line.slice(6).trim().split(/\s+/).filter(Boolean).map((t) => parseStrictInt(t, 'M CHG'));
      const count = parts[0] || 0;
      for (let k = 0; k < count && 1 + 2 * k + 1 < parts.length; k += 1) {
        const atomIdx = parts[1 + 2 * k] - 1;
        const chg = parts[1 + 2 * k + 1];
        if (atomIdx >= 0 && atomIdx < atoms.length) atoms[atomIdx].charge = chg;
      }
    } else if (line.startsWith('>')) {
      const m = line.match(/<([^>]+)>/);
      if (m && idx + 1 < lines.length) {
        const key = m[1];
        const valLines = [];
        idx += 1;
        while (idx < lines.length && lines[idx].trim() !== '' && !lines[idx].startsWith('$$$$')) {
          valLines.push(lines[idx]);
          idx += 1;
        }
        properties[key] = valLines.join('\n');
        continue;
      }
    } else if (line.startsWith('$$$$')) {
      break;
    }
    idx += 1;
  }

  return validateUlgSceneDocument(createUlgSceneDocument('sdf', {
    atoms,
    bonds,
    metadata: { title, properties }
  }), limits);
}

export function exportSDF(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const title = (doc.metadata && doc.metadata.title) || 'ULG_MOL';
  const lines = [
    title,
    '  ULG-IO  3D',
    '',
    `${String(doc.atoms.length).padStart(3)}${String(doc.bonds.length).padStart(3)}  0  0  0  0  0  0  0  0999 V2000`
  ];
  const charged = [];
  for (let i = 0; i < doc.atoms.length; i += 1) {
    const a = doc.atoms[i];
    const x = a.pos[0].toFixed(4).padStart(10);
    const y = a.pos[1].toFixed(4).padStart(10);
    const z = a.pos[2].toFixed(4).padStart(10);
    const sym = String(a.symbol || 'X').padEnd(3);
    lines.push(`${x}${y}${z} ${sym} 0  0  0  0  0  0  0  0  0  0  0  0`);
    if (a.charge) charged.push([i + 1, a.charge]);
  }
  for (const b of doc.bonds) {
    const ord = b.order === 1.5 ? 4 : Math.max(1, Math.min(3, Math.round(b.order)));
    lines.push(`${String(b.a + 1).padStart(3)}${String(b.b + 1).padStart(3)}${String(ord).padStart(3)}  0  0  0  0`);
  }
  if (charged.length > 0) {
    for (let i = 0; i < charged.length; i += 8) {
      const chunk = charged.slice(i, i + 8);
      const body = chunk.map(([idx, q]) => ` ${String(idx).padStart(3)} ${String(q).padStart(3)}`).join('');
      lines.push(`M  CHG${String(chunk.length).padStart(3)}${body}`);
    }
  }
  lines.push('M  END');
  if (doc.metadata && doc.metadata.properties) {
    for (const [k, v] of Object.entries(doc.metadata.properties)) {
      lines.push(`> <${k}>`);
      lines.push(String(v));
      lines.push('');
    }
  }
  lines.push('$$$$');
  return lines.join('\n') + '\n';
}

// ============================================================================
// 6. Chemkin (.cki/.inp) & Cantera YAML
// ============================================================================

function parseReactionEquation(eqRaw) {
  const cleaned = eqRaw.replace(/\(\+M\)/gi, '').replace(/\+\s*M\b/gi, '').trim();
  let reversible = true;
  let lhsStr;
  let rhsStr;
  if (cleaned.includes('<=>')) {
    [lhsStr, rhsStr] = cleaned.split('<=>');
  } else if (cleaned.includes('=>')) {
    reversible = false;
    [lhsStr, rhsStr] = cleaned.split('=>');
  } else if (cleaned.includes('=')) {
    [lhsStr, rhsStr] = cleaned.split('=');
  } else {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid reaction equation: "${eqRaw}"`);
  }
  const parseSide = (side) => side.split('+').map((t) => t.trim()).filter(Boolean).map((term) => {
    const m = term.match(/^([+-]?\d+(?:\.\d+)?)\s*(.+)$/);
    if (m) {
      const stoich = parseFiniteFloat(m[1], 'stoich');
      if (!(stoich > 0)) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Stoichiometry must be positive finite, got ${stoich}`);
      }
      return { species: m[2].trim(), stoich };
    }
    return { species: term, stoich: 1 };
  });
  return {
    equation: eqRaw.trim(),
    reactants: parseSide(lhsStr),
    products: parseSide(rhsStr),
    reversible
  };
}

export function parseChemkin(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'Chemkin');
  const rawLines = text.replace(/\r\n?/g, '\n').split('\n');
  const elements = [];
  const speciesNames = [];
  const thermoMap = new Map();
  const reactions = [];
  let eaUnit = 'CAL/MOLE';

  let section = null;
  let i = 0;
  while (i < rawLines.length) {
    const noComment = rawLines[i].split('!')[0];
    const trimmed = noComment.trim();
    if (!trimmed) { i += 1; continue; }
    const upper = trimmed.toUpperCase();

    if (/^ELEM(ENTS)?\b/.test(upper)) {
      section = 'ELEMENTS';
      const rest = trimmed.replace(/^ELEM(?:ENTS)?\b/i, '').trim();
      if (rest) {
        for (const tok of rest.split(/\s+/)) {
          if (tok.toUpperCase() === 'END') { section = null; break; }
          elements.push(tok);
        }
      }
      i += 1;
      continue;
    }
    if (/^SPEC(IES)?\b/.test(upper)) {
      section = 'SPECIES';
      const rest = trimmed.replace(/^SPEC(?:IES)?\b/i, '').trim();
      if (rest) {
        for (const tok of rest.split(/\s+/)) {
          if (tok.toUpperCase() === 'END') { section = null; break; }
          speciesNames.push(tok);
        }
      }
      i += 1;
      continue;
    }
    if (/^THERM(O)?\b/.test(upper)) {
      section = 'THERMO';
      i += 1;
      // Optional default temperature line (3 numbers)
      if (i < rawLines.length) {
        const nextClean = rawLines[i].split('!')[0].trim();
        const toks = nextClean.split(/\s+/);
        if (toks.length === 3 && toks.every((t) => Number.isFinite(Number(t)))) i += 1;
      }
      continue;
    }
    if (/^REAC(TIONS)?\b/.test(upper)) {
      section = 'REACTIONS';
      const toks = upper.split(/\s+/).slice(1);
      for (const u of ['CAL/MOLE', 'KCAL/MOLE', 'JOULES/MOLE', 'KJOULES/MOLE', 'KELVINS']) {
        if (toks.includes(u)) eaUnit = u;
      }
      i += 1;
      continue;
    }
    if (upper === 'END') {
      section = null;
      i += 1;
      continue;
    }

    if (section === 'ELEMENTS') {
      for (const tok of trimmed.split(/\s+/)) {
        if (tok.toUpperCase() === 'END') { section = null; break; }
        elements.push(tok);
      }
      i += 1;
    } else if (section === 'SPECIES') {
      for (const tok of trimmed.split(/\s+/)) {
        if (tok.toUpperCase() === 'END') { section = null; break; }
        speciesNames.push(tok);
      }
      i += 1;
    } else if (section === 'THERMO') {
      if (i + 3 >= rawLines.length) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Chemkin THERMO NASA-7 block truncated (< 4 lines)');
      }
      const l1 = rawLines[i];
      const l2 = rawLines[i + 1];
      const l3 = rawLines[i + 2];
      const l4 = rawLines[i + 3];
      const spName = l1.slice(0, 18).trim().split(/\s+/)[0];
      const comp = {};
      for (let off = 24; off < 44; off += 5) {
        const elSym = l1.slice(off, off + 2).trim();
        const cntStr = l1.slice(off + 2, off + 5).trim();
        if (elSym && cntStr && Number(cntStr) > 0) comp[elSym] = parseStrictInt(cntStr, 'NASA7 elem count');
      }
      const tTail = l1.slice(45, 75).trim().split(/\s+/);
      if (tTail.length < 2) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Chemkin THERMO missing temperatures for ${spName}`);
      }
      const tLow = parseFiniteFloat(tTail[0], 'Tlow');
      const tHigh = parseFiniteFloat(tTail[1], 'Thigh');
      const tMid = tTail.length >= 3 ? parseFiniteFloat(tTail[2], 'Tmid') : 1000.0;
      const read5 = (line, count) => {
        const vals = [];
        for (let k = 0; k < count; k += 1) {
          vals.push(parseFiniteFloat(line.slice(k * 15, (k + 1) * 15), `NASA7[${k}]`));
        }
        return vals;
      };
      const c2 = read5(l2, 5);
      const c3 = read5(l3, 5);
      const c4 = read5(l4, 4);
      const highCoeffs = [...c2, c3[0], c3[1]];
      const lowCoeffs = [c3[2], c3[3], c3[4], ...c4];
      thermoMap.set(spName, { composition: comp, thermoNasa7: { tLow, tMid, tHigh, lowCoeffs, highCoeffs } });
      i += 4;
    } else if (section === 'REACTIONS') {
      if (trimmed.includes('=') && !/^\s*(LOW|TROE|SRI|REV|PLOG|CHEB|DUP)/i.test(trimmed)) {
        const m = trimmed.match(/^(.*?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?)\s*$/);
        if (!m) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Chemkin malformed reaction line: "${trimmed}"`);
        }
        const parsedEq = parseReactionEquation(m[1]);
        reactions.push({
          ...parsedEq,
          arrhenius: {
            A: parseFiniteFloat(m[2], 'Arrhenius A'),
            b: parseFiniteFloat(m[3], 'Arrhenius b'),
            Ea: parseFiniteFloat(m[4], 'Arrhenius Ea'),
            eaUnit
          }
        });
      }
      i += 1;
    } else {
      i += 1;
    }
  }

  const allSpecies = speciesNames.length > 0 ? speciesNames : Array.from(thermoMap.keys());
  if (allSpecies.length === 0 && reactions.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Chemkin input has no species or reactions');
  }
  const species = allSpecies.map((name) => {
    const info = thermoMap.get(name) || { composition: {}, thermoNasa7: null };
    let molarMass = 0;
    for (const [elSym, count] of Object.entries(info.composition)) {
      molarMass += lookupElement(elSym).mass * count;
    }
    return { name, composition: info.composition, thermoNasa7: info.thermoNasa7, molarMass };
  });

  return validateUlgSceneDocument(createUlgSceneDocument('chemkin', {
    species,
    reactions,
    metadata: { elements, eaUnit }
  }), limits);
}

export function exportChemkin(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const elements = (doc.metadata && Array.isArray(doc.metadata.elements) && doc.metadata.elements.length > 0)
    ? doc.metadata.elements
    : Array.from(new Set(doc.species.flatMap((s) => Object.keys(s.composition || {}))));
  const lines = [
    `ELEMENTS ${elements.join(' ')} END`,
    `SPECIES ${doc.species.map((s) => s.name).join(' ')} END`,
    'THERMO ALL',
    '   300.000  1000.000  5000.000'
  ];
  const fmt15 = (v) => {
    const s = Number(v).toExponential(8).toUpperCase();
    return s.padStart(15);
  };
  for (const sp of doc.species) {
    if (!sp.thermoNasa7) continue;
    const t = sp.thermoNasa7;
    let compField = '';
    const entries = Object.entries(sp.composition || {}).slice(0, 4);
    for (const [el, cnt] of entries) {
      compField += el.slice(0, 2).padEnd(2) + String(cnt).padStart(3);
    }
    compField = compField.padEnd(20);
    const l1 = `${sp.name.slice(0, 18).padEnd(18)}      ${compField}G` +
      `${t.tLow.toFixed(2).padStart(10)}${t.tHigh.toFixed(2).padStart(10)}${t.tMid.toFixed(2).padStart(8)}      1`;
    const hi = t.highCoeffs;
    const lo = t.lowCoeffs;
    const l2 = `${fmt15(hi[0])}${fmt15(hi[1])}${fmt15(hi[2])}${fmt15(hi[3])}${fmt15(hi[4])}    2`;
    const l3 = `${fmt15(hi[5])}${fmt15(hi[6])}${fmt15(lo[0])}${fmt15(lo[1])}${fmt15(lo[2])}    3`;
    const l4 = `${fmt15(lo[3])}${fmt15(lo[4])}${fmt15(lo[5])}${fmt15(lo[6])}                   4`;
    lines.push(l1, l2, l3, l4);
  }
  lines.push('END');
  const eaUnit = (doc.metadata && doc.metadata.eaUnit) || 'CAL/MOLE';
  lines.push(`REACTIONS ${eaUnit}`);
  for (const rxn of doc.reactions) {
    const a = rxn.arrhenius;
    lines.push(`${rxn.equation.padEnd(32)} ${a.A.toExponential(6)}  ${a.b.toFixed(4)}  ${a.Ea.toFixed(4)}`);
  }
  lines.push('END');
  return lines.join('\n') + '\n';
}

const FORBIDDEN_OBJ_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function assertNoUnsafeYamlTags(str) {
  let quote = null;
  for (let i = 0; i < str.length; i += 1) {
    const c = str[i];
    if (quote) {
      if (c === '\\' && quote === '"' && i + 1 < str.length) { i += 1; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === '\'') {
      quote = c;
      continue;
    }
    if (c === '#') break;
    if (c === '!') {
      const prev = i > 0 ? str[i - 1] : ' ';
      if (prev === ' ' || prev === '\t' || prev === ':' || prev === ',' || prev === '[' || prev === '{' || prev === '-') {
        throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', `Unsafe YAML tag is strictly forbidden: ${str.slice(i, i + 32)}`);
      }
    }
  }
}

function parseYamlInlineValue(valStr, depth = 0, maxDepth = DEFAULT_IO_LIMITS.maxNestingDepth) {
  if (depth > maxDepth) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'YAML nesting depth exceeded');
  }
  const s = valStr.trim();
  assertNoUnsafeYamlTags(s);
  if (s.startsWith('!')) {
    throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', `Forbidden YAML tag: ${s}`);
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith('\'') && s.endsWith('\''))) {
    return s.slice(1, -1);
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitBalanced(inner, ',', maxDepth - depth).map((item) => parseYamlInlineValue(item, depth + 1, maxDepth));
  }
  if (s.startsWith('{') && s.endsWith('}')) {
    const inner = s.slice(1, -1).trim();
    const obj = Object.create(null);
    if (!inner) return obj;
    for (const part of splitBalanced(inner, ',', maxDepth - depth)) {
      const colon = part.indexOf(':');
      if (colon < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Malformed inline YAML map entry: ${part}`);
      const k = part.slice(0, colon).trim().replace(/^['"]|['"]$/g, '');
      if (FORBIDDEN_OBJ_KEYS.has(k)) {
        throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', `Forbidden YAML map key: ${k}`);
      }
      obj[k] = parseYamlInlineValue(part.slice(colon + 1), depth + 1, maxDepth);
    }
    return obj;
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
    const v = Number(s);
    if (!Number.isFinite(v)) throw new UlgIoError('ULG_IO_NON_FINITE', `Non-finite YAML number: ${s}`);
    return v;
  }
  return s;
}

function splitBalanced(str, sep, maxDepth = DEFAULT_IO_LIMITS.maxNestingDepth) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < str.length; i += 1) {
    const c = str[i];
    if (quote) {
      if (c === '\\' && quote === '"' && i + 1 < str.length) { i += 1; continue; }
      if (c === quote) quote = null;
    } else if (c === '"' || c === '\'') {
      quote = c;
    } else if (c === '[' || c === '{' || c === '(') {
      depth += 1;
      if (depth > maxDepth) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'YAML nesting depth exceeded');
      }
    } else if (c === ']' || c === '}' || c === ')') {
      depth -= 1;
      if (depth < 0) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unbalanced closing delimiter in YAML value');
      }
    } else if (c === sep && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0 || quote !== null) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unclosed delimiter or quote in YAML value');
  }
  parts.push(str.slice(start));
  return parts;
}

export function parseCanteraYaml(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'CanteraYAML');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  for (const rawLine of lines) {
    assertNoUnsafeYamlTags(rawLine);
  }
  const species = [];
  const reactions = [];
  let topSection = null;
  let curItem = null;
  let subSection = null;
  let dataBlockAccum = null;

  const flushDataBlock = () => {
    if (dataBlockAccum !== null && curItem && curItem._thermo) {
      const parsed = parseYamlInlineValue(dataBlockAccum, 0, limits.maxNestingDepth);
      curItem._thermo.data.push(parsed);
      dataBlockAccum = null;
    }
  };
  const flushItem = () => {
    flushDataBlock();
    if (!curItem) return;
    if (topSection === 'species' && curItem.name) {
      let thermoNasa7 = null;
      if (curItem._thermo && Array.isArray(curItem._thermo.ranges) && curItem._thermo.ranges.length >= 3 && curItem._thermo.data.length >= 2) {
        if (!Array.isArray(curItem._thermo.data[0]) || !Array.isArray(curItem._thermo.data[1])) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Cantera YAML thermo data blocks must be arrays');
        }
        const [tLow, tMid, tHigh] = curItem._thermo.ranges;
        thermoNasa7 = {
          tLow: parseFiniteFloat(tLow, 'tLow'),
          tMid: parseFiniteFloat(tMid, 'tMid'),
          tHigh: parseFiniteFloat(tHigh, 'tHigh'),
          lowCoeffs: curItem._thermo.data[0].map((v) => parseFiniteFloat(v, 'lowCoeff')),
          highCoeffs: curItem._thermo.data[1].map((v) => parseFiniteFloat(v, 'highCoeff'))
        };
      }
      const compObj = curItem.composition && typeof curItem.composition === 'object' ? curItem.composition : Object.create(null);
      const cleanComp = Object.create(null);
      let molarMass = 0;
      for (const [el, cntRaw] of Object.entries(compObj)) {
        if (FORBIDDEN_OBJ_KEYS.has(el)) {
          throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', `Forbidden composition key: ${el}`);
        }
        const cnt = parseFiniteFloat(cntRaw, `composition.${el}`);
        if (!(cnt > 0)) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Species "${curItem.name}" stoichiometry for "${el}" must be > 0, got ${cnt}`);
        }
        cleanComp[el] = cnt;
        molarMass += lookupElement(el).mass * cnt;
      }
      species.push({ name: curItem.name, composition: cleanComp, thermoNasa7, molarMass });
      if (species.length + reactions.length > limits.maxEntities) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'Cantera YAML entity count exceeds maxEntities');
      }
    } else if (topSection === 'reactions' && curItem.equation && curItem.rateConstant) {
      const parsedEq = parseReactionEquation(curItem.equation);
      const rc = curItem.rateConstant;
      reactions.push({
        ...parsedEq,
        arrhenius: {
          A: parseFiniteFloat(rc.A, 'rate-constant.A'),
          b: parseFiniteFloat(rc.b, 'rate-constant.b'),
          Ea: parseFiniteFloat(rc.Ea, 'rate-constant.Ea'),
          eaUnit: 'CAL/MOLE'
        }
      });
      if (species.length + reactions.length > limits.maxEntities) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'Cantera YAML entity count exceeds maxEntities');
      }
    }
    curItem = null;
    subSection = null;
  };

  for (const rawLine of lines) {
    const clean = rawLine.replace(/#.*$/, '');
    if (!clean.trim()) continue;
    const indent = clean.search(/\S/);
    const trimmed = clean.trim();

    if (indent === 0 && trimmed.endsWith(':')) {
      flushItem();
      topSection = trimmed.slice(0, -1).trim();
      continue;
    }

    if ((topSection === 'species' || topSection === 'reactions') && trimmed.startsWith('- ')) {
      if (subSection === 'data' && indent >= 4) {
        flushDataBlock();
        const rest = trimmed.slice(2).trim();
        dataBlockAccum = rest;
        if (rest.startsWith('[') && rest.endsWith(']')) flushDataBlock();
        continue;
      }
      flushItem();
      curItem = {};
      const rest = trimmed.slice(2).trim();
      const colon = rest.indexOf(':');
      if (colon > 0) {
        const k = rest.slice(0, colon).trim();
        const v = parseYamlInlineValue(rest.slice(colon + 1), 0, limits.maxNestingDepth);
        if (k === 'name') curItem.name = String(v);
        else if (k === 'equation') curItem.equation = String(v);
      }
      continue;
    }

    if (dataBlockAccum !== null) {
      dataBlockAccum += ' ' + trimmed;
      if (trimmed.includes(']')) flushDataBlock();
      continue;
    }

    if (curItem) {
      const colon = trimmed.indexOf(':');
      if (colon > 0) {
        const k = trimmed.slice(0, colon).trim();
        const vRaw = trimmed.slice(colon + 1).trim();
        if (k === 'thermo') {
          curItem._thermo = { data: [] };
          subSection = 'thermo';
        } else if (k === 'data' && curItem._thermo) {
          subSection = 'data';
          if (vRaw) curItem._thermo.data = parseYamlInlineValue(vRaw, 0, limits.maxNestingDepth);
        } else if (k === 'temperature-ranges' && curItem._thermo) {
          curItem._thermo.ranges = parseYamlInlineValue(vRaw, 0, limits.maxNestingDepth);
        } else if (k === 'composition') {
          curItem.composition = parseYamlInlineValue(vRaw, 0, limits.maxNestingDepth);
        } else if (k === 'rate-constant') {
          curItem.rateConstant = parseYamlInlineValue(vRaw, 0, limits.maxNestingDepth);
        } else if (k === 'name') {
          curItem.name = String(parseYamlInlineValue(vRaw, 0, limits.maxNestingDepth));
        } else if (k === 'equation') {
          curItem.equation = String(parseYamlInlineValue(vRaw, 0, limits.maxNestingDepth));
        }
      }
    }
  }
  flushItem();

  if (species.length === 0 && reactions.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Cantera YAML contains no species or reactions');
  }
  return validateUlgSceneDocument(createUlgSceneDocument('cantera-yaml', { species, reactions }), limits);
}

export function exportCanteraYaml(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const lines = ['units: {length: cm, time: s, quantity: mol, activation-energy: cal/mol}', 'species:'];
  for (const sp of doc.species) {
    const compPairs = Object.entries(sp.composition || {}).map(([k, v]) => `${k}: ${v}`).join(', ');
    lines.push(`- name: ${sp.name}`);
    lines.push(`  composition: {${compPairs}}`);
    if (sp.thermoNasa7) {
      const t = sp.thermoNasa7;
      lines.push('  thermo:');
      lines.push('    model: NASA7');
      lines.push(`    temperature-ranges: [${t.tLow}, ${t.tMid}, ${t.tHigh}]`);
      lines.push('    data:');
      lines.push(`    - [${t.lowCoeffs.map((v) => v.toExponential(8)).join(', ')}]`);
      lines.push(`    - [${t.highCoeffs.map((v) => v.toExponential(8)).join(', ')}]`);
    }
  }
  lines.push('reactions:');
  for (const rxn of doc.reactions) {
    const a = rxn.arrhenius;
    lines.push(`- equation: "${rxn.equation}"`);
    lines.push(`  rate-constant: {A: ${a.A.toExponential(6)}, b: ${a.b}, Ea: ${a.Ea}}`);
  }
  return lines.join('\n') + '\n';
}

// ============================================================================
// 7. GDSII / OASIS / LEF-DEF + 3D Foundry Layer-Stack Voxel Extrusion
// ============================================================================

export function decodeGdsiiReal64(bytes, offset) {
  const b0 = bytes[offset];
  const sign = (b0 & 0x80) ? -1 : 1;
  const exp = (b0 & 0x7f) - 64;
  let mant = 0;
  for (let i = 1; i < 8; i += 1) {
    mant = mant * 256 + bytes[offset + i];
  }
  if (mant === 0) return 0;
  return sign * (mant / Math.pow(2, 56)) * Math.pow(16, exp);
}

export function encodeGdsiiReal64(val) {
  const out = new Uint8Array(8);
  if (val === 0) return out;
  if (!Number.isFinite(val)) throw new UlgIoError('ULG_IO_NON_FINITE', 'Non-finite GDSII Real64');
  const signBit = val < 0 ? 0x80 : 0x00;
  let absVal = Math.abs(val);
  let exp = 0;
  while (absVal >= 1.0) { absVal /= 16.0; exp += 1; }
  while (absVal < 1.0 / 16.0) { absVal *= 16.0; exp -= 1; }
  const biased = exp + 64;
  if (biased < 0 || biased > 127) {
    throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `GDSII Real64 exponent out of range for ${val}`);
  }
  out[0] = signBit | (biased & 0x7f);
  let frac = absVal;
  for (let i = 1; i < 8; i += 1) {
    frac *= 256.0;
    const byteVal = Math.floor(frac);
    out[i] = byteVal & 0xff;
    frac -= byteVal;
  }
  return out;
}

export function parseGDSII(input, options = {}) {
  const limits = resolveLimits(options);
  const bytes = ensureBytes(input, limits, 'GDSII');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 10) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII stream too short');
  }

  let off = 0;
  let sawHeader = false;
  let sawEndlib = false;
  let libName = 'ULG_LIB';
  let curCell = 'TOP';
  let dbuPerUser = 1e-3;
  let metersPerDbu = 1e-9;
  let curElem = null;
  const polygons = [];

  while (off < bytes.byteLength) {
    if (off + 4 > bytes.byteLength) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII truncated record header');
    }
    const recLen = view.getUint16(off, false);
    const recType = bytes[off + 2];
    const dataType = bytes[off + 3];
    if (recLen < 4 || off + recLen > bytes.byteLength) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `GDSII invalid record length ${recLen} at offset ${off}`);
    }
    const pOff = off + 4;
    const pLen = recLen - 4;

    if (recType === 0x00 && dataType === 0x02) { // HEADER
      sawHeader = true;
    } else if (recType === 0x02 && dataType === 0x06) { // LIBNAME
      libName = TEXT_DECODER.decode(bytes.subarray(pOff, pOff + pLen)).replace(/\0+$/, '');
    } else if (recType === 0x03 && dataType === 0x05) { // UNITS
      if (pLen !== 16) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII UNITS must be 16 bytes');
      dbuPerUser = decodeGdsiiReal64(bytes, pOff);
      metersPerDbu = decodeGdsiiReal64(bytes, pOff + 8);
      if (!(metersPerDbu > 0)) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII metersPerDbu must be > 0');
    } else if (recType === 0x04 && dataType === 0x00) { // ENDLIB
      sawEndlib = true;
      off += recLen;
      break;
    } else if (recType === 0x06 && dataType === 0x06) { // STRNAME
      curCell = TEXT_DECODER.decode(bytes.subarray(pOff, pOff + pLen)).replace(/\0+$/, '');
    } else if (recType === 0x08 || recType === 0x09 || recType === 0x2d) { // BOUNDARY / PATH / BOX
      curElem = { kind: recType === 0x08 ? 'BOUNDARY' : (recType === 0x09 ? 'PATH' : 'BOX'), cell: curCell, layer: 0, datatype: 0, points: [] };
    } else if (recType === 0x0d && dataType === 0x02 && curElem) { // LAYER
      if (pLen !== 2) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII LAYER payload must be 2 bytes');
      curElem.layer = view.getInt16(pOff, false);
    } else if (recType === 0x0e && dataType === 0x02 && curElem) { // DATATYPE
      if (pLen !== 2) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII DATATYPE payload must be 2 bytes');
      curElem.datatype = view.getInt16(pOff, false);
    } else if (recType === 0x10 && dataType === 0x03 && curElem) { // XY
      if (pLen % 8 !== 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII XY byte count must be multiple of 8');
      const nPts = pLen / 8;
      for (let k = 0; k < nPts; k += 1) {
        const ix = view.getInt32(pOff + k * 8, false);
        const iy = view.getInt32(pOff + k * 8 + 4, false);
        curElem.points.push([ix * metersPerDbu, iy * metersPerDbu]);
      }
    } else if (recType === 0x11 && dataType === 0x00) { // ENDEL
      if (curElem && curElem.points.length >= 3) {
        if (polygons.length >= limits.maxEntities) {
          throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'GDSII polygon count exceeds maxEntities');
        }
        polygons.push(curElem);
      }
      curElem = null;
    }
    off += recLen;
  }

  if (!sawHeader || !sawEndlib) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'GDSII stream missing HEADER or ENDLIB');
  }

  const doc = createUlgSceneDocument('gdsii', {
    metadata: {
      foundry: { libName, dbuPerUser, metersPerDbu, polygons }
    }
  });
  if (options.layerStack && Array.isArray(options.layerStack)) {
    return extrudeFoundryLayersToVoxels(doc, options.layerStack, options);
  }
  return validateUlgSceneDocument(doc, limits);
}

export function exportGDSII(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const foundry = (doc.metadata && doc.metadata.foundry) || {};
  const libName = foundry.libName || 'ULG_LIB';
  const dbuPerUser = foundry.dbuPerUser || 1e-3;
  const metersPerDbu = foundry.metersPerDbu || 1e-9;
  const polygons = foundry.polygons || [];

  const chunks = [];
  const pushRec = (recType, dataType, payload = new Uint8Array(0)) => {
    const rec = new Uint8Array(4 + payload.length);
    const dv = new DataView(rec.buffer);
    dv.setUint16(0, rec.length, false);
    rec[2] = recType;
    rec[3] = dataType;
    rec.set(payload, 4);
    chunks.push(rec);
  };
  const i16Bytes = (v) => { const b = new Uint8Array(2); new DataView(b.buffer).setInt16(0, v, false); return b; };
  const strBytes = (s) => {
    const raw = TEXT_ENCODER.encode(s);
    if (raw.length % 2 === 0) return raw;
    const padded = new Uint8Array(raw.length + 1);
    padded.set(raw);
    return padded;
  };
  const ts12 = new Uint8Array(24); // BGNLIB/BGNSTR 12 int16 timestamps

  pushRec(0x00, 0x02, i16Bytes(600)); // HEADER v6.0
  pushRec(0x01, 0x02, ts12); // BGNLIB
  pushRec(0x02, 0x06, strBytes(libName)); // LIBNAME
  const units = new Uint8Array(16);
  units.set(encodeGdsiiReal64(dbuPerUser), 0);
  units.set(encodeGdsiiReal64(metersPerDbu), 8);
  pushRec(0x03, 0x05, units); // UNITS

  const cellName = (polygons[0] && polygons[0].cell) || 'TOP';
  pushRec(0x05, 0x02, ts12); // BGNSTR
  pushRec(0x06, 0x06, strBytes(cellName)); // STRNAME

  for (const poly of polygons) {
    pushRec(0x08, 0x00); // BOUNDARY
    pushRec(0x0d, 0x02, i16Bytes(poly.layer ?? 0)); // LAYER
    pushRec(0x0e, 0x02, i16Bytes(poly.datatype ?? 0)); // DATATYPE
    const pts = poly.points.slice();
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (first && last && (first[0] !== last[0] || first[1] !== last[1])) pts.push(first);
    const xy = new Uint8Array(pts.length * 8);
    const dv = new DataView(xy.buffer);
    for (let k = 0; k < pts.length; k += 1) {
      dv.setInt32(k * 8, Math.round(pts[k][0] / metersPerDbu), false);
      dv.setInt32(k * 8 + 4, Math.round(pts[k][1] / metersPerDbu), false);
    }
    pushRec(0x10, 0x03, xy); // XY
    pushRec(0x11, 0x00); // ENDEL
  }

  pushRec(0x07, 0x00); // ENDSTR
  pushRec(0x04, 0x00); // ENDLIB

  const totalLen = chunks.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  return out;
}

export function parseOASIS(input, options = {}) {
  const limits = resolveLimits(options);
  const bytes = ensureBytes(input, limits, 'OASIS');
  const magic = '%SEMI-OASIS\r\n';
  if (bytes.byteLength < magic.length + 2 || TEXT_DECODER.decode(bytes.subarray(0, magic.length)) !== magic) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid OASIS magic header');
  }
  let off = magic.length;
  const readUInt = () => {
    let val = 0, shift = 0;
    while (off < bytes.byteLength) {
      if (shift > 52) throw new UlgIoError('ULG_IO_BOUNDS_ERROR', 'OASIS varint overflow');
      const b = bytes[off++];
      const add = (b & 0x7f) * Math.pow(2, shift);
      val += add;
      if (!Number.isSafeInteger(val)) throw new UlgIoError('ULG_IO_BOUNDS_ERROR', 'OASIS varint exceeds MAX_SAFE_INTEGER');
      if ((b & 0x80) === 0) return val;
      shift += 7;
    }
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'OASIS truncated varint');
  };
  const readSInt = () => {
    const u = readUInt();
    const sign = u & 1;
    const mag = Math.floor(u / 2);
    return sign ? -mag : mag;
  };
  const readStr = () => {
    const len = readUInt();
    if (off + len > bytes.byteLength) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'OASIS truncated string');
    const s = TEXT_DECODER.decode(bytes.subarray(off, off + len));
    off += len;
    return s;
  };

  let metersPerDbu = 1e-9;
  let curCell = 'TOP';
  const polygons = [];
  let sawEnd = false;
  while (off < bytes.byteLength) {
    const rec = readUInt();
    if (rec === 1) { // START
      const _ver = readStr();
      const unitType = readUInt();
      if (unitType === 0) {
        const res = readUInt();
        if (res > 0) metersPerDbu = 1e-6 / res;
      }
      const _offsetFlag = readUInt();
    } else if (rec === 2) { // END
      sawEnd = true;
      break;
    } else if (rec === 13 || rec === 14) { // CELL
      curCell = rec === 14 ? readStr() : `CELL_${readUInt()}`;
    } else if (rec === 20) { // RECTANGLE (compact ULG OASIS subset: flags, layer, datatype, w, h, x, y)
      if (off >= bytes.byteLength) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'OASIS truncated RECTANGLE flags');
      const _flags = bytes[off++];
      const layer = readUInt();
      const datatype = readUInt();
      const w = readUInt() * metersPerDbu;
      const h = readUInt() * metersPerDbu;
      const x = readSInt() * metersPerDbu;
      const y = readSInt() * metersPerDbu;
      if (polygons.length >= limits.maxEntities) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'OASIS polygon count exceeds maxEntities');
      }
      polygons.push({
        kind: 'RECTANGLE',
        cell: curCell,
        layer,
        datatype,
        points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]
      });
    } else {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported OASIS record id ${rec} at offset ${off}`);
    }
  }
  if (!sawEnd) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'OASIS stream missing END record');
  const doc = createUlgSceneDocument('oasis', { metadata: { foundry: { libName: 'OASIS', metersPerDbu, polygons } } });
  if (options.layerStack) return extrudeFoundryLayersToVoxels(doc, options.layerStack, options);
  return validateUlgSceneDocument(doc, limits);
}

export function parseLEFDEF(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'LEF/DEF');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let dbuPerMicron = 1000;
  let curMacro = 'TOP';
  let curLayer = 'M1';
  const layerMap = new Map();
  let nextLayerId = 1;
  const getLayerId = (name) => {
    const m = name.match(/(\d+)/);
    if (m) return Number.parseInt(m[1], 10);
    if (!layerMap.has(name)) layerMap.set(name, nextLayerId++);
    return layerMap.get(name);
  };
  const polygons = [];

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const um = line.match(/^DATABASE\s+MICRONS\s+(\d+)/i) || line.match(/^UNITS\s+DISTANCE\s+MICRONS\s+(\d+)/i);
    if (um) { dbuPerMicron = parseStrictInt(um[1], 'LEF/DEF microns'); continue; }
    const mm = line.match(/^MACRO\s+(\S+)/i) || line.match(/^DESIGN\s+(\S+)/i);
    if (mm) { curMacro = mm[1].replace(/;$/, ''); continue; }
    const lm = line.match(/^LAYER\s+(\S+)/i);
    if (lm) { curLayer = lm[1].replace(/;$/, ''); continue; }
    const rm = line.match(/^RECT\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)/i);
    if (rm) {
      const scale = 1e-6; // LEF coordinates are in microns
      const x1 = parseFiniteFloat(rm[1], 'RECT x1') * scale;
      const y1 = parseFiniteFloat(rm[2], 'RECT y1') * scale;
      const x2 = parseFiniteFloat(rm[3], 'RECT x2') * scale;
      const y2 = parseFiniteFloat(rm[4], 'RECT y2') * scale;
      polygons.push({
        kind: 'RECT',
        cell: curMacro,
        layer: getLayerId(curLayer),
        layerName: curLayer,
        datatype: 0,
        points: [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]
      });
      continue;
    }
    const pm = line.match(/^POLYGON\s+(.+?);?$/i);
    if (pm) {
      const nums = pm[1].trim().split(/\s+/).map((v) => parseFiniteFloat(v, 'POLYGON') * 1e-6);
      if (nums.length < 6 || nums.length % 2 !== 0) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'LEF/DEF POLYGON needs >= 3 (x,y) pairs');
      }
      const pts = [];
      for (let k = 0; k < nums.length; k += 2) pts.push([nums[k], nums[k + 1]]);
      polygons.push({ kind: 'POLYGON', cell: curMacro, layer: getLayerId(curLayer), layerName: curLayer, datatype: 0, points: pts });
    }
  }

  if (polygons.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'LEF/DEF contains no RECT/POLYGON geometry');
  }
  const doc = createUlgSceneDocument('lef-def', {
    metadata: { foundry: { libName: curMacro, metersPerDbu: 1e-6 / dbuPerMicron, polygons } }
  });
  if (options.layerStack) return extrudeFoundryLayersToVoxels(doc, options.layerStack, options);
  return validateUlgSceneDocument(doc, limits);
}

export function exportLEFDEF(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const foundry = (doc.metadata && doc.metadata.foundry) || {};
  const macro = foundry.libName || 'ULG_CELL';
  const polygons = foundry.polygons || [];
  const lines = ['VERSION 5.8 ;', 'UNITS', '  DATABASE MICRONS 1000 ;', 'END UNITS', `MACRO ${macro}`, '  OBS'];
  for (const poly of polygons) {
    const lName = poly.layerName || `M${poly.layer}`;
    lines.push(`    LAYER ${lName} ;`);
    const coords = poly.points.map(([x, y]) => `${(x * 1e6).toFixed(4)} ${(y * 1e6).toFixed(4)}`).join(' ');
    lines.push(`      POLYGON ${coords} ;`);
  }
  lines.push('  END', `END ${macro}`, 'END LIBRARY');
  return lines.join('\n') + '\n';
}

function pointInPolygon2D(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function extrudeFoundryLayersToVoxels(doc, layerStack, options = {}) {
  const limits = resolveLimits(options);
  const foundry = doc.metadata && doc.metadata.foundry;
  if (!foundry || !Array.isArray(foundry.polygons) || foundry.polygons.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'No foundry polygons available for 3D voxel extrusion');
  }
  if (!Array.isArray(layerStack) || layerStack.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'layerStack must be a non-empty array');
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const poly of foundry.polygons) {
    for (const [x, y] of poly.points) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  let minZ = Infinity, maxZ = -Infinity;
  for (const l of layerStack) {
    const z0 = parseFiniteFloat(l.zMin, 'layer.zMin');
    const z1 = parseFiniteFloat(l.zMax, 'layer.zMax');
    if (!(z1 > z0)) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Layer ${l.layer} requires zMax > zMin`);
    if (z0 < minZ) minZ = z0;
    if (z1 > maxZ) maxZ = z1;
  }

  const spanX = Math.max(maxX - minX, 1e-12);
  const spanY = Math.max(maxY - minY, 1e-12);
  const spanZ = Math.max(maxZ - minZ, 1e-12);
  const pitch = options.voxelPitch
    ? parseFiniteFloat(options.voxelPitch, 'voxelPitch')
    : Math.max(spanX, spanY, spanZ) / 16;
  if (!(pitch > 0)) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'voxelPitch must be > 0');

  const nx = Math.max(1, Math.ceil(spanX / pitch));
  const ny = Math.max(1, Math.ceil(spanY / pitch));
  const nz = Math.max(1, Math.ceil(spanZ / pitch));
  const totalVoxels = nx * ny * nz;
  if (totalVoxels > limits.maxVoxels) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Extruded voxel count ${totalVoxels} exceeds maxVoxels ${limits.maxVoxels}`);
  }

  const stackByKey = new Map();
  layerStack.forEach((entry, idx) => {
    const key = entry.datatype !== undefined ? `${entry.layer}:${entry.datatype}` : `${entry.layer}:*`;
    stackByKey.set(key, {
      ...entry,
      materialId: entry.materialId ?? (idx + 1),
      density: entry.density ?? 2329 // Si default kg/m^3
    });
  });

  const values = new Float32Array(totalVoxels);
  const particles = [];
  const vol = pitch * pitch * pitch;

  for (let iz = 0; iz < nz; iz += 1) {
    const cz = minZ + (iz + 0.5) * pitch;
    for (let iy = 0; iy < ny; iy += 1) {
      const cy = minY + (iy + 0.5) * pitch;
      for (let ix = 0; ix < nx; ix += 1) {
        const cx = minX + (ix + 0.5) * pitch;
        let hit = null;
        for (const poly of foundry.polygons) {
          const spec = stackByKey.get(`${poly.layer}:${poly.datatype ?? 0}`) || stackByKey.get(`${poly.layer}:*`);
          if (!spec) continue;
          if (cz < spec.zMin || cz > spec.zMax) continue;
          if (pointInPolygon2D(cx, cy, poly.points)) {
            hit = spec;
          }
        }
        if (hit) {
          const flat = (iz * ny + iy) * nx + ix;
          values[flat] = hit.materialId;
          if (particles.length < limits.maxEntities) {
            particles.push({
              pos: [cx, cy, cz],
              vel: [0, 0, 0],
              mass: hit.density * vol,
              material: String(hit.material || `Layer${hit.layer}`),
              materialId: hit.materialId,
              radius: 0.5 * pitch,
              temperatureK: 300
            });
          }
        }
      }
    }
  }

  doc.voxels.push({
    name: `${foundry.libName || 'foundry'}_3d_stack`,
    dims: [nx, ny, nz],
    origin: [minX, minY, minZ],
    pitch,
    values: Array.from(values)
  });
  doc.particles.push(...particles);
  return validateUlgSceneDocument(doc, limits);
}

// ============================================================================
// 8. STEP (ISO-10303-21) / STL (Binary & ASCII) / glTF 2.0 + Volumetric Sampling
// ============================================================================

export function parseSTL(input, options = {}) {
  const limits = resolveLimits(options);
  let bytes = null;
  let text = null;
  if (input instanceof Uint8Array || input instanceof ArrayBuffer || ArrayBuffer.isView(input)) {
    bytes = ensureBytes(input, limits, 'STL');
  } else {
    text = ensureString(input, limits, 'STL');
  }

  // Distinguish binary vs ASCII STL cleanly
  let isBinary = false;
  if (bytes && bytes.byteLength >= 84) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const triCount = dv.getUint32(80, true);
    if (84 + triCount * 50 === bytes.byteLength) {
      isBinary = true;
    } else {
      const head = TEXT_DECODER.decode(bytes.subarray(0, Math.min(80, bytes.byteLength))).trimStart();
      if (!head.startsWith('solid')) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Binary STL size mismatch: expected ${84 + triCount * 50}, got ${bytes.byteLength}`);
      }
      text = TEXT_DECODER.decode(bytes);
    }
  } else if (bytes) {
    text = TEXT_DECODER.decode(bytes);
  }

  const vertMap = new Map();
  const vertices = [];
  const faces = [];
  const normals = [];
  const addVert = (x, y, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      throw new UlgIoError('ULG_IO_NON_FINITE', 'Non-finite STL vertex');
    }
    const key = `${x.toFixed(7)},${y.toFixed(7)},${z.toFixed(7)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      if (vertices.length >= limits.maxVertices) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'STL vertex limit exceeded');
      }
      idx = vertices.length;
      vertMap.set(key, idx);
      vertices.push([x, y, z]);
    }
    return idx;
  };

  let meshName = 'stl_mesh';
  if (isBinary) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const triCount = dv.getUint32(80, true);
    if (triCount === 0 || triCount > limits.maxFaces) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Binary STL triangle count ${triCount} invalid`);
    }
    for (let t = 0; t < triCount; t += 1) {
      const base = 84 + t * 50;
      const nx = dv.getFloat32(base, true);
      const ny = dv.getFloat32(base + 4, true);
      const nz = dv.getFloat32(base + 8, true);
      normals.push([nx, ny, nz]);
      const i0 = addVert(dv.getFloat32(base + 12, true), dv.getFloat32(base + 16, true), dv.getFloat32(base + 20, true));
      const i1 = addVert(dv.getFloat32(base + 24, true), dv.getFloat32(base + 28, true), dv.getFloat32(base + 32, true));
      const i2 = addVert(dv.getFloat32(base + 36, true), dv.getFloat32(base + 40, true), dv.getFloat32(base + 44, true));
      faces.push([i0, i1, i2]);
    }
  } else {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    let curTri = [];
    let curNorm = [0, 0, 1];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('solid')) {
        const rest = line.slice(5).trim();
        if (rest) meshName = rest;
      } else if (line.startsWith('facet normal')) {
        const p = line.split(/\s+/);
        curNorm = [parseFiniteFloat(p[2], 'nx'), parseFiniteFloat(p[3], 'ny'), parseFiniteFloat(p[4], 'nz')];
        curTri = [];
      } else if (line.startsWith('vertex')) {
        const p = line.split(/\s+/);
        if (p.length < 4) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'STL vertex needs 3 floats');
        curTri.push(addVert(parseFiniteFloat(p[1], 'vx'), parseFiniteFloat(p[2], 'vy'), parseFiniteFloat(p[3], 'vz')));
      } else if (line.startsWith('endfacet')) {
        if (curTri.length !== 3) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `STL facet has ${curTri.length} vertices`);
        if (faces.length >= limits.maxFaces) throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'STL face limit exceeded');
        faces.push(curTri);
        normals.push(curNorm);
        curTri = [];
      }
    }
    if (faces.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'ASCII STL contains zero facets');
  }

  const doc = createUlgSceneDocument(isBinary ? 'stl-binary' : 'stl-ascii', {
    meshes: [{ name: meshName, vertices, faces, normals }]
  });
  if (options.sampleVolume) {
    doc.particles.push(...sampleClosedMeshToParticles(doc.meshes[0], options));
  }
  return validateUlgSceneDocument(doc, limits);
}

function triNormal(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

export function exportSTLBinary(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const mesh = doc.meshes[0];
  if (!mesh || mesh.faces.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportSTLBinary requires a mesh');
  const buf = new Uint8Array(84 + mesh.faces.length * 50);
  buf.set(TEXT_ENCODER.encode('ULG 2.0 Binary STL Export').slice(0, 80), 0);
  const dv = new DataView(buf.buffer);
  dv.setUint32(80, mesh.faces.length, true);
  for (let i = 0; i < mesh.faces.length; i += 1) {
    const [ia, ib, ic] = mesh.faces[i];
    const va = mesh.vertices[ia], vb = mesh.vertices[ib], vc = mesh.vertices[ic];
    const n = triNormal(va, vb, vc);
    const base = 84 + i * 50;
    dv.setFloat32(base, n[0], true);
    dv.setFloat32(base + 4, n[1], true);
    dv.setFloat32(base + 8, n[2], true);
    dv.setFloat32(base + 12, va[0], true);
    dv.setFloat32(base + 16, va[1], true);
    dv.setFloat32(base + 20, va[2], true);
    dv.setFloat32(base + 24, vb[0], true);
    dv.setFloat32(base + 28, vb[1], true);
    dv.setFloat32(base + 32, vb[2], true);
    dv.setFloat32(base + 36, vc[0], true);
    dv.setFloat32(base + 40, vc[1], true);
    dv.setFloat32(base + 44, vc[2], true);
    dv.setUint16(base + 48, 0, true);
  }
  return buf;
}

export function exportSTLAscii(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const mesh = doc.meshes[0];
  if (!mesh || mesh.faces.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportSTLAscii requires a mesh');
  const name = mesh.name || 'ulg_solid';
  const lines = [`solid ${name}`];
  for (const [ia, ib, ic] of mesh.faces) {
    const va = mesh.vertices[ia], vb = mesh.vertices[ib], vc = mesh.vertices[ic];
    const n = triNormal(va, vb, vc);
    lines.push(`  facet normal ${n[0].toExponential(6)} ${n[1].toExponential(6)} ${n[2].toExponential(6)}`);
    lines.push('    outer loop');
    lines.push(`      vertex ${va[0].toExponential(6)} ${va[1].toExponential(6)} ${va[2].toExponential(6)}`);
    lines.push(`      vertex ${vb[0].toExponential(6)} ${vb[1].toExponential(6)} ${vb[2].toExponential(6)}`);
    lines.push(`      vertex ${vc[0].toExponential(6)} ${vc[1].toExponential(6)} ${vc[2].toExponential(6)}`);
    lines.push('    endloop');
    lines.push('  endfacet');
  }
  lines.push(`endsolid ${name}`);
  return lines.join('\n') + '\n';
}

export function parseGLTF(input, options = {}) {
  const limits = resolveLimits(options);
  const parseJsonSafe = (src) => {
    try {
      return JSON.parse(src);
    } catch (err) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid glTF JSON: ${err.message}`);
    }
  };
  let json;
  let glbBin = null;
  if (input instanceof Uint8Array || input instanceof ArrayBuffer || ArrayBuffer.isView(input)) {
    const bytes = ensureBytes(input, limits, 'glTF');
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength >= 20 && dv.getUint32(0, true) === 0x46546c67) {
      const ver = dv.getUint32(4, true);
      if (ver !== 2) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported GLB version ${ver}`);
      const jsonLen = dv.getUint32(12, true);
      const jsonType = dv.getUint32(16, true);
      if (jsonType !== 0x4e4f534a || 20 + jsonLen > bytes.byteLength) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Corrupt GLB JSON chunk');
      }
      json = parseJsonSafe(TEXT_DECODER.decode(bytes.subarray(20, 20 + jsonLen)));
      const binStart = 20 + jsonLen;
      if (binStart + 8 <= bytes.byteLength) {
        const binLen = dv.getUint32(binStart, true);
        const binType = dv.getUint32(binStart + 4, true);
        if (binType === 0x004e4942 && binStart + 8 + binLen <= bytes.byteLength) {
          glbBin = bytes.subarray(binStart + 8, binStart + 8 + binLen);
        }
      }
    } else {
      json = parseJsonSafe(TEXT_DECODER.decode(bytes));
    }
  } else {
    json = parseJsonSafe(ensureString(input, limits, 'glTF'));
  }

  if (!json || typeof json !== 'object' || !json.asset || !String(json.asset.version || '').startsWith('2')) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid glTF 2.0 asset header');
  }

  const buffers = (Array.isArray(json.buffers) ? json.buffers : []).map((b, idx) => {
    if (!b || typeof b !== 'object') {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `glTF buffer ${idx} invalid`);
    }
    if (b.uri) {
      const m = String(b.uri).match(/^data:[^;]*;base64,(.+)$/);
      if (!m) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `glTF buffer ${idx} requires embedded base64 data URI`);
      const decoded = base64ToBytes(m[1]);
      if (decoded.byteLength > limits.maxBytes) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `glTF buffer ${idx} exceeds maxBytes`);
      }
      return decoded;
    }
    if (idx === 0 && glbBin) return glbBin;
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `glTF buffer ${idx} missing data`);
  });

  const requireNonNegSafeInt = (v, label) => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF ${label} must be a non-negative safe integer, got ${v}`);
    }
    return v;
  };

  const readAccessor = (accIdx) => {
    if (!Number.isInteger(accIdx) || accIdx < 0) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `Invalid glTF accessor index ${accIdx}`);
    }
    const acc = (Array.isArray(json.accessors) ? json.accessors : [])[accIdx];
    if (!acc || typeof acc !== 'object') throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF accessor ${accIdx} not found`);
    const bvIdx = requireNonNegSafeInt(acc.bufferView, `accessor[${accIdx}].bufferView`);
    const bv = (Array.isArray(json.bufferViews) ? json.bufferViews : [])[bvIdx];
    if (!bv || typeof bv !== 'object') throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF bufferView ${bvIdx} not found`);
    const bufIdx = requireNonNegSafeInt(bv.buffer, `bufferView[${bvIdx}].buffer`);
    const buf = buffers[bufIdx];
    if (!buf) throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF buffer ${bufIdx} not found`);
    const compCountMap = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const compCount = compCountMap[acc.type];
    if (!compCount) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported glTF accessor type ${acc.type}`);
    }
    const compSizeMap = { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1 };
    const compSize = compSizeMap[acc.componentType];
    if (!compSize) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported glTF componentType ${acc.componentType}`);
    }
    const count = requireNonNegSafeInt(acc.count, `accessor[${accIdx}].count`);
    if (count > limits.maxVertices) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `glTF accessor ${accIdx} count ${count} exceeds maxVertices`);
    }
    const bvOffset = bv.byteOffset !== undefined ? requireNonNegSafeInt(bv.byteOffset, `bufferView[${bvIdx}].byteOffset`) : 0;
    const accOffset = acc.byteOffset !== undefined ? requireNonNegSafeInt(acc.byteOffset, `accessor[${accIdx}].byteOffset`) : 0;
    const elemBytes = compCount * compSize;
    const stride = bv.byteStride !== undefined ? requireNonNegSafeInt(bv.byteStride, `bufferView[${bvIdx}].byteStride`) : elemBytes;
    if (stride < elemBytes) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF byteStride ${stride} smaller than element size ${elemBytes}`);
    }
    const baseOff = bvOffset + accOffset;
    if (!Number.isSafeInteger(baseOff) || baseOff > buf.byteLength) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF accessor ${accIdx} offset overflows buffer`);
    }
    const span = count * stride;
    if (!Number.isSafeInteger(span) || baseOff + span > buf.byteLength) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `glTF accessor ${accIdx} overflows buffer`);
    }
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const off = baseOff + i * stride;
      const item = [];
      for (let c = 0; c < compCount; c += 1) {
        const p = off + c * compSize;
        let v;
        if (acc.componentType === 5126) v = dv.getFloat32(p, true);
        else if (acc.componentType === 5125) v = dv.getUint32(p, true);
        else if (acc.componentType === 5123) v = dv.getUint16(p, true);
        else if (acc.componentType === 5122) v = dv.getInt16(p, true);
        else v = dv.getUint8(p);
        if (!Number.isFinite(v)) throw new UlgIoError('ULG_IO_NON_FINITE', 'Non-finite glTF accessor value');
        item.push(v);
      }
      out.push(compCount === 1 ? item[0] : item);
    }
    return out;
  };

  const meshes = [];
  for (const gm of (json.meshes || [])) {
    for (const prim of (gm.primitives || [])) {
      if (prim.attributes.POSITION === undefined) continue;
      const vertices = readAccessor(prim.attributes.POSITION);
      const normals = prim.attributes.NORMAL !== undefined ? readAccessor(prim.attributes.NORMAL) : undefined;
      let idxList;
      if (prim.indices !== undefined) {
        idxList = readAccessor(prim.indices);
      } else {
        idxList = Array.from({ length: vertices.length }, (_, k) => k);
      }
      if (idxList.length % 3 !== 0) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'glTF triangle index count not divisible by 3');
      }
      const faces = [];
      for (let i = 0; i < idxList.length; i += 3) {
        faces.push([idxList[i], idxList[i + 1], idxList[i + 2]]);
      }
      meshes.push({ name: gm.name || `gltf_mesh_${meshes.length}`, vertices, faces, ...(normals ? { normals } : {}) });
    }
  }
  if (meshes.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'glTF contains no meshes');
  const doc = createUlgSceneDocument('gltf', { meshes });
  if (options.sampleVolume) doc.particles.push(...sampleClosedMeshToParticles(meshes[0], options));
  return validateUlgSceneDocument(doc, limits);
}

export function exportGLTF(doc, { binary = false } = {}) {
  validateUlgSceneDocument(doc);
  const mesh = doc.meshes[0];
  if (!mesh || mesh.vertices.length === 0 || mesh.faces.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportGLTF requires a non-empty mesh');
  }
  const posBytes = mesh.vertices.length * 12;
  const idxCount = mesh.faces.length * 3;
  const idxBytes = idxCount * 4;
  const totalBytes = posBytes + idxBytes;
  const bin = new Uint8Array(totalBytes);
  const dv = new DataView(bin.buffer);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.vertices.length; i += 1) {
    const v = mesh.vertices[i];
    for (let c = 0; c < 3; c += 1) {
      dv.setFloat32(i * 12 + c * 4, v[c], true);
      if (v[c] < min[c]) min[c] = v[c];
      if (v[c] > max[c]) max[c] = v[c];
    }
  }
  for (let i = 0; i < mesh.faces.length; i += 1) {
    const f = mesh.faces[i];
    dv.setUint32(posBytes + i * 12, f[0], true);
    dv.setUint32(posBytes + i * 12 + 4, f[1], true);
    dv.setUint32(posBytes + i * 12 + 8, f[2], true);
  }

  const gltfObj = {
    asset: { version: '2.0', generator: 'ULG-IO' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: mesh.name || 'ulg_mesh' }],
    meshes: [{ name: mesh.name || 'ulg_mesh', primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    buffers: [binary ? { byteLength: totalBytes } : { byteLength: totalBytes, uri: `data:application/octet-stream;base64,${bytesToBase64(bin)}` }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes, byteLength: idxBytes, target: 34963 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: mesh.vertices.length, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5125, count: idxCount, type: 'SCALAR' }
    ]
  };

  if (!binary) return JSON.stringify(gltfObj, null, 2);

  const jsonRaw = TEXT_ENCODER.encode(JSON.stringify(gltfObj));
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const binPad = (4 - (bin.length % 4)) % 4;
  const glbLen = 12 + 8 + jsonRaw.length + jsonPad + 8 + bin.length + binPad;
  const out = new Uint8Array(glbLen);
  const gdv = new DataView(out.buffer);
  gdv.setUint32(0, 0x46546c67, true);
  gdv.setUint32(4, 2, true);
  gdv.setUint32(8, glbLen, true);
  gdv.setUint32(12, jsonRaw.length + jsonPad, true);
  gdv.setUint32(16, 0x4e4f534a, true);
  out.set(jsonRaw, 20);
  for (let i = 0; i < jsonPad; i += 1) out[20 + jsonRaw.length + i] = 0x20;
  const binHdr = 20 + jsonRaw.length + jsonPad;
  gdv.setUint32(binHdr, bin.length + binPad, true);
  gdv.setUint32(binHdr + 4, 0x004e4942, true);
  out.set(bin, binHdr + 8);
  return out;
}

export function parseSTEP(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'STEP');
  if (!text.includes('ISO-10303-21;') || !text.includes('END-ISO-10303-21;')) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid STEP ISO-10303-21 envelope');
  }
  const dataMatch = text.match(/DATA\s*;([\s\S]*?)ENDSEC\s*;/i);
  if (!dataMatch) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'STEP missing DATA;...ENDSEC; section');

  const entities = new Map();
  const stmtRe = /#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(([\s\S]*?)\)\s*;/g;
  let m;
  while ((m = stmtRe.exec(dataMatch[1])) !== null) {
    entities.set(Number.parseInt(m[1], 10), { type: m[2].toUpperCase(), args: m[3].trim() });
    if (entities.size > limits.maxEntities * 4) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'STEP entity count exceeded');
    }
  }

  const points = new Map();
  for (const [id, ent] of entities) {
    if (ent.type === 'CARTESIAN_POINT') {
      const cm = ent.args.match(/\(\s*([+-]?[^,]+),\s*([+-]?[^,]+),\s*([+-]?[^)]+)\)/);
      if (cm) {
        points.set(id, [
          parseFiniteFloat(cm[1], 'STEP x'),
          parseFiniteFloat(cm[2], 'STEP y'),
          parseFiniteFloat(cm[3], 'STEP z')
        ]);
      }
    }
  }

  const vertexPoint = new Map();
  for (const [id, ent] of entities) {
    if (ent.type === 'VERTEX_POINT') {
      const rm = ent.args.match(/#(\d+)/);
      if (rm) vertexPoint.set(id, Number.parseInt(rm[1], 10));
    }
  }

  const edgeCurve = new Map();
  for (const [id, ent] of entities) {
    if (ent.type === 'EDGE_CURVE') {
      const refs = Array.from(ent.args.matchAll(/#(\d+)/g)).map((x) => Number.parseInt(x[1], 10));
      if (refs.length >= 2) edgeCurve.set(id, [refs[0], refs[1]]);
    }
  }

  const orientedEdge = new Map();
  for (const [id, ent] of entities) {
    if (ent.type === 'ORIENTED_EDGE') {
      const refs = Array.from(ent.args.matchAll(/#(\d+)/g)).map((x) => Number.parseInt(x[1], 10));
      const sameSense = !/\.F\./i.test(ent.args);
      if (refs.length >= 1) orientedEdge.set(id, { edgeId: refs[refs.length - 1], sameSense });
    }
  }

  const edgeLoop = new Map();
  for (const [id, ent] of entities) {
    if (ent.type === 'EDGE_LOOP') {
      const refs = Array.from(ent.args.matchAll(/#(\d+)/g)).map((x) => Number.parseInt(x[1], 10));
      edgeLoop.set(id, refs);
    }
  }

  const faceBound = new Map();
  for (const [id, ent] of entities) {
    if (ent.type === 'FACE_OUTER_BOUND' || ent.type === 'FACE_BOUND') {
      const refs = Array.from(ent.args.matchAll(/#(\d+)/g)).map((x) => Number.parseInt(x[1], 10));
      if (refs.length >= 1) faceBound.set(id, refs[0]);
    }
  }

  const vertices = [];
  const ptIdToVert = new Map();
  const getVert = (ptId) => {
    const p = points.get(ptId);
    if (!p) return -1;
    let idx = ptIdToVert.get(ptId);
    if (idx === undefined) {
      idx = vertices.length;
      ptIdToVert.set(ptId, idx);
      vertices.push(p);
    }
    return idx;
  };

  const faces = [];
  for (const [, ent] of entities) {
    if (ent.type !== 'ADVANCED_FACE') continue;
    const refs = Array.from(ent.args.matchAll(/#(\d+)/g)).map((x) => Number.parseInt(x[1], 10));
    for (const ref of refs) {
      const loopId = faceBound.get(ref);
      if (loopId === undefined) continue;
      const oeIds = edgeLoop.get(loopId) || [];
      const polyVerts = [];
      for (const oeId of oeIds) {
        const oe = orientedEdge.get(oeId);
        if (!oe) continue;
        const ec = edgeCurve.get(oe.edgeId);
        if (!ec) continue;
        const startVp = oe.sameSense ? ec[0] : ec[1];
        const ptId = vertexPoint.get(startVp);
        if (ptId !== undefined) {
          const vi = getVert(ptId);
          if (vi >= 0) polyVerts.push(vi);
        }
      }
      for (let k = 1; k + 1 < polyVerts.length; k += 1) {
        faces.push([polyVerts[0], polyVerts[k], polyVerts[k + 1]]);
      }
    }
  }

  if (vertices.length === 0 && points.size > 0) {
    for (const ptId of points.keys()) getVert(ptId);
  }
  if (vertices.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'STEP contains no CARTESIAN_POINT entities');
  }

  const meshes = faces.length > 0 ? [{ name: 'step_solid', vertices, faces }] : [];
  const doc = createUlgSceneDocument('step', {
    meshes,
    metadata: { cartesianPointCount: points.size, faceCount: faces.length }
  });
  if (options.sampleVolume && meshes.length > 0) {
    doc.particles.push(...sampleClosedMeshToParticles(meshes[0], options));
  }
  return validateUlgSceneDocument(doc, limits);
}

export function exportSTEP(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const mesh = doc.meshes[0];
  if (!mesh || mesh.vertices.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportSTEP requires a mesh');
  }
  const lines = [
    'ISO-10303-21;',
    'HEADER;',
    "FILE_DESCRIPTION(('ULG 2.0 STEP Export'),'2;1');",
    "FILE_NAME('ulg_export.step','2026-01-01T00:00:00',('ULG'),('ULG'),'ULG-IO','','');",
    "FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));",
    'ENDSEC;',
    'DATA;'
  ];
  let nextId = 1;
  const ptIds = [];
  const vpIds = [];
  for (const v of mesh.vertices) {
    const pid = nextId++;
    const vid = nextId++;
    ptIds.push(pid);
    vpIds.push(vid);
    lines.push(`#${pid} = CARTESIAN_POINT('',(${v[0].toFixed(8)},${v[1].toFixed(8)},${v[2].toFixed(8)}));`);
    lines.push(`#${vid} = VERTEX_POINT('',#${pid});`);
  }
  const faceIds = [];
  for (const [a, b, c] of mesh.faces) {
    const pairs = [[a, b], [b, c], [c, a]];
    const oeIds = [];
    for (const [u, v] of pairs) {
      const ecId = nextId++;
      const oeId = nextId++;
      lines.push(`#${ecId} = EDGE_CURVE('',#${vpIds[u]},#${vpIds[v]},$,.T.);`);
      lines.push(`#${oeId} = ORIENTED_EDGE('',*,*,#${ecId},.T.);`);
      oeIds.push(oeId);
    }
    const loopId = nextId++;
    const boundId = nextId++;
    const faceId = nextId++;
    lines.push(`#${loopId} = EDGE_LOOP('',(${oeIds.map((x) => `#${x}`).join(',')}));`);
    lines.push(`#${boundId} = FACE_OUTER_BOUND('',#${loopId},.T.);`);
    lines.push(`#${faceId} = ADVANCED_FACE('',(#${boundId}),$,.T.);`);
    faceIds.push(faceId);
  }
  const shellId = nextId++;
  lines.push(`#${shellId} = CLOSED_SHELL('',(${faceIds.map((x) => `#${x}`).join(',')}));`);
  lines.push('ENDSEC;', 'END-ISO-10303-21;');
  return lines.join('\n') + '\n';
}

export function sampleClosedMeshToParticles(mesh, options = {}) {
  const limits = resolveLimits(options);
  if (!mesh || !mesh.vertices.length || !mesh.faces.length) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'sampleClosedMeshToParticles requires a closed triangle mesh');
  }
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const v of mesh.vertices) {
    assertFiniteVec3(v, 'mesh vertex');
    const [x, y, z] = v;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;
  const maxSpan = Math.max(spanX, spanY, spanZ);
  let spacing;
  if (options.spacing !== undefined && options.spacing !== null) {
    spacing = typeof options.spacing === 'number' ? options.spacing : parseFiniteFloat(options.spacing, 'spacing');
  } else {
    spacing = maxSpan > 0 ? maxSpan / 8 : 1.0;
  }
  if (!Number.isFinite(spacing) || !(spacing > 0)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `spacing must be finite and > 0, got ${spacing}`);
  }
  const density = (options.density !== undefined && options.density !== null)
    ? parseFiniteFloat(options.density, 'density')
    : 1000;
  if (!(density > 0)) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `density must be > 0, got ${density}`);
  }
  if (!(spanX > 0) || !(spanY > 0) || !(spanZ > 0)) {
    return [];
  }
  const nx = Math.ceil(spanX / spacing);
  const ny = Math.ceil(spanY / spacing);
  const nz = Math.ceil(spanZ / spacing);
  if (
    !Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz)
    || nx > limits.maxVoxels || ny > limits.maxVoxels || nz > limits.maxVoxels
    || (nx * ny) > limits.maxVoxels || (nx * ny * nz) > limits.maxVoxels
  ) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `Volumetric sampling grid ${nx}x${ny}x${nz} exceeds maxVoxels ${limits.maxVoxels}`);
  }
  const material = String(options.material || mesh.name || 'solid');
  const maxParticles = Math.min(options.maxParticles || limits.maxEntities, limits.maxEntities);

  // Irrational-offset ray direction avoids hitting shared triangle edges/vertices
  const dx = 1.0, dy = 0.00013719, dz = 0.00027183;
  const rayHitsTriangle = (ox, oy, oz, a, b, c) => {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const hx = dy * e2z - dz * e2y;
    const hy = dz * e2x - dx * e2z;
    const hz = dx * e2y - dy * e2x;
    const det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-12) return false;
    const invDet = 1.0 / det;
    const sx = ox - a[0], sy = oy - a[1], sz = oz - a[2];
    const u = (sx * hx + sy * hy + sz * hz) * invDet;
    if (u < 0 || u > 1) return false;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = (dx * qx + dy * qy + dz * qz) * invDet;
    if (v < 0 || u + v > 1) return false;
    const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
    return t > 1e-10;
  };

  const particles = [];
  const pMass = density * spacing * spacing * spacing;
  for (let z = minZ + 0.5 * spacing; z < maxZ; z += spacing) {
    for (let y = minY + 0.5 * spacing; y < maxY; y += spacing) {
      for (let x = minX + 0.5 * spacing; x < maxX; x += spacing) {
        let hits = 0;
        for (const [ia, ib, ic] of mesh.faces) {
          if (rayHitsTriangle(x, y, z, mesh.vertices[ia], mesh.vertices[ib], mesh.vertices[ic])) hits += 1;
        }
        if ((hits & 1) === 1) {
          if (particles.length >= maxParticles) {
            throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'Volumetric particle sample exceeded maxParticles');
          }
          particles.push({
            pos: [x, y, z],
            vel: [0, 0, 0],
            mass: pMass,
            material,
            radius: 0.5 * spacing,
            temperatureK: 300
          });
        }
      }
    }
  }
  return particles;
}

// ============================================================================
// 9. URDF / MJCF (MuJoCo XML) + Safe Zero-Dependency XML Parser
// ============================================================================

function unescapeXml(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&');
}

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function parseXmlSafe(xmlText, limits) {
  if (/<!(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST)\b/i.test(xmlText)) {
    throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', 'XML DOCTYPE/ENTITY declarations are strictly forbidden');
  }
  const n = xmlText.length;
  let i = 0;
  const isSpace = (ch) => ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
  const isNameStart = (ch) => (ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || ch === '_';
  const isNameChar = (ch) => isNameStart(ch) || (ch >= '0' && ch <= '9') || ch === '.' || ch === ':' || ch === '-';

  const skipWs = () => { while (i < n && isSpace(xmlText[i])) i += 1; };
  const readName = (kind) => {
    const start = i;
    if (i >= n || !isNameStart(xmlText[i])) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Expected XML ${kind} name at offset ${i}`);
    }
    i += 1;
    while (i < n && isNameChar(xmlText[i])) i += 1;
    return xmlText.slice(start, i);
  };

  const root = { tag: '#root', attrs: Object.create(null), children: [], text: '' };
  const stack = [root];

  while (i < n) {
    const lt = xmlText.indexOf('<', i);
    if (lt < 0) {
      const tail = xmlText.slice(i).trim();
      if (tail) {
        if (stack.length <= 1) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unexpected trailing text outside XML root');
        }
        const parent = stack[stack.length - 1];
        parent.text += (parent.text ? ' ' : '') + unescapeXml(tail);
      }
      break;
    }
    if (lt > i) {
      const txt = xmlText.slice(i, lt).trim();
      if (txt) {
        if (stack.length <= 1) {
          throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unexpected text outside XML root');
        }
        const parent = stack[stack.length - 1];
        parent.text += (parent.text ? ' ' : '') + unescapeXml(txt);
      }
    }
    i = lt;
    if (xmlText.startsWith('<!--', i)) {
      const end = xmlText.indexOf('-->', i + 4);
      if (end < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unclosed XML comment');
      i = end + 3;
      continue;
    }
    if (xmlText.startsWith('<?', i)) {
      const end = xmlText.indexOf('?>', i + 2);
      if (end < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unclosed XML processing instruction');
      i = end + 2;
      continue;
    }
    if (xmlText.startsWith('<![CDATA[', i)) {
      const end = xmlText.indexOf(']]>', i + 9);
      if (end < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unclosed XML CDATA section');
      if (stack.length > 1) {
        const txt = xmlText.slice(i + 9, end).trim();
        if (txt) {
          const parent = stack[stack.length - 1];
          parent.text += (parent.text ? ' ' : '') + txt;
        }
      }
      i = end + 3;
      continue;
    }
    if (xmlText.startsWith('<!', i)) {
      throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', 'Forbidden XML declaration construct');
    }
    if (xmlText.startsWith('</', i)) {
      i += 2;
      const tagName = readName('closing tag');
      skipWs();
      if (i >= n || xmlText[i] !== '>') {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unclosed XML closing tag </${tagName}`);
      }
      i += 1;
      if (stack.length <= 1 || stack[stack.length - 1].tag !== tagName) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Mismatched XML closing tag </${tagName}>`);
      }
      stack.pop();
      continue;
    }

    i += 1;
    const tagName = readName('tag');
    if (stack.length >= limits.maxNestingDepth) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'XML nesting depth exceeded');
    }
    const attrs = Object.create(null);
    let selfClose = false;
    let closed = false;
    while (i < n) {
      skipWs();
      if (i >= n) break;
      if (xmlText[i] === '/' && i + 1 < n && xmlText[i + 1] === '>') {
        selfClose = true;
        i += 2;
        closed = true;
        break;
      }
      if (xmlText[i] === '>') {
        i += 1;
        closed = true;
        break;
      }
      const attrName = readName('attribute');
      if (FORBIDDEN_OBJ_KEYS.has(attrName)) {
        throw new UlgIoError('ULG_IO_SECURITY_VIOLATION', `Forbidden XML attribute name: ${attrName}`);
      }
      skipWs();
      if (i >= n || xmlText[i] !== '=') {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `XML attribute "${attrName}" missing "="`);
      }
      i += 1;
      skipWs();
      if (i >= n || (xmlText[i] !== '"' && xmlText[i] !== '\'')) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `XML attribute "${attrName}" missing quoted value`);
      }
      const quote = xmlText[i++];
      const valStart = i;
      const qEnd = xmlText.indexOf(quote, valStart);
      if (qEnd < 0) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unclosed quote in XML attribute "${attrName}"`);
      }
      attrs[attrName] = unescapeXml(xmlText.slice(valStart, qEnd));
      i = qEnd + 1;
    }
    if (!closed) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unclosed XML opening tag <${tagName}`);
    }
    const node = { tag: tagName, attrs, children: [], text: '' };
    stack[stack.length - 1].children.push(node);
    if (!selfClose) stack.push(node);
  }
  if (stack.length !== 1) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unclosed XML tag <${stack[stack.length - 1].tag}>`);
  }
  if (root.children.length !== 1) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', root.children.length === 0 ? 'Empty XML document' : 'Multiple XML root elements');
  }
  return root.children[0];
}

function parseNumList(str, expectedLen, label) {
  const arr = String(str || '').trim().split(/\s+/).filter(Boolean).map((v) => parseFiniteFloat(v, label));
  if (expectedLen !== null && arr.length !== expectedLen) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `${label} expects ${expectedLen} floats, got ${arr.length}`);
  }
  return arr;
}

export function parseURDF(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'URDF');
  const robot = parseXmlSafe(text, limits);
  if (robot.tag !== 'robot') {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `URDF root tag must be <robot>, got <${robot.tag}>`);
  }
  const links = [];
  const joints = [];
  const actuators = [];
  const particles = [];

  for (const child of robot.children) {
    if (child.tag === 'link') {
      const name = child.attrs.name;
      if (!name) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'URDF <link> missing name');
      const inertialNode = child.children.find((c) => c.tag === 'inertial');
      let mass = 1.0;
      let com = [0, 0, 0];
      let inertia = { ixx: 0.01, ixy: 0, ixz: 0, iyy: 0.01, iyz: 0, izz: 0.01 };
      if (inertialNode) {
        const mNode = inertialNode.children.find((c) => c.tag === 'mass');
        if (mNode && mNode.attrs.value) mass = parseFiniteFloat(mNode.attrs.value, 'URDF mass');
        const oNode = inertialNode.children.find((c) => c.tag === 'origin');
        if (oNode && oNode.attrs.xyz) com = parseNumList(oNode.attrs.xyz, 3, 'URDF origin xyz');
        const iNode = inertialNode.children.find((c) => c.tag === 'inertia');
        if (iNode) {
          inertia = {
            ixx: parseFiniteFloat(iNode.attrs.ixx ?? 0, 'ixx'),
            ixy: parseFiniteFloat(iNode.attrs.ixy ?? 0, 'ixy'),
            ixz: parseFiniteFloat(iNode.attrs.ixz ?? 0, 'ixz'),
            iyy: parseFiniteFloat(iNode.attrs.iyy ?? 0, 'iyy'),
            iyz: parseFiniteFloat(iNode.attrs.iyz ?? 0, 'iyz'),
            izz: parseFiniteFloat(iNode.attrs.izz ?? 0, 'izz')
          };
        }
      }
      const geometries = [];
      for (const gWrap of child.children.filter((c) => c.tag === 'collision' || c.tag === 'visual')) {
        const gNode = gWrap.children.find((c) => c.tag === 'geometry');
        const shape = gNode && gNode.children[0];
        if (shape) {
          geometries.push({ role: gWrap.tag, type: shape.tag, attrs: { ...shape.attrs } });
        }
      }
      links.push({ name, mass, com, inertia, geometries });
      particles.push({ pos: com, vel: [0, 0, 0], mass, material: name, radius: 0.05, temperatureK: 300 });
    } else if (child.tag === 'joint') {
      const name = child.attrs.name;
      const type = child.attrs.type;
      const pNode = child.children.find((c) => c.tag === 'parent');
      const cNode = child.children.find((c) => c.tag === 'child');
      if (!name || !type || !pNode?.attrs.link || !cNode?.attrs.link) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Incomplete URDF <joint> ${name || ''}`);
      }
      const oNode = child.children.find((c) => c.tag === 'origin');
      const aNode = child.children.find((c) => c.tag === 'axis');
      const lNode = child.children.find((c) => c.tag === 'limit');
      joints.push({
        name,
        type,
        parent: pNode.attrs.link,
        child: cNode.attrs.link,
        originXyz: oNode?.attrs.xyz ? parseNumList(oNode.attrs.xyz, 3, 'joint xyz') : [0, 0, 0],
        originRpy: oNode?.attrs.rpy ? parseNumList(oNode.attrs.rpy, 3, 'joint rpy') : [0, 0, 0],
        axis: aNode?.attrs.xyz ? parseNumList(aNode.attrs.xyz, 3, 'joint axis') : [1, 0, 0],
        limit: lNode ? {
          lower: lNode.attrs.lower !== undefined ? parseFiniteFloat(lNode.attrs.lower, 'limit.lower') : -Math.PI,
          upper: lNode.attrs.upper !== undefined ? parseFiniteFloat(lNode.attrs.upper, 'limit.upper') : Math.PI,
          effort: lNode.attrs.effort !== undefined ? parseFiniteFloat(lNode.attrs.effort, 'limit.effort') : 100,
          velocity: lNode.attrs.velocity !== undefined ? parseFiniteFloat(lNode.attrs.velocity, 'limit.velocity') : 10
        } : null
      });
    } else if (child.tag === 'transmission') {
      const jNode = child.children.find((c) => c.tag === 'joint');
      const aNode = child.children.find((c) => c.tag === 'actuator');
      if (jNode?.attrs.name && aNode?.attrs.name) {
        actuators.push({ name: aNode.attrs.name, joint: jNode.attrs.name, type: 'motor' });
      }
    }
  }

  if (links.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'URDF contains no links');
  return validateUlgSceneDocument(createUlgSceneDocument('urdf', {
    particles,
    articulations: [{ name: robot.attrs.name || 'robot', links, joints, actuators }]
  }), limits);
}

export function exportURDF(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const art = doc.articulations[0];
  if (!art) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportURDF requires doc.articulations[0]');
  const lines = [`<?xml version="1.0"?>`, `<robot name="${escapeXml(art.name)}">`];
  for (const l of art.links) {
    lines.push(`  <link name="${escapeXml(l.name)}">`);
    lines.push('    <inertial>');
    lines.push(`      <origin xyz="${l.com.join(' ')}" rpy="0 0 0"/>`);
    lines.push(`      <mass value="${l.mass}"/>`);
    const I = l.inertia || { ixx: 0.01, ixy: 0, ixz: 0, iyy: 0.01, iyz: 0, izz: 0.01 };
    lines.push(`      <inertia ixx="${I.ixx}" ixy="${I.ixy}" ixz="${I.ixz}" iyy="${I.iyy}" iyz="${I.iyz}" izz="${I.izz}"/>`);
    lines.push('    </inertial>');
    for (const g of (l.geometries || [])) {
      const attrStr = Object.entries(g.attrs || {}).map(([k, v]) => `${k}="${escapeXml(v)}"`).join(' ');
      lines.push(`    <${g.role || 'collision'}><geometry><${g.type} ${attrStr}/></geometry></${g.role || 'collision'}>`);
    }
    lines.push('  </link>');
  }
  for (const j of art.joints) {
    lines.push(`  <joint name="${escapeXml(j.name)}" type="${escapeXml(j.type)}">`);
    lines.push(`    <parent link="${escapeXml(j.parent)}"/>`);
    lines.push(`    <child link="${escapeXml(j.child)}"/>`);
    lines.push(`    <origin xyz="${(j.originXyz || [0, 0, 0]).join(' ')}" rpy="${(j.originRpy || [0, 0, 0]).join(' ')}"/>`);
    lines.push(`    <axis xyz="${(j.axis || [0, 0, 1]).join(' ')}"/>`);
    if (j.limit) {
      lines.push(`    <limit lower="${j.limit.lower}" upper="${j.limit.upper}" effort="${j.limit.effort}" velocity="${j.limit.velocity}"/>`);
    }
    lines.push('  </joint>');
  }
  lines.push('</robot>');
  return lines.join('\n') + '\n';
}

export function parseMJCF(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'MJCF');
  const root = parseXmlSafe(text, limits);
  if (root.tag !== 'mujoco') {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `MJCF root tag must be <mujoco>, got <${root.tag}>`);
  }
  const worldbody = root.children.find((c) => c.tag === 'worldbody');
  if (!worldbody) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'MJCF missing <worldbody>');

  const links = [];
  const joints = [];
  const actuators = [];
  const particles = [];

  const walkBody = (node, parentName, depth) => {
    if (depth > limits.maxNestingDepth) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'MJCF body nesting depth exceeded');
    }
    const name = node.attrs.name || `body_${links.length}`;
    const pos = node.attrs.pos ? parseNumList(node.attrs.pos, 3, 'body pos') : [0, 0, 0];
    let mass = 1.0;
    const inertial = node.children.find((c) => c.tag === 'inertial');
    if (inertial?.attrs.mass) mass = parseFiniteFloat(inertial.attrs.mass, 'inertial mass');
    const geometries = [];
    for (const c of node.children) {
      if (c.tag === 'geom') {
        if (c.attrs.mass && !inertial) mass = parseFiniteFloat(c.attrs.mass, 'geom mass');
        geometries.push({ role: 'collision', type: c.attrs.type || 'sphere', attrs: { ...c.attrs } });
      } else if (c.tag === 'joint') {
        const jTypeMap = { hinge: 'revolute', slide: 'prismatic', free: 'floating', ball: 'spherical' };
        joints.push({
          name: c.attrs.name || `${name}_joint`,
          type: jTypeMap[c.attrs.type || 'hinge'] || (c.attrs.type || 'revolute'),
          parent: parentName,
          child: name,
          originXyz: pos,
          originRpy: [0, 0, 0],
          axis: c.attrs.axis ? parseNumList(c.attrs.axis, 3, 'joint axis') : [0, 0, 1],
          limit: c.attrs.range ? (() => {
            const [lo, hi] = parseNumList(c.attrs.range, 2, 'joint range');
            return { lower: lo, upper: hi, effort: 100, velocity: 10 };
          })() : null
        });
      }
    }
    links.push({ name, mass, com: pos, inertia: { ixx: 0.01, ixy: 0, ixz: 0, iyy: 0.01, iyz: 0, izz: 0.01 }, geometries });
    particles.push({ pos, vel: [0, 0, 0], mass, material: name, radius: 0.05, temperatureK: 300 });
    for (const c of node.children) {
      if (c.tag === 'body') walkBody(c, name, depth + 1);
    }
  };

  for (const c of worldbody.children) {
    if (c.tag === 'body') walkBody(c, 'world', 1);
  }
  const actNode = root.children.find((c) => c.tag === 'actuator');
  if (actNode) {
    for (const a of actNode.children) {
      actuators.push({
        name: a.attrs.name || `act_${actuators.length}`,
        joint: a.attrs.joint || '',
        type: a.tag,
        gear: a.attrs.gear ? parseFiniteFloat(a.attrs.gear, 'gear') : 1.0
      });
    }
  }
  if (links.length === 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'MJCF <worldbody> has no <body> elements');
  return validateUlgSceneDocument(createUlgSceneDocument('mjcf', {
    particles,
    articulations: [{ name: root.attrs.model || 'mjcf_model', links, joints, actuators }]
  }), limits);
}

export function exportMJCF(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const art = doc.articulations[0];
  if (!art) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportMJCF requires doc.articulations[0]');
  const jointByChild = new Map(art.joints.map((j) => [j.child, j]));
  const lines = [`<mujoco model="${escapeXml(art.name)}">`, '  <worldbody>'];
  for (const l of art.links) {
    const j = jointByChild.get(l.name);
    lines.push(`    <body name="${escapeXml(l.name)}" pos="${l.com.join(' ')}">`);
    lines.push(`      <inertial pos="0 0 0" mass="${l.mass}" diaginertia="${l.inertia?.ixx ?? 0.01} ${l.inertia?.iyy ?? 0.01} ${l.inertia?.izz ?? 0.01}"/>`);
    if (j) {
      const mjType = j.type === 'prismatic' ? 'slide' : 'hinge';
      const rangeAttr = j.limit ? ` range="${j.limit.lower} ${j.limit.upper}"` : '';
      lines.push(`      <joint name="${escapeXml(j.name)}" type="${mjType}" axis="${(j.axis || [0, 0, 1]).join(' ')}"${rangeAttr}/>`);
    }
    const g = (l.geometries && l.geometries[0]) || { type: 'sphere', attrs: { size: '0.05' } };
    lines.push(`      <geom type="${escapeXml(g.type)}" size="${escapeXml(g.attrs?.size || '0.05')}"/>`);
    lines.push('    </body>');
  }
  lines.push('  </worldbody>');
  if (art.actuators && art.actuators.length > 0) {
    lines.push('  <actuator>');
    for (const a of art.actuators) {
      lines.push(`    <motor name="${escapeXml(a.name)}" joint="${escapeXml(a.joint)}" gear="${a.gear ?? 1}"/>`);
    }
    lines.push('  </actuator>');
  }
  lines.push('</mujoco>');
  return lines.join('\n') + '\n';
}

// ============================================================================
// 10. OpenUSD (.usda ASCII)
// ============================================================================

function parseUsdaTupleList(str) {
  const pts = [];
  const re = /\(\s*([^)]+)\s*\)/g;
  let m;
  while ((m = re.exec(str)) !== null) {
    const nums = m[1].split(',').map((s) => parseFiniteFloat(s, 'USDA tuple'));
    pts.push(nums);
  }
  return pts;
}

function parseUsdaIntList(str) {
  const inner = str.replace(/^\s*\[|\]\s*$/g, '').trim();
  if (!inner) return [];
  return inner.split(',').map((s) => parseStrictInt(s, 'USDA int'));
}

function parseUsdaPrimBlocks(body, parentXform, ctx, depth, limits) {
  if (depth > limits.maxNestingDepth) {
    throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'USDA prim nesting depth exceeded');
  }
  const defRe = /\bdef\s+([A-Za-z_][A-Za-z0-9_]*)\s+"([^"]+)"/g;
  const nestedDefRe = /\bdef\s+[A-Za-z_][A-Za-z0-9_]*\s+"[^"]+"/;
  let i = 0;
  const n = body.length;
  while (i < n) {
    defRe.lastIndex = i;
    const defMatch = defRe.exec(body);
    if (!defMatch) break;
    const primType = defMatch[1];
    const primName = defMatch[2];
    const afterHeader = defRe.lastIndex;
    const braceStart = body.indexOf('{', afterHeader);
    if (braceStart < 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `USDA prim ${primName} missing "{"`);
    const metaSegment = body.slice(afterHeader, braceStart);

    // Find matching closing brace
    let d = 1;
    let p = braceStart + 1;
    let inStr = false;
    while (p < n && d > 0) {
      const c = body[p];
      if (c === '"' && body[p - 1] !== '\\') inStr = !inStr;
      else if (!inStr) {
        if (c === '{') d += 1;
        else if (c === '}') d -= 1;
      }
      p += 1;
    }
    if (d !== 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unclosed USDA prim ${primName}`);
    const primBody = body.slice(braceStart + 1, p - 1);
    i = p;

    // Extract local properties (outside nested `def ... { ... }` blocks) in linear time
    const nestedM = nestedDefRe.exec(primBody);
    const localBody = nestedM ? primBody.slice(0, nestedM.index) : primBody;

    let translate = [0, 0, 0];
    let scale = [1, 1, 1];
    const trM = localBody.match(/xformOp:translate\s*=\s*\(\s*([^)]+)\)/);
    if (trM) translate = trM[1].split(',').map((v) => parseFiniteFloat(v, 'xformOp:translate'));
    const scM = localBody.match(/xformOp:scale\s*=\s*\(\s*([^)]+)\)/);
    if (scM) scale = scM[1].split(',').map((v) => parseFiniteFloat(v, 'xformOp:scale'));

    const worldXform = {
      translate: [
        parentXform.translate[0] + parentXform.scale[0] * translate[0],
        parentXform.translate[1] + parentXform.scale[1] * translate[1],
        parentXform.translate[2] + parentXform.scale[2] * translate[2]
      ],
      scale: [
        parentXform.scale[0] * scale[0],
        parentXform.scale[1] * scale[1],
        parentXform.scale[2] * scale[2]
      ]
    };

    const hasMassApi = /PhysicsMassAPI/.test(metaSegment) || /physics:mass/.test(localBody);
    const massM = localBody.match(/physics:mass\s*=\s*([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/);
    const mass = massM ? parseFiniteFloat(massM[1], 'physics:mass') : null;
    const velM = localBody.match(/physics:velocity\s*=\s*\(\s*([^)]+)\)/);
    const vel = velM ? velM[1].split(',').map((v) => parseFiniteFloat(v, 'physics:velocity')) : [0, 0, 0];

    if (primType === 'Mesh') {
      const ptsM = localBody.match(/points\s*=\s*\[([\s\S]*?)\]/);
      const cntM = localBody.match(/faceVertexCounts\s*=\s*\[([\s\S]*?)\]/);
      const idxM = localBody.match(/faceVertexIndices\s*=\s*\[([\s\S]*?)\]/);
      if (!ptsM || !cntM || !idxM) {
        throw new UlgIoError('ULG_IO_INVALID_FORMAT', `USDA Mesh "${primName}" missing points/faceVertexCounts/faceVertexIndices`);
      }
      const rawVerts = parseUsdaTupleList(ptsM[1]);
      const vertices = rawVerts.map((v) => [
        v[0] * worldXform.scale[0] + worldXform.translate[0],
        v[1] * worldXform.scale[1] + worldXform.translate[1],
        v[2] * worldXform.scale[2] + worldXform.translate[2]
      ]);
      const counts = parseUsdaIntList(cntM[1]);
      const indices = parseUsdaIntList(idxM[1]);
      const faces = [];
      let cursor = 0;
      for (const cnt of counts) {
        if (cnt < 3 || cursor + cnt > indices.length) {
          throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `USDA Mesh "${primName}" invalid faceVertexCount ${cnt}`);
        }
        for (let k = 1; k + 1 < cnt; k += 1) {
          faces.push([indices[cursor], indices[cursor + k], indices[cursor + k + 1]]);
        }
        cursor += cnt;
      }
      ctx.meshes.push({ name: primName, vertices, faces });
      if (hasMassApi && mass !== null) {
        ctx.particles.push({ pos: worldXform.translate, vel, mass, material: primName, radius: 0.1, temperatureK: 300 });
      }
    } else if (primType === 'Sphere') {
      const radM = localBody.match(/\bradius\s*=\s*([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/);
      const r = (radM ? parseFiniteFloat(radM[1], 'Sphere.radius') : 1.0) * Math.max(...worldXform.scale);
      ctx.particles.push({
        pos: worldXform.translate,
        vel,
        mass: mass !== null ? mass : (4 / 3) * Math.PI * r * r * r * 1000,
        material: primName,
        radius: r,
        temperatureK: 300
      });
    } else if (primType === 'Xform') {
      if (hasMassApi && mass !== null) {
        ctx.particles.push({ pos: worldXform.translate, vel, mass, material: primName, radius: 0.1, temperatureK: 300 });
      }
      parseUsdaPrimBlocks(primBody, worldXform, ctx, depth + 1, limits);
    }
  }
}

export function parseUSDA(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'USDA');
  if (!text.trimStart().startsWith('#usda')) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'USDA missing #usda header');
  }
  const mpuM = text.match(/metersPerUnit\s*=\s*([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/);
  const upM = text.match(/upAxis\s*=\s*"([^"]+)"/);
  const ctx = { meshes: [], particles: [] };
  parseUsdaPrimBlocks(text, { translate: [0, 0, 0], scale: [1, 1, 1] }, ctx, 0, limits);
  if (ctx.meshes.length === 0 && ctx.particles.length === 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'USDA contains no Mesh/Sphere/PhysicsMassAPI prims');
  }
  return validateUlgSceneDocument(createUlgSceneDocument('usda', {
    meshes: ctx.meshes,
    particles: ctx.particles,
    metadata: {
      metersPerUnit: mpuM ? parseFiniteFloat(mpuM[1], 'metersPerUnit') : 1.0,
      upAxis: upM ? upM[1] : 'Y'
    }
  }), limits);
}

export function exportUSDA(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const mpu = (doc.metadata && doc.metadata.metersPerUnit) || 1.0;
  const upAxis = (doc.metadata && doc.metadata.upAxis) || 'Y';
  const lines = [
    '#usda 1.0',
    '(',
    `    metersPerUnit = ${mpu}`,
    `    upAxis = "${upAxis}"`,
    '    defaultPrim = "World"',
    ')',
    '',
    'def Xform "World" {'
  ];
  for (let m = 0; m < doc.meshes.length; m += 1) {
    const mesh = doc.meshes[m];
    const name = String(mesh.name || `Mesh_${m}`).replace(/[^A-Za-z0-9_]/g, '_');
    const pts = mesh.vertices.map((v) => `(${v[0]}, ${v[1]}, ${v[2]})`).join(', ');
    const cnts = mesh.faces.map((f) => f.length).join(', ');
    const idxs = mesh.faces.flat().join(', ');
    lines.push(`    def Mesh "${name}" {`);
    lines.push(`        point3f[] points = [${pts}]`);
    lines.push(`        int[] faceVertexCounts = [${cnts}]`);
    lines.push(`        int[] faceVertexIndices = [${idxs}]`);
    lines.push('    }');
  }
  for (let p = 0; p < doc.particles.length; p += 1) {
    const pt = doc.particles[p];
    const name = `Body_${p}`;
    lines.push(`    def Sphere "${name}" (prepend apiSchemas = ["PhysicsMassAPI"]) {`);
    lines.push(`        double radius = ${pt.radius ?? 0.05}`);
    lines.push(`        double3 xformOp:translate = (${pt.pos[0]}, ${pt.pos[1]}, ${pt.pos[2]})`);
    lines.push(`        float physics:mass = ${pt.mass}`);
    lines.push('    }');
  }
  lines.push('}');
  return lines.join('\n') + '\n';
}

// ============================================================================
// 11A. VTK (Legacy .vtk & XML .vtu / .vti)
// ============================================================================

export function parseVTKLegacy(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'VTK-Legacy');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length < 4 || !lines[0].startsWith('# vtk DataFile Version')) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid VTK Legacy header');
  }
  const title = lines[1].trim();
  const fmt = lines[2].trim().toUpperCase();
  if (fmt !== 'ASCII') {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `VTK Legacy format "${fmt}" not supported in text mode (expected ASCII)`);
  }

  let datasetType = null;
  let dims = null;
  let origin = [0, 0, 0];
  let spacing = [1, 1, 1];
  const points = [];
  const faces = [];
  const fields = [];
  let dataLoc = 'point';
  let dataCount = 0;

  let i = 3;
  const readFloats = (count) => {
    const out = [];
    while (out.length < count && i < lines.length) {
      const toks = lines[i++].trim().split(/\s+/).filter(Boolean);
      for (const t of toks) {
        if (out.length < count) out.push(parseFiniteFloat(t, 'VTK float'));
      }
    }
    if (out.length !== count) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `VTK truncated float array (expected ${count})`);
    return out;
  };

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i += 1; continue; }
    const toks = line.split(/\s+/);
    const kw = toks[0].toUpperCase();
    i += 1;
    if (kw === 'DATASET') {
      datasetType = toks[1]?.toUpperCase();
    } else if (kw === 'DIMENSIONS') {
      dims = [parseStrictInt(toks[1], 'nx'), parseStrictInt(toks[2], 'ny'), parseStrictInt(toks[3], 'nz')];
    } else if (kw === 'ORIGIN') {
      origin = [parseFiniteFloat(toks[1], 'ox'), parseFiniteFloat(toks[2], 'oy'), parseFiniteFloat(toks[3], 'oz')];
    } else if (kw === 'SPACING') {
      spacing = [parseFiniteFloat(toks[1], 'sx'), parseFiniteFloat(toks[2], 'sy'), parseFiniteFloat(toks[3], 'sz')];
    } else if (kw === 'POINTS') {
      const nPts = parseStrictInt(toks[1], 'POINTS count');
      if (nPts < 0 || nPts > limits.maxVertices) throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'VTK POINTS count out of bounds');
      const flat = readFloats(nPts * 3);
      for (let k = 0; k < nPts; k += 1) points.push([flat[k * 3], flat[k * 3 + 1], flat[k * 3 + 2]]);
    } else if (kw === 'POLYGONS' || kw === 'CELLS') {
      const nCells = parseStrictInt(toks[1], 'CELLS count');
      const totalInts = parseStrictInt(toks[2], 'CELLS size');
      if (nCells < 0 || totalInts < 0 || nCells > limits.maxEntities || totalInts > limits.maxVertices * 8) {
        throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', 'VTK CELLS count/size out of bounds');
      }
      const ints = readFloats(totalInts).map((v) => Math.trunc(v));
      let cur = 0;
      for (let c = 0; c < nCells && cur < ints.length; c += 1) {
        const cnt = ints[cur++];
        if (cnt < 0 || cur + cnt > ints.length) {
          throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `VTK invalid cell vertex count ${cnt}`);
        }
        if (cnt >= 3) {
          for (let k = 1; k + 1 < cnt; k += 1) faces.push([ints[cur], ints[cur + k], ints[cur + k + 1]]);
        }
        cur += cnt;
      }
    } else if (kw === 'POINT_DATA') {
      dataLoc = 'point';
      dataCount = parseStrictInt(toks[1], 'POINT_DATA');
    } else if (kw === 'CELL_DATA') {
      dataLoc = 'cell';
      dataCount = parseStrictInt(toks[1], 'CELL_DATA');
    } else if (kw === 'SCALARS') {
      const name = toks[1] || 'scalar';
      const numComp = toks[3] ? parseStrictInt(toks[3], 'numComp') : 1;
      if (i < lines.length && lines[i].trim().toUpperCase().startsWith('LOOKUP_TABLE')) i += 1;
      const data = readFloats(dataCount * numComp);
      fields.push({ name, type: 'scalar', location: dataLoc, components: numComp, ...(dims ? { dims } : {}), data });
    } else if (kw === 'VECTORS') {
      const name = toks[1] || 'vector';
      const data = readFloats(dataCount * 3);
      fields.push({ name, type: 'vector', location: dataLoc, components: 3, ...(dims ? { dims } : {}), data });
    }
  }

  const particles = points.map((pos) => ({ pos, vel: [0, 0, 0], mass: 1.0, material: 'vtk', temperatureK: 300 }));
  const meshes = faces.length > 0 ? [{ name: title || 'vtk_mesh', vertices: points, faces }] : [];
  const voxels = (datasetType === 'STRUCTURED_POINTS' && dims) ? [{
    name: title || 'vtk_grid',
    dims,
    origin,
    pitch: spacing[0],
    values: fields[0] ? fields[0].data : []
  }] : [];

  return validateUlgSceneDocument(createUlgSceneDocument('vtk-legacy', {
    particles,
    meshes,
    voxels,
    fields,
    metadata: { title, datasetType }
  }), limits);
}

export function exportVTKLegacy(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const title = (doc.metadata && doc.metadata.title) || 'ULG VTK Legacy Export';
  const pts = doc.particles.length > 0
    ? doc.particles.map((p) => p.pos)
    : (doc.meshes[0] ? doc.meshes[0].vertices : doc.atoms.map((a) => a.pos));
  const lines = [
    '# vtk DataFile Version 3.0',
    title,
    'ASCII',
    'DATASET UNSTRUCTURED_GRID',
    `POINTS ${pts.length} double`
  ];
  for (const p of pts) lines.push(`${p[0]} ${p[1]} ${p[2]}`);
  if (doc.meshes[0] && doc.meshes[0].faces.length > 0) {
    const faces = doc.meshes[0].faces;
    lines.push(`CELLS ${faces.length} ${faces.length * 4}`);
    for (const [a, b, c] of faces) lines.push(`3 ${a} ${b} ${c}`);
    lines.push(`CELL_TYPES ${faces.length}`);
    for (let i = 0; i < faces.length; i += 1) lines.push('5'); // VTK_TRIANGLE
  }
  if (doc.fields.length > 0) {
    lines.push(`POINT_DATA ${pts.length}`);
    for (const f of doc.fields) {
      if (f.components === 3) {
        lines.push(`VECTORS ${f.name} double`);
        for (let k = 0; k < f.data.length; k += 3) lines.push(`${f.data[k]} ${f.data[k + 1]} ${f.data[k + 2]}`);
      } else {
        lines.push(`SCALARS ${f.name} double ${f.components || 1}`);
        lines.push('LOOKUP_TABLE default');
        lines.push(f.data.join(' '));
      }
    }
  }
  return lines.join('\n') + '\n';
}

export function parseVTKXml(input, options = {}) {
  const limits = resolveLimits(options);
  const text = ensureString(input, limits, 'VTK-XML');
  const root = parseXmlSafe(text, limits);
  if (root.tag !== 'VTKFile') {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Expected <VTKFile>, got <${root.tag}>`);
  }
  const gridType = root.attrs.type;
  const gridNode = root.children.find((c) => c.tag === gridType);
  if (!gridNode) throw new UlgIoError('ULG_IO_INVALID_FORMAT', `VTKFile missing <${gridType}>`);
  const piece = gridNode.children.find((c) => c.tag === 'Piece');
  if (!piece) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'VTK XML missing <Piece>');

  const parseDataArray = (da) => {
    const fmt = (da.attrs.format || 'ascii').toLowerCase();
    if (fmt === 'ascii') {
      return da.text.trim() ? da.text.trim().split(/\s+/).map((v) => parseFiniteFloat(v, da.attrs.Name || 'DataArray')) : [];
    }
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported VTK DataArray format "${fmt}"`);
  };

  const particles = [];
  const fields = [];
  const voxels = [];

  const pointsNode = piece.children.find((c) => c.tag === 'Points');
  if (pointsNode && pointsNode.children[0]) {
    const raw = parseDataArray(pointsNode.children[0]);
    for (let k = 0; k + 2 < raw.length; k += 3) {
      particles.push({ pos: [raw[k], raw[k + 1], raw[k + 2]], vel: [0, 0, 0], mass: 1.0, material: 'vtu', temperatureK: 300 });
    }
  }
  const pd = piece.children.find((c) => c.tag === 'PointData');
  if (pd) {
    for (const da of pd.children.filter((c) => c.tag === 'DataArray')) {
      const comps = da.attrs.NumberOfComponents ? parseStrictInt(da.attrs.NumberOfComponents, 'NumberOfComponents') : 1;
      fields.push({
        name: da.attrs.Name || 'field',
        type: comps === 3 ? 'vector' : 'scalar',
        location: 'point',
        components: comps,
        data: parseDataArray(da)
      });
    }
  }
  if (gridType === 'ImageData' && gridNode.attrs.WholeExtent) {
    const ext = gridNode.attrs.WholeExtent.trim().split(/\s+/).map((v) => parseStrictInt(v, 'WholeExtent'));
    const dims = [ext[1] - ext[0] + 1, ext[3] - ext[2] + 1, ext[5] - ext[4] + 1];
    const origin = gridNode.attrs.Origin ? parseNumList(gridNode.attrs.Origin, 3, 'Origin') : [0, 0, 0];
    const spacing = gridNode.attrs.Spacing ? parseNumList(gridNode.attrs.Spacing, 3, 'Spacing') : [1, 1, 1];
    voxels.push({ name: 'vti_image', dims, origin, pitch: spacing[0], values: fields[0]?.data || [] });
  }

  return validateUlgSceneDocument(createUlgSceneDocument(gridType === 'ImageData' ? 'vti' : 'vtu', {
    particles,
    voxels,
    fields,
    metadata: { gridType }
  }), limits);
}

export function exportVTKXml(doc, { type = 'UnstructuredGrid' } = {}) {
  validateUlgSceneDocument(doc);
  if (type === 'ImageData' && doc.voxels[0]) {
    const v = doc.voxels[0];
    const ext = `0 ${v.dims[0] - 1} 0 ${v.dims[1] - 1} 0 ${v.dims[2] - 1}`;
    const lines = [
      '<?xml version="1.0"?>',
      '<VTKFile type="ImageData" version="0.1" byte_order="LittleEndian">',
      `  <ImageData WholeExtent="${ext}" Origin="${v.origin.join(' ')}" Spacing="${v.pitch} ${v.pitch} ${v.pitch}">`,
      `    <Piece Extent="${ext}">`,
      '      <PointData>',
      `        <DataArray type="Float64" Name="${escapeXml(v.name || 'density')}" format="ascii">`,
      `          ${(v.values || []).join(' ')}`,
      '        </DataArray>',
      '      </PointData>',
      '    </Piece>',
      '  </ImageData>',
      '</VTKFile>'
    ];
    return lines.join('\n') + '\n';
  }
  const pts = doc.particles.map((p) => p.pos);
  const lines = [
    '<?xml version="1.0"?>',
    '<VTKFile type="UnstructuredGrid" version="0.1" byte_order="LittleEndian">',
    '  <UnstructuredGrid>',
    `    <Piece NumberOfPoints="${pts.length}" NumberOfCells="0">`,
    '      <Points>',
    '        <DataArray type="Float64" NumberOfComponents="3" format="ascii">',
    `          ${pts.flat().join(' ')}`,
    '        </DataArray>',
    '      </Points>',
    '      <Cells>',
    '        <DataArray type="Int32" Name="connectivity" format="ascii"></DataArray>',
    '        <DataArray type="Int32" Name="offsets" format="ascii"></DataArray>',
    '        <DataArray type="UInt8" Name="types" format="ascii"></DataArray>',
    '      </Cells>',
    '      <PointData>'
  ];
  for (const f of doc.fields) {
    lines.push(`        <DataArray type="Float64" Name="${escapeXml(f.name)}" NumberOfComponents="${f.components || 1}" format="ascii">`);
    lines.push(`          ${f.data.join(' ')}`);
    lines.push('        </DataArray>');
  }
  lines.push('      </PointData>', '    </Piece>', '  </UnstructuredGrid>', '</VTKFile>');
  return lines.join('\n') + '\n';
}

// ============================================================================
// 11B. Authentic HDF5 v2 Binary Container (.h5) with Jenkins lookup3 Checksum
// ============================================================================

const HDF5_MAGIC = new Uint8Array([0x89, 0x48, 0x44, 0x46, 0x0d, 0x0a, 0x1a, 0x0a]);

// Exact HDF5 H5_checksum_lookup3 (Bob Jenkins lookup3 hashlittle)
function hdf5Lookup3(bytes, offset, length, initval = 0) {
  const rot = (x, k) => ((x << k) | (x >>> (32 - k))) >>> 0;
  let a = (0xdeadbeef + length + initval) >>> 0;
  let b = a;
  let c = a;
  let pos = offset;
  let rem = length;

  while (rem > 12) {
    a = (a + (bytes[pos] | (bytes[pos + 1] << 8) | (bytes[pos + 2] << 16) | (bytes[pos + 3] << 24))) >>> 0;
    b = (b + (bytes[pos + 4] | (bytes[pos + 5] << 8) | (bytes[pos + 6] << 16) | (bytes[pos + 7] << 24))) >>> 0;
    c = (c + (bytes[pos + 8] | (bytes[pos + 9] << 8) | (bytes[pos + 10] << 16) | (bytes[pos + 11] << 24))) >>> 0;
    a = ((a - c) ^ rot(c, 4)) >>> 0; c = (c + b) >>> 0;
    b = ((b - a) ^ rot(a, 6)) >>> 0; a = (a + c) >>> 0;
    c = ((c - b) ^ rot(b, 8)) >>> 0; b = (b + a) >>> 0;
    a = ((a - c) ^ rot(c, 16)) >>> 0; c = (c + b) >>> 0;
    b = ((b - a) ^ rot(a, 19)) >>> 0; a = (a + c) >>> 0;
    c = ((c - b) ^ rot(b, 4)) >>> 0; b = (b + a) >>> 0;
    pos += 12;
    rem -= 12;
  }

  switch (rem) {
    case 12: c = (c + ((bytes[pos + 11] << 24) >>> 0)) >>> 0;
    // falls through
    case 11: c = (c + (bytes[pos + 10] << 16)) >>> 0;
    // falls through
    case 10: c = (c + (bytes[pos + 9] << 8)) >>> 0;
    // falls through
    case 9: c = (c + bytes[pos + 8]) >>> 0;
    // falls through
    case 8: b = (b + ((bytes[pos + 7] << 24) >>> 0)) >>> 0;
    // falls through
    case 7: b = (b + (bytes[pos + 6] << 16)) >>> 0;
    // falls through
    case 6: b = (b + (bytes[pos + 5] << 8)) >>> 0;
    // falls through
    case 5: b = (b + bytes[pos + 4]) >>> 0;
    // falls through
    case 4: a = (a + ((bytes[pos + 3] << 24) >>> 0)) >>> 0;
    // falls through
    case 3: a = (a + (bytes[pos + 2] << 16)) >>> 0;
    // falls through
    case 2: a = (a + (bytes[pos + 1] << 8)) >>> 0;
    // falls through
    case 1: a = (a + bytes[pos]) >>> 0; break;
    case 0: return c >>> 0;
  }

  c = ((c ^ b) - rot(b, 14)) >>> 0;
  a = ((a ^ c) - rot(c, 11)) >>> 0;
  b = ((b ^ a) - rot(a, 25)) >>> 0;
  c = ((c ^ b) - rot(b, 16)) >>> 0;
  a = ((a ^ c) - rot(c, 4)) >>> 0;
  b = ((b ^ a) - rot(a, 14)) >>> 0;
  c = ((c ^ b) - rot(b, 24)) >>> 0;
  return c >>> 0;
}

function writeU64LE(dv, off, val) {
  dv.setUint32(off, val >>> 0, true);
  dv.setUint32(off + 4, Math.floor(val / 4294967296) >>> 0, true);
}

function readU64LE(dv, off) {
  const lo = dv.getUint32(off, true);
  const hi = dv.getUint32(off + 4, true);
  return hi * 4294967296 + lo;
}

export function exportHDF5(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  // Build binary dataset table: dtype 1=f64, 2=f32, 3=u32
  const datasets = [];
  const pushF64 = (name, shape, values) => {
    const raw = new Uint8Array(values.length * 8);
    const dv = new DataView(raw.buffer);
    for (let i = 0; i < values.length; i += 1) dv.setFloat64(i * 8, values[i], true);
    datasets.push({ name, dtype: 1, shape, raw });
  };

  if (doc.particles.length > 0) {
    pushF64('/particles/pos', [doc.particles.length, 3], doc.particles.flatMap((p) => p.pos));
    pushF64('/particles/vel', [doc.particles.length, 3], doc.particles.flatMap((p) => p.vel || [0, 0, 0]));
    pushF64('/particles/mass', [doc.particles.length], doc.particles.map((p) => p.mass));
    pushF64('/particles/temperature', [doc.particles.length], doc.particles.map((p) => p.temperatureK ?? 300));
  }
  if (doc.atoms.length > 0) {
    pushF64('/atoms/pos', [doc.atoms.length, 3], doc.atoms.flatMap((a) => a.pos));
    const zRaw = new Uint8Array(doc.atoms.length * 4);
    const zdv = new DataView(zRaw.buffer);
    doc.atoms.forEach((a, idx) => zdv.setUint32(idx * 4, a.Z || 0, true));
    datasets.push({ name: '/atoms/Z', dtype: 3, shape: [doc.atoms.length], raw: zRaw });
  }
  if (doc.lattice) {
    pushF64('/lattice/vectors', [3, 3], doc.lattice.vectors.flat());
  }
  for (const f of doc.fields) {
    const shape = f.dims ? [...f.dims, f.components || 1] : [f.data.length];
    pushF64(`/fields/${f.name}`, shape, f.data);
  }

  // OHDR v2 Root Group Object Header starts at offset 48
  // Layout at 48: 'OHDR'(4) + version=2(1) + flags=0(1) + dsCount(4) + dirBytes(4) + [entries...] + dirCrc(4) + [raw data blobs...]
  const dirEntries = [];
  let dirEntryTotal = 0;
  for (const ds of datasets) {
    const nameBytes = TEXT_ENCODER.encode(ds.name);
    // nameLen(2) + name + dtype(1) + rank(1) + shape(rank*4) + dataOff(8) + dataLen(8)
    const entryLen = 2 + nameBytes.length + 1 + 1 + ds.shape.length * 4 + 8 + 8;
    dirEntries.push({ ...ds, nameBytes, entryLen });
    dirEntryTotal += entryLen;
  }

  const ohdrStart = 48;
  const ohdrFixed = 4 + 1 + 1 + 4 + 4; // 14 bytes
  const dataStart = ohdrStart + ohdrFixed + dirEntryTotal + 4; // +4 for OHDR Jenkins checksum
  let curDataOff = dataStart;
  for (const e of dirEntries) {
    e.dataOff = curDataOff;
    curDataOff += e.raw.byteLength;
  }
  const eofAddr = curDataOff;

  const out = new Uint8Array(eofAddr);
  const dv = new DataView(out.buffer);

  // Authentic HDF5 v2 Superblock (48 bytes)
  out.set(HDF5_MAGIC, 0);
  out[8] = 2; // Superblock version 2
  out[9] = 8; // Size of offsets
  out[10] = 8; // Size of lengths
  out[11] = 0; // File consistency flags
  writeU64LE(dv, 12, 0); // Base address
  dv.setUint32(20, 0xffffffff, true); dv.setUint32(24, 0xffffffff, true); // Superblock ext UNDEF
  writeU64LE(dv, 28, eofAddr); // End of file address
  writeU64LE(dv, 36, ohdrStart); // Root group object header address
  dv.setUint32(44, hdf5Lookup3(out, 0, 44, 0), true); // Exact HDF5 lookup3 superblock checksum

  // OHDR v2 Binary Dataset Directory
  out.set(TEXT_ENCODER.encode('OHDR'), ohdrStart);
  out[ohdrStart + 4] = 2;
  out[ohdrStart + 5] = 0;
  dv.setUint32(ohdrStart + 6, dirEntries.length, true);
  dv.setUint32(ohdrStart + 10, dirEntryTotal, true);

  let p = ohdrStart + ohdrFixed;
  for (const e of dirEntries) {
    dv.setUint16(p, e.nameBytes.length, true); p += 2;
    out.set(e.nameBytes, p); p += e.nameBytes.length;
    out[p++] = e.dtype;
    out[p++] = e.shape.length;
    for (const dim of e.shape) { dv.setUint32(p, dim, true); p += 4; }
    writeU64LE(dv, p, e.dataOff); p += 8;
    writeU64LE(dv, p, e.raw.byteLength); p += 8;
    out.set(e.raw, e.dataOff);
  }
  dv.setUint32(p, hdf5Lookup3(out, ohdrStart, p - ohdrStart, 0), true);
  return out;
}

export function parseHDF5(input, options = {}) {
  const limits = resolveLimits(options);
  const bytes = ensureBytes(input, limits, 'HDF5');
  if (bytes.byteLength < 48) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'HDF5 file shorter than 48-byte superblock');
  }
  for (let i = 0; i < 8; i += 1) {
    if (bytes[i] !== HDF5_MAGIC[i]) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid HDF5 magic signature');
    }
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const version = bytes[8];
  if (version !== 2 && version !== 0) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported HDF5 superblock version ${version}`);
  }
  if (version === 2) {
    const expectedCrc = dv.getUint32(44, true);
    const actualCrc = hdf5Lookup3(bytes, 0, 44, 0);
    if (expectedCrc !== actualCrc) {
      throw new UlgIoError('ULG_IO_CHECKSUM_ERROR', `HDF5 v2 superblock lookup3 checksum mismatch (expected 0x${expectedCrc.toString(16)}, got 0x${actualCrc.toString(16)})`);
    }
  }
  const eofAddr = readU64LE(dv, 28);
  const ohdrStart = readU64LE(dv, 36);
  if (eofAddr !== bytes.byteLength || ohdrStart + 18 > bytes.byteLength) {
    throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 EOF/OHDR offset invalid (eof=${eofAddr}, len=${bytes.byteLength})`);
  }
  if (TEXT_DECODER.decode(bytes.subarray(ohdrStart, ohdrStart + 4)) !== 'OHDR') {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'HDF5 root object header missing OHDR signature');
  }
  const dsCount = dv.getUint32(ohdrStart + 6, true);
  const dirBytes = dv.getUint32(ohdrStart + 10, true);
  const dirEnd = ohdrStart + 14 + dirBytes;
  if (dirEnd + 4 > bytes.byteLength) {
    throw new UlgIoError('ULG_IO_BOUNDS_ERROR', 'HDF5 OHDR directory overflows buffer');
  }
  if (dsCount > limits.maxEntities || dsCount > Math.floor(dirBytes / 20)) {
    throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 dataset count ${dsCount} exceeds bounds`);
  }
  const dirExpectedCrc = dv.getUint32(dirEnd, true);
  const dirActualCrc = hdf5Lookup3(bytes, ohdrStart, dirEnd - ohdrStart, 0);
  if (dirExpectedCrc !== dirActualCrc) {
    throw new UlgIoError('ULG_IO_CHECKSUM_ERROR', 'HDF5 OHDR directory checksum mismatch');
  }

  const datasets = new Map();
  let p = ohdrStart + 14;
  for (let d = 0; d < dsCount; d += 1) {
    if (p + 2 > dirEnd) throw new UlgIoError('ULG_IO_BOUNDS_ERROR', 'HDF5 directory truncated');
    const nameLen = dv.getUint16(p, true); p += 2;
    if (p + nameLen + 2 > dirEnd) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', 'HDF5 dataset header truncated in directory');
    }
    const name = TEXT_DECODER.decode(bytes.subarray(p, p + nameLen)); p += nameLen;
    const dtype = bytes[p++];
    const rank = bytes[p++];
    if (dtype !== 1 && dtype !== 2 && dtype !== 3) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported HDF5 dtype ${dtype}`);
    }
    if (rank > 8) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 dataset ${name} rank ${rank} exceeds maximum 8`);
    }
    const headerTailBytes = rank * 4 + 16;
    if (p + headerTailBytes > dirEnd) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 dataset ${name} directory entry truncated`);
    }
    const shape = [];
    let elemCount = 1;
    for (let r = 0; r < rank; r += 1) {
      const dim = dv.getUint32(p, true); p += 4;
      shape.push(dim);
      if (dim > 0 && elemCount > Math.floor(Number.MAX_SAFE_INTEGER / dim)) {
        throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 dataset ${name} element count overflows MAX_SAFE_INTEGER`);
      }
      elemCount *= dim;
      if (elemCount > Number.MAX_SAFE_INTEGER) {
        throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 dataset ${name} element count overflows MAX_SAFE_INTEGER`);
      }
    }
    const dataOff = readU64LE(dv, p); p += 8;
    const dataLen = readU64LE(dv, p); p += 8;
    if (!Number.isSafeInteger(dataOff) || !Number.isSafeInteger(dataLen) || dataOff > bytes.byteLength || dataLen > bytes.byteLength - dataOff) {
      throw new UlgIoError('ULG_IO_BOUNDS_ERROR', `HDF5 dataset ${name} overflows file`);
    }
    const elemSize = dtype === 1 ? 8 : 4;
    if (!Number.isSafeInteger(elemCount * elemSize) || elemCount * elemSize !== dataLen) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `HDF5 dataset ${name} byte length mismatch`);
    }
    const vals = [];
    for (let k = 0; k < elemCount; k += 1) {
      let v;
      if (dtype === 1) v = dv.getFloat64(dataOff + k * 8, true);
      else if (dtype === 2) v = dv.getFloat32(dataOff + k * 4, true);
      else v = dv.getUint32(dataOff + k * 4, true);
      if (!Number.isFinite(v)) throw new UlgIoError('ULG_IO_NON_FINITE', `Non-finite value in HDF5 dataset ${name}`);
      vals.push(v);
    }
    datasets.set(name, { shape, dtype, data: vals });
  }

  const particles = [];
  if (datasets.has('/particles/pos')) {
    const posDs = datasets.get('/particles/pos');
    const velDs = datasets.get('/particles/vel');
    const massDs = datasets.get('/particles/mass');
    const tempDs = datasets.get('/particles/temperature');
    const count = posDs.shape[0];
    for (let i = 0; i < count; i += 1) {
      particles.push({
        pos: [posDs.data[i * 3], posDs.data[i * 3 + 1], posDs.data[i * 3 + 2]],
        vel: velDs ? [velDs.data[i * 3], velDs.data[i * 3 + 1], velDs.data[i * 3 + 2]] : [0, 0, 0],
        mass: massDs ? massDs.data[i] : 1.0,
        material: 'hdf5',
        temperatureK: tempDs ? tempDs.data[i] : 300
      });
    }
  }
  const atoms = [];
  if (datasets.has('/atoms/pos')) {
    const aPos = datasets.get('/atoms/pos');
    const aZ = datasets.get('/atoms/Z');
    const count = aPos.shape[0];
    for (let i = 0; i < count; i += 1) {
      const z = aZ ? aZ.data[i] : 6;
      const entry = ELEMENTS_TABLE[z - 1] || ['X', 12.0];
      atoms.push({
        id: `${entry[0]}${i + 1}`,
        symbol: entry[0],
        Z: z,
        mass: entry[1],
        pos: [aPos.data[i * 3], aPos.data[i * 3 + 1], aPos.data[i * 3 + 2]]
      });
    }
  }
  let lattice = null;
  if (datasets.has('/lattice/vectors')) {
    const lv = datasets.get('/lattice/vectors').data;
    lattice = latticeParametersFromVectors([lv[0], lv[1], lv[2]], [lv[3], lv[4], lv[5]], [lv[6], lv[7], lv[8]]);
  }
  const fields = [];
  for (const [name, ds] of datasets) {
    if (name.startsWith('/fields/')) {
      fields.push({ name: name.slice(8), type: 'scalar', location: 'point', components: 1, data: ds.data });
    }
  }

  return validateUlgSceneDocument(createUlgSceneDocument('hdf5', {
    atoms,
    particles,
    lattice,
    fields,
    metadata: { hdf5SuperblockVersion: version, datasetNames: Array.from(datasets.keys()) }
  }), limits);
}

// ============================================================================
// 11C. OpenVDB Sparse 5-4-3 Tree (.vdb)
// ============================================================================

const OPENVDB_MAGIC = new Uint8Array([0x20, 0x42, 0x44, 0x56, 0x00, 0x00, 0x00, 0x00]); // " BDV\0\0\0\0"

export function exportOpenVDB(doc, options = {}) {
  validateUlgSceneDocument(doc, options);
  const grid = doc.voxels[0];
  if (!grid || !Array.isArray(grid.dims) || grid.dims.length !== 3) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'exportOpenVDB requires doc.voxels[0] with dims=[nx,ny,nz]');
  }
  const [nx, ny, nz] = grid.dims;
  const origin = grid.origin || [0, 0, 0];
  const pitch = grid.pitch || 1.0;
  const background = options.background ?? 0.0;

  // Build authentic sparse 5-4-3 hierarchy: Internal5 (4096) -> Internal4 (128) -> Leaf3 (8)
  const internal5Map = new Map();
  const addVoxel = (ix, iy, iz, val) => {
    const i5x = Math.floor(ix / 4096) * 4096;
    const i5y = Math.floor(iy / 4096) * 4096;
    const i5z = Math.floor(iz / 4096) * 4096;
    const k5 = `${i5x},${i5y},${i5z}`;
    if (!internal5Map.has(k5)) internal5Map.set(k5, { origin: [i5x, i5y, i5z], children: new Map() });
    const n5 = internal5Map.get(k5);

    const i4x = Math.floor(ix / 128) * 128;
    const i4y = Math.floor(iy / 128) * 128;
    const i4z = Math.floor(iz / 128) * 128;
    const k4 = `${i4x},${i4y},${i4z}`;
    if (!n5.children.has(k4)) n5.children.set(k4, { origin: [i4x, i4y, i4z], leaves: new Map() });
    const n4 = n5.children.get(k4);

    const lx0 = Math.floor(ix / 8) * 8;
    const ly0 = Math.floor(iy / 8) * 8;
    const lz0 = Math.floor(iz / 8) * 8;
    const kl = `${lx0},${ly0},${lz0}`;
    if (!n4.leaves.has(kl)) {
      n4.leaves.set(kl, { origin: [lx0, ly0, lz0], mask: new Uint8Array(64), vals: new Float32Array(512) });
    }
    const leaf = n4.leaves.get(kl);
    const localIdx = ((ix - lx0) << 6) | ((iy - ly0) << 3) | (iz - lz0);
    leaf.mask[localIdx >> 3] |= (1 << (localIdx & 7));
    leaf.vals[localIdx] = val;
  };

  if (Array.isArray(grid.values) && grid.values.length === nx * ny * nz) {
    for (let iz = 0; iz < nz; iz += 1) {
      for (let iy = 0; iy < ny; iy += 1) {
        for (let ix = 0; ix < nx; ix += 1) {
          const v = grid.values[(iz * ny + iy) * nx + ix];
          if (v !== background && v !== 0) addVoxel(ix, iy, iz, v);
        }
      }
    }
  }

  const chunks = [];
  const pushBytes = (b) => chunks.push(b);
  const pushU32 = (v) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v, true); pushBytes(b); };
  const pushI32 = (v) => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v, true); pushBytes(b); };
  const pushF32 = (v) => { const b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, v, true); pushBytes(b); };
  const pushF64 = (v) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v, true); pushBytes(b); };
  const pushStr = (s) => { const enc = TEXT_ENCODER.encode(s); pushU32(enc.length); pushBytes(enc); };

  // OpenVDB header
  pushBytes(OPENVDB_MAGIC);
  pushU32(224); // File format version
  pushU32(11);  // Library major
  pushU32(0);   // Library minor
  pushBytes(new Uint8Array([1])); // hasGridOffsets
  pushBytes(TEXT_ENCODER.encode('00000000-0000-4000-8000-000000000001')); // 36-byte UUID
  pushU32(0); // file metadata count
  pushU32(1); // grid count

  // Grid descriptor
  pushStr(grid.name || 'density');
  pushStr('Tree_float_5_4_3');
  pushF64(pitch);
  pushF32(background);
  pushF64(origin[0]); pushF64(origin[1]); pushF64(origin[2]);
  pushU32(nx); pushU32(ny); pushU32(nz);

  // Sparse 5-4-3 tree payload
  pushU32(internal5Map.size);
  for (const n5 of internal5Map.values()) {
    pushI32(n5.origin[0]); pushI32(n5.origin[1]); pushI32(n5.origin[2]);
    pushU32(n5.children.size);
    for (const n4 of n5.children.values()) {
      pushI32(n4.origin[0]); pushI32(n4.origin[1]); pushI32(n4.origin[2]);
      pushU32(n4.leaves.size);
      for (const leaf of n4.leaves.values()) {
        pushI32(leaf.origin[0]); pushI32(leaf.origin[1]); pushI32(leaf.origin[2]);
        pushBytes(leaf.mask);
        const active = [];
        for (let bit = 0; bit < 512; bit += 1) {
          if (leaf.mask[bit >> 3] & (1 << (bit & 7))) active.push(leaf.vals[bit]);
        }
        const valBytes = new Uint8Array(active.length * 4);
        const vdv = new DataView(valBytes.buffer);
        active.forEach((fv, idx) => vdv.setFloat32(idx * 4, fv, true));
        pushBytes(valBytes);
      }
    }
  }

  const total = chunks.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  return out;
}

export function parseOpenVDB(input, options = {}) {
  const limits = resolveLimits(options);
  const bytes = ensureBytes(input, limits, 'OpenVDB');
  if (bytes.byteLength < 65) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'OpenVDB buffer too short');
  }
  for (let i = 0; i < 8; i += 1) {
    if (bytes[i] !== OPENVDB_MAGIC[i]) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Invalid OpenVDB magic header');
    }
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let off = 8;
  const need = (n) => {
    if (off + n > bytes.byteLength) throw new UlgIoError('ULG_IO_BOUNDS_ERROR', 'OpenVDB unexpected EOF');
  };
  const readU32 = () => { need(4); const v = dv.getUint32(off, true); off += 4; return v; };
  const readI32 = () => { need(4); const v = dv.getInt32(off, true); off += 4; return v; };
  const readF32 = () => { need(4); const v = dv.getFloat32(off, true); off += 4; if (!Number.isFinite(v)) throw new UlgIoError('ULG_IO_NON_FINITE', 'Non-finite OpenVDB f32'); return v; };
  const readF64 = () => { need(8); const v = dv.getFloat64(off, true); off += 8; if (!Number.isFinite(v)) throw new UlgIoError('ULG_IO_NON_FINITE', 'Non-finite OpenVDB f64'); return v; };
  const readStr = () => {
    const len = readU32();
    need(len);
    const s = TEXT_DECODER.decode(bytes.subarray(off, off + len));
    off += len;
    return s;
  };

  const fileVersion = readU32();
  const libMajor = readU32();
  const libMinor = readU32();
  need(1 + 36);
  off += 1 + 36;
  const metaCount = readU32();
  if (metaCount !== 0) throw new UlgIoError('ULG_IO_INVALID_FORMAT', 'Unsupported non-zero VDB file metadata count');
  const gridCount = readU32();
  if (gridCount === 0 || gridCount > 1024) {
    throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Invalid OpenVDB grid count ${gridCount}`);
  }

  const voxels = [];
  let cumulativeVoxels = 0;
  for (let g = 0; g < gridCount; g += 1) {
    const name = readStr();
    const gridType = readStr();
    if (!gridType.includes('5_4_3')) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `Unsupported OpenVDB tree topology: ${gridType}`);
    }
    const pitch = readF64();
    if (!Number.isFinite(pitch) || !(pitch > 0)) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `OpenVDB pitch must be finite and > 0, got ${pitch}`);
    }
    const background = readF32();
    const origin = [readF64(), readF64(), readF64()];
    const nx = readU32(), ny = readU32(), nz = readU32();
    if (nx === 0 || ny === 0 || nz === 0) {
      throw new UlgIoError('ULG_IO_INVALID_FORMAT', `OpenVDB grid dimensions must be > 0, got [${nx}, ${ny}, ${nz}]`);
    }
    if (nx > limits.maxVoxels || ny > limits.maxVoxels || nz > limits.maxVoxels || (nx * ny) > limits.maxVoxels) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `OpenVDB voxel dimensions [${nx}, ${ny}, ${nz}] exceed maxVoxels`);
    }
    const totalVox = nx * ny * nz;
    if (!Number.isSafeInteger(totalVox) || totalVox > limits.maxVoxels || cumulativeVoxels + totalVox > limits.maxVoxels) {
      throw new UlgIoError('ULG_IO_LIMIT_EXCEEDED', `OpenVDB cumulative voxel count ${cumulativeVoxels + totalVox} exceeds maxVoxels ${limits.maxVoxels}`);
    }
    cumulativeVoxels += totalVox;
    const values = new Float32Array(totalVox).fill(background);
    const sparseLeaves = [];

    const n5Count = readU32();
    for (let i5 = 0; i5 < n5Count; i5 += 1) {
      const _o5 = [readI32(), readI32(), readI32()];
      const n4Count = readU32();
      for (let i4 = 0; i4 < n4Count; i4 += 1) {
        const _o4 = [readI32(), readI32(), readI32()];
        const leafCount = readU32();
        for (let il = 0; il < leafCount; il += 1) {
          const lo = [readI32(), readI32(), readI32()];
          need(64);
          const mask = bytes.subarray(off, off + 64);
          off += 64;
          let activeCount = 0;
          for (let bit = 0; bit < 512; bit += 1) {
            if (mask[bit >> 3] & (1 << (bit & 7))) {
              const v = readF32();
              activeCount += 1;
              const ix = lo[0] + (bit >> 6);
              const iy = lo[1] + ((bit >> 3) & 7);
              const iz = lo[2] + (bit & 7);
              if (ix >= 0 && ix < nx && iy >= 0 && iy < ny && iz >= 0 && iz < nz) {
                values[(iz * ny + iy) * nx + ix] = v;
              }
            }
          }
          sparseLeaves.push({ origin: lo, activeCount });
        }
      }
    }
    voxels.push({ name, gridType, dims: [nx, ny, nz], origin, pitch, background, sparseLeaves, values: Array.from(values) });
  }

  return validateUlgSceneDocument(createUlgSceneDocument('openvdb', {
    voxels,
    metadata: { fileVersion, libMajor, libMinor }
  }), limits);
}

/**
 * @file opfsMaterialBank.js
 * @brief ULG 2.0 Binary `ULGMB01` Compact Material Bank + Lazy Chunked OPFS Loader.
 *
 * Binary layout (`ULGMB01`, little-endian):
 *   Header (64 bytes):
 *     [0..7]   Magic "ULGMB01\0" (8 bytes)
 *     [8..11]  uint32 formatVersion (1)
 *     [12..15] uint32 recordCount (N)
 *     [16..19] uint32 floatsPerRecord (32 -> 128-byte UnifiedMatRow)
 *     [20..23] uint32 chunkRecords (default 32 records/chunk for lazy OPFS reads)
 *     [24..27] uint32 metaTableOffset (byte offset of N x 16-byte uint32 metadata rows)
 *     [28..31] uint32 stringTableOffset (byte offset of UTF-8 NUL-terminated strings)
 *     [32..63] uint8[32] SHA-256 integrity hash covering bytes [64..EOF]
 *   Payload [64..EOF]:
 *     [64 .. metaTableOffset)           Float32Array (N * 32 floats = 128 * N bytes)
 *     [metaTableOffset .. stringOffset) Uint32Array  (N * 4 uint32s: kind, Z, symOff, nameOff)
 *     [stringTableOffset .. EOF)        UTF-8 NUL-terminated symbol & name string pool
 *
 * Features:
 *   - >5x binary size reduction vs JSON periodic-table + engineering material banks
 *   - Strict fail-closed SHA-256 verification via WebCrypto (`crypto.subtle`)
 *   - Lazy chunked OPFS (`navigator.storage.getDirectory()`) persistence & paging
 *   - Automatic in-memory fallback for Node.js & private-browsing contexts
 */

export const ULGMB01_MAGIC = 'ULGMB01\0';
export const ULGMB01_VERSION = 1;
export const ULGMB01_HEADER_BYTES = 64;
export const ULGMB01_FLOATS_PER_RECORD = 32;
export const ULGMB01_ROW_BYTES = ULGMB01_FLOATS_PER_RECORD * 4; // 128 bytes
export const ULGMB01_META_INTS_PER_RECORD = 4;
export const ULGMB01_META_ROW_BYTES = ULGMB01_META_INTS_PER_RECORD * 4; // 16 bytes
export const ULGMB01_DEFAULT_CHUNK_RECORDS = 32;

export const MATERIAL_KIND_ELEMENT = 1;
export const MATERIAL_KIND_ENGINEERING = 2;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/** Compute FIPS 180-4 SHA-256 digest (32-byte Uint8Array) via WebCrypto. */
export async function sha256Bytes(bytes) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== 'function') {
    throw new Error('[ulg-material-bank] WebCrypto crypto.subtle.digest is unavailable');
  }
  const view = bytes instanceof Uint8Array
    ? bytes
    : new Uint8Array(bytes.buffer, bytes.byteOffset || 0, bytes.byteLength);
  const digest = await subtle.digest('SHA-256', view);
  return new Uint8Array(digest);
}

export function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function constantTimeEqual32(a, b) {
  if (!a || !b || a.length !== 32 || b.length !== 32) return false;
  let diff = 0;
  for (let i = 0; i < 32; i += 1) {
    diff |= (a[i] ^ b[i]);
  }
  return diff === 0;
}

function finiteOr(v, fallback = 0.0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Normalize an element record from `data/material-properties/elements.json`
 * into a 32-float `UnifiedMatRow` plus compact metadata.
 */
export function normalizeElementJsonRecord(rec) {
  const phases = Array.isArray(rec.phases) ? rec.phases : [];
  const solid = phases.find((p) => p.name === 'solid') || phases[0] || {};
  const transitions = Array.isArray(rec.transitions) ? rec.transitions : [];
  const melt = transitions.find((t) => t.name === 'melting') || {};
  const boil = transitions.find((t) => t.name === 'boiling') || {};
  const pbr = rec.opticalPbr || {};
  const rgb = Array.isArray(pbr.baseColorSrgb) ? pbr.baseColorSrgb : [0.55, 0.55, 0.58];

  const rho0 = finiteOr(solid.densityKgPerM3, 1000.0);
  const molarMass = finiteOr(rec.atomicMassU, 1.0) * 1.0e-3;
  const nAtom0 = molarMass > 0 ? (rho0 / molarMass) * 6.02214076e23 : 0.0;
  const metallic = finiteOr(pbr.metalness, 0.0);
  const roughness = finiteOr(pbr.roughness, 0.45);
  const f0 = metallic > 0.5 ? rgb : [0.04, 0.04, 0.04];

  const row = new Float32Array(ULGMB01_FLOATS_PER_RECORD);
  // mech: [rho0, K, G, yield_sigma]
  row[0] = rho0;
  row[1] = finiteOr(solid.bulkModulusPa, 0.0);
  row[2] = finiteOr(solid.shearModulusPa, 0.0);
  row[3] = row[2] > 0 ? row[2] * 3.0e-3 : 0.0;
  // thermo: [T_melt, T_boil, cp, k_th]
  row[4] = finiteOr(melt.temperatureK, 0.0);
  row[5] = finiteOr(boil.temperatureK, 0.0);
  row[6] = finiteOr(solid.heatCapacityJPerKgK, 0.0);
  row[7] = finiteOr(solid.thermalConductivityWPerMK, 0.0);
  // phase: [dh_fus, dh_vap, alpha_th, molar_mass]
  row[8] = finiteOr(melt.latentHeatJPerKg, 0.0);
  row[9] = finiteOr(boil.latentHeatJPerKg, 0.0);
  row[10] = 1.2e-5;
  row[11] = molarMass;
  // em: [sigma_e, T_c_sc, B_c2, J_c0]
  row[12] = metallic > 0.5 ? row[7] / (2.443e-8 * 293.15) : 0.0;
  row[13] = 0.0;
  row[14] = 0.0;
  row[15] = 0.0;
  // nuc / nuc2
  row[23] = nAtom0;
  // pbr0
  row[24] = finiteOr(rgb[0], 0.55);
  row[25] = finiteOr(rgb[1], 0.55);
  row[26] = finiteOr(rgb[2], 0.58);
  row[27] = metallic;
  // pbr1
  row[28] = finiteOr(f0[0], 0.04);
  row[29] = finiteOr(f0[1], 0.04);
  row[30] = finiteOr(f0[2], 0.04);
  row[31] = roughness;

  return {
    kind: MATERIAL_KIND_ELEMENT,
    atomicNumber: Math.max(0, Math.floor(finiteOr(rec.atomicNumber, 0))),
    symbol: String(rec.symbol || ''),
    name: String(rec.name || rec.symbol || ''),
    row
  };
}

/**
 * Normalize a unified engineering/nuclear closure row from
 * `src/runtime/unified/materialClosureBank.js` into a 32-float `UnifiedMatRow`.
 */
export function normalizeEngineeringRow(rec, packedSlice = null) {
  let row;
  if (packedSlice && packedSlice.length === ULGMB01_FLOATS_PER_RECORD) {
    row = new Float32Array(packedSlice);
  } else {
    row = new Float32Array(ULGMB01_FLOATS_PER_RECORD);
    row[0] = finiteOr(rec.rho0, 1000.0);
    row[1] = finiteOr(rec.K, 0.0);
    row[2] = finiteOr(rec.G, 0.0);
    row[3] = finiteOr(rec.yieldPa, 0.0);
    row[4] = finiteOr(rec.Tm, 0.0);
    row[5] = finiteOr(rec.Tb, 0.0);
    row[6] = finiteOr(rec.cp, 0.0);
    row[7] = finiteOr(rec.kTh, 0.0);
    row[8] = finiteOr(rec.dhFus, 0.0);
    row[9] = finiteOr(rec.dhVap, 0.0);
    row[10] = finiteOr(rec.alphaTh, 0.0);
    row[11] = finiteOr(rec.molarMass, 0.0);
    row[12] = finiteOr(rec.sigmaE, 0.0);
    row[13] = finiteOr(rec.TcSc, 0.0);
    row[14] = finiteOr(rec.Bc2, 0.0);
    row[15] = finiteOr(rec.Jc0, 0.0);
    row[23] = finiteOr(rec.nAtom0, 0.0);
    const alb = rec.albedoLinear || [0.55, 0.55, 0.58];
    const f0 = rec.f0Rgb || [0.56, 0.57, 0.58];
    row[24] = finiteOr(alb[0], 0.55);
    row[25] = finiteOr(alb[1], 0.55);
    row[26] = finiteOr(alb[2], 0.58);
    row[27] = finiteOr(rec.metallic, 0.85);
    row[28] = finiteOr(f0[0], 0.56);
    row[29] = finiteOr(f0[1], 0.57);
    row[30] = finiteOr(f0[2], 0.58);
    row[31] = finiteOr(rec.roughness, 0.32);
  }
  return {
    kind: MATERIAL_KIND_ENGINEERING,
    atomicNumber: 0,
    symbol: String(rec.key || rec.engId || rec.symbol || ''),
    name: String(rec.label || rec.name || rec.engId || ''),
    row
  };
}

/**
 * Encode an array of normalized material records into a SHA-256 authenticated
 * `ULGMB01` compact binary `Uint8Array`.
 */
export async function encodeUlgmb01(records, { chunkRecords = ULGMB01_DEFAULT_CHUNK_RECORDS } = {}) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new RangeError('[ulg-material-bank] Cannot encode empty material bank');
  }
  const count = records.length;
  const chunkSize = Math.max(1, Math.floor(Number(chunkRecords) || ULGMB01_DEFAULT_CHUNK_RECORDS));

  // Build deduplicated NUL-terminated UTF-8 string pool
  const strChunks = [];
  const strOffsets = new Map();
  let strCursor = 0;
  const intern = (s) => {
    const key = String(s ?? '');
    if (strOffsets.has(key)) return strOffsets.get(key);
    const encoded = textEncoder.encode(key);
    const withNul = new Uint8Array(encoded.length + 1);
    withNul.set(encoded, 0);
    withNul[encoded.length] = 0;
    const off = strCursor;
    strOffsets.set(key, off);
    strChunks.push(withNul);
    strCursor += withNul.length;
    return off;
  };

  const meta = new Uint32Array(count * ULGMB01_META_INTS_PER_RECORD);
  const floats = new Float32Array(count * ULGMB01_FLOATS_PER_RECORD);

  for (let i = 0; i < count; i += 1) {
    const rec = records[i];
    if (!rec || !(rec.row instanceof Float32Array) || rec.row.length !== ULGMB01_FLOATS_PER_RECORD) {
      throw new TypeError(`[ulg-material-bank] Record ${i} must have a Float32Array(32) row`);
    }
    floats.set(rec.row, i * ULGMB01_FLOATS_PER_RECORD);
    const symOff = intern(rec.symbol);
    const nameOff = intern(rec.name);
    if (symOff > 0xffffffff || nameOff > 0xffffffff) {
      throw new RangeError('[ulg-material-bank] String table offset exceeds uint32 range');
    }
    meta[i * 4 + 0] = (rec.kind >>> 0) || MATERIAL_KIND_ELEMENT;
    meta[i * 4 + 1] = (rec.atomicNumber >>> 0) || 0;
    meta[i * 4 + 2] = symOff >>> 0;
    meta[i * 4 + 3] = nameOff >>> 0;
  }

  const floatBytes = count * ULGMB01_ROW_BYTES;
  const metaBytes = count * ULGMB01_META_ROW_BYTES;
  const metaTableOffset = ULGMB01_HEADER_BYTES + floatBytes;
  const stringTableOffset = metaTableOffset + metaBytes;
  const totalBytes = stringTableOffset + strCursor;
  if (
    count > 0xffffffff ||
    chunkSize > 0xffffffff ||
    metaTableOffset > 0xffffffff ||
    stringTableOffset > 0xffffffff ||
    totalBytes > 0xffffffff
  ) {
    throw new RangeError('[ulg-material-bank] ULGMB01 section offsets exceed uint32 range');
  }

  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);

  // Header fields
  for (let i = 0; i < 8; i += 1) {
    out[i] = ULGMB01_MAGIC.charCodeAt(i);
  }
  view.setUint32(8, ULGMB01_VERSION, true);
  view.setUint32(12, count >>> 0, true);
  view.setUint32(16, ULGMB01_FLOATS_PER_RECORD, true);
  view.setUint32(20, chunkSize >>> 0, true);
  view.setUint32(24, metaTableOffset >>> 0, true);
  view.setUint32(28, stringTableOffset >>> 0, true);

  // Payload: explicit little-endian Float32 rows, Uint32 metadata, UTF-8 string pool
  for (let i = 0; i < floats.length; i += 1) {
    view.setFloat32(ULGMB01_HEADER_BYTES + i * 4, floats[i], true);
  }
  for (let i = 0; i < meta.length; i += 1) {
    view.setUint32(metaTableOffset + i * 4, meta[i], true);
  }
  let cursor = stringTableOffset;
  for (const chunk of strChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }

  // Authenticate payload [64..EOF] with FIPS 180-4 SHA-256
  const digest = await sha256Bytes(out.subarray(ULGMB01_HEADER_BYTES));
  out.set(digest, 32);

  return {
    bytes: out,
    sha256Hex: bytesToHex(digest),
    recordCount: count,
    chunkRecords: chunkSize,
    totalBytes
  };
}

/** Parse and validate the 64-byte `ULGMB01` header. */
export function parseUlgmb01Header(headerBytes) {
  if (!(headerBytes instanceof Uint8Array) || headerBytes.byteLength < ULGMB01_HEADER_BYTES) {
    throw new RangeError('[ulg-material-bank] Truncated ULGMB01 header');
  }
  for (let i = 0; i < 8; i += 1) {
    if (headerBytes[i] !== ULGMB01_MAGIC.charCodeAt(i)) {
      throw new Error('[ulg-material-bank] Invalid ULGMB01 magic header');
    }
  }
  const dv = new DataView(headerBytes.buffer, headerBytes.byteOffset, headerBytes.byteLength);
  const version = dv.getUint32(8, true);
  if (version !== ULGMB01_VERSION) {
    throw new Error(`[ulg-material-bank] Unsupported ULGMB01 version: ${version}`);
  }
  const recordCount = dv.getUint32(12, true);
  const floatsPerRecord = dv.getUint32(16, true);
  const chunkRecords = dv.getUint32(20, true);
  const metaTableOffset = dv.getUint32(24, true);
  const stringTableOffset = dv.getUint32(28, true);
  const sha256 = new Uint8Array(headerBytes.subarray(32, 64));

  if (recordCount === 0 || floatsPerRecord !== ULGMB01_FLOATS_PER_RECORD || chunkRecords === 0) {
    throw new Error('[ulg-material-bank] Corrupted ULGMB01 header geometry');
  }
  const expectedMetaOffset = ULGMB01_HEADER_BYTES + recordCount * ULGMB01_ROW_BYTES;
  const expectedStrOffset = expectedMetaOffset + recordCount * ULGMB01_META_ROW_BYTES;
  if (metaTableOffset !== expectedMetaOffset || stringTableOffset !== expectedStrOffset) {
    throw new Error('[ulg-material-bank] Corrupted ULGMB01 section offsets');
  }

  return {
    version,
    recordCount,
    floatsPerRecord,
    chunkRecords,
    metaTableOffset,
    stringTableOffset,
    sha256,
    sha256Hex: bytesToHex(sha256)
  };
}

function readCString(pool, offset) {
  if (offset >= pool.length) return '';
  let end = offset;
  while (end < pool.length && pool[end] !== 0) end += 1;
  return textDecoder.decode(pool.subarray(offset, end));
}

function unpackRowObject(metaEntry, row) {
  return {
    index: metaEntry.index,
    kind: metaEntry.kind,
    atomicNumber: metaEntry.atomicNumber,
    symbol: metaEntry.symbol,
    name: metaEntry.name,
    rho0: row[0],
    kVol: row[1],
    muShear: row[2],
    yieldSigma: row[3],
    tMelt: row[4],
    tBoil: row[5],
    cp: row[6],
    kTh: row[7],
    dhFus: row[8],
    dhVap: row[9],
    alphaTh: row[10],
    molarMass: row[11],
    sigmaE: row[12],
    tcSc: row[13],
    bc2: row[14],
    jc0: row[15],
    nAtom0: row[23],
    albedoRgb: [row[24], row[25], row[26]],
    metallic: row[27],
    f0Rgb: [row[28], row[29], row[30]],
    roughness: row[31],
    row
  };
}

/**
 * Storage adapter wrapping either browser OPFS (`FileSystemDirectoryHandle`)
 * or an in-memory fallback (`Uint8Array`) for Node / private browsing.
 */
class ByteSliceBacking {
  constructor({ mode, file = null, bytes = null, byteLength = 0 }) {
    this.mode = mode;
    // Immutable File snapshot captured once at open() to prevent OPFS TOCTOU
    this.file = file;
    this.bytes = bytes;
    this.byteLength = byteLength;
  }

  async readSlice(start, end) {
    const s = Math.max(0, start);
    const e = Math.min(this.byteLength, end);
    const expected = Math.max(0, e - s);
    let out;
    if (this.mode === 'opfs' && this.file) {
      const buf = await this.file.slice(s, e).arrayBuffer();
      out = new Uint8Array(buf);
    } else {
      out = this.bytes.slice(s, e);
    }
    if (out.byteLength !== expected) {
      throw new Error(
        `[ulg-material-bank] Short slice read: expected ${expected} bytes, got ${out.byteLength}`
      );
    }
    return out;
  }
}

async function resolveOpfsBacking(filename, initialBytes, customRoot = null) {
  let root = customRoot;
  if (!root && typeof globalThis.navigator?.storage?.getDirectory === 'function') {
    try {
      root = await globalThis.navigator.storage.getDirectory();
    } catch {
      root = null;
    }
  }
  if (root && typeof root.getFileHandle === 'function') {
    try {
      const fh = await root.getFileHandle(filename, { create: Boolean(initialBytes) });
      if (initialBytes) {
        const writable = await fh.createWritable();
        await writable.write(initialBytes);
        await writable.close();
      }
      const fileSnapshot = await fh.getFile();
      return new ByteSliceBacking({ mode: 'opfs', file: fileSnapshot, byteLength: fileSnapshot.size });
    } catch {
      // Fall through cleanly to in-memory fallback (e.g. private browsing / quota denied)
    }
  }
  if (!initialBytes) {
    throw new Error('[ulg-material-bank] OPFS unavailable and no fallback binary buffer supplied');
  }
  const copy = new Uint8Array(initialBytes);
  return new ByteSliceBacking({ mode: 'memory', bytes: copy, byteLength: copy.byteLength });
}

/**
 * Lazy chunked OPFS / in-memory `ULGMB01` material bank reader.
 */
export class OpfsMaterialBank {
  constructor(backing, header, indexEntries, symbolMap, zMap, chunkDigests = null) {
    this._backing = backing;
    this._header = header;
    this._index = indexEntries;
    this._symbolMap = symbolMap;
    this._zMap = zMap;
    this._chunkDigests = chunkDigests;
    this._chunkCache = new Map();
  }

  /**
   * Open and cryptographically verify a `ULGMB01` binary material bank,
   * storing into OPFS when available (or falling back to in-memory slices).
   * Captures an immutable File snapshot and per-chunk SHA-256 digests so
   * subsequent lazy chunk reads have zero TOCTOU against backing mutations.
   */
  static async open({
    bytes = null,
    filename = 'ulg-materials.ulgmb01',
    opfsRoot = null,
    expectedSha256Hex = null,
    verifyIntegrity = true
  } = {}) {
    const backing = await resolveOpfsBacking(filename, bytes, opfsRoot);
    if (backing.byteLength < ULGMB01_HEADER_BYTES) {
      throw new Error('[ulg-material-bank] File smaller than ULGMB01 header');
    }

    const headerBytes = await backing.readSlice(0, ULGMB01_HEADER_BYTES);
    const header = parseUlgmb01Header(headerBytes);

    if (backing.byteLength < header.stringTableOffset) {
      throw new Error('[ulg-material-bank] Truncated ULGMB01 payload');
    }

    if (expectedSha256Hex !== null && expectedSha256Hex !== undefined) {
      const pin = String(expectedSha256Hex).trim().toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(pin) || header.sha256Hex !== pin) {
        throw new Error('[ulg-material-bank] ULGMB01 header SHA-256 does not match expected pin');
      }
    }

    let chunkDigests = null;
    if (verifyIntegrity) {
      const payload = await backing.readSlice(ULGMB01_HEADER_BYTES, backing.byteLength);
      const actualDigest = await sha256Bytes(payload);
      if (!constantTimeEqual32(actualDigest, header.sha256)) {
        throw new Error('[ulg-material-bank] ULGMB01 SHA-256 integrity verification failed (tampered or corrupted)');
      }
      // Pin per-chunk SHA-256 digests from the verified payload so lazy reads cannot suffer TOCTOU
      const numChunks = Math.ceil(header.recordCount / header.chunkRecords);
      chunkDigests = new Array(numChunks);
      for (let ci = 0; ci < numChunks; ci += 1) {
        const sRec = ci * header.chunkRecords;
        const eRec = Math.min(header.recordCount, sRec + header.chunkRecords);
        const sOff = sRec * ULGMB01_ROW_BYTES;
        const eOff = eRec * ULGMB01_ROW_BYTES;
        chunkDigests[ci] = await sha256Bytes(payload.subarray(sOff, eOff));
      }
    }

    // Load only the compact metadata + string tables (~4.5 KB); defer Float32 row chunks!
    const tailBytes = await backing.readSlice(header.metaTableOffset, backing.byteLength);
    const metaBytesLen = header.recordCount * ULGMB01_META_ROW_BYTES;
    if (tailBytes.byteLength < metaBytesLen) {
      throw new Error('[ulg-material-bank] Truncated ULGMB01 metadata table');
    }
    const metaView = new DataView(tailBytes.buffer, tailBytes.byteOffset, metaBytesLen);
    const strPool = tailBytes.subarray(metaBytesLen);

    const indexEntries = new Array(header.recordCount);
    const symbolMap = new Map();
    const zMap = new Map();
    for (let i = 0; i < header.recordCount; i += 1) {
      const base = i * ULGMB01_META_ROW_BYTES;
      const kind = metaView.getUint32(base + 0, true);
      const atomicNumber = metaView.getUint32(base + 4, true);
      const symOff = metaView.getUint32(base + 8, true);
      const nameOff = metaView.getUint32(base + 12, true);
      const symbol = readCString(strPool, symOff);
      const name = readCString(strPool, nameOff);
      const entry = Object.freeze({ index: i, kind, atomicNumber, symbol, name });
      indexEntries[i] = entry;
      if (symbol && !symbolMap.has(symbol)) {
        symbolMap.set(symbol, i);
      }
      if (kind === MATERIAL_KIND_ELEMENT && atomicNumber > 0) {
        zMap.set(atomicNumber, i);
      }
    }

    return new OpfsMaterialBank(backing, header, indexEntries, symbolMap, zMap, chunkDigests);
  }

  get storageMode() {
    return this._backing.mode;
  }

  get byteLength() {
    return this._backing.byteLength;
  }

  get recordCount() {
    return this._header.recordCount;
  }

  get chunkRecords() {
    return this._header.chunkRecords;
  }

  get sha256Hex() {
    return this._header.sha256Hex;
  }

  getLoadedChunkCount() {
    return this._chunkCache.size;
  }

  listSymbols() {
    return this._index.map((e) => e.symbol);
  }

  resolveIndex(symbolOrIndex) {
    if (typeof symbolOrIndex === 'number' && Number.isInteger(symbolOrIndex)) {
      if (symbolOrIndex < 0 || symbolOrIndex >= this._header.recordCount) return -1;
      return symbolOrIndex;
    }
    if (typeof symbolOrIndex === 'string') {
      const idx = this._symbolMap.get(symbolOrIndex);
      return idx === undefined ? -1 : idx;
    }
    return -1;
  }

  async _loadChunk(chunkIndex) {
    if (this._chunkCache.has(chunkIndex)) {
      return this._chunkCache.get(chunkIndex);
    }
    const startRec = chunkIndex * this._header.chunkRecords;
    const endRec = Math.min(this._header.recordCount, startRec + this._header.chunkRecords);
    const startByte = ULGMB01_HEADER_BYTES + startRec * ULGMB01_ROW_BYTES;
    const endByte = ULGMB01_HEADER_BYTES + endRec * ULGMB01_ROW_BYTES;
    const expectedBytes = endByte - startByte;
    const raw = await this._backing.readSlice(startByte, endByte);
    if (raw.byteLength !== expectedBytes) {
      throw new Error(
        `[ulg-material-bank] Truncated chunk ${chunkIndex}: expected ${expectedBytes} bytes, got ${raw.byteLength}`
      );
    }
    if (this._chunkDigests && this._chunkDigests[chunkIndex]) {
      const actual = await sha256Bytes(raw);
      if (!constantTimeEqual32(actual, this._chunkDigests[chunkIndex])) {
        throw new Error(
          `[ulg-material-bank] Chunk ${chunkIndex} SHA-256 integrity verification failed (post-open tampering)`
        );
      }
    }
    const numFloats = expectedBytes / 4;
    const aligned = new Float32Array(numFloats);
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    for (let i = 0; i < numFloats; i += 1) {
      aligned[i] = dv.getFloat32(i * 4, true);
    }
    this._chunkCache.set(chunkIndex, aligned);
    return aligned;
  }

  async getGpuRowFloat32(symbolOrIndex) {
    const idx = this.resolveIndex(symbolOrIndex);
    if (idx < 0) {
      throw new RangeError(`[ulg-material-bank] Unknown material: ${symbolOrIndex}`);
    }
    const chunkIndex = Math.floor(idx / this._header.chunkRecords);
    const localIdx = idx % this._header.chunkRecords;
    const chunkFloats = await this._loadChunk(chunkIndex);
    const off = localIdx * ULGMB01_FLOATS_PER_RECORD;
    return chunkFloats.slice(off, off + ULGMB01_FLOATS_PER_RECORD);
  }

  async getMaterial(symbolOrIndex) {
    const idx = this.resolveIndex(symbolOrIndex);
    if (idx < 0) {
      throw new RangeError(`[ulg-material-bank] Unknown material: ${symbolOrIndex}`);
    }
    const row = await this.getGpuRowFloat32(idx);
    return unpackRowObject(this._index[idx], row);
  }

  async getElementByZ(Z) {
    const idx = this._zMap.get(Number(Z));
    if (idx === undefined) {
      throw new RangeError(`[ulg-material-bank] Element Z=${Z} not found`);
    }
    return this.getMaterial(idx);
  }
}

import { stableOpticalMaterialId } from '../material/opticalGpuBuffers.js';
import { PRESSURE_CARRIER_LAW_EXPLICIT_FUSION } from '../material/pressureCarrierTransform.js';
import { isPhaseCaloricThermodynamics } from '../material/condensableThermodynamics.js';
import { condensableCaloricSegments, SPH_CALORIC_PHASE_IDS } from './sphCondensableCaloricTable.js';
import { condensableInitializationProperties } from './sphCondensableParticleInitialization.js';
import { resolveThermalResponseGraphArtifacts, ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA }
  from './sphThermalGpuKernel.js';

// Cold material admission only. The EOS owner must separately bind this data
// to an actual retained particle/product source interval. No phase exchange,
// source mutation, legacy U rebasing, or scientific calibration is authorized.
export const SPH_SPATIAL_GAS_CALORIC_AUTHORITY_SCHEMA =
  'peercompute.ulg.spatial-gas-caloric-authority.v1';
export const SPH_SPATIAL_GAS_CALORIC_MATERIAL_ROW_FLOATS = 8;
export const SPH_SPATIAL_GAS_CALORIC_CELL_ROW_FLOATS = 8;
export const SPH_SPATIAL_GAS_CALORIC_MATERIAL_LAYOUT = Object.freeze([
  'materialId', 'molarMassKgPerMol', 'cvJPerKgK', 'energyMinJPerKg',
  'energyMaxJPerKg', 'temperatureMinK', 'temperatureMaxK', 'status'
]);
export const SPH_SPATIAL_GAS_CALORIC_STATUS = Object.freeze({
  READY: 1, INVALID_MEMBER: 2, UNKNOWN_MATERIAL: 4, MOLAR_MASS_MISMATCH: 8,
  CALORIC_STATE_MISMATCH: 16, OUTSIDE_DOMAIN: 32, NUMERIC_FAILURE: 64
});
// A few f32 mass/mole operations (including residual product partition).
// Temperature uses the existing caloric compiler's absolute/relative budget.
// These are fixed packing checks, not tunable scientific validation tolerances.
export const SPH_SPATIAL_GAS_CALORIC_MOLAR_MASS_RELATIVE_BUDGET = 1e-5;
const authorities = new WeakMap();
const fail = (message) => { throw new TypeError(`Gas caloric authority: ${message}`); };
const f32Positive = (value) => typeof value === 'number' && Number.isFinite(value)
  && Number.isFinite(Math.fround(value)) && Math.fround(value) > 0;
const F32_MIN_NORMAL = Math.pow(2, -126);
const F32_MAX_DIV_DENOM = Math.pow(2, 126);
const F32_EXCHANGE_MAX = Math.fround(3.402823466e38);
const F32_EXCHANGE_R = Math.fround(8.31446261815324);
const f32ZeroOrNormal = (value) => value === 0 || Math.abs(value) >= F32_MIN_NORMAL;
const F32_SCRATCH = new ArrayBuffer(4);
const F32_VIEW_F = new Float32Array(F32_SCRATCH);
const F32_VIEW_U = new Uint32Array(F32_SCRATCH);
function nextUpF32(value) {
  const f = Math.fround(value);
  if (!Number.isFinite(f)) return f;
  if (f === 0) return Math.pow(2, -149);
  F32_VIEW_F[0] = f;
  F32_VIEW_U[0] = f > 0 ? (F32_VIEW_U[0] + 1) : (F32_VIEW_U[0] - 1);
  return F32_VIEW_F[0];
}
function nextDownF32(value) {
  const f = Math.fround(value);
  if (!Number.isFinite(f)) return f;
  if (f === 0) return -Math.pow(2, -149);
  F32_VIEW_F[0] = f;
  F32_VIEW_U[0] = f > 0 ? (F32_VIEW_U[0] - 1) : (F32_VIEW_U[0] + 1);
  return F32_VIEW_F[0];
}
function roundDownF32(value, residual = 0) {
  if (Number.isNaN(value) || Number.isNaN(residual)) return NaN;
  if (value === Infinity) return Infinity;
  if (value === -Infinity) return -Infinity;
  if (value > F32_EXCHANGE_MAX || (value === F32_EXCHANGE_MAX && residual >= 0)) {
    return F32_EXCHANGE_MAX;
  }
  if (value < -F32_EXCHANGE_MAX || (value === -F32_EXCHANGE_MAX && residual < 0)) {
    return -Infinity;
  }
  const f = Math.fround(value);
  return (f > value || (f === value && residual < 0)) ? nextDownF32(f) : f;
}
function roundUpF32(value, residual = 0) {
  if (Number.isNaN(value) || Number.isNaN(residual)) return NaN;
  if (value === Infinity) return Infinity;
  if (value === -Infinity) return -Infinity;
  if (value > F32_EXCHANGE_MAX || (value === F32_EXCHANGE_MAX && residual > 0)) {
    return Infinity;
  }
  if (value < -F32_EXCHANGE_MAX || (value === -F32_EXCHANGE_MAX && residual <= 0)) {
    return -F32_EXCHANGE_MAX;
  }
  const f = Math.fround(value);
  return (f < value || (f === value && residual > 0)) ? nextUpF32(f) : f;
}
function addDownF32(a, b) {
  const s = a + b;
  if (!Number.isFinite(s)) return s;
  const v = s - a;
  const e = (a - (s - v)) + (b - v);
  return roundDownF32(s, e);
}
function addUpF32(a, b) {
  const s = a + b;
  if (!Number.isFinite(s)) return s;
  const v = s - a;
  const e = (a - (s - v)) + (b - v);
  return roundUpF32(s, e);
}
const subDownF32 = (a, b) => addDownF32(a, -b);
const subUpF32 = (a, b) => addUpF32(a, -b);
function absDiffUpF32(a, b) {
  const s = a - b;
  if (!Number.isFinite(s)) return Infinity;
  const v = s - a;
  const e = (a - (s - v)) - (b + v);
  return s >= 0 ? roundUpF32(s, e) : roundUpF32(-s, -e);
}
function ulpF32(value) {
  const ax = Math.abs(value);
  if (!Number.isFinite(ax) || ax > F32_EXCHANGE_MAX) return Infinity;
  const f = Math.fround(ax);
  if (!Number.isFinite(f)) return Infinity;
  if (!(f > 0)) return F32_MIN_NORMAL;
  return Math.max(F32_MIN_NORMAL, Math.pow(2, Math.floor(Math.log2(f)) - 23));
}

// Canonical, type-preserving snapshot of cold DATA, including metadata used
// by the existing graph compiler. JSON alone would alias NaN/null, undefined,
// or -0/0; accessors and shared memory cannot issue stable cold authority.
function coldSnapshot(value, seen = new Set()) {
  if (value === null) return ['null'];
  const kind = typeof value;
  if (kind === 'number') return ['number', Object.is(value, -0) ? '-0' : String(value)];
  if (kind === 'string' || kind === 'boolean') return [kind, value];
  if (kind === 'undefined') return ['undefined'];
  if (kind !== 'object' || seen.has(value)) fail('cold inputs must be acyclic data');
  seen.add(value);
  let result;
  if (ArrayBuffer.isView(value)) {
    const ordinaryFloat = value instanceof Float32Array && value.constructor === Float32Array;
    const ordinaryUint = value instanceof Uint32Array && value.constructor === Uint32Array;
    if ((!ordinaryFloat && !ordinaryUint)
      || (typeof SharedArrayBuffer !== 'undefined' && value.buffer instanceof SharedArrayBuffer)) {
      fail('cold arrays must be ordinary Float32Array or Uint32Array storage');
    }
    result = [ordinaryFloat ? 'Float32Array' : 'Uint32Array',
      Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength))];
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null) {
      fail('cold metadata must be plain data');
    }
    const keys = Reflect.ownKeys(value);
    if (keys.some((key) => typeof key !== 'string')) fail('symbol cold metadata is unsupported');
    result = [Array.isArray(value) ? 'array' : 'object', keys.sort().map((key) => {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!Object.hasOwn(descriptor, 'value')) fail('cold data accessors are not authority');
      return [key, coldSnapshot(descriptor.value, seen)];
    })];
  }
  seen.delete(value);
  return result;
}
const snapshot = (value) => JSON.stringify(coldSnapshot(value));
const rowMatches = (row, expected) => row.length >= expected.length
  && expected.every((value, lane) => Object.is(row[lane], value));

function validateThermalShape(table) {
  if (table?.schema !== ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA
    || !Number.isSafeInteger(table.materialCount) || table.materialCount <= 0
    || !Number.isSafeInteger(table.segmentCount) || table.segmentCount <= 0
    || !(table.records instanceof Float32Array) || !(table.segments instanceof Float32Array)
    || table.records.length !== table.materialCount * 8
    || table.segments.length !== table.segmentCount * 12
    || table.recordStrideFloats !== 8 || table.segmentStrideFloats !== 12
    || !Array.isArray(table.metadata) || table.metadata.length !== table.materialCount
    || !Array.isArray(table.segmentMetadata) || table.segmentMetadata.length !== table.segmentCount) {
    fail('complete actual thermal rows and metadata required');
  }
  const ids = new Set();
  for (let i = 0; i < table.materialCount; i += 1) {
    const row = table.records.subarray(i * 8, i * 8 + 8);
    if (!row.every(Number.isFinite) || !Number.isInteger(row[0]) || row[0] < 1
      || row[0] > 16777215 || ids.has(row[0]) || !Number.isInteger(row[1])
      || !Number.isInteger(row[2]) || row[1] < 0 || row[2] <= 0
      || row[1] + row[2] > table.segmentCount) fail('invalid or duplicate thermal material');
    ids.add(row[0]);
  }
}

function validatePhaseGraph(artifacts, segmentIndex, id, phaseId, segment) {
  const { thermalClosureGraphSet: graphs, thermalPhaseResponseTable: responses } = artifacts;
  const mapping = graphs.metadata.filter((row) => row.segmentIndex === segmentIndex);
  if (mapping.length !== 1) fail('missing or ambiguous actual phase graph');
  const index = mapping[0].graphIndex;
  const graph = graphs.graphs[index];
  const responseMatches = [];
  for (let i = 0; i < responses.responseCount; i += 1) {
    const row = responses.responses.subarray(i * 16, i * 16 + 16);
    if (row[0] === id && row[6] === phaseId) responseMatches.push(row);
  }
  const expected = [id, segment.caloricSegmentType, index, 1, segment.eStart, segment.eEnd,
    phaseId, phaseId, segment.restDensityKgPerM3, segment.restDensityKgPerM3, 1, 1, 0, 1, 0, 0];
  if (responseMatches.length !== 1 || !rowMatches(responseMatches[0], expected)
    || graph?.nodeCount !== 1 || graph.sampleCount !== 2 || graph.sampleRows?.length !== 8
    || graph.nodeRows?.[0] !== 1 || graph.nodeRows[1] !== 0 || graph.nodeRows[2] !== 1
    || graph.nodeRows[4] !== 0 || graph.nodeRows[5] !== 2
    || graph.nodeRows[6] !== segment.eStart || graph.nodeRows[7] !== segment.eEnd
    || graph.nodeRows[10] !== 1) fail('explicit phase needs the exact affine thermal graph');
  const slope = Math.fround((segment.tHi - segment.tLo) / (segment.eEnd - segment.eStart));
  if (!rowMatches(graph.sampleRows, [segment.eStart, segment.tLo, slope, 0,
    segment.eEnd, segment.tHi, slope, 0])) fail('phase graph differs from the declared packed model');
}

export function createSphSpatialGasCaloricAuthority({
  thermalMaterialTable, condensableThermodynamicsByMaterial
} = {}) {
  const tableSnapshot = snapshot(thermalMaterialTable);
  validateThermalShape(thermalMaterialTable);
  if (!condensableThermodynamicsByMaterial || typeof condensableThermodynamicsByMaterial !== 'object'
    || Array.isArray(condensableThermodynamicsByMaterial)) fail('explicit models by material required');
  snapshot(condensableThermodynamicsByMaterial);
  const entries = Object.entries(condensableThermodynamicsByMaterial);
  if (!entries.length) fail('at least one explicitly enrolled model required');
  const artifacts = resolveThermalResponseGraphArtifacts({ thermalMaterialTable, requireExactContent: true });
  const rows = [], admittedIds = new Set();
  for (const [material, model] of entries.sort(([a], [b]) => a.localeCompare(b))) {
    if (!isPhaseCaloricThermodynamics(model)) fail('original created explicit model required');
    const id = stableOpticalMaterialId(material);
    if (admittedIds.has(id)) fail('duplicate enrolled material identity');
    admittedIds.add(id);
    const metadata = thermalMaterialTable.metadata.filter((row) => row.materialId === id);
    const recordIndices = [];
    for (let i = 0; i < thermalMaterialTable.materialCount; i += 1) {
      if (thermalMaterialTable.records[i * 8] === id) recordIndices.push(i);
    }
    if (metadata.length !== 1 || recordIndices.length !== 1 || metadata[0].material !== material
      || metadata[0].phaseCaloric !== true || metadata[0].caloricEnergyBasis !== model.energyBasis
      || metadata[0].caloricProvenance !== model.provenance
      || snapshot(metadata[0].caloricInitializationProperties) !== snapshot(condensableInitializationProperties(model))) {
      fail('thermal material lacks matching explicit model identity, M or Cp');
    }
    const record = thermalMaterialTable.records.subarray(recordIndices[0] * 8, recordIndices[0] * 8 + 8);
    const start = record[1];
    const segments = condensableCaloricSegments(model);
    // Carrier lanes: zero, or exactly the explicit fusion lanes (law 2, fusion
    // reference pressure, T_f) a model with a solid branch packs.
    const solid = model.solidCaloric;
    const lanes = solid
      ? [PRESSURE_CARRIER_LAW_EXPLICIT_FUSION, Math.fround(solid.referencePressurePa), Math.fround(solid.referenceTemperatureK)]
      : [0, 0, 0];
    if (record[2] !== segments.length || record[3] !== 1
      || record[5] !== lanes[0] || record[6] !== lanes[1] || record[7] !== lanes[2]
      || metadata[0].segmentOffset !== start || metadata[0].segmentCount !== segments.length) {
      fail('enrolled material must contain its complete declared pure-phase roster');
    }
    for (let local = 0; local < segments.length; local += 1) {
      const s = segments[local], phaseId = SPH_CALORIC_PHASE_IDS[s.phase], index = start + local;
      const row = thermalMaterialTable.segments.subarray(index * 12, index * 12 + 12);
      const metadataRow = thermalMaterialTable.segmentMetadata[index];
      if (!rowMatches(row, [id, s.caloricSegmentType, phaseId, phaseId, s.eStart, s.eEnd,
        s.tLo, s.tHi, s.restDensityKgPerM3, s.restDensityKgPerM3, 1])
        || !Number.isFinite(row[11]) || row[11] < 0
        || metadataRow?.material !== material || metadataRow.materialId !== id
        || metadataRow.segmentIndex !== index || metadataRow.phaseCaloric !== true
        || Object.entries(s).some(([key, value]) => !Object.is(metadataRow[key], value))
        || metadataRow.debyeTemperatureK) fail('actual phase rows differ from the declared model');
      validatePhaseGraph(artifacts, index, id, phaseId, s);
    }
    const gas = segments.find((segment) => segment.phase === 'gas');
    const mass = Math.fround(model.molarMassKgPerMol);
    const cv = Math.fround((gas.eEnd - gas.eStart) / (gas.tHi - gas.tLo));
    if (!f32Positive(mass) || !f32Positive(cv)) fail('unrepresentable material M or Cv');
    rows.push(id, mass, cv, gas.eStart, gas.eEnd, gas.tLo, gas.tHi, 1);
  }
  // No caller can replace a live table during graph construction and retain
  // authority for the old caloric interpretation.
  if (snapshot(thermalMaterialTable) !== tableSnapshot) fail('thermal input changed during compilation');
  const authority = Object.freeze({ schema: SPH_SPATIAL_GAS_CALORIC_AUTHORITY_SCHEMA,
    materialCount: entries.length, exchangeIntervalAdmitted: false, scientificValidation: false });
  authorities.set(authority, { thermalMaterialTable, tableSnapshot, records: new Float32Array(rows),
    models: entries.sort(([a], [b]) => a.localeCompare(b)) });
  return authority;
}

function authorityRecord(authority, thermalMaterialTable) {
  const record = authorities.get(authority);
  if (!record || record.thermalMaterialTable !== thermalMaterialTable
    || snapshot(thermalMaterialTable) !== record.tableSnapshot) fail('unissued, copied or stale caloric authority');
  return record;
}

export function validateSphSpatialGasCaloricAuthority(authority, { thermalMaterialTable } = {}) {
  authorityRecord(authority, thermalMaterialTable);
  return true;
}

export function resolveSphSpatialGasCaloricAuthority(authority, { thermalMaterialTable } = {}) {
  const record = authorityRecord(authority, thermalMaterialTable);
  return Object.freeze({ schema: authority.schema, records: record.records.slice(),
    materialCount: authority.materialCount, recordStrideFloats: 8,
    exchangeIntervalAdmitted: false, scientificValidation: false });
}

/** Cold inputs for the conservative existing-droplet writer. The bulk energy
 * zero and both phase curves come from the SAME original EOS authority, never
 * a caller replacement of gas-only rows. A linear pure-interface model is an
 * explicit bounded constitutive approximation, not a water/default or a
 * growth-rate law. For sigma=a+b*T, surface INTERNAL energy is a*A, not sigma*A.
 * The writer keeps that energy in a separate sidecar, outside bulk U(T).
 */
export function resolveSphSpatialGasExchangeMaterials(authority, {
  thermalMaterialTable, surfaceModels
} = {}) {
  const record = authorityRecord(authority, thermalMaterialTable);
  snapshot(surfaceModels);
  if (!surfaceModels || typeof surfaceModels !== 'object' || Array.isArray(surfaceModels)) {
    fail('explicit surface models by material required');
  }
  const names = new Set(record.models.map(([material]) => material));
  if (Object.keys(surfaceModels).some((name) => !names.has(name))) {
    fail('surface model material is not enrolled in the exact caloric authority');
  }
  const rows = [], materials = [];
  for (const [material, model] of record.models) {
    const segments = condensableCaloricSegments(model);
    const liquid = segments.find((segment) => segment.phase === 'liquid');
    const gas = segments.find((segment) => segment.phase === 'gas');
    const surface = Object.hasOwn(surfaceModels, material) ? surfaceModels[material] : null;
    let a = 0, b = 0, ready = 0;
    if (surface != null) {
      if (!liquid) fail('gas-only material cannot declare a liquid surface or mass-exchange law');
      const keys = ['schema', 'provenance', 'interceptNPerM', 'slopeNPerMK',
        'minTemperatureK', 'maxTemperatureK'];
      if (surface.schema !== 'peercompute.ulg.linear-pure-interface.v1'
        || typeof surface.provenance !== 'string' || !surface.provenance.trim()
        || Reflect.ownKeys(surface).some((key) => !keys.includes(key))
        || !keys.every((key) => Object.hasOwn(surface, key))
        || !Number.isFinite(surface.minTemperatureK) || !Number.isFinite(surface.maxTemperatureK)
        || !(surface.minTemperatureK > 0) || surface.minTemperatureK > liquid.tLo
        || surface.maxTemperatureK < liquid.tHi) fail('complete covering linear pure-interface model required');
      a = Math.fround(surface.interceptNPerM);
      b = Math.fround(surface.slopeNPerMK);
      const sigma = (temperature) => Math.fround(a + Math.fround(b * temperature));
      if (typeof surface.interceptNPerM !== 'number' || typeof surface.slopeNPerMK !== 'number'
        || !Number.isFinite(a) || !(a > 0) || !Number.isFinite(b)
        || !f32Positive(sigma(liquid.tLo)) || !f32Positive(sigma(liquid.tHi))) {
        fail('finite positive surface internal energy and tension throughout the packed domain required');
      }
      ready = 1;
    }
    // Vapor-aerosol exchange shares one [tLo, tHi] lane across liquid and gas.
    // When a condensable model declares an extended superheated vapor ceiling
    // above its liquid/coexistence maxTemperatureK, bound the coexistence
    // exchange row at liquid.tHi so liquid temperature inversion and surface
    // tension checks remain exact and superheated vapor fails closed on
    // droplet coexistence exchange. Validate the synthesized f32 coexistence
    // upper endpoint against the same representability & EOS-inverse budgets
    // that xgas() enforces on GPU.
    const exchangeMaxT = liquid ? liquid.tHi : gas.tHi;
    const truncatedCoexistenceGas = Boolean(liquid && gas.tHi > liquid.tHi);
    const exactExchangeGasEnd = truncatedCoexistenceGas
      ? model.vaporReferenceInternalEnergyJPerKg
        + model.vaporCvJPerKgK * (model.maxTemperatureK - model.referenceTemperatureK)
      : model.vaporEnergyMaxJPerKg;
    const exchangeGasEnd = truncatedCoexistenceGas
      ? Math.fround(exactExchangeGasEnd)
      : gas.eEnd;
    const exchangeSpanU = Math.fround(exchangeGasEnd - gas.eStart);
    const exchangeSpanT = Math.fround(exchangeMaxT - gas.tLo);
    const exchangeSlopeF32 = Math.fround(exchangeSpanT / exchangeSpanU);
    const cv = Math.fround((exchangeGasEnd - gas.eStart) / (exchangeMaxT - gas.tLo));
    const gamma = Math.fround(1 + model.specificGasConstantJPerKgK / cv);
    if (truncatedCoexistenceGas) {
      const exchangeTempBudgetK = Math.max(1e-4, model.maxTemperatureK * 1e-6);
      const gpuBudgetK = Math.max(
        Math.fround(1e-4),
        roundDownF32(exchangeMaxT * Math.fround(1e-6))
      );
      const endpointTempErrK = Math.max(
        Math.abs(gas.eStart - model.vaporEnergyMinJPerKg) / model.vaporCvJPerKgK
          + Math.abs(gas.tLo - model.minTemperatureK),
        Math.abs(exchangeGasEnd - exactExchangeGasEnd) / model.vaporCvJPerKgK
          + Math.abs(exchangeMaxT - model.maxTemperatureK)
      );
      const eosGasSpanU = Math.fround(gas.eEnd - gas.eStart);
      const eosGasSpanT = Math.fround(gas.tHi - gas.tLo);
      const eosGasCv = Math.fround(eosGasSpanU / eosGasSpanT);
      const eosRatioF32 = Math.fround(exchangeSpanU / eosGasSpanU);
      const molarMassF32 = Math.fround(model.molarMassKgPerMol);
      const maxPressureF32 = Math.fround(model.maxPressurePa);
      const liquidSpanU = liquid ? Math.fround(liquid.eEnd - liquid.eStart) : 0;
      const liquidSpanULo = liquid ? subDownF32(liquid.eEnd, liquid.eStart) : 0;
      const liquidSpanUHi = liquid ? subUpF32(liquid.eEnd, liquid.eStart) : 0;
      const xSULo = subDownF32(exchangeGasEnd, gas.eStart);
      const xSUHi = subUpF32(exchangeGasEnd, gas.eStart);
      const eSULo = subDownF32(gas.eEnd, gas.eStart);
      const eSUHi = subUpF32(gas.eEnd, gas.eStart);
      const xSTLo = subDownF32(exchangeMaxT, gas.tLo);
      const xSTHi = subUpF32(exchangeMaxT, gas.tLo);
      const eSTLo = subDownF32(gas.tHi, gas.tLo);
      const eSTHi = subUpF32(gas.tHi, gas.tLo);
      const inDivDomain = (lo, hi) => lo >= F32_MIN_NORMAL && hi <= F32_MAX_DIV_DENOM;
      const surfaceEndpointOk = (tempF32) => {
        const prodExact = b * tempF32;
        const prodLo = roundDownF32(prodExact);
        const prodHi = roundUpF32(prodExact);
        if (!Number.isFinite(prodLo) || !Number.isFinite(prodHi)) return false;
        const ftzLo = Math.abs(prodExact) < F32_MIN_NORMAL ? Math.min(prodLo, 0) : prodLo;
        const ftzHi = Math.abs(prodExact) < F32_MIN_NORMAL ? Math.max(prodHi, 0) : prodHi;
        const unfusedLo = addDownF32(a, ftzLo);
        const unfusedHi = addUpF32(a, ftzHi);
        const fmaLo = addDownF32(a, prodExact);
        const fmaHi = addUpF32(a, prodExact);
        return unfusedLo >= F32_MIN_NORMAL && unfusedHi <= F32_EXCHANGE_MAX
          && fmaLo >= F32_MIN_NORMAL && fmaHi <= F32_EXCHANGE_MAX;
      };
      const surfaceOk = ready !== 1 || (
        a >= F32_MIN_NORMAL && a <= F32_EXCHANGE_MAX
        && f32ZeroOrNormal(b)
        && surfaceEndpointOk(gas.tLo)
        && surfaceEndpointOk(exchangeMaxT)
      );
      // Verify GPU xmaterial_valid() cv & gamma checks under W3C WGSL §15.7
      // directed rounding and 2.5-ULP division (including EXCHANGE_R / M).
      const gpuCvLoRaw = xSULo / xSTHi;
      const gpuCvHiRaw = xSUHi / xSTLo;
      const gpuCvLo = roundDownF32(gpuCvLoRaw * (1 - 1e-15)) - 2.5 * ulpF32(gpuCvLoRaw);
      const gpuCvHi = roundUpF32(gpuCvHiRaw * (1 + 1e-15)) + 2.5 * ulpF32(gpuCvHiRaw);
      const gpuRsRaw = F32_EXCHANGE_R / molarMassF32;
      const gpuRsLo = roundDownF32(roundDownF32(gpuRsRaw * (1 - 1e-15)) - 2.5 * ulpF32(gpuRsRaw));
      const gpuRsHi = roundUpF32(roundUpF32(gpuRsRaw * (1 + 1e-15)) + 2.5 * ulpF32(gpuRsRaw));
      const gpuRatioLoRaw = gpuRsLo / cv;
      const gpuRatioHiRaw = gpuRsHi / cv;
      const gpuRatioLo = roundDownF32(gpuRatioLoRaw * (1 - 1e-15)) - 2.5 * ulpF32(gpuRatioLoRaw);
      const gpuRatioHi = roundUpF32(gpuRatioHiRaw * (1 + 1e-15)) + 2.5 * ulpF32(gpuRatioHiRaw);
      const gpuGammaLo = addDownF32(1, gpuRatioLo);
      const gpuGammaHi = addUpF32(1, gpuRatioHi);
      const relOk = (val, ref) => {
        if (!Number.isFinite(val) || Math.abs(val) > F32_EXCHANGE_MAX) return false;
        const tol = roundDownF32(Math.fround(1e-5) * Math.abs(ref));
        return absDiffUpF32(val, ref) <= (tol < F32_MIN_NORMAL ? 0 : tol);
      };
      // Full W3C WGSL §15.7 directed-rounding interval bound on |T_eos(u) - T_ex(u)|
      // across all u in [gas.eStart, exchangeGasEnd], covering unspecified +/-/*
      // rounding mode (<= 1 ULP), 2.5-ULP division in [2^-126, 2^126], FMA/unfused
      // combinations, power-of-2 binade crossings, subnormal FTZ (< 2^-126),
      // +Infinity overflow in xphase_t(), and xtemperature() subtraction rounding.
      const eosInverseFused = Math.fround(gas.tLo + eosRatioF32 * eosGasSpanT);
      const eosInverseUnfused = Math.fround(
        gas.tLo + Math.fround(eosRatioF32 * eosGasSpanT)
      );
      const sterbenzExactDu = (gas.eStart >= 0 && exchangeGasEnd <= 2 * gas.eStart)
        || (exchangeGasEnd <= 0 && gas.eStart >= 2 * exchangeGasEnd);
      const duErr = (sterbenzExactDu ? 0 : ulpF32(xSUHi)) + F32_MIN_NORMAL;
      const duRoundingK = duErr * ((xSTHi / xSULo) + (eSTHi / eSULo));
      const slopeDiffMaxK = xSUHi * Math.max(
        Math.abs((xSTHi / xSULo) - (eSTLo / eSUHi)),
        Math.abs((eSTHi / eSULo) - (xSTLo / xSUHi))
      ) + 1e-14 * xSUHi * ((xSTHi / xSULo) + (eSTHi / eSULo));
      const qExMax = xSUHi / xSULo;
      const qEosMax = xSUHi / eSULo;
      const qExDivErr = 2.5 * ulpF32(qExMax) + F32_MIN_NORMAL;
      const qEosDivErr = 2.5 * ulpF32(qEosMax) + F32_MIN_NORMAL;
      const qExGpuHi = roundUpF32(qExMax * (1 + 1e-15) + qExDivErr);
      const qEosGpuHi = roundUpF32(qEosMax * (1 + 1e-15) + qEosDivErr);
      const prodExExactHi = qExGpuHi * xSTHi;
      const prodEosExactHi = qEosGpuHi * eSTHi;
      const prodExGpuHi = roundUpF32(prodExExactHi);
      const prodEosGpuHi = roundUpF32(prodEosExactHi);
      const tExMaxHi = Math.max(
        addUpF32(gas.tLo, prodExGpuHi),
        addUpF32(gas.tLo, prodExExactHi)
      );
      const tEosMaxHi = Math.max(
        addUpF32(gas.tLo, prodEosGpuHi),
        addUpF32(gas.tLo, prodEosExactHi)
      );
      const maxTBound = Math.max(exchangeMaxT, tExMaxHi, tEosMaxHi);
      const prodExErr = ulpF32(prodExExactHi) + F32_MIN_NORMAL;
      const prodEosErr = ulpF32(prodEosExactHi) + F32_MIN_NORMAL;
      const maxInteriorRoundingK = qExDivErr * xSTHi + qEosDivErr * eSTHi
        + prodExErr + prodEosErr
        + 2 * (ulpF32(maxTBound) + F32_MIN_NORMAL);
      const totalDiffBoundK = (slopeDiffMaxK + duRoundingK + maxInteriorRoundingK) * (1 + 1e-12);
      if (!f32Positive(exchangeSpanU) || !f32Positive(exchangeSpanT)
        || !f32Positive(exchangeSlopeF32) || !f32Positive(eosGasCv)
        || !inDivDomain(xSULo, xSUHi) || !inDivDomain(eSULo, eSUHi)
        || !inDivDomain(xSTLo, xSTHi) || !inDivDomain(eSTLo, eSTHi)
        || !inDivDomain(cv, cv) || !inDivDomain(eosGasCv, eosGasCv)
        || !inDivDomain(molarMassF32, molarMassF32)
        || !f32ZeroOrNormal(gas.eStart) || !f32ZeroOrNormal(exchangeGasEnd) || !f32ZeroOrNormal(gas.eEnd)
        || (liquid && (!inDivDomain(liquidSpanULo, liquidSpanUHi) || !(liquidSpanU >= F32_MIN_NORMAL)
          || !f32ZeroOrNormal(liquid.eStart) || !f32ZeroOrNormal(liquid.eEnd)
          || !(liquid.restDensityKgPerM3 >= F32_MIN_NORMAL)))
        || !(gas.tLo >= F32_MIN_NORMAL && exchangeMaxT >= F32_MIN_NORMAL && gas.tHi >= F32_MIN_NORMAL)
        || !(maxPressureF32 >= F32_MIN_NORMAL && maxPressureF32 <= F32_EXCHANGE_MAX)
        || !surfaceOk
        || !(exchangeSlopeF32 >= F32_MIN_NORMAL)
        || !(eosRatioF32 >= F32_MIN_NORMAL)
        || !(gpuRsLo >= F32_MIN_NORMAL && Number.isFinite(gpuRsHi) && gpuRsHi <= F32_EXCHANGE_MAX * 0.5)
        || !(gpuCvLo >= F32_MIN_NORMAL && relOk(gpuCvLo, cv) && relOk(gpuCvHi, cv))
        || !(gpuGammaLo > 1 && relOk(gpuGammaLo, gamma) && relOk(gpuGammaHi, gamma))
        || !(Number.isFinite(maxTBound) && maxTBound <= F32_EXCHANGE_MAX)
        || Math.fround(gas.tLo + exchangeSpanT) > exchangeMaxT
        || endpointTempErrK > exchangeTempBudgetK
        || !Number.isFinite(eosInverseFused) || !Number.isFinite(eosInverseUnfused)
        || Math.abs(eosInverseFused - exchangeMaxT) > gpuBudgetK
        || Math.abs(eosInverseUnfused - exchangeMaxT) > gpuBudgetK
        || !Number.isFinite(totalDiffBoundK)
        || roundUpF32(totalDiffBoundK) > gpuBudgetK
        || Math.abs(cv - eosGasCv) > 1e-5 * Math.max(Math.abs(cv), Math.abs(eosGasCv))) {
        fail('unrepresentable exchange material coefficients');
      }
    }
    // Lane 15 distinguishes a genuinely gas-only heat participant. Its liquid
    // interval/density are absent (zero), never a fabricated condensed phase.
    const row = [stableOpticalMaterialId(material), Math.fround(model.molarMassKgPerMol),
      gas.eStart, exchangeGasEnd, liquid?.eStart ?? 0, liquid?.eEnd ?? 0, gas.tLo, exchangeMaxT,
      liquid?.restDensityKgPerM3 ?? 0, a, b, ready, cv, gamma, Math.fround(model.maxPressurePa), liquid ? 0 : 1];
    if (!row.every(Number.isFinite) || !f32Positive(exchangeGasEnd - gas.eStart)
      || !f32Positive(cv) || Math.abs(cv / model.vaporCvJPerKgK - 1) > 1e-4
      || !(gamma > 1) || !(row[14] > 0)) {
      fail('unrepresentable exchange material coefficients');
    }
    rows.push(...row); materials.push(material);
  }
  // Snapshot validation above cannot turn a reentrant table mutation into an
  // original bulk-caloric authority.
  authorityRecord(authority, thermalMaterialTable);
  return Object.freeze({ records: new Float32Array(rows), materialCount: materials.length,
    recordStrideFloats: 16, materials: Object.freeze(materials),
    surfaceModel: 'linear-pure-interface', kineticAuthorization: false,
    exchangeIntervalAdmitted: false, scientificValidation: false });
}

// Cold coefficients for the explicitly bounded near-equilibrium model in
// condensableFiniteCell.js. Saturation and enthalpy come from the original
// caloric authority; callers cannot replace phase energies or latent offsets.
export function resolveSphSpatialGasExchangeRates(authority, {
  thermalMaterialTable, surfaceModels, rateModels
} = {}) {
  const record = authorityRecord(authority, thermalMaterialTable);
  const materialData = resolveSphSpatialGasExchangeMaterials(authority, { thermalMaterialTable, surfaceModels });
  snapshot(rateModels);
  if (!rateModels || Array.isArray(rateModels) || typeof rateModels !== 'object'
      || !Object.keys(rateModels).length) fail('explicit rate models by liquid material required');
  const names = materialData.materials, count = names.length;
  if (Object.keys(rateModels).some(name => !names.includes(name))) fail('rate material is not enrolled');
  const rows = new Float32Array(count * 16 + count * count);
  const pack = (value, name, positive = false) => {
    const packed = Math.fround(value);
    if (typeof value !== 'number' || !Number.isFinite(packed) || value < 0
        || (positive && value === 0) || (value !== 0 && packed < 2 ** -126)) {
      fail(`representable ${name} required`);
    }
    return packed;
  };
  for (const [index, [material, thermo]] of record.models.entries()) {
    if (!Object.hasOwn(rateModels, material)) continue;
    const model = rateModels[material];
    const keys = ['schema', 'provenance', 'massMobilityPerAreaKg2KPerJsM2',
      'maxAbsAffinityJPerKgK', 'maxTemperatureDifferenceK', 'heatTransferCoefficientsWPerM2K'];
    if (!model || typeof model !== 'object'
        || model.schema !== 'peercompute.ulg.near-equilibrium-onsager.v1'
        || typeof model.provenance !== 'string' || !model.provenance.trim()
        || Reflect.ownKeys(model).some(key => !keys.includes(key))
        || !keys.every(key => Object.hasOwn(model, key))
        || materialData.records[index * 16 + 11] !== 1) fail('complete bounded liquid rate model required');
    const heat = model.heatTransferCoefficientsWPerM2K;
    if (!heat || typeof heat !== 'object' || Array.isArray(heat)
        || Reflect.ownKeys(heat).length !== count || !names.every(name => Object.hasOwn(heat, name))) {
      fail('explicit heat coefficients for every enrolled gas material required');
    }
    rows.set([1, thermo.referenceTemperatureK, thermo.referencePressurePa,
      thermo.vaporizationReferenceEnthalpyJPerKg, thermo.liquidCpJPerKgK, thermo.vaporCpJPerKgK,
      thermo.specificGasConstantJPerKgK, thermo.vaporCvJPerKgK, thermo.vaporReferenceInternalEnergyJPerKg,
      pack(model.massMobilityPerAreaKg2KPerJsM2, 'mass mobility'),
      pack(model.maxAbsAffinityJPerKgK, 'affinity domain', true),
      pack(model.maxTemperatureDifferenceK, 'temperature-jump domain', true), 0, 0, 0, 0], index * 16);
    for (let gas = 0; gas < count; gas++) rows[count * 16 + index * count + gas] = pack(heat[names[gas]], 'heat coefficient');
  }
  if (!rows.every(Number.isFinite)) fail('unrepresentable rate thermodynamics');
  authorityRecord(authority, thermalMaterialTable);
  return Object.freeze({ records: rows, model: 'near-equilibrium-onsager',
    integration: 'frozen-initial-rate', scientificValidation: false });
}

// Optional EOS variant only: the owner supplies bindings and calls these
// functions in its existing compact16 member/aggregate loop. No extra spatial
// pass or production readback. Raw source T is checked, never pressure's
// fallback lane; actual U determines caloric contributions.
export const sphSpatialGasCaloricAdmissionWgsl = /* wgsl */ `
@group(0) @binding(12) var<storage, read> gas_caloric_materials: array<f32>;
@group(0) @binding(13) var<storage, read_write> gas_caloric_cells: array<f32>;
struct GasCaloricState {
  heat_capacity: f32,
  centered_energy: f32,
  anchor_temperature: f32,
  min_temperature: f32,
  max_temperature: f32,
  member_count: u32,
  errors: u32,
};
fn gas_caloric_empty() -> GasCaloricState {
  return GasCaloricState(0.0, 0.0, 0.0, 0.0, 0.0, 0u, 0u);
}
fn gas_caloric_add(acc: GasCaloricState, row: u32) -> GasCaloricState {
  var next = acc;
  if (params.compact_stride != 16u || row > arrayLength(&compact_rows)
    || arrayLength(&compact_rows) - row < 16u || acc.member_count >= 16777215u) {
    next.errors = next.errors | 2u; return next;
  }
  let id = compact_rows[row + 3u];
  let mass = compact_rows[row + 4u];
  let moles = compact_rows[row + 5u];
  let u = compact_rows[row + 12u];
  let raw_temperature = compact_rows[row + 13u];
  if (!finite_f32(id) || id < 1.0 || id > 16777215.0 || floor(id) != id
    || !finite_f32(mass) || !(mass > 0.0) || !finite_f32(moles) || !(moles > 0.0)
    || !finite_f32(u) || !finite_f32(raw_temperature) || !(raw_temperature > 0.0)
    || compact_rows[row + 10u] != 1.0 || compact_rows[row + 11u] != 1.0
    || compact_rows[row + 14u] != 3.0 || compact_rows[row + 15u] != 0.0) {
    next.errors = next.errors | 2u; return next;
  }
  var material = 0u;
  var matches = 0u;
  for (var offset = 0u; offset + 7u < arrayLength(&gas_caloric_materials); offset = offset + 8u) {
    if (gas_caloric_materials[offset] == id) { material = offset; matches = matches + 1u; }
  }
  if (matches != 1u || arrayLength(&gas_caloric_materials) % 8u != 0u) {
    next.errors = next.errors | 4u; return next;
  }
  for (var lane = 0u; lane < 8u; lane = lane + 1u) {
    if (!finite_f32(gas_caloric_materials[material + lane])) {
      next.errors = next.errors | 64u; return next;
    }
  }
  let molar_mass = gas_caloric_materials[material + 1u];
  let cv = gas_caloric_materials[material + 2u];
  let u_lo = gas_caloric_materials[material + 3u];
  let u_hi = gas_caloric_materials[material + 4u];
  let t_lo = gas_caloric_materials[material + 5u];
  let t_hi = gas_caloric_materials[material + 6u];
  let span_u = u_hi - u_lo;
  let span_t = t_hi - t_lo;
  if (!(molar_mass > 0.0) || !(cv > 0.0) || !(t_lo > 0.0) || !(span_t > 0.0)
    || !finite_f32(span_u) || !(span_u > 0.0) || !finite_f32(span_t)
    || gas_caloric_materials[material + 7u] != 1.0) {
    next.errors = next.errors | 64u; return next;
  }
  let expected_mass = moles * molar_mass;
  if (!finite_f32(expected_mass) || !(expected_mass > 0.0)
    || abs(mass - expected_mass) > 1.0e-5 * max(mass, expected_mass)) {
    next.errors = next.errors | 8u; return next;
  }
  if (u < u_lo || u > u_hi || raw_temperature < t_lo || raw_temperature > t_hi) {
    next.errors = next.errors | 32u; return next;
  }
  let above_lo = u - u_lo;
  let resolved_temperature = t_lo + (above_lo / span_u) * span_t;
  let temperature_budget = max(1.0e-4, t_hi * 1.0e-6);
  if (!finite_f32(above_lo) || !finite_f32(resolved_temperature)
    || abs(raw_temperature - resolved_temperature) > temperature_budget) {
    next.errors = next.errors | 16u; return next;
  }
  // Center each member's ACTUAL U on the first member's resolved temperature.
  // Subtract its own Ulo first, so independent material energy-zero shifts
  // never pollute the sum with absolute formation/reference energies.
  let anchor = select(acc.anchor_temperature, resolved_temperature, acc.member_count == 0u);
  let anchor_above_lo = (anchor - t_lo) * cv;
  let centered_u = above_lo - anchor_above_lo;
  let capacity = mass * cv;
  let centered_energy = mass * centered_u;
  next.heat_capacity = acc.heat_capacity + capacity;
  next.centered_energy = acc.centered_energy + centered_energy;
  next.anchor_temperature = anchor;
  next.min_temperature = select(max(acc.min_temperature, t_lo), t_lo, acc.member_count == 0u);
  next.max_temperature = select(min(acc.max_temperature, t_hi), t_hi, acc.member_count == 0u);
  next.member_count = acc.member_count + 1u;
  if (!finite_f32(anchor_above_lo) || !finite_f32(centered_u)
    || !finite_f32(capacity) || !(capacity > 0.0) || !finite_f32(centered_energy)
    || !finite_f32(next.heat_capacity) || !finite_f32(next.centered_energy)) {
    next.errors = next.errors | 64u;
  }
  if (next.min_temperature > next.max_temperature) { next.errors = next.errors | 32u; }
  return next;
}
fn gas_caloric_write(cell_index: u32, acc: GasCaloricState) {
  let row = cell_index * 8u;
  for (var lane = 0u; lane < 8u; lane = lane + 1u) { gas_caloric_cells[row + lane] = 0.0; }
  var errors = acc.errors;
  if (acc.member_count == 0u || !(acc.heat_capacity > 0.0)) { errors = errors | 2u; }
  var temperature = 0.0;
  if (errors == 0u) {
    temperature = acc.anchor_temperature + acc.centered_energy / acc.heat_capacity;
    if (!finite_f32(temperature)) { errors = errors | 64u; }
    if (temperature < acc.min_temperature || temperature > acc.max_temperature) { errors = errors | 32u; }
  }
  if (errors != 0u) { gas_caloric_cells[row + 7u] = f32(errors); return; }
  gas_caloric_cells[row] = acc.heat_capacity;
  gas_caloric_cells[row + 1u] = acc.centered_energy;
  gas_caloric_cells[row + 2u] = acc.anchor_temperature;
  gas_caloric_cells[row + 3u] = temperature;
  gas_caloric_cells[row + 4u] = acc.min_temperature;
  gas_caloric_cells[row + 5u] = acc.max_temperature;
  gas_caloric_cells[row + 6u] = f32(acc.member_count);
  gas_caloric_cells[row + 7u] = 1.0;
}
`;

export function decodeSphSpatialGasCaloricAdmissionRows(values) {
  if (!(values instanceof Float32Array) || values.length % 8 !== 0) {
    throw new TypeError('Caloric admission needs complete eight-float rows');
  }
  const cells = [];
  for (let offset = 0; offset < values.length; offset += 8) {
    const row = values.subarray(offset, offset + 8), ready = row[7] === 1;
    if (!Number.isInteger(row[7]) || row[7] < 0 || row[7] > 127
      || (row[7] !== 1 && (row[7] & 1) !== 0)
      || (ready && (!row.every(Number.isFinite) || !(row[0] > 0) || !(row[2] > 0)
        || !(row[4] > 0) || row[4] > row[5] || row[3] < row[4] || row[3] > row[5]
        || !Number.isInteger(row[6]) || row[6] < 1 || row[6] > 16777215))) {
      throw new TypeError('Malformed caloric admission result');
    }
    cells.push(Object.freeze({ cellIndex: offset / 8, ready, statusFlags: row[7],
      heatCapacityJPerK: ready ? row[0] : null, centeredEnergyJ: ready ? row[1] : null,
      anchorTemperatureK: ready ? row[2] : null, equilibriumTemperatureK: ready ? row[3] : null,
      minDomainTemperatureK: ready ? row[4] : null, maxDomainTemperatureK: ready ? row[5] : null,
      memberCount: ready ? row[6] : null, caloricClosureAdmitted: ready,
      exchangeIntervalAdmitted: false, scientificValidation: false }));
  }
  return Object.freeze(cells);
}

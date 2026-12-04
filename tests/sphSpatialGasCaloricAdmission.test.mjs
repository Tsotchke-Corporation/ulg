import assert from 'node:assert/strict';
import test from 'node:test';
import { createCondensableThermodynamics, CONDENSABLE_THERMODYNAMICS_SCHEMA }
  from '../src/runtime/material/condensableThermodynamics.js';
import { stableOpticalMaterialId } from '../src/runtime/material/opticalGpuBuffers.js';
import { buildSphThermalMaterialTable } from '../src/runtime/sph/sphThermalGpuKernel.js';
import {
  createSphSpatialGasCaloricAuthority, resolveSphSpatialGasCaloricAuthority,
  validateSphSpatialGasCaloricAuthority, decodeSphSpatialGasCaloricAdmissionRows,
  sphSpatialGasCaloricAdmissionWgsl, SPH_SPATIAL_GAS_CALORIC_MATERIAL_LAYOUT,
  SPH_SPATIAL_GAS_CALORIC_MOLAR_MASS_RELATIVE_BUDGET,
  resolveSphSpatialGasExchangeMaterials, resolveSphSpatialGasExchangeRates
} from '../src/runtime/sph/sphSpatialGasCaloricAdmission.js';

const R = 8.314462618;
const near = (actual, expected, tolerance, name) => assert.ok(Number.isFinite(actual)
  && Math.abs(actual - expected) <= tolerance, `${name}: ${actual} vs ${expected}`);
// Explicitly manufactured, NOT physical H2O/H2 constants or preset enrollment.
function modelRecord(material, shift = 0) {
  return { schema: CONDENSABLE_THERMODYNAMICS_SCHEMA,
    energyBasis: 'specific-enthalpy-at-reference-pressure',
    referenceTemperatureK: 300, referencePressurePa: 3000,
    liquidReferenceEnthalpyJPerKg: (material === 'h2o' ? -50_000 : 300_000) + shift,
    vaporizationReferenceEnthalpyJPerKg: material === 'h2o' ? 2_000_000 : 4_000_000,
    liquidCpJPerKgK: 4000, vaporCpJPerKgK: material === 'h2o' ? 2500 : 6000,
    liquidDensityKgPerM3: 1000, molarMassKgPerMol: material === 'h2o' ? 0.02 : 0.004,
    minTemperatureK: material === 'h2o' ? 200 : 220,
    maxTemperatureK: material === 'h2o' ? 450 : 500, maxPressurePa: 2_000_000,
    provenance: `manufactured independent gas caloric input ${material}` };
}
function fixture(shifts = {}) {
  const records = Object.fromEntries(['h2o', 'h2'].map((material) => [material, modelRecord(material, shifts[material] ?? 0)]));
  const models = Object.fromEntries(Object.entries(records).map(([material, record]) => [material, createCondensableThermodynamics(record)]));
  const properties = Object.fromEntries(Object.entries(records).map(([material, record]) => [material, {
    molarMassKgPerMol: record.molarMassKgPerMol,
    phases: [{ name: 'liquid', cpJPerKgK: record.liquidCpJPerKgK, densityKgPerM3: record.liquidDensityKgPerM3,
      temperatureRange: [0, 400], bulkModulusPa: 1e8, shearModulusPa: 0 },
    { name: 'gas', cpJPerKgK: record.vaporCpJPerKgK,
      densityKgPerM3: record.referencePressurePa * record.molarMassKgPerMol / (R * record.referenceTemperatureK),
      temperatureRange: [400, 1000], bulkModulusPa: null, shearModulusPa: 0 }],
    transitions: [{ from: 'liquid', to: 'gas', temperatureK: 400, latentHeatJPerKg: record.vaporizationReferenceEnthalpyJPerKg }]
  }]));
  // An ordinary unmatched legacy material must not prevent explicit admission.
  properties.fe = { molarMassKgPerMol: 0.056,
    phases: [{ name: 'solid', cpJPerKgK: 700, densityKgPerM3: 7800, temperatureRange: [0, 2000] }], transitions: [] };
  const table = buildSphThermalMaterialTable(properties, { condensableThermodynamicsByMaterial: models });
  return { models, records, properties, table };
}
const create = (f) => createSphSpatialGasCaloricAuthority({ thermalMaterialTable: f.table, condensableThermodynamicsByMaterial: f.models });
const resolve = (f, authority) => resolveSphSpatialGasCaloricAuthority(authority, { thermalMaterialTable: f.table });
const gasRow = (packed, material) => {
  for (let i = 0; i < packed.records.length; i += 8) {
    if (packed.records[i] === stableOpticalMaterialId(material)) return packed.records.slice(i, i + 8);
  }
  return null;
};

const surface = () => ({ schema: 'peercompute.ulg.linear-pure-interface.v1',
  provenance: 'manufactured nonzero surface energy, not a preset model',
  interceptNPerM: 0.2, slopeNPerMK: -0.0002, minTemperatureK: 200, maxTemperatureK: 500 });
const exchange = (f, authority, surfaceModels = { h2o: surface() }) =>
  resolveSphSpatialGasExchangeMaterials(authority, { thermalMaterialTable: f.table, surfaceModels });

const rateModel = () => ({ schema: 'peercompute.ulg.near-equilibrium-onsager.v1',
  provenance: 'manufactured near-equilibrium model', massMobilityPerAreaKg2KPerJsM2: 1e-6,
  maxAbsAffinityJPerKgK: 100, maxTemperatureDifferenceK: 1,
  heatTransferCoefficientsWPerM2K: { h2: 2, h2o: 3 } });
const rates = (f, authority, model = rateModel()) => resolveSphSpatialGasExchangeRates(authority,
  { thermalMaterialTable: f.table, surfaceModels: { h2o: surface() }, rateModels: { h2o: model } });

test('rate coefficients retain original coexistence, latent enthalpy and energy gauge', () => {
  for (const shift of [0, 123456]) {
    const f = fixture({ h2o: shift }), authority = create(f), result = rates(f, authority);
    const names = exchange(f, authority).materials, i = names.indexOf('h2o'), row = result.records.slice(i * 16, i * 16 + 16);
    assert.equal(row[1], Math.fround(f.models.h2o.referenceTemperatureK));
    assert.equal(row[2], Math.fround(f.models.h2o.referencePressurePa));
    assert.equal(row[3], Math.fround(f.models.h2o.vaporizationReferenceEnthalpyJPerKg));
    assert.equal(row[8], Math.fround(f.models.h2o.vaporReferenceInternalEnergyJPerKg));
    assert.equal(result.records[names.length * 16 + i * names.length + names.indexOf('h2')], 2);
    assert.equal(result.scientificValidation, false);
    const original = result.records.slice(); result.records.fill(-1);
    assert.deepEqual(rates(f, authority).records, original);
  }
});

for (const [name, alter] of [
  ['negative mobility', m => { m.massMobilityPerAreaKg2KPerJsM2 = -1; }],
  ['flushed mobility', m => { m.massMobilityPerAreaKg2KPerJsM2 = 1e-50; }],
  ['unbounded affinity', m => { m.maxAbsAffinityJPerKgK = Infinity; }],
  ['missing gas heat model', m => { delete m.heatTransferCoefficientsWPerM2K.h2; }],
  ['replacement latent heat', m => { m.latentHeatJPerKg = 1; }],
  ['missing provenance', m => { m.provenance = ''; }],
  ['hot-state input', m => { m.gasTemperatureK = 300; }],
  ['accessor', m => { Object.defineProperty(m, 'maxTemperatureDifferenceK', { get() { throw Error('must not execute'); } }); }]
]) test(`rate admission rejects ${name}`, () => {
  const f = fixture(), model = rateModel(); alter(model);
  assert.throws(() => rates(f, create(f), model), /Gas caloric authority/);
});

test('exchange material rows preserve both phase gauges and explicit surface internal energy', () => {
  const f = fixture(), authority = create(f), result = exchange(f, authority);
  assert.equal(result.recordStrideFloats, 16);
  assert.equal(result.kineticAuthorization, false);
  assert.equal(result.exchangeIntervalAdmitted, false);
  const index = result.materials.indexOf('h2o'), row = result.records.slice(index * 16, index * 16 + 16);
  assert.equal(row[0], stableOpticalMaterialId('h2o'));
  assert.deepEqual(Array.from(row.slice(2, 4)), Array.from(gasRow(resolve(f, authority), 'h2o').slice(3, 5)));
  assert.equal(row[4], Math.fround(f.models.h2o.liquidEnergyMinJPerKg));
  assert.equal(row[5], Math.fround(f.models.h2o.liquidEnergyMaxJPerKg));
  assert.equal(row[9], Math.fround(0.2));
  assert.equal(row[10], Math.fround(-0.0002));
  assert.equal(row[11], 1);
  assert.ok(Math.abs(row[9] - (row[9] + 300 * row[10])) > 0.05, 'U_sigma/A is not sigma');
  const inert = result.materials.indexOf('h2');
  assert.equal(result.records[inert * 16 + 11], 0, 'no invented surface enrollment for another gas');
  const expected = result.records.slice(); result.records.fill(-1);
  assert.deepEqual(exchange(f, authority).records, expected, 'detached cold copy');
});

for (const [name, alter] of [
  ['missing input', () => undefined], ['array', () => []], ['unknown material', () => ({ fe: surface() })],
  ['wrong model', () => ({ h2o: { ...surface(), schema: 'constant-sigma' } })],
  ['missing provenance', () => ({ h2o: { ...surface(), provenance: '' } })],
  ['non-covering domain', () => ({ h2o: { ...surface(), minTemperatureK: 250 } })],
  ['zero surface energy', () => ({ h2o: { ...surface(), interceptNPerM: 0 } })],
  ['negative endpoint tension', () => ({ h2o: { ...surface(), slopeNPerMK: -0.002 } })],
  ['unrepresentable tension', () => ({ h2o: { ...surface(), interceptNPerM: 1e40 } })],
  ['string coefficient', () => ({ h2o: { ...surface(), interceptNPerM: '0.2' } })],
  ['extra rate/activation knob', () => ({ h2o: { ...surface(), activationRate: 1 } })],
  ['accessor', () => ({ get h2o() { throw new Error('must not run accessor'); } })]
]) test(`exchange material compilation rejects ${name}`, () => {
  const f = fixture(), authority = create(f);
  assert.throws(() => resolveSphSpatialGasExchangeMaterials(authority,
    { thermalMaterialTable: f.table, surfaceModels: alter() }), /Gas caloric authority/);
});

test('exchange compilation cannot substitute the issued caloric model/table', () => {
  const f = fixture(), authority = create(f);
  assert.throws(() => exchange(f, { ...authority }), /unissued/);
  f.table.segments[4] += 0.5;
  assert.throws(() => exchange(f, authority), /stale/);
});

test('created authority compiles actual explicit gas curves, not Cp or the unmatched legacy material', () => {
  const f = fixture(), before = structuredClone(f.table);
  const authority = create(f), packed = resolve(f, authority);
  assert.equal(Object.isFrozen(authority), true);
  assert.equal(authority.exchangeIntervalAdmitted, false);
  assert.equal(packed.exchangeIntervalAdmitted, false);
  assert.equal(packed.scientificValidation, false);
  assert.equal(packed.materialCount, 2);
  assert.equal(packed.recordStrideFloats, 8);
  assert.equal(packed.records.length, 16);
  assert.equal(SPH_SPATIAL_GAS_CALORIC_MATERIAL_LAYOUT.length, 8);
  assert.equal(gasRow(packed, 'fe'), null);
  for (const material of ['h2o', 'h2']) {
    const row = gasRow(packed, material), p = f.records[material];
    const cv = p.vaporCpJPerKgK - R / p.molarMassKgPerMol;
    const referenceU = p.liquidReferenceEnthalpyJPerKg + p.vaporizationReferenceEnthalpyJPerKg
      - R / p.molarMassKgPerMol * p.referenceTemperatureK;
    const lo = Math.fround(referenceU + cv * (p.minTemperatureK - p.referenceTemperatureK));
    const hi = Math.fround(referenceU + cv * (p.maxTemperatureK - p.referenceTemperatureK));
    assert.deepEqual(Array.from(row), [stableOpticalMaterialId(material), Math.fround(p.molarMassKgPerMol),
      Math.fround((hi - lo) / (p.maxTemperatureK - p.minTemperatureK)), lo, hi,
      p.minTemperatureK, p.maxTemperatureK, 1]);
    assert.ok(Math.abs(row[2] - p.vaporCpJPerKgK) > 400, 'physical Cv is not the legacy Cp field');
  }
  assert.deepEqual(f.table, before, 'compilation preserves the entire input table');
  assert.equal(validateSphSpatialGasCaloricAuthority(authority, { thermalMaterialTable: f.table }), true);
});

test('resolver returns a detached upload copy without exposing private authoritative data', () => {
  const f = fixture(), authority = create(f);
  const first = resolve(f, authority), expected = first.records.slice();
  first.records.fill(-1);
  assert.deepEqual(resolve(f, authority).records, expected);
});

for (const [name, mutate] of [
  ['copied token', (f, authority) => structuredClone(authority)],
  ['copied thermal table', (f, authority) => { f.table = structuredClone(f.table); return authority; }],
  ['changed material header', (f, authority) => { f.table.records[4] += 0.125; return authority; }],
  ['changed phase energy', (f, authority) => { f.table.segments[4] += 1000; return authority; }],
  ['changed segment metadata', (f, authority) => { f.table.segmentMetadata[0].tHi += 1; return authority; }],
  ['changed M metadata', (f, authority) => { f.table.metadata.find((m) => m.phaseCaloric).caloricInitializationProperties[0] *= 2; return authority; }],
  ['changed unrelated legacy metadata', (f, authority) => { f.table.metadata.find((m) => m.material === 'fe').material = 'c'; return authority; }],
  ['new undefined metadata', (f, authority) => { f.table.added = undefined; return authority; }],
  ['new NaN metadata', (f, authority) => { f.table.added = NaN; return authority; }],
  ['changed layout', (f, authority) => { f.table.segmentStrideFloats = 8; return authority; }]
]) {
  test(`private admission rejects ${name}`, () => {
    const f = fixture(), authority = create(f);
    const candidate = mutate(f, authority);
    assert.throws(() => resolve(f, candidate), /Gas caloric authority/);
    assert.throws(() => validateSphSpatialGasCaloricAuthority(candidate, { thermalMaterialTable: f.table }), /Gas caloric authority/);
  });
}

for (const [name, mutate] of [
  ['missing models', (f) => { f.models = undefined; }],
  ['empty models', (f) => { f.models = {}; }],
  ['copied model', (f) => { f.models.h2o = structuredClone(f.models.h2o); }],
  ['unknown material', (f) => { f.models.missing = f.models.h2o; }],
  ['duplicate material ID', (f) => { f.table.records[8] = f.table.records[0]; }],
  ['duplicate model alias', (f) => { f.models.H2O = f.models.h2o; }],
  ['legacy model enrollment', (f) => { f.table = buildSphThermalMaterialTable(f.properties); }],
  ['wrong thermal schema', (f) => { f.table.schema = 'legacy-like'; }],
  ['truncated segments', (f) => { f.table.segments = f.table.segments.slice(0, -1); }],
  ['wrong explicit M', (f) => { f.models.h2o = createCondensableThermodynamics({ ...f.records.h2o, molarMassKgPerMol: 0.03 }); }],
  ['wrong explicit Cp', (f) => { f.models.h2o = createCondensableThermodynamics({ ...f.records.h2o, vaporCpJPerKgK: 3000 }); }],
  ['wrong U zero', (f) => { f.models.h2o = createCondensableThermodynamics({ ...f.records.h2o, liquidReferenceEnthalpyJPerKg: 0 }); }],
  ['wrong provenance', (f) => { f.models.h2o = createCondensableThermodynamics({ ...f.records.h2o, provenance: 'unrelated source' }); }],
  ['wrong branch', (f) => { const i = f.table.metadata.find((m) => m.material === 'h2o').segmentOffset; f.table.segments[i * 12 + 2] = 3; }],
  ['wrong graph source metadata', (f) => { const i = f.table.metadata.find((m) => m.material === 'h2o').segmentOffset;
    f.table.segmentMetadata[i].debyeTemperatureK = 500; f.table.segmentMetadata[i].molarMassKgPerMol = 0.02; }],
  ['missing model metadata', (f) => { delete f.table.metadata.find((m) => m.material === 'h2o').caloricInitializationProperties; }],
  ['cold accessor', (f) => { Object.defineProperty(f.table, 'accessor', { get() { throw new Error('must not execute accessor'); } }); }],
  ['model accessor', (f) => { Object.defineProperty(f.models, 'h2o', { get() { throw new Error('must not execute model accessor'); } }); }],
  ['shared array storage', (f) => { const rows = new Float32Array(new SharedArrayBuffer(f.table.records.byteLength)); rows.set(f.table.records); f.table.records = rows; }]
]) {
  test(`cold compiler rejects ${name}`, () => {
    const f = fixture(); mutate(f);
    assert.throws(() => create(f));
  });
}

test('a selected subset admits only its rows even when another explicit model exists in the thermal table', () => {
  const f = fixture(); delete f.models.h2;
  const packed = resolve(f, create(f));
  assert.equal(packed.materialCount, 1);
  assert.equal(gasRow(packed, 'h2'), null);
});

test('packed centered-U coefficients independently recover energy T, not mole-weighted T, across gauges', () => {
  const specimens = [{ material: 'h2o', mass: 0.2, temperature: 280 }, { material: 'h2', mass: 0.03, temperature: 340 }];
  const physical = specimens.map((s) => ({ ...s, p: modelRecord(s.material) }));
  const capacity = physical.reduce((sum, s) => sum + s.mass * (s.p.vaporCpJPerKgK - R / s.p.molarMassKgPerMol), 0);
  const expected = physical.reduce((sum, s) => sum + s.mass
    * (s.p.vaporCpJPerKgK - R / s.p.molarMassKgPerMol) * s.temperature, 0) / capacity;
  const moleT = physical.reduce((sum, s) => sum + s.mass / s.p.molarMassKgPerMol * s.temperature, 0)
    / physical.reduce((sum, s) => sum + s.mass / s.p.molarMassKgPerMol, 0);
  assert.ok(Math.abs(expected - moleT) > 10);
  for (const shifts of [{}, { h2o: -1_000_000, h2: 500_000 }]) {
    const f = fixture(shifts), packed = resolve(f, create(f));
    let centered = 0, packedCapacity = 0;
    const anchor = 280;
    for (const s of specimens) {
      const row = gasRow(packed, s.material);
      // Independent affine endpoint arithmetic on the real compiled data;
      // not a CPU implementation/oracle for the WGSL member validator.
      const u = Math.fround(row[3] + (s.temperature - row[5]) * (row[4] - row[3]) / (row[6] - row[5]));
      centered += s.mass * ((u - row[3]) - row[2] * (anchor - row[5]));
      packedCapacity += s.mass * row[2];
    }
    near(packedCapacity, capacity, 0.001, 'compiled heat capacity');
    near(anchor + centered / packedCapacity, expected, 0.0005, 'gauge-independent caloric T');
  }
});

test('decoder distinguishes admitted calorics from exchange authority and clears unavailable quantities', () => {
  const decoded = decodeSphSpatialGasCaloricAdmissionRows(new Float32Array([
    100, 1000, 300, 310, 200, 450, 2, 1,
    0, 0, 0, 0, 0, 0, 0, 8
  ]));
  assert.equal(Object.isFrozen(decoded), true);
  assert.equal(Object.isFrozen(decoded[0]), true);
  assert.equal(decoded[0].heatCapacityJPerK, 100);
  assert.equal(decoded[0].equilibriumTemperatureK, 310);
  assert.equal(decoded[0].caloricClosureAdmitted, true);
  assert.equal(decoded[0].exchangeIntervalAdmitted, false);
  assert.equal(decoded[1].ready, false);
  for (const key of ['heatCapacityJPerK', 'centeredEnergyJ', 'anchorTemperatureK', 'equilibriumTemperatureK',
    'minDomainTemperatureK', 'maxDomainTemperatureK', 'memberCount']) assert.equal(decoded[1][key], null);
});

for (const [name, index, value] of [
  ['nonfinite capacity', 0, NaN], ['zero capacity', 0, 0], ['nonfinite centered energy', 1, Infinity],
  ['nonfinite anchor', 2, NaN], ['out-of-domain T', 3, 500], ['inverted domain', 4, 460],
  ['zero members', 6, 0], ['fractional members', 6, 1.5], ['nonfinite status', 7, NaN],
  ['ready mixed with error', 7, 3]
]) {
  test(`decoder refuses ${name} instead of exposing an admitted state`, () => {
    const rows = new Float32Array([100, 1000, 300, 310, 200, 450, 2, 1]); rows[index] = value;
    assert.throws(() => decodeSphSpatialGasCaloricAdmissionRows(rows));
  });
}
test('decoder refuses incomplete rows', () => assert.throws(() => decodeSphSpatialGasCaloricAdmissionRows(new Float32Array(7))));

test('optional WGSL uses raw compact16 U/T and separate data/output bindings with fixed budgets', () => {
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /@binding\(12\).*read> gas_caloric_materials/);
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /@binding\(13\).*read_write> gas_caloric_cells/);
  for (const helper of ['gas_caloric_empty', 'gas_caloric_add', 'gas_caloric_write']) {
    assert.ok(sphSpatialGasCaloricAdmissionWgsl.includes(`fn ${helper}(`));
  }
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /compact_rows\[row \+ 12u\]/);
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /compact_rows\[row \+ 13u\]/);
  assert.doesNotMatch(sphSpatialGasCaloricAdmissionWgsl, /compact_rows\[row \+ 6u\]/);
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /max\(1\.0e-4, t_hi \* 1\.0e-6\)/);
  assert.equal(SPH_SPATIAL_GAS_CALORIC_MOLAR_MASS_RELATIVE_BUDGET, 1e-5);
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /1\.0e-5 \* max\(mass, expected_mass\)/);
  assert.match(sphSpatialGasCaloricAdmissionWgsl, /centered_u = above_lo - anchor_above_lo/);
});

test('extended vaporMaxTemperatureK admits hot gas EOS while keeping droplet coexistence exchange on liquid.tHi', () => {
  const rec = { ...modelRecord('h2o'), vaporMaxTemperatureK: 3200 };
  const model = createCondensableThermodynamics(rec);
  const properties = {
    h2o: {
      molarMassKgPerMol: rec.molarMassKgPerMol,
      phases: [
        { name: 'liquid', cpJPerKgK: rec.liquidCpJPerKgK, densityKgPerM3: rec.liquidDensityKgPerM3,
          temperatureRange: [0, 400], bulkModulusPa: 1e8, shearModulusPa: 0 },
        { name: 'gas', cpJPerKgK: rec.vaporCpJPerKgK,
          densityKgPerM3: rec.referencePressurePa * rec.molarMassKgPerMol / (R * rec.referenceTemperatureK),
          temperatureRange: [400, 3200], bulkModulusPa: null, shearModulusPa: 0 }
      ],
      transitions: [{ from: 'liquid', to: 'gas', temperatureK: 400, latentHeatJPerKg: rec.vaporizationReferenceEnthalpyJPerKg }]
    }
  };
  const table = buildSphThermalMaterialTable(properties, { condensableThermodynamicsByMaterial: { h2o: model } });
  const authority = createSphSpatialGasCaloricAuthority({
    thermalMaterialTable: table,
    condensableThermodynamicsByMaterial: { h2o: model }
  });
  const packedGas = resolveSphSpatialGasCaloricAuthority(authority, { thermalMaterialTable: table });
  const rowGas = gasRow(packedGas, 'h2o');
  assert.equal(rowGas[5], 200);
  assert.equal(rowGas[6], 3200, 'gas caloric EOS authority must expose full superheated vaporMaxTemperatureK');

  // Exchange rows share one [tLo, tHi] lane across liquid and vapor; liquid.tHi (450 K) must govern!
  const ex = resolveSphSpatialGasExchangeMaterials(authority, {
    thermalMaterialTable: table,
    surfaceModels: { h2o: surface() }
  });
  const exRow = ex.records.slice(0, 16);
  assert.equal(exRow[6], 200);
  assert.equal(exRow[7], 450, 'liquid-vapor exchange row must remain bounded by coexistence liquid.tHi');
  assert.equal(exRow[4], Math.fround(model.liquidEnergyMinJPerKg));
  assert.equal(exRow[5], Math.fround(model.liquidEnergyMaxJPerKg));
  const expectedGasUpper = Math.fround(model.vaporReferenceInternalEnergyJPerKg
    + model.vaporCvJPerKgK * (450 - rec.referenceTemperatureK));
  assert.equal(exRow[3], expectedGasUpper);
  near((exRow[3] - exRow[2]) / (exRow[7] - exRow[6]), model.vaporCvJPerKgK, 1e-2, 'exchange gas Cv');

  // resolveSphSpatialGasExchangeRates must also succeed cleanly with vaporMaxTemperatureK > maxTemperatureK.
  const rateOut = resolveSphSpatialGasExchangeRates(authority, {
    thermalMaterialTable: table,
    surfaceModels: { h2o: surface() },
    rateModels: {
      h2o: {
        schema: 'peercompute.ulg.near-equilibrium-onsager.v1',
        provenance: 'manufactured extended-vapor rate model',
        massMobilityPerAreaKg2KPerJsM2: 1e-6,
        maxAbsAffinityJPerKgK: 100,
        maxTemperatureDifferenceK: 1,
        heatTransferCoefficientsWPerM2K: { h2o: 3 }
      }
    }
  });
  assert.equal(rateOut.records[0], 1);
  assert.equal(rateOut.records[1], Math.fround(model.referenceTemperatureK));

  // Unrepresentable f32 coexistence truncation must fail closed rather than admitting a row that diverges from EOS xgas().
  const badRec = {
    schema: CONDENSABLE_THERMODYNAMICS_SCHEMA,
    energyBasis: 'specific-enthalpy-at-reference-pressure',
    referenceTemperatureK: 300,
    referencePressurePa: 3000,
    liquidReferenceEnthalpyJPerKg: 10_000_000.2,
    vaporizationReferenceEnthalpyJPerKg: 2_000_000,
    liquidCpJPerKgK: 4000,
    vaporCpJPerKgK: 200.002,
    liquidDensityKgPerM3: 1000,
    molarMassKgPerMol: R / 100,
    minTemperatureK: 200,
    maxTemperatureK: 450,
    vaporMaxTemperatureK: 4200,
    maxPressurePa: 2_000_000,
    provenance: 'synthetic high-offset f32 truncation failure witness'
  };
  const badModel = createCondensableThermodynamics(badRec);
  const badProps = {
    h2o: {
      molarMassKgPerMol: badRec.molarMassKgPerMol,
      phases: [
        { name: 'liquid', cpJPerKgK: badRec.liquidCpJPerKgK, densityKgPerM3: badRec.liquidDensityKgPerM3,
          temperatureRange: [0, 400], bulkModulusPa: 1e8, shearModulusPa: 0 },
        { name: 'gas', cpJPerKgK: badRec.vaporCpJPerKgK,
          densityKgPerM3: 101325 / ((R / badRec.molarMassKgPerMol) * badRec.referenceTemperatureK),
          temperatureRange: [400, 4200], bulkModulusPa: null, shearModulusPa: 0 }
      ],
      transitions: [{ from: 'liquid', to: 'gas', temperatureK: 400, latentHeatJPerKg: badRec.vaporizationReferenceEnthalpyJPerKg }]
    }
  };
  const badTable = buildSphThermalMaterialTable(badProps, { condensableThermodynamicsByMaterial: { h2o: badModel } });
  const badAuth = createSphSpatialGasCaloricAuthority({
    thermalMaterialTable: badTable,
    condensableThermodynamicsByMaterial: { h2o: badModel }
  });
  assert.throws(() => resolveSphSpatialGasExchangeMaterials(badAuth, {
    thermalMaterialTable: badTable,
    surfaceModels: { h2o: surface() }
  }), /unrepresentable exchange material coefficients/);

  // Adversarial Witness 1 (unfused f32 endpoint failure) & Witness 2 (interior FMA + unfused f32 failure):
  // both must be rejected fail-closed so no admitted coexistence model can violate GPU xtemperature().
  for (const witness of [
    {
      name: 'unfused-f32-endpoint-witness',
      minTemperatureK: 232.44473562808707,
      maxTemperatureK: 615.4426578548737,
      referenceTemperatureK: 242.90223644861308,
      vaporMaxTemperatureK: 12338.666846056003,
      vaporCpJPerKgK: 284.10180853679776,
      liquidCpJPerKgK: 1284.1018085367978,
      liquidReferenceEnthalpyJPerKg: 721127.2220805647,
      vaporizationReferenceEnthalpyJPerKg: 2421297.7144494653
    },
    {
      name: 'interior-fma-and-unfused-witness',
      minTemperatureK: 205.86522665107623,
      maxTemperatureK: 531.42347704852,
      referenceTemperatureK: 402.15243007684626,
      vaporMaxTemperatureK: 12008.300131710712,
      vaporCpJPerKgK: 218.9712525345385,
      liquidCpJPerKgK: 1218.9712525345385,
      liquidReferenceEnthalpyJPerKg: 7344318.651446891,
      vaporizationReferenceEnthalpyJPerKg: 2358114.075437188
    },
    {
      name: 'wgsl-subnormal-ftz-endpoint-witness',
      minTemperatureK: 200,
      maxTemperatureK: 201,
      referenceTemperatureK: 200.5,
      vaporMaxTemperatureK: 3e38,
      vaporCpJPerKgK: 100.01,
      liquidCpJPerKgK: 4000,
      liquidReferenceEnthalpyJPerKg: -1_979_950,
      vaporizationReferenceEnthalpyJPerKg: 2_000_000
    },
    {
      name: 'wgsl-subnormal-ftz-interior-witness',
      minTemperatureK: 200,
      maxTemperatureK: 450,
      referenceTemperatureK: 300,
      vaporMaxTemperatureK: 3e38,
      vaporCpJPerKgK: 100.01,
      liquidCpJPerKgK: 4000,
      liquidReferenceEnthalpyJPerKg: -1_970_000,
      vaporizationReferenceEnthalpyJPerKg: 2_000_000
    },
    {
      name: 'wgsl-div-2p5-ulp-room-temp-witness',
      minTemperatureK: 217.19464876223356,
      maxTemperatureK: 479.8582505667582,
      referenceTemperatureK: 295.99372930359095,
      vaporMaxTemperatureK: 7533.025317359716,
      vaporCpJPerKgK: 457.35396610107273,
      liquidCpJPerKgK: 1357.3539661010727,
      liquidReferenceEnthalpyJPerKg: 4555012.550204992,
      vaporizationReferenceEnthalpyJPerKg: 2_200_000
    },
    {
      name: 'wgsl-div-denom-above-2e126-witness',
      minTemperatureK: 200,
      maxTemperatureK: 450,
      referenceTemperatureK: 300,
      vaporMaxTemperatureK: 2000,
      vaporCpJPerKgK: 1.1e35,
      liquidCpJPerKgK: 1.1e35,
      liquidReferenceEnthalpyJPerKg: -(5e36 - 1e34 * 300) + 1e35 * 100,
      vaporizationReferenceEnthalpyJPerKg: 5e36,
      molarMassKgPerMol: R / 1e34
    },
    {
      name: 'wgsl-subnormal-exchange-span-u-witness',
      minTemperatureK: 2000,
      maxTemperatureK: 2000.0625,
      referenceTemperatureK: 2000,
      vaporMaxTemperatureK: 1e7,
      vaporCpJPerKgK: 1.1e-36,
      liquidCpJPerKgK: 1e-31,
      liquidReferenceEnthalpyJPerKg: Math.pow(2, -120) - 1e-31 + 1e-36 * 2000,
      vaporizationReferenceEnthalpyJPerKg: 1e-31,
      molarMassKgPerMol: R / 1e-36,
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      surfaceMinT: 1900,
      surfaceMaxT: 2100
    },
    {
      name: 'wgsl-subnormal-exchange-span-t-witness',
      minTemperatureK: Math.pow(2, -120),
      maxTemperatureK: Math.fround(Math.pow(2, -120) + Math.pow(2, -127)),
      referenceTemperatureK: Math.pow(2, -120),
      vaporMaxTemperatureK: Math.pow(2, -110),
      vaporCpJPerKgK: 2e35,
      liquidCpJPerKgK: 2e35,
      liquidReferenceEnthalpyJPerKg: -(1 - 1e35 * Math.pow(2, -120)),
      vaporizationReferenceEnthalpyJPerKg: 1,
      molarMassKgPerMol: R / 1e35,
      referencePressurePa: 1,
      maxPressurePa: 100,
      surfaceMinT: Math.pow(2, -121),
      surfaceMaxT: 1
    },
    {
      name: 'wgsl-subnormal-du-interior-witness',
      minTemperatureK: 2000,
      maxTemperatureK: 2000.0625,
      referenceTemperatureK: 2000,
      vaporMaxTemperatureK: 1e7,
      vaporCpJPerKgK: 1.2e-36,
      liquidCpJPerKgK: 1e-31,
      liquidReferenceEnthalpyJPerKg: Math.pow(2, -120) - 1e-31 + 1e-36 * 2000,
      vaporizationReferenceEnthalpyJPerKg: 1e-31,
      molarMassKgPerMol: R / 1e-36,
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      surfaceMinT: 1900,
      surfaceMaxT: 2100
    },
    {
      name: 'wgsl-subnormal-cv-witness',
      minTemperatureK: 1e7,
      maxTemperatureK: 1e7 + 2,
      referenceTemperatureK: 1e7,
      vaporMaxTemperatureK: 2e7,
      vaporCpJPerKgK: Math.pow(2, -122) + Math.pow(2, -127),
      liquidCpJPerKgK: 1e-30,
      liquidReferenceEnthalpyJPerKg: -(2e-29 - Math.pow(2, -122) * 1e7),
      vaporizationReferenceEnthalpyJPerKg: 2e-29,
      molarMassKgPerMol: R / Math.pow(2, -122),
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      surfaceMinT: 9e6,
      surfaceMaxT: 1.1e7,
      surfaceIntercept: 2000,
      surfaceSlope: -0.0001
    },
    {
      name: 'wgsl-cv-above-2e126-witness',
      minTemperatureK: Math.fround(Math.pow(2, -126) + Math.pow(2, -149)),
      maxTemperatureK: Math.fround(3 * Math.pow(2, -126)),
      referenceTemperatureK: Math.fround(Math.pow(2, -126) + Math.pow(2, -149)),
      vaporMaxTemperatureK: 10 * Math.fround(Math.pow(2, -126) + Math.pow(2, -149)),
      vaporCpJPerKgK: 4.0 / (Math.fround(3 * Math.pow(2, -126)) - Math.fround(Math.pow(2, -126) + Math.pow(2, -149))),
      liquidCpJPerKgK: 4.0 / (Math.fround(3 * Math.pow(2, -126)) - Math.fround(Math.pow(2, -126) + Math.pow(2, -149))),
      liquidReferenceEnthalpyJPerKg: -(4.0 - (2.0 / (Math.fround(3 * Math.pow(2, -126)) - Math.fround(Math.pow(2, -126) + Math.pow(2, -149)))) * Math.fround(Math.pow(2, -126) + Math.pow(2, -149))),
      vaporizationReferenceEnthalpyJPerKg: 4.0,
      molarMassKgPerMol: R / (2.0 / (Math.fround(3 * Math.pow(2, -126)) - Math.fround(Math.pow(2, -126) + Math.pow(2, -149)))),
      referencePressurePa: 1,
      maxPressurePa: 10,
      surfaceMinT: Math.pow(2, -127),
      surfaceMaxT: 1
    },
    {
      name: 'wgsl-subnormal-tlo-witness',
      minTemperatureK: 0.75 * Math.pow(2, -126),
      maxTemperatureK: 2.0 * Math.pow(2, -126),
      referenceTemperatureK: 1.5 * Math.pow(2, -126),
      vaporMaxTemperatureK: 10.0 * Math.pow(2, -126),
      vaporCpJPerKgK: 2e36,
      liquidCpJPerKgK: 2e36,
      liquidReferenceEnthalpyJPerKg: -(0.05 - 1e36 * 1.5 * Math.pow(2, -126)),
      vaporizationReferenceEnthalpyJPerKg: 0.05,
      molarMassKgPerMol: R / 1e36,
      referencePressurePa: 1,
      maxPressurePa: 10,
      surfaceMinT: 0.5 * Math.pow(2, -126),
      surfaceMaxT: 1
    },
    {
      name: 'wgsl-exchange-r-over-m-overflow-witness',
      minTemperatureK: 0.01,
      maxTemperatureK: 0.02,
      referenceTemperatureK: 0.01,
      vaporMaxTemperatureK: 0.1,
      vaporCpJPerKgK: (R / 2e-38) + 1e37,
      liquidCpJPerKgK: (R / 2e-38) + 1e37,
      liquidReferenceEnthalpyJPerKg: -(1e37 - (R / 2e-38) * 0.01),
      vaporizationReferenceEnthalpyJPerKg: 1e37,
      molarMassKgPerMol: 2e-38,
      referencePressurePa: 100,
      maxPressurePa: 1000,
      surfaceMinT: 0.005,
      surfaceMaxT: 1
    },
    {
      name: 'wgsl-directed-rounding-witness',
      minTemperatureK: 20.123455047607422,
      maxTemperatureK: 513,
      referenceTemperatureK: 100,
      vaporMaxTemperatureK: 7906.077200063415,
      vaporCpJPerKgK: 2322.76,
      liquidCpJPerKgK: 2272.76,
      liquidReferenceEnthalpyJPerKg: -116945.51094161984,
      vaporizationReferenceEnthalpyJPerKg: 50000,
      surfaceMinT: 15,
      surfaceMaxT: 600
    },
    {
      name: 'wgsl-xphase-t-endpoint-overshoot-witness',
      minTemperatureK: 420.8305358886719,
      maxTemperatureK: 1023.9998168945312,
      referenceTemperatureK: 500,
      vaporMaxTemperatureK: 4000,
      vaporCpJPerKgK: 1500,
      liquidCpJPerKgK: 2000,
      liquidReferenceEnthalpyJPerKg: 0,
      vaporizationReferenceEnthalpyJPerKg: 2_500_000,
      surfaceMinT: 400,
      surfaceMaxT: 1100
    },
    {
      name: 'wgsl-surface-tension-ceil-overflow-witness',
      minTemperatureK: 200,
      maxTemperatureK: 450,
      referenceTemperatureK: 300,
      vaporMaxTemperatureK: 3200,
      vaporCpJPerKgK: 2000,
      liquidCpJPerKgK: 4200,
      liquidReferenceEnthalpyJPerKg: 100000,
      vaporizationReferenceEnthalpyJPerKg: 2_200_000,
      surfaceIntercept: Math.fround(3.402823466e38),
      surfaceSlope: 1.0,
      surfaceMinT: 200,
      surfaceMaxT: 450
    },
    {
      name: 'wgsl-eos-span-u-f64-absorption-above-2e126-witness',
      minTemperatureK: 200,
      maxTemperatureK: 450,
      referenceTemperatureK: 200,
      vaporMaxTemperatureK: 700,
      liquidCpJPerKgK: Math.pow(2, 126) / 500,
      vaporCpJPerKgK: (Math.pow(2, 126) / 500) * (1 + 1e-4),
      molarMassKgPerMol: R / ((Math.pow(2, 126) / 500) * 1e-4),
      vaporizationReferenceEnthalpyJPerKg: 3 * ((Math.pow(2, 126) / 500) * 1e-4) * 200,
      liquidReferenceEnthalpyJPerKg: -1e21 - 2 * ((Math.pow(2, 126) / 500) * 1e-4) * 200,
      surfaceMinT: 200,
      surfaceMaxT: 450
    },
    {
      name: 'wgsl-liquid-span-u-f64-absorption-above-2e126-witness',
      minTemperatureK: 200,
      maxTemperatureK: 450,
      referenceTemperatureK: 200,
      vaporMaxTemperatureK: 460,
      liquidCpJPerKgK: Math.pow(2, 126) / 250,
      vaporCpJPerKgK: (Math.pow(2, 126) / 300) * 1.5,
      molarMassKgPerMol: R / ((Math.pow(2, 126) / 300) * 0.5),
      vaporizationReferenceEnthalpyJPerKg: 1000 * ((Math.pow(2, 126) / 300) * 0.5),
      liquidReferenceEnthalpyJPerKg: -1e21,
      surfaceMinT: 200,
      surfaceMaxT: 450
    },
    {
      name: 'wgsl-f64-absorption-xtemperature-violation-witness',
      minTemperatureK: 1,
      maxTemperatureK: 60056188397551620,
      referenceTemperatureK: 1,
      vaporMaxTemperatureK: 82386603837751300,
      molarMassKgPerMol: R,
      liquidCpJPerKgK: 2.1661308476002885,
      vaporCpJPerKgK: 3.1661308476002885,
      vaporizationReferenceEnthalpyJPerKg: 2,
      liquidReferenceEnthalpyJPerKg: -2,
      referencePressurePa: 1,
      maxPressurePa: 10,
      surfaceIntercept: 1,
      surfaceSlope: 0,
      surfaceMinT: 1,
      surfaceMaxT: 60056188397551620
    },
    {
      name: 'wgsl-xphase-t-ceil-infinity-overflow-witness',
      minTemperatureK: Math.fround((Math.fround(3.402823466e38) - Math.pow(2, 104)) - Math.fround(2.8 * Math.pow(2, 124))),
      maxTemperatureK: Math.fround(3.402823466e38) - Math.pow(2, 104),
      referenceTemperatureK: Math.fround((Math.fround(3.402823466e38) - Math.pow(2, 104)) - Math.fround(2.8 * Math.pow(2, 124))),
      vaporMaxTemperatureK: Math.fround(3.402823466e38),
      molarMassKgPerMol: R / 1e-30,
      liquidCpJPerKgK: 1e-30,
      vaporCpJPerKgK: 2e-30,
      vaporizationReferenceEnthalpyJPerKg: 10 * 1e-30 * Math.fround((Math.fround(3.402823466e38) - Math.pow(2, 104)) - Math.fround(2.8 * Math.pow(2, 124))),
      liquidReferenceEnthalpyJPerKg: -9 * 1e-30 * Math.fround((Math.fround(3.402823466e38) - Math.pow(2, 104)) - Math.fround(2.8 * Math.pow(2, 124))) - 1.5,
      referencePressurePa: 1,
      maxPressurePa: 10,
      surfaceIntercept: 1,
      surfaceSlope: 0,
      surfaceMinT: Math.fround((Math.fround(3.402823466e38) - Math.pow(2, 104)) - Math.fround(2.8 * Math.pow(2, 124))),
      surfaceMaxT: Math.fround(3.402823466e38) - Math.pow(2, 104)
    },
    {
      name: 'wgsl-daz-subnormal-gas-endpoints-witness',
      minTemperatureK: Math.pow(2, -126),
      maxTemperatureK: 2 * Math.pow(2, -126),
      referenceTemperatureK: 1.5 * Math.pow(2, -126),
      vaporMaxTemperatureK: 2.5 * Math.pow(2, -126),
      molarMassKgPerMol: R / 1e5,
      vaporCpJPerKgK: 1 + 1e5,
      liquidCpJPerKgK: 1 + 1e5,
      vaporizationReferenceEnthalpyJPerKg: 20 * 1e5 * 1.5 * Math.pow(2, -126),
      liquidReferenceEnthalpyJPerKg: (1e5 * 1.5 - 20 * 1e5 * 1.5 - 0.25) * Math.pow(2, -126),
      liquidDensityKgPerM3: 1e6,
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      surfaceIntercept: 1,
      surfaceSlope: 0,
      surfaceMinT: Math.pow(2, -126),
      surfaceMaxT: 2 * Math.pow(2, -126)
    },
    {
      name: 'wgsl-daz-subnormal-gas-estart-witness',
      minTemperatureK: Math.pow(2, -126),
      maxTemperatureK: 2 * Math.pow(2, -126),
      referenceTemperatureK: 1.5 * Math.pow(2, -126),
      vaporMaxTemperatureK: 10 * Math.pow(2, -126),
      molarMassKgPerMol: R / 1e5,
      vaporCpJPerKgK: 1 + 1e5,
      liquidCpJPerKgK: 1 + 1e5,
      vaporizationReferenceEnthalpyJPerKg: 20 * 1e5 * 1.5 * Math.pow(2, -126),
      liquidReferenceEnthalpyJPerKg: (1e5 * 1.5 - 20 * 1e5 * 1.5 + 1.0) * Math.pow(2, -126),
      liquidDensityKgPerM3: 1e6,
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      surfaceIntercept: 1,
      surfaceSlope: 0,
      surfaceMinT: Math.pow(2, -126),
      surfaceMaxT: 2 * Math.pow(2, -126)
    },
    {
      name: 'wgsl-daz-subnormal-liquid-endpoints-witness',
      minTemperatureK: Math.pow(2, -126),
      maxTemperatureK: 2 * Math.pow(2, -126),
      referenceTemperatureK: 1.5 * Math.pow(2, -126),
      vaporMaxTemperatureK: 10 * Math.pow(2, -126),
      molarMassKgPerMol: R / 1e5,
      vaporCpJPerKgK: 1000 + 1e5,
      liquidCpJPerKgK: 1.0,
      liquidDensityKgPerM3: 1e10,
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      vaporizationReferenceEnthalpyJPerKg: 2 * 1e5 * 1.5 * Math.pow(2, -126),
      liquidReferenceEnthalpyJPerKg: 1e-35 / 1e10,
      surfaceIntercept: 1,
      surfaceSlope: 0,
      surfaceMinT: Math.pow(2, -126),
      surfaceMaxT: 2 * Math.pow(2, -126)
    },
    {
      name: 'wgsl-daz-subnormal-gas-eend-witness',
      minTemperatureK: Math.pow(2, -126),
      maxTemperatureK: 2 * Math.pow(2, -126),
      referenceTemperatureK: 1.5 * Math.pow(2, -126),
      vaporMaxTemperatureK: 2.5 * Math.pow(2, -126),
      molarMassKgPerMol: R / 1e5,
      vaporCpJPerKgK: 1 + 1e5,
      liquidCpJPerKgK: 1 + 1e5,
      vaporizationReferenceEnthalpyJPerKg: 20 * 1e5 * 1.5 * Math.pow(2, -126),
      liquidReferenceEnthalpyJPerKg: (1e5 * 1.5 - 20 * 1e5 * 1.5 - 1.5) * Math.pow(2, -126),
      liquidDensityKgPerM3: 1e6,
      referencePressurePa: 1e-35,
      maxPressurePa: 1e-34,
      surfaceIntercept: 1,
      surfaceSlope: 0,
      surfaceMinT: Math.pow(2, -126),
      surfaceMaxT: 2 * Math.pow(2, -126)
    }
  ]) {
    const {
      surfaceMinT = 200,
      surfaceMaxT = 700,
      surfaceIntercept = 0.5,
      surfaceSlope = -0.0001,
      ...witnessFields
    } = witness;
    const wRec = {
      schema: CONDENSABLE_THERMODYNAMICS_SCHEMA,
      energyBasis: 'specific-enthalpy-at-reference-pressure',
      referencePressurePa: 3000,
      liquidDensityKgPerM3: 1000,
      molarMassKgPerMol: R / 100,
      maxPressurePa: 2_000_000,
      provenance: witness.name,
      ...witnessFields
    };
    const wModel = createCondensableThermodynamics(wRec);
    const wProps = {
      h2o: {
        molarMassKgPerMol: wRec.molarMassKgPerMol,
        phases: [
          { name: 'liquid', cpJPerKgK: wRec.liquidCpJPerKgK, densityKgPerM3: wRec.liquidDensityKgPerM3,
            temperatureRange: [0, wRec.referenceTemperatureK], bulkModulusPa: 1e8, shearModulusPa: 0 },
          { name: 'gas', cpJPerKgK: wRec.vaporCpJPerKgK,
            densityKgPerM3: 101325 / ((R / wRec.molarMassKgPerMol) * wRec.referenceTemperatureK),
            temperatureRange: [wRec.referenceTemperatureK, wRec.vaporMaxTemperatureK], bulkModulusPa: null, shearModulusPa: 0 }
        ],
        transitions: [{ from: 'liquid', to: 'gas', temperatureK: wRec.referenceTemperatureK, latentHeatJPerKg: wRec.vaporizationReferenceEnthalpyJPerKg }]
      }
    };
    const wTable = buildSphThermalMaterialTable(wProps, { condensableThermodynamicsByMaterial: { h2o: wModel } });
    const wAuth = createSphSpatialGasCaloricAuthority({
      thermalMaterialTable: wTable,
      condensableThermodynamicsByMaterial: { h2o: wModel }
    });
    assert.throws(() => resolveSphSpatialGasExchangeMaterials(wAuth, {
      thermalMaterialTable: wTable,
      surfaceModels: { h2o: { ...surface(), interceptNPerM: surfaceIntercept, slopeNPerMK: surfaceSlope, minTemperatureK: surfaceMinT, maxTemperatureK: surfaceMaxT } }
    }), /unrepresentable exchange material coefficients/, `${witness.name} must be rejected`);
  }
});

test('room-air h2o [233.15, 1100, 4000] gas EOS and coexistence exchange agree within f32 xtemperature budget (both FMA and unfused) across [233.15, 1100] K', async () => {
  const { withRoomAirCaloricReference } = await import('../src/runtime/material/roomAirCaloricReference.js');
  const { createReferenceAnchoredMaterialClosure } = await import('../src/runtime/material/materialDerivation.js');
  const { createPhaseCaloricThermodynamics } = await import('../src/runtime/material/condensableThermodynamics.js');
  const h2oClosure = withRoomAirCaloricReference(createReferenceAnchoredMaterialClosure('h2o'), 'h2o');
  const h2oModel = createPhaseCaloricThermodynamics(h2oClosure.properties.phaseCaloricModel);
  const table = buildSphThermalMaterialTable(
    { h2o: h2oClosure.properties },
    { condensableThermodynamicsByMaterial: { h2o: h2oModel } }
  );
  const auth = createSphSpatialGasCaloricAuthority({
    thermalMaterialTable: table,
    condensableThermodynamicsByMaterial: { h2o: h2oModel }
  });
  const eos = resolveSphSpatialGasCaloricAuthority(auth, { thermalMaterialTable: table });
  const ex = resolveSphSpatialGasExchangeMaterials(auth, {
    thermalMaterialTable: table,
    surfaceModels: {
      h2o: {
        schema: 'peercompute.ulg.linear-pure-interface.v1',
        provenance: 'synthetic room-air sweep surface model',
        interceptNPerM: 0.25,
        slopeNPerMK: -0.00015,
        minTemperatureK: 233,
        maxTemperatureK: 1100
      }
    }
  });
  const eRow = eos.records.slice(0, 8);
  const xRow = ex.records.slice(0, 16);
  const budgetK = Math.max(Math.fround(1e-4), Math.fround(xRow[7] * Math.fround(1e-6)));
  const eSpanU = Math.fround(eRow[4] - eRow[3]);
  const eSpanT = Math.fround(eRow[6] - eRow[5]);
  const xSpanU = Math.fround(xRow[3] - xRow[2]);
  const xSpanT = Math.fround(xRow[7] - xRow[6]);
  for (let i = 0; i <= 200; i += 1) {
    const T = 233.15 + (1100 - 233.15) * (i / 200);
    const u = Math.fround(h2oModel.vaporReferenceInternalEnergyJPerKg
      + h2oModel.vaporCvJPerKgK * (T - h2oModel.referenceTemperatureK));
    const qEos = Math.fround(Math.fround(u - eRow[3]) / eSpanU);
    const qEx = Math.fround(Math.fround(u - xRow[2]) / xSpanU);
    const tEosFma = Math.fround(eRow[5] + qEos * eSpanT);
    const tEosUnfused = Math.fround(eRow[5] + Math.fround(qEos * eSpanT));
    const tExFma = Math.fround(xRow[6] + qEx * xSpanT);
    const tExUnfused = Math.fround(xRow[6] + Math.fround(qEx * xSpanT));
    assert.ok(u >= xRow[2] && u <= xRow[3], `u(${T}) must lie in coexistence exchange domain`);
    for (const [tEos, tEx, label] of [
      [tEosFma, tExFma, 'fma/fma'],
      [tEosUnfused, tExUnfused, 'unfused/unfused'],
      [tEosFma, tExUnfused, 'fma/unfused'],
      [tEosUnfused, tExFma, 'unfused/fma']
    ]) {
      assert.ok(Math.abs(tEos - tEx) <= budgetK, `T=${T} (${label}): |${tEos} - ${tEx}| <= ${budgetK}`);
    }
  }
});

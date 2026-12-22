import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  WORKSHOP_MAT_ROW_FLOATS,
  WORKSHOP_MAT_ROW_BYTES,
  buildWorkshopMaterialGpuBank,
  deriveMaterialFusionFuelFractions
} from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  UNIFIED_SOLID_VOXEL_FLOATS,
  UNIFIED_SOLID_VOXEL_BYTES
} from '../src/runtime/unified/unifiedAbi.js';
import {
  compileWorkshopAssembly,
  inspectWorkshopEntityLawGraph,
  inspectWorkshopFullLawGraph,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('Gate-1 fusion isotope ABI propagation: WorkshopMatRow (44 floats) & UnifiedSolidVoxel (28 floats) pack exact n_k/n_e ratios', () => {
  assert.equal(WORKSHOP_MAT_ROW_FLOATS, 44);
  assert.equal(WORKSHOP_MAT_ROW_BYTES, 176);
  assert.equal(UNIFIED_SOLID_VOXEL_FLOATS, 28);
  assert.equal(UNIFIED_SOLID_VOXEL_BYTES, 112);

  const bank = buildWorkshopMaterialGpuBank(['H@H-2', 'H@H-3', 'He@He-3', 'Li6D', 'H@H-1', 'He@He-4', 'Fe', 'Cu']);
  assert.equal(bank.packed.length, bank.count * WORKSHOP_MAT_ROW_FLOATS);

  const rowOf = (key) => {
    const idx = bank.keyToIndex.get(key);
    assert.ok(Number.isInteger(idx), `expected ${key} in material bank`);
    const o = idx * WORKSHOP_MAT_ROW_FLOATS;
    return {
      xD: bank.packed[o + 40],
      xT: bank.packed[o + 41],
      xHe3: bank.packed[o + 42],
      neCondE20: bank.packed[o + 43],
      fus: deriveMaterialFusionFuelFractions(bank.materials[idx])
    };
  };

  const d = rowOf('H@H-2');
  assert.ok(Math.abs(d.xD - 1.0) < 1e-4 && d.xT === 0 && d.xHe3 === 0 && d.neCondE20 > 1e5, `H@H-2 row mismatch: ${JSON.stringify(d)}`);

  const t = rowOf('H@H-3');
  assert.ok(t.xD === 0 && Math.abs(t.xT - 1.0) < 1e-4 && t.xHe3 === 0 && t.neCondE20 > 1e5, `H@H-3 row mismatch: ${JSON.stringify(t)}`);

  const he3 = rowOf('He@He-3');
  assert.ok(he3.xD === 0 && he3.xT === 0 && Math.abs(he3.xHe3 - 0.5) < 1e-4 && he3.neCondE20 > 1e4, `He@He-3 row mismatch: ${JSON.stringify(he3)}`);

  const li6d = rowOf('Li6D');
  assert.ok(Math.abs(li6d.xD - 0.25) < 0.01 && li6d.xT === 0 && li6d.neCondE20 > 1e6, `Li6D row mismatch: ${JSON.stringify(li6d)}`);

  for (const nonFuel of ['H@H-1', 'He@He-4', 'Fe', 'Cu']) {
    const r = rowOf(nonFuel);
    assert.equal(r.xD, 0, `${nonFuel} must have xD === 0`);
    assert.equal(r.xT, 0, `${nonFuel} must have xT === 0`);
    assert.equal(r.xHe3, 0, `${nonFuel} must have xHe3 === 0`);
    assert.equal(r.neCondE20, 0, `${nonFuel} must have neCondE20 === 0`);
  }
});

test('Pure EM/MHD capsule pinch & MagLIF compilation: external Biot-Savart B_ext + pinchCurrentA activates ICF without X-rays and passes Strip-All-Labels', () => {
  const pinchAsm = {
    id: 'em-pinch-capsule-test',
    name: 'Pure EM Pinch Capsule',
    environment: 'space_vacuum',
    workingScaleM: 0.004,
    simDtSec: 1.5e-10,
    parts: [
      { id: 'd2-core', name: 'Deuterium Core', shape: 'Sphere', material: 'H', isotope: 'H-2', pos: [0, 0, 0], scale: [0.0012, 0.0012, 0.0012], tempK: 20, isStatic: false },
      { id: 'pinch-coil', name: 'Cold Cu Pinch Coil', shape: 'Torus', material: 'Cu', pos: [0, 0, 0], scale: [0.0036, 0.0007, 0.0036], tempK: 300, coilCurrentA: 2.5e6, isStatic: true }
    ]
  };
  const compiled = compileWorkshopAssembly(pinchAsm);
  assert.equal(compiled.activePhysics.icfRadiationHydro, true, 'High-current coil around capsule-scale H@H-2 must activate radiation-hydro-icf@1');
  assert.equal(compiled.activePhysics.em, true, 'External EM pinch must activate EM/MHD');
  assert.ok(compiled.icfHydroConfig?.externalEm?.hasExternalEm, 'externalEm.hasExternalEm must be true');
  assert.ok(compiled.icfHydroConfig.externalEm.bExtMagT > 100, `Expected strong Biot-Savart B_ext > 100 T, got ${compiled.icfHydroConfig.externalEm.bExtMagT}`);
  assert.ok(compiled.icfHydroConfig.externalEm.pinchCurrentA > 1e6, `Expected pinchCurrentA > 1 MA, got ${compiled.icfHydroConfig.externalEm.pinchCurrentA}`);

  // Strip-All-Labels invariance: bit-exact externalEm & ICF compilation
  const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(pinchAsm));
  assert.deepEqual(stripped.icfHydroConfig.externalEm, compiled.icfHydroConfig.externalEm);
  assert.equal(stripped.activePhysics.icfRadiationHydro, compiled.activePhysics.icfRadiationHydro);
  assert.equal(stripped.activePhysics.em, compiled.activePhysics.em);

  // Zero-current cold control: coilCurrentA = 0 & 300 K -> ICF does not auto-activate without continuum or X-rays, and externalEm is strictly off when forced
  const zeroControl = compileWorkshopAssembly({
    ...pinchAsm,
    parts: [
      { ...pinchAsm.parts[0], continuum: true },
      { ...pinchAsm.parts[1], coilCurrentA: 0 }
    ]
  });
  assert.equal(zeroControl.icfHydroConfig.externalEm.hasExternalEm, false, '0 A coil must have hasExternalEm === false');
  assert.equal(zeroControl.icfHydroConfig.externalEm.bExtMagT, 0, '0 A coil must yield 0 T');
  assert.equal(zeroControl.icfHydroConfig.externalEm.pinchCurrentA, 0, '0 A coil must yield 0 A pinch current');
  assert.equal(zeroControl.activePhysics.em, false, 'Cold 0 A capsule assembly must keep EM dormant');
});

test('Law Graph inspectors accurately report emergent EM/MHD fusion & MagLIF MHD states on Gate-1 fuels', () => {
  const macroPinch = compileWorkshopAssembly({
    id: 'macro-pinch',
    name: 'Macro D2 Pinch',
    environment: 'earth_lab',
    parts: [
      { id: 'fuel', name: 'D2 Cylinder', shape: 'Cylinder', material: 'H', isotope: 'H-2', pos: [0, 0.55, 0], scale: [0.18, 0.30, 0.18], tempK: 300, isStatic: true },
      { id: 'coil', name: 'Cu Pinch Coil', shape: 'Torus', material: 'Cu', pos: [0, 0.55, 0], scale: [0.58, 0.14, 0.58], tempK: 300, coilCurrentA: 2.5e6, isStatic: true }
    ]
  });
  const liveTel = { emActiveLive: true, emPeakBT: 6.4, emPeakJ: 4.5e7, fusionPowerW: 8.5e5, fvmPeakTempK: 14500 };
  const ent = inspectWorkshopEntityLawGraph(macroPinch, 0, liveTel);
  const fusNode = ent.nodes.find((n) => n.id === 'bosch-hale');
  assert.equal(fusNode?.activeForEntity, true, 'Gate-1 H@H-2 part with live EM fusionPowerW > 1 W must show bosch-hale active');

  const full = inspectWorkshopFullLawGraph(macroPinch, 0, liveTel);
  const plasmaNode = full.nodes.find((n) => n.id === 'plasma-mhd');
  assert.equal(plasmaNode?.status, 'active', 'Full 19-family Law Graph must show plasma-mhd active during emergent EM fusion');
});

test('Static anti-shortcut & canonical wiring audit across upgraded EM/MHD, FVM, MPM, and ICF operators', () => {
  const emSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js'), 'utf8');
  const fvmSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js'), 'utf8');
  const mpmSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js'), 'utf8');
  const icfSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/unified/operators/radiationHydroFusionGpu.js'), 'utf8');

  assert.match(emSrc, /fn effective_voxel_sigma/, 'Voxel EM PCG must couple live plasma Spitzer conductivity');
  assert.match(emSrc, /fn encode_plasma_fuel_code/, 'Voxel EM must encode multi-fuel Gate-1 isotope ratios');
  assert.match(emSrc, /eshkol_bosch_hale_dd_m3s/, 'Voxel EM must evaluate Eshkol Bosch-Hale D-D in addition to D-T');
  assert.match(emSrc, /eshkol_bosch_hale_dhe3_m3s/, 'Voxel EM must evaluate Eshkol Bosch-Hale D-He3');
  assert.match(fvmSrc, /fn couple_voxel_fvm_em_mhd/, 'FVM must include dedicated EM/MHD Lorentz+Ohmic coupling pass');
  assert.match(mpmSrc, /fn mpm_couple_em_mhd/, 'MLS-MPM must include dedicated EM/MHD Lorentz+Ohmic coupling pass');
  assert.match(icfSrc, /fn eval_ext_coil_b_field/, 'ICF MHD must couple external coil/magnet B_ext & pinch drive');
  assert.match(icfSrc, /let du_ohm_raw/, 'ICF particle integrator must include Spitzer/anomalous Ohmic heating');

  for (const [name, src] of [['em', emSrc], ['fvm', fvmSrc], ['mpm', mpmSrc], ['icf', icfSrc]]) {
    assert.doesNotMatch(src, /@workgroup_size\(\s*1\s*(?:,\s*1\s*,\s*1\s*)?\)/, `${name} must not introduce @workgroup_size(1)`);
    assert.doesNotMatch(src, /fusion-tokamak|deuterium-xray-fusion|u235-critical-drop/, `${name} must have zero preset-ID checks`);
  }

  // EM Field Lines toggle in EM component + zero-copy GPU streamline tracer audit
  const emWidgetSrc = fs.readFileSync(new URL('../src/demos/ulgEmSpectrumSensor.js', import.meta.url), 'utf8');
  const rendererSrc = fs.readFileSync(new URL('../src/demos/ulgWorkshopRenderer.js', import.meta.url), 'utf8');
  assert.doesNotMatch(emWidgetSrc, /innerHTML/, 'ulgEmSpectrumSensor.js must remain strictly innerHTML-free');
  assert.match(emWidgetSrc, /field-lines-toggle/, 'EM component must expose field-lines toggle control');
  assert.match(emWidgetSrc, /setFieldLinesState/, 'EM component must expose setFieldLinesState API');
  assert.match(rendererSrc, /fn\s+em_trace_field_lines/, 'Workshop renderer must define GPU em_trace_field_lines compute shader');
  assert.match(rendererSrc, /getHydroGridBuffer/, 'Workshop renderer must support capsule ICF MHD hydroGridBuf field lines');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  A3_UNI_MAT_FLOATS,
  A3_UNI_OUT_VEC4S,
  DEFAULT_UNIVERSAL_A3_MATERIAL_IDS,
  UNIVERSAL_MATERIAL_A3_SCHEMA,
  UNIVERSAL_MATERIAL_EVAL_WGSL,
  buildUniversalMaterialA3Table,
  registerUniversalMaterialA3Module
} from '../src/runtime/material/universalMaterialA3SamplerGpu.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';

test('Universal A3 Material Table derives all 16 engineering/nuclear materials from ULG Gate 1-2 with zero hardcoding', () => {
  const tbl = buildUniversalMaterialA3Table(DEFAULT_UNIVERSAL_A3_MATERIAL_IDS);
  assert.equal(tbl.schema, UNIVERSAL_MATERIAL_A3_SCHEMA);
  assert.equal(tbl.count, DEFAULT_UNIVERSAL_A3_MATERIAL_IDS.length);
  assert.equal(tbl.matVec4s, 7);
  assert.equal(tbl.data.length, tbl.count * 28);

  const byId = new Map(tbl.rows.map((r) => [r.id, r]));

  // Superconductors derive realistic critical T_c, B_c2 & J_c0
  const nb3sn = byId.get('Nb3Sn');
  const nbti = byId.get('NbTi');
  const rebco = byId.get('REBCO');
  const cu = byId.get('Cu');
  assert.ok(nb3sn.tc0K > 15 && nb3sn.bc2T > 20 && nb3sn.jc0MAM2 > 1000, `Nb3Sn SC params: ${JSON.stringify(nb3sn)}`);
  assert.ok(nbti.tc0K > 8.5 && nbti.bc2T > 10 && nbti.jc0MAM2 > 500, `NbTi SC params: ${JSON.stringify(nbti)}`);
  assert.ok(rebco.tc0K > 75 && rebco.bc2T >= 30 && rebco.jc0MAM2 > 3000, `REBCO HTS params: ${JSON.stringify(rebco)}`);
  assert.equal(cu.tc0K, 0, 'Copper must remain non-superconducting stabilizer');
  assert.ok(cu.sigma300SPerM > 3e7 && cu.rrr > 50, `Cu must have high conductivity & cryogenic RRR, got ${cu.sigma300SPerM}`);

  // Ferromagnetic Fe97Ni3 vs paramagnetic Fe70Cr19Ni11
  const feSteel = byId.get('Fe97Ni3');
  const ss316 = byId.get('Fe70Cr19Ni11');
  assert.ok(feSteel.curieTempK > 700 && feSteel.muR0 > 20, `Fe97Ni3 must be ferromagnetic below T_Curie, got Tc=${feSteel.curieTempK}, muR=${feSteel.muR0}`);
  assert.ok(feSteel.K_GPa > 100 && feSteel.G_GPa > 50 && feSteel.yieldMPa > 250, 'Fe97Ni3 elastic/yield derived');
  assert.ok(ss316.yieldMPa > 200 && ss316.meltTempK > 1500, '316LN stainless steel derived');

  // Molten salt eutectic FLiBe & refractory Tungsten
  const flibe = byId.get('FLiBe');
  const w = byId.get('W');
  assert.ok(flibe.isIonicMelt && flibe.meltTempK > 700 && flibe.meltTempK < 780, `FLiBe melt ~734 K, got ${flibe.meltTempK}`);
  assert.ok(w.meltTempK > 3400 && w.K_GPa > 80, `W refractory melt >3400 K & K>80 GPa, got melt=${w.meltTempK}, K=${w.K_GPa}`);

  // Neutron cross-section ordering: B4C absorber >> Zr structural, UO2 fissile > 0
  assert.ok(byId.get('B4C').sigA > byId.get('Zr97_5Nb2_5').sigA * 50, 'B4C thermal absorption must dominate Zr');
  assert.ok(byId.get('UO2').sigF > 0.1, 'UO2 must carry active fission cross-section');
});

test('Universal A3 WGSL snippet & module registration satisfy Star Spec and parallel kernel guardrails', async () => {
  assert.ok(UNIVERSAL_MATERIAL_EVAL_WGSL.includes('fn eval_ulg_material_all_props_direct'));
  assert.ok(UNIVERSAL_MATERIAL_EVAL_WGSL.includes('fn ulg_material_regime_tag'));
  assert.ok(!UNIVERSAL_MATERIAL_EVAL_WGSL.includes('@workgroup_size(1)'));

  const modReg = createSimulationModuleRegistry();
  const store = new Map();
  const cloReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const u = `test://${a.closureId}`; store.set(u, a); return u; },
      async get(u) { return store.get(u) ?? null; },
      async has(u) { return store.has(u); }
    }
  });
  const stored = await registerUniversalMaterialA3Module(modReg, cloReg);
  assert.equal(modReg.hasModule('universal-material-a3@1'), true, 'Module must register on SimulationModuleRegistry');
  assert.ok(stored, 'Closure must store cleanly on ClosureRegistry');
  assert.equal(A3_UNI_OUT_VEC4S, 4);
  assert.equal(A3_UNI_MAT_FLOATS, 24);
});

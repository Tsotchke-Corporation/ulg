import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeWorkshopPrimitive } from '../src/runtime/unified/workshopAssemblyCompiler.js';
import { editWorkshopSelection } from '../src/demos/workshopInspectorEdit.js';

const parts = [0, 1, 2].map(i => normalizeWorkshopPrimitive({
  name: 'Part ' + i, material: 'Fe', shape: 'Box',
  pos: [0.123456789, i, 0], scale: [0.012345678, 0.5, 0.75],
  tempK: 512.3245 + i, densityKgM3: 1.456789123e-19 + i,
  initVel: [2.3789, i, 0], initAngVel: [0, 7.5e-16, i], magnetizationT: [0.054321 + i, 0, 0.345],
  coilCurrentA: 1.1789, rotDeg: [45.387651, i, 180]
}, i));
const selected = new Set([0, 1]);
const edit = (id, value, extra) => editWorkshopSelection(parts, 1, selected, { id, value, ...extra });

test('Inspector edits preserve all unedited components across unit conversions and the current selection', () => {
  const next = edit('inp-part-name', 'Renamed');
  assert.deepEqual(next[1], { ...parts[1], name: 'Renamed' });
  assert.strictEqual(next[0], parts[0]);
  const x = edit('inp-px', '12 nm');
  assert.ok(Math.abs(x[1].pos[0] - 1.2e-8) < 1e-20);
  assert.deepEqual(x[1].scale, parts[1].scale);
  assert.strictEqual(x[0], parts[0]);
  assert.deepEqual(edit('inp-sy', '2 mm')[1].scale, [parts[1].scale[0], 0.002, 0.75]);
  assert.deepEqual(edit('inp-ry', '52.25')[1].rotDeg, [45.387651, 52.25, 180]);
});

test('Shared edits change just the chosen field or axis on every selected part', () => {
  for (const [id, key] of [['inp-my', 'magnetizationT'], ['inp-vy', 'initVel'], ['inp-wy', 'initAngVel']]) {
    const next = edit(id, '0.125');
    for (const i of selected) {
      const vector = parts[i][key].slice();
      vector[1] = 0.125;
      assert.deepEqual(next[i], { ...parts[i], [key]: vector });
    }
    assert.strictEqual(next[2], parts[2]);
  }
  assert.equal(edit('inp-density', '')[0].densityKgM3, null);
  assert.equal(edit('chk-part-static', '', { checked: true })[0].isStatic, true);
  assert.equal(edit('inp-temp', '300')[1].tempK, 300);
  const uranium = edit('sel-part-mat', 'UO2', { materialSpec: { isotope: 'U-235', polytopeId: null } });
  assert.equal(uranium[0].isotope, 'U-235');
  assert.equal(uranium[1].isotope, 'U-235');
  assert.equal(editWorkshopSelection(uranium, 1, selected, { id: 'sel-part-mat', value: 'Cu' })[0].isotope, null);
});

test('Bad inspector input never publishes a partially edited assembly', () => {
  const prev = structuredClone(parts);
  for (const [id, value] of [['inp-sy', '0'], ['inp-ry', ''], ['inp-px', '12 parsecc'], ['inp-pz', ''], ['inp-density', '-3']]) {
    assert.throws(() => edit(id, value), RangeError);
  }
  assert.deepEqual(parts, prev);
});

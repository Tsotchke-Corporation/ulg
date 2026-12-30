// The inspector may round values for display. Edit one field of the original
// primitive, preserving every other component, including on secondary parts.
import {
  normalizeWorkshopPrimitive, finiteNumOpt, WORKSHOP_MAX_POS_M,
  WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M,
  WORKSHOP_MIN_DENSITY_KGM3, WORKSHOP_MAX_DENSITY_KGM3
} from '../runtime/unified/workshopAssemblyCompiler.js';
import { convertWorkshopPartToWingsMesh } from '../runtime/unified/workshopWingsMeshEngine.js';
import { parseSiLengthM } from '../runtime/unified/workshopUrlState.js';

const vectors = {
  p: 'pos', s: 'scale', r: 'rotDeg', m: 'magnetizationT', v: 'initVel', w: 'initAngVel'
};
const numericFields = {
  'inp-temp': 'tempK',
  'inp-coil': 'coilCurrentA',
  'inp-inner': 'innerRadiusRatio',
  'inp-teeth': 'teeth'
};

function readNumber(value) {
  const n = finiteNumOpt(value);
  if (!Number.isFinite(n)) throw new RangeError('Enter a number.');
  return n;
}

function inspectorChange(part, { id, value, checked, materialSpec }) {
  const vector = /^inp-([psrmvw])([xyz])$/.exec(id);
  if (vector) {
    const field = vectors[vector[1]];
    const axis = 'xyz'.indexOf(vector[2]);
    const isLength = field === 'pos' || field === 'scale';
    const n = isLength ? parseSiLengthM(value) : readNumber(value);
    if (isLength && (!Number.isFinite(n) || Math.abs(n) > WORKSHOP_MAX_POS_M)) {
      throw new RangeError('Enter a length in metres or include a unit, such as 5 mm.');
    }
    if (field === 'scale') {
      if (part.customMesh) throw new RangeError('Use Scale on the canvas to resize a mesh.');
      if (n < WORKSHOP_MIN_HALF_EXTENT_M || n > WORKSHOP_MAX_HALF_EXTENT_M) {
        throw new RangeError('Enter a positive half extent within the Workshop scale range.');
      }
    }
    return {
      shared: !isLength && field !== 'rotDeg',
      apply: target => ({ [field]: target[field].map((v, i) => i === axis ? n : v) })
    };
  }
  if (Object.hasOwn(numericFields, id)) {
    const field = numericFields[id];
    const n = readNumber(value);
    return { shared: field === 'tempK' || field === 'coilCurrentA', apply: () => ({ [field]: n }) };
  }
  switch (id) {
    case 'inp-part-name':
      return { apply: () => ({ name: value.trim() || part.name }) };
    case 'sel-part-shape':
      return { apply: () => ({
        shape: value,
        customMesh: value === 'CustomMesh' ? part.customMesh || convertWorkshopPartToWingsMesh(part) : null
      }) };
    case 'inp-density': {
      const densityKgM3 = value.trim() === '' ? null : readNumber(value);
      if (densityKgM3 != null && (densityKgM3 < WORKSHOP_MIN_DENSITY_KGM3 || densityKgM3 > WORKSHOP_MAX_DENSITY_KGM3)) {
        throw new RangeError('Enter a positive density within range or leave it blank to use the material density.');
      }
      return { shared: true, apply: () => ({ densityKgM3 }) };
    }
    case 'sel-part-mat':
      // An explicit brush/browser choice carries its own isotope and structure.
      // A plain material choice must not transfer an unrelated crystal or isotope.
      return { shared: true, apply: target => ({
        material: value,
        isotope: materialSpec ? materialSpec.isotope : target.material === value ? target.isotope : null,
        polytopeId: materialSpec ? materialSpec.polytopeId : target.material === value ? target.polytopeId : null
      }) };
    case 'sel-part-isotope':
      return { shared: true, apply: () => ({ isotope: value || null }) };
    case 'sel-part-polytope':
      return { shared: true, apply: () => ({ polytopeId: value || null }) };
    case 'chk-part-static':
      return { shared: true, apply: () => ({ isStatic: checked }) };
    case 'inp-part-weld':
      return { shared: true, apply: () => ({ weldGroupId: value.trim() || null }) };
    case 'sel-cavity':
      return { shared: true, apply: () => ({ cavityFill: value }) };
    default:
      throw new Error('Unknown Workshop property ' + id);
  }
}

export function editWorkshopSelection(parts, primary, selected, change) {
  const edit = inspectorChange(parts[primary], change);
  return parts.map((part, i) => {
    if (i !== primary && !(edit.shared && selected.has(i))) return part;
    return normalizeWorkshopPrimitive({ ...part, ...edit.apply(part) }, i);
  });
}

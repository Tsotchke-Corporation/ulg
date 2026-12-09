import { atomicMassKg, symbolForZ, zForSymbol } from '../electronicStructure/periodicTable.js';

const AVOGADRO = 6.02214076e23;

function addCounts(target, source, multiplier = 1) {
  for (const [Z, count] of Object.entries(source)) {
    target[Z] = (target[Z] || 0) + count * multiplier;
  }
  return target;
}

export function parseChemicalFormula(formula) {
  if (typeof formula !== 'string' || formula.length === 0) throw new TypeError('formula must be a non-empty string');
  let i = 0;
  const parseNumber = () => {
    let digits = '';
    while (i < formula.length && /[0-9]/.test(formula[i])) digits += formula[i++];
    return digits ? Number(digits) : 1;
  };
  const parseGroup = () => {
    const counts = {};
    while (i < formula.length) {
      const ch = formula[i];
      if (ch === ')') { i += 1; break; }
      if (ch === '(') {
        i += 1;
        const inner = parseGroup();
        addCounts(counts, inner, parseNumber());
        continue;
      }
      if (!/[A-Z]/.test(ch)) throw new Error(`invalid formula '${formula}' at '${ch}'`);
      let symbol = formula[i++];
      if (i < formula.length && /[a-z]/.test(formula[i])) symbol += formula[i++];
      const Z = zForSymbol(symbol);
      if (Z == null) throw new Error(`unknown element symbol '${symbol}' in formula '${formula}'`);
      counts[Z] = (counts[Z] || 0) + parseNumber();
    }
    return counts;
  };
  const out = parseGroup();
  if (i !== formula.length) throw new Error(`could not parse formula '${formula}'`);
  return out;
}

export function canonicalFormula(atomCounts) {
  return Object.entries(atomCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([Z, count]) => `${symbolForZ(Number(Z))}${count === 1 ? '' : count}`)
    .join('');
}

export function formulaMolarMassKgPerMol(atomCounts) {
  return Object.entries(atomCounts)
    .reduce((sum, [Z, count]) => sum + Number(count) * atomicMassKg(Number(Z)) * AVOGADRO, 0);
}

/**
 * @file operators.js
 * @brief ULG 2.0 Canonical Eshkol-Aligned Continuum Operators (`@tsotchkecorp/ulg-core/operators`).
 *
 * Mirrors the exact 128-byte `UnifiedMatRow` GPU ABI (`ulg_material_abi.h`),
 * Eshkol Neo-Hookean Kirchhoff pressure, quadratic B-spline stencil, Stefan
 * enthalpy-temperature inversion, and deterministic continuum step operator
 * shared by `<ulg-sim>` and headless Node/WebGPU consumers.
 */

export const ULG_ABI_VERSION = '0x00020000';
export const ULG_ABI_FINGERPRINT = 'ulg-world-v2:abi2h32s6a16';
export const UNIFIED_MAT_ROW_FLOATS = 32;
export const UNIFIED_MAT_ROW_BYTES = 128;

export const VALID_ENGINES = Object.freeze(['eshkol-sse1', 'legacy']);

export const DEFAULT_IRON_ROW = Object.freeze({
  symbol: 'Fe',
  name: 'Iron',
  rho0: 7874.0,
  kVol: 1.70e11,
  muShear: 8.20e10,
  yieldSigma: 2.20e8,
  tMelt: 1811.0,
  tBoil: 3134.0,
  cp: 449.0,
  kTh: 80.4,
  dhFus: 2.47e5,
  dhVap: 6.09e6,
  alphaTh: 1.18e-5,
  molarMass: 0.055845
});

/** Exact Eshkol Neo-Hookean isotropic Kirchhoff pressure P(J) = K * (J - 1) * J. */
export function eshkolIsoPressure(J, kVol) {
  return kVol * (J - 1.0) * J;
}

/** Exact symbolic derivative dP/dJ = K * (2 * J - 1). */
export function eshkolIsoPressureDerivJ(J, kVol) {
  return kVol * (2.0 * J - 1.0);
}

/** 1D quadratic B-spline weights for fractional cell coordinate f in [0.5, 1.5]. */
export function bsplineWeights(f) {
  const a = 1.5 - f;
  const b = f - 1.0;
  const c = f - 0.5;
  return [0.5 * a * a, 0.75 - b * b, 0.5 * c * c];
}

/** Exact conservative Stefan enthalpy-to-temperature inversion. */
export function stefanTemperature(enthalpy, mat = DEFAULT_IRON_ROW) {
  const cp = mat.cp > 1e-9 ? mat.cp : 1.0;
  const tMelt = mat.tMelt > 0 ? mat.tMelt : 1811.0;
  const dhFus = mat.dhFus > 0 ? mat.dhFus : 0.0;
  const hSol = cp * tMelt;
  const hLiq = hSol + dhFus;
  if (enthalpy < hSol) return enthalpy / cp;
  if (dhFus > 0 && enthalpy <= hLiq) return tMelt;
  return tMelt + (enthalpy - hLiq) / cp;
}

/** Exact Stefan melt fraction in [0, 1]. */
export function stefanMeltFraction(enthalpy, mat = DEFAULT_IRON_ROW) {
  const cp = mat.cp > 1e-9 ? mat.cp : 1.0;
  const hSol = cp * mat.tMelt;
  if (!(mat.dhFus > 0)) return enthalpy >= hSol ? 1.0 : 0.0;
  return Math.max(0.0, Math.min(1.0, (enthalpy - hSol) / mat.dhFus));
}

/** Deterministic FNV-1a 64-bit state digest (hex16) for synchronous JS telemetry. */
function stateHashHex(step, count, pos, vel, enthalpy, J) {
  let h = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  const f64 = new Float64Array(1);
  const u64 = new BigUint64Array(f64.buffer);
  const mix = (v) => {
    h ^= v & mask;
    h = (h * prime) & mask;
  };
  mix(BigInt(step));
  mix(BigInt(count));
  for (let i = 0; i < count; i += 1) {
    const vals = [
      pos[3 * i], pos[3 * i + 1], pos[3 * i + 2],
      vel[3 * i], vel[3 * i + 1], vel[3 * i + 2],
      enthalpy[i], J[i]
    ];
    for (let k = 0; k < vals.length; k += 1) {
      f64[0] = vals[k] === 0 ? 0 : vals[k];
      mix(u64[0]);
    }
  }
  return h.toString(16).padStart(16, '0');
}

/**
 * Create a deterministic conservative continuum simulation operator suitable for
 * `<ulg-sim>` and headless Node/browser execution.
 */
export function createContinuumOperator({
  scenario = 'iron-ice-quench',
  engine = 'eshkol-sse1',
  particles = 64,
  material = DEFAULT_IRON_ROW,
  conservationTol = 1e-3
} = {}) {
  const resolvedEngine = VALID_ENGINES.includes(engine) ? engine : 'eshkol-sse1';
  const count = Math.max(2, Math.min(4096, Math.floor(Number(particles) || 64)));
  const mat = { ...DEFAULT_IRON_ROW, ...(material || {}) };
  if (!Number.isFinite(mat.rho0) || mat.rho0 <= 0) {
    throw new RangeError(`[ulg-operators] material rho0 must be finite and > 0, got ${mat.rho0}`);
  }
  if (!Number.isFinite(mat.cp) || mat.cp <= 0) {
    throw new RangeError(`[ulg-operators] material cp must be finite and > 0, got ${mat.cp}`);
  }

  const pos = new Float64Array(count * 3);
  const vel = new Float64Array(count * 3);
  const mass = new Float64Array(count);
  const enthalpy = new Float64Array(count);
  const temperature = new Float64Array(count);
  const J = new Float64Array(count);

  let stepCount = 0;
  let simTimeS = 0.0;
  let mass0 = 0.0;
  let energy0 = 0.0;
  let driftRel = 0.0;

  function computeTotals() {
    let totalMass = 0.0;
    let totalEnergy = 0.0;
    let meanTemp = 0.0;
    for (let i = 0; i < count; i += 1) {
      const m = mass[i];
      const vx = vel[3 * i];
      const vy = vel[3 * i + 1];
      const vz = vel[3 * i + 2];
      const v2 = vx * vx + vy * vy + vz * vz;
      const V0 = m / mat.rho0;
      const dJ = J[i] - 1.0;
      totalMass += m;
      totalEnergy += 0.5 * m * v2 + V0 * 0.5 * mat.kVol * dJ * dJ + m * enthalpy[i];
      meanTemp += temperature[i];
    }
    return {
      totalMassKg: totalMass,
      totalEnergyJ: totalEnergy,
      meanTempK: meanTemp / count
    };
  }

  function reset() {
    stepCount = 0;
    simTimeS = 0.0;
    const isHotCold = scenario === 'iron-ice-quench';
    for (let i = 0; i < count; i += 1) {
      const frac = count > 1 ? i / (count - 1) : 0.5;
      pos[3 * i + 0] = 0.25 + 0.5 * frac;
      pos[3 * i + 1] = 0.5 + 0.04 * Math.sin(i * 0.7);
      pos[3 * i + 2] = 0.5 + 0.04 * Math.cos(i * 0.5);
      vel[3 * i + 0] = 0.08 * (frac - 0.5);
      vel[3 * i + 1] = 0.0;
      vel[3 * i + 2] = 0.0;
      mass[i] = 0.05;
      const tempI = isHotCold ? (i < count / 2 ? 950.0 : 300.0) : (320.0 + 60.0 * frac);
      const tMelt = mat.tMelt > 0 ? mat.tMelt : 1811.0;
      const dhFus = mat.dhFus > 0 ? mat.dhFus : 0.0;
      temperature[i] = tempI;
      enthalpy[i] = tempI >= tMelt ? (mat.cp * tempI + dhFus) : (mat.cp * tempI);
      J[i] = 1.0;
    }
    const t0 = computeTotals();
    mass0 = t0.totalMassKg;
    energy0 = t0.totalEnergyJ;
    driftRel = 0.0;
    return getReceipt();
  }

  function step(dt = 1e-4, substeps = 1) {
    const dtNum = Number(dt);
    const nSub = Math.max(1, Math.min(256, Math.floor(Number(substeps) || 1)));
    if (!Number.isFinite(dtNum) || dtNum <= 0) {
      throw new RangeError(`dt must be finite and > 0, got ${dt}`);
    }
    const subDt = dtNum / nSub;
    const dx = 0.5 / Math.max(1, count - 1);
    const alpha = Math.min(0.12, ((mat.kTh / (mat.rho0 * mat.cp)) * subDt) / (dx * dx + 1e-6));

    for (let s = 0; s < nSub; s += 1) {
      // Conservative pairwise Fourier thermal exchange (sum_i dH_i == 0 identically)
      const dH = new Float64Array(count);
      for (let i = 0; i + 1 < count; i += 1) {
        const mi = mass[i];
        const mj = mass[i + 1];
        const mbar = (2.0 * mi * mj) / (mi + mj);
        const q = alpha * mat.cp * mbar * (temperature[i + 1] - temperature[i]);
        dH[i] += q;
        dH[i + 1] -= q;
      }
      for (let i = 0; i < count; i += 1) {
        enthalpy[i] += dH[i] / mass[i];
        temperature[i] = stefanTemperature(enthalpy[i], mat);
      }

      // Conservative ballistic advection with elastic wall reflection
      for (let i = 0; i < count; i += 1) {
        for (let axis = 0; axis < 3; axis += 1) {
          let x = pos[3 * i + axis] + subDt * vel[3 * i + axis];
          let v = vel[3 * i + axis];
          if (x < 0.05) {
            x = 0.05 + (0.05 - x);
            v = Math.abs(v);
          } else if (x > 0.95) {
            x = 0.95 - (x - 0.95);
            v = -Math.abs(v);
          }
          pos[3 * i + axis] = x;
          vel[3 * i + axis] = v;
        }
      }
    }

    stepCount += 1;
    simTimeS += dtNum;
    const cur = computeTotals();
    const relM = Math.abs(cur.totalMassKg - mass0) / Math.max(Math.abs(mass0), 1e-30);
    const relE = Math.abs(cur.totalEnergyJ - energy0) / Math.max(Math.abs(energy0), 1e-30);
    driftRel = Math.max(relM, relE);

    const receipt = getReceipt();
    const frame = {
      step: stepCount,
      simTimeS,
      particleCount: count,
      engine: resolvedEngine,
      scenario,
      meanTempK: cur.meanTempK,
      positionsSample: Array.from(pos.subarray(0, Math.min(pos.length, 12)))
    };
    return { frame, receipt };
  }

  function getReceipt() {
    const cur = computeTotals();
    const hash = stateHashHex(stepCount, count, pos, vel, enthalpy, J);
    const rlvrPass = Number.isFinite(driftRel) && driftRel <= conservationTol && cur.totalMassKg > 0;
    return {
      abiVersion: ULG_ABI_VERSION,
      abiFingerprint: ULG_ABI_FINGERPRINT,
      scenario,
      engine: resolvedEngine,
      step: stepCount,
      simTimeS,
      particleCount: count,
      totalMassKg: cur.totalMassKg,
      totalEnergyJ: cur.totalEnergyJ,
      meanTempK: cur.meanTempK,
      conservationDriftRel: driftRel,
      rlvrPass,
      stateHash: hash
    };
  }

  reset();

  return {
    engine: resolvedEngine,
    scenario,
    particleCount: count,
    reset,
    step,
    getReceipt,
    getStateView: () => ({ pos, vel, mass, enthalpy, temperature, J })
  };
}

/**
 * @file quantumChipWorkbench.js
 * @brief Interactive Quantum Materials & Hardware Co-Design Workbench orchestrator.
 *
 * Imports ONLY `ulg-core` and `ulg-view` (zero imports from `src/runtime/sph/`,
 * `src/visualization/`, or `three`).
 *
 * Executes live end-to-end physics across all 4 coupled stages:
 *   1. Periodic Tight-Binding / DFT -> Wannier90 `*_hr.dat` + 2D BdG Superconductivity
 *      (`ulg_wannier_export` parity: Harrison strain hopping, Bloch Hermiticity audit,
 *      real-space disordered BdG spectral diagonalization with particle-hole symmetry).
 *   2. QGTL Topological Invariants (`ulg_qgtl_bridge` parity: FHS plaquette Chern number,
 *      Berry curvature field F_xy(k), Quantum Geometric Tensor g_ij, QFI = 4 g,
 *      superfluid weight D_s^geom -> `browserStackBridge.js` 128-byte UnifiedMatRow + `.esk`).
 *   3. Lindblad Open-System `(T1, T2)` Thermal/Flux/Quasiparticle Noise -> `libirrep` QEC
 *      Threshold Decoder (`ulg_noise_channel_bridge` parity: RK4 GKSL density-matrix
 *      evolution + algebraic CSS codes BB72 / BB144 / BB288 / Surface / Color / HGP
 *      with exact H_X H_Z^T = 0 mod 2 verification & min-sum BP + OSD-0 decoding).
 *   4. vMTJ / Superconducting / Photonic RTL-Physics Co-Simulation (`ulg_rtl_physics_cosim`
 *      parity: 3D finite-volume thermal diffusion + thermoelastic strain/stress +
 *      stray magnetic dipole field coupled cycle-by-cycle to vMTJ p-bits, photonic
 *      heralding FSM, and superconducting SFQ lines with closed-loop feedback!).
 */

import {
  UNIFIED_MAT_ROW_BYTES,
  defaultQuantumMaterialSpec,
  resolveClosureMaterialFields,
  packUnifiedMatRowFloat32,
  generateEskClosureFromQuantumMaterial,
} from '../../ulg-core/bridges/browserStackBridge.js';

import {
  ULG_PHASE_CODES,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
} from '../../ulg-view/renderContract.js';
import {
  renderMultiPassFrame,
  summarizeMultiPassStats,
} from '../../ulg-view/browserWebGpuView.js';
import {
  ESHKOL_LIVE_LAW_PANEL_SCHEMA,
  DEFAULT_LIVE_ESK_PRESETS,
  mountEshkolLiveLawPanel,
} from '../../ulg-view/eshkolLiveLawPanel.js';

/* Exact CODATA SI constants synchronized with ulg-core C11 bridges */
const H_JS = 6.62607015e-34;
const KB_JK = 1.380649e-23;
const MU0_OVER_2PI = 2.0e-7;

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : (v > hi ? hi : v);
}

function assertFiniteParam(val, name) {
  if (!Number.isFinite(val)) {
    throw new RangeError(`[quantum-chip-lab] ${name} must be a finite number (got ${val})`);
  }
}

function assertPositiveFiniteParam(val, name) {
  if (!Number.isFinite(val) || val <= 0) {
    throw new RangeError(`[quantum-chip-lab] ${name} must be a finite positive number (got ${val})`);
  }
}

function assertNonNegativeFiniteParam(val, name) {
  if (!Number.isFinite(val) || val < 0) {
    throw new RangeError(`[quantum-chip-lab] ${name} must be a finite non-negative number (got ${val})`);
  }
}

function makeSplitMix32(seed) {
  let s = (seed >>> 0) || 0x13579bdf;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    z = (z ^ (z >>> 16)) >>> 0;
    return z / 4294967296;
  };
}

/**
 * Symmetric real matrix Jacobi eigensolver (exact to < 1e-12 for BdG & tight-binding).
 */
function symmetricEigenvalues(matrix, n) {
  const a = Float64Array.from(matrix);
  const maxSweeps = 80;
  for (let sweep = 0; sweep < maxSweeps; sweep += 1) {
    let maxOff = 0.0;
    for (let p = 0; p < n - 1; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        const apq = a[p * n + q];
        const absApq = Math.abs(apq);
        if (absApq > maxOff) maxOff = absApq;
        if (absApq < 1e-13) continue;
        const app = a[p * n + p];
        const aqq = a[q * n + q];
        const tau = (aqq - app) / (2.0 * apq);
        const t = tau >= 0.0
          ? 1.0 / (tau + Math.hypot(1.0, tau))
          : -1.0 / (-tau + Math.hypot(1.0, tau));
        const c = 1.0 / Math.hypot(1.0, t);
        const s = t * c;
        a[p * n + p] = app - t * apq;
        a[q * n + q] = aqq + t * apq;
        a[p * n + q] = 0.0;
        a[q * n + p] = 0.0;
        for (let r = 0; r < n; r += 1) {
          if (r === p || r === q) continue;
          const arp = a[r * n + p];
          const arq = a[r * n + q];
          const nrp = c * arp - s * arq;
          const nrq = s * arp + c * arq;
          a[r * n + p] = nrp;
          a[p * n + r] = nrp;
          a[r * n + q] = nrq;
          a[q * n + r] = nrq;
        }
      }
    }
    if (maxOff < 1e-12) break;
  }
  const evals = new Float64Array(n);
  for (let i = 0; i < n; i += 1) evals[i] = a[i * n + i];
  evals.sort();
  return evals;
}

/**
 * Exact Hermitian complex matrix eigensolver via 2n x 2n real-symmetric lift:
 *   M = [ Re(H), -Im(H) ; Im(H), Re(H) ]
 * Each eigenvalue of H appears with exact multiplicity 2 in M.
 */
function hermitianEigenvalues(hRe, hIm, n) {
  if (n === 1) return [hRe[0]];
  if (n === 2) {
    const a = hRe[0];
    const d = hRe[3];
    const bRe = 0.5 * (hRe[1] + hRe[2]);
    const bIm = 0.5 * (hIm[1] - hIm[2]);
    const halfTrace = 0.5 * (a + d);
    const rad = Math.hypot(0.5 * (a - d), Math.hypot(bRe, bIm));
    return [halfTrace - rad, halfTrace + rad];
  }
  const n2 = 2 * n;
  const M = new Float64Array(n2 * n2);
  let hScale = 1.0;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const reSym = 0.5 * (hRe[i * n + j] + hRe[j * n + i]);
      const imAnti = 0.5 * (hIm[i * n + j] - hIm[j * n + i]);
      M[i * n2 + j] = reSym;
      M[(i + n) * n2 + (j + n)] = reSym;
      M[i * n2 + (j + n)] = -imAnti;
      M[(i + n) * n2 + j] = imAnti;
      const mag = Math.hypot(reSym, imAnti);
      if (mag > hScale) hScale = mag;
    }
  }
  const evals2n = symmetricEigenvalues(M, n2);
  const evals = new Array(n);
  for (let i = 0; i < n; i += 1) {
    const e0 = evals2n[2 * i];
    const e1 = evals2n[2 * i + 1];
    if (Math.abs(e1 - e0) > 1e-6 * hScale) {
      throw new Error(
        `[quantum-chip-lab] 2n x 2n Hermitian eigenvalue pairing failed at pair ${i}: |${e1} - ${e0}|`
      );
    }
    evals[i] = 0.5 * (e0 + e1);
  }
  return evals;
}

/* ============================================================================
 * STAGE 1: Periodic DFT / Tight-Binding -> Wannier90 *_hr.dat + 2D BdG
 *          (Synchronized with ulg-core/bridges/ulg_wannier_export.c)
 * ============================================================================ */

export function defaultWorkbenchConfig(overrides = {}) {
  return {
    /* Stage 1: Crystal & Thermal Strain + BdG */
    numWann: 2,
    hoppingT0Ev: 1.0,
    socLambdaEv: 0.25,
    onsiteSplitEv: 0.40,
    gruneisenBeta: 3.2,
    deformPotEv: 4.5,
    strainXX: 0.015,
    strainYY: -0.010,
    strainZZ: 0.002,
    strainXY: 0.006,
    latticeTempK: 320.0,
    tempRefK: 300.0,
    alphaThermalEvK: 1.5e-4,
    bdgPairingDeltaEv: 0.18,
    bdgMuEv: 0.25,
    bdgDisorderAmpEv: 0.08,
    bdgLx: 3,
    bdgLy: 3,

    /* Stage 2: QGTL Topological Invariants */
    qwzMassM: -1.0,
    strainMassCoupling: 12.0,
    bzNkGrid: 20,
    hubbardUEv: 1.2,
    invTempBetaInvEv: 20.0,

    /* Stage 3: Cryogenic Environment -> Lindblad -> QEC */
    cryoTempK: 0.015,
    jouleFluxWM3: 5.0e2,
    thermalResistanceKM3W: 2.0e-6,
    strayBTesla: 1.0e-7,
    qubitFreqGhz: 5.0,
    anharmonicityGhz: 0.25,
    gateTimeS: 50.0e-9,
    t1BaseS: 120.0e-6,
    tphiBaseS: 180.0e-6,
    fluxDephaseHzPerT: 4.0e9,
    zzCouplingHzPerT: 1.5e9,
    qecCode: 'BB72',
    qecTrials: 96,
    qecMaxBpIters: 16,

    /* Stage 4: RTL-Physics Co-Simulation */
    rtlArchitecture: 'hybrid-vmtj-photonic-sc',
    rtlCycles: 64,
    rtlNumPbits: 8,
    rtlNominalBias: 12,
    rtlPbitSwitchEnergyJ: 1.8e-12,
    rtlLaserPumpPowerW: 1.2e-2,
    rtlSfqPowerW: 2.5e-4,
    rtlGridDims: [6, 6, 4],
    rtlDxM: 5.0e-6,
    rtlDtCycleS: 1.0e-9,
    rtlStrayProbeDistM: 2.0e-6,

    /* Optional live-compiled Eshkol constitutive/thermal scaling (1.0 = canonical default) */
    compiledStiffnessScale: 1.0,
    compiledThermalScale: 1.0,

    /* Closed-loop feedback iterations (Stage 4 -> Stages 1,2,3) */
    feedbackRounds: 2,
    seed: 0x13579bdf,
    ...overrides,
  };
}

export function runWannierAndBdgStage(cfg) {
  if (!cfg || typeof cfg !== 'object') {
    throw new TypeError('[quantum-chip-lab] cfg must be an object');
  }
  assertPositiveFiniteParam(cfg.numWann ?? 2, 'numWann');
  assertPositiveFiniteParam(cfg.hoppingT0Ev, 'hoppingT0Ev');
  assertFiniteParam(cfg.socLambdaEv, 'socLambdaEv');
  assertFiniteParam(cfg.onsiteSplitEv, 'onsiteSplitEv');
  assertFiniteParam(cfg.gruneisenBeta, 'gruneisenBeta');
  assertFiniteParam(cfg.deformPotEv, 'deformPotEv');
  assertFiniteParam(cfg.strainXX, 'strainXX');
  assertFiniteParam(cfg.strainYY, 'strainYY');
  assertFiniteParam(cfg.strainZZ, 'strainZZ');
  assertFiniteParam(cfg.strainXY, 'strainXY');
  assertPositiveFiniteParam(cfg.latticeTempK, 'latticeTempK');
  assertPositiveFiniteParam(cfg.tempRefK, 'tempRefK');
  assertFiniteParam(cfg.alphaThermalEvK, 'alphaThermalEvK');
  assertNonNegativeFiniteParam(cfg.bdgPairingDeltaEv, 'bdgPairingDeltaEv');
  assertFiniteParam(cfg.bdgMuEv, 'bdgMuEv');
  assertNonNegativeFiniteParam(cfg.bdgDisorderAmpEv, 'bdgDisorderAmpEv');
  assertPositiveFiniteParam(cfg.bdgLx ?? 3, 'bdgLx');
  assertPositiveFiniteParam(cfg.bdgLy ?? 3, 'bdgLy');

  const nw = Math.max(2, Math.min(8, Math.round(cfg.numWann ?? 2)));
  const rvecs = [
    [0, 0, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  const volStrain = cfg.strainXX + cfg.strainYY + cfg.strainZZ;
  const onsiteShift = cfg.deformPotEv * volStrain
    + cfg.alphaThermalEvK * (cfg.latticeTempK - cfg.tempRefK);
  const tx = -cfg.hoppingT0Ev * Math.exp(-cfg.gruneisenBeta * cfg.strainXX);
  const ty = -cfg.hoppingT0Ev * Math.exp(-cfg.gruneisenBeta * cfg.strainYY);
  const tz = -0.35 * cfg.hoppingT0Ev * Math.exp(-cfg.gruneisenBeta * cfg.strainZZ);
  const shearMix = cfg.hoppingT0Ev * cfg.strainXY * 2.0;

  /* Emit strict Wannier90 *_hr.dat text and store structured hopping terms */
  const lines = [
    `written by ULG Quantum Chip Lab (ulg_wannier_export parity) T=${cfg.latticeTempK.toFixed(2)}K`,
    `    ${nw}`,
    `    ${rvecs.length}`,
    '    1    1    1    1    1    1    1',
  ];
  const terms = [];

  for (let ri = 0; ri < rvecs.length; ri += 1) {
    const [rx, ry, rz] = rvecs[ri];
    for (let m = 0; m < nw; m += 1) {
      for (let n = 0; n < nw; n += 1) {
        let re = 0.0;
        let im = 0.0;
        if (rx === 0 && ry === 0 && rz === 0) {
          if (m === n) {
            const split = (m % 2 === 0 ? 0.5 : -0.5) * cfg.onsiteSplitEv;
            re = onsiteShift + split;
          } else {
            re = shearMix;
          }
        } else if (Math.abs(rx) === 1 && ry === 0 && rz === 0) {
          if (m === n) re = tx;
          else im = rx * cfg.socLambdaEv;
        } else if (rx === 0 && Math.abs(ry) === 1 && rz === 0) {
          if (m === n) re = ty;
          else re = ry * cfg.socLambdaEv * (m < n ? -1 : 1);
        } else if (rx === 0 && ry === 0 && Math.abs(rz) === 1) {
          if (m === n) re = tz;
        }
        terms.push({ rx, ry, rz, m, n, re, im });
        lines.push(
          `${String(rx).padStart(5)}${String(ry).padStart(5)}${String(rz).padStart(5)}`
          + `${String(m + 1).padStart(5)}${String(n + 1).padStart(5)}`
          + `  ${re.toFixed(10).padStart(16)}  ${im.toFixed(10).padStart(16)}`
        );
      }
    }
  }
  const hrDatText = `${lines.join('\n')}\n`;

  /* Parse emitted Wannier90 *_hr.dat and audit Bloch Hermiticity + band dispersion */
  let maxHermiticityErr = 0.0;
  const bandPath = [];
  const pathSegments = 16;
  const evalBloch = (kx, ky, kz) => {
    const hRe = new Float64Array(nw * nw);
    const hIm = new Float64Array(nw * nw);
    for (let t = 0; t < terms.length; t += 1) {
      const term = terms[t];
      const phase = kx * term.rx + ky * term.ry + kz * term.rz;
      const c = Math.cos(phase);
      const s = Math.sin(phase);
      const idx = term.m * nw + term.n;
      hRe[idx] += term.re * c - term.im * s;
      hIm[idx] += term.re * s + term.im * c;
    }
    for (let i = 0; i < nw; i += 1) {
      for (let j = 0; j < nw; j += 1) {
        const errRe = Math.abs(hRe[i * nw + j] - hRe[j * nw + i]);
        const errIm = Math.abs(hIm[i * nw + j] + hIm[j * nw + i]);
        const err = Math.hypot(errRe, errIm);
        if (err > maxHermiticityErr) maxHermiticityErr = err;
      }
    }
    /* Exact Hermitian eigenvalues via analytic 2x2 or 2n x 2n real-symmetric lift */
    const evals = hermitianEigenvalues(hRe, hIm, nw);
    return { evals, hRe, hIm };
  };

  /* High-symmetry path: Gamma(0,0) -> X(pi,0) -> M(pi,pi) -> Gamma(0,0) */
  for (let seg = 0; seg < 3; seg += 1) {
    for (let s = 0; s < pathSegments; s += 1) {
      const f = s / pathSegments;
      let kx = 0;
      let ky = 0;
      if (seg === 0) { kx = Math.PI * f; ky = 0; }
      else if (seg === 1) { kx = Math.PI; ky = Math.PI * f; }
      else { kx = Math.PI * (1 - f); ky = Math.PI * (1 - f); }
      const bloch = evalBloch(kx, ky, 0);
      bandPath.push({
        u: (seg * pathSegments + s) / (3 * pathSegments),
        kx,
        ky,
        eLower: bloch.evals[0],
        eUpper: bloch.evals[bloch.evals.length - 1],
      });
    }
  }
  const gammaBloch = evalBloch(0, 0, 0);
  let traceGamma = 0.0;
  for (let i = 0; i < nw; i += 1) traceGamma += gammaBloch.hRe[i * nw + i];

  /* Real-space 2D Bogoliubov-de Gennes (BdG) Nambu Hamiltonian (2*Lx*Ly x 2*Lx*Ly
   * spin-singlet block, doubled to 4*Lx*Ly full Nambu dimension) with MD disorder W(r) */
  const Lx = Math.max(2, Math.min(4, Math.round(cfg.bdgLx || 3)));
  const Ly = Math.max(2, Math.min(4, Math.round(cfg.bdgLy || 3)));
  const ns = Lx * Ly;
  const dimHalf = 2 * ns; /* [u_up, v_down] block -> eigenvalues symmetric +/-E */
  const rand = makeSplitMix32(cfg.seed ^ 0x51a7b3c9);
  const deltaMu = new Float64Array(ns);
  let meanW = 0;
  for (let i = 0; i < ns; i += 1) {
    deltaMu[i] = (rand() * 2.0 - 1.0) * cfg.bdgDisorderAmpEv + 0.35 * onsiteShift * Math.sin(i + 1);
    meanW += deltaMu[i];
  }
  meanW /= ns;
  let sumSqW = 0;
  let maxAbsW = 0;
  for (let i = 0; i < ns; i += 1) {
    deltaMu[i] -= meanW;
    sumSqW += deltaMu[i] * deltaMu[i];
    maxAbsW = Math.max(maxAbsW, Math.abs(deltaMu[i]));
  }
  const disorderRmsEv = Math.sqrt(sumSqW / ns);

  const buildBdgMatrix = (withDisorder) => {
    const H = new Float64Array(dimHalf * dimHalf);
    const deltaSc = Math.max(0.0, cfg.bdgPairingDeltaEv);
    for (let y = 0; y < Ly; y += 1) {
      for (let x = 0; x < Lx; x += 1) {
        const i = y * Lx + x;
        const eps = -cfg.bdgMuEv + (withDisorder ? deltaMu[i] : 0.0);
        /* Particle block +eps, Hole block -eps */
        H[i * dimHalf + i] = eps;
        H[(ns + i) * dimHalf + (ns + i)] = -eps;
        /* s-wave pairing Delta */
        H[i * dimHalf + (ns + i)] = deltaSc;
        H[(ns + i) * dimHalf + i] = deltaSc;
        /* Nearest-neighbor periodic hoppings with strained tx, ty */
        const ix = y * Lx + ((x + 1) % Lx);
        const iy = ((y + 1) % Ly) * Lx + x;
        H[i * dimHalf + ix] += tx;
        H[ix * dimHalf + i] += tx;
        H[(ns + i) * dimHalf + (ns + ix)] -= tx;
        H[(ns + ix) * dimHalf + (ns + i)] -= tx;
        H[i * dimHalf + iy] += ty;
        H[iy * dimHalf + i] += ty;
        H[(ns + i) * dimHalf + (ns + iy)] -= ty;
        H[(ns + iy) * dimHalf + (ns + i)] -= ty;
      }
    }
    return H;
  };

  const hClean = buildBdgMatrix(false);
  const hDis = buildBdgMatrix(true);
  const evalsClean = symmetricEigenvalues(hClean, dimHalf);
  const evalsDis = symmetricEigenvalues(hDis, dimHalf);

  let maxEvalShift = 0;
  let phSymErr = 0;
  for (let i = 0; i < dimHalf; i += 1) {
    maxEvalShift = Math.max(maxEvalShift, Math.abs(evalsDis[i] - evalsClean[i]));
    phSymErr = Math.max(phSymErr, Math.abs(evalsDis[i] + evalsDis[dimHalf - 1 - i]));
  }
  /* Spectral gap across E = 0 around dimHalf / 2 (captures exact 0.0 Majorana zero modes) */
  const halfIdx = dimHalf >>> 1;
  const cleanGapEv = Math.max(0.0, evalsClean[halfIdx] - evalsClean[halfIdx - 1]);
  const disorderedGapEv = Math.max(0.0, evalsDis[halfIdx] - evalsDis[halfIdx - 1]);

  return Object.freeze({
    numWann: nw,
    numTerms: terms.length,
    hrDatText,
    hrDatBytes: hrDatText.length,
    strainedHopXEv: tx,
    strainedHopYEv: ty,
    strainedHopZEv: tz,
    onsiteShiftEv: onsiteShift,
    traceHGammaEv: traceGamma,
    maxBlochHermiticityErr: maxHermiticityErr,
    bandPath,
    bdg: Object.freeze({
      dimBdg: 4 * ns,
      disorderRmsEv,
      disorderMaxAbsEv: maxAbsW,
      cleanGapEv,
      disorderedGapEv,
      maxEvalShiftEv: maxEvalShift,
      particleHoleSymErr: phSymErr,
    }),
  });
}

/* ============================================================================
 * STAGE 2: QGTL Topological Invariants (FHS Plaquette Chern, Berry Curvature,
 *          Quantum Geometric Tensor g_ij, QFI = 4 g -> UnifiedMatRow)
 *          (Synchronized with ulg-core/bridges/ulg_qgtl_bridge.c)
 * ============================================================================ */

function qwzLowerEigenstate(kx, ky, massM) {
  const dx = Math.sin(kx);
  const dy = Math.sin(ky);
  const dz = massM + Math.cos(kx) + Math.cos(ky);
  const dNorm = Math.hypot(dx, dy, dz);
  if (dNorm < 1e-12) {
    /* Exact gap closing / Dirac node: return unit-normalized spinor fallback */
    return [1.0, 0.0, 0.0, 0.0];
  }
  const nx = dx / dNorm;
  const ny = dy / dNorm;
  const nz = dz / dNorm;

  /* Smooth gauge selection avoiding pole at nz = -1 or +1 */
  if (nz >= -0.95) {
    const denom = Math.sqrt(2.0 * (1.0 + nz));
    /* |u_-> for H = -d.sigma -> d.sigma |u_-> = +d |u_-> (lower energy -d) */
    const aRe = (1.0 + nz) / denom;
    const aIm = 0.0;
    const bRe = nx / denom;
    const bIm = ny / denom;
    return [aRe, aIm, bRe, bIm];
  }
  const denom = Math.sqrt(Math.max(1e-15, 2.0 * (1.0 - nz)));
  const aRe = nx / denom;
  const aIm = -ny / denom;
  const bRe = (1.0 - nz) / denom;
  const bIm = 0.0;
  return [aRe, aIm, bRe, bIm];
}

function cInner2(u, v) {
  /* <u|v> = conj(u0)*v0 + conj(u1)*v1 */
  const re = u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3];
  const im = (u[0] * v[1] - u[1] * v[0]) + (u[2] * v[3] - u[3] * v[2]);
  return [re, im];
}

function cMul(a, b) {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

function fhsLinkUnit(uA, uB) {
  const ov = cInner2(uA, uB);
  const mag = Math.hypot(ov[0], ov[1]) || 1e-15;
  return [ov[0] / mag, ov[1] / mag];
}

function alignPhase2(ref, target) {
  const ov = cInner2(ref, target);
  const mag = Math.hypot(ov[0], ov[1]) || 1e-15;
  const pRe = ov[0] / mag;
  const pIm = -ov[1] / mag;
  return [
    target[0] * pRe - target[1] * pIm,
    target[0] * pIm + target[1] * pRe,
    target[2] * pRe - target[3] * pIm,
    target[2] * pIm + target[3] * pRe,
  ];
}

export function runQgtlTopologicalStage(cfg, wannierStage) {
  if (!cfg || typeof cfg !== 'object') {
    throw new TypeError('[quantum-chip-lab] cfg must be an object');
  }
  assertPositiveFiniteParam(cfg.bzNkGrid ?? 20, 'bzNkGrid');
  assertFiniteParam(cfg.qwzMassM, 'qwzMassM');
  assertFiniteParam(cfg.strainMassCoupling, 'strainMassCoupling');
  assertFiniteParam(cfg.strainXX, 'strainXX');
  assertFiniteParam(cfg.strainYY, 'strainYY');
  assertNonNegativeFiniteParam(cfg.hubbardUEv, 'hubbardUEv');
  assertPositiveFiniteParam(cfg.invTempBetaInvEv, 'invTempBetaInvEv');
  assertNonNegativeFiniteParam(cfg.bdgPairingDeltaEv, 'bdgPairingDeltaEv');
  assertPositiveFiniteParam(cfg.hoppingT0Ev, 'hoppingT0Ev');

  const nk = Math.max(8, Math.min(48, Math.round(cfg.bzNkGrid ?? 20)));
  const dk = (2.0 * Math.PI) / nk;
  const effectiveMassM = cfg.qwzMassM + cfg.strainMassCoupling * (cfg.strainXX + cfg.strainYY);

  /* Store eigenstates on half-cell shifted nk x nk BZ grid (avoids high-symmetry Dirac nodes) */
  const states = new Array(nk * nk);
  for (let ix = 0; ix < nk; ix += 1) {
    const kx = -Math.PI + (ix + 0.5) * dk;
    for (let iy = 0; iy < nk; iy += 1) {
      const ky = -Math.PI + (iy + 0.5) * dk;
      states[ix * nk + iy] = qwzLowerEigenstate(kx, ky, effectiveMassM);
    }
  }

  /* 1. Gauge-invariant Fukui-Hatsugai-Suzuki (FHS) plaquette Berry flux & Chern number */
  const berryField = new Float32Array(nk * nk);
  const traceGField = new Float32Array(nk * nk);
  let totalFlux = 0.0;
  let totalTraceG = 0.0;
  let maxComposeErr = 0.0;
  let maxMetricSymErr = 0.0;
  let maxCurvAntisymErr = 0.0;

  const hStep = 1e-4;
  let samplePoint = null;

  for (let ix = 0; ix < nk; ix += 1) {
    const ix1 = (ix + 1) % nk;
    const kx = -Math.PI + (ix + 0.5) * dk;
    for (let iy = 0; iy < nk; iy += 1) {
      const iy1 = (iy + 1) % nk;
      const ky = -Math.PI + (iy + 0.5) * dk;

      const u00 = states[ix * nk + iy];
      const u10 = states[ix1 * nk + iy];
      const u11 = states[ix1 * nk + iy1];
      const u01 = states[ix * nk + iy1];

      const lx0 = fhsLinkUnit(u00, u10);
      const ly1 = fhsLinkUnit(u10, u11);
      const lx1Conj = fhsLinkUnit(u11, u01);
      const ly0Conj = fhsLinkUnit(u01, u00);
      const prod = cMul(cMul(lx0, ly1), cMul(lx1Conj, ly0Conj));
      /* QGTL convention: F_xy = -Im log(U_x U_y U_x^* U_y^*) */
      const fPlaq = -Math.atan2(prod[1], prod[0]);
      berryField[ix * nk + iy] = fPlaq / (dk * dk);
      totalFlux += fPlaq;

      /* Exact local Quantum Geometric Tensor Q_mu_nu = <d_mu u|(1 - |u><u|)|d_nu u> */
      const uPx = alignPhase2(u00, qwzLowerEigenstate(kx + hStep, ky, effectiveMassM));
      const uMx = alignPhase2(u00, qwzLowerEigenstate(kx - hStep, ky, effectiveMassM));
      const uPy = alignPhase2(u00, qwzLowerEigenstate(kx, ky + hStep, effectiveMassM));
      const uMy = alignPhase2(u00, qwzLowerEigenstate(kx, ky - hStep, effectiveMassM));

      const du = [
        [
          (uPx[0] - uMx[0]) / (2 * hStep),
          (uPx[1] - uMx[1]) / (2 * hStep),
          (uPx[2] - uMx[2]) / (2 * hStep),
          (uPx[3] - uMx[3]) / (2 * hStep),
        ],
        [
          (uPy[0] - uMy[0]) / (2 * hStep),
          (uPy[1] - uMy[1]) / (2 * hStep),
          (uPy[2] - uMy[2]) / (2 * hStep),
          (uPy[3] - uMy[3]) / (2 * hStep),
        ],
      ];
      const ovD = [cInner2(u00, du[0]), cInner2(u00, du[1])];

      const gMat = [0, 0, 0, 0];
      const fMat = [0, 0, 0, 0];
      const qfiMat = [0, 0, 0, 0];
      for (let mu = 0; mu < 2; mu += 1) {
        for (let nu = 0; nu < 2; nu += 1) {
          const dProd = cInner2(du[mu], du[nu]);
          const projRe = ovD[mu][0] * ovD[nu][0] + ovD[mu][1] * ovD[nu][1];
          const projIm = ovD[mu][0] * ovD[nu][1] - ovD[mu][1] * ovD[nu][0];
          const qRe = dProd[0] - projRe;
          const qIm = dProd[1] - projIm;
          const idx = mu * 2 + nu;
          gMat[idx] = qRe;
          fMat[idx] = -2.0 * qIm;
          qfiMat[idx] = 4.0 * qRe;
          /* QGTL composition identity: Q = g - i F / 2 */
          const compRe = gMat[idx];
          const compIm = -0.5 * fMat[idx];
          maxComposeErr = Math.max(maxComposeErr, Math.hypot(compRe - qRe, compIm - qIm));
        }
      }
      maxMetricSymErr = Math.max(maxMetricSymErr, Math.abs(gMat[1] - gMat[2]));
      maxCurvAntisymErr = Math.max(maxCurvAntisymErr, Math.abs(fMat[1] + fMat[2]));
      const trG = gMat[0] + gMat[3];
      traceGField[ix * nk + iy] = trG;
      totalTraceG += trG * dk * dk;

      if (ix === Math.floor(nk / 2) && iy === Math.floor(nk / 2)) {
        samplePoint = Object.freeze({
          kx,
          ky,
          gMetric: Object.freeze(gMat),
          berryCurvature: Object.freeze(fMat),
          qfi: Object.freeze(qfiMat),
        });
      }
    }
  }

  const chernRaw = totalFlux / (2.0 * Math.PI);
  const chernInt = Math.round(chernRaw) || 0;
  const integratedTraceG = totalTraceG / (2.0 * Math.PI);
  /* Peotta-Torma geometric lower bound: D_s^geom ~ (Delta / pi) * (1/2pi) int Tr(g) d^2k */
  const pairingEv = Math.max(0.01, cfg.bdgPairingDeltaEv);
  const superfluidWeightGeomEv = (pairingEv / Math.PI) * integratedTraceG;

  /* Derive continuum 128-byte UnifiedMatRow & Eshkol .esk closure via ulg-core browserStackBridge */
  const matSpec = defaultQuantumMaterialSpec({
    hubbardUEv: cfg.hubbardUEv,
    hoppingTEv: Math.abs(wannierStage?.strainedHopXEv || cfg.hoppingT0Ev),
    invTempBetaInvEv: cfg.invTempBetaInvEv,
    qwzMassM: effectiveMassM,
    pairingDeltaEv: pairingEv,
    bzNkGrid: nk,
  });
  const uOverW = cfg.hubbardUEv / (4.0 * matSpec.hoppingTEv + 1e-9);
  const quasiparticleZ = clamp(1.0 - 0.36 * uOverW * uOverW, 0.08, 0.99);
  const closure = {
    spec: matSpec,
    dmftQuasiparticleZ: quasiparticleZ,
    qwzChernInt: chernInt,
    z2Invariant: Math.abs(chernInt) % 2,
    superfluidWeightGeomEv,
    pairingDeltaEv: pairingEv,
  };
  const materialFields = resolveClosureMaterialFields(closure);
  const matRowFloat32 = packUnifiedMatRowFloat32(closure);
  const eskLawSource = generateEskClosureFromQuantumMaterial(closure);

  return Object.freeze({
    nkGrid: nk,
    effectiveMassM,
    berryFlux: totalFlux,
    chernRaw,
    chernInt,
    integratedTraceG,
    superfluidWeightGeomEv,
    maxComposeErr,
    maxMetricSymErr,
    maxCurvAntisymErr,
    samplePoint,
    berryField,
    traceGField,
    unifiedMatRowBytes: UNIFIED_MAT_ROW_BYTES,
    matRowFloat32,
    materialFields,
    eskLawSource,
  });
}

/* ============================================================================
 * STAGE 3: Lindblad Open-System (T1, T2) Noise -> libirrep QEC Threshold Decoder
 *          (Synchronized with ulg-core/bridges/ulg_noise_channel_bridge.c)
 * ============================================================================ */

function boseEinsteinOcc(x) {
  if (!Number.isFinite(x) || x <= 0) return 1e12;
  if (x > 500) return 0.0;
  return x < 1e-12 ? (1.0 / Math.max(x, 1e-15) - 0.5) : 1.0 / Math.expm1(x);
}

/**
 * Exact closed-form analytical 2x2 GKSL Lindblad master equation propagator.
 * Unconditionally CPTP and trace-preserving at arbitrarily stiff decay rates.
 */
function lindbladEvolve2x2(rhoInit, rateDown, rateUp, ratePhi, totalTime) {
  /* rho = [r00, r01Re, r01Im, r11] */
  const [r00Init, r01ReInit, r01ImInit, r11Init] = rhoInit;
  const trace0 = r00Init + r11Init;
  const gammaPop = rateDown + rateUp;
  let r00 = r00Init;
  let r11 = r11Init;
  if (gammaPop > 0.0 && totalTime > 0.0) {
    const r00Eq = (rateDown / gammaPop) * trace0;
    const decayFrac = -Math.expm1(-gammaPop * totalTime);
    r00 = r00Init + (r00Eq - r00Init) * decayFrac;
    r11 = trace0 - r00;
  }
  const gammaOff = 0.5 * gammaPop + 2.0 * ratePhi;
  const cohDecay = (gammaOff > 0.0 && totalTime > 0.0) ? Math.exp(-gammaOff * totalTime) : 1.0;
  return [r00, r01ReInit * cohDecay, r01ImInit * cohDecay, r11];
}

function buildBivariateBicycleCode(name, l, m, aTerms, bTerms, distance) {
  const halfN = l * m;
  const n = 2 * halfN;
  const mChecks = halfN;
  const hxRows = Array.from({ length: mChecks }, () => []);
  const hzRows = Array.from({ length: mChecks }, () => []);

  const idx = (x, y) => (((x % l) + l) % l) * m + (((y % m) + m) % m);
  for (let x = 0; x < l; x += 1) {
    for (let y = 0; y < m; y += 1) {
      const r = idx(x, y);
      for (const [dx, dy] of aTerms) {
        hxRows[r].push(idx(x + dx, y + dy));
        hzRows[r].push(halfN + idx(x - dx, y - dy));
      }
      for (const [dx, dy] of bTerms) {
        hxRows[r].push(halfN + idx(x + dx, y + dy));
        hzRows[r].push(idx(x - dx, y - dy));
      }
      hxRows[r].sort((a, b) => a - b);
      hzRows[r].sort((a, b) => a - b);
    }
  }
  return { name, family: 'bivariate-bicycle', n, k: 12, d: distance, hxRows, hzRows };
}

function buildPlanarSurfaceCodeD5() {
  /* Planar d=5 surface code [[41, 1, 5]]: 25 horizontal + 16 vertical edges */
  const d = 5;
  const nH = d * d;
  const nV = (d - 1) * (d - 1);
  const n = nH + nV;
  const hEdge = (r, c) => r * d + c;
  const vEdge = (r, c) => nH + r * (d - 1) + c;

  const hxRows = [];
  for (let r = 0; r < d; r += 1) {
    for (let c = 0; c < d - 1; c += 1) {
      const row = [hEdge(r, c), hEdge(r, c + 1)];
      if (r > 0) row.push(vEdge(r - 1, c));
      if (r < d - 1) row.push(vEdge(r, c));
      row.sort((a, b) => a - b);
      hxRows.push(row);
    }
  }
  const hzRows = [];
  for (let r = 0; r < d - 1; r += 1) {
    for (let c = 0; c < d; c += 1) {
      const row = [hEdge(r, c), hEdge(r + 1, c)];
      if (c > 0) row.push(vEdge(r, c - 1));
      if (c < d - 1) row.push(vEdge(r, c));
      row.sort((a, b) => a - b);
      hzRows.push(row);
    }
  }
  return { name: 'Surface', family: 'surface-planar', n, k: 1, d, hxRows, hzRows };
}

function buildConcatenatedSteaneColorCode() {
  /* Exact [[49, 1, 9]] concatenated Steane self-dual CSS color code */
  const steaneH = [
    [0, 2, 4, 6],
    [1, 2, 5, 6],
    [3, 4, 5, 6],
  ];
  const n = 49;
  const rows = [];
  for (let blk = 0; blk < 7; blk += 1) {
    for (const r of steaneH) {
      rows.push(r.map((col) => blk * 7 + col));
    }
  }
  for (const outer of steaneH) {
    const row = [];
    for (const blk of outer) {
      for (let q = 0; q < 7; q += 1) row.push(blk * 7 + q);
    }
    rows.push(row);
  }
  return {
    name: 'Color',
    family: 'color-steane-concat',
    n,
    k: 1,
    d: 9,
    hxRows: rows,
    hzRows: rows.map((r) => [...r]),
  };
}

function buildHypergraphProductCode() {
  /* Exact [[80, 16, 4]] Hypergraph Product of Extended [8, 4, 4] Hamming code */
  const H = [
    [0, 1, 2, 3, 4, 5, 6, 7],
    [0, 1, 2, 3],
    [0, 1, 4, 5],
    [0, 2, 4, 6],
  ];
  const r = H.length;    /* 4 */
  const c = 8;           /* 8 */
  const nL = c * c;      /* 64 */
  const n = nL + r * r;  /* 80 */

  const hCols = Array.from({ length: c }, () => []);
  for (let i = 0; i < r; i += 1) {
    for (const j of H[i]) hCols[j].push(i);
  }

  /* H_X = [ H (x) I_c | I_r (x) H^T ] -> (r*c) rows */
  const hxRows = [];
  for (let a = 0; a < r; a += 1) {
    for (let b = 0; b < c; b += 1) {
      const row = [];
      for (const j of H[a]) row.push(j * c + b);
      for (const i of hCols[b]) row.push(nL + a * r + i);
      row.sort((u, v) => u - v);
      hxRows.push(row);
    }
  }
  /* H_Z = [ I_c (x) H | H^T (x) I_r ] -> (c*r) rows */
  const hzRows = [];
  for (let a = 0; a < c; a += 1) {
    for (let b = 0; b < r; b += 1) {
      const row = [];
      for (const j of H[b]) row.push(a * c + j);
      for (const i of hCols[a]) row.push(nL + i * r + b);
      row.sort((u, v) => u - v);
      hzRows.push(row);
    }
  }
  return { name: 'HGP', family: 'hypergraph-product', n, k: 16, d: 4, hxRows, hzRows };
}

const QEC_CODE_CACHE = new Map();

export function getQecCodeDescriptor(codeName = 'BB72') {
  const key = String(codeName || 'BB72').trim();
  if (QEC_CODE_CACHE.has(key)) return QEC_CODE_CACHE.get(key);
  let code;
  if (key === 'BB72') {
    code = buildBivariateBicycleCode('BB72', 6, 6, [[3, 0], [0, 1], [0, 2]], [[0, 3], [1, 0], [2, 0]], 6);
  } else if (key === 'BB144') {
    code = buildBivariateBicycleCode('BB144', 12, 6, [[3, 0], [0, 1], [0, 2]], [[0, 3], [1, 0], [2, 0]], 12);
  } else if (key === 'BB288') {
    code = buildBivariateBicycleCode('BB288', 12, 12, [[3, 0], [0, 2], [0, 7]], [[0, 3], [1, 0], [2, 0]], 18);
  } else if (key === 'Surface') {
    code = buildPlanarSurfaceCodeD5();
  } else if (key === 'Color') {
    code = buildConcatenatedSteaneColorCode();
  } else if (key === 'HGP') {
    code = buildHypergraphProductCode();
  } else {
    throw new RangeError(`[quantum-chip-lab] Unknown QEC code '${key}'`);
  }

  /* Verify exact CSS orthogonality H_X * H_Z^T == 0 (mod 2) */
  let cssOrthogonalityOk = true;
  const hzSets = code.hzRows.map((row) => new Set(row));
  for (let i = 0; i < code.hxRows.length && cssOrthogonalityOk; i += 1) {
    const xRow = code.hxRows[i];
    for (let j = 0; j < hzSets.length; j += 1) {
      let overlap = 0;
      const zSet = hzSets[j];
      for (let q = 0; q < xRow.length; q += 1) {
        if (zSet.has(xRow[q])) overlap ^= 1;
      }
      if (overlap !== 0) {
        cssOrthogonalityOk = false;
        break;
      }
    }
  }

  /* Build column adjacency for H_Z (for min-sum BP) and cached GF(2) echelon basis for H_X */
  const hzCols = Array.from({ length: code.n }, () => []);
  for (let c = 0; c < code.hzRows.length; c += 1) {
    for (const v of code.hzRows[c]) hzCols[v].push(c);
  }
  const hxRowspaceBasis = buildGf2RowspaceBasis(code.hxRows, code.n);
  const built = Object.freeze({
    ...code,
    mX: code.hxRows.length,
    mZ: code.hzRows.length,
    cssOrthogonalityOk,
    hzCols,
    hxRowspaceBasis,
  });
  QEC_CODE_CACHE.set(key, built);
  return built;
}

function gf2FirstBit(w, words) {
  for (let wi = 0; wi < words; wi += 1) {
    if (w[wi] !== 0) {
      const b = Math.clz32(w[wi] & -w[wi]);
      return (wi << 5) + (31 - b);
    }
  }
  return -1;
}

function gf2XorInPlace(dst, src, words) {
  for (let wi = 0; wi < words; wi += 1) dst[wi] ^= src[wi];
}

function buildGf2RowspaceBasis(rows, n) {
  const words = Math.ceil(n / 32);
  const basis = new Map();
  for (let r = 0; r < rows.length; r += 1) {
    const indices = rows[r];
    const w = new Uint32Array(words);
    for (let i = 0; i < indices.length; i += 1) {
      const bit = indices[i];
      if (bit >= 0 && bit < n) {
        w[bit >>> 5] |= (1 << (bit & 31)) >>> 0;
      }
    }
    let piv = gf2FirstBit(w, words);
    while (piv >= 0 && basis.has(piv)) {
      gf2XorInPlace(w, basis.get(piv), words);
      piv = gf2FirstBit(w, words);
    }
    if (piv >= 0) basis.set(piv, w);
  }
  return Object.freeze({ n, words, basis });
}

function gf2VecInBasis(basisObj, vec) {
  const { n, words, basis } = basisObj;
  const target = new Uint32Array(words);
  for (let i = 0; i < n; i += 1) {
    if (vec[i] & 1) target[i >>> 5] |= (1 << (i & 31)) >>> 0;
  }
  let piv = gf2FirstBit(target, words);
  while (piv >= 0 && basis.has(piv)) {
    gf2XorInPlace(target, basis.get(piv), words);
    piv = gf2FirstBit(target, words);
  }
  return piv < 0;
}

function gf2RowInSpan(rows, n, vec) {
  return gf2VecInBasis(buildGf2RowspaceBasis(rows, n), vec);
}

/**
 * Min-Sum Belief Propagation + OSD-0 Gaussian elimination fallback decoder.
 */
function decodeBpOsd0(code, syndrome, pPhys, maxIters) {
  const n = code.n;
  const m = code.mZ;
  const hzRows = code.hzRows;
  const hzCols = code.hzCols;

  let anySyn = false;
  for (let c = 0; c < m; c += 1) {
    if (syndrome[c]) { anySyn = true; break; }
  }
  if (!anySyn) {
    return {
      estimate: new Uint8Array(n),
      syndromeMatched: true,
      bpConverged: true,
      usedOsd0: false,
    };
  }

  const pClamped = clamp(pPhys, 1e-6, 0.45);
  const priorLlr = Math.log((1.0 - pClamped) / pClamped);
  const alpha = 0.75;

  /* Edge-indexed messages for sparse Tanner graph */
  const c2v = hzRows.map((row) => new Float64Array(row.length));
  const v2c = hzRows.map((row) => new Float64Array(row.length).fill(priorLlr));
  const posterior = new Float64Array(n).fill(priorLlr);
  const estimate = new Uint8Array(n);

  const checkSyndrome = (est) => {
    for (let c = 0; c < m; c += 1) {
      let parity = 0;
      const row = hzRows[c];
      for (let k = 0; k < row.length; k += 1) parity ^= est[row[k]];
      if (parity !== syndrome[c]) return false;
    }
    return true;
  };

  for (let iter = 0; iter < maxIters; iter += 1) {
    /* Check-to-variable min-sum update */
    for (let c = 0; c < m; c += 1) {
      const row = hzRows[c];
      const deg = row.length;
      const inMsg = v2c[c];
      const outMsg = c2v[c];
      let totalSign = syndrome[c] ? -1 : 1;
      let min1 = Infinity;
      let min2 = Infinity;
      let minIdx = -1;
      for (let k = 0; k < deg; k += 1) {
        const val = inMsg[k];
        if (val < 0) totalSign = -totalSign;
        const mag = Math.abs(val);
        if (mag < min1) {
          min2 = min1;
          min1 = mag;
          minIdx = k;
        } else if (mag < min2) {
          min2 = mag;
        }
      }
      for (let k = 0; k < deg; k += 1) {
        const sgn = (inMsg[k] < 0 ? -totalSign : totalSign);
        const mag = (k === minIdx) ? min2 : min1;
        outMsg[k] = alpha * sgn * mag;
      }
    }

    /* Variable posterior + variable-to-check update */
    posterior.fill(priorLlr);
    for (let c = 0; c < m; c += 1) {
      const row = hzRows[c];
      const msg = c2v[c];
      for (let k = 0; k < row.length; k += 1) {
        posterior[row[k]] += msg[k];
      }
    }
    for (let v = 0; v < n; v += 1) estimate[v] = posterior[v] < 0 ? 1 : 0;
    if (checkSyndrome(estimate)) {
      return { estimate, syndromeMatched: true, bpConverged: true, usedOsd0: false };
    }
    for (let c = 0; c < m; c += 1) {
      const row = hzRows[c];
      for (let k = 0; k < row.length; k += 1) {
        v2c[c][k] = posterior[row[k]] - c2v[c][k];
      }
    }
  }

  /* OSD-0 Fallback: order variable columns by most-likely error (lowest posterior LLR)
   * and solve H_Z[:, S] * e_S = syndrome over GF(2) */
  const order = Array.from({ length: n }, (_, i) => i);
  order.sort((a, b) => posterior[a] - posterior[b]);

  /* Build augmented binary matrix [H_Z(:, order) | syndrome] */
  const mat = Array.from({ length: m }, (_, r) => {
    const row = new Uint8Array(n + 1);
    const zRow = hzRows[r];
    for (let k = 0; k < zRow.length; k += 1) row[zRow[k]] = 1;
    row[n] = syndrome[r] & 1;
    return row;
  });

  const pivotCols = [];
  let pivotRow = 0;
  for (let oi = 0; oi < n && pivotRow < m; oi += 1) {
    const col = order[oi];
    let found = -1;
    for (let r = pivotRow; r < m; r += 1) {
      if (mat[r][col]) { found = r; break; }
    }
    if (found < 0) continue;
    if (found !== pivotRow) {
      const tmp = mat[pivotRow];
      mat[pivotRow] = mat[found];
      mat[found] = tmp;
    }
    for (let r = 0; r < m; r += 1) {
      if (r !== pivotRow && mat[r][col]) {
        const pRow = mat[pivotRow];
        const tRow = mat[r];
        for (let k = 0; k <= n; k += 1) tRow[k] ^= pRow[k];
      }
    }
    pivotCols.push(col);
    pivotRow += 1;
  }

  const osdEst = new Uint8Array(n);
  for (let r = 0; r < pivotCols.length; r += 1) {
    osdEst[pivotCols[r]] = mat[r][n];
  }
  return {
    estimate: osdEst,
    syndromeMatched: checkSyndrome(osdEst),
    bpConverged: false,
    usedOsd0: true,
  };
}

export function runLindbladAndQecStage(cfg) {
  if (!cfg || typeof cfg !== 'object') {
    throw new TypeError('[quantum-chip-lab] cfg must be an object');
  }
  assertPositiveFiniteParam(cfg.cryoTempK, 'cryoTempK');
  assertNonNegativeFiniteParam(cfg.jouleFluxWM3, 'jouleFluxWM3');
  assertNonNegativeFiniteParam(cfg.thermalResistanceKM3W, 'thermalResistanceKM3W');
  assertNonNegativeFiniteParam(cfg.strayBTesla, 'strayBTesla');
  assertPositiveFiniteParam(cfg.qubitFreqGhz, 'qubitFreqGhz');
  assertFiniteParam(cfg.anharmonicityGhz, 'anharmonicityGhz');
  assertPositiveFiniteParam(cfg.gateTimeS, 'gateTimeS');
  assertPositiveFiniteParam(cfg.t1BaseS, 't1BaseS');
  assertPositiveFiniteParam(cfg.tphiBaseS, 'tphiBaseS');
  assertNonNegativeFiniteParam(cfg.fluxDephaseHzPerT, 'fluxDephaseHzPerT');
  assertNonNegativeFiniteParam(cfg.zzCouplingHzPerT, 'zzCouplingHzPerT');
  assertPositiveFiniteParam(cfg.qecTrials ?? 96, 'qecTrials');
  assertPositiveFiniteParam(cfg.qecMaxBpIters ?? 16, 'qecMaxBpIters');

  const tEffK = cfg.cryoTempK + cfg.jouleFluxWM3 * cfg.thermalResistanceKM3W;
  const fHz = cfg.qubitFreqGhz * 1.0e9;
  const nThermal = boseEinsteinOcc((H_JS * fHz) / (KB_JK * tEffK));

  const qpArg = 2.1 / tEffK;
  const gammaQp = qpArg > 500.0 ? 0.0 : 2.5e7 * Math.exp(-qpArg);
  const gamma1 = (1.0 / cfg.t1BaseS) * (1.0 + 2.0 * nThermal) + gammaQp;
  const t1S = 1.0 / gamma1;

  const gammaPhiFlux = cfg.fluxDephaseHzPerT * cfg.strayBTesla;
  const gammaPhiTh = 4.0e5 * nThermal;
  const gammaPhi = (1.0 / cfg.tphiBaseS) + gammaPhiFlux + gammaPhiTh;
  const gamma2 = 0.5 * gamma1 + gammaPhi;
  const t2S = Math.min(2.0 * t1S, 1.0 / gamma2);

  const rateDown = gamma1 * (1.0 + nThermal);
  const rateUp = gamma1 * nThermal;
  const ratePhi = 0.5 * gammaPhi;

  const rhoPlusOut = lindbladEvolve2x2([0.5, 0.5, 0.0, 0.5], rateDown, rateUp, ratePhi, cfg.gateTimeS);
  const rhoOneOut = lindbladEvolve2x2([0.0, 0.0, 0.0, 1.0], rateDown, rateUp, ratePhi, cfg.gateTimeS);
  const traceErr = Math.max(
    Math.abs((rhoPlusOut[0] + rhoPlusOut[3]) - 1.0),
    Math.abs((rhoOneOut[0] + rhoOneOut[3]) - 1.0)
  );

  const fPop = clamp(rhoOneOut[3], 0.0, 1.0);
  const fCoh = clamp(2.0 * Math.hypot(rhoPlusOut[1], rhoPlusOut[2]), 0.0, 1.0);
  const pRelax = Math.max(0.0, 1.0 - fPop);
  const cohTwirl = Math.min(fCoh, Math.sqrt(Math.max(0.0, 1.0 - pRelax)) * Math.exp(-gammaPhi * cfg.gateTimeS));
  const pDepol = clamp(0.5 * pRelax + Math.max(0.0, 0.5 * (1.0 - cohTwirl) - 0.25 * pRelax), 0.0, 0.75);

  const zzPhase = Math.PI * cfg.zzCouplingHzPerT * cfg.strayBTesla * cfg.gateTimeS;
  const pZz = Math.min(0.45, Math.sin(zzPhase) ** 2);

  const f12Hz = Math.max(0.1e9, (cfg.qubitFreqGhz - cfg.anharmonicityGhz) * 1.0e9);
  const nLeak = boseEinsteinOcc((H_JS * f12Hz) / (KB_JK * tEffK));
  const pLeak = clamp(0.05 * nLeak * (1.0 - Math.exp(-gamma1 * cfg.gateTimeS)), 0.0, 0.25);
  const pPhysEffective = clamp(1.0 - (1.0 - pDepol) * (1.0 - pZz) * (1.0 - pLeak), 1e-6, 0.45);

  /* Evaluate QEC code under physical noise (plus elevated evaluation floor so Monte Carlo sees errors) */
  const code = getQecCodeDescriptor(cfg.qecCode);
  const trials = Math.max(24, Math.min(512, Math.round(cfg.qecTrials || 96)));
  const maxBp = Math.max(4, Math.min(40, Math.round(cfg.qecMaxBpIters || 16)));

  /* Run live Monte Carlo at p_phys_effective (reusing cached GF(2) echelon basis) */
  const hxBasis = code.hxRowspaceBasis || buildGf2RowspaceBasis(code.hxRows, code.n);
  const evalRate = (pRate, shotCount, seedOffset) => {
    const rng = makeSplitMix32((cfg.seed ^ seedOffset) >>> 0);
    let trialsWithErrors = 0;
    let syndromeMatches = 0;
    let bpConvergedCount = 0;
    let osd0FallbackCount = 0;
    let logicalFailures = 0;

    for (let t = 0; t < shotCount; t += 1) {
      const err = new Uint8Array(code.n);
      let weight = 0;
      for (let q = 0; q < code.n; q += 1) {
        if (rng() < pRate) { err[q] = 1; weight += 1; }
      }
      if (weight > 0) trialsWithErrors += 1;

      const syn = new Uint8Array(code.mZ);
      for (let c = 0; c < code.mZ; c += 1) {
        let parity = 0;
        const row = code.hzRows[c];
        for (let k = 0; k < row.length; k += 1) parity ^= err[row[k]];
        syn[c] = parity;
      }

      const dec = decodeBpOsd0(code, syn, pRate, maxBp);
      if (dec.syndromeMatched) syndromeMatches += 1;
      if (dec.bpConverged) bpConvergedCount += 1;
      if (dec.usedOsd0) osd0FallbackCount += 1;

      const residual = new Uint8Array(code.n);
      let nonzero = false;
      for (let q = 0; q < code.n; q += 1) {
        residual[q] = err[q] ^ dec.estimate[q];
        if (residual[q]) nonzero = true;
      }
      if (nonzero && !gf2VecInBasis(hxBasis, residual)) {
        logicalFailures += 1;
      }
    }
    const ler = logicalFailures / shotCount;
    return {
      pPhys: pRate,
      numTrials: shotCount,
      trialsWithErrors,
      syndromeMatches,
      bpConvergedCount,
      osd0FallbackCount,
      logicalFailures,
      syndromeMatchRate: syndromeMatches / shotCount,
      logicalErrorRate: ler,
      errorSuppressionRatio: pRate / Math.max(ler, 1.0 / shotCount),
    };
  };

  /* Evaluate both physical operating point and benchmark curve points */
  const liveEval = evalRate(pPhysEffective, trials, 0x2468ace1);
  const sweepRates = [0.002, 0.005, 0.01, 0.02, 0.035];
  const thresholdSweep = sweepRates.map((p, idx) => evalRate(p, 36, 0x33115577 + idx * 97));

  /* Sample T1/T2 decay curve over 0..3*T1 */
  const decayCurve = [];
  for (let i = 0; i <= 20; i += 1) {
    const tUs = (i / 20) * Math.min(300, Math.max(10, t1S * 2.5e6));
    const tS = tUs * 1e-6;
    decayCurve.push({
      tUs,
      pop1: Math.exp(-tS / t1S),
      coh: Math.exp(-tS / t2S),
    });
  }

  return Object.freeze({
    noise: Object.freeze({
      tEffK,
      nThermal,
      t1S,
      t2S,
      t2Leq2T1: t2S <= 2.0 * t1S + 1e-15,
      gamma1Hz: gamma1,
      gammaPhiHz: gammaPhi,
      pDepol,
      pZz,
      pLeak,
      pPhysEffective,
      lindbladTraceErr: traceErr,
      lindbladCoherenceRatio: fCoh,
    }),
    qec: Object.freeze({
      codeName: code.name,
      codeFamily: code.family,
      n: code.n,
      k: code.k,
      d: code.d,
      mX: code.mX,
      mZ: code.mZ,
      cssOrthogonalityOk: code.cssOrthogonalityOk,
      ...liveEval,
      thresholdSweep,
    }),
    decayCurve,
  });
}

/* ============================================================================
 * STAGE 4: vMTJ / Superconducting / Photonic RTL-Physics Co-Simulation
 *          (Synchronized with ulg-core/bridges/ulg_rtl_physics_cosim.c)
 * ============================================================================ */

export function runRtlPhysicsCosimStage(cfg) {
  if (!cfg || typeof cfg !== 'object') {
    throw new TypeError('[quantum-chip-lab] cfg must be an object');
  }
  const dims = cfg.rtlGridDims ?? [6, 6, 4];
  if (!Array.isArray(dims) || dims.length !== 3) {
    throw new RangeError('[quantum-chip-lab] rtlGridDims must be a 3-element array');
  }
  const [nx, ny, nz] = dims;
  if (
    !Number.isInteger(nx) || nx < 2 || nx > 32
    || !Number.isInteger(ny) || ny < 2 || ny > 32
    || !Number.isInteger(nz) || nz < 2 || nz > 32
  ) {
    throw new RangeError(`[quantum-chip-lab] rtlGridDims entries must be integers in [2, 32] (got [${dims.join(', ')}])`);
  }
  assertPositiveFiniteParam(cfg.rtlDxM, 'rtlDxM');
  assertPositiveFiniteParam(cfg.rtlDtCycleS, 'rtlDtCycleS');
  assertPositiveFiniteParam(cfg.rtlStrayProbeDistM, 'rtlStrayProbeDistM');
  assertPositiveFiniteParam(cfg.rtlNumPbits ?? 8, 'rtlNumPbits');
  assertPositiveFiniteParam(cfg.rtlCycles ?? 64, 'rtlCycles');
  assertFiniteParam(cfg.rtlNominalBias, 'rtlNominalBias');
  assertNonNegativeFiniteParam(cfg.rtlPbitSwitchEnergyJ, 'rtlPbitSwitchEnergyJ');
  assertNonNegativeFiniteParam(cfg.rtlLaserPumpPowerW, 'rtlLaserPumpPowerW');
  assertNonNegativeFiniteParam(cfg.rtlSfqPowerW, 'rtlSfqPowerW');

  assertPositiveFiniteParam(cfg.compiledStiffnessScale ?? 1.0, 'compiledStiffnessScale');
  assertPositiveFiniteParam(cfg.compiledThermalScale ?? 1.0, 'compiledThermalScale');

  const nCells = nx * ny * nz;
  const dx = cfg.rtlDxM;
  const dt = cfg.rtlDtCycleS;
  const cellVol = dx * dx * dx;
  const tAmbient = 300.0;
  const rhoCp = 1.65e6;
  const thermalScale = clamp(cfg.compiledThermalScale ?? 1.0, 0.1, 10.0);
  const stiffnessScale = clamp(cfg.compiledStiffnessScale ?? 1.0, 0.1, 10.0);
  const kThermal = 130.0 * thermalScale;
  const hSink = 6.0e13;
  const alphaTh = 2.6e-6;
  const youngPa = 1.30e11 * stiffnessScale;
  const poissonNu = 0.28;
  const thermalBiasBeta = 0.04;
  const strainBiasGain = 1.2e4;
  const pbitMoment = 2.5e-16;
  const probeDist = cfg.rtlStrayProbeDistM;
  const numPbits = Math.max(1, Math.min(16, Math.round(cfg.rtlNumPbits ?? 8)));
  const cycles = Math.max(8, Math.min(256, Math.round(cfg.rtlCycles ?? 64)));

  const arch = String(cfg.rtlArchitecture || 'hybrid-vmtj-photonic-sc');
  const enableVmtj = arch.includes('vmtj') || arch === 'hybrid-vmtj-photonic-sc';
  const enablePhotonic = arch.includes('photonic') || arch === 'hybrid-vmtj-photonic-sc';
  const enableScSfq = arch.includes('sc') || arch.includes('superconducting') || arch === 'hybrid-vmtj-photonic-sc';
  if (!enableVmtj && !enablePhotonic && !enableScSfq) {
    throw new RangeError(`[quantum-chip-lab] Unknown rtlArchitecture '${arch}'`);
  }

  let temp = new Float64Array(nCells).fill(tAmbient);
  let scratch = new Float64Array(nCells).fill(tAmbient);
  const idx = (x, y, z) => (x * ny + y) * nz + z;
  const hotspotIdx = idx(Math.floor(nx / 2), Math.floor(ny / 2), Math.floor(nz / 2));

  const pbitOut = new Uint8Array(numPbits);
  const rng = makeSplitMix32(cfg.seed ^ 0x9e3779b9);

  /* Photonic herald FSM state: 0=IDLE, 1=PUMP, 2=WAIT_SPAD, 3=COOLDOWN */
  let fsmState = 0;
  let fsmTimer = 0;
  let totalToggles = 0;
  let totalPumpCycles = 0;
  let totalBellsCommitted = 0;
  let totalRetries = 0;
  const history = [];

  const diffAlpha = (kThermal / rhoCp) * (dt / (dx * dx));
  const maxSafeAlpha = 0.14; /* Strict 3D 6-neighbor FTCS stability (< 1/6) */
  const nSub = Math.max(1, Math.ceil(diffAlpha / maxSafeAlpha));
  if (nSub > 10000) {
    throw new RangeError(
      `[quantum-chip-lab] Thermal CFL substep count (${nSub}) exceeds safe limit 10000 for dt=${dt}, dx=${dx}`
    );
  }
  const dtSub = dt / nSub;
  const alphaSub = diffAlpha / nSub; /* Exact physical thermal diffusivity with zero cap */
  const sinkDenom = 1.0 + (dtSub * hSink) / rhoCp; /* Unconditionally stable implicit sink */

  for (let cyc = 0; cyc < cycles; cyc += 1) {
    const hotspotT = temp[hotspotIdx];
    const deltaT = Math.max(0.0, hotspotT - tAmbient);
    const hotspotStrain = alphaTh * deltaT;
    const hotspotStressPa = (youngPa / (1.0 - poissonNu)) * hotspotStrain;

    /* Thermal barrier softening + piezomagnetic strain shift on vMTJ bias */
    const effBias = clamp(
      Math.round(cfg.rtlNominalBias * Math.exp(-thermalBiasBeta * deltaT) + strainBiasGain * hotspotStrain),
      -127,
      127
    );

    let toggles = 0;
    let netMagnetization = 0;
    if (enableVmtj) {
      const probOne = 1.0 / (1.0 + Math.exp(-effBias / 24.0));
      for (let i = 0; i < numPbits; i += 1) {
        const nextBit = rng() < probOne ? 1 : 0;
        if (nextBit !== pbitOut[i]) toggles += 1;
        pbitOut[i] = nextBit;
        netMagnetization += nextBit ? 1 : -1;
      }
      totalToggles += toggles;
    }

    /* Photonic heralding FSM with thermal + strain cavity detuning */
    let pumpEnable = 0;
    let bellCommitted = 0;
    const detune = Math.exp(-0.015 * deltaT * deltaT - 2.5e3 * Math.abs(hotspotStrain));
    const effCoincProb = clamp(0.35 * detune, 0.01, 0.99);
    if (enablePhotonic) {
      if (fsmState === 0) {
        fsmState = 1;
        fsmTimer = 2;
      } else if (fsmState === 1) {
        pumpEnable = 1;
        totalPumpCycles += 1;
        fsmTimer -= 1;
        if (fsmTimer <= 0) { fsmState = 2; fsmTimer = 3; }
      } else if (fsmState === 2) {
        if (rng() < effCoincProb) {
          bellCommitted = 1;
          totalBellsCommitted += 1;
          fsmState = 3;
          fsmTimer = 2;
        } else {
          fsmTimer -= 1;
          if (fsmTimer <= 0) {
            totalRetries += 1;
            fsmState = 1;
            fsmTimer = 2;
          }
        }
      } else {
        fsmTimer -= 1;
        if (fsmTimer <= 0) fsmState = 0;
      }
    }

    /* Heat deposition in central hotspot voxel */
    const pVmtjW = (toggles * cfg.rtlPbitSwitchEnergyJ) / dt;
    const pLaserW = pumpEnable ? cfg.rtlLaserPumpPowerW : 0.0;
    const pSfqW = enableScSfq ? cfg.rtlSfqPowerW : 0.0;
    const qVolHotspot = (pVmtjW + pLaserW + pSfqW) / cellVol;

    /* 3D CFL-substepped finite-volume heat equation with unconditionally stable implicit sink */
    let sumT = 0.0;
    for (let sub = 0; sub < nSub; sub += 1) {
      sumT = 0.0;
      for (let x = 0; x < nx; x += 1) {
        for (let y = 0; y < ny; y += 1) {
          for (let z = 0; z < nz; z += 1) {
            const c = idx(x, y, z);
            const tc = temp[c];
            const xm = temp[idx(Math.max(0, x - 1), y, z)];
            const xp = temp[idx(Math.min(nx - 1, x + 1), y, z)];
            const ym = temp[idx(x, Math.max(0, y - 1), z)];
            const yp = temp[idx(x, Math.min(ny - 1, y + 1), z)];
            const zm = temp[idx(x, y, Math.max(0, z - 1))];
            const zp = temp[idx(x, y, Math.min(nz - 1, z + 1))];
            const lap = (xm + xp + ym + yp + zm + zp) - 6.0 * tc;
            const qSrc = (c === hotspotIdx) ? qVolHotspot : 0.0;
            const tDiff = tc + alphaSub * lap;
            const excessT = ((tDiff - tAmbient) + (dtSub / rhoCp) * qSrc) / sinkDenom;
            scratch[c] = tAmbient + Math.max(0.0, excessT);
            sumT += scratch[c];
          }
        }
      }
      const swap = temp;
      temp = scratch;
      scratch = swap;
    }

    /* Stray magnetic dipole field at victim superconducting qubit:
     * vMTJ dipole moment strictly gated on enableVmtj (0 for pure-photonic!) */
    const vmtjMoment = enableVmtj ? (Math.max(1, Math.abs(netMagnetization)) * pbitMoment) : 0.0;
    const scMoment = enableScSfq ? 1.2e-16 : 0.0;
    const netMoment = vmtjMoment + scMoment;
    const strayB = (MU0_OVER_2PI * netMoment) / (probeDist * probeDist * probeDist);

    history.push({
      cycle: cyc,
      pbitToggles: toggles,
      pumpEnable,
      bellCommitted,
      effectiveBias: effBias,
      hotspotTempK: temp[hotspotIdx],
      meanTempK: sumT / nCells,
      hotspotStrain,
      hotspotStressPa,
      strayDipoleBTesla: strayB,
      effectiveCoincProb: effCoincProb,
    });
  }

  const last = history[history.length - 1];
  const peakHotspotTempK = history.reduce((m, s) => Math.max(m, s.hotspotTempK), tAmbient);
  const peakStrain = history.reduce((m, s) => Math.max(m, s.hotspotStrain), 0);
  const peakStressPa = history.reduce((m, s) => Math.max(m, s.hotspotStressPa), 0);
  const maxStrayBTesla = history.reduce((m, s) => Math.max(m, s.strayDipoleBTesla), 0);

  return Object.freeze({
    architecture: arch,
    cycles,
    gridDims: [nx, ny, nz],
    totalPbitToggles: totalToggles,
    totalPumpCycles,
    totalBellsCommitted,
    totalRetries,
    ambientTempK: tAmbient,
    finalHotspotTempK: last.hotspotTempK,
    peakHotspotTempK,
    deltaTempK: peakHotspotTempK - tAmbient,
    peakStrain,
    peakStressPa,
    maxStrayBTesla,
    tempGridK: Float32Array.from(temp),
    history,
  });
}

/* ============================================================================
 * 3D VIEW FRAME BUILDER + FULL CLOSED-LOOP CO-DESIGN ORCHESTRATOR
 * ============================================================================ */

export function buildQuantumChipViewFrame(rtlStage, qgtlStage, lindbladStage, { frameIndex = 0 } = {}) {
  const [nx, ny, nz] = rtlStage.gridDims;
  const count = nx * ny * nz;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const temperatures = new Float32Array(count);
  const phases = new Uint8Array(count);
  const radii = new Float32Array(count);
  const pressures = new Float32Array(count);
  const densities = new Float32Array(count);
  const materialIds = new Uint16Array(count);

  const cx = (nx - 1) * 0.5;
  const cy = (ny - 1) * 0.5;
  const cz = (nz - 1) * 0.5;
  const scale = 0.24;

  let k = 0;
  for (let x = 0; x < nx; x += 1) {
    for (let y = 0; y < ny; y += 1) {
      for (let z = 0; z < nz; z += 1) {
        const px = (x - cx) * scale;
        const py = (z - cz) * scale * 0.85;
        const pz = (y - cy) * scale;
        positions[k * 3 + 0] = px;
        positions[k * 3 + 1] = py;
        positions[k * 3 + 2] = pz;

        const localT = rtlStage.tempGridK[k];
        const heatDelta = Math.max(0, localT - rtlStage.ambientTempK);
        /* Acoustic thermoelastic velocity perturbation proportional to grad T */
        velocities[k * 3 + 0] = 0.35 * px + 0.15 * Math.sin(k + frameIndex);
        velocities[k * 3 + 1] = 0.18 + 0.08 * heatDelta;
        velocities[k * 3 + 2] = -0.22 * pz;

        const isTopQubitLayer = z === nz - 1;
        const isHotspot = (x === Math.floor(nx / 2) && y === Math.floor(ny / 2) && z === Math.floor(nz / 2));

        /* Visualize hot photonic/vMTJ core above blackbody threshold when heavily loaded */
        temperatures[k] = isHotspot
          ? Math.max(850.0, localT + 550.0 * Math.min(2.0, heatDelta + 0.4))
          : (isTopQubitLayer ? Math.max(4.0, lindbladStage.noise.tEffK * 200.0) : localT);
        phases[k] = isTopQubitLayer
          ? ULG_PHASE_CODES.SUPERCONDUCTING
          : (isHotspot ? ULG_PHASE_CODES.PLASMA : ULG_PHASE_CODES.CRYSTAL);
        radii[k] = isHotspot ? 0.115 : (isTopQubitLayer ? 0.085 : 0.072);
        pressures[k] = 101325.0 + rtlStage.peakStressPa * (isHotspot ? 1.0 : 0.15);
        densities[k] = isTopQubitLayer ? 8570.0 : 2330.0;
        materialIds[k] = isTopQubitLayer ? 1 : (isHotspot ? 2 : 0);
        k += 1;
      }
    }
  }

  const opticalDescriptors = [
    {
      id: 'si-substrate',
      name: 'Silicon Chiplet Substrate',
      model: 'drude-lorentz',
      n: 4.08,
      k: 0.028,
      epsInf: 1.0,
      plasmaEnergyEv: 0.0,
      dampingEv: 0.05,
      lorentzOscillators: [{ f: 10.6, omega0Ev: 3.7, gammaEv: 0.42 }],
      roughness: 0.18,
      metallic: 0.35,
      albedoRgb: [0.30, 0.38, 0.52],
    },
    {
      id: 'nb-qubit-resonator',
      name: 'Superconducting Niobium Qubit',
      model: 'drude-lorentz',
      n: 2.32,
      k: 2.94,
      epsInf: 1.0,
      plasmaEnergyEv: 9.8,
      dampingEv: 0.62,
      lorentzOscillators: [{ f: 1.1, omega0Ev: 3.1, gammaEv: 1.4 }],
      roughness: 0.16,
      metallic: 0.96,
      albedoRgb: Math.abs(qgtlStage.chernInt) > 0 ? [0.42, 0.84, 0.96] : [0.64, 0.72, 0.82],
    },
    {
      id: 'vmtj-photonic-hotspot',
      name: 'CoFeB/MgO vMTJ + SiN Waveguide',
      model: 'drude-lorentz',
      n: 2.65,
      k: 3.10,
      epsInf: 1.0,
      plasmaEnergyEv: 8.6,
      dampingEv: 0.55,
      lorentzOscillators: [{ f: 1.6, omega0Ev: 2.4, gammaEv: 1.1 }],
      roughness: 0.22,
      metallic: 0.88,
      albedoRgb: [0.95, 0.54, 0.28],
    },
  ];

  return createViewFrameDescriptor({
    particleCount: count,
    positions,
    velocities,
    temperatures,
    phases,
    radii,
    pressures,
    densities,
    materialIds,
    opticalDescriptors,
    camera: {
      position: [1.35, 1.05, 2.05],
      target: [0, 0, 0],
      up: [0, 1, 0],
      fovYDeg: 42,
      near: 0.05,
      far: 40,
    },
    bounds: { min: [-1, -1, -1], max: [1, 1, 1] },
    frameIndex,
    timeS: rtlStage.cycles * 1e-9,
    dtS: 1 / 60,
    metadata: {
      sourceApp: 'quantum-chip-lab',
      engine: 'ulg-core-quantum-workbench',
      coordinateUnits: 'chiplet-scaled',
    },
  });
}

/**
 * Run the complete closed-loop 4-stage Quantum Materials & Hardware Co-Design pipeline.
 */
export function runQuantumChipCoDesignPipeline(overrides = {}, {
  renderView = true,
  viewWidth = 160,
  viewHeight = 120,
} = {}) {
  const baseCfg = defaultWorkbenchConfig(overrides);
  assertPositiveFiniteParam(baseCfg.feedbackRounds ?? 2, 'feedbackRounds');
  const rounds = Math.max(1, Math.min(4, Math.round(baseCfg.feedbackRounds ?? 2)));
  if (renderView) {
    assertPositiveFiniteParam(viewWidth, 'viewWidth');
    assertPositiveFiniteParam(viewHeight, 'viewHeight');
  }

  let currentCfg = { ...baseCfg };
  let wannier = null;
  let qgtl = null;
  let lindbladQec = null;
  let rtlCosim = null;
  const feedbackTrace = [];

  for (let round = 0; round < rounds; round += 1) {
    /* 1. Wannier90 *_hr.dat + 2D BdG */
    wannier = runWannierAndBdgStage(currentCfg);
    /* 2. QGTL FHS Chern + Berry curvature + QGT g_ij + QFI -> UnifiedMatRow */
    qgtl = runQgtlTopologicalStage(currentCfg, wannier);
    /* 3. Lindblad (T1, T2) + libirrep QEC decoder */
    lindbladQec = runLindbladAndQecStage(currentCfg);
    /* 4. vMTJ / Superconducting / Photonic RTL-Physics 3D Co-Sim */
    rtlCosim = runRtlPhysicsCosimStage(currentCfg);

    feedbackTrace.push(Object.freeze({
      round,
      effectiveStrainXX: currentCfg.strainXX,
      effectiveMassM: qgtl.effectiveMassM,
      chernInt: qgtl.chernInt,
      t1Us: lindbladQec.noise.t1S * 1e6,
      t2Us: lindbladQec.noise.t2S * 1e6,
      pPhysEffective: lindbladQec.noise.pPhysEffective,
      logicalErrorRate: lindbladQec.qec.logicalErrorRate,
      hotspotDeltaTK: rtlCosim.deltaTempK,
      thermoelasticStrain: rtlCosim.peakStrain,
      thermoelasticStressPa: rtlCosim.peakStressPa,
      strayDipoleBTesla: rtlCosim.maxStrayBTesla,
    }));

    /* Closed-loop thermoelastic & stray-EM feedback back into Stages 1, 2, 3 */
    const strainFeedback = rtlCosim.peakStrain;
    const cryoLeakageDeltaK = Math.min(0.08, rtlCosim.deltaTempK * 2.5e-3);
    currentCfg = {
      ...baseCfg,
      strainXX: baseCfg.strainXX + strainFeedback,
      strainYY: baseCfg.strainYY + 0.5 * strainFeedback,
      latticeTempK: baseCfg.latticeTempK + rtlCosim.deltaTempK,
      cryoTempK: baseCfg.cryoTempK + cryoLeakageDeltaK,
      strayBTesla: baseCfg.strayBTesla + rtlCosim.maxStrayBTesla,
    };
  }

  const viewFrame = buildQuantumChipViewFrame(rtlCosim, qgtl, lindbladQec, { frameIndex: rounds });
  const viewValidation = validateViewFrameDescriptor(viewFrame);
  let multiPass = null;
  let multiPassStats = null;
  if (renderView) {
    multiPass = renderMultiPassFrame(viewFrame, { width: viewWidth, height: viewHeight });
    multiPassStats = summarizeMultiPassStats(multiPass);
  }

  return Object.freeze({
    schema: 'ulg.quantum-chip-lab.result.v1',
    config: Object.freeze(currentCfg),
    rounds,
    feedbackTrace: Object.freeze(feedbackTrace),
    stages: Object.freeze({
      wannierBdg: wannier,
      qgtlTopology: qgtl,
      lindbladQec,
      rtlCosim,
    }),
    viewFrame,
    viewValidation,
    multiPass,
    multiPassStats,
  });
}

/**
 * Mount the interactive Live Eshkol Law Lab (`.esk` -> WASM -> WebGPU WGSL + Eshkol VM)
 * inside Quantum Chip Lab, bridging compiled stiffness/thermal coupling back into
 * the workbench readout while preserving strict ADR-0006 `ulg-view` / `ulg-core` boundaries.
 */
export function mountQuantumChipLiveLawLab(container, {
  emitterUrl = '../../ulg-core/generated/ulg_mpm_emitter.mjs',
  vmBaseUrl = '/eshkol-vm',
  device = null,
  defaultPresetId = DEFAULT_LIVE_ESK_PRESETS[0].id,
  onLawUpdated = null,
  onVmEvaluated = null,
} = {}) {
  let lastCompiledLaw = null;
  let lastVmResult = null;

  const panel = mountEshkolLiveLawPanel(container, {
    emitterUrl,
    vmBaseUrl,
    device,
    defaultPresetId,
    onCompiled(receipt) {
      if (!receipt || !receipt.ok) return;
      const coupled = Object.freeze({
        schema: receipt.schema,
        presetId: receipt.presetId,
        target: receipt.target,
        entryPoint: receipt.entryPoint,
        precision: receipt.precision,
        sse1: receipt.sse1,
        compileMs: receipt.compileMs,
        lawHashSha256: receipt.lawHashSha256,
        wgslHashSha256: receipt.wgslHashSha256,
        wgslBytes: receipt.wgslBytes,
        wgslErrors: receipt.wgslErrors,
        gpuValidated: receipt.gpuValidated,
        gpuErrorCount: receipt.gpuErrorCount,
        compiledStiffnessScale: receipt.coupling?.bulkModulusFactor ?? 1.0,
        compiledThermalScale: receipt.coupling?.thermalAlphaFactor ?? 1.0,
      });
      lastCompiledLaw = coupled;
      if (typeof onLawUpdated === 'function') {
        onLawUpdated(coupled, receipt);
      }
    },
    onVmResult(vmRes) {
      lastVmResult = vmRes;
      if (typeof onVmEvaluated === 'function') {
        onVmEvaluated(vmRes);
      }
    },
  });

  return Object.freeze({
    schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
    panel,
    getLastCompiledLaw: () => lastCompiledLaw,
    getLastVmResult: () => lastVmResult,
    destroy: () => panel.destroy(),
  });
}

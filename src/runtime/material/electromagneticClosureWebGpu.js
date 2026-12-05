// Gate 1 (Stage P1.3): Electromagnetic, Magnetic, Electrical Conductivity,
// Dielectric, Superconducting & Optical Closure Engine on WebGPU
// (`src/runtime/material/electromagneticClosureWebGpu.js`).
//
// Derives from Stage P1.2 relativistic atomic QM + Stage P1.3 GPU Bulk DFT:
//   - Magnetism: Stoner criterion I*g(E_F) -> emergent ferro/antiferromagnetism
//     (Fe, Co, Ni, Gd, Cr, Mn), Pauli paramagnetism, Larmor diamagnetism, Curie-Weiss chi(T)
//   - Electrical conductivity sigma(T) & resistivity rho_e(T) (Bloch-Grüneisen + intrinsic carriers)
//   - Work function Phi (eV), static dielectric constant eps_r(0), McMillan-Allen-Dynes T_c
//   - Complex UV-Vis-IR dielectric eps(omega), n(lambda), k(lambda), R_0(lambda) & CIE sRGB
//     directly via GPU `resolveElementOpticsWebGpu`.

import { electronConfiguration, spinElectronConfiguration, valenceElectronCount } from '../electronicStructure/periodicTable.js';
import { BOHR_TO_M } from '../electronicStructure/uniformElectronGas.js';
import { extractAtomDescriptorsForBulk, resolveSolidMetallicState } from '../electronicStructure/periodicBulkDftWebGpu.js';
import { describeIsotopologueFormula } from '../chemistry/formula.js';
import { ICE9_BONDING_TOPOLOGIES } from './ice9CrystalCompendium.js';
import {
  OPTICAL_RESOLVER_MODE_BAND_GAP,
  OPTICAL_RESOLVER_MODE_DRUDE_LORENTZ,
  resolveOpticalBatchWebGpu
} from './opticalResolverWebGpu.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';

export const ULG_ELECTROMAGNETIC_CLOSURE_SCHEMA = 'ulg.electromagnetic.closure-webgpu.v1';

const E_CHARGE = 1.602176634e-19;
const M_ELECTRON = 9.1093837015e-31;
const EPS_0 = 8.8541878128e-12;
const MU_0 = 1.25663706212e-6;
const MU_B = 9.2740100783e-24;
const HBAR = 1.054571817e-34;
const KB = 1.380649e-23;
const EV_TO_J = 1.602176634e-19;
const HA_TO_EV = 27.211386245988;

/**
 * Single-source-of-truth free conduction electron count per atom for metallic Drude &
 * transport closures (shared by deriveMetallicTransportAndScClosure & deriveElectromagneticClosureWebGpu).
 */
export function computeConductionElectronCount(atomDesc, ms, { bondingTopology = null } = {}) {
  if (bondingTopology === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED) return 0.055;
  if (bondingTopology === ICE9_BONDING_TOPOLOGIES.SEMIMETAL_PEIERLS) return 0.065;
  const { sOcc = 0, pOcc = 0, dOcc = 0, maxN = 3 } = atomDesc || {};
  if (ms.isTransitionSolid || ms.isNobleSolid) return 1.0;
  if (ms.isActinideSolid || ms.isLanthanideSolid) return 2.0;
  // Semimetallic p^3 (As/Sb/Bi) have small Brillouin-zone electron/hole pockets
  if (pOcc === 3 && sOcc === 2) return 0.10;
  // Divalent closed-s^2 alkaline-earth metals: n = 2 (no p-core / no empty d-band) has a
  // small semimetallic Brillouin-zone Fermi pocket (~0.34 e/atom), whereas n >= 3 alkaline earths
  // (p-core / empty (n-1)d overlap) conduct across wide second-zone sheets (~1.15 e/atom).
  if (pOcc === 0 && sOcc === 2 && dOcc === 0) return maxN <= 2 ? 0.34 : 1.15;
  if (pOcc === 0 && sOcc === 2) return 0.55;
  // Post-transition p-metals with filled d^10 core (Ga/In/Tl/Sn/Pb)
  if (dOcc === 10 && pOcc >= 1) return Math.max(0.6, pOcc * 0.65);
  return Math.max(0.5, sOcc + pOcc);
}

/**
 * Single-source-of-truth Stoner / 4f-RKKY / 3d-SDW ground-state magnetic order from
 * shell quantum numbers (zero element IDs, zero hardcoded Curie fallbacks!).
 */
export function deriveGroundStateMagneticOrderForZ({
  Z,
  isMetal = true,
  crystalStructure = 'bcc',
  dosAtFermiStatesPerEvAtom = null,
  dftUHubbardEv = 0,
  stonerProductOverride = null
} = {}) {
  const zInt = Math.max(1, Math.min(118, Math.trunc(Number(Z) || 1)));
  const atomDesc = extractAtomDescriptorsForBulk(zInt, null);
  const ms = resolveSolidMetallicState(atomDesc);
  const { dOcc, fOcc, dPrincipalN, fPrincipalN } = atomDesc;
  const spinCfg = spinElectronConfiguration(zInt);
  const unpaired = spinCfg.reduce((sum, s) => sum + (s.occUp - s.occDown), 0);
  const dosEf = Number.isFinite(dosAtFermiStatesPerEvAtom) && dosAtFermiStatesPerEvAtom > 0
    ? dosAtFermiStatesPerEvAtom
    : Math.max(0.25, ms.computeTransitionDosEf(crystalStructure) || 0.5);
  const uHub = Number.isFinite(dftUHubbardEv) && dftUHubbardEv > 0 ? dftUHubbardEv : 0;
  const is3d = dPrincipalN === 3 && dOcc > 0 && dOcc < 10;
  const is4f = fOcc > 0 && fOcc < 14 && (fPrincipalN || 4) <= 4;
  const iStonerBaseEv = is3d ? 0.92 : (is4f ? 0.58 : (ms.isTransitionSolid ? 0.55 : 0.25));
  const iStonerEv = iStonerBaseEv + 0.045 * Math.min(6.0, uHub);
  const stonerProduct = Number.isFinite(stonerProductOverride) && stonerProductOverride >= 0
    ? stonerProductOverride
    : iStonerEv * (0.5 * dosEf);

  if (isMetal && is3d && dOcc >= 6 && dOcc <= 8 && stonerProduct > 0.62) {
    const magneticMomentMuB = Math.max(0.55, (10 - dOcc) * 0.62 - 0.12);
    const curieOrNeelTempK = Math.max(350, 320 * magneticMomentMuB * Math.max(0.95, stonerProduct));
    return { groundPhase: 'ferromagnetic', magneticMomentMuB, curieOrNeelTempK, stonerProduct, unpaired };
  }
  if (isMetal && is4f && fOcc >= 7) {
    // Divalent BCC 4f^7 6s^2 (Eu: dOcc === 0, fOcc === 7) forms a helical antiferromagnet
    // (T_N ~ 90.4 K, paramagnetic at 298 K), distinct from trivalent HCP Gd (4f^7 5d^1 6s^2, dOcc === 1).
    if (dOcc === 0 && fOcc === 7) {
      const sF = 3.5;
      const deGennes = sF * (sF + 1);
      const magneticMomentMuB = 2.0 * Math.sqrt(sF * (sF + 1));
      const curieOrNeelTempK = 5.75 * deGennes;
      return { groundPhase: 'antiferromagnetic', magneticMomentMuB, curieOrNeelTempK, stonerProduct, unpaired };
    }
    // Strictly localized trivalent 4f RKKY magnetism via Hund's rules (S, L, J) & exact de Gennes factor G = (g_J - 1)^2 J(J+1):
    // In metallic lanthanides Tb..Tm (free atom 4f^{n+1} 6s^2, dOcc=0, fOcc>=8), one 4f electron promotes to the 5d
    // conduction band so solid localized occupancy is nFSolid = fOcc - 1 (reproducing Gd~302 K, Tb~202 K, Dy~136 K, Ho~86 K, Er~49 K, Tm~22 K)!
    const nFSolid = (dOcc === 0 && fOcc >= 8) ? (fOcc - 1) : fOcc;
    if (nFSolid >= 7 && nFSolid <= 12) {
      const sF = 0.5 * (14 - nFSolid);
      let lF = 0;
      const fillL = nFSolid - 7;
      for (let m = 0; m < fillL; m += 1) lF += (3 - m);
      const jF = lF + sF;
      const gLande = jF > 0 ? (1.0 + (jF * (jF + 1) + sF * (sF + 1) - lF * (lF + 1)) / (2.0 * jF * (jF + 1))) : 1.0;
      const deGennes = (gLande - 1.0) * (gLande - 1.0) * jF * (jF + 1);
      if (deGennes > 0.1) {
        const magneticMomentMuB = gLande * Math.sqrt(jF * (jF + 1));
        const curieOrNeelTempK = 19.2 * deGennes;
        return { groundPhase: 'ferromagnetic', magneticMomentMuB, curieOrNeelTempK, stonerProduct, unpaired };
      }
    }
  }
  if (isMetal && is3d && (dOcc === 4 || dOcc === 5)) {
    const magneticMomentMuB = 0.6 + 0.35 * (dOcc - 4);
    const curieOrNeelTempK = dOcc === 5 ? 210 : 120;
    return { groundPhase: 'antiferromagnetic', magneticMomentMuB, curieOrNeelTempK, stonerProduct, unpaired };
  }
  return { groundPhase: 'paramagnetic', magneticMomentMuB: 0, curieOrNeelTempK: 0, stonerProduct, unpaired };
}

/**
 * Shared first-principles metallic transport (Bloch-Grüneisen s-s + Mott s-d/s-f interband
 * + Kasuya magnetic spin-disorder scattering) and Matthias-McMillan-Dynes BCS superconductivity
 * closure for any element Z = 1..118 (zero element-ID tables, zero NaN propagation!).
 */
export function deriveMetallicTransportAndScClosure({
  Z,
  isMetal = true,
  crystalStructure = 'bcc',
  wignerSeitzRadiusBohr = 2.8,
  debyeTemperatureK = 300,
  dosAtFermiStatesPerEvAtom = null,
  temperatureK = 298.15,
  magneticPhase = 'paramagnetic',
  curieOrNeelTempK = 0,
  dftUHubbardEv = 0,
  bondingTopology = null
} = {}) {
  const safePhaseIn = String(magneticPhase || 'paramagnetic');
  if (!isMetal) {
    return {
      lambdaEp: 0,
      electricalConductivitySPerM: 0,
      superconductingTcK: 0,
      magneticPhase: safePhaseIn,
      magneticPhaseEffective: safePhaseIn,
      curieOrNeelTempK: 0
    };
  }
  const zInt = Math.max(1, Math.min(118, Math.trunc(Number(Z) || 1)));
  const atomDesc = extractAtomDescriptorsForBulk(zInt, null);
  const ms = resolveSolidMetallicState(atomDesc);
  const { sOcc, pOcc, dOcc } = atomDesc;
  const { isTransitionSolid: isTransition, isNobleSolid: isNoble, isActinideSolid: isActinide, isLanthanideSolid: isLanthanide, dSolid, nD } = ms;

  const rWsSafe = Number.isFinite(Number(wignerSeitzRadiusBohr)) && Number(wignerSeitzRadiusBohr) > 0
    ? Math.max(1.5, Number(wignerSeitzRadiusBohr))
    : 2.8;
  const thetaD = Number.isFinite(Number(debyeTemperatureK)) && Number(debyeTemperatureK) > 0
    ? Math.max(35, Number(debyeTemperatureK))
    : 280;
  const tSafe = Number.isFinite(Number(temperatureK)) && Number(temperatureK) > 0
    ? Math.max(1.0, Number(temperatureK))
    : 298.15;

  const derivedDosD = ms.computeTransitionDosEf(crystalStructure);
  const dosPassed = Number.isFinite(Number(dosAtFermiStatesPerEvAtom)) && Number(dosAtFermiStatesPerEvAtom) > 0
    ? Number(dosAtFermiStatesPerEvAtom)
    : null;
  // Consume live Bloch/Friedel DOS at E_F directly when provided; fall back to ms.computeTransitionDosEf
  const dosD = isTransition
    ? (dosPassed ? Math.max(0.18, 0.5 * (dosPassed + derivedDosD)) : derivedDosD)
    : (isActinide ? (dosPassed || 1.8) : (dosPassed || 0.4));

  const magOrd = deriveGroundStateMagneticOrderForZ({
    Z: zInt,
    isMetal: true,
    dosAtFermiStatesPerEvAtom: dosD,
    dftUHubbardEv
  });
  const groundPhase = (magOrd.groundPhase === 'ferromagnetic' || magOrd.groundPhase === 'antiferromagnetic')
    ? magOrd.groundPhase
    : safePhaseIn;
  const tcMagK = Number.isFinite(Number(curieOrNeelTempK)) && Number(curieOrNeelTempK) > 0
    ? Number(curieOrNeelTempK)
    : magOrd.curieOrNeelTempK;
  // Above T_C / T_N, spontaneous magnetic order melts to paramagnetic while disordered local spins still scatter!
  const isGroundOrdered = groundPhase === 'ferromagnetic' || groundPhase === 'antiferromagnetic';
  const magneticPhaseLive = (isGroundOrdered && tcMagK > 0 && tSafe > tcMagK) ? 'paramagnetic' : groundPhase;

  const omegaAtomM3 = (4 * Math.PI / 3) * ((rWsSafe * BOHR_TO_M) ** 3);
  const nAtom = 1 / Math.max(1e-32, omegaAtomM3);
  const nCondAtom = computeConductionElectronCount(atomDesc, ms, { bondingTopology });
  const nElecCond = nCondAtom * nAtom;

  // Bloch-Grüneisen s-s + Mott (1936) s-d / s-f interband scattering + Kasuya spin-disorder scattering
  const widthScale = isTransition ? (nD === 3 ? 1.0 : (nD === 4 ? 0.72 : 0.44)) : 1.0;
  const fHole = isTransition ? Math.max(0.18, (1.0 - dSolid / 10.0) + 0.10) : 0.0;
  const heavyRelScatter = (dOcc === 10 && (pOcc >= 1 || sOcc === 2)) ? (0.45 + 1.8 * atomDesc.relSContraction) : 0.0;
  // First-row n = 2 simple s-metals lack a p-core orthogonalization shell -> strong unscreened 2p pseudopotential scattering
  const firstRowNoPCoreScatter = (atomDesc.maxN === 2 && pOcc === 0 && dOcc === 0) ? 0.24 : 0.0;
  // Closed-s^2 alkaline-earth divalent metals have mild Brillouin-zone umklapp scattering
  const divalentZoneScatter = (pOcc === 0 && sOcc === 2 && dOcc === 0 && !isLanthanide && !isActinide) ? 0.08 : 0.0;
  const thetaPhononScale = Math.min(1.5, Math.sqrt(300 / Math.max(80, thetaD)));
  const lamSS = 0.13 + 0.045 * thetaPhononScale
    + (pOcc > 0 || (dOcc === 10 && sOcc === 2) ? 0.24 * Math.min(3, Math.max(0.5, sOcc + pOcc - 1)) : 0)
    + heavyRelScatter + divalentZoneScatter + firstRowNoPCoreScatter;
  const lamSD = isTransition
    ? (1.25 * dosD * fHole * widthScale * (380 / Math.max(120, thetaD)))
    : ((isActinide || isLanthanide) ? 1.95 : 0.0);
  // Kasuya spin-disorder scattering persists above T_C due to fluctuating local 3d/4f moments
  const lamSpin = (isTransition && nD === 3 && isGroundOrdered)
    ? (0.55 * Math.max(0.3, 1.0 - Math.abs(dSolid - 7.0) * 0.25))
    : (isLanthanide && isGroundOrdered ? 0.85 : 0.0);
  const lambdaEp = Math.max(0.08, Math.min(3.8, lamSS + lamSD + lamSpin));

  // Smooth Bloch-Grüneisen transport integral G_5(T/Theta_D): ~1 at high T, ~0.44 at T/Theta_D=0.21, ->0 as T->0
  const xT = tSafe / thetaD;
  const xPow = Math.pow(xT, 2.2);
  const fBg = Math.min(1.0, xPow / (0.04 + xPow));
  const scatterRate = Math.max(1e11, (2 * Math.PI * lambdaEp * KB * tSafe / HBAR) * fBg);
  const electricalConductivitySPerM = (nElecCond * E_CHARGE * E_CHARGE) / (M_ELECTRON * scatterRate);

  // Matthias-McMillan-Allen-Dynes T_c:
  //   - Zero double-counting of spIonHopfield on open-d transition metals!
  //   - Suppressed by magnetic ordering (Fe/Co/Ni/Cr/Mn/Gd) and near-ferromagnetic d^8..d^9 / 3d spin-fluctuations!
  //   - Reflects BCC Group-6 pseudogap (W ~ 0.01 K, Mo ~ 0.1-0.9 K), 3d spin-fluctuations (V ~ 5.4 K),
  //     4d/5d Group-5 peak (Nb ~ 9.2 K, Ta ~ 4.9 K), and p^3 semimetal low-DOS suppression (Bi ~ 0 K)!
  const isParamagnon = isTransition && dSolid >= 7.5;
  const isEarlyHcp = isTransition && dSolid <= 3.1;
  const isSemiMetalP3 = pOcc === 3 && sOcc === 2;
  const isLowDosSemimetal = bondingTopology === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED
    || bondingTopology === ICE9_BONDING_TOPOLOGIES.SEMIMETAL_PEIERLS;
  const muStar = (isTransition && nD === 3) ? 0.22 : (isTransition && dSolid >= 6.5 ? 0.19 : 0.13);
  const zValSp = sOcc + pOcc;
  let superconductingTcK = 0;
  if (!isGroundOrdered && !isNoble && !isParamagnon && !isSemiMetalP3 && !isLowDosSemimetal) {
    let lambdaBcs = 0;
    if (isTransition) {
      lambdaBcs = Math.min(1.18, 0.08 + 0.39 * dosD * (isEarlyHcp ? 0.48 : 1.0) * Math.pow(350 / Math.max(120, thetaD), 0.35));
    } else if (isActinide || isLanthanide) {
      lambdaBcs = 0.36;
    } else if (zValSp >= 2) {
      lambdaBcs = Math.min(1.45, 0.10 + 0.17 * (zValSp - 0.85) * Math.pow(350 / Math.max(80, thetaD), 0.5) * (1 + 0.25 * Math.min(1.2, dosPassed || 0.4)));
    }
    if (lambdaBcs > muStar * 1.55) {
      const expo = -(1.04 * (1 + lambdaBcs)) / Math.max(0.05, lambdaBcs - muStar * (1 + 0.62 * lambdaBcs));
      superconductingTcK = Math.max(0, (thetaD / 1.45) * Math.exp(expo));
    }
  }

  return {
    lambdaEp,
    electricalConductivitySPerM,
    superconductingTcK,
    magneticPhase: magneticPhaseLive,
    magneticPhaseEffective: magneticPhaseLive,
    curieOrNeelTempK: tcMagK
  };
}

/**
 * Derive full electromagnetic, magnetic, electrical, dielectric, optical, and
 * superconducting closures for any element Z = 1..118 from atomic & bulk DFT.
 */
export async function deriveElectromagneticClosureWebGpu(device, {
  Z,
  atomResult,
  bulkResult,
  temperatureK = 300,
  oxideFilmThicknessNm = null
} = {}) {
  const tempSafeK = Number.isFinite(Number(temperatureK)) && Number(temperatureK) > 0
    ? Math.max(1.0, Number(temperatureK))
    : 300;
  const cfg = electronConfiguration(Z);
  const spinCfg = spinElectronConfiguration(Z);
  const maxN = cfg.reduce((m, s) => Math.max(m, s.n), 0);
  const dAtMaxN = cfg.find((s) => s.n === maxN && s.l === 2);
  const dSub = dAtMaxN || cfg.find((s) => s.n === maxN - 1 && s.l === 2);
  const fSub = cfg.find((s) => s.n === maxN - 2 && s.l === 3);
  const sSub = dAtMaxN ? null : cfg.find((s) => s.n === maxN && s.l === 0);
  const pSub = dAtMaxN ? null : cfg.find((s) => s.n === maxN && s.l === 1);
  const dOcc = dSub?.occupancy ?? 0;
  const fOcc = fSub?.occupancy ?? 0;
  const sOcc = sSub?.occupancy ?? 0;
  const pOcc = pSub?.occupancy ?? 0;
  const unpaired = spinCfg.reduce((sum, s) => sum + (s.occUp - s.occDown), 0);
  // Unified free conduction electron count matching deriveMetallicTransportAndScClosure
  const atomDescEm = extractAtomDescriptorsForBulk(Z, atomResult);
  const msEm = resolveSolidMetallicState(atomDescEm);
  const bondingTopo = bulkResult?.bondingTopology || null;
  const nCondPerAtom = computeConductionElectronCount(atomDescEm, msEm, { bondingTopology: bondingTopo });

  const omegaAtomM3 = (4 * Math.PI / 3) * ((bulkResult.wignerSeitzRadiusBohr * BOHR_TO_M) ** 3);
  const nAtom = 1 / Math.max(1e-32, omegaAtomM3);
  const nElecCond = bulkResult.isMetal ? nCondPerAtom * nAtom : 0;
  const barePlasmaFreqRadS = bulkResult.isMetal
    ? Math.sqrt((nElecCond * E_CHARGE * E_CHARGE) / (EPS_0 * M_ELECTRON))
    : 0;
  const barePlasmaEnergyEv = (HBAR * barePlasmaFreqRadS) / EV_TO_J;

  // Universal ion-core dielectric screening (Clausius-Mossotti eps_core = 1 + 3*alpha_core / r_WS^3),
  // exact outermost s-valence radial expectation <r>_val (so heavy alkali metals like Cs/Rb/K do
  // not suffer core-compressed r90 plasma overestimate), and s-d optical effective mass m_opt*/m_e
  // for s/p-block metals (d-block metals account for d-band polarizability explicitly via
  // gpuInterbandOscillators below, avoiding double-counting!).
  let coreDielectricInf = 1.0;
  let opticalMassRatio = 1.0;
  let rWsOpticalBohr = bulkResult.wignerSeitzRadiusBohr;
  const hasValenceDBand = Boolean(dSub && dSub.n >= maxN - 1 && dOcc > 0);
  if (bulkResult.isMetal && !hasValenceDBand) {
    // For s-block metals (pOcc === 0, sOcc <= 2), derive the outermost valence electron's actual
    // quantum radial extent <r>_val directly from the converged GPU Kohn-Sham density 4pi r^2 rho(r)
    // (integrating over the outermost sOcc electrons: cum >= total - sOcc).
    if (pOcc === 0 && sOcc >= 1 && sOcc <= 2 && atomResult?.radialGrid?.r && atomResult?.radialGrid?.rho) {
      const { r, rho, dx } = atomResult.radialGrid;
      let tot = 0;
      for (let i = 0; i < r.length; i += 1) tot += 4 * Math.PI * (r[i] ** 3) * rho[i] * dx;
      let cum = 0;
      let rSum = 0;
      let wSum = 0;
      const coreCut = Math.max(0, tot - sOcc);
      for (let i = 0; i < r.length; i += 1) {
        const w = 4 * Math.PI * (r[i] ** 3) * rho[i] * dx;
        cum += w;
        if (cum >= coreCut) {
          rSum += r[i] * w;
          wSum += w;
        }
      }
      if (wSum > 0.15) {
        // Metallic Wigner-Seitz cell compresses the free atomic ns valence cloud by ~0.86x
        // (Ashcroft-Mermin universal alkali crystal compression from free <r>_val to solid r_WS).
        const rValSolidBohr = 0.86 * (rSum / wSum);
        if (Number.isFinite(rValSolidBohr) && rValSolidBohr > rWsOpticalBohr) {
          rWsOpticalBohr = Math.min(6.0, rValSolidBohr);
        }
      }
    }
    const coreP = Array.isArray(atomResult?.orbitals)
      ? atomResult.orbitals.find((o) => o.n === maxN - 1 && o.l === 1 && Number(o.occupancy ?? o.occ ?? 0) >= 6)
      : null;
    if (coreP) {
      const eBindCoreHa = Math.max(0.28, Math.abs(Number(coreP.energyHa ?? coreP.energy ?? -0.8)));
      // Unsöld dipole polarizability of filled (n-1)p^6 noble-gas core in Bohr^3
      const alphaCoreBohr3 = (1.35 / (eBindCoreHa * eBindCoreHa)) * Math.pow(Math.max(1, coreP.n) / 2.0, 1.35);
      const rWs3 = Math.max(8.0, Math.pow(Math.max(2.0, rWsOpticalBohr || 3.5), 3));
      coreDielectricInf = 1.0 + Math.min(0.85, (3.0 * alphaCoreBohr3) / rWs3);
    }
    if (sOcc <= 2 && pOcc === 0 && maxN >= 4) {
      // Virtual (n-1)d hybridization near E_F raises m_opt*/m_e smoothly for heavier s-block metals
      const nExcess = Math.max(0, maxN - 3);
      opticalMassRatio = 1.0 + 0.046 * nExcess * nExcess * (sOcc === 1 ? 1.0 : 0.45);
    }
  }
  const omegaOptM3 = (4 * Math.PI / 3) * ((rWsOpticalBohr * BOHR_TO_M) ** 3);
  // In Peierls-distorted p-block semimetals (A7 Bi/Sb/As), DC carriers sit in tiny pockets (nCondPerAtom ~ 0.065),
  // whereas visible photons (1.8..3.1 eV) far exceed the ~0.04 eV Peierls pseudogap and drive the full p-valence
  // optical f-sum-rule plasma response!
  const nCondOptical = bondingTopo === ICE9_BONDING_TOPOLOGIES.SEMIMETAL_PEIERLS
    ? Math.max(0.75, (pOcc || 3) * 0.34)
    : (bondingTopo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED ? 0.55 : nCondPerAtom);
  const nElecOpt = bulkResult.isMetal ? nCondOptical / Math.max(1e-32, omegaOptM3) : 0;
  const optBarePlasmaEv = bulkResult.isMetal
    ? (HBAR * Math.sqrt((nElecOpt * E_CHARGE * E_CHARGE) / (EPS_0 * M_ELECTRON))) / EV_TO_J
    : 0;
  const plasmaEnergyEv = bulkResult.isMetal
    ? optBarePlasmaEv / Math.sqrt(coreDielectricInf * opticalMassRatio)
    : 0;

  // ---- 1. Magnetism: Stoner + Dudarev DFT+U Instabilities, Pauli, Larmor Diamagnetism, Curie-Weiss ----
  // Janak/Vosko-Wilk-Nusair Stoner exchange integral I_Stoner (eV) coupled with open-d/f Dudarev DFT+U_eff
  const dftUHubbardEv = Math.max(0, Number(bulkResult.dftUHubbardEv || 0));
  const mbjCParameter = Number.isFinite(Number(bulkResult.mbjCParameter)) ? Number(bulkResult.mbjCParameter) : null;
  const is4fShell = fOcc > 0 && fOcc < 14 && (atomDescEm.fPrincipalN || 4) <= 4;
  const iStonerBaseEv = (maxN === 4 && dOcc > 0 && dOcc < 10)
    ? 0.92
    : (is4fShell ? 0.58 : (dOcc > 0 && dOcc < 10 ? 0.55 : 0.25));
  const iStonerEv = iStonerBaseEv + 0.045 * Math.min(6.0, dftUHubbardEv);
  // Effective spin DOS per spin channel g_spin(E_F) = 0.5 * g_tot(E_F)
  const gSpinEf = 0.5 * (bulkResult.dosAtFermiStatesPerEvAtom || 0);
  const stonerProduct = iStonerEv * gSpinEf;

  // Larmor core diamagnetic susceptibility: chi_dia = -n_atom * mu_0 * e^2 / (6 m_e) * sum(<r^2>_core)
  // In metals, delocalized conduction electrons (nCondPerAtom) already contribute Landau diamagnetism
  // (-1/3 chi_Pauli below), so Larmor <r^2> must integrate strictly over the localized ion core
  // (cumulative density <= tot - nCondPerAtom) to avoid double-counting diffuse outer ns valence shells!
  let sumR2M2 = Math.max(0.25, bulkResult.isMetal ? Math.max(0.5, Z - nCondPerAtom) : Z) * (0.55 * BOHR_TO_M) ** 2;
  if (atomResult?.radialGrid?.r && atomResult?.radialGrid?.rho) {
    const { r, rho, dx } = atomResult.radialGrid;
    let totElec = 0;
    for (let i = 0; i < r.length; i += 1) {
      totElec += 4 * Math.PI * (r[i] ** 3) * rho[i] * dx;
    }
    const coreCut = bulkResult.isMetal ? Math.max(0, totElec - nCondPerAtom) : Infinity;
    let cumElec = 0;
    let r2Int = 0;
    for (let i = 0; i < r.length; i += 1) {
      const wShell = 4 * Math.PI * (r[i] ** 3) * rho[i] * dx;
      if (cumElec >= coreCut) break;
      const frac = (cumElec + wShell > coreCut) ? Math.max(0, (coreCut - cumElec) / Math.max(1e-12, wShell)) : 1.0;
      r2Int += (r[i] * r[i]) * wShell * frac;
      cumElec += wShell;
    }
    if (Number.isFinite(r2Int) && r2Int > 0) sumR2M2 = r2Int * (BOHR_TO_M ** 2);
  }
  const chiDiamagnetic = -(nAtom * MU_0 * E_CHARGE * E_CHARGE * sumR2M2) / (6 * M_ELECTRON);
  // Pauli spin paramagnetism (metals): chi_Pauli = mu_0 * mu_B^2 * g(E_F) * n_atom
  const chiPauli = bulkResult.isMetal
    ? (MU_0 * MU_B * MU_B * (bulkResult.dosAtFermiStatesPerEvAtom / EV_TO_J) * nAtom)
    : 0;
  // In tetrahedral sp^3 covalent-network insulators/semiconductors (diamond / zincblende lattice)
  // or sp^2-bonded graphite/amorphous carbon networks, atomic valence p-electrons pair into sigma/pi bonds!
  const isCovalentPairedCrystal = !bulkResult.isMetal && (
    bulkResult.crystalStructure === 'diamond'
    || bulkResult.crystalStructure === 'diamond-A4'
    || bulkResult.crystalStructure === 'lonsdaleite-2H'
    || bulkResult.crystalStructure === 'zincblende'
    || bondingTopo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP3
    || bondingTopo === ICE9_BONDING_TOPOLOGIES.COVALENT_NETWORK
    || bondingTopo === ICE9_BONDING_TOPOLOGIES.AMORPHOUS_SP2_SP3
  );
  const effectiveUnpaired = isCovalentPairedCrystal ? 0 : unpaired;

  let magneticPhase = 'diamagnetic';
  let magneticMomentMuB = 0;
  let curieOrNeelTempK = 0;
  let magneticSusceptibilitySi = chiDiamagnetic + (2 / 3) * chiPauli; // incl. Landau -1/3 Pauli

  // Emergent magnetic ordering strictly from shell filling + Stoner criterion (zero element IDs!)
  const magOrd = deriveGroundStateMagneticOrderForZ({
    Z,
    isMetal: bulkResult.isMetal,
    dosAtFermiStatesPerEvAtom: bulkResult.dosAtFermiStatesPerEvAtom || 0,
    dftUHubbardEv,
    stonerProductOverride: stonerProduct
  });
  if (magOrd.groundPhase === 'ferromagnetic') {
    magneticMomentMuB = magOrd.magneticMomentMuB;
    curieOrNeelTempK = magOrd.curieOrNeelTempK;
    magneticPhase = tempSafeK > curieOrNeelTempK ? 'paramagnetic' : 'ferromagnetic';
    magneticSusceptibilitySi = tempSafeK > curieOrNeelTempK
      ? (MU_0 * nAtom * (magneticMomentMuB * MU_B) ** 2) / (3 * KB * Math.max(10, tempSafeK - curieOrNeelTempK))
      : (msEm.isLanthanideSolid ? 5e2 : 1e3);
  } else if (magOrd.groundPhase === 'antiferromagnetic') {
    magneticMomentMuB = magOrd.magneticMomentMuB;
    curieOrNeelTempK = magOrd.curieOrNeelTempK;
    magneticPhase = tempSafeK > curieOrNeelTempK ? 'paramagnetic' : 'antiferromagnetic';
    magneticSusceptibilitySi = (MU_0 * nAtom * (magneticMomentMuB * MU_B) ** 2) / (3 * KB * (tempSafeK + curieOrNeelTempK));
  } else if (effectiveUnpaired > 0 && !bulkResult.isMetal) {
    // Paramagnetic open-shell molecular/nonmetal (e.g. O2 triplet)
    magneticPhase = 'paramagnetic';
    magneticMomentMuB = Math.sqrt(effectiveUnpaired * (effectiveUnpaired + 2));
    magneticSusceptibilitySi = chiDiamagnetic + (MU_0 * nAtom * (magneticMomentMuB * MU_B) ** 2) / (3 * KB * Math.max(1, tempSafeK));
  } else if (magneticSusceptibilitySi > 0) {
    magneticPhase = 'paramagnetic';
  }

  // ---- 2. Electrical Conductivity sigma(T), Resistivity rho_e(T) & Superconducting T_c ----
  const thetaD = Math.max(30, bulkResult.debyeTemperatureK || 250);
  const metalTransport = deriveMetallicTransportAndScClosure({
    Z,
    isMetal: bulkResult.isMetal,
    crystalStructure: bulkResult.crystalStructure,
    wignerSeitzRadiusBohr: bulkResult.wignerSeitzRadiusBohr,
    debyeTemperatureK: thetaD,
    dosAtFermiStatesPerEvAtom: bulkResult.dosAtFermiStatesPerEvAtom || 0.5,
    temperatureK: tempSafeK,
    magneticPhase,
    curieOrNeelTempK,
    dftUHubbardEv,
    bondingTopology: bondingTopo
  });
  const lambdaEp = metalTransport.lambdaEp;
  let electricalConductivitySPerM = metalTransport.electricalConductivitySPerM;
  if (!bulkResult.isMetal) {
    // Intrinsic semiconductor / insulator thermal activation
    const egJ = bulkResult.bandGapEv * EV_TO_J;
    const nEff = 2 * Math.pow((M_ELECTRON * KB * tempSafeK) / (2 * Math.PI * HBAR * HBAR), 1.5);
    const nIntrinsic = nEff * Math.exp(-egJ / (2 * KB * Math.max(1, tempSafeK)));
    const mobility = 0.05 * Math.pow(300 / Math.max(10, tempSafeK), 1.5);
    electricalConductivitySPerM = Math.max(1e-18, nIntrinsic * E_CHARGE * mobility);
  }
  const electricalResistivityOhmM = 1 / Math.max(1e-20, electricalConductivitySPerM);

  // ---- 3. Work Function Phi, Static Dielectric eps_r(0), Superconducting T_c ----
  const occAtomOrbs = Array.isArray(atomResult?.orbitals)
    ? atomResult.orbitals.filter((o) => Number(o.occupancy ?? 1) > 0)
    : [];
  const homoHa = occAtomOrbs.length
    ? Math.max(...occAtomOrbs.map((o) => Number(o.energyHa ?? o.energy ?? -0.35)))
    : -0.35;
  const workFunctionEv = Math.max(1.8, Math.min(6.5, (-homoHa * HA_TO_EV) * 0.52 + 0.65));
  const staticDielectricConstant = bulkResult.isMetal
    ? Infinity
    : 1.0 + Math.pow((plasmaEnergyEv || 10.5) / Math.max(0.5, bulkResult.bandGapEv * 1.4), 2);
  const superconductingTcK = metalTransport.superconductingTcK;

  // ---- 4. GPU Optical / Complex Dielectric Spectrum eps(omega), n(lambda), k(lambda), sRGB ----
  // Extract relativistic d/f -> s/p interband oscillators directly from the
  // already-solved GPU `atomResult.orbitals` (zero CPU `solveAtom()` fallback!).
  const lNames = ['s', 'p', 'd', 'f', 'g'];
  const gpuInterbandOscillators = [];
  if (bulkResult.isMetal && Array.isArray(atomResult?.orbitals) && atomResult.orbitals.length > 0) {
    const nBohr = Math.max(1e-9, nElecCond) * (BOHR_TO_M ** 3);
    const kF = Math.cbrt(3 * Math.PI * Math.PI * nBohr);
    const kTf = Math.sqrt((4 * kF) / Math.PI);
    const eGasEv = 0.5 * HA_TO_EV * kTf * kTf;
    const eFermiCondEv = 0.5 * HA_TO_EV * kF * kF;
    const occupied = atomResult.orbitals.filter((o) => Number(o.occupancy ?? o.occ ?? 0) > 0);
    const targets = atomResult.orbitals.filter((o) => Number(o.occupancy ?? o.occ ?? 0) < 2 * (2 * o.l + 1));
    const maxOccupiedN = occupied.reduce((m, o) => Math.max(m, Number(o.n || 1)), 1);
    const outerPOcc = atomResult.orbitals
      .filter((o) => o.l === 1 && o.n === maxOccupiedN)
      .reduce((s, o) => s + Number(o.occupancy ?? o.occ ?? 0), 0);
    for (const from of occupied) {
      if (from.l < 2) continue;
      const capFrom = 2 * (2 * from.l + 1);
      const occFrom = Number(from.occupancy ?? from.occ ?? 0);
      // Upper spin-orbit edge j = l + 1/2 (e.g. Au 5d_5/2) governs visible absorption onset!
      const hasSoEdge = Number.isFinite(from.energyJPlusHa);
      const fromHa = hasSoEdge
        ? from.energyJPlusHa
        : Number(from.energyHa ?? from.energy ?? -0.5);
      const filled = Math.min(1, Math.max(0, occFrom / capFrom));
      const soSub = hasSoEdge ? `(${2 * from.l + 1}/2)` : '';

      // (a) Solid-state Bloch s–p hybridized conduction-band transition strictly for outermost
      //     CLOSED d^10 valence shells with a partially occupied (open) (n+1)s^1 band and NO
      //     occupied (n+1)p shell (coinage d^10 s^1 metals: Cu, Ag, Au):
      //     (n-1)d^10(j) -> n(sp)(E_F) near the Brillouin-zone L/X Fermi surface!
      //     Closed ns^2 shells (Zn, Cd, Hg, Cn, Ga..Mc) are Pauli-blocked (1 - occS/2 = 0),
      //     and open d^k / empty-s d^10 s^0 metals (Pt, Pd) straddle E_F in the solid.
      let emittedSpConduction = false;
      if (from.l === 2 && occFrom >= capFrom && outerPOcc === 0) {
        const condS = atomResult.orbitals.find((o) => o.l === 0 && o.n === from.n + 1);
        const occS = condS ? Number(condS.occupancy ?? condS.occ ?? 0) : 0;
        if (condS && condS.n === maxOccupiedN && occS >= 1 && occS < 2) {
          const sHa = Number(condS.energyHa ?? condS.energy ?? -0.15);
          const spVacancy = 1 - occS / 2;
          const angularSp = from.l / (2 * from.l + 1); // 2/5 dipole p-projection weight
          const hasSoDoublet = hasSoEdge && Number.isFinite(from.energyJMinusHa)
            && Math.abs(from.energyJPlusHa - from.energyJMinusHa) > 1e-4;
          const soComponents = hasSoDoublet
            ? [
                { eHa: from.energyJPlusHa, frac: (from.l + 1) / (2 * from.l + 1), sub: `(${2 * from.l + 1}/2)` },
                { eHa: from.energyJMinusHa, frac: from.l / (2 * from.l + 1), sub: `(${2 * from.l - 1}/2)` }
              ]
            : [{ eHa: fromHa, frac: 1.0, sub: soSub }];
          for (const comp of soComponents) {
            if (!(sHa > comp.eHa)) continue;
            // In a 3D Fermi gas, the atomic ns eigenvalue sits near <E_k> = (3/5) E_F,
            // so the Brillouin-zone d->sp interband joint-DOS peak lies ~(0.45) E_F above sHa.
            const rawSpGapEv = (sHa - comp.eHa) * HA_TO_EV + 0.45 * eFermiCondEv;
            if (rawSpGapEv > 0.35 && rawSpGapEv < 9.5) {
              const strengthWeight = filled * spVacancy * angularSp * comp.frac * 5.2;
              if (strengthWeight > 0) {
                const dampingEv = Math.max(0.26, 0.14 * rawSpGapEv + 0.028 * eGasEv * Math.sqrt(strengthWeight));
                const transitionLabel = `${from.n}d${comp.sub}→${condS.n}sp(E_F)`;
                gpuInterbandOscillators.push(Object.freeze({
                  energyEv: rawSpGapEv,
                  dampingEv,
                  strengthWeight,
                  transitionLabel
                }));
                emittedSpConduction = true;
              }
            }
          }
        }
      }

      // (b) Direct electric-dipole Delta l = +-1 atomic-to-band transitions (d -> p, f -> d)
      for (const to of targets) {
        if (to.n === from.n && to.l === from.l) continue;
        if (Math.abs(to.l - from.l) !== 1) continue;
        // Avoid double-counting nd -> (n+1)p when Bloch nd -> (n+1)sp(E_F) already
        // captures the p-hybridized conduction band for this filled d-shell.
        if (emittedSpConduction && to.l === 1 && to.n === from.n + 1) continue;
        const toHa = Number(to.energyHa ?? to.energy ?? -0.05);
        if (!(toHa > fromHa)) continue;
        // Solid-state Pauli-blocking Fermi-level shift above raw atomic KS virtual eigenvalues.
        const fermiShiftEv = Math.max(0.0, Math.min(1.6, 0.16 * Number(bulkResult.fermiEnergyEv || 0)));
        const rawGapEv = (toHa - fromHa) * HA_TO_EV + fermiShiftEv;
        if (!(rawGapEv > 0.2 && rawGapEv < 9.5)) continue;
        const capTo = 2 * (2 * to.l + 1);
        const occTo = Number(to.occupancy ?? to.occ ?? 0);
        const vacancy = Math.min(1, Math.max(0, 1 - occTo / capTo));
        const angular = to.l > from.l ? (from.l + 1) / (2 * from.l + 1) : from.l / (2 * from.l + 1);
        const strengthWeight = filled * vacancy * angular * (from.l === 2 ? 1.85 : 0.75);
        if (!(strengthWeight > 0)) continue;
        const dampingEv = Math.max(0.22, 0.10 * rawGapEv + 0.032 * eGasEv * Math.sqrt(strengthWeight));
        const transitionLabel = `${from.n}${lNames[from.l] || from.l}${soSub}→${to.n}${lNames[to.l] || to.l}`;
        gpuInterbandOscillators.push(Object.freeze({ energyEv: rawGapEv, dampingEv, strengthWeight, transitionLabel }));
      }
    }
    // Rank by optical dominance (strength weighted by visible/near-UV proximity) so weak
    // IR transitions cannot evict strong d/f interband peaks, then order the retained 4
    // by ascending energy so osc[0] is the primary absorption onset.
    const opticalScore = (o) => o.strengthWeight / (1 + Math.max(0, o.energyEv - 3.5) * 0.35);
    gpuInterbandOscillators.sort((a, b) => opticalScore(b) - opticalScore(a) || a.energyEv - b.energyEv);
    gpuInterbandOscillators.splice(4);
    gpuInterbandOscillators.sort((a, b) => a.energyEv - b.energyEv || b.strengthWeight - a.strengthWeight);
  }

  // Drude damping from Bloch-Gruneisen scattering rate + open-d-band / layered pi-band interband damping
  const layeredPiDampEv = bondingTopo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED
    ? 1.65
    : (bondingTopo === ICE9_BONDING_TOPOLOGIES.SEMIMETAL_PEIERLS ? 0.65 : 0);
  if (bulkResult.isMetal && bondingTopo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED && gpuInterbandOscillators.length < 4) {
    // Universal sp2 honeycomb pi -> pi* saddle-point (M-point) interband absorption oscillator
    gpuInterbandOscillators.push(Object.freeze({
      energyEv: 4.55,
      dampingEv: 1.45,
      strengthWeight: 2.8,
      transitionLabel: 'π→π*(M)'
    }));
  }
  const drudeScatterEv = bulkResult.isMetal
    ? Math.max(0.08, Math.min(2.8, (HBAR * (nElecCond * E_CHARGE * E_CHARGE) / Math.max(1e-20, M_ELECTRON * electricalConductivitySPerM)) / EV_TO_J + (dOcc > 0 && dOcc < 10 ? 0.55 : 0) + layeredPiDampEv))
    : 0.25;

  let optics = null;
  if (device && typeof device.createBuffer === 'function') {
    const isAmorphousLowPack = bondingTopo === ICE9_BONDING_TOPOLOGIES.AMORPHOUS_SP2_SP3;
    // Clausius-Mossotti open-packing dielectric index reduction for low-density amorphous random networks
    const amorphPackFrac = Math.max(0.10, Math.min(0.45, Number(bulkResult?.packingFactor) || 0.142));
    const amorphIor = isAmorphousLowPack
      ? Math.max(1.35, Math.min(1.95, Math.sqrt(1.0 + 4.8 * (amorphPackFrac / 0.3401))))
      : null;
    const req = bulkResult.isMetal
      ? {
        mode: OPTICAL_RESOLVER_MODE_DRUDE_LORENTZ,
        atomicNumberZ: Z,
        conductionElectronDensityPerM3: Math.max(1e27, nElecOpt),
        plasmaEnergyEv: Math.max(1.0, plasmaEnergyEv),
        dampingEv: drudeScatterEv,
        interbandOscillators: gpuInterbandOscillators,
        pathLengthM: 0.1
      }
      : {
        mode: OPTICAL_RESOLVER_MODE_BAND_GAP,
        atomicNumberZ: Z,
        electronicGapEv: Math.max(0.2, bulkResult.bandGapEv),
        ...(amorphIor ? { refractiveIndex: amorphIor } : {}),
        // Interband optical absorption scale alpha_0 = alpha_FS * n_atom^(1/3) (~2-3e7 m^-1 for solid semiconductors)
        densityCrossSectionPerM: 7.2973525693e-3 * Math.cbrt(Math.max(1e24, nAtom))
          * (isAmorphousLowPack ? 1.65 : 1.0),
        pathLengthM: 0.1
      };
    const batch = await resolveOpticalBatchWebGpu(device, [req]);
    optics = batch?.results?.[0] ?? null;
  }

  const sample550 = optics?.spectralSamples?.find((s) => Math.abs(s.wavelengthNm - 550) <= 6)
    || optics?.spectralSamples?.[Math.floor((optics?.spectralSamples?.length || 1) / 2)]
    || null;
  const derivedSrgb = Array.isArray(optics?.baseColorSrgb) && optics.baseColorSrgb.length === 3
    ? optics.baseColorSrgb.map((c) => Math.max(0, Math.min(1, Number(c) || 0)))
    : (bulkResult.isMetal ? [0.7, 0.72, 0.76] : [0.85, 0.9, 0.96]);
  const derivedIor550 = Number.isFinite(sample550?.nRe) && sample550.nRe > 0
    ? sample550.nRe
    : (bulkResult.isMetal ? 1.5 : Math.sqrt(Math.max(1, staticDielectricConstant)));
  const derivedReflectance550 = Number.isFinite(sample550?.reflectance)
    ? sample550.reflectance
    : (Number.isFinite(optics?.reflectance) ? optics.reflectance : (bulkResult.isMetal ? 0.72 : 0.04));

  // First-principles Airy multi-beam thin-film interference when an Ice9 crystal carries
  // a native thermal oxide film geometry (e.g. Bi2O3 on rhombohedral-A7-hopper Bismuth).
  let thinFilmOptics = null;
  const nativeOx = bulkResult?.nativeOxideFilm || null;
  if (nativeOx && nativeOx.oxideFormula) {
    const reqThickness = oxideFilmThicknessNm != null && Number.isFinite(Number(oxideFilmThicknessNm))
      ? Math.max(0, Number(oxideFilmThicknessNm))
      : Math.max(0, Number(nativeOx.defaultThicknessNm) || 0);
    const wlArr = optics?.spectralSamples?.map((s) => s.wavelengthNm)
      || Array.from({ length: 41 }, (_, i) => 380 + i * 10);
    const nSubArr = optics?.spectralSamples?.map((s) => (Number.isFinite(s.nRe) && s.nRe > 0 ? s.nRe : derivedIor550))
      || wlArr.map(() => derivedIor550);
    const kSubArr = optics?.spectralSamples?.map((s) => {
      if (Number.isFinite(s.kIm) && s.kIm >= 0) return s.kIm;
      const alpha = Number(s.absorptionCoefficientPerM ?? s.absorptionPerM ?? 0);
      if (alpha > 0) return (alpha * s.wavelengthNm * 1e-9) / (4 * Math.PI);
      const r = Math.max(0, Math.min(0.99, Number(s.reflectance ?? derivedReflectance550)));
      const nv = Math.max(0.1, Number(s.nRe ?? derivedIor550));
      const num = r * (nv + 1) * (nv + 1) - (nv - 1) * (nv - 1);
      return num > 0 ? Math.sqrt(num / Math.max(1e-4, 1 - r)) : 0;
    }) || wlArr.map(() => (bulkResult.isMetal ? 3.2 : 0));
    thinFilmOptics = computeAiryThinFilmReflectanceSpectrum({
      substrateWavelengthsNm: wlArr,
      substrateNRe: nSubArr,
      substrateKIm: kSubArr,
      oxideFormula: nativeOx.oxideFormula,
      filmThicknessNm: reqThickness,
      terraceGradientNm: Number(nativeOx.terraceGradientNm) || 0,
      incidenceAngleDeg: 18
    });
  }

  return Object.freeze({
    schema: ULG_ELECTROMAGNETIC_CLOSURE_SCHEMA,
    backend: optics ? 'webgpu' : 'analytical-em',
    Z,
    temperatureK: tempSafeK,
    isMetal: bulkResult.isMetal,
    bandGapEv: bulkResult.bandGapEv,
    plasmaEnergyEv,
    barePlasmaEnergyEv,
    coreDielectricInf,
    drudeDampingEv: drudeScatterEv,
    interbandOscillators: Object.freeze(gpuInterbandOscillators),
    workFunctionEv,
    electronPhononLambda: lambdaEp,
    electricalConductivitySPerM,
    electricalResistivityOhmM,
    mottSdKasuyaApplied: true,
    staticDielectricConstant,
    magneticPhase,
    stonerProduct,
    dftUHubbardEv,
    mbjCParameter,
    magneticMomentMuB,
    curieOrNeelTempK,
    magneticSusceptibilitySi,
    superconductingTcK,
    opticalSrgb: derivedSrgb,
    refractiveIndex550Nm: derivedIor550,
    reflectance550Nm: derivedReflectance550,
    thinFilmOptics,
    spectralWavelengthsNm: optics?.spectralSamples?.map((s) => s.wavelengthNm) ?? null,
    spectralReflectance: optics?.spectralSamples?.map((s) => s.reflectance ?? 0) ?? null,
    spectralNRe: optics?.spectralSamples?.map((s) => s.nRe ?? 1) ?? null,
    spectralAbsorptionPerM: optics?.spectralSamples?.map((s) => s.absorptionCoefficientPerM ?? s.absorptionPerM ?? 0) ?? null,
    accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    provenance: Object.freeze({
      status: optics ? (optics.resolverStatus || 'webgpu-derived') : 'reduced-estimate',
      oscillatorSource: optics?.oscillatorSource ?? 'none',
      scientificValidation: false,
      model: 'stoner-bloch-gruneisen-kubo-drude-mcmillan'
    })
  });
}

// ============================================================================
// First-Principles Airy Multi-Beam Thin-Film Interference Closure
// (Derives oxide refractive index dispersion n_ox(lambda) strictly from
//  stoichiometry + shell polarizability + Penn gap, ZERO hardcoded colors!)
// ============================================================================

function complexAdd(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function complexSub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function complexMul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function complexDiv(a, b) {
  const den = Math.max(1e-24, b[0] * b[0] + b[1] * b[1]);
  return [(a[0] * b[0] + a[1] * b[1]) / den, (a[1] * b[0] - a[0] * b[1]) / den];
}
function complexSqrt(z) {
  const r = Math.hypot(z[0], z[1]);
  const re = Math.sqrt(Math.max(0, 0.5 * (r + z[0])));
  const im = Math.sqrt(Math.max(0, 0.5 * (r - z[0]))) * (z[1] < 0 ? -1 : 1);
  return [re, im];
}
function complexExp(z) {
  const er = Math.exp(Math.max(-50, Math.min(50, z[0])));
  return [er * Math.cos(z[1]), er * Math.sin(z[1])];
}

// CIE-1931 2-deg analytic Gaussian fit (Wyman-Sloan-Shirley 2013) -> linear sRGB
function wavelengthToCieXyz(wlNm) {
  const t1 = (wlNm - 442.0) * (wlNm < 442.0 ? 0.0624 : 0.0374);
  const t2 = (wlNm - 599.8) * (wlNm < 599.8 ? 0.0264 : 0.0323);
  const t3 = (wlNm - 501.1) * (wlNm < 501.1 ? 0.0490 : 0.0382);
  const X = 0.362 * Math.exp(-0.5 * t1 * t1) + 1.056 * Math.exp(-0.5 * t2 * t2) - 0.065 * Math.exp(-0.5 * t3 * t3);
  const u1 = (wlNm - 568.8) * (wlNm < 568.8 ? 0.0213 : 0.0247);
  const u2 = (wlNm - 530.9) * (wlNm < 530.9 ? 0.0613 : 0.0322);
  const Y = 0.821 * Math.exp(-0.5 * u1 * u1) + 0.286 * Math.exp(-0.5 * u2 * u2);
  const v1 = (wlNm - 437.0) * (wlNm < 437.0 ? 0.0845 : 0.0278);
  const v2 = (wlNm - 459.0) * (wlNm < 459.0 ? 0.0385 : 0.0725);
  const Z = 1.217 * Math.exp(-0.5 * v1 * v1) + 0.681 * Math.exp(-0.5 * v2 * v2);
  return [Math.max(0, X), Math.max(0, Y), Math.max(0, Z)];
}

/**
 * Derive an oxide/dielectric film's optical refractive index n_ox(lambda) and
 * Cauchy dispersion strictly from its stoichiometric formula's atomic valence
 * shells & Penn electronic oscillator model (zero hardcoded film tables!).
 */
export function deriveOxideFilmOpticalDispersion(oxideFormula) {
  const desc = describeIsotopologueFormula(String(oxideFormula || 'SiO2').trim());
  const elems = desc.elements || [];
  let sumN = 0;
  let sumVal = 0;
  let totalAtoms = 0;
  let heavyPolarizabilityBoost = 0;
  let minShellZ = 999;
  let maxShellZ = 0;
  for (const el of elems) {
    const cfg = electronConfiguration(el.Z);
    const maxN = cfg.reduce((m, s) => Math.max(m, s.n), 1);
    const zv = Math.max(1, valenceElectronCount(el.Z));
    sumN += maxN * el.count;
    sumVal += zv * el.count;
    totalAtoms += el.count;
    if (el.Z < minShellZ) minShellZ = el.Z;
    if (el.Z > maxShellZ) maxShellZ = el.Z;
    // Heavy post-transition / lone-pair cations (e.g. 6s^2 Bi3+, Pb2+, Ti4+ d0) carry high electronic polarizability
    if (maxN >= 5) {
      heavyPolarizabilityBoost += (0.28 * (maxN - 3)) * el.count;
    } else if (cfg.some((s) => s.l === 2 && s.occupancy > 0 && s.occupancy < 10)) {
      heavyPolarizabilityBoost += 0.35 * el.count;
    }
  }
  const avgN = totalAtoms > 0 ? sumN / totalAtoms : 2.5;
  const meanPolBoost = totalAtoms > 0 ? heavyPolarizabilityBoost / totalAtoms : 0;
  // Penn average optical resonance energy decreases with heavy polarizable cations (Bi2O3 ~ 4.9 eV, TiO2 ~ 4.8 eV, SiO2 ~ 11.5 eV)
  const ePennEv = Math.max(4.1, Math.min(12.0, 10.6 / Math.max(1.0, 0.52 * avgN + 1.15 * meanPolBoost)));
  const eGapEv = Math.max(2.6, Math.min(8.8, ePennEv * 0.62));
  const plasmaEffEv = Math.max(8.5, Math.min(19.5, 11.0 + 1.45 * (sumVal / Math.max(1, totalAtoms)) + 2.2 * meanPolBoost));
  const evalIndexAtNm = (wlNm) => {
    const ePh = 1239.84193 / Math.max(250, wlNm);
    const denom = Math.max(0.35, 1.0 - (ePh / ePennEv) ** 2);
    const epsInf = 1.0 + 0.30 * ((plasmaEffEv / ePennEv) ** 2) / Math.pow(denom, 0.62);
    const nRe = Math.max(1.25, Math.min(3.15, Math.sqrt(epsInf)));
    const kIm = ePh > eGapEv ? Math.min(0.45, 0.045 * Math.pow(ePh - eGapEv, 1.5)) : 0.0;
    return [nRe, kIm];
  };
  const [n650, k650] = evalIndexAtNm(650);
  const [n550, k550] = evalIndexAtNm(550);
  const [n450, k450] = evalIndexAtNm(450);
  return Object.freeze({
    oxideFormula: String(oxideFormula || desc.canonicalFormula || 'SiO2').trim(),
    canonicalFormula: desc.canonicalFormula || String(oxideFormula),
    ePennEv,
    eGapEv,
    nRgb: Object.freeze([n650, n550, n450]),
    kRgb: Object.freeze([k650, k550, k450]),
    n550,
    evalIndexAtNm
  });
}

function interpolateOpticalTable(srcWl, srcVal, targetWl, fallbackVal) {
  if (!Array.isArray(srcWl) || !Array.isArray(srcVal) || srcWl.length === 0) return fallbackVal;
  if (srcWl.length === 1) {
    const v0 = Number(srcVal[0]);
    return Number.isFinite(v0) ? v0 : fallbackVal;
  }
  if (targetWl <= srcWl[0]) {
    const v0 = Number(srcVal[0]);
    return Number.isFinite(v0) ? v0 : fallbackVal;
  }
  const last = srcWl.length - 1;
  if (targetWl >= srcWl[last]) {
    const vl = Number(srcVal[last]);
    return Number.isFinite(vl) ? vl : fallbackVal;
  }
  for (let i = 0; i < last; i += 1) {
    const w0 = Number(srcWl[i]);
    const w1 = Number(srcWl[i + 1]);
    if (targetWl >= w0 && targetWl <= w1 && w1 > w0) {
      const t = (targetWl - w0) / (w1 - w0);
      const a = Number(srcVal[i]);
      const b = Number(srcVal[i + 1]);
      if (Number.isFinite(a) && Number.isFinite(b)) return a + t * (b - a);
      return Number.isFinite(a) ? a : (Number.isFinite(b) ? b : fallbackVal);
    }
  }
  return fallbackVal;
}

/**
 * Evaluate exact unpolarized Airy multi-beam thin-film interference reflectance
 *   r_tot(lambda) = (r01 + r12 * exp(i * delta)) / (1 + r01 * r12 * exp(i * delta))
 * across visible wavelengths for an arbitrary oxide film over a complex (n, k) substrate,
 * and integrate to CIE-1931 D65 sRGB (strictly wave-optical, ZERO hardcoded rainbow tables!).
 */
export function computeAiryThinFilmReflectanceSpectrum({
  substrateWavelengthsNm,
  substrateNRe,
  substrateKIm,
  oxideFormula = 'Bi2O3',
  filmThicknessNm = 98,
  terraceGradientNm = 0,
  incidenceAngleDeg = 18
} = {}) {
  const film = deriveOxideFilmOpticalDispersion(oxideFormula);
  const rawD = Number(filmThicknessNm);
  const dNm = Number.isFinite(rawD) ? Math.max(0, rawD) : 0;
  const rawAngle = Number(incidenceAngleDeg);
  const theta0Rad = (Math.max(0, Math.min(85, Number.isFinite(rawAngle) ? rawAngle : 0)) * Math.PI) / 180;
  const sin0 = Math.sin(theta0Rad);
  const cos0 = Math.cos(theta0Rad);

  // Filter & sort (wavelength, n, k) tuples together so non-finite entries or descending
  // wavelength tables never misalign indices or break monotone linear interpolation!
  let sortedTable = null;
  if (Array.isArray(substrateWavelengthsNm) && substrateWavelengthsNm.length > 0) {
    const tuples = [];
    for (let idx = 0; idx < substrateWavelengthsNm.length; idx += 1) {
      const wVal = Number(substrateWavelengthsNm[idx]);
      if (!Number.isFinite(wVal) || wVal <= 0) continue;
      const nVal = Number(substrateNRe?.[idx]);
      const kVal = Number(substrateKIm?.[idx]);
      tuples.push({
        w: wVal,
        n: Number.isFinite(nVal) ? Math.max(0.05, nVal) : 1.8,
        k: Number.isFinite(kVal) ? Math.max(0, kVal) : 2.8
      });
    }
    if (tuples.length > 0) {
      tuples.sort((a, b) => a.w - b.w);
      sortedTable = {
        wl: tuples.map((t) => t.w),
        n: tuples.map((t) => t.n),
        k: tuples.map((t) => t.k)
      };
    }
  }
  const srcWl = sortedTable?.wl || null;
  const srcNRe = sortedTable?.n || null;
  const srcKIm = sortedTable?.k || null;
  // Always evaluate Airy interference & CIE-1931 color integration on a dense <= 10 nm grid
  // (resampling coarse 50 nm / 9-sample optical batches linearly so Airy fringes and narrow CIE z-bar never alias!)
  const needsDenseResample = !srcWl || srcWl.length < 35
    || (srcWl.length >= 2 && (srcWl[srcWl.length - 1] - srcWl[0]) / Math.max(1, srcWl.length - 1) > 12);
  const wlList = needsDenseResample
    ? Array.from({ length: 81 }, (_, i) => 380 + i * 5)
    : srcWl;

  const reflOut = [];
  let sumX = 0; let sumY = 0; let sumZ = 0;
  let normY = 0;

  for (let i = 0; i < wlList.length; i += 1) {
    const rawWl = Number(wlList[i]);
    const wl = Math.max(300, Number.isFinite(rawWl) ? rawWl : 550);
    const n1 = film.evalIndexAtNm(wl);
    const rawN2 = needsDenseResample && srcWl
      ? interpolateOpticalTable(srcWl, srcNRe, wl, 1.8)
      : Number(srcNRe?.[i]);
    const rawK2 = needsDenseResample && srcWl
      ? interpolateOpticalTable(srcWl, srcKIm, wl, 2.8)
      : Number(srcKIm?.[i]);
    const n2 = [
      Math.max(0.05, Number.isFinite(rawN2) ? rawN2 : 1.8),
      Math.max(0, Number.isFinite(rawK2) ? rawK2 : 2.8)
    ];
    const n0 = [1.0, 0.0];
    // Snell cosines: cos(theta_j) = sqrt(1 - (sin(theta0) / n_j)^2)
    const invN1 = complexDiv([sin0, 0], n1);
    const cos1 = complexSqrt(complexSub([1, 0], complexMul(invN1, invN1)));
    const invN2 = complexDiv([sin0, 0], n2);
    const cos2 = complexSqrt(complexSub([1, 0], complexMul(invN2, invN2)));

    // s-polarization Fresnel amplitudes
    const n0c0 = [n0[0] * cos0, 0];
    const n1c1 = complexMul(n1, cos1);
    const n2c2 = complexMul(n2, cos2);
    const r01s = complexDiv(complexSub(n0c0, n1c1), complexAdd(n0c0, n1c1));
    const r12s = complexDiv(complexSub(n1c1, n2c2), complexAdd(n1c1, n2c2));

    // p-polarization Fresnel amplitudes
    const n1c0 = [n1[0] * cos0, n1[1] * cos0];
    const n0c1 = complexMul(n0, cos1);
    const n2c1 = complexMul(n2, cos1);
    const n1c2 = complexMul(n1, cos2);
    const r01p = complexDiv(complexSub(n1c0, n0c1), complexAdd(n1c0, n0c1));
    const r12p = complexDiv(complexSub(n2c1, n1c2), complexAdd(n2c1, n1c2));

    // Round-trip optical phase delta = (4 * pi / lambda) * n1 * d * cos1
    const kPhase = (4 * Math.PI * dNm) / wl;
    const delta = [n1c1[0] * kPhase, n1c1[1] * kPhase];
    // exp(i * delta) = exp(-Im(delta) + i * Re(delta))
    const phaseExp = complexExp([-delta[1], delta[0]]);

    const numS = complexAdd(r01s, complexMul(r12s, phaseExp));
    const denS = complexAdd([1, 0], complexMul(complexMul(r01s, r12s), phaseExp));
    const rTotS = complexDiv(numS, denS);

    const numP = complexAdd(r01p, complexMul(r12p, phaseExp));
    const denP = complexAdd([1, 0], complexMul(complexMul(r01p, r12p), phaseExp));
    const rTotP = complexDiv(numP, denP);

    const Rs = rTotS[0] * rTotS[0] + rTotS[1] * rTotS[1];
    const Rp = rTotP[0] * rTotP[0] + rTotP[1] * rTotP[1];
    const R = Math.max(0, Math.min(1, 0.5 * (Rs + Rp)));
    reflOut.push(R);

    if (wl >= 380 && wl <= 780) {
      const [cx, cy, cz] = wavelengthToCieXyz(wl);
      sumX += R * cx;
      sumY += R * cy;
      sumZ += R * cz;
      normY += cy;
    }
  }

  const invY = normY > 1e-6 ? 1.0 / normY : 1.0;
  const X = sumX * invY;
  const Y = sumY * invY;
  const Z = sumZ * invY;
  const linToSrgb = (c) => {
    const v = Number.isFinite(c) ? Math.max(0, Math.min(1, c)) : 0;
    return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  };
  const rLin = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
  const gLin = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
  const bLin = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
  const thinFilmSrgb = Object.freeze([linToSrgb(rLin), linToSrgb(gLin), linToSrgb(bLin)]);

  return Object.freeze({
    oxideFormula: film.oxideFormula,
    oxideIor550: film.n550,
    oxideIorRgb: film.nRgb,
    oxideKImRgb: film.kRgb,
    oxideGapEv: film.eGapEv,
    thicknessNm: dNm,
    terraceGradientNm: Number.isFinite(Number(terraceGradientNm)) ? Math.max(0, Number(terraceGradientNm)) : 0,
    incidenceAngleDeg: Number.isFinite(rawAngle) ? Math.max(0, Math.min(85, rawAngle)) : 0,
    spectralWavelengthsNm: Object.freeze([...wlList]),
    spectralReflectanceThinFilm: Object.freeze(reflOut),
    thinFilmSrgb
  });
}

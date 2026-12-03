// First-Principles Causal Top-Down Astrophysical Cascade Generator
// (`src/runtime/astrophysics/causalNebularSystemGenerator.js`).
//
// Strictly Star Spec v0.4 & ULG General-Law Thesis compliant:
//   - ZERO hardcoded "Earth" in every star system!
//   - Cosmic Epoch `(z, t_cosmic, rho_env)` -> Galaxy Morphology, Gas Fraction,
//     Star Formation History, & Radial/Vertical Metallicity Gradient `[Fe/H](R, z)` & `C/O`.
//   - Galactic Location `(R_gal, |z_gal|, popTag, galaxyEnv)` -> Kroupa / Pop-III IMF
//     Stellar Mass, Age, Evolutionary Stage (`evaluateStellarEvolutionaryState`), Spectral
//     Class (O/B/A/F/G/K/M, Pop III, RGB, WD, NS), & Mass-Dependent Multiplicity
//     (Single, Close P-Type Binary, Wide S-Type Binary, Hierarchical `(A+B)+C` Trinary).
//   - Protoplanetary Nebular Theory (`[Fe/H]`, `C/O`, `Sigma_solid(r)`, `r_sil`, `r_snow`,
//     `r_CO`, Kopparapu HZ, Holman-Wiegert binary stability bounds) -> Emergent Planetary
//     Systems (Lava Worlds, Iron Cores, Carbon Worlds, Hot Jupiters, Super-Earths,
//     Ocean Worlds, Gas/Ice Giants with rings & moons, and "Earth-like" habitable worlds
//     ONLY when nebular metallicity, stellar flux, orbital stability, & volatiles permit!).
//   - Every generated body carries exact physical & elemental descriptors (`coreZ`, `mantleZ`,
//     `surfZ`, `centralP`, `surfacePressurePa`, `tempK`, `volatileMassFrac`, `particulateMassFrac`)
//     that cascade all the way down through L4 Interior/Weather/Surface -> L5 MD -> L6 Atom -> L7 Nucleus!

import {
  evaluateCosmicEpochState,
  evaluateStellarEvolutionaryState
} from './cosmicEpochState.js';
import { EARTH_MASS_SOLAR } from './solarSystemNBodyGpu.js';
import { resolvePlanetarySurfacePbrOptics } from '../material/materialPbrOpticsBridge.js';

export const ULG_CAUSAL_NEBULAR_CASCADE_SCHEMA = 'ulg.astrophysics.causal-nebular-cascade.v1';

const SYSTEM_PREFIXES = Object.freeze([
  'Vela', 'Kepler', 'Cygnus', 'Lyra', 'Carina', 'Draco', 'Perseus',
  'Norma', 'Scutum', 'Centauri', 'Aurelia', 'Eridani', 'Pavonis', 'Ceti', 'Tauri', 'Hydrae'
]);
const PLANET_LETTERS = 'bcdefghijklm';
const ROMAN = Object.freeze(['I', 'II', 'III', 'IV', 'V', 'VI']);

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashCoords(a, b, c, seed = 1) {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  const mix = (v) => {
    const q = Math.round(Number(v) * 1000) | 0;
    h = Math.imul(h ^ q, 0x85ebca6b) >>> 0;
    h = ((h ^ (h >>> 13)) >>> 0);
  };
  mix(a); mix(b); mix(c);
  return h >>> 0;
}

/**
 * Physical Planck blackbody RGB approximation from effective stellar temperature `T_eff (K)`.
 */
export function blackbodyStarColors(tempK) {
  const t = Math.max(2200, Math.min(55000, Number(tempK) || 5778));
  if (t >= 26000) return { color0: [0.62, 0.78, 1.0], color1: [0.36, 0.56, 1.0], spectral: 'O' };
  if (t >= 10500) return { color0: [0.74, 0.86, 1.0], color1: [0.48, 0.68, 1.0], spectral: 'B' };
  if (t >= 7400)  return { color0: [0.88, 0.93, 1.0], color1: [0.66, 0.78, 0.98], spectral: 'A' };
  if (t >= 6000)  return { color0: [1.0, 0.97, 0.88], color1: [0.95, 0.84, 0.60], spectral: 'F' };
  if (t >= 5200)  return { color0: [1.0, 0.93, 0.74], color1: [1.0, 0.60, 0.20], spectral: 'G' };
  if (t >= 3750)  return { color0: [1.0, 0.76, 0.46], color1: [0.94, 0.42, 0.14], spectral: 'K' };
  return { color0: [1.0, 0.50, 0.28], color1: [0.78, 0.18, 0.08], spectral: 'M' };
}

function classifySpectralCode(evo, isPopIII = false) {
  if (evo.stage === 'white-dwarf' || evo.stage === 'planetary-nebula') return 'DA-WD';
  if (evo.stage === 'neutron-star' || evo.stage === 'supernova-remnant-pwn') return 'NS';
  if (evo.stage === 'stellar-black-hole' || evo.stage === 'hypernova-remnant') return 'BH';
  if (evo.stage === 'brown-dwarf') return evo.effectiveTempK > 1400 ? 'L-BD' : 'T-BD';
  if (evo.stage === 'red-giant' || evo.stage === 'agb-superwind') return evo.effectiveTempK < 3600 ? 'M2III' : 'K2III';
  const bb = blackbodyStarColors(evo.effectiveTempK);
  const sub = Math.max(0, Math.min(9, Math.round(9 - ((evo.effectiveTempK % 1200) / 1200) * 9)));
  return isPopIII ? `PopIII-${bb.spectral}` : `${bb.spectral}${sub}V`;
}

/**
 * Holman & Wiegert (1999) dynamical orbital stability boundaries for binary stars!
 *   - Circumbinary (P-type): stable for `a_p > rCritP`
 *   - Circumstellar (S-type): stable for `a_p < rCritS`
 */
export function evaluateHolmanWiegertLimits(aBinAu, eBin, massRatioMu) {
  const a = Math.max(1e-4, Number.isFinite(Number(aBinAu)) ? Number(aBinAu) : 0.2);
  const e = Math.max(0, Math.min(0.65, Number.isFinite(Number(eBin)) ? Number(eBin) : 0.05));
  const mu = Math.max(0.05, Math.min(0.5, Number.isFinite(Number(massRatioMu)) ? Number(massRatioMu) : 0.35));
  const e2 = e * e;
  const mu2 = mu * mu;
  const rCritP = a * (1.60 + 5.10 * e - 2.22 * e2 + 4.12 * mu - 4.27 * e * mu - 5.09 * mu2 + 4.61 * e2 * mu2);
  const rCritS = a * (0.464 - 0.380 * mu - 0.631 * e + 0.586 * mu * e + 0.150 * e2 - 0.198 * mu * e2);
  return {
    rCritPAu: Math.max(a * 1.85, rCritP),
    rCritSAu: Math.max(0.02, rCritS)
  };
}

/**
 * STAGE 1 (L0 -> L1): Derive Galactic Morphology, Gas Fraction, Enrichment, & Star Formation
 * strictly from Cosmic Epoch `(z, t_cosmic)` and Comoving Cosmic-Web Environment `(posMpc, overdensity)`!
 */
export function deriveGalaxyEnvironmentFromCosmicContext({
  cosmicEpoch = null,
  regionPosMpc = [0, 0, 0],
  localOverdensity = 1.0,
  tidalSpinLambda = null,
  gpuCoalescedHalo = false,
  seed = 20261125
} = {}) {
  const ep = cosmicEpoch || evaluateCosmicEpochState({ redshiftZ: 0.0 });
  const z = Number(ep.redshiftZ) || 0;
  const ageCosmicGyr = Math.max(0.05, Number(ep.cosmicAgeGyr) || 13.8);
  const delta = Math.max(0.15, Math.min(12.0, Number(localOverdensity) || 1.0));
  const spinL = Number.isFinite(Number(tidalSpinLambda)) ? Math.max(0.005, Math.min(0.25, Number(tidalSpinLambda))) : null;
  const h = hashCoords(regionPosMpc[0] || 0, regionPosMpc[1] || 0, regionPosMpc[2] || 0, seed ^ 0x101);
  const rand = mulberry32(h);

  // Realistic Dressler (1980) Morphology–Density + Tidal-Torque Spin (Peebles 1969) Relation:
  // Cluster cores (high delta, low spin) -> Giant Ellipticals & Mergers;
  // High tidal-torque filaments -> Grand-Design & Barred Spirals;
  // Voids & Halos -> Globular Clusters & Dwarf Tidal Streams!
  let morphology = 'disk';
  let morphologyLabel = 'Grand-Design Spiral';
  if (z >= 4.5) {
    morphology = 'proto';
    morphologyLabel = 'Primordial High-z Protogalaxy';
  } else if (z >= 1.4) {
    morphology = delta > 2.2 ? 'binary' : 'proto';
    morphologyLabel = morphology === 'binary' ? 'Cosmic-Noon Starburst Merger' : 'High-z Clumpy Starburst Disk';
  } else if (z < -0.15) {
    // Far-future accelerated Λ-era: depleted gas, mostly red ellipticals, globulars & aging barred spirals
    const rF = rand();
    morphology = delta > 1.25 ? 'sphere' : (rF < 0.35 ? 'globular' : 'barred');
    morphologyLabel = morphology === 'sphere' ? 'Evolved Giant Elliptical (E2)' : (morphology === 'globular' ? 'Ancient Halo Globular Cluster' : 'Aging Barred Spiral');
  } else if (delta > 2.15 && (spinL == null || spinL < 0.055)) {
    morphology = rand() < 0.68 ? 'sphere' : 'binary';
    morphologyLabel = morphology === 'sphere' ? 'Cluster-Core Giant Elliptical (E2)' : 'Interacting Major Merger Pair';
  } else if (delta < 0.68) {
    morphology = rand() < 0.52 ? 'globular' : 'dwarf-stream';
    morphologyLabel = morphology === 'globular' ? 'Metal-Poor Globular Cluster (GC)' : 'Void-Edge Dwarf & Tidal Stream';
  } else if (spinL != null && spinL >= 0.068) {
    morphology = delta > 1.65 ? 'barred' : 'disk';
    morphologyLabel = morphology === 'barred' ? 'High-Spin Barred Spiral (SBb)' : 'High-Spin Grand-Design Spiral (Sc)';
  } else if (delta > 1.42) {
    const rG = rand();
    if (rG < 0.34) { morphology = 'sphere'; morphologyLabel = 'Group Elliptical / Lenticular (E4/S0)'; }
    else if (rG < 0.72) { morphology = 'barred'; morphologyLabel = 'Barred Spiral (SBb)'; }
    else { morphology = 'disk'; morphologyLabel = 'Grand-Design Spiral (Sa/Sb)'; }
  } else {
    const rS = rand();
    if (rS < 0.54) { morphology = 'disk'; morphologyLabel = 'Grand-Design Spiral (Sc/Sb)'; }
    else { morphology = 'barred'; morphologyLabel = 'Barred Spiral (SBb)'; }
  }

  // Mass-metallicity & redshift chemical enrichment relation (Maiolino+ 2008 / Zahid+ 2014)
  const baseZSolar = Math.max(1e-4, Number(ep.meanMetallicitySolar) || 1.0);
  const densityBoost = Math.pow(delta, 0.28);
  const morphFactor = morphology === 'globular' ? 0.08 : (morphology === 'dwarf-stream' ? 0.35 : (morphology === 'sphere' ? 1.45 : 1.0));
  const meanMetallicitySolar = Math.max(1e-4, Math.min(3.2, baseZSolar * densityBoost * morphFactor));
  const baseFeH = Math.log10(meanMetallicitySolar);

  // Gas fraction f_gas falls with cosmic time and cluster quenching
  const baseGas = Number(ep.galaxyGasFraction ?? ep.haloGasFraction) || 0.16;
  const gasFraction = Math.max(
    0.01,
    Math.min(0.88, baseGas * (morphology === 'sphere' ? 0.22 : (morphology === 'globular' ? 0.05 : 1.0)))
  );
  // Galactic mean C/O ratio rises slowly with AGB carbon enrichment at late epochs
  const baseCO = Math.max(0.32, Math.min(0.88, 0.38 + 0.18 * Math.min(1.4, meanMetallicitySolar) + (rand() - 0.5) * 0.12));

  return Object.freeze({
    schema: ULG_CAUSAL_NEBULAR_CASCADE_SCHEMA,
    cosmicEraId: ep.eraId || 'present-day',
    redshiftZ: z,
    cosmicAgeGyr: ageCosmicGyr,
    localOverdensity: delta,
    tidalSpinLambda: spinL ?? Number((0.024 + rand() * 0.056).toFixed(4)),
    regionPosMpc: Object.freeze([regionPosMpc[0] || 0, regionPosMpc[1] || 0, regionPosMpc[2] || 0]),
    morphology,
    morphologyLabel,
    meanMetallicitySolar,
    baseFeH,
    baseCO,
    gasFraction,
    isPrimordialPopIII: z >= 7.5 || meanMetallicitySolar < 0.004,
    seed: h
  });
}

/**
 * Sample a star mass (M_sun) from Kroupa (2001) broken power-law IMF or top-heavy Pop III IMF.
 */
function sampleImfMassSolar(rand, { isPopIII = false, isYoungArm = false, isAncient = false } = {}) {
  const u = rand();
  if (isPopIII) {
    // Primordial H2-cooled Pop III top-heavy IMF: 5..55 M_sun!
    return 5.0 * Math.pow(11.0, Math.pow(u, 0.72));
  }
  if (isYoungArm) {
    // Young H II star-forming spiral-arm knot: boosted OB/A/F stars alongside G/K/M
    if (u < 0.32) return 0.18 + rand() * 0.35;         // M
    if (u < 0.52) return 0.53 + rand() * 0.32;         // K
    if (u < 0.70) return 0.85 + rand() * 0.35;         // G/F
    if (u < 0.86) return 1.20 + rand() * 1.40;         // F/A
    return 2.6 + Math.pow(rand(), 1.8) * 18.0;         // B/O massive stars!
  }
  if (isAncient) {
    // Ancient bulge / elliptical / globular: mostly K/M/G + evolved progenitors (1.1-2.8 M_sun -> RGB/WD!)
    if (u < 0.48) return 0.14 + rand() * 0.36;         // M-dwarf
    if (u < 0.74) return 0.50 + rand() * 0.34;         // K-dwarf
    if (u < 0.88) return 0.84 + rand() * 0.24;         // G-dwarf
    return 1.08 + Math.pow(rand(), 1.4) * 2.2;         // Evolved RGB / White Dwarf progenitor!
  }
  // Standard Milky-Way Disk Kroupa IMF (rich realistic stellar variation across M/K/G/F/A/B!)
  if (u < 0.44) return 0.12 + rand() * 0.38;           // M-dwarf (~44% of luminous systems)
  if (u < 0.68) return 0.50 + rand() * 0.32;           // K-dwarf (~24%)
  if (u < 0.84) return 0.82 + rand() * 0.28;           // G-dwarf (~16%)
  if (u < 0.93) return 1.10 + rand() * 0.45;           // F-star  (~9%)
  if (u < 0.98) return 1.55 + rand() * 1.15;           // A-star  (~5%)
  return 2.7 + Math.pow(rand(), 1.6) * 8.5;            // B-star  (~2%)
}

/**
 * STAGE 2 (L1 -> L2/L3): Derive a Complete Local Star System (Single, Binary, or Trinary!)
 * and Parent Molecular Nebula Composition from Galactic Position `(r, |z|, popTag)`!
 */
export function deriveStarSystemFromGalacticLocation({
  cosmicEpoch = null,
  galaxyEnv = null,
  starPosGal = [4.8, 0.04, 2.1],
  popTag = 0.48,
  starIndex = 0,
  seed = 20261125,
  forceMultiplicity = null,
  forceExoticStage = null
} = {}) {
  const ep = cosmicEpoch || evaluateCosmicEpochState({ redshiftZ: 0.0 });
  const gEnv = galaxyEnv || deriveGalaxyEnvironmentFromCosmicContext({ cosmicEpoch: ep, seed });
  const rSim = Math.hypot(starPosGal[0] || 0, starPosGal[2] || 0);
  const zAbsSim = Math.abs(starPosGal[1] || 0);
  // Galactic coordinate mapping: 1 sim unit ~ 1.65 kpc (Orion Spur at rSim ~ 5.2 -> ~8.5 kpc!)
  const rKpc = Math.max(0.2, rSim * 1.65);
  const zKpc = zAbsSim * 1.65;
  // Immutable star identity hash: when `starIndex > 0` (a real orbiting GPU star!), hash strictly
  // from `(seed, starIndex)` with full 32-bit Murmur3 avalanche so orbiting stars NEVER change their
  // name, spectral class, or planets as they move, while preserving uniform statistical distributions!
  let h;
  if (starIndex > 0) {
    let x = ((seed >>> 0) ^ Math.imul((starIndex >>> 0) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
    h = (x ^ (x >>> 16)) >>> 0;
  } else {
    h = hashCoords(starPosGal[0] || 0, starPosGal[1] || 0, starPosGal[2] || 0, (seed ^ 2654435761) >>> 0);
  }
  const rand = mulberry32(h);

  // Radial & vertical galactic metallicity gradient:
  //   [Fe/H](R, |z|) = [Fe/H]_0 + 0.24 - 0.068 * (R_kpc - 4.5) - 0.35 * min(1.5, z_kpc)
  const isBulge = rKpc < 2.6 || gEnv.morphology === 'sphere';
  const isHalo = zKpc > 1.4 || gEnv.morphology === 'globular' || gEnv.morphology === 'dwarf-stream';
  const isYoungArm = popTag >= 0.76 && !isBulge && !isHalo && gEnv.gasFraction > 0.08;
  const isAncient = isBulge || isHalo || gEnv.redshiftZ < -0.15;

  const radialGrad = -0.068 * (rKpc - 8.2);
  const vertGrad = -0.32 * Math.min(1.8, zKpc);
  const armBoost = isYoungArm ? 0.14 : 0.0;
  const scatterFeH = (rand() - 0.5) * 0.24;
  let feH = gEnv.baseFeH + radialGrad + vertGrad + armBoost + scatterFeH;
  if (gEnv.isPrimordialPopIII) feH = Math.min(-2.4, feH - 1.2);
  feH = Math.max(-4.0, Math.min(0.55, feH));
  const metallicitySolar = Math.pow(10, feH);

  // Local nebular C/O ratio: elevated in metal-rich inner bulge/bars -> enables Carbon Worlds!
  const cToO = Math.max(
    0.25,
    Math.min(1.08, gEnv.baseCO + (isBulge ? 0.22 : 0) + (feH * 0.22) + (rand() - 0.5) * 0.26)
  );
  const alphaOverFe = isHalo || gEnv.redshiftZ > 1.5 ? 0.38 : (isBulge ? 0.22 : 0.04);

  // System age bounded strictly by universe age at this cosmic epoch!
  const maxAgeGyr = Math.max(0.05, gEnv.cosmicAgeGyr - 0.25);
  let systemAgeGyr;
  if (gEnv.isPrimordialPopIII) {
    systemAgeGyr = Math.min(maxAgeGyr, 0.002 + rand() * 0.015);
  } else if (isYoungArm) {
    systemAgeGyr = Math.min(maxAgeGyr, 0.015 + rand() * 0.35);
  } else if (isAncient) {
    systemAgeGyr = Math.min(maxAgeGyr, Math.max(0.4, maxAgeGyr * (0.58 + rand() * 0.34)));
  } else {
    systemAgeGyr = Math.min(maxAgeGyr, Math.max(0.2, (0.6 + rand() * 8.6) * Math.min(1.0, maxAgeGyr / 10.0)));
  }

  // Sample primary stellar mass from physically-grounded IMF
  const mPrimary0 = sampleImfMassSolar(rand, {
    isPopIII: gEnv.isPrimordialPopIII,
    isYoungArm,
    isAncient
  });

  // Mass-dependent multiplicity (Duchêne & Kraus 2013):
  //   M < 0.5: 73% single / 23% binary / 4% trinary
  //   0.5..1.3: 54% single / 34% binary / 12% trinary
  //   M >= 1.3: 28% single / 46% binary / 26% trinary
  let multiplicity = 1;
  if (forceMultiplicity === 1 || forceMultiplicity === 2 || forceMultiplicity === 3) {
    multiplicity = forceMultiplicity;
  } else {
    const pMulti = rand();
    if (mPrimary0 < 0.5) {
      multiplicity = pMulti < 0.73 ? 1 : (pMulti < 0.96 ? 2 : 3);
    } else if (mPrimary0 < 1.3) {
      multiplicity = pMulti < 0.54 ? 1 : (pMulti < 0.88 ? 2 : 3);
    } else {
      multiplicity = pMulti < 0.28 ? 1 : (pMulti < 0.74 ? 2 : 3);
    }
  }

  // Build component star masses (mass ratio q = M2/M1 drawn from flat-to-twin distribution)
  const initMasses = [mPrimary0];
  if (multiplicity >= 2) {
    const q2 = 0.28 + 0.68 * Math.pow(rand(), 0.75);
    initMasses.push(Math.max(0.08, mPrimary0 * q2));
  }
  if (multiplicity === 3) {
    const q3 = 0.22 + 0.58 * Math.pow(rand(), 0.9);
    initMasses.push(Math.max(0.08, mPrimary0 * q3));
  }

  const prefix = SYSTEM_PREFIXES[h % SYSTEM_PREFIXES.length];
  const catNum = 100 + ((h >>> 5) % 899);
  const systemName = `${prefix}-${catNum}`;
  const starLetters = ['A', 'B', 'C'];

  const stars = initMasses.map((m0, idx) => {
    let evo = evaluateStellarEvolutionaryState({
      massSolar: m0,
      ageGyr: systemAgeGyr,
      metallicitySolar
    });
    // Optional explicit exotic host override (e.g., diving into an EM-picked blinking Pulsar/Magnetar/XRB BH in L1!)
    if (idx === 0 && typeof forceExoticStage === 'string' && forceExoticStage.length > 0) {
      const fSt = forceExoticStage.toLowerCase();
      if (fSt === 'neutron-star' || fSt === 'pulsar' || fSt === 'magnetar') {
        evo = {
          ...evo,
          stage: fSt === 'magnetar' ? 'magnetar' : 'neutron-star',
          remnantClass: 'neutron-star',
          massSolar: fSt === 'magnetar' ? 1.58 : 1.44,
          radiusSolar: 0.0000172,
          luminositySolar: fSt === 'magnetar' ? 0.42 : 0.18,
          effectiveTempK: fSt === 'magnetar' ? 1200000 : 850000
        };
      } else if (fSt === 'stellar-black-hole' || fSt === 'black-hole') {
        evo = {
          ...evo,
          stage: 'stellar-black-hole',
          remnantClass: 'black-hole',
          massSolar: 11.4,
          radiusSolar: 0.000048,
          luminositySolar: 0.38,
          effectiveTempK: 1.5e7
        };
      } else if (fSt === 'white-dwarf') {
        evo = {
          ...evo,
          stage: 'white-dwarf',
          remnantClass: 'white-dwarf',
          massSolar: 0.64,
          radiusSolar: 0.0125,
          luminositySolar: 0.018,
          effectiveTempK: 19500
        };
      }
    }
    const bb = blackbodyStarColors(evo.effectiveTempK);
    const specCode = evo.stage === 'magnetar' ? 'SGR' : (evo.stage === 'neutron-star' ? 'PSR' : classifySpectralCode(evo, gEnv.isPrimordialPopIII));
    const isRemnant = evo.remnantClass !== 'none';
    // Clamp visual rendering radius for ultra-compact NS/BH so it stays inspectable while retaining true physics metadata
    const radiusKm = Math.max(12, evo.radiusSolar * 695700);
    const zPct = Math.min(8.0, 1.42 * metallicitySolar);
    const hePct = Math.min(34.0, 24.8 + 1.8 * metallicitySolar);
    const hPct = Math.max(60.0, 100.0 - hePct - zPct);
    const compStr = evo.stage === 'white-dwarf'
      ? 'Degenerate C/O Core · Thin H/He Envelope'
      : ((evo.stage === 'neutron-star' || evo.stage === 'magnetar')
        ? 'Superfluid Neutron Interior · Magnetized Iron Crust'
        : (evo.stage === 'stellar-black-hole'
          ? 'Relativistic Kerr Event Horizon · Accretion Disk'
          : `H ${hPct.toFixed(1)}% · He ${hePct.toFixed(1)}% · Metals ${zPct.toFixed(2)}% ([Fe/H]=${feH >= 0 ? '+' : ''}${feH.toFixed(2)})`));
    const stellarGeneration = (gEnv.isPrimordialPopIII || feH <= -2.6)
      ? 1
      : ((feH <= -0.75 || isHalo || gEnv.morphology === 'globular') ? 2 : 3);
    const generationLabel = stellarGeneration === 1
      ? '1st-Gen Pop III (Z=0)'
      : (stellarGeneration === 2 ? '2nd-Gen Pop II (α-rich)' : '3rd-Gen Pop I');
    return Object.freeze({
      component: starLetters[idx],
      name: multiplicity > 1 ? `${systemName} ${starLetters[idx]} (${specCode})` : `${systemName} (${specCode})`,
      spectralCode: specCode,
      stellarGeneration,
      generationLabel,
      feH: Number(feH.toFixed(2)),
      alphaOverFe: Number(alphaOverFe.toFixed(2)),
      stage: evo.stage,
      remnantClass: evo.remnantClass,
      initialMassSolar: m0,
      massSolar: evo.massSolar,
      radiusSolar: evo.radiusSolar,
      radiusKm,
      luminositySolar: Math.max(1e-4, evo.luminositySolar),
      effectiveTempK: Math.max(1200, evo.effectiveTempK || 5778),
      color0: evo.stage === 'white-dwarf'
        ? [0.80, 0.94, 1.0]
        : (evo.stage === 'magnetar'
          ? [1.0, 0.78, 0.98]
          : (evo.stage === 'neutron-star'
            ? [0.74, 0.95, 1.0]
            : (evo.stage === 'stellar-black-hole' ? [0.0, 0.0, 0.0] : bb.color0))),
      color1: evo.stage === 'white-dwarf'
        ? [0.46, 0.72, 1.0]
        : (evo.stage === 'magnetar'
          ? [0.86, 0.28, 0.96]
          : (evo.stage === 'neutron-star'
            ? [0.58, 0.28, 1.0]
            : (evo.stage === 'stellar-black-hole' ? [1.0, 0.72, 0.28] : bb.color1))),
      isRemnant,
      composition: compStr
    });
  });

  // Binary / Trinary orbital architecture!
  //   - Multiplicity 2: 55% close P-type circumbinary (`aBin = 0.10..0.34 AU`), 45% wide S-type binary (`aBin = 14..28 AU`)
  //   - Multiplicity 3: hierarchical `(A + B) + C` (`aInner = 0.10..0.28 AU`, `aOuter = 16..30 AU`)
  let architecture = 'single';
  let binaryPair = null;
  let outerCompanion = null;
  if (multiplicity === 2) {
    const isClose = rand() < 0.58;
    architecture = isClose ? 'binary-p-type' : 'binary-s-type';
    const minSep = Math.max(0.08, (stars[0].radiusSolar + stars[1].radiusSolar) * 0.00465 * 4.5);
    const aBinAu = isClose
      ? Math.max(minSep, 0.11 + rand() * 0.24)
      : Math.max(minSep * 4.0, 14.5 + rand() * 14.0);
    const eBin = isClose ? (0.02 + rand() * 0.14) : (0.06 + rand() * 0.22);
    binaryPair = Object.freeze({
      aAu: aBinAu,
      e: eBin,
      incDeg: (rand() - 0.5) * 4.5,
      omDeg: rand() * 360,
      wDeg: rand() * 360,
      m0Deg: rand() * 360
    });
  } else if (multiplicity === 3) {
    architecture = 'hierarchical-trinary';
    const minSep = Math.max(0.08, (stars[0].radiusSolar + stars[1].radiusSolar) * 0.00465 * 4.5);
    binaryPair = Object.freeze({
      aAu: Math.max(minSep, 0.10 + rand() * 0.22),
      e: 0.02 + rand() * 0.12,
      incDeg: (rand() - 0.5) * 3.0,
      omDeg: rand() * 360,
      wDeg: rand() * 360,
      m0Deg: rand() * 360
    });
    outerCompanion = Object.freeze({
      aAu: 16.5 + rand() * 13.5,
      e: 0.05 + rand() * 0.18,
      incDeg: (rand() - 0.5) * 14.0,
      omDeg: rand() * 360,
      wDeg: rand() * 360,
      m0Deg: rand() * 360
    });
  }

  // Nebular chemistry & solid inventory (direct physical inputs for planetary synthesis!)
  const dustToGasRatio = Math.max(1e-6, 0.012 * metallicitySolar);
  const nebulaEnv = Object.freeze({
    feH,
    metallicitySolar,
    cToO,
    alphaOverFe,
    dustToGasRatio,
    carbonRich: cToO >= 0.80,
    solidDiskMassEarth: Math.max(0.0, 48.0 * metallicitySolar * Math.pow(Math.max(0.15, mPrimary0), 0.85)),
    volatileInventory: Math.max(0.0, (1.15 - Math.max(0, cToO - 0.55) * 1.1) * Math.min(2.2, metallicitySolar + 0.12)),
    nebulaSummary: `[Fe/H]=${feH >= 0 ? '+' : ''}${feH.toFixed(2)} · C/O=${cToO.toFixed(2)} · Dust/Gas=${(dustToGasRatio * 100).toFixed(3)}%${cToO >= 0.80 ? ' (Carbon-Rich)' : ''}`
  });

  const galacticRegion = isBulge
    ? 'Galactic Bulge'
    : (isHalo ? 'Stellar Halo' : (isYoungArm ? 'Spiral-Arm H II Nursery' : 'Galactic Disk'));

  // Astrophysics-grounded L3 regime & nebula coupling (zero hardcoded look-ups):
  //   - Core-collapse NS / BH remnants -> Pulsar or SNR/PWN (if young)
  //   - White dwarfs -> ~28% young Bipolar Planetary Nebula, otherwise TOV degenerate WD
  //   - Young gas-rich spiral-arm nurseries (f_gas > 0.14) -> O/B photoionizing H II Pillars or MHD protostellar jets
  //   - Quenched ellipticals / globular clusters (f_gas < 0.14) -> zero H II nebulae (old stellar fusion / remnants)
  const primary = stars[0];
  let recommendedL3Regime = 'fusion';
  let nebulaBadge = 'MLS-MPM Nuclear Fusion Star';
  if (primary.stage === 'magnetar') {
    recommendedL3Regime = 'magnetar';
    nebulaBadge = 'Ultra-Magnetized SGR Magnetar';
  } else if (primary.stage === 'neutron-star') {
    recommendedL3Regime = systemAgeGyr < 0.08 ? 'snr-pwn' : 'pulsar';
    nebulaBadge = recommendedL3Regime === 'snr-pwn' ? 'Core-Collapse SNR / PWN' : 'Relativistic Magnetized Pulsar';
  } else if (primary.stage === 'stellar-black-hole') {
    recommendedL3Regime = 'black-hole';
    nebulaBadge = 'Relativistic Kerr Black Hole';
  } else if (primary.stage === 'white-dwarf') {
    if (rand() < 0.28) {
      recommendedL3Regime = 'planetary-nebula';
      nebulaBadge = 'Bipolar Planetary Nebula';
    } else {
      recommendedL3Regime = 'white-dwarf-tov';
      nebulaBadge = 'Degenerate White Dwarf (TOV)';
    }
  } else if (isYoungArm && gEnv.gasFraction > 0.14) {
    if (mPrimary0 >= 2.8 && systemAgeGyr < 0.15) {
      recommendedL3Regime = 'h2-pillars';
      nebulaBadge = 'Strömgren H II Pillars';
    } else if (systemAgeGyr < 0.08) {
      recommendedL3Regime = 'nebular-mhd';
      nebulaBadge = 'MHD Protostellar Nebula & Jets';
    }
  }

  return Object.freeze({
    schema: ULG_CAUSAL_NEBULAR_CASCADE_SCHEMA,
    systemId: `${prefix.toLowerCase()}-${catNum}`,
    systemName,
    galacticRegion,
    recommendedL3Regime,
    nebulaBadge,
    rKpc: Number(rKpc.toFixed(2)),
    zKpc: Number(zKpc.toFixed(2)),
    systemAgeGyr: Number(systemAgeGyr.toFixed(2)),
    multiplicity,
    architecture,
    stars: Object.freeze(stars),
    binaryPair,
    outerCompanion,
    nebulaEnv,
    galaxyEnv: gEnv,
    seed: h
  });
}

/**
 * STAGE 3 (Nebular Theory -> Planetary & Moon Catalog):
 * Synthesize a physically self-consistent planetary & satellite catalog from a star system
 * and its parent nebula (`[Fe/H]`, `C/O`, `r_sil`, `r_snow`, `r_CO`, Holman-Wiegert limits).
 *
 * Output entries use the exact `REAL_SOLAR_SYSTEM_CATALOG` schema + multi-star metadata
 * (`isStar`, `binaryOrbitParent` / `parent`) so `solarSystemNBodyGpu.js` integrates 1, 2,
 * or 3 stars + all planets, moons, and asteroid belts natively on WebGPU `f32x2`!
 */
export function synthesizeNebularPlanetarySystem(starSystem, { seedOverride = null, gpuCoalescedDisk = null } = {}) {
  const sys = starSystem || deriveStarSystemFromGalacticLocation();
  const seed = ((seedOverride ?? sys.seed) ^ 0x501a7) >>> 0;
  const rand = mulberry32(seed);
  const { stars, multiplicity, architecture, binaryPair, outerCompanion, nebulaEnv } = sys;

  // 1. Add host Star(s) first (`index 0..multiplicity-1`)
  const catalog = [];
  for (let i = 0; i < stars.length; i += 1) {
    const st = stars[i];
    const spec = {
      id: `star-${i}`,
      name: st.name,
      subtitle: `${st.stage.replace(/-/g, ' ')} · ${st.massSolar.toFixed(2)} M☉ · T=${Math.round(st.effectiveTempK).toLocaleString()} K`,
      isStar: true,
      starIndex: i,
      parent: -1,
      kind: st.stage === 'stellar-black-hole' ? 5 : 0,
      massSolar: st.massSolar,
      radiusKm: st.radiusKm,
      luminositySolar: st.luminositySolar,
      aAu: 0,
      e: 0,
      incDeg: 0,
      omDeg: 0,
      wDeg: 0,
      m0Deg: 0,
      color0: [...st.color0],
      color1: [...st.color1],
      atm: 0.0,
      surfacePressurePa: 0,
      tempK: Math.round(st.effectiveTempK),
      centralP: st.stage === 'neutron-star' ? 1e34 : (st.stage === 'white-dwarf' ? 1e22 : 2.5e16 * Math.pow(st.massSolar, 1.4)),
      coreZ: st.stage === 'white-dwarf' ? 6 : (st.stage === 'neutron-star' ? 26 : 1),
      mantleZ: st.stage === 'white-dwarf' ? 8 : 2,
      surfZ: 1,
      composition: st.composition,
      stage: st.stage,
      spectralCode: st.spectralCode
    };
    if (i === 1 && binaryPair) {
      spec.parent = 0;
      spec.orbitRole = 'binary-companion';
      spec.aAu = binaryPair.aAu;
      spec.e = binaryPair.e;
      spec.incDeg = binaryPair.incDeg;
      spec.omDeg = binaryPair.omDeg;
      spec.wDeg = binaryPair.wDeg;
      spec.m0Deg = binaryPair.m0Deg;
    } else if (i === 2 && outerCompanion) {
      spec.parent = -2; // Orbits barycenter of inner binary `(star 0 + star 1)`!
      spec.orbitRole = 'trinary-outer';
      spec.aAu = outerCompanion.aAu;
      spec.e = outerCompanion.e;
      spec.incDeg = outerCompanion.incDeg;
      spec.omDeg = outerCompanion.omDeg;
      spec.wDeg = outerCompanion.wDeg;
      spec.m0Deg = outerCompanion.m0Deg;
    }
    catalog.push(spec);
  }

  // Effective central host luminosity & mass for planet-forming zone
  const isCircumbinaryHost = architecture === 'binary-p-type' || architecture === 'hierarchical-trinary';
  const hostLumSolar = isCircumbinaryHost
    ? (stars[0].luminositySolar + stars[1].luminositySolar)
    : stars[0].luminositySolar;
  const hostMassSolar = isCircumbinaryHost
    ? (stars[0].massSolar + stars[1].massSolar)
    : stars[0].massSolar;
  const planetParentIdx = isCircumbinaryHost ? -2 : 0; // `-2` = barycenter of stars[0]+stars[1]

  // Physical Nebular Condensation Fronts (radiative equilibrium T(r) ~ 278 K * L^0.25 / sqrt(r_AU))
  // Scaled faithfully down to compact M-dwarf/K-dwarf systems (TRAPPIST-1 / Proxima scales: 0.015..0.5 AU)
  // rather than clamping rMin/rSnow so high that M-dwarf disks sit 85% outside their snow line!
  const sqrtL = Math.sqrt(Math.max(1e-4, hostLumSolar));
  const rSilicateAu = Math.max(0.012, 0.085 * sqrtL);
  const rSnowLineAu = Math.max(0.08, 2.70 * sqrtL);
  const rCoIceAu = Math.max(0.32, 11.2 * sqrtL);
  const rHzInnerAu = Math.max(0.022, 0.94 * sqrtL);
  const rHzOuterAu = Math.max(0.048, 1.68 * sqrtL);

  // Holman-Wiegert Dynamical Stability Window!
  let rMinStableAu = Math.max(rSilicateAu * 1.15, stars[0].radiusSolar * 0.00465 * 6.0);
  let rMaxStableAu = Math.min(260.0, Math.max(rSnowLineAu * 4.5, 24.0 * Math.pow(Math.max(0.08, hostMassSolar), 0.78)));
  if (isCircumbinaryHost && binaryPair) {
    const muIn = Math.min(stars[0].massSolar, stars[1].massSolar) / (stars[0].massSolar + stars[1].massSolar);
    const hwIn = evaluateHolmanWiegertLimits(binaryPair.aAu, binaryPair.e, muIn);
    rMinStableAu = Math.max(rMinStableAu, hwIn.rCritPAu * 1.18);
    rMaxStableAu = Math.max(rMaxStableAu, rMinStableAu * 6.0);
  }
  if (architecture === 'binary-s-type' && binaryPair) {
    const muOut = stars[1].massSolar / (stars[0].massSolar + stars[1].massSolar);
    const hwOut = evaluateHolmanWiegertLimits(binaryPair.aAu, binaryPair.e, muOut);
    rMaxStableAu = Math.min(rMaxStableAu, hwOut.rCritSAu * 0.92);
  } else if (architecture === 'hierarchical-trinary' && outerCompanion) {
    const mIn = stars[0].massSolar + stars[1].massSolar;
    const muOut = stars[2].massSolar / (mIn + stars[2].massSolar);
    const hwOut = evaluateHolmanWiegertLimits(outerCompanion.aAu, outerCompanion.e, muOut);
    rMaxStableAu = Math.min(rMaxStableAu, hwOut.rCritSAu * 0.90);
  }

  // Primordial metal-free Pop III or destroyed-window systems form 0 planets;
  // Neutron Stars / Pulsars can form rare fallback-disk metallic/carbon Pulsar Planets (PSR B1257+12!),
  // and Stellar Black Holes can host surviving outer fallback-disk worlds!
  const isPulsarHost = stars[0].stage === 'neutron-star' || stars[0].stage === 'magnetar';
  const isBlackHoleHost = stars[0].stage === 'stellar-black-hole' || stars[0].stage === 'hypernova-remnant';
  const canFormPlanets = nebulaEnv.metallicitySolar >= 0.015
    && rMaxStableAu > rMinStableAu * 1.45;

  // Determine number of planets from solid disk mass Sigma_solid (~ 10^[Fe/H]) and available radial span!
  let planetCount = 0;
  if (canFormPlanets) {
    const logSpan = Math.log(rMaxStableAu / rMinStableAu);
    const maxBySpacing = Math.max(1, Math.min(8, Math.floor(logSpan / 0.48)));
    const metFactor = Math.max(0.25, Math.min(1.25, 0.65 + 0.35 * (nebulaEnv.feH + 1.0)));
    if (isPulsarHost || isBlackHoleHost) {
      // Compact fallback-disk rocky/iron/diamond-carbon remnant planets (PSR B1257+12 style!)
      planetCount = Math.max(2, Math.min(4, Math.round(2 + rand() * 2)));
    } else {
      planetCount = Math.max(1, Math.min(maxBySpacing, Math.round((2 + rand() * 5) * metFactor)));
    }
  }

  // Fischer-Valenti (2005) gas-giant core-accretion probability scales strongly with metallicity!
  const pGiantBase = Math.max(0.04, Math.min(0.88, 0.14 * Math.pow(nebulaEnv.metallicitySolar, 1.75)));
  const isRedGiantHost = stars[0].stage === 'red-giant' || stars[0].stage === 'agb-superwind';
  const isWhiteDwarfHost = stars[0].stage === 'white-dwarf';

  const gpuBodies = Array.isArray(gpuCoalescedDisk?.bodies) && gpuCoalescedDisk.bodies.length > 0 && canFormPlanets
    ? gpuCoalescedDisk.bodies
    : null;
  const effectivePlanetCount = gpuBodies ? gpuBodies.length : planetCount;

  let aCursor = rMinStableAu * (1.08 + rand() * 0.45);
  let hasEarthLike = false;
  const planetIndices = [];

  for (let p = 0; p < effectivePlanetCount; p += 1) {
    const gpuB = gpuBodies ? gpuBodies[p] : null;
    if (!gpuB && aCursor >= rMaxStableAu * 0.96) break;
    const aAu = gpuB ? gpuB.aAu : aCursor;
    // Geometric Hill-sphere orbital spacing (fallback only when no GPU nebular coalescence disk was provided)
    if (!gpuB) aCursor *= (1.52 + rand() * 0.62);

    const tEqK = gpuB
      ? gpuB.tEqK
      : Math.max(28, Math.round(278.0 * Math.pow(Math.max(1e-4, hostLumSolar), 0.25) / Math.sqrt(Math.max(0.02, aAu))));
    const starFluxWM2 = gpuB
      ? gpuB.starFluxWM2
      : Number((1361.0 * Math.max(1e-4, hostLumSolar) / Math.max(4e-4, aAu * aAu)).toFixed(2));
    const beyondSnow = aAu >= rSnowLineAu;
    const beyondCo = aAu >= rCoIceAu;
    const inHz = aAu >= rHzInnerAu && aAu <= rHzOuterAu;

    // Classify emergent planet type purely from GPU-coalesced material fractions (Fe/Silicate/C/H2O/Gas)
    // driven by the host star's actual energy output L_*, or analytic nebular location in pure-JS mode!
    // Retires the old 2-bucket `beyondSnow` pigeonhole (icy-dwarf / ice-giant only) in favor of the full
    // continuous physical exoplanet taxonomy: Gas Giants, Hot Jupiters, Ice Giants, Hycean/Sub-Neptunes,
    // Hydrocarbon-Haze Titan Worlds, Subsurface-Ocean Cryo-Worlds, Earth-like, Ocean Super-Earths,
    // Rocky Super-Earths, Greenhouses, Carbon Worlds, Lava Worlds, Iron Cores, Arid Worlds, and Cryo Dwarfs!
    const roll = rand();
    let archetype = 'rocky-arid';
    if (gpuB) {
      const mG = gpuB.totalMassEarth;
      if ((gpuB.gasEnvelopeFrac >= 0.30 || mG >= 55.0) && !isWhiteDwarfHost && !isRedGiantHost) {
        archetype = !beyondSnow && aAu < rSnowLineAu * 0.38 ? 'hot-jupiter' : 'gas-giant';
      } else if ((gpuB.gasEnvelopeFrac >= 0.14 || (beyondSnow && mG >= 10.5 && mG < 55.0)) && !isWhiteDwarfHost) {
        archetype = (mG >= 18.0 && gpuB.gasEnvelopeFrac >= 0.20) ? 'gas-giant' : 'ice-giant';
      } else if (tEqK >= 950 || (isRedGiantHost && aAu < 1.8)) {
        archetype = gpuB.feFrac > 0.36 ? 'iron-core' : 'lava-world';
      } else if (gpuB.carbonFrac >= 0.30 && !beyondSnow) {
        archetype = 'carbon-world';
      } else if (inHz && !hasEarthLike && !isRedGiantHost && !isWhiteDwarfHost && sys.systemAgeGyr >= 0.35 && (gpuB.volatileFrac >= 0.01 || nebulaEnv.volatileInventory >= 0.35) && mG <= 2.6) {
        archetype = 'earth-like';
        hasEarthLike = true;
      } else if (inHz && (gpuB.volatileFrac >= 0.025 || (mG > 2.2 && nebulaEnv.volatileInventory >= 0.42))) {
        archetype = mG > 5.5 && gpuB.gasEnvelopeFrac >= 0.04 ? 'sub-neptune' : 'ocean-super-earth';
      } else if (tEqK > 380 && tEqK < 950 && (gpuB.volatileFrac > 0.005 || nebulaEnv.metallicitySolar > 0.25)) {
        archetype = (mG >= 3.5 && gpuB.gasEnvelopeFrac >= 0.04) ? 'sub-neptune' : 'greenhouse';
      } else if (beyondSnow) {
        if (mG >= 2.6 && mG < 11.5 && tEqK >= 85 && !isWhiteDwarfHost) {
          archetype = 'sub-neptune';
        } else if (mG >= 0.35 && tEqK >= 62 && tEqK <= 155 && (gpuB.carbonFrac >= 0.07 || gpuB.superVolFrac >= 0.14 || nebulaEnv.cToO >= 0.48)) {
          archetype = 'titan-world';
        } else if (mG >= 0.22 && tEqK >= 70 && tEqK <= 215 && gpuB.h2oIceFrac >= 0.22) {
          archetype = 'cryo-ocean-world';
        } else if (mG >= 1.8 && gpuB.silicateFrac >= 0.28) {
          archetype = 'super-earth';
        } else if (mG >= 8.5 && !isWhiteDwarfHost) {
          archetype = 'ice-giant';
        } else {
          archetype = 'icy-dwarf';
        }
      } else if (gpuB.feFrac >= 0.34 && mG < 0.8) {
        archetype = 'iron-core';
      } else if (mG >= 2.8 && gpuB.volatileFrac >= 0.06 && !isWhiteDwarfHost) {
        archetype = 'sub-neptune';
      } else if (tEqK < 250 && mG < 0.95) {
        archetype = 'arid-oxide';
      } else {
        archetype = mG >= 1.5 ? 'super-earth' : 'arid-oxide';
      }
    } else if (beyondSnow && roll < pGiantBase * 1.15 && !isWhiteDwarfHost) {
      archetype = beyondCo || rand() < 0.36 ? 'ice-giant' : 'gas-giant';
    } else if (!beyondSnow && aAu < rSnowLineAu * 0.25 && roll < pGiantBase * 0.22 && !isRedGiantHost && !isWhiteDwarfHost) {
      // Type-II disk-migrated Hot Jupiter!
      archetype = 'hot-jupiter';
    } else if (tEqK >= 950 || (isRedGiantHost && aAu < 1.8)) {
      archetype = rand() < 0.55 ? 'lava-world' : 'iron-core';
    } else if (nebulaEnv.carbonRich && !beyondSnow) {
      archetype = 'carbon-world';
    } else if (inHz && !hasEarthLike && !isRedGiantHost && !isWhiteDwarfHost && sys.systemAgeGyr >= 0.35 && nebulaEnv.volatileInventory >= 0.35 && roll < 0.44) {
      // Genuine habitable temperate ocean/silicate world — called "Earth-like", NEVER guaranteed in every system!
      archetype = 'earth-like';
      hasEarthLike = true;
    } else if (inHz && nebulaEnv.volatileInventory >= 0.50 && roll < 0.74) {
      archetype = 'ocean-super-earth';
    } else if (tEqK > 390 && tEqK < 950 && nebulaEnv.metallicitySolar > 0.25) {
      archetype = roll < 0.22 ? 'sub-neptune' : 'greenhouse';
    } else if (beyondSnow) {
      if (tEqK >= 95 && roll < 0.28 && !isWhiteDwarfHost) archetype = 'sub-neptune';
      else if (tEqK >= 62 && tEqK <= 155 && roll < 0.52) archetype = 'titan-world';
      else if (tEqK >= 70 && roll < 0.72) archetype = 'cryo-ocean-world';
      else if (roll < 0.86 && !isWhiteDwarfHost) archetype = 'ice-giant';
      else archetype = 'icy-dwarf';
    } else if (tEqK < 250 && roll < 0.55) {
      archetype = 'arid-oxide';
    } else {
      archetype = rand() < 0.45 ? 'super-earth' : 'iron-core';
    }

    const pLetter = PLANET_LETTERS[p] || `p${p + 1}`;
    const baseLabel = `${sys.systemName} ${pLetter}`;
    let spec = null;

    const gpuMassE = (gpuB && Number.isFinite(gpuB.totalMassEarth) && gpuB.totalMassEarth > 0.01)
      ? gpuB.totalMassEarth
      : null;
    if (archetype === 'earth-like') {
      const mE = gpuMassE ? Math.max(0.35, Math.min(3.2, gpuMassE)) : (0.68 + rand() * 0.95);
      const rKm = Math.round(6371 * Math.pow(mE, 0.27));
      const pSurf = Math.round((0.65 + rand() * 1.15) * 101325);
      const tSurf = Math.max(268, Math.min(312, Math.round(tEqK + 28 + (rand() - 0.5) * 14)));
      spec = {
        name: `${baseLabel} (Earth-like)`,
        planetClass: 'earth-like',
        subtitle: `Earth-like Oceanic Silicate-Iron World · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.22 + rand() * 0.12, 0.46 + rand() * 0.12, 0.22 + rand() * 0.08],
        color1: [0.05, 0.24 + rand() * 0.10, 0.58 + rand() * 0.10],
        atm: 0.72,
        surfacePressurePa: pSurf,
        volatileMassFrac: 0.045 + rand() * 0.025,
        particulateMassFrac: 0.006,
        tempK: tSurf,
        centralP: Math.round((260 + mE * 110) * 1e9),
        coreZ: 26, mantleZ: 14, surfZ: 14,
        composition: `Fe-Ni Core · MgSiO₃ Mantle · Liquid H₂O Ocean · N₂/O₂ ${(pSurf / 1e5).toFixed(2)} bar`
      };
    } else if (archetype === 'ocean-super-earth') {
      const mE = gpuMassE ? Math.max(1.2, Math.min(12.0, gpuMassE)) : (2.2 + rand() * 3.8);
      const rKm = Math.round(6371 * Math.pow(mE, 0.29) * 1.08);
      const pSurf = Math.round((1.5 + rand() * 4.5) * 101325);
      spec = {
        name: `${baseLabel} (Ocean World)`,
        planetClass: 'ocean-world',
        subtitle: `Pelagic Super-Earth · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.16, 0.44, 0.56],
        color1: [0.04, 0.20, 0.56],
        atm: 0.78,
        surfacePressurePa: pSurf,
        volatileMassFrac: Number((0.085 + rand() * 0.095).toFixed(3)),
        particulateMassFrac: 0.004,
        tempK: Math.max(270, Math.min(345, tEqK + 36)),
        centralP: Math.round((420 + mE * 95) * 1e9),
        coreZ: 26, mantleZ: 8, surfZ: 8,
        composition: `Fe Core · High-P H₂O Ice-VII Mantle · Global Liquid Ocean (${mE.toFixed(1)} M⊕)`
      };
    } else if (archetype === 'carbon-world') {
      const mE = gpuMassE ? Math.max(0.25, Math.min(10.0, gpuMassE)) : (0.6 + rand() * 3.2);
      const rKm = Math.round(6371 * Math.pow(mE, 0.27) * 0.96);
      const pSurf = tEqK > 550 ? 2.4e5 : 4.2e4;
      spec = {
        name: `${baseLabel} (Carbon World)`,
        planetClass: 'carbon-world',
        subtitle: `High-C/O Graphite–SiC–Diamond World · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.34, 0.32, 0.36],
        color1: [0.16, 0.15, 0.20],
        atm: 0.32,
        surfacePressurePa: pSurf,
        volatileMassFrac: 0.012,
        particulateMassFrac: 0.035,
        tempK: tEqK + 18,
        centralP: Math.round((240 + mE * 115) * 1e9),
        coreZ: 26, mantleZ: 6, surfZ: 6,
        composition: `Fe-C Core · Diamond/SiC Mantle · Graphite & Hydrocarbon Crust (C/O=${nebulaEnv.cToO.toFixed(2)})`
      };
    } else if (archetype === 'lava-world') {
      const mE = gpuMassE ? Math.max(0.2, Math.min(10.0, gpuMassE)) : (0.4 + rand() * 3.6);
      const rKm = Math.round(6371 * Math.pow(mE, 0.27));
      spec = {
        name: `${baseLabel} (Lava World)`,
        planetClass: 'lava-world',
        subtitle: `Molten Silicate Magma Ocean World · ${aAu.toFixed(2)} AU`,
        kind: 7,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [1.0, 0.44, 0.10],
        color1: [0.22, 0.08, 0.05],
        atm: 0.42,
        surfacePressurePa: 1.4e5,
        volatileMassFrac: 0.005,
        particulateMassFrac: 0.06,
        tempK: Math.max(1350, tEqK),
        centralP: Math.round((220 + mE * 110) * 1e9),
        coreZ: 26, mantleZ: 14, surfZ: 14,
        composition: `Molten Fe-Ni Core · Magma MgSiO₃ Ocean · Vaporized SiO/Na Exosphere`
      };
    } else if (archetype === 'iron-core') {
      const mE = gpuMassE ? Math.max(0.05, Math.min(6.0, gpuMassE)) : (0.05 + rand() * 0.45);
      const rKm = Math.round(2200 + Math.pow(mE, 0.30) * 3200);
      spec = {
        name: `${baseLabel} (Iron World)`,
        planetClass: 'iron-world',
        subtitle: `Refractory Iron-Rich Terrestrial Core · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.56, 0.52, 0.48],
        color1: [0.34, 0.31, 0.29],
        atm: 0.0,
        surfacePressurePa: 0,
        volatileMassFrac: 0.0,
        particulateMassFrac: 0.0,
        tempK: tEqK,
        centralP: Math.round((35 + mE * 120) * 1e9),
        coreZ: 26, mantleZ: 14, surfZ: 26,
        composition: `Fe-Ni Core 68% · Silicate Mantle 32% · Airless Cratered Regolith`
      };
    } else if (archetype === 'greenhouse') {
      const mE = gpuMassE ? Math.max(0.4, Math.min(8.0, gpuMassE)) : (0.65 + rand() * 1.8);
      const rKm = Math.round(5600 + Math.pow(mE, 0.27) * 1600);
      const pSurf = Math.round((2.5 + rand() * 7.5) * 1e6);
      spec = {
        name: `${baseLabel} (Greenhouse)`,
        planetClass: 'greenhouse',
        subtitle: `Super-Greenhouse CO₂ World · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.90, 0.78, 0.52],
        color1: [0.74, 0.54, 0.30],
        atm: 0.85,
        surfacePressurePa: pSurf,
        volatileMassFrac: 0.025,
        particulateMassFrac: 0.055,
        tempK: Math.min(920, tEqK + 280),
        centralP: Math.round((240 + mE * 105) * 1e9),
        coreZ: 26, mantleZ: 14, surfZ: 6,
        composition: `Fe/Ni Core · SiO₂ Mantle · Supercritical CO₂ ${(pSurf / 1e5).toFixed(0)} bar Atm`
      };
    } else if (archetype === 'arid-oxide' || archetype === 'super-earth') {
      const isSuper = archetype === 'super-earth';
      const mE = gpuMassE ? Math.max(0.08, Math.min(10.0, gpuMassE)) : (isSuper ? (1.8 + rand() * 3.2) : (0.10 + rand() * 0.42));
      const rKm = Math.round(isSuper ? (6371 * Math.pow(mE, 0.27)) : (3000 + Math.pow(mE, 0.30) * 2100));
      const pSurf = isSuper ? Math.round((0.8 + rand() * 2.2) * 1e5) : Math.round(450 + rand() * 2400);
      spec = {
        name: `${baseLabel} (${isSuper ? 'Super-Earth' : 'Arid World'})`,
        planetClass: isSuper ? 'super-earth' : 'arid-world',
        subtitle: `${isSuper ? 'Rocky Silicate Super-Earth' : 'Arid Iron-Oxide Desert World'} · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: isSuper ? [0.64, 0.46, 0.32] : [0.76, 0.36, 0.20],
        color1: isSuper ? [0.38, 0.28, 0.20] : [0.50, 0.22, 0.14],
        atm: isSuper ? 0.46 : 0.18,
        surfacePressurePa: pSurf,
        volatileMassFrac: isSuper ? 0.015 : 0.002,
        particulateMassFrac: 0.048,
        tempK: Math.max(140, tEqK + (isSuper ? 22 : 6)),
        centralP: Math.round((isSuper ? 420 : 45) * 1e9),
        coreZ: 26, mantleZ: 14, surfZ: 26,
        composition: `Fe-S Core · Basalt/Fe₂O₃ Silicate Crust · ${(pSurf / 1e5).toFixed(pSurf < 5000 ? 3 : 2)} bar CO₂/N₂`
      };
    } else if (archetype === 'hot-jupiter' || archetype === 'gas-giant') {
      const isHot = archetype === 'hot-jupiter';
      const mJup = gpuMassE ? Math.max(0.12, Math.min(12.0, gpuMassE / 317.83)) : (isHot ? (0.35 + rand() * 2.4) : (0.22 + rand() * 3.1));
      const rKm = Math.round((54000 + Math.pow(Math.min(4.0, mJup), 0.14) * 18000) * (isHot ? 1.16 : 1.0));
      const ringed = !isHot && rand() < 0.48;
      spec = {
        name: `${baseLabel} (${isHot ? 'Hot Jupiter' : (ringed ? 'Ringed Giant' : 'Gas Giant')})`,
        planetClass: isHot ? 'hot-jupiter' : 'gas-giant',
        subtitle: `${isHot ? 'Tidally Inflated Hot Jupiter' : 'Metallic-Hydrogen Gas Giant'} · ${aAu.toFixed(2)} AU`,
        kind: 2,
        massSolar: mJup * 9.54588e-4,
        radiusKm: rKm,
        color0: isHot ? [0.96, 0.52, 0.24] : [0.80 + rand() * 0.14, 0.68 + rand() * 0.14, 0.50 + rand() * 0.14],
        color1: isHot ? [0.54, 0.18, 0.12] : [0.52 + rand() * 0.14, 0.36 + rand() * 0.12, 0.24 + rand() * 0.10],
        atm: 0.55,
        surfacePressurePa: 1.0e5,
        volatileMassFrac: 0.08,
        particulateMassFrac: 0.02,
        ringed,
        ringInnerKm: ringed ? Math.round(rKm * 1.28) : 0,
        ringOuterKm: ringed ? Math.round(rKm * 2.38) : 0,
        tempK: Math.max(90, tEqK),
        centralP: Math.round((360 + mJup * 180) * 1e9),
        coreZ: 26, mantleZ: 1, surfZ: 2,
        composition: `H₂ ${(88 + rand() * 7).toFixed(1)}% · He · Metallic H Mantle (${mJup.toFixed(2)} M_J)`
      };
    } else if (archetype === 'ice-giant') {
      const mE = gpuMassE ? Math.max(5.0, Math.min(48.0, gpuMassE)) : (10.0 + rand() * 14.0);
      const rKm = Math.round(16500 + Math.pow(mE, 0.36) * 4200);
      const ringed = rand() < 0.28;
      const isDeepBlue = rand() < 0.52;
      spec = {
        name: `${baseLabel} (Ice Giant)`,
        planetClass: 'ice-giant',
        subtitle: `Superionic H₂O/NH₃/CH₄ Ice Giant · ${aAu.toFixed(2)} AU`,
        kind: 3,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: isDeepBlue ? [0.26, 0.50, 0.94] : [0.54, 0.84, 0.90],
        color1: isDeepBlue ? [0.14, 0.30, 0.76] : [0.36, 0.68, 0.80],
        atm: 0.62,
        surfacePressurePa: 1.0e5,
        volatileMassFrac: 0.06,
        particulateMassFrac: 0.01,
        ringed,
        ringInnerKm: ringed ? Math.round(rKm * 1.45) : 0,
        ringOuterKm: ringed ? Math.round(rKm * 2.15) : 0,
        tempK: Math.max(42, tEqK),
        centralP: Math.round((240 + mE * 4.5) * 1e9),
        coreZ: 14, mantleZ: 8, surfZ: 6,
        composition: `H₂O/CH₄/NH₃ Superionic Mantle · H₂/He Envelope (${mE.toFixed(1)} M⊕)`
      };
    } else if (archetype === 'sub-neptune') {
      const mE = gpuMassE ? Math.max(2.2, Math.min(14.0, gpuMassE)) : (3.2 + rand() * 7.2);
      const rKm = Math.round(11500 + Math.pow(mE, 0.34) * 3200);
      const ringed = rand() < 0.22;
      const isWarmHycean = tEqK >= 180;
      spec = {
        name: `${baseLabel} (${isWarmHycean ? 'Hycean Sub-Neptune' : 'Sub-Neptune'})`,
        planetClass: 'sub-neptune',
        subtitle: `${isWarmHycean ? 'H₂-Rich Hycean Supercritical Ocean World' : 'Mini-Neptune Volatile Envelope World'} · ${aAu.toFixed(2)} AU`,
        kind: 2,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: isWarmHycean ? [0.22, 0.66, 0.78] : [0.38, 0.56, 0.88],
        color1: isWarmHycean ? [0.10, 0.34, 0.54] : [0.22, 0.34, 0.62],
        atm: 0.76,
        surfacePressurePa: Math.round((8.0 + rand() * 18.0) * 1e5),
        volatileMassFrac: 0.24,
        particulateMassFrac: 0.015,
        ringed,
        ringInnerKm: ringed ? Math.round(rKm * 1.42) : 0,
        ringOuterKm: ringed ? Math.round(rKm * 2.10) : 0,
        tempK: Math.max(95, tEqK + 42),
        centralP: Math.round((160 + mE * 22) * 1e9),
        coreZ: 14, mantleZ: 8, surfZ: 1,
        composition: `Silicate/H₂O High-P Core · Dense H₂/He–H₂O Envelope (${mE.toFixed(1)} M⊕)`
      };
    } else if (archetype === 'titan-world') {
      const mE = gpuMassE ? Math.max(0.18, Math.min(5.0, gpuMassE)) : (0.35 + rand() * 1.8);
      const rKm = Math.round(4200 + Math.pow(mE, 0.29) * 2600);
      const pSurf = Math.round((1.1 + rand() * 2.8) * 101325);
      spec = {
        name: `${baseLabel} (Titan Haze World)`,
        planetClass: 'titan-world',
        subtitle: `Photochemical N₂/CH₄ Haze & Hydrocarbon Sea World · ${aAu.toFixed(2)} AU`,
        kind: 1,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.86, 0.62, 0.28],
        color1: [0.46, 0.30, 0.14],
        atm: 0.82,
        surfacePressurePa: pSurf,
        volatileMassFrac: Number((0.14 + rand() * 0.12).toFixed(3)),
        particulateMassFrac: 0.072,
        tempK: Math.max(76, Math.min(138, Math.round(tEqK + 14))),
        centralP: Math.round((45 + mE * 68) * 1e9),
        coreZ: 14, mantleZ: 8, surfZ: 6,
        composition: `Silicate Core · H₂O Ice Mantle · Liquid CH₄/C₂H₆ Seas · N₂ ${(pSurf / 1e5).toFixed(1)} bar Tholin Haze (${mE.toFixed(1)} M⊕)`
      };
    } else if (archetype === 'cryo-ocean-world') {
      const mE = gpuMassE ? Math.max(0.16, Math.min(5.5, gpuMassE)) : (0.32 + rand() * 2.1);
      const rKm = Math.round(3800 + Math.pow(mE, 0.29) * 2700);
      const pSurf = Math.round((0.02 + rand() * 0.35) * 101325);
      spec = {
        name: `${baseLabel} (Cryo-Ocean World)`,
        planetClass: 'cryo-ocean-world',
        subtitle: `Fractured Ice Shell & Subsurface Hydrothermal Ocean · ${aAu.toFixed(2)} AU`,
        kind: 3,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [0.76, 0.88, 0.96],
        color1: [0.36, 0.56, 0.74],
        atm: 0.16,
        surfacePressurePa: pSurf,
        volatileMassFrac: Number((0.28 + rand() * 0.18).toFixed(3)),
        particulateMassFrac: 0.008,
        tempK: Math.max(78, Math.min(205, Math.round(tEqK + 18))),
        centralP: Math.round((50 + mE * 72) * 1e9),
        coreZ: 26, mantleZ: 8, surfZ: 8,
        composition: `Silicate/Fe Core · Global Subsurface Liquid H₂O Ocean · Tectonic Cryo-Ice Shell (${mE.toFixed(1)} M⊕)`
      };
    } else {
      // Outer-disk Kuiper/Pluto cryo dwarf planet
      const mE = gpuMassE ? Math.max(0.015, Math.min(1.2, gpuMassE)) : (0.015 + rand() * 0.18);
      const rKm = Math.round(1350 + Math.pow(mE, 0.29) * 1950);
      const tholinTint = rand() * 0.22;
      spec = {
        name: `${baseLabel} (Cryo Dwarf)`,
        planetClass: 'icy-dwarf',
        subtitle: `Outer-Disk Volatile N₂/CO/CH₄ Ice World · ${aAu.toFixed(2)} AU`,
        kind: 3,
        massSolar: mE * EARTH_MASS_SOLAR,
        radiusKm: rKm,
        color0: [Number((0.76 + tholinTint * 0.5).toFixed(3)), Number((0.78 - tholinTint * 0.25).toFixed(3)), Number((0.86 - tholinTint * 0.55).toFixed(3))],
        color1: [Number((0.44 + tholinTint * 0.4).toFixed(3)), Number((0.48 - tholinTint * 0.20).toFixed(3)), Number((0.60 - tholinTint * 0.40).toFixed(3))],
        atm: 0.05,
        surfacePressurePa: Math.round(rand() * 220),
        volatileMassFrac: 0.35,
        particulateMassFrac: 0.01,
        tempK: Math.max(32, tEqK),
        centralP: Math.round((5 + mE * 42) * 1e9),
        coreZ: 14, mantleZ: 8, surfZ: 8,
        composition: `H₂O/N₂/CH₄ Ice Shell · Silicate Core (${mE.toFixed(2)} M⊕)`
      };
    }

    // Preserve exact GPU-coalesced mass, physical radius, central pressure, and HUD composition label
    // (NEVER throw away GPU-coalesced planet sizes & masses for unrelated random rolls!)
    if (gpuB && spec) {
      if (Number.isFinite(gpuB.totalMassEarth) && gpuB.totalMassEarth > 0) {
        const gMe = gpuB.totalMassEarth;
        spec.massSolar = gMe * EARTH_MASS_SOLAR;
        if (spec.planetClass === 'gas-giant' || spec.planetClass === 'hot-jupiter') {
          const gMj = gMe / 317.83;
          spec.centralP = Math.round((360 + gMj * 180) * 1e9);
          spec.composition = spec.composition.replace(/\([0-9.]+ M_J\)/, `(${gMj.toFixed(2)} M_J)`);
        } else {
          spec.centralP = Math.round((Math.min(450, 40 + gMe * 110)) * 1e9);
          spec.composition = spec.composition.replace(/\([0-9.]+ M⊕\)/, `(${gMe.toFixed(1)} M⊕)`);
        }
      }
      if (Number.isFinite(gpuB.radiusEarth) && gpuB.radiusEarth > 0) {
        spec.radiusKm = Math.max(1200, Math.round(gpuB.radiusEarth * 6371.0));
      }
      // Propagate continuous GPU-coalesced mineral/volatile composition into crust/surface/albedo (anti-pigeonhole!)
      if (spec.kind === 1) {
        const fe = Math.max(0, Math.min(1, Number(gpuB.feFrac) || 0.2));
        const carb = Math.max(0, Math.min(1, Number(gpuB.carbonFrac) || 0.05));
        const vol = Math.max(0, Math.min(1, Number(gpuB.volatileFrac) || 0.02));
        if (spec.planetClass !== 'ocean-world') {
          spec.volatileMassFrac = Number(Math.max(spec.volatileMassFrac || 0.005, vol).toFixed(4));
        }
        // Subtle continuous mineral color modulation from GPU Fe-oxide / graphite-carbon / silicate-ice inventory
        const c0 = spec.color0 || [0.5, 0.45, 0.4];
        spec.color0 = [
          Number(Math.max(0.08, Math.min(0.96, c0[0] * (1.0 - carb * 0.35 + fe * 0.14))).toFixed(3)),
          Number(Math.max(0.08, Math.min(0.96, c0[1] * (1.0 - carb * 0.38 - fe * 0.06))).toFixed(3)),
          Number(Math.max(0.08, Math.min(0.96, c0[2] * (1.0 - carb * 0.25 + vol * 0.22))).toFixed(3))
        ];
      }
      if (spec.ringed) {
        spec.ringInnerKm = Math.round(spec.radiusKm * 1.32);
        spec.ringOuterKm = Math.round(spec.radiusKm * 2.34);
      }
    }

    const bodyIdx = catalog.length;
    // Causal spin obliquity (stochastic giant-impact scatter) & tidal-locking timescale (tau ~ a^6 / M_*^2)!
    const mHost = Math.max(0.08, stars[0]?.massSolar || 1.0);
    const tidalRatio = Math.pow(aAu / 0.22, 6.0) / (mHost * mHost * Math.max(0.1, sys.systemAgeGyr));
    const tidallyLocked = tidalRatio < 1.0 || archetype === 'hot-jupiter' || archetype === 'lava-world';
    const axialObliquityDeg = tidallyLocked
      ? Number((rand() * 3.5).toFixed(2))
      : Number((archetype === 'ice-giant' && rand() < 0.35 ? (65 + rand() * 55) : (4 + rand() * 38)).toFixed(2));
    const spinAxisLonDeg = Number((rand() * 360).toFixed(1));
    const orbitPeriodHr = 8766.0 * Math.sqrt(Math.pow(aAu, 3.0) / mHost);
    const rotationPeriodHr = tidallyLocked
      ? Number(orbitPeriodHr.toFixed(2))
      : Number(((archetype === 'gas-giant' || archetype === 'ice-giant') ? (8.5 + rand() * 11.0) : (12.0 + rand() * 36.0)).toFixed(2));
    // Emergent indigenous civilization sub-Kardashev index (rare, non-zero only on mature habitable/exotic worlds!)
    const civRoll = rand();
    const isMature = sys.systemAgeGyr >= 2.2;
    const isHabLike = archetype === 'earth-like' || archetype === 'ocean-super-earth';
    const civTechK = (isHabLike && isMature && civRoll < 0.55)
      ? Number((0.38 + rand() * 0.52).toFixed(2))
      : 0.0;
    // Preserve exact GPU-coalesced clump azimuth phiRad in right-handed CCW WebGPU ecliptic coordinates
    // (`pos = (r cos M, 0, -r sin M)` matches disk `(r cos phi, 0, r sin phi)` at `M0 = -phi`!).
    const hasGpuPhi = Boolean(gpuB && Number.isFinite(gpuB.phiRad));
    const coalescedM0Deg = hasGpuPhi
      ? Number((((-gpuB.phiRad * 180.0 / Math.PI) % 360.0 + 360.0) % 360.0).toFixed(2))
      : Number((rand() * 360).toFixed(1));
    const isGiant = archetype === 'gas-giant' || archetype === 'ice-giant' || archetype === 'sub-neptune';
    const coalescedComp = gpuB ? Object.freeze({
      feFrac: gpuB.feFrac,
      silicateFrac: gpuB.silicateFrac,
      carbonFrac: gpuB.carbonFrac,
      h2oIceFrac: Math.max(gpuB.h2oIceFrac || 0, spec.planetClass === 'ocean-world' ? (spec.volatileMassFrac || 0.085) : 0),
      superVolFrac: gpuB.superVolFrac,
      volatileFrac: Math.max(gpuB.volatileFrac || 0, spec.volatileMassFrac || 0),
      gasEnvelopeFrac: gpuB.gasEnvelopeFrac,
      tEqK: gpuB.tEqK,
      starFluxWM2: gpuB.starFluxWM2,
      gpuCoalesced: true
    }) : Object.freeze({
      feFrac: spec.coreZ === 26 ? 0.32 : 0.16,
      silicateFrac: spec.mantleZ === 14 ? 0.54 : 0.26,
      carbonFrac: spec.mantleZ === 6 ? 0.48 : 0.08,
      h2oIceFrac: beyondSnow ? 0.45 : (spec.volatileMassFrac || 0.02),
      superVolFrac: beyondCo ? 0.28 : 0.0,
      volatileFrac: beyondSnow ? 0.62 : (spec.volatileMassFrac || 0.02),
      gasEnvelopeFrac: (archetype === 'gas-giant' || archetype === 'hot-jupiter') ? 0.78 : (archetype === 'ice-giant' ? 0.22 : (archetype === 'sub-neptune' ? 0.14 : 0.0)),
      tEqK,
      starFluxWM2,
      gpuCoalesced: false
    });
    const pbrOptics = resolvePlanetarySurfacePbrOptics({
      surfZ: spec.surfZ,
      feFrac: coalescedComp.feFrac,
      silicateFrac: coalescedComp.silicateFrac,
      carbonFrac: coalescedComp.carbonFrac,
      volatileFrac: coalescedComp.volatileFrac,
      isMetallicAsteroid: false,
      isOceanic: spec.planetClass === 'earth-like' || spec.planetClass === 'ocean-world' || spec.planetClass === 'titan-world',
      isIcy: spec.kind === 3 || spec.planetClass === 'cryo-ocean-world' || spec.planetClass === 'icy-dwarf',
      solvent: spec.planetClass === 'titan-world' ? 'CH4' : (spec.planetClass === 'super-venus' ? 'H2SO4' : 'H2O')
    });
    catalog.push({
      id: `planet-${p}`,
      parent: planetParentIdx,
      aAu: Number(aAu.toFixed(4)),
      e: Number((0.008 + rand() * (archetype === 'earth-like' ? 0.045 : 0.095)).toFixed(4)),
      incDeg: Number(((rand() - 0.5) * (hasGpuPhi ? 2.4 : 4.2)).toFixed(2)),
      omDeg: hasGpuPhi ? 0.0 : Number((rand() * 360).toFixed(1)),
      wDeg: hasGpuPhi ? 0.0 : Number((rand() * 360).toFixed(1)),
      m0Deg: coalescedM0Deg,
      axialObliquityDeg,
      spinAxisLonDeg,
      rotationPeriodHr,
      tidallyLocked,
      civTechK,
      hostStarTeffK: stars[0]?.effectiveTempK || 5778,
      starFluxWM2,
      coalescedComposition: coalescedComp,
      pbrOptics,
      ...spec
    });
    planetIndices.push(bodyIdx);

    // Dynamically generate natural satellites for Gas/Ice Giants & large habitable worlds!
    const nMoons = isGiant ? (1 + Math.floor(rand() * 2.4)) : ((archetype === 'earth-like' || archetype === 'ocean-super-earth') && rand() < 0.65 ? 1 : 0);
    for (let m = 0; m < nMoons; m += 1) {
      const mRadKm = isGiant ? Math.round(1450 + rand() * 1350) : Math.round(1150 + rand() * 850);
      const mMassSolar = Math.pow(mRadKm / 1737.4, 3.0) * 3.6943e-8;
      const aMoonAu = ((spec.radiusKm * (5.2 + m * 5.8 + rand() * 2.5)) * 1000) / 1.495978707e11;
      const isHazyMoon = isGiant && beyondSnow && mRadKm > 2350 && tEqK < 125;
      const isVolcanicMoon = isGiant && m === 0 && rand() < 0.45;
      catalog.push({
        id: `moon-${p}-${m}`,
        name: `${baseLabel}-${ROMAN[m] || (m + 1)}`,
        planetClass: isHazyMoon ? 'hazy-moon' : (isVolcanicMoon ? 'volcanic-moon' : (beyondSnow ? 'icy-moon' : 'rocky-moon')),
        subtitle: `${isHazyMoon ? 'Dense-Atmosphere Methane Moon' : (isVolcanicMoon ? 'Tidally Heated Volcanic Moon' : (beyondSnow ? 'Subsurface-Ocean Icy Moon' : 'Natural Rocky Satellite'))}`,
        parent: bodyIdx,
        kind: isHazyMoon ? 2 : (isVolcanicMoon ? 1 : 3),
        massSolar: mMassSolar,
        radiusKm: mRadKm,
        aAu: Number(aMoonAu.toFixed(6)),
        e: Number((0.005 + rand() * 0.035).toFixed(4)),
        incDeg: Number(((rand() - 0.5) * 4.0).toFixed(2)),
        omDeg: Number((rand() * 360).toFixed(1)),
        wDeg: Number((rand() * 360).toFixed(1)),
        m0Deg: Number((rand() * 360).toFixed(1)),
        axialObliquityDeg: Number((axialObliquityDeg * 0.85).toFixed(2)),
        spinAxisLonDeg,
        rotationPeriodHr: Number((8766.0 * Math.sqrt(Math.pow(aMoonAu, 3.0) / Math.max(1e-9, spec.massSolar))).toFixed(2)),
        tidallyLocked: true,
        civTechK: 0.0,
        hostStarTeffK: stars[0]?.effectiveTempK || 5778,
        pbrOptics: resolvePlanetarySurfacePbrOptics({
          surfZ: isVolcanicMoon ? 16 : (isHazyMoon ? 6 : (beyondSnow ? 8 : 14)),
          feFrac: beyondSnow ? 0.08 : 0.24,
          silicateFrac: beyondSnow ? 0.32 : 0.72,
          carbonFrac: isHazyMoon ? 0.25 : 0.04,
          volatileFrac: beyondSnow ? 0.60 : 0.01,
          isIcy: beyondSnow && !isVolcanicMoon && !isHazyMoon
        }),
        color0: isHazyMoon ? [0.86, 0.68, 0.34] : (isVolcanicMoon ? [0.92, 0.80, 0.30] : (beyondSnow ? [0.84, 0.86, 0.90] : [0.66, 0.65, 0.63])),
        color1: isHazyMoon ? [0.62, 0.44, 0.20] : (isVolcanicMoon ? [0.68, 0.44, 0.14] : (beyondSnow ? [0.54, 0.66, 0.78] : [0.40, 0.39, 0.38])),
        atm: isHazyMoon ? 0.78 : 0.0,
        surfacePressurePa: isHazyMoon ? 142000 : 0,
        volatileMassFrac: isHazyMoon ? 0.04 : 0.0,
        particulateMassFrac: isHazyMoon ? 0.03 : 0.0,
        tempK: Math.max(45, tEqK),
        centralP: 6e9,
        coreZ: beyondSnow ? 14 : 26,
        mantleZ: beyondSnow ? 8 : 14,
        surfZ: isVolcanicMoon ? 16 : (isHazyMoon ? 6 : (beyondSnow ? 8 : 14)),
        composition: isHazyMoon ? 'N₂/CH₄ Haze Atm · H₂O/Silicate Interior' : (isVolcanicMoon ? 'Silicate Mantle · Sulfur Volcanic Crust' : (beyondSnow ? 'H₂O Ice/Ocean Shell · Silicate Core' : 'Silicate Regolith · Fe Core'))
      });
    }
  }

  // Synthesize visitable, landable, mineable named Minor Bodies (Metallic Asteroid + Active Outgassing Comet)
  // inheriting their EXACT GPU-coalesced refractory/volatile composition from the disk zones!
  const astZone = gpuCoalescedDisk?.asteroidZone || null;
  const astAu = Number((astZone?.aAu || Math.max(rMinStableAu * 1.35, Math.min(rMaxStableAu * 0.9, rSnowLineAu * 0.92))).toFixed(4));
  const lHostSol = Math.max(0.01, stars.reduce((acc, s) => acc + (Number(s.luminositySolar) || 0), 0) || 1.0);
  const astTeq = astZone?.tEqK || Math.max(45, Math.round(278 * Math.pow(lHostSol, 0.25) / Math.sqrt(Math.max(0.1, astAu))));
  catalog.push({
    id: 'belt-asteroid-1',
    name: `${sys.systemName} Belt Asteroid α`,
    planetClass: 'metallic-asteroid',
    subtitle: `Mineable Fe-Ni / Silicate Main-Belt Asteroid · ${astAu.toFixed(2)} AU`,
    parent: planetParentIdx,
    kind: 1,
    massSolar: (2e-12 + rand() * 3e-11),
    radiusKm: Math.round(45 + rand() * 145),
    aAu: astAu,
    e: Number((0.06 + rand() * 0.14).toFixed(4)),
    incDeg: Number((3.0 + rand() * 9.0).toFixed(2)),
    omDeg: Number((rand() * 360).toFixed(1)),
    wDeg: Number((rand() * 360).toFixed(1)),
    m0Deg: Number((rand() * 360).toFixed(1)),
    axialObliquityDeg: Number((rand() * 140).toFixed(1)),
    spinAxisLonDeg: Number((rand() * 360).toFixed(1)),
    rotationPeriodHr: Number((3.8 + rand() * 9.5).toFixed(2)),
    tidallyLocked: false,
    isMinorBody: true,
    isMetallicAsteroid: true,
    civTechK: 0,
    hostStarTeffK: stars[0]?.effectiveTempK || 5778,
    starFluxWM2: astZone?.starFluxWM2 ?? Number((1361 * lHostSol / Math.max(0.01, astAu * astAu)).toFixed(2)),
    coalescedComposition: Object.freeze({
      feFrac: astZone?.feFrac ?? 0.42,
      silicateFrac: astZone?.silicateFrac ?? 0.48,
      carbonFrac: astZone?.carbonFrac ?? 0.08,
      h2oIceFrac: astZone?.volatileFrac ?? 0.02,
      superVolFrac: 0.0,
      volatileFrac: astZone?.volatileFrac ?? 0.02,
      gasEnvelopeFrac: 0.0,
      tEqK: astTeq,
      gpuCoalesced: Boolean(astZone)
    }),
    color0: [0.64, 0.62, 0.58],
    color1: [0.36, 0.38, 0.42],
    atm: 0.0,
    surfacePressurePa: 0,
    volatileMassFrac: astZone?.volatileFrac ?? 0.04,
    tempK: astTeq,
    centralP: 1.4e7,
    coreZ: 26, mantleZ: 28, surfZ: 26,
    pbrOptics: resolvePlanetarySurfacePbrOptics({
      surfZ: 26,
      feFrac: astZone?.feFrac ?? 0.42,
      silicateFrac: astZone?.silicateFrac ?? 0.48,
      carbonFrac: astZone?.carbonFrac ?? 0.08,
      volatileFrac: astZone?.volatileFrac ?? 0.02,
      isMetallicAsteroid: true
    }),
    composition: astZone
      ? `GPU-Coalesced Fe-Ni ${Math.round(astZone.feFrac * 100)}% · Silicate ${Math.round(astZone.silicateFrac * 100)}% · C ${Math.round(astZone.carbonFrac * 100)}%`
      : 'Fe-Ni Metallic Ore · Olivine/Pyroxene Chondrite'
  });
  const comZone = gpuCoalescedDisk?.cometZone || null;
  const comAu = Number((comZone?.aAu || Math.max(rSnowLineAu * 1.4, Math.min(18.0, rSnowLineAu * 2.8))).toFixed(4));
  const comVol = Math.max(0.55, Math.min(0.92, comZone?.volatileFrac ?? 0.76));
  catalog.push({
    id: 'periodic-comet-1',
    name: `${sys.systemName} Comet 1P`,
    planetClass: 'periodic-comet',
    subtitle: `Active Outgassing Volatile Comet · e = 0.84`,
    parent: planetParentIdx,
    kind: 3,
    massSolar: 8.5e-17,
    radiusKm: Number((4.5 + rand() * 9.0).toFixed(1)),
    aAu: comAu,
    e: Number((0.76 + rand() * 0.16).toFixed(4)),
    incDeg: Number((18.0 + rand() * 115.0).toFixed(2)),
    omDeg: Number((rand() * 360).toFixed(1)),
    wDeg: Number((rand() * 360).toFixed(1)),
    m0Deg: Number((12 + rand() * 26).toFixed(1)),
    axialObliquityDeg: 28.0,
    spinAxisLonDeg: 110.0,
    rotationPeriodHr: Number((14.0 + rand() * 36.0).toFixed(1)),
    tidallyLocked: false,
    isMinorBody: true,
    isComet: true,
    civTechK: 0,
    hostStarTeffK: stars[0]?.effectiveTempK || 5778,
    starFluxWM2: comZone?.starFluxWM2 ?? Number((1361 * lHostSol / Math.max(0.05, comAu * comAu)).toFixed(2)),
    coalescedComposition: Object.freeze({
      feFrac: comZone?.feFrac ?? 0.05,
      silicateFrac: comZone?.silicateFrac ?? 0.16,
      carbonFrac: comZone?.carbonFrac ?? 0.06,
      h2oIceFrac: comZone?.h2oIceFrac ?? 0.48,
      superVolFrac: comZone?.superVolFrac ?? 0.25,
      volatileFrac: comVol,
      gasEnvelopeFrac: 0.0,
      tEqK: comZone?.tEqK ?? 62,
      gpuCoalesced: Boolean(comZone)
    }),
    color0: [0.74, 0.90, 1.0],
    color1: [0.38, 0.62, 0.88],
    atm: 0.18,
    surfacePressurePa: 0,
    volatileMassFrac: comVol,
    tempK: Math.max(55, Math.min(220, comZone?.tEqK ? comZone.tEqK + 95 : 175)),
    centralP: 1e5,
    coreZ: 8, mantleZ: 6, surfZ: 8,
    pbrOptics: resolvePlanetarySurfacePbrOptics({
      surfZ: 8,
      feFrac: comZone?.feFrac ?? 0.05,
      silicateFrac: comZone?.silicateFrac ?? 0.16,
      carbonFrac: comZone?.carbonFrac ?? 0.06,
      volatileFrac: comVol,
      isIcy: true,
      solvent: 'H2O'
    }),
    composition: comZone
      ? `GPU-Coalesced H₂O Ice ${Math.round((comZone.h2oIceFrac || 0.48) * 100)}% · CO/CH₄ ${Math.round((comZone.superVolFrac || 0.25) * 100)}% · Silicate Dust`
      : 'H₂O Ice 75% · CO/CO₂/CH₄ Volatiles · Silicate Dust'
  });

  // Pick a compelling default focus body (Earth-like if present, else first rocky/ocean planet, else first planet, else primary star!)
  const earthLikeIdx = catalog.findIndex((b) => b.planetClass === 'earth-like');
  const firstPlanetIdx = catalog.findIndex((b) => !b.isStar && !b.isMinorBody);
  const defaultFocusIndex = earthLikeIdx >= 0 ? earthLikeIdx : (firstPlanetIdx >= 0 ? firstPlanetIdx : 0);

  return Object.freeze({
    schema: ULG_CAUSAL_NEBULAR_CASCADE_SCHEMA,
    systemId: sys.systemId,
    systemName: sys.systemName,
    starSystem: sys,
    multiplicity,
    architecture,
    starCount: stars.length,
    planetCount: planetIndices.length,
    hasEarthLike,
    earthLikeIndex: earthLikeIdx,
    defaultFocusIndex,
    gpuCoalesced: Boolean(gpuBodies),
    gpuCoalescedTelemetry: gpuCoalescedDisk?.telemetry || null,
    condensationFrontsAu: Object.freeze({
      rSilicateAu: Number(rSilicateAu.toFixed(3)),
      rHzInnerAu: Number(rHzInnerAu.toFixed(3)),
      rHzOuterAu: Number(rHzOuterAu.toFixed(3)),
      rSnowLineAu: Number(rSnowLineAu.toFixed(3)),
      rCoIceAu: Number(rCoIceAu.toFixed(3)),
      rMinStableAu: Number(rMinStableAu.toFixed(3)),
      rMaxStableAu: Number(rMaxStableAu.toFixed(3))
    }),
    beltZoneAu: (() => {
      const innerRaw = Math.max(rMinStableAu * 1.4, rSnowLineAu * 0.78);
      const innerAu = Math.min(innerRaw, Math.max(rMinStableAu * 1.2, rMaxStableAu * 0.65));
      const outerAu = Math.max(innerAu * 1.15, Math.min(rMaxStableAu * 0.92, Math.max(rSnowLineAu * 1.25, innerAu * 1.25)));
      const kuiperInnerAu = Math.max(outerAu * 1.05, Math.min(rMaxStableAu * 0.98, Math.max(rCoIceAu * 1.1, rSnowLineAu * 2.4)));
      const kuiperOuterAu = Math.max(kuiperInnerAu * 1.15, Math.min(Math.max(44.0, rMaxStableAu * 1.25), Math.max(rCoIceAu * 1.6, rSnowLineAu * 3.6)));
      return Object.freeze({ innerAu, outerAu, kuiperInnerAu, kuiperOuterAu });
    })(),
    catalog: Object.freeze(catalog)
  });
}

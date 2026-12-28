// In-Volume Multiscale Simulation Suite Controller for ULG Workshop
// (`src/demos/workshopScaleLabController.js`).
//
// Strict ULG Dogfooding (ZERO iframes, ZERO suite switching, ZERO innerHTML):
// runs ULG's real canonical Material Physics, Organic Chemistry, and Biophysics/Life
// WebGPU simulation engines directly inside Workshop's single `#ws-canvas` 3D viewport
// volume with synchronized 40-OOM scale awareness, interactive controls, live telemetry,
// and real-time 2D scientific canvas plots inside Workshop's right dock!

import { symbolForZ, zForSymbol } from '../runtime/electronicStructure/periodicTable.js';
import { formatSiLengthM } from '../runtime/unified/workshopUrlState.js';
import { deriveElementBundleWebGpu } from '../runtime/material/periodicTableEngineWebGpu.js';
import {
  bohrWheelerFissionCurve,
  buildFissionDeformationVolumeWebGpu,
  mostStableMassNumberForZ
} from '../runtime/nuclear/nuclearStructureGpu.js';
import { createNuclearTunnelingTdseWebGpu } from '../runtime/material/photonShellOpticsWebGpu.js';
import { sampleAtomicOrbitalCloudWebGpu } from '../runtime/electronicStructure/orbitalPointCloudWebGpu.js';
import {
  MD_EXPERIMENT_MODES,
  buildCrystalMdState,
  createMolecularDynamicsSessionWebGpu
} from '../runtime/gpuMath/molecularDynamicsWebGpu.js';
import { createSpinLatticeSessionWebGpu } from '../runtime/material/spinLatticeMagnetismWebGpu.js';
import {
  ORGANIC_MOLECULE_INITIAL_CONDITIONS,
  buildOrganicMolecularGraph,
  buildPiOrbitalCloudBufferWebGpu,
  mirrorOrganicMolecularGraph,
  solvePiMolecularOrbitalsWebGpu,
  solveQeqCharges
} from '../runtime/organic/organicMolecularGraphGpu.js';
import { createReactiveBondOrderMdSessionWebGpu } from '../runtime/organic/reactiveBondOrderMdGpu.js';
import {
  createAutocatalyticNetworkSessionWebGpu,
  evaluateAcidBaseEquilibrium
} from '../runtime/organic/acidBaseCatalysisGpu.js';
import { createAmphiphileMembraneSessionWebGpu } from '../runtime/biology/amphiphileMembraneGpu.js';
import {
  POLYMER_SEQUENCE_TEMPLATES,
  createBiopolymerFoldingSessionWebGpu
} from '../runtime/biology/biopolymerFoldingGpu.js';
import { createTemplateReplicationSessionWebGpu } from '../runtime/biology/templateReplicationGpu.js';
import { createExcitableMembraneSessionWebGpu } from '../runtime/biology/membraneBioenergeticsGpu.js';
import {
  TURING_MORPHOGEN_REGIMES,
  createMorphogenesisActiveSessionWebGpu
} from '../runtime/biology/morphogenesisActiveMatterGpu.js';
import {
  XENOBIOLOGY_PLANET_PRESETS,
  deriveOrganismTissueLabParameters,
  deriveXenobiologyProfile
} from '../runtime/biology/xenobiologySynthesizer.js';
import { createVivariumOrganismController } from '../runtime/biology/xenobiologyAnatomyMesh.js';
import { bakeOrganismMeshWebGpu } from '../runtime/biology/organismSdfMorphogenesisGpu.js';
import { NUCLEAR_PRESETS } from './nuclearInfrastructureShared.js';
import { createWorkshopNuclearFacilityLab } from './workshopNuclearFacilityLab.js';

const ORGANIC_SPATIAL_MODES = new Set(['frank-chiral', 'belousov-zhabotinsky', 'prebiotic-raf']);

export const WORKSHOP_SCALE_LAB_DOMAINS = Object.freeze([
  Object.freeze({
    id: 'materials',
    label: 'Materials',
    icon: '⚛',
    title: 'Material Physics (Nuclear · Dirac-KS · Crystal MD · LLG Spin)',
    modes: Object.freeze([
      Object.freeze({ id: 'nuclear-fission', label: 'Nuclear Fission Saddle (1 fm)', scaleM: 1e-15 }),
      Object.freeze({ id: 'nuclear-tdse', label: 'Nuclear Alpha TDSE (1 fm)', scaleM: 1e-15 }),
      Object.freeze({ id: 'atomic-orbital', label: 'Dirac-KS Atomic Orbital (1 Å)', scaleM: 1e-10 }),
      Object.freeze({ id: 'crystal-md', label: 'WebGPU Crystal MD (1 nm)', scaleM: 1e-9 }),
      Object.freeze({ id: 'spin-llg', label: '3D LLG Spin Magnetism (1 nm)', scaleM: 1e-9 })
    ])
  }),
  Object.freeze({
    id: 'organic',
    label: 'Organic',
    icon: '⬡',
    title: 'Organic Chemistry (π-MO · Chirality · QEq Reactive MD · RD)',
    modes: Object.freeze([
      Object.freeze({ id: 'sulflower-bearing', label: 'Sulflower Bearing C₁₆S₈@Calix[11]', scaleM: 1e-9 }),
      Object.freeze({ id: 'benzene', label: 'Benzene 6π Aromatic (C₆H₆)', scaleM: 1e-10 }),
      Object.freeze({ id: 'cyclobutadiene', label: 'Cyclobutadiene 4π Antiaromatic', scaleM: 1e-10 }),
      Object.freeze({ id: 'naphthalene', label: 'Naphthalene 10π (C₁₀H₈)', scaleM: 1e-10 }),
      Object.freeze({ id: 'butadiene', label: '1,3-Butadiene Conjugated', scaleM: 1e-10 }),
      Object.freeze({ id: 'adenine', label: 'Adenine Nucleobase (C₅H₅N₅)', scaleM: 1e-10 }),
      Object.freeze({ id: 'cyclohexane', label: 'Cyclohexane Chair (C₆H₁₂)', scaleM: 1e-10 }),
      Object.freeze({ id: 'butane', label: 'n-Butane Dihedral Rotor', scaleM: 1e-10 }),
      Object.freeze({ id: 'l-alanine', label: 'L-Alanine (S) Chiral AA', scaleM: 1e-10 }),
      Object.freeze({ id: 'd-alanine', label: 'D-Alanine (R) Enantiomer', scaleM: 1e-10 }),
      Object.freeze({ id: 'ethanol', label: 'Ethanol Protic (C₂H₆O)', scaleM: 1e-10 }),
      Object.freeze({ id: 'dimethyl-ether', label: 'Dimethyl Ether Isomer', scaleM: 1e-10 }),
      Object.freeze({ id: 'ethanol-water-hbond', label: 'Ethanol–Water H-Bonds', scaleM: 1e-9 }),
      Object.freeze({ id: 'sn2-walden', label: 'SN2 Walden Inversion (Cl⁻+CH₃Br)', scaleM: 1e-9 }),
      Object.freeze({ id: 'diels-alder', label: 'Diels–Alder [4+2] Cycloaddition', scaleM: 1e-9 }),
      Object.freeze({ id: 'acetic-acid', label: 'Acetic Acid pKa Titration', scaleM: 1e-10 }),
      Object.freeze({ id: 'frank-chiral', label: 'Frank Chiral Breaking (128² RD)', scaleM: 1e-6 }),
      Object.freeze({ id: 'belousov-zhabotinsky', label: 'BZ Chemical Spirals (128² RD)', scaleM: 1e-6 }),
      Object.freeze({ id: 'prebiotic-raf', label: 'Prebiotic RAF Network (128² RD)', scaleM: 1e-6 })
    ])
  }),
  Object.freeze({
    id: 'life',
    label: 'Bio Lab',
    icon: '🧬',
    title: 'Biophysics & Emergent Life (Vivarium · Membranes · Folding · XNA · HH · Turing)',
    modes: Object.freeze([
      Object.freeze({ id: 'organism-overview', label: '3D Living Organism Vivarium (1 mm)', scaleM: 1e-3 }),
      Object.freeze({ id: 'bio-mol-membrane', label: 'Native Membrane Biomolecule (1 Å)', scaleM: 1e-10 }),
      Object.freeze({ id: 'amphipathic-helix-bundle', label: 'Protein α-Helix Folding (1 nm)', scaleM: 1e-9 }),
      Object.freeze({ id: 'globular-hydrophobic-core', label: 'Enzyme Globule Folding (1 nm)', scaleM: 1e-9 }),
      Object.freeze({ id: 'beta-hairpin-fold', label: 'β-Hairpin Sheet Fold (1 nm)', scaleM: 1e-9 }),
      Object.freeze({ id: 'protocell-vesicle', label: '3D Protocell Lipid Vesicle (1 µm)', scaleM: 1e-6 }),
      Object.freeze({ id: 'lipid-bilayer', label: 'Fluid Lipid Bilayer Patch (1 µm)', scaleM: 1e-6 }),
      Object.freeze({ id: 'lipid-soup', label: 'Amphiphile Self-Assembly (1 µm)', scaleM: 1e-6 }),
      Object.freeze({ id: 'quasispecies-evolution', label: 'XNA Quasispecies & Eigen (1 µm)', scaleM: 1e-6 }),
      Object.freeze({ id: 'excitable-spiral', label: 'Hodgkin–Huxley Spike Spirals (1 µm)', scaleM: 1e-6 }),
      Object.freeze({ id: 'excitable-pulse', label: 'Metabolic Pacemaker Pulse (1 µm)', scaleM: 1e-6 }),
      Object.freeze({ id: 'turing-spots', label: 'Turing Spots + 2K Cells (1 mm)', scaleM: 1e-3 }),
      Object.freeze({ id: 'turing-labyrinth', label: 'Embryonic Stripes + 2K Cells (1 mm)', scaleM: 1e-3 }),
      Object.freeze({ id: 'mitosis-division', label: 'Cellular Mitosis RD (1 mm)', scaleM: 1e-3 })
    ])
  }),
  Object.freeze({
    id: 'nuclear',
    label: 'Nuclear',
    icon: '☢',
    title: 'Nuclear Infrastructure (Tokamak · Stellarator · Collider · RBMK · Thorium MSR)',
    modes: Object.freeze(NUCLEAR_PRESETS.map((p) => Object.freeze({
      id: p.id,
      label: `[${p.facility.toUpperCase()}] ${p.name}`,
      scaleM: 10.0,
      facility: p.facility
    })))
  })
]);

const DOMAIN_BY_ID = new Map(WORKSHOP_SCALE_LAB_DOMAINS.map((d) => [d.id, d]));

function domEl(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

export function extractPartElementContext(part = null) {
  if (!part || typeof part !== 'object') {
    return { Z: 26, A: 56, symbol: 'Fe', label: 'Fe-56', fromPart: false };
  }
  const isoRaw = String(part.isotope || '').trim();
  const isoMatch = isoRaw.match(/^([A-Za-z]{1,3})[-\s]?(\d{1,3})$/);
  if (isoMatch) {
    const zIso = zForSymbol(isoMatch[1]);
    if (zIso >= 1 && zIso <= 118) {
      const aIso = Math.max(zIso, Math.min(310, Math.trunc(Number(isoMatch[2]))));
      return { Z: zIso, A: aIso, symbol: symbolForZ(zIso), label: `${symbolForZ(zIso)}-${aIso}`, fromPart: true };
    }
  }
  const matRaw = String(part.material || '').trim();
  const zMat = zForSymbol(matRaw);
  if (zMat >= 1 && zMat <= 118) {
    const aDef = mostStableMassNumberForZ(zMat);
    return { Z: zMat, A: aDef, symbol: symbolForZ(zMat), label: `${symbolForZ(zMat)}-${aDef}`, fromPart: true };
  }
  // Extract heaviest element from compound formula (e.g. UO2 -> U, 6LiD -> Li, SiO2 -> Si, H2O -> O)
  const matches = matRaw.match(/[A-Z][a-z]?/g) || [];
  let bestZ = 26;
  let found = false;
  for (const tok of matches) {
    const zc = zForSymbol(tok);
    if (zc >= 1 && zc <= 118 && (!found || zc > bestZ)) {
      bestZ = zc;
      found = true;
    }
  }
  const aDef = mostStableMassNumberForZ(bestZ);
  return {
    Z: bestZ,
    A: aDef,
    symbol: symbolForZ(bestZ),
    label: found ? `${symbolForZ(bestZ)}-${aDef} (from ${matRaw})` : 'Fe-56',
    fromPart: found
  };
}

/**
 * Deterministically resolve which in-volume Material Physics, Organic Chemistry,
 * or Bio Lab simulation matches Workshop's current 40-OOM working scale (`1 fm .. 10^25 m`).
 */
export function resolveWorkshopScaleLabRecommendation(scaleM = 1.0, selectedPart = null) {
  const safeScale = Number.isFinite(scaleM) && scaleM > 0 ? scaleM : 1.0;
  const logS = Math.log10(safeScale);
  const elCtx = extractPartElementContext(selectedPart);
  const scaleLabel = formatSiLengthM(safeScale, 2);

  if (logS <= -12.5) {
    const isFissile = elCtx.Z >= 90;
    return {
      regimeId: 'nuclear',
      regimeLabel: 'Nuclear Scale',
      scaleM: safeScale,
      scaleLabel,
      autoActivate: true,
      primary: { domain: 'materials', modeId: isFissile ? 'nuclear-fission' : 'nuclear-tdse' },
      chips: [
        { domain: 'materials', modeId: 'nuclear-fission', label: `⚛ ${elCtx.symbol}-${elCtx.A} Fission`, primary: isFissile },
        { domain: 'materials', modeId: 'nuclear-tdse', label: `⚛ ${elCtx.symbol}-${elCtx.A} TDSE`, primary: !isFissile }
      ]
    };
  }
  if (logS <= -9.5) {
    return {
      regimeId: 'atomic',
      regimeLabel: 'Atomic & Molecular Bonding',
      scaleM: safeScale,
      scaleLabel,
      autoActivate: true,
      primary: { domain: 'materials', modeId: 'atomic-orbital' },
      chips: [
        { domain: 'materials', modeId: 'atomic-orbital', label: `⚛ ${elCtx.symbol} Dirac-KS`, primary: true },
        { domain: 'organic', modeId: 'benzene', label: '⬡ Benzene 6π', primary: false },
        { domain: 'life', modeId: 'bio-mol-membrane', label: '🧬 Biomolecule', primary: false }
      ]
    };
  }
  if (logS <= -7.5) {
    return {
      regimeId: 'nano',
      regimeLabel: 'Nanoscale · Crystal · Organic · Folding',
      scaleM: safeScale,
      scaleLabel,
      autoActivate: true,
      primary: { domain: 'materials', modeId: 'crystal-md' },
      chips: [
        { domain: 'materials', modeId: 'crystal-md', label: `⚛ ${elCtx.symbol} Crystal MD`, primary: true },
        { domain: 'materials', modeId: 'spin-llg', label: '⚛ 3D Spin LLG', primary: false },
        { domain: 'organic', modeId: 'sulflower-bearing', label: '⬡ Sulflower Bearing', primary: false },
        { domain: 'life', modeId: 'amphipathic-helix-bundle', label: '🧬 Protein Fold', primary: false }
      ]
    };
  }
  if (logS <= -4.5) {
    return {
      regimeId: 'micro',
      regimeLabel: 'Microscale · Membranes · XNA · RD',
      scaleM: safeScale,
      scaleLabel,
      autoActivate: true,
      primary: { domain: 'life', modeId: 'protocell-vesicle' },
      chips: [
        { domain: 'life', modeId: 'protocell-vesicle', label: '🧬 Protocell Vesicle', primary: true },
        { domain: 'life', modeId: 'excitable-spiral', label: '🧬 HH Nerve Spiral', primary: false },
        { domain: 'life', modeId: 'quasispecies-evolution', label: '🧬 XNA Eigen', primary: false },
        { domain: 'organic', modeId: 'belousov-zhabotinsky', label: '⬡ BZ Spirals', primary: false }
      ]
    };
  }
  if (logS <= -1.5) {
    return {
      regimeId: 'milli',
      regimeLabel: 'Millimeter · Organisms & Morphogenesis',
      scaleM: safeScale,
      scaleLabel,
      autoActivate: true,
      primary: { domain: 'life', modeId: 'organism-overview' },
      chips: [
        { domain: 'life', modeId: 'organism-overview', label: '🧬 3D Bio Vivarium', primary: true },
        { domain: 'life', modeId: 'turing-spots', label: '🧬 Turing + 2K Cells', primary: false },
        { domain: 'materials', modeId: 'crystal-md', label: `⚛ ${elCtx.symbol} MD`, primary: false }
      ]
    };
  }
  return {
    regimeId: logS > 3.5 ? 'astro' : 'macro',
    regimeLabel: logS > 3.5 ? 'Planetary to Cosmic Scale' : 'Lab Bench & Industrial Scale',
    scaleM: safeScale,
    scaleLabel,
    autoActivate: false,
    primary: null,
    chips: [
      { domain: 'materials', modeId: 'atomic-orbital', label: `⚛ ${elCtx.symbol} Materials`, primary: false },
      { domain: 'organic', modeId: 'sulflower-bearing', label: '⬡ Organic Lab', primary: false },
      { domain: 'life', modeId: 'organism-overview', label: '🧬 Bio Lab', primary: false },
      { domain: 'nuclear', modeId: 'iter-q10', label: '☢ Nuclear Lab', primary: false }
    ]
  };
}

function drawSimple2DPlot(canvas, { title = '', series = [], xMin = 0, xMax = 1, yMin = 0, yMax = 1, vMarker = null, light = false } = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = light ? '#f4f0e8' : '#050b14';
  ctx.fillRect(0, 0, w, h);
  const padL = 26; const padR = 8; const padT = 16; const padB = 14;
  const pw = Math.max(10, w - padL - padR);
  const ph = Math.max(10, h - padT - padB);
  const spanX = Math.max(1e-9, xMax - xMin);
  const spanY = Math.max(1e-9, yMax - yMin);
  const mx = (x) => padL + ((x - xMin) / spanX) * pw;
  const my = (y) => padT + ph - ((y - yMin) / spanY) * ph;

  ctx.strokeStyle = light ? 'rgba(20,40,35,0.14)' : 'rgba(140,180,220,0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i += 1) {
    const gy = padT + (i / 3) * ph;
    ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(w - padR, gy); ctx.stroke();
  }
  if (vMarker != null && Number.isFinite(vMarker)) {
    const vx = mx(vMarker);
    ctx.save();
    ctx.strokeStyle = light ? '#b45309' : '#facc15';
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(vx, padT); ctx.lineTo(vx, padT + ph); ctx.stroke();
    ctx.restore();
  }
  for (const s of series) {
    if (!s.pts || s.pts.length < 2) continue;
    ctx.strokeStyle = s.color || (light ? '#0c7a57' : '#56f0b8');
    ctx.lineWidth = s.width || 1.8;
    ctx.beginPath();
    for (let i = 0; i < s.pts.length; i += 1) {
      const px = mx(s.pts[i][0]);
      const py = my(Math.max(yMin, Math.min(yMax, s.pts[i][1])));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = light ? '#15221e' : '#c8e4dc';
  ctx.font = 'bold 9.5px ui-monospace, monospace';
  ctx.fillText(title, 6, 11);
}

/**
 * Create the live In-Volume Scale Lab Controller wired directly into Workshop's
 * shared GPUDevice, 40-OOM camera/scale atlas, `#ws-canvas` render loop, and right dock.
 */
export function createWorkshopScaleLabController({
  device,
  canvas = null,
  existingContext = null,
  existingFormat = null,
  dockMountEl = null,
  scaleStripEl = null,
  viewportBarEl = null,
  autoCheckboxEl = null,
  headerBtnEl = null,
  getScaleM = () => 1.0,
  getCameraTarget = null,
  getSelectedPart = () => null,
  isLightTheme = () => false,
  onSnapScale = null,
  onApplyCameraPose = null,
  onFocusDockTab = null,
  onStateChange = null,
  showToast = () => {},
  signal = null
} = {}) {
  const nuclearLab = (device && canvas)
    ? createWorkshopNuclearFacilityLab({
      device,
      canvas,
      existingContext,
      existingFormat,
      isLightTheme,
      onApplyCameraPose,
      onStateChange: () => {
        if (activeDomain === 'nuclear') {
          onStateChange?.(getState());
        }
      },
      showToast,
      signal
    })
    : null;
  let nuclearDockBodyEl = null;
  let active = false;
  let activeDomain = null; // 'materials' | 'organic' | 'life' | null
  let activeModeId = null;
  let playing = true;
  let autoByScale = false;
  let lastAutoRegimeId = null;
  let suppressAutoSnap = false;
  let anchorWorldM = [0, 0.35, 0];
  let anchorScaleM = 1.0;
  let switchToken = 0;
  let initializing = false;
  let stepping = false;
  let disposed = false;

  // Material Physics GPU state
  let matZ = 26;
  let matA = 56;
  let matBundle = null;
  let matVisualData = null;
  let fissionBeta2 = 0.62;
  let fissionCurve = null;
  let fissionVol = null;
  let tdseSession = null;
  let tdseTel = null;
  let orbN = 3;
  let orbL = 2;
  let orbM = 0;
  let orbColorMode = 0;
  let orbRelativistic = true;
  let orbScreening = true;
  let orbCloud = null;
  let mdSession = null;
  let mdTel = null;
  let mdTargetTempK = 300;
  let mdColorMode = 0;
  let mdModeKey = 'equilibrium';
  let spinSession = null;
  let spinTel = null;
  let spinTempK = 300;
  let spinFieldB = 0.5;
  let spinSweep = false;
  let spinSweepDir = 1;

  // Organic Chemistry GPU state
  let orgGraph = null;
  let orgPiRes = null;
  let orgPiCloud = null;
  let orgQeq = null;
  let orgAcidBase = null;
  let orgMdSession = null;
  let orgRdSession = null;
  let orgTempK = 300;
  let orgDielectricEr = 78.4;
  let orgPh = 7.0;
  let orgEsp = false;
  let orgShowPi = true;
  let orgMoIdx = 0;
  let orgRepStyle = 0;
  let orgXi = 0.0;
  let orgXiDir = 1;
  let orgAutoXi = true;
  let orgTorque = 0.45;
  let orgKInhib = 1.85;
  let orgFeedRate = 0.16;

  // Bio Lab GPU state
  let bioPresetIdx = 0;
  let bioProfile = deriveXenobiologyProfile(XENOBIOLOGY_PLANET_PRESETS[0]);
  let bioSpecimen = (bioProfile.species || []).find((s) => s.kingdom === 'fauna') || bioProfile.species?.[0] || null;
  let bioDerived = bioSpecimen ? deriveOrganismTissueLabParameters(bioSpecimen, bioProfile) : null;
  let bioSession = null;
  let bioLayer = 'vivarium';
  let bioMolPiCloud = null;
  let bioVivSolidBuf = null;
  let bioVivGlassBuf = null;
  let bioVivBeadsBuf = null;
  let bioVivSolidCount = 0;
  let bioVivGlassCount = 0;
  let bioVivBeadCount = 0;
  let bioVivBaked = null;
  let bioMemEps = 1.85;
  let bioMemTempK = 300;
  let bioMemOsm = 0.0;
  let bioMemClipZ = 8.0;
  let bioFoldSeq = 'HPPHH+PHHPPHH-PHPPPHHPPHH+PHHPPHH-PP';
  let bioFoldTempK = 300;
  let bioFoldEps = 1.95;
  let bioFoldHb = 1.45;
  let bioEvoMu = 0.025;
  let bioEvoBeta = 4.5;
  let bioHhGNa = 120;
  let bioHhGK = 36;
  let bioHhPsi = 160;
  let bioHhDph = 1.0;
  let bioHhLeak = 0.0;
  let bioMorphV0 = 0.95;
  let bioMorphChemo = 1.6;
  let bioMorphDiff = 2.0;

  let plotHistoryA = [];
  let plotHistoryB = [];
  let plotCanvasEl = null;
  let telBoxEl = null;
  let controlsWrapEl = null;
  let modeSelectEl = null;
  let statusBadgeEl = null;

  function bioLayerForMode(modeId) {
    if (modeId === 'organism-overview') return 'vivarium';
    if (String(modeId || '').startsWith('bio-mol-')) return 'molecule';
    if (modeId === 'lipid-soup' || modeId === 'protocell-vesicle' || modeId === 'lipid-bilayer') return 'membrane';
    if (modeId === 'amphipathic-helix-bundle' || modeId === 'globular-hydrophobic-core' || modeId === 'beta-hairpin-fold') return 'fold';
    if (modeId === 'quasispecies-evolution') return 'evo';
    if (modeId === 'excitable-spiral' || modeId === 'excitable-pulse') return 'hh';
    return 'morph';
  }

  function disposeDomainSessions() {
    try { tdseSession?.destroy?.(); } catch {} tdseSession = null; tdseTel = null;
    try { mdSession?.destroy?.(); } catch {} mdSession = null; mdTel = null;
    try { spinSession?.destroy?.(); } catch {} spinSession = null; spinTel = null;
    try { orgMdSession?.dispose?.(); } catch {} orgMdSession = null;
    try { orgRdSession?.dispose?.(); } catch {} orgRdSession = null;
    if (orgPiCloud?.pointsBuffer) { try { orgPiCloud.pointsBuffer.destroy(); } catch {} }
    orgPiCloud = null;
    try { bioSession?.dispose?.(); } catch {} bioSession = null;
    if (bioMolPiCloud?.pointsBuffer) { try { bioMolPiCloud.pointsBuffer.destroy(); } catch {} }
    bioMolPiCloud = null;
    bioVivSolidCount = 0; bioVivGlassCount = 0; bioVivBeadCount = 0;
  }

  function ensureVivBuffers() {
    if (!device) return;
    if (!bioVivSolidBuf) {
      bioVivSolidBuf = device.createBuffer({ label: 'ws-iv-viv-solid', size: 49152 * 48, usage: 0x0020 | 0x0008 });
    }
    if (!bioVivGlassBuf) {
      bioVivGlassBuf = device.createBuffer({ label: 'ws-iv-viv-glass', size: 4096 * 48, usage: 0x0020 | 0x0008 });
    }
    if (!bioVivBeadsBuf) {
      bioVivBeadsBuf = device.createBuffer({ label: 'ws-iv-viv-beads', size: 256 * 48, usage: 0x0080 | 0x0008 });
    }
  }

  function uploadVivariumMesh() {
    if (!bioSession || bioLayer !== 'vivarium' || !device) return;
    ensureVivBuffers();
    const frame = bioSession.buildFrameBuffers();
    const gCount = Math.min(4096, frame.glassVertCount || 0);
    const bCount = Math.min(256, frame.beadCount || 0);
    if (bioVivBaked?.vertsF32 && bioVivBaked.vertCount > 0) {
      const envVerts = Math.floor(Math.min(4092, frame.envVertCount || 0, frame.solidVertCount || 0) / 3) * 3;
      const orgVerts = Math.floor(Math.min(49152 - envVerts, bioVivBaked.vertCount) / 3) * 3;
      if (envVerts > 0) device.queue.writeBuffer(bioVivSolidBuf, 0, frame.solidF32.subarray(0, envVerts * 12));
      if (orgVerts > 0) device.queue.writeBuffer(bioVivSolidBuf, envVerts * 48, bioVivBaked.vertsF32.subarray(0, orgVerts * 12));
      bioVivSolidCount = envVerts + orgVerts;
    } else {
      const sCount = Math.floor(Math.min(49152, frame.solidVertCount || 0) / 3) * 3;
      if (sCount > 0) device.queue.writeBuffer(bioVivSolidBuf, 0, frame.solidF32.subarray(0, sCount * 12));
      bioVivSolidCount = sCount;
    }
    if (gCount > 0) device.queue.writeBuffer(bioVivGlassBuf, 0, frame.glassF32.subarray(0, gCount * 12));
    if (bCount > 0) device.queue.writeBuffer(bioVivBeadsBuf, 0, frame.beadsF32.subarray(0, bCount * 12));
    bioVivGlassCount = gCount;
    bioVivBeadCount = bCount;
  }

  function rebuildAtomicOrbitalCloud() {
    if (!device) return;
    orbL = Math.max(0, Math.min(orbN - 1, orbL));
    orbM = Math.max(-orbL, Math.min(orbL, orbM));
    const atomVis = matVisualData?.atom || null;
    let solvedU = null;
    if (Array.isArray(atomVis?.orbitalWavefunctions) && Array.isArray(atomVis?.orbitals)) {
      const oi = atomVis.orbitals.findIndex((o) => o.n === orbN && o.l === orbL);
      if (oi >= 0 && atomVis.orbitalWavefunctions[oi]) solvedU = atomVis.orbitalWavefunctions[oi];
    }
    orbCloud = sampleAtomicOrbitalCloudWebGpu(device, {
      Z: matZ,
      n: orbN,
      l: orbL,
      m: orbM,
      pointCount: 48000,
      rGrid: atomVis?.radialGrid?.r || null,
      orbitalU: solvedU,
      screeningExchange: orbScreening,
      relativisticSpinOrbit: orbRelativistic,
      colorMode: orbColorMode,
      reuseBuffer: orbCloud?.pointsBuffer || null
    });
  }

  function rebuildFissionVolume() {
    if (!device) return;
    fissionCurve = bohrWheelerFissionCurve(matZ, matA);
    fissionVol = buildFissionDeformationVolumeWebGpu(device, { Z: matZ, A: matA }, {
      beta2: activeModeId === 'nuclear-fission' ? fissionBeta2 : 0.0,
      dim: 28,
      reuseBuffer: fissionVol?.buffer || null
    });
  }

  async function initMaterialsMode(modeId, myToken) {
    const res = await deriveElementBundleWebGpu(device, matZ, {
      massNumberA: matA,
      runNuclearGpuVolume: false,
      runLiveMd: false,
      returnOrbitalWavefunctions: modeId === 'atomic-orbital'
    });
    if (myToken !== switchToken || disposed) return;
    matBundle = res.bundle;
    matVisualData = res.visualData;
    const nuc = matBundle.nuclear;
    matA = nuc.A;

    if (modeId === 'nuclear-fission') {
      fissionCurve = bohrWheelerFissionCurve(matZ, matA);
      fissionBeta2 = Math.min(1.25, Math.max(0.2, fissionCurve.saddleBeta || 0.65));
      rebuildFissionVolume();
    } else if (modeId === 'nuclear-tdse') {
      rebuildFissionVolume();
      tdseSession = createNuclearTunnelingTdseWebGpu(device, matVisualData?.nuclear || nuc);
      tdseTel = await tdseSession.stepBatch(12);
    } else if (modeId === 'atomic-orbital') {
      const atomOrbs = matVisualData?.atom?.orbitals;
      const lastOrb = Array.isArray(atomOrbs) && atomOrbs.length > 0 ? atomOrbs[atomOrbs.length - 1] : null;
      const shells = lastOrb || matBundle.electronic?.valenceShell || { n: matZ <= 2 ? 1 : (matZ <= 10 ? 2 : (matZ <= 18 ? 3 : 4)), l: matZ <= 4 ? 0 : (matZ <= 20 ? 1 : 2) };
      orbN = Math.max(1, Math.min(6, Math.trunc(Number(shells.n) || 3)));
      orbL = Math.max(0, Math.min(orbN - 1, Math.trunc(Number(shells.l) || 0)));
      orbM = 0;
      rebuildAtomicOrbitalCloud();
    } else if (modeId === 'crystal-md') {
      const bulk = matVisualData?.bulk || {};
      const pot = matVisualData?.thermo?.potential || {};
      const massU = Math.max(1, Number(nuc.atomicMassU || matA || 28));
      const tMelt = Math.max(20, Number(matBundle.thermodynamic?.meltingPointK || 600));
      mdTargetTempK = Math.round(Math.max(40, Math.min(tMelt * 0.55, 450)));
      const struct = bulk.crystalStructure || 'fcc';
      const init = buildCrystalMdState({
        crystalStructure: struct,
        cellsVec: [3, 3, 3],
        latticeConstantA: pot.mdLatticeConstantA || Math.max(2.5, Number(bulk.latticeConstantA || 3.6)),
        massU,
        temperatureK: mdTargetTempK
      });
      const safeRcut = Math.min(Number(pot.rcutA) || 6.0, 0.48 * Math.min(...init.boxLengthsA));
      mdSession = createMolecularDynamicsSessionWebGpu(device, {
        ...init,
        potentialModel: pot.potentialModel || 'lj',
        epsilonEv: pot.epsilonEv ?? 0.15,
        sigmaOrR0A: pot.sigmaOrR0A ?? (init.rNearestNeighborA / 1.12246),
        alphaOrLambda: pot.alphaOrLambda ?? 1.0,
        rcutA: safeRcut,
        eamAEv: pot.eamAEv ?? 0,
        eamBeta: pot.eamBeta ?? 0,
        swGamma: pot.swGamma ?? 0,
        dtFs: Math.min(2.0, Math.max(0.45, 0.09 * Math.sqrt(massU))),
        targetTemperatureK: mdTargetTempK,
        thermostatCouplingFs: 18,
        meltingPointK: tMelt,
        bulkModulusGPa: Math.max(1.0, Number(bulk.bulkModulusPa || 40e9) / 1e9),
        cohesiveEnergyEv: Math.max(0.05, Number(bulk.cohesiveEnergyEv || 2.0))
      });
      mdTel = await mdSession.stepBatch(8, { readTelemetry: true, temperatureK: mdTargetTempK });
    } else if (modeId === 'spin-llg') {
      spinSession = createSpinLatticeSessionWebGpu(device, matBundle.electromagnetic || {}, matBundle.mechanical || {}, {
        nx: 6,
        ny: 6,
        nz: 6,
        temperatureK: spinTempK,
        fieldBZTesla: spinFieldB
      });
      spinSession.stepSync(12, { temperatureK: spinTempK, fieldBZTesla: spinFieldB, collectObsOnLast: true });
      spinTel = await spinSession.readTelemetry();
    }
  }

  async function initOrganicMode(modeId, myToken, customGraph = null) {
    const isSpatial = ORGANIC_SPATIAL_MODES.has(modeId);
    if (!isSpatial) {
      orgGraph = customGraph || buildOrganicMolecularGraph(modeId);
      orgPiRes = await solvePiMolecularOrbitalsWebGpu(device, orgGraph);
      if (myToken !== switchToken || disposed) return;
      orgMoIdx = orgPiRes?.piAtomCount > 0 ? (orgPiRes.homoIndex ?? 0) : 0;
      orgShowPi = modeId !== 'sulflower-bearing' && (orgPiRes?.piAtomCount || 0) > 0;
      if (orgPiRes?.piAtomCount > 0) {
        orgPiCloud = buildPiOrbitalCloudBufferWebGpu(device, orgGraph, orgPiRes, { moIndex: orgMoIdx });
      }
      orgQeq = solveQeqCharges(orgGraph, { dielectricEr: orgDielectricEr });
      orgAcidBase = evaluateAcidBaseEquilibrium(orgGraph, orgPh, orgDielectricEr);
      orgXi = 0.0;
      orgMdSession = createReactiveBondOrderMdSessionWebGpu(device, {
        graph: orgGraph,
        temperatureK: orgTempK,
        dielectricEr: orgDielectricEr
      });
      if (orgGraph.rotorMeta?.kind === 'molecular-bearing') {
        orgMdSession.setReactionProgress(orgTorque);
      }
      await orgMdSession.step({ dt: 0.012, substeps: 6, readTelemetry: true });
    } else {
      orgGraph = null; orgPiRes = null; orgQeq = null; orgAcidBase = null;
      orgRdSession = createAutocatalyticNetworkSessionWebGpu(device, {
        width: 128,
        height: 128,
        mode: modeId,
        kInhib: orgKInhib,
        feedRate: orgFeedRate
      });
      await orgRdSession.step({ dt: 0.16, substeps: 24, readTelemetry: true });
    }
  }

  async function initBioMode(modeId, myToken) {
    bioLayer = bioLayerForMode(modeId);
    bioDerived = bioSpecimen ? deriveOrganismTissueLabParameters(bioSpecimen, bioProfile) : null;
    const dOrg = bioDerived;
    if (bioLayer === 'vivarium') {
      bioSession = createVivariumOrganismController(bioSpecimen, bioProfile);
      bioVivBaked = null;
      bioSession.step(0.02);
      uploadVivariumMesh();
      const genome = bioSpecimen?.developmentalGenome;
      if (genome) {
        const kScale = genome.kingdom === 'flora' ? 2.1 : (genome.kingdom === 'fungi' ? 1.85 : 2.15);
        const yBase = (genome.medium === 'buoyant' || genome.medium === 'aerial' || genome.medium === 'aquatic') ? -0.45 : -1.86;
        bakeOrganismMeshWebGpu(device, genome, {
          gridDim: 36, turingDim: 16, turingSteps: 20, maxVerts: 36000, scaleOut: kScale, offset: [0, yBase, 0], formatMode: 0
        }).then((baked) => {
          if (disposed || myToken !== switchToken || bioLayer !== 'vivarium') return;
          if (baked?.vertsF32 && baked.vertCount > 0) {
            bioVivBaked = baked;
            uploadVivariumMesh();
          }
        }).catch(() => {});
      }
    } else if (bioLayer === 'molecule') {
      const mMeta = dOrg?.molecules?.[modeId] || dOrg?.molecules?.['bio-mol-membrane'] || { graph: buildOrganicMolecularGraph('l-alanine') };
      bioSession = createReactiveBondOrderMdSessionWebGpu(device, {
        graph: mMeta.graph,
        temperatureK: dOrg?.baseTempK ?? 300,
        dielectricEr: dOrg?.dielectricEr ?? 78.4
      });
      await bioSession.step({ dt: 0.014, substeps: 6, readTelemetry: true });
      try {
        const piRes = await solvePiMolecularOrbitalsWebGpu(device, mMeta.graph);
        if (piRes?.piAtomCount >= 2 && myToken === switchToken && !disposed) {
          bioMolPiCloud = buildPiOrbitalCloudBufferWebGpu(device, mMeta.graph, piRes, { moIndex: piRes.homoIndex ?? 0, pointCount: 4096 });
        }
      } catch {}
    } else if (bioLayer === 'membrane') {
      const initMode = modeId === 'protocell-vesicle' ? 'vesicle' : (modeId === 'lipid-bilayer' ? 'bilayer' : 'soup');
      bioSession = createAmphiphileMembraneSessionWebGpu(device, {
        lipidCount: initMode === 'vesicle' ? 280 : 240,
        initMode,
        hydrophobicCoupling: bioMemEps,
        temperatureK: bioMemTempK,
        osmoticPressure: bioMemOsm,
        solventPolarity: dOrg?.solventPolarity ?? 1.0,
        isMonolayer: Boolean(dOrg?.isMonolayer)
      });
      await bioSession.step({ dt: 0.015, substeps: 8, readTelemetry: true });
    } else if (bioLayer === 'fold') {
      bioFoldSeq = POLYMER_SEQUENCE_TEMPLATES[modeId]?.sequence || dOrg?.foldSeq || bioFoldSeq;
      bioSession = createBiopolymerFoldingSessionWebGpu(device, {
        sequence: bioFoldSeq,
        temperatureK: bioFoldTempK,
        hydrophobicCoupling: bioFoldEps,
        hBondStrength: bioFoldHb,
        dielectricEr: dOrg?.dielectricEr ?? 78.4
      });
      await bioSession.step({ dt: 0.014, substeps: 12, readTelemetry: true });
    } else if (bioLayer === 'evo') {
      bioSession = createTemplateReplicationSessionWebGpu(device, {
        populationCount: 1024,
        mutationRateMu: bioEvoMu,
        selectionBeta: bioEvoBeta,
        temperatureK: dOrg?.baseTempK ?? 310
      });
      await bioSession.step({ substeps: 6, readTelemetry: true });
    } else if (bioLayer === 'hh') {
      bioSession = createExcitableMembraneSessionWebGpu(device, {
        width: 128,
        height: 128,
        initSpiral: modeId !== 'excitable-pulse',
        pacemakerMode: modeId === 'excitable-pulse',
        gNa: bioHhGNa,
        gK: bioHhGK,
        deltaPsiMv: bioHhPsi,
        deltaPh: bioHhDph,
        uncouplerLeak: bioHhLeak
      });
      await bioSession.step({ dt: 0.025, substeps: 16, readTelemetry: true });
    } else {
      const regKey = TURING_MORPHOGEN_REGIMES[modeId] ? modeId : 'turing-spots';
      const canon = TURING_MORPHOGEN_REGIMES[regKey];
      bioSession = createMorphogenesisActiveSessionWebGpu(device, {
        width: 128,
        height: 128,
        agentCount: 2048,
        regimeId: regKey,
        feedF: canon.F,
        killK: canon.k,
        v0Propel: bioMorphV0,
        chemoGain: bioMorphChemo
      });
      bioSession.setDiffusionRatio(bioMorphDiff);
      await bioSession.step({ substeps: 24, readTelemetry: true });
    }
  }

  async function activate(domainId, modeId = null, { snapScale = false, syncPart = true, focusDock = false, customGraph = null } = {}) {
    if (disposed || !device) return getState();
    const dom = DOMAIN_BY_ID.get(domainId);
    if (!dom) return getState();
    const chosenMode = (modeId && dom.modes.some((m) => m.id === modeId)) ? modeId : dom.modes[0].id;
    const modeSpec = dom.modes.find((m) => m.id === chosenMode);
    const myToken = ++switchToken;

    if (syncPart && domainId === 'materials') {
      const ctx = extractPartElementContext(getSelectedPart());
      if (ctx.fromPart) {
        matZ = ctx.Z;
        matA = ctx.A;
      }
    }

    active = true;
    activeDomain = domainId;
    activeModeId = chosenMode;
    initializing = true;
    plotHistoryA = [];
    plotHistoryB = [];
    disposeDomainSessions();
    if (domainId !== 'nuclear') {
      nuclearLab?.deactivate?.();
    }

    if (snapScale && domainId !== 'nuclear' && modeSpec?.scaleM && onSnapScale) {
      suppressAutoSnap = true;
      try {
        onSnapScale(modeSpec.scaleM);
      } finally {
        suppressAutoSnap = false;
      }
    }
    anchorScaleM = Math.max(1e-16, Number(getScaleM()) || Number(modeSpec?.scaleM) || 1.0);
    const camT = typeof getCameraTarget === 'function' ? getCameraTarget() : null;
    anchorWorldM = (Array.isArray(camT) && camT.length >= 3 && camT.every(Number.isFinite))
      ? [camT[0], camT[1], camT[2]]
      : [0, 0.38 * anchorScaleM, 0];
    lastAutoRegimeId = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart()).regimeId;
    if (focusDock && onFocusDockTab) {
      onFocusDockTab();
    }
    renderDockUi();
    renderScaleChips();

    try {
      if (domainId === 'materials') await initMaterialsMode(chosenMode, myToken);
      else if (domainId === 'organic') await initOrganicMode(chosenMode, myToken, customGraph);
      else if (domainId === 'life') await initBioMode(chosenMode, myToken);
      else if (domainId === 'nuclear') {
        if (!nuclearLab) {
          showToast('Nuclear Infrastructure Lab requires a live WebGPU canvas.');
        } else {
          await nuclearLab.activate(modeId || chosenMode, nuclearDockBodyEl);
        }
      }
    } catch (err) {
      console.error('[ws-scale-lab-init-error]', err);
      showToast(`Scale Lab init error: ${err?.message || err}`);
    }
    if (myToken !== switchToken || disposed) return getState();
    initializing = false;

    if (domainId !== 'nuclear') {
      renderDockUi();
      updateTelemetryAndPlot();
    }
    renderScaleChips();
    onStateChange?.(getState());
    return getState();
  }

  function deactivate({ silent = false } = {}) {
    if (!active) return getState();
    ++switchToken;
    initializing = false;
    active = false;
    activeDomain = null;
    activeModeId = null;
    lastAutoRegimeId = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart()).regimeId;
    disposeDomainSessions();
    nuclearLab?.deactivate?.();
    renderDockUi();
    renderScaleChips();
    onStateChange?.(getState());
    if (!silent) showToast('In-volume Scale Lab cleared', 1400);
    return getState();
  }

  async function stepFrame(dtSec = 1 / 60) {
    if (active && activeDomain === 'nuclear') {
      if (playing) nuclearLab?.stepFrame?.(dtSec);
      return;
    }
    if (!active || !playing || initializing || stepping || disposed || !device) return;
    stepping = true;
    const myToken = switchToken;
    try {
      if (activeDomain === 'materials') {
        if (activeModeId === 'nuclear-fission') {
          fissionBeta2 = (fissionBeta2 + dtSec * 0.24) % 1.28;
          rebuildFissionVolume();
        } else if (activeModeId === 'nuclear-tdse' && tdseSession) {
          const tel = await tdseSession.stepBatch(8, { nonBlocking: true });
          if (tel && myToken === switchToken) {
            tdseTel = tel;
            if (tel.stepCount >= 1200) tdseSession.resetWavepacket();
          }
        } else if (activeModeId === 'crystal-md' && mdSession) {
          const tel = await mdSession.stepBatch(4, { readTelemetry: true, temperatureK: mdTargetTempK, nonBlocking: true });
          if (tel && myToken === switchToken) {
            mdTel = tel;
            plotHistoryA.push(Number(tel.temperatureK) || mdTargetTempK);
            plotHistoryB.push(Number(tel.msdA2) || 0);
            if (plotHistoryA.length > 60) { plotHistoryA.shift(); plotHistoryB.shift(); }
          }
        } else if (activeModeId === 'spin-llg' && spinSession) {
          if (spinSweep) {
            spinFieldB += spinSweepDir * 0.08;
            if (spinFieldB >= 5.0) { spinFieldB = 5.0; spinSweepDir = -1; }
            if (spinFieldB <= -5.0) { spinFieldB = -5.0; spinSweepDir = 1; }
          }
          spinSession.stepSync(6, { temperatureK: spinTempK, fieldBZTesla: spinFieldB, collectObsOnLast: true });
          const tel = await spinSession.readTelemetry({ nonBlocking: true });
          if (tel && myToken === switchToken) {
            spinTel = tel;
            plotHistoryA.push(Number(tel.mz) || 0);
            plotHistoryB.push(spinFieldB);
            if (plotHistoryA.length > 80) { plotHistoryA.shift(); plotHistoryB.shift(); }
          }
        }
      } else if (activeDomain === 'organic') {
        if (orgMdSession) {
          const sess = orgMdSession;
          if ((activeModeId === 'sn2-walden' || activeModeId === 'diels-alder') && orgAutoXi) {
            orgXi += orgXiDir * 0.008;
            if (orgXi >= 1.0) { orgXi = 1.0; orgXiDir = -1; }
            if (orgXi <= 0.0) { orgXi = 0.0; orgXiDir = 1; }
            sess.setReactionProgress(orgXi);
          }
          await sess.step({ dt: 0.012, substeps: 3, readTelemetry: true });
          if (myToken !== switchToken || disposed || orgMdSession !== sess) return;
          const tel = sess.getTelemetry();
          if (tel) {
            plotHistoryA.push(Number(tel.instTempK) || orgTempK);
            if (plotHistoryA.length > 60) plotHistoryA.shift();
          }
        } else if (orgRdSession) {
          const sess = orgRdSession;
          await sess.step({ dt: 0.16, substeps: 6, readTelemetry: true });
          if (myToken !== switchToken || disposed || orgRdSession !== sess) return;
          const tel = sess.getTelemetry();
          if (tel) {
            plotHistoryA.push(Number(tel.localChiralPurity) || 0);
            plotHistoryB.push(Number(tel.globalEnantiomericExcess) || 0);
            if (plotHistoryA.length > 60) { plotHistoryA.shift(); plotHistoryB.shift(); }
          }
        }
      } else if (activeDomain === 'life' && bioSession) {
        const sess = bioSession;
        if (bioLayer === 'vivarium') {
          sess.step(Math.min(0.05, dtSec));
          uploadVivariumMesh();
          const t = sess.getTelemetry();
          if (t) {
            plotHistoryA.push(Number(t.kleiberWatts) || 0);
            if (plotHistoryA.length > 60) plotHistoryA.shift();
          }
        } else if (bioLayer === 'molecule') {
          await sess.step({ dt: 0.014, substeps: 3, readTelemetry: true });
        } else if (bioLayer === 'membrane') {
          await sess.step({ dt: 0.015, substeps: 4, readTelemetry: true });
          if (myToken !== switchToken || disposed || bioSession !== sess) return;
          const t = sess.getTelemetry();
          if (t) {
            plotHistoryA.push(Number(t.meanTailCoordination) || 0);
            plotHistoryB.push(Number(t.radialHeadOrder) || 0);
            if (plotHistoryA.length > 60) { plotHistoryA.shift(); plotHistoryB.shift(); }
          }
        } else if (bioLayer === 'fold') {
          await sess.step({ dt: 0.014, substeps: 6, readTelemetry: true });
          if (myToken !== switchToken || disposed || bioSession !== sess) return;
          const t = sess.getTelemetry();
          if (t) {
            plotHistoryA.push(Number(t.radiusOfGyrationA) || 0);
            if (plotHistoryA.length > 60) plotHistoryA.shift();
          }
        } else if (bioLayer === 'evo') {
          await sess.step({ substeps: 3, readTelemetry: true });
          if (myToken !== switchToken || disposed || bioSession !== sess) return;
          const t = sess.getTelemetry();
          if (t) {
            plotHistoryA.push(Number(t.meanFitness) || 0);
            if (plotHistoryA.length > 60) plotHistoryA.shift();
          }
        } else if (bioLayer === 'hh') {
          await sess.step({ dt: 0.025, substeps: 6, readTelemetry: true });
          if (myToken !== switchToken || disposed || bioSession !== sess) return;
          const t = sess.getTelemetry();
          if (t) {
            plotHistoryA.push(Number(t.peakVoltageMv) || -65);
            if (plotHistoryA.length > 60) plotHistoryA.shift();
          }
        } else {
          await sess.step({ substeps: 6, readTelemetry: true });
          if (myToken !== switchToken || disposed || bioSession !== sess) return;
          const t = sess.getTelemetry();
          if (t) {
            plotHistoryA.push(Number(t.patternContrast) || 0);
            if (plotHistoryA.length > 60) plotHistoryA.shift();
          }
        }
      }
      if (myToken === switchToken && !disposed) {
        updateTelemetryAndPlot();
      }
    } catch (err) {
      if (myToken === switchToken && !disposed) {
        console.error('[ws-scale-lab-step-error]', err);
      }
    } finally {
      stepping = false;
    }
  }

  /**
   * Build the zero-copy `inVolumeScene` render descriptor consumed directly by
   * `ulgWorkshopRenderer.js` inside Workshop's single `#ws-canvas` render pass!
   */
  function getRenderScene() {
    if (!active || !activeDomain || activeDomain === 'nuclear') return null;
    const scaleM = Math.max(1e-16, Number(anchorScaleM) || Number(getScaleM()) || 1.0);
    // Keep 3D quantum/molecular/bio volumes floating cleanly above Workshop's y=0 grid plane
    const centerWorldM = [
      anchorWorldM[0],
      Math.max(anchorWorldM[1], 0.58 * scaleM),
      anchorWorldM[2]
    ];

    if (activeDomain === 'materials') {
      if ((activeModeId === 'nuclear-fission' || activeModeId === 'nuclear-tdse') && fissionVol?.buffer) {
        return {
          centerWorldM,
          scaleToWorldM: 0.62 * scaleM,
          volume3d: { buffer: fissionVol.buffer, dim: fissionVol.dim, boxHalfLocal: 1.0, densityScale: 2.35 }
        };
      }
      if (activeModeId === 'atomic-orbital' && orbCloud?.pointsBuffer) {
        return {
          centerWorldM,
          scaleToWorldM: 0.72 * scaleM,
          pointCloud: {
            buffer: orbCloud.pointsBuffer,
            count: orbCloud.pointCount,
            pointSizeLocal: 0.013,
            opacity: 0.075,
            colorA: orbColorMode === 1 ? [0.10, 0.84, 1.0, 1.0] : [0.22, 0.76, 1.0, 1.0],
            colorB: orbColorMode === 1 ? [1.0, 0.24, 0.64, 1.0] : [0.76, 0.26, 0.98, 1.0]
          }
        };
      }
      if (activeModeId === 'crystal-md' && mdSession?.positionsBuffer) {
        const box = mdSession.boxLengthsA || [10, 10, 10];
        const maxBox = Math.max(4, box[0], box[1], box[2]);
        return {
          centerWorldM,
          scaleToWorldM: (1.15 * scaleM) / maxBox,
          mdAtoms: {
            positionsBuffer: mdSession.positionsBuffer,
            velocitiesBuffer: mdSession.velocitiesBuffer,
            atomCount: mdSession.atomCount,
            boxLengthsA: box,
            atomicZ: matZ,
            radiusLocal: Math.max(0.45, (mdSession.rNearestNeighborA || 2.6) * 0.34),
            colorMode: mdColorMode,
            tempScaleK: Math.max(300, Number(matBundle?.thermodynamic?.meltingPointK || 900))
          }
        };
      }
      if (activeModeId === 'spin-llg' && spinSession) {
        const dims = spinSession.dims || [6, 6, 6];
        const maxD = Math.max(2, dims[0], dims[1], dims[2]);
        return {
          centerWorldM,
          scaleToWorldM: (1.2 * scaleM) / maxD,
          spinLattice: {
            spinsBuffer: spinSession.getActiveSpinsBuffer(),
            dims,
            spacingLocal: 0.92
          }
        };
      }
      return null;
    }

    if (activeDomain === 'organic') {
      if (orgMdSession) {
        const isBearing = activeModeId === 'sulflower-bearing';
        const spanA = isBearing ? 18.0 : 8.5;
        return {
          centerWorldM,
          scaleToWorldM: (1.35 * scaleM) / spanA,
          organicMol: {
            atomsBuffer: orgMdSession.getResidentAtomsBuffer(),
            atomCount: orgMdSession.atomCount,
            bondsBuffer: orgMdSession.getResidentBondsBuffer(),
            bondCount: orgMdSession.bondCount,
            piCloudBuffer: orgPiCloud?.pointsBuffer || null,
            piCloudCount: orgPiCloud?.pointCount || 0,
            showPiMo: orgShowPi,
            espBlend: orgEsp ? 0.92 : 0.0,
            repStyle: orgRepStyle,
            sphereScale: 1.0,
            piPointSize: 0.18
          }
        };
      }
      if (orgRdSession) {
        const fmode = activeModeId === 'frank-chiral' ? 0 : (activeModeId === 'belousov-zhabotinsky' ? 1 : 2);
        return {
          centerWorldM: [anchorWorldM[0], Math.max(anchorWorldM[1] - 0.14 * scaleM, 0.14 * scaleM), anchorWorldM[2]],
          scaleToWorldM: (1.55 * scaleM) / 13.0,
          spatialField: {
            fieldBuffer: orgRdSession.getResidentFieldBuffer(),
            fieldMode: fmode,
            fieldW: 128,
            fieldH: 128
          }
        };
      }
      return null;
    }

    if (activeDomain === 'life' && bioSession) {
      const pRgb = bioSpecimen?.primaryRgb || [0.22, 0.85, 0.62];
      const sRgb = bioSpecimen?.secondaryRgb || [0.92, 0.68, 0.24];
      if (bioLayer === 'vivarium' && bioVivSolidBuf && bioVivSolidCount > 0) {
        const vivTel = bioSession.getTelemetry?.();
        return {
          centerWorldM: [anchorWorldM[0], Math.max(anchorWorldM[1], 0.52 * scaleM), anchorWorldM[2]],
          scaleToWorldM: (1.35 * scaleM) / 5.5,
          bioEntities: {
            solidMeshBuffer: bioVivSolidBuf,
            solidMeshVertCount: bioVivSolidCount,
            glassMeshBuffer: bioVivGlassBuf,
            glassMeshVertCount: bioVivGlassCount,
            beadsBuffer: bioVivBeadsBuf,
            beadCount: bioVivBeadCount,
            linkMode: 0,
            linkCount: 0,
            sphereScale: 0.72,
            orgTintA: [pRgb[0], pRgb[1], pRgb[2], Number(vivTel?.arousal ?? 0.2)],
            orgTintB: [sRgb[0], sRgb[1], sRgb[2], Number(bioSpecimen?.developmentalGenome?.gaitFreqHz ?? 1.25)]
          }
        };
      }
      if (bioLayer === 'molecule') {
        return {
          centerWorldM,
          scaleToWorldM: (1.25 * scaleM) / 9.0,
          organicMol: {
            atomsBuffer: bioSession.getResidentAtomsBuffer(),
            atomCount: bioSession.atomCount,
            bondsBuffer: bioSession.getResidentBondsBuffer(),
            bondCount: bioSession.bondCount,
            piCloudBuffer: bioMolPiCloud?.pointsBuffer || null,
            piCloudCount: bioMolPiCloud?.pointCount || 0,
            showPiMo: true,
            espBlend: 0.0,
            repStyle: 0,
            sphereScale: 1.0,
            piPointSize: 0.17
          }
        };
      }
      if (bioLayer === 'membrane') {
        return {
          centerWorldM,
          scaleToWorldM: (1.40 * scaleM) / 15.0,
          bioEntities: {
            beadsBuffer: bioSession.getResidentBeadsBuffer(),
            beadCount: bioSession.beadCount,
            linkMode: 2,
            linkCount: bioSession.lipidCount * 2,
            clipZ: bioMemClipZ >= 7.8 ? 999.0 : bioMemClipZ,
            sphereScale: 1.0,
            orgTintA: [pRgb[0], pRgb[1], pRgb[2], 0.45],
            orgTintB: [sRgb[0], sRgb[1], sRgb[2], 0.0]
          }
        };
      }
      if (bioLayer === 'fold') {
        return {
          centerWorldM,
          scaleToWorldM: (1.35 * scaleM) / 14.0,
          bioEntities: {
            beadsBuffer: bioSession.getResidentResiduesBuffer(),
            beadCount: bioSession.residueCount,
            linkMode: 1,
            linkCount: Math.max(0, bioSession.residueCount - 1),
            clipZ: 999.0,
            sphereScale: 1.12,
            orgTintA: [pRgb[0], pRgb[1], pRgb[2], 0.35],
            orgTintB: [sRgb[0], sRgb[1], sRgb[2], 0.0]
          }
        };
      }
      if (bioLayer === 'evo') {
        return {
          centerWorldM,
          scaleToWorldM: (1.40 * scaleM) / 14.0,
          bioEntities: {
            beadsBuffer: bioSession.getResidentPopulationBuffer(),
            beadCount: bioSession.populationCount,
            linkMode: 0,
            linkCount: 0,
            clipZ: 999.0,
            sphereScale: 1.18,
            orgTintA: [pRgb[0], pRgb[1], pRgb[2], 0.50],
            orgTintB: [sRgb[0], sRgb[1], sRgb[2], 0.33]
          }
        };
      }
      if (bioLayer === 'hh') {
        return {
          centerWorldM: [anchorWorldM[0], Math.max(anchorWorldM[1] - 0.14 * scaleM, 0.14 * scaleM), anchorWorldM[2]],
          scaleToWorldM: (1.55 * scaleM) / 13.0,
          spatialField: {
            fieldBuffer: bioSession.getResidentFieldBuffer(),
            fieldMode: 3,
            fieldW: bioSession.width || 128,
            fieldH: bioSession.height || 128,
            orgTintA: [pRgb[0], pRgb[1], pRgb[2], 0.55],
            orgTintB: [sRgb[0], sRgb[1], sRgb[2], 0.0]
          }
        };
      }
      return {
        centerWorldM: [anchorWorldM[0], Math.max(anchorWorldM[1] - 0.14 * scaleM, 0.14 * scaleM), anchorWorldM[2]],
        scaleToWorldM: (1.55 * scaleM) / 16.0,
        spatialField: {
          fieldBuffer: bioSession.getResidentFieldBuffer(),
          fieldMode: 4,
          fieldW: bioSession.width || 128,
          fieldH: bioSession.height || 128,
          orgTintA: [pRgb[0], pRgb[1], pRgb[2], 0.72],
          orgTintB: [sRgb[0], sRgb[1], sRgb[2], 0.0]
        },
        bioEntities: {
          beadsBuffer: bioSession.getResidentAgentsBuffer(),
          beadCount: bioSession.agentCount,
          linkMode: 0,
          linkCount: 0,
          clipZ: 999.0,
          sphereScale: 0.95,
          orgTintA: [pRgb[0], pRgb[1], pRgb[2], 0.72],
          orgTintB: [sRgb[0], sRgb[1], sRgb[2], 0.0]
        }
      };
    }

    return null;
  }

  function updateTelemetryAndPlot() {
    if (!active) return;
    const light = isLightTheme();
    const cells = [];

    if (activeDomain === 'materials') {
      const sym = symbolForZ(matZ);
      const nuc = matBundle?.nuclear;
      if (activeModeId === 'nuclear-fission' && fissionCurve) {
        cells.push(['Nuclide', `${sym}-${matA} (Z=${matZ})`]);
        cells.push(['E_B / A', `${(nuc?.bindingPerNucleonMeV ?? 0).toFixed(3)} MeV`]);
        cells.push(['Fissility x', `${(fissionCurve.fissility ?? 0).toFixed(3)}`]);
        cells.push(['Barrier / β₂', `${(fissionCurve.barrierMeV ?? 0).toFixed(2)} MeV · ${fissionBeta2.toFixed(2)}`]);
        const pts = Array.from(fissionCurve.betas || [], (b, i) => [b, fissionCurve.deltaEMeV?.[i] ?? 0]);
        const ys = pts.map((p) => p[1]);
        drawSimple2DPlot(plotCanvasEl, {
          title: `Bohr-Wheeler ΔE(β₂) · ${sym}-${matA}`,
          series: [{ pts, color: light ? '#0c7a57' : '#56f0b8' }],
          xMin: 0, xMax: 1.35, yMin: Math.min(-25, ...ys), yMax: Math.max(10, ...ys) * 1.15,
          vMarker: fissionBeta2, light
        });
      } else if (activeModeId === 'nuclear-tdse') {
        cells.push(['Nuclide', `${sym}-${matA}`]);
        cells.push(['Q_eff', `${(tdseTel?.qEffMeV ?? 0).toFixed(2)} MeV`]);
        cells.push(['P_inside', `${((tdseTel?.pInside ?? 1) * 100).toFixed(1)}%`]);
        cells.push(['P_tunneled', `${((tdseTel?.pTunneled ?? 0) * 100).toFixed(2)}%`]);
        if (tdseTel?.rGridFm) {
          const rArr = tdseTel.rGridFm;
          const vArr = tdseTel.potRawMeV;
          const pArr = tdseTel.prob;
          const maxP = Math.max(1e-6, ...pArr);
          drawSimple2DPlot(plotCanvasEl, {
            title: `Nuclear TDSE V(r) & |ψ|² · ${sym}-${matA}`,
            series: [
              { pts: Array.from(rArr, (r, i) => [r, vArr[i]]), color: '#f59e0b' },
              { pts: Array.from(rArr, (r, i) => [r, (pArr[i] / maxP) * 28]), color: '#38bdf8' }
            ],
            xMin: 0, xMax: rArr[rArr.length - 1] || 30, yMin: -40, yMax: 35, light
          });
        }
      } else if (activeModeId === 'atomic-orbital') {
        const subLbl = ['s', 'p', 'd', 'f', 'g', 'h'][orbL] || String(orbL);
        const totalHa = Number(matBundle?.atomic?.totalEnergyHa);
        cells.push(['Atom / Orbital', `${sym} (Z=${matZ}) · ${orbN}${subLbl} m=${orbM}`]);
        cells.push(['Dirac-KS E_tot', Number.isFinite(totalHa) ? `${totalHa.toFixed(1)} Ha` : (matBundle?.atomic?.configurationString || '—')]);
        cells.push(['GPU Points', `${orbCloud?.pointCount || 0}`]);
        cells.push(['Extent / Nodes', `${(orbCloud?.rExtentBohr ?? 0).toFixed(2)} a₀ · ${orbCloud?.radialNodeCount ?? 0}`]);
        const rG = matVisualData?.atom?.radialGrid?.r;
        const rhoG = matVisualData?.atom?.radialGrid?.rho;
        if (rG && rhoG) {
          const pts = [];
          let yHi = 1e-4;
          for (let i = 0; i < rG.length; i += 2) {
            if (rG[i] > 10) break;
            const y = rG[i] * rG[i] * rhoG[i];
            if (y > yHi) yHi = y;
            pts.push([rG[i], y]);
          }
          drawSimple2DPlot(plotCanvasEl, {
            title: `Dirac-KS Radial 4πr²ρ(r) · ${sym}`,
            series: [{ pts, color: '#38bdf8' }],
            xMin: 0, xMax: 10, yMin: 0, yMax: yHi * 1.15, light
          });
        }
      } else if (activeModeId === 'crystal-md') {
        cells.push(['Crystal', `${sym} · ${mdSession?.atomCount || 0} atoms`]);
        cells.push(['T_inst / T_m', `${Math.round(mdTel?.temperatureK ?? mdTargetTempK)} K / ${Math.round(matBundle?.thermodynamic?.meltingPointK ?? 600)} K`]);
        cells.push(['Pressure', `${(mdTel?.pressureGPa ?? 0).toFixed(2)} GPa`]);
        cells.push(['MSD', `${(mdTel?.msdA2 ?? 0).toFixed(3)} Å²`]);
        drawSimple2DPlot(plotCanvasEl, {
          title: `WebGPU MD Temperature T(t) · ${sym}`,
          series: [{ pts: plotHistoryA.map((v, i) => [i, v]), color: '#f59e0b' }],
          xMin: 0, xMax: Math.max(10, plotHistoryA.length), yMin: 0, yMax: Math.max(400, ...plotHistoryA) * 1.15, light
        });
      } else if (activeModeId === 'spin-llg') {
        cells.push(['Phase', `${spinSession?.params?.magneticPhase || 'paramagnetic'}`]);
        cells.push(['M_z / |M|', `${(spinTel?.mz ?? 0).toFixed(3)} / ${(spinTel?.mMag ?? 0).toFixed(3)}`]);
        cells.push(['T / B_z', `${Math.round(spinTempK)} K · ${spinFieldB.toFixed(2)} T`]);
        cells.push(['Spins', `${spinSession?.spinCount || 216} (3D sLLG)`]);
        drawSimple2DPlot(plotCanvasEl, {
          title: `3D sLLG Magnetization M_z(t) · ${sym}`,
          series: [{ pts: plotHistoryA.map((v, i) => [i, v]), color: '#38bdf8' }],
          xMin: 0, xMax: Math.max(10, plotHistoryA.length), yMin: -1.1, yMax: 1.1, light
        });
      }
    } else if (activeDomain === 'organic') {
      if (orgMdSession && orgGraph) {
        const t = orgMdSession.getTelemetry();
        cells.push(['Molecule', `${orgGraph.formula} (${orgGraph.atomCount} atoms)`]);
        cells.push(['HOMO–LUMO', orgPiRes?.piAtomCount ? `${orgPiRes.homoLumoGapEv.toFixed(2)} eV` : `${Math.round(t?.instTempK || orgTempK)} K`]);
        cells.push(['QEq Dipole', `${(orgQeq?.dipoleDebye ?? 0).toFixed(2)} D · Q=${(orgAcidBase?.netChargeAtPh ?? 0).toFixed(2)}`]);
        cells.push(['Bonds / H-B', `${t?.activeBondCount || 0} cov · ${t?.hBondCount || 0} H-b`]);
        const titrPts = Array.from({ length: 29 }, (_, i) => {
          const ph = i * 0.5;
          return [ph, evaluateAcidBaseEquilibrium(orgGraph, ph, orgDielectricEr).netChargeAtPh];
        });
        drawSimple2DPlot(plotCanvasEl, {
          title: `QEq Titration Q(pH) · ${orgGraph.formula}`,
          series: [{ pts: titrPts, color: '#38bdf8' }],
          xMin: 0, xMax: 14, yMin: -2.2, yMax: 2.2, vMarker: orgPh, light
        });
      } else if (orgRdSession) {
        const t = orgRdSession.getTelemetry();
        cells.push(['Mode', activeModeId]);
        cells.push(['Chiral Purity', `${((t?.localChiralPurity ?? 0) * 100).toFixed(1)}%`]);
        cells.push(['Global ee', `${((t?.globalEnantiomericExcess ?? 0) * 100).toFixed(1)}%`]);
        cells.push(['k_inhib / Feed', `${orgKInhib.toFixed(2)} · ${orgFeedRate.toFixed(2)}`]);
        drawSimple2DPlot(plotCanvasEl, {
          title: '128² Autocatalytic Purity & ee(t)',
          series: [
            { pts: plotHistoryA.map((v, i) => [i, v]), color: '#38bdf8' },
            { pts: plotHistoryB.map((v, i) => [i, Math.abs(v)]), color: '#f472b6' }
          ],
          xMin: 0, xMax: Math.max(10, plotHistoryA.length), yMin: 0, yMax: 1.05, light
        });
      }
    } else if (activeDomain === 'life' && bioSession) {
      const t = bioSession.getTelemetry?.() || {};
      cells.push(['Organism', `${bioSpecimen?.speciesName || 'Specimen'}`]);
      cells.push(['World', `${bioProfile?.worldName || 'Earth'} (${bioProfile?.solventFormula || 'H2O'})`]);
      if (bioLayer === 'vivarium') {
        cells.push(['Metabolism', `${(t.kleiberWatts ?? 0).toFixed(2)} W · ${Math.round(t.chamberTempK ?? 288)} K`]);
        cells.push(['Arousal', `${((t.arousal ?? 0) * 100).toFixed(0)}% · ${bioSpecimen?.morphClass || ''}`]);
      } else if (bioLayer === 'membrane') {
        cells.push(['Tail Coord', `${(t.meanTailCoordination ?? 0).toFixed(2)} nbrs`]);
        cells.push(['Head Order', `${(t.radialHeadOrder ?? 0).toFixed(3)}`]);
      } else if (bioLayer === 'fold') {
        cells.push(['R_g', `${(t.radiusOfGyrationA ?? 0).toFixed(2)} Å`]);
        cells.push(['k_cat / k_0', `${(t.catalyticRateBoost ?? 1).toFixed(1)}×`]);
      } else if (bioLayer === 'evo') {
        cells.push(['Mean Fitness', `${(t.meanFitness ?? 0).toFixed(3)}`]);
        cells.push(['Mutation μ', `${bioEvoMu.toFixed(3)} (μ_c≈0.112)`]);
      } else if (bioLayer === 'hh') {
        cells.push(['Peak V_m', `${(t.peakVoltageMv ?? -65).toFixed(1)} mV`]);
        cells.push(['ATP Rate', `${(t.atpSynthaseRate ?? 0).toFixed(2)}`]);
      } else if (bioLayer === 'morph') {
        cells.push(['Contrast', `${(t.patternContrast ?? 0).toFixed(3)}`]);
        cells.push(['Agents', `${bioSession.agentCount || 2048} cells`]);
      } else {
        cells.push(['Atoms', `${bioSession.atomCount || 0}`]);
        cells.push(['Bonds', `${t.activeBondCount || 0} cov`]);
      }
      const ys = plotHistoryA.length ? plotHistoryA : [0, 1];
      drawSimple2DPlot(plotCanvasEl, {
        title: `Live Bio Trajectory (${bioLayer})`,
        series: [{ pts: plotHistoryA.map((v, i) => [i, v]), color: light ? '#0c7a57' : '#34d399' }],
        xMin: 0, xMax: Math.max(10, plotHistoryA.length),
        yMin: Math.min(0, ...ys), yMax: Math.max(1, ...ys) * 1.15, light
      });
    }

    if (telBoxEl) {
      telBoxEl.replaceChildren();
      for (const [k, v] of cells) {
        const box = domEl('div', { className: 'tel-box' });
        box.appendChild(domEl('span', { className: 'tel-k' }, k));
        box.appendChild(domEl('span', { className: 'tel-v' }, v));
        telBoxEl.appendChild(box);
      }
    }
  }

  function addSliderControl(parent, { label, min, max, step, value, formatVal = (v) => String(v), onInput }) {
    const row = domEl('div', { className: 'field-row' });
    const head = domEl('div', { className: 'dt-header' });
    head.appendChild(domEl('label', {}, label));
    const badge = domEl('span', { className: 'badge' }, formatVal(value));
    head.appendChild(badge);
    const inp = domEl('input', { type: 'range', min, max, step, value });
    inp.addEventListener('input', () => {
      const v = Number(inp.value);
      badge.textContent = formatVal(v);
      onInput(v);
    }, { signal });
    row.appendChild(head);
    row.appendChild(inp);
    parent.appendChild(row);
    return { inp, badge };
  }

  function renderDockUi() {
    if (!dockMountEl) return;
    dockMountEl.replaceChildren();

    // Domain switcher row (3-column CSS grid for 5 buttons: Materials, Organic, Bio Lab, Nuclear, Off)
    const domRow = domEl('div', { className: 'ws-slab-dom-row' });
    for (const dom of WORKSHOP_SCALE_LAB_DOMAINS) {
      const isAct = active && activeDomain === dom.id;
      const b = domEl('button', {
        className: `btn${isAct ? ' active' : ''}`,
        type: 'button',
        'data-slab-domain': dom.id,
        title: dom.title
      }, `${dom.icon} ${dom.label}`);
      b.addEventListener('click', () => {
        const rec = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart());
        const recForDom = rec.chips.find((c) => c.domain === dom.id);
        void activate(dom.id, recForDom?.modeId || dom.modes[0].id, { snapScale: !recForDom && dom.id !== 'nuclear', syncPart: true });
      }, { signal });
      domRow.appendChild(b);
    }
    const offBtn = domEl('button', {
      className: `btn${!active ? ' active' : ''}`,
      type: 'button',
      'data-slab-domain': 'off',
      title: 'Hide in-volume Scale Lab overlay and view standard Workshop CAD/Multiphysics only'
    }, '✕ Off');
    offBtn.addEventListener('click', () => deactivate(), { signal });
    domRow.appendChild(offBtn);
    dockMountEl.appendChild(domRow);

    if (!active) {
      nuclearDockBodyEl = null;
      const rec = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart());
      dockMountEl.appendChild(domEl('div', { className: 'note-muted' },
        `Pick Materials, Organic, Bio Lab, or Nuclear above — or click a scale-matched chip in the Scale Atlas — to run ULG's full GPU engines directly inside this same 3D Workshop viewport (${rec.scaleLabel}).`));
      return;
    }

    if (activeDomain === 'nuclear') {
      nuclearDockBodyEl = domEl('div', { className: 'part-form', id: 'ws-nuc-dock-body' });
      dockMountEl.appendChild(nuclearDockBodyEl);
      if (nuclearLab?.isActive?.()) {
        nuclearLab.renderDockInto(nuclearDockBodyEl);
      } else {
        nuclearDockBodyEl.appendChild(domEl('div', { className: 'note-muted' }, 'Initializing Nuclear Infrastructure WebGPU facility…'));
      }
      return;
    }
    nuclearDockBodyEl = null;

    const domSpec = DOMAIN_BY_ID.get(activeDomain);
    const modeWrap = domEl('div', { className: 'field-row' });
    modeWrap.appendChild(domEl('label', {}, `${domSpec.icon} ${domSpec.label} Simulation Mode`));
    modeSelectEl = domEl('select', { id: 'sel-ws-scale-lab-mode', 'aria-label': 'In-Volume Scale Lab Mode' });
    for (const m of domSpec.modes) {
      const opt = domEl('option', { value: m.id }, m.label);
      if (m.id === activeModeId) opt.selected = true;
      modeSelectEl.appendChild(opt);
    }
    modeSelectEl.addEventListener('change', () => {
      void activate(activeDomain, modeSelectEl.value, { snapScale: true, syncPart: false });
    }, { signal });
    modeWrap.appendChild(modeSelectEl);
    dockMountEl.appendChild(modeWrap);

    // Play/Pause + Sync Part / Reset row
    const actRow = domEl('div', { className: 'grid-3' });
    const playBtn = domEl('button', { className: 'btn primary', type: 'button' }, playing ? '⏸ Pause' : '▶ Play');
    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
    }, { signal });
    const resetBtn = domEl('button', { className: 'btn', type: 'button' }, '↺ Reset');
    resetBtn.addEventListener('click', () => { void activate(activeDomain, activeModeId, { snapScale: false, syncPart: false }); }, { signal });
    const syncBtn = domEl('button', { className: 'btn cyan', type: 'button', title: 'Sync Z/A from selected Workshop part' }, '⟳ Part');
    syncBtn.addEventListener('click', () => {
      const ctx = extractPartElementContext(getSelectedPart());
      matZ = ctx.Z; matA = ctx.A;
      void activate(activeDomain, activeModeId, { snapScale: false, syncPart: true });
      showToast(`Synced ${ctx.label} into in-volume ${domSpec.label} lab`, 1600);
    }, { signal });
    actRow.appendChild(playBtn);
    actRow.appendChild(resetBtn);
    actRow.appendChild(syncBtn);
    dockMountEl.appendChild(actRow);

    controlsWrapEl = domEl('div', { className: 'part-form' });
    if (activeDomain === 'materials') {
      addSliderControl(controlsWrapEl, {
        label: 'Element Z (1..118)', min: 1, max: 118, step: 1, value: matZ,
        formatVal: (v) => `Z=${Math.round(v)} (${symbolForZ(Math.round(v))})`,
        onInput: (v) => {
          matZ = Math.round(v);
          matA = mostStableMassNumberForZ(matZ);
          void activate('materials', activeModeId, { snapScale: false, syncPart: false });
        }
      });
      if (activeModeId === 'nuclear-fission') {
        addSliderControl(controlsWrapEl, {
          label: 'Quadrupole Deformation β₂', min: 0, max: 1.32, step: 0.02, value: fissionBeta2,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { fissionBeta2 = v; playing = false; rebuildFissionVolume(); updateTelemetryAndPlot(); }
        });
      } else if (activeModeId === 'atomic-orbital') {
        addSliderControl(controlsWrapEl, {
          label: 'Principal Quantum n', min: 1, max: 6, step: 1, value: orbN,
          formatVal: (v) => `n=${Math.round(v)}`,
          onInput: (v) => { orbN = Math.round(v); orbL = Math.min(orbL, orbN - 1); orbM = Math.max(-orbL, Math.min(orbL, orbM)); rebuildAtomicOrbitalCloud(); renderDockUi(); updateTelemetryAndPlot(); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Angular Momentum l', min: 0, max: Math.max(0, orbN - 1), step: 1, value: orbL,
          formatVal: (v) => `l=${Math.round(v)} (${['s', 'p', 'd', 'f', 'g', 'h'][Math.round(v)] || ''})`,
          onInput: (v) => { orbL = Math.round(v); orbM = Math.max(-orbL, Math.min(orbL, orbM)); rebuildAtomicOrbitalCloud(); renderDockUi(); updateTelemetryAndPlot(); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Magnetic Quantum m', min: -orbL, max: orbL, step: 1, value: orbM,
          formatVal: (v) => `m=${Math.round(v)}`,
          onInput: (v) => { orbM = Math.round(v); rebuildAtomicOrbitalCloud(); updateTelemetryAndPlot(); }
        });
        const orbBtns = domEl('div', { className: 'grid-2' });
        const colBtn = domEl('button', { className: `btn${orbColorMode === 1 ? ' active' : ''}`, type: 'button' }, orbColorMode === 1 ? '±ψ Phase' : 'Radial Shells');
        colBtn.addEventListener('click', () => { orbColorMode ^= 1; rebuildAtomicOrbitalCloud(); renderDockUi(); }, { signal });
        const relBtn = domEl('button', { className: `btn${orbRelativistic ? ' active' : ''}`, type: 'button' }, orbRelativistic ? 'Dirac Rel: ON' : 'Dirac Rel: OFF');
        relBtn.addEventListener('click', () => { orbRelativistic = !orbRelativistic; rebuildAtomicOrbitalCloud(); renderDockUi(); }, { signal });
        orbBtns.appendChild(colBtn); orbBtns.appendChild(relBtn);
        controlsWrapEl.appendChild(orbBtns);
      } else if (activeModeId === 'crystal-md') {
        addSliderControl(controlsWrapEl, {
          label: 'MD Temperature T', min: 20, max: 4000, step: 20, value: mdTargetTempK,
          formatVal: (v) => `${Math.round(v)} K`,
          onInput: (v) => { mdTargetTempK = Math.round(v); }
        });
        const mdRow = domEl('div', { className: 'grid-2' });
        const cmBtn = domEl('button', { className: `btn${mdColorMode === 1 ? ' active' : ''}`, type: 'button' }, mdColorMode === 1 ? 'Color: Thermal' : 'Color: PBR');
        cmBtn.addEventListener('click', () => { mdColorMode ^= 1; renderDockUi(); }, { signal });
        const stBtn = domEl('button', { className: 'btn', type: 'button' }, 'Apply 4% Strain');
        stBtn.addEventListener('click', () => {
          mdSession?.setExperimentMode?.(MD_EXPERIMENT_MODES.STRAIN);
          mdSession?.applyStrain?.({ strainX: 0.04, shearXY: 0.0 });
          mdModeKey = 'strain';
        }, { signal });
        mdRow.appendChild(cmBtn); mdRow.appendChild(stBtn);
        controlsWrapEl.appendChild(mdRow);
      } else if (activeModeId === 'spin-llg') {
        addSliderControl(controlsWrapEl, {
          label: 'Spin Temp T', min: 10, max: 1800, step: 10, value: spinTempK,
          formatVal: (v) => `${Math.round(v)} K`,
          onInput: (v) => { spinTempK = Math.round(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'External Field B_z', min: -5, max: 5, step: 0.1, value: spinFieldB,
          formatVal: (v) => `${v.toFixed(1)} T`,
          onInput: (v) => { spinFieldB = v; }
        });
        const swBtn = domEl('button', { className: `btn${spinSweep ? ' active' : ''}`, type: 'button' }, spinSweep ? 'Hysteresis Sweep: ON' : 'Hysteresis Sweep: OFF');
        swBtn.addEventListener('click', () => { spinSweep = !spinSweep; renderDockUi(); }, { signal });
        controlsWrapEl.appendChild(swBtn);
      }
    } else if (activeDomain === 'organic') {
      if (!ORGANIC_SPATIAL_MODES.has(activeModeId)) {
        addSliderControl(controlsWrapEl, {
          label: 'Temperature T', min: 40, max: 1000, step: 10, value: orgTempK,
          formatVal: (v) => `${Math.round(v)} K`,
          onInput: (v) => { orgTempK = v; orgMdSession?.setTemperatureK?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Solvent Dielectric ε_r', min: 1, max: 80, step: 0.5, value: orgDielectricEr,
          formatVal: (v) => v.toFixed(1),
          onInput: (v) => {
            orgDielectricEr = v;
            orgMdSession?.setDielectricEr?.(v);
            if (orgGraph) {
              orgQeq = solveQeqCharges(orgGraph, { dielectricEr: orgDielectricEr });
              orgAcidBase = evaluateAcidBaseEquilibrium(orgGraph, orgPh, orgDielectricEr);
            }
            updateTelemetryAndPlot();
          }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Solution pH', min: 0, max: 14, step: 0.2, value: orgPh,
          formatVal: (v) => v.toFixed(1),
          onInput: (v) => {
            orgPh = v;
            if (orgGraph) orgAcidBase = evaluateAcidBaseEquilibrium(orgGraph, orgPh, orgDielectricEr);
            updateTelemetryAndPlot();
          }
        });
        if (activeModeId === 'sulflower-bearing') {
          addSliderControl(controlsWrapEl, {
            label: 'Bearing Torque τ', min: 0, max: 1.5, step: 0.05, value: orgTorque,
            formatVal: (v) => v.toFixed(2),
            onInput: (v) => { orgTorque = v; orgMdSession?.setReactionProgress?.(v); }
          });
        }
        if (activeModeId === 'sn2-walden' || activeModeId === 'diels-alder') {
          addSliderControl(controlsWrapEl, {
            label: 'Reaction Drive ξ', min: 0, max: 1, step: 0.02, value: orgXi,
            formatVal: (v) => v.toFixed(2),
            onInput: (v) => { orgXi = v; orgAutoXi = false; orgMdSession?.setReactionProgress?.(v); }
          });
        }
        const orgBtns = domEl('div', { className: 'grid-3' });
        const piBtn = domEl('button', { className: `btn${orgShowPi ? ' active' : ''}`, type: 'button' }, 'π-MO');
        piBtn.addEventListener('click', () => { orgShowPi = !orgShowPi; renderDockUi(); }, { signal });
        const espBtn = domEl('button', { className: `btn${orgEsp ? ' active' : ''}`, type: 'button' }, 'ESP QEq');
        espBtn.addEventListener('click', () => { orgEsp = !orgEsp; renderDockUi(); }, { signal });
        const mirBtn = domEl('button', { className: 'btn', type: 'button' }, '🪞 R↔S');
        mirBtn.addEventListener('click', () => {
          if (orgGraph) void activate('organic', activeModeId, { snapScale: false, syncPart: false, customGraph: mirrorOrganicMolecularGraph(orgGraph) });
        }, { signal });
        orgBtns.appendChild(piBtn); orgBtns.appendChild(espBtn); orgBtns.appendChild(mirBtn);
        controlsWrapEl.appendChild(orgBtns);

        const repRow = domEl('div', { className: 'grid-3' });
        ['Ball&Stick', 'CPK vdW', 'Licorice'].forEach((lbl, idx) => {
          const rb = domEl('button', { className: `btn${orgRepStyle === idx ? ' active' : ''}`, type: 'button' }, lbl);
          rb.addEventListener('click', () => { orgRepStyle = idx; renderDockUi(); }, { signal });
          repRow.appendChild(rb);
        });
        controlsWrapEl.appendChild(repRow);
      } else {
        addSliderControl(controlsWrapEl, {
          label: 'Chiral Antagonism k_inhib', min: 0, max: 3.0, step: 0.05, value: orgKInhib,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { orgKInhib = v; orgRdSession?.setKInhib?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Feedstock Flux', min: 0, max: 0.45, step: 0.01, value: orgFeedRate,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { orgFeedRate = v; orgRdSession?.setFeedRate?.(v); }
        });
      }
    } else if (activeDomain === 'life') {
      // Planet / Xenobiology World selector
      const xRow = domEl('div', { className: 'field-row' });
      xRow.appendChild(domEl('label', {}, 'Xenobiology World Profile'));
      const xSel = domEl('select', { 'aria-label': 'Xenobiology World Preset' });
      XENOBIOLOGY_PLANET_PRESETS.forEach((p, idx) => {
        const o = domEl('option', { value: String(idx) }, p.label || p.worldName || p.id || `World ${idx + 1}`);
        if (idx === bioPresetIdx) o.selected = true;
        xSel.appendChild(o);
      });
      xSel.addEventListener('change', () => {
        bioPresetIdx = Math.max(0, Math.min(XENOBIOLOGY_PLANET_PRESETS.length - 1, Number(xSel.value) || 0));
        bioProfile = deriveXenobiologyProfile(XENOBIOLOGY_PLANET_PRESETS[bioPresetIdx]);
        bioSpecimen = (bioProfile.species || []).find((s) => s.kingdom === 'fauna') || bioProfile.species?.[0] || null;
        void activate('life', activeModeId, { snapScale: false, syncPart: false });
      }, { signal });
      xRow.appendChild(xSel);
      controlsWrapEl.appendChild(xRow);

      if (bioLayer === 'vivarium') {
        const toolRow = domEl('div', { className: 'grid-4' });
        for (const [tid, tlbl] of [['probe', '👉 Probe'], ['heat', '🔥 Heat'], ['cool', '❄️ Cool'], ['stim', '⚡ Stim']]) {
          const tb = domEl('button', { className: 'btn', type: 'button' }, tlbl);
          tb.addEventListener('click', () => {
            if (!bioSession) return;
            const pos = [...(bioSession.state?.pos || [0, 0, 0])];
            bioSession.applyInteraction(tid, { id: 'head', center: pos, point: pos }, pos);
            uploadVivariumMesh();
            updateTelemetryAndPlot();
          }, { signal });
          toolRow.appendChild(tb);
        }
        controlsWrapEl.appendChild(toolRow);
      } else if (bioLayer === 'membrane') {
        addSliderControl(controlsWrapEl, {
          label: 'Hydrophobic ε_hp', min: 0, max: 3.0, step: 0.05, value: bioMemEps,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { bioMemEps = v; bioSession?.setHydrophobicCoupling?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: '3D Cutaway clipZ', min: -5.5, max: 8.0, step: 0.25, value: bioMemClipZ,
          formatVal: (v) => (v >= 7.8 ? 'Full' : `${v.toFixed(1)} Å`),
          onInput: (v) => { bioMemClipZ = v; }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Temperature T', min: 75, max: 750, step: 10, value: bioMemTempK,
          formatVal: (v) => `${Math.round(v)} K`,
          onInput: (v) => { bioMemTempK = v; bioSession?.setTemperatureK?.(v); }
        });
      } else if (bioLayer === 'fold') {
        addSliderControl(controlsWrapEl, {
          label: 'Folding Temp T', min: 100, max: 850, step: 10, value: bioFoldTempK,
          formatVal: (v) => `${Math.round(v)} K`,
          onInput: (v) => { bioFoldTempK = v; bioSession?.setTemperatureK?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Hydrophobic ε_hp', min: 0, max: 3.0, step: 0.05, value: bioFoldEps,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { bioFoldEps = v; bioSession?.setHydrophobicCoupling?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'H-Bond ε_hb', min: 0, max: 3.0, step: 0.05, value: bioFoldHb,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { bioFoldHb = v; bioSession?.setHBondStrength?.(v); }
        });
      } else if (bioLayer === 'evo') {
        addSliderControl(controlsWrapEl, {
          label: 'Mutation Rate μ', min: 0, max: 0.45, step: 0.005, value: bioEvoMu,
          formatVal: (v) => v.toFixed(3),
          onInput: (v) => { bioEvoMu = v; bioSession?.setMutationRateMu?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Selection β', min: 0, max: 10, step: 0.2, value: bioEvoBeta,
          formatVal: (v) => v.toFixed(1),
          onInput: (v) => { bioEvoBeta = v; bioSession?.setSelectionBeta?.(v); }
        });
      } else if (bioLayer === 'hh') {
        addSliderControl(controlsWrapEl, {
          label: 'Na⁺ Conductance g_Na', min: 0, max: 200, step: 5, value: bioHhGNa,
          formatVal: (v) => `${Math.round(v)} mS`,
          onInput: (v) => { bioHhGNa = v; bioSession?.setGNa?.(v); }
        });
        const hhRow = domEl('div', { className: 'grid-2' });
        const stimB = domEl('button', { className: 'btn primary', type: 'button' }, '⚡ Stimulate');
        stimB.addEventListener('click', () => bioSession?.triggerStimulus?.(), { signal });
        const ttxB = domEl('button', { className: 'btn danger', type: 'button' }, 'TTX Block (g_Na=0)');
        ttxB.addEventListener('click', () => { bioHhGNa = 0; bioSession?.setGNa?.(0); renderDockUi(); }, { signal });
        hhRow.appendChild(stimB); hhRow.appendChild(ttxB);
        controlsWrapEl.appendChild(hhRow);
      } else if (bioLayer === 'morph') {
        addSliderControl(controlsWrapEl, {
          label: 'Active Speed v₀', min: 0, max: 2.5, step: 0.05, value: bioMorphV0,
          formatVal: (v) => v.toFixed(2),
          onInput: (v) => { bioMorphV0 = v; bioSession?.setV0Propel?.(v); }
        });
        addSliderControl(controlsWrapEl, {
          label: 'Chemotaxis Gain', min: 0, max: 4.0, step: 0.1, value: bioMorphChemo,
          formatVal: (v) => v.toFixed(1),
          onInput: (v) => { bioMorphChemo = v; bioSession?.setChemoGain?.(v); }
        });
      }
    }
    dockMountEl.appendChild(controlsWrapEl);

    telBoxEl = domEl('div', { className: 'tel-grid' });
    dockMountEl.appendChild(telBoxEl);

    plotCanvasEl = domEl('canvas', { className: 'ws-scale-lab-plot', width: 280, height: 112 });
    dockMountEl.appendChild(plotCanvasEl);
  }

  function renderScaleChips() {
    const rec = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart());
    if (headerBtnEl) {
      headerBtnEl.classList.toggle('active', active);
      headerBtnEl.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    if (scaleStripEl) {
      scaleStripEl.replaceChildren();
      const hdr = domEl('div', { className: 'ws-scale-lab-hdr' });
      hdr.appendChild(domEl('span', { className: 'ws-scale-lab-title' }, `In-Volume Labs · ${rec.regimeLabel}`));
      statusBadgeEl = domEl('span', { className: 'badge' }, active ? `${activeDomain}` : '3D Bench');
      hdr.appendChild(statusBadgeEl);
      scaleStripEl.appendChild(hdr);
      const chipRow = domEl('div', { className: 'ws-scale-lab-chips' });
      for (const ch of rec.chips) {
        const isAct = active && activeDomain === ch.domain && activeModeId === ch.modeId;
        const btn = domEl('button', {
          className: `btn ws-scale-lab-chip${ch.primary ? ' cyan' : ''}${isAct ? ' active' : ''}`,
          type: 'button',
          'data-slab-domain': ch.domain,
          'data-slab-mode': ch.modeId
        }, ch.label);
        btn.addEventListener('click', () => {
          void activate(ch.domain, ch.modeId, { snapScale: !rec.autoActivate, syncPart: true, focusDock: true });
        }, { signal });
        chipRow.appendChild(btn);
      }
      if (active) {
        const offB = domEl('button', { className: 'btn ws-scale-lab-chip', type: 'button', 'data-slab-off': '1' }, '✕ Clear');
        offB.addEventListener('click', () => deactivate(), { signal });
        chipRow.appendChild(offB);
      }
      scaleStripEl.appendChild(chipRow);
    }

    if (viewportBarEl) {
      viewportBarEl.replaceChildren();
      const showBar = active || (autoByScale && rec.autoActivate);
      viewportBarEl.classList.toggle('hidden', !showBar);
      if (showBar) {
        viewportBarEl.appendChild(domEl('span', { className: 'ws-vlab-label' }, `${rec.scaleLabel} In-Volume:`));
        for (const ch of rec.chips.slice(0, 4)) {
          const isAct = active && activeDomain === ch.domain && activeModeId === ch.modeId;
          const btn = domEl('button', {
            className: `btn ws-vlab-btn${isAct ? ' primary active' : (ch.primary ? ' cyan' : '')}`,
            type: 'button',
            'data-slab-domain': ch.domain,
            'data-slab-mode': ch.modeId
          }, ch.label);
          btn.addEventListener('click', () => {
            void activate(ch.domain, ch.modeId, { snapScale: false, syncPart: true, focusDock: true });
          }, { signal });
          viewportBarEl.appendChild(btn);
        }
        if (active) {
          const offB = domEl('button', { className: 'btn ws-vlab-btn', type: 'button', 'data-slab-off': '1', title: 'Clear in-volume scale overlay' }, '✕');
          offB.addEventListener('click', () => deactivate(), { signal });
          viewportBarEl.appendChild(offB);
        }
      }
    }
  }

  function handleScaleOrPartChanged({ allowAutoActivate = true } = {}) {
    if (disposed || suppressAutoSnap) return;
    const rec = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart());
    renderScaleChips();
    if (!allowAutoActivate || !autoByScale) return;
    if (rec.regimeId === lastAutoRegimeId) return;
    lastAutoRegimeId = rec.regimeId;
    if (rec.autoActivate && rec.primary) {
      void activate(rec.primary.domain, rec.primary.modeId, { snapScale: false, syncPart: true, focusDock: true });
    } else if (!rec.autoActivate && active) {
      deactivate({ silent: true });
    }
  }

  function setAutoByScale(enabled) {
    autoByScale = Boolean(enabled);
    if (autoCheckboxEl) autoCheckboxEl.checked = autoByScale;
    lastAutoRegimeId = null;
    if (autoByScale) handleScaleOrPartChanged({ allowAutoActivate: true });
    return autoByScale;
  }

  function setParam(key, val) {
    if (key === 'Z') { matZ = Math.max(1, Math.min(118, Math.round(Number(val) || 26))); matA = mostStableMassNumberForZ(matZ); void activate('materials', activeModeId || 'atomic-orbital', { snapScale: false, syncPart: false }); }
    else if (key === 'beta2') { fissionBeta2 = Math.max(0, Math.min(1.35, Number(val) || 0)); rebuildFissionVolume(); }
    else if (key === 'n') { orbN = Math.max(1, Math.min(6, Math.round(Number(val) || 3))); rebuildAtomicOrbitalCloud(); }
    else if (key === 'l') { orbL = Math.max(0, Math.min(orbN - 1, Math.round(Number(val) || 0))); rebuildAtomicOrbitalCloud(); }
    else if (key === 'm') { orbM = Math.max(-orbL, Math.min(orbL, Math.round(Number(val) || 0))); rebuildAtomicOrbitalCloud(); }
    else if (key === 'mdTempK') { mdTargetTempK = Math.max(20, Number(val) || 300); }
    else if (key === 'spinFieldB') { spinFieldB = Number(val) || 0; }
    else if (key === 'orgTempK') { orgTempK = Number(val) || 300; orgMdSession?.setTemperatureK?.(orgTempK); }
    else if (key === 'orgEsp') { orgEsp = Boolean(val); }
    else if (key === 'bioMemClipZ') { bioMemClipZ = Number(val) || 8.0; }
    else if (key === 'bioMemEps') { bioMemEps = Number(val) || 1.85; bioSession?.setHydrophobicCoupling?.(bioMemEps); }
    updateTelemetryAndPlot();
    return getState();
  }

  function getState() {
    const rec = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart());
    return {
      active,
      ready: active && !initializing && (activeDomain === 'nuclear' ? Boolean(nuclearLab?.getState?.()?.hasSession) : Boolean(getRenderScene())),
      domain: activeDomain,
      modeId: activeModeId,
      playing,
      autoByScale,
      regimeId: rec.regimeId,
      scaleM: getScaleM(),
      hasRenderScene: activeDomain === 'nuclear' ? Boolean(nuclearLab?.getState?.()?.hasSession) : Boolean(getRenderScene()),
      nuclear: activeDomain === 'nuclear' ? (nuclearLab?.getState?.() || null) : null,
      materials: activeDomain === 'materials' ? {
        Z: matZ, A: matA, orbN, orbL, orbM, fissionBeta2,
        mdAtomCount: mdSession?.atomCount || 0,
        spinCount: spinSession?.spinCount || 0,
        orbPointCount: orbCloud?.pointCount || 0
      } : null,
      organic: activeDomain === 'organic' ? {
        formula: orgGraph?.formula || null,
        atomCount: orgMdSession?.atomCount || 0,
        isSpatial: ORGANIC_SPATIAL_MODES.has(activeModeId),
        esp: orgEsp,
        showPi: orgShowPi
      } : null,
      life: activeDomain === 'life' ? {
        layer: bioLayer,
        species: bioSpecimen?.speciesName || null,
        world: bioProfile?.worldName || null,
        vivSolidVerts: bioVivSolidCount,
        beadCount: bioSession?.beadCount || bioSession?.residueCount || bioSession?.populationCount || bioSession?.agentCount || 0
      } : null
    };
  }

  if (autoCheckboxEl) {
    autoCheckboxEl.checked = autoByScale;
    autoCheckboxEl.addEventListener('change', () => setAutoByScale(Boolean(autoCheckboxEl.checked)), { signal });
  }
  headerBtnEl?.addEventListener('click', () => {
    if (active) {
      onFocusDockTab?.();
    } else {
      const rec = resolveWorkshopScaleLabRecommendation(getScaleM(), getSelectedPart());
      const target = rec.primary || { domain: 'materials', modeId: 'atomic-orbital' };
      void activate(target.domain, target.modeId, { snapScale: !rec.autoActivate, syncPart: true, focusDock: true });
    }
  }, { signal });

  renderDockUi();
  renderScaleChips();

  return {
    activate,
    deactivate,
    isActive: () => active,
    isNuclearActive: () => Boolean(active && activeDomain === 'nuclear' && nuclearLab?.isActive?.()),
    getNuclearCameraPose: () => (nuclearLab ? nuclearLab.getCameraPose() : null),
    renderNuclearFrame: (opts) => (active && activeDomain === 'nuclear' && nuclearLab ? nuclearLab.renderFrame(opts) : false),
    triggerNuclearAction: (action) => (nuclearLab ? nuclearLab.triggerAction(action) : null),
    stepFrame,
    stepNow: async (dtSec = 1 / 60) => {
      if (active && activeDomain === 'nuclear' && nuclearLab) {
        await nuclearLab.stepNow(2);
        return getState();
      }
      const prevPlay = playing;
      playing = true;
      try { await stepFrame(dtSec); } finally { playing = prevPlay; }
      return getState();
    },
    recenterToCamera: () => {
      anchorScaleM = Math.max(1e-16, Number(getScaleM()) || anchorScaleM);
      const camT = typeof getCameraTarget === 'function' ? getCameraTarget() : null;
      if (Array.isArray(camT) && camT.length >= 3 && camT.every(Number.isFinite)) {
        anchorWorldM = [camT[0], camT[1], camT[2]];
      }
    },
    getRenderScene,
    getState,
    setParam,
    setAutoByScale,
    refreshForScaleAndPart: handleScaleOrPartChanged,
    syncTheme: () => {
      if (!active) return;
      if (activeDomain === 'nuclear') nuclearLab?.syncTheme?.();
      else updateTelemetryAndPlot();
    },
    dispose() {
      disposed = true;
      disposeDomainSessions();
      nuclearLab?.dispose?.();
      try { fissionVol?.buffer?.destroy?.(); } catch {}
      try { orbCloud?.pointsBuffer?.destroy?.(); } catch {}
      try { bioVivSolidBuf?.destroy?.(); } catch {}
      try { bioVivGlassBuf?.destroy?.(); } catch {}
      try { bioVivBeadsBuf?.destroy?.(); } catch {}
    }
  };
}

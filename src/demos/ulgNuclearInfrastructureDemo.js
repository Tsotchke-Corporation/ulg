// ULG Nuclear Infrastructure Workstation Controller (`src/demos/ulgNuclearInfrastructureDemo.js`).
//
// Unifies all 5 first-principles WebGPU nuclear & high-energy physics facilities inside one
// cohesive workstation (with dark & Paper Light Theme, mobile responsive drawers, PeerCompute
// capability-aware particle sizing, ExoWebTUI bridge, and shareable URL state):
//   1. Tokamak Fusion Reactor (`tokamak`)
//   2. 3D Helical Stellarator (`stellarator`)
//   3. Circular Particle Accelerator / Collider (`accelerator`)
//   4. Chernobyl-Style RBMK-1000 Fission + Unified IAPWS-97 FVM Steam Cycle (`rbmk`)
//   5. Thorium Molten Salt Reactor — LFTR / MSR (`msr`)

import '../styles/ulgRetroTheme.css';
import { initUlgExoWebTuiBridge } from './ulgExoWebTuiBridge.js';
import {
  TOKAMAK_FUELS,
  TOKAMAK_PARTICLE_STRIDE_FLOATS,
  createTokamakFusionSessionWebGpu,
  evaluateBoschHaleReactivityM3PerS,
  evaluateGradShafranovPsi,
  registerTokamakFusionClosure,
  registerTokamakFusionModule
} from '../runtime/plasma/tokamakFusionGpu.js';
import {
  STELLARATOR_PARTICLE_STRIDE_FLOATS,
  createStellaratorFusionSessionWebGpu,
  evaluateStellaratorPsi3d,
  registerStellaratorFusionClosure,
  registerStellaratorFusionModule
} from '../runtime/plasma/stellaratorFusionGpu.js';
import {
  ACCELERATOR_PARTICLE_STRIDE_FLOATS,
  ACCELERATOR_SPECIES,
  createParticleAcceleratorSessionWebGpu,
  registerParticleAcceleratorClosure,
  registerParticleAcceleratorModule
} from '../runtime/plasma/particleAcceleratorGpu.js';
import {
  createRbmkFissionDynamicsSessionWebGpu,
  registerRbmkFissionClosure,
  registerRbmkFissionModule
} from '../runtime/nuclear/rbmkFissionDynamicsGpu.js';
import {
  FLIBE_BOIL_TEMP_K,
  FLIBE_MELT_TEMP_K,
  createThoriumMsrSessionWebGpu,
  registerThoriumMsrClosure,
  registerThoriumMsrModule
} from '../runtime/nuclear/thoriumMsrGpu.js';
import {
  registerMachineMaterialsClosure,
  registerMachineMaterialsModule
} from '../runtime/nuclear/infrastructureMachineMaterialsGpu.js';
import { getUnifiedMaterialRow } from '../runtime/unified/materialClosureBank.js';
import { createUlgNuclearInfrastructureRenderer } from './ulgNuclearInfrastructureRenderer.js';
import { ClosureRegistry } from '../runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../runtime/simulationModuleRegistry.js';
import {
  normalizeWheelDeltaY,
  requestCompatibleWebGpuDevice
} from '../runtime/shared/webgpuCompat.js';
import {
  probeUlgCapabilities,
  resolveNuclearFidelityConfig,
  runUlgCapabilityBenchmark
} from '../runtime/ulgPeerComputeCapabilities.js';

export const NUCLEAR_FACILITIES = Object.freeze(['tokamak', 'stellarator', 'accelerator', 'rbmk', 'msr']);

export const NUCLEAR_PRESETS = Object.freeze([
  // ---- 1. Tokamak Fusion Reactor ----
  {
    id: 'iter-q10',
    facility: 'tokamak',
    name: 'ITER Q=10 Burning Plasma (D–T)',
    tag: 'D–T · Q≥10',
    summary: 'Full-scale D–T tokamak (R₀=6.2 m, a=2.0 m, B₀=5.3 T, I_p=15 MA, P_aux=50 MW): q_95 ≈ 3.0 stable H-mode burning plasma generating ~500+ MW fusion power, 3.5 MeV alpha self-heating & ⁶Li tritium breeding (TBR > 1.1).',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70, triangularityDelta: 0.33,
    toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, electronDensity1e20: 1.0, auxHeatingMW: 50.0, initialCoreTempKev: 16.5,
    li6EnrichmentFrac: 0.60, cutawayDeg: 250
  },
  {
    id: 'sparc-high-field',
    facility: 'tokamak',
    name: 'SPARC Compact High-Field (12.2 T)',
    tag: 'HTS · 12.2 T',
    summary: 'Compact high-field REBCO tokamak (R₀=1.85 m, a=0.57 m, B₀=12.2 T, I_p=8.7 MA, n_e=3.1×10²⁰ m⁻³): intense B⁴ fusion power density reaches Q > 8 inside a compact 22 m³ chamber.',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 1.85, minorRadiusM: 0.57, elongationKappa: 1.97, triangularityDelta: 0.54,
    toroidalFieldB0T: 12.2, plasmaCurrentMA: 8.7, electronDensity1e20: 2.1, auxHeatingMW: 11.0, initialCoreTempKev: 14.5,
    li6EnrichmentFrac: 0.65, cutawayDeg: 250
  },
  {
    id: 'd-he3-aneutronic',
    facility: 'tokamak',
    name: 'D–³He Aneutronic High-B Reactor',
    tag: 'ANEUTRONIC',
    summary: 'Advanced D + ³He → ⁴He + p (18.35 MeV, 98% charged!) at B₀=14.0 T & T_i ≈ 62 keV: near-zero 14 MeV neutron wall load while synchrotron & Bremsstrahlung challenge confinement.',
    fuel: TOKAMAK_FUELS.DHe3, majorRadiusM: 5.4, minorRadiusM: 1.7, elongationKappa: 1.80, triangularityDelta: 0.42,
    toroidalFieldB0T: 14.0, plasmaCurrentMA: 19.0, electronDensity1e20: 1.4, auxHeatingMW: 110.0, initialCoreTempKev: 62.0,
    li6EnrichmentFrac: 0.30, cutawayDeg: 250
  },
  {
    id: 'disruption-tungsten',
    facility: 'tokamak',
    name: 'Kruskal–Shafranov Disruption & W Melt',
    tag: 'q₉₅ < 2 KINK',
    summary: 'Overdriven I_p=22.5 MA pushes safety factor q_95 < 2.0, triggering m=2/n=1 MHD kink collapse! Heat flux floods the Gate 1–2 Tungsten (W, T_m=3,695 K) divertor, making it blaze incandescent & sputter W impurities.',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70, triangularityDelta: 0.33,
    toroidalFieldB0T: 4.2, plasmaCurrentMA: 22.5, electronDensity1e20: 1.45, auxHeatingMW: 95.0, initialCoreTempKev: 14.5,
    li6EnrichmentFrac: 0.60, cutawayDeg: 250
  },
  {
    id: 'null-field-test',
    facility: 'tokamak',
    name: 'Null-Field Ballistic Loss Test (B₀ = 0)',
    tag: 'PROOF: B=0',
    summary: 'Star Spec honesty verification: turning off magnetic confinement (B₀=0 T, I_p=0 MA) collapses continuous 1/B² cross-field confinement and sends RK4 guiding-center alphas straight into the first wall — proving zero scripted orbits!',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70, triangularityDelta: 0.33,
    toroidalFieldB0T: 0.0, plasmaCurrentMA: 0.0, electronDensity1e20: 1.0, auxHeatingMW: 0.0, initialCoreTempKev: 12.0,
    li6EnrichmentFrac: 0.60, cutawayDeg: 250
  },

  // ---- 2. 3D Helical Stellarator ----
  {
    id: 'w7x-qi-high-iota',
    facility: 'stellarator',
    name: 'Wendelstein 7-X Quasi-Isodynamic (N_p=5)',
    tag: 'I_p=0 · QI',
    summary: '5-field-period quasi-isodynamic stellarator (ZERO plasma current I_p = 0 MA → disruption-free steady-state!). Low helical ripple ε_eff = 0.8% minimizes neoclassical 1/ν loss.',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 5.5, minorRadiusM: 0.85, elongationKappa: 1.95, triangularityDelta: 0.48,
    fieldPeriods: 5, iotaEdge: 0.96, toroidalFieldB0T: 3.0, effectiveRippleEps: 0.008, electronDensity1e20: 1.0,
    auxHeatingMW: 26.0, initialCoreTempKev: 8.5, cutawayDeg: 250
  },
  {
    id: 'helias-reactor-dt',
    facility: 'stellarator',
    name: 'HELIAS 5-B Burning Stellarator (D–T)',
    tag: 'IGNITED · I_p=0',
    summary: 'Reactor-scale 5-period HTS Quasi-Isodynamic stellarator (R₀=7.8 m, a=1.35 m, B₀=7.2 T, I_p=0 MA): 3D GLM-MHD + anisotropic Braginskii transport + Bosch–Hale α-heating achieves steady-state burning plasma with ZERO disruptions!',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 7.8, minorRadiusM: 1.35, elongationKappa: 1.90, triangularityDelta: 0.46,
    fieldPeriods: 5, iotaEdge: 0.98, toroidalFieldB0T: 7.2, effectiveRippleEps: 0.007, electronDensity1e20: 1.45,
    auxHeatingMW: 30.0, initialCoreTempKev: 13.0, cutawayDeg: 250
  },
  {
    id: 'lhd-heliotron',
    facility: 'stellarator',
    name: 'LHD 10-Period Heliotron (High Shear)',
    tag: 'N_p=10 · SHEAR',
    summary: '10-field-period continuous-helical stellarator (N_p=10, ι_edge = 1.45, higher ripple ε_eff = 4.5%): strong magnetic shear and visible helical-mirror particle trapping compare directly against W7-X QI optimization.',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 5.8, minorRadiusM: 0.92, elongationKappa: 1.75, triangularityDelta: 0.32,
    fieldPeriods: 10, iotaEdge: 1.45, toroidalFieldB0T: 3.6, effectiveRippleEps: 0.045, electronDensity1e20: 1.2,
    auxHeatingMW: 32.0, initialCoreTempKev: 7.5, cutawayDeg: 250
  },
  {
    id: 'stellarator-null-field',
    facility: 'stellarator',
    name: 'Stellarator Null-Field Proof (B₀ = 0)',
    tag: 'PROOF: B=0',
    summary: 'Star Spec verification: setting modular coil field B₀ = 0 T collapses continuous 1/B² cross-field confinement and drops RK4 guiding-center alphas into the twisted 3D vacuum vessel wall!',
    fuel: TOKAMAK_FUELS.DT, majorRadiusM: 5.5, minorRadiusM: 0.85, elongationKappa: 1.95, triangularityDelta: 0.48,
    fieldPeriods: 5, iotaEdge: 0.96, toroidalFieldB0T: 0.0, effectiveRippleEps: 0.008, electronDensity1e20: 1.2,
    auxHeatingMW: 0.0, initialCoreTempKev: 8.0, cutawayDeg: 250
  },

  // ---- 3. Circular Particle Accelerator / Collider ----
  {
    id: 'lhc-pp-13tev',
    facility: 'accelerator',
    name: 'LHC 14 TeV Proton–Proton Collider',
    tag: 'p⁺+p⁺ · 8.33 T',
    summary: '26.66 km superconducting FODO synchrotron (B_dip = 8.33 T, G_quad = 220 T/m, Nb RF cavities): counter-rotating 7.0 TeV proton bunches (γ ≈ 7,463) tracked through 248 thick-lens symplectic det(M)=1 FODO cells!',
    species: ACCELERATOR_SPECIES.PROTON, circumferenceM: 26658.883, bendingRadiusM: 2803.95,
    dipoleFieldT: 8.33, quadGradientTM: 220.0, rfVoltageMV: 16.0, dipoleQuenchFrac: 0.0,
    collidingMode: true, cutawayDeg: 195
  },
  {
    id: 'lep-electron-sync',
    facility: 'accelerator',
    name: 'LEP 104.5 GeV e⁻/e⁺ Synchrotron Light',
    tag: 'e⁻+e⁺ · γ⁴ RAD',
    summary: 'Relativistic electrons & positrons (γ ≈ 204,500!) in the same 27 km tunnel (ρ = 3,096.2 m, B = 0.1126 T) lose 3,410 MeV/turn via exact Sands/Larmor γ⁴ synchrotron radiation (10¹³× stronger than protons!).',
    species: ACCELERATOR_SPECIES.ELECTRON, circumferenceM: 26658.883, bendingRadiusM: 3096.175,
    dipoleFieldT: 0.1126, quadGradientTM: 4.5, rfVoltageMV: 4200.0, dipoleQuenchFrac: 0.0,
    collidingMode: true, cutawayDeg: 195
  },
  {
    id: 'pb-pb-qgp',
    facility: 'accelerator',
    name: '²⁰⁸Pb⁸²⁺ Heavy-Ion QGP Collider',
    tag: 'Pb–Pb · GATE 1',
    summary: 'Fully stripped Lead-208 ions (Z=82, A=208 derived from Gate 1 deriveNuclearClosure!) accelerated to 5.5 TeV/nucleon (1.15 PeV total center-of-mass!) in the 26.66 km FODO lattice.',
    species: ACCELERATOR_SPECIES.LEAD208, circumferenceM: 26658.883, bendingRadiusM: 2803.95,
    dipoleFieldT: 8.33, quadGradientTM: 220.0, rfVoltageMV: 16.0, dipoleQuenchFrac: 0.0,
    collidingMode: true, cutawayDeg: 195
  },
  {
    id: 'acc-dipole-quench',
    facility: 'accelerator',
    name: 'Superconducting Magnet Quench & G=0 Loss',
    tag: 'QUENCH PROOF',
    summary: 'Star Spec honesty proof: a superconducting NbTi dipole sector quench drops B_live, destroys dispersive closed-orbit matching, and dumps the 362 MJ proton beam into the 22 mm Point-7 Tungsten collimator jaws (melting W past 3,695 K while venting He-II)!',
    species: ACCELERATOR_SPECIES.PROTON, circumferenceM: 26658.883, bendingRadiusM: 2803.95,
    dipoleFieldT: 8.33, quadGradientTM: 220.0, rfVoltageMV: 16.0, dipoleQuenchFrac: 0.35,
    collidingMode: true, cutawayDeg: 195
  },

  // ---- 4. Chernobyl-Style RBMK Fission Reactor + Unified IAPWS-97 FVM Steam Cycle ----
  {
    id: 'rbmk-nominal-steam',
    facility: 'rbmk',
    name: 'RBMK-1000 Nominal Steam Cycle (3,200 MWth)',
    tag: 'IAPWS-97 FVM',
    summary: 'Cutaway Chernobyl RBMK-1000 powered by ULG Unified 10×20×10 2-Group Implicit Neutronics + IAPWS-97 70-bar FVM Steam + Kirchhoff–Love Zr-2.5%Nb & 316LN FSI! Raise or lower control rods and monitor live 3D SKALA flux & void.',
    rodInsertionFrac: 0.56, uspInsertionFrac: 0.45, coolantPumpFlowFrac: 1.0, condenserTempK: 310.0,
    initialPowerMW: 3200.0, initialXenonNorm: 0.55, initialVoidFrac: 0.18, initialFuelTempK: 920.0,
    autoRegulatorEnabled: true, graphiteTippedRods: true, autoTriggerAz5: false, cutawayDeg: 235
  },
  {
    id: 'rbmk-xenon-pit',
    facility: 'rbmk',
    name: 'April 26 Low-Power Xenon-135 Pit (260 MWth)',
    tag: 'Xe PIT · ORM LOW',
    summary: 'Heavy ¹³⁵Xe neutron poisoning forced nearly all Boron control rods raised out of the core (low ORM) while Automatic Regulator (LAR) holds 260 MWth on a knife edge. Disable AR, trip the Main Circulation Pumps, or press AZ-5 Scram (1986 Graphite Tips ON vs retrofitted OFF!) to explore the historic positive-void excursion!',
    rodInsertionFrac: 0.22, uspInsertionFrac: 0.0, coolantPumpFlowFrac: 0.16, condenserTempK: 345.0,
    initialPowerMW: 260.0, initialXenonNorm: 0.42, initialVoidFrac: 0.12, initialFuelTempK: 760.0,
    autoRegulatorEnabled: true, graphiteTippedRods: true, autoTriggerAz5: false, cutawayDeg: 235
  },
  {
    id: 'rbmk-az5-runaway',
    facility: 'rbmk',
    name: 'Chernobyl Unit 4 AZ-5 Steam Excursion',
    tag: 'AZ-5 · VOID +4.7β',
    summary: 'AZ-5 drives the graphite-tipped control rods down into the poisoned low-ORM core: graphite displacers enter the bottom water column FIRST → prompt-critical spike → violent GPU IAPWS-97 FVM steam flash → channel rupture blasts the 2,000-tonne "Elena" shield!',
    rodInsertionFrac: 0.06, uspInsertionFrac: 0.0, coolantPumpFlowFrac: 0.42, condenserTempK: 340.0,
    initialPowerMW: 2400.0, initialXenonNorm: 0.40, initialVoidFrac: 0.12, initialFuelTempK: 860.0,
    autoRegulatorEnabled: false, graphiteTippedRods: true, autoTriggerAz5: true, cutawayDeg: 235
  },

  // ---- 5. Thorium Molten Salt Reactor (LFTR / MSR) ----
  {
    id: 'msr-lftr-nominal',
    facility: 'msr',
    name: 'LFTR 500 MWth Atmospheric Steady-State',
    tag: '1 ATM · α_T < 0',
    summary: `Gate 1 ²³²Th → ²³³Pa → ²³³U breeding in ULG-derived atmospheric FLiBe salt (T_m=${Math.round(FLIBE_MELT_TEMP_K)} K, T_b=${Math.round(FLIBE_BOIL_TEMP_K)} K): strong negative thermal expansion feedback (−6.8 pcm/K) + continuous He sparging of ¹³⁵Xe yield inherent walk-away stability!`,
    gridLoadDemandMW: 500.0, pumpFlowFrac: 1.0, xeSpargeRate: 0.90, initialSaltTempK: 923.0, initialPowerMW: 500.0,
    stationBlackout: false, freezePlugMelted: false, cutawayDeg: 240
  },
  {
    id: 'msr-load-follow',
    facility: 'msr',
    name: 'Passive Grid Load-Following (Zero Rods!)',
    tag: 'SELF-STABILIZING',
    summary: 'Grid load steps up to 780 MWth with ZERO control rods moved: cooler returning HX salt contracts denser in the Graphite core → raises k_eff automatically → fission ramps smoothly to match grid demand!',
    gridLoadDemandMW: 780.0, pumpFlowFrac: 1.15, xeSpargeRate: 0.92, initialSaltTempK: 910.0, initialPowerMW: 340.0,
    stationBlackout: false, freezePlugMelted: false, cutawayDeg: 240
  },
  {
    id: 'msr-freeze-plug-blackout',
    facility: 'msr',
    name: 'Station Blackout & Passive Freeze-Plug Drain',
    tag: 'WALK-AWAY SAFE',
    summary: `Total loss of power stops pumps & freeze-plug blower: salt conducts through the Hastelloy-N neck past ${Math.round(FLIBE_MELT_TEMP_K)} K → bottom Freeze Plug melts automatically → glowing FLiBe pours under real gravity into the Argon-covered subcritical Dump Tank!`,
    gridLoadDemandMW: 500.0, pumpFlowFrac: 0.0, xeSpargeRate: 0.20, initialSaltTempK: 985.0, initialPowerMW: 460.0,
    stationBlackout: true, freezePlugMelted: false, cutawayDeg: 240
  }
]);

export const TOKAMAK_PRESETS = Object.freeze(NUCLEAR_PRESETS.filter((p) => p.facility === 'tokamak'));
const PRESET_BY_ID = new Map(NUCLEAR_PRESETS.map((p) => [p.id, p]));

const FACILITY_META = Object.freeze({
  tokamak: {
    label: 'Tokamak Fusion',
    hint: 'Drag: Orbit · Pinch/Wheel: Zoom · Unified 3D GLM-MHD + Anisotropic Braginskii + RK4 Guiding-Center Alphas + Glowing W Divertor',
    presetsTitle: 'Tokamak Regimes',
    controlsTitle: 'Magnetic Confinement & Fuel',
    scope1Title: 'Poloidal (R, Z) Flux & Live RK4 Alphas',
    scope2Title: 'Lawson Triple Product (n·T·τ_E)',
    scope1Legend: [
      ['#facc15', 'Passing α'], ['#e879f9', 'Banana Trap'], ['#f97316', 'Wall Hit']
    ],
    scope2Legend: [['#fb7185', 'D–T Ignition'], ['#38bdf8', 'Q=1 Breakeven'], ['#56f0b8', 'Live Trail']]
  },
  stellarator: {
    label: '3D Helical Stellarator',
    hint: 'Drag: Orbit · Pinch/Wheel: Zoom · Twisted 3D Helical Vessel · I_p = 0 Disruption-Free 3D GLM-MHD + RK4 Alphas',
    presetsTitle: 'Stellarator Configurations',
    controlsTitle: '3D Helical Coils & Ripple',
    scope1Title: '3D Bean (0°) & Triangle Cross-Section',
    scope2Title: '3D MHD Lawson & Sudo Density',
    scope1Legend: [
      ['#56d8ff', 'Bean φ=0°'], ['#34d399', 'Tri φ=π/Np'], ['#facc15', 'Passing α'], ['#e879f9', 'Helical Trap']
    ],
    scope2Legend: [['#fb7185', 'D–T Ignition'], ['#38bdf8', 'Q=1 Breakeven'], ['#56f0b8', 'Live MHD Point']]
  },
  accelerator: {
    label: 'Circular Particle Accelerator',
    hint: 'Drag: Orbit · Pinch/Wheel: Zoom · 248-Cell Thick-Lens Symplectic FODO (26.66 km) + Nb SRF + W Collimator',
    presetsTitle: 'Collider & Synchrotron Modes',
    controlsTitle: 'FODO Lattice, RF & Species',
    scope1Title: 'Transverse Beam (x, y) & Beam Aperture',
    scope2Title: 'Beam Survival & Sands/Larmor γ⁴ Sync Loss',
    scope1Legend: [
      ['#38bdf8', 'Bunch 1'], ['#f472b6', 'Bunch 2'], ['#fb923c', 'Scraped (Wall)']
    ],
    scope2Legend: [['#38bdf8', 'Survival %'], ['#facc15', 'Sync Loss'], ['#56f0b8', 'RMS Emittance']]
  },
  rbmk: {
    label: 'Chernobyl RBMK-1000 Facility',
    hint: 'Drag: Orbit · Pinch/Wheel: Zoom · 10×10×10 3D Implicit 2-Group GPU Neutronics · 4 Rod Banks (RR/USP/AR/AZ-5) · IAPWS-97 FVM Steam · Elena',
    presetsTitle: 'RBMK-1000 Operating Scenarios',
    controlsTitle: '4-Bank Rods, 2-Loop MCPs & AZ-5',
    scope1Title: 'SKALA 10×10 Live 3D Core Map',
    scope2Title: 'Axial Flux Z-Profile (Floor → Elena)',
    scope1Legend: [
      ['#38bdf8', 'Cherenkov φ₂'], ['#fb923c', 'Hot/Void'], ['#f43f5e', 'RR/AZ5'], ['#facc15', 'USP Bot']
    ],
    scope2Legend: [['#56f0b8', 'Axial φ₂(z)'], ['#38bdf8', 'Void α(z)'], ['#f43f5e', 'Bot Peak']]
  },
  msr: {
    label: 'Thorium Molten Salt Reactor',
    hint: 'Drag: Orbit · Pinch/Wheel: Zoom · Atmospheric FLiBe Salt Loop + Graphite Core + Passive Gravity Freeze Plug',
    presetsTitle: 'Thorium LFTR / MSR Scenarios',
    controlsTitle: 'Grid Load, Sparging & Freeze Plug',
    scope1Title: 'Negative-α_T Load-Following (T & P)',
    scope2Title: 'Core Salt vs Dump-Tank Drain & Breeding',
    scope1Legend: [
      ['#fb923c', 'T_salt (K)'], ['#56f0b8', 'Power MWth'], ['#38bdf8', `${Math.round(FLIBE_MELT_TEMP_K)}K Melt`]
    ],
    scope2Legend: [['#56f0b8', 'Core Salt %'], ['#facc15', 'Drained %'], ['#c084fc', 'k_eff']]
  }
});

function isPaperLightMode() {
  return document.documentElement.getAttribute('data-ulg-theme-mode') === 'light';
}

function parseUrlOverrides() {
  const sp = new URLSearchParams(window.location.search);
  const presetRaw = sp.get('preset');
  const facRaw = sp.get('facility');
  let base = presetRaw && PRESET_BY_ID.has(presetRaw) ? PRESET_BY_ID.get(presetRaw) : null;
  if (!base && facRaw && NUCLEAR_FACILITIES.includes(facRaw)) {
    base = NUCLEAR_PRESETS.find((p) => p.facility === facRaw);
  }
  if (!base) base = NUCLEAR_PRESETS[0];

  const num = (k, fb) => {
    const raw = sp.get(k);
    if (raw === null || raw === '') return fb;
    const v = Number(raw);
    return Number.isFinite(v) ? v : fb;
  };
  const cfg = { ...base };
  if (base.facility === 'tokamak') {
    const f = sp.get('fuel');
    if (f && Object.values(TOKAMAK_FUELS).includes(f)) cfg.fuel = f;
    cfg.toroidalFieldB0T = num('B0', base.toroidalFieldB0T);
    cfg.plasmaCurrentMA = num('Ip', base.plasmaCurrentMA);
    cfg.electronDensity1e20 = num('ne', base.electronDensity1e20);
    cfg.auxHeatingMW = num('Paux', base.auxHeatingMW);
  }
  if (cfg.cutawayDeg !== undefined) {
    cfg.cutawayDeg = num('cutaway', cfg.cutawayDeg);
  }
  if (sp.has('lights')) cfg.mainLights = sp.get('lights') !== '0';
  if (sp.has('machine')) cfg.simulateMachineMaterials = sp.get('machine') !== '0';
  if (sp.get('fidelity')) cfg.fidelityScale = sp.get('fidelity');
  return cfg;
}

// ---- Live 2D Scopes for ALL 5 Facilities ----

function drawTokamakPoloidalScope(canvas, eq, tel, sample) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const rMin = Math.max(0.15, eq.R0 - eq.a * 1.48);
  const rMax = eq.R0 + eq.a * 1.48;
  const zSpan = eq.a * eq.kappa * 1.52;
  const pad = 16;
  const mapX = (R) => pad + ((R - rMin) / Math.max(0.1, rMax - rMin)) * (w - pad * 2);
  const mapY = (Z) => h - pad - ((Z + zSpan) / Math.max(0.1, 2 * zSpan)) * (h - pad * 2);

  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mapX(eq.R0), pad); ctx.lineTo(mapX(eq.R0), h - pad);
  ctx.moveTo(pad, mapY(0)); ctx.lineTo(w - pad, mapY(0));
  ctx.stroke();

  const nx = 38; const ny = 38;
  const psiGrid = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j += 1) {
    const Z = -zSpan + (j / ny) * (2 * zSpan);
    for (let i = 0; i <= nx; i += 1) {
      const R = rMin + (i / nx) * (rMax - rMin);
      psiGrid[j * (nx + 1) + i] = evaluateGradShafranovPsi(R, Z, eq);
    }
  }
  const levels = [
    { v: 0.25, col: light ? 'rgba(18,94,138,0.45)' : 'rgba(86,194,255,0.42)', lw: 1 },
    { v: 0.55, col: light ? 'rgba(18,94,138,0.55)' : 'rgba(86,240,184,0.48)', lw: 1 },
    { v: 0.96, col: light ? 'rgba(180,38,90,0.92)' : 'rgba(244,114,182,0.85)', lw: 1.6 }
  ];
  for (const lv of levels) {
    ctx.strokeStyle = lv.col; ctx.lineWidth = lv.lw; ctx.beginPath();
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        const idx = j * (nx + 1) + i;
        const v00 = psiGrid[idx] - lv.v; const v10 = psiGrid[idx + 1] - lv.v;
        const v01 = psiGrid[idx + nx + 1] - lv.v; const v11 = psiGrid[idx + nx + 2] - lv.v;
        const pts = [];
        const it = (va, vb) => Math.max(0, Math.min(1, va / (va - vb)));
        if ((v00 < 0) !== (v10 < 0)) pts.push([i + it(v00, v10), j]);
        if ((v10 < 0) !== (v11 < 0)) pts.push([i + 1, j + it(v10, v11)]);
        if ((v01 < 0) !== (v11 < 0)) pts.push([i + it(v01, v11), j + 1]);
        if ((v00 < 0) !== (v01 < 0)) pts.push([i, j + it(v00, v01)]);
        if (pts.length >= 2) {
          ctx.moveTo(pad + (pts[0][0] / nx) * (w - pad * 2), h - pad - (pts[0][1] / ny) * (h - pad * 2));
          ctx.lineTo(pad + (pts[1][0] / nx) * (w - pad * 2), h - pad - (pts[1][1] / ny) * (h - pad * 2));
        }
      }
    }
    ctx.stroke();
  }

  if (sample && sample.length >= TOKAMAK_PARTICLE_STRIDE_FLOATS) {
    // Canonical UnifiedTracer layout (8 floats): [x, y, z, energyKeV, vPar, mu, alive, bounceCount]
    const n = Math.floor(sample.length / TOKAMAK_PARTICLE_STRIDE_FLOATS);
    for (let i = 0; i < n; i += 1) {
      const o = i * TOKAMAK_PARTICLE_STRIDE_FLOATS;
      const px = mapX(Math.hypot(sample[o], sample[o + 2]));
      const py = mapY(sample[o + 1]);
      if (px < 2 || px > w - 2 || py < 2 || py > h - 2) continue;
      const alive = sample[o + 6];
      const bounces = sample[o + 7];
      ctx.fillStyle = alive < 0.5 ? '#f97316' : (bounces >= 1.0 ? '#e879f9' : '#facc15');
      ctx.fillRect(px - 1.3, py - 1.3, 2.6, 2.6);
    }
  }
  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.font = '9px ui-monospace, monospace';
  ctx.fillText(`HFS`, pad + 2, 11);
  ctx.fillText(`R₀=${eq.R0.toFixed(1)}m · q₉₅=${tel.q95.toFixed(2)}`, w - 122, 11);
}

function drawStellaratorPoincareScope(canvas, eq, tel, sample) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const span = eq.a * Math.sqrt(eq.kappa) * 1.95;
  const pad = 14;
  const mapX = (R) => pad + ((R - (eq.R0 - span)) / (2 * span)) * (w - pad * 2);
  const mapY = (Z) => h - pad - ((Z + span) / (2 * span)) * (h - pad * 2);

  // Draw BOTH Bean (phi=0) AND Triangle (phi=pi/N_p) LCFS flux surfaces!
  const slices = [
    { phi: 0.0, col: light ? '#0369a1' : '#56d8ff' },
    { phi: Math.PI / eq.fieldPeriods, col: light ? '#15803d' : '#34d399' }
  ];
  const nx = 34; const ny = 34;
  for (const sl of slices) {
    const g = new Float32Array((nx + 1) * (ny + 1));
    for (let j = 0; j <= ny; j += 1) {
      const Z = -span + (j / ny) * (2 * span);
      for (let i = 0; i <= nx; i += 1) {
        const R = (eq.R0 - span) + (i / nx) * (2 * span);
        g[j * (nx + 1) + i] = evaluateStellaratorPsi3d(R, sl.phi, Z, eq);
      }
    }
    ctx.strokeStyle = sl.col; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        const idx = j * (nx + 1) + i;
        const v00 = g[idx] - 1.0; const v10 = g[idx + 1] - 1.0;
        const v01 = g[idx + nx + 1] - 1.0; const v11 = g[idx + nx + 2] - 1.0;
        const pts = [];
        const it = (va, vb) => Math.max(0, Math.min(1, va / (va - vb)));
        if ((v00 < 0) !== (v10 < 0)) pts.push([i + it(v00, v10), j]);
        if ((v10 < 0) !== (v11 < 0)) pts.push([i + 1, j + it(v10, v11)]);
        if ((v01 < 0) !== (v11 < 0)) pts.push([i + it(v01, v11), j + 1]);
        if ((v00 < 0) !== (v01 < 0)) pts.push([i, j + it(v00, v01)]);
        if (pts.length >= 2) {
          ctx.moveTo(pad + (pts[0][0] / nx) * (w - pad * 2), h - pad - (pts[0][1] / ny) * (h - pad * 2));
          ctx.lineTo(pad + (pts[1][0] / nx) * (w - pad * 2), h - pad - (pts[1][1] / ny) * (h - pad * 2));
        }
      }
    }
    ctx.stroke();
  }

  if (sample && sample.length >= STELLARATOR_PARTICLE_STRIDE_FLOATS) {
    // Canonical UnifiedTracer layout (8 floats): [x, y, z, energyKeV, vPar, mu, alive, bounceCount]
    const n = Math.floor(sample.length / STELLARATOR_PARTICLE_STRIDE_FLOATS);
    for (let i = 0; i < n; i += 1) {
      const o = i * STELLARATOR_PARTICLE_STRIDE_FLOATS;
      const px = mapX(Math.hypot(sample[o], sample[o + 2]));
      const py = mapY(sample[o + 1]);
      if (px < 2 || px > w - 2 || py < 2 || py > h - 2) continue;
      const alive = sample[o + 6];
      const bounces = sample[o + 7];
      ctx.fillStyle = alive < 0.5 ? '#f97316' : (bounces >= 1.0 ? '#e879f9' : '#facc15');
      ctx.fillRect(px - 1.3, py - 1.3, 2.6, 2.6);
    }
  }
  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.font = '9px ui-monospace, monospace';
  ctx.fillText(`N_p=${eq.fieldPeriods} · ι=${eq.iotaEdge.toFixed(2)} · I_p=0 MA`, pad, 11);
}

function drawLawsonScope(canvas, tel, historyPts) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const padL = 32; const padR = 10; const padT = 14; const padB = 20;
  const mapX = (tKev) => padL + (Math.max(0, Math.min(2.1, Math.log10(Math.max(1.0, tKev)))) / 2.1) * (w - padL - padR);
  const mapY = (triple) => h - padB - ((Math.max(19.0, Math.min(23.0, Math.log10(Math.max(1e19, triple)))) - 19.0) / 4.0) * (h - padT - padB);

  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  for (let exp = 19; exp <= 23; exp += 1) {
    const y = mapY(10 ** exp);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
    ctx.fillStyle = light ? '#475569' : '#64748b'; ctx.font = '8.5px ui-monospace, monospace';
    ctx.fillText(`1e${exp}`, 2, y + 3);
  }
  for (const tM of [1, 10, 50, 100]) {
    const x = mapX(tM);
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
    ctx.fillStyle = light ? '#475569' : '#64748b';
    ctx.fillText(`${tM}keV`, x - 11, h - 5);
  }

  const eAlphaJ = 3.518e6 * 1.602176634e-19;
  const eTotDTJ = 17.589e6 * 1.602176634e-19;
  const kevToJ = 1.602176634e-16;
  const drawCurve = (eDepJ, col, dash) => {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash(dash); ctx.beginPath();
    let started = false;
    for (let k = 0; k <= 44; k += 1) {
      const T = Math.pow(10, 0.35 + (k / 44) * 1.72);
      const sv = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, T);
      if (sv <= 1e-30) continue;
      const x = mapX(T); const y = mapY((12.0 * T * T * kevToJ) / (eDepJ * sv));
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke(); ctx.restore();
  };
  drawCurve(eAlphaJ, light ? '#b91c1c' : '#fb7185', []);
  drawCurve(eTotDTJ, light ? '#0369a1' : '#38bdf8', [4, 3]);

  if (historyPts.length > 1) {
    ctx.strokeStyle = light ? 'rgba(18,128,72,0.55)' : 'rgba(86,240,184,0.55)';
    ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < historyPts.length; i += 1) {
      const x = mapX(historyPts[i][0]); const y = mapY(historyPts[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const ox = mapX(tel.coreTempKev); const oy = mapY(tel.lawsonTriple);
  ctx.fillStyle = tel.ignited ? '#facc15' : (tel.kinkUnstable ? '#f43f5e' : '#56f0b8');
  ctx.beginPath(); ctx.arc(ox, oy, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = light ? '#0f172a' : '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
}

function drawAcceleratorBeamScope(canvas, tel, sample) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5; const cy = h * 0.52; const rad = Math.min(w, h) * 0.38;
  // Beam pipe aperture circle
  ctx.strokeStyle = light ? '#475569' : '#94a3b8'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = light ? 'rgba(40,60,80,0.16)' : 'rgba(86,240,184,0.12)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - rad - 10, cy); ctx.lineTo(cx + rad + 10, cy);
  ctx.moveTo(cx, cy - rad - 10); ctx.lineTo(cx, cy + rad + 10); ctx.stroke();

  const apMm = Math.max(5, Number(tel.pipeApertureMm) || 22);
  let zoomFac = 1;
  if (sample && sample.length >= ACCELERATOR_PARTICLE_STRIDE_FLOATS) {
    // Canonical UnifiedBeamParticle layout (12 floats):
    //   [x_m, px, y_m, py, z_m, delta, s_ring, alive, turns, stepLostJ, radEv, cumLostJ]
    // Counter-rotating rings: Beam 1 = even index (i & 1 === 0, +s), Beam 2 = odd index (i & 1 === 1, -s)!
    const n = Math.floor(sample.length / ACCELERATOR_PARTICLE_STRIDE_FLOATS);
    const rPipe = apMm * 1e-3;
    let maxAliveR = 0;
    for (let i = 0; i < n; i += 1) {
      const o = i * ACCELERATOR_PARTICLE_STRIDE_FLOATS;
      if (sample[o + 7] >= 0.5) {
        maxAliveR = Math.max(maxAliveR, Math.hypot(sample[o + 0], sample[o + 2]));
      }
    }
    if (maxAliveR > 1e-6 && maxAliveR < rPipe * 0.14) {
      zoomFac = Math.min(20, Math.max(2, Math.floor((rPipe * 0.55) / maxAliveR)));
    }
    for (let i = 0; i < n; i += 1) {
      const o = i * ACCELERATOR_PARTICLE_STRIDE_FLOATS;
      const dxNorm = Math.max(-1.15, Math.min(1.15, (sample[o + 0] * zoomFac) / rPipe));
      const dyNorm = Math.max(-1.15, Math.min(1.15, (sample[o + 2] * zoomFac) / rPipe));
      const alive = sample[o + 7];
      const isBeam2 = (i & 1) === 1;
      const px = cx + dxNorm * rad;
      const py = cy - dyNorm * rad;
      ctx.fillStyle = alive < 0.5 ? '#fb923c' : (isBeam2 ? 'rgba(244,114,182,0.85)' : 'rgba(56,189,248,0.85)');
      ctx.fillRect(px - 1.5, py - 1.5, 3.0, 3.0);
    }
  }
  ctx.fillStyle = light ? '#334155' : '#94a3b8'; ctx.font = '9px ui-monospace, monospace';
  const zoomTag = zoomFac > 1 ? ` · ${zoomFac}× Core` : '';
  ctx.fillText(`±${Math.round(apMm)} mm Aperture${zoomTag} (Surv ${(tel.beamSurvivalFrac * 100).toFixed(0)}%)`, 8, 12);
}

function drawMultiTraceScope(canvas, seriesList, yLabel, thresholdY = null, thresholdLabel = '') {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const padL = 28; const padR = 8; const padT = 16; const padB = 14;
  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k += 1) {
    const y = padT + (k / 4) * (h - padT - padB);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
  }
  if (thresholdY !== null) {
    const ty = h - padB - Math.max(0, Math.min(1, thresholdY)) * (h - padT - padB);
    ctx.save(); ctx.strokeStyle = '#facc15'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padL, ty); ctx.lineTo(w - padR, ty); ctx.stroke(); ctx.restore();
    if (thresholdLabel) {
      ctx.fillStyle = light ? '#b45309' : '#fde047'; ctx.font = '8.5px ui-monospace, monospace';
      ctx.fillText(thresholdLabel, w - 72, Math.max(padT + 8, ty - 3));
    }
  }
  for (const s of seriesList) {
    if (!s.values || s.values.length < 2) continue;
    ctx.strokeStyle = s.color; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i < s.values.length; i += 1) {
      const x = padL + (i / Math.max(1, s.values.length - 1)) * (w - padL - padR);
      const vn = Math.max(0, Math.min(1, (s.values[i] - s.min) / Math.max(1e-6, s.max - s.min)));
      const y = h - padB - vn * (h - padT - padB);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = light ? '#334155' : '#94a3b8'; ctx.font = '9px ui-monospace, monospace';
  ctx.fillText(yLabel, 6, 11);
}

function drawRbmkSkalaCoreMapScope(canvas, skala, tel) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !skala) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const nx = skala.nx || 12; const nz = skala.nz || 12;
  const side = Math.min(w - 114, h - 22);
  const x0 = 10; const y0 = 16;
  const cw = side / nx; const ch = side / nz;

  let maxP = 0.85;
  for (let i = 0; i < skala.channelPower.length; i += 1) {
    if (skala.channelPower[i] > maxP) maxP = skala.channelPower[i];
  }

  for (let iz = 0; iz < nz; iz += 1) {
    for (let ix = 0; ix < nx; ix += 1) {
      const idx = iz * nx + ix;
      const kind = Math.round(skala.cellInfo[idx * 4 + 0]);
      if (kind === 0) continue;
      const px = x0 + ix * cw; const py = y0 + iz * ch;
      const pNorm = Math.min(1.0, skala.channelPower[idx] / maxP);
      const vf = Math.min(1.0, skala.channelVoid[idx]);
      const rupt = skala.channelRupture[idx];

      if (kind === 1) {
        if (rupt > 0.2) {
          ctx.fillStyle = '#fde047';
        } else {
          const r = Math.round(20 + 235 * Math.min(1, pNorm * 0.85 + vf * 0.65));
          const g = Math.round(80 + 150 * Math.max(0, 1 - Math.abs(pNorm - 0.5) * 1.4));
          const b = Math.round(215 * Math.max(0.08, 1 - vf * 0.85));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
        }
      } else if (kind === 2) {
        ctx.fillStyle = '#e11d48';
      } else if (kind === 3) {
        ctx.fillStyle = '#facc15';
      } else if (kind === 4) {
        ctx.fillStyle = '#38bdf8';
      } else {
        ctx.fillStyle = '#f97316';
      }
      ctx.fillRect(px + 0.6, py + 0.6, Math.max(2, cw - 1.2), Math.max(2, ch - 1.2));
    }
  }

  const rx = x0 + side + 10;
  ctx.fillStyle = light ? '#0f172a' : '#e2f6f0';
  ctx.font = 'bold 9.5px ui-monospace, monospace';
  ctx.fillText('SKALA CORE', rx, 24);
  ctx.font = '8.5px ui-monospace, monospace';
  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.fillText(`L/R: ${Math.round((tel.leftPowerFrac ?? 0.5) * 100)}/${Math.round((1 - (tel.leftPowerFrac ?? 0.5)) * 100)}%`, rx, 40);
  ctx.fillText(`Bot: ${Math.round((tel.bottomPowerFrac ?? 0.5) * 100)}%`, rx, 54);
  ctx.fillText(`RR : ${Math.round((tel.rrRodIns ?? tel.rodInsertionFrac) * 100)}% in`, rx, 68);
  ctx.fillText(`USP: ${Math.round((tel.uspRodIns ?? 0) * 100)}% up`, rx, 82);
  ctx.fillText(`AR : ${Math.round((tel.arRodIns ?? 0) * 100)}% in`, rx, 96);
  ctx.fillText(`AZ5: ${Math.round((tel.az5RodIns ?? 0) * 100)}% in`, rx, 110);
  ctx.fillStyle = (tel.rupturedChannels || 0) > 0 ? '#f43f5e' : (light ? '#0f766e' : '#56f0b8');
  ctx.fillText(`Rupt: ${tel.rupturedChannels || 0} ch`, rx, 126);
  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.fillText('10×10×10 GPU 2-Group', 10, 11);
}

function drawRbmkAxialProfileScope(canvas, skala, tel) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !skala) return;
  const w = canvas.width; const h = canvas.height;
  const light = isPaperLightMode();
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const ny = skala.ny || 12;
  const padL = 34; const padR = 12; const padT = 16; const padB = 16;
  const plotW = w - padL - padR; const plotH = h - padT - padB;

  ctx.strokeStyle = light ? 'rgba(40,60,80,0.14)' : 'rgba(86,240,184,0.10)';
  ctx.lineWidth = 1;
  for (let k = 0; k <= 4; k += 1) {
    const y = padT + (k / 4) * plotH;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
  }
  ctx.fillStyle = light ? '#475569' : '#64748b';
  ctx.font = '8px ui-monospace, monospace';
  ctx.fillText('7m Top', 2, padT + 6);
  ctx.fillText('3.5m', 4, padT + plotH * 0.5 + 3);
  ctx.fillText('0m Bot', 2, h - padB);

  let maxPhi = 0.65;
  for (let iy = 0; iy < ny; iy += 1) {
    if (skala.axialFlux[iy] > maxPhi) maxPhi = skala.axialFlux[iy];
  }

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let iy = 0; iy < ny; iy += 1) {
    const x = padL + Math.min(1, skala.axialVoid[iy]) * plotW;
    const y = h - padB - ((iy + 0.5) / ny) * plotH;
    if (iy === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const botPeaked = (tel.axialPeakRatio || 1.0) > 1.25;
  ctx.strokeStyle = botPeaked ? '#f43f5e' : '#56f0b8';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let iy = 0; iy < ny; iy += 1) {
    const x = padL + Math.min(1, skala.axialFlux[iy] / maxPhi) * plotW;
    const y = h - padB - ((iy + 0.5) / ny) * plotH;
    if (iy === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const rrBotY = h - padB - (1.0 - (tel.rrRodIns ?? tel.rodInsertionFrac)) * plotH;
  ctx.save();
  ctx.strokeStyle = 'rgba(244,63,94,0.65)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(padL, rrBotY); ctx.lineTo(w - padR, rrBotY); ctx.stroke();
  const uspTopY = h - padB - ((tel.uspRodIns ?? 0) * 0.58) * plotH;
  ctx.strokeStyle = 'rgba(250,204,21,0.75)';
  ctx.beginPath(); ctx.moveTo(padL, uspTopY); ctx.lineTo(w - padR, uspTopY); ctx.stroke();
  ctx.restore();

  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.font = '8.5px ui-monospace, monospace';
  ctx.fillText(`Bot/Top Peak: ${(tel.axialPeakRatio || 1.0).toFixed(2)}× · ρ ${tel.reactivityDollars >= 0 ? '+' : ''}$${tel.reactivityDollars.toFixed(2)}`, padL, 11);
}

// ---- Main Workstation Boot ----

export async function bootNuclearInfrastructureDemo() {
  const exoBridge = initUlgExoWebTuiBridge({
    labId: 'nuclear',
    title: 'ULG Nuclear Infrastructure (Fusion · Stellarator · Collider · RBMK · Thorium MSR)'
  });

  const canvas = document.getElementById('tok-canvas');
  const scope1Canvas = document.getElementById('scope-poloidal');
  const scope2Canvas = document.getElementById('scope-lawson');
  const shellEl = document.getElementById('tok-shell');
  const errEl = document.getElementById('tok-error');

  const facTabsEl = document.getElementById('nuc-facility-tabs');
  const presetListEl = document.getElementById('tok-preset-list');
  const presetDescEl = document.getElementById('tok-preset-desc');
  const presetPillEl = document.getElementById('tok-preset-pill');
  const controlsMountEl = document.getElementById('nuc-controls-mount');
  const machineMountEl = document.getElementById('nuc-machine-mount');
  const capBadgeEl = document.getElementById('nuc-cap-badge');
  const kvGridEl = document.getElementById('nuc-kv-grid');

  // Probe PeerCompute hardware capabilities before creating sessions to maximize simulation fidelity!
  let capProfile = null;
  try {
    capProfile = await probeUlgCapabilities();
  } catch {
    capProfile = null;
  }

  let device;
  try {
    const gpuCtx = await requestCompatibleWebGpuDevice({ label: 'ulg-nuclear-infrastructure-device' });
    device = gpuCtx.device;
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = `WebGPU unavailable: ${err?.message || err}`;
    }
    return;
  }

  // Register ALL 5 facility modules + real Machine-Material WebGPU solver on ULG canonical registries!
  const modRegistry = createSimulationModuleRegistry();
  registerTokamakFusionModule(modRegistry);
  registerStellaratorFusionModule(modRegistry);
  registerParticleAcceleratorModule(modRegistry);
  registerRbmkFissionModule(modRegistry);
  registerThoriumMsrModule(modRegistry);
  registerMachineMaterialsModule(modRegistry);

  const closureStore = new Map();
  let closureSeq = 0;
  const closureRegistry = new ClosureRegistry({
    artifactCache: {
      async put(artifact) {
        closureSeq += 1;
        const uri = `ulg-nuclear://closure/${artifact.closureId || 'item'}#${closureSeq}`;
        closureStore.set(uri, artifact);
        return uri;
      },
      async get(uri) { return closureStore.get(uri) ?? null; },
      async has(uri) { return closureStore.has(uri); }
    }
  });
  await Promise.all([
    registerTokamakFusionClosure(closureRegistry),
    registerStellaratorFusionClosure(closureRegistry),
    registerParticleAcceleratorClosure(closureRegistry),
    registerRbmkFissionClosure(closureRegistry),
    registerThoriumMsrClosure(closureRegistry),
    registerMachineMaterialsClosure(closureRegistry)
  ]);

  const renderer = createUlgNuclearInfrastructureRenderer(device, canvas);
  const initialCfg = parseUrlOverrides();

  let activeFacility = initialCfg.facility;
  let activePresetId = initialCfg.id;
  let cutawayDeg = initialCfg.cutawayDeg ?? 250;
  let showNeutrons = true;
  let mainLights = initialCfg.mainLights !== undefined ? Boolean(initialCfg.mainLights) : true;
  let fidelityScaleMode = initialCfg.fidelityScale || 'auto';
  let fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
  let simulateMachineMaterials = initialCfg.simulateMachineMaterials !== undefined
    ? Boolean(initialCfg.simulateMachineMaterials)
    : true;
  // Boot in authentic ULG Gate 1-2 Cook-Torrance GGX PBR vessel materials (Stress X-Ray is opt-in!)
  let showMachineOverlay = false;
  let showFeaStressMesh = false;
  let operatorTargetFieldT = Number(initialCfg.toroidalFieldB0T ?? initialCfg.dipoleFieldT ?? 0);
  let paused = false;
  let simElapsedS = 0;
  let frameCounter = 0;
  let lastFpsMs = performance.now();
  let fpsVal = 60;
  let disposed = false;
  let latestSample = new Float32Array(0);
  let stepPromise = Promise.resolve();
  let samplePromise = Promise.resolve();
  let stepInFlightCount = 0;
  function scheduleSessionDispose(oldSess) {
    if (!oldSess) return;
    Promise.allSettled([stepPromise, samplePromise]).then(() => {
      try { oldSess.dispose?.(); } catch {}
    });
  }
  const historyA = [];
  const historyB = [];
  const historyC = [];
  const historyD = [];
  const lawsonTrail = [];

  const camera = { yaw: 0.78, pitch: 0.42, distance: 26.0, target: [0, -0.35, 0] };

  function fitCameraToPreset(p) {
    if (p.facility === 'tokamak') {
      camera.yaw = 2.35; camera.pitch = 0.44;
      camera.distance = Math.max(10.0, (p.majorRadiusM + p.minorRadiusM * 1.9) * 2.95);
      camera.target = [0, -0.35, 0];
    } else if (p.facility === 'stellarator') {
      camera.yaw = 2.35; camera.pitch = 0.56;
      camera.distance = Math.max(15.0, (p.majorRadiusM + p.minorRadiusM * 2.2) * 2.95);
      camera.target = [0, -0.2, 0];
    } else if (p.facility === 'accelerator') {
      camera.yaw = 2.45; camera.pitch = 0.52;
      camera.distance = 17.5;
      camera.target = [0, -0.2, 0];
    } else if (p.facility === 'rbmk') {
      camera.yaw = 2.35; camera.pitch = 0.26;
      camera.distance = 25.5;
      camera.target = [0.0, 1.4, 0];
    } else if (p.facility === 'msr') {
      camera.yaw = 2.35; camera.pitch = 0.28;
      camera.distance = 10.6;
      camera.target = [-0.35, -0.1, 0];
    }
  }

  function resolveUnifiedTierCounts(tierId) {
    if (tierId === 'mobile-compact') return { tracers: 256, beam: 1024 };
    if (tierId === 'balanced') return { tracers: 512, beam: 2048 };
    if (tierId === 'workstation') return { tracers: 1024, beam: 4096 };
    return { tracers: 2048, beam: 8192 };
  }

  function createSessionForConfig(cfg) {
    const tierCounts = resolveUnifiedTierCounts(fidelityCfg.id);
    if (cfg.facility === 'tokamak') {
      return createTokamakFusionSessionWebGpu(device, { tracerCount: tierCounts.tracers, ...cfg });
    }
    if (cfg.facility === 'stellarator') {
      return createStellaratorFusionSessionWebGpu(device, { tracerCount: tierCounts.tracers, ...cfg });
    }
    if (cfg.facility === 'accelerator') {
      return createParticleAcceleratorSessionWebGpu(device, { particleCount: tierCounts.beam, ...cfg });
    }
    if (cfg.facility === 'rbmk') {
      return createRbmkFissionDynamicsSessionWebGpu(device, { ...cfg });
    }
    return createThoriumMsrSessionWebGpu(device, { ...cfg });
  }

  function isMagneticFacility(fac) {
    return fac === 'tokamak' || fac === 'stellarator' || fac === 'accelerator';
  }

  function buildUnifiedMachineSummary(fac, sess) {
    const tel = sess?.getTelemetry?.() || {};
    const st = sess?.getStateParams?.() || {};
    const world = sess?.getWorld?.();
    const isMag = isMagneticFacility(fac);
    const yield316MPa = Math.max(1.0, (getUnifiedMaterialRow('316LN')?.yieldPa || 337.7e6) * 1e-6);
    const yieldZrMPa = Math.max(1.0, (getUnifiedMaterialRow('Zr2.5Nb')?.yieldPa || 229.3e6) * 1e-6);
    const yieldHastelloyMPa = Math.max(1.0, (getUnifiedMaterialRow('HastelloyN')?.yieldPa || 205.9e6) * 1e-6);
    const breachM2 = Number(tel.breachAreaM2 ?? 0);
    let rawStressRatio = 0;
    if (fac === 'rbmk') {
      rawStressRatio = Math.max(
        Number(tel.outerCasingVonMisesMPa ?? 0) / yield316MPa,
        Number(tel.zrTubeVonMisesMPa ?? 0) / yieldZrMPa
      );
    } else if (fac === 'msr') {
      rawStressRatio = Number(tel.vesselVonMisesMPa ?? 0) / yieldHastelloyMPa;
    } else {
      const stressMPa = Math.max(
        Number(tel.vesselVonMisesMPa ?? 0),
        Number(tel.collarVonMisesMPa ?? 0)
      );
      rawStressRatio = stressMPa / yield316MPa;
    }
    const peakStressRatio = Math.min(2.5, rawStressRatio);
    const qFrac = Number(tel.scQuenchFrac ?? (tel.scQuenched ? 1.0 : 0.0));
    const maxWallK = Number(tel.divertorTempK ?? tel.collimatorTempK ?? tel.vesselTempK ?? tel.coreTempK ?? 300.0);
    return {
      isMagneticMachine: isMag,
      elementCount: world?.solidElemCount || 0,
      biotSavartFieldT: Number(tel.toroidalFieldB0T ?? tel.dipoleFieldT ?? 0),
      coilCurrentKA: Number(tel.coil0CurrentKA ?? 0),
      quenchedFraction: qFrac,
      storedMagneticEnergyMJ: Number(tel.scMagEnergyMJ ?? 0),
      maxElementTempK: isMag ? Number(tel.coil0TempK ?? 4.2) : maxWallK,
      peakStressRatio,
      cryoCoolPowerFrac: Number.isFinite(st.cryoCoolPowerFrac) ? st.cryoCoolPowerFrac : 1.0,
      statusLabel: isMag
        ? (qFrac > 0.05 ? 'QUENCHING' : (peakStressRatio > 0.95 ? 'HIGH STRESS' : 'SUPERCONDUCTING'))
        : (breachM2 > 0.05 ? `RUPTURED (${breachM2.toFixed(1)} m²)` : (peakStressRatio > 0.95 ? 'HIGH STRESS' : 'INTACT'))
    };
  }

  let session = createSessionForConfig(initialCfg);
  if (initialCfg.autoTriggerAz5 && typeof session.triggerAz5Scram === 'function') {
    session.triggerAz5Scram();
  }
  operatorTargetFieldT = Number(initialCfg.toroidalFieldB0T ?? initialCfg.dipoleFieldT ?? 0);
  fitCameraToPreset(initialCfg);

  function rebuildActiveSessionWithPatch(patch = {}) {
    const basePreset = PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0];
    const prevSt = session?.getStateParams?.() || {};
    const nextCfg = { ...basePreset, ...prevSt, ...patch, facility: activeFacility };
    if (activeFacility === 'accelerator' && patch.species !== undefined) {
      const prevSp = String(prevSt.species || basePreset.species || '').toLowerCase();
      const nextSp = String(patch.species).toLowerCase();
      const wasLepton = prevSp === ACCELERATOR_SPECIES.ELECTRON;
      const isLepton = nextSp === ACCELERATOR_SPECIES.ELECTRON;
      if (isLepton !== wasLepton) {
        const defs = isLepton
          ? { bendingRadiusM: 3096.175, dipoleFieldT: 0.1126, quadGradientTM: 4.5, rfVoltageMV: 4200.0 }
          : { bendingRadiusM: 2803.95, dipoleFieldT: 8.33, quadGradientTM: 220.0, rfVoltageMV: 16.0 };
        if (patch.bendingRadiusM === undefined) nextCfg.bendingRadiusM = defs.bendingRadiusM;
        if (patch.dipoleFieldT === undefined) nextCfg.dipoleFieldT = defs.dipoleFieldT;
        if (patch.quadGradientTM === undefined) nextCfg.quadGradientTM = defs.quadGradientTM;
        if (patch.rfVoltageMV === undefined) nextCfg.rfVoltageMV = defs.rfVoltageMV;
      }
    }
    const oldSess = session;
    historyA.length = 0; historyB.length = 0; historyC.length = 0; historyD.length = 0; lawsonTrail.length = 0;
    latestSample = new Float32Array(0);
    session = createSessionForConfig(nextCfg);
    scheduleSessionDispose(oldSess);
    operatorTargetFieldT = Number(nextCfg.toroidalFieldB0T ?? nextCfg.dipoleFieldT ?? 0);
    rebuildControlsUi();
    syncUrlState();
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
  }

  function syncUrlState() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('facility', activeFacility);
      u.searchParams.set('preset', activePresetId);
      if (!mainLights) u.searchParams.set('lights', '0'); else u.searchParams.delete('lights');
      if (!simulateMachineMaterials) u.searchParams.set('machine', '0'); else u.searchParams.delete('machine');
      if (fidelityScaleMode !== 'auto') u.searchParams.set('fidelity', fidelityScaleMode); else u.searchParams.delete('fidelity');
      if (activeFacility === 'tokamak') {
        const st = session.getStateParams();
        u.searchParams.set('fuel', st.fuel);
        u.searchParams.set('B0', st.toroidalFieldB0T.toFixed(1));
        u.searchParams.set('Ip', st.plasmaCurrentMA.toFixed(1));
      } else {
        u.searchParams.delete('fuel'); u.searchParams.delete('B0'); u.searchParams.delete('Ip');
      }
      window.history.replaceState(null, '', u.toString());
    } catch {}
  }

  // ---- Dynamic Facility Control Builder ----

  function makeSlider(labelText, id, min, max, step, val, fmt, onChange) {
    const row = document.createElement('div');
    row.className = 'ctrl-row';
    const head = document.createElement('div');
    head.className = 'ctrl-head';
    const sp = document.createElement('span'); sp.textContent = labelText;
    const b = document.createElement('b'); b.id = `val-${id}`; b.textContent = fmt(val);
    head.append(sp, b);
    const inp = document.createElement('input');
    inp.type = 'range'; inp.id = `ctrl-${id}`;
    inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(val);
    const handler = () => {
      const v = Number(inp.value);
      b.textContent = fmt(v);
      onChange(v);
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    };
    inp.addEventListener('input', handler);
    inp.addEventListener('change', handler);
    row.append(head, inp);
    return row;
  }

  function makeSelect(labelText, id, options, val, onChange) {
    const row = document.createElement('div');
    row.className = 'ctrl-row';
    const head = document.createElement('div'); head.className = 'ctrl-head';
    const sp = document.createElement('span'); sp.textContent = labelText;
    head.append(sp);
    const sel = document.createElement('select'); sel.id = `ctrl-${id}`;
    for (const [ov, ol] of options) {
      const o = document.createElement('option'); o.value = ov; o.textContent = ol;
      if (ov === val) o.selected = true;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => {
      onChange(sel.value);
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    });
    row.append(head, sel);
    return row;
  }

  function makeCheckbox(labelText, id, checked, onChange) {
    const lbl = document.createElement('label');
    lbl.className = 'chk-row';
    const sp = document.createElement('span'); sp.textContent = labelText;
    const inp = document.createElement('input');
    inp.type = 'checkbox'; inp.id = `ctrl-${id}`; inp.checked = Boolean(checked);
    inp.addEventListener('change', () => {
      onChange(Boolean(inp.checked));
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    });
    lbl.append(sp, inp);
    return lbl;
  }

  function rebuildControlsUi() {
    if (!controlsMountEl) return;
    controlsMountEl.innerHTML = '';
    const st = session.getStateParams();

    if (activeFacility === 'tokamak') {
      controlsMountEl.append(
        makeSelect('Fusion Fuel Channel (Gate 1 Q)', 'fuel', [
          [TOKAMAK_FUELS.DT, 'D + T → ⁴He + n (17.589 MeV)'],
          [TOKAMAK_FUELS.DD, 'D + D → ³He+n / T+p (3.651 MeV)'],
          [TOKAMAK_FUELS.DHe3, 'D + ³He → ⁴He + p (18.353 MeV)']
        ], st.fuel, (v) => session.setRuntimeParams({ fuel: v })),
        makeSlider('Toroidal Field B₀', 'b0', 0, 16, 0.1, st.toroidalFieldB0T, (v) => `${v.toFixed(1)} T`, (v) => {
          operatorTargetFieldT = v;
          session.setRuntimeParams({ toroidalFieldB0T: v });
        }),
        makeSlider('Plasma Current I_p', 'ip', 0, 24, 0.5, st.plasmaCurrentMA, (v) => `${v.toFixed(1)} MA`, (v) => session.setRuntimeParams({ plasmaCurrentMA: v })),
        makeSlider('Electron Density n_e', 'ne', 0.2, 3.5, 0.05, st.electronDensity1e20, (v) => `${v.toFixed(2)}×10²⁰`, (v) => session.setRuntimeParams({ electronDensity1e20: v })),
        makeSlider('Aux Heating (NBI+ECRH)', 'paux', 0, 150, 2, st.auxHeatingMW, (v) => `${Math.round(v)} MW`, (v) => session.setRuntimeParams({ auxHeatingMW: v })),
        makeSlider('3D Vessel Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; })
      );
    } else if (activeFacility === 'stellarator') {
      controlsMountEl.append(
        makeSelect('Fusion Fuel Channel (Gate 1 Q)', 'fuel', [
          [TOKAMAK_FUELS.DT, 'D + T → ⁴He + n (17.589 MeV)'],
          [TOKAMAK_FUELS.DD, 'D + D → ³He+n / T+p (3.651 MeV)'],
          [TOKAMAK_FUELS.DHe3, 'D + ³He → ⁴He + p (18.353 MeV)']
        ], st.fuel, (v) => session.setRuntimeParams({ fuel: v })),
        makeSlider('Modular Coil Field B₀', 'b0', 0, 12, 0.1, st.toroidalFieldB0T, (v) => `${v.toFixed(1)} T`, (v) => {
          operatorTargetFieldT = v;
          session.setRuntimeParams({ toroidalFieldB0T: v });
        }),
        makeSlider('Rotational Transform ι_edge', 'iota', 0.35, 1.75, 0.02, st.iotaEdge, (v) => v.toFixed(2), (v) => session.setRuntimeParams({ iotaEdge: v })),
        makeSlider('Helical Ripple ε_eff', 'ripple', 0.004, 0.10, 0.002, st.effectiveRippleEps, (v) => `${(v * 100).toFixed(1)}%`, (v) => session.setRuntimeParams({ effectiveRippleEps: v })),
        makeSlider('Aux ECRH Heating', 'paux', 0, 120, 2, st.auxHeatingMW, (v) => `${Math.round(v)} MW`, (v) => session.setRuntimeParams({ auxHeatingMW: v })),
        makeSlider('3D Twisted Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; })
      );
    } else if (activeFacility === 'accelerator') {
      const isLepton = String(st.species || '').toLowerCase() === ACCELERATOR_SPECIES.ELECTRON;
      controlsMountEl.append(
        makeSelect('Beam Particle Species', 'species', [
          [ACCELERATOR_SPECIES.PROTON, 'Protons (p⁺ + p⁺ · 938 MeV)'],
          [ACCELERATOR_SPECIES.ELECTRON, 'Electrons / Positrons (e⁻ + e⁺ · γ⁴)'],
          [ACCELERATOR_SPECIES.LEAD208, 'Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)']
        ], st.species, (v) => rebuildActiveSessionWithPatch({ species: v })),
        makeSlider('Dipole Field B', 'bdip', 0, isLepton ? 0.5 : 14, isLepton ? 0.0002 : 0.01, st.dipoleFieldT, (v) => `${isLepton || v < 1.0 ? v.toFixed(4) : v.toFixed(2)} T`, (v) => {
          operatorTargetFieldT = v;
          session.setRuntimeParams({ dipoleFieldT: v });
        }),
        makeSlider('FODO Quadrupole G (Focus)', 'quad', 0, isLepton ? 15 : 360, isLepton ? 0.25 : 5, st.quadGradientTM, (v) => `${isLepton || v < 20 ? v.toFixed(1) : Math.round(v)} T/m`, (v) => session.setRuntimeParams({ quadGradientTM: v })),
        makeSlider('Nb RF Cavity Voltage', 'vrf', 0, 4500, 2, st.rfVoltageMV, (v) => `${Math.round(v)} MV`, (v) => session.setRuntimeParams({ rfVoltageMV: v })),
        makeSlider('Dipole Magnet Quench', 'quench', 0, 100, 2, Math.round(st.dipoleQuenchFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ dipoleQuenchFrac: v / 100 })),
        makeCheckbox('Counter-Rotating Collisions (IP1/IP2)', 'collide', st.collidingMode, (v) => session.setRuntimeParams({ collidingMode: v }))
      );
    } else if (activeFacility === 'rbmk') {
      const rodBtnRow = document.createElement('div'); rodBtnRow.className = 'btn-row';
      const raiseBtn = document.createElement('button');
      raiseBtn.type = 'button'; raiseBtn.id = 'btn-rbmk-raise-rods'; raiseBtn.className = 'hdr-btn amber-btn';
      raiseBtn.textContent = '▲ Raise RR (−10%)';
      raiseBtn.addEventListener('click', () => {
        session.nudgeControlRods(-0.10);
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      const lowerBtn = document.createElement('button');
      lowerBtn.type = 'button'; lowerBtn.id = 'btn-rbmk-lower-rods'; lowerBtn.className = 'hdr-btn';
      lowerBtn.textContent = '▼ Lower RR (+10%)';
      lowerBtn.addEventListener('click', () => {
        session.nudgeControlRods(+0.10);
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      rodBtnRow.append(raiseBtn, lowerBtn);

      const az5Row = document.createElement('div'); az5Row.className = 'btn-row';
      const az5Btn = document.createElement('button');
      az5Btn.type = 'button'; az5Btn.id = 'btn-rbmk-az5'; az5Btn.className = 'hdr-btn danger-btn';
      az5Btn.textContent = '☢ PRESS AZ-5 EMERGENCY SCRAM';
      az5Btn.addEventListener('click', () => {
        session.triggerAz5Scram();
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      az5Row.appendChild(az5Btn);

      controlsMountEl.append(
        rodBtnRow,
        az5Row,
        makeSlider('Manual Rods (RR · Top)', 'rods', 0, 100, 1, Math.round((st.rrRodIns ?? st.rodInsertionFrac) * 100), (v) => `${Math.round(v)}%`, (v) => {
          session.setRuntimeParams({ autoRegulatorEnabled: false, rodInsertionFrac: v / 100 });
          const arChk = document.getElementById('ctrl-auto-reg');
          if (arChk) arChk.checked = false;
        }),
        makeSlider('Bottom Short Rods (USP)', 'usp-rods', 0, 100, 1, Math.round((st.uspRodIns ?? 0.28) * 100), (v) => `${Math.round(v)}%`, (v) => {
          session.setRuntimeParams({ uspInsertionFrac: v / 100 });
        }),
        makeCheckbox('Auto Power Regulator (LAC-LAR / AR)', 'auto-reg', st.autoRegulatorEnabled, (v) => session.setRuntimeParams({ autoRegulatorEnabled: v })),
        makeCheckbox('1986 Graphite-Tipped Rods (vs B₄C)', 'graphite-tips', st.graphiteTippedRods, (v) => session.setRuntimeParams({ graphiteTippedRods: v })),
        makeSlider('Left Loop MCPs (x < 0)', 'pumps-left', 0, 150, 5, Math.round((st.leftPumpFlowFrac ?? st.coolantPumpFlowFrac) * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ leftPumpFlowFrac: v / 100 })),
        makeSlider('Right Loop MCPs (x ≥ 0)', 'pumps-right', 0, 150, 5, Math.round((st.rightPumpFlowFrac ?? st.coolantPumpFlowFrac) * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ rightPumpFlowFrac: v / 100 })),
        makeSlider('Steam Condenser Temp', 'cond', 120, 540, 10, Math.round(st.condenserTempK), (v) => `${Math.round(v)} K`, (v) => session.setRuntimeParams({ condenserTempK: v })),
        makeSlider('3D Facility Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; }),
        makeCheckbox('Live 3D Transport Neutrons', 'rbmk-neutrons', showNeutrons, (v) => { showNeutrons = v; })
      );
    } else if (activeFacility === 'msr') {
      const btnRow = document.createElement('div'); btnRow.className = 'btn-row';
      const blkBtn = document.createElement('button');
      blkBtn.type = 'button'; blkBtn.id = 'btn-msr-blackout'; blkBtn.className = st.stationBlackout ? 'hdr-btn' : 'hdr-btn amber-btn';
      blkBtn.textContent = st.stationBlackout ? '⚡ Restore Power' : '⚡ Blackout';
      blkBtn.addEventListener('click', () => {
        if (session.getStateParams().stationBlackout) {
          session.setRuntimeParams({ stationBlackout: false, freezePlugCoolingOn: true, pumpFlowFrac: 1.0 });
        } else {
          session.triggerStationBlackout();
        }
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      const drainBtn = document.createElement('button');
      const blowerOn = st.freezePlugCoolingOn !== false;
      drainBtn.type = 'button'; drainBtn.id = 'btn-msr-drain'; drainBtn.className = blowerOn ? 'hdr-btn danger-btn' : 'hdr-btn';
      drainBtn.textContent = blowerOn ? '🔥 Melt Freeze Plug' : '❄ Refreeze Plug';
      drainBtn.addEventListener('click', () => {
        if (session.getStateParams().freezePlugCoolingOn !== false) {
          session.triggerFreezePlugDrain();
        } else {
          session.setRuntimeParams({ freezePlugCoolingOn: true });
        }
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      btnRow.append(blkBtn, drainBtn);

      controlsMountEl.append(
        btnRow,
        makeSlider('Grid Load Demand (HX)', 'gridload', 50, 900, 10, Math.round(st.gridLoadDemandMW), (v) => `${Math.round(v)} MWth`, (v) => session.setRuntimeParams({ gridLoadDemandMW: v })),
        makeSlider('FLiBe Salt Pump Flow', 'msrpump', 0, 150, 5, Math.round(st.pumpFlowFrac * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ pumpFlowFrac: v / 100 })),
        makeSlider('Online He ¹³⁵Xe Sparging', 'sparge', 0, 100, 5, Math.round(st.xeSpargeRate * 100), (v) => `${Math.round(v)}%`, (v) => session.setRuntimeParams({ xeSpargeRate: v / 100 })),
        makeSlider('3D Vessel Cutaway Arc', 'cutaway', 90, 360, 10, cutawayDeg, (v) => `${Math.round(v)}°`, (v) => { cutawayDeg = v; })
      );
    }
    rebuildMachineControlsUi();
  }

  function rebuildMachineControlsUi() {
    if (!machineMountEl) return;
    machineMountEl.innerHTML = '';
    const mSt = buildUnifiedMachineSummary(activeFacility, session);
    const isMag = mSt.isMagneticMachine;
    const autoTierLabel = (fidelityCfg.autoTier || fidelityCfg.id || 'balanced').toUpperCase();
    const world = session?.getWorld?.();
    const liveGridCells = world?.grid?.cellCount || 0;
    const hasScalableParticles = activeFacility === 'tokamak' || activeFacility === 'stellarator' || activeFacility === 'accelerator';
    const liveParticleLabel = activeFacility === 'accelerator'
      ? `${world?.beamParticleCount || 0} beam`
      : ((activeFacility === 'tokamak' || activeFacility === 'stellarator')
        ? `${world?.tracerCount || 0} α`
        : `${liveGridCells} cells`);
    if (capBadgeEl) {
      const tierBadge = hasScalableParticles
        ? (fidelityScaleMode === 'auto' ? `AUTO:${autoTierLabel}` : fidelityCfg.id.toUpperCase())
        : 'FIXED GRID';
      capBadgeEl.textContent = `${tierBadge} · ${liveParticleLabel} · ${mSt.elementCount} tri`;
    }

    const hwSummary = document.createElement('div');
    hwSummary.style.cssText = 'font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;';
    hwSummary.textContent = capProfile
      ? `PeerCompute: ${capProfile.summaryBadge}`
      : 'PeerCompute: Default WebGPU Profile';

    const probedAutoCfg = resolveNuclearFidelityConfig(capProfile, 'auto');
    const probedAutoLabel = (probedAutoCfg.autoTier || probedAutoCfg.id || 'balanced').toUpperCase();
    const autoCounts = resolveUnifiedTierCounts(probedAutoCfg.id);
    const scaleSel = hasScalableParticles
      ? makeSelect('PeerCompute Particle Fidelity', 'fidelity-scale', [
          ['auto', `Auto (${probedAutoLabel} · ${autoCounts.tracers} α / ${autoCounts.beam} Beam)`],
          ['mobile-compact', 'Mobile Compact (256 α · 1,024 Beam)'],
          ['balanced', 'Balanced (512 α · 2,048 Beam)'],
          ['workstation', 'Workstation High (1,024 α · 4,096 Beam)'],
          ['ultra', 'Ultra Max (2,048 α · 8,192 Beam)']
        ], fidelityScaleMode, (v) => {
          fidelityScaleMode = v;
          fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
          applyPreset(activePresetId);
        })
      : null;

    const machChk = makeCheckbox('⚡ Unified Machine Telemetry (ULG GPU)', 'machine-sim', simulateMachineMaterials, (v) => {
      simulateMachineMaterials = v;
      syncUrlState();
      rebuildMachineControlsUi();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
    });
    if (scaleSel) machineMountEl.append(hwSummary, scaleSel, machChk);
    else machineMountEl.append(hwSummary, machChk);

    if (activeFacility === 'msr' || activeFacility === 'rbmk') {
      const feaChk = makeCheckbox('✦ 3D Vessel Stress X-Ray Overlay', 'fea-stress-mesh', showFeaStressMesh, (v) => {
        showFeaStressMesh = v;
        showMachineOverlay = v;
      });
      machineMountEl.append(feaChk);
    } else {
      const ovlChk = makeCheckbox('✦ 3D Vessel Stress X-Ray Overlay', 'machine-overlay', showMachineOverlay, (v) => {
        showMachineOverlay = v;
        showFeaStressMesh = v;
      });
      machineMountEl.append(ovlChk);
    }

    if (simulateMachineMaterials && isMag) {
      machineMountEl.append(
        makeSlider('Cryo He Magnet Cooling', 'cryo-cool', 0, 150, 5, Math.round(mSt.cryoCoolPowerFrac * 100), (v) => `${Math.round(v)}%`, (v) => {
          session.setRuntimeParams({ cryoCoolPowerFrac: v / 100 });
        })
      );
      const qRow = document.createElement('div'); qRow.className = 'btn-row';
      const qBtn = document.createElement('button');
      qBtn.type = 'button'; qBtn.id = 'btn-machine-quench'; qBtn.className = 'hdr-btn danger-btn';
      qBtn.textContent = '⚡ Test Coil Quench';
      qBtn.addEventListener('click', () => {
        session.triggerCoilQuench?.();
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      const cBtn = document.createElement('button');
      cBtn.type = 'button'; cBtn.id = 'btn-machine-cool'; cBtn.className = 'hdr-btn';
      cBtn.textContent = '❄ Restore Cryo';
      cBtn.addEventListener('click', () => {
        session.restoreCryo?.();
        if (activeFacility === 'tokamak' || activeFacility === 'stellarator') {
          session.setRuntimeParams({ toroidalFieldB0T: operatorTargetFieldT });
        } else if (activeFacility === 'accelerator') {
          session.setRuntimeParams({ dipoleFieldT: operatorTargetFieldT, dipoleQuenchFrac: 0.0 });
        }
        rebuildControlsUi();
        updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      });
      qRow.append(qBtn, cBtn);
      machineMountEl.append(qRow);
    }

    const benchRow = document.createElement('div'); benchRow.className = 'btn-row';
    const benchBtn = document.createElement('button');
    benchBtn.type = 'button'; benchBtn.id = 'btn-peercompute-bench'; benchBtn.className = 'hdr-btn';
    benchBtn.textContent = capProfile?.benchmark?.overallScore
      ? `⚡ Re-Benchmark (Score ${Math.round(capProfile.benchmark.overallScore)})`
      : '⚡ Benchmark GPU (PeerCompute)';
    benchBtn.addEventListener('click', async () => {
      benchBtn.disabled = true;
      benchBtn.textContent = 'Benchmarking…';
      try {
        capProfile = await runUlgCapabilityBenchmark({ force: true });
        fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
        applyPreset(activePresetId);
      } catch {
        benchBtn.disabled = false;
        benchBtn.textContent = '⚡ Benchmark GPU';
      }
    });
    benchRow.appendChild(benchBtn);
    machineMountEl.append(benchRow);
  }

  function renderLegendsAndHeaders() {
    const meta = FACILITY_META[activeFacility];
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('nuc-presets-heading', meta.presetsTitle);
    setT('nuc-controls-heading', meta.controlsTitle);
    setT('nuc-stage-hint', meta.hint);
    setT('scope1-title', meta.scope1Title);
    setT('scope2-title', meta.scope2Title);
    setT('kv-title', `${meta.label} Telemetry`);
    const fillLegend = (id, items) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = items.map(([c, t]) => `<span><i class="lg-dot" style="background:${c};"></i>${t}</span>`).join('');
    };
    fillLegend('scope1-legend', meta.scope1Legend);
    fillLegend('scope2-legend', meta.scope2Legend);

    for (const btn of facTabsEl?.querySelectorAll('.fac-btn') || []) {
      btn.classList.toggle('active', btn.dataset.facility === activeFacility);
    }

    if (presetListEl) {
      presetListEl.innerHTML = '';
      for (const p of NUCLEAR_PRESETS.filter((x) => x.facility === activeFacility)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mode-btn' + (p.id === activePresetId ? ' active' : '');
        btn.dataset.preset = p.id;
        btn.innerHTML = `<span>${p.name}</span><small>${p.tag}</small>`;
        btn.addEventListener('click', () => applyPreset(p.id));
        presetListEl.appendChild(btn);
      }
    }
    const p = PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0];
    if (presetDescEl) presetDescEl.textContent = p.summary;
    if (presetPillEl) presetPillEl.innerHTML = `${p.name} <span class="pill-tag">${p.tag}</span>`;
  }

  function applyPreset(presetId) {
    const p = PRESET_BY_ID.get(presetId) || NUCLEAR_PRESETS[0];
    activeFacility = p.facility;
    activePresetId = p.id;
    if (p.cutawayDeg !== undefined) cutawayDeg = p.cutawayDeg;
    const oldSess = session;
    historyA.length = 0; historyB.length = 0; historyC.length = 0; historyD.length = 0; lawsonTrail.length = 0;
    latestSample = new Float32Array(0);
    session = createSessionForConfig(p);
    scheduleSessionDispose(oldSess);
    if (p.autoTriggerAz5 && typeof session.triggerAz5Scram === 'function') {
      session.triggerAz5Scram();
    }
    operatorTargetFieldT = Number(p.toroidalFieldB0T ?? p.dipoleFieldT ?? 0);
    fitCameraToPreset(p);
    renderLegendsAndHeaders();
    rebuildControlsUi();
    syncUrlState();
    updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
  }

  function setFacility(facId) {
    if (!NUCLEAR_FACILITIES.includes(facId)) return;
    const first = NUCLEAR_PRESETS.find((p) => p.facility === facId);
    if (first) applyPreset(first.id);
  }

  for (const btn of facTabsEl?.querySelectorAll('.fac-btn') || []) {
    btn.addEventListener('click', () => setFacility(btn.dataset.facility));
  }

  // ---- Telemetry & Scope Updater for All 5 Facilities ----

  function setKvRows(rows, tel = null) {
    if (!kvGridEl) return;
    const allRows = [...rows];
    if (simulateMachineMaterials) {
      const mt = buildUnifiedMachineSummary(activeFacility, session);
      if (mt.isMagneticMachine) {
        allRows.push(
          ['ULG Unified SC Circuit', `${mt.biotSavartFieldT.toFixed(2)} T · ${mt.coilCurrentKA.toFixed(1)} kA (${mt.elementCount.toLocaleString()} shell el)`],
          ['Magnet State / Quench', `${mt.statusLabel} · ${(mt.quenchedFraction * 100).toFixed(0)}% Q · ${mt.storedMagneticEnergyMJ.toFixed(1)} MJ`],
          ['Cryo Coil T / Shell σ', `${mt.maxElementTempK.toFixed(1)} K · ${(mt.peakStressRatio * 100).toFixed(0)}% σ_y`]
        );
      } else {
        allRows.push(
          ['ULG Unified Shell', `${mt.statusLabel} · ${mt.elementCount.toLocaleString()} GPU elements`],
          ['Max Wall Temp / Hoop σ', `${Math.round(mt.maxElementTempK)} K · ${(mt.peakStressRatio * 100).toFixed(0)}% σ_y`]
        );
      }
    }
    const tLive = tel || session.getTelemetry?.();
    if (tLive) {
      if (tLive.hasGpuTelemetry && Number(tLive.mpmActiveParticles) > 0) {
        const mPts = Math.round(Number(tLive.mpmActiveParticles) || 0);
        const mFrac = Math.round(Number(tLive.mpmFracturedCount) || 0);
        const mMeltKg = Number(tLive.mpmMoltenMassKg) || 0;
        const mTempK = Math.round(Number(tLive.mpmMaxTempK) || 0);
        const meltLabel = mMeltKg >= 1000 ? `${(mMeltKg * 1e-3).toFixed(2)} t` : `${mMeltKg.toFixed(1)} kg`;
        allRows.push([
          'GPU MLS-MPM Solid/Melt',
          `${mPts.toLocaleString()} pts · ${mFrac} frac · ${meltLabel} melt · ${mTempK} K`
        ]);
      } else {
        allRows.push(['GPU MLS-MPM Solid/Melt', 'Pending GPU…']);
      }
    }
    kvGridEl.innerHTML = allRows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join('');
  }

  function updateTelemetryUi(tel, { recordHistory = true } = {}) {
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('hud-fps', String(Math.round(fpsVal)));
    const chip = document.getElementById('hud-mhd-chip');

    if (activeFacility === 'tokamak') {
      setT('hud-lbl-1', 'P_fus'); setT('hud-val-1', `${tel.fusionPowerMW.toFixed(1)} MW`);
      setT('hud-lbl-2', 'Q'); setT('hud-val-2', tel.fusionGainQ.toFixed(2));
      setT('hud-lbl-3', 'T_i'); setT('hud-val-3', `${tel.coreTempKev.toFixed(1)} keV`);
      if (chip) {
        if (tel.B0 < 0.05) { chip.textContent = 'UNCONFINED (B₀=0)'; chip.dataset.state = 'danger'; }
        else if (tel.kinkUnstable || tel.greenwaldUnstable) { chip.textContent = `MHD DISRUPTION (q₉₅=${tel.q95.toFixed(2)})`; chip.dataset.state = 'danger'; }
        else if (tel.ignited) { chip.textContent = `🔥 IGNITED (Q=${tel.fusionGainQ.toFixed(1)})`; chip.dataset.state = 'ignited'; }
        else { chip.textContent = `H-MODE STABLE (q₉₅=${tel.q95.toFixed(2)})`; chip.dataset.state = 'stable'; }
      }
      setKvRows([
        ['Reaction', tel.fuelReactionLabel],
        ['Gate 1 Q-Value', `${tel.qValueMeV.toFixed(3)} MeV`],
        ['Fusion Power', `${tel.fusionPowerMW.toFixed(1)} MW (α ${tel.alphaPowerMW.toFixed(1)})`],
        ['Gain Q / Lawson', `Q=${tel.fusionGainQ.toFixed(2)} · ${(tel.lawsonTriple / 1e21).toFixed(2)}e21`],
        ['MHD τ_E / β', `${tel.tauES.toFixed(2)} s · β=${tel.betaPct.toFixed(2)}%`],
        ['MHD q_95 / n_G', `${tel.q95.toFixed(2)} · n/n_G=${tel.greenwaldFraction.toFixed(2)}`],
        ['GPU Confinement', `${(tel.confinementFrac * 100).toFixed(1)}% (Banana ${(tel.trappedBananaFrac * 100).toFixed(1)}%)`],
        ['W Divertor (Z=74)', `${Math.round(tel.divertorTempK)} K / ${Math.round(tel.divertorMeltTempK)} K`],
        ['W Impurity f_W', `${(tel.tungstenImpurityFrac * 1e4).toFixed(2)}×10⁻⁴`],
        ['⁶Li Tritium TBR', tel.tritiumBreedingRatio > 0 ? `TBR = ${tel.tritiumBreedingRatio.toFixed(2)}` : 'Aneutronic']
      ], tel);
      if (recordHistory) {
        lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
        if (lawsonTrail.length > 60) lawsonTrail.shift();
      }
      drawTokamakPoloidalScope(scope1Canvas, session.getEquilibrium(), tel, latestSample);
      drawLawsonScope(scope2Canvas, tel, lawsonTrail);
    } else if (activeFacility === 'stellarator') {
      setT('hud-lbl-1', 'P_fus'); setT('hud-val-1', `${tel.fusionPowerMW.toFixed(1)} MW`);
      setT('hud-lbl-2', 'ι_edge'); setT('hud-val-2', `${tel.iotaEdge.toFixed(2)} (I_p=0)`);
      setT('hud-lbl-3', 'T_i'); setT('hud-val-3', `${tel.coreTempKev.toFixed(1)} keV`);
      if (chip) {
        if (tel.B0 < 0.05) { chip.textContent = 'UNCONFINED (B₀=0)'; chip.dataset.state = 'danger'; }
        else if (tel.ignited) { chip.textContent = `🔥 IGNITED STEADY-STATE`; chip.dataset.state = 'ignited'; }
        else { chip.textContent = `I_p=0 DISRUPTION-FREE (N_p=${tel.fieldPeriods})`; chip.dataset.state = 'stable'; }
      }
      setKvRows([
        ['Field Periods / Island', `N_p=${tel.fieldPeriods} · ${tel.islandOrder} Divertor`],
        ['Toroidal Current I_p', `0.00 MA (100% External Coils)`],
        ['Rotational Transform', `ι_edge=${tel.iotaEdge.toFixed(2)} (ι₂/₃=${tel.iotaTwoThirds.toFixed(2)})`],
        ['Helical Ripple ε_eff', `${(tel.effectiveRippleEps * 100).toFixed(2)}% (QI f=${tel.qiOptimizationFactor.toFixed(2)})`],
        ['Fusion Power / Q', `${tel.fusionPowerMW.toFixed(1)} MW · Q=${tel.fusionGainQ.toFixed(2)}`],
        ['3D MHD τ_E / β', `${tel.tauES.toFixed(2)} s · β=${tel.betaPct.toFixed(2)}%`],
        ['Sudo Density n/n_S', `${tel.sudoFraction.toFixed(2)} (n_S=${tel.sudoLimit1e20.toFixed(2)}e20)`],
        ['GPU Confinement', `${(tel.confinementFrac * 100).toFixed(1)}% (Trap ${(tel.trappedHelicalFrac * 100).toFixed(1)}%)`],
        ['Island Divertor T', `${Math.round(tel.divertorTempK)} K (${tel.divertorHeatFluxMWm2.toFixed(1)} MW/m²)`]
      ], tel);
      if (recordHistory) {
        lawsonTrail.push([tel.coreTempKev, tel.lawsonTriple]);
        if (lawsonTrail.length > 60) lawsonTrail.shift();
      }
      drawStellaratorPoincareScope(scope1Canvas, session.getEquilibrium(), tel, latestSample);
      drawLawsonScope(scope2Canvas, tel, lawsonTrail);
    } else if (activeFacility === 'accelerator') {
      setT('hud-lbl-1', '√s'); setT('hud-val-1', `${tel.comEnergyTeV >= 1 ? `${tel.comEnergyTeV.toFixed(2)} TeV` : `${(tel.comEnergyTeV * 1e3).toFixed(1)} GeV`}`);
      setT('hud-lbl-2', 'γ'); setT('hud-val-2', tel.gamma > 1000 ? `${(tel.gamma / 1000).toFixed(1)}k` : tel.gamma.toFixed(1));
      setT('hud-lbl-3', 'ΔE_sync'); setT('hud-val-3', tel.syncLossMeVPerTurn >= 1 ? `${tel.syncLossMeVPerTurn.toFixed(0)} MeV` : `${(tel.syncLossMeVPerTurn * 1e3).toFixed(2)} keV`);
      if (chip) {
        if (!tel.fodoStable || tel.dipoleQuenchFrac > 0.25 || tel.beamSurvivalFrac < 0.45) {
          chip.textContent = tel.dipoleQuenchFrac > 0.25 ? 'DIPOLE QUENCH / BEAM DUMP' : 'FODO DEFOCUSED';
          chip.dataset.state = 'danger';
        } else if (tel.syncLossMeVPerTurn > 100) {
          chip.textContent = 'SYNCHROTRON γ⁴ RADIATING';
          chip.dataset.state = 'ignited';
        } else {
          chip.textContent = `FODO LOCKED (Q_β=${tel.betatronTuneQ.toFixed(1)})`;
          chip.dataset.state = 'stable';
        }
      }
      const apMmDisp = Math.round(Number(tel.pipeApertureMm) || 22);
      setT('scope1-title', `Transverse Beam (x, y) & ±${apMmDisp} mm Aperture`);
      const bFmt = tel.effectiveDipoleT < 1 ? tel.effectiveDipoleT.toFixed(4) : tel.effectiveDipoleT.toFixed(2);
      setKvRows([
        ['Beam Species', tel.speciesLabel],
        ['Beam Energy / √s', `${tel.beamEnergyTeV >= 1 ? `${tel.beamEnergyTeV.toFixed(2)} TeV` : `${tel.beamEnergyGeV.toFixed(1)} GeV`} · √s=${tel.comEnergyTeV.toFixed(2)} TeV`],
        ['Lorentz γ / β', `γ = ${Math.round(tel.gamma).toLocaleString()} · β = ${tel.beta.toFixed(6)}`],
        ['Magnetic Rigidity Bρ', `${tel.rigidityTm.toFixed(1)} T·m (B=${bFmt} T)`],
        ['Larmor ΔE / Turn', `${tel.syncLossMeVPerTurn >= 1 ? `${tel.syncLossMeVPerTurn.toFixed(1)} MeV` : `${(tel.syncLossMeVPerTurn * 1e3).toFixed(2)} keV`} (${tel.syncPowerMW.toFixed(2)} MW)`],
        ['FODO Tune Q_β / G', `Q_β=${tel.betatronTuneQ.toFixed(2)} · G=${tel.quadGradientTM < 20 ? tel.quadGradientTM.toFixed(1) : Math.round(tel.quadGradientTM)} T/m`],
        ['IP Luminosity ℒ', tel.effectiveLuminosityCm2S > 0 ? `${tel.effectiveLuminosityCm2S.toExponential(2)} cm⁻²s⁻¹` : '0 (No Collisions)'],
        ['Stored Beam Energy', `${tel.storedEnergyMJ.toFixed(1)} MJ · f_rev=${(tel.fRevHz / 1e3).toFixed(2)} kHz`],
        ['GPU Beam Survival', `${(tel.beamSurvivalFrac * 100).toFixed(1)}% (Turns ${tel.meanTurns.toFixed(1)})`],
        ['W Collimator Temp', `${Math.round(tel.collimatorTempK)} K / ${Math.round(tel.collimatorMeltTempK)} K`]
      ], tel);
      if (recordHistory) {
        historyA.push(tel.beamSurvivalFrac * 100);
        historyB.push(Math.min(100, Math.log10(1 + tel.syncLossMeVPerTurn) * 28));
        historyC.push(Math.min(100, tel.rmsEmittanceNorm * 100));
        if (historyA.length > 60) { historyA.shift(); historyB.shift(); historyC.shift(); }
      }
      drawAcceleratorBeamScope(scope1Canvas, tel, latestSample);
      drawMultiTraceScope(scope2Canvas, [
        { values: historyA, min: 0, max: 100, color: '#38bdf8' },
        { values: historyB, min: 0, max: 100, color: '#facc15' },
        { values: historyC, min: 0, max: 100, color: '#56f0b8' }
      ], 'Survival % · Log Sync Rad · Emittance');
    } else if (activeFacility === 'rbmk') {
      setT('hud-lbl-1', 'P_th'); setT('hud-val-1', `${Math.round(tel.thermalPowerMW)} MWth`);
      setT('hud-lbl-2', 'ρ'); setT('hud-val-2', `${tel.reactivityDollars >= 0 ? '+' : ''}$${tel.reactivityDollars.toFixed(2)}`);
      setT('hud-lbl-3', 'Rods'); setT('hud-val-3', `${Math.round(tel.rodInsertionFrac * 100)}% in`);
      // Keep live slider & AR checkbox synced as AZ-5, LAC-LAR, or ▲/▼ Raise/Lower buttons move the control rods!
      const rodSlider = document.getElementById('ctrl-rods');
      const rodValEl = document.getElementById('val-rods');
      const arChk = document.getElementById('ctrl-auto-reg');
      const rodPct = Math.round(tel.rodInsertionFrac * 100);
      if (rodSlider && document.activeElement !== rodSlider) rodSlider.value = String(rodPct);
      if (rodValEl) rodValEl.textContent = `${rodPct}%${tel.rodsJammed ? ' JAM' : ''}`;
      if (arChk) arChk.checked = Boolean(tel.autoRegulatorEnabled);
      if (chip) {
        if (tel.elenaBlownOff) { chip.textContent = '💥 ELENA LID BLOWOFF / RUPTURE'; chip.dataset.state = 'danger'; }
        else if (tel.promptCritical) { chip.textContent = `☢ PROMPT CRITICAL (+$${tel.reactivityDollars.toFixed(2)})`; chip.dataset.state = 'danger'; }
        else if (tel.az5Triggered) { chip.textContent = 'AZ-5 SCRAM INSERTING'; chip.dataset.state = 'ignited'; }
        else if (!tel.autoRegulatorEnabled) { chip.textContent = `MANUAL RODS (${Math.round(tel.electricalPowerMWe)} MWe)`; chip.dataset.state = 'ignited'; }
        else { chip.textContent = `STEAM CYCLE (${Math.round(tel.electricalPowerMWe)} MWe)`; chip.dataset.state = 'stable'; }
      }
      const elenaDeg = Math.round(((Number(tel.elenaTiltRad) || 0) * 180) / Math.PI);
      const capState = tel.elenaBlownOff
        ? `BLASTED (${elenaDeg}° tilt, ${tel.elenaDisplacementY.toFixed(1)} m)`
        : ((tel.capHopHeightM || 0) > 0.02 ? `⚠ CAPS HOPPING (${Math.round(tel.capHopHeightM * 100)} cm)` : 'INTACT (0° seated)');
      setKvRows([
        ['3D Core PDE Grid', `${tel.coreCellCount || 1000} cells · L/R ${Math.round((tel.leftPowerFrac ?? 0.5) * 100)}/${Math.round((1 - (tel.leftPowerFrac ?? 0.5)) * 100)}% · Bot ${(tel.axialPeakRatio || 1.0).toFixed(2)}×`],
        ['Thermal / K-1000 MWe', `${Math.round(tel.thermalPowerMW)} MWth · ${Math.round(tel.electricalPowerMWe)} MWe (${Math.round(tel.turbineRpm || 0)} RPM)`],
        ['Reactivity ρ ($)', `${tel.reactivityDollars >= 0 ? '+' : ''}$${tel.reactivityDollars.toFixed(2)} (Void +$${tel.rhoVoidDollars.toFixed(2)})`],
        ['4 Rod Banks (ORM)', `RR ${Math.round((tel.rrRodIns ?? tel.rodInsertionFrac) * 100)}% · USP ${Math.round((tel.uspRodIns ?? 0) * 100)}% · AR ${Math.round((tel.arRodIns ?? 0) * 100)}% (${tel.ormRods}/211)`],
        ['AZ-5 Graphite Tip', `${tel.graphiteTippedRods ? '1986 Tip' : 'Safe B₄C'} · AZ5 ${Math.round((tel.az5RodIns ?? 0) * 100)}%${tel.rodsJammed ? ' JAM!' : ''}`],
        ['Elena Shield (MLS-MPM)', capState],
        ['2-Loop MCPs & FVM', `L ${Math.round((tel.leftPumpFlowFrac ?? 1) * 100)}% · R ${Math.round((tel.rightPumpFlowFrac ?? 1) * 100)}% · ${(tel.fvmCellCount || tel.flowParticleCount || 2000).toLocaleString()} GPU cells`],
        ['Steam Drum / Hall Steam', `${tel.steamPressureMPa.toFixed(2)} MPa · ${(tel.hallSteamMassKg || 0).toFixed(1)} kg hall · ${(tel.voidFractionEffective * 100).toFixed(0)}% void`],
        ['Fuel / Graphite Temp', `${Math.round(tel.fuelTempK)} K / ${Math.round(tel.graphiteTempK)} K`],
        ['Xe-135 / H₂ / Shell FSI', `${tel.xenonNorm.toFixed(2)}× Xe · ${tel.hydrogenKg.toFixed(0)} kg H₂ · ${tel.rupturedChannels || 0}/${tel.shellElementCount || 1240} rupt`]
      ], tel);
      const skala = session.getSkalaSnapshot?.();
      if (skala) {
        drawRbmkSkalaCoreMapScope(scope1Canvas, skala, tel);
        drawRbmkAxialProfileScope(scope2Canvas, skala, tel);
      }
    } else if (activeFacility === 'msr') {
      setT('hud-lbl-1', 'P_th'); setT('hud-val-1', `${Math.round(tel.thermalPowerMW)} MWth`);
      setT('hud-lbl-2', 'T_salt'); setT('hud-val-2', `${Math.round(tel.saltTempK)} K`);
      setT('hud-lbl-3', 'P_atm'); setT('hud-val-3', `${tel.pressureMPa.toFixed(3)} MPa`);
      if (chip) {
        if (tel.freezePlugMelted) {
          chip.textContent = tel.frozenFraction > 0.25 ? '❄ SOLIDIFIED SAFE IN DUMP TANK' : `⬇ FREEZE-PLUG DRAIN (${(tel.drainedFraction * 100).toFixed(0)}%)`;
          chip.dataset.state = 'ignited';
        } else if (tel.stationBlackout) {
          chip.textContent = `⚡ BLACKOUT · PLUG ${Math.round(tel.freezePlugTempK)}/${FLIBE_MELT_TEMP_K}K`;
          chip.dataset.state = 'danger';
        } else {
          chip.textContent = `WALK-AWAY SAFE (α_T=−6.8 pcm/K)`;
          chip.dataset.state = 'stable';
        }
      }
      setKvRows([
        ['Breeding Chain', tel.breedingChain],
        ['Gate 1 ²³³U Fission Q', `${tel.qValueMeV.toFixed(2)} MeV · BR = ${tel.breedingRatio.toFixed(2)}`],
        ['Thermal / Brayton MWe', `${Math.round(tel.thermalPowerMW)} MWth · ${Math.round(tel.electricalPowerMWe)} MWe`],
        ['FLiBe Salt Temp / Margin', `${Math.round(tel.saltTempK)} K (${FLIBE_MELT_TEMP_K}–${FLIBE_BOIL_TEMP_K} K)`],
        ['Operating Pressure', `${tel.pressureMPa.toFixed(3)} MPa (1.0 atm — Zero Steam Boom!)`],
        ['Reactivity / k_eff', `${tel.reactivityPcm >= 0 ? '+' : ''}${Math.round(tel.reactivityPcm)} pcm · k_eff=${tel.kEff.toFixed(4)}`],
        ['Freeze Plug (FVM Darcy)', `${Math.round(tel.freezePlugTempK)} K · Plug ${Math.round((tel.plugIntactFrac ?? 1) * 100)}% ${tel.freezePlugMelted ? '(MELTED)' : '(SOLID)'}`],
        ['FVM Core/Dump/Solid', `Core ${(tel.coreSaltFraction * 100).toFixed(0)}% · Dump ${(tel.drainedFraction * 100).toFixed(0)}% · Solid ${(tel.frozenFraction * 100).toFixed(0)}%`],
        ['He-Sparged ¹³⁵Xe', `${tel.xenonNorm.toFixed(3)}× (Zero Xenon Pit!)`],
        ['²³²Th / ²³³Pa / ²³³U', `${Math.round(tel.th232InventoryKg)} / ${tel.pa233InventoryKg.toFixed(1)} / ${Math.round(tel.u233InventoryKg)} kg`]
      ], tel);
      if (recordHistory) {
        historyA.push(tel.saltTempK);
        historyB.push(tel.thermalPowerMW);
        historyC.push(tel.coreSaltFraction * 100);
        historyD.push((tel.kEff || 0) * 100);
        if (historyA.length > 60) { historyA.shift(); historyB.shift(); historyC.shift(); historyD.shift(); }
      }
      drawMultiTraceScope(scope1Canvas, [
        { values: historyA, min: 550, max: 1300, color: '#fb923c' },
        { values: historyB, min: 0, max: 950, color: '#56f0b8' }
      ], 'Salt Temp (550..1300 K) & Power (MWth)', (FLIBE_MELT_TEMP_K - 550) / 750, `${Math.round(FLIBE_MELT_TEMP_K)} K Melt`);
      drawMultiTraceScope(scope2Canvas, [
        { values: historyC, min: 0, max: 100, color: '#56f0b8' },
        { values: historyC.map((v) => 100 - v), min: 0, max: 100, color: '#facc15' },
        { values: historyD, min: 0, max: 120, color: '#c084fc' }
      ], 'GPU Core Salt % vs Dump Tank % & k_eff');
    }
  }

  // ---- Header, Modal, Mobile Drawers, Pointer Orbit & Pinch Zoom ----

  const btnPause = document.getElementById('btn-pause');
  const btnStep = document.getElementById('btn-step');
  const btnReset = document.getElementById('btn-reset');
  const btnMainLights = document.getElementById('btn-main-lights');
  const btnStageLights = document.getElementById('btn-stage-lights');
  const btnShare = document.getElementById('btn-share-link');
  const btnCopy = document.getElementById('btn-copy-url');
  const btnResetCam = document.getElementById('btn-reset-cam');
  const btnHelp = document.getElementById('btn-help');
  const helpModal = document.getElementById('tok-help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnMobCtrl = document.getElementById('btn-mobile-controls');
  const btnMobData = document.getElementById('btn-mobile-telemetry');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');

  function syncLightsUi() {
    if (btnMainLights) {
      btnMainLights.textContent = mainLights ? '💡 Lights: ON' : '🌙 Lights: OFF';
      btnMainLights.classList.toggle('amber-btn', !mainLights);
    }
    if (btnStageLights) {
      btnStageLights.textContent = mainLights ? '💡' : '🌙';
      btnStageLights.title = mainLights
        ? 'Main lights ON — click to turn lights out & see pure plasma/core glow'
        : 'Lights OUT — pure plasma/Cherenkov/blackbody glow (click to restore hall lights)';
    }
  }
  function setMainLights(on) {
    mainLights = Boolean(on);
    syncLightsUi();
    syncUrlState();
  }
  btnMainLights?.addEventListener('click', () => setMainLights(!mainLights));
  btnStageLights?.addEventListener('click', () => setMainLights(!mainLights));
  syncLightsUi();

  btnPause?.addEventListener('click', () => {
    paused = !paused;
    btnPause.textContent = paused ? '▶ Play' : '⏸ Pause';
  });

  async function stepActiveSession(count = 1, readTel = true) {
    const sessSnap = session;
    const facSnap = activeFacility;
    stepInFlightCount += 1;
    const run = async () => {
      try {
        for (let i = 0; i < count; i += 1) {
          if (disposed || sessSnap !== session) return session.getTelemetry();
          const doRead = readTel && (i === count - 1 || i % 4 === 3);
          if (facSnap === 'rbmk') {
            await sessSnap.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: doRead });
          } else if (facSnap === 'msr') {
            await sessSnap.step({ substeps: 4, dtSim: 0.032, dtMacroS: 0.14, readTelemetry: doRead });
          } else {
            await sessSnap.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: doRead });
          }
        }
        if (!disposed && sessSnap === session && typeof sessSnap.readParticleSample === 'function') {
          try {
            const s = await sessSnap.readParticleSample(520);
            if (!disposed && sessSnap === session) latestSample = s;
          } catch {}
        }
        return sessSnap === session ? sessSnap.getTelemetry() : session.getTelemetry();
      } finally {
        stepInFlightCount = Math.max(0, stepInFlightCount - 1);
      }
    };
    const next = stepPromise.then(run, run);
    stepPromise = next.then(() => {}, () => {});
    return next;
  }

  btnStep?.addEventListener('click', async () => {
    paused = true;
    if (btnPause) btnPause.textContent = '▶ Play';
    const sessSnap = session;
    try {
      const tel = await stepActiveSession(1, true);
      if (!disposed && sessSnap === session) updateTelemetryUi(tel);
    } catch (err) {
      if (!disposed && sessSnap === session) {
        console.error('[ulgNuclearDemo] single step error:', err);
      }
    }
  });
  btnReset?.addEventListener('click', () => applyPreset(activePresetId));
  const copyShareUrl = () => {
    syncUrlState();
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
  };
  btnShare?.addEventListener('click', copyShareUrl);
  btnCopy?.addEventListener('click', copyShareUrl);
  btnResetCam?.addEventListener('click', () => fitCameraToPreset(PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0]));
  btnZoomIn?.addEventListener('click', () => { camera.distance = Math.max(4.5, camera.distance * 0.84); });
  btnZoomOut?.addEventListener('click', () => { camera.distance = Math.min(68, camera.distance * 1.18); });
  btnZoomReset?.addEventListener('click', () => fitCameraToPreset(PRESET_BY_ID.get(activePresetId) || NUCLEAR_PRESETS[0]));
  btnHelp?.addEventListener('click', () => { if (helpModal) helpModal.hidden = false; });
  btnHelpClose?.addEventListener('click', () => { if (helpModal) helpModal.hidden = true; });
  btnMobCtrl?.addEventListener('click', () => {
    shellEl?.classList.remove('mobile-right-open');
    shellEl?.classList.toggle('mobile-controls-open');
  });
  btnMobData?.addEventListener('click', () => {
    shellEl?.classList.remove('mobile-controls-open');
    shellEl?.classList.toggle('mobile-right-open');
  });

  // Pointer Orbit + Two-Finger Pinch Zoom
  const pointers = new Map();
  let prevPinchDist = null;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      prevPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x; const dy = e.clientY - prev.y;
    prev.x = e.clientX; prev.y = e.clientY;
    if (pointers.size === 1) {
      camera.yaw -= dx * 0.0075;
      camera.pitch = Math.max(-1.25, Math.min(1.25, camera.pitch + dy * 0.0065));
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (prevPinchDist && dist > 10) {
        camera.distance = Math.max(4.5, Math.min(68, camera.distance * (prevPinchDist / dist)));
      }
      prevPinchDist = dist;
    }
  });
  const endPtr = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) prevPinchDist = null;
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = normalizeWheelDeltaY(e);
    camera.distance = Math.max(4.5, Math.min(68, camera.distance * Math.exp(dy * 0.0012)));
  }, { passive: false });

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(64, Math.round(rect.width * dpr));
    const h = Math.max(64, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  renderLegendsAndHeaders();
  rebuildControlsUi();
  updateTelemetryUi(session.getTelemetry(), { recordHistory: false });

  // Main WebGPU Frame Loop — strictly synchronous swapchain render inside rAF,
  // with an async stepInFlightCount guard serialized onto stepPromise so unified GPU steps never overlap!
  let sampleInFlight = false;
  function tick() {
    if (disposed) return;
    resizeCanvas();
    frameCounter += 1;
    const now = performance.now();
    if (now - lastFpsMs >= 500) {
      fpsVal = (frameCounter * 1000) / (now - lastFpsMs);
      frameCounter = 0; lastFpsMs = now;
    }

    if (!paused && stepInFlightCount === 0) {
      stepInFlightCount += 1;
      simElapsedS += 0.016;
      const sessSnap = session;
      const facSnap = activeFacility;
      const readTel = (frameCounter % 6) === 0 || !sessSnap.getTelemetry().hasGpuTelemetry;
      const tickRun = async () => {
        try {
          if (disposed || sessSnap !== session) return;
          const tel = facSnap === 'rbmk'
            ? await sessSnap.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.024, readTelemetry: readTel })
            : (facSnap === 'msr'
              ? await sessSnap.step({ substeps: 4, dtSim: 0.032, dtMacroS: 0.032, readTelemetry: readTel })
              : await sessSnap.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.04, readTelemetry: readTel }));
          if (readTel && !disposed && sessSnap === session) updateTelemetryUi(tel);
        } catch (err) {
          if (!disposed && sessSnap === session) {
            console.error('[ulgNuclearDemo] live rAF step error:', err);
          }
        } finally {
          stepInFlightCount = Math.max(0, stepInFlightCount - 1);
        }
      };
      stepPromise = stepPromise.then(tickRun, tickRun);
      if ((frameCounter % 12) === 0 && !sampleInFlight && typeof session.readParticleSample === 'function') {
        sampleInFlight = true;
        const sampleSess = session;
        samplePromise = sampleSess.readParticleSample(520).then((s) => {
          if (!disposed && sampleSess === session) latestSample = s;
        }).catch(() => {}).finally(() => { sampleInFlight = false; });
      }
    }

    renderer.render({
      facility: activeFacility,
      session,
      machineSession: null,
      showMachineOverlay: simulateMachineMaterials && showMachineOverlay,
      showFeaStressMesh: simulateMachineMaterials && showFeaStressMesh,
      showNeutrons,
      camera,
      cutawayDeg,
      lightMode: isPaperLightMode(),
      mainLights,
      timeS: simElapsedS
    });
    if (!disposed) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Unified Automation & Vulkan Verification API (preserved under BOTH __ulgNuclearDemo and __ulgTokamakDemo!)
  const demoApi = {
    getState: () => ({
      facility: activeFacility,
      presetId: activePresetId,
      paused,
      cutawayDeg,
      lightMode: isPaperLightMode(),
      mainLights,
      fidelityScaleMode,
      fidelityCfg,
      simulateMachineMaterials,
      showMachineOverlay,
      showFeaStressMesh,
      telemetry: session.getTelemetry(),
      machineTelemetry: buildUnifiedMachineSummary(activeFacility, session),
      params: session.getStateParams(),
      camera: { ...camera }
    }),
    setFacility: (facId) => { setFacility(facId); return session.getTelemetry(); },
    setPreset: (id) => { applyPreset(id); return session.getTelemetry(); },
    setMainLights: (on) => { setMainLights(on); return mainLights; },
    setMachineOverlay: (on) => {
      showMachineOverlay = Boolean(on);
      showFeaStressMesh = Boolean(on);
      rebuildMachineControlsUi();
      syncUrlState();
      return showMachineOverlay;
    },
    setFeaStressMesh: (on) => {
      showFeaStressMesh = Boolean(on);
      showMachineOverlay = Boolean(on);
      rebuildMachineControlsUi();
      return showFeaStressMesh;
    },
    setFidelityScale: (mode) => {
      fidelityScaleMode = String(mode || 'auto');
      fidelityCfg = resolveNuclearFidelityConfig(capProfile, fidelityScaleMode);
      applyPreset(activePresetId);
      return fidelityCfg;
    },
    setMachineSimEnabled: (on) => {
      simulateMachineMaterials = Boolean(on);
      rebuildMachineControlsUi();
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return simulateMachineMaterials;
    },
    setParams: (patch) => {
      if (activeFacility === 'accelerator' && patch?.species !== undefined) {
        rebuildActiveSessionWithPatch(patch);
        return session.getTelemetry();
      }
      session.setRuntimeParams(patch);
      if (patch?.toroidalFieldB0T !== undefined && Number.isFinite(Number(patch.toroidalFieldB0T))) {
        operatorTargetFieldT = Number(patch.toroidalFieldB0T);
      }
      if (patch?.dipoleFieldT !== undefined && Number.isFinite(Number(patch.dipoleFieldT))) {
        operatorTargetFieldT = Number(patch.dipoleFieldT);
      }
      if (patch?.cutawayDeg !== undefined && Number.isFinite(Number(patch.cutawayDeg))) {
        cutawayDeg = Number(patch.cutawayDeg);
      }
      if (patch?.mainLights !== undefined) setMainLights(patch.mainLights);
      rebuildControlsUi();
      syncUrlState();
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return session.getTelemetry();
    },
    triggerAction: (action) => {
      if (action === 'az5' && typeof session.triggerAz5Scram === 'function') {
        session.triggerAz5Scram();
        rebuildControlsUi();
      }
      if (action === 'raise-rods' && typeof session.nudgeControlRods === 'function') {
        session.nudgeControlRods(-0.15);
        rebuildControlsUi();
      }
      if (action === 'lower-rods' && typeof session.nudgeControlRods === 'function') {
        session.nudgeControlRods(+0.15);
        rebuildControlsUi();
      }
      if (action === 'blackout' && typeof session.triggerStationBlackout === 'function') {
        session.triggerStationBlackout();
        rebuildControlsUi();
      }
      if (action === 'freeze-plug' && typeof session.triggerFreezePlugDrain === 'function') {
        session.triggerFreezePlugDrain();
        rebuildControlsUi();
      }
      if (action === 'coil-quench' && typeof session.triggerCoilQuench === 'function') {
        session.triggerCoilQuench();
        rebuildControlsUi();
      }
      if (action === 'restore-cryo' && typeof session.restoreCryo === 'function') {
        session.restoreCryo();
        if (activeFacility === 'tokamak' || activeFacility === 'stellarator') {
          session.setRuntimeParams({ toroidalFieldB0T: operatorTargetFieldT });
        } else if (activeFacility === 'accelerator') {
          session.setRuntimeParams({ dipoleFieldT: operatorTargetFieldT, dipoleQuenchFrac: 0.0 });
        }
        rebuildControlsUi();
      }
      updateTelemetryUi(session.getTelemetry(), { recordHistory: false });
      return session.getTelemetry();
    },
    stepOnce: async (n = 6) => {
      const sessSnap = session;
      const tel = await stepActiveSession(n, true);
      if (!disposed && sessSnap === session) {
        updateTelemetryUi(tel);
        renderer.render({
          facility: activeFacility,
          session,
          machineSession: null,
          showMachineOverlay: simulateMachineMaterials && showMachineOverlay,
          showFeaStressMesh: simulateMachineMaterials && showFeaStressMesh,
          showNeutrons,
          camera,
          cutawayDeg,
          lightMode: isPaperLightMode(),
          mainLights,
          timeS: simElapsedS
        });
      }
      return tel;
    },
    setPaused: (p) => {
      paused = Boolean(p);
      if (btnPause) btnPause.textContent = paused ? '▶ Play' : '⏸ Pause';
      return paused;
    },
    capturePng: () => canvas.toDataURL('image/png'),
    dispose: () => {
      disposed = true;
      const oldSess = session;
      Promise.allSettled([stepPromise, samplePromise]).then(() => {
        try { oldSess?.dispose?.(); } catch {}
        try { renderer.dispose(); } catch {}
      });
      exoBridge?.dispose?.();
    }
  };
  window.__ulgNuclearDemo = demoApi;
  window.__ulgTokamakDemo = demoApi;
}

if (typeof document !== 'undefined') {
  bootNuclearInfrastructureDemo();
}

// Canonical Shared Catalog, GPU Session Factory, Telemetry Snapshot Builder &
// Pure Light-Theme-Aware 2D Scope Renderers for ULG's 5 Nuclear Infrastructure Facilities.
// Shared identically by standalone `nuclear-infrastructure.html` (`ulgNuclearInfrastructureDemo.js`)
// and native in-Workshop `workshopNuclearFacilityLab.js` (zero duplication, zero innerHTML, zero iframes).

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

export { TOKAMAK_FUELS, ACCELERATOR_SPECIES, FLIBE_MELT_TEMP_K, FLIBE_BOIL_TEMP_K };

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
export const NUCLEAR_PRESET_BY_ID = new Map(NUCLEAR_PRESETS.map((p) => [p.id, p]));

export const NUCLEAR_FACILITY_META = Object.freeze({
  tokamak: {
    label: 'Tokamak Fusion',
    shortLabel: 'Tokamak',
    icon: '⚡',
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
    shortLabel: 'Stellarator',
    icon: '🌀',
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
    shortLabel: 'Collider',
    icon: '◎',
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
    shortLabel: 'RBMK',
    icon: '☢',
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
    shortLabel: 'Thorium MSR',
    icon: '🧂',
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

export function resolveUnifiedTierCounts(tierId) {
  if (tierId === 'mobile-compact') return { tracers: 256, beam: 1024 };
  if (tierId === 'balanced') return { tracers: 512, beam: 2048 };
  if (tierId === 'workstation') return { tracers: 1024, beam: 4096 };
  return { tracers: 2048, beam: 8192 };
}

export function isMagneticFacility(fac) {
  return fac === 'tokamak' || fac === 'stellarator' || fac === 'accelerator';
}

export function getNuclearFacilityCameraPose(p) {
  if (!p) return { yaw: 2.35, pitch: 0.44, distance: 26.0, target: [0, -0.35, 0] };
  if (p.facility === 'tokamak') {
    return {
      yaw: 2.35,
      pitch: 0.44,
      distance: Math.max(10.0, (p.majorRadiusM + p.minorRadiusM * 1.9) * 2.95),
      target: [0, -0.35, 0]
    };
  }
  if (p.facility === 'stellarator') {
    return {
      yaw: 2.35,
      pitch: 0.56,
      distance: Math.max(15.0, (p.majorRadiusM + p.minorRadiusM * 2.2) * 2.95),
      target: [0, -0.2, 0]
    };
  }
  if (p.facility === 'accelerator') {
    return { yaw: 2.45, pitch: 0.52, distance: 17.5, target: [0, -0.2, 0] };
  }
  if (p.facility === 'rbmk') {
    return { yaw: 2.35, pitch: 0.26, distance: 25.5, target: [0.0, 1.4, 0] };
  }
  return { yaw: 2.35, pitch: 0.28, distance: 10.6, target: [-0.35, -0.1, 0] };
}

export function registerNuclearModules(modRegistry) {
  if (!modRegistry) return;
  const safeReg = (fn) => {
    try { fn(modRegistry); } catch {}
  };
  safeReg(registerTokamakFusionModule);
  safeReg(registerStellaratorFusionModule);
  safeReg(registerParticleAcceleratorModule);
  safeReg(registerRbmkFissionModule);
  safeReg(registerThoriumMsrModule);
  safeReg(registerMachineMaterialsModule);
}

export async function registerNuclearClosures(closureRegistry) {
  if (!closureRegistry) return;
  await Promise.all([
    registerTokamakFusionClosure(closureRegistry),
    registerStellaratorFusionClosure(closureRegistry),
    registerParticleAcceleratorClosure(closureRegistry),
    registerRbmkFissionClosure(closureRegistry),
    registerThoriumMsrClosure(closureRegistry),
    registerMachineMaterialsClosure(closureRegistry)
  ]);
}

export function createNuclearFacilitySession(device, cfg, fidelityTierId = 'balanced') {
  const tierCounts = resolveUnifiedTierCounts(fidelityTierId);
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

export function stepNuclearFacilitySingle(fac, sess, { readTelemetry = true, dtMacroS = null } = {}) {
  if (!sess) return Promise.resolve(null);
  if (fac === 'rbmk') {
    return sess.step({ substeps: 3, dt: 1 / 200, dtMacroS: dtMacroS ?? 0.08, readTelemetry });
  }
  if (fac === 'msr') {
    return sess.step({ substeps: 4, dtSim: 0.032, dtMacroS: dtMacroS ?? 0.14, readTelemetry });
  }
  return sess.step({ substeps: 4, dtPic: 0.012, dtMacroS: dtMacroS ?? 0.08, readTelemetry });
}

export function buildUnifiedMachineSummary(fac, sess) {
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

export function buildNuclearFacilityTelemetrySnapshot(fac, tel, sess, { simulateMachineMaterials = true } = {}) {
  const t = tel || {};
  let hudChips = [];
  let statusText = '';
  let statusState = 'stable';
  let scope1TitleOverride = null;
  let kvRows = [];

  if (fac === 'tokamak') {
    hudChips = [
      ['P_fus', `${(t.fusionPowerMW || 0).toFixed(1)} MW`],
      ['Q', (t.fusionGainQ || 0).toFixed(2)],
      ['T_i', `${(t.coreTempKev || 0).toFixed(1)} keV`]
    ];
    if ((t.B0 || 0) < 0.05) { statusText = 'UNCONFINED (B₀=0)'; statusState = 'danger'; }
    else if (t.kinkUnstable || t.greenwaldUnstable) { statusText = `MHD DISRUPTION (q₉₅=${(t.q95 || 0).toFixed(2)})`; statusState = 'danger'; }
    else if (t.ignited) { statusText = `🔥 IGNITED (Q=${(t.fusionGainQ || 0).toFixed(1)})`; statusState = 'ignited'; }
    else { statusText = `H-MODE STABLE (q₉₅=${(t.q95 || 0).toFixed(2)})`; statusState = 'stable'; }
    kvRows = [
      ['Reaction', t.fuelReactionLabel || '—'],
      ['Gate 1 Q-Value', `${(t.qValueMeV || 0).toFixed(3)} MeV`],
      ['Fusion Power', `${(t.fusionPowerMW || 0).toFixed(1)} MW (α ${(t.alphaPowerMW || 0).toFixed(1)})`],
      ['Gain Q / Lawson', `Q=${(t.fusionGainQ || 0).toFixed(2)} · ${((t.lawsonTriple || 0) / 1e21).toFixed(2)}e21`],
      ['MHD τ_E / β', `${(t.tauES || 0).toFixed(2)} s · β=${(t.betaPct || 0).toFixed(2)}%`],
      ['MHD q_95 / n_G', `${(t.q95 || 0).toFixed(2)} · n/n_G=${(t.greenwaldFraction || 0).toFixed(2)}`],
      ['GPU Confinement', `${((t.confinementFrac || 0) * 100).toFixed(1)}% (Banana ${((t.trappedBananaFrac || 0) * 100).toFixed(1)}%)`],
      ['W Divertor (Z=74)', `${Math.round(t.divertorTempK || 0)} K / ${Math.round(t.divertorMeltTempK || 0)} K`],
      ['W Impurity f_W', `${((t.tungstenImpurityFrac || 0) * 1e4).toFixed(2)}×10⁻⁴`],
      ['⁶Li Tritium TBR', (t.tritiumBreedingRatio || 0) > 0 ? `TBR = ${t.tritiumBreedingRatio.toFixed(2)}` : 'Aneutronic']
    ];
  } else if (fac === 'stellarator') {
    hudChips = [
      ['P_fus', `${(t.fusionPowerMW || 0).toFixed(1)} MW`],
      ['ι_edge', `${(t.iotaEdge || 0).toFixed(2)} (I_p=0)`],
      ['T_i', `${(t.coreTempKev || 0).toFixed(1)} keV`]
    ];
    if ((t.B0 || 0) < 0.05) { statusText = 'UNCONFINED (B₀=0)'; statusState = 'danger'; }
    else if (t.ignited) { statusText = '🔥 IGNITED STEADY-STATE'; statusState = 'ignited'; }
    else { statusText = `I_p=0 DISRUPTION-FREE (N_p=${t.fieldPeriods || 5})`; statusState = 'stable'; }
    kvRows = [
      ['Field Periods / Island', `N_p=${t.fieldPeriods || 5} · ${t.islandOrder || '—'} Divertor`],
      ['Toroidal Current I_p', '0.00 MA (100% External Coils)'],
      ['Rotational Transform', `ι_edge=${(t.iotaEdge || 0).toFixed(2)} (ι₂/₃=${(t.iotaTwoThirds || 0).toFixed(2)})`],
      ['Helical Ripple ε_eff', `${((t.effectiveRippleEps || 0) * 100).toFixed(2)}% (QI f=${(t.qiOptimizationFactor || 0).toFixed(2)})`],
      ['Fusion Power / Q', `${(t.fusionPowerMW || 0).toFixed(1)} MW · Q=${(t.fusionGainQ || 0).toFixed(2)}`],
      ['3D MHD τ_E / β', `${(t.tauES || 0).toFixed(2)} s · β=${(t.betaPct || 0).toFixed(2)}%`],
      ['Sudo Density n/n_S', `${(t.sudoFraction || 0).toFixed(2)} (n_S=${(t.sudoLimit1e20 || 0).toFixed(2)}e20)`],
      ['GPU Confinement', `${((t.confinementFrac || 0) * 100).toFixed(1)}% (Trap ${((t.trappedHelicalFrac || 0) * 100).toFixed(1)}%)`],
      ['Island Divertor T', `${Math.round(t.divertorTempK || 0)} K (${(t.divertorHeatFluxMWm2 || 0).toFixed(1)} MW/m²)`]
    ];
  } else if (fac === 'accelerator') {
    const comE = t.comEnergyTeV || 0;
    const gamma = t.gamma || 1;
    const syncLoss = t.syncLossMeVPerTurn || 0;
    hudChips = [
      ['√s', comE >= 1 ? `${comE.toFixed(2)} TeV` : `${(comE * 1e3).toFixed(1)} GeV`],
      ['γ', gamma > 1000 ? `${(gamma / 1000).toFixed(1)}k` : gamma.toFixed(1)],
      ['ΔE_sync', syncLoss >= 1 ? `${syncLoss.toFixed(0)} MeV` : `${(syncLoss * 1e3).toFixed(2)} keV`]
    ];
    if (!t.fodoStable || (t.dipoleQuenchFrac || 0) > 0.25 || (t.beamSurvivalFrac ?? 1) < 0.45) {
      statusText = (t.dipoleQuenchFrac || 0) > 0.25 ? 'DIPOLE QUENCH / BEAM DUMP' : 'FODO DEFOCUSED';
      statusState = 'danger';
    } else if (syncLoss > 100) {
      statusText = 'SYNCHROTRON γ⁴ RADIATING';
      statusState = 'ignited';
    } else {
      statusText = `FODO LOCKED (Q_β=${(t.betatronTuneQ || 0).toFixed(1)})`;
      statusState = 'stable';
    }
    const apMmDisp = Math.round(Number(t.pipeApertureMm) || 22);
    scope1TitleOverride = `Transverse Beam (x, y) & ±${apMmDisp} mm Aperture`;
    const effB = t.effectiveDipoleT || 0;
    const bFmt = effB < 1 ? effB.toFixed(4) : effB.toFixed(2);
    const qGrad = t.quadGradientTM || 0;
    kvRows = [
      ['Beam Species', t.speciesLabel || '—'],
      ['Beam Energy / √s', `${(t.beamEnergyTeV || 0) >= 1 ? `${t.beamEnergyTeV.toFixed(2)} TeV` : `${(t.beamEnergyGeV || 0).toFixed(1)} GeV`} · √s=${comE.toFixed(2)} TeV`],
      ['Lorentz γ / β', `γ = ${Math.round(gamma).toLocaleString()} · β = ${(t.beta || 0).toFixed(6)}`],
      ['Magnetic Rigidity Bρ', `${(t.rigidityTm || 0).toFixed(1)} T·m (B=${bFmt} T)`],
      ['Larmor ΔE / Turn', `${syncLoss >= 1 ? `${syncLoss.toFixed(1)} MeV` : `${(syncLoss * 1e3).toFixed(2)} keV`} (${(t.syncPowerMW || 0).toFixed(2)} MW)`],
      ['FODO Tune Q_β / G', `Q_β=${(t.betatronTuneQ || 0).toFixed(2)} · G=${qGrad < 20 ? qGrad.toFixed(1) : Math.round(qGrad)} T/m`],
      ['IP Luminosity ℒ', (t.effectiveLuminosityCm2S || 0) > 0 ? `${t.effectiveLuminosityCm2S.toExponential(2)} cm⁻²s⁻¹` : '0 (No Collisions)'],
      ['Stored Beam Energy', `${(t.storedEnergyMJ || 0).toFixed(1)} MJ · f_rev=${((t.fRevHz || 0) / 1e3).toFixed(2)} kHz`],
      ['GPU Beam Survival', `${((t.beamSurvivalFrac || 0) * 100).toFixed(1)}% (Turns ${(t.meanTurns || 0).toFixed(1)})`],
      ['W Collimator Temp', `${Math.round(t.collimatorTempK || 0)} K / ${Math.round(t.collimatorMeltTempK || 0)} K`]
    ];
  } else if (fac === 'rbmk') {
    const rhoD = t.reactivityDollars || 0;
    hudChips = [
      ['P_th', `${Math.round(t.thermalPowerMW || 0)} MWth`],
      ['ρ', `${rhoD >= 0 ? '+' : ''}$${rhoD.toFixed(2)}`],
      ['Rods', `${Math.round((t.rodInsertionFrac || 0) * 100)}% in`]
    ];
    if (t.elenaBlownOff) { statusText = '💥 ELENA LID BLOWOFF / RUPTURE'; statusState = 'danger'; }
    else if (t.promptCritical) { statusText = `☢ PROMPT CRITICAL (+$${rhoD.toFixed(2)})`; statusState = 'danger'; }
    else if (t.az5Triggered) { statusText = 'AZ-5 SCRAM INSERTING'; statusState = 'ignited'; }
    else if (!t.autoRegulatorEnabled) { statusText = `MANUAL RODS (${Math.round(t.electricalPowerMWe || 0)} MWe)`; statusState = 'ignited'; }
    else { statusText = `STEAM CYCLE (${Math.round(t.electricalPowerMWe || 0)} MWe)`; statusState = 'stable'; }
    const elenaDeg = Math.round(((Number(t.elenaTiltRad) || 0) * 180) / Math.PI);
    const capState = t.elenaBlownOff
      ? `BLASTED (${elenaDeg}° tilt, ${(t.elenaDisplacementY || 0).toFixed(1)} m)`
      : ((t.capHopHeightM || 0) > 0.02 ? `⚠ CAPS HOPPING (${Math.round(t.capHopHeightM * 100)} cm)` : 'INTACT (0° seated)');
    kvRows = [
      ['3D Core PDE Grid', `${t.coreCellCount || 1000} cells · L/R ${Math.round((t.leftPowerFrac ?? 0.5) * 100)}/${Math.round((1 - (t.leftPowerFrac ?? 0.5)) * 100)}% · Bot ${(t.axialPeakRatio || 1.0).toFixed(2)}×`],
      ['Thermal / K-1000 MWe', `${Math.round(t.thermalPowerMW || 0)} MWth · ${Math.round(t.electricalPowerMWe || 0)} MWe (${Math.round(t.turbineRpm || 0)} RPM)`],
      ['Reactivity ρ ($)', `${rhoD >= 0 ? '+' : ''}$${rhoD.toFixed(2)} (Void +$${(t.rhoVoidDollars || 0).toFixed(2)})`],
      ['4 Rod Banks (ORM)', `RR ${Math.round((t.rrRodIns ?? t.rodInsertionFrac ?? 0) * 100)}% · USP ${Math.round((t.uspRodIns ?? 0) * 100)}% · AR ${Math.round((t.arRodIns ?? 0) * 100)}% (${t.ormRods || 0}/211)`],
      ['AZ-5 Graphite Tip', `${t.graphiteTippedRods ? '1986 Tip' : 'Safe B₄C'} · AZ5 ${Math.round((t.az5RodIns ?? 0) * 100)}%${t.rodsJammed ? ' JAM!' : ''}`],
      ['Elena Shield (MLS-MPM)', capState],
      ['2-Loop MCPs & FVM', `L ${Math.round((t.leftPumpFlowFrac ?? 1) * 100)}% · R ${Math.round((t.rightPumpFlowFrac ?? 1) * 100)}% · ${(t.fvmCellCount || t.flowParticleCount || 2000).toLocaleString()} GPU cells`],
      ['Steam Drum / Hall Steam', `${(t.steamPressureMPa || 0).toFixed(2)} MPa · ${(t.hallSteamMassKg || 0).toFixed(1)} kg hall · ${((t.voidFractionEffective || 0) * 100).toFixed(0)}% void`],
      ['Fuel / Graphite Temp', `${Math.round(t.fuelTempK || 0)} K / ${Math.round(t.graphiteTempK || 0)} K`],
      ['Xe-135 / H₂ / Shell FSI', `${(t.xenonNorm || 0).toFixed(2)}× Xe · ${(t.hydrogenKg || 0).toFixed(0)} kg H₂ · ${t.rupturedChannels || 0}/${t.shellElementCount || 1240} rupt`]
    ];
  } else {
    hudChips = [
      ['P_th', `${Math.round(t.thermalPowerMW || 0)} MWth`],
      ['T_salt', `${Math.round(t.saltTempK || 0)} K`],
      ['P_atm', `${(t.pressureMPa || 0).toFixed(3)} MPa`]
    ];
    if (t.freezePlugMelted) {
      statusText = (t.frozenFraction || 0) > 0.25 ? '❄ SOLIDIFIED SAFE IN DUMP TANK' : `⬇ FREEZE-PLUG DRAIN (${((t.drainedFraction || 0) * 100).toFixed(0)}%)`;
      statusState = 'ignited';
    } else if (t.stationBlackout) {
      statusText = `⚡ BLACKOUT · PLUG ${Math.round(t.freezePlugTempK || 0)}/${FLIBE_MELT_TEMP_K}K`;
      statusState = 'danger';
    } else {
      statusText = 'WALK-AWAY SAFE (α_T=−6.8 pcm/K)';
      statusState = 'stable';
    }
    kvRows = [
      ['Breeding Chain', t.breedingChain || '²³²Th → ²³³Pa → ²³³U'],
      ['Gate 1 ²³³U Fission Q', `${(t.qValueMeV || 0).toFixed(2)} MeV · BR = ${(t.breedingRatio || 0).toFixed(2)}`],
      ['Thermal / Brayton MWe', `${Math.round(t.thermalPowerMW || 0)} MWth · ${Math.round(t.electricalPowerMWe || 0)} MWe`],
      ['FLiBe Salt Temp / Margin', `${Math.round(t.saltTempK || 0)} K (${FLIBE_MELT_TEMP_K}–${FLIBE_BOIL_TEMP_K} K)`],
      ['Operating Pressure', `${(t.pressureMPa || 0).toFixed(3)} MPa (1.0 atm — Zero Steam Boom!)`],
      ['Reactivity / k_eff', `${(t.reactivityPcm || 0) >= 0 ? '+' : ''}${Math.round(t.reactivityPcm || 0)} pcm · k_eff=${(t.kEff || 0).toFixed(4)}`],
      ['Freeze Plug (FVM Darcy)', `${Math.round(t.freezePlugTempK || 0)} K · Plug ${Math.round((t.plugIntactFrac ?? 1) * 100)}% ${t.freezePlugMelted ? '(MELTED)' : '(SOLID)'}`],
      ['FVM Core/Dump/Solid', `Core ${((t.coreSaltFraction || 0) * 100).toFixed(0)}% · Dump ${((t.drainedFraction || 0) * 100).toFixed(0)}% · Solid ${((t.frozenFraction || 0) * 100).toFixed(0)}%`],
      ['He-Sparged ¹³⁵Xe', `${(t.xenonNorm || 0).toFixed(3)}× (Zero Xenon Pit!)`],
      ['²³²Th / ²³³Pa / ²³³U', `${Math.round(t.th232InventoryKg || 0)} / ${(t.pa233InventoryKg || 0).toFixed(1)} / ${Math.round(t.u233InventoryKg || 0)} kg`]
    ];
  }

  if (simulateMachineMaterials && sess) {
    const mt = buildUnifiedMachineSummary(fac, sess);
    if (mt.isMagneticMachine) {
      kvRows.push(
        ['ULG Unified SC Circuit', `${mt.biotSavartFieldT.toFixed(2)} T · ${mt.coilCurrentKA.toFixed(1)} kA (${mt.elementCount.toLocaleString()} shell el)`],
        ['Magnet State / Quench', `${mt.statusLabel} · ${(mt.quenchedFraction * 100).toFixed(0)}% Q · ${mt.storedMagneticEnergyMJ.toFixed(1)} MJ`],
        ['Cryo Coil T / Shell σ', `${mt.maxElementTempK.toFixed(1)} K · ${(mt.peakStressRatio * 100).toFixed(0)}% σ_y`]
      );
    } else {
      kvRows.push(
        ['ULG Unified Shell', `${mt.statusLabel} · ${mt.elementCount.toLocaleString()} GPU elements`],
        ['Max Wall Temp / Hoop σ', `${Math.round(mt.maxElementTempK)} K · ${(mt.peakStressRatio * 100).toFixed(0)}% σ_y`]
      );
    }
  }
  const tLive = tel || sess?.getTelemetry?.();
  if (tLive) {
    if (tLive.hasGpuTelemetry && Number(tLive.mpmActiveParticles) > 0) {
      const mPts = Math.round(Number(tLive.mpmActiveParticles) || 0);
      const mFrac = Math.round(Number(tLive.mpmFracturedCount) || 0);
      const mMeltKg = Number(tLive.mpmMoltenMassKg) || 0;
      const mTempK = Math.round(Number(tLive.mpmMaxTempK) || 0);
      const meltLabel = mMeltKg >= 1000 ? `${(mMeltKg * 1e-3).toFixed(2)} t` : `${mMeltKg.toFixed(1)} kg`;
      kvRows.push([
        'GPU MLS-MPM Solid/Melt',
        `${mPts.toLocaleString()} pts · ${mFrac} frac · ${meltLabel} melt · ${mTempK} K`
      ]);
    } else {
      kvRows.push(['GPU MLS-MPM Solid/Melt', 'Pending GPU…']);
    }
  }

  return { hudChips, statusText, statusState, scope1TitleOverride, kvRows };
}

// ---- Pure Light-Theme-Parameterized Live 2D Scopes for ALL 5 Facilities ----

export function drawTokamakPoloidalScope(canvas, eq, tel, sample, lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !eq) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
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
  ctx.fillText('HFS', pad + 2, 11);
  ctx.fillText(`R₀=${eq.R0.toFixed(1)}m · q₉₅=${(tel?.q95 || 0).toFixed(2)}`, w - 122, 11);
}

export function drawStellaratorPoincareScope(canvas, eq, _tel, sample, lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !eq) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const span = eq.a * Math.sqrt(eq.kappa) * 1.95;
  const pad = 14;
  const mapX = (R) => pad + ((R - (eq.R0 - span)) / (2 * span)) * (w - pad * 2);
  const mapY = (Z) => h - pad - ((Z + span) / (2 * span)) * (h - pad * 2);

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

export function drawLawsonScope(canvas, tel, historyPts, lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !tel) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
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

export function drawAcceleratorBeamScope(canvas, tel, sample, lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !tel) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
  ctx.fillStyle = light ? '#ebe5d8' : '#060c14';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5; const cy = h * 0.52; const rad = Math.min(w, h) * 0.38;
  ctx.strokeStyle = light ? '#475569' : '#94a3b8'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = light ? 'rgba(40,60,80,0.16)' : 'rgba(86,240,184,0.12)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - rad - 10, cy); ctx.lineTo(cx + rad + 10, cy);
  ctx.moveTo(cx, cy - rad - 10); ctx.lineTo(cx, cy + rad + 10); ctx.stroke();

  const apMm = Math.max(5, Number(tel.pipeApertureMm) || 22);
  let zoomFac = 1;
  if (sample && sample.length >= ACCELERATOR_PARTICLE_STRIDE_FLOATS) {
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
  ctx.fillText(`±${Math.round(apMm)} mm Aperture${zoomTag} (Surv ${((tel.beamSurvivalFrac || 0) * 100).toFixed(0)}%)`, 8, 12);
}

export function drawMultiTraceScope(canvas, seriesList, yLabel, thresholdY = null, thresholdLabel = '', lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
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

export function drawRbmkSkalaCoreMapScope(canvas, skala, tel, lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !skala) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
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
  ctx.fillText(`RR : ${Math.round((tel.rrRodIns ?? tel.rodInsertionFrac ?? 0) * 100)}% in`, rx, 68);
  ctx.fillText(`USP: ${Math.round((tel.uspRodIns ?? 0) * 100)}% up`, rx, 82);
  ctx.fillText(`AR : ${Math.round((tel.arRodIns ?? 0) * 100)}% in`, rx, 96);
  ctx.fillText(`AZ5: ${Math.round((tel.az5RodIns ?? 0) * 100)}% in`, rx, 110);
  ctx.fillStyle = (tel.rupturedChannels || 0) > 0 ? '#f43f5e' : (light ? '#0f766e' : '#56f0b8');
  ctx.fillText(`Rupt: ${tel.rupturedChannels || 0} ch`, rx, 126);
  ctx.fillStyle = light ? '#334155' : '#94a3b8';
  ctx.fillText('10×10×10 GPU 2-Group', 10, 11);
}

export function drawRbmkAxialProfileScope(canvas, skala, tel, lightTheme = false) {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !skala) return;
  const w = canvas.width; const h = canvas.height;
  const light = Boolean(lightTheme);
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

  const rrBotY = h - padB - (1.0 - (tel.rrRodIns ?? tel.rodInsertionFrac ?? 0)) * plotH;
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
  ctx.fillText(`Bot/Top Peak: ${(tel.axialPeakRatio || 1.0).toFixed(2)}× · ρ ${(tel.reactivityDollars || 0) >= 0 ? '+' : ''}$${(tel.reactivityDollars || 0).toFixed(2)}`, padL, 11);
}

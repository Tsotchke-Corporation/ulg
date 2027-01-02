# ULG — Universal Law Graph

**A first-principles, browser-native WebGPU multiscale physics engine spanning 40 orders of magnitude — from femtometer atomic nuclei (`10⁻¹⁵ m`) to the 93-billion-light-year cosmic web (`10⁺²⁵ m`).**

- **Live WebGPU Suite (GitHub Pages):** [https://tsotchke-corporation.github.io/ulg/](https://tsotchke-corporation.github.io/ulg/)
- **Multi-Window Workstation Desktop:** [ExoWebTUI Desktop](https://tsotchke-corporation.github.io/ulg/desktop.html) · [Universes (40-OOM)](https://tsotchke-corporation.github.io/ulg/universes.html) · [Material Dynamics](https://tsotchke-corporation.github.io/ulg/dynamics.html) · [Continuum Studio](https://tsotchke-corporation.github.io/ulg/index.html?studio=1) · [Material Physics Lab](https://tsotchke-corporation.github.io/ulg/elements-lab.html) · [Organic Chemistry Lab](https://tsotchke-corporation.github.io/ulg/organic-lab.html) · [Biophysics & Life Lab](https://tsotchke-corporation.github.io/ulg/life-lab.html)
- **Ecosystem Triad:** [PeerCompute](https://github.com/MetaverseJS/peercompute) (Distributed WebGPU/WebRTC Fabric) · [Eshkol](https://github.com/tsotchke/eshkol) (Compiler-Native Exact AD & Law-IR) · [Moonlab](https://github.com/tsotchke/moonlab) (Browser Quantum Simulator)

---

## What Makes ULG Unique

Most physics engines and scientific visualizers fall into one of two worlds: **game engines** that fake materials with artist-picked constants, hardcoded water/fire presets, and scripted particle sprites, or **single-scale HPC codes** locked to one narrow regime on a Linux cluster.

**ULG is built to bridge both — live in a standard WebGPU browser tab — around five architectural ideas:**

1. **Macroscopic Behavior Is *Activated*, Never Coded Per Material or Preset**
   There are zero `if (material === 'water')` branches, zero hardcoded CPK/color tables, and zero scripted animations. Gold looks yellow and Mercury is liquid at room temperature because ULG solves relativistic 4-component Dirac–Kohn–Sham electronic structure; sodium explodes in water because stoichiometric reaction discovery derives balanced exothermic pathways; frozen ice floats in liquid water because Gate 2 densities (`917` vs `997 kg/m³`) feed symmetric Archimedes buoyancy; steam condenses into falling raindrops on a cold ceiling because latent vaporization enthalpy governs every parcel; and alien ecosystems evolve distinct body plans and photosynthetic pigments from a planet's integrated 23-band starlight spectrum and solvent thermodynamics.
2. **One Shared WebGPU Causal Spine Across 40 Orders of Magnitude (`10⁻¹⁵ m → 10⁺²⁵ m`)**
   Zero infrastructure is thrown away as scale increases. The exact same GPU numerical primitives (`fft3dWebGpu.js` 3D Radix-2 FFT, parallel `SchroederScaleAtlas` multipole gravity, Gate 1–2 material closures, Cook–Torrance GGX complex-`(n, k)` PBR optics, and `peercompute/core.js`) power periodic crystal DFT, continuum fluids, planetary differentiation, stellar fusion, galactic dynamics, and expanding FLRW cosmology.
3. **Closed Micro → Macro Representative Sub-Simulations & Fail-Closed Polytope Atlases**
   Instead of pretending to simulate `10⁵⁷` atoms in a star, each scale queries validated WebGPU sub-simulations one rung down and compiles their thermodynamic, mechanical, and optical responses into fail-closed **Convex Polytope Atlases (`A x <= b` + GPU Chebyshev Tier-1 tables)** evaluated inline in WGSL in nanoseconds. Out-of-domain states never extrapolate silently: they trigger regional GPU sampling (Tier 2) or warm Eshkol/Moonlab derivation across PeerCompute (Tier 3) and persist to OPFS/IndexedDB.
4. **Cross-Lab Causal Backfeed — Take What You Discover Anywhere**
   ULG's apps are not isolated demos; they form one connected laboratory. Land a flying saucer on an alien planet in **ULG Universes**, sample the soil, ocean, or cloud deck right beneath you, and send that exact molecule formula via URL (`?formula=SiO2`, `?mats=N2,CO2,H2O`) straight into **Material Physics Lab** (which automatically runs full 6-tab Recursive Compound Backfeed across nuclear, orbital, Maxwell FDTD optics, MD, RHF/CI-NEB, and Polytope Atlas) or into **Material Dynamics** at that planet's real surface gravity and temperature — or abduct a roaming alien creature with your Tractor Beam and inspect its 1:1 GPU-baked SDF + 3D Turing skinned mesh alive inside **Bio Lab's Vivarium Aquarium**.
5. **GPU-Native Execution, Exact Conservation Ledgers & Honest Scientific Posture**
   Hot state stays resident on the GPU with zero CPU mirror fallbacks and zero serial `@workgroup_size(1)` compute bottlenecks. Conserved carrier mass and `Σ(U − S)` internal energy use exact 9-limb `2^-149` binary-dyadic integer ledgers. Every closure declares its accuracy tier (`tier-1-quantitative`, `tier-2-representative-effective`, `tier-3-theoretical-envelope`) and maintains explicit offline advisory G7 benchmarks (NIST, CODATA, AME2020, PubChem, Materials Project, PREM, Lane–Emden, `P(k)`) tagged `scientificValidation: false` rather than masking reduced browser closures as lab-certified truth.

---

## The Seven Interactive Demo Verticals

| Vertical | Live Route | Scale Span | Flagship Focus |
| --- | --- | --- | --- |
| **1. ULG Universes** | [`universes.html`](https://tsotchke-corporation.github.io/ulg/universes.html) | `10⁺²⁵ → 10⁻¹⁵ m` | 40-OOM continuous zoom, coalescence-first SPH Tour, landed UFO/Rover exploration, alien abductions & lab handoffs |
| **2. Material Dynamics** | [`dynamics.html`](https://tsotchke-corporation.github.io/ulg/dynamics.html) | `10⁻² → 10⁺¹ m` | Up to 3,200 DLM rigid shapes + localized WCSPH melting/freezing/boiling, buoyant floaters, brittle PBR shards & GPU reactions |
| **3. Continuum Studio** | [`index.html?studio=1`](https://tsotchke-corporation.github.io/ulg/index.html?studio=1) | `10⁻³ → 10⁺² m` | Schroeder Spatial MLS-MPM/APIC, exact `2^-149` ledgers, unified solids, marching-cubes refraction & Cherenkov glow |
| **4. Material Physics Lab** | [`elements-lab.html`](https://tsotchke-corporation.github.io/ulg/elements-lab.html) | `10⁻¹⁵ → 10⁻⁶ m` | Complete `Z = 1..118` + `(Z, A)` Periodic Table engine, 6 live GPU sims & Recursive Compound Backfeed for any `?formula=` |
| **5. Organic Chemistry Lab** | [`organic-lab.html`](https://tsotchke-corporation.github.io/ulg/organic-lab.html) | `10⁻¹⁰ → 10⁻⁶ m` | Live GPU Hückel $\pi$-MO clouds, R/S chirality & mirrors, reactive bond-order MD, QEq charges & autocatalytic networks |
| **6. Biophysics & Life Lab** | [`life-lab.html`](https://tsotchke-corporation.github.io/ulg/life-lab.html) | `10⁻⁹ → 10⁻² m` | 6-stage emergent alien ecosystems, 1:1 Bio-Aquarium for abducted creatures, protocells, folding, evolution & morphogenesis |
| **7. ExoWebTUI Desktop** | [`desktop.html`](https://tsotchke-corporation.github.io/ulg/desktop.html) | All Scales | Multi-window retro workstation OS hosting all 6 WebGPU apps simultaneously with 5-pass CRT/VHS/Degauss shaders |

---

### 1. ULG Universes — 40-Order-of-Magnitude Continuous Cosmos (`universes.html`)

**Why it's cool**
Scroll continuously across 40 orders of magnitude — from the 93-billion-light-year Planck CMB horizon and cosmic web filaments into a 98,000-star spiral galaxy, down into a swirling protoplanetary disk condensing into planets, through a magnetized protostar and an octant-cutaway thermonuclear stellar core, into ringed gas giants, dual-tail comets, and differentiating molten worlds. Hit **`▶ Tour`** to watch a fully live **coalescence-first documentary**: every level where a GPU collapse or SPH simulation exists runs from `0% → 100%` before zooming deeper — culminating in Earth differentiating from a molten 3D SPH magma ocean into oceans, continents, and a glowing magnetosphere, then diving straight down to the sunlit coast where a **60-foot UFO physically flies over alien forests, locks its glowing yellow Tractor Beam onto 3 roaming creatures, abducts them into your Cargo Bay**, and ascends back down into atomic crystal lattices, electron orbitals, and femtometer nuclei.

You can also take the helm anytime: fly in 6-DOF UFO mode, land on the bright day side or pitch-black night side of any solid world (with real orbital sunrises, eclipses, and axial-tilt winter/summer snow and sea-ice seasons), blast boulders into spinning PBR shards and carve persistent craters, sweep the **Full-Spectrum EM Sensor** from Gamma rays through JWST Infrared to 21 cm Radio, or press **`G`** to sample the molecules beneath your craft and beam them directly into Material Physics Lab, Material Dynamics, or Bio Lab.

**What it is technically**
- **L0 Supergalactic Cosmology (`10⁺²²–10⁺²⁵ m`):** Single-submit expanding FLRW comoving 3D-FFT TreePM gravity (`fft3dWebGpu.js` + full-Nyquist Zel'dovich ICs + live GPU `P(k)`), plus cosmological recombination/reionization/cluster-merger regimes and PeerCompute `SpatialTileLeaseBroker` multi-browser WebRTC slab partitioning.
- **L1 Galactic Dynamics (`10⁺¹⁷–10⁺²² m`):** Parallel `SchroederScaleAtlas` multipole gravity + NFW dark-matter halo + compressible SPH ISM with Gate 1 atomic cooling, symmetric SMBH recoil, 12 equilibrium-calibrated morphologies (Toomre `Q >= 1.5` & Hernquist–NFW Jeans), and live 3D α–ω galactic MHD dynamo streamlines.
- **L2 Star Systems & Nebular Coalescence (`10⁺¹⁰–10⁺¹⁵ m`):** Double-float (`f32x2`) barycentric symplectic N-body orbits with per-body radial starlight + live GPU protoplanetary disk coalescence (`nebularSystemCoalescenceGpu.js`) across radiative H₂O snow lines (active in both procedural systems and Sol Reference mode), Roche tidal disruption, catastrophic shatter into 3D faceted PBR debris, Kerr blazar jets, and 2.5PN relativistic binary mergers.
- **L3 Protostars & Stellar Cores (`10⁺⁸–10⁺¹¹ m`):** 3D self-gravitating resistive MHD molecular cloud collapse with helical `J × B` bipolar jets (`nebularMhdCollapseGpu.js`), 32³ MLS-MPM thermonuclear fusion cores driven by Gate 1 Gamow-peak `pp`/`CNO`/`3α` nuclear networks + Lane–Emden polytropes + live 3D dynamo & octant cutaway, plus pulsars, magnetars, GR TOV white dwarfs/neutron stars, and black holes.
- **L4 Planetary Worlds, Weather & Landed Surfaces (`10⁺⁶ → 10⁰ m`):** Inline WGSL Gate 2 Polytope Atlas hydrostatic interiors (up to `8 TPa` gas giants), 10,240–57,344-parcel 3D GPU SPH planetary differentiation (`Iron Catastrophe → Mantle Convection → LHB → Steam Rainout`) coupled to a live 3D Geodynamo and spherical baroclinic CFD atmosphere with triboelectric lightning and inherited stellar-wind aurorae. Landing extracts a 1:1 local height/geology patch from the live SPH globe into a sparse 9-slot 3×3 chunked deformable terrain + MPM + rigid-boulder + 3D CFD cloud deck + 6-stage GPU alien ecosystem with real celestial sky ephemerides and seasonal freeze/thaw.
- **L5–L7 Matter Drilldown (`10⁻⁸ → 10⁻¹⁵ m`):** Live WebGPU Velocity-Verlet crystal MD (`L5`), 4-component Dirac–KS atomic orbitals & STO-3G RHF molecules (`L6`), and Woods–Saxon nuclear density + Visscher 1D barrier-tunneling TDSE (`L7`), backed by content-addressed lineage caching (`cosmicLineageRootCache.js`) and 1-click URL handoffs to `elements-lab.html`, `dynamics.html`, `organic-lab.html`, and `life-lab.html`.

---

### 2. ULG Material Dynamics — Hybrid Rigid + Localized SPH + Chemistry (`dynamics.html`)

**Why it's cool**
Think of it as a tactile first-principles physics sandbox where every block, cylinder, sphere, and Tetris piece is a real periodic-table material. Drop **512 to 3,200 physical objects** made of ice, lithium, sodium, potassium, cesium, silica glass, salt, tin, lead, copper, gold, iron, tungsten, or hematite into a 24-layer translucent water bath heated by a glowing 960 K oscillating sphere beneath a freezing 180 K condenser ceiling. Watch light metals (`Li`, `K`, `Na`) and freezing ice **float buoyantly** while dense metals plunge to the bottom; watch brittle silica glass and halite shatter on impact into tumbling faceted PBR shards while ductile copper and gold deform cleanly; watch alkali metals react violently with the water bath; and watch boiling steam rise in billowing translucent plumes, condense on the icy ceiling, and **rain back down** as falling droplets. Every setting persists cleanly in the URL for one-click sharing — and opening `dynamics.html` from a sampled planet in Universes loads that exact world's discovered molecules at its real gravity and temperature.

**What it is technically**
- **Canonical Engine (`src/runtime/sph/hybridRigidSphDynamicsGpu.js`, `materialDynamicsBank.js`):** Registered on `SimulationModuleRegistry` as `hybrid-rigid-sph-dynamics@1`. Resolves all 20 curated showcase materials, any `Z = 1..118` element, and arbitrary Gate 2 compounds directly from ULG's Gate 1–2 banks into a packed 96-byte/material GPU Material LUT (density, Young's/shear moduli, Pugh `K/G`, `T_m`, `T_b`, `C_p`, `k`, `ΔH_fus`, `η`, `γ`, complex `(n, k)` Fresnel `F₀`, metallic, roughness, IOR).
- **Coupled GPU Solvers:** Exact principal-axis inertia + DLM (1997) 5-stage symplectic `SE(3)` rigid rotation; overflow-free 2-level Blelloch-scan CSR spatial hash (`<= 131,072` cells, `<= 8` storage buffers/stage, `0` serial `wg(1)` kernels); dormant-when-idle localized WCSPH activation governed by two-plateau fusion and Trouton vaporization enthalpy; symmetric Akinci (2012) `2P/ρ²` Archimedes buoyancy + critically damped volume displacement; Rice–Thomson / Pugh (`K/G`) brittle impact fracture; cold-ceiling vapor condensation into density-adaptive falling droplets; and an 8-storage-buffer GPU Arrhenius chemical reaction kernel (`evaluate_chemical_reactions`) compiled from Gate 2 `discoverReactionCandidates` + `standardReactionEnthalpyReference`.
- **Physical WebGPU Renderer (`src/demos/ulgDynamicsRenderer.js`):** Shared `ULG_MATERIAL_PBR_WGSL` (Cook–Torrance GGX + complex `(n, k)` Fresnel + Planck blackbody incandescence + dynamic incandescent point lighting + softbox IBL + 1024×1024 3×3 PCF shadows), faceted 3D PBR shard geometry inheriting parent optics, curl-advected translucent steam/gas plumes, and 2-pass bilateral-smoothed `rg32float` Kirchhoff/Snell-refracting water with foreground depth-rejection and `ulg_aces_filmic` tonemapping.

---

### 3. ULG Continuum Studio — Schroeder Spatial MLS-MPM Engine (`index.html?studio=1`)

**Why it's cool**
Continuum Studio is ULG's flagship high-accuracy fluid, solid, phase-change, and reactive continuum workbench. Stage any combination of the 118 elements and compounds inside a configurable thermal chamber (with heated/cooled walls, atmosphere, and per-body solid carrier modes) and watch **Iron–Ice Quench** (1850 K molten iron melting coherent rigid ice into rising steam), **Sodium in Water** (exothermic `Na + H₂O → NaOH + H₂` with product creation and reactive plumes), **Cesium + Fluorine** (multi-level halogen-alkali reaction fronts), **Water Cycle** (closed evaporation and ceiling condensation), **Water Dam Break** (real-time free-surface liquid flow), **Liquid Mercury** (relativistic `Z = 80`), or **Cobalt-60 in Water** (nucleon-conserving isotope decay lighting up real blue Frank–Tamm Cherenkov glow) — rendered through smooth real-time 3D marching-cubes liquid/solid isosurfaces with underwater refraction.

**What it is technically**
- **Schroeder Spatial (`SS`) Hierarchy & MLS-MPM/APIC:** One immutable GPU spatial epoch (`SCHROEDER_SPATIAL_EPOCH_DIRECTORY_ABI`) serving six derived views (mechanics node, exact-near, cross-level, aggregate-far/multipole, solid proxy, render) while keeping physical representation, law activation, contact proxy, dynamic LOD, and render LOD strictly separated. Single-pass incremental GPU CSR migration, linear-time `O(A)` phase-slot dynamic LOD (`1 ↔ 8` refinement/coarsening), unified SS solids (`SOL-0..6`) with live FLIP solid-liquid slip, and 2-level First-Class Air.
- **Exact Ledgers, Inline Polytopes & Compiled Law-IR:** Exact 9-limb `2^-149` binary-dyadic integer mass & `Σ(U − S)` energy ledgers across melt release, reactions, walls, and cross-level reflux; inline WGSL Tier-1 Gate 2 Polytope Atlas EOS (`eval_polytope_atlas_bank_2d`), live Tier-2 A3 radiative flux coupling, and Tier-3 A6 PeerCompute/Eshkol/Moonlab escalation; declarative Law-IR → WGSL compiler (JS + zero-LLVM C99 Eshkol emitter) + `LawDagEpochScheduler`; packed 7/8-buffer GPU IMEX Thermal PCG.
- **Decoupled Presentation & Hard GPU Budgets:** Worker-owned `OffscreenCanvas` WebGPU presenter delivering `>= 54 Hz` decoupled latest-committed-state motion (`72–113 Hz` across all 5 active presets) with GPU marching-cubes isosurfaces, 2×2 bilinear foreground-depth-rejected Snell refraction, Cauchy dispersion, volumetric raymarched plumes, and verified Section 3 GPU budgets (`<= 2` submits/substep, `<= 16` indirect dispatches/substep, `0` host waits/substep, `1.2–1.5x` real-time on `water-realtime`).

---

### 4. ULG Material Physics Lab — Periodic Table Engine & 6-Tab Backfeed (`elements-lab.html`)

**Why it's cool**
Select any of the **118 elements and isotopes** from an interactive IUPAC Periodic Table, type any chemical formula (`H2O`, `SiO2`, `NaCl`, `CH4`, `Fe2O3`, `H2SO4`) — or pass it straight in the URL (`elements-lab.html?formula=SiO2`) — or combine two reactants (`Na + H2O`, `HCl + NaOH`, `CH4 + O2`) in the Chemistry Combiner. With one click on **Backfeed**, ULG derives that molecule from first principles on WebGPU and pipes it simultaneously through **all 6 live 3D quantum-to-continuum simulations**: composite nuclear structure, 3D electron orbitals, 2D Maxwell light scattering & crystal band optics, vibrating atomic MD lattice, molecular orbitals / reaction barriers / IR vibrations, and an interactive 3D pressure-temperature phase polytope! Toggle **Relativistic Dirac–KS ON/OFF** on Gold (`Z = 79`) to watch Gold literally turn silver when relativity is disabled and return to gleaming gold when turned back on.

**What it is technically**
1. **Nuclear Physics (`10⁻¹⁵ m`):** Full `(Z, A)` binding energy `B(Z, A)` (liquid-drop + Strutinsky shells + pairing), finite nuclear radius `R_nuc(A)`, Woods–Saxon nucleon density volumes, Bateman isotope decay chains, deformed nuclear fission volumes, and symplectic Visscher 1D quantum barrier-tunneling TDSE (`nuclearStructureGpu.js`).
2. **Relativistic Atomic QM (`10⁻¹⁰ m`):** Full 4-component radial Dirac–Kohn–Sham (`dirac-4comp-gpu+qed`, zero per-SCF host readbacks, exact `(αZ)²` small-component norm & non-perturbative `j = l ± 1/2`), Uehling/Welton QED corrections, GPU ΔSCF ionization energies, and `50K–500K`-point WebGPU volumetric orbital & spin-density clouds (`radialKohnShamWebGpu.js`, `orbitalPointCloudWebGpu.js`).
3. **Solids, Optics & Spin (`10⁻⁹ m`):** Periodic bulk DFT with spin-polarized Dudarev `DFT+U` and 3D-FFT Tran–Blaha `mBJ` (`periodicBulkDftWebGpu.js`), Kubo–Greenwood + Drude + Pauli-blocking optical dielectric tensors (`electromagneticClosureWebGpu.js`), a live `128×128` symplectic Yee–Taflove 2D Maxwell–ADE-FDTD optical cavity with 20 driven 3D Dirac–KS shells (`photonShellOpticsWebGpu.js`), 3D TD-KS/Optical-Bloch photon wavepackets, Landau–Lifshitz–Gilbert magnetic spin lattices, and Bloch–Grüneisen electron transport.
4. **WebGPU MD & Phonons (`10⁻⁸ m`):** DFT-fitted Morse/EAM/Stillinger–Weber Velocity-Verlet MD chambers (`elementMdClosureWebGpu.js`) with live temperature control, mechanical strain, acoustic/shear waves, GPU radial distribution function `g(r)`, Lindemann melting detection, and VACF FFT phonon VDOS `g(Ω)`.
5. **Molecules, Reactions & Recursive Compound Backfeed:** 100% WebGPU RHF, climbing-image NEB transition-state barriers (`climbingImageNEBWebGpu.js`), multi-step Kozuch–Shaik kinetics, geometry optimization & isotopic vibrational modes (`H₂O` vs `D₂O`), 3D reactive collision MD, and `deriveCompoundBundleWebGpu` recursive feedback (`recursiveCompoundPipeline.js`).
6. **4-Phase Convex Polytope Atlas:** Automated phase-diagram decomposition into convex `A x <= b` half-space polytopes along computed coexistence curves with GPU Chebyshev fits (`polytopeAtlasBuilder.js`), interactive `(T, P)` probe cursor (`Lab 10 GPa` / `Planetary 1 TPa`), and fail-closed content-addressed OPFS/IndexedDB persistent caching (`polytopeAtlasPersistentCache.js`).

---

### 5. ULG Organic Chemistry Lab (`organic-lab.html`)

**Why it's cool**
Explore organic chemistry as live 3D quantum and dynamic matter instead of static textbook stick diagrams. Inspect realistic biomolecules in Ball-and-Stick, CPK van der Waals, or Licorice views; flip **exact mirror planes** to compare R/S stereoisomers (`L-` vs `D-Alanine`); toggle glowing 3D **Hückel $\pi$-molecular orbital lobes**; click any atoms to measure exact bond lengths, angles, and dihedrals; turn on **live reactive bond-order MD** to watch covalent bonds stretch, vibrate, break, and reform; and run live 3D spatial **Belousov–Zhabotinsky** chemical oscillators, **Frank chiral symmetry breaking**, and **prebiotic RAF autocatalytic networks**.

**What it is technically**
Pure direct-WebGPU renderer (`chemBioWebGpuRenderer.js`, zero Three.js, 1 submit/frame) driving three canonical Universal Law Graph modules: `organic-molecular-graph-hybridization@1` (all-element electronic configuration, hybridization, exact mirror inversion, GPU Hückel $\pi$-MO eigensolver & volumetric point clouds, QEq electronegativity-equalized partial charges), `reactive-bond-order-md@1` (3D Morse + Lennard-Jones + QEq Langevin dynamics with continuous bond-order transitions), and `acid-base-catalysis-kinetics@1` (pKa protonation equilibrium + GPU reaction-diffusion autocatalytic PDEs).

---

### 6. ULG Biophysics & Emergent Life Lab (`life-lab.html`)

**Why it's cool**
Ask what life looks like not just on Earth, but across liquid-methane Titan, ammonia oceans, supercritical worlds, and Venusian sulfuric-acid clouds — and watch it assemble itself on your GPU. Simulate amphiphiles spontaneously closing into protocell vesicles, biopolymers folding under physical interactions, error-prone template replication evolving sequences, excitable membranes firing action potentials, and Turing reaction-diffusion patterning living tissues. Best of all, open the **1:1 Specimen Vivarium Aquarium** (either from built-in planetary presets or directly from any creature you abducted with your UFO in **ULG Universes**): watch unique procedural alien animals and plants — zero canned anatomy templates — walk, swim, or glide with GPU-skinned gaits and 3D Turing-patterned skin.

**What it is technically**
Five WebGPU biophysics engines (`amphiphile-membrane-self-assembly@1`, `biopolymer-folding-catalysis@1`, `template-replication-evolution@1`, `chemiosmotic-bioenergetics-electrophysiology@1`, `reaction-diffusion-active-matter@1`) unified with ULG's 6-stage Emergent Alien Ecosystem architecture:
`Planetary Habitat Tensor → GPU Phylogenetic Cladogenesis (evolutionaryCladogenesisGpu.js) → Continuous Developmental Genomes (developmentalGenome.js) → WebGPU 3D Implicit SDF + Surface-Nets Skinned Mesh & 3D Turing Integument Baker (organismSdfMorphogenesisGpu.js) → GPU Multi-Trophic Surface Ecosystem (surfaceEcosystemGpu.js) → 1:1 Vivarium Controller`. Genomes serialize compactly into shareable URLs (`buildLifeLabXenobiologyUrl`), guaranteeing bit-consistent 1:1 fidelity between Universes and Bio Lab.

---

### 7. ExoWebTUI Multi-Window Desktop (`desktop.html`)

**Why it's cool**
Instead of juggling six browser tabs, launch **ExoWebTUI Desktop** to run all six ULG WebGPU simulations inside one draggable, resizable, tileable retro scientific workstation OS — complete with a responsive single-window phone mode. Click any abducted alien or sampled molecule inside Universes and watch Bio Lab, Material Physics Lab, or Material Dynamics open right next to it in the same workspace. Switch between **Section 9**, **Paper Light**, **Amber**, and **Matrix** workstation themes, pick animated cell-canvas wallpapers, and toggle a full 5-pass retro WebGL2 display shader stack (CRT tube curvature, VHS signal artifacts, phosphor persistence, scanlines, and an interactive **`⚡ DEGAUSS`** magnetic coil wobble).

**What it is technically**
Integrates `@exotui` (`TiledWorkspace`, `WorkbenchWindowHost`, `webPresenter`, `SHELL_THEMES`, `SHELL_BACKGROUND_FIELDS`, and `CANVAS_SHADERS`) via `ulgExoWebTuiDesktop.js`, `ulgDesktopShaderStack.js`, and `ulgExoWebTuiBridge.js`, coordinating cross-frame theme palettes, CRT sync, and query-aware non-reloading sibling lab window launches (`openSiblingLab`) over `postMessage`.

---

## Architecture Under the Hood

### The Four-Engine Triad

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   ULG (Browser-Native WebGPU Runtime)                      │
│  Schroeder Spatial (SS) Scale Atlas (10^-15 -> 10^+25 m) · MLS-MPM / APIC  │
│  Hybrid DLM Rigid + WCSPH · Gate 1-2 Quantum/DFT/MD/Polytopes · GGX PBR    │
│  Exact 9-Limb 2^-149 Mass & Energy Ledgers · Declarative Law-IR -> WGSL    │
└──────────────────────────┬───────────────────────────┬─────────────────────┘
                           │ Tier-3 closure misses     │ Schedule admission,
                           │ & Law-IR compilation      │ G5 CAS leases &
                           ▼                           │ WebRTC P2P tiles
┌──────────────────────────────────────┐    ┌──────────▼─────────────────────┐
│  Eshkol (Math & Exact AD Compiler)   │    │  PeerCompute Fabric            │
│  github.com/tsotchke/eshkol          │    │  github.com/MetaverseJS/       │
│  • Warm browser WASM VM worker       │    │  peercompute                   │
│  • Compiler-native exact AD (no FD)  │    │  • Slim peercompute/core.js    │
│  • Zero-LLVM C99 Law-IR -> WGSL      │    │  • ComputeManager / GPUHub     │
│  • Multidimensional Chebyshev fits   │    │  • StateManager & G5 CAS       │
└──────────────────┬───────────────────┘    │  • SpatialTileLeaseBroker      │
                   │ quantum probes &       │  • RFC 5389 STUN / 5766 TURN   │
                   │ reference contracts    │    + WebRTC DataChannel mesh   │
                   ▼                        └──────────┬─────────────────────┘
┌──────────────────────────────────────┐               │
│  Moonlab (Quantum Simulator)         │◄──────────────┘
│  github.com/tsotchke/moonlab         │
│  • Warm browser WASM/WebGPU worker   │
│  • State vector, tensor nets, VQE    │
│  • Quantum spectra & strong-field    │
│    reference contracts               │
└──────────────────────────────────────┘
```

### Two Unifications & Tier 0–3 Closure Economy

- **Unification 1 — Schroeder Spatial (`SS`):** One GPU-resident multiscale hierarchy with active-node compaction and dynamic level refinement, maintaining strict separation across five authorities (physical representation, law query/activation, contact proxy, dynamic LOD, render LOD).
- **Unification 2 — Tier 0–3 Closures:**
  - **Tier 0:** Fast bulk continuum/MLS-MPM substrate on quiescent regions.
  - **Tier 1:** Provenance-bound cached convex polytope Chebyshev surfaces (`A x <= b`) evaluated inline in WGSL.
  - **Tier 2:** Representative homogeneous-region GPU sampling expanding envelopes before escalation.
  - **Tier 3:** Warm browser WASM/WebGPU local or PeerCompute-distributed Eshkol AD + Moonlab quantum derivation fenced by G5 CAS reservations and persisted to OPFS/IndexedDB.

### Formal Scale-Ladder & Architecture Status

All **9 of 9** Scale-Ladder and Architecture 1.0 gates (`G5`, `G7`, `Gate 0` Foundation, `Gate 1` Periodic Table `Z = 1..118`, `Gate 2` Reactions & Polytope Atlas, `Gate 3` Continuum Substrate & Hard GPU Budgets, `Gate 4` Decoupled Studio Presentation, `Gate 5` Planetary-to-Supergalactic Cosmology + WebRTC TreePM, and `Gate 6` Architecture 1.0 Law-IR/Parallelism/OPFS Hot-Swap) are formally verified and accepted with zero AI/ONNX bloat in the shipped bundle (`~41 MB` `dist/`, `0` `ort-wasm` assets).

**Honest Scientific Governance:** Every solver and closure exposes explicit accuracy-tier metadata and retains `scientificValidation: false` / `fullPhysicsValidation: false`. Offline G7 comparisons against NIST, CODATA, AME2020, PubChem, Materials Project, PREM, Lane–Emden, and cosmological `P(k)` remain advisory diagnostics rather than hidden runtime admission gates.

---

## Quick Start & URL Deep Links

Requires **Node.js >= 22** and a WebGPU-capable browser (Chrome/Edge 121+, Safari 26+, or Vulkan-enabled Chromium).

```bash
npm install
npm run dev          # Start local dev server (all 7 apps on Vite)
npm test             # Run the host verification suite
npm run build        # Build production bundle in dist/
npm run build:pages  # Build & verify the GitHub Pages bundle in docs/
```

### Try Direct Deep Links Right Now
- **40-OOM Coalescence Tour:** `https://tsotchke-corporation.github.io/ulg/universes.html?sol=1` (click **`▶ Tour`**)
- **Material Dynamics (512-body 24-layer Water Bath + 960 K Sphere + Fracture + Reactions):**
  `https://tsotchke-corporation.github.io/ulg/dynamics.html?preset=toychest-mix&count=512&bathDepth=24&sphereT=960&frac=0.5&rxn=1&seed=20284884`
- **Load Any Molecule Directly Into Material Physics Lab 6-Tab Backfeed:**
  - Silica (`SiO₂`): `https://tsotchke-corporation.github.io/ulg/elements-lab.html?formula=SiO2`
  - Water (`H₂O`) Live MD: `https://tsotchke-corporation.github.io/ulg/elements-lab.html?formula=H2O&tab=md&T=290`
  - Gold (`Z = 79`, relativistic optics): `https://tsotchke-corporation.github.io/ulg/elements-lab.html?el=Au&tab=crystal`
- **Distributed PeerCompute WAN Stack (STUN/TURN/ICE):**
  Run `node scripts/peercompute-wan-dev-stack.mjs` (see [`plan/todo/peercompute-wan-runbook.md`](plan/todo/peercompute-wan-runbook.md)).

### Native WebGPU Verification (Headless Vulkan)
```bash
# Run individual native Vulkan GPU suites one at a time
ULG_RUN_NATIVE_WEBGPU=1 node --test --test-concurrency=1 tests/tourCoalescenceAndLabBackfeed.native.test.mjs
ULG_RUN_NATIVE_WEBGPU=1 node --test --test-concurrency=1 tests/hybridRigidSphDynamics.native.test.mjs
ULG_RUN_NATIVE_WEBGPU=1 node --test --test-concurrency=1 tests/mobileAndContextUiRevamp.native.test.mjs
```

---

## Key Documentation & References

- **Active Roadmap & Performance Budgets:** [`plan/CURRENT-PLAN.md`](plan/CURRENT-PLAN.md)
- **Live Milestone & Checkpoint Log:** [`plan/STATUS.md`](plan/STATUS.md)
- **Architectural Spine & Rules:** [`AGENTS.md`](AGENTS.md)
- **Detailed Solver & Law Inventory:** [`plan/solver-law-inventory.md`](plan/solver-law-inventory.md)
- **GPU ABI & Closure Table Contracts:** [`ulg-gpu-abi/README.md`](ulg-gpu-abi/README.md)
- **PeerCompute Distributed WAN Runbook:** [`plan/todo/peercompute-wan-runbook.md`](plan/todo/peercompute-wan-runbook.md)
- **Service Asset Staging (Moonlab / Eshkol):** `npm run stage:service-assets`

---

## License

Copyright © 2025–2027 **Tsotchke Corporation**.

ULG is licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)** — see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE) for full terms. Any modified version made available over a network (including browser-hosted or SaaS deployments) must make its complete corresponding source code available under AGPL-3.0-only.

For commercial or closed-source licensing, contact `licensing@tsotchke.net`.

# Detailed development log: `feat/workshop-continuous-zoom-dt-stellar`

- **Branch:** `feat/workshop-continuous-zoom-dt-stellar`
- **Started:** 2026-12-21
- **Base commit:** `cfff3452` (`feat/workshop-40oom-ss-multiselect`)
- **Publication hold:** ACTIVE (local branch commit only; no push, merge, or Pages deploy).

## 2026-12-21 — Continuous 40-OOM wheel zoom, multi-scale `dt`, & first-principles 1 ly Hydrogen star formation

### Prompt

User asked how to form a sphere of hydrogen `1 ly` across and watch it form a star in ULG Workshop, noting two UX/physics gaps:
1. Mousewheel zoom should be continuous across the full 40-OOM scale range without needing to discretely select scales.
2. Simulation `dt` did not go high enough — astrophysical scales need large physical time steps (days to years, kyr, Myr).

### Response and strategy

1. **Continuous 40-OOM Mousewheel / Pinch / Button Zoom (`src/demos/ulgWorkshopDemo.js`, `src/runtime/unified/workshopUrlState.js`):**
   - Removed the `[0.6 m, 48 m]` and `charS * 5000` camera zoom clamps in favor of continuous logarithmic zooming across `[1e-16 m, 1e26 m]`.
   - Added `syncWorkingScaleFromCamera({ syncUrl })` so continuous scrolling automatically updates `workingScaleM`, HUD `SS: L=...`, gizmo snap step, scale regime highlights, and scale-appropriate `dt` presets while keeping lab-scale `L = 0` (`workingScaleM = 1.0`) exact inside `[0.45 m, 48 m]`.
   - Tuned wheel acceleration (`zoomBase = 1.085` for ticks `1..22`, ramping smoothly up to `2.35` on sustained scroll ticks `23+`, plus `3.50` on `Shift+Wheel`) so lab-scale 22-tick blast zoom stays controlled (`389.44 m <= 480 m`) while crossing `1 m -> 1 ly` in `67` continuous ticks and `2.35 ly -> 0.39 pm` in `92` ticks with zero scale button clicks.

2. **Multi-Scale `dt` Timescale (`src/runtime/unified/workshopUrlState.js`, `workshop.html`, `src/demos/ulgWorkshopDemo.js`):**
   - Extended SI time parsing/formatting across `0.1 ms .. 100 Myr` (`parseSiTimeS`, `parseWorkshopSimDtParam`, `formatSiTimeS`, `formatWorkshopSimDtLabel`, `formatWorkshopSimDtQueryParam`, `getWorkshopSimDtBoundsForScale`), preserving 1-arg `clampWorkshopSimDtS` `[0.1 ms, 25 ms]` lab compatibility.
   - Wired scale-adaptive `dt` log slider + 4 preset chips (`0.2ms/1ms/5ms/1×` at lab; `1d/1yr/5kyr/50kyr` at interstellar `1 ly`; `1kyr/100kyr/1Myr/10Myr` at cosmic) + direct SI text input `#inp-sim-dt` (`1d`, `10yr`, `5kyr`, `1Myr`) + `?dt=` URL persistence.

3. **First-Principles 1 ly Hydrogen Sphere -> Emergent Star Formation (`workshopMaterialPhysics.js`, `workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`, `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`):**
   - Added Gate 1 Hydrogen (`H`) and Helium (`He`) to `WORKSHOP_MATERIAL_CATALOG`, exported `deriveMaterialElementalMassFractions(mat)`, added optional physical `densityKgM3` (`#inp-density`) on primitives, and added `deep_space` (`0 Pa, 20 K, 0 m/s^2`) environment.
   - Added `computePartGasCloudJeansPhysics(part, mat, env)` computing Bonnor–Ebert critical collapse mass $M_{\text{BE}} = 2 R k_B T / (\mu G)$ and free-fall time $t_{\text{ff}} = \sqrt{3\pi / (32 G \rho)}$, activating ULG's canonical `createSelfGravitatingHydroEngine` (`self-gravitating-hydro@1` + `SchroederScaleAtlas` multipole gravity + quantum CAS(2,2)/KS-PBE 2D `(log10 rho, log10 T)` plasma EOS + Gate 1 Gamow `pp`/CNO/3α nuclear burn) strictly from physical thermodynamic/scale state (`!isStatic && rEffM >= 1e7 && (densityKgM3 < 0.1 * rhoSolid || tempK > effGasTempK)`), with zero role tags or preset hacks.
   - Exported `buildWorkshopSelfGravitatingHydroBodies` (translation-invariant, momentum-conserving 3D shape seeding + Terebey–Shu–Cassen uniform solid-body core rotation + mass-scaled `refRhoSim` and free-fall time mapping `tauFfSim = 2.2 / sqrt(M_eff)`).
   - Added zero-copy WebGPU `WORKSHOP_STELLAR_HYDRO_WGSL` + `stellarHydroPipe` in `ulgWorkshopRenderer.js` rendering directly from `selfGravitatingHydroEngine.getResidentBuffer()` in floating-origin 40-OOM render-chart space, suppressed the lab floor plane in `deep_space`, and wired live astrophysical telemetry (`M☉`, `t_ff`, fusing count, `H₂`/`H⁺` fractions, `γ_eff`, `ρ_c`, solar luminosity `L☉`, and `H`/`He` mass fractions).

### Attempts, pivots, and visual verification

- **Pivot 1 (Step-1 core heating & mass-scaled `refRhoSim`):** Initial seeding with `rFrac = 0.02` cusp, `vRot` shear, and unscaled `refRhoSim = 0.08` caused Step-1 viscous heating (`570 kK`) and a `+3.86 dex` density offset pushing a `4.06 M☉` core into premature nuclear bounce (`neutron-star`). Switching to Terebey–Shu–Cassen uniform solid-body rotation (`omegaRot`), `rFrac >= 0.14`, `12 K` deep-space molecular cloud default, and mass-scaled `refRhoSim = 0.08 * effMassSolar^0.88` produced clean textbook progression: `37.4 K` (`Cold Molecular H₂ Nebula`) -> `3.78 MK` (`Ionized Protostar`) -> hydrostatic `Main-Sequence Fusion Star` (`peakRho = 1.21e6 kg/m^3`, `2,932/4,096` fusing, `H 45.7% / He 54.2%`, `nucleonSum = 0.999162`).
- **Pivot 2 (Close-up stellar optics & deep-space Build floor):** Visual inspection of the 5 sequential WebGPU screenshots caught (a) the Build-mode lab floor slicing a `[0, 0, 0]` deep-space sphere in half, (b) oversized close-up additive blobs blowing out to chalk white, and (c) `fmtSi` overflowing at `> 1e21 W`. Suppressing the floor in `deep_space`, adding density-aware parcel compaction & optical-depth attenuation in `WORKSHOP_STELLAR_HYDRO_WGSL`, and extending `fmtSi` + `L☉` luminosity formatting fixed all three. Re-inspected all 5 sequential WebGPU screenshots (`star_01`..`star_05-canvas.png`) confirming clean deep-space sphere -> indigo-violet cold nebula -> amber-gold protostar -> blazing main-sequence star + close-up.
- **Pivot 3 (Blast-zoom regression precision):** `workshopCriticalMassExcursion.native.test.mjs` hit `484.86 m` vs `<= 480.0 m` on 22 synchronous `deltaY=260` wheel ticks; tuning initial `zoomBase` from `1.09` to `1.085` brought 22-tick zoom to `389.44 m` (dead center inside `(24, 480]`) while keeping 1 m -> 2.35 ly continuous wheel zoom at `67` ticks.

### Verification

- Host unit tests & WGSL/ADR-0001 static gates (`tests/workshopContinuousZoomDtStellar.test.mjs`, `workshop40OomAndMultiSelect.test.mjs`, `workshopEmergentPhysics.test.mjs`, `webgpuBrowserCompatibilityAudit.test.mjs`): `19/19 PASS`.
- Native Vulkan `tests/workshopContinuousZoomDtStellar.native.test.mjs`: PASS (`3.57 s`, `0` GPU/page/console errors, off-origin `(+12 ly, -5 ly, +8 ly)` + Strip-All-Labels `relT = 0`, `relLogRho = 0`).
- Native Vulkan regressions: `workshop40OomAndMultiSelect.native.test.mjs` PASS (`11.8 s`), `workshopCriticalMassExcursion.native.test.mjs` PASS (`43.15 s`, `162.3 GW`, `5` Schroeder levels, `camDistAfterZoomOut = 389.44 m`), and `workshopEmergentPhysics.native.test.mjs` all 8 emergent machines + 68 narrowphase + live UI verified green.
- Full host `npm test` + `npm run build`: PASS (`0` fails, `53M dist/`, `0` `ort-wasm`/`onnx`/`wllama`, `0` stray headless Chrome, `0` NVIDIA Xid/OOM).
- ICC v0.10.0 governance: 4 new incident invariants in `.icc/architecture-model.yaml` (`EVIDENCE-PRESENT (ast)`), completion oracle `ulg-workshop-continuous-zoom-dt-stellar` in `.icc/completion-oracles.yaml`, clean-HEAD `test-execution-oracle` receipts, `pre-commit-check --architecture-model`, `guard-diff`, `gate-semantics-audit`, `doc-typed-claims`, `production-audit`, and `reindex --full` + `build-git-history` + `freshness`.

## 2026-12-21 — Simulate-mode object tracking, multi-scale U-235 criticality fix, visual Entity Law Graph inspector, & Floor/Gravity toggles

### Prompt

User asked for four follow-ups in ULG Workshop:
1. Select objects in Simulate mode and zoom in on them, smoothly anchoring orbit controls to the moving object's center.
2. Diagnose and fix why a large `R = 1,112 m` U-235 sphere failed to go supercritical on the first attempt.
3. Add a visual inspector panel showing the full physical Law Graph and which nodes are active for the selected entity.
4. Provide explicit controls to enable or disable the floor plane (`y = 0`) and uniform global gravity.

### Response and strategy

1. **Simulate-mode picking & smooth orbit tracking (`ulgWorkshopRenderer.js`, `workshop.html`, `ulgWorkshopDemo.js`):**
   - Exported `resolveSimulatedSubWorldPose`, `pickSimulatedObjectAtRay`, and `stepSmoothOrbitTrackingTarget`.
   - Clicking any live rigid body/sub-primitive or astrophysical gas cloud in Simulate mode locks orbit controls smoothly onto its live center, updates `#hud-track`, allows zooming/orbiting without unlocking, and unlocks via `Escape`, pan, empty click, or `#hud-track`.
2. **Multi-scale 40-OOM neutronics chart-scale fix (`multigroupNeutronicsGpu.js`, `solidWorldRasterizerGpu.js`, `spatialWorldGpu.js`, `workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`):**
   - Identified two root causes: (a) `VOXEL_NEUTRONICS_WGSL` computed `-D ∇²φ` neutron diffusion leakage using chart `grid.spacing_g` instead of SI `dx_si = dx * chartScaleM`, shrinking off-scale spheres by `1/chartScaleM`; (b) `resolveWorkshopScaleChart` allowed camera zoom `workingScaleM` to override physical `partLevels`.
   - Added `p3 = vec4(chart_scale_m, time_scale_s, 0, 0)` (64 B uniform) to `VoxelNucParams`, scaled diffusion/kinetics/Marshak/heating/disassembly in SI while staying bit-exact at `L = 0`, anchored `globalBaseLevel` strictly to physical parts when non-empty, lowered rasterizer SDF floors from `0.015` to `1e-4`, and preserved `safeGlobalBaseLevel`/`safeChartScaleM` across `adaptGridDomain`.
3. **Interactive Visual Entity Law Graph (`workshopAssemblyCompiler.js`, `workshop.html`, `ulgWorkshopDemo.js`):**
   - Exported `inspectWorkshopEntityLawGraph(compiled, partIdx, telemetry, envOverride)` returning the 12-node, 26-edge physical Law DAG with Active / Scene / Dormant status, first-principles reasons, and live GPU metrics.
   - Added right-dock `[Inspector | Law Graph]` tabs and strict SVG/DOM rendering (`0` `innerHTML`), visually inspected via screenshots (`law_graph_01_u235_active-page.png`, `law_graph_02_fe_ball_settled-page.png`).
4. **Explicit Floor Plane (`y = 0`) & Global Gravity (`g_y`) toggles (`workshopAssemblyCompiler.js`, `workshopMeshPpfGpu.js`, `unifiedMlsMpmContinuumGpu.js`, `spatialWorldGpu.js`, `workshopMultiphysicsGpu.js`, `ulgWorkshopRenderer.js`, `workshop.html`, `ulgWorkshopDemo.js`):**
   - Added `resolveWorkshopEnvironmentSettings`, persisted optional `floorEnabled`/`gravityEnabled` booleans in assembly JSON, gated `mesh_ppf_floor_verts` on `dot(env_vec1.xyz, env_vec1.xyz) >= 0.25`, replaced hardcoded `9.81` friction in `unifiedMlsMpmContinuumGpu.js` with `max(0.0, -mp.spacing_g.w)`, wired live `session.setEnvironment(...)` + `world.setGravityY(...)` + floor visibility, and added `#chk-env-floor` / `#chk-env-gravity`.

### Attempts and pivots

- **Pivot 1 (`partIdx = -1` null guard):** Initial `inspectWorkshopEntityLawGraph` assumed `body` was non-null whenever `partRigidActive` was true (crashed on `clearSelection()` whole-assembly view); guarded `body ? ... : ...` and `gasPhys ? ... : ...` with explicit unit tests.
- **Pivot 2 (`allowBelowFloorY` bounding-sphere corner bug):** Checking `partMinY < -0.02` using 3D bounding-sphere `pos[1] - boundR` falsely triggered on floor-resting boxes (`boundR > sy`), lowering `domainMinY` below `y = 0` on `u235-critical-drop` and weakening outer-ring blast reflection (`2/6`). Scoping `allowBelowFloorY = !env.floorEnabled` restored bit-exact `domainMinY = 0.0` on all floor-on presets (`3/3` Vulkan suites PASS).
- **Pivot 3 (SVG label fit):** Visual inspection of `law_graph_01_u235_active-page.png` caught `"Supercrit (k∞=2.20)"` clipping on the `76px` SVG node rect; shortened to `"k∞=2.20 CRIT"` and verified clean visual fit.

### Verification

- `tests/workshopContinuousZoomDtStellar.test.mjs`, `workshop40OomAndMultiSelect.test.mjs`, `workshopEmergentPhysics.test.mjs`, `webgpuBrowserCompatibilityAudit.test.mjs`: `21/21 PASS`.
- Sequential native Vulkan suites (`3/3 PASS`): `workshop40OomAndMultiSelect` (`11.7 s`), `workshopContinuousZoomDtStellar` (`11.5 s`: exact 1,112 m U-235 JSON `peakKeff = 2.214`, `1.70e23 W`, `14,856 K`; 600 m U-235 `2.214`; U-238 control `0.224 / 300.0 K`; Law Graph `12` nodes / `26` edges; Floor OFF free-fall `y = -1.964 m`; Gravity OFF hover `0.450 m` -> live ON drop `0.140 m`), `workshopCriticalMassExcursion` (`32.7 s`).
- Full host `npm test`: `6,340 pass / 0 fail`; `npm run build`: PASS (`3.66 s`, `0` bloat, `0` AI attr, `0` stray Chrome, `0` Xid/OOM).

## 2026-12-21 — Reusable Periodic Table / Compounds / Isotope / Material Polytope Selector & Nanoscale Crystal Polytope Construction

### Prompt

User asked to consider constructing things at the smallest end of the scale ladder (where material polytopes play a central role) and requested a single reusable Periodic Table selector shared across ULG apps supporting:
- Selecting Element (`Z = 1..118`), Isotope `(Z, A)`, and Material Polytope.
- A second tab for Compounds & Molecules with a bank of common compounds/molecules and the ability to define and add new ones to the catalog.

### Response and strategy

1. **Shared First-Principles Material, Isotope, Polytope & Custom Compound Catalog (`src/runtime/material/materialCatalogStore.js`):**
   - Built one zero-DOM pure-JS catalog combining all 118 Gate 1 elements, 55+ curated common compounds/molecules across 6 physical categories (plus `compounds.json` and `foundation-polytope-atlas.json` auto-merged), Gate 1 isotopes, Ice9 crystal polymorphs (`ice9CrystalCompendium.js`), and Gate 2 4-phase convex `(T, log10 P)` thermodynamic polytope summaries — storing zero hardcoded physical constants.
   - Added `validateAndPreviewCustomCompound`, `addCustomCompoundToCatalog`, `removeCustomCompoundFromCatalog`, and `subscribeMaterialCatalogChanges` persisting sanitized custom definitions under `ulg_custom_material_catalog_v1` in `localStorage` across all ULG apps.
   - Hardened `ice9CrystalCompendium.js` alias maps with `Object.hasOwn` to eliminate prototype-chain collisions (`constructor`/`toString`).
2. **Polytope-Driven Gate 1–2 Physics & Watertight 40-OOM Wulff Crystal Meshes (`workshopMaterialPhysics.js`, `workshopWingsMeshEngine.js`, `workshopAssemblyCompiler.js`):**
   - Extended `parseWorkshopMaterialSpec`, `formatWorkshopMaterialKey`, and `resolveWorkshopMaterial` with optional `polytopeId` (`C#diamond-A4`, `UO2@U-235#fluorite-C1`, bit-exact when null), deriving real polymorph physics strictly from Ice9 pure-geometry `bondingTopology` and `packingFactor` (e.g. Carbon `diamond-A4` transparent sp³ insulator `ρ=3507 kg/m³, σ=1e-11 S/m, IOR=2.40` vs `graphite-A9` opaque conductive sp² semimetal `σ=1.2e5 S/m, μ=0.015` vs `amorphous-coal`; Silica `alpha-quartz` vs `stishovite-C4`; H₂O `ice-Ih` vs `ice-VII`; BN `hexagonal-Bk` vs `zincblende-B3`; Sn `bct-A5` metallic vs `diamond-A4`).
   - Added `createWingsMeshFromIce9Polytope` compiling all 27 Ice9 Wulff `{hkl}` / kinetic Bismuth hopper half-space polytopes into watertight closed-manifold Wings3D `CustomMesh` geometry (`χ = 2`, dihedral crystal hard edges) scaling accurately down to nanoscale/atomic/nuclear regimes (`10⁻¹⁵ m .. 10⁺²⁵ m`) and surfacing polymorph/scale-regime diagnostics in `inspectWorkshopEntityLawGraph`.
3. **Single Reusable UI Component (`src/demos/ulgMaterialPolytopeSelector.js`) Wired Across All 3 Apps:**
   - Built `createUlgMaterialPolytopeSelector` with strict DOM/SVG APIs (`0` HTML string injection), Dark Lab + Paper Light + mobile CSS, live 2D isometric SVG Wulff crystal wireframe compiled dynamically from `buildIce9WulffPolytopeMesh`, Tab 1 (18-col IUPAC Periodic Table with Gate 1 PBR swatch bars + filters + Isotope + Polytope), and Tab 2 (searchable/categorized Compounds & Molecules bank + inline "+ Define & Add Compound" form with live Gate 1–2 preview).
   - Integrated this ONE component into **Workshop** (`workshop.html`, `ulgWorkshopDemo.js` — including direct `◇ Spawn Crystal Polytope` & Inspector `◇ Crystal Habit`), **Material Physics Lab** (`elements-lab.html`, `elementsLabDemo.js` — replacing duplicated `#pt-modal` markup/logic while preserving all legacy DOM IDs), and **Material Dynamics Toychest** (`dynamics.html`, `ulgDynamicsDemo.js`).

### Attempts, visual inspection, and verification

- Visually inspected all 4 live screenshots (`selector_01_pt_carbon_diamond.png`, `selector_02_nanoscale_diamond_wulff.png`, `selector_03_compounds_define_new.png`, `selector_04_compounds_custom_added.png`): verified crisp 118-tile Periodic Table, live WebGPU nanoscale `1 nm` Diamond Wulff crystal (`V:38 E:108 F:72 χ:2`), inline `TiB₂` Gate 1–2 preview, and polished metallic Wulff wireframe stroke contrast, duplicate `(A3)` label suppression, and `H₂SO₄` `ice-Ih` default polytope.
- Unit + Vulkan E2E verification (`tests/ulgMaterialPolytopeSelector.{test,native.test}.mjs`, `elementsLabIce9Crystal.native.test.mjs`, `workshop40OomAndMultiSelect.native.test.mjs`, `workshopContinuousZoomDtStellar.native.test.mjs`, full `npm test`, `npm run build`, and ICC clean-HEAD receipts).

## 2026-12-21 — Simulate-Mode Picking & Zooming on Evolved / Collapsed Astrophysical Objects (`H-2` `29 AU` Collapse)

### Prompt

User shared an assembly JSON (`H-2` sphere, `R = 2.094e10 m`, `workingScaleM = 4.331e12 m` = `29 AU`, `deep_space`) and screenshot (`t = 46.54 yr`, `SS: L=+42 · 29.0 AU`, tiny glowing white/blue star dot), reporting trouble selecting and zooming in on the object after simulation steps changed it.

### Root Causes Found on Live Vulkan GPU

1. **Frozen `t = 0` cloud center & radius (`selfGravitatingHydroGpu.js`, `workshopMultiphysicsGpu.js`, `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`):** After `300` steps (`46.5 yr`), the `H-2` cloud collapsed >100× (`r50 = 0.010`, `r90 = 0.077` sim units = `1.83e8 m`, `7.69 MK` `fusion-ignition`) and drifted `3.15e9 m` off `[0, 0, 0]` (`[+2.48e9, -3.31e8, -1.91e9] m`), while picking, orbit tracking, and framing still used frozen `t = 0` `[0, 0, 0]` & `2.094e10 m`.
2. **Ghost back-wall pick trap + tiny distant hitbox:** At `29 AU`, `vs_stellar_hydro` renders a `~16 px` glow (`min_ndc = 0.015`) while the geometric sphere was `2–5 px` (so halo clicks missed); once zoomed inside `2.094e10 m`, `intersectPrimitivePoseAtRay` returned the back-wall `t1` of the stale ghost sphere on every empty-space click, snapping the camera back to empty `[0, 0, 0]`.
3. **Frame button stuck at `workingScaleM * 0.5` + oversized close-up sprites:** `frameCameraToAssembly()` clamped `refExt` up to `workingScaleM * 0.5`, refusing to zoom in from `29 AU`; `shUniforms.pt_size_world` stayed at `0.42 * hydroScaleM` (42× larger than the collapsed star).

### Fix & Verification

- Expanded `selfGravitatingHydroGpu.js` fixed-size GPU telemetry reduction (`64 B -> 128 B`, `0` extra passes/submits, `0 B` particle readback) to publish exact IEEE-754 live GPU `comSim`, density-weighted `corePosSim`, and 7-bin log-radial quantiles (`r50Sim`, `r90Sim`, `meanRadiusSim`, `maxRadiusSim`), surfaced as `liveComSiM`, `liveCorePosSiM`, `liveRadiusM`, and `liveCoreRadiusM` in `workshopMultiphysicsGpu.js`.
- Exported `resolveSimulatedHydroCloudState`, switched hydro picking to front-surface-only + `22 CSS px` screen-space angular pick cone fallback, scaled `shUniforms.pt_size_world` smoothly with `r90Sim`, and added a floating-origin 3D cyan tracking reticle in `ulgWorkshopRenderer.js`.
- Wired `resolveSimTrackWorldState`, live-bounds `frameCameraToAssembly` (removing the `workingScaleM * 0.5` lock and calling `syncWorkingScaleFromCamera`), `#hud-track-zoom` (`⌖ Zoom` / `F` / `0`), Parts-list `dblclick`, and off-lab/zoom-in wheel acceleration while keeping lab blast zoom-out precision bit-exact.
- Verified visually (`h2_01_29au_locked-canvas.png`, `h2_02_zoomed_closeup_star-canvas.png`), unit + Vulkan E2E (`workshopContinuousZoomDtStellar`, `workshopCriticalMassExcursion`, `workshop40OomAndMultiSelect`, `ulgMaterialPolytopeSelector`), full `npm test`, `npm run build`, and ICC gates.


## 2026-12-22 — 40-OOM Scale-Ladder Default Machines (`10..17`), `u235-critical-drop` `100 m..2 km` Buildings & Cars + Multi-km Expansion Fidelity, & Protoplanetary Disk N-Body Fix

### Prompts

1. Add default machines spanning the full 40-OOM scale ladder (nanoscale mechanical protein, nanoscale diamondoid gears, Hoover Dam hydroelectric generator, protoplanetary disk forming planets, stellar nebula forming a star, stellar Dyson ring, galactic nebula forming a spiral galaxy, Big Bang cosmic web).
2. Add realistic-material buildings and cars at periodic distances (`100 m`, `250 m`, `500 m`, `1 km`, `2 km`) to `u235-critical-drop`.
3. Restore the massive multi-km blast expansion on `u235-critical-drop` at `dt = 25 ms` when zoomed out before starting simulation.
4. Fix protoplanetary disk N-body physics where pebbles and embryos kept orbiting the empty spot where the protostar used to be.

### Response and strategy

1. **8 Multi-Scale Default Machines (`10..17`, 6 nm → 200 Mpc) (`workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`, `compressibleMultiphaseFvmGpu.js`, `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`, `workshopUrlState.js`):**
   - Added `10. nano-atp-synthase` (15 nm biological F₀F₁ rotary protein motor), `11. nano-diamondoid-gears` (6 nm Ice9 diamond/SiC/c-BN/sapphire planetary nanogears), `12. hoover-dam-hydro` (220 m concrete/granite arch dam + 20 bar Lake Mead hydrostatic head + 316LN penstock + Francis turbine + Cu/Nd Faraday generator), `13. protoplanetary-disk-planet` (9 AU snow-line pebble accretion + 18 composite embryos), `14. stellar-nebula-star` (1 ly H₂ molecular cloud → Main-Sequence fusion star), `15. stellar-dyson-ring` (12-segment 1 AU Dyson collector orbiting live 1 M☉ star under gravity + Stefan–Boltzmann irradiation), `16. galactic-nebula-spiral` (100 kly spiral galaxy via `createGalacticParticleMeshEngineWebGpu` + NFW DM halo + SMBH), and `17. big-bang-cosmic-web` (200 Mpc FLRW 3D-FFT TreePM + live `P(k)` via `createSupergalacticTreePmSessionWebGpu`).
   - Added `chartScaleM` (`VoxelFvmParams.p4.x`) hydrostatic pressure scaling and constant-head gravity-fed reservoir inflow in `compressibleMultiphaseFvmGpu.js`, live central star monopole gravity + Eddington-capped Stefan–Boltzmann irradiation in `workshopMultiphysicsGpu.js`, 5-mode zero-copy `WORKSHOP_STELLAR_HYDRO_WGSL` + liquid/whitewater scattering + multi-km optical depth `vol_scale` in `ulgWorkshopRenderer.js`, and `<optgroup>` preset selector + scale-regime `dt` adoption in `ulgWorkshopDemo.js`.
2. **`u235-critical-drop` `100 m..2 km` Buildings & Cars + Camera-Invariant Multi-km Blast (`workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`, `ulgWorkshopRenderer.js`):**
   - Added 14 realistic-material dynamic buildings (`CaCO3` concrete, `Fe` steel, `SiO2` glass, `Al` roofing, `Cu` masts) and balanced 50/50 sedans (`Fe`/`Ti` unibodies, `Al` cabins, `SiO2` front/rear glass, `Cu` engines, `C` tires) at `100 m`, `250 m`, `500 m`, `1 km`, and `2 km` (`0` disconnected weld splits, exact `y = 0` grounding, `< 0.2 mm` pre-detonation settling).
   - Removed the `&& explicitIsLab` camera-zoom override in `resolveWorkshopScaleChart` so zooming out to `122 m` (`L = 7`) before clicking `Simulate GPU` preserves the exact `L = 0` identity chart around the U-235 core, restoring full multi-km expansion (`14` Schroeder levels, `28.7 km` span, `3.61 km` fireball/plume, `1,071–2,500 bar` at `dt = 25 ms`).
3. **Protoplanetary Disk Live GPU N-Body Fix (`protoplanetaryDiskFormationGpu.js`, `workshopMultiphysicsGpu.js`, `selfGravitatingHydroGpu.js`, `ulgWorkshopDemo.js`):**
   - Bound `rigidSession.getResidentBodiesBuffer()` directly at `@binding(2)` of `step_protoplanetary_pebbles` (`RigidBodyFrame`, `.v4-live-rigid`, deleting host-copied `embryoSummaryBuf`), so pebbles read live GPU protostar `pos`/`vel`/`mass` and all 18 embryos on every substep and gas drag co-moves with live `star_vel`.
   - Removed unphysical lab-frame `linearDrag: 0.012` on orbiting embryos, imposed exact zero-momentum barycentric ICs (`P_total === 0`), aligned `getEmbryoRenderSpheres()` to the `[ox, oy, oz]` world pebble frame with live `syncRenderBodies: true`, reset `userPinnedDt = false` when explicitly loading another preset, and caught `AbortError` cleanly on `selfGravitatingHydroGpu.js` `dispose()`.

### Verification

- Visually inspected all 8 scale-ladder WebGPU canvas screenshots (`nano-atp-synthase` through `big-bang-cosmic-web`), updated `protoplanetary-disk-planet-canvas.png` (star dead-center inside concentric orange silicate ring & icy belt), and `u235-critical-drop` ground-zero, `100 m` avenue, `1 km` civic tower, and `28.7 km` multi-km blast fireball screenshots.
- Native headless Vulkan suites (`7/7` PASS): `workshopScaleLadderPresets` (all `8/8` machines + Strip-All-Labels + Hoover Dam 0g causality + `proto.starDriftAu = 0.0698 AU` + `[u235-zoomed-blast]` `14` levels / `28.7 km` span / `3.61 km` plume), `workshopCriticalMassExcursion` (`14` downrange bodies, `0` weld splits, `0.000 mm` low-`dt` resting stability, `23/24` props, `5/6` outer targets, mobile zoom), `gate5Astrophysics`, `topDownLawGraph`, `ulgMaterialPolytopeSelector`, `workshop40OomAndMultiSelect`, `workshopContinuousZoomDtStellar`, plus `8/8` original Workshop machine long runs & Eshkol distillation.
- Full host `npm test` (`6,349 pass / 0 fail` across `6,624` tests), `npm run build` (`4.04 s`, `0` bloat), `XID_OOM = 0`, `0` stray headless Chrome, and ICC v0.10.0 architecture/governance gates.

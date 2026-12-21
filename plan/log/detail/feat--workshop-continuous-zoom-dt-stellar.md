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

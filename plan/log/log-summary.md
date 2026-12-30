# Development summary

Concise, durable progress, decisions, and pivots for ULG (`vibe-plan` summary
log). Do not duplicate full commit history or routine chat; maintain detailed
per-branch prompt/attempt/pivot logs under `plan/log/detail/` (`/` replaced
with `--`).

Add dated entries in reverse chronological order when there is something worth
preserving.

## 2026-12-30

- Merged & published **`feat/workshop-workspace` to `ulg2` / GitHub Pages** (authorized `ulg2` merge & GitHub Pages deploy; future feature branches resume strict publication hold): **Workshop workspace UI revamp audit fixes, magnetic field lines anti-flicker & AA ribbons, and paused COM camera-follow fix** (`ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`, `workshop.css`, `ulgRetroTheme.css`, `workshopLabRange.js`, `workshopLayoutController.js`, `workshopFinder.js`, `workshopInspectorEdit.js`, `workshop.html`, `tests/workshop*.{test,native.test}.mjs`, `tests/ulgMaterialPolytopeSelector.native.test.mjs`, `.icc/architecture-model.yaml`):
  - Fixed magnetic field lines flickering & multi-level jagged stepping via GPU EMA display smoothing (`em_fl_smooth_field`, `alpha = 0.14` live / `1.0` snap / `0` paused), hysteresis-locked whole-field seed bounds (`smoothedEmFlBounds`), `session.simTimeS` wave (`±6%`), clamped multi-level Schroeder RK2 stepping, anti-aliased screen-space ribbon quads (`emFieldLineRibbonPipe`), and gating unanchored COM camera follow on `simPlaying` (`fission` paused `4.31 -> 0.0000 RGB`, 1-step `5.646 -> 0.3448 RGB`; `fusion-tokamak` paused `3.55 -> 0.0000 RGB`; `electric-motor-cart` paused `7.903 -> 0.0000 RGB`, 1-step `14.924 -> 4.2961 RGB`, visible contrast `15.0734 RGB`).
  - Fixed stacked `.law-metric-cell` layout & `#law-graph-entity-badge` ellipsis, inactive mobile `Simulate` icon/border contrast, hardcoded teal/green CSS tints, Paper Light `:not([data-ulg-lab="workshop"])` scoping, inspector `Escape` revert+blur, `#parts-list` roving `tabIndex`, `workshopLabRange.js` manual decimal/odd step validity + `Escape` blur, dock-collapse focus restoration, and stale Workshop test selectors (`#mobile-backdrop.hidden`, `.hdr-actions`, catalog finder helpers).
  - Verified `67/67` Workshop host unit tests + `py_compile`, **12/12** sequential headless Vulkan Workshop suites (noting two earlier contended `frontWz=-0.75/-0.79` runs during an external `ulg-games` Vulkan job before the uncontended `152.0 s` PASS), `6,387/0/284` host `npm test` (`101.5 s`), `npm run build` (`10.63 s`), `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`, and invariant `workshop-em-field-lines-temporal-stability-and-aa-ribbon`. See [`plan/log/detail/feat--workshop-workspace.md`](detail/feat--workshop-workspace.md).

- Merged & published **`feat/workshop-desktop-pane-dismiss` to `ulg2` / GitHub Pages** (authorized `ulg2` merge & GitHub Pages deploy; future feature branches resume strict publication hold): **desktop-dismissable Workshop side panes, WebXR-gated VR/AR button, Theme button removal, and Laws button relocated under Physics pane** (`workshopLayoutController.js`, `workshop.html`, `ulgWorkshopDemo.js`, `tests/workshopControlLayout.{test,native.test}.mjs`, 3 existing native Workshop suites, `ulg-core/verify/verify_phase9_workshop_and_studio_live.py`):
  - Made `#btn-close-left` / `#btn-close-right` visible on desktop inside sticky `.dock-sticky-head` headers (dismissing panes via `setDockCollapsed(..., true, { restoreFocus: true })`), fixed consistent `aria-expanded`/`aria-pressed`/`.active` header toggles with `Build`/`Physics` labels (icon-only `981–1080 px`), and added desktop-only docked viewport edge restore tabs (`▸ Build`, `Physics ◂`).
  - Split `#panel-right` into a 3-band flex column (`.dock-sticky-head` / `.dock-scroll-body` / `.dock-sticky-foot`) moving `#btn-open-law-graph` (`⚛ Laws — All 19 Families`) underneath the Physics pane with zero overlap (and auto-dismissing mobile drawer on click); hid `#btn-workshop-xr` until `immersive-vr`/`immersive-ar` is detected (or active); removed `#btn-theme-toggle` while preserving URL/ExoWebTUI theme sync and exposing `window.__ulgWorkshop.setTheme(...)`.
  - Verified `23/23` focused unit tests + `py_compile`, **6/6** sequential headless Vulkan native suites (`workshopControlLayout` incl. 7 screenshots + `large-2560x1440-canvas.png` + WebXR detection context, `workshopEmergentPhysics`, `workshopPeerComputeAndLawGraph`, `workshopSsEmLinesAndEmbeddedLabs`, `workshopTemplatesClipboardAndNuclear`, `workshopWings3dAndWebxr`), `6,382/0/283` host `npm test` (`102.5 s`), `npm run build` (`3.67 s`, `54M`), `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`, `DOCS_CLEAN`, `ZERO_AI_ATTR`. See [`plan/log/detail/feat--workshop-desktop-pane-dismiss.md`](detail/feat--workshop-desktop-pane-dismiss.md).

- Merged & published **`feat/workshop-control-layout-reorg` to `ulg2` / GitHub Pages** (authorized `ulg2` merge & GitHub Pages deploy; future feature branches resume strict publication hold), redesigning the **ULG Workshop control layout (`320 px` mobile → `3840 px` 4K)** via 3-angle ICC adversarial analysis + `ADR-0008` (`src/demos/workshopLayoutController.js`, `workshop.html`, `src/demos/ulgWorkshopDemo.js`, `src/demos/workshopScaleLabController.js`, `src/demos/ulgWorkshopWingsController.js`, `src/demos/ulgMaterialPolytopeSelector.js`, `src/styles/ulgRetroTheme.css`, `tests/workshopControlLayout.{test,native.test}.mjs`, `.icc/architecture-model.yaml`):
  - United all authoring in `#panel-left` (Parts + Selected Part Material/Inspector side-by-side on wide displays, Material Brush with live Gate 1–2 readout & Match/Apply sync + all 3 geometry spawners, Library/Templates/Share) and physics/observers in `#panel-right` (Sim telemetry+`dt`+Env, EM+Volumetric Overlay, Laws+Eshkol, Labs, shared bottom `#card-scale-atlas`) with zero CSS `order:` jumping.
  - Replaced absolute viewport overlays with zero-overlap `.viewport-overlay-grid` (keeping `(0..36, 0..36)` click-through, centered floating `#wings-toolbar` & new Simulate `#sim-tool-bar`), fixed live mobile `ReferenceError: setMobileDrawer is not defined` and `900`/`980 px` mismatch, fixed `#btn-workshop-labs` toggle, fixed touch Wings3D modal sculpting + upward `Actions ▾` menu + `Exact #` button, fixed Law Graph mobile safe-center scroll, added desktop dock collapse (`◧`/`◨`, `[`/`]`), coarse-pointer `16 px` inputs + `>= 34–40 px` touch targets, opaque sticky nav bars, and scoped Paper Light blanket `!important` rules away from Workshop.
  - Verified `23/23` focused unit tests, `6,382/0/283` host `npm test`, `npm run build` (`3.12 s`, `54M`), **12/12** sequential headless Vulkan native suites (`workshopControlLayout` across `320×640`..`3840×2160` + 7 visually inspected screenshots + `large-2560x1440-canvas.png` + all 11 existing Workshop/cross-app suites, `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`). See [`plan/log/detail/feat--workshop-control-layout-reorg.md`](detail/feat--workshop-control-layout-reorg.md).

## 2026-12-29

- Merged & published **`feat/workshop-fusion-energy-release-and-coupling` to `ulg2` / GitHub Pages** (authorized `ulg2` merge & GitHub Pages deploy; future feature branches resume strict publication hold), adding **first-principles structural range materials (`150 m .. 6.5 km`), gamma-ray volumetric optics & condensed fusion energy coupling, Preset 19 & 9 stability fixes, Z-fighting fix, and visible live yield HUD** (`workshopMultiphysicsGpu.js`, `compressibleMultiphaseFvmGpu.js`, `unifiedMhdPlasmaEmGpu.js`, `multigroupNeutronicsGpu.js`, `schroederFieldTreeGpu.js`, `workshopAssemblyCompiler.js`, `materialPbrOpticsBridge.js`, `materialDynamicsBank.js`, `workshopMaterialPhysics.js`, `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`, `workshop.html`, `ulgEmSpectrumWgsl.js`, `tests/workshopFirstPrinciplesMaterials.test.mjs`, `tests/workshopEmergentPhysics.{test,native.test}.mjs`, `tests/workshopCriticalMassExcursion.native.test.mjs`, `.icc/architecture-model.yaml`):
  - Capped `liveFusFlash.powerW` strictly to 1st-Law drained reservoir energy (`stepFusWEff`, yield-scaled `tauFlash`/`tauRad`), added atmospheric soft-X-ray attenuation (`atm_att_f`) + volume-bounded radiative projection/occlusion, and gated sub-voxel outer blast FSI strictly on containing-cell shock arrival (`bf_sample_cell_nearest` + `max(c_cell, c0)`).
  - Grounded Preset 19 casing (`isStatic: true`, `7.76 cm` wall clearance, `+0.55 m` prop offset leaving Preset 9 bit-identical), fixed `car-450m`/`car-2km` bridge-pier overlaps (`z = -15.5 / 15.5`), replaced giant `1.6 km` ground slabs with 8 compact station pads (`gnd-pad-*`, broadphase cell `6,656 m -> ~84.8 m`), removed coplanar house/tower/bridge faces, tightened camera `near` `8×` + added `floorPipe` hardware `depthBias`, and added top-bar `#hud-yield` (`fmtYieldTnt`, SI + TNT + Fiss/Fus).
  - Verified `12/12` focused unit tests, `6,380/0/282` host `npm test`, `npm run build` (`4.28 s`, `54M`), **6/6** sequential headless Vulkan native suites (`KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`; Preset 9 `114.75 TJ / 27.4 kt TNT`, `maxPreDispMm=1.10`, `3/3` at `150 m` collapsed, `12/12` at `2–6.5 km` intact; Preset 19 `parkedStaticDiffRgb=0`, `maxPreDispMm=0.237`, `maxCar3500mDispMm=0.087`, `2.16 PJ / 517 kt TNT`, `9` collapsed across `150 m–1 km`, `5/5` at `5–6.5 km` intact), ICC `architecture-verify` `OK` (`157` invariants), `guard-diff` `PASS`, and `pre-commit-check` `PASS`. See [`plan/log/detail/feat--workshop-fusion-energy-release-and-coupling.md`](detail/feat--workshop-fusion-energy-release-and-coupling.md).

## 2026-12-28

- Fixed **ULG Workshop assembly/template saving, updating, reloading, quota handling, validation, and deletion** (`src/runtime/unified/workshopAssemblyCompiler.js`, `src/demos/ulgWorkshopDemo.js`, `tests/workshopTemplatesClipboardAndNuclear.{test,native.test}.mjs`, `.icc/architecture-model.yaml` — local feature branch `feat/workshop-fusion-energy-release-and-coupling`, strict publication hold active):
  - Eliminated silent update reverts on reload under stale/full `localStorage`, async save/delete races and double-click duplication, deleted-template resurrection across dual-store merges, silent drops inside `sanitizeSavedTemplateArray`, `localStorage` self-starvation, missing IDB backup for `activeTemplateId`, sticky `workingScaleM`/`simDtSec` fields, and `180 MK` `tempK` truncation (raised to `3.0e9 K`).
  - Verified `13/13` focused unit tests, `6,377/0` host `npm test`, `npm run build` (`3.30 s`, `54M`), `2/2` native Vulkan Playwright E2E suites (`workshopTemplatesClipboardAndNuclear` `18.2 s`, `ulgMaterialPolytopeSelector` `65.1 s`), `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`, and critical incident invariant `workshop-durable-assembly-template-persistence`. See [`plan/log/detail/feat--workshop-fusion-energy-release-and-coupling.md`](detail/feat--workshop-fusion-energy-release-and-coupling.md).

## 2026-12-27

- Completed **Workshop Phase 2 fusion coupling / source-anchored EM field lines / Darkroom + Blackbody spectral point lights**, **custom template auto-reload**, **multi-part copy/paste**, and **all 5 Nuclear Infrastructure facilities native inside Workshop** (`nuclearInfrastructureShared.js`, `workshopNuclearFacilityLab.js`, `ulgNuclearInfrastructureDemo.js`, `ulgNuclearInfrastructureRenderer.js`, `nuclear-infrastructure.html`, `unifiedWorldRenderer.js`, `ulgEmSpectrumSensor.js`, `ulgWorkshopRenderer.js`, `workshopScaleLabController.js`, `workshopUrlState.js`, `workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`, `compressibleMultiphaseFvmGpu.js`, `gate2ChemistryOperatorGpu.js`, `multigroupNeutronicsGpu.js`, `radiationHydroFusionGpu.js`, `solidWorldRasterizerGpu.js`, `unifiedMhdPlasmaEmGpu.js`, `unifiedMlsMpmContinuumGpu.js`, `ulgWorkshopDemo.js`, `workshop.html`, `tests/workshopTemplatesClipboardAndNuclear.{test,native.test}.mjs`, `.icc/architecture-model.yaml` — local feature branch `feat/workshop-fusion-energy-release-and-coupling`, strict publication hold active):
  - Fixed `emWakeReason` guard, anchored 3D EM field lines to live GPU `emFieldBounds` (whole-field across Schroeder levels), added EM-tab Darkroom (`Lights Out`) + Planck `Blackbody Lights` (`FRAME_UNIFORMS_BYTES = 640`), added `?template=` + `sessionStorage`/`localStorage` + IndexedDB auto-reload with `ACTIVE` badge, added `ulg.workshop.parts-clipboard.v1` multi-part copy/paste with deep-cloned `customMesh` (`verts`/`faces`) and remapped `weldGroupId`, extracted shared `nuclearInfrastructureShared.js` (19 scenarios across `tokamak`, `stellarator`, `accelerator`, `rbmk`, `msr`) running natively on Workshop's `#ws-canvas` (`existingContext`/`existingFormat`, zero iframes, zero `innerHTML`) after fixing `aspect_pad` UBO offset alignment before `em_sensor` in `unifiedWorldRenderer.js`.
  - Verified `11/11` unit tests, `12/12` sequential native headless Vulkan suites (`workshopEmergentPhysics` switched to zero-JS `__gpu_blank__.html` with 3-device rotation, cutting `480 s` timeout to `139.2 s`; `task-99516` `steam 1.28` warp-order `vf_atomic_add_f32` variance noted honestly, re-run passed `3.93`), `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`, 2 direct `capturePng()` WebGPU MP4 videos (`fusion_em_lights.mp4`: `1,800 m` unclipped EM orbit + Darkroom/BB `129.1` vs `35.8` A/B; `workshop_nuclear_tools.mp4`: copy/paste `2 -> 6`, bare-reload auto-restore, all 5 nuclear facilities `iframes: 0`, clean CAD return), and 6 new `.icc/architecture-model.yaml` incident invariants. See [`plan/log/detail/feat--workshop-fusion-energy-release-and-coupling.md`](detail/feat--workshop-fusion-energy-release-and-coupling.md).

## 2026-12-26

- Removed **compile-time law lock-outs in ULG Workshop** and fixed **every physical thermonuclear fusion activation pathway** (`unifiedAbi.js`, `workshopMaterialPhysics.js`, `solidWorldRasterizerGpu.js`, `materialClosureBank.js`, `unifiedEshkolClosures.js`, `multigroupNeutronicsGpu.js`, `unifiedMhdPlasmaEmGpu.js`, `compressibleMultiphaseFvmGpu.js`, `unifiedMlsMpmContinuumGpu.js`, `radiationHydroFusionGpu.js`, `workshopAssemblyCompiler.js`, `workshopMeshPpfGpu.js`, `workshopMultiphysicsGpu.js`, `ulgWorkshopDemo.js`, `tests/workshopRuntimeLawAndUniversalFusion.{test,native.test}.mjs`, `.icc/architecture-model.yaml` — local feature branch `feat/workshop-runtime-law-activation-and-universal-fusion`, strict publication hold active):
  - Unconditionally armed `emOp`, `nucOp`, and `fvmOp` (`0` GPU passes while dormant) with dynamic wake strictly from live GPU physical state (`EM/MHD⚡`, `NUC-2G⚡`, `FVM-FSI⚡`, `BOSCH-HALE⚡`, `ICF-HYDRO⚡` badges), keeping hot radiative emitters (`tempK >= 1.0e5 K`) active when rigid `intactFrac < 0.05` and fixing 4 `initOriginM` references in `radiationHydroFusionGpu.js`.
  - Expanded `WorkshopMatRow` (`48` floats / `192 B`) and `UnifiedSolidVoxel` (`32` floats / `128 B`) with general Gate-1 fuel/breeder chemistry (`LiT`/`Li6T`/`D2O`/`T2O`/`BH3`/`CD2`/`DT`/`HD`/`HT`), certified Eshkol Chebyshev slots `8–10` (`T–T`, `³He–³He`, `p–¹¹B`, `< 1e-4`), lifted thermal/plasma/velocity caps (`3.0e9 K`, `3.5e5 eV`, `5.0e6 m/s`), preserved melted/vaporized fuel clouds via nearest-cloud species selection, coupled hot MPM particles (`> 3500 K`) directly into `em_cells` (5 storage buffers), deferred premature melt spawn at `|v| >= 2000 m/s` with exact first-surface-contact `t_contact`, passed true detonation origin to `emOp.setEmpState` with `ne_abl <= 4.0e21 m^-3`, and reported substep-averaged `ec.b_psi.w` fusion power in `reduce_workshop_metrics`.
  - Verified **9/9** sequential headless Vulkan WebGPU suites (`XID_OOM=0`, `0` stray Chrome; new suite: `D–T 1.375 GW`, `T–T 147.8 MW`, `³He–³He 10.2 kW`, `⁶LiD 2.55 MW`, `D₂O 1.66 MW`, `p–¹¹B 41.5 kW`, Torch wake `31.11 GW`, `⁶LiD 2,886 W` vs `⁷LiD 12.5 W`, hypervelocity `102.6 W`, cold hohlraum ICF wake `23.47× / 15.49 TW`, bit-exact Strip-All-Labels & shift invariance, all negative controls `0 W`), real 26-frame WebGPU MP4 video (`0` errors), `npm test` (`6,370 pass / 0 fail`), `npm run build` (`3.71 s`, `ZERO_WASM_AI_BLOAT`, `docs/` untouched, `AI_ATTR_DIFF=0`), and 2 new critical incident invariants in `.icc/architecture-model.yaml`. See [`plan/log/detail/feat--workshop-runtime-law-activation-and-universal-fusion.md`](detail/feat--workshop-runtime-law-activation-and-universal-fusion.md).

- Stopped **uninvited Bio/Scale Lab pop-in on Workshop zoom** and fixed **asymmetric wheel acceleration, scale-band hysteresis, gizmo/near-plane pops, and floating-origin axis drift** (`workshopScaleLabController.js`, `workshop.html`, `ulgWorkshopDemo.js`, `ulgWorkshopRenderer.js`, `tests/workshopSsEmLinesAndEmbeddedLabs.{test,native.test}.mjs`, `.icc/architecture-model.yaml` — local feature branch `fix/workshop-zoom-no-lab-popin`, strict publication hold active):
  - Defaulted `autoByScale = false` and unchecked `#chk-scale-auto-lab` (opt-in only for explicit scale-button jumps), hid `#ws-viewport-lab-strip` unless active or opted in, and forced `syncWorkingScaleFromCamera()` to pass `allowAutoActivate: false` so mousewheel/pinch zoom never spawns Bio Lab creatures or hijacks the right dock.
  - Replaced raw `wheelStreakCount` with capped normalized notch accumulator (`wheelStreakNotches`), made `[0.05 m, 500 m]` lab precision symmetric for both zoom-in and zoom-out, made `[0.45 m, 48 m]` lab-band tracking symmetric without mutating `L=0` `assembly.workingScaleM`, switched `near`/`far`, `gizmoScaleRender`, and `floorMajorSi` to continuous scale-proportional formulas, and anchored red/blue world-origin axes to true `(0, 0)` instead of modulo-wrapped `grid_origin`.
  - Verified on live 111-frame WebGPU zoom video (`zoom_fixed.mp4`, `8 m -> 69 µm -> 6.13 × 10⁹ m`: `anyActive=false`, `anyDockHijack=false`, `anyVbarShown=false`, `0` errors), **3/3** sequential headless Vulkan Workshop suites (`XID_OOM=0`, `STRAY_HEADLESS_CHROME=0`), full host `npm test` (`6,367 pass / 0 fail`), `npm run build` (`54M dist/`, `0` AI/WASM bloat), and new critical invariant `workshop-zoom-no-uninvited-lab-popin`. See [`plan/log/detail/fix--workshop-zoom-no-lab-popin.md`](detail/fix--workshop-zoom-no-lab-popin.md).

- Fixed **1 km `u235-critical-drop` Schroeder level flicker, opaque cyan/dark-teal EM dome, and multi-km shockwave whiteout** (`workshopMultiphysicsGpu.js`, `unifiedMhdPlasmaEmGpu.js`, `ulgWorkshopRenderer.js`, `tests/workshopCriticalMassExcursion.native.test.mjs`, `.icc/architecture-model.yaml` — Authorized `ulg2` Merge & GitHub Pages Deploy from `fix/workshop-critical-drop-1km-flicker` `85301312`; future feature branches resume STRICT PUBLICATION HOLD):
  - Fixed inverted Schroeder level retirement hysteresis in `reduce_workshop_metrics` (now inspecting `L_{max-1}`'s 2-cell boundary shell) and `retireCoarsestLevel()` (proper deadband below spawn thresholds, `radStillNeedsOuter`, `idleEpochs >= 32`), decoupled Compton `empRadiusM` from `outerSpanEmp`, and fixed numeric `nPing` -> `'A'`/`'B'` binding in `mkComptonBg`.
  - Eliminated opaque dark-teal EM absorption mud in Human Visible `Auto` mode via coarse-level `em_vol_scale`, constant-hue luminous EM scattering, lab-scale scoping of non-thermal `j_mag` glow (`dx <= 0.55 m` in Visible Auto while keeping `EM` overlay, `21 cm Radio`, and 3D EM Field Lines live across all levels), and multi-km fluid/shockwave optical normalization (`dx > 1.0 m`, bit-identical `1.0` at lab scales) with tightened `0.55 * dx` raymarching.
  - Verified on real 200-step `capturePng()` WebGPU videos at `8.5 km` and `2.6 km` (`maxDiffRgb` `61.65 -> 0.1997`, `nLvDrops = []`, `retireCount = 0`), **5/5** sequential headless Vulkan Workshop suites (`XID_OOM=0`, incl. new Section `7a` multi-km regression check), full host `npm test` (`6,367 pass / 0 fail`), `npm run build` (`54M dist/`, `0` AI/WASM bloat), and 2 new `.icc/architecture-model.yaml` incident invariants. See [`plan/log/detail/fix--workshop-critical-drop-1km-flicker.md`](detail/fix--workshop-critical-drop-1km-flicker.md).

## 2026-12-22

- Propagated **EM/MHD currents and magnetic field lines across all active
  Schroeder (`SS`) Field Tree levels (`L0..L_k`)** and integrated **Material
  Physics, Organic Chemistry, and Bio Lab simulations, visualizations, and
  controls natively inside Workshop's single `#ws-canvas` 3D viewport volume**
  (`unifiedMhdPlasmaEmGpu.js`, `workshopMultiphysicsGpu.js`,
  `ulgWorkshopRenderer.js`, `workshopInVolumeRenderer.js`,
  `workshopScaleLabController.js`, `ulgWorkshopDemo.js`, `workshop.html`,
  `tests/workshopSsEmLinesAndEmbeddedLabs.{test,native.test}.mjs`,
  `.icc/architecture-model.yaml` — local feature branch
  `feat/workshop-ss-em-lines-and-embedded-labs`, strict publication hold active):
  - Added `VOXEL_EM_OUTER_SS_WGSL` (`em_outer_clear_a`, `em_outer_a_rb`,
    `em_outer_eval_b`) to solve vector potential `A` and `B = curl(A)` across
    outer Schroeder levels `L1..L_k`, upgraded `em_trace_field_lines` to bind
    `SchroederTreeMeta` with multi-level sampling and camera/tree-adaptive
    seeding (`<= 2` storage buffers, `@workgroup_size(64)`), and added
    Metal-safe ellipsoidal outer-shell volumetric fade (`1.0 - smoothstep(0.68,
    0.99, r_ellip)`). Proved on live headless Vulkan that `u235-critical-drop`
    carries real non-zero `|B| > 1e-4 T` and `|J|` across `>= 2` outer levels
    (`>= 14 m` span) while `U-238` control stays strictly `0 T / 0 A/m²`.
  - Retired the initial iframe approach per user direction and built
    `workshopInVolumeRenderer.js` + `workshopScaleLabController.js` (strict
    zero-iframe, zero-`innerHTML`) to run ULG's real canonical Material Physics
    (Nuclear Fission, Alpha TDSE, Dirac–KS Orbitals, Crystal MD, 3D LLG Spin),
    Organic Chemistry (19 modes incl. Sulflower Bearing, `π-MO`, QEq ESP, 128²
    BZ/Frank/RAF RD fields), and Bio Lab (14 modes incl. 3D SDF Vivarium,
    cutaway Protocell Vesicle, Protein Folding, XNA, HH, Turing + 2K cells)
    directly inside Workshop's shared `#ws-canvas` render pass and 40-OOM
    floating-origin coordinate volume with live right-dock controls, telemetry,
    and 2D scientific plots (`Labs` dock tab) across Dark and Paper Light themes.
  - Verified **5/5** live headless Vulkan Workshop suites (`XID_OOM=0`,
    `REAL_HEADLESS_CHROME=0`), direct rAF `canvas.toDataURL()` visual renders
    across all 8 views, full host `npm test` (`0` failures), `npm run build`,
    and `.icc/architecture-model.yaml` invariants
    `workshop-ss-multilevel-em-propagation-and-fieldlines` &
    `workshop-in-volume-scale-labs`. See
    [`plan/log/detail/feat--workshop-ss-em-lines-and-embedded-labs.md`](detail/feat--workshop-ss-em-lines-and-embedded-labs.md).

- Fixed **all 8 EM/MHD blockers preventing emergent first-principles fusion
  ignition** in ULG Workshop and added a **3D GPU EM Field Lines toggle** (`B` /
  `J` / `B+J` RK2 streamlines + polarity chevrons) inside the shared EM
  component (`workshopMaterialPhysics.js`, `unifiedAbi.js`,
  `solidWorldRasterizerGpu.js`, `schroederFieldTreeGpu.js`,
  `unifiedMhdPlasmaEmGpu.js`, `compressibleMultiphaseFvmGpu.js`,
  `unifiedMlsMpmContinuumGpu.js`, `radiationHydroFusionGpu.js`,
  `workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`,
  `ulgEmSpectrumSensor.js`, `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`,
  `workshop.html`, `tests/workshopEmergentEmMhdFusion.{test,native.test}.mjs` —
  local feature branch `feat/workshop-emergent-em-mhd-fusion`, strict
  publication hold active):
  - Propagated Gate-1 light-isotope fusion ratios `(n_D/n_e, n_T/n_e, n_He3/n_e,
    condensed_ne_e20)` through `WorkshopMatRow` (`176 B`) and
    `UnifiedSolidVoxel` (`112 B`), coupled live Spitzer plasma conductivity into
    AMG-PCG, implemented Faraday–Lenz induction (`-dA/dt` + `|dB|/(μ₀L)`),
    Paschen/Townsend & Saha breakdown, 1st-Law Lenz Ohmic + ion-acoustic
    anomalous heating, reversible Bennett/adiabatic pinch compression, race-free
    Jacobi diffusive `D–T` isotope mixing, and multi-fuel Eshkol Chebyshev
    Bosch–Hale (`D–T`, `D–D`, `D–³He`), proving cold-start `20 eV` Tokamak
    ignition (`3.405 MW` vs quenched `0 W`), pure Gate-1 `H@H-2` coil pinch
    (`7.61 kW`, bit-exact Strip-All-Labels, `0.00002%` translation invariance),
    `H@H-2 + H@H-3` diffusive D–T surge (`949.5 kW`), `⁶LiD` (`1.14 kW`), and
    strict `0 W` on `0 A`, `H@H-1`, and `Fe` controls.
  - Wired two-way EM/MHD ↔ FVM (`couple_voxel_fvm_em_mhd`, `50,000 K` vs `300 K`)
    and EM/MHD ↔ MLS-MPM (`mpm_couple_em_mhd`, `2,615 K / 40–58 kJ`), coupled
    analytical Biot–Savart/Curie external coils into capsule-scale
    `radiationHydroFusionGpu` (pure-EM `3.5 MA` coil + `300 K` `D₂` gas-puff
    ignition `4.41 MW / 25.2 MK / 5,988 T` with `0` X-rays vs `0 W` on `H-1` /
    `0 A`; MagLIF `2,418 T / 75–93 J` `26×` magnetic energy boost), added
    per-`GPUDevice` `WeakMap` compute pipeline caching, and mounted the
    zero-copy GPU `em_trace_field_lines` toggle in the EM component for both
    macroscopic `emBuf` and capsule ICF `hydroGridBuf`.
  - Verified **7/7** sequential headless Vulkan suites PASS (`XID_OOM=0`,
    `ZERO_HEADLESS_CHROME`), full host `npm test` (`6,365 pass / 0 fail`),
    `npm run build` (`53M dist/`, `0` AI/WASM bloat), 4 new incident invariants
    in `.icc/architecture-model.yaml`, and all ICC verification gates. See
    [`plan/log/detail/feat--workshop-emergent-em-mhd-fusion.md`](detail/feat--workshop-emergent-em-mhd-fusion.md).

- Added **First-Principles Dynamic EM/MHD Wake (`u235-critical-drop` &
  `deuterium-xray-fusion`)**, a **Dedicated Expandable 19-Family Full Universal
  Law Graph Window**, and **PeerCompute Multiplayer Workbench + Pooled GPU/CPU
  Compute Execution** in ULG Workshop
  (`src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js`,
  `radiationHydroFusionGpu.js`, `workshopAssemblyCompiler.js`,
  `workshopMultiphysicsGpu.js`, `workshopEshkolDistiller.js`,
  `workshopUrlState.js`, `workshopPeerComputeMultiplayer.js`,
  `src/demos/workshopLawGraphModal.js`, `workshopMultiplayerUi.js`,
  `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`, `workshop.html`,
  `tests/workshopPeerComputeAndLawGraph.{test,native.test}.mjs` — local feature
  branch commit only):
  - `u235-critical-drop`: dynamically wakes `unifiedMhdPlasmaEmGpu` on GPU
    strictly from live prompt-gamma Compton electron recoil currents and Spitzer
    ionized-air fireball plasma (`154.8–480.1 kA/m²`, `0.029–0.090 T`, HUD
    `EM/MHD⚡`, `em-mhd` + `plasma-mhd` `WAKE`), staying strictly dormant (`0`
    passes, `0 T`, `0 A/m²`) when cold, subcritical, or `U-238`.
  - `deuterium-xray-fusion`: activates EM/MHD strictly on ionizing drives
    (`>= 8,000 K`) with race-free ping-pong 3D Biermann-battery magnetic field
    evolution, flux compression, Spitzer resistive diffusion, Ampère `J`,
    Lorentz `J×B`, and magnetized Larmor alpha trapping (`370.61 T`, `1.35 TA/m²`,
    bit-exact Strip-All-Labels, vs `0` on 300 K cold control).
  - Dedicated 19-Family Full Law Graph modal displays all 19 distinct ULG
    physical law families simultaneously across 5 tiers with live status, entity
    scoping, filtering, equations, operator IDs, and Dark/Paper Light/mobile
    support while preserving 12-node sidebar backward compatibility.
  - PeerCompute multiplayer dogfoods `peercomputeCore.js` (`NodeKernel`,
    `ComputeManager`, `StateManager`, `ReservationLedger`,
    `SpatialTileLeaseBroker`, `GPUHubManager`) for shared collaborative editing,
    disjoint personal spatial bench zones in shared 3D space (with Solo Lock /
    Open Collab toggle and live 3D zone overlays), and CAS-sharded pooled GPU
    compute execution (`3` remote + `2` local WebGPU Eshkol sweep shards across
    2 live browser pages) with automatic local failover on peer disconnect. See
    [`plan/log/detail/feat--workshop-peercompute-mp-lawgraph-emmhd.md`](detail/feat--workshop-peercompute-mp-lawgraph-emmhd.md).

- Added Workshop Preset 18 **Deuterium Sphere X-Ray Fusion (ICF)**
  (`src/runtime/unified/operators/radiationHydroFusionGpu.js`,
  `workshopMaterialPhysics.js`, `workshopAssemblyCompiler.js`,
  `workshopMultiphysicsGpu.js`, `workshopUrlState.js`,
  `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js`,
  `tests/workshopDeuteriumXrayFusion.{test,native.test}.mjs` — local feature
  branch commit only): pure first-principles 4,096-particle 3D X-ray
  radiation-hydrodynamics (`radiation-hydro-icf@1`, `32^3` COM-centered CIC
  hydro, 8-tap Beer–Lambert optical-depth raymarching from surrounding solids
  with 4-quadrant annular ring quadrature for `|P2| < 0.15` spherical drive,
  overflow-safe `10^25`-scaled Kramers Bremsstrahlung and certified GPU Eshkol
  Chebyshev Bosch–Hale D–D + secondary bred D–T/D–³He burn writing live
  `eshkolReceiptBuf` receipts) with zero role tags or preset-ID branches.
  Verified `79.92x` compression, `6.31 Gbar`, `133.24 MK`, `96.23 GW`,
  `132.51 J`, `1.13e14` neutrons, `3.02M` Eshkol hits (`0` NaNs), bit-exact
  Strip-All-Labels & 3D translation invariance, cold-hohlraum / protium `H@H-1`
  / asymmetric-recoil causality A/B controls, and physically calibrated Cook–
  Torrance metallic `Au`/`W` high-`T` grazing-rim PBR, translucent cryogenic
  dielectric glazing, and smooth volumetric plasma + X-Ray EM Sensor rendering.

- Fixed Workshop saved templates disappearing after page reload
  (`src/runtime/unified/workshopAssemblyCompiler.js`,
  `src/runtime/material/materialCatalogStore.js`,
  `src/demos/ulgWorkshopDemo.js`, `.icc/architecture-model.yaml`): added
  automatic `QuotaExceededError` recovery evicting only explicitly rebuildable
  Studio SPH derived-artifact `localStorage` cache keys before retrying, added a
  durable browser-native IndexedDB backup (`ulg_workshop_templates_idb_v1`) with
  async boot hydration & cross-tab `storage` sync, updated `Save Template` to
  update matching template names in place and persist `simDtSec` + live
  `workingScaleM`, and made `+Drop` scale- and `floorEnabled`-aware.

- Added **Lithium-6 Deuteride (`⁶LiD` / `Li6D`, IUPAC formula `6LiD`)** as a
  peaceful Gate 1–2 derived ionic hydride / breeder-salt prefab material across
  ULG's shared catalog (`src/runtime/material/materialCatalogStore.js`,
  `src/runtime/unified/workshopMaterialPhysics.js`,
  `src/runtime/sph/materialDynamicsBank.js`,
  `src/demos/ulgMaterialPolytopeSelector.js`, `src/demos/elementsLabDemo.js`,
  `tests/ulgMaterialPolytopeSelector.test.mjs`): derives exact compound-intrinsic
  `Li-6` + `H-2` isotopic molar mass (`8.029 g/mol`), lattice-conserving solid
  density (`909.2 kg/m³` from Gate 1–2 `LiH`), `rocksalt-B1` crystal habit, and
  Gate 1 `Li-6` (`940 b`) thermal capture + `H-2` moderation with zero fission
  or hardcoded constants, and added a general `describeIsotopologueFormula`
  lattice-conserving bridge in `materialDynamicsBank.js` (so `Li6D`/`6LiD`,
  `D2O`, `T2O`, and `235UF6` resolve cleanly across Workshop, Material Dynamics
  Toychest, and Material Physics Lab).

- Shared ULG's Full-Spectrum Dual-Caret EM Sensor Stack (`10⁻¹³ m` Gamma →
  `10¹ m` Radio) across ULG Universes, Unified MPM/Isosurface renderers, and
  ULG Workshop (`src/visualization/ulgEmSpectrumWgsl.js`,
  `src/demos/ulgEmSpectrumSensor.js`, `ulgUniversesRenderer.js`,
  `ulgUniversesDemo.js`, `unifiedWorldRenderer.js`, `workshopUrlState.js`,
  `workshop.html`, `ulgWorkshopRenderer.js`, `ulgWorkshopDemo.js` — local
  commit only): extracted ONE canonical Planck + multi-band WGSL mapper
  (`buildEmSensorWgsl`, `0.00` bit-exact Visible passthrough) and ONE
  strict-DOM dual-caret widget (`7` presets + exposure gain + `?em=` URL
  deep-linking + clickable `#hud-em` badge), wired live GPU physical channels
  across Workshop solids, MPM rubble/melt, Schroeder volumetric raymarching
  (JWST/Thermal IR smoke-piercing & Stefan–Boltzmann `T`-contrast, 21 cm Radio
  `|J|/|B|` & coils, X-Ray/γ radiographic penetration through solid steel
  reactor vessels), and all 5 astrophysical modes (`T_CMB(z)`, dark matter EM
  silence).

- Fixed supercritical energy release & `dt`-consistent multi-km expansion cloud in
  `u235-critical-drop` (and any open-air prompt-supercritical metallic core) on
  `feat/workshop-continuous-zoom-dt-stellar` (local commit only): replaced the
  accidental `dt = 25 ms` FVM CFL diamond blowup with a bit-symmetric per-face
  3D explicit CFL flux limiter (`cfl_face_lim`, exact `F(L->R) == -F(R->L)`,
  `1.000` on subsonic flows), added conserved vaporized-core mass/aerosol
  conservation in `multigroupNeutronicsGpu.js` plus a conserved Gate-1 `eFissJ`
  Bethe–Tait radiative plasma reservoir (`radFireballState`) depositing
  isotropically across outer Schroeder levels (`L2..L_k`) with Berger–Colella
  buffer-ring continuity and Mach-stem ground-scour dust entrainment, removed
  the `56 m` (`activeLevelCount < 6`) plume cap, locked `getEffectiveDtScaleM`
  camera-invariant on `L=0` assemblies, added Jiménez IGN volumetric raymarch
  jitter & richer multi-km `vol_scale` (`0.12`) optics + `E=` HUD readout
  (`114.75 TJ` bit-matched across default `16.7 ms` and `25.0 ms`, `11–12L`
  `3.58–7.17 km` span, `plumeYM = 553–669 m`, `0` activation on all
  subcritical/U-238/contained controls); wired live multi-level Schroeder FVM
  sub-voxel FSI and Rankine–Hugoniot + Gibson–Ashby/Kirchhoff structural
  fracture (`schroeder_body_blast_fsi`, `mpm_spawn_fractured_subs`, tumbling
  multi-km 3D MPM rubble and glass shards across `solidWorldRasterizerGpu.js`,
  `unifiedMlsMpmContinuumGpu.js`, and `ulgWorkshopRenderer.js`) so `100 m–1 km`
  buildings shatter and collapse causally on shock arrival while the `2 km`
  tower stands with blown-out glass facades; and brought `plan/STATUS.md` up to
  date alongside branch logs.

- Added 8 default machines across the 40-OOM scale ladder (`10..17`: 15 nm
  `nano-atp-synthase`, 6 nm `nano-diamondoid-gears`, 220 m `hoover-dam-hydro`,
  9 AU `protoplanetary-disk-planet`, 1 ly `stellar-nebula-star`, 1 AU
  `stellar-dyson-ring`, 100 kly `galactic-nebula-spiral`, 200 Mpc
  `big-bang-cosmic-web`) dogfooding ULG's canonical PPF, hydrostatic FVM
  (`chartScaleM`), Faraday EM, protoplanetary disk, self-gravitating hydro,
  galactic `SS`+NFW, and FLRW 3D-FFT TreePM engines; added 14 realistic-material
  downrange buildings & sedans at `100 m..2 km` to `u235-critical-drop` while
  fixing camera-invariant `L=0` chart preservation (`14` Schroeder levels /
  `28.7 km` multi-km blast expansion at `dt = 25 ms`); and fixed protoplanetary
  disk N-body drift by binding `rigidSession.getResidentBodiesBuffer()` directly
  into `step_protoplanetary_pebbles` with zero-momentum barycentric ICs, zero
  lab-frame orbital drag, and world-frame-aligned star/embryo/pebble rendering
  (local commit only).

## 2026-12-21

- Fixed Simulate-mode picking, orbit tracking, and zoom-in on evolved/collapsed
  self-gravitating astrophysical clouds & distant objects (exact `H-2` `29 AU`
  `46.5 yr` collapse case): added live GPU COM, density-weighted core centroid,
  and 7-bin log-radial `r50`/`r90` quantile reductions in
  `selfGravitatingHydroGpu.js` (`0 B` particle readback), live evolved hydro
  state + front-surface-only + `22 px` screen-space cone picking + 3D cyan
  tracking reticle + adaptive close-up star sprite scaling in
  `ulgWorkshopRenderer.js`, and live-bounds `frameCameraToAssembly` + HUD
  `⌖ Zoom` (`F`/`0`) + Parts-list double-click zoom in `ulgWorkshopDemo.js`
  (local commit only).

- Built ONE reusable Periodic Table, Compound/Molecule, Isotope & Material
  Polytope selector (`src/demos/ulgMaterialPolytopeSelector.js`, `0` HTML
  string injection) backed by a shared Gate 1–2 extensible catalog
  (`src/runtime/material/materialCatalogStore.js`: 118 elements, 55+ curated
  compounds/molecules, user-defined custom formula creator persisted in
  `localStorage`, Ice9 polymorphs, and Gate 2 4-phase convex polytope
  envelopes) and wired it across **Workshop**, **Material Physics Lab**, and
  **Dynamics Toychest**; added Ice9 polymorph-driven Gate 1–2 physics and
  watertight 40-OOM Wulff/hopper crystal polytope mesh synthesis
  (`createWingsMeshFromIce9Polytope`) for nanoscale/atomic/crystal construction
  on `feat/workshop-continuous-zoom-dt-stellar` (local commit only).

- Added Simulate-mode object picking & smooth orbit camera tracking, fixed
  multi-scale 40-OOM U-235 neutronics chart scaling (`R = 1,112 m` and `600 m`
  go prompt supercritical on first try while `U-238` stays subcritical), built
  an interactive right-dock 12-node/26-edge SVG Entity Law Graph inspector
  (`0` `innerHTML`), and added explicit `Floor Plane (y=0)` and
  `Global Gravity` toggles across GPU PPF, MLS-MPM, FVM, and WebGPU rendering
  on `feat/workshop-continuous-zoom-dt-stellar` (`3/3` Vulkan Workshop suites +
  `6,340/6,340` `npm test` + `npm run build` PASS, local commit only).

- Enabled continuous 40-OOM mousewheel/pinch zoom, multi-scale physical `dt`
  (`0.1 ms` through `days`, `years`, `kyr`, and `100 Myr`), and pure
  first-principles self-gravitating astrophysical cloud collapse to emergent
  star formation in ULG Workshop on `feat/workshop-continuous-zoom-dt-stellar`
  (strict publication hold active):
  - Removed discrete camera zoom clamps (`[0.6 m, 48 m]` / `charS * 5000`) in
    `ulgWorkshopDemo.js` and added `syncWorkingScaleFromCamera` + sustained
    logarithmic wheel ramp (`zoomBase = 1.085` for lab precision ticks `1..22`,
    ramping to `2.35` on ticks `23+`, `3.50` on `Shift+Wheel`), crossing
    `1 m -> 2.35 ly` in `67` wheel ticks and down to `0.39 pm` in `92` ticks
    with zero scale button clicks while keeping lab `L=0` (`[0.45 m, 48 m]`)
    bit-exact.
  - Extended `workshopUrlState.js`, `workshop.html`, and `ulgWorkshopDemo.js`
    with scale-adaptive `dt` bounds/presets (`0.2ms/1ms/5ms/1×` lab,
    `1d/1yr/5kyr/50kyr` interstellar, `1kyr/100kyr/1Myr/10Myr` cosmic), direct
    SI `#inp-sim-dt` input, and `?dt=` URL round-trip (`0.1 ms .. 100 Myr`).
  - Added Gate 1 `H`/`He` catalog entries, `deriveMaterialElementalMassFractions`,
    `deep_space` (`0 Pa, 20 K, 0 m/s²`), optional `#inp-density`, and Bonnor–Ebert
    `computePartGasCloudJeansPhysics` in `workshopMaterialPhysics.js` and
    `workshopAssemblyCompiler.js`, dogfooding ULG's canonical
    `createSelfGravitatingHydroEngine` (`self-gravitating-hydro@1` +
    `SchroederScaleAtlas` multipole gravity + quantum CAS(2,2)/KS-PBE 2D plasma
    EOS + Gate 1 Gamow nuclear burn) inside `workshopMultiphysicsGpu.js` with
    zero-copy WebGPU `WORKSHOP_STELLAR_HYDRO_WGSL` rendering in
    `ulgWorkshopRenderer.js` and live stellar `L☉` / `H→He` telemetry.
  - Verified with `tests/workshopContinuousZoomDtStellar.{test,native.test}.mjs`
    (sequential 5-frame WebGPU visual proof: `37.4 K` cold molecular H₂ nebula →
    `3.78 MK` ionized protostar → `Main-Sequence Fusion Star` with `2,932/4,096`
    fusing particles, `H 45.7% / He 54.2%`, `nucleonSum = 0.999162`, and
    bit-exact `relT = 0` off-origin `(+12 ly, -5 ly, +8 ly)` + Strip-All-Labels
    invariance), `workshop40OomAndMultiSelect.native.test.mjs`,
    `workshopCriticalMassExcursion.native.test.mjs` (`162.3 GW`, `5` Schroeder
    levels, `camDistAfterZoomOut = 389.44 m`), full host `npm test`,
    `npm run build`, and ICC v0.10.0 gates
    (`plan/log/detail/feat--workshop-continuous-zoom-dt-stellar.md`).

## 2026-12-19

- Enabled the full 40-OOM Schroeder Scale Atlas (`10⁻¹⁵ m` nuclear → `10⁺²⁵ m`
  cosmic web, `L ∈ [-64, +96]`) and multi-part selection (marquee rectangle
  drag, `Shift` additive/range, `Ctrl`/`Cmd` individual toggle, centroid group
  gizmo, batch Inspector/Duplicate/Delete/Weld) in ULG Workshop on
  `feat/workshop-40oom-ss-multiselect` (strict publication hold active):
  - Wired canonical `SchroederScaleAtlas` (`createDynamicSchroederScaleAtlasRuntime`,
    `packSchroederScaleAtlasChartTable`, `splitFloat64ToDoubleFloat`) and
    Buckingham-$\Pi$ chart rebasing across `workshopUrlState.js`,
    `workshopWingsMeshEngine.js`, `workshopAssemblyCompiler.js`,
    `workshopMeshPpfGpu.js`, `schroederFieldTreeGpu.js`, `spatialWorldGpu.js`,
    and `workshopMultiphysicsGpu.js` with 100% bit-exact lab-scale (`L=0`)
    identity and emergent pairwise Newtonian self-gravity (`G_chart`) at
    astrophysical scales (`L >= 10`).
  - Added floating-origin f64 camera-chart rendering, adaptive SI-decade floor
    grid, and 384-bit `sel_mask` multi-part GPU highlighting in
    `ulgWorkshopRenderer.js`, plus the 40-OOM Scale Selector card, SI/scientific
    Inspector inputs, `Box Sel` marquee overlay, `Shift`/`Ctrl` viewport & Parts
    list selection, and centroid group gizmo transforms in `workshop.html` and
    `ulgWorkshopDemo.js`.
  - Verified with `tests/workshop40OomAndMultiSelect.{test,native.test}.mjs`
    (`13/13` unit + real Vulkan GPU physics across `1 fm .. 10²⁵ m` + live
    Playwright multi-select + visual WebGPU framebuffer inspection),
    `workshopEmergentPhysics.native.test.mjs` (`8/8` machines bit-exact,
    `gearShift` diff `0.032`), `workshopCriticalMassExcursion.native.test.mjs`
    (`162.3 GW`, `5` Schroeder levels `3.5 -> 56 m`), full host `npm test`
    (`6,336 pass / 0 fail`), `npm run build`, and ICC v0.10.0 gates
    (`plan/log/detail/feat--workshop-40oom-ss-multiselect.md`).

- Fixed volumetric steam opacity/realism and lumpy "gnocchi" liquid rendering on
  `fix/sse1-first-principles-liquid-mechanics` (strict publication hold active):
  - Replaced the `0.45 um` Mie resonance opacity spike and tight Wendland cap in
    `sphRenderWgsl.js` & `sphRenderFieldSpatialGridGpu.js` with a soft Poly6
    `(1 - r^2)^3` cloud kernel (`support_cells <= 6.0`), smooth `1.5`-cell
    container `wall_fade`, `6.5 um` (`Q_sca = 2.0`, `g = 0.84`) cloud droplets,
    and Kessler autoconversion/sedimentation LWC saturation (`mist_mass_sat_kg`).
  - Added 6-step Beer–Lambert 3D directional self-shadowing
    (`shadow_ray_optical_depth`), `albedo^3`-weighted Wrenninge dual-octave
    multiple scattering (`albedo_ms`), ray-start IGN jitter, and highlight
    compression in `sphParticipatingMediumGpu.js` (strictly material-agnostic).
  - Added canonical GPU smooth liquid isosurface reconstruction
    (`src/runtime/sph/sphLiquidSurfaceSmoothGpu.js`, wired into
    `workerOwnedIsosurfacePresenter.js` and
    `sphSceneResidentRenderRowAndStateRunner.js`) analytically inverting the
    $1/r^2$ metaball pole into a bounded linear SDF followed by SO(3)-isotropic
    Euclidean morphological closing + separable Gaussian smoothing with thermal
    glow preservation.
  - Verified visually across all `6/6` Studio water/steam presets on live
    headless Vulkan video (`iron-ice-quench`, `sodium-water`, `water-cycle`,
    `water-realtime`, `mercury-water-drop`, `cherenkov-pool`, `0/0/0` errors),
    plus `tests/sphLiquidSurfaceSmoothGpu.test.mjs`, spatial/medium Vulkan
    parity proofs, full host `npm test`, `npm run build`, and ICC v0.10.0 gates.

## 2026-12-18

- Fixed Eshkol SSE1 first-principles liquid mechanics, vapor-air equilibrium, and
  rigid–fluid lockstep coupling across all Studio MLS-MPM water demos on
  `fix/sse1-first-principles-liquid-mechanics` (strict publication hold active):
  - Fixed `3.25×` (`H2O`) / `1.82×` (`Hg`) / `1.64×` (`Fe`) solid-shear dilution
    of liquid bulk stiffness in `eshkol_mpm_emitter.c` using phase-active `g_cfl`,
    gated CFL-certified Tait liquid EOS `(B = 0.20 k_num, gamma = 3)` on `law_eos`,
    and added acoustic-hydrostatic Mach CFL internal substepping
    (`internalSubstepsPerStep`) in `studioSse1Adapter.js` (`water-realtime` runs
    at `2.67× RT` with full-depth waves and Worthington splash jet instead of
    zero-pressure pancake collapse).
  - Eliminated `5 MPa` Step-1 room-air explosions, `373 K` boiling steam bombs,
    and giant `44 cm` ceiling ice diamonds / wall blobs in `water-cycle` and
    `sodium-water` via Amagat multi-level gas control volumes, Clausius–Clapeyron
    `P_sat(T)` saturation caps, Newton's 2nd Law parcel inertia `rho_inertia`,
    CIPM-2007 dry-air molar mass, Dalton partial-pressure dewpoint `p_v_dew` for
    sub-boiling ambient humidity, and physical condensed droplet radius conservation.
  - Restored strict `1:1` lockstep `solidCouplingChunkSubsteps = 1` in
    `studioSse1Adapter.js` so dense Co-60 plunges deeply into water in
    `cherenkov-pool` instead of bouncing on a surface trampoline.
  - Fixed Eshkol SSE1 steam boiling, volumetric expansion, and canonical white
    cloud rendering: added exact First-Law conservative Smagorinsky sub-grid
    convective eddy diffusivity, smooth `(vol0, J)` gas expansion, and
    headspace Archimedes buoyancy in `eshkol_mpm_emitter.c`; dogfooded ULG's
    canonical Lorenz–Mie `dispersedMediumOptics` producer + topology-stable
    ownership carry-forward and `is_sub_boil_unexp` ambient-humidity wake guard
    in `studioSse1Adapter.js`; enabled zero-count gas continuity and alias-safe
    resolution in `sphPhaseSceneContracts.js`; and upgraded suspended mist to a
    3D $SO(3)$-invariant Wendland $C^2$ spherical cloud kernel confined inside
    container walls (`sphRenderWgsl.js`, `sphRenderFieldSpatialGridGpu.js`).
  - Verified visually across all post-fix headless Vulkan `.mp4` captures
    (`water-realtime`, `water-cycle`, `sodium-water`, `cherenkov-pool`,
    `mercury-water-drop`, and billowing `iron-ice-quench` steam eruption,
    `0/0/0` errors), all native Vulkan suites, host `npm test`, `npm run build`,
    and 12 new ICC incident invariants + clean-HEAD oracle
    `ulg-sse1-first-principles-liquid-mechanics`.
    Detailed branch log:
    [`detail/fix--sse1-first-principles-liquid-mechanics.md`](detail/fix--sse1-first-principles-liquid-mechanics.md).

## 2026-12-16

- Landed `feat/workshop-dynamic-schroeder-tree` (`02b4b118`, authorized merge
  to `ulg2` `f6f9da01` & GitHub Pages deploy):
  - Replaced the `14 m` single-grid Workshop Eulerian ceiling with a canonical
    unbounded 2:1 nested GPU Schroeder Field Tree (`schroederFieldTreeGpu.js`,
    `createSchroederFieldTreeGpu`, `encodeProlongatePairInPass`) using exact
    `eval_unified_h2o_dalton_eos`, Berger–Colella 2-cell restriction/prolongation,
    dynamic `L1..L_k` outward expansion (`3.5 → 56 m`, `5` active levels), local
    `L_-1` hotspot refinement, and multi-level volumetric raymarching
    (`schroeder_sample_level`).
  - Added 1st-Law two-way Stefan–Boltzmann radiation (`exchange_radiative_heat`,
    `eps_plasma_to_wall`), Compton prompt-gamma heating, supersonic convective
    plasma heat transfer, and bijective 3-phase `dh_fus`/`dh_vap` vaporization
    for close-in fireball targets (`4` vaporized, `13` melted, `15` close
    destroyed, `5/6` intact far targets knocked flat).
  - Unbounded ballistic molten droplets (`is_free_ballistic_out`, `particle_in_fluid_grid`)
    with continuous velocity-aligned analytical droplet rendering
    (`UNIFIED_MPM_MELT_DROPLET_WGSL`), rising hydrostatic-buoyancy Low-Mach
    HLLC-LM mushroom plume & aerosol (`drho_buoy`, `phi_lm`, `maxPlumeYM = 7.95 m`),
    and hover-free Galilean-invariant `cush_gate` resting PPF (`0.183 mm /
    0.0035°` pre-detonation, `0.000 mm` low-`dt`, `gearShift = 0.032 < 0.08`).
  - Verified via recorded Vulkan video (`pu239_after14.mp4`), all `5/5`
    sequential headless Vulkan suites (`workshopCriticalMassExcursion`,
    `workshopEmergentPhysics`, `workshopContinuumAndChemistry` incl. `10 s`
    long-horizon, `unifiedSixFacilities`, `unifiedEshkolClosures`), full host
    `npm test` (`6,329 pass / 0 fail`), and `npm run build` (`3.88 s`, `53M
    dist/`, `0` AI/WASM bloat, `XID_OOM=0`). Detailed branch log:
    [`detail/feat--workshop-dynamic-schroeder-tree.md`](detail/feat--workshop-dynamic-schroeder-tree.md).

## 2026-12-15

- Fixed low-`dt` resting-prop upward launch in Workshop PPF contact solver on
  `fix/workshop-low-dt-ppf-barrier-scaling`: replaced `dt`-independent
  `ppf_barrier_step` with `ppf_barrier_step_dt` (`(dt / PPF_DT_REF)^2` physical
  barrier scaling + smooth `(1 - dt_ratio)` rational Kelvin–Voigt separation
  damping) and adaptive `getSubstepsForDt` CFL substeps, cutting `dt=0.1 ms`
  frame-1 jump from `+50.23 m/s` to `0.0000 m/s` (`0.0000 mm`) while preserving
  bit-exact real-time parity across all 8/8 machines, 68/68 narrowphase proofs,
  `cartMelt`, and 10 s long-horizon Vulkan suites. Detailed log:
  [`detail/fix--workshop-low-dt-ppf-barrier-scaling.md`](detail/fix--workshop-low-dt-ppf-barrier-scaling.md).
- Adopted `vibe-plan` branch-level logging under `plan/log/log-summary.md` and
  `plan/log/detail/<branch>.md` (`/` → `--`) so every branch maintains its own
  prompt, attempt, failure, and pivot record without cross-branch merge
  conflicts.
- Landed `feat/dynamic-voxel-zone-and-unclamped-criticality-blast` (`33eea93b`,
  merged to `ulg2` `4ac84470`, Pages `0e61ef96`):
  - Replaced static post-init Workshop Eulerian domains with live GPU
    `world.adaptGridDomain` 3D box-overlap conservative remapping
    (`remap_fluid_domain`, `remap_neutron_domain`, `remap_em_domain`), starting
    tightly around energetic cores (`3.5×2.5 m`) and expanding post-disassembly
    (`k_eff < 0.95`) up to `14×9×14 m` plus conservative Galilean vehicle
    recentering.
  - Removed 6 stacked clamps that suppressed ~95% of prompt-criticality blast
    energy (`4.5 bar → 605 bar`, `1,763 K → 38,649 K`, `24/24` inner+outer
    props knocked flat) while isolating passive sub-voxel FSI
    (`min(area_f, π R²)` + backward-Euler acoustic drag), Bethe–Tait melt/vapor
    disassembly (`T_est > 1,250 K`), fast-spectrum `dt`-consistent kinetics, and
    open-air shockwave vs enclosed-cavity/hydrocarbon ceilings so all `8/8`
    Workshop machines and `6/6` unified facilities remain regression-free.
  - Added log-scale `Time Step (dt)` UI (`0.1 ms .. 25 ms`, presets
    `0.2ms / 1ms / 5ms / 1×`, `?dt=` URL persistence) and adaptive every-frame
    telemetry readback during neutronics/blast transients.
  - Detailed branch log: [`detail/feat--dynamic-voxel-zone-and-unclamped-criticality-blast.md`](detail/feat--dynamic-voxel-zone-and-unclamped-criticality-blast.md).
- Landed Workshop direct preset deep-links (`?preset=`), `?sim=true` autostart,
  `48 m` extended zoom-out, unified cross-demo `targetOrbitControls` + mobile
  pinch-zoom across all 3D demos, mobile Studio `sodium-water` SSE1
  continuation fix (`db600677`..`70959972`), and Workshop mobile touch+pinch
  `NaN` camera blackout fix (`8ed9d2bf`, `4e14350a`).

## 2026-12-14

- Landed Wave A first-principles SSE1 law envelopes, Workshop `4×4×4` sub-voxel
  quadrature + Wigner–Bell chord homogenization for 3D critical mass
  (`u235-critical-drop` preset + subcritical/U-238/Be-reflector controls), and
  physical BWR turbine blade orientation & casing-removal depressurization
  causality (`d2e68a97`, `dd12c80f`, `c58042d5`).
- Converged Eshkol SSE1 MLS-MPM onto ULG Gate 1–2 materials, Polytope Atlas,
  Gate 2 chemistry, temperature-dependent viscosity/phase change (fixing
  `iron-ice-quench`), and all 7 Studio presets with default-ON Studio toggle
  (`afe0cc2c`, `ef4c1f32`, `5ca63324`, `de6f673f`).

## 2026-12-12–13

- Shipped Wings3D winged-edge CAD editing in Workshop, PeerCompute multiplayer
  in ULG Universes, live Workshop↔Universes machine creation & deployment
  bridge, Meta Quest WebXR stereo texture-array & 6-DOF fixes, rig-anchored 3D
  spatial VR control tablets, and 10-round Tactile Wings3D-in-VR sculpting
  (`3b3844b0`..`998ec043`).

## 2026-12-09–11

- Cut GitHub Pages over to official `ulg2` branch and reconciled ULG 2.0 Phases
  0–10 (`libulg_core` ABI v2.2 tri-GPU multiphysics + 5/5 exact adjoints, live
  browser `.esk` Law Lab, Eshkol/MoonLab `v1.4.0` WASM, 5-backend reacting
  sodium-water lab, monolith burn-down rounds 1–3, Linux/NVIDIA fastbox
  portability) alongside Gate 1 `(Z, A)` isotope selection, all 43 Pass 1
  live-video first-principles fixes across all 10 demos, Studio `P2-001` 95%
  cold-boot fixes, and Toychest PPF FPS recovery (`d4420856`..`0f8a2a56`).
- Detailed branch integration log: [`detail/ulg2.md`](detail/ulg2.md).

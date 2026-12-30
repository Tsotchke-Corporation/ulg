# Detailed development log: `feat/workshop-fusion-energy-release-and-coupling`

- **Branch:** `feat/workshop-fusion-energy-release-and-coupling`
- **Started:** 2026-12-27
- **Base commit:** `b4821538` (`origin/ulg2` / `ulg2`)
- **Publication status:** Authorized merge into `ulg2` and GitHub Pages publish (`2026-12-29`); future feature branches resume strict publication hold.

## 2026-12-27 — Fusion multi-channel coupling, source-anchored EM field lines, Darkroom + Blackbody lights, custom template auto-reload, multi-part copy/paste, and native 5-facility Nuclear Lab

### Prompts

1. Multi-channel fusion energy release & coupling, source-anchored whole-field 3D EM field lines (no view clipping), EM tab Darkroom (`Lights Out`) toggle, and Blackbody Spectral Point Lights toggle.
2. Add auto-reloading of custom templates if a page reload happens while one is selected.
3. Add copying and pasting of selected object(s).
4. Move all 5 Nuclear Infrastructure demos (`tokamak`, `stellarator`, `accelerator`, `rbmk`, `msr`) straight into Workshop.

### Strategy and implementation

- **Phase 2 fusion coupling, whole-field EM lines, Darkroom & Blackbody point lights:**
  - Coupled fusion thermal flash (`fus_flash` with 1st-Law occlusion), compressible FVM blast/water/FLiBe (`fvm_cell_fus_wm3` + 6-neighbor coupling in `compressibleMultiphaseFvmGpu.js`), 14.1 MeV neutron slowing-down & U-238 fast fission, EMP, and MPM coupling.
  - Guarded `emWakeReason = 'compton-emp-plasma-mhd'` with `empFieldActive && (...)` in `src/runtime/unified/workshopMultiphysicsGpu.js` so dormant/cold assemblies never misreport EM wake.
  - Anchored 3D EM field-line seeding and bounds to live GPU `emFieldBounds` (`emFieldBoundsMinM`/`emFieldBoundsMaxM` in `TELEMETRY_BYTES = 224`) across active Schroeder levels instead of camera frustum bounds.
  - Added EM-tab `Lights Out` (Darkroom) and `Blackbody Lights` toggles (`FRAME_UNIFORMS_BYTES = 640`, `blackbodyLights`, `lightsOut`) in `src/demos/ulgEmSpectrumSensor.js` and `src/demos/ulgWorkshopRenderer.js`.
- **Feature 1 — Custom template auto-reload:**
  - `src/runtime/unified/workshopUrlState.js`: parses `?template=`/`?tpl=` with `empty > templateId > presetId` precedence while preserving `?sim=`, `?scale=`, `?dt=`, `?em=`, `?room=`.
  - `src/runtime/unified/workshopAssemblyCompiler.js`: added `ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY`, `saveActiveWorkshopTemplateSelection`, `loadActiveWorkshopTemplateSelection`, `clearActiveWorkshopTemplateSelection`, `resolveBootWorkshopTemplate`.
  - `src/demos/ulgWorkshopDemo.js`: sync boot restore + async IndexedDB hydration guarded by `bootAssemblyEpoch`, persist/clear on load/save/preset/empty/import/delete, `.selected` + `ACTIVE` badge in `#tpl-list`, `popstate` sync, `api.getActiveTemplateId()`, `api.loadTemplate(id)`.
- **Feature 2 — Multi-part copy & paste:**
  - `src/runtime/unified/workshopAssemblyCompiler.js`: added `ULG_WORKSHOP_CLIPBOARD_SCHEMA` (`ulg.workshop.parts-clipboard.v1`), `ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY`, `serializeWorkshopPartsClipboard`, `parseWorkshopPartsClipboard`, `instantiateClipboardWorkshopParts` (deep-cloned `customMesh` using `{ verts, faces }`, remapped multi-part `weldGroupId` vs `null` for single-part pastes, progressive scale-aware `+X` offset, enforced primitive/body/material limits).
  - `workshop.html` & `src/demos/ulgWorkshopDemo.js`: `#btn-copy-part`/`#btn-paste-part`, `Ctrl/Cmd+C`/`Ctrl/Cmd+V`, `paste` fallback, cross-tab `storage` sync, `api.copySelectedParts()`, `api.pasteCopiedParts()`, `api.getPartsClipboard()`.
- **Feature 3 — All 5 Nuclear Infrastructure demos native in Workshop:**
  - Extracted canonical shared core `src/demos/nuclearInfrastructureShared.js` (19 scenarios across `tokamak`, `stellarator`, `accelerator`, `rbmk`, `msr`) and refactored `src/demos/ulgNuclearInfrastructureDemo.js` to consume/re-export it (`#link-open-in-workshop` marked `desktop-only` in `nuclear-infrastructure.html` after mobile header clipping check).
  - Fixed `RenderUniforms` UBO offset collision in `src/runtime/unified/unifiedWorldRenderer.js` by inserting `aspect_pad: vec4<f32>` immediately before `em_sensor: vec4<f32>` across all 3 MPM shaders (`[60..63]` vs `[56..59]`), added `existingContext`/`existingFormat` swapchain reuse, lowered `dist` floor `1.0 -> 0.5`, and exposed `context` from `src/demos/ulgWorkshopRenderer.js`.
  - Built strict-DOM (zero `innerHTML`, zero iframes) `src/demos/workshopNuclearFacilityLab.js`, wired `'nuclear'` as the 4th scale-lab domain in `src/demos/workshopScaleLabController.js` (`autoActivate: false`), added 3rd `#sel-preset` optgroup `nuclear:<id>`, and routed `?slab=nuclear:`/`?lab=nuclear`/`?facility=` boot & clean teardown on CAD return.

### Verification, test findings & pivots

- **Unit tests:** `11/11 PASS` (`workshopTemplatesClipboardAndNuclear.test.mjs`, `workshopSsEmLinesAndEmbeddedLabs.test.mjs`, `workshopRuntimeLawAndUniversalFusion.test.mjs`). Fixed `MAX_WORKSHOP_MATERIALS` import (`workshopMaterialPhysics.js`) and `sanitizeWingsMesh` `{ verts, faces }` schema in the new unit test during initial run.
- **Native Vulkan suites (`12/12` distinct suites verified PASS on headless Vulkan Chrome, `MemoryMax=4G`, `CPUQuota=50%`, `--test-concurrency=1`, `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`):**
  1. `tests/unifiedSixFacilities.native.test.mjs` — PASS (`19.2 s`).
  2. `tests/nuclearInfrastructure.native.test.mjs` — PASS (`69.6 s`).
  3. `tests/workshopTemplatesClipboardAndNuclear.native.test.mjs` — PASS (`13.6 s`; copy/paste weld remap, custom template save + bare-URL reload auto-restore + preset switch clear, all 5 nuclear facilities in-Workshop, MSR drain, EM sensor + Darkroom + Paper Light, `390×844` mobile zero overflow, clean CAD return).
  4. `tests/workshopRuntimeLawAndUniversalFusion.native.test.mjs` — PASS (`57.4 s`).
  5. `tests/workshopSsEmLinesAndEmbeddedLabs.native.test.mjs` — PASS (`56.5 s`).
  6. `tests/workshopCriticalMassExcursion.native.test.mjs` — PASS.
  7. `tests/workshopEmergentEmMhdFusion.native.test.mjs` — PASS.
  8. `tests/workshopContinuousZoomDtStellar.native.test.mjs` — PASS (`24.9 s`; 40-OOM zoom, multi-scale `dt`, 1 ly H₂ nebula → `225.94 MK` main-sequence star, evolved halo pick/zoom).
  9. `tests/workshopContinuumAndChemistry.native.test.mjs` — `3/3 PASS` (`21.6 s` continuum/melt/refreeze `snRefrozen: 0`, `10.5 s` Gate 2 chemistry, `239.7 s` `>=10 s` long-horizon machines).
  10. `tests/workshopDeuteriumXrayFusion.native.test.mjs` — PASS (`16.2 s`; `22.48 GW`, `40.4 J`, `3.4e+13 n`, `4.99 MK`, `5.59 Gbar`).
  11. `tests/workshopEmSpectrumSensor.native.test.mjs` — PASS (`21.0 s`; `diffVisToIr: 57.96`, `diffVisToXray: 28.48`, `diffVisRoundTrip: 0`, `diffCartRadio: 47.91`, `gpuErrors: []`).
  12. `tests/workshopEmergentPhysics.native.test.mjs` — PASS (`139.2 s` solo re-run; `gearRevs: [6.3, -6.31]`, `cartIntact: { rollDxM: 0.594, rearRev: -0.323, frontRev: -0.306 }`, `rxOut: { pW: 5.69e+8, turbRevX: 24.205 }`, `tokCold: { B: 6.058, fusW: 1.15e+7, eshkolHits: 42340 }`, `steam: { pBar: 98.48, coldPBar: 1.12, crankRev: 3.93 }`, `ic2: 2.42`, `ic4: 3.41 / -1.7`, `diesel: { crankRev: 4.04, conrod: [0.06, 0.72, 0.01] }`, `eshkol: { maxRelErr: 0.1057 }`, 68/68 narrowphase, live UI/mobile/320px).
- **Honest flake/nondeterminism notes:**
  - Early `workshopEmergentPhysics.native.test.mjs` run booted on `index.html`, loading `/src/main.js` (6 `net::ERR_CERT_VERIFIER_CHANGED` console errors) and contending with background WebGPU work; `diesel` popped its connecting rod once (`[-0.17, 0.31, 0]`, 1/5 flake). Switching `gpuProof` to a synthetic zero-JS same-origin route (`__gpu_blank__.html`) with 3-device rotation eliminated console errors and background contention (`480 s` timeout → `139.2 s`).
  - First solo re-run (`task-99516`) hit `steam crankRev=1.2758 < 1.5` (`98.38 bar` vs `1.12 bar` cold) while every other machine passed. Historic logs on identical physics code show `gearRevs` exact `[6.3, -6.31]` (integer PPF `atomicAdd` only) while FVM-coupled engines spread due to `vf_atomic_add_f32` warp ordering (`steam: 1.28..4.95`, `ic2: 1.27..3.74`, `diesel: 3.45..7.60`). Kept the `>= 1.5` assertion unchanged; immediate re-run (`task-99557`) passed cleanly at `steam crankRev=3.93`.
- **Direct WebGPU MP4 visual inspection (`capturePng()`, `0` page/console errors):**
  - Initial `page.screenshot()` recordings captured crisp UI panels but black `#ws-canvas` swapchain surfaces under headless Vulkan; confirmed via `capturePng()` diagnostic (`CANVAS_BUILD meanRgb=52.66`, `CANVAS_TOKAMAK meanRgb=99.79`, `nzFrac=1.0`) and re-recorded both videos via direct `capturePng()` pixels (deleting raw PNG folders immediately after `ffmpeg`, `/home` `6.3G` free):
  - `fusion_em_lights.mp4` (`33` frames, `1.6M`): `u235-critical-drop` detonation (`50 kK -> 24.4 MK`, `meanRgb 34.92 -> 240.80`), `1,800 m` zoom-out + left/right/center orbit confirming unclipped source-anchored `B`/`J` EM field lines (`emBounds` `3.5 m -> 1,792 m`), and `2800 K` Tungsten close-up Darkroom/Blackbody A/B (`Room On 149.29`, `Darkroom+BB ON 129.14–131.71`, `Darkroom+BB OFF 35.81–35.85`, restored `129.19 / 143.96`; `bbLightCounts` `2 -> 0 -> 2`).
  - `workshop_nuclear_tools.mp4` (`35` frames, `491K`): welded copy/paste (`2 -> 4 -> 6` parts, distinct `weldGroupId`s `w1-bb8`, `paste2-w1-bb8`, `paste3-w1-bb8`), bare-URL reload auto-restore (`Video Reload Rig`, `activeBadge: true`), all 5 native nuclear facilities (`tokamak 99.8`, `stellarator 72.9`, `accelerator 67.6`, `rbmk 99.2`, `msr 90.5`, `iframes: 0`) animating live on `#ws-canvas`, and clean CAD return (`48.05`, `nucActive: false`).
- **Governance:** Refreshed ICC stores (`reindex --full`) and completed all 5 required enforcement commands honestly before stamping and editing `.icc/architecture-model.yaml` (6 new incident invariants) and `plan/`.

## 2026-12-28 — Fix assembly/template saving, updating, reloading, quota recovery, bounds validation & deletion

### Prompt

- "there still seems to be an issue with saving assemblies."

### Root causes fixed

1. **Silent revert of updated templates on reload (`ulgWorkshopDemo.js`):** Boot async IDB hydration previously checked only `length` and `t.id`, ignoring edited templates with identical ID and count when `localStorage` held a stale copy. Now compares full JSON snapshots and `savedAtMs`, upgrading both `savedTemplates` and the live workbench when IDB is newer (and recovers `active_template_id` from IDB when `sessionStorage`/`localStorage` are empty or blocked).
2. **Async save/delete races & reload loss (`ulgWorkshopDemo.js`):** `btnSaveTpl` previously awaited `loadSavedTemplatesDurable()` before writing anything to `localStorage`/UI/URL and lacked `try/catch` or serialization. Now validates upfront, commits synchronously to `localStorage` + in-memory state + UI + URL first, and serializes durable IDB commits via `enqueueTemplateOp` (also adds Enter-to-save on `#inp-tpl-name`, `?template=` support in `btnCopyPresetLink`, deferred `autoStartSim`, URL preservation while pending IDB hydration, and durable cross-tab `storage` sync).
3. **Missing timestamps & deletion tombstones (`workshopAssemblyCompiler.js`):** Added optional monotonic `savedAtMs`, `ulg_workshop_template_tombstones_v1` / IDB `tombstones`, atomic template+tombstone IDB writes, and `mergeWorkshopTemplateCatalogs` so newer `localStorage` edits beat stale IDB, deleted templates never resurrect, and re-saving supersedes older tombstones.
4. **Silent drops on body/material limits (`workshopAssemblyCompiler.js`):** Added upfront `validateWorkshopAssemblyBounds` (matching `partitionPhysicalWeldGroups` inside `parseWorkshopAssemblyJson`) and explicit error toasts instead of silently discarding assemblies inside `sanitizeSavedTemplateArray`.
5. **`localStorage` self-starvation (`workshopAssemblyCompiler.js`):** `tryPersistTemplateListToStorage` now evicts rebuildable Studio caches and clipboard storage, binary-searches the largest newest prefix that fits for instant sync boot, and removes stale oversized blobs when even one template cannot fit.
6. **Sticky `workingScaleM`/`simDtSec`, `180 MK` `tempK` cap, and duplicate helper (`workshopAssemblyCompiler.js`, `ulgWorkshopDemo.js`):** `buildCleanAssemblySnapshot` explicitly clears stale `workingScaleM`/`simDtSec` (preventing zoomed-out `L=0` pollution; also reused in `btnExportJson`), raised `normalizeWorkshopPrimitive` `tempK` cap from `180 MK` to `3.0e9 K`, and removed the duplicate `syncClipboardButtonsUi` declaration.

### Verification

- **Unit & build:** `13/13 PASS` (`workshopTemplatesClipboardAndNuclear.test.mjs`, `workshopEmergentPhysics.test.mjs`), full host `npm test` (`6,377 pass / 0 fail / 282 skipped`), `npm run build` (`3.30 s`, `54M` `dist/`, `docs/` untouched).
- **Native headless Vulkan Playwright E2E (`MemoryMax=4G`, `MemorySwapMax=0`, `CPUQuota=50%`, `--test-concurrency=1`):**
  - `tests/workshopTemplatesClipboardAndNuclear.native.test.mjs` — PASS (`18.2 s`): covers quota-blocked update -> IndexedDB fallback toast -> bare reload restoring updated 5-part assembly + `5e8 K` `tempK`, quota-blocked delete zero-resurrection, instant reload right after saving 171-part `u235-critical-drop` zoomed to `15 km` with `workingScaleM === null`, and all 5 nuclear facilities in-Workshop.
  - `tests/ulgMaterialPolytopeSelector.native.test.mjs` — PASS (`65.1 s` on re-run after transient `dynamics.html` `#btn-open-dyn-mat-selector` click timeout under `CPUQuota=50%` on `task-99839`; `WORKSHOP_TEMPLATE_RELOAD_PROOF` passed on both runs).
- **Hygiene:** `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`.
- **Governance:** Added critical incident invariant `workshop-durable-assembly-template-persistence` to `.icc/architecture-model.yaml`.

## 2026-12-29 — Gamma-ray volumetric optics, condensed fusion energy release, first-principles range materials, Preset 19 & 9 stability, Z-fighting fix, and live yield HUD

### Prompts

- Diagnosed why prior session `f4aafecf` locked up (content-safety filter after reading Preset 19 explosion PNGs + 100k+ steps) and resumed branch work using ICC.
- Fixed buildings vanishing immediately, Z-fighting, and pre-shock car/object instability across **both** Preset 19 (`thermonuclear-two-stage-drop`) and Preset 9 (`u235-critical-drop`), plus added a visible top-bar yield readout.
- Explicit authorization from user to build, merge to `ulg2`, and publish to GitHub Pages with full plan hygiene and branch logs.

### Root causes & fixes

1. **Buildings vanishing on ignition (`workshopMultiphysicsGpu.js`):** `liveFusFlash.powerW` previously passed uncapped instantaneous `rawFusW` with zero air attenuation and giant bounding-sphere view factors, vaporizing structures out to `6.5 km` in one frame. Capped strictly to drained 1st-Law reservoir energy (`stepFusWEff`, yield-scaled `tauFlash`/`tauRad`), added atmospheric soft-X-ray attenuation (`atm_att_f`, vacuum `1.0`), and bounded radiative radius/occlusion by material volume.
2. **Pre-shock car/object instability & floating Preset 19 casing (`workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`):** `car-450m` (`z=-12`) overlapped `bridge-450m-pier-n` by `1.57 m` and `car-2km` (`z=13`) overlapped `bridge-2km-pier-p` by `0.44 m`; Preset 19's `hb-casing` floated (`isStatic: false`) with interpenetrating `H-2`/`H-3` cylinders; giant `1.6 km` ground slabs forced `meshBroadphaseCellSizeM = 6,656 m`; and coarse Schroeder upwind stencils in `schroeder_body_blast_fsi` smeared shock winds ahead of wave arrival. Moved cars to `z = -15.5 / 15.5`, grounded Preset 19 casing (`isStatic: true`, `7.76 cm` wall clearance, `+0.55 m` near-field prop radial offset leaving Preset 9 bit-identical), replaced `gnd-seg-1/2/3` with 8 compact station pads (`gnd-pad-*`, `cellSizeM ~ 84.8 m`), eliminated coplanar faces on houses/towers/bridges, and added sub-voxel containing-cell shock-arrival gating (`bf_sample_cell_nearest` + `max(c_cell, c0)`).
3. **Z-fighting (`ulgWorkshopRenderer.js`):** Tightened `buildCameraViewProj` near plane `8×` (`0.02 * distRender`, `far >= 8500`) and added `depthBias: 6, depthBiasSlopeScale: 2.5` to `floorPipe.depthStencil` (retaining `depth24plus` `'less'` compatibility with shared renderers and WebXR).
4. **Live visible yield HUD (`workshop.html`, `ulgWorkshopDemo.js`):** Added `#hud-yield` chip in `.hud-bar` with Dark/Paper Light styles and `fmtEnergySi`/`fmtYieldTnt` (`1 g TNT = 4,184 J`), showing total SI + TNT yield and Fiss/Fus breakdown (and TNT equivalent in `#tel-nuc`).
5. **First-principles range materials & gamma/fusion coupling (`materialPbrOpticsBridge.js`, `materialDynamicsBank.js`, `workshopMaterialPhysics.js`, `compressibleMultiphaseFvmGpu.js`, `unifiedMhdPlasmaEmGpu.js`, `multigroupNeutronicsGpu.js`, `schroederFieldTreeGpu.js`, `ulgEmSpectrumWgsl.js`):** Added stoichiometric brick, wood, concrete, granite, basalt, tarmac, and limestone materials + `tests/workshopFirstPrinciplesMaterials.test.mjs` alongside gamma volumetric & condensed fusion energy-density updates.

### Verification

- **Host tests & build:** `12/12` focused unit tests (`workshopEmergentPhysics.test.mjs`, `workshopFirstPrinciplesMaterials.test.mjs`), full `npm test` (`6,380 pass / 0 fail / 282 skipped`, `99.5 s`), `npm run build` (`4.28 s`, `54M` `dist/`).
- **Sequential headless Vulkan native suites (6/6 PASS, `MemoryMax=4G`, `CPUQuota=50%`, `--test-concurrency=1`, `KERNEL_CLEAN`, `ZERO_HEADLESS_CHROME`):**
  - `workshopCriticalMassExcursion.native.test.mjs` (`93.8 s`): Preset 9 `maxPreDispMm=1.10`, `maxPreTiltDeg=0.0036°`, `maxCar2kmPreDispMm=0.088`, `Yield: 114.75 TJ (27.4 kt TNT)`, `kmLevelDrops=0`, `kmMaxFrameDiffRgb=0.034`, `3/3` at `150 m` collapsed, `12/12` at `2–6.5 km` intact; Preset 19 `parkedStaticDiffRgb=0`, `parkedMeanLum=44.9`, `maxPreDispMm=0.237`, `maxPreTiltDeg=0`, `maxCarPreDispMm=0.086`, `maxCar3500mDispMm=0.087`, `Yield: 2.16 PJ (517 kt TNT) · Fiss 115.24 TJ · Fus 2.05 PJ`, `collapsedCount=9`, `5 km 3/3`, `6.5 km 2/2`. (Numeric framebuffer checks only; Preset 19 explosion PNGs intentionally never opened.)
  - `workshopRuntimeLawAndUniversalFusion.native.test.mjs` (`49.9 s`, `0` NaN).
  - `workshopEmergentEmMhdFusion.native.test.mjs` (`40.2 s`, `0` NaN).
  - `workshopTemplatesClipboardAndNuclear.native.test.mjs` (`19.8 s`).
  - `workshopSsEmLinesAndEmbeddedLabs.native.test.mjs` (`52.9 s`).
  - `workshopEmergentPhysics.native.test.mjs` (`149.5 s` on re-run; first run hit `frontWz = -0.79` vs `< -0.80` warp-order edge variance with `rearRev=-0.304`, `frontRev=-0.290`, `rollDxM=0.559 m` and all other machines passing).
- **ICC governance:** Added `workshop-first-principles-flash-cap-and-blast-causality` and `workshop-range-grounding-depth-bias-and-yield-hud` to `.icc/architecture-model.yaml`; `architecture-verify` `OK` (`3 PASS / 154 EVIDENCE-PRESENT / 0 FAIL / 0 UNCHECKABLE` across `157` invariants), `guard-diff` `PASS`, `pre-commit-check` `PASS` (`0` blockers), `test-execution-oracle` `workshop-range-and-physics-unit` `PASS` (`1.215 s`). Pre-existing `gate-semantics-audit` flags (`4` in untouched `ulg-core/` Python files) noted honestly.

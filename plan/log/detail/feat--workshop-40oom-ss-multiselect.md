# Detailed development log: `feat/workshop-40oom-ss-multiselect`

- **Branch:** `feat/workshop-40oom-ss-multiselect`
- **Started:** 2026-12-19

## 2026-12-19 — Full 40-OOM Schroeder Scale Atlas & Multi-Part Selection in ULG Workshop

### Prompt

Enable the general 40-order-of-magnitude Schroeder Scale Atlas (`10⁻¹⁵ m` to `10⁺²⁵ m`) in ULG Workshop (`workshop.html`) so users can define, edit, render, and simulate shapes across the full 40-OOM scale span, and add multi-part selection supporting marquee rectangle box drag, `Shift` additive/range selection, and `Ctrl`/`Cmd` individual toggle select/deselect.

### Response and strategy

1. **Governance & executable contracts (`.icc/architecture-model.yaml`, `.icc/completion-oracles.yaml`):**
   - Persisted task `workshop-40oom-ss-multiselect` on local branch `feat/workshop-40oom-ss-multiselect` (strict publication hold active: no push, no merge to `main`/`ulg2`, no `docs/` or `npm run build:pages`).
   - Added 4 machine-checked incident architecture invariants (`workshop-40oom-schroeder-scale-atlas`, `workshop-40oom-chart-rebased-gpu-solver`, `workshop-40oom-floating-origin-and-multiselect-highlight`, `workshop-multiselect-marquee-shift-ctrl`) and clean-HEAD oracle `ulg-workshop-40oom-ss-multiselect`.

2. **40-OOM Schroeder Scale Atlas compiler, Wings3D mesh engine, and GPU multiphysics solver (`workshopUrlState.js`, `workshopWingsMeshEngine.js`, `workshopAssemblyCompiler.js`, `workshopMeshPpfGpu.js`, `schroederFieldTreeGpu.js`, `spatialWorldGpu.js`, `workshopMultiphysicsGpu.js`):**
   - Added 40-OOM constants (`WORKSHOP_SCALE_MIN_M = 1e-15`, `WORKSHOP_SCALE_MAX_M = 1e25`), SI length & scientific-notation parser/formatter (`parseSiLengthM`, `formatSiLengthM`, `formatSiInputM`, `formatSiTimeS`), dyadic level conversion (`scaleMToDyadicLevel`, `dyadicLevelToScaleM`, `L ∈ [-64, +96]`), `?scale=` URL persistence, and 3-arg `clampWorkshopCameraDistance`.
   - Lifted hardcoded lab-scale bounds (`[-12, 12]`, `[0.015, 4.0]`, `[-10, 10]`) to full 40-OOM physical spans with scale-normalized `computeWingsMeshMassProperties`, scale-safe `workshopMeshPpfGpu.js` bounding radii, and scale-aware physical weld tolerance / template drops.
   - Wired `resolveWorkshopScaleChart` onto ULG's canonical `createDynamicSchroederScaleAtlasRuntime`, `packSchroederScaleAtlasChartTable`, and `splitFloat64ToDoubleFloat`: preserves 100% bit-exact identity at lab scale (`L = 0`, `chartScaleM = 1`, `chartOriginM = [0, 0, 0]`, `selfGravityGChart = 0`) while Buckingham-$\Pi$ rebasing arbitrary `1e-15 m .. 1e25 m` assemblies into well-conditioned `O(1)` f32 GPU coordinates, activating universal pairwise Newtonian self-gravity (`G_chart`) at astrophysical scales (`L >= 10`), and cleanly isolating simultaneous far-scale `outsideActiveChart` parts (`thermo.y = 0` off-chart in Simulate mode while preserving exact `posSi`/`scaleSi` in Build mode and telemetry).
   - Fixed `rootGlobalBaseLevel` and object-arg `ensureChartForScaleLevel({ targetGlobalLevel, ... })` wiring in both `workshopAssemblyCompiler.js` and `schroederFieldTreeGpu.js`, plus `splitFloat64ToDoubleFloat` `[hi, lo]` tuple unpacking so single-scale assemblies occupy `1 chart` and simultaneous `1 fm + 10²⁵ m` assemblies span `2 charts` (`40.0 OOM`).

3. **Floating-origin 40-OOM renderer & 384-bit multi-select GPU highlight (`src/demos/ulgWorkshopRenderer.js`):**
   - Implemented `computeCameraRenderChart`, floating-origin `buildCameraViewProj` & `cameraRayFromNdc`, and `projectPartScreenBounds` in f64 across all 40 OOM.
   - Expanded `FrameUniforms` to 352 B with `sel_mask: array<vec4<u32>, 3>` (384-bit multi-selection mask, zero extra storage buffers), `sim_xform`, `grid_params`, and `grid_origin`.
   - Updated `vs_solid`/`fs_solid` (sky-blue primary + emerald-teal secondary multi-select rim glow, Build-mode direct render-chart packing for simultaneous multi-scale scenes), adaptive base-10 SI decade floor grid (`vs_floor`/`fs_floor`), `fs_vol`/`vs_tracer`/`mpmRenderUniformBuf` `sim_xform`, scale-adaptive gizmo/reticle, and 40-OOM ray/gizmo picking.

4. **Workshop 40-OOM Scale Selector UI & Multi-Part Selection UX (`workshop.html`, `src/demos/ulgWorkshopDemo.js`):**
   - Added `#card-scale-atlas` (`10⁻¹⁵ m .. 10⁺²⁵ m` log slider, 12 regime presets `1 fm .. 10²⁵ m`, live `L` / chart / OOM badge & readout, `Focus Scale`), `#hud-scale` chip, SI & scientific-notation Inspector Pos/Half-Size text inputs, `#btn-tool-box-select` (`Box Sel` / `Q`), `#ws-marquee-box` + live hit-count `#ws-marquee-badge`, and `#inspector-sel-badge`.
   - Implemented marquee rectangle selection (`Box Sel` plain drag = replace, `Shift+Drag` = additive, `Ctrl/Cmd+Drag` = toggle), `Shift+Click` (additive in 3D viewport, contiguous range in Parts list), `Ctrl/Cmd+Click` (individual toggle select/deselect in both 3D viewport and Parts list), centroid-anchored 3D group gizmo (`Move`, `Rotate`, `Scale`), `Ctrl+A`, `Escape`, batch `Duplicate` (`Ctrl+D`), batch `Delete`, `Weld`/`Unweld`, and batch Inspector shared-attribute editing.

5. **Verification & visual inspection:**
   - Visual inspection of headless Vulkan `capturePng()` framebuffer shots and DOM page shots confirmed crisp 3D PBR rendering at `1 m`, `1 fm` (`L=-50`), and `10²⁵ m` (`L=+83`, simultaneous `40.0 OOM`, `2 charts`), emerald/cyan 3D multi-part highlighting, centroid 3D gizmo, marquee overlay + hit badge, and exact lowercase SI unit badges.
   - `node --test tests/workshop40OomAndMultiSelect.test.mjs tests/workshopEmergentPhysics.test.mjs`: `13/13 PASS`.
   - `tests/workshop40OomAndMultiSelect.native.test.mjs` (headless Vulkan + live Playwright): `1/1 PASS` (1 fm nuclear fall, 1 nm Au collision, 6.37 Mm planetary emergent self-gravity, 10²⁵ m cosmic mutual infall, simultaneous 40-OOM 2-chart GPU session, plus live marquee/Shift/Ctrl/batch/40-OOM UI).
   - `tests/workshopEmergentPhysics.native.test.mjs` (headless Vulkan): `1/1 PASS` (all 8 machines bit-exact, `gearShift` diff `0.032`, 68/68 narrowphase, Eshkol `9.1%`, desktop/mobile/theme UI).
   - `tests/workshopCriticalMassExcursion.native.test.mjs` (headless Vulkan): `1/1 PASS` (`162.3 GW`, `5` Schroeder levels `3.5 -> 56 m`, low-`dt` `0.000 mm`, mobile pinch clean).
   - Full host `npm test`: `6,336 pass / 0 fail` (`6,608` total, `272` opt-in skips).
   - `npm run build`: clean production bundle (`3.82 s`), `ZERO_HEADLESS_CHROME`, `XID_OOM=0`.

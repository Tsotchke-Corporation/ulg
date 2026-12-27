# Detailed development log: `fix/workshop-zoom-no-lab-popin`

- **Branch:** `fix/workshop-zoom-no-lab-popin` (branched off `ulg2` @ `73fa6d92`)
- **Started:** 2026-12-26

## 2026-12-26 — Stop Uninvited Bio/Scale Lab Pop-In on Workshop Zoom & Fix Asymmetric Wheel, Scale Band & Renderer Discontinuities

### Prompt

User reported after inspecting the deployed `ulg2` (`73fa6d92`) Workshop:
> "we have some very wacky stuff happening when you zoom in and out on the workshop now / like the bio lab creatures just pop in that shouldn't happen"

### Investigation & Live WebGPU Diagnostic Video

- Recorded a 111-frame live WebGPU zoom-in/zoom-out diagnostic video (`capturePng()` -> `ffmpeg` -> `zoom_wacky.mp4`) on `workshop.html?preset=u235-critical-drop` (45 wheel ticks IN, 65 wheel ticks OUT).
- Confirmed exact failure: scrolling IN crossed `camera.distance < 0.084 m` (`workingScaleM <= 0.0316 m`), immediately popping an olive-green Bio Lab creature in a glass tank on top of the U-235 assembly, hijacking the right dock to the `Labs` tab, showing `#ws-viewport-lab-strip` over `#ws-canvas`, and cascading through Protocell Vesicle -> Crystal MD mid-scroll. Also confirmed severe wheel asymmetry, trackpad event-count acceleration, asymmetric lab-band hysteresis, gizmo/near-plane pops at `0.25 m` / `250 m`, and teleporting floating-origin red/blue axes.

### Root Causes Identified

1. **Uninvited Bio/Scale Lab Auto-Pop-In (`workshopScaleLabController.js`, `workshop.html`, `ulgWorkshopDemo.js`):**
   - `autoByScale` defaulted `true`, `#chk-scale-auto-lab` defaulted `checked`, `#ws-viewport-lab-strip` rendered whenever `rec.autoActivate || active`, and `syncWorkingScaleFromCamera()` passed `{ allowAutoActivate: true }` on every mousewheel/pinch zoom tick.
2. **Asymmetric Runaway Wheel Acceleration & Trackpad Event Counting (`ulgWorkshopDemo.js`):**
   - `labZoomOutPrecision` only gated `dir > 0` (zoom out), letting zoom-in accelerate to `2.45×/tick` after 10 wheel events (diving 10 OOM from `8 m` to `2 nm` in 45 ticks), while zoom-out from `2 nm` stayed throttled at `1.085×/tick` for 22 ticks. Counting raw `wheel` events also caused smooth-scroll trackpads emitting tiny `deltaY` events to accelerate uncontrollably.
3. **Asymmetric `syncWorkingScaleFromCamera()` Hysteresis & Assembly Mutation (`ulgWorkshopDemo.js`):**
   - Passive wheel zoom on `L=0` lab assemblies mutated `assembly.workingScaleM` and flipped `workingScaleM` / `isLabScaleContext()` asymmetrically across `0.45 m`, `1.2..6.0 m`, and `48 m`.
4. **Renderer Discontinuities & Modulo-Teleporting Origin Axes (`ulgWorkshopRenderer.js`):**
   - `near`/`far`, `gizmoScaleRender`, and `floorMajorSi` jumped discontinuously at `0.25 m`, `30 m`, and `250 m`.
   - `WORKSHOP_FLOOR_BACKDROP_WGSL` computed red/blue origin axes from `fr.grid_origin.zw` (`modPos(renderOrigin, floorMajorSi)`), causing the world origin axes to teleport when `isFloatingOrigin` was active and the target was off-origin.

### Fixes Implemented

- **`src/demos/workshopScaleLabController.js` & `workshop.html`:**
  - Defaulted `autoByScale = false` and unchecked `#chk-scale-auto-lab` (opt-in only for explicit scale-button jumps).
  - Kept `#ws-viewport-lab-strip` hidden unless `active || (autoByScale && rec.autoActivate)`.
  - Updated dock guidance copy and checkbox label/title to match opt-in behavior.
- **`src/demos/ulgWorkshopDemo.js`:**
  - Changed `syncWorkingScaleFromCamera()` to always pass `{ allowAutoActivate: false }` so mousewheel/pinch zoom never pops in Bio Lab creatures or hijacks the dock even when opted in.
  - Made `syncWorkingScaleFromCamera()` symmetric across the `[0.45 m, 48.0 m]` lab band and avoided mutating `assembly.workingScaleM` on `L=0` lab assemblies; widened `isLabScaleContext()` to `[0.02 m, 5000.0 m]` (when `floorEnabled !== false`).
  - Replaced raw `wheelStreakCount` with capped normalized notch accumulator `wheelStreakNotches` (`Math.min(1.0, Math.abs(norm))`) and made `inLabPrecisionBand` (`[0.05 m, 500.0 m]`) symmetric for both zoom-in and zoom-out (keeping `workshopCriticalMassExcursion`'s 22-tick `deltaY=260` zoom-out exact at `389.44 m <= 480 m`).
- **`src/demos/ulgWorkshopRenderer.js`:**
  - Switched `near`/`far` and `gizmoScaleRender` to continuous scale-proportional formulas (`near = max(1e-4, distRender * 0.0025)`, `gizmoScaleRender = camDistRender * 0.36`) and removed the `30 m` discontinuity in `floorMajorSi`.
  - Packed `grid_origin` as `[phaseMajX, phaseMajZ, worldOriginXRender, worldOriginZRender]` and anchored red/blue axes to the true world origin `(0, 0)`.
- **`tests/workshopSsEmLinesAndEmbeddedLabs.{test,native.test}.mjs` & `.icc/architecture-model.yaml`:**
  - Added static assertions for `autoByScale = false`, unchecked `#chk-scale-auto-lab`, hidden strip, and `allowAutoActivate: false` in `syncWorkingScaleFromCamera`.
  - Added native Vulkan zoom-in/out (55 ticks in, 55 ticks out) and `1 mm` scale-button click checks proving zero lab pop-in, zero dock hijack, and hidden strip before explicitly opting in via `#chk-scale-auto-lab`.
  - Added `critical` incident invariant `workshop-zoom-no-uninvited-lab-popin`.

### Verification Results

- **Post-Fix Live WebGPU Video (`zoom_fixed.mp4`, 111 frames, `8 m -> 69 µm -> 6.13 × 10⁹ m`):**
  - `anyActive = false`, `anyDockHijack = false`, `anyVbarShown = false`, `errors = []`; visually confirmed smooth symmetric zoom, constant angular gizmo size, anchored world-origin axes, and zero Bio/Scale Lab pop-in.
- **Sequential Headless Vulkan Native Suites (`3/3 PASS`, `XID_OOM=0`, `STRAY_HEADLESS_CHROME=0`):**
  - `tests/workshopSsEmLinesAndEmbeddedLabs.native.test.mjs`: PASS (`67.0s`)
  - `tests/workshopContinuousZoomDtStellar.native.test.mjs`: PASS (`ticksOut: 62`, `ticksIn: 76`, `shiftTicks: 53`)
  - `tests/workshopCriticalMassExcursion.native.test.mjs`: PASS (`camDistAfterZoomOut: 389.44 m`, `kmLevelDrops: 0`, `kmMaxFrameDiffRgb: 0.143`)
- **Host Suite & Production Build:**
  - `npm test`: `6,367 pass / 0 fail` (`6,647` total, `280` opt-in skips).
  - `npm run build`: PASS (`54M dist/`, `AI_WASM_BLOAT=0`, `AI_ATTR_DIFF=0`; `docs/` untouched under publication hold).

# Detailed development log: `fix/workshop-critical-drop-1km-flicker`

- **Branch:** `fix/workshop-critical-drop-1km-flicker` (branched off `ulg2` @ `34db71ba`)
- **Started:** 2026-12-26

## 2026-12-26 — Eliminate 1 km Critical Mass Drop Schroeder Level Flicker, Opaque Cyan/Dark-Teal EM Dome & Multi-km Shockwave Whiteout

### Prompt

User reported on `workshop.html?preset=u235-critical-drop`:
1. "I think you broke the critical mass drop demo"
2. "watch a video of it"
3. "you have to zoom out considerably to about 1km" / "it flickers between these two frames" (attaching two live screenshots alternating between a giant dark translucent blue-teal ellipsoidal dome and a half-size dark blue-grey rounded cube with a bright white cap on top).

### Investigation & Capture Caveat

- Initial Playwright `recordVideo` and `page.screenshot()` captures under headless Chrome `--use-angle=vulkan` recorded blank dark `#050a10` WebGPU frames because Playwright's software compositor does not read back headless Vulkan WebGPU swapchains.
- Switched to direct live WebGPU frame capture via `window.__ulgWorkshop.capturePng()` (`renderCurrentFrame(); canvas.toDataURL('image/png')`) stitched via `ffmpeg` into MP4 videos and audited with both Python per-frame RGB diffs and frame-by-frame visual review.
- Reproduced the exact two-frame flicker on baseline `34db71ba` at `camDist = 8,500 m` (`step 117 -> 118 -> 119 -> 120`): `8` massive frame jumps up to **`61.65` RGB**, with `schroederTree.activeLevelCount` ping-ponging `12 -> 11 -> 12` while an opaque dark-teal EM dome entombed the fireball and mushroom cloud.

### Root Causes Identified (First Principles)

1. **Inverted Schroeder Level Retirement Hysteresis (`src/runtime/unified/workshopMultiphysicsGpu.js`):**
   - `reduce_workshop_metrics` only inspected the outer annulus of `L_max` and ignored the 2-cell outer boundary shell of `L_{max-1}`.
   - `retireCoarsestLevel()` used retirement thresholds *looser* than the spawn thresholds (`P < 1.06` vs spawn `> 1.045`; `aer < 0.005` vs spawn `> 0.0015`; `T < T_amb + 80 K` zero deadband), ignored live `radFireballState` (`rRadM`), and retired after only `16` idle epochs.
   - As soon as `L11` (`7,168 m`, outer ellipsoidal fade) retired on step `118`, `L10` (`3,584 m`) still exceeded the spawn threshold and immediately re-spawned an empty `L11` on step `119` (exposing `L10`'s sharp unfeathered half-size cube with the white mushroom cap poking through its top), then re-filled `L11` on step `120`.
2. **Domain-Size Feedback Inflation of Compton EMP Radius (`src/runtime/unified/workshopMultiphysicsGpu.js`):**
   - `emOp.setEmpState` scaled `empRadiusM = Math.min(outerSpanEmp * 0.42, 4000.0)` from the coarsest Schroeder tree span instead of physical prompt-gamma air attenuation and radiative fireball radius, inflating the EM deposition dome whenever a coarser level spawned and failing to clear `empState` cleanly once the prompt-gamma pulse subsided.
3. **Unscaled Coarse-Level EM Optical Depth & Dark-Teal Absorption Mud in Human Visible Mode (`src/demos/ulgWorkshopRenderer.js`):**
   - `schroeder_sample_level` rendered non-thermal `j_mag > 15 A/m²` in Human Visible `Auto` mode (`mode == 0u`, `!em_active`) using unscaled `s_j = jf * 0.34` (so `s_j * ds` reached `3..76` across `224 m` coarse raymarch steps -> 95–100% opaque) with `emit = cyan * jf * s_j` vs `sigma_t = s_j`, causing weak late-time currents to collapse to dark black-teal absorption (`emit / sigma_t = 0.04 * cyan`) while completely blocking the fireball and smoke plume inside.
   - Additionally, `vol_scale` used `0.12` attenuation on coarse multi-km shockwaves (`vol_scale * ds -> 6.1`), whiting out the interior fireball and mushroom cloud.
4. **Neutron Binding Ping Type Mismatch (`src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js`):**
   - `mkComptonBg` passed numeric `nPing` (`0`/`1`) into `tree.getLevelNeutronBinding(slotIdx, which)` which expects `'A'` or `'B'`.

### Fixes Implemented

- **`src/runtime/unified/workshopMultiphysicsGpu.js`:**
  - Extended `reduce_workshop_metrics` to include `is_prev_outer && in_outer_shell` (`L_{max-1}`'s 2-cell boundary shell) in `ann_max_*` so `L_max` never reads quiet while `L_{max-1}` is still driving outer expansion.
  - Corrected `retireCoarsestLevel()` hysteresis deadband (`P < ambP * 1.018 && < ambP + 1.8e3`, `T < T_amb + 30 K`, `Aer < 0.0005`, `Phi < 5e13`), added `radStillNeedsOuter` (`rRadM * 3.6 > prevOuterSpanX * 0.48`), and raised calm hold to `idleEpochs >= 32`.
  - Decoupled `empRadiusM` from `outerSpanEmp`, deriving it strictly from physical prompt-gamma air attenuation (`260 / rhoAtmRatio`) and expanding radiative fireball radius (`rRadM * 1.6`), and cleanly reset `setEmpState({ active: false, powerW: 0 })` after prompt-gamma decay.
- **`src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js`:**
  - Converted numeric `nPing` to `'A'`/`'B'` before calling `tree.getLevelNeutronBinding`.
- **`src/demos/ulgWorkshopRenderer.js`:**
  - Added coarse-level EM optical column scaling `em_vol_scale = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 1.6)` across both Visible and `em_active` modes and eliminated dark-teal absorption mud (`s_j = jf * jf * 0.34 * em_vol_scale` with constant luminous cyan hue; likewise for `s_b`).
  - Scoped non-thermal `j_mag` electric-cyan visualization in Human Visible `Auto` (`mode == 0u`, `!em_active`) to lab conductor scale (`ld.domain_max.w <= 0.55`), keeping explicit `EM` overlay (`mode == 1u`), `21 cm Radio` (`em_active`), and 3D EM Field Lines active across all Schroeder levels.
  - Normalized multi-km fluid optics (`dx > 1.0 m`, bit-identical `1.0` for lab levels `dx <= 1.0 m`) for incandescent fireball (`0.42`), solar self-shadowed cumulus mushroom smoke (`0.55`, 3-tap shadowing `0.18`), and translucent expanding shockwave (`1.80`), and tightened coarse raymarch step (`ds_level = max(0.05, ld.domain_max.w * 0.55)`).
- **`tests/workshopCriticalMassExcursion.native.test.mjs` & `.icc/architecture-model.yaml`:**
  - Added Section `7a` multi-km regression check stepping `u235-critical-drop` zoomed out to `8,500 m` and asserting `kmLevelDrops === 0`, `kmMaxFrameDiffRgb < 3.5`, and `kmMaxCyanMeanG < 110 && kmMaxCyanMeanB < 120`.
  - Added 2 permanent `critical` incident invariants: `workshop-ss-level-hysteresis-and-physical-emp-scale` and `workshop-volumetric-visible-em-column-scaling`.

### Verification Results

- **Real WebGPU 200-step Videos (`8.5 km` far & `2.6 km` mid, visually inspected):**
  - Baseline (`34db71ba`): `maxDiffRgb = 61.65`, `8` large jumps, `nLv` ping-pong `12 -> 11 -> 12`, opaque dark-teal dome & half-size cube.
  - Post-fix (`fix/workshop-critical-drop-1km-flicker`): **`maxDiffRgb = 0.1997`** (`308×` reduction), `bigJumpsGt2 = []`, `nLvDrops = []`, `retireCount = 0`, `maxNLv = 12`, `maxSpanM = 7,168 m`, rising mushroom plume `901.8 m`, `0` console/page/GPU errors; translucent shockwave visibly shatters the 1 km test building; explicit `EM` overlay shows crisp translucent cyan EMP core.
- **Sequential Headless Vulkan Native Suites (`5/5 PASS`, `XID_OOM=0`, `0` stray headless Chrome):**
  - `tests/workshopCriticalMassExcursion.native.test.mjs`: PASS (`kmLevelDrops=0`, `kmRetireCount=0`, `kmMaxFrameDiffRgb=0.143`, `meanG=40`, `meanB=50.7`, `162.3 GW`, `114.75 TJ`, `dt=0.1ms` `0.000 mm`)
  - `tests/workshopSsEmLinesAndEmbeddedLabs.native.test.mjs`: PASS
  - `tests/workshopEmergentEmMhdFusion.native.test.mjs`: PASS
  - `tests/workshopEmergentPhysics.native.test.mjs`: PASS (`8/8` machines, `68/68` narrowphase, `gearShift` `0.032`)
  - `tests/workshopEmSpectrumSensor.native.test.mjs`: PASS (`diffVisRoundTrip=0`, `diffCartRadio=47.92`)
- **Host Suite & Production Build:**
  - `npm test`: `6,367 pass / 0 fail` (`6,647` total, `280` opt-in skips).
  - `npm run build`: PASS (`54M dist/`, `AI_WASM_BLOAT=0`, `AI_ATTR_DIFF=0`; `docs/` untouched under publication hold).

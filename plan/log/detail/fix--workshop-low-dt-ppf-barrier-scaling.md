# Detailed development log: `fix/workshop-low-dt-ppf-barrier-scaling`

- **Branch:** `fix/workshop-low-dt-ppf-barrier-scaling` (branched off `ulg2` `5ca7527b`)
- **Started:** 2026-12-15

## 2026-12-15 — Fix low-`dt` resting-prop upward launch in Workshop PPF contact solver

### Prompt

"one strange bug. when I lower the dt. the static objects in the criticality sim 'jump' up like they are starting with an initial velocity"

### Response and strategy

- **Baseline live Vulkan measurement on `5ca7527b` (`u235-critical-drop`):**
  - Every floor-grounded and stacked prop starts at exact contact gap `g = 0.000 m`.
  - `ppf_barrier_step` in `src/runtime/unified/workshopMultiphysicsGpu.js` applied a `dt`-independent cubic-barrier cushion (`zero_cush` + `0 < g < ghat` push ~`0.625 mm` on substep 1) while `ppf_recover_velocities` computed `P = (dx_final / dt) * m`.
  - Measured frame-1 upward velocity followed an exact `1/dt` spike across all 24 resting props:
    - `16.67 ms`: `+0.174 m/s` (`4.0 mm`)
    - `5.0 ms`: `+0.974 m/s` (`38.7 mm` by frame 10)
    - `1.0 ms`: `+5.013 m/s` (`49.7 mm` by frame 10)
    - `0.2 ms`: `+25.11 m/s` (`50.2 mm` by frame 10)
    - `0.1 ms`: **`+50.23 m/s`** (`50.2 mm` by frame 10 — skyward rocket launch)
- **First-principles implementation (`src/runtime/unified/workshopMultiphysicsGpu.js`, `.icc/architecture-model.yaml`, `tests/workshopCriticalMassExcursion.native.test.mjs`):**
  - Replaced `ppf_barrier_step` with `ppf_barrier_step_dt(g, ghat, e_pair, dt, sep_n)` calibrated to canonical substep `PPF_DT_REF = 1/480 s` (`2.0833 ms`):
    - Geometric penetration `(-g)` resolves exact non-penetration at every `dt`.
    - Positive-gap cubic-barrier cushion scales strictly by `dt2_scale = (clamp(dt / PPF_DT_REF, 0, 1))^2` so physical barrier acceleration `a_bar(g) = delta_cush / dt^2` is `dt`-invariant.
    - Unilateral smooth implicit rational Kelvin–Voigt separation damping `cush^2 / (cush + 4*(1 - dt_ratio)*max(0, sep_n))` suppresses slow-motion multi-iteration barrier creep without dropping contacts from the Contact Gram matrix, while remaining bit-exact (`sep_damp === 0`) at default real-time `dt >= PPF_DT_REF`.
  - Added adaptive rigid-PPF substep scheduling (`getSubstepsForDt(dtS)`) keeping `dtSub <= targetDtSubMax` (`8` substeps at `16.67 ms`, `12` at `25 ms`, `1` at `<= 2 ms`, `1` preserved for 1-substep static probes).
  - Authored permanent incident invariant `workshop-ppf-barrier-dt-passive-scaling` in `.icc/architecture-model.yaml` and added low-`dt` resting-prop regression checks (`?dt=1ms`, mid-sim switch to `0.2 ms`, cold-start reset at `0.1 ms`) in `tests/workshopCriticalMassExcursion.native.test.mjs`.

### Attempts, failures, and pivots

1. **Attempt 1 (hard inward-approach passivity cap `min(cush, max(0, approach_n))` + `GRAM_DP_SCALE = 2^21`):**
   - Eliminated low-`dt` jump completely (`0.0000 mm`), passed `workshopCriticalMassExcursion`, all 8/8 machines, `gearShift` (`diff = 0.018`), and 10 s long-horizon, but failed `shallowCylTorusGraze` (`zero_g`, `v=0`, `g ≈ +0.4 mm` cushion had `approach_n = 0 -> ke = 0`) and slowed `cartMelt` (`dx = 0.0034 m`) because collapsing `approach_n = 0` sank loaded jewel bearings to `g = 0` (`fric_gate = 1.0`).
2. **Attempt 2 (hard-clipped separation damping `max(0, cush - max(0, sep_n))`):**
   - Passed `workshopCriticalMassExcursion`, `shallowCylTorusGraze` (`ke = 2.99e-4`), and `cartMelt` (`dx = +0.266 m`), but dropped marginal gear-tooth contacts out of the Contact Gram matrix at `delta_n = 0` and increased `GRAM_DP_SCALE` above 1 ULP of `8 m` `f32` coordinates, pushing `gearShift` diff to `0.205` (threshold `< 0.08`).
3. **Final fix (bit-exact `GRAM_DP_SCALE = 1.0e5` + `dt2_scale` + smooth `(1 - dt_ratio)` rational Kelvin–Voigt separation damping + `getSubstepsForDt`):**
   - **All 5/5 native Vulkan Workshop tests PASS (`0` errors, `506.7 s`):**
     - `workshopCriticalMassExcursion`: `24/24` props (`6/6` outer) knocked flat, `605.5 bar`, `34,697 K`, `4` expansions; low-`dt` resting props: `dt=1ms` `f1` `maxUpVy = 0.0305 m/s / 0.0305 mm`, `mid-sim 0.2ms` `0.0147 m/s / 0.30 mm`, `cold 0.1ms` **`0.00000 m/s / 0.0000 mm`** (down from `+50.23 m/s`!).
     - `workshopEmergentPhysics`: `gearShift` diff `0.032 < 0.08`, all 8/8 machines + 68/68 narrowphase (`shCT ke = 2.55e-3`) + Eshkol (`0.82%`) + live DOM/mobile/theme PASS.
     - `workshopContinuumAndChemistry`: `cartMelt` `+0.1217 m`, Gate 2 chemistry, and 10 s / 600-step long-horizon (`nanEvents = 0`) PASS.

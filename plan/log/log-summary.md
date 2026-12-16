# Development summary

Concise, durable progress, decisions, and pivots for ULG (`vibe-plan` summary
log). Do not duplicate full commit history or routine chat; maintain detailed
per-branch prompt/attempt/pivot logs under `plan/log/detail/` (`/` replaced
with `--`).

Add dated entries in reverse chronological order when there is something worth
preserving.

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

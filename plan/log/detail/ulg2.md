# Detailed development log: `ulg2`

- **Branch:** `ulg2` (official live GitHub Pages deployment branch)
- **Started:** 2026-12-09

Branch-level integration, verification, and deployment record for `ulg2`. Feature
branches branched off `ulg2` keep their own detailed prompt/attempt/pivot logs
under `plan/log/detail/<branch>.md` (`/` → `--`).

## 2026-12-09–11 — ULG 2.0 Phases 0–10 Cutover, Gate 1 Isotopes & Pass 1 Live-Video Audit

### Prompt

Integrate `feat/ulg2-proof-slice-mpm` (ULG 2.0 Phases 0–10) onto an official
`ulg2` branch on `origin`, migrate GitHub Pages to `ulg2`, reconcile `origin/main`
cold-boot & emergent Workshop fixes, add Gate 1 isotope selection in Workshop,
and visually hand-drive every demo and preset for >= 1 minute to fix all defects
from first principles.

### Response and strategy

- Reconciled `origin/main` (`63c191d0`, `6a1a0345`) with `feat/ulg2-proof-slice-mpm`
  Phases 0–10 (`d4420856`, `f509f3d5`, `2949a8a1`, `1864516d`, `555818c3`):
  `GRAM_WORDS=36` disjoint PPF layout + symmetric pair-degree bounce,
  runtime-opaque `fma` Double-Single Vay/Boris through `gamma=1e15`, Linux/NVIDIA
  Vulkan portability, `libulg_core` ABI v2.2 native C11/CUDA/Vulkan/Metal
  multiphysics + 5/5 exact reverse-mode adjoints, live `.esk` Law Lab in Quantum
  Chip Lab/Workshop/Studio, Eshkol/MoonLab `v1.4.0` WASM, 5-backend reacting
  sodium-water lab, and monolith burn-down rounds 1–3.
- Added Gate 1 `(Z, A)` isotope selector in Workshop and fixed sodium-water
  B-spline CFL collapse (`1864516d`).
- Executed full live-video Pass 1 audit across all 10 demos and fixed all 43
  defects from core-substrate first principles (`43987003`), followed by
  iron-ice steam condensation, Studio `P2-001` 95% cold-boot fixes, and Toychest
  PPF FPS recovery (`19efec73`, `fbe1dcd9`, deployed `0f8a2a56`).

## 2026-12-12–13 — Workshop Wings3D, WebXR+WebGPU & 10-Round VR UX, Astro MP & Workshop Bridge

### Prompt

Flesh out Workshop 3D modeling toward Wings3D parity, add first-class WebXR
support across Workshop and Astrophysics, add PeerCompute multiplayer + live
Workshop↔Universes machine creation bridge, fix Meta Quest stereo/6-DOF issues,
and run iterative recorded VR UX polish rounds.

### Response and strategy

- Merged `feat/workshop-wings3d-webxr-astro-mp` (`3b3844b0`),
  `feat/quest-webxr-stereo-and-astro-xr` (`51f43603`),
  `feat/vr-spatial-ui-and-navigation` (`e78f4067`, `30e2f35e`, `3296df04`), and
  `feat/vr-10-rounds-wings3d-workshop-and-space` (`839b1855`, deployed `998ec043`).
- Delivered winged-edge Wings3D body/face/edge/vertex sculpting, PeerCompute
  multiplayer in ULG Universes, live Workshop↔Universes deployment bridge, Meta
  Quest stereo texture-array & 6-DOF fixes, rig-anchored 3D spatial VR control
  tablets across scale shifts, and Tactile Wings3D-in-VR sculpting.

## 2026-12-13–14 — Studio SSE1 Gate 1–2 Convergence, Wave A Law Envelopes, 3D Critical Mass & BWR Causality

### Prompt

Converge Eshkol SSE1 onto Gate 1–2/Polytope Atlas/all Studio presets (default-ON
toggle), fix iron-ice temperature responsiveness & broader law activation
envelopes, implement first-principles 3D critical mass drop-through physics
(U-235 sphere + hollow cylinder) as a Workshop preset, and fix BWR turbine blade
orientation & casing-removal causality.

### Response and strategy

- Merged `feat/path-a-sse1-gate12-convergence` (`afe0cc2c`, `ef4c1f32`,
  `5ca63324`, deployed `de6f673f`), then landed Wave A SSE1 law envelopes,
  MoonLab bridge alignment, Workshop `4×4×4` sub-voxel quadrature + Wigner–Bell
  chord homogenization (`u235-critical-drop` + subcritical/U-238/Be-reflector
  native Vulkan proofs), and physical BWR turbine orientation + casing
  depressurization causality (`d2e68a97`, `dd12c80f`, deployed `c58042d5`).

## 2026-12-15 — Direct Preset Links, Unified Orbit, Mobile Pinch Fix, Unclamped Blast, Dynamic Voxel Zone & Adjustable `dt`

### Prompt

Enable direct Workshop preset URLs + `?sim=true` autostart + wider criticality
zoom-out + more blast targets, unify orbit controls across all demos, fix mobile
Studio `sodium-water` `t=0.004s` stall and Workshop mobile pinch-zoom blackout,
verify/fix criticality blast energy & dynamic voxel zone, add adjustable `dt`,
adopt `vibe-plan` branch-level dev logs, and deploy to `origin/ulg2`.

### Response and strategy

- Landed direct preset links, `?sim=true`, `48 m` zoom-out, unified
  `targetOrbitControls` across all 3D demos, mobile Studio `sodium-water` SSE1
  continuation fix (`db600677`..`70959972`), and Workshop mobile pinch-zoom
  blackout fix (`8ed9d2bf`, deployed `4e14350a`).
- Merged `feat/dynamic-voxel-zone-and-unclamped-criticality-blast` (`33eea93b`,
  merge `4ac84470`, Pages rebuild `0e61ef96`) — see full branch attempt/pivot
  log in [`feat--dynamic-voxel-zone-and-unclamped-criticality-blast.md`](feat--dynamic-voxel-zone-and-unclamped-criticality-blast.md).
- Adopted `vibe-plan` `plan/log/` convention repo-wide (`plan/log/log-summary.md`,
  `plan/log/detail/_template.md`, per-branch logs), verified all 5/5 native
  Vulkan suites + full `npm test` (`6,329 pass / 0 fail`), clean-HEAD ICC gates,
  and GitHub Pages build on `origin/ulg2`.
- Merged `fix/workshop-low-dt-ppf-barrier-scaling` (`926e026c`, merge `0669d724`)
  and rebuilt GitHub Pages (`docs/`, `353` files, `0` AI/WASM bloat): eliminated
  the low-`dt` `1/dt` upward launch of resting props (`+50.23 m/s → 0.0000 m/s`
  at `0.1 ms`) via `ppf_barrier_step_dt` (`(dt / PPF_DT_REF)^2` + smooth
  `(1 - dt_ratio)` rational Kelvin–Voigt separation damping) and adaptive
  `getSubstepsForDt` CFL substeps — see [`fix--workshop-low-dt-ppf-barrier-scaling.md`](fix--workshop-low-dt-ppf-barrier-scaling.md).

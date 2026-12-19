# Development summary

Concise, durable progress, decisions, and pivots for ULG (`vibe-plan` summary
log). Do not duplicate full commit history or routine chat; maintain detailed
per-branch prompt/attempt/pivot logs under `plan/log/detail/` (`/` replaced
with `--`).

Add dated entries in reverse chronological order when there is something worth
preserving.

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

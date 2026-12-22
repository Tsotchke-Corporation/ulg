# Detailed development log: `fix/sse1-first-principles-liquid-mechanics`

- **Branch:** `fix/sse1-first-principles-liquid-mechanics`
- **Started:** 2026-12-18

## 2026-12-18 — First-Principles Diagnosis & Remediation of Eshkol SSE1 MLS-MPM Water Mechanics

### Prompt

User reported that water acted strangely in the MLS-MPM Studio demos, asked to inspect them on video, and then approved fixing all diagnosed root causes on a fresh feature branch.

### Response and strategy

1. **Baseline Headless Vulkan Video Audit:**
   - Verified Vite HTTPS dev server on `:5173`.
   - Captured and visually inspected live headless Vulkan WebGPU videos of all 6 Eshkol SSE1 Studio water demos (`water-realtime`, `water-cycle`, `sodium-water`, `cherenkov-pool`, `mercury-water-drop`, `iron-ice-quench`) plus a Classic SS `water-realtime-legacy` comparison.
   - Confirmed 5 distinct first-principles root causes across the SSE1 pipeline (zero per-material or per-preset hacks):
     1. **Zero-pressure pancake collapse in `water-realtime`:** `eshkol_mpm_emitter.c` gated `p_liq_eos` on `law_eos && law_press` (instead of `law_eos`, matching `p_solid` and Studio's `internalPressureScale = eos ? 1 : 0`), zeroing liquid pressure when `lawp=0`; additionally explicit `dt = 8 ms` on a `6 m` tank had `Ma = v_grav / c_s = 0.75` hydrostatic compression without acoustic-hydrostatic CFL internal substepping.
     2. **3.25× liquid bulk-modulus dilution across all SSE1 presets:** `stiff_scale` placed solid `g_mat_raw` in the denominator even when `melt_f = 1.0`, cutting `k_num` by `3.25×` for `H2O`, `1.82×` for `Hg`, and `1.64×` for molten `Fe`. Fixed with phase-active `g_cfl = g_mat_raw * max(intact_tens, rubble_cfl)` and CFL-certified Tait EOS `(B = k_num * 0.20, gamma = 3.0)`.
     3. **5 MPa phantom explosions from L1/L2 room-air parcels & 373.15 K boiling + 1,667× Newton's 2nd Law violation (`water-cycle`, `sodium-water`):** `sse1Gate2ReactionGpu.js` Pass R1 divided `L1`/`L2` room-air parcel mass (`vol0` up to `3.375 m³`) and `8 kg` boiling parcels by fine `L0` `cell_vol = 0.008 m³`, manufacturing `5 MPa` explosions on Step 1; Pass R3 divided `grad_p` by `rho_gas = 0.6 kg/m³` on `8 kg` parcels. Fixed with Amagat gas control volumes, Clausius–Clapeyron `P_sat(T)` saturation cap, CIPM-2007 dry-air molar mass in `sse1Gate12Bridge.js`, and exact Newton's 2nd Law `rho_inertia = max(rho_parcel, mass / max(dx^3, vol0))`.
     4. **Sub-boiling ambient humidity jump to 373 K & giant 44 cm ceiling ice diamonds / wall blobs (`water-cycle`, `sodium-water`):** `eshkol_mpm_emitter.c` G2P and `sse1Gate2ReactionGpu.js` wall thermal exchange evaluated `293.15 K` `50% RH` ambient humidity vapor against `1 atm` pure-steam `T_boil = 373.15 K`, and `studio_unpack_thermo` preserved the `0.22 m` gas radius on condensed `29 g` droplets. Fixed with Clausius–Clapeyron Dalton partial-pressure dewpoint `p_v_dew` and physical condensed droplet radius conservation `min(r_base, r_phys * 1.15)`.
     5. **Rigid–fluid double-stepping (`cherenkov-pool`):** `studioSse1Adapter.js` defaulted `solidCouplingChunkSubsteps` to `2`, double-stepping Co-60 contact against frozen water. Fixed default to strict `1:1` lockstep coupling inside the same single `GPUCommandEncoder` & `queue.submit()`.
2. **Pivot Caught During Post-Fix Capture:**
   - First `water-realtime` capture timed out on boot because `ulgMechanicsWorkerScheduleValidationAndQuarantine.js:1566` strictly requires `fusedResidentSequence.internalPositionSubstepCount === stepCount`. Restored `internalPositionSubstepCount: stepCount` and exposed internal acoustic substeps via additive `acousticSubstepsPerStep`.
   - Re-recorded and visually inspected all 6 post-fix Vulkan videos (`0/0/0` errors): `water-realtime` (`3,009` steps, `24.07 s` sim time at `2.67× RT`, full-depth waves & central Worthington jet), `water-cycle` (crystal-clear slump, zero ceiling ice diamonds), `sodium-water` (clean incandescent contact ignition & coherent pool, zero wall/ceiling blobs), `cherenkov-pool` (deep Co-60 plunge & splash crater with Cherenkov glow), `mercury-water-drop`, and `iron-ice-quench`.
3. **Boundary Cell Lookup Defect Caught During Native Vulkan Regression Verification:**
   - Writing Section 7c's chilled-ceiling condensation test exposed a subtle repo-wide `SSE1`/`SST1` bug: `createSchroederSpatialDirectoryBuilderGpu` (`src/runtime/sph/schroederSpatialDirectoryGpu.js:1121`) computed `tileMin = Math.floor((minM - chartOrigin) / dx)` without a sub-ULP tolerance. When `createSchroederScaleChartDescriptor`'s double-float split `(originHi + originLo)` exceeded `minM` by 1 float64 ULP (`-2.7755e-17` for `minM = -0.13`), `Math.floor` underflowed to `-1`, shifting `SST1` LUT keys by `-1` and silently dropping particles in the top/far boundary cell (`ny - 3`).
   - Fixed `tileMin` with `+ 1e-9` sub-ULP guard and upgraded `sse1_gate2_particle_apply` (`ulg-core/operators/sse1Gate2ReactionGpu.js`) to read `ss_dir`'s canonical `entity_to_cell` reverse map (`e2c_base`) first with fallback clamped to `ss_dir`'s own `aux` `chart_origin`/`tmin`/`tdims`.
4. **First-Principles Steam Boiling, Volumetric Expansion & Canonical Lorenz–Mie White Cloud Rendering (User Follow-Up):**
   - **Prompt:** User reported weird/missing steam expansion and shared a live screenshot of `Molten iron on ice · Eshkol SSE1 · t=1.490s · 2979 steps` showing splashed single-voxel octahedral ice diamonds with zero visible white steam.
   - **Root causes diagnosed on live Vulkan:**
     1. Pure dry `H2O` gas (`opticalStateId = 0`) is physically optically thin (`visible: false`); visible white steam in Studio comes strictly from ULG's canonical Lorenz–Mie `dispersedMediumOptics` (`sph_vapor_suspended_condensate_fraction`), which `studioSse1Adapter.js` had been deleting on every step since `db600677`.
     2. Stagnant molecular water thermal diffusivity (`alpha = 1e-4`) only reached `fGas = 0.05` at `t = 1.49 s` in `iron-ice-quench`, producing **0 boiling steam particles**; the floating white octahedra were `154` splashed solid ice chunks (`r = 1.4 mm = 0.36` cells).
     3. Boiled gas particles lacked smooth `(vol0, J)` volumetric expansion and headspace Archimedes buoyancy without `air3`, zero-count `gas`/`vapor` surfaces collapsed to `16^3` grids and `0.15` scale, and the suspended mist kernel used an axis-aligned octahedral tent without container-wall clipping.
   - **First-principles fixes implemented (100% general across `Z=1..118` & compounds):**
     - `ulg-core/compiler/eshkol_mpm_emitter.c` (rebuilt cleanly into `mpm_sse1_f32.wgsl`, `mpm_sse1_sf64.wgsl`, `ulg_mpm_emitter.{mjs,wasm}`): added ideal-gas isentropic bulk modulus `gamma_g * p_ref_g`, unconditional gas CFL density, non-tensile gas EOS + isotropic expansion drive, headspace Archimedes buoyancy without `air3`, smooth `(vol0, J)` expansion (`exp(18 * dt)`) and condensation contraction, and exact First-Law conservative Smagorinsky sub-grid convective eddy thermal diffusivity (`0.212 * s_mag_th * dt * fluid_mob`, bit-exact identical in P2G & G2P from start-of-step `C`, `0` when stagnant) — raising `iron-ice-quench` at `t = 1.49 s` from `0 -> 756` boiling steam particles while quenching molten iron from `1850 K` to `798–1571 K`.
     - `ulg-core/operators/studioSse1Adapter.js`: dogfooded ULG's canonical `createSphDispersedMediumOpticsProducerWebGpuEncoderStage` + `adoptSphGpuParticleDispersedMediumOpticsSidecar` (Step 0, same single submit) and zero-cost `transferTopologyStableSphDispersedMediumOpticsOwnership` (Steps `1..N`), preserved volumetric expansion ratio `j_exp_mech` (`1 -> 64`) anchored to immutable `v0_init_mech`, and guarded sub-boiling unexpanded ambient humidity (`is_sub_boil_unexp`) against transient incompressible splash-wake `f0_j.w` fog.
     - `src/visualization/sphPhaseSceneContracts.js`: admitted `gasWithoutHostRadiusEligible` for zero-count gas/vapor surfaces and alias-safe resolution for `phase === 'gas' || phase === 'vapor'` at `count === 0`.
     - `ulg-gpu-abi/src/sphRenderWgsl.js`, `src/runtime/sph/sphRenderFieldSpatialGridGpu.js`, `src/runtime/sph/sphRenderFieldSourceLocalGpu.js`, `tests/helpers/sphCpuTestMirrors.js`: wired `row3.z^(1/3)` gas expansion (capped below `4,913` splat cells/source) and upgraded suspended Lorenz–Mie mist to a 3D $SO(3)$-invariant Wendland $C^2$ spherical cloud kernel (`2.0889086 / s^3`) confined strictly inside container walls (`in_container`).
   - **Live Vulkan Video Verification (`steam-videos-after6/`, `0/0/0` errors across all 3):**
     - `iron-ice-quench.mp4` (`t = 0.001 -> 0.688 s`, `1,375` steps): molten iron melts ice cleanly, then at `t = 0.313 s` a dense billowing white steam cloud erupts off the molten iron with warm core illumination, expands smoothly to fill the upper box, and stays confined cleanly inside the glass container walls.
     - `sodium-water.mp4` (`t = 0.015 -> 0.453 s`, `512` steps): crystal-clear room air at `t = 0` and during splash, exothermic orange ignition on contact, and clean round white steam puffs rising exclusively from the hot reaction zone.
     - `water-cycle.mp4` (`t = 0.016 -> 0.542 s`, `593` steps): 100% crystal-clear refractive water slumping and waving across the floor with zero false splash fog, zero ceiling ice diamonds, and zero wall blobs.
5. **Verification & ICC Governance:**
   - Regenerated `mpm_sse1_f32.wgsl`, `mpm_sse1_sf64.wgsl`, and `ulg_mpm_emitter.{mjs,wasm}` from `iron_ice_quench.esk` (`12/12` C tests + `9/9` browser VM bridge tests PASS).
   - Added 12 executable incident invariants to `.icc/architecture-model.yaml`, clean-HEAD completion oracle `ulg-sse1-first-principles-liquid-mechanics` to `.icc/completion-oracles.yaml`, unit coverage in `tests/sphPhaseRenderer.test.mjs`, and 5 native Vulkan regression proofs (Sections 7a–7e) in `tests/sse1FirstPrinciplesLawEnvelopes.native.test.mjs`.

## 2026-12-19 — First-Principles Volumetric Steam Self-Shadowing & Smooth Liquid SDF Reconstruction (Zero Gnocchi)

### Prompt

User asked why water turns into lumpy "gnocchi" in sparse demos and why steam looked artificially opaque compared to realistic translucent clouds, then approved fixing both from first principles.

### Root Causes Diagnosed

1. **Artificially opaque flat-white steam (`tau = 840–46,000` per particle):**
   - `f186abe6` tightened mist `support_cells` (`6.0 -> 4.2`) with a sharper Wendland peak (`2.0889 / s^3`, `6.1×` center boost) on top of a `0.45 um` Mie resonance peak (`Q_sca = 3.8`) applied to 100% uncapped condensed particle mass (`LWC ~ 2,300 g/m^3` vs real clouds `1–15 g/m^3`).
   - `sphParticipatingMediumGpu.js` lacked directional light-ray Beer–Lambert self-shadowing and clipped unbounded phase to flat `#FFFFFF` discs.
2. **"Gnocchi" fluted/lumpy water & faceted molten iron:**
   - Raw $1/r^2$ metaball density hits `~2e5` at particle centers vs `isolation = 80`, slamming `three-webgpu-marching-cubes` linear edge interpolation (`t -> 0.99`) onto outer voxel corners and swamping finite-difference normals into radial single-particle spikes.

### First-Principles Fixes Implemented

- **Volumetric cloud droplet optics & 3D directional self-shadowing (`ulg-gpu-abi/src/sphRenderWgsl.js`, `src/runtime/sph/sphRenderFieldSpatialGridGpu.js`, `src/runtime/sph/sphParticipatingMediumGpu.js`):**
  - Replaced tight Wendland + `0.45 um` spike with soft $C^2$ Poly6 `(1 - r^2)^3 * 1.5666815 / s^3` (`support_cells <= 6.0`), smooth `1.5`-cell container `wall_fade`, realistic `r_32 = 6.5 um` (`Q_sca = 2.0`, `g = 0.84`) cloud droplets, and Kessler autoconversion/sedimentation LWC saturation (`0.012 * (rho/1000)` kg/m³ inside `V_cloud`).
  - Added 6-step hardware-trilinear Beer–Lambert directional shadow rays (`shadow_ray_optical_depth`), Wrenninge dual-octave multiple scattering scaled by `albedo^3` (`albedo_ms`, keeping pure-scattering white steam luminous on shadowed undersides while dark absorbing smoke stays dark), interleaved gradient noise ray jitter, and highlight compression (`DEFAULT_STEP_COUNT = 56`, strictly material-agnostic).
- **Canonical GPU smooth liquid SDF reconstruction (`src/runtime/sph/sphLiquidSurfaceSmoothGpu.js`, wired into `workerOwnedIsosurfacePresenter.js` and `sphSceneResidentRenderRowAndStateRunner.js`):**
  - For every ordinary liquid surface (`phaseId === 2, opticalStateId === 0`, 100% material-agnostic), analytically inverts $1/r^2$ into a linear bounded signed distance field $\psi \in [0, 2\,\text{iso}]$ (`psi(iso) = iso`, antisymmetric across flat pools), then runs SO(3)-isotropic Euclidean morphological closing (dilate → 5-tap separable Gaussian → dual erode → 3-tap polish) with neighbor temperature preservation for incandescent molten metals.
- **Verification (`realism-videos-v2/`, `realism-videos-v3/`):**
  - Visually verified all `6/6` presets on live headless Vulkan `.mp4` (`iron-ice-quench`, `sodium-water`, `water-cycle`, `water-realtime`, `mercury-water-drop`, `cherenkov-pool`, `0/0/0` errors): luminous wispy translucent 3D-shaded white steam plumes and mirror-smooth continuous water/molten-iron surfaces with zero gnocchi.
  - Added `tests/sphLiquidSurfaceSmoothGpu.test.mjs` (unit + native Vulkan SDF/closing/translation/SO(3)/temp proof), strengthened `tests/sphParticipatingMediumGpu.test.mjs` & `tests/sphRenderFieldSpatialGridGpu.test.mjs`, and added 3 incident invariants + upgraded 2 mist invariants in `.icc/architecture-model.yaml`.

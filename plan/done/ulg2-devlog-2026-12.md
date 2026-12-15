# ULG 2.0 (`ulg2`) Branch Development Log — December 2026

Authoritative branch-level chronological dev log for the official `ulg2` GitHub Pages deployment branch (`2026-12-09` through `2026-12-15`). Summarized in [`plan/STATUS.md`](../STATUS.md) and indexed in [`plan/ARCHIVE-INDEX.md`](../ARCHIVE-INDEX.md).

---

## 2026-12-15 — `feat/dynamic-voxel-zone-and-unclamped-criticality-blast` (merged `4ac84470`, Pages `0e61ef96`)

### Problem Diagnosed
- Prompt criticality excursion in `u235-critical-drop` (~135 kg HEU U-235 assembly) released `125.5 MJ` (`7.5 GW` peak) in 2-group neutronics, yet 6 stacked GPU shader clamps (`1.2e8 W/voxel`, `0.045` air coupling, `3,500 K / 80 MPa` dry-air EOS cap, `4,000 K` FVM cap, `180 m/s` subsonic velocity cap, and `2.5 / 3.2 kN` FSI face caps) destroyed ~95% of blast energy (`peakP = 4.50 bar`, `peakT = 1,763 K`), leaving 10 of 18 surrounding props standing upright (`0.0°–0.1°` tilt).
- The 3D Eulerian voxel domain (`fluid`, `neutron`, `em`) was static after session creation, clipping outward shockwaves and prompt radiation at fixed walls (`3.5 × 2.5 m`) and preventing distant structures from feeling the blast.
- Users could not slow simulation `dt` to inspect millisecond-scale prompt criticality, shockwave fronts, or combustion strokes.

### First-Principles Implementation
- **Dynamic Conservative GPU Voxel Zone ([`spatialWorldGpu.js`](../../src/runtime/unified/spatialWorldGpu.js), [`solidWorldRasterizerGpu.js`](../../src/runtime/unified/operators/solidWorldRasterizerGpu.js), [`workshopAssemblyCompiler.js`](../../src/runtime/unified/workshopAssemblyCompiler.js), [`workshopMultiphysicsGpu.js`](../../src/runtime/unified/workshopMultiphysicsGpu.js)):**
  - Converted `world.grid` `dx`/`dy`/`dz`/`cellVolumeM3` and `scaleChart` into live getters; added three single-entry WGSL 3D box-overlap conservative remappers (`remap_fluid_domain`, `remap_neutron_domain`, `remap_em_domain`, `@workgroup_size(4,4,4)`) and `world.adaptGridDomain(...)`.
  - Updated `solidWorldRasterizerGpu.js` to re-upload spacing uniforms on `dx/dy/dz` resize; updated `workshopAssemblyCompiler.js` to focus the `t=0` voxel zone around energetic field-source cores (`3.5×2.5 m` crisp neutronics) while exporting full `assemblyBoundsMinM..MaxM` and expanding `SSE1` triangle-mesh PPF broadphase with generous blast margin.
  - Added live outer-2-shell pressure/radiation/debris expansion (`3.5 m → 14.0 m`, strictly post-disassembly `k_eff < 0.95` so prompt yield stays `dt`-independent) and conservative Galilean recentering for unanchored vehicles.
- **Unclamped Open-Air Criticality Blast & Passive Sub-Voxel FSI ([`unifiedEshkolClosures.js`](../../src/runtime/unified/unifiedEshkolClosures.js), [`materialClosureBank.js`](../../src/runtime/unified/materialClosureBank.js), [`multigroupNeutronicsGpu.js`](../../src/runtime/unified/operators/multigroupNeutronicsGpu.js), [`compressibleMultiphaseFvmGpu.js`](../../src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js)):**
  - Raised dry/dilute-air (`rho_h2o < 1.0 kg/m³`) EOS ceilings to `50,000 K / 250 MPa` (preserving `3,500 K / 80 MPa` for dense H₂O steam and `4,000 K` dissociation ceiling for hydrocarbon combustion `eos_mode != 0`).
  - Added Bethe–Tait melt/vapor disassembly threshold (`T_est > 1,250 K`) and fast-spectrum metallic prompt kinetics (`rate_p = 400,000 s⁻¹` as `fast_frac → 1`) so both `16.7 ms` real-time and `0.2–2 ms` slow-motion resolve full prompt excursions without cold-solid premature ejection.
  - Added sub-voxel projected cross-sectional area (`min(area_f, π R²)`) and backward-Euler implicit-drag stabilization on acoustic FSI damping (`1 / (1 + z_ac * area_eff * frame_dt / m)`), eliminating explicit coarse-voxel energy runaway while scoping high-impulse (`500 kN`) FSI + supersonic Rusanov CFL unlock strictly to unconfined open-air shockwaves (`cav_id < 0.5 && eos_mode == 0`).
  - Added 6 outer-ring targets (`r = 1.75–1.85 m`, starting outside the `t=0` core voxel box) to `u235-critical-drop` (28 parts total).
- **Adjustable `dt` Control & Adaptive Telemetry ([`workshopUrlState.js`](../../src/runtime/unified/workshopUrlState.js), [`workshop.html`](../../workshop.html), [`ulgWorkshopDemo.js`](../../src/demos/ulgWorkshopDemo.js)):**
  - Added log-scale `Time Step (dt)` slider (`0.1 ms .. 25 ms`) + preset buttons (`0.2ms`, `1ms`, `5ms`, `1×`), `?dt=` URL round-trip, `getSimDt()`/`setSimDt()`, HUD slow-mo indicator, and every-frame adaptive telemetry readback during neutronics/blast transients.

### Verification Evidence (Live Hardware Vulkan + Host)
- 4-frame live WebGPU visual inspection (`t=0`, `f=17` Cherenkov onset, `f=25` expanding radiative flash + tumbling inner/outer targets, `f=95` flat aftermath + molten MPM pools + rising thermal plume).
- `tests/workshopCriticalMassExcursion.native.test.mjs`: **PASS** (`38.9 s`, `0` GPU/page errors) — `24/24` props knocked over (`6/6` outer-ring targets knocked flat), `216.1 GW`, `605.5 bar`, `38,649 K`, `578.9 m/s`, `4` dynamic expansions (`3.5 → 14.0 m`), all subcritical controls cold with `0` expansions, `?dt=1ms`/`0.2ms` stepping exact, mobile pinch-zoom clean.
- `tests/workshopEmergentPhysics.native.test.mjs`: **PASS** (`4m 33s`, `0` errors) — all `8/8` machines (`gear` `+6.33/-6.32`, `cart` `+0.548 m`, `fission-reactor` `+10.43` revs, `tokamak` `686 kW`, `steam` `4.52` revs, `ic2` `2.31` revs, `ic4` `3.66/-1.85` revs, `diesel` `7.48` revs with locked conrod `[-0.08, 0.59, 0]`), `68/68` narrowphase proofs, Eshkol `0.83%`, live DOM/theme/mobile.
- `tests/workshopContinuumAndChemistry.native.test.mjs`, `tests/unifiedSixFacilities.native.test.mjs`, `tests/unifiedEshkolClosures.native.test.mjs`: **5/5 PASS** (`3m 23s`, incl. `10.0 s / 600` steps across 5 machines with `nanEvents: 0`).
- Full host `npm test`: **6,329 pass / 0 fail** (`270` opt-in skips); `npm run build` + `npm run build:pages` PASS (`353` files, `0` AI/WASM bloat, `XID_OOM=0`).

---

## 2026-12-15 — Direct Preset Links, `?sim=true`, Unified Orbit & Mobile Pinch-Zoom Blackout Fix (`db600677`..`4e14350a`)

- Added `?preset=<id|alias|#>`, `?sim=true` immediate simulation autostart, `48 m` extended zoom-out, and expanded 22-part `u235-critical-drop` arena (`db600677`).
- Migrated Dynamics, Locomotive, Nuclear Infrastructure, and Sodium-Water Lab onto unified `targetOrbitControls` matching Studio/Workshop orbit & mobile 2-finger pinch-zoom (`4605623d`, `4da1cd9d`).
- Fixed mobile Studio `sodium-water` `t=0.004s` SSE1 continuation stall (`70959972`) and reproduced/fixed Workshop mobile touch+pinch `NaN` camera blackout & `lostpointercapture` yaw spin via real Chrome CDP multi-touch (`8ed9d2bf`, `4e14350a`).

---

## 2026-12-13–14 — `feat/path-a-sse1-gate12-convergence`, Wave A Law Envelopes, 3D Critical Mass & BWR Causality (`afe0cc2c`..`c58042d5`)

- Converged Eshkol SSE1 MLS-MPM onto ULG Gate 1–2 materials, Polytope Atlas, Gate 2 reactions, temperature-dependent viscosity/phase transitions (fixing `iron-ice-quench` temperature responsiveness), and all 7 Studio presets with default-ON toggle (`afe0cc2c`, `ef4c1f32`, `5ca63324`, `de6f673f`).
- Implemented Wave A first-principles SSE1 law envelopes, MoonLab bridge updates, Workshop `4×4×4` sub-voxel quadrature + Wigner–Bell chord homogenization for 3D critical mass (`u235-critical-drop` + subcritical/U-238/Be-reflector proofs), and physical BWR turbine orientation & casing-removal depressurization causality (`d2e68a97`, `dd12c80f`, `c58042d5`).

---

## 2026-12-12–13 — Workshop Wings3D Parity, WebXR+WebGPU & 10-Round VR UX Overhaul, Astro Multiplayer & Workshop Bridge (`3b3844b0`..`998ec043`)

- Built winged-edge Wings3D body/face/edge/vertex CAD sculpting (`workshopWingsMeshEngine.js`, `ulgWorkshopWingsController.js`), PeerCompute multiplayer for ULG Universes, and live Workshop↔Universes machine creation & deployment bridge (`3b3844b0`).
- Fixed Meta Quest stereo texture-array & 6-DOF WebXR tracking (`51f43603`), overhauled WebXR with rig-anchored 3D spatial control tablets, head-relative locomotion, comfort snap-turn, and 6-DOF grab/rotate (`e78f4067`, `30e2f35e`, `3296df04`), and implemented Tactile Wings3D-in-VR sculpting across 10 recorded UX rounds (`839b1855`).

---

## 2026-12-09–11 — ULG 2.0 Phases 0–10 Cutover on `ulg2`, Gate 1 Isotopes & Pass 1 Live-Video Audit (`d4420856`..`0f8a2a56`)

- Cut GitHub Pages over to official `ulg2` branch and merged ULG 2.0 Phases 0–10 (`feat/ulg2-proof-slice-mpm`): 5-backend Eshkol GPU emitters, `libulg_core` ABI v2.2 native C11/CUDA/Vulkan/Metal multiphysics + 5/5 exact reverse-mode adjoints, live `.esk` Law Lab in Quantum Chip Lab/Workshop/Studio, Eshkol/MoonLab `v1.4.0` WASM, 5-backend reacting sodium-water lab, monolith burn-down rounds 1–3, and Linux/NVIDIA fastbox portability.
- Added Gate 1 `(Z, A)` isotope selection in Workshop and fixed sodium-water B-spline CFL collapse (`1864516d`), resolved all 43 Pass 1 live-video first-principles defects across all 10 demos (`43987003`), and resolved iron-ice steam condensation, Studio `P2-001` 95% cold-boot stalls, and Toychest PPF FPS regression (`19efec73`, `fbe1dcd9`).

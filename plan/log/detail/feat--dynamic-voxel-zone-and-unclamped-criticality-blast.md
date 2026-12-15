# Detailed development log: `feat/dynamic-voxel-zone-and-unclamped-criticality-blast`

- **Branch:** `feat/dynamic-voxel-zone-and-unclamped-criticality-blast` (branched off `ulg2` `4e14350a`, merged `4ac84470`, Pages `0e61ef96`)
- **Started:** 2026-12-15

## 2026-12-15 — Unclamped criticality blast energy & dynamic GPU voxel zone

### Prompt

1. "are you sure the amount of energy being released is correct in the criticality demo? some of the objects right next to it aren't even getting knocked over."
2. "I also suspect the voxel zone for radiation and whatnot should be dynamic"

### Response and strategy

- **Baseline Vulkan measurement on `4e14350a` (`u235-critical-drop`, ~135 kg HEU U-235):**
  - 2-group neutronics released `125.54 MJ` (`7.50 GW` peak across 2 frames at `k_eff = 1.0592`), yet peak air pressure only hit `4.50 bar` and peak fluid temperature only hit `1,763 K`. Ten of 18 surrounding props ended upright (`0.0°–0.1°` tilt), including `Al Witness Block (+X)` just `34 cm` from the core.
  - Root cause traced to 6 stacked clamps: `1.2e8 W/voxel` core heat cap & `0.045` air coupling (`multigroupNeutronicsGpu.js`), `3,500 K / 80 MPa` dry-air EOS cap (`unifiedEshkolClosures.js`, `materialClosureBank.js`), `4,000 K` FVM EOS cap, `180 m/s` subsonic velocity clamp, and `2.5 / 3.2 kN` per-face FSI clamps (`compressibleMultiphaseFvmGpu.js`).
  - Furthermore, the Eulerian grid (`fluid`, `neutron`, `em`) was fixed at session init (`3.5 × 2.5 × 2.5 m`), clipping outgoing shockwaves and radiation flux before they could reach distant targets.
- **First-principles implementation:**
  - `src/runtime/unified/spatialWorldGpu.js`: Made `dx`/`dy`/`dz`/`cellVolumeM3`/`scaleChart` live mutable getters; added 3 single-entry WGSL 3D box-overlap conservative remappers (`REMAP_FLUID_DOMAIN_WGSL`, `REMAP_NEUTRON_DOMAIN_WGSL`, `REMAP_EM_DOMAIN_WGSL`, `@workgroup_size(4,4,4)`) and `world.adaptGridDomain(...)` (split into 3 modules to prevent duplicate `@binding` conflicts across entry points).
  - `src/runtime/unified/operators/solidWorldRasterizerGpu.js`: Track `dx`/`dy`/`dz` changes alongside `domainMinM` in `prepareStep` so voxel rasterization follows dynamic grid expansion.
  - `src/runtime/unified/workshopAssemblyCompiler.js`: Keep `t=0` voxel domain tightly fitted around energetic field sources (`3.5×2.5 m` crisp neutronics) while exporting full `assemblyBoundsMinM`/`MaxM`; added 6 outer-ring targets (`r = 1.75–1.85 m`, starting completely outside the `t=0` voxel box) to `u235-critical-drop` (28 parts total).
  - `src/runtime/unified/workshopMultiphysicsGpu.js`: Extended `reduce_workshop_metrics` into existing `metrics[5u]` for outer-2-shell `bnd_max_p`/`bnd_max_phi` and live peak wave/wind speeds; expanded `SSE1` `meshSubDirectory` broadphase around full `assemblyBounds ± 6 m`; wired dynamic domain expansion + conservative Galilean recentering.
  - `src/runtime/unified/unifiedEshkolClosures.js` & `materialClosureBank.js`: Lifted dry/dilute-air (`rho_h2o < 1.0 kg/m³`) plasma EOS ceilings to `50,000 K / 250 MPa` while leaving dense H₂O/steam (`>= 1.0 kg/m³`) untouched at `3,500 K / 80 MPa`.
  - `src/runtime/unified/operators/multigroupNeutronicsGpu.js` & `compressibleMultiphaseFvmGpu.js`: Lifted core heat cap, added supercritical vapor-fireball air coupling, adaptive supersonic Rusanov CFL, and unclamped open-air blast FSI.

### Attempts, failures, and pivots

1. **Typo in `workshopMultiphysicsGpu.js:2042` (`dt` vs `safeDtFrame`):** Caught on first probe (`ReferenceError`); fixed immediately to `safeDtFrame`.
2. **Playwright bundled Chromium device lost:** Bundled Chromium with `--use-vulkan=native` lost device on frame 1; switched probe to hardware `/usr/bin/google-chrome` with `--use-angle=vulkan --enable-features=Vulkan,UseSkiaRenderer` matching repo native tests.
3. **Attempt 1 Vulkan probe caught 4 real physical bugs:**
   - *Explicit coarse-voxel acoustic-drag instability:* After 5 expansions (`spanX = 23.18 m`, `dx = 0.97 m`), tiny `0.45 kg` blocks occupied `0.50 m²` voxel faces (`rho * c * 2A * dt / m = 15.6 >> 2`), causing Forward-Euler acoustic impedance damping to oscillate wildly (`keKJ` climbed `8 → 103.9 kJ`, `wind` spiked to `310 m/s` at `1.1 bar`). **Pivot:** Added sub-voxel projected area `area_eff = min(area_f, π R²)`, fluid-side occupancy scaling `phi_occ = clamp(area_eff / area_f, 0.02, 1.0)`, and exact backward-Euler implicit-drag stabilization `1 / (1 + z_ac * area_eff * frame_dt / m)`. Capped expansion at `14×9×14 m` (`dx <= 0.58 m`) driven by live `fc.prim.x` (not lagged `fc.aux.z`).
   - *Melted-body stale telemetry:* `predict_bodies_se3` returned early for melted bodies (`b.thermo.y < 0.05`) without zeroing `b.diag`, leaving `fsiKN = 3,400 kN` stuck forever. **Fix:** Zero `b.diag = vec4(0.0)` on melted bodies.
   - *F32 `1e-7` ULP dry-air cliff:* `rho - rho_nc` rounded to `~1.4e-7..1e-3 kg/m³` during HLLC shock compression, dropping dry air out of the `rho_h2o <= 1e-7` branch back into `3,500 K`. **Fix:** Applied `50,000 K / 250 MPa` ceiling across superheated dilute gas `rho_h2o < 1.0 kg/m³`.
4. **Attempt 2 Vulkan probe caught premature cold-solid disassembly:** At `4 MW` (`ΔT ~ 3 K`), `q_fiss > 1e7` fired `44 kN` recoil and kicked the cold solid U-235 sphere out of the bore (`0.06 MJ` fizzle). **Pivot:** Replaced raw `q_fiss` trigger with Bethe–Tait melt/vapor disassembly (`T_est = vc.vel_t.w + 0.85 * q_fiss * dt / 2.2e6 > 1,250 K`). Attempt 3 hit `3.23 GJ`, `58.3 bar`, `9,103 K`, `4` expansions (`3.5 → 14.0 m`), monotonic energy decay (`52.2 → 2.8 kJ`), and `24/24` props knocked flat.

## 2026-12-15 — Adjustable simulation time step (`dt`)

### Prompt

"we should also be able to adjust the dt I think."

### Response and strategy

- Wired adjustable `dt` (`0.1 ms .. 25 ms`, `0.006× .. 1.5×`, default `16.67 ms`) end-to-end:
  - `src/runtime/unified/workshopUrlState.js`: Added `clampWorkshopSimDtS`, `parseWorkshopSimDtParam` (`?dt=0.5ms`, `?dt=2`, `?dt=0.001`), `formatWorkshopSimDtLabel`, and `?dt=` URL round-trip (omitting `?dt` at default `1/60 s`).
  - `workshop.html` & `src/demos/ulgWorkshopDemo.js`: Added log-scale `#rng-sim-dt` slider, `#val-sim-dt` badge, `#dt-presets` (`0.2ms`, `1ms`, `5ms`, `1×`), `getSimDt()`/`setSimDt()` API, HUD slow-mo suffix, and Frame-1 adaptive telemetry readback during neutronics/blast transients.
- **Slow-motion (`dt = 2 ms`) Vulkan checks caught 2 `dt`-dependence bugs:**
  1. Expanding the voxel grid while `k_eff > 1.0` was still actively supercritical coarsened core voxels mid-burst (`1.2 GW` choke-off). **Fix:** Gate dynamic expansion strictly on post-disassembly `k_eff < 0.95`.
  2. Fast-spectrum `rate_p = 28,000 s⁻¹` (`l_p ≈ 35 µs`) was too slow for a falling sphere to finish exponentiation at `dt = 2 ms`. **Fix:** Raised fast-spectrum metallic prompt rate to `400,000 s⁻¹` as `fast_frac → 1` (thermal reactors untouched at `2,400 s⁻¹`). Verified `dt = 2 ms` reached `140.3 bar`, `20,548 K`, `250 m/s`, and `3` automatic expansions (`3.5 → 11.0 m`).

## 2026-12-15 — Full 8-machine & 6-facility regression sweep, fixes, `vibe-plan` logging & authorized deploy

### Prompt

1. "go ahead and deploy whenever you're done with these tasks"
2. "have you been updating the dev logs and whatnot in the plan folder?"
3. "hoss no. you also need to be updating the actual branch level dev logs"
4. "you might need to review the projects/vibe-plan structure we're supposed to be using that here."

### Response and strategy

- **Full regression suite caught 3 subtle cross-machine interactions and fixed all 3 from first principles:**
  1. *Combustion engine substep slowdown:* Feeding hot subsonic `c_sound` (`~1,000 m/s`) into `vCap` pushed engines to `512` FVM substeps/frame. **Fix:** Scope supersonic CFL unlock strictly to supersonic/plasma states (`T > 3,600 K`, `|u| > 140 m/s`, or `stepFissW > 10 MW`) with separate `liveMaxWaveSpeedMs`/`liveMaxWindSpeedMs`.
  2. *`four-stroke-engine` crankpin jam (`1.06` vs `>= 2.5` revs) & `diesel` `16,921 K` spike:* Raising `eval_vf_eos` hydrocarbon combustion cap (`eos_mode != 0`) above real `4,000 K` CO₂/H₂O dissociation spiked `diesel` to `16,921 K`; raising enclosed-cavity FSI cap from `3.2 kN → 500 kN` slammed `119 kN` onto the `ic4` piston. **Fix:** Restore `4,000 K / 35 MPa` on `eos_mode != 0` hydrocarbon branch and scope `500 kN` high-impulse FSI strictly to unconfined open-air shockwaves.
  3. *`diesel` conrod crankcase blowby (`45.4 kN` at `cav_id == 0, eos_mode == 1`):* Diagnosed via exact `[24, 18, 24] / 4`-substep probe; tightened `is_open_blast = (cav_id < 0.5) && (eos_mode == 0u) && (p_c > 3.0e5 || t_c > 1200.0 || length(u_c) > 100.0)`. `diesel` conrod immediately locked at `maxDist = 0.158 m`, `endCon = [-0.08, 0.59, 0]`, `7.48` crank revs.
- **Final Verification (all PASS, `0` GPU/page errors, `XID_OOM=0`, `AI_ATTR=0`, `AI_WASM_COUNT=0`):**
  - 4-frame live WebGPU visual inspection (`t=0`, `f=17` Cherenkov, `f=25` radiative blast wave + tumbling outer targets, `f=95` settled flat aftermath + molten MPM pools + rising thermal plume).
  - `tests/workshopCriticalMassExcursion.native.test.mjs`: PASS (`38.9 s`, `24/24` props & `6/6` far outer targets knocked flat, `605.5 bar`, `38,649 K`, `578.9 m/s`, `4` dynamic expansions `3.5 → 14.0 m`, all subcritical controls `0` expansions, `?dt=1ms`/`0.2ms` exact, mobile pinch-zoom clean).
  - `tests/workshopEmergentPhysics.native.test.mjs`: PASS (`4m 33s`, all `8/8` machines + `68/68` narrowphase + Eshkol `0.83%` + live DOM/mobile).
  - `tests/workshopContinuumAndChemistry.native.test.mjs`, `tests/unifiedSixFacilities.native.test.mjs`, `tests/unifiedEshkolClosures.native.test.mjs`: `5/5` PASS (`3m 23s`, incl. `10.0 s / 600` steps `nanEvents: 0`).
  - Full host `npm test`: `6,329 pass / 0 fail` (`270` opt-in skips); `npm run build` (`3.51 s`) & `npm run build:pages` (`353` files, `status: pass`).
- Adopted `vibe-plan` logging structure (`plan/log/log-summary.md`, `plan/log/detail/_template.md`, `plan/log/detail/ulg2.md`, and this branch log), updated `AGENTS.md` §8 & `plan/ARCHIVE-INDEX.md`, and executed clean-HEAD ICC reindex, gates, receipt, and `origin/ulg2` Pages push.

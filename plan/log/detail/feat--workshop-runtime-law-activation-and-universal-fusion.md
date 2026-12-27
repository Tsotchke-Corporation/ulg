# Detailed development log: `feat/workshop-runtime-law-activation-and-universal-fusion`

- **Branch:** `feat/workshop-runtime-law-activation-and-universal-fusion`
- **Started:** 2026-12-26
- **Publication status:** Local feature branch only — **STRICT PUBLICATION HOLD** (not merged to `ulg2`/`main`, not pushed, `docs/` untouched).

## 2026-12-26 — Eliminate compile-time law lock-outs & fix all physical fusion activation pathways

### Prompt

Remove compile-time law lock-outs in ULG Workshop so all canonical `UnifiedLawGraph` laws are armed (`0` dormant GPU passes) and wake dynamically from live GPU physical state, and fix every physical pathway where thermonuclear fusion fails to activate (pure first principles, zero role tags, zero preset-ID checks, zero material-name branches).

### Response and strategy

1. **Zero compile-time lock-outs & dynamic wake controller (`workshopAssemblyCompiler.js`, `workshopMultiphysicsGpu.js`, `ulgWorkshopDemo.js`, `multigroupNeutronicsGpu.js`, `compressibleMultiphaseFvmGpu.js`, `radiationHydroFusionGpu.js`):**
   - Unconditionally registered `emOp`, `nucOp`, and `fvmOp` (`0` GPU passes while dormant) with `WeakMap` pipeline caching and `setActive(flag)`.
   - Woke `em`, `neutronics`, `fluid`, `plasma`, and lazy `radiation-hydro-icf@1` strictly from live GPU physical state (thermal/Torch/shock/fission/fusion/hypervelocity/live-emitter ICF), preserving hot ionized radiative emitters (`tempK >= 1.0e5 K`) when rigid `intactFrac < 0.05` in `extractIcfEmittersAndEmFromParts`.
   - Fixed 4 leftover `initOriginM` references to `curOriginM` in `radiationHydroFusionGpu.js`.
   - Added HUD dynamic-wake `⚡` badges for `EM/MHD⚡`, `NUC-2G⚡`, `FVM-FSI⚡`, `BOSCH-HALE⚡`, and `ICF-HYDRO⚡`.

2. **General Gate-1 fuel/breeder chemistry & ABI (`unifiedAbi.js`, `workshopMaterialPhysics.js`, `solidWorldRasterizerGpu.js`, `materialClosureBank.js`, `unifiedEshkolClosures.js`):**
   - Expanded `WorkshopMatRow` to 48 floats (`192 B`) and `UnifiedSolidVoxel` to 32 floats (`128 B`) with `fus2`/`fus_ext` `(n_Li6/n_e, n_B11/n_e, n_H1/n_e, macro_sig_Li6_th_m1)` and isotopologue aliases (`LiT`, `Li6T`, `6LiT`, `CD2`, `C2D4`, `D2O`, `T2O`, `HDO`, `DT`, `HD`, `HT`, `BH3`/`B2H6`/`NaBH4`).
   - Kept Eshkol Chebyshev slots `0..7` bit-identical; added certified `BOSCH_HALE_TT: 8`, `BOSCH_HALE_HE3HE3: 9`, `NEVINS_SWAIN_PB11: 10` (`degrees: [16]`, `< 1e-4` relative tolerance, `UNIFIED_ESHKOL_SRAM_CAP = 512`).
   - Lifted `solidWorldRasterizerGpu.js` thermal ceilings (`3.0e9 K`) and preserved melted/vaporized fuel/breeder clouds (`b.thermo.y < 0.05 && b.thermo.w >= 0.5`) using nearest-cloud-center species selection.

3. **Universal GPU fusion coupling & root-cause fixes (`unifiedMhdPlasmaEmGpu.js`, `unifiedMlsMpmContinuumGpu.js`, `workshopMeshPpfGpu.js`, `workshopMultiphysicsGpu.js`):**
   - Extended fuel-code bit packing to bits `21..23` for `p–¹¹B`, lifted thermal/plasma/velocity ceilings (`3.0e5`/`3.5e5 eV`, `3.0e9 K`, `5.0e6 m/s`), coupled `6Li(n,alpha)T` breeding into `prec0.y` & `prec0.w` with `4.783 MeV` recoil heat, added 2-storage-buffer `em_sync_fusion_neutrons` (`b_psi.w -> n_curr.prec0.z`), and preserved compressed `ne_base_e20`.
   - Fixed Test 2 Torch-heated cryogenic fuel ionization: upgraded `mpm_couple_em_mhd` to 5 storage buffers (`em_cells` `read_write` + `vox` `read`) to ionize Gate-1 fuel cells directly from hot MPM particles (`> 3500 K`).
   - Fixed Test 3 radiative standoff & cooling telemetry: passed true detonation origin (`radFireballState.origin`, not buoyant mushroom `cy`) to `emOp.setEmpState`, evaluated radiative flux `f_xray` on the prompt disassembly timescale with `ne_abl <= 4.0e21 m^-3`, and reported `max(p_fus_cell, p_fus_substep)` in `reduce_workshop_metrics` using live substep-averaged `ec.b_psi.w`.
   - Fixed Test 4 hypervelocity impact: deferred premature thermal-melt spawn while `|v| >= 2000 m/s && T < 1.0e5 K` in `mpm_spawn_melted_rigid`, and computed exact first-surface-contact `t_contact` in `ppf_hypervelocity_impact_shock` (updating `prev_bodies` contact position).
   - Fixed Test 5 cold hohlraum wake: welded `Au` hohlraum endcaps in `tests/workshopRuntimeLawAndUniversalFusion.native.test.mjs`, heated `bodyIdx: 1` (`Au`) to X-ray temperature, and verified lazy `radiation-hydro-icf@1` ignition.

### Verification

- **Unit tests:** `npm test` -> `6,370 pass / 0 fail / 281 skipped` (`113.2 s`).
- **Build & hygiene:** `npm run build` (`✓ built in 3.71s`, `ZERO_WASM_AI_BLOAT`, `docs/` untouched, `AI_ATTR_DIFF=0`).
- **9/9 sequential headless Vulkan WebGPU suites PASS** (`XID_OOM=0`, `0` stray headless Chrome):
  - `workshopRuntimeLawAndUniversalFusion.native.test.mjs` (`gpuErrors: []`, `nanCount: 0`):
    - Test 1: `D–T 1.375 GW`, `T–T 147.8 MW`, `³He–³He 10.2 kW`, `⁶LiD 2.55 MW`, `D₂O 1.66 MW`, `p–¹¹B 41.5 kW`; `300 K D–T`, `100 MK H-1`, `100 MK He-4`, `100 MK Fe` all strictly `0 W`.
    - Test 2 (mid-sim Torch wake): `initEm: false -> endEmLive: true`, `31.11 GW`.
    - Test 3 (radiative + `⁶Li(n,α)T` breeding): `⁶LiD 2,886.26 W / 615.06 J` vs `⁷LiD 12.50 W / 2.41 J` (`231×` peak, `255×` energy); `U-238`, `Fe`, `500 m` standoff all strictly `0 W`.
    - Test 4 (hypervelocity shock): `±250 km/s D–T 102.59 W`; `±10 m/s D–T`, `±250 km/s Fe`, `±250 km/s H-1` all strictly `0 W`.
    - Test 5 (cold hohlraum dynamic ICF wake): `initIcf: false`, `coldStillOff: true`, `woke: true`, `23.47×` compression, `15.49 TW`.
    - Test 6 (Strip-All-Labels & `[+7.5, 0, -5.25] m` shift): bit-exact `1,374,565,120 W === 1,374,565,120 W`.
  - `workshopEmergentEmMhdFusion.native.test.mjs`: PASS (`tokColdStart 4.31 MW`, `dtPairPinch 697.9 kW`, `icfPureEmD2 3.56 MW`, all controls `0 W`).
  - `workshopCriticalMassExcursion.native.test.mjs`: PASS.
  - `workshopDeuteriumXrayFusion.native.test.mjs`: PASS (`22.48 GW`, `42.2×` UI bang check).
  - `workshopEmergentPhysics.native.test.mjs`: PASS (`8/8` machines, `68/68` narrowphase, Eshkol `10.56%`).
  - `workshopContinuumAndChemistry.native.test.mjs`: PASS (`3/3`, incl. `10 s / 600 steps` long-horizon).
  - `workshopPeerComputeAndLawGraph.native.test.mjs`: PASS (dynamic EM/MHD wake, 19-family law graph, 2-page PeerCompute GPU pool).
  - `workshopSsEmLinesAndEmbeddedLabs.native.test.mjs`: PASS.
  - `unifiedEshkolClosures.native.test.mjs`: PASS (`FVM 1.043×`, `MHD 0.789×`, `fallbackDebtCount: 0` inside envelope).
- **Real WebGPU Video:** Recorded 26-frame `workshop_runtime_law_wake_fusion.mp4` (`1280×800`, `0` errors) and inspected frames: cold dormant `300 K` (`0 W`) → hot `100 MK` D–T plasma fireball displacing witness blocks (`115.2 bar`, `1.36 → 3.70 GW`, `BOSCH-HALE⚡`) → `u235-critical-drop` dynamic `EM/MHD⚡` wake (`560 bar`, `11,998 K`, `53.78 m/s` debris); zero flickering or box artifacts.
- **Governance:** Added critical invariants `workshop-runtime-dynamic-law-activation-no-compile-lockout` and `workshop-universal-first-principles-fusion-no-caps` in `.icc/architecture-model.yaml`; clean-HEAD ICC gates executed post-commit.

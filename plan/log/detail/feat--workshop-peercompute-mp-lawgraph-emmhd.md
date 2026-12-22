# Branch Log: `feat/workshop-peercompute-mp-lawgraph-emmhd`

- **Date:** 2026-12-22
- **Base commit:** `f7f1abab7672f446a726d72219bfc03e3fd7b252` (`feat/workshop-deuterium-xray-fusion`)
- **Publication hold:** STRICT (local feature-branch commit only; no push, merge to `main`/`ulg2`, or `npm run build:pages`).

## Goals
1. **Dynamic first-principles EM/MHD activation in `u235-critical-drop` and `deuterium-xray-fusion`:**
   - Wake `unifiedMhdPlasmaEmGpu.js` (`VOXEL_EM_COMPTON_PLASMA_WGSL` / `em_couple_plasma_compton_emp`) dynamically on GPU strictly from live prompt-gamma Compton electron recoil currents and thermally ionized fireball air plasma (`T > 4,500 K`), remaining strictly dormant (`0` passes, `0 T`, `0 A/m^2`) when cold, subcritical, or non-fissile (`U-238`).
   - Activate `radiationHydroFusionGpu.js` (`ICF_MHD_WGSL` / `icf_mhd_step`) strictly on ionizing ICF drives (`>= 8,000 K`) with race-free ping-pong 3D Biermann-battery magnetic field evolution ($\partial\mathbf{B}/\partial t = (k_B/e)(\nabla T_e \times \nabla \ln n_e)$), flux compression, Spitzer resistive diffusion, Ampère $\mathbf{J}$, Lorentz $\mathbf{J} \times \mathbf{B}$, and magnetized Larmor alpha trapping (`0 T / 0 A/m^2` on 300 K cold hohlraum control).
2. **Dedicated expandable Full 19-Family Universal Law Graph window (`workshopLawGraphModal.js`):**
   - Display all 19 ULG physical law families simultaneously across 5 tiers (`WORKSHOP_FULL_LAW_TIERS`, `WORKSHOP_FULL_LAW_DAG_EDGES`, `inspectWorkshopFullLawGraph`) with live `ACTIVE`, `WAKE`, `SCENE`, `ARMED`, and `DORMANT` indicators, entity scoping, status filter pills, governing equations, operator IDs, and coupled-law navigation while keeping the 12-node sidebar `inspectWorkshopEntityLawGraph` backward-compatible.
3. **PeerCompute Multiplayer Workbench & Compute Resource Pool (`workshopPeerComputeMultiplayer.js`, `workshopMultiplayerUi.js`):**
   - Dogfood official `src/runtime/peercomputeCore.js` (`NodeKernel`, `ComputeManager`, `StateManager`, `ReservationLedger`, `SpatialTileLeaseBroker`, `GPUHubManager`, `probeCapabilities`, `inferHardwareTier`) + same-origin `BroadcastChannel` + optional WS relay (`?room=&relay=&bench=`).
   - Support shared collaborative main bench (`bench:shared-main`), disjoint non-overlapping personal spatial workbench zones (`bench:peer-<id>`) in shared 3D space with Solo Lock / Open Collab toggle and live 3D zone overlays, plus CAS-sharded pooled GPU/CPU compute execution for Eshkol distillation sweeps and bench simulation steps with automatic fail-closed failover on peer disconnect.

## Key Pitfalls Caught & Resolved
- `StateManager` in `peercomputeCore.js` expects `(networkManager, config)` rather than `(config)`; passed `new StateManager(null, { enablePersistence: false, disableBroadcast: true })`.
- `joinRoom` originally accepted positional `(roomId, opts)` while UI/API passed an object, causing `[object Object]` to display as the room ID during screenshot review; updated `joinRoom` to accept both `(roomId, opts)` and `({ roomId, ... })`.
- `stepOnce(n)` previously read telemetry only on `i === n - 1`, hiding transient criticality EM/MHD wake during multi-step programmatic stepping; aligned `stepOnce` with live `tick()` fast-track readback on dynamic-wake assemblies.
- Added explicit `remote: true/false` fields to `dispatchPooledTask` results and aligned `compton-emp-plasma-mhd` / `spitzer-plasma-mhd` wake reasons across `workshopMultiphysicsGpu.js` and `workshopAssemblyCompiler.js`.
- Verified live 3D WebGPU renders directly via `window.__ulgWorkshop.capturePng()` alongside Playwright modal screenshots across Dark, Paper Light, and mobile `390x844` viewports.

## Verification Summary
- Unit tests (`tests/workshopPeerComputeAndLawGraph.test.mjs` + all 4 sibling Workshop unit suites): `27/27 PASS`.
- Repo-wide WGSL Apple Metal/Safari audit (`tests/webgpuBrowserCompatibilityAudit.test.mjs`): PASS.
- Headless Vulkan + 2-page Playwright E2E (`tests/workshopPeerComputeAndLawGraph.native.test.mjs`): PASS (`26.8 s`, `0` GPU/page errors):
  - `u235-critical-drop` dynamic Compton EMP wake (`154.8-480.1 kA/m^2`, `0.029-0.090 T`, HUD `EM/MHD⚡`, `em-mhd` `WAKE` badge) vs strictly `0` on subcritical `U-235` and `U-238`.
  - `deuterium-xray-fusion` Biermann-battery MHD (`370.61 T`, `1.35 TA/m^2`, `1.42e9 S/m`, bit-exact under Strip-All-Labels) vs strictly `0` on 300 K cold hohlraum control.
  - 19-family Full Law Graph window: all 19 nodes live, Dark + Paper Light + mobile `390x844` zero overflow.
  - 2-page PeerCompute multiplayer: live shared edit convergence, disjoint personal 3D bench zones + rendered 3D zone pads, live pooled WebGPU Eshkol sweep (`3` remote shards on Page B + `2` local shards on Page A), and clean failover on peer departure.
- Regression Vulkan suites (`workshopDeuteriumXrayFusion.native.test.mjs`, `workshopCriticalMassExcursion.native.test.mjs`), full host `npm test`, `npm run build` (`53M dist/`, `0` AI/WASM bloat), and full ICC pre-commit & clean-HEAD `test-execution-oracle` gates verified.

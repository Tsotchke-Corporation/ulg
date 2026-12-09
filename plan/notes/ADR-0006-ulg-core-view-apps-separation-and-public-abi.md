# ADR-0006: ULG-Core, ULG-View, and ULG-Apps Architectural Separation and Versioned Public ABI

- **ID:** `ADR-0006`
- **Status:** `accepted`
- **Date:** `2026-12-09`
- **ICC Registry Record:** `.icc/adrs/ADR-0006-ulg-core-view-apps-separation-and-public-abi.json`

## Context
During ULG 1.0's rapid bottom-up buildout across 40 orders of magnitude, physics solvers, GPU buffer authority managers, Three.js scene adapters, and interactive lab entrypoints accumulated tight cross-layer coupling:
- Static circular import SCCs formed inside `src/runtime/sph/`, `src/runtime/material/`, and `src/runtime/chemistry/`.
- Retired 63-limb exact-rational modules and CPU solver mirrors persisted inside `src/runtime/sph/`, requiring fragile Vite build-time regex stripping (`excludeRetiredProductionRoutes`).
- Monolithic integration files (>2,000–40,000 LOC) mixed law execution, host telemetry, visualization adapters, and app state.

To ship ULG 2.0 as both a browser-native WebGPU platform and a reusable native C11/WASM/Python/MCP physics & world-model engine, core simulation laws must be cleanly decoupled from visualization and interactive applications behind a stable, versioned Public ABI.

## Decision
1. **Strict 3-Layer Unidirectional Dependency Graph (`ulg-apps -> ulg-view -> ulg-core`):**
   - **`ulg-core` (Canonical Physics & World-Model Engine):** Owns Eshkol `.esk` law authoring, multi-target emitters (`WGSL` `f32`/`sf64`, `MSL 3.0`, `CUDA`, `Vulkan GLSL`, `C99`), native `libulg_core` C11 SDK (`ulg_world_abi.h`), WASM artifacts (`ulg_mpm_emitter`, `sbnn_surrogate`, `libirrep_core`), canonical `SSE1`/`SST1`/SoA GPU operators, and Gate 1–2 material/chemistry/polytope derivation. Strictly forbids importing DOM, Three.js, `src/visualization/`, or `src/demos/`.
   - **`ulg-view` (GPU-Resident Visualization & Presentation):** Owns WebGPU PBR/isosurface/volumetric renderers, offscreen presentation workers, ray picking, and camera controllers. Reads committed GPU buffers and immutable state descriptors from `ulg-core`; never mutates physics state or owns solver invariants.
   - **`ulg-apps` (Interactive Labs & External Hosts):** Owns browser apps (`index.html`, `workshop.html`, `elements-lab.html`, `organic-lab.html`, `life-lab.html`, `dynamics.html`, `universes.html`, facility pages), preset compilers, Python DLPack/Gymnasium wrappers, and MCP/JSON-RPC daemons.
2. **Versioned Public ABI Surface:**
   - **Native C11 ABI (`ulg_world_abi.h`):** Versioned struct headers, explicit capability negotiation, O(1) Copy-on-Write fork/restore, symbolic AD adjoint stepping, binary checkpoints, and FIPS 180-4 SHA-256 receipts.
   - **GPU Storage & Uniform ABI (`ulg-gpu-abi/`):** Single source of truth for `SSE1` (`0x53534531`), `UnifiedMatRow`, `PolytopeAtlas`, and SoA particle/field layouts shared across JS, WGSL, MSL, CUDA, and C99.
   - **Browser Service-Asset ABI (`public/service-assets/`):** Staged deterministically via `scripts/stage-service-assets.mjs` across both main checkouts and nested `.worktrees/*`, with explicit `--strict` vs optional sibling staging.
3. **Zero Build-Time Regex Hacks & Zero Static Circular SCCs:**
   - Retired 63-limb modules and inline CPU solver mirrors are removed from production `src/`; `vite.config.mjs` and `vite.pages.config.mjs` carry zero regex-stripping plugins.
   - Static import graph across `src/runtime/` enforces `0` circular SCCs via Tarjan SCC verification in automated Phase 0 tests.

## Consequences
- `ulg-core` can be built, tested, embedded in C/Python/MCP/HPC environments, and deployed to browser WASM/WebGPU without pulling UI or Three.js dependencies.
- Legacy monolith decomposition in Phases 2 and 4A proceeds incrementally behind tracked `.icc/modularity-justifications.json` boundaries without breaking existing browser or host gates.
- Cross-layer contract violations and circular imports fail immediately in CI/host verification (`ulg-core/tests/test_phase0_hygiene_and_newton3.mjs`).

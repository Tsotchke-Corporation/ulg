# ADR-0004: Eshkol v1.4.0 Canonical Physics Core and 3-Tier Browser-Desktop Interoperability

- **ID:** `ADR-0004`
- **Status:** `accepted`
- **Date:** `2026-12-09`
- **ICC Registry Record:** `.icc/adrs/ADR-0004-eshkol-canonical-core-and-3-tier-interop.json`

## Context
ULG previously authored constitutive laws, linear algebra, and shader strings directly in JavaScript across divergent Studio and Unified execution paths. This prevented native HPC/desktop reuse, symbolic automatic differentiation, cross-backend determinism verification, and direct integration with the broader Tsotchke technology stack (Eshkol v1.4.0, MoonLab v1.4.0, TensorCore 0.2.x, libirrep 1.4.0, QGTL, SbNN, PeerCompute, and MoThRA).

## Decision
1. **Single Canonical Authoring Language:** Author physical laws, constitutive relations, phase closures, and solver operators once in Eshkol (`.esk`).
2. **Zero-LLVM Multi-Target GPU Law Compiler:** Compile `.esk` directly via the portable C99/WASM emitter (`eshkol_mpm_emitter.c`, `eshkol_mpm_advanced_emitter.c`, `eshkol_multiphysics_emitter.c`, upstreamed into Eshkol `gpu_law_emitter.c` + `eshkol-gpu-emit` / `eshkol-run --emit-*`) to:
   - WebGPU WGSL (`f32` fast + 53-bit IEEE-754 `sf64` exact + ADR-0003 `SSE1`/`SST1`)
   - Apple Metal MSL 3.0 (`f32` + `sf64`)
   - NVIDIA CUDA `.cu` (`f32` + native hardware `double`)
   - Vulkan 1.3 GLSL/SPIR-V (`f32` + `GL_ARB_gpu_shader_fp64`)
   - C99 (`-ffp-contract=off`) reference & MMS kernel
3. **3-Tier Interoperability Architecture:**
   - **Tier 1 (Browser WebGPU + WASM):** Dynamic `.esk` WASM emitter (`ulg_mpm_emitter.wasm`), MoonLab WASM, TensorCore WASM, SbNN surrogate WASM (`sbnn_surrogate.wasm`), `libirrep` core WASM (`libirrep_core.wasm`), MoThRA portable policy WASM (`mothra_portable_policy.wasm`), and PeerCompute `GPUHubManager` / `SpatialTileLeaseBroker` halo exchange.
   - **Tier 2 (Native Desktop / HPC World-Model SDK):** `libulg_core.dylib` (`ulg_world_abi.h`) with versioned C11 ABI, O(1) Copy-on-Write `ulg_world_fork`/`restore`, symbolic AD `ulg_world_adjoint_step`, binary checkpoint save/load with integrity verification, FIPS 180-4 SHA-256 receipts via TensorCore `tc_buffer_sha256`, live in-loop MoonLab material closures, and conservation-gated SbNN surrogate fallback.
   - **Tier 3 (Agentic, ML, & Hardware Co-Design Interfaces):** Python zero-copy DLPack + batched Gymnasium `UlgWorldEnv`, headless MCP/JSON-RPC 2.0 daemon (`ulgd_mcp.py`), Eshkol native FFI (`ulg_core.esk`), Wannier90/MD disorder export, direct QGTL Berry/Fubini-Study/QFI bridge, open-systems-to-`libirrep` QEC noise channel bridge, and cycle-coupled RTL-thermal co-simulation.

## Consequences
- Zero duplication of constitutive equations between browser WebGPU, Apple Metal, CUDA, Vulkan, and C99/Python/MCP hosts.
- Studio mechanics worker integrates opt-in (`eshkolSse1Engine: true`, strictly default-OFF) via `studioSse1Adapter.js` with zero CPU particle readback and full `validateWorkerTier0FusedExecution` compliance.
- All sibling repository ABI prerequisites live cleanly on isolated local feature worktrees (`feat/ulg2-*`).

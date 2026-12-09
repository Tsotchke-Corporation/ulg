# ADR-0007: Atoms-to-Qubits-to-Silicon Cross-Repository Co-Design Contracts

- **ID:** `ADR-0007`
- **Status:** `accepted`
- **Date:** `2026-12-09`
- **ICC Registry Record:** `.icc/adrs/ADR-0007-atoms-to-qubits-to-silicon-codesign-contracts.json`

## Context
End-to-end physical hardware engineering — from atomic crystal structure and electronic bands through superconducting/spin/topological qubits up to physical silicon RTL thermal-mechanical reliability — normally breaks across siloed tools with ad-hoc unit conversions and phenomenological noise parameters. Within the Tsotchke ecosystem, ULG already operates alongside specialized sibling repositories (`eshkol`, `quantum_simulator`/`moonlab`, `tensorcore`, `libirrep`, `qgtl`, `sbnn`, `peercompute`, `mothra`), creating an opportunity for a single, strictly provenance-tracked, conservation-checked **Atoms-to-Qubits-to-Silicon** co-design pipeline.

## Decision
Standardize four versioned cross-repository co-design contracts anchored in `.icc/architecture-model.yaml` and verified by ULG 2.0 bridges:

1. **Atoms & Electronic Structure -> Symmetry & Quantum Geometry (`ULG <-> libirrep <-> QGTL`):**
   - ULG Gate 1 relativistic Dirac-KS, plane-wave SCF DFT, and WebGPU MD disorder snapshots emit strict SI / Hartree Bloch-state, Wannier90 tight-binding, and lattice-symmetry payloads.
   - `libirrep` consumes lattice/wavefunction payloads to return irreducible representations, `Oh` IBZ k-point folding weights, and topological symmetry indicators.
   - `QGTL` consumes Bloch/Wannier descriptors to compute Berry curvature, Fubini-Study quantum geometric tensor, and quantum Fisher information (QFI) with zero hand-fitted band constants.

2. **Physical Materials & Bath Spectra -> Open Quantum Systems & QEC (`ULG <-> MoonLab / quantum_simulator <-> libirrep`):**
   - ULG continuum/MD phonon density of states, dielectric loss tangents, and DEC-Maxwell stray magnetic/electric fields compile into physical Lindblad/Kraus noise channels (`T1`, `T2`, correlated flux/charge crosstalk).
   - `MoonLab` (`quantum_simulator`) evolves statevector / density-matrix / tensor-network qubit circuits under those physical channels and hands syndrome/error statistics to `libirrep` QEC symmetry decoders.
   - Hardcoded synthetic noise constants are prohibited whenever an upstream ULG material/bath contract is bound.

3. **Continuum Multiphysics -> Silicon RTL & Package Reliability (`ULG <-> Eshkol <-> RTL Co-Sim`):**
   - ULG GPU operators (MLS-MPM thermo-mechanics, implicit thermal diffusion, DEC-Maxwell/MHD, Gate 2 electrochemistry/corrosion) run cycle-coupled with silicon RTL activity/power maps.
   - Power density drives 3D GPU thermal/stress evolution; resulting junction temperatures, thermo-mechanical warpage, and electromigration flux feed back as timing/reliability derates — authored once in Eshkol `.esk` laws (`ADR-0004`).

4. **Conservation-Gated Acceleration, Distributed Execution & Integrity Receipts (`SbNN`, `TensorCore`, `PeerCompute`, `MoThRA`):**
   - `SbNN` neural surrogates (`sbnn_surrogate.wasm` / native) execute strictly inside online conservation residual guards (mass, momentum, energy, charge, positivity) with automatic fail-closed fallback to exact Eshkol/ULG GPU kernels (`ADR-0005`).
   - Every cross-repo handoff bundle carries deterministic FIPS 180-4 SHA-256 content hashes (`TensorCore`), explicit scope/fidelity claims (`scientificValidation` honesty flags), and fail-closed admission (`MoThRA` + `PeerCompute` `SpatialTileLeaseBroker`).

## Consequences
- All sibling repository contracts are explicitly modeled in `.icc/architecture-model.yaml`, `.icc/assistant-goals.yaml`, and `.icc/completion-oracles.yaml`.
- Browser service-asset staging (`scripts/stage-service-assets.mjs`) discovers sibling repos identically from main checkouts and nested `.worktrees/*` while staging in-repo `ulg-core/generated/` WASM bridges (`ulg_mpm_emitter`, `sbnn_surrogate`, `libirrep_core`) deterministically.
- No scale-to-scale bridge can claim scientific validation or production readiness without explicit provenance, conservation residuals, and content-addressed receipts.

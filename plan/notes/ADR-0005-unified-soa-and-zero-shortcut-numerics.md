# ADR-0005: Unified SoA GPU Layouts and Zero-Shortcut First-Principles Numerics

- **ID:** `ADR-0005`
- **Status:** `accepted`
- **Date:** `2026-12-09`
- **ICC Registry Record:** `.icc/adrs/ADR-0005-unified-soa-and-zero-shortcut-numerics.json`

## Context
Profiling and adversarial numerical audits of legacy ULG solvers exposed critical correctness and performance defects: AoS GPU memory striding, global `atomicCompareExchangeWeak` spin-locks in MLS-MPM P2G and PPF contact, 16-bit atomic scatter overflow at 65,537 writers in the 9-limb ledger, destructive read-and-clear ledger drains, velocity-space `3N` Jacobi-PCG pressure solves, explicit Fourier stability clamps (`Fo <= 0.20`), non-structural `div(B)` drift and bounded `mu_r`, `f32` coordinate collapse over 40 orders of magnitude, and missing relativistic Dirac-KS / irreducible Brillouin zone symmetry folding.

## Decision
Enforce Unified SoA particle/field layouts and zero-shortcut first-principles numerical standards across all ULG 2.0 operators:

1. **MLS-MPM Continuum & Thermal Quench:**
   - Canonical ADR-0003 `SSE1`/`SST1` spatial directory + 9-array SoA particle layout + 2.5 KiB workgroup-SRAM cell-reduced P2G + O(1) node collect + zero CAS spin-loops + zero `@workgroup_size(1)` dispatches.
   - Full-state double-single (`hi + lo`, 48–53 bit `sf64`) coordinate, velocity, deformation, and enthalpy mode preserving `1 mm` contact at `1e11 m` orbital scale and `< 1e-6` multi-second iron-ice quench total energy conservation.
   - Coalesced 1-pass matrix-free implicit thermal PCG removing the `Fo <= 0.20` clamp for ultra-high-diffusivity metals (Cu/Ag/diamond at `Fo > 50`).
   - Gradient-driven adaptive split/merge representative sampling (`repWeight = 1` at high-gradient fronts, `8..64` in bulk interior, `r_rep = r_phys * cbrt(repWeight)`) with exact mass, momentum, and kinetic-to-thermal energy conservation on every split and merge.
2. **Scalar Pressure-Space Geometric Multigrid PCG:** Replace `3N` velocity-space Jacobi-PCG with `N`-DOF scalar pressure Poisson/Helmholtz projection using Red-Black Gauss-Seidel MG V-cycle preconditioning, verified to `O(h^2)` (`p >= 1.95`) via MMS.
3. **IPC-PPF Contact Solver:** Smooth `C^2` log-barrier IPC with deterministic graph-colored CSR gather (zero CAS spin-locks), symmetric Delassus restitution (`|ΔP| < 1e-6`, `|ΔL| < 1e-6`), and explicit fail-closed `ERR_CAPACITY` reporting.
4. **DEC Maxwell / MHD:** Yee dual-complex Discrete Exterior Calculus guaranteeing `d^2 = 0` (`|div B| < 1e-12` in f64), unbounded relative permeability `mu_r` (tested at `mu_r = 5000`), and parallel 3D FFT Coulomb-gauge Biot-Savart (`k · A_hat = 0`, zero `@workgroup_size(1)`).
5. **9-Limb Exact Ledger Tree-Reduction:** Two-level 64-wide workgroup tree-reduction with carry-propagated 288-bit signed accumulation (tested at `100,000+` simultaneous writers with 0-ULP accuracy) and non-destructive peek-before-clear epoch drain.
6. **4-Component Dirac-KS & Real SCF Plane-Wave DFT:** Relativistic coupled `(G, F)` spinor Dirac-KS (H, He, Cu) and SCF plane-wave DFT (Si, Cu) linked to TensorCore FP64 and `libirrep` `Oh` point-group irreducible Brillouin zone reduction.
7. **Fail-Closed Conservation-Gated Surrogates:** Every SbNN neural operator prediction checks mass, momentum, and energy residuals before acceptance and deterministically falls back to exact physics on drift.

## Consequences
- All physics claims are gated by a 4-Tier ICC Verification & Validation harness (`ulg-core/verify/run_4tier_vv.sh`): Tier 1 MMS convergence, Tier 2 conservation/symplectic `physics_claim` JSONL receipts, Tier 3 cross-backend determinism/SHA-256 `Checkpoint` receipts, and Tier 4 offline scientific calibration + ICC numeric baseline checks.

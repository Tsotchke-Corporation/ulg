# Automatic Eshkol First-Principles Derivation & Component Closure Approximation

- **Status:** Open Todo (`2026-12-07`, requested by `big dog`)
- **Governance:** Strictly governed by [`AGENTS.md`](../../AGENTS.md) Rules 6–8, [`ADR-0001`](../../.icc/adrs/ADR-0001-pure-emergent-first-principles-material-physics-only-ban-role-ta.json), Star Spec v0.4 (Rules 1–3), and the Tier 0–3 Closure Economy ([`scale-adaptive-law-activation-plan.md`](scale-adaptive-law-activation-plan.md)).
- **Existing Foundation Already Shipped:**
  - Manual/on-demand live GPU Eshkol component distiller: [`src/runtime/unified/workshopEshkolDistiller.js`](../../src/runtime/unified/workshopEshkolDistiller.js) (`distillWorkshopAssemblyClosureWebGpu` → Chebyshev-Lobatto GPU sweep → `defineLawObject` → `approximateLaw({ representation: 'chebyshev' })` → `packResponseFunctionsForGpu` + fail-closed `evaluateDistilledWorkshopClosure`).
  - Production GPU multidimensional Chebyshev evaluator + workgroup SRAM cache + atomic fail-closed receipt tracking: [`src/runtime/material/responseFunctionGpu.js`](../../src/runtime/material/responseFunctionGpu.js) (`rf_eval_1d_diff`, `rf_eval_2d`) and [`src/runtime/unified/unifiedEshkolClosures.js`](../../src/runtime/unified/unifiedEshkolClosures.js).
  - Content-addressed OPFS + PeerCompute CAS hot-swap path (verified in Gate 6 Phase E for unseen `KBr`/`GeO2`): [`src/runtime/material/polytopeAtlasPersistentCache.js`](../../src/runtime/material/polytopeAtlasPersistentCache.js) and `PeerCompute` `ReservationLedger` / `StateManager`.

---

## 1. Core Architectural Principle

Reduced-order approximations of machines, assemblies, and multi-physics subsystems are **never** hand-authored with functional part `role` tags or lumped JS sidecars. They are permissible **only** when **automatically derived from first principles by fitting Eshkol approximations to observed GPU multiphysics behavior**, bounded by explicit convex validity envelopes (`A x <= b`), audited by live GPU atomic receipts, and **strictly fail-closed** back to the full 3D GPU PDE solver whenever any assumption or boundary condition is perturbed.

---

## 2. Target Automatic Pipeline (Zero Manual "Distill" Click Required)

### Phase 1 — Automatic Recurrence, Regime & Port Discovery
- Compute a canonical, label-stripped structural-material fingerprint (`sha256` of sorted relative sub-primitive geometries, Gate 1–2 material hashes, and weld topology — strictly invariant under `stripAllCosmeticLabels` and rigid `SE(3)` translation/rotation).
- Monitor live GPU telemetry reductions (`workshopMultiphysicsGpu`, `unifiedMlsMpmContinuumGpu`, `sphMlsMpmGpuStep`) to detect:
  1. Reusable templates / sub-assemblies instantiated multiple times or running across repeated quiescent / quasi-steady / limit-cycle epochs.
  2. Active physical state & port variables automatically inferred from active laws (e.g., `(ω, T)` for conductive/magnetic assemblies, `(T_fuel, ρ_mod, absorber_overlap)` for fissile assemblies, `(T_coil, n_e)` for superconducting plasma assemblies, `(P, T, ω)` for thermo-mechanical FVM assemblies) — zero hardcoded machine-type tags.

### Phase 2 — Asynchronous Background PeerCompute + Eshkol Distillation (Tier 2/3)
- When a fingerprint crosses the recurrence/cost threshold without a valid cached Tier-1 closure, automatically enqueue a G5 CAS-reserved job through `PeerCompute` (`ComputeManager` + `ReservationLedger`) on a background worker / idle GPU slice (zero rAF frame stalls).
- Run bounded first-principles GPU multiphysics probes at Chebyshev-Lobatto nodes across the discovered port domain, plus held-out interior validation nodes.
- Compile the multidimensional Chebyshev response tensor + exact physical derivatives via ULG's canonical `defineLawObject -> approximateLaw({ representation: 'chebyshev' }) -> packResponseFunctionsForGpu`, deriving an explicit convex validity polytope `A x <= b` and certified relative error bound `maxRelError`.
- Reject and mark `scientificValidation: false` (never promote silently) if held-out validation error exceeds tolerance or exhibits non-smooth bifurcation/discontinuity.

### Phase 3 — Content-Addressed Persistence & Epoch-Fenced Hot-Swap
- Persist certified Tier-1 component closures into OPFS (`polytopeAtlasPersistentCache`-style content-addressed store) and register them in `ClosureRegistry` keyed by `(canonicalAssemblyHash, materialBankHash, solverVersion)`.
- Admit newly distilled closures into active GPU buffers exclusively at `StateManager` epoch boundaries (never mid-substep).
- Surface live provenance, tier (`Tier 0/1/2/3`), validity envelope status, and hit/miss counts transparently in the HUD and telemetry (no hidden magic).

### Phase 4 — Runtime Auto-Promotion & Instant Fail-Closed Demotion
- While an instance's live port state lies strictly inside `A x <= b`, its structural integrity holds (`intactFrac === 1.0`), and no topological/external perturbation is active, evaluate the distilled Tier-1 Eshkol closure inline on GPU (recording hits in `eshkol_receipt`).
- **Mandatory Fail-Closed Demotion Triggers (Instant Fallback to Full 3D GPU PDEs):**
  - Any port variable exits `A x <= b` (or produces non-finite intermediate values).
  - Any topological change (part added/removed/fractured/melted, e.g., breaking a `Cu` bus bar, inserting a `B4C` control rod, fracturing a bearing).
  - Any direct interactive perturbation (`Grab`, `Torch`, `Cryo`, external collision impulse) above envelope threshold.
  - Periodic spot-check audit frame detects drift `> tol` between Tier-1 closure and full GPU PDE (triggers automatic Tier-2 A3 envelope re-sampling or invalidation).

---

## 3. Acceptance Criteria & Native Vulkan Verification Plan

1. **Zero-Click Automatic Promotion:** Dropping multiple identical emergent assemblies (e.g., 4–8 `electric-motor-cart` or `fission-reactor-turbine` instances) automatically triggers background Eshkol derivation, persists to OPFS, and hot-swaps Tier-1 GPU evaluation without user clicks — surviving page reload with a cache hit.
2. **Label & Translation Invariance:** `stripAllCosmeticLabels` and rigid `+SE(3)` translation produce the exact same canonical fingerprint and distilled Chebyshev tensor.
3. **Quantitative Accuracy & Speedup:** Promoted multi-instance runs match full 3D GPU PDE steady-state observables within declared error budget (`<= 2–5%`) while cutting per-step GPU time by `>= 3×` and staying within Section 3 hard GPU budgets (`<= 2` submits/step, `0` hot-loop `mapAsync`).
4. **Fail-Closed Causality Preservation:** Breaking a `Cu` bus bar, inserting a `B4C` rod, or heating `Nb3Sn` above `T_c` during a Tier-1 promoted run **immediately** triggers fail-closed demotion (`fallbackRequired: true`, atomic receipt miss logged) and reproduces the exact physical collapse on the full GPU PDE solver.
5. **Dual Independent Audit + Vulkan Proof:** Dedicated host + native headless Vulkan tests (`autoEshkolComponentDistillation.{test,native.test}.mjs`) passing with `0` WebGPU errors and `XID_OOM=0`.

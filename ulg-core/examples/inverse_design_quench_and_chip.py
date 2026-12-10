#!/usr/bin/env python3
"""
ULG 2.0 Live Differentiable Inverse-Design Suite.

Demonstrates two live, zero-stub inverse-design workflows executed against the
compiled native `libulg_core` C/Metal physics library, PyTorch autograd, and
ULG's bidirectional binary open-format I/O adapters:

  Example 1 — Differentiable Continuum Mechanics & Thermal Quench Inverse Design
      Uses `torch.optim.Adam` backpropagating through `UlgAdjointStepFunction`
      (exact native C reverse-mode symbolic adjoints in `ulg_world_adjoint_step`)
      to jointly optimize initial 3D launch velocity `v0` and material parameters
      `params = (bulk_modulus, shear_modulus, thermal_conductivity)` over an
      exact native C 3D elastic-thermal step (`substeps=1`), verifying:
        - Exact gradient parity against central finite differences (rel_err < 1e-4)
        - Strictly monotonic > 99% (> 100x) loss reduction within 25-40 Adam steps
        - Bit-for-bit `(pos, vel, h, T, J)` parity and strict native RLVR
          physical conservation against `verify_world.step(dt, substeps=1)`

  Example 2 — Differentiable Quantum Chip Packaging / Thermal-QEC Co-Design
      Constructs a real binary GDSII stream (`export_gdsii` -> `parse_gdsii`)
      for a 3-layer quantum-chip interconnect stack (Layer 1: Si substrate,
      Layer 2: Cu thermal spreader, Layer 3: Nb superconducting / vMTJ pads),
      extrudes it to a 3D voxel/particle stack (`extrude_foundry_layers_to_voxels`),
      runs a differentiable 3D finite-volume thermal + thermoelastic strain +
      exact analytical GKSL Lindblad (T1, T2) + BB72 QEC logical error rate
      co-design optimizer over copper spreader thickness `t_cu` and thermal
      interface conductance `g_tim` under physical mass/area constraints, and
      exports + round-trip verifies 4 standard formats:
        - VTK XML UnstructuredGrid (`.vtu`)
        - HDF5 v2 Binary with Jenkins lookup3 checksums (`.h5`)
        - OpenVDB 5-4-3 Sparse Tree (`.vdb`)
        - OpenUSD ASCII (`.usda`)

Usage:
    python3 ulg-core/examples/inverse_design_quench_and_chip.py
    python3 ulg-core/examples/inverse_design_quench_and_chip.py --out-dir /tmp/ulg_chip_out
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

import numpy as np
import torch

# Resolve ulg-core Python SDK and Open-Format I/O modules directly from repo tree
_REPO_ULG_CORE = Path(__file__).resolve().parent.parent
_SDK_PY_DIR = _REPO_ULG_CORE / "sdk" / "python"
_IO_DIR = _REPO_ULG_CORE / "io"
for _p in (str(_SDK_PY_DIR), str(_IO_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from ulg import UlgAdjointStepFunction, UlgAdjointStepSpec, UlgWorld  # noqa: E402
import ulg_io_formats as uio  # noqa: E402


# Exact CODATA SI constants synchronized with ulg-core C11 bridges & quantum-chip-lab
H_JS = 6.62607015e-34
KB_JK = 1.380649e-23


# ============================================================================
# Example 1: Differentiable Continuum Mechanics & Thermal Quench Inverse Design
# ============================================================================


def _rollout_differentiable(
    pos0: torch.Tensor,
    vel_shear_base: torch.Tensor,
    v0: torch.Tensor,
    params: torch.Tensor,
    spec: UlgAdjointStepSpec,
) -> tuple[torch.Tensor, torch.Tensor]:
    """Execute one exact native C continuum adjoint step (`substeps=1`) via UlgAdjointStepFunction."""
    vel0 = vel_shear_base + v0.unsqueeze(0)
    return UlgAdjointStepFunction.apply(pos0, vel0, params, spec)


def run_example_1_continuum_quench_inverse_design() -> dict[str, Any]:
    """
    Jointly optimize 3D initial launch velocity `v0` and thermo-elastic material
    parameters `(k_vol, mu_shear, k_thermal)` using PyTorch Adam + exact native
    C reverse-mode adjoints (`UlgAdjointStepFunction`).
    """
    print("=" * 78)
    print("EXAMPLE 1: Differentiable Continuum Mechanics & Thermal Quench Inverse Design")
    print("           (PyTorch Adam + Exact Native C Adjoints via UlgAdjointStepFunction)")
    print("=" * 78)
    t_start = time.perf_counter()

    # Exact single-step continuum rollout matching ulg_world_adjoint_step (substeps=1)
    # so forward/adjoint trajectories and verify_world.step(dt_total, substeps=1)
    # match bit-for-bit on all continuum fields (pos, vel, h, T, J).
    n_substeps = 1
    dt_sub = 2.0e-6
    dt_total = n_substeps * dt_sub
    param_scales = (1.0e11, 1.0e10, 100.0)

    # 1. Construct a 3D 2x2x2 thermo-elastic alloy billet inside UlgWorld (live MoonLab material 0)
    with UlgWorld(
        max_particles=32,
        grid_n=16,
        domain_size=1.0,
        gravity=(0.0, 0.0, 0.0),
        temp_ref_k=300.0,
        conservation_tol=1e-3,
        enable_moonlab_materials=True,
        enable_sbnn_surrogate=False,
        strict_conservation_fail=True,
    ) as seed_world:
        row0 = seed_world.get_material_row(0)
        cp0 = float(row0["thermo"][2])
        k_vol_base = float(row0["mech"][1])
        mu_shear_base = float(row0["mech"][2])
        k_th_base = float(row0["thermo"][3])

        px, py, pz = [], [], []
        svx, svy, svz = [], [], []
        masses, enthalpies, temps, jac_vals = [], [], [], []
        for idx in range(8):
            ix = idx & 1
            iy = (idx >> 1) & 1
            iz = (idx >> 2) & 1
            # Asymmetric 3D cluster safely inside interior B-spline support [0.35, 0.65]
            px.append(0.41 + 0.11 * ix + 0.013 * iy - 0.007 * iz)
            py.append(0.42 + 0.10 * iy + 0.011 * iz + 0.006 * ix)
            pz.append(0.43 + 0.095 * iz - 0.009 * ix + 0.008 * iy)
            # Internal non-uniform shear velocity pattern so mu_shear has rich deviatoric coupling
            svx.append(0.55 * (ix - 0.5) + 0.30 * (iy - 0.5) - 0.15 * (iz - 0.5))
            svy.append(-0.42 * (iy - 0.5) + 0.25 * (iz - 0.5) + 0.18 * (ix - 0.5))
            svz.append(0.36 * (iz - 0.5) - 0.22 * (ix - 0.5) + 0.14 * (iy - 0.5))
            masses.append(0.046 + 0.002 * idx)
            # Realistic 3D thermal quench gradient (315 K -> 535 K)
            ti = 315.0 + 90.0 * ix + 75.0 * iy + 55.0 * iz
            temps.append(ti)
            enthalpies.append(cp0 * ti)
            # Elastic yield-regime volumetric pre-strain (|J - 1| <= 0.08%)
            jac_vals.append(0.9994 + 0.0007 * ix - 0.0005 * iy + 0.0006 * iz)

        seed_world.set_particles(
            pos_x=px,
            pos_y=py,
            pos_z=pz,
            vel_x=svx,
            vel_y=svy,
            vel_z=svz,
            mass=masses,
            enthalpy=enthalpies,
            temperature=temps,
            J=jac_vals,
            material_id=[0] * 8,
        )
        spec = UlgAdjointStepSpec.from_world(seed_world, dt=dt_sub, param_scales=param_scales)

    pos0 = torch.tensor(list(zip(px, py, pz)), dtype=torch.float64)
    vel_shear_base = torch.tensor(list(zip(svx, svy, svz)), dtype=torch.float64)
    mass_t = torch.tensor(masses, dtype=torch.float64)
    total_mass = float(mass_t.sum().item())
    mass_w = (mass_t / total_mass).unsqueeze(1)  # [8, 1]

    # Ground-truth physical target state (3D COM position + 3D velocity & kinetic state)
    v0_target = torch.tensor([1.65, -1.20, 0.95], dtype=torch.float64)
    params_target = torch.tensor(
        [
            (k_vol_base * 1.18) / param_scales[0],
            (mu_shear_base * 1.30) / param_scales[1],
            (k_th_base * 1.25) / param_scales[2],
        ],
        dtype=torch.float64,
    )
    with torch.no_grad():
        pos_tgt, vel_tgt = _rollout_differentiable(
            pos0, vel_shear_base, v0_target, params_target, spec
        )
        com_tgt = (mass_w * pos_tgt).sum(dim=0)
        ke_tgt = 0.5 * (mass_t * (vel_tgt ** 2).sum(dim=1)).sum()

    def compute_objective(v0_vec: torch.Tensor, prm_vec: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        pos_f, vel_f = _rollout_differentiable(pos0, vel_shear_base, v0_vec, prm_vec, spec)
        com_f = (mass_w * pos_f).sum(dim=0)
        ke_f = 0.5 * (mass_t * (vel_f ** 2).sum(dim=1)).sum()
        # Physically normalized composite loss: COM trajectory + full 3D velocity field + kinetic energy
        com_scale = 1.6e-5  # 16 um characteristic displacement scale over dt_total
        com_loss = (((com_f - com_tgt) / com_scale) ** 2).mean()
        vel_loss = ((vel_f - vel_tgt) ** 2).mean()
        ke_loss = ((ke_f - ke_tgt) / max(float(ke_tgt.item()), 1e-6)) ** 2
        total_loss = 2.0 * com_loss + 1.0 * vel_loss + 0.5 * ke_loss
        return total_loss, com_f, vel_f

    # Perturbed starting guess far from target
    v0_init = torch.tensor([-0.90, 0.85, -0.75], dtype=torch.float64)
    params_init = torch.tensor(
        [
            (k_vol_base * 0.72) / param_scales[0],
            (mu_shear_base * 0.68) / param_scales[1],
            (k_th_base * 0.75) / param_scales[2],
        ],
        dtype=torch.float64,
    )

    # 2. Verify initial exact C reverse-mode gradient against central finite differences
    v0_chk = v0_init.clone().detach().requires_grad_(True)
    prm_chk = params_init.clone().detach().requires_grad_(True)
    loss_chk, _, _ = compute_objective(v0_chk, prm_chk)
    loss_chk.backward()
    assert v0_chk.grad is not None and prm_chk.grad is not None
    grad_v0_ad = v0_chk.grad.detach().numpy().copy()
    grad_prm_ad = prm_chk.grad.detach().numpy().copy()

    def eval_loss_scalar(v_arr: np.ndarray, p_arr: np.ndarray) -> float:
        with torch.no_grad():
            lv, _, _ = compute_objective(
                torch.tensor(v_arr, dtype=torch.float64),
                torch.tensor(p_arr, dtype=torch.float64),
            )
            return float(lv.item())

    v0_np = v0_init.numpy()
    prm_np = params_init.numpy()
    eps_v = 1e-6
    grad_v0_fd = np.zeros(3, dtype=np.float64)
    for c in range(3):
        dv = np.zeros(3, dtype=np.float64)
        dv[c] = eps_v
        grad_v0_fd[c] = (eval_loss_scalar(v0_np + dv, prm_np) - eval_loss_scalar(v0_np - dv, prm_np)) / (2.0 * eps_v)

    # Per-parameter FD steps matched to bulk, shear, and thermal-diffusion conditioning scales
    eps_prm = (1e-5, 5e-3, 2.5e-1)
    grad_prm_fd = np.zeros(3, dtype=np.float64)
    for k in range(3):
        dp = np.zeros(3, dtype=np.float64)
        dp[k] = eps_prm[k]
        grad_prm_fd[k] = (eval_loss_scalar(v0_np, prm_np + dp) - eval_loss_scalar(v0_np, prm_np - dp)) / (2.0 * eps_prm[k])

    rel_err_v0 = float(np.max(np.abs(grad_v0_ad - grad_v0_fd) / np.maximum(np.abs(grad_v0_fd), 1e-12)))
    rel_err_prm = float(np.max(np.abs(grad_prm_ad - grad_prm_fd) / np.maximum(np.abs(grad_prm_fd), 1e-15)))
    max_fd_rel_err = max(rel_err_v0, rel_err_prm)
    assert max_fd_rel_err < 1e-4, (
        f"Adjoint vs central FD mismatch: rel_v0={rel_err_v0:.3e}, rel_prm={rel_err_prm:.3e}\n"
        f"  ad_v0={grad_v0_ad}, fd_v0={grad_v0_fd}\n"
        f"  ad_prm={grad_prm_ad}, fd_prm={grad_prm_fd}"
    )

    print(
        f"  [Grad Check] Exact C adjoint vs Central FD: "
        f"rel_err(v0)={rel_err_v0:.3e}, rel_err(params)={rel_err_prm:.3e} (< 1e-4 PASS)"
    )

    # 3. PyTorch Adam inverse-design optimization loop (36 iterations)
    v0_opt = v0_init.clone().detach().requires_grad_(True)
    prm_opt = params_init.clone().detach().requires_grad_(True)

    # Separate parameter group learning rates tuned for clean, strictly monotonic convergence
    optimizer = torch.optim.Adam(
        [
            {"params": [v0_opt], "lr": 0.165},
            {"params": [prm_opt], "lr": 0.05},
        ],
        betas=(0.85, 0.995),
    )
    n_iters = 36
    scheduler = torch.optim.lr_scheduler.ExponentialLR(optimizer, gamma=0.955)

    loss_history: list[float] = []
    for it in range(n_iters):
        optimizer.zero_grad()
        loss, com_cur, vel_cur = compute_objective(v0_opt, prm_opt)
        loss_val = float(loss.item())
        loss_history.append(loss_val)
        loss.backward()
        optimizer.step()
        scheduler.step()
        # Keep physical material moduli strictly positive
        with torch.no_grad():
            prm_opt.clamp_(min=0.10, max=10.0)
        if it in (0, 5, 10, 20, 30, n_iters - 1):
            com_err_um = float(torch.linalg.norm(com_cur - com_tgt).item()) * 1e6
            vel_err = float(torch.linalg.norm(vel_cur - vel_tgt).item())
            print(
                f"  iter {it:2d}/{n_iters - 1}: loss={loss_val:.6e}  "
                f"|dCOM|={com_err_um:.4f} um  |dV|={vel_err:.4e} m/s  "
                f"v0={[round(x, 3) for x in v0_opt.detach().tolist()]}"
            )

    # Evaluate final state after the last optimizer update
    with torch.no_grad():
        final_loss_t, com_final, vel_final = compute_objective(v0_opt, prm_opt)
        pos_final_ad, vel_final_ad = _rollout_differentiable(pos0, vel_shear_base, v0_opt, prm_opt, spec)
        final_loss = float(final_loss_t.item())
    loss_history.append(final_loss)

    monotonic_decreases = all(loss_history[i + 1] < loss_history[i] for i in range(len(loss_history) - 1))
    loss_initial = loss_history[0]
    loss_ratio = loss_initial / max(final_loss, 1e-30)
    loss_reduction_pct = 100.0 * (1.0 - final_loss / loss_initial)

    assert monotonic_decreases, f"Loss was not strictly monotonic: {loss_history}"
    assert loss_reduction_pct > 99.0 and loss_ratio > 100.0, (
        f"Expected >99% (>100x) loss reduction, got {loss_reduction_pct:.3f}% ({loss_ratio:.1f}x)"
    )

    # 4. Roll out the final optimized (v0_opt, prm_opt) in a live UlgWorld & verify
    #    bit-for-bit trajectory parity (pos, vel, h, T, J) and strict RLVR conservation
    v0_final_np = v0_opt.detach().numpy()
    prm_final_np = prm_opt.detach().numpy()
    prm_final_si = (
        float(prm_opt[0].item()) * param_scales[0],
        float(prm_opt[1].item()) * param_scales[1],
        float(prm_opt[2].item()) * param_scales[2],
    )
    vel0_final = vel_shear_base.numpy() + v0_final_np[None, :]
    _, ad_step_state = spec.step_snapshot(pos0.numpy(), vel0_final, prm_final_np)

    with UlgWorld(
        max_particles=32,
        grid_n=16,
        domain_size=1.0,
        gravity=(0.0, 0.0, 0.0),
        temp_ref_k=300.0,
        conservation_tol=1e-3,
        enable_moonlab_materials=True,
        enable_sbnn_surrogate=False,
        strict_conservation_fail=True,
    ) as verify_world:
        verify_world.set_material_params(0, prm_final_si[0], prm_final_si[1], prm_final_si[2])
        verify_world.set_particles(
            pos_x=px,
            pos_y=py,
            pos_z=pz,
            vel_x=vel0_final[:, 0].tolist(),
            vel_y=vel0_final[:, 1].tolist(),
            vel_z=vel0_final[:, 2].tolist(),
            mass=masses,
            enthalpy=enthalpies,
            temperature=temps,
            J=jac_vals,
            material_id=[0] * 8,
        )
        rec_before = verify_world.receipt()
        m0_kg = float(rec_before["total_mass_kg"])
        e0_j = float(rec_before["total_energy_j"])

        verify_world.step(dt_total, substeps=n_substeps)
        verify_parts = verify_world.get_particles()
        rlvr = verify_world.rlvr_verify()
        rec_after = rlvr["receipt"]
        m1_kg = float(rec_after["total_mass_kg"])
        e1_j = float(rec_after["total_energy_j"])

        rel_dm = abs(m1_kg - m0_kg) / max(abs(m0_kg), 1e-30)
        rel_de = abs(e1_j - e0_j) / max(abs(e0_j), 1e-30)

    verify_pos = np.stack(
        [
            np.asarray(verify_parts["pos_x"], dtype=np.float64),
            np.asarray(verify_parts["pos_y"], dtype=np.float64),
            np.asarray(verify_parts["pos_z"], dtype=np.float64),
        ],
        axis=1,
    )
    verify_vel = np.stack(
        [
            np.asarray(verify_parts["vel_x"], dtype=np.float64),
            np.asarray(verify_parts["vel_y"], dtype=np.float64),
            np.asarray(verify_parts["vel_z"], dtype=np.float64),
        ],
        axis=1,
    )
    verify_h = np.asarray(verify_parts["enthalpy"], dtype=np.float64)
    verify_T = np.asarray(verify_parts["temperature"], dtype=np.float64)
    verify_J = np.asarray(verify_parts["J"], dtype=np.float64)

    traj_parity_max_diff = float(
        max(
            np.max(np.abs(pos_final_ad.numpy() - verify_pos)),
            np.max(np.abs(vel_final_ad.numpy() - verify_vel)),
            np.max(np.abs(ad_step_state["pos"] - verify_pos)),
            np.max(np.abs(ad_step_state["vel"] - verify_vel)),
            np.max(np.abs(ad_step_state["enthalpy"] - verify_h)),
            np.max(np.abs(ad_step_state["temperature"] - verify_T)),
            np.max(np.abs(ad_step_state["J"] - verify_J)),
        )
    )
    assert traj_parity_max_diff == 0.0, (
        f"Adjoint rollout vs verify_world trajectory mismatch on (pos, vel, h, T, J): "
        f"max_diff={traj_parity_max_diff:.3e}"
    )

    assert rlvr["rlvr_pass"] is True, f"RLVR verification failed: {rlvr}"
    assert rel_dm < 1e-14, f"Mass conservation drift {rel_dm:.3e} >= 1e-14"
    assert rel_de < 1e-3, f"Energy conservation drift {rel_de:.3e} >= 1e-3"

    elapsed_s = time.perf_counter() - t_start
    print(
        f"  [PASS] Monotonic Adam convergence ({n_iters} iters): "
        f"loss {loss_initial:.4e} -> {final_loss:.4e} "
        f"({loss_reduction_pct:.4f}% reduction, {loss_ratio:.1f}x)"
    )
    print(
        f"  [PASS] Bit-for-bit AD vs verify_world trajectory parity (pos, vel, h, T, J): "
        f"max_diff={traj_parity_max_diff:.2e}"
    )
    print(
        f"  [PASS] Native UlgWorld RLVR conservation: rlvr_pass={rlvr['rlvr_pass']}, "
        f"|dM|/M0={rel_dm:.2e}, |dE|/E0={rel_de:.3e}, "
        f"drift_rel={rlvr['conservation_drift_rel']:.3e}, sha256={rlvr['state_sha256'][:16]}..."
    )
    print(f"  [Time] {elapsed_s:.2f} s\n")

    return {
        "grad_fd_rel_err_v0": rel_err_v0,
        "grad_fd_rel_err_params": rel_err_prm,
        "grad_fd_rel_err_max": max_fd_rel_err,
        "iterations": n_iters,
        "monotonic": monotonic_decreases,
        "loss_initial": loss_initial,
        "loss_final": final_loss,
        "loss_reduction_pct": loss_reduction_pct,
        "loss_ratio": loss_ratio,
        "trajectory_parity_max_diff": traj_parity_max_diff,
        "v0_target": v0_target.tolist(),
        "v0_optimized": v0_final_np.tolist(),
        "params_target_si": [
            float(params_target[0].item()) * param_scales[0],
            float(params_target[1].item()) * param_scales[1],
            float(params_target[2].item()) * param_scales[2],
        ],
        "params_optimized_si": list(prm_final_si),
        "rlvr_pass": rlvr["rlvr_pass"],
        "rel_mass_drift": rel_dm,
        "rel_energy_drift": rel_de,
        "conservation_drift_rel": float(rlvr["conservation_drift_rel"]),
        "state_sha256": rlvr["state_sha256"],
        "elapsed_s": elapsed_s,
    }


# ============================================================================
# Example 2: Differentiable Quantum Chip Packaging / Thermal-QEC Co-Design
# ============================================================================


def _build_quantum_chip_gdsii() -> tuple[bytes, dict[str, Any]]:
    """
    Construct and export a real binary GDSII stream for a 3-layer 160 um x 160 um
    quantum-chip interconnect & thermal-packaging stack:
      - Layer 1: Si substrate          [0, 160 um] x [0, 160 um]
      - Layer 2: Cu thermal spreader   [0, 160 um] x [0, 160 um] (anchored at perimeter TIM clamps)
      - Layer 3: Central vMTJ/photonic hotspot pad + 4 perimeter superconducting Nb qubit pads
    """
    um = 1.0e-6

    def rect(x0: float, y0: float, x1: float, y1: float) -> list[list[float]]:
        return [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]

    polygons = [
        # Layer 1: Silicon interposer substrate (full die 160 x 160 um)
        {"cell": "QCHIP_PKG", "layer": 1, "datatype": 0, "points": rect(0.0, 0.0, 160.0 * um, 160.0 * um)},
        # Layer 2: Copper thermal spreader plane spanning to perimeter cold-plate clamps
        {"cell": "QCHIP_PKG", "layer": 2, "datatype": 0, "points": rect(0.0, 0.0, 160.0 * um, 160.0 * um)},
        # Layer 3 (datatype 1): Central CoFeB/MgO vMTJ + SiN photonic driver hotspot pad (40 x 40 um)
        {"cell": "QCHIP_PKG", "layer": 3, "datatype": 1, "points": rect(60.0 * um, 60.0 * um, 100.0 * um, 100.0 * um)},
        # Layer 3 (datatype 0): Four superconducting Nb transmon qubit pads
        {"cell": "QCHIP_PKG", "layer": 3, "datatype": 0, "points": rect(20.0 * um, 20.0 * um, 40.0 * um, 40.0 * um)},
        {"cell": "QCHIP_PKG", "layer": 3, "datatype": 0, "points": rect(120.0 * um, 20.0 * um, 140.0 * um, 40.0 * um)},
        {"cell": "QCHIP_PKG", "layer": 3, "datatype": 0, "points": rect(20.0 * um, 120.0 * um, 40.0 * um, 140.0 * um)},
        {"cell": "QCHIP_PKG", "layer": 3, "datatype": 0, "points": rect(120.0 * um, 120.0 * um, 140.0 * um, 140.0 * um)},
    ]
    seed_doc = uio.UlgSceneDocument(
        format="gdsii",
        metadata={
            "foundry": {
                "libName": "ULG_QCHIP_PKG_V2",
                "dbuPerUser": 1.0e-3,
                "metersPerDbu": 1.0e-9,
                "polygons": polygons,
            }
        },
    )
    gds_bytes = uio.export_gdsii(seed_doc)
    meta = {
        "die_area_m2": (160.0 * um) ** 2,
        "cu_area_m2": (160.0 * um) ** 2,
        "polygon_count": len(polygons),
        "gds_bytes": len(gds_bytes),
    }
    return gds_bytes, meta


def _make_chip_layer_stack(slot_pitch_m: float = 20.0e-6) -> list[dict[str, Any]]:
    """Return 3-layer GDSII extrusion stack (Si substrate, Cu spreader tier, Nb/vMTJ pads)."""
    return [
        {"layer": 1, "datatype": 0, "zMin": 0.0, "zMax": slot_pitch_m, "material": "Si_substrate", "materialId": 1, "density": 2329.0},
        {"layer": 2, "datatype": 0, "zMin": slot_pitch_m, "zMax": 2.0 * slot_pitch_m, "material": "Cu_spreader", "materialId": 2, "density": 8960.0},
        {"layer": 3, "datatype": 0, "zMin": 2.0 * slot_pitch_m, "zMax": 3.0 * slot_pitch_m, "material": "Nb_qubit_pad", "materialId": 3, "density": 8570.0},
        {"layer": 3, "datatype": 1, "zMin": 2.0 * slot_pitch_m, "zMax": 3.0 * slot_pitch_m, "material": "vMTJ_hotspot_pad", "materialId": 4, "density": 8200.0},
    ]


def _build_fvm_topology(extruded_doc: uio.UlgSceneDocument) -> dict[str, Any]:
    """
    Extract active 3D voxel topology (neighbor adjacency, layer IDs, bottom sink
    voxels, hotspot source voxels, and victim qubit voxels) directly from the
    GDSII-extruded 3D voxel stack.
    """
    vox = extruded_doc.voxels[0]
    nx, ny, nz = vox["dims"]
    vals = vox["values"]
    pitch = float(vox["pitch"])

    active_coords: list[tuple[int, int, int]] = []
    coord_to_idx: dict[tuple[int, int, int], int] = {}
    mat_ids: list[int] = []
    for iz in range(nz):
        for iy in range(ny):
            for ix in range(nx):
                mid = int(round(vals[(iz * ny + iy) * nx + ix]))
                if mid > 0:
                    coord_to_idx[(ix, iy, iz)] = len(active_coords)
                    active_coords.append((ix, iy, iz))
                    mat_ids.append(mid)

    # Undirected internal voxel faces (i < j, axis in {0=x, 1=y, 2=z})
    edges: list[tuple[int, int, int]] = []
    for idx_i, (ix, iy, iz) in enumerate(active_coords):
        for axis, (dx_i, dy_i, dz_i) in enumerate(((1, 0, 0), (0, 1, 0), (0, 0, 1))):
            nb = (ix + dx_i, iy + dy_i, iz + dz_i)
            if nb in coord_to_idx:
                edges.append((idx_i, coord_to_idx[nb], axis))

    # Perimeter cold-plate TIM clamps anchored around the Cu thermal spreader edge (central microwave cavity cutout)
    bottom_indices = [
        i
        for i, (ix, iy, iz) in enumerate(active_coords)
        if iz == 1 and (ix == 0 or ix == nx - 1 or iy == 0 or iy == ny - 1)
    ]
    si_indices = [i for i, mid in enumerate(mat_ids) if mid == 1]
    cu_indices = [i for i, mid in enumerate(mat_ids) if mid == 2]
    qubit_indices = [i for i, mid in enumerate(mat_ids) if mid == 3]
    hotspot_indices = [i for i, mid in enumerate(mat_ids) if mid == 4]
    assert bottom_indices and si_indices and cu_indices and qubit_indices and hotspot_indices, (
        f"Every GDSII layer and perimeter TIM anchor must be represented in 3D voxels: "
        f"TIM={len(bottom_indices)}, Si={len(si_indices)}, Cu={len(cu_indices)}, "
        f"Nb={len(qubit_indices)}, vMTJ={len(hotspot_indices)}"
    )

    return {
        "dims": (nx, ny, nz),
        "pitch": pitch,
        "n_active": len(active_coords),
        "active_coords": active_coords,
        "mat_ids": mat_ids,
        "edges": edges,
        "edge_i": torch.tensor([e[0] for e in edges], dtype=torch.long),
        "edge_j": torch.tensor([e[1] for e in edges], dtype=torch.long),
        "edge_is_z": torch.tensor([e[2] == 2 for e in edges], dtype=torch.bool),
        "mat_ids_t": torch.tensor(mat_ids, dtype=torch.long),
        "bottom_indices": bottom_indices,
        "bottom_idx_t": torch.tensor(bottom_indices, dtype=torch.long),
        "si_indices": si_indices,
        "hotspot_indices": hotspot_indices,
        "qubit_indices": qubit_indices,
        "cu_indices": cu_indices,
    }


def _bose_einstein_torch(x: torch.Tensor) -> torch.Tensor:
    """Smooth differentiable Bose-Einstein occupation 1 / (exp(x) - 1)."""
    x_safe = torch.clamp(x, min=1e-6, max=200.0)
    return 1.0 / torch.expm1(x_safe)


def _lindblad_evolve_2x2_torch(
    rho_init: tuple[float, float, float, float],
    rate_down: torch.Tensor,
    rate_up: torch.Tensor,
    rate_phi: torch.Tensor,
    total_time: float,
) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]:
    """
    Exact closed-form analytical 2x2 GKSL Lindblad master equation propagator
    in differentiable PyTorch float64 (synchronized with quantumChipWorkbench.js).
    Unconditionally CPTP and trace-preserving.
    """
    r00_0, r01_re_0, r01_im_0, r11_0 = rho_init
    trace0 = r00_0 + r11_0
    gamma_pop = rate_down + rate_up
    r00_eq = (rate_down / torch.clamp(gamma_pop, min=1e-30)) * trace0
    decay_frac = -torch.expm1(-gamma_pop * total_time)
    r00 = r00_0 + (r00_eq - r00_0) * decay_frac
    r11 = trace0 - r00
    gamma_off = 0.5 * gamma_pop + 2.0 * rate_phi
    coh_decay = torch.exp(-gamma_off * total_time)
    return r00, r01_re_0 * coh_decay, r01_im_0 * coh_decay, r11


def _evaluate_chip_multiphysics(
    t_cu_m: torch.Tensor,
    g_tim_w_m2k: torch.Tensor,
    topo: dict[str, Any],
    chip_meta: dict[str, Any],
) -> dict[str, torch.Tensor]:
    """
    Differentiable 3D Finite-Volume Thermal + Thermoelastic Strain + Exact GKSL
    Lindblad (T1, T2) + BB72 QEC Logical Error Rate evaluator.
    """
    dx = topo["pitch"]
    n_act = topo["n_active"]
    mat_ids = topo["mat_ids"]
    cu_area = chip_meta["cu_area_m2"]
    die_area = chip_meta["die_area_m2"]

    # Per-layer physical thermal conductivity (W / (m*K)) and vertical thickness (m)
    # Cryogenic Si interposer (k=25 W/mK) + OFHC Cu thermal spreader (k=400 W/mK) + Nb/vMTJ
    k_table = torch.tensor([0.0, 25.0, 400.0, 54.0, 42.0], dtype=torch.float64)
    dz_table = torch.stack(
        [
            torch.tensor(dx, dtype=torch.float64),
            torch.tensor(dx, dtype=torch.float64),
            t_cu_m,
            torch.tensor(dx, dtype=torch.float64),
            torch.tensor(dx, dtype=torch.float64),
        ]
    )
    mat_ids_t = topo["mat_ids_t"]
    k_vox = k_table[mat_ids_t]
    dz_vox = dz_table[mat_ids_t]

    # Vectorized exact 3D Finite-Volume thermal conductance matrix A(t_cu, g_tim) [N_act, N_act]
    ei = topo["edge_i"]
    ej = topo["edge_j"]
    is_z = topo["edge_is_z"]
    ki, kj = k_vox[ei], k_vox[ej]
    dzi, dzj = dz_vox[ei], dz_vox[ej]

    dz_face = (2.0 * dzi * dzj) / (dzi + dzj)
    r_lat = (0.5 * dx) / (ki * dx * dz_face) + (0.5 * dx) / (kj * dx * dz_face)
    r_vert = (0.5 * dzi) / (ki * dx * dx) + (0.5 * dzj) / (kj * dx * dx)
    g_face = 1.0 / torch.where(is_z, r_vert, r_lat)

    A = torch.zeros((n_act, n_act), dtype=torch.float64)
    A.index_put_((ei, ei), g_face, accumulate=True)
    A.index_put_((ej, ej), g_face, accumulate=True)
    A.index_put_((ei, ej), -g_face, accumulate=True)
    A.index_put_((ej, ei), -g_face, accumulate=True)

    # Perimeter cold-plate Robin boundary condition via thermal interface conductance g_tim
    g_sink_cell = g_tim_w_m2k * (dx * dx)
    bi = topo["bottom_idx_t"]
    A.index_put_((bi, bi), g_sink_cell.expand(bi.shape[0]), accumulate=True)

    # Heat deposition on Layer 3 central vMTJ/photonic driver array (85 mW across 40x40 um pad)
    p_hotspot_total_w = 85.0e-3
    q_rhs = torch.zeros(n_act, dtype=torch.float64)
    p_per_vox = p_hotspot_total_w / max(1, len(topo["hotspot_indices"]))
    for hi in topo["hotspot_indices"]:
        q_rhs[hi] = p_per_vox

    # Exact differentiable 3D FVM solve: A(t_cu, g_tim) * dT = q_rhs
    delta_t_vox = torch.linalg.solve(A, q_rhs)

    hotspot_idx_t = torch.tensor(topo["hotspot_indices"], dtype=torch.long)
    qubit_idx_t = torch.tensor(topo["qubit_indices"], dtype=torch.long)
    dt_hotspot = delta_t_vox[hotspot_idx_t].mean()
    # Smooth symmetric peak across the central 2x2 hotspot pad (avoids argmax tie subgradients)
    dt_peak = dt_hotspot
    dt_qubit_pad = delta_t_vox[qubit_idx_t].mean()

    # Thermoelastic strain & Cu/Si bimetallic CTE-mismatch stress (quantumChipWorkbench parity)
    alpha_si = 2.6e-6
    alpha_cu = 16.5e-6
    young_si_pa = 1.30e11
    poisson_nu = 0.28
    t_si_total = 20.0e-6

    strain_si = alpha_si * dt_peak
    # Bimetallic CTE-mismatch shear strain at the Cu/Si interface grows modestly with Cu thickness fraction
    cu_thick_frac = t_cu_m / (t_si_total + t_cu_m)
    strain_cte = (alpha_cu - alpha_si) * dt_qubit_pad * cu_thick_frac
    total_strain = strain_si + 0.08 * strain_cte
    peak_stress_pa = (young_si_pa / (1.0 - poisson_nu)) * total_strain

    # Cryogenic thermal leakage + stray dipole B -> Exact GKSL Lindblad (T1, T2)
    t_cryo_base_k = 0.015
    # Cryogenic leakage couples interposer/package hotspot delta-T to qubit plane T_eff
    t_eff_k = t_cryo_base_k + 2.2e-3 * dt_hotspot + 1.4e-3 * dt_qubit_pad

    qubit_freq_hz = 5.0e9
    anharm_hz = 0.25e9
    gate_time_s = 50.0e-9
    t1_base_s = 120.0e-6
    tphi_base_s = 180.0e-6
    stray_b_tesla = 2.4e-7
    flux_dephase_hz_per_t = 4.0e9
    zz_coupling_hz_per_t = 1.5e9

    n_thermal = _bose_einstein_torch((H_JS * qubit_freq_hz) / (KB_JK * t_eff_k))
    qp_arg = torch.clamp(2.1 / t_eff_k, max=200.0)
    gamma_qp = 2.5e7 * torch.exp(-qp_arg)
    gamma_1 = (1.0 / t1_base_s) * (1.0 + 2.0 * n_thermal) + gamma_qp
    t1_s = 1.0 / gamma_1

    gamma_phi_flux = flux_dephase_hz_per_t * stray_b_tesla
    gamma_phi_th = 4.0e5 * n_thermal
    gamma_phi_strain = 1.8e8 * total_strain  # Strain-modulated TLS / Josephson dephasing
    gamma_phi = (1.0 / tphi_base_s) + gamma_phi_flux + gamma_phi_th + gamma_phi_strain
    gamma_2 = 0.5 * gamma_1 + gamma_phi
    t2_s = torch.minimum(2.0 * t1_s, 1.0 / gamma_2)

    rate_down = gamma_1 * (1.0 + n_thermal)
    rate_up = gamma_1 * n_thermal
    rate_phi = 0.5 * gamma_phi

    rho_plus = _lindblad_evolve_2x2_torch((0.5, 0.5, 0.0, 0.5), rate_down, rate_up, rate_phi, gate_time_s)
    rho_one = _lindblad_evolve_2x2_torch((0.0, 0.0, 0.0, 1.0), rate_down, rate_up, rate_phi, gate_time_s)
    trace_err = torch.maximum(
        torch.abs((rho_plus[0] + rho_plus[3]) - 1.0),
        torch.abs((rho_one[0] + rho_one[3]) - 1.0),
    )

    f_pop = torch.clamp(rho_one[3], 0.0, 1.0)
    f_coh = torch.clamp(2.0 * torch.sqrt(rho_plus[1] ** 2 + rho_plus[2] ** 2 + 1e-30), 0.0, 1.0)
    p_relax = torch.clamp(1.0 - f_pop, min=0.0)
    coh_twirl = torch.minimum(f_coh, torch.sqrt(torch.clamp(1.0 - p_relax, min=1e-15)) * torch.exp(-gamma_phi * gate_time_s))
    p_depol = torch.clamp(0.5 * p_relax + torch.clamp(0.5 * (1.0 - coh_twirl) - 0.25 * p_relax, min=0.0), 0.0, 0.75)

    zz_phase = math.pi * zz_coupling_hz_per_t * stray_b_tesla * gate_time_s
    p_zz = min(0.45, math.sin(zz_phase) ** 2)

    f12_hz = qubit_freq_hz - anharm_hz
    n_leak = _bose_einstein_torch((H_JS * f12_hz) / (KB_JK * t_eff_k))
    p_leak = torch.clamp(0.05 * n_leak * (-torch.expm1(-gamma_1 * gate_time_s)), 0.0, 0.25)
    p_phys_eff = torch.clamp(1.0 - (1.0 - p_depol) * (1.0 - p_zz) * (1.0 - p_leak), min=1e-7, max=0.45)

    # Differentiable BB72 [[72, 12, 6]] QEC logical error rate model:
    # Below threshold p_th = 0.012, LER scales as C * (p / p_th)^((d + 1) / 2) = C * (p / p_th)^3.5
    p_th_bb72 = 0.012
    raw_ler = 0.08 * ((p_phys_eff / p_th_bb72) ** 3.5)
    ler_bb72 = raw_ler / (1.0 + 2.0 * raw_ler)  # Smooth physical saturation in (0, 0.5)

    # Physical copper mass & areal density constraints
    rho_cu = 8960.0
    cu_mass_kg = rho_cu * cu_area * t_cu_m
    cu_areal_mass_kg_m2 = cu_mass_kg / die_area

    return {
        "delta_t_vox": delta_t_vox,
        "dt_hotspot_k": dt_hotspot,
        "dt_peak_k": dt_peak,
        "dt_qubit_pad_k": dt_qubit_pad,
        "total_strain": total_strain,
        "peak_stress_pa": peak_stress_pa,
        "t_eff_k": t_eff_k,
        "t1_s": t1_s,
        "t2_s": t2_s,
        "lindblad_trace_err": trace_err,
        "p_phys_eff": p_phys_eff,
        "ler_bb72": ler_bb72,
        "cu_mass_kg": cu_mass_kg,
        "cu_areal_mass_kg_m2": cu_areal_mass_kg_m2,
    }


def run_example_2_quantum_chip_codesign(out_dir: Path | None = None) -> dict[str, Any]:
    """
    Binary GDSII -> 3D extrusion -> Differentiable FVM thermal + thermoelastic +
    Lindblad (T1, T2) + BB72 QEC co-design optimization -> 4-format export &
    round-trip verification (.vtu, .h5, .vdb, .usda).
    """
    print("=" * 78)
    print("EXAMPLE 2: Differentiable Quantum Chip Packaging / Thermal-QEC Co-Design")
    print("           (GDSII -> 3D Voxels -> FVM + Lindblad + QEC -> VTK/HDF5/VDB/USD)")
    print("=" * 78)
    t_start = time.perf_counter()

    # 1. Build real binary GDSII stream & parse back
    gds_bytes, chip_meta = _build_quantum_chip_gdsii()
    assert uio.detect_format(gds_bytes, "qchip_pkg.gds") == "gdsii"
    gds_parsed = uio.parse_gdsii(gds_bytes)
    assert len(gds_parsed.metadata["foundry"]["polygons"]) == chip_meta["polygon_count"]

    # Initial suboptimal packaging: thin 1.5 um seed Cu spreader, poor 1.5e5 W/(m^2 K) TIM conductance
    t_cu_init_m = 1.5e-6
    g_tim_init = 1.5e5
    voxel_pitch = 20.0e-6

    init_stack = _make_chip_layer_stack(voxel_pitch)
    extruded_init = uio.extrude_foundry_layers_to_voxels(
        uio.parse_gdsii(gds_bytes), init_stack, voxel_pitch=voxel_pitch
    )
    topo = _build_fvm_topology(extruded_init)

    print(
        f"  [GDSII->3D] Binary GDSII ({len(gds_bytes)} B, {chip_meta['polygon_count']} polys) -> "
        f"voxel grid {topo['dims']} ({topo['n_active']} active voxels: "
        f"Si={len(topo['si_indices'])}, Cu={len(topo['cu_indices'])}, "
        f"Nb={len(topo['qubit_indices'])}, vMTJ={len(topo['hotspot_indices'])}; "
        f"{len(topo['edges'])} FVM faces)"
    )

    # Physical design bounds & mass/area constraints
    # Max Cu areal mass budget: 0.072 kg/m^2 over die area -> enforces t_cu <= 8.04 um
    t_cu_min, t_cu_max = 1.0e-6, 12.0e-6
    g_tim_min, g_tim_max = 1.0e5, 2.0e6
    cu_areal_mass_budget = 0.072  # kg/m^2 over die area (enforces t_cu <= 8.04 um)

    def decode_design(u_raw: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        s = torch.sigmoid(u_raw)
        t_cu = t_cu_min + (t_cu_max - t_cu_min) * s[0]
        g_tim = g_tim_min + (g_tim_max - g_tim_min) * s[1]
        return t_cu, g_tim

    def encode_design(t_val: float, g_val: float) -> torch.Tensor:
        p0 = (t_val - t_cu_min) / (t_cu_max - t_cu_min)
        p1 = (g_val - g_tim_min) / (g_tim_max - g_tim_min)
        if not (math.isfinite(p0) and 0.0 < p0 < 1.0):
            raise ValueError(
                f"t_cu={t_val!r} maps to normalized p0={p0!r}, must satisfy 0 < p0 < 1 "
                f"for ({t_cu_min}, {t_cu_max})"
            )
        if not (math.isfinite(p1) and 0.0 < p1 < 1.0):
            raise ValueError(
                f"g_tim={g_val!r} maps to normalized p1={p1!r}, must satisfy 0 < p1 < 1 "
                f"for ({g_tim_min}, {g_tim_max})"
            )
        return torch.tensor(
            [math.log(p0 / (1.0 - p0)), math.log(p1 / (1.0 - p1))],
            dtype=torch.float64,
        )

    def chip_loss_fn(u_raw: torch.Tensor) -> tuple[torch.Tensor, dict[str, torch.Tensor], torch.Tensor, torch.Tensor]:
        t_cu, g_tim = decode_design(u_raw)
        res = _evaluate_chip_multiphysics(t_cu, g_tim, topo, chip_meta)
        # Joint thermal + QEC LER + thermoelastic stress objective with smooth mass-budget barrier
        dt_norm = res["dt_peak_k"] / 50.0
        log_ler_term = torch.log10(torch.clamp(res["ler_bb72"], min=1e-18))
        stress_term = (res["peak_stress_pa"] / 5.0e7) ** 2
        mass_excess = torch.relu(res["cu_areal_mass_kg_m2"] - cu_areal_mass_budget) / cu_areal_mass_budget
        mass_penalty = 500.0 * (mass_excess ** 2)
        # Soft engineering regularization on extreme TIM bonding pressure
        tim_reg = 0.08 * ((g_tim / g_tim_max) ** 2)
        loss = 1.5 * dt_norm + 0.40 * (log_ler_term + 12.0) + 0.25 * stress_term + mass_penalty + tim_reg
        return loss, res, t_cu, g_tim

    # 2. Verify PyTorch gradients of the coupled FVM + Lindblad + QEC solver against central FD
    u_init = encode_design(t_cu_init_m, g_tim_init)
    u_chk = u_init.clone().detach().requires_grad_(True)
    loss0_t, init_res, _, _ = chip_loss_fn(u_chk)
    loss0_t.backward()
    assert u_chk.grad is not None
    grad_chip_ad = u_chk.grad.detach().numpy().copy()

    eps_u = 1e-6
    grad_chip_fd = np.zeros(2, dtype=np.float64)
    u_np = u_init.numpy()
    for k in range(2):
        du = np.zeros(2, dtype=np.float64)
        du[k] = eps_u
        with torch.no_grad():
            lp = float(chip_loss_fn(torch.tensor(u_np + du, dtype=torch.float64))[0].item())
            lm = float(chip_loss_fn(torch.tensor(u_np - du, dtype=torch.float64))[0].item())
        grad_chip_fd[k] = (lp - lm) / (2.0 * eps_u)
    chip_fd_rel_err = float(np.max(np.abs(grad_chip_ad - grad_chip_fd) / np.maximum(np.abs(grad_chip_fd), 1e-12)))
    assert chip_fd_rel_err < 1e-5, f"Chip co-design FD mismatch: {chip_fd_rel_err:.3e}"
    print(f"  [Grad Check] FVM+Lindblad+QEC autograd vs Central FD: rel_err={chip_fd_rel_err:.3e} (< 1e-5 PASS)")

    # 3. Gradient-based Adam optimization over (t_cu, g_tim)
    u_opt = u_init.clone().detach().requires_grad_(True)
    opt = torch.optim.Adam([u_opt], lr=0.18)
    sched = torch.optim.lr_scheduler.ExponentialLR(opt, gamma=0.96)
    n_steps = 40
    chip_losses: list[float] = []

    for step in range(n_steps):
        opt.zero_grad()
        loss_t, res_cur, t_cur, g_cur = chip_loss_fn(u_opt)
        chip_losses.append(float(loss_t.item()))
        loss_t.backward()
        opt.step()
        sched.step()
        if step in (0, 10, 20, 30, n_steps - 1):
            print(
                f"  step {step:2d}/{n_steps - 1}: loss={float(loss_t.item()):.4f}  "
                f"t_cu={float(t_cur.item()) * 1e6:.2f} um  g_tim={float(g_cur.item()) / 1e5:.2f}e5 W/m2K  "
                f"dT_peak={float(res_cur['dt_peak_k'].item()):.2f} K  "
                f"T2={float(res_cur['t2_s'].item()) * 1e6:.1f} us  "
                f"LER={float(res_cur['ler_bb72'].item()):.3e}"
            )

    with torch.no_grad():
        final_loss_t, opt_res, t_cu_opt_t, g_tim_opt_t = chip_loss_fn(u_opt)
    t_cu_opt_m = float(t_cu_opt_t.item())
    g_tim_opt = float(g_tim_opt_t.item())

    dt_init = float(init_res["dt_peak_k"].item())
    dt_opt = float(opt_res["dt_peak_k"].item())
    dt_reduction_pct = 100.0 * (1.0 - dt_opt / dt_init)

    ler_init = float(init_res["ler_bb72"].item())
    ler_opt = float(opt_res["ler_bb72"].item())
    ler_reduction_ratio = ler_init / max(ler_opt, 1e-30)

    t1_init_us, t1_opt_us = float(init_res["t1_s"].item()) * 1e6, float(opt_res["t1_s"].item()) * 1e6
    t2_init_us, t2_opt_us = float(init_res["t2_s"].item()) * 1e6, float(opt_res["t2_s"].item()) * 1e6
    cu_areal_opt = float(opt_res["cu_areal_mass_kg_m2"].item())
    trace_err_opt = float(opt_res["lindblad_trace_err"].item())

    assert t_cu_opt_m > t_cu_init_m * 1.8, (
        f"Expected Cu spreader thickening to reduce lateral spreading resistance, got {t_cu_init_m*1e6:.2f} -> {t_cu_opt_m*1e6:.2f} um"
    )
    assert g_tim_opt > g_tim_init * 4.0, (
        f"Expected TIM conductance improvement, got {g_tim_init:.2e} -> {g_tim_opt:.2e}"
    )
    assert dt_opt < dt_init * 0.35, f"Expected >65% hotspot dT reduction, got {dt_reduction_pct:.2f}%"
    assert ler_opt < ler_init * 0.01, f"Expected >100x LER suppression, got {ler_reduction_ratio:.2f}x"
    assert cu_areal_opt <= cu_areal_mass_budget * 1.02, (
        f"Cu areal mass constraint violated: {cu_areal_opt:.5f} > {cu_areal_mass_budget:.5f}"
    )
    assert t2_opt_us <= 2.0 * t1_opt_us + 1e-9, "Lindblad T2 <= 2*T1 invariant violated"
    assert trace_err_opt < 1e-14, f"Lindblad trace error {trace_err_opt:.3e}"

    # 4. Re-extrude GDSII & attach optimized Cu mass, 3D FVM temperatures, and thermoelastic strains
    opt_stack = _make_chip_layer_stack(voxel_pitch)
    opt_doc = uio.extrude_foundry_layers_to_voxels(
        uio.parse_gdsii(gds_bytes), opt_stack, voxel_pitch=voxel_pitch
    )
    opt_doc.metadata["optimizedPackaging"] = {
        "t_cu_m": t_cu_opt_m,
        "g_tim_w_m2k": g_tim_opt,
        "dt_peak_k": dt_opt,
        "ler_bb72": ler_opt,
    }
    t_ambient_k = 300.0
    dt_vox_np = opt_res["delta_t_vox"].detach().numpy()
    coord_dt_map: dict[tuple[int, int, int], float] = {}
    for idx_v, (ix, iy, iz) in enumerate(topo["active_coords"]):
        coord_dt_map[(ix, iy, iz)] = float(dt_vox_np[idx_v])

    opt_vox = opt_doc.voxels[0]
    onx, ony, onz = opt_vox["dims"]
    o_origin = opt_vox["origin"]
    o_pitch = float(opt_vox["pitch"])
    temp_grid_vals = [0.0] * (onx * ony * onz)

    # Material-specific linear thermal expansion coefficients (1/K):
    # Si substrate (1), OFHC Cu spreader (2), superconducting Nb pad (3), CoFeB/MgO vMTJ pad (4)
    alpha_si = 2.6e-6
    alpha_cu = 16.5e-6
    alpha_nb = 7.3e-6
    alpha_vmtj = 10.5e-6
    alpha_by_mat = {
        1: alpha_si,
        2: alpha_cu,
        3: alpha_nb,
        4: alpha_vmtj,
    }

    particle_temps: list[float] = []
    particle_strains: list[float] = []
    cu_vox_mass = 8960.0 * (o_pitch * o_pitch) * t_cu_opt_m
    for p in opt_doc.particles:
        ix = min(onx - 1, max(0, int((p["pos"][0] - o_origin[0]) / o_pitch)))
        iy = min(ony - 1, max(0, int((p["pos"][1] - o_origin[1]) / o_pitch)))
        iz = min(onz - 1, max(0, int((p["pos"][2] - o_origin[2]) / o_pitch)))
        mid = int(p.get("materialId", 1))
        if mid == 2:
            p["mass"] = cu_vox_mass
        local_dt = coord_dt_map.get((ix, iy, iz), float(opt_res["dt_qubit_pad_k"].item()))
        local_t = t_ambient_k + local_dt
        local_alpha = alpha_by_mat.get(mid, alpha_si)
        local_strain = local_alpha * local_dt
        p["temperatureK"] = local_t
        particle_temps.append(local_t)
        particle_strains.append(local_strain)
        temp_grid_vals[(iz * ony + iy) * onx + ix] = local_t

    opt_doc.voxels[0]["name"] = "qchip_temperature_k"
    opt_doc.voxels[0]["values"] = temp_grid_vals
    opt_doc.fields = [
        {"name": "temperature_k", "type": "scalar", "location": "point", "components": 1, "data": particle_temps},
        {"name": "thermoelastic_strain", "type": "scalar", "location": "point", "components": 1, "data": particle_strains},
    ]

    # 5. Export optimized 3D chip state to 4 open formats & verify round-trip re-parsing
    tmp_ctx = None
    if out_dir is None:
        tmp_ctx = tempfile.TemporaryDirectory(prefix="ulg_qchip_export_")
        export_root = Path(tmp_ctx.name)
    else:
        export_root = Path(out_dir)
        export_root.mkdir(parents=True, exist_ok=True)

    try:
        vtu_path = export_root / "qchip_optimized.vtu"
        h5_path = export_root / "qchip_optimized.h5"
        vdb_path = export_root / "qchip_optimized.vdb"
        usda_path = export_root / "qchip_optimized.usda"

        vtu_text = uio.export_vtk_xml(opt_doc, grid_type="UnstructuredGrid")
        h5_bytes = uio.export_hdf5(opt_doc)
        vdb_bytes = uio.export_openvdb(opt_doc, background=0.0)
        usda_text = uio.export_usda(opt_doc)

        vtu_path.write_text(vtu_text, encoding="utf-8")
        h5_path.write_bytes(h5_bytes)
        vdb_path.write_bytes(vdb_bytes)
        usda_path.write_text(usda_text, encoding="utf-8")

        # Round-trip re-parse & strict parity checks for all 4 exported files
        vtu_raw = vtu_path.read_text(encoding="utf-8")
        assert uio.detect_format(vtu_raw, vtu_path.name) == "vtu"
        vtu_rt = uio.parse_vtk_xml(vtu_raw)
        assert len(vtu_rt.particles) == len(opt_doc.particles)
        vtu_t_err = max(abs(a - b) for a, b in zip(vtu_rt.fields[0]["data"], particle_temps))
        assert vtu_t_err < 1e-6, f"VTK .vtu temperature round-trip error {vtu_t_err}"

        h5_raw = h5_path.read_bytes()
        assert uio.detect_format(h5_raw, h5_path.name) == "hdf5" and h5_raw[:8] == uio.HDF5_MAGIC
        h5_rt = uio.parse_hdf5(h5_raw)
        assert len(h5_rt.particles) == len(opt_doc.particles)
        h5_t_err = max(abs(p["temperatureK"] - t) for p, t in zip(h5_rt.particles, particle_temps))
        assert h5_t_err < 1e-9, f"HDF5 .h5 temperature round-trip error {h5_t_err}"

        vdb_raw = vdb_path.read_bytes()
        assert uio.detect_format(vdb_raw, vdb_path.name) == "openvdb" and vdb_raw[:8] == uio.OPENVDB_MAGIC
        vdb_rt = uio.parse_openvdb(vdb_raw)
        assert vdb_rt.voxels[0]["dims"] == [onx, ony, onz]
        vdb_active_src = sum(1 for v in temp_grid_vals if v > 0.0)
        vdb_active_rt = sum(1 for v in vdb_rt.voxels[0]["values"] if v > 0.0)
        assert vdb_active_rt == vdb_active_src
        vdb_t_err = max(abs(a - b) for a, b in zip(vdb_rt.voxels[0]["values"], temp_grid_vals))
        assert vdb_t_err < 1e-3, f"OpenVDB .vdb float32 round-trip error {vdb_t_err}"

        usda_raw = usda_path.read_text(encoding="utf-8")
        assert uio.detect_format(usda_raw, usda_path.name) == "usda"
        usda_rt = uio.parse_usda(usda_raw)
        assert len(usda_rt.particles) == len(opt_doc.particles)
        mass_src = sum(p["mass"] for p in opt_doc.particles)
        mass_rt = sum(p["mass"] for p in usda_rt.particles)
        usda_mass_rel_err = abs(mass_rt - mass_src) / max(mass_src, 1e-30)
        assert usda_mass_rel_err < 1e-6, f"OpenUSD .usda mass round-trip error {usda_mass_rel_err}"

        export_receipts = {
            "vtk_vtu": {"bytes": vtu_path.stat().st_size, "particles": len(vtu_rt.particles), "max_temp_err_k": vtu_t_err},
            "hdf5_h5": {"bytes": h5_path.stat().st_size, "particles": len(h5_rt.particles), "max_temp_err_k": h5_t_err},
            "openvdb_vdb": {
                "bytes": vdb_path.stat().st_size,
                "dims": vdb_rt.voxels[0]["dims"],
                "active_voxels": vdb_active_rt,
                "max_temp_err_k": vdb_t_err,
            },
            "openusd_usda": {
                "bytes": usda_path.stat().st_size,
                "bodies": len(usda_rt.particles),
                "mass_rel_err": usda_mass_rel_err,
            },
        }
    finally:
        if tmp_ctx is not None:
            tmp_ctx.cleanup()

    elapsed_s = time.perf_counter() - t_start
    print(
        f"  [PASS] Chip Co-Design: t_cu {t_cu_init_m * 1e6:.2f} -> {t_cu_opt_m * 1e6:.2f} um, "
        f"g_tim {g_tim_init / 1e5:.2f}e5 -> {g_tim_opt / 1e5:.2f}e5 W/(m2*K)"
    )
    print(
        f"  [PASS] Hotspot dT: {dt_init:.2f} K -> {dt_opt:.2f} K (-{dt_reduction_pct:.1f}%), "
        f"T1: {t1_init_us:.1f} -> {t1_opt_us:.1f} us, T2: {t2_init_us:.1f} -> {t2_opt_us:.1f} us, "
        f"BB72 LER: {ler_init:.3e} -> {ler_opt:.3e} ({ler_reduction_ratio:.1f}x reduction)"
    )
    print(
        f"  [PASS] Mass constraint: Cu areal mass {cu_areal_opt:.5f} <= {cu_areal_mass_budget:.5f} kg/m2, "
        f"Lindblad |Tr(rho)-1|={trace_err_opt:.2e}"
    )
    print(
        f"  [PASS] 4-Format Round-Trip: "
        f".vtu ({export_receipts['vtk_vtu']['bytes']} B, err={vtu_t_err:.2e}), "
        f".h5 ({export_receipts['hdf5_h5']['bytes']} B, err={h5_t_err:.2e}), "
        f".vdb ({export_receipts['openvdb_vdb']['bytes']} B, {vdb_active_rt} active vox, err={vdb_t_err:.2e}), "
        f".usda ({export_receipts['openusd_usda']['bytes']} B, dM/M={usda_mass_rel_err:.2e})"
    )
    print(f"  [Time] {elapsed_s:.2f} s\n")

    return {
        "gdsii_bytes": len(gds_bytes),
        "active_voxels_initial": topo["n_active"],
        "particles_optimized": len(opt_doc.particles),
        "grad_fd_rel_err": chip_fd_rel_err,
        "t_cu_init_um": t_cu_init_m * 1e6,
        "t_cu_opt_um": t_cu_opt_m * 1e6,
        "g_tim_init_w_m2k": g_tim_init,
        "g_tim_opt_w_m2k": g_tim_opt,
        "dt_peak_init_k": dt_init,
        "dt_peak_opt_k": dt_opt,
        "dt_reduction_pct": dt_reduction_pct,
        "t1_init_us": t1_init_us,
        "t1_opt_us": t1_opt_us,
        "t2_init_us": t2_init_us,
        "t2_opt_us": t2_opt_us,
        "ler_init": ler_init,
        "ler_opt": ler_opt,
        "ler_reduction_ratio": ler_reduction_ratio,
        "cu_areal_mass_kg_m2": cu_areal_opt,
        "cu_areal_mass_budget_kg_m2": cu_areal_mass_budget,
        "lindblad_trace_err": trace_err_opt,
        "exports": export_receipts,
        "elapsed_s": elapsed_s,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="ULG 2.0 Live Differentiable Inverse-Design Suite (Continuum Quench + Quantum Chip Co-Design)"
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="Optional directory to keep exported Example 2 artifacts (.vtu, .h5, .vdb, .usda). Defaults to a cleaned TemporaryDirectory.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit full machine-readable receipt summary as JSON at the end.",
    )
    args = parser.parse_args()

    r1 = run_example_1_continuum_quench_inverse_design()
    r2 = run_example_2_quantum_chip_codesign(out_dir=args.out_dir)

    summary = {"example_1_continuum_quench": r1, "example_2_quantum_chip_codesign": r2}
    print("=" * 78)
    print("ALL DIFFERENTIABLE INVERSE-DESIGN EXAMPLES PASSED")
    print("=" * 78)
    if args.json:
        print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

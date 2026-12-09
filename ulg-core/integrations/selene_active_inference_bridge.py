#!/usr/bin/env python3
"""ULG 2.0 <-> Selene Active-Inference World-Model Bridge.

Imports and re-exports Selene's Layers 3-6 `WorldModelEpisode` bridge from
`Selene/.worktrees/feat-ulg2-world-model/src/world_model/ulg2_active_inference_bridge.py`
(configurable via `SELENE_WORLD_MODEL_ROOT`), verifies live CPU f64 + Metal GPU
counterfactual Expected Free Energy planning & reverse-mode adjoint gradient
descent against `libulg_core.dylib`, and runs Selene's `run_selene_c99_abi_gate.py`.
"""

from __future__ import annotations

import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path
from types import ModuleType
from typing import Any


def resolve_selene_world_model_root(
    explicit_root: str | Path | None = None,
) -> Path:
    """Locate the Selene worktree containing `src/world_model/ulg2_active_inference_bridge.py`."""
    candidates: list[Path] = []
    if explicit_root is not None:
        candidates.append(Path(explicit_root))
    env_root = os.environ.get("SELENE_WORLD_MODEL_ROOT")
    if env_root:
        candidates.append(Path(env_root))
    candidates.extend(
        [
            Path("/Users/tyr/Desktop/Selene"),
            Path("/Users/tyr/Desktop/Selene/.worktrees/feat-ulg2-world-model"),
        ]
    )
    for cand in candidates:
        if (cand / "src" / "world_model" / "ulg2_active_inference_bridge.py").is_file():
            return cand.resolve()
    raise FileNotFoundError(
        "Selene ulg2_active_inference_bridge.py not found; searched: "
        + ", ".join(str(c) for c in candidates)
    )


def _load_selene_bridge_module(
    selene_root: str | Path | None = None,
) -> tuple[ModuleType, Path]:
    root = resolve_selene_world_model_root(selene_root)
    mod_path = root / "src" / "world_model" / "ulg2_active_inference_bridge.py"
    spec = importlib.util.spec_from_file_location("selene_ulg2_world_model_bridge", mod_path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Unable to load Selene bridge spec from {mod_path}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module, root


_SELENE_MOD, SELENE_WORLD_MODEL_ROOT = _load_selene_bridge_module()

# Re-export canonical Selene Layers 3-6 World-Model API
ActionTrajectory = _SELENE_MOD.ActionTrajectory
AdjointOptimizationResult = _SELENE_MOD.AdjointOptimizationResult
ConservationAudit = _SELENE_MOD.ConservationAudit
CounterfactualRollout = _SELENE_MOD.CounterfactualRollout
ExpectedFreeEnergyDecomposition = _SELENE_MOD.ExpectedFreeEnergyDecomposition
GoalPrior = _SELENE_MOD.GoalPrior
SpatialFieldObservation = _SELENE_MOD.SpatialFieldObservation
WorldModelEpisode = _SELENE_MOD.WorldModelEpisode
resolve_ulg_sdk_paths = _SELENE_MOD.resolve_ulg_sdk_paths
run_live_world_model_verification = _SELENE_MOD.run_live_world_model_verification


def run_selene_c99_abi_gate(
    *,
    selene_root: Path | None = None,
    lib_path: str | Path | None = None,
) -> dict[str, Any]:
    """Execute Selene's production C99 ABI gate (including additive ULG 2.0 gate)."""
    root = selene_root or SELENE_WORLD_MODEL_ROOT
    gate_script = root / "scripts" / "run_selene_c99_abi_gate.py"
    if not gate_script.is_file():
        raise FileNotFoundError(f"Selene C99 ABI gate script missing: {gate_script}")
    resolved_lib, _ = resolve_ulg_sdk_paths(lib_path)
    env = dict(os.environ)
    env["ULG_CORE_LIB"] = str(resolved_lib)
    proc = subprocess.run(
        [sys.executable, str(gate_script)],
        cwd=str(root),
        env=env,
        capture_output=True,
        text=True,
        timeout=180,
    )
    if proc.returncode != 0:
        raise RuntimeError(
            f"Selene C99 ABI gate failed (rc={proc.returncode}):\n"
            f"stdout:\n{proc.stdout}\nstderr:\n{proc.stderr}"
        )
    return json.loads(proc.stdout)


def run_full_selene_integration_check(
    *, lib_path: str | Path | None = None
) -> dict[str, Any]:
    """Run both Selene's C99 ABI gate and live Layers 3-6 WorldModelEpisode check."""
    resolved_lib, _ = resolve_ulg_sdk_paths(lib_path)
    c99_gate = run_selene_c99_abi_gate(lib_path=resolved_lib)
    wm_report = run_live_world_model_verification(lib_path=resolved_lib)

    ulg_gate_entries = [
        r for r in c99_gate.get("results", []) if r.get("name") == "test_ulg2_world_c99_abi"
    ]
    ulg_gate_ok = len(ulg_gate_entries) == 1 and bool(ulg_gate_entries[0].get("ok"))

    return {
        "schema": "ulg.selene_integration_receipt.v1",
        "ok": bool(c99_gate.get("ok")) and ulg_gate_ok and bool(wm_report.get("ok")),
        "selene_worktree": str(SELENE_WORLD_MODEL_ROOT),
        "libulg_core_path": str(resolved_lib),
        "c99_abi_gate": {
            "ok": c99_gate.get("ok"),
            "passed": c99_gate.get("passed"),
            "total": c99_gate.get("total"),
            "receipt_sha256": c99_gate.get("receipt_sha256"),
            "ulg2_probe": ulg_gate_entries[0] if ulg_gate_entries else None,
        },
        "world_model_episode": wm_report,
    }


def main() -> int:
    receipt = run_full_selene_integration_check()
    sys.stdout.write(json.dumps(receipt, indent=2, sort_keys=True) + "\n")
    return 0 if receipt["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

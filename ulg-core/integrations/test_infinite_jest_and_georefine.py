"""End-to-End Python Verification Suite for Infinite Jest 6-Pass Native Rendering +
qLLM / GeoRefine (`attention`) World-Model Trajectory Census Integration.
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import infiniteJestMultipassAdapter as ij_adapter
import qllmGeorefineAdapter as qg_adapter

def _resolve_sibling(env_key: str, repo_name: str, wt_name: str, probe_rel: str) -> Path:
    env_val = os.environ.get(env_key)
    if env_val and Path(env_val).is_dir():
        return Path(env_val)
    ulg_root = HERE.parents[1]
    desktop = ulg_root.parents[2] if ulg_root.parent.name == ".worktrees" else ulg_root.parent
    candidates = [
        desktop / repo_name,
        desktop / repo_name / ".worktrees" / wt_name,
        Path("/Users/tyr/Desktop") / repo_name,
        Path("/Users/tyr/Desktop") / repo_name / ".worktrees" / wt_name,
    ]
    for cand in candidates:
        if (cand / probe_rel).exists():
            return cand
    return candidates[0]


IJ_WORKTREE = _resolve_sibling(
    "INFINITE_JEST_ROOT",
    "infinite_jest",
    "feat-ulg2-multipass-bridge",
    "studio_pipeline/ulg_multipass_bridge.py",
)
ATT_WORKTREE = _resolve_sibling(
    "ATTENTION_ROOT",
    "attention",
    "feat-ulg2-georefine-census",
    "tests/test_ulg2_georefine_census.py",
)


def test_infinite_jest_live_native_six_pass_and_h3_conditioning() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        out_dir = Path(tmp) / "ulg2_passes"
        manifest = ij_adapter.render_ulg2_multipass_to_manifest(
            out_dir,
            frame=5,
            resolution=(96, 54),
        )
        assert manifest["schema"] == "infinite_jest.blender_pass_manifest.v1"
        assert manifest["provider"] == "ulg2_physics"
        assert manifest["render_stats"]["hit_pixels"] > 0

        for pass_name in ij_adapter.ULG2_PASS_NAMES:
            p = Path(manifest["passes"][pass_name])
            assert p.is_file() and p.stat().st_size > 0, f"missing or empty pass: {pass_name}"
            assert pass_name in manifest["pass_digests"]
        png_path = Path(manifest["keyframe_image"])
        assert png_path.read_bytes().startswith(b"\x89PNG"), "beauty PNG must carry valid PNG signature"

        # Feed live manifest directly into Infinite Jest's H3NativeVideoProvider!
        if str(IJ_WORKTREE) not in sys.path:
            sys.path.insert(0, str(IJ_WORKTREE))
        from studio_pipeline.h3_native_provider import H3NativeProfile, H3NativeVideoProvider

        staged_dir = Path(tmp) / "h3_staged"
        profile = H3NativeProfile(
            profile_id="h3_fl2va_e2e_ulg2",
            base_url="http://127.0.0.1:8000",
            allowed_hosts=("127.0.0.1",),
            endpoint_profile="h3_native_private",
            model_id="MiniMax-Hailuo-H3",
            model_revision="e2e-rev",
            task="fl2va",
            request_template={
                "task": "fl2va",
                "prompt": "",
                "duration": 5.0,
                "target": {"short_edge": 720},
                "conditions": [],
            },
            input_bindings={
                "prompt": {"path": "prompt"},
                "duration": {"path": "duration", "minimum": 4.0, "maximum": 15.0},
            },
            condition_bindings={
                "reference_image": {"type": "image", "role": "keyframe", "frame_index": 0, "required": True},
            },
            staged_input_dir=staged_dir.as_posix(),
            gpu_count=4,
            network_scope="airgapped",
            auth_mode="none",
        )
        h3 = H3NativeVideoProvider(profile=profile)
        conditioned = h3.load_ulg2_physics_conditioning(
            manifest,
            base_task={
                "task_id": "ulg2-e2e-shot-005",
                "inputs": {
                    "prompt": "Physical MPM iron-ice quench with multi-pass depth, normal, flow, density, acoustic cues",
                    "duration": 5.0,
                },
            },
            keyframe_slot="reference_image",
            stage_dir=staged_dir,
        )
        req = conditioned["durable_request"]
        assert req["mode"] == "first_last_frame_to_audio_video"
        assert len(req["payload"]["conditions"]) == 1
        assert req["payload"]["conditions"][0]["uri"].endswith("/ulg2_frame_0005_beauty.png")
        assert Path(conditioned["staged_keyframe"]).is_file()
        assert set(conditioned["physics_conditioning"]["passes"].keys()) == set(ij_adapter.ULG2_PASS_NAMES)

    print(
        f"[PASS] 1. Live libulg_view_native.dylib (hit_pixels={manifest['render_stats']['hit_pixels']}) -> "
        "6 passes + infinite_jest.blender_pass_manifest.v1 -> H3NativeVideoProvider conditioning verified"
    )


def test_qllm_and_georefine_census_roundtrip() -> None:
    # 1. Differentiable physics residuals & SI dimensional checks
    res, de0, de1 = qg_adapter.ulg_energy_residual(100.0, 100.25)
    assert abs(res - 0.0025) < 1e-12
    h = 1e-6
    fd0 = (qg_adapter.ulg_energy_residual(100.0 + h, 100.25)[0] - qg_adapter.ulg_energy_residual(100.0 - h, 100.25)[0]) / (2 * h)
    fd1 = (qg_adapter.ulg_energy_residual(100.0, 100.25 + h)[0] - qg_adapter.ulg_energy_residual(100.0, 100.25 - h)[0]) / (2 * h)
    assert abs(de0 - fd0) < 1e-9 and abs(de1 - fd1) < 1e-9

    p_res, grad6 = qg_adapter.ulg_momentum_residual((1.0, -2.0, 0.5), (4.0, 2.0, 0.5))
    assert abs(p_res - 5.0) < 1e-12
    assert abs(grad6[3] - 0.6) < 1e-12 and abs(grad6[4] - 0.8) < 1e-12

    assert qg_adapter.ulg_dimensional_check("12.5 J", "3.0 kg*m^2/s^2") is True
    assert qg_adapter.ulg_dimensional_check("100 Pa", "1.0 kg/m/s^2") is True
    assert qg_adapter.ulg_dimensional_check("12.5 J", "9.8 m/s^2") is False

    # 2. Export ULG 2.0 trajectory JSONL and ingest LIVE through GeoRefine _census_data
    with tempfile.TemporaryDirectory() as tmp:
        jsonl_path = qg_adapter.export_georefine_trajectory_jsonl(Path(tmp) / "ulg_traj.jsonl", count=48, seed=11)
        lines = [json.loads(ln) for ln in jsonl_path.read_text(encoding="utf-8").splitlines() if ln.strip()]
        assert len(lines) == 48

        if str(ATT_WORKTREE) not in sys.path:
            sys.path.insert(0, str(ATT_WORKTREE))
        prev_env = os.environ.get("ULG_TRAJECTORY_JSONL")
        os.environ["ULG_TRAJECTORY_JSONL"] = str(jsonl_path)
        try:
            import experiments.georefine._census_data as census_data

            assert "ulg_physics_trajectories" in census_data.available_domains()
            cal_sink: dict = {}
            eval_sink: dict = {}
            cal = census_data.load_domain_corpus(
                ["ulg_physics_trajectories"],
                tokens_per_domain=512,
                seed=11,
                split="calibration",
                allow_fallback=False,
                status_sink=cal_sink,
            )
            ev = census_data.load_domain_corpus(
                ["ulg_physics_trajectories"],
                tokens_per_domain=512,
                seed=11,
                split="eval",
                allow_fallback=False,
                status_sink=eval_sink,
            )
            assert not cal_sink["fallback_used"] and not eval_sink["fallback_used"]
            cal_set = set(cal["ulg_physics_trajectories"].split("\n\n"))
            eval_set = set(ev["ulg_physics_trajectories"].split("\n\n"))
            assert len(cal_set) > 0 and len(eval_set) > 0
            assert cal_set.isdisjoint(eval_set), "calibration and eval trajectories must be disjoint"
        finally:
            if prev_env is None:
                os.environ.pop("ULG_TRAJECTORY_JSONL", None)
            else:
                os.environ["ULG_TRAJECTORY_JSONL"] = prev_env

    print("[PASS] 2. qLLM physics residuals/SI checks + ULG JSONL -> GeoRefine ulg_physics_trajectories disjoint cal/eval verified")



def test_low16_python_adapter_bounds_and_compound_si() -> None:
    import math

    # 1. Compound & derived SI unit checking
    assert qg_adapter.ulg_dimensional_check("10 N*m", "10 J") is True
    assert qg_adapter.ulg_dimensional_check("5 W*s", "5 kg*m^2*s^-2") is True
    assert qg_adapter.ulg_dimensional_check("100 N/m^2", "100 Pa") is True
    assert qg_adapter.ulg_dimensional_check("20 J/s", "20 W") is True
    assert qg_adapter.ulg_dimensional_check("10 N*m", "10 N/m") is False

    # 2. ulg_momentum_residual enforces len == 3 and finiteness
    try:
        qg_adapter.ulg_momentum_residual((1.0, 2.0), (1.0, 2.0))
        raise AssertionError("Expected ValueError on 2D momentum vector")
    except ValueError:
        pass
    nan_norm, nan_grad = qg_adapter.ulg_momentum_residual((1.0, math.nan, 0.0), (1.0, 0.0, 0.0))
    assert math.isnan(nan_norm) and all(math.isnan(g) for g in nan_grad)

    # 3. generate_verified_trajectory_batch fails closed on NaN tolerance
    try:
        qg_adapter.generate_verified_trajectory_batch(count=4, max_rel_energy_drift=math.nan)
        raise AssertionError("Expected ValueError on NaN tolerance")
    except ValueError:
        pass

    # 4. infiniteJestMultipassAdapter rejects negative frame, out-of-range material_id & phase
    with tempfile.TemporaryDirectory() as tmp:
        for bad_kwargs in (
            {"frame": -1},
            {"particles": [{"position": [0, 0, 0], "material_id": 99}]},
            {"particles": [{"position": [0, 0, 0], "phase": -1}]},
            {"particles": [{"position": [0, 0, 0], "phase": 256}]},
        ):
            try:
                ij_adapter.render_ulg2_multipass_to_manifest(Path(tmp) / "bad", resolution=(32, 24), **bad_kwargs)
                raise AssertionError(f"Expected ValueError for {bad_kwargs}")
            except ValueError:
                pass
    print("[PASS] 3. LOW-16 adapter negative bounds, compound SI units, and NaN tolerance checks verified")

if __name__ == "__main__":
    test_infinite_jest_live_native_six_pass_and_h3_conditioning()
    test_qllm_and_georefine_census_roundtrip()
    test_low16_python_adapter_bounds_and_compound_si()
    print("\nALL INFINITE JEST + QLLM + GEOREFINE PYTHON INTEGRATION CHECKS PASSED!")

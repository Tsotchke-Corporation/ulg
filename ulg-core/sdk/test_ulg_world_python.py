#!/usr/bin/env python3
"""
Comprehensive Python SDK, Zero-Copy DLPack, Gymnasium Env, Batched Env,
and live stdio MCP JSON-RPC 2.0 test suite for `libulg_core`.
"""

from __future__ import annotations

import ctypes
import gc
import json
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

SDK_DIR = Path(__file__).resolve().parent
PYTHON_DIR = SDK_DIR / "python"
if str(PYTHON_DIR) not in sys.path:
    sys.path.insert(0, str(PYTHON_DIR))

import ulg_world  # noqa: E402
from ulg_world import (  # noqa: E402
    ULG_WORLD_ABI_VERSION,
    UlgAbiMismatchError,
    UlgBatchedWorldEnv,
    UlgConservationDriftError,
    UlgEnvelopeExitError,
    UlgInvalidArgError,
    UlgIOError,
    UlgWorld,
    UlgWorldConfig,
    UlgWorldEnv,
    load_libulg_core,
)


def _seed_world(w: UlgWorld, n: int = 8) -> None:
    row0 = w.get_material_row(0)
    cp0 = row0["thermo"][2]
    px, py, pz = [], [], []
    vx, vy, vz = [], [], []
    m, h, T, J = [], [], [], []
    for i in range(n):
        ix = i % 2
        iy = (i // 2) % 2
        iz = i // 4
        px.append(0.36 + 0.09 * ix + 0.013 * iy)
        py.append(0.38 + 0.08 * iy + 0.011 * iz)
        pz.append(0.40 + 0.07 * iz + 0.009 * ix)
        vx.append(0.25 * (ix - 0.5) + 0.15 * (iy - 0.5))
        vy.append(-0.20 * (iz - 0.5) + 0.12 * (ix - 0.5))
        vz.append(0.18 * (iy - 0.5))
        m.append(0.04 + 0.005 * (i % 3))
        ti = 320.0 + 120.0 * ix + 60.0 * iy + 30.0 * iz
        T.append(ti)
        h.append(cp0 * ti)
        J.append(0.994 + 0.003 * ix - 0.002 * iy + 0.001 * iz)
    w.set_particles(
        pos_x=px,
        pos_y=py,
        pos_z=pz,
        vel_x=vx,
        vel_y=vy,
        vel_z=vz,
        mass=m,
        enthalpy=h,
        temperature=T,
        J=J,
        material_id=[0] * n,
    )


def test_core_world_and_fail_closed_guards() -> None:
    lib = load_libulg_core()
    assert lib.ulg_world_abi_version() == ULG_WORLD_ABI_VERSION

    # ABI mismatch guard
    bad_cfg = UlgWorldConfig()
    lib.ulg_world_config_init(ctypes.byref(bad_cfg))
    bad_cfg.abi_version = 0x00010000
    try:
        UlgWorld(config=bad_cfg)
        raise AssertionError("Expected UlgAbiMismatchError")
    except UlgAbiMismatchError:
        pass

    with UlgWorld(max_particles=32, enable_moonlab_materials=True) as w:
        # Envelope exit guard
        try:
            w.set_particles(
                pos_x=[0.5], pos_y=[0.5], pos_z=[0.5],
                vel_x=[0.0], vel_y=[0.0], vel_z=[0.0],
                mass=[0.1], enthalpy=[1e5], temperature=[300.0], J=[-0.5],
            )
            raise AssertionError("Expected UlgEnvelopeExitError")
        except UlgEnvelopeExitError:
            pass

        _seed_world(w, 8)
        w.step(5e-7, substeps=2)
        rec = w.receipt()
        assert rec["moonlab_active"] is True
        assert 0.2 < rec["moonlab_dmft_z"] <= 1.0
        assert abs(rec["moonlab_qwz_chern"]) == 1
        assert rec["rlvr_pass"] is True
        assert len(rec["state_sha256"]) == 64

        # CoW fork & restore
        assert w.is_cow_shared() is False
        with w.fork() as f:
            assert w.is_cow_shared() is True
            assert f.is_cow_shared() is True
            assert f.receipt()["state_sha256"] == rec["state_sha256"]

            f.step(5e-7, substeps=2)
            assert w.is_cow_shared() is False
            assert f.is_cow_shared() is False
            assert w.receipt()["state_sha256"] == rec["state_sha256"]
            assert f.receipt()["state_sha256"] != rec["state_sha256"]

            f.restore(w)
            assert f.is_cow_shared() is True
            assert f.receipt()["state_sha256"] == rec["state_sha256"]

        # Checkpoint round-trip + tamper rejection
        with tempfile.TemporaryDirectory() as td:
            ckpt = Path(td) / "world_py.bin"
            w.checkpoint_save(ckpt)
            with UlgWorld.checkpoint_load(ckpt) as loaded:
                assert loaded.receipt()["state_sha256"] == rec["state_sha256"]
            data = bytearray(ckpt.read_bytes())
            data[100] ^= 0x55
            ckpt.write_bytes(bytes(data))
            try:
                UlgWorld.checkpoint_load(ckpt)
                raise AssertionError("Expected UlgIOError on tampered checkpoint")
            except UlgIOError:
                pass

    # SbNN surrogate strict conservation drift guard
    with UlgWorld(
        max_particles=32,
        enable_moonlab_materials=False,
        enable_sbnn_surrogate=True,
        strict_conservation_fail=True,
        surrogate_weight_scale=1.5,
        conservation_tol=1e-3,
    ) as ws:
        _seed_world(ws, 8)
        try:
            ws.step(5e-7, substeps=1)
            raise AssertionError("Expected UlgConservationDriftError")
        except UlgConservationDriftError:
            pass

    print("[PASS] Python 1. UlgWorld core, MoonLab, CoW fork/restore, checkpoint tamper & SbNN guards")


def test_dlpack_zero_copy() -> None:
    with UlgWorld(max_particles=32, enable_moonlab_materials=False) as w:
        _seed_world(w, 8)
        px_dl = w.dlpack("pos_x")
        mid_dl = w.dlpack("material_id")

        assert px_dl.__dlpack_device__() == (1, 0)
        assert mid_dl.__dlpack_device__() == (1, 0)

        # Raw DLManagedTensor C struct inspection via ctypes
        raw_px = px_dl.inspect_raw_dlpack()
        assert raw_px["data_ptr"] == px_dl.data_ptr and raw_px["data_ptr"] != 0
        assert raw_px["device_type"] == 1 and raw_px["device_id"] == 0
        assert raw_px["ndim"] == 1 and raw_px["shape"] == [8] and raw_px["strides"] == [1]
        assert raw_px["dtype_code"] == 2 and raw_px["dtype_bits"] == 64 and raw_px["dtype_lanes"] == 1
        assert raw_px["has_deleter"] is True and raw_px["has_manager_ctx"] is True

        raw_mid = mid_dl.inspect_raw_dlpack()
        assert raw_mid["dtype_code"] == 1 and raw_mid["dtype_bits"] == 32

        # Unconsumed capsule destructor hygiene check
        unconsumed = px_dl.__dlpack__()
        assert unconsumed is not None
        del unconsumed
        gc.collect()

        expected_x = w.get_particles()["pos_x"]
        orig_ptr = px_dl.data_ptr

        # NumPy zero-copy DLPack interop
        np_checked = False
        try:
            import numpy as np  # type: ignore

            arr = np.from_dlpack(px_dl)
            assert arr.dtype == np.float64 and arr.shape == (8,)
            assert arr.__array_interface__["data"][0] == orig_ptr, "NumPy DLPack must be zero-copy!"
            assert all(abs(float(arr[i]) - expected_x[i]) < 1e-15 for i in range(8))

            # CoW pin immutability: stepping world leaves NumPy zero-copy snapshot untouched
            w.step(5e-7, substeps=2)
            assert all(abs(float(arr[i]) - expected_x[i]) < 1e-15 for i in range(8))
            del arr
            gc.collect()
            np_checked = True
        except ImportError:
            pass

        # PyTorch zero-copy DLPack interop
        torch_checked = False
        try:
            import torch  # type: ignore

            cur_ptr = px_dl.data_ptr
            cur_x = w.get_particles()["pos_x"]
            t = torch.from_dlpack(px_dl)
            assert t.dtype == torch.float64 and tuple(t.shape) == (8,)
            assert int(t.data_ptr()) == cur_ptr, "PyTorch DLPack must be zero-copy!"
            assert all(abs(float(t[i]) - cur_x[i]) < 1e-15 for i in range(8))

            # CoW pin immutability across world step
            w.step(5e-7, substeps=2)
            assert all(abs(float(t[i]) - cur_x[i]) < 1e-15 for i in range(8))
            del t
            gc.collect()
            torch_checked = True
        except ImportError:
            pass

        print(
            f"[PASS] Python 2. Zero-copy DLPack v0.8/v1.0 capsule verified "
            f"(raw_ctypes=True, numpy={np_checked}, torch={torch_checked})"
        )


def test_h2_custom_lib_path_dlpack_and_fork() -> None:
    custom_lib_path = SDK_DIR / "libulg_core.dylib"
    saved_singleton = ulg_world._LIB_SINGLETON
    ulg_world._LIB_SINGLETON = None
    try:
        with UlgWorld(
            max_particles=16,
            enable_moonlab_materials=False,
            lib_path=custom_lib_path,
        ) as w:
            assert ulg_world._LIB_SINGLETON is None, "Custom lib_path must not populate _LIB_SINGLETON"
            _seed_world(w, 8)

            # H2: fork() must pass _lib=self._lib and NOT reload default singleton
            with w.fork() as f:
                assert f._lib is w._lib, "fork() must reuse parent's custom _lib handle"
                assert ulg_world._LIB_SINGLETON is None, "fork() must not load default _LIB_SINGLETON"
                assert w.is_cow_shared() is True and f.is_cow_shared() is True
            assert w.is_cow_shared() is False

            # H2: Unconsumed DLPack capsule must invoke DLManagedTensor.deleter directly even when _LIB_SINGLETON is None
            cap = w.dlpack("pos_x").__dlpack__()
            assert w.is_cow_shared() is True, "Exported DLPack capsule must pin CoW refcount"
            del cap
            gc.collect()
            assert w.is_cow_shared() is False, (
                "Unconsumed DLPack capsule destructor leaked pinned state when _LIB_SINGLETON is None"
            )
    finally:
        ulg_world._LIB_SINGLETON = saved_singleton

    print("[PASS] Python 2b. H2 custom lib_path fork() _lib propagation & unconsumed DLPack cleanup verified")


def test_h4_python_uint32_and_adjoint_guards() -> None:
    # Negative, overflowing, and bool c_uint32 values must raise UlgInvalidArgError
    for bad_u32 in (-1, 1 << 32, (1 << 32) + 7, True):
        try:
            UlgWorld(max_particles=bad_u32, enable_moonlab_materials=False)
            raise AssertionError(f"Expected UlgInvalidArgError for max_particles={bad_u32!r}")
        except UlgInvalidArgError:
            pass
        try:
            UlgWorld(grid_n=bad_u32, enable_moonlab_materials=False)
            raise AssertionError(f"Expected UlgInvalidArgError for grid_n={bad_u32!r}")
        except UlgInvalidArgError:
            pass

    with UlgWorld(max_particles=16, enable_moonlab_materials=False) as w:
        _seed_world(w, 8)
        for bad_u32 in (-1, 1 << 32, True):
            try:
                w.step(5e-7, substeps=bad_u32)
                raise AssertionError(f"Expected UlgInvalidArgError for substeps={bad_u32!r}")
            except UlgInvalidArgError:
                pass
            try:
                w.get_material_row(bad_u32)
                raise AssertionError(f"Expected UlgInvalidArgError for get_material_row({bad_u32!r})")
            except UlgInvalidArgError:
                pass
            try:
                w.set_material_params(bad_u32, 1e10, 1e9, 50.0)
                raise AssertionError(f"Expected UlgInvalidArgError for set_material_params({bad_u32!r})")
            except UlgInvalidArgError:
                pass
            try:
                w.set_particles(
                    pos_x=[0.5], pos_y=[0.5], pos_z=[0.5],
                    vel_x=[0.0], vel_y=[0.0], vel_z=[0.0],
                    mass=[0.1], enthalpy=[1e5], temperature=[300.0], J=[1.0],
                    material_id=[bad_u32],
                )
                raise AssertionError(f"Expected UlgInvalidArgError for material_id={bad_u32!r}")
            except UlgInvalidArgError:
                pass

        # M1: adjoint_step must reject NaN / Inf in dL_dpos and dL_dvel
        dpos = [0.1] * 24
        dvel = [0.2] * 24
        dpos[0] = float("nan")
        try:
            w.adjoint_step(dpos, dvel, 1e-4)
            raise AssertionError("Expected UlgInvalidArgError for NaN dL_dpos")
        except UlgInvalidArgError:
            pass
        dpos[0] = 0.1
        dvel[0] = float("inf")
        try:
            w.adjoint_step(dpos, dvel, 1e-4)
            raise AssertionError("Expected UlgInvalidArgError for Inf dL_dvel")
        except UlgInvalidArgError:
            pass

    with UlgWorldEnv(num_particles=4, enable_moonlab_materials=False) as env:
        try:
            env.step([float("nan"), 0.0, 0.0, 0.0])
            raise AssertionError("Expected UlgInvalidArgError for NaN env action")
        except UlgInvalidArgError:
            pass

    print("[PASS] Python 2c. H4 Python c_uint32 range guards & M1 adjoint NaN rejection verified")


def test_gymnasium_single_and_batched_envs() -> None:
    with UlgWorldEnv(num_particles=8, dt=5e-7, substeps=2, enable_moonlab_materials=True) as env:
        obs0, info0 = env.reset(seed=42)
        assert len(obs0) == 8
        assert info0["rlvr_pass"] is True
        sha0 = info0["state_sha256"]

        obs1, rew1, term1, trunc1, info1 = env.step([0.05, 0.0, 0.0, 100.0])
        assert len(obs1) == 8 and math.isfinite(rew1)
        assert term1 is False and trunc1 is False
        assert info1["rlvr_pass"] is True
        assert info1["state_sha256"] != sha0

        # Fork, step divergently, then restore
        with env.fork() as snap:
            assert env.is_cow_shared() is True
            snap_sha = snap.receipt()["state_sha256"]
            env.step([-0.05, 0.02, 0.0, -50.0])
            assert env.receipt()["state_sha256"] != snap_sha
            env.restore(snap)
            assert env.receipt()["state_sha256"] == snap_sha

        sample = env.query_field([0.45, 0.45, 0.50])
        assert sample["density"] > 0.0 and sample["temperature"] > 300.0

        grads = env.adjoint_sensitivity([0.1] * 24, [0.2] * 24)
        assert all(math.isfinite(grads[k]) for k in ("dL_dk_vol", "dL_dmu_shear", "dL_dk_thermal", "dP_dJ_0"))

    with UlgBatchedWorldEnv(num_envs=4, num_particles=8, dt=5e-7, substeps=2, enable_moonlab_materials=True) as venv:
        obs_b, info_b = venv.reset(seed=100)
        assert len(obs_b) == 4 and len(info_b) == 4
        assert all(inf["rlvr_pass"] for inf in info_b)

        with venv.fork() as snap_b:
            snap_shas = [r["state_sha256"] for r in snap_b.receipts()]
            actions = [
                [0.01 * i, -0.01 * i, 0.0, 25.0 * i] for i in range(4)
            ]
            obs2, rew2, term2, trunc2, info2 = venv.step(actions)
            assert len(obs2) == 4 and all(math.isfinite(r) for r in rew2)
            assert all(not t for t in term2) and all(not tr for tr in trunc2)
            new_shas = [inf["state_sha256"] for inf in info2]
            assert len(set(new_shas)) == 4, "Distinct batched actions must yield distinct states"

            venv.restore(snap_b)
            restored_shas = [r["state_sha256"] for r in venv.receipts()]
            assert restored_shas == snap_shas

    print("[PASS] Python 3. Gymnasium UlgWorldEnv & vectorized UlgBatchedWorldEnv(num_envs=4) verified")


def test_mcp_stdio_roundtrip() -> None:
    mcp_script = SDK_DIR / "ulgd_mcp.py"

    # Also verify default per-server temp checkpoint root cleanup on close()
    if str(SDK_DIR) not in sys.path:
        sys.path.insert(0, str(SDK_DIR))
    import ulgd_mcp  # noqa: E402

    prev_env_ckpt = os.environ.pop("ULG_MCP_CHECKPOINT_DIR", None)
    try:
        srv = ulgd_mcp.UlgMcpServer()
        auto_root = srv.checkpoint_root
        assert auto_root.exists() and auto_root.name.startswith("ulg_mcp_ckpt_")
        srv.close()
        assert not auto_root.exists(), "Default temp checkpoint root must be removed on close()"
    finally:
        if prev_env_ckpt is not None:
            os.environ["ULG_MCP_CHECKPOINT_DIR"] = prev_env_ckpt

    with tempfile.TemporaryDirectory() as ckpt_root_str:
        ckpt_root = Path(ckpt_root_str)
        env = os.environ.copy()
        env["ULG_MCP_CHECKPOINT_DIR"] = ckpt_root_str

        proc = subprocess.Popen(
            [sys.executable, str(mcp_script)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
            env=env,
        )
        assert proc.stdin is not None and proc.stdout is not None

        req_counter = 0

        def send_raw_line(raw_text: str) -> dict[str, Any]:
            proc.stdin.write(raw_text + "\n")
            proc.stdin.flush()
            raw = proc.stdout.readline()
            assert raw, f"EOF from ulgd_mcp.py after sending {raw_text!r}"
            return json.loads(raw)

        def rpc(method: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
            nonlocal req_counter
            req_counter += 1
            msg: dict[str, Any] = {"jsonrpc": "2.0", "id": req_counter, "method": method}
            if params is not None:
                msg["params"] = params
            parsed = send_raw_line(json.dumps(msg, allow_nan=False))
            assert parsed.get("id") == req_counter
            return parsed

        def call_tool(name: str, arguments: dict[str, Any]) -> dict[str, Any]:
            resp = rpc("tools/call", {"name": name, "arguments": arguments})
            assert "result" in resp, f"JSON-RPC error on {name}: {resp}"
            res = resp["result"]
            assert res["isError"] is False, f"Tool error on {name}: {res}"
            return json.loads(res["content"][0]["text"])

        try:
            # 1. initialize + notification (no id -> must send NO reply)
            init_resp = rpc("initialize", {"clientInfo": {"name": "sdk-test", "version": "1.0"}})
            assert init_resp["result"]["serverInfo"]["name"] == "ulgd-mcp"
            proc.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n")
            proc.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "ping"}) + "\n")
            proc.stdin.flush()

            # 1b. H4 JSON-RPC 2.0 compliance edge cases
            # First normal ping proves neither notification above produced a spurious reply
            ping_ok = rpc("ping")
            assert ping_ok["result"] == {}

            # "id": null IS a request and MUST get a reply with id=None
            null_id_resp = send_raw_line(json.dumps({"jsonrpc": "2.0", "id": None, "method": "ping"}))
            assert "id" in null_id_resp and null_id_resp["id"] is None
            assert null_id_resp["result"] == {}

            # Missing method -> -32600 Invalid Request
            missing_m = send_raw_line(json.dumps({"jsonrpc": "2.0", "id": 9001}))
            assert missing_m["error"]["code"] == -32600

            # Non-string method -> -32600 Invalid Request
            non_str_m = send_raw_line(json.dumps({"jsonrpc": "2.0", "id": 9002, "method": 42}))
            assert non_str_m["error"]["code"] == -32600

            # Non-dict params -> -32602 Invalid Params
            bad_params = send_raw_line(
                json.dumps({"jsonrpc": "2.0", "id": 9003, "method": "tools/list", "params": [1, 2]})
            )
            assert bad_params["error"]["code"] == -32602

            # Non-finite JSON constant (NaN) -> -32700 Parse Error
            nan_resp = send_raw_line(
                '{"jsonrpc":"2.0","id":9004,"method":"tools/call","params":{"name":"world_step","arguments":{"world_id":"x","dt":NaN}}}'
            )
            assert nan_resp["error"]["code"] == -32700

            # 2. tools/list (all 11 tools including world_destroy)
            tools_resp = rpc("tools/list")
            tool_names = {t["name"] for t in tools_resp["result"]["tools"]}
            expected_tools = {
                "world_create",
                "world_destroy",
                "world_step",
                "world_fork",
                "world_restore",
                "world_query_field",
                "world_adjoint_step",
                "world_checkpoint_save",
                "world_checkpoint_load",
                "world_receipt",
                "world_rlvr_verify",
            }
            assert expected_tools.issubset(tool_names), f"Missing tools: {expected_tools - tool_names}"

            # 3. world_create -> world_step -> world_fork -> world_step(fork) -> world_restore
            created = call_tool("world_create", {"num_particles": 8, "enable_moonlab_materials": True})
            wid = created["world_id"]
            assert created["receipt"]["moonlab_active"] is True

            stepped = call_tool("world_step", {"world_id": wid, "dt": 5e-7, "substeps": 2})
            sha_step1 = stepped["receipt"]["state_sha256"]
            assert stepped["receipt"]["step"] == 1
            assert stepped["receipt"]["rlvr_pass"] is True

            forked = call_tool("world_fork", {"world_id": wid})
            fid = forked["world_id"]
            assert forked["cow_shared"] is True
            assert forked["receipt"]["state_sha256"] == sha_step1

            fork_step2 = call_tool("world_step", {"world_id": fid, "dt": 5e-7, "substeps": 2})
            assert fork_step2["receipt"]["step"] == 2
            assert fork_step2["receipt"]["state_sha256"] != sha_step1

            restored = call_tool("world_restore", {"world_id": fid, "snapshot_world_id": wid})
            assert restored["cow_shared"] is True
            assert restored["receipt"]["state_sha256"] == sha_step1

            # 4. world_query_field & world_adjoint_step
            q = call_tool("world_query_field", {"world_id": wid, "x": 0.45, "y": 0.46, "z": 0.50})
            assert q["sample"]["density"] > 0.0 and q["sample"]["temperature"] > 300.0

            adj = call_tool("world_adjoint_step", {"world_id": wid, "dt": 1e-4})
            assert math.isfinite(adj["gradients"]["dL_dk_vol"])
            assert math.isfinite(adj["gradients"]["dP_dJ_0"])

            # 5. H3: valid world_checkpoint_save & load inside allowed root (relative + absolute)
            saved_rel = call_tool("world_checkpoint_save", {"world_id": wid, "path": "mcp_rel.bin"})
            assert saved_rel["saved"] is True
            loaded_rel = call_tool("world_checkpoint_load", {"path": "mcp_rel.bin"})
            assert loaded_rel["receipt"]["state_sha256"] == sha_step1
            loaded_rel_id = loaded_rel["world_id"]

            abs_ckpt = str(ckpt_root / "mcp_abs.bin")
            saved_abs = call_tool("world_checkpoint_save", {"world_id": wid, "path": abs_ckpt})
            assert saved_abs["saved"] is True
            loaded_abs = call_tool("world_checkpoint_load", {"path": abs_ckpt})
            assert loaded_abs["receipt"]["state_sha256"] == sha_step1
            loaded_abs_id = loaded_abs["world_id"]

            # 5b. H3: Fail-closed -32602 rejection on path traversal & symlinks
            for bad_path in ("../../etc/passwd", "/etc/passwd", str(ckpt_root / ".." / "escape.bin")):
                trav_save = rpc(
                    "tools/call",
                    {"name": "world_checkpoint_save", "arguments": {"world_id": wid, "path": bad_path}},
                )
                assert trav_save["error"]["code"] == -32602, f"Expected -32602 on save {bad_path}: {trav_save}"
                trav_load = rpc(
                    "tools/call",
                    {"name": "world_checkpoint_load", "arguments": {"path": bad_path}},
                )
                assert trav_load["error"]["code"] == -32602, f"Expected -32602 on load {bad_path}: {trav_load}"

            outside_symlink = ckpt_root / "evil_outside_link.bin"
            outside_symlink.symlink_to("/etc/passwd")
            inside_symlink = ckpt_root / "evil_inside_link.bin"
            inside_symlink.symlink_to(ckpt_root / "mcp_rel.bin")
            for link_name in ("evil_outside_link.bin", "evil_inside_link.bin"):
                sym_save = rpc(
                    "tools/call",
                    {"name": "world_checkpoint_save", "arguments": {"world_id": wid, "path": link_name}},
                )
                assert sym_save["error"]["code"] == -32602, f"Expected -32602 on symlink save {link_name}"
                sym_load = rpc(
                    "tools/call",
                    {"name": "world_checkpoint_load", "arguments": {"path": link_name}},
                )
                assert sym_load["error"]["code"] == -32602, f"Expected -32602 on symlink load {link_name}"

            # 6. world_receipt & world_rlvr_verify
            rec = call_tool("world_receipt", {"world_id": wid})
            assert rec["receipt"]["state_sha256"] == sha_step1

            rlvr = call_tool("world_rlvr_verify", {"world_id": wid})
            assert rlvr["rlvr_pass"] is True and rlvr["sha256_valid"] is True

            # 7. Fail-closed unknown world_id error
            err_resp = rpc("tools/call", {"name": "world_receipt", "arguments": {"world_id": "missing"}})
            assert err_resp["result"]["isError"] is True

            # 8. H4: Runtime bounds guards (MAX_PARTICLES, MAX_GRID_N, MAX_SUBSTEPS, dt <= 0)
            for tool_name, bad_args in (
                ("world_create", {"num_particles": 4097, "enable_moonlab_materials": False}),
                ("world_create", {"grid_n": 65, "enable_moonlab_materials": False}),
                ("world_step", {"world_id": wid, "dt": 0.0}),
                ("world_step", {"world_id": wid, "dt": -1e-6}),
                ("world_step", {"world_id": wid, "dt": 1e-7, "substeps": 10001}),
            ):
                b_resp = rpc("tools/call", {"name": tool_name, "arguments": bad_args})
                assert b_resp["error"]["code"] == -32602, f"Expected -32602 for {tool_name}({bad_args}): {b_resp}"

            # 9. H4: world_destroy + MAX_WORLDS = 64 enforcement
            dest_res = call_tool("world_destroy", {"world_id": loaded_rel_id})
            assert dest_res["destroyed"] is True
            gone_resp = rpc("tools/call", {"name": "world_receipt", "arguments": {"world_id": loaded_rel_id}})
            assert gone_resp["result"]["isError"] is True

            # Currently 3 live worlds: wid, fid, loaded_abs_id -> fork 61 more to reach MAX_WORLDS=64
            extra_ids: list[str] = [fid, loaded_abs_id]
            while len(extra_ids) + 1 < ulgd_mcp.MAX_WORLDS:
                extra_ids.append(call_tool("world_fork", {"world_id": wid})["world_id"])

            # 65th world MUST fail closed across create, fork, and checkpoint_load
            cap_create = rpc(
                "tools/call",
                {"name": "world_create", "arguments": {"num_particles": 4, "enable_moonlab_materials": False}},
            )
            assert cap_create["result"]["isError"] is True
            cap_fork = rpc("tools/call", {"name": "world_fork", "arguments": {"world_id": wid}})
            assert cap_fork["result"]["isError"] is True
            cap_load = rpc("tools/call", {"name": "world_checkpoint_load", "arguments": {"path": "mcp_rel.bin"}})
            assert cap_load["result"]["isError"] is True

            # Destroying one world frees a slot so fork succeeds again
            freed = extra_ids.pop()
            assert call_tool("world_destroy", {"world_id": freed})["destroyed"] is True
            reforked = call_tool("world_fork", {"world_id": wid})
            assert reforked["cow_shared"] is True
        finally:
            proc.stdin.close()
            rc = proc.wait(timeout=10)
            stderr_out = proc.stderr.read() if proc.stderr else ""
            assert rc == 0, f"ulgd_mcp.py exited with {rc}: {stderr_out}"

    print("[PASS] Python 4. ulgd_mcp.py live stdio JSON-RPC 2.0 round-trip (all 11 tools + H3/H4 guards) verified")


def main() -> int:
    print("=== libulg_core Python SDK + DLPack + Env + MCP Verification Suite ===")
    test_core_world_and_fail_closed_guards()
    test_dlpack_zero_copy()
    test_h2_custom_lib_path_dlpack_and_fork()
    test_h4_python_uint32_and_adjoint_guards()
    test_gymnasium_single_and_batched_envs()
    test_mcp_stdio_roundtrip()
    print("=== ALL PYTHON SDK & MCP TESTS PASSED ===")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

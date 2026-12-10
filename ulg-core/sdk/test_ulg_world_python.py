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


def test_abi_v2_fingerprint_and_proto_checkpoint() -> None:
    assert UlgWorld.abi_fingerprint() == "ulg-world-v2:abi2h32s6a16"
    assert UlgWorld.abi_fingerprint_compatible("abi2h32s6a16") is True
    assert UlgWorld.abi_fingerprint_compatible("ulg-world-v2:abi2h32s6a16") is True
    assert UlgWorld.abi_fingerprint_compatible("abi1h8s0a8") is False

    with tempfile.TemporaryDirectory(prefix="ulg_proto_py_") as tmpdir:
        pb_path = Path(tmpdir) / "world_v2.pb"
        with UlgWorld(max_particles=32, enable_moonlab_materials=True, enable_sbnn_surrogate=True) as w:
            w.set_particles(
                pos_x=[0.42, 0.50, 0.58],
                pos_y=[0.45, 0.50, 0.55],
                pos_z=[0.46, 0.50, 0.54],
                vel_x=[0.1, -0.05, 0.02],
                vel_y=[0.0, 0.03, -0.01],
                vel_z=[-0.02, 0.0, 0.04],
                mass=[0.002, 0.002, 0.002],
                enthalpy=[9.0e5, 9.2e5, 9.1e5],
                temperature=[650.0, 660.0, 655.0],
                J=[0.99, 1.0, 1.01],
                material_id=[0, 0, 0],
            )
            w.step(5.0e-7, substeps=2)
            rec_before = w.receipt()
            assert rec_before["abi_fingerprint"] == "ulg-world-v2:abi2h32s6a16"
            w.checkpoint_save_proto(pb_path)

            with UlgWorld.checkpoint_load_proto(pb_path) as loaded:
                rec_after = loaded.receipt()
                assert rec_after["state_sha256"] == rec_before["state_sha256"]
                assert rec_after["step"] == rec_before["step"]
                assert loaded.get_particles() == w.get_particles()

        # Corrupt one byte and ensure fail-closed rejection
        data = bytearray(pb_path.read_bytes())
        data[len(data) // 2] ^= 0xFF
        pb_path.write_bytes(bytes(data))
        try:
            UlgWorld.checkpoint_load_proto(pb_path)
            raise AssertionError("Expected UlgIOError on corrupted protobuf checkpoint")
        except UlgIOError:
            pass

    print("[PASS] Python 5. ABI-v2 fingerprint + ulg.world.v2 Protobuf checkpoint round-trip & corruption rejection verified")


def test_gpu_metal_and_fail_closed_backends() -> None:
    from ulg import (
        ULG_BACKEND_CPU_F64,
        ULG_BACKEND_CUDA_GPU,
        ULG_BACKEND_METAL_GPU,
        ULG_BACKEND_VULKAN_GPU,
        UlgUnavailableError,
    )

    cpu_ok, cpu_dev = UlgWorld.gpu_backend_available(ULG_BACKEND_CPU_F64)
    assert cpu_ok is True and cpu_dev

    with UlgWorld(max_particles=32, enable_moonlab_materials=True) as w:
        _seed_world(w, 8)
        for bad_backend in (ULG_BACKEND_CUDA_GPU, ULG_BACKEND_VULKAN_GPU):
            try:
                w.step_gpu_backend(bad_backend, 1e-6, substeps=2)
                raise AssertionError(f"Expected UlgUnavailableError for backend {bad_backend}")
            except UlgUnavailableError:
                pass

        if sys.platform == "darwin":
            metal_ok, metal_dev = UlgWorld.gpu_backend_available(ULG_BACKEND_METAL_GPU)
            assert metal_ok is True and len(metal_dev) > 0
            with w.fork() as w_cpu, w.fork() as w_gpu:
                w_cpu.step(2e-6, substeps=4)
                telem = w_gpu.step_gpu(2e-6, substeps=4)
                assert telem["backend_name"] == "metal"
                assert telem["zero_copy_unified_memory"] is True
                assert telem["active_particles"] == 8
                assert telem["gpu_time_ns"] > 0
                assert telem["achieved_gflops"] > 0.0
                assert telem["achieved_gbps"] > 0.0

                pc = w_cpu.get_particles()
                pg = w_gpu.get_particles()
                max_dx = max(
                    max(abs(pg["pos_x"][i] - pc["pos_x"][i]),
                        abs(pg["pos_y"][i] - pc["pos_y"][i]),
                        abs(pg["pos_z"][i] - pc["pos_z"][i]))
                    for i in range(8)
                )
                assert max_dx < 1e-4, f"Metal vs CPU position error too high: {max_dx}"
                print(
                    f"[PASS] Python 6. Live Metal GPU ({telem['device_name']}) step_gpu verified: "
                    f"max|x_gpu-x_cpu|={max_dx:.3e} m, {telem['achieved_gflops']:.3f} GFLOP/s, "
                    f"{telem['achieved_gbps']:.3f} GB/s"
                )
        else:
            print("[PASS] Python 6. GPU fail-closed CUDA/Vulkan/Metal dispatch verified (non-macOS)")


def test_pytorch_gradcheck_and_jax_vjp() -> None:
    import numpy as np
    import torch
    from ulg import (
        UlgAdjointStepFunction,
        UlgAdjointStepSpec,
        UlgBatchedEnv,
        UlgGymEnv,
        make_jax_ulg_step,
        ulg_jax_step,
        ulg_step_torch,
    )

    assert UlgGymEnv is UlgWorldEnv
    assert UlgBatchedEnv is UlgBatchedWorldEnv
    assert hasattr(UlgAdjointStepFunction, "apply")

    with UlgWorld(max_particles=32, grid_n=16, enable_moonlab_materials=True) as w:
        row0 = w.get_material_row(0)
        cp0 = row0["thermo"][2]
        n = 4
        px, py, pz, vx, vy, vz, m, h, T, J = [], [], [], [], [], [], [], [], [], []
        for i in range(n):
            ix = i % 2
            iy = i // 2
            px.append(0.36 + 0.09 * ix + 0.015 * iy)
            py.append(0.38 + 0.08 * iy + 0.011 * ix)
            pz.append(0.45 + 0.04 * ix - 0.03 * iy)
            vx.append(0.25 * (ix - 0.5) + 0.14 * (iy - 0.5))
            vy.append(-0.18 * (iy - 0.5) + 0.11 * (ix - 0.5))
            vz.append(0.15 * (ix - iy))
            m.append(0.05 + 0.005 * i)
            ti = 330.0 + 110.0 * ix + 75.0 * iy
            T.append(ti)
            h.append(cp0 * ti)
            J.append(0.993 + 0.004 * ix - 0.002 * iy)
        w.set_particles(
            pos_x=px, pos_y=py, pos_z=pz,
            vel_x=vx, vel_y=vy, vel_z=vz,
            mass=m, enthalpy=h, temperature=T, J=J,
            material_id=[0] * n,
        )

        # Scale physical parameters to O(1) for optimal IEEE-754 float64 central-diff conditioning
        scales = (1.0e11, 1.0e10, 100.0)
        dt = 2.0e-6
        spec = UlgAdjointStepSpec.from_world(w, dt=dt, param_scales=scales)

        pos0 = torch.tensor(list(zip(px, py, pz)), dtype=torch.float64, requires_grad=True)
        vel0 = torch.tensor(list(zip(vx, vy, vz)), dtype=torch.float64, requires_grad=True)
        params = torch.tensor(
            [row0["mech"][1] / scales[0], row0["mech"][2] / scales[1], row0["thermo"][3] / scales[2]],
            dtype=torch.float64,
            requires_grad=True,
        )

        # Live PyTorch torch.autograd.gradcheck across dL/dx0, dL/dv0, dL/dparams
        gc_ok = torch.autograd.gradcheck(
            lambda p, v, prm: ulg_step_torch(p, v, prm, spec),
            (pos0, vel0, params),
            eps=1e-6,
            atol=1e-6,
            rtol=1e-4,
        )
        assert gc_ok is True

        # JAX custom_vjp / NumPy VJP wrapper verification against central finite differences
        try:
            import jax as _jax
            _prev_x64 = bool(getattr(_jax.config, "jax_enable_x64", False))
            # Verify float32 output when jax_enable_x64=False, then enable x64 for tight FD parity
            _jax.config.update("jax_enable_x64", False)
            jfn_f32 = make_jax_ulg_step(spec)
            p1_f32, v1_f32 = jfn_f32(pos0.detach().numpy().astype(np.float32), vel0.detach().numpy().astype(np.float32), params.detach().numpy().astype(np.float32))
            assert p1_f32.dtype == np.float32 and v1_f32.dtype == np.float32
            _jax.config.update("jax_enable_x64", True)
        except ImportError:
            _jax = None
            _prev_x64 = False

        jfn = make_jax_ulg_step(spec)
        p0_np = pos0.detach().numpy()
        v0_np = vel0.detach().numpy()
        prm_np = params.detach().numpy()

        p1_one, v1_one = ulg_jax_step(p0_np, v0_np, prm_np, spec)
        (p1_np, v1_np), pullback = jfn.vjp(p0_np, v0_np, prm_np)
        assert np.allclose(p1_one, p1_np, rtol=0.0, atol=0.0)
        assert np.allclose(v1_one, v1_np, rtol=0.0, atol=0.0)

        rng = np.random.default_rng(7)
        wp = rng.standard_normal(p1_np.shape)
        wv = rng.standard_normal(v1_np.shape)
        gp, gv, gprm = pullback((wp, wv))

        def scalar_loss(p_arr: np.ndarray, v_arr: np.ndarray, prm_arr: np.ndarray) -> float:
            op, ov = jfn(p_arr, v_arr, prm_arr)
            return float(np.sum(op * wp) + np.sum(ov * wv))

        eps_x = 1e-6
        fd_p = np.zeros_like(p0_np)
        fd_v = np.zeros_like(v0_np)
        for i in range(n):
            for c in range(3):
                dp = np.zeros_like(p0_np)
                dp[i, c] = eps_x
                fd_p[i, c] = (scalar_loss(p0_np + dp, v0_np, prm_np) - scalar_loss(p0_np - dp, v0_np, prm_np)) / (2.0 * eps_x)
                fd_v[i, c] = (scalar_loss(p0_np, v0_np + dp, prm_np) - scalar_loss(p0_np, v0_np - dp, prm_np)) / (2.0 * eps_x)

        # Use per-parameter step suited to thermal-diffusion coupling scale (k_th is linear in alpha <= 0.15)
        eps_prm = (1e-5, 1e-4, 1e-1)
        fd_prm = np.zeros(3)
        for k in range(3):
            dp = np.zeros(3)
            dp[k] = eps_prm[k]
            fd_prm[k] = (scalar_loss(p0_np, v0_np, prm_np + dp) - scalar_loss(p0_np, v0_np, prm_np - dp)) / (2.0 * eps_prm[k])

        rel_p = float(np.max(np.abs(gp - fd_p) / np.maximum(np.abs(fd_p), 1e-12)))
        rel_v = float(np.max(np.abs(gv - fd_v) / np.maximum(np.abs(fd_v), 1e-12)))
        rel_prm = float(np.max(np.abs(gprm - fd_prm) / np.maximum(np.abs(fd_prm), 1e-15)))
        assert rel_p < 1e-4 and rel_v < 1e-4 and rel_prm < 1e-4, (
            f"VJP FD mismatch: rel_p={rel_p}, rel_v={rel_v}, rel_prm={rel_prm}"
        )

    # Verify spec from_world remains valid AFTER source world w is closed (no dangling pointer)
    # and per-input dtypes are preserved by UlgAdjointStepFunction
    pos_f32 = pos0.detach().to(torch.float32).requires_grad_(True)
    vel_f64 = vel0.detach().to(torch.float64).requires_grad_(True)
    prm_f64 = params.detach().to(torch.float64).requires_grad_(True)
    p1_mix, v1_mix = ulg_step_torch(pos_f32, vel_f64, prm_f64, spec)
    assert p1_mix.dtype == torch.float32 and v1_mix.dtype == torch.float64
    (p1_mix.to(torch.float64).sum() + v1_mix.sum()).backward()
    assert pos_f32.grad is not None and pos_f32.grad.dtype == torch.float32
    assert vel_f64.grad is not None and vel_f64.grad.dtype == torch.float64
    assert prm_f64.grad is not None and prm_f64.grad.dtype == torch.float64
    with torch.no_grad():
        p1_ng, v1_ng = ulg_step_torch(pos_f32.detach(), vel_f64.detach(), prm_f64.detach(), spec)
        assert p1_ng.shape == pos_f32.shape and v1_ng.shape == vel_f64.shape

    print(
        f"[PASS] Python 7. PyTorch torch.autograd.gradcheck=PASS & JAX/NumPy VJP verified "
        f"(native_jax={jfn.uses_native_jax}, rel_pos={rel_p:.2e}, rel_vel={rel_v:.2e}, rel_params={rel_prm:.2e})"
    )


def test_ulgd_http_ws_protobuf_live() -> None:
    import threading
    import urllib.error
    import urllib.request

    if str(SDK_DIR) not in sys.path:
        sys.path.insert(0, str(SDK_DIR))
    from ulgd_http_ws import UlgHttpWsServer, UlgWebSocketClient

    server = UlgHttpWsServer(("127.0.0.1", 0))
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    base_url = f"http://127.0.0.1:{port}"
    try:
        # 1. GET /health
        with urllib.request.urlopen(f"{base_url}/health", timeout=5) as resp:
            assert resp.status == 200
            health = json.loads(resp.read().decode("utf-8"))
            assert health["status"] == "ok"
            assert health["abi_fingerprint"] == "ulg-world-v2:abi2h32s6a16"
            if sys.platform == "darwin":
                assert health["metal_gpu_available"] is True

        # 2. POST /rpc JSON-RPC 2.0 (tools/list + world_create + world_step + world_rlvr_verify)
        def post_rpc(payload: dict[str, Any]) -> dict[str, Any]:
            req = urllib.request.Request(
                f"{base_url}/rpc",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                assert resp.status == 200
                return json.loads(resp.read().decode("utf-8"))

        tools_resp = post_rpc({"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
        assert len(tools_resp["result"]["tools"]) == 11

        created = post_rpc({
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {"name": "world_create", "arguments": {"num_particles": 8}},
        })["result"]["structuredContent"]
        wid = created["world_id"]

        stepped = post_rpc({
            "jsonrpc": "2.0",
            "id": 3,
            "method": "world_step",
            "params": {"world_id": wid, "dt": 5e-7, "substeps": 2},
        })["result"]["structuredContent"]
        sha_step1 = stepped["receipt"]["state_sha256"]
        assert stepped["receipt"]["step"] == 1
        assert stepped["receipt"]["rlvr_pass"] is True

        # 3. GET /checkpoint.pb & POST /checkpoint.pb (binary application/x-protobuf)
        with urllib.request.urlopen(f"{base_url}/checkpoint.pb?world_id={wid}", timeout=5) as resp:
            assert resp.status == 200
            assert resp.headers.get("Content-Type") == "application/x-protobuf"
            pb_bytes = resp.read()
            assert len(pb_bytes) > 64

        pb_req = urllib.request.Request(
            f"{base_url}/checkpoint.pb",
            data=pb_bytes,
            headers={"Content-Type": "application/x-protobuf"},
            method="POST",
        )
        with urllib.request.urlopen(pb_req, timeout=5) as resp:
            assert resp.status == 200
            loaded = json.loads(resp.read().decode("utf-8"))
            assert loaded["receipt"]["state_sha256"] == sha_step1
            assert loaded["bytes_loaded"] == len(pb_bytes)

        # Tampered Protobuf POST must fail closed with HTTP 400
        bad_pb = bytearray(pb_bytes)
        bad_pb[len(bad_pb) // 2] ^= 0xFF
        bad_req = urllib.request.Request(
            f"{base_url}/checkpoint.pb",
            data=bytes(bad_pb),
            headers={"Content-Type": "application/x-protobuf"},
            method="POST",
        )
        try:
            urllib.request.urlopen(bad_req, timeout=5)
            raise AssertionError("Expected HTTP 400 on tampered Protobuf POST")
        except urllib.error.HTTPError as err:
            assert err.code == 400

        # 4. Real RFC 6455 WebSocket handshake + ping/pong + live step stream + binary protobuf round-trip
        with UlgWebSocketClient("127.0.0.1", port, "/ws") as ws:
            assert ws.ping(b"ulg2-ping") == b"ulg2-ping"

            ws.send_json({
                "jsonrpc": "2.0",
                "id": 99,
                "method": "world_receipt",
                "params": {"world_id": wid},
            })
            ws_rpc = ws.recv_json()
            assert ws_rpc["id"] == 99
            assert ws_rpc["result"]["structuredContent"]["receipt"]["state_sha256"] == sha_step1

            # Stream 3 live steps with paired binary ulg.world.v2 Protobuf frames
            ws.send_json({
                "action": "step",
                "world_id": wid,
                "dt": 5e-7,
                "substeps": 2,
                "steps": 3,
                "include_proto": True,
            })
            last_sha = ""
            last_pb = b""
            for k in range(3):
                ev = ws.recv_json()
                assert ev["event"] == "state"
                assert ev["stream_index"] == k
                assert ev["receipt"]["step"] == 2 + k
                assert ev["receipt"]["rlvr_pass"] is True
                last_sha = ev["receipt"]["state_sha256"]
                op, pb_frame = ws.recv()
                assert op == 0x2 and len(pb_frame) > 64
                last_pb = pb_frame

            # Send binary Protobuf frame back over WS to restore into a fresh world
            ws.send_binary(last_pb)
            restored_ev = ws.recv_json()
            assert restored_ev["event"] == "checkpoint_loaded"
            assert restored_ev["receipt"]["state_sha256"] == last_sha
            assert restored_ev["receipt"]["step"] == 4

            # RFC 6455 interleaved PING mid-fragmentation MUST NOT clobber fragments/msg_opcode
            import os as _os
            import struct as _struct

            def _send_raw_ws_frame(sock, fin: bool, opcode: int, payload: bytes) -> None:
                b0 = (0x80 if fin else 0x00) | (opcode & 0x0F)
                hdr = bytearray([b0, 0x80 | len(payload)])
                key = _os.urandom(4)
                hdr.extend(key)
                masked = bytearray(payload)
                for i in range(len(payload)):
                    masked[i] ^= key[i & 3]
                sock.sendall(bytes(hdr) + bytes(masked))

            frag_msg = json.dumps({
                "jsonrpc": "2.0",
                "id": 123,
                "method": "world_receipt",
                "params": {"world_id": wid},
            }).encode("utf-8")
            mid = len(frag_msg) // 2
            _send_raw_ws_frame(ws._sock, False, 0x1, frag_msg[:mid])
            _send_raw_ws_frame(ws._sock, True, 0x9, b"mid-frag")
            _send_raw_ws_frame(ws._sock, True, 0x0, frag_msg[mid:])
            op_pong, pong_data = ws.recv()
            assert op_pong == 0xA and pong_data == b"mid-frag"
            frag_resp = ws.recv_json()
            assert frag_resp["id"] == 123
            assert frag_resp["result"]["structuredContent"]["receipt"]["state_sha256"] == last_sha

            # Boolean steps MUST be rejected
            ws.send_json({"action": "step", "world_id": wid, "steps": True})
            bool_err = ws.recv_json()
            assert bool_err["event"] == "error"

        # 5. Adversarial HTTP/WS security checks: CSWSH Origin 403, bad key 400, Transfer-Encoding 400, non-dict params
        import base64 as _b64
        import socket as _socket

        def _raw_http(raw_req: bytes) -> bytes:
            with _socket.create_connection(("127.0.0.1", port), timeout=5.0) as s:
                s.sendall(raw_req)
                chunks = []
                while True:
                    c = s.recv(4096)
                    if not c:
                        break
                    chunks.append(c)
                return b"".join(chunks)

        good_key = _b64.b64encode(b"0123456789abcdef").decode("ascii")
        evil_origin_resp = _raw_http(
            f"GET /ws HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {good_key}\r\n"
            f"Sec-WebSocket-Version: 13\r\nOrigin: https://evil.example\r\n\r\n".encode("ascii")
        )
        assert evil_origin_resp.startswith(b"HTTP/1.1 403 "), f"Expected 403 CSWSH reject, got {evil_origin_resp[:60]!r}"

        bad_key_resp = _raw_http(
            f"GET /ws HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: not-16-bytes\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n".encode("ascii")
        )
        assert bad_key_resp.startswith(b"HTTP/1.1 400 "), f"Expected 400 bad key, got {bad_key_resp[:60]!r}"

        chunked_resp = _raw_http(
            f"POST /rpc HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n".encode("ascii")
        )
        assert chunked_resp.startswith(b"HTTP/1.1 400 "), f"Expected 400 chunked reject, got {chunked_resp[:60]!r}"

        dup_cl_resp = _raw_http(
            f"POST /rpc HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nContent-Length: 2\r\nContent-Length: 2\r\n\r\n{{}}".encode("ascii")
        )
        assert dup_cl_resp.startswith(b"HTTP/1.1 400 "), f"Expected 400 dup CL reject, got {dup_cl_resp[:60]!r}"

        bad_params_req = urllib.request.Request(
            f"{base_url}/rpc",
            data=json.dumps({"jsonrpc": "2.0", "id": 55, "method": "world_create", "params": [1, 2]}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(bad_params_req, timeout=5) as resp:
            bp_obj = json.loads(resp.read().decode("utf-8"))
            assert bp_obj["id"] == 55 and bp_obj["error"]["code"] == -32602

        print(
            f"[PASS] Python 8. ulgd_http_ws.py live HTTP /health, /rpc (11 tools), "
            f"/checkpoint.pb ({len(pb_bytes)} B + tamper 400), RFC 6455 interleaved PING, "
            f"CSWSH 403, smuggling 400 & streaming (3x text+binary proto frames) verified"
        )

        # 6. Live HTTP POST /v1/multiphysics/step across ALL 5 multiphysics solvers + 400 guards
        assert "/v1/multiphysics/step" in health["endpoints"]

        def post_mp(payload: dict[str, Any]) -> dict[str, Any]:
            req = urllib.request.Request(
                f"{base_url}/v1/multiphysics/step",
                data=json.dumps(payload, allow_nan=False).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                assert resp.status == 200
                return json.loads(resp.read().decode("utf-8"))

        # 6a. fvm_hllc (Sod N=100, t=0.16s, Metal GPU on macOS)
        n_sod = 100
        u_sod: list[float] = []
        for i in range(n_sod):
            x = (i + 0.5) / n_sod
            rho = 1.0 if x < 0.5 else 0.125
            p = 1.0 if x < 0.5 else 0.1
            u_sod.extend([rho, 0.0, p / 0.4])
        mp_fvm = post_mp({
            "solver": "fvm_hllc",
            "state_u": u_sod,
            "dx": 1.0 / n_sod,
            "dt": 0.002,
            "n_steps": 80,
            "gamma": 1.4,
            "use_gpu": 1,
        })
        assert mp_fvm["solver"] == "fvm_hllc"
        assert mp_fvm["stats"]["min_rho"] >= 0.12 and mp_fvm["stats"]["min_p"] >= 0.09
        assert mp_fvm["stats"]["rel_mass_drift"] < 1e-5
        if sys.platform == "darwin":
            assert mp_fvm["stats"]["used_gpu"] is True

        # 6b. neutronics_6group (2-group point + 6 delayed precursors)
        mp_nuc = post_mp({
            "solver": "neutronics_6group",
            "n_cells": 1,
            "n_energy_groups": 2,
            "n_steps": 250,
            "dt": 10.0,
            "mode": 0,
            "use_keff_scaling": True,
            "phi": [1.0, 1.0],
            "precursors": [0.0] * 6,
        })
        assert mp_nuc["stats"]["k_eff"] > 1.0
        assert mp_nuc["stats"]["max_precursor_eq_err"] < 1e-10

        # 6c. chemistry_rosenbrock2 (stiff 8-species kf*h > 900)
        mp_chem = post_mp({
            "solver": "chemistry_rosenbrock2",
            "species": [1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8],
            "dt": 1e-3,
            "n_steps": 200,
            "temp_k": 1400.0,
        })
        assert mp_chem["stats"]["max_stiffness_kfh"] > 900.0
        assert mp_chem["stats"]["max_elem_rel_err"] < 1e-14
        assert mp_chem["stats"]["min_concentration"] >= 0.0

        # 6d. accel_vay_boris (cyclotron gamma=100, Metal Ds on macOS)
        u_g100 = 299792458.0 * math.sqrt(100.0 * 100.0 - 1.0)
        mp_acc = post_mp({
            "solver": "accel_vay_boris",
            "pos": [0.0, 0.0, 0.0],
            "u_vel": [u_g100, 0.0, 0.0],
            "q_over_m": [9.578833e7],
            "B_field": [0.0, 0.0, 8.33],
            "dt": 1e-10,
            "n_steps": 1000,
            "pusher_mode": 0,
            "use_gpu": 1,
        })
        assert mp_acc["stats"]["max_rel_gamma_drift"] < 1e-6
        if sys.platform == "darwin":
            assert mp_acc["stats"]["used_gpu"] is True

        # 6e. dec_potential (8x8x8 10^12:1 Cu/air AMG-PCG)
        dn = 8
        dN = dn * dn * dn
        sigma_d = []
        mask_d = []
        val_d = []
        for iz in range(dn):
            for iy in range(dn):
                for ix in range(dn):
                    sigma_d.append(5.96e7 if ix < dn // 2 else 5.96e-5)
                    if ix == 0:
                        mask_d.append(1)
                        val_d.append(1.0)
                    elif ix == dn - 1:
                        mask_d.append(1)
                        val_d.append(0.0)
                    else:
                        mask_d.append(0)
                        val_d.append(0.0)
        mp_dec = post_mp({
            "solver": "dec_potential",
            "nx": dn, "ny": dn, "nz": dn,
            "sigma": sigma_d,
            "dirichlet_mask": mask_d,
            "dirichlet_val": val_d,
            "max_iters": 60,
            "tol": 1e-12,
        })
        assert mp_dec["stats"]["converged"] is True
        assert mp_dec["stats"]["relative_residual"] < 1e-12
        assert abs(mp_dec["stats"]["contrast_ratio"] - 1e12) / 1e12 < 1e-12

        # 6f. Fail-closed HTTP 400 validation guards (unknown solver, NaN, CFL > 0.45, negative chem, work caps, 1D nx)
        for bad_raw in (
            b'{"solver":"unknown_solver"}',
            b'{"solver":"chemistry_rosenbrock2","species":[NaN,1,0,0,1,0,0,0]}',
            json.dumps({
                "solver": "fvm_hllc", "state_u": u_sod, "dx": 1.0 / n_sod, "dt": 0.05, "n_steps": 1
            }).encode("utf-8"),
            json.dumps({
                "solver": "chemistry_rosenbrock2", "species": [-1.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0]
            }).encode("utf-8"),
            # Combined work cap DoS guards + 1D contradictory nx
            json.dumps({
                "solver": "fvm_hllc", "state_u": u_sod, "dx": 1.0 / n_sod, "dt": 0.001, "n_steps": 1, "nx": 50
            }).encode("utf-8"),
            json.dumps({
                "solver": "fvm_hllc", "state_u": u_sod * 10, "dx": 1.0 / n_sod, "dt": 0.001, "n_steps": 5000
            }).encode("utf-8"),
            json.dumps({
                "solver": "neutronics_6group", "n_cells": 200, "n_energy_groups": 6, "n_steps": 1000,
                "phi": [1.0] * 1200, "precursors": [0.0] * 1200,
            }).encode("utf-8"),
            json.dumps({
                "solver": "chemistry_rosenbrock2", "species": [1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8] * 100,
                "dt": 1e-3, "n_steps": 1000, "temp_k": 1400.0,
            }).encode("utf-8"),
            json.dumps({
                "solver": "accel_vay_boris", "pos": [0.0] * 300, "u_vel": [1e7] * 300, "q_over_m": [1e7] * 100,
                "dt": 1e-10, "n_steps": 30000, "use_gpu": 0,
            }).encode("utf-8"),
            json.dumps({
                "solver": "accel_vay_boris", "pos": [0.0, 0.0, 0.0], "u_vel": [1e7, 0.0, 0.0], "q_over_m": [1e7],
                "dt": 1e-10, "n_steps": 25000, "use_gpu": 1,
            }).encode("utf-8"),
        ):
            breq = urllib.request.Request(
                f"{base_url}/v1/multiphysics/step",
                data=bad_raw,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                urllib.request.urlopen(breq, timeout=5)
                raise AssertionError(f"Expected HTTP 400 for bad multiphysics payload: {bad_raw[:120]!r}")
            except urllib.error.HTTPError as err:
                assert err.code == 400, f"Expected HTTP 400, got {err.code} for {bad_raw[:120]!r}"

        # 6g. Concurrency semaphore saturation -> HTTP 503
        held_slots = []
        for _ in range(4):
            assert server.ulg_state._mp_semaphore.acquire(blocking=False)
            held_slots.append(1)
        try:
            busy_req = urllib.request.Request(
                f"{base_url}/v1/multiphysics/step",
                data=json.dumps({
                    "solver": "chemistry_rosenbrock2",
                    "species": [1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8],
                    "dt": 1e-3, "n_steps": 1, "temp_k": 1400.0,
                }).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                urllib.request.urlopen(busy_req, timeout=5)
                raise AssertionError("Expected HTTP 503 when multiphysics semaphore is saturated")
            except urllib.error.HTTPError as err:
                assert err.code == 503, f"Expected HTTP 503, got {err.code}"
        finally:
            for _ in held_slots:
                server.ulg_state._mp_semaphore.release()

        print(
            f"[PASS] Python 8b. ulgd POST /v1/multiphysics/step live HTTP verified across all 5 solvers "
            f"(fvm_gpu={mp_fvm['stats']['used_gpu']}, nuc_k={mp_nuc['stats']['k_eff']:.5f}, "
            f"chem_kfh={mp_chem['stats']['max_stiffness_kfh']:.1f}, "
            f"vay_dgam={mp_acc['stats']['max_rel_gamma_drift']:.2e}, "
            f"dec_res={mp_dec['stats']['relative_residual']:.2e}) + 400 fail-closed guards"
        )
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def test_multiphysics_sdk_and_metal_parity() -> None:
    from ulg_world import (
        ULG_MP_C_LIGHT_SI,
        ULG_MP_MU0_SI,
        ULG_MP_NUC_MODE_EIGENVALUE_PREC,
        ULG_MP_NUC_MODE_TRANSIENT,
        ULG_MP_PUSHER_BORIS,
        ULG_MP_PUSHER_VAY,
        ULG_MULTIPHYSICS_ABI_VERSION,
        UlgMultiphysicsClient,
    )

    mp = UlgMultiphysicsClient()
    assert mp.abi_version() == ULG_MULTIPHYSICS_ABI_VERSION
    if sys.platform == "darwin":
        assert mp.metal_available() is True
        assert len(mp.metal_device_name()) > 0

    # 1. FVM Sod shock tube (N=200, t=0.16s): CPU FP64 + Metal 3.0 GPU parity + CFL guard
    n_sod = 200
    u0: list[float] = []
    for i in range(n_sod):
        x = (i + 0.5) / n_sod
        rho = 1.0 if x < 0.5 else 0.125
        p = 1.0 if x < 0.5 else 0.1
        u0.extend([rho, 0.0, p / 0.4])
    u_cpu, st_cpu = mp.step_fvm_hllc(u0, dx=1.0 / n_sod, dt=0.001, n_steps=160, gamma=1.4, use_gpu=0)
    assert st_cpu["min_rho"] >= 0.12 and st_cpu["min_p"] >= 0.09
    assert st_cpu["rel_mass_drift"] < 1e-13 and st_cpu["rel_energy_drift"] < 1e-13
    ic = int(0.55 * n_sod)
    rc, mc, ec = u_cpu[3 * ic], u_cpu[3 * ic + 1], u_cpu[3 * ic + 2]
    p_star = 0.4 * (ec - 0.5 * mc * mc / rc)
    assert abs(p_star - 0.30313) < 0.015

    u_gpu, st_gpu = mp.step_fvm_hllc(u0, dx=1.0 / n_sod, dt=0.001, n_steps=160, gamma=1.4, use_gpu=1)
    fvm_rel = math.sqrt(
        sum((a - b) ** 2 for a, b in zip(u_gpu, u_cpu)) / sum(b * b for b in u_cpu)
    )
    assert fvm_rel < 1e-4, f"FVM Metal vs CPU rel_err={fvm_rel}"
    if sys.platform == "darwin":
        assert st_gpu["used_gpu"] is True

    try:
        mp.step_fvm_hllc(u0, dx=1.0 / n_sod, dt=0.01, n_steps=1, gamma=1.4, use_gpu=0)
        raise AssertionError("Expected UlgEnvelopeExitError for CFL > 0.45")
    except UlgEnvelopeExitError:
        pass

    # 2. 6-group delayed-precursor 2-group 1D neutronics
    phi_eig, _, st_eig = mp.step_neutronics_6group(
        [1.0] * 32, [0.0] * 96,
        n_cells=16, n_energy_groups=2, n_steps=1, dx=10.0, dt=10.0,
        mode=ULG_MP_NUC_MODE_EIGENVALUE_PREC, use_keff_scaling=True,
    )
    _, _, st_nuc = mp.step_neutronics_6group(
        phi_eig, [0.0] * 96,
        n_cells=16, n_energy_groups=2, n_steps=250, dx=10.0, dt=10.0,
        mode=ULG_MP_NUC_MODE_TRANSIENT, use_keff_scaling=True,
    )
    assert 0.5 < st_nuc["k_eff"] < 2.5 and st_nuc["max_precursor_eq_err"] < 1e-10

    # 3. Stiff Rosenbrock-2 8-species Arrhenius chemistry
    sp_out, st_chem = mp.step_chemistry_rosenbrock2(
        [1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8],
        dt=1e-3, n_steps=200, temp_k=1400.0,
    )
    assert st_chem["max_stiffness_kfh"] > 900.0
    assert st_chem["max_elem_rel_err"] < 1e-14
    assert st_chem["min_concentration"] >= 0.0 and sp_out[2] > 0.5 and sp_out[6] > 0.1

    # 4. Relativistic Vay & Boris (gamma=100, v=100 m/s, cosmic-ray gamma=1e15) CPU + Metal Ds
    u_g100 = ULG_MP_C_LIGHT_SI * math.sqrt(100.0 * 100.0 - 1.0)
    _, _, _, _, st_vc = mp.step_accel_vay_boris(
        [0, 0, 0], [u_g100, 0, 0], [9.578833e7],
        dt=1e-10, n_steps=2000, B_field=(0.0, 0.0, 8.33), pusher_mode=ULG_MP_PUSHER_VAY, use_gpu=0,
    )
    _, _, _, _, st_bc = mp.step_accel_vay_boris(
        [0, 0, 0], [u_g100, 0, 0], [9.578833e7],
        dt=1e-10, n_steps=2000, B_field=(0.0, 0.0, 8.33), pusher_mode=ULG_MP_PUSHER_BORIS, use_gpu=0,
    )
    _, _, _, _, st_vg = mp.step_accel_vay_boris(
        [0, 0, 0], [u_g100, 0, 0], [9.578833e7],
        dt=1e-10, n_steps=2000, B_field=(0.0, 0.0, 8.33), pusher_mode=ULG_MP_PUSHER_VAY, use_gpu=1,
    )
    assert st_vc["max_rel_gamma_drift"] < 1e-12 and st_bc["max_rel_gamma_drift"] < 1e-12
    assert st_vg["max_rel_gamma_drift"] < 1e-6

    v_low = 100.0
    g_low = 1.0 / math.sqrt(1.0 - (v_low / ULG_MP_C_LIGHT_SI) ** 2)
    _, _, _, _, st_low = mp.step_accel_vay_boris(
        [0, 0, 0], [g_low * v_low, 0, 0], [9.578833e7],
        dt=1e-9, n_steps=500, B_field=(0.0, 0.0, 1.0), pusher_mode=ULG_MP_PUSHER_VAY, use_gpu=1,
    )
    assert st_low["max_rel_gm1_drift"] < 1e-6

    u_cr = ULG_MP_C_LIGHT_SI * 1e15
    _, _, g_crc, _, _ = mp.step_accel_vay_boris(
        [0, 0, 0], [u_cr, 0, 0], [9.578833e7],
        dt=1e-6, n_steps=50, E_field=(1e6, 0.0, 0.0), use_gpu=0,
    )
    _, _, g_crg, _, _ = mp.step_accel_vay_boris(
        [0, 0, 0], [u_cr, 0, 0], [9.578833e7],
        dt=1e-6, n_steps=50, E_field=(1e6, 0.0, 0.0), use_gpu=1,
    )
    cr_rel = abs(g_crg[0] - g_crc[0]) / max(abs(g_crc[0]), 1.0)
    assert math.isfinite(g_crg[0]) and cr_rel < 1e-6

    # 5. DEC 10^12:1 Cu/air potential + ferromagnetic Maxwell stress force
    dn = 16
    sigma, dmask, dval, bfield, mu_r, bmask = [], [], [], [], [], []
    B0 = 1.2
    for iz in range(dn):
        for iy in range(dn):
            for ix in range(dn):
                sigma.append(5.96e7 if ix < 8 else 5.96e-5)
                dmask.append(1 if (ix == 0 or ix == dn - 1) else 0)
                dval.append(1.0 if ix == 0 else 0.0)
                bfield.extend([0.0, 0.0, B0])
                mu_r.append(5000.0 if iz < 8 else 1.0)
                bmask.append(1 if iz < 8 else 0)
    phi_dec, st_dec = mp.solve_dec_potential(
        sigma, dmask, dval,
        nx=dn, ny=dn, nz=dn, max_iters=60, tol=1e-12,
        b_field=bfield, mu_r=mu_r, body_mask=bmask,
    )
    assert st_dec["converged"] is True and st_dec["relative_residual"] < 1e-12
    f_exact = (B0 * B0) / (2.0 * ULG_MP_MU0_SI) * (1.0 - 1.0 / 5000.0)
    f_err = abs(st_dec["maxwell_force"][2] - f_exact) / f_exact
    assert f_err < 1e-8 and math.isfinite(phi_dec[0])

    print(
        f"[PASS] Python 9. UlgMultiphysicsClient (v2.1, metal={mp.metal_available()}): "
        f"fvm_rel={fvm_rel:.2e} nuc_prec={st_nuc['max_precursor_eq_err']:.2e} "
        f"chem_elem={st_chem['max_elem_rel_err']:.2e} vay_g100_gpu={st_vg['max_rel_gamma_drift']:.2e} "
        f"cr1e15_rel={cr_rel:.2e} dec_res={st_dec['relative_residual']:.2e}"
    )


def test_multiphysics_pytorch_gradcheck_and_inverse_design() -> None:
    import torch
    from ulg_autograd import (
        UlgFvmHllcFn,
        UlgFvmHllcSpec,
        UlgVayPusherFn,
        UlgVayPusherSpec,
        ulg_fvm_hllc_torch,
        ulg_vay_push_torch,
    )
    from ulg_world import ULG_MP_C_LIGHT_SI

    assert hasattr(UlgVayPusherFn, "apply") and hasattr(UlgFvmHllcFn, "apply")

    # 1. Live torch.autograd.gradcheck on UlgVayPusherFn across (pos0, u0, E_field, B_field)
    vay_spec = UlgVayPusherSpec(
        q_over_m=(9.578833e7, 4.7894e7),
        dt=1.0e-9,
        n_steps=4,
        u_scale=ULG_MP_C_LIGHT_SI,
        e_scale=1.0e6,
        b_scale=1.0,
    )
    pos0 = torch.tensor([[0.1, -0.2, 0.05], [-0.15, 0.25, -0.1]], dtype=torch.float64, requires_grad=True)
    u0 = torch.tensor([[0.4, -0.2, 0.15], [-0.3, 0.5, 0.2]], dtype=torch.float64, requires_grad=True)
    E_in = torch.tensor([0.35, -0.25, 0.15], dtype=torch.float64, requires_grad=True)
    B_in = torch.tensor([0.2, -0.35, 1.4], dtype=torch.float64, requires_grad=True)
    assert torch.autograd.gradcheck(
        lambda p, u, e, b: ulg_vay_push_torch(p, u, e, b, vay_spec),
        (pos0, u0, E_in, B_in),
        eps=1e-6,
        atol=1e-5,
        rtol=1e-4,
    ) is True

    # 2. Live torch.autograd.gradcheck on UlgFvmHllcFn across (rho0, u0, p0)
    nf = 12
    fvm_spec = UlgFvmHllcSpec(dx=1.0 / nf, dt=0.008, n_steps=2, gamma=1.4, bc_mode=1)
    rho0 = torch.tensor(
        [1.0 + 0.16 * math.sin(2.0 * math.pi * (i + 0.37) / nf) for i in range(nf)],
        dtype=torch.float64, requires_grad=True,
    )
    vel0 = torch.tensor(
        [0.25 + 0.11 * math.cos(2.0 * math.pi * (i + 0.37) / nf) for i in range(nf)],
        dtype=torch.float64, requires_grad=True,
    )
    p0 = torch.tensor(
        [1.2 + 0.20 * math.cos(2.0 * math.pi * (i + 0.41) / nf) for i in range(nf)],
        dtype=torch.float64, requires_grad=True,
    )
    assert torch.autograd.gradcheck(
        lambda r, u, p: ulg_fvm_hllc_torch(r, u, p, fvm_spec),
        (rho0, vel0, p0),
        eps=1e-6,
        atol=1e-5,
        rtol=1e-4,
    ) is True

    # 3. Differentiable inverse design: optimize accelerator E-field to hit target beam gamma = 5.0
    inv_spec = UlgVayPusherSpec(
        q_over_m=(9.578833e7,),
        dt=1.0e-9,
        n_steps=20,
        u_scale=ULG_MP_C_LIGHT_SI,
        e_scale=1.0e8,
        b_scale=1.0,
    )
    beam_pos0 = torch.tensor([[0.0, 0.0, 0.0]], dtype=torch.float64)
    # Initial proton gamma_0 = 2.0 -> w_0 = sqrt(3)
    beam_u0 = torch.tensor([[math.sqrt(3.0), 0.0, 0.0]], dtype=torch.float64)
    beam_B = torch.tensor([0.0, 0.0, 0.5], dtype=torch.float64)
    E_opt = torch.nn.Parameter(torch.tensor([0.1, 0.0, 0.0], dtype=torch.float64))
    target_gamma = 5.0

    opt = torch.optim.LBFGS(
        [E_opt],
        lr=1.0,
        max_iter=30,
        tolerance_grad=1e-12,
        tolerance_change=1e-15,
        line_search_fn="strong_wolfe",
    )
    init_loss_box = [None]

    def closure() -> torch.Tensor:
        opt.zero_grad()
        _, _, gam_out = ulg_vay_push_torch(beam_pos0, beam_u0, E_opt, beam_B, inv_spec)
        loss = (gam_out[0] - target_gamma) ** 2
        if init_loss_box[0] is None:
            init_loss_box[0] = float(loss.item())
        loss.backward()
        return loss

    opt.step(closure)
    with torch.no_grad():
        _, _, gam_final = ulg_vay_push_torch(beam_pos0, beam_u0, E_opt, beam_B, inv_spec)
        final_gamma = float(gam_final[0].item())
    init_loss = float(init_loss_box[0] or 0.0)

    final_err = abs(final_gamma - target_gamma)
    assert final_err < 1e-6, f"Inverse design failed to reach gamma={target_gamma}: got {final_gamma}"
    e_si = (E_opt.detach().numpy() * inv_spec.e_scale).tolist()
    print(
        f"[PASS] Python 10. PyTorch gradcheck(UlgVayPusherFn & UlgFvmHllcFn)=PASS | "
        f"Inverse-design E-field optimization: gamma 2.0 -> {final_gamma:.9f} (target 5.0, err={final_err:.2e}, "
        f"loss {init_loss:.2e} -> {final_err**2:.2e}, E_x={e_si[0]:.3e} V/m)"
    )


def test_phase8_remediation_regressions() -> None:
    import torch
    from ulg_autograd import (
        UlgAdjointStepSpec,
        UlgFvmHllcSpec,
        UlgVayPusherSpec,
        ulg_fvm_hllc_torch,
        ulg_step_torch,
        ulg_vay_push_torch,
    )
    from ulg_world import (
        ULG_MP_C_LIGHT_SI,
        UlgEnvelopeExitError,
        UlgInvalidArgError,
        UlgMultiphysicsClient,
        UlgWorld,
    )

    mp = UlgMultiphysicsClient()
    c_si = ULG_MP_C_LIGHT_SI

    # 1. Python SDK vay_adjoint short/long cotangent rejection -> UlgInvalidArgError
    for kw in (
        {"dL_dpos_out": [1.0]},
        {"dL_dpos_out": [1.0, 2.0, 3.0, 4.0]},
        {"dL_du_out": [1.0, 2.0]},
        {"dL_du_out": [1.0, 2.0, 3.0, 4.0]},
        {"dL_dgamma_out": []},
        {"dL_dgamma_out": [1.0, 2.0]},
    ):
        try:
            mp.vay_adjoint(
                [0.0, 0.0, 0.0], [1e7, 0.0, 0.0], [1e7],
                dt=1e-9, n_steps=1, **kw,
            )
            raise AssertionError(f"Expected UlgInvalidArgError for bad cotangent {kw!r}")
        except UlgInvalidArgError:
            pass

    # 2. Python SDK step_fvm_hllc string arg & 1D contradictory nx rejection -> UlgInvalidArgError
    u_min = [1.0, 0.0, 2.5] * 4
    for bad_kw in (
        {"ny": "bad"},
        {"n_vars": "3"},
        {"dx": "0.1"},
        {"nx": 3, "ny": 1, "nz": 1},
    ):
        kw_call: dict[str, Any] = {"dx": 0.1, "dt": 0.005, "n_steps": 1}
        kw_call.update(bad_kw)
        try:
            mp.step_fvm_hllc(u_min, **kw_call)
            raise AssertionError(f"Expected UlgInvalidArgError for step_fvm_hllc({bad_kw!r})")
        except UlgInvalidArgError:
            pass

    # 3. UlgFvmHllcFn 2D tensor & shape mismatch rejection -> ValueError
    fspec = UlgFvmHllcSpec(dx=0.1, dt=0.008, n_steps=1, bc_mode=1)
    r2d = torch.ones((2, 3), dtype=torch.float64, requires_grad=True)
    u2d = torch.zeros((2, 3), dtype=torch.float64, requires_grad=True)
    p2d = torch.ones((2, 3), dtype=torch.float64, requires_grad=True)
    try:
        ulg_fvm_hllc_torch(r2d, u2d, p2d, fspec)
        raise AssertionError("Expected ValueError for 2D FVM tensors")
    except ValueError:
        pass
    try:
        ulg_fvm_hllc_torch(
            torch.ones(4, dtype=torch.float64),
            torch.zeros(5, dtype=torch.float64),
            torch.ones(4, dtype=torch.float64),
            fspec,
        )
        raise AssertionError("Expected ValueError for mismatched 1D FVM tensor lengths")
    except ValueError:
        pass

    # 4. PyTorch Apple Silicon MPS tensor forward + backward (when MPS available)
    mps_tested = False
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        mps_tested = True
        mps_dev = torch.device("mps")

        # 4a. UlgVayPusherFn on MPS
        vspec = UlgVayPusherSpec(
            q_over_m=(9.578833e7,), dt=1e-9, n_steps=3, u_scale=c_si, e_scale=1e6
        )
        p_m = torch.tensor([[0.1, -0.2, 0.05]], dtype=torch.float32, device=mps_dev, requires_grad=True)
        u_m = torch.tensor([[0.4, -0.2, 0.15]], dtype=torch.float32, device=mps_dev, requires_grad=True)
        E_m = torch.tensor([0.35, -0.25, 0.15], dtype=torch.float32, device=mps_dev, requires_grad=True)
        B_m = torch.tensor([0.2, -0.35, 1.4], dtype=torch.float32, device=mps_dev, requires_grad=True)
        po_m, uo_m, go_m = ulg_vay_push_torch(p_m, u_m, E_m, B_m, vspec)
        assert po_m.device.type == "mps" and uo_m.device.type == "mps" and go_m.device.type == "mps"
        (po_m.sum() + uo_m.sum() + go_m.sum()).backward()
        assert p_m.grad is not None and p_m.grad.device.type == "mps"
        assert E_m.grad is not None and E_m.grad.device.type == "mps"
        assert B_m.grad is not None and B_m.grad.device.type == "mps"

        # 4b. UlgFvmHllcFn on MPS
        r_m = torch.tensor([1.0, 1.1, 1.2, 1.05, 0.95, 1.0], dtype=torch.float32, device=mps_dev, requires_grad=True)
        v_m = torch.tensor([0.2, 0.25, 0.2, 0.15, 0.18, 0.22], dtype=torch.float32, device=mps_dev, requires_grad=True)
        pr_m = torch.tensor([1.0, 1.1, 1.15, 1.0, 0.95, 1.05], dtype=torch.float32, device=mps_dev, requires_grad=True)
        ro_m, uo2_m, po2_m, Eo2_m = ulg_fvm_hllc_torch(r_m, v_m, pr_m, fspec)
        assert ro_m.device.type == "mps" and po2_m.device.type == "mps" and Eo2_m.device.type == "mps"
        (ro_m.sum() + uo2_m.sum() + po2_m.sum() + Eo2_m.sum()).backward()
        assert r_m.grad is not None and r_m.grad.device.type == "mps"
        assert pr_m.grad is not None and pr_m.grad.device.type == "mps"

        # 4c. UlgAdjointStepFunction on MPS
        w_tmp = UlgWorld(max_particles=8, grid_n=8, enable_moonlab_materials=False)
        try:
            w_tmp.set_particles(
                pos_x=[0.4, 0.6], pos_y=[0.5, 0.5], pos_z=[0.5, 0.5],
                vel_x=[0.1, -0.1], vel_y=[0.0, 0.0], vel_z=[0.0, 0.0],
                mass=[0.05, 0.05], enthalpy=[1.5e5, 1.5e5], temperature=[320.0, 320.0],
                J=[1.0, 1.0], material_id=[0, 0],
            )
            aspec = UlgAdjointStepSpec.from_world(w_tmp, dt=1e-6, param_scales=(1e11, 1e10, 100.0))
        finally:
            w_tmp.close()
        ap_m = torch.tensor([[0.4, 0.5, 0.5], [0.6, 0.5, 0.5]], dtype=torch.float32, device=mps_dev, requires_grad=True)
        av_m = torch.tensor([[0.1, 0.0, 0.0], [-0.1, 0.0, 0.0]], dtype=torch.float32, device=mps_dev, requires_grad=True)
        aprm_m = torch.tensor([1.0, 0.5, 0.5], dtype=torch.float32, device=mps_dev, requires_grad=True)
        p1_m, v1_m = ulg_step_torch(ap_m, av_m, aprm_m, aspec)
        assert p1_m.device.type == "mps" and v1_m.device.type == "mps"
        (p1_m.sum() + v1_m.sum()).backward()
        assert ap_m.grad is not None and ap_m.grad.device.type == "mps"
        assert aprm_m.grad is not None and aprm_m.grad.device.type == "mps"

    # 5. Metal Ds gamma=1e15, B=(1,1,1), dt=1e-3 + 1.4e19 / dt=1e-45 parity & strict GPU fail-closed
    _, _, g_c, _, _ = mp.step_accel_vay_boris(
        [0, 0, 0], [c_si * 1e15, 0, 0], [9.578833e7],
        dt=1e-3, n_steps=10, B_field=(1.0, 1.0, 1.0), use_gpu=0,
    )
    _, _, g_g, _, st_g = mp.step_accel_vay_boris(
        [0, 0, 0], [c_si * 1e15, 0, 0], [9.578833e7],
        dt=1e-3, n_steps=10, B_field=(1.0, 1.0, 1.0), use_gpu=1,
    )
    assert abs(g_g[0] - g_c[0]) / max(abs(g_c[0]), 1.0) < 1e-6
    if sys.platform == "darwin":
        assert st_g["used_gpu"] is True
        try:
            mp.step_accel_vay_boris(
                [0, 0, 0], [c_si * 10.0, 0, 0], [9.578833e7],
                dt=1e-45, n_steps=5, E_field=(1e6, 0.0, 0.0), use_gpu=2,
            )
            raise AssertionError("Expected UlgEnvelopeExitError for dt=1e-45 use_gpu=2")
        except UlgEnvelopeExitError:
            pass

    print(
        f"[PASS] Python 11. Phase 8 Remediation Regressions: MPS={mps_tested} "
        f"(UlgAdjointStep+UlgVayPusher+UlgFvmHllc), 2D FVM reject, vay_adjoint cotangent guards, "
        f"step_fvm_hllc type/nx guards, Metal Ds 1e15+B (rel={abs(g_g[0]-g_c[0])/g_c[0]:.2e})"
    )


def test_phase9a_5of5_metal_adjoints_mps_inverse_and_http() -> None:
    import threading
    import urllib.error
    import urllib.request
    import torch
    from ulg_autograd import (
        UlgChemRosenbrockFn,
        UlgChemRosenbrockSpec,
        UlgDecPotentialFn,
        UlgDecPotentialSpec,
        UlgNeutronics6GroupFn,
        UlgNeutronics6GroupSpec,
        ulg_chem_rosenbrock_torch,
        ulg_dec_potential_torch,
        ulg_neutronics_6group_torch,
    )
    from ulg_world import (
        ULG_MP_C_LIGHT_SI,
        ULG_MP_NUC_MODE_EIGENVALUE_PREC,
        ULG_MP_NUC_MODE_TRANSIENT,
        ULG_MULTIPHYSICS_ABI_VERSION,
        UlgInvalidArgError,
        UlgMultiphysicsClient,
    )
    from ulgd_http_ws import UlgHttpWsServer

    assert hasattr(UlgChemRosenbrockFn, "apply")
    assert hasattr(UlgNeutronics6GroupFn, "apply")
    assert hasattr(UlgDecPotentialFn, "apply")

    mp = UlgMultiphysicsClient()
    assert mp.abi_version() == ULG_MULTIPHYSICS_ABI_VERSION == 0x00020200

    # ---- 1. Live Python Metal 3.0 GPU execution & parity across ALL 5 solvers ----
    # 1a. 3D FVM HLLC (6x6x6, n_vars=5) Metal parity
    nx3, ny3, nz3 = 6, 6, 6
    u3: list[float] = []
    for iz in range(nz3):
        for iy in range(ny3):
            for ix in range(nx3):
                core = (2 <= ix <= 3) and (2 <= iy <= 3) and (2 <= iz <= 3)
                rho = 1.4 if core else 0.7
                p = 1.5 if core else 0.45
                ux = 0.15 * math.sin(2.0 * math.pi * ix / nx3)
                uy = -0.12 * math.cos(2.0 * math.pi * iy / ny3)
                uz = 0.10 * math.sin(2.0 * math.pi * iz / nz3)
                u3.extend([rho, rho * ux, rho * uy, rho * uz, p / 0.4 + 0.5 * rho * (ux * ux + uy * uy + uz * uz)])
    u3_c, _ = mp.step_fvm_hllc(u3, dx=0.2, dy=0.2, dz=0.2, dt=0.01, n_steps=6, bc_mode=1, nx=nx3, ny=ny3, nz=nz3, n_vars=5, use_gpu=0)
    u3_g, st_fvm3_g = mp.step_fvm_hllc(u3, dx=0.2, dy=0.2, dz=0.2, dt=0.01, n_steps=6, bc_mode=1, nx=nx3, ny=ny3, nz=nz3, n_vars=5, use_gpu=1)
    fvm3_rel = math.sqrt(sum((a - b) ** 2 for a, b in zip(u3_g, u3_c)) / sum(b * b for b in u3_c))
    assert fvm3_rel < 1e-4

    # 1b. 6-Group Neutronics Metal Ds parity
    _, _, st_nuc_c = mp.step_neutronics_6group(
        [1.0] * (16 * 6), [0.0] * (16 * 6),
        n_cells=16, n_energy_groups=6, n_steps=200, dx=8.0, dt=10.0,
        mode=ULG_MP_NUC_MODE_EIGENVALUE_PREC, use_keff_scaling=True, use_gpu=0,
    )
    _, _, st_nuc_g = mp.step_neutronics_6group(
        [1.0] * (16 * 6), [0.0] * (16 * 6),
        n_cells=16, n_energy_groups=6, n_steps=200, dx=8.0, dt=10.0,
        mode=ULG_MP_NUC_MODE_EIGENVALUE_PREC, use_keff_scaling=True, use_gpu=1,
    )
    nuc_k_rel = abs(st_nuc_g["k_eff"] - st_nuc_c["k_eff"]) / abs(st_nuc_c["k_eff"])
    assert nuc_k_rel < 1e-5 and st_nuc_g["max_precursor_eq_err"] < 1e-5

    # 1c. Batched Stiff Rosenbrock-2 Chemistry Metal Ds parity (kf*h > 900)
    sp_batch = [1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8] * 16
    ct_batch = [1340.0 + 10.0 * c for c in range(16)]
    sp_c, _ = mp.step_chemistry_rosenbrock2(sp_batch, dt=1e-3, n_steps=100, temp_k=1400.0, cell_temp_k=ct_batch, use_gpu=0)
    sp_g, st_chem_g = mp.step_chemistry_rosenbrock2(sp_batch, dt=1e-3, n_steps=100, temp_k=1400.0, cell_temp_k=ct_batch, use_gpu=1)
    chem_rel = math.sqrt(sum((a - b) ** 2 for a, b in zip(sp_g, sp_c)) / sum(b * b for b in sp_c))
    assert st_chem_g["max_stiffness_kfh"] > 900.0 and st_chem_g["max_elem_rel_err"] < 1e-10 and chem_rel < 1e-5

    # 1d. 10^12:1 DEC Elliptic Potential Metal Ds parity
    dn = 10
    sig10, mask10, val10 = [], [], []
    for iz in range(dn):
        for iy in range(dn):
            for ix in range(dn):
                sig10.append(5.96e7 if ix < dn // 2 else 5.96e-5)
                mask10.append(1 if (ix == 0 or ix == dn - 1) else 0)
                val10.append(1.0 if ix == 0 else 0.0)
    phi_dc, _ = mp.solve_dec_potential(sig10, mask10, val10, nx=dn, ny=dn, nz=dn, max_iters=80, tol=1e-11, use_gpu=0)
    phi_dg, st_dec_g = mp.solve_dec_potential(sig10, mask10, val10, nx=dn, ny=dn, nz=dn, max_iters=80, tol=1e-11, use_gpu=1)
    dec_rel = math.sqrt(sum((a - b) ** 2 for a, b in zip(phi_dg, phi_dc)) / sum(b * b for b in phi_dc))
    assert st_dec_g["converged"] is True and st_dec_g["relative_residual"] < 1e-8 and dec_rel < 1e-6

    if sys.platform == "darwin":
        assert st_fvm3_g["used_gpu"] is True
        assert st_nuc_g["used_gpu"] is True
        assert st_chem_g["used_gpu"] is True
        assert st_dec_g["used_gpu"] is True

    # ---- 2. Live torch.autograd.gradcheck(eps=1e-6, atol=1e-5, rtol=1e-4) on ALL 3 NEW autograd fns ----
    # (UlgVayPusherFn & UlgFvmHllcFn already passed in test_multiphysics_pytorch_gradcheck_and_inverse_design -> 5/5 total!)
    # 2a. UlgChemRosenbrockFn gradcheck across (species0, temp_k, A_pre)
    chem_spec = UlgChemRosenbrockSpec(
        dt=5e-4,
        n_steps=3,
        temp_scale=1000.0,
        A_scale=(1.0e8, 1.0e8, 1.0e6),
    )
    sp0_t = torch.tensor(
        [
            [1.0, 2.8, 0.15, 0.45, 3.5, 1.8, 0.08, 0.7],
            [0.8, 2.4, 0.20, 0.60, 3.0, 1.5, 0.12, 0.9],
        ],
        dtype=torch.float64,
        requires_grad=True,
    )
    T0_t = torch.tensor([1.38, 1.46], dtype=torch.float64, requires_grad=True)
    A0_t = torch.tensor([2.5, 1.2, 5.0], dtype=torch.float64, requires_grad=True)
    assert torch.autograd.gradcheck(
        lambda s, t, a: ulg_chem_rosenbrock_torch(s, t, chem_spec, A_pre=a),
        (sp0_t, T0_t, A0_t),
        eps=1e-6,
        atol=1e-5,
        rtol=1e-4,
    ) is True

    # 2b. UlgNeutronics6GroupFn gradcheck across (phi0, prec0, sigma_a, nu_sigma_f)
    nuc_spec = UlgNeutronics6GroupSpec(
        n_steps=3,
        dx=8.0,
        dt=0.02,
        bc_mode=0,
        use_keff_scaling=False,
    )
    n_nc, n_ng = 4, 6
    phi0_t = torch.tensor(
        [[1.0 + 0.12 * math.sin(0.7 * (c * n_ng + g) + 0.2) for g in range(n_ng)] for c in range(n_nc)],
        dtype=torch.float64,
        requires_grad=True,
    )
    prec0_t = torch.tensor(
        [[0.2 + 0.05 * (c + k) for k in range(6)] for c in range(n_nc)],
        dtype=torch.float64,
        requires_grad=True,
    )
    base_sa_6 = [0.004, 0.008, 0.015, 0.025, 0.045, 0.080]
    base_nsf_6 = [0.005, 0.004, 0.006, 0.010, 0.025, 0.135]
    sa0_t = torch.tensor(
        [[base_sa_6[g] * (1.0 + 0.08 * c) for g in range(n_ng)] for c in range(n_nc)],
        dtype=torch.float64,
        requires_grad=True,
    )
    nsf0_t = torch.tensor(
        [[base_nsf_6[g] * (1.0 + 0.05 * (n_nc - 1 - c)) for g in range(n_ng)] for c in range(n_nc)],
        dtype=torch.float64,
        requires_grad=True,
    )
    assert torch.autograd.gradcheck(
        lambda ph, pr, sa, nsf: ulg_neutronics_6group_torch(ph, pr, sa, nsf, nuc_spec),
        (phi0_t, prec0_t, sa0_t, nsf0_t),
        eps=1e-6,
        atol=1e-5,
        rtol=1e-4,
    ) is True

    # 2c. UlgDecPotentialFn gradcheck across 3D (kappa, rhs)
    gd = 3
    dmask3, dval3 = [], []
    for iz in range(gd):
        for iy in range(gd):
            for ix in range(gd):
                dmask3.append(1 if (ix == 0 or ix == gd - 1) else 0)
                dval3.append(1.0 if ix == 0 else 0.0)
    dec_spec = UlgDecPotentialSpec(
        nx=gd, ny=gd, nz=gd,
        dirichlet_mask=tuple(dmask3),
        dirichlet_val=tuple(dval3),
        max_iters=140,
        tol=1e-13,
    )
    kap_t = torch.tensor(
        [[[1.0 + 0.5 * ix + 0.3 * iy + 0.2 * iz for ix in range(gd)] for iy in range(gd)] for iz in range(gd)],
        dtype=torch.float64,
        requires_grad=True,
    )
    rhs_t = torch.tensor(
        [[[0.2 * math.cos(0.4 * (iz * 9 + iy * 3 + ix) + 0.1) for ix in range(gd)] for iy in range(gd)] for iz in range(gd)],
        dtype=torch.float64,
        requires_grad=True,
    )
    assert torch.autograd.gradcheck(
        lambda k, r: ulg_dec_potential_torch(k, r, dec_spec),
        (kap_t, rhs_t),
        eps=1e-6,
        atol=1e-5,
        rtol=1e-4,
    ) is True

    # Fail-closed shape guards for new autograd functions & Python adjoint methods
    try:
        ulg_chem_rosenbrock_torch(torch.ones((2, 7), dtype=torch.float64), torch.ones(2, dtype=torch.float64), chem_spec)
        raise AssertionError("Expected ValueError for bad species shape (2, 7)")
    except ValueError:
        pass
    try:
        ulg_dec_potential_torch(torch.ones((gd, gd), dtype=torch.float64), None, dec_spec)
        raise AssertionError("Expected ValueError for 2D DEC kappa tensor")
    except ValueError:
        pass
    try:
        mp.chemistry_adjoint([1.0] * 7)
        raise AssertionError("Expected UlgInvalidArgError for non-multiple-of-8 chemistry_adjoint")
    except UlgInvalidArgError:
        pass

    # ---- 3. Live Apple Silicon MPS (device="mps", float32) forward + backward on ALL 3 NEW autograd fns ----
    mps_ok = False
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        mps_ok = True
        mps_dev = torch.device("mps")

        # 3a. UlgChemRosenbrockFn on MPS
        sp_m = sp0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        T_m = T0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        A_m = A0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        sp_out_m = ulg_chem_rosenbrock_torch(sp_m, T_m, chem_spec, A_pre=A_m)
        assert sp_out_m.device.type == "mps" and sp_out_m.dtype == torch.float32
        sp_out_m.sum().backward()
        assert sp_m.grad is not None and sp_m.grad.device.type == "mps" and bool(torch.isfinite(sp_m.grad).all())
        assert T_m.grad is not None and T_m.grad.device.type == "mps" and bool(torch.isfinite(T_m.grad).all())
        assert A_m.grad is not None and A_m.grad.device.type == "mps" and bool(torch.isfinite(A_m.grad).all())

        # 3b. UlgNeutronics6GroupFn on MPS
        ph_m = phi0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        pr_m = prec0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        sa_m = sa0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        nf_m = nsf0_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        pho_m, pro_m = ulg_neutronics_6group_torch(ph_m, pr_m, sa_m, nf_m, nuc_spec)
        assert pho_m.device.type == "mps" and pro_m.device.type == "mps"
        (pho_m.sum() + pro_m.sum()).backward()
        for t_check in (ph_m, pr_m, sa_m, nf_m):
            assert t_check.grad is not None and t_check.grad.device.type == "mps" and bool(torch.isfinite(t_check.grad).all())

        # 3c. UlgDecPotentialFn on MPS
        k_m = kap_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        r_m = rhs_t.detach().to(dtype=torch.float32, device=mps_dev).requires_grad_(True)
        phi_m = ulg_dec_potential_torch(k_m, r_m, dec_spec)
        assert phi_m.device.type == "mps" and phi_m.dtype == torch.float32
        phi_m.sum().backward()
        assert k_m.grad is not None and k_m.grad.device.type == "mps" and bool(torch.isfinite(k_m.grad).all())
        assert r_m.grad is not None and r_m.grad.device.type == "mps" and bool(torch.isfinite(r_m.grad).all())

    # ---- 4. 3 NEW Live Differentiable Inverse-Design Optimizations (monotonic loss collapse) ----
    # 4a. DEC 3D Conductivity Target-Potential Inverse Design (4x4x4)
    g4 = 4
    dm4, dv4 = [], []
    for iz in range(g4):
        for iy in range(g4):
            for ix in range(g4):
                dm4.append(1 if (ix == 0 or ix == g4 - 1) else 0)
                dv4.append(1.0 if ix == 0 else 0.0)
    dec_inv_spec = UlgDecPotentialSpec(
        nx=g4, ny=g4, nz=g4,
        dirichlet_mask=tuple(dm4),
        dirichlet_val=tuple(dv4),
        max_iters=140,
        tol=1e-13,
    )
    kap_true = torch.ones((g4, g4, g4), dtype=torch.float64)
    kap_true[1:3, 1:3, 1:3] = 8.0
    kap_true[:, :, 2] = 0.25
    rhs_zero = torch.zeros((g4, g4, g4), dtype=torch.float64)
    with torch.no_grad():
        phi_target = ulg_dec_potential_torch(kap_true, rhs_zero, dec_inv_spec)

    log_kap = torch.nn.Parameter(torch.zeros((g4, g4, g4), dtype=torch.float64))
    dec_losses: list[float] = []
    opt_dec = torch.optim.LBFGS(
        [log_kap], lr=1.0, max_iter=35, tolerance_grad=1e-12, tolerance_change=1e-15, line_search_fn="strong_wolfe"
    )

    def _dec_closure() -> torch.Tensor:
        opt_dec.zero_grad()
        phi_pred = ulg_dec_potential_torch(torch.exp(log_kap.clamp(-4.0, 4.0)), rhs_zero, dec_inv_spec)
        loss = torch.mean((phi_pred - phi_target) ** 2)
        loss.backward()
        return loss

    dec_loss0 = float(_dec_closure().item())
    dec_losses.append(dec_loss0)
    for _ in range(3):
        opt_dec.step(_dec_closure)
        with torch.no_grad():
            phi_cur = ulg_dec_potential_torch(torch.exp(log_kap.clamp(-4.0, 4.0)), rhs_zero, dec_inv_spec)
            dec_losses.append(float(torch.mean((phi_cur - phi_target) ** 2).item()))
    assert dec_losses[-1] < dec_losses[0] * 1e-4, f"DEC inverse design did not collapse: {dec_losses}"
    for a, b in zip(dec_losses, dec_losses[1:]):
        assert b <= a + 1e-14, f"DEC inverse design loss not monotonic: {dec_losses}"

    # 4b. Neutronics Absorption / Control-Rod Target-Flux Inverse Design (6-cell 2-group critical slab)
    nuc_inv_spec = UlgNeutronics6GroupSpec(n_steps=4, dx=8.0, dt=0.05, bc_mode=0, use_keff_scaling=True)
    n_rod = 6
    phi_init_rod = torch.ones((n_rod, 2), dtype=torch.float64)
    prec_init_rod = torch.full((n_rod, 6), 0.1, dtype=torch.float64)
    nsf_rod = torch.tensor([[0.006, 0.135]] * n_rod, dtype=torch.float64)
    sa_true = torch.tensor(
        [
            [0.010, 0.085],
            [0.012, 0.110],
            [0.016, 0.165],  # B4C control rod inserted in core center
            [0.016, 0.165],
            [0.012, 0.110],
            [0.010, 0.085],
        ],
        dtype=torch.float64,
    )
    with torch.no_grad():
        phi_rod_target, _ = ulg_neutronics_6group_torch(phi_init_rod, prec_init_rod, sa_true, nsf_rod, nuc_inv_spec)

    log_sa = torch.nn.Parameter(torch.log(torch.tensor([[0.005, 0.080]] * n_rod, dtype=torch.float64)))
    nuc_losses: list[float] = []
    opt_nuc = torch.optim.LBFGS(
        [log_sa], lr=1.0, max_iter=35, tolerance_grad=1e-12, tolerance_change=1e-15, line_search_fn="strong_wolfe"
    )

    def _nuc_closure() -> torch.Tensor:
        opt_nuc.zero_grad()
        phi_p, _ = ulg_neutronics_6group_torch(
            phi_init_rod, prec_init_rod, 0.005 + torch.exp(log_sa.clamp(-6.0, 0.0)), nsf_rod, nuc_inv_spec
        )
        loss = torch.mean((phi_p - phi_rod_target) ** 2)
        loss.backward()
        return loss

    nuc_losses.append(float(_nuc_closure().item()))
    for _ in range(3):
        opt_nuc.step(_nuc_closure)
        with torch.no_grad():
            phi_p, _ = ulg_neutronics_6group_torch(
                phi_init_rod, prec_init_rod, 0.005 + torch.exp(log_sa.clamp(-6.0, 0.0)), nsf_rod, nuc_inv_spec
            )
            nuc_losses.append(float(torch.mean((phi_p - phi_rod_target) ** 2).item()))
    assert nuc_losses[-1] < nuc_losses[0] * 1e-4, f"Neutronics control-rod inverse design failed: {nuc_losses}"
    for a, b in zip(nuc_losses, nuc_losses[1:]):
        assert b <= a + 1e-14, f"Neutronics inverse design loss not monotonic: {nuc_losses}"

    # 4c. Chemistry Reactor Temperature / Yield Inverse Design (stiff Rosenbrock-2 kinetic ignition ramp)
    chem_inv_spec = UlgChemRosenbrockSpec(dt=2e-5, n_steps=8, temp_scale=1000.0)
    sp_reactor0 = torch.tensor([[1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8]], dtype=torch.float64)
    T_true = torch.tensor([1.42], dtype=torch.float64)  # 1420 K
    with torch.no_grad():
        sp_target = ulg_chem_rosenbrock_torch(sp_reactor0, T_true, chem_inv_spec)
        target_co2 = sp_target[0, 2].clone()
        target_feo = sp_target[0, 6].clone()

    T_param = torch.nn.Parameter(torch.tensor([1.18], dtype=torch.float64))  # Start at 1180 K
    chem_losses: list[float] = []
    opt_chem = torch.optim.LBFGS(
        [T_param], lr=0.1, max_iter=40, tolerance_grad=1e-13, tolerance_change=1e-16, line_search_fn="strong_wolfe"
    )

    def _chem_closure() -> torch.Tensor:
        opt_chem.zero_grad()
        sp_p = ulg_chem_rosenbrock_torch(sp_reactor0, T_param.clamp(0.7, 2.5), chem_inv_spec)
        loss = (sp_p[0, 2] - target_co2) ** 2 + (sp_p[0, 6] - target_feo) ** 2
        loss.backward()
        return loss

    chem_losses.append(float(_chem_closure().item()))
    for _ in range(3):
        opt_chem.step(_chem_closure)
        with torch.no_grad():
            sp_p = ulg_chem_rosenbrock_torch(sp_reactor0, T_param.clamp(0.7, 2.5), chem_inv_spec)
            chem_losses.append(float(((sp_p[0, 2] - target_co2) ** 2 + (sp_p[0, 6] - target_feo) ** 2).item()))
    T_recovered_k = float(T_param.item()) * 1000.0
    assert chem_losses[-1] < chem_losses[0] * 1e-8 and abs(T_recovered_k - 1420.0) < 1e-2, (
        f"Chemistry temperature inverse design failed: T={T_recovered_k}, losses={chem_losses}"
    )
    for a, b in zip(chem_losses, chem_losses[1:]):
        assert b <= a + 1e-14, f"Chemistry inverse design loss not monotonic: {chem_losses}"

    # ---- 5. Live loopback HTTP POST /v1/multiphysics/adjoint across ALL 5 solvers + 400/503 guards ----
    with tempfile.TemporaryDirectory(prefix="ulg_http_adj_") as tmpdir:
        server = UlgHttpWsServer(("127.0.0.1", 0), checkpoint_dir=tmpdir)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base_url = f"http://127.0.0.1:{port}"
        try:
            with urllib.request.urlopen(f"{base_url}/health", timeout=5) as resp:
                h = json.loads(resp.read().decode("utf-8"))
                assert h["version"] == "2.2.0"
                assert h["multiphysics_abi_version"] == "0x00020200"
                assert "/v1/multiphysics/adjoint" in h["endpoints"]

            def post_adj(payload: dict[str, Any]) -> dict[str, Any]:
                req = urllib.request.Request(
                    f"{base_url}/v1/multiphysics/adjoint",
                    data=json.dumps(payload, allow_nan=False).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=10) as resp:
                    assert resp.status == 200
                    return json.loads(resp.read().decode("utf-8"))

            # 5a. fvm_hllc
            r_fvm = post_adj({
                "solver": "fvm_hllc",
                "rho0": [1.0, 1.1, 1.2, 1.05, 0.95, 1.0],
                "u0": [0.2, 0.25, 0.2, 0.15, 0.18, 0.22],
                "p0": [1.0, 1.1, 1.15, 1.0, 0.95, 1.05],
                "dL_dp_out": [1.0, 0.0, -0.5, 0.5, 0.0, 0.25],
                "dx": 0.1, "dt": 0.008, "n_steps": 2, "bc_mode": 1,
            })
            assert r_fvm["solver"] == "fvm_hllc" and len(r_fvm["dL_dp0"]) == 6
            assert any(abs(x) > 1e-6 for x in r_fvm["dL_dp0"])

            # 5b. accel_vay_boris
            r_vay = post_adj({
                "solver": "accel_vay_boris",
                "pos0": [0.0, 0.0, 0.0],
                "u0": [0.4 * ULG_MP_C_LIGHT_SI, 0.0, 0.0],
                "q_over_m": [9.578833e7],
                "E_field": [1e6, 0.0, 0.0],
                "B_field": [0.0, 0.0, 1.0],
                "dt": 1e-9, "n_steps": 3,
                "dL_dgamma_out": [1.0],
            })
            assert r_vay["solver"] == "accel_vay_boris" and len(r_vay["dL_dE"]) == 3
            assert abs(r_vay["dL_dE"][0]) > 0.0

            # 5c. chemistry_rosenbrock2
            r_chem = post_adj({
                "solver": "chemistry_rosenbrock2",
                "species0": [1.0, 2.8, 0.15, 0.45, 3.5, 1.8, 0.08, 0.7],
                "dL_dspecies_out": [0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0],
                "dt": 5e-4, "n_steps": 3, "temp_k": 1400.0,
            })
            assert r_chem["solver"] == "chemistry_rosenbrock2" and len(r_chem["dL_dtemp_k"]) == 1 and len(r_chem["dL_dA_f"]) == 3
            assert abs(r_chem["dL_dtemp_k"][0]) > 0.0

            # 5d. neutronics_6group
            r_nuc = post_adj({
                "solver": "neutronics_6group",
                "n_cells": 2, "n_energy_groups": 2, "n_steps": 2, "dx": 8.0, "dt": 0.02,
                "phi0": [1.0, 0.8, 1.1, 0.9],
                "prec0": [0.1] * 12,
                "dL_dphi_out": [1.0, 1.0, 1.0, 1.0],
            })
            assert r_nuc["solver"] == "neutronics_6group" and len(r_nuc["dL_dsigma_a"]) == 4 and len(r_nuc["dL_dnu_sigma_f"]) == 4
            assert all(x < 0.0 for x in r_nuc["dL_dsigma_a"])  # more absorption reduces flux!

            # 5e. dec_potential
            r_dec = post_adj({
                "solver": "dec_potential",
                "nx": gd, "ny": gd, "nz": gd,
                "sigma": [1.0] * (gd ** 3),
                "dirichlet_mask": dmask3,
                "dirichlet_val": dval3,
                "dL_dphi_out": [1.0] * (gd ** 3),
                "max_iters": 120, "tol": 1e-12,
            })
            assert r_dec["solver"] == "dec_potential" and len(r_dec["dL_dsigma"]) == gd ** 3 and len(r_dec["dL_drhs"]) == gd ** 3
            assert any(abs(x) > 1e-6 for x in r_dec["dL_dsigma"])

            # 5f. Fail-closed HTTP 400 checks (invalid solver, NaN, bad shape, work-cap exceeded)
            for bad_body in (
                b'{"solver":"bogus"}',
                b'{"solver":"chemistry_rosenbrock2","species0":[NaN,1,0,0,1,0,0,0]}',
                json.dumps({"solver": "dec_potential", "nx": 2, "ny": 2, "nz": 2, "sigma": [1.0] * 7, "dirichlet_mask": [1] * 8, "dirichlet_val": [0.0] * 8}).encode("utf-8"),
                json.dumps({"solver": "fvm_hllc", "rho0": [1.0] * 1000, "p0": [1.0] * 1000, "dx": 0.1, "dt": 0.001, "n_steps": 1500}).encode("utf-8"),
                json.dumps({"solver": "neutronics_6group", "n_cells": 500, "n_energy_groups": 6, "n_steps": 500, "phi0": [1.0] * 3000, "prec0": [0.0] * 3000}).encode("utf-8"),
            ):
                breq = urllib.request.Request(
                    f"{base_url}/v1/multiphysics/adjoint",
                    data=bad_body,
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                try:
                    urllib.request.urlopen(breq, timeout=5)
                    raise AssertionError(f"Expected HTTP 400 for {bad_body[:100]!r}")
                except urllib.error.HTTPError as err:
                    assert err.code == 400, f"Expected HTTP 400, got {err.code}"

            # 5g. Semaphore saturation -> HTTP 503 on /v1/multiphysics/adjoint
            held = []
            for _ in range(4):
                assert server.ulg_state._mp_semaphore.acquire(blocking=False)
                held.append(1)
            try:
                busy_req = urllib.request.Request(
                    f"{base_url}/v1/multiphysics/adjoint",
                    data=json.dumps({
                        "solver": "chemistry_rosenbrock2",
                        "species0": [1.0, 2.8, 0.15, 0.45, 3.5, 1.8, 0.08, 0.7],
                        "dt": 5e-4, "n_steps": 1, "temp_k": 1400.0,
                    }).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                try:
                    urllib.request.urlopen(busy_req, timeout=5)
                    raise AssertionError("Expected HTTP 503 on saturated /v1/multiphysics/adjoint")
                except urllib.error.HTTPError as err:
                    assert err.code == 503, f"Expected HTTP 503, got {err.code}"
            finally:
                for _ in held:
                    server.ulg_state._mp_semaphore.release()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)

    print(
        f"[PASS] Python 12. Phase 9A 5/5 Metal+Adjoints+MPS+Inverse+HTTP: "
        f"Metal(fvm3d={fvm3_rel:.2e}, nuc6_k={nuc_k_rel:.2e}, chem={chem_rel:.2e}, dec1e12={dec_rel:.2e}) | "
        f"gradcheck(5/5)=PASS MPS(5/5)={mps_ok} | "
        f"InvDesign: DEC({dec_losses[0]:.2e}->{dec_losses[-1]:.2e}) "
        f"Nuc({nuc_losses[0]:.2e}->{nuc_losses[-1]:.2e}) "
        f"Chem({chem_losses[0]:.2e}->{chem_losses[-1]:.2e}, T={T_recovered_k:.2f}K) | "
        f"HTTP /v1/multiphysics/adjoint (5/5 + 400 + 503)=PASS"
    )


def test_phase9a_pro_audit_regressions() -> None:
    """Phase 9A Pro Audit regression suite: bool rejection, AUTO CPU fallback, ultra-low T chemistry."""
    from ulg_world import ULG_MP_NUC_MODE_TRANSIENT, UlgMultiphysicsClient

    mp = UlgMultiphysicsClient()

    # 1. LOW-1: Python FFI _to_finite_float bool rejection in fvm_adjoint, step_accel_vay_boris, vay_adjoint
    for fn, kwargs in (
        (mp.fvm_adjoint, {"rho0": [1.0, 1.0], "p0": [1.0, 1.0], "dx": True, "dt": 0.01}),
        (mp.fvm_adjoint, {"rho0": [1.0, 1.0], "p0": [1.0, 1.0], "dx": 0.1, "dt": False}),
        (mp.fvm_adjoint, {"rho0": [1.0, 1.0], "p0": [1.0, 1.0], "dx": 0.1, "dt": 0.01, "gamma": True}),
        (mp.step_accel_vay_boris, {"pos": [0.0, 0.0, 0.0], "u_vel": [1.0, 0.0, 0.0], "q_over_m": [1.0], "dt": True}),
        (mp.step_accel_vay_boris, {"pos": [0.0, 0.0, 0.0], "u_vel": [1.0, 0.0, 0.0], "q_over_m": [1.0], "dt": 1e-9, "c_light": False}),
        (mp.vay_adjoint, {"pos0": [0.0, 0.0, 0.0], "u0": [1.0, 0.0, 0.0], "q_over_m": [1.0], "dt": True}),
        (mp.vay_adjoint, {"pos0": [0.0, 0.0, 0.0], "u0": [1.0, 0.0, 0.0], "q_over_m": [1.0], "dt": 1e-9, "c_light": False}),
    ):
        try:
            fn(**kwargs)
            raise AssertionError(f"Expected UlgInvalidArgError for bool float arg in {fn.__name__}({kwargs})")
        except UlgInvalidArgError:
            pass

    # 2. HIGH-1: DEC 4x4x4 10^15:1 contrast + rhs=1e25 AUTO fallback vs strict GPU UlgEnvelopeExitError
    dn = 4
    sig_dec = [1e5 if (ix < 2) else 1e-10 for _iz in range(dn) for _iy in range(dn) for ix in range(dn)]
    rhs_dec = [1e25] * (dn ** 3)
    dmask_dec = [1 if (ix == 0 or ix == dn - 1) else 0 for _iz in range(dn) for _iy in range(dn) for ix in range(dn)]
    dval_dec = [1.0 if ix == 0 else 0.0 for _iz in range(dn) for _iy in range(dn) for ix in range(dn)]
    phi_c, st_c = mp.solve_dec_potential(
        sig_dec, dmask_dec, dval_dec, nx=dn, ny=dn, nz=dn, rhs=rhs_dec, max_iters=200, tol=1e-12, use_gpu=0
    )
    phi_a, st_a = mp.solve_dec_potential(
        sig_dec, dmask_dec, dval_dec, nx=dn, ny=dn, nz=dn, rhs=rhs_dec, max_iters=200, tol=1e-12, use_gpu=1
    )
    assert st_c["converged"] and st_a["converged"] and st_a["used_gpu"] is False
    assert all(
        math.isfinite(pa) and abs(pa - pc) <= 1e-13 * max(abs(pc), 1.0)
        for pa, pc in zip(phi_a, phi_c)
    )
    if sys.platform == "darwin" and mp.metal_available():
        try:
            mp.solve_dec_potential(
                sig_dec, dmask_dec, dval_dec, nx=dn, ny=dn, nz=dn, rhs=rhs_dec, max_iters=200, tol=1e-12, use_gpu=2
            )
            raise AssertionError("Expected UlgEnvelopeExitError on DEC 1e15:1 rhs=1e25 with use_gpu=2")
        except UlgEnvelopeExitError:
            pass

    # 3. HIGH-2: Neutronics derived-operator overflow AUTO fallback vs strict GPU UlgEnvelopeExitError
    nuc_kwargs = dict(
        n_cells=4,
        n_energy_groups=2,
        n_steps=2,
        dx=1e-6,
        dt=1e-10,
        bc_mode=1,
        mode=ULG_MP_NUC_MODE_TRANSIENT,
        D=[1e19, 1e19],
        sigma_t=[1e19, 1e19],
        nu_sigma_f=[1e19, 1e19],
    )
    nphi_c, nprec_c, nst_c = mp.step_neutronics_6group([1e15] * 8, [0.0] * 24, use_gpu=0, **nuc_kwargs)
    nphi_a, nprec_a, nst_a = mp.step_neutronics_6group([1e15] * 8, [0.0] * 24, use_gpu=1, **nuc_kwargs)
    assert nst_a["used_gpu"] is False
    assert all(math.isfinite(a) and abs(a - c) <= 1e-13 * max(abs(c), 1.0) for a, c in zip(nphi_a, nphi_c))
    assert all(math.isfinite(a) and abs(a - c) <= 1e-13 * max(abs(c), 1.0) for a, c in zip(nprec_a, nprec_c))
    if sys.platform == "darwin" and mp.metal_available():
        try:
            mp.step_neutronics_6group([1e15] * 8, [0.0] * 24, use_gpu=2, **nuc_kwargs)
            raise AssertionError("Expected UlgEnvelopeExitError on Neutronics derived-op overflow with use_gpu=2")
        except UlgEnvelopeExitError:
            pass

    # 4. MEDIUM-2: chemistry_adjoint at ultra-low T = 1e-200
    sp0 = [1.0, 2.0, 0.2, 0.5, 3.0, 1.5, 0.1, 0.4]
    res_null = mp.chemistry_adjoint(sp0, dL_dspecies_out=None, dt=1e-3, n_steps=2, temp_k=1e-200)
    assert res_null["dL_dtemp_k"] == [0.0] and res_null["dL_dA_f"] == [0.0, 0.0, 0.0]
    assert res_null["dL_dspecies0"] == [0.0] * 8
    cot = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
    res_cot = mp.chemistry_adjoint(sp0, dL_dspecies_out=cot, dt=1e-3, n_steps=2, temp_k=1e-200)
    assert res_cot["dL_dtemp_k"] == [0.0] and res_cot["dL_dA_f"] == [0.0, 0.0, 0.0]
    assert all(abs(g - c) <= 1e-15 for g, c in zip(res_cot["dL_dspecies0"], cot))

    print(
        "[PASS] Python 13. Phase 9A Pro Audit Regressions: bool-float rejection (3/3), "
        "DEC 1e15:1 & Nuc6 AUTO CPU fallback + strict GPU EnvelopeExit, Chem T=1e-200=PASS"
    )


def main() -> int:
    print("=== libulg_core Python SDK + DLPack + Env + AD + HTTP/WS/MCP Verification Suite ===")
    test_core_world_and_fail_closed_guards()
    test_dlpack_zero_copy()
    test_h2_custom_lib_path_dlpack_and_fork()
    test_h4_python_uint32_and_adjoint_guards()
    test_gymnasium_single_and_batched_envs()
    test_mcp_stdio_roundtrip()
    test_abi_v2_fingerprint_and_proto_checkpoint()
    test_gpu_metal_and_fail_closed_backends()
    test_pytorch_gradcheck_and_jax_vjp()
    test_ulgd_http_ws_protobuf_live()
    test_multiphysics_sdk_and_metal_parity()
    test_multiphysics_pytorch_gradcheck_and_inverse_design()
    test_phase8_remediation_regressions()
    test_phase9a_5of5_metal_adjoints_mps_inverse_and_http()
    test_phase9a_pro_audit_regressions()
    print("=== ALL PYTHON SDK, AD, GPU, 5/5 MULTIPHYSICS, HTTP/WS & MCP TESTS PASSED ===")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

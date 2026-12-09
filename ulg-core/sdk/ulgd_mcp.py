#!/usr/bin/env python3
"""
ULG 2.0 Headless MCP / JSON-RPC 2.0 World-Model Server (`ulgd_mcp.py`).

Pure Python standard-library JSON-RPC 2.0 server over stdio backed by
`libulg_core.dylib` through `ulg-core/sdk/python/ulg_world.py`.

Supported JSON-RPC methods:
  - initialize
  - notifications/initialized
  - ping
  - tools/list
  - tools/call

Exposed MCP tools:
  1. world_create
  2. world_destroy
  3. world_step
  4. world_fork
  5. world_restore
  6. world_query_field
  7. world_adjoint_step
  8. world_checkpoint_save
  9. world_checkpoint_load
 10. world_receipt
 11. world_rlvr_verify
"""

from __future__ import annotations

import json
import math
import os
import random
import shutil
import sys
import tempfile
import uuid
from pathlib import Path
from typing import Any

_SDK_PYTHON_DIR = Path(__file__).resolve().parent / "python"
if str(_SDK_PYTHON_DIR) not in sys.path:
    sys.path.insert(0, str(_SDK_PYTHON_DIR))

from ulg_world import UlgError, UlgWorld  # noqa: E402

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {"name": "ulgd-mcp", "version": "2.0.0"}

MAX_WORLDS = 64
MAX_PARTICLES = 4096
MIN_GRID_N = 6
MAX_GRID_N = 64
MAX_SUBSTEPS = 10000
MAX_STDIO_LINE_BYTES = 16 * 1024 * 1024

TOOL_DEFINITIONS: list[dict[str, Any]] = [
    {
        "name": "world_create",
        "description": "Create a deterministic f64 MLS-MPM/quench ULG world with live MoonLab closure and optional SbNN surrogate.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "num_particles": {"type": "integer", "minimum": 1, "maximum": MAX_PARTICLES, "default": 8},
                "max_particles": {"type": "integer", "minimum": 1, "maximum": MAX_PARTICLES, "default": 64},
                "grid_n": {"type": "integer", "minimum": MIN_GRID_N, "maximum": MAX_GRID_N, "default": 16},
                "domain_size": {"type": "number", "exclusiveMinimum": 0, "default": 1.0},
                "conservation_tol": {"type": "number", "minimum": 0, "default": 0.001},
                "enable_moonlab_materials": {"type": "boolean", "default": True},
                "enable_sbnn_surrogate": {"type": "boolean", "default": False},
                "strict_conservation_fail": {"type": "boolean", "default": False},
                "surrogate_weight_scale": {"type": "number", "default": 1.0},
                "seed": {"type": "integer", "default": 0},
            },
        },
    },
    {
        "name": "world_destroy",
        "description": "Destroy a managed ULG world handle and release its native memory.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id"],
            "properties": {"world_id": {"type": "string"}},
        },
    },
    {
        "name": "world_step",
        "description": "Advance a ULG world deterministically by dt seconds across substeps.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id", "dt"],
            "properties": {
                "world_id": {"type": "string"},
                "dt": {"type": "number", "exclusiveMinimum": 0},
                "substeps": {"type": "integer", "minimum": 1, "maximum": MAX_SUBSTEPS, "default": 1},
                "control": {
                    "type": "array",
                    "items": {"type": "number"},
                    "minItems": 4,
                    "maxItems": 4,
                },
            },
        },
    },
    {
        "name": "world_fork",
        "description": "O(1) Copy-on-Write fork of an existing ULG world.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id"],
            "properties": {"world_id": {"type": "string"}},
        },
    },
    {
        "name": "world_restore",
        "description": "Restore a ULG world in O(1) to a previously forked snapshot world.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id", "snapshot_world_id"],
            "properties": {
                "world_id": {"type": "string"},
                "snapshot_world_id": {"type": "string"},
            },
        },
    },
    {
        "name": "world_query_field",
        "description": "Interpolate density, velocity, pressure, temperature, enthalpy, and melt fraction via quadratic B-splines.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id", "x", "y", "z"],
            "properties": {
                "world_id": {"type": "string"},
                "x": {"type": "number"},
                "y": {"type": "number"},
                "z": {"type": "number"},
            },
        },
    },
    {
        "name": "world_adjoint_step",
        "description": "Compute exact reverse-mode adjoint sensitivities (dL/dk_vol, dL/dmu_shear, dL/dk_thermal, dL/dpos_0, dL/dJ_0).",
        "inputSchema": {
            "type": "object",
            "required": ["world_id", "dt"],
            "properties": {
                "world_id": {"type": "string"},
                "dt": {"type": "number", "exclusiveMinimum": 0},
                "dL_dpos": {"type": "array", "items": {"type": "number"}},
                "dL_dvel": {"type": "array", "items": {"type": "number"}},
            },
        },
    },
    {
        "name": "world_checkpoint_save",
        "description": "Write a deterministic SHA-256 authenticated binary checkpoint inside the server checkpoint root.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id", "path"],
            "properties": {
                "world_id": {"type": "string"},
                "path": {"type": "string"},
            },
        },
    },
    {
        "name": "world_checkpoint_load",
        "description": "Load and cryptographically verify a binary checkpoint inside the server checkpoint root via TensorCore SHA-256.",
        "inputSchema": {
            "type": "object",
            "required": ["path"],
            "properties": {"path": {"type": "string"}},
        },
    },
    {
        "name": "world_receipt",
        "description": "Emit the live TensorCore FIPS 180-4 SHA-256 JSON telemetry receipt for a world.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id"],
            "properties": {"world_id": {"type": "string"}},
        },
    },
    {
        "name": "world_rlvr_verify",
        "description": "Run fail-closed RLVR conservation, envelope, and cryptographic digest verification on a world.",
        "inputSchema": {
            "type": "object",
            "required": ["world_id"],
            "properties": {"world_id": {"type": "string"}},
        },
    },
]


class _JsonRpcInvalidParamsError(ValueError):
    """Raised when tool parameters violate schema, bounds, or path-confinement rules."""


def _reject_nonfinite(constant: str) -> Any:
    raise ValueError(f"Non-finite JSON constant not allowed: {constant}")


def _require_int(
    args: dict[str, Any],
    key: str,
    *,
    default: int | None = None,
    min_val: int | None = None,
    max_val: int | None = None,
) -> int:
    if key not in args:
        if default is None:
            raise _JsonRpcInvalidParamsError(f"Missing required integer parameter: {key}")
        val = default
    else:
        raw = args[key]
        if isinstance(raw, bool) or not isinstance(raw, int):
            raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be an integer")
        val = raw
    if min_val is not None and val < min_val:
        raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be >= {min_val}, got {val}")
    if max_val is not None and val > max_val:
        raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be <= {max_val}, got {val}")
    return val


def _require_finite_float(
    args: dict[str, Any],
    key: str,
    *,
    default: float | None = None,
    gt: float | None = None,
    ge: float | None = None,
) -> float:
    if key not in args:
        if default is None:
            raise _JsonRpcInvalidParamsError(f"Missing required numeric parameter: {key}")
        val = float(default)
    else:
        raw = args[key]
        if isinstance(raw, bool) or not isinstance(raw, (int, float)):
            raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be a finite number")
        val = float(raw)
    if not math.isfinite(val):
        raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be finite")
    if gt is not None and not (val > gt):
        raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be > {gt}, got {val}")
    if ge is not None and not (val >= ge):
        raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be >= {ge}, got {val}")
    return val


def _require_bool(args: dict[str, Any], key: str, *, default: bool) -> bool:
    if key not in args:
        return default
    raw = args[key]
    if not isinstance(raw, bool):
        raise _JsonRpcInvalidParamsError(f"Parameter {key!r} must be a boolean")
    return raw


def _require_finite_float_list(raw: Any, name: str, *, exact_len: int | None = None) -> list[float]:
    if not isinstance(raw, list):
        raise _JsonRpcInvalidParamsError(f"Parameter {name!r} must be an array of finite numbers")
    if exact_len is not None and len(raw) != exact_len:
        raise _JsonRpcInvalidParamsError(f"Parameter {name!r} must have length {exact_len}")
    out: list[float] = []
    for item in raw:
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise _JsonRpcInvalidParamsError(f"Parameter {name!r} elements must be finite numbers")
        v = float(item)
        if not math.isfinite(v):
            raise _JsonRpcInvalidParamsError(f"Parameter {name!r} elements must be finite")
        out.append(v)
    return out


def _seed_default_particles(
    world: UlgWorld, num_particles: int, seed: int, domain_size: float = 1.0
) -> None:
    rng = random.Random(seed)
    row0 = world.get_material_row(0)
    cp0 = row0["thermo"][2]
    px, py, pz = [], [], []
    vx, vy, vz = [], [], []
    m, h, T, J = [], [], [], []
    for i in range(num_particles):
        frac = i / max(1, num_particles - 1)
        px.append(domain_size * (0.36 + 0.24 * frac + rng.uniform(-0.002, 0.002)))
        py.append(domain_size * (0.46 + 0.08 * ((i % 2) - 0.5)))
        pz.append(domain_size * (0.50 + 0.04 * (((i // 2) % 2) - 0.5)))
        vx.append(0.12 * (frac - 0.5))
        vy.append(0.05 * ((i % 2) - 0.5))
        vz.append(0.0)
        m.append(0.05)
        temp_i = 325.0 + 45.0 * frac
        T.append(temp_i)
        h.append(cp0 * temp_i)
        J.append(0.996 + 0.004 * frac)
    world.set_particles(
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
        material_id=[0] * num_particles,
    )


class UlgMcpServer:
    """In-process stateful MCP server managing live `UlgWorld` handles."""

    def __init__(self, checkpoint_dir: str | Path | None = None) -> None:
        self._worlds: dict[str, UlgWorld] = {}
        env_dir = checkpoint_dir if checkpoint_dir is not None else os.environ.get("ULG_MCP_CHECKPOINT_DIR")
        if env_dir:
            raw_root = Path(os.path.abspath(str(env_dir)))
            raw_root.mkdir(parents=True, exist_ok=True)
            self._checkpoint_root_raw = raw_root
            self._checkpoint_root = Path(os.path.realpath(str(raw_root)))
            self._owns_checkpoint_dir = False
        else:
            raw_tmp = tempfile.mkdtemp(prefix="ulg_mcp_ckpt_")
            self._checkpoint_root_raw = Path(os.path.abspath(raw_tmp))
            self._checkpoint_root = Path(os.path.realpath(raw_tmp))
            self._owns_checkpoint_dir = True

    @property
    def checkpoint_root(self) -> Path:
        return self._checkpoint_root

    def close(self) -> None:
        for w in list(self._worlds.values()):
            try:
                w.close()
            except Exception:
                pass
        self._worlds.clear()
        if self._owns_checkpoint_dir and self._checkpoint_root.exists():
            shutil.rmtree(self._checkpoint_root, ignore_errors=True)
            self._owns_checkpoint_dir = False

    def __del__(self) -> None:
        try:
            self.close()
        except Exception:
            pass

    def __enter__(self) -> UlgMcpServer:
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()

    def _get_world(self, world_id: Any) -> UlgWorld:
        if not isinstance(world_id, str) or world_id not in self._worlds:
            raise KeyError(f"Unknown world_id: {world_id!r}")
        return self._worlds[world_id]

    def _check_world_capacity(self) -> None:
        if len(self._worlds) >= MAX_WORLDS:
            raise ValueError(f"Maximum concurrent worlds limit ({MAX_WORLDS}) reached")

    def _resolve_checkpoint_path(self, raw_path: Any) -> Path:
        if not isinstance(raw_path, str) or not raw_path or "\x00" in raw_path:
            raise _JsonRpcInvalidParamsError("Checkpoint path must be a non-empty string")

        raw_p = Path(raw_path)
        if raw_p.is_absolute():
            if os.path.islink(raw_p):
                raise _JsonRpcInvalidParamsError(f"Symlink checkpoint path rejected: {raw_path!r}")
            if raw_p.is_relative_to(self._checkpoint_root):
                suffix = raw_p.relative_to(self._checkpoint_root)
            elif raw_p.is_relative_to(self._checkpoint_root_raw):
                suffix = raw_p.relative_to(self._checkpoint_root_raw)
            else:
                raise _JsonRpcInvalidParamsError(
                    f"Checkpoint path escapes allowed root: {raw_path!r}"
                )
        else:
            suffix = raw_p

        cur = self._checkpoint_root
        for part in suffix.parts:
            if part in ("", "."):
                continue
            if part == "..":
                raise _JsonRpcInvalidParamsError(
                    f"Path traversal ('..') is forbidden in checkpoint path: {raw_path!r}"
                )
            cur = cur / part
            if os.path.islink(cur):
                raise _JsonRpcInvalidParamsError(
                    f"Symlink component forbidden in checkpoint path: {raw_path!r}"
                )

        candidate = self._checkpoint_root / suffix
        if os.path.islink(candidate):
            raise _JsonRpcInvalidParamsError(f"Symlink checkpoint path rejected: {raw_path!r}")

        resolved = Path(os.path.realpath(candidate))
        if not resolved.is_relative_to(self._checkpoint_root) or resolved == self._checkpoint_root:
            raise _JsonRpcInvalidParamsError(
                f"Checkpoint path escapes allowed root: {raw_path!r}"
            )
        if os.path.islink(resolved):
            raise _JsonRpcInvalidParamsError(f"Symlink checkpoint path rejected: {raw_path!r}")
        if resolved.is_dir():
            raise _JsonRpcInvalidParamsError(f"Checkpoint path cannot be a directory: {raw_path!r}")
        return resolved

    def _call_tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        if name == "world_create":
            self._check_world_capacity()
            num_particles = _require_int(
                args, "num_particles", default=8, min_val=1, max_val=MAX_PARTICLES
            )
            default_max = max(64, num_particles)
            raw_max = _require_int(
                args, "max_particles", default=default_max, min_val=1, max_val=MAX_PARTICLES
            )
            max_particles = max(num_particles, raw_max)
            grid_n = _require_int(args, "grid_n", default=16, min_val=MIN_GRID_N, max_val=MAX_GRID_N)
            domain_size = _require_finite_float(args, "domain_size", default=1.0, ge=1e-12)
            conservation_tol = _require_finite_float(args, "conservation_tol", default=1e-3, ge=0.0)
            enable_moonlab = _require_bool(args, "enable_moonlab_materials", default=True)
            enable_sbnn = _require_bool(args, "enable_sbnn_surrogate", default=False)
            strict_fail = _require_bool(args, "strict_conservation_fail", default=False)
            surrogate_scale = _require_finite_float(args, "surrogate_weight_scale", default=1.0)
            seed = _require_int(args, "seed", default=0)

            world = UlgWorld(
                max_particles=max_particles,
                grid_n=grid_n,
                domain_size=domain_size,
                conservation_tol=conservation_tol,
                enable_moonlab_materials=enable_moonlab,
                enable_sbnn_surrogate=enable_sbnn,
                strict_conservation_fail=strict_fail,
                surrogate_weight_scale=surrogate_scale,
            )
            try:
                _seed_default_particles(world, num_particles, seed, domain_size=domain_size)
                receipt = world.receipt()
            except Exception:
                world.close()
                raise
            wid = f"world-{uuid.uuid4().hex[:12]}"
            self._worlds[wid] = world
            return {
                "world_id": wid,
                "particle_count": num_particles,
                "receipt": receipt,
            }

        if name == "world_destroy":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            wid = args["world_id"]
            w = self._get_world(wid)
            del self._worlds[wid]
            w.close()
            return {"world_id": wid, "destroyed": True}

        if name == "world_step":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            wid = args["world_id"]
            dt = _require_finite_float(args, "dt", gt=0.0)
            substeps = _require_int(args, "substeps", default=1, min_val=1, max_val=MAX_SUBSTEPS)
            control = args.get("control")
            ctrl_vals: list[float] | None = None
            if control is not None:
                ctrl_vals = _require_finite_float_list(control, "control", exact_len=4)
            w = self._get_world(wid)
            if ctrl_vals is not None:
                w.apply_control(ctrl_vals[0], ctrl_vals[1], ctrl_vals[2], ctrl_vals[3])
            w.step(dt, substeps)
            return {"world_id": wid, "receipt": w.receipt()}

        if name == "world_fork":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            self._check_world_capacity()
            wid = args["world_id"]
            src = self._get_world(wid)
            forked = src.fork()
            fid = f"world-{uuid.uuid4().hex[:12]}"
            self._worlds[fid] = forked
            return {
                "world_id": fid,
                "parent_world_id": wid,
                "cow_shared": forked.is_cow_shared(),
                "receipt": forked.receipt(),
            }

        if name == "world_restore":
            if "world_id" not in args or "snapshot_world_id" not in args:
                raise _JsonRpcInvalidParamsError(
                    "Missing required parameters: world_id and snapshot_world_id"
                )
            wid = args["world_id"]
            sid = args["snapshot_world_id"]
            dst = self._get_world(wid)
            snap = self._get_world(sid)
            dst.restore(snap)
            return {
                "world_id": wid,
                "snapshot_world_id": sid,
                "cow_shared": dst.is_cow_shared(),
                "receipt": dst.receipt(),
            }

        if name == "world_query_field":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            wid = args["world_id"]
            xyz = [
                _require_finite_float(args, "x"),
                _require_finite_float(args, "y"),
                _require_finite_float(args, "z"),
            ]
            w = self._get_world(wid)
            return {"world_id": wid, "xyz": xyz, "sample": w.query_field(xyz)}

        if name == "world_adjoint_step":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            wid = args["world_id"]
            dt = _require_finite_float(args, "dt", gt=0.0)
            w = self._get_world(wid)
            n = len(w.get_particles()["pos_x"])
            raw_dpos = args.get("dL_dpos")
            raw_dvel = args.get("dL_dvel")
            if raw_dpos is None:
                dL_dpos = [math.sin((i + 1) * 0.7) for i in range(3 * n)]
            else:
                dL_dpos = _require_finite_float_list(raw_dpos, "dL_dpos", exact_len=3 * n)
            if raw_dvel is None:
                dL_dvel = [math.cos((i + 1) * 0.5) for i in range(3 * n)]
            else:
                dL_dvel = _require_finite_float_list(raw_dvel, "dL_dvel", exact_len=3 * n)
            grads = w.adjoint_step(dL_dpos, dL_dvel, dt)
            return {"world_id": wid, "dt": dt, "gradients": grads}

        if name == "world_checkpoint_save":
            if "world_id" not in args or "path" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameters: world_id and path")
            safe_path = self._resolve_checkpoint_path(args["path"])
            wid = args["world_id"]
            w = self._get_world(wid)
            w.checkpoint_save(safe_path)
            return {"world_id": wid, "path": str(safe_path), "saved": True}

        if name == "world_checkpoint_load":
            if "path" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: path")
            safe_path = self._resolve_checkpoint_path(args["path"])
            self._check_world_capacity()
            loaded = UlgWorld.checkpoint_load(safe_path)
            wid = f"world-{uuid.uuid4().hex[:12]}"
            self._worlds[wid] = loaded
            return {"world_id": wid, "path": str(safe_path), "receipt": loaded.receipt()}

        if name == "world_receipt":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            wid = args["world_id"]
            w = self._get_world(wid)
            return {"world_id": wid, "receipt": w.receipt()}

        if name == "world_rlvr_verify":
            if "world_id" not in args:
                raise _JsonRpcInvalidParamsError("Missing required parameter: world_id")
            wid = args["world_id"]
            w = self._get_world(wid)
            verdict = w.rlvr_verify()
            verdict["world_id"] = wid
            return verdict

        raise KeyError(f"Unknown tool: {name!r}")

    def handle_request(self, req: Any) -> dict[str, Any] | None:
        if not isinstance(req, dict) or req.get("jsonrpc") != "2.0":
            err_id = (
                req.get("id")
                if isinstance(req, dict)
                and not isinstance(req.get("id"), bool)
                and isinstance(req.get("id"), (str, int, type(None)))
                else None
            )
            return {
                "jsonrpc": "2.0",
                "id": err_id,
                "error": {"code": -32600, "message": "Invalid Request"},
            }

        has_id = "id" in req
        req_id = req.get("id")
        if has_id and (isinstance(req_id, bool) or not isinstance(req_id, (str, int, type(None)))):
            return {
                "jsonrpc": "2.0",
                "id": None,
                "error": {"code": -32600, "message": "Invalid Request: invalid id type"},
            }

        method = req.get("method")
        if not isinstance(method, str) or not method:
            return {
                "jsonrpc": "2.0",
                "id": req_id if has_id else None,
                "error": {"code": -32600, "message": "Invalid Request: method must be a non-empty string"},
            }

        # JSON-RPC 2.0 notification: strictly when "id" is absent from the request object
        if not has_id:
            return None

        if "params" in req:
            raw_params = req["params"]
            if not isinstance(raw_params, dict):
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {"code": -32602, "message": "Invalid Params: params must be an object"},
                }
            params = raw_params
        else:
            params = {}

        if method == "initialize":
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": {"tools": {"listChanged": False}},
                    "serverInfo": SERVER_INFO,
                },
            }

        if method == "ping":
            return {"jsonrpc": "2.0", "id": req_id, "result": {}}

        if method == "tools/list":
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {"tools": TOOL_DEFINITIONS},
            }

        if method == "tools/call":
            raw_name = params.get("name")
            if not isinstance(raw_name, str) or not raw_name:
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {"code": -32602, "message": "Invalid Params: missing or invalid tool name"},
                }
            tool_name = raw_name
            if "arguments" in params:
                tool_args = params["arguments"]
                if not isinstance(tool_args, dict):
                    return {
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "error": {"code": -32602, "message": "Tool arguments must be an object"},
                    }
            else:
                tool_args = {}

            try:
                payload = self._call_tool(tool_name, tool_args)
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": json.dumps(payload, allow_nan=False)}],
                        "structuredContent": payload,
                        "isError": False,
                    },
                }
            except _JsonRpcInvalidParamsError as exc:
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {"code": -32602, "message": str(exc)},
                }
            except (UlgError, KeyError, ValueError, TypeError) as exc:
                err_payload = {
                    "error": str(exc),
                    "tool": tool_name,
                    "status_code": getattr(exc, "status_code", None),
                }
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": json.dumps(err_payload, allow_nan=False)}],
                        "structuredContent": err_payload,
                        "isError": True,
                    },
                }

        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"},
        }


def run_stdio_loop() -> int:
    server = UlgMcpServer()
    try:
        while True:
            raw_line = sys.stdin.readline(MAX_STDIO_LINE_BYTES + 1)
            if not raw_line:
                break
            if len(raw_line) > MAX_STDIO_LINE_BYTES and not raw_line.endswith("\n"):
                # Drain remainder of oversized line safely before rejecting
                while True:
                    chunk = sys.stdin.readline(65536)
                    if not chunk or chunk.endswith("\n"):
                        break
                err_resp = {
                    "jsonrpc": "2.0",
                    "id": None,
                    "error": {
                        "code": -32600,
                        "message": f"Invalid Request: line exceeds {MAX_STDIO_LINE_BYTES} byte limit",
                    },
                }
                sys.stdout.write(json.dumps(err_resp, allow_nan=False) + "\n")
                sys.stdout.flush()
                continue
            line = raw_line.strip()
            if not line:
                continue
            try:
                req = json.loads(line, parse_constant=_reject_nonfinite)
            except (json.JSONDecodeError, ValueError) as exc:
                resp: dict[str, Any] | None = {
                    "jsonrpc": "2.0",
                    "id": None,
                    "error": {"code": -32700, "message": f"Parse error: {exc}"},
                }
            else:
                resp = server.handle_request(req)
            if resp is not None:
                sys.stdout.write(json.dumps(resp, allow_nan=False) + "\n")
                sys.stdout.flush()
    finally:
        server.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(run_stdio_loop())

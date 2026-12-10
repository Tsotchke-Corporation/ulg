#!/usr/bin/env python3
"""
ULG 2.0 Unified HTTP/1.1 + WebSocket (RFC 6455) + JSON-RPC 2.0 + Protobuf Daemon (`ulgd_http_ws.py`).

Wraps `UlgWorld` and `UlgMcpServer` (all 11 MCP tools) behind a pure-stdlib
threaded TCP server exposing:
  - `GET  /health`         -> JSON health, ABI-v2 fingerprint, Metal GPU availability
  - `POST /rpc`            -> JSON-RPC 2.0 matching all 11 MCP tools (both MCP
                              `tools/call` and direct tool method dispatch)
  - `GET  /checkpoint.pb`  -> Binary `application/x-protobuf` (`ulg.world.v2`) export
  - `POST /checkpoint.pb`  -> Binary `application/x-protobuf` (`ulg.world.v2`) load &
                              TensorCore FIPS 180-4 SHA-256 verification
  - `GET  /ws`             -> Full RFC 6455 WebSocket upgrade supporting live
                              text JSON-RPC / step streaming and binary Protobuf
                              `ulg.world.v2` frames
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import math
import os
import socket
import struct
import sys
import tempfile
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

_SDK_DIR = Path(__file__).resolve().parent
_SDK_PYTHON_DIR = _SDK_DIR / "python"
for _p in (str(_SDK_DIR), str(_SDK_PYTHON_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from ulg_world import (  # noqa: E402
    ULG_BACKEND_METAL_GPU,
    ULG_MP_C_LIGHT_SI,
    ULG_MP_FVM_MAX_CFL,
    ULG_MP_NUC_MODE_TRANSIENT,
    ULG_MP_PUSHER_VAY,
    ULG_MULTIPHYSICS_ABI_VERSION,
    ULG_WORLD_ABI_FINGERPRINT,
    ULG_WORLD_ABI_VERSION,
    UlgError,
    UlgIOError,
    UlgMultiphysicsClient,
    UlgOomError,
    UlgUnavailableError,
    UlgWorld,
)
from ulgd_mcp import TOOL_DEFINITIONS, UlgMcpServer, _reject_nonfinite  # noqa: E402

WS_MAGIC_GUID = "258EAFA5-E914-47FA-95CA-C5AB0DC85B11"
MAX_HTTP_BODY_BYTES = 16 * 1024 * 1024
MAX_PROTO_BODY_BYTES = 64 * 1024 * 1024
MAX_WS_FRAME_BYTES = 16 * 1024 * 1024
MAX_WS_HANDSHAKE_HEADER_BYTES = 16 * 1024
HTTP_SOCKET_TIMEOUT_S = 30.0
_VALID_WS_OPCODES = frozenset((0x0, 0x1, 0x2, 0x8, 0x9, 0xA))
_ALLOWED_ORIGIN_HOSTS = frozenset(("localhost", "127.0.0.1", "::1"))

_TOOL_NAMES = frozenset(t["name"] for t in TOOL_DEFINITIONS)


# ---- RFC 6455 WebSocket Wire Framing Primitives ----


def ws_validate_client_key(sec_key: str) -> bool:
    """Validate RFC 6455 Sec-WebSocket-Key: ASCII-only base64 encoding of 16 bytes."""
    s = sec_key.strip()
    if not s or not s.isascii():
        return False
    try:
        decoded = base64.b64decode(s.encode("ascii"), validate=True)
    except Exception:
        return False
    return len(decoded) == 16


def ws_validate_origin(origin: str | None) -> bool:
    """Allow absent Origin (non-browser clients) or localhost-only Origins against CSWSH."""
    if origin is None:
        return True
    s = origin.strip()
    if not s:
        return False
    try:
        parsed = urlparse(s)
    except Exception:
        return False
    if parsed.scheme not in ("http", "https"):
        return False
    host = (parsed.hostname or "").lower()
    return host in _ALLOWED_ORIGIN_HOSTS


def ws_compute_accept_key(sec_key: str) -> str:
    if not ws_validate_client_key(sec_key):
        raise ValueError("Invalid Sec-WebSocket-Key (must be ASCII base64 of 16 bytes)")
    raw = (sec_key.strip() + WS_MAGIC_GUID).encode("ascii")
    return base64.b64encode(hashlib.sha1(raw).digest()).decode("ascii")


def _recv_exact(sock: socket.socket, n: int, read_buf: bytearray | None = None) -> bytes:
    if n == 0:
        return b""
    chunks: list[bytes] = []
    remaining = n
    if read_buf is not None and len(read_buf) > 0:
        take = min(remaining, len(read_buf))
        chunks.append(bytes(read_buf[:take]))
        del read_buf[:take]
        remaining -= take
    while remaining > 0:
        chunk = sock.recv(remaining)
        if not chunk:
            raise EOFError("Socket closed while reading WebSocket frame")
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


def ws_read_frame(
    sock: socket.socket,
    *,
    require_masked: bool,
    control_handler: Any = None,
    read_buf: bytearray | None = None,
) -> tuple[int, bytes]:
    """Read a complete (possibly fragmented) RFC 6455 WebSocket message.

    Interleaved control frames (PING/PONG) arriving mid-fragmentation are
    dispatched to `control_handler(opcode, payload)` without clobbering
    in-flight `fragments` or `msg_opcode`. Cumulative message size across all
    fragments is bounded by `MAX_WS_FRAME_BYTES`.
    """
    fragments: list[bytes] = []
    msg_opcode: int | None = None
    total_bytes = 0

    while True:
        hdr = _recv_exact(sock, 2, read_buf)
        b0, b1 = hdr[0], hdr[1]
        fin = (b0 & 0x80) != 0
        rsv = b0 & 0x70
        opcode = b0 & 0x0F
        masked = (b1 & 0x80) != 0
        length = b1 & 0x7F

        if rsv != 0:
            raise ValueError(f"Unsupported non-zero RSV bits: {rsv}")
        if opcode not in _VALID_WS_OPCODES:
            raise ValueError(f"Reserved WebSocket opcode rejected: 0x{opcode:x}")
        if require_masked and not masked:
            raise ValueError("Client WebSocket frames must be masked per RFC 6455")

        if opcode >= 0x8:
            if not fin:
                raise ValueError("Control frames must not be fragmented (FIN=1 required)")
            if length > 125:
                raise ValueError("Control frames must have payload length <= 125 bytes")

        if length == 126:
            length = struct.unpack("!H", _recv_exact(sock, 2, read_buf))[0]
        elif length == 127:
            length = struct.unpack("!Q", _recv_exact(sock, 8, read_buf))[0]

        if length > MAX_WS_FRAME_BYTES:
            raise ValueError(f"WebSocket payload exceeds limit ({length} > {MAX_WS_FRAME_BYTES})")

        mask_key = _recv_exact(sock, 4, read_buf) if masked else b""
        payload = bytearray(_recv_exact(sock, length, read_buf)) if length > 0 else bytearray()
        if masked and length > 0:
            for i in range(length):
                payload[i] ^= mask_key[i & 3]

        # Control frames (0x8 close, 0x9 ping, 0xA pong)
        if opcode >= 0x8:
            ctrl_bytes = bytes(payload)
            if msg_opcode is not None:
                if opcode == 0x8:
                    return opcode, ctrl_bytes
                if control_handler is not None:
                    control_handler(opcode, ctrl_bytes)
                continue
            return opcode, ctrl_bytes

        if opcode != 0x0:
            if msg_opcode is not None:
                raise ValueError("Unexpected new data opcode before previous fragmented message finished")
            msg_opcode = opcode
        elif msg_opcode is None:
            raise ValueError("Unexpected continuation frame without initial opcode")

        total_bytes += length
        if total_bytes > MAX_WS_FRAME_BYTES:
            raise ValueError(
                f"Cumulative fragmented WebSocket message exceeds limit ({total_bytes} > {MAX_WS_FRAME_BYTES})"
            )

        fragments.append(bytes(payload))
        if fin:
            return msg_opcode, b"".join(fragments)


def ws_write_frame(
    sock: socket.socket,
    opcode: int,
    payload: bytes,
    *,
    mask: bool = False,
) -> None:
    """Encode and transmit a single RFC 6455 WebSocket frame."""
    header = bytearray()
    header.append(0x80 | (opcode & 0x0F))
    n = len(payload)
    mask_bit = 0x80 if mask else 0x00
    if n < 126:
        header.append(mask_bit | n)
    elif n < 65536:
        header.append(mask_bit | 126)
        header.extend(struct.pack("!H", n))
    else:
        header.append(mask_bit | 127)
        header.extend(struct.pack("!Q", n))

    if mask:
        key = os.urandom(4)
        header.extend(key)
        masked = bytearray(payload)
        for i in range(n):
            masked[i] ^= key[i & 3]
        sock.sendall(bytes(header) + bytes(masked))
    else:
        sock.sendall(bytes(header) + payload)


# ---- Pure-Stdlib RFC 6455 WebSocket Client (for testing & CLI tools) ----


class UlgWebSocketClient:
    """Minimal spec-compliant RFC 6455 client over raw TCP sockets."""

    def __init__(self, host: str, port: int, path: str = "/ws", timeout: float = 5.0) -> None:
        self._sock = socket.create_connection((host, port), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        expected_accept = ws_compute_accept_key(key)
        req = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {host}:{port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n"
            f"\r\n"
        ).encode("ascii")
        self._sock.sendall(req)

        buf = bytearray()
        while b"\r\n\r\n" not in buf:
            chunk = self._sock.recv(4096)
            if not chunk:
                self._sock.close()
                raise ConnectionError("Server closed connection during WebSocket handshake")
            buf.extend(chunk)
            if len(buf) > MAX_WS_HANDSHAKE_HEADER_BYTES and b"\r\n\r\n" not in buf:
                self._sock.close()
                raise ConnectionError("WebSocket handshake response headers exceed limit")
        sep = buf.index(b"\r\n\r\n")
        if sep > MAX_WS_HANDSHAKE_HEADER_BYTES:
            self._sock.close()
            raise ConnectionError("WebSocket handshake response headers exceed limit")
        head = bytes(buf[:sep]).decode("latin-1")
        # Preserve any post-\r\n\r\n pipelined server frame bytes
        self._read_buf = bytearray(buf[sep + 4 :])
        lines = head.split("\r\n")
        if "101" not in lines[0]:
            self._sock.close()
            raise ConnectionError(f"WebSocket upgrade rejected: {lines[0]}")
        headers = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                headers[k.strip().lower()] = v.strip()
        if headers.get("sec-websocket-accept") != expected_accept:
            self._sock.close()
            raise ConnectionError("Invalid Sec-WebSocket-Accept header from server")

    def send_text(self, text: str) -> None:
        ws_write_frame(self._sock, 0x1, text.encode("utf-8"), mask=True)

    def send_json(self, obj: Any) -> None:
        self.send_text(json.dumps(obj, allow_nan=False))

    def send_binary(self, data: bytes) -> None:
        ws_write_frame(self._sock, 0x2, data, mask=True)

    def ping(self, payload: bytes = b"ping") -> bytes:
        ws_write_frame(self._sock, 0x9, payload, mask=True)
        op, data = ws_read_frame(self._sock, require_masked=False, read_buf=self._read_buf)
        if op != 0xA:
            raise ProtocolError(f"Expected PONG (0xA), got opcode 0x{op:x}")
        return data

    def recv(self) -> tuple[int, bytes]:
        return ws_read_frame(self._sock, require_masked=False, read_buf=self._read_buf)

    def recv_json(self) -> Any:
        op, data = self.recv()
        if op != 0x1:
            raise ProtocolError(f"Expected text frame (0x1), got opcode 0x{op:x}")
        return json.loads(data.decode("utf-8"), parse_constant=_reject_nonfinite)

    def close(self) -> None:
        try:
            ws_write_frame(self._sock, 0x8, struct.pack("!H", 1000), mask=True)
        except Exception:
            pass
        try:
            self._sock.close()
        except Exception:
            pass

    def __enter__(self) -> UlgWebSocketClient:
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()


class ProtocolError(RuntimeError):
    pass


class UlgBusyError(RuntimeError):
    """Raised when concurrent multiphysics execution slots are saturated (HTTP 503)."""


# ---- Thread-Safe Unified ULG Runtime Store ----


class UlgDaemonState:
    """Thread-safe container around `UlgMcpServer` adding binary Protobuf I/O and per-world locking."""

    def __init__(
        self,
        checkpoint_dir: str | Path | None = None,
        *,
        max_concurrent_mp: int = 4,
    ) -> None:
        self._registry_lock = threading.RLock()
        self._world_locks: dict[str, threading.RLock] = {}
        self._mcp = UlgMcpServer(checkpoint_dir=checkpoint_dir)
        self._mp_semaphore = threading.BoundedSemaphore(value=max(1, int(max_concurrent_mp)))

    def _get_world_and_lock(self, world_id: str) -> tuple[UlgWorld, threading.RLock]:
        with self._registry_lock:
            world = self._mcp._get_world(world_id)
            lock = self._world_locks.setdefault(world_id, threading.RLock())
            return world, lock

    def close(self) -> None:
        with self._registry_lock:
            locks = list(self._world_locks.values())
            for lk in locks:
                lk.acquire()
            try:
                self._mcp.close()
                self._world_locks.clear()
            finally:
                for lk in reversed(locks):
                    lk.release()

    def health(self) -> dict[str, Any]:
        metal_ok, metal_dev = UlgWorld.gpu_backend_available(ULG_BACKEND_METAL_GPU)
        mp_client = UlgMultiphysicsClient()
        with self._registry_lock:
            n_worlds = len(self._mcp._worlds)
        return {
            "status": "ok",
            "server": "ulgd-http-ws",
            "version": "2.2.0",
            "abi_version": f"0x{ULG_WORLD_ABI_VERSION:08x}",
            "multiphysics_abi_version": f"0x{ULG_MULTIPHYSICS_ABI_VERSION:08x}",
            "abi_fingerprint": ULG_WORLD_ABI_FINGERPRINT,
            "active_worlds": n_worlds,
            "metal_gpu_available": metal_ok,
            "metal_device": metal_dev,
            "multiphysics_metal_available": mp_client.metal_available(),
            "endpoints": [
                "/health",
                "/rpc",
                "/checkpoint.pb",
                "/ws",
                "/v1/multiphysics/step",
                "/v1/multiphysics/adjoint",
            ],
        }

    def handle_multiphysics_step(self, payload: Any) -> dict[str, Any]:
        """Strict schema/size/NaN-validated dispatcher for `POST /v1/multiphysics/step`."""
        if not isinstance(payload, dict):
            raise ValueError("Request body must be a JSON object")

        solver = payload.get("solver")
        if not isinstance(solver, str):
            raise ValueError("Missing or non-string required field: solver")

        def _req_int(key: str, min_v: int, max_v: int, default: int | None = None) -> int:
            raw = payload.get(key, default)
            if raw is None or isinstance(raw, bool) or not isinstance(raw, int):
                raise ValueError(f"{key} must be an integer in [{min_v}, {max_v}]")
            if raw < min_v or raw > max_v:
                raise ValueError(f"{key} out of bounds [{min_v}, {max_v}]: {raw}")
            return raw

        def _req_float(
            key: str,
            *,
            min_v: float | None = None,
            max_v: float | None = None,
            gt_zero: bool = False,
            default: float | None = None,
        ) -> float:
            raw = payload.get(key, default)
            if raw is None or isinstance(raw, bool) or not isinstance(raw, (int, float)):
                raise ValueError(f"{key} must be a finite number")
            val = float(raw)
            if not math.isfinite(val):
                raise ValueError(f"{key} must be finite")
            if gt_zero and not (val > 0.0):
                raise ValueError(f"{key} must be > 0")
            if min_v is not None and val < min_v:
                raise ValueError(f"{key} must be >= {min_v}")
            if max_v is not None and val > max_v:
                raise ValueError(f"{key} must be <= {max_v}")
            return val

        def _req_float_list(
            key: str,
            *,
            min_len: int = 1,
            max_len: int = 65536,
            exact_len: int | None = None,
            optional: bool = False,
        ) -> list[float] | None:
            if key not in payload or payload[key] is None:
                if optional:
                    return None
                raise ValueError(f"Missing required array field: {key}")
            raw = payload[key]
            if not isinstance(raw, list):
                raise ValueError(f"{key} must be a JSON array")
            if exact_len is not None:
                if len(raw) != exact_len:
                    raise ValueError(f"{key} must have exact length {exact_len}, got {len(raw)}")
            elif len(raw) < min_len or len(raw) > max_len:
                raise ValueError(f"{key} length must be in [{min_len}, {max_len}], got {len(raw)}")
            out: list[float] = []
            for x in raw:
                if isinstance(x, bool) or not isinstance(x, (int, float)):
                    raise ValueError(f"{key} entries must be finite numbers")
                fx = float(x)
                if not math.isfinite(fx):
                    raise ValueError(f"{key} contains non-finite number")
                out.append(fx)
            return out

        def _req_int_list(
            key: str,
            *,
            exact_len: int,
            min_v: int = 0,
            max_v: int = 255,
            optional: bool = False,
        ) -> list[int] | None:
            if key not in payload or payload[key] is None:
                if optional:
                    return None
                raise ValueError(f"Missing required array field: {key}")
            raw = payload[key]
            if not isinstance(raw, list) or len(raw) != exact_len:
                raise ValueError(f"{key} must be a JSON integer array of length {exact_len}")
            out: list[int] = []
            for x in raw:
                if isinstance(x, bool) or not isinstance(x, int) or x < min_v or x > max_v:
                    raise ValueError(f"{key} entries must be integers in [{min_v}, {max_v}]")
                out.append(x)
            return out

        mp = UlgMultiphysicsClient()

        if solver == "fvm_hllc":
            n_vars = _req_int("n_vars", 0, 5, default=0)
            if n_vars not in (0, 3, 5):
                raise ValueError("n_vars must be 0, 3, or 5")
            nx = _req_int("nx", 0, 16384, default=0)
            ny = _req_int("ny", 0, 128, default=0)
            nz = _req_int("nz", 0, 128, default=0)
            nv_eff = n_vars if n_vars > 0 else (5 if (ny > 1 or nz > 1) else 3)
            state_u = _req_float_list("state_u", min_len=2 * nv_eff, max_len=16384 * nv_eff)
            assert state_u is not None
            if len(state_u) % nv_eff != 0:
                raise ValueError(f"state_u length must be divisible by {nv_eff}")
            n_cells = len(state_u) // nv_eff
            if ny <= 1 and nz <= 1 and nx > 0 and nx != n_cells:
                raise ValueError(f"1D FVM nx ({nx}) must match n_cells ({n_cells})")
            dx = _req_float("dx", gt_zero=True)
            dy = _req_float("dy", min_v=0.0, default=0.0)
            dz = _req_float("dz", min_v=0.0, default=0.0)
            dt = _req_float("dt", gt_zero=True)
            n_steps = _req_int("n_steps", 1, 10000, default=1)
            if n_cells * n_steps > 2_000_000:
                raise ValueError(
                    f"fvm_hllc work n_cells*n_steps ({n_cells * n_steps}) exceeds daemon limit 2000000"
                )
            gamma = _req_float("gamma", min_v=1.0001, max_v=10.0, default=1.4)
            bc_mode = _req_int("bc_mode", 0, 1, default=0)
            use_gpu = _req_int("use_gpu", 0, 2, default=0)
            cfl_max = _req_float("cfl_max", gt_zero=True, max_v=ULG_MP_FVM_MAX_CFL, default=ULG_MP_FVM_MAX_CFL)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                u_out, stats = mp.step_fvm_hllc(
                    state_u,
                    dx=dx, dy=dy, dz=dz, dt=dt, n_steps=n_steps, gamma=gamma,
                    bc_mode=bc_mode, use_gpu=use_gpu, cfl_max=cfl_max,
                    nx=nx, ny=ny, nz=nz, n_vars=nv_eff,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, "state_u": u_out, "stats": stats}

        if solver == "neutronics_6group":
            n_cells = _req_int("n_cells", 1, 4096, default=1)
            n_groups = _req_int("n_energy_groups", 1, 6, default=2)
            n_steps = _req_int("n_steps", 1, 10000, default=100)
            max_power_iters = _req_int("max_power_iters", 1, 4096, default=2000)
            if n_cells * n_groups * n_steps > 1_000_000:
                raise ValueError(
                    f"neutronics_6group work n_cells*n_groups*n_steps ({n_cells * n_groups * n_steps}) "
                    "exceeds daemon limit 1000000"
                )
            bc_mode = _req_int("bc_mode", 0, 2, default=0)
            mode = _req_int("mode", 0, 1, default=ULG_MP_NUC_MODE_TRANSIENT)
            use_gpu = _req_int("use_gpu", 0, 2, default=0)
            if use_gpu != 0 and n_steps > 2000:
                raise ValueError(
                    f"neutronics_6group GPU n_steps ({n_steps}) exceeds daemon watchdog limit 2000"
                )
            raw_scale = payload.get("use_keff_scaling", True)
            if not isinstance(raw_scale, bool):
                raise ValueError("use_keff_scaling must be a boolean")
            dx = _req_float("dx", gt_zero=True, default=5.0)
            dt = _req_float("dt", gt_zero=True, default=1.0)
            phi = _req_float_list("phi", exact_len=n_cells * n_groups)
            precursors = _req_float_list("precursors", exact_len=n_cells * 6)
            assert phi is not None and precursors is not None
            d_arg = _req_float_list("D", exact_len=n_groups, optional=True)
            st_arg = _req_float_list("sigma_t", exact_len=n_groups, optional=True)
            nsf_arg = _req_float_list("nu_sigma_f", exact_len=n_groups, optional=True)
            chi_arg = _req_float_list("chi", exact_len=n_groups, optional=True)
            ss_arg = _req_float_list("sigma_s", min_len=1, max_len=36, optional=True)
            iv_arg = _req_float_list("inv_v", exact_len=n_groups, optional=True)
            beta_arg = _req_float_list("beta", exact_len=6, optional=True)
            lam_arg = _req_float_list("lambda", exact_len=6, optional=True)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                phi_out, prec_out, stats = mp.step_neutronics_6group(
                    phi,
                    precursors,
                    n_cells=n_cells,
                    n_energy_groups=n_groups,
                    n_steps=n_steps,
                    dx=dx,
                    dt=dt,
                    bc_mode=bc_mode,
                    mode=mode,
                    use_keff_scaling=raw_scale,
                    max_power_iters=max_power_iters,
                    use_gpu=use_gpu,
                    D=d_arg,
                    sigma_t=st_arg,
                    nu_sigma_f=nsf_arg,
                    chi=chi_arg,
                    sigma_s=ss_arg,
                    inv_v=iv_arg,
                    beta=beta_arg,
                    lam=lam_arg,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, "phi": phi_out, "precursors": prec_out, "stats": stats}

        if solver == "chemistry_rosenbrock2":
            species = _req_float_list("species", min_len=8, max_len=4096 * 8)
            assert species is not None
            if len(species) % 8 != 0:
                raise ValueError("species length must be a multiple of 8")
            n_cells = len(species) // 8
            dt = _req_float("dt", gt_zero=True, default=1e-3)
            n_steps = _req_int("n_steps", 1, 10000, default=200)
            use_gpu = _req_int("use_gpu", 0, 2, default=0)
            max_substeps = 32
            if n_cells * n_steps * max_substeps > 2_000_000:
                raise ValueError(
                    f"chemistry_rosenbrock2 work n_cells*n_steps*32 ({n_cells * n_steps * max_substeps}) "
                    "exceeds daemon limit 2000000"
                )
            if use_gpu != 0 and n_steps > 2000:
                raise ValueError(
                    f"chemistry_rosenbrock2 GPU n_steps ({n_steps}) exceeds daemon watchdog limit 2000"
                )
            temp_k = _req_float("temp_k", gt_zero=True, default=1400.0)
            cell_temp_k = _req_float_list("cell_temp_k", exact_len=n_cells, optional=True)
            a_pre = _req_float_list("A_pre", exact_len=3, optional=True)
            b_exp = _req_float_list("b_exp", exact_len=3, optional=True)
            ea_r = _req_float_list("Ea_R", exact_len=3, optional=True)
            k_eq = _req_float_list("K_eq_inv", exact_len=3, optional=True)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                sp_out, stats = mp.step_chemistry_rosenbrock2(
                    species,
                    dt=dt,
                    n_steps=n_steps,
                    temp_k=temp_k,
                    cell_temp_k=cell_temp_k,
                    A_pre=a_pre,
                    b_exp=b_exp,
                    Ea_R=ea_r,
                    K_eq_inv=k_eq,
                    use_gpu=use_gpu,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, "species": sp_out, "stats": stats}

        if solver == "accel_vay_boris":
            q_over_m = _req_float_list("q_over_m", min_len=1, max_len=16384)
            assert q_over_m is not None
            n = len(q_over_m)
            pos = _req_float_list("pos", exact_len=3 * n)
            u_vel = _req_float_list("u_vel", exact_len=3 * n)
            assert pos is not None and u_vel is not None
            e_field = _req_float_list("E_field", exact_len=3, optional=True) or [0.0, 0.0, 0.0]
            b_field = _req_float_list("B_field", exact_len=3, optional=True) or [0.0, 0.0, 0.0]
            dt = _req_float("dt", gt_zero=True, default=1e-10)
            n_steps = _req_int("n_steps", 1, 100000, default=100)
            pusher_mode = _req_int("pusher_mode", 0, 1, default=ULG_MP_PUSHER_VAY)
            use_gpu = _req_int("use_gpu", 0, 2, default=0)
            if n * n_steps > 2_000_000:
                raise ValueError(
                    f"accel_vay_boris work n_particles*n_steps ({n * n_steps}) exceeds daemon limit 2000000"
                )
            if use_gpu != 0 and n_steps > 20_000:
                raise ValueError(
                    f"accel_vay_boris GPU n_steps ({n_steps}) exceeds daemon watchdog limit 20000"
                )
            c_light = _req_float("c_light", gt_zero=True, default=ULG_MP_C_LIGHT_SI)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                p_out, u_out, gam_out, gm1_out, stats = mp.step_accel_vay_boris(
                    pos, u_vel, q_over_m,
                    dt=dt, n_steps=n_steps, E_field=e_field, B_field=b_field,
                    pusher_mode=pusher_mode, use_gpu=use_gpu, c_light=c_light,
                )
            finally:
                self._mp_semaphore.release()
            return {
                "solver": solver,
                "pos": p_out,
                "u_vel": u_out,
                "gamma": gam_out,
                "gamma_m1": gm1_out,
                "stats": stats,
            }

        if solver == "dec_potential":
            nx = _req_int("nx", 2, 64)
            ny = _req_int("ny", 2, 64)
            nz = _req_int("nz", 2, 64)
            n = nx * ny * nz
            if n > 32768:
                raise ValueError(f"DEC grid size {n} exceeds daemon limit 32768")
            sigma = _req_float_list("sigma", exact_len=n)
            dmask = _req_int_list("dirichlet_mask", exact_len=n, min_v=0, max_v=1)
            dval = _req_float_list("dirichlet_val", exact_len=n)
            assert sigma is not None and dmask is not None and dval is not None
            rhs = _req_float_list("rhs", exact_len=n, optional=True)
            domain_len = _req_float_list("domain_len", exact_len=3, optional=True) or [1.0, 1.0, 1.0]
            max_iters = _req_int("max_iters", 1, 2000, default=80)
            tol = _req_float("tol", gt_zero=True, max_v=1.0, default=1e-12)
            b_field = _req_float_list("b_field", exact_len=3 * n, optional=True)
            mu_r = _req_float_list("mu_r", exact_len=n, optional=True)
            eps_r = _req_float_list("eps_r", exact_len=n, optional=True)
            body_mask = _req_int_list("body_mask", exact_len=n, min_v=0, max_v=1, optional=True)
            stress_bc = _req_int("stress_bc_mode", 0, 1, default=0)
            use_gpu = _req_int("use_gpu", 0, 2, default=0)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                phi_out, stats = mp.solve_dec_potential(
                    sigma, dmask, dval,
                    nx=nx, ny=ny, nz=nz, rhs=rhs, domain_len=domain_len,
                    max_iters=max_iters, tol=tol, b_field=b_field,
                    mu_r=mu_r, eps_r=eps_r, body_mask=body_mask, stress_bc_mode=stress_bc,
                    use_gpu=use_gpu,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, "phi": phi_out, "stats": stats}

        raise ValueError(
            f"Unknown multiphysics solver {solver!r}; expected one of "
            "fvm_hllc, neutronics_6group, chemistry_rosenbrock2, accel_vay_boris, dec_potential"
        )

    def handle_multiphysics_adjoint(self, payload: Any) -> dict[str, Any]:
        """Strict schema/size/NaN-validated dispatcher for `POST /v1/multiphysics/adjoint` (all 5 solvers)."""
        if not isinstance(payload, dict):
            raise ValueError("Request body must be a JSON object")

        solver = payload.get("solver")
        if not isinstance(solver, str):
            raise ValueError("Missing or non-string required field: solver")

        def _req_int(key: str, min_v: int, max_v: int, default: int | None = None) -> int:
            raw = payload.get(key, default)
            if raw is None or isinstance(raw, bool) or not isinstance(raw, int):
                raise ValueError(f"{key} must be an integer in [{min_v}, {max_v}]")
            if raw < min_v or raw > max_v:
                raise ValueError(f"{key} out of bounds [{min_v}, {max_v}]: {raw}")
            return raw

        def _req_float(
            key: str,
            *,
            min_v: float | None = None,
            max_v: float | None = None,
            gt_zero: bool = False,
            default: float | None = None,
        ) -> float:
            raw = payload.get(key, default)
            if raw is None or isinstance(raw, bool) or not isinstance(raw, (int, float)):
                raise ValueError(f"{key} must be a finite number")
            val = float(raw)
            if not math.isfinite(val):
                raise ValueError(f"{key} must be finite")
            if gt_zero and not (val > 0.0):
                raise ValueError(f"{key} must be > 0")
            if min_v is not None and val < min_v:
                raise ValueError(f"{key} must be >= {min_v}")
            if max_v is not None and val > max_v:
                raise ValueError(f"{key} must be <= {max_v}")
            return val

        def _req_float_list(
            key: str,
            *,
            alias: str | None = None,
            min_len: int = 1,
            max_len: int = 65536,
            exact_len: int | None = None,
            optional: bool = False,
        ) -> list[float] | None:
            use_key = key if (key in payload and payload[key] is not None) else alias
            if use_key is None or use_key not in payload or payload[use_key] is None:
                if optional:
                    return None
                raise ValueError(f"Missing required array field: {key}")
            raw = payload[use_key]
            if not isinstance(raw, list):
                raise ValueError(f"{use_key} must be a JSON array")
            if exact_len is not None:
                if len(raw) != exact_len:
                    raise ValueError(f"{use_key} must have exact length {exact_len}, got {len(raw)}")
            elif len(raw) < min_len or len(raw) > max_len:
                raise ValueError(f"{use_key} length must be in [{min_len}, {max_len}], got {len(raw)}")
            out: list[float] = []
            for x in raw:
                if isinstance(x, bool) or not isinstance(x, (int, float)):
                    raise ValueError(f"{use_key} entries must be finite numbers")
                fx = float(x)
                if not math.isfinite(fx):
                    raise ValueError(f"{use_key} contains non-finite number")
                out.append(fx)
            return out

        def _req_int_list(
            key: str,
            *,
            exact_len: int,
            min_v: int = 0,
            max_v: int = 255,
            optional: bool = False,
        ) -> list[int] | None:
            if key not in payload or payload[key] is None:
                if optional:
                    return None
                raise ValueError(f"Missing required array field: {key}")
            raw = payload[key]
            if not isinstance(raw, list) or len(raw) != exact_len:
                raise ValueError(f"{key} must be a JSON integer array of length {exact_len}")
            out: list[int] = []
            for x in raw:
                if isinstance(x, bool) or not isinstance(x, int) or x < min_v or x > max_v:
                    raise ValueError(f"{key} entries must be integers in [{min_v}, {max_v}]")
                out.append(x)
            return out

        mp = UlgMultiphysicsClient()

        if solver == "fvm_hllc":
            rho0 = _req_float_list("rho0", min_len=2, max_len=8192)
            assert rho0 is not None
            n_cells = len(rho0)
            p0 = _req_float_list("p0", exact_len=n_cells)
            assert p0 is not None
            u0 = _req_float_list("u0", exact_len=n_cells, optional=True)
            dL_drho = _req_float_list("dL_drho_out", exact_len=n_cells, optional=True)
            dL_du = _req_float_list("dL_du_out", exact_len=n_cells, optional=True)
            dL_dp = _req_float_list("dL_dp_out", exact_len=n_cells, optional=True)
            dL_dE = _req_float_list("dL_dE_out", exact_len=n_cells, optional=True)
            dx = _req_float("dx", gt_zero=True)
            dt = _req_float("dt", gt_zero=True)
            n_steps = _req_int("n_steps", 1, 2000, default=1)
            if n_cells * n_steps > 1_000_000:
                raise ValueError(
                    f"fvm_hllc adjoint work n_cells*n_steps ({n_cells * n_steps}) exceeds daemon limit 1000000"
                )
            gamma = _req_float("gamma", min_v=1.0001, max_v=10.0, default=1.4)
            bc_mode = _req_int("bc_mode", 0, 1, default=0)
            cfl_max = _req_float("cfl_max", gt_zero=True, max_v=ULG_MP_FVM_MAX_CFL, default=ULG_MP_FVM_MAX_CFL)
            rho_floor = _req_float("rho_floor", gt_zero=True, default=1e-8)
            p_floor = _req_float("p_floor", gt_zero=True, default=1e-8)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                res = mp.fvm_adjoint(
                    rho0, p0, u0=u0,
                    dL_drho_out=dL_drho, dL_du_out=dL_du, dL_dp_out=dL_dp, dL_dE_out=dL_dE,
                    dx=dx, dt=dt, n_steps=n_steps, gamma=gamma, bc_mode=bc_mode,
                    cfl_max=cfl_max, rho_floor=rho_floor, p_floor=p_floor,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, **res}

        if solver == "accel_vay_boris":
            q_over_m = _req_float_list("q_over_m", min_len=1, max_len=16384)
            assert q_over_m is not None
            n = len(q_over_m)
            pos0 = _req_float_list("pos0", alias="pos", exact_len=3 * n)
            u0 = _req_float_list("u0", alias="u_vel", exact_len=3 * n)
            assert pos0 is not None and u0 is not None
            e_field = _req_float_list("E_field", exact_len=3, optional=True) or [0.0, 0.0, 0.0]
            b_field = _req_float_list("B_field", exact_len=3, optional=True) or [0.0, 0.0, 0.0]
            dt = _req_float("dt", gt_zero=True, default=1e-10)
            n_steps = _req_int("n_steps", 1, 10000, default=1)
            if n * n_steps > 1_000_000:
                raise ValueError(
                    f"accel_vay_boris adjoint work n_particles*n_steps ({n * n_steps}) exceeds daemon limit 1000000"
                )
            c_light = _req_float("c_light", gt_zero=True, default=ULG_MP_C_LIGHT_SI)
            dL_dpos = _req_float_list("dL_dpos_out", exact_len=3 * n, optional=True)
            dL_du = _req_float_list("dL_du_out", exact_len=3 * n, optional=True)
            dL_dgam = _req_float_list("dL_dgamma_out", exact_len=n, optional=True)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                res = mp.vay_adjoint(
                    pos0, u0, q_over_m,
                    E_field=e_field, B_field=b_field, dt=dt, n_steps=n_steps, c_light=c_light,
                    dL_dpos_out=dL_dpos, dL_du_out=dL_du, dL_dgamma_out=dL_dgam,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, **res}

        if solver == "chemistry_rosenbrock2":
            species0 = _req_float_list("species0", alias="species", min_len=8, max_len=4096 * 8)
            assert species0 is not None
            if len(species0) % 8 != 0:
                raise ValueError("species0 length must be a multiple of 8")
            n_cells = len(species0) // 8
            dt = _req_float("dt", gt_zero=True, default=1e-3)
            n_steps = _req_int("n_steps", 1, 5000, default=1)
            if n_cells * n_steps * 32 > 1_000_000:
                raise ValueError(
                    f"chemistry_rosenbrock2 adjoint work n_cells*n_steps*32 ({n_cells * n_steps * 32}) "
                    "exceeds daemon limit 1000000"
                )
            temp_k = _req_float("temp_k", gt_zero=True, default=1400.0)
            cell_temp_k = _req_float_list("cell_temp_k", exact_len=n_cells, optional=True)
            a_pre = _req_float_list("A_pre", exact_len=3, optional=True)
            b_exp = _req_float_list("b_exp", exact_len=3, optional=True)
            ea_r = _req_float_list("Ea_R", exact_len=3, optional=True)
            k_eq = _req_float_list("K_eq_inv", exact_len=3, optional=True)
            dL_dsp = _req_float_list("dL_dspecies_out", exact_len=8 * n_cells, optional=True)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                res = mp.chemistry_adjoint(
                    species0, dL_dspecies_out=dL_dsp, dt=dt, n_steps=n_steps,
                    temp_k=temp_k, cell_temp_k=cell_temp_k,
                    A_pre=a_pre, b_exp=b_exp, Ea_R=ea_r, K_eq_inv=k_eq,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, **res}

        if solver == "neutronics_6group":
            n_cells = _req_int("n_cells", 1, 2048, default=1)
            n_groups = _req_int("n_energy_groups", 1, 6, default=2)
            n_steps = _req_int("n_steps", 1, 2000, default=1)
            max_power_iters = _req_int("max_power_iters", 1, 4096, default=2000)
            if n_cells * n_groups * n_steps > 500_000:
                raise ValueError(
                    f"neutronics_6group adjoint work n_cells*n_groups*n_steps ({n_cells * n_groups * n_steps}) "
                    "exceeds daemon limit 500000"
                )
            bc_mode = _req_int("bc_mode", 0, 2, default=0)
            raw_scale = payload.get("use_keff_scaling", False)
            if not isinstance(raw_scale, bool):
                raise ValueError("use_keff_scaling must be a boolean")
            dx = _req_float("dx", gt_zero=True, default=5.0)
            dt = _req_float("dt", gt_zero=True, default=0.01)
            k_ref = _req_float("k_ref", min_v=0.0, default=0.0)
            keff_tol = _req_float("keff_tol", gt_zero=True, max_v=1.0, default=1e-14)
            phi0 = _req_float_list("phi0", alias="phi", exact_len=n_cells * n_groups)
            prec0 = _req_float_list("prec0", alias="precursors", exact_len=n_cells * 6)
            assert phi0 is not None and prec0 is not None
            d_arg = _req_float_list("D", exact_len=n_groups, optional=True)
            st_arg = _req_float_list("sigma_t", exact_len=n_groups, optional=True)
            nsf_arg = _req_float_list("nu_sigma_f", exact_len=n_groups, optional=True)
            chi_arg = _req_float_list("chi", exact_len=n_groups, optional=True)
            ss_arg = _req_float_list("sigma_s", min_len=1, max_len=36, optional=True)
            iv_arg = _req_float_list("inv_v", exact_len=n_groups, optional=True)
            beta_arg = _req_float_list("beta", exact_len=6, optional=True)
            lam_arg = _req_float_list("lambda", alias="lam", exact_len=6, optional=True)
            cell_sa = _req_float_list("cell_sigma_a", exact_len=n_cells * n_groups, optional=True)
            cell_nsf = _req_float_list("cell_nu_sigma_f", exact_len=n_cells * n_groups, optional=True)
            dL_dphi = _req_float_list("dL_dphi_out", exact_len=n_cells * n_groups, optional=True)
            dL_dprec = _req_float_list("dL_dprec_out", exact_len=n_cells * 6, optional=True)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                res = mp.neutronics_adjoint(
                    phi0, prec0,
                    n_cells=n_cells, n_energy_groups=n_groups, n_steps=n_steps,
                    dx=dx, dt=dt, bc_mode=bc_mode, use_keff_scaling=raw_scale,
                    k_ref=k_ref, keff_tol=keff_tol, max_power_iters=max_power_iters,
                    D=d_arg, sigma_t=st_arg, nu_sigma_f=nsf_arg, chi=chi_arg,
                    sigma_s=ss_arg, inv_v=iv_arg, beta=beta_arg, lam=lam_arg,
                    cell_sigma_a=cell_sa, cell_nu_sigma_f=cell_nsf,
                    dL_dphi_out=dL_dphi, dL_dprec_out=dL_dprec,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, **res}

        if solver == "dec_potential":
            nx = _req_int("nx", 2, 64)
            ny = _req_int("ny", 2, 64)
            nz = _req_int("nz", 2, 64)
            n = nx * ny * nz
            if n > 32768:
                raise ValueError(f"DEC grid size {n} exceeds daemon limit 32768")
            max_iters = _req_int("max_iters", 1, 2000, default=120)
            if n * max_iters > 4_000_000:
                raise ValueError(
                    f"dec_potential adjoint work n*max_iters ({n * max_iters}) exceeds daemon limit 4000000"
                )
            sigma = _req_float_list("sigma", alias="kappa", exact_len=n)
            dmask = _req_int_list("dirichlet_mask", exact_len=n, min_v=0, max_v=1)
            dval = _req_float_list("dirichlet_val", exact_len=n)
            assert sigma is not None and dmask is not None and dval is not None
            rhs = _req_float_list("rhs", exact_len=n, optional=True)
            dL_dphi = _req_float_list("dL_dphi_out", exact_len=n, optional=True)
            domain_len = _req_float_list("domain_len", exact_len=3, optional=True) or [1.0, 1.0, 1.0]
            tol = _req_float("tol", gt_zero=True, max_v=1.0, default=1e-13)
            if not self._mp_semaphore.acquire(timeout=0.2):
                raise UlgBusyError("Multiphysics solver concurrency limit reached")
            try:
                res = mp.dec_adjoint(
                    sigma, dmask, dval,
                    nx=nx, ny=ny, nz=nz, rhs=rhs, dL_dphi_out=dL_dphi,
                    domain_len=domain_len, max_iters=max_iters, tol=tol,
                )
            finally:
                self._mp_semaphore.release()
            return {"solver": solver, **res}

        raise ValueError(
            f"Unknown multiphysics solver {solver!r}; expected one of "
            "fvm_hllc, neutronics_6group, chemistry_rosenbrock2, accel_vay_boris, dec_potential"
        )

    def handle_rpc(self, req: Any) -> dict[str, Any] | None:
        # Support direct tool method shorthand ("method": "world_create") as well as MCP "tools/call"
        normalized = req
        if isinstance(req, dict) and req.get("method") in _TOOL_NAMES:
            if "params" in req and not isinstance(req["params"], dict):
                if "id" not in req:
                    return None
                return {
                    "jsonrpc": "2.0",
                    "id": req.get("id"),
                    "error": {"code": -32602, "message": "Invalid Params: params must be an object"},
                }
            params = req.get("params", {})
            normalized = {
                "jsonrpc": req.get("jsonrpc"),
                "method": "tools/call",
                "params": {
                    "name": req["method"],
                    "arguments": params,
                },
            }
            if "id" in req:
                normalized["id"] = req["id"]

        # Determine if this targets a single existing world so per-world lock avoids stalling /health
        target_wid: str | None = None
        if isinstance(normalized, dict) and normalized.get("method") == "tools/call":
            p = normalized.get("params")
            if isinstance(p, dict) and p.get("name") in (
                "world_step",
                "world_query_field",
                "world_adjoint_step",
                "world_checkpoint_save",
                "world_receipt",
                "world_rlvr_verify",
            ):
                args = p.get("arguments")
                if isinstance(args, dict) and isinstance(args.get("world_id"), str):
                    target_wid = args["world_id"]

        if target_wid is not None:
            with self._registry_lock:
                wlock = self._world_locks.get(target_wid)
                if wlock is None and target_wid in self._mcp._worlds:
                    wlock = threading.RLock()
                    self._world_locks[target_wid] = wlock
            if wlock is not None:
                with wlock:
                    return self._mcp.handle_request(normalized)

        with self._registry_lock:
            resp = self._mcp.handle_request(normalized)
            # Sync per-world locks for newly created / destroyed worlds
            for wid in list(self._world_locks.keys()):
                if wid not in self._mcp._worlds:
                    self._world_locks.pop(wid, None)
            for wid in self._mcp._worlds:
                self._world_locks.setdefault(wid, threading.RLock())
            return resp

    def export_checkpoint_proto(self, world_id: str) -> bytes:
        world, wlock = self._get_world_and_lock(world_id)
        with wlock:
            fd, tmp_name = tempfile.mkstemp(
                prefix="ulgd_pb_out_", suffix=".pb", dir=str(self._mcp.checkpoint_root)
            )
            os.close(fd)
            tmp_path = Path(tmp_name)
            try:
                world.checkpoint_save_proto(tmp_path)
                return tmp_path.read_bytes()
            finally:
                try:
                    tmp_path.unlink(missing_ok=True)
                except Exception:
                    pass

    def import_checkpoint_proto(self, raw_bytes: bytes) -> dict[str, Any]:
        if not raw_bytes:
            raise ValueError("Empty Protobuf payload")
        with self._registry_lock:
            self._mcp._check_world_capacity()
        fd, tmp_name = tempfile.mkstemp(
            prefix="ulgd_pb_in_", suffix=".pb", dir=str(self._mcp.checkpoint_root)
        )
        os.close(fd)
        tmp_path = Path(tmp_name)
        try:
            tmp_path.write_bytes(raw_bytes)
            world = UlgWorld.checkpoint_load_proto(tmp_path)
        finally:
            try:
                tmp_path.unlink(missing_ok=True)
            except Exception:
                pass
        with self._registry_lock:
            try:
                self._mcp._check_world_capacity()
            except Exception:
                world.close()
                raise
            wid = f"world-{uuid.uuid4().hex[:12]}"
            self._mcp._worlds[wid] = world
            self._world_locks[wid] = threading.RLock()
            receipt = world.receipt()
        return {
            "world_id": wid,
            "bytes_loaded": len(raw_bytes),
            "receipt": receipt,
        }

    def step_world_for_stream(
        self,
        world_id: str,
        dt: float,
        substeps: int = 1,
        include_proto: bool = False,
    ) -> tuple[dict[str, Any], bytes | None]:
        if isinstance(dt, bool) or not isinstance(dt, (int, float)) or not math.isfinite(dt) or dt <= 0.0:
            raise ValueError("dt must be finite and > 0")
        if isinstance(substeps, bool) or not isinstance(substeps, int) or substeps < 1 or substeps > 10000:
            raise ValueError("substeps must be an integer in [1, 10000]")
        world, wlock = self._get_world_and_lock(world_id)
        with wlock:
            world.step(float(dt), substeps)
            receipt = world.receipt()
            pb_bytes = self.export_checkpoint_proto(world_id) if include_proto else None
            return receipt, pb_bytes


# ---- Threaded HTTP/1.1 + RFC 6455 WebSocket Server ----


class UlgHttpWsServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

    def __init__(
        self,
        server_address: tuple[str, int],
        state: UlgDaemonState | None = None,
        checkpoint_dir: str | Path | None = None,
    ) -> None:
        self.ulg_state = state if state is not None else UlgDaemonState(checkpoint_dir=checkpoint_dir)
        self._owns_state = state is None
        super().__init__(server_address, _UlgRequestHandler)

    def server_close(self) -> None:
        try:
            super().server_close()
        finally:
            if self._owns_state:
                self.ulg_state.close()


class _UlgRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = HTTP_SOCKET_TIMEOUT_S

    def setup(self) -> None:
        super().setup()
        self.connection.settimeout(HTTP_SOCKET_TIMEOUT_S)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        # Suppress noisy stderr access logs during library & test embedding
        return

    @property
    def _state(self) -> UlgDaemonState:
        return self.server.ulg_state  # type: ignore[attr-defined]

    def _send_json(self, status: int, obj: Any, *, close: bool = False) -> None:
        body = json.dumps(obj, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-ULG-ABI-Fingerprint", ULG_WORLD_ABI_FINGERPRINT)
        if close:
            self.send_header("Connection", "close")
            self.close_connection = True
        self.end_headers()
        self.wfile.write(body)

    def _send_bytes(
        self,
        status: int,
        content_type: str,
        body: bytes,
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-ULG-ABI-Fingerprint", ULG_WORLD_ABI_FINGERPRINT)
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self, max_bytes: int) -> bytes | None:
        if self.headers.get("Transfer-Encoding") is not None:
            self._send_json(400, {"error": "Transfer-Encoding is not supported"}, close=True)
            return None
        cl_values = self.headers.get_all("Content-Length") or []
        if len(cl_values) > 1:
            self._send_json(400, {"error": "Duplicate Content-Length headers rejected"}, close=True)
            return None
        if not cl_values:
            return b""
        raw_len = cl_values[0].strip()
        if not raw_len or not raw_len.isdigit():
            self._send_json(400, {"error": "Invalid Content-Length header"}, close=True)
            return None
        length = int(raw_len)
        if length < 0 or length > max_bytes:
            self._send_json(413, {"error": f"Payload exceeds limit ({max_bytes} bytes)"}, close=True)
            return None
        body = self.rfile.read(length)
        if len(body) != length:
            self._send_json(400, {"error": "Truncated HTTP request body"}, close=True)
            return None
        return body

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/health":
            self._send_json(200, self._state.health())
            return

        if path == "/checkpoint.pb":
            qs = parse_qs(parsed.query)
            wids = qs.get("world_id")
            if not wids or not wids[0]:
                self._send_json(400, {"error": "Missing required query parameter: world_id"})
                return
            wid = wids[0]
            try:
                pb_bytes = self._state.export_checkpoint_proto(wid)
            except KeyError as exc:
                self._send_json(404, {"error": str(exc)})
                return
            except (UlgError, ValueError) as exc:
                self._send_json(500, {"error": str(exc)})
                return
            self._send_bytes(
                200,
                "application/x-protobuf",
                pb_bytes,
                extra_headers={"X-ULG-World-Id": wid},
            )
            return

        if path == "/ws":
            self._handle_websocket_upgrade()
            return

        self._send_json(404, {"error": f"Route not found: {path}"})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/rpc":
            raw = self._read_body(MAX_HTTP_BODY_BYTES)
            if raw is None:
                return
            try:
                req = json.loads(raw.decode("utf-8"), parse_constant=_reject_nonfinite)
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                self._send_json(
                    200,
                    {
                        "jsonrpc": "2.0",
                        "id": None,
                        "error": {"code": -32700, "message": f"Parse error: {exc}"},
                    },
                )
                return

            resp = self._state.handle_rpc(req)
            if resp is None:
                self.send_response(204)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            self._send_json(200, resp)
            return

        if path == "/checkpoint.pb":
            raw = self._read_body(MAX_PROTO_BODY_BYTES)
            if raw is None:
                return
            try:
                result = self._state.import_checkpoint_proto(raw)
            except (UlgError, ValueError) as exc:
                self._send_json(400, {"error": str(exc)})
                return
            self._send_json(200, result)
            return

        if path == "/v1/multiphysics/step":
            raw = self._read_body(MAX_HTTP_BODY_BYTES)
            if raw is None:
                return
            try:
                payload = json.loads(raw.decode("utf-8"), parse_constant=_reject_nonfinite)
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                self._send_json(400, {"error": f"Invalid JSON payload: {exc}"})
                return
            try:
                result = self._state.handle_multiphysics_step(payload)
            except (UlgBusyError, UlgUnavailableError) as exc:
                self._send_json(503, {"error": str(exc)})
                return
            except (UlgOomError, UlgIOError) as exc:
                self._send_json(500, {"error": str(exc)})
                return
            except (UlgError, ValueError, TypeError) as exc:
                self._send_json(400, {"error": str(exc)})
                return
            self._send_json(200, result)
            return

        if path == "/v1/multiphysics/adjoint":
            raw = self._read_body(MAX_HTTP_BODY_BYTES)
            if raw is None:
                return
            try:
                payload = json.loads(raw.decode("utf-8"), parse_constant=_reject_nonfinite)
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                self._send_json(400, {"error": f"Invalid JSON payload: {exc}"})
                return
            try:
                result = self._state.handle_multiphysics_adjoint(payload)
            except (UlgBusyError, UlgUnavailableError) as exc:
                self._send_json(503, {"error": str(exc)})
                return
            except (UlgOomError, UlgIOError) as exc:
                self._send_json(500, {"error": str(exc)})
                return
            except (UlgError, ValueError, TypeError) as exc:
                self._send_json(400, {"error": str(exc)})
                return
            self._send_json(200, result)
            return

        self._send_json(404, {"error": f"Route not found: {path}"})

    def _handle_websocket_upgrade(self) -> None:
        upgrade = (self.headers.get("Upgrade") or "").strip().lower()
        conn_hdr = self.headers.get("Connection") or ""
        conn_tokens = {tok.strip().lower() for tok in conn_hdr.split(",") if tok.strip()}
        ws_key = (self.headers.get("Sec-WebSocket-Key") or "").strip()
        ws_ver = (self.headers.get("Sec-WebSocket-Version") or "").strip()
        origin = self.headers.get("Origin")

        if not ws_validate_origin(origin):
            self._send_json(
                403,
                {"error": "WebSocket Origin rejected (only localhost origins permitted)"},
                close=True,
            )
            return

        if (
            upgrade != "websocket"
            or "upgrade" not in conn_tokens
            or ws_ver != "13"
            or not ws_validate_client_key(ws_key)
        ):
            self._send_json(
                400,
                {
                    "error": (
                        "Invalid WebSocket upgrade headers (expected Upgrade: websocket, "
                        "Connection: Upgrade, Sec-WebSocket-Version: 13, valid 16-byte base64 Sec-WebSocket-Key)"
                    )
                },
                close=True,
            )
            return

        accept = ws_compute_accept_key(ws_key)
        handshake = (
            "HTTP/1.1 101 Switching Protocols\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Accept: {accept}\r\n"
            f"X-ULG-ABI-Fingerprint: {ULG_WORLD_ABI_FINGERPRINT}\r\n"
            "\r\n"
        ).encode("ascii")
        self.connection.sendall(handshake)
        self.close_connection = True

        sock = self.connection

        def _handle_interleaved_ctrl(ctrl_op: int, ctrl_payload: bytes) -> None:
            if ctrl_op == 0x9:
                ws_write_frame(sock, 0xA, ctrl_payload, mask=False)

        try:
            while True:
                opcode, payload = ws_read_frame(
                    sock,
                    require_masked=True,
                    control_handler=_handle_interleaved_ctrl,
                )

                if opcode == 0x8:  # Close
                    ws_write_frame(sock, 0x8, struct.pack("!H", 1000), mask=False)
                    break

                if opcode == 0x9:  # Ping -> Pong
                    ws_write_frame(sock, 0xA, payload, mask=False)
                    continue

                if opcode == 0xA:  # Unsolicited Pong
                    continue

                if opcode == 0x2:  # Binary ulg.world.v2 Protobuf load
                    try:
                        loaded = self._state.import_checkpoint_proto(payload)
                        reply = {"event": "checkpoint_loaded", **loaded}
                    except (UlgError, ValueError) as exc:
                        reply = {"event": "error", "error": str(exc)}
                    ws_write_frame(
                        sock, 0x1, json.dumps(reply, allow_nan=False).encode("utf-8"), mask=False
                    )
                    continue

                if opcode == 0x1:  # Text JSON-RPC or streaming command
                    try:
                        msg = json.loads(payload.decode("utf-8"), parse_constant=_reject_nonfinite)
                    except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                        err = {"event": "error", "error": f"Invalid JSON: {exc}"}
                        ws_write_frame(
                            sock, 0x1, json.dumps(err, allow_nan=False).encode("utf-8"), mask=False
                        )
                        continue

                    if isinstance(msg, dict) and msg.get("jsonrpc") == "2.0":
                        rpc_resp = self._state.handle_rpc(msg)
                        if rpc_resp is not None:
                            ws_write_frame(
                                sock,
                                0x1,
                                json.dumps(rpc_resp, allow_nan=False).encode("utf-8"),
                                mask=False,
                            )
                        continue

                    action = msg.get("action") if isinstance(msg, dict) else None
                    if action == "step":
                        try:
                            wid = str(msg["world_id"])
                            raw_dt = msg.get("dt", 5e-7)
                            raw_substeps = msg.get("substeps", 1)
                            raw_steps = msg.get("steps", 1)
                            raw_include_proto = msg.get("include_proto", False)
                            if isinstance(raw_dt, bool) or not isinstance(raw_dt, (int, float)):
                                raise ValueError("dt must be a finite number")
                            if isinstance(raw_substeps, bool) or not isinstance(raw_substeps, int):
                                raise ValueError("substeps must be an integer")
                            if isinstance(raw_steps, bool) or not isinstance(raw_steps, int):
                                raise ValueError("steps must be an integer")
                            if not isinstance(raw_include_proto, bool):
                                raise ValueError("include_proto must be a boolean")
                            dt = float(raw_dt)
                            substeps = raw_substeps
                            steps = raw_steps
                            include_proto = raw_include_proto
                            if steps < 1 or steps > 256:
                                raise ValueError("steps must be in [1, 256]")
                            for k in range(steps):
                                receipt, pb_bytes = self._state.step_world_for_stream(
                                    wid, dt, substeps, include_proto=include_proto
                                )
                                frame_msg = {
                                    "event": "state",
                                    "world_id": wid,
                                    "stream_index": k,
                                    "receipt": receipt,
                                }
                                ws_write_frame(
                                    sock,
                                    0x1,
                                    json.dumps(frame_msg, allow_nan=False).encode("utf-8"),
                                    mask=False,
                                )
                                if pb_bytes is not None:
                                    ws_write_frame(sock, 0x2, pb_bytes, mask=False)
                        except (KeyError, UlgError, ValueError, TypeError) as exc:
                            err = {"event": "error", "error": str(exc)}
                            ws_write_frame(
                                sock, 0x1, json.dumps(err, allow_nan=False).encode("utf-8"), mask=False
                            )
                        continue

                    if action == "checkpoint_pb":
                        try:
                            wid = str(msg["world_id"])
                            pb_bytes = self._state.export_checkpoint_proto(wid)
                            ws_write_frame(sock, 0x2, pb_bytes, mask=False)
                        except (KeyError, UlgError, ValueError) as exc:
                            err = {"event": "error", "error": str(exc)}
                            ws_write_frame(
                                sock, 0x1, json.dumps(err, allow_nan=False).encode("utf-8"), mask=False
                            )
                        continue

                    err = {"event": "error", "error": f"Unknown WebSocket action: {action!r}"}
                    ws_write_frame(
                        sock, 0x1, json.dumps(err, allow_nan=False).encode("utf-8"), mask=False
                    )
        except (EOFError, ConnectionResetError, BrokenPipeError, OSError, ValueError):
            pass


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="ULG 2.0 HTTP/WS/JSON-RPC/Protobuf daemon")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8787, help="TCP port (default 8787)")
    parser.add_argument("--checkpoint-dir", default=None, help="Allowed checkpoint directory")
    args = parser.parse_args(argv)

    server = UlgHttpWsServer((args.host, args.port), checkpoint_dir=args.checkpoint_dir)
    actual_port = server.server_address[1]
    sys.stdout.write(f"ulgd_http_ws listening on http://{args.host}:{actual_port}\n")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

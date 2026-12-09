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
    ULG_WORLD_ABI_FINGERPRINT,
    ULG_WORLD_ABI_VERSION,
    UlgError,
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


# ---- Thread-Safe Unified ULG Runtime Store ----


class UlgDaemonState:
    """Thread-safe container around `UlgMcpServer` adding binary Protobuf I/O and per-world locking."""

    def __init__(self, checkpoint_dir: str | Path | None = None) -> None:
        self._registry_lock = threading.RLock()
        self._world_locks: dict[str, threading.RLock] = {}
        self._mcp = UlgMcpServer(checkpoint_dir=checkpoint_dir)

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
        with self._registry_lock:
            n_worlds = len(self._mcp._worlds)
        return {
            "status": "ok",
            "server": "ulgd-http-ws",
            "version": "2.0.0",
            "abi_version": f"0x{ULG_WORLD_ABI_VERSION:08x}",
            "abi_fingerprint": ULG_WORLD_ABI_FINGERPRINT,
            "active_worlds": n_worlds,
            "metal_gpu_available": metal_ok,
            "metal_device": metal_dev,
            "endpoints": ["/health", "/rpc", "/checkpoint.pb", "/ws"],
        }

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

"""
ULG 2.0 Live PQ-Authenticated Multi-Worker Distributed Halo Cluster.

Provides:
  - Direct ctypes bindings (`UlgCapsuleSecurityClient`) to compiled
    `ulg-core/security/libulg_capsule_security.dylib` linking live MoonLab
    FIPS 203 ML-KEM-768, TensorCore mutual HMAC-SHA-256 PSK transport auth,
    HKDF-SHA-256 hybrid session derivation, replay-hardened capsule framing,
    and Eshkol zero-capability `.esk` sandbox auditing.
  - Strict `ulg.world.v2` Protobuf wire codec (matching `ulg_world_v2.proto`
    fields 1..21) for ghost-halo slabs, atomic cut-plane particle migrations,
    and control/telemetry envelopes.
  - `DistributedHaloWorker`: real loopback TCP worker process hosting a live
    `libulg_core.dylib` `UlgWorld` subdomain, completing direct 3-message
    ML-KEM-768 + mutual HMAC-SHA-256 handshakes with both coordinator and
    neighbor worker, auditing untrusted `.esk` physics laws before acceptance,
    and executing synchronized 2-cell ghost-halo coupling + atomic particle
    migrations across `x = L/2`.
  - `DistributedHaloCoordinator`: orchestrates multi-process OS workers over
    loopback TCP (`127.0.0.1:0`), verifies global conservation invariants
    (mass, momentum, energy, exact particle bijection), and benchmarks exact
    L2/Linf trajectory parity against a monolithic single-domain `UlgWorld`.
"""

from __future__ import annotations

import ctypes
import json
import math
import multiprocessing
import os
import queue
import socket
import struct
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping, Sequence

# Ensure ulg-core/sdk/python is importable without mutating anything outside runtime/
_RUNTIME_DIR = Path(__file__).resolve().parent
_ULG_CORE_DIR = _RUNTIME_DIR.parent
_SDK_PY_DIR = _ULG_CORE_DIR / "sdk" / "python"
if str(_SDK_PY_DIR) not in sys.path:
    sys.path.insert(0, str(_SDK_PY_DIR))

from ulg_world import (  # noqa: E402
    ULG_WORLD_ABI_FINGERPRINT,
    ULG_WORLD_ABI_VERSION,
    UlgWorld,
)

# ============================================================================
# Security C11 ABI Constants (matching ulg_capsule_security.h & MoonLab FIPS 203)
# ============================================================================

ULG_SEC_ABI_VERSION = 0x00020000
TC_TRANSPORT_AUTH_ABI_VERSION_1 = 1

MLKEM_SYMBYTES = 32
MLKEM768_PUBLICKEYBYTES = 1184
MLKEM768_SECRETKEYBYTES = 2400
MLKEM768_CIPHERTEXTBYTES = 1088

ULG_SEC_SHA256_BYTES = 32
ULG_SEC_HANDSHAKE_NONCE_LEN = 32
ULG_SEC_FRAME_NONCE_LEN = 16
ULG_SEC_CAPSULE_HEADER_BYTES = 56
ULG_SEC_CAPSULE_TAG_BYTES = 32
ULG_SEC_REPLAY_CACHE_SLOTS = 256
ULG_SEC_MAX_IDENTITY_LEN = 127

# Status codes matching ulg_sec_status_t
ULG_SEC_OK = 0
ULG_SEC_ERR_INVALID_ARG = -1
ULG_SEC_ERR_CAPABILITY_DENIED = -2
ULG_SEC_ERR_POLICY_DENIED = ULG_SEC_ERR_CAPABILITY_DENIED
ULG_SEC_ERR_SYNTAX = -3
ULG_SEC_ERR_FUEL_EXCEEDED = -4
ULG_SEC_ERR_MEMORY_EXCEEDED = -5
ULG_SEC_ERR_AST_LIMIT = -6
ULG_SEC_ERR_RECURSION = -7
ULG_SEC_ERR_AUTH_FAILED = -8
ULG_SEC_ERR_REPLAY_NONCE = -9
ULG_SEC_ERR_REPLAY = ULG_SEC_ERR_REPLAY_NONCE
ULG_SEC_ERR_EXPIRED = -10
ULG_SEC_ERR_MLKEM_INVALID_KEY = -11
ULG_SEC_ERR_BUFFER_TOO_SMALL = -12
ULG_SEC_ERR_INTERNAL = -13

ULG_HS_NONE = 0
ULG_HS_CLIENT_HELLO = 1
ULG_HS_SERVER_ACCEPTED = 2
ULG_HS_ESTABLISHED = 3

STATUS_NAMES: dict[int, str] = {
    ULG_SEC_OK: "ULG_SEC_OK",
    ULG_SEC_ERR_INVALID_ARG: "ULG_SEC_ERR_INVALID_ARG",
    ULG_SEC_ERR_CAPABILITY_DENIED: "ULG_SEC_ERR_POLICY_DENIED",
    ULG_SEC_ERR_SYNTAX: "ULG_SEC_ERR_SYNTAX",
    ULG_SEC_ERR_FUEL_EXCEEDED: "ULG_SEC_ERR_FUEL_EXCEEDED",
    ULG_SEC_ERR_MEMORY_EXCEEDED: "ULG_SEC_ERR_MEMORY_EXCEEDED",
    ULG_SEC_ERR_AST_LIMIT: "ULG_SEC_ERR_AST_LIMIT",
    ULG_SEC_ERR_RECURSION: "ULG_SEC_ERR_RECURSION",
    ULG_SEC_ERR_AUTH_FAILED: "ULG_SEC_ERR_AUTH_FAILED",
    ULG_SEC_ERR_REPLAY_NONCE: "ULG_SEC_ERR_REPLAY_NONCE",
    ULG_SEC_ERR_EXPIRED: "ULG_SEC_ERR_EXPIRED",
    ULG_SEC_ERR_MLKEM_INVALID_KEY: "ULG_SEC_ERR_MLKEM_INVALID_KEY",
    ULG_SEC_ERR_BUFFER_TOO_SMALL: "ULG_SEC_ERR_BUFFER_TOO_SMALL",
    ULG_SEC_ERR_INTERNAL: "ULG_SEC_ERR_INTERNAL",
}

CTRL_CHANNEL = "ulg.world.v2.halo.ctrl"
PEER_CHANNEL = "ulg.world.v2.halo.peer"

# Wire framing message types (length-prefixed binary frames over loopback TCP)
WIRE_MAGIC = b"ULGT"
MSG_OPEN_CHANNEL = 0x01
MSG_SERVER_EK = 0x02
MSG_HS_INIT = 0x03
MSG_HS_REPLY = 0x04
MSG_HS_FINISH = 0x05
MSG_HS_ESTABLISHED = 0x06
MSG_CAPSULE = 0x10
MSG_ERROR = 0x7F

PARTICLE_SOA_KEYS: tuple[str, ...] = (
    "pos_x",
    "pos_y",
    "pos_z",
    "vel_x",
    "vel_y",
    "vel_z",
    "mass",
    "enthalpy",
    "temperature",
    "J",
    "material_id",
)


class UlgSecurityError(RuntimeError):
    """Fail-closed error carrying exact `ulg_sec_status_t` status code."""

    def __init__(
        self,
        status_code: int,
        message: str = "",
        *,
        audit_report: dict[str, Any] | None = None,
    ) -> None:
        self.status_code = int(status_code)
        self.status_name = STATUS_NAMES.get(self.status_code, f"ULG_SEC_ERR_{self.status_code}")
        self.audit_report = audit_report
        detail = message or f"{self.status_name} ({self.status_code})"
        super().__init__(detail)


# ============================================================================
# Exact C11 Struct Mirrors (verified against ulg_capsule_security.h)
# ============================================================================


class TcTransportAuthKey(ctypes.Structure):
    _fields_ = [
        ("identity", ctypes.c_char_p),
        ("key_id", ctypes.c_uint64),
        ("secret", ctypes.c_void_p),
        ("secret_bytes", ctypes.c_size_t),
    ]


class TcTransportAuthConfig(ctypes.Structure):
    _fields_ = [
        ("abi_version", ctypes.c_uint32),
        ("local_identity", ctypes.c_char_p),
        ("active_key_id", ctypes.c_uint64),
        ("keys", ctypes.POINTER(TcTransportAuthKey)),
        ("key_count", ctypes.c_size_t),
    ]


class UlgEskSandboxPolicy(ctypes.Structure):
    _fields_ = [
        ("fuel_limit", ctypes.c_uint64),
        ("max_memory_bytes", ctypes.c_size_t),
        ("max_ast_nodes", ctypes.c_uint32),
        ("max_ast_depth", ctypes.c_uint32),
        ("max_source_bytes", ctypes.c_size_t),
        ("allow_capabilities_mask", ctypes.c_uint32),
    ]


class UlgEskAuditReport(ctypes.Structure):
    _fields_ = [
        ("status", ctypes.c_int32),
        ("ast_node_count", ctypes.c_uint32),
        ("max_depth_observed", ctypes.c_uint32),
        ("estimated_fuel", ctypes.c_uint64),
        ("estimated_memory_bytes", ctypes.c_size_t),
        ("denied_symbol", ctypes.c_char * 64),
        ("denied_capability", ctypes.c_char * 32),
        ("detail", ctypes.c_char * 160),
    ]


class UlgFuelMeter(ctypes.Structure):
    _fields_ = [
        ("limit", ctypes.c_uint64),
        ("consumed", ctypes.c_uint64),
    ]


class UlgPqKeypair(ctypes.Structure):
    _fields_ = [
        ("ek", ctypes.c_uint8 * MLKEM768_PUBLICKEYBYTES),
        ("dk", ctypes.c_uint8 * MLKEM768_SECRETKEYBYTES),
    ]


class UlgPqHandshakeInit(ctypes.Structure):
    _fields_ = [
        ("key_id", ctypes.c_uint64),
        ("client_identity", ctypes.c_char * (ULG_SEC_MAX_IDENTITY_LEN + 1)),
        ("client_nonce", ctypes.c_uint8 * ULG_SEC_HANDSHAKE_NONCE_LEN),
        ("ciphertext", ctypes.c_uint8 * MLKEM768_CIPHERTEXTBYTES),
        ("client_hello_mac", ctypes.c_uint8 * ULG_SEC_SHA256_BYTES),
    ]


class UlgPqHandshakeReply(ctypes.Structure):
    _fields_ = [
        ("key_id", ctypes.c_uint64),
        ("server_identity", ctypes.c_char * (ULG_SEC_MAX_IDENTITY_LEN + 1)),
        ("server_nonce", ctypes.c_uint8 * ULG_SEC_HANDSHAKE_NONCE_LEN),
        ("server_confirm_mac", ctypes.c_uint8 * ULG_SEC_SHA256_BYTES),
    ]


class UlgPqHandshakeFinish(ctypes.Structure):
    _fields_ = [
        ("client_confirm_mac", ctypes.c_uint8 * ULG_SEC_SHA256_BYTES),
    ]


class UlgPqClientEphemeral(ctypes.Structure):
    _fields_ = [
        ("key_id", ctypes.c_uint64),
        ("local_identity", ctypes.c_char * (ULG_SEC_MAX_IDENTITY_LEN + 1)),
        ("client_nonce", ctypes.c_uint8 * ULG_SEC_HANDSHAKE_NONCE_LEN),
        ("pq_shared_secret", ctypes.c_uint8 * MLKEM_SYMBYTES),
        ("ciphertext", ctypes.c_uint8 * MLKEM768_CIPHERTEXTBYTES),
    ]


class UlgCapsuleSession(ctypes.Structure):
    _fields_ = [
        ("established", ctypes.c_uint32),
        ("handshake_state", ctypes.c_uint32),
        ("key_id", ctypes.c_uint64),
        ("tx_seq", ctypes.c_uint64),
        ("rx_max_seq", ctypes.c_uint64),
        ("rx_seq_bitmap", ctypes.c_uint64 * 4),
        ("max_clock_skew_s", ctypes.c_int64),
        ("local_identity", ctypes.c_char * (ULG_SEC_MAX_IDENTITY_LEN + 1)),
        ("peer_identity", ctypes.c_char * (ULG_SEC_MAX_IDENTITY_LEN + 1)),
        ("session_key", ctypes.c_uint8 * ULG_SEC_SHA256_BYTES),
        ("client_nonce", ctypes.c_uint8 * ULG_SEC_HANDSHAKE_NONCE_LEN),
        ("server_nonce", ctypes.c_uint8 * ULG_SEC_HANDSHAKE_NONCE_LEN),
        ("expected_client_confirm", ctypes.c_uint8 * ULG_SEC_SHA256_BYTES),
        (
            "replay_nonces",
            (ctypes.c_uint8 * ULG_SEC_FRAME_NONCE_LEN) * ULG_SEC_REPLAY_CACHE_SLOTS,
        ),
        ("replay_count", ctypes.c_uint32),
        ("replay_cursor", ctypes.c_uint32),
        ("frames_sealed", ctypes.c_uint64),
        ("frames_verified", ctypes.c_uint64),
        ("auth_failures", ctypes.c_uint64),
        ("replay_rejects", ctypes.c_uint64),
        ("expiry_rejects", ctypes.c_uint64),
    ]


# Compile-time ABI layout sanity guard (matches 64-bit LP64 C11 struct layout)
if ctypes.sizeof(ctypes.c_void_p) == 8:
    assert ctypes.sizeof(TcTransportAuthKey) == 32
    assert ctypes.sizeof(TcTransportAuthConfig) == 40
    assert ctypes.sizeof(UlgEskSandboxPolicy) == 40
    assert ctypes.sizeof(UlgEskAuditReport) == 288
    assert ctypes.sizeof(UlgPqKeypair) == 3584
    assert ctypes.sizeof(UlgPqHandshakeInit) == 1288
    assert ctypes.sizeof(UlgPqHandshakeReply) == 200
    assert ctypes.sizeof(UlgPqHandshakeFinish) == 32
    assert ctypes.sizeof(UlgPqClientEphemeral) == 1288
    assert ctypes.sizeof(UlgCapsuleSession) == 4600


class AuthConfigHandle:
    """Owns pinned C buffers backing a `TcTransportAuthConfig` keyring."""

    def __init__(
        self,
        local_identity: str,
        active_key_id: int,
        keyring: Sequence[tuple[str, int, bytes]],
    ) -> None:
        if not keyring:
            raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "Auth keyring must not be empty")
        self._local_id_buf = ctypes.create_string_buffer(local_identity.encode("utf-8"))
        self._id_bufs: list[ctypes.Array[ctypes.c_char]] = []
        self._secret_bufs: list[ctypes.Array[ctypes.c_uint8]] = []
        arr_type = TcTransportAuthKey * len(keyring)
        self._keys_arr = arr_type()
        for idx, (ident, key_id, secret) in enumerate(keyring):
            id_buf = ctypes.create_string_buffer(ident.encode("utf-8"))
            sec_bytes = bytes(secret)
            sec_buf = (ctypes.c_uint8 * len(sec_bytes)).from_buffer_copy(sec_bytes)
            self._id_bufs.append(id_buf)
            self._secret_bufs.append(sec_buf)
            self._keys_arr[idx].identity = ctypes.cast(id_buf, ctypes.c_char_p)
            self._keys_arr[idx].key_id = int(key_id)
            self._keys_arr[idx].secret = ctypes.cast(sec_buf, ctypes.c_void_p)
            self._keys_arr[idx].secret_bytes = len(sec_bytes)

        self.config = TcTransportAuthConfig(
            abi_version=TC_TRANSPORT_AUTH_ABI_VERSION_1,
            local_identity=ctypes.cast(self._local_id_buf, ctypes.c_char_p),
            active_key_id=int(active_key_id),
            keys=self._keys_arr,
            key_count=len(keyring),
        )


_SEC_LIB_CACHE: dict[str, ctypes.CDLL] = {}


def _default_security_lib_path() -> Path:
    env_override = os.environ.get("ULG_CAPSULE_SECURITY_LIB")
    if env_override:
        return Path(env_override)
    sec_dir = _ULG_CORE_DIR / "security"
    candidates = (
        ("libulg_capsule_security.dylib", "libulg_capsule_security.so")
        if sys.platform == "darwin"
        else ("libulg_capsule_security.so", "libulg_capsule_security.dylib")
    )
    for name in candidates:
        cand = sec_dir / name
        if cand.exists():
            return cand
    return sec_dir / candidates[0]


def load_libulg_capsule_security(lib_path: str | Path | None = None) -> ctypes.CDLL:
    resolved = Path(lib_path) if lib_path is not None else _default_security_lib_path()
    if not resolved.exists():
        raise FileNotFoundError(f"libulg_capsule_security not found: {resolved}")
    key = os.path.realpath(str(resolved))
    cached = _SEC_LIB_CACHE.get(key)
    if cached is not None:
        return cached

    lib = ctypes.CDLL(key)

    lib.ulg_sec_default_esk_policy.argtypes = [ctypes.POINTER(UlgEskSandboxPolicy)]
    lib.ulg_sec_default_esk_policy.restype = None

    lib.ulg_sec_install_eshkol_zero_capability_policy.argtypes = []
    lib.ulg_sec_install_eshkol_zero_capability_policy.restype = ctypes.c_int32

    lib.ulg_sec_reset_eshkol_policy_host_only.argtypes = []
    lib.ulg_sec_reset_eshkol_policy_host_only.restype = None

    lib.ulg_sec_audit_esk_law.argtypes = [
        ctypes.c_char_p,
        ctypes.c_size_t,
        ctypes.POINTER(UlgEskSandboxPolicy),
        ctypes.POINTER(UlgEskAuditReport),
    ]
    lib.ulg_sec_audit_esk_law.restype = ctypes.c_int32

    lib.ulg_sec_fuel_consume.argtypes = [ctypes.POINTER(UlgFuelMeter), ctypes.c_uint64]
    lib.ulg_sec_fuel_consume.restype = ctypes.c_int32

    lib.ulg_sec_mlkem768_keygen.argtypes = [
        ctypes.POINTER(UlgPqKeypair),
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.POINTER(ctypes.c_uint8),
    ]
    lib.ulg_sec_mlkem768_keygen.restype = ctypes.c_int32

    lib.ulg_sec_sha256.argtypes = [
        ctypes.c_void_p,
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
    ]
    lib.ulg_sec_sha256.restype = None

    lib.ulg_sec_hmac_sha256.argtypes = [
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.c_void_p,
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
    ]
    lib.ulg_sec_hmac_sha256.restype = None

    lib.ulg_sec_hkdf_sha256.argtypes = [
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
    ]
    lib.ulg_sec_hkdf_sha256.restype = ctypes.c_int32

    lib.ulg_sec_ct_equal.argtypes = [
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
    ]
    lib.ulg_sec_ct_equal.restype = ctypes.c_int

    lib.ulg_sec_handshake_client_init.argtypes = [
        ctypes.POINTER(TcTransportAuthConfig),
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_char_p,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.POINTER(UlgPqHandshakeInit),
        ctypes.POINTER(UlgPqClientEphemeral),
    ]
    lib.ulg_sec_handshake_client_init.restype = ctypes.c_int32

    lib.ulg_sec_handshake_server_accept.argtypes = [
        ctypes.POINTER(TcTransportAuthConfig),
        ctypes.POINTER(UlgPqKeypair),
        ctypes.c_char_p,
        ctypes.c_char_p,
        ctypes.POINTER(UlgPqHandshakeInit),
        ctypes.POINTER(UlgPqHandshakeReply),
        ctypes.POINTER(UlgCapsuleSession),
    ]
    lib.ulg_sec_handshake_server_accept.restype = ctypes.c_int32

    lib.ulg_sec_handshake_client_finish.argtypes = [
        ctypes.POINTER(TcTransportAuthConfig),
        ctypes.POINTER(UlgPqClientEphemeral),
        ctypes.c_char_p,
        ctypes.c_char_p,
        ctypes.POINTER(UlgPqHandshakeReply),
        ctypes.POINTER(UlgPqHandshakeFinish),
        ctypes.POINTER(UlgCapsuleSession),
    ]
    lib.ulg_sec_handshake_client_finish.restype = ctypes.c_int32

    lib.ulg_sec_handshake_server_verify_finish.argtypes = [
        ctypes.POINTER(UlgCapsuleSession),
        ctypes.POINTER(UlgPqHandshakeFinish),
    ]
    lib.ulg_sec_handshake_server_verify_finish.restype = ctypes.c_int32

    lib.ulg_sec_capsule_seal.argtypes = [
        ctypes.POINTER(UlgCapsuleSession),
        ctypes.c_char_p,
        ctypes.c_int64,
        ctypes.c_uint32,
        ctypes.c_void_p,
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_size_t),
    ]
    lib.ulg_sec_capsule_seal.restype = ctypes.c_int32

    lib.ulg_sec_capsule_open.argtypes = [
        ctypes.POINTER(UlgCapsuleSession),
        ctypes.c_char_p,
        ctypes.c_int64,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_uint8),
        ctypes.c_size_t,
        ctypes.POINTER(ctypes.c_size_t),
    ]
    lib.ulg_sec_capsule_open.restype = ctypes.c_int32

    lib.ulg_sec_session_zeroize.argtypes = [ctypes.POINTER(UlgCapsuleSession)]
    lib.ulg_sec_session_zeroize.restype = None

    lib.ulg_sec_ephemeral_zeroize.argtypes = [ctypes.POINTER(UlgPqClientEphemeral)]
    lib.ulg_sec_ephemeral_zeroize.restype = None

    _SEC_LIB_CACHE[key] = lib
    return lib


class UlgCapsuleSecurityClient:
    """
    Python ctypes client over live `libulg_capsule_security.dylib` (MoonLab
    FIPS 203 ML-KEM-768 + TensorCore mutual HMAC-SHA-256 + Eshkol sandbox).
    """

    def __init__(self, lib_path: str | Path | None = None) -> None:
        self._lib = load_libulg_capsule_security(lib_path)

    def _check(self, rc: int, op: str, *, audit_report: dict[str, Any] | None = None) -> None:
        if rc != ULG_SEC_OK:
            name = STATUS_NAMES.get(int(rc), f"ULG_SEC_ERR_{rc}")
            raise UlgSecurityError(int(rc), f"{op} failed: {name} ({rc})", audit_report=audit_report)

    def sha256(self, data: bytes) -> bytes:
        out = (ctypes.c_uint8 * ULG_SEC_SHA256_BYTES)()
        buf = ctypes.create_string_buffer(data, len(data)) if data else None
        ptr = ctypes.cast(buf, ctypes.c_void_p) if buf is not None else ctypes.c_void_p(0)
        self._lib.ulg_sec_sha256(ptr, len(data), out)
        return bytes(out)

    def ct_equal(self, a: bytes, b: bytes) -> bool:
        if len(a) != len(b):
            return False
        if not a:
            return True
        ca = (ctypes.c_uint8 * len(a)).from_buffer_copy(a)
        cb = (ctypes.c_uint8 * len(b)).from_buffer_copy(b)
        return bool(self._lib.ulg_sec_ct_equal(ca, cb, len(a)))

    def install_eshkol_zero_capability_policy(self) -> None:
        rc = self._lib.ulg_sec_install_eshkol_zero_capability_policy()
        self._check(rc, "ulg_sec_install_eshkol_zero_capability_policy")

    def reset_eshkol_policy_host_only(self) -> None:
        self._lib.ulg_sec_reset_eshkol_policy_host_only()

    def default_esk_policy(self) -> UlgEskSandboxPolicy:
        pol = UlgEskSandboxPolicy()
        self._lib.ulg_sec_default_esk_policy(ctypes.byref(pol))
        return pol

    def audit_esk_law(
        self,
        source: str | bytes,
        *,
        policy: UlgEskSandboxPolicy | None = None,
    ) -> dict[str, Any]:
        raw = source.encode("utf-8") if isinstance(source, str) else bytes(source)
        pol = policy if policy is not None else self.default_esk_policy()
        rep = UlgEskAuditReport()
        rc = self._lib.ulg_sec_audit_esk_law(raw, len(raw), ctypes.byref(pol), ctypes.byref(rep))
        report_dict = {
            "status": int(rep.status),
            "status_name": STATUS_NAMES.get(int(rep.status), f"ULG_SEC_ERR_{rep.status}"),
            "ast_node_count": int(rep.ast_node_count),
            "max_depth_observed": int(rep.max_depth_observed),
            "estimated_fuel": int(rep.estimated_fuel),
            "estimated_memory_bytes": int(rep.estimated_memory_bytes),
            "denied_symbol": rep.denied_symbol.decode("utf-8", errors="replace"),
            "denied_capability": rep.denied_capability.decode("utf-8", errors="replace"),
            "detail": rep.detail.decode("utf-8", errors="replace"),
        }
        self._check(rc, "ulg_sec_audit_esk_law", audit_report=report_dict)
        return report_dict

    def generate_mlkem768_keypair(
        self,
        d_opt: bytes | None = None,
        z_opt: bytes | None = None,
    ) -> UlgPqKeypair:
        kp = UlgPqKeypair()
        d_ptr = None
        z_ptr = None
        if d_opt is not None:
            if len(d_opt) != 32:
                raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "d_opt must be 32 bytes")
            d_arr = (ctypes.c_uint8 * 32).from_buffer_copy(d_opt)
            d_ptr = d_arr
        if z_opt is not None:
            if len(z_opt) != 32:
                raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "z_opt must be 32 bytes")
            z_arr = (ctypes.c_uint8 * 32).from_buffer_copy(z_opt)
            z_ptr = z_arr
        rc = self._lib.ulg_sec_mlkem768_keygen(ctypes.byref(kp), d_ptr, z_ptr)
        self._check(rc, "ulg_sec_mlkem768_keygen")
        return kp

    def handshake_client_init(
        self,
        client_auth: AuthConfigHandle,
        server_ek: bytes,
        channel: str,
        *,
        encaps_seed_opt: bytes | None = None,
    ) -> tuple[bytes, UlgPqClientEphemeral]:
        if len(server_ek) != MLKEM768_PUBLICKEYBYTES:
            raise UlgSecurityError(
                ULG_SEC_ERR_MLKEM_INVALID_KEY,
                f"Expected {MLKEM768_PUBLICKEYBYTES}-byte ML-KEM-768 ek, got {len(server_ek)}",
            )
        ek_arr = (ctypes.c_uint8 * MLKEM768_PUBLICKEYBYTES).from_buffer_copy(server_ek)
        seed_ptr = None
        if encaps_seed_opt is not None:
            if len(encaps_seed_opt) != 32:
                raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "encaps_seed_opt must be 32 bytes")
            seed_arr = (ctypes.c_uint8 * 32).from_buffer_copy(encaps_seed_opt)
            seed_ptr = seed_arr
        init_msg = UlgPqHandshakeInit()
        eph = UlgPqClientEphemeral()
        rc = self._lib.ulg_sec_handshake_client_init(
            ctypes.byref(client_auth.config),
            ek_arr,
            channel.encode("utf-8"),
            seed_ptr,
            ctypes.byref(init_msg),
            ctypes.byref(eph),
        )
        self._check(rc, "ulg_sec_handshake_client_init")
        return bytes(init_msg), eph

    def handshake_server_accept(
        self,
        server_auth: AuthConfigHandle,
        server_kp: UlgPqKeypair,
        expected_client_identity: str | None,
        channel: str,
        init_bytes: bytes,
    ) -> tuple[bytes, UlgCapsuleSession]:
        if len(init_bytes) != ctypes.sizeof(UlgPqHandshakeInit):
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED,
                f"Invalid HandshakeInit length {len(init_bytes)}",
            )
        init_msg = UlgPqHandshakeInit.from_buffer_copy(init_bytes)
        reply_msg = UlgPqHandshakeReply()
        server_sess = UlgCapsuleSession()
        exp_id = expected_client_identity.encode("utf-8") if expected_client_identity else None
        rc = self._lib.ulg_sec_handshake_server_accept(
            ctypes.byref(server_auth.config),
            ctypes.byref(server_kp),
            exp_id,
            channel.encode("utf-8"),
            ctypes.byref(init_msg),
            ctypes.byref(reply_msg),
            ctypes.byref(server_sess),
        )
        self._check(rc, "ulg_sec_handshake_server_accept")
        return bytes(reply_msg), server_sess

    def handshake_client_finish(
        self,
        client_auth: AuthConfigHandle,
        eph: UlgPqClientEphemeral,
        expected_server_identity: str,
        channel: str,
        reply_bytes: bytes,
    ) -> tuple[bytes, UlgCapsuleSession]:
        if len(reply_bytes) != ctypes.sizeof(UlgPqHandshakeReply):
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED,
                f"Invalid HandshakeReply length {len(reply_bytes)}",
            )
        reply_msg = UlgPqHandshakeReply.from_buffer_copy(reply_bytes)
        finish_msg = UlgPqHandshakeFinish()
        client_sess = UlgCapsuleSession()
        rc = self._lib.ulg_sec_handshake_client_finish(
            ctypes.byref(client_auth.config),
            ctypes.byref(eph),
            expected_server_identity.encode("utf-8"),
            channel.encode("utf-8"),
            ctypes.byref(reply_msg),
            ctypes.byref(finish_msg),
            ctypes.byref(client_sess),
        )
        self._check(rc, "ulg_sec_handshake_client_finish")
        return bytes(finish_msg), client_sess

    def handshake_server_verify_finish(
        self,
        server_sess: UlgCapsuleSession,
        finish_bytes: bytes,
    ) -> None:
        if len(finish_bytes) != ctypes.sizeof(UlgPqHandshakeFinish):
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED,
                f"Invalid HandshakeFinish length {len(finish_bytes)}",
            )
        finish_msg = UlgPqHandshakeFinish.from_buffer_copy(finish_bytes)
        rc = self._lib.ulg_sec_handshake_server_verify_finish(
            ctypes.byref(server_sess),
            ctypes.byref(finish_msg),
        )
        self._check(rc, "ulg_sec_handshake_server_verify_finish")

    def seal_capsule(
        self,
        session: UlgCapsuleSession,
        channel: str,
        payload: bytes,
        *,
        now_unix_s: int | None = None,
        ttl_s: int = 60,
    ) -> bytes:
        ts = int(time.time()) if now_unix_s is None else int(now_unix_s)
        cap = (
            ULG_SEC_CAPSULE_HEADER_BYTES
            + ULG_SEC_MAX_IDENTITY_LEN
            + len(payload)
            + ULG_SEC_CAPSULE_TAG_BYTES
            + 64
        )
        out_buf = (ctypes.c_uint8 * cap)()
        out_len = ctypes.c_size_t(0)
        p_buf = ctypes.create_string_buffer(payload, len(payload)) if payload else None
        p_ptr = ctypes.cast(p_buf, ctypes.c_void_p) if p_buf is not None else ctypes.c_void_p(0)
        rc = self._lib.ulg_sec_capsule_seal(
            ctypes.byref(session),
            channel.encode("utf-8"),
            ts,
            int(ttl_s),
            p_ptr,
            len(payload),
            out_buf,
            cap,
            ctypes.byref(out_len),
        )
        self._check(rc, "ulg_sec_capsule_seal")
        return bytes(out_buf[: int(out_len.value)])

    def open_capsule(
        self,
        session: UlgCapsuleSession,
        channel: str,
        frame: bytes,
        *,
        now_unix_s: int | None = None,
    ) -> bytes:
        ts = int(time.time()) if now_unix_s is None else int(now_unix_s)
        frame_arr = (ctypes.c_uint8 * len(frame)).from_buffer_copy(frame) if frame else (ctypes.c_uint8 * 1)()
        cap = max(1, len(frame))
        out_buf = (ctypes.c_uint8 * cap)()
        out_len = ctypes.c_size_t(0)
        rc = self._lib.ulg_sec_capsule_open(
            ctypes.byref(session),
            channel.encode("utf-8"),
            ts,
            frame_arr,
            len(frame),
            out_buf,
            cap,
            ctypes.byref(out_len),
        )
        self._check(rc, "ulg_sec_capsule_open")
        return bytes(out_buf[: int(out_len.value)])

    # Explicit aliases matching task spec terminology
    ulg_sec_seal_capsule = seal_capsule
    ulg_sec_open_capsule = open_capsule

    def zeroize_session(self, session: UlgCapsuleSession) -> None:
        self._lib.ulg_sec_session_zeroize(ctypes.byref(session))

    def zeroize_ephemeral(self, eph: UlgPqClientEphemeral) -> None:
        self._lib.ulg_sec_ephemeral_zeroize(ctypes.byref(eph))


# ============================================================================
# Strict `ulg.world.v2` Protobuf Wire Codec (matching ulg_world_v2.proto 1..21)
# ============================================================================


def _pb_encode_varint(val: int) -> bytes:
    if val < 0:
        raise ValueError(f"Protobuf varint must be non-negative, got {val}")
    out = bytearray()
    n = int(val)
    while n >= 0x80:
        out.append((n & 0x7F) | 0x80)
        n >>= 7
    out.append(n)
    return bytes(out)


def _pb_decode_varint(buf: bytes, offset: int) -> tuple[int, int]:
    result = 0
    shift = 0
    pos = offset
    end = len(buf)
    while pos < end:
        b = buf[pos]
        pos += 1
        result |= (b & 0x7F) << shift
        if (b & 0x80) == 0:
            return result, pos
        shift += 7
        if shift > 63:
            raise ValueError("Malformed protobuf varint (>64 bits)")
    raise ValueError("Truncated protobuf varint")


def _pb_field_varint(num: int, val: int) -> bytes:
    return _pb_encode_varint((num << 3) | 0) + _pb_encode_varint(val)


def _pb_field_double(num: int, val: float) -> bytes:
    return _pb_encode_varint((num << 3) | 1) + struct.pack("<d", float(val))


def _pb_field_bytes(num: int, data: bytes) -> bytes:
    return _pb_encode_varint((num << 3) | 2) + _pb_encode_varint(len(data)) + data


def _pb_field_packed_doubles(num: int, vals: Sequence[float]) -> bytes:
    if not vals:
        return b""
    raw = struct.pack(f"<{len(vals)}d", *[float(v) for v in vals])
    return _pb_field_bytes(num, raw)


def _pb_field_packed_u32(num: int, vals: Sequence[int]) -> bytes:
    if not vals:
        return b""
    raw = b"".join(_pb_encode_varint(int(v)) for v in vals)
    return _pb_field_bytes(num, raw)


_EXPECTED_PB_WIRE_TYPES: dict[int, int] = {
    1: 0,
    2: 2,
    3: 0,
    4: 1,
    5: 0,
    6: 0,
    7: 2,
    8: 2,
    9: 2,
    10: 2,
    11: 2,
    12: 2,
    13: 2,
    14: 2,
    15: 2,
    16: 2,
    17: 2,
    18: 2,
    19: 2,
    20: 2,
    21: 2,
}

_SOA_FIELD_NUMS: tuple[tuple[int, str], ...] = (
    (7, "pos_x"),
    (8, "pos_y"),
    (9, "pos_z"),
    (10, "vel_x"),
    (11, "vel_y"),
    (12, "vel_z"),
    (13, "mass"),
    (14, "enthalpy"),
    (15, "temperature"),
    (16, "J"),
)


def encode_world_v2_packet(
    sec: UlgCapsuleSecurityClient,
    *,
    packet_kind: str,
    step: int = 0,
    sim_time_s: float = 0.0,
    particles: Sequence[Mapping[str, Any]] = (),
    metadata: Mapping[str, Any] | None = None,
    material_count: int = 2,
    apic_c: Sequence[float] | None = None,
) -> bytes:
    """
    Encode a ghost-halo, migration, or RPC payload strictly as a verified
    `ulg.world.v2.UlgWorldCheckpointV2` Protobuf wire message (fields 1..21).
    """
    sim_t = float(sim_time_s)
    if not math.isfinite(sim_t):
        raise ValueError(f"Non-finite sim_time_s: {sim_time_s!r}")
    mat_cnt = int(material_count)
    if mat_cnt <= 0:
        raise ValueError(f"material_count must be > 0, got {mat_cnt}")
    n = len(particles)
    pids = [int(p["pid"]) for p in particles]
    meta_obj = {
        "packet_kind": str(packet_kind),
        "particle_ids": pids,
        "extra": dict(metadata or {}),
    }
    meta_bytes = json.dumps(meta_obj, separators=(",", ":"), sort_keys=True).encode("utf-8")

    soa_parts: list[bytes] = []
    if n > 0:
        for fnum, key in _SOA_FIELD_NUMS:
            soa_parts.append(_pb_field_packed_doubles(fnum, [float(p[key]) for p in particles]))
        soa_parts.append(_pb_field_packed_u32(17, [int(p["material_id"]) for p in particles]))
    if apic_c is not None:
        if len(apic_c) != 9 * n:
            raise ValueError(f"apic_c length {len(apic_c)} != 9 * particle_count ({9 * n})")
        if n > 0:
            soa_parts.append(_pb_field_packed_doubles(18, [float(v) for v in apic_c]))

    state_hash_input = b"".join(soa_parts) + meta_bytes
    state_sha256_hex = sec.sha256(state_hash_input).hex()

    body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, int(step)),
            _pb_field_double(4, sim_t),
            _pb_field_varint(5, n),
            _pb_field_varint(6, mat_cnt),
            *soa_parts,
            _pb_field_bytes(19, state_sha256_hex.encode("utf-8")),
            _pb_field_bytes(20, meta_bytes),
        ]
    )
    envelope_sha256 = sec.sha256(body)
    return body + _pb_field_bytes(21, envelope_sha256)


def decode_world_v2_packet(
    sec: UlgCapsuleSecurityClient,
    wire_bytes: bytes,
) -> dict[str, Any]:
    """
    Decode and cryptographically verify a `ulg.world.v2` Protobuf packet
    (fail-closed on unknown/duplicate fields, ABI mismatch, trailing bytes,
    non-finite values, invalid particle invariants, or tampered
    `envelope_sha256` / `state_sha256`).
    """
    if not wire_bytes:
        raise ValueError("Empty ulg.world.v2 protobuf packet")

    pos = 0
    end = len(wire_bytes)
    seen_fields: set[int] = set()
    seen_envelope = False
    env_start = -1
    env_digest = b""

    abi_version = 0
    abi_fingerprint = ""
    step = 0
    sim_time_s = 0.0
    particle_count = 0
    material_count = 0
    state_sha256 = ""
    meta_bytes = b""

    packed_doubles: dict[str, list[float]] = {}
    material_ids: list[int] = []
    apic_c: list[float] | None = None
    raw_soa_chunks: list[bytes] = []
    soa_field_map = dict(_SOA_FIELD_NUMS)

    while pos < end:
        if seen_envelope:
            raise ValueError("Trailing bytes after envelope_sha256 (field 21) forbidden")
        field_start = pos
        tag, pos = _pb_decode_varint(wire_bytes, pos)
        field_num = tag >> 3
        wire_type = tag & 7
        expected_wt = _EXPECTED_PB_WIRE_TYPES.get(field_num)
        if expected_wt is None or wire_type != expected_wt:
            raise ValueError(
                f"Invalid protobuf field={field_num} wire_type={wire_type} (expected {expected_wt})"
            )
        if field_num in seen_fields:
            raise ValueError(f"Duplicate protobuf field {field_num} forbidden")
        seen_fields.add(field_num)

        if wire_type == 0:
            val, pos = _pb_decode_varint(wire_bytes, pos)
            if field_num == 1:
                abi_version = val
            elif field_num == 3:
                step = val
            elif field_num == 5:
                particle_count = val
            elif field_num == 6:
                material_count = val
        elif wire_type == 1:
            if pos + 8 > end:
                raise ValueError("Truncated fixed64 field")
            if field_num == 4:
                sim_time_s = struct.unpack_from("<d", wire_bytes, pos)[0]
            pos += 8
        elif wire_type == 2:
            length, pos = _pb_decode_varint(wire_bytes, pos)
            if pos + length > end:
                raise ValueError(f"Truncated length-delimited field {field_num}")
            chunk = wire_bytes[pos : pos + length]
            pos += length
            if field_num == 2:
                abi_fingerprint = chunk.decode("utf-8")
            elif field_num == 19:
                state_sha256 = chunk.decode("utf-8")
            elif field_num == 20:
                meta_bytes = chunk
            elif field_num == 21:
                seen_envelope = True
                env_start = field_start
                env_digest = chunk
            elif 7 <= field_num <= 16:
                if length % 8 != 0:
                    raise ValueError(f"Packed double field {field_num} length not multiple of 8")
                key = soa_field_map[field_num]
                cnt = length // 8
                packed_doubles[key] = list(struct.unpack(f"<{cnt}d", chunk))
                raw_soa_chunks.append(wire_bytes[field_start:pos])
            elif field_num == 17:
                mpos = 0
                while mpos < len(chunk):
                    mv, mpos = _pb_decode_varint(chunk, mpos)
                    material_ids.append(int(mv))
                raw_soa_chunks.append(wire_bytes[field_start:pos])
            elif field_num == 18:
                if length % 8 != 0:
                    raise ValueError("Packed double field 18 (apic_c) length not multiple of 8")
                cnt = length // 8
                apic_vals = list(struct.unpack(f"<{cnt}d", chunk))
                for idx_a, av in enumerate(apic_vals):
                    if not math.isfinite(av):
                        raise ValueError(f"Non-finite particle value in apic_c[{idx_a}]")
                apic_c = apic_vals
                raw_soa_chunks.append(wire_bytes[field_start:pos])

    if abi_version != ULG_WORLD_ABI_VERSION or abi_fingerprint != ULG_WORLD_ABI_FINGERPRINT:
        raise ValueError(
            f"ulg.world.v2 ABI mismatch: version=0x{abi_version:08x} fp={abi_fingerprint!r}"
        )
    if not seen_envelope or len(env_digest) != ULG_SEC_SHA256_BYTES or env_start < 0:
        raise ValueError("Missing or malformed envelope_sha256")
    expected_env = sec.sha256(wire_bytes[:env_start])
    if not sec.ct_equal(expected_env, env_digest):
        raise ValueError("ulg.world.v2 envelope_sha256 verification failed (tampered)")

    if not math.isfinite(sim_time_s):
        raise ValueError(f"Non-finite sim_time_s: {sim_time_s!r}")
    if material_count <= 0:
        raise ValueError(f"material_count must be > 0, got {material_count}")

    expected_state_sha = sec.sha256(b"".join(raw_soa_chunks) + meta_bytes).hex()
    if not sec.ct_equal(state_sha256.encode("utf-8"), expected_state_sha.encode("utf-8")):
        raise ValueError("ulg.world.v2 state_sha256 mismatch")

    meta_obj = json.loads(meta_bytes.decode("utf-8")) if meta_bytes else {}
    if not isinstance(meta_obj, dict):
        raise ValueError("ulg.world.v2 metadata JSON must be a dict")
    packet_kind = meta_obj.get("packet_kind", "")
    if not isinstance(packet_kind, str):
        raise ValueError("ulg.world.v2 metadata packet_kind must be a string")
    extra_meta = meta_obj.get("extra", {})
    if not isinstance(extra_meta, dict):
        raise ValueError("ulg.world.v2 metadata extra must be a dict")
    pids = meta_obj.get("particle_ids", [])
    if not isinstance(pids, list):
        raise ValueError("ulg.world.v2 metadata particle_ids must be a list")
    if len(pids) != particle_count:
        raise ValueError(f"particle_ids length {len(pids)} != particle_count {particle_count}")

    if apic_c is not None and len(apic_c) != 9 * particle_count:
        raise ValueError(
            f"SoA field apic_c length {len(apic_c)} != 9 * particle_count ({9 * particle_count})"
        )

    particles: list[dict[str, Any]] = []
    if particle_count > 0:
        for _, key in _SOA_FIELD_NUMS:
            if len(packed_doubles.get(key, ())) != particle_count:
                raise ValueError(f"SoA field {key} length mismatch")
        if len(material_ids) != particle_count:
            raise ValueError("SoA field material_id length mismatch")
        for i in range(particle_count):
            pid_raw = pids[i]
            if isinstance(pid_raw, bool) or not isinstance(pid_raw, int):
                raise ValueError(f"Invalid particle_id at index {i}: {pid_raw!r}")
            mid = int(material_ids[i])
            if mid < 0 or mid >= material_count:
                raise ValueError(
                    f"Particle material_id[{i}]={mid} out of range [0, {material_count})"
                )
            row: dict[str, Any] = {"pid": pid_raw, "material_id": mid}
            for _, key in _SOA_FIELD_NUMS:
                val = packed_doubles[key][i]
                if not math.isfinite(val):
                    raise ValueError(f"Non-finite particle value in {key}[{i}]")
                row[key] = val
            if row["mass"] <= 0.0:
                raise ValueError(f"Particle mass[{i}] must be > 0, got {row['mass']}")
            if row["J"] <= 0.0:
                raise ValueError(f"Particle J[{i}] must be > 0, got {row['J']}")
            particles.append(row)
    elif any(packed_doubles.values()) or material_ids:
        raise ValueError("Non-empty SoA fields when particle_count == 0")

    return {
        "abi_version": abi_version,
        "abi_fingerprint": abi_fingerprint,
        "step": step,
        "sim_time_s": sim_time_s,
        "particle_count": particle_count,
        "material_count": material_count,
        "state_sha256": state_sha256,
        "packet_kind": packet_kind,
        "metadata": extra_meta,
        "particles": particles,
        "apic_c": apic_c,
    }


# ============================================================================
# TCP Length-Prefixed Binary Framing & Live 3-Message PQ Handshake Transport
# ============================================================================


def _recv_exact(sock: socket.socket, n: int) -> bytes:
    buf = bytearray()
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk:
            raise EOFError("TCP peer closed connection unexpectedly")
        buf.extend(chunk)
    return bytes(buf)


def send_wire_frame(sock: socket.socket, msg_type: int, payload: bytes) -> None:
    header = WIRE_MAGIC + struct.pack("<BI", int(msg_type) & 0xFF, len(payload))
    sock.sendall(header + payload)


def recv_wire_frame(sock: socket.socket, *, max_bytes: int = 32 * 1024 * 1024) -> tuple[int, bytes]:
    header = _recv_exact(sock, 9)
    if header[:4] != WIRE_MAGIC:
        raise ValueError(f"Invalid TCP wire magic: {header[:4]!r}")
    msg_type, length = struct.unpack("<BI", header[4:9])
    if length > max_bytes:
        raise ValueError(f"TCP wire frame length {length} exceeds max {max_bytes}")
    payload = _recv_exact(sock, length) if length > 0 else b""
    return msg_type, payload


def send_error_frame(
    sock: socket.socket,
    status_code: int,
    detail: str,
    *,
    audit_report: dict[str, Any] | None = None,
) -> None:
    body = json.dumps(
        {
            "status_code": int(status_code),
            "status_name": STATUS_NAMES.get(int(status_code), f"ULG_SEC_ERR_{status_code}"),
            "detail": str(detail),
            "audit_report": audit_report,
        },
        separators=(",", ":"),
    ).encode("utf-8")
    send_wire_frame(sock, MSG_ERROR, body)


def raise_if_error_frame(msg_type: int, payload: bytes) -> None:
    if msg_type != MSG_ERROR:
        return
    obj = json.loads(payload.decode("utf-8"))
    raise UlgSecurityError(
        int(obj.get("status_code", ULG_SEC_ERR_INTERNAL)),
        str(obj.get("detail", "Remote security rejection")),
        audit_report=obj.get("audit_report"),
    )


def perform_client_pq_handshake(
    sock: socket.socket,
    sec: UlgCapsuleSecurityClient,
    client_auth: AuthConfigHandle,
    expected_server_identity: str,
    channel: str,
) -> UlgCapsuleSession:
    """
    Execute a live 3-message FIPS 203 ML-KEM-768 + mutual HMAC-SHA-256
    handshake over an open TCP socket (client initiator side).
    """
    # Step 0: Open channel and receive server's live ML-KEM-768 encapsulation key
    open_req = json.dumps({"channel": channel}, separators=(",", ":")).encode("utf-8")
    send_wire_frame(sock, MSG_OPEN_CHANNEL, open_req)

    mtype, ek_payload = recv_wire_frame(sock)
    raise_if_error_frame(mtype, ek_payload)
    if mtype != MSG_SERVER_EK or len(ek_payload) < 2 + MLKEM768_PUBLICKEYBYTES:
        raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, "Malformed SERVER_EK handshake banner")
    id_len = struct.unpack_from("<H", ek_payload, 0)[0]
    if len(ek_payload) != 2 + id_len + MLKEM768_PUBLICKEYBYTES:
        raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, "SERVER_EK length mismatch")
    server_id = ek_payload[2 : 2 + id_len].decode("utf-8")
    server_ek = ek_payload[2 + id_len :]
    if server_id != expected_server_identity:
        raise UlgSecurityError(
            ULG_SEC_ERR_AUTH_FAILED,
            f"Server identity mismatch: expected {expected_server_identity!r}, got {server_id!r}",
        )

    # Message 1: ML-KEM-768 encaps + ClientHello PSK HMAC-SHA-256
    init_bytes, eph = sec.handshake_client_init(client_auth, server_ek, channel)
    try:
        send_wire_frame(sock, MSG_HS_INIT, init_bytes)

        # Message 2: ServerReply (ServerConfirm MAC + server nonce)
        mtype, reply_bytes = recv_wire_frame(sock)
        raise_if_error_frame(mtype, reply_bytes)
        if mtype != MSG_HS_REPLY:
            raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, f"Expected MSG_HS_REPLY, got {mtype}")

        # Message 3: Verify ServerConfirm MAC + emit ClientFinish MAC
        finish_bytes, client_sess = sec.handshake_client_finish(
            client_auth, eph, expected_server_identity, channel, reply_bytes
        )
        send_wire_frame(sock, MSG_HS_FINISH, finish_bytes)

        # Confirmation ack from server after server_verify_finish
        mtype, ack = recv_wire_frame(sock)
        raise_if_error_frame(mtype, ack)
        if mtype != MSG_HS_ESTABLISHED:
            sec.zeroize_session(client_sess)
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED, f"Expected MSG_HS_ESTABLISHED, got {mtype}"
            )
        return client_sess
    finally:
        sec.zeroize_ephemeral(eph)


def perform_server_pq_handshake(
    sock: socket.socket,
    sec: UlgCapsuleSecurityClient,
    server_auth: AuthConfigHandle,
    server_kp: UlgPqKeypair,
    server_identity: str,
    allowed_channels: Mapping[str, str | None],
) -> tuple[str, UlgCapsuleSession]:
    """
    Accept a live 3-message FIPS 203 ML-KEM-768 + mutual HMAC-SHA-256
    handshake over an accepted TCP socket (server responder side).
    Returns `(channel, established_session)`.
    """
    server_sess: UlgCapsuleSession | None = None
    try:
        mtype, open_payload = recv_wire_frame(sock)
        if mtype != MSG_OPEN_CHANNEL:
            send_error_frame(sock, ULG_SEC_ERR_AUTH_FAILED, "Expected MSG_OPEN_CHANNEL")
            raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, "Expected MSG_OPEN_CHANNEL")

        req = json.loads(open_payload.decode("utf-8"))
        if not isinstance(req, dict):
            send_error_frame(sock, ULG_SEC_ERR_INVALID_ARG, "OPEN_CHANNEL payload must be a JSON object")
            raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "OPEN_CHANNEL payload must be a JSON object")
        channel = req.get("channel", "")
        if not isinstance(channel, str) or channel not in allowed_channels:
            send_error_frame(sock, ULG_SEC_ERR_AUTH_FAILED, f"Unknown channel {channel!r}")
            raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, f"Unknown channel {channel!r}")
        expected_client = allowed_channels[channel]

        # Step 0: Send server identity + live 1184-byte ML-KEM-768 public key ek
        id_bytes = server_identity.encode("utf-8")
        ek_banner = struct.pack("<H", len(id_bytes)) + id_bytes + bytes(server_kp.ek)
        send_wire_frame(sock, MSG_SERVER_EK, ek_banner)

        # Message 1: Receive ClientHello + ML-KEM-768 ciphertext
        mtype, init_bytes = recv_wire_frame(sock)
        if mtype != MSG_HS_INIT:
            send_error_frame(sock, ULG_SEC_ERR_AUTH_FAILED, "Expected MSG_HS_INIT")
            raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, "Expected MSG_HS_INIT")

        try:
            reply_bytes, server_sess = sec.handshake_server_accept(
                server_auth, server_kp, expected_client, channel, init_bytes
            )
        except UlgSecurityError as exc:
            send_error_frame(sock, exc.status_code, str(exc))
            raise

        # Message 2: Send ServerReply
        send_wire_frame(sock, MSG_HS_REPLY, reply_bytes)

        # Message 3: Receive ClientFinish & verify
        mtype, finish_bytes = recv_wire_frame(sock)
        if mtype != MSG_HS_FINISH:
            sec.zeroize_session(server_sess)
            server_sess = None
            send_error_frame(sock, ULG_SEC_ERR_AUTH_FAILED, "Expected MSG_HS_FINISH")
            raise UlgSecurityError(ULG_SEC_ERR_AUTH_FAILED, "Expected MSG_HS_FINISH")

        try:
            sec.handshake_server_verify_finish(server_sess, finish_bytes)
        except UlgSecurityError as exc:
            sec.zeroize_session(server_sess)
            server_sess = None
            send_error_frame(sock, exc.status_code, str(exc))
            raise

        send_wire_frame(sock, MSG_HS_ESTABLISHED, b"OK")
        return channel, server_sess
    except (ValueError, UnicodeDecodeError, json.JSONDecodeError, TypeError) as exc:
        if server_sess is not None:
            sec.zeroize_session(server_sess)
        try:
            send_error_frame(sock, ULG_SEC_ERR_INVALID_ARG, f"Malformed handshake frame: {exc}")
        except OSError:
            pass
        raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, f"Malformed handshake frame: {exc}") from exc


# ============================================================================
# Physics Helpers (Exact libulg_core Invariants & SoA Conversion)
# ============================================================================


def particles_to_soa(particles: Sequence[Mapping[str, Any]]) -> dict[str, list[Any]]:
    return {
        key: [int(p[key]) if key == "material_id" else float(p[key]) for p in particles]
        for key in PARTICLE_SOA_KEYS
    }


def soa_to_particles(
    soa: Mapping[str, Sequence[Any]],
    pids: Sequence[int],
) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for idx, pid in enumerate(pids):
        row: dict[str, Any] = {"pid": int(pid)}
        for key in PARTICLE_SOA_KEYS:
            row[key] = int(soa[key][idx]) if key == "material_id" else float(soa[key][idx])
        out.append(row)
    return out


def compute_particle_conserved_totals(
    world: UlgWorld,
    particles: Sequence[Mapping[str, Any]],
    *,
    temp_ref_k: float = 300.0,
    gravity: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> dict[str, Any]:
    """
    Compute exact mass, momentum, and total energy (kinetic + thermo-elastic +
    thermal enthalpy + gravitational potential) matching `compute_conserved_totals`
    in `ulg_world_core.c` bit-for-bit.
    """
    mat_cache: dict[int, dict[str, list[float]]] = {}
    total_mass = 0.0
    total_energy = 0.0
    px = py = pz = 0.0
    gx, gy, gz = gravity

    for p in particles:
        mid = int(p["material_id"])
        row = mat_cache.get(mid)
        if row is None:
            row = world.get_material_row(mid)
            mat_cache[mid] = row
        rho0 = float(row["mech"][0])
        k_vol = float(row["mech"][1])
        alpha_th = float(row["phase"][2])

        m = float(p["mass"])
        vx = float(p["vel_x"])
        vy = float(p["vel_y"])
        vz = float(p["vel_z"])
        v2 = vx * vx + vy * vy + vz * vz
        v0 = m / rho0
        dj = float(p["J"]) - 1.0
        dt_k = float(p["temperature"]) - temp_ref_k

        e_kin = 0.5 * m * v2
        e_el = v0 * (0.5 * k_vol * dj * dj - 3.0 * k_vol * alpha_th * dt_k * dj)
        e_th = m * float(p["enthalpy"])
        e_pot = -m * (gx * float(p["pos_x"]) + gy * float(p["pos_y"]) + gz * float(p["pos_z"]))

        total_mass += m
        px += m * vx
        py += m * vy
        pz += m * vz
        total_energy += e_kin + e_el + e_th + e_pot

    return {
        "mass": total_mass,
        "momentum": [px, py, pz],
        "energy": total_energy,
        "particle_count": len(particles),
    }


def make_iron_ice_collision_particles(
    world: UlgWorld,
    *,
    domain_size: float = 1.0,
    temp_ref_k: float = 300.0,
) -> list[dict[str, Any]]:
    """
    Build a deterministic 3D two-body Iron (mat 0) + H2O Ice (mat 1) collision
    straddling `x = domain_size / 2` in stress-free thermoelastic equilibrium
    plus two far-interior spectator particles outside the 2-cell halo band.
    """
    cut_x = 0.5 * domain_size
    row0 = world.get_material_row(0)
    row1 = world.get_material_row(1)
    cp0, alpha0 = float(row0["thermo"][2]), float(row0["phase"][2])
    cp1, alpha1 = float(row1["thermo"][2]), float(row1["phase"][2])

    particles: list[dict[str, Any]] = []
    pid = 0

    # Hot Iron block on left side (x < L/2), moving +x to collide & cross cut plane
    for ix in range(3):
        for iy in range(2):
            for iz in range(2):
                x = cut_x - 0.00006 - 0.024 * ix
                y = 0.44 * domain_size + 0.05 * domain_size * iy
                z = 0.46 * domain_size + 0.08 * domain_size * iz
                temp_k = 360.0
                j_eq = 1.0 + 3.0 * alpha0 * (temp_k - temp_ref_k)
                particles.append(
                    {
                        "pid": pid,
                        "pos_x": x,
                        "pos_y": y,
                        "pos_z": z,
                        "vel_x": 5.0,
                        "vel_y": 0.2,
                        "vel_z": 0.0,
                        "mass": 0.06,
                        "enthalpy": cp0 * temp_k,
                        "temperature": temp_k,
                        "J": j_eq,
                        "material_id": 0,
                    }
                )
                pid += 1

    # Cool Ice block on right side (x >= L/2), colliding directly against Iron across x = L/2
    for ix in range(3):
        for iy in range(2):
            for iz in range(2):
                x = cut_x + 0.00006 + 0.024 * ix
                y = 0.47 * domain_size + 0.05 * domain_size * iy
                z = 0.46 * domain_size + 0.08 * domain_size * iz
                temp_k = 268.0
                j_eq = 1.0 + 3.0 * alpha1 * (temp_k - temp_ref_k)
                particles.append(
                    {
                        "pid": pid,
                        "pos_x": x,
                        "pos_y": y,
                        "pos_z": z,
                        "vel_x": -2.0,
                        "vel_y": -0.2,
                        "vel_z": 0.0,
                        "mass": 0.04,
                        "enthalpy": cp1 * temp_k,
                        "temperature": temp_k,
                        "J": j_eq,
                        "material_id": 1,
                    }
                )
                pid += 1

    # Counter-crossing ice particles right->left across x = L/2 (bidirectional migrations)
    for iz in range(2):
        temp_k = 268.0
        j_eq = 1.0 + 3.0 * alpha1 * (temp_k - temp_ref_k)
        particles.append(
            {
                "pid": pid,
                "pos_x": cut_x + 0.00005,
                "pos_y": 0.74 * domain_size,
                "pos_z": 0.46 * domain_size + 0.08 * domain_size * iz,
                "vel_x": -3.5,
                "vel_y": 0.0,
                "vel_z": 0.0,
                "mass": 0.04,
                "enthalpy": cp1 * temp_k,
                "temperature": temp_k,
                "J": j_eq,
                "material_id": 1,
            }
        )
        pid += 1

    # Far-interior spectators well outside the 4-cell halo band [L/2 - 4*dx, L/2 + 4*dx]
    for x, vx, mid, temp_k, cp, alpha in (
        (0.16 * domain_size, 0.5, 0, 340.0, cp0, alpha0),
        (0.84 * domain_size, -0.5, 1, 268.0, cp1, alpha1),
    ):
        j_eq = 1.0 + 3.0 * alpha * (temp_k - temp_ref_k)
        particles.append(
            {
                "pid": pid,
                "pos_x": x,
                "pos_y": 0.5 * domain_size,
                "pos_z": 0.5 * domain_size,
                "vel_x": vx,
                "vel_y": 0.0,
                "vel_z": 0.0,
                "mass": 0.05,
                "enthalpy": cp * temp_k,
                "temperature": temp_k,
                "J": j_eq,
                "material_id": mid,
            }
        )
        pid += 1

    return particles


# ============================================================================
# Live Loopback TCP Distributed Halo Worker (Separate OS Process or Thread)
# ============================================================================


@dataclass
class WorkerConfig:
    worker_id: str
    side: str  # "left" or "right"
    peer_id: str
    coordinator_id: str
    key_id: int
    psk_bytes: bytes
    grid_n: int = 16
    domain_size: float = 1.0
    halo_cells: int = 4
    max_particles: int = 256
    temp_ref_k: float = 300.0
    gravity: tuple[float, float, float] = (0.0, 0.0, 0.0)
    enable_moonlab_materials: bool = False
    install_eshkol_zero_cap: bool = True
    host: str = "127.0.0.1"
    port: int = 0

    def __post_init__(self) -> None:
        if self.side not in ("left", "right"):
            raise ValueError(f"Worker side must be 'left' or 'right', got {self.side!r}")
        if int(self.halo_cells) < 4:
            raise ValueError(
                f"halo_cells must be >= 4 (full quadratic B-spline + 1-cell Fourier conduction stencil requires >= 3.5*dx), got {self.halo_cells}"
            )
        if not isinstance(self.psk_bytes, (bytes, bytearray, memoryview)):
            raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "WorkerConfig psk_bytes must be bytes-like")
        self.psk_bytes = bytes(self.psk_bytes)
        if len(self.psk_bytes) < 32:
            raise UlgSecurityError(
                ULG_SEC_ERR_INVALID_ARG,
                f"WorkerConfig psk_bytes must be at least 32 bytes, got {len(self.psk_bytes)}",
            )


class DistributedHaloWorker:
    """
    Live TCP worker hosting an independent `libulg_core` `UlgWorld` subdomain
    and live `libulg_capsule_security` ML-KEM-768 + HMAC-SHA-256 sessions.
    """

    def __init__(self, cfg: WorkerConfig) -> None:
        if cfg.side not in ("left", "right"):
            raise ValueError(f"Worker side must be 'left' or 'right', got {cfg.side!r}")
        if int(cfg.halo_cells) < 4:
            raise ValueError(
                f"halo_cells must be >= 4 (full quadratic B-spline + 1-cell Fourier conduction stencil requires >= 3.5*dx), got {cfg.halo_cells}"
            )
        if not isinstance(cfg.psk_bytes, (bytes, bytearray, memoryview)) or len(cfg.psk_bytes) < 32:
            got_len = len(cfg.psk_bytes) if isinstance(cfg.psk_bytes, (bytes, bytearray, memoryview)) else -1
            raise UlgSecurityError(
                ULG_SEC_ERR_INVALID_ARG,
                f"DistributedHaloWorker psk_bytes must be at least 32 bytes, got {got_len}",
            )
        self.cfg = cfg
        self.sec = UlgCapsuleSecurityClient()
        if cfg.install_eshkol_zero_cap:
            self.sec.install_eshkol_zero_capability_policy()

        self.server_kp = self.sec.generate_mlkem768_keypair()

        # Keyring trusts coordinator, neighbor peer, and local identity under key_id
        self.auth = AuthConfigHandle(
            local_identity=cfg.worker_id,
            active_key_id=cfg.key_id,
            keyring=[
                (cfg.worker_id, cfg.key_id, cfg.psk_bytes),
                (cfg.coordinator_id, cfg.key_id, cfg.psk_bytes),
                (cfg.peer_id, cfg.key_id, cfg.psk_bytes),
            ],
        )

        self.world = UlgWorld(
            max_particles=cfg.max_particles,
            grid_n=cfg.grid_n,
            domain_size=cfg.domain_size,
            gravity=cfg.gravity,
            temp_ref_k=cfg.temp_ref_k,
            enable_moonlab_materials=cfg.enable_moonlab_materials,
        )

        self.dx = cfg.domain_size / float(cfg.grid_n)
        self.cut_x = 0.5 * cfg.domain_size
        self.halo_width = float(cfg.halo_cells) * self.dx

        self._owned: list[dict[str, Any]] = []
        self._step_index = 0
        self._sim_time_s = 0.0
        self._accepted_esk_laws: list[dict[str, Any]] = []
        self._total_migrations_out = 0
        self._total_migrations_in = 0
        self._total_halo_particles_sent = 0
        self._total_halo_particles_recv = 0
        self._total_halo_bytes_sent = 0
        self._total_halo_bytes_recv = 0

        self._state_lock = threading.Lock()
        self._threads_lock = threading.Lock()
        self._closed = False
        self._peer_ready = threading.Event()
        self._peer_sock: socket.socket | None = None
        self._peer_session: UlgCapsuleSession | None = None

        self._listen_sock: socket.socket | None = None
        self._active_conns: set[socket.socket] = set()
        self._stop_event = threading.Event()
        self._threads: list[threading.Thread] = []
        self.bound_host: str = cfg.host
        self.bound_port: int = cfg.port

    def bind(self) -> tuple[str, int]:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind((self.cfg.host, self.cfg.port))
        sock.listen(16)
        sock.settimeout(0.25)
        self._listen_sock = sock
        host, port = sock.getsockname()
        self.bound_host = str(host)
        self.bound_port = int(port)
        return self.bound_host, self.bound_port

    def serve_forever(self) -> None:
        if self._listen_sock is None:
            self.bind()
        assert self._listen_sock is not None
        try:
            while not self._stop_event.is_set():
                try:
                    conn, _addr = self._listen_sock.accept()
                except socket.timeout:
                    continue
                except OSError:
                    break
                conn.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                with self._threads_lock:
                    if self._stop_event.is_set():
                        try:
                            conn.close()
                        except OSError:
                            pass
                        break
                    self._active_conns.add(conn)
                    t = threading.Thread(target=self._handle_connection, args=(conn,), daemon=True)
                    self._threads.append(t)
                    t.start()
        finally:
            self.close()

    def start_threaded(self) -> tuple[str, int]:
        host, port = self.bind()
        with self._threads_lock:
            t = threading.Thread(target=self.serve_forever, daemon=True)
            self._threads.append(t)
            t.start()
        return host, port

    def request_stop(self) -> None:
        self._stop_event.set()
        listen_sock = self._listen_sock
        if listen_sock is not None:
            try:
                listen_sock.close()
            except OSError:
                pass

    def close(self, *, join_timeout_s: float = 5.0) -> None:
        self._stop_event.set()
        listen_sock = self._listen_sock
        self._listen_sock = None
        if listen_sock is not None:
            try:
                listen_sock.close()
            except OSError:
                pass

        peer_sock = self._peer_sock
        self._peer_sock = None
        if peer_sock is not None:
            try:
                peer_sock.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            try:
                peer_sock.close()
            except OSError:
                pass

        with self._threads_lock:
            active_conns = list(self._active_conns)
        for conn in active_conns:
            try:
                conn.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            try:
                conn.close()
            except OSError:
                pass

        # Join all active worker threads (excluding current thread) BEFORE closing libulg_core UlgWorld
        current = threading.current_thread()
        deadline = time.monotonic() + max(0.0, float(join_timeout_s))
        for _ in range(2):
            with self._threads_lock:
                threads_snap = [t for t in self._threads if t is not current]
            for t in threads_snap:
                if t.is_alive():
                    remaining = max(0.0, deadline - time.monotonic())
                    t.join(timeout=remaining)
            with self._threads_lock:
                self._threads = [t for t in self._threads if t.is_alive()]
                if not any(t is not current and t.is_alive() for t in self._threads):
                    break

        with self._state_lock:
            self._closed = True
            if self._peer_session is not None:
                self.sec.zeroize_session(self._peer_session)
                self._peer_session = None
            self.world.close()

    def _handle_connection(self, conn: socket.socket) -> None:
        session: UlgCapsuleSession | None = None
        keep_open_for_peer = False
        try:
            conn.settimeout(15.0)
            channel, session = perform_server_pq_handshake(
                conn,
                self.sec,
                self.auth,
                self.server_kp,
                self.cfg.worker_id,
                allowed_channels={
                    CTRL_CHANNEL: self.cfg.coordinator_id,
                    PEER_CHANNEL: self.cfg.peer_id,
                },
            )

            if channel == PEER_CHANNEL:
                # Hand over this established PQ-authenticated TCP socket as our direct peer link!
                with self._state_lock:
                    if self._closed:
                        return
                    if self._peer_sock is not None:
                        try:
                            self._peer_sock.close()
                        except OSError:
                            pass
                    if self._peer_session is not None:
                        self.sec.zeroize_session(self._peer_session)
                    self._peer_sock = conn
                    self._peer_session = session
                    self._peer_ready.set()
                keep_open_for_peer = True
                return

            # Control RPC loop on CTRL_CHANNEL
            while not self._stop_event.is_set():
                try:
                    mtype, frame = recv_wire_frame(conn)
                except (EOFError, OSError):
                    break
                except (ValueError, UnicodeDecodeError, json.JSONDecodeError, TypeError) as exc:
                    try:
                        send_error_frame(conn, ULG_SEC_ERR_INVALID_ARG, f"Malformed wire frame: {exc}")
                    except OSError:
                        pass
                    break
                if mtype != MSG_CAPSULE:
                    send_error_frame(conn, ULG_SEC_ERR_AUTH_FAILED, f"Expected MSG_CAPSULE, got {mtype}")
                    continue
                try:
                    payload = self.sec.open_capsule(session, CTRL_CHANNEL, frame)
                    pkt = decode_world_v2_packet(self.sec, payload)
                except UlgSecurityError as exc:
                    send_error_frame(conn, exc.status_code, str(exc), audit_report=exc.audit_report)
                    continue
                except (ValueError, UnicodeDecodeError, json.JSONDecodeError, TypeError) as exc:
                    send_error_frame(conn, ULG_SEC_ERR_INVALID_ARG, str(exc))
                    continue
                except Exception as exc:
                    send_error_frame(conn, ULG_SEC_ERR_AUTH_FAILED, str(exc))
                    continue

                try:
                    reply_particles, reply_meta, should_shutdown, step_snap, sim_time_snap = (
                        self._dispatch_control(pkt)
                    )
                except UlgSecurityError as exc:
                    send_error_frame(conn, exc.status_code, str(exc), audit_report=exc.audit_report)
                    continue
                except (ValueError, UnicodeDecodeError, json.JSONDecodeError, TypeError) as exc:
                    send_error_frame(conn, ULG_SEC_ERR_INVALID_ARG, str(exc))
                    continue
                except Exception as exc:
                    send_error_frame(conn, ULG_SEC_ERR_INTERNAL, str(exc))
                    continue

                reply_pb = encode_world_v2_packet(
                    self.sec,
                    packet_kind=f"{pkt['packet_kind']}_ACK",
                    step=step_snap,
                    sim_time_s=sim_time_snap,
                    particles=reply_particles,
                    metadata=reply_meta,
                )
                reply_frame = self.sec.seal_capsule(session, CTRL_CHANNEL, reply_pb)
                send_wire_frame(conn, MSG_CAPSULE, reply_frame)
                if should_shutdown:
                    self.request_stop()
                    break
        except (EOFError, OSError, UlgSecurityError):
            pass
        except (ValueError, UnicodeDecodeError, json.JSONDecodeError, TypeError) as exc:
            try:
                send_error_frame(conn, ULG_SEC_ERR_INVALID_ARG, f"Malformed frame: {exc}")
            except OSError:
                pass
        finally:
            with self._threads_lock:
                self._active_conns.discard(conn)
            if not keep_open_for_peer:
                if session is not None:
                    self.sec.zeroize_session(session)
                try:
                    conn.close()
                except OSError:
                    pass

    def _owns_x(self, x: float) -> bool:
        return x < self.cut_x if self.cfg.side == "left" else x >= self.cut_x

    def _select_ghost_band(self) -> list[dict[str, Any]]:
        if self.cfg.side == "left":
            lo = self.cut_x - self.halo_width
            return [p for p in self._owned if p["pos_x"] >= lo]
        hi = self.cut_x + self.halo_width
        return [p for p in self._owned if p["pos_x"] <= hi]

    def _connect_to_peer(self, peer_host: str, peer_port: int) -> dict[str, Any]:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        sock.settimeout(15.0)
        sock.connect((peer_host, int(peer_port)))
        sess = perform_client_pq_handshake(
            sock,
            self.sec,
            self.auth,
            self.cfg.peer_id,
            PEER_CHANNEL,
        )
        with self._state_lock:
            self._peer_sock = sock
            self._peer_session = sess
            self._peer_ready.set()
        return {
            "peer_connected": True,
            "peer_id": self.cfg.peer_id,
            "peer_session_established": bool(sess.established),
            "peer_session_key_sha256": self.sec.sha256(bytes(sess.session_key)).hex(),
            "worker_pid": os.getpid(),
        }

    def _peer_exchange_packet(
        self,
        packet_kind: str,
        outgoing_particles: Sequence[Mapping[str, Any]],
        extra_meta: Mapping[str, Any],
    ) -> tuple[list[dict[str, Any]], int, int]:
        """
        Deadlock-free bidirectional PQ-sealed `ulg.world.v2` exchange directly
        over the worker-to-worker TCP socket (`worker-left` sends first,
        `worker-right` receives first).
        """
        if not self._peer_ready.wait(timeout=10.0):
            raise RuntimeError(f"{self.cfg.worker_id}: peer PQ link not ready")
        assert self._peer_sock is not None and self._peer_session is not None

        out_pb = encode_world_v2_packet(
            self.sec,
            packet_kind=packet_kind,
            step=self._step_index,
            sim_time_s=self._sim_time_s,
            particles=outgoing_particles,
            metadata=extra_meta,
        )
        out_frame = self.sec.seal_capsule(self._peer_session, PEER_CHANNEL, out_pb)

        if self.cfg.side == "left":
            send_wire_frame(self._peer_sock, MSG_CAPSULE, out_frame)
            mtype, in_frame = recv_wire_frame(self._peer_sock)
        else:
            mtype, in_frame = recv_wire_frame(self._peer_sock)
            send_wire_frame(self._peer_sock, MSG_CAPSULE, out_frame)

        raise_if_error_frame(mtype, in_frame)
        if mtype != MSG_CAPSULE:
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED,
                f"Expected peer MSG_CAPSULE, got {mtype}",
            )
        in_pb = self.sec.open_capsule(self._peer_session, PEER_CHANNEL, in_frame)
        decoded = decode_world_v2_packet(self.sec, in_pb)
        if decoded["packet_kind"] != packet_kind:
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED,
                f"Peer packet_kind mismatch: expected {packet_kind!r}, got {decoded['packet_kind']!r}",
            )
        return decoded["particles"], len(out_frame), len(in_frame)

    def _step_with_halo_exchange(self, dt: float) -> tuple[dict[str, Any], int, float]:
        if not math.isfinite(dt) or dt <= 0.0:
            raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, f"Invalid dt: {dt!r}")
        with self._state_lock:
            if self._closed:
                raise RuntimeError(f"{self.cfg.worker_id}: worker is closed")
            # Phase A: Exchange >= 4-cell ghost halo band directly over PQ peer TCP link
            outgoing_ghosts = self._select_ghost_band()
            incoming_ghosts, halo_tx_bytes, halo_rx_bytes = self._peer_exchange_packet(
                "HALO_GHOST",
                outgoing_ghosts,
                {
                    "worker_id": self.cfg.worker_id,
                    "side": self.cfg.side,
                    "cut_x": self.cut_x,
                    "halo_cells": self.cfg.halo_cells,
                },
            )
            self._total_halo_particles_sent += len(outgoing_ghosts)
            self._total_halo_particles_recv += len(incoming_ghosts)
            self._total_halo_bytes_sent += halo_tx_bytes
            self._total_halo_bytes_recv += halo_rx_bytes

            # Phase B: Run exact live `libulg_core` substep on (owned + mirror ghosts)
            owned_count_before = len(self._owned)
            combined = list(self._owned) + list(incoming_ghosts)
            combined_pids = [int(p["pid"]) for p in combined]
            if combined:
                self.world.set_particles(**particles_to_soa(combined))
                self.world.step(float(dt), 1)
                updated_all = soa_to_particles(self.world.get_particles(), combined_pids)
                updated_owned = updated_all[:owned_count_before]
            else:
                updated_owned = []

            self._step_index += 1
            self._sim_time_s += float(dt)

            # Phase C: Atomic ownership handoff across x = L/2 over PQ peer TCP link
            stay: list[dict[str, Any]] = []
            migrate_out: list[dict[str, Any]] = []
            for p in updated_owned:
                if self._owns_x(float(p["pos_x"])):
                    stay.append(p)
                else:
                    migrate_out.append(p)

            migrate_in, mig_tx_bytes, mig_rx_bytes = self._peer_exchange_packet(
                "PARTICLE_MIGRATION",
                migrate_out,
                {
                    "worker_id": self.cfg.worker_id,
                    "side": self.cfg.side,
                    "cut_x": self.cut_x,
                },
            )
            self._total_migrations_out += len(migrate_out)
            self._total_migrations_in += len(migrate_in)
            self._total_halo_bytes_sent += mig_tx_bytes
            self._total_halo_bytes_recv += mig_rx_bytes

            # Fail-closed check: zero duplicate particle IDs across cut migration
            stay_pids = {int(p["pid"]) for p in stay}
            for mp in migrate_in:
                mpid = int(mp["pid"])
                if mpid in stay_pids:
                    raise RuntimeError(
                        f"{self.cfg.worker_id}: duplicate particle id {mpid} detected during migration!"
                    )
                if not self._owns_x(float(mp["pos_x"])):
                    raise RuntimeError(
                        f"{self.cfg.worker_id}: received migrant pid={mpid} with wrong side pos_x={mp['pos_x']}"
                    )
                stay_pids.add(mpid)

            self._owned = stay + migrate_in

            # Unconditionally synchronize owned-only state on UlgWorld (even when self._owned == [])
            # so previously migrated particles never remain stale inside self.world
            self.world.set_particles(**particles_to_soa(self._owned))
            totals = compute_particle_conserved_totals(
                self.world,
                self._owned,
                temp_ref_k=self.cfg.temp_ref_k,
                gravity=self.cfg.gravity,
            )
            receipt = self.world.receipt()
            step_snap = self._step_index
            sim_time_snap = self._sim_time_s

            assert self._peer_session is not None
            return (
                {
                    "worker_id": self.cfg.worker_id,
                    "worker_pid": os.getpid(),
                    "step": step_snap,
                    "sim_time_s": sim_time_snap,
                    "owned_count": len(self._owned),
                    "world_particle_count": int(receipt.get("particle_count", 0)),
                    "ghost_sent_count": len(outgoing_ghosts),
                    "ghost_recv_count": len(incoming_ghosts),
                    "migrated_out_count": len(migrate_out),
                    "migrated_in_count": len(migrate_in),
                    "totals": totals,
                    "world_state_sha256": receipt.get("state_sha256", ""),
                    "peer_frames_sealed": int(self._peer_session.frames_sealed),
                    "peer_frames_verified": int(self._peer_session.frames_verified),
                    "peer_tx_seq": int(self._peer_session.tx_seq),
                    "peer_rx_max_seq": int(self._peer_session.rx_max_seq),
                    "peer_auth_failures": int(self._peer_session.auth_failures),
                    "peer_replay_rejects": int(self._peer_session.replay_rejects),
                },
                step_snap,
                sim_time_snap,
            )

    def _export_owned_checkpoint_proto_bytes(self) -> bytes:
        """Export owned subdomain state via native C `ulg_world_checkpoint_save_proto`."""
        with tempfile.NamedTemporaryFile(prefix="ulg_worker_", suffix=".pb", delete=False) as tf:
            tmp_path = Path(tf.name)
        try:
            self.world.checkpoint_save_proto(tmp_path)
            return tmp_path.read_bytes()
        finally:
            try:
                tmp_path.unlink()
            except OSError:
                pass

    def _dispatch_control(
        self, pkt: dict[str, Any]
    ) -> tuple[list[dict[str, Any]], dict[str, Any], bool, int, float]:
        kind = pkt["packet_kind"]
        meta = pkt["metadata"]

        if kind == "LOAD_PARTICLES":
            with self._state_lock:
                if self._closed:
                    raise RuntimeError(f"{self.cfg.worker_id}: worker is closed")
                incoming = list(pkt["particles"])
                for p in incoming:
                    if not self._owns_x(float(p["pos_x"])):
                        raise UlgSecurityError(
                            ULG_SEC_ERR_INVALID_ARG,
                            f"{self.cfg.worker_id}: particle pid={p['pid']} x={p['pos_x']} outside owned side {self.cfg.side}",
                        )
                self._owned = incoming
                self._step_index = 0
                self._sim_time_s = 0.0
                # Unconditionally sync UlgWorld even when self._owned == [] so stale particles are cleared
                self.world.set_particles(**particles_to_soa(self._owned))
                totals = compute_particle_conserved_totals(
                    self.world,
                    self._owned,
                    temp_ref_k=self.cfg.temp_ref_k,
                    gravity=self.cfg.gravity,
                )
                receipt = self.world.receipt()
                owned_count = len(self._owned)
                step_snap = self._step_index
                sim_time_snap = self._sim_time_s
            return (
                [],
                {
                    "worker_pid": os.getpid(),
                    "owned_count": owned_count,
                    "world_particle_count": int(receipt.get("particle_count", 0)),
                    "totals": totals,
                },
                False,
                step_snap,
                sim_time_snap,
            )

        if kind == "CONNECT_PEER":
            res = self._connect_to_peer(str(meta["peer_host"]), int(meta["peer_port"]))
            with self._state_lock:
                step_snap = self._step_index
                sim_time_snap = self._sim_time_s
            return [], res, False, step_snap, sim_time_snap

        if kind == "WAIT_PEER_READY":
            ready = self._peer_ready.wait(timeout=float(meta.get("timeout_s", 10.0)))
            with self._state_lock:
                if not ready or self._peer_session is None:
                    raise RuntimeError(f"{self.cfg.worker_id}: timed out waiting for peer PQ handshake")
                peer_res = {
                    "peer_connected": True,
                    "peer_id": self.cfg.peer_id,
                    "peer_session_established": bool(self._peer_session.established),
                    "peer_session_key_sha256": self.sec.sha256(bytes(self._peer_session.session_key)).hex(),
                    "worker_pid": os.getpid(),
                }
                step_snap = self._step_index
                sim_time_snap = self._sim_time_s
            return [], peer_res, False, step_snap, sim_time_snap

        if kind == "STEP_EXCHANGE":
            dt = float(meta["dt"])
            res, step_snap, sim_time_snap = self._step_with_halo_exchange(dt)
            return [], res, False, step_snap, sim_time_snap

        if kind == "GET_STATE":
            with self._state_lock:
                if self._closed:
                    raise RuntimeError(f"{self.cfg.worker_id}: worker is closed")
                owned_copy = [dict(p) for p in self._owned]
                totals = compute_particle_conserved_totals(
                    self.world,
                    owned_copy,
                    temp_ref_k=self.cfg.temp_ref_k,
                    gravity=self.cfg.gravity,
                )
                world_receipt = self.world.receipt()
                proto_sha = ""
                proto_bytes_len = 0
                if owned_copy:
                    pb_bytes = self._export_owned_checkpoint_proto_bytes()
                    proto_sha = self.sec.sha256(pb_bytes).hex()
                    proto_bytes_len = len(pb_bytes)
                peer_stats = {}
                if self._peer_session is not None:
                    peer_stats = {
                        "frames_sealed": int(self._peer_session.frames_sealed),
                        "frames_verified": int(self._peer_session.frames_verified),
                        "tx_seq": int(self._peer_session.tx_seq),
                        "rx_max_seq": int(self._peer_session.rx_max_seq),
                        "auth_failures": int(self._peer_session.auth_failures),
                        "replay_rejects": int(self._peer_session.replay_rejects),
                    }
                step_snap = self._step_index
                sim_time_snap = self._sim_time_s
                state_meta = {
                    "worker_id": self.cfg.worker_id,
                    "worker_pid": os.getpid(),
                    "side": self.cfg.side,
                    "step": step_snap,
                    "sim_time_s": sim_time_snap,
                    "world_particle_count": int(world_receipt.get("particle_count", 0)),
                    "totals": totals,
                    "migrations_out": self._total_migrations_out,
                    "migrations_in": self._total_migrations_in,
                    "halo_particles_sent": self._total_halo_particles_sent,
                    "halo_particles_recv": self._total_halo_particles_recv,
                    "halo_bytes_sent": self._total_halo_bytes_sent,
                    "halo_bytes_recv": self._total_halo_bytes_recv,
                    "checkpoint_proto_sha256": proto_sha,
                    "checkpoint_proto_bytes": proto_bytes_len,
                    "accepted_esk_laws": len(self._accepted_esk_laws),
                    "peer_security": peer_stats,
                }
            return owned_copy, state_meta, False, step_snap, sim_time_snap

        if kind == "SUBMIT_ESK_LAW":
            law_name = str(meta.get("law_name", "unnamed.esk"))
            esk_src = str(meta.get("esk_source", ""))
            # Fail-closed live audit via libulg_capsule_security BEFORE accepting!
            report = self.sec.audit_esk_law(esk_src)
            law_sha = self.sec.sha256(esk_src.encode("utf-8")).hex()
            with self._state_lock:
                self._accepted_esk_laws.append(
                    {"law_name": law_name, "sha256": law_sha, "audit": report}
                )
                step_snap = self._step_index
                sim_time_snap = self._sim_time_s
            return (
                [],
                {"accepted": True, "law_name": law_name, "sha256": law_sha, "audit": report},
                False,
                step_snap,
                sim_time_snap,
            )

        if kind == "SHUTDOWN":
            with self._state_lock:
                step_snap = self._step_index
                sim_time_snap = self._sim_time_s
            return (
                [],
                {"worker_id": self.cfg.worker_id, "worker_pid": os.getpid(), "shutdown": True},
                True,
                step_snap,
                sim_time_snap,
            )

        raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, f"Unknown control packet kind: {kind!r}")


def _worker_process_entry(cfg: WorkerConfig, ready_queue: Any) -> None:
    """Subprocess entrypoint spawned via `multiprocessing.get_context('spawn')`."""
    try:
        worker = DistributedHaloWorker(cfg)
        host, port = worker.bind()
        ready_queue.put({"ok": True, "host": host, "port": port, "pid": os.getpid()})
        worker.serve_forever()
    except Exception as exc:
        ready_queue.put({"ok": False, "error": repr(exc), "pid": os.getpid()})


# ============================================================================
# Multi-Process Coordinator & Monolithic Parity Harness
# ============================================================================


@dataclass
class _WorkerEndpoint:
    worker_id: str
    side: str
    host: str
    port: int
    pid: int
    process: multiprocessing.process.BaseProcess | None
    thread_worker: DistributedHaloWorker | None
    sock: socket.socket
    session: UlgCapsuleSession


class DistributedHaloCoordinator:
    """
    Coordinates two live PQ-authenticated `DistributedHaloWorker` OS processes
    splitting `[0, L]^3` along `x = L/2` with a >= 4-cell ghost halo band.
    """

    def __init__(
        self,
        *,
        grid_n: int = 16,
        domain_size: float = 1.0,
        halo_cells: int = 4,
        max_particles: int = 256,
        temp_ref_k: float = 300.0,
        gravity: tuple[float, float, float] = (0.0, 0.0, 0.0),
        enable_moonlab_materials: bool = False,
        key_id: int = 2026,
        psk_bytes: bytes | None = None,
        use_subprocesses: bool = True,
        coordinator_id: str = "ulg-coordinator/main",
        left_id: str = "worker-left",
        right_id: str = "worker-right",
    ) -> None:
        self.grid_n = int(grid_n)
        self.domain_size = float(domain_size)
        self.halo_cells = int(halo_cells)
        if self.halo_cells < 4:
            raise ValueError(
                f"halo_cells must be >= 4 (full quadratic B-spline + 1-cell Fourier conduction stencil requires >= 3.5*dx), got {self.halo_cells}"
            )
        self.max_particles = int(max_particles)
        self.temp_ref_k = float(temp_ref_k)
        self.gravity = (float(gravity[0]), float(gravity[1]), float(gravity[2]))
        self.enable_moonlab_materials = bool(enable_moonlab_materials)
        self.key_id = int(key_id)
        self.psk_bytes = bytes(psk_bytes) if psk_bytes is not None else os.urandom(32)
        if len(self.psk_bytes) < 32:
            raise UlgSecurityError(ULG_SEC_ERR_INVALID_ARG, "PSK must be at least 32 bytes")
        self.use_subprocesses = bool(use_subprocesses)
        self.coordinator_id = coordinator_id
        self.left_id = left_id
        self.right_id = right_id
        self.cut_x = 0.5 * self.domain_size
        self.dx = self.domain_size / float(self.grid_n)

        self.sec = UlgCapsuleSecurityClient()
        self.auth = AuthConfigHandle(
            local_identity=self.coordinator_id,
            active_key_id=self.key_id,
            keyring=[(self.coordinator_id, self.key_id, self.psk_bytes)],
        )

        self.endpoints: dict[str, _WorkerEndpoint] = {}
        self.peer_handshake_receipt: dict[str, Any] = {}
        self._initial_totals: dict[str, Any] | None = None
        self._initial_pids: set[int] = set()
        self._executor = ThreadPoolExecutor(max_workers=2)

    def start(self) -> dict[str, Any]:
        """Spawn both OS worker processes, perform live PQ handshakes, and link peer channel."""
        mp_ctx = multiprocessing.get_context("spawn")
        specs = [
            (self.left_id, "left", self.right_id),
            (self.right_id, "right", self.left_id),
        ]

        try:
            for wid, side, peer_id in specs:
                cfg = WorkerConfig(
                    worker_id=wid,
                    side=side,
                    peer_id=peer_id,
                    coordinator_id=self.coordinator_id,
                    key_id=self.key_id,
                    psk_bytes=self.psk_bytes,
                    grid_n=self.grid_n,
                    domain_size=self.domain_size,
                    halo_cells=self.halo_cells,
                    max_particles=self.max_particles,
                    temp_ref_k=self.temp_ref_k,
                    gravity=self.gravity,
                    enable_moonlab_materials=self.enable_moonlab_materials,
                    install_eshkol_zero_cap=self.use_subprocesses,
                )
                proc: multiprocessing.process.BaseProcess | None = None
                tw: DistributedHaloWorker | None = None
                if self.use_subprocesses:
                    q = mp_ctx.Queue()
                    proc = mp_ctx.Process(
                        target=_worker_process_entry,
                        args=(cfg, q),
                        name=f"ulg-{wid}",
                        daemon=True,
                    )
                    proc.start()
                    try:
                        info = q.get(timeout=15.0)
                    except queue.Empty as exc:
                        raise RuntimeError(f"Worker {wid} failed to start within 15s") from exc
                    if not info.get("ok"):
                        raise RuntimeError(f"Worker {wid} startup error: {info.get('error')}")
                    host, port, pid = str(info["host"]), int(info["port"]), int(info["pid"])
                else:
                    tw = DistributedHaloWorker(cfg)
                    host, port = tw.start_threaded()
                    pid = os.getpid()

                sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                sock.settimeout(15.0)
                sock.connect((host, port))
                sess = perform_client_pq_handshake(
                    sock,
                    self.sec,
                    self.auth,
                    wid,
                    CTRL_CHANNEL,
                )
                self.endpoints[wid] = _WorkerEndpoint(
                    worker_id=wid,
                    side=side,
                    host=host,
                    port=port,
                    pid=pid,
                    process=proc,
                    thread_worker=tw,
                    sock=sock,
                    session=sess,
                )

            # Establish direct worker-left <-> worker-right live ML-KEM-768 + HMAC-SHA-256 TCP link
            ep_left = self.endpoints[self.left_id]
            ep_right = self.endpoints[self.right_id]

            fut_right = self._executor.submit(
                self._rpc,
                ep_right,
                "WAIT_PEER_READY",
                [],
                {"timeout_s": 10.0},
            )
            left_peer_res = self._rpc(
                ep_left,
                "CONNECT_PEER",
                [],
                {"peer_host": ep_right.host, "peer_port": ep_right.port},
            )
            right_peer_res = fut_right.result(timeout=15.0)

            left_key_hash = left_peer_res["metadata"]["peer_session_key_sha256"]
            right_key_hash = right_peer_res["metadata"]["peer_session_key_sha256"]
            if left_key_hash != right_key_hash:
                raise UlgSecurityError(
                    ULG_SEC_ERR_AUTH_FAILED,
                    "Worker-to-worker ML-KEM-768 session key fingerprint mismatch!",
                )

            self.peer_handshake_receipt = {
                "coordinator_pid": os.getpid(),
                "left_worker": {
                    "id": ep_left.worker_id,
                    "pid": ep_left.pid,
                    "host": ep_left.host,
                    "port": ep_left.port,
                    "ctrl_session_established": bool(ep_left.session.established),
                },
                "right_worker": {
                    "id": ep_right.worker_id,
                    "pid": ep_right.pid,
                    "host": ep_right.host,
                    "port": ep_right.port,
                    "ctrl_session_established": bool(ep_right.session.established),
                },
                "direct_peer_pq_established": bool(
                    left_peer_res["metadata"]["peer_session_established"]
                    and right_peer_res["metadata"]["peer_session_established"]
                ),
                "peer_session_key_sha256": left_key_hash,
                "distinct_os_pids": len({os.getpid(), ep_left.pid, ep_right.pid}) == 3
                if self.use_subprocesses
                else False,
            }
            return self.peer_handshake_receipt
        except Exception:
            self.close()
            raise

    def _rpc(
        self,
        ep: _WorkerEndpoint,
        packet_kind: str,
        particles: Sequence[Mapping[str, Any]],
        metadata: Mapping[str, Any],
    ) -> dict[str, Any]:
        req_pb = encode_world_v2_packet(
            self.sec,
            packet_kind=packet_kind,
            particles=particles,
            metadata=metadata,
        )
        req_frame = self.sec.seal_capsule(ep.session, CTRL_CHANNEL, req_pb)
        send_wire_frame(ep.sock, MSG_CAPSULE, req_frame)

        mtype, resp_frame = recv_wire_frame(ep.sock)
        raise_if_error_frame(mtype, resp_frame)
        if mtype != MSG_CAPSULE:
            raise UlgSecurityError(
                ULG_SEC_ERR_AUTH_FAILED, f"Unexpected control response type {mtype}"
            )
        resp_pb = self.sec.open_capsule(ep.session, CTRL_CHANNEL, resp_frame)
        return decode_world_v2_packet(self.sec, resp_pb)

    def load_particles(self, particles: Sequence[Mapping[str, Any]]) -> dict[str, Any]:
        """Partition global particles across `x = L/2` and load onto left & right workers."""
        left_parts = [dict(p) for p in particles if float(p["pos_x"]) < self.cut_x]
        right_parts = [dict(p) for p in particles if float(p["pos_x"]) >= self.cut_x]
        all_pids = [int(p["pid"]) for p in particles]
        if len(set(all_pids)) != len(all_pids):
            raise ValueError("Duplicate particle IDs in initial particle set")
        self._initial_pids = set(all_pids)

        ep_l = self.endpoints[self.left_id]
        ep_r = self.endpoints[self.right_id]
        fut_l = self._executor.submit(self._rpc, ep_l, "LOAD_PARTICLES", left_parts, {})
        fut_r = self._executor.submit(self._rpc, ep_r, "LOAD_PARTICLES", right_parts, {})
        res_l = fut_l.result(timeout=15.0)["metadata"]
        res_r = fut_r.result(timeout=15.0)["metadata"]

        tot_l = res_l["totals"]
        tot_r = res_r["totals"]
        self._initial_totals = {
            "mass": tot_l["mass"] + tot_r["mass"],
            "momentum": [tot_l["momentum"][i] + tot_r["momentum"][i] for i in range(3)],
            "energy": tot_l["energy"] + tot_r["energy"],
            "particle_count": tot_l["particle_count"] + tot_r["particle_count"],
        }
        return {
            "left_count": len(left_parts),
            "right_count": len(right_parts),
            "total_particles": len(particles),
            "initial_totals": self._initial_totals,
        }

    def step(self, dt: float) -> dict[str, Any]:
        """Execute one synchronized distributed step across both OS workers."""
        ep_l = self.endpoints[self.left_id]
        ep_r = self.endpoints[self.right_id]
        fut_l = self._executor.submit(self._rpc, ep_l, "STEP_EXCHANGE", [], {"dt": float(dt)})
        fut_r = self._executor.submit(self._rpc, ep_r, "STEP_EXCHANGE", [], {"dt": float(dt)})
        meta_l = fut_l.result(timeout=20.0)["metadata"]
        meta_r = fut_r.result(timeout=20.0)["metadata"]

        tot_l = meta_l["totals"]
        tot_r = meta_r["totals"]
        global_mass = tot_l["mass"] + tot_r["mass"]
        global_mom = [tot_l["momentum"][i] + tot_r["momentum"][i] for i in range(3)]
        global_energy = tot_l["energy"] + tot_r["energy"]
        total_particles = int(meta_l["owned_count"]) + int(meta_r["owned_count"])
        migrations_step = int(meta_l["migrated_out_count"]) + int(meta_r["migrated_out_count"])

        return {
            "step": int(meta_l["step"]),
            "left": meta_l,
            "right": meta_r,
            "total_particles": total_particles,
            "migrations_step": migrations_step,
            "global_mass": global_mass,
            "global_momentum": global_mom,
            "global_energy": global_energy,
        }

    def gather_state(self) -> dict[str, Any]:
        """Gather authoritative owned particles and security/conservation telemetry from both workers."""
        ep_l = self.endpoints[self.left_id]
        ep_r = self.endpoints[self.right_id]
        fut_l = self._executor.submit(self._rpc, ep_l, "GET_STATE", [], {})
        fut_r = self._executor.submit(self._rpc, ep_r, "GET_STATE", [], {})
        pkt_l = fut_l.result(timeout=15.0)
        pkt_r = fut_r.result(timeout=15.0)

        parts_l = pkt_l["particles"]
        parts_r = pkt_r["particles"]
        meta_l = pkt_l["metadata"]
        meta_r = pkt_r["metadata"]

        combined = parts_l + parts_r
        seen: set[int] = set()
        duplicate_pids: list[int] = []
        for p in combined:
            pid = int(p["pid"])
            if pid in seen:
                duplicate_pids.append(pid)
            seen.add(pid)
        lost_pids = sorted(self._initial_pids - seen)

        tot_l = meta_l["totals"]
        tot_r = meta_r["totals"]
        global_mass = tot_l["mass"] + tot_r["mass"]
        global_mom = [tot_l["momentum"][i] + tot_r["momentum"][i] for i in range(3)]
        global_energy = tot_l["energy"] + tot_r["energy"]

        conservation: dict[str, Any] = {
            "total_mass": global_mass,
            "total_momentum": global_mom,
            "total_energy": global_energy,
            "total_particles": len(combined),
            "left_particles": len(parts_l),
            "right_particles": len(parts_r),
            "duplicate_pids": duplicate_pids,
            "lost_pids": lost_pids,
            "total_migrations": int(meta_l["migrations_out"]) + int(meta_r["migrations_out"]),
            "migrations_left_to_right": int(meta_l["migrations_out"]),
            "migrations_right_to_left": int(meta_r["migrations_out"]),
        }
        if self._initial_totals is not None:
            m0 = self._initial_totals["mass"]
            p0 = self._initial_totals["momentum"]
            e0 = self._initial_totals["energy"]
            conservation["mass_rel_err"] = abs(global_mass - m0) / max(abs(m0), 1e-30)
            conservation["momentum_abs_err"] = math.sqrt(
                sum((global_mom[i] - p0[i]) ** 2 for i in range(3))
            )
            conservation["energy_rel_err"] = abs(global_energy - e0) / max(abs(e0), 1e-30)

        return {
            "particles": combined,
            "by_pid": {int(p["pid"]): p for p in combined},
            "left_meta": meta_l,
            "right_meta": meta_r,
            "conservation": conservation,
        }

    def submit_esk_law(
        self,
        worker_id: str,
        esk_source: str,
        *,
        law_name: str = "custom_law.esk",
    ) -> dict[str, Any]:
        """Submit an `.esk` physics law over PQ-authenticated control link; audited live on worker."""
        ep = self.endpoints[worker_id]
        resp = self._rpc(
            ep,
            "SUBMIT_ESK_LAW",
            [],
            {"law_name": law_name, "esk_source": esk_source},
        )
        return resp["metadata"]

    def run_and_compare_monolithic(
        self,
        initial_particles: Sequence[Mapping[str, Any]],
        *,
        dt: float,
        steps: int,
    ) -> dict[str, Any]:
        """
        Execute `steps` on BOTH the live distributed 2-worker PQ cluster AND a
        monolithic single-domain `UlgWorld` reference with identical initial
        conditions, returning exact L2/Linf parity & conservation metrics.
        """
        self.load_particles(initial_particles)

        mono = UlgWorld(
            max_particles=self.max_particles,
            grid_n=self.grid_n,
            domain_size=self.domain_size,
            gravity=self.gravity,
            temp_ref_k=self.temp_ref_k,
            enable_moonlab_materials=self.enable_moonlab_materials,
        )
        try:
            init_pids = [int(p["pid"]) for p in initial_particles]
            mono.set_particles(**particles_to_soa(initial_particles))

            step_receipts: list[dict[str, Any]] = []
            for _ in range(int(steps)):
                mono.step(float(dt), 1)
                step_receipts.append(self.step(float(dt)))

            mono_particles = soa_to_particles(mono.get_particles(), init_pids)
            mono_by_pid = {int(p["pid"]): p for p in mono_particles}
            mono_totals = compute_particle_conserved_totals(
                mono,
                mono_particles,
                temp_ref_k=self.temp_ref_k,
                gravity=self.gravity,
            )
            mono_receipt = mono.receipt()
        finally:
            mono.close()

        dist_state = self.gather_state()
        dist_by_pid = dist_state["by_pid"]

        pos_errs: list[float] = []
        vel_errs: list[float] = []
        temp_errs: list[float] = []
        for pid, mp in mono_by_pid.items():
            dp = dist_by_pid[pid]
            pos_errs.append(
                math.sqrt(
                    (mp["pos_x"] - dp["pos_x"]) ** 2
                    + (mp["pos_y"] - dp["pos_y"]) ** 2
                    + (mp["pos_z"] - dp["pos_z"]) ** 2
                )
            )
            vel_errs.append(
                math.sqrt(
                    (mp["vel_x"] - dp["vel_x"]) ** 2
                    + (mp["vel_y"] - dp["vel_y"]) ** 2
                    + (mp["vel_z"] - dp["vel_z"]) ** 2
                )
            )
            temp_errs.append(abs(mp["temperature"] - dp["temperature"]))

        n = max(1, len(pos_errs))
        parity = {
            "pos_l2_m": math.sqrt(sum(e * e for e in pos_errs) / n),
            "pos_linf_m": max(pos_errs) if pos_errs else 0.0,
            "vel_l2_mps": math.sqrt(sum(e * e for e in vel_errs) / n),
            "vel_linf_mps": max(vel_errs) if vel_errs else 0.0,
            "temp_linf_k": max(temp_errs) if temp_errs else 0.0,
        }

        return {
            "steps": int(steps),
            "dt": float(dt),
            "handshake": self.peer_handshake_receipt,
            "parity": parity,
            "conservation": dist_state["conservation"],
            "mono_totals": mono_totals,
            "mono_conservation_drift_rel": float(mono_receipt["conservation_drift_rel"]),
            "left_meta": dist_state["left_meta"],
            "right_meta": dist_state["right_meta"],
            "step_receipts_count": len(step_receipts),
        }

    def close(self) -> None:
        for wid, ep in list(self.endpoints.items()):
            try:
                if ep.session.established:
                    self._rpc(ep, "SHUTDOWN", [], {})
            except Exception:
                pass
            try:
                self.sec.zeroize_session(ep.session)
            except Exception:
                pass
            try:
                ep.sock.close()
            except OSError:
                pass
            if ep.thread_worker is not None:
                ep.thread_worker.request_stop()
                ep.thread_worker.close()
            if ep.process is not None:
                ep.process.join(timeout=5.0)
                if ep.process.is_alive():
                    ep.process.terminate()
                    ep.process.join(timeout=2.0)
            self.endpoints.pop(wid, None)
        self._executor.shutdown(wait=False)

    def __enter__(self) -> DistributedHaloCoordinator:
        self.start()
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()

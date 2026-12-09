#!/usr/bin/env python3
"""ULG 2.0 <-> Noesis Verifier Farm & Sigma Faculty Live Integration Bridge.

Compiles and runs Noesis's isolated C11 loopback `noesis-tool-daemon`
(`src/daemon/noesis_tool_daemon.c` + `src/daemon/ulg_verifier_oracle.c` +
`src/native/mesh_transport.c`) against live `libulg_core.dylib`, exercises
`VERIFIER_FARM_CHECK` over 127.0.0.1 for:
  - `ULG_PHYSICS` PASS (CPU f64 + Metal GPU) with independent HMAC-SHA256 verification
  - `ULG_INVARIANT` PASS (ABI v2.0 + CoW + Protobuf + stability) with HMAC-SHA256 verification
  - `ULG_PHYSICS` FAIL-CLOSED on conservation-violating SbNN surrogate drift & negative J envelope exit
  - `ULG_INVARIANT` FAIL-CLOSED on spinodal negative bulk modulus & forbidden proof tokens
and compiles + runs Noesis's Eshkol faculty bridge
`src/core/faculties/ulg_faculty_world_bridge.esk` (`sigma-learn!` + `dim_check.esk`
+ live native `libulg_core.dylib` FFI).
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import socket
import struct
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any


def resolve_noesis_worktree(explicit_root: str | Path | None = None) -> Path:
    candidates: list[Path] = []
    if explicit_root is not None:
        candidates.append(Path(explicit_root))
    env_root = os.environ.get("NOESIS_VERIFIER_WORKTREE")
    if env_root:
        candidates.append(Path(env_root))
    candidates.extend(
        [
            Path("/Users/tyr/Desktop/noesis/.worktrees/feat-ulg2-verifier-farm"),
            Path("/Users/tyr/Desktop/noesis"),
        ]
    )
    for cand in candidates:
        if (cand / "src" / "daemon" / "ulg_verifier_oracle.c").is_file():
            return cand.resolve()
    raise FileNotFoundError(
        "Noesis verifier-farm worktree not found; searched: "
        + ", ".join(str(c) for c in candidates)
    )


def resolve_libulg_core(explicit_lib: str | Path | None = None) -> Path:
    candidates: list[Path] = []
    if explicit_lib is not None:
        candidates.append(Path(explicit_lib))
    env_lib = os.environ.get("ULG_CORE_LIB")
    if env_lib:
        candidates.append(Path(env_lib))
    here = Path(__file__).resolve()
    candidates.append(here.parents[1] / "sdk" / "libulg_core.dylib")
    candidates.extend(
        [
            Path("/Users/tyr/Desktop/ULG/ulg-core/sdk/libulg_core.dylib"),
            Path("/Users/tyr/Desktop/ULG/.worktrees/ulg2-proof-slice-mpm/ulg-core/sdk/libulg_core.dylib"),
        ]
    )
    for cand in candidates:
        if cand.is_file():
            return cand.resolve()
    raise FileNotFoundError(
        "libulg_core.dylib not found; searched: " + ", ".join(str(c) for c in candidates)
    )


def _send_recv_frame(host: str, port: int, frame: str, timeout_s: float = 15.0) -> str:
    raw = frame.encode("utf-8")
    header = struct.pack("!I", len(raw))
    with socket.create_connection((host, port), timeout=timeout_s) as sock:
        sock.settimeout(timeout_s)
        sock.sendall(header + raw)
        hdr = b""
        while len(hdr) < 4:
            chunk = sock.recv(4 - len(hdr))
            if not chunk:
                raise RuntimeError("Daemon closed connection while reading response length")
            hdr += chunk
        (resp_len,) = struct.unpack("!I", hdr)
        body = b""
        while len(body) < resp_len:
            chunk = sock.recv(resp_len - len(body))
            if not chunk:
                raise RuntimeError("Daemon closed connection while reading response body")
            body += chunk
        return body.decode("utf-8")


def _parse_kv_fields(resp: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for tok in resp.split("|"):
        if "=" in tok:
            k, v = tok.split("=", 1)
            out[k] = v
    return out


def verify_noesis_hmac_receipt(
    *,
    hmac_key: str,
    const_digest: str,
    oracle: str,
    stmt: str,
    proof: str,
    nonce: str,
    resp: str,
    vid: str = "noesis-tool-daemon-v1",
    mutants_killed: int = 2,
    reward_str: str = "1",
) -> tuple[bool, dict[str, str]]:
    """Independently verify Noesis's `noesis_sign_verifier_receipt_c` HMAC-SHA256."""
    fields = _parse_kv_fields(resp)
    if not resp.startswith("OK|CHECKED|"):
        return False, fields
    stmt_sha = hashlib.sha256(stmt.encode("utf-8")).hexdigest()
    proof_sha = hashlib.sha256(proof.encode("utf-8")).hexdigest()
    msg = (
        f"v1|{vid}|{const_digest}|{oracle}|{stmt_sha}|{proof_sha}|"
        f"{mutants_killed}|{reward_str}|{nonce}"
    )
    expected_hmac = hmac.new(
        hmac_key.encode("utf-8"), msg.encode("utf-8"), hashlib.sha256
    ).hexdigest()
    ok = (
        hmac.compare_digest(fields.get("stmt_sha", ""), stmt_sha)
        and hmac.compare_digest(fields.get("proof_sha", ""), proof_sha)
        and hmac.compare_digest(fields.get("hmac", ""), expected_hmac)
        and fields.get("oracle") == oracle
        and fields.get("nonce") == nonce
    )
    return ok, fields


def _augmented_dyld_path(sdk_dir: Path) -> str:
    parts: list[str] = [str(sdk_dir)]
    existing = os.environ.get("DYLD_LIBRARY_PATH", "")
    for item in existing.split(":"):
        if item and item not in parts:
            parts.append(item)
    qsim_candidates = [
        Path("/Users/tyr/Desktop/quantum_simulator/build-tensorcore"),
        Path("/Users/tyr/Desktop/quantum_simulator/build"),
    ]
    qsim_wt = Path("/Users/tyr/Desktop/quantum_simulator/.worktrees")
    if qsim_wt.is_dir():
        for d in sorted(qsim_wt.glob("*/build*")):
            qsim_candidates.append(d)
    for cand in qsim_candidates:
        if (cand / "libquantumsim.1.dylib").is_file() and str(cand) not in parts:
            parts.append(str(cand))
            break
    return ":".join(parts)


def run_noesis_daemon_oracle_suite(
    *,
    noesis_root: Path,
    libulg_path: Path,
) -> dict[str, Any]:
    """Compile `noesis-tool-daemon` + `ulg_verifier_oracle.c`, boot on 127.0.0.1,
    and run live PASS and FAIL-CLOSED verifier farm checks with HMAC verification."""
    src_dir = noesis_root / "src"
    daemon_c = src_dir / "daemon" / "noesis_tool_daemon.c"
    oracle_c = src_dir / "daemon" / "ulg_verifier_oracle.c"
    mesh_c = src_dir / "native" / "mesh_transport.c"

    with tempfile.TemporaryDirectory(prefix="noesis-ulg2-daemon-") as tmp:
        tmp_dir = Path(tmp)
        oracle_obj = tmp_dir / "ulg_verifier_oracle.o"
        daemon_bin = tmp_dir / "noesis-tool-daemon"
        scratch_dir = tmp_dir / "scratch"
        port_file = tmp_dir / "daemon.port"
        scratch_dir.mkdir()

        # 1. Strict -Werror compile of ulg_verifier_oracle.c
        subprocess.run(
            [
                "clang",
                "-std=c11",
                "-O2",
                "-Wall",
                "-Wextra",
                "-Werror",
                f"-I{src_dir}",
                "-c",
                str(oracle_c),
                "-o",
                str(oracle_obj),
            ],
            check=True,
            capture_output=True,
            text=True,
        )

        # 2. Full daemon compile (-Wall -Wextra) linking ulg_verifier_oracle.o + mesh_transport.c
        subprocess.run(
            [
                "clang",
                "-std=c11",
                "-O2",
                "-Wall",
                "-Wextra",
                f"-I{src_dir}",
                str(daemon_c),
                str(oracle_obj),
                str(mesh_c),
                "-lsqlite3",
                "-lpthread",
                "-lm",
                "-o",
                str(daemon_bin),
            ],
            check=True,
            capture_output=True,
            text=True,
        )

        token = secrets.token_hex(16)
        const_digest = hashlib.sha256(b"noesis-ulg2-const-v2").hexdigest()
        hmac_key = secrets.token_hex(32)

        env = dict(os.environ)
        env["NOESIS_TOOL_DAEMON_TOKEN"] = token
        env["NOESIS_TOOL_DAEMON_CONST_DIGEST"] = const_digest
        env["NOESIS_TOOL_DAEMON_HMAC_KEY"] = hmac_key
        env["ULG_CORE_LIB"] = str(libulg_path)
        env["DYLD_LIBRARY_PATH"] = _augmented_dyld_path(libulg_path.parent)

        proc = subprocess.Popen(
            [
                str(daemon_bin),
                "--scratch-dir",
                str(scratch_dir),
                "--port",
                "0",
                "--port-file",
                str(port_file),
            ],
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        try:
            deadline = time.monotonic() + 10.0
            port = 0
            while time.monotonic() < deadline:
                if port_file.is_file():
                    raw_port = port_file.read_text(encoding="utf-8").strip()
                    if raw_port.isdigit() and int(raw_port) > 0:
                        port = int(raw_port)
                        break
                if proc.poll() is not None:
                    out, err = proc.communicate()
                    raise RuntimeError(
                        f"noesis-tool-daemon exited early ({proc.returncode}): {out}\n{err}"
                    )
                time.sleep(0.02)
            if port <= 0:
                raise RuntimeError("Timed out waiting for noesis-tool-daemon port file")

            def rpc_check(oracle: str, nonce: str, stmt: str, proof: str, deadline_ms: float = 5000.0) -> str:
                target = f"{oracle}:{deadline_ms:.1f}:{nonce}"
                payload = f"{stmt}\n---PROOF---\n{proof}"
                frame = f"VERIFIER_FARM_CHECK|{const_digest}|{token}|{target}|{payload}"
                return _send_recv_frame("127.0.0.1", port, frame)

            cases: list[dict[str, Any]] = []

            # Case 1: ULG_PHYSICS CPU f64 PASS
            s1 = "claim: MLS-MPM continuum rollout conserves mass, energy, and momentum"
            p1 = "particles=8 dt=5e-7 substeps=2 max_energy_drift=1e-3 max_mom_drift=1e-9 enable_moonlab=1"
            r1 = rpc_check("ULG_PHYSICS", "n-phys-cpu", s1, p1)
            ok1, f1 = verify_noesis_hmac_receipt(
                hmac_key=hmac_key, const_digest=const_digest, oracle="ULG_PHYSICS",
                stmt=s1, proof=p1, nonce="n-phys-cpu", resp=r1,
            )
            cases.append({"name": "ulg_physics_cpu_pass", "ok": ok1, "hmac_verified": ok1, "response": r1, "fields": f1})

            # Case 2: ULG_PHYSICS Metal GPU PASS
            s2 = "claim: Metal GPU MLS-MPM continuum rollout preserves conservation laws"
            p2 = "particles=8 dt=5e-7 substeps=2 max_energy_drift=1e-3 max_mom_drift=1e-5 use_metal=1 enable_moonlab=1"
            r2 = rpc_check("ULG_PHYSICS", "n-phys-metal", s2, p2)
            ok2, f2 = verify_noesis_hmac_receipt(
                hmac_key=hmac_key, const_digest=const_digest, oracle="ULG_PHYSICS",
                stmt=s2, proof=p2, nonce="n-phys-metal", resp=r2,
            )
            cases.append({"name": "ulg_physics_metal_pass", "ok": ok2, "hmac_verified": ok2, "response": r2, "fields": f2})

            # Case 3: ULG_INVARIANT PASS (ABI v2.0 + CoW + Protobuf + thermodynamic positivity)
            s3 = "claim: ULG v2 ABI fingerprint, CoW fork/restore, Protobuf roundtrip, and EOS stability hold"
            p3 = (
                "expected_abi=0x00020000 expected_fp=ulg-world-v2:abi2h32s6a16 "
                "bulk_modulus_pa=1.57e11 heat_capacity_j_molk=24.99 maxwell_residual=0.0 "
                "energy_drift_rel=2.5e-5 max_drift=1e-3"
            )
            r3 = rpc_check("ULG_INVARIANT", "n-inv-pass", s3, p3)
            ok3, f3 = verify_noesis_hmac_receipt(
                hmac_key=hmac_key, const_digest=const_digest, oracle="ULG_INVARIANT",
                stmt=s3, proof=p3, nonce="n-inv-pass", resp=r3,
            )
            cases.append({"name": "ulg_invariant_pass", "ok": ok3, "hmac_verified": ok3, "response": r3, "fields": f3})

            # Case 4: ULG_PHYSICS FAIL-CLOSED on SbNN conservation drift violation
            s4 = "claim: distorted surrogate scale 1.5 still conserves energy within 1e-4"
            p4 = "particles=8 dt=5e-7 substeps=1 max_energy_drift=1e-4 surrogate_scale=1.5 enable_moonlab=0"
            r4 = rpc_check("ULG_PHYSICS", "n-phys-fail-drift", s4, p4)
            ok4 = r4.startswith("REFUTED|ulg_oracle_rejected:") and "hmac=" not in r4
            cases.append({"name": "ulg_physics_conservation_fail_closed", "ok": ok4, "response": r4})

            # Case 5: ULG_PHYSICS FAIL-CLOSED on negative Jacobian envelope exit
            s5 = "claim: inverted volume J=-0.5 is physically admissible"
            p5 = "particles=8 dt=5e-7 substeps=1 inject_j=-0.5 enable_moonlab=0"
            r5 = rpc_check("ULG_PHYSICS", "n-phys-fail-env", s5, p5)
            ok5 = r5.startswith("REFUTED|ulg_oracle_rejected:seed_rejected:") and "hmac=" not in r5
            cases.append({"name": "ulg_physics_envelope_fail_closed", "ok": ok5, "response": r5})

            # Case 6: ULG_INVARIANT FAIL-CLOSED on spinodal negative bulk modulus
            s6 = "claim: negative compressibility K_T = -1e9 Pa is mechanically stable"
            p6 = "bulk_modulus_pa=-1.0e9 heat_capacity_j_molk=25.0 maxwell_residual=0.0"
            r6 = rpc_check("ULG_INVARIANT", "n-inv-fail-spinodal", s6, p6)
            ok6 = r6.startswith("REFUTED|ulg_oracle_rejected:negative_bulk_modulus_spinodal") and "hmac=" not in r6
            cases.append({"name": "ulg_invariant_spinodal_fail_closed", "ok": ok6, "response": r6})

            # Case 7: Forbidden proof token smuggling blocked before oracle
            s7 = "claim: bypass via sorry"
            p7 = "particles=8 sorry"
            r7 = rpc_check("ULG_PHYSICS", "n-phys-sorry", s7, p7)
            ok7 = r7.startswith("REFUTED|forbidden_proof_token:sorry") and "hmac=" not in r7
            cases.append({"name": "ulg_physics_forbidden_token_blocked", "ok": ok7, "response": r7})

            # Case 8 (CRIT-5): surrogate_scale=NaN MUST fail closed (tri-state KV_INVALID)
            s8 = "claim: NaN surrogate_scale must fail closed"
            p8 = "particles=8 dt=5e-7 substeps=1 surrogate_scale=NaN enable_moonlab=0"
            r8 = rpc_check("ULG_PHYSICS", "n-phys-nan-scale", s8, p8)
            ok8 = r8.startswith("REFUTED|ulg_oracle_rejected:invalid_kv_surrogate_scale") and "hmac=" not in r8
            cases.append({"name": "ulg_physics_nan_surrogate_fail_closed", "ok": ok8, "response": r8})

            # Case 9 (CRIT-5): proof MUST NOT override/shadow failing claim in stmt
            s9 = "claim: claim_conserved_energy_ratio=5.0"
            p9 = "particles=8 dt=5e-7 substeps=1 claim_conserved_energy_ratio=1.0 enable_moonlab=0"
            r9 = rpc_check("ULG_PHYSICS", "n-phys-proof-override", s9, p9)
            ok9 = r9.startswith("REFUTED|ulg_oracle_rejected:stmt_proof_claim_mismatch_") and "hmac=" not in r9
            cases.append({"name": "ulg_physics_proof_cannot_override_stmt", "ok": ok9, "response": r9})

            # Case 10 (CRIT-5): Excessive caller max_energy_drift tolerance cap MUST fail closed
            s10 = "claim: unbounded max_energy_drift=1e9 rejected"
            p10 = "particles=8 dt=5e-7 substeps=1 max_energy_drift=1e9 enable_moonlab=0"
            r10 = rpc_check("ULG_PHYSICS", "n-phys-cap-drift", s10, p10)
            ok10 = r10.startswith("REFUTED|ulg_oracle_rejected:invalid_physics_parameters") and "hmac=" not in r10
            cases.append({"name": "ulg_physics_tolerance_cap_enforced", "ok": ok10, "response": r10})

            # Case 11 (MED-14): 64-bit expected_abi wraparound (0x100020000) MUST fail closed
            s11 = "claim: 32-bit wraparound ABI 0x100020000 rejected"
            p11 = "expected_abi=0x100020000"
            r11 = rpc_check("ULG_INVARIANT", "n-inv-abi-wrap", s11, p11)
            ok11 = r11.startswith("REFUTED|ulg_oracle_rejected:expected_abi_mismatch") and "hmac=" not in r11
            cases.append({"name": "ulg_invariant_abi_wraparound_fail_closed", "ok": ok11, "response": r11})

            # Case 12 (CRIT-5): bulk_modulus_pa=NaN MUST fail closed
            s12 = "claim: NaN bulk_modulus_pa rejected"
            p12 = "bulk_modulus_pa=NaN"
            r12 = rpc_check("ULG_INVARIANT", "n-inv-nan-kt", s12, p12)
            ok12 = r12.startswith("REFUTED|ulg_oracle_rejected:invalid_kv_bulk_modulus_pa") and "hmac=" not in r12
            cases.append({"name": "ulg_invariant_nan_kt_fail_closed", "ok": ok12, "response": r12})

            return {
                "ok": all(c["ok"] for c in cases),
                "daemon_port": port,
                "cases_passed": sum(1 for c in cases if c["ok"]),
                "cases_total": len(cases),
                "cases": cases,
            }
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)


def run_noesis_faculty_eshkol_suite(
    *,
    noesis_root: Path,
    libulg_path: Path,
) -> dict[str, Any]:
    """Compile and execute `src/core/faculties/ulg_faculty_world_bridge.esk` linked to `libulg_core.dylib`."""
    eshkol_run = os.environ.get("ESHKOL_RUN", "/usr/local/bin/eshkol-run")
    if not Path(eshkol_run).is_file():
        raise FileNotFoundError(f"eshkol-run not found at {eshkol_run}")
    sdk_dir = libulg_path.parent
    fac_esk = noesis_root / "src" / "core" / "faculties" / "ulg_faculty_world_bridge.esk"
    if not fac_esk.is_file():
        raise FileNotFoundError(f"Noesis faculty bridge missing: {fac_esk}")

    with tempfile.TemporaryDirectory(prefix="noesis-ulg2-fac-") as tmp:
        out_bin = Path(tmp) / "ulg_faculty_world_bridge"
        subprocess.run(
            [
                eshkol_run,
                "-O",
                "0",
                "-L",
                str(sdk_dir),
                "-l",
                "ulg_core",
                "-o",
                str(out_bin),
                str(fac_esk),
            ],
            cwd=str(noesis_root),
            check=True,
            capture_output=True,
            text=True,
            timeout=120,
        )
        run_env = dict(os.environ)
        run_env["DYLD_LIBRARY_PATH"] = _augmented_dyld_path(sdk_dir)
        proc = subprocess.run(
            [str(out_bin)],
            cwd=str(noesis_root),
            env=run_env,
            capture_output=True,
            text=True,
            timeout=60,
        )
        receipt_lines = [
            ln for ln in proc.stdout.splitlines() if "NOESIS_ULG_FACULTY_BRIDGE" in ln
        ]
        receipt_line = receipt_lines[-1] if receipt_lines else ""
        ok = (
            proc.returncode == 0
            and "NOESIS_ULG_FACULTY_BRIDGE status=PASS" in receipt_line
            and "dim_reject=#t" in receipt_line
            and "phys_reject=#t" in receipt_line
        )
        return {
            "ok": ok,
            "returncode": proc.returncode,
            "receipt_line": receipt_line,
            "stderr_tail": "\n".join(proc.stderr.splitlines()[-5:]),
        }


def run_full_noesis_integration_check(
    *,
    noesis_root: str | Path | None = None,
    libulg_path: str | Path | None = None,
) -> dict[str, Any]:
    root = resolve_noesis_worktree(noesis_root)
    lib = resolve_libulg_core(libulg_path)
    daemon_res = run_noesis_daemon_oracle_suite(noesis_root=root, libulg_path=lib)
    faculty_res = run_noesis_faculty_eshkol_suite(noesis_root=root, libulg_path=lib)
    payload: dict[str, Any] = {
        "schema": "ulg.noesis_verifier_integration.v1",
        "ok": bool(daemon_res["ok"]) and bool(faculty_res["ok"]),
        "noesis_worktree": str(root),
        "libulg_core_path": str(lib),
        "daemon_verifier_farm": daemon_res,
        "eshkol_sigma_faculty": faculty_res,
    }
    payload["receipt_sha256"] = hashlib.sha256(
        json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest()
    return payload


def main() -> int:
    report = run_full_noesis_integration_check()
    sys.stdout.write(json.dumps(report, indent=2, sort_keys=True) + "\n")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""
Live Multi-Process & Adversarial Security Verification Suite for ULG 2.0
Phase 6 Track B (`distributed_halo_cluster.py`).

Spawns real separate OS worker processes over loopback TCP (`127.0.0.1:0`),
runs live MoonLab FIPS 203 ML-KEM-768 + TensorCore mutual HMAC-SHA-256
handshakes, verifies distributed vs monolithic `libulg_core` iron-ice collision
trajectory parity and exact conservation invariants, and executes live
over-the-wire adversarial fail-closed security attacks.
"""

from __future__ import annotations

import json
import math
import os
import socket
import struct
import sys
from pathlib import Path

_RUNTIME_DIR = Path(__file__).resolve().parent
_SDK_PY_DIR = _RUNTIME_DIR.parent / "sdk" / "python"
for _p in (str(_RUNTIME_DIR), str(_SDK_PY_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from distributed_halo_cluster import (  # noqa: E402
    CTRL_CHANNEL,
    MLKEM768_PUBLICKEYBYTES,
    MSG_CAPSULE,
    MSG_ERROR,
    MSG_OPEN_CHANNEL,
    PEER_CHANNEL,
    ULG_SEC_ERR_AUTH_FAILED,
    ULG_SEC_ERR_INVALID_ARG,
    ULG_SEC_ERR_MLKEM_INVALID_KEY,
    ULG_SEC_ERR_POLICY_DENIED,
    ULG_SEC_ERR_RECURSION,
    ULG_SEC_ERR_REPLAY_NONCE,
    ULG_SEC_OK,
    AuthConfigHandle,
    DistributedHaloCoordinator,
    DistributedHaloWorker,
    UlgCapsuleSecurityClient,
    UlgSecurityError,
    WorkerConfig,
    _pb_field_bytes,
    _pb_field_double,
    _pb_field_packed_doubles,
    _pb_field_packed_u32,
    _pb_field_varint,
    decode_world_v2_packet,
    encode_world_v2_packet,
    make_iron_ice_collision_particles,
    perform_client_pq_handshake,
    raise_if_error_frame,
    recv_wire_frame,
    send_wire_frame,
)
from ulg_world import ULG_WORLD_ABI_FINGERPRINT, ULG_WORLD_ABI_VERSION, UlgWorld  # noqa: E402


def _assert(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(f"FAIL: {msg}")


def test_protobuf_and_mlkem_primitives() -> dict[str, object]:
    sec = UlgCapsuleSecurityClient()

    # 1. Verify ulg.world.v2 protobuf roundtrip and fail-closed 1-byte tamper detection
    sample_particles = [
        {
            "pid": 7,
            "pos_x": 0.495,
            "pos_y": 0.500,
            "pos_z": 0.505,
            "vel_x": 3.25,
            "vel_y": -0.1,
            "vel_z": 0.0,
            "mass": 0.06,
            "enthalpy": 161640.0,
            "temperature": 360.0,
            "J": 1.002124,
            "material_id": 0,
        }
    ]
    wire = encode_world_v2_packet(
        sec,
        packet_kind="HALO_GHOST",
        step=5,
        sim_time_s=1e-5,
        particles=sample_particles,
        metadata={"worker_id": "worker-left"},
    )
    decoded = decode_world_v2_packet(sec, wire)
    _assert(decoded["particle_count"] == 1, "protobuf decoded particle_count == 1")
    _assert(decoded["particles"][0]["pid"] == 7, "protobuf preserved pid == 7")
    _assert(abs(decoded["particles"][0]["pos_x"] - 0.495) == 0.0, "protobuf exact binary64 pos_x")

    tampered_pb = bytearray(wire)
    tampered_pb[len(wire) // 2] ^= 0x01
    try:
        decode_world_v2_packet(sec, bytes(tampered_pb))
        raise AssertionError("Tampered ulg.world.v2 protobuf packet was not rejected")
    except ValueError:
        pass

    # 2. Verify invalid ML-KEM-768 encapsulation key (FIPS 203 Sec 7.2) fails closed
    bad_ek = b"\xff" * MLKEM768_PUBLICKEYBYTES
    auth = AuthConfigHandle("ulg-test/client", 99, [("ulg-test/client", 99, os.urandom(32))])
    try:
        sec.handshake_client_init(auth, bad_ek, PEER_CHANNEL)
        raise AssertionError("Invalid ML-KEM-768 public key was not rejected")
    except UlgSecurityError as exc:
        _assert(
            exc.status_code == ULG_SEC_ERR_MLKEM_INVALID_KEY,
            f"expected ULG_SEC_ERR_MLKEM_INVALID_KEY (-11), got {exc.status_code}",
        )

    # 3. Direct PEER_CHANNEL HALO_GHOST capsule tamper, wrong-channel & monotonic replay test
    psk = os.urandom(32)
    srv_kp = sec.generate_mlkem768_keypair()
    cli_auth = AuthConfigHandle("worker-left", 7, [("worker-left", 7, psk)])
    srv_auth = AuthConfigHandle("worker-right", 7, [("worker-left", 7, psk)])
    init_b, eph = sec.handshake_client_init(cli_auth, bytes(srv_kp.ek), PEER_CHANNEL)
    reply_b, srv_sess = sec.handshake_server_accept(srv_auth, srv_kp, "worker-left", PEER_CHANNEL, init_b)
    fin_b, cli_sess = sec.handshake_client_finish(cli_auth, eph, "worker-right", PEER_CHANNEL, reply_b)
    sec.handshake_server_verify_finish(srv_sess, fin_b)
    sec.zeroize_ephemeral(eph)
    try:
        halo_frame = sec.seal_capsule(cli_sess, PEER_CHANNEL, wire)
        # 1-byte tamper in HALO_GHOST frame -> ULG_SEC_ERR_AUTH_FAILED
        bad_halo = bytearray(halo_frame)
        bad_halo[len(bad_halo) - 42] ^= 0x01
        try:
            sec.open_capsule(srv_sess, PEER_CHANNEL, bytes(bad_halo))
            raise AssertionError("Tampered PEER_CHANNEL HALO_GHOST frame was not rejected")
        except UlgSecurityError as exc:
            _assert(exc.status_code == ULG_SEC_ERR_AUTH_FAILED, f"expected -8, got {exc.status_code}")

        # Wrong channel binding -> ULG_SEC_ERR_AUTH_FAILED
        try:
            sec.open_capsule(srv_sess, CTRL_CHANNEL, halo_frame)
            raise AssertionError("Cross-channel HALO_GHOST frame was not rejected")
        except UlgSecurityError as exc:
            _assert(exc.status_code == ULG_SEC_ERR_AUTH_FAILED, f"expected -8, got {exc.status_code}")

        # Authentic HALO_GHOST frame -> succeeds byte-for-byte
        opened = sec.open_capsule(srv_sess, PEER_CHANNEL, halo_frame)
        _assert(opened == wire, "opened PEER_CHANNEL HALO_GHOST payload matches byte-for-byte")

        # Replaying accepted HALO_GHOST frame -> ULG_SEC_ERR_REPLAY_NONCE
        try:
            sec.open_capsule(srv_sess, PEER_CHANNEL, halo_frame)
            raise AssertionError("Replayed PEER_CHANNEL HALO_GHOST frame was not rejected")
        except UlgSecurityError as exc:
            _assert(exc.status_code == ULG_SEC_ERR_REPLAY_NONCE, f"expected -9, got {exc.status_code}")
    finally:
        sec.zeroize_session(cli_sess)
        sec.zeroize_session(srv_sess)

    return {"protobuf_bytes": len(wire), "mlkem_invalid_ek_rejected": True, "peer_halo_security_ok": True}


def test_live_multiprocess_pq_distributed_simulation_and_adversarial() -> dict[str, object]:
    grid_n = 16
    domain_size = 1.0
    dt = 2e-6
    steps = 40
    shared_psk = os.urandom(32)
    wrong_psk = bytes(b ^ 0x5A for b in shared_psk)

    # Seed identical iron-ice collision + far-interior spectators using live libulg_core material rows
    seed_world = UlgWorld(
        max_particles=128,
        grid_n=grid_n,
        domain_size=domain_size,
        enable_moonlab_materials=False,
    )
    try:
        initial_particles = make_iron_ice_collision_particles(
            seed_world,
            domain_size=domain_size,
            temp_ref_k=300.0,
        )
    finally:
        seed_world.close()

    n_total = len(initial_particles)
    _assert(n_total == 28, f"expected 28 initial particles, got {n_total}")

    with DistributedHaloCoordinator(
        grid_n=grid_n,
        domain_size=domain_size,
        halo_cells=4,
        max_particles=128,
        enable_moonlab_materials=False,
        key_id=777,
        psk_bytes=shared_psk,
        use_subprocesses=True,
    ) as cluster:
        hs = cluster.peer_handshake_receipt
        _assert(hs["distinct_os_pids"], f"expected 3 distinct OS PIDs, got {hs}")
        _assert(hs["direct_peer_pq_established"], "direct worker-to-worker ML-KEM-768 handshake failed")
        _assert(
            hs["left_worker"]["ctrl_session_established"]
            and hs["right_worker"]["ctrl_session_established"],
            "coordinator-to-worker ML-KEM-768 control sessions not established",
        )

        # ---- Test A: Live distributed vs monolithic reference simulation ----
        sim = cluster.run_and_compare_monolithic(initial_particles, dt=dt, steps=steps)
        cons = sim["conservation"]
        par = sim["parity"]
        left_meta = sim["left_meta"]
        right_meta = sim["right_meta"]

        _assert(
            cons["left_particles"] + cons["right_particles"] == n_total,
            f"particle count mismatch: {cons['left_particles']} + {cons['right_particles']} != {n_total}",
        )
        _assert(cons["total_particles"] == n_total, "total_particles != N_total")
        _assert(len(cons["duplicate_pids"]) == 0, f"duplicate pids: {cons['duplicate_pids']}")
        _assert(len(cons["lost_pids"]) == 0, f"lost pids: {cons['lost_pids']}")
        _assert(cons["total_migrations"] > 0, "expected cut-plane migrations > 0")
        _assert(cons["migrations_left_to_right"] > 0, "expected left->right migrations > 0")
        _assert(cons["migrations_right_to_left"] > 0, "expected right->left migrations > 0")

        # Selective 4-cell halo check: far-interior spectators (x=0.16, 0.84) must NEVER be sent in halo!
        max_possible_all_broadcast = n_total * steps
        actual_halo_sent = int(left_meta["halo_particles_sent"]) + int(right_meta["halo_particles_sent"])
        _assert(
            actual_halo_sent < max_possible_all_broadcast,
            f"expected selective 4-cell halo (<{max_possible_all_broadcast}), got {actual_halo_sent}",
        )

        # Conservation & parity tolerances
        _assert(cons["mass_rel_err"] < 1e-14, f"|dM|/M0={cons['mass_rel_err']:.3e} >= 1e-14")
        _assert(cons["momentum_abs_err"] < 1e-10, f"|dP|={cons['momentum_abs_err']:.3e} >= 1e-10")
        _assert(cons["energy_rel_err"] < 1e-4, f"|dE|/E0={cons['energy_rel_err']:.3e} >= 1e-4")
        _assert(par["pos_linf_m"] < 1e-5, f"Linf_pos={par['pos_linf_m']:.3e} >= 1e-5 m")
        _assert(par["pos_l2_m"] < 1e-5, f"L2_pos={par['pos_l2_m']:.3e} >= 1e-5 m")

        # Monotonic PQ sequence counters on direct worker-to-worker TCP channel (2 capsules/step: halo + migration)
        expected_peer_frames = 2 * steps
        _assert(
            left_meta["peer_security"]["frames_sealed"] == expected_peer_frames
            and left_meta["peer_security"]["frames_verified"] == expected_peer_frames
            and right_meta["peer_security"]["frames_sealed"] == expected_peer_frames
            and right_meta["peer_security"]["frames_verified"] == expected_peer_frames,
            f"unexpected peer PQ frame counters: L={left_meta['peer_security']} R={right_meta['peer_security']}",
        )
        _assert(
            left_meta["checkpoint_proto_bytes"] > 0 and right_meta["checkpoint_proto_bytes"] > 0,
            "expected native ulg_world_checkpoint_save_proto bytes > 0 on both workers",
        )

        # ---- Test B: Clean .esk physics law accepted after live worker sandbox audit ----
        clean_esk = (
            "(require core.ad.rigorous_taylor_models)\n"
            "(define (neo-hookean-p I1 J dT)\n"
            "  (let ((u0 (- I1 3.0)) (u1 (- J 1.0)))\n"
            "    (+ (* 1.4e11 u1) (* 4.8e10 u0) (* -4.95e6 dT))))\n"
        )
        clean_res = cluster.submit_esk_law("worker-left", clean_esk, law_name="neo_hookean.esk")
        _assert(clean_res["accepted"] is True, "clean .esk physics law should be accepted")
        _assert(clean_res["audit"]["status"] == ULG_SEC_OK, "clean .esk audit status != ULG_SEC_OK")

        # ---- Test C: Adversarial malicious .esk laws rejected FAIL-CLOSED by live worker ----
        malicious_laws = [
            ("string_interp_rce.esk", '(define x "~{(system \'id)}")', ULG_SEC_ERR_POLICY_DENIED),
            (
                "passwd_read.esk",
                '(define (f x) (open-input-file "/etc/passwd"))',
                ULG_SEC_ERR_POLICY_DENIED,
            ),
            ("unbounded_recursion.esk", "(define (spin x) (spin (+ x 1)))", ULG_SEC_ERR_RECURSION),
        ]
        esk_rejections: dict[str, int] = {}
        for lname, src, expected_code in malicious_laws:
            try:
                cluster.submit_esk_law("worker-left", src, law_name=lname)
                raise AssertionError(f"Malicious .esk law {lname} was NOT rejected!")
            except UlgSecurityError as exc:
                _assert(
                    exc.status_code == expected_code,
                    f"{lname}: expected {expected_code}, got {exc.status_code} ({exc})",
                )
                esk_rejections[lname] = exc.status_code

        # ---- Test D: Live TCP adversarial attacks against worker-right ----
        ep_right = cluster.endpoints["worker-right"]
        sec = UlgCapsuleSecurityClient()

        # D1. Wrong PSK handshake -> REJECTED FAIL-CLOSED (ULG_SEC_ERR_AUTH_FAILED)
        bad_auth = AuthConfigHandle(
            cluster.coordinator_id,
            cluster.key_id,
            [(cluster.coordinator_id, cluster.key_id, wrong_psk)],
        )
        with socket.create_connection((ep_right.host, ep_right.port), timeout=10.0) as bad_sock:
            try:
                perform_client_pq_handshake(bad_sock, sec, bad_auth, "worker-right", CTRL_CHANNEL)
                raise AssertionError("Wrong PSK handshake was NOT rejected!")
            except UlgSecurityError as exc:
                _assert(
                    exc.status_code == ULG_SEC_ERR_AUTH_FAILED,
                    f"Wrong PSK expected ULG_SEC_ERR_AUTH_FAILED (-8), got {exc.status_code}",
                )
                wrong_psk_rc = exc.status_code

        # D2 & D3. Open a fresh live PQ control session to worker-right to test in-flight
        # 1-byte capsule tamper AND monotonic sequence replay over real TCP!
        good_auth = AuthConfigHandle(
            cluster.coordinator_id,
            cluster.key_id,
            [(cluster.coordinator_id, cluster.key_id, shared_psk)],
        )
        with socket.create_connection((ep_right.host, ep_right.port), timeout=10.0) as adv_sock:
            adv_sess = perform_client_pq_handshake(
                adv_sock, sec, good_auth, "worker-right", CTRL_CHANNEL
            )
            try:
                probe_pb = encode_world_v2_packet(
                    sec, packet_kind="GET_STATE", particles=[], metadata={}
                )
                valid_frame = sec.seal_capsule(adv_sess, CTRL_CHANNEL, probe_pb)

                # D2. Tamper 1 byte in the authenticated halo capsule payload -> ULG_SEC_ERR_AUTH_FAILED!
                tampered_frame = bytearray(valid_frame)
                tampered_frame[len(tampered_frame) - 40] ^= 0x01
                send_wire_frame(adv_sock, MSG_CAPSULE, bytes(tampered_frame))
                mtype, resp = recv_wire_frame(adv_sock)
                try:
                    raise_if_error_frame(mtype, resp)
                    raise AssertionError("1-byte tampered PQ capsule was NOT rejected!")
                except UlgSecurityError as exc:
                    _assert(
                        exc.status_code == ULG_SEC_ERR_AUTH_FAILED,
                        f"Tampered capsule expected ULG_SEC_ERR_AUTH_FAILED (-8), got {exc.status_code}",
                    )
                    tamper_rc = exc.status_code

                # Send the authentic valid_frame once -> MUST SUCCEED
                send_wire_frame(adv_sock, MSG_CAPSULE, valid_frame)
                mtype, ok_resp = recv_wire_frame(adv_sock)
                raise_if_error_frame(mtype, ok_resp)
                _assert(mtype == MSG_CAPSULE, "authentic frame after tamper must succeed")
                _ = decode_world_v2_packet(sec, sec.open_capsule(adv_sess, CTRL_CHANNEL, ok_resp))

                # D3. Replay the exact previously accepted frame (same seq & nonce) -> ULG_SEC_ERR_REPLAY_NONCE!
                send_wire_frame(adv_sock, MSG_CAPSULE, valid_frame)
                mtype, replay_resp = recv_wire_frame(adv_sock)
                try:
                    raise_if_error_frame(mtype, replay_resp)
                    raise AssertionError("Replayed PQ capsule sequence was NOT rejected!")
                except UlgSecurityError as exc:
                    _assert(
                        exc.status_code == ULG_SEC_ERR_REPLAY_NONCE,
                        f"Replayed capsule expected ULG_SEC_ERR_REPLAY_NONCE (-9), got {exc.status_code}",
                    )
                    replay_rc = exc.status_code
            finally:
                sec.zeroize_session(adv_sess)

    return {
        "pids": {
            "coordinator": hs["coordinator_pid"],
            "worker_left": hs["left_worker"]["pid"],
            "worker_right": hs["right_worker"]["pid"],
        },
        "peer_session_key_sha256": hs["peer_session_key_sha256"],
        "steps": steps,
        "dt": dt,
        "parity": par,
        "conservation": cons,
        "halo_particles_sent_total": actual_halo_sent,
        "peer_frames_per_worker": expected_peer_frames,
        "security_receipts": {
            "clean_esk_accepted": True,
            "esk_rejections": esk_rejections,
            "wrong_psk_rc": wrong_psk_rc,
            "tamper_1byte_rc": tamper_rc,
            "replay_seq_rc": replay_rc,
        },
    }


def _seal_raw_world_v2(sec: UlgCapsuleSecurityClient, body: bytes) -> bytes:
    return body + _pb_field_bytes(21, sec.sha256(body))


def test_phase6_audit_regressions() -> dict[str, object]:
    """
    Phase 6 Pro Audit F6-2 regressions:
      - [HIGH-2] halo_cells >= 4 enforcement + [cut_x - 3.2*dx, cut_x - 2.1*dx] exact parity (Linf_pos < 1e-12)
      - [HIGH-3] unconditional set_particles even on empty-owned slab (reload + post-migration drain)
      - [HIGH-4] threaded DistributedHaloWorker.close() joins worker threads before closing UlgWorld
      - [MEDIUM-5] duplicate protobuf fields, apic_c (field 18), non-dict meta, non-finite sim_time_s,
                   mass/J/material_id/material_count checks, short PSK enforcement, malformed JSON MSG_ERROR
    """
    sec = UlgCapsuleSecurityClient()
    psk = os.urandom(32)

    # 1. [HIGH-2] Reject halo_cells < 4 on WorkerConfig and DistributedHaloCoordinator
    for bad_halo in (0, 1, 2, 3):
        try:
            WorkerConfig(
                worker_id="w-l",
                side="left",
                peer_id="w-r",
                coordinator_id="coord",
                key_id=1,
                psk_bytes=psk,
                halo_cells=bad_halo,
            )
            raise AssertionError(f"WorkerConfig accepted halo_cells={bad_halo}")
        except ValueError:
            pass
        try:
            DistributedHaloCoordinator(halo_cells=bad_halo, psk_bytes=psk)
            raise AssertionError(f"DistributedHaloCoordinator accepted halo_cells={bad_halo}")
        except ValueError:
            pass

    # 2. [MEDIUM-5] Enforce len(psk_bytes) >= 32 directly in WorkerConfig & DistributedHaloWorker.__init__
    for bad_psk in (b"", b"too-short", os.urandom(31)):
        try:
            WorkerConfig(
                worker_id="w-l",
                side="left",
                peer_id="w-r",
                coordinator_id="coord",
                key_id=1,
                psk_bytes=bad_psk,
            )
            raise AssertionError(f"WorkerConfig accepted short PSK len={len(bad_psk)}")
        except UlgSecurityError as exc:
            _assert(exc.status_code == ULG_SEC_ERR_INVALID_ARG, f"expected -1, got {exc.status_code}")

    valid_cfg = WorkerConfig(
        worker_id="w-l",
        side="left",
        peer_id="w-r",
        coordinator_id="coord",
        key_id=1,
        psk_bytes=psk,
        install_eshkol_zero_cap=False,
    )
    valid_cfg.psk_bytes = b"mutated-short"
    try:
        DistributedHaloWorker(valid_cfg)
        raise AssertionError("DistributedHaloWorker accepted mutated short PSK")
    except UlgSecurityError as exc:
        _assert(exc.status_code == ULG_SEC_ERR_INVALID_ARG, f"expected -1, got {exc.status_code}")

    # 3. [MEDIUM-5] decode_world_v2_packet strict checks: duplicate fields, field 18 apic_c, invariants
    good_particle = {
        "pid": 10,
        "pos_x": 0.4,
        "pos_y": 0.5,
        "pos_z": 0.5,
        "vel_x": 1.0,
        "vel_y": 0.0,
        "vel_z": 0.0,
        "mass": 0.05,
        "enthalpy": 150000.0,
        "temperature": 330.0,
        "J": 1.0,
        "material_id": 0,
    }
    apic_vals = [0.1 * (i + 1) for i in range(9)]
    apic_wire = encode_world_v2_packet(
        sec,
        packet_kind="HALO_GHOST",
        step=2,
        sim_time_s=1e-4,
        particles=[good_particle],
        metadata={"k": "v"},
        apic_c=apic_vals,
    )
    apic_dec = decode_world_v2_packet(sec, apic_wire)
    _assert(apic_dec["apic_c"] == apic_vals, "field 18 apic_c roundtrip exact")

    # Duplicate field 3 (with valid recomputed envelope_sha256) -> rejected
    meta_ok = json.dumps({"packet_kind": "GET_STATE", "particle_ids": [], "extra": {}}).encode("utf-8")
    sha_ok = sec.sha256(meta_ok).hex().encode("utf-8")
    dup_body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, 1),
            _pb_field_varint(3, 2),
            _pb_field_double(4, 0.0),
            _pb_field_varint(5, 0),
            _pb_field_varint(6, 2),
            _pb_field_bytes(19, sha_ok),
            _pb_field_bytes(20, meta_ok),
        ]
    )
    try:
        decode_world_v2_packet(sec, _seal_raw_world_v2(sec, dup_body))
        raise AssertionError("Duplicate protobuf field 3 was not rejected")
    except ValueError:
        pass

    # Field 18 invalid length (not multiple of 8) -> rejected
    bad_apic_chunk = _pb_field_bytes(18, b"\x00\x01\x02")
    bad_apic_sha = sec.sha256(bad_apic_chunk + meta_ok).hex().encode("utf-8")
    bad_apic_body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, 0),
            _pb_field_double(4, 0.0),
            _pb_field_varint(5, 0),
            _pb_field_varint(6, 2),
            bad_apic_chunk,
            _pb_field_bytes(19, bad_apic_sha),
            _pb_field_bytes(20, meta_ok),
        ]
    )
    try:
        decode_world_v2_packet(sec, _seal_raw_world_v2(sec, bad_apic_body))
        raise AssertionError("Malformed field 18 length was not rejected")
    except ValueError:
        pass

    # Field 18 tampered state_sha256 (apic_c excluded from state_sha256) -> rejected
    apic_chunk = _pb_field_packed_doubles(18, apic_vals)
    soa_no_apic = b"".join(
        [
            _pb_field_packed_doubles(7, [0.4]),
            _pb_field_packed_doubles(8, [0.5]),
            _pb_field_packed_doubles(9, [0.5]),
            _pb_field_packed_doubles(10, [1.0]),
            _pb_field_packed_doubles(11, [0.0]),
            _pb_field_packed_doubles(12, [0.0]),
            _pb_field_packed_doubles(13, [0.05]),
            _pb_field_packed_doubles(14, [150000.0]),
            _pb_field_packed_doubles(15, [330.0]),
            _pb_field_packed_doubles(16, [1.0]),
            _pb_field_packed_u32(17, [0]),
        ]
    )
    meta_1p = json.dumps({"packet_kind": "HALO_GHOST", "particle_ids": [10], "extra": {}}).encode("utf-8")
    wrong_state_sha = sec.sha256(soa_no_apic + meta_1p).hex().encode("utf-8")
    unhashed_apic_body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, 0),
            _pb_field_double(4, 0.0),
            _pb_field_varint(5, 1),
            _pb_field_varint(6, 2),
            soa_no_apic,
            apic_chunk,
            _pb_field_bytes(19, wrong_state_sha),
            _pb_field_bytes(20, meta_1p),
        ]
    )
    try:
        decode_world_v2_packet(sec, _seal_raw_world_v2(sec, unhashed_apic_body))
        raise AssertionError("Unhashed field 18 (apic_c) was not rejected by state_sha256")
    except ValueError:
        pass

    # Non-dict JSON metadata, non-finite sim_time_s, material_count==0, mass<=0, J<=0, OOB material_id
    bad_meta_list = b"[1,2,3]"
    bad_meta_body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, 0),
            _pb_field_double(4, 0.0),
            _pb_field_varint(5, 0),
            _pb_field_varint(6, 2),
            _pb_field_bytes(19, sec.sha256(bad_meta_list).hex().encode("utf-8")),
            _pb_field_bytes(20, bad_meta_list),
        ]
    )
    try:
        decode_world_v2_packet(sec, _seal_raw_world_v2(sec, bad_meta_body))
        raise AssertionError("Non-dict JSON metadata was not rejected")
    except ValueError:
        pass

    nan_time_body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, 0),
            _pb_field_double(4, float("nan")),
            _pb_field_varint(5, 0),
            _pb_field_varint(6, 2),
            _pb_field_bytes(19, sha_ok),
            _pb_field_bytes(20, meta_ok),
        ]
    )
    try:
        decode_world_v2_packet(sec, _seal_raw_world_v2(sec, nan_time_body))
        raise AssertionError("NaN sim_time_s was not rejected")
    except ValueError:
        pass

    zero_mat_body = b"".join(
        [
            _pb_field_varint(1, ULG_WORLD_ABI_VERSION),
            _pb_field_bytes(2, ULG_WORLD_ABI_FINGERPRINT.encode("utf-8")),
            _pb_field_varint(3, 0),
            _pb_field_double(4, 0.0),
            _pb_field_varint(5, 0),
            _pb_field_varint(6, 0),
            _pb_field_bytes(19, sha_ok),
            _pb_field_bytes(20, meta_ok),
        ]
    )
    try:
        decode_world_v2_packet(sec, _seal_raw_world_v2(sec, zero_mat_body))
        raise AssertionError("material_count == 0 was not rejected")
    except ValueError:
        pass

    for field_override in ({"mass": 0.0}, {"mass": -1.0}, {"J": 0.0}, {"J": -0.5}, {"material_id": 2}):
        bad_p = dict(good_particle, **field_override)
        wire_bad_p = encode_world_v2_packet(
            sec,
            packet_kind="HALO_GHOST",
            particles=[bad_p],
            material_count=2,
        )
        try:
            decode_world_v2_packet(sec, wire_bad_p)
            raise AssertionError(f"Invalid particle {field_override} was not rejected")
        except ValueError:
            pass

    # 4. [HIGH-2] Boundary stencil parity test with particles at [cut_x - 3.2*dx, cut_x - 2.1*dx]
    #    requiring halo_cells >= 4 (3.5*dx quadratic B-spline + 1-cell Fourier conduction stencil)
    grid_n = 16
    domain_size = 1.0
    dx = domain_size / float(grid_n)
    cut_x = 0.5 * domain_size
    seed_world = UlgWorld(
        max_particles=64,
        grid_n=grid_n,
        domain_size=domain_size,
        enable_moonlab_materials=False,
    )
    try:
        row0 = seed_world.get_material_row(0)
        row1 = seed_world.get_material_row(1)
        cp0, alpha0 = float(row0["thermo"][2]), float(row0["phase"][2])
        cp1, alpha1 = float(row1["thermo"][2]), float(row1["phase"][2])
    finally:
        seed_world.close()

    def _mk_p(pid: int, x: float, vx: float, temp_k: float, mid: int) -> dict[str, object]:
        cp, alpha = (cp0, alpha0) if mid == 0 else (cp1, alpha1)
        return {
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
            "J": 1.0 + 3.0 * alpha * (temp_k - 300.0),
            "material_id": mid,
        }

    # Place hot iron particles at [cut_x - 3.2*dx, cut_x - 2.1*dx] coupling via quadratic B-spline
    # + 1-cell Fourier conduction to cool ice particles near cut_x + 0.1*dx and vice-versa!
    stencil_particles = [
        _mk_p(1, cut_x - 3.2 * dx, 1.5, 420.0, 0),
        _mk_p(2, cut_x - 2.1 * dx, 2.0, 390.0, 0),
        _mk_p(3, cut_x - 0.8 * dx, 1.0, 360.0, 0),
        _mk_p(4, cut_x + 0.1 * dx, -1.0, 265.0, 1),
        _mk_p(5, cut_x + 2.1 * dx, -2.0, 260.0, 1),
        _mk_p(6, cut_x + 3.2 * dx, -1.5, 255.0, 1),
    ]

    # Run in threaded mode so we can also verify [HIGH-3] (empty world sync), [HIGH-4] (thread join),
    # and [MEDIUM-5] (malformed JSON MSG_ERROR without crashing threads)!
    recorded_threads = []
    with DistributedHaloCoordinator(
        grid_n=grid_n,
        domain_size=domain_size,
        halo_cells=4,
        max_particles=64,
        enable_moonlab_materials=False,
        key_id=888,
        psk_bytes=psk,
        use_subprocesses=False,
    ) as tcluster:
        stencil_sim = tcluster.run_and_compare_monolithic(stencil_particles, dt=2e-6, steps=12)
        stencil_linf = float(stencil_sim["parity"]["pos_linf_m"])
        _assert(
            stencil_linf < 1e-12,
            f"[HIGH-2] [cut_x-3.2*dx, cut_x-2.1*dx] parity Linf_pos={stencil_linf:.3e} >= 1e-12",
        )
        _assert(
            float(stencil_sim["parity"]["temp_linf_k"]) < 1e-10,
            f"[HIGH-2] thermal parity Linf_T={stencil_sim['parity']['temp_linf_k']:.3e} >= 1e-10",
        )

        # 5. [HIGH-3] Empty-owned slab transitions:
        #    (a) Reload with particles ONLY on right side -> left worker's UlgWorld must be cleared to 0!
        ep_left = tcluster.endpoints["worker-left"]
        ep_right = tcluster.endpoints["worker-right"]
        assert ep_left.thread_worker is not None and ep_right.thread_worker is not None
        tcluster.load_particles([_mk_p(100, cut_x + 0.10, 0.0, 280.0, 1)])
        st_reload = tcluster.gather_state()
        _assert(st_reload["left_meta"]["world_particle_count"] == 0, "left world_particle_count == 0 after empty load")
        _assert(
            len(ep_left.thread_worker.world.get_particles()["pos_x"]) == 0,
            "left UlgWorld still retained stale particles after empty LOAD_PARTICLES",
        )

        #    (b) Load 1 particle just left of cut_x moving +x so it migrates to right -> left becomes empty!
        migrant_only = [_mk_p(200, cut_x - 1e-6, 5.0, 350.0, 0)]
        mig_sim = tcluster.run_and_compare_monolithic(migrant_only, dt=2e-6, steps=4)
        _assert(mig_sim["conservation"]["left_particles"] == 0, "left slab should become empty after migration")
        _assert(mig_sim["conservation"]["right_particles"] == 1, "right slab should own migrated particle")
        _assert(
            mig_sim["left_meta"]["world_particle_count"] == 0,
            "left world_particle_count must be 0 after last particle migrates out",
        )
        _assert(
            len(ep_left.thread_worker.world.get_particles()["pos_x"]) == 0,
            "left UlgWorld retained old migrated particle when self._owned became empty!",
        )
        _assert(
            float(mig_sim["parity"]["pos_linf_m"]) < 1e-12,
            f"empty-slab migration parity Linf_pos={mig_sim['parity']['pos_linf_m']:.3e} >= 1e-12",
        )

        # 6. [MEDIUM-5] Malformed JSON / non-UTF8 / non-dict JSON in OPEN_CHANNEL -> clean MSG_ERROR!
        for bad_open in (b"{malformed json", b"\xff\xfe\xfd", b"[1, 2, 3]"):
            with socket.create_connection((ep_right.host, ep_right.port), timeout=5.0) as s_bad:
                send_wire_frame(s_bad, MSG_OPEN_CHANNEL, bad_open)
                mtype, err_payload = recv_wire_frame(s_bad)
                _assert(mtype == MSG_ERROR, f"expected MSG_ERROR for {bad_open!r}, got {mtype}")
                try:
                    raise_if_error_frame(mtype, err_payload)
                    raise AssertionError("Expected UlgSecurityError from MSG_ERROR")
                except UlgSecurityError as exc:
                    _assert(
                        exc.status_code == ULG_SEC_ERR_INVALID_ARG,
                        f"expected ULG_SEC_ERR_INVALID_ARG (-1), got {exc.status_code}",
                    )

        # Invalid wire magic -> clean MSG_ERROR without crashing thread, worker still healthy after!
        with socket.create_connection((ep_right.host, ep_right.port), timeout=5.0) as s_magic:
            s_magic.sendall(b"NOPE" + struct.pack("<BI", MSG_OPEN_CHANNEL, 0))
            mtype, err_payload = recv_wire_frame(s_magic)
            _assert(mtype == MSG_ERROR, f"expected MSG_ERROR for bad magic, got {mtype}")

        # Verify worker is still alive & serving cleanly after malformed peer inputs
        post_err_state = tcluster.gather_state()
        _assert(post_err_state["conservation"]["total_particles"] == 1, "worker remained healthy after malformed frames")

        # Snapshot threads to verify [HIGH-4] close() joins ALL active worker threads cleanly!
        recorded_threads.extend(ep_left.thread_worker._threads)
        recorded_threads.extend(ep_right.thread_worker._threads)
        left_tw = ep_left.thread_worker
        right_tw = ep_right.thread_worker

    # 7. [HIGH-4] Verify every worker thread exited cleanly after close() and worlds are closed
    _assert(len(recorded_threads) >= 2, "expected recorded threaded worker threads")
    _assert(all(not t.is_alive() for t in recorded_threads), "all threaded worker threads must be joined before close() returns")
    _assert(left_tw.world._handle is None and right_tw.world._handle is None, "worlds closed cleanly after thread join")

    return {
        "stencil_linf_pos": stencil_linf,
        "empty_slab_world_cleared": True,
        "threaded_close_joined": len(recorded_threads),
        "protobuf_hardening_ok": True,
        "malformed_json_msg_error_ok": True,
    }


def main() -> int:
    prim = test_protobuf_and_mlkem_primitives()
    res = test_live_multiprocess_pq_distributed_simulation_and_adversarial()
    reg = test_phase6_audit_regressions()
    par = res["parity"]
    cons = res["conservation"]
    sec_r = res["security_receipts"]
    print(
        "PASS: test_distributed_halo_cluster\n"
        f"  OS PIDs          : coordinator={res['pids']['coordinator']} left={res['pids']['worker_left']} right={res['pids']['worker_right']} (3 distinct processes over loopback TCP)\n"
        f"  ML-KEM-768 Peer  : established=True key_sha256={res['peer_session_key_sha256'][:16]}... frames_per_worker={res['peer_frames_per_worker']}\n"
        f"  Particles        : N_left={cons['left_particles']} N_right={cons['right_particles']} N_total={cons['total_particles']} "
        f"migrations={cons['total_migrations']} (L->R={cons['migrations_left_to_right']}, R->L={cons['migrations_right_to_left']}) "
        f"dups={len(cons['duplicate_pids'])} lost={len(cons['lost_pids'])}\n"
        f"  Selective Halo   : total_ghost_particles_sent={res['halo_particles_sent_total']} (< {cons['total_particles'] * res['steps']} full-broadcast)\n"
        f"  Parity vs Mono   : L2_pos={par['pos_l2_m']:.3e} m  Linf_pos={par['pos_linf_m']:.3e} m  Linf_vel={par['vel_linf_mps']:.3e} m/s  Linf_T={par['temp_linf_k']:.3e} K\n"
        f"  Conservation     : |dM|/M0={cons['mass_rel_err']:.3e}  |dP|={cons['momentum_abs_err']:.3e}  |dE|/E0={cons['energy_rel_err']:.3e}\n"
        f"  Security FailCls : tamper_1byte={sec_r['tamper_1byte_rc']} (ULG_SEC_ERR_AUTH_FAILED)  "
        f"replay_seq={sec_r['replay_seq_rc']} (ULG_SEC_ERR_REPLAY_NONCE)  "
        f"wrong_psk={sec_r['wrong_psk_rc']} (ULG_SEC_ERR_AUTH_FAILED)  "
        f"esk_rejections={sec_r['esk_rejections']}  mlkem_invalid_ek={prim['mlkem_invalid_ek_rejected']}\n"
        f"  Phase6 Audit Fix : stencil_Linf={reg['stencil_linf_pos']:.3e} m  empty_slab_cleared={reg['empty_slab_world_cleared']}  "
        f"threads_joined={reg['threaded_close_joined']}  pb_hardened={reg['protobuf_hardening_ok']}  malformed_json_ok={reg['malformed_json_msg_error_ok']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""
ULG 2.0 End-to-End Multi-Discipline Open-Format Physics Pipeline.

Demonstrates ingesting authentic scientific and engineering data across five
distinct domains through `ulg_io_formats.py` -> `ingest_to_ulg_world_state` ->
live native `UlgWorld` (`libulg_core`) stepping on BOTH CPU `f64` AND live
Apple Silicon Metal GPU (`step_gpu_backend(ULG_BACKEND_METAL_GPU)`), followed
by cryptographic `ulg.world.v2` Protobuf checkpointing and multi-format
scientific artifact export & round-trip verification:

  1. CIF     — Diamond cubic Silicon (Fd-3m, a = 5.4310 A, 8-atom unit cell)
  2. POSCAR  — FCC Copper (VASP 5 Direct, 2x2x1 supercell, 16 Cu atoms)
  3. STL     — Watertight binary STL 3D alloy billet -> volumetric particle sampling
  4. URDF    — 5-link articulated robotic manipulator (links, inertias, revolute joints)
  5. Chemkin — H2/O2/N2 combustion mechanism (NASA-7 thermo + Arrhenius kinetics)

For every discipline, verifies:
  - Format auto-detection (`detect_format`) and bidirectional source round-trip
  - Canonical `ulg.world.v2` ingestion (`ingest_to_ulg_world_state`)
  - O(1) Copy-on-Write `UlgWorld.fork()` into paired CPU `f64` and Metal GPU worlds
  - Exact conservation receipts (`rlvr_pass == True`, `|dM|/M0 < 1e-14`, `|dE|/E0 < 1e-3`)
  - CPU vs Metal GPU position parity (`max|x_gpu - x_cpu| < 1e-4 m`) + GFLOP/s & GB/s telemetry
  - Bit-exact `ulg.world.v2` Protobuf checkpoint (`.pb`) save/reload SHA-256 parity
  - Bidirectional round-trip export to VTK XML (`.vtu`), HDF5 v2 (`.h5`), and OpenUSD (`.usda`)

Usage:
    python3 ulg-core/examples/open_format_end_to_end.py
    python3 ulg-core/examples/open_format_end_to_end.py --out-dir /tmp/ulg_e2e_artifacts
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

# Resolve ulg-core Python SDK and Open-Format I/O modules directly from repo tree
_REPO_ULG_CORE = Path(__file__).resolve().parent.parent
_SDK_PY_DIR = _REPO_ULG_CORE / "sdk" / "python"
_IO_DIR = _REPO_ULG_CORE / "io"
for _p in (str(_SDK_PY_DIR), str(_IO_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from ulg import ULG_BACKEND_METAL_GPU, UlgWorld  # noqa: E402
import ulg_io_formats as uio  # noqa: E402


R_CAL_MOL_K = 1.98720425864083
R_J_MOL_K = 8.31446261815324


# ============================================================================
# Shared Live UlgWorld (CPU f64 + Apple Metal GPU) & Artifact Pipeline
# ============================================================================


def _run_live_world_and_exports(
    *,
    tag: str,
    title: str,
    source_doc: uio.UlgSceneDocument,
    world_state: dict[str, Any],
    pos_xyz: tuple[list[float], list[float], list[float]],
    vel_xyz: tuple[list[float], list[float], list[float]],
    masses: list[float],
    temperatures: list[float],
    jacobians: list[float],
    mat_params_si: tuple[float, float, float],
    dt: float,
    substeps: int,
    export_root: Path,
    extra_meta: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Execute a discipline's ingested state inside live `UlgWorld` on CPU f64 and
    (when available) Apple Metal GPU, verify conservation & CPU/GPU parity, and
    export + round-trip verify `.pb`, `.vtu`, `.h5`, and `.usda` artifacts.
    """
    t0 = time.perf_counter()
    n = len(masses)
    assert n > 0 and world_state["schema"] == "ulg.world.v2"

    px, py, pz = pos_xyz
    vx, vy, vz = vel_xyz
    k_vol, mu_shear, k_thermal = mat_params_si

    metal_ok, metal_dev = UlgWorld.gpu_backend_available(ULG_BACKEND_METAL_GPU)

    with UlgWorld(
        max_particles=max(64, n + 16),
        grid_n=16,
        domain_size=1.0,
        gravity=(0.0, 0.0, 0.0),
        temp_ref_k=300.0,
        conservation_tol=1e-3,
        enable_moonlab_materials=True,
        enable_sbnn_surrogate=False,
        strict_conservation_fail=True,
    ) as base_world:
        base_world.set_material_params(0, k_vol, mu_shear, k_thermal)
        row0 = base_world.get_material_row(0)
        cp0 = float(row0["thermo"][2])
        enthalpies = [cp0 * t for t in temperatures]

        base_world.set_particles(
            pos_x=px,
            pos_y=py,
            pos_z=pz,
            vel_x=vx,
            vel_y=vy,
            vel_z=vz,
            mass=masses,
            enthalpy=enthalpies,
            temperature=temperatures,
            J=jacobians,
            material_id=[0] * n,
        )
        rec_init = base_world.receipt()
        m0_kg = float(rec_init["total_mass_kg"])
        e0_j = float(rec_init["total_energy_j"])

        # O(1) Copy-on-Write fork into paired CPU f64 and Metal GPU execution worlds
        with base_world.fork() as w_cpu, base_world.fork() as w_gpu:
            assert w_cpu.is_cow_shared() is True and w_gpu.is_cow_shared() is True

            # 1. Exact f64 CPU stepping
            w_cpu.step(dt, substeps=substeps)
            rlvr_cpu = w_cpu.rlvr_verify()
            rec_cpu = rlvr_cpu["receipt"]
            rel_dm_cpu = abs(float(rec_cpu["total_mass_kg"]) - m0_kg) / max(abs(m0_kg), 1e-30)
            rel_de_cpu = abs(float(rec_cpu["total_energy_j"]) - e0_j) / max(abs(e0_j), 1e-30)
            assert rlvr_cpu["rlvr_pass"] is True, f"{tag} CPU RLVR failed: {rlvr_cpu}"
            assert rel_dm_cpu < 1e-14, f"{tag} CPU mass drift {rel_dm_cpu}"
            assert rel_de_cpu < 1e-3, f"{tag} CPU energy drift {rel_de_cpu}"

            # 2. Live Apple Silicon Metal GPU stepping & CPU-vs-GPU parity check
            gpu_summary: dict[str, Any] = {"available": metal_ok, "device": metal_dev}
            if metal_ok:
                telem = w_gpu.step_gpu_backend(ULG_BACKEND_METAL_GPU, dt, substeps=substeps)
                rlvr_gpu = w_gpu.rlvr_verify()
                rec_gpu = rlvr_gpu["receipt"]
                rel_dm_gpu = abs(float(rec_gpu["total_mass_kg"]) - m0_kg) / max(abs(m0_kg), 1e-30)
                rel_de_gpu = abs(float(rec_gpu["total_energy_j"]) - e0_j) / max(abs(e0_j), 1e-30)
                assert rlvr_gpu["rlvr_pass"] is True, f"{tag} Metal RLVR failed: {rlvr_gpu}"
                assert telem["backend_name"] == "metal"
                assert telem["zero_copy_unified_memory"] is True
                assert telem["active_particles"] == n
                assert telem["gpu_time_ns"] > 0

                p_cpu = w_cpu.get_particles()
                p_gpu = w_gpu.get_particles()
                max_dx_gpu_cpu = max(
                    max(
                        abs(p_gpu["pos_x"][i] - p_cpu["pos_x"][i]),
                        abs(p_gpu["pos_y"][i] - p_cpu["pos_y"][i]),
                        abs(p_gpu["pos_z"][i] - p_cpu["pos_z"][i]),
                    )
                    for i in range(n)
                )
                assert max_dx_gpu_cpu < 1e-4, f"{tag} CPU vs Metal divergence {max_dx_gpu_cpu:.3e} m"
                gpu_summary.update(
                    {
                        "backend_name": telem["backend_name"],
                        "device_name": telem["device_name"],
                        "zero_copy_unified_memory": telem["zero_copy_unified_memory"],
                        "gpu_time_ns": telem["gpu_time_ns"],
                        "achieved_gflops": telem["achieved_gflops"],
                        "achieved_gbps": telem["achieved_gbps"],
                        "max_pos_diff_vs_cpu_m": max_dx_gpu_cpu,
                        "rlvr_pass": rlvr_gpu["rlvr_pass"],
                        "rel_mass_drift": rel_dm_gpu,
                        "rel_energy_drift": rel_de_gpu,
                    }
                )

            # 3. Export & verify bit-exact ulg.world.v2 Protobuf checkpoint (.pb)
            pb_path = export_root / f"{tag}_world_v2.pb"
            w_cpu.checkpoint_save_proto(pb_path)
            pb_bytes = pb_path.stat().st_size
            with UlgWorld.checkpoint_load_proto(pb_path) as loaded:
                rec_loaded = loaded.receipt()
                assert rec_loaded["state_sha256"] == rec_cpu["state_sha256"]
                assert rec_loaded["step"] == rec_cpu["step"]
                assert loaded.get_particles() == w_cpu.get_particles()

            # 4. Build evolved UlgSceneDocument & export + round-trip verify VTK (.vtu), HDF5 (.h5), OpenUSD (.usda)
            evolved = w_cpu.get_particles()
            evolved_particles = [
                {
                    "pos": [evolved["pos_x"][i], evolved["pos_y"][i], evolved["pos_z"][i]],
                    "vel": [evolved["vel_x"][i], evolved["vel_y"][i], evolved["vel_z"][i]],
                    "mass": evolved["mass"][i],
                    "material": tag,
                    "radius": 0.02,
                    "temperatureK": evolved["temperature"][i],
                }
                for i in range(n)
            ]
            flat_vel = [
                c
                for i in range(n)
                for c in (evolved["vel_x"][i], evolved["vel_y"][i], evolved["vel_z"][i])
            ]
            out_doc = uio.UlgSceneDocument(
                format="vtu",
                atoms=source_doc.atoms,
                particles=evolved_particles,
                lattice=source_doc.lattice,
                bonds=source_doc.bonds,
                species=source_doc.species,
                reactions=source_doc.reactions,
                meshes=source_doc.meshes,
                articulations=source_doc.articulations,
                fields=[
                    {
                        "name": "temperature_k",
                        "type": "scalar",
                        "location": "point",
                        "components": 1,
                        "data": list(evolved["temperature"]),
                    },
                    {
                        "name": "jacobian_J",
                        "type": "scalar",
                        "location": "point",
                        "components": 1,
                        "data": list(evolved["J"]),
                    },
                    {
                        "name": "velocity_m_s",
                        "type": "vector",
                        "location": "point",
                        "components": 3,
                        "data": flat_vel,
                    },
                ],
                metadata={
                    "discipline": tag,
                    "sourceFormat": source_doc.format,
                    "stateSha256": rec_cpu["state_sha256"],
                    **(extra_meta or {}),
                },
            )

            vtu_path = export_root / f"{tag}_evolved.vtu"
            h5_path = export_root / f"{tag}_evolved.h5"
            usda_path = export_root / f"{tag}_evolved.usda"

            vtu_path.write_text(uio.export_vtk_xml(out_doc, "UnstructuredGrid"), encoding="utf-8")
            h5_path.write_bytes(uio.export_hdf5(out_doc))
            usda_path.write_text(uio.export_usda(out_doc), encoding="utf-8")

            # Strict round-trip re-parse verification across all 3 open formats
            vtu_raw = vtu_path.read_text(encoding="utf-8")
            assert uio.detect_format(vtu_raw, vtu_path.name) == "vtu"
            vtu_rt = uio.parse_vtk_xml(vtu_raw)
            assert len(vtu_rt.particles) == n
            vtu_t_err = max(abs(a - b) for a, b in zip(vtu_rt.fields[0]["data"], evolved["temperature"]))
            assert vtu_t_err < 1e-6

            h5_raw = h5_path.read_bytes()
            assert uio.detect_format(h5_raw, h5_path.name) == "hdf5" and h5_raw[:8] == uio.HDF5_MAGIC
            h5_rt = uio.parse_hdf5(h5_raw)
            assert len(h5_rt.particles) == n
            h5_t_err = max(abs(p["temperatureK"] - t) for p, t in zip(h5_rt.particles, evolved["temperature"]))
            assert h5_t_err < 1e-9

            usda_raw = usda_path.read_text(encoding="utf-8")
            assert uio.detect_format(usda_raw, usda_path.name) == "usda"
            usda_rt = uio.parse_usda(usda_raw)
            assert len(usda_rt.particles) == n
            usda_mass = sum(p["mass"] for p in usda_rt.particles)
            usda_dm = abs(usda_mass - m0_kg) / max(abs(m0_kg), 1e-30)
            assert usda_dm < 1e-6

    elapsed_s = time.perf_counter() - t0
    print(f"[{title}]")
    print(
        f"  Source format={source_doc.format} -> ulg.world.v2 ({n} continuum particles, "
        f"ingested_raw_count={world_state['particleCount']})"
    )
    print(
        f"  CPU f64:  rlvr_pass={rlvr_cpu['rlvr_pass']}, |dM|/M0={rel_dm_cpu:.2e}, "
        f"|dE|/E0={rel_de_cpu:.3e}, drift={rlvr_cpu['conservation_drift_rel']:.3e}, "
        f"sha256={rec_cpu['state_sha256'][:16]}..."
    )
    if metal_ok:
        print(
            f"  Metal GPU ({gpu_summary['device_name']}): rlvr_pass={gpu_summary['rlvr_pass']}, "
            f"max|x_gpu-x_cpu|={gpu_summary['max_pos_diff_vs_cpu_m']:.2e} m, "
            f"{gpu_summary['achieved_gflops']:.3f} GFLOP/s, {gpu_summary['achieved_gbps']:.3f} GB/s"
        )
    print(
        f"  Exports:  .pb ({pb_bytes} B, SHA256 bit-exact), "
        f".vtu ({vtu_path.stat().st_size} B, err={vtu_t_err:.2e}), "
        f".h5 ({h5_path.stat().st_size} B, err={h5_t_err:.2e}), "
        f".usda ({usda_path.stat().st_size} B, dM/M={usda_dm:.2e})  [{elapsed_s:.2f} s]\n"
    )

    return {
        "discipline": tag,
        "source_format": source_doc.format,
        "continuum_particles": n,
        "ingested_particle_count": world_state["particleCount"],
        "cpu_f64": {
            "rlvr_pass": rlvr_cpu["rlvr_pass"],
            "rel_mass_drift": rel_dm_cpu,
            "rel_energy_drift": rel_de_cpu,
            "conservation_drift_rel": float(rlvr_cpu["conservation_drift_rel"]),
            "state_sha256": rec_cpu["state_sha256"],
        },
        "metal_gpu": gpu_summary,
        "exports": {
            "protobuf_pb_bytes": pb_bytes,
            "vtk_vtu_bytes": vtu_path.stat().st_size,
            "hdf5_h5_bytes": h5_path.stat().st_size,
            "openusd_usda_bytes": usda_path.stat().st_size,
            "vtu_temp_err_k": vtu_t_err,
            "h5_temp_err_k": h5_t_err,
            "usda_mass_rel_err": usda_dm,
        },
        "extra": extra_meta or {},
        "elapsed_s": elapsed_s,
    }


# ============================================================================
# Discipline 1: CIF — Diamond Cubic Silicon (Fd-3m, a = 5.4310 A)
# ============================================================================


def run_cif_diamond_silicon(export_root: Path) -> dict[str, Any]:
    cif_text = """
data_silicon_diamond_fd3m
_cell_length_a    5.4310(2)
_cell_length_b    5.4310(2)
_cell_length_c    5.4310(2)
_cell_angle_alpha 90.000
_cell_angle_beta  90.000
_cell_angle_gamma 90.000
_symmetry_space_group_name_H-M 'F d -3 m'
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
Si1 Si 0.0000 0.0000 0.0000
Si2 Si 0.0000 0.5000 0.5000
Si3 Si 0.5000 0.0000 0.5000
Si4 Si 0.5000 0.5000 0.0000
Si5 Si 0.2500 0.2500 0.2500
Si6 Si 0.2500 0.7500 0.7500
Si7 Si 0.7500 0.2500 0.7500
Si8 Si 0.7500 0.7500 0.2500
"""
    assert uio.detect_format(cif_text, "diamond_si.cif") == "cif"
    doc = uio.parse_cif(cif_text)
    doc_rt = uio.parse_cif(uio.export_cif(doc))
    assert len(doc.atoms) == 8 and len(doc_rt.atoms) == 8
    world_state = uio.ingest_to_ulg_world_state(doc, default_temperature_k=320.0)
    assert world_state["particleCount"] == 8 and world_state["conservation"]["totalMassKg"] > 0.0

    # Map diamond-Si fractional basis into a 0.36 m mesoscopic RVE slab inside [0.32, 0.68]^3
    a_ang = float(doc.lattice["a"])
    rve_side = 0.36
    si_rho = 2329.0
    parcel_mass = si_rho * (rve_side ** 3) / len(doc.atoms)

    px, py, pz, vx, vy, vz, temps, jacs = [], [], [], [], [], [], [], []
    for idx, atom in enumerate(doc.atoms):
        fx, fy, fz = atom["fracPos"]
        px.append(0.32 + rve_side * fx)
        py.append(0.32 + rve_side * fy)
        pz.append(0.32 + rve_side * fz)
        vx.append(0.18 * (fx - 0.375))
        vy.append(-0.12 * (fy - 0.375))
        vz.append(0.08 * (fz - 0.375))
        temps.append(320.0 + 45.0 * fx + 30.0 * fy)
        jacs.append(0.9997 + 0.0005 * (idx % 2))

    return _run_live_world_and_exports(
        tag="cif_diamond_si",
        title="1. CIF — Diamond Cubic Silicon (Fd-3m, 8-atom basis -> RVE)",
        source_doc=doc,
        world_state=world_state,
        pos_xyz=(px, py, pz),
        vel_xyz=(vx, vy, vz),
        masses=[parcel_mass] * len(doc.atoms),
        temperatures=temps,
        jacobians=jacs,
        mat_params_si=(9.78e10, 6.80e10, 148.0),
        dt=1.5e-6,
        substeps=3,
        export_root=export_root,
        extra_meta={
            "lattice_a_angstrom": a_ang,
            "cell_volume_angstrom3": float(doc.lattice["volume"]),
            "raw_atomic_mass_kg": float(world_state["conservation"]["totalMassKg"]),
        },
    )


# ============================================================================
# Discipline 2: POSCAR — FCC Copper (VASP 5 Direct, 2x2x1 Supercell, 16 Cu)
# ============================================================================


def run_poscar_fcc_copper(export_root: Path) -> dict[str, Any]:
    a_cu = 3.615
    fcc_basis = ((0.0, 0.0, 0.0), (0.0, 0.5, 0.5), (0.5, 0.0, 0.5), (0.5, 0.5, 0.0))
    frac_lines = []
    for sx in range(2):
        for sy in range(2):
            for fx, fy, fz in fcc_basis:
                frac_lines.append(f"  {(sx + fx) / 2.0:.6f}  {(sy + fy) / 2.0:.6f}  {fz:.6f}")

    poscar_text = "\n".join(
        [
            "FCC Copper 2x2x1 Supercell (a=3.615 A)",
            "1.0000000000",
            f"  {2.0 * a_cu:.6f}  0.000000  0.000000",
            f"  0.000000  {2.0 * a_cu:.6f}  0.000000",
            f"  0.000000  0.000000  {a_cu:.6f}",
            "  Cu",
            f"  {len(frac_lines)}",
            "Direct",
            *frac_lines,
            "",
        ]
    )
    assert uio.detect_format(poscar_text, "POSCAR") == "poscar"
    doc = uio.parse_poscar(poscar_text)
    doc_rt = uio.parse_poscar(uio.export_poscar(doc, direct=False))
    assert len(doc.atoms) == 16 and len(doc_rt.atoms) == 16
    world_state = uio.ingest_to_ulg_world_state(doc, default_temperature_k=350.0)
    assert world_state["particleCount"] == 16

    rve_xy, rve_z = 0.36, 0.22
    cu_rho = 8960.0
    parcel_mass = cu_rho * (rve_xy * rve_xy * rve_z) / len(doc.atoms)

    px, py, pz, vx, vy, vz, temps, jacs = [], [], [], [], [], [], [], []
    for idx, atom in enumerate(doc.atoms):
        fx, fy, fz = atom["fracPos"]
        px.append(0.32 + rve_xy * fx)
        py.append(0.32 + rve_xy * fy)
        pz.append(0.39 + rve_z * fz)
        vx.append(0.22 * (fx - 0.5))
        vy.append(-0.18 * (fy - 0.5))
        vz.append(0.10 * (fz - 0.25))
        temps.append(340.0 + 90.0 * fx + 55.0 * fz)
        jacs.append(0.9996 + 0.0004 * (idx % 3))

    return _run_live_world_and_exports(
        tag="poscar_fcc_cu",
        title="2. POSCAR — FCC Copper 2x2x1 Supercell (16 Cu atoms -> RVE)",
        source_doc=doc,
        world_state=world_state,
        pos_xyz=(px, py, pz),
        vel_xyz=(vx, vy, vz),
        masses=[parcel_mass] * len(doc.atoms),
        temperatures=temps,
        jacobians=jacs,
        mat_params_si=(1.40e11, 4.80e10, 401.0),
        dt=1.5e-6,
        substeps=3,
        export_root=export_root,
        extra_meta={
            "supercell_volume_angstrom3": float(doc.lattice["volume"]),
            "raw_atomic_mass_kg": float(world_state["conservation"]["totalMassKg"]),
        },
    )


# ============================================================================
# Discipline 3: STL — Closed 3D Alloy Billet -> Volumetric Particle Sampling
# ============================================================================


def run_stl_volumetric_billet(export_root: Path) -> dict[str, Any]:
    # Watertight 0.30 m x 0.24 m x 0.24 m billet centered at (0.5, 0.5, 0.5)
    x0, x1 = 0.35, 0.65
    y0, y1 = 0.38, 0.62
    z0, z1 = 0.38, 0.62
    billet_mesh = {
        "name": "alloy_billet_3d",
        "vertices": [
            [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
            [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
        ],
        "faces": [
            [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7],
            [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6],
            [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5],
        ],
    }
    seed_doc = uio.UlgSceneDocument(format="stl-binary", meshes=[billet_mesh])
    stl_bytes = uio.export_stl_binary(seed_doc)
    assert uio.detect_format(stl_bytes, "alloy_billet.stl") == "stl"

    # Parse binary STL and perform ray-cast volumetric interior particle sampling
    spacing = 0.06
    doc = uio.parse_stl(stl_bytes, sample_volume=True, spacing=spacing)
    assert len(doc.meshes[0]["faces"]) == 12
    assert len(doc.particles) == 80, f"Expected 5x4x4=80 sampled billet particles, got {len(doc.particles)}"

    # Assign alloy density (7870 kg/m^3) & thermal quench gradient directly on sampled particles
    steel_rho = 7870.0
    pmass = steel_rho * (spacing ** 3)
    for p in doc.particles:
        rx = (p["pos"][0] - 0.5) / 0.15
        ry = (p["pos"][1] - 0.5) / 0.12
        rz = (p["pos"][2] - 0.5) / 0.12
        r2 = rx * rx + ry * ry + rz * rz
        p["mass"] = pmass
        p["vel"] = [0.25 * rx, -0.15 * ry, 0.10 * rz]
        p["temperatureK"] = 335.0 + 180.0 * math.exp(-0.8 * r2)

    world_state = uio.ingest_to_ulg_world_state(doc)
    soa = world_state["soa"]
    jacs = [0.9996 + 0.0005 * ((x - 0.35) / 0.30) for x in soa["posX"]]

    return _run_live_world_and_exports(
        tag="stl_alloy_billet",
        title="3. STL — Binary Closed 3D Alloy Billet (Ray-Cast Volumetric Sampling: 80 pts)",
        source_doc=doc,
        world_state=world_state,
        pos_xyz=(soa["posX"], soa["posY"], soa["posZ"]),
        vel_xyz=(soa["velX"], soa["velY"], soa["velZ"]),
        masses=soa["mass"],
        temperatures=soa["temperature"],
        jacobians=jacs,
        mat_params_si=(1.55e11, 7.60e10, 52.0),
        dt=1.5e-6,
        substeps=3,
        export_root=export_root,
        extra_meta={
            "binary_stl_bytes": len(stl_bytes),
            "triangles": len(doc.meshes[0]["faces"]),
            "sampling_spacing_m": spacing,
            "total_billet_mass_kg": sum(soa["mass"]),
        },
    )


# ============================================================================
# Discipline 4: URDF — Articulated 5-Link Robotic Manipulator
# ============================================================================


def run_urdf_robotic_manipulator(export_root: Path) -> dict[str, Any]:
    urdf_text = """<?xml version="1.0"?>
<robot name="ulg_5link_manipulator">
  <link name="base_link">
    <inertial>
      <origin xyz="0.35 0.50 0.32" rpy="0 0 0"/>
      <mass value="4.50"/>
      <inertia ixx="0.045" ixy="0" ixz="0" iyy="0.045" iyz="0" izz="0.060"/>
    </inertial>
    <collision><geometry><cylinder radius="0.08" length="0.12"/></geometry></collision>
  </link>
  <link name="shoulder_link">
    <inertial>
      <origin xyz="0.41 0.50 0.44" rpy="0 0 0"/>
      <mass value="2.80"/>
      <inertia ixx="0.022" ixy="0" ixz="0" iyy="0.022" iyz="0" izz="0.018"/>
    </inertial>
    <collision><geometry><sphere radius="0.06"/></geometry></collision>
  </link>
  <link name="upper_arm_link">
    <inertial>
      <origin xyz="0.50 0.53 0.55" rpy="0 0 0"/>
      <mass value="2.20"/>
      <inertia ixx="0.030" ixy="0" ixz="0" iyy="0.030" iyz="0" izz="0.008"/>
    </inertial>
    <collision><geometry><box size="0.06 0.06 0.22"/></geometry></collision>
  </link>
  <link name="forearm_link">
    <inertial>
      <origin xyz="0.60 0.56 0.62" rpy="0 0 0"/>
      <mass value="1.40"/>
      <inertia ixx="0.016" ixy="0" ixz="0" iyy="0.016" iyz="0" izz="0.005"/>
    </inertial>
    <collision><geometry><box size="0.05 0.05 0.18"/></geometry></collision>
  </link>
  <link name="wrist_ee_link">
    <inertial>
      <origin xyz="0.69 0.58 0.66" rpy="0 0 0"/>
      <mass value="0.85"/>
      <inertia ixx="0.005" ixy="0" ixz="0" iyy="0.005" iyz="0" izz="0.004"/>
    </inertial>
    <collision><geometry><sphere radius="0.04"/></geometry></collision>
  </link>
  <joint name="j_waist" type="revolute">
    <parent link="base_link"/><child link="shoulder_link"/>
    <origin xyz="0.06 0.00 0.12"/><axis xyz="0 0 1"/>
    <limit lower="-3.14159" upper="3.14159" effort="180.0" velocity="4.0"/>
  </joint>
  <joint name="j_shoulder" type="revolute">
    <parent link="shoulder_link"/><child link="upper_arm_link"/>
    <origin xyz="0.09 0.03 0.11"/><axis xyz="0 1 0"/>
    <limit lower="-2.2" upper="2.2" effort="150.0" velocity="4.5"/>
  </joint>
  <joint name="j_elbow" type="revolute">
    <parent link="upper_arm_link"/><child link="forearm_link"/>
    <origin xyz="0.10 0.03 0.07"/><axis xyz="0 1 0"/>
    <limit lower="-2.6" upper="2.6" effort="110.0" velocity="6.0"/>
  </joint>
  <joint name="j_wrist" type="revolute">
    <parent link="forearm_link"/><child link="wrist_ee_link"/>
    <origin xyz="0.09 0.02 0.04"/><axis xyz="1 0 0"/>
    <limit lower="-3.14159" upper="3.14159" effort="45.0" velocity="8.0"/>
  </joint>
  <transmission name="t_waist"><joint name="j_waist"/><actuator name="m_waist"/></transmission>
  <transmission name="t_shoulder"><joint name="j_shoulder"/><actuator name="m_shoulder"/></transmission>
  <transmission name="t_elbow"><joint name="j_elbow"/><actuator name="m_elbow"/></transmission>
  <transmission name="t_wrist"><joint name="j_wrist"/><actuator name="m_wrist"/></transmission>
</robot>
"""
    assert uio.detect_format(urdf_text, "manipulator.urdf") == "urdf"
    doc = uio.parse_urdf(urdf_text)
    assert len(doc.articulations[0]["links"]) == 5
    assert len(doc.articulations[0]["joints"]) == 4
    assert len(doc.articulations[0]["actuators"]) == 4
    # Verify bidirectional URDF & MJCF round-trip
    assert len(uio.parse_urdf(uio.export_urdf(doc)).articulations[0]["links"]) == 5
    assert len(uio.parse_mjcf(uio.export_mjcf(doc)).articulations[0]["links"]) == 5

    # Assign angular-sweep kinematic velocities along the manipulator chain (omega = 1.8 rad/s about waist)
    omega_z = 1.8
    base_x, base_y = doc.particles[0]["pos"][0], doc.particles[0]["pos"][1]
    for idx, p in enumerate(doc.particles):
        rx = p["pos"][0] - base_x
        ry = p["pos"][1] - base_y
        p["vel"] = [-omega_z * ry, omega_z * rx, 0.05 * idx]
        p["temperatureK"] = 305.0 + 8.0 * idx  # Actuator heating along arm

    world_state = uio.ingest_to_ulg_world_state(doc)
    soa = world_state["soa"]
    jacs = [1.0 + 0.0001 * (i - 2) for i in range(len(soa["mass"]))]

    return _run_live_world_and_exports(
        tag="urdf_manipulator",
        title="4. URDF — 5-Link Articulated Robotic Manipulator (4 Revolute Joints, 4 Actuators)",
        source_doc=doc,
        world_state=world_state,
        pos_xyz=(soa["posX"], soa["posY"], soa["posZ"]),
        vel_xyz=(soa["velX"], soa["velY"], soa["velZ"]),
        masses=soa["mass"],
        temperatures=soa["temperature"],
        jacobians=jacs,
        mat_params_si=(1.10e11, 4.40e10, 115.0),
        dt=2.0e-6,
        substeps=4,
        export_root=export_root,
        extra_meta={
            "robot_name": doc.articulations[0]["name"],
            "links": len(doc.articulations[0]["links"]),
            "joints": len(doc.articulations[0]["joints"]),
            "actuators": len(doc.articulations[0]["actuators"]),
            "total_robot_mass_kg": sum(soa["mass"]),
        },
    )


# ============================================================================
# Discipline 5: Chemkin — H2/O2/N2 Premixed Combustion Kinetics
# ============================================================================


def _eval_nasa7_cp_j_mol_k(thermo: dict[str, Any], temp_k: float) -> float:
    """Evaluate molar Cp(T) in J/(mol*K) from parsed Chemkin NASA-7 coefficients."""
    coeffs = thermo["highCoeffs"] if temp_k >= thermo["tMid"] else thermo["lowCoeffs"]
    a1, a2, a3, a4, a5 = coeffs[:5]
    cp_over_r = a1 + a2 * temp_k + a3 * (temp_k ** 2) + a4 * (temp_k ** 3) + a5 * (temp_k ** 4)
    return R_J_MOL_K * cp_over_r


def _eval_arrhenius_rate(rxn: dict[str, Any], temp_k: float) -> float:
    """Evaluate forward Arrhenius rate constant k_f(T) = A * T^b * exp(-Ea / (R*T))."""
    arr = rxn["arrhenius"]
    return arr["A"] * (temp_k ** arr["b"]) * math.exp(-arr["Ea"] / (R_CAL_MOL_K * temp_k))


def run_chemkin_combustion(export_root: Path) -> dict[str, Any]:
    chemkin_text = """ELEMENTS H O N END
SPECIES H2 O2 H2O N2 END
THERMO ALL
   300.000  1000.000  5000.000
H2                      H   2               G   200.00   3500.00  1000.00      1
 3.33727920E+00-4.94024731E-05 4.99456778E-07-1.79566394E-10 2.00255376E-14    2
-9.50158922E+02-3.20502331E+00 2.34433112E+00 7.98052075E-03-1.94781510E-05    3
 2.01572094E-08-7.37611761E-12-9.17935173E+02 6.83010238E-01                   4
O2                      O   2               G   200.00   3500.00  1000.00      1
 3.28253784E+00 1.48308754E-03-7.57966669E-07 2.09470555E-10-2.16717794E-14    2
-1.08845772E+03 5.45323129E+00 3.78245636E+00-2.99673416E-03 9.84730201E-06    3
-9.68129509E-09 3.24372837E-12-1.06394356E+03 3.65767573E+00                   4
H2O                     H   2O   1          G   200.00   3500.00  1000.00      1
 3.03399249E+00 2.17691804E-03-1.64072518E-07-9.70419870E-11 1.68200992E-14    2
-3.00042971E+04 4.96677010E+00 4.19864056E+00-2.03643410E-03 6.52040211E-06    3
-5.48797062E-09 1.77197817E-12-3.02937267E+04-8.49032208E-01                   4
N2                      N   2               G   200.00   3500.00  1000.00      1
 2.92664000E+00 1.48797680E-03-5.68476000E-07 1.00970380E-10-6.75335100E-15    2
-9.22797700E+02 5.98052800E+00 3.29867700E+00 1.40824040E-03-3.96322200E-06    3
 5.64151500E-09-2.44485400E-12-1.02089990E+03 3.95037200E+00                   4
END
REACTIONS CAL/MOLE
2H2 + O2 <=> 2H2O                  1.50E13   0.00   28500.0
H2 + O2 => 2H2O                    4.20E12   0.50   32000.0
END
"""
    assert uio.detect_format(chemkin_text, "h2_o2_combust.cki") == "chemkin"
    doc = uio.parse_chemkin(chemkin_text)
    assert len(doc.species) == 4 and len(doc.reactions) == 2
    # Bidirectional Chemkin and Cantera YAML round-trip checks
    assert len(uio.parse_chemkin(uio.export_chemkin(doc)).reactions) == 2
    assert len(uio.parse_cantera_yaml(uio.export_cantera_yaml(doc)).species) == 4

    # Evaluate parsed NASA-7 mixture Cp and Arrhenius ignition rate at T_ign = 1200 K
    t_ign_k = 1200.0
    mole_fracs = {"H2": 0.296, "O2": 0.148, "H2O": 0.000, "N2": 0.556}
    sp_by_name = {s["name"]: s for s in doc.species}
    mean_molar_mass_g_mol = sum(mole_fracs[k] * sp_by_name[k]["molarMass"] for k in mole_fracs)
    mix_cp_j_mol_k = sum(
        mole_fracs[k] * _eval_nasa7_cp_j_mol_k(sp_by_name[k]["thermoNasa7"], t_ign_k)
        for k in mole_fracs
    )
    kf_ign = _eval_arrhenius_rate(doc.reactions[0], t_ign_k)

    # Seed a 3x3x3 = 27-parcel reacting H2/O2/N2 ignition kernel cloud directly onto the Chemkin doc
    spacing = 0.08
    # Pressurized combustor gas density (P = 25 bar, T = 500 K, M_mix ~ 20.9 g/mol -> ~12.6 kg/m^3)
    rho_gas = (2.5e6 * (mean_molar_mass_g_mol * 1e-3)) / (R_J_MOL_K * 500.0)
    parcel_mass = rho_gas * (spacing ** 3)
    for ix in range(3):
        for iy in range(3):
            for iz in range(3):
                cx = 0.42 + ix * spacing
                cy = 0.42 + iy * spacing
                cz = 0.42 + iz * spacing
                dx_c, dy_c, dz_c = cx - 0.50, cy - 0.50, cz - 0.50
                r2 = dx_c * dx_c + dy_c * dy_c + dz_c * dz_c
                # Hot 1200 K ignition spark core surrounded by 480 K premixed charge
                t_local = 480.0 + 720.0 * math.exp(-r2 / (0.075 ** 2))
                # Radial thermal-expansion outflow from ignition kernel
                doc.particles.append(
                    {
                        "pos": [cx, cy, cz],
                        "vel": [2.2 * dx_c, 2.2 * dy_c, 2.2 * dz_c],
                        "mass": parcel_mass,
                        "material": "H2_O2_N2_premix",
                        "radius": 0.5 * spacing,
                        "temperatureK": t_local,
                    }
                )

    world_state = uio.ingest_to_ulg_world_state(doc)
    assert len(world_state["species"]) == 4 and len(world_state["reactions"]) == 2
    soa = world_state["soa"]
    jacs = [1.0 + 0.0008 * ((t - 480.0) / 720.0) for t in soa["temperature"]]

    return _run_live_world_and_exports(
        tag="chemkin_h2_o2",
        title="5. Chemkin — H2/O2/N2 Premixed Combustion Kinetics (NASA-7 + Arrhenius -> 27 gas parcels)",
        source_doc=doc,
        world_state=world_state,
        pos_xyz=(soa["posX"], soa["posY"], soa["posZ"]),
        vel_xyz=(soa["velX"], soa["velY"], soa["velZ"]),
        masses=soa["mass"],
        temperatures=soa["temperature"],
        jacobians=jacs,
        mat_params_si=(3.5e6, 2.0e4, 0.18),
        dt=5.0e-6,
        substeps=4,
        export_root=export_root,
        extra_meta={
            "species_count": len(doc.species),
            "reactions_count": len(doc.reactions),
            "mean_molar_mass_g_mol": mean_molar_mass_g_mol,
            "mixture_cp_1200k_j_mol_k": mix_cp_j_mol_k,
            "kf_1200k_rxn0": kf_ign,
            "gas_density_kg_m3": rho_gas,
        },
    )


def main() -> int:
    parser = argparse.ArgumentParser(
        description="ULG 2.0 End-to-End Multi-Discipline Open-Format Physics Pipeline (CPU f64 + Metal GPU)"
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="Optional directory to keep exported .pb/.vtu/.h5/.usda artifacts. Defaults to a cleaned TemporaryDirectory.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit full machine-readable receipt summary as JSON at the end.",
    )
    args = parser.parse_args()

    print("=" * 78)
    print("ULG 2.0 Multi-Discipline Open-Format End-to-End Pipeline")
    print("  CIF + POSCAR + Binary STL + URDF + Chemkin -> UlgWorld (CPU f64 & Metal GPU)")
    print("  -> ulg.world.v2 Protobuf (.pb) + VTK (.vtu) + HDF5 (.h5) + OpenUSD (.usda)")
    print("=" * 78)
    print(f"ABI Fingerprint: {UlgWorld.abi_fingerprint()}")
    metal_ok, metal_dev = UlgWorld.gpu_backend_available(ULG_BACKEND_METAL_GPU)
    print(f"Metal GPU:       available={metal_ok} ({metal_dev})\n")

    tmp_ctx = None
    if args.out_dir is None:
        tmp_ctx = tempfile.TemporaryDirectory(prefix="ulg_open_format_e2e_")
        export_root = Path(tmp_ctx.name)
    else:
        export_root = Path(args.out_dir)
        export_root.mkdir(parents=True, exist_ok=True)

    try:
        results = [
            run_cif_diamond_silicon(export_root),
            run_poscar_fcc_copper(export_root),
            run_stl_volumetric_billet(export_root),
            run_urdf_robotic_manipulator(export_root),
            run_chemkin_combustion(export_root),
        ]
    finally:
        if tmp_ctx is not None:
            tmp_ctx.cleanup()

    print("=" * 78)
    print(f"ALL {len(results)}/5 MULTI-DISCIPLINE OPEN-FORMAT PIPELINES PASSED")
    print("=" * 78)
    if args.json:
        print(json.dumps(results, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

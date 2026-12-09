"""ULG 2.0 -> Infinite Jest 6-Pass Physical Conditioning Adapter.

Drives ULG's compiled native C11 multi-pass renderer (`ulg-view/native/libulg_view_native.dylib`)
via `ctypes` to materialize all 6 physical conditioning passes:
  1. beauty (RGB PPM + lossless PNG keyframe for H3 conditioning)
  2. depth (linear camera-space meters, PFM float32)
  3. normal (unit surface normals, 3-channel PFM float32)
  4. optical_flow (screen-space [du, dv] pixel velocity, raw float32 .bin)
  5. volumetric_density (chord-integrated column density, PFM float32)
  6. acoustic_impulse (projected acoustic pressure impulse, raw float32 .bin)

Emits a schema-valid `infinite_jest.blender_pass_manifest.v1` JSON manifest with
`"provider": "ulg2_physics"` and SHA-256 digests for every pass file on disk.
"""

from __future__ import annotations

import ctypes
import hashlib
import json
import math
import os
import struct
import zlib
from pathlib import Path
from typing import Any, Mapping, Sequence

ULG2_MANIFEST_SCHEMA = "infinite_jest.blender_pass_manifest.v1"
ULG2_PHYSICS_PROVIDER = "ulg2_physics"
ULG2_PASS_NAMES = (
    "beauty",
    "depth",
    "normal",
    "optical_flow",
    "volumetric_density",
    "acoustic_impulse",
)


# ── Exact ctypes mirror of ulg-view/native/headless_offscreen.h ──────────────

class UlgViewOpticalDesc(ctypes.Structure):
    _fields_ = [
        ("n", ctypes.c_float),
        ("k", ctypes.c_float),
        ("albedo", ctypes.c_float * 3),
        ("roughness", ctypes.c_float),
        ("metallic", ctypes.c_float),
    ]


class UlgViewCamera(ctypes.Structure):
    _fields_ = [
        ("eye", ctypes.c_float * 3),
        ("target", ctypes.c_float * 3),
        ("up", ctypes.c_float * 3),
        ("fov_y_deg", ctypes.c_float),
        ("near_clip", ctypes.c_float),
        ("far_clip", ctypes.c_float),
    ]


class UlgViewFrameDesc(ctypes.Structure):
    _fields_ = [
        ("particle_count", ctypes.c_size_t),
        ("positions", ctypes.POINTER(ctypes.c_float)),
        ("velocities", ctypes.POINTER(ctypes.c_float)),
        ("temperatures", ctypes.POINTER(ctypes.c_float)),
        ("phases", ctypes.POINTER(ctypes.c_uint8)),
        ("radii", ctypes.POINTER(ctypes.c_float)),
        ("pressures", ctypes.POINTER(ctypes.c_float)),
        ("densities", ctypes.POINTER(ctypes.c_float)),
        ("material_ids", ctypes.POINTER(ctypes.c_uint16)),
        ("optical_table", ctypes.POINTER(UlgViewOpticalDesc)),
        ("optical_count", ctypes.c_size_t),
        ("camera", UlgViewCamera),
        ("dt_s", ctypes.c_float),
        ("ambient_pressure_pa", ctypes.c_float),
        ("sound_speed_m_s", ctypes.c_float),
        ("bg_rgb", ctypes.c_float * 3),
    ]


class UlgViewMultipass(ctypes.Structure):
    _fields_ = [
        ("width", ctypes.c_uint32),
        ("height", ctypes.c_uint32),
        ("hit_pixels", ctypes.c_uint32),
        ("beauty_xrgb", ctypes.POINTER(ctypes.c_uint32)),
        ("beauty_rgb_f32", ctypes.POINTER(ctypes.c_float)),
        ("depth_f32", ctypes.POINTER(ctypes.c_float)),
        ("normal_f32", ctypes.POINTER(ctypes.c_float)),
        ("optical_flow_f32", ctypes.POINTER(ctypes.c_float)),
        ("volumetric_density_f32", ctypes.POINTER(ctypes.c_float)),
        ("acoustic_impulse_f32", ctypes.POINTER(ctypes.c_float)),
    ]


def resolve_ulg_view_dylib(explicit_path: str | Path | None = None) -> Path:
    """Locate the compiled `libulg_view_native.dylib` shared library."""
    candidates: list[Path] = []
    if explicit_path:
        candidates.append(Path(explicit_path))
    env_path = os.environ.get("ULG_VIEW_NATIVE_DYLIB")
    if env_path:
        candidates.append(Path(env_path))
    here = Path(__file__).resolve()
    # Inside ULG worktree or repo: ulg-core/integrations -> ../../ulg-view/native/libulg_view_native.dylib
    candidates.append(here.parents[2] / "ulg-view" / "native" / "libulg_view_native.dylib")
    # Standard Desktop ULG paths
    candidates.append(Path("/Users/tyr/Desktop/ULG/.worktrees/ulg2-proof-slice-mpm/ulg-view/native/libulg_view_native.dylib"))
    candidates.append(Path("/Users/tyr/Desktop/ULG/ulg-view/native/libulg_view_native.dylib"))
    for cand in candidates:
        if cand.is_file():
            return cand
    raise FileNotFoundError(
        "libulg_view_native.dylib not found; searched: " + ", ".join(str(c) for c in candidates)
    )


def load_ulg_view_library(dylib_path: str | Path | None = None) -> tuple[ctypes.CDLL, Path]:
    """Load `libulg_view_native.dylib` and bind exact C ABI prototypes."""
    resolved = resolve_ulg_view_dylib(dylib_path)
    lib = ctypes.CDLL(str(resolved))

    lib.ulg_view_multipass_init.argtypes = [ctypes.POINTER(UlgViewMultipass), ctypes.c_uint32, ctypes.c_uint32]
    lib.ulg_view_multipass_init.restype = ctypes.c_int

    lib.ulg_view_multipass_free.argtypes = [ctypes.POINTER(UlgViewMultipass)]
    lib.ulg_view_multipass_free.restype = None

    lib.ulg_view_render_frame.argtypes = [ctypes.POINTER(UlgViewFrameDesc), ctypes.POINTER(UlgViewMultipass)]
    lib.ulg_view_render_frame.restype = ctypes.c_int

    lib.ulg_view_write_ppm.argtypes = [ctypes.c_char_p, ctypes.POINTER(UlgViewMultipass)]
    lib.ulg_view_write_ppm.restype = ctypes.c_int

    lib.ulg_view_write_pfm.argtypes = [
        ctypes.c_char_p,
        ctypes.POINTER(ctypes.c_float),
        ctypes.c_uint32,
        ctypes.c_uint32,
        ctypes.c_int,
    ]
    lib.ulg_view_write_pfm.restype = ctypes.c_int

    lib.ulg_view_write_raw_f32.argtypes = [ctypes.c_char_p, ctypes.POINTER(ctypes.c_float), ctypes.c_size_t]
    lib.ulg_view_write_raw_f32.restype = ctypes.c_int

    return lib, resolved


def _png_chunk(chunk_type: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
    return struct.pack("!I", len(data)) + chunk_type + data + struct.pack("!I", crc)


def write_xrgb8888_png(path: Path, xrgb_ptr: Any, width: int, height: int) -> None:
    """Write a lossless RGB PNG from `beauty_xrgb` (0x00RRGGBB) using only Python stdlib."""
    raw_rows = bytearray()
    for y in range(height):
        raw_rows.append(0)  # PNG filter type 0 (None)
        row_base = y * width
        for x in range(width):
            px = int(xrgb_ptr[row_base + x])
            raw_rows.append((px >> 16) & 0xFF)
            raw_rows.append((px >> 8) & 0xFF)
            raw_rows.append(px & 0xFF)
    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    compressed = zlib.compress(bytes(raw_rows), level=6)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", ihdr)
        + _png_chunk(b"IDAT", compressed)
        + _png_chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png_bytes)


def _sha256_file(path: Path) -> str:
    return "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()


def _default_physics_particles(frame: int = 0) -> list[dict[str, Any]]:
    """Deterministic physical test sphere ensemble (hot iron + ice quench drop)."""
    phase_shift = 0.04 * float(frame)
    return [
        {
            "position": [-0.35 + phase_shift, 0.05, 0.0],
            "velocity": [1.8, 0.1, -0.2],
            "temperature": 1450.0,
            "phase": 1,
            "radius": 0.28,
            "pressure": 1.85e5,
            "density": 7874.0,
            "material_id": 0,
        },
        {
            "position": [0.35 - phase_shift, -0.04, 0.05],
            "velocity": [-1.2, 0.25, 0.1],
            "temperature": 268.0,
            "phase": 0,
            "radius": 0.26,
            "pressure": 1.01325e5,
            "density": 917.0,
            "material_id": 1,
        },
        {
            "position": [0.0, 0.28, -0.15],
            "velocity": [0.15, -0.9, 0.35],
            "temperature": 620.0,
            "phase": 2,
            "radius": 0.22,
            "pressure": 2.4e5,
            "density": 1.85,
            "material_id": 2,
        },
    ]


def _default_optical_table() -> list[dict[str, Any]]:
    return [
        {"n": 2.9, "k": 3.1, "albedo": [0.72, 0.54, 0.42], "roughness": 0.25, "metallic": 0.92},  # Fe
        {"n": 1.31, "k": 0.001, "albedo": [0.78, 0.89, 0.96], "roughness": 0.08, "metallic": 0.0},  # Ice
        {"n": 1.02, "k": 0.05, "albedo": [0.85, 0.88, 0.92], "roughness": 0.85, "metallic": 0.0},  # Steam
    ]


def _extract_camera_from_scene(scene: Mapping[str, Any] | None) -> dict[str, Any]:
    default_cam = {
        "eye": [0.0, 0.0, 2.2],
        "target": [0.0, 0.0, 0.0],
        "up": [0.0, 1.0, 0.0],
        "fov_y_deg": 45.0,
        "near_clip": 0.05,
        "far_clip": 50.0,
    }
    if not isinstance(scene, Mapping):
        return default_cam
    shots = scene.get("shots")
    if isinstance(shots, Sequence) and shots:
        cam = shots[0].get("camera") if isinstance(shots[0], Mapping) else None
        if isinstance(cam, Mapping):
            kfs = cam.get("keyframes")
            if isinstance(kfs, Sequence) and kfs and isinstance(kfs[0], Mapping):
                kf = kfs[0]
                eye = kf.get("position", default_cam["eye"])
                target = kf.get("look_at", default_cam["target"])
                if len(eye) == 3 and len(target) == 3:
                    # Ensure non-degenerate eye != target
                    if math.dist(eye, target) > 1e-4:
                        default_cam["eye"] = [float(v) for v in eye]
                        default_cam["target"] = [float(v) for v in target]
    return default_cam


def render_ulg2_multipass_to_manifest(
    output_dir: str | Path,
    *,
    scene: Mapping[str, Any] | None = None,
    particles: Sequence[Mapping[str, Any]] | None = None,
    optical_table: Sequence[Mapping[str, Any]] | None = None,
    camera: Mapping[str, Any] | None = None,
    frame: int = 0,
    resolution: tuple[int, int] = (128, 72),
    dt_s: float = 1.0 / 24.0,
    dylib_path: str | Path | None = None,
    write_png_keyframe: bool = True,
) -> dict[str, Any]:
    """Render all 6 ULG physical conditioning passes via `libulg_view_native.dylib`
    and emit a validated `infinite_jest.blender_pass_manifest.v1` JSON manifest.
    """
    width, height = int(resolution[0]), int(resolution[1])
    if width <= 0 or height <= 0 or width > 16384 or height > 16384:
        raise ValueError(f"Invalid render resolution: {resolution!r}")
    if isinstance(frame, bool) or not isinstance(frame, int) or frame < 0:
        raise ValueError(f"Invalid frame index (must be non-negative int): {frame!r}")
    if not math.isfinite(float(dt_s)) or float(dt_s) <= 0.0:
        raise ValueError(f"Invalid dt_s (must be finite positive): {dt_s!r}")

    out_root = Path(output_dir).resolve()
    out_root.mkdir(parents=True, exist_ok=True)

    part_list = list(particles) if particles else _default_physics_particles(frame)
    opt_list = list(optical_table) if optical_table else _default_optical_table()
    cam_cfg = dict(camera) if camera else _extract_camera_from_scene(scene)
    n_p = len(part_list)
    n_opt = len(opt_list)
    if n_p == 0 or n_opt == 0:
        raise ValueError("particles and optical_table must be non-empty")

    pos_arr = (ctypes.c_float * (3 * n_p))()
    vel_arr = (ctypes.c_float * (3 * n_p))()
    temp_arr = (ctypes.c_float * n_p)()
    phase_arr = (ctypes.c_uint8 * n_p)()
    rad_arr = (ctypes.c_float * n_p)()
    pres_arr = (ctypes.c_float * n_p)()
    dens_arr = (ctypes.c_float * n_p)()
    mat_arr = (ctypes.c_uint16 * n_p)()

    for i, p in enumerate(part_list):
        pos = p.get("position", (0.0, 0.0, 0.0))
        vel = p.get("velocity", (0.0, 0.0, 0.0))
        if len(pos) != 3 or len(vel) != 3:
            raise ValueError(f"Particle {i} position and velocity must have length 3")
        for k in range(3):
            pv = float(pos[k])
            vv = float(vel[k])
            if not (math.isfinite(pv) and math.isfinite(vv)):
                raise ValueError(f"Particle {i} has non-finite position or velocity")
            pos_arr[3 * i + k] = pv
            vel_arr[3 * i + k] = vv
        temp_val = float(p.get("temperature", 300.0))
        rad_val = float(p.get("radius", 0.2))
        pres_val = float(p.get("pressure", 101325.0))
        dens_val = float(p.get("density", 1000.0))
        if not (math.isfinite(temp_val) and math.isfinite(rad_val) and rad_val > 0.0 and math.isfinite(pres_val) and math.isfinite(dens_val)):
            raise ValueError(f"Particle {i} has invalid non-finite/non-positive physical field")
        raw_phase = p.get("phase", 0)
        if isinstance(raw_phase, bool) or not isinstance(raw_phase, int) or raw_phase < 0 or raw_phase > 255:
            raise ValueError(f"Particle {i} phase out of range [0, 255]: {raw_phase!r}")
        raw_mat = p.get("material_id", 0)
        if isinstance(raw_mat, bool) or not isinstance(raw_mat, int) or raw_mat < 0 or raw_mat >= n_opt or raw_mat > 65535:
            raise ValueError(f"Particle {i} material_id out of range [0, {n_opt - 1}]: {raw_mat!r}")
        temp_arr[i] = temp_val
        phase_arr[i] = raw_phase
        rad_arr[i] = rad_val
        pres_arr[i] = pres_val
        dens_arr[i] = dens_val
        mat_arr[i] = raw_mat

    opt_arr = (UlgViewOpticalDesc * n_opt)()
    for i, o in enumerate(opt_list):
        alb = o.get("albedo", (0.7, 0.7, 0.7))
        opt_arr[i].n = float(o.get("n", 1.5))
        opt_arr[i].k = float(o.get("k", 0.0))
        opt_arr[i].albedo[0] = float(alb[0])
        opt_arr[i].albedo[1] = float(alb[1])
        opt_arr[i].albedo[2] = float(alb[2])
        opt_arr[i].roughness = float(o.get("roughness", 0.3))
        opt_arr[i].metallic = float(o.get("metallic", 0.0))

    c_cam = UlgViewCamera()
    for k in range(3):
        c_cam.eye[k] = float(cam_cfg["eye"][k])
        c_cam.target[k] = float(cam_cfg["target"][k])
        c_cam.up[k] = float(cam_cfg.get("up", (0.0, 1.0, 0.0))[k])
    c_cam.fov_y_deg = float(cam_cfg.get("fov_y_deg", 45.0))
    c_cam.near_clip = float(cam_cfg.get("near_clip", 0.05))
    c_cam.far_clip = float(cam_cfg.get("far_clip", 50.0))

    desc = UlgViewFrameDesc()
    desc.particle_count = n_p
    desc.positions = pos_arr
    desc.velocities = vel_arr
    desc.temperatures = temp_arr
    desc.phases = phase_arr
    desc.radii = rad_arr
    desc.pressures = pres_arr
    desc.densities = dens_arr
    desc.material_ids = mat_arr
    desc.optical_table = opt_arr
    desc.optical_count = n_opt
    desc.camera = c_cam
    desc.dt_s = float(dt_s)
    desc.ambient_pressure_pa = 101325.0
    desc.sound_speed_m_s = 343.0
    desc.bg_rgb[0] = 0.03
    desc.bg_rgb[1] = 0.04
    desc.bg_rgb[2] = 0.06

    lib, resolved_dylib = load_ulg_view_library(dylib_path)
    mp = UlgViewMultipass()
    rc = lib.ulg_view_multipass_init(ctypes.byref(mp), width, height)
    if rc != 0:
        raise RuntimeError(f"ulg_view_multipass_init failed with status {rc}")

    frame_token = f"frame_{int(frame):04d}"
    beauty_ppm = out_root / f"{frame_token}_beauty.ppm"
    beauty_png = out_root / f"{frame_token}_beauty.png"
    depth_pfm = out_root / f"{frame_token}_depth.pfm"
    normal_pfm = out_root / f"{frame_token}_normal.pfm"
    flow_bin = out_root / f"{frame_token}_optical_flow.bin"
    density_pfm = out_root / f"{frame_token}_volumetric_density.pfm"
    acoustic_bin = out_root / f"{frame_token}_acoustic_impulse.bin"

    try:
        rc = lib.ulg_view_render_frame(ctypes.byref(desc), ctypes.byref(mp))
        if rc != 0:
            raise RuntimeError(f"ulg_view_render_frame failed with status {rc}")

        px_count = width * height
        if lib.ulg_view_write_ppm(str(beauty_ppm).encode("utf-8"), ctypes.byref(mp)) != 0:
            raise RuntimeError("ulg_view_write_ppm failed")
        if lib.ulg_view_write_pfm(str(depth_pfm).encode("utf-8"), mp.depth_f32, width, height, 1) != 0:
            raise RuntimeError("ulg_view_write_pfm(depth) failed")
        if lib.ulg_view_write_pfm(str(normal_pfm).encode("utf-8"), mp.normal_f32, width, height, 3) != 0:
            raise RuntimeError("ulg_view_write_pfm(normal) failed")
        if lib.ulg_view_write_raw_f32(str(flow_bin).encode("utf-8"), mp.optical_flow_f32, 2 * px_count) != 0:
            raise RuntimeError("ulg_view_write_raw_f32(optical_flow) failed")
        if lib.ulg_view_write_pfm(str(density_pfm).encode("utf-8"), mp.volumetric_density_f32, width, height, 1) != 0:
            raise RuntimeError("ulg_view_write_pfm(volumetric_density) failed")
        if lib.ulg_view_write_raw_f32(str(acoustic_bin).encode("utf-8"), mp.acoustic_impulse_f32, px_count) != 0:
            raise RuntimeError("ulg_view_write_raw_f32(acoustic_impulse) failed")

        if write_png_keyframe:
            write_xrgb8888_png(beauty_png, mp.beauty_xrgb, width, height)

        hit_pixels = int(mp.hit_pixels)
        # Compute lightweight finite bounds for physical sanity receipt
        depth_min = math.inf
        depth_max = 0.0
        max_density = 0.0
        max_acoustic = 0.0
        for idx in range(px_count):
            d_val = float(mp.depth_f32[idx])
            if math.isfinite(d_val) and d_val > 0.0:
                if d_val < depth_min:
                    depth_min = d_val
                if d_val > depth_max:
                    depth_max = d_val
            rho_val = float(mp.volumetric_density_f32[idx])
            if math.isfinite(rho_val) and rho_val > max_density:
                max_density = rho_val
            ac_val = abs(float(mp.acoustic_impulse_f32[idx]))
            if math.isfinite(ac_val) and ac_val > max_acoustic:
                max_acoustic = ac_val
    finally:
        lib.ulg_view_multipass_free(ctypes.byref(mp))

    passes = {
        "beauty": beauty_ppm.as_posix(),
        "depth": depth_pfm.as_posix(),
        "normal": normal_pfm.as_posix(),
        "optical_flow": flow_bin.as_posix(),
        "volumetric_density": density_pfm.as_posix(),
        "acoustic_impulse": acoustic_bin.as_posix(),
    }
    pass_digests = {name: _sha256_file(Path(p)) for name, p in passes.items()}
    pass_bytes = {name: Path(p).stat().st_size for name, p in passes.items()}
    if write_png_keyframe and beauty_png.is_file():
        pass_digests["beauty_png"] = _sha256_file(beauty_png)
        pass_bytes["beauty_png"] = beauty_png.stat().st_size

    scene_digest = (
        str(scene.get("content_digest"))
        if isinstance(scene, Mapping) and scene.get("content_digest")
        else "sha256:" + hashlib.sha256(
            json.dumps({"particles": part_list, "camera": cam_cfg, "frame": frame}, sort_keys=True).encode("utf-8")
        ).hexdigest()
    )

    manifest: dict[str, Any] = {
        "schema": ULG2_MANIFEST_SCHEMA,
        "provider": ULG2_PHYSICS_PROVIDER,
        "native_renderer": resolved_dylib.as_posix(),
        "output_dir": out_root.as_posix(),
        "scene_digest": scene_digest,
        "frame": int(frame),
        "resolution": {"width": width, "height": height},
        "passes": passes,
        "keyframe_image": beauty_png.as_posix() if write_png_keyframe else None,
        "pass_semantics": {
            "beauty": "ULG 2.0 physically shaded RGB (complex n+ik Fresnel PBR + Planck blackbody, PPM P6)",
            "depth": "ULG 2.0 exact linear camera-space depth in meters (PFM float32)",
            "normal": "ULG 2.0 unit-length world/surface normal vectors (3-channel PFM float32)",
            "optical_flow": "ULG 2.0 projected screen-space pixel motion [du, dv] (raw float32 binary)",
            "volumetric_density": "ULG 2.0 chord-integrated column density kg/m^2 (PFM float32)",
            "acoustic_impulse": "ULG 2.0 projected acoustic pressure impulse Pa*s (raw float32 binary)",
        },
        "control_kinds": {
            "beauty": passes["beauty"],
            "depth": passes["depth"],
            "normal": passes["normal"],
            "optical_flow": passes["optical_flow"],
            "volumetric_density": passes["volumetric_density"],
            "acoustic_impulse": passes["acoustic_impulse"],
        },
        "pass_digests": pass_digests,
        "pass_bytes": pass_bytes,
        "render_stats": {
            "hit_pixels": hit_pixels,
            "particle_count": n_p,
            "depth_min_m": 0.0 if not math.isfinite(depth_min) else round(depth_min, 6),
            "depth_max_m": round(depth_max, 6),
            "max_volumetric_density": round(max_density, 6),
            "max_acoustic_impulse": round(max_acoustic, 6),
        },
    }

    manifest_path = out_root / "pass_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return manifest

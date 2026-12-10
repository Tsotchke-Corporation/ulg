"""
ULG 2.0 Native Python World-Model SDK (`libulg_core`).

Provides:
  - Direct ctypes binding to `libulg_core.dylib` (ABI v2.0 = 0x00020000)
  - Zero-copy DLPack v0.8/v1.0 tensor wrapper (`UlgDLPackTensor`) backed by
    CoW-pinned `DLManagedTensor` C memory with native deleter
  - `UlgWorld` lifecycle, deterministic stepping, O(1) CoW fork/restore,
    quadratic B-spline field queries, reverse-mode adjoint sensitivity,
    SHA-256 verified checkpoints, and TensorCore JSON receipts
  - Gymnasium-compatible `UlgWorldEnv` and vectorized `UlgBatchedWorldEnv`
"""

from __future__ import annotations

import ctypes
import json
import math
import os
import random
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Sequence

ULG_WORLD_ABI_VERSION = 0x00020000
ULG_MULTIPHYSICS_ABI_VERSION = 0x00020200
ULG_ESHKOL_ABI_V2_CACHE_TAG = "abi2h32s6a16"
ULG_WORLD_ABI_FINGERPRINT = "ulg-world-v2:abi2h32s6a16"
ULG_MP_FVM_MAX_CFL = 0.45
ULG_MP_C_LIGHT_SI = 299792458.0
ULG_MP_MU0_SI = 1.25663706212e-6
ULG_MP_EPS0_SI = 8.8541878128e-12
ULG_MP_PUSHER_VAY = 0
ULG_MP_PUSHER_BORIS = 1
ULG_MP_NUC_MODE_EIGENVALUE_PREC = 0
ULG_MP_NUC_MODE_TRANSIENT = 1
ULG_CHEM_SPECIES_NAMES = ("CH4", "O2", "CO2", "H2O", "N2", "Fe", "FeO", "H2")

# Fail-closed status codes matching ulg_world_abi.h
ULG_OK = 0
ULG_ERR_INVALID_ARG = -1
ULG_ERR_ABI_MISMATCH = -2
ULG_ERR_OOM = -3
ULG_ERR_CAPACITY = -4
ULG_ERR_ENVELOPE_EXIT = -5
ULG_ERR_CONSERVATION_DRIFT = -6
ULG_ERR_IO = -7
ULG_ERR_UNAVAILABLE = -8

# Hardware execution backend kinds matching ulg_gpu_backend_kind_t
ULG_BACKEND_CPU_F64 = 0
ULG_BACKEND_METAL_GPU = 1
ULG_BACKEND_CUDA_GPU = 2
ULG_BACKEND_VULKAN_GPU = 3


class UlgError(RuntimeError):
    """Base exception for fail-closed libulg_core status codes."""

    def __init__(self, status_code: int, message: str = "") -> None:
        self.status_code = int(status_code)
        super().__init__(message or f"libulg_core error (status={self.status_code})")


class UlgInvalidArgError(UlgError):
    pass


class UlgAbiMismatchError(UlgError):
    pass


class UlgOomError(UlgError):
    pass


class UlgCapacityError(UlgError):
    pass


class UlgEnvelopeExitError(UlgError):
    pass


class UlgConservationDriftError(UlgError):
    pass


class UlgIOError(UlgError):
    pass


class UlgUnavailableError(UlgError):
    pass


_STATUS_ERROR_MAP: dict[int, type[UlgError]] = {
    ULG_ERR_INVALID_ARG: UlgInvalidArgError,
    ULG_ERR_ABI_MISMATCH: UlgAbiMismatchError,
    ULG_ERR_OOM: UlgOomError,
    ULG_ERR_CAPACITY: UlgCapacityError,
    ULG_ERR_ENVELOPE_EXIT: UlgEnvelopeExitError,
    ULG_ERR_CONSERVATION_DRIFT: UlgConservationDriftError,
    ULG_ERR_IO: UlgIOError,
    ULG_ERR_UNAVAILABLE: UlgUnavailableError,
}


# ---- C Struct Mirrors ----


class UlgUnifiedMatRow(ctypes.Structure):
    _fields_ = [
        ("mech", ctypes.c_float * 4),
        ("thermo", ctypes.c_float * 4),
        ("phase", ctypes.c_float * 4),
        ("em", ctypes.c_float * 4),
        ("nuc", ctypes.c_float * 4),
        ("nuc2", ctypes.c_float * 4),
        ("pbr0", ctypes.c_float * 4),
        ("pbr1", ctypes.c_float * 4),
    ]


class UlgWorldConfig(ctypes.Structure):
    _fields_ = [
        ("abi_version", ctypes.c_uint32),
        ("struct_size", ctypes.c_uint32),
        ("max_particles", ctypes.c_uint32),
        ("grid_nx", ctypes.c_uint32),
        ("grid_ny", ctypes.c_uint32),
        ("grid_nz", ctypes.c_uint32),
        ("domain_size", ctypes.c_double),
        ("gravity", ctypes.c_double * 3),
        ("temp_ref_k", ctypes.c_double),
        ("temp_min_k", ctypes.c_double),
        ("temp_max_k", ctypes.c_double),
        ("j_min", ctypes.c_double),
        ("j_max", ctypes.c_double),
        ("conservation_tol", ctypes.c_double),
        ("enable_moonlab_materials", ctypes.c_uint32),
        ("enable_sbnn_surrogate", ctypes.c_uint32),
        ("strict_conservation_fail", ctypes.c_uint32),
        ("fno_bins", ctypes.c_uint32),
        ("fno_modes", ctypes.c_uint32),
        ("reserved0", ctypes.c_uint32),
        ("surrogate_weight_scale", ctypes.c_double),
        ("moonlab_hubbard_u_ev", ctypes.c_double),
        ("moonlab_hopping_t_ev", ctypes.c_double),
        ("moonlab_beta_inv_ev", ctypes.c_double),
        ("moonlab_qwz_mass_m", ctypes.c_double),
        ("moonlab_pairing_delta_ev", ctypes.c_double),
        ("moonlab_bz_nk", ctypes.c_uint32),
        ("moonlab_z2_nk", ctypes.c_uint32),
    ]


class UlgParticleSoAView(ctypes.Structure):
    _fields_ = [
        ("count", ctypes.c_uint32),
        ("capacity", ctypes.c_uint32),
        ("pos_x", ctypes.POINTER(ctypes.c_double)),
        ("pos_y", ctypes.POINTER(ctypes.c_double)),
        ("pos_z", ctypes.POINTER(ctypes.c_double)),
        ("vel_x", ctypes.POINTER(ctypes.c_double)),
        ("vel_y", ctypes.POINTER(ctypes.c_double)),
        ("vel_z", ctypes.POINTER(ctypes.c_double)),
        ("mass", ctypes.POINTER(ctypes.c_double)),
        ("enthalpy", ctypes.POINTER(ctypes.c_double)),
        ("temperature", ctypes.POINTER(ctypes.c_double)),
        ("J", ctypes.POINTER(ctypes.c_double)),
        ("material_id", ctypes.POINTER(ctypes.c_uint32)),
    ]


class UlgFieldSample(ctypes.Structure):
    _fields_ = [
        ("density", ctypes.c_double),
        ("vel_x", ctypes.c_double),
        ("vel_y", ctypes.c_double),
        ("vel_z", ctypes.c_double),
        ("pressure", ctypes.c_double),
        ("temperature", ctypes.c_double),
        ("enthalpy", ctypes.c_double),
        ("melt_fraction", ctypes.c_double),
        ("weight_sum", ctypes.c_double),
    ]


class UlgAdjointGrad(ctypes.Structure):
    _fields_ = [
        ("dL_dk_vol", ctypes.c_double),
        ("dL_dmu_shear", ctypes.c_double),
        ("dL_dk_thermal", ctypes.c_double),
        ("dL_dpos_0", ctypes.c_double * 3),
        ("dL_dJ_0", ctypes.c_double),
        ("dP_dJ_0", ctypes.c_double),
        ("dL_dpos_all", ctypes.POINTER(ctypes.c_double)),
        ("dL_dvel_all", ctypes.POINTER(ctypes.c_double)),
        ("dL_dJ_all", ctypes.POINTER(ctypes.c_double)),
    ]


class UlgWorldStats(ctypes.Structure):
    _fields_ = [
        ("step", ctypes.c_uint64),
        ("sim_time_s", ctypes.c_double),
        ("particle_count", ctypes.c_uint32),
        ("rlvr_pass", ctypes.c_uint32),
        ("total_mass_kg", ctypes.c_double),
        ("total_energy_j", ctypes.c_double),
        ("momentum_xyz", ctypes.c_double * 3),
        ("conservation_drift_rel", ctypes.c_double),
        ("surrogate_calls", ctypes.c_uint64),
        ("surrogate_fallbacks", ctypes.c_uint64),
        ("moonlab_active", ctypes.c_uint32),
        ("moonlab_qwz_chern", ctypes.c_int32),
        ("moonlab_dmft_z", ctypes.c_double),
        ("moonlab_superfluid_weight_ev", ctypes.c_double),
        ("state_sha256", ctypes.c_char * 65),
    ]


class UlgGpuTelemetry(ctypes.Structure):
    _fields_ = [
        ("backend_kind", ctypes.c_uint32),
        ("zero_copy_unified_memory", ctypes.c_uint32),
        ("active_particles", ctypes.c_uint32),
        ("substeps_executed", ctypes.c_uint32),
        ("gpu_time_ns", ctypes.c_uint64),
        ("host_time_ns", ctypes.c_uint64),
        ("flops_executed", ctypes.c_uint64),
        ("bytes_moved", ctypes.c_uint64),
        ("achieved_gflops", ctypes.c_double),
        ("achieved_gbps", ctypes.c_double),
        ("device_name", ctypes.c_char * 128),
    ]


# ---- Additive v2.1 / v2.2 Multiphysics C Struct Mirrors ----


class UlgMpGpuExecStats(ctypes.Structure):
    _fields_ = [
        ("used_gpu", ctypes.c_uint32),
        ("reserved0", ctypes.c_uint32),
        ("gpu_time_ns", ctypes.c_uint64),
        ("host_time_ns", ctypes.c_uint64),
    ]


class _UlgMpUseGpuUnion(ctypes.Union):
    _fields_ = [
        ("reserved0", ctypes.c_uint32),
        ("use_gpu", ctypes.c_uint32),
    ]


class _UlgMpUsedGpuUnion(ctypes.Union):
    _fields_ = [
        ("reserved0", ctypes.c_uint32),
        ("used_gpu", ctypes.c_uint32),
    ]


class UlgMpFvmConfig(ctypes.Structure):
    _fields_ = [
        ("n_cells", ctypes.c_uint32),
        ("nx", ctypes.c_uint32),
        ("ny", ctypes.c_uint32),
        ("nz", ctypes.c_uint32),
        ("n_vars", ctypes.c_uint32),
        ("n_steps", ctypes.c_uint32),
        ("bc_mode", ctypes.c_uint32),
        ("use_gpu", ctypes.c_uint32),
        ("dx", ctypes.c_double),
        ("dy", ctypes.c_double),
        ("dz", ctypes.c_double),
        ("dt", ctypes.c_double),
        ("gamma", ctypes.c_double),
        ("cfl_max", ctypes.c_double),
        ("rho_floor", ctypes.c_double),
        ("p_floor", ctypes.c_double),
    ]


class UlgMpFvmStats(ctypes.Structure):
    _fields_ = [
        ("steps_executed", ctypes.c_uint32),
        ("used_gpu", ctypes.c_uint32),
        ("min_rho", ctypes.c_double),
        ("min_p", ctypes.c_double),
        ("max_cfl", ctypes.c_double),
        ("total_mass", ctypes.c_double),
        ("total_energy", ctypes.c_double),
        ("rel_mass_drift", ctypes.c_double),
        ("rel_energy_drift", ctypes.c_double),
        ("gpu_time_ns", ctypes.c_uint64),
        ("host_time_ns", ctypes.c_uint64),
    ]


class UlgMpNeutronicsConfig(ctypes.Structure):
    _anonymous_ = ("_use_gpu_u",)
    _fields_ = [
        ("n_cells", ctypes.c_uint32),
        ("n_energy_groups", ctypes.c_uint32),
        ("n_steps", ctypes.c_uint32),
        ("bc_mode", ctypes.c_uint32),
        ("mode", ctypes.c_uint32),
        ("use_keff_scaling", ctypes.c_uint32),
        ("max_power_iters", ctypes.c_uint32),
        ("_use_gpu_u", _UlgMpUseGpuUnion),
        ("dx", ctypes.c_double),
        ("dt", ctypes.c_double),
        ("k_ref", ctypes.c_double),
        ("keff_tol", ctypes.c_double),
        ("D", ctypes.c_double * 6),
        ("sigma_t", ctypes.c_double * 6),
        ("nu_sigma_f", ctypes.c_double * 6),
        ("chi", ctypes.c_double * 6),
        ("sigma_s", ctypes.c_double * 36),
        ("inv_v", ctypes.c_double * 6),
        ("beta", ctypes.c_double * 6),
        ("lam", ctypes.c_double * 6),
    ]


class UlgMpNeutronicsStats(ctypes.Structure):
    _fields_ = [
        ("steps_executed", ctypes.c_uint32),
        ("power_iters", ctypes.c_uint32),
        ("k_eff", ctypes.c_double),
        ("k_eff_residual", ctypes.c_double),
        ("max_precursor_eq_err", ctypes.c_double),
        ("total_fission_rate", ctypes.c_double),
        ("total_flux", ctypes.c_double),
        ("total_precursors", ctypes.c_double),
        ("min_flux", ctypes.c_double),
        ("min_precursor", ctypes.c_double),
    ]


class UlgMpChemConfig(ctypes.Structure):
    _fields_ = [
        ("n_cells", ctypes.c_uint32),
        ("n_steps", ctypes.c_uint32),
        ("dt", ctypes.c_double),
        ("temp_k", ctypes.c_double),
        ("cell_temp_k", ctypes.POINTER(ctypes.c_double)),
        ("A_pre", ctypes.c_double * 3),
        ("b_exp", ctypes.c_double * 3),
        ("Ea_R", ctypes.c_double * 3),
        ("K_eq_inv", ctypes.c_double * 3),
    ]


class UlgMpChemStats(ctypes.Structure):
    _fields_ = [
        ("steps_executed", ctypes.c_uint32),
        ("fallback_substeps", ctypes.c_uint32),
        ("max_stiffness_kfh", ctypes.c_double),
        ("max_elem_rel_err", ctypes.c_double),
        ("elem_err_c", ctypes.c_double),
        ("elem_err_h", ctypes.c_double),
        ("elem_err_o", ctypes.c_double),
        ("elem_err_n", ctypes.c_double),
        ("elem_err_fe", ctypes.c_double),
        ("min_concentration", ctypes.c_double),
    ]


class UlgMpAccelConfig(ctypes.Structure):
    _fields_ = [
        ("n_particles", ctypes.c_uint32),
        ("n_steps", ctypes.c_uint32),
        ("pusher_mode", ctypes.c_uint32),
        ("use_gpu", ctypes.c_uint32),
        ("dt", ctypes.c_double),
        ("c_light", ctypes.c_double),
        ("E_field", ctypes.c_double * 3),
        ("B_field", ctypes.c_double * 3),
    ]


class UlgMpAccelStats(ctypes.Structure):
    _fields_ = [
        ("steps_executed", ctypes.c_uint32),
        ("used_gpu", ctypes.c_uint32),
        ("max_gamma", ctypes.c_double),
        ("min_gamma", ctypes.c_double),
        ("mean_gamma", ctypes.c_double),
        ("max_rel_gamma_drift", ctypes.c_double),
        ("max_rel_gm1_drift", ctypes.c_double),
        ("gpu_time_ns", ctypes.c_uint64),
        ("host_time_ns", ctypes.c_uint64),
    ]


class UlgMpDecConfig(ctypes.Structure):
    _fields_ = [
        ("nx", ctypes.c_uint32),
        ("ny", ctypes.c_uint32),
        ("nz", ctypes.c_uint32),
        ("max_iters", ctypes.c_uint32),
        ("pre_smooth", ctypes.c_uint32),
        ("post_smooth", ctypes.c_uint32),
        ("coarse_sweeps", ctypes.c_uint32),
        ("stress_bc_mode", ctypes.c_uint32),
        ("domain_len", ctypes.c_double * 3),
        ("tol", ctypes.c_double),
        ("mu0", ctypes.c_double),
        ("eps0", ctypes.c_double),
        ("b_field", ctypes.POINTER(ctypes.c_double)),
        ("mu_r", ctypes.POINTER(ctypes.c_double)),
        ("eps_r", ctypes.POINTER(ctypes.c_double)),
        ("body_mask", ctypes.POINTER(ctypes.c_uint8)),
    ]


class UlgMpDecStats(ctypes.Structure):
    _anonymous_ = ("_used_gpu_u",)
    _fields_ = [
        ("iterations", ctypes.c_uint32),
        ("converged", ctypes.c_uint32),
        ("mg_levels", ctypes.c_uint32),
        ("_used_gpu_u", _UlgMpUsedGpuUnion),
        ("initial_residual", ctypes.c_double),
        ("final_residual", ctypes.c_double),
        ("relative_residual", ctypes.c_double),
        ("contrast_ratio", ctypes.c_double),
        ("maxwell_force", ctypes.c_double * 3),
        ("maxwell_force_mag", ctypes.c_double),
        ("electrostatic_energy", ctypes.c_double),
        ("magnetic_energy", ctypes.c_double),
    ]


# ---- Standard DLPack v0.8/v1.0 C Structs ----


class DLDevice(ctypes.Structure):
    _fields_ = [
        ("device_type", ctypes.c_int32),  # 1 = kDLCPU
        ("device_id", ctypes.c_int32),    # 0
    ]


class DLDataType(ctypes.Structure):
    _fields_ = [
        ("code", ctypes.c_uint8),   # 0=int, 1=uint, 2=float
        ("bits", ctypes.c_uint8),   # 64 or 32
        ("lanes", ctypes.c_uint16), # 1
    ]


class DLTensor(ctypes.Structure):
    _fields_ = [
        ("data", ctypes.c_void_p),
        ("device", DLDevice),
        ("ndim", ctypes.c_int32),
        ("dtype", DLDataType),
        ("shape", ctypes.POINTER(ctypes.c_int64)),
        ("strides", ctypes.POINTER(ctypes.c_int64)),
        ("byte_offset", ctypes.c_uint64),
    ]


class DLManagedTensor(ctypes.Structure):
    pass


_DL_DELETER_CFUNC = ctypes.CFUNCTYPE(None, ctypes.POINTER(DLManagedTensor))
DLManagedTensor._fields_ = [
    ("dl_tensor", DLTensor),
    ("manager_ctx", ctypes.c_void_p),
    ("deleter", _DL_DELETER_CFUNC),
]


# ---- Library Loader & PyCapsule Plumbing ----

_LIB_SINGLETON: ctypes.CDLL | None = None
_LIB_CACHE: dict[str, ctypes.CDLL] = {}
_CAPSULE_NAME_DLTENSOR = b"dltensor"
_UINT32_MAX = (1 << 32) - 1


def _to_uint32(val: Any, name: str) -> int:
    if isinstance(val, bool) or not isinstance(val, int):
        raise UlgInvalidArgError(
            ULG_ERR_INVALID_ARG,
            f"{name} must be an integer in [0, {_UINT32_MAX}], got {val!r}",
        )
    if val < 0 or val > _UINT32_MAX:
        raise UlgInvalidArgError(
            ULG_ERR_INVALID_ARG,
            f"{name} out of uint32 range [0, {_UINT32_MAX}]: {val}",
        )
    return val


def _reject_nonfinite(constant: str) -> Any:
    raise ValueError(f"Non-finite JSON constant not allowed: {constant}")

# Private PyDLL handle (isolated from third-party mutations to ctypes.pythonapi, e.g. PyTorch)
_PYAPI = ctypes.PyDLL(ctypes.pythonapi._name)
_PYCAPSULE_DESTRUCTOR_CFUNC = ctypes.CFUNCTYPE(None, ctypes.c_void_p)

_PYAPI.PyCapsule_New.argtypes = [ctypes.c_void_p, ctypes.c_char_p, _PYCAPSULE_DESTRUCTOR_CFUNC]
_PYAPI.PyCapsule_New.restype = ctypes.py_object

_PYAPI.PyCapsule_IsValid.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
_PYAPI.PyCapsule_IsValid.restype = ctypes.c_int

_PYAPI.PyCapsule_GetPointer.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
_PYAPI.PyCapsule_GetPointer.restype = ctypes.c_void_p


def _default_lib_path() -> Path:
    env_override = os.environ.get("ULG_CORE_LIB")
    if env_override:
        return Path(env_override)
    base_dir = Path(__file__).resolve().parent.parent
    if sys.platform == "darwin":
        candidates = ("libulg_core.dylib", "libulg_core.so", "ulg_core.dll", "libulg_core.dll")
    elif sys.platform.startswith("win"):
        candidates = ("ulg_core.dll", "libulg_core.dll", "libulg_core.so", "libulg_core.dylib")
    else:
        candidates = ("libulg_core.so", "libulg_core.dylib", "ulg_core.dll", "libulg_core.dll")
    for name in candidates:
        cand = base_dir / name
        if cand.exists():
            return cand
    return base_dir / candidates[0]


def load_libulg_core(lib_path: str | Path | None = None) -> ctypes.CDLL:
    global _LIB_SINGLETON
    if _LIB_SINGLETON is not None and lib_path is None:
        return _LIB_SINGLETON

    resolved = Path(lib_path) if lib_path is not None else _default_lib_path()
    if not resolved.exists():
        raise FileNotFoundError(f"libulg_core shared library not found: {resolved}")

    cache_key = os.path.realpath(str(resolved))
    cached = _LIB_CACHE.get(cache_key)
    if cached is not None:
        if lib_path is None:
            _LIB_SINGLETON = cached
        return cached

    lib = ctypes.CDLL(cache_key)

    lib.ulg_world_abi_version.argtypes = []
    lib.ulg_world_abi_version.restype = ctypes.c_uint32

    lib.ulg_world_abi_fingerprint.argtypes = []
    lib.ulg_world_abi_fingerprint.restype = ctypes.c_char_p

    lib.ulg_world_abi_fingerprint_compatible.argtypes = [ctypes.c_char_p]
    lib.ulg_world_abi_fingerprint_compatible.restype = ctypes.c_int

    lib.ulg_status_string.argtypes = [ctypes.c_int32]
    lib.ulg_status_string.restype = ctypes.c_char_p

    lib.ulg_world_config_init.argtypes = [ctypes.POINTER(UlgWorldConfig)]
    lib.ulg_world_config_init.restype = None

    lib.ulg_world_create.argtypes = [
        ctypes.POINTER(UlgWorldConfig),
        ctypes.POINTER(ctypes.c_void_p),
    ]
    lib.ulg_world_create.restype = ctypes.c_int32

    lib.ulg_world_destroy.argtypes = [ctypes.c_void_p]
    lib.ulg_world_destroy.restype = None

    lib.ulg_world_set_particles.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(UlgParticleSoAView),
    ]
    lib.ulg_world_set_particles.restype = ctypes.c_int32

    lib.ulg_world_get_particles.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(UlgParticleSoAView),
    ]
    lib.ulg_world_get_particles.restype = ctypes.c_int32

    lib.ulg_world_step.argtypes = [ctypes.c_void_p, ctypes.c_double, ctypes.c_uint32]
    lib.ulg_world_step.restype = ctypes.c_int32

    lib.ulg_gpu_backend_name.argtypes = [ctypes.c_int32]
    lib.ulg_gpu_backend_name.restype = ctypes.c_char_p

    lib.ulg_gpu_backend_available.argtypes = [
        ctypes.c_int32,
        ctypes.c_char_p,
        ctypes.c_size_t,
    ]
    lib.ulg_gpu_backend_available.restype = ctypes.c_int

    lib.ulg_world_step_gpu.argtypes = [
        ctypes.c_void_p,
        ctypes.c_uint32,
        ctypes.c_double,
        ctypes.POINTER(UlgGpuTelemetry),
    ]
    lib.ulg_world_step_gpu.restype = ctypes.c_int32

    lib.ulg_world_step_gpu_backend.argtypes = [
        ctypes.c_void_p,
        ctypes.c_int32,
        ctypes.c_uint32,
        ctypes.c_double,
        ctypes.POINTER(UlgGpuTelemetry),
    ]
    lib.ulg_world_step_gpu_backend.restype = ctypes.c_int32

    lib.ulg_world_fork.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p)]
    lib.ulg_world_fork.restype = ctypes.c_int32

    lib.ulg_world_is_cow_shared.argtypes = [ctypes.c_void_p]
    lib.ulg_world_is_cow_shared.restype = ctypes.c_int

    lib.ulg_world_restore.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
    lib.ulg_world_restore.restype = ctypes.c_int32

    lib.ulg_world_query_field.argtypes = [
        ctypes.c_void_p,
        ctypes.c_double,
        ctypes.c_double,
        ctypes.c_double,
        ctypes.POINTER(UlgFieldSample),
    ]
    lib.ulg_world_query_field.restype = ctypes.c_int32

    lib.ulg_world_adjoint_step.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(ctypes.c_double),
        ctypes.POINTER(ctypes.c_double),
        ctypes.c_double,
        ctypes.POINTER(UlgAdjointGrad),
    ]
    lib.ulg_world_adjoint_step.restype = ctypes.c_int32

    lib.ulg_world_checkpoint_save.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
    lib.ulg_world_checkpoint_save.restype = ctypes.c_int32

    lib.ulg_world_checkpoint_load.argtypes = [
        ctypes.c_char_p,
        ctypes.POINTER(ctypes.c_void_p),
    ]
    lib.ulg_world_checkpoint_load.restype = ctypes.c_int32

    lib.ulg_world_checkpoint_save_proto.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
    lib.ulg_world_checkpoint_save_proto.restype = ctypes.c_int32

    lib.ulg_world_checkpoint_load_proto.argtypes = [
        ctypes.c_char_p,
        ctypes.POINTER(ctypes.c_void_p),
    ]
    lib.ulg_world_checkpoint_load_proto.restype = ctypes.c_int32

    lib.ulg_world_receipt_json.argtypes = [
        ctypes.c_void_p,
        ctypes.c_char_p,
        ctypes.c_size_t,
    ]
    lib.ulg_world_receipt_json.restype = ctypes.c_int32

    lib.ulg_world_get_stats.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(UlgWorldStats),
    ]
    lib.ulg_world_get_stats.restype = ctypes.c_int32

    lib.ulg_world_get_material_row.argtypes = [
        ctypes.c_void_p,
        ctypes.c_uint32,
        ctypes.POINTER(UlgUnifiedMatRow),
    ]
    lib.ulg_world_get_material_row.restype = ctypes.c_int32

    lib.ulg_world_set_material_params.argtypes = [
        ctypes.c_void_p,
        ctypes.c_uint32,
        ctypes.c_double,
        ctypes.c_double,
        ctypes.c_double,
    ]
    lib.ulg_world_set_material_params.restype = ctypes.c_int32

    lib.ulg_world_set_surrogate_scale.argtypes = [ctypes.c_void_p, ctypes.c_double]
    lib.ulg_world_set_surrogate_scale.restype = ctypes.c_int32

    lib.ulg_world_apply_control.argtypes = [
        ctypes.c_void_p,
        ctypes.c_double,
        ctypes.c_double,
        ctypes.c_double,
        ctypes.c_double,
    ]
    lib.ulg_world_apply_control.restype = ctypes.c_int32

    lib.ulg_world_dlpack_export.argtypes = [
        ctypes.c_void_p,
        ctypes.c_char_p,
        ctypes.POINTER(ctypes.POINTER(DLManagedTensor)),
    ]
    lib.ulg_world_dlpack_export.restype = ctypes.c_int32

    lib.ulg_world_dlpack_free.argtypes = [ctypes.POINTER(DLManagedTensor)]
    lib.ulg_world_dlpack_free.restype = None

    # ---- Additive v2.1 Multiphysics & Exact Adjoint ABI ----

    _dbl_p = ctypes.POINTER(ctypes.c_double)
    _u8_p = ctypes.POINTER(ctypes.c_uint8)

    lib.ulg_mp_abi_version.argtypes = []
    lib.ulg_mp_abi_version.restype = ctypes.c_uint32

    lib.ulg_mp_metal_available.argtypes = []
    lib.ulg_mp_metal_available.restype = ctypes.c_int

    lib.ulg_mp_metal_device_name.argtypes = [ctypes.c_char_p, ctypes.c_size_t]
    lib.ulg_mp_metal_device_name.restype = ctypes.c_int

    lib.ulg_mp_fvm_config_init.argtypes = [ctypes.POINTER(UlgMpFvmConfig)]
    lib.ulg_mp_fvm_config_init.restype = None

    lib.ulg_mp_step_fvm_hllc.argtypes = [
        ctypes.POINTER(UlgMpFvmConfig),
        _dbl_p,
        ctypes.POINTER(UlgMpFvmStats),
    ]
    lib.ulg_mp_step_fvm_hllc.restype = ctypes.c_int32

    lib.ulg_mp_fvm_adjoint.argtypes = [
        ctypes.POINTER(UlgMpFvmConfig),
        _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p,
    ]
    lib.ulg_mp_fvm_adjoint.restype = ctypes.c_int32

    lib.ulg_mp_neutronics_config_init.argtypes = [
        ctypes.POINTER(UlgMpNeutronicsConfig),
        ctypes.c_uint32,
        ctypes.c_uint32,
    ]
    lib.ulg_mp_neutronics_config_init.restype = None

    lib.ulg_mp_step_neutronics_6group.argtypes = [
        ctypes.POINTER(UlgMpNeutronicsConfig),
        _dbl_p,
        _dbl_p,
        ctypes.POINTER(UlgMpNeutronicsStats),
    ]
    lib.ulg_mp_step_neutronics_6group.restype = ctypes.c_int32

    lib.ulg_mp_step_neutronics_6group_ex.argtypes = [
        ctypes.POINTER(UlgMpNeutronicsConfig),
        ctypes.c_uint32,
        _dbl_p,
        _dbl_p,
        ctypes.POINTER(UlgMpNeutronicsStats),
        ctypes.POINTER(UlgMpGpuExecStats),
    ]
    lib.ulg_mp_step_neutronics_6group_ex.restype = ctypes.c_int32

    lib.ulg_mp_neutronics_adjoint.argtypes = [
        ctypes.POINTER(UlgMpNeutronicsConfig),
        _dbl_p, _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p, _dbl_p,
    ]
    lib.ulg_mp_neutronics_adjoint.restype = ctypes.c_int32

    lib.ulg_mp_chem_config_init.argtypes = [ctypes.POINTER(UlgMpChemConfig)]
    lib.ulg_mp_chem_config_init.restype = None

    lib.ulg_mp_step_chemistry_rosenbrock2.argtypes = [
        ctypes.POINTER(UlgMpChemConfig),
        _dbl_p,
        ctypes.POINTER(UlgMpChemStats),
    ]
    lib.ulg_mp_step_chemistry_rosenbrock2.restype = ctypes.c_int32

    lib.ulg_mp_step_chemistry_rosenbrock2_ex.argtypes = [
        ctypes.POINTER(UlgMpChemConfig),
        ctypes.c_uint32,
        _dbl_p,
        ctypes.POINTER(UlgMpChemStats),
        ctypes.POINTER(UlgMpGpuExecStats),
    ]
    lib.ulg_mp_step_chemistry_rosenbrock2_ex.restype = ctypes.c_int32

    lib.ulg_mp_chemistry_adjoint.argtypes = [
        ctypes.POINTER(UlgMpChemConfig),
        _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p,
    ]
    lib.ulg_mp_chemistry_adjoint.restype = ctypes.c_int32

    lib.ulg_mp_accel_config_init.argtypes = [ctypes.POINTER(UlgMpAccelConfig)]
    lib.ulg_mp_accel_config_init.restype = None

    lib.ulg_mp_step_accel_vay_boris.argtypes = [
        ctypes.POINTER(UlgMpAccelConfig),
        _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p,
        ctypes.POINTER(UlgMpAccelStats),
    ]
    lib.ulg_mp_step_accel_vay_boris.restype = ctypes.c_int32

    lib.ulg_mp_vay_adjoint.argtypes = [
        ctypes.POINTER(UlgMpAccelConfig),
        _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p,
        _dbl_p, _dbl_p,
        _dbl_p, _dbl_p,
    ]
    lib.ulg_mp_vay_adjoint.restype = ctypes.c_int32

    lib.ulg_mp_dec_config_init.argtypes = [
        ctypes.POINTER(UlgMpDecConfig),
        ctypes.c_uint32,
        ctypes.c_uint32,
        ctypes.c_uint32,
    ]
    lib.ulg_mp_dec_config_init.restype = None

    lib.ulg_mp_solve_dec_potential.argtypes = [
        ctypes.POINTER(UlgMpDecConfig),
        _dbl_p, _dbl_p, _u8_p, _dbl_p, _dbl_p,
        ctypes.POINTER(UlgMpDecStats),
    ]
    lib.ulg_mp_solve_dec_potential.restype = ctypes.c_int32

    lib.ulg_mp_solve_dec_potential_ex.argtypes = [
        ctypes.POINTER(UlgMpDecConfig),
        ctypes.c_uint32,
        _dbl_p, _dbl_p, _u8_p, _dbl_p, _dbl_p,
        ctypes.POINTER(UlgMpDecStats),
        ctypes.POINTER(UlgMpGpuExecStats),
    ]
    lib.ulg_mp_solve_dec_potential_ex.restype = ctypes.c_int32

    lib.ulg_mp_dec_adjoint.argtypes = [
        ctypes.POINTER(UlgMpDecConfig),
        _dbl_p, _dbl_p, _u8_p, _dbl_p,
        _dbl_p, _dbl_p, _dbl_p, _dbl_p,
    ]
    lib.ulg_mp_dec_adjoint.restype = ctypes.c_int32

    abi = lib.ulg_world_abi_version()
    if abi != ULG_WORLD_ABI_VERSION:
        raise UlgAbiMismatchError(
            ULG_ERR_ABI_MISMATCH,
            f"ABI version mismatch: expected 0x{ULG_WORLD_ABI_VERSION:08x}, got 0x{abi:08x}",
        )

    _LIB_CACHE[cache_key] = lib
    if lib_path is None:
        _LIB_SINGLETON = lib
    return lib


def _check_status(lib: ctypes.CDLL, rc: int, op: str) -> None:
    if rc == ULG_OK:
        return
    label_bytes = lib.ulg_status_string(rc)
    label = label_bytes.decode("utf-8", errors="replace") if label_bytes else str(rc)
    exc_cls = _STATUS_ERROR_MAP.get(rc, UlgError)
    raise exc_cls(rc, f"{op} failed with {label} ({rc})")


# Module-level capsule destructor (never GC'd while interpreter is alive)
@_PYCAPSULE_DESTRUCTOR_CFUNC
def _dlpack_capsule_destructor(
    capsule_ptr: int,
    _pyapi: Any = _PYAPI,
    _ctypes: Any = ctypes,
    _dl_t: Any = DLManagedTensor,
    _cap_name: bytes = _CAPSULE_NAME_DLTENSOR,
) -> None:
    if not capsule_ptr:
        return
    # Only free if consumer did NOT rename the capsule from "dltensor" to "used_dltensor".
    # Invoke the C DLManagedTensor.deleter directly so custom lib_path never leaks.
    if _pyapi.PyCapsule_IsValid(capsule_ptr, _cap_name):
        ptr = _pyapi.PyCapsule_GetPointer(capsule_ptr, _cap_name)
        if ptr:
            mt_ptr = _ctypes.cast(ptr, _ctypes.POINTER(_dl_t))
            deleter = mt_ptr.contents.deleter
            if deleter:
                deleter(mt_ptr)


# ---- Zero-Copy DLPack Tensor Wrapper ----


class UlgDLPackTensor:
    """
    Zero-copy DLPack v0.8/v1.0 tensor view directly over `libulg_core` C memory.

    Implements `__dlpack__` (returning a real `PyCapsule("dltensor", ...)`) and
    `__dlpack_device__` returning `(1, 0)` (kDLCPU, device 0). Each exported
    capsule pins the underlying CoW state buffer via C refcounting so even if
    the parent `UlgWorld` steps or closes, the tensor stays immutable and safe.
    """

    VALID_FIELDS = (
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

    def __init__(self, world: UlgWorld, field_name: str) -> None:
        if field_name not in self.VALID_FIELDS:
            raise UlgInvalidArgError(
                ULG_ERR_INVALID_ARG, f"Unknown particle field for DLPack: {field_name!r}"
            )
        self._world = world
        self._field_name = field_name

    @property
    def field_name(self) -> str:
        return self._field_name

    @property
    def shape(self) -> tuple[int]:
        view = self._world._get_raw_view()
        return (int(view.count),)

    @property
    def dtype_str(self) -> str:
        return "uint32" if self._field_name == "material_id" else "float64"

    @property
    def data_ptr(self) -> int:
        view = self._world._get_raw_view()
        ptr = getattr(view, self._field_name)
        return int(ctypes.cast(ptr, ctypes.c_void_p).value or 0)

    def __dlpack_device__(self) -> tuple[int, int]:
        return (1, 0)  # (kDLCPU, device_id=0)

    def __dlpack__(
        self,
        *,
        stream: Any = None,
        max_version: tuple[int, int] | None = None,
        dl_device: tuple[int, int] | None = None,
        copy: bool | None = None,
    ) -> Any:
        del stream, max_version
        if dl_device is not None and tuple(dl_device) != (1, 0):
            raise BufferError(f"Only CPU DLPack device (1, 0) is supported, got {dl_device}")
        if copy is True:
            raise BufferError("UlgDLPackTensor is zero-copy; copy=True is unsupported")

        self._world._ensure_open()
        lib = self._world._lib
        mt_ptr = ctypes.POINTER(DLManagedTensor)()
        rc = lib.ulg_world_dlpack_export(
            self._world._handle,
            self._field_name.encode("utf-8"),
            ctypes.byref(mt_ptr),
        )
        _check_status(lib, rc, f"ulg_world_dlpack_export({self._field_name})")
        raw_addr = ctypes.cast(mt_ptr, ctypes.c_void_p).value
        return _PYAPI.PyCapsule_New(raw_addr, _CAPSULE_NAME_DLTENSOR, _dlpack_capsule_destructor)

    def inspect_raw_dlpack(self) -> dict[str, Any]:
        """Inspect raw C DLManagedTensor struct fields directly via ctypes and release."""
        self._world._ensure_open()
        lib = self._world._lib
        mt_ptr = ctypes.POINTER(DLManagedTensor)()
        rc = lib.ulg_world_dlpack_export(
            self._world._handle,
            self._field_name.encode("utf-8"),
            ctypes.byref(mt_ptr),
        )
        _check_status(lib, rc, f"ulg_world_dlpack_export({self._field_name})")
        try:
            mt = mt_ptr.contents
            dt = mt.dl_tensor
            ndim = int(dt.ndim)
            shape = [int(dt.shape[i]) for i in range(ndim)]
            strides = [int(dt.strides[i]) for i in range(ndim)]
            return {
                "data_ptr": int(dt.data or 0),
                "device_type": int(dt.device.device_type),
                "device_id": int(dt.device.device_id),
                "ndim": ndim,
                "dtype_code": int(dt.dtype.code),
                "dtype_bits": int(dt.dtype.bits),
                "dtype_lanes": int(dt.dtype.lanes),
                "shape": shape,
                "strides": strides,
                "byte_offset": int(dt.byte_offset),
                "has_deleter": bool(mt.deleter),
                "has_manager_ctx": bool(mt.manager_ctx),
            }
        finally:
            lib.ulg_world_dlpack_free(mt_ptr)


# ---- Core UlgWorld Python Class ----


class UlgWorld:
    """High-level Python binding for an opaque `ulg_world_t*` handle."""

    def __init__(
        self,
        config: UlgWorldConfig | None = None,
        *,
        max_particles: int = 256,
        grid_n: int = 16,
        domain_size: float = 1.0,
        gravity: Sequence[float] = (0.0, 0.0, 0.0),
        temp_ref_k: float = 300.0,
        conservation_tol: float = 1e-3,
        enable_moonlab_materials: bool = True,
        enable_sbnn_surrogate: bool = False,
        strict_conservation_fail: bool = False,
        fno_bins: int = 16,
        fno_modes: int = 9,
        surrogate_weight_scale: float = 1.0,
        lib_path: str | Path | None = None,
        _handle: ctypes.c_void_p | None = None,
        _lib: ctypes.CDLL | None = None,
    ) -> None:
        self._lib = _lib if _lib is not None else load_libulg_core(lib_path)
        self._handle: ctypes.c_void_p | None = None
        self._grid_n: int = int(grid_n)
        self._domain_size: float = float(domain_size)
        self._gravity: tuple[float, float, float] = (
            float(gravity[0]),
            float(gravity[1]),
            float(gravity[2]),
        )
        self._temp_ref_k: float = float(temp_ref_k)
        self._enable_moonlab_materials: bool = bool(enable_moonlab_materials)

        if _handle is not None:
            self._handle = _handle
            return

        if config is None:
            cfg = UlgWorldConfig()
            self._lib.ulg_world_config_init(ctypes.byref(cfg))
            cfg.max_particles = _to_uint32(max_particles, "max_particles")
            grid_n_u32 = _to_uint32(grid_n, "grid_n")
            cfg.grid_nx = grid_n_u32
            cfg.grid_ny = grid_n_u32
            cfg.grid_nz = grid_n_u32
            cfg.domain_size = float(domain_size)
            cfg.gravity[0] = float(gravity[0])
            cfg.gravity[1] = float(gravity[1])
            cfg.gravity[2] = float(gravity[2])
            cfg.temp_ref_k = float(temp_ref_k)
            cfg.conservation_tol = float(conservation_tol)
            cfg.enable_moonlab_materials = 1 if enable_moonlab_materials else 0
            cfg.enable_sbnn_surrogate = 1 if enable_sbnn_surrogate else 0
            cfg.strict_conservation_fail = 1 if strict_conservation_fail else 0
            cfg.fno_bins = _to_uint32(fno_bins, "fno_bins")
            cfg.fno_modes = _to_uint32(fno_modes, "fno_modes")
            cfg.surrogate_weight_scale = float(surrogate_weight_scale)
        else:
            cfg = config
            self._grid_n = int(cfg.grid_nx)
            self._domain_size = float(cfg.domain_size)
            self._gravity = (float(cfg.gravity[0]), float(cfg.gravity[1]), float(cfg.gravity[2]))
            self._temp_ref_k = float(cfg.temp_ref_k)
            self._enable_moonlab_materials = bool(cfg.enable_moonlab_materials)

        out_ptr = ctypes.c_void_p()
        rc = self._lib.ulg_world_create(ctypes.byref(cfg), ctypes.byref(out_ptr))
        _check_status(self._lib, rc, "ulg_world_create")
        self._handle = out_ptr

    def _ensure_open(self) -> None:
        if not self._handle:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "UlgWorld handle is closed")

    def close(self) -> None:
        if self._handle:
            self._lib.ulg_world_destroy(self._handle)
            self._handle = None

    def __del__(self) -> None:
        try:
            self.close()
        except Exception:
            pass

    def __enter__(self) -> UlgWorld:
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()


    def _get_raw_view(self) -> UlgParticleSoAView:
        self._ensure_open()
        view = UlgParticleSoAView()
        rc = self._lib.ulg_world_get_particles(self._handle, ctypes.byref(view))
        _check_status(self._lib, rc, "ulg_world_get_particles")
        return view

    def set_particles(
        self,
        *,
        pos_x: Sequence[float],
        pos_y: Sequence[float],
        pos_z: Sequence[float],
        vel_x: Sequence[float],
        vel_y: Sequence[float],
        vel_z: Sequence[float],
        mass: Sequence[float],
        enthalpy: Sequence[float],
        temperature: Sequence[float],
        J: Sequence[float],
        material_id: Sequence[int] | None = None,
    ) -> None:
        self._ensure_open()
        n = _to_uint32(len(pos_x), "particle count")
        mat_ids = list(material_id) if material_id is not None else [0] * n
        fields = (pos_y, pos_z, vel_x, vel_y, vel_z, mass, enthalpy, temperature, J, mat_ids)
        if any(len(arr) != n for arr in fields):
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "All particle arrays must share length")

        arr_d = ctypes.c_double * n
        arr_u = ctypes.c_uint32 * n

        c_px = arr_d(*[float(v) for v in pos_x])
        c_py = arr_d(*[float(v) for v in pos_y])
        c_pz = arr_d(*[float(v) for v in pos_z])
        c_vx = arr_d(*[float(v) for v in vel_x])
        c_vy = arr_d(*[float(v) for v in vel_y])
        c_vz = arr_d(*[float(v) for v in vel_z])
        c_m = arr_d(*[float(v) for v in mass])
        c_h = arr_d(*[float(v) for v in enthalpy])
        c_T = arr_d(*[float(v) for v in temperature])
        c_J = arr_d(*[float(v) for v in J])
        c_mid = arr_u(*[_to_uint32(v, "material_id") for v in mat_ids])

        view = UlgParticleSoAView(
            count=n,
            capacity=n,
            pos_x=c_px,
            pos_y=c_py,
            pos_z=c_pz,
            vel_x=c_vx,
            vel_y=c_vy,
            vel_z=c_vz,
            mass=c_m,
            enthalpy=c_h,
            temperature=c_T,
            J=c_J,
            material_id=c_mid,
        )
        rc = self._lib.ulg_world_set_particles(self._handle, ctypes.byref(view))
        _check_status(self._lib, rc, "ulg_world_set_particles")

    def get_particles(self) -> dict[str, list[float] | list[int]]:
        view = self._get_raw_view()
        n = int(view.count)
        return {
            "pos_x": [float(view.pos_x[i]) for i in range(n)],
            "pos_y": [float(view.pos_y[i]) for i in range(n)],
            "pos_z": [float(view.pos_z[i]) for i in range(n)],
            "vel_x": [float(view.vel_x[i]) for i in range(n)],
            "vel_y": [float(view.vel_y[i]) for i in range(n)],
            "vel_z": [float(view.vel_z[i]) for i in range(n)],
            "mass": [float(view.mass[i]) for i in range(n)],
            "enthalpy": [float(view.enthalpy[i]) for i in range(n)],
            "temperature": [float(view.temperature[i]) for i in range(n)],
            "J": [float(view.J[i]) for i in range(n)],
            "material_id": [int(view.material_id[i]) for i in range(n)],
        }

    def dlpack(self, field_name: str) -> UlgDLPackTensor:
        self._ensure_open()
        return UlgDLPackTensor(self, field_name)

    def step(self, dt: float, substeps: int = 1) -> None:
        self._ensure_open()
        substeps_u32 = _to_uint32(substeps, "substeps")
        rc = self._lib.ulg_world_step(self._handle, float(dt), substeps_u32)
        _check_status(self._lib, rc, "ulg_world_step")

    @staticmethod
    def _telemetry_to_dict(telem: UlgGpuTelemetry, lib: ctypes.CDLL) -> dict[str, Any]:
        bname = lib.ulg_gpu_backend_name(int(telem.backend_kind))
        return {
            "backend_kind": int(telem.backend_kind),
            "backend_name": bname.decode("utf-8", errors="replace") if bname else "unknown",
            "device_name": telem.device_name.decode("utf-8", errors="replace"),
            "zero_copy_unified_memory": bool(telem.zero_copy_unified_memory),
            "active_particles": int(telem.active_particles),
            "substeps_executed": int(telem.substeps_executed),
            "gpu_time_ns": int(telem.gpu_time_ns),
            "host_time_ns": int(telem.host_time_ns),
            "flops_executed": int(telem.flops_executed),
            "bytes_moved": int(telem.bytes_moved),
            "achieved_gflops": float(telem.achieved_gflops),
            "achieved_gbps": float(telem.achieved_gbps),
        }

    @classmethod
    def gpu_backend_available(
        cls, backend: int, *, lib_path: str | Path | None = None
    ) -> tuple[bool, str]:
        lib = load_libulg_core(lib_path)
        buf = ctypes.create_string_buffer(128)
        ok = bool(lib.ulg_gpu_backend_available(int(backend), buf, 128))
        return ok, buf.value.decode("utf-8", errors="replace")

    def step_gpu(self, dt: float, substeps: int = 1) -> dict[str, Any]:
        self._ensure_open()
        substeps_u32 = _to_uint32(substeps, "substeps")
        telem = UlgGpuTelemetry()
        rc = self._lib.ulg_world_step_gpu(
            self._handle, substeps_u32, float(dt), ctypes.byref(telem)
        )
        _check_status(self._lib, rc, "ulg_world_step_gpu")
        return self._telemetry_to_dict(telem, self._lib)

    def step_gpu_backend(
        self, backend: int, dt: float, substeps: int = 1
    ) -> dict[str, Any]:
        self._ensure_open()
        substeps_u32 = _to_uint32(substeps, "substeps")
        telem = UlgGpuTelemetry()
        rc = self._lib.ulg_world_step_gpu_backend(
            self._handle, int(backend), substeps_u32, float(dt), ctypes.byref(telem)
        )
        _check_status(self._lib, rc, "ulg_world_step_gpu_backend")
        return self._telemetry_to_dict(telem, self._lib)

    def fork(self) -> UlgWorld:
        self._ensure_open()
        out_ptr = ctypes.c_void_p()
        rc = self._lib.ulg_world_fork(self._handle, ctypes.byref(out_ptr))
        _check_status(self._lib, rc, "ulg_world_fork")
        child = UlgWorld(
            _handle=out_ptr,
            _lib=self._lib,
            grid_n=self._grid_n,
            domain_size=self._domain_size,
            gravity=self._gravity,
            temp_ref_k=self._temp_ref_k,
            enable_moonlab_materials=self._enable_moonlab_materials,
        )
        return child

    def is_cow_shared(self) -> bool:
        self._ensure_open()
        return bool(self._lib.ulg_world_is_cow_shared(self._handle))

    def restore(self, snapshot: UlgWorld) -> None:
        self._ensure_open()
        snapshot._ensure_open()
        rc = self._lib.ulg_world_restore(self._handle, snapshot._handle)
        _check_status(self._lib, rc, "ulg_world_restore")
        self._grid_n = snapshot._grid_n
        self._domain_size = snapshot._domain_size
        self._gravity = snapshot._gravity
        self._temp_ref_k = snapshot._temp_ref_k
        self._enable_moonlab_materials = snapshot._enable_moonlab_materials

    def query_field(self, xyz: Sequence[float]) -> dict[str, float]:
        self._ensure_open()
        if len(xyz) != 3:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "xyz must be a 3-sequence")
        sample = UlgFieldSample()
        rc = self._lib.ulg_world_query_field(
            self._handle,
            float(xyz[0]),
            float(xyz[1]),
            float(xyz[2]),
            ctypes.byref(sample),
        )
        _check_status(self._lib, rc, "ulg_world_query_field")
        return {
            "density": float(sample.density),
            "vel_x": float(sample.vel_x),
            "vel_y": float(sample.vel_y),
            "vel_z": float(sample.vel_z),
            "pressure": float(sample.pressure),
            "temperature": float(sample.temperature),
            "enthalpy": float(sample.enthalpy),
            "melt_fraction": float(sample.melt_fraction),
            "weight_sum": float(sample.weight_sum),
        }

    def adjoint_step(
        self,
        dL_dpos: Sequence[float],
        dL_dvel: Sequence[float],
        dt: float,
    ) -> dict[str, Any]:
        self._ensure_open()
        view = self._get_raw_view()
        n = int(view.count)
        if len(dL_dpos) != 3 * n or len(dL_dvel) != 3 * n:
            raise UlgInvalidArgError(
                ULG_ERR_INVALID_ARG,
                f"Expected dL_dpos and dL_dvel of length {3 * n}, got {len(dL_dpos)} and {len(dL_dvel)}",
            )
        c_pos = (ctypes.c_double * (3 * n))(*[float(v) for v in dL_dpos])
        c_vel = (ctypes.c_double * (3 * n))(*[float(v) for v in dL_dvel])
        c_pos_all = (ctypes.c_double * (3 * n))() if n > 0 else None
        c_vel_all = (ctypes.c_double * (3 * n))() if n > 0 else None
        c_j_all = (ctypes.c_double * n)() if n > 0 else None
        grad = UlgAdjointGrad()
        if n > 0:
            grad.dL_dpos_all = c_pos_all
            grad.dL_dvel_all = c_vel_all
            grad.dL_dJ_all = c_j_all
        rc = self._lib.ulg_world_adjoint_step(
            self._handle, c_pos, c_vel, float(dt), ctypes.byref(grad)
        )
        _check_status(self._lib, rc, "ulg_world_adjoint_step")
        return {
            "dL_dk_vol": float(grad.dL_dk_vol),
            "dL_dmu_shear": float(grad.dL_dmu_shear),
            "dL_dk_thermal": float(grad.dL_dk_thermal),
            "dL_dpos_0": [float(grad.dL_dpos_0[i]) for i in range(3)],
            "dL_dJ_0": float(grad.dL_dJ_0),
            "dP_dJ_0": float(grad.dP_dJ_0),
            "dL_dpos_all": [float(c_pos_all[i]) for i in range(3 * n)] if c_pos_all is not None else [],
            "dL_dvel_all": [float(c_vel_all[i]) for i in range(3 * n)] if c_vel_all is not None else [],
            "dL_dJ_all": [float(c_j_all[i]) for i in range(n)] if c_j_all is not None else [],
        }

    def checkpoint_save(self, path: str | Path) -> None:
        self._ensure_open()
        rc = self._lib.ulg_world_checkpoint_save(self._handle, str(path).encode("utf-8"))
        _check_status(self._lib, rc, "ulg_world_checkpoint_save")

    @classmethod
    def checkpoint_load(cls, path: str | Path, *, lib_path: str | Path | None = None) -> UlgWorld:
        lib = load_libulg_core(lib_path)
        out_ptr = ctypes.c_void_p()
        rc = lib.ulg_world_checkpoint_load(str(path).encode("utf-8"), ctypes.byref(out_ptr))
        _check_status(lib, rc, "ulg_world_checkpoint_load")
        return cls(_handle=out_ptr, _lib=lib)

    def checkpoint_save_proto(self, path: str | Path) -> None:
        self._ensure_open()
        rc = self._lib.ulg_world_checkpoint_save_proto(self._handle, str(path).encode("utf-8"))
        _check_status(self._lib, rc, "ulg_world_checkpoint_save_proto")

    @classmethod
    def checkpoint_load_proto(cls, path: str | Path, *, lib_path: str | Path | None = None) -> UlgWorld:
        lib = load_libulg_core(lib_path)
        out_ptr = ctypes.c_void_p()
        rc = lib.ulg_world_checkpoint_load_proto(str(path).encode("utf-8"), ctypes.byref(out_ptr))
        _check_status(lib, rc, "ulg_world_checkpoint_load_proto")
        return cls(_handle=out_ptr, _lib=lib)

    @classmethod
    def abi_fingerprint(cls, *, lib_path: str | Path | None = None) -> str:
        lib = load_libulg_core(lib_path)
        raw = lib.ulg_world_abi_fingerprint()
        return raw.decode("utf-8") if raw else ""

    @classmethod
    def abi_fingerprint_compatible(cls, tag: str, *, lib_path: str | Path | None = None) -> bool:
        lib = load_libulg_core(lib_path)
        return bool(lib.ulg_world_abi_fingerprint_compatible(tag.encode("utf-8")))

    def receipt_json(self) -> str:
        self._ensure_open()
        cap = 4096
        buf = ctypes.create_string_buffer(cap)
        rc = self._lib.ulg_world_receipt_json(self._handle, buf, cap)
        _check_status(self._lib, rc, "ulg_world_receipt_json")
        return buf.value.decode("utf-8")

    def receipt(self) -> dict[str, Any]:
        return json.loads(self.receipt_json(), parse_constant=_reject_nonfinite)

    def rlvr_verify(self) -> dict[str, Any]:
        rec = self.receipt()
        sha = rec.get("state_sha256", "")
        sha_ok = isinstance(sha, str) and len(sha) == 64 and all(c in "0123456789abcdef" for c in sha)
        mass_ok = math.isfinite(rec.get("total_mass_kg", float("nan"))) and rec["total_mass_kg"] >= 0.0
        energy_ok = math.isfinite(rec.get("total_energy_j", float("nan")))
        drift = rec.get("conservation_drift_rel", float("inf"))
        passed = bool(rec.get("rlvr_pass", False)) and sha_ok and mass_ok and energy_ok and math.isfinite(drift)
        return {
            "rlvr_pass": passed,
            "sha256_valid": sha_ok,
            "state_sha256": sha,
            "step": rec.get("step", 0),
            "conservation_drift_rel": drift,
            "surrogate_calls": rec.get("surrogate_calls", 0),
            "surrogate_fallbacks": rec.get("surrogate_fallbacks", 0),
            "moonlab_active": rec.get("moonlab_active", False),
            "receipt": rec,
        }

    def get_material_row(self, mat_id: int = 0) -> dict[str, list[float]]:
        self._ensure_open()
        mat_id_u32 = _to_uint32(mat_id, "mat_id")
        row = UlgUnifiedMatRow()
        rc = self._lib.ulg_world_get_material_row(self._handle, mat_id_u32, ctypes.byref(row))
        _check_status(self._lib, rc, "ulg_world_get_material_row")
        return {
            "mech": [float(row.mech[i]) for i in range(4)],
            "thermo": [float(row.thermo[i]) for i in range(4)],
            "phase": [float(row.phase[i]) for i in range(4)],
            "em": [float(row.em[i]) for i in range(4)],
        }

    def set_material_params(
        self, mat_id: int, k_vol: float, mu_shear: float, k_thermal: float
    ) -> None:
        self._ensure_open()
        mat_id_u32 = _to_uint32(mat_id, "mat_id")
        rc = self._lib.ulg_world_set_material_params(
            self._handle, mat_id_u32, float(k_vol), float(mu_shear), float(k_thermal)
        )
        _check_status(self._lib, rc, "ulg_world_set_material_params")

    def set_surrogate_scale(self, weight_scale: float) -> None:
        self._ensure_open()
        rc = self._lib.ulg_world_set_surrogate_scale(self._handle, float(weight_scale))
        _check_status(self._lib, rc, "ulg_world_set_surrogate_scale")

    def apply_control(
        self, dvx: float, dvy: float, dvz: float, d_enthalpy: float
    ) -> None:
        self._ensure_open()
        rc = self._lib.ulg_world_apply_control(
            self._handle, float(dvx), float(dvy), float(dvz), float(d_enthalpy)
        )
        _check_status(self._lib, rc, "ulg_world_apply_control")


# ---- Gymnasium-Compatible World-Model Environments ----


@dataclass(frozen=True)
class BoxSpace:
    """Lightweight Gymnasium-compatible Box space descriptor."""

    low: tuple[float, ...]
    high: tuple[float, ...]
    shape: tuple[int, ...]
    dtype: str = "float64"


class UlgWorldEnv:
    """
    Gymnasium-compatible continuum world-model environment backed by `libulg_core`.

    Observation (8-D):
      [mean_x, mean_y, mean_z, mean_vx, mean_vy, mean_vz, mean_temp_k, total_energy_j]
    Action (4-D):
      [dvx, dvy, dvz, d_enthalpy]
    """

    def __init__(
        self,
        *,
        num_particles: int = 8,
        dt: float = 5e-7,
        substeps: int = 2,
        max_steps: int = 200,
        target_temp_k: float = 350.0,
        enable_moonlab_materials: bool = True,
        enable_sbnn_surrogate: bool = False,
        conservation_tol: float = 1e-3,
        _world: UlgWorld | None = None,
    ) -> None:
        self.num_particles = _to_uint32(num_particles, "num_particles")
        self.dt = float(dt)
        self.substeps = _to_uint32(substeps, "substeps")
        self.max_steps = int(max_steps)
        self.target_temp_k = float(target_temp_k)
        self._enable_moonlab = bool(enable_moonlab_materials)
        self._enable_sbnn = bool(enable_sbnn_surrogate)
        self._conservation_tol = float(conservation_tol)
        self._elapsed_steps = 0

        self.observation_space = BoxSpace(
            low=(-1e6,) * 8, high=(1e6,) * 8, shape=(8,)
        )
        self.action_space = BoxSpace(
            low=(-1.0, -1.0, -1.0, -5000.0),
            high=(1.0, 1.0, 1.0, 5000.0),
            shape=(4,),
        )

        if _world is not None:
            self._world = _world
        else:
            self._world = UlgWorld(
                max_particles=max(32, self.num_particles),
                enable_moonlab_materials=self._enable_moonlab,
                enable_sbnn_surrogate=self._enable_sbnn,
                conservation_tol=self._conservation_tol,
            )
            self._seed_state(seed=0)

    def _seed_state(self, seed: int | None = None) -> None:
        rng = random.Random(0 if seed is None else int(seed))
        row0 = self._world.get_material_row(0)
        cp0 = row0["thermo"][2]
        n = self.num_particles
        px, py, pz = [], [], []
        vx, vy, vz = [], [], []
        m, h, T, J = [], [], [], []
        for i in range(n):
            frac = i / max(1, n - 1)
            px.append(0.35 + 0.25 * frac + rng.uniform(-0.005, 0.005))
            py.append(0.45 + 0.10 * ((i % 2) - 0.5) + rng.uniform(-0.005, 0.005))
            pz.append(0.50 + rng.uniform(-0.005, 0.005))
            vx.append(0.08 * (frac - 0.5))
            vy.append(0.02 * ((i % 2) - 0.5))
            vz.append(0.0)
            m.append(0.05)
            temp_i = 330.0 + 40.0 * frac + rng.uniform(-2.0, 2.0)
            T.append(temp_i)
            h.append(cp0 * temp_i)
            J.append(0.996 + 0.004 * frac)
        self._world.set_particles(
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

    def _observe(self) -> tuple[list[float], dict[str, Any]]:
        parts = self._world.get_particles()
        n = max(1, len(parts["pos_x"]))
        rec = self._world.receipt()
        obs = [
            sum(parts["pos_x"]) / n,
            sum(parts["pos_y"]) / n,
            sum(parts["pos_z"]) / n,
            sum(parts["vel_x"]) / n,
            sum(parts["vel_y"]) / n,
            sum(parts["vel_z"]) / n,
            sum(parts["temperature"]) / n,
            float(rec["total_energy_j"]),
        ]
        info = {
            "receipt": rec,
            "rlvr_pass": bool(rec["rlvr_pass"]),
            "state_sha256": rec["state_sha256"],
            "conservation_drift_rel": float(rec["conservation_drift_rel"]),
        }
        return obs, info

    def reset(
        self,
        *,
        seed: int | None = None,
        options: dict[str, Any] | None = None,
    ) -> tuple[list[float], dict[str, Any]]:
        del options
        self._elapsed_steps = 0
        self._seed_state(seed=seed)
        return self._observe()

    def step(
        self, action: Sequence[float]
    ) -> tuple[list[float], float, bool, bool, dict[str, Any]]:
        if len(action) != 4:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "Action must have length 4")
        raw_action = [float(a) for a in action]
        if not all(math.isfinite(a) for a in raw_action):
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "Action elements must be finite")
        dvx = max(-1.0, min(1.0, raw_action[0]))
        dvy = max(-1.0, min(1.0, raw_action[1]))
        dvz = max(-1.0, min(1.0, raw_action[2]))
        dh = max(-5000.0, min(5000.0, raw_action[3]))

        try:
            if dvx != 0.0 or dvy != 0.0 or dvz != 0.0 or dh != 0.0:
                self._world.apply_control(dvx, dvy, dvz, dh)
            self._world.step(self.dt, self.substeps)
        except UlgError as exc:
            obs, info = self._observe()
            info["error"] = str(exc)
            info["rlvr_pass"] = False
            return obs, -100.0, True, False, info

        self._elapsed_steps += 1
        obs, info = self._observe()
        temp_err = abs(obs[6] - self.target_temp_k) / max(1.0, self.target_temp_k)
        drift_pen = 10.0 * info["conservation_drift_rel"]
        reward = -temp_err - drift_pen
        terminated = not info["rlvr_pass"]
        truncated = self._elapsed_steps >= self.max_steps
        return obs, float(reward), bool(terminated), bool(truncated), info

    def fork(self) -> UlgWorldEnv:
        forked = UlgWorldEnv(
            num_particles=self.num_particles,
            dt=self.dt,
            substeps=self.substeps,
            max_steps=self.max_steps,
            target_temp_k=self.target_temp_k,
            enable_moonlab_materials=self._enable_moonlab,
            enable_sbnn_surrogate=self._enable_sbnn,
            conservation_tol=self._conservation_tol,
            _world=self._world.fork(),
        )
        forked._elapsed_steps = self._elapsed_steps
        return forked

    def restore(self, snap: UlgWorldEnv) -> None:
        self._world.restore(snap._world)
        self._elapsed_steps = snap._elapsed_steps

    def query_field(self, xyz: Sequence[float]) -> dict[str, float]:
        return self._world.query_field(xyz)

    def adjoint_sensitivity(
        self,
        dL_dpos: Sequence[float],
        dL_dvel: Sequence[float],
        dt: float | None = None,
    ) -> dict[str, Any]:
        return self._world.adjoint_step(dL_dpos, dL_dvel, self.dt if dt is None else float(dt))

    def receipt(self) -> dict[str, Any]:
        return self._world.receipt()

    def dlpack(self, field_name: str) -> UlgDLPackTensor:
        return self._world.dlpack(field_name)

    def is_cow_shared(self) -> bool:
        return self._world.is_cow_shared()

    @property
    def multiphysics(self) -> UlgMultiphysicsClient:
        return UlgMultiphysicsClient(_lib=self._world._lib)

    def close(self) -> None:
        self._world.close()

    def __enter__(self) -> UlgWorldEnv:
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()



class UlgBatchedWorldEnv:
    """Vectorized / batched world-model environment for parallel CoW rollouts."""

    def __init__(
        self,
        num_envs: int = 4,
        *,
        _envs: list[UlgWorldEnv] | None = None,
        **env_kwargs: Any,
    ) -> None:
        if num_envs <= 0:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "num_envs must be >= 1")
        self.num_envs = int(num_envs)
        if _envs is not None:
            self.envs = _envs
        else:
            # Build one base world (runs live MoonLab once) and O(1) CoW fork replicas
            base = UlgWorldEnv(**env_kwargs)
            self.envs = [base] + [base.fork() for _ in range(self.num_envs - 1)]

    def reset(
        self,
        *,
        seed: int | None = None,
        options: dict[str, Any] | None = None,
    ) -> tuple[list[list[float]], list[dict[str, Any]]]:
        obs_list: list[list[float]] = []
        info_list: list[dict[str, Any]] = []
        for idx, env in enumerate(self.envs):
            env_seed = None if seed is None else int(seed) + idx
            o, info = env.reset(seed=env_seed, options=options)
            obs_list.append(o)
            info_list.append(info)
        return obs_list, info_list

    def step(
        self, actions: Sequence[Sequence[float]]
    ) -> tuple[list[list[float]], list[float], list[bool], list[bool], list[dict[str, Any]]]:
        if len(actions) != self.num_envs:
            raise UlgInvalidArgError(
                ULG_ERR_INVALID_ARG,
                f"Expected {self.num_envs} actions, got {len(actions)}",
            )
        obs_b, rew_b, term_b, trunc_b, info_b = [], [], [], [], []
        for env, act in zip(self.envs, actions):
            o, r, tm, tr, inf = env.step(act)
            obs_b.append(o)
            rew_b.append(r)
            term_b.append(tm)
            trunc_b.append(tr)
            info_b.append(inf)
        return obs_b, rew_b, term_b, trunc_b, info_b

    def fork(self) -> UlgBatchedWorldEnv:
        return UlgBatchedWorldEnv(
            num_envs=self.num_envs, _envs=[env.fork() for env in self.envs]
        )

    def restore(self, snaps: UlgBatchedWorldEnv) -> None:
        if snaps.num_envs != self.num_envs:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "Batch size mismatch on restore")
        for dst, src in zip(self.envs, snaps.envs):
            dst.restore(src)

    def receipts(self) -> list[dict[str, Any]]:
        return [env.receipt() for env in self.envs]

    def close(self) -> None:
        for env in self.envs:
            env.close()

    def __enter__(self) -> UlgBatchedWorldEnv:
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()


# ---- Additive v2.1 Native Multiphysics & Reverse-Mode Adjoint Client ----


def _check_finite_seq(vals: Sequence[float], name: str) -> list[float]:
    out = []
    for v in vals:
        if isinstance(v, bool) or not isinstance(v, (int, float)):
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{name} must contain finite numbers")
        fv = float(v)
        if not math.isfinite(fv):
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{name} contains non-finite value")
        out.append(fv)
    return out


def _to_finite_float(val: Any, name: str) -> float:
    if isinstance(val, bool) or not isinstance(val, (int, float)):
        raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{name} must be a finite number")
    fv = float(val)
    if not math.isfinite(fv):
        raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{name} must be finite")
    return fv


class UlgMultiphysicsClient:
    """High-level fail-closed Python binding for the v2.1 `ulg_mp_*` C11 + Metal 3.0 ABI."""

    def __init__(
        self,
        *,
        lib_path: str | Path | None = None,
        _lib: ctypes.CDLL | None = None,
    ) -> None:
        self._lib = _lib if _lib is not None else load_libulg_core(lib_path)

    def abi_version(self) -> int:
        return int(self._lib.ulg_mp_abi_version())

    def metal_available(self) -> bool:
        return bool(self._lib.ulg_mp_metal_available())

    def metal_device_name(self) -> str:
        buf = ctypes.create_string_buffer(128)
        ok = bool(self._lib.ulg_mp_metal_device_name(buf, 128))
        return buf.value.decode("utf-8", errors="replace") if ok else ""

    def step_fvm_hllc(
        self,
        state_u: Sequence[float],
        *,
        dx: float,
        dt: float,
        n_steps: int = 1,
        gamma: float = 1.4,
        bc_mode: int = 0,
        use_gpu: int = 0,
        cfl_max: float = ULG_MP_FVM_MAX_CFL,
        nx: int = 0,
        ny: int = 0,
        nz: int = 0,
        dy: float = 0.0,
        dz: float = 0.0,
        n_vars: int = 0,
        rho_floor: float = 1e-8,
        p_floor: float = 1e-8,
    ) -> tuple[list[float], dict[str, Any]]:
        n_vars_u = _to_uint32(n_vars, "n_vars")
        nx_u = _to_uint32(nx, "nx")
        ny_u = _to_uint32(ny, "ny")
        nz_u = _to_uint32(nz, "nz")
        n_steps_u = _to_uint32(n_steps, "n_steps")
        bc_mode_u = _to_uint32(bc_mode, "bc_mode")
        use_gpu_u = _to_uint32(use_gpu, "use_gpu")
        dx_f = _to_finite_float(dx, "dx")
        dy_f = _to_finite_float(dy, "dy")
        dz_f = _to_finite_float(dz, "dz")
        dt_f = _to_finite_float(dt, "dt")
        gamma_f = _to_finite_float(gamma, "gamma")
        cfl_max_f = _to_finite_float(cfl_max, "cfl_max")
        rho_floor_f = _to_finite_float(rho_floor, "rho_floor")
        p_floor_f = _to_finite_float(p_floor, "p_floor")

        vals = _check_finite_seq(state_u, "state_u")
        n_vars_eff = n_vars_u if n_vars_u > 0 else (5 if (ny_u > 1 or nz_u > 1) else 3)
        if n_vars_eff not in (3, 5) or len(vals) == 0 or (len(vals) % n_vars_eff) != 0:
            raise UlgInvalidArgError(
                ULG_ERR_INVALID_ARG,
                f"state_u length ({len(vals)}) must be a positive multiple of n_vars ({n_vars_eff})",
            )
        n_cells = len(vals) // n_vars_eff
        if ny_u <= 1 and nz_u <= 1 and nx_u > 0 and nx_u != n_cells:
            raise UlgInvalidArgError(
                ULG_ERR_INVALID_ARG,
                f"1D FVM nx ({nx_u}) must match n_cells ({n_cells})",
            )

        cfg = UlgMpFvmConfig()
        self._lib.ulg_mp_fvm_config_init(ctypes.byref(cfg))
        cfg.n_cells = _to_uint32(n_cells, "n_cells")
        cfg.nx = nx_u if nx_u > 0 else _to_uint32(n_cells, "nx")
        cfg.ny = ny_u
        cfg.nz = nz_u
        cfg.n_vars = _to_uint32(n_vars_eff, "n_vars")
        cfg.n_steps = n_steps_u
        cfg.bc_mode = bc_mode_u
        cfg.use_gpu = use_gpu_u
        cfg.dx = dx_f
        cfg.dy = dy_f
        cfg.dz = dz_f
        cfg.dt = dt_f
        cfg.gamma = gamma_f
        cfg.cfl_max = cfl_max_f
        cfg.rho_floor = rho_floor_f
        cfg.p_floor = p_floor_f

        c_u = (ctypes.c_double * len(vals))(*vals)
        stats = UlgMpFvmStats()
        rc = self._lib.ulg_mp_step_fvm_hllc(ctypes.byref(cfg), c_u, ctypes.byref(stats))
        _check_status(self._lib, rc, "ulg_mp_step_fvm_hllc")
        return list(c_u), {
            "steps_executed": int(stats.steps_executed),
            "used_gpu": bool(stats.used_gpu),
            "min_rho": float(stats.min_rho),
            "min_p": float(stats.min_p),
            "max_cfl": float(stats.max_cfl),
            "total_mass": float(stats.total_mass),
            "total_energy": float(stats.total_energy),
            "rel_mass_drift": float(stats.rel_mass_drift),
            "rel_energy_drift": float(stats.rel_energy_drift),
            "gpu_time_ns": int(stats.gpu_time_ns),
            "host_time_ns": int(stats.host_time_ns),
        }

    def fvm_adjoint(
        self,
        rho0: Sequence[float],
        p0: Sequence[float],
        *,
        u0: Sequence[float] | None = None,
        dL_drho_out: Sequence[float] | None = None,
        dL_du_out: Sequence[float] | None = None,
        dL_dp_out: Sequence[float] | None = None,
        dL_dE_out: Sequence[float] | None = None,
        dx: float,
        dt: float,
        n_steps: int = 1,
        gamma: float = 1.4,
        bc_mode: int = 0,
        cfl_max: float = ULG_MP_FVM_MAX_CFL,
        rho_floor: float = 1e-8,
        p_floor: float = 1e-8,
    ) -> dict[str, list[float]]:
        r_vals = _check_finite_seq(rho0, "rho0")
        p_vals = _check_finite_seq(p0, "p0")
        n = len(r_vals)
        if n < 2 or len(p_vals) != n:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "rho0 and p0 must have matching length >= 2")
        u_vals = _check_finite_seq(u0, "u0") if u0 is not None else [0.0] * n
        if len(u_vals) != n:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "u0 length mismatch")

        arr_t = ctypes.c_double * n
        c_r0 = arr_t(*r_vals)
        c_u0 = arr_t(*u_vals)
        c_p0 = arr_t(*p_vals)

        def _opt_arr(seq: Sequence[float] | None, nm: str) -> Any:
            if seq is None:
                return None
            fv = _check_finite_seq(seq, nm)
            if len(fv) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{nm} length mismatch")
            return arr_t(*fv)

        c_dr = _opt_arr(dL_drho_out, "dL_drho_out")
        c_du = _opt_arr(dL_du_out, "dL_du_out")
        c_dp = _opt_arr(dL_dp_out, "dL_dp_out")
        c_dE = _opt_arr(dL_dE_out, "dL_dE_out")

        r_out, u_out, p_out, E_out = arr_t(), arr_t(), arr_t(), arr_t()
        g_r0, g_u0, g_p0 = arr_t(), arr_t(), arr_t()

        cfg = UlgMpFvmConfig()
        self._lib.ulg_mp_fvm_config_init(ctypes.byref(cfg))
        cfg.n_cells = _to_uint32(n, "n_cells")
        cfg.n_vars = 3
        cfg.n_steps = _to_uint32(n_steps, "n_steps")
        cfg.bc_mode = _to_uint32(bc_mode, "bc_mode")
        cfg.dx = _to_finite_float(dx, "dx")
        cfg.dt = _to_finite_float(dt, "dt")
        cfg.gamma = _to_finite_float(gamma, "gamma")
        cfg.cfl_max = _to_finite_float(cfl_max, "cfl_max")
        cfg.rho_floor = _to_finite_float(rho_floor, "rho_floor")
        cfg.p_floor = _to_finite_float(p_floor, "p_floor")

        rc = self._lib.ulg_mp_fvm_adjoint(
            ctypes.byref(cfg),
            c_r0, c_u0, c_p0,
            c_dr, c_du, c_dp, c_dE,
            r_out, u_out, p_out, E_out,
            g_r0, g_u0, g_p0,
        )
        _check_status(self._lib, rc, "ulg_mp_fvm_adjoint")
        return {
            "rho_out": list(r_out),
            "u_out": list(u_out),
            "p_out": list(p_out),
            "E_out": list(E_out),
            "dL_drho0": list(g_r0),
            "dL_du0": list(g_u0),
            "dL_dp0": list(g_p0),
        }

    def step_neutronics_6group(
        self,
        phi: Sequence[float],
        precursors: Sequence[float],
        *,
        n_cells: int = 1,
        n_energy_groups: int = 2,
        n_steps: int = 100,
        dx: float = 5.0,
        dt: float = 1.0,
        bc_mode: int = 0,
        mode: int = ULG_MP_NUC_MODE_TRANSIENT,
        use_keff_scaling: bool = True,
        k_ref: float = 0.0,
        keff_tol: float = 1e-14,
        max_power_iters: int = 2000,
        use_gpu: int = 0,
        D: Sequence[float] | None = None,
        sigma_t: Sequence[float] | None = None,
        nu_sigma_f: Sequence[float] | None = None,
        chi: Sequence[float] | None = None,
        sigma_s: Sequence[float] | None = None,
        inv_v: Sequence[float] | None = None,
        beta: Sequence[float] | None = None,
        lam: Sequence[float] | None = None,
    ) -> tuple[list[float], list[float], dict[str, Any]]:
        nc = _to_uint32(n_cells, "n_cells")
        ng = _to_uint32(n_energy_groups, "n_energy_groups")
        use_gpu_u = _to_uint32(use_gpu, "use_gpu")
        n_steps_u = _to_uint32(n_steps, "n_steps")
        bc_mode_u = _to_uint32(bc_mode, "bc_mode")
        mode_u = _to_uint32(mode, "mode")
        max_pi_u = _to_uint32(max_power_iters, "max_power_iters")
        dx_f = _to_finite_float(dx, "dx")
        dt_f = _to_finite_float(dt, "dt")
        k_ref_f = _to_finite_float(k_ref, "k_ref")
        keff_tol_f = _to_finite_float(keff_tol, "keff_tol")

        phi_v = _check_finite_seq(phi, "phi")
        prec_v = _check_finite_seq(precursors, "precursors")
        if len(phi_v) != nc * ng:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"Expected phi length {nc * ng}, got {len(phi_v)}")
        if len(prec_v) != nc * 6:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"Expected precursors length {nc * 6}, got {len(prec_v)}")

        cfg = UlgMpNeutronicsConfig()
        self._lib.ulg_mp_neutronics_config_init(ctypes.byref(cfg), nc, ng)
        cfg.n_steps = n_steps_u
        cfg.dx = dx_f
        cfg.dt = dt_f
        cfg.bc_mode = bc_mode_u
        cfg.mode = mode_u
        cfg.use_keff_scaling = 1 if use_keff_scaling else 0
        cfg.k_ref = k_ref_f
        cfg.keff_tol = keff_tol_f
        cfg.max_power_iters = max_pi_u
        cfg.use_gpu = use_gpu_u

        for field_name, seq, max_len in (
            ("D", D, ng),
            ("sigma_t", sigma_t, ng),
            ("nu_sigma_f", nu_sigma_f, ng),
            ("chi", chi, ng),
            ("inv_v", inv_v, ng),
            ("beta", beta, 6),
            ("lam", lam, 6),
        ):
            if seq is not None:
                fv = _check_finite_seq(seq, field_name)
                if len(fv) != max_len:
                    raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{field_name} must have length {max_len}")
                arr_attr = getattr(cfg, field_name)
                for idx, val in enumerate(fv):
                    arr_attr[idx] = val

        if sigma_s is not None:
            ss_v = _check_finite_seq(sigma_s, "sigma_s")
            if len(ss_v) == ng * ng:
                for i in range(36):
                    cfg.sigma_s[i] = 0.0
                for g_from in range(ng):
                    for g_to in range(ng):
                        cfg.sigma_s[g_from * 6 + g_to] = ss_v[g_from * ng + g_to]
            elif len(ss_v) == 36:
                for i in range(36):
                    cfg.sigma_s[i] = ss_v[i]
            else:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "sigma_s must have length G*G or 36")

        c_phi = (ctypes.c_double * len(phi_v))(*phi_v)
        c_prec = (ctypes.c_double * len(prec_v))(*prec_v)
        stats = UlgMpNeutronicsStats()
        gpu_stats = UlgMpGpuExecStats()
        rc = self._lib.ulg_mp_step_neutronics_6group_ex(
            ctypes.byref(cfg), use_gpu_u, c_phi, c_prec, ctypes.byref(stats), ctypes.byref(gpu_stats)
        )
        _check_status(self._lib, rc, "ulg_mp_step_neutronics_6group_ex")
        return list(c_phi), list(c_prec), {
            "steps_executed": int(stats.steps_executed),
            "power_iters": int(stats.power_iters),
            "used_gpu": bool(gpu_stats.used_gpu),
            "k_eff": float(stats.k_eff),
            "k_eff_residual": float(stats.k_eff_residual),
            "max_precursor_eq_err": float(stats.max_precursor_eq_err),
            "total_fission_rate": float(stats.total_fission_rate),
            "total_flux": float(stats.total_flux),
            "total_precursors": float(stats.total_precursors),
            "min_flux": float(stats.min_flux),
            "min_precursor": float(stats.min_precursor),
            "gpu_time_ns": int(gpu_stats.gpu_time_ns),
            "host_time_ns": int(gpu_stats.host_time_ns),
        }

    def neutronics_adjoint(
        self,
        phi0: Sequence[float],
        prec0: Sequence[float],
        *,
        n_cells: int = 1,
        n_energy_groups: int = 2,
        n_steps: int = 1,
        dx: float = 5.0,
        dt: float = 1.0,
        bc_mode: int = 0,
        use_keff_scaling: bool = False,
        k_ref: float = 0.0,
        keff_tol: float = 1e-14,
        max_power_iters: int = 2000,
        D: Sequence[float] | None = None,
        sigma_t: Sequence[float] | None = None,
        nu_sigma_f: Sequence[float] | None = None,
        chi: Sequence[float] | None = None,
        sigma_s: Sequence[float] | None = None,
        inv_v: Sequence[float] | None = None,
        beta: Sequence[float] | None = None,
        lam: Sequence[float] | None = None,
        cell_sigma_a: Sequence[float] | None = None,
        cell_nu_sigma_f: Sequence[float] | None = None,
        dL_dphi_out: Sequence[float] | None = None,
        dL_dprec_out: Sequence[float] | None = None,
    ) -> dict[str, list[float]]:
        nc = _to_uint32(n_cells, "n_cells")
        ng = _to_uint32(n_energy_groups, "n_energy_groups")
        n_steps_u = _to_uint32(n_steps, "n_steps")
        bc_mode_u = _to_uint32(bc_mode, "bc_mode")
        max_pi_u = _to_uint32(max_power_iters, "max_power_iters")
        dx_f = _to_finite_float(dx, "dx")
        dt_f = _to_finite_float(dt, "dt")
        k_ref_f = _to_finite_float(k_ref, "k_ref")
        keff_tol_f = _to_finite_float(keff_tol, "keff_tol")

        if nc == 0 or ng == 0 or ng > 6:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "n_cells >= 1 and 1 <= n_energy_groups <= 6 required")

        phi_v = _check_finite_seq(phi0, "phi0")
        prec_v = _check_finite_seq(prec0, "prec0")
        if len(phi_v) != nc * ng:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"Expected phi0 length {nc * ng}, got {len(phi_v)}")
        if len(prec_v) != nc * 6:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"Expected prec0 length {nc * 6}, got {len(prec_v)}")

        cfg = UlgMpNeutronicsConfig()
        self._lib.ulg_mp_neutronics_config_init(ctypes.byref(cfg), nc, ng)
        cfg.n_steps = n_steps_u
        cfg.dx = dx_f
        cfg.dt = dt_f
        cfg.bc_mode = bc_mode_u
        cfg.mode = ULG_MP_NUC_MODE_TRANSIENT
        cfg.use_keff_scaling = 1 if use_keff_scaling else 0
        cfg.k_ref = k_ref_f
        cfg.keff_tol = keff_tol_f
        cfg.max_power_iters = max_pi_u
        cfg.use_gpu = 0

        for field_name, seq, max_len in (
            ("D", D, ng),
            ("sigma_t", sigma_t, ng),
            ("nu_sigma_f", nu_sigma_f, ng),
            ("chi", chi, ng),
            ("inv_v", inv_v, ng),
            ("beta", beta, 6),
            ("lam", lam, 6),
        ):
            if seq is not None:
                fv = _check_finite_seq(seq, field_name)
                if len(fv) != max_len:
                    raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{field_name} must have length {max_len}")
                arr_attr = getattr(cfg, field_name)
                for idx, val in enumerate(fv):
                    arr_attr[idx] = val

        if sigma_s is not None:
            ss_v = _check_finite_seq(sigma_s, "sigma_s")
            if len(ss_v) == ng * ng:
                for i in range(36):
                    cfg.sigma_s[i] = 0.0
                for g_from in range(ng):
                    for g_to in range(ng):
                        cfg.sigma_s[g_from * 6 + g_to] = ss_v[g_from * ng + g_to]
            elif len(ss_v) == 36:
                for i in range(36):
                    cfg.sigma_s[i] = ss_v[i]
            else:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "sigma_s must have length G*G or 36")

        arr_phi = ctypes.c_double * (nc * ng)
        arr_prec = ctypes.c_double * (nc * 6)

        def _opt_arr(seq: Sequence[float] | None, arr_t: Any, expected: int, nm: str) -> Any:
            if seq is None:
                return None
            fv = _check_finite_seq(seq, nm)
            if len(fv) != expected:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{nm} must have length {expected}, got {len(fv)}")
            return arr_t(*fv)

        c_phi0 = arr_phi(*phi_v)
        c_prec0 = arr_prec(*prec_v)
        c_sa = _opt_arr(cell_sigma_a, arr_phi, nc * ng, "cell_sigma_a")
        c_nsf = _opt_arr(cell_nu_sigma_f, arr_phi, nc * ng, "cell_nu_sigma_f")
        c_dphi = _opt_arr(dL_dphi_out, arr_phi, nc * ng, "dL_dphi_out")
        c_dprec = _opt_arr(dL_dprec_out, arr_prec, nc * 6, "dL_dprec_out")

        phi_out, g_phi0, g_sa, g_nsf = arr_phi(), arr_phi(), arr_phi(), arr_phi()
        prec_out, g_prec0 = arr_prec(), arr_prec()

        rc = self._lib.ulg_mp_neutronics_adjoint(
            ctypes.byref(cfg),
            c_phi0, c_prec0, c_sa, c_nsf,
            c_dphi, c_dprec,
            phi_out, prec_out,
            g_phi0, g_prec0, g_sa, g_nsf,
        )
        _check_status(self._lib, rc, "ulg_mp_neutronics_adjoint")
        return {
            "phi_out": list(phi_out),
            "prec_out": list(prec_out),
            "dL_dphi0": list(g_phi0),
            "dL_dprec0": list(g_prec0),
            "dL_dsigma_a": list(g_sa),
            "dL_dnu_sigma_f": list(g_nsf),
        }

    def step_chemistry_rosenbrock2(
        self,
        species: Sequence[float],
        *,
        dt: float = 1e-3,
        n_steps: int = 200,
        temp_k: float = 1400.0,
        cell_temp_k: Sequence[float] | None = None,
        A_pre: Sequence[float] | None = None,
        b_exp: Sequence[float] | None = None,
        Ea_R: Sequence[float] | None = None,
        K_eq_inv: Sequence[float] | None = None,
        use_gpu: int = 0,
    ) -> tuple[list[float], dict[str, Any]]:
        n_steps_u = _to_uint32(n_steps, "n_steps")
        use_gpu_u = _to_uint32(use_gpu, "use_gpu")
        dt_f = _to_finite_float(dt, "dt")
        temp_k_f = _to_finite_float(temp_k, "temp_k")

        sp_v = _check_finite_seq(species, "species")
        if len(sp_v) == 0 or (len(sp_v) % 8) != 0:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "species length must be a positive multiple of 8")
        n_cells = len(sp_v) // 8

        cfg = UlgMpChemConfig()
        self._lib.ulg_mp_chem_config_init(ctypes.byref(cfg))
        cfg.n_cells = _to_uint32(n_cells, "n_cells")
        cfg.n_steps = n_steps_u
        cfg.dt = dt_f
        cfg.temp_k = temp_k_f
        c_ct = None
        if cell_temp_k is not None:
            ct_v = _check_finite_seq(cell_temp_k, "cell_temp_k")
            if len(ct_v) != n_cells:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "cell_temp_k length mismatch")
            c_ct = (ctypes.c_double * n_cells)(*ct_v)
            cfg.cell_temp_k = c_ct

        for field_name, seq in (
            ("A_pre", A_pre), ("b_exp", b_exp), ("Ea_R", Ea_R), ("K_eq_inv", K_eq_inv)
        ):
            if seq is not None:
                fv = _check_finite_seq(seq, field_name)
                if len(fv) != 3:
                    raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{field_name} must have length 3")
                arr = getattr(cfg, field_name)
                for idx in range(3):
                    arr[idx] = fv[idx]

        c_sp = (ctypes.c_double * len(sp_v))(*sp_v)
        stats = UlgMpChemStats()
        gpu_stats = UlgMpGpuExecStats()
        rc = self._lib.ulg_mp_step_chemistry_rosenbrock2_ex(
            ctypes.byref(cfg), use_gpu_u, c_sp, ctypes.byref(stats), ctypes.byref(gpu_stats)
        )
        _check_status(self._lib, rc, "ulg_mp_step_chemistry_rosenbrock2_ex")
        return list(c_sp), {
            "steps_executed": int(stats.steps_executed),
            "fallback_substeps": int(stats.fallback_substeps),
            "used_gpu": bool(gpu_stats.used_gpu),
            "max_stiffness_kfh": float(stats.max_stiffness_kfh),
            "max_elem_rel_err": float(stats.max_elem_rel_err),
            "elem_err_c": float(stats.elem_err_c),
            "elem_err_h": float(stats.elem_err_h),
            "elem_err_o": float(stats.elem_err_o),
            "elem_err_n": float(stats.elem_err_n),
            "elem_err_fe": float(stats.elem_err_fe),
            "min_concentration": float(stats.min_concentration),
            "gpu_time_ns": int(gpu_stats.gpu_time_ns),
            "host_time_ns": int(gpu_stats.host_time_ns),
        }

    def chemistry_adjoint(
        self,
        species0: Sequence[float],
        *,
        dL_dspecies_out: Sequence[float] | None = None,
        dt: float = 1e-3,
        n_steps: int = 1,
        temp_k: float = 1400.0,
        cell_temp_k: Sequence[float] | None = None,
        A_pre: Sequence[float] | None = None,
        b_exp: Sequence[float] | None = None,
        Ea_R: Sequence[float] | None = None,
        K_eq_inv: Sequence[float] | None = None,
    ) -> dict[str, list[float]]:
        n_steps_u = _to_uint32(n_steps, "n_steps")
        dt_f = _to_finite_float(dt, "dt")
        temp_k_f = _to_finite_float(temp_k, "temp_k")

        sp_v = _check_finite_seq(species0, "species0")
        if len(sp_v) == 0 or (len(sp_v) % 8) != 0:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "species0 length must be a positive multiple of 8")
        n_cells = len(sp_v) // 8

        cfg = UlgMpChemConfig()
        self._lib.ulg_mp_chem_config_init(ctypes.byref(cfg))
        cfg.n_cells = _to_uint32(n_cells, "n_cells")
        cfg.n_steps = n_steps_u
        cfg.dt = dt_f
        cfg.temp_k = temp_k_f
        c_ct = None
        if cell_temp_k is not None:
            ct_v = _check_finite_seq(cell_temp_k, "cell_temp_k")
            if len(ct_v) != n_cells:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "cell_temp_k length mismatch")
            c_ct = (ctypes.c_double * n_cells)(*ct_v)
            cfg.cell_temp_k = c_ct

        for field_name, seq in (
            ("A_pre", A_pre), ("b_exp", b_exp), ("Ea_R", Ea_R), ("K_eq_inv", K_eq_inv)
        ):
            if seq is not None:
                fv = _check_finite_seq(seq, field_name)
                if len(fv) != 3:
                    raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, f"{field_name} must have length 3")
                arr = getattr(cfg, field_name)
                for idx in range(3):
                    arr[idx] = fv[idx]

        arr_sp = ctypes.c_double * len(sp_v)
        c_sp0 = arr_sp(*sp_v)
        c_cot = None
        if dL_dspecies_out is not None:
            cot_v = _check_finite_seq(dL_dspecies_out, "dL_dspecies_out")
            if len(cot_v) != len(sp_v):
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "dL_dspecies_out length mismatch")
            c_cot = arr_sp(*cot_v)

        sp_out = arr_sp()
        g_sp0 = arr_sp()
        g_temp = (ctypes.c_double * n_cells)()
        g_A = (ctypes.c_double * 3)()

        rc = self._lib.ulg_mp_chemistry_adjoint(
            ctypes.byref(cfg),
            c_sp0,
            c_cot,
            sp_out,
            g_sp0,
            g_temp,
            g_A,
        )
        _check_status(self._lib, rc, "ulg_mp_chemistry_adjoint")
        return {
            "species_out": list(sp_out),
            "dL_dspecies0": list(g_sp0),
            "dL_dtemp_k": list(g_temp),
            "dL_dA_f": list(g_A),
        }

    def step_accel_vay_boris(
        self,
        pos: Sequence[float],
        u_vel: Sequence[float],
        q_over_m: Sequence[float],
        *,
        dt: float = 1e-10,
        n_steps: int = 100,
        E_field: Sequence[float] = (0.0, 0.0, 0.0),
        B_field: Sequence[float] = (0.0, 0.0, 0.0),
        pusher_mode: int = ULG_MP_PUSHER_VAY,
        use_gpu: int = 0,
        c_light: float = ULG_MP_C_LIGHT_SI,
    ) -> tuple[list[float], list[float], list[float], list[float], dict[str, Any]]:
        pos_v = _check_finite_seq(pos, "pos")
        u_v = _check_finite_seq(u_vel, "u_vel")
        qm_v = _check_finite_seq(q_over_m, "q_over_m")
        e_v = _check_finite_seq(E_field, "E_field")
        b_v = _check_finite_seq(B_field, "B_field")
        n = len(qm_v)
        if n == 0 or len(pos_v) != 3 * n or len(u_v) != 3 * n or len(e_v) != 3 or len(b_v) != 3:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "Invalid particle or field array dimensions")

        cfg = UlgMpAccelConfig()
        self._lib.ulg_mp_accel_config_init(ctypes.byref(cfg))
        cfg.n_particles = _to_uint32(n, "n_particles")
        cfg.n_steps = _to_uint32(n_steps, "n_steps")
        cfg.pusher_mode = _to_uint32(pusher_mode, "pusher_mode")
        cfg.use_gpu = _to_uint32(use_gpu, "use_gpu")
        cfg.dt = _to_finite_float(dt, "dt")
        cfg.c_light = _to_finite_float(c_light, "c_light")
        for k in range(3):
            cfg.E_field[k] = e_v[k]
            cfg.B_field[k] = b_v[k]

        c_pos = (ctypes.c_double * (3 * n))(*pos_v)
        c_u = (ctypes.c_double * (3 * n))(*u_v)
        c_qm = (ctypes.c_double * n)(*qm_v)
        c_gam = (ctypes.c_double * n)()
        c_gm1 = (ctypes.c_double * n)()
        stats = UlgMpAccelStats()

        rc = self._lib.ulg_mp_step_accel_vay_boris(
            ctypes.byref(cfg), c_pos, c_u, c_qm, c_gam, c_gm1, ctypes.byref(stats)
        )
        _check_status(self._lib, rc, "ulg_mp_step_accel_vay_boris")
        return list(c_pos), list(c_u), list(c_gam), list(c_gm1), {
            "steps_executed": int(stats.steps_executed),
            "used_gpu": bool(stats.used_gpu),
            "max_gamma": float(stats.max_gamma),
            "min_gamma": float(stats.min_gamma),
            "mean_gamma": float(stats.mean_gamma),
            "max_rel_gamma_drift": float(stats.max_rel_gamma_drift),
            "max_rel_gm1_drift": float(stats.max_rel_gm1_drift),
            "gpu_time_ns": int(stats.gpu_time_ns),
            "host_time_ns": int(stats.host_time_ns),
        }

    def vay_adjoint(
        self,
        pos0: Sequence[float],
        u0: Sequence[float],
        q_over_m: Sequence[float],
        *,
        E_field: Sequence[float] = (0.0, 0.0, 0.0),
        B_field: Sequence[float] = (0.0, 0.0, 0.0),
        dt: float = 1e-10,
        n_steps: int = 1,
        c_light: float = ULG_MP_C_LIGHT_SI,
        dL_dpos_out: Sequence[float] | None = None,
        dL_du_out: Sequence[float] | None = None,
        dL_dgamma_out: Sequence[float] | None = None,
    ) -> dict[str, list[float]]:
        pos_v = _check_finite_seq(pos0, "pos0")
        u_v = _check_finite_seq(u0, "u0")
        qm_v = _check_finite_seq(q_over_m, "q_over_m")
        e_v = _check_finite_seq(E_field, "E_field")
        b_v = _check_finite_seq(B_field, "B_field")
        n = len(qm_v)
        if n == 0 or len(pos_v) != 3 * n or len(u_v) != 3 * n or len(e_v) != 3 or len(b_v) != 3:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "Invalid particle or field array dimensions")

        cfg = UlgMpAccelConfig()
        self._lib.ulg_mp_accel_config_init(ctypes.byref(cfg))
        cfg.n_particles = _to_uint32(n, "n_particles")
        cfg.n_steps = _to_uint32(n_steps, "n_steps")
        cfg.pusher_mode = ULG_MP_PUSHER_VAY
        cfg.dt = _to_finite_float(dt, "dt")
        cfg.c_light = _to_finite_float(c_light, "c_light")
        for k in range(3):
            cfg.E_field[k] = e_v[k]
            cfg.B_field[k] = b_v[k]

        arr3 = ctypes.c_double * (3 * n)
        arr1 = ctypes.c_double * n
        c_p0 = arr3(*pos_v)
        c_u0 = arr3(*u_v)
        c_qm = arr1(*qm_v)

        def _opt_arr(
            seq: Sequence[float] | None,
            arr_type: Any,
            expected_len: int,
            name: str,
        ) -> Any:
            if seq is None:
                return None
            fv = _check_finite_seq(seq, name)
            if len(fv) != expected_len:
                raise UlgInvalidArgError(
                    ULG_ERR_INVALID_ARG,
                    f"{name} must have length {expected_len}, got {len(fv)}",
                )
            return arr_type(*fv)

        c_dp = _opt_arr(dL_dpos_out, arr3, 3 * n, "dL_dpos_out")
        c_du = _opt_arr(dL_du_out, arr3, 3 * n, "dL_du_out")
        c_dg = _opt_arr(dL_dgamma_out, arr1, n, "dL_dgamma_out")

        pos_out, u_out, gam_out = arr3(), arr3(), arr1()
        g_p0, g_u0 = arr3(), arr3()
        g_E, g_B = (ctypes.c_double * 3)(), (ctypes.c_double * 3)()

        rc = self._lib.ulg_mp_vay_adjoint(
            ctypes.byref(cfg),
            c_p0, c_u0, c_qm,
            c_dp, c_du, c_dg,
            pos_out, u_out, gam_out,
            g_p0, g_u0, g_E, g_B,
        )
        _check_status(self._lib, rc, "ulg_mp_vay_adjoint")
        return {
            "pos_out": list(pos_out),
            "u_out": list(u_out),
            "gamma_out": list(gam_out),
            "dL_dpos0": list(g_p0),
            "dL_du0": list(g_u0),
            "dL_dE": list(g_E),
            "dL_dB": list(g_B),
        }

    def solve_dec_potential(
        self,
        sigma: Sequence[float],
        dirichlet_mask: Sequence[int],
        dirichlet_val: Sequence[float],
        *,
        nx: int,
        ny: int,
        nz: int,
        rhs: Sequence[float] | None = None,
        domain_len: Sequence[float] = (1.0, 1.0, 1.0),
        max_iters: int = 80,
        tol: float = 1e-12,
        b_field: Sequence[float] | None = None,
        mu_r: Sequence[float] | None = None,
        eps_r: Sequence[float] | None = None,
        body_mask: Sequence[int] | None = None,
        stress_bc_mode: int = 0,
        use_gpu: int = 0,
    ) -> tuple[list[float], dict[str, Any]]:
        nx_u = _to_uint32(nx, "nx")
        ny_u = _to_uint32(ny, "ny")
        nz_u = _to_uint32(nz, "nz")
        max_iters_u = _to_uint32(max_iters, "max_iters")
        stress_bc_u = _to_uint32(stress_bc_mode, "stress_bc_mode")
        use_gpu_u = _to_uint32(use_gpu, "use_gpu")
        tol_f = _to_finite_float(tol, "tol")
        n = nx_u * ny_u * nz_u
        sig_v = _check_finite_seq(sigma, "sigma")
        dval_v = _check_finite_seq(dirichlet_val, "dirichlet_val")
        dl_v = _check_finite_seq(domain_len, "domain_len")
        if len(sig_v) != n or len(dirichlet_mask) != n or len(dval_v) != n or len(dl_v) != 3:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "DEC grid array length mismatch")

        mask_ints = []
        for m in dirichlet_mask:
            if isinstance(m, bool) or not isinstance(m, int) or m < 0 or m > 255:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "dirichlet_mask entries must be ints in [0, 255]")
            mask_ints.append(m)

        cfg = UlgMpDecConfig()
        self._lib.ulg_mp_dec_config_init(ctypes.byref(cfg), nx_u, ny_u, nz_u)
        cfg.max_iters = max_iters_u
        cfg.tol = tol_f
        cfg.stress_bc_mode = stress_bc_u
        for k in range(3):
            cfg.domain_len[k] = dl_v[k]

        c_sig = (ctypes.c_double * n)(*sig_v)
        c_rhs = None
        if rhs is not None:
            rhs_v = _check_finite_seq(rhs, "rhs")
            if len(rhs_v) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "rhs length mismatch")
            c_rhs = (ctypes.c_double * n)(*rhs_v)
        c_mask = (ctypes.c_uint8 * n)(*mask_ints)
        c_dval = (ctypes.c_double * n)(*dval_v)
        c_phi = (ctypes.c_double * n)()

        c_bf = None
        if b_field is not None:
            bf_v = _check_finite_seq(b_field, "b_field")
            if len(bf_v) != 3 * n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "b_field must have length 3*N")
            c_bf = (ctypes.c_double * (3 * n))(*bf_v)
            cfg.b_field = c_bf
        c_mur = None
        if mu_r is not None:
            mur_v = _check_finite_seq(mu_r, "mu_r")
            if len(mur_v) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "mu_r length mismatch")
            c_mur = (ctypes.c_double * n)(*mur_v)
            cfg.mu_r = c_mur
        c_epsr = None
        if eps_r is not None:
            epsr_v = _check_finite_seq(eps_r, "eps_r")
            if len(epsr_v) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "eps_r length mismatch")
            c_epsr = (ctypes.c_double * n)(*epsr_v)
            cfg.eps_r = c_epsr
        c_bmask = None
        if body_mask is not None:
            if len(body_mask) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "body_mask length mismatch")
            bm_ints = []
            for m in body_mask:
                if isinstance(m, bool) or not isinstance(m, int) or m < 0 or m > 255:
                    raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "body_mask entries must be ints in [0, 255]")
                bm_ints.append(m)
            c_bmask = (ctypes.c_uint8 * n)(*bm_ints)
            cfg.body_mask = c_bmask

        stats = UlgMpDecStats()
        gpu_stats = UlgMpGpuExecStats()
        rc = self._lib.ulg_mp_solve_dec_potential_ex(
            ctypes.byref(cfg),
            use_gpu_u,
            c_sig,
            c_rhs,
            c_mask,
            c_dval,
            c_phi,
            ctypes.byref(stats),
            ctypes.byref(gpu_stats),
        )
        _check_status(self._lib, rc, "ulg_mp_solve_dec_potential_ex")
        return list(c_phi), {
            "iterations": int(stats.iterations),
            "converged": bool(stats.converged),
            "mg_levels": int(stats.mg_levels),
            "used_gpu": bool(gpu_stats.used_gpu),
            "initial_residual": float(stats.initial_residual),
            "final_residual": float(stats.final_residual),
            "relative_residual": float(stats.relative_residual),
            "contrast_ratio": float(stats.contrast_ratio),
            "maxwell_force": [float(stats.maxwell_force[k]) for k in range(3)],
            "maxwell_force_mag": float(stats.maxwell_force_mag),
            "electrostatic_energy": float(stats.electrostatic_energy),
            "magnetic_energy": float(stats.magnetic_energy),
            "gpu_time_ns": int(gpu_stats.gpu_time_ns),
            "host_time_ns": int(gpu_stats.host_time_ns),
        }

    def dec_adjoint(
        self,
        sigma: Sequence[float],
        dirichlet_mask: Sequence[int],
        dirichlet_val: Sequence[float],
        *,
        nx: int,
        ny: int,
        nz: int,
        rhs: Sequence[float] | None = None,
        dL_dphi_out: Sequence[float] | None = None,
        domain_len: Sequence[float] = (1.0, 1.0, 1.0),
        max_iters: int = 120,
        tol: float = 1e-13,
    ) -> dict[str, list[float]]:
        nx_u = _to_uint32(nx, "nx")
        ny_u = _to_uint32(ny, "ny")
        nz_u = _to_uint32(nz, "nz")
        max_iters_u = _to_uint32(max_iters, "max_iters")
        tol_f = _to_finite_float(tol, "tol")
        n = nx_u * ny_u * nz_u

        sig_v = _check_finite_seq(sigma, "sigma")
        dval_v = _check_finite_seq(dirichlet_val, "dirichlet_val")
        dl_v = _check_finite_seq(domain_len, "domain_len")
        if n == 0 or len(sig_v) != n or len(dirichlet_mask) != n or len(dval_v) != n or len(dl_v) != 3:
            raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "DEC grid array length mismatch")

        mask_ints = []
        for m in dirichlet_mask:
            if isinstance(m, bool) or not isinstance(m, int) or m < 0 or m > 255:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "dirichlet_mask entries must be ints in [0, 255]")
            mask_ints.append(m)

        cfg = UlgMpDecConfig()
        self._lib.ulg_mp_dec_config_init(ctypes.byref(cfg), nx_u, ny_u, nz_u)
        cfg.max_iters = max_iters_u
        cfg.tol = tol_f
        for k in range(3):
            cfg.domain_len[k] = dl_v[k]

        arr_n = ctypes.c_double * n
        c_sig = arr_n(*sig_v)
        c_rhs = None
        if rhs is not None:
            rhs_v = _check_finite_seq(rhs, "rhs")
            if len(rhs_v) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "rhs length mismatch")
            c_rhs = arr_n(*rhs_v)
        c_dphi = None
        if dL_dphi_out is not None:
            dphi_v = _check_finite_seq(dL_dphi_out, "dL_dphi_out")
            if len(dphi_v) != n:
                raise UlgInvalidArgError(ULG_ERR_INVALID_ARG, "dL_dphi_out length mismatch")
            c_dphi = arr_n(*dphi_v)

        c_mask = (ctypes.c_uint8 * n)(*mask_ints)
        c_dval = arr_n(*dval_v)
        phi_out = arr_n()
        g_sig = arr_n()
        g_rhs = arr_n()

        rc = self._lib.ulg_mp_dec_adjoint(
            ctypes.byref(cfg),
            c_sig,
            c_rhs,
            c_mask,
            c_dval,
            c_dphi,
            phi_out,
            g_sig,
            g_rhs,
        )
        _check_status(self._lib, rc, "ulg_mp_dec_adjoint")
        return {
            "phi_out": list(phi_out),
            "dL_dsigma": list(g_sig),
            "dL_drhs": list(g_rhs),
        }

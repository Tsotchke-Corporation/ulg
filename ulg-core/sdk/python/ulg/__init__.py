"""
ULG 2.0 Python SDK Package (`ulg`).

Re-exports:
  - Core world-model binding: `UlgWorld`, `UlgWorldConfig`, `UlgDLPackTensor`,
    `UlgGpuTelemetry`, `load_libulg_core`, hardware backend constants, and
    fail-closed error classes.
  - RL / World-Model environments: `UlgGymEnv` (`UlgWorldEnv`) and
    `UlgBatchedEnv` (`UlgBatchedWorldEnv`).
  - Differentiable physics AD bridges: `UlgAdjointStepFunction` (PyTorch
    `torch.autograd.Function`), `UlgAdjointStepSpec`, `ulg_step_torch`,
    `make_jax_ulg_step`, and `ulg_jax_step` (JAX `custom_vjp` / NumPy VJP).
"""

from __future__ import annotations

from ulg_world import (
    ULG_BACKEND_CPU_F64,
    ULG_BACKEND_CUDA_GPU,
    ULG_BACKEND_METAL_GPU,
    ULG_BACKEND_VULKAN_GPU,
    ULG_ERR_ABI_MISMATCH,
    ULG_ERR_CAPACITY,
    ULG_ERR_CONSERVATION_DRIFT,
    ULG_ERR_ENVELOPE_EXIT,
    ULG_ERR_INVALID_ARG,
    ULG_ERR_IO,
    ULG_ERR_OOM,
    ULG_ERR_UNAVAILABLE,
    ULG_ESHKOL_ABI_V2_CACHE_TAG,
    ULG_OK,
    ULG_WORLD_ABI_FINGERPRINT,
    ULG_WORLD_ABI_VERSION,
    BoxSpace,
    UlgAbiMismatchError,
    UlgBatchedWorldEnv,
    UlgCapacityError,
    UlgConservationDriftError,
    UlgDLPackTensor,
    UlgEnvelopeExitError,
    UlgError,
    UlgGpuTelemetry,
    UlgInvalidArgError,
    UlgIOError,
    UlgOomError,
    UlgUnavailableError,
    UlgWorld,
    UlgWorldConfig,
    UlgWorldEnv,
    load_libulg_core,
)
from ulg_autograd import (
    UlgAdjointStepFunction,
    UlgAdjointStepSpec,
    UlgJaxVjpCallable,
    make_jax_ulg_step,
    ulg_jax_step,
    ulg_step_torch,
)

# Canonical package-level aliases
UlgGymEnv = UlgWorldEnv
UlgBatchedEnv = UlgBatchedWorldEnv

__version__ = "2.0.0"

__all__ = [
    "__version__",
    "ULG_WORLD_ABI_VERSION",
    "ULG_ESHKOL_ABI_V2_CACHE_TAG",
    "ULG_WORLD_ABI_FINGERPRINT",
    "ULG_OK",
    "ULG_ERR_INVALID_ARG",
    "ULG_ERR_ABI_MISMATCH",
    "ULG_ERR_OOM",
    "ULG_ERR_CAPACITY",
    "ULG_ERR_ENVELOPE_EXIT",
    "ULG_ERR_CONSERVATION_DRIFT",
    "ULG_ERR_IO",
    "ULG_ERR_UNAVAILABLE",
    "ULG_BACKEND_CPU_F64",
    "ULG_BACKEND_METAL_GPU",
    "ULG_BACKEND_CUDA_GPU",
    "ULG_BACKEND_VULKAN_GPU",
    "UlgError",
    "UlgInvalidArgError",
    "UlgAbiMismatchError",
    "UlgOomError",
    "UlgCapacityError",
    "UlgEnvelopeExitError",
    "UlgConservationDriftError",
    "UlgIOError",
    "UlgUnavailableError",
    "UlgWorldConfig",
    "UlgGpuTelemetry",
    "UlgDLPackTensor",
    "UlgWorld",
    "BoxSpace",
    "UlgWorldEnv",
    "UlgBatchedWorldEnv",
    "UlgGymEnv",
    "UlgBatchedEnv",
    "load_libulg_core",
    "UlgAdjointStepSpec",
    "UlgAdjointStepFunction",
    "UlgJaxVjpCallable",
    "ulg_step_torch",
    "make_jax_ulg_step",
    "ulg_jax_step",
]

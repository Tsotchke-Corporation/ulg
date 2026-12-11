"""
ULG 2.0 Differentiable Continuum Physics Bridges for PyTorch & JAX.

Wraps `libulg_core`'s exact f64 MLS-MPM + Stefan quench forward step
(`ulg_world_step`) and native C reverse-mode symbolic-AD adjoint
(`ulg_world_adjoint_step`) as:
  1. `UlgAdjointStepFunction(torch.autograd.Function)` for PyTorch (verified
     against `torch.autograd.gradcheck` in float64 across `pos0`, `vel0`,
     and material parameters `[k_vol, mu_shear, k_thermal]`).
  2. `make_jax_ulg_step(...)` / `ulg_jax_step(...)` using `jax.custom_vjp`
     when JAX is installed, or a drop-in NumPy VJP harness exposing the same
     `vjp` / forward / backward contract when JAX is absent.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Sequence

import numpy as np

from ulg_world import (
    ULG_MP_C_LIGHT_SI,
    ULG_MP_FVM_MAX_CFL,
    ULG_MP_PUSHER_VAY,
    UlgMultiphysicsClient,
    UlgWorld,
)

try:
    import torch

    _HAS_TORCH = True
except ImportError:  # pragma: no cover
    torch = None  # type: ignore[assignment]
    _HAS_TORCH = False

try:
    import jax
    import jax.numpy as jnp

    _HAS_JAX = True
except ImportError:
    jax = None  # type: ignore[assignment]
    jnp = None  # type: ignore[assignment]
    _HAS_JAX = False


@dataclass
class UlgAdjointStepSpec:
    """
    Immutable physics context for a differentiable single continuum step (`substeps=1`).

    `ulg_world_adjoint_step` computes the exact reverse-mode symbolic-AD
    sensitivities of one native C continuum step (`UlgWorld.step(dt, substeps=1)`)
    with respect to `(pos0, vel0, params)` for the pre-step `(enthalpy,
    temperature, J)` state captured in this spec. Use `step_snapshot(...)` to
    retrieve the exact post-step `(pos, vel, enthalpy, temperature, J)` arrays
    and an updated `UlgAdjointStepSpec` matching `UlgWorld.step(dt, substeps=1)`
    bit-for-bit.

    `param_scales` multiplies the 3-element differentiable material parameter
    tensor `[p_k_vol, p_mu_shear, p_k_thermal]` before passing SI values to
    `ulg_world_set_material_params`. Setting e.g. `(1e11, 1e10, 100.0)` keeps
    differentiable inputs O(1) so finite-difference checks (such as
    `torch.autograd.gradcheck`) operate in optimal IEEE-754 float64 conditioning.
    """

    dt: float
    mass: tuple[float, ...]
    enthalpy: tuple[float, ...]
    temperature: tuple[float, ...]
    J: tuple[float, ...]
    material_id: tuple[int, ...]
    grid_n: int = 16
    domain_size: float = 1.0
    gravity: tuple[float, float, float] = (0.0, 0.0, 0.0)
    temp_ref_k: float = 300.0
    param_scales: tuple[float, float, float] = (1.0, 1.0, 1.0)
    enable_moonlab_materials: bool = False
    template_world: UlgWorld | None = None

    @classmethod
    def from_world(
        cls,
        world: UlgWorld,
        dt: float,
        *,
        param_scales: tuple[float, float, float] = (1.0, 1.0, 1.0),
        grid_n: int | None = None,
        domain_size: float | None = None,
        gravity: tuple[float, float, float] | None = None,
        temp_ref_k: float | None = None,
    ) -> UlgAdjointStepSpec:
        parts = world.get_particles()
        w_grid_n = int(grid_n if grid_n is not None else getattr(world, "_grid_n", 16))
        w_domain = float(domain_size if domain_size is not None else getattr(world, "_domain_size", 1.0))
        w_grav_raw = gravity if gravity is not None else getattr(world, "_gravity", (0.0, 0.0, 0.0))
        w_tref = float(temp_ref_k if temp_ref_k is not None else getattr(world, "_temp_ref_k", 300.0))
        w_moonlab = bool(getattr(world, "_enable_moonlab_materials", False))
        return cls(
            dt=float(dt),
            mass=tuple(float(v) for v in parts["mass"]),
            enthalpy=tuple(float(v) for v in parts["enthalpy"]),
            temperature=tuple(float(v) for v in parts["temperature"]),
            J=tuple(float(v) for v in parts["J"]),
            material_id=tuple(int(v) for v in parts["material_id"]),
            grid_n=w_grid_n,
            domain_size=w_domain,
            gravity=(float(w_grav_raw[0]), float(w_grav_raw[1]), float(w_grav_raw[2])),
            temp_ref_k=w_tref,
            param_scales=(
                float(param_scales[0]),
                float(param_scales[1]),
                float(param_scales[2]),
            ),
            enable_moonlab_materials=w_moonlab,
            template_world=None,
        )

    def build_pre_world(
        self,
        pos0_np: np.ndarray,
        vel0_np: np.ndarray,
        params_np: np.ndarray,
    ) -> UlgWorld:
        pos0 = np.asarray(pos0_np, dtype=np.float64)
        vel0 = np.asarray(vel0_np, dtype=np.float64)
        params = np.asarray(params_np, dtype=np.float64).reshape(3)
        n = int(pos0.shape[0])
        if pos0.shape != (n, 3) or vel0.shape != (n, 3):
            raise ValueError(
                f"Expected pos0 and vel0 of shape ({n}, 3), got {pos0.shape} and {vel0.shape}"
            )
        if len(self.mass) != n:
            raise ValueError(
                f"Spec particle count ({len(self.mass)}) does not match input ({n})"
            )

        if self.template_world is not None and getattr(self.template_world, "_handle", None) is not None:
            w = self.template_world.fork()
        else:
            w = UlgWorld(
                max_particles=max(32, n),
                grid_n=self.grid_n,
                domain_size=self.domain_size,
                gravity=self.gravity,
                temp_ref_k=self.temp_ref_k,
                enable_moonlab_materials=self.enable_moonlab_materials,
                enable_sbnn_surrogate=False,
                strict_conservation_fail=False,
            )

        try:
            k_vol = float(params[0]) * self.param_scales[0]
            mu_shear = float(params[1]) * self.param_scales[1]
            k_thermal = float(params[2]) * self.param_scales[2]
            w.set_material_params(0, k_vol, mu_shear, k_thermal)
            w.set_particles(
                pos_x=pos0[:, 0].tolist(),
                pos_y=pos0[:, 1].tolist(),
                pos_z=pos0[:, 2].tolist(),
                vel_x=vel0[:, 0].tolist(),
                vel_y=vel0[:, 1].tolist(),
                vel_z=vel0[:, 2].tolist(),
                mass=self.mass,
                enthalpy=self.enthalpy,
                temperature=self.temperature,
                J=self.J,
                material_id=self.material_id,
            )
        except Exception:
            w.close()
            raise
        return w

    def step_snapshot(
        self,
        pos0_np: np.ndarray,
        vel0_np: np.ndarray,
        params_np: np.ndarray,
    ) -> tuple[UlgAdjointStepSpec, dict[str, np.ndarray]]:
        """
        Execute one exact native C continuum step (`substeps=1`) and return
        `(next_spec, state)` with evolved `(pos, vel, enthalpy, temperature, J)`
        matching `UlgWorld.step(self.dt, substeps=1)` bit-for-bit.
        """
        w = self.build_pre_world(pos0_np, vel0_np, params_np)
        try:
            w.step(self.dt, substeps=1)
            parts = w.get_particles()
            pos1 = np.stack(
                [
                    np.asarray(parts["pos_x"], dtype=np.float64),
                    np.asarray(parts["pos_y"], dtype=np.float64),
                    np.asarray(parts["pos_z"], dtype=np.float64),
                ],
                axis=1,
            )
            vel1 = np.stack(
                [
                    np.asarray(parts["vel_x"], dtype=np.float64),
                    np.asarray(parts["vel_y"], dtype=np.float64),
                    np.asarray(parts["vel_z"], dtype=np.float64),
                ],
                axis=1,
            )
            h1 = np.asarray(parts["enthalpy"], dtype=np.float64)
            t1 = np.asarray(parts["temperature"], dtype=np.float64)
            j1 = np.asarray(parts["J"], dtype=np.float64)
            next_spec = UlgAdjointStepSpec(
                dt=self.dt,
                mass=self.mass,
                enthalpy=tuple(float(v) for v in h1.tolist()),
                temperature=tuple(float(v) for v in t1.tolist()),
                J=tuple(float(v) for v in j1.tolist()),
                material_id=self.material_id,
                grid_n=self.grid_n,
                domain_size=self.domain_size,
                gravity=self.gravity,
                temp_ref_k=self.temp_ref_k,
                param_scales=self.param_scales,
                enable_moonlab_materials=self.enable_moonlab_materials,
                template_world=self.template_world,
            )
            return next_spec, {
                "pos": pos1,
                "vel": vel1,
                "enthalpy": h1,
                "temperature": t1,
                "J": j1,
            }
        finally:
            w.close()


def _native_forward_numpy(
    pos0: np.ndarray,
    vel0: np.ndarray,
    params: np.ndarray,
    spec: UlgAdjointStepSpec,
) -> tuple[np.ndarray, np.ndarray, UlgWorld]:
    w_pre = spec.build_pre_world(pos0, vel0, params)
    w_post: UlgWorld | None = None
    try:
        w_post = w_pre.fork()
        w_post.step(spec.dt, substeps=1)
        parts = w_post.get_particles()
        pos1 = np.stack(
            [
                np.asarray(parts["pos_x"], dtype=np.float64),
                np.asarray(parts["pos_y"], dtype=np.float64),
                np.asarray(parts["pos_z"], dtype=np.float64),
            ],
            axis=1,
        )
        vel1 = np.stack(
            [
                np.asarray(parts["vel_x"], dtype=np.float64),
                np.asarray(parts["vel_y"], dtype=np.float64),
                np.asarray(parts["vel_z"], dtype=np.float64),
            ],
            axis=1,
        )
    except Exception:
        if w_post is not None:
            w_post.close()
        w_pre.close()
        raise
    else:
        w_post.close()
    return pos1, vel1, w_pre


def _native_backward_numpy(
    w_pre: UlgWorld,
    grad_pos1: np.ndarray,
    grad_vel1: np.ndarray,
    spec: UlgAdjointStepSpec,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    gpos = np.asarray(grad_pos1, dtype=np.float64)
    gvel = np.asarray(grad_vel1, dtype=np.float64)
    n = len(spec.mass)
    if gpos.shape != (n, 3) or gvel.shape != (n, 3):
        raise ValueError(
            f"Expected grad_pos1 and grad_vel1 of shape ({n}, 3), got {gpos.shape} and {gvel.shape}"
        )
    grads = w_pre.adjoint_step(
        gpos.reshape(3 * n).tolist(),
        gvel.reshape(3 * n).tolist(),
        spec.dt,
    )
    grad_pos0 = np.asarray(grads["dL_dpos_all"], dtype=np.float64).reshape(n, 3)
    grad_vel0 = np.asarray(grads["dL_dvel_all"], dtype=np.float64).reshape(n, 3)
    grad_params = np.array(
        [
            grads["dL_dk_vol"] * spec.param_scales[0],
            grads["dL_dmu_shear"] * spec.param_scales[1],
            grads["dL_dk_thermal"] * spec.param_scales[2],
        ],
        dtype=np.float64,
    )
    return grad_pos0, grad_vel0, grad_params


# ---- PyTorch torch.autograd.Function ----

if _HAS_TORCH:

    def _to_cpu_f64_numpy(tensor: Any) -> np.ndarray:
        """Move any CPU/MPS/CUDA tensor to CPU BEFORE casting to float64 (safe on Apple Silicon MPS)."""
        return tensor.detach().cpu().to(dtype=torch.float64).numpy()

    def _from_f64_numpy(
        arr: np.ndarray,
        dtype: Any,
        device: Any,
        shape: tuple[int, ...] | None = None,
    ) -> Any:
        """Cast float64 NumPy array to target dtype on CPU BEFORE moving to target device (safe on MPS)."""
        t = torch.from_numpy(np.ascontiguousarray(arr, dtype=np.float64)).to(dtype=dtype).to(device=device)
        return t.reshape(shape) if shape is not None else t

    class UlgAdjointStepFunction(torch.autograd.Function):  # type: ignore[misc]
        """
        Exact native reverse-mode differentiable ULG continuum step for PyTorch.

        Inputs:
          - `pos0`:   Tensor[N, 3] (float64/float32) initial particle positions
          - `vel0`:   Tensor[N, 3] (float64/float32) initial particle velocities
          - `params`: Tensor[3]    material 0 `[k_vol, mu_shear, k_thermal]`
                                   (scaled by `spec.param_scales`)
          - `spec`:   `UlgAdjointStepSpec` non-tensor physics context

        Outputs:
          - `(pos1, vel1)` tuple of Tensors of shape `[N, 3]` matching input dtype/device.
        """

        @staticmethod
        def forward(
            ctx: Any,
            pos0: Any,
            vel0: Any,
            params: Any,
            spec: UlgAdjointStepSpec,
        ) -> tuple[Any, Any]:
            if not isinstance(spec, UlgAdjointStepSpec):
                raise TypeError("spec must be an UlgAdjointStepSpec instance")
            pos0_meta = (pos0.dtype, pos0.device, tuple(pos0.shape))
            vel0_meta = (vel0.dtype, vel0.device, tuple(vel0.shape))
            params_meta = (params.dtype, params.device, tuple(params.shape))
            pos0_np = _to_cpu_f64_numpy(pos0)
            vel0_np = _to_cpu_f64_numpy(vel0)
            params_np = _to_cpu_f64_numpy(params)

            pos1_np, vel1_np, w_pre = _native_forward_numpy(
                pos0_np, vel0_np, params_np, spec
            )
            # Always release native handle before returning from forward so even
            # abandoned autograd graphs or retain_graph=True / gradcheck calls
            # never leak a native ulg_world_t*.
            w_pre.close()

            pos1 = _from_f64_numpy(pos1_np, pos0_meta[0], pos0_meta[1], pos0_meta[2])
            vel1 = _from_f64_numpy(vel1_np, vel0_meta[0], vel0_meta[1], vel0_meta[2])

            needs_grad = any(ctx.needs_input_grad[:3])
            if needs_grad:
                ctx.saved_inputs_np = (
                    np.array(pos0_np, dtype=np.float64, copy=True),
                    np.array(vel0_np, dtype=np.float64, copy=True),
                    np.array(params_np, dtype=np.float64, copy=True),
                )
            else:
                ctx.saved_inputs_np = None

            ctx.spec = spec
            ctx.pos0_meta = pos0_meta
            ctx.vel0_meta = vel0_meta
            ctx.params_meta = params_meta
            ctx.n_particles = int(pos0_np.shape[0])
            return pos1, vel1

        @staticmethod
        @torch.autograd.function.once_differentiable
        def backward(ctx: Any, grad_pos1: Any, grad_vel1: Any) -> tuple[Any, Any, Any, None]:
            saved = getattr(ctx, "saved_inputs_np", None)
            if saved is None:
                return None, None, None, None
            pos0_np, vel0_np, params_np = saved
            w_pre = ctx.spec.build_pre_world(pos0_np, vel0_np, params_np)
            try:
                n = ctx.n_particles
                if grad_pos1 is None:
                    gpos_np = np.zeros((n, 3), dtype=np.float64)
                else:
                    gpos_np = _to_cpu_f64_numpy(grad_pos1)
                if grad_vel1 is None:
                    gvel_np = np.zeros((n, 3), dtype=np.float64)
                else:
                    gvel_np = _to_cpu_f64_numpy(grad_vel1)

                gp0, gv0, gpar = _native_backward_numpy(
                    w_pre, gpos_np, gvel_np, ctx.spec
                )
                p_dt, p_dev, p_shape = ctx.pos0_meta
                v_dt, v_dev, v_shape = ctx.vel0_meta
                prm_dt, prm_dev, prm_shape = ctx.params_meta

                out_p = (
                    _from_f64_numpy(gp0, p_dt, p_dev, p_shape)
                    if ctx.needs_input_grad[0]
                    else None
                )
                out_v = (
                    _from_f64_numpy(gv0, v_dt, v_dev, v_shape)
                    if ctx.needs_input_grad[1]
                    else None
                )
                out_prm = (
                    _from_f64_numpy(gpar, prm_dt, prm_dev, prm_shape)
                    if ctx.needs_input_grad[2]
                    else None
                )
                return out_p, out_v, out_prm, None
            finally:
                w_pre.close()

else:  # pragma: no cover

    class UlgAdjointStepFunction:  # type: ignore[no-redef]
        @classmethod
        def apply(cls, *args: Any, **kwargs: Any) -> Any:
            raise ImportError(
                "PyTorch is required to invoke UlgAdjointStepFunction.apply()"
            )


def ulg_step_torch(
    pos0: Any,
    vel0: Any,
    params: Any,
    spec: UlgAdjointStepSpec,
) -> tuple[Any, Any]:
    """Convenience functional wrapper around `UlgAdjointStepFunction.apply`."""
    return UlgAdjointStepFunction.apply(pos0, vel0, params, spec)


# ---- JAX custom_vjp Wrapper (+ Pure-NumPy VJP Harness when JAX is Absent) ----


class UlgJaxVjpCallable:
    """
    JAX `custom_vjp` compatible callable backed by native `libulg_core`.

    When `jax` is installed, `.jax_fn` is a real `@jax.custom_vjp` primitive
    using `jax.pure_callback` for both forward (`ulg_world_step`) and exact
    reverse-mode backward (`ulg_world_adjoint_step`). When `jax` is absent on
    the host, calling the object or `.vjp(pos0, vel0, params)` executes the
    exact same native C forward and VJP pullback over NumPy `float64` arrays.
    """

    def __init__(self, spec: UlgAdjointStepSpec) -> None:
        self.spec = spec
        self.uses_native_jax = bool(_HAS_JAX)
        self._jax_fn: Callable[..., Any] | None = None
        self._jax_x64: bool | None = None
        if _HAS_JAX:
            self._ensure_jax_fn()

    def _ensure_jax_fn(self) -> Callable[..., Any] | None:
        if not _HAS_JAX:
            return None
        cur_x64 = bool(getattr(jax.config, "jax_enable_x64", False))
        if self._jax_fn is None or self._jax_x64 != cur_x64:
            self._jax_x64 = cur_x64
            self._jax_fn = self._build_jax_custom_vjp(cur_x64)
        return self._jax_fn

    def _build_jax_custom_vjp(self, use_x64: bool) -> Callable[..., Any]:
        spec = self.spec
        n = len(spec.mass)
        jax_dtype = jnp.float64 if use_x64 else jnp.float32
        np_dtype = np.float64 if use_x64 else np.float32
        out_struct = (
            jax.ShapeDtypeStruct((n, 3), jax_dtype),
            jax.ShapeDtypeStruct((n, 3), jax_dtype),
        )
        bwd_struct = (
            jax.ShapeDtypeStruct((n, 3), jax_dtype),
            jax.ShapeDtypeStruct((n, 3), jax_dtype),
            jax.ShapeDtypeStruct((3,), jax_dtype),
        )

        def _fwd_cb(pos0_np: Any, vel0_np: Any, params_np: Any) -> tuple[np.ndarray, np.ndarray]:
            pos1, vel1, w_pre = _native_forward_numpy(
                np.asarray(pos0_np, dtype=np.float64),
                np.asarray(vel0_np, dtype=np.float64),
                np.asarray(params_np, dtype=np.float64),
                spec,
            )
            w_pre.close()
            return pos1.astype(np_dtype, copy=False), vel1.astype(np_dtype, copy=False)

        def _bwd_cb(
            pos0_np: Any,
            vel0_np: Any,
            params_np: Any,
            gpos1_np: Any,
            gvel1_np: Any,
        ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
            w_pre = spec.build_pre_world(
                np.asarray(pos0_np, dtype=np.float64),
                np.asarray(vel0_np, dtype=np.float64),
                np.asarray(params_np, dtype=np.float64),
            )
            try:
                gp0, gv0, gpar = _native_backward_numpy(
                    w_pre,
                    np.asarray(gpos1_np, dtype=np.float64),
                    np.asarray(gvel1_np, dtype=np.float64),
                    spec,
                )
                return (
                    gp0.astype(np_dtype, copy=False),
                    gv0.astype(np_dtype, copy=False),
                    gpar.astype(np_dtype, copy=False),
                )
            finally:
                w_pre.close()

        def _fwd_impl(pos0: Any, vel0: Any, params: Any) -> tuple[Any, Any]:
            return jax.pure_callback(_fwd_cb, out_struct, pos0, vel0, params)

        @jax.custom_vjp
        def step_fn(pos0: Any, vel0: Any, params: Any) -> tuple[Any, Any]:
            return _fwd_impl(pos0, vel0, params)

        def step_fwd(pos0: Any, vel0: Any, params: Any) -> tuple[tuple[Any, Any], tuple[Any, Any, Any]]:
            out = _fwd_impl(pos0, vel0, params)
            return out, (pos0, vel0, params)

        def step_bwd(res: tuple[Any, Any, Any], cotangents: tuple[Any, Any]) -> tuple[Any, Any, Any]:
            pos0, vel0, params = res
            gpos1, gvel1 = cotangents
            return jax.pure_callback(_bwd_cb, bwd_struct, pos0, vel0, params, gpos1, gvel1)

        step_fn.defvjp(step_fwd, step_bwd)
        return step_fn

    def __call__(self, pos0: Any, vel0: Any, params: Any) -> tuple[Any, Any]:
        jax_fn = self._ensure_jax_fn()
        if jax_fn is not None:
            return jax_fn(pos0, vel0, params)
        pos1, vel1, w_pre = _native_forward_numpy(
            np.asarray(pos0, dtype=np.float64),
            np.asarray(vel0, dtype=np.float64),
            np.asarray(params, dtype=np.float64),
            self.spec,
        )
        w_pre.close()
        return pos1, vel1

    def vjp(
        self,
        pos0: Any,
        vel0: Any,
        params: Any,
    ) -> tuple[tuple[Any, Any], Callable[[tuple[Any, Any]], tuple[Any, Any, Any]]]:
        """Return `((pos1, vel1), pullback_fn)` matching `jax.vjp` semantics."""
        jax_fn = self._ensure_jax_fn()
        if jax_fn is not None:
            return jax.vjp(jax_fn, pos0, vel0, params)

        pos0_arr = np.array(pos0, dtype=np.float64, copy=True)
        vel0_arr = np.array(vel0, dtype=np.float64, copy=True)
        params_arr = np.array(params, dtype=np.float64, copy=True)
        pos1, vel1, w_pre = _native_forward_numpy(pos0_arr, vel0_arr, params_arr, self.spec)
        w_pre.close()

        def pullback(cotangents: tuple[Any, Any]) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
            gpos1, gvel1 = cotangents
            w_bwd = self.spec.build_pre_world(pos0_arr, vel0_arr, params_arr)
            try:
                return _native_backward_numpy(w_bwd, gpos1, gvel1, self.spec)
            finally:
                w_bwd.close()

        return (pos1, vel1), pullback


def make_jax_ulg_step(spec: UlgAdjointStepSpec) -> UlgJaxVjpCallable:
    """Create a JAX `custom_vjp` (or NumPy VJP harness) callable for `spec`."""
    return UlgJaxVjpCallable(spec)


def ulg_jax_step(
    pos0: Any,
    vel0: Any,
    params: Any,
    spec: UlgAdjointStepSpec,
) -> tuple[Any, Any]:
    """One-shot JAX `custom_vjp` / NumPy VJP step evaluation."""
    return make_jax_ulg_step(spec)(pos0, vel0, params)


# ---- Additive v2.1 Multiphysics Differentiable PyTorch Functions ----


@dataclass
class UlgVayPusherSpec:
    """Immutable physics context for differentiable Vay (2008) relativistic particle pushing."""

    q_over_m: tuple[float, ...]
    dt: float
    n_steps: int = 1
    c_light: float = ULG_MP_C_LIGHT_SI
    u_scale: float = 1.0
    e_scale: float = 1.0
    b_scale: float = 1.0
    lib_path: str | None = None


@dataclass
class UlgFvmHllcSpec:
    """Immutable physics context for differentiable 1D FVM HLLC + Van Leer MUSCL-Hancock."""

    dx: float
    dt: float
    n_steps: int = 1
    gamma: float = 1.4
    bc_mode: int = 1
    cfl_max: float = ULG_MP_FVM_MAX_CFL
    rho_floor: float = 1e-8
    p_floor: float = 1e-8
    lib_path: str | None = None


@dataclass
class UlgChemRosenbrockSpec:
    """Immutable physics context for differentiable stiff Rosenbrock-2 Arrhenius chemistry."""

    dt: float = 1e-3
    n_steps: int = 1
    A_pre: tuple[float, float, float] | None = None
    b_exp: tuple[float, float, float] | None = None
    Ea_R: tuple[float, float, float] | None = None
    K_eq_inv: tuple[float, float, float] | None = None
    temp_scale: float = 1.0
    A_scale: tuple[float, float, float] = (1.0, 1.0, 1.0)
    lib_path: str | None = None


@dataclass
class UlgNeutronics6GroupSpec:
    """Immutable physics context for differentiable transient multigroup + 6-precursor neutronics."""

    n_steps: int = 1
    dx: float = 5.0
    dt: float = 0.01
    bc_mode: int = 0
    use_keff_scaling: bool = False
    k_ref: float = 0.0
    keff_tol: float = 1e-14
    max_power_iters: int = 2000
    D: tuple[float, ...] | None = None
    sigma_t: tuple[float, ...] | None = None
    nu_sigma_f: tuple[float, ...] | None = None
    chi: tuple[float, ...] | None = None
    sigma_s: tuple[float, ...] | None = None
    inv_v: tuple[float, ...] | None = None
    beta: tuple[float, ...] | None = None
    lam: tuple[float, ...] | None = None
    lib_path: str | None = None


@dataclass
class UlgDecPotentialSpec:
    """
    Immutable physics context for differentiable 3D DEC elliptic SPD potential solves.

    Grid flattening follows the native C `dec_idx3(ix, iy, iz, nx, ny) = (iz * ny + iy) * nx + ix`
    convention: pass `kappa` and `rhs` either as 1D `(nx * ny * nz,)` or 3D `(nz, ny, nx)`.
    """

    nx: int
    ny: int
    nz: int
    dirichlet_mask: tuple[int, ...]
    dirichlet_val: tuple[float, ...]
    domain_len: tuple[float, float, float] = (1.0, 1.0, 1.0)
    max_iters: int = 120
    tol: float = 1e-13
    kappa_scale: float = 1.0
    lib_path: str | None = None


if _HAS_TORCH:

    class UlgVayPusherFn(torch.autograd.Function):  # type: ignore[misc]
        """
        Exact native C11 reverse-mode differentiable Vay (2008) relativistic pusher.

        Inputs:
          - `pos0`:    Tensor[N, 3] initial positions [m]
          - `u0`:      Tensor[N, 3] initial proper velocities (scaled by `spec.u_scale`) [m/s]
          - `E_field`: Tensor[3]    uniform electric field (scaled by `spec.e_scale`) [V/m]
          - `B_field`: Tensor[3]    uniform magnetic field (scaled by `spec.b_scale`) [T]
          - `spec`:    `UlgVayPusherSpec`

        Outputs:
          - `(pos_out[N, 3], u_out[N, 3] / u_scale, gamma_out[N])`
        """

        @staticmethod
        def forward(
            ctx: Any,
            pos0: Any,
            u0: Any,
            E_field: Any,
            B_field: Any,
            spec: UlgVayPusherSpec,
        ) -> tuple[Any, Any, Any]:
            if not isinstance(spec, UlgVayPusherSpec):
                raise TypeError("spec must be an UlgVayPusherSpec instance")
            pos_meta = (pos0.dtype, pos0.device, tuple(pos0.shape))
            u_meta = (u0.dtype, u0.device, tuple(u0.shape))
            e_meta = (E_field.dtype, E_field.device, tuple(E_field.shape))
            b_meta = (B_field.dtype, B_field.device, tuple(B_field.shape))

            pos0_np = _to_cpu_f64_numpy(pos0)
            u0_np = _to_cpu_f64_numpy(u0)
            e_raw = _to_cpu_f64_numpy(E_field)
            b_raw = _to_cpu_f64_numpy(B_field)
            if e_raw.shape != (3,) or b_raw.shape != (3,):
                raise ValueError(f"Expected E_field, B_field shape (3,), got {e_raw.shape}, {b_raw.shape}")
            e_np = e_raw
            b_np = b_raw
            if pos0_np.ndim != 2 or u0_np.ndim != 2:
                raise ValueError(f"Expected 2D pos0, u0 of shape (N, 3), got {pos0_np.shape}, {u0_np.shape}")
            n = int(pos0_np.shape[0])
            if pos0_np.shape != (n, 3) or u0_np.shape != (n, 3):
                raise ValueError(f"Expected pos0, u0 shape ({n}, 3), got {pos0_np.shape}, {u0_np.shape}")
            if len(spec.q_over_m) != n:
                raise ValueError(f"Spec q_over_m count ({len(spec.q_over_m)}) != N ({n})")

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            p_out, u_out, gam_out, _, _ = client.step_accel_vay_boris(
                pos0_np.reshape(3 * n).tolist(),
                (u0_np * spec.u_scale).reshape(3 * n).tolist(),
                spec.q_over_m,
                dt=spec.dt,
                n_steps=spec.n_steps,
                E_field=(e_np * spec.e_scale).tolist(),
                B_field=(b_np * spec.b_scale).tolist(),
                pusher_mode=ULG_MP_PUSHER_VAY,
                use_gpu=0,
                c_light=spec.c_light,
            )

            pos_t = _from_f64_numpy(
                np.asarray(p_out, dtype=np.float64).reshape(n, 3),
                pos_meta[0], pos_meta[1], pos_meta[2],
            )
            u_t = _from_f64_numpy(
                np.asarray(u_out, dtype=np.float64).reshape(n, 3) / spec.u_scale,
                u_meta[0], u_meta[1], u_meta[2],
            )
            gam_t = _from_f64_numpy(
                np.asarray(gam_out, dtype=np.float64),
                u_meta[0], u_meta[1],
            )

            if any(ctx.needs_input_grad[:4]):
                ctx.saved_np = (
                    np.array(pos0_np, dtype=np.float64, copy=True),
                    np.array(u0_np, dtype=np.float64, copy=True),
                    np.array(e_np, dtype=np.float64, copy=True),
                    np.array(b_np, dtype=np.float64, copy=True),
                )
            else:
                ctx.saved_np = None
            ctx.spec = spec
            ctx.metas = (pos_meta, u_meta, e_meta, b_meta)
            ctx.n_particles = n
            return pos_t, u_t, gam_t

        @staticmethod
        @torch.autograd.function.once_differentiable
        def backward(
            ctx: Any,
            grad_pos_out: Any,
            grad_u_out: Any,
            grad_gamma_out: Any,
        ) -> tuple[Any, Any, Any, Any, None]:
            saved = getattr(ctx, "saved_np", None)
            if saved is None:
                return None, None, None, None, None
            pos0_np, u0_np, e_np, b_np = saved
            spec: UlgVayPusherSpec = ctx.spec
            n = ctx.n_particles

            gp_list = (
                _to_cpu_f64_numpy(grad_pos_out).reshape(3 * n).tolist()
                if grad_pos_out is not None
                else None
            )
            gu_list = (
                (_to_cpu_f64_numpy(grad_u_out) / spec.u_scale).reshape(3 * n).tolist()
                if grad_u_out is not None
                else None
            )
            gg_list = (
                _to_cpu_f64_numpy(grad_gamma_out).reshape(n).tolist()
                if grad_gamma_out is not None
                else None
            )

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            adj = client.vay_adjoint(
                pos0_np.reshape(3 * n).tolist(),
                (u0_np * spec.u_scale).reshape(3 * n).tolist(),
                spec.q_over_m,
                E_field=(e_np * spec.e_scale).tolist(),
                B_field=(b_np * spec.b_scale).tolist(),
                dt=spec.dt,
                n_steps=spec.n_steps,
                c_light=spec.c_light,
                dL_dpos_out=gp_list,
                dL_du_out=gu_list,
                dL_dgamma_out=gg_list,
            )

            pos_meta, u_meta, e_meta, b_meta = ctx.metas
            out_pos0 = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dpos0"], dtype=np.float64).reshape(n, 3),
                    pos_meta[0], pos_meta[1], pos_meta[2],
                )
                if ctx.needs_input_grad[0]
                else None
            )
            out_u0 = (
                _from_f64_numpy(
                    np.asarray(adj["dL_du0"], dtype=np.float64).reshape(n, 3) * spec.u_scale,
                    u_meta[0], u_meta[1], u_meta[2],
                )
                if ctx.needs_input_grad[1]
                else None
            )
            out_E = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dE"], dtype=np.float64) * spec.e_scale,
                    e_meta[0], e_meta[1], e_meta[2],
                )
                if ctx.needs_input_grad[2]
                else None
            )
            out_B = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dB"], dtype=np.float64) * spec.b_scale,
                    b_meta[0], b_meta[1], b_meta[2],
                )
                if ctx.needs_input_grad[3]
                else None
            )
            return out_pos0, out_u0, out_E, out_B, None

    class UlgFvmHllcFn(torch.autograd.Function):  # type: ignore[misc]
        """
        Exact native C11 reverse-mode differentiable 1D FVM HLLC + Van Leer MUSCL-Hancock.

        Inputs:
          - `rho0`: Tensor[N] initial cell densities
          - `u0`:   Tensor[N] initial cell velocities
          - `p0`:   Tensor[N] initial cell pressures
          - `spec`: `UlgFvmHllcSpec`

        Outputs:
          - `(rho_out[N], u_out[N], p_out[N], E_out[N])`
        """

        @staticmethod
        def forward(
            ctx: Any,
            rho0: Any,
            u0: Any,
            p0: Any,
            spec: UlgFvmHllcSpec,
        ) -> tuple[Any, Any, Any, Any]:
            if not isinstance(spec, UlgFvmHllcSpec):
                raise TypeError("spec must be an UlgFvmHllcSpec instance")
            if rho0.ndim != 1 or u0.ndim != 1 or p0.ndim != 1:
                raise ValueError(
                    f"Expected 1D tensors for (rho0, u0, p0), got ndims=({rho0.ndim}, {u0.ndim}, {p0.ndim})"
                )
            if rho0.shape != u0.shape or rho0.shape != p0.shape:
                raise ValueError(
                    f"rho0, u0, p0 must share identical 1D shape, got {tuple(rho0.shape)}, {tuple(u0.shape)}, {tuple(p0.shape)}"
                )
            r_meta = (rho0.dtype, rho0.device, tuple(rho0.shape))
            u_meta = (u0.dtype, u0.device, tuple(u0.shape))
            p_meta = (p0.dtype, p0.device, tuple(p0.shape))

            r_np = _to_cpu_f64_numpy(rho0)
            u_np = _to_cpu_f64_numpy(u0)
            p_np = _to_cpu_f64_numpy(p0)
            n = int(r_np.shape[0])
            if n < 2:
                raise ValueError(f"Expected 1D FVM length >= 2, got {n}")

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            res = client.fvm_adjoint(
                r_np.tolist(),
                p_np.tolist(),
                u0=u_np.tolist(),
                dx=spec.dx,
                dt=spec.dt,
                n_steps=spec.n_steps,
                gamma=spec.gamma,
                bc_mode=spec.bc_mode,
                cfl_max=spec.cfl_max,
                rho_floor=spec.rho_floor,
                p_floor=spec.p_floor,
            )

            rho_t = _from_f64_numpy(np.asarray(res["rho_out"], dtype=np.float64), r_meta[0], r_meta[1], r_meta[2])
            u_t = _from_f64_numpy(np.asarray(res["u_out"], dtype=np.float64), u_meta[0], u_meta[1], u_meta[2])
            p_t = _from_f64_numpy(np.asarray(res["p_out"], dtype=np.float64), p_meta[0], p_meta[1], p_meta[2])
            E_t = _from_f64_numpy(np.asarray(res["E_out"], dtype=np.float64), p_meta[0], p_meta[1], p_meta[2])

            if any(ctx.needs_input_grad[:3]):
                ctx.saved_np = (
                    np.array(r_np, dtype=np.float64, copy=True),
                    np.array(u_np, dtype=np.float64, copy=True),
                    np.array(p_np, dtype=np.float64, copy=True),
                )
            else:
                ctx.saved_np = None
            ctx.spec = spec
            ctx.metas = (r_meta, u_meta, p_meta)
            return rho_t, u_t, p_t, E_t

        @staticmethod
        @torch.autograd.function.once_differentiable
        def backward(
            ctx: Any,
            grad_rho: Any,
            grad_u: Any,
            grad_p: Any,
            grad_E: Any,
        ) -> tuple[Any, Any, Any, None]:
            saved = getattr(ctx, "saved_np", None)
            if saved is None:
                return None, None, None, None
            r_np, u_np, p_np = saved
            spec: UlgFvmHllcSpec = ctx.spec

            def _to_list(g: Any) -> list[float] | None:
                if g is None:
                    return None
                arr = _to_cpu_f64_numpy(g)
                if arr.ndim != 1 or arr.shape != r_np.shape:
                    raise ValueError(f"Expected 1D cotangent of shape {r_np.shape}, got {arr.shape}")
                return arr.tolist()

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            adj = client.fvm_adjoint(
                r_np.tolist(),
                p_np.tolist(),
                u0=u_np.tolist(),
                dL_drho_out=_to_list(grad_rho),
                dL_du_out=_to_list(grad_u),
                dL_dp_out=_to_list(grad_p),
                dL_dE_out=_to_list(grad_E),
                dx=spec.dx,
                dt=spec.dt,
                n_steps=spec.n_steps,
                gamma=spec.gamma,
                bc_mode=spec.bc_mode,
                cfl_max=spec.cfl_max,
                rho_floor=spec.rho_floor,
                p_floor=spec.p_floor,
            )

            r_meta, u_meta, p_meta = ctx.metas
            out_r = (
                _from_f64_numpy(np.asarray(adj["dL_drho0"], dtype=np.float64), r_meta[0], r_meta[1], r_meta[2])
                if ctx.needs_input_grad[0]
                else None
            )
            out_u = (
                _from_f64_numpy(np.asarray(adj["dL_du0"], dtype=np.float64), u_meta[0], u_meta[1], u_meta[2])
                if ctx.needs_input_grad[1]
                else None
            )
            out_p = (
                _from_f64_numpy(np.asarray(adj["dL_dp0"], dtype=np.float64), p_meta[0], p_meta[1], p_meta[2])
                if ctx.needs_input_grad[2]
                else None
            )
            return out_r, out_u, out_p, None

    class UlgChemRosenbrockFn(torch.autograd.Function):  # type: ignore[misc]
        """
        Exact native C11 reverse-mode differentiable stiff Rosenbrock-2 Arrhenius chemistry.

        Inputs:
          - `species0`: Tensor[N, 8] initial species concentrations (CH4, O2, CO2, H2O, N2, Fe, FeO, H2)
          - `temp_k`:   Tensor[N]    per-cell temperature (scaled by `spec.temp_scale`) [K]
          - `A_pre`:    Optional Tensor[3] Arrhenius pre-exponentials (scaled by `spec.A_scale`), or None
          - `spec`:     `UlgChemRosenbrockSpec`

        Output:
          - `species_out`: Tensor[N, 8] matching `species0` dtype and device.
        """

        @staticmethod
        def forward(
            ctx: Any,
            species0: Any,
            temp_k: Any,
            A_pre: Any,
            spec: UlgChemRosenbrockSpec,
        ) -> Any:
            if not isinstance(spec, UlgChemRosenbrockSpec):
                raise TypeError("spec must be an UlgChemRosenbrockSpec instance")
            if species0.ndim != 2 or species0.shape[1] != 8:
                raise ValueError(f"Expected species0 shape (N, 8), got {tuple(species0.shape)}")
            n_cells = int(species0.shape[0])
            if n_cells < 1:
                raise ValueError("species0 must have at least 1 cell")
            if temp_k.ndim != 1 or temp_k.shape != (n_cells,):
                raise ValueError(f"Expected temp_k shape ({n_cells},), got {tuple(temp_k.shape)}")
            if A_pre is not None and (A_pre.ndim != 1 or A_pre.shape != (3,)):
                raise ValueError(f"Expected A_pre shape (3,), got {tuple(A_pre.shape)}")

            sp_meta = (species0.dtype, species0.device, tuple(species0.shape))
            t_meta = (temp_k.dtype, temp_k.device, tuple(temp_k.shape))
            a_meta = (A_pre.dtype, A_pre.device, tuple(A_pre.shape)) if A_pre is not None else None

            sp_np = _to_cpu_f64_numpy(species0)
            t_np = _to_cpu_f64_numpy(temp_k)
            a_np = _to_cpu_f64_numpy(A_pre) if A_pre is not None else None

            a_eff: Sequence[float] | None
            if a_np is not None:
                a_scale = np.asarray(spec.A_scale, dtype=np.float64)
                a_eff = (a_np * a_scale).tolist()
            else:
                a_eff = spec.A_pre

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            res = client.chemistry_adjoint(
                sp_np.reshape(8 * n_cells).tolist(),
                dL_dspecies_out=None,
                dt=spec.dt,
                n_steps=spec.n_steps,
                temp_k=float(t_np[0]) * spec.temp_scale,
                cell_temp_k=(t_np * spec.temp_scale).tolist(),
                A_pre=a_eff,
                b_exp=spec.b_exp,
                Ea_R=spec.Ea_R,
                K_eq_inv=spec.K_eq_inv,
            )

            sp_out = _from_f64_numpy(
                np.asarray(res["species_out"], dtype=np.float64).reshape(n_cells, 8),
                sp_meta[0], sp_meta[1], sp_meta[2],
            )
            if any(ctx.needs_input_grad[:3]):
                ctx.saved_np = (
                    np.array(sp_np, dtype=np.float64, copy=True),
                    np.array(t_np, dtype=np.float64, copy=True),
                    np.array(a_np, dtype=np.float64, copy=True) if a_np is not None else None,
                )
            else:
                ctx.saved_np = None
            ctx.spec = spec
            ctx.metas = (sp_meta, t_meta, a_meta)
            ctx.n_cells = n_cells
            return sp_out

        @staticmethod
        @torch.autograd.function.once_differentiable
        def backward(ctx: Any, grad_species_out: Any) -> tuple[Any, Any, Any, None]:
            saved = getattr(ctx, "saved_np", None)
            if saved is None or grad_species_out is None:
                return None, None, None, None
            sp_np, t_np, a_np = saved
            spec: UlgChemRosenbrockSpec = ctx.spec
            n_cells = ctx.n_cells

            g_np = _to_cpu_f64_numpy(grad_species_out)
            if g_np.shape != (n_cells, 8):
                raise ValueError(f"Expected grad_species_out shape ({n_cells}, 8), got {g_np.shape}")

            a_scale = np.asarray(spec.A_scale, dtype=np.float64)
            a_eff = (a_np * a_scale).tolist() if a_np is not None else spec.A_pre

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            adj = client.chemistry_adjoint(
                sp_np.reshape(8 * n_cells).tolist(),
                dL_dspecies_out=g_np.reshape(8 * n_cells).tolist(),
                dt=spec.dt,
                n_steps=spec.n_steps,
                temp_k=float(t_np[0]) * spec.temp_scale,
                cell_temp_k=(t_np * spec.temp_scale).tolist(),
                A_pre=a_eff,
                b_exp=spec.b_exp,
                Ea_R=spec.Ea_R,
                K_eq_inv=spec.K_eq_inv,
            )

            sp_meta, t_meta, a_meta = ctx.metas
            out_sp = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dspecies0"], dtype=np.float64).reshape(n_cells, 8),
                    sp_meta[0], sp_meta[1], sp_meta[2],
                )
                if ctx.needs_input_grad[0]
                else None
            )
            out_t = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dtemp_k"], dtype=np.float64) * spec.temp_scale,
                    t_meta[0], t_meta[1], t_meta[2],
                )
                if ctx.needs_input_grad[1]
                else None
            )
            out_a = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dA_f"], dtype=np.float64) * a_scale,
                    a_meta[0], a_meta[1], a_meta[2],
                )
                if (a_meta is not None and ctx.needs_input_grad[2])
                else None
            )
            return out_sp, out_t, out_a, None

    class UlgNeutronics6GroupFn(torch.autograd.Function):  # type: ignore[misc]
        """
        Exact native C11 reverse-mode differentiable transient multigroup + 6-precursor neutronics.

        Inputs:
          - `phi0`:       Tensor[N, G] initial neutron flux (`1 <= G <= 6`)
          - `prec0`:      Tensor[N, 6] initial 6 delayed neutron precursor densities
          - `sigma_a`:    Optional Tensor[N, G] per-cell absorption cross-section override (or None)
          - `nu_sigma_f`: Optional Tensor[N, G] per-cell fission cross-section override (or None)
          - `spec`:       `UlgNeutronics6GroupSpec`

        Outputs:
          - `(phi_out[N, G], prec_out[N, 6])` matching `phi0` and `prec0` dtype and device.
        """

        @staticmethod
        def forward(
            ctx: Any,
            phi0: Any,
            prec0: Any,
            sigma_a: Any,
            nu_sigma_f: Any,
            spec: UlgNeutronics6GroupSpec,
        ) -> tuple[Any, Any]:
            if not isinstance(spec, UlgNeutronics6GroupSpec):
                raise TypeError("spec must be an UlgNeutronics6GroupSpec instance")
            if phi0.ndim != 2:
                raise ValueError(f"Expected 2D phi0 shape (N, G), got {tuple(phi0.shape)}")
            n_cells, n_groups = int(phi0.shape[0]), int(phi0.shape[1])
            if n_cells < 1 or n_groups < 1 or n_groups > 6:
                raise ValueError(f"Invalid neutronics shape (N={n_cells}, G={n_groups})")
            if prec0.ndim != 2 or prec0.shape != (n_cells, 6):
                raise ValueError(f"Expected prec0 shape ({n_cells}, 6), got {tuple(prec0.shape)}")
            if sigma_a is not None and (sigma_a.ndim != 2 or sigma_a.shape != (n_cells, n_groups)):
                raise ValueError(f"Expected sigma_a shape ({n_cells}, {n_groups}), got {tuple(sigma_a.shape)}")
            if nu_sigma_f is not None and (nu_sigma_f.ndim != 2 or nu_sigma_f.shape != (n_cells, n_groups)):
                raise ValueError(f"Expected nu_sigma_f shape ({n_cells}, {n_groups}), got {tuple(nu_sigma_f.shape)}")

            phi_meta = (phi0.dtype, phi0.device, tuple(phi0.shape))
            prec_meta = (prec0.dtype, prec0.device, tuple(prec0.shape))
            sa_meta = (sigma_a.dtype, sigma_a.device, tuple(sigma_a.shape)) if sigma_a is not None else None
            nsf_meta = (nu_sigma_f.dtype, nu_sigma_f.device, tuple(nu_sigma_f.shape)) if nu_sigma_f is not None else None

            phi_np = _to_cpu_f64_numpy(phi0)
            prec_np = _to_cpu_f64_numpy(prec0)
            sa_np = _to_cpu_f64_numpy(sigma_a) if sigma_a is not None else None
            nsf_np = _to_cpu_f64_numpy(nu_sigma_f) if nu_sigma_f is not None else None

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            res = client.neutronics_adjoint(
                phi_np.reshape(n_cells * n_groups).tolist(),
                prec_np.reshape(n_cells * 6).tolist(),
                n_cells=n_cells,
                n_energy_groups=n_groups,
                n_steps=spec.n_steps,
                dx=spec.dx,
                dt=spec.dt,
                bc_mode=spec.bc_mode,
                use_keff_scaling=spec.use_keff_scaling,
                k_ref=spec.k_ref,
                keff_tol=spec.keff_tol,
                max_power_iters=spec.max_power_iters,
                D=spec.D,
                sigma_t=spec.sigma_t,
                nu_sigma_f=spec.nu_sigma_f,
                chi=spec.chi,
                sigma_s=spec.sigma_s,
                inv_v=spec.inv_v,
                beta=spec.beta,
                lam=spec.lam,
                cell_sigma_a=sa_np.reshape(n_cells * n_groups).tolist() if sa_np is not None else None,
                cell_nu_sigma_f=nsf_np.reshape(n_cells * n_groups).tolist() if nsf_np is not None else None,
                dL_dphi_out=None,
                dL_dprec_out=None,
            )

            phi_t = _from_f64_numpy(
                np.asarray(res["phi_out"], dtype=np.float64).reshape(n_cells, n_groups),
                phi_meta[0], phi_meta[1], phi_meta[2],
            )
            prec_t = _from_f64_numpy(
                np.asarray(res["prec_out"], dtype=np.float64).reshape(n_cells, 6),
                prec_meta[0], prec_meta[1], prec_meta[2],
            )

            if any(ctx.needs_input_grad[:4]):
                ctx.saved_np = (
                    np.array(phi_np, dtype=np.float64, copy=True),
                    np.array(prec_np, dtype=np.float64, copy=True),
                    np.array(sa_np, dtype=np.float64, copy=True) if sa_np is not None else None,
                    np.array(nsf_np, dtype=np.float64, copy=True) if nsf_np is not None else None,
                )
            else:
                ctx.saved_np = None
            ctx.spec = spec
            ctx.metas = (phi_meta, prec_meta, sa_meta, nsf_meta)
            ctx.dims = (n_cells, n_groups)
            return phi_t, prec_t

        @staticmethod
        @torch.autograd.function.once_differentiable
        def backward(
            ctx: Any,
            grad_phi_out: Any,
            grad_prec_out: Any,
        ) -> tuple[Any, Any, Any, Any, None]:
            saved = getattr(ctx, "saved_np", None)
            if saved is None or (grad_phi_out is None and grad_prec_out is None):
                return None, None, None, None, None
            phi_np, prec_np, sa_np, nsf_np = saved
            spec: UlgNeutronics6GroupSpec = ctx.spec
            n_cells, n_groups = ctx.dims

            gphi_list = None
            if grad_phi_out is not None:
                gp = _to_cpu_f64_numpy(grad_phi_out)
                if gp.shape != (n_cells, n_groups):
                    raise ValueError(f"Expected grad_phi_out shape ({n_cells}, {n_groups}), got {gp.shape}")
                gphi_list = gp.reshape(n_cells * n_groups).tolist()

            gprec_list = None
            if grad_prec_out is not None:
                gc = _to_cpu_f64_numpy(grad_prec_out)
                if gc.shape != (n_cells, 6):
                    raise ValueError(f"Expected grad_prec_out shape ({n_cells}, 6), got {gc.shape}")
                gprec_list = gc.reshape(n_cells * 6).tolist()

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            adj = client.neutronics_adjoint(
                phi_np.reshape(n_cells * n_groups).tolist(),
                prec_np.reshape(n_cells * 6).tolist(),
                n_cells=n_cells,
                n_energy_groups=n_groups,
                n_steps=spec.n_steps,
                dx=spec.dx,
                dt=spec.dt,
                bc_mode=spec.bc_mode,
                use_keff_scaling=spec.use_keff_scaling,
                k_ref=spec.k_ref,
                keff_tol=spec.keff_tol,
                max_power_iters=spec.max_power_iters,
                D=spec.D,
                sigma_t=spec.sigma_t,
                nu_sigma_f=spec.nu_sigma_f,
                chi=spec.chi,
                sigma_s=spec.sigma_s,
                inv_v=spec.inv_v,
                beta=spec.beta,
                lam=spec.lam,
                cell_sigma_a=sa_np.reshape(n_cells * n_groups).tolist() if sa_np is not None else None,
                cell_nu_sigma_f=nsf_np.reshape(n_cells * n_groups).tolist() if nsf_np is not None else None,
                dL_dphi_out=gphi_list,
                dL_dprec_out=gprec_list,
            )

            phi_meta, prec_meta, sa_meta, nsf_meta = ctx.metas
            out_phi = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dphi0"], dtype=np.float64).reshape(n_cells, n_groups),
                    phi_meta[0], phi_meta[1], phi_meta[2],
                )
                if ctx.needs_input_grad[0]
                else None
            )
            out_prec = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dprec0"], dtype=np.float64).reshape(n_cells, 6),
                    prec_meta[0], prec_meta[1], prec_meta[2],
                )
                if ctx.needs_input_grad[1]
                else None
            )
            out_sa = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dsigma_a"], dtype=np.float64).reshape(n_cells, n_groups),
                    sa_meta[0], sa_meta[1], sa_meta[2],
                )
                if (sa_meta is not None and ctx.needs_input_grad[2])
                else None
            )
            out_nsf = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dnu_sigma_f"], dtype=np.float64).reshape(n_cells, n_groups),
                    nsf_meta[0], nsf_meta[1], nsf_meta[2],
                )
                if (nsf_meta is not None and ctx.needs_input_grad[3])
                else None
            )
            return out_phi, out_prec, out_sa, out_nsf, None

    class UlgDecPotentialFn(torch.autograd.Function):  # type: ignore[misc]
        """
        Exact O(1)-solve adjoint-state differentiable 3D DEC elliptic SPD potential solver.

        Inputs:
          - `kappa`: Tensor of shape `(nx*ny*nz,)` or `(nz, ny, nx)` (conductivity/permeability,
                     scaled by `spec.kappa_scale`)
          - `rhs`:   Optional Tensor matching `kappa.shape`, or None (zero RHS)
          - `spec`:  `UlgDecPotentialSpec`

        Output:
          - `phi`: Tensor matching `kappa` dtype, device, and shape.
        """

        @staticmethod
        def forward(
            ctx: Any,
            kappa: Any,
            rhs: Any,
            spec: UlgDecPotentialSpec,
        ) -> Any:
            if not isinstance(spec, UlgDecPotentialSpec):
                raise TypeError("spec must be an UlgDecPotentialSpec instance")
            n = int(spec.nx) * int(spec.ny) * int(spec.nz)
            if spec.nx < 2 or spec.ny < 2 or spec.nz < 2:
                raise ValueError(f"DEC grid dimensions must be >= 2, got ({spec.nx}, {spec.ny}, {spec.nz})")
            if kappa.ndim == 1:
                if kappa.shape != (n,):
                    raise ValueError(f"Expected 1D kappa shape ({n},), got {tuple(kappa.shape)}")
            elif kappa.ndim == 3:
                if kappa.shape != (spec.nz, spec.ny, spec.nx):
                    raise ValueError(
                        f"Expected 3D kappa shape ({spec.nz}, {spec.ny}, {spec.nx}), got {tuple(kappa.shape)}"
                    )
            else:
                raise ValueError(f"Expected 1D or 3D kappa tensor, got ndim={kappa.ndim}")

            if rhs is not None and tuple(rhs.shape) != tuple(kappa.shape):
                raise ValueError(f"rhs shape {tuple(rhs.shape)} must match kappa shape {tuple(kappa.shape)}")

            k_meta = (kappa.dtype, kappa.device, tuple(kappa.shape))
            r_meta = (rhs.dtype, rhs.device, tuple(rhs.shape)) if rhs is not None else None

            k_np = _to_cpu_f64_numpy(kappa).reshape(n)
            r_np = _to_cpu_f64_numpy(rhs).reshape(n) if rhs is not None else None

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            res = client.dec_adjoint(
                (k_np * spec.kappa_scale).tolist(),
                spec.dirichlet_mask,
                spec.dirichlet_val,
                nx=spec.nx,
                ny=spec.ny,
                nz=spec.nz,
                rhs=r_np.tolist() if r_np is not None else None,
                dL_dphi_out=None,
                domain_len=spec.domain_len,
                max_iters=spec.max_iters,
                tol=spec.tol,
            )

            phi_t = _from_f64_numpy(
                np.asarray(res["phi_out"], dtype=np.float64),
                k_meta[0], k_meta[1], k_meta[2],
            )
            if any(ctx.needs_input_grad[:2]):
                ctx.saved_np = (
                    np.array(k_np, dtype=np.float64, copy=True),
                    np.array(r_np, dtype=np.float64, copy=True) if r_np is not None else None,
                )
            else:
                ctx.saved_np = None
            ctx.spec = spec
            ctx.metas = (k_meta, r_meta)
            ctx.n_total = n
            return phi_t

        @staticmethod
        @torch.autograd.function.once_differentiable
        def backward(ctx: Any, grad_phi: Any) -> tuple[Any, Any, None]:
            saved = getattr(ctx, "saved_np", None)
            if saved is None or grad_phi is None:
                return None, None, None
            k_np, r_np = saved
            spec: UlgDecPotentialSpec = ctx.spec
            k_meta, r_meta = ctx.metas
            n = ctx.n_total

            gp = _to_cpu_f64_numpy(grad_phi)
            if tuple(gp.shape) != k_meta[2]:
                raise ValueError(f"Expected grad_phi shape {k_meta[2]}, got {gp.shape}")

            client = UlgMultiphysicsClient(lib_path=spec.lib_path)
            adj = client.dec_adjoint(
                (k_np * spec.kappa_scale).tolist(),
                spec.dirichlet_mask,
                spec.dirichlet_val,
                nx=spec.nx,
                ny=spec.ny,
                nz=spec.nz,
                rhs=r_np.tolist() if r_np is not None else None,
                dL_dphi_out=gp.reshape(n).tolist(),
                domain_len=spec.domain_len,
                max_iters=spec.max_iters,
                tol=spec.tol,
            )

            out_k = (
                _from_f64_numpy(
                    np.asarray(adj["dL_dsigma"], dtype=np.float64) * spec.kappa_scale,
                    k_meta[0], k_meta[1], k_meta[2],
                )
                if ctx.needs_input_grad[0]
                else None
            )
            out_r = (
                _from_f64_numpy(
                    np.asarray(adj["dL_drhs"], dtype=np.float64),
                    r_meta[0], r_meta[1], r_meta[2],
                )
                if (r_meta is not None and ctx.needs_input_grad[1])
                else None
            )
            return out_k, out_r, None

else:  # pragma: no cover

    class UlgVayPusherFn:  # type: ignore[no-redef]
        @classmethod
        def apply(cls, *args: Any, **kwargs: Any) -> Any:
            raise ImportError("PyTorch is required to invoke UlgVayPusherFn.apply()")

    class UlgFvmHllcFn:  # type: ignore[no-redef]
        @classmethod
        def apply(cls, *args: Any, **kwargs: Any) -> Any:
            raise ImportError("PyTorch is required to invoke UlgFvmHllcFn.apply()")

    class UlgChemRosenbrockFn:  # type: ignore[no-redef]
        @classmethod
        def apply(cls, *args: Any, **kwargs: Any) -> Any:
            raise ImportError("PyTorch is required to invoke UlgChemRosenbrockFn.apply()")

    class UlgNeutronics6GroupFn:  # type: ignore[no-redef]
        @classmethod
        def apply(cls, *args: Any, **kwargs: Any) -> Any:
            raise ImportError("PyTorch is required to invoke UlgNeutronics6GroupFn.apply()")

    class UlgDecPotentialFn:  # type: ignore[no-redef]
        @classmethod
        def apply(cls, *args: Any, **kwargs: Any) -> Any:
            raise ImportError("PyTorch is required to invoke UlgDecPotentialFn.apply()")


def ulg_vay_push_torch(
    pos0: Any,
    u0: Any,
    E_field: Any,
    B_field: Any,
    spec: UlgVayPusherSpec,
) -> tuple[Any, Any, Any]:
    """Functional PyTorch wrapper around `UlgVayPusherFn.apply`."""
    return UlgVayPusherFn.apply(pos0, u0, E_field, B_field, spec)


def ulg_fvm_hllc_torch(
    rho0: Any,
    u0: Any,
    p0: Any,
    spec: UlgFvmHllcSpec,
) -> tuple[Any, Any, Any, Any]:
    """Functional PyTorch wrapper around `UlgFvmHllcFn.apply`."""
    return UlgFvmHllcFn.apply(rho0, u0, p0, spec)


def ulg_chem_rosenbrock_torch(
    species0: Any,
    temp_k: Any,
    spec: UlgChemRosenbrockSpec | None = None,
    *,
    A_pre: Any | None = None,
) -> Any:
    """Functional PyTorch wrapper around `UlgChemRosenbrockFn.apply`."""
    eff_spec = spec if spec is not None else UlgChemRosenbrockSpec()
    return UlgChemRosenbrockFn.apply(species0, temp_k, A_pre, eff_spec)


def ulg_neutronics_6group_torch(
    phi0: Any,
    prec0: Any,
    sigma_a: Any,
    nu_sigma_f: Any,
    spec: UlgNeutronics6GroupSpec | None = None,
) -> tuple[Any, Any]:
    """Functional PyTorch wrapper around `UlgNeutronics6GroupFn.apply`."""
    eff_spec = spec if spec is not None else UlgNeutronics6GroupSpec()
    return UlgNeutronics6GroupFn.apply(phi0, prec0, sigma_a, nu_sigma_f, eff_spec)


def ulg_dec_potential_torch(
    kappa: Any,
    rhs: Any,
    spec: UlgDecPotentialSpec,
) -> Any:
    """Functional PyTorch wrapper around `UlgDecPotentialFn.apply`."""
    return UlgDecPotentialFn.apply(kappa, rhs, spec)

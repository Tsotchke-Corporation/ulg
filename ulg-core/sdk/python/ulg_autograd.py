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

from ulg_world import UlgWorld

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
            pos0_np = pos0.detach().to(device="cpu", dtype=torch.float64).numpy()
            vel0_np = vel0.detach().to(device="cpu", dtype=torch.float64).numpy()
            params_np = params.detach().to(device="cpu", dtype=torch.float64).numpy()

            pos1_np, vel1_np, w_pre = _native_forward_numpy(
                pos0_np, vel0_np, params_np, spec
            )
            # Always release native handle before returning from forward so even
            # abandoned autograd graphs or retain_graph=True / gradcheck calls
            # never leak a native ulg_world_t*.
            w_pre.close()

            pos1 = torch.from_numpy(pos1_np).to(device=pos0_meta[1], dtype=pos0_meta[0]).reshape(pos0_meta[2])
            vel1 = torch.from_numpy(vel1_np).to(device=vel0_meta[1], dtype=vel0_meta[0]).reshape(vel0_meta[2])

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
                    gpos_np = grad_pos1.detach().to(device="cpu", dtype=torch.float64).numpy()
                if grad_vel1 is None:
                    gvel_np = np.zeros((n, 3), dtype=np.float64)
                else:
                    gvel_np = grad_vel1.detach().to(device="cpu", dtype=torch.float64).numpy()

                gp0, gv0, gpar = _native_backward_numpy(
                    w_pre, gpos_np, gvel_np, ctx.spec
                )
                p_dt, p_dev, p_shape = ctx.pos0_meta
                v_dt, v_dev, v_shape = ctx.vel0_meta
                prm_dt, prm_dev, prm_shape = ctx.params_meta

                out_p = (
                    torch.from_numpy(gp0).to(device=p_dev, dtype=p_dt).reshape(p_shape)
                    if ctx.needs_input_grad[0]
                    else None
                )
                out_v = (
                    torch.from_numpy(gv0).to(device=v_dev, dtype=v_dt).reshape(v_shape)
                    if ctx.needs_input_grad[1]
                    else None
                )
                out_prm = (
                    torch.from_numpy(gpar).to(device=prm_dev, dtype=prm_dt).reshape(prm_shape)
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

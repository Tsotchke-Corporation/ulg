# ULG 2.0 Examples — Differentiable Physics & Open-Format Workflows

Live, runnable reference pipelines exercising the compiled `libulg_core` native
continuum engine (`ABI v2.0`, fingerprint `ulg-world-v2:abi2h32s6a16`), exact
native C reverse-mode adjoints (`UlgAdjointStepFunction`), live Apple Silicon
Metal GPU dispatch (`MTLResourceStorageModeShared`), and ULG's zero-dependency
bidirectional open-format I/O layer (`ulg_io_formats.py`).

## Prerequisites

1. **Compiled `libulg_core` shared library**: `ulg-core/sdk/libulg_core.dylib`
   (macOS) or `libulg_core.so` (Linux). Build via:
   ```bash
   bash ulg-core/sdk/build_and_test_sdk.sh
   ```
2. **Python 3.10+** with `numpy` and `torch` (tested with Python 3.12 + PyTorch 2.11.0).
   Both scripts resolve `ulg-core/sdk/python` and `ulg-core/io` automatically —
   no `pip install` step is required to run directly from the repository root.

---

## Quickstart Commands

### 1. Live Differentiable Inverse-Design Suite

Runs two complete gradient-based inverse-design workflows end-to-end:

```bash
python3 ulg-core/examples/inverse_design_quench_and_chip.py
```

Optional flags:
- `--out-dir /tmp/ulg_chip_out` — persist exported `.vtu`, `.h5`, `.vdb`, and `.usda` artifacts (otherwise written inside a cleaned temporary directory).
- `--json` — emit the full machine-readable verification receipt as JSON.

#### What It Runs & Measured Verification Receipts

- **Example 1 — Continuum Mechanics & Thermal Quench Inverse Design (`PyTorch Adam` + `UlgAdjointStepFunction`)**:
  - Evolves an 8-particle 3D thermo-elastic alloy billet (MoonLab correlated material 0, thermal quench gradient 315–535 K, yield-regime pre-strain) over 4 differentiable MLS-MPM substeps (`dt_sub = 9.0e-7 s`, `dt_total = 3.6e-6 s`).
  - Backpropagates through exact native C reverse-mode symbolic adjoints (`ulg_world_adjoint_step`) to jointly optimize 3D launch velocity `v0` and scaled material parameters `(k_vol, mu_shear, k_thermal)`.
  - **Measured results** (Apple M2 Ultra, PyTorch 2.11.0):
    - Central finite-difference gradient check: `rel_err(v0) = 2.232e-07`, `rel_err(params) = 9.342e-06` (`< 1e-4` PASS).
    - Strictly monotonic Adam convergence (36 iterations): loss `5.4498 -> 1.7772e-02` (**99.67% reduction, 306.6x**).
    - Final native `UlgWorld` rollout conservation: `rlvr_pass = True`, `|dM|/M0 = 0.00e+00`, `|dE|/E0 = 7.283e-04`, `conservation_drift_rel = 7.283e-04`.

- **Example 2 — Quantum Chip Packaging / Thermal-QEC Co-Design (`GDSII -> 3D Voxels -> FVM + Lindblad + QEC -> 4 Open Formats`)**:
  - Builds and parses a real binary GDSII stream (`572 B`, 7 polygons: Layer 1 Si interposer substrate, Layer 2 Cu thermal spreader, Layer 3 central vMTJ/photonic driver pad + 4 superconducting Nb qubit pads), then extrudes it via `extrude_foundry_layers_to_voxels` into an `(8, 8, 3)` 3D voxel stack (`136` active voxels, `300` FVM faces).
  - Solves the coupled differentiable 3D finite-volume thermal system + Cu/Si thermoelastic strain + exact analytical 2x2 GKSL Lindblad `(T1, T2)` propagator + BB72 `[[72, 12, 6]]` QEC logical error rate model, optimizing copper spreader thickness `t_cu` and perimeter TIM conductance `g_tim` under an explicit copper areal-mass budget (`<= 0.072 kg/m^2`).
  - **Measured results**:
    - Central finite-difference gradient check: `rel_err = 1.162e-07` (`< 1e-5` PASS).
    - Design convergence: `t_cu: 1.50 -> 7.68 um` (`Cu areal mass = 0.06882 <= 0.07200 kg/m^2`), `g_tim: 1.50e5 -> 9.30e5 W/(m^2*K)`.
    - Physics improvement: peak hotspot `dT: 88.02 K -> 28.12 K (-68.1%)`, `T1: 28.3 -> 104.9 us`, `T2: 2.7 -> 18.6 us`, Lindblad `|Tr(rho) - 1| = 0.00e+00`, BB72 `LER: 4.561e-02 -> 5.393e-05` (**845.8x suppression**).
    - 4-format export & round-trip re-parsing parity:
      - VTK XML `.vtu` (`12,064 B`, max temp error `0.00e+00 K`)
      - HDF5 v2 Binary `.h5` (`11,212 B`, Jenkins `lookup3` verified, max temp error `0.00e+00 K`)
      - OpenVDB 5-4-3 `.vdb` (`812 B`, `136` active voxels, float32 max error `1.50e-05 K`)
      - OpenUSD `.usda` (`32,856 B`, relative mass error `0.00e+00`)

---

### 2. Multi-Discipline Open-Format End-to-End Pipeline

Ingests 5 distinct engineering/scientific formats through `ulg_io_formats.py` -> `ingest_to_ulg_world_state` -> paired O(1) CoW-forked `UlgWorld` runs on **CPU `f64`** and **Apple Silicon Metal GPU**, then exports and round-trip verifies `ulg.world.v2` Protobuf (`.pb`), VTK (`.vtu`), HDF5 v2 (`.h5`), and OpenUSD (`.usda`):

```bash
python3 ulg-core/examples/open_format_end_to_end.py
```

Optional flags: `--out-dir PATH`, `--json`.

#### Measured Discipline Receipts (Apple M2 Ultra)

| Discipline & Source Format | Particles | CPU `f64` `|dM|/M0` | CPU `f64` `|dE|/E0` | Metal GPU vs CPU `max|dx|` | Protobuf `.pb` | VTK / HDF5 / OpenUSD Round-Trip |
|---|---:|---:|---:|---:|---:|---|
| 1. **CIF** Diamond Si (`Fd-3m`) | 8 | `0.00e+00` | `1.251e-05` | `8.67e-08 m` | `5,172 B` (SHA256 exact) | `.vtu` 1,888 B / `.h5` 1,608 B / `.usda` 2,016 B |
| 2. **POSCAR** FCC Cu (`2x2x1`) | 16 | `0.00e+00` | `4.987e-05` | `8.35e-08 m` | `6,406 B` (SHA256 exact) | `.vtu` 3,129 B / `.h5` 2,664 B / `.usda` 4,091 B |
| 3. **STL** Binary Billet (volumetric) | 80 | `0.00e+00` | `3.177e-05` | `1.02e-07 m` | `16,198 B` (SHA256 exact) | `.vtu` 12,847 B / `.h5` 8,686 B / `.usda` 20,817 B |
| 4. **URDF** 5-Link Manipulator | 5 | `0.00e+00` | `2.533e-06` | `8.50e-08 m` | `4,713 B` (SHA256 exact) | `.vtu` 1,422 B / `.h5` 886 B / `.usda` 1,269 B |
| 5. **Chemkin** H2/O2/N2 Kinetics | 27 | `0.00e+00` | `8.954e-08` | `5.15e-08 m` | `8,089 B` (SHA256 exact) | `.vtu` 4,495 B / `.h5` 3,174 B / `.usda` 6,488 B |

All 5/5 disciplines pass `rlvr_pass == True` on both CPU `f64` and Apple Metal GPU (zero-copy unified memory, `6.7–8.8 GFLOP/s`, `14.5–17.0 GB/s`) with exact temperature/mass round-trip parity across all exported artifacts.

---

## Integration Patterns for External Teams

### Differentiable ML / Inverse Design (PyTorch)

```python
import sys, torch
sys.path.insert(0, "ulg-core/sdk/python")
from ulg import UlgWorld, UlgAdjointStepFunction, UlgAdjointStepSpec

with UlgWorld(max_particles=32, grid_n=16, enable_moonlab_materials=True) as w:
    # Seed particles and extract immutable physics context
    w.set_particles(...)
    spec = UlgAdjointStepSpec.from_world(w, dt=1.0e-6, param_scales=(1e11, 1e10, 100.0))

# Chain native C forward/adjoint steps inside any PyTorch autograd graph
pos1, vel1 = UlgAdjointStepFunction.apply(pos0, vel0, params, spec)
loss = ((pos1 - pos_target) ** 2).mean()
loss.backward()  # Calls exact C reverse-mode ulg_world_adjoint_step
```

### Robotics, Materials, & Foundry I/O Pipelines

```python
import sys
sys.path.insert(0, "ulg-core/io")
sys.path.insert(0, "ulg-core/sdk/python")
import ulg_io_formats as uio
from ulg import UlgWorld, ULG_BACKEND_METAL_GPU

# Auto-detect and parse CIF, POSCAR, STL, URDF, GDSII, Chemkin, etc.
doc = uio.parse_stl(open("part.stl", "rb").read(), sample_volume=True, spacing=0.05)
world_state = uio.ingest_to_ulg_world_state(doc)

with UlgWorld(max_particles=256, grid_n=16, strict_conservation_fail=True) as w:
    # Populate SoA state, step on CPU f64 or Metal GPU, verify RLVR receipt
    w.set_particles(...)
    telem = w.step_gpu_backend(ULG_BACKEND_METAL_GPU, dt=2.0e-6, substeps=4)
    receipt = w.rlvr_verify()
    w.checkpoint_save_proto("checkpoint.pb")
```

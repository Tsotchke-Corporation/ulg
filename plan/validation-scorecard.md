# ULG Cross-Scale Scientific Validation & Calibration Scorecard

- **Schema:** `ulg.science.validation.v1` (Generated: `2026-11-30T20:13:38.390Z`)
- **Policy:** `advisory: true`, `runtimeAuthority: false`, `blocksWorkflow: false`, `scientificValidation: false` (offline empirical diagnostic only — never a runtime gate or lookup table)
- **Atlas Backend:** `webgpu-vulkan-live-z118-full-md-full-chebyshev`
- **Cached G7 Snapshots Verified:** `nist-atomic-weights`, `pubchem-periodic-table` (integrity ok: `true`, faults: `0`)
- **Overall Empirical Audit:** **426/573 agrees (74.3%)** · 147 deviations · 0 missing

## 1. Per-Domain Quantitative Summary (`10⁻¹⁵ m → 10⁺²⁵ m`)

| Domain | Evaluated | Agree | Deviate | Agreement % | Median |Err| % | Median Bias % | Top Outlier |
|---|---:|---:|---:|---:|---:|---:|---|
| 1. Nuclear Structure (10^-15 m) | 23 | 23 | 0 | 100.0% | 1.1% | +0.1% | — |
| 2. Atomic Weights (NIST SRD 144, Z=1..118) | 94 | 85 | 9 | 90.4% | 0.9% | -0.7% | Li atomicMass: sim 6.01 vs ref 6.97 u |
| 3. Elemental Solids, Crystals & Phase Transitions (PubChem/CRC) | 323 | 192 | 131 | 59.4% | 24.9% | -8.4% | He T_melt: sim 5.4 vs ref 0.95 K |
| 4. Compound Thermodynamics, Dielectric & Optics (NIST WebBook) | 48 | 42 | 6 | 87.5% | 8.4% | -0.4% | CO2 T_melt: sim 96.2 vs ref 217 K |
| 5. Organic Chemistry & Biophysics (Huckel/pKa/Mitchell) | 7 | 7 | 0 | 100.0% | 3.0% | +0.0% | — |
| 6. Planetary Gravity & Stratified Atmospheres (NASA Fact Sheets) | 29 | 29 | 0 | 100.0% | 1.3% | +0.0% | — |
| 7. Stellar Evolution & Lambda-CDM Cosmology (IAU/Planck 2018) | 7 | 7 | 0 | 100.0% | 1.9% | -0.0% | — |
| 8. Relativistic Kerr/BZ, Roche & Binary Astrophysics | 6 | 6 | 0 | 100.0% | 0.0% | -0.0% | — |
| 9. Xenobiology, Photobiology, Redox & Evolutionary Allometry | 7 | 7 | 0 | 100.0% | 5.1% | +5.1% | — |
| 10. Universal Law Graph (32 Nodes) & 40-OOM Schroeder SS Tree | 7 | 7 | 0 | 100.0% | 0.0% | +0.0% | — |
| 11. Tokamak Fusion Plasma, Bosch-Hale & Grad-Shafranov MHD | 12 | 12 | 0 | 100.0% | 0.0% | +0.0% | — |
| 12. Continuum Mie-Gruneisen Shock EOS & Maxwell EM Skin Depth | 10 | 9 | 1 | 90.0% | 3.1% | +0.4% | Al(25kHz) skinDepth: sim 0.296 vs ref 0.519 mm |

## 2. Physics-Root-Cause Calibration Triage (Ranked by Impact)

These groups identify **underlying physical closure approximations** to refine — never per-element or per-material lookup overrides:

### 1. Elemental Melting & Boiling Points (`T_melt` / `T_boil` from cohesive energy & MD)
- **Deviations:** 84 · **Median |Err|:** 47.1% · **Median Bias:** -42%
- **Top Examples:** He `T_melt` (5.4 vs 0.95 K, +468.9%); He `T_boil` (16.7 vs 4.22 K, +294.8%); As `T_boil` (2310 vs 887 K, +160.7%)
- **First-Principles Tuning Action:** Calibrate bulk cohesive energy E_coh (currently overestimated in 3d/4d/5d metals) and add anharmonic Lindemann/coexistence entropy terms.

### 2. Elemental Bulk DFT Density (`periodicTableEngineWebGpu.js` -> `foundation-polytope-atlas.json`)
- **Deviations:** 39 · **Median |Err|:** 45% · **Median Bias:** +27.7%
- **Top Examples:** Eu `density` (9650 vs 5240 kg/m^3, +84.1%); Th `density` (20300 vs 11700 kg/m^3, +73.2%); Ho `density` (14900 vs 8800 kg/m^3, +69.7%)
- **First-Principles Tuning Action:** Add London dispersion (vdW-D3) for noble gases/molecular halogens and spin-polarized d/f exchange for transition/actinide metals.

### 3. Solid Bulk Modulus & Debye Temperature
- **Deviations:** 6 · **Median |Err|:** 63.9% · **Median Bias:** -37.8%
- **Top Examples:** Al `B0` (162 vs 76 GPa, +112.8%); Si `B0` (29.5 vs 98 GPa, -69.9%); W `B0` (105 vs 310 GPa, -66.3%)
- **First-Principles Tuning Action:** Tighten Murnaghan/Birch-Murnaghan curvature from spin-polarized DFT cohesion so B_0 & theta_D match Metals/Covalent solids.

### 4. Nuclear Binding & Shell Closure (`nuclearStructureGpu.js`)
- **Deviations:** 9 · **Median |Err|:** 5% · **Median Bias:** -3.9%
- **Top Examples:** Li `atomicMass` (6.01 vs 6.97 u, -13.7%); B `atomicMass` (10 vs 10.8 u, -7.4%); S `atomicMass` (34 vs 32.1 u, +5.9%)
- **First-Principles Tuning Action:** Refine surface-symmetry & Strutinsky pairing terms for light (A<=16) and doubly-magic nuclides.

### 5. Hydrogen-Bonded & Molecular Crystal Packing (`H2O`, `NH3`, `CH4`)
- **Deviations:** 5 · **Median |Err|:** 37.8% · **Median Bias:** -37.8%
- **Top Examples:** CO2 `T_melt` (96.2 vs 217 K, -55.6%); H4C `T_melt` (52.7 vs 90.7 K, -41.9%); O3Fe2 `C_p` (404 vs 650 J/(kg*K), -37.8%)
- **First-Principles Tuning Action:** Replace close-packed molecular-fcc (CN=12) fallback with directional H-bond tetrahedral coordination (CN=4 for ice Ih) and Kirkwood g_K dipolar correlation for polar liquid dielectric epsilon_r.

### 6. Molecular Optical Gap & Refractive Index (RHF minimal basis)
- **Deviations:** 3 · **Median |Err|:** 15.6% · **Median Bias:** +15.6%
- **Top Examples:** Au `relativisticGoldShift` (false vs true class, +100%); Ag `neutralSilverReflectance` (false vs true class, +100%); O3Fe2 `n(550nm)` (3.4 vs 2.94 1, +15.6%)
- **First-Principles Tuning Action:** Include diffuse polarization basis functions / GW-scissors self-energy correction to remove ~2x STO-3G RHF HOMO-LUMO gap overshoot and improve n(550 nm).

### 7. Continuum Mie-Gruneisen Shock Hugoniots & Maxwell Skin Depth (`gruneisenEos.js`, `canonicalMaterialLookup.js`)
- **Deviations:** 1 · **Median |Err|:** 43% · **Median Bias:** -43%
- **Top Examples:** Al(25kHz) `skinDepth` (0.296 vs 0.519 mm, -43%)
- **First-Principles Tuning Action:** Calibrate Bloch-Gruneisen metallic electrical conductivity sigma(T) in Gate 1 solid DFT and Dugdale-MacDonald Hugoniot slope s against LASL Marsh (1980) & Jackson EM skin depths.


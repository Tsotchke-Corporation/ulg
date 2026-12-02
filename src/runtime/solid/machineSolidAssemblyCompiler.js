// Canonical Entrypoint for ULG Unified Multi-Material 3D Volumetric Machine Solids
// (`src/runtime/solid/machineSolidAssemblyCompiler.js`).
//
// The former thin-shell `P*(R/t)` spring proxy is 100% RETIRED.
// All 6 mechanical & nuclear facilities execute directly on ULG's true 3D volumetric
// multi-material tetrahedral (`T4`) Galerkin continuum + dynamic 3x3 Block-Jacobi PCG +
// LIVE Stage 1 Universal A3 Representative Sampler + Exact 2^-149 Mass Ledger +
// SOL-0..SOL-6 + 3D debris-wall-debris contact engine (`machineVolumetricContinuumGpu.js`).

export {
  ULG_MACHINE_SOLID_ASSEMBLY_SCHEMA,
  SOLID_WALL_GRID_NX,
  SOLID_WALL_GRID_NY,
  SOLID_WALL_GRID_NZ,
  SOLID_WALL_GRID_VOXELS,
  createSolidWallGridSampleWgsl,
  SOLID_REGIMES,
  MACHINE_SOLID_ASSEMBLY_LAW_ADAPTER,
  compileMachineSolidAssembly,
  bindSurfaceMeshToSolidCells,
  createMachineSolidAssemblySessionWebGpu,
  registerMachineSolidAssemblyModule,
  registerMachineSolidAssemblyClosure,
  registerMachineSolidAssemblyOnRegistry
} from './machineVolumetricContinuumGpu.js';

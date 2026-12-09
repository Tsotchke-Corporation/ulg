# ULG Workshop Canonical Architecture

The ULG Material Workshop in [`workshop.html`](../workshop.html) runs through [`src/runtime/unified/workshopMultiphysicsGpu.js`](../src/runtime/unified/workshopMultiphysicsGpu.js) on ULG's canonical unified WebGPU operators and Gate 1-2 physical closures.

## Spatial Authority & Executing Law Graph

- [`src/runtime/unified/workshopMultiphysicsGpu.js`](../src/runtime/unified/workshopMultiphysicsGpu.js) exports `createWorkshopMultiphysicsSessionWebGpu`, which constructs ONE canonical spatial state via `createSpatialWorldGpu` in [`src/runtime/unified/spatialWorldGpu.js`](../src/runtime/unified/spatialWorldGpu.js) and executes every physical operator in ONE DAG submit via `createUnifiedLawGraph` in [`src/runtime/unified/unifiedLawGraph.js`](../src/runtime/unified/unifiedLawGraph.js).
- [`src/runtime/unified/workshopAssemblyCompiler.js`](../src/runtime/unified/workshopAssemblyCompiler.js) exports `compileWorkshopAssembly`, `buildWorkshopPresets`, and `partitionPhysicalWeldGroups` so every assembly is strictly declarative Gate 1-2 material geometry with physical-contact weld partitioning and ambient initial igniters.
- [`src/runtime/unified/workshopMaterialPhysics.js`](../src/runtime/unified/workshopMaterialPhysics.js) exports `buildWorkshopMaterialGpuBank`, packing Gate 1-2 mechanical, thermodynamic, electromagnetic, optical, and nuclear properties into GPU storage buffers.

## Canonical GPU Operators

- **Solid-World Rasterizer:** [`src/runtime/unified/operators/solidWorldRasterizerGpu.js`](../src/runtime/unified/operators/solidWorldRasterizerGpu.js) exports `createSolidWorldRasterizerOperator`, projecting rigid-body geometry, temperature, conductivity, magnetization, and velocity onto the active 3D spatial grid.
- **Maxwell / MHD / Galvanic EM:** [`src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js`](../src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js) exports `createUnifiedMhdPlasmaEmOperator`, solving 3D galvanic potential, Biot-Savart magnetic induction, Galilean motional induction, Lorentz force/torque wrenches, Ohmic Joule heating, and Eshkol Bosch-Hale fusion reactivities.
- **Two-Group Neutronics:** [`src/runtime/unified/operators/multigroupNeutronicsGpu.js`](../src/runtime/unified/operators/multigroupNeutronicsGpu.js) exports `createMultigroupNeutronicsOperator`, solving coupled fast/thermal neutron flux, delayed neutron precursors, fission heating, and boron-carbide control-rod absorption directly from the material closure bank.
- **Compressible Multiphase FVM:** [`src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js`](../src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js) exports `createCompressibleMultiphaseFvmOperator`, solving 3D compressible fluid dynamics, IAPWS phase transitions, Arrhenius combustion, and bidirectional solid-fluid force and heat exchange.
- **Gate 2 Chemistry:** [`src/runtime/unified/operators/gate2ChemistryOperatorGpu.js`](../src/runtime/unified/operators/gate2ChemistryOperatorGpu.js) exports `createGate2ChemistryOperator`, querying `discoverReactionCandidates` from [`src/runtime/chemistry/reactionCandidates.js`](../src/runtime/chemistry/reactionCandidates.js) to drive reactant mass depletion, product gas evolution, and stoichiometric enthalpy release on GPU.
- **MLS-MPM Elastoplastic Continuum & Reversible Stefan Melting:** [`src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js`](../src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js) exports `createUnifiedMlsMpmContinuumOperator`, solving J2 plasticity, Pugh/Pettifor brittle fracture, reversible Stefan melting and refreezing, rigid-to-MPM liquid transfer, and 3D molten isosurface splatting.
- **Triangle-Mesh PPF Contact:** [`src/runtime/unified/workshopMeshPpfGpu.js`](../src/runtime/unified/workshopMeshPpfGpu.js) exports `compileWorkshopCollisionMeshes` and `buildWorkshopMeshPpfWgsl`, computing closed-manifold vertex-face, edge-edge, and floor PPF contact constraints with thermal contact conduction.

## Direct-Buffer Rendering & UI Shell

- [`src/demos/ulgWorkshopRenderer.js`](../src/demos/ulgWorkshopRenderer.js) exports `createWorkshopRendererWebGpu`, consuming the molten-isosurface and solid continuum WGSL renderers from [`src/runtime/unified/unifiedWorldRenderer.js`](../src/runtime/unified/unifiedWorldRenderer.js) (`createUnifiedWorldRenderer`) alongside Cook-Torrance GGX PBR rigid solids and depth-occluded 3D volumetric fields.
- [`src/demos/ulgWorkshopDemo.js`](../src/demos/ulgWorkshopDemo.js) exports `mountUlgWorkshopDemo` for the interactive build and simulate workspace in [`workshop.html`](../workshop.html).
- Native Vulkan proofs live in [`tests/workshopEmergentPhysics.native.test.mjs`](../tests/workshopEmergentPhysics.native.test.mjs) and [`tests/workshopContinuumAndChemistry.native.test.mjs`](../tests/workshopContinuumAndChemistry.native.test.mjs).

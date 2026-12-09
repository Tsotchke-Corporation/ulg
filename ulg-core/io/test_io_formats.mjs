import assert from 'node:assert/strict';

import {
  ALL_OPEN_FORMAT_FAMILIES,
  ULG_SCENE_DOCUMENT_SCHEMA,
  ULG_WORLD_V2_SCHEMA,
  UlgIoError,
  decodeGdsiiReal64,
  detectFormat,
  encodeGdsiiReal64,
  exportCIF,
  exportCanteraYaml,
  exportChemkin,
  exportEXTXYZ,
  exportFormat,
  exportGDSII,
  exportGLTF,
  exportHDF5,
  exportLEFDEF,
  exportMJCF,
  exportMmCIF,
  exportOpenVDB,
  exportPDB,
  exportPOSCAR,
  exportSDF,
  exportSMILES,
  exportSTEP,
  exportSTLAscii,
  exportSTLBinary,
  exportURDF,
  exportUSDA,
  exportVTKLegacy,
  exportVTKXml,
  extrudeFoundryLayersToVoxels,
  ingestToUlgWorldState,
  parseCIF,
  parseCanteraYaml,
  parseChemkin,
  parseFormat,
  parseGDSII,
  parseGLTF,
  parseHDF5,
  parseLEFDEF,
  parseMJCF,
  parseMmCIF,
  parseOASIS,
  parseOpenVDB,
  parsePDB,
  parsePOSCAR,
  parseSDF,
  parseSMILES,
  parseSTEP,
  parseSTL,
  parseURDF,
  parseUSDA,
  parseVTKLegacy,
  parseVTKXml,
  parseXYZ,
  sampleClosedMeshToParticles
} from './index.js';

let checks = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  checks += 1;
}

function makeUnitCubeMesh() {
  const vertices = [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]
  ];
  const faces = [
    [0, 2, 1], [0, 3, 2], // z=0
    [4, 5, 6], [4, 6, 7], // z=1
    [0, 1, 5], [0, 5, 4], // y=0
    [2, 3, 7], [2, 7, 6], // y=1
    [0, 4, 7], [0, 7, 3], // x=0
    [1, 2, 6], [1, 6, 5]  // x=1
  ];
  return { name: 'unit_cube', vertices, faces };
}

check(ALL_OPEN_FORMAT_FAMILIES.length === 11, '11 open-format families registered');

// ----------------------------------------------------------------------------
// 1. CIF (triclinic cell with SU parens + fractional->Cartesian + round-trip)
// ----------------------------------------------------------------------------
const cifSample = `
data_silicon_triclinic
_cell_length_a    5.4310(2)
_cell_length_b    5.4310(2)
_cell_length_c    5.4310(2)
_cell_angle_alpha 88.50(5)
_cell_angle_beta  91.20(5)
_cell_angle_gamma 89.70(5)
_symmetry_space_group_name_H-M 'P 1'
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
Si1 Si 0.0000 0.0000 0.0000
Si2 Si 0.2500 0.2500 0.2500
`;
check(detectFormat(cifSample, 'si.cif') === 'cif', 'detect CIF');
const cifDoc = parseCIF(cifSample);
check(cifDoc.schema === ULG_SCENE_DOCUMENT_SCHEMA && cifDoc.atoms.length === 2, 'CIF parsed 2 atoms');
check(Math.abs(cifDoc.lattice.a - 5.431) < 1e-6 && Math.abs(cifDoc.lattice.alpha - 88.5) < 1e-6, 'CIF triclinic params');
const cifRt = parseCIF(exportCIF(cifDoc));
for (let c = 0; c < 3; c += 1) {
  check(Math.abs(cifRt.atoms[1].pos[c] - cifDoc.atoms[1].pos[c]) < 1e-4, `CIF round-trip pos[${c}]`);
}
const cifWorld = ingestToUlgWorldState(cifDoc);
check(cifWorld.schema === ULG_WORLD_V2_SCHEMA && cifWorld.particleCount === 2 && cifWorld.conservation.totalMassKg > 0, 'CIF world ingest');
assert.throws(() => parseCIF('data_bad\n_cell_length_a -1\n'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 2. POSCAR / VASP (v5 Direct & Cartesian + velocities + round-trip)
// ----------------------------------------------------------------------------
const poscarSample = `FCC Copper
1.0
  3.615  0.000  0.000
  0.000  3.615  0.000
  0.000  0.000  3.615
Cu
4
Direct
  0.0 0.0 0.0
  0.5 0.5 0.0
  0.5 0.0 0.5
  0.0 0.5 0.5

  0.01  0.00  0.00
 -0.01  0.00  0.00
  0.00  0.01  0.00
  0.00 -0.01  0.00
`;
check(detectFormat(poscarSample, 'POSCAR') === 'poscar', 'detect POSCAR');
const poscarDoc = parsePOSCAR(poscarSample);
check(poscarDoc.atoms.length === 4 && poscarDoc.atoms[0].symbol === 'Cu' && poscarDoc.atoms[0].Z === 29, 'POSCAR Cu atoms');
check(Math.abs(poscarDoc.atoms[1].pos[0] - 1.8075) < 1e-6 && Math.abs(poscarDoc.atoms[0].vel[0] - 0.01) < 1e-9, 'POSCAR Direct->Cart & vel');
const poscarRt = parsePOSCAR(exportPOSCAR(poscarDoc, { direct: false }));
check(Math.abs(poscarRt.atoms[2].pos[2] - 1.8075) < 1e-6, 'POSCAR Cartesian round-trip');
assert.throws(() => parsePOSCAR('bad\n0.0\n1 0 0\n0 1 0\n0 0 1\nCu\n1\nDirect\n0 0 0\n'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 3. XYZ / EXTXYZ (Lattice + Properties species/pos/vel/force + round-trip)
// ----------------------------------------------------------------------------
const extxyzSample = `2
Lattice="10.0 0.0 0.0 0.0 10.0 0.0 0.0 0.0 10.0" Properties=species:S:1:pos:R:3:vel:R:3:force:R:3 pbc="T T T"
O 0.0 0.0 0.0 0.1 -0.2 0.3 1.5 -0.5 0.25
H 0.957 0.0 0.0 -0.1 0.2 -0.3 -1.5 0.5 -0.25
`;
check(detectFormat(extxyzSample, 'water.extxyz') === 'xyz', 'detect EXTXYZ');
const xyzDoc = parseXYZ(extxyzSample);
check(xyzDoc.format === 'extxyz' && xyzDoc.atoms.length === 2, 'EXTXYZ parsed');
check(Math.abs(xyzDoc.atoms[0].force[0] - 1.5) < 1e-9 && Math.abs(xyzDoc.atoms[1].vel[1] - 0.2) < 1e-9, 'EXTXYZ vel & force');
const xyzRt = parseXYZ(exportEXTXYZ(xyzDoc));
check(Math.abs(xyzRt.atoms[1].pos[0] - 0.957) < 1e-6 && Math.abs(xyzRt.atoms[0].force[2] - 0.25) < 1e-6, 'EXTXYZ round-trip');
assert.throws(() => parseXYZ('5\ncomment\nH 0 0 0\n'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 4. PDB & mmCIF
// ----------------------------------------------------------------------------
const pdbSample = [
  'CRYST1   12.000   12.000   12.000  90.00  90.00  90.00 P 1           1',
  'ATOM      1  O   HOH A   1       0.000   0.000   0.000  1.00  0.00           O',
  'ATOM      2  H1  HOH A   1       0.757   0.586   0.000  1.00  0.00           H',
  'ATOM      3  H2  HOH A   1      -0.757   0.586   0.000  1.00  0.00           H',
  'CONECT    1    2    3',
  'END'
].join('\n');
check(detectFormat(pdbSample, 'water.pdb') === 'pdb', 'detect PDB');
const pdbDoc = parsePDB(pdbSample);
check(pdbDoc.atoms.length === 3 && pdbDoc.bonds.length === 2 && pdbDoc.lattice.a === 12.0, 'PDB atoms/bonds/CRYST1');
const pdbRt = parsePDB(exportPDB(pdbDoc));
check(pdbRt.atoms.length === 3 && pdbRt.bonds.length === 2, 'PDB round-trip');
const mmcifText = exportMmCIF(pdbDoc);
check(detectFormat(mmcifText, 'water.mmcif') === 'mmcif', 'detect mmCIF');
const mmcifDoc = parseMmCIF(mmcifText);
check(mmcifDoc.atoms.length === 3 && Math.abs(mmcifDoc.atoms[1].pos[0] - 0.757) < 1e-4, 'mmCIF round-trip');
assert.throws(() => parsePDB('ATOM      1  O   HOH A   1       NaN   0.000   0.000'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 5. SMILES & SDF V2000
// ----------------------------------------------------------------------------
const smilesSample = 'CC(=O)Oc1ccccc1C(=O)O aspirin';
const smiDoc = parseSMILES(smilesSample);
check(smiDoc.atoms.length === 13 && smiDoc.bonds.length === 13, 'SMILES aspirin 13 heavy atoms & 13 bonds (1 ring)');
const ionDoc = parseSMILES('[Fe+2].[Cl-].[Cl-]');
check(ionDoc.atoms.length === 3 && ionDoc.atoms[0].charge === 2 && ionDoc.atoms[1].charge === -1, 'SMILES charged bracket ions');
const smiRt = parseSMILES(exportSMILES(smiDoc));
check(smiRt.atoms.length === 13 && smiRt.bonds.length === 13, 'SMILES round-trip graph isomorphism counts');
const sdfText = exportSDF(ionDoc);
check(detectFormat(sdfText, 'fecl2.sdf') === 'sdf', 'detect SDF V2000');
const sdfDoc = parseSDF(sdfText);
check(sdfDoc.atoms.length === 3 && sdfDoc.atoms[0].charge === 2 && sdfDoc.atoms[2].charge === -1, 'SDF V2000 M CHG round-trip');
assert.throws(() => parseSMILES('C1CC'), UlgIoError); // unclosed ring
assert.throws(() => parseSMILES('CC((O)'), UlgIoError); // unclosed branch
checks += 2;

// ----------------------------------------------------------------------------
// 6. Chemkin & Cantera YAML
// ----------------------------------------------------------------------------
const chemkinSample = `
ELEMENTS H O END
SPECIES H2 O2 OH H2O END
THERMO ALL
   300.000  1000.000  5000.000
H2                      H   2               G   200.00   3500.00  1000.00      1
 3.33727920E+00-4.94024731E-05 4.99456778E-07-1.79566394E-10 2.00255376E-14    2
-9.50158922E+02-3.20502331E+00 2.34433112E+00 7.98052075E-03-1.94781510E-05    3
 2.01572094E-08-7.37611761E-12-9.17935173E+02 6.83010238E-01                   4
END
REACTIONS CAL/MOLE
2H2 + O2 <=> 2H2O   1.5E13  0.0  28500.0
H2 + O2 => 2OH      2.5E12  0.5  39000.0
END
`;
check(detectFormat(chemkinSample, 'h2o2.cki') === 'chemkin', 'detect Chemkin');
const ckDoc = parseChemkin(chemkinSample);
check(ckDoc.species.length === 4 && ckDoc.species[0].thermoNasa7.lowCoeffs.length === 7, 'Chemkin NASA-7 parsed');
check(ckDoc.reactions.length === 2 && ckDoc.reactions[0].reversible === true && ckDoc.reactions[1].reversible === false, 'Chemkin reactions');
const ckRt = parseChemkin(exportChemkin(ckDoc));
check(ckRt.reactions.length === 2 && Math.abs(ckRt.reactions[0].arrhenius.Ea - 28500) < 1e-4, 'Chemkin round-trip');
const ctYaml = exportCanteraYaml(ckDoc);
check(detectFormat(ctYaml, 'h2o2.yaml') === 'cantera-yaml', 'detect Cantera YAML');
const ctDoc = parseCanteraYaml(ctYaml);
check(ctDoc.species.length === 4 && ctDoc.reactions.length === 2 && Math.abs(ctDoc.reactions[1].arrhenius.A - 2.5e12) < 1e6, 'Cantera YAML round-trip');
assert.throws(() => parseCanteraYaml('species:\n- name: !!python/object/apply:os.system ["id"]\n'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 7. GDSII (Binary Stream) / OASIS / LEF-DEF + 3D Foundry Layer-Stack Voxel Extrusion
// ----------------------------------------------------------------------------
// Verify IBM excess-64 GDSII Real64 codec accuracy
for (const val of [1e-9, 1e-3, 1.0, -3.1415926535]) {
  const enc = encodeGdsiiReal64(val);
  const dec = decodeGdsiiReal64(enc, 0);
  check(Math.abs(dec - val) / Math.abs(val) < 1e-12, `GDSII IBM Real64 codec for ${val}`);
}
const gdsSeedDoc = {
  schema: ULG_SCENE_DOCUMENT_SCHEMA,
  format: 'gdsii',
  atoms: [], particles: [], lattice: null, bonds: [], species: [], reactions: [], meshes: [], articulations: [], voxels: [], fields: [],
  metadata: {
    foundry: {
      libName: 'FINFET_CELL',
      dbuPerUser: 1e-3,
      metersPerDbu: 1e-9,
      polygons: [
        { cell: 'INV1', layer: 1, datatype: 0, points: [[0, 0], [100e-9, 0], [100e-9, 100e-9], [0, 100e-9], [0, 0]] },
        { cell: 'INV1', layer: 2, datatype: 0, points: [[20e-9, 20e-9], [80e-9, 20e-9], [80e-9, 80e-9], [20e-9, 80e-9], [20e-9, 20e-9]] }
      ]
    }
  }
};
const gdsBytes = exportGDSII(gdsSeedDoc);
check(detectFormat(gdsBytes, 'inv1.gds') === 'gdsii', 'detect binary GDSII');
const layerStack = [
  { layer: 1, zMin: 0.0, zMax: 40e-9, material: 'Si', materialId: 1, density: 2329 },
  { layer: 2, zMin: 40e-9, zMax: 80e-9, material: 'Cu', materialId: 2, density: 8960 }
];
const gdsDoc = parseGDSII(gdsBytes, { layerStack, voxelPitch: 20e-9 });
check(gdsDoc.metadata.foundry.polygons.length === 2, 'GDSII binary polygons parsed');
check(gdsDoc.voxels.length === 1 && gdsDoc.particles.length > 10, 'GDSII 3D layer-stack voxel extrusion generated particles');
const siCount = gdsDoc.particles.filter((p) => p.material === 'Si').length;
const cuCount = gdsDoc.particles.filter((p) => p.material === 'Cu').length;
check(siCount === 50 && cuCount === 18, `GDSII exact voxel count (Si=${siCount}, Cu=${cuCount})`);

// OASIS binary minimal stream check (1000 in LEB128 varint = [0xe8, 0x07])
const oasisPayload = new Uint8Array([
  ...new TextEncoder().encode('%SEMI-OASIS\r\n'),
  1, 3, ...new TextEncoder().encode('1.0'), 0, 0xe8, 0x07, 0, // START (unit=1000 dbu/um)
  14, 3, ...new TextEncoder().encode('TOP'), // CELL
  20, 0x0f, 1, 0, 100, 100, 0, 0, // RECTANGLE layer 1, 100x100 nm at (0,0)
  2 // END
]);
check(detectFormat(oasisPayload) === 'oasis', 'detect binary OASIS');
const oasisDoc = parseOASIS(oasisPayload);
check(oasisDoc.metadata.foundry.polygons.length === 1, 'OASIS polygon parsed');

// LEF/DEF round-trip + extrusion
const lefText = exportLEFDEF(gdsDoc);
check(detectFormat(lefText, 'inv1.lef') === 'lef-def', 'detect LEF/DEF');
const lefDoc = parseLEFDEF(lefText, { layerStack, voxelPitch: 20e-9 });
check(lefDoc.particles.length === gdsDoc.particles.length, 'LEF/DEF 3D extrusion matches GDSII');
assert.throws(() => parseGDSII(new Uint8Array([0, 2, 0, 0])), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 8. STEP / STL (Binary & ASCII) / glTF 2.0 (.gltf & .glb) + Volumetric Sampling
// ----------------------------------------------------------------------------
const cubeDoc = {
  schema: ULG_SCENE_DOCUMENT_SCHEMA, format: 'stl-binary',
  atoms: [], particles: [], lattice: null, bonds: [], species: [], reactions: [],
  meshes: [makeUnitCubeMesh()], articulations: [], voxels: [], fields: [], metadata: {}
};
const stlBin = exportSTLBinary(cubeDoc);
check(detectFormat(stlBin, 'cube.stl') === 'stl', 'detect Binary STL');
const stlBinDoc = parseSTL(stlBin, { sampleVolume: true, spacing: 0.25, density: 2700, material: 'Al' });
check(stlBinDoc.meshes[0].faces.length === 12 && stlBinDoc.meshes[0].vertices.length === 8, 'Binary STL cube mesh');
check(stlBinDoc.particles.length === 64, `Volumetric closed-mesh sampling of [0,1]^3 at 0.25 -> ${stlBinDoc.particles.length} (expected 64)`);
const stlAsc = exportSTLAscii(cubeDoc);
const stlAscDoc = parseSTL(stlAsc);
check(stlAscDoc.meshes[0].faces.length === 12, 'ASCII STL round-trip');

const gltfJson = exportGLTF(cubeDoc, { binary: false });
check(detectFormat(gltfJson, 'cube.gltf') === 'gltf', 'detect glTF 2.0 JSON');
const gltfDoc = parseGLTF(gltfJson);
check(gltfDoc.meshes[0].vertices.length === 8 && gltfDoc.meshes[0].faces.length === 12, 'glTF 2.0 JSON round-trip');
const glbBytes = exportGLTF(cubeDoc, { binary: true });
check(detectFormat(glbBytes, 'cube.glb') === 'gltf', 'detect binary GLB');
const glbDoc = parseGLTF(glbBytes);
check(glbDoc.meshes[0].faces.length === 12, 'GLB binary round-trip');

const stepText = exportSTEP(cubeDoc);
check(detectFormat(stepText, 'cube.step') === 'step', 'detect STEP ISO-10303-21');
const stepDoc = parseSTEP(stepText, { sampleVolume: true, spacing: 0.25 });
check(stepDoc.meshes[0].faces.length === 12 && stepDoc.particles.length === 64, 'STEP ADVANCED_FACE round-trip + volumetric sampling');
assert.throws(() => parseSTL(new Uint8Array(90)), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 9. URDF & MJCF (MuJoCo XML) + XXE fail-closed check
// ----------------------------------------------------------------------------
const urdfSample = `<?xml version="1.0"?>
<robot name="two_link_arm">
  <link name="base_link">
    <inertial><origin xyz="0 0 0" rpy="0 0 0"/><mass value="2.5"/><inertia ixx="0.02" ixy="0" ixz="0" iyy="0.02" iyz="0" izz="0.02"/></inertial>
    <collision><geometry><box size="0.2 0.2 0.1"/></geometry></collision>
  </link>
  <link name="arm_link">
    <inertial><origin xyz="0 0 0.4" rpy="0 0 0"/><mass value="1.2"/><inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.005"/></inertial>
  </link>
  <joint name="shoulder" type="revolute">
    <parent link="base_link"/><child link="arm_link"/>
    <origin xyz="0 0 0.05" rpy="0 0 0"/><axis xyz="0 1 0"/>
    <limit lower="-1.57" upper="1.57" effort="50" velocity="5"/>
  </joint>
  <transmission name="t1"><joint name="shoulder"/><actuator name="m_shoulder"/></transmission>
</robot>`;
check(detectFormat(urdfSample, 'arm.urdf') === 'urdf', 'detect URDF');
const urdfDoc = parseURDF(urdfSample);
check(urdfDoc.articulations[0].links.length === 2 && urdfDoc.articulations[0].joints.length === 1 && urdfDoc.articulations[0].actuators.length === 1, 'URDF links/joints/actuators');
const urdfRt = parseURDF(exportURDF(urdfDoc));
check(urdfRt.articulations[0].links[0].mass === 2.5, 'URDF round-trip');
const mjcfText = exportMJCF(urdfDoc);
check(detectFormat(mjcfText, 'arm.xml') === 'mjcf', 'detect MJCF');
const mjcfDoc = parseMJCF(mjcfText);
check(mjcfDoc.articulations[0].links.length === 2 && mjcfDoc.articulations[0].joints[0].type === 'revolute', 'MJCF round-trip');
assert.throws(() => parseURDF('<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><robot name="x"/>'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 10. OpenUSD (.usda ASCII)
// ----------------------------------------------------------------------------
const usdaSample = `#usda 1.0
(
    metersPerUnit = 1.0
    upAxis = "Y"
    defaultPrim = "World"
)
def Xform "World" {
    double3 xformOp:translate = (1.0, 2.0, 3.0)
    def Mesh "Tri" (prepend apiSchemas = ["PhysicsMassAPI"]) {
        point3f[] points = [(0, 0, 0), (1, 0, 0), (0, 1, 0)]
        int[] faceVertexCounts = [3]
        int[] faceVertexIndices = [0, 1, 2]
        float physics:mass = 4.2
    }
    def Sphere "Ball" (prepend apiSchemas = ["PhysicsMassAPI"]) {
        double radius = 0.25
        double3 xformOp:translate = (0.5, 0.0, 0.0)
        float physics:mass = 1.5
    }
}`;
check(detectFormat(usdaSample, 'scene.usda') === 'usda', 'detect USDA');
const usdaDoc = parseUSDA(usdaSample);
check(usdaDoc.meshes.length === 1 && Math.abs(usdaDoc.meshes[0].vertices[0][0] - 1.0) < 1e-9, 'USDA Xform translate applied to Mesh');
check(usdaDoc.particles.length === 2 && Math.abs(usdaDoc.particles[1].pos[0] - 1.5) < 1e-9 && usdaDoc.particles[0].mass === 4.2, 'USDA PhysicsMassAPI & Sphere');
const usdaRt = parseUSDA(exportUSDA(usdaDoc));
check(usdaRt.meshes.length === 1 && usdaRt.particles.length === 2, 'USDA round-trip');
assert.throws(() => parseUSDA('not a usda file'), UlgIoError);
checks += 1;

// ----------------------------------------------------------------------------
// 11. VTK (Legacy + XML .vtu/.vti), HDF5 v2 Binary (.h5), OpenVDB 5-4-3 (.vdb)
// ----------------------------------------------------------------------------
const fieldDoc = {
  schema: ULG_SCENE_DOCUMENT_SCHEMA, format: 'vtk-legacy',
  atoms: cifDoc.atoms,
  particles: [
    { pos: [0.1, 0.2, 0.3], vel: [1.0, 0.0, -0.5], mass: 0.5, material: 'Cu', temperatureK: 350 },
    { pos: [0.4, 0.5, 0.6], vel: [-0.5, 0.2, 0.1], mass: 0.75, material: 'Cu', temperatureK: 420 }
  ],
  lattice: cifDoc.lattice,
  bonds: [], species: [], reactions: [], meshes: [], articulations: [],
  voxels: gdsDoc.voxels,
  fields: [{ name: 'temperature', type: 'scalar', location: 'point', components: 1, data: [350, 420] }],
  metadata: { title: 'thermal_field' }
};

const vtkLegacyText = exportVTKLegacy(fieldDoc);
check(detectFormat(vtkLegacyText, 'out.vtk') === 'vtk-legacy', 'detect VTK Legacy');
const vtkLegacyRt = parseVTKLegacy(vtkLegacyText);
check(vtkLegacyRt.particles.length === 2 && vtkLegacyRt.fields[0].data[1] === 420, 'VTK Legacy round-trip');

const vtuText = exportVTKXml(fieldDoc, { type: 'UnstructuredGrid' });
check(detectFormat(vtuText, 'out.vtu') === 'vtu', 'detect VTK XML .vtu');
const vtuRt = parseVTKXml(vtuText);
check(vtuRt.particles.length === 2 && vtuRt.fields[0].data[0] === 350, 'VTK XML .vtu round-trip');

const vtiText = exportVTKXml(fieldDoc, { type: 'ImageData' });
check(detectFormat(vtiText, 'out.vti') === 'vti', 'detect VTK XML .vti');
const vtiRt = parseVTKXml(vtiText);
check(vtiRt.voxels.length === 1 && vtiRt.voxels[0].dims[0] === gdsDoc.voxels[0].dims[0], 'VTK XML .vti round-trip');

// HDF5 v2 Binary Container (authentic signature + superblock v2 + Jenkins lookup3 checksum)
const h5Bytes = exportHDF5(fieldDoc);
check(detectFormat(h5Bytes, 'world.h5') === 'hdf5', 'detect authentic HDF5 v2 binary');
check(h5Bytes[0] === 0x89 && h5Bytes[1] === 0x48 && h5Bytes[8] === 2, 'HDF5 v2 magic & superblock version byte');
const h5Rt = parseHDF5(h5Bytes);
check(h5Rt.particles.length === 2 && Math.abs(h5Rt.particles[1].temperatureK - 420) < 1e-9, 'HDF5 v2 particle round-trip');
check(h5Rt.atoms.length === 2 && h5Rt.atoms[0].Z === 14 && h5Rt.fields[0].data[0] === 350, 'HDF5 v2 atoms & fields round-trip');
// Corrupt 1 byte in HDF5 superblock -> MUST FAIL CLOSED with ULG_IO_CHECKSUM_ERROR!
const h5Corrupt = h5Bytes.slice();
h5Corrupt[12] ^= 0x01;
assert.throws(() => parseHDF5(h5Corrupt), (err) => err instanceof UlgIoError && err.code === 'ULG_IO_CHECKSUM_ERROR');
checks += 1;

// OpenVDB Sparse 5-4-3 Tree (.vdb)
const vdbBytes = exportOpenVDB(fieldDoc);
check(detectFormat(vdbBytes, 'stack.vdb') === 'openvdb', 'detect OpenVDB binary');
check(vdbBytes[0] === 0x20 && vdbBytes[1] === 0x42 && vdbBytes[2] === 0x44 && vdbBytes[3] === 0x56, 'OpenVDB " BDV" magic');
const vdbRt = parseOpenVDB(vdbBytes);
check(vdbRt.voxels.length === 1 && vdbRt.voxels[0].gridType === 'Tree_float_5_4_3', 'OpenVDB 5-4-3 tree topology');
check(vdbRt.voxels[0].sparseLeaves.length >= 1, 'OpenVDB sparse leaf bricks decoded');
const vdbNonZero = vdbRt.voxels[0].values.filter((v) => v > 0).length;
check(vdbNonZero === 68, `OpenVDB active voxel count preserved (${vdbNonZero} == 68)`);
assert.throws(() => parseOpenVDB(new Uint8Array(80)), UlgIoError);
checks += 1;

// Unified parseFormat / exportFormat dispatch sanity check
const parsedViaUnified = parseFormat(exportFormat(cifDoc, 'cif'), 'test.cif');
check(parsedViaUnified.atoms.length === 2, 'unified parseFormat/exportFormat dispatch');

// ----------------------------------------------------------------------------
// 12. Adversarial & Fail-Closed Hardening Negative Tests ([C10], [H14], [H15], [M3])
// ----------------------------------------------------------------------------
// (a) VTK Legacy negative cell count (cnt = -1) must fail closed
const vtkNegCnt = `# vtk DataFile Version 3.0\nbad\nASCII\nDATASET POLYDATA\nPOINTS 3 double\n0 0 0\n1 0 0\n0 1 0\nPOLYGONS 1 4\n-1 0 1 2\n`;
assert.throws(() => parseVTKLegacy(vtkNegCnt), UlgIoError);
checks += 1;

// (b) HDF5 v2 truncated directory entry (dsCount=1000 > dirBytes/20 must fail with ULG_IO_BOUNDS_ERROR)
{
  const truncH5 = h5Bytes.slice();
  const tdv = new DataView(truncH5.buffer, truncH5.byteOffset, truncH5.byteLength);
  const ohdrOff = Number(tdv.getBigUint64(36, true));
  tdv.setUint32(ohdrOff + 6, 1000, true);
  assert.throws(() => parseHDF5(truncH5), (err) => err instanceof UlgIoError && err.code === 'ULG_IO_BOUNDS_ERROR');
  checks += 1;
}

// (c) OpenVDB pitch=0 and multi-grid cumulative voxel DoS must fail closed
{
  // Build minimal VDB with pitch=0
  const vdbZeroPitch = vdbBytes.slice();
  const vdv = new DataView(vdbZeroPitch.buffer, vdbZeroPitch.byteOffset, vdbZeroPitch.byteLength);
  // Header: 8 magic + 12 ver/maj/min + 37 flag/uuid + 8 meta/grid = 65 bytes
  let off = 65;
  const nameLen = vdv.getUint32(off, true); off += 4 + nameLen;
  const typeLen = vdv.getUint32(off, true); off += 4 + typeLen;
  vdv.setFloat64(off, 0.0, true); // pitch = 0
  assert.throws(() => parseOpenVDB(vdbZeroPitch), UlgIoError);
  checks += 1;

  // Build 2-grid VDB where each grid is 10x10x10=1000 <= maxVoxels=1500, but 2*1000=2000 > 1500!
  const gridChunk = vdbBytes.slice(65);
  const twoGrid = new Uint8Array(65 + gridChunk.length * 2);
  twoGrid.set(vdbBytes.subarray(0, 65), 0);
  new DataView(twoGrid.buffer).setUint32(61, 2, true); // gridCount = 2
  twoGrid.set(gridChunk, 65);
  twoGrid.set(gridChunk, 65 + gridChunk.length);
  const singleVoxCount = vdbRt.voxels[0].values.length;
  assert.throws(() => parseOpenVDB(twoGrid, { maxVoxels: singleVoxCount + 1 }),
    (err) => err instanceof UlgIoError && err.code === 'ULG_IO_LIMIT_EXCEEDED');
  checks += 1;
}

// (d) glTF negative byteStride / negative byteOffset / malformed JSON must throw UlgIoError
{
  const badStrideGltf = JSON.stringify({
    asset: { version: '2.0' },
    buffers: [{ uri: 'data:application/octet-stream;base64,' + Buffer.alloc(36).toString('base64') }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36, byteStride: -4 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
  });
  assert.throws(() => parseGLTF(badStrideGltf), UlgIoError);
  const badOffGltf = JSON.stringify({
    asset: { version: '2.0' },
    buffers: [{ uri: 'data:application/octet-stream;base64,' + Buffer.alloc(36).toString('base64') }],
    bufferViews: [{ buffer: 0, byteOffset: -8, byteLength: 36 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
  });
  assert.throws(() => parseGLTF(badOffGltf), UlgIoError);
  assert.throws(() => parseGLTF('{bad json'), UlgIoError);
  checks += 3;
}

// (e) mmCIF empty loop_ must fail closed immediately (zero infinite loop!)
assert.throws(() => parseMmCIF('data_bad\nloop_\n1 2 3\n'), UlgIoError);
checks += 1;

// (f) XML quoted attribute containing '>' (`a="x>y"`) parses cleanly; unclosed tag fails closed
{
  const urdfWithGt = `<?xml version="1.0"?>
<robot name="bot>1">
  <link name="base>link">
    <inertial><mass value="2.0"/><origin xyz="0 0 0"/></inertial>
  </link>
</robot>`;
  const parsedUrdfGt = parseURDF(urdfWithGt);
  check(parsedUrdfGt.articulations[0].name === 'bot>1' && parsedUrdfGt.articulations[0].links[0].name === 'base>link',
    'XML tokenizer handles > inside quoted attribute values');
  assert.throws(() => parseURDF('<robot name="bad"><link name="x"'), UlgIoError);
  checks += 1;
}

// (g) YAML deep nesting DoS `[[[[...`, __proto__ key, and !!binary tag must fail closed
{
  const deepYaml = `species:\n- name: H2\n  composition: {H: 2}\n  thermo:\n    temperature-ranges: ${'['.repeat(80)}1${']'.repeat(80)}\n`;
  assert.throws(() => parseCanteraYaml(deepYaml), UlgIoError);
  const protoYaml = `species:\n- name: H2\n  composition: {__proto__: 1, H: 2}\n`;
  assert.throws(() => parseCanteraYaml(protoYaml), UlgIoError);
  const binTagYaml = `species:\n- name: !!binary SGVsbG8=\n  composition: {H: 2}\n`;
  assert.throws(() => parseCanteraYaml(binTagYaml), UlgIoError);
  const negStoichYaml = `species:\n- name: H2\n  composition: {H: -2}\n`;
  assert.throws(() => parseCanteraYaml(negStoichYaml), UlgIoError);
  checks += 4;
}

// (h) sampleClosedMeshToParticles spacing=0 and huge grid DoS must fail closed
{
  const unitCubeMesh = {
    name: 'cube',
    vertices: [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
    faces: [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]
  };
  assert.throws(() => sampleClosedMeshToParticles(unitCubeMesh, { spacing: 0 }), UlgIoError);
  assert.throws(() => sampleClosedMeshToParticles(unitCubeMesh, { spacing: -0.1 }), UlgIoError);
  assert.throws(() => sampleClosedMeshToParticles(unitCubeMesh, { spacing: 1e-4, maxVoxels: 1000 }),
    (err) => err instanceof UlgIoError && err.code === 'ULG_IO_LIMIT_EXCEEDED');
  checks += 3;
}

// (i) ingestToUlgWorldState rejects non-positive mass / scale / temperatureK
assert.throws(() => ingestToUlgWorldState(cifDoc, { atomLengthScaleMeters: 0 }), UlgIoError);
assert.throws(() => ingestToUlgWorldState(cifDoc, { defaultTemperatureK: -10 }), UlgIoError);
checks += 2;

console.log(`PASS: test_io_formats.mjs (${checks}/${checks} checks passed across all 11 open-format families + adversarial hardening)`);

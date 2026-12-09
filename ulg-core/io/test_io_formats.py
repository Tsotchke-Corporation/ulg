#!/usr/bin/env python3
"""Comprehensive live verification for ulg_io_formats.py across all 11 open-format
families + JS<->Python binary cross-round-trip verification."""

import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ulg_io_formats as uio

checks = 0


def check(cond: bool, msg: str) -> None:
    global checks
    if not cond:
        raise AssertionError(f"FAIL: {msg}")
    checks += 1


def expect_error(fn, expected_code=None) -> None:
    global checks
    try:
        fn()
    except uio.UlgIoError as exc:
        if expected_code is not None and exc.code != expected_code:
            raise AssertionError(f"Expected {expected_code}, got {exc.code}: {exc}") from exc
        checks += 1
        return
    raise AssertionError("Expected UlgIoError to be raised")


def make_unit_cube():
    return {
        "name": "unit_cube",
        "vertices": [
            [0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [1.0, 1.0, 0.0], [0.0, 1.0, 0.0],
            [0.0, 0.0, 1.0], [1.0, 0.0, 1.0], [1.0, 1.0, 1.0], [0.0, 1.0, 1.0],
        ],
        "faces": [
            [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7],
            [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6],
            [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5],
        ],
    }


# 1. CIF
cif_txt = """
data_si_triclinic
_cell_length_a 5.4310(2)
_cell_length_b 5.4310(2)
_cell_length_c 5.4310(2)
_cell_angle_alpha 88.5
_cell_angle_beta 91.2
_cell_angle_gamma 89.7
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
Si1 Si 0.0 0.0 0.0
Si2 Si 0.25 0.25 0.25
"""
check(uio.detect_format(cif_txt, "si.cif") == "cif", "detect CIF")
cif_doc = uio.parse_cif(cif_txt)
cif_rt = uio.parse_cif(uio.export_cif(cif_doc))
check(len(cif_rt.atoms) == 2 and abs(cif_rt.atoms[1]["pos"][0] - cif_doc.atoms[1]["pos"][0]) < 1e-4, "CIF round-trip")
w = uio.ingest_to_ulg_world_state(cif_doc)
check(w["schema"] == "ulg.world.v2" and w["particleCount"] == 2 and w["conservation"]["totalMassKg"] > 0, "CIF world ingest")
expect_error(lambda: uio.parse_cif("data_bad\n_cell_length_a -5\n"))

# 2. POSCAR
poscar_txt = """FCC Cu
1.0
3.615 0 0
0 3.615 0
0 0 3.615
Cu
2
Direct
0.0 0.0 0.0
0.5 0.5 0.0
"""
poscar_doc = uio.parse_poscar(poscar_txt)
check(len(poscar_doc.atoms) == 2 and abs(poscar_doc.atoms[1]["pos"][0] - 1.8075) < 1e-6, "POSCAR parse")
poscar_rt = uio.parse_poscar(uio.export_poscar(poscar_doc, direct=False))
check(abs(poscar_rt.atoms[1]["pos"][1] - 1.8075) < 1e-6, "POSCAR Cartesian round-trip")

# 3. EXTXYZ
extxyz_txt = (
    '2\n'
    'Lattice="10 0 0 0 10 0 0 0 10" Properties=species:S:1:pos:R:3:vel:R:3:force:R:3 pbc="T T T"\n'
    'O 0 0 0 0.1 -0.2 0.3 1.5 -0.5 0.25\n'
    'H 0.957 0 0 -0.1 0.2 -0.3 -1.5 0.5 -0.25\n'
)
xyz_doc = uio.parse_xyz(extxyz_txt)
xyz_rt = uio.parse_xyz(uio.export_extxyz(xyz_doc))
check(abs(xyz_rt.atoms[0]["force"][0] - 1.5) < 1e-6 and abs(xyz_rt.atoms[1]["pos"][0] - 0.957) < 1e-6, "EXTXYZ round-trip")

# 4. PDB & mmCIF
pdb_txt = "\n".join([
    "CRYST1   12.000   12.000   12.000  90.00  90.00  90.00 P 1           1",
    "ATOM      1  O   HOH A   1       0.000   0.000   0.000  1.00  0.00           O",
    "ATOM      2  H1  HOH A   1       0.757   0.586   0.000  1.00  0.00           H",
    "CONECT    1    2",
    "END",
])
pdb_doc = uio.parse_pdb(pdb_txt)
check(len(pdb_doc.atoms) == 2 and len(pdb_doc.bonds) == 1, "PDB parse")
mmcif_rt = uio.parse_mmcif(uio.export_mmcif(pdb_doc))
check(len(mmcif_rt.atoms) == 2 and abs(mmcif_rt.atoms[1]["pos"][0] - 0.757) < 1e-4, "mmCIF round-trip")

# 5. SMILES & SDF V2000
smi_doc = uio.parse_smiles("CC(=O)Oc1ccccc1C(=O)O aspirin")
check(len(smi_doc.atoms) == 13 and len(smi_doc.bonds) == 13, "SMILES aspirin")
smi_rt = uio.parse_smiles(uio.export_smiles(smi_doc))
check(len(smi_rt.atoms) == 13 and len(smi_rt.bonds) == 13, "SMILES round-trip")
ion_doc = uio.parse_smiles("[Fe+2].[Cl-].[Cl-]")
sdf_rt = uio.parse_sdf(uio.export_sdf(ion_doc))
check(len(sdf_rt.atoms) == 3 and sdf_rt.atoms[0]["charge"] == 2, "SDF V2000 round-trip")
expect_error(lambda: uio.parse_smiles("C1CC"))

# 6. Chemkin & Cantera YAML
ck_txt = """ELEMENTS H O END
SPECIES H2 O2 H2O END
THERMO ALL
   300.000  1000.000  5000.000
H2                      H   2               G   200.00   3500.00  1000.00      1
 3.33727920E+00-4.94024731E-05 4.99456778E-07-1.79566394E-10 2.00255376E-14    2
-9.50158922E+02-3.20502331E+00 2.34433112E+00 7.98052075E-03-1.94781510E-05    3
 2.01572094E-08-7.37611761E-12-9.17935173E+02 6.83010238E-01                   4
END
REACTIONS CAL/MOLE
2H2 + O2 <=> 2H2O   1.5E13  0.0  28500.0
END
"""
ck_doc = uio.parse_chemkin(ck_txt)
ck_rt = uio.parse_chemkin(uio.export_chemkin(ck_doc))
check(len(ck_rt.reactions) == 1 and abs(ck_rt.reactions[0]["arrhenius"]["Ea"] - 28500.0) < 1e-4, "Chemkin round-trip")
ct_rt = uio.parse_cantera_yaml(uio.export_cantera_yaml(ck_doc))
check(len(ct_rt.species) == 3 and len(ct_rt.reactions) == 1, "Cantera YAML round-trip")
expect_error(lambda: uio.parse_cantera_yaml('species:\n- name: !!python/object/apply:os.system ["id"]\n'), "ULG_IO_SECURITY_VIOLATION")

# 7. GDSII / OASIS / LEF-DEF + 3D Foundry Voxel Extrusion
gds_seed = uio.UlgSceneDocument(
    format="gdsii",
    metadata={
        "foundry": {
            "libName": "FINFET_CELL",
            "dbuPerUser": 1e-3,
            "metersPerDbu": 1e-9,
            "polygons": [
                {"cell": "INV1", "layer": 1, "datatype": 0, "points": [[0, 0], [100e-9, 0], [100e-9, 100e-9], [0, 100e-9], [0, 0]]},
                {"cell": "INV1", "layer": 2, "datatype": 0, "points": [[20e-9, 20e-9], [80e-9, 20e-9], [80e-9, 80e-9], [20e-9, 80e-9], [20e-9, 20e-9]]},
            ],
        }
    },
)
layer_stack = [
    {"layer": 1, "zMin": 0.0, "zMax": 40e-9, "material": "Si", "materialId": 1, "density": 2329.0},
    {"layer": 2, "zMin": 40e-9, "zMax": 80e-9, "material": "Cu", "materialId": 2, "density": 8960.0},
]
gds_bytes = uio.export_gdsii(gds_seed)
check(uio.detect_format(gds_bytes, "cell.gds") == "gdsii", "detect binary GDSII")
gds_doc = uio.parse_gdsii(gds_bytes, layer_stack=layer_stack, voxel_pitch=20e-9)
check(len(gds_doc.particles) == 68 and len(gds_doc.voxels) == 1, f"GDSII 3D extrusion ({len(gds_doc.particles)} == 68)")
lef_doc = uio.parse_lefdef(uio.export_lefdef(gds_doc), layer_stack=layer_stack, voxel_pitch=20e-9)
check(len(lef_doc.particles) == 68, "LEF/DEF round-trip + extrusion")
oasis_bytes = b"%SEMI-OASIS\r\n" + bytes([1, 3]) + b"1.0" + bytes([0, 0xE8, 0x07, 0, 14, 3]) + b"TOP" + bytes([20, 0x0F, 1, 0, 100, 100, 0, 0, 2])
check(len(uio.parse_oasis(oasis_bytes).metadata["foundry"]["polygons"]) == 1, "OASIS parse")

# 8. STEP / STL / glTF 2.0 + Volumetric Sampling
cube_doc = uio.UlgSceneDocument(format="stl-binary", meshes=[make_unit_cube()])
stl_b = uio.export_stl_binary(cube_doc)
stl_doc = uio.parse_stl(stl_b, sample_volume=True, spacing=0.25)
check(len(stl_doc.meshes[0]["faces"]) == 12 and len(stl_doc.particles) == 64, "Binary STL + volumetric sampling")
check(len(uio.parse_stl(uio.export_stl_ascii(cube_doc)).meshes[0]["faces"]) == 12, "ASCII STL round-trip")
check(len(uio.parse_gltf(uio.export_gltf(cube_doc, binary=False)).meshes[0]["faces"]) == 12, "glTF JSON round-trip")
check(len(uio.parse_gltf(uio.export_gltf(cube_doc, binary=True)).meshes[0]["faces"]) == 12, "GLB binary round-trip")
step_rt = uio.parse_step(uio.export_step(cube_doc))
check(len(step_rt.meshes[0]["faces"]) == 12, "STEP ISO-10303-21 round-trip")

# 9. URDF / MJCF + XXE fail-closed
urdf_txt = """<?xml version="1.0"?>
<robot name="arm">
  <link name="base"><inertial><origin xyz="0 0 0"/><mass value="2.5"/><inertia ixx="0.02" ixy="0" ixz="0" iyy="0.02" iyz="0" izz="0.02"/></inertial></link>
  <link name="tip"><inertial><origin xyz="0 0 0.5"/><mass value="1.0"/><inertia ixx="0.01" ixy="0" ixz="0" iyy="0.01" iyz="0" izz="0.01"/></inertial></link>
  <joint name="j1" type="revolute"><parent link="base"/><child link="tip"/><origin xyz="0 0 0.1"/><axis xyz="0 1 0"/></joint>
</robot>"""
urdf_doc = uio.parse_urdf(urdf_txt)
check(len(urdf_doc.articulations[0]["links"]) == 2 and len(urdf_doc.articulations[0]["joints"]) == 1, "URDF parse")
check(len(uio.parse_urdf(uio.export_urdf(urdf_doc)).articulations[0]["links"]) == 2, "URDF round-trip")
check(len(uio.parse_mjcf(uio.export_mjcf(urdf_doc)).articulations[0]["links"]) == 2, "MJCF round-trip")
expect_error(lambda: uio.parse_urdf('<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><robot name="a"/>'), "ULG_IO_SECURITY_VIOLATION")

# 10. OpenUSD (.usda)
usda_txt = """#usda 1.0
(metersPerUnit = 1.0 upAxis = "Y")
def Xform "World" {
    double3 xformOp:translate = (1.0, 2.0, 3.0)
    def Mesh "Tri" (prepend apiSchemas = ["PhysicsMassAPI"]) {
        point3f[] points = [(0, 0, 0), (1, 0, 0), (0, 1, 0)]
        int[] faceVertexCounts = [3]
        int[] faceVertexIndices = [0, 1, 2]
        float physics:mass = 4.2
    }
}"""
usda_doc = uio.parse_usda(usda_txt)
check(len(usda_doc.meshes) == 1 and abs(usda_doc.meshes[0]["vertices"][0][0] - 1.0) < 1e-9, "USDA parse")
check(len(uio.parse_usda(uio.export_usda(usda_doc)).meshes) == 1, "USDA round-trip")

# 11. VTK (Legacy + XML) / HDF5 v2 Binary / OpenVDB 5-4-3
field_doc = uio.UlgSceneDocument(
    format="vtk-legacy",
    atoms=cif_doc.atoms,
    particles=[
        {"pos": [0.1, 0.2, 0.3], "vel": [1.0, 0.0, -0.5], "mass": 0.5, "material": "Cu", "temperatureK": 350.0},
        {"pos": [0.4, 0.5, 0.6], "vel": [-0.5, 0.2, 0.1], "mass": 0.75, "material": "Cu", "temperatureK": 420.0},
    ],
    lattice=cif_doc.lattice,
    voxels=gds_doc.voxels,
    fields=[{"name": "temperature", "type": "scalar", "location": "point", "components": 1, "data": [350.0, 420.0]}],
)
check(uio.parse_vtk_legacy(uio.export_vtk_legacy(field_doc)).fields[0]["data"][1] == 420.0, "VTK Legacy round-trip")
check(uio.parse_vtk_xml(uio.export_vtk_xml(field_doc, "UnstructuredGrid")).fields[0]["data"][0] == 350.0, "VTK .vtu round-trip")
check(len(uio.parse_vtk_xml(uio.export_vtk_xml(field_doc, "ImageData")).voxels) == 1, "VTK .vti round-trip")

h5_bytes = uio.export_hdf5(field_doc)
check(uio.detect_format(h5_bytes, "world.h5") == "hdf5" and h5_bytes[:8] == uio.HDF5_MAGIC, "HDF5 v2 binary magic")
h5_rt = uio.parse_hdf5(h5_bytes)
check(len(h5_rt.particles) == 2 and abs(h5_rt.particles[1]["temperatureK"] - 420.0) < 1e-9, "HDF5 v2 round-trip")
bad_h5 = bytearray(h5_bytes)
bad_h5[12] ^= 0x01
expect_error(lambda: uio.parse_hdf5(bytes(bad_h5)), "ULG_IO_CHECKSUM_ERROR")

vdb_bytes = uio.export_openvdb(field_doc)
check(uio.detect_format(vdb_bytes, "grid.vdb") == "openvdb", "OpenVDB magic")
vdb_rt = uio.parse_openvdb(vdb_bytes)
check(sum(1 for v in vdb_rt.voxels[0]["values"] if v > 0) == 68, "OpenVDB 5-4-3 sparse round-trip")

# Cross-language JS -> Python binary compatibility check for HDF5 v2 & OpenVDB 5-4-3!
js_dir = Path(__file__).resolve().parent
js_probe = """
import { exportHDF5, exportOpenVDB, createUlgSceneDocument } from './index.js';
const doc = createUlgSceneDocument('hdf5', {
  particles: [{ pos: [1.25, -2.5, 3.75], vel: [0, 0, 0], mass: 2.0, material: 'Fe', temperatureK: 555.5 }],
  voxels: [{ name: 'cross', dims: [8, 8, 8], origin: [0, 0, 0], pitch: 0.1, values: Array.from({ length: 512 }, (_, i) => i === 9 ? 3.5 : 0) }]
});
process.stdout.write(Buffer.from(exportHDF5(doc)).toString('base64') + '\\n');
process.stdout.write(Buffer.from(exportOpenVDB(doc)).toString('base64') + '\\n');
"""
import base64
proc = subprocess.run(["node", "--input-type=module", "-e", js_probe], cwd=str(js_dir), capture_output=True, text=True, check=True)
h5_b64, vdb_b64 = proc.stdout.strip().splitlines()
cross_h5 = uio.parse_hdf5(base64.b64decode(h5_b64))
cross_vdb = uio.parse_openvdb(base64.b64decode(vdb_b64))
check(abs(cross_h5.particles[0]["temperatureK"] - 555.5) < 1e-9, "JS->Python HDF5 v2 binary interop (lookup3 verified!)")
check(abs(cross_vdb.voxels[0]["values"][9] - 3.5) < 1e-6, "JS->Python OpenVDB 5-4-3 binary interop")

# 12. Adversarial & Fail-Closed Hardening Negative Tests ([C10], [H14], [H15], [M3])
# (a) VTK Legacy negative cell count (cnt = -1)
vtk_neg = "# vtk DataFile Version 3.0\nbad\nASCII\nDATASET POLYDATA\nPOINTS 3 double\n0 0 0\n1 0 0\n0 1 0\nPOLYGONS 1 4\n-1 0 1 2\n"
expect_error(lambda: uio.parse_vtk_legacy(vtk_neg))

# (b) HDF5 v2 truncated directory entry (valid superblock & OHDR CRC, dir_bytes too short for ds_cnt=1)
import struct as _st
trunc_dir_body = bytearray(b"OHDR\x00\x00")
trunc_dir_body.extend(_st.pack("<II", 1, 6))  # ds_cnt=1, dir_bytes=6 (way too short!)
trunc_dir_body.extend(b"\x04\x00abcd")        # name_len=4 + "abcd", missing dtype/rank/shape/off/len
trunc_dir_crc = uio.hdf5_lookup3(bytes(trunc_dir_body), 0, len(trunc_dir_body))
trunc_h5 = bytearray(48 + len(trunc_dir_body) + 4)
trunc_h5[0:8] = uio.HDF5_MAGIC
trunc_h5[8] = 2
_st.pack_into("<QQ", trunc_h5, 28, len(trunc_h5), 48)
_st.pack_into("<I", trunc_h5, 44, uio.hdf5_lookup3(bytes(trunc_h5), 0, 44))
trunc_h5[48:48 + len(trunc_dir_body)] = trunc_dir_body
_st.pack_into("<I", trunc_h5, 48 + len(trunc_dir_body), trunc_dir_crc)
expect_error(lambda: uio.parse_hdf5(bytes(trunc_h5)), "ULG_IO_BOUNDS_ERROR")

# (c) OpenVDB pitch=0 and multi-grid cumulative voxel DoS
vdb_zero_pitch = bytearray(vdb_bytes)
voff = 65
nlen = _st.unpack_from("<I", vdb_zero_pitch, voff)[0]; voff += 4 + nlen
tlen = _st.unpack_from("<I", vdb_zero_pitch, voff)[0]; voff += 4 + tlen
_st.pack_into("<d", vdb_zero_pitch, voff, 0.0)
expect_error(lambda: uio.parse_openvdb(bytes(vdb_zero_pitch)))

grid_chunk = vdb_bytes[65:]
two_grid_vdb = bytearray(vdb_bytes[:65]) + grid_chunk + grid_chunk
_st.pack_into("<I", two_grid_vdb, 61, 2)
single_vox = len(vdb_rt.voxels[0]["values"])
expect_error(lambda: uio.parse_openvdb(bytes(two_grid_vdb), limits={"max_voxels": single_vox + 1}), "ULG_IO_LIMIT_EXCEEDED")

# (d) glTF negative byteStride / negative byteOffset / invalid JSON
import json as _json
b64_zero = base64.b64encode(b"\x00" * 36).decode("ascii")
bad_stride_gltf = _json.dumps({
    "asset": {"version": "2.0"},
    "buffers": [{"uri": f"data:application/octet-stream;base64,{b64_zero}"}],
    "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": 36, "byteStride": -4}],
    "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}],
    "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
})
expect_error(lambda: uio.parse_gltf(bad_stride_gltf))
bad_off_gltf = _json.dumps({
    "asset": {"version": "2.0"},
    "buffers": [{"uri": f"data:application/octet-stream;base64,{b64_zero}"}],
    "bufferViews": [{"buffer": 0, "byteOffset": -8, "byteLength": 36}],
    "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}],
    "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
})
expect_error(lambda: uio.parse_gltf(bad_off_gltf))
expect_error(lambda: uio.parse_gltf("{bad json"))

# (e) mmCIF empty loop_ fails closed (no infinite loop!)
expect_error(lambda: uio.parse_mmcif("data_bad\nloop_\n1 2 3\n"))

# (f) XML attribute containing '>' parses cleanly & Python exporters XML-escape special chars
urdf_gt = '<?xml version="1.0"?>\n<robot name="bot>1"><link name="base&amp;1"><inertial><mass value="2.0"/><origin xyz="0 0 0"/></inertial></link></robot>'
urdf_gt_doc = uio.parse_urdf(urdf_gt)
check(urdf_gt_doc.articulations[0]["name"] == "bot>1" and urdf_gt_doc.articulations[0]["links"][0]["name"] == "base&1", "XML handles > & &amp; in attributes")
urdf_reexport = uio.export_urdf(urdf_gt_doc)
check(uio.parse_urdf(urdf_reexport).articulations[0]["links"][0]["name"] == "base&1", "export_urdf XML-escapes names cleanly")
mjcf_reexport = uio.export_mjcf(urdf_gt_doc)
check(uio.parse_mjcf(mjcf_reexport).articulations[0]["links"][0]["name"] == "base&1", "export_mjcf XML-escapes names cleanly")

# (g) YAML deep nesting DoS `[[[[...`, __proto__, !!binary, negative stoich
deep_yaml = "species:\n- name: H2\n  composition: {H: 2}\n  thermo:\n    temperature-ranges: " + ("[" * 80) + "1" + ("]" * 80) + "\n"
expect_error(lambda: uio.parse_cantera_yaml(deep_yaml))
expect_error(lambda: uio.parse_cantera_yaml("species:\n- name: H2\n  composition: {__proto__: 1, H: 2}\n"))
expect_error(lambda: uio.parse_cantera_yaml("species:\n- name: !!binary SGVsbG8=\n  composition: {H: 2}\n"))
expect_error(lambda: uio.parse_cantera_yaml("species:\n- name: H2\n  composition: {H: -2}\n"))

# (h) sample_closed_mesh_to_particles spacing=0 and voxel budget DoS
cube_mesh = {
    "name": "cube",
    "vertices": [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
    "faces": [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]],
}
expect_error(lambda: uio.sample_closed_mesh_to_particles(cube_mesh, spacing=0.0))
expect_error(lambda: uio.sample_closed_mesh_to_particles(cube_mesh, spacing=1e-4, limits={"max_voxels": 1000}), "ULG_IO_LIMIT_EXCEEDED")

# (i) ingest_to_ulg_world_state rejects non-positive scale / temp
expect_error(lambda: uio.ingest_to_ulg_world_state(cif_doc, atom_length_scale_m=0.0))
expect_error(lambda: uio.ingest_to_ulg_world_state(cif_doc, default_temperature_k=-5.0))

# (j) Iterative export_smiles handles 2000-atom chain without hitting Python's 1000 recursion limit
chain_atoms = [{"id": f"C{k}", "symbol": "C", "Z": 6, "mass": 12.011, "pos": [float(k), 0.0, 0.0]} for k in range(2000)]
chain_bonds = [{"a": k, "b": k + 1, "order": 1} for k in range(1999)]
chain_doc = uio.UlgSceneDocument(format="smiles", atoms=chain_atoms, bonds=chain_bonds)
chain_smi = uio.export_smiles(chain_doc)
check(chain_smi == "C" * 2000, "iterative export_smiles handles 2000-atom chain without RecursionError")

print(f"PASS: test_io_formats.py ({checks}/{checks} checks passed across all 11 open-format families + JS<->Python binary interop + adversarial hardening)")

"""ULG 2.0 Standard Open-Format I/O Adapters (ADR-0001 - Strictly Data-Only).

Zero-external-dependency Python 3 module implementing bidirectional parse and
export across all 11 open-format families into the canonical UlgSceneDocument:
  1. CIF (Crystallographic Information File)
  2. POSCAR / VASP (v4/v5 Direct & Cartesian)
  3. XYZ / EXTXYZ (Extended XYZ with Lattice & Properties)
  4. PDB / mmCIF
  5. SMILES / SDF (Molfile V2000)
  6. Chemkin (.cki/.inp) / Cantera YAML
  7. GDSII (Binary Stream) / OASIS / LEF-DEF + 3D Foundry Layer-Stack Voxel Extrusion
  8. STEP (ISO-10303-21) / STL (Binary & ASCII) / glTF 2.0 (.gltf & .glb) + Volumetric Sampling
  9. URDF / MJCF (MuJoCo XML)
 10. OpenUSD (.usda ASCII)
 11. VTK (Legacy .vtk & XML .vtu/.vti) / HDF5 v2 Binary (.h5, optional h5py interop) / OpenVDB 5-4-3 (.vdb)

Strict fail-closed validation: byte caps, entity limits, finite float checks,
index bounds, header/magic/checksum checks, and zero eval/exec/unsafe deserialization.
"""

from __future__ import annotations

import base64
import json
import math
import re
import struct
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

ULG_SCENE_DOCUMENT_SCHEMA = "ulg.scene.document.v1"
ULG_WORLD_V2_SCHEMA = "ulg.world.v2"

DEFAULT_IO_LIMITS: Dict[str, int] = {
    "max_bytes": 32 * 1024 * 1024,
    "max_entities": 250000,
    "max_vertices": 250000,
    "max_faces": 500000,
    "max_voxels": 2000000,
    "max_nesting_depth": 64,
}

AMU_TO_KG = 1.66053906660e-27
ANGSTROM_TO_M = 1e-10


class UlgIoError(ValueError):
    """Fail-closed I/O validation or parsing error."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(f"[{code}] {message}")
        self.code = code


ELEMENTS_TABLE: List[Tuple[str, float]] = [
    ("H", 1.008), ("He", 4.0026), ("Li", 6.94), ("Be", 9.0122), ("B", 10.81),
    ("C", 12.011), ("N", 14.007), ("O", 15.999), ("F", 18.998), ("Ne", 20.180),
    ("Na", 22.990), ("Mg", 24.305), ("Al", 26.982), ("Si", 28.085), ("P", 30.974),
    ("S", 32.06), ("Cl", 35.45), ("Ar", 39.948), ("K", 39.098), ("Ca", 40.078),
    ("Sc", 44.956), ("Ti", 47.867), ("V", 50.942), ("Cr", 51.996), ("Mn", 54.938),
    ("Fe", 55.845), ("Co", 58.933), ("Ni", 58.693), ("Cu", 63.546), ("Zn", 65.38),
    ("Ga", 69.723), ("Ge", 72.630), ("As", 74.922), ("Se", 78.971), ("Br", 79.904),
    ("Kr", 83.798), ("Rb", 85.468), ("Sr", 87.62), ("Y", 88.906), ("Zr", 91.224),
    ("Nb", 92.906), ("Mo", 95.95), ("Tc", 98.0), ("Ru", 101.07), ("Rh", 102.91),
    ("Pd", 106.42), ("Ag", 107.87), ("Cd", 112.41), ("In", 114.82), ("Sn", 118.71),
    ("Sb", 121.76), ("Te", 127.60), ("I", 126.90), ("Xe", 131.29), ("Cs", 132.91),
    ("Ba", 137.33), ("La", 138.91), ("Ce", 140.12), ("Pr", 140.91), ("Nd", 144.24),
    ("Pm", 145.0), ("Sm", 150.36), ("Eu", 151.96), ("Gd", 157.25), ("Tb", 158.93),
    ("Dy", 162.50), ("Ho", 164.93), ("Er", 167.26), ("Tm", 168.93), ("Yb", 173.05),
    ("Lu", 174.97), ("Hf", 178.49), ("Ta", 180.95), ("W", 183.84), ("Re", 186.21),
    ("Os", 190.23), ("Ir", 192.22), ("Pt", 195.08), ("Au", 196.97), ("Hg", 200.59),
    ("Tl", 204.38), ("Pb", 207.2), ("Bi", 208.98), ("Po", 209.0), ("At", 210.0),
    ("Rn", 222.0), ("Fr", 223.0), ("Ra", 226.0), ("Ac", 227.0), ("Th", 232.04),
    ("Pa", 231.04), ("U", 238.03), ("Np", 237.0), ("Pu", 244.0), ("Am", 243.0),
    ("Cm", 247.0), ("Bk", 247.0), ("Cf", 251.0), ("Es", 252.0), ("Fm", 257.0),
    ("Md", 258.0), ("No", 259.0), ("Lr", 266.0), ("Rf", 267.0), ("Db", 268.0),
    ("Sg", 269.0), ("Bh", 270.0), ("Hs", 277.0), ("Mt", 278.0), ("Ds", 281.0),
    ("Rg", 282.0), ("Cn", 285.0), ("Nh", 286.0), ("Fl", 289.0), ("Mc", 290.0),
    ("Lv", 293.0), ("Ts", 294.0), ("Og", 294.0),
]
_ELEMENT_BY_LOWER: Dict[str, Dict[str, Any]] = {
    sym.lower(): {"symbol": sym, "Z": idx + 1, "mass": mass}
    for idx, (sym, mass) in enumerate(ELEMENTS_TABLE)
}


def lookup_element(raw_symbol: str) -> Dict[str, Any]:
    if not isinstance(raw_symbol, str):
        return {"symbol": "X", "Z": 0, "mass": 12.0}
    cleaned = re.sub(r"[^A-Za-z]", "", raw_symbol.strip())
    if not cleaned:
        return {"symbol": "X", "Z": 0, "mass": 12.0}
    if cleaned.lower() in _ELEMENT_BY_LOWER:
        return dict(_ELEMENT_BY_LOWER[cleaned.lower()])
    if len(cleaned) >= 2 and cleaned[:2].lower() in _ELEMENT_BY_LOWER:
        return dict(_ELEMENT_BY_LOWER[cleaned[:2].lower()])
    if cleaned[:1].lower() in _ELEMENT_BY_LOWER:
        return dict(_ELEMENT_BY_LOWER[cleaned[:1].lower()])
    return {"symbol": cleaned[:2], "Z": 0, "mass": 12.0}


def _resolve_limits(limits: Optional[Dict[str, int]] = None) -> Dict[str, int]:
    out = dict(DEFAULT_IO_LIMITS)
    if limits:
        for k in DEFAULT_IO_LIMITS:
            if k in limits and isinstance(limits[k], int) and limits[k] > 0:
                out[k] = limits[k]
    return out


def _ensure_text(data: Union[str, bytes, bytearray], lim: Dict[str, int], fmt: str) -> str:
    if isinstance(data, (bytes, bytearray, memoryview)):
        raw = bytes(data)
        if len(raw) > lim["max_bytes"]:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"{fmt}: byte size {len(raw)} exceeds limit")
        return raw.decode("utf-8", errors="replace")
    if not isinstance(data, str):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"{fmt}: expected str or bytes")
    if len(data.encode("utf-8")) > lim["max_bytes"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"{fmt}: text size exceeds max_bytes")
    return data


def _ensure_bytes(data: Union[bytes, bytearray, memoryview], lim: Dict[str, int], fmt: str) -> bytes:
    if not isinstance(data, (bytes, bytearray, memoryview)):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"{fmt}: expected bytes")
    raw = bytes(data)
    if len(raw) > lim["max_bytes"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"{fmt}: byte size {len(raw)} exceeds limit")
    return raw


def _parse_float(raw: Any, label: str = "value") -> float:
    if isinstance(raw, str):
        s = re.sub(r"\([^)]*\)$", "", raw.strip())
        s = re.sub(r"[dD]([+-]?\d+)", r"e\1", s)
        if not s:
            raise UlgIoError("ULG_IO_NON_FINITE", f"Empty float for {label}")
        try:
            v = float(s)
        except ValueError as exc:
            raise UlgIoError("ULG_IO_NON_FINITE", f"Invalid float for {label}: {raw!r}") from exc
    else:
        v = float(raw)
    if not math.isfinite(v):
        raise UlgIoError("ULG_IO_NON_FINITE", f"Non-finite float for {label}: {raw!r}")
    return v


def _parse_int(raw: Any, label: str = "int") -> int:
    s = raw.strip() if isinstance(raw, str) else str(raw)
    if not re.fullmatch(r"[+-]?\d+", s):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid integer for {label}: {raw!r}")
    return int(s)


def _assert_vec3(v: Sequence[float], label: str) -> List[float]:
    if not isinstance(v, (list, tuple)) or len(v) != 3:
        raise UlgIoError("ULG_IO_NON_FINITE", f"Invalid vec3 for {label}")
    out = [float(v[0]), float(v[1]), float(v[2])]
    if not all(math.isfinite(x) for x in out):
        raise UlgIoError("ULG_IO_NON_FINITE", f"Non-finite vec3 for {label}")
    return out


# ============================================================================
# Canonical UlgSceneDocument & Lattice Math
# ============================================================================


@dataclass
class UlgSceneDocument:
    format: str
    schema: str = ULG_SCENE_DOCUMENT_SCHEMA
    atoms: List[Dict[str, Any]] = field(default_factory=list)
    particles: List[Dict[str, Any]] = field(default_factory=list)
    lattice: Optional[Dict[str, Any]] = None
    bonds: List[Dict[str, Any]] = field(default_factory=list)
    species: List[Dict[str, Any]] = field(default_factory=list)
    reactions: List[Dict[str, Any]] = field(default_factory=list)
    meshes: List[Dict[str, Any]] = field(default_factory=list)
    articulations: List[Dict[str, Any]] = field(default_factory=list)
    voxels: List[Dict[str, Any]] = field(default_factory=list)
    fields: List[Dict[str, Any]] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)


def lattice_from_parameters(
    a: float,
    b: float,
    c: float,
    alpha_deg: float,
    beta_deg: float,
    gamma_deg: float,
    periodic: Tuple[bool, bool, bool] = (True, True, True),
) -> Dict[str, Any]:
    for name, val in (("a", a), ("b", b), ("c", c)):
        if not math.isfinite(val) or val <= 0.0:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Lattice {name} must be > 0")
    for name, val in (("alpha", alpha_deg), ("beta", beta_deg), ("gamma", gamma_deg)):
        if not math.isfinite(val) or not (0.0 < val < 180.0):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Lattice {name} must be in (0, 180)")
    al, be, ga = map(math.radians, (alpha_deg, beta_deg, gamma_deg))
    cos_a, cos_b, cos_g = math.cos(al), math.cos(be), math.cos(ga)
    sin_g = math.sin(ga)
    if abs(sin_g) < 1e-12:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Degenerate gamma angle")
    ax = a
    bx, by = b * cos_g, b * sin_g
    cx = c * cos_b
    cy = c * (cos_a - cos_b * cos_g) / sin_g
    cz_sq = c * c - cx * cx - cy * cy
    if cz_sq <= 1e-15:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Degenerate triclinic cell volume")
    cz = math.sqrt(cz_sq)
    return {
        "a": a, "b": b, "c": c,
        "alpha": alpha_deg, "beta": beta_deg, "gamma": gamma_deg,
        "vectors": [[ax, 0.0, 0.0], [bx, by, 0.0], [cx, cy, cz]],
        "volume": abs(ax * by * cz),
        "periodic": [bool(periodic[0]), bool(periodic[1]), bool(periodic[2])],
    }


def lattice_from_vectors(
    va: Sequence[float],
    vb: Sequence[float],
    vc: Sequence[float],
    periodic: Tuple[bool, bool, bool] = (True, True, True),
) -> Dict[str, Any]:
    A = _assert_vec3(va, "lattice.a")
    B = _assert_vec3(vb, "lattice.b")
    C = _assert_vec3(vc, "lattice.c")
    norm = lambda u: math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2])
    dot = lambda u, v: u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
    a, b, c = norm(A), norm(B), norm(C)
    det = (
        A[0] * (B[1] * C[2] - B[2] * C[1])
        - A[1] * (B[0] * C[2] - B[2] * C[0])
        + A[2] * (B[0] * C[1] - B[1] * C[0])
    )
    vol = abs(det)
    if not (a > 0 and b > 0 and c > 0 and vol > 1e-12):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Degenerate lattice volume {vol}")
    clamp = lambda x: max(-1.0, min(1.0, x))
    alpha = math.degrees(math.acos(clamp(dot(B, C) / (b * c))))
    beta = math.degrees(math.acos(clamp(dot(A, C) / (a * c))))
    gamma = math.degrees(math.acos(clamp(dot(A, B) / (a * b))))
    return {
        "a": a, "b": b, "c": c,
        "alpha": alpha, "beta": beta, "gamma": gamma,
        "vectors": [A, B, C],
        "volume": vol,
        "periodic": [bool(periodic[0]), bool(periodic[1]), bool(periodic[2])],
    }


def frac_to_cart(frac: Sequence[float], vectors: Sequence[Sequence[float]]) -> List[float]:
    fx, fy, fz = frac
    A, B, C = vectors
    return [
        fx * A[0] + fy * B[0] + fz * C[0],
        fx * A[1] + fy * B[1] + fz * C[1],
        fx * A[2] + fy * B[2] + fz * C[2],
    ]


def cart_to_frac(cart: Sequence[float], vectors: Sequence[Sequence[float]]) -> List[float]:
    A, B, C = vectors
    m00, m01, m02 = A[0], B[0], C[0]
    m10, m11, m12 = A[1], B[1], C[1]
    m20, m21, m22 = A[2], B[2], C[2]
    c00 = m11 * m22 - m12 * m21
    c01 = -(m10 * m22 - m12 * m20)
    c02 = m10 * m21 - m11 * m20
    det = m00 * c00 + m01 * c01 + m02 * c02
    if abs(det) < 1e-15:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Singular lattice matrix")
    c10 = -(m01 * m22 - m02 * m21)
    c11 = m00 * m22 - m02 * m20
    c12 = -(m00 * m21 - m01 * m20)
    c20 = m01 * m12 - m02 * m11
    c21 = -(m00 * m12 - m02 * m10)
    c22 = m00 * m11 - m01 * m10
    x, y, z = cart
    return [
        (c00 * x + c10 * y + c20 * z) / det,
        (c01 * x + c11 * y + c21 * z) / det,
        (c02 * x + c12 * y + c22 * z) / det,
    ]


def validate_scene_document(doc: UlgSceneDocument, limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    if not isinstance(doc, UlgSceneDocument) or doc.schema != ULG_SCENE_DOCUMENT_SCHEMA:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid UlgSceneDocument")
    if len(doc.atoms) > lim["max_entities"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "Atom count exceeds max_entities")
    for idx, a in enumerate(doc.atoms):
        _assert_vec3(a["pos"], f"atoms[{idx}].pos")
        if "vel" in a and a["vel"] is not None:
            _assert_vec3(a["vel"], f"atoms[{idx}].vel")
        if "force" in a and a["force"] is not None:
            _assert_vec3(a["force"], f"atoms[{idx}].force")
    if len(doc.particles) > lim["max_entities"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "Particle count exceeds max_entities")
    for idx, p in enumerate(doc.particles):
        _assert_vec3(p["pos"], f"particles[{idx}].pos")
        if not math.isfinite(p["mass"]) or p["mass"] < 0:
            raise UlgIoError("ULG_IO_NON_FINITE", f"Invalid mass on particles[{idx}]")
    for idx, b in enumerate(doc.bonds):
        if not (0 <= b["a"] < len(doc.atoms) and 0 <= b["b"] < len(doc.atoms)):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"Bond {idx} out of atom range")
    for mi, m in enumerate(doc.meshes):
        verts = m["vertices"]
        faces = m["faces"]
        if len(verts) > lim["max_vertices"] or len(faces) > lim["max_faces"]:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"Mesh {mi} exceeds limits")
        for vi, v in enumerate(verts):
            _assert_vec3(v, f"meshes[{mi}].vertices[{vi}]")
        for fi, f in enumerate(faces):
            if len(f) < 3 or any((not isinstance(k, int)) or k < 0 or k >= len(verts) for k in f):
                raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"Mesh {mi} face {fi} index out of range")
    return doc


# ============================================================================
# 1. CIF
# ============================================================================


def _tokenize_cif(text: str) -> List[str]:
    tokens: List[str] = []
    n = len(text)
    i = 0
    while i < n:
        ch = text[i]
        if ch == ";" and (i == 0 or text[i - 1] in "\n\r"):
            i += 1
            start = i
            while i < n and not (text[i] == ";" and text[i - 1] in "\n\r"):
                i += 1
            tokens.append(text[start:i].strip())
            i += 1
            continue
        if ch == "#":
            while i < n and text[i] != "\n":
                i += 1
            continue
        if ch in " \t\r\n":
            i += 1
            continue
        if ch in ("'", '"'):
            q = ch
            i += 1
            start = i
            while i < n:
                if text[i] == q and (i + 1 == n or text[i + 1].isspace()):
                    break
                i += 1
            tokens.append(text[start:i])
            i += 1
            continue
        start = i
        while i < n and not text[i].isspace():
            i += 1
        tokens.append(text[start:i])
    return tokens


def parse_cif(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    text = _ensure_text(data, lim, "CIF")
    tokens = _tokenize_cif(text)
    scalars: Dict[str, str] = {}
    loops: List[Tuple[List[str], List[Dict[str, str]]]] = []
    block = "default"
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        low = tok.lower()
        if low.startswith("data_"):
            block = tok[5:] or "default"
            i += 1
        elif low == "loop_":
            i += 1
            cols: List[str] = []
            while i < len(tokens) and tokens[i].startswith("_"):
                cols.append(tokens[i].lower())
                i += 1
            if not cols:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "CIF loop_ has no columns")
            rows: List[Dict[str, str]] = []
            while i < len(tokens):
                cur = tokens[i]
                cl = cur.lower()
                if cl == "loop_" or cl.startswith("data_") or cur.startswith("_"):
                    break
                if i + len(cols) > len(tokens):
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "CIF loop_ truncated")
                rows.append({cols[c]: tokens[i + c] for c in range(len(cols))})
                if len(rows) > lim["max_entities"]:
                    raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "CIF row count exceeds limit")
                i += len(cols)
            loops.append((cols, rows))
        elif tok.startswith("_"):
            if i + 1 >= len(tokens):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"CIF tag {tok} missing value")
            scalars[low] = tokens[i + 1]
            i += 2
        else:
            i += 1

    lattice = None
    if all(k in scalars for k in ("_cell_length_a", "_cell_length_b", "_cell_length_c")):
        lattice = lattice_from_parameters(
            _parse_float(scalars["_cell_length_a"], "a"),
            _parse_float(scalars["_cell_length_b"], "b"),
            _parse_float(scalars["_cell_length_c"], "c"),
            _parse_float(scalars.get("_cell_angle_alpha", "90"), "alpha"),
            _parse_float(scalars.get("_cell_angle_beta", "90"), "beta"),
            _parse_float(scalars.get("_cell_angle_gamma", "90"), "gamma"),
        )

    atoms: List[Dict[str, Any]] = []
    for cols, rows in loops:
        has_frac = all(c in cols for c in ("_atom_site_fract_x", "_atom_site_fract_y", "_atom_site_fract_z"))
        has_cart = all(c in cols for c in ("_atom_site_cartn_x", "_atom_site_cartn_y", "_atom_site_cartn_z"))
        if not has_frac and not has_cart:
            continue
        for row in rows:
            el = lookup_element(row.get("_atom_site_type_symbol") or row.get("_atom_site_label", "X"))
            frac_pos = None
            if has_frac:
                if lattice is None:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "CIF fractional coords require cell params")
                frac_pos = [
                    _parse_float(row["_atom_site_fract_x"], "fx"),
                    _parse_float(row["_atom_site_fract_y"], "fy"),
                    _parse_float(row["_atom_site_fract_z"], "fz"),
                ]
                pos = frac_to_cart(frac_pos, lattice["vectors"])
            else:
                pos = [
                    _parse_float(row["_atom_site_cartn_x"], "x"),
                    _parse_float(row["_atom_site_cartn_y"], "y"),
                    _parse_float(row["_atom_site_cartn_z"], "z"),
                ]
                if lattice is not None:
                    frac_pos = cart_to_frac(pos, lattice["vectors"])
            rec: Dict[str, Any] = {
                "id": row.get("_atom_site_label") or f"{el['symbol']}{len(atoms) + 1}",
                "symbol": el["symbol"],
                "Z": el["Z"],
                "mass": el["mass"],
                "pos": pos,
            }
            if frac_pos is not None:
                rec["fracPos"] = frac_pos
            atoms.append(rec)

    if not atoms:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "CIF contains no _atom_site_* coordinates")
    return validate_scene_document(
        UlgSceneDocument(
            format="cif",
            atoms=atoms,
            lattice=lattice,
            metadata={"dataBlock": block, "spaceGroup": scalars.get("_symmetry_space_group_name_h-m", "P 1")},
        ),
        lim,
    )


def export_cif(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    lines = [f"data_{doc.metadata.get('dataBlock', 'ulg_structure')}"]
    if doc.lattice:
        lat = doc.lattice
        lines += [
            f"_cell_length_a    {lat['a']:.6f}",
            f"_cell_length_b    {lat['b']:.6f}",
            f"_cell_length_c    {lat['c']:.6f}",
            f"_cell_angle_alpha {lat['alpha']:.6f}",
            f"_cell_angle_beta  {lat['beta']:.6f}",
            f"_cell_angle_gamma {lat['gamma']:.6f}",
        ]
    lines += [
        f"_symmetry_space_group_name_H-M '{doc.metadata.get('spaceGroup', 'P 1')}'",
        "loop_",
        "_atom_site_label",
        "_atom_site_type_symbol",
    ]
    if doc.lattice:
        lines += ["_atom_site_fract_x", "_atom_site_fract_y", "_atom_site_fract_z"]
    else:
        lines += ["_atom_site_Cartn_x", "_atom_site_Cartn_y", "_atom_site_Cartn_z"]
    for idx, a in enumerate(doc.atoms):
        label = str(a.get("id") or f"{a['symbol']}{idx + 1}")
        coords = (a.get("fracPos") or cart_to_frac(a["pos"], doc.lattice["vectors"])) if doc.lattice else a["pos"]
        lines.append(f"{label} {a['symbol']} {coords[0]:.6f} {coords[1]:.6f} {coords[2]:.6f}")
    return "\n".join(lines) + "\n"


# ============================================================================
# 2. POSCAR / VASP
# ============================================================================


def parse_poscar(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    lines = _ensure_text(data, lim, "POSCAR").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    if len(lines) < 8:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "POSCAR too short")
    comment = lines[0].strip()
    raw_scale = _parse_float(lines[1].split()[0], "POSCAR scale")
    if raw_scale == 0.0:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "POSCAR scale cannot be zero")
    raw_vecs = []
    for r in range(2, 5):
        parts = lines[r].split()
        if len(parts) < 3:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "POSCAR lattice line needs 3 floats")
        raw_vecs.append([_parse_float(parts[k], "lattice") for k in range(3)])
    lin_scale = raw_scale
    if raw_scale < 0.0:
        vol = lattice_from_vectors(raw_vecs[0], raw_vecs[1], raw_vecs[2])["volume"]
        lin_scale = (abs(raw_scale) / vol) ** (1.0 / 3.0)
    scaled = [[c * lin_scale for c in v] for v in raw_vecs]
    lattice = lattice_from_vectors(scaled[0], scaled[1], scaled[2])

    idx = 5
    toks5 = lines[idx].split()
    if toks5 and all(re.fullmatch(r"\d+", t) for t in toks5):
        counts = [_parse_int(t, "count") for t in toks5]
        sp_names = [f"X{k + 1}" for k in range(len(counts))]
        idx += 1
    else:
        sp_names = toks5
        idx += 1
        counts = [_parse_int(t, "count") for t in lines[idx].split()]
        idx += 1
    if len(sp_names) != len(counts) or not counts or any(c < 0 for c in counts):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "POSCAR species/count mismatch")
    total = sum(counts)
    if total == 0 or total > lim["max_entities"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"POSCAR atom count {total} invalid")

    selective = False
    if idx < len(lines) and lines[idx].strip().lower().startswith("s"):
        selective = True
        idx += 1
    mode = lines[idx].strip()
    is_direct = mode[:1].lower() == "d"
    is_cart = mode[:1].lower() in ("c", "k")
    if not (is_direct or is_cart):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unknown POSCAR mode {mode!r}")
    idx += 1

    atoms: List[Dict[str, Any]] = []
    for sp, cnt in zip(sp_names, counts):
        el = lookup_element(sp)
        for _ in range(cnt):
            if idx >= len(lines):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "POSCAR truncated in coordinates")
            parts = lines[idx].split()
            idx += 1
            if len(parts) < 3:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "POSCAR atom coordinate truncated")
            c0, c1, c2 = _parse_float(parts[0]), _parse_float(parts[1]), _parse_float(parts[2])
            if is_direct:
                frac = [c0, c1, c2]
                pos = frac_to_cart(frac, lattice["vectors"])
            else:
                pos = [c0 * lin_scale, c1 * lin_scale, c2 * lin_scale]
                frac = cart_to_frac(pos, lattice["vectors"])
            atoms.append({
                "id": f"{el['symbol']}{len(atoms) + 1}",
                "symbol": el["symbol"],
                "Z": el["Z"],
                "mass": el["mass"],
                "pos": pos,
                "fracPos": frac,
            })

    return validate_scene_document(
        UlgSceneDocument(
            format="poscar",
            atoms=atoms,
            lattice=lattice,
            metadata={"comment": comment, "coordinateMode": "Direct" if is_direct else "Cartesian", "selectiveDynamics": selective},
        ),
        lim,
    )


def export_poscar(doc: UlgSceneDocument, direct: bool = True) -> str:
    validate_scene_document(doc)
    if not doc.lattice:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "export_poscar requires lattice")
    groups: Dict[str, List[Dict[str, Any]]] = {}
    for a in doc.atoms:
        groups.setdefault(a["symbol"], []).append(a)
    lines = [doc.metadata.get("comment", "ULG POSCAR export"), "1.0000000000"]
    for v in doc.lattice["vectors"]:
        lines.append(f"  {v[0]:.10f}  {v[1]:.10f}  {v[2]:.10f}")
    lines.append("  " + "  ".join(groups.keys()))
    lines.append("  " + "  ".join(str(len(v)) for v in groups.values()))
    lines.append("Direct" if direct else "Cartesian")
    for lst in groups.values():
        for a in lst:
            c = (a.get("fracPos") or cart_to_frac(a["pos"], doc.lattice["vectors"])) if direct else a["pos"]
            lines.append(f"  {c[0]:.10f}  {c[1]:.10f}  {c[2]:.10f}")
    return "\n".join(lines) + "\n"


# ============================================================================
# 3. XYZ / EXTXYZ
# ============================================================================


def parse_xyz(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    lines = _ensure_text(data, lim, "XYZ").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    if len(lines) < 2:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "XYZ too short")
    n_atoms = _parse_int(lines[0], "XYZ count")
    if n_atoms < 0 or n_atoms > lim["max_entities"] or len(lines) < 2 + n_atoms:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"XYZ count {n_atoms} invalid or truncated")
    comment = lines[1]
    kv: Dict[str, str] = {}
    for m in re.finditer(r'([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|(\S+))', comment):
        kv[m.group(1)] = m.group(2) if m.group(2) is not None else (m.group(3) if m.group(3) is not None else m.group(4))

    pbc = (True, True, True)
    if "pbc" in kv:
        pt = kv["pbc"].split()
        if len(pt) == 3:
            pbc = tuple(t.lower() in ("t", "true", "1") for t in pt)  # type: ignore[assignment]
    lattice = None
    if "Lattice" in kv:
        nums = [_parse_float(x, "Lattice") for x in kv["Lattice"].split()]
        if len(nums) != 9:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "EXTXYZ Lattice requires 9 floats")
        lattice = lattice_from_vectors(nums[0:3], nums[3:6], nums[6:9], pbc)

    specs: List[Tuple[str, str, int]] = [("species", "S", 1), ("pos", "R", 3)]
    if "Properties" in kv:
        parts = kv["Properties"].split(":")
        if len(parts) % 3 != 0:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "Malformed EXTXYZ Properties")
        specs = [(parts[i], parts[i + 1], _parse_int(parts[i + 2], "prop count")) for i in range(0, len(parts), 3)]

    atoms: List[Dict[str, Any]] = []
    for a in range(n_atoms):
        toks = lines[2 + a].split()
        col = 0
        sym = "X"
        pos: Optional[List[float]] = None
        vel: Optional[List[float]] = None
        force: Optional[List[float]] = None
        for name, typ, cnt in specs:
            if col + cnt > len(toks):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"XYZ line {a + 3} truncated at {name}")
            sl = toks[col:col + cnt]
            col += cnt
            vals: List[Any] = [_parse_float(x, name) for x in sl] if typ == "R" else ([_parse_int(x, name) for x in sl] if typ == "I" else sl)
            low = name.lower()
            if low in ("species", "element"):
                sym = str(vals[0])
            elif low == "pos" and cnt == 3:
                pos = vals
            elif low in ("vel", "velo", "velocity") and cnt == 3:
                vel = vals
            elif low in ("force", "forces") and cnt == 3:
                force = vals
        if pos is None:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "XYZ atom missing pos")
        el = lookup_element(sym)
        rec: Dict[str, Any] = {"id": f"{el['symbol']}{a + 1}", "symbol": el["symbol"], "Z": el["Z"], "mass": el["mass"], "pos": pos}
        if vel is not None:
            rec["vel"] = vel
        if force is not None:
            rec["force"] = force
        atoms.append(rec)

    fmt = "extxyz" if ("Properties" in kv or "Lattice" in kv) else "xyz"
    return validate_scene_document(UlgSceneDocument(format=fmt, atoms=atoms, lattice=lattice, metadata={"comment": comment, "properties": kv}), lim)


def export_extxyz(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    has_vel = bool(doc.atoms) and all("vel" in a for a in doc.atoms)
    has_force = bool(doc.atoms) and all("force" in a for a in doc.atoms)
    hdr = []
    if doc.lattice:
        flat = " ".join(f"{c:.8f}" for v in doc.lattice["vectors"] for c in v)
        hdr.append(f'Lattice="{flat}"')
        hdr.append('pbc="' + " ".join("T" if b else "F" for b in doc.lattice.get("periodic", [True, True, True])) + '"')
    prop = "species:S:1:pos:R:3" + (":vel:R:3" if has_vel else "") + (":force:R:3" if has_force else "")
    hdr.append(f"Properties={prop}")
    lines = [str(len(doc.atoms)), " ".join(hdr)]
    for a in doc.atoms:
        cols = [a["symbol"]] + [f"{x:.8f}" for x in a["pos"]]
        if has_vel:
            cols += [f"{x:.8f}" for x in a["vel"]]
        if has_force:
            cols += [f"{x:.8f}" for x in a["force"]]
        lines.append(" ".join(cols))
    return "\n".join(lines) + "\n"


# ============================================================================
# 4. PDB / mmCIF
# ============================================================================


def parse_pdb(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    lines = _ensure_text(data, lim, "PDB").replace("\r\n", "\n").split("\n")
    lattice = None
    atoms: List[Dict[str, Any]] = []
    serial_map: Dict[int, int] = {}
    bonds: List[Dict[str, Any]] = []
    seen = set()

    for line in lines:
        rec = line[:6].strip()
        if rec == "CRYST1" and len(line) >= 54:
            lattice = lattice_from_parameters(
                _parse_float(line[6:15], "a"), _parse_float(line[15:24], "b"), _parse_float(line[24:33], "c"),
                _parse_float(line[33:40], "alpha"), _parse_float(line[40:47], "beta"), _parse_float(line[47:54], "gamma"),
            )
        elif rec in ("ATOM", "HETATM"):
            if len(line) < 54:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"PDB {rec} record truncated")
            serial = _parse_int(line[6:11].strip() or str(len(atoms) + 1), "serial")
            name = line[12:16].strip()
            res = line[17:20].strip()
            chain = line[21:22].strip() or "A"
            res_seq = _parse_int(line[22:26].strip() or "1", "resSeq")
            pos = [_parse_float(line[30:38], "x"), _parse_float(line[38:46], "y"), _parse_float(line[46:54], "z")]
            raw_el = (line[76:78].strip() if len(line) >= 78 else "") or re.sub(r"\d", "", name)
            el = lookup_element(raw_el)
            serial_map[serial] = len(atoms)
            atoms.append({
                "id": name or f"{el['symbol']}{serial}",
                "serial": serial,
                "symbol": el["symbol"],
                "Z": el["Z"],
                "mass": el["mass"],
                "pos": pos,
                "residue": res,
                "chain": chain,
                "resSeq": res_seq,
                "hetatm": rec == "HETATM",
            })
        elif rec == "CONECT":
            nums = [_parse_int(line[off:off + 5], "CONECT") for off in range(6, min(len(line), 31), 5) if line[off:off + 5].strip()]
            if len(nums) >= 2:
                if nums[0] not in serial_map:
                    raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"CONECT unknown serial {nums[0]}")
                a_idx = serial_map[nums[0]]
                for s2 in nums[1:]:
                    if s2 not in serial_map:
                        raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"CONECT unknown serial {s2}")
                    b_idx = serial_map[s2]
                    lo, hi = min(a_idx, b_idx), max(a_idx, b_idx)
                    if lo != hi and (lo, hi) not in seen:
                        seen.add((lo, hi))
                        bonds.append({"a": lo, "b": hi, "order": 1})

    if not atoms:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "PDB contains no atoms")
    return validate_scene_document(UlgSceneDocument(format="pdb", atoms=atoms, lattice=lattice, bonds=bonds), lim)


def export_pdb(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    lines: List[str] = []
    if doc.lattice:
        l = doc.lattice
        lines.append(f"CRYST1{l['a']:9.3f}{l['b']:9.3f}{l['c']:9.3f}{l['alpha']:7.2f}{l['beta']:7.2f}{l['gamma']:7.2f} P 1           1")
    for idx, a in enumerate(doc.atoms):
        rec = "HETATM" if a.get("hetatm") else "ATOM  "
        ser = a.get("serial", idx + 1)
        name = str(a.get("id", a["symbol"]))[:4].ljust(4)
        res = str(a.get("residue", "MOL"))[:3].rjust(3)
        chain = str(a.get("chain", "A"))[:1]
        rseq = a.get("resSeq", 1)
        x, y, z = a["pos"]
        lines.append(f"{rec}{ser:5d} {name} {res} {chain}{rseq:4d}    {x:8.3f}{y:8.3f}{z:8.3f}  1.00  0.00          {a['symbol'][:2]:>2s}")
    for b in doc.bonds:
        sa = doc.atoms[b["a"]].get("serial", b["a"] + 1)
        sb = doc.atoms[b["b"]].get("serial", b["b"] + 1)
        lines.append(f"CONECT{sa:5d}{sb:5d}")
    lines.append("END")
    return "\n".join(lines) + "\n"


def parse_mmcif(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    tokens = _tokenize_cif(_ensure_text(data, lim, "mmCIF"))
    scalars: Dict[str, str] = {}
    loops: List[Tuple[List[str], List[Dict[str, str]]]] = []
    block = "ulg_mmcif"
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        low = tok.lower()
        if low.startswith("data_"):
            block = tok[5:] or "ulg_mmcif"
            i += 1
        elif low == "loop_":
            i += 1
            cols: List[str] = []
            while i < len(tokens) and tokens[i].startswith("_"):
                cols.append(tokens[i].lower())
                i += 1
            if not cols:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "mmCIF loop_ has no column headers")
            rows: List[Dict[str, str]] = []
            while i < len(tokens):
                cur = tokens[i]
                if cur.lower() == "loop_" or cur.lower().startswith("data_") or cur.startswith("_"):
                    break
                if i + len(cols) > len(tokens):
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "mmCIF loop truncated")
                rows.append({cols[c]: tokens[i + c] for c in range(len(cols))})
                if len(rows) > lim["max_entities"]:
                    raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "mmCIF row count exceeds max_entities")
                i += len(cols)
            loops.append((cols, rows))
        elif tok.startswith("_"):
            if i + 1 >= len(tokens):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"mmCIF tag {tok} missing value")
            scalars[low] = tokens[i + 1]
            i += 2
        else:
            i += 1

    lattice = None
    if all(k in scalars for k in ("_cell.length_a", "_cell.length_b", "_cell.length_c")):
        lattice = lattice_from_parameters(
            _parse_float(scalars["_cell.length_a"]),
            _parse_float(scalars["_cell.length_b"]),
            _parse_float(scalars["_cell.length_c"]),
            _parse_float(scalars.get("_cell.angle_alpha", "90")),
            _parse_float(scalars.get("_cell.angle_beta", "90")),
            _parse_float(scalars.get("_cell.angle_gamma", "90")),
        )

    atoms: List[Dict[str, Any]] = []
    for cols, rows in loops:
        if not all(c in cols for c in ("_atom_site.cartn_x", "_atom_site.cartn_y", "_atom_site.cartn_z")):
            continue
        for row in rows:
            el = lookup_element(row.get("_atom_site.type_symbol") or row.get("_atom_site.label_atom_id", "X"))
            atoms.append({
                "id": row.get("_atom_site.label_atom_id") or f"{el['symbol']}{len(atoms) + 1}",
                "serial": _parse_int(row["_atom_site.id"]) if "_atom_site.id" in row else len(atoms) + 1,
                "symbol": el["symbol"],
                "Z": el["Z"],
                "mass": el["mass"],
                "pos": [_parse_float(row["_atom_site.cartn_x"]), _parse_float(row["_atom_site.cartn_y"]), _parse_float(row["_atom_site.cartn_z"])],
                "residue": row.get("_atom_site.label_comp_id", "MOL"),
                "chain": row.get("_atom_site.label_asym_id", "A"),
                "hetatm": row.get("_atom_site.group_pdb", "").upper() == "HETATM",
            })
    if not atoms:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "mmCIF contains no _atom_site.Cartn_*")
    return validate_scene_document(UlgSceneDocument(format="mmcif", atoms=atoms, lattice=lattice, metadata={"dataBlock": block}), lim)


def export_mmcif(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    lines = [f"data_{doc.metadata.get('dataBlock', 'ulg_mmcif')}"]
    if doc.lattice:
        l = doc.lattice
        lines += [
            f"_cell.length_a    {l['a']:.6f}",
            f"_cell.length_b    {l['b']:.6f}",
            f"_cell.length_c    {l['c']:.6f}",
            f"_cell.angle_alpha {l['alpha']:.6f}",
            f"_cell.angle_beta  {l['beta']:.6f}",
            f"_cell.angle_gamma {l['gamma']:.6f}",
        ]
    lines += [
        "loop_",
        "_atom_site.group_PDB", "_atom_site.id", "_atom_site.type_symbol",
        "_atom_site.label_atom_id", "_atom_site.label_comp_id", "_atom_site.label_asym_id",
        "_atom_site.label_seq_id", "_atom_site.Cartn_x", "_atom_site.Cartn_y", "_atom_site.Cartn_z",
    ]
    for idx, a in enumerate(doc.atoms):
        lines.append(
            f"{'HETATM' if a.get('hetatm') else 'ATOM'} {a.get('serial', idx + 1)} {a['symbol']} "
            f"{a.get('id', a['symbol'])} {a.get('residue', 'MOL')} {a.get('chain', 'A')} {a.get('resSeq', 1)} "
            f"{a['pos'][0]:.6f} {a['pos'][1]:.6f} {a['pos'][2]:.6f}"
        )
    return "\n".join(lines) + "\n"


# ============================================================================
# 5. SMILES / SDF (Molfile V2000)
# ============================================================================

_ORGANIC_TWO = {"Cl", "Br"}
_ORGANIC_ONE = set("BCNOPSFI")
_AROMATIC_ONE = set("bcnops")


def _parse_smiles_bracket(content: str) -> Dict[str, Any]:
    i = 0
    n = len(content)
    while i < n and content[i].isdigit():
        i += 1
    isotope = int(content[:i]) if i > 0 else None
    if i >= n or not (content[i].isalpha() or content[i] == "*"):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid SMILES bracket [{content}]")
    sym = content[i]
    i += 1
    aromatic = sym.islower() and sym != "*"
    if not aromatic and i < n and content[i].islower():
        sym += content[i]
        i += 1
    while i < n and content[i] == "@":
        i += 1
    h_count = 0
    if i < n and content[i] == "H":
        i += 1
        d0 = i
        while i < n and content[i].isdigit():
            i += 1
        h_count = int(content[d0:i]) if i > d0 else 1
    charge = 0
    if i < n and content[i] in "+-":
        sign = 1 if content[i] == "+" else -1
        i += 1
        d0 = i
        while i < n and content[i].isdigit():
            i += 1
        if i > d0:
            charge = sign * int(content[d0:i])
        else:
            mult = 1
            while i < n and content[i] == ("+" if sign > 0 else "-"):
                mult += 1
                i += 1
            charge = sign * mult
    if i < n and content[i] == ":":
        i += 1
        while i < n and content[i].isdigit():
            i += 1
    if i != n:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Trailing chars in SMILES bracket [{content}]")
    el = lookup_element(sym)
    return {"symbol": el["symbol"], "Z": el["Z"], "mass": el["mass"], "aromatic": aromatic, "charge": charge, "hCount": h_count, "isotope": isotope}


def _layout_mol_3d(atoms: List[Dict[str, Any]], bonds: List[Dict[str, Any]]) -> None:
    n = len(atoms)
    adj: List[List[int]] = [[] for _ in range(n)]
    for b in bonds:
        adj[b["a"]].append(b["b"])
        adj[b["b"]].append(b["a"])
    placed = [False] * n
    frag_x = 0.0
    for root in range(n):
        if placed[root]:
            continue
        placed[root] = True
        atoms[root]["pos"] = [frag_x, 0.0, 0.0]
        dirs: Dict[int, Tuple[float, float]] = {root: (1.0, 0.0)}
        queue = [root]
        comp = [root]
        while queue:
            u = queue.pop(0)
            nbrs = [v for v in adj[u] if not placed[v]]
            bx, by = dirs[u]
            base_ang = math.atan2(by, bx)
            for k, v in enumerate(nbrs):
                placed[v] = True
                spread = 0.0 if len(nbrs) == 1 else (k - (len(nbrs) - 1) / 2.0) * (2.0 * math.pi / 3.0)
                ang = base_ang + spread + (0.35 if u % 2 == 0 else -0.35)
                atoms[v]["pos"] = [
                    atoms[u]["pos"][0] + math.cos(ang) * 1.48,
                    atoms[u]["pos"][1] + math.sin(ang) * 1.48,
                    atoms[u]["pos"][2] + ((v % 3) - 1) * 0.25,
                ]
                dirs[v] = (math.cos(ang), math.sin(ang))
                queue.append(v)
                comp.append(v)
        frag_x = max(atoms[k]["pos"][0] for k in comp) + 3.5


def parse_smiles(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    raw = _ensure_text(data, lim, "SMILES").strip()
    if not raw:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Empty SMILES")
    parts = raw.splitlines()[0].strip().split(None, 1)
    smiles = parts[0]
    title = parts[1] if len(parts) > 1 else ""

    atoms: List[Dict[str, Any]] = []
    bonds: List[Dict[str, Any]] = []
    stack: List[int] = []
    open_rings: Dict[str, Tuple[int, Optional[float]]] = {}
    prev = -1
    pending: Optional[float] = None
    bond_map = {"-": 1.0, "=": 2.0, "#": 3.0, "$": 4.0, ":": 1.5, "/": 1.0, "\\": 1.0}

    i = 0
    while i < len(smiles):
        ch = smiles[i]
        if ch == "(":
            if prev < 0:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "SMILES branch before atom")
            if len(stack) >= lim["max_nesting_depth"]:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "SMILES nesting exceeded")
            stack.append(prev)
            i += 1
        elif ch == ")":
            if not stack:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Unmatched ')' in SMILES")
            prev = stack.pop()
            pending = None
            i += 1
        elif ch == ".":
            prev = -1
            pending = None
            i += 1
        elif ch in bond_map:
            pending = bond_map[ch]
            i += 1
        elif ch.isdigit() or ch == "%":
            if prev < 0:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Ring closure before atom")
            if ch == "%":
                if i + 2 >= len(smiles) or not smiles[i + 1:i + 3].isdigit():
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "Malformed %nn ring")
                rid = smiles[i + 1:i + 3]
                i += 3
            else:
                rid = ch
                i += 1
            if rid in open_rings:
                o_atom, o_bond = open_rings.pop(rid)
                if o_atom == prev:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "Self-loop ring")
                if o_bond is not None and pending is not None and o_bond != pending:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Conflicting bond orders on ring {rid}")
                both_arom = atoms[o_atom].get("aromatic") and atoms[prev].get("aromatic")
                order = pending if pending is not None else (o_bond if o_bond is not None else (1.5 if both_arom else 1.0))
                bonds.append({"a": o_atom, "b": prev, "order": order, "aromatic": order == 1.5})
            else:
                open_rings[rid] = (prev, pending)
            pending = None
        else:
            if ch == "[":
                end = smiles.find("]", i + 1)
                if end < 0:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "Unclosed '[' in SMILES")
                rec = _parse_smiles_bracket(smiles[i + 1:end])
                i = end + 1
            elif smiles[i:i + 2] in _ORGANIC_TWO:
                el = lookup_element(smiles[i:i + 2])
                rec = {"symbol": el["symbol"], "Z": el["Z"], "mass": el["mass"], "aromatic": False, "charge": 0}
                i += 2
            elif ch in _ORGANIC_ONE:
                el = lookup_element(ch)
                rec = {"symbol": el["symbol"], "Z": el["Z"], "mass": el["mass"], "aromatic": False, "charge": 0}
                i += 1
            elif ch in _AROMATIC_ONE:
                el = lookup_element(ch)
                rec = {"symbol": el["symbol"], "Z": el["Z"], "mass": el["mass"], "aromatic": True, "charge": 0}
                i += 1
            else:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unexpected SMILES char {ch!r}")
            idx = len(atoms)
            rec["id"] = f"{rec['symbol']}{idx + 1}"
            rec["pos"] = [0.0, 0.0, 0.0]
            atoms.append(rec)
            if prev >= 0:
                both_arom = atoms[prev].get("aromatic") and rec.get("aromatic")
                order = pending if pending is not None else (1.5 if both_arom else 1.0)
                bonds.append({"a": prev, "b": idx, "order": order, "aromatic": order == 1.5})
            prev = idx
            pending = None

    if stack or open_rings or not atoms:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Unclosed branch/ring or empty SMILES")
    _layout_mol_3d(atoms, bonds)
    return validate_scene_document(UlgSceneDocument(format="smiles", atoms=atoms, bonds=bonds, metadata={"smiles": smiles, "title": title}), lim)


def export_smiles(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    n = len(doc.atoms)
    if n == 0:
        return ""
    adj: List[List[Tuple[int, float, int]]] = [[] for _ in range(n)]
    for bi, b in enumerate(doc.bonds):
        adj[b["a"]].append((b["b"], b["order"], bi))
        adj[b["b"]].append((b["a"], b["order"], bi))
    visited = [False] * n
    used = [False] * len(doc.bonds)
    children: List[List[Tuple[int, float]]] = [[] for _ in range(n)]
    rtags: List[List[str]] = [[] for _ in range(n)]
    next_ring = [1]

    # First pass: iterative DFS (explicit stack, no call-stack recursion)
    roots: List[int] = []
    for start in range(n):
        if visited[start]:
            continue
        roots.append(start)
        visited[start] = True
        dfs_stack: List[Tuple[int, int]] = [(start, 0)]
        while dfs_stack:
            u, idx = dfs_stack[-1]
            edges = adj[u]
            if idx >= len(edges):
                dfs_stack.pop()
                continue
            dfs_stack[-1] = (u, idx + 1)
            v, order, bi = edges[idx]
            if used[bi]:
                continue
            used[bi] = True
            if not visited[v]:
                visited[v] = True
                children[u].append((v, order))
                dfs_stack.append((v, 0))
            else:
                rid = next_ring[0]
                next_ring[0] += 1
                tag = str(rid) if rid < 10 else f"%{rid}"
                sym = "=" if order == 2 else ("#" if order == 3 else "")
                rtags[u].append(sym + tag)
                rtags[v].append(tag)

    def fmt_atom(a: Dict[str, Any]) -> str:
        chg = a.get("charge", 0)
        if a.get("aromatic") and a["symbol"].lower() in _AROMATIC_ONE and chg == 0:
            return a["symbol"].lower()
        if (a["symbol"] in _ORGANIC_ONE or a["symbol"] in _ORGANIC_TWO) and chg == 0 and not a.get("isotope"):
            return a["symbol"]
        s = "[" + (str(a["isotope"]) if a.get("isotope") else "") + (a["symbol"].lower() if a.get("aromatic") else a["symbol"])
        if chg > 0:
            s += "+" if chg == 1 else f"+{chg}"
        elif chg < 0:
            s += "-" if chg == -1 else str(chg)
        return s + "]"

    # Second pass: iterative emission using explicit stack
    def emit_iterative(root: int) -> str:
        parts: List[str] = []
        stack: List[Tuple[str, Any]] = [("node", root)]
        while stack:
            kind, val = stack.pop()
            if kind == "str":
                parts.append(val)
                continue
            u = int(val)
            parts.append(fmt_atom(doc.atoms[u]) + "".join(rtags[u]))
            kids = children[u]
            for k in range(len(kids) - 1, -1, -1):
                v, order = kids[k]
                both_arom = doc.atoms[u].get("aromatic") and doc.atoms[v].get("aromatic")
                bsym = "=" if order == 2 else ("#" if order == 3 else (":" if order == 1.5 and not both_arom else ""))
                is_branch = k < len(kids) - 1
                if is_branch:
                    stack.append(("str", ")"))
                stack.append(("node", v))
                if bsym:
                    stack.append(("str", bsym))
                if is_branch:
                    stack.append(("str", "("))
        return "".join(parts)

    return ".".join(emit_iterative(r) for r in roots)


def parse_sdf(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    lines = _ensure_text(data, lim, "SDF").replace("\r\n", "\n").split("\n")
    if len(lines) < 5:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "SDF too short")
    title = lines[0].strip()
    counts = lines[3]
    if "V3000" in counts:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "SDF V3000 not supported")
    n_atoms = _parse_int(counts[0:3], "SDF atoms")
    n_bonds = _parse_int(counts[3:6], "SDF bonds")
    if n_atoms <= 0 or n_atoms > lim["max_entities"] or len(lines) < 4 + n_atoms + n_bonds:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "SDF counts invalid or truncated")
    chg_map = {0: 0, 1: 3, 2: 2, 3: 1, 4: 0, 5: -1, 6: -2, 7: -3}
    atoms: List[Dict[str, Any]] = []
    for i in range(n_atoms):
        line = lines[4 + i]
        if len(line) < 34:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "SDF atom line truncated")
        pos = [_parse_float(line[0:10], "x"), _parse_float(line[10:20], "y"), _parse_float(line[20:30], "z")]
        el = lookup_element(line[31:34].strip())
        c_code = _parse_int(line[36:39], "chg") if len(line) >= 39 and line[36:39].strip() else 0
        atoms.append({"id": f"{el['symbol']}{i + 1}", "symbol": el["symbol"], "Z": el["Z"], "mass": el["mass"], "pos": pos, "charge": chg_map.get(c_code, 0)})
    bonds: List[Dict[str, Any]] = []
    for i in range(n_bonds):
        line = lines[4 + n_atoms + i]
        a1 = _parse_int(line[0:3], "a1") - 1
        a2 = _parse_int(line[3:6], "a2") - 1
        ord_c = _parse_int(line[6:9], "order")
        if not (0 <= a1 < n_atoms and 0 <= a2 < n_atoms):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", "SDF bond out of range")
        bonds.append({"a": a1, "b": a2, "order": 1.5 if ord_c == 4 else float(ord_c), "aromatic": ord_c == 4})
    idx = 4 + n_atoms + n_bonds
    while idx < len(lines):
        line = lines[idx]
        if line.startswith("M  CHG"):
            parts = [_parse_int(t) for t in line[6:].split()]
            for k in range(parts[0]):
                ai, q = parts[1 + 2 * k] - 1, parts[2 + 2 * k]
                if 0 <= ai < len(atoms):
                    atoms[ai]["charge"] = q
        elif line.startswith("$$$$"):
            break
        idx += 1
    return validate_scene_document(UlgSceneDocument(format="sdf", atoms=atoms, bonds=bonds, metadata={"title": title}), lim)


def export_sdf(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    lines = [
        doc.metadata.get("title", "ULG_MOL"),
        "  ULG-IO  3D",
        "",
        f"{len(doc.atoms):3d}{len(doc.bonds):3d}  0  0  0  0  0  0  0  0999 V2000",
    ]
    charged = []
    for idx, a in enumerate(doc.atoms):
        x, y, z = a["pos"]
        lines.append(f"{x:10.4f}{y:10.4f}{z:10.4f} {a['symbol']:3s} 0  0  0  0  0  0  0  0  0  0  0  0")
        if a.get("charge"):
            charged.append((idx + 1, int(a["charge"])))
    for b in doc.bonds:
        ord_c = 4 if b["order"] == 1.5 else max(1, min(3, round(b["order"])))
        lines.append(f"{b['a'] + 1:3d}{b['b'] + 1:3d}{ord_c:3d}  0  0  0  0")
    if charged:
        body = "".join(f" {i:3d} {q:3d}" for i, q in charged[:8])
        lines.append(f"M  CHG{min(8, len(charged)):3d}{body}")
    lines += ["M  END", "$$$$"]
    return "\n".join(lines) + "\n"


# ============================================================================
# 6. Chemkin / Cantera YAML
# ============================================================================


def _parse_rxn_eq(eq_raw: str) -> Dict[str, Any]:
    cleaned = re.sub(r"\(\+M\)|\+\s*M\b", "", eq_raw, flags=re.I).strip()
    reversible = True
    if "<=>" in cleaned:
        lhs, rhs = cleaned.split("<=>", 1)
    elif "=>" in cleaned:
        reversible = False
        lhs, rhs = cleaned.split("=>", 1)
    elif "=" in cleaned:
        lhs, rhs = cleaned.split("=", 1)
    else:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid reaction equation {eq_raw!r}")

    def parse_side(side: str) -> List[Dict[str, Any]]:
        out = []
        for term in (t.strip() for t in side.split("+") if t.strip()):
            m = re.match(r"^([+-]?\d+(?:\.\d+)?)\s*(.+)$", term)
            if m:
                stoich = _parse_float(m.group(1), "stoich")
                if not (stoich > 0.0):
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Stoichiometry must be > 0, got {stoich}")
                out.append({"species": m.group(2).strip(), "stoich": stoich})
            else:
                out.append({"species": term, "stoich": 1.0})
        return out

    return {"equation": eq_raw.strip(), "reactants": parse_side(lhs), "products": parse_side(rhs), "reversible": reversible}


def parse_chemkin(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    raw_lines = _ensure_text(data, lim, "Chemkin").replace("\r\n", "\n").split("\n")
    elements: List[str] = []
    sp_names: List[str] = []
    thermo: Dict[str, Dict[str, Any]] = {}
    reactions: List[Dict[str, Any]] = []
    ea_unit = "CAL/MOLE"
    sec: Optional[str] = None
    i = 0
    while i < len(raw_lines):
        trimmed = raw_lines[i].split("!")[0].strip()
        if not trimmed:
            i += 1
            continue
        up = trimmed.upper()
        if re.match(r"^ELEM(ENTS)?\b", up):
            sec = "ELEMENTS"
            rest = re.sub(r"^ELEM(?:ENTS)?\b", "", trimmed, flags=re.I).strip()
            for t in rest.split():
                if t.upper() == "END":
                    sec = None
                    break
                elements.append(t)
            i += 1
        elif re.match(r"^SPEC(IES)?\b", up):
            sec = "SPECIES"
            rest = re.sub(r"^SPEC(?:IES)?\b", "", trimmed, flags=re.I).strip()
            for t in rest.split():
                if t.upper() == "END":
                    sec = None
                    break
                sp_names.append(t)
            i += 1
        elif re.match(r"^THERM(O)?\b", up):
            sec = "THERMO"
            i += 1
            if i < len(raw_lines):
                nxt = raw_lines[i].split("!")[0].split()
                if len(nxt) == 3:
                    try:
                        [_parse_float(x) for x in nxt]
                        i += 1
                    except UlgIoError:
                        pass
        elif re.match(r"^REAC(TIONS)?\b", up):
            sec = "REACTIONS"
            for u in ("CAL/MOLE", "KCAL/MOLE", "JOULES/MOLE", "KJOULES/MOLE", "KELVINS"):
                if u in up.split()[1:]:
                    ea_unit = u
            i += 1
        elif up == "END":
            sec = None
            i += 1
        elif sec == "ELEMENTS":
            for t in trimmed.split():
                if t.upper() == "END":
                    sec = None
                    break
                elements.append(t)
            i += 1
        elif sec == "SPECIES":
            for t in trimmed.split():
                if t.upper() == "END":
                    sec = None
                    break
                sp_names.append(t)
            i += 1
        elif sec == "THERMO":
            if i + 3 >= len(raw_lines):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Chemkin NASA-7 block truncated")
            l1, l2, l3, l4 = raw_lines[i:i + 4]
            name = l1[:18].strip().split()[0]
            comp = {}
            for off in range(24, 44, 5):
                el_s, cnt_s = l1[off:off + 2].strip(), l1[off + 2:off + 5].strip()
                if el_s and cnt_s and int(float(cnt_s)) > 0:
                    comp[el_s] = int(float(cnt_s))
            tt = l1[45:75].split()
            t_low, t_high = _parse_float(tt[0], "Tlow"), _parse_float(tt[1], "Thigh")
            t_mid = _parse_float(tt[2], "Tmid") if len(tt) >= 3 else 1000.0
            c2 = [_parse_float(l2[k * 15:(k + 1) * 15]) for k in range(5)]
            c3 = [_parse_float(l3[k * 15:(k + 1) * 15]) for k in range(5)]
            c4 = [_parse_float(l4[k * 15:(k + 1) * 15]) for k in range(4)]
            thermo[name] = {
                "composition": comp,
                "thermoNasa7": {"tLow": t_low, "tMid": t_mid, "tHigh": t_high, "highCoeffs": c2 + c3[:2], "lowCoeffs": c3[2:] + c4},
            }
            i += 4
        elif sec == "REACTIONS":
            if "=" in trimmed and not re.match(r"^(LOW|TROE|SRI|REV|PLOG|CHEB|DUP)", up):
                m = re.match(r"^(.*?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?)\s*$", trimmed)
                if not m:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Malformed Chemkin reaction {trimmed!r}")
                rxn = _parse_rxn_eq(m.group(1))
                rxn["arrhenius"] = {"A": _parse_float(m.group(2)), "b": _parse_float(m.group(3)), "Ea": _parse_float(m.group(4)), "eaUnit": ea_unit}
                reactions.append(rxn)
            i += 1
        else:
            i += 1

    all_sp = sp_names or list(thermo.keys())
    if not all_sp and not reactions:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Chemkin empty")
    species = []
    for name in all_sp:
        info = thermo.get(name, {"composition": {}, "thermoNasa7": None})
        mm = sum(lookup_element(el)["mass"] * cnt for el, cnt in info["composition"].items())
        species.append({"name": name, "composition": info["composition"], "thermoNasa7": info["thermoNasa7"], "molarMass": mm})
    return validate_scene_document(UlgSceneDocument(format="chemkin", species=species, reactions=reactions, metadata={"elements": elements, "eaUnit": ea_unit}), lim)


def export_chemkin(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    els = doc.metadata.get("elements") or sorted({e for sp in doc.species for e in sp.get("composition", {})})
    lines = [
        "ELEMENTS " + " ".join(els) + " END",
        "SPECIES " + " ".join(s["name"] for s in doc.species) + " END",
        "THERMO ALL",
        "   300.000  1000.000  5000.000",
    ]
    fmt15 = lambda v: f"{float(v):15.8E}"
    for sp in doc.species:
        t = sp.get("thermoNasa7")
        if not t:
            continue
        comp = "".join(f"{el[:2]:<2s}{int(cnt):3d}" for el, cnt in list(sp.get("composition", {}).items())[:4]).ljust(20)
        lines.append(f"{sp['name'][:18]:<18s}      {comp}G{t['tLow']:10.2f}{t['tHigh']:10.2f}{t['tMid']:8.2f}      1")
        hi, lo = t["highCoeffs"], t["lowCoeffs"]
        lines.append("".join(fmt15(x) for x in hi[:5]) + "    2")
        lines.append("".join(fmt15(x) for x in hi[5:7] + lo[:3]) + "    3")
        lines.append("".join(fmt15(x) for x in lo[3:7]) + "                   4")
    lines.append("END")
    lines.append(f"REACTIONS {doc.metadata.get('eaUnit', 'CAL/MOLE')}")
    for r in doc.reactions:
        a = r["arrhenius"]
        lines.append(f"{r['equation']:<32s} {a['A']:.6E}  {a['b']:.4f}  {a['Ea']:.4f}")
    lines.append("END")
    return "\n".join(lines) + "\n"


_FORBIDDEN_YAML_KEYS = frozenset({"__proto__", "constructor", "prototype"})


def _assert_no_unsafe_yaml_tags(s: str) -> None:
    q: Optional[str] = None
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if q:
            if c == "\\" and q == '"' and i + 1 < n:
                i += 2
                continue
            if c == q:
                q = None
            i += 1
            continue
        if c in ('"', "'"):
            q = c
            i += 1
            continue
        if c == "#":
            break
        if c == "!":
            prev = s[i - 1] if i > 0 else " "
            if prev in " \t:,[{ -":
                raise UlgIoError("ULG_IO_SECURITY_VIOLATION", f"Unsafe YAML tag is strictly forbidden: {s[i:i + 32]!r}")
        i += 1


def _split_balanced(s: str, sep: str = ",", max_depth: int = DEFAULT_IO_LIMITS["max_nesting_depth"]) -> List[str]:
    out, depth, q, start = [], 0, None, 0
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if q:
            if c == "\\" and q == '"' and i + 1 < n:
                i += 2
                continue
            if c == q:
                q = None
        elif c in ('"', "'"):
            q = c
        elif c in "[{(":
            depth += 1
            if depth > max_depth:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "YAML nesting depth exceeded")
        elif c in "]})":
            depth -= 1
            if depth < 0:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Unbalanced closing delimiter in YAML value")
        elif c == sep and depth == 0:
            out.append(s[start:i])
            start = i + 1
        i += 1
    if depth != 0 or q is not None:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Unclosed delimiter or quote in YAML value")
    out.append(s[start:])
    return out


def _parse_yaml_val(s: str, depth: int = 0, max_depth: int = DEFAULT_IO_LIMITS["max_nesting_depth"]) -> Any:
    if depth > max_depth:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "YAML nesting depth exceeded")
    s = s.strip()
    _assert_no_unsafe_yaml_tags(s)
    if s.startswith("!"):
        raise UlgIoError("ULG_IO_SECURITY_VIOLATION", f"Forbidden YAML tag in {s!r}")
    if s == "true":
        return True
    if s == "false":
        return False
    if s in ("null", "~"):
        return None
    if (s.startswith('"') and s.endswith('"')) or (s.startswith("'") and s.endswith("'")):
        return s[1:-1]
    if s.startswith("[") and s.endswith("]"):
        inner = s[1:-1].strip()
        return [_parse_yaml_val(p, depth + 1, max_depth) for p in _split_balanced(inner, ",", max_depth - depth)] if inner else []
    if s.startswith("{") and s.endswith("}"):
        inner = s[1:-1].strip()
        obj: Dict[str, Any] = {}
        if inner:
            for p in _split_balanced(inner, ",", max_depth - depth):
                if ":" not in p:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Malformed inline YAML map entry: {p!r}")
                k, v = p.split(":", 1)
                k_clean = k.strip().strip("'\"")
                if k_clean in _FORBIDDEN_YAML_KEYS:
                    raise UlgIoError("ULG_IO_SECURITY_VIOLATION", f"Forbidden YAML map key: {k_clean!r}")
                obj[k_clean] = _parse_yaml_val(v, depth + 1, max_depth)
        return obj
    if re.fullmatch(r"[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?", s):
        return _parse_float(s, "yaml number")
    return s


def parse_cantera_yaml(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    max_d = lim["max_nesting_depth"]
    text = _ensure_text(data, lim, "CanteraYAML")
    for raw_line in text.splitlines():
        _assert_no_unsafe_yaml_tags(raw_line)
    species: List[Dict[str, Any]] = []
    reactions: List[Dict[str, Any]] = []
    top = None
    cur: Optional[Dict[str, Any]] = None
    sub = None
    accum: Optional[str] = None

    def flush_data() -> None:
        nonlocal accum
        if accum is not None and cur is not None and "_thermo" in cur:
            cur["_thermo"]["data"].append(_parse_yaml_val(accum, 0, max_d))
            accum = None

    def flush() -> None:
        nonlocal cur, sub
        flush_data()
        if not cur:
            return
        if top == "species" and "name" in cur:
            th = None
            if "_thermo" in cur and "ranges" in cur["_thermo"] and len(cur["_thermo"]["data"]) >= 2:
                ranges = cur["_thermo"]["ranges"]
                d0, d1 = cur["_thermo"]["data"][0], cur["_thermo"]["data"][1]
                if not isinstance(ranges, list) or len(ranges) < 3 or not isinstance(d0, list) or not isinstance(d1, list):
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "Cantera YAML thermo block invalid")
                tl, tm, thg = ranges[0], ranges[1], ranges[2]
                th = {
                    "tLow": _parse_float(tl), "tMid": _parse_float(tm), "tHigh": _parse_float(thg),
                    "lowCoeffs": [_parse_float(x) for x in d0],
                    "highCoeffs": [_parse_float(x) for x in d1],
                }
            comp_raw = cur.get("composition", {})
            if not isinstance(comp_raw, dict):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Cantera YAML composition must be a map")
            comp: Dict[str, float] = {}
            mm = 0.0
            for e, c_raw in comp_raw.items():
                if e in _FORBIDDEN_YAML_KEYS:
                    raise UlgIoError("ULG_IO_SECURITY_VIOLATION", f"Forbidden composition key {e!r}")
                c_val = _parse_float(c_raw, f"composition.{e}")
                if not (c_val > 0.0):
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Species stoichiometry for {e!r} must be > 0, got {c_val}")
                comp[e] = c_val
                mm += lookup_element(e)["mass"] * c_val
            species.append({"name": cur["name"], "composition": comp, "thermoNasa7": th, "molarMass": mm})
            if len(species) + len(reactions) > lim["max_entities"]:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "Cantera YAML entity count exceeds max_entities")
        elif top == "reactions" and "equation" in cur and "rateConstant" in cur:
            rxn = _parse_rxn_eq(cur["equation"])
            rc = cur["rateConstant"]
            if not isinstance(rc, dict) or not all(k in rc for k in ("A", "b", "Ea")):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Cantera YAML rate-constant must map A, b, Ea")
            rxn["arrhenius"] = {"A": _parse_float(rc["A"]), "b": _parse_float(rc["b"]), "Ea": _parse_float(rc["Ea"]), "eaUnit": "CAL/MOLE"}
            reactions.append(rxn)
            if len(species) + len(reactions) > lim["max_entities"]:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "Cantera YAML entity count exceeds max_entities")
        cur = None
        sub = None

    for raw in text.splitlines():
        clean = re.sub(r"#.*$", "", raw)
        if not clean.strip():
            continue
        indent = len(clean) - len(clean.lstrip())
        t = clean.strip()
        if indent == 0 and t.endswith(":"):
            flush()
            top = t[:-1].strip()
        elif top in ("species", "reactions") and t.startswith("- "):
            if sub == "data" and indent >= 4:
                flush_data()
                rest = t[2:].strip()
                accum = rest
                if rest.startswith("[") and rest.endswith("]"):
                    flush_data()
                continue
            flush()
            cur = {}
            rest = t[2:].strip()
            if ":" in rest:
                k, v = rest.split(":", 1)
                cur[k.strip()] = _parse_yaml_val(v, 0, max_d)
        elif accum is not None:
            accum += " " + t
            if "]" in t:
                flush_data()
        elif cur is not None and ":" in t:
            k, v_raw = t.split(":", 1)
            k, v_raw = k.strip(), v_raw.strip()
            if k == "thermo":
                cur["_thermo"] = {"data": []}
                sub = "thermo"
            elif k == "data" and "_thermo" in cur:
                sub = "data"
                if v_raw:
                    cur["_thermo"]["data"] = _parse_yaml_val(v_raw, 0, max_d)
            elif k == "temperature-ranges" and "_thermo" in cur:
                cur["_thermo"]["ranges"] = _parse_yaml_val(v_raw, 0, max_d)
            elif k == "composition":
                cur["composition"] = _parse_yaml_val(v_raw, 0, max_d)
            elif k == "rate-constant":
                cur["rateConstant"] = _parse_yaml_val(v_raw, 0, max_d)
            elif k in ("name", "equation"):
                cur[k] = str(_parse_yaml_val(v_raw, 0, max_d))
    flush()
    if not species and not reactions:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Cantera YAML empty")
    return validate_scene_document(UlgSceneDocument(format="cantera-yaml", species=species, reactions=reactions), lim)


def export_cantera_yaml(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    lines = ["units: {length: cm, time: s, quantity: mol, activation-energy: cal/mol}", "species:"]
    for sp in doc.species:
        comp = ", ".join(f"{k}: {v}" for k, v in sp.get("composition", {}).items())
        lines.append(f"- name: {sp['name']}")
        lines.append(f"  composition: {{{comp}}}")
        t = sp.get("thermoNasa7")
        if t:
            lines += [
                "  thermo:", "    model: NASA7",
                f"    temperature-ranges: [{t['tLow']}, {t['tMid']}, {t['tHigh']}]",
                "    data:",
                "    - [" + ", ".join(f"{x:.8e}" for x in t["lowCoeffs"]) + "]",
                "    - [" + ", ".join(f"{x:.8e}" for x in t["highCoeffs"]) + "]",
            ]
    lines.append("reactions:")
    for r in doc.reactions:
        a = r["arrhenius"]
        lines.append(f'- equation: "{r["equation"]}"')
        lines.append(f"  rate-constant: {{A: {a['A']:.6e}, b: {a['b']}, Ea: {a['Ea']}}}")
    return "\n".join(lines) + "\n"


# ============================================================================
# 7. GDSII / OASIS / LEF-DEF + 3D Foundry Layer-Stack Voxel Extrusion
# ============================================================================


def decode_gdsii_real64(buf: bytes, off: int) -> float:
    b0 = buf[off]
    sign = -1.0 if (b0 & 0x80) else 1.0
    exp = (b0 & 0x7F) - 64
    mant = 0
    for i in range(1, 8):
        mant = (mant << 8) | buf[off + i]
    if mant == 0:
        return 0.0
    return sign * (mant / float(1 << 56)) * (16.0 ** exp)


def encode_gdsii_real64(val: float) -> bytes:
    if val == 0.0:
        return b"\x00" * 8
    if not math.isfinite(val):
        raise UlgIoError("ULG_IO_NON_FINITE", "Non-finite GDSII Real64")
    sign = 0x80 if val < 0 else 0x00
    av = abs(val)
    exp = 0
    while av >= 1.0:
        av /= 16.0
        exp += 1
    while av < 1.0 / 16.0:
        av *= 16.0
        exp -= 1
    out = bytearray(8)
    out[0] = sign | ((exp + 64) & 0x7F)
    frac = av
    for i in range(1, 8):
        frac *= 256.0
        b = int(math.floor(frac))
        out[i] = b & 0xFF
        frac -= b
    return bytes(out)


def parse_gdsii(
    data: bytes,
    layer_stack: Optional[List[Dict[str, Any]]] = None,
    voxel_pitch: Optional[float] = None,
    limits: Optional[Dict[str, int]] = None,
) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    raw = _ensure_bytes(data, lim, "GDSII")
    if len(raw) < 10:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII too short")
    off = 0
    saw_header = False
    saw_endlib = False
    lib_name = "ULG_LIB"
    cell = "TOP"
    dbu_per_user, meters_per_dbu = 1e-3, 1e-9
    cur: Optional[Dict[str, Any]] = None
    polygons: List[Dict[str, Any]] = []

    while off < len(raw):
        if off + 4 > len(raw):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII truncated header")
        rec_len = struct.unpack_from(">H", raw, off)[0]
        rec_type, data_type = raw[off + 2], raw[off + 3]
        if rec_len < 4 or off + rec_len > len(raw):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid GDSII record len {rec_len}")
        p = off + 4
        plen = rec_len - 4
        if rec_type == 0x00 and data_type == 0x02:
            saw_header = True
        elif rec_type == 0x02 and data_type == 0x06:
            lib_name = raw[p:p + plen].rstrip(b"\x00").decode("ascii", errors="replace")
        elif rec_type == 0x03 and data_type == 0x05:
            if plen != 16:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII UNITS must be 16 bytes")
            dbu_per_user = decode_gdsii_real64(raw, p)
            meters_per_dbu = decode_gdsii_real64(raw, p + 8)
        elif rec_type == 0x04 and data_type == 0x00:
            saw_endlib = True
            break
        elif rec_type == 0x06 and data_type == 0x06:
            cell = raw[p:p + plen].rstrip(b"\x00").decode("ascii", errors="replace")
        elif rec_type in (0x08, 0x09, 0x2D):
            cur = {"kind": "BOUNDARY" if rec_type == 0x08 else "PATH", "cell": cell, "layer": 0, "datatype": 0, "points": []}
        elif rec_type == 0x0D and data_type == 0x02 and cur is not None:
            if plen < 2:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII LAYER record too short")
            cur["layer"] = struct.unpack_from(">h", raw, p)[0]
        elif rec_type == 0x0E and data_type == 0x02 and cur is not None:
            if plen < 2:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII DATATYPE record too short")
            cur["datatype"] = struct.unpack_from(">h", raw, p)[0]
        elif rec_type == 0x10 and data_type == 0x03 and cur is not None:
            if plen % 8 != 0:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII XY length not multiple of 8")
            for k in range(plen // 8):
                ix, iy = struct.unpack_from(">ii", raw, p + k * 8)
                cur["points"].append([ix * meters_per_dbu, iy * meters_per_dbu])
        elif rec_type == 0x11 and data_type == 0x00:
            if cur is not None and len(cur["points"]) >= 3:
                if len(polygons) >= lim["max_entities"]:
                    raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "GDSII polygon count exceeds max_entities")
                polygons.append(cur)
            cur = None
        off += rec_len

    if not (saw_header and saw_endlib):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "GDSII missing HEADER or ENDLIB")
    doc = UlgSceneDocument(
        format="gdsii",
        metadata={"foundry": {"libName": lib_name, "dbuPerUser": dbu_per_user, "metersPerDbu": meters_per_dbu, "polygons": polygons}},
    )
    if layer_stack:
        return extrude_foundry_layers_to_voxels(doc, layer_stack, voxel_pitch=voxel_pitch, limits=lim)
    return validate_scene_document(doc, lim)


def export_gdsii(doc: UlgSceneDocument) -> bytes:
    validate_scene_document(doc)
    foundry = doc.metadata.get("foundry", {})
    lib_name = foundry.get("libName", "ULG_LIB")
    dbu_per_user = foundry.get("dbuPerUser", 1e-3)
    meters_per_dbu = foundry.get("metersPerDbu", 1e-9)
    polygons = foundry.get("polygons", [])
    out = bytearray()

    def push(rt: int, dt: int, payload: bytes = b"") -> None:
        out.extend(struct.pack(">HBB", 4 + len(payload), rt, dt))
        out.extend(payload)

    def pad_str(s: str) -> bytes:
        b = s.encode("ascii")
        return b + (b"\x00" if len(b) % 2 else b"")

    push(0x00, 0x02, struct.pack(">h", 600))
    push(0x01, 0x02, b"\x00" * 24)
    push(0x02, 0x06, pad_str(lib_name))
    push(0x03, 0x05, encode_gdsii_real64(dbu_per_user) + encode_gdsii_real64(meters_per_dbu))
    push(0x05, 0x02, b"\x00" * 24)
    push(0x06, 0x06, pad_str(polygons[0].get("cell", "TOP") if polygons else "TOP"))
    for poly in polygons:
        push(0x08, 0x00)
        push(0x0D, 0x02, struct.pack(">h", int(poly.get("layer", 0))))
        push(0x0E, 0x02, struct.pack(">h", int(poly.get("datatype", 0))))
        pts = list(poly["points"])
        if pts and pts[0] != pts[-1]:
            pts.append(pts[0])
        xy = b"".join(struct.pack(">ii", round(x / meters_per_dbu), round(y / meters_per_dbu)) for x, y in pts)
        push(0x10, 0x03, xy)
        push(0x11, 0x00)
    push(0x07, 0x00)
    push(0x04, 0x00)
    return bytes(out)


def parse_oasis(
    data: bytes,
    layer_stack: Optional[List[Dict[str, Any]]] = None,
    voxel_pitch: Optional[float] = None,
    limits: Optional[Dict[str, int]] = None,
) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    raw = _ensure_bytes(data, lim, "OASIS")
    magic = b"%SEMI-OASIS\r\n"
    if len(raw) < len(magic) + 2 or not raw.startswith(magic):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid OASIS magic header")
    off = len(magic)

    def read_uint() -> int:
        nonlocal off
        val, shift = 0, 0
        while off < len(raw):
            if shift > 62:
                raise UlgIoError("ULG_IO_BOUNDS_ERROR", "OASIS varint overflow")
            b = raw[off]; off += 1
            val |= (b & 0x7F) << shift
            if not (b & 0x80):
                return val
            shift += 7
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "OASIS truncated varint")

    def read_sint() -> int:
        u = read_uint()
        return -(u >> 1) if (u & 1) else (u >> 1)

    def read_str() -> str:
        nonlocal off
        ln = read_uint()
        if off + ln > len(raw):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "OASIS truncated string")
        s = raw[off:off + ln].decode("utf-8", errors="replace")
        off += ln
        return s

    meters_per_dbu = 1e-9
    cell = "TOP"
    polygons: List[Dict[str, Any]] = []
    saw_end = False
    while off < len(raw):
        rec = read_uint()
        if rec == 1:
            _ver = read_str()
            utype = read_uint()
            if utype == 0:
                res = read_uint()
                if res > 0:
                    meters_per_dbu = 1e-6 / res
            _oflag = read_uint()
        elif rec == 2:
            saw_end = True
            break
        elif rec in (13, 14):
            cell = read_str() if rec == 14 else f"CELL_{read_uint()}"
        elif rec == 20:
            if off >= len(raw):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "OASIS truncated RECTANGLE flags")
            _flags = raw[off]; off += 1
            layer, dt = read_uint(), read_uint()
            w, h = read_uint() * meters_per_dbu, read_uint() * meters_per_dbu
            x, y = read_sint() * meters_per_dbu, read_sint() * meters_per_dbu
            if len(polygons) >= lim["max_entities"]:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "OASIS polygon count exceeds max_entities")
            polygons.append({"kind": "RECTANGLE", "cell": cell, "layer": layer, "datatype": dt, "points": [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]})
        else:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported OASIS record {rec}")
    if not saw_end:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "OASIS missing END")
    doc = UlgSceneDocument(format="oasis", metadata={"foundry": {"libName": "OASIS", "metersPerDbu": meters_per_dbu, "polygons": polygons}})
    if layer_stack:
        return extrude_foundry_layers_to_voxels(doc, layer_stack, voxel_pitch=voxel_pitch, limits=lim)
    return validate_scene_document(doc, lim)


def export_lefdef(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    foundry = doc.metadata.get("foundry", {})
    macro = foundry.get("libName", "ULG_CELL")
    lines = ["VERSION 5.8 ;", "UNITS", "  DATABASE MICRONS 1000 ;", "END UNITS", f"MACRO {macro}", "  OBS"]
    for poly in foundry.get("polygons", []):
        lname = poly.get("layerName", f"M{poly['layer']}")
        lines.append(f"    LAYER {lname} ;")
        coords = " ".join(f"{x * 1e6:.4f} {y * 1e6:.4f}" for x, y in poly["points"])
        lines.append(f"      POLYGON {coords} ;")
    lines += ["  END", f"END {macro}", "END LIBRARY"]
    return "\n".join(lines) + "\n"


def parse_lefdef(
    data: Union[str, bytes],
    layer_stack: Optional[List[Dict[str, Any]]] = None,
    voxel_pitch: Optional[float] = None,
    limits: Optional[Dict[str, int]] = None,
) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    lines = _ensure_text(data, lim, "LEF/DEF").splitlines()
    macro, layer = "TOP", "M1"
    polygons: List[Dict[str, Any]] = []
    lmap: Dict[str, int] = {}

    def lid(name: str) -> int:
        m = re.search(r"(\d+)", name)
        if m:
            return int(m.group(1))
        return lmap.setdefault(name, len(lmap) + 1)

    for raw in lines:
        line = raw.split("#")[0].strip()
        if not line:
            continue
        if m := re.match(r"^(?:MACRO|DESIGN)\s+(\S+)", line, re.I):
            macro = m.group(1).rstrip(";")
        elif m := re.match(r"^LAYER\s+(\S+)", line, re.I):
            layer = m.group(1).rstrip(";")
        elif m := re.match(r"^RECT\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)", line, re.I):
            x1, y1, x2, y2 = (_parse_float(m.group(k)) * 1e-6 for k in range(1, 5))
            polygons.append({"kind": "RECT", "cell": macro, "layer": lid(layer), "layerName": layer, "datatype": 0, "points": [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]})
        elif m := re.match(r"^POLYGON\s+(.+?);?$", line, re.I):
            nums = [_parse_float(v) * 1e-6 for v in m.group(1).split()]
            if len(nums) < 6 or len(nums) % 2:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "LEF POLYGON needs >= 3 pairs")
            pts = [[nums[k], nums[k + 1]] for k in range(0, len(nums), 2)]
            polygons.append({"kind": "POLYGON", "cell": macro, "layer": lid(layer), "layerName": layer, "datatype": 0, "points": pts})
    if not polygons:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "LEF/DEF has no polygons")
    doc = UlgSceneDocument(format="lef-def", metadata={"foundry": {"libName": macro, "metersPerDbu": 1e-9, "polygons": polygons}})
    if layer_stack:
        return extrude_foundry_layers_to_voxels(doc, layer_stack, voxel_pitch=voxel_pitch, limits=lim)
    return validate_scene_document(doc, lim)


def _point_in_poly_2d(px: float, py: float, pts: Sequence[Sequence[float]]) -> bool:
    inside = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if ((yi > py) != (yj > py)) and (px < (xj - xi) * (py - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside


def extrude_foundry_layers_to_voxels(
    doc: UlgSceneDocument,
    layer_stack: List[Dict[str, Any]],
    voxel_pitch: Optional[float] = None,
    limits: Optional[Dict[str, int]] = None,
) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    foundry = doc.metadata.get("foundry", {})
    polys = foundry.get("polygons", [])
    if not polys or not layer_stack:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Missing foundry polygons or layer_stack")
    xs = [p[0] for poly in polys for p in poly["points"]]
    ys = [p[1] for poly in polys for p in poly["points"]]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    min_z = min(_parse_float(l["zMin"]) for l in layer_stack)
    max_z = max(_parse_float(l["zMax"]) for l in layer_stack)
    pitch = _parse_float(voxel_pitch) if voxel_pitch is not None else max(max_x - min_x, max_y - min_y, max_z - min_z, 1e-12) / 16.0
    if pitch <= 0:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "voxel_pitch must be > 0")
    nx = max(1, math.ceil((max_x - min_x) / pitch))
    ny = max(1, math.ceil((max_y - min_y) / pitch))
    nz = max(1, math.ceil((max_z - min_z) / pitch))
    total = nx * ny * nz
    if total > lim["max_voxels"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"Voxel count {total} exceeds max_voxels")

    stack_map: Dict[str, Dict[str, Any]] = {}
    for idx, entry in enumerate(layer_stack):
        key = f"{entry['layer']}:{entry['datatype']}" if "datatype" in entry else f"{entry['layer']}:*"
        stack_map[key] = {**entry, "materialId": entry.get("materialId", idx + 1), "density": entry.get("density", 2329.0)}

    vals = [0.0] * total
    vol = pitch ** 3
    for iz in range(nz):
        cz = min_z + (iz + 0.5) * pitch
        for iy in range(ny):
            cy = min_y + (iy + 0.5) * pitch
            for ix in range(nx):
                cx = min_x + (ix + 0.5) * pitch
                hit = None
                for poly in polys:
                    spec = stack_map.get(f"{poly['layer']}:{poly.get('datatype', 0)}") or stack_map.get(f"{poly['layer']}:*")
                    if spec and spec["zMin"] <= cz <= spec["zMax"] and _point_in_poly_2d(cx, cy, poly["points"]):
                        hit = spec
                if hit:
                    vals[(iz * ny + iy) * nx + ix] = float(hit["materialId"])
                    doc.particles.append({
                        "pos": [cx, cy, cz],
                        "vel": [0.0, 0.0, 0.0],
                        "mass": float(hit["density"]) * vol,
                        "material": str(hit.get("material", f"Layer{hit['layer']}")),
                        "materialId": int(hit["materialId"]),
                        "radius": 0.5 * pitch,
                        "temperatureK": 300.0,
                    })

    doc.voxels.append({
        "name": f"{foundry.get('libName', 'foundry')}_3d_stack",
        "dims": [nx, ny, nz],
        "origin": [min_x, min_y, min_z],
        "pitch": pitch,
        "values": vals,
    })
    return validate_scene_document(doc, lim)


# ============================================================================
# 8. STEP / STL (Binary & ASCII) / glTF 2.0 + Volumetric Mesh Sampling
# ============================================================================


def _tri_normal(a: Sequence[float], b: Sequence[float], c: Sequence[float]) -> List[float]:
    ux, uy, uz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
    vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
    nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
    ln = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
    return [nx / ln, ny / ln, nz / ln]


def parse_stl(
    data: Union[str, bytes],
    sample_volume: bool = False,
    spacing: Optional[float] = None,
    limits: Optional[Dict[str, int]] = None,
) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    is_bin = False
    raw_bytes = None
    text = ""
    if isinstance(data, (bytes, bytearray, memoryview)):
        raw_bytes = _ensure_bytes(data, lim, "STL")
        if len(raw_bytes) >= 84:
            tc = struct.unpack_from("<I", raw_bytes, 80)[0]
            if 84 + tc * 50 == len(raw_bytes):
                is_bin = True
            elif not raw_bytes[:80].lstrip().startswith(b"solid"):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "Binary STL byte length mismatch")
            else:
                text = raw_bytes.decode("utf-8", errors="replace")
        else:
            text = raw_bytes.decode("utf-8", errors="replace")
    else:
        text = _ensure_text(data, lim, "STL")

    vmap: Dict[Tuple[float, float, float], int] = {}
    verts: List[List[float]] = []
    faces: List[List[int]] = []
    norms: List[List[float]] = []

    def add_v(x: float, y: float, z: float) -> int:
        if not (math.isfinite(x) and math.isfinite(y) and math.isfinite(z)):
            raise UlgIoError("ULG_IO_NON_FINITE", "Non-finite STL vertex")
        key = (round(x, 7), round(y, 7), round(z, 7))
        if key not in vmap:
            vmap[key] = len(verts)
            verts.append([x, y, z])
        return vmap[key]

    name = "stl_mesh"
    if is_bin and raw_bytes is not None:
        tc = struct.unpack_from("<I", raw_bytes, 80)[0]
        if tc == 0 or tc > lim["max_faces"]:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "STL triangle count invalid")
        for t in range(tc):
            vals = struct.unpack_from("<12fH", raw_bytes, 84 + t * 50)
            norms.append([vals[0], vals[1], vals[2]])
            faces.append([add_v(*vals[3:6]), add_v(*vals[6:9]), add_v(*vals[9:12])])
    else:
        cur: List[int] = []
        cnorm = [0.0, 0.0, 1.0]
        for raw_line in text.splitlines():
            s = raw_line.strip()
            if s.startswith("solid"):
                if s[5:].strip():
                    name = s[5:].strip()
            elif s.startswith("facet normal"):
                p = s.split()
                cnorm = [_parse_float(p[2]), _parse_float(p[3]), _parse_float(p[4])]
                cur = []
            elif s.startswith("vertex"):
                p = s.split()
                cur.append(add_v(_parse_float(p[1]), _parse_float(p[2]), _parse_float(p[3])))
            elif s.startswith("endfacet"):
                if len(cur) != 3:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "STL facet != 3 vertices")
                faces.append(cur)
                norms.append(cnorm)
                cur = []
        if not faces:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "ASCII STL has zero facets")

    doc = UlgSceneDocument(format="stl-binary" if is_bin else "stl-ascii", meshes=[{"name": name, "vertices": verts, "faces": faces, "normals": norms}])
    if sample_volume:
        doc.particles.extend(sample_closed_mesh_to_particles(doc.meshes[0], spacing=spacing, limits=lim))
    return validate_scene_document(doc, lim)


def export_stl_binary(doc: UlgSceneDocument) -> bytes:
    validate_scene_document(doc)
    mesh = doc.meshes[0]
    out = bytearray(84 + len(mesh["faces"]) * 50)
    hdr = b"ULG 2.0 Binary STL Export"
    out[:len(hdr)] = hdr
    struct.pack_into("<I", out, 80, len(mesh["faces"]))
    for i, (ia, ib, ic) in enumerate(mesh["faces"]):
        va, vb, vc = mesh["vertices"][ia], mesh["vertices"][ib], mesh["vertices"][ic]
        n = _tri_normal(va, vb, vc)
        struct.pack_into("<12fH", out, 84 + i * 50, *n, *va, *vb, *vc, 0)
    return bytes(out)


def export_stl_ascii(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    mesh = doc.meshes[0]
    name = mesh.get("name", "ulg_solid")
    lines = [f"solid {name}"]
    for ia, ib, ic in mesh["faces"]:
        va, vb, vc = mesh["vertices"][ia], mesh["vertices"][ib], mesh["vertices"][ic]
        n = _tri_normal(va, vb, vc)
        lines += [
            f"  facet normal {n[0]:.6e} {n[1]:.6e} {n[2]:.6e}",
            "    outer loop",
            f"      vertex {va[0]:.6e} {va[1]:.6e} {va[2]:.6e}",
            f"      vertex {vb[0]:.6e} {vb[1]:.6e} {vb[2]:.6e}",
            f"      vertex {vc[0]:.6e} {vc[1]:.6e} {vc[2]:.6e}",
            "    endloop",
            "  endfacet",
        ]
    lines.append(f"endsolid {name}")
    return "\n".join(lines) + "\n"


def parse_gltf(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    glb_bin: Optional[bytes] = None
    try:
        if isinstance(data, (bytes, bytearray, memoryview)):
            raw = _ensure_bytes(data, lim, "glTF")
            if len(raw) >= 20 and struct.unpack_from("<I", raw, 0)[0] == 0x46546C67:
                ver = struct.unpack_from("<I", raw, 4)[0]
                if ver != 2:
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported GLB version {ver}")
                jlen, jtype = struct.unpack_from("<II", raw, 12)
                if jtype != 0x4E4F534A or 20 + jlen > len(raw):
                    raise UlgIoError("ULG_IO_INVALID_FORMAT", "Corrupt GLB JSON chunk")
                obj = json.loads(raw[20:20 + jlen].decode("utf-8"))
                bstart = 20 + jlen
                if bstart + 8 <= len(raw):
                    blen, btype = struct.unpack_from("<II", raw, bstart)
                    if btype == 0x004E4942 and bstart + 8 + blen <= len(raw):
                        glb_bin = raw[bstart + 8:bstart + 8 + blen]
            else:
                obj = json.loads(raw.decode("utf-8"))
        else:
            obj = json.loads(_ensure_text(data, lim, "glTF"))
    except UlgIoError:
        raise
    except (ValueError, UnicodeDecodeError, struct.error) as exc:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid glTF/GLB encoding: {exc}") from exc

    if not isinstance(obj, dict) or not isinstance(obj.get("asset"), dict) or not str(obj["asset"].get("version", "")).startswith("2"):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid glTF 2.0 header")

    bufs: List[bytes] = []
    raw_bufs = obj.get("buffers", [])
    if not isinstance(raw_bufs, list):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "glTF buffers must be a list")
    for idx, b in enumerate(raw_bufs):
        if not isinstance(b, dict):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"glTF buffer {idx} invalid")
        if "uri" in b:
            m = re.match(r"^data:[^;]*;base64,(.+)$", str(b["uri"]))
            if not m:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "glTF requires base64 data URI")
            try:
                decoded = base64.b64decode(m.group(1), validate=True)
            except Exception as exc:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid glTF base64 buffer: {exc}") from exc
            if len(decoded) > lim["max_bytes"]:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "glTF buffer exceeds max_bytes")
            bufs.append(decoded)
        elif idx == 0 and glb_bin is not None:
            bufs.append(glb_bin)
        else:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "glTF buffer missing data")

    fmt_map = {5126: ("f", 4), 5125: ("I", 4), 5123: ("H", 2), 5122: ("h", 2), 5121: ("B", 1)}
    cnt_map = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def _req_nonneg_int(v: Any, label: str) -> int:
        if isinstance(v, bool) or not isinstance(v, int) or v < 0:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"glTF {label} must be a non-negative integer, got {v!r}")
        return v

    def read_acc(ai: Any) -> List[Any]:
        ai_i = _req_nonneg_int(ai, "accessor index")
        accs = obj.get("accessors", [])
        bvs = obj.get("bufferViews", [])
        if not isinstance(accs, list) or ai_i >= len(accs) or not isinstance(accs[ai_i], dict):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"glTF accessor {ai_i} not found")
        acc = accs[ai_i]
        bv_i = _req_nonneg_int(acc.get("bufferView"), f"accessor[{ai_i}].bufferView")
        if not isinstance(bvs, list) or bv_i >= len(bvs) or not isinstance(bvs[bv_i], dict):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"glTF bufferView {bv_i} not found")
        bv = bvs[bv_i]
        buf_i = _req_nonneg_int(bv.get("buffer"), f"bufferView[{bv_i}].buffer")
        if buf_i >= len(bufs):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"glTF buffer {buf_i} not found")
        buf = bufs[buf_i]
        ct = acc.get("componentType")
        at = acc.get("type")
        if ct not in fmt_map:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported glTF componentType {ct!r}")
        if at not in cnt_map:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported glTF accessor type {at!r}")
        ch, sz = fmt_map[ct]
        cc = cnt_map[at]
        count = _req_nonneg_int(acc.get("count"), f"accessor[{ai_i}].count")
        if count > lim["max_vertices"]:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"glTF accessor count {count} exceeds max_vertices")
        bv_off = _req_nonneg_int(bv.get("byteOffset", 0), f"bufferView[{bv_i}].byteOffset")
        acc_off = _req_nonneg_int(acc.get("byteOffset", 0), f"accessor[{ai_i}].byteOffset")
        elem_sz = cc * sz
        stride = _req_nonneg_int(bv["byteStride"], f"bufferView[{bv_i}].byteStride") if "byteStride" in bv and bv["byteStride"] is not None else elem_sz
        if stride < elem_sz:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"glTF byteStride {stride} smaller than element size {elem_sz}")
        base = bv_off + acc_off
        if base + count * stride > len(buf):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", "glTF accessor overflows buffer")
        res = []
        try:
            for i in range(count):
                vals = struct.unpack_from(f"<{cc}{ch}", buf, base + i * stride)
                if not all(math.isfinite(x) for x in vals):
                    raise UlgIoError("ULG_IO_NON_FINITE", "Non-finite glTF accessor")
                res.append(vals[0] if cc == 1 else list(vals))
        except struct.error as exc:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"glTF unpack failed: {exc}") from exc
        return res

    meshes = []
    for gm in obj.get("meshes", []):
        if not isinstance(gm, dict):
            continue
        for prim in gm.get("primitives", []):
            if not isinstance(prim, dict) or not isinstance(prim.get("attributes"), dict) or "POSITION" not in prim["attributes"]:
                continue
            verts = read_acc(prim["attributes"]["POSITION"])
            idxs = read_acc(prim["indices"]) if "indices" in prim else list(range(len(verts)))
            if len(idxs) % 3 != 0:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "glTF triangle index count not divisible by 3")
            faces = [[int(idxs[k]), int(idxs[k + 1]), int(idxs[k + 2])] for k in range(0, len(idxs), 3)]
            meshes.append({"name": gm.get("name", f"mesh_{len(meshes)}"), "vertices": verts, "faces": faces})
    if not meshes:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "glTF has no meshes")
    return validate_scene_document(UlgSceneDocument(format="gltf", meshes=meshes), lim)


def export_gltf(doc: UlgSceneDocument, binary: bool = False) -> Union[str, bytes]:
    validate_scene_document(doc)
    mesh = doc.meshes[0]
    pos_b = b"".join(struct.pack("<3f", *v) for v in mesh["vertices"])
    idx_b = b"".join(struct.pack("<3I", *f) for f in mesh["faces"])
    blob = pos_b + idx_b
    mins = [min(v[c] for v in mesh["vertices"]) for c in range(3)]
    maxs = [max(v[c] for v in mesh["vertices"]) for c in range(3)]
    gltf = {
        "asset": {"version": "2.0", "generator": "ULG-IO"},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
        "meshes": [{"name": mesh.get("name", "ulg_mesh"), "primitives": [{"attributes": {"POSITION": 0}, "indices": 1}]}],
        "buffers": [{"byteLength": len(blob)} if binary else {"byteLength": len(blob), "uri": "data:application/octet-stream;base64," + base64.b64encode(blob).decode("ascii")}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_b), "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": len(mesh["vertices"]), "type": "VEC3", "min": mins, "max": maxs},
            {"bufferView": 1, "componentType": 5125, "count": len(mesh["faces"]) * 3, "type": "SCALAR"},
        ],
    }
    if not binary:
        return json.dumps(gltf, indent=2)
    jraw = json.dumps(gltf).encode("utf-8")
    jraw += b" " * ((4 - len(jraw) % 4) % 4)
    braw = blob + b"\x00" * ((4 - len(blob) % 4) % 4)
    total = 12 + 8 + len(jraw) + 8 + len(braw)
    return struct.pack("<3I", 0x46546C67, 2, total) + struct.pack("<2I", len(jraw), 0x4E4F534A) + jraw + struct.pack("<2I", len(braw), 0x004E4942) + braw


def parse_step(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    text = _ensure_text(data, lim, "STEP")
    if "ISO-10303-21;" not in text or "END-ISO-10303-21;" not in text:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid STEP ISO-10303-21 envelope")
    m = re.search(r"DATA\s*;([\s\S]*?)ENDSEC\s*;", text, re.I)
    if not m:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "STEP missing DATA section")
    ents: Dict[int, Tuple[str, str]] = {}
    for em in re.finditer(r"#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(([\s\S]*?)\)\s*;", m.group(1)):
        ents[int(em.group(1))] = (em.group(2).upper(), em.group(3))

    pts: Dict[int, List[float]] = {}
    vp: Dict[int, int] = {}
    ec: Dict[int, Tuple[int, int]] = {}
    oe: Dict[int, Tuple[int, bool]] = {}
    el: Dict[int, List[int]] = {}
    fb: Dict[int, int] = {}
    for eid, (typ, args) in ents.items():
        refs = [int(x) for x in re.findall(r"#(\d+)", args)]
        if typ == "CARTESIAN_POINT":
            cm = re.search(r"\(\s*([^,]+),\s*([^,]+),\s*([^)]+)\)", args)
            if cm:
                pts[eid] = [_parse_float(cm.group(k)) for k in range(1, 4)]
        elif typ == "VERTEX_POINT" and refs:
            vp[eid] = refs[0]
        elif typ == "EDGE_CURVE" and len(refs) >= 2:
            ec[eid] = (refs[0], refs[1])
        elif typ == "ORIENTED_EDGE" and refs:
            oe[eid] = (refs[-1], ".F." not in args.upper())
        elif typ == "EDGE_LOOP":
            el[eid] = refs
        elif typ in ("FACE_OUTER_BOUND", "FACE_BOUND") and refs:
            fb[eid] = refs[0]

    verts: List[List[float]] = []
    vmap: Dict[int, int] = {}

    def get_v(pid: int) -> int:
        if pid not in vmap:
            vmap[pid] = len(verts)
            verts.append(pts[pid])
        return vmap[pid]

    faces: List[List[int]] = []
    for _, (typ, args) in ents.items():
        if typ != "ADVANCED_FACE":
            continue
        for ref in (int(x) for x in re.findall(r"#(\d+)", args)):
            if ref not in fb:
                continue
            poly_v = []
            for oe_id in el.get(fb[ref], []):
                if oe_id in oe:
                    ec_id, same = oe[oe_id]
                    if ec_id in ec:
                        start_vp = ec[ec_id][0] if same else ec[ec_id][1]
                        if start_vp in vp and vp[start_vp] in pts:
                            poly_v.append(get_v(vp[start_vp]))
            for k in range(1, len(poly_v) - 1):
                faces.append([poly_v[0], poly_v[k], poly_v[k + 1]])

    if not verts and pts:
        for pid in pts:
            get_v(pid)
    if not verts:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "STEP contains no CARTESIAN_POINT")
    meshes = [{"name": "step_solid", "vertices": verts, "faces": faces}] if faces else []
    return validate_scene_document(UlgSceneDocument(format="step", meshes=meshes, metadata={"cartesianPointCount": len(pts)}), lim)


def export_step(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    mesh = doc.meshes[0]
    lines = [
        "ISO-10303-21;", "HEADER;",
        "FILE_DESCRIPTION(('ULG 2.0 STEP Export'),'2;1');",
        "FILE_NAME('ulg_export.step','2026-01-01T00:00:00',('ULG'),('ULG'),'ULG-IO','','');",
        "FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));", "ENDSEC;", "DATA;",
    ]
    nid = 1
    vps = []
    for v in mesh["vertices"]:
        pid, vid = nid, nid + 1
        nid += 2
        vps.append(vid)
        lines.append(f"#{pid} = CARTESIAN_POINT('',({v[0]:.8f},{v[1]:.8f},{v[2]:.8f}));")
        lines.append(f"#{vid} = VERTEX_POINT('',# {pid});".replace("# ", "#"))
    fids = []
    for a, b, c in mesh["faces"]:
        oes = []
        for u, v in ((a, b), (b, c), (c, a)):
            ec_id, oe_id = nid, nid + 1
            nid += 2
            lines.append(f"#{ec_id} = EDGE_CURVE('',#{vps[u]},#{vps[v]},$,.T.);")
            lines.append(f"#{oe_id} = ORIENTED_EDGE('',*,*,#{ec_id},.T.);")
            oes.append(oe_id)
        lid, bid, fid = nid, nid + 1, nid + 2
        nid += 3
        lines.append(f"#{lid} = EDGE_LOOP('',(" + ",".join(f"#{x}" for x in oes) + "));")
        lines.append(f"#{bid} = FACE_OUTER_BOUND('',#{lid},.T.);")
        lines.append(f"#{fid} = ADVANCED_FACE('',(#{bid}),$,.T.);")
        fids.append(fid)
    lines.append(f"#{nid} = CLOSED_SHELL('',(" + ",".join(f"#{x}" for x in fids) + "));")
    lines += ["ENDSEC;", "END-ISO-10303-21;"]
    return "\n".join(lines) + "\n"


def sample_closed_mesh_to_particles(
    mesh: Dict[str, Any],
    spacing: Optional[float] = None,
    density: float = 1000.0,
    material: str = "solid",
    limits: Optional[Dict[str, int]] = None,
) -> List[Dict[str, Any]]:
    lim = _resolve_limits(limits)
    verts, faces = mesh.get("vertices", []), mesh.get("faces", [])
    if not verts or not faces:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "sample_closed_mesh_to_particles requires a non-empty mesh")
    for v in verts:
        _assert_vec3(v, "mesh vertex")
    min_x, max_x = min(v[0] for v in verts), max(v[0] for v in verts)
    min_y, max_y = min(v[1] for v in verts), max(v[1] for v in verts)
    min_z, max_z = min(v[2] for v in verts), max(v[2] for v in verts)
    span_x, span_y, span_z = max_x - min_x, max_y - min_y, max_z - min_z
    max_span = max(span_x, span_y, span_z)
    sp = _parse_float(spacing, "spacing") if spacing is not None else (max_span / 8.0 if max_span > 0.0 else 1.0)
    if not (math.isfinite(sp) and sp > 0.0):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"spacing must be finite and > 0, got {sp}")
    dens = _parse_float(density, "density")
    if not (dens > 0.0):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"density must be > 0, got {dens}")
    if span_x <= 0.0 or span_y <= 0.0 or span_z <= 0.0:
        return []
    nx = math.ceil(span_x / sp)
    ny = math.ceil(span_y / sp)
    nz = math.ceil(span_z / sp)
    max_vox = lim["max_voxels"]
    if nx > max_vox or ny > max_vox or nz > max_vox or nx * ny > max_vox or nx * ny * nz > max_vox:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"Volumetric sampling grid {nx}x{ny}x{nz} exceeds max_voxels {max_vox}")
    dx, dy, dz = 1.0, 0.00013719, 0.00027183

    def hits_tri(ox: float, oy: float, oz: float, a: Sequence[float], b: Sequence[float], c: Sequence[float]) -> bool:
        e1x, e1y, e1z = b[0] - a[0], b[1] - a[1], b[2] - a[2]
        e2x, e2y, e2z = c[0] - a[0], c[1] - a[1], c[2] - a[2]
        hx, hy, hz = dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x
        det = e1x * hx + e1y * hy + e1z * hz
        if abs(det) < 1e-12:
            return False
        inv = 1.0 / det
        sx, sy, sz = ox - a[0], oy - a[1], oz - a[2]
        u = (sx * hx + sy * hy + sz * hz) * inv
        if u < 0.0 or u > 1.0:
            return False
        qx, qy, qz = sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x
        v = (dx * qx + dy * qy + dz * qz) * inv
        if v < 0.0 or u + v > 1.0:
            return False
        return (e2x * qx + e2y * qy + e2z * qz) * inv > 1e-10

    particles: List[Dict[str, Any]] = []
    pmass = density * (sp ** 3)
    z = min_z + 0.5 * sp
    while z < max_z:
        y = min_y + 0.5 * sp
        while y < max_y:
            x = min_x + 0.5 * sp
            while x < max_x:
                h = sum(1 for ia, ib, ic in faces if hits_tri(x, y, z, verts[ia], verts[ib], verts[ic]))
                if h & 1:
                    if len(particles) >= lim["max_entities"]:
                        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "Volumetric sampling exceeded limit")
                    particles.append({"pos": [x, y, z], "vel": [0.0, 0.0, 0.0], "mass": pmass, "material": material, "radius": 0.5 * sp, "temperatureK": 300.0})
                x += sp
            y += sp
        z += sp
    return particles


# ============================================================================
# 9. URDF / MJCF (Safe XML — strictly rejects DOCTYPE/ENTITY)
# ============================================================================


def _escape_xml(val: Any) -> str:
    return (
        str(val)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&apos;")
    )


def _parse_xml_safe(text: str, max_depth: int = DEFAULT_IO_LIMITS["max_nesting_depth"]) -> ET.Element:
    if re.search(r"<!(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST)\b", text, re.I):
        raise UlgIoError("ULG_IO_SECURITY_VIOLATION", "XML DOCTYPE/ENTITY declarations forbidden")
    try:
        root = ET.fromstring(text)
    except ET.ParseError as exc:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Malformed XML: {exc}") from exc
    # Iterative nesting depth verification
    stack: List[Tuple[ET.Element, int]] = [(root, 1)]
    while stack:
        node, d = stack.pop()
        if d > max_depth:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "XML nesting depth exceeded")
        for child in node:
            stack.append((child, d + 1))
    return root


def parse_urdf(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    root = _parse_xml_safe(_ensure_text(data, lim, "URDF"), lim["max_nesting_depth"])
    if root.tag != "robot":
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"URDF root must be <robot>, got <{root.tag}>")
    links, joints, actuators, particles = [], [], [], []
    for child in root:
        if child.tag == "link":
            name = child.attrib.get("name")
            if not name:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "URDF link missing name")
            mass, com = 1.0, [0.0, 0.0, 0.0]
            inertia = {"ixx": 0.01, "ixy": 0.0, "ixz": 0.0, "iyy": 0.01, "iyz": 0.0, "izz": 0.01}
            inert = child.find("inertial")
            if inert is not None:
                mn = inert.find("mass")
                if mn is not None and "value" in mn.attrib:
                    mass = _parse_float(mn.attrib["value"], "mass")
                on = inert.find("origin")
                if on is not None and "xyz" in on.attrib:
                    com = [_parse_float(v) for v in on.attrib["xyz"].split()]
                in_n = inert.find("inertia")
                if in_n is not None:
                    inertia = {k: _parse_float(in_n.attrib.get(k, 0.0)) for k in inertia}
            geoms = []
            for role in ("collision", "visual"):
                for gwrap in child.findall(role):
                    gn = gwrap.find("geometry")
                    if gn is not None and len(gn):
                        geoms.append({"role": role, "type": gn[0].tag, "attrs": dict(gn[0].attrib)})
            links.append({"name": name, "mass": mass, "com": com, "inertia": inertia, "geometries": geoms})
            particles.append({"pos": com, "vel": [0.0, 0.0, 0.0], "mass": mass, "material": name, "radius": 0.05, "temperatureK": 300.0})
        elif child.tag == "joint":
            pn, cn = child.find("parent"), child.find("child")
            if pn is None or cn is None:
                raise UlgIoError("ULG_IO_INVALID_FORMAT", "URDF joint missing parent/child")
            on, an, ln = child.find("origin"), child.find("axis"), child.find("limit")
            joints.append({
                "name": child.attrib["name"], "type": child.attrib["type"],
                "parent": pn.attrib["link"], "child": cn.attrib["link"],
                "originXyz": [_parse_float(v) for v in on.attrib["xyz"].split()] if (on is not None and "xyz" in on.attrib) else [0.0, 0.0, 0.0],
                "axis": [_parse_float(v) for v in an.attrib["xyz"].split()] if (an is not None and "xyz" in an.attrib) else [1.0, 0.0, 0.0],
                "limit": {
                    "lower": _parse_float(ln.attrib.get("lower", -math.pi)),
                    "upper": _parse_float(ln.attrib.get("upper", math.pi)),
                    "effort": _parse_float(ln.attrib.get("effort", 100.0)),
                    "velocity": _parse_float(ln.attrib.get("velocity", 10.0)),
                } if ln is not None else None,
            })
        elif child.tag == "transmission":
            jn, an = child.find("joint"), child.find("actuator")
            if jn is not None and an is not None:
                actuators.append({"name": an.attrib.get("name", "act"), "joint": jn.attrib.get("name", ""), "type": "motor"})
    if not links:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "URDF has no links")
    return validate_scene_document(UlgSceneDocument(format="urdf", particles=particles, articulations=[{"name": root.attrib.get("name", "robot"), "links": links, "joints": joints, "actuators": actuators}]), lim)


def export_urdf(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    art = doc.articulations[0]
    lines = ['<?xml version="1.0"?>', f'<robot name="{_escape_xml(art["name"])}">']
    for l in art["links"]:
        I = l["inertia"]
        lines += [
            f'  <link name="{_escape_xml(l["name"])}">',
            "    <inertial>",
            f'      <origin xyz="{" ".join(str(x) for x in l["com"])}" rpy="0 0 0"/>',
            f'      <mass value="{l["mass"]}"/>',
            f'      <inertia ixx="{I["ixx"]}" ixy="{I["ixy"]}" ixz="{I["ixz"]}" iyy="{I["iyy"]}" iyz="{I["iyz"]}" izz="{I["izz"]}"/>',
            "    </inertial>",
            "  </link>",
        ]
    for j in art["joints"]:
        lines += [
            f'  <joint name="{_escape_xml(j["name"])}" type="{_escape_xml(j["type"])}">',
            f'    <parent link="{_escape_xml(j["parent"])}"/>',
            f'    <child link="{_escape_xml(j["child"])}"/>',
            f'    <origin xyz="{" ".join(str(x) for x in j.get("originXyz", [0, 0, 0]))}" rpy="0 0 0"/>',
            f'    <axis xyz="{" ".join(str(x) for x in j.get("axis", [0, 0, 1]))}"/>',
            "  </joint>",
        ]
    lines.append("</robot>")
    return "\n".join(lines) + "\n"


def parse_mjcf(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    root = _parse_xml_safe(_ensure_text(data, lim, "MJCF"), lim["max_nesting_depth"])
    if root.tag != "mujoco":
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "MJCF root must be <mujoco>")
    wb = root.find("worldbody")
    if wb is None:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "MJCF missing <worldbody>")
    links, joints, actuators, particles = [], [], [], []
    jmap = {"hinge": "revolute", "slide": "prismatic", "free": "floating", "ball": "spherical"}

    def walk(node: ET.Element, parent: str, depth: int) -> None:
        if depth > lim["max_nesting_depth"]:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "MJCF body nesting depth exceeded")
        name = node.attrib.get("name", f"body_{len(links)}")
        pos = [_parse_float(v) for v in node.attrib["pos"].split()] if "pos" in node.attrib else [0.0, 0.0, 0.0]
        inert = node.find("inertial")
        mass = _parse_float(inert.attrib["mass"]) if (inert is not None and "mass" in inert.attrib) else 1.0
        geoms = []
        for c in node:
            if c.tag == "geom":
                geoms.append({"role": "collision", "type": c.attrib.get("type", "sphere"), "attrs": dict(c.attrib)})
            elif c.tag == "joint":
                jt = c.attrib.get("type", "hinge")
                joints.append({
                    "name": c.attrib.get("name", f"{name}_joint"),
                    "type": jmap.get(jt, jt), "parent": parent, "child": name, "originXyz": pos,
                    "axis": [_parse_float(v) for v in c.attrib["axis"].split()] if "axis" in c.attrib else [0.0, 0.0, 1.0],
                })
        links.append({"name": name, "mass": mass, "com": pos, "inertia": {"ixx": 0.01, "ixy": 0.0, "ixz": 0.0, "iyy": 0.01, "iyz": 0.0, "izz": 0.01}, "geometries": geoms})
        particles.append({"pos": pos, "vel": [0.0, 0.0, 0.0], "mass": mass, "material": name, "radius": 0.05, "temperatureK": 300.0})
        for b in node.findall("body"):
            walk(b, name, depth + 1)

    for b in wb.findall("body"):
        walk(b, "world", 1)
    act = root.find("actuator")
    if act is not None:
        for a in act:
            actuators.append({"name": a.attrib.get("name", f"act_{len(actuators)}"), "joint": a.attrib.get("joint", ""), "type": a.tag, "gear": _parse_float(a.attrib.get("gear", 1.0))})
    if not links:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "MJCF has no bodies")
    return validate_scene_document(UlgSceneDocument(format="mjcf", particles=particles, articulations=[{"name": root.attrib.get("model", "mjcf"), "links": links, "joints": joints, "actuators": actuators}]), lim)


def export_mjcf(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    art = doc.articulations[0]
    j_by_child = {j["child"]: j for j in art["joints"]}
    lines = [f'<mujoco model="{_escape_xml(art["name"])}">', "  <worldbody>"]
    for l in art["links"]:
        lines.append(f'    <body name="{_escape_xml(l["name"])}" pos="{" ".join(str(x) for x in l["com"])}">')
        lines.append(f'      <inertial pos="0 0 0" mass="{l["mass"]}" diaginertia="0.01 0.01 0.01"/>')
        if l["name"] in j_by_child:
            j = j_by_child[l["name"]]
            lines.append(f'      <joint name="{_escape_xml(j["name"])}" type="{"slide" if j["type"] == "prismatic" else "hinge"}" axis="{" ".join(str(x) for x in j.get("axis", [0, 0, 1]))}"/>')
        lines.append('      <geom type="sphere" size="0.05"/>')
        lines.append("    </body>")
    lines += ["  </worldbody>", "</mujoco>"]
    return "\n".join(lines) + "\n"


# ============================================================================
# 10. OpenUSD (.usda ASCII)
# ============================================================================


_USDA_DEF_RE = re.compile(r'\bdef\s+([A-Za-z_][A-Za-z0-9_]*)\s+"([^"]+)"')


def _parse_usda_blocks(body: str, px: Tuple[List[float], List[float]], ctx: Dict[str, Any], depth: int, lim: Dict[str, int]) -> None:
    if depth > lim["max_nesting_depth"]:
        raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "USDA nesting exceeded")
    i, n = 0, len(body)
    while i < n:
        m = _USDA_DEF_RE.search(body, i)
        if not m:
            break
        ptype, pname = m.group(1), m.group(2)
        after = m.end()
        bstart = body.find("{", after)
        if bstart < 0:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"USDA prim {pname} missing '{{'")
        meta = body[after:bstart]
        d, p, in_str = 1, bstart + 1, False
        while p < n and d > 0:
            c = body[p]
            if c == '"' and body[p - 1] != "\\":
                in_str = not in_str
            elif not in_str:
                if c == "{":
                    d += 1
                elif c == "}":
                    d -= 1
            p += 1
        if d != 0:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unclosed USDA prim {pname}")
        pbody = body[bstart + 1:p - 1]
        i = p
        nm = _USDA_DEF_RE.search(pbody)
        local = pbody[:nm.start()] if nm else pbody

        tr = [0.0, 0.0, 0.0]
        sc = [1.0, 1.0, 1.0]
        if tm := re.search(r"xformOp:translate\s*=\s*\(\s*([^)]+)\)", local):
            tr = [_parse_float(v) for v in tm.group(1).split(",")]
        if sm := re.search(r"xformOp:scale\s*=\s*\(\s*([^)]+)\)", local):
            sc = [_parse_float(v) for v in sm.group(1).split(",")]
        wtr = [px[0][k] + px[1][k] * tr[k] for k in range(3)]
        wsc = [px[1][k] * sc[k] for k in range(3)]

        mass = None
        if mm := re.search(r"physics:mass\s*=\s*([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)", local):
            mass = _parse_float(mm.group(1))
        has_mass = ("PhysicsMassAPI" in meta) or (mass is not None)

        if ptype == "Mesh":
            pm = re.search(r"points\s*=\s*\[([\s\S]*?)\]", local)
            cm = re.search(r"faceVertexCounts\s*=\s*\[([\s\S]*?)\]", local)
            im = re.search(r"faceVertexIndices\s*=\s*\[([\s\S]*?)\]", local)
            if not (pm and cm and im):
                raise UlgIoError("ULG_IO_INVALID_FORMAT", f"USDA Mesh {pname} incomplete")
            raw_v = [[_parse_float(x) for x in t.split(",")] for t in re.findall(r"\(\s*([^)]+)\s*\)", pm.group(1))]
            verts = [[v[k] * wsc[k] + wtr[k] for k in range(3)] for v in raw_v]
            cnts = [_parse_int(x) for x in cm.group(1).split(",") if x.strip()]
            idxs = [_parse_int(x) for x in im.group(1).split(",") if x.strip()]
            faces, cur = [], 0
            for c in cnts:
                if c < 3 or cur + c > len(idxs):
                    raise UlgIoError("ULG_IO_BOUNDS_ERROR", "USDA faceVertexCounts out of range")
                for k in range(1, c - 1):
                    faces.append([idxs[cur], idxs[cur + k], idxs[cur + k + 1]])
                cur += c
            ctx["meshes"].append({"name": pname, "vertices": verts, "faces": faces})
            if has_mass and mass is not None:
                ctx["particles"].append({"pos": wtr, "vel": [0.0, 0.0, 0.0], "mass": mass, "material": pname, "radius": 0.1, "temperatureK": 300.0})
        elif ptype == "Sphere":
            rm = re.search(r"\bradius\s*=\s*([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)", local)
            r = (_parse_float(rm.group(1)) if rm else 1.0) * max(wsc)
            ctx["particles"].append({"pos": wtr, "vel": [0.0, 0.0, 0.0], "mass": mass if mass is not None else (4 / 3) * math.pi * r ** 3 * 1000.0, "material": pname, "radius": r, "temperatureK": 300.0})
        elif ptype == "Xform":
            if has_mass and mass is not None:
                ctx["particles"].append({"pos": wtr, "vel": [0.0, 0.0, 0.0], "mass": mass, "material": pname, "radius": 0.1, "temperatureK": 300.0})
            _parse_usda_blocks(pbody, (wtr, wsc), ctx, depth + 1, lim)


def parse_usda(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    text = _ensure_text(data, lim, "USDA")
    if not text.lstrip().startswith("#usda"):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "USDA missing #usda header")
    ctx: Dict[str, Any] = {"meshes": [], "particles": []}
    _parse_usda_blocks(text, ([0.0, 0.0, 0.0], [1.0, 1.0, 1.0]), ctx, 0, lim)
    if not ctx["meshes"] and not ctx["particles"]:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "USDA has no geometry")
    return validate_scene_document(UlgSceneDocument(format="usda", meshes=ctx["meshes"], particles=ctx["particles"]), lim)


def export_usda(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    lines = ["#usda 1.0", "(", "    metersPerUnit = 1", '    upAxis = "Y"', '    defaultPrim = "World"', ")", "", 'def Xform "World" {']
    for idx, m in enumerate(doc.meshes):
        pts = ", ".join(f"({v[0]}, {v[1]}, {v[2]})" for v in m["vertices"])
        cnts = ", ".join(str(len(f)) for f in m["faces"])
        idxs = ", ".join(str(k) for f in m["faces"] for k in f)
        lines += [
            f'    def Mesh "{m.get("name", f"Mesh_{idx}")}" {{',
            f"        point3f[] points = [{pts}]",
            f"        int[] faceVertexCounts = [{cnts}]",
            f"        int[] faceVertexIndices = [{idxs}]",
            "    }",
        ]
    for idx, p in enumerate(doc.particles):
        lines += [
            f'    def Sphere "Body_{idx}" (prepend apiSchemas = ["PhysicsMassAPI"]) {{',
            f"        double radius = {p.get('radius', 0.05)}",
            f"        double3 xformOp:translate = ({p['pos'][0]}, {p['pos'][1]}, {p['pos'][2]})",
            f"        float physics:mass = {p['mass']}",
            "    }",
        ]
    lines.append("}")
    return "\n".join(lines) + "\n"


# ============================================================================
# 11A. VTK (Legacy .vtk & XML .vtu/.vti)
# ============================================================================


def parse_vtk_legacy(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    lines = _ensure_text(data, lim, "VTK-Legacy").splitlines()
    if len(lines) < 4 or not lines[0].startswith("# vtk DataFile Version"):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid VTK Legacy header")
    title = lines[1].strip()
    if lines[2].strip().upper() != "ASCII":
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Expected ASCII VTK Legacy")
    pts, faces, fields = [], [], []
    dims, origin, spacing = None, [0.0, 0.0, 0.0], [1.0, 1.0, 1.0]
    ds_type, loc, dcnt = None, "point", 0
    i = 3

    def read_floats(cnt: int) -> List[float]:
        nonlocal i
        out: List[float] = []
        while len(out) < cnt and i < len(lines):
            for t in lines[i].split():
                if len(out) < cnt:
                    out.append(_parse_float(t, "VTK"))
            i += 1
        if len(out) != cnt:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", "VTK truncated float array")
        return out

    while i < len(lines):
        s = lines[i].strip()
        i += 1
        if not s:
            continue
        toks = s.split()
        kw = toks[0].upper()
        if kw == "DATASET":
            ds_type = toks[1].upper()
        elif kw == "DIMENSIONS":
            dims = [_parse_int(toks[k]) for k in range(1, 4)]
        elif kw == "ORIGIN":
            origin = [_parse_float(toks[k]) for k in range(1, 4)]
        elif kw == "SPACING":
            spacing = [_parse_float(toks[k]) for k in range(1, 4)]
        elif kw == "POINTS":
            np_ = _parse_int(toks[1])
            if np_ < 0 or np_ > lim["max_vertices"]:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "VTK POINTS count out of bounds")
            flat = read_floats(np_ * 3)
            pts = [flat[k * 3:k * 3 + 3] for k in range(np_)]
        elif kw in ("CELLS", "POLYGONS"):
            nc, nints = _parse_int(toks[1]), _parse_int(toks[2])
            if nc < 0 or nints < 0 or nc > lim["max_entities"] or nints > lim["max_vertices"] * 8:
                raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "VTK CELLS count/size out of bounds")
            ints = [int(x) for x in read_floats(nints)]
            cur = 0
            for _ in range(nc):
                if cur >= len(ints):
                    break
                c = ints[cur]
                cur += 1
                if c < 0 or cur + c > len(ints):
                    raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"VTK invalid cell vertex count {c}")
                if c >= 3:
                    for k in range(1, c - 1):
                        faces.append([ints[cur], ints[cur + k], ints[cur + k + 1]])
                cur += c
        elif kw == "POINT_DATA":
            loc, dcnt = "point", _parse_int(toks[1])
        elif kw == "CELL_DATA":
            loc, dcnt = "cell", _parse_int(toks[1])
        elif kw == "SCALARS":
            nc = _parse_int(toks[3]) if len(toks) > 3 else 1
            if i < len(lines) and lines[i].strip().upper().startswith("LOOKUP_TABLE"):
                i += 1
            fields.append({"name": toks[1], "type": "scalar", "location": loc, "components": nc, "data": read_floats(dcnt * nc)})
        elif kw == "VECTORS":
            fields.append({"name": toks[1], "type": "vector", "location": loc, "components": 3, "data": read_floats(dcnt * 3)})

    particles = [{"pos": p, "vel": [0.0, 0.0, 0.0], "mass": 1.0, "material": "vtk", "temperatureK": 300.0} for p in pts]
    meshes = [{"name": title or "vtk_mesh", "vertices": pts, "faces": faces}] if faces else []
    voxels = [{"name": title or "vtk_grid", "dims": dims, "origin": origin, "pitch": spacing[0], "values": fields[0]["data"] if fields else []}] if (ds_type == "STRUCTURED_POINTS" and dims) else []
    return validate_scene_document(UlgSceneDocument(format="vtk-legacy", particles=particles, meshes=meshes, voxels=voxels, fields=fields, metadata={"title": title}), lim)


def export_vtk_legacy(doc: UlgSceneDocument) -> str:
    validate_scene_document(doc)
    pts = [p["pos"] for p in doc.particles] if doc.particles else (doc.meshes[0]["vertices"] if doc.meshes else [a["pos"] for a in doc.atoms])
    lines = ["# vtk DataFile Version 3.0", "ULG VTK Export", "ASCII", "DATASET UNSTRUCTURED_GRID", f"POINTS {len(pts)} double"]
    lines += [f"{p[0]} {p[1]} {p[2]}" for p in pts]
    if doc.fields:
        lines.append(f"POINT_DATA {len(pts)}")
        for f in doc.fields:
            if f.get("components", 1) == 3:
                lines.append(f"VECTORS {f['name']} double")
                for k in range(0, len(f["data"]), 3):
                    lines.append(f"{f['data'][k]} {f['data'][k+1]} {f['data'][k+2]}")
            else:
                lines += [f"SCALARS {f['name']} double 1", "LOOKUP_TABLE default", " ".join(str(x) for x in f["data"])]
    return "\n".join(lines) + "\n"


def parse_vtk_xml(data: Union[str, bytes], limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    root = _parse_xml_safe(_ensure_text(data, lim, "VTK-XML"), lim["max_nesting_depth"])
    if root.tag != "VTKFile":
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Expected <VTKFile>")
    gtype = root.attrib.get("type", "")
    if not gtype:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "VTKFile missing type attribute")
    gnode = root.find(gtype)
    piece = gnode.find("Piece") if gnode is not None else None
    if gnode is None or piece is None:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "VTK XML missing Piece")
    particles, fields, voxels = [], [], []
    pts_n = piece.find("Points/DataArray")
    if pts_n is not None and pts_n.text:
        raw = [_parse_float(x) for x in pts_n.text.split()]
        for k in range(0, len(raw) - 2, 3):
            particles.append({"pos": raw[k:k + 3], "vel": [0.0, 0.0, 0.0], "mass": 1.0, "material": "vtu", "temperatureK": 300.0})
    pd = piece.find("PointData")
    if pd is not None:
        for da in pd.findall("DataArray"):
            nc = int(da.attrib.get("NumberOfComponents", 1))
            vals = [_parse_float(x) for x in (da.text or "").split()]
            fields.append({"name": da.attrib.get("Name", "field"), "type": "vector" if nc == 3 else "scalar", "location": "point", "components": nc, "data": vals})
    if gtype == "ImageData" and "WholeExtent" in gnode.attrib:
        ext = [int(x) for x in gnode.attrib["WholeExtent"].split()]
        dims = [ext[1] - ext[0] + 1, ext[3] - ext[2] + 1, ext[5] - ext[4] + 1]
        origin = [_parse_float(x) for x in gnode.attrib.get("Origin", "0 0 0").split()]
        spacing = [_parse_float(x) for x in gnode.attrib.get("Spacing", "1 1 1").split()]
        voxels.append({"name": "vti", "dims": dims, "origin": origin, "pitch": spacing[0], "values": fields[0]["data"] if fields else []})
    return validate_scene_document(UlgSceneDocument(format="vti" if gtype == "ImageData" else "vtu", particles=particles, voxels=voxels, fields=fields), lim)


def export_vtk_xml(doc: UlgSceneDocument, grid_type: str = "UnstructuredGrid") -> str:
    validate_scene_document(doc)
    if grid_type == "ImageData" and doc.voxels:
        v = doc.voxels[0]
        ext = f"0 {v['dims'][0]-1} 0 {v['dims'][1]-1} 0 {v['dims'][2]-1}"
        return (
            '<?xml version="1.0"?>\n<VTKFile type="ImageData" version="0.1" byte_order="LittleEndian">\n'
            f'  <ImageData WholeExtent="{ext}" Origin="{" ".join(str(x) for x in v["origin"])}" Spacing="{v["pitch"]} {v["pitch"]} {v["pitch"]}">\n'
            f'    <Piece Extent="{ext}"><PointData><DataArray type="Float64" Name="{_escape_xml(v.get("name","density"))}" format="ascii">'
            + " ".join(str(x) for x in v.get("values", []))
            + "</DataArray></PointData></Piece>\n  </ImageData>\n</VTKFile>\n"
        )
    pts = [c for p in doc.particles for c in p["pos"]]
    fd = "\n".join(
        f'        <DataArray type="Float64" Name="{_escape_xml(f["name"])}" NumberOfComponents="{f.get("components",1)}" format="ascii">{" ".join(str(x) for x in f["data"])}</DataArray>'
        for f in doc.fields
    )
    return (
        '<?xml version="1.0"?>\n<VTKFile type="UnstructuredGrid" version="0.1" byte_order="LittleEndian">\n'
        f'  <UnstructuredGrid><Piece NumberOfPoints="{len(doc.particles)}" NumberOfCells="0">\n'
        f'    <Points><DataArray type="Float64" NumberOfComponents="3" format="ascii">{" ".join(str(x) for x in pts)}</DataArray></Points>\n'
        f"    <PointData>\n{fd}\n    </PointData>\n  </Piece></UnstructuredGrid>\n</VTKFile>\n"
    )


# ============================================================================
# 11B. Authentic HDF5 v2 Binary Container (.h5) with Jenkins lookup3 Checksum
# ============================================================================

HDF5_MAGIC = b"\x89HDF\r\n\x1a\n"


def hdf5_lookup3(data: bytes, offset: int = 0, length: Optional[int] = None, initval: int = 0) -> int:
    if length is None:
        length = len(data) - offset
    m32 = 0xFFFFFFFF
    rot = lambda x, k: (((x << k) & m32) | ((x & m32) >> (32 - k))) & m32
    a = b = c = (0xDEADBEEF + length + initval) & m32
    pos, rem = offset, length
    while rem > 12:
        a = (a + struct.unpack_from("<I", data, pos)[0]) & m32
        b = (b + struct.unpack_from("<I", data, pos + 4)[0]) & m32
        c = (c + struct.unpack_from("<I", data, pos + 8)[0]) & m32
        a = ((a - c) ^ rot(c, 4)) & m32; c = (c + b) & m32
        b = ((b - a) ^ rot(a, 6)) & m32; a = (a + c) & m32
        c = ((c - b) ^ rot(b, 8)) & m32; b = (b + a) & m32
        a = ((a - c) ^ rot(c, 16)) & m32; c = (c + b) & m32
        b = ((b - a) ^ rot(a, 19)) & m32; a = (a + c) & m32
        c = ((c - b) ^ rot(b, 4)) & m32; b = (b + a) & m32
        pos += 12
        rem -= 12
    if rem == 0:
        return c
    if rem >= 12: c = (c + (data[pos + 11] << 24)) & m32
    if rem >= 11: c = (c + (data[pos + 10] << 16)) & m32
    if rem >= 10: c = (c + (data[pos + 9] << 8)) & m32
    if rem >= 9:  c = (c + data[pos + 8]) & m32
    if rem >= 8:  b = (b + (data[pos + 7] << 24)) & m32
    if rem >= 7:  b = (b + (data[pos + 6] << 16)) & m32
    if rem >= 6:  b = (b + (data[pos + 5] << 8)) & m32
    if rem >= 5:  b = (b + data[pos + 4]) & m32
    if rem >= 4:  a = (a + (data[pos + 3] << 24)) & m32
    if rem >= 3:  a = (a + (data[pos + 2] << 16)) & m32
    if rem >= 2:  a = (a + (data[pos + 1] << 8)) & m32
    if rem >= 1:  a = (a + data[pos]) & m32
    c = ((c ^ b) - rot(b, 14)) & m32
    a = ((a ^ c) - rot(c, 11)) & m32
    b = ((b ^ a) - rot(a, 25)) & m32
    c = ((c ^ b) - rot(b, 16)) & m32
    a = ((a ^ c) - rot(c, 4)) & m32
    b = ((b ^ a) - rot(a, 14)) & m32
    c = ((c ^ b) - rot(b, 24)) & m32
    return c


def export_hdf5(doc: UlgSceneDocument) -> bytes:
    validate_scene_document(doc)
    datasets: List[Tuple[str, int, List[int], bytes]] = []
    pack_f64 = lambda vals: struct.pack(f"<{len(vals)}d", *vals)
    if doc.particles:
        datasets.append(("/particles/pos", 1, [len(doc.particles), 3], pack_f64([c for p in doc.particles for c in p["pos"]])))
        datasets.append(("/particles/vel", 1, [len(doc.particles), 3], pack_f64([c for p in doc.particles for c in p.get("vel", [0.0, 0.0, 0.0])])))
        datasets.append(("/particles/mass", 1, [len(doc.particles)], pack_f64([p["mass"] for p in doc.particles])))
        datasets.append(("/particles/temperature", 1, [len(doc.particles)], pack_f64([p.get("temperatureK", 300.0) for p in doc.particles])))
    if doc.atoms:
        datasets.append(("/atoms/pos", 1, [len(doc.atoms), 3], pack_f64([c for a in doc.atoms for c in a["pos"]])))
        datasets.append(("/atoms/Z", 3, [len(doc.atoms)], struct.pack(f"<{len(doc.atoms)}I", *(int(a["Z"]) for a in doc.atoms))))
    if doc.lattice:
        datasets.append(("/lattice/vectors", 1, [3, 3], pack_f64([c for v in doc.lattice["vectors"] for c in v])))
    for f in doc.fields:
        datasets.append((f"/fields/{f['name']}", 1, [len(f["data"])], pack_f64(f["data"])))

    entries = []
    dir_bytes = 0
    for name, dtype, shape, raw in datasets:
        nb = name.encode("utf-8")
        elen = 2 + len(nb) + 1 + 1 + len(shape) * 4 + 8 + 8
        entries.append((nb, dtype, shape, raw))
        dir_bytes += elen

    ohdr_start = 48
    data_start = ohdr_start + 14 + dir_bytes + 4
    offsets = []
    cur = data_start
    for _, _, _, raw in entries:
        offsets.append(cur)
        cur += len(raw)
    eof_addr = cur

    out = bytearray(eof_addr)
    out[0:8] = HDF5_MAGIC
    struct.pack_into("<BBBBQQQQ", out, 8, 2, 8, 8, 0, 0, 0xFFFFFFFFFFFFFFFF, eof_addr, ohdr_start)
    struct.pack_into("<I", out, 44, hdf5_lookup3(bytes(out), 0, 44))

    out[ohdr_start:ohdr_start + 4] = b"OHDR"
    struct.pack_into("<BBII", out, ohdr_start + 4, 2, 0, len(entries), dir_bytes)
    p = ohdr_start + 14
    for (nb, dtype, shape, raw), doff in zip(entries, offsets):
        struct.pack_into("<H", out, p, len(nb)); p += 2
        out[p:p + len(nb)] = nb; p += len(nb)
        out[p] = dtype; out[p + 1] = len(shape); p += 2
        for dim in shape:
            struct.pack_into("<I", out, p, dim); p += 4
        struct.pack_into("<QQ", out, p, doff, len(raw)); p += 16
        out[doff:doff + len(raw)] = raw
    struct.pack_into("<I", out, p, hdf5_lookup3(bytes(out), ohdr_start, p - ohdr_start))
    return bytes(out)


def parse_hdf5(data: bytes, limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    raw = _ensure_bytes(data, lim, "HDF5")
    if len(raw) < 48 or raw[:8] != HDF5_MAGIC:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid HDF5 magic signature")
    ver = raw[8]
    if ver not in (0, 2):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported HDF5 superblock version {ver}")
    if ver == 2:
        exp_crc = struct.unpack_from("<I", raw, 44)[0]
        act_crc = hdf5_lookup3(raw, 0, 44)
        if exp_crc != act_crc:
            raise UlgIoError("ULG_IO_CHECKSUM_ERROR", "HDF5 v2 superblock lookup3 checksum mismatch")
    eof_addr, ohdr = struct.unpack_from("<QQ", raw, 28)
    if eof_addr != len(raw) or ohdr + 18 > len(raw) or raw[ohdr:ohdr + 4] != b"OHDR":
        # Optional interop with external h5py files when h5py is installed
        try:
            import io
            import h5py  # type: ignore[import-not-found]
            with h5py.File(io.BytesIO(raw), "r") as hf:
                particles = []
                if "particles/pos" in hf:
                    pos_arr = hf["particles/pos"][:]
                    mass_arr = hf["particles/mass"][:] if "particles/mass" in hf else [1.0] * len(pos_arr)
                    for i, pt in enumerate(pos_arr):
                        particles.append({"pos": [float(pt[0]), float(pt[1]), float(pt[2])], "vel": [0.0, 0.0, 0.0], "mass": float(mass_arr[i]), "material": "hdf5", "temperatureK": 300.0})
                return validate_scene_document(UlgSceneDocument(format="hdf5", particles=particles, metadata={"hdf5SuperblockVersion": ver, "reader": "h5py"}), lim)
        except ImportError:
            pass
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "HDF5 OHDR header invalid or EOF mismatch")
    ds_cnt, dir_bytes = struct.unpack_from("<II", raw, ohdr + 6)
    dir_end = ohdr + 14 + dir_bytes
    if dir_end + 4 > len(raw):
        raise UlgIoError("ULG_IO_BOUNDS_ERROR", "HDF5 directory overflows file")
    if ds_cnt > lim["max_entities"] or ds_cnt > dir_bytes // 20:
        raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"HDF5 dataset count {ds_cnt} exceeds bounds")
    if struct.unpack_from("<I", raw, dir_end)[0] != hdf5_lookup3(raw, ohdr, dir_end - ohdr):
        raise UlgIoError("ULG_IO_CHECKSUM_ERROR", "HDF5 OHDR directory checksum mismatch")

    ds: Dict[str, Tuple[List[int], List[Any]]] = {}
    p = ohdr + 14
    for _ in range(ds_cnt):
        if p + 2 > dir_end:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", "HDF5 directory truncated")
        nlen = struct.unpack_from("<H", raw, p)[0]; p += 2
        if p + nlen + 2 > dir_end:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", "HDF5 dataset header truncated in directory")
        try:
            name = raw[p:p + nlen].decode("utf-8")
        except UnicodeDecodeError as exc:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid UTF-8 HDF5 dataset name: {exc}") from exc
        p += nlen
        dtype, rank = raw[p], raw[p + 1]; p += 2
        if dtype not in (1, 2, 3):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported HDF5 dtype {dtype}")
        if rank > 8:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"HDF5 dataset {name} rank {rank} exceeds maximum 8")
        if p + rank * 4 + 16 > dir_end:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"HDF5 dataset {name} directory entry truncated")
        shape = list(struct.unpack_from(f"<{rank}I", raw, p)); p += rank * 4
        doff, dlen = struct.unpack_from("<QQ", raw, p); p += 16
        if doff > len(raw) or dlen > len(raw) - doff:
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", f"HDF5 dataset {name} overflows file")
        cnt = math.prod(shape) if shape else 1
        elem_size = 8 if dtype == 1 else 4
        if cnt * elem_size != dlen:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"HDF5 dataset {name} byte length mismatch")
        fmt_ch = "d" if dtype == 1 else ("f" if dtype == 2 else "I")
        vals = list(struct.unpack_from(f"<{cnt}{fmt_ch}", raw, doff))
        if not all(math.isfinite(x) for x in vals):
            raise UlgIoError("ULG_IO_NON_FINITE", f"Non-finite value in HDF5 {name}")
        ds[name] = (shape, vals)

    particles, atoms, fields = [], [], []
    if "/particles/pos" in ds:
        pos_v = ds["/particles/pos"][1]
        vel_v = ds["/particles/vel"][1] if "/particles/vel" in ds else None
        mass_v = ds["/particles/mass"][1] if "/particles/mass" in ds else None
        temp_v = ds["/particles/temperature"][1] if "/particles/temperature" in ds else None
        for i in range(ds["/particles/pos"][0][0]):
            particles.append({
                "pos": pos_v[i * 3:i * 3 + 3],
                "vel": vel_v[i * 3:i * 3 + 3] if vel_v else [0.0, 0.0, 0.0],
                "mass": mass_v[i] if mass_v else 1.0,
                "material": "hdf5",
                "temperatureK": temp_v[i] if temp_v else 300.0,
            })
    if "/atoms/pos" in ds:
        ap, az = ds["/atoms/pos"][1], ds["/atoms/Z"][1] if "/atoms/Z" in ds else None
        for i in range(ds["/atoms/pos"][0][0]):
            z = int(az[i]) if az else 6
            sym, m = ELEMENTS_TABLE[z - 1] if 1 <= z <= len(ELEMENTS_TABLE) else ("X", 12.0)
            atoms.append({"id": f"{sym}{i + 1}", "symbol": sym, "Z": z, "mass": m, "pos": ap[i * 3:i * 3 + 3]})
    lattice = lattice_from_vectors(ds["/lattice/vectors"][1][0:3], ds["/lattice/vectors"][1][3:6], ds["/lattice/vectors"][1][6:9]) if "/lattice/vectors" in ds else None
    for name, (_, vals) in ds.items():
        if name.startswith("/fields/"):
            fields.append({"name": name[8:], "type": "scalar", "location": "point", "components": 1, "data": vals})
    return validate_scene_document(UlgSceneDocument(format="hdf5", atoms=atoms, particles=particles, lattice=lattice, fields=fields, metadata={"hdf5SuperblockVersion": ver, "datasetNames": list(ds.keys())}), lim)


# ============================================================================
# 11C. OpenVDB Sparse 5-4-3 Tree (.vdb)
# ============================================================================

OPENVDB_MAGIC = b" BDV\x00\x00\x00\x00"


def export_openvdb(doc: UlgSceneDocument, background: float = 0.0) -> bytes:
    validate_scene_document(doc)
    grid = doc.voxels[0]
    nx, ny, nz = grid["dims"]
    origin = grid.get("origin", [0.0, 0.0, 0.0])
    pitch = float(grid.get("pitch", 1.0))

    i5_map: Dict[Tuple[int, int, int], Dict[Tuple[int, int, int], Dict[Tuple[int, int, int], Tuple[bytearray, List[float]]]]] = {}
    vals = grid.get("values", [])
    for iz in range(nz):
        for iy in range(ny):
            for ix in range(nx):
                v = float(vals[(iz * ny + iy) * nx + ix])
                if v != background and v != 0.0:
                    k5 = ((ix // 4096) * 4096, (iy // 4096) * 4096, (iz // 4096) * 4096)
                    k4 = ((ix // 128) * 128, (iy // 128) * 128, (iz // 128) * 128)
                    kl = ((ix // 8) * 8, (iy // 8) * 8, (iz // 8) * 8)
                    leaf = i5_map.setdefault(k5, {}).setdefault(k4, {}).setdefault(kl, (bytearray(64), [0.0] * 512))
                    idx = ((ix - kl[0]) << 6) | ((iy - kl[1]) << 3) | (iz - kl[2])
                    leaf[0][idx >> 3] |= (1 << (idx & 7))
                    leaf[1][idx] = v

    out = bytearray()
    out.extend(OPENVDB_MAGIC)
    out.extend(struct.pack("<IIIB", 224, 11, 0, 1))
    out.extend(b"00000000-0000-4000-8000-000000000001")
    out.extend(struct.pack("<II", 0, 1))

    def push_str(s: str) -> None:
        b = s.encode("utf-8")
        out.extend(struct.pack("<I", len(b)) + b)

    push_str(grid.get("name", "density"))
    push_str("Tree_float_5_4_3")
    out.extend(struct.pack("<df3d3I", pitch, background, origin[0], origin[1], origin[2], nx, ny, nz))
    out.extend(struct.pack("<I", len(i5_map)))
    for k5, n4_map in i5_map.items():
        out.extend(struct.pack("<3iI", *k5, len(n4_map)))
        for k4, leaves in n4_map.items():
            out.extend(struct.pack("<3iI", *k4, len(leaves)))
            for kl, (mask, lvals) in leaves.items():
                out.extend(struct.pack("<3i", *kl))
                out.extend(mask)
                active = [lvals[bit] for bit in range(512) if mask[bit >> 3] & (1 << (bit & 7))]
                out.extend(struct.pack(f"<{len(active)}f", *active))
    return bytes(out)


def parse_openvdb(data: bytes, limits: Optional[Dict[str, int]] = None) -> UlgSceneDocument:
    lim = _resolve_limits(limits)
    raw = _ensure_bytes(data, lim, "OpenVDB")
    if len(raw) < 65 or raw[:8] != OPENVDB_MAGIC:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", "Invalid OpenVDB magic header")
    off = 8

    def unpack(fmt: str) -> Tuple[Any, ...]:
        nonlocal off
        sz = struct.calcsize(fmt)
        if off + sz > len(raw):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", "OpenVDB unexpected EOF")
        res = struct.unpack_from(fmt, raw, off)
        off += sz
        return res

    def read_str() -> str:
        nonlocal off
        ln = unpack("<I")[0]
        if off + ln > len(raw):
            raise UlgIoError("ULG_IO_BOUNDS_ERROR", "OpenVDB string EOF")
        s = raw[off:off + ln].decode("utf-8")
        off += ln
        return s

    file_ver, lib_maj, lib_min = unpack("<III")
    off += 1 + 36
    meta_cnt, grid_cnt = unpack("<II")
    if meta_cnt != 0 or grid_cnt == 0 or grid_cnt > 1024:
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Invalid OpenVDB header counts (meta={meta_cnt}, grids={grid_cnt})")

    voxels = []
    cumulative_voxels = 0
    max_vox = lim["max_voxels"]
    for _ in range(grid_cnt):
        name = read_str()
        gtype = read_str()
        if "5_4_3" not in gtype:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unsupported OpenVDB topology {gtype}")
        pitch, bg, ox, oy, oz, nx, ny, nz = unpack("<df3d3I")
        if not (math.isfinite(pitch) and pitch > 0.0):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"OpenVDB pitch must be finite and > 0, got {pitch}")
        if not (math.isfinite(bg) and math.isfinite(ox) and math.isfinite(oy) and math.isfinite(oz)):
            raise UlgIoError("ULG_IO_NON_FINITE", "OpenVDB non-finite background or origin")
        if nx == 0 or ny == 0 or nz == 0:
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"OpenVDB dimensions must be > 0, got [{nx}, {ny}, {nz}]")
        if nx > max_vox or ny > max_vox or nz > max_vox or nx * ny > max_vox:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", "OpenVDB grid dimensions exceed max_voxels")
        total_vox = nx * ny * nz
        if total_vox > max_vox or cumulative_voxels + total_vox > max_vox:
            raise UlgIoError("ULG_IO_LIMIT_EXCEEDED", f"OpenVDB cumulative voxel count exceeds max_voxels ({max_vox})")
        cumulative_voxels += total_vox
        vals = [bg] * total_vox
        leaves = []
        n5_cnt = unpack("<I")[0]
        for _ in range(n5_cnt):
            _o5 = unpack("<3i")
            n4_cnt = unpack("<I")[0]
            for _ in range(n4_cnt):
                _o4 = unpack("<3i")
                l_cnt = unpack("<I")[0]
                for _ in range(l_cnt):
                    lo = list(unpack("<3i"))
                    if off + 64 > len(raw):
                        raise UlgIoError("ULG_IO_BOUNDS_ERROR", "OpenVDB leaf mask truncated")
                    mask = raw[off:off + 64]
                    off += 64
                    active_bits = [b for b in range(512) if mask[b >> 3] & (1 << (b & 7))]
                    active_vals = unpack(f"<{len(active_bits)}f") if active_bits else ()
                    for bit, fv in zip(active_bits, active_vals):
                        if not math.isfinite(fv):
                            raise UlgIoError("ULG_IO_NON_FINITE", "Non-finite OpenVDB voxel")
                        ix, iy, iz = lo[0] + (bit >> 6), lo[1] + ((bit >> 3) & 7), lo[2] + (bit & 7)
                        if 0 <= ix < nx and 0 <= iy < ny and 0 <= iz < nz:
                            vals[(iz * ny + iy) * nx + ix] = fv
                    leaves.append({"origin": lo, "activeCount": len(active_bits)})
        voxels.append({"name": name, "gridType": gtype, "dims": [nx, ny, nz], "origin": [ox, oy, oz], "pitch": pitch, "background": bg, "sparseLeaves": leaves, "values": vals})
    return validate_scene_document(UlgSceneDocument(format="openvdb", voxels=voxels, metadata={"fileVersion": file_ver, "libMajor": lib_maj, "libMinor": lib_min}), lim)


# ============================================================================
# Format Detection & Canonical ulg.world.v2 Ingestion
# ============================================================================


def detect_format(data: Union[str, bytes], filename: str = "") -> str:
    base = filename.lower().split("/")[-1]
    if isinstance(data, (bytes, bytearray, memoryview)):
        raw = bytes(data)
        if raw.startswith(HDF5_MAGIC):
            return "hdf5"
        if raw.startswith(OPENVDB_MAGIC):
            return "openvdb"
        if raw[:4] == b"glTF":
            return "gltf"
        if raw.startswith(b"%SEMI-OASIS\r\n"):
            return "oasis"
        if len(raw) >= 4 and raw[:4] == b"\x00\x06\x00\x02":
            return "gdsii"
        if len(raw) >= 84 and 84 + struct.unpack_from("<I", raw, 80)[0] * 50 == len(raw):
            return "stl"
        head = raw[:4096].decode("utf-8", errors="replace").lstrip()
    else:
        head = data[:4096].lstrip()

    if head.startswith("#usda"):
        return "usda"
    if head.startswith("ISO-10303-21;"):
        return "step"
    if head.startswith("# vtk DataFile Version"):
        return "vtk-legacy"
    if "<VTKFile" in head:
        return "vti" if "ImageData" in head else "vtu"
    if "<robot" in head:
        return "urdf"
    if "<mujoco" in head:
        return "mjcf"
    if head.startswith("{") and '"asset"' in head and '"meshes"' in head:
        return "gltf"
    if re.search(r"^solid\b", head, re.M) and "facet normal" in head:
        return "stl"
    if "_atom_site.Cartn_x" in head or "_cell.length_a" in head:
        return "mmcif"
    if "_atom_site_fract_x" in head or "_cell_length_a" in head:
        return "cif"
    if re.search(r"^(?:ATOM  |HETATM|CRYST1)", head, re.M):
        return "pdb"
    if "V2000" in head and "M  END" in head:
        return "sdf"
    if re.search(r"^(?:species|reactions|phases):", head, re.M):
        return "cantera-yaml"
    if re.search(r"^(?:ELEMENTS|SPECIES|REACTIONS|THERMO)(?:\s|$)", head, re.M | re.I):
        return "chemkin"
    if re.search(r"^(?:MACRO|DATABASE\s+MICRONS|UNITS\s+DISTANCE\s+MICRONS)", head, re.M | re.I):
        return "lef-def"
    for suffix, fmt in (
        (".cif", "cif"), (".mmcif", "mmcif"), (".poscar", "poscar"), (".vasp", "poscar"),
        (".extxyz", "xyz"), (".xyz", "xyz"), (".pdb", "pdb"), (".sdf", "sdf"), (".mol", "sdf"),
        (".smi", "smiles"), (".cki", "chemkin"), (".yaml", "cantera-yaml"), (".gds", "gdsii"),
        (".lef", "lef-def"), (".step", "step"), (".stl", "stl"), (".gltf", "gltf"), (".glb", "gltf"),
        (".urdf", "urdf"), (".mjcf", "mjcf"), (".usda", "usda"), (".vtk", "vtk-legacy"),
        (".vtu", "vtu"), (".vti", "vti"), (".h5", "hdf5"), (".vdb", "openvdb"),
    ):
        if base.endswith(suffix):
            return fmt
    if base in ("poscar", "contcar"):
        return "poscar"
    raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Unable to detect format (filename={filename!r})")


def ingest_to_ulg_world_state(
    doc: UlgSceneDocument,
    atom_length_scale_m: float = ANGSTROM_TO_M,
    default_temperature_k: float = 300.0,
) -> Dict[str, Any]:
    validate_scene_document(doc)
    scale = _parse_float(atom_length_scale_m, "atom_length_scale_m")
    if not (scale > 0.0):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"atom_length_scale_m must be > 0, got {scale}")
    def_t = _parse_float(default_temperature_k, "default_temperature_k")
    if not (def_t > 0.0):
        raise UlgIoError("ULG_IO_INVALID_FORMAT", f"default_temperature_k must be > 0, got {def_t}")
    pos_x, pos_y, pos_z, vel_x, vel_y, vel_z, mass, temp, enthalpy, J_arr, mat_id = ([] for _ in range(11))
    mat_table: Dict[str, int] = {}

    def get_mid(name: str) -> int:
        return mat_table.setdefault(str(name or "default"), len(mat_table))

    for p in doc.particles:
        pm = _parse_float(p["mass"], "particle.mass")
        if not (pm > 0.0):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Particle mass must be > 0, got {pm}")
        pt = _parse_float(p.get("temperatureK", def_t), "particle.temperatureK")
        if not (pt > 0.0):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Particle temperatureK must be > 0, got {pt}")
        pos_x.append(p["pos"][0]); pos_y.append(p["pos"][1]); pos_z.append(p["pos"][2])
        v = p.get("vel", [0.0, 0.0, 0.0])
        vel_x.append(v[0]); vel_y.append(v[1]); vel_z.append(v[2])
        mass.append(pm)
        temp.append(pt)
        enthalpy.append(0.0)
        J_arr.append(1.0)
        mat_id.append(int(p["materialId"]) if "materialId" in p else get_mid(p.get("material", "default")))

    for a in doc.atoms:
        am = _parse_float(a.get("mass", 12.0), "atom.mass")
        if not (am > 0.0):
            raise UlgIoError("ULG_IO_INVALID_FORMAT", f"Atom mass must be > 0, got {am}")
        pos_x.append(a["pos"][0] * scale)
        pos_y.append(a["pos"][1] * scale)
        pos_z.append(a["pos"][2] * scale)
        v = a.get("vel", [0.0, 0.0, 0.0])
        vel_x.append(v[0] * scale)
        vel_y.append(v[1] * scale)
        vel_z.append(v[2] * scale)
        mass.append(am * AMU_TO_KG)
        temp.append(def_t)
        enthalpy.append(0.0)
        J_arr.append(1.0)
        mat_id.append(get_mid(a["symbol"]))

    return {
        "schema": ULG_WORLD_V2_SCHEMA,
        "sourceFormat": doc.format,
        "particleCount": len(mass),
        "soa": {
            "posX": pos_x, "posY": pos_y, "posZ": pos_z,
            "velX": vel_x, "velY": vel_y, "velZ": vel_z,
            "mass": mass, "enthalpy": enthalpy, "temperature": temp, "J": J_arr, "materialId": mat_id,
        },
        "materials": [{"id": mid, "name": name} for name, mid in mat_table.items()],
        "lattice": doc.lattice,
        "bonds": doc.bonds,
        "species": doc.species,
        "reactions": doc.reactions,
        "meshes": doc.meshes,
        "articulations": doc.articulations,
        "voxels": doc.voxels,
        "fields": doc.fields,
        "conservation": {
            "totalMassKg": sum(mass),
            "momentumXyz": [
                sum(m * vx for m, vx in zip(mass, vel_x)),
                sum(m * vy for m, vy in zip(mass, vel_y)),
                sum(m * vz for m, vz in zip(mass, vel_z)),
            ],
        },
        "metadata": doc.metadata,
    }

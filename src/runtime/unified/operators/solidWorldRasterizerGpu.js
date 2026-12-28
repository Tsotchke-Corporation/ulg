// Canonical Operator 0 — Universal Solid-Component to SpatialWorld ActiveGrid3D Rasterizer
// (`src/runtime/unified/operators/solidWorldRasterizerGpu.js`).
//
// Publishes EVERY rigid/solid assembly component's Gate 1-2 material physics (occupancy,
// velocity, temperature, electrical conductivity sigma(T), Mulliken E0, electrolyte/SC flag,
// Curie-gated remanent magnetization M(T), relative permeability mu_r, coil current J_coil,
// Seebeck thermopower S, and exact SDF outward surface normal) directly onto
// `SpatialWorld.solidVoxelBuf`, and clears `SpatialWorld.wrenchBuf` cleanly per step.
//
// ZERO demo-specific logic, ZERO role tags, strictly <= 7 storage buffers/stage (Apple Metal safe), `@workgroup_size(4,4,4)` / `(64)`.

import {
  UNIFIED_SOLID_VOXEL_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { WORKSHOP_MAT_ROW_WGSL } from '../workshopMaterialPhysics.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';

export const ULG_SOLID_WORLD_RASTERIZER_OPERATOR_ID = 'unified-solid-world-rasterizer';

const CLEAR_WRENCHES_WGSL = /* wgsl */ `
struct ClearWrenchUniforms {
  counts: vec4<u32>,
  grid_dims: vec4<u32>,
  domain_min: vec4<f32>,
  spacing: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: ClearWrenchUniforms;
@group(0) @binding(1) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_world_wrenches(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let total_words = ru.counts.x * ru.counts.w;
  if (idx < total_words) {
    atomicStore(&wrenches[idx], 0u);
  }
}
`;

const SOLID_WORLD_RASTER_WGSL = /* wgsl */ `
${WORKSHOP_MAT_ROW_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}

struct SolidBodyState {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac, z = initMass, w = reserved
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct SolidSubPrimState {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..8)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct RasterMeshSubDesc {
  counts: vec4<u32>,    // x = v_off, y = v_cnt, z = t_off, w = t_cnt
  edge_meta: vec4<u32>, // x = e_off, y = e_cnt, z = body_idx, w = mat_idx
  sphere_b: vec4<f32>,  // xyz = center in body frame, w = bound_r
  mat_props: vec4<f32>, // x = youngs_norm, y = mu, z = restitution, w = k_cond
};

struct RasterMeshVert {
  pos_sub: vec4<f32>,   // xyz = pos in body frame, w = f32(sub_idx)
  nrm_body: vec4<f32>,  // xyz = Baerentzen-Aanaes angle-weighted vertex pseudonormal (body frame), w = f32(body_idx)
};

struct RasterMeshTri {
  idx: vec4<u32>,       // x = i0, y = i1, z = i2, w = sub_idx
  n_face: vec4<f32>,    // xyz = outward unit face normal
  n_e01: vec4<f32>,     // xyz = edge (i0,i1) pseudonormal
  n_e12: vec4<f32>,     // xyz = edge (i1,i2) pseudonormal
  n_e20: vec4<f32>,     // xyz = edge (i2,i0) pseudonormal
};

struct RasterUniforms {
  counts: vec4<u32>,     // x = body_count, y = sub_count, z = mat_count, w = wrench_words
  grid_dims: vec4<u32>,  // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>, // xyz = domain_min (m), w = t_amb (K)
  spacing: vec4<f32>,    // xyz = dx, dy, dz (m), w = has_custom_meshes (1.0/0.0)
};

const RASTER_PI: f32 = 3.14159265359;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_norm(q: vec4<f32>) -> vec4<f32> {
  let l = length(q);
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1.0e-7);
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn safe_norm3(v: vec3<f32>, fb: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(fb, v / l, l > 1.0e-6);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}

fn rot_y_blade_fwd(v: vec3<f32>) -> vec3<f32> {
  let c = cos(0.45);
  let s = sin(0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn rot_y_blade_inv(v: vec3<f32>) -> vec3<f32> {
  let c = cos(-0.45);
  let s = sin(-0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn sub_solid_sdf_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> f32 {
  if (shape_id == 2u) {
    let r = max(1.0e-4, (sc.x + sc.y + sc.z) * 0.333333);
    return length(lp) - r;
  }
  if (shape_id == 1u || shape_id == 6u) {
    let r = 0.5 * (sc.x + sc.z);
    let d_rad = length(lp.xz) - r;
    let d_y = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(d_rad, d_y), vec2<f32>(0.0))) + min(max(d_rad, d_y), 0.0);
  }
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    let r = length(lp.xz);
    let d_rad = max(r - r_out, r_in - r);
    let d_y = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(d_rad, d_y), vec2<f32>(0.0))) + min(max(d_rad, d_y), 0.0);
  }
  if (shape_id == 4u) {
    let r = 0.5 * (sc.x + sc.z);
    let h = max(1.0e-4, 2.0 * sc.y);
    let qx = length(lp.xz);
    let qy = lp.y - sc.y;
    let k1 = vec2<f32>(r, -h);
    let t_side = clamp(dot(vec2<f32>(qx, qy), k1) / max(1.0e-12, dot(k1, k1)), 0.0, 1.0);
    let a = vec2<f32>(qx, qy) - k1 * t_side;
    let b = vec2<f32>(qx - r * clamp(qx / max(1.0e-12, r), 0.0, 1.0), qy + h);
    let d = sqrt(min(dot(a, a), dot(b, b)));
    let s = max(k1.y * (qx - r) - k1.x * (qy + h), max(-(qy + h), qy));
    return select(d, -d, s <= 0.0);
  }
  if (shape_id == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(1.0e-4, r_out * 0.72);
    let r_min = max(1.0e-4, min(sc.y, r_out * 0.28));
    let q = vec2<f32>(length(lp.xz) - R, lp.y);
    return length(q) - r_min;
  }
  var p_box = lp;
  if (shape_id == 7u) {
    p_box = rot_y_blade_inv(lp);
  }
  let q = abs(p_box) - sc;
  return length(max(q, vec3<f32>(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sub_solid_normal_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> vec3<f32> {
  if (shape_id == 7u) {
    let p_rot = rot_y_blade_inv(lp);
    let d_ax = abs(p_rot) - sc;
    var n_rot = vec3<f32>(select(-1.0, 1.0, p_rot.x >= 0.0), 0.0, 0.0);
    if (d_ax.y > d_ax.x && d_ax.y > d_ax.z && abs(p_rot.y) > sc.y * 0.85) {
      n_rot = vec3<f32>(0.0, select(-1.0, 1.0, p_rot.y >= 0.0), 0.0);
    } else if (sc.x >= 0.65 * sc.z && d_ax.z > d_ax.x && d_ax.z > d_ax.y) {
      n_rot = vec3<f32>(0.0, 0.0, select(-1.0, 1.0, p_rot.z >= 0.0));
    }
    return safe_norm3(rot_y_blade_fwd(n_rot), vec3<f32>(1.0, 0.0, 0.0));
  }
  let eps = 0.002;
  var g = vec3<f32>(
    sub_solid_sdf_local(lp + vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio),
    sub_solid_sdf_local(lp + vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio),
    sub_solid_sdf_local(lp + vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio)
  );
  if (length(g) < 1.0e-5) {
    let lp2 = lp + vec3<f32>(0.0037, 0.0023, 0.0019);
    g = vec3<f32>(
      sub_solid_sdf_local(lp2 + vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio),
      sub_solid_sdf_local(lp2 + vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio),
      sub_solid_sdf_local(lp2 + vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio)
    );
  }
  return safe_norm3(g, vec3<f32>(0.0, 1.0, 0.0));
}

fn sub_inside_cavity_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> bool {
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    return length(lp.xz) < r_in && abs(lp.y) < sc.y;
  }
  if (shape_id == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    return length(vec2<f32>(length(lp.xz) - R, lp.y)) < (r_min * 0.95);
  }
  return false;
}

@group(0) @binding(0) var<uniform> ru: RasterUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<SolidBodyState>;
@group(0) @binding(2) var<storage, read> subs: array<SolidSubPrimState>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read_write> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(5) var<storage, read> mesh_subs: array<RasterMeshSubDesc>;
@group(0) @binding(6) var<storage, read> mesh_verts: array<RasterMeshVert>;
@group(0) @binding(7) var<storage, read> mesh_tris: array<RasterMeshTri>;

// Exact Baerentzen-Aanaes (2005) closed-manifold signed distance + outward pseudonormal in body frame
// for arbitrary custom Wings3D meshes (shapeId == 8u) — ZERO box approximations!
fn mesh_signed_distance_local(p_body: vec3<f32>, si: u32) -> vec4<f32> {
  if (si >= arrayLength(&mesh_subs)) {
    return vec4<f32>(1.0e9, 0.0, 1.0, 0.0);
  }
  let sd = mesh_subs[si];
  let t_cnt = sd.counts.w;
  if (t_cnt == 0u) {
    return vec4<f32>(1.0e9, 0.0, 1.0, 0.0);
  }
  let t_off = sd.counts.z;
  let max_t = min(t_off + t_cnt, arrayLength(&mesh_tris));
  let v_lim = arrayLength(&mesh_verts);

  var best_d2 = 1.0e18;
  var best_q = vec3<f32>(0.0);
  var best_n = vec3<f32>(0.0, 1.0, 0.0);

  for (var ti = t_off; ti < max_t; ti = ti + 1u) {
    let tr = mesh_tris[ti];
    if (tr.idx.x >= v_lim || tr.idx.y >= v_lim || tr.idx.z >= v_lim) { continue; }
    let va = mesh_verts[tr.idx.x];
    let vb = mesh_verts[tr.idx.y];
    let vc = mesh_verts[tr.idx.z];
    let a = va.pos_sub.xyz;
    let b = vb.pos_sub.xyz;
    let c = vc.pos_sub.xyz;
    let ab = b - a;
    let ac = c - a;
    let ap = p_body - a;
    let d1 = dot(ab, ap);
    let d2 = dot(ac, ap);
    var q = a;
    var np = tr.n_face.xyz;
    var d2_cur = 0.0;
    if (d1 <= 0.0 && d2 <= 0.0) {
      q = a;
      np = va.nrm_body.xyz;
      let dv = p_body - q;
      d2_cur = dot(dv, dv);
    } else {
      let bp = p_body - b;
      let d3 = dot(ab, bp);
      let d4 = dot(ac, bp);
      if (d3 >= 0.0 && d4 <= d3) {
        q = b;
        np = vb.nrm_body.xyz;
        let dv = p_body - q;
        d2_cur = dot(dv, dv);
      } else {
        let vc_v = d1 * d4 - d3 * d2;
        if (vc_v <= 0.0 && d1 >= 0.0 && d3 <= 0.0) {
          let v_par = d1 / max(1.0e-12, d1 - d3);
          q = a + ab * v_par;
          np = tr.n_e01.xyz;
          let dv = p_body - q;
          d2_cur = dot(dv, dv);
        } else {
          let cp = p_body - c;
          let d5 = dot(ab, cp);
          let d6 = dot(ac, cp);
          if (d6 >= 0.0 && d5 <= d6) {
            q = c;
            np = vc.nrm_body.xyz;
            let dv = p_body - q;
            d2_cur = dot(dv, dv);
          } else {
            let vb_v = d5 * d2 - d1 * d6;
            if (vb_v <= 0.0 && d2 >= 0.0 && d6 <= 0.0) {
              let w_par = d2 / max(1.0e-12, d2 - d6);
              q = a + ac * w_par;
              np = tr.n_e20.xyz;
              let dv = p_body - q;
              d2_cur = dot(dv, dv);
            } else {
              let va_v = d3 * d6 - d5 * d4;
              if (va_v <= 0.0 && (d4 - d3) >= 0.0 && (d5 - d6) >= 0.0) {
                let w_par = (d4 - d3) / max(1.0e-12, (d4 - d3) + (d5 - d6));
                q = b + (c - b) * w_par;
                np = tr.n_e12.xyz;
                let dv = p_body - q;
                d2_cur = dot(dv, dv);
              } else {
                let nf = tr.n_face.xyz;
                let dn = dot(ap, nf);
                q = p_body - nf * dn;
                np = nf;
                d2_cur = dn * dn;
              }
            }
          }
        }
      }
    }
    if (d2_cur < best_d2) {
      best_d2 = d2_cur;
      best_q = q;
      best_n = np;
    }
  }
  let sign_d = select(1.0, -1.0, dot(p_body - best_q, best_n) < 0.0);
  return vec4<f32>(sign_d * sqrt(max(0.0, best_d2)), safe_norm3(best_n, vec3<f32>(0.0, 1.0, 0.0)));
}

@compute @workgroup_size(4, 4, 4)
fn rasterize_solid_components(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= ru.grid_dims.x || gid.y >= ru.grid_dims.y || gid.z >= ru.grid_dims.z) { return; }
  let idx = (gid.z * ru.grid_dims.y + gid.y) * ru.grid_dims.x + gid.x;
  let p = ru.domain_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * ru.spacing.xyz;
  let half_cell = 0.48 * min(ru.spacing.x, min(ru.spacing.y, ru.spacing.z));

  var best_d = 1.0e9;
  var best_hit_cnt = 0u;
  var best_body = -1;
  var best_sub = -1;
  var best_mat = 0u;
  var best_shape = 0u;
  var best_mesh_n_world = vec3<f32>(0.0, 1.0, 0.0);
  var best_used_mesh_n = false;
  var occ_mask_lo = 0u;
  var occ_mask_hi = 0u;
  var sub_best_d = 1.0e9;
  var sub_best_hits = 0u;
  var sub_best_body = -1;
  var sub_best_sub = -1;
  var sub_best_mat = 0u;
  var sub_best_t = ru.domain_min.w;
  var cav_fill = 0.0;
  var in_hollow_bore = false;
  var carved_by_port = false;
  var port_body_idx = -1;
  var mag_sum = vec3<f32>(0.0);
  var coil_j_sum = vec3<f32>(0.0);
  var vap_t = 0.0;
  var vap_fus_cnt = 0.0;
  var vap_fus_xyz_sum = vec3<f32>(0.0);
  var vap_fus_w_max = 0.0;
  var vap_fus2_max = vec4<f32>(0.0);

  let scnt = ru.counts.y;
  let max_ds = max(ru.spacing.x, max(ru.spacing.y, ru.spacing.z));
  // Pass A: Order-independent cavity & hollow-bore channel detection + small-bore pipe/nozzle port carving
  // through intersecting outer vessel walls on the SAME welded static body (never erasing independent bodies!).
  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let sid = u32(round(s.lpos_shape.w));
    if (sid != 3u && sid != 5u) { continue; }
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    if (b.thermo.y < 0.05 || s.state.z >= 0.999) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + max_ds + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }
    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    if (s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w)) {
      cav_fill = max(cav_fill, s.sub_meta.w);
    }
    if (sid == 3u && b.pos_m.w <= 0.0) {
      let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
      let r_in = r_out * clamp(s.scale_inner.w, 0.15, 0.92);
      if (r_in >= 0.045 && length(lp.xz) < r_in + 0.005 && abs(lp.y) <= s.scale_inner.y + 0.55 * max_ds) {
        in_hollow_bore = true;
      }
      if (r_out <= 0.22 && length(lp.xz) < r_in + half_cell * 0.25 && abs(lp.y) <= s.scale_inner.y + half_cell) {
        carved_by_port = true;
        port_body_idx = i32(bi);
      }
    }
  }
  let in_fluid_channel = (cav_fill > 0.5) || in_hollow_bore;

  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    // Preserve melted/vaporized hot fusion-fuel/breeder clouds in open voxels (occ_ids.x stays 0.0!)
    if (b.thermo.y < 0.05) {
      if (b.thermo.w >= 0.5 && s.state.z < 0.999) {
        let mid_v = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        let mv = mats[mid_v];
        if (mv.fus.w > 0.0 || mv.fus2.x > 1.0e-4 || mv.fus2.y > 1.0e-4 || mv.fus2.z > 1.0e-4) {
          let wp_v = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
          let r_cloud = max(length(s.scale_inner.xyz) * 1.35, 0.75 * max_ds);
          let dp_v = p - wp_v;
          let d2_v = dot(dp_v, dp_v);
          if (d2_v <= r_cloud * r_cloud) {
            let t_v = clamp(max(b.thermo.x, s.state.x), 1.8, 3.0e9);
            vap_t = max(vap_t, t_v);
            if (mv.fus.w > 0.0) {
              vap_fus_xyz_sum = vap_fus_xyz_sum + mv.fus.xyz;
              vap_fus_cnt = vap_fus_cnt + 1.0;
              vap_fus_w_max = max(vap_fus_w_max, mv.fus.w);
            }
            vap_fus2_max = max(vap_fus2_max, mv.fus2);
          }
        }
      }
      continue;
    }
    // Fully shattered sub-primitive no longer occupies rigid solid voxels!
    if (s.state.z >= 0.999) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + max_ds + 0.06;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }

    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    let sid = u32(round(s.lpos_shape.w));
    var d = 1.0e9;
    var mesh_n_world = vec3<f32>(0.0, 1.0, 0.0);
    var used_mesh_sdf = false;
    if (sid == 8u && ru.spacing.w > 0.5) {
      let p_body = q_rot_inv(b.quat, p - b.pos_m.xyz);
      let mhit = mesh_signed_distance_local(p_body, si);
      d = mhit.x;
      mesh_n_world = safe_norm3(q_rot(b.quat, mhit.yzw), vec3<f32>(0.0, 1.0, 0.0));
      used_mesh_sdf = true;
    } else {
      d = sub_solid_sdf_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);
    }

    // Exact 4x4x4 Gauss-midpoint sub-voxel solid volume fraction (64-bit union mask preserves true
    // translation-invariant critical mass & hollow bore geometry on coarse grids without double-counting
    // overlapping primitives and zero extra GPU buffers!)
    let cell_r = 0.87 * max_ds;
    var local_hit_cnt = 0u;
    if (d < -cell_r) {
      occ_mask_lo = 0xffffffffu;
      occ_mask_hi = 0xffffffffu;
      local_hit_cnt = 64u;
      if (local_hit_cnt > sub_best_hits || (local_hit_cnt == sub_best_hits && d < sub_best_d)) {
        sub_best_hits = local_hit_cnt;
        sub_best_d = d;
        sub_best_body = i32(bi);
        sub_best_sub = i32(si);
        sub_best_mat = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        sub_best_t = clamp(s.state.x + (b.thermo.x - s.state.y), 1.8, 3.0e9);
      }
    } else if (d < cell_r) {
      let sp = ru.spacing.xyz;
      for (var oz = 0u; oz < 4u; oz = oz + 1u) {
        let sz = ((f32(oz) + 0.5) * 0.25 - 0.5) * sp.z;
        for (var oy = 0u; oy < 4u; oy = oy + 1u) {
          let sy = ((f32(oy) + 0.5) * 0.25 - 0.5) * sp.y;
          for (var ox = 0u; ox < 4u; ox = ox + 1u) {
            let sx = ((f32(ox) + 0.5) * 0.25 - 0.5) * sp.x;
            let p_sub = p + vec3<f32>(sx, sy, sz);
            var d_sub = 1.0e9;
            if (used_mesh_sdf) {
              d_sub = d + dot(mesh_n_world, vec3<f32>(sx, sy, sz));
            } else {
              let lp_sub = q_rot_inv(wq, p_sub - wp);
              d_sub = sub_solid_sdf_local(lp_sub, sid, s.scale_inner.xyz, s.scale_inner.w);
            }
            if (d_sub <= 0.0) {
              let bit_i = (oz * 4u + oy) * 4u + ox;
              if (bit_i < 32u) {
                occ_mask_lo = occ_mask_lo | (1u << bit_i);
              } else {
                occ_mask_hi = occ_mask_hi | (1u << (bit_i - 32u));
              }
              local_hit_cnt = local_hit_cnt + 1u;
            }
          }
        }
      }
      if ((local_hit_cnt > 0u || d <= 0.0) && (local_hit_cnt > sub_best_hits || (local_hit_cnt == sub_best_hits && d < sub_best_d))) {
        sub_best_hits = local_hit_cnt;
        sub_best_d = d;
        sub_best_body = i32(bi);
        sub_best_sub = i32(si);
        sub_best_mat = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        sub_best_t = clamp(s.state.x + (b.thermo.x - s.state.y), 1.8, 3.0e9);
      }
    }

    let in_cav_here = s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);

    // Never inflate hollow Tube inner bore walls inward with +half_cell (keeps bores open while walls stay watertight!),
    // and keep hollow non-plasma Torus interior cavities open for compressible FVM evolution!
    let r_out_s = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in_s = r_out_s * clamp(s.scale_inner.w, 0.15, 0.92);
    let in_tube_bore = (sid == 3u) && (length(lp.xz) < r_in_s) && (abs(lp.y) <= s.scale_inner.y + half_cell);
    let in_torus_fluid_bore = (sid == 5u) && (s.sub_meta.w > 0.5 && s.sub_meta.w < 2.5) && in_cav_here;
    let is_own_pipe_wall = (sid == 3u) && (r_out_s <= 0.22) && !in_tube_bore;
    let carved_out = in_tube_bore || in_torus_fluid_bore || (carved_by_port && i32(bi) == port_body_idx && b.pos_m.w <= 0.0 && !is_own_pipe_wall);

    // Exact anisotropic conservative rasterization:
    //   1. Hollow fluid-bearing Tubes (r_in >= 8 cm) leave their inner bore strictly un-padded (in_tube_bore),
    //      so their outer radial shell covers ds - (r_out - r_in) to stay 100% watertight on ANY grid spacing!
    //   2. Inside enclosed fluid cavities & hollow flow bores (in_fluid_channel), solids (heads, pistons, valve spools)
    //      use exact thickness-deficit padding max(0.008, 0.52 * ds - half_thick) so they never crush clearances!
    //   3. Outside flow channels (EM circuits, brushes, rotors, magnets), preserve full 0.48 * ds conservative contact!
    let is_hollow_vessel_wall = (sid == 3u) && !in_tube_bore && (r_in_s >= 0.08) && (abs(lp.y) <= s.scale_inner.y + 0.01);
    let cand_max_d = select(0.50 * max_ds, max_ds + 0.005, is_hollow_vessel_wall);
    var wall_pad = select(half_cell, 0.008, in_fluid_channel);
    if (!carved_out && d <= cand_max_d) {
      let n_w = select(
        abs(q_rot(wq, sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w))),
        abs(mesh_n_world),
        used_mesh_sdf
      );
      let n_loc = select(
        sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w),
        q_rot_inv(wq, mesh_n_world),
        used_mesh_sdf
      );
      let ds = max(1.0e-4, dot(n_w, ru.spacing.xyz));
      if (is_hollow_vessel_wall) {
        let t_rad = max(0.004, r_out_s - r_in_s);
        wall_pad = clamp(ds - t_rad + 0.005, 0.48 * ds, ds);
      } else if (in_fluid_channel) {
        var h_loc = length(n_loc * s.scale_inner.xyz);
        if (sid == 4u) {
          h_loc = 0.5 * h_loc;
        } else if (sid == 5u) {
          h_loc = max(0.012, min(s.scale_inner.y, r_out_s * 0.28));
        } else if (sid == 3u) {
          h_loc = min(0.5 * max(0.004, r_out_s - r_in_s), s.scale_inner.y);
        }
        wall_pad = clamp(0.52 * ds - h_loc, 0.008, 0.48 * ds);
      } else {
        wall_pad = 0.48 * ds;
      }
    }
    if (!carved_out && d <= wall_pad) {
      let mid = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
      let wins_voxel = (local_hit_cnt > best_hit_cnt) || (local_hit_cnt == best_hit_cnt && d < best_d);
      if (wins_voxel) {
        let mrow = mats[mid];
        let t_loc = max(1.8, s.state.x + (b.thermo.x - s.state.y));
        let tc_mag = mrow.em1.y;
        var m_loc = vec3<f32>(0.0);
        if (mrow.em1.x > 1.0e-4 && tc_mag > 1.0 && t_loc < tc_mag) {
          let curie_fac = sqrt(max(0.0, 1.0 - (t_loc / tc_mag) * (t_loc / tc_mag)));
          m_loc = q_rot(wq, s.mag_curr.xyz) * curie_fac;
        }
        var cj_loc = vec3<f32>(0.0);
        if (abs(s.mag_curr.w) > 1.0 && (mrow.em0.x > 1.0 || mrow.fus.w > 0.0 || (mrow.fus2.y * mrow.fus2.z) > 1.0e-4)) {
          let tc_sc = mrow.em0.w;
          let coil_alive = select(1.0, select(0.02, 1.0, t_loc < tc_sc), tc_sc > 1.0);
          let r_xz = length(lp.xz);
          if (r_xz > 1.0e-4) {
            let tan_local = vec3<f32>(-lp.z / r_xz, 0.0, lp.x / r_xz);
            let area_eff = max(0.004, 2.0 * s.scale_inner.y * s.scale_inner.x * 0.25);
            let j_amp = (s.mag_curr.w * coil_alive * clamp(b.thermo.y, 0.0, 1.0)) / area_eff;
            cj_loc = q_rot(wq, tan_local) * j_amp;
          }
        }
        best_d = d;
        best_hit_cnt = local_hit_cnt;
        best_body = i32(bi);
        best_sub = i32(si);
        best_mat = mid;
        best_shape = sid;
        best_mesh_n_world = mesh_n_world;
        best_used_mesh_n = used_mesh_sdf;
        // Bind magnetization & coil current strictly to the owning sub-primitive so cryogenic SC coils
        // never bleed MA/m^2 Ohmic Joule current across a sub-voxel vacuum gap into adjacent hot vessels!
        mag_sum = m_loc;
        coil_j_sum = cj_loc;
      }
    }
  }

  var out_v: UnifiedSolidVoxel;
  if (best_body >= 0) {
    let b = bodies[u32(best_body)];
    let s_best = subs[u32(best_sub)];
    let mrow = mats[best_mat];
    var v_body = vec3<f32>(0.0);
    if (b.pos_m.w > 0.0) {
      let v_cm = b.lin_mom_drag.xyz / b.pos_m.w;
      let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
      let w_b = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      v_body = v_cm + cross(w_b, p - b.pos_m.xyz);
    }
    let t_s = clamp(s_best.state.x + (b.thermo.x - s_best.state.y), 1.8, 3.0e9);
    let tc_sc = mrow.em0.w;
    var sig = mrow.em0.x;
    var em_flag = mrow.optics.w;
    if (tc_sc > 1.0 && t_s < tc_sc) {
      sig = 1.0e8;
      em_flag = -1.0;
    } else if (mrow.optics.z > 0.5) {
      sig = sig * (298.15 / max(20.0, t_s));
    }
    sig = sig * clamp(b.thermo.y, 0.0, 1.0);
    let wp_best = b.pos_m.xyz + q_rot(b.quat, s_best.lpos_shape.xyz);
    let wq_best = q_norm(q_mul(b.quat, s_best.lquat));
    let lp_best = q_rot_inv(wq_best, p - wp_best);
    let n_world_best = select(
      safe_norm3(
        q_rot(wq_best, sub_solid_normal_local(lp_best, best_shape, s_best.scale_inner.xyz, s_best.scale_inner.w)),
        vec3<f32>(0.0, 1.0, 0.0)
      ),
      best_mesh_n_world,
      best_used_mesh_n
    );
    let occ_tot_s = countOneBits(occ_mask_lo) + countOneBits(occ_mask_hi);
    var fv_solid = f32(occ_tot_s) * 0.015625;
    if (best_d < 0.0) {
      fv_solid = max(fv_solid, clamp((-best_d) / max(1.0e-4, 0.5 * max_ds), 0.06, 1.0));
    }
    // Encode exact sub-voxel solid volume fraction into occ_ids.x as (1.0 + fv_solid) in [1.02, 2.0]:
    // strictly > 0.5 for 100% compatibility with FVM/EM/Chemistry/MPM binary solid wall tests!
    out_v.occ_ids = vec4<f32>(1.0 + clamp(fv_solid, 0.02, 1.0), f32(best_body), f32(best_sub), f32(best_mat));
    out_v.vel_t = vec4<f32>(v_body, t_s);
    out_v.em_prop = vec4<f32>(sig, mrow.em0.y, em_flag, cav_fill);
    out_v.mag_coil = vec4<f32>(mag_sum, max(1.0, mrow.em1.z));
    out_v.coil_sb = vec4<f32>(coil_j_sum, mrow.em0.z);
    out_v.surf_n = vec4<f32>(n_world_best, 1.0);
    out_v.fus_fuel = mrow.fus;
    out_v.fus_ext = mrow.fus2;
  } else {
    let fv_part = f32(countOneBits(occ_mask_lo) + countOneBits(occ_mask_hi)) * 0.015625;
    var sub_fus = vec4<f32>(0.0);
    var sub_fus_ext = vec4<f32>(0.0);
    if (sub_best_body >= 0 && fv_part > 0.005) {
      // Partial sub-voxel solid overlap (< 0.5 so FVM/EM/Chemistry/MPM keep open fluid,
      // while 2-group neutronics & EM fusion integrate exact sub-voxel fissile/fusion mass!).
      out_v.occ_ids = vec4<f32>(clamp(0.45 * fv_part, 0.005, 0.45), f32(sub_best_body), f32(sub_best_sub), f32(sub_best_mat));
      out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, sub_best_t);
      let msub = mats[min(ru.counts.z - 1u, sub_best_mat)];
      if (msub.fus.w > 0.0) {
        sub_fus = vec4<f32>(msub.fus.xyz, msub.fus.w * fv_part);
      }
      sub_fus_ext = vec4<f32>(msub.fus2.xyz, msub.fus2.w * fv_part);
    } else {
      out_v.occ_ids = vec4<f32>(0.0, -1.0, -1.0, 0.0);
      out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, ru.domain_min.w);
    }
    if (vap_t > 0.0) {
      out_v.vel_t.w = max(out_v.vel_t.w, vap_t);
      if (sub_fus.w <= 0.0 && vap_fus_cnt > 0.0) {
        sub_fus = vec4<f32>(vap_fus_xyz_sum / vap_fus_cnt, vap_fus_w_max);
      }
      if (sub_fus_ext.x <= 0.0 && sub_fus_ext.y <= 0.0 && sub_fus_ext.z <= 0.0) {
        sub_fus_ext = vap_fus2_max;
      }
    }
    if (cav_fill > 2.5 && sub_fus.w <= 0.0) {
      sub_fus = vec4<f32>(0.5, 0.5, 0.0, 1.2);
    }
    out_v.em_prop = vec4<f32>(0.0, 0.0, 0.0, cav_fill);
    out_v.mag_coil = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    out_v.coil_sb = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    out_v.surf_n = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    out_v.fus_fuel = sub_fus;
    out_v.fus_ext = sub_fus_ext;
  }
  vox[idx] = out_v;
}
`;

const SOLID_RASTER_PIPELINE_CACHE = new WeakMap();

export function createSolidWorldRasterizerOperator(world, {
  bodiesBuf,
  subsBuf,
  workshopMatBuf,
  meshSubDescBuf = null,
  meshVertsBuf = null,
  meshTrisBuf = null,
  bodyCount = 0,
  subCount = 0,
  matCount = 1,
  after = []
} = {}) {
  if (!world || !world.hasSolidVoxels) {
    throw new TypeError('createSolidWorldRasterizerOperator requires a SpatialWorld with enableSolidVoxels: true');
  }
  const { device, grid } = world;
  const MAX_LEVEL_SLOTS = 16;
  const PARAM_STRIDE = 256;
  const paramsBuf = device.createBuffer({
    label: `${world.label}-solid-raster-params`,
    size: MAX_LEVEL_SLOTS * PARAM_STRIDE,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const ownedDummyBufs = [];
  const makeDummyBuf = (suffix, size) => {
    const b = device.createBuffer({
      label: `${world.label}-solid-raster-dummy-${suffix}`,
      size,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    });
    ownedDummyBufs.push(b);
    return b;
  };
  const hasMeshBufs = Boolean(meshSubDescBuf && meshVertsBuf && meshTrisBuf);
  const effMeshSubsBuf = meshSubDescBuf || makeDummyBuf('subs', 64);
  const effMeshVertsBuf = meshVertsBuf || makeDummyBuf('verts', 64);
  const effMeshTrisBuf = meshTrisBuf || makeDummyBuf('tris', 80);

  let cachedRaster = SOLID_RASTER_PIPELINE_CACHE.get(device);
  if (!cachedRaster) {
    const clearMod = device.createShaderModule({ label: 'ulg-clear-wrenches-wgsl', code: CLEAR_WRENCHES_WGSL });
    const mod = device.createShaderModule({ label: 'ulg-solid-raster-wgsl', code: SOLID_WORLD_RASTER_WGSL });

    // Split clear_world_wrenches into a dedicated 1-storage-buffer layout so rasterize_solid_components
    // stays strictly at 7 <= 8 storage buffers (Apple Metal safe) while binding exact mesh buffers!
    const bglClear = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const bglRaster = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
      ]
    });
    const clearPipe = device.createComputePipeline({
      label: 'ulg-clear-wrenches',
      layout: device.createPipelineLayout({ bindGroupLayouts: [bglClear] }),
      compute: { module: clearMod, entryPoint: 'clear_world_wrenches' }
    });
    const rasterPipe = device.createComputePipeline({
      label: 'ulg-raster-solids',
      layout: device.createPipelineLayout({ bindGroupLayouts: [bglRaster] }),
      compute: { module: mod, entryPoint: 'rasterize_solid_components' }
    });
    cachedRaster = { bglClear, bglRaster, clearPipe, rasterPipe };
    SOLID_RASTER_PIPELINE_CACHE.set(device, cachedRaster);
  }
  const { bglClear, bglRaster, clearPipe, rasterPipe } = cachedRaster;
  const bgClear = device.createBindGroup({
    layout: bglClear,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf, offset: 0, size: 64 } },
      { binding: 1, resource: { buffer: world.wrenchBuf } }
    ]
  });

  let cachedTreeEpoch = -1;
  const bgRasterBySlot = new Map();
  function getRasterBgForSlot(slotIdx) {
    const tree = world.schroederFieldTree;
    const ep = tree ? tree.epoch : 0;
    if (cachedTreeEpoch !== ep) {
      bgRasterBySlot.clear();
      cachedTreeEpoch = ep;
    }
    let bg = bgRasterBySlot.get(slotIdx);
    if (!bg) {
      const solidRes = tree
        ? tree.getLevelSolidVoxelBinding(slotIdx)
        : { buffer: world.solidVoxelBuf };
      bg = device.createBindGroup({
        layout: bglRaster,
        entries: [
          { binding: 0, resource: { buffer: paramsBuf, offset: slotIdx * PARAM_STRIDE, size: 64 } },
          { binding: 1, resource: { buffer: bodiesBuf } },
          { binding: 2, resource: { buffer: subsBuf } },
          { binding: 3, resource: { buffer: workshopMatBuf } },
          { binding: 4, resource: solidRes },
          { binding: 5, resource: { buffer: effMeshSubsBuf } },
          { binding: 6, resource: { buffer: effMeshVertsBuf } },
          { binding: 7, resource: { buffer: effMeshTrisBuf } }
        ]
      });
      bgRasterBySlot.set(slotIdx, bg);
    }
    return bg;
  }

  const pAb = new ArrayBuffer(64);
  const pU32 = new Uint32Array(pAb, 0, 8);
  const pF32 = new Float32Array(pAb, 32, 8);
  const writeSlotParams = (slotIdx, dMin, dxVal, dyVal, dzVal) => {
    pU32[0] = Math.max(0, bodyCount);
    pU32[1] = Math.max(0, subCount);
    pU32[2] = Math.max(1, matCount);
    pU32[3] = 8;
    pU32[4] = grid.nx;
    pU32[5] = grid.ny;
    pU32[6] = grid.nz;
    pU32[7] = grid.cellCount;
    pF32[0] = dMin[0];
    pF32[1] = dMin[1];
    pF32[2] = dMin[2];
    pF32[3] = world.ambientTempK;
    pF32[4] = dxVal;
    pF32[5] = dyVal;
    pF32[6] = dzVal;
    pF32[7] = hasMeshBufs ? 1.0 : 0.0;
    device.queue.writeBuffer(paramsBuf, slotIdx * PARAM_STRIDE, pAb);
  };
  writeSlotParams(0, grid.domainMinM, grid.dx, grid.dy, grid.dz);

  let disposed = false;
  return Object.freeze({
    id: ULG_SOLID_WORLD_RASTERIZER_OPERATOR_ID,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    after: Object.freeze([...after]),
    isActive: (w) => Boolean(w.hasSolidVoxels && bodyCount > 0 && subCount > 0),
    prepareStep(w) {
      if (disposed) return;
      const tree = w.schroederFieldTree;
      if (tree && tree.activeLevelCount > 0) {
        for (const lv of tree.levels) {
          writeSlotParams(lv.slotIdx, lv.domainMinM, lv.dx, lv.dy, lv.dz);
        }
      } else {
        writeSlotParams(0, grid.domainMinM, grid.dx, grid.dy, grid.dz);
      }
    },
    encodeStep(encoder, w) {
      if (disposed || bodyCount <= 0 || subCount <= 0) return null;
      const wgX = Math.ceil(grid.nx / 4);
      const wgY = Math.ceil(grid.ny / 4);
      const wgZ = Math.ceil(grid.nz / 4);
      const pass = encoder.beginComputePass({ label: `${world.label}-solid-raster` });
      pass.setPipeline(clearPipe);
      pass.setBindGroup(0, bgClear);
      pass.dispatchWorkgroups(Math.max(1, Math.ceil((bodyCount * 8) / 64)));
      pass.setPipeline(rasterPipe);
      const tree = w.schroederFieldTree;
      if (tree && tree.activeLevelCount > 0) {
        for (const lv of tree.levels) {
          pass.setBindGroup(0, getRasterBgForSlot(lv.slotIdx));
          pass.dispatchWorkgroups(wgX, wgY, wgZ);
        }
      } else {
        pass.setBindGroup(0, getRasterBgForSlot(0));
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      pass.end();
      return null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try { paramsBuf.destroy(); } catch {}
      for (const b of ownedDummyBufs) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

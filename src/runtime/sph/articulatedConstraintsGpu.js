// Canonical GPU-Resident Articulated Rigid-Body Constraints & Motors Solver
// (`src/runtime/sph/articulatedConstraintsGpu.js`, method `articulated-rigid-joints@1`).
//
// Solves coupled multibody articulated mechanisms directly on ULG's GPU `HybridBody`
// storage buffer with ZERO serial single-thread loops via greedy graph-colored
// parallel `@workgroup_size(64)` XPBD / impulse projection:
//   - Type 0: Ball-Socket (3 translational DOF locked, 3 rotational DOF free)
//   - Type 1: Revolute Hinge (3 trans + 2 angular perp locked; angular limits + torque/vel motor)
//   - Type 2: Prismatic Slider/Piston (2 trans perp + 3 angular locked; stroke limits + linear motor)
//   - Type 3: Compliant Spring-Damper (Hookean k + viscous c along anchor distance)
//   - Type 4: Breakable 6-DOF Rigid Weld (snaps cleanly above break_impulse or on body melt!)
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Automatic thermo-mechanical release: if either connected body dissolves (melts/shatters),
//     the joint snaps cleanly (`flags_broken = 1.0`) with zero hardcoded material checks!
//   - Supports static/world anchors (`bodyB < 0` or static `mass == 0, intact_frac > 0.05`).
//   - Exact principal-frame inverse inertia tensor `R * diag(1/I) * R^T` with `<= 4` storage buffers.

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';

export const ULG_ARTICULATED_JOINTS_SCHEMA = 'peercompute.ulg.articulated-rigid-joints.v1';

export const ARTICULATED_JOINT_TYPES = Object.freeze({
  BALL_SOCKET: 0,
  REVOLUTE_HINGE: 1,
  PRISMATIC_SLIDER: 2,
  SPRING_DAMPER: 3,
  BREAKABLE_WELD: 4
});

// JointRow GPU layout: 6 vec4<f32> = 24 floats = 96 bytes/joint
//   [0] ids_type:    vec4(body_a_f32, body_b_f32, joint_type_f32, color_group_f32)
//   [1] anchor_a:    vec4(ax, ay, az, compliance_or_stiffness)
//   [2] anchor_b:    vec4(bx, by, bz, break_impulse)
//   [3] axis_a:      vec4(nx, ny, nz, limit_min_or_rest_len)
//   [4] axis_b:      vec4(mx, my, mz, limit_max)
//   [5] motor_state: vec4(motor_target_vel, motor_max_force, damping, broken_flag)
export const JOINT_ROW_STRIDE_FLOATS = 24;
export const JOINT_ROW_STRIDE_BYTES = 96;

function finiteNumOpt(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function quatRotateJs(q, v) {
  const tx = 2 * (q[1] * v[2] - q[2] * v[1]);
  const ty = 2 * (q[2] * v[0] - q[0] * v[2]);
  const tz = 2 * (q[0] * v[1] - q[1] * v[0]);
  return [
    v[0] + q[3] * tx + (q[1] * tz - q[2] * ty),
    v[1] + q[3] * ty + (q[2] * tx - q[0] * tz),
    v[2] + q[3] * tz + (q[0] * ty - q[1] * tx)
  ];
}

function norm3(v, fallback = [0, 0, 1]) {
  const x = Number(v?.[0]) || 0;
  const y = Number(v?.[1]) || 0;
  const z = Number(v?.[2]) || 0;
  const l = Math.hypot(x, y, z);
  return l > 1e-8 ? [x / l, y / l, z / l] : [...fallback];
}

function resolveJointType(type) {
  if (typeof type === 'number' && Number.isInteger(type) && type >= 0 && type <= 4) return type;
  const key = String(type || 'ball').trim().toLowerCase();
  if (key === 'hinge' || key === 'revolute' || key === 'revolute_hinge') return ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE;
  if (key === 'slider' || key === 'prismatic' || key === 'piston' || key === 'prismatic_slider') return ARTICULATED_JOINT_TYPES.PRISMATIC_SLIDER;
  if (key === 'spring' || key === 'spring_damper') return ARTICULATED_JOINT_TYPES.SPRING_DAMPER;
  if (key === 'weld' || key === 'breakable_weld' || key === 'fixed') return ARTICULATED_JOINT_TYPES.BREAKABLE_WELD;
  return ARTICULATED_JOINT_TYPES.BALL_SOCKET;
}

/**
 * Greedy graph-color joints so no two joints sharing a dynamic rigid body execute in the
 * same parallel `@workgroup_size(64)` GPU dispatch (100% race-free, zero serial workgroups!).
 */
export function colorArticulatedJoints(jointSpecs = [], bodiesData = null, bodyStride = 32) {
  const isDynamic = (bi) => {
    if (!Number.isInteger(bi) || bi < 0) return false;
    if (!bodiesData) return true;
    return (bodiesData[bi * bodyStride + 3] || 0) > 0;
  };
  const bodyColors = new Map();
  const colors = new Int32Array(jointSpecs.length);
  let maxColor = 0;

  for (let i = 0; i < jointSpecs.length; i += 1) {
    const j = jointSpecs[i];
    const ba = Number.isInteger(j.bodyA) ? j.bodyA : -1;
    const bb = Number.isInteger(j.bodyB) ? j.bodyB : -1;
    const usedA = isDynamic(ba) ? (bodyColors.get(ba) || new Set()) : null;
    const usedB = isDynamic(bb) ? (bodyColors.get(bb) || new Set()) : null;
    let c = 0;
    while ((usedA && usedA.has(c)) || (usedB && usedB.has(c))) c += 1;
    colors[i] = c;
    if (c + 1 > maxColor) maxColor = c + 1;
    if (usedA) {
      usedA.add(c);
      bodyColors.set(ba, usedA);
    }
    if (usedB) {
      usedB.add(c);
      bodyColors.set(bb, usedB);
    }
  }
  return { colors, colorCount: Math.max(0, maxColor) };
}

/**
 * Compile user joint descriptors (specified in intuitive mesh/world local frames!) into
 * principal-frame GPU `JointRow` Float32Array buffers aligned 1:1 with `bodiesData`.
 */
export function buildArticulatedJointsBuffer(jointSpecs = [], bodiesData = null, bodyStride = 32) {
  const count = Array.isArray(jointSpecs) ? jointSpecs.length : 0;
  const data = new Float32Array(Math.max(1, count) * JOINT_ROW_STRIDE_FLOATS);
  if (count === 0) {
    return Object.freeze({
      schema: ULG_ARTICULATED_JOINTS_SCHEMA,
      count: 0,
      colorCount: 0,
      data
    });
  }

  const { colors, colorCount } = colorArticulatedJoints(jointSpecs, bodiesData, bodyStride);

  const toPrincipalVec = (bi, vecLocal, alreadyPrincipal) => {
    const v = [Number(vecLocal?.[0]) || 0, Number(vecLocal?.[1]) || 0, Number(vecLocal?.[2]) || 0];
    if (alreadyPrincipal || !bodiesData || bi < 0 || bi * bodyStride + 31 >= bodiesData.length) {
      return v;
    }
    // b.mesh_q_off rotates from mesh/user frame -> principal frame!
    const qMeshOff = [
      bodiesData[bi * bodyStride + 28],
      bodiesData[bi * bodyStride + 29],
      bodiesData[bi * bodyStride + 30],
      bodiesData[bi * bodyStride + 31]
    ];
    return quatRotateJs(qMeshOff, v);
  };

  for (let i = 0; i < count; i += 1) {
    const j = jointSpecs[i];
    const ba = Number.isInteger(j.bodyA) ? j.bodyA : 0;
    const bb = Number.isInteger(j.bodyB) ? j.bodyB : -1;
    const jType = resolveJointType(j.type);
    const alreadyP = j.inPrincipalFrame === true;

    const ancA = toPrincipalVec(ba, j.anchorA || [0, 0, 0], alreadyP);
    const ancB = bb >= 0
      ? toPrincipalVec(bb, j.anchorB || [0, 0, 0], alreadyP)
      : [Number(j.anchorB?.[0]) || 0, Number(j.anchorB?.[1]) || 0, Number(j.anchorB?.[2]) || 0];

    const axA = norm3(toPrincipalVec(ba, j.axisA || [0, 0, 1], alreadyP), [0, 0, 1]);
    const axB = bb >= 0
      ? norm3(toPrincipalVec(bb, j.axisB || j.axisA || [0, 0, 1], alreadyP), [0, 0, 1])
      : norm3(j.axisB || j.axisA || [0, 0, 1], [0, 0, 1]);

    // Defaults: limitMin > limitMax disables limits; for spring-damper, limitMin = restLength!
    // Rigid joints default to exact zero compliance (`0.0`) so heavy Gate 1-2 metal bodies
    // (Cu/Fe/W with `inv_m ~ 1e-4`) stay strictly pinned without gravity sag!
    const complianceOrStiff = jType === ARTICULATED_JOINT_TYPES.SPRING_DAMPER
      ? Math.max(0.1, Number(j.stiffness ?? 60.0))
      : Math.max(0.0, Number(j.compliance ?? 0.0));
    const breakImpulse = Math.max(0.0, Number(j.breakImpulse ?? 0.0)); // 0 = unbreakable except by melt
    const limitMin = jType === ARTICULATED_JOINT_TYPES.SPRING_DAMPER
      ? Math.max(0.0, Number(j.restLength ?? 1.5))
      : (Number.isFinite(Number(j.limitMin)) ? Number(j.limitMin) : 1.0);
    const limitMax = Number.isFinite(Number(j.limitMax)) ? Number(j.limitMax) : -1.0;
    const motorTargetVel = Number.isFinite(Number(j.motorTargetVel)) ? Number(j.motorTargetVel) : 0.0;
    const motorMaxForce = Math.max(0.0, Number(j.motorMaxTorque ?? j.motorMaxForce ?? 0.0));
    const damping = Math.max(0.0, Number(j.damping ?? (jType === ARTICULATED_JOINT_TYPES.SPRING_DAMPER ? 3.5 : 0.08)));

    const o = i * JOINT_ROW_STRIDE_FLOATS;
    data[o + 0] = ba;
    data[o + 1] = bb;
    data[o + 2] = jType;
    data[o + 3] = colors[i];

    data[o + 4] = ancA[0];
    data[o + 5] = ancA[1];
    data[o + 6] = ancA[2];
    data[o + 7] = complianceOrStiff;

    data[o + 8] = ancB[0];
    data[o + 9] = ancB[1];
    data[o + 10] = ancB[2];
    data[o + 11] = breakImpulse;

    data[o + 12] = axA[0];
    data[o + 13] = axA[1];
    data[o + 14] = axA[2];
    data[o + 15] = limitMin;

    data[o + 16] = axB[0];
    data[o + 17] = axB[1];
    data[o + 18] = axB[2];
    data[o + 19] = limitMax;

    data[o + 20] = motorTargetVel;
    data[o + 21] = motorMaxForce;
    data[o + 22] = damping;
    data[o + 23] = j.broken ? 1.0 : (j.reverseAtLimits ? -1.0 : 0.0);
  }

  return Object.freeze({
    schema: ULG_ARTICULATED_JOINTS_SCHEMA,
    count,
    colorCount,
    data
  });
}

// ---- WGSL Parallel Graph-Colored Articulated Constraint & Motor Solver ----

export const ARTICULATED_JOINTS_WGSL = /* wgsl */ `
struct JointParams {
  body_count: u32,
  joint_count: u32,
  active_color: u32,
  iter_index: u32,
  dt: f32,
  baumgarte_pos: f32,
  baumgarte_ang: f32,
  slop: f32,
};

struct HybridBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo_scale: vec4<f32>,
  mesh_q_off: vec4<f32>,
};

struct JointRow {
  ids_type: vec4<f32>,    // x=body_a, y=body_b (<0 world), z=type, w=color_group
  anchor_a: vec4<f32>,    // xyz=principal-frame anchor A, w=compliance or spring k
  anchor_b: vec4<f32>,    // xyz=principal-frame anchor B (or world pos), w=break_impulse
  axis_a: vec4<f32>,      // xyz=principal-frame axis A, w=limit_min or rest_len
  axis_b: vec4<f32>,      // xyz=principal-frame axis B (or world axis), w=limit_max
  motor_state: vec4<f32>, // x=target_vel, y=max_torque_or_force, z=damping, w=broken_flag
};

@group(0) @binding(0) var<uniform> jp: JointParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read_write> joints: array<JointRow>;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn eff_inertia(b: HybridBody) -> vec3<f32> {
  let ratio = clamp(b.pos_m.w / max(1e-5, b.thermo_scale.w), 0.15, 1.0);
  return max(b.inertia_r.xyz * ratio, vec3<f32>(1e-5));
}

fn apply_inv_I_world(q: vec4<f32>, inv_I_prin: vec3<f32>, v_world: vec3<f32>) -> vec3<f32> {
  let v_b = q_rot_inv(q, v_world);
  return q_rot(q, v_b * inv_I_prin);
}

fn body_omega(b: HybridBody) -> vec3<f32> {
  if (b.pos_m.w <= 0.0) { return vec3<f32>(0.0); }
  let I_e = eff_inertia(b);
  return apply_inv_I_world(b.quat, vec3<f32>(1.0) / I_e, b.ang_mom_drag.xyz);
}

fn integrate_small_rot(q: vec4<f32>, dtheta: vec3<f32>) -> vec4<f32> {
  let dq = vec4<f32>(0.5 * dtheta, 0.0);
  return normalize(q + q_mul(dq, q));
}

fn make_perp_basis(axis: vec3<f32>) -> vec3<f32> {
  let ref_v = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(axis.x) > 0.85);
  return normalize(cross(axis, ref_v));
}

@compute @workgroup_size(64)
fn solve_articulated_joints(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ji = gid.x;
  if (ji >= jp.joint_count) { return; }

  var j = joints[ji];
  if (j.motor_state.w >= 0.5) { return; } // Already broken
  if (u32(round(j.ids_type.w)) != jp.active_color) { return; }

  let ia = i32(round(j.ids_type.x));
  let ib = i32(round(j.ids_type.y));
  if (ia < 0 || u32(ia) >= jp.body_count) { return; }

  var ba = bodies[u32(ia)];
  // Thermo-mechanical fracture: if body A melted/dissolved, snap joint immediately!
  if (ba.thermo_scale.y <= 0.05) {
    j.motor_state.w = 1.0;
    joints[ji] = j;
    return;
  }

  let has_b = (ib >= 0 && u32(ib) < jp.body_count);
  var bb: HybridBody;
  if (has_b) {
    bb = bodies[u32(ib)];
    if (bb.thermo_scale.y <= 0.05) {
      j.motor_state.w = 1.0;
      joints[ji] = j;
      return;
    }
  }

  let inv_m_a = select(0.0, 1.0 / ba.pos_m.w, ba.pos_m.w > 0.0);
  let inv_I_a = select(vec3<f32>(0.0), vec3<f32>(1.0) / eff_inertia(ba), ba.pos_m.w > 0.0);
  let inv_m_b = select(0.0, select(0.0, 1.0 / bb.pos_m.w, bb.pos_m.w > 0.0), has_b);
  let inv_I_b = select(vec3<f32>(0.0), select(vec3<f32>(0.0), vec3<f32>(1.0) / eff_inertia(bb), bb.pos_m.w > 0.0), has_b);

  if (inv_m_a <= 0.0 && inv_m_b <= 0.0) { return; }

  let jtype = u32(round(j.ids_type.z));
  let dt = max(1e-5, jp.dt);
  let compliance = max(0.0, j.anchor_a.w);
  let break_imp = j.anchor_b.w;

  let r_a = q_rot(ba.quat, j.anchor_a.xyz);
  let p_a = ba.pos_m.xyz + r_a;
  var r_b = vec3<f32>(0.0);
  var p_b = j.anchor_b.xyz;
  if (has_b) {
    r_b = q_rot(bb.quat, j.anchor_b.xyz);
    p_b = bb.pos_m.xyz + r_b;
  }

  var va = select(vec3<f32>(0.0), ba.lin_mom_drag.xyz * inv_m_a, inv_m_a > 0.0);
  var wa = body_omega(ba);
  var vb = select(vec3<f32>(0.0), bb.lin_mom_drag.xyz * inv_m_b, inv_m_b > 0.0);
  var wb = select(vec3<f32>(0.0), body_omega(bb), has_b);

  var max_impulse_applied = 0.0;

  // ---- TYPE 3: COMPLIANT SPRING-DAMPER (Hooke + Viscous Damper) ----
  if (jtype == 3u) {
    if (jp.iter_index == 0u) {
      let diff = p_a - p_b;
      let dist = length(diff);
      if (dist > 1e-5) {
        let dir = diff / dist;
        let rest_len = j.axis_a.w;
        let stretch = dist - rest_len;
        let k_sp = max(0.1, j.anchor_a.w);
        let c_sp = max(0.0, j.motor_state.z);
        let v_rel = (va + cross(wa, r_a)) - (vb + cross(wb, r_b));
        let vn = dot(v_rel, dir);
        let f_mag = -(k_sp * stretch + c_sp * vn);
        let imp = dir * (f_mag * dt);
        max_impulse_applied = max(max_impulse_applied, length(imp));
        if (inv_m_a > 0.0) {
          ba.lin_mom_drag = vec4<f32>(ba.lin_mom_drag.xyz + imp, ba.lin_mom_drag.w);
          ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + cross(r_a, imp), ba.ang_mom_drag.w);
        }
        if (has_b && inv_m_b > 0.0) {
          bb.lin_mom_drag = vec4<f32>(bb.lin_mom_drag.xyz - imp, bb.lin_mom_drag.w);
          bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - cross(r_b, imp), bb.ang_mom_drag.w);
        }
      }
    }
  } else {
    // ---- 1. POSITIONAL / POINT-TO-POINT CONSTRAINT (Ball, Hinge, Weld: 3 axes; Slider: 2 perp axes) ----
    let axis_a_w = normalize(q_rot(ba.quat, j.axis_a.xyz));
    let axis_b_w = select(normalize(j.axis_b.xyz), normalize(q_rot(bb.quat, j.axis_b.xyz)), has_b);
    let err_p = p_a - p_b;

    var lock_axes: array<vec3<f32>, 3>;
    var lock_count = 3u;
    if (jtype == 2u) {
      // Prismatic slider: lock the 2 axes perpendicular to axis_b_w; allow sliding along axis_b_w!
      let u1 = make_perp_basis(axis_b_w);
      let u2 = normalize(cross(axis_b_w, u1));
      lock_axes[0] = u1;
      lock_axes[1] = u2;
      lock_axes[2] = axis_b_w;
      lock_count = 2u;
    } else {
      lock_axes[0] = vec3<f32>(1.0, 0.0, 0.0);
      lock_axes[1] = vec3<f32>(0.0, 1.0, 0.0);
      lock_axes[2] = vec3<f32>(0.0, 0.0, 1.0);
      lock_count = 3u;
    }

    let alpha_p = compliance / (dt * dt);
    for (var k = 0u; k < lock_count; k = k + 1u) {
      let n = lock_axes[k];
      let ra_x_n = cross(r_a, n);
      let rb_x_n = cross(r_b, n);
      let w_a = inv_m_a + dot(ra_x_n, apply_inv_I_world(ba.quat, inv_I_a, ra_x_n));
      let w_b = inv_m_b + select(0.0, dot(rb_x_n, apply_inv_I_world(bb.quat, inv_I_b, rb_x_n)), has_b);
      let denom = w_a + w_b + alpha_p;
      if (denom <= 1e-8) { continue; }

      // Refresh velocities
      va = select(vec3<f32>(0.0), ba.lin_mom_drag.xyz * inv_m_a, inv_m_a > 0.0);
      wa = body_omega(ba);
      vb = select(vec3<f32>(0.0), bb.lin_mom_drag.xyz * inv_m_b, inv_m_b > 0.0);
      wb = select(vec3<f32>(0.0), body_omega(bb), has_b);

      let v_rel = (va + cross(wa, r_a)) - (vb + cross(wb, r_b));
      let c_val = dot(err_p, n);
      let bias = (jp.baumgarte_pos / dt) * c_val;
      let lambda = -(dot(v_rel, n) + bias) / denom;
      let imp = n * lambda;
      max_impulse_applied = max(max_impulse_applied, abs(lambda));

      if (inv_m_a > 0.0) {
        ba.lin_mom_drag = vec4<f32>(ba.lin_mom_drag.xyz + imp, ba.lin_mom_drag.w);
        ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + cross(r_a, imp), ba.ang_mom_drag.w);
        // Mild XPBD position nudge for rock-solid zero-drift anchor lock
        let dp_a = n * (-c_val * (inv_m_a / denom) * 0.35);
        ba.pos_m = vec4<f32>(ba.pos_m.xyz + dp_a, ba.pos_m.w);
      }
      if (has_b && inv_m_b > 0.0) {
        bb.lin_mom_drag = vec4<f32>(bb.lin_mom_drag.xyz - imp, bb.lin_mom_drag.w);
        bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - cross(r_b, imp), bb.ang_mom_drag.w);
        let dp_b = n * (c_val * (inv_m_b / denom) * 0.35);
        bb.pos_m = vec4<f32>(bb.pos_m.xyz + dp_b, bb.pos_m.w);
      }
    }

    // ---- 2. PRISMATIC SLIDER LIMITS + LINEAR MOTOR (Type 2) ----
    if (jtype == 2u) {
      let s_pos = dot(p_a - p_b, axis_b_w);
      let s_min = j.axis_a.w;
      let s_max = j.axis_b.w;
      let ra_x_a = cross(r_a, axis_b_w);
      let rb_x_a = cross(r_b, axis_b_w);
      let w_slide = inv_m_a + inv_m_b
        + dot(ra_x_a, apply_inv_I_world(ba.quat, inv_I_a, ra_x_a))
        + select(0.0, dot(rb_x_a, apply_inv_I_world(bb.quat, inv_I_b, rb_x_a)), has_b);

      if (w_slide > 1e-8) {
        va = select(vec3<f32>(0.0), ba.lin_mom_drag.xyz * inv_m_a, inv_m_a > 0.0);
        wa = body_omega(ba);
        vb = select(vec3<f32>(0.0), bb.lin_mom_drag.xyz * inv_m_b, inv_m_b > 0.0);
        wb = select(vec3<f32>(0.0), body_omega(bb), has_b);
        let v_slide = dot((va + cross(wa, r_a)) - (vb + cross(wb, r_b)), axis_b_w);

        // Linear piston motor
        let max_f = j.motor_state.y;
        if (max_f > 0.0) {
          let v_err = j.motor_state.x - v_slide;
          let max_imp_m = max_f * dt;
          let imp_m = clamp(v_err / w_slide, -max_imp_m, max_imp_m);
          let iv = axis_b_w * imp_m;
          if (inv_m_a > 0.0) {
            ba.lin_mom_drag = vec4<f32>(ba.lin_mom_drag.xyz + iv, ba.lin_mom_drag.w);
            ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + cross(r_a, iv), ba.ang_mom_drag.w);
          }
          if (has_b && inv_m_b > 0.0) {
            bb.lin_mom_drag = vec4<f32>(bb.lin_mom_drag.xyz - iv, bb.lin_mom_drag.w);
            bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - cross(r_b, iv), bb.ang_mom_drag.w);
          }
        }

        // Stroke limits when s_min <= s_max
        if (s_min <= s_max) {
          var lim_err = 0.0;
          if (s_pos < s_min) { lim_err = s_pos - s_min; }
          else if (s_pos > s_max) { lim_err = s_pos - s_max; }
          if (abs(lim_err) > 1e-4) {
            let bias_l = (jp.baumgarte_pos / dt) * lim_err;
            let raw_l = -(v_slide + bias_l) / w_slide;
            let lim_imp = select(min(0.0, raw_l), max(0.0, raw_l), lim_err < 0.0);
            let iv = axis_b_w * lim_imp;
            if (inv_m_a > 0.0) {
              ba.lin_mom_drag = vec4<f32>(ba.lin_mom_drag.xyz + iv, ba.lin_mom_drag.w);
              ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + cross(r_a, iv), ba.ang_mom_drag.w);
            }
            if (has_b && inv_m_b > 0.0) {
              bb.lin_mom_drag = vec4<f32>(bb.lin_mom_drag.xyz - iv, bb.lin_mom_drag.w);
              bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - cross(r_b, iv), bb.ang_mom_drag.w);
            }
          }
          // Generic GPU mechanical endstop limit-switch reversal (motor_state.w < -0.5)
          if (jp.iter_index == 0u && j.motor_state.w < -0.5 && abs(j.motor_state.x) > 1e-4) {
            let speed_m = abs(j.motor_state.x);
            if (s_pos <= s_min + 0.03 && j.motor_state.x < 0.0) {
              j.motor_state.x = speed_m;
              joints[ji] = j;
            } else if (s_pos >= s_max - 0.03 && j.motor_state.x > 0.0) {
              j.motor_state.x = -speed_m;
              joints[ji] = j;
            }
          }
        }
      }
    }

    // ---- 3. ANGULAR ALIGNMENT (Revolute Hinge locks 2 perp axes; Slider & Weld lock all 3!) ----
    if (jtype == 1u || jtype == 2u || jtype == 4u) {
      let ax_a_now = normalize(q_rot(ba.quat, j.axis_a.xyz));
      let ax_b_now = select(normalize(j.axis_b.xyz), normalize(q_rot(bb.quat, j.axis_b.xyz)), has_b);
      let align_err = cross(ax_a_now, ax_b_now); // vector that rotates ax_a -> ax_b!

      let u1 = make_perp_basis(ax_b_now);
      let u2 = normalize(cross(ax_b_now, u1));
      var ang_axes = array<vec3<f32>, 3>(u1, u2, ax_b_now);
      let ang_lock_cnt = select(3u, 2u, jtype == 1u);

      for (var k = 0u; k < ang_lock_cnt; k = k + 1u) {
        let ax = ang_axes[k];
        let w_ang = dot(ax, apply_inv_I_world(ba.quat, inv_I_a, ax))
          + select(0.0, dot(ax, apply_inv_I_world(bb.quat, inv_I_b, ax)), has_b)
          + alpha_p;
        if (w_ang <= 1e-8) { continue; }
        wa = body_omega(ba);
        wb = select(vec3<f32>(0.0), body_omega(bb), has_b);
        let rel_w = dot(wa - wb, ax);
        let err_a = select(0.0, -dot(align_err, ax), k < 2u);
        let tau_imp = -(rel_w + (jp.baumgarte_ang / dt) * err_a) / w_ang;
        let tv = ax * tau_imp;
        max_impulse_applied = max(max_impulse_applied, abs(tau_imp));
        if (inv_m_a > 0.0) {
          ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + tv, ba.ang_mom_drag.w);
          if (k < 2u) {
            let dth_a = apply_inv_I_world(ba.quat, inv_I_a, ax * (-err_a / w_ang * 0.30));
            ba.quat = integrate_small_rot(ba.quat, dth_a);
          }
        }
        if (has_b && inv_m_b > 0.0) {
          bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - tv, bb.ang_mom_drag.w);
          if (k < 2u) {
            let dth_b = apply_inv_I_world(bb.quat, inv_I_b, ax * (err_a / w_ang * 0.30));
            bb.quat = integrate_small_rot(bb.quat, dth_b);
          }
        }
      }

      // ---- 4. REVOLUTE HINGE MOTOR + DAMPING (Type 1) ----
      if (jtype == 1u) {
        let w_hinge = dot(ax_b_now, apply_inv_I_world(ba.quat, inv_I_a, ax_b_now))
          + select(0.0, dot(ax_b_now, apply_inv_I_world(bb.quat, inv_I_b, ax_b_now)), has_b);
        if (w_hinge > 1e-8) {
          wa = body_omega(ba);
          wb = select(vec3<f32>(0.0), body_omega(bb), has_b);
          let w_rel = dot(wa - wb, ax_b_now);

          // Motor torque-limited velocity drive
          let max_tau = j.motor_state.y;
          if (max_tau > 0.0) {
            let w_err = j.motor_state.x - w_rel;
            let max_imp_t = max_tau * dt;
            let imp_t = clamp(w_err / w_hinge, -max_imp_t, max_imp_t);
            let tv = ax_b_now * imp_t;
            if (inv_m_a > 0.0) { ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + tv, ba.ang_mom_drag.w); }
            if (has_b && inv_m_b > 0.0) { bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - tv, bb.ang_mom_drag.w); }
          } else if (j.motor_state.z > 0.0) {
            // Passive rotational damping
            let damp_imp = -w_rel * clamp(j.motor_state.z * dt * 8.0, 0.0, 0.35) / w_hinge;
            let tv = ax_b_now * damp_imp;
            if (inv_m_a > 0.0) { ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + tv, ba.ang_mom_drag.w); }
            if (has_b && inv_m_b > 0.0) { bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - tv, bb.ang_mom_drag.w); }
          }

          // Angular limits (when limit_min <= limit_max): measure twist angle via perpendicular reference vectors
          let a_min = j.axis_a.w;
          let a_max = j.axis_b.w;
          if (a_min <= a_max) {
            let ref_loc_a = make_perp_basis(j.axis_a.xyz);
            let ref_loc_b = make_perp_basis(j.axis_b.xyz);
            let ra_ref = normalize(q_rot(ba.quat, ref_loc_a));
            let rb_ref = select(normalize(ref_loc_b), normalize(q_rot(bb.quat, ref_loc_b)), has_b);
            let sin_a = dot(cross(rb_ref, ra_ref), ax_b_now);
            let cos_a = clamp(dot(rb_ref, ra_ref), -1.0, 1.0);
            let angle = atan2(sin_a, cos_a);
            var a_err = 0.0;
            if (angle < a_min) { a_err = angle - a_min; }
            else if (angle > a_max) { a_err = angle - a_max; }
            if (abs(a_err) > 1e-4) {
              wa = body_omega(ba);
              wb = select(vec3<f32>(0.0), body_omega(bb), has_b);
              let raw_t = -(dot(wa - wb, ax_b_now) + (jp.baumgarte_ang / dt) * a_err) / w_hinge;
              let lim_t = select(min(0.0, raw_t), max(0.0, raw_t), a_err < 0.0);
              let tv = ax_b_now * lim_t;
              if (inv_m_a > 0.0) { ba.ang_mom_drag = vec4<f32>(ba.ang_mom_drag.xyz + tv, ba.ang_mom_drag.w); }
              if (has_b && inv_m_b > 0.0) { bb.ang_mom_drag = vec4<f32>(bb.ang_mom_drag.xyz - tv, bb.ang_mom_drag.w); }
            }
            // Generic GPU mechanical endstop limit-switch reversal for revolute joints (motor_state.w < -0.5)
            if (jp.iter_index == 0u && j.motor_state.w < -0.5 && abs(j.motor_state.x) > 1e-4) {
              let speed_r = abs(j.motor_state.x);
              if (angle <= a_min + 0.035 && j.motor_state.x < 0.0) {
                j.motor_state.x = speed_r;
                joints[ji] = j;
              } else if (angle >= a_max - 0.035 && j.motor_state.x > 0.0) {
                j.motor_state.x = -speed_r;
                joints[ji] = j;
              }
            }
          }
        }
      }
    }
  }

  // Breakable weld / overload snap check
  if (break_imp > 0.0 && max_impulse_applied > break_imp) {
    j.motor_state.w = 1.0;
    joints[ji] = j;
  }

  bodies[u32(ia)] = ba;
  if (has_b) {
    bodies[u32(ib)] = bb;
  }
}
`;

const GPU_BUF = Object.freeze({
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

/**
 * Create a zero-churn GPU articulated constraint & motor pass bound directly to
 * `hybridRigidSphDynamicsGpu`'s resident `bodiesBuf`.
 */
export function createArticulatedJointSolverWebGpu(device, {
  bodiesBuf,
  bodyCount = 0,
  jointSpecs = [],
  bodiesData = null,
  bodyStride = 32,
  iterations = 4,
  label = 'ulg-articulated-joints'
} = {}) {
  const built = buildArticulatedJointsBuffer(jointSpecs, bodiesData, bodyStride);
  const jointCount = built.count;
  const colorCount = built.colorCount;
  const maxIter = Math.max(1, Math.min(12, Math.trunc(iterations)));

  const jointsBuf = device.createBuffer({
    label: `${label}-joints`,
    size: Math.max(JOINT_ROW_STRIDE_BYTES, built.data.byteLength),
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC
  });
  device.queue.writeBuffer(jointsBuf, 0, built.data);

  // Pre-allocate uniform slots for every (iter, color) pair so encoding inside one compute pass has ZERO writeBuffer hazards!
  const slotCount = Math.max(1, maxIter * Math.max(1, colorCount));
  const paramsBufs = [];
  const pipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-articulated-joints.v1',
    label: `${label}-pipe`,
    code: ARTICULATED_JOINTS_WGSL,
    entryPoint: 'solve_articulated_joints',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'storage')
    ]
  });

  const bindGroups = [];
  for (let s = 0; s < slotCount; s += 1) {
    const pb = device.createBuffer({
      label: `${label}-params-${s}`,
      size: 32,
      usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST
    });
    paramsBufs.push(pb);
    bindGroups.push(createCachedExplicitBindGroup(device, {
      layout: pipe.bindGroupLayout,
      label: `${label}-bg-${s}`,
      entries: [
        { binding: 0, resource: { buffer: pb } },
        { binding: 1, resource: { buffer: bodiesBuf } },
        { binding: 2, resource: { buffer: jointsBuf } }
      ]
    }));
  }

  let lastWrittenDt = -1;
  function syncParams(dt) {
    if (jointCount === 0 || Math.abs(dt - lastWrittenDt) < 1e-9) return;
    lastWrittenDt = dt;
    let slot = 0;
    for (let it = 0; it < maxIter; it += 1) {
      for (let c = 0; c < colorCount; c += 1) {
        const ab = new ArrayBuffer(32);
        new Uint32Array(ab, 0, 4).set([bodyCount, jointCount, c, it]);
        new Float32Array(ab, 16, 4).set([dt, 0.24, 0.26, 0.002]);
        device.queue.writeBuffer(paramsBufs[slot], 0, ab);
        slot += 1;
      }
    }
  }

  const wgJoints = Math.max(1, Math.ceil(jointCount / 64));
  let disposed = false;

  function encodeIntoPass(pass, dt) {
    if (disposed || jointCount === 0 || colorCount === 0) return;
    syncParams(dt);
    pass.setPipeline(pipe.pipeline);
    let slot = 0;
    for (let it = 0; it < maxIter; it += 1) {
      for (let c = 0; c < colorCount; c += 1) {
        pass.setBindGroup(0, bindGroups[slot]);
        pass.dispatchWorkgroups(wgJoints);
        slot += 1;
      }
    }
  }

  function setJointMotor(jointIdx, { targetVel = 0, maxTorque = null, maxForce = null, damping = null } = {}) {
    if (disposed || jointIdx < 0 || jointIdx >= jointCount) return;
    const o = jointIdx * JOINT_ROW_STRIDE_FLOATS;
    const tvNum = finiteNumOpt(targetVel);
    const maxNum = finiteNumOpt(maxTorque ?? maxForce);
    const dampNum = finiteNumOpt(damping);
    const row = new Float32Array([
      tvNum !== null ? tvNum : built.data[o + 20],
      maxNum !== null ? Math.max(0, maxNum) : built.data[o + 21],
      dampNum !== null ? Math.max(0, dampNum) : built.data[o + 22],
      built.data[o + 23]
    ]);
    built.data[o + 20] = row[0];
    built.data[o + 21] = row[1];
    built.data[o + 22] = row[2];
    device.queue.writeBuffer(jointsBuf, jointIdx * JOINT_ROW_STRIDE_BYTES + 80, row);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { jointsBuf.destroy(); } catch {}
    for (const pb of paramsBufs) {
      try { pb.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_ARTICULATED_JOINTS_SCHEMA,
    jointCount,
    colorCount,
    getResidentJointsBuffer: () => jointsBuf,
    encodeIntoPass,
    setJointMotor,
    dispose
  });
}

export function registerArticulatedConstraintsModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('articulated-rigid-joints@1')) {
    return registry.resolveModule('articulated-rigid-joints@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'articulated-rigid-joints', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/sph/articulatedConstraintsGpu.js',
      entryPoint: 'solve_articulated_joints',
      workgroupSize: 64
    },
    parameterSchema: {
      dt: { type: 'number', min: 1e-4, max: 0.02, required: false },
      iterations: { type: 'number', min: 1, max: 12, required: false }
    },
    stateLayout: {
      tensorId: 'articulated-joint-rows',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: JOINT_ROW_STRIDE_FLOATS,
      strideBytes: JOINT_ROW_STRIDE_BYTES,
      fields: [
        'bodyA', 'bodyB', 'jointType', 'colorGroup',
        'anchorAx', 'anchorAy', 'anchorAz', 'compliance',
        'anchorBx', 'anchorBy', 'anchorBz', 'breakImpulse',
        'axisAx', 'axisAy', 'axisAz', 'limitMin',
        'axisBx', 'axisBy', 'axisBz', 'limitMax',
        'motorTargetVel', 'motorMaxForce', 'damping', 'broken'
      ]
    },
    scaleRangeM: [1e-2, 1e2],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      const joints = Array.isArray(p.joints) ? p.joints : [];
      const packed = buildArticulatedJointsBuffer(joints);
      const hasLiveGpuDevice = Boolean(device && typeof device.createBuffer === 'function');
      return createSimulationArtifact({
        method: { model: 'articulated-rigid-joints', version: 1 },
        summary: {
          schema: ULG_ARTICULATED_JOINTS_SCHEMA,
          jointCount: packed.count,
          colorBatchCount: packed.colorCount,
          gpuReady: hasLiveGpuDevice
        },
        validation: {
          status: hasLiveGpuDevice ? 'pass' : 'blocked',
          reason: hasLiveGpuDevice ? 'live-webgpu-device-present' : 'webgpu-device-required',
          scientificValidation: false
        }
      });
    }
  });
}

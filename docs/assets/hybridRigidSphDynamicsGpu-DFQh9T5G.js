import{Ua as e,na as t,s_ as n}from"./src-Chs76gOh.js";import{ct as r,ot as i,st as a}from"./canonicalMaterialLookup-CxvcEcGZ.js";import{g as o,h as s,m as c}from"./webgpuComputeLayout-CHUyeeFd.js";import{a as l,i as u,n as d,o as f,r as p,u as m}from"./materialDynamicsBank-B9LVmgFu.js";import{n as h}from"./radiationClosure-D-7QYVhJ.js";import{n as g}from"./particleRigidDynamicsGpu-CQGnNXfv.js";var _=`peercompute.ulg.articulated-rigid-joints.v1`,v=Object.freeze({BALL_SOCKET:0,REVOLUTE_HINGE:1,PRISMATIC_SLIDER:2,SPRING_DAMPER:3,BREAKABLE_WELD:4});function y(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function b(e,t=[0,0,1]){let n=Number(e?.[0])||0,r=Number(e?.[1])||0,i=Number(e?.[2])||0,a=Math.hypot(n,r,i);return a>1e-8?[n/a,r/a,i/a]:[...t]}function x(e){if(typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<=4)return e;let t=String(e||`ball`).trim().toLowerCase();return t===`hinge`||t===`revolute`||t===`revolute_hinge`?v.REVOLUTE_HINGE:t===`slider`||t===`prismatic`||t===`piston`||t===`prismatic_slider`?v.PRISMATIC_SLIDER:t===`spring`||t===`spring_damper`?v.SPRING_DAMPER:t===`weld`||t===`breakable_weld`||t===`fixed`?v.BREAKABLE_WELD:v.BALL_SOCKET}function S(e=[],t=null,n=32){let r=e=>!Number.isInteger(e)||e<0?!1:t?(t[e*n+3]||0)>0:!0,i=new Map,a=new Int32Array(e.length),o=0;for(let t=0;t<e.length;t+=1){let n=e[t],s=Number.isInteger(n.bodyA)?n.bodyA:-1,c=Number.isInteger(n.bodyB)?n.bodyB:-1,l=r(s)?i.get(s)||new Set:null,u=r(c)?i.get(c)||new Set:null,d=0;for(;l&&l.has(d)||u&&u.has(d);)d+=1;a[t]=d,d+1>o&&(o=d+1),l&&(l.add(d),i.set(s,l)),u&&(u.add(d),i.set(c,u))}return{colors:a,colorCount:Math.max(0,o)}}function C(e=[],t=null,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(Math.max(1,r)*24);if(r===0)return Object.freeze({schema:_,count:0,colorCount:0,data:i});let{colors:a,colorCount:o}=S(e,t,n),s=(e,r,i)=>{let a=[Number(r?.[0])||0,Number(r?.[1])||0,Number(r?.[2])||0];return i||!t||e<0||e*n+31>=t.length?a:y([t[e*n+28],t[e*n+29],t[e*n+30],t[e*n+31]],a)};for(let t=0;t<r;t+=1){let n=e[t],r=Number.isInteger(n.bodyA)?n.bodyA:0,o=Number.isInteger(n.bodyB)?n.bodyB:-1,c=x(n.type),l=n.inPrincipalFrame===!0,u=s(r,n.anchorA||[0,0,0],l),d=o>=0?s(o,n.anchorB||[0,0,0],l):[Number(n.anchorB?.[0])||0,Number(n.anchorB?.[1])||0,Number(n.anchorB?.[2])||0],f=b(s(r,n.axisA||[0,0,1],l),[0,0,1]),p=b(o>=0?s(o,n.axisB||n.axisA||[0,0,1],l):n.axisB||n.axisA||[0,0,1],[0,0,1]),m=c===v.SPRING_DAMPER?Math.max(.1,Number(n.stiffness??60)):Math.max(0,Number(n.compliance??1e-5)),h=Math.max(0,Number(n.breakImpulse??0)),g=c===v.SPRING_DAMPER?Math.max(0,Number(n.restLength??1.5)):Number.isFinite(Number(n.limitMin))?Number(n.limitMin):1,_=Number.isFinite(Number(n.limitMax))?Number(n.limitMax):-1,y=Number.isFinite(Number(n.motorTargetVel))?Number(n.motorTargetVel):0,S=Math.max(0,Number(n.motorMaxTorque??n.motorMaxForce??0)),C=Math.max(0,Number(n.damping??(c===v.SPRING_DAMPER?3.5:.08))),w=t*24;i[w+0]=r,i[w+1]=o,i[w+2]=c,i[w+3]=a[t],i[w+4]=u[0],i[w+5]=u[1],i[w+6]=u[2],i[w+7]=m,i[w+8]=d[0],i[w+9]=d[1],i[w+10]=d[2],i[w+11]=h,i[w+12]=f[0],i[w+13]=f[1],i[w+14]=f[2],i[w+15]=g,i[w+16]=p[0],i[w+17]=p[1],i[w+18]=p[2],i[w+19]=_,i[w+20]=y,i[w+21]=S,i[w+22]=C,i[w+23]=+!!n.broken}return Object.freeze({schema:_,count:r,colorCount:o,data:i})}var w=`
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
            if (inv_m_a > 0.0) { ba.lin_mom_drag = vec4<f32>(ba.lin_mom_drag.xyz + iv, ba.lin_mom_drag.w); }
            if (has_b && inv_m_b > 0.0) { bb.lin_mom_drag = vec4<f32>(bb.lin_mom_drag.xyz - iv, bb.lin_mom_drag.w); }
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
`,T=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function ee(e,{bodiesBuf:t,bodyCount:n=0,jointSpecs:r=[],bodiesData:i=null,bodyStride:a=32,iterations:l=4,label:u=`ulg-articulated-joints`}={}){let d=C(r,i,a),f=d.count,p=d.colorCount,m=Math.max(1,Math.min(12,Math.trunc(l))),h=e.createBuffer({label:`${u}-joints`,size:Math.max(96,d.data.byteLength),usage:T.STORAGE|T.COPY_DST|T.COPY_SRC});e.queue.writeBuffer(h,0,d.data);let g=Math.max(1,m*Math.max(1,p)),v=[],y=o(e,{cacheKey:`ulg-articulated-joints.v1`,label:`${u}-pipe`,code:w,entryPoint:`solve_articulated_joints`,bindings:[c(0,`uniform`),c(1,`storage`),c(2,`storage`)]}),b=[];for(let n=0;n<g;n+=1){let r=e.createBuffer({label:`${u}-params-${n}`,size:32,usage:T.UNIFORM|T.COPY_DST});v.push(r),b.push(s(e,{layout:y.bindGroupLayout,label:`${u}-bg-${n}`,entries:[{binding:0,resource:{buffer:r}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:h}}]}))}let x=-1;function S(t){if(f===0||Math.abs(t-x)<1e-9)return;x=t;let r=0;for(let i=0;i<m;i+=1)for(let a=0;a<p;a+=1){let o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([n,f,a,i]),new Float32Array(o,16,4).set([t,.24,.26,.002]),e.queue.writeBuffer(v[r],0,o),r+=1}}let ee=Math.max(1,Math.ceil(f/64));function te(e,t){if(f===0||p===0)return;S(t),e.setPipeline(y.pipeline);let n=0;for(let t=0;t<m;t+=1)for(let t=0;t<p;t+=1)e.setBindGroup(0,b[n]),e.dispatchWorkgroups(ee),n+=1}function ne(t,{targetVel:n=0,maxTorque:r=null,maxForce:i=null,damping:a=null}={}){if(t<0||t>=f)return;let o=t*24,s=new Float32Array([Number.isFinite(Number(n))?Number(n):d.data[o+20],Number.isFinite(Number(r??i))?Math.max(0,Number(r??i)):d.data[o+21],Number.isFinite(Number(a))?Math.max(0,Number(a)):d.data[o+22],d.data[o+23]]);d.data[o+20]=s[0],d.data[o+21]=s[1],d.data[o+22]=s[2],e.queue.writeBuffer(h,t*96+80,s)}function re(){try{h.destroy()}catch{}for(let e of v)try{e.destroy()}catch{}}return Object.freeze({schema:_,jointCount:f,colorCount:p,getResidentJointsBuffer:()=>h,encodeIntoPass:te,setJointMotor:ne,dispose:re})}function te(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`articulated-rigid-joints@1`)?e.resolveModule(`articulated-rigid-joints@1`)?.descriptor||null:e.registerModule({method:{model:`articulated-rigid-joints`,version:1},kernel:{sourceModule:`src/runtime/sph/articulatedConstraintsGpu.js`,entryPoint:`solve_articulated_joints`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-4,max:.02,required:!1},iterations:{type:`number`,min:1,max:12,required:!1}},stateLayout:{tensorId:`articulated-joint-rows`,dtype:`f32`,layout:`interleaved`,strideElements:24,strideBytes:96,fields:[`bodyA`,`bodyB`,`jointType`,`colorGroup`,`anchorAx`,`anchorAy`,`anchorAz`,`compliance`,`anchorBx`,`anchorBy`,`anchorBz`,`breakImpulse`,`axisAx`,`axisAy`,`axisAz`,`limitMin`,`axisBx`,`axisBy`,`axisBz`,`limitMax`,`motorTargetVel`,`motorMaxForce`,`damping`,`broken`]},scaleRangeM:[.01,100],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=C(Array.isArray(r.joints)?r.joints:[]);return t({method:{model:`articulated-rigid-joints`,version:1},summary:{schema:_,jointCount:i.jointCount,colorBatchCount:i.colorBatches.length,gpuReady:!!n}})}})}var ne=`peercompute.ulg.hybrid-rigid-sph-dynamics-gpu.v1`,re=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tetris_I:3,Tetris_J:4,Tetris_L:5,Tetris_O:6,Tetris_S:7,Tetris_T:8,Tetris_Z:9}),ie=Object.freeze([`I`,`J`,`L`,`O`,`S`,`T`,`Z`]);function ae(e){let t={I:[[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5],[1.5,.5,.5]],J:[[-1.5,1.5,.5],[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5]],L:[[1.5,1.5,.5],[1.5,.5,.5],[.5,.5,.5],[-.5,.5,.5]],O:[[-.5,1.5,.5],[.5,1.5,.5],[-.5,.5,.5],[.5,.5,.5]],S:[[.5,1.5,.5],[-.5,1.5,.5],[-.5,.5,.5],[-1.5,.5,.5]],T:[[-.5,1.5,.5],[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5]],Z:[[-1.5,1.5,.5],[-.5,1.5,.5],[-.5,.5,.5],[.5,.5,.5]]};return t[e]||t.T}var E=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),oe=Object.freeze({id:`hybrid-rigid-sph-dynamics`,lawNodeId:`law:hybrid-rigid-sph-dynamics`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:i.COUPLED_CONTINUUM_SOLID,spatialAuthority:r.CSR_CELL_DIRECTORY,reads:Object.freeze([`hybrid-rigid-frames`,`hybrid-world-particles`,`gate12-material-lut`,`private-csr-cell-directory`]),writes:Object.freeze([`hybrid-rigid-frames`,`hybrid-world-particles`,`sph-density-pressure`]),accumulates:Object.freeze([`particle-wrenches`,`hybrid-dynamics-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`local-particles.rest_vol`,jLane:`sph-density-pressure.rho`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0,maxCflDisplacementRadii:.45}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,100]),fundamentalLaws:Object.freeze([`rigid-body-se3-dlm-symplectic`,`hertz-mindlin-reduced-mass-coulomb-contact`,`localized-wcsph-poly6-spiky-akinci-buoyancy`,`fourier-heat-conduction-latent-melting`,`pugh-ductility-brittle-fracture`,`gate2-arrhenius-exothermic-chemical-reactions`])});function se({shape:e=`Box`,resolution:t=2,particleRadius:n=.14,material:r=null}={}){let i=typeof r==`object`&&r?.rhoSolid?r:f(r||`Fe`),a=Math.max(1,Math.min(4,Math.trunc(Number(t)||2))),o=Math.max(.03,Number(n)||.14),s=(2*o)**3*.96,c=i.rhoSolid*s,l=[],u=a*o;if(e===`Sphere`)if(a<=1)l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=o;else{let e=a*o,t=(a-1)*o;for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)for(let i=0;i<a;i+=1){let a=n*2*o-t,u=r*2*o-t,d=i*2*o-t;a*a+u*u+d*d<=e*e*.98&&l.push({localPos:[a,u,d],radius:o,mass:c,restVol:s})}l.length||l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=e}else if(e===`Cylinder`){let e=a*o,t=(a-1)*o;for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)for(let i=0;i<a;i+=1){let a=n*2*o-t,u=r*2*o-t,d=i*2*o-t;a*a+d*d<=e*e*1.15&&l.push({localPos:[a,u,d],radius:o,mass:c,restVol:s})}l.length||l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=e}else if(e.startsWith(`Tetris_`)){let t=ae(e.slice(7)),n=a*2*o,r=(a-1)*o,i=[],d=0,f=0,p=0;for(let e of t){let t=e[0]*n,s=e[1]*n,c=e[2]*n;for(let e=0;e<a;e+=1)for(let n=0;n<a;n+=1)for(let l=0;l<a;l+=1){let a=t+e*2*o-r,u=s+n*2*o-r,m=c+l*2*o-r;i.push([a,u,m]),d+=a,f+=u,p+=m}}d/=i.length,f/=i.length,p/=i.length;for(let e of i)l.push({localPos:[e[0]-d,e[1]-f,e[2]-p],radius:o,mass:c,restVol:s});u=n}else{let e=(a-1)*o;for(let t=0;t<a;t+=1)for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)a>=4&&t>0&&t<a-1&&n>0&&n<a-1&&r>0&&r<a-1||l.push({localPos:[t*2*o-e,n*2*o-e,r*2*o-e],radius:o,mass:c,restVol:s});u=a*o}return{particles:l,renderScale:u,restVol:s,particleMass:c}}function ce(e){return[-e[0],-e[1],-e[2],e[3]]}function le(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function ue({rigidBodySpecs:e=[],freeFluidParticles:t=[],materialTable:n=null}={}){let r=n||l(),i=e=>{if(typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<r.count)return e;let t=String(e??`fe`).trim().toLowerCase();return r.indexByKey.get(t)??0},a=g(e.map(e=>({...e,materialId:i(e.materialId??e.materialKey??`Fe`)}))),o=a.bodyCount,s=a.particleCount,c=t.length,u=s+c,d=new Float32Array(Math.max(1,o)*32),f=new Float32Array(Math.max(1,u)*8),p=new Float32Array(Math.max(1,u)*12),m=a.maxParticleRadius||.14;for(let t=0;t<o;t+=1){let n=e[t],o=t*24,s=t*32,c=i(n.materialId??n.materialKey??`Fe`),l=r.materials[c],u=Number.isFinite(Number(n.temperatureK))?Number(n.temperatureK):293.15,m=Number.isFinite(Number(n.shapeId))?Number(n.shapeId):re[n.shape]??0,h=Number(n.renderScale)||.28;for(let e=0;e<20;e+=1)d[s+e]=a.bodiesBufData[o+e];let g=a.bodiesBufData[o+3];d[s+20]=c,d[s+21]=m,d[s+22]=a.bodiesBufData[o+22],d[s+23]=a.bodiesBufData[o+23],d[s+24]=u,d[s+25]=1,d[s+26]=h,d[s+27]=g;let _=[a.bodiesBufData[o+4],a.bodiesBufData[o+5],a.bodiesBufData[o+6],a.bodiesBufData[o+7]],v=n.quaternion||[0,0,0,1],y=Math.hypot(...v)||1,b=v.map(e=>e/y),x=le(ce(_),b),S=Math.hypot(...x)||1;d[s+28]=x[0]/S,d[s+29]=x[1]/S,d[s+30]=x[2]/S,d[s+31]=x[3]/S;let C=Math.trunc(a.bodiesBufData[o+22]),w=Math.trunc(a.bodiesBufData[o+23]),T=n.isStatic===!0||Number(n.mass)===0,ee=+(!T&&u>=l.meltTempK),te=+(ee===1);T?(d[s+3]=0,d[s+25]=1,d[s+27]=0):ee===1&&(d[s+3]=0,d[s+25]=0);for(let e=0;e<w;e+=1){let r=C+e,i=a.localPosBufData[r*4+3],o=a.localMetaBufData[r*4+1],s=Number(n.particles?.[e]?.restVol)||(2*i)**3*.96,l=r*8;f[l+0]=a.localPosBufData[r*4+0],f[l+1]=a.localPosBufData[r*4+1],f[l+2]=a.localPosBufData[r*4+2],f[l+3]=i,f[l+4]=t,f[l+5]=o,f[l+6]=c,f[l+7]=s;let d=r*12,m=r*8;p[d+0]=a.worldParticlesInit[m+0],p[d+1]=a.worldParticlesInit[m+1],p[d+2]=a.worldParticlesInit[m+2],p[d+3]=i,p[d+4]=a.worldParticlesInit[m+4],p[d+5]=a.worldParticlesInit[m+5],p[d+6]=a.worldParticlesInit[m+6],p[d+7]=t,p[d+8]=u,p[d+9]=te,p[d+10]=0,p[d+11]=ee}}for(let e=0;e<c;e+=1){let n=t[e],a=s+e,o=i(n.materialId??n.materialKey??`H2O`),c=r.materials[o],l=Math.max(.03,Number(n.radius)||.14);l>m&&(m=l);let u=Number(n.restVol)||(2*l)**3*.96,d=Number.isFinite(Number(n.regime))?Number(n.regime):1,h=d===1?c.rhoLiquid:c.rhoSolid,g=Number(n.mass)||h*u,_=Number.isFinite(Number(n.temperatureK))?Number(n.temperatureK):d===1?Math.max(295,c.meltTempK+20):293.15,v=a*8;f[v+0]=0,f[v+1]=0,f[v+2]=0,f[v+3]=l,f[v+4]=n.isBath?-2:-1,f[v+5]=g,f[v+6]=o,f[v+7]=u;let y=a*12;p[y+0]=Number(n.position?.[0])||0,p[y+1]=Number(n.position?.[1])||0,p[y+2]=Number(n.position?.[2])||0,p[y+3]=l,p[y+4]=Number(n.velocity?.[0])||0,p[y+5]=Number(n.velocity?.[1])||0,p[y+6]=Number(n.velocity?.[2])||0,p[y+7]=-1,p[y+8]=_,p[y+9]=d===3?2:+(d===1),p[y+10]=0,p[y+11]=d}return Object.freeze({bodyCount:o,rigidParticleCount:s,freeParticleCount:c,particleCount:u,maxParticleRadius:m,materialTable:r,bodiesData:d,localPartData:f,worldPartData:p})}var D=`
struct HybridParams {
  body_count: u32,
  particle_count: u32,
  grid_x: u32,
  grid_y: u32,
  grid_z: u32,
  cell_count: u32,
  mat_count: u32,
  step_index: u32,

  dt: f32,
  contact_omega: f32,    // natural contact frequency sqrt(k / m_eff) -> CFL-stable across 20x density contrast!
  sph_h: f32,            // SPH smoothing kernel radius (~2.65 * r)
  sph_c_sound: f32,      // WCSPH speed of sound (~20 m/s)

  thermal_gain: f32,     // visual/interactive Fourier thermal conduction rate
  fracture_gain: f32,    // impact stress -> brittle fracture sensitivity
  drag_linear: f32,
  max_speed: f32,

  gravity: vec4<f32>,    // xyz = gravity m/s^2, w = enable_box_bounds (1 or 0)
  box_min: vec4<f32>,    // xyz = domain min corner, w = sph_visc_scale
  box_max: vec4<f32>,    // xyz = domain max corner, w = sph_tension_scale
  grid_origin_inv: vec4<f32>, // xyz = grid min corner, w = inv_cell_size
  sphere_pos_r: vec4<f32>,    // xyz = wrecking sphere world pos, w = sphere radius (<=0 disables)
  sphere_vel_t: vec4<f32>,    // xyz = wrecking sphere velocity, w = sphere temperature K
  env_thermo: vec4<f32>,      // x = floor temp K, y = ambient temp K, z = floor_heat_gain, w = general_rxn_gain
  bath_flags: vec4<f32>,      // x = bath_thermal_on (1/0), y = bath_chem_gain, z = bath_conv_nu, w = ceiling_temp_k
  em_shock_flags: vec4<f32>,  // x = shock_eos_gain, y = capillary_wetting_gain, z = em_coil_current_a, w = em_freq_hz
  em_coil_pos_r: vec4<f32>,   // xyz = induction coil center, w = coil radius (<=0 disables analytical coil)
  fourier_scale_pad: vec4<f32>, // x = explicit Fourier length-scale factor (1.0 for 1:1 full-scale machines; 1/L^2 ONLY for 10cm tabletop!), yzw = pad
};

struct MaterialRow {
  mech: vec4<f32>,      // x=rho_solid, y=rho_liquid, z=youngs_eff_norm, w=pugh_ratio
  thermo: vec4<f32>,    // x=melt_temp_k, y=boil_temp_k, z=cp_j_kg_k, w=thermal_cond_w_mk
  phase: vec4<f32>,     // x=latent_fus_j_kg, y=visc_liq_pa_s, z=surf_tension_n_m, w=fracture_stress_norm
  albedo: vec4<f32>,    // xyz=albedo_linear, w=metallic
  optics: vec4<f32>,    // xyz=f0_rgb, w=roughness
  surf: vec4<f32>,      // x=ior, y=transmission, z=restitution, w=friction_mu
  em_shock: vec4<f32>,  // x=sigma_s_m, y=chi_mag_eff, z=curie_temp_k, w=gruneisen_gamma
  plast_eos: vec4<f32>, // x=yield_stress_norm, y=hugoniot_s, z=c0_shock_ms, w=contact_angle_cos
};

struct HybridBody {
  pos_m: vec4<f32>,        // xyz = COM, w = mass_eff (<=0 inactive/static)
  quat: vec4<f32>,         // principal -> world
  lin_mom_drag: vec4<f32>, // xyz = world linear momentum P, w = linear_drag
  ang_mom_drag: vec4<f32>, // xyz = world angular momentum L, w = angular_drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bounding radius
  info: vec4<f32>,         // x=mat_id, y=shape_id, z=p_off, w=p_cnt
  thermo_scale: vec4<f32>, // x=avg_temp_k, y=intact_frac, z=render_scale, w=init_mass
  mesh_q_off: vec4<f32>,   // principal -> mesh quat
};

struct LocalPart {
  lpos_r: vec4<f32>,  // xyz = principal-frame local pos, w = radius
  pmeta: vec4<f32>,   // x = body_id (-1 if free), y = mass_i, z = mat_id, w = rest_vol_i
};

struct WorldPart {
  pos_r: vec4<f32>,   // xyz = world pos, w = radius
  vel_b: vec4<f32>,   // xyz = world vel, w = body_id (-1 if free)
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac [0..1], z = damage [0..1], w = regime (0=rigid,1=sph,2=fractured,3=vapor)
};

struct PartWrench {
  force_dt: vec4<f32>,   // xyz = total force (N), w = dT (K) thermal increment
  torque_str: vec4<f32>, // xyz = body contact torque (N*m), w = peak impact stress norm
  rxn_out: vec4<f32>,    // x = next_mat_id (-1 if unchanged), y = exothermic rxn_dT (K), z = impulse flag, w = reacted (0 or 1)
};

const PI_F: f32 = 3.14159265359;

fn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn quat_rotate_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return quat_rotate(vec4<f32>(-q.xyz, q.w), v);
}

fn axis_quat(axis_idx: u32, theta: f32) -> vec4<f32> {
  let s = sin(0.5 * theta);
  let c = cos(0.5 * theta);
  if (axis_idx == 0u) { return vec4<f32>(s, 0.0, 0.0, c); }
  if (axis_idx == 1u) { return vec4<f32>(0.0, s, 0.0, c); }
  return vec4<f32>(0.0, 0.0, s, c);
}

fn world_omega_from_L(q: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>) -> vec3<f32> {
  let L_b = quat_rotate_inv(q, L_world);
  let w_b = L_b / max(I_prin, vec3<f32>(1e-6));
  return quat_rotate(q, w_b);
}

// Dullweber-Leimkuhler-McLachlan (1997) 5-stage symmetric symplectic principal-axis free rotation
fn dlm_free_rotate(q_in: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>, dt: f32) -> vec4<f32> {
  var q = normalize(q_in);
  var L_b = quat_rotate_inv(q, L_world);

  let r0a = axis_quat(0u, (L_b.x / max(1e-6, I_prin.x)) * (0.5 * dt));
  q = quat_mul(q, r0a); L_b = quat_rotate_inv(r0a, L_b);

  let r1a = axis_quat(1u, (L_b.y / max(1e-6, I_prin.y)) * (0.5 * dt));
  q = quat_mul(q, r1a); L_b = quat_rotate_inv(r1a, L_b);

  let r2 = axis_quat(2u, (L_b.z / max(1e-6, I_prin.z)) * dt);
  q = quat_mul(q, r2); L_b = quat_rotate_inv(r2, L_b);

  let r1b = axis_quat(1u, (L_b.y / max(1e-6, I_prin.y)) * (0.5 * dt));
  q = quat_mul(q, r1b); L_b = quat_rotate_inv(r1b, L_b);

  let r0b = axis_quat(0u, (L_b.x / max(1e-6, I_prin.x)) * (0.5 * dt));
  q = normalize(quat_mul(q, r0b));
  return q;
}

fn cell_coords_for_pos(p: vec3<f32>, params: HybridParams) -> vec3<i32> {
  let rel = (p - params.grid_origin_inv.xyz) * params.grid_origin_inv.w;
  return clamp(
    vec3<i32>(floor(rel)),
    vec3<i32>(0),
    vec3<i32>(i32(params.grid_x) - 1, i32(params.grid_y) - 1, i32(params.grid_z) - 1)
  );
}

fn cell_linear_idx(c: vec3<i32>, params: HybridParams) -> u32 {
  return u32(c.x) + u32(c.y) * params.grid_x + u32(c.z) * params.grid_x * params.grid_y;
}
`,de=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> active_counters: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_cells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c < params.cell_count + 1u) {
    atomicStore(&cell_counts[c], 0u);
  }
  if (c < 5u) {
    // Clear per-substep regime counts [0..3] and step reaction count [4]; preserve [5] cumulative reaction count!
    atomicStore(&active_counters[c], 0u);
  }
}

@compute @workgroup_size(64)
fn scatter_and_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  let lp = local_parts[i];
  var wp = world_parts[i];
  let reg = u32(round(wp.thermo.w));

  if (reg == 0u && lp.pmeta.x >= 0.0) {
    let bi = u32(round(lp.pmeta.x));
    if (bi < params.body_count) {
      let b = bodies[bi];
      let m = b.pos_m.w;
      if (b.thermo_scale.y > 0.05) {
        let r_w = quat_rotate(b.quat, lp.lpos_r.xyz);
        let pos_w = b.pos_m.xyz + r_w;
        var vel_w = vec3<f32>(0.0);
        if (m > 0.0) {
          let v_cm = b.lin_mom_drag.xyz / m;
          let omega = world_omega_from_L(b.quat, b.inertia_r.xyz, b.ang_mom_drag.xyz);
          vel_w = v_cm + cross(omega, r_w);
        }
        wp.pos_r = vec4<f32>(pos_w, lp.lpos_r.w);
        wp.vel_b = vec4<f32>(vel_w, lp.pmeta.x);
        world_parts[i] = wp;
      } else {
        // Parent body dissolved -> ensure particle runs as free continuum/granular!
        wp.thermo.w = select(2.0, 1.0, wp.thermo.y >= 0.5);
        wp.vel_b.w = -1.0;
        world_parts[i] = wp;
      }
    }
  }

  let final_reg = u32(round(wp.thermo.w));
  if (final_reg == 0u) {
    atomicAdd(&active_counters[0], 1u);
  } else if (final_reg == 1u) {
    atomicAdd(&active_counters[1], 1u);
  } else if (final_reg == 2u) {
    atomicAdd(&active_counters[2], 1u);
  } else {
    atomicAdd(&active_counters[3], 1u);
  }

  let cc = cell_coords_for_pos(wp.pos_r.xyz, params);
  let cid = cell_linear_idx(cc, params);
  atomicAdd(&cell_counts[cid], 1u);
}
`,fe=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(4) var<storage, read_write> block_sums: array<u32>;

var<workgroup> smem: array<u32, 512>;

@compute @workgroup_size(256)
fn scan_cells_local(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = params.cell_count + 1u;
  let i0 = base + tid;
  let i1 = base + tid + 256u;

  smem[tid] = select(0u, cell_counts[i0], i0 < total);
  smem[tid + 256u] = select(0u, cell_counts[i1], i1 < total);

  // Up-sweep (reduce)
  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      smem[bi] = smem[bi] + smem[ai];
    }
    offset = offset << 1u;
  }

  if (tid == 0u) {
    block_sums[wid.x] = smem[511];
    smem[511] = 0u;
  }

  // Down-sweep
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let t = smem[ai];
      smem[ai] = smem[bi];
      smem[bi] = smem[bi] + t;
    }
  }
  workgroupBarrier();

  if (i0 < total) { cell_offsets[i0] = smem[tid]; }
  if (i1 < total) { cell_offsets[i1] = smem[tid + 256u]; }
}

@compute @workgroup_size(256)
fn scan_block_sums(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_blocks = (params.cell_count + 1u + 511u) / 512u;
  smem[tid] = select(0u, block_sums[tid], tid < n_blocks);
  smem[tid + 256u] = select(0u, block_sums[tid + 256u], tid + 256u < n_blocks);

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      smem[bi] = smem[bi] + smem[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) { smem[511] = 0u; }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let t = smem[ai];
      smem[ai] = smem[bi];
      smem[bi] = smem[bi] + t;
    }
  }
  workgroupBarrier();

  if (tid < n_blocks) { block_sums[tid] = smem[tid]; }
  if (tid + 256u < n_blocks) { block_sums[tid + 256u] = smem[tid + 256u]; }
}

@compute @workgroup_size(256)
fn scan_cells_add(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = params.cell_count + 1u;
  let add_val = block_sums[wid.x];
  let i0 = base + tid;
  let i1 = base + tid + 256u;
  if (i0 < total) {
    let v = cell_offsets[i0] + add_val;
    cell_offsets[i0] = v;
    cell_cursors[i0] = v;
  }
  if (i1 < total) {
    let v = cell_offsets[i1] + add_val;
    cell_offsets[i1] = v;
    cell_cursors[i1] = v;
  }
}
`,pe=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_indices: array<u32>;

@compute @workgroup_size(64)
fn bin_particles_csr(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let cc = cell_coords_for_pos(world_parts[i].pos_r.xyz, params);
  let cid = cell_linear_idx(cc, params);
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < params.particle_count) {
    sorted_indices[slot] = i;
  }
}
`,me=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(5) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(6) var<storage, read_write> sph_state: array<vec4<f32>>; // (rho, pressure, neighbor_cnt, boundary_psi)
@group(0) @binding(7) var<storage, read> active_counters: array<u32>;

@compute @workgroup_size(64)
fn sph_density_pressure(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  // Scale-adaptive dormancy: 0 fluid pressure work when no liquid continuum particles exist!
  if (active_counters[1] == 0u) {
    sph_state[i] = vec4<f32>(0.0);
    return;
  }

  let wp_i = world_parts[i];
  let reg_i = u32(round(wp_i.thermo.w));
  if (reg_i == 3u) {
    sph_state[i] = vec4<f32>(0.0);
    return;
  }

  let lp_i = local_parts[i];
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];
  let h = params.sph_h;
  let h2 = h * h;
  let h9 = h2 * h2 * h2 * h2 * h;
  let poly6_c = 315.0 / (64.0 * PI_F * max(1e-9, h9));

  let pi = wp_i.pos_r.xyz;
  let cc = cell_coords_for_pos(pi, params);

  var sigma = 0.0;
  var w_liq_vol = 0.0;
  var w_sol_vol = 0.0;
  var n_cnt = 0.0;

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          let wp_j = world_parts[j];
          let reg_j = u32(round(wp_j.thermo.w));
          if (reg_j == 3u) { continue; } // Vapor does not pressurize liquid hydrostatic density!
          let d = pi - wp_j.pos_r.xyz;
          let r2 = dot(d, d);
          if (r2 >= h2) { continue; }
          let diff = h2 - r2;
          let w = poly6_c * diff * diff * diff;
          let lp_j = local_parts[j];
          let vj_w = lp_j.pmeta.w * w;
          sigma = sigma + vj_w;
          if (reg_j == 1u) {
            w_liq_vol = w_liq_vol + vj_w;
          } else if (j != i) {
            w_sol_vol = w_sol_vol + vj_w;
          }
          n_cnt = n_cnt + 1.0;
        }
      }
    }
  }

  // For SOLID particles (reg == 0u rigid or 2u frozen/shattered): store exact local liquid submersion
  // fraction sub_frac in sph_state.y and total liquid kernel volume w_liq_vol in sph_state.z
  // so coupled forces distribute EXACT momentum-conserving Archimedes buoyancy across liquid neighbors!
  if (reg_i != 1u) {
    if (w_liq_vol <= 1e-7) {
      sph_state[i] = vec4<f32>(0.0);
      return;
    }
    let w_avail = max(0.08, 0.26 - w_sol_vol * 0.50);
    let sub_frac = clamp(w_liq_vol / w_avail, 0.0, 1.0);
    sph_state[i] = vec4<f32>(0.0, sub_frac, w_liq_vol, n_cnt);
    return;
  }

  // Analytical boundary volume displacement from the moving Actuator / Wrecking Sphere -> smooth bow wave & wake!
  let sp_r = params.sphere_pos_r.w;
  if (sp_r > 0.0) {
    let d_surf = length(pi - params.sphere_pos_r.xyz) - sp_r;
    if (d_surf < h) {
      let q_s = clamp(1.0 - max(0.0, d_surf) / max(1e-4, h), 0.0, 1.0);
      sigma = sigma + 0.50 * q_s * q_s * q_s;
    }
  }

  let rho0 = max(100.0, mat_i.mech.y);
  let rho_raw = rho0 * sigma;
  let ratio = clamp(sigma, 0.5, 2.2);
  // Calm, CFL-stable Weakly-Compressible Tait EOS (gamma = 3, strictly non-negative -> zero tensile clumping!)
  let c_s = params.sph_c_sound * sqrt(clamp(mat_i.mech.z, 0.45, 1.45));
  let B = (rho0 * c_s * c_s) / 3.0;
  let pressure = max(0.0, B * (ratio * ratio * ratio - 1.0));
  sph_state[i] = vec4<f32>(rho_raw, pressure, n_cnt, rho0);
}
`,he=`
${`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(6) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(7) var<storage, read> sph_state: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read_write> part_wrench: array<PartWrench>;
`}
${m}

fn zeta_from_restitution(e: f32) -> f32 {
  let ec = clamp(e, 0.08, 0.95);
  let ln_e = log(ec);
  return clamp(-ln_e / sqrt(PI_F * PI_F + ln_e * ln_e), 0.05, 0.95);
}

@compute @workgroup_size(64)
fn solve_coupled_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  let wp_i = world_parts[i];
  let lp_i = local_parts[i];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let vi = wp_i.vel_b.xyz;
  let bi_f = wp_i.vel_b.w;
  let reg_i = u32(round(wp_i.thermo.w));
  let Ti = wp_i.thermo.x;
  let mi = max(1e-4, lp_i.pmeta.y);
  let Vi = max(1e-6, lp_i.pmeta.w);
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];

  let is_rigid_i = (reg_i == 0u && bi_f >= 0.0);
  var lever_i = vec3<f32>(0.0);
  var omega_i = vec3<f32>(0.0);
  if (is_rigid_i) {
    let b_i = bodies[u32(round(bi_f))];
    lever_i = pi - b_i.pos_m.xyz;
    if (b_i.pos_m.w > 0.0) {
      omega_i = world_omega_from_L(b_i.quat, b_i.inertia_r.xyz, b_i.ang_mom_drag.xyz);
    }
  }

  let h = params.sph_h;
  let h2 = h * h;
  let h6 = h2 * h2 * h2;
  let h9 = h6 * h2 * h;
  let poly6_c = 315.0 / (64.0 * PI_F * max(1e-9, h9));
  let spiky_grad_c = -45.0 / (PI_F * max(1e-9, h6));
  let visc_lap_c = 45.0 / (PI_F * max(1e-9, h6));
  let sph_i = sph_state[i];
  let p_i = sph_i.y;

  var f_sum = vec3<f32>(0.0);
  var t_sum = vec3<f32>(0.0);
  var heat_power_w = 0.0; // External reservoir / dissipative Watts (J/s)
  var pair_dQ_j = 0.0;    // Exact pairwise-conserving Joules (dQ_ij === -dQ_ji!)
  var peak_stress = 0.0;
  let heat_cap_j_k = max(0.05, mi * mat_i.thermo.z);
  let fourier_sc = max(0.01, params.fourier_scale_pad.x);
  let th_dt_scale = params.dt * params.thermal_gain * fourier_sc;

  let cc = cell_coords_for_pos(pi, params);
  let omega_n = params.contact_omega;
  let k_cond_i = mat_i.thermo.w;
  let is_bath_i = (lp_i.pmeta.x < -1.5);
  let bath_thermo_on = (params.bath_flags.x > 0.5);
  let bath_nu = max(1.0, params.bath_flags.z);
  let thermo_active_i = (!is_bath_i) || bath_thermo_on;

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];

        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }

          let wp_j = world_parts[j];
          let bj_f = wp_j.vel_b.w;
          let reg_j = u32(round(wp_j.thermo.w));
          // Skip rigid intra-body pairs except internal Fourier thermal diffusion!
          let same_rigid_body = (is_rigid_i && reg_j == 0u && bi_f == bj_f);

          let dp = pi - wp_j.pos_r.xyz;
          let dist2 = dot(dp, dp);
          let rj = wp_j.pos_r.w;
          let r_sum = ri + rj;
          if (dist2 >= h2 || dist2 < 1e-10) { continue; }
          let dist = sqrt(dist2);
          let n = dp / dist;

          let lp_j = local_parts[j];
          let mat_j = materials[min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u)];
          let Tj = wp_j.thermo.x;
          let is_bath_j = (lp_j.pmeta.x < -1.5);
          let thermo_pair_ok = thermo_active_i && ((!is_bath_j) || bath_thermo_on);

          // 1. Pairwise Energy-Conserving Semi-Implicit Fourier + Convective Nusselt + Stefan-Boltzmann Exchange
          //    Uses exact harmonic heat capacity C_harm = C_i*C_j/(C_i+C_j) and exponential relaxation
          //    dQ_ij = (Tj - Ti) * C_harm * min(0.08, 1 - exp(-G_pair * dt * gain * fourier / C_harm)):
          //    strictly symmetric (dQ_ij == -dQ_ji bit-for-bit!), unconditionally stable (zero Euler blowup!),
          //    and exact small-dt Fourier + Stefan-Boltzmann limit!
          if (thermo_pair_ok) {
            let r_pair = 0.5 * (ri + rj);
            let area_eff = PI_F * r_pair * r_pair;
            var G_pair = 0.0;
            if (dist < r_sum * 1.38) {
              let k_eff = (2.0 * k_cond_i * mat_j.thermo.w) / max(0.05, k_cond_i + mat_j.thermo.w);
              let contact_w = clamp(1.38 - dist / max(1e-4, r_sum), 0.0, 1.0);
              let v_rel_th = length(vi - wp_j.vel_b.xyz);
              // Wall-to-bath interface carries full nucleate-boiling Nusselt (bath_nu), while bulk
              // bath-to-bath liquid uses bounded natural convection (min(bath_nu, 8.0)) so boiling
              // boundary layers aren't unphysically shorted into bulk water (100% symmetric in i <-> j!)
              let bath_pair_nu = select(min(bath_nu, 8.0), bath_nu, is_bath_i != is_bath_j);
              let conv_mult = select(1.0, bath_pair_nu * (1.0 + clamp(v_rel_th * 0.25, 0.0, 1.2)), is_bath_i || is_bath_j);
              G_pair = G_pair + k_eff * area_eff / max(0.04, dist) * contact_w * conv_mult;
            }
            // Exact symmetric Stefan-Boltzmann radiative conductance:
            //   sigma * (Tj^4 - Ti^4) == (56.70374 * (ti_k + tj_k) * (ti_k^2 + tj_k^2)) * (Tj - Ti)
            let ti_k = min(Ti, 2800.0) * 1e-3;
            let tj_k = min(Tj, 2800.0) * 1e-3;
            let rad_w = clamp(1.0 - dist / max(1e-4, h), 0.0, 1.0);
            let eps_rad = select(0.55, 0.24, reg_i == 3u || reg_j == 3u);
            G_pair = G_pair + eps_rad * 56.70374 * area_eff * (ti_k + tj_k) * (ti_k * ti_k + tj_k * tj_k) * rad_w * rad_w;

            let C_j = max(0.05, max(1e-4, lp_j.pmeta.y) * mat_j.thermo.z);
            let C_harm = (heat_cap_j_k * C_j) / max(1e-6, heat_cap_j_k + C_j);
            let alpha_pair = (G_pair * th_dt_scale) / max(1e-6, C_harm);
            let relax_pair = min(0.10, 1.0 - exp(-alpha_pair));
            pair_dQ_j = pair_dQ_j + (Tj - Ti) * C_harm * relax_pair;
          }

          if (same_rigid_body) { continue; }

          // 1b. Impermeable static solid wall reflection for gas/vapor (reg == 3u) so gases flow around
          //     and transfer heat along static metal baffles/tubes instead of ghosting through solid walls!
          if (reg_i == 3u && reg_j == 0u && bj_f >= 0.0 && dist < r_sum * 0.98) {
            let b_wall = bodies[u32(round(bj_f))];
            if (!(b_wall.pos_m.w > 0.0)) {
              let ov_g = min(r_sum * 0.98 - dist, 0.55 * r_sum);
              let vn_g = dot(vi, n);
              let k_g = mi * omega_n * omega_n * 0.55;
              let c_g = 1.15 * sqrt(max(1e-6, k_g * mi));
              let fn_g = max(0.0, k_g * ov_g + select(0.0, -c_g * vn_g, vn_g < 0.0));
              f_sum = f_sum + fn_g * n;
            }
            continue;
          }

          let mj = max(1e-4, lp_j.pmeta.y);
          let Vj = max(1e-6, lp_j.pmeta.w);
          let is_fluid_i = (reg_i == 1u);
          let is_fluid_j = (reg_j == 1u);
          let is_solid_i = (reg_i == 0u || reg_i == 2u);
          let is_solid_j = (reg_j == 0u || reg_j == 2u);

          // 2. LOCALIZED MULTIPHASE SPH FLUID <-> FLUID (Symmetric Hu-Adams Volume Form -> exact Newton's 3rd Law across all densities!)
          if (is_fluid_i && is_fluid_j) {
            let sph_j = sph_state[j];
            let p_j = sph_j.y;
            let q = h - dist;
            let grad_w_mag = spiky_grad_c * q * q; // negative
            let f_press = -Vi * Vj * (p_i + p_j) * grad_w_mag * n;

            // Physical dynamic viscosity Laplacian + Andrade sub-melting thickening when cooling near T_m!
            let cool_factor = clamp((mat_i.thermo.x - Ti) / 35.0, 0.0, 1.0);
            let mu_eff = (0.5 * (mat_i.phase.y + mat_j.phase.y) * 20.0 + 0.09 + 0.90 * cool_factor) * params.box_min.w;
            let lap_w = visc_lap_c * q;
            let f_visc = Vi * Vj * mu_eff * (wp_j.vel_b.xyz - vi) * lap_w;

            // Akinci (2013) surface tension cohesion scaled by real Gate 1-2 gamma_surf (N/m)!
            let gamma_pair = 0.5 * (mat_i.phase.z + mat_j.phase.z) * params.box_max.w;
            let u = dist / h;
            let coh_k = select(
              2.0 * pow(max(0.0, 1.0 - u), 3.0) * pow(u, 3.0) - (1.0 / 64.0),
              pow(max(0.0, 1.0 - u), 3.0) * pow(u, 3.0),
              u > 0.5
            );
            let f_coh = -gamma_pair * mi * 10.0 * clamp(coh_k, -0.012, 0.045) * n;

            // Mild core separation preventing complete overlap under heavy compression
            var f_core = vec3<f32>(0.0);
            if (dist < r_sum * 0.72) {
              let ov = r_sum * 0.72 - dist;
              f_core = n * (mi * omega_n * omega_n * 0.35 * ov);
            }
            f_sum = f_sum + f_press + f_visc + f_coh + f_core;
            continue;
          }

          // 3. TWO-WAY FLUID <-> SOLID COUPLING (Exact Momentum-Conserving Archimedes Buoyancy + Critically-Damped Volume Displacement!)
          //    - Exact Newton's 3rd Law pair exchange: F_ij == -F_ji for EVERY solid/fluid pair!
          //    - Zero floor suction cup, zero free-surface half-buoyancy, exact 1.000x rho_fluid * V_solid * (-g)
          //      for ALL materials & phases (Li 534, K 862, rigid & newly frozen H2O Ice 917, Na 968 float;
          //      Ca 1550, Al 2700, Fe 7874, Au 19300, and frozen Sn 7265 in molten Sn 6990 sink cleanly)!
          if (is_fluid_i && is_solid_j) {
            let sph_j = sph_state[j];
            let sub_j = sph_j.y;
            let w_liq_j = sph_j.z;
            let q = h - dist;
            let diff_p6 = h2 - dist2;
            let w_ij = poly6_c * diff_p6 * diff_p6 * diff_p6;
            // Equal-and-opposite Archimedes reaction pulling displaced fluid DOWN underneath buoyant solids!
            var f_arch_react = vec3<f32>(0.0);
            if (sub_j > 0.0 && w_liq_j > 1e-7) {
              let share_ij = clamp((Vi * w_ij) / w_liq_j, 0.0, 1.0);
              f_arch_react = params.gravity.xyz * (sub_j * mat_i.mech.y * Vj * share_ij);
            }
            let mu_sf = (mat_i.phase.y * 20.0 + 0.08) * params.box_min.w;
            let f_v = Vi * Vj * mu_sf * (wp_j.vel_b.xyz - vi) * (visc_lap_c * q);
            var f_rep = vec3<f32>(0.0);
            // Smooth fluid-scale volume exclusion (1.02 for rigid bodies; 0.88 with low hydrodynamic slip damping for free frozen/shattered grains
            // so BOTH small-Δρ/ρ buoyant H2O ice (-8.3%) floats cleanly to the surface AND dense frozen Sn (+3.9%) sinks cleanly through molten Sn!)
            let is_free_sol_j = reg_j == 2u;
            let r_excl = r_sum * select(1.02, 0.84, is_free_sol_j);
            if (dist < r_excl) {
              let ov = min(r_excl - dist, 0.65 * r_sum);
              let m_eff_sf = (mi * mj) / max(1e-5, mi + mj);
              let k_sf = m_eff_sf * omega_n * omega_n * select(0.75, 0.15, is_free_sol_j);
              let c_sf = select(0.95, 0.24, is_free_sol_j) * sqrt(max(1e-6, k_sf * m_eff_sf));
              let v_rel = vi - wp_j.vel_b.xyz;
              let vn = dot(v_rel, n);
              let f_n = max(0.0, k_sf * ov - c_sf * vn);
              let f_d = -(v_rel - vn * n) * (m_eff_sf * select(0.65, 0.0, is_free_sol_j));
              f_rep = f_n * n + f_d;
            }
            f_sum = f_sum + f_arch_react + f_v + f_rep;
            continue;
          }
          if (is_solid_i && is_fluid_j) {
            let sub_i = sph_i.y;
            let w_liq_i = sph_i.z;
            let q = h - dist;
            let diff_p6 = h2 - dist2;
            let w_ij = poly6_c * diff_p6 * diff_p6 * diff_p6;
            // Exact Archimedes upward buoyancy F = -sub_i * rho_fluid * V_solid * g distributed over liquid neighbors!
            var f_arch = vec3<f32>(0.0);
            if (sub_i > 0.0 && w_liq_i > 1e-7) {
              let share_ij = clamp((Vj * w_ij) / w_liq_i, 0.0, 1.0);
              f_arch = -params.gravity.xyz * (sub_i * mat_j.mech.y * Vi * share_ij);
            }
            let mu_sf = (mat_j.phase.y * 20.0 + 0.08) * params.box_min.w;
            let f_v = Vi * Vj * mu_sf * (wp_j.vel_b.xyz - vi) * (visc_lap_c * q);
            var f_rep = vec3<f32>(0.0);
            let is_free_sol_i = reg_i == 2u;
            let r_excl = r_sum * select(1.02, 0.84, is_free_sol_i);
            if (dist < r_excl) {
              let ov = min(r_excl - dist, 0.65 * r_sum);
              let m_eff_sf = (mi * mj) / max(1e-5, mi + mj);
              let k_sf = m_eff_sf * omega_n * omega_n * select(0.75, 0.15, is_free_sol_i);
              let c_sf = select(0.95, 0.24, is_free_sol_i) * sqrt(max(1e-6, k_sf * m_eff_sf));
              let v_rel = vi - wp_j.vel_b.xyz;
              let vn = dot(v_rel, n);
              let f_n = max(0.0, k_sf * ov - c_sf * vn);
              let f_d = -(v_rel - vn * n) * (m_eff_sf * select(0.65, 0.0, is_free_sol_i));
              f_rep = f_n * n + f_d;
            }
            let f_fluid = f_arch + f_v + f_rep;
            f_sum = f_sum + f_fluid;
            if (is_rigid_i) {
              t_sum = t_sum + cross(lever_i - ri * n, f_fluid);
            }
            continue;
          }

          // 4. SOLID <-> SOLID REDUCED-MASS HERTZ-MINDLIN + COULOMB FRICTION + VON MISES PLASTICITY + MIE-GRUNEISEN SHOCK
          if (dist < r_sum && reg_i != 3u && reg_j != 3u) {
            let overlap = min(r_sum - dist, 0.55 * r_sum);
            var is_static_j = false;
            var omega_j = vec3<f32>(0.0);
            if (reg_j == 0u && bj_f >= 0.0) {
              let b_j = bodies[u32(round(bj_f))];
              if (b_j.pos_m.w > 0.0) {
                omega_j = world_omega_from_L(b_j.quat, b_j.inertia_r.xyz, b_j.ang_mom_drag.xyz);
              } else {
                is_static_j = true;
              }
            }
            let m_eff = select((mi * mj) / max(1e-5, mi + mj), mi, is_static_j);
            // Pairwise effective Young's modulus scale from Gate 1-2 bank
            let e_pair = (2.0 * mat_i.mech.z * mat_j.mech.z) / max(0.1, mat_i.mech.z + mat_j.mech.z);
            let k_pair = m_eff * omega_n * omega_n * e_pair;
            let e_rest = 0.5 * (mat_i.surf.z + mat_j.surf.z);
            let zeta = zeta_from_restitution(e_rest);
            let c_pair = 2.0 * zeta * sqrt(max(1e-6, k_pair * m_eff));
            let mu_pair = 0.5 * (mat_i.surf.w + mat_j.surf.w);

            let r_arm_i = ri - 0.5 * overlap;
            let r_arm_j = rj - 0.5 * overlap;
            let vc_i = vi + cross(omega_i, -r_arm_i * n);
            let vc_j = wp_j.vel_b.xyz + cross(omega_j, r_arm_j * n);
            let v_rel = vc_i - vc_j;
            let vn = dot(v_rel, n);

            // Normalized impact stress sigma ~ (impact_speed * sqrt(rho_j / rho_i) + strain * E_pair)
            let strain = overlap / max(1e-4, r_sum);
            let impact_v = max(0.0, -vn);
            let mass_imp = sqrt(clamp(mat_j.mech.x / max(100.0, mat_i.mech.x), 0.15, 12.0));
            let stress_ij = (impact_v * 0.16 * mass_imp + strain * 1.4 * e_pair) * params.fracture_gain;
            peak_stress = max(peak_stress, stress_ij);

            // Von Mises ductile plastic yield (for Pugh K/G >= 1.75 metals) -> inelastic indentation + Taylor-Quinney heating!
            let is_ductile_i = (mat_i.mech.w >= 1.75);
            let yield_norm_i = max(0.15, mat_i.plast_eos.x);
            let yield_excess = select(0.0, max(0.0, stress_ij - yield_norm_i), is_ductile_i);
            let plast_soften = 1.0 / (1.0 + yield_excess * 0.45);
            if (thermo_active_i && yield_excess > 0.01 && impact_v > 0.25) {
              // Taylor-Quinney beta = 0.90 of plastic work converts irreversibly into thermal heat!
              heat_power_w = heat_power_w + 0.90 * yield_excess * impact_v * mi * 28.0;
            }

            // Nonlinear Hertzian softening + optional Mie-Gruneisen Rankine-Hugoniot shock stiffening & shock heating!
            var f_spring = k_pair * overlap * (0.65 + 0.70 * sqrt(strain)) * plast_soften;
            if (params.em_shock_flags.x > 0.001 && (impact_v > 3.5 || strain > 0.08)) {
              let shock_g = params.em_shock_flags.x;
              let rho0_i = max(100.0, mat_i.mech.x);
              let c0_i = max(400.0, mat_i.plast_eos.z);
              let s_hug = max(0.8, mat_i.plast_eos.y);
              let gamma_mg = max(0.3, mat_i.em_shock.w);
              // Map contact volumetric compression & shock Mach number into Rankine-Hugoniot Hugoniot compression eta
              let eta_shock = clamp(strain * 0.42 + impact_v * 0.0045, 0.0, 0.38);
              let p_mg = eval_mie_gruneisen_shock_pressure(eta_shock, rho0_i, c0_i, s_hug, gamma_mg, 0.0, 0.0).x;
              let p_ref = rho0_i * c0_i * c0_i;
              let shock_boost = clamp((p_mg / max(1e5, p_ref)) * 3.2 * shock_g, 0.0, 2.8);
              f_spring = f_spring * (1.0 + shock_boost);
              if (thermo_active_i && impact_v > 3.5) {
                // Rankine-Hugoniot shock specific internal energy dE = 0.5 * P_H * eta / rho0 -> shock heating!
                let shock_w = (0.5 * p_mg * eta_shock / rho0_i) * mi * 0.025 * shock_g;
                heat_power_w = heat_power_w + clamp(shock_w, 0.0, 2.5e5);
              }
            }
            let f_damp = select(0.0, -c_pair * vn, vn < 0.0);
            let f_n = max(0.0, f_spring + f_damp);

            let vt = v_rel - vn * n;
            let vtm = length(vt);
            var f_t = vec3<f32>(0.0);
            if (vtm > 1e-5) {
              let f_t_mag = min(mu_pair * f_n, c_pair * 1.6 * vtm);
              f_t = -(vt / vtm) * f_t_mag;
            }
            let f_c = f_n * n + f_t;
            f_sum = f_sum + f_c;
            if (is_rigid_i) {
              t_sum = t_sum + cross(lever_i - r_arm_i * n, f_c);
            }
          }
        }
      }
    }
  }

  // 5. INTERACTIVE THERMAL / KINETIC WRECKING SPHERE COLLISION + FOURIER HEATING
  let sp_r = params.sphere_pos_r.w;
  if (sp_r > 0.0) {
    let dp_s = pi - params.sphere_pos_r.xyz;
    let d_s = length(dp_s);
    let touch_r = sp_r + ri;
    if (d_s > 1e-5 && d_s < touch_r + ri * 0.85) {
      let n_s = dp_s / d_s;
      let T_sphere = params.sphere_vel_t.w;
      // Direct thermal conduction + convective boundary-layer heating from the sphere
      if (thermo_active_i) {
        let prox = clamp(1.0 - max(0.0, d_s - touch_r) / max(0.05, ri * 0.85), 0.0, 1.0);
        let k_sp = max(25.0, k_cond_i);
        let sp_conv = select(1.0, bath_nu * 0.65, is_bath_i);
        heat_power_w = heat_power_w + k_sp * (PI_F * ri * ri) * (T_sphere - Ti) / max(0.06, ri) * prox * 2.4 * sp_conv;
      }

      let touch_eff = select(touch_r, sp_r + ri * 1.06, reg_i == 1u);
      if (d_s < touch_eff) {
        let ov = min(touch_eff - d_s, 0.72 * ri);
        let v_rel = (vi + cross(omega_i, -ri * n_s)) - params.sphere_vel_t.xyz;
        let vn = dot(v_rel, n_s);
        let k_w = select(
          mi * omega_n * omega_n * clamp(mat_i.mech.z, 0.5, 2.2) * 1.25,
          mi * omega_n * omega_n * 1.15,
          reg_i == 1u
        );
        let c_w = select(
          2.0 * zeta_from_restitution(mat_i.surf.z) * sqrt(max(1e-6, k_w * mi)),
          2.0 * sqrt(max(1e-6, k_w * mi)),
          reg_i == 1u
        );
        let f_n = select(
          max(0.0, k_w * ov + select(0.0, -c_w * vn, vn < 0.0)),
          max(0.0, k_w * ov - c_w * vn),
          reg_i == 1u
        );
        let vt = v_rel - vn * n_s;
        let vtm = length(vt);
        let f_t = select(
          select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mat_i.surf.w * f_n, c_w * 1.4 * vtm), vtm > 1e-5),
          -vt * (mi * 4.2),
          reg_i == 1u
        );
        let f_sp = f_n * n_s + f_t;
        f_sum = f_sum + f_sp;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n_s, f_sp);
        }
        let impact_v = max(0.0, -vn);
        peak_stress = max(peak_stress, (impact_v * 0.22 + (ov / max(1e-4, ri)) * 0.8) * params.fracture_gain);
      }
    }
  }

  // 6. CONTAINMENT BOX WALLS + HEATED/COOLED LABORATORY FLOOR PLATE
  if (params.gravity.w > 0.5) {
    let bmin = params.box_min.xyz;
    let bmax = params.box_max.xyz;
    let k_wall = mi * omega_n * omega_n * clamp(mat_i.mech.z, 0.5, 2.0);
    let c_wall = 2.0 * zeta_from_restitution(mat_i.surf.z) * sqrt(max(1e-6, k_wall * mi));
    let mu_wall = mat_i.surf.w;

    // Floor thermal conduction when particle rests within 1.8*r of floor y = bmin.y,
    // plus convective / radiative heat exchange with heated/cryogenic laboratory plate,
    // AND cold condenser ceiling plate at y = bmax.y so rising steam condenses and rains back down!
    if (thermo_active_i) {
      let floor_gap = max(0.0, pi.y - (bmin.y + ri));
      let T_floor = params.env_thermo.x;
      let fl_conv = select(1.0, bath_nu * 0.55, is_bath_i);
      if (floor_gap < ri * 1.8) {
        let f_prox = clamp(1.0 - floor_gap / max(0.04, ri * 1.8), 0.0, 1.0);
        let k_fl = max(18.0, k_cond_i);
        heat_power_w = heat_power_w + k_fl * (PI_F * ri * ri) * (T_floor - Ti) / max(0.05, ri) * f_prox * params.env_thermo.z * fl_conv;
      }
      if (floor_gap < 3.5) {
        let rad_view = 1.0 / (1.0 + floor_gap * floor_gap * 0.65);
        heat_power_w = heat_power_w + 22.0 * (PI_F * ri * ri) * (T_floor - Ti) * rad_view * select(1.0, 2.2, is_bath_i) * min(1.0, params.env_thermo.z);
      }

      // Cold condenser ceiling plate at y = bmax.y (Nusselt film condensation for rising vapor reg == 3u!)
      let T_ceil = params.bath_flags.w;
      let ceil_gap = max(0.0, (bmax.y - ri) - pi.y);
      if (ceil_gap < ri * 3.0) {
        let c_prox = clamp(1.0 - ceil_gap / max(0.05, ri * 3.0), 0.0, 1.0);
        let k_cl = max(24.0, k_cond_i);
        let cl_conv = select(1.0, max(5.5, bath_nu) * 2.4, reg_i == 3u);
        heat_power_w = heat_power_w + k_cl * (PI_F * ri * ri) * (T_ceil - Ti) / max(0.05, ri) * c_prox * params.env_thermo.z * cl_conv;
      }
      if (ceil_gap < 4.0) {
        let ceil_view = 1.0 / (1.0 + ceil_gap * ceil_gap * 0.45);
        // Cold condenser ceiling (T_ceil < Ti) condenses rising vapor ONLY when plate thermal coupling (floorHeatGain) is active!
        // Insulated adiabatic chambers (floorHeatGain == 0.0, e.g., steam boiler jacket) have zero spurious ceiling heat sink!
        let ceil_gain = select(0.0, select(min(1.0, params.env_thermo.z), 1.0, T_ceil <= Ti), params.env_thermo.z > 0.001);
        heat_power_w = heat_power_w + 42.0 * (PI_F * ri * ri) * (T_ceil - Ti) * ceil_view * select(1.0, 3.6, reg_i == 3u) * ceil_gain;
      }
    }

    for (var ax = 0u; ax < 3u; ax = ax + 1u) {
      let c = pi[ax];
      if (c - ri < bmin[ax]) {
        let ov = min((bmin[ax] + ri) - c, ri);
        var n = vec3<f32>(0.0); n[ax] = 1.0;
        let vc = vi + cross(omega_i, -ri * n);
        let vn = dot(vc, n);
        let fn_w = max(0.0, k_wall * ov + select(0.0, -c_wall * vn, vn < 0.0));
        let vt = vc - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mu_wall * fn_w, c_wall * 1.4 * vtm), vtm > 1e-5);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n, fw);
        }
        if (ax == 1u) {
          peak_stress = max(peak_stress, max(0.0, -vn) * 0.14 * params.fracture_gain);
        }
      } else if (c + ri > bmax[ax]) {
        let ov = min((c + ri) - bmax[ax], ri);
        var n = vec3<f32>(0.0); n[ax] = -1.0;
        let vc = vi + cross(omega_i, -ri * n);
        let vn = dot(vc, n);
        let fn_w = max(0.0, k_wall * ov + select(0.0, -c_wall * vn, vn < 0.0));
        let vt = vc - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mu_wall * fn_w, c_wall * 1.4 * vtm), vtm > 1e-5);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n, fw);
        }
      }
    }
  }

  // 7. ELECTROMAGNETIC INDUCTION FORGE & LORENTZ MAGNETIC LEVITATION (Gate 1-2 sigma, chi, Curie T_C!)
  //    Dormant (0 cost) when params.em_shock_flags.z <= 0 or coil radius <= 0.
  //    High-conductivity metals (Cu, Al, Au, Fe) experience eddy-current Joule heating (P ~ sigma * (w * B)^2 * V)
  //    and repulsive AC Lorentz eddy levitation + ferromagnetic Kelvin dipole pull below Curie temp T_C;
  //    insulating dielectrics (SiO2 glass, NaCl, H2O) have sigma ~ 0 and stay completely cold!
  let coil_I = params.em_shock_flags.z;
  let coil_r = params.em_coil_pos_r.w;
  if (coil_I > 0.001 && coil_r > 0.05) {
    let rel_c = pi - params.em_coil_pos_r.xyz;
    let rho_xz = length(rel_c.xz);
    let dy_c = rel_c.y;
    // Smooth dipole-ring solenoid field magnitude B(r, y) peaking at coil center
    let d_eff2 = rho_xz * rho_xz + dy_c * dy_c + coil_r * coil_r;
    let B_peak = (4.0e-7 * PI_F * coil_I * 28.0) / max(0.25, 2.0 * coil_r);
    let r_rat = (coil_r * coil_r) / d_eff2;
    let falloff = r_rat * sqrt(r_rat);
    let B_loc = B_peak * falloff;
    let sigma_i = max(0.0, mat_i.em_shock.x);
    let omega_em = 2.0 * PI_F * max(50.0, params.em_shock_flags.w);

    // Eddy-current Joule heating with skin-depth saturation for high-sigma metals!
    if (thermo_active_i && sigma_i > 10.0) {
      let mu0_f = 4.0e-7 * PI_F;
      let delta_skin = sqrt(2.0 / max(1e-6, omega_em * mu0_f * sigma_i));
      let eff_frac = clamp(delta_skin / max(0.02, ri), 0.06, 1.0);
      // Scale smoothly across real metallic conductivities (sigma ~ 1e6..6e7 S/m) while keeping insulators at 0 W!
      let cond_factor = clamp(log(1.0 + sigma_i * 1e-4) / 8.8, 0.0, 1.4);
      let p_eddy = cond_factor * eff_frac * (B_loc * B_loc) * (omega_em * 1e-3) * Vi * 3.8e6;
      heat_power_w = heat_power_w + clamp(p_eddy, 0.0, 2.2e5);
    }

    // AC Lenz-law eddy-current levitation thrust + ferromagnetic Kelvin pull (vanishes above Curie T_C!)
    if (sigma_i > 100.0 || abs(mat_i.em_shock.y) > 1e-4) {
      let grad_dir = normalize(rel_c + vec3<f32>(0.0, 0.15, 0.0));
      let grad_B2 = (3.0 * B_loc * B_loc) / max(0.25, sqrt(d_eff2));
      // Eddy diamagnetic repulsion pushes conductors UP & toward axis saddle above coil
      let eddy_rep = clamp(log(1.0 + sigma_i * 1e-4) / 8.8, 0.0, 1.2) * (B_loc * B_loc) * Vi * 1.4e4;
      var f_em = vec3<f32>(-rel_c.x * 0.35, 1.0, -rel_c.z * 0.35) * eddy_rep;
      // Ferromagnetic Kelvin attraction below Curie temperature T_C!
      let T_c = mat_i.em_shock.z;
      let chi_raw = mat_i.em_shock.y;
      var chi_eff = chi_raw;
      if (T_c > 1.0 && chi_raw > 0.01) {
        chi_eff = select(chi_raw * 0.002, chi_raw * clamp(1.0 - Ti / T_c, 0.0, 1.0), Ti < T_c);
      }
      if (chi_eff > 1e-4) {
        let f_kelvin = -grad_dir * clamp(chi_eff, 0.0, 4.0) * grad_B2 * Vi * 6.5e2;
        f_em = f_em + f_kelvin;
      }
      f_sum = f_sum + f_em;
      if (is_rigid_i) {
        t_sum = t_sum + cross(lever_i, f_em);
      }
    }
  }

  // Gentle ambient convective relaxation toward env_thermo.y (ambient room air)
  if (thermo_active_i) {
    let T_amb = params.env_thermo.y;
    heat_power_w = heat_power_w + 1.8 * (PI_F * ri * ri) * (T_amb - Ti);
  }

  // Pairwise exchange pair_dQ_j / heat_cap_j_k is ALREADY unconditionally stable & strictly conservative
  // (zero asymmetric clamp breaking dQ_ij == -dQ_ji!); external reservoir/dissipative sources stay cleanly bounded.
  let dT_ext = clamp((heat_power_w * th_dt_scale) / heat_cap_j_k, -65.0, 65.0);
  let dT = (pair_dQ_j / heat_cap_j_k) + dT_ext;

  part_wrench[i].force_dt = vec4<f32>(f_sum, dT);
  part_wrench[i].torque_str = vec4<f32>(t_sum, peak_stress);
  part_wrench[i].rxn_out = vec4<f32>(-1.0, 0.0, 0.0, 0.0);
}
`,ge=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(5) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(6) var<storage, read_write> part_wrench: array<PartWrench>;
@group(0) @binding(7) var<storage, read> active_counters: array<u32>;

@compute @workgroup_size(64)
fn solve_capillary_wetting(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let cap_gain = params.em_shock_flags.y;
  if (cap_gain <= 0.001 || active_counters[1] == 0u) { return; }

  let wp_i = world_parts[i];
  let reg_i = u32(round(wp_i.thermo.w));
  if (reg_i != 1u) { return; } // Fluid continuum particles only

  let lp_i = local_parts[i];
  let mi = max(1e-4, lp_i.pmeta.y);
  let Vi = max(1e-6, lp_i.pmeta.w);
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];
  let gamma_i = max(0.01, mat_i.phase.z) * params.box_max.w * cap_gain;

  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let h = params.sph_h;
  let h2 = h * h;
  let h6 = h2 * h2 * h2;
  let spiky_grad_c = -45.0 / (PI_F * max(1e-9, h6));

  let cc = cell_coords_for_pos(pi, params);
  var grad_c = vec3<f32>(0.0);
  var lap_c = 0.0;
  var f_wet = vec3<f32>(0.0);

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }
          let wp_j = world_parts[j];
          let reg_j = u32(round(wp_j.thermo.w));
          let dp = pi - wp_j.pos_r.xyz;
          let d2 = dot(dp, dp);
          if (d2 >= h2 || d2 < 1e-10) { continue; }
          let dist = sqrt(d2);
          let n = dp / dist;
          let lp_j = local_parts[j];
          let Vj = max(1e-6, lp_j.pmeta.w);
          let q = h - dist;

          if (reg_j == 1u) {
            // Color-field gradient & discrete Laplacian -> CSF capillary curvature f_csf = -gamma * kappa * grad_c!
            let gw = spiky_grad_c * q * q;
            grad_c = grad_c + Vj * gw * n;
            lap_c = lap_c + Vj * (45.0 / (PI_F * max(1e-9, h6))) * q;
          } else if (reg_j == 0u || reg_j == 2u) {
            // Young-Dupre wetting adhesion / hydrophobic beading driven by Gate 1-2 solid contact_angle_cos!
            let mat_s = materials[min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u)];
            let cos_theta = mat_s.plast_eos.w; // >0 hydrophilic pull, <0 hydrophobic beading push
            let u = clamp(dist / h, 0.0, 1.0);
            let one_m_u = max(0.0, 1.0 - u);
            let adh_w = one_m_u * one_m_u * u;
            // Pull fluid toward hydrophilic solid (-n) or repel off hydrophobic solid (+n)
            f_wet = f_wet - n * (gamma_i * cos_theta * mi * 22.0 * adh_w);
          }
        }
      }
    }
  }

  let gn = length(grad_c);
  var f_csf = vec3<f32>(0.0);
  if (gn > 0.25) {
    // Explicit discrete CSF curvature force pulling free-surface crests smoothly inward toward spherical minimum energy
    let kappa = clamp(-lap_c / max(0.5, gn), -12.0 / max(0.05, h), 12.0 / max(0.05, h));
    let n_surf = grad_c / gn;
    f_csf = n_surf * (-gamma_i * kappa * Vi * 0.42);
  }
  let f_cap = clamp(f_csf + f_wet, vec3<f32>(-mi * 45.0), vec3<f32>(mi * 45.0));
  part_wrench[i].force_dt = vec4<f32>(part_wrench[i].force_dt.xyz + f_cap, part_wrench[i].force_dt.w);
}
`,_e=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> reaction_lut: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(6) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(7) var<storage, read_write> part_wrench: array<PartWrench>;
@group(0) @binding(8) var<storage, read_write> active_counters: array<atomic<u32>>;

fn rxn_hash01(a: u32, b: u32, s: u32) -> f32 {
  // Symmetric pair hash so BOTH reactants (i, j) and (j, i) evaluate identical reaction probability!
  let lo = min(a, b);
  let hi = max(a, b);
  var h = lo * 747796405u + hi * 2891336453u + s * 1664525u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn evaluate_chemical_reactions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let general_rxn_gain = params.env_thermo.w;
  let bath_rxn_gain = params.bath_flags.y;
  if (general_rxn_gain <= 0.0001 && bath_rxn_gain <= 0.0001) { return; }

  let wp_i = world_parts[i];
  let lp_i = local_parts[i];
  let is_bath_i = (lp_i.pmeta.x < -1.5);
  let mi_id = min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u);
  let mi = max(1e-4, lp_i.pmeta.y);
  let mat_i = materials[mi_id];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let Ti = wp_i.thermo.x;
  let cc = cell_coords_for_pos(pi, params);

  var triggered = false;
  var chosen_mat = -1.0;
  var chosen_dT = 0.0;
  var recoil_f = vec3<f32>(0.0);

  for (var dz = -1; dz <= 1 && !triggered; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1 && !triggered; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1 && !triggered; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }
          let lp_j = local_parts[j];
          let is_bath_j = (lp_j.pmeta.x < -1.5);
          let pair_rxn_gain = select(general_rxn_gain, bath_rxn_gain, is_bath_i || is_bath_j);
          if (pair_rxn_gain <= 0.0001) { continue; }
          let mj_id = min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u);
          let rxn = reaction_lut[mi_id * params.mat_count + mj_id];
          if (rxn.x < -0.5) { continue; }

          let wp_j = world_parts[j];
          let dp = pi - wp_j.pos_r.xyz;
          let dist2 = dot(dp, dp);
          let r_contact = (ri + wp_j.pos_r.w) * 1.34;
          if (dist2 > r_contact * r_contact || dist2 < 1e-10) { continue; }

          let T_act = rxn.y;
          let Tj = wp_j.thermo.x;
          let T_iface = max(Ti, Tj) + 0.15 * abs(Ti - Tj);
          // Strict Arrhenius ignition gate (e.g., Thermite stays inert at 293 K until heated past ~860 K!)
          if (T_iface < T_act * 0.88) { continue; }

          let arrh = clamp((T_iface - T_act * 0.86) / max(35.0, T_act * 0.18), 0.0, 1.0);
          let rate_k = rxn.w;
          let p_react = clamp(arrh * rate_k * pair_rxn_gain * params.dt * 22.0, 0.0, 0.92);
          if (rxn_hash01(i, j, params.step_index) < p_react) {
            let dist = sqrt(dist2);
            let n = dp / dist;
            chosen_mat = rxn.x;
            let prod_mat = materials[min(u32(round(rxn.x)), params.mat_count - 1u)];
            // Signed reaction enthalpy release (-DeltaH_rxn / C_p):
            //   rxn.z >= 0 -> exothermic heating surge (+140..+2850 K)
            //   rxn.z <  0 -> endothermic cooling absorption (-650..-35 K, e.g., Boudouard / Zeldovich NOx!)
            let raw_dT = (rxn.z / max(220.0, mat_i.thermo.z)) * 0.62;
            chosen_dT = select(
              clamp(raw_dT, -650.0, -35.0),
              clamp(raw_dT, 140.0, 2850.0),
              rxn.z >= 0.0
            );
            // Physical gas-generation vs condensed-phase recoil:
            // Reactions evolving low-boiling gas (e.g., H2 T_b=20 K, CO2) drive vigorous expansion recoil,
            // while gasless condensed redox (e.g., Thermite Al+Fe2O3 -> Al2O3 + molten Fe) stays in contact and propagates!
            let partner_rxn = reaction_lut[mj_id * params.mat_count + mi_id];
            let partner_prod_tb = select(9999.0, materials[min(u32(round(partner_rxn.x)), params.mat_count - 1u)].thermo.y, partner_rxn.x >= 0.0);
            let gas_evolving = (prod_mat.thermo.y < 600.0) || (partner_prod_tb < 600.0);
            let imp_mag = select(
              mi * 2.2,
              mi * clamp(sqrt(abs(rxn.z) * 1e-4) * 28.0, 14.0, 180.0),
              gas_evolving && rxn.z > 0.0
            );
            recoil_f = n * imp_mag;
            triggered = true;
            break;
          }
        }
      }
    }
  }

  if (triggered) {
    let pw = part_wrench[i];
    part_wrench[i].force_dt = vec4<f32>(pw.force_dt.xyz + recoil_f, pw.force_dt.w);
    part_wrench[i].rxn_out = vec4<f32>(chosen_mat, chosen_dT, 1.0, 1.0);
    atomicAdd(&active_counters[4], 1u);
    atomicAdd(&active_counters[5], 1u);
  }
}
`,ve=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read_write> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read_write> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> part_wrench: array<PartWrench>;

@compute @workgroup_size(64)
fn update_particles_and_phase(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  var wp = world_parts[i];
  var lp = local_parts[i];
  let pw = part_wrench[i];

  var mat_idx = min(u32(round(lp.pmeta.z)), params.mat_count - 1u);
  let is_bath = (lp.pmeta.x < -1.5);
  let bath_thermo_on = (params.bath_flags.x > 0.5);
  var dT = select(pw.force_dt.w, 0.0, is_bath && !bath_thermo_on);
  var reacted = false;
  if (pw.rxn_out.w > 0.5 && pw.rxn_out.x >= 0.0) {
    let next_mat = min(u32(round(pw.rxn_out.x)), params.mat_count - 1u);
    if (is_bath) {
      lp.pmeta.x = -1.0; // Reacted bath product (e.g. H2 gas) detaches from bath thermal/chem tag
    }
    lp.pmeta.z = f32(next_mat);
    local_parts[i] = lp;
    mat_idx = next_mat;
    dT = dT + pw.rxn_out.y;
    reacted = true;
  }
  let mat = materials[mat_idx];

  let Tm = mat.thermo.x;
  let Tb = mat.thermo.y;
  let cp = max(100.0, mat.thermo.z);
  let dH_fus = max(1e4, mat.phase.x);
  let dT_latent = max(8.0, dH_fus / cp);         // Equivalent temperature width of latent heat of fusion (melt: 0 -> 1)
  let dT_vap = max(120.0, dT_latent * 6.5);      // Trouton vaporization enthalpy plateau at T_b (melt: 1 -> 2)
  let sigma_frac = max(0.2, mat.phase.w);

  var T = wp.thermo.x;
  var melt = wp.thermo.y; // [0..1] fusion solid->liquid, [1..2] vaporization liquid->vapor
  var dmg = wp.thermo.z;
  var reg = u32(round(wp.thermo.w));

  // 1. Exact Two-Plateau Enthalpy-Method Melting, Boiling, Condensation & Freezing!
  //    Holds T isothermally at T_m while absorbing/releasing dH_fus, and at T_b while absorbing/releasing dH_vap!
  if (dT > 0.0) {
    var rem = dT;
    if (melt < 1.0) {
      if (T + rem < Tm) {
        T = T + rem;
        rem = 0.0;
      } else {
        rem = (T + rem) - Tm;
        T = Tm;
        let dm = rem / dT_latent;
        if (melt + dm >= 1.0) {
          rem = (melt + dm - 1.0) * dT_latent;
          melt = 1.0;
        } else {
          melt = melt + dm;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0 && melt >= 1.0 && melt < 2.0) {
      if (T + rem < Tb) {
        T = T + rem;
        rem = 0.0;
      } else {
        rem = (T + rem) - Tb;
        T = Tb;
        let dv = rem / dT_vap;
        if (melt + dv >= 2.0) {
          rem = (melt + dv - 2.0) * dT_vap;
          melt = 2.0;
        } else {
          melt = melt + dv;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0) {
      T = T + rem;
    }
  } else if (dT < 0.0) {
    var rem = -dT;
    if (melt > 1.0) {
      if (T - rem > Tb) {
        T = T - rem;
        rem = 0.0;
      } else {
        rem = Tb - (T - rem);
        T = Tb;
        let dv = rem / dT_vap;
        if (melt - dv <= 1.0) {
          rem = (dv - (melt - 1.0)) * dT_vap;
          melt = 1.0;
        } else {
          melt = melt - dv;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0 && melt > 0.0 && melt <= 1.0) {
      if (T - rem > Tm) {
        T = T - rem;
        rem = 0.0;
      } else {
        rem = Tm - (T - rem);
        T = Tm;
        let dm = rem / dT_latent;
        if (melt - dm <= 0.0) {
          rem = (dm - melt) * dT_latent;
          melt = 0.0;
        } else {
          melt = melt - dm;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0) {
      T = T - rem;
    }
  }
  T = clamp(T, 20.0, 5500.0);
  // Physical undercooling recalescence: any supercooled liquid (T < Tm, melt > 0) converts sensible
  // undercooling into latent fusion crystallization so liquid cannot stay spuriously unfrozen below T_m!
  if (melt > 0.0 && melt <= 1.0 && T < Tm - 0.5) {
    let dm_rec = min(melt, (Tm - T) / dT_latent);
    melt = melt - dm_rec;
    T = T + dm_rec * dT_latent;
  }

  // 2. Pugh-Ratio Brittle Impact Fracture Accumulation (strictly from material fracture_stress_norm!)
  let stress = pw.torque_str.w;
  if (reg == 0u && stress > sigma_frac) {
    dmg = min(1.0, dmg + (stress - sigma_frac) * 0.85);
  }

  // 3. Regime State Transitions (ZERO material-name checks!)
  let reg_prev = reg;
  if (reacted) {
    wp.vel_b.w = -1.0;
    if (T >= Tb || melt >= 1.92) {
      melt = 2.0;
      reg = 3u; // Exothermic gas product (e.g., H2 bubbles / CO2) rises buoyantly!
    } else if (T >= Tm || melt >= 0.85) {
      melt = max(melt, 1.0);
      reg = 1u; // Exothermic molten product enters localized SPH liquid!
    } else {
      reg = 2u; // Solid granular reaction product (slag/salt) detaches cleanly!
    }
  } else if (reg == 3u) {
    // Rising vapor condenses on the cold condenser ceiling back into falling liquid SPH rain droplets!
    if (melt <= 1.65) {
      reg = 1u;
      wp.vel_b = vec4<f32>(wp.vel_b.x * 0.5, min(wp.vel_b.y, -0.5), wp.vel_b.z * 0.5, -1.0);
    }
  } else if (melt >= 1.98) {
    reg = 3u; // Boiling vapor plume after absorbing full Trouton vaporization enthalpy!
    wp.vel_b.w = -1.0;
  } else if (melt >= 0.95) {
    reg = 1u; // LOCALIZED SPH LIQUID ACTIVATED! (Inherits exact rigid velocity v_cm + omega x r!)
    wp.vel_b.w = -1.0;
  } else if (reg == 1u && melt <= 0.05) {
    reg = 2u; // Re-solidified frozen grain
    wp.vel_b.w = -1.0;
  } else if (reg == 0u && dmg >= 1.0) {
    reg = 2u; // Brittle shattered solid fragment!
    wp.vel_b.w = -1.0;
  }

  // Exact Mass-Conserving Phase-Change Volume Expansion / Contraction (general for ALL Gate 1-2 materials!):
  //   V_phase = mass / rho_phase -> e.g. H2O expands +9.05% upon freezing (1000 -> 917 kg/m^3 -> floats!),
  //   while metals like Sn contract -3.8% upon freezing (6990 -> 7265 kg/m^3 -> sinks!)
  if (reg != reg_prev || reacted) {
    let rho_phase = select(mat.mech.x, mat.mech.y, reg == 1u || reg == 3u);
    let r_init = max(0.03, lp.lpos_r.w);
    let V_ref = (2.0 * r_init) * (2.0 * r_init) * (2.0 * r_init) * 0.96;
    let V_new = clamp(lp.pmeta.y / max(50.0, rho_phase), V_ref * 0.45, V_ref * 1.65);
    lp.pmeta.w = V_new;
    local_parts[i] = lp;
    let r_new = clamp(r_init * pow(V_new / max(1e-6, V_ref), 0.3333333), 0.03, r_init * 1.15);
    wp.pos_r.w = r_new;
  }

  // 4. Advect Free Particles (Localized SPH Liquid, Fractured Debris, or Vapor!)
  if (reg != 0u) {
    let dt = params.dt;
    let mi = max(1e-4, lp.pmeta.y);
    // Temperature-driven Archimedes gas buoyancy: hot flue/steam rises briskly, cool dense gas settles smoothly
    let gas_buoy = clamp(-0.24 - 0.56 * clamp((T - 300.0) / 700.0, -0.35, 1.15), -0.85, 0.12);
    let g_scale = select(1.0, gas_buoy, reg == 3u);
    let acc = pw.force_dt.xyz / mi + params.gravity.xyz * g_scale;
    let drag = select(params.drag_linear, params.drag_linear + 0.65, reg == 3u);
    var v_new = (wp.vel_b.xyz + acc * dt) / (1.0 + drag * dt);
    let vm = length(v_new);
    if (params.max_speed > 0.0 && vm > params.max_speed) {
      v_new = v_new * (params.max_speed / vm);
    }
    var p_new = wp.pos_r.xyz + v_new * dt;
    if (params.gravity.w > 0.5) {
      let ri = wp.pos_r.w;
      p_new = clamp(p_new, params.box_min.xyz + vec3<f32>(ri * 0.5), params.box_max.xyz - vec3<f32>(ri * 0.5));
    }
    wp.pos_r = vec4<f32>(p_new, wp.pos_r.w);
    wp.vel_b = vec4<f32>(v_new, -1.0);
  }

  wp.thermo = vec4<f32>(T, melt, dmg, f32(reg));
  world_parts[i] = wp;
}

@compute @workgroup_size(64)
fn integrate_rigid_bodies(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= params.body_count) { return; }

  var b = bodies[bi];
  let m_prev = b.pos_m.w;
  if (b.thermo_scale.y <= 0.05) { return; } // Already dissolved

  let p_off = u32(round(b.info.z));
  let p_cnt = u32(round(b.info.w));

  // Static / anchored bodies (m_prev <= 0 && intact_frac > 0.05): keep pose locked, track avg temp & dissolve if melted!
  if (!(m_prev > 0.0)) {
    var st_intact = 0u;
    var st_tsum = 0.0;
    for (var k = 0u; k < p_cnt; k = k + 1u) {
      let idx = p_off + k;
      let wp = world_parts[idx];
      if (u32(round(wp.thermo.w)) == 0u) {
        st_intact = st_intact + 1u;
        st_tsum = st_tsum + wp.thermo.x;
      }
    }
    let st_frac = f32(st_intact) / max(1.0, f32(p_cnt));
    if (st_intact == 0u || (p_cnt > 1u && st_frac < 0.16)) {
      b.thermo_scale.y = 0.0;
    } else {
      b.thermo_scale.x = st_tsum / f32(st_intact);
      b.thermo_scale.y = st_frac;
    }
    bodies[bi] = b;
    return;
  }

  var f_tot = vec3<f32>(0.0);
  var t_tot = vec3<f32>(0.0);
  var intact_cnt = 0u;
  var m_intact = 0.0;
  var t_sum = 0.0;

  for (var k = 0u; k < p_cnt; k = k + 1u) {
    let idx = p_off + k;
    let wp = world_parts[idx];
    let reg = u32(round(wp.thermo.w));
    if (reg == 0u) {
      intact_cnt = intact_cnt + 1u;
      m_intact = m_intact + local_parts[idx].pmeta.y;
      t_sum = t_sum + wp.thermo.x;
      let pw = part_wrench[idx];
      f_tot = f_tot + pw.force_dt.xyz;
      t_tot = t_tot + pw.torque_str.xyz;
    }
  }

  let intact_frac = f32(intact_cnt) / max(1.0, f32(p_cnt));
  // Dissolve rigid shell when > 85% of particles have melted/shattered -> release remaining core cleanly!
  if (intact_cnt == 0u || (p_cnt > 1u && intact_frac < 0.16)) {
    for (var k = 0u; k < p_cnt; k = k + 1u) {
      let idx = p_off + k;
      var wp = world_parts[idx];
      if (u32(round(wp.thermo.w)) == 0u) {
        let next_reg = select(2u, 1u, wp.thermo.y >= 0.45);
        wp.thermo.w = f32(next_reg);
        wp.vel_b.w = -1.0;
        if (next_reg == 1u) {
          var lp_k = local_parts[idx];
          let mat_k = materials[min(u32(round(lp_k.pmeta.z)), params.mat_count - 1u)];
          let r_init_k = max(0.03, lp_k.lpos_r.w);
          let V_ref_k = (2.0 * r_init_k) * (2.0 * r_init_k) * (2.0 * r_init_k) * 0.96;
          let V_new_k = clamp(lp_k.pmeta.y / max(50.0, mat_k.mech.y), V_ref_k * 0.45, V_ref_k * 1.65);
          lp_k.pmeta.w = V_new_k;
          local_parts[idx] = lp_k;
          wp.pos_r.w = clamp(r_init_k * pow(V_new_k / max(1e-6, V_ref_k), 0.3333333), 0.03, r_init_k * 1.15);
        }
        world_parts[idx] = wp;
      }
    }
    b.pos_m.w = 0.0;
    b.thermo_scale.y = 0.0;
    bodies[bi] = b;
    return;
  }

  // Conserve velocity cleanly when outer particles peel off: scale P and L by (m_intact / m_prev)!
  let mass_ratio = clamp(m_intact / max(1e-5, m_prev), 0.1, 1.0);
  var P = b.lin_mom_drag.xyz * mass_ratio;
  var L = b.ang_mom_drag.xyz * mass_ratio;
  let I_eff = b.inertia_r.xyz * max(0.15, m_intact / max(1e-5, b.thermo_scale.w));

  let dt = params.dt;
  f_tot = f_tot + params.gravity.xyz * m_intact;

  let drag_l = 1.0 / (1.0 + max(0.0, b.lin_mom_drag.w + params.drag_linear) * dt);
  let drag_a = 1.0 / (1.0 + max(0.0, b.ang_mom_drag.w + params.drag_linear * 1.2) * dt);
  P = (P + f_tot * dt) * drag_l;
  L = (L + t_tot * dt) * drag_a;

  let v_new = P / m_intact;
  let vm = length(v_new);
  if (params.max_speed > 0.0 && vm > params.max_speed) {
    P = v_new * (params.max_speed / vm) * m_intact;
  }

  var pos_new = b.pos_m.xyz + (P / m_intact) * dt;
  if (params.gravity.w > 0.5) {
    pos_new = clamp(pos_new, params.box_min.xyz, params.box_max.xyz);
  }
  let q_new = dlm_free_rotate(b.quat, I_eff, L, dt);

  b.pos_m = vec4<f32>(pos_new, m_intact);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  b.thermo_scale.x = t_sum / f32(intact_cnt);
  b.thermo_scale.y = intact_frac;
  bodies[bi] = b;
}
`,ye=`
${D}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> active_counters: array<u32>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<MaterialRow>;

var<workgroup> wg_ke: array<f32, 64>;
var<workgroup> wg_t: array<f32, 64>;
var<workgroup> wg_intact: array<f32, 64>;
var<workgroup> wg_px: array<f32, 64>;
var<workgroup> wg_py: array<f32, 64>;
var<workgroup> wg_pz: array<f32, 64>;
var<workgroup> wg_hx: array<f32, 64>;
var<workgroup> wg_hy: array<f32, 64>;
var<workgroup> wg_hz: array<f32, 64>;
var<workgroup> wg_hw: array<f32, 64>;
var<workgroup> wg_ht: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var t_acc = 0.0;
  var intact_b = 0.0;
  var px = 0.0; var py = 0.0; var pz = 0.0;
  var hx = 0.0; var hy = 0.0; var hz = 0.0;
  var hw = 0.0; var ht = 0.0;

  var b = tid;
  loop {
    if (b >= params.body_count) { break; }
    let body = bodies[b];
    if (body.pos_m.w > 0.0) {
      intact_b = intact_b + 1.0;
      let P = body.lin_mom_drag.xyz;
      ke = ke + 0.5 * dot(P, P) / body.pos_m.w;
      px = px + P.x; py = py + P.y; pz = pz + P.z;
    }
    b = b + 64u;
  }

  var p = tid;
  loop {
    if (p >= params.particle_count) { break; }
    let wp = world_parts[p];
    let lp = local_parts[p];
    let T_p = wp.thermo.x;
    t_acc = t_acc + T_p;
    if (u32(round(wp.thermo.w)) != 0u) {
      let m = lp.pmeta.y;
      let v = wp.vel_b.xyz;
      ke = ke + 0.5 * m * dot(v, v);
      px = px + m * v.x; py = py + m * v.y; pz = pz + m * v.z;
    }
    // Kirchhoff-weighted glowing-material point light centroid (opaque emitters above 760 K Draper point!)
    if (T_p > 760.0) {
      let mid = min(u32(round(lp.pmeta.z)), params.mat_count - 1u);
      let trans_p = materials[mid].surf.y;
      let eps_vis = pow(clamp(1.0 - trans_p, 0.0, 1.0), 3.0);
      if (eps_vis > 0.12) {
        let dt_draper = T_p - 760.0;
        let w_em = eps_vis * dt_draper * dt_draper;
        hx = hx + wp.pos_r.x * w_em;
        hy = hy + wp.pos_r.y * w_em;
        hz = hz + wp.pos_r.z * w_em;
        hw = hw + w_em;
        ht = ht + T_p * w_em;
      }
    }
    p = p + 64u;
  }

  wg_ke[tid] = ke;
  wg_t[tid] = t_acc;
  wg_intact[tid] = intact_b;
  wg_px[tid] = px; wg_py[tid] = py; wg_pz[tid] = pz;
  wg_hx[tid] = hx; wg_hy[tid] = hy; wg_hz[tid] = hz;
  wg_hw[tid] = hw; wg_ht[tid] = ht;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_ke[tid] += wg_ke[tid + s];
      wg_t[tid] += wg_t[tid + s];
      wg_intact[tid] += wg_intact[tid + s];
      wg_px[tid] += wg_px[tid + s];
      wg_py[tid] += wg_py[tid + s];
      wg_pz[tid] += wg_pz[tid + s];
      wg_hx[tid] += wg_hx[tid + s];
      wg_hy[tid] += wg_hy[tid + s];
      wg_hz[tid] += wg_hz[tid + s];
      wg_hw[tid] += wg_hw[tid + s];
      wg_ht[tid] += wg_ht[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let n_p = max(1.0, f32(params.particle_count));
    telemetry[0] = vec4<f32>(wg_ke[0], wg_t[0] / n_p, wg_intact[0], f32(params.particle_count));
    telemetry[1] = vec4<f32>(
      f32(active_counters[0]), // rigid particle count
      f32(active_counters[1]), // localized SPH liquid count
      f32(active_counters[2]), // brittle fractured solid count
      f32(active_counters[3])  // boiling vapor count
    );
    telemetry[2] = vec4<f32>(wg_px[0], wg_py[0], wg_pz[0], f32(active_counters[5]));
    if (wg_hw[0] > 1e-4) {
      let inv_w = 1.0 / wg_hw[0];
      telemetry[3] = vec4<f32>(wg_hx[0] * inv_w, wg_hy[0] * inv_w, wg_hz[0] * inv_w, wg_ht[0] * inv_w);
    } else {
      telemetry[3] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    }
  }
}
`;function be(t,{rigidBodySpecs:n=[],freeFluidParticles:r=[],jointSpecs:i=[],jointIterations:a=4,materialTable:l=null,reactionTable:d=null,boxMin:f=[-6.5,0,-6.5],boxMax:p=[6.5,16,6.5],enableBoxBounds:m=!0,gravity:h=[0,-9.81,0],contactOmega:g=62,sphSoundSpeed:_=22,sphViscScale:v=1,sphTensionScale:y=1,shockEosGain:b=0,capillaryWettingGain:x=0,emCoilCurrentA:S=0,emFreqHz:C=25e3,emCoilPos:w=[0,1.8,0],emCoilRadius:T=0,thermalGain:te=12,fractureGain:re=1,reactionGain:ie=0,waterBathThermal:ae=!0,waterBathChemical:se=null,bathConvectionNu:ce=6.5,dragLinear:le=.08,maxSpeed:D=36,fourierScale:be=26.2,floorTempK:xe=293.15,ceilingTempK:Se=180,ambientTempK:Ce=293.15,floorHeatGain:we=2.6,spherePos:Te=[0,2.2,0],sphereRadius:Ee=2.2,sphereTempK:De=293.15,label:O=`ulg-hybrid-dynamics`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createHybridRigidSphSessionWebGpu requires a live WebGPU GPUDevice`);let Oe=l,k=d;if(!Oe&&!k){let e=u();Oe=e.materialTable,k=e.reactionTable}else if(Oe&&!k){let e=Oe.count,t=new Float32Array(Math.max(1,e*e)*4);for(let n=0;n<e*e;n+=1)t[n*4+0]=-1,t[n*4+1]=99999;k={matCount:e,reactionCount:0,reactions:[],data:t}}let A=ue({rigidBodySpecs:n,freeFluidParticles:r,materialTable:Oe}),j=A.bodyCount,M=A.particleCount,ke=A.materialTable.count,Ae=A.maxParticleRadius,N=Math.max(.14,Ae*3.15),je=Math.max(1,p[0]-f[0]+N*2),Me=Math.max(1,p[1]-f[1]+N*2),Ne=Math.max(1,p[2]-f[2]+N*2),P=N,Pe=Math.max(4,Math.ceil(je/P)),Fe=Math.max(4,Math.ceil(Me/P)),Ie=Math.max(4,Math.ceil(Ne/P));for(;Pe*Fe*Ie>13e4;)P*=1.12,Pe=Math.max(4,Math.ceil(je/P)),Fe=Math.max(4,Math.ceil(Me/P)),Ie=Math.max(4,Math.ceil(Ne/P));let F=Pe*Fe*Ie,Le=[f[0]-N,f[1]-N,f[2]-N],Re=Math.ceil((F+1)/512),I={enableBoxBounds:!!m,gravity:[...h],boxMin:[...f],boxMax:[...p],contactOmega:g,sphSoundSpeed:_,sphViscScale:v,sphTensionScale:y,shockEosGain:b,capillaryWettingGain:x,emCoilCurrentA:S,emFreqHz:C,emCoilPos:[...w],emCoilRadius:T,thermalGain:te,fractureGain:re,reactionGain:ie,waterBathThermal:!!ae,waterBathChemical:se==null?null:!!se,bathConvectionNu:Math.max(1,Number(ce)||6.5),dragLinear:le,maxSpeed:D,fourierScale:Math.max(.01,Number(be)||1),floorTempK:xe,ceilingTempK:Se,ambientTempK:Ce,floorHeatGain:we,spherePos:[...Te],spherePrevPos:[...Te],sphereVel:[0,0,0],sphereRadius:Ee,sphereTempK:De},ze=[c(0,`uniform`),c(1,`read-only-storage`),c(2,`read-only-storage`),c(3,`storage`),c(4,`storage`),c(5,`storage`)],Be=o(t,{cacheKey:`ulg-hybrid-clear-cells.v4`,label:`${O}-clear-cells`,code:de,entryPoint:`clear_cells`,bindings:ze}),Ve=o(t,{cacheKey:`ulg-hybrid-scatter-count.v4`,label:`${O}-scatter-count`,code:de,entryPoint:`scatter_and_count`,bindings:ze}),He=[c(0,`uniform`),c(1,`read-only-storage`),c(2,`storage`),c(3,`storage`),c(4,`storage`)],Ue=o(t,{cacheKey:`ulg-hybrid-scan-local.v4`,label:`${O}-scan-local`,code:fe,entryPoint:`scan_cells_local`,bindings:He}),We=o(t,{cacheKey:`ulg-hybrid-scan-blocks.v4`,label:`${O}-scan-blocks`,code:fe,entryPoint:`scan_block_sums`,bindings:He}),Ge=o(t,{cacheKey:`ulg-hybrid-scan-add.v4`,label:`${O}-scan-add`,code:fe,entryPoint:`scan_cells_add`,bindings:He}),Ke=o(t,{cacheKey:`ulg-hybrid-bin-csr.v4`,label:`${O}-bin-csr`,code:pe,entryPoint:`bin_particles_csr`,bindings:[c(0,`uniform`),c(1,`read-only-storage`),c(2,`storage`),c(3,`storage`)]}),qe=o(t,{cacheKey:`ulg-hybrid-sph-dens.v13`,label:`${O}-sph-dens`,code:me,entryPoint:`sph_density_pressure`,bindings:[c(0,`uniform`),c(1,`read-only-storage`),c(2,`read-only-storage`),c(3,`read-only-storage`),c(4,`read-only-storage`),c(5,`read-only-storage`),c(6,`storage`),c(7,`read-only-storage`)]}),Je=o(t,{cacheKey:`ulg-hybrid-coupled-forces.v20`,label:`${O}-coupled-forces`,code:he,entryPoint:`solve_coupled_forces`,bindings:[c(0,`uniform`),c(1,`read-only-storage`),c(2,`read-only-storage`),c(3,`read-only-storage`),c(4,`read-only-storage`),c(5,`read-only-storage`),c(6,`read-only-storage`),c(7,`read-only-storage`),c(8,`storage`)]}),Ye=o(t,{cacheKey:`ulg-hybrid-capillary-wetting.v1`,label:`${O}-capillary-wetting`,code:ge,entryPoint:`solve_capillary_wetting`,bindings:[c(0,`uniform`),c(1,`read-only-storage`),c(2,`read-only-storage`),c(3,`read-only-storage`),c(4,`read-only-storage`),c(5,`read-only-storage`),c(6,`storage`),c(7,`read-only-storage`)]}),Xe=o(t,{cacheKey:`ulg-hybrid-chem-rxn.v4`,label:`${O}-chem-rxn`,code:_e,entryPoint:`evaluate_chemical_reactions`,bindings:[c(0,`uniform`),c(1,`read-only-storage`),c(2,`read-only-storage`),c(3,`read-only-storage`),c(4,`read-only-storage`),c(5,`read-only-storage`),c(6,`read-only-storage`),c(7,`storage`),c(8,`storage`)]}),Ze=[c(0,`uniform`),c(1,`read-only-storage`),c(2,`storage`),c(3,`storage`),c(4,`storage`),c(5,`read-only-storage`)],Qe=o(t,{cacheKey:`ulg-hybrid-update-parts.v6`,label:`${O}-update-parts`,code:ve,entryPoint:`update_particles_and_phase`,bindings:Ze}),$e=o(t,{cacheKey:`ulg-hybrid-integrate-bodies.v5`,label:`${O}-integrate-bodies`,code:ve,entryPoint:`integrate_rigid_bodies`,bindings:Ze}),et=o(t,{cacheKey:`ulg-hybrid-telemetry.v5`,label:`${O}-telemetry`,code:ye,entryPoint:`reduce_telemetry`,bindings:[c(0,`uniform`),c(1,`read-only-storage`),c(2,`read-only-storage`),c(3,`read-only-storage`),c(4,`read-only-storage`),c(5,`storage`),c(6,`read-only-storage`)]}),tt=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),L=(e,t)=>Math.min(tt,Math.max(t,e)),R=t.createBuffer({label:`${O}-params`,size:256,usage:E.UNIFORM|E.COPY_DST}),z=t.createBuffer({label:`${O}-mat-lut`,size:L(A.materialTable.data.byteLength,128),usage:E.STORAGE|E.COPY_DST}),nt=t.createBuffer({label:`${O}-rxn-lut`,size:L(k.data.byteLength,16),usage:E.STORAGE|E.COPY_DST}),B=t.createBuffer({label:`${O}-bodies`,size:L(A.bodiesData.byteLength,128),usage:E.STORAGE|E.COPY_DST|E.COPY_SRC}),V=t.createBuffer({label:`${O}-local-parts`,size:L(A.localPartData.byteLength,32),usage:E.STORAGE|E.COPY_DST|E.COPY_SRC}),H=t.createBuffer({label:`${O}-world-parts`,size:L(A.worldPartData.byteLength,48),usage:E.STORAGE|E.VERTEX|E.COPY_DST|E.COPY_SRC}),rt=t.createBuffer({label:`${O}-cell-counts`,size:L((F+1)*4,16),usage:E.STORAGE}),U=t.createBuffer({label:`${O}-cell-offsets`,size:L((F+1)*4,16),usage:E.STORAGE}),it=t.createBuffer({label:`${O}-cell-cursors`,size:L((F+1)*4,16),usage:E.STORAGE}),at=t.createBuffer({label:`${O}-block-sums`,size:Math.max(2048,Re*4),usage:E.STORAGE}),W=t.createBuffer({label:`${O}-sorted-idx`,size:L(M*4,16),usage:E.STORAGE}),ot=t.createBuffer({label:`${O}-sph-state`,size:L(M*16,16),usage:E.STORAGE}),st=t.createBuffer({label:`${O}-part-wrench`,size:L(M*48,48),usage:E.STORAGE}),G=t.createBuffer({label:`${O}-active-cnt`,size:32,usage:E.STORAGE|E.COPY_DST}),ct=t.createBuffer({label:`${O}-tel`,size:64,usage:E.STORAGE|E.COPY_SRC}),K=t.createBuffer({label:`${O}-tel-read`,size:64,usage:E.MAP_READ|E.COPY_DST}),q=null,J=null,Y=null;t.queue.writeBuffer(z,0,A.materialTable.data),t.queue.writeBuffer(nt,0,k.data),t.queue.writeBuffer(B,0,A.bodiesData),t.queue.writeBuffer(V,0,A.localPartData),t.queue.writeBuffer(H,0,A.worldPartData),t.queue.writeBuffer(G,0,new Uint32Array(8));let lt=s(t,{layout:Be.bindGroupLayout,label:`${O}-bg-cs`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:B}},{binding:2,resource:{buffer:V}},{binding:3,resource:{buffer:H}},{binding:4,resource:{buffer:rt}},{binding:5,resource:{buffer:G}}]}),ut=s(t,{layout:Ue.bindGroupLayout,label:`${O}-bg-scan`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:rt}},{binding:2,resource:{buffer:U}},{binding:3,resource:{buffer:it}},{binding:4,resource:{buffer:at}}]}),dt=s(t,{layout:Ke.bindGroupLayout,label:`${O}-bg-bin`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:H}},{binding:2,resource:{buffer:it}},{binding:3,resource:{buffer:W}}]}),ft=s(t,{layout:qe.bindGroupLayout,label:`${O}-bg-sph`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:V}},{binding:3,resource:{buffer:H}},{binding:4,resource:{buffer:U}},{binding:5,resource:{buffer:W}},{binding:6,resource:{buffer:ot}},{binding:7,resource:{buffer:G}}]}),pt=s(t,{layout:Je.bindGroupLayout,label:`${O}-bg-forces`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:B}},{binding:3,resource:{buffer:V}},{binding:4,resource:{buffer:H}},{binding:5,resource:{buffer:U}},{binding:6,resource:{buffer:W}},{binding:7,resource:{buffer:ot}},{binding:8,resource:{buffer:st}}]}),mt=s(t,{layout:Ye.bindGroupLayout,label:`${O}-bg-capillary`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:V}},{binding:3,resource:{buffer:H}},{binding:4,resource:{buffer:U}},{binding:5,resource:{buffer:W}},{binding:6,resource:{buffer:st}},{binding:7,resource:{buffer:G}}]}),X=Array.isArray(i)&&i.length>0?ee(t,{bodiesBuf:B,bodyCount:j,jointSpecs:i,bodiesData:A.bodiesData,bodyStride:32,iterations:a,label:`${O}-joints`}):null,ht=s(t,{layout:Xe.bindGroupLayout,label:`${O}-bg-rxn`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:nt}},{binding:3,resource:{buffer:V}},{binding:4,resource:{buffer:H}},{binding:5,resource:{buffer:U}},{binding:6,resource:{buffer:W}},{binding:7,resource:{buffer:st}},{binding:8,resource:{buffer:G}}]}),gt=s(t,{layout:Qe.bindGroupLayout,label:`${O}-bg-int`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:B}},{binding:3,resource:{buffer:V}},{binding:4,resource:{buffer:H}},{binding:5,resource:{buffer:st}}]}),_t=s(t,{layout:et.bindGroupLayout,label:`${O}-bg-tel`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:B}},{binding:2,resource:{buffer:V}},{binding:3,resource:{buffer:H}},{binding:4,resource:{buffer:G}},{binding:5,resource:{buffer:ct}},{binding:6,resource:{buffer:z}}]}),vt=Math.max(1,Math.ceil((F+1)/64)),Z=Math.max(1,Math.ceil(M/64)),yt=Math.max(1,Math.ceil(Math.max(1,j)/64)),bt=0,xt=0,Q=!1,St=!1,$=Object.freeze({schema:ne,stepIndex:0,simTime:0,bodyCount:j,intactBodyCount:j,particleCount:M,rigidParticleCount:A.rigidParticleCount,sphLiquidCount:A.freeParticleCount,fracturedCount:0,vaporCount:0,reactionEventCount:0,kineticEnergy:0,avgTempK:293.15,linearMomentum:Object.freeze([0,0,0]),hotLightPos:Object.freeze([0,0,0]),hotLightTempK:0,cellCount:F,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function Ct(){return k.reactionCount<=0?0:I.waterBathChemical===null?I.reactionGain:I.waterBathChemical?Math.max(1.5,I.reactionGain):0}function wt(e){let n=new ArrayBuffer(256);new Uint32Array(n,0,8).set([j,M,Pe,Fe,Ie,F,ke,bt]);let r=Ct();new Float32Array(n,32,52).set([e,I.contactOmega,N,I.sphSoundSpeed,I.thermalGain,I.fractureGain,I.dragLinear,I.maxSpeed,I.gravity[0],I.gravity[1],I.gravity[2],+!!I.enableBoxBounds,I.boxMin[0],I.boxMin[1],I.boxMin[2],I.sphViscScale,I.boxMax[0],I.boxMax[1],I.boxMax[2],I.sphTensionScale,Le[0],Le[1],Le[2],1/P,I.spherePos[0],I.spherePos[1],I.spherePos[2],I.sphereRadius,I.sphereVel[0],I.sphereVel[1],I.sphereVel[2],I.sphereTempK,I.floorTempK,I.ambientTempK,I.floorHeatGain,k.reactionCount>0?I.reactionGain:0,+!!I.waterBathThermal,r,I.waterBathThermal?I.bathConvectionNu:1,I.ceilingTempK,I.shockEosGain,I.capillaryWettingGain,I.emCoilCurrentA,I.emFreqHz,I.emCoilPos[0],I.emCoilPos[1],I.emCoilPos[2],I.emCoilRadius,I.fourierScale,0,0,0]),t.queue.writeBuffer(R,0,n)}function Tt(e={}){if(Array.isArray(e.gravity)&&(I.gravity=[...e.gravity]),Array.isArray(e.boxMin)&&(I.boxMin=[...e.boxMin]),Array.isArray(e.boxMax)&&(I.boxMax=[...e.boxMax]),e.enableBoxBounds!==void 0&&(I.enableBoxBounds=!!e.enableBoxBounds),Number.isFinite(Number(e.contactOmega))&&(I.contactOmega=Number(e.contactOmega)),Number.isFinite(Number(e.sphSoundSpeed))&&(I.sphSoundSpeed=Number(e.sphSoundSpeed)),Number.isFinite(Number(e.sphViscScale))&&(I.sphViscScale=Number(e.sphViscScale)),Number.isFinite(Number(e.sphTensionScale))&&(I.sphTensionScale=Number(e.sphTensionScale)),Number.isFinite(Number(e.shockEosGain))&&(I.shockEosGain=Math.max(0,Number(e.shockEosGain))),Number.isFinite(Number(e.capillaryWettingGain))&&(I.capillaryWettingGain=Math.max(0,Number(e.capillaryWettingGain))),Number.isFinite(Number(e.emCoilCurrentA))&&(I.emCoilCurrentA=Math.max(0,Number(e.emCoilCurrentA))),Number.isFinite(Number(e.emFreqHz))&&(I.emFreqHz=Math.max(10,Number(e.emFreqHz))),Array.isArray(e.emCoilPos)&&(I.emCoilPos=[...e.emCoilPos]),Number.isFinite(Number(e.emCoilRadius))&&(I.emCoilRadius=Math.max(0,Number(e.emCoilRadius))),Number.isFinite(Number(e.thermalGain))&&(I.thermalGain=Number(e.thermalGain)),Number.isFinite(Number(e.fourierScale))&&(I.fourierScale=Math.max(.01,Number(e.fourierScale))),Number.isFinite(Number(e.fractureGain))&&(I.fractureGain=Number(e.fractureGain)),Number.isFinite(Number(e.reactionGain))&&(I.reactionGain=Number(e.reactionGain)),e.waterBathThermal!==void 0&&(I.waterBathThermal=!!e.waterBathThermal),e.waterBathChemical!==void 0&&(I.waterBathChemical=e.waterBathChemical===null?null:!!e.waterBathChemical),Number.isFinite(Number(e.bathConvectionNu))&&(I.bathConvectionNu=Math.max(1,Number(e.bathConvectionNu))),Number.isFinite(Number(e.dragLinear))&&(I.dragLinear=Number(e.dragLinear)),Number.isFinite(Number(e.floorTempK))&&(I.floorTempK=Number(e.floorTempK)),Number.isFinite(Number(e.ceilingTempK))&&(I.ceilingTempK=Number(e.ceilingTempK)),Number.isFinite(Number(e.ambientTempK))&&(I.ambientTempK=Number(e.ambientTempK)),Number.isFinite(Number(e.floorHeatGain))&&(I.floorHeatGain=Number(e.floorHeatGain)),Number.isFinite(Number(e.sphereRadius))&&(I.sphereRadius=Number(e.sphereRadius)),Number.isFinite(Number(e.sphereTempK))&&(I.sphereTempK=Number(e.sphereTempK)),Array.isArray(e.spherePos)){let t=Math.max(.001,Number(e.sphereDt)||1/60);I.sphereVel=[(e.spherePos[0]-I.spherePos[0])/t,(e.spherePos[1]-I.spherePos[1])/t,(e.spherePos[2]-I.spherePos[2])/t],I.spherePrevPos=[...I.spherePos],I.spherePos=[...e.spherePos]}Array.isArray(e.sphereVel)&&(I.sphereVel=[...e.sphereVel])}async function Et({dt:n=1/240,substeps:r=4,readTelemetry:i=!1}={}){if(Q||M===0)return $;let a=Math.max(1,Math.min(24,Math.trunc(r))),o=Math.max(1e-4,Math.min(.012,Number(n)||1/240));wt(o);let s=t.createCommandEncoder({label:`${O}-step-${bt}`}),c=s.beginComputePass({label:`${O}-pass`});for(let e=0;e<a;e+=1)c.setBindGroup(0,lt),c.setPipeline(Be.pipeline),c.dispatchWorkgroups(vt),c.setPipeline(Ve.pipeline),c.dispatchWorkgroups(Z),c.setBindGroup(0,ut),c.setPipeline(Ue.pipeline),c.dispatchWorkgroups(Re),c.setPipeline(We.pipeline),c.dispatchWorkgroups(1),c.setPipeline(Ge.pipeline),c.dispatchWorkgroups(Re),c.setBindGroup(0,dt),c.setPipeline(Ke.pipeline),c.dispatchWorkgroups(Z),c.setBindGroup(0,ft),c.setPipeline(qe.pipeline),c.dispatchWorkgroups(Z),c.setBindGroup(0,pt),c.setPipeline(Je.pipeline),c.dispatchWorkgroups(Z),I.capillaryWettingGain>.001&&(c.setBindGroup(0,mt),c.setPipeline(Ye.pipeline),c.dispatchWorkgroups(Z)),k.reactionCount>0&&(I.reactionGain>0||Ct()>0)&&(c.setBindGroup(0,ht),c.setPipeline(Xe.pipeline),c.dispatchWorkgroups(Z)),c.setBindGroup(0,gt),c.setPipeline(Qe.pipeline),c.dispatchWorkgroups(Z),j>0&&(c.setPipeline($e.pipeline),c.dispatchWorkgroups(yt)),X&&X.encodeIntoPass(c,o),bt+=1,xt+=o;c.setBindGroup(0,lt),c.setPipeline(Be.pipeline),c.dispatchWorkgroups(vt),c.setPipeline(Ve.pipeline),c.dispatchWorkgroups(Z),c.setBindGroup(0,_t),c.setPipeline(et.pipeline),c.dispatchWorkgroups(1),c.end();let l=i&&!St&&K.mapState===`unmapped`;if(l&&(St=!0,s.copyBufferToBuffer(ct,0,K,0,64)),t.queue.submit([s.finish()]),l)try{if(await K.mapAsync(E.MAP_READ),!Q){let t=new Float32Array(K.getMappedRange(0,64));$=Object.freeze({schema:ne,stepIndex:bt,simTime:xt,bodyCount:j,intactBodyCount:Math.round(t[2]),particleCount:M,rigidParticleCount:Math.round(t[4]),sphLiquidCount:Math.round(t[5]),fracturedCount:Math.round(t[6]),vaporCount:Math.round(t[7]),reactionEventCount:Math.round(t[11]),kineticEnergy:t[0],avgTempK:t[1],linearMomentum:Object.freeze([t[8],t[9],t[10]]),hotLightPos:Object.freeze([t[12],t[13],t[14]]),hotLightTempK:t[15],cellCount:F,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{K.unmap()}catch{}}catch(e){if(!Q&&e?.name!==`AbortError`)throw e}finally{St=!1}return $}async function Dt(){if(Q||M===0)return{bodies:new Float32Array,worldParticles:new Float32Array,localParticles:new Float32Array};q||(q=t.createBuffer({label:`${O}-bodies-read`,size:L(A.bodiesData.byteLength,128),usage:E.MAP_READ|E.COPY_DST}),J=t.createBuffer({label:`${O}-world-read`,size:L(A.worldPartData.byteLength,48),usage:E.MAP_READ|E.COPY_DST}),Y=t.createBuffer({label:`${O}-local-read`,size:L(A.localPartData.byteLength,32),usage:E.MAP_READ|E.COPY_DST}));let e=t.createCommandEncoder({label:`${O}-snapshot`});e.copyBufferToBuffer(B,0,q,0,A.bodiesData.byteLength),e.copyBufferToBuffer(H,0,J,0,A.worldPartData.byteLength),e.copyBufferToBuffer(V,0,Y,0,A.localPartData.byteLength),t.queue.submit([e.finish()]),await Promise.all([q.mapAsync(E.MAP_READ),J.mapAsync(E.MAP_READ),Y.mapAsync(E.MAP_READ)]);let n=new Float32Array(q.getMappedRange().slice(0)),r=new Float32Array(J.getMappedRange().slice(0)),i=new Float32Array(Y.getMappedRange().slice(0));try{q.unmap()}catch{}try{J.unmap()}catch{}try{Y.unmap()}catch{}return{bodies:n,worldParticles:r,localParticles:i}}function Ot(){if(!Q){Q=!0;try{X?.dispose()}catch{}for(let e of[R,z,nt,B,V,H,rt,U,it,at,W,ot,st,G,ct,K,q,J,Y])try{e?.destroy()}catch{}}}return Object.freeze({schema:ne,lawAdapter:oe,get bodyCount(){return j},get particleCount(){return M},get jointCount(){return X?.jointCount||0},get materialTable(){return A.materialTable},get reactionTable(){return k},get maxParticleRadius(){return Ae},get stepIndex(){return bt},get simTime(){return xt},getStateParams:()=>({...I,hotLightPos:$.hotLightPos,hotLightTempK:$.hotLightTempK}),getResidentBodiesBuffer:()=>B,getResidentLocalParticlesBuffer:()=>V,getResidentWorldParticlesBuffer:()=>H,getResidentMaterialLutBuffer:()=>z,getResidentSphStateBuffer:()=>ot,getResidentJointsBuffer:()=>X?.getResidentJointsBuffer()||null,setJointMotor:(e,t)=>X?.setJointMotor(e,t),getTelemetry:()=>$,setRuntimeParams:Tt,readSnapshot:Dt,step:Et,dispose:Ot})}function xe(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`hybrid-rigid-sph-dynamics@1`)?e.resolveModule(`hybrid-rigid-sph-dynamics@1`)?.descriptor||null:e.registerModule({method:{model:`hybrid-rigid-sph-dynamics`,version:1},kernel:{sourceModule:`src/runtime/sph/hybridRigidSphDynamicsGpu.js`,entryPoint:`solve_coupled_forces`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-4,max:.012,required:!1},substeps:{type:`number`,min:1,max:24,required:!1},floorTempK:{type:`number`,min:20,max:5e3,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[.01,100],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=l([`Fe`,`H2O`]),a=se({shape:`Box`,resolution:2,particleRadius:.14,material:`Fe`}),o=se({shape:`Box`,resolution:2,particleRadius:.14,material:`H2O`}),s=be(n,{materialTable:i,rigidBodySpecs:[{position:[-.8,1.5,0],velocity:[1.5,0,0],materialKey:`Fe`,shape:`Box`,renderScale:a.renderScale,particles:a.particles},{position:[.8,1.5,0],velocity:[-1.5,0,0],materialKey:`H2O`,shape:`Box`,renderScale:o.renderScale,particles:o.particles}],floorTempK:r.floorTempK??293.15}),c=await s.step({dt:r.dt??1/240,substeps:r.substeps??4,readTelemetry:!0});return s.dispose(),t({artifactId:`${e.taskId}:hybrid-rigid-sph:${c.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/sph/hybridRigidSphDynamicsGpu.js`,entryPoint:`createHybridRigidSphSessionWebGpu`,kernelEntryPoint:`solve_coupled_forces`},representation:`se3-dlm-localized-sph-f32`,outputs:{telemetry:c},execution:{backend:`webgpu-hybrid-rigid-sph`,placement:`local`},validity:{finite:Number.isFinite(c.kineticEnergy)},validation:{status:`pass`,validationMode:`gpu-hybrid-rigid-sph`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}async function Se(e,{materialTable:r=null,reactionTable:i=null}={}){if(!e||typeof e.store!=`function`)return Object.freeze({refs:[],closureIds:[],count:0});let a=Array.isArray(r?.materials)?r.materials.map(e=>e.key):[],o=Array.isArray(i?.reactions)?i.reactions.map(e=>e.equation):[],s=h(),c={temperatureK:[20,5500]},l={bankSchema:d,materialCount:a.length,materialKeys:a,lookupSource:`canonicalMaterialLookup+materialPbrOpticsBridge`},u=n({closureFamily:`material`,closureId:`hybrid-dynamics-material-bank-closure`,material:a.join(`,`)||`multi-material`,producer:{service:`ulg-runtime`,toolchain:`gate1-gate2-canonical-material-lookup`,commit:null},validityDomain:c,units:{density:`kg/m3`,modulus:`Pa`,temperature:`K`,thermalConductivity:`W/(m*K)`},properties:l,derivatives:!1,provenance:{source:`canonical-material-lookup`,notes:[`Derived from ULG Gate 1-2 banks via canonicalMaterialLookup.js + materialPbrOpticsBridge.js.`]}}),f=t({closureId:u.closureId,materialKeys:a}),m=t({bankSchema:d}),g={...u,inputHash:f,methodHash:m,execution:{mode:`webgpu-material-lut-closure`,backend:`webgpu-hybrid-rigid-sph`},validity:{temperatureK:c.temperatureK},provenance:{...u.provenance,inputHash:f,methodHash:m}},_={temperatureK:[20,5500]},v={lutSchema:p,reactionCount:o.length,equations:o,discoverySource:`discoverReactionCandidates+standardReactionEnthalpyReference`},y=n({closureFamily:`phase-equilibrium`,closureId:`hybrid-dynamics-arrhenius-reaction-closure`,material:a.slice(0,8).join(`,`)||`reactive-mix`,producer:{service:`ulg-runtime`,toolchain:`gate2-arrhenius-reaction-lut`,commit:null},validityDomain:_,units:{activationTemp:`K`,specificExotherm:`J/kg`},properties:v,derivatives:!1,provenance:{source:`gate2-reaction-discovery`,notes:[`Compiled into N x N GPU Arrhenius reaction matrix evaluated by evaluate_chemical_reactions.`]}}),b=t({closureId:y.closureId,equations:o}),x=t({lutSchema:p}),S=[s,g,{...y,inputHash:b,methodHash:x,execution:{mode:`webgpu-arrhenius-reaction-closure`,backend:`webgpu-hybrid-rigid-sph`},validity:{temperatureK:_.temperatureK},provenance:{...y.provenance,inputHash:b,methodHash:x}}],C=new Set((e.list?.()||[]).map(e=>`${e.closureKind}|${e.inputHash}|${e.methodHash}`)),w=[],T=[];for(let t of S){T.push(t.closureId);let n=`${t.closureKind}|${t.inputHash}|${t.methodHash}`;if(!C.has(n)){let r=await e.store(t);w.push(r),C.add(n)}}return Object.freeze({refs:Object.freeze(w),closureIds:Object.freeze(T),count:T.length})}export{ae as a,v as c,be as i,te as l,ie as n,Se as o,se as r,xe as s,re as t};
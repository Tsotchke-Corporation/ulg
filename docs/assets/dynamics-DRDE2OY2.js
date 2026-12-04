import{C as e}from"./peercomputeCore-D92Vyha_.js";import{f as t,m as n,s as r}from"./managedGpuDevice-SEMtv7Gn.js";import{Ua as i,na as a,s_ as o}from"./src-DVbjPy2K.js";import{t as s}from"./ClosureRegistry-CMe2cU3f.js";import{t as c}from"./ulgExoWebTuiBridge-8hnGWLq8.js";import{Dt as l,Ot as u,c as d,kt as f,s as p}from"./canonicalMaterialLookup-CBU2vdiR.js";import{g as m,h,m as g}from"./webgpuComputeLayout-GEVTQGcM.js";import{i as _,m as v,t as y}from"./ulgLawIrWorkbenchModal-EGX1-3zy.js";import{a as b,i as x,n as S,o as C,r as w,t as T,u as E}from"./materialDynamicsBank-CoKt9hYp.js";import{n as D}from"./radiationClosure-9aIwezDT.js";import{n as O}from"./particleRigidDynamicsGpu-CZkzjozA.js";import{i as k,n as A,r as ee,t as te}from"./webgpuCompat-Cd24itW3.js";import{t as j}from"./ulgFacetedShardGeometry-DtloI5aw.js";import{t as ne}from"./simulationModuleRegistry-C_8jwysr.js";var M=`peercompute.ulg.articulated-rigid-joints.v1`,N=Object.freeze({BALL_SOCKET:0,REVOLUTE_HINGE:1,PRISMATIC_SLIDER:2,SPRING_DAMPER:3,BREAKABLE_WELD:4});function P(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function re(e,t=[0,0,1]){let n=Number(e?.[0])||0,r=Number(e?.[1])||0,i=Number(e?.[2])||0,a=Math.hypot(n,r,i);return a>1e-8?[n/a,r/a,i/a]:[...t]}function F(e){if(typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<=4)return e;let t=String(e||`ball`).trim().toLowerCase();return t===`hinge`||t===`revolute`||t===`revolute_hinge`?N.REVOLUTE_HINGE:t===`slider`||t===`prismatic`||t===`piston`||t===`prismatic_slider`?N.PRISMATIC_SLIDER:t===`spring`||t===`spring_damper`?N.SPRING_DAMPER:t===`weld`||t===`breakable_weld`||t===`fixed`?N.BREAKABLE_WELD:N.BALL_SOCKET}function I(e=[],t=null,n=32){let r=e=>!Number.isInteger(e)||e<0?!1:t?(t[e*n+3]||0)>0:!0,i=new Map,a=new Int32Array(e.length),o=0;for(let t=0;t<e.length;t+=1){let n=e[t],s=Number.isInteger(n.bodyA)?n.bodyA:-1,c=Number.isInteger(n.bodyB)?n.bodyB:-1,l=r(s)?i.get(s)||new Set:null,u=r(c)?i.get(c)||new Set:null,d=0;for(;l&&l.has(d)||u&&u.has(d);)d+=1;a[t]=d,d+1>o&&(o=d+1),l&&(l.add(d),i.set(s,l)),u&&(u.add(d),i.set(c,u))}return{colors:a,colorCount:Math.max(0,o)}}function L(e=[],t=null,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(Math.max(1,r)*24);if(r===0)return Object.freeze({schema:M,count:0,colorCount:0,data:i});let{colors:a,colorCount:o}=I(e,t,n),s=(e,r,i)=>{let a=[Number(r?.[0])||0,Number(r?.[1])||0,Number(r?.[2])||0];return i||!t||e<0||e*n+31>=t.length?a:P([t[e*n+28],t[e*n+29],t[e*n+30],t[e*n+31]],a)};for(let t=0;t<r;t+=1){let n=e[t],r=Number.isInteger(n.bodyA)?n.bodyA:0,o=Number.isInteger(n.bodyB)?n.bodyB:-1,c=F(n.type),l=n.inPrincipalFrame===!0,u=s(r,n.anchorA||[0,0,0],l),d=o>=0?s(o,n.anchorB||[0,0,0],l):[Number(n.anchorB?.[0])||0,Number(n.anchorB?.[1])||0,Number(n.anchorB?.[2])||0],f=re(s(r,n.axisA||[0,0,1],l),[0,0,1]),p=re(o>=0?s(o,n.axisB||n.axisA||[0,0,1],l):n.axisB||n.axisA||[0,0,1],[0,0,1]),m=c===N.SPRING_DAMPER?Math.max(.1,Number(n.stiffness??60)):Math.max(0,Number(n.compliance??1e-5)),h=Math.max(0,Number(n.breakImpulse??0)),g=c===N.SPRING_DAMPER?Math.max(0,Number(n.restLength??1.5)):Number.isFinite(Number(n.limitMin))?Number(n.limitMin):1,_=Number.isFinite(Number(n.limitMax))?Number(n.limitMax):-1,v=Number.isFinite(Number(n.motorTargetVel))?Number(n.motorTargetVel):0,y=Math.max(0,Number(n.motorMaxTorque??n.motorMaxForce??0)),b=Math.max(0,Number(n.damping??(c===N.SPRING_DAMPER?3.5:.08))),x=t*24;i[x+0]=r,i[x+1]=o,i[x+2]=c,i[x+3]=a[t],i[x+4]=u[0],i[x+5]=u[1],i[x+6]=u[2],i[x+7]=m,i[x+8]=d[0],i[x+9]=d[1],i[x+10]=d[2],i[x+11]=h,i[x+12]=f[0],i[x+13]=f[1],i[x+14]=f[2],i[x+15]=g,i[x+16]=p[0],i[x+17]=p[1],i[x+18]=p[2],i[x+19]=_,i[x+20]=v,i[x+21]=y,i[x+22]=b,i[x+23]=+!!n.broken}return Object.freeze({schema:M,count:r,colorCount:o,data:i})}var R=`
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
`,z=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function B(e,{bodiesBuf:t,bodyCount:n=0,jointSpecs:r=[],bodiesData:i=null,bodyStride:a=32,iterations:o=4,label:s=`ulg-articulated-joints`}={}){let c=L(r,i,a),l=c.count,u=c.colorCount,d=Math.max(1,Math.min(12,Math.trunc(o))),f=e.createBuffer({label:`${s}-joints`,size:Math.max(96,c.data.byteLength),usage:z.STORAGE|z.COPY_DST|z.COPY_SRC});e.queue.writeBuffer(f,0,c.data);let p=Math.max(1,d*Math.max(1,u)),_=[],v=m(e,{cacheKey:`ulg-articulated-joints.v1`,label:`${s}-pipe`,code:R,entryPoint:`solve_articulated_joints`,bindings:[g(0,`uniform`),g(1,`storage`),g(2,`storage`)]}),y=[];for(let n=0;n<p;n+=1){let r=e.createBuffer({label:`${s}-params-${n}`,size:32,usage:z.UNIFORM|z.COPY_DST});_.push(r),y.push(h(e,{layout:v.bindGroupLayout,label:`${s}-bg-${n}`,entries:[{binding:0,resource:{buffer:r}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:f}}]}))}let b=-1;function x(t){if(l===0||Math.abs(t-b)<1e-9)return;b=t;let r=0;for(let i=0;i<d;i+=1)for(let a=0;a<u;a+=1){let o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([n,l,a,i]),new Float32Array(o,16,4).set([t,.24,.26,.002]),e.queue.writeBuffer(_[r],0,o),r+=1}}let S=Math.max(1,Math.ceil(l/64));function C(e,t){if(l===0||u===0)return;x(t),e.setPipeline(v.pipeline);let n=0;for(let t=0;t<d;t+=1)for(let t=0;t<u;t+=1)e.setBindGroup(0,y[n]),e.dispatchWorkgroups(S),n+=1}function w(t,{targetVel:n=0,maxTorque:r=null,maxForce:i=null,damping:a=null}={}){if(t<0||t>=l)return;let o=t*24,s=new Float32Array([Number.isFinite(Number(n))?Number(n):c.data[o+20],Number.isFinite(Number(r??i))?Math.max(0,Number(r??i)):c.data[o+21],Number.isFinite(Number(a))?Math.max(0,Number(a)):c.data[o+22],c.data[o+23]]);c.data[o+20]=s[0],c.data[o+21]=s[1],c.data[o+22]=s[2],e.queue.writeBuffer(f,t*96+80,s)}function T(){try{f.destroy()}catch{}for(let e of _)try{e.destroy()}catch{}}return Object.freeze({schema:M,jointCount:l,colorCount:u,getResidentJointsBuffer:()=>f,encodeIntoPass:C,setJointMotor:w,dispose:T})}function ie(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`articulated-rigid-joints@1`)?e.resolveModule(`articulated-rigid-joints@1`)?.descriptor||null:e.registerModule({method:{model:`articulated-rigid-joints`,version:1},kernel:{sourceModule:`src/runtime/sph/articulatedConstraintsGpu.js`,entryPoint:`solve_articulated_joints`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-4,max:.02,required:!1},iterations:{type:`number`,min:1,max:12,required:!1}},stateLayout:{tensorId:`articulated-joint-rows`,dtype:`f32`,layout:`interleaved`,strideElements:24,strideBytes:96,fields:[`bodyA`,`bodyB`,`jointType`,`colorGroup`,`anchorAx`,`anchorAy`,`anchorAz`,`compliance`,`anchorBx`,`anchorBy`,`anchorBz`,`breakImpulse`,`axisAx`,`axisAy`,`axisAz`,`limitMin`,`axisBx`,`axisBy`,`axisBz`,`limitMax`,`motorTargetVel`,`motorMaxForce`,`damping`,`broken`]},scaleRangeM:[.01,100],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=L(Array.isArray(r.joints)?r.joints:[]);return t({method:{model:`articulated-rigid-joints`,version:1},summary:{schema:M,jointCount:i.jointCount,colorBatchCount:i.colorBatches.length,gpuReady:!!n}})}})}var V=`peercompute.ulg.hybrid-rigid-sph-dynamics-gpu.v1`,H=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tetris_I:3,Tetris_J:4,Tetris_L:5,Tetris_O:6,Tetris_S:7,Tetris_T:8,Tetris_Z:9}),ae=Object.freeze([`I`,`J`,`L`,`O`,`S`,`T`,`Z`]);function U(e){let t={I:[[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5],[1.5,.5,.5]],J:[[-1.5,1.5,.5],[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5]],L:[[1.5,1.5,.5],[1.5,.5,.5],[.5,.5,.5],[-.5,.5,.5]],O:[[-.5,1.5,.5],[.5,1.5,.5],[-.5,.5,.5],[.5,.5,.5]],S:[[.5,1.5,.5],[-.5,1.5,.5],[-.5,.5,.5],[-1.5,.5,.5]],T:[[-.5,1.5,.5],[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5]],Z:[[-1.5,1.5,.5],[-.5,1.5,.5],[-.5,.5,.5],[.5,.5,.5]]};return t[e]||t.T}var W=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),oe=Object.freeze({id:`hybrid-rigid-sph-dynamics`,lawNodeId:`law:hybrid-rigid-sph-dynamics`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:l.COUPLED_CONTINUUM_SOLID,spatialAuthority:f.CSR_CELL_DIRECTORY,reads:Object.freeze([`hybrid-rigid-frames`,`hybrid-world-particles`,`gate12-material-lut`,`private-csr-cell-directory`]),writes:Object.freeze([`hybrid-rigid-frames`,`hybrid-world-particles`,`sph-density-pressure`]),accumulates:Object.freeze([`particle-wrenches`,`hybrid-dynamics-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`local-particles.rest_vol`,jLane:`sph-density-pressure.rho`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0,maxCflDisplacementRadii:.45}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,100]),fundamentalLaws:Object.freeze([`rigid-body-se3-dlm-symplectic`,`hertz-mindlin-reduced-mass-coulomb-contact`,`localized-wcsph-poly6-spiky-akinci-buoyancy`,`fourier-heat-conduction-latent-melting`,`pugh-ductility-brittle-fracture`,`gate2-arrhenius-exothermic-chemical-reactions`])});function se({shape:e=`Box`,resolution:t=2,particleRadius:n=.14,material:r=null}={}){let i=typeof r==`object`&&r?.rhoSolid?r:C(r||`Fe`),a=Math.max(1,Math.min(4,Math.trunc(Number(t)||2))),o=Math.max(.03,Number(n)||.14),s=(2*o)**3*.96,c=i.rhoSolid*s,l=[],u=a*o;if(e===`Sphere`)if(a<=1)l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=o;else{let e=a*o,t=(a-1)*o;for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)for(let i=0;i<a;i+=1){let a=n*2*o-t,u=r*2*o-t,d=i*2*o-t;a*a+u*u+d*d<=e*e*.98&&l.push({localPos:[a,u,d],radius:o,mass:c,restVol:s})}l.length||l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=e}else if(e===`Cylinder`){let e=a*o,t=(a-1)*o;for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)for(let i=0;i<a;i+=1){let a=n*2*o-t,u=r*2*o-t,d=i*2*o-t;a*a+d*d<=e*e*1.15&&l.push({localPos:[a,u,d],radius:o,mass:c,restVol:s})}l.length||l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=e}else if(e.startsWith(`Tetris_`)){let t=U(e.slice(7)),n=a*2*o,r=(a-1)*o,i=[],d=0,f=0,p=0;for(let e of t){let t=e[0]*n,s=e[1]*n,c=e[2]*n;for(let e=0;e<a;e+=1)for(let n=0;n<a;n+=1)for(let l=0;l<a;l+=1){let a=t+e*2*o-r,u=s+n*2*o-r,m=c+l*2*o-r;i.push([a,u,m]),d+=a,f+=u,p+=m}}d/=i.length,f/=i.length,p/=i.length;for(let e of i)l.push({localPos:[e[0]-d,e[1]-f,e[2]-p],radius:o,mass:c,restVol:s});u=n}else{let e=(a-1)*o;for(let t=0;t<a;t+=1)for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)a>=4&&t>0&&t<a-1&&n>0&&n<a-1&&r>0&&r<a-1||l.push({localPos:[t*2*o-e,n*2*o-e,r*2*o-e],radius:o,mass:c,restVol:s});u=a*o}return{particles:l,renderScale:u,restVol:s,particleMass:c}}function G(e){return[-e[0],-e[1],-e[2],e[3]]}function ce(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function K({rigidBodySpecs:e=[],freeFluidParticles:t=[],materialTable:n=null}={}){let r=n||b(),i=e=>{if(typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<r.count)return e;let t=String(e??`Fe`).trim(),n=d(t)||t,i=p(n);return r.indexByKey.get(t)??r.indexByKey.get(n)??(i?void 0:r.indexByKey.get(n.toLowerCase())??r.indexByKey.get(t.toLowerCase()))??0},a=O(e.map(e=>({...e,materialId:i(e.materialId??e.materialKey??`Fe`)}))),o=a.bodyCount,s=a.particleCount,c=t.length,l=s+c,u=new Float32Array(Math.max(1,o)*32),f=new Float32Array(Math.max(1,l)*8),m=new Float32Array(Math.max(1,l)*12),h=a.maxParticleRadius||.14;for(let t=0;t<o;t+=1){let n=e[t],o=t*24,s=t*32,c=i(n.materialId??n.materialKey??`Fe`),l=r.materials[c],d=Number.isFinite(Number(n.temperatureK))?Number(n.temperatureK):293.15,p=Number.isFinite(Number(n.shapeId))?Number(n.shapeId):H[n.shape]??0,h=Number(n.renderScale)||.28;for(let e=0;e<20;e+=1)u[s+e]=a.bodiesBufData[o+e];let g=a.bodiesBufData[o+3];u[s+20]=c,u[s+21]=p,u[s+22]=a.bodiesBufData[o+22],u[s+23]=a.bodiesBufData[o+23],u[s+24]=d,u[s+25]=1,u[s+26]=h,u[s+27]=g;let _=[a.bodiesBufData[o+4],a.bodiesBufData[o+5],a.bodiesBufData[o+6],a.bodiesBufData[o+7]],v=n.quaternion||[0,0,0,1],y=Math.hypot(...v)||1,b=v.map(e=>e/y),x=ce(G(_),b),S=Math.hypot(...x)||1;u[s+28]=x[0]/S,u[s+29]=x[1]/S,u[s+30]=x[2]/S,u[s+31]=x[3]/S;let C=Math.trunc(a.bodiesBufData[o+22]),w=Math.trunc(a.bodiesBufData[o+23]),T=n.isStatic===!0||Number(n.mass)===0,E=+(!T&&d>=l.meltTempK),D=+(E===1);T?(u[s+3]=0,u[s+25]=1,u[s+27]=0):E===1&&(u[s+3]=0,u[s+25]=0);for(let e=0;e<w;e+=1){let r=C+e,i=a.localPosBufData[r*4+3],o=a.localMetaBufData[r*4+1],s=Number(n.particles?.[e]?.restVol)||(2*i)**3*.96,l=r*8;f[l+0]=a.localPosBufData[r*4+0],f[l+1]=a.localPosBufData[r*4+1],f[l+2]=a.localPosBufData[r*4+2],f[l+3]=i,f[l+4]=t,f[l+5]=o,f[l+6]=c,f[l+7]=s;let u=r*12,p=r*8;m[u+0]=a.worldParticlesInit[p+0],m[u+1]=a.worldParticlesInit[p+1],m[u+2]=a.worldParticlesInit[p+2],m[u+3]=i,m[u+4]=a.worldParticlesInit[p+4],m[u+5]=a.worldParticlesInit[p+5],m[u+6]=a.worldParticlesInit[p+6],m[u+7]=t,m[u+8]=d,m[u+9]=D,m[u+10]=0,m[u+11]=E}}for(let e=0;e<c;e+=1){let n=t[e],a=s+e,o=i(n.materialId??n.materialKey??`H2O`),c=r.materials[o],l=Math.max(.03,Number(n.radius)||.14);l>h&&(h=l);let u=Number(n.restVol)||(2*l)**3*.96,d=Number.isFinite(Number(n.regime))?Number(n.regime):1,p=d===1?c.rhoLiquid:c.rhoSolid,g=Number(n.mass)||p*u,_=Number.isFinite(Number(n.temperatureK))?Number(n.temperatureK):d===1?Math.max(295,c.meltTempK+20):293.15,v=a*8;f[v+0]=0,f[v+1]=0,f[v+2]=0,f[v+3]=l,f[v+4]=n.isBath?-2:-1,f[v+5]=g,f[v+6]=o,f[v+7]=u;let y=a*12;m[y+0]=Number(n.position?.[0])||0,m[y+1]=Number(n.position?.[1])||0,m[y+2]=Number(n.position?.[2])||0,m[y+3]=l,m[y+4]=Number(n.velocity?.[0])||0,m[y+5]=Number(n.velocity?.[1])||0,m[y+6]=Number(n.velocity?.[2])||0,m[y+7]=-1,m[y+8]=_,m[y+9]=d===3?2:+(d===1),m[y+10]=0,m[y+11]=d}return Object.freeze({bodyCount:o,rigidParticleCount:s,freeParticleCount:c,particleCount:l,maxParticleRadius:h,materialTable:r,bodiesData:u,localPartData:f,worldPartData:m})}var le=`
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
`,ue=`
${le}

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
`,de=`
${le}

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
`,fe=`
${le}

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
`,pe=`
${le}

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
`,me=`
${`
${le}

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
${E}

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
`,he=`
${le}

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
`,ge=`
${le}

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
`,_e=`
${le}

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
`,ve=`
${le}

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
`;function ye(e,{rigidBodySpecs:t=[],freeFluidParticles:n=[],jointSpecs:r=[],jointIterations:a=4,materialTable:o=null,reactionTable:s=null,boxMin:c=[-6.5,0,-6.5],boxMax:l=[6.5,16,6.5],enableBoxBounds:u=!0,gravity:d=[0,-9.81,0],contactOmega:f=62,sphSoundSpeed:p=22,sphViscScale:_=1,sphTensionScale:v=1,shockEosGain:y=0,capillaryWettingGain:b=0,emCoilCurrentA:S=0,emFreqHz:C=25e3,emCoilPos:w=[0,1.8,0],emCoilRadius:T=0,thermalGain:E=12,fractureGain:D=1,reactionGain:O=0,waterBathThermal:k=!0,waterBathChemical:A=null,bathConvectionNu:ee=6.5,dragLinear:te=.08,maxSpeed:j=36,fourierScale:ne=26.2,floorTempK:M=293.15,ceilingTempK:N=180,ambientTempK:P=293.15,floorHeatGain:re=2.6,spherePos:F=[0,2.2,0],sphereRadius:I=2.2,sphereTempK:L=293.15,label:R=`ulg-hybrid-dynamics`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createHybridRigidSphSessionWebGpu requires a live WebGPU GPUDevice`);let z=o,ie=s;if(!z&&!ie){let e=x();z=e.materialTable,ie=e.reactionTable}else if(z&&!ie){let e=z.count,t=new Float32Array(Math.max(1,e*e)*4);for(let n=0;n<e*e;n+=1)t[n*4+0]=-1,t[n*4+1]=99999;ie={matCount:e,reactionCount:0,reactions:[],data:t}}let H=K({rigidBodySpecs:t,freeFluidParticles:n,materialTable:z}),ae=H.bodyCount,U=H.particleCount,se=H.materialTable.count,G=H.maxParticleRadius,ce=Math.max(.14,G*3.15),le=Math.max(1,l[0]-c[0]+ce*2),ye=Math.max(1,l[1]-c[1]+ce*2),be=Math.max(1,l[2]-c[2]+ce*2),xe=ce,Se=Math.max(4,Math.ceil(le/xe)),Ce=Math.max(4,Math.ceil(ye/xe)),we=Math.max(4,Math.ceil(be/xe));for(;Se*Ce*we>13e4;)xe*=1.12,Se=Math.max(4,Math.ceil(le/xe)),Ce=Math.max(4,Math.ceil(ye/xe)),we=Math.max(4,Math.ceil(be/xe));let Te=Se*Ce*we,Ee=[c[0]-ce,c[1]-ce,c[2]-ce],q=Math.ceil((Te+1)/512),J={enableBoxBounds:!!u,gravity:[...d],boxMin:[...c],boxMax:[...l],contactOmega:f,sphSoundSpeed:p,sphViscScale:_,sphTensionScale:v,shockEosGain:y,capillaryWettingGain:b,emCoilCurrentA:S,emFreqHz:C,emCoilPos:[...w],emCoilRadius:T,thermalGain:E,fractureGain:D,reactionGain:O,waterBathThermal:!!k,waterBathChemical:A==null?null:!!A,bathConvectionNu:Math.max(1,Number(ee)||6.5),dragLinear:te,maxSpeed:j,fourierScale:Math.max(.01,Number(ne)||1),floorTempK:M,ceilingTempK:N,ambientTempK:P,floorHeatGain:re,spherePos:[...F],spherePrevPos:[...F],sphereVel:[0,0,0],sphereRadius:I,sphereTempK:L},De=[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`storage`),g(4,`storage`),g(5,`storage`)],Oe=m(e,{cacheKey:`ulg-hybrid-clear-cells.v4`,label:`${R}-clear-cells`,code:ue,entryPoint:`clear_cells`,bindings:De}),ke=m(e,{cacheKey:`ulg-hybrid-scatter-count.v4`,label:`${R}-scatter-count`,code:ue,entryPoint:`scatter_and_count`,bindings:De}),Ae=[g(0,`uniform`),g(1,`read-only-storage`),g(2,`storage`),g(3,`storage`),g(4,`storage`)],je=m(e,{cacheKey:`ulg-hybrid-scan-local.v4`,label:`${R}-scan-local`,code:de,entryPoint:`scan_cells_local`,bindings:Ae}),Me=m(e,{cacheKey:`ulg-hybrid-scan-blocks.v4`,label:`${R}-scan-blocks`,code:de,entryPoint:`scan_block_sums`,bindings:Ae}),Ne=m(e,{cacheKey:`ulg-hybrid-scan-add.v4`,label:`${R}-scan-add`,code:de,entryPoint:`scan_cells_add`,bindings:Ae}),Pe=m(e,{cacheKey:`ulg-hybrid-bin-csr.v4`,label:`${R}-bin-csr`,code:fe,entryPoint:`bin_particles_csr`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`storage`),g(3,`storage`)]}),Y=m(e,{cacheKey:`ulg-hybrid-sph-dens.v13`,label:`${R}-sph-dens`,code:pe,entryPoint:`sph_density_pressure`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`storage`),g(7,`read-only-storage`)]}),X=m(e,{cacheKey:`ulg-hybrid-coupled-forces.v20`,label:`${R}-coupled-forces`,code:me,entryPoint:`solve_coupled_forces`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`read-only-storage`),g(7,`read-only-storage`),g(8,`storage`)]}),Fe=m(e,{cacheKey:`ulg-hybrid-capillary-wetting.v1`,label:`${R}-capillary-wetting`,code:he,entryPoint:`solve_capillary_wetting`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`storage`),g(7,`read-only-storage`)]}),Ie=m(e,{cacheKey:`ulg-hybrid-chem-rxn.v4`,label:`${R}-chem-rxn`,code:ge,entryPoint:`evaluate_chemical_reactions`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`read-only-storage`),g(7,`storage`),g(8,`storage`)]}),Le=[g(0,`uniform`),g(1,`read-only-storage`),g(2,`storage`),g(3,`storage`),g(4,`storage`),g(5,`read-only-storage`)],Re=m(e,{cacheKey:`ulg-hybrid-update-parts.v6`,label:`${R}-update-parts`,code:_e,entryPoint:`update_particles_and_phase`,bindings:Le}),Z=m(e,{cacheKey:`ulg-hybrid-integrate-bodies.v5`,label:`${R}-integrate-bodies`,code:_e,entryPoint:`integrate_rigid_bodies`,bindings:Le}),ze=m(e,{cacheKey:`ulg-hybrid-telemetry.v5`,label:`${R}-telemetry`,code:ve,entryPoint:`reduce_telemetry`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`storage`),g(6,`read-only-storage`)]}),Be=Math.max(16*1024*1024,Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024),Q=(e,t)=>Math.min(Be,Math.max(t,e)),$=e.createBuffer({label:`${R}-params`,size:256,usage:W.UNIFORM|W.COPY_DST}),Ve=e.createBuffer({label:`${R}-mat-lut`,size:Q(H.materialTable.data.byteLength,128),usage:W.STORAGE|W.COPY_DST}),He=e.createBuffer({label:`${R}-rxn-lut`,size:Q(ie.data.byteLength,16),usage:W.STORAGE|W.COPY_DST}),Ue=e.createBuffer({label:`${R}-bodies`,size:Q(H.bodiesData.byteLength,128),usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),We=e.createBuffer({label:`${R}-local-parts`,size:Q(H.localPartData.byteLength,32),usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),Ge=e.createBuffer({label:`${R}-world-parts`,size:Q(H.worldPartData.byteLength,48),usage:W.STORAGE|W.VERTEX|W.COPY_DST|W.COPY_SRC}),Ke=e.createBuffer({label:`${R}-cell-counts`,size:Q((Te+1)*4,16),usage:W.STORAGE}),qe=e.createBuffer({label:`${R}-cell-offsets`,size:Q((Te+1)*4,16),usage:W.STORAGE}),Je=e.createBuffer({label:`${R}-cell-cursors`,size:Q((Te+1)*4,16),usage:W.STORAGE}),Ye=e.createBuffer({label:`${R}-block-sums`,size:Math.max(2048,q*4),usage:W.STORAGE}),Xe=e.createBuffer({label:`${R}-sorted-idx`,size:Q(U*4,16),usage:W.STORAGE}),Ze=e.createBuffer({label:`${R}-sph-state`,size:Q(U*16,16),usage:W.STORAGE}),Qe=e.createBuffer({label:`${R}-part-wrench`,size:Q(U*48,48),usage:W.STORAGE}),$e=e.createBuffer({label:`${R}-active-cnt`,size:32,usage:W.STORAGE|W.COPY_DST}),et=e.createBuffer({label:`${R}-tel`,size:64,usage:W.STORAGE|W.COPY_SRC}),tt=e.createBuffer({label:`${R}-tel-read`,size:64,usage:W.MAP_READ|W.COPY_DST}),nt=null,rt=null,it=null;e.queue.writeBuffer(Ve,0,H.materialTable.data),e.queue.writeBuffer(He,0,ie.data),e.queue.writeBuffer(Ue,0,H.bodiesData),e.queue.writeBuffer(We,0,H.localPartData),e.queue.writeBuffer(Ge,0,H.worldPartData),e.queue.writeBuffer($e,0,new Uint32Array(8));let at=h(e,{layout:Oe.bindGroupLayout,label:`${R}-bg-cs`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ue}},{binding:2,resource:{buffer:We}},{binding:3,resource:{buffer:Ge}},{binding:4,resource:{buffer:Ke}},{binding:5,resource:{buffer:$e}}]}),ot=h(e,{layout:je.bindGroupLayout,label:`${R}-bg-scan`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ke}},{binding:2,resource:{buffer:qe}},{binding:3,resource:{buffer:Je}},{binding:4,resource:{buffer:Ye}}]}),st=h(e,{layout:Pe.bindGroupLayout,label:`${R}-bg-bin`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ge}},{binding:2,resource:{buffer:Je}},{binding:3,resource:{buffer:Xe}}]}),ct=h(e,{layout:Y.bindGroupLayout,label:`${R}-bg-sph`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ve}},{binding:2,resource:{buffer:We}},{binding:3,resource:{buffer:Ge}},{binding:4,resource:{buffer:qe}},{binding:5,resource:{buffer:Xe}},{binding:6,resource:{buffer:Ze}},{binding:7,resource:{buffer:$e}}]}),lt=h(e,{layout:X.bindGroupLayout,label:`${R}-bg-forces`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ve}},{binding:2,resource:{buffer:Ue}},{binding:3,resource:{buffer:We}},{binding:4,resource:{buffer:Ge}},{binding:5,resource:{buffer:qe}},{binding:6,resource:{buffer:Xe}},{binding:7,resource:{buffer:Ze}},{binding:8,resource:{buffer:Qe}}]}),ut=h(e,{layout:Fe.bindGroupLayout,label:`${R}-bg-capillary`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ve}},{binding:2,resource:{buffer:We}},{binding:3,resource:{buffer:Ge}},{binding:4,resource:{buffer:qe}},{binding:5,resource:{buffer:Xe}},{binding:6,resource:{buffer:Qe}},{binding:7,resource:{buffer:$e}}]}),dt=Array.isArray(r)&&r.length>0?B(e,{bodiesBuf:Ue,bodyCount:ae,jointSpecs:r,bodiesData:H.bodiesData,bodyStride:32,iterations:a,label:`${R}-joints`}):null,ft=h(e,{layout:Ie.bindGroupLayout,label:`${R}-bg-rxn`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ve}},{binding:2,resource:{buffer:He}},{binding:3,resource:{buffer:We}},{binding:4,resource:{buffer:Ge}},{binding:5,resource:{buffer:qe}},{binding:6,resource:{buffer:Xe}},{binding:7,resource:{buffer:Qe}},{binding:8,resource:{buffer:$e}}]}),pt=h(e,{layout:Re.bindGroupLayout,label:`${R}-bg-int`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ve}},{binding:2,resource:{buffer:Ue}},{binding:3,resource:{buffer:We}},{binding:4,resource:{buffer:Ge}},{binding:5,resource:{buffer:Qe}}]}),mt=h(e,{layout:ze.bindGroupLayout,label:`${R}-bg-tel`,entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:Ue}},{binding:2,resource:{buffer:We}},{binding:3,resource:{buffer:Ge}},{binding:4,resource:{buffer:$e}},{binding:5,resource:{buffer:et}},{binding:6,resource:{buffer:Ve}}]}),ht=Math.max(1,Math.ceil((Te+1)/64)),gt=Math.max(1,Math.ceil(U/64)),_t=Math.max(1,Math.ceil(Math.max(1,ae)/64)),vt=0,yt=0,bt=!1,xt=!1,St=Object.freeze({schema:V,stepIndex:0,simTime:0,bodyCount:ae,intactBodyCount:ae,particleCount:U,rigidParticleCount:H.rigidParticleCount,sphLiquidCount:H.freeParticleCount,fracturedCount:0,vaporCount:0,reactionEventCount:0,kineticEnergy:0,avgTempK:293.15,linearMomentum:Object.freeze([0,0,0]),hotLightPos:Object.freeze([0,0,0]),hotLightTempK:0,cellCount:Te,accuracyTier:i.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function Ct(){return ie.reactionCount<=0?0:J.waterBathChemical===null?J.reactionGain:J.waterBathChemical?Math.max(1.5,J.reactionGain):0}function wt(t){let n=new ArrayBuffer(256);new Uint32Array(n,0,8).set([ae,U,Se,Ce,we,Te,se,vt]);let r=Ct();new Float32Array(n,32,52).set([t,J.contactOmega,ce,J.sphSoundSpeed,J.thermalGain,J.fractureGain,J.dragLinear,J.maxSpeed,J.gravity[0],J.gravity[1],J.gravity[2],+!!J.enableBoxBounds,J.boxMin[0],J.boxMin[1],J.boxMin[2],J.sphViscScale,J.boxMax[0],J.boxMax[1],J.boxMax[2],J.sphTensionScale,Ee[0],Ee[1],Ee[2],1/xe,J.spherePos[0],J.spherePos[1],J.spherePos[2],J.sphereRadius,J.sphereVel[0],J.sphereVel[1],J.sphereVel[2],J.sphereTempK,J.floorTempK,J.ambientTempK,J.floorHeatGain,ie.reactionCount>0?J.reactionGain:0,+!!J.waterBathThermal,r,J.waterBathThermal?J.bathConvectionNu:1,J.ceilingTempK,J.shockEosGain,J.capillaryWettingGain,J.emCoilCurrentA,J.emFreqHz,J.emCoilPos[0],J.emCoilPos[1],J.emCoilPos[2],J.emCoilRadius,J.fourierScale,0,0,0]),e.queue.writeBuffer($,0,n)}function Tt(e={}){if(Array.isArray(e.gravity)&&(J.gravity=[...e.gravity]),Array.isArray(e.boxMin)&&(J.boxMin=[...e.boxMin]),Array.isArray(e.boxMax)&&(J.boxMax=[...e.boxMax]),e.enableBoxBounds!==void 0&&(J.enableBoxBounds=!!e.enableBoxBounds),Number.isFinite(Number(e.contactOmega))&&(J.contactOmega=Number(e.contactOmega)),Number.isFinite(Number(e.sphSoundSpeed))&&(J.sphSoundSpeed=Number(e.sphSoundSpeed)),Number.isFinite(Number(e.sphViscScale))&&(J.sphViscScale=Number(e.sphViscScale)),Number.isFinite(Number(e.sphTensionScale))&&(J.sphTensionScale=Number(e.sphTensionScale)),Number.isFinite(Number(e.shockEosGain))&&(J.shockEosGain=Math.max(0,Number(e.shockEosGain))),Number.isFinite(Number(e.capillaryWettingGain))&&(J.capillaryWettingGain=Math.max(0,Number(e.capillaryWettingGain))),Number.isFinite(Number(e.emCoilCurrentA))&&(J.emCoilCurrentA=Math.max(0,Number(e.emCoilCurrentA))),Number.isFinite(Number(e.emFreqHz))&&(J.emFreqHz=Math.max(10,Number(e.emFreqHz))),Array.isArray(e.emCoilPos)&&(J.emCoilPos=[...e.emCoilPos]),Number.isFinite(Number(e.emCoilRadius))&&(J.emCoilRadius=Math.max(0,Number(e.emCoilRadius))),Number.isFinite(Number(e.thermalGain))&&(J.thermalGain=Number(e.thermalGain)),Number.isFinite(Number(e.fourierScale))&&(J.fourierScale=Math.max(.01,Number(e.fourierScale))),Number.isFinite(Number(e.fractureGain))&&(J.fractureGain=Number(e.fractureGain)),Number.isFinite(Number(e.reactionGain))&&(J.reactionGain=Number(e.reactionGain)),e.waterBathThermal!==void 0&&(J.waterBathThermal=!!e.waterBathThermal),e.waterBathChemical!==void 0&&(J.waterBathChemical=e.waterBathChemical===null?null:!!e.waterBathChemical),Number.isFinite(Number(e.bathConvectionNu))&&(J.bathConvectionNu=Math.max(1,Number(e.bathConvectionNu))),Number.isFinite(Number(e.dragLinear))&&(J.dragLinear=Number(e.dragLinear)),Number.isFinite(Number(e.floorTempK))&&(J.floorTempK=Number(e.floorTempK)),Number.isFinite(Number(e.ceilingTempK))&&(J.ceilingTempK=Number(e.ceilingTempK)),Number.isFinite(Number(e.ambientTempK))&&(J.ambientTempK=Number(e.ambientTempK)),Number.isFinite(Number(e.floorHeatGain))&&(J.floorHeatGain=Number(e.floorHeatGain)),Number.isFinite(Number(e.sphereRadius))&&(J.sphereRadius=Number(e.sphereRadius)),Number.isFinite(Number(e.sphereTempK))&&(J.sphereTempK=Number(e.sphereTempK)),Array.isArray(e.spherePos)){let t=Math.max(.001,Number(e.sphereDt)||1/60);J.sphereVel=[(e.spherePos[0]-J.spherePos[0])/t,(e.spherePos[1]-J.spherePos[1])/t,(e.spherePos[2]-J.spherePos[2])/t],J.spherePrevPos=[...J.spherePos],J.spherePos=[...e.spherePos]}Array.isArray(e.sphereVel)&&(J.sphereVel=[...e.sphereVel])}async function Et({dt:t=1/240,substeps:n=4,readTelemetry:r=!1}={}){if(bt||U===0)return St;let a=Math.max(1,Math.min(24,Math.trunc(n))),o=Math.max(1e-4,Math.min(.012,Number(t)||1/240));wt(o);let s=e.createCommandEncoder({label:`${R}-step-${vt}`}),c=s.beginComputePass({label:`${R}-pass`});for(let e=0;e<a;e+=1)c.setBindGroup(0,at),c.setPipeline(Oe.pipeline),c.dispatchWorkgroups(ht),c.setPipeline(ke.pipeline),c.dispatchWorkgroups(gt),c.setBindGroup(0,ot),c.setPipeline(je.pipeline),c.dispatchWorkgroups(q),c.setPipeline(Me.pipeline),c.dispatchWorkgroups(1),c.setPipeline(Ne.pipeline),c.dispatchWorkgroups(q),c.setBindGroup(0,st),c.setPipeline(Pe.pipeline),c.dispatchWorkgroups(gt),c.setBindGroup(0,ct),c.setPipeline(Y.pipeline),c.dispatchWorkgroups(gt),c.setBindGroup(0,lt),c.setPipeline(X.pipeline),c.dispatchWorkgroups(gt),J.capillaryWettingGain>.001&&(c.setBindGroup(0,ut),c.setPipeline(Fe.pipeline),c.dispatchWorkgroups(gt)),ie.reactionCount>0&&(J.reactionGain>0||Ct()>0)&&(c.setBindGroup(0,ft),c.setPipeline(Ie.pipeline),c.dispatchWorkgroups(gt)),c.setBindGroup(0,pt),c.setPipeline(Re.pipeline),c.dispatchWorkgroups(gt),ae>0&&(c.setPipeline(Z.pipeline),c.dispatchWorkgroups(_t)),dt&&dt.encodeIntoPass(c,o),vt+=1,yt+=o;c.setBindGroup(0,at),c.setPipeline(Oe.pipeline),c.dispatchWorkgroups(ht),c.setPipeline(ke.pipeline),c.dispatchWorkgroups(gt),c.setBindGroup(0,mt),c.setPipeline(ze.pipeline),c.dispatchWorkgroups(1),c.end();let l=r&&!xt&&tt.mapState===`unmapped`;if(l&&(xt=!0,s.copyBufferToBuffer(et,0,tt,0,64)),e.queue.submit([s.finish()]),l)try{if(await tt.mapAsync(W.MAP_READ),!bt){let e=new Float32Array(tt.getMappedRange(0,64));St=Object.freeze({schema:V,stepIndex:vt,simTime:yt,bodyCount:ae,intactBodyCount:Math.round(e[2]),particleCount:U,rigidParticleCount:Math.round(e[4]),sphLiquidCount:Math.round(e[5]),fracturedCount:Math.round(e[6]),vaporCount:Math.round(e[7]),reactionEventCount:Math.round(e[11]),kineticEnergy:e[0],avgTempK:e[1],linearMomentum:Object.freeze([e[8],e[9],e[10]]),hotLightPos:Object.freeze([e[12],e[13],e[14]]),hotLightTempK:e[15],cellCount:Te,accuracyTier:i.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{tt.unmap()}catch{}}catch(e){if(!bt&&e?.name!==`AbortError`)throw e}finally{xt=!1}return St}async function Dt(){if(bt||U===0)return{bodies:new Float32Array,worldParticles:new Float32Array,localParticles:new Float32Array};nt||(nt=e.createBuffer({label:`${R}-bodies-read`,size:Q(H.bodiesData.byteLength,128),usage:W.MAP_READ|W.COPY_DST}),rt=e.createBuffer({label:`${R}-world-read`,size:Q(H.worldPartData.byteLength,48),usage:W.MAP_READ|W.COPY_DST}),it=e.createBuffer({label:`${R}-local-read`,size:Q(H.localPartData.byteLength,32),usage:W.MAP_READ|W.COPY_DST}));let t=e.createCommandEncoder({label:`${R}-snapshot`});t.copyBufferToBuffer(Ue,0,nt,0,H.bodiesData.byteLength),t.copyBufferToBuffer(Ge,0,rt,0,H.worldPartData.byteLength),t.copyBufferToBuffer(We,0,it,0,H.localPartData.byteLength),e.queue.submit([t.finish()]),await Promise.all([nt.mapAsync(W.MAP_READ),rt.mapAsync(W.MAP_READ),it.mapAsync(W.MAP_READ)]);let n=new Float32Array(nt.getMappedRange().slice(0)),r=new Float32Array(rt.getMappedRange().slice(0)),i=new Float32Array(it.getMappedRange().slice(0));try{nt.unmap()}catch{}try{rt.unmap()}catch{}try{it.unmap()}catch{}return{bodies:n,worldParticles:r,localParticles:i}}function Ot(){if(!bt){bt=!0;try{dt?.dispose()}catch{}for(let e of[$,Ve,He,Ue,We,Ge,Ke,qe,Je,Ye,Xe,Ze,Qe,$e,et,tt,nt,rt,it])try{e?.destroy()}catch{}}}return Object.freeze({schema:V,lawAdapter:oe,get bodyCount(){return ae},get particleCount(){return U},get jointCount(){return dt?.jointCount||0},get materialTable(){return H.materialTable},get reactionTable(){return ie},get maxParticleRadius(){return G},get stepIndex(){return vt},get simTime(){return yt},getStateParams:()=>({...J,hotLightPos:St.hotLightPos,hotLightTempK:St.hotLightTempK}),getResidentBodiesBuffer:()=>Ue,getResidentLocalParticlesBuffer:()=>We,getResidentWorldParticlesBuffer:()=>Ge,getResidentMaterialLutBuffer:()=>Ve,getResidentSphStateBuffer:()=>Ze,getResidentJointsBuffer:()=>dt?.getResidentJointsBuffer()||null,setJointMotor:(e,t)=>dt?.setJointMotor(e,t),getTelemetry:()=>St,setRuntimeParams:Tt,readSnapshot:Dt,step:Et,dispose:Ot})}function be(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`hybrid-rigid-sph-dynamics@1`)?e.resolveModule(`hybrid-rigid-sph-dynamics@1`)?.descriptor||null:e.registerModule({method:{model:`hybrid-rigid-sph-dynamics`,version:1},kernel:{sourceModule:`src/runtime/sph/hybridRigidSphDynamicsGpu.js`,entryPoint:`solve_coupled_forces`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-4,max:.012,required:!1},substeps:{type:`number`,min:1,max:24,required:!1},floorTempK:{type:`number`,min:20,max:5e3,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[.01,100],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=b([`Fe`,`H2O`]),a=se({shape:`Box`,resolution:2,particleRadius:.14,material:`Fe`}),o=se({shape:`Box`,resolution:2,particleRadius:.14,material:`H2O`}),s=ye(n,{materialTable:i,rigidBodySpecs:[{position:[-.8,1.5,0],velocity:[1.5,0,0],materialKey:`Fe`,shape:`Box`,renderScale:a.renderScale,particles:a.particles},{position:[.8,1.5,0],velocity:[-1.5,0,0],materialKey:`H2O`,shape:`Box`,renderScale:o.renderScale,particles:o.particles}],floorTempK:r.floorTempK??293.15}),c=await s.step({dt:r.dt??1/240,substeps:r.substeps??4,readTelemetry:!0});return s.dispose(),t({artifactId:`${e.taskId}:hybrid-rigid-sph:${c.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/sph/hybridRigidSphDynamicsGpu.js`,entryPoint:`createHybridRigidSphSessionWebGpu`,kernelEntryPoint:`solve_coupled_forces`},representation:`se3-dlm-localized-sph-f32`,outputs:{telemetry:c},execution:{backend:`webgpu-hybrid-rigid-sph`,placement:`local`},validity:{finite:Number.isFinite(c.kineticEnergy)},validation:{status:`pass`,validationMode:`gpu-hybrid-rigid-sph`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}async function xe(e,{materialTable:t=null,reactionTable:n=null}={}){if(!e||typeof e.store!=`function`)return Object.freeze({refs:[],closureIds:[],count:0});let r=Array.isArray(t?.materials)?t.materials.map(e=>e.key):[],i=Array.isArray(n?.reactions)?n.reactions.map(e=>e.equation):[],s=D(),c={temperatureK:[20,5500]},l={bankSchema:S,materialCount:r.length,materialKeys:r,lookupSource:`canonicalMaterialLookup+materialPbrOpticsBridge`},u=o({closureFamily:`material`,closureId:`hybrid-dynamics-material-bank-closure`,material:r.join(`,`)||`multi-material`,producer:{service:`ulg-runtime`,toolchain:`gate1-gate2-canonical-material-lookup`,commit:null},validityDomain:c,units:{density:`kg/m3`,modulus:`Pa`,temperature:`K`,thermalConductivity:`W/(m*K)`},properties:l,derivatives:!1,provenance:{source:`canonical-material-lookup`,notes:[`Derived from ULG Gate 1-2 banks via canonicalMaterialLookup.js + materialPbrOpticsBridge.js.`]}}),d=a({closureId:u.closureId,materialKeys:r}),f=a({bankSchema:S}),p={...u,inputHash:d,methodHash:f,execution:{mode:`webgpu-material-lut-closure`,backend:`webgpu-hybrid-rigid-sph`},validity:{temperatureK:c.temperatureK},provenance:{...u.provenance,inputHash:d,methodHash:f}},m={temperatureK:[20,5500]},h={lutSchema:w,reactionCount:i.length,equations:i,discoverySource:`discoverReactionCandidates+standardReactionEnthalpyReference`},g=o({closureFamily:`phase-equilibrium`,closureId:`hybrid-dynamics-arrhenius-reaction-closure`,material:r.slice(0,8).join(`,`)||`reactive-mix`,producer:{service:`ulg-runtime`,toolchain:`gate2-arrhenius-reaction-lut`,commit:null},validityDomain:m,units:{activationTemp:`K`,specificExotherm:`J/kg`},properties:h,derivatives:!1,provenance:{source:`gate2-reaction-discovery`,notes:[`Compiled into N x N GPU Arrhenius reaction matrix evaluated by evaluate_chemical_reactions.`]}}),_=a({closureId:g.closureId,equations:i}),v=a({lutSchema:w}),y=[s,p,{...g,inputHash:_,methodHash:v,execution:{mode:`webgpu-arrhenius-reaction-closure`,backend:`webgpu-hybrid-rigid-sph`},validity:{temperatureK:m.temperatureK},provenance:{...g.provenance,inputHash:_,methodHash:v}}],b=new Set((e.list?.()||[]).map(e=>`${e.closureKind}|${e.inputHash}|${e.methodHash}`)),x=[],C=[];for(let t of y){C.push(t.closureId);let n=`${t.closureKind}|${t.inputHash}|${t.methodHash}`;if(!b.has(n)){let r=await e.store(t);x.push(r),b.add(n)}}return Object.freeze({refs:Object.freeze(x),closureIds:Object.freeze(C),count:C.length})}var Se=`peercompute.ulg.mesh-rigid-particles.v1`,Ce=Object.freeze({Gear:10,Torus:11,GripperJaw:12,Crucible:13,Beam:14,Arch:15});function we(e,t,n){let r=Math.hypot(e,t,n);return r<1e-12?[0,1,0]:[e/r,t/r,n/r]}function Te(e){if(e instanceof Uint32Array)return{indices:e,indexFormat:`uint32`};if(e.length%2!=0){let t=new Uint16Array(e.length+1);return t.set(e),t[e.length]=e[e.length-1]||0,{indices:t,indexFormat:`uint16`,drawIndexCount:e.length}}return{indices:e,indexFormat:`uint16`,drawIndexCount:e.length}}function Ee(e,t,{smoothNormals:n=!1,flipWinding:r=!1}={}){let i=Math.floor(t.length/3),a=Math.floor(e.length/3);if(i<=0||a<=0)throw Error(`buildInterleavedMesh requires at least one valid triangle`);if(n){let n=new Float32Array(a*3),o=new Uint32Array(i*3);for(let a=0;a<i;a+=1){let i=t[a*3+0],s=r?t[a*3+2]:t[a*3+1],c=r?t[a*3+1]:t[a*3+2];o[a*3+0]=i,o[a*3+1]=s,o[a*3+2]=c;let l=e[i*3+0],u=e[i*3+1],d=e[i*3+2],f=e[s*3+0],p=e[s*3+1],m=e[s*3+2],h=e[c*3+0],g=e[c*3+1],_=e[c*3+2],v=f-l,y=p-u,b=m-d,x=h-l,S=g-u,C=_-d,w=y*C-b*S,T=b*x-v*C,E=v*S-y*x;for(let e of[i,s,c])n[e*3+0]+=w,n[e*3+1]+=T,n[e*3+2]+=E}let s=new Float32Array(a*6);for(let t=0;t<a;t+=1){let[r,i,a]=we(n[t*3+0],n[t*3+1],n[t*3+2]);s[t*6+0]=e[t*3+0],s[t*6+1]=e[t*3+1],s[t*6+2]=e[t*3+2],s[t*6+3]=r,s[t*6+4]=i,s[t*6+5]=a}let{indices:c,indexFormat:l,drawIndexCount:u}=Te(a<=65535?new Uint16Array(o):o);return{vertices:s,indices:c,indexFormat:l,indexCount:u??c.length,positions:Float32Array.from(e),triangles:o}}let o=i*3,s=new Float32Array(o*6),c=new Uint32Array(o),l=new Float32Array(o*3);for(let n=0;n<i;n+=1){let i=t[n*3+0],a=r?t[n*3+2]:t[n*3+1],o=r?t[n*3+1]:t[n*3+2],u=[e[i*3+0],e[i*3+1],e[i*3+2]],d=[e[a*3+0],e[a*3+1],e[a*3+2]],f=[e[o*3+0],e[o*3+1],e[o*3+2]],p=d[0]-u[0],m=d[1]-u[1],h=d[2]-u[2],g=f[0]-u[0],_=f[1]-u[1],v=f[2]-u[2],[y,b,x]=we(m*v-h*_,h*g-p*v,p*_-m*g),S=[u,d,f];for(let e=0;e<3;e+=1){let t=n*3+e;c[t]=t,l[t*3+0]=S[e][0],l[t*3+1]=S[e][1],l[t*3+2]=S[e][2],s[t*6+0]=S[e][0],s[t*6+1]=S[e][1],s[t*6+2]=S[e][2],s[t*6+3]=y,s[t*6+4]=b,s[t*6+5]=x}}let{indices:u,indexFormat:d,drawIndexCount:f}=Te(o<=65535?new Uint16Array(c):c);return{vertices:s,indices:u,indexFormat:d,indexCount:f??u.length,positions:l,triangles:c}}function q(e,t=[0,0,0]){let[n,r,i]=t,a=new Float32Array(e.vertices),o=a.length/6;for(let e=0;e<o;e+=1)a[e*6+0]-=n,a[e*6+1]-=r,a[e*6+2]-=i;let s=e.positions?new Float32Array(e.positions):new Float32Array(o*3);if(e.positions)for(let e=0;e<s.length;e+=3)s[e+0]-=n,s[e+1]-=r,s[e+2]-=i;else for(let e=0;e<o;e+=1)s[e*3+0]=a[e*6+0],s[e*3+1]=a[e*6+1],s[e*3+2]=a[e*6+2];return{...e,vertices:a,positions:s}}function J(e,{targetRadius:t=1,smoothNormals:n=!1,flipWinding:r=!1}={}){if(typeof e!=`string`||!e.trim())throw Error(`parseObjMesh requires non-empty Wavefront OBJ text`);let i=[],a=[],o=e.split(/\r?\n/);for(let e of o){let t=e.trim();if(!t||t.startsWith(`#`))continue;let n=t.split(/\s+/),r=n[0];if(r===`v`&&n.length>=4){let e=Number(n[1]),t=Number(n[2]),r=Number(n[3]);Number.isFinite(e)&&Number.isFinite(t)&&Number.isFinite(r)&&i.push(e,t,r)}else if(r===`f`&&n.length>=4){let e=i.length/3,t=[];for(let r=1;r<n.length;r+=1){let i=n[r].split(`/`)[0],a=Number.parseInt(i,10);!Number.isFinite(a)||a===0||(a=a>0?a-1:e+a,a>=0&&a<e&&t.push(a))}for(let e=1;e+1<t.length;e+=1)a.push(t[0],t[e],t[e+1])}}if(i.length<9||a.length<3)throw Error(`parseObjMesh found no valid vertices/faces in OBJ payload`);let s=1/0,c=1/0,l=1/0,u=-1/0,d=-1/0,f=-1/0;for(let e=0;e<i.length;e+=3)i[e]<s&&(s=i[e]),i[e]>u&&(u=i[e]),i[e+1]<c&&(c=i[e+1]),i[e+1]>d&&(d=i[e+1]),i[e+2]<l&&(l=i[e+2]),i[e+2]>f&&(f=i[e+2]);let p=.5*(s+u),m=.5*(c+d),h=.5*(l+f),g=1e-6;for(let e=0;e<i.length;e+=3){let t=Math.hypot(i[e]-p,i[e+1]-m,i[e+2]-h);t>g&&(g=t)}let _=(Number(t)>0?Number(t):1)/g,v=new Float32Array(i.length);for(let e=0;e<i.length;e+=3)v[e+0]=(i[e+0]-p)*_,v[e+1]=(i[e+1]-m)*_,v[e+2]=(i[e+2]-h)*_;return Ee(v,new Uint32Array(a),{smoothNormals:n,flipWinding:r})}function De(e,t,n){let r=e.length,i=t?t.length:0,a=[],o=[],s=(e,t,n)=>o.push(e,t,n),c=(e,t,n)=>{let r=a.length/3;return a.push(e,t,n),r};if(i===0){let t=0,i=0;for(let n of e)t+=n[0],i+=n[1];t/=r,i/=r;let a=c(t,i,n),o=c(t,i,-n),l=e.map(e=>c(e[0],e[1],n)),u=e.map(e=>c(e[0],e[1],-n));for(let e=0;e<r;e+=1){let t=(e+1)%r;s(a,l[e],l[t]),s(o,u[t],u[e]),s(l[e],u[e],u[t]),s(l[e],u[t],l[t])}}else{let i=e.map(e=>c(e[0],e[1],n)),a=e.map(e=>c(e[0],e[1],-n)),o=t.map(e=>c(e[0],e[1],n)),l=t.map(e=>c(e[0],e[1],-n));for(let e=0;e<r;e+=1){let t=(e+1)%r;s(o[e],i[e],i[t]),s(o[e],i[t],o[t]),s(l[e],a[t],a[e]),s(l[e],l[t],a[t]),s(i[e],a[e],a[t]),s(i[e],a[t],i[t]),s(o[e],o[t],l[t]),s(o[e],l[t],l[e])}}return Ee(new Float32Array(a),new Uint32Array(o),{smoothNormals:!1})}function Oe({teeth:e=8,outerRadius:t=1.05,rootRadius:n=.72,holeRadius:r=.24,thickness:i=.38}={}){let a=Math.max(5,Math.min(24,Math.trunc(e))),o=[],s=[],c=a*4;for(let e=0;e<c;e+=1){let i=Math.floor(e/4),l=e%4,u=i/a*Math.PI*2,d=Math.PI*2/a,f=u,p=n;l===0?(f=u+d*.06,p=n):l===1?(f=u+d*.22,p=t):l===2?(f=u+d*.48,p=t):(f=u+d*.64,p=n),o.push([Math.cos(f)*p,Math.sin(f)*p]);let m=e/c*Math.PI*2;s.push([Math.cos(m)*r,Math.sin(m)*r])}return De(o,r>.04?s:null,i*.5)}function ke({majorRadius:e=.85,minorRadius:t=.28,radialSegs:n=24,tubularSegs:r=12}={}){let i=[],a=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2,s=Math.cos(o),c=Math.sin(o);for(let n=0;n<r;n+=1){let a=n/r*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=e+t*o;i.push(u*s,t*l,u*c)}}for(let e=0;e<n;e+=1){let t=(e+1)%n;for(let n=0;n<r;n+=1){let i=(n+1)%r,o=e*r+n,s=t*r+n,c=t*r+i,l=e*r+i;a.push(o,c,s,o,l,c)}}return Ee(new Float32Array(i),new Uint32Array(a),{smoothNormals:!0})}function Ae({length:e=1.65,width:t=.34,thickness:n=.36,tipHook:r=.52,side:i=1}={}){let a=i>=0?1:-1,o=e*.5,s=t*.5,c=[[-a*s,o],[a*s,o],[a*s,-o],[-a*(s+r),-o],[-a*(s+r),-o+t*.88],[-a*s,-o+t*.88]];return De(a>=0?c.reverse():c,null,n*.5)}function je({outerRadius:e=1.15,wallThickness:t=.24,height:n=1.15,segments:r=18}={}){let i=e,a=Math.max(.15,e-t),o=n*.5,s=-o+t,c=[],l=[],u=(e,t,n)=>{let r=c.length/3;return c.push(e,t,n),r},d=u(0,-o,0),f=u(0,s,0),p=[],m=[],h=[],g=[];for(let e=0;e<r;e+=1){let t=e/r*Math.PI*2,n=Math.cos(t),c=Math.sin(t);p.push(u(i*n,-o,i*c)),m.push(u(i*n,o,i*c)),h.push(u(a*n,o,a*c)),g.push(u(a*n,s,a*c))}for(let e=0;e<r;e+=1){let t=(e+1)%r;l.push(p[e],m[e],m[t]),l.push(p[e],m[t],p[t]),l.push(m[e],h[e],h[t]),l.push(m[e],h[t],m[t]),l.push(h[e],g[e],g[t]),l.push(h[e],g[t],h[t]),l.push(f,g[t],g[e]),l.push(d,p[e],p[t])}return Ee(new Float32Array(c),new Uint32Array(l),{smoothNormals:!1})}function Me({halfExtents:e=[1.1,.24,.26]}={}){let[t,n,r]=e;return De([[-t,-n],[t,-n],[t,n],[-t,n]],null,r)}function Ne({outerRadius:e=1.2,innerRadius:t=.72,depth:n=.48,segments:r=12}={}){let i=[];for(let t=0;t<=r;t+=1){let n=t/r*Math.PI;i.push([Math.cos(n)*e,Math.sin(n)*e])}for(let e=r;e>=0;--e){let n=e/r*Math.PI;i.push([Math.cos(n)*t,Math.sin(n)*t])}return De(i,null,n*.5)}function Pe(e,t={}){switch(e){case`Gear`:return Oe(t);case`Torus`:return ke(t);case`GripperJaw`:return Ae(t);case`Crucible`:return je(t);case`Beam`:return Me(t);case`Arch`:return Ne(t);default:return Me(t)}}function Y(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m){let h=l-o,g=u-s,_=d-c,v=f-o,y=p-s,b=m-c,x=i*b-a*y,S=a*v-r*b,C=r*y-i*v,w=h*x+g*S+_*C;if(Math.abs(w)<1e-9)return!1;let T=1/w,E=e-o,D=t-s,O=n-c,k=(E*x+D*S+O*C)*T;if(k<-1e-6||k>1.000001)return!1;let A=D*_-O*g,ee=O*h-E*_,te=E*g-D*h,j=(r*A+i*ee+a*te)*T;return j<-1e-6||k+j>1.000001?!1:(v*A+y*ee+b*te)*T>1e-6}function X(e,t,n,r,i,a,o,s,c,l,u,d){let f=o-r,p=s-i,m=c-a,h=l-r,g=u-i,_=d-a,v=e-r,y=t-i,b=n-a,x=f*v+p*y+m*b,S=h*v+g*y+_*b;if(x<=0&&S<=0)return v*v+y*y+b*b;let C=e-o,w=t-s,T=n-c,E=f*C+p*w+m*T,D=h*C+g*w+_*T;if(E>=0&&D<=E)return C*C+w*w+T*T;let O=x*D-E*S;if(O<=0&&x>=0&&E<=0){let o=x/(x-E),s=e-(r+o*f),c=t-(i+o*p),l=n-(a+o*m);return s*s+c*c+l*l}let k=e-l,A=t-u,ee=n-d,te=f*k+p*A+m*ee,j=h*k+g*A+_*ee;if(j>=0&&te<=j)return k*k+A*A+ee*ee;let ne=te*S-x*j;if(ne<=0&&S>=0&&j<=0){let o=S/(S-j),s=e-(r+o*h),c=t-(i+o*g),l=n-(a+o*_);return s*s+c*c+l*l}let M=E*j-te*D;if(M<=0&&D-E>=0&&te-j>=0){let r=(D-E)/(D-E+(te-j)),i=e-(o+r*(l-o)),a=t-(s+r*(u-s)),f=n-(c+r*(d-c));return i*i+a*a+f*f}let N=1/(M+ne+O),P=ne*N,re=O*N,F=e-(r+f*P+h*re),I=t-(i+p*P+g*re),L=n-(a+m*P+_*re);return F*F+I*I+L*L}function Fe({mesh:e,particleRadius:t=.14,material:n=`Fe`,shellOnly:r=!1,maxParticles:i=280}={}){if(!e||!e.vertices||!e.indices)throw Error(`voxelizeMeshToRigidParticles requires a mesh with { vertices, indices }`);let a=typeof n==`object`&&n?.rhoSolid?n:C(n||`Fe`),o=e.vertices,s=e.triangles||e.indices,c=Math.floor((e.indexCount||s.length)/3),l=!e.positions,u=t=>l?[o[t*6+0],o[t*6+1],o[t*6+2]]:[e.positions[t*3+0],e.positions[t*3+1],e.positions[t*3+2]],d=new Float32Array(c*9),f=1/0,p=1/0,m=1/0,h=-1/0,g=-1/0,_=-1/0;for(let e=0;e<c;e+=1){let t=u(s[e*3+0]),n=u(s[e*3+1]),r=u(s[e*3+2]),i=e*9;d[i+0]=t[0],d[i+1]=t[1],d[i+2]=t[2],d[i+3]=n[0],d[i+4]=n[1],d[i+5]=n[2],d[i+6]=r[0],d[i+7]=r[1],d[i+8]=r[2];for(let e of[t,n,r])e[0]<f&&(f=e[0]),e[0]>h&&(h=e[0]),e[1]<p&&(p=e[1]),e[1]>g&&(g=e[1]),e[2]<m&&(m=e[2]),e[2]>_&&(_=e[2])}let v=Math.max(.035,Number(t)||.14),y=Math.max(1e-4,h-f),b=Math.max(1e-4,g-p),x=Math.max(1e-4,_-m),S=Math.max(1,Math.round(y/(2*v))),w=Math.max(1,Math.round(b/(2*v))),T=Math.max(1,Math.round(x/(2*v)));for(;S*w*T>Math.max(64,i*4);)v*=1.12,S=Math.max(1,Math.round(y/(2*v))),w=Math.max(1,Math.round(b/(2*v))),T=Math.max(1,Math.round(x/(2*v)));let E=[we(1,.0137,.0079),we(.0091,1,.0113),we(.0117,.0083,1)],D=(e,t,n)=>{let r=0;for(let i=0;i<3;i+=1){let[a,o,s]=E[i],l=0;for(let r=0;r<c;r+=1){let i=r*9;Y(e,t,n,a,o,s,d[i+0],d[i+1],d[i+2],d[i+3],d[i+4],d[i+5],d[i+6],d[i+7],d[i+8])&&(l+=1)}(l&1)==1&&(r+=1)}return r>=2},O=(e,t,n)=>{let r=1/0;for(let i=0;i<c;i+=1){let a=i*9,o=X(e,t,n,d[a+0],d[a+1],d[a+2],d[a+3],d[a+4],d[a+5],d[a+6],d[a+7],d[a+8]);o<r&&(r=o)}return r},k=y/S,A=b/w,ee=x/T,te=v*.78*(v*.78),j=[];for(let e=0;e<S;e+=1){let t=f+(e+.5)*k;for(let e=0;e<w;e+=1){let n=p+(e+.5)*A;for(let e=0;e<T;e+=1){let i=m+(e+.5)*ee,a=D(t,n,i);if(r){let e=O(t,n,i);(e<=te||a&&e<=v*1.45*(v*1.45))&&j.push([t,n,i])}else (a||O(t,n,i)<=v*.42*(v*.42))&&j.push([t,n,i])}}}if(j.length===0){let e=Math.max(1,Math.floor(c/Math.max(8,Math.min(64,i))));for(let t=0;t<c;t+=e){let e=t*9;j.push([(d[e+0]+d[e+3]+d[e+6])/3,(d[e+1]+d[e+4]+d[e+7])/3,(d[e+2]+d[e+5]+d[e+8])/3])}}let ne=j;if(j.length>i){ne=[];let e=j.length/i;for(let t=0;t<i;t+=1)ne.push(j[Math.min(j.length-1,Math.floor(t*e))])}let M=0,N=0,P=0;for(let e of ne)M+=e[0],N+=e[1],P+=e[2];M/=ne.length,N/=ne.length,P/=ne.length;let re=(2*v)**3*.96,F=a.rhoSolid*re,I=ne.map(e=>({localPos:[e[0]-M,e[1]-N,e[2]-P],radius:v,mass:F,restVol:re}));return{schema:Se,particles:I,centeredMesh:q(e,[M,N,P]),comOffset:[M,N,P],renderScale:1,particleRadius:v,restVol:re,particleMass:F,totalMass:F*I.length,bounds:{min:[f-M,p-N,m-P],max:[h-M,g-N,_-P]}}}var Ie=`ulg-dynamics-continuum-bridge-v1`;function Le(e){let t=String(e||`Fe`).trim();if(!t)return`Fe`;let n=t.toLowerCase();return n===`h2o`||n===`water`||n===`ice`?`h2o`:n===`fe`||n===`iron`?`fe`:n===`na`||n===`sodium`?`Na`:n===`cs`||n===`cesium`?`Cs`:n===`f`||n===`f2`||n===`fluorine`?`F`:t}function Re(e,t,n){return Math.max(t,Math.min(n,e))}function Z(e={},{basePath:t=`./index.html`,theme:n=null}={}){let r=Array.isArray(e.materials)&&e.materials.length>0?e.materials:[e.selectedMaterial||`Fe`,`H2O`],i=r[0]||`Fe`,a=e.waterBath?`H2O`:r[1]||r[0]||`H2O`,o=C(i),s=C(a),c=Re(Number(e.floorTempK)||293.15,100,2200),l=Re(Number(e.ceilingTempK)||220,100,1200),u=Re(Number(e.dropTempK)||(c>o.meltTempK?Math.min(2200,o.meltTempK+80):Math.max(240,Math.min(2e3,Number(e.sphereTempK)||293.15))),120,2200),d=Re(Number(e.baseTempK)||(e.waterBath?293.15:Math.min(s.meltTempK*.9,293.15)),120,2e3),f=_();f.presetId=`custom`,f.basePresetId=null,f.boxDimensionsM=[2,2,2],f.wallModel=`infinite-fixed-temperature-reservoir`,f.walls={xMin:293.15,xMax:293.15,yMin:c,yMax:l,zMin:293.15,zMax:293.15},f.environment={mode:`air`,temperatureK:293.15,pressurePa:101325,humidityPercent:50,nucleiPerCm3:5e3,twoLevelAir:!1,airHierarchyLevels:3},f.laws={gravity:Number(e.gravityY??-9.81)!==0,thermal:!0,reactions:Number(e.reactionGain??0)>0||!!e.waterBathChemical,viscosity:!0,surfaceTension:!1,rigidSolids:!0,cohesiveFracture:!0,multilevelSolids:!0},f.bodies=[{id:`base`,domainId:1,material:Le(a),centerM:[0,.32,0],sizeM:[.8,.64,.8],particlesPerEdge:[4,4,4],temperatureK:d,velocityMPerS:[0,0,0]},{id:`drop`,domainId:2,material:Le(i),centerM:[0,1.08,0],sizeM:[.48,.48,.48],particlesPerEdge:[3,3,3],temperatureK:u,velocityMPerS:[0,0,0]}];let p=v(f,{autoPlayWhenReady:!0});return p.set(`studio`,`1`),p.set(`from`,`dynamics`),n&&p.set(`theme`,n),`${t}?${p.toString()}`}function ze(e,t=null){let n=Z(e,{theme:typeof document<`u`&&document.documentElement?.dataset?.ulgThemeMode===`light`?`paper`:null}),r=n.includes(`?`)?n.slice(n.indexOf(`?`)):``;if(typeof BroadcastChannel==`function`)try{let t=new BroadcastChannel(Ie);t.postMessage({type:`handoff-to-studio`,url:n,dynamicsState:e}),t.close()}catch{}return t?.isEmbedded&&typeof t.openSiblingLab==`function`?(t.openSiblingLab(`studio`,r),n):(typeof window<`u`&&window.open(n,`_blank`,`noopener`),n)}function Be(){return{vertices:new Float32Array([-1,-1,1,0,0,1,1,-1,1,0,0,1,1,1,1,0,0,1,-1,1,1,0,0,1,1,-1,-1,0,0,-1,-1,-1,-1,0,0,-1,-1,1,-1,0,0,-1,1,1,-1,0,0,-1,-1,1,1,0,1,0,1,1,1,0,1,0,1,1,-1,0,1,0,-1,1,-1,0,1,0,-1,-1,-1,0,-1,0,1,-1,-1,0,-1,0,1,-1,1,0,-1,0,-1,-1,1,0,-1,0,1,-1,1,1,0,0,1,-1,-1,1,0,0,1,1,-1,1,0,0,1,1,1,1,0,0,-1,-1,-1,-1,0,0,-1,-1,1,-1,0,0,-1,1,1,-1,0,0,-1,1,-1,-1,0,0]),indices:new Uint16Array([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23])}}function Q(e=1,t=20,n=14){let r=[],i=[];for(let i=0;i<=n;i+=1){let a=i/n*Math.PI;for(let n=0;n<=t;n+=1){let i=n/t*Math.PI*2,o=-Math.sin(a)*Math.cos(i),s=Math.cos(a),c=Math.sin(a)*Math.sin(i);r.push(o*e,s*e,c*e,o,s,c)}}let a=t+1;for(let e=0;e<n;e+=1)for(let r=0;r<t;r+=1){let t=e*a+r,o=t+1,s=t+a,c=s+1;e!==0&&i.push(t,c,o),e!==n-1&&i.push(t,s,c)}return{vertices:new Float32Array(r),indices:new Uint16Array(i)}}function $(e=20){let t=[],n=[];t.push(0,1,0,0,1,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/6;t.push(0,-1,0,0,-1,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/6;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,i,-1,a,i,0,a)}for(let t=0;t<e;t+=1){let e=i+t*2,r=e+1,a=e+2,o=e+3;n.push(e,r,o,e,o,a)}return{vertices:new Float32Array(t),indices:new Uint16Array(n)}}function Ve(e){let t=U(e),n=Be(),r=n.vertices.length/6,i=n.indices.length,a=new Float32Array(r*4*6),o=new Uint16Array(i*4),s=0,c=0,l=0;for(let e of t)s+=e[0],c+=e[1],l+=e[2];s/=4,c/=4,l/=4;for(let e=0;e<4;e+=1){let u=t[e][0]-s,d=t[e][1]-c,f=t[e][2]-l;for(let t=0;t<r;t+=1){let i=(e*r+t)*6;a[i+0]=n.vertices[t*6+0]*.495+u,a[i+1]=n.vertices[t*6+1]*.495+d,a[i+2]=n.vertices[t*6+2]*.495+f,a[i+3]=n.vertices[t*6+3],a[i+4]=n.vertices[t*6+4],a[i+5]=n.vertices[t*6+5]}for(let t=0;t<i;t+=1)o[e*i+t]=n.indices[t]+e*r}return{vertices:a,indices:o}}function He(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(1e-4,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function Ue(e,t,n,r,i,a){let o=new Float32Array(16),s=1/(e-t),c=1/(n-r),l=1/(i-a);return o[0]=-2*s,o[5]=-2*c,o[10]=l,o[12]=(e+t)*s,o[13]=(r+n)*c,o[14]=i*l,o[15]=1,o}function We(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function Ge(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function Ke(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?(t[0]=t[5]=t[10]=t[15]=1,t):(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var qe=`
${k}

struct RenderUniforms {
  view_proj: mat4x4<f32>,
  view: mat4x4<f32>,
  proj: mat4x4<f32>,
  inv_proj: mat4x4<f32>,
  inv_view: mat4x4<f32>,
  light_vp: mat4x4<f32>,
  cam_pos_mode: vec4<f32>,    // xyz = camera world pos, w = render_mode (0=PBR,1=Thermal,2=Phase,3=Particles)
  light_dir_amb: vec4<f32>,   // xyz = key light dir (to light), w = light_theme (0=dark, 1=paper)
  sphere_pos_r: vec4<f32>,    // xyz = wrecking sphere pos, w = radius
  sphere_thermo: vec4<f32>,   // x = T_sphere, y = T_floor, z = time_s, w = particle_scale
  box_min: vec4<f32>,         // xyz = container min, w = screen_w
  box_max: vec4<f32>,         // xyz = container max, w = screen_h
  sky_zen_lin: vec4<f32>,
  sky_hor_lin: vec4<f32>,
  ground_lin: vec4<f32>,
  hot_mat_light: vec4<f32>,   // xyz = live GPU glowing-material emission centroid, w = effective radiating temp_k
  em_coil_pos_r: vec4<f32>,   // xyz = induction coil world pos, w = coil radius (<=0 hides coil)
  em_coil_meta: vec4<f32>,    // x = current_a, y = freq_hz, z = unused, w = unused
};

struct MaterialRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,
  phase: vec4<f32>,
  albedo: vec4<f32>,
  optics: vec4<f32>,
  surf: vec4<f32>,
  em_shock: vec4<f32>,
  plast_eos: vec4<f32>,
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

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

fn quat_mul_r(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn quat_rot_r(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Scientific inferno/plasma thermal diagnostic colormap (only for Thermal View mode == 1)
fn thermal_colormap_lin(temp_k: f32) -> vec3<f32> {
  let t = clamp((temp_k - 150.0) / 1550.0, 0.0, 1.0);
  let c0 = vec3<f32>(0.03, 0.14, 0.65); // 150 K cryo blue
  let c1 = vec3<f32>(0.05, 0.58, 0.68); // 300 K ambient teal
  let c2 = vec3<f32>(0.88, 0.42, 0.04); // 800 K warm amber
  let c3 = vec3<f32>(1.00, 0.92, 0.68); // 1700+ K white-hot
  if (t < 0.25) { return mix(c0, c1, t / 0.25); }
  if (t < 0.65) { return mix(c1, c2, (t - 0.25) / 0.40); }
  return mix(c2, c3, (t - 0.65) / 0.35);
}

// 3x3 PCF Directional Shadow Map lookup via universal textureLoad (100% Vulkan + Metal + D3D12 safe!)
fn sample_shadow_pcf(shadow_tex: texture_depth_2d, light_vp: mat4x4<f32>, world_pos: vec3<f32>, n: vec3<f32>, l_dir: vec3<f32>) -> f32 {
  let bias_pos = world_pos + n * 0.045;
  let clip = light_vp * vec4<f32>(bias_pos, 1.0);
  let ndc = clip.xyz / max(1e-5, clip.w);
  let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  if (uv.x <= 0.002 || uv.x >= 0.998 || uv.y <= 0.002 || uv.y >= 0.998 || ndc.z <= 0.0 || ndc.z >= 1.0) {
    return 1.0;
  }
  let dims = vec2<i32>(textureDimensions(shadow_tex));
  let base_px = vec2<i32>(uv * vec2<f32>(dims));
  let slope_bias = max(0.0012, 0.004 * (1.0 - max(0.0, dot(n, l_dir))));
  let ref_z = ndc.z - slope_bias;
  var lit = 0.0;
  for (var dy = -1; dy <= 1; dy = dy + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let c = clamp(base_px + vec2<i32>(dx, dy), vec2<i32>(0), dims - vec2<i32>(1));
      let d = textureLoad(shadow_tex, c, 0);
      lit = lit + select(0.0, 1.0, ref_z <= d);
    }
  }
  return lit / 9.0;
}

// Shared 3-point studio PBR lighting in linear HDR space with dedicated bright softbox IBL
// so metallic surfaces (Au, Cu, Al, Fe, W, molten Sn/Pb) gleam authentically even on a dark lab backdrop!
fn shade_studio_pbr(
  n: vec3<f32>,
  v: vec3<f32>,
  world_pos: vec3<f32>,
  albedo_lin: vec3<f32>,
  f0_rgb: vec3<f32>,
  metallic: f32,
  roughness: f32,
  transmission: f32,
  temp_k: f32,
  shadow: f32,
  u: RenderUniforms
) -> vec3<f32> {
  let l_key = normalize(u.light_dir_amb.xyz);
  let l_fill = normalize(vec3<f32>(-0.72, 0.48, -0.50));
  let l_rim = normalize(vec3<f32>(0.22, 0.55, -0.80));
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);

  let key_rad = vec3<f32>(3.35, 3.22, 3.04) * (0.24 + 0.76 * shadow) * main_l;
  let fill_rad = vec3<f32>(1.05, 1.18, 1.38) * main_l;
  let rim_rad = vec3<f32>(1.35, 1.42, 1.56) * main_l;

  var col = ulg_pbr_direct(n, v, l_key, albedo_lin, f0_rgb, metallic, roughness, key_rad);
  col = col + ulg_pbr_direct(n, v, l_fill, albedo_lin, f0_rgb, metallic, roughness, fill_rad);
  col = col + ulg_pbr_direct(n, v, l_rim, albedo_lin, f0_rgb, metallic, roughness, rim_rad);

  // Overhead studio softbox IBL (dims cleanly to ultra-subtle dark-room silhouette when main light is OFF!)
  let is_light = u.light_dir_amb.w > 0.5;
  let ibl_zen = select(vec3<f32>(0.24, 0.30, 0.42), vec3<f32>(0.76, 0.82, 0.90), is_light);
  let ibl_hor = select(vec3<f32>(0.36, 0.38, 0.44), vec3<f32>(0.94, 0.92, 0.86), is_light);
  let ibl_gnd = select(vec3<f32>(0.09, 0.11, 0.14), vec3<f32>(0.50, 0.48, 0.44), is_light);
  let ibl_boost = mix(0.62, 0.96, metallic) * mix(0.035, 1.0, main_l);
  col = col + ulg_pbr_env_hemi(
    n, v, albedo_lin, f0_rgb, metallic, roughness,
    ibl_zen, ibl_hor, ibl_gnd
  ) * ibl_boost * (0.64 + 0.36 * shadow);

  // Subtle translucent crystal/ice internal scatter glow for wide-bandgap dielectrics (scales with main light!)
  if (transmission > 0.05 && main_l > 0.01) {
    let ndv = max(0.0, dot(n, v));
    let back_scatter = pow(clamp(dot(-l_key, v) * 0.5 + 0.5, 0.0, 1.0), 2.5);
    let rim_glaze = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.0);
    col = col + albedo_lin * transmission * (0.28 * back_scatter + 0.44 * rim_glaze) * main_l;
  }

  // Real floor incandescent bounce when heater plate exceeds Draper point
  if (u.sphere_thermo.y > 760.0) {
    let floor_glow = ulg_planck_emission_lin(u.sphere_thermo.y) * 0.65;
    let h_floor = max(0.0, world_pos.y - u.box_min.y);
    let atten = 0.38 / (1.0 + h_floor * h_floor * 0.25);
    let down_w = max(0.0, -n.y * 0.5 + 0.5);
    col = col + floor_glow * mix(albedo_lin, f0_rgb, metallic) * atten * down_w;
  }

  // True Physical Blackbody Point Light Sources via shared ULG_MATERIAL_PBR_WGSL:
  //   1. Glowing Thermal/Reaction Actuator Sphere
  //   2. Live GPU-reduced Glowing-Material Emission Centroid (molten metals / Thermite iron pools!)
  col = col + ulg_pbr_blackbody_point_light(
    world_pos, n, v, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x,
    albedo_lin, f0_rgb, metallic, roughness, transmission
  );
  if (u.hot_mat_light.w > 760.0) {
    col = col + ulg_pbr_blackbody_point_light(
      world_pos, n, v, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w,
      albedo_lin, f0_rgb, metallic, roughness, transmission
    ) * 0.72;
  }

  // Kirchhoff's Law of Thermal Radiation via shared ulg_thermal_emission_lin (ULG_MATERIAL_PBR_WGSL):
  // Opaque metals & ceramics radiate full Planck incandescence; transparent dielectrics emit near-zero visible glow!
  col = col + ulg_thermal_emission_lin(temp_k, transmission);
  return col;
}
`,Je=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> shape_indices: array<u32>;

@vertex
fn vs_shadow_mesh(
  @location(0) pos: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> @builtin(position) vec4<f32> {
  let bi = shape_indices[inst];
  let b = bodies[bi];
  if (b.thermo_scale.y <= 0.05 || u.cam_pos_mode.w > 2.5) {
    return vec4<f32>(2.0, 2.0, 2.0, 1.0);
  }
  let q_vis = quat_mul_r(b.quat, b.mesh_q_off);
  let erode = pow(clamp(b.thermo_scale.y, 0.25, 1.0), 0.3333);
  let wp = b.pos_m.xyz + quat_rot_r(q_vis, pos * (b.thermo_scale.z * erode));
  return u.light_vp * vec4<f32>(wp, 1.0);
}

@vertex
fn vs_shadow_sphere(@location(0) pos: vec3<f32>) -> @builtin(position) vec4<f32> {
  if (u.sphere_pos_r.w <= 0.0) { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
  let wp = u.sphere_pos_r.xyz + pos * u.sphere_pos_r.w;
  return u.light_vp * vec4<f32>(wp, 1.0);
}
`,Ye=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;

@vertex
fn vs_shadow_part(
  @location(0) pos: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> @builtin(position) vec4<f32> {
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let show_all = u.cam_pos_mode.w > 2.5;
  if (!show_all && reg == 0u) {
    return vec4<f32>(2.0, 2.0, 2.0, 1.0);
  }
  if (reg == 3u) { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
  let r = wp.pos_r.w * u.sphere_thermo.w;
  return u.light_vp * vec4<f32>(wp.pos_r.xyz + pos * r, 1.0);
}
`,Xe=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var shadow_tex: texture_depth_2d;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_bg(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + 0.5;
  return out;
}

@fragment
fn fs_bg(in: VsOut) -> @location(0) vec4<f32> {
  let ndc = vec4<f32>(in.uv.x * 2.0 - 1.0, in.uv.y * 2.0 - 1.0, 1.0, 1.0);
  let vp = u.inv_proj * ndc;
  let dir_v = normalize(vp.xyz / max(1e-5, vp.w));
  let dir_w = normalize((u.inv_view * vec4<f32>(dir_v, 0.0)).xyz);
  let up = clamp(dir_w.y, -1.0, 1.0);
  let col = select(
    mix(u.sky_hor_lin.xyz, u.ground_lin.xyz * 0.75, clamp(-up * 1.8, 0.0, 1.0)),
    mix(u.sky_hor_lin.xyz, u.sky_zen_lin.xyz, pow(clamp(up, 0.0, 1.0), 0.65)),
    up >= 0.0
  );
  return vec4<f32>(col, 1.0);
}

struct FloorOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) normal: vec3<f32>,
};

@vertex
fn vs_floor(@builtin(vertex_index) vid: u32) -> FloorOut {
  let y = u.box_min.y;
  let ext = max(22.0, max(abs(u.box_max.x - u.box_min.x), abs(u.box_max.z - u.box_min.z)) * 2.4);
  let cx = 0.5 * (u.box_min.x + u.box_max.x);
  let cz = 0.5 * (u.box_min.z + u.box_max.z);
  var pts = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let p = pts[vid];
  let wp = vec3<f32>(cx + p.x * ext, y, cz + p.y * ext);
  var out: FloorOut;
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.normal = vec3<f32>(0.0, 1.0, 0.0);
  return out;
}

@fragment
fn fs_floor(in: FloorOut) -> @location(0) vec4<f32> {
  let wp = in.world_pos;
  let n = vec3<f32>(0.0, 1.0, 0.0);
  let v = normalize(u.cam_pos_mode.xyz - wp);

  let in_box = wp.x >= u.box_min.x && wp.x <= u.box_max.x && wp.z >= u.box_min.z && wp.z <= u.box_max.z;
  let gx = abs(fract(wp.x + 0.5) - 0.5);
  let gz = abs(fract(wp.z + 0.5) - 0.5);
  let line_w = clamp(length(u.cam_pos_mode.xyz - wp) * 0.0024, 0.014, 0.055);
  let grid = max(1.0 - smoothstep(0.0, line_w, gx), 1.0 - smoothstep(0.0, line_w, gz));

  // Crisp perimeter border for the physics containment footprint
  let dx_edge = min(abs(wp.x - u.box_min.x), abs(wp.x - u.box_max.x));
  let dz_edge = min(abs(wp.z - u.box_min.z), abs(wp.z - u.box_max.z));
  let on_border = (
    (dx_edge < 0.08 && wp.z >= u.box_min.z - 0.08 && wp.z <= u.box_max.z + 0.08) ||
    (dz_edge < 0.08 && wp.x >= u.box_min.x - 0.08 && wp.x <= u.box_max.x + 0.08)
  );

  let is_light = u.light_dir_amb.w > 0.5;
  var base_alb = select(vec3<f32>(0.042, 0.052, 0.070), vec3<f32>(0.48, 0.46, 0.42), is_light);
  if (in_box) {
    base_alb = select(vec3<f32>(0.068, 0.082, 0.108), vec3<f32>(0.58, 0.56, 0.51), is_light);
  }
  let line_col = select(vec3<f32>(0.14, 0.22, 0.30), vec3<f32>(0.24, 0.26, 0.30), is_light);
  base_alb = mix(base_alb, line_col, grid * select(0.55, 0.35, is_light));
  if (on_border) {
    base_alb = select(vec3<f32>(0.18, 0.72, 0.58), vec3<f32>(0.06, 0.32, 0.52), is_light);
  }

  // Cryo frost sheen on laboratory plate when floor < 255 K
  let T_floor = u.sphere_thermo.y;
  let cryo_w = select(0.0, clamp((255.0 - T_floor) / 95.0, 0.0, 1.0), in_box);
  base_alb = mix(base_alb, vec3<f32>(0.46, 0.74, 0.94), cryo_w * 0.55);

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, wp, n, normalize(u.light_dir_amb.xyz));
  let rough = select(0.54, 0.22, cryo_w > 0.25);
  var col = shade_studio_pbr(
    n, v, wp, base_alb, vec3<f32>(0.04), 0.06, rough, 0.0,
    293.0, shadow, u
  );
  // Textured forge heating-coil hearth glow on hot floor plate (preserves crisp shadows & liquid contrast!)
  if (in_box && T_floor > 780.0) {
    let coil = 0.52 + 0.48 * (1.0 - grid) * (0.65 + 0.35 * sin(wp.x * 3.14159) * sin(wp.z * 3.14159));
    let radial = 1.0 - smoothstep(1.5, max(3.5, 0.58 * (u.box_max.x - u.box_min.x)), length(wp.xz - 0.5 * (u.box_min.xz + u.box_max.xz)));
    let hearth = (0.34 + 0.36 * radial) * coil * (0.45 + 0.55 * shadow);
    col = col + ulg_planck_emission_lin(T_floor) * hearth * 0.48;
  }

  // Smooth distance fade into studio horizon (scales dynamically with 10x arena footprint!)
  let dist = length(wp.xz - 0.5 * (u.box_min.xz + u.box_max.xz));
  let box_r = max(11.0, length(0.5 * (u.box_max.xz - u.box_min.xz)) * 1.45);
  let fade = 1.0 - smoothstep(box_r, box_r * 2.25, dist);
  col = mix(u.ground_lin.xyz * 0.75, col, fade);
  return vec4<f32>(col, 1.0);
}
`,Ze=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read> shape_indices: array<u32>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct MeshOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) temp_k: f32,
  @location(4) intact_frac: f32,
};

@vertex
fn vs_rigid_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> MeshOut {
  var out: MeshOut;
  let bi = shape_indices[inst];
  let b = bodies[bi];
  if (b.thermo_scale.y <= 0.05 || u.cam_pos_mode.w > 2.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    out.intact_frac = 0.0;
    return out;
  }
  let q_vis = quat_mul_r(b.quat, b.mesh_q_off);
  let erode = pow(clamp(b.thermo_scale.y, 0.25, 1.0), 0.3333);
  let wp = b.pos_m.xyz + quat_rot_r(q_vis, local_pos * (b.thermo_scale.z * erode));
  let wn = normalize(quat_rot_r(q_vis, local_n));
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = u32(round(b.info.x));
  out.temp_k = b.thermo_scale.x;
  out.intact_frac = b.thermo_scale.y;
  return out;
}

@fragment
fn fs_rigid_mesh(in: MeshOut) -> @location(0) vec4<f32> {
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    // Phase / Regime view: cool steel-blue = coherent rigid solid
    alb = vec3<f32>(0.12, 0.38, 0.72);
    f0 = vec3<f32>(0.05); met = 0.15; rough = 0.32; trans = 0.0;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n, v, in.world_pos, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  return vec4<f32>(col, 1.0);
}

@vertex
fn vs_wrecking_sphere(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>
) -> MeshOut {
  var out: MeshOut;
  if (u.sphere_pos_r.w <= 0.0) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    out.intact_frac = 1.0;
    return out;
  }
  let wp = u.sphere_pos_r.xyz + local_pos * u.sphere_pos_r.w;
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = normalize(local_n);
  out.mat_id = 0u;
  out.temp_k = u.sphere_thermo.x;
  out.intact_frac = 1.0;
  return out;
}

@fragment
fn fs_wrecking_sphere(in: MeshOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let T_sp = in.temp_k;
  let cryo = clamp((255.0 - T_sp) / 140.0, 0.0, 1.0);
  let hot = clamp((T_sp - 450.0) / 900.0, 0.0, 1.0);

  // Machined forged tungsten/steel thermal actuator sphere (frosts icy blue when cryogenic, glows Planck incandescent when hot!)
  var alb = mix(vec3<f32>(0.24, 0.27, 0.32), vec3<f32>(0.32, 0.68, 0.96), cryo);
  alb = mix(alb, vec3<f32>(0.18, 0.14, 0.12), hot);
  let f0 = mix(vec3<f32>(0.62, 0.64, 0.68), vec3<f32>(0.14, 0.32, 0.48), cryo);
  let met = mix(0.88, 0.22, cryo);
  let rough = mix(0.24, 0.16, cryo);

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(n, v, in.world_pos, alb, f0, met, rough, 0.0, T_sp, shadow, u);
  return vec4<f32>(col, 1.0);
}
`,Qe=`
${qe}

struct JointRow {
  ids_type: vec4<f32>,
  anchor_a: vec4<f32>,
  anchor_b: vec4<f32>,
  axis_a: vec4<f32>,
  axis_b: vec4<f32>,
  motor_state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> joints: array<JointRow>;
@group(0) @binding(3) var shadow_tex: texture_depth_2d;

struct JointOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) kind: u32,
  @location(3) drive_level: f32,
};

@vertex
fn vs_joint_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> JointOut {
  var out: JointOut;
  let j = joints[inst];
  if (j.motor_state.w >= 0.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.kind = 0u;
    out.drive_level = 0.0;
    return out;
  }

  let ia = i32(round(j.ids_type.x));
  let ib = i32(round(j.ids_type.y));
  let jtype = u32(round(j.ids_type.z));
  let ba = bodies[u32(max(0, ia))];
  let pa = ba.pos_m.xyz + quat_rot_r(ba.quat, j.anchor_a.xyz);
  var pb = j.anchor_b.xyz;
  if (ib >= 0) {
    let bb = bodies[u32(ib)];
    pb = bb.pos_m.xyz + quat_rot_r(bb.quat, j.anchor_b.xyz);
  }

  let diff = pb - pa;
  let dist = length(diff);
  let mid = 0.5 * (pa + pb);

  // For hinge/ball/weld where anchors coincide (dist < 0.08), draw a machined shaft pin along axis_a!
  // For spring/piston/offset links, draw a telescoping cylinder rod connecting pa -> pb!
  var dir = vec3<f32>(0.0, 1.0, 0.0);
  var half_len = 0.34;
  var rad = 0.10;
  if (dist > 0.08 && (jtype == 2u || jtype == 3u)) {
    dir = diff / dist;
    half_len = 0.5 * dist;
    rad = select(0.085, 0.065, jtype == 3u);
  } else {
    dir = normalize(quat_rot_r(ba.quat, j.axis_a.xyz));
    half_len = select(0.32, 0.44, jtype == 1u);
    rad = select(0.11, 0.13, jtype == 1u);
  }

  let ref_v = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(dir.x) > 0.85);
  let t1 = normalize(cross(dir, ref_v));
  let t2 = normalize(cross(dir, t1));

  // Cylinder mesh local Y is along shaft axis in [-1, 1], XZ is unit circle
  let wp = mid + t1 * (local_pos.x * rad) + dir * (local_pos.y * half_len) + t2 * (local_pos.z * rad);
  let wn = normalize(t1 * local_n.x + dir * local_n.y + t2 * local_n.z);

  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.kind = jtype;
  out.drive_level = clamp(abs(j.motor_state.x) * 0.25 + select(0.0, 0.35, j.motor_state.y > 0.0), 0.0, 1.0);
  return out;
}

@fragment
fn fs_joint_mesh(in: JointOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  // Machined brass/copper for motorized hinges, brushed titanium for sliders, spring steel for springs
  var alb = vec3<f32>(0.55, 0.58, 0.64);
  var f0 = vec3<f32>(0.68, 0.70, 0.74);
  if (in.kind == 1u) {
    alb = vec3<f32>(0.85, 0.62, 0.24);
    f0 = vec3<f32>(0.92, 0.72, 0.32);
  } else if (in.kind == 2u) {
    alb = vec3<f32>(0.36, 0.66, 0.78);
    f0 = vec3<f32>(0.56, 0.74, 0.82);
  } else if (in.kind == 3u) {
    alb = vec3<f32>(0.78, 0.38, 0.22);
    f0 = vec3<f32>(0.84, 0.48, 0.32);
  }
  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(n, v, in.world_pos, alb, f0, 0.90, 0.24, 0.0, 293.0, shadow, u);
  return vec4<f32>(col, 1.0);
}

@vertex
fn vs_em_coil(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> JointOut {
  var out: JointOut;
  let r_coil = u.em_coil_pos_r.w;
  if (r_coil <= 0.05 || u.em_coil_meta.x <= 0.001) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.kind = 9u;
    out.drive_level = 0.0;
    return out;
  }
  // 4 stacked water-cooled copper induction turns around em_coil_pos_r.xyz!
  let turn_y = (f32(inst) - 1.5) * (r_coil * 0.28);
  let wp = u.em_coil_pos_r.xyz + vec3<f32>(local_pos.x * r_coil, local_pos.y * r_coil + turn_y, local_pos.z * r_coil);
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = normalize(local_n);
  out.kind = 9u;
  out.drive_level = clamp(u.em_coil_meta.x / 1800.0, 0.0, 1.0);
  return out;
}

@fragment
fn fs_em_coil(in: JointOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  // Real copper F0 (Cu Gate 1 optics) + steady current-proportional Joule indicator (zero sin(t) visual pulse!)
  let alb = vec3<f32>(0.92, 0.44, 0.24);
  let f0 = vec3<f32>(0.96, 0.64, 0.54);
  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let coil_temp_k = 293.0 + in.drive_level * 85.0;
  var col = shade_studio_pbr(n, v, in.world_pos, alb, f0, 0.96, 0.20, 0.0, coil_temp_k, shadow, u);
  return vec4<f32>(col, 1.0);
}
`,$e=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct ShardOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) temp_k: f32,
};

fn shard_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn axis_angle_quat(axis: vec3<f32>, angle: f32) -> vec4<f32> {
  let half_a = angle * 0.5;
  return vec4<f32>(axis * sin(half_a), cos(half_a));
}

@vertex
fn vs_shard_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> ShardOut {
  var out: ShardOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let mode = u32(round(u.cam_pos_mode.w));
  if (reg != 2u || mode > 2u) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    return out;
  }

  let h0 = shard_hash(inst * 3u + 11u);
  let h1 = shard_hash(inst * 3u + 53u);
  let h2 = shard_hash(inst * 3u + 97u);

  // Per-shard deterministic crystal/chunk aspect ratio & kinematic rolling tumble (zero rest jitter!)
  let aspect = vec3<f32>(0.80 + 0.42 * h0, 0.72 + 0.44 * h1, 0.80 + 0.42 * h2);
  let base_axis = normalize(vec3<f32>(h0 - 0.5, h1 - 0.5, h2 - 0.5) + vec3<f32>(0.01, 0.02, 0.03));
  let q_base = axis_angle_quat(base_axis, h2 * 6.2831853);
  // Rolling angle advances purely from physical spatial displacement (p / r), stopping cleanly at rest!
  let roll_ang = (wp.pos_r.x + wp.pos_r.z * 0.7 - wp.pos_r.y * 0.5) / max(0.08, wp.pos_r.w);
  let roll_axis = normalize(vec3<f32>(h1 - 0.5, 0.35, 0.5 - h0));
  let q_vis = quat_mul_r(axis_angle_quat(roll_axis, roll_ang * 0.55), q_base);

  let r = wp.pos_r.w * u.sphere_thermo.w * 0.96;
  let p_local = local_pos * aspect * r;
  let n_local = normalize(local_n / aspect);
  let p_world = wp.pos_r.xyz + quat_rot_r(q_vis, p_local);
  let n_world = normalize(quat_rot_r(q_vis, n_local));

  out.pos = u.view_proj * vec4<f32>(p_world, 1.0);
  out.world_pos = p_world;
  out.world_n = n_world;
  out.mat_id = u32(round(local_parts[inst].pmeta.z));
  out.temp_k = wp.thermo.x;
  return out;
}

@fragment
fn fs_shard_mesh(in: ShardOut) -> @location(0) vec4<f32> {
  // Identical Gate 1-2 PBR optics & lighting path as intact parent rigid bodies (fs_rigid_mesh)!
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    alb = vec3<f32>(0.92, 0.44, 0.08);
    f0 = vec3<f32>(0.05); met = 0.1; rough = 0.35; trans = 0.0;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n, v, in.world_pos, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  return vec4<f32>(col, 1.0);
}
`,et=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct PartOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) view_center: vec3<f32>,
  @location(2) radius: f32,
  @location(3) @interpolate(flat) mat_id: u32,
  @location(4) @interpolate(flat) regime: u32,
  @location(5) temp_k: f32,
};

@vertex
fn vs_part_impostor(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> PartOut {
  var out: PartOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let mode = u32(round(u.cam_pos_mode.w));
  // Raw Particle View (mode == 3) renders all non-vapor particles as PBR spheres;
  // fractured shards (reg == 2) in modes 0/1/2 render as real faceted 3D PBR meshes via shardMeshPipe!
  let visible = (mode == 3u && reg != 3u);
  if (!visible) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.view_center = vec3<f32>(0.0);
    out.radius = 0.0;
    out.mat_id = 0u;
    out.regime = 0u;
    out.temp_k = 293.15;
    return out;
  }

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let r = wp.pos_r.w * u.sphere_thermo.w * select(0.92, 1.0, mode == 3u);
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  let corner_v = vc + vec3<f32>(c * r, 0.0);
  out.pos = u.proj * vec4<f32>(corner_v, 1.0);
  out.uv = c;
  out.view_center = vc;
  out.radius = r;
  out.mat_id = u32(round(local_parts[inst].pmeta.z));
  out.regime = reg;
  out.temp_k = wp.thermo.x;
  return out;
}

struct FragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fs_part_impostor(in: PartOut) -> FragOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = vec3<f32>(in.uv.x, in.uv.y, nz);
  let p_view = in.view_center + n_view * in.radius;
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  if (frag_z <= 0.0 || frag_z >= 1.0) { discard; }

  let p_world = (u.inv_view * vec4<f32>(p_view, 1.0)).xyz;
  let n_world = normalize((u.inv_view * vec4<f32>(n_view, 0.0)).xyz);
  let v_world = normalize(u.cam_pos_mode.xyz - p_world);
  let mat = materials[in.mat_id];
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    // Phase / Regime view: amber-orange = brittle fractured granular shard!
    alb = vec3<f32>(0.92, 0.44, 0.08);
    f0 = vec3<f32>(0.05); met = 0.1; rough = 0.35; trans = 0.0;
  } else if (mode == 3u && in.regime == 1u) {
    rough = 0.08;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, p_world, n_world, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n_world, v_world, p_world, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  var out: FragOut;
  out.color = vec4<f32>(col, 1.0);
  out.depth = frag_z;
  return out;
}
`,tt=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> materials: array<MaterialRow>;

struct VaporOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) wisp_uv: vec2<f32>,
  @location(2) temp_k: f32,
  @location(3) world_pos: vec3<f32>,
  @location(4) seed: f32,
  @location(5) rad_ratio: f32,
};

fn vapor_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@vertex
fn vs_vapor(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> VaporOut {
  var out: VaporOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  if (reg != 3u) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.wisp_uv = vec2<f32>(0.0);
    out.temp_k = 293.15;
    out.world_pos = vec3<f32>(0.0);
    out.seed = 0.0;
    out.rad_ratio = 1.0;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let h0 = vapor_hash(inst * 2u + 1u);
  let h1 = vapor_hash(inst * 2u + 7919u);

  // First-principles Ideal-Gas Liquid->Vapor 3D Volumetric Expansion:
  //   V_vap / V_liq = rho_liq / rho_gas(T, 1 atm) (~160x..1600x volume => r_vap / r_liq = (V_vap / V_liq)^(1/3) ~ 5.4x..8.5x!)
  //   Smoothly contracts as the vapor cools toward condensation (melt: 2.0 -> 1.65) on the cold ceiling!
  let mat_id = u32(round(local_parts[inst].pmeta.z));
  let rho_liq = max(50.0, materials[mat_id].mech.y);
  let rho_gas = max(0.12, 220.0 / max(180.0, wp.thermo.x));
  let vol_ratio = clamp(rho_liq / rho_gas, 125.0, 1800.0);
  let full_rad_ratio = clamp(pow(vol_ratio, 0.333333) * 0.68, 4.6, 8.2);
  let cond_frac = smoothstep(1.62, 1.96, wp.thermo.y);
  let rad_ratio = mix(2.2, full_rad_ratio, cond_frac) * (0.84 + 0.32 * h0);
  let r_phys = min(wp.pos_r.w, 0.21);
  let r = min(1.75, r_phys * rad_ratio) * u.sphere_thermo.w;

  // Subtle physical plume elongation along the parcel's live view-space velocity vector
  let v_view = (u.view * vec4<f32>(wp.vel_b.xyz, 0.0)).xy;
  let v_len = length(v_view);
  var offset_v = c * r;
  if (v_len > 0.25) {
    let v_dir = v_view / v_len;
    let stretch = clamp(v_len * 0.045, 0.0, 0.28);
    offset_v = offset_v + v_dir * (dot(offset_v, v_dir) * stretch);
  }
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  out.pos = u.proj * vec4<f32>(vc + vec3<f32>(offset_v, 0.0), 1.0);
  out.uv = c;
  let ang = h1 * 6.2831853;
  let ca = cos(ang);
  let sa = sin(ang);
  out.wisp_uv = vec2<f32>(c.x * ca - c.y * sa, c.x * sa + c.y * ca);
  out.temp_k = wp.thermo.x;
  out.world_pos = wp.pos_r.xyz;
  out.seed = h0;
  out.rad_ratio = rad_ratio;
  return out;
}

@fragment
fn fs_vapor(in: VaporOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 >= 1.0) { discard; }
  // Wide soft Gaussian cloud + C1-zero outer boundary + 2-octave rotated curl breakup -> continuous billowing steam!
  let one_m = max(0.0, 1.0 - r2);
  let gauss = exp(-2.5 * r2) * (one_m * one_m);
  let p = in.wisp_uv * 2.35;
  let w1 = 0.5 + 0.5 * sin(p.x * 1.65 + cos(p.y * 1.85 + in.seed * 6.28318));
  let w2 = 0.5 + 0.5 * cos(p.y * 2.20 - sin(p.x * 2.05 - in.seed * 4.71239));
  let wisp = mix(0.45, 1.18, 0.62 * w1 + 0.38 * w2);
  let soft = clamp(gauss * wisp, 0.0, 1.0);
  let is_light = u.light_dir_amb.w > 0.5;
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);
  // Transparent steam / H2 mist lit physically by Studio Main Light + Glowing Blackbody Point Lights!
  let base_plume = select(vec3<f32>(0.76, 0.88, 0.98), vec3<f32>(0.50, 0.65, 0.82), is_light);
  var lit_plume = base_plume * mix(0.035, 1.0, main_l);
  lit_plume = lit_plume + ulg_volumetric_blackbody_scatter(
    in.world_pos, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x, base_plume
  );
  if (u.hot_mat_light.w > 760.0) {
    lit_plume = lit_plume + ulg_volumetric_blackbody_scatter(
      in.world_pos, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w, base_plume
    ) * 0.72;
  }
  let hot_flash = clamp((in.temp_k - 1850.0) / 1400.0, 0.0, 1.0);
  let spark = ulg_planck_emission_lin(in.temp_k) * hot_flash * 0.22;
  // Optical mass conservation: larger expanded steam clouds spread the same H2O mass thinner (~1 / rad_ratio)!
  let mass_atten = clamp(3.6 / max(2.2, in.rad_ratio), 0.32, 1.25);
  let alpha = clamp(soft * select(0.052, 0.045, is_light) * mass_atten, 0.0, 0.085);
  return vec4<f32>((lit_plume + spark) * alpha, alpha);
}
`,nt=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var solid_depth_tex: texture_depth_2d;
@group(0) @binding(5) var front_fluid_depth_tex: texture_2d<f32>;
@group(0) @binding(6) var<storage, read> sph_state: array<vec4<f32>>;

struct FluidVsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) view_center: vec3<f32>,
  @location(2) radius: f32,
  @location(3) @interpolate(flat) mat_id: u32,
  @location(4) temp_k: f32,
};

@vertex
fn vs_fluid_splat(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> FluidVsOut {
  var out: FluidVsOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  // Render smooth fluid surface for localized SPH liquid particles (reg == 1) whenever not in raw Particle View!
  if (reg != 1u || u.cam_pos_mode.w > 2.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.view_center = vec3<f32>(0.0);
    out.radius = 0.0;
    out.mat_id = 0u;
    out.temp_k = 293.15;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let mat_id = u32(round(local_parts[inst].pmeta.z));
  let rho_rest = max(100.0, materials[mat_id].mech.y);
  let rho_live = sph_state[inst].x;
  // Density-adaptive fluid splat radius:
  //   - Dense connected liquid pool (rho ~ rho_rest): 1.54x overlap for a glass-smooth continuous surface
  //   - Isolated airborne condensing raindrop / splash droplet (low rho): crisp 0.48x physical droplet radius!
  let rho_ratio = select(0.0, rho_live / rho_rest, rho_live > 1.0);
  let r_scale = mix(0.48, 1.54, smoothstep(0.18, 0.72, rho_ratio));
  let r = wp.pos_r.w * r_scale * u.sphere_thermo.w;
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  out.pos = u.proj * vec4<f32>(vc + vec3<f32>(c * r, 0.0), 1.0);
  out.uv = c;
  out.view_center = vc;
  out.radius = r;
  out.mat_id = mat_id;
  out.temp_k = wp.thermo.x;
  return out;
}

struct DepthSplatOut {
  @location(0) linear_depth: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fs_fluid_depth(in: FluidVsOut) -> DepthSplatOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let p_view = in.view_center + vec3<f32>(in.uv * in.radius, nz * in.radius);
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  if (frag_z <= 0.0 || frag_z >= 1.0) { discard; }

  // Reject fluid occluded behind opaque solid bodies!
  let px = vec2<i32>(in.pos.xy);
  let solid_z = textureLoad(solid_depth_tex, px, 0);
  if (frag_z >= solid_z) { discard; }

  var out: DepthSplatOut;
  out.linear_depth = vec4<f32>(-p_view.z, frag_z, 0.0, 1.0);
  out.depth = frag_z;
  return out;
}

struct ThickSplatOut {
  @location(0) thick_meta: vec4<f32>, // (thickness, tempK * w, metallic * w, w)
  @location(1) opt_alb: vec4<f32>,    // (albedo.rgb * w, ior * w)
  @location(2) opt_f0: vec4<f32>,     // (f0.rgb * w, trans * w)
};

@fragment
fn fs_fluid_thick(in: FluidVsOut) -> ThickSplatOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let p_view = in.view_center + vec3<f32>(in.uv * in.radius, nz * in.radius);
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  let px = vec2<i32>(in.pos.xy);
  let solid_z = textureLoad(solid_depth_tex, px, 0);
  if (frag_z >= solid_z) { discard; }

  let mat = materials[in.mat_id];
  let thick = 2.0 * nz * in.radius;
  // Isolate front-surface fluid optical properties (albedo, metallic, temp, IOR, transmission)
  // so foreground clear condensing water raindrops never inherit glowing molten droplets behind them!
  let front_lin_z = textureLoad(front_fluid_depth_tex, px, 0).r;
  let dz_front = max(0.0, (-p_view.z) - front_lin_z);
  let front_w = exp(-dz_front / max(0.22, in.radius * 1.35));
  let w = (nz * nz + 0.05) * max(0.002, front_w);
  var out: ThickSplatOut;
  out.thick_meta = vec4<f32>(thick, in.temp_k * w, mat.albedo.w * w, w);
  out.opt_alb = vec4<f32>(mat.albedo.xyz * w, mat.surf.x * w);
  out.opt_f0 = vec4<f32>(mat.optics.xyz * w, mat.surf.y * w);
  return out;
}
`,rt=`
struct BlurParams {
  blur_dir: vec2<f32>,
  radius_px: f32,
  depth_thresh: f32,
};

@group(0) @binding(0) var<uniform> bp: BlurParams;
@group(0) @binding(1) var depth_in: texture_2d<f32>;

@vertex
fn vs_full(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4<f32> {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  return vec4<f32>(p[vid], 0.0, 1.0);
}

@fragment
fn fs_bilateral(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let dims = vec2<i32>(textureDimensions(depth_in));
  let px = vec2<i32>(pos.xy);
  let center = textureLoad(depth_in, clamp(px, vec2<i32>(0), dims - vec2<i32>(1)), 0);
  let d0 = center.r;
  if (d0 <= 0.001 || d0 > 5000.0) {
    return center;
  }

  let r_px = clamp(i32(bp.radius_px), 1, 14);
  let inv_2s2 = 1.0 / max(1.0, 2.0 * (f32(r_px) * 0.52) * (f32(r_px) * 0.52));
  let inv_2r2 = 1.0 / max(1e-4, 2.0 * bp.depth_thresh * bp.depth_thresh);
  let step_dir = vec2<i32>(i32(round(bp.blur_dir.x)), i32(round(bp.blur_dir.y)));

  var sum = d0;
  var wsum = 1.0;
  for (var k = -r_px; k <= r_px; k = k + 1) {
    if (k == 0) { continue; }
    let sc = clamp(px + step_dir * k, vec2<i32>(0), dims - vec2<i32>(1));
    let sample_d = textureLoad(depth_in, sc, 0).r;
    if (sample_d <= 0.001 || sample_d > 5000.0) { continue; }
    let dd = sample_d - d0;
    let w = exp(-f32(k * k) * inv_2s2 - (dd * dd) * inv_2r2);
    sum = sum + sample_d * w;
    wsum = wsum + w;
  }
  return vec4<f32>(sum / wsum, center.g, center.b, 1.0);
}
`,it=`
${qe}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var scene_color_tex: texture_2d<f32>;
@group(0) @binding(2) var solid_depth_tex: texture_depth_2d;
@group(0) @binding(3) var fluid_depth_tex: texture_2d<f32>;
@group(0) @binding(4) var fluid_thick_tex: texture_2d<f32>;
@group(0) @binding(5) var fluid_alb_tex: texture_2d<f32>;
@group(0) @binding(6) var fluid_f0_tex: texture_2d<f32>;
@group(0) @binding(7) var shadow_tex: texture_depth_2d;

struct CompOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_comp(@builtin(vertex_index) vid: u32) -> CompOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: CompOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}

fn view_pos_from_linear_z(uv: vec2<f32>, lin_z: f32, inv_proj: mat4x4<f32>) -> vec3<f32> {
  let ndc = vec4<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.5, 1.0);
  let ray = inv_proj * ndc;
  let ray_dir = ray.xyz / max(1e-5, abs(ray.z)); // z == -1
  return ray_dir * lin_z;
}

@fragment
fn fs_comp(in: CompOut) -> @location(0) vec4<f32> {
  let dims = vec2<i32>(textureDimensions(scene_color_tex));
  let px = clamp(vec2<i32>(in.pos.xy), vec2<i32>(0), dims - vec2<i32>(1));
  let base_hdr = textureLoad(scene_color_tex, px, 0).rgb;

  let fd = textureLoad(fluid_depth_tex, px, 0);
  let lin_z = fd.r;
  let fluid_clip_z = fd.g;
  let thick_meta = textureLoad(fluid_thick_tex, px, 0);
  let w_sum = thick_meta.a;

  if (lin_z <= 0.001 || lin_z > 5000.0 || w_sum <= 0.001) {
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(base_hdr)), 1.0);
  }

  // Reconstruct smooth 3D view-space & world-space fluid normal from bilateral-smoothed depth
  let p_c = view_pos_from_linear_z(in.uv, lin_z, u.inv_proj);
  let inv_dims = 1.0 / vec2<f32>(dims);

  let d_r = textureLoad(fluid_depth_tex, clamp(px + vec2<i32>(1, 0), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_l = textureLoad(fluid_depth_tex, clamp(px - vec2<i32>(1, 0), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_u = textureLoad(fluid_depth_tex, clamp(px - vec2<i32>(0, 1), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_d = textureLoad(fluid_depth_tex, clamp(px + vec2<i32>(0, 1), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;

  var dx = vec3<f32>(1.0, 0.0, 0.0);
  let use_r = d_r > 0.001 && abs(d_r - lin_z) < 0.75;
  let use_l = d_l > 0.001 && abs(d_l - lin_z) < 0.75;
  if (use_r && use_l) {
    dx = view_pos_from_linear_z(in.uv + vec2<f32>(inv_dims.x, 0.0), d_r, u.inv_proj)
       - view_pos_from_linear_z(in.uv - vec2<f32>(inv_dims.x, 0.0), d_l, u.inv_proj);
  } else if (use_r) {
    dx = view_pos_from_linear_z(in.uv + vec2<f32>(inv_dims.x, 0.0), d_r, u.inv_proj) - p_c;
  } else if (use_l) {
    dx = p_c - view_pos_from_linear_z(in.uv - vec2<f32>(inv_dims.x, 0.0), d_l, u.inv_proj);
  }

  var dy = vec3<f32>(0.0, 1.0, 0.0);
  let use_u = d_u > 0.001 && abs(d_u - lin_z) < 0.75;
  let use_d = d_d > 0.001 && abs(d_d - lin_z) < 0.75;
  if (use_u && use_d) {
    dy = view_pos_from_linear_z(in.uv - vec2<f32>(0.0, inv_dims.y), d_u, u.inv_proj)
       - view_pos_from_linear_z(in.uv + vec2<f32>(0.0, inv_dims.y), d_d, u.inv_proj);
  } else if (use_u) {
    dy = view_pos_from_linear_z(in.uv - vec2<f32>(0.0, inv_dims.y), d_u, u.inv_proj) - p_c;
  } else if (use_d) {
    dy = p_c - view_pos_from_linear_z(in.uv + vec2<f32>(0.0, inv_dims.y), d_d, u.inv_proj);
  }

  var n_view = cross(dx, dy);
  let n_len = length(n_view);
  n_view = select(vec3<f32>(0.0, 0.0, 1.0), n_view / max(1e-6, n_len), n_len > 1e-6);
  if (n_view.z < 0.0) { n_view = -n_view; }

  let p_world = (u.inv_view * vec4<f32>(p_c, 1.0)).xyz;
  let n_world = normalize((u.inv_view * vec4<f32>(n_view, 0.0)).xyz);
  let v_world = normalize(u.cam_pos_mode.xyz - p_world);

  let thickness = clamp(thick_meta.r, 0.05, 6.0);
  let temp_k = thick_meta.g / w_sum;
  let metallic = clamp(thick_meta.b / w_sum, 0.0, 1.0);
  let alb_ior = textureLoad(fluid_alb_tex, px, 0) / w_sum;
  let f0_tr = textureLoad(fluid_f0_tex, px, 0) / w_sum;
  let alb_lin = alb_ior.rgb;
  let ior = clamp(alb_ior.a, 1.05, 3.0);
  let f0_rgb = f0_tr.rgb;
  let trans = clamp(f0_tr.a, 0.0, 0.95);
  let mode = u32(round(u.cam_pos_mode.w));

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, p_world, n_world, normalize(u.light_dir_amb.xyz));

  if (mode == 1u) {
    let t_alb = thermal_colormap_lin(temp_k);
    let col = shade_studio_pbr(n_world, v_world, p_world, t_alb, vec3<f32>(0.04), 0.0, 0.14, 0.0, 293.0, shadow, u);
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  }
  if (mode == 2u) {
    // Phase / Regime view: luminous cyan-aqua = Localized SPH Liquid!
    let col = shade_studio_pbr(n_world, v_world, p_world, vec3<f32>(0.04, 0.82, 0.92), vec3<f32>(0.05), 0.05, 0.08, 0.25, 293.0, shadow, u);
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  }

  // Real Physical Liquid Shading:
  // 1. Dielectric Snell Refraction + FOREGROUND DEPTH REJECTION (Gate 4 anti-bleed!)
  let refract_strength = (1.0 - 1.0 / ior) * clamp(thickness * 0.35, 0.16, 0.95) * 0.068;
  let refr_uv = clamp(in.uv + vec2<f32>(n_view.x, -n_view.y) * refract_strength, vec2<f32>(0.001), vec2<f32>(0.999));
  let refr_px = clamp(vec2<i32>(refr_uv * vec2<f32>(dims)), vec2<i32>(0), dims - vec2<i32>(1));
  let refr_solid_z = textureLoad(solid_depth_tex, refr_px, 0);
  // Reject refracted sample if it hits a foreground solid object closer than the liquid surface!
  let valid_refr = refr_solid_z >= fluid_clip_z - 0.0005;
  let refr_bg = select(base_hdr, textureLoad(scene_color_tex, refr_px, 0).rgb, valid_refr);

  // 2. Beer-Lambert spectral transmission through liquid thickness (crystal-clear blue H2O / molten glass)
  let absorb_coeff = (vec3<f32>(1.0) - clamp(alb_lin, vec3<f32>(0.08), vec3<f32>(0.96))) * 1.15;
  let transmittance = exp(-absorb_coeff * clamp(thickness * 0.55, 0.08, 3.2));
  let refracted_col = refr_bg * transmittance;

  // 3. Pure specular GGX + Fresnel studio reflection (albedo=0 => ZERO milky diffuse clay on clear water!)
  // Clear transparent dielectrics (H2O, condensing rain) have near-zero continuum blackbody glow -> pass 293 K
  // to pure_spec_refl while opaque molten metals keep full live Planck incandescence via opaque_liquid!
  let liquid_rough = mix(0.032, 0.095, metallic);
  let pure_spec_refl = shade_studio_pbr(
    n_world, v_world, p_world, vec3<f32>(0.0), f0_rgb, metallic, liquid_rough, 0.0, 293.0, 1.0, u
  );
  // Pass real trans into opaque_liquid so Kirchhoff's Law suppresses orange blackbody bleed on transparent dielectrics!
  let opaque_liquid = shade_studio_pbr(
    n_world, v_world, p_world, alb_lin, f0_rgb, metallic, liquid_rough, trans, temp_k, shadow, u
  );
  let ndv = max(1e-4, dot(n_world, v_world));
  let F = ulg_fresnel_schlick(ndv, f0_rgb);

  // Exact Fresnel energy split:
  //   - Dielectric transparent liquids (H2O, condensing rain, aqueous solutions): 100% clear blue refracted fluid + crisp Fresnel!
  //   - Molten metals (Sn, Pb, Na, Al, Fe, Au): 100% complex-Fresnel liquid metal mirror + full Planck blackbody glow!
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);
  let dielec_weight = smoothstep(0.15, 0.68, trans * (1.0 - metallic));
  let rim_blue = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.2);
  var water_scatter = alb_lin * (0.08 + (1.0 - transmittance.r) * 0.22 + rim_blue * 0.14) * (0.55 + 0.45 * shadow) * mix(0.06, 1.0, main_l);
  water_scatter = water_scatter + ulg_volumetric_blackbody_scatter(
    p_world, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x, alb_lin
  ) * 0.16;
  if (u.hot_mat_light.w > 760.0) {
    water_scatter = water_scatter + ulg_volumetric_blackbody_scatter(
      p_world, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w, alb_lin
    ) * 0.12;
  }
  let clear_fluid_hdr = refracted_col * (vec3<f32>(1.0) - F) + pure_spec_refl + water_scatter;
  let final_hdr = mix(opaque_liquid, clear_fluid_hdr, dielec_weight);

  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(final_hdr)), 1.0);
}
`;function at(e,t,n){let r=1024,i=t.getContext(`webgpu`);n=te(i,e,{preferCopySrc:!1}).format||n;let a=e.createBuffer({label:`ulg-dyn-render-uniforms`,size:576,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=e.createBuffer({label:`ulg-dyn-blur-h`,size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s=e.createBuffer({label:`ulg-dyn-blur-v`,size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(o,0,new Float32Array([1,0,8,.45])),e.queue.writeBuffer(s,0,new Float32Array([0,1,8,.45]));let c=new Map,l=new Map,u=(t,n,r)=>{let i=t.get(n);if(i)try{i.vb.destroy(),i.ib.destroy()}catch{}let a=r.indexFormat||(r.indices instanceof Uint32Array?`uint32`:`uint16`),o=r.indices,s=o;a===`uint16`&&o.length%2!=0&&(s=new Uint16Array(o.length+1),s.set(o),s[o.length]=o[o.length-1]||0);let c=e.createBuffer({label:`ulg-dyn-vb-${n}`,size:Math.max(24,r.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),l=e.createBuffer({label:`ulg-dyn-ib-${n}`,size:Math.max(4,Math.ceil(s.byteLength/4)*4),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(c,0,r.vertices),e.queue.writeBuffer(l,0,s),t.set(n,{vb:c,ib:l,indexCount:r.indexCount||o.length,indexFormat:a})},d=(e,t)=>u(c,e,t),f=e=>l.get(e)||c.get(e);d(H.Box,Be()),d(H.Cylinder,$(20)),d(H.Sphere,Q(1,20,14));for(let e of ae)d(H[`Tetris_${e}`],Ve(e));let p=ke({majorRadius:1,minorRadius:.085,radialSegs:28,tubularSegs:12}),m=e.createBuffer({label:`ulg-dyn-coil-vb`,size:p.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),h=e.createBuffer({label:`ulg-dyn-coil-ib`,size:Math.ceil(p.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(m,0,p.vertices),e.queue.writeBuffer(h,0,p.indices);let g=Q(1,32,24),_=e.createBuffer({label:`ulg-dyn-hisp-vb`,size:g.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),v=e.createBuffer({label:`ulg-dyn-hisp-ib`,size:Math.ceil(g.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(_,0,g.vertices),e.queue.writeBuffer(v,0,g.indices);let y=j(),b=e.createBuffer({label:`ulg-dyn-shard-vb`,size:y.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),x=e.createBuffer({label:`ulg-dyn-shard-ib`,size:Math.ceil(y.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(b,0,y.vertices),e.queue.writeBuffer(x,0,y.indices);let S=e.createTexture({label:`ulg-dyn-shadow-tex`,size:[r,r],format:`depth32float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),C=S.createView(),w=0,T=0,E=null,D=null,O=null,k=null,A=null,ee=null,ne=null,M=null,N=null,P=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}],re=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`}]}],F=e.createShaderModule({label:`ulg-dyn-shadow-mesh`,code:Je}),I=e.createShaderModule({label:`ulg-dyn-shadow-part`,code:Ye}),L=e.createShaderModule({label:`ulg-dyn-studio-env`,code:Xe}),R=e.createShaderModule({label:`ulg-dyn-solid-pbr`,code:Ze}),z=e.createShaderModule({label:`ulg-dyn-joint-coil`,code:Qe}),B=e.createShaderModule({label:`ulg-dyn-shard-mesh`,code:$e}),ie=e.createShaderModule({label:`ulg-dyn-part-imp`,code:et}),V=e.createShaderModule({label:`ulg-dyn-vapor`,code:tt}),U=e.createShaderModule({label:`ulg-dyn-fluid-splat`,code:nt}),W=e.createShaderModule({label:`ulg-dyn-fluid-blur`,code:rt}),oe=e.createShaderModule({label:`ulg-dyn-fluid-comp`,code:it}),se=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-mesh`,layout:`auto`,vertex:{module:F,entryPoint:`vs_shadow_mesh`,buffers:re},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),G=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-sp`,layout:`auto`,vertex:{module:F,entryPoint:`vs_shadow_sphere`,buffers:re},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),ce=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-part`,layout:`auto`,vertex:{module:I,entryPoint:`vs_shadow_part`,buffers:re},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),K=e.createRenderPipeline({label:`ulg-dyn-pipe-bg`,layout:`auto`,vertex:{module:L,entryPoint:`vs_bg`},fragment:{module:L,entryPoint:`fs_bg`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),le=e.createRenderPipeline({label:`ulg-dyn-pipe-floor`,layout:`auto`,vertex:{module:L,entryPoint:`vs_floor`},fragment:{module:L,entryPoint:`fs_floor`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ue=e.createRenderPipeline({label:`ulg-dyn-pipe-rigid`,layout:`auto`,vertex:{module:R,entryPoint:`vs_rigid_mesh`,buffers:P},fragment:{module:R,entryPoint:`fs_rigid_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),de=e.createRenderPipeline({label:`ulg-dyn-pipe-wreck`,layout:`auto`,vertex:{module:R,entryPoint:`vs_wrecking_sphere`,buffers:P},fragment:{module:R,entryPoint:`fs_wrecking_sphere`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),fe=e.createRenderPipeline({label:`ulg-dyn-pipe-joint`,layout:`auto`,vertex:{module:z,entryPoint:`vs_joint_mesh`,buffers:P},fragment:{module:z,entryPoint:`fs_joint_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),pe=e.createRenderPipeline({label:`ulg-dyn-pipe-em-coil`,layout:`auto`,vertex:{module:z,entryPoint:`vs_em_coil`,buffers:P},fragment:{module:z,entryPoint:`fs_em_coil`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),me=e.createRenderPipeline({label:`ulg-dyn-pipe-shard-mesh`,layout:`auto`,vertex:{module:B,entryPoint:`vs_shard_mesh`,buffers:P},fragment:{module:B,entryPoint:`fs_shard_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),he=e.createRenderPipeline({label:`ulg-dyn-pipe-part-imp`,layout:`auto`,vertex:{module:ie,entryPoint:`vs_part_impostor`},fragment:{module:ie,entryPoint:`fs_part_impostor`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ge=e.createRenderPipeline({label:`ulg-dyn-pipe-vapor`,layout:`auto`,vertex:{module:V,entryPoint:`vs_vapor`},fragment:{module:V,entryPoint:`fs_vapor`,targets:[{format:`rgba16float`,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),_e=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-depth`,layout:`auto`,vertex:{module:U,entryPoint:`vs_fluid_splat`},fragment:{module:U,entryPoint:`fs_fluid_depth`,targets:[{format:`rg32float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ve={color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}},ye=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-thick`,layout:`auto`,vertex:{module:U,entryPoint:`vs_fluid_splat`},fragment:{module:U,entryPoint:`fs_fluid_thick`,targets:[{format:`rgba16float`,blend:ve},{format:`rgba16float`,blend:ve},{format:`rgba16float`,blend:ve}]},primitive:{topology:`triangle-list`}}),be=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-blur`,layout:`auto`,vertex:{module:W,entryPoint:`vs_full`},fragment:{module:W,entryPoint:`fs_bilateral`,targets:[{format:`rg32float`}]},primitive:{topology:`triangle-list`}}),xe=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-comp`,layout:`auto`,vertex:{module:oe,entryPoint:`vs_comp`},fragment:{module:oe,entryPoint:`fs_comp`,targets:[{format:n}]},primitive:{topology:`triangle-list`}}),Se=e.createBindGroup({layout:K.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}),Ce=e.createBindGroup({layout:le.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:C}]}),we=e.createBindGroup({layout:G.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}),Te=e.createBindGroup({layout:de.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:4,resource:C}]}),Ee=e.createBindGroup({layout:pe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:3,resource:C}]}),q=null,J=[],De=null,Oe=null,Ae=null,je=null,Me=null,Ne=null,Pe=null,Y=null,X=null,Fe=null,Ie=null;function Le(t,n){if(t===w&&n===T&&E)return;w=Math.max(1,Math.trunc(t)),T=Math.max(1,Math.trunc(n));for(let e of[E,D,O,k,A,ee,ne,M,N])try{e?.destroy()}catch{}let r=t=>e.createTexture({label:t,size:[w,T],format:`rgba16float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),i=t=>e.createTexture({label:t,size:[w,T],format:`rg32float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),c=t=>e.createTexture({label:t,size:[w,T],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});E=r(`ulg-dyn-scene-col`),D=c(`ulg-dyn-scene-depth`),O=i(`ulg-dyn-fl-depth`),k=c(`ulg-dyn-fl-hwdepth`),A=i(`ulg-dyn-fl-blur-tmp`),ee=i(`ulg-dyn-fl-depth-smooth`),ne=r(`ulg-dyn-fl-thick`),M=r(`ulg-dyn-fl-alb`),N=r(`ulg-dyn-fl-f0`),Y=e.createBindGroup({layout:be.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:O.createView()}]}),X=e.createBindGroup({layout:be.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:ee.createView()}]}),Fe=e.createBindGroup({layout:be.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:A.createView()}]}),Ie=e.createBindGroup({layout:xe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:E.createView()},{binding:2,resource:D.createView()},{binding:3,resource:ee.createView()},{binding:4,resource:ne.createView()},{binding:5,resource:M.createView()},{binding:6,resource:N.createView()},{binding:7,resource:C}]}),q&&Re()}function Re(){if(!q||!D)return;let t=q.getResidentMaterialLutBuffer(),n=q.getResidentLocalParticlesBuffer(),r=q.getResidentWorldParticlesBuffer(),i=q.getResidentSphStateBuffer();Ne=e.createBindGroup({layout:_e.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:D.createView()},{binding:6,resource:{buffer:i}}]}),Pe=e.createBindGroup({layout:ye.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:D.createView()},{binding:5,resource:O.createView()},{binding:6,resource:{buffer:i}}]})}function Z(n,r=[]){for(let e of J)try{e.idxBuf.destroy()}catch{}for(let e of l.values())try{e.vb.destroy(),e.ib.destroy()}catch{}if(l.clear(),J=[],De=null,q=n,!n)return;let i=n.getResidentBodiesBuffer(),o=n.getResidentMaterialLutBuffer(),s=n.getResidentLocalParticlesBuffer(),c=n.getResidentWorldParticlesBuffer(),d=n.getResidentJointsBuffer?.()||null;d&&(n.jointCount||0)>0&&(De=e.createBindGroup({layout:fe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:d}},{binding:3,resource:C}]}));let f=new Map;for(let e=0;e<r.length;e+=1){let t=r[e],n=Number.isFinite(Number(t.shapeId))?Number(t.shapeId):H[t.shape]??0;t.customMesh&&!l.has(n)&&u(l,n,t.customMesh),f.has(n)||f.set(n,[]),f.get(n).push(e)}for(let[t,n]of f.entries()){let r=new Uint32Array(n),s=e.createBuffer({label:`ulg-dyn-shape-idx-${t}`,size:Math.max(4,r.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(s,0,r);let c=e.createBindGroup({layout:se.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:s}}]}),l=e.createBindGroup({layout:ue.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:s}},{binding:4,resource:C}]});J.push({shapeId:t,idxBuf:s,count:n.length,bgShadow:c,bgRigid:l})}Oe=e.createBindGroup({layout:ce.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:c}}]}),Ae=e.createBindGroup({layout:me.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:c}},{binding:4,resource:C}]}),je=e.createBindGroup({layout:he.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:c}},{binding:4,resource:C}]}),Me=e.createBindGroup({layout:ge.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:c}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:o}}]}),Le(t.width,t.height),Re()}function ze({cameraPos:n=[12,9,14],cameraTarget:r=[0,2.5,0],renderMode:o=0,isLightTheme:s=!1,mainLight:l=!0,particleScale:u=1,timeSec:d=0}={}){if(!q)return;Le(t.width,t.height);let S=Math.max(.2,t.width/Math.max(1,t.height)),te=We(n,r,[0,1,0]),j=He(44*Math.PI/180,S,.15,480),P=Ge(j,te),re=Ke(j),F=Ke(te),I=q.getStateParams(),L=.5*(I.boxMin[0]+I.boxMax[0]),R=.5*(I.boxMin[1]+I.boxMax[1]),z=.5*(I.boxMin[2]+I.boxMax[2]),B=[.46,.8,.38],ie=Math.hypot(...B),V=B.map(e=>e/ie),ae=Math.max(11,Math.max(I.boxMax[0]-I.boxMin[0],I.boxMax[2]-I.boxMin[2])*.95),U=Math.max(26,ae*2.35),W=We([L+V[0]*U,R+V[1]*U,z+V[2]*U],[L,Math.max(1.5,I.boxMin[1]+2),z],[0,1,0]),oe=Ge(Ue(-ae,ae,-ae,ae,2,Math.max(62,U*2.5)),W),ve=l?s?[.68,.74,.8]:[.028,.052,.095]:[.004,.006,.012],ke=l?s?[.88,.86,.8]:[.082,.125,.19]:[.008,.012,.02],Re=l?s?[.58,.55,.5]:[.032,.042,.056]:[.003,.004,.007],Z=new Float32Array(144);Z.set(P,0),Z.set(te,16),Z.set(j,32),Z.set(re,48),Z.set(F,64),Z.set(oe,80),Z.set([n[0],n[1],n[2],o],96),Z.set([V[0],V[1],V[2],+!!s],100),Z.set([I.spherePos[0],I.spherePos[1],I.spherePos[2],I.sphereRadius],104),Z.set([I.sphereTempK,I.floorTempK,d,u],108),Z.set([I.boxMin[0],I.boxMin[1],I.boxMin[2],w],112),Z.set([I.boxMax[0],I.boxMax[1],I.boxMax[2],T],116),Z.set([ve[0],ve[1],ve[2],+!!l],120),Z.set([ke[0],ke[1],ke[2],1],124),Z.set([Re[0],Re[1],Re[2],1],128);let ze=Array.isArray(I.hotLightPos)?I.hotLightPos:[0,0,0],Be=Number(I.hotLightTempK)||0;Z.set([ze[0],ze[1],ze[2],Be],132);let Q=Array.isArray(I.emCoilPos)?I.emCoilPos:[0,1.8,0];Z.set([Q[0],Q[1],Q[2],Number(I.emCoilRadius)||0],136),Z.set([Number(I.emCoilCurrentA)||0,Number(I.emFreqHz)||25e3,0,0],140),e.queue.writeBuffer(a,0,Z);let $=e.createCommandEncoder({label:`ulg-dyn-render`});{let e=$.beginRenderPass({label:`ulg-dyn-shadow-pass`,colorAttachments:[],depthStencilAttachment:{view:C,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(o!==3){e.setPipeline(se);for(let t of J){let n=f(t.shapeId);!n||t.count<=0||(e.setBindGroup(0,t.bgShadow),e.setVertexBuffer(0,n.vb),e.setIndexBuffer(n.ib,n.indexFormat||`uint16`),e.drawIndexed(n.indexCount,t.count))}}if(I.sphereRadius>0&&(e.setPipeline(G),e.setBindGroup(0,we),e.setVertexBuffer(0,_),e.setIndexBuffer(v,`uint16`),e.drawIndexed(g.indices.length,1)),q.particleCount>0&&Oe){let t=c.get(H.Sphere);e.setPipeline(ce),e.setBindGroup(0,Oe),e.setVertexBuffer(0,t.vb),e.setIndexBuffer(t.ib,`uint16`),e.drawIndexed(t.indexCount,q.particleCount)}e.end()}{let e=$.beginRenderPass({label:`ulg-dyn-scene-pass`,colorAttachments:[{view:E.createView(),clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:D.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(e.setPipeline(K),e.setBindGroup(0,Se),e.draw(3),e.setPipeline(le),e.setBindGroup(0,Ce),e.draw(6),o!==3){e.setPipeline(ue);for(let t of J){let n=f(t.shapeId);!n||t.count<=0||(e.setBindGroup(0,t.bgRigid),e.setVertexBuffer(0,n.vb),e.setIndexBuffer(n.ib,n.indexFormat||`uint16`),e.drawIndexed(n.indexCount,t.count))}}if(o!==3&&De&&(q.jointCount||0)>0){let t=c.get(H.Cylinder);e.setPipeline(fe),e.setBindGroup(0,De),e.setVertexBuffer(0,t.vb),e.setIndexBuffer(t.ib,t.indexFormat||`uint16`),e.drawIndexed(t.indexCount,q.jointCount)}I.emCoilRadius>.05&&I.emCoilCurrentA>.001&&(e.setPipeline(pe),e.setBindGroup(0,Ee),e.setVertexBuffer(0,m),e.setIndexBuffer(h,p.indexFormat||`uint16`),e.drawIndexed(p.indexCount,4)),I.sphereRadius>0&&(e.setPipeline(de),e.setBindGroup(0,Te),e.setVertexBuffer(0,_),e.setIndexBuffer(v,`uint16`),e.drawIndexed(g.indices.length,1)),o!==3&&q.particleCount>0&&Ae&&(e.setPipeline(me),e.setBindGroup(0,Ae),e.setVertexBuffer(0,b),e.setIndexBuffer(x,`uint16`),e.drawIndexed(y.indices.length,q.particleCount)),o===3&&q.particleCount>0&&je&&(e.setPipeline(he),e.setBindGroup(0,je),e.draw(6,q.particleCount)),q.particleCount>0&&Me&&(e.setPipeline(ge),e.setBindGroup(0,Me),e.draw(6,q.particleCount)),e.end()}let Ve=o!==3&&q.particleCount>0&&Ne&&Pe;{let e=$.beginRenderPass({label:`ulg-dyn-fluid-depth`,colorAttachments:[{view:O.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:k.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});Ve&&(e.setPipeline(_e),e.setBindGroup(0,Ne),e.draw(6,q.particleCount)),e.end();let t=$.beginRenderPass({label:`ulg-dyn-fluid-thick`,colorAttachments:[{view:ne.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`},{view:M.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`},{view:N.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});Ve&&(t.setPipeline(ye),t.setBindGroup(0,Pe),t.draw(6,q.particleCount)),t.end();for(let e=0;e<2;e+=1){let t=$.beginRenderPass({label:`ulg-dyn-blur-h-${e}`,colorAttachments:[{view:A.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});t.setPipeline(be),t.setBindGroup(0,e===0?Y:X),t.draw(3),t.end();let n=$.beginRenderPass({label:`ulg-dyn-blur-v-${e}`,colorAttachments:[{view:ee.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});n.setPipeline(be),n.setBindGroup(0,Fe),n.draw(3),n.end()}}{let e=$.beginRenderPass({label:`ulg-dyn-composite`,colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:`clear`,storeOp:`store`}]});e.setPipeline(xe),e.setBindGroup(0,Ie),e.draw(3),e.end()}e.queue.submit([$.finish()])}function qe(){for(let e of J)try{e.idxBuf.destroy()}catch{}J=[];for(let e of l.values())try{e.vb.destroy(),e.ib.destroy()}catch{}l.clear();for(let e of c.values())try{e.vb.destroy(),e.ib.destroy()}catch{}for(let e of[a,o,s,_,v,b,x,m,h])try{e.destroy()}catch{}for(let e of[S,E,D,O,k,A,ee,ne,M,N])try{e?.destroy()}catch{}}return Object.freeze({bindSession:Z,render:ze,dispose:qe})}var ot=20284884,st=new Set([`Mix`,`Box`,`Cylinder`,`Sphere`,`Tetris`,`Gear`,`Torus`,`Crucible`,`Arch`,`GripperJaw`,`CustomObj`]),ct=new Set([`preset-mix`,`selected-only`]),lt=Object.freeze([`preset`,`count`,`res`,`shape`,`matMode`,`mat`,`mats`,`source`,`view`,`light`,`bath`,`bathDepth`,`bathThermo`,`bathChem`,`floorT`,`ceilT`,`sphereT`,`sphereR`,`osc`,`grav`,`therm`,`frac`,`rxn`,`paused`,`seed`]),ut=Object.freeze({"₀":`0`,"₁":`1`,"₂":`2`,"₃":`3`,"₄":`4`,"₅":`5`,"₆":`6`,"₇":`7`,"₈":`8`,"₉":`9`});function dt(e){return String(e||``).replace(/[₀-₉]/g,e=>ut[e]||e).trim()}function ft(e,t,n,r){if(e==null||e===``)return r;let i=Number(e);return Number.isFinite(i)?Math.max(t,Math.min(n,i)):r}function pt(e,t,n,r){let i=ft(e,t,n,r);return Math.trunc(Math.round(i))}function mt(e,t){if(e==null||e===``)return t;let n=String(e).trim().toLowerCase();return n===`1`||n===`true`||n===`yes`||n===`on`?!0:n===`0`||n===`false`||n===`no`||n===`off`?!1:t}function ht(e,t,n=.001){return Math.abs(Number(e)-Number(t))<=n}function gt(e,t=2){let n=Number(e);return Number.isFinite(n)?Number(n.toFixed(t)).toString():`0`}function _t(e,{maxBodyCount:t=3200,isMobile:n=!1}={}){return{presetId:e.id,objectCount:Math.min(t,e.objectCount),resolution:n?1:e.resolution,spawnShape:e.shape,selectedMaterial:e.materials?.[0]||`H2O`,customMaterials:[],sourceLabel:``,spawnMaterialMode:`preset-mix`,renderMode:0,mainLight:!0,waterBath:!!e.initialFluidPool,waterBathLayers:n?Math.min(8,e.poolLayers||8):e.poolLayers||8,waterBathThermal:!!e.waterBathThermal,waterBathChemical:!!e.waterBathChemical,floorTempK:e.floorTempK,ceilingTempK:Number.isFinite(Number(e.ceilingTempK))?Number(e.ceilingTempK):180,sphereTempK:e.sphereTempK,sphereRadius:e.sphereRadius,oscillate:!!e.oscillate,gravityY:e.gravityY,thermalGain:e.thermalGain,fractureGain:e.fractureGain,reactionGain:Number(e.reactionGain)||0,paused:!1,seed:ot}}function vt(e,t,{maxBodyCount:n=3200,resolveMaterialKey:r=null}={}){let i=e instanceof URLSearchParams?e:new URLSearchParams(typeof e==`string`?e:``),a={...t};if(i.has(`count`)&&(a.objectCount=pt(i.get(`count`),8,n,a.objectCount)),i.has(`res`)&&(a.resolution=pt(i.get(`res`),1,3,a.resolution)),i.has(`shape`)){let e=String(i.get(`shape`)||``).trim();st.has(e)&&(a.spawnShape=e)}if(i.has(`matMode`)){let e=String(i.get(`matMode`)||``).trim();ct.has(e)&&(a.spawnMaterialMode=e)}if(i.has(`mats`)){let e=String(i.get(`mats`)||``).split(`,`).map(e=>dt(e)).filter(e=>e&&/^[A-Za-z0-9()[\]+-]+$/.test(e)).slice(0,8),t=[];for(let n of e){let e=typeof r==`function`?r(n):n;e&&!t.includes(e)&&t.push(e)}t.length>0&&(a.customMaterials=t,i.has(`mat`)||(a.selectedMaterial=t[0]))}if(i.has(`source`)&&(a.sourceLabel=String(i.get(`source`)||``).trim().slice(0,64)),i.has(`mat`)||i.has(`formula`)){let e=dt(i.get(`mat`)||i.get(`formula`));e&&(a.selectedMaterial=typeof r==`function`?r(e)||a.selectedMaterial:e,!a.customMaterials?.length&&i.has(`formula`)&&(a.customMaterials=[a.selectedMaterial],i.has(`matMode`)||(a.spawnMaterialMode=`selected-only`)))}if(i.has(`view`)&&(a.renderMode=pt(i.get(`view`),0,3,a.renderMode)),i.has(`light`)&&(a.mainLight=mt(i.get(`light`),a.mainLight)),i.has(`bath`)&&(a.waterBath=mt(i.get(`bath`),a.waterBath)),i.has(`bathDepth`)&&(a.waterBathLayers=pt(i.get(`bathDepth`),3,24,a.waterBathLayers)),i.has(`bathThermo`)&&(a.waterBathThermal=mt(i.get(`bathThermo`),a.waterBathThermal)),i.has(`bathChem`)&&(a.waterBathChemical=mt(i.get(`bathChem`),a.waterBathChemical)),!i.has(`bath`)&&(a.waterBathThermal||a.waterBathChemical)&&(a.waterBath=!0),i.has(`floorT`)&&(a.floorTempK=ft(i.get(`floorT`),100,2200,a.floorTempK)),i.has(`ceilT`)&&(a.ceilingTempK=ft(i.get(`ceilT`),80,1200,a.ceilingTempK)),i.has(`sphereT`)&&(a.sphereTempK=ft(i.get(`sphereT`),80,2400,a.sphereTempK)),i.has(`sphereR`)&&(a.sphereRadius=ft(i.get(`sphereR`),0,4.5,a.sphereRadius)),i.has(`osc`)&&(a.oscillate=mt(i.get(`osc`),a.oscillate)),i.has(`grav`)&&(a.gravityY=ft(i.get(`grav`),-24,6,a.gravityY)),i.has(`therm`)&&(a.thermalGain=ft(i.get(`therm`),1,120,a.thermalGain)),i.has(`frac`)&&(a.fractureGain=ft(i.get(`frac`),0,4,a.fractureGain)),i.has(`rxn`)&&(a.reactionGain=ft(i.get(`rxn`),0,3,a.reactionGain)),i.has(`paused`)&&(a.paused=mt(i.get(`paused`),a.paused)),i.has(`seed`)){let e=Number(i.get(`seed`));Number.isFinite(e)&&e>=0&&(a.seed=Math.trunc(e)>>>0)}return a}function yt(e,t,n=``){let r=new URLSearchParams(typeof n==`string`?n:``);for(let e of lt)r.delete(e);r.set(`preset`,String(e.presetId||t.presetId||`toychest-mix`)),Math.trunc(e.objectCount)!==Math.trunc(t.objectCount)&&r.set(`count`,String(Math.trunc(e.objectCount))),Math.trunc(e.resolution)!==Math.trunc(t.resolution)&&r.set(`res`,String(Math.trunc(e.resolution))),e.spawnShape!==t.spawnShape&&r.set(`shape`,String(e.spawnShape)),e.spawnMaterialMode!==t.spawnMaterialMode&&r.set(`matMode`,String(e.spawnMaterialMode)),Array.isArray(e.customMaterials)&&e.customMaterials.length>0&&r.set(`mats`,e.customMaterials.join(`,`)),e.sourceLabel&&r.set(`source`,String(e.sourceLabel).slice(0,64)),String(e.selectedMaterial||``).toLowerCase()!==String(t.selectedMaterial||``).toLowerCase()&&r.set(`mat`,String(e.selectedMaterial)),Math.trunc(e.renderMode)!==Math.trunc(t.renderMode)&&r.set(`view`,String(Math.trunc(e.renderMode))),!!e.mainLight!=!!t.mainLight&&r.set(`light`,e.mainLight?`1`:`0`),!!e.waterBath!=!!t.waterBath&&r.set(`bath`,e.waterBath?`1`:`0`),e.waterBath&&Math.trunc(e.waterBathLayers)!==Math.trunc(t.waterBathLayers)&&r.set(`bathDepth`,String(Math.trunc(e.waterBathLayers))),!!e.waterBathThermal!=!!t.waterBathThermal&&r.set(`bathThermo`,e.waterBathThermal?`1`:`0`),!!e.waterBathChemical!=!!t.waterBathChemical&&r.set(`bathChem`,e.waterBathChemical?`1`:`0`),ht(e.floorTempK,t.floorTempK,.5)||r.set(`floorT`,gt(e.floorTempK,0)),ht(e.ceilingTempK,t.ceilingTempK,.5)||r.set(`ceilT`,gt(e.ceilingTempK,0)),ht(e.sphereTempK,t.sphereTempK,.5)||r.set(`sphereT`,gt(e.sphereTempK,0)),ht(e.sphereRadius,t.sphereRadius,.02)||r.set(`sphereR`,gt(e.sphereRadius,2)),!!e.oscillate!=!!t.oscillate&&r.set(`osc`,e.oscillate?`1`:`0`),ht(e.gravityY,t.gravityY,.05)||r.set(`grav`,gt(e.gravityY,2)),ht(e.thermalGain,t.thermalGain,.2)||r.set(`therm`,gt(e.thermalGain,1)),ht(e.fractureGain,t.fractureGain,.02)||r.set(`frac`,gt(e.fractureGain,2)),ht(e.reactionGain,t.reactionGain,.02)||r.set(`rxn`,gt(e.reactionGain,2)),e.paused&&r.set(`paused`,`1`),e.seed>>>0!=t.seed>>>0&&r.set(`seed`,String(e.seed>>>0));let i=r.toString();return i?`?${i}`:``}var bt=Object.freeze([{id:`toychest-mix`,name:`Toychest Mix (Multi-Material)`,tag:`WATER + RXN`,summary:`512 Gate 1-2 buoyant floaters (Li, K, Ice, Na) & dense metals (Ca, Fe, Au, Cu, Al, SiO₂, Sn, NaCl) immersed in a 24-layer thermodynamic & reactive H₂O bath stirred by a 960 K glowing sphere — steam expands into billowing clouds, condenses on the cold 180 K ceiling & rains back down!`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Fe`,`Au`,`Cu`,`Al`,`SiO2`,`Sn`,`NaCl`],shape:`Mix`,objectCount:512,resolution:2,initTempK:262,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:960,sphereRadius:2.1,oscillate:!0,ampX:3.4,ampY:1.4,ampZ:3.4,gravityY:-9.81,boxHalfX:6.2,boxHeight:15,boxHalfZ:6.2,thermalGain:60,fractureGain:.5,reactionGain:1,initialFluidPool:!0,poolLayers:24,poolMaterial:`H2O`,poolTempK:295,waterBathThermal:!0,waterBathChemical:!0},{id:`alkali-water-rxn`,name:`Alkali + Water Reaction (Na/Cs + H₂O)`,tag:`RXN + SPH`,summary:`Gate 2 chemistry live on GPU: Sodium (Na) & Cesium (Cs) ignite on contact with the H₂O SPH pool (2 M + 2 H₂O → 2 MOH + H₂), releasing exothermic heat, rising H₂ gas plumes & molten hydroxide while Fe & Au stay inert!`,materials:[`Na`,`Cs`,`Fe`,`Au`],shape:`Box`,objectCount:44,resolution:2,initTempK:295,floorTempK:295,ambientTempK:295,sphereTempK:295,sphereRadius:1.5,oscillate:!0,ampX:3,ampY:.6,ampZ:2.2,gravityY:-9.81,boxHalfX:5.4,boxHeight:14,boxHalfZ:5.4,thermalGain:16,fractureGain:.35,reactionGain:1.5,initialFluidPool:!0,waterBathThermal:!0,waterBathChemical:!0,poolMaterial:`H2O`,poolTempK:296},{id:`thermite-ignition`,name:`Thermite Ignition (Al + Fe₂O₃)`,tag:`THERMITE`,summary:`Aluminum (Al) & Hematite (Fe₂O₃) sit safely inert below 860 K until the 1,950 K actuator sphere sweeps through — triggering 2 Al + Fe₂O₃ → Al₂O₃ + 2 Fe and pouring blazing molten Iron SPH!`,materials:[`Al`,`Fe2O3`,`Al`,`Fe2O3`,`W`],shape:`Box`,objectCount:84,resolution:2,initTempK:420,floorTempK:480,ambientTempK:360,sphereTempK:1950,sphereRadius:2.2,oscillate:!0,ampX:2.8,ampY:.7,ampZ:2.8,gravityY:-9.81,boxHalfX:5,boxHeight:14,boxHalfZ:5,thermalGain:48,fractureGain:.25,reactionGain:2.2,initialFluidPool:!1},{id:`mega-toychest-1k`,name:`Mega Swarm (1,200 Bodies)`,tag:`10× SCALE`,summary:`High-density 10× GPU scaling showcase: 1,200 multi-material Gate 1–2 rigid shapes (incl. buoyant Li, K, Ice, Na & reactive Ca — crank slider up to 3,200!) densely packed inside the fixed laboratory container with exact Blelloch-scan CSR & instanced PBR.`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Fe`,`Au`,`Cu`,`Al`,`SiO2`,`Sn`,`NaCl`],shape:`Mix`,objectCount:1200,resolution:1,initTempK:262,floorTempK:293,ambientTempK:293,sphereTempK:340,sphereRadius:2.1,oscillate:!0,ampX:3.4,ampY:1.4,ampZ:3.4,gravityY:-9.81,boxHalfX:6.2,boxHeight:15,boxHalfZ:6.2,thermalGain:10,fractureGain:.2,reactionGain:0,initialFluidPool:!1,waterBathThermal:!1,waterBathChemical:!1},{id:`thermal-forge`,name:`Thermal Forge Melt → Localized SPH`,tag:`MELT → SPH`,summary:`A 1,450 K forge floor & 1,650 K glowing tungsten sphere melt H₂O Ice (273 K), Na (371 K), Sn (505 K) & Pb (601 K) into live localized SPH pools while Fe, Au & SiO₂ stay solid!`,materials:[`H2O`,`Na`,`Sn`,`Pb`,`Al`,`Au`,`Fe`,`SiO2`],shape:`Mix`,objectCount:84,resolution:2,initTempK:262,floorTempK:1450,ambientTempK:420,sphereTempK:1650,sphereRadius:2,oscillate:!0,ampX:3.2,ampY:1,ampZ:3.2,gravityY:-9.81,boxHalfX:5.8,boxHeight:14,boxHalfZ:5.8,thermalGain:38,fractureGain:.7,initialFluidPool:!1},{id:`brittle-impact`,name:`Brittle vs Ductile Impact Lab`,tag:`PUGH K/G`,summary:`High-energy drop & fast Tungsten sphere: low-Pugh-ratio brittle SiO₂ Glass, Halite NaCl & H₂O Ice shatter into granular shards while ductile Gold, Copper, Iron & Tungsten rebound!`,materials:[`SiO2`,`NaCl`,`H2O`,`Au`,`Cu`,`Fe`,`W`],shape:`Mix`,objectCount:80,resolution:2,initTempK:258,floorTempK:258,ambientTempK:258,sphereTempK:293,sphereRadius:2.35,oscillate:!0,ampX:4.4,ampY:2.4,ampZ:4.4,gravityY:-14.5,boxHalfX:6.4,boxHeight:18,boxHalfZ:6.4,thermalGain:8,fractureGain:2.2,initialFluidPool:!1},{id:`buoyancy-tank`,name:`Localized SPH Buoyancy Tank`,tag:`ARCHIMEDES`,summary:`Real localized H₂O SPH liquid pool (1,000 kg/m³) with exact Akinci buoyancy & displacement: Lithium (534), Potassium (862), Ice (917) & Sodium (968) bob and float while Calcium (1,550), Al (2,700), Fe (7,874) & Au (19,300) plunge and displace water!`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Al`,`Cu`,`Fe`,`Au`],shape:`Box`,objectCount:36,resolution:2,initTempK:262,floorTempK:293,ambientTempK:293,sphereTempK:293,sphereRadius:1.5,oscillate:!0,ampX:3.2,ampY:.7,ampZ:2.4,gravityY:-9.81,boxHalfX:5.2,boxHeight:14,boxHalfZ:5.2,thermalGain:6,fractureGain:.5,initialFluidPool:!0,waterBathThermal:!1,waterBathChemical:!1,poolMaterial:`H2O`,poolTempK:295},{id:`cryo-quench`,name:`Cryo-Quench & Solidification`,tag:`FREEZE`,summary:`Hot molten Tin (680 K) & liquid Water (315 K) pour onto a 140 K cryogenic floor plate and LN₂ sphere, freezing via real Gate 1-2 latent heat extraction into solid grains!`,materials:[`H2O`,`Sn`,`Fe`,`SiO2`],shape:`Mix`,objectCount:30,resolution:2,initTempK:265,floorTempK:140,ambientTempK:175,sphereTempK:120,sphereRadius:1.85,oscillate:!0,ampX:2.6,ampY:.8,ampZ:2.6,gravityY:-9.81,boxHalfX:5.4,boxHeight:14,boxHalfZ:5.4,thermalGain:32,fractureGain:.6,initialFluidPool:!0,waterBathThermal:!0,waterBathChemical:!1,poolMaterial:`H2O`,poolTempK:305,secondPoolMaterial:`Sn`,secondPoolTempK:640},{id:`robotic-gripper-ice`,name:`Articulated Gripper & Melting Ice`,tag:`JOINTS + MESH`,summary:`Anchored Tungsten gantry + twin motorized GPU Revolute Hinge robotic gripper jaws clamping an H₂O Ice & Tin payload above a heated hollow crucible — watch heat melt the ice into SPH liquid right out of the jaws!`,materials:[`W`,`Fe`,`Cu`,`H2O`,`Sn`],shape:`Box`,objectCount:18,resolution:2,initTempK:262,floorTempK:680,ceilingTempK:180,ambientTempK:310,sphereTempK:620,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-9.81,boxHalfX:5.2,boxHeight:12,boxHalfZ:5.2,thermalGain:42,fractureGain:.4,reactionGain:0,initialFluidPool:!1,motorTargetVel:2.2,emCoilCurrentA:0,shockEosGain:0,capillaryWettingGain:.6,customRig:`robotic-gripper`},{id:`gear-piston-rig`,name:`Driven Gear Train & Piston`,tag:`GEARS + MOTOR`,summary:`Voxelized concave Copper & Steel spur gears driven by GPU Revolute Hinge motors, a Prismatic Slider piston, and a Breakable Weld pendulum striking a multi-material stack!`,materials:[`Cu`,`Fe`,`Au`,`SiO2`,`W`],shape:`Gear`,objectCount:16,resolution:2,initTempK:293,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:293,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-9.81,boxHalfX:5.4,boxHeight:12,boxHalfZ:5.4,thermalGain:10,fractureGain:1,reactionGain:0,initialFluidPool:!1,motorTargetVel:3.4,emCoilCurrentA:0,shockEosGain:.2,capillaryWettingGain:0,customRig:`gear-piston`},{id:`em-induction-forge`,name:`EM Induction Forge & Levitation`,tag:`MAXWELL EM`,summary:`25 kHz 1,800 A copper induction coil consuming Gate 1–2 conductivity σ, susceptibility χ & Curie T_C: Copper, Tin & Iron levitate and eddy-heat into glowing molten pools (Fe loses ferromagnetism past T_C = 1,043 K!) while insulating SiO₂ glass stays cold!`,materials:[`Cu`,`Sn`,`Fe`,`Al`,`SiO2`,`Au`],shape:`Mix`,objectCount:48,resolution:2,initTempK:295,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:293,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-9.81,boxHalfX:5.2,boxHeight:12,boxHalfZ:5.2,thermalGain:48,fractureGain:.3,reactionGain:0,initialFluidPool:!1,motorTargetVel:0,emCoilCurrentA:1850,emCoilRadius:2.8,emCoilPos:[0,2.2,0],shockEosGain:0,capillaryWettingGain:.4},{id:`hypervelocity-shock`,name:`Mie–Grüneisen Impact Shock`,tag:`SHOCK + PLAST`,summary:`High-speed Tungsten (W) penetrators slam into layered ductile Copper/Gold (von Mises yield + Taylor–Quinney plastic heating) & brittle Quartz SiO₂ (Pugh cleave) with stiff Rankine–Hugoniot Mie–Grüneisen shock EOS!`,materials:[`W`,`Cu`,`Au`,`SiO2`,`Fe`],shape:`Box`,objectCount:54,resolution:2,initTempK:293,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:293,sphereRadius:1.6,oscillate:!0,ampX:3.6,ampY:1.8,ampZ:3.6,gravityY:-16,boxHalfX:5.6,boxHeight:16,boxHalfZ:5.6,thermalGain:36,fractureGain:2.1,reactionGain:0,initialFluidPool:!1,motorTargetVel:0,emCoilCurrentA:0,shockEosGain:1.8,capillaryWettingGain:0,customRig:`hypervelocity-shock`},{id:`capillary-wetting-beads`,name:`Capillary Wetting & Meniscus`,tag:`CSF + WETTING`,summary:`Curvature-driven CSF surface tension (f = γ κ ∇c) + Young–Dupré wetting angles: H₂O & molten Sn droplets wet hydrophilic Quartz (SiO₂, cos θ > 0) while beading off hydrophobic Graphite (C, cos θ < 0)!`,materials:[`SiO2`,`C`,`H2O`,`Sn`],shape:`Box`,objectCount:12,resolution:2,initTempK:295,floorTempK:295,ceilingTempK:180,ambientTempK:295,sphereTempK:295,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-4.2,boxHalfX:4.8,boxHeight:10,boxHalfZ:4.8,thermalGain:4,fractureGain:.1,reactionGain:0,initialFluidPool:!1,motorTargetVel:0,emCoilCurrentA:0,shockEosGain:0,capillaryWettingGain:1.8,customRig:`capillary-wetting`}]);function xt(e=ot){let t=e>>>0||1;return()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296)}function St(e){let t=e(),n=e()*Math.PI*2,r=e()*Math.PI*2,i=Math.sqrt(Math.max(0,1-t)),a=Math.sqrt(Math.max(0,t));return[i*Math.sin(n),i*Math.cos(n),a*Math.sin(r),a*Math.cos(r)]}async function Ct(){let i=c({labId:`dynamics`}),a=document.getElementById(`dyn-canvas`),o=document.getElementById(`dyn-error`),l=document.getElementById(`dyn-preset-list`),u=document.getElementById(`dyn-mat-grid`),d=document.getElementById(`dyn-mat-inspect`),f=new URLSearchParams(window.location.search),p=f.get(`preset`)||`toychest-mix`,m=e=>bt.find(t=>t.id===e)||bt[0],h=n(),g=await t({overrides:h}),_=r(g.tier)||{},v=Math.min(2,Number(_.maxDpr||_.pixelRatioCap||window.devicePixelRatio||1.5));e({kind:`count`,name:`ulg-dynamics-toychest`,baseCount:g.tier===`mobile`?48:112,minCount:24,maxCount:3600,multiple:16,strideBytes:256,buffersCount:4,memoryFraction:.35},{capabilities:g,overrides:h});let b=g.tier===`mobile`?1200:3200,S=null,w=`bgra8unorm`;try{let e=await ee({label:`ulg-dynamics-toychest`});S=e.device,w=e.format||navigator.gpu.getPreferredCanvasFormat()}catch(e){return o&&(o.hidden=!1,o.textContent=e?.message||`WebGPU is not available in this browser.`),null}let E=[];S.addEventListener(`uncapturederror`,e=>{E.push(String(e.error?.message||e)),console.error(`[ulg-dynamics] WebGPU error:`,e.error)});let D=ne();be(D),ie(D);let O=y({getDevice:()=>S,useWorkerBroadcast:!1}),k=new Map,te=0,j=new s({artifactCache:{async put(e){te+=1;let t=`ulg-dynamics://closure/${e.closureId||`item`}#${te}`;return k.set(t,e),{uri:t,hash:e.inputHash||String(te)}},async get(e){return k.get(e?.uri)||null}}}),M=[],P=Promise.resolve(),re=at(S,a,w),F={yaw:.62,pitch:.36,dist:24.5,target:[0,4.6,0]},I=()=>[F.target[0]+F.dist*Math.cos(F.pitch)*Math.sin(F.yaw),F.target[1]+F.dist*Math.sin(F.pitch),F.target[2]+F.dist*Math.cos(F.pitch)*Math.cos(F.yaw)],L=m(p),R=g.tier===`mobile`,z=e=>_t(e,{maxBodyCount:b,isMobile:R}),B=vt(f,z(L),{maxBodyCount:b,resolveMaterialKey:e=>C(e).key}),V={presetId:L.id,objectCount:B.objectCount,resolution:B.resolution,spawnShape:B.spawnShape,selectedMaterial:B.selectedMaterial,customMaterials:Array.isArray(B.customMaterials)?[...B.customMaterials]:[],sourceLabel:B.sourceLabel||``,spawnMaterialMode:B.spawnMaterialMode,particleRadius:.175,gravityY:B.gravityY,floorTempK:B.floorTempK,ceilingTempK:B.ceilingTempK,ambientTempK:L.ambientTempK,sphereTempK:B.sphereTempK,sphereRadius:B.sphereRadius,oscillate:B.oscillate,ampX:L.ampX,ampY:L.ampY,ampZ:L.ampZ,thermalGain:B.thermalGain,fractureGain:B.fractureGain,reactionGain:B.reactionGain,waterBath:B.waterBath,waterBathLayers:B.waterBathLayers,waterBathThermal:B.waterBathThermal,waterBathChemical:B.waterBathChemical,boxHalfX:L.boxHalfX,boxHeight:L.boxHeight,boxHalfZ:L.boxHalfZ,renderMode:B.renderMode,mainLight:B.mainLight,paused:B.paused,seed:B.seed??20284884,motorTargetVel:Number(L.motorTargetVel)||0,emCoilCurrentA:Number(L.emCoilCurrentA)||0,emCoilRadius:Number(L.emCoilRadius)||0,emCoilPos:Array.isArray(L.emCoilPos)?[...L.emCoilPos]:[0,2.2,0],shockEosGain:Number(L.shockEosGain)||0,capillaryWettingGain:Number(L.capillaryWettingGain)||0},U=null,W=[];function oe(){if(typeof window>`u`||!window.history?.replaceState)return``;try{let e=yt(V,z(m(V.presetId)),window.location.search),t=`${window.location.pathname}${e}${window.location.hash||``}`;return t!==`${window.location.pathname}${window.location.search}${window.location.hash||``}`&&window.history.replaceState(null,``,t),e}catch{return window.location.search||``}}let G=null,ce=[],K={halfX:V.boxHalfX,height:V.boxHeight,halfZ:V.boxHalfZ},le=[],ue=0,de=!1,fe=`orbit`,pe=0,me=0,he=[0,2.4,0],ge=60,_e=0,ve=performance.now(),Se=performance.now(),we=0,Te=!1,Ee=()=>document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`;function q(){return{halfX:V.boxHalfX,height:V.boxHeight,halfZ:V.boxHalfZ}}function De(){let e=m(V.presetId),t=xt(V.seed),{materialTable:n,reactionTable:r}=x([...new Set([...T.map(e=>e.key),...e.materials,...Array.isArray(V.customMaterials)?V.customMaterials:[],...V.waterBath?[`H2O`]:[],...e.poolMaterial?[e.poolMaterial]:[],...e.secondPoolMaterial?[e.secondPoolMaterial]:[],V.selectedMaterial])]);le=r.reactions;let i=V.spawnMaterialMode===`selected-only`?[V.selectedMaterial]:Array.isArray(V.customMaterials)&&V.customMaterials.length>0?V.customMaterials:e.materials,a=V.resolution,o=q();K=o;let s=[],c=[],l=[];if(W=[],e.customRig===`robotic-gripper`){let e=.14,i=Fe({mesh:Me({halfExtents:[1.8,.24,.34]}),particleRadius:e,material:`W`});s.push({position:[0,5.4,0],isStatic:!0,materialKey:`W`,shapeId:20,customMesh:i.centeredMesh,renderScale:1,temperatureK:295,particles:i.particles});let a=Fe({mesh:Ae({length:2.2,width:.34,thickness:.42,tipHook:.65,side:-1}),particleRadius:e,material:`Fe`}),o=Fe({mesh:Ae({length:2.2,width:.34,thickness:.42,tipHook:.65,side:1}),particleRadius:e,material:`Fe`}),u=-1.05,d=1.05,f=5.1;s.push({position:[u-a.comOffset[0],f-(1-a.comOffset[1]),0],materialKey:`Fe`,shapeId:21,customMesh:a.centeredMesh,renderScale:1,temperatureK:295,particles:a.particles}),s.push({position:[d-o.comOffset[0],f-(1-o.comOffset[1]),0],materialKey:`Fe`,shapeId:22,customMesh:o.centeredMesh,renderScale:1,temperatureK:295,particles:o.particles}),l.push({bodyA:1,bodyB:0,type:N.REVOLUTE_HINGE,anchorA:[-a.comOffset[0],1-a.comOffset[1],0],anchorB:[u,-.3,0],axisA:[0,0,1],axisB:[0,0,1],limitMin:-.55,limitMax:.45,motorTargetVel:V.motorTargetVel,motorMaxTorque:36e3}),l.push({bodyA:2,bodyB:0,type:N.REVOLUTE_HINGE,anchorA:[-o.comOffset[0],1-o.comOffset[1],0],anchorB:[d,-.3,0],axisA:[0,0,1],axisB:[0,0,1],limitMin:-.45,limitMax:.55,motorTargetVel:-V.motorTargetVel,motorMaxTorque:36e3}),W.push(0,1);let p=Fe({mesh:je({outerRadius:1.85,wallThickness:.3,height:1.55,segments:20}),particleRadius:.16,material:`W`});s.push({position:[0,.85,0],isStatic:!0,materialKey:`W`,shapeId:23,customMesh:p.centeredMesh,renderScale:1,temperatureK:V.floorTempK,particles:p.particles});let m=se({shape:`Box`,resolution:2,particleRadius:.17,material:`H2O`}),h=se({shape:`Box`,resolution:2,particleRadius:.16,material:`Sn`});for(let e=0;e<6;e+=1){let n=e%2==0,r=n?m:h;s.push({position:[(e%3-1)*.48,3.3+Math.floor(e/3)*.72,(t()-.5)*.35],quaternion:St(t),materialKey:n?`H2O`:`Sn`,shape:`Box`,shapeId:H.Box,renderScale:r.renderScale,temperatureK:n?265:440,particles:r.particles})}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:c,jointSpecs:l}}if(e.customRig===`gear-piston`){let e=.14,i=Fe({mesh:Oe({teeth:8,outerRadius:1.35,rootRadius:.92,holeRadius:.28,thickness:.44}),particleRadius:e,material:`Cu`}),a=Fe({mesh:Oe({teeth:8,outerRadius:1.35,rootRadius:.92,holeRadius:.28,thickness:.44}),particleRadius:e,material:`Fe`});s.push({position:[-1.22,3.6,0],materialKey:`Cu`,shapeId:24,customMesh:i.centeredMesh,renderScale:1,temperatureK:295,particles:i.particles}),s.push({position:[1.22,3.6,0],quaternion:[0,0,Math.sin(Math.PI/16),Math.cos(Math.PI/16)],materialKey:`Fe`,shapeId:25,customMesh:a.centeredMesh,renderScale:1,temperatureK:295,particles:a.particles}),l.push({bodyA:0,bodyB:-1,type:N.REVOLUTE_HINGE,anchorA:[0,0,0],anchorB:[-1.22,3.6,0],axisA:[0,0,1],axisB:[0,0,1],motorTargetVel:V.motorTargetVel,motorMaxTorque:85e3}),l.push({bodyA:1,bodyB:-1,type:N.REVOLUTE_HINGE,anchorA:[0,0,0],anchorB:[1.22,3.6,0],axisA:[0,0,1],axisB:[0,0,1],damping:.04}),W.push(0);let o=Fe({mesh:Me({halfExtents:[.55,.35,.45]}),particleRadius:e,material:`W`});s.push({position:[3.2,3.8,0],materialKey:`W`,shapeId:26,customMesh:o.centeredMesh,renderScale:1,temperatureK:295,particles:o.particles}),l.push({bodyA:2,bodyB:-1,type:N.PRISMATIC_SLIDER,anchorA:[0,0,0],anchorB:[3.2,2.2,0],axisA:[0,1,0],axisB:[0,1,0],limitMin:-1.1,limitMax:2.2,motorTargetVel:-1.6,motorMaxForce:42e3});let u=se({shape:`Sphere`,resolution:2,particleRadius:.22,material:`Au`});s.push({position:[-3.2,5.2,0],velocity:[4.5,0,0],materialKey:`Au`,shape:`Sphere`,shapeId:H.Sphere,renderScale:u.renderScale,temperatureK:295,particles:u.particles}),l.push({bodyA:3,bodyB:-1,type:N.SPRING_DAMPER,anchorA:[0,.35,0],anchorB:[-3.2,7.6,0],restLength:2,stiffness:18e3,damping:120});let d=[`Au`,`SiO2`,`Cu`,`Fe`];for(let e=0;e<12;e+=1){let n=d[e%d.length],r=se({shape:`Box`,resolution:2,particleRadius:.16,material:n});s.push({position:[-2+e%4*1.45,5.8+Math.floor(e/4)*.95,(t()-.5)*.45],quaternion:St(t),materialKey:n,shape:`Box`,shapeId:H.Box,renderScale:r.renderScale,temperatureK:295,particles:r.particles})}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:c,jointSpecs:l}}if(e.customRig===`hypervelocity-shock`){let e=[`Cu`,`Au`,`SiO2`,`Fe`];for(let t=0;t<3;t+=1)for(let n=-2;n<=2;n+=1)for(let r=-1;r<=1;r+=1){let i=e[(t+Math.abs(n))%e.length],a=se({shape:`Box`,resolution:2,particleRadius:.17,material:i});s.push({position:[n*.78,.42+t*.78,r*.78],materialKey:i,shape:`Box`,shapeId:H.Box,renderScale:a.renderScale,temperatureK:293,particles:a.particles})}let t=se({shape:`Sphere`,resolution:2,particleRadius:.22,material:`W`});for(let e=0;e<4;e+=1)s.push({position:[-1.5+e*1,9.5+e*1.4,e%2==0?-.35:.35],velocity:[0,-24,0],materialKey:`W`,shape:`Sphere`,shapeId:H.Sphere,renderScale:t.renderScale,temperatureK:320,particles:t.particles});return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:c,jointSpecs:l}}if(e.customRig===`capillary-wetting`){let e=Fe({mesh:Me({halfExtents:[1.8,.26,1.8]}),particleRadius:.16,material:`SiO2`}),t=Fe({mesh:Me({halfExtents:[1.8,.26,1.8]}),particleRadius:.16,material:`C`});s.push({position:[-2.1,.45,0],isStatic:!0,materialKey:`SiO2`,shapeId:27,customMesh:e.centeredMesh,renderScale:1,temperatureK:295,particles:e.particles}),s.push({position:[2.1,.45,0],isStatic:!0,materialKey:`C`,shapeId:28,customMesh:t.centeredMesh,renderScale:1,temperatureK:295,particles:t.particles});let i=.15;for(let e of[[-2.1,1.85,0],[2.1,1.85,0]])for(let t=-3;t<=3;t+=1)for(let n=-3;n<=3;n+=1)for(let r=-3;r<=3;r+=1)t*t+n*n+r*r>9.2||c.push({position:[e[0]+t*i*1.9,e[1]+n*i*1.9,e[2]+r*i*1.9],velocity:[0,-.4,0],radius:i,materialKey:`H2O`,temperatureK:296,regime:1,isBath:!1});return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:c,jointSpecs:l}}let u=V.waterBath?.65:1,d=V.spawnShape===`Mix`||V.spawnShape===`Tetris`?2.15:1.32,f=Math.max(.09,Math.min(.24,V.particleRadius*(2/Math.max(1,a)))),p=Math.max(2*f*a*d,.36),h=.45,_=Math.max(2,2*(o.halfX-h)),v=Math.max(2,2*(o.halfZ-h)),y=Math.max(2,o.height-u-h),b=Math.cbrt(_*v*y*.78/Math.max(1,V.objectCount));if(p>b){let e=b/p;f=Math.max(.036,f*e),p=Math.max(2*f*a*d,b*.96)}let S=p,w=Math.max(.25,Math.min(.75,S*.55)),E=Math.max(2,2*(o.halfX-w)),D=Math.max(2,2*(o.halfZ-w)),O=Math.max(2,o.height-u-w),k=Math.max(2,Math.floor(E/S)),A=Math.max(2,Math.floor(D/S)),ee=k*A,te=E/k,j=D/A,ne=Math.max(1,Math.ceil(V.objectCount/ee)),M=Math.min(S*1.12,O/ne),P=new Map,re=(e,t)=>{let n=`${e}|${t}|${a}|${f}`;if(P.has(n))return P.get(n);if(e===`CustomObj`&&U){let e=Fe({mesh:U,particleRadius:Math.max(.11,f*.9),material:C(t),maxParticles:96}),r={...e,shapeId:30,customMesh:e.centeredMesh};return P.set(n,r),r}if(Ce[e]!==void 0){let r=Math.max(.45,Math.min(1,a*f/.42)),i=Fe({mesh:Pe(e,{outerRadius:.95*r,rootRadius:.66*r,holeRadius:.22*r,thickness:.36*r,majorRadius:.72*r,minorRadius:.24*r,height:.95*r,wallThickness:.2*r,length:1.35*r,width:.3*r,innerRadius:.56*r,depth:.42*r}),particleRadius:Math.max(.1,f*.92),material:C(t),maxParticles:96}),o={...i,shapeId:Ce[e],customMesh:i.centeredMesh};return P.set(n,o),o}let r=se({shape:e,resolution:a,particleRadius:f,material:C(t)});return P.set(n,r),r},F=Math.max(1.5,S*1.2),I=new Map,L=(e,t,n)=>`${e},${t},${n}`,R=[0,Math.max(V.sphereRadius+.35,2.2),0];for(let n=0;n<V.objectCount;n+=1){let r=V.spawnShape;if(r===`Mix`){let e=t();r=e<.3?`Box`:e<.56?`Cylinder`:e<.78?`Sphere`:`Tetris_${ae[Math.floor(t()*ae.length)]}`}else r===`Tetris`&&(r=`Tetris_${ae[Math.floor(t()*ae.length)]}`);let a=i[n%i.length],c=re(r,a),l=Math.floor(n/ee),d=n%ee,f=d%k,p=Math.floor(d/k),m=(t()-.5)*Math.min(.28,te*.22),h=(t()-.5)*Math.min(.28,j*.22),g=(t()-.5)*Math.min(.18,M*.14),_=-o.halfX+w+(f+.5)*te+m,v=-o.halfZ+w+(p+.5)*j+h,y=u+(l+.5)*M+g,b=V.presetId===`brittle-impact`?-(3.5+t()*3.5):(t()-.5)*.6,x=r.startsWith(`Tetris_`)?c.renderScale*1.15:c.renderScale*1.22;if(s.push({position:[_,y,v],quaternion:St(t),velocity:[(t()-.5)*.9,b,(t()-.5)*.9],angularVelocity:[(t()-.5)*1.2,(t()-.5)*1.2,(t()-.5)*1.2],materialKey:a,shape:r,shapeId:c.shapeId??H[r]??0,customMesh:c.customMesh||null,renderScale:c.renderScale,temperatureK:e.initTempK,particles:c.particles}),V.waterBath){let e=L(Math.floor(_/F),Math.floor(y/F),Math.floor(v/F));I.has(e)||I.set(e,[]),I.get(e).push({x:_,y,z:v,r:x})}}if(V.waterBath){let n=Math.max(2.2,o.halfX-.45),r=Math.max(2.2,o.halfZ-.45),i=Math.max(2,Math.min(24,Math.trunc(Number(V.waterBathLayers)||8))),a=g.tier===`mobile`?1800:4800,s=Math.round(a*Math.max(1,i/12)),l=V.particleRadius,u=2*n/(l*1.98)*(2*r/(l*1.98))*i,d=u>s*1.15?Math.cbrt(u/(s*1.05)):1,f=Math.min(.32,l*d),p=f*2.02,m=e.initialFluidPool&&e.poolMaterial?e.poolMaterial:`H2O`,h=e.initialFluidPool&&e.poolTempK!=null?e.poolTempK:295,_=e.initialFluidPool&&e.secondPoolMaterial?e.secondPoolMaterial:null,v=e.initialFluidPool&&e.secondPoolTempK!=null?e.secondPoolTempK:640,y=(e,t,n)=>{if(V.sphereRadius>0){let r=e-R[0],i=t-R[1],a=n-R[2],o=V.sphereRadius+f*1.28;if(r*r+i*i+a*a<o*o)return!0}let r=Math.floor(e/F),i=Math.floor(t/F),a=Math.floor(n/F);for(let o=-1;o<=1;o+=1)for(let s=-1;s<=1;s+=1)for(let c=-1;c<=1;c+=1){let l=I.get(L(r+c,i+s,a+o));if(l)for(let r=0;r<l.length;r+=1){let i=l[r],a=e-i.x,o=t-i.y,s=n-i.z,c=i.r+f*1.15;if(a*a+o*o+s*s<c*c)return!0}}return!1};for(let e=0;e<i;e+=1){let i=f+.08+e*p;if(i>K.height-f)break;for(let a=-n+f;a<=n-f;a+=p)for(let n=-r+f;n<=r-f&&!(c.length>=s);n+=p){if(y(a,i,n))continue;let r=!!_&&a>.2&&e>=2;c.push({position:[a+(t()-.5)*.04,i+(t()-.5)*.02,n+(t()-.5)*.04],velocity:[0,0,0],radius:f,materialKey:r?_:m,temperatureK:r?v:h,regime:1,isBath:!r})}}}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:c,jointSpecs:l}}function ke(){let e=Math.max(1,K.halfX/6.2);F.dist=Math.min(92,24.5*e),F.target=[0,Math.min(14,4.6*e),0]}function Ne(){let e=document.getElementById(`dyn-rxn-list`);if(!e)return;let t=le.filter(e=>{let t=m(V.presetId),n=new Set([...V.spawnMaterialMode===`selected-only`?[V.selectedMaterial]:t.materials,...V.waterBath?[`H2O`]:[],...t.poolMaterial?[t.poolMaterial]:[],...t.secondPoolMaterial?[t.secondPoolMaterial]:[]].map(e=>String(e).toLowerCase()));return n.has(e.leftKey.toLowerCase())&&n.has(e.rightKey.toLowerCase())}),n=t.length?t:le.slice(0,6);if(!n.length){e.innerHTML=`<div>No exothermic pairs in current material set.</div>`;return}let r=m(V.presetId),i=String(r.initialFluidPool&&r.poolMaterial?r.poolMaterial:`H2O`).toLowerCase();e.innerHTML=(V.waterBath&&V.waterBathChemical&&!t.some(e=>e.leftKey.toLowerCase()===i||e.rightKey.toLowerCase()===i)?`<div style="padding:4px 6px;border:1px dashed var(--accent);border-radius:4px;color:var(--text);">Water Chemistry ON — current solids are water-inert. Pick <b>Li</b>, <b>K</b>, <b>Na</b>, <b>Cs</b> or <b>Ca</b> to react!</div>`:``)+n.slice(0,8).map(e=>{let t=(e.leftKey.toLowerCase()===i||e.rightKey.toLowerCase()===i)&&V.waterBath,n=t?!!V.waterBathChemical:V.reactionGain>0,r=t?V.waterBathChemical?`ACTIVE (WATER BATH)`:`OFF (Water Chem OFF)`:V.reactionGain>0?`ACTIVE`:`OFF (gain=0)`;return`
      <div style="padding:4px 6px;border:1px solid var(--border);border-radius:4px;opacity:${n?`1`:`0.62`};">
        <div style="color:var(--text);font-weight:700;">${e.equation}</div>
        <div>T_ign ≥ ${e.activationTempK} K · ΔH = ${e.enthalpyKJPerEq} kJ · ${r}</div>
      </div>
    `}).join(``)}function Y(){G&&=(G.dispose(),null);let e=K.halfX,{materialTable:t,reactionTable:n,rigidBodySpecs:r,freeFluidParticles:i,jointSpecs:a}=De();ce=r,ue=0,he=[0,Math.max(V.sphereRadius+.35,2.2),0],G=ye(S,{rigidBodySpecs:r,freeFluidParticles:i,jointSpecs:a,materialTable:t,reactionTable:n,boxMin:[-K.halfX,0,-K.halfZ],boxMax:[K.halfX,K.height,K.halfZ],enableBoxBounds:!0,gravity:[0,V.gravityY,0],floorTempK:V.floorTempK,ceilingTempK:V.ceilingTempK,ambientTempK:V.ambientTempK,spherePos:he,sphereRadius:V.sphereRadius,sphereTempK:V.sphereTempK,thermalGain:V.thermalGain,fractureGain:V.fractureGain,reactionGain:V.reactionGain,waterBathThermal:V.waterBathThermal,waterBathChemical:V.waterBathChemical,shockEosGain:V.shockEosGain,capillaryWettingGain:V.capillaryWettingGain,emCoilCurrentA:V.emCoilCurrentA,emCoilRadius:V.emCoilCurrentA>0?V.emCoilRadius>0?V.emCoilRadius:2.8:0,emCoilPos:V.emCoilPos}),Math.abs(K.halfX-e)>2&&ke(),re.bindSession(G,ce),P=xe(j,{materialTable:t,reactionTable:n}).then(e=>{M=[...e?.closureIds||[]]}).catch(()=>{}),Re(G.getTelemetry()),Le(V.selectedMaterial),Ne()}function X(){if(G){if(G.setRuntimeParams({gravity:[0,V.gravityY,0],boxMin:[-K.halfX,0,-K.halfZ],boxMax:[K.halfX,K.height,K.halfZ],floorTempK:V.floorTempK,ceilingTempK:V.ceilingTempK,ambientTempK:V.ambientTempK,sphereRadius:V.sphereRadius,sphereTempK:V.sphereTempK,thermalGain:V.thermalGain,fractureGain:V.fractureGain,reactionGain:V.reactionGain,waterBathThermal:V.waterBathThermal,waterBathChemical:V.waterBathChemical,shockEosGain:V.shockEosGain,capillaryWettingGain:V.capillaryWettingGain,emCoilCurrentA:V.emCoilCurrentA,emCoilRadius:V.emCoilCurrentA>0?V.emCoilRadius>0?V.emCoilRadius:2.8:0,emCoilPos:V.emCoilPos}),W.length>0&&G.setJointMotor)for(let e=0;e<W.length;e+=1){let t=W[e],n=V.presetId===`robotic-gripper-ice`&&e===1?-1:1;G.setJointMotor(t,{targetVel:V.motorTargetVel*n})}Ne()}}function Ie(e,t=1){return Number.isFinite(e)?Math.abs(e)>=1e9?`${(e/1e9).toFixed(1)} GPa`:Math.abs(e)>=1e6?`${(e/1e6).toFixed(1)} MPa`:e.toFixed(t):`—`}function Le(e){let t=C(e),n=document.getElementById(`ctrl-z-picker`);if(n&&Number.isFinite(t.atomicNumber)&&t.atomicNumber>=1&&t.atomicNumber<=118&&(n.value=String(t.atomicNumber)),!d)return;let r=t.albedoLinear.map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),i=t.f0Rgb.map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),a=t.metallic>.45?i:r;d.innerHTML=`
      <div class="mat-hdr">
        <span class="mat-swatch" style="background:rgb(${a[0]},${a[1]},${a[2]});"></span>
        <div>
          <strong>${t.name} (${t.key})</strong>
          <small>${t.crystalStructure} · ${t.isDuctile?`Ductile`:`Brittle`} (K/G=${t.pughRatio}) · ${t.pbrSource}</small>
        </div>
      </div>
      <div class="kv-grid">
        <div class="kv"><span>Density (solid/liq)</span><b>${Math.round(t.rhoSolid)} / ${Math.round(t.rhoLiquid)} kg/m³</b></div>
        <div class="kv"><span>Young's E / Shear G</span><b>${Ie(t.youngsModulusPa)} / ${Ie(t.shearModulusPa)}</b></div>
        <div class="kv"><span>Melt Tₘ / Boil T_b</span><b>${Math.round(t.meltTempK)} K / ${Math.round(t.boilTempK)} K</b></div>
        <div class="kv"><span>Latent ΔH_fus / C_p</span><b>${(t.latentHeatFusionJKg/1e3).toFixed(0)} kJ/kg · ${Math.round(t.cpJKgK)} J/kg·K</b></div>
        <div class="kv"><span>Conductivity k / γ</span><b>${t.thermalCondWMK.toFixed(1)} W/m·K · ${t.surfaceTensionNM.toFixed(2)} N/m</b></div>
        <div class="kv"><span>EM σ / Curie T_C</span><b>${t.electricalConductivitySPerM>=100?`${(t.electricalConductivitySPerM*1e-6).toFixed(1)} MS/m`:`Insulator`} · ${t.curieOrNeelTempK>0?`${Math.round(t.curieOrNeelTempK)} K`:t.magneticPhase}</b></div>
        <div class="kv"><span>Grüneisen γ / Wetting</span><b>γ₀=${t.gruneisenGamma.toFixed(2)} (s=${t.hugoniotSlopeS.toFixed(2)}) · cos θ=${t.contactAngleCos.toFixed(2)}</b></div>
        <div class="kv"><span>PBR (M / R / Opt)</span><b>${t.metallic.toFixed(2)} / ${t.roughness.toFixed(2)} / ${t.isMetal&&Array.isArray(t.nRgb)&&Array.isArray(t.kRgb)&&Number.isFinite(Number(t.nRgb[1]))&&Number.isFinite(Number(t.kRgb[1]))?`${Number(t.nRgb[1]).toFixed(2)}+${Number(t.kRgb[1]).toFixed(2)}i`:`n=${t.ior.toFixed(2)}`}</b></div>
      </div>
    `}function Re(e){if(!e)return;let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=String(t))};t(`hud-fps`,`${Math.round(ge)}`),t(`hud-bodies`,`${e.intactBodyCount}/${e.bodyCount}`),t(`hud-particles`,`${e.particleCount}`),t(`hud-rigid`,`${e.rigidParticleCount}`),t(`hud-sph`,`${e.sphLiquidCount}`),t(`hud-frac`,`${e.fracturedCount}`),t(`hud-vapor`,`${e.vaporCount}`),t(`hud-rxn`,`${e.reactionEventCount||0}`),t(`hud-rxn-badge`,`${e.reactionEventCount||0}`),t(`hud-temp`,`${Math.round(e.avgTempK)} K`),t(`hud-ke`,e.kineticEnergy>=1e6?`${(e.kineticEnergy/1e6).toFixed(2)} MJ`:`${(e.kineticEnergy/1e3).toFixed(1)} kJ`);let n=document.getElementById(`hud-sph-status`);if(n){let t=e.sphLiquidCount>0||e.vaporCount>0;n.textContent=t?`SPH ACTIVE (${e.sphLiquidCount})`:`SPH DORMANT (0)`,n.dataset.active=t?`1`:`0`}let r=document.getElementById(`hud-rxn-chip`);r&&(r.dataset.active=(e.reactionEventCount||0)>0?`1`:`0`)}function Z(){if(l){l.innerHTML=``;for(let e of bt){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn${e.id===V.presetId?` active`:``}`,t.dataset.presetId=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>$(e.id)),l.appendChild(t)}}}function Be(){if(!u)return;u.innerHTML=``;let e=new Set(T.map(e=>e.key)),t=[...(Array.isArray(V.customMaterials)?V.customMaterials:[]).filter(t=>t&&!e.has(t)).map(e=>({key:e,label:`${e} (Sampled)`})),...T];for(let e of t){let t=C(e.key),n=(t.metallic>.45?t.f0Rgb:t.albedoLinear).map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),r=document.createElement(`button`);r.type=`button`,r.className=`mat-chip${e.key===V.selectedMaterial?` active`:``}`,r.title=`${e.label} — ρ=${Math.round(t.rhoSolid)} kg/m³, T_m=${Math.round(t.meltTempK)} K`,r.innerHTML=`<span class="dot" style="background:rgb(${n[0]},${n[1]},${n[2]});"></span><span>${t.key}</span>`,r.addEventListener(`click`,()=>{V.selectedMaterial=e.key,Le(e.key),Be(),oe(),V.spawnMaterialMode===`selected-only`&&Y()}),u.appendChild(r)}}function Q(){let e=(e,t,n,r)=>{let i=document.getElementById(e);i&&(i.value=String(t));let a=document.getElementById(n);a&&(a.textContent=r?r(t):String(t))};e(`ctrl-count`,V.objectCount,`val-count`),e(`ctrl-res`,V.resolution,`val-res`,e=>`${e}³`),e(`ctrl-shape`,V.spawnShape),e(`ctrl-mat-mode`,V.spawnMaterialMode),e(`ctrl-render-mode`,V.renderMode),e(`ctrl-floor-temp`,V.floorTempK,`val-floor-temp`,e=>`${Math.round(e)} K`),e(`ctrl-ceil-temp`,V.ceilingTempK,`val-ceil-temp`,e=>`${Math.round(e)} K`),e(`ctrl-sphere-temp`,V.sphereTempK,`val-sphere-temp`,e=>`${Math.round(e)} K`),e(`ctrl-sphere-rad`,V.sphereRadius,`val-sphere-rad`,e=>`${Number(e).toFixed(1)} m`),e(`ctrl-gravity`,V.gravityY,`val-gravity`,e=>`${Number(e).toFixed(1)} m/s²`),e(`ctrl-thermal`,V.thermalGain,`val-thermal`,e=>`${Number(e).toFixed(0)}×`),e(`ctrl-fracture`,V.fractureGain,`val-fracture`,e=>`${Number(e).toFixed(1)}×`),e(`ctrl-rxn-gain`,V.reactionGain,`val-rxn-gain`,e=>`${Number(e).toFixed(1)}×`),e(`ctrl-water-depth`,V.waterBathLayers,`val-water-depth`,e=>`${Math.round(e)} layers`),e(`ctrl-motor-vel`,V.motorTargetVel,`val-motor-vel`,e=>`${Number(e).toFixed(1)} rad/s`),e(`ctrl-em-coil`,V.emCoilCurrentA,`val-em-coil`,e=>`${Math.round(e)} A`);let t=document.getElementById(`ctrl-shock-eos`);t&&(t.checked=V.shockEosGain>.01);let n=document.getElementById(`ctrl-cap-wet`);n&&(n.checked=V.capillaryWettingGain>.01);let r=document.getElementById(`ctrl-main-light`);r&&(r.checked=V.mainLight);let i=document.getElementById(`btn-stage-main-light`);i&&(i.dataset.on=V.mainLight?`1`:`0`,i.setAttribute(`aria-pressed`,V.mainLight?`true`:`false`),i.textContent=V.mainLight?`💡 Light ON`:`🌙 Light OFF`);let a=document.getElementById(`ctrl-water-bath`);a&&(a.checked=V.waterBath);let o=document.getElementById(`ctrl-water-thermo`);o&&(o.checked=V.waterBathThermal);let s=document.getElementById(`ctrl-water-chem`);s&&(s.checked=V.waterBathChemical);let c=document.getElementById(`water-bath-subopts`);c&&(c.style.opacity=V.waterBath?`1`:`0.62`);let l=document.getElementById(`ctrl-oscillate`);l&&(l.checked=V.oscillate);let u=document.getElementById(`btn-pause`);u&&(u.textContent=V.paused?`▶ Play`:`⏸ Pause`);let d=document.getElementById(`dyn-preset-pill`),f=m(V.presetId),p=Array.isArray(V.customMaterials)&&V.customMaterials.length>0;if(d){d.textContent=``;let e=p?V.sourceLabel||`Universes Sample`:f.name,t=p?V.customMaterials.slice(0,4).join(` · `):f.tag;d.appendChild(document.createTextNode(`${e} `));let n=document.createElement(`span`);n.className=`pill-tag`,n.textContent=t,d.appendChild(n)}let h=document.getElementById(`dyn-preset-desc`);h&&(h.textContent=p?`Sampled from ${V.sourceLabel||`ULG Universes`} — simulating ${V.customMaterials.join(`, `)} at T=${Math.round(V.floorTempK)} K, g=${Math.abs(V.gravityY).toFixed(2)} m/s² with live Gate 1–2 PBR, SPH melting/boiling, Pugh fracture & GPU reactions.`:f.summary),oe()}function $(e){let t=m(e),n=z(t);V.presetId=t.id,V.customMaterials=[],V.sourceLabel=``,V.objectCount=n.objectCount,V.resolution=n.resolution,V.spawnShape=n.spawnShape,V.spawnMaterialMode=n.spawnMaterialMode,V.renderMode=n.renderMode,V.mainLight=n.mainLight,V.floorTempK=n.floorTempK,V.ceilingTempK=n.ceilingTempK,V.ambientTempK=t.ambientTempK,V.sphereTempK=n.sphereTempK,V.sphereRadius=n.sphereRadius,V.oscillate=n.oscillate,V.ampX=t.ampX,V.ampY=t.ampY,V.ampZ=t.ampZ,V.gravityY=n.gravityY,V.boxHalfX=t.boxHalfX,V.boxHeight=t.boxHeight,V.boxHalfZ=t.boxHalfZ,V.thermalGain=n.thermalGain,V.fractureGain=n.fractureGain,V.reactionGain=n.reactionGain,V.waterBath=n.waterBath,V.waterBathLayers=n.waterBathLayers,V.waterBathThermal=n.waterBathThermal,V.waterBathChemical=n.waterBathChemical,V.selectedMaterial=n.selectedMaterial,V.seed=n.seed,V.motorTargetVel=Number(t.motorTargetVel)||0,V.emCoilCurrentA=Number(t.emCoilCurrentA)||0,V.emCoilRadius=Number(t.emCoilRadius)||0,V.emCoilPos=Array.isArray(t.emCoilPos)?[...t.emCoilPos]:[0,2.2,0],V.shockEosGain=Number(t.shockEosGain)||0,V.capillaryWettingGain=Number(t.capillaryWettingGain)||0,Z(),Be(),Q(),Y()}function Ve(){let e=(e,t,n)=>document.getElementById(e)?.addEventListener(t,n),t=e=>{V.objectCount=Math.max(8,Math.min(b,Math.trunc(Number(e)||96))),V.objectCount>=1e3&&V.resolution>=3&&(V.resolution=1),Q(),Y()};e(`ctrl-count`,`change`,e=>t(e.target.value));for(let e of document.querySelectorAll(`.count-quick`))e.addEventListener(`click`,()=>{let n=Number(e.dataset.count)||96;n>=1e3&&V.resolution>1&&(V.resolution=1),t(n)});e(`ctrl-res`,`change`,e=>{V.resolution=Math.max(1,Math.min(3,Number(e.target.value)||2)),Q(),Y()}),e(`ctrl-shape`,`change`,e=>{V.spawnShape=e.target.value,oe(),Y()}),e(`ctrl-mat-mode`,`change`,e=>{V.spawnMaterialMode=e.target.value,oe(),Y()}),e(`ctrl-render-mode`,`change`,e=>{V.renderMode=Number(e.target.value)||0,oe()}),e(`ctrl-main-light`,`change`,e=>{V.mainLight=!!e.target.checked,Q()}),e(`btn-stage-main-light`,`click`,()=>{V.mainLight=!V.mainLight,Q()}),e(`ctrl-water-bath`,`change`,e=>{V.waterBath=!!e.target.checked,Q(),Y()}),e(`ctrl-water-depth`,`change`,e=>{V.waterBathLayers=Math.max(3,Math.min(24,Math.trunc(Number(e.target.value)||8))),V.waterBath||=!0,Q(),Y()}),e(`ctrl-water-thermo`,`change`,e=>{V.waterBathThermal=!!e.target.checked;let t=V.waterBathThermal&&!V.waterBath;t&&(V.waterBath=!0),Q(),t?Y():X()}),e(`ctrl-water-chem`,`change`,e=>{V.waterBathChemical=!!e.target.checked;let t=V.waterBathChemical&&!V.waterBath;t&&(V.waterBath=!0),Q(),t?Y():X()}),e(`ctrl-floor-temp`,`input`,e=>{V.floorTempK=Number(e.target.value),Q(),X()}),e(`ctrl-ceil-temp`,`input`,e=>{V.ceilingTempK=Number(e.target.value),Q(),X()}),e(`ctrl-sphere-temp`,`input`,e=>{V.sphereTempK=Number(e.target.value),Q(),X()}),e(`ctrl-sphere-rad`,`input`,e=>{V.sphereRadius=Number(e.target.value),Q(),X()}),e(`ctrl-gravity`,`input`,e=>{V.gravityY=Number(e.target.value),Q(),X()}),e(`ctrl-thermal`,`input`,e=>{V.thermalGain=Number(e.target.value),Q(),X()}),e(`ctrl-fracture`,`input`,e=>{V.fractureGain=Number(e.target.value),Q(),X()}),e(`ctrl-rxn-gain`,`input`,e=>{V.reactionGain=Number(e.target.value),Q(),X()}),e(`ctrl-motor-vel`,`input`,e=>{V.motorTargetVel=Number(e.target.value),Q(),X()}),e(`ctrl-em-coil`,`input`,e=>{V.emCoilCurrentA=Number(e.target.value),V.emCoilCurrentA>0&&V.emCoilRadius<=0&&(V.emCoilRadius=2.8),Q(),X()}),e(`ctrl-shock-eos`,`change`,e=>{V.shockEosGain=e.target.checked?1.6:0,X()}),e(`ctrl-cap-wet`,`change`,e=>{V.capillaryWettingGain=e.target.checked?1.5:0,X()}),e(`btn-open-law-ir`,`click`,()=>{O.open()}),e(`btn-open-studio`,`click`,()=>{let e=m(V.presetId);ze({...V,materials:V.spawnMaterialMode===`selected-only`?[V.selectedMaterial,`H2O`]:V.customMaterials.length>0?V.customMaterials:e.materials},i)}),e(`ctrl-obj-upload`,`change`,async e=>{let t=e.target?.files?.[0];if(t)try{U=J(await t.text(),{targetRadius:.72,smoothNormals:!1}),V.spawnShape=`CustomObj`,V.objectCount=Math.min(V.objectCount,36),Q(),Y()}catch(e){o&&(o.hidden=!1,o.textContent=`OBJ parse error: ${e?.message||e}`)}}),e(`ctrl-oscillate`,`change`,e=>{V.oscillate=!!e.target.checked,oe()}),e(`ctrl-z-picker`,`change`,e=>{let t=C(Math.max(1,Math.min(118,Math.trunc(Number(e.target.value)||26))));V.selectedMaterial=t.key,Le(t.key),Be(),oe(),V.spawnMaterialMode===`selected-only`&&Y()}),e(`btn-pause`,`click`,()=>{V.paused=!V.paused,Q()}),e(`btn-step`,`click`,()=>{V.paused=!0,Q(),We(1/60,!0)}),e(`btn-reset`,`click`,()=>{V.seed=V.seed+7919>>>0,oe(),Y()}),e(`btn-reset-cam`,`click`,()=>{F.yaw=.62,F.pitch=.36,ke()});let n=async e=>{oe();let t=window.location.href,n=document.getElementById(e),r=n?.textContent||``;try{await navigator.clipboard?.writeText?.(t),n&&(n.textContent=`✓ Copied`,setTimeout(()=>{n&&(n.textContent=r)},1400))}catch{n&&(n.textContent=`✓ URL Ready`,setTimeout(()=>{n&&(n.textContent=r)},1400))}};e(`btn-share-link`,`click`,()=>{n(`btn-share-link`)}),e(`btn-copy-url`,`click`,()=>{n(`btn-copy-url`)}),e(`btn-drop-selected`,`click`,()=>{V.spawnMaterialMode=`selected-only`,Q(),Y()}),e(`btn-heat-blast`,`click`,()=>{V.floorTempK=1550,V.sphereTempK=1850,V.thermalGain=42,Q(),X()}),e(`btn-cryo-blast`,`click`,()=>{V.floorTempK=120,V.sphereTempK=95,V.thermalGain=36,Q(),X()});let r=document.getElementById(`dyn-shell`);e(`btn-mobile-controls`,`click`,()=>r?.classList.toggle(`mobile-controls-open`)),e(`btn-mobile-telemetry`,`click`,()=>r?.classList.toggle(`mobile-right-open`)),e(`btn-help`,`click`,()=>{let e=document.getElementById(`dyn-help-modal`);e&&(e.hidden=!e.hidden)}),e(`btn-help-close`,`click`,()=>{let e=document.getElementById(`dyn-help-modal`);e&&(e.hidden=!0)});let s=e=>Math.max(2.8,Math.min(115,e)),c=e=>{F.dist=s(F.dist*e)};window.addEventListener(`keydown`,e=>{e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||(e.key===`+`||e.key===`=`?c(.84):e.key===`-`||e.key===`_`?c(1.19):(e.key===`l`||e.key===`L`)&&(V.mainLight=!V.mainLight,Q()))});let l=new Map,u=0,d=0,f=0,p=()=>{let e=[...l.values()];if(e.length<2)return null;let t=e[0],n=e[1];return{dist:Math.max(12,Math.hypot(n.x-t.x,n.y-t.y)),midX:.5*(t.x+n.x),midY:.5*(t.y+n.y)}};a.addEventListener(`touchstart`,e=>{e.touches.length>=2&&e.preventDefault()},{passive:!1}),a.addEventListener(`touchmove`,e=>{e.preventDefault()},{passive:!1}),a.addEventListener(`pointerdown`,e=>{l.set(e.pointerId,{x:e.clientX,y:e.clientY});try{a.setPointerCapture?.(e.pointerId)}catch{}if(l.size>=2){let e=p();e&&(u=e.dist,d=e.midX,f=e.midY),de=!0,fe=`pinch`;return}de=!0,pe=e.clientX,me=e.clientY,fe=e.shiftKey?`sphere`:e.button===2||e.altKey?`pan`:`orbit`}),a.addEventListener(`pointermove`,e=>{if(l.has(e.pointerId)&&l.set(e.pointerId,{x:e.clientX,y:e.clientY}),!de)return;if(l.size>=2){let e=p();if(e){if(u>0){let t=u/e.dist;c(Math.max(.75,Math.min(1.33,t)))}let t=e.midX-d,n=e.midY-f,r=.0014*F.dist,i=Math.cos(F.yaw),a=-Math.sin(F.yaw);F.target[0]-=i*t*r,F.target[2]-=a*t*r,F.target[1]=Math.max(.5,Math.min(K.height,F.target[1]+n*r)),u=e.dist,d=e.midX,f=e.midY}return}let t=e.clientX-pe,n=e.clientY-me;if(pe=e.clientX,me=e.clientY,fe===`orbit`)F.yaw-=t*.007,F.pitch=Math.max(.06,Math.min(1.48,F.pitch+n*.007));else if(fe===`pan`){let e=.0014*F.dist,r=Math.cos(F.yaw),i=-Math.sin(F.yaw);F.target[0]-=r*t*e,F.target[2]-=i*t*e,F.target[1]=Math.max(.5,Math.min(K.height,F.target[1]+n*e))}else if(fe===`sphere`){if(V.oscillate){V.oscillate=!1;let e=document.getElementById(`ctrl-oscillate`);e&&(e.checked=!1),oe()}let e=Math.cos(F.yaw),r=-Math.sin(F.yaw);he[0]=Math.max(-K.halfX,Math.min(K.halfX,he[0]+e*t*.04)),he[2]=Math.max(-K.halfZ,Math.min(K.halfZ,he[2]+r*t*.04)),he[1]=Math.max(V.sphereRadius*.6,Math.min(K.height-1,he[1]-n*.04))}});let h=e=>{if(l.delete(e.pointerId),l.size>=2){let e=p();e&&(u=e.dist,d=e.midX,f=e.midY);return}if(u=0,l.size===1){let[e]=l.values();pe=e.x,me=e.y,fe=`orbit`,de=!0}else de=!1};a.addEventListener(`pointerup`,h),a.addEventListener(`pointercancel`,h),a.addEventListener(`lostpointercapture`,h),a.addEventListener(`contextmenu`,e=>e.preventDefault()),a.addEventListener(`wheel`,e=>{e.preventDefault();let t=A(e);c(Math.exp(t*.0012))},{passive:!1})}function He(){let e=a.getBoundingClientRect(),t=Math.max(2,Math.floor((e.width||window.innerWidth)*v)),n=Math.max(2,Math.floor((e.height||window.innerHeight)*v));(a.width!==t||a.height!==n)&&(a.width=t,a.height=n)}window.addEventListener(`resize`,He),He();let Ue=0;async function We(e,t=!1){if(!G||Te)return;if(ue+=e,V.oscillate&&V.sphereRadius>0){let t=Math.sin(ue*1.9)*V.ampX,n=Math.cos(ue*1.35)*V.ampZ,r=Math.max(V.sphereRadius*.82,1.4+Math.sin(ue*2.8)*V.ampY);G.setRuntimeParams({spherePos:[t,r,n],sphereDt:e})}else G.setRuntimeParams({spherePos:he,sphereDt:e});Ue+=1;let n=t||Ue%6==0,r=G.particleCount>18e3,i=await G.step({dt:r?1/180:1/240,substeps:r?3:4,readTelemetry:n});n&&Re(i),He(),re.render({cameraPos:I(),cameraTarget:F.target,renderMode:V.renderMode,isLightTheme:Ee(),mainLight:V.mainLight,particleScale:1,timeSec:ue})}function Ge(e){if(Te)return;we=requestAnimationFrame(Ge);let t=Math.min(.05,Math.max(.004,(e-Se)*.001));Se=e,_e+=1,e-ve>=500&&(ge=_e*1e3/Math.max(1,e-ve),_e=0,ve=e),!V.paused&&G?We(t,!1):G&&(He(),re.render({cameraPos:I(),cameraTarget:F.target,renderMode:V.renderMode,isLightTheme:Ee(),mainLight:V.mainLight,particleScale:1,timeSec:ue}))}Ve(),Z(),Be(),Q(),Y(),await P,we=requestAnimationFrame(Ge);let Ke=Object.freeze({getState:()=>({presetId:V.presetId,params:{...V},telemetry:G?.getTelemetry()||null,gpuErrors:[...E],hardwareTier:g.tier,maxBodyCount:b,arena:{...K},cameraDist:F.dist,discoveredReactions:le,moduleRegistered:D.hasModule(`hybrid-rigid-sph-dynamics@1`),closureCount:j.list().length,closureIds:[...M]}),getTelemetry:()=>G?.getTelemetry()||null,zoomBy:e=>(F.dist=Math.max(2.8,Math.min(115,F.dist*Number(e||1))),F.dist),setPreset:e=>($(e),Ke.getState()),setParams:(e={})=>(Object.assign(V,e),Q(),X(),(e.objectCount!==void 0||e.resolution!==void 0||e.spawnShape!==void 0||e.spawnMaterialMode!==void 0||e.selectedMaterial!==void 0||e.waterBath!==void 0||e.waterBathLayers!==void 0||e.seed!==void 0)&&(Le(V.selectedMaterial),Be(),Y()),Ke.getState()),stepOnce:async(e=1)=>{for(let t=0;t<e;t+=1)await We(1/60,t===e-1);return G?.getTelemetry()||null},readSnapshot:()=>G?.readSnapshot?.()||null,getMaterialTable:()=>G?.materialTable||null,capturePng:()=>(G&&re.render({cameraPos:I(),cameraTarget:F.target,renderMode:V.renderMode,isLightTheme:Ee(),mainLight:V.mainLight,particleScale:1,timeSec:ue}),a.toDataURL(`image/png`)),dispose:()=>{Te=!0,cancelAnimationFrame(we),G?.dispose(),re.dispose(),i?.dispose?.()}});return window.__ulgDynamicsDemo=Ke,Ke}typeof document<`u`&&document.getElementById(`dyn-canvas`)&&Ct().catch(e=>{let t=document.getElementById(`dyn-error`);t&&(t.hidden=!1,t.textContent=`Initialization error: ${e?.message||e}`),console.error(`[ulg-dynamics] fatal:`,e)});
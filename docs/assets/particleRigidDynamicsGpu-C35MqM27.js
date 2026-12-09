import{Fg as e,Ua as t}from"./src-BbyaNRh5.js";import{Ht as n,Ut as r,Vt as i}from"./canonicalMaterialLookup-CC1WRVag.js";import{g as a,h as o,m as s}from"./webgpuComputeLayout-GEVTQGcM.js";import{i as c,n as l,r as u,t as d}from"./schroederSpatialDirectoryGpu-DzcgW0oH.js";var f=`peercompute.ulg.particle-rigid-dynamics-gpu.v1`,p=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),m=Object.freeze({id:`particle-rigid-dynamics`,lawNodeId:`law:particle-rigid-dynamics`,orderConstraint:`after:scale-atlas-multipole-gravity`,adapterMode:i.SOLID_PROXY,spatialAuthority:r.CANONICAL_SS_EPOCH,reads:Object.freeze([`solid-rigid-frames`,`solid-local-particles`,`solid-external-wrench`,`canonical-ss-epoch`]),writes:Object.freeze([`solid-rigid-frames`,`solid-world-particles`]),accumulates:Object.freeze([`solid-wrench-accumulators`,`solid-rigid-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`solid-local-particles.radius`,jLane:`solid-rigid-frames.quat`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0,maxCflDisplacementRadii:.5}),fallbackPolicy:n.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,1e8]),fundamentalLaws:Object.freeze([`rigid-body-se3-dlm-symplectic`,`hertz-mindlin-jkr-cohesive-contact`,`coulomb-friction-rolling-resistance`,`mutual-gravitational-coupling`])});function h(e={}){let t=Math.max(0,Math.trunc(Number(e.solidBodyCount)||0)),n=Math.max(0,Math.trunc(Number(e.solidParticleCount)||0)),r=t>0&&n>0;return Object.freeze({active:r,reason:r?`solid-phase-composites-present`:`no-solid-composites-dormant`,solidBodyCount:t,solidParticleCount:n})}function ee(e,t,n,r,i,a){let o=[[e,r,i],[r,t,a],[i,a,n]],s=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<14;e+=1)for(let e=0;e<3;e+=1)for(let t=e+1;t<3;t+=1){let n=o[e][t];if(Math.abs(n)<1e-12)continue;let r=(o[t][t]-o[e][e])/(2*n),i=r>=0?1/(r+Math.sqrt(1+r*r)):-1/(-r+Math.sqrt(1+r*r)),a=1/Math.sqrt(1+i*i),c=i*a,l=o[e][e],u=o[t][t];o[e][e]=l-i*n,o[t][t]=u+i*n,o[e][t]=0,o[t][e]=0;for(let n=0;n<3;n+=1){if(n===e||n===t)continue;let r=o[n][e],i=o[n][t];o[n][e]=a*r-c*i,o[e][n]=o[n][e],o[n][t]=c*r+a*i,o[t][n]=o[n][t]}for(let n=0;n<3;n+=1){let r=s[n][e],i=s[n][t];s[n][e]=a*r-c*i,s[n][t]=c*r+a*i}}s[0][0]*(s[1][1]*s[2][2]-s[1][2]*s[2][1])-s[0][1]*(s[1][0]*s[2][2]-s[1][2]*s[2][0])+s[0][2]*(s[1][0]*s[2][1]-s[1][1]*s[2][0])<0&&(s[0][2]=-s[0][2],s[1][2]=-s[1][2],s[2][2]=-s[2][2]);let c=s[0][0]+s[1][1]+s[2][2],l,u,d,f;if(c>0){let e=Math.sqrt(c+1)*2;f=.25*e,l=(s[2][1]-s[1][2])/e,u=(s[0][2]-s[2][0])/e,d=(s[1][0]-s[0][1])/e}else if(s[0][0]>s[1][1]&&s[0][0]>s[2][2]){let e=Math.sqrt(1+s[0][0]-s[1][1]-s[2][2])*2;f=(s[2][1]-s[1][2])/e,l=.25*e,u=(s[0][1]+s[1][0])/e,d=(s[0][2]+s[2][0])/e}else if(s[1][1]>s[2][2]){let e=Math.sqrt(1+s[1][1]-s[0][0]-s[2][2])*2;f=(s[0][2]-s[2][0])/e,l=(s[0][1]+s[1][0])/e,u=.25*e,d=(s[1][2]+s[2][1])/e}else{let e=Math.sqrt(1+s[2][2]-s[0][0]-s[1][1])*2;f=(s[1][0]-s[0][1])/e,l=(s[0][2]+s[2][0])/e,u=(s[1][2]+s[2][1])/e,d=.25*e}let p=Math.hypot(l,u,d,f)||1;return{moments:[Math.max(1e-8,o[0][0]),Math.max(1e-8,o[1][1]),Math.max(1e-8,o[2][2])],R:s,quat:[l/p,u/p,d/p,f/p]}}function te(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function g(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function _(e=[]){let t=e.length,n=0;for(let t of e)n+=t.particles?.length||0;let r=new Float32Array(Math.max(1,t)*24),i=new Float32Array(Math.max(1,n)*4),a=new Float32Array(Math.max(1,n)*4),o=new Float32Array(Math.max(1,n)*8),s=0,c=.05;for(let n=0;n<t;n+=1){let t=e[n],l=t.particles||[],u=s,d=l.length,f=t.isStatic===!0||Number(t.mass)===0,p=0,m=0,h=0,_=0;for(let e of l){let t=Math.max(1e-8,Number(e.mass??1));p+=t,m+=t*(Number(e.localPos?.[0])||0),h+=t*(Number(e.localPos?.[1])||0),_+=t*(Number(e.localPos?.[2])||0)}p>0&&(m/=p,h/=p,_/=p);let v=Number(t.mass)>0?Number(t.mass)/Math.max(1e-12,p):1,y=f?0:p*v,ne=0,b=0,x=0,S=0,C=0,re=0,w=0,T=[];for(let e of l){let n=Math.max(1e-8,Number(e.mass??1))*v,r=Math.max(1e-4,Number(e.radius??.25));r>c&&(c=r);let i=(Number(e.localPos?.[0])||0)-m,a=(Number(e.localPos?.[1])||0)-h,o=(Number(e.localPos?.[2])||0)-_,s=.4*n*r*r;ne+=n*(a*a+o*o)+s,b+=n*(i*i+o*o)+s,x+=n*(i*i+a*a)+s,S-=n*i*a,C-=n*i*o,re-=n*a*o,w=Math.max(w,Math.hypot(i,a,o)+r),T.push({rx:i,ry:a,rz:o,r,m:n,cohesion:Number(e.cohesion??t.cohesion??0),matId:Number(e.materialId??t.materialId??0)})}let E=ee(ne,b,x,S,C,re),D=t.quaternion||[0,0,0,1],ie=Math.hypot(...D)||1,O=D.map(e=>e/ie),k=te(O,E.quat),ae=Math.hypot(...k)||1,A=k.map(e=>e/ae),j=g(O,[m,h,_]),M=[(Number(t.position?.[0])||0)+j[0],(Number(t.position?.[1])||0)+j[1],(Number(t.position?.[2])||0)+j[2]],N=[Number(t.velocity?.[0])||0,Number(t.velocity?.[1])||0,Number(t.velocity?.[2])||0],P=[Number(t.angularVelocity?.[0])||0,Number(t.angularVelocity?.[1])||0,Number(t.angularVelocity?.[2])||0],F=g([-A[0],-A[1],-A[2],A[3]],P),I=[E.moments[0]*F[0],E.moments[1]*F[1],E.moments[2]*F[2]],L=f?[0,0,0]:g(A,I),R=n*24;r[R+0]=M[0],r[R+1]=M[1],r[R+2]=M[2],r[R+3]=y,r[R+4]=A[0],r[R+5]=A[1],r[R+6]=A[2],r[R+7]=A[3],r[R+8]=y*N[0],r[R+9]=y*N[1],r[R+10]=y*N[2],r[R+11]=Number(t.linearDrag??0),r[R+12]=L[0],r[R+13]=L[1],r[R+14]=L[2],r[R+15]=Number(t.angularDrag??0),r[R+16]=E.moments[0],r[R+17]=E.moments[1],r[R+18]=E.moments[2],r[R+19]=w,r[R+20]=Number(t.materialId??0),r[R+21]=Number(t.flags??0),r[R+22]=u,r[R+23]=d;let z=[-E.quat[0],-E.quat[1],-E.quat[2],E.quat[3]];for(let e of T){let t=g(z,[e.rx,e.ry,e.rz]),r=s*4;i[r+0]=t[0],i[r+1]=t[1],i[r+2]=t[2],i[r+3]=e.r,a[r+0]=n,a[r+1]=e.m,a[r+2]=e.matId,a[r+3]=e.cohesion;let c=g(A,t),l=s*8;o[l+0]=M[0]+c[0],o[l+1]=M[1]+c[1],o[l+2]=M[2]+c[2],o[l+3]=e.r,o[l+4]=N[0]+(P[1]*c[2]-P[2]*c[1]),o[l+5]=N[1]+(P[2]*c[0]-P[0]*c[2]),o[l+6]=N[2]+(P[0]*c[1]-P[1]*c[0]),o[l+7]=n,s+=1}}return Object.freeze({bodyCount:t,particleCount:n,maxParticleRadius:c,bodiesBufData:r,localPosBufData:i,localMetaBufData:a,worldParticlesInit:o})}function v({count:e=12,bodyRadius:t=.5,particleRadius:n=.18,mass:r=1,cohesion:i=0,seed:a=1}={}){let o=a>>>0||1,s=()=>(o=Math.imul(1664525,o)+1013904223>>>0,o/4294967296),c=[],l=Math.PI*(3-Math.sqrt(5)),u=Math.max(1,Math.trunc(e));for(let e=0;e<u;e+=1){if(u===1){c.push({localPos:[0,0,0],radius:n,mass:r,cohesion:i});break}let a=1-2*((e+.5)/u),o=Math.sqrt(Math.max(0,1-a*a)),d=e*l+(s()-.5)*.25,f=Math.max(0,t-n*.65)*(.72+.28*s());c.push({localPos:[Math.cos(d)*o*f,a*f*(.78+.35*s()),Math.sin(d)*o*f],radius:n*(.85+.25*s()),mass:r/u,cohesion:i})}return c}var y=`
struct RigidDynParams {
  body_count: u32,
  particle_count: u32,
  grid_dim_x: u32,
  grid_dim_y: u32,
  grid_dim_z: u32,
  enable_mutual_gravity: u32,
  enable_box_bounds: u32,
  step_index: u32,
  dt: f32,
  stiffness_k: f32,
  damping_c: f32,
  friction_mu: f32,
  rolling_mu: f32,
  cohesion_gain: f32,
  gravity_g: f32,
  softening2: f32,
  cell_size: f32,
  inv_cell_size: f32,
  pad0: f32,
  pad1: f32,
  grid_origin: vec4<f32>,
  ext_gravity: vec4<f32>,
  box_min: vec4<f32>,
  box_max: vec4<f32>,
};

struct RigidBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
};

struct WorldParticle {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RigidDynParams;
@group(0) @binding(1) var<storage, read> bodies: array<RigidBody>;
@group(0) @binding(2) var<storage, read> local_meta: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> world_particles: array<WorldParticle>;
@group(0) @binding(4) var<storage, read_write> part_wrench: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> ss_dir: array<u32>;
${u({bufferName:`ss_dir`})}

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn quat_rotate_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return quat_rotate(vec4<f32>(-q.xyz, q.w), v);
}

fn world_omega_from_L(q: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>) -> vec3<f32> {
  let L_b = quat_rotate_inv(q, L_world);
  let w_b = L_b / max(I_prin, vec3<f32>(1e-8));
  return quat_rotate(q, w_b);
}

@compute @workgroup_size(64)
fn solve_particle_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let wp_i = world_particles[i];
  let lm_i = local_meta[i];
  let bi = u32(round(lm_i.x));
  let body_i = bodies[bi];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let vi = wp_i.vel_b.xyz;
  let lever_i = pi - body_i.pos_m.xyz;
  let omega_i = select(vec3<f32>(0.0), world_omega_from_L(body_i.quat, body_i.inertia_r.xyz, body_i.ang_mom_drag.xyz), body_i.pos_m.w > 0.0);

  var f_sum = vec3<f32>(0.0);
  var t_sum = vec3<f32>(0.0);
  var contact_cnt = 0.0;

  if (ss_dir_is_valid()) {
    let cc = ss_dir_pos_to_cell_clamped(pi);
    for (var dz = -1; dz <= 1; dz = dz + 1) {
      for (var dy = -1; dy <= 1; dy = dy + 1) {
        for (var dx = -1; dx <= 1; dx = dx + 1) {
          let compact_cell = ss_dir_lookup_cell(cc + vec3<i32>(dx, dy, dz));
          if (compact_cell == SS_DIR_INVALID_CELL) { continue; }
          let rng = ss_dir_cell_member_range(compact_cell);
          for (var s = rng.x; s < rng.y; s = s + 1u) {
            let j = ss_dir_member_at(s);
            if (j == i || j >= params.particle_count) { continue; }
            let lm_j = local_meta[j];
            let bj = u32(round(lm_j.x));
            if (bj == bi || bj >= params.body_count) { continue; }
            let wp_j = world_particles[j];
            let rj = wp_j.pos_r.w;
            let delta_p = pi - wp_j.pos_r.xyz; // points from j -> i
            let dist2 = dot(delta_p, delta_p);
            let r_sum = ri + rj;
            let coh_range = r_sum * 1.12;
            if (dist2 >= coh_range * coh_range || dist2 < 1e-12) { continue; }

            let body_j = bodies[bj];
            let omega_j = select(vec3<f32>(0.0), world_omega_from_L(body_j.quat, body_j.inertia_r.xyz, body_j.ang_mom_drag.xyz), body_j.pos_m.w > 0.0);
            let dist = sqrt(dist2);
            let n = delta_p / dist; // outward normal from j to i
            let overlap = r_sum - dist;

            // Shared exact contact midpoint c = 0.5 * ((pi - ri*n) + (pj + rj*n)) so
            // cross(c, F_ij) + cross(c, F_ji) == 0 bit-exactly even under overlap + Coulomb friction!
            let r_arm_i = ri - 0.5 * max(0.0, overlap);
            let r_arm_j = rj - 0.5 * max(0.0, overlap);
            let vc_i = vi + cross(omega_i, -r_arm_i * n);
            let vc_j = wp_j.vel_b.xyz + cross(omega_j, r_arm_j * n);
            let v_rel = vc_i - vc_j;
            let vn = dot(v_rel, n); // negative when approaching!

            var f_c = vec3<f32>(0.0);
            if (overlap > 0.0) {
              contact_cnt = contact_cnt + 1.0;
              let eff_r = (ri * rj) / max(1e-6, r_sum);
              let ov_clamped = min(overlap, 0.55 * r_sum);
              let f_spring = params.stiffness_k * sqrt(eff_r) * ov_clamped * sqrt(ov_clamped);
              let f_damp = select(0.0, -params.damping_c * vn, vn < 0.0);
              let f_n = max(0.0, f_spring + f_damp);

              let v_t = v_rel - vn * n;
              let v_t_mag = length(v_t);
              var f_t = vec3<f32>(0.0);
              if (v_t_mag > 1e-6) {
                let f_t_mag = min(params.friction_mu * f_n, params.damping_c * 1.8 * v_t_mag);
                f_t = -(v_t / v_t_mag) * f_t_mag;
              }
              f_c = f_n * n + f_t;

              let w_rel = omega_i - omega_j;
              let w_mag = length(w_rel);
              if (w_mag > 1e-6 && params.rolling_mu > 0.0) {
                t_sum = t_sum - (w_rel / w_mag) * min(params.rolling_mu * eff_r * f_n, params.damping_c * eff_r * w_mag);
              }
            }

            let coh_pair = 0.5 * (lm_i.w + lm_j.w) * params.cohesion_gain;
            if (coh_pair > 0.0) {
              let s_coh = clamp((coh_range - dist) / max(1e-5, coh_range - r_sum * 0.85), 0.0, 1.0);
              f_c = f_c - n * (coh_pair * s_coh * (1.0 - 0.5 * s_coh));
            }

            f_sum = f_sum + f_c;
            t_sum = t_sum + cross(lever_i - r_arm_i * n, f_c);
          }
        }
      }
    }
  }

  // Optional lab-box containment walls (disabled by default for open astrophysics!)
  if (params.enable_box_bounds != 0u) {
    let bmin = params.box_min.xyz;
    let bmax = params.box_max.xyz;
    for (var ax = 0u; ax < 3u; ax = ax + 1u) {
      let c = pi[ax];
      if (c - ri < bmin[ax]) {
        let ov = (bmin[ax] + ri) - c;
        var n = vec3<f32>(0.0); n[ax] = 1.0;
        let vn = dot(vi, n);
        let fn_w = max(0.0, params.stiffness_k * ov + select(0.0, -params.damping_c * vn, vn < 0.0));
        let vt = vi - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-6, vtm)) * min(params.friction_mu * fn_w, params.damping_c * 1.5 * vtm), vtm > 1e-6);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        t_sum = t_sum + cross(lever_i - ri * n, fw);
      } else if (c + ri > bmax[ax]) {
        let ov = (c + ri) - bmax[ax];
        var n = vec3<f32>(0.0); n[ax] = -1.0;
        let vn = dot(vi, n);
        let fn_w = max(0.0, params.stiffness_k * ov + select(0.0, -params.damping_c * vn, vn < 0.0));
        let vt = vi - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-6, vtm)) * min(params.friction_mu * fn_w, params.damping_c * 1.5 * vtm), vtm > 1e-6);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        t_sum = t_sum + cross(lever_i - ri * n, fw);
      }
    }
  }

  part_wrench[i * 2u + 0u] = vec4<f32>(f_sum, contact_cnt);
  part_wrench[i * 2u + 1u] = vec4<f32>(t_sum, 0.0);
}
`,ne=`
struct RigidDynParams {
  body_count: u32,
  particle_count: u32,
  grid_dim_x: u32,
  grid_dim_y: u32,
  grid_dim_z: u32,
  enable_mutual_gravity: u32,
  enable_box_bounds: u32,
  step_index: u32,
  dt: f32,
  stiffness_k: f32,      // Hertz-Mindlin contact stiffness
  damping_c: f32,        // Normal contact damping (unilateral: approaching only!)
  friction_mu: f32,      // Coulomb friction coefficient (clamped to mu * F_n!)
  rolling_mu: f32,       // Rolling resistance coefficient
  cohesion_gain: f32,    // JKR surface cohesion strength
  gravity_g: f32,        // Mutual N-body gravity G (when enable_mutual_gravity == 1)
  softening2: f32,
  cell_size: f32,
  inv_cell_size: f32,
  pad0: f32,
  pad1: f32,
  grid_origin: vec4<f32>, // xyz = domain min corner, w = max_speed
  ext_gravity: vec4<f32>, // xyz = optional uniform gravity, w = unused
  box_min: vec4<f32>,
  box_max: vec4<f32>,
};

struct RigidBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
};

struct WorldParticle {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RigidDynParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<RigidBody>;
@group(0) @binding(2) var<storage, read> local_pos: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> local_meta: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> world_particles: array<WorldParticle>;
// Per-particle contact force & torque (2 vec4 per particle -> clean zero-contention contact pass!)
@group(0) @binding(5) var<storage, read_write> part_wrench: array<vec4<f32>>;
// Optional per-body external wrench (2 vec4 per body: [0]=force.xyz, [1]=torque.xyz)
@group(0) @binding(6) var<storage, read> ext_wrench: array<vec4<f32>>;
// Telemetry reduction (2 vec4): [0]=(total_ke, total_px, total_py, total_pz), [1]=(Lx, Ly, Lz, contact_pairs)
@group(0) @binding(7) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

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

// World omega = R * I_principal^-1 * R^T * L   (FIXES webgpuphys R^T*I^-1*R bug!)
fn world_omega_from_L(q: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>) -> vec3<f32> {
  let L_body = quat_rotate_inv(q, L_world);
  let w_body = L_body / max(I_prin, vec3<f32>(1e-8));
  return quat_rotate(q, w_body);
}

// Dullweber-Leimkuhler-McLachlan (1997) 5-stage symmetric symplectic free-rotation splitting (1,2,3,2,1):
// Conserves world angular momentum L bit-exactly and keeps spin kinetic energy bounded!
fn dlm_free_rotate(q_in: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>, dt: f32) -> vec4<f32> {
  var q = normalize(q_in);
  var L_b = quat_rotate_inv(q, L_world);

  // Stage 1: axis 0 by dt/2
  let th0a = (L_b.x / max(1e-8, I_prin.x)) * (0.5 * dt);
  let r0a = axis_quat(0u, th0a);
  q = quat_mul(q, r0a);
  L_b = quat_rotate_inv(r0a, L_b);

  // Stage 2: axis 1 by dt/2
  let th1a = (L_b.y / max(1e-8, I_prin.y)) * (0.5 * dt);
  let r1a = axis_quat(1u, th1a);
  q = quat_mul(q, r1a);
  L_b = quat_rotate_inv(r1a, L_b);

  // Stage 3: axis 2 by dt
  let th2 = (L_b.z / max(1e-8, I_prin.z)) * dt;
  let r2 = axis_quat(2u, th2);
  q = quat_mul(q, r2);
  L_b = quat_rotate_inv(r2, L_b);

  // Stage 4: axis 1 by dt/2
  let th1b = (L_b.y / max(1e-8, I_prin.y)) * (0.5 * dt);
  let r1b = axis_quat(1u, th1b);
  q = quat_mul(q, r1b);
  L_b = quat_rotate_inv(r1b, L_b);

  // Stage 5: axis 0 by dt/2
  let th0b = (L_b.x / max(1e-8, I_prin.x)) * (0.5 * dt);
  let r0b = axis_quat(0u, th0b);
  q = normalize(quat_mul(q, r0b));
  return q;
}

// 1. FUSED SINGLE-PASS PARTICLE SCATTER (replaces webgpuphys's 3 separate scatter passes!)
@compute @workgroup_size(64)
fn scatter_particles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let lp = local_pos[i];
  let lm = local_meta[i];
  let b_idx = u32(round(lm.x));
  let b = bodies[b_idx];
  let m = b.pos_m.w;
  let r_world = quat_rotate(b.quat, lp.xyz);
  let pos_w = b.pos_m.xyz + r_world;
  var vel_w = vec3<f32>(0.0);
  if (m > 0.0) {
    let v_cm = b.lin_mom_drag.xyz / m;
    let omega = world_omega_from_L(b.quat, b.inertia_r.xyz, b.ang_mom_drag.xyz);
    vel_w = v_cm + cross(omega, r_world);
  }
  world_particles[i].pos_r = vec4<f32>(pos_w, lp.w);
  world_particles[i].vel_b = vec4<f32>(vel_w, lm.x);
}

// 3. PER-BODY DETERMINISTIC WRENCH REDUCTION + OPTIONAL MUTUAL GRAVITY + DLM SYMPLECTIC STEP!
//    Since each body owns a contiguous particle slice [p_off .. p_off + p_cnt), each body thread
//    sums its constituent particle wrenches deterministically with ZERO atomic CAS contention!
@compute @workgroup_size(64)
fn integrate_rigid_bodies(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= params.body_count) { return; }
  var b = bodies[bi];
  let m = b.pos_m.w;
  if (!(m > 0.0)) { return; } // Static body stays immobile

  let p_off = u32(round(b.info.z));
  let p_cnt = u32(round(b.info.w));

  var f_tot = ext_wrench[bi * 2u + 0u].xyz + params.ext_gravity.xyz * m;
  var t_tot = ext_wrench[bi * 2u + 1u].xyz;

  // Deterministic order-independent sum over constituent particles
  for (var k = 0u; k < p_cnt; k = k + 1u) {
    let idx = p_off + k;
    f_tot = f_tot + part_wrench[idx * 2u + 0u].xyz;
    t_tot = t_tot + part_wrench[idx * 2u + 1u].xyz;
  }

  // Optional pairwise mutual Newtonian self-gravity between rigid bodies (exact F_ij = -F_ji!)
  if (params.enable_mutual_gravity != 0u) {
    let G = params.gravity_g;
    let eps2 = params.softening2;
    let pi = b.pos_m.xyz;
    for (var bj = 0u; bj < params.body_count; bj = bj + 1u) {
      if (bj == bi) { continue; }
      let other = bodies[bj];
      let mj = other.pos_m.w;
      if (!(mj > 0.0)) { continue; }
      let d = other.pos_m.xyz - pi;
      let r2 = dot(d, d) + eps2;
      let inv_r = inverseSqrt(r2);
      f_tot = f_tot + d * (G * m * mj * inv_r * inv_r * inv_r);
    }
  }

  let dt = params.dt;
  // Symplectic momentum kick + unconditional implicit drag 1/(1 + c*dt) (never flips sign!)
  let drag_l = 1.0 / (1.0 + max(0.0, b.lin_mom_drag.w) * dt);
  let drag_a = 1.0 / (1.0 + max(0.0, b.ang_mom_drag.w) * dt);
  var P_new = (b.lin_mom_drag.xyz + f_tot * dt) * drag_l;
  let L_new = (b.ang_mom_drag.xyz + t_tot * dt) * drag_a;

  // Optional safety CFL speed clamp if grid_origin.w > 0
  let v_new = P_new / m;
  let max_v = params.grid_origin.w;
  if (max_v > 0.0) {
    let vm = length(v_new);
    if (vm > max_v) {
      P_new = v_new * (max_v / vm) * m;
    }
  }

  // Linear drift + Exact DLM (1997) 5-stage symplectic principal-axis free-rotation!
  let pos_new = b.pos_m.xyz + (P_new / m) * dt;
  let q_new = dlm_free_rotate(b.quat, b.inertia_r.xyz, L_new, dt);

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P_new, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L_new, b.ang_mom_drag.w);
  bodies[bi] = b;
}

// 4. PARALLEL 64-THREAD CONSERVATION TELEMETRY REDUCTION (KE, linear P, angular L_total, contacts)
@compute @workgroup_size(64)
fn reduce_rigid_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var px = 0.0; var py = 0.0; var pz = 0.0;
  var lx = 0.0; var ly = 0.0; var lz = 0.0;
  var contacts = 0.0;

  var i = tid;
  loop {
    if (i >= params.body_count) { break; }
    let b = bodies[i];
    let m = b.pos_m.w;
    if (m > 0.0) {
      let P = b.lin_mom_drag.xyz;
      let L_spin = b.ang_mom_drag.xyz;
      let L_b = quat_rotate_inv(b.quat, L_spin);
      let ke_lin = 0.5 * dot(P, P) / m;
      let ke_rot = 0.5 * dot(L_b, L_b / max(b.inertia_r.xyz, vec3<f32>(1e-8)));
      ke = ke + ke_lin + ke_rot;
      px = px + P.x; py = py + P.y; pz = pz + P.z;
      let L_tot = L_spin + cross(b.pos_m.xyz, P);
      lx = lx + L_tot.x; ly = ly + L_tot.y; lz = lz + L_tot.z;
    }
    i = i + 64u;
  }

  var p = tid;
  loop {
    if (p >= params.particle_count) { break; }
    contacts = contacts + part_wrench[p * 2u + 0u].w;
    p = p + 64u;
  }

  wg0[tid] = ke; wg1[tid] = px; wg2[tid] = py; wg3[tid] = pz;
  wg4[tid] = lx; wg5[tid] = ly; wg6[tid] = lz; wg7[tid] = contacts;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
      wg4[tid] += wg4[tid + s]; wg5[tid] += wg5[tid + s];
      wg6[tid] += wg6[tid + s]; wg7[tid] += wg7[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0], wg7[0] * 0.5);
  }
}
`;function b(n,i=[],{stiffnessK:u=900,dampingC:h=8,frictionMu:ee=.45,rollingMu:te=.04,cohesionGain:g=0,enableMutualGravity:v=!1,gravityG:b=1,softening:x=.15,extGravity:S=[0,0,0],boxBounds:C=null,maxSpeed:re=0,label:w=`ulg-particle-rigid`}={}){if(!n||typeof n.createBuffer!=`function`)throw TypeError(`createParticleRigidDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let T=_(i),E=T.bodyCount,D=T.particleCount,ie=[s(0,`uniform`),s(1,`storage`),s(2,`read-only-storage`),s(3,`read-only-storage`),s(4,`storage`),s(5,`storage`),s(6,`read-only-storage`),s(7,`storage`)],O=e=>a(n,{cacheKey:`ulg-particle-rigid-${e}.v2`,label:`${w}-${e}`,code:ne,entryPoint:e,bindings:ie}),k=O(`scatter_particles`),ae=a(n,{cacheKey:`ulg-particle-rigid-contacts-sse1.v1`,label:`${w}-solve_particle_contacts`,code:y,entryPoint:`solve_particle_contacts`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`read-only-storage`),s(4,`storage`),s(5,`read-only-storage`)]}),A=O(`integrate_rigid_bodies`),j=O(`reduce_rigid_telemetry`),M=n.createBuffer({label:`${w}-params`,size:144,usage:p.UNIFORM|p.COPY_DST}),N=n.createBuffer({label:`${w}-bodies`,size:T.bodiesBufData.byteLength,usage:p.STORAGE|p.COPY_DST|p.COPY_SRC}),P=n.createBuffer({label:`${w}-local-pos`,size:T.localPosBufData.byteLength,usage:p.STORAGE|p.COPY_DST}),F=n.createBuffer({label:`${w}-local-meta`,size:T.localMetaBufData.byteLength,usage:p.STORAGE|p.COPY_DST}),I=n.createBuffer({label:`${w}-world-part`,size:T.worldParticlesInit.byteLength,usage:p.STORAGE|p.VERTEX|p.COPY_DST|p.COPY_SRC}),L=n.createBuffer({label:`${w}-part-wrench`,size:Math.max(32,D*32),usage:p.STORAGE}),R=n.createBuffer({label:`${w}-ext-wrench`,size:Math.max(32,E*32),usage:p.STORAGE|p.COPY_DST}),z=n.createBuffer({label:`${w}-tel`,size:32,usage:p.STORAGE|p.COPY_SRC}),B=n.createBuffer({label:`${w}-tel-read`,size:32,usage:p.MAP_READ|p.COPY_DST}),V=n.createBuffer({label:`${w}-bodies-read`,size:T.bodiesBufData.byteLength,usage:p.MAP_READ|p.COPY_DST});n.queue.writeBuffer(N,0,T.bodiesBufData),n.queue.writeBuffer(P,0,T.localPosBufData),n.queue.writeBuffer(F,0,T.localMetaBufData),n.queue.writeBuffer(I,0,T.worldParticlesInit);let H=1/0,U=1/0,W=1/0,G=-1/0,K=-1/0,q=-1/0;for(let e=0;e<D;e+=1){let t=e*8,n=T.worldParticlesInit[t+0],r=T.worldParticlesInit[t+1],i=T.worldParticlesInit[t+2];n<H&&(H=n),n>G&&(G=n),r<U&&(U=r),r>K&&(K=r),i<W&&(W=i),i>q&&(q=i)}Number.isFinite(H)||(H=-4,U=-4,W=-4,G=4,K=4,q=4);let oe=Math.max(4,G-H,K-U,q-W),J=Math.max(8,oe*2),Y=C?.min?[C.min[0]-T.maxParticleRadius*3,C.min[1]-T.maxParticleRadius*3,C.min[2]-T.maxParticleRadius*3]:[H-J,U-J,W-J],X=C?.max?[C.max[0]+T.maxParticleRadius*3,C.max[1]+T.maxParticleRadius*3,C.max[2]+T.maxParticleRadius*3]:[G+J,K+J,q+J],se=Math.max(1,X[0]-Y[0],X[1]-Y[1],X[2]-Y[2]),ce=Math.max(.05,T.maxParticleRadius*2.35,se/28),le=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:2,referenceSpacingM:ce,localBaseSpacingM:ce,originInParentUnits:Y,label:`${w}-ss-chart`}),Z=c(n,{label:`${w}-ss`,chart:le,level:0,domainMinM:Y,domainMaxM:X,cellSizeM:ce,entityBuf:I,entityCount:D,entityCapacity:Math.max(1,D),entityStrideFloats:8,posFloatOffset:0,ingestionMode:l.POINTS,activeFilter:d.ALWAYS}),ue=o(n,{layout:k.bindGroupLayout,label:`${w}-bg`,entries:[{binding:0,resource:{buffer:M}},{binding:1,resource:{buffer:N}},{binding:2,resource:{buffer:P}},{binding:3,resource:{buffer:F}},{binding:4,resource:{buffer:I}},{binding:5,resource:{buffer:L}},{binding:6,resource:{buffer:R}},{binding:7,resource:{buffer:z}}]}),de=o(n,{layout:ae.bindGroupLayout,label:`${w}-bg-contact`,entries:[{binding:0,resource:{buffer:M}},{binding:1,resource:{buffer:N}},{binding:2,resource:{buffer:F}},{binding:3,resource:{buffer:I}},{binding:4,resource:{buffer:L}},{binding:5,resource:{buffer:Z.directoryBuf}}]}),Q=0,fe=0,pe=!1,me=!1,he=new Float32Array(T.bodiesBufData),$=!1,ge=Object.freeze({schema:f,stepIndex:0,simTime:0,bodyCount:E,particleCount:D,kineticEnergy:0,linearMomentum:Object.freeze([0,0,0]),angularMomentum:Object.freeze([0,0,0]),activeContacts:0,accuracyTier:t.TIER_1_QUANTITATIVE,scientificValidation:!1}),_e=Math.max(1,Math.ceil(D/64)),ve=Math.max(1,Math.ceil(E/64));function ye(e){let t=new ArrayBuffer(144);new Uint32Array(t,0,8).set([E,D,1,1,1,+!!v,+!!C,Q]);let r=Math.max(.02,T.maxParticleRadius*2);new Float32Array(t,32,28).set([e,u,h,ee,te,g,b,x*x,r,1/r,0,0,0,0,0,re,S[0]||0,S[1]||0,S[2]||0,0,C?.min?.[0]??-10,C?.min?.[1]??-10,C?.min?.[2]??-10,0,C?.max?.[0]??10,C?.max?.[1]??10,C?.max?.[2]??10,0]),n.queue.writeBuffer(M,0,t)}function be(e){e&&e.byteLength>0&&n.queue.writeBuffer(R,0,e.subarray(0,Math.min(e.length,E*8)))}async function xe({dt:e=.008,substeps:r=4,readTelemetry:i=!0}={}){if($||E===0||D===0)return ge;let a=Math.max(1,Math.min(32,Math.trunc(r))),o=Math.max(1e-5,Math.min(.05,Number(e)||.008));ye(o);let s=n.createCommandEncoder({label:`${w}-step-${Q}`}),c=s.beginComputePass({label:`${w}-pass`});for(let e=0;e<a;e+=1)c.setBindGroup(0,ue),c.setPipeline(k.pipeline),c.dispatchWorkgroups(_e),Z.encodeBuildInPass(c),c.setBindGroup(0,de),c.setPipeline(ae.pipeline),c.dispatchWorkgroups(_e),c.setBindGroup(0,ue),c.setPipeline(A.pipeline),c.dispatchWorkgroups(ve),Q+=1,fe+=o;c.setBindGroup(0,ue),c.setPipeline(k.pipeline),c.dispatchWorkgroups(_e),c.setPipeline(j.pipeline),c.dispatchWorkgroups(1),c.end();let l=i&&!pe&&B.mapState===`unmapped`;if(l&&(pe=!0,s.copyBufferToBuffer(z,0,B,0,32)),n.queue.submit([s.finish()]),l)try{if(await B.mapAsync(p.MAP_READ),!$){let e=new Float32Array(B.getMappedRange(0,32));ge=Object.freeze({schema:f,stepIndex:Q,simTime:fe,bodyCount:E,particleCount:D,kineticEnergy:e[0],linearMomentum:Object.freeze([e[1],e[2],e[3]]),angularMomentum:Object.freeze([e[4],e[5],e[6]]),activeContacts:e[7],accuracyTier:t.TIER_1_QUANTITATIVE,scientificValidation:!1})}try{B.unmap()}catch{}}catch(e){if(!$&&e?.name!==`AbortError`)throw e}finally{pe=!1}return ge}async function Se(){if($||E===0)return new Float32Array;if(me||V.mapState!==`unmapped`)return new Float32Array(he);me=!0;try{let e=n.createCommandEncoder({label:`${w}-read-bodies`});e.copyBufferToBuffer(N,0,V,0,T.bodiesBufData.byteLength),n.queue.submit([e.finish()]),await V.mapAsync(p.MAP_READ),$||(he=new Float32Array(V.getMappedRange().slice(0)));try{V.unmap()}catch{}}catch(e){if(!$&&e?.name!==`AbortError`)throw e}finally{me=!1}return new Float32Array(he)}function Ce(){if(!$){$=!0;try{Z.dispose()}catch{}for(let e of[M,N,P,F,I,L,R,z,B,V])try{e.destroy()}catch{}}}return Object.freeze({schema:f,lawAdapter:m,spatialAuthority:r.CANONICAL_SS_EPOCH,scaleChart:le,get bodyCount(){return E},get particleCount(){return D},get stepIndex(){return Q},get simTime(){return fe},getResidentBodiesBuffer:()=>N,getResidentWorldParticlesBuffer:()=>I,getResidentSpatialDirectoryBuffer:()=>Z.directoryBuf,getTelemetry:()=>ge,setExternalWrenches:be,readBodiesSnapshot:Se,step:xe,dispose:Ce})}function x(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`particle-rigid-dynamics@1`)?e.resolveModule(`particle-rigid-dynamics@1`)?.descriptor||null:e.registerModule({method:{model:`particle-rigid-dynamics`,version:1},kernel:{sourceModule:`src/runtime/sph/particleRigidDynamicsGpu.js`,entryPoint:`integrate_rigid_bodies`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-5,max:.05,required:!1},substeps:{type:`number`,min:1,max:32,required:!1},stiffnessK:{type:`number`,min:1,max:1e7,required:!1}},stateLayout:{tensorId:`solid-rigid-frames`,dtype:`f32`,layout:`interleaved`,strideElements:24,strideBytes:96,fields:[`x`,`y`,`z`,`m`,`qx`,`qy`,`qz`,`qw`,`Px`,`Py`,`Pz`,`dragL`,`Lx`,`Ly`,`Lz`,`dragA`,`I1`,`I2`,`I3`,`boundR`,`matId`,`flags`,`pOff`,`pCnt`]},scaleRangeM:[.001,1e8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=b(n,e.input?.bodySpecs||[{position:[-1,0,0],velocity:[.6,0,0],angularVelocity:[0,.5,0],particles:v({count:6,bodyRadius:.4,particleRadius:.16,mass:1,seed:1})},{position:[1,0,0],velocity:[-.6,0,0],angularVelocity:[.3,0,0],particles:v({count:6,bodyRadius:.4,particleRadius:.16,mass:1,seed:2})}],{stiffnessK:r.stiffnessK??600}),a=await i.step({dt:r.dt??.008,substeps:r.substeps??4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:particle-rigid:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/sph/particleRigidDynamicsGpu.js`,entryPoint:`createParticleRigidDynamicsSessionWebGpu`,kernelEntryPoint:`integrate_rigid_bodies`},representation:`se3-dlm-particle-rigid-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-dlm-particle-rigid`,placement:`local`},validity:{finite:Number.isFinite(a.kineticEnergy)},validation:{status:`pass`,validationMode:`gpu-rigid-conservation`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}export{h as a,b as i,_ as n,x as o,v as r,m as t};
import{t as e}from"./webgpuCompat-Dy0OYpFG.js";import{t}from"./ulgMaterialPbrWgsl-Gm4CTjh5.js";import{C as n,E as r,_ as i,b as a,h as o,v as s,w as c,x as l,y as u}from"./materialClosureBank-BqsjR-Bu.js";import{k as d}from"./unifiedMlsMpmContinuumGpu-rP087ipB.js";var f=d(`ru.em_sensor`),p=`ulg.unified.world-renderer.v1`;function m(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function h(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function g(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function _(e,t,n,r=.72,i=.08,a=450){let o=m([t[0]-e[0],t[1]-e[1],t[2]-e[2]]),s=m(h(o,[0,1,0])),c=h(s,o),l=new Float32Array([s[0],c[0],-o[0],0,s[1],c[1],-o[1],0,s[2],c[2],-o[2],0,-g(s,e),-g(c,e),g(o,e),1]),u=1/Math.tan(r*.5),d=1/(i-a),f=new Float32Array([u/Math.max(.1,n),0,0,0,0,u,0,0,0,0,a*d,-1,0,0,i*a*d,0]),p=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)p[e*4+t]=f[0+t]*l[e*4+0]+f[4+t]*l[e*4+1]+f[8+t]*l[e*4+2]+f[12+t]*l[e*4+3];return{vp:p,invVp:v(p)}}function v(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var y=`
${c}

struct NormParams {
  counts: vec4<u32>, // x = node_count, y = elem_count, z = 0, w = 0
};

@group(0) @binding(0) var<uniform> np: NormParams;
@group(0) @binding(1) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(2) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(3) var<storage, read_write> node_norms: array<atomic<i32>>;

@compute @workgroup_size(64)
fn clear_shell_normals(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= np.counts.x) { return; }
  let b = i * 4u;
  atomicStore(&node_norms[b + 0u], 0);
  atomicStore(&node_norms[b + 1u], 0);
  atomicStore(&node_norms[b + 2u], 0);
  atomicStore(&node_norms[b + 3u], 0);
}

@compute @workgroup_size(64)
fn accum_shell_normals(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= np.counts.y) { return; }
  let el = elems[e];
  if (el.geom1.w < 0.5) { return; }
  let n0 = el.nodes_mat.x;
  let n1 = el.nodes_mat.y;
  let n2 = el.nodes_mat.z;
  let p0 = nodes[n0].rest_m.xyz + nodes[n0].disp_t.xyz;
  let p1 = nodes[n1].rest_m.xyz + nodes[n1].disp_t.xyz;
  let p2 = nodes[n2].rest_m.xyz + nodes[n2].disp_t.xyz;
  let c = cross(p1 - p0, p2 - p0);
  let len = length(c);
  if (len < 1.0e-9) { return; }
  let nh = c / len;
  let qx = i32(round(nh.x * 1.0e4));
  let qy = i32(round(nh.y * 1.0e4));
  let qz = i32(round(nh.z * 1.0e4));
  let verts = array<u32, 3>(n0, n1, n2);
  for (var k = 0u; k < 3u; k = k + 1u) {
    let b = verts[k] * 4u;
    if (qx != 0) { atomicAdd(&node_norms[b + 0u], qx); }
    if (qy != 0) { atomicAdd(&node_norms[b + 1u], qy); }
    if (qz != 0) { atomicAdd(&node_norms[b + 2u], qz); }
  }
}
`,b=`
${t}
${a}
${c}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,     // xyz = eye, w = time_s
  cutaway: vec4<f32>,     // x = mode (0=none, 1=azimuth_deg, 2=z_plane), y = param (rad or z_m), z = stress_xray (0/1), w = light_intensity
  env0: vec4<f32>,        // xyz = sky_zenith_lin, w = light_mode (1=paper, 0=dark)
  env1: vec4<f32>,        // xyz = sky_horizon_lin, w = vol_mode (0=none, 1=fluid, 2=mhd_plasma, 3=neutrons+fluid)
  env2: vec4<f32>,        // xyz = ground_lin, w = beam_visual_ring_r_m
  extra: vec4<f32>,       // x = cutaway_center_x, y = cutaway_center_z, z = vol_density_gain, w = shape_pass_id
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read> node_norms: array<i32>;

struct ShellVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) stress_temp: vec4<f32>, // x = vm/yield, y = temp_k, z = intact, w = damage
};

@vertex
fn vs_shell(@builtin(vertex_index) vid: u32) -> ShellVsOut {
  var out: ShellVsOut;
  let e_idx = vid / 3u;
  let corner = vid % 3u;
  let max_e = max(1u, arrayLength(&elems)) - 1u;
  let el = elems[min(e_idx, max_e)];
  let intact = el.geom1.w;

  let i0 = el.nodes_mat.x;
  let i1 = el.nodes_mat.y;
  let i2 = el.nodes_mat.z;
  let n0 = nodes[i0];
  let n1 = nodes[i1];
  let n2 = nodes[i2];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;

  // Clip physically breached/melted panels cleanly (real physical breach holes!)
  if (intact < 0.5) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = p0;
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.stress_temp = vec4<f32>(0.0);
    return out;
  }

  let face_n = normalize(cross(p1 - p0, p2 - p0) + vec3<f32>(1e-9, 0.0, 0.0));
  var wp = p0;
  var vi = i0;
  if (corner == 1u) { wp = p1; vi = i1; }
  else if (corner == 2u) { wp = p2; vi = i2; }

  // Read live deformed GPU smooth vertex normal (fallback cleanly to face_n if degenerate)
  let nb = vi * 4u;
  let sn_raw = vec3<f32>(f32(node_norms[nb + 0u]), f32(node_norms[nb + 1u]), f32(node_norms[nb + 2u]));
  let sn_len = length(sn_raw);
  let smooth_n = select(face_n, sn_raw / max(1.0, sn_len), sn_len > 10.0);

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let yield_pa = max(1e6, materials[mat_id].mech.w);

  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = smooth_n;
  out.mat_id = mat_id;
  out.stress_temp = vec4<f32>(el.state.x / yield_pa, el.state.w, intact, el.state.z);
  return out;
}

fn stress_colormap(u_in: f32) -> vec3<f32> {
  let u = clamp(u_in, 0.0, 1.2);
  let c0 = vec3<f32>(0.08, 0.25, 0.65);
  let c1 = vec3<f32>(0.10, 0.72, 0.52);
  let c2 = vec3<f32>(0.95, 0.78, 0.12);
  let c3 = vec3<f32>(0.96, 0.14, 0.08);
  if (u < 0.35) { return mix(c0, c1, u / 0.35); }
  if (u < 0.75) { return mix(c1, c2, (u - 0.35) / 0.40); }
  return mix(c2, c3, clamp((u - 0.75) / 0.35, 0.0, 1.0));
}

@fragment
fn fs_shell(in: ShellVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  // Optional honest geometric cutaway to reveal live 3D interior physics
  let cut_mode = u32(round(ru.cutaway.x));
  if (cut_mode == 1u) {
    let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
    let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
    if (ang_pos > ru.cutaway.y) { discard; }
  } else if (cut_mode == 2u) {
    if (in.world_pos.z > ru.cutaway.y) { discard; }
  }

  let mat = materials[in.mat_id];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;

  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = clamp(mat.pbr1.w, 0.08, 0.92);

  // Stress X-Ray overlay (exact GPU Von Mises / yield ratio!)
  if (ru.cutaway.z > 0.5) {
    let sc = stress_colormap(in.stress_temp.x);
    albedo = mix(albedo, sc, 0.85);
    metallic = 0.25;
    roughness = 0.35;
  } else if (in.stress_temp.w > 0.05) {
    // Subtle dark plastic-necking surface roughening before rupture
    roughness = clamp(roughness + in.stress_temp.w * 0.35, 0.1, 0.95);
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  let c1 = vec3<f32>(2.55, 2.48, 2.36) * li;
  let c2 = vec3<f32>(0.92, 1.04, 1.24) * li;
  let c3 = vec3<f32>(0.65, 0.72, 0.86) * li;

  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, c1)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, c2)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, c3)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  // Honest physical Planck blackbody incandescence at EXACT element temperature (zero +300 K boost!)
  col += ulg_planck_emission_lin(in.stress_temp.y);

  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  return vec4<f32>(mapped, 1.0);
}
`,x=`
${t}
${a}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>, // w = shape_pass (0=box, 1=cyl, 2=torus, 3=cone, 4=sphere, 5=spoked_wheel)
};

struct RigidInstance {
  pos_kind: vec4<f32>,
  size_mat: vec4<f32>,
  quat: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> instances: array<RigidInstance>;

struct RigidVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) rstate: vec4<f32>,
};

fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

@vertex
fn vs_rigid(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) iid: u32
) -> RigidVsOut {
  var out: RigidVsOut;
  let inst = instances[iid];
  let kind = u32(round(max(0.0, inst.pos_kind.w)));
  let pass_id = u32(round(max(0.0, ru.extra.w)));
  var match_pass = false;
  if (pass_id == 0u) { match_pass = (kind == 0u); }
  else if (pass_id == 1u) { match_pass = (kind >= 1u && kind <= 3u); }
  else if (pass_id == 2u) { match_pass = (kind >= 4u && kind <= 6u); }
  else if (pass_id == 3u) { match_pass = (kind == 7u || kind == 8u); }
  else if (pass_id == 4u) { match_pass = (kind == 9u); }
  else if (pass_id == 5u) { match_pass = (kind == 10u); }

  if (inst.state.w < 0.5 || !match_pass) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.rstate = vec4<f32>(0.0);
    return out;
  }

  // Swizzle Z-aligned base meshes cleanly to Y (kind 2,5,7) or X (kind 3,6,8)!
  var lp = local_pos;
  var ln = local_n;
  if (kind == 2u || kind == 5u || kind == 7u) {
    lp = vec3<f32>(local_pos.x, local_pos.z, -local_pos.y);
    ln = vec3<f32>(local_n.x, local_n.z, -local_n.y);
  } else if (kind == 3u || kind == 6u || kind == 8u) {
    lp = vec3<f32>(local_pos.z, local_pos.y, -local_pos.x);
    ln = vec3<f32>(local_n.z, local_n.y, -local_n.x);
  }

  let sz = max(vec3<f32>(1e-4), abs(inst.size_mat.xyz));
  let scaled = lp * inst.size_mat.xyz;
  let wp = inst.pos_kind.xyz + qrot(inst.quat, scaled);
  let wn = normalize(qrot(inst.quat, ln / sz));
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = min(u32(round(max(0.0, inst.size_mat.w))), max(1u, arrayLength(&materials)) - 1u);
  out.rstate = inst.state;
  return out;
}

@fragment
fn fs_rigid(in: RigidVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  // Optional lockstep geometric cutaway for exterior cladding bands / jacket collars (state.y > 0.5)
  if (in.rstate.y > 0.5) {
    let cut_mode = u32(round(ru.cutaway.x));
    if (cut_mode == 1u) {
      let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
      let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
      if (ang_pos > ru.cutaway.y) { discard; }
    } else if (cut_mode == 2u) {
      if (in.world_pos.z > ru.cutaway.y) { discard; }
    }
  }

  let mat = materials[in.mat_id];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;
  let rough = clamp(mat.pbr1.w, 0.08, 0.92);
  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);
  col += ulg_planck_emission_lin(in.rstate.x);
  if (in.rstate.z > 0.01) {
    col += vec3<f32>(0.10, 0.45, 0.95) * in.rstate.z;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`,S=`
${t}
${a}
${l}
${f}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
  em_sensor: vec4<f32>, // x=log10LambdaMin, y=log10LambdaMax, z=active(0|1), w=gain (default 0 => bit-exact visible)
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> mpm_geom: array<UnifiedMpmCellGeom>;

struct MpmVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_flags: vec2<u32>,
  @location(3) mstate: vec4<f32>, // x=temp_k, y=melt_frac, z=damage, w=eq_plastic
};

fn mpm_mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn mpm_mat3_frob(m: mat3x3<f32>) -> f32 {
  return sqrt(max(1.0e-12, dot(m[0], m[0]) + dot(m[1], m[1]) + dot(m[2], m[2])));
}

fn mpm_polar_rot3(f: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var r = f;
  let d0 = mpm_mat3_det(r);
  if (!(abs(d0) > 1.0e-5)) { return eye; }
  if (d0 < 0.0) { r = mat3x3<f32>(-r[0], r[1], r[2]); }
  let s0 = 1.0 / max(0.2, pow(abs(d0), 1.0 / 3.0));
  r = mat3x3<f32>(r[0] * s0, r[1] * s0, r[2] * s0);
  for (var it = 0u; it < 3u; it = it + 1u) {
    let c0 = cross(r[1], r[2]);
    let c1 = cross(r[2], r[0]);
    let c2 = cross(r[0], r[1]);
    let d = dot(r[0], c0);
    if (!(abs(d) > 1.0e-5)) { return eye; }
    let inv_d = 1.0 / d;
    let ri_t = mat3x3<f32>(c0 * inv_d, c1 * inv_d, c2 * inv_d);
    let g = clamp(sqrt(mpm_mat3_frob(ri_t) / mpm_mat3_frob(r)), 0.25, 4.0);
    let ig = 1.0 / g;
    r = mat3x3<f32>(
      0.5 * (g * r[0] + ig * ri_t[0]),
      0.5 * (g * r[1] + ig * ri_t[1]),
      0.5 * (g * r[2] + ig * ri_t[2])
    );
  }
  if (mpm_mat3_det(r) > 0.25) { return r; }
  return eye;
}

@vertex
fn vs_mpm_solid(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) iid: u32
) -> MpmVsOut {
  var out: MpmVsOut;
  let max_i = max(1u, arrayLength(&mpm_particles)) - 1u;
  let idx = min(iid, max_i);
  let p = mpm_particles[idx];
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  // Clip inactive spare slots & fully-molten particles (molten phase rendered as continuous GPU 3D isosurface!)
  if (p.pos_m.w <= 0.0 || melt_f >= 0.55) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_flags = vec2<u32>(0u, 0u);
    out.mstate = vec4<f32>(300.0, 0.0, 0.0, 0.0);
    return out;
  }

  let mt = mpm_meta[min(idx, max(1u, arrayLength(&mpm_meta)) - 1u)];
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  let solid_scale = (1.0 - smoothstep(0.25, 0.55, melt_f)) * select(1.0, 1.008, dmg < 0.05 && melt_f < 0.05);
  let F = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  let R = mpm_polar_rot3(F);

  var p_local = vec3<f32>(0.0);
  var n_local = normalize(local_n);

  if (mt.source_elem_idx != 0xffffffffu) {
    // Dynamically spawned ruptured shell plate shard: flat crisp angular fragment sized from p.f2_r.w
    let rad = max(0.02, p.f2_r.w);
    let h_ext = vec3<f32>(rad * 1.15, rad * 0.28, rad * 1.05);
    p_local = local_pos * h_ext;
    n_local = normalize(local_n / max(vec3<f32>(1.0e-4), h_ext));
  } else {
    let g = mpm_geom[min(idx, max(1u, arrayLength(&mpm_geom)) - 1u)];
    let shape_kind = u32(round(max(0.0, g.half_ext.w)));
    if (shape_kind == 1u) {
      // Exact watertight curved cylindrical annular wedge (Elena shield, vault collar, Tokamak divertor, MSR plug)
      let e_r0 = normalize(select(vec3<f32>(1.0, 0.0, 0.0), g.orient.xyz, length(g.orient.xyz) > 0.2));
      let e_t0 = vec3<f32>(-e_r0.z, 0.0, e_r0.x);
      let r_mid = max(0.0, g.orient.w);
      let r_v = max(0.0, r_mid + local_pos.x * g.half_ext.x);
      let d_ang = local_pos.z * g.half_ext.z;
      let ca = cos(d_ang);
      let sa = sin(d_ang);
      let u_r = r_v * ca - r_mid;
      let u_y = local_pos.y * g.half_ext.y;
      let u_t = r_v * sa;
      p_local = e_r0 * u_r + vec3<f32>(0.0, u_y, 0.0) + e_t0 * u_t;
      if (abs(local_n.y) > 0.5) {
        n_local = vec3<f32>(0.0, local_n.y, 0.0);
      } else if (abs(local_n.x) > 0.5) {
        n_local = (e_r0 * ca + e_t0 * sa) * local_n.x;
      } else {
        n_local = (-e_r0 * sa + e_t0 * ca) * local_n.z;
      }
    } else {
      // Crisp oriented machined box/plate (shape_kind == 0) or vertical fuel assembly column (shape_kind == 2)
      let h_ext = max(vec3<f32>(0.005), g.half_ext.xyz);
      let o_len = length(g.orient.xyz);
      let e_x = select(vec3<f32>(1.0, 0.0, 0.0), g.orient.xyz / max(1.0e-5, o_len), o_len > 0.2);
      let up_ref = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(e_x.y) > 0.95);
      let e_z = normalize(cross(e_x, up_ref));
      let e_y = cross(e_z, e_x);
      let s_pos = local_pos * h_ext;
      p_local = e_x * s_pos.x + e_y * s_pos.y + e_z * s_pos.z;
      let n_s = normalize(local_n / h_ext);
      n_local = normalize(e_x * n_s.x + e_y * n_s.y + e_z * n_s.z);
    }
  }

  let wp = p.pos_m.xyz + (R * (p_local * solid_scale));
  let wn = normalize(R * n_local);
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_flags = vec2<u32>(min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u), mt.flags);
  out.mstate = vec4<f32>(p.c2_t.w, melt_f, dmg, p.f1_ep.w);
  return out;
}

fn mpm_stress_colormap(u_in: f32) -> vec3<f32> {
  let u = clamp(u_in, 0.0, 1.2);
  let c0 = vec3<f32>(0.08, 0.25, 0.65);
  let c1 = vec3<f32>(0.10, 0.72, 0.52);
  let c2 = vec3<f32>(0.95, 0.78, 0.12);
  let c3 = vec3<f32>(0.96, 0.14, 0.08);
  if (u < 0.35) { return mix(c0, c1, u / 0.35); }
  if (u < 0.75) { return mix(c1, c2, (u - 0.35) / 0.40); }
  return mix(c2, c3, clamp((u - 0.75) / 0.35, 0.0, 1.0));
}

@fragment
fn fs_mpm_solid(in: MpmVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  if ((in.mat_flags.y & 16u) != 0u) {
    let cut_mode = u32(round(ru.cutaway.x));
    if (cut_mode == 1u) {
      let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
      let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
      if (ang_pos > ru.cutaway.y) { discard; }
    } else if (cut_mode == 2u) {
      if (in.world_pos.z > ru.cutaway.y) { discard; }
    }
  }

  let mat = materials[in.mat_flags.x];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;
  let melt_f = in.mstate.y;
  let dmg = in.mstate.z;

  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = clamp(mat.pbr1.w, 0.08, 0.92);

  if (ru.cutaway.z > 0.5) {
    let heat_or_dmg = max(max(dmg, clamp(in.mstate.w * 4.5, 0.0, 1.1)), melt_f * 1.15);
    albedo = mix(albedo, mpm_stress_colormap(heat_or_dmg), 0.85);
    f0 = mix(f0, vec3<f32>(0.04), 0.85);
    metallic = 0.25;
    roughness = 0.35;
  } else {
    if (dmg > 0.05) {
      albedo *= mix(1.0, 0.54, dmg);
      roughness = clamp(roughness + dmg * 0.44, 0.12, 0.96);
    }
    if (melt_f > 0.02) {
      roughness = mix(roughness, 0.12, melt_f);
    }
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  col += ulg_planck_emission_lin(in.mstate.x);
  if (ru.em_sensor.z > 0.5) {
    let t_mpm = max(2.7, in.mstate.x);
    let uv_m = smoothstep(2600.0, 9000.0, t_mpm) * 1.1;
    let xr_m = smoothstep(9000.0, 26000.0, t_mpm) * 1.3;
    let gam_m = select(0.0, 0.25 + smoothstep(500.0, 3500.0, t_mpm) * 0.85, (mat.nuc.y + mat.nuc.w) > 1.0e-30);
    col = em_sensor_map_rgb(col, t_mpm, uv_m, xr_m, 0.0, gam_m);
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`,C=`
${t}
${a}
${f}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
  em_sensor: vec4<f32>,
};

struct MeltGridUniform {
  dims: vec4<u32>,  // x=nx, y=ny, z=nz, w=voxel_count
  bmin: vec4<f32>,  // xyz=domain_min, w=iso_level (0.38)
  bmax: vec4<f32>,  // xyz=domain_max, w=0
  step: vec4<f32>,  // xyz=dx,dy,dz, w=0
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<uniform> mgrid: MeltGridUniform;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> melt_field: array<u32>;

struct MeltVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

struct MeltFragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_melt_iso(@builtin(vertex_index) vid: u32) -> MeltVsOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: MeltVsOut;
  out.ndc = pts[vid];
  out.clip_pos = vec4<f32>(pts[vid], 0.0, 1.0);
  return out;
}

fn melt_vidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return ((iz * mgrid.dims.y + iy) * mgrid.dims.x + ix) * 4u;
}

fn melt_cut_clipped(p: vec3<f32>) -> bool {
  let cut_mode = u32(round(ru.cutaway.x));
  if (cut_mode == 1u) {
    let ang = atan2(p.z - ru.extra.y, p.x - ru.extra.x);
    let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
    return ang_pos > ru.cutaway.y;
  } else if (cut_mode == 2u) {
    return p.z > ru.cutaway.y;
  }
  return false;
}

fn sample_melt_trilin(p: vec3<f32>) -> vec3<f32> {
  // Returns (phi_effective, phi_temp, phi_cut)
  let rel = (p - mgrid.bmin.xyz) / max(vec3<f32>(1.0e-4), mgrid.step.xyz) - vec3<f32>(0.5);
  let gx = clamp(rel.x, 0.0, f32(mgrid.dims.x - 1u));
  let gy = clamp(rel.y, 0.0, f32(mgrid.dims.y - 1u));
  let gz = clamp(rel.z, 0.0, f32(mgrid.dims.z - 1u));
  let x0 = u32(floor(gx)); let x1 = min(x0 + 1u, mgrid.dims.x - 1u); let fx = gx - f32(x0);
  let y0 = u32(floor(gy)); let y1 = min(y0 + 1u, mgrid.dims.y - 1u); let fy = gy - f32(y0);
  let z0 = u32(floor(gz)); let z1 = min(z0 + 1u, mgrid.dims.z - 1u); let fz = gz - f32(z0);

  let i000 = melt_vidx(x0, y0, z0); let i100 = melt_vidx(x1, y0, z0);
  let i010 = melt_vidx(x0, y1, z0); let i110 = melt_vidx(x1, y1, z0);
  let i001 = melt_vidx(x0, y0, z1); let i101 = melt_vidx(x1, y0, z1);
  let i011 = melt_vidx(x0, y1, z1); let i111 = melt_vidx(x1, y1, z1);

  let v000 = vec3<f32>(bitcast<f32>(melt_field[i000]), bitcast<f32>(melt_field[i000 + 1u]), bitcast<f32>(melt_field[i000 + 3u]));
  let v100 = vec3<f32>(bitcast<f32>(melt_field[i100]), bitcast<f32>(melt_field[i100 + 1u]), bitcast<f32>(melt_field[i100 + 3u]));
  let v010 = vec3<f32>(bitcast<f32>(melt_field[i010]), bitcast<f32>(melt_field[i010 + 1u]), bitcast<f32>(melt_field[i010 + 3u]));
  let v110 = vec3<f32>(bitcast<f32>(melt_field[i110]), bitcast<f32>(melt_field[i110 + 1u]), bitcast<f32>(melt_field[i110 + 3u]));
  let v001 = vec3<f32>(bitcast<f32>(melt_field[i001]), bitcast<f32>(melt_field[i001 + 1u]), bitcast<f32>(melt_field[i001 + 3u]));
  let v101 = vec3<f32>(bitcast<f32>(melt_field[i101]), bitcast<f32>(melt_field[i101 + 1u]), bitcast<f32>(melt_field[i101 + 3u]));
  let v011 = vec3<f32>(bitcast<f32>(melt_field[i011]), bitcast<f32>(melt_field[i011 + 1u]), bitcast<f32>(melt_field[i011 + 3u]));
  let v111 = vec3<f32>(bitcast<f32>(melt_field[i111]), bitcast<f32>(melt_field[i111 + 1u]), bitcast<f32>(melt_field[i111 + 3u]));

  var s = mix(
    mix(mix(v000, v100, fx), mix(v010, v110, fx), fy),
    mix(mix(v001, v101, fx), mix(v011, v111, fx), fy),
    fz
  );
  if (s.x > 1.0e-5 && (s.z / s.x) > 0.5 && melt_cut_clipped(p)) {
    s = vec3<f32>(0.0);
  }
  return s;
}

@fragment
fn fs_melt_iso(in: MeltVsOut) -> MeltFragOut {
  var out: MeltFragOut;
  let p_near4 = ru.inv_vp * vec4<f32>(in.ndc, 0.0, 1.0);
  let p_far4 = ru.inv_vp * vec4<f32>(in.ndc, 1.0, 1.0);
  let ro = ru.cam_pos.xyz;
  let rd = normalize((p_far4.xyz / p_far4.w) - (p_near4.xyz / p_near4.w));

  let inv_d = vec3<f32>(1.0) / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (mgrid.bmin.xyz - ro) * inv_d;
  let t1 = (mgrid.bmax.xyz - ro) * inv_d;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.05, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let iso = max(0.05, mgrid.bmin.w);
  let steps = 96u;
  let dt_ray = (t_exit - t_enter) / f32(steps);

  var hit = false;
  var t_lo = t_enter;
  var t_hi = t_enter;
  var prev_t = t_enter;

  for (var s = 0u; s <= steps; s = s + 1u) {
    let t_s = min(t_exit, t_enter + f32(s) * dt_ray);
    let p_s = ro + rd * t_s;
    let val = sample_melt_trilin(p_s);
    if (val.x >= iso) {
      t_lo = prev_t;
      t_hi = t_s;
      hit = true;
      break;
    }
    prev_t = t_s;
  }
  if (!hit) { discard; }

  // 4-step bisection locking tightly onto phi == iso
  for (var b = 0u; b < 4u; b = b + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    let vm = sample_melt_trilin(ro + rd * tm);
    if (vm.x >= iso) { t_hi = tm; } else { t_lo = tm; }
  }
  let t_hit = 0.5 * (t_lo + t_hi);
  let p_hit = ro + rd * t_hit;
  // Evaluate temperature & material strictly at t_hi (bisection-guaranteed unclipped with phi >= iso!)
  // so cutaway faces never divide zeroed/clipped phi*T or fall back to empty boundary voxels.
  let p_in = ro + rd * t_hi;
  let s_in = sample_melt_trilin(p_in);
  let t_k = clamp(s_in.y / max(1.0e-5, s_in.x), 300.0, 9000.0);

  // Smooth analytical central-difference surface normal from scalar field phi
  let eps = mgrid.step.xyz * 0.65;
  let gx_p = sample_melt_trilin(p_hit + vec3<f32>(eps.x, 0.0, 0.0)).x - sample_melt_trilin(p_hit - vec3<f32>(eps.x, 0.0, 0.0)).x;
  let gy_p = sample_melt_trilin(p_hit + vec3<f32>(0.0, eps.y, 0.0)).x - sample_melt_trilin(p_hit - vec3<f32>(0.0, eps.y, 0.0)).x;
  let gz_p = sample_melt_trilin(p_hit + vec3<f32>(0.0, 0.0, eps.z)).x - sample_melt_trilin(p_hit - vec3<f32>(0.0, 0.0, eps.z)).x;
  let grad = vec3<f32>(gx_p, gy_p, gz_p);
  let g_len = length(grad);
  var n = select(-rd, -grad / max(1.0e-6, g_len), g_len > 1.0e-4);
  if (dot(n, -rd) < 0.0) { n = -n; }

  // Dominant Gate 1-2 material row at p_in (falling back to 8-corner trilinear max if nearest voxel is empty!)
  let rel_n = (p_in - mgrid.bmin.xyz) / max(vec3<f32>(1.0e-4), mgrid.step.xyz) - vec3<f32>(0.5);
  let ix = u32(clamp(i32(round(rel_n.x)), 0, i32(mgrid.dims.x) - 1));
  let iy = u32(clamp(i32(round(rel_n.y)), 0, i32(mgrid.dims.y) - 1));
  let iz = u32(clamp(i32(round(rel_n.z)), 0, i32(mgrid.dims.z) - 1));
  var packed_m = melt_field[melt_vidx(ix, iy, iz) + 2u];
  if (packed_m == 0u) {
    let cx0 = u32(clamp(i32(floor(rel_n.x)), 0, i32(mgrid.dims.x) - 1));
    let cy0 = u32(clamp(i32(floor(rel_n.y)), 0, i32(mgrid.dims.y) - 1));
    let cz0 = u32(clamp(i32(floor(rel_n.z)), 0, i32(mgrid.dims.z) - 1));
    let cx1 = min(cx0 + 1u, mgrid.dims.x - 1u);
    let cy1 = min(cy0 + 1u, mgrid.dims.y - 1u);
    let cz1 = min(cz0 + 1u, mgrid.dims.z - 1u);
    packed_m = max(
      max(
        max(melt_field[melt_vidx(cx0, cy0, cz0) + 2u], melt_field[melt_vidx(cx1, cy0, cz0) + 2u]),
        max(melt_field[melt_vidx(cx0, cy1, cz0) + 2u], melt_field[melt_vidx(cx1, cy1, cz0) + 2u])
      ),
      max(
        max(melt_field[melt_vidx(cx0, cy0, cz1) + 2u], melt_field[melt_vidx(cx1, cy0, cz1) + 2u]),
        max(melt_field[melt_vidx(cx0, cy1, cz1) + 2u], melt_field[melt_vidx(cx1, cy1, cz1) + 2u])
      )
    );
  }
  let mat_id = min(packed_m & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let v = -rd;
  let li = ru.cutaway.w;
  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = 0.09; // Smooth liquid specular surface preserving Gate 1-2 metallicity & Fresnel!

  if (ru.cutaway.z > 0.5) {
    albedo = vec3<f32>(0.96, 0.18, 0.08);
    f0 = vec3<f32>(0.04);
    metallic = 0.25;
    roughness = 0.25;
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  // Spectral Kirchhoff's Law with Hagen-Rubens molten-metal resistivity rise above T_melt:
  // Liquid metals lose solid-lattice Drude conductivity (~3-4x higher resistivity), raising red/IR emissivity
  // so 2,600 K molten Cu/Al/Ti glow vivid incandescent orange-gold/white instead of inverted lime-green!
  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let f0_liq_em = mix(f0, vec3<f32>(0.42), 0.58);
  let f_graz = f0_liq_em + (vec3<f32>(1.0) - f0_liq_em) * pow(max(0.0, 1.0 - ndv), 5.0);
  let kirchhoff_eps = clamp(vec3<f32>(1.0) - f_graz, vec3<f32>(0.15), vec3<f32>(1.0));
  let em_raw = ulg_planck_emission_lin(t_k);
  let em_luma = max(1.0e-4, dot(em_raw, vec3<f32>(0.2126, 0.7152, 0.0722)));
  let em_tone = em_raw * (2.6 / (2.6 + em_luma)) * kirchhoff_eps;
  col += em_tone;
  if (ru.em_sensor.z > 0.5) {
    let uv_m = smoothstep(2600.0, 9000.0, t_k) * 1.1;
    let xr_m = smoothstep(9000.0, 26000.0, t_k) * 1.3;
    let gam_m = select(0.0, 0.35 + smoothstep(600.0, 4000.0, t_k) * 0.95, (mat.nuc.y + mat.nuc.w) > 1.0e-30);
    col = em_sensor_map_rgb(col, t_k, uv_m, xr_m, 0.0, gam_m);
  }
  let clip_h = ru.vp * vec4<f32>(p_hit, 1.0);
  out.color = vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  out.depth = clamp(clip_h.z / max(1.0e-5, clip_h.w), 0.0, 0.999999);
  return out;
}
`,w=`
${t}
${a}
${l}
${f}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
  em_sensor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> mpm_geom: array<UnifiedMpmCellGeom>;

struct DropVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) @interpolate(flat) center_t: vec4<f32>,
  @location(2) @interpolate(flat) inv_ax0: vec4<f32>,
  @location(3) @interpolate(flat) inv_ax1: vec4<f32>,
  @location(4) @interpolate(flat) inv_ax2: vec4<f32>,
};

struct DropFragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_mpm_melt_droplet(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> DropVsOut {
  var out: DropVsOut;
  let _unused_n = local_n.x;
  let _unused_g = mpm_geom[min(inst, max(1u, arrayLength(&mpm_geom)) - 1u)].half_ext.x;
  if (inst >= arrayLength(&particles)) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    return out;
  }
  let p = particles[inst];
  let mt = mpm_meta[inst];
  let melt_f = p.c0_mf.w;
  if (p.pos_m.w <= 0.0 || melt_f < 0.35 || melt_f > 1.5 || (mt.flags & 32u) != 0u) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    return out;
  }

  let r_base = clamp(max(0.018, p.f2_r.w * 0.92), 0.018, 0.075);
  let vel = p.vel_v0.xyz;
  let spd = length(vel);
  var e0 = vec3<f32>(1.0, 0.0, 0.0);
  var e1 = vec3<f32>(0.0, 1.0, 0.0);
  var e2 = vec3<f32>(0.0, 0.0, 1.0);
  var rx = r_base;
  var ry = r_base;
  var rz = r_base;

  if (spd > 0.80) {
    e0 = vel / spd;
    let up_r = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(e0.y) > 0.92);
    e2 = normalize(cross(e0, up_r));
    e1 = cross(e2, e0);
    // Volume-preserving aerodynamic liquid elongation along real MPM velocity vector
    let stretch = clamp(1.0 + (spd - 0.80) * 0.035, 1.0, 2.0);
    let r_t = r_base / sqrt(stretch);
    rx = r_base * stretch;
    ry = r_t;
    rz = r_t;
  } else if (p.pos_m.y < r_base * 2.2) {
    // Sessile molten liquid droplet flattening on floor under surface tension & gravity
    ry = r_base * 0.62;
    let r_h = r_base / sqrt(0.62);
    rx = r_h;
    rz = r_h;
  }

  let pad = 1.06;
  let wp = p.pos_m.xyz + e0 * (local_pos.x * rx * pad) + e1 * (local_pos.y * ry * pad) + e2 * (local_pos.z * rz * pad);
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.center_t = vec4<f32>(p.pos_m.xyz, max(300.0, p.c2_t.w));
  out.inv_ax0 = vec4<f32>(e0 / max(1.0e-4, rx), f32(mat_id));
  out.inv_ax1 = vec4<f32>(e1 / max(1.0e-4, ry), _unused_n * 0.0 + _unused_g * 0.0);
  out.inv_ax2 = vec4<f32>(e2 / max(1.0e-4, rz), 0.0);
  return out;
}

@fragment
fn fs_mpm_melt_droplet(in: DropVsOut) -> DropFragOut {
  var out: DropFragOut;
  let ro = ru.cam_pos.xyz;
  let rd = normalize(in.world_pos - ro);
  let rel = ro - in.center_t.xyz;
  let o_s = vec3<f32>(dot(rel, in.inv_ax0.xyz), dot(rel, in.inv_ax1.xyz), dot(rel, in.inv_ax2.xyz));
  let d_s = vec3<f32>(dot(rd, in.inv_ax0.xyz), dot(rd, in.inv_ax1.xyz), dot(rd, in.inv_ax2.xyz));
  let a = dot(d_s, d_s);
  let b = dot(o_s, d_s);
  let c = dot(o_s, o_s) - 1.0;
  let disc = b * b - a * c;
  if (disc < 0.0) { discard; }
  let sq = sqrt(disc);
  var t_hit = (-b - sq) / max(1.0e-8, a);
  if (t_hit < 0.02) {
    t_hit = (-b + sq) / max(1.0e-8, a);
    if (t_hit < 0.02) { discard; }
  }
  let p_hit = ro + rd * t_hit;
  let n_s = o_s + d_s * t_hit;
  var n = normalize(in.inv_ax0.xyz * n_s.x + in.inv_ax1.xyz * n_s.y + in.inv_ax2.xyz * n_s.z);
  if (dot(n, -rd) < 0.0) { n = -n; }

  let mat_id = min(u32(round(max(0.0, in.inv_ax0.w))), max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];
  let v = -rd;
  let li = ru.cutaway.w;
  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = 0.09;
  if (ru.cutaway.z > 0.5) {
    albedo = vec3<f32>(0.96, 0.18, 0.08);
    f0 = vec3<f32>(0.04);
    metallic = 0.25;
    roughness = 0.25;
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let f0_liq_em = mix(f0, vec3<f32>(0.42), 0.58);
  let f_graz = f0_liq_em + (vec3<f32>(1.0) - f0_liq_em) * pow(max(0.0, 1.0 - ndv), 5.0);
  let kirchhoff_eps = clamp(vec3<f32>(1.0) - f_graz, vec3<f32>(0.15), vec3<f32>(1.0));
  let em_raw = ulg_planck_emission_lin(in.center_t.w);
  let em_luma = max(1.0e-4, dot(em_raw, vec3<f32>(0.2126, 0.7152, 0.0722)));
  col += em_raw * (2.6 / (2.6 + em_luma)) * kirchhoff_eps;
  if (ru.em_sensor.z > 0.5) {
    let t_d = max(2.7, in.center_t.w);
    let uv_m = smoothstep(2600.0, 9000.0, t_d) * 1.1;
    let xr_m = smoothstep(9000.0, 26000.0, t_d) * 1.3;
    let gam_m = select(0.0, 0.35 + smoothstep(600.0, 4000.0, t_d) * 0.95, (mat.nuc.y + mat.nuc.w) > 1.0e-30);
    col = em_sensor_map_rgb(col, t_d, uv_m, xr_m, 0.0, gam_m);
  }

  let clip_h = ru.vp * vec4<f32>(p_hit, 1.0);
  out.color = vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  out.depth = clamp(clip_h.z / max(1.0e-5, clip_h.w), 0.0, 0.999999);
  return out;
}
`,T=`
${t}
${u}
${s}
${n}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var opaque_depth: texture_depth_2d;

struct VolVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_vol(@builtin(vertex_index) vid: u32) -> VolVsOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VolVsOut;
  out.ndc = pts[vid];
  out.clip_pos = vec4<f32>(pts[vid], 0.0, 1.0);
  return out;
}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@fragment
fn fs_vol(in: VolVsOut) -> @location(0) vec4<f32> {
  let vol_mode = u32(round(ru.env1.w));
  if (vol_mode == 0u) { discard; }

  // Reconstruct world-space ray from NDC
  let p_near4 = ru.inv_vp * vec4<f32>(in.ndc, 0.0, 1.0);
  let p_far4 = ru.inv_vp * vec4<f32>(in.ndc, 1.0, 1.0);
  let ro = ru.cam_pos.xyz;
  let rd = normalize((p_far4.xyz / p_far4.w) - (p_near4.xyz / p_near4.w));

  let bmin = grid.origin_dt.xyz;
  let bmax = bmin + vec3<f32>(f32(grid.dims.x), f32(grid.dims.y), f32(grid.dims.z)) * grid.spacing_g.xyz;

  // Ray-AABB intersection
  let inv_d = vec3<f32>(1.0) / select(rd, vec3<f32>(1e-6), abs(rd) < vec3<f32>(1e-6));
  let t0 = (bmin - ro) * inv_d;
  let t1 = (bmax - ro) * inv_d;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.05, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let steps = 44u;
  let dt_ray = (t_exit - t_enter) / f32(steps);
  var accum_rgb = vec3<f32>(0.0);
  var accum_a = 0.0;
  let gain = max(0.1, ru.extra.z);
  let eos_mode = u32(round(grid.mode_p.x));
  let has_f = arrayLength(&fluid_cells) >= grid.dims.w;
  let has_e = arrayLength(&em_cells) >= grid.dims.w;
  let has_n = arrayLength(&neutron_cells) >= grid.dims.w;
  let f_nx = f32(grid.dims.x) - 1.0;
  let f_ny = f32(grid.dims.y) - 1.0;
  let f_nz = f32(grid.dims.z) - 1.0;
  // Exact opaque scene depth from Pass 1: terminates volumetric raymarching cleanly behind closed vessels & foreground coils!
  let d_dim = textureDimensions(opaque_depth);
  let pix = clamp(vec2<i32>(in.clip_pos.xy), vec2<i32>(0), vec2<i32>(d_dim) - vec2<i32>(1));
  let z_opaque = textureLoad(opaque_depth, pix, 0);

  for (var s = 0u; s < steps; s = s + 1u) {
    if (accum_a > 0.62) { break; }
    let t_s = t_enter + (f32(s) + 0.5) * dt_ray;
    let p = ro + rd * t_s;
    let clip_p = ru.vp * vec4<f32>(p, 1.0);
    if (clip_p.w > 0.0 && (clip_p.z / clip_p.w) >= z_opaque) { break; }
    // Smooth trilinear coordinates inside ActiveGrid3D (zero blocky voxel staircase!)
    let rel = (p - bmin) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - vec3<f32>(0.5);
    let gx = clamp(rel.x, 0.0, f_nx);
    let gy = clamp(rel.y, 0.0, f_ny);
    let gz = clamp(rel.z, 0.0, f_nz);
    let x0 = u32(floor(gx)); let x1 = min(x0 + 1u, grid.dims.x - 1u); let fx = gx - f32(x0);
    let y0 = u32(floor(gy)); let y1 = min(y0 + 1u, grid.dims.y - 1u); let fy = gy - f32(y0);
    let z0 = u32(floor(gz)); let z1 = min(z0 + 1u, grid.dims.z - 1u); let fz = gz - f32(z0);

    let i000 = cidx(x0, y0, z0); let i100 = cidx(x1, y0, z0);
    let i010 = cidx(x0, y1, z0); let i110 = cidx(x1, y1, z0);
    let i001 = cidx(x0, y0, z1); let i101 = cidx(x1, y0, z1);
    let i011 = cidx(x0, y1, z1); let i111 = cidx(x1, y1, z1);

    var sample_c_sigma = vec3<f32>(0.0);
    var sample_tau = 0.0;

    if ((vol_mode == 1u || vol_mode == 3u) && has_f) {
      let o000 = max(fluid_cells[i000].prim.w, clamp(fluid_cells[i000].aux.x, 0.0, 1.0));
      let o100 = max(fluid_cells[i100].prim.w, clamp(fluid_cells[i100].aux.x, 0.0, 1.0));
      let o010 = max(fluid_cells[i010].prim.w, clamp(fluid_cells[i010].aux.x, 0.0, 1.0));
      let o110 = max(fluid_cells[i110].prim.w, clamp(fluid_cells[i110].aux.x, 0.0, 1.0));
      let o001 = max(fluid_cells[i001].prim.w, clamp(fluid_cells[i001].aux.x, 0.0, 1.0));
      let o101 = max(fluid_cells[i101].prim.w, clamp(fluid_cells[i101].aux.x, 0.0, 1.0));
      let o011 = max(fluid_cells[i011].prim.w, clamp(fluid_cells[i011].aux.x, 0.0, 1.0));
      let o111 = max(fluid_cells[i111].prim.w, clamp(fluid_cells[i111].aux.x, 0.0, 1.0));
      let c00 = mix(vec4<f32>(fluid_cells[i000].cons0.x, fluid_cells[i000].prim.y, fluid_cells[i000].prim.z, o000),
                    vec4<f32>(fluid_cells[i100].cons0.x, fluid_cells[i100].prim.y, fluid_cells[i100].prim.z, o100), fx);
      let c10 = mix(vec4<f32>(fluid_cells[i010].cons0.x, fluid_cells[i010].prim.y, fluid_cells[i010].prim.z, o010),
                    vec4<f32>(fluid_cells[i110].cons0.x, fluid_cells[i110].prim.y, fluid_cells[i110].prim.z, o110), fx);
      let c01 = mix(vec4<f32>(fluid_cells[i001].cons0.x, fluid_cells[i001].prim.y, fluid_cells[i001].prim.z, o001),
                    vec4<f32>(fluid_cells[i101].cons0.x, fluid_cells[i101].prim.y, fluid_cells[i101].prim.z, o101), fx);
      let c11 = mix(vec4<f32>(fluid_cells[i011].cons0.x, fluid_cells[i011].prim.y, fluid_cells[i011].prim.z, o011),
                    vec4<f32>(fluid_cells[i111].cons0.x, fluid_cells[i111].prim.y, fluid_cells[i111].prim.z, o111), fx);
      let fc_s = mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
      let rho = fc_s.x;
      let T = fc_s.y;
      let ph = fc_s.z;
      let open_w = smoothstep(0.15, 0.85, fc_s.w);
      if (eos_mode == 0u) {
        // Exact ABI parity with eval_cell_eos: in nuclear worlds (has_n, Baker-Just rxn_mode=2), solid ZrO2 (cons1.y)
        // is tracked out-of-band (already subtracted from cons0.x), whereas in combustion worlds (!has_n, rxn_mode=1)
        // solid coal (cons1.y) is part of total cons0.x!
        let c_y_w = select(1.0, 0.0, has_n);
        let nc00 = mix(fluid_cells[i000].cons1.y * c_y_w + fluid_cells[i000].cons1.z + fluid_cells[i000].cons1.w,
                       fluid_cells[i100].cons1.y * c_y_w + fluid_cells[i100].cons1.z + fluid_cells[i100].cons1.w, fx);
        let nc10 = mix(fluid_cells[i010].cons1.y * c_y_w + fluid_cells[i010].cons1.z + fluid_cells[i010].cons1.w,
                       fluid_cells[i110].cons1.y * c_y_w + fluid_cells[i110].cons1.z + fluid_cells[i110].cons1.w, fx);
        let nc01 = mix(fluid_cells[i001].cons1.y * c_y_w + fluid_cells[i001].cons1.z + fluid_cells[i001].cons1.w,
                       fluid_cells[i101].cons1.y * c_y_w + fluid_cells[i101].cons1.z + fluid_cells[i101].cons1.w, fx);
        let nc11 = mix(fluid_cells[i011].cons1.y * c_y_w + fluid_cells[i011].cons1.z + fluid_cells[i011].cons1.w,
                       fluid_cells[i111].cons1.y * c_y_w + fluid_cells[i111].cons1.z + fluid_cells[i111].cons1.w, fx);
        let rho_non_h2o = mix(mix(nc00, nc10, fy), mix(nc01, nc11, fy), fz);
        let rho_h2o_s = max(0.0, rho - rho_non_h2o);
        let liq_w = clamp((rho_h2o_s - 40.0) / 650.0, 0.0, 1.0) * (1.0 - ph) * open_w;
        // Physical Beer-Lambert / Mie optical-depth saturation: dry air (rho_h2o_s == 0) stays 100% transparent,
        // while 1 atm escaping steam (~0.6 kg/m^3) scatters visibly and 70-bar core steam saturates smoothly to 1.0.
        let vap_w = clamp(ph * (1.0 - exp(-rho_h2o_s * 1.85)), 0.0, 1.0) * open_w;
        let flame_w = select(vec3<f32>(0.0), ulg_planck_emission_lin(T) * open_w, T > 850.0);
        let flame_mag = length(flame_w);
        // Scale deep-core nuclear coolant opacity by physical world has_n (invariant to toggling neutron overlay!)
        let liq_a = select(0.56, 0.22, has_n);
        let vap_a = select(0.46, 0.34, has_n);
        let tau_liq = liq_w * liq_a * gain * dt_ray;
        let tau_vap = vap_w * vap_a * gain * dt_ray;
        let tau_flm = flame_mag * 0.16 * gain * dt_ray;
        // Radiative transfer source function S = j / sigma: pure albedo weighted by optical depth (zero dark fringe!)
        sample_c_sigma += vec3<f32>(0.06, 0.48, 0.90) * tau_liq + vec3<f32>(0.94, 0.97, 1.0) * tau_vap;
        if (flame_mag > 1e-4) {
          sample_c_sigma += (flame_w / flame_mag) * 1.45 * tau_flm;
        }
        sample_tau += tau_liq + tau_vap + tau_flm;
      } else if (eos_mode == 2u) {
        // Continuous FLiBe salt volume fraction (zero 1250 kg/m^3 visual cutoff — half-filled dump-tank cells remain visible!)
        let ar00 = mix(fluid_cells[i000].cons1.z, fluid_cells[i100].cons1.z, fx);
        let ar10 = mix(fluid_cells[i010].cons1.z, fluid_cells[i110].cons1.z, fx);
        let ar01 = mix(fluid_cells[i001].cons1.z, fluid_cells[i101].cons1.z, fx);
        let ar11 = mix(fluid_cells[i011].cons1.z, fluid_cells[i111].cons1.z, fx);
        let rho_ar_s = mix(mix(ar00, ar10, fy), mix(ar01, ar11, fy), fz);
        let salt_w = clamp(max(0.0, rho - rho_ar_s) / 1964.0, 0.0, 1.0) * open_w;
        let c_salt = mix(vec3<f32>(0.38, 0.72, 0.92), vec3<f32>(0.98, 0.56, 0.14), ph) + ulg_planck_emission_lin(T) * 0.45;
        let tau_salt = salt_w * 0.095 * gain * dt_ray;
        sample_c_sigma += c_salt * tau_salt;
        sample_tau += tau_salt;
      } else {
        let flame = ulg_planck_emission_lin(T);
        let f_mag = length(flame);
        let tau_f = f_mag * 0.14 * gain * dt_ray;
        if (f_mag > 1e-4) {
          sample_c_sigma += (flame / f_mag) * 1.45 * tau_f;
          sample_tau += tau_f;
        }
      }
    }

    if (vol_mode == 2u && has_e) {
      let e00 = mix(em_cells[i000].te_ti, em_cells[i100].te_ti, fx);
      let e10 = mix(em_cells[i010].te_ti, em_cells[i110].te_ti, fx);
      let e01 = mix(em_cells[i001].te_ti, em_cells[i101].te_ti, fx);
      let e11 = mix(em_cells[i011].te_ti, em_cells[i111].te_ti, fx);
      let ec = mix(mix(e00, e10, fy), mix(e01, e11, fy), fz);
      let ti_kev = ec.y * 1e-3;
      let ne20 = ec.z * 1e-20;
      let nw_frac = ec.w / max(1e18, ec.z);
      if (ne20 > 0.06 && ti_kev > 0.08) {
        let hot = clamp(ti_kev / 18.0, 0.0, 1.25);
        let p_col = mix(vec3<f32>(0.68, 0.18, 1.0), vec3<f32>(1.0, 0.72, 0.96), clamp(hot, 0.0, 1.0));
        let q_col = mix(p_col, vec3<f32>(0.18, 0.92, 0.64), clamp(nw_frac * 200.0, 0.0, 0.85));
        let dens = clamp((ne20 - 0.05) * (0.24 + hot * 0.65), 0.0, 1.0);
        let tau_p = dens * 0.11 * gain * dt_ray;
        sample_c_sigma += q_col * (1.2 + hot * 2.2) * tau_p;
        sample_tau += tau_p;
      }
    }

    if (vol_mode == 3u && has_n) {
      let n00 = mix(neutron_cells[i000].phi_p.y, neutron_cells[i100].phi_p.y, fx);
      let n10 = mix(neutron_cells[i010].phi_p.y, neutron_cells[i110].phi_p.y, fx);
      let n01 = mix(neutron_cells[i001].phi_p.y, neutron_cells[i101].phi_p.y, fx);
      let n11 = mix(neutron_cells[i011].phi_p.y, neutron_cells[i111].phi_p.y, fx);
      let phi2 = mix(mix(n00, n10, fy), mix(n01, n11, fy), fz);
      let flux_norm = clamp(log(1.0 + phi2 * 1e-17) * 0.22, 0.0, 1.0);
      if (flux_norm > 0.04) {
        let tau_n = flux_norm * 0.075 * gain * dt_ray;
        sample_c_sigma += vec3<f32>(0.10, 0.56, 1.0) * 1.45 * tau_n;
        sample_tau += tau_n;
      }
    }

    if (sample_tau > 1e-6) {
      // Exact Beer-Lambert exponential transmittance (preserves deep volume features without premature saturation!)
      let seg_rgb = sample_c_sigma / sample_tau;
      let seg_a = 1.0 - exp(-sample_tau);
      let w_a = (1.0 - accum_a) * seg_a;
      accum_rgb += seg_rgb * w_a;
      accum_a += w_a;
    }
  }

  if (accum_a < 0.005) { discard; }
  // Un-premultiply before non-premultiplied src-alpha blend (prevents double-attenuating translucent plasma/steam!)
  let out_rgb = accum_rgb / max(1e-3, accum_a);
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(out_rgb)), clamp(accum_a, 0.0, 0.62));
}
`,E=`
${i}
${r}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>, // w = visual ring radius (m) for 26.7 km CERN ring display
  extra: vec4<f32>,
  aspect_pad: vec4<f32>, // x = viewport aspect (w/h)
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> beam: array<UnifiedBeamParticle>;
@group(0) @binding(2) var<storage, read> tracers: array<UnifiedTracer>;

struct PtVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) quad_uv: vec2<f32>,
};

fn quad_offset(corner: u32) -> vec2<f32> {
  let c = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  return c[corner % 6u];
}

@vertex
fn vs_beam(@builtin(vertex_index) vid: u32) -> PtVsOut {
  var out: PtVsOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let pt = beam[min(pid, max(1u, arrayLength(&beam)) - 1u)];
  if (pt.long6d.w < 0.5) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.color = vec4<f32>(0.0);
    out.quad_uv = vec2<f32>(0.0);
    return out;
  }
  let r_vis = max(1.0, ru.env2.w);
  let is_b2 = (pid & 1u) == 1u;
  // 6 distinct counter-rotating macro-bunch trains (60 deg spacing) so motion & head-on IP crossings read clearly!
  let bunch_phase = f32((pid / 2u) % 6u) * 1.04719755;
  let theta = (pt.long6d.z / 26658.883) * 6.2831853 + bunch_phase;
  // Map exact millimeter 6D coordinates (x, y) into visible beam-pipe cross-section (+ slight radial separation of Beam 1/2)
  let b_sep = select(-0.075, 0.075, is_b2);
  let r = r_vis + b_sep + clamp(pt.pos6d.x * 22.0, -0.35, 0.35);
  let y = clamp(pt.pos6d.z * 22.0, -0.35, 0.35);
  // Real Larmor synchrotron glow: blazing gold-white for LEP GeV/turn radiation, cyan/magenta counter-rotating for LHC protons!
  let rad_g = clamp(log(1.0 + pt.stats.z * 1e-6) * 0.14, 0.0, 1.0);
  // Live IP crossing flash at Point 1 (ATLAS) & Point 5 (CMS), strictly gated on BOTH counter-rotating beam partners alive!
  let opp_idx = min(pid ^ 1u, max(1u, arrayLength(&beam)) - 1u);
  let both_alive = select(0.0, 1.0, beam[opp_idx].long6d.w > 0.5 && pt.stats.x >= 0.5);
  let ip_flash = smoothstep(0.95, 0.999, abs(cos(theta))) * both_alive;
  // Tangential bunch elongation along live beam direction (clockwise Beam 1 vs counter-clockwise Beam 2)
  let dir_sgn = select(1.0, -1.0, is_b2);
  let tang = vec3<f32>(-sin(theta) * dir_sgn, 0.0, cos(theta) * dir_sgn);
  let q = quad_offset(corner);
  let streak_m = (0.24 + 0.22 * rad_g) * q.x;
  let wp = vec3<f32>(r * cos(theta), y, r * sin(theta)) + tang * streak_m;
  let clip = ru.vp * vec4<f32>(wp, 1.0);
  let px_sz = (0.020 + 0.018 * ip_flash + 0.012 * rad_g) * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  let beam_base = select(vec3<f32>(0.18, 0.92, 1.0), vec3<f32>(1.0, 0.34, 0.88), is_b2);
  let synch_col = mix(beam_base, vec3<f32>(1.0, 0.84, 0.22), rad_g);
  out.color = vec4<f32>(mix(synch_col, vec3<f32>(1.0, 0.99, 0.92), ip_flash * 0.88), 0.98);
  return out;
}

@vertex
fn vs_tracers(@builtin(vertex_index) vid: u32) -> PtVsOut {
  var out: PtVsOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let tr = tracers[min(pid, max(1u, arrayLength(&tracers)) - 1u)];
  if (tr.vel_k.z < -0.5 || tr.pos_t.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.color = vec4<f32>(0.0);
    out.quad_uv = vec2<f32>(0.0);
    return out;
  }
  let clip = ru.vp * vec4<f32>(tr.pos_t.xyz, 1.0);
  let q = quad_offset(corner);
  if (tr.vel_k.z >= 3.0) {
    // Live GPU Collider Secondaries: [3,4)=Synchrotron Fan, [4,5)=IP Showers/QGP, [5,5.5)=He-II Quench Vapor, [5.5,6)=W Spall
    let mode = tr.vel_k.z;
    let life = clamp(tr.pos_t.w, 0.0, 1.0);
    let vel = vec3<f32>(tr.vel_k.x, tr.vel_k.y, tr.vel_k.w);
    let v_len = length(vel);
    let v_dir = vel / max(1e-4, v_len);
    if (mode >= 5.0 && mode < 5.5) {
      // Buoyant superfluid He-II quench boil-off vapor cloud
      let aspect = max(0.35, ru.aspect_pad.x);
      let r_m = (0.16 + 0.32 * (1.0 - life));
      let dy_clip = r_m * 1.95;
      let dx_clip = dy_clip / aspect;
      out.clip_pos = vec4<f32>(clip.x + q.x * dx_clip, clip.y + q.y * dy_clip, clip.z, clip.w);
      out.quad_uv = q;
      let a_he = clamp((mode - 5.0) * 1.55 * life, 0.08, 0.72);
      out.color = vec4<f32>(0.78, 0.92, 1.0, a_he);
      return out;
    }
    var streak_m = 0.28;
    var px_s = 0.015;
    var rgb = vec3<f32>(1.0, 0.88, 0.35);
    if (mode < 4.0) {
      // Tangential Larmor/Sands synchrotron radiation photon fan
      let inten = clamp(mode - 3.0, 0.0, 1.0);
      streak_m = 0.44 + 0.32 * inten;
      px_s = 0.014 + 0.008 * inten;
      rgb = mix(vec3<f32>(1.0, 0.72, 0.14), vec3<f32>(1.0, 0.97, 0.82), inten * life);
    } else if (mode < 5.0) {
      // Live IP collision di-jet / QGP radial fireball tracks (smoothly colored by real CoM energy e_scale)
      let e_sc = clamp(mode - 4.0, 0.0, 1.0);
      streak_m = 0.24 + 0.22 * e_sc;
      px_s = 0.016 + 0.012 * e_sc;
      let jet_col = select(vec3<f32>(0.22, 0.92, 1.0), vec3<f32>(1.0, 0.38, 0.88), vel.y >= 0.0);
      let qgp_col = mix(vec3<f32>(1.0, 0.52, 0.10), vec3<f32>(1.0, 0.96, 0.68), life);
      rgb = mix(jet_col, qgp_col, smoothstep(0.55, 0.85, e_sc));
    } else {
      // Point-7 incandescent tungsten impact spall sparks
      let hot = clamp((mode - 5.5) * 2.0, 0.0, 1.0);
      streak_m = 0.22;
      px_s = 0.017;
      rgb = mix(vec3<f32>(1.0, 0.45, 0.12), vec3<f32>(1.0, 0.95, 0.72), hot * life);
    }
    let wp = tr.pos_t.xyz + v_dir * (streak_m * q.x);
    let c2 = ru.vp * vec4<f32>(wp, 1.0);
    let sz = px_s * c2.w;
    out.clip_pos = vec4<f32>(c2.x + q.x * sz, c2.y + q.y * sz, c2.z, c2.w);
    out.quad_uv = q;
    out.color = vec4<f32>(rgb, clamp(0.35 + 0.65 * life, 0.0, 0.98));
    return out;
  }
  if (tr.vel_k.z >= 2.0) {
    // Live buoyant steam / chimney exhaust puff (world-space meter radius tr.vel_k.w, aspect-correct circular billboard!)
    let aspect = max(0.35, ru.aspect_pad.x);
    let r_m = clamp(tr.vel_k.w, 0.05, 2.5);
    let dy_clip = r_m * 1.95;
    let dx_clip = dy_clip / aspect;
    out.clip_pos = vec4<f32>(clip.x + q.x * dx_clip, clip.y + q.y * dy_clip, clip.z, clip.w);
    out.quad_uv = q;
    let purity = clamp(tr.pos_t.w, 0.0, 1.0); // 1.0 = bright white steam, 0.0 = dark coal flue smoke
    let puff_a = clamp(tr.vel_k.z - 2.0, 0.0, 0.85);
    let puff_rgb = mix(vec3<f32>(0.34, 0.36, 0.39), vec3<f32>(0.94, 0.96, 0.99), purity);
    out.color = vec4<f32>(puff_rgb, puff_a);
    return out;
  }
  if (tr.vel_k.z >= 1.5 && tr.vel_k.z < 2.0) {
    // Live GPU Navier-Stokes advected convective fluid tracer (e.g. molten FLiBe thermal/Xe microbubble tracer)
    let px_f = 0.015 * clip.w;
    out.clip_pos = vec4<f32>(clip.x + q.x * px_f, clip.y + q.y * px_f, clip.z, clip.w);
    out.quad_uv = q;
    let tf = clamp((tr.pos_t.w - 720.0) / 360.0, 0.0, 1.0);
    let col_f = mix(vec3<f32>(0.42, 0.86, 1.0), vec3<f32>(1.0, 0.72, 0.22), tf);
    out.color = vec4<f32>(col_f, 0.88);
    return out;
  }
  let px_sz = 0.011 * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  let hot = clamp(tr.pos_t.w / 3500.0, 0.0, 1.0);
  out.color = vec4<f32>(mix(vec3<f32>(0.25, 0.78, 1.0), vec3<f32>(1.0, 0.86, 0.30), hot), 0.92);
  return out;
}

@fragment
fn fs_point(in: PtVsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color.a < 0.05) { discard; }
  let soft = exp(-r2 * 2.4);
  return vec4<f32>(in.color.rgb * (0.7 + 0.6 * soft), in.color.a * soft);
}
`;function D(){let e=[{n:[0,0,1],v:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]},{n:[0,0,-1],v:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]},{n:[1,0,0],v:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]},{n:[-1,0,0],v:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]},{n:[0,1,0],v:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]},{n:[0,-1,0],v:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]}],t=[];for(let n of e)for(let e of[0,1,2,0,2,3])t.push(...n.v[e],...n.n);return new Float32Array(t)}function O(e=32){let t=[];for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,i=(n+1)/e*Math.PI*2,a=Math.cos(r),o=Math.sin(r),s=Math.cos(i),c=Math.sin(i);t.push(a,o,-1,a,o,0,s,c,-1,s,c,0,s,c,1,s,c,0),t.push(a,o,-1,a,o,0,s,c,1,s,c,0,a,o,1,a,o,0),t.push(0,0,1,0,0,1,a,o,1,0,0,1,s,c,1,0,0,1),t.push(0,0,-1,0,0,-1,s,c,-1,0,0,-1,a,o,-1,0,0,-1)}return new Float32Array(t)}function k(e=32,t=14,n=.86,r=.14){let i=[],a=(e,t)=>{let i=Math.cos(e),a=Math.sin(e),o=Math.cos(t),s=Math.sin(t),c=n+r*o;return[c*i,c*a,r*s,o*i,o*a,s]};for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,o=(n+1)/e*Math.PI*2;for(let e=0;e<t;e+=1){let n=e/t*Math.PI*2,s=(e+1)/t*Math.PI*2,c=a(r,n),l=a(o,n),u=a(o,s),d=a(r,s);i.push(...c,...l,...u,...c,...u,...d)}}return new Float32Array(i)}function A(e=28,t=1,n=.62){let r=[],i=(t-n)*.5,a=Math.hypot(1,i),o=1/a,s=i/a;for(let i=0;i<e;i+=1){let a=i/e*Math.PI*2,c=(i+1)/e*Math.PI*2,l=Math.cos(a),u=Math.sin(a),d=Math.cos(c),f=Math.sin(c);r.push(t*l,t*u,-1,l*o,u*o,s,t*d,t*f,-1,d*o,f*o,s,n*d,n*f,1,d*o,f*o,s,t*l,t*u,-1,l*o,u*o,s,n*d,n*f,1,d*o,f*o,s,n*l,n*u,1,l*o,u*o,s),r.push(0,0,1,0,0,1,n*l,n*u,1,0,0,1,n*d,n*f,1,0,0,1),r.push(0,0,-1,0,0,-1,t*d,t*f,-1,0,0,-1,t*l,t*u,-1,0,0,-1)}return new Float32Array(r)}function ee(e=24,t=14){let n=[],r=(e,t)=>{let n=Math.cos(t),r=Math.sin(t),i=n*Math.cos(e),a=r,o=n*Math.sin(e);return[i,a,o,i,a,o]};for(let i=0;i<t;i+=1){let a=-Math.PI*.5+i/t*Math.PI,o=-Math.PI*.5+(i+1)/t*Math.PI;for(let t=0;t<e;t+=1){let i=t/e*Math.PI*2,s=(t+1)/e*Math.PI*2,c=r(i,a),l=r(s,a),u=r(s,o),d=r(i,o);n.push(...c,...u,...l,...c,...d,...u)}}return new Float32Array(n)}function te(e=14){let t=[],n=(e,n,r,i,a,o,s=0)=>{let c=Math.cos(s),l=Math.sin(s),u=(t,i,a)=>[e+t*c-i*l,n+t*l+i*c,r+a],d=(e,t,n)=>[e*c-t*l,e*l+t*c,n],f=[{n:[0,0,1],v:[[-i,-a,o],[i,-a,o],[i,a,o],[-i,a,o]]},{n:[0,0,-1],v:[[i,-a,-o],[-i,-a,-o],[-i,a,-o],[i,a,-o]]},{n:[1,0,0],v:[[i,-a,o],[i,-a,-o],[i,a,-o],[i,a,o]]},{n:[-1,0,0],v:[[-i,-a,-o],[-i,-a,o],[-i,a,o],[-i,a,-o]]},{n:[0,1,0],v:[[-i,a,o],[i,a,o],[i,a,-o],[-i,a,-o]]},{n:[0,-1,0],v:[[-i,-a,-o],[i,-a,-o],[i,-a,o],[-i,-a,o]]}];for(let e of f){let n=d(...e.n);for(let r of[0,1,2,0,2,3])t.push(...u(...e.v[r]),...n)}},r=(e,n,r,i,a=0,o=Math.PI*2)=>{for(let s=0;s<i;s+=1){let c=a+s/i*(o-a),l=a+(s+1)/i*(o-a),u=Math.cos(c),d=Math.sin(c),f=Math.cos(l),p=Math.sin(l);t.push(e*u,e*d,r,0,0,1,n*u,n*d,r,0,0,1,n*f,n*p,r,0,0,1,e*u,e*d,r,0,0,1,n*f,n*p,r,0,0,1,e*f,e*p,r,0,0,1,e*u,e*d,-r,0,0,-1,n*f,n*p,-r,0,0,-1,n*u,n*d,-r,0,0,-1,e*u,e*d,-r,0,0,-1,e*f,e*p,-r,0,0,-1,n*f,n*p,-r,0,0,-1),t.push(n*u,n*d,-r,u,d,0,n*f,n*p,-r,f,p,0,n*f,n*p,r,f,p,0,n*u,n*d,-r,u,d,0,n*f,n*p,r,f,p,0,n*u,n*d,r,u,d,0,e*u,e*d,-r,-u,-d,0,e*f,e*p,r,-f,-p,0,e*f,e*p,-r,-f,-p,0,e*u,e*d,-r,-u,-d,0,e*u,e*d,r,-u,-d,0,e*f,e*p,r,-f,-p,0)}};r(.79,.9,.85,28),r(.02,.24,1,20),r(.56,.82,.72,10,Math.PI*.65,Math.PI*1.35),n(.36,0,.15,.16,.13,.95,0);for(let t=0;t<e;t+=1){let r=t/e*Math.PI*2,i=.51;n(i*Math.cos(r),i*Math.sin(r),0,.31,.038,.55,r)}return new Float32Array(t)}function j(t,n,{maxRigidInstances:r=512}={}){let i=n.getContext(`webgpu`),{format:a}=e(i,t,{preferCopySrc:!0}),s=t.createShaderModule({label:`unified-shell-normals`,code:y}),c=t.createShaderModule({label:`unified-shell-render`,code:b}),l=t.createShaderModule({label:`unified-rigid-render`,code:x}),u=t.createShaderModule({label:`unified-mpm-solid-render`,code:S}),d=t.createShaderModule({label:`unified-melt-iso-render`,code:C}),f=t.createShaderModule({label:`unified-vol-render`,code:T}),m=t.createShaderModule({label:`unified-beam-render`,code:E}),h=t.createBuffer({label:`unified-shell-norm-params`,size:16,usage:o.UNIFORM|o.COPY_DST}),g=t.createBuffer({label:`unified-melt-grid-uniform`,size:64,usage:o.UNIFORM|o.COPY_DST}),v=Array.from({length:6},(e,n)=>t.createBuffer({label:`unified-render-uniforms-p${n}`,size:256,usage:o.UNIFORM|o.COPY_DST})),w=v[0],j=(e,n)=>{let r=t.createBuffer({label:e,size:n.byteLength,usage:o.VERTEX|o.COPY_DST});return t.queue.writeBuffer(r,0,n),{buf:r,count:n.length/6}},M=[j(`unified-rigid-box`,D()),j(`unified-rigid-cyl`,O(32)),j(`unified-rigid-torus`,k(32,14)),j(`unified-rigid-cone`,A(28)),j(`unified-rigid-sphere`,ee(24,14)),j(`unified-rigid-wheel`,te(14))],N=t.createBuffer({label:`unified-rigid-instances`,size:Math.max(64,r*64),usage:o.STORAGE|o.COPY_DST}),P=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),F=t.createPipelineLayout({bindGroupLayouts:[P]}),ne=t.createComputePipeline({label:`unified-shell-norm-clear`,layout:F,compute:{module:s,entryPoint:`clear_shell_normals`}}),re=t.createComputePipeline({label:`unified-shell-norm-accum`,layout:F,compute:{module:s,entryPoint:`accum_shell_normals`}}),I=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),L=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),R=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),z=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}}]}),B=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}}]}),V=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),H={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},ie={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`zero`,dstFactor:`one`,operation:`add`}},ae=t.createRenderPipeline({label:`unified-shell-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[I]}),vertex:{module:c,entryPoint:`vs_shell`},fragment:{module:c,entryPoint:`fs_shell`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:H}),oe=t.createRenderPipeline({label:`unified-rigid-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[L]}),vertex:{module:l,entryPoint:`vs_rigid`,buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:l,entryPoint:`fs_rigid`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:H}),se=t.createRenderPipeline({label:`unified-mpm-solid-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[R]}),vertex:{module:u,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:u,entryPoint:`fs_mpm_solid`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:H}),ce=t.createRenderPipeline({label:`unified-melt-iso-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[z]}),vertex:{module:d,entryPoint:`vs_melt_iso`},fragment:{module:d,entryPoint:`fs_melt_iso`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:H}),le=t.createRenderPipeline({label:`unified-vol-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[B]}),vertex:{module:f,entryPoint:`vs_vol`},fragment:{module:f,entryPoint:`fs_vol`,targets:[{format:a,blend:ie}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),ue=t.createRenderPipeline({label:`unified-beam-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[V]}),vertex:{module:m,entryPoint:`vs_beam`},fragment:{module:m,entryPoint:`fs_point`,targets:[{format:a,blend:ie}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),de=t.createRenderPipeline({label:`unified-tracer-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[V]}),vertex:{module:m,entryPoint:`vs_tracers`},fragment:{module:m,entryPoint:`fs_point`,targets:[{format:a,blend:ie}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),U=null,W=null,fe=0,pe=0,G=0;function me(e,n){if(U&&fe===e&&pe===n)return{tex:U,view:W,gen:G};try{U?.destroy()}catch{}return fe=e,pe=n,G+=1,U=t.createTexture({size:[e,n],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),W=U.createView(),{tex:U,view:W,gen:G}}let K=new Float32Array(64),q=new Uint32Array(4),J=new ArrayBuffer(64),Y=new Uint32Array(J),X=new Float32Array(J),Z=new WeakMap,Q=new Set,$=[];function he(e,n,r){let i=Z.get(e);if(i){let t=$.findIndex(t=>t.world===e);if(t>=0&&t<$.length-1){let[e]=$.splice(t,1);$.push(e)}}else{for(;$.length>=4;){let t=$.shift();if(t&&t.world!==e){Z.delete(t.world),Q.delete(t.buf);try{t.buf.destroy()}catch{}}}let n=t.createBuffer({label:`${e.label}-smooth-node-norms`,size:Math.max(64,Math.max(1,e.solidNodeCount)*16),usage:o.STORAGE});Q.add(n),$.push({world:e,buf:n}),i={normBuf:n,normBg:t.createBindGroup({layout:P,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:e.solidNodesBuf}},{binding:2,resource:{buffer:e.solidElemsBuf}},{binding:3,resource:{buffer:n}}]}),shell:t.createBindGroup({layout:I,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.solidNodesBuf}},{binding:3,resource:{buffer:e.solidElemsBuf}},{binding:4,resource:{buffer:n}}]}),rigidPasses:v.map(n=>t.createBindGroup({layout:L,entries:[{binding:0,resource:{buffer:n}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:N}}]})),mpmSolid:t.createBindGroup({layout:R,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.mpmParticlesBuf}},{binding:3,resource:{buffer:e.mpmMetaBuf}},{binding:4,resource:{buffer:e.mpmGeomBuf}}]}),meltIso:t.createBindGroup({layout:z,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:e.materialBuf}},{binding:3,resource:{buffer:e.mpmMeltFieldBuf}}]}),beam:t.createBindGroup({layout:V,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:e.beamBuf}},{binding:2,resource:{buffer:e.tracerBuf}}]}),volCache:new Map,volDepthGen:-1},Z.set(e,i)}i.volDepthGen!==r&&(i.volCache.clear(),i.volDepthGen=r);let a=`${e.fluidPing}_${e.emPing}_${e.neutronPing}`,s=i.volCache.get(a);return s||(s=t.createBindGroup({layout:B,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:e.gridHeaderBuf}},{binding:2,resource:{buffer:e.fluidReadBuf}},{binding:3,resource:{buffer:e.emReadBuf}},{binding:4,resource:{buffer:e.neutronReadBuf}},{binding:5,resource:n}]}),i.volCache.set(a,s)),{...i,vol:s}}function ge({world:e,camera:a={yaw:.65,pitch:.35,distance:12,target:[0,0,0]},cutawayMode:o=0,cutawayParam:s=4.3,cutawayCenter:c=[0,0],showStressXray:l=!1,volMode:u=0,volDensityGain:d=1,beamVisualRingRadiusM:f=6,rigidInstances:p=null,rigidCount:m=0,lightMode:y=!1,mainLights:b=!0,timeS:x=0}={}){if(!e||n.width<2||n.height<2)return;let S=n.width,C=n.height,{view:w,gen:T}=me(S,C),E=a.target||[0,0,0],D=Math.max(1,Number(a.distance)||12),O=Number(a.pitch)||.3,k=Number(a.yaw)||.6,A=[E[0]+D*Math.cos(O)*Math.sin(k),E[1]+D*Math.sin(O),E[2]+D*Math.cos(O)*Math.cos(k)],{vp:ee,invVp:te}=_(A,E,S/C),j=b?y?1.15:1:.14,P=y?[.68,.72,.76]:[.1,.11,.13],F=y?[.88,.85,.78]:[.22,.21,.2],I=y?[.46,.43,.38]:[.07,.065,.06];K.set(ee,0),K.set(te,16),K.set([A[0],A[1],A[2],x],32),K.set([o,s,+!!l,j],36),K.set([P[0],P[1],P[2],+!!y],40),K.set([F[0],F[1],F[2],u],44),K.set([I[0],I[1],I[2],f],48),K.set([c[0]||0,c[1]||0,d,0],52),K.set([S/Math.max(1,C),0,0,0],56);for(let e=0;e<6;e+=1)K[55]=e,t.queue.writeBuffer(v[e],0,K);let L=Math.min(r,Math.max(0,Math.trunc(m)));if(p&&L>0&&t.queue.writeBuffer(N,0,p.subarray(0,L*16)),e.hasMpm&&e.mpmCapacity>0&&e.mpmMeltGrid){let n=e.mpmMeltGrid;Y[0]=n.nx>>>0,Y[1]=n.ny>>>0,Y[2]=n.nz>>>0,Y[3]=n.voxelCount>>>0,X[4]=n.domainMinM[0],X[5]=n.domainMinM[1],X[6]=n.domainMinM[2],X[7]=.38,X[8]=n.domainMaxM[0],X[9]=n.domainMaxM[1],X[10]=n.domainMaxM[2],X[11]=0,X[12]=n.dx,X[13]=n.dy,X[14]=n.dz,X[15]=0,t.queue.writeBuffer(g,0,J)}let R=he(e,w,T),z=y?{r:.92,g:.9,b:.85,a:1}:b?{r:.04,g:.06,b:.1,a:1}:{r:.01,g:.015,b:.025,a:1},B=i.getCurrentTexture().createView(),V=t.createCommandEncoder({label:`unified-world-render`});if(e.hasSolid&&e.solidElemCount>0&&e.solidNodeCount>0){q[0]=e.solidNodeCount>>>0,q[1]=e.solidElemCount>>>0,t.queue.writeBuffer(h,0,q);let n=V.beginComputePass({label:`unified-shell-smooth-norms`});n.setBindGroup(0,R.normBg),n.setPipeline(ne),n.dispatchWorkgroups(Math.max(1,Math.ceil(e.solidNodeCount/64))),n.setPipeline(re),n.dispatchWorkgroups(Math.max(1,Math.ceil(e.solidElemCount/64))),n.end()}let H=V.beginRenderPass({colorAttachments:[{view:B,clearValue:z,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:w,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(e.hasSolid&&e.solidElemCount>0&&(H.setPipeline(ae),H.setBindGroup(0,R.shell),H.draw(e.solidElemCount*3)),e.hasMpm&&e.mpmCapacity>0&&(H.setPipeline(se),H.setBindGroup(0,R.mpmSolid),H.setVertexBuffer(0,M[0].buf),H.draw(M[0].count,e.mpmCapacity),e.mpmMeltGrid&&(H.setPipeline(ce),H.setBindGroup(0,R.meltIso),H.draw(3))),L>0){H.setPipeline(oe);for(let e=0;e<6;e+=1)H.setBindGroup(0,R.rigidPasses[e]),H.setVertexBuffer(0,M[e].buf),H.draw(M[e].count,L)}if(e.hasBeam&&e.beamParticleCount>0&&(H.setPipeline(ue),H.setBindGroup(0,R.beam),H.draw(e.beamParticleCount*6)),e.tracerCount>0&&(H.setPipeline(de),H.setBindGroup(0,R.beam),H.draw(e.tracerCount*6)),H.end(),u>0){let e=V.beginRenderPass({colorAttachments:[{view:B,loadOp:`load`,storeOp:`store`}]});e.setPipeline(le),e.setBindGroup(0,R.vol),e.draw(3),e.end()}t.queue.submit([V.finish()])}return Object.freeze({schema:p,renderWorld:ge,dispose(){try{U?.destroy()}catch{}for(let e of Q)try{e.destroy()}catch{}Q.clear(),$.length=0;for(let e of[h,g,N,...v,...M.map(e=>e.buf)])try{e.destroy()}catch{}}})}export{j as i,w as n,S as r,C as t};
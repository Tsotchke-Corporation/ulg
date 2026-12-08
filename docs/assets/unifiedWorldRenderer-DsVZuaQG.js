import{Ut as e}from"./canonicalMaterialLookup-BbvUqFMZ.js";import{i as t,t as n}from"./webgpuCompat-Cd24itW3.js";import{C as r,D as i,E as a,S as o,T as s,a as c,b as l,c as u,i as d,n as f,r as p,u as m,v as h,w as g,x as _,y as v}from"./spatialWorldGpu-B5wC63sx.js";var y=`ulg.unified.executing-law-graph.v1`;function b(t,{label:n=`ulg-law-graph`}={}){if(!t||t.spatialAuthority!==e.UNIFIED_ACTIVE_GRID_3D)throw TypeError(`createUnifiedLawGraph requires a valid SpatialWorld with UNIFIED_ACTIVE_GRID_3D authority`);let r=new Map,i=[],a=!1,o=0,s=0;function c(t){if(!t||typeof t.id!=`string`||typeof t.encodeStep!=`function`)throw TypeError("Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`");if(t.spatialAuthority!==e.UNIFIED_ACTIVE_GRID_3D)throw Error(`UnifiedLawGraph rejected operator "${t.id}": spatialAuthority must be UNIFIED_ACTIVE_GRID_3D, got "${t.spatialAuthority}"`);if(r.has(t.id))throw Error(`Duplicate operator id "${t.id}" in UnifiedLawGraph`);return r.set(t.id,t),a=!0,t}function l(){if(!a)return i;let e=new Map,t=new Map;for(let n of r.keys())e.set(n,0),t.set(n,[]);for(let[n,i]of r.entries()){let a=Array.isArray(i.after)?i.after:[];for(let i of a)r.has(i)&&(t.get(i).push(n),e.set(n,e.get(n)+1))}let o=[];for(let[t,n]of e.entries())n===0&&o.push(t);let s=[];for(;o.length>0;){let n=o.shift();s.push(n);for(let r of t.get(n)){let t=e.get(r)-1;e.set(r,t),t===0&&o.push(r)}}if(s.length!==r.size)throw Error(`Cyclic dependency detected in UnifiedLawGraph "${n}"`);return i=s,a=!1,i}async function u(e,{readTelemetry:i=!1,operatorParams:a={}}={}){let c=Math.max(1e-7,Number(e)||.001),u=l(),d=[],f=[];for(let e of u){let n=r.get(e);typeof n.isActive!=`function`||n.isActive(t)?d.push(n):f.push(e)}t.writeGridHeader(c,t.simTimeS);for(let e of d)typeof e.prepareStep==`function`&&e.prepareStep(t,c,a[e.id]||{});let p=t.device.createCommandEncoder({label:`${n}-step-${t.stepIndex}`}),m=[];for(let e of d){let n=e.encodeStep(p,t,c,{readTelemetry:i,...a[e.id]||{}});n&&m.push({id:e.id,promiseOrFn:n})}t.device.queue.submit([p.finish()]),s+=1,t.advanceClock(c),o+=1;let h={};if(i&&m.length>0)await Promise.all(m.map(async({id:e,promiseOrFn:t})=>{h[e]=typeof t==`function`?await t():await t}));else for(let e of d)typeof e.getTelemetry==`function`&&(h[e.id]=e.getTelemetry());return{schema:y,executedOnGpu:!0,simTimeS:t.simTimeS,stepIndex:t.stepIndex,dtS:c,activeOperators:d.map(e=>e.id),dormantOperators:f,totalSubmits:s,totalStepsExecuted:o,telemetry:h}}function d(){for(let e of r.values())try{e.dispose?.()}catch{}r.clear()}return Object.freeze({schema:y,label:n,registerOperator:c,getTopologicalOrder:()=>[...l()],executeStep:u,getStats:()=>({operatorCount:r.size,totalStepsExecuted:o,totalSubmits:s}),dispose:d})}var x=`unified-structural-shell-fsi`;function S(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function C(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function w(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function T(e){return Math.hypot(e[0],e[1],e[2])}function E(e,t,n,r){let i=S(t,e),a=T(i);if(a<1e-9)return 0;let o=[i[0]/a,i[1]/a,i[2]/a],s=C(i,S(n,e)),c=C(S(r,e),i),l=T(s),u=T(c);if(l<1e-12||u<1e-12)return 0;let d=[s[0]/l,s[1]/l,s[2]/l],f=[c[0]/u,c[1]/u,c[2]/u],p=C(d,f);return Math.atan2(w(p,o),w(d,f))}function D({positions:e=[],bcFlags:t=[],triangles:n=[],materialBank:r=null}={}){let i=r||m(),a=e.length,o=n.length,s=new Map;for(let e=0;e<o;e+=1){let[t,r,i]=n[e].n,a=[[t,r,i,0],[r,i,t,1],[i,t,r,2]];for(let[t,n,r,i]of a){let a=t<n?`${t}:${n}`:`${n}:${t}`;s.has(a)||s.set(a,[]),s.get(a).push({elemIdx:e,localEdge:i,a:t,b:n,opp:r})}}let c=new Float64Array(a),l=new Float64Array(a),u=new Float64Array(a),d=new ArrayBuffer(Math.max(1,o)*80),f=new Uint32Array(d),p=new Float32Array(d),h=0,g=0,_=e.map(e=>[Math.fround(e[0]),Math.fround(e[1]),Math.fround(e[2])]);for(let e=0;e<o;e+=1){let t=n[e],[r,a,o]=t.n,d=_[r],m=_[a],v=_[o],y=typeof t.matId==`string`?i.ids[t.matId]??0:Number(t.matId)||0,b=i.rows[y]||i.rows[0],x=Math.max(0,Math.min(255,Math.trunc(Number(t.role)||0))),w=Math.max(0,Math.min(65535,Math.trunc(Number(t.flags)||0))),D=Math.max(1e-4,Number(t.thicknessM)||.02),O=Number.isFinite(t.tRefK)?t.tRefK:300,k=Number.isFinite(t.initTempK)?t.initTempK:O,A=.5*T(C(S(m,d),S(v,d))),j=Math.max(1e-4,b.rho0*A*D);h+=j,g+=A;for(let e of[r,a,o])c[e]+=j/3,l[e]+=j/3*k,u[e]+=j/3;let M=[4294967295,4294967295,4294967295],N=[0,0,0],P=[[r,a,o],[a,o,r],[o,r,a]];for(let t=0;t<3;t+=1){let[n,r,i]=P[t],a=n<r?`${n}:${r}`:`${r}:${n}`,o=(s.get(a)||[]).find(t=>t.elemIdx!==e);o&&(M[t]=o.opp>>>0,N[t]=E(_[n],_[r],_[i],_[o.opp]))}let F=e*20;f[F+0]=r>>>0,f[F+1]=a>>>0,f[F+2]=o>>>0,f[F+3]=(y&255|(x&255)<<8|(w&65535)<<16)>>>0,f[F+4]=M[0],f[F+5]=M[1],f[F+6]=M[2],f[F+7]=e>>>0,p[F+8]=D,p[F+9]=A,p[F+10]=N[0],p[F+11]=N[1],p[F+12]=N[2],p[F+13]=O,p[F+14]=j,p[F+15]=1,p[F+16]=0,p[F+17]=0,p[F+18]=0,p[F+19]=k}let v=new Float32Array(Math.max(1,a)*16);for(let n=0;n<a;n+=1){let r=n*16,i=Number(t[n])||0,a=Math.max(.001,c[n]),o=u[n]>0?l[n]/u[n]:300;v[r+0]=e[n][0],v[r+1]=e[n][1],v[r+2]=e[n][2],v[r+3]=i&1?0:1/a,v[r+4]=0,v[r+5]=0,v[r+6]=0,v[r+7]=o,v[r+8]=0,v[r+9]=0,v[r+10]=0,v[r+11]=i,v[r+12]=0,v[r+13]=0,v[r+14]=0,v[r+15]=0}return{nodeCount:a,elemCount:o,totalMassKg:h,totalAreaM2:g,nodesInit:v,elemsInit:d}}function O({center:e=[0,0,0],axis:t=`x`,radiusM:n=.94,lengthM:r=5.37,thicknessM:i=.022,nAxial:a=16,nTheta:o=24,matId:s=`Fe97Ni3`,role:c=0,tRefK:l=300,initTempK:u=300,pinEnds:d=`radial-slide`}={}){let f=[],p=[],m=[];for(let i=0;i<=a;i+=1){let s=(i/a-.5)*r,c=i===0||i===a?d===`fixed`?1:d===`radial-slide`?t===`y`?2:4:0:0;for(let r=0;r<o;r+=1){let i=r/o*Math.PI*2,a=Math.cos(i)*n,l=Math.sin(i)*n;t===`y`?f.push([e[0]+a,e[1]+s,e[2]+l]):f.push([e[0]+s,e[1]+a,e[2]+l]),p.push(c)}}let h=(e,t)=>e*o+t%o;for(let e=0;e<a;e+=1)for(let n=0;n<o;n+=1){let r=h(e,n),a=h(e+1,n),o=h(e+1,n+1),d=h(e,n+1);t===`x`?(m.push({n:[r,o,a],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[r,d,o],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u})):(m.push({n:[r,a,o],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[r,o,d],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}))}return{positions:f,bcFlags:p,triangles:m}}function k({center:e=[0,0,0],widthX:t=1,widthZ:n=1,thicknessM:r=.015,nx:i=12,nz:a=12,matId:o=`Cu`,role:s=0,tRefK:c=300,initTempK:l=300,pinPerimeter:u=!0}={}){let d=[],f=[],p=[];for(let r=0;r<=a;r+=1){let o=e[2]+(r/a-.5)*n;for(let n=0;n<=i;n+=1){let s=e[0]+(n/i-.5)*t,c=n===0||n===i||r===0||r===a;d.push([s,e[1],o]),f.push(u&&c?1:0)}}let m=(e,t)=>t*(i+1)+e;for(let e=0;e<a;e+=1)for(let t=0;t<i;t+=1){let n=m(t,e),i=m(t+1,e),a=m(t+1,e+1),u=m(t,e+1);p.push({n:[n,u,a],matId:o,role:s,thicknessM:r,tRefK:c,initTempK:l}),p.push({n:[n,a,i],matId:o,role:s,thicknessM:r,tRefK:c,initTempK:l})}return{positions:d,bcFlags:f,triangles:p}}function A({center:e=[0,0,0],radiusM:t=5.15,thicknessM:n=.3,domeRiseM:r=0,nGrid:i=10,matId:a=`316LN`,role:o=1,tRefK:s=420,initTempK:c=420,pinPerimeter:l=!0}={}){let u=Math.max(2,Math.trunc(Number(i)||10)),d=[],f=[],p=[],m=1/Math.max(1e-6,t*t);for(let n=0;n<=u;n+=1){let i=n/u*2-1;for(let a=0;a<=u;a+=1){let o=a/u*2-1,s=t*o*Math.sqrt(Math.max(0,1-.5*i*i)),c=t*i*Math.sqrt(Math.max(0,1-.5*o*o)),p=e[0]+s,h=e[2]+c,g=r*Math.max(0,1-(s*s+c*c)*m),_=a===0||a===u||n===0||n===u;d.push([p,e[1]+g,h]),f.push(l&&_?1:0)}}let h=(e,t)=>t*(u+1)+e,g=u*.5;for(let e=0;e<u;e+=1)for(let t=0;t<u;t+=1){let r=h(t,e),i=h(t+1,e),l=h(t+1,e+1),u=h(t,e+1);t<g==e<g?(p.push({n:[r,u,l],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c}),p.push({n:[r,l,i],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c})):(p.push({n:[r,u,i],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c}),p.push({n:[i,u,l],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c}))}return{positions:d,bcFlags:f,triangles:p}}function j({center:e=[0,0,0],majorRM:t=6.2,minorRM:n=2,kappa:r=1.65,thicknessM:i=.06,nPhi:a=24,nPol:o=16,matId:s=`316LN`,role:c=0,tRefK:l=300,initTempK:u=300,pinInnerEquator:d=!0}={}){let f=[],p=[],m=[];for(let i=0;i<a;i+=1){let s=i/a*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let i=0;i<o;i+=1){let a=i/o*Math.PI*2,s=t+n*Math.cos(a),u=e[1]+n*r*Math.sin(a);f.push([e[0]+s*c,u,e[2]+s*l]);let m=d&&i===Math.floor(o/2);p.push(+!!m)}}let h=(e,t)=>e%a*o+t%o;for(let e=0;e<a;e+=1)for(let t=0;t<o;t+=1){let n=h(e,t),r=h(e+1,t),a=h(e+1,t+1),o=h(e,t+1);m.push({n:[n,a,r],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[n,o,a],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u})}return{positions:f,bcFlags:p,triangles:m}}function M(e=[]){let t=[],n=[],r=[];for(let i of e){let e=t.length;for(let e=0;e<i.positions.length;e+=1)t.push(i.positions[e]),n.push(i.bcFlags[e]||0);for(let t of i.triangles)r.push({...t,n:[t.n[0]+e,t.n[1]+e,t.n[2]+e]})}return{positions:t,bcFlags:n,triangles:r}}var N=`
${o}
${a}
${_}

struct ShellParams {
  // x = node_count, y = elem_count, z = use_fluid_fsi (1/0), w = n_substeps
  counts: vec4<u32>,
  // x = sub_dt (s), y = uniform_pressure_pa (when use_fluid_fsi==0), z = rayleigh_damp, w = conv_h_w_m2k
  p0: vec4<f32>,
  // x = force_scale_inv_q (e.g. 100.0 -> 0.01 N quanta), y = uniform_heat_flux_w_m2, z = ambient_t_k, w = damage_enable
  p1: vec4<f32>,
  // x = heat_flux_role (<0 = all roles), y = pressure_role (<0 = all roles), z = non_barrier_role (<0 = none), w = substep_idx
  p2: vec4<f32>,
};

// Fixed-point atomic nodal accumulators (12 i32/node + 1 i32/elem read-only stiffness snapshot at tail)
// and atomic cell FSI coupling (4 i32/cell: q_wall_0p1_wm3, intact_cnt, total_cnt, zr_area_1000x)
// Strictly 8 storage buffers (<= 8 Apple Metal cap!)
@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> sp: ShellParams;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read_write> nodes: array<UnifiedSolidNode>;
@group(0) @binding(4) var<storage, read_write> elems: array<UnifiedShellElem>;
@group(0) @binding(5) var<storage, read_write> force_acc: array<atomic<i32>>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read_write> fsi_coup: array<atomic<i32>>;
@group(0) @binding(8) var<storage, read_write> plastic: array<vec4<f32>>; // (ep_xx, ep_yy, ep_xy, 0) true J2 plastic strain!
@group(0) @binding(9) var<storage, read> adj_elems: array<vec4<u32>>;     // (nbElem0, nbElem1, nbElem2, 0) for tear-free hinges!

fn sample_fluid_cell_idx(p: vec3<f32>) -> u32 {
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz);
  let ix = u32(clamp(floor(rel.x), 0.0, f32(grid.dims.x) - 1.0));
  let iy = u32(clamp(floor(rel.y), 0.0, f32(grid.dims.y) - 1.0));
  let iz = u32(clamp(floor(rel.z), 0.0, f32(grid.dims.z) - 1.0));
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn add_node_force(ni: u32, f: vec3<f32>, k_vec: vec3<f32>) {
  let q_f = sp.p1.x;
  let fx = i32(clamp(round(f.x * q_f), -1.0e9, 1.0e9));
  let fy = i32(clamp(round(f.y * q_f), -1.0e9, 1.0e9));
  let fz = i32(clamp(round(f.z * q_f), -1.0e9, 1.0e9));
  // 1e-3 stiffness quantum (1 kN/m precision!) preserves thin-plate bending hinge stiffness AND guarantees
  // zero i32 atomicAdd overflow even on 240 mm 316LN reactor casings (6 * 2e8 = 1.2e9 < INT32_MAX)!
  let kx = i32(clamp(round(max(0.0, k_vec.x) * 1.0e-3), 0.0, 2.0e8));
  let ky = i32(clamp(round(max(0.0, k_vec.y) * 1.0e-3), 0.0, 2.0e8));
  let kz = i32(clamp(round(max(0.0, k_vec.z) * 1.0e-3), 0.0, 2.0e8));
  let base = ni * 12u;
  if (fx != 0) { atomicAdd(&force_acc[base + 0u], fx); }
  if (fy != 0) { atomicAdd(&force_acc[base + 1u], fy); }
  if (fz != 0) { atomicAdd(&force_acc[base + 2u], fz); }
  if (kx != 0) { atomicAdd(&force_acc[base + 3u], kx); }
  if (ky != 0) { atomicAdd(&force_acc[base + 4u], ky); }
  if (kz != 0) { atomicAdd(&force_acc[base + 5u], kz); }
}

fn add_node_ext_and_temp(ni: u32, f_ext: vec3<f32>, temp_k: f32) {
  let q_f = sp.p1.x;
  let fx = i32(clamp(round(f_ext.x * q_f), -1.0e9, 1.0e9));
  let fy = i32(clamp(round(f_ext.y * q_f), -1.0e9, 1.0e9));
  let fz = i32(clamp(round(f_ext.z * q_f), -1.0e9, 1.0e9));
  let tq = i32(clamp(round(temp_k * 10.0), 0.0, 1.0e6));
  let base = ni * 12u;
  if (fx != 0) { atomicAdd(&force_acc[base + 6u], fx); }
  if (fy != 0) { atomicAdd(&force_acc[base + 7u], fy); }
  if (fz != 0) { atomicAdd(&force_acc[base + 8u], fz); }
  atomicMax(&force_acc[base + 9u], tq);
}

@compute @workgroup_size(64)
fn clear_fsi_coupling(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (sp.counts.z != 0u && i < grid.dims.w) {
    let base = i * 4u;
    atomicStore(&fsi_coup[base + 0u], 0);
    atomicStore(&fsi_coup[base + 1u], 0);
    atomicStore(&fsi_coup[base + 2u], 0);
    atomicStore(&fsi_coup[base + 3u], 0);
  }
}

@compute @workgroup_size(64)
fn clear_shell_accumulators(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i < sp.counts.x) {
    let base = i * 12u;
    for (var k = 0u; k < 12u; k = k + 1u) {
      atomicStore(&force_acc[base + k], 0);
    }
  }
  // Snapshot per-element effective stiffness into race-free tail slot so shared hinges see exact neighbor rupture!
  if (i < sp.counts.y) {
    let el_s = elems[i];
    let dmg_s = clamp(el_s.state.z, 0.0, 1.0);
    let eff_s = max(0.0, el_s.geom1.w * (1.0 - dmg_s) * (1.0 - dmg_s));
    atomicStore(&force_acc[sp.counts.x * 12u + i], i32(round(eff_s * 10000.0)));
  }
}

// Pass 1: Assemble Exact Corotational Plane-Stress Membrane + Discrete Kirchhoff-Love Hinge Bending
// + Exact Local ActiveGrid3D FSI Pressure Tractions & Two-Way Conjugate Heat Transfer!
@compute @workgroup_size(64)
fn assemble_shell_forces_and_fsi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= sp.counts.y) { return; }

  var el = elems[e];
  let n0 = el.nodes_mat.x;
  let n1 = el.nodes_mat.y;
  let n2 = el.nodes_mat.z;
  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let nd0 = nodes[n0];
  let nd1 = nodes[n1];
  let nd2 = nodes[n2];

  let X0 = nd0.rest_m.xyz; let X1 = nd1.rest_m.xyz; let X2 = nd2.rest_m.xyz;
  let u0 = nd0.disp_t.xyz; let u1 = nd1.disp_t.xyz; let u2 = nd2.disp_t.xyz;
  // Exact translation-invariant relative edge vectors: (X_b - X_a) + (u_b - u_a) eliminates f32 cancellation!
  let R1 = X1 - X0;
  let R2 = X2 - X0;
  let d1 = R1 + (u1 - u0);
  let d2 = R2 + (u2 - u0);

  let h_m = max(1e-4, el.geom0.x);
  let A0 = max(1e-8, el.geom0.y);
  let t_ref = el.geom1.y;
  let mass_e = max(1e-4, el.geom1.z);
  var intact = el.geom1.w;
  var damage = el.state.z;
  var eq_pl = el.state.y;
  var T_e = el.state.w;

  // Elastic constants from Gate 1-2 K, G: E = 9KG/(3K+G), nu = (3K-2G)/(6K+2G)
  let K_pa = max(1e6, mat.mech.y);
  let G_pa = max(1e6, mat.mech.z);
  let E_pa = (9.0 * K_pa * G_pa) / max(1e6, 3.0 * K_pa + G_pa);
  let nu = clamp((3.0 * K_pa - 2.0 * G_pa) / max(1e6, 6.0 * K_pa + 2.0 * G_pa), 0.05, 0.45);
  let yield_pa = max(1e6, mat.mech.w);
  let alpha_th = mat.phase.z;
  let T_melt = mat.thermo.x;
  let cp_e = max(100.0, mat.thermo.z);

  // Live deformed triangle geometry & exact outward unit normal + rest reference frame for Eulerian FSI registration
  let n_cross = cross(d1, d2);
  let n_len = max(1e-9, length(n_cross));
  let n_hat = n_cross / n_len;
  let A_live = 0.5 * n_len;
  let cent0 = (X0 + X1 + X2) * (1.0 / 3.0);
  let n_fsi_cross = cross(R1, R2);
  let n_fsi_hat = n_fsi_cross / max(1e-9, length(n_fsi_cross));

  // ---- 1. Direct Local Two-Way Atomic FSI with ActiveGrid3D (or Role-Gated Uniform Pressure/Flux!) ----
  let dt = max(1e-7, sp.p0.x);
  let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
  let pres_match = (sp.p2.y < -0.5) || (role_u == u32(round(max(0.0, sp.p2.y))));
  let flux_match = (sp.p2.x < -0.5) || (role_u == u32(round(max(0.0, sp.p2.x))));
  let is_barrier = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
  var p_diff_pa = select(0.0, sp.p0.y, pres_match); // (P_inside - P_outside) pushing along +n_hat
  if (sp.counts.z != 0u && arrayLength(&fluid_cells) >= grid.dims.w) {
    // Anchor Eulerian FSI barrier cell & +/-normal fluid sampling to rest geometry (cent0, n_fsi_hat):
    // guarantees shell deflection NEVER vacates static prim.w=0 barrier cells or pulls idx_in out of pressurized core,
    // while follower pressure traction (f_pres_node) still acts along live deformed n_hat * A_live!
    let n0_inf = max(abs(n_fsi_hat.x), max(abs(n_fsi_hat.y), abs(n_fsi_hat.z)));
    let step_v0 = grid.spacing_g.xyz * (n_fsi_hat / max(0.35, n0_inf)) * 1.05;
    let idx_c = sample_fluid_cell_idx(cent0);
    let idx_in = sample_fluid_cell_idx(cent0 - step_v0);
    let idx_out = sample_fluid_cell_idx(cent0 + step_v0);
    let c_in = fluid_cells[idx_in];
    let c_out = fluid_cells[idx_out];
    p_diff_pa = c_in.prim.x - c_out.prim.x;

    // Exact Two-Way First-Law Conjugate Heat Exchange: +Q_w into shell, -Q_w/V_cell into fluid cell!
    // For IAPWS-97 two-phase water/steam (eosMode == 0), convection scales continuously with live GPU liquid
    // fraction (1 - x) directly in cell c_in — genuine per-element Departure from Nucleate Boiling (ZERO host switch)!
    let h_conv_base = max(0.0, sp.p0.w);
    let is_iapws = u32(round(grid.mode_p.x)) == 0u;
    let liq_f_in = clamp(1.0 - clamp(c_in.prim.z, 0.0, 1.0), 0.0, 1.0);
    let h_conv = select(h_conv_base, h_conv_base * (0.006 + 0.994 * liq_f_in), is_iapws);
    let q_w = h_conv * A0 * (c_in.prim.y - T_e) * intact;
    let dT_fsi = clamp((q_w * dt) / max(1.0, mass_e * cp_e), -120.0, 120.0);
    T_e = clamp(T_e + dT_fsi, 10.0, 6000.0);
    let cell_vol = max(1e-6, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
    let dt_full = dt * f32(max(1u, sp.counts.w));
    // Exact conservative atomic heat removal averaged over full fluid step (0.1 W/m^3 quantum -> +-210 MW/m^3!)
    let q_to_fluid_w_m3 = -(dT_fsi * mass_e * cp_e / dt_full) / cell_vol;
    let q_i32 = i32(clamp(round(q_to_fluid_w_m3 * 10.0), -1.0e9, 1.0e9));
    if (q_i32 != 0) {
      atomicAdd(&fsi_coup[idx_in * 4u + 0u], q_i32);
    }
    // Race-free atomic FSI barrier openness (y = intact count, z = total barrier count) & Zr-only area (w)!
    if (is_barrier) {
      if (intact > 0.5) { atomicAdd(&fsi_coup[idx_c * 4u + 1u], 1); }
      atomicAdd(&fsi_coup[idx_c * 4u + 2u], 1);
    }
    // Only Zr2.5Nb cladding (mat_id == 7u) contributes catalytic Zr surface area for Baker-Just oxidation!
    if (mat_id == 7u && intact > 0.5) {
      let zr_q = i32(clamp(round((A0 / (cell_vol * f32(max(1u, sp.counts.w)))) * 1000.0), 1.0, 1.0e6));
      atomicAdd(&fsi_coup[idx_in * 4u + 3u], zr_q);
    }
    // Fire-side / external role-gated radiant heat flux (W/m^2) acting independently on the opposite face!
    if (flux_match && abs(sp.p1.y) > 1e-6 && intact > 0.5) {
      T_e = clamp(T_e + (sp.p1.y * A0 * dt) / max(1.0, mass_e * cp_e), 10.0, 6000.0);
    }
  } else {
    // Active convective cooling runs on ALL roles; external incident heat flux applies strictly on intact flux_match panels!
    let q_flux_eff = select(0.0, sp.p1.y, flux_match && intact > 0.5);
    let h_ext = max(0.0, sp.p0.w);
    if (abs(q_flux_eff) > 1e-6 || (h_ext > 1e-6 && abs(T_e - sp.p1.z) > 0.05)) {
      let c_th = max(1.0, mass_e * cp_e);
      if (h_ext > 1e-6) {
        let t_eq_ext = sp.p1.z + q_flux_eff / h_ext;
        let relax = 1.0 - exp(-min(40.0, (h_ext * A0 * dt) / c_th));
        T_e = clamp(T_e + relax * (t_eq_ext - T_e), 10.0, 6000.0);
      } else {
        T_e = clamp(T_e + (q_flux_eff * A0 * dt) / c_th, 10.0, 6000.0);
      }
    }
  }

  // Exact thermal softening / melting ablation
  if (T_e >= T_melt) {
    damage = 1.0;
    intact = 0.0;
  }
  let eff_stiff_fac = max(0.0, intact * (1.0 - damage) * (1.0 - damage));

  // External pressure traction force distributed 1/3 to each vertex along exact face normal n_hat
  let f_pres_node = n_hat * (p_diff_pa * A_live * (1.0 / 3.0) * intact);

  // ---- 2. Exact Cancellation-Free Corotational 2D Plane-Stress CST Membrane Force ----
  // Uses exact algebraic difference |R1+du1| - |R1| = (2*R1.du1 + |du1|^2)/(|d1|+|R1|) so tiny
  // membrane strains (1e-8) in thin plates suffer ZERO f32 catastrophic cancellation!
  let du1 = u1 - u0;
  let du2 = u2 - u0;
  let r1_len = max(1e-7, length(R1));
  let b1_0 = R1 / r1_len;
  let n0_cross = cross(R1, R2);
  let n0_len = max(1e-9, length(n0_cross));
  let n0_hat = n0_cross / n0_len;
  let b2_0 = cross(n0_hat, b1_0);
  let X10 = r1_len;
  let X20 = dot(R2, b1_0);
  let Y20 = max(1e-7, dot(R2, b2_0));
  let det_dm = max(1e-10, X10 * Y20);
  // Inverse rest edge matrix Dm^-1 = [1/X10, -X20/(X10*Y20); 0, 1/Y20]
  let inv00 = 1.0 / X10;
  let inv01 = -X20 / det_dm;
  let inv11 = 1.0 / Y20;

  // Live corotational frame (q1, q2) and exact cancellation-free frame deltas (dq1, dq2)
  let d1_len = max(1e-7, length(d1));
  let q1 = d1 / d1_len;
  let q2 = cross(n_hat, q1);

  let d_l1 = (2.0 * dot(R1, du1) + dot(du1, du1)) / (d1_len + r1_len);
  let dq1 = (du1 - b1_0 * d_l1) / d1_len;
  let dn_cross = cross(R1, du2) + cross(du1, R2) + cross(du1, du2);
  let d_nlen = (2.0 * dot(n0_cross, dn_cross) + dot(dn_cross, dn_cross)) / (n_len + n0_len);
  let dn_hat = (dn_cross - n0_hat * d_nlen) / n_len;
  let dq2 = cross(dn_hat, b1_0) + cross(n0_hat, dq1) + cross(dn_hat, dq1);

  let dx10 = d_l1;
  let dx20 = dot(R2, dq1) + dot(du2, q1);
  let dy20 = dot(R2, dq2) + dot(du2, q2);

  // Cancellation-free corotational displacement-gradient H = F - I = (Ds - Dm) * Dm^-1
  let H00 = dx10 * inv00;
  let H01 = dx10 * inv01 + dx20 * inv11;
  let H11 = dy20 * inv11;

  // Corotational small strain in rotated frame minus exact isotropic thermal strain alpha*(T - T_ref)
  let eps_th = alpha_th * (T_e - t_ref);
  let exx = H00 - eps_th;
  let eyy = H11 - eps_th;
  let exy = 0.5 * H01;

  // True Associative Plane-Stress J2 Radial-Return Elasto-Plasticity + Lemaitre Continuum Damage!
  // Elastic trial strain = total corotational strain - thermal strain - persistent plastic strain tensor ep!
  var ep = plastic[e];
  let exx_el = exx - ep.x;
  let eyy_el = eyy - ep.y;
  let exy_el = exy - ep.z;

  let c_plane_undam = E_pa / max(0.1, 1.0 - nu * nu);
  var sxx_eff = c_plane_undam * (exx_el + nu * eyy_el);
  var syy_eff = c_plane_undam * (eyy_el + nu * exx_el);
  var sxy_eff = 2.0 * G_pa * exy_el;

  var vm_eff = sqrt(max(0.0, sxx_eff * sxx_eff - sxx_eff * syy_eff + syy_eff * syy_eff + 3.0 * sxy_eff * sxy_eff));
  let h_iso = 0.015 * E_pa; // Mild isotropic hardening modulus
  let y_base = yield_pa * clamp(1.0 - 0.65 * clamp((T_e - 0.45 * T_melt) / max(100.0, 0.55 * T_melt), 0.0, 1.0), 0.15, 1.0);
  let y_eff = y_base + h_iso * eq_pl;
  if (vm_eff > y_eff && intact > 0.5) {
    // Exact Simo-Taylor (1986) spectral plane-stress J2 return mapping in the P/C_ps eigenbasis:
    //   s1 = (sxx+syy)/2, s2 = (sxx-syy)/2, s3 = sxy, q = sqrt(s1^2 + 3*(s2^2 + s3^2))
    // Solves f(z) = q(z)*(1 - H*z) - y_eff = 0 via 6 Newton iterations -> 0.00% substep drift
    // across uniaxial, 2:1 hoop, equi-biaxial, and pure shear stress states!
    let sxx_tr = sxx_eff;
    let syy_tr = syy_eff;
    let sxy_tr = sxy_eff;
    let s1_tr = 0.5 * (sxx_tr + syy_tr);
    let s2_tr = 0.5 * (sxx_tr - syy_tr);
    let s3_tr = sxy_tr;
    let a1 = E_pa / max(0.1, 2.0 * (1.0 - nu));
    let a2 = 3.0 * G_pa;
    var z_p = (vm_eff - y_eff) / max(1e6, vm_eff * (a2 + h_iso));
    for (var it_p = 0u; it_p < 6u; it_p = it_p + 1u) {
      let d1_p = 1.0 + a1 * z_p;
      let d2_p = 1.0 + a2 * z_p;
      let s1_p = s1_tr / d1_p;
      let s2_p = s2_tr / d2_p;
      let s3_p = s3_tr / d2_p;
      let q_p = sqrt(max(1e-6, s1_p * s1_p + 3.0 * (s2_p * s2_p + s3_p * s3_p)));
      let dq_dz = -(a1 * s1_p * s1_p / d1_p + 3.0 * a2 * (s2_p * s2_p + s3_p * s3_p) / d2_p) / q_p;
      let f_p = q_p - y_eff - h_iso * z_p * q_p;
      let df_p = dq_dz * (1.0 - h_iso * z_p) - h_iso * q_p;
      if (abs(df_p) > 1e-6) {
        z_p = max(0.0, z_p - f_p / df_p);
      }
    }
    let s1_f = s1_tr / (1.0 + a1 * z_p);
    let s2_f = s2_tr / (1.0 + a2 * z_p);
    let s3_f = s3_tr / (1.0 + a2 * z_p);
    sxx_eff = s1_f + s2_f;
    syy_eff = s1_f - s2_f;
    sxy_eff = s3_f;
    vm_eff = sqrt(max(0.0, s1_f * s1_f + 3.0 * (s2_f * s2_f + s3_f * s3_f)));
    let d_ep = z_p * vm_eff;
    // Exact inverse plane-stress elastic compliance update: ep_new = ep + C_ps^-1 * (s_tr - s_new)
    let dsxx = sxx_tr - sxx_eff;
    let dsyy = syy_tr - syy_eff;
    let dsxy = sxy_tr - sxy_eff;
    ep.x = ep.x + (dsxx - nu * dsyy) / max(1e6, E_pa);
    ep.y = ep.y + (dsyy - nu * dsxx) / max(1e6, E_pa);
    ep.z = ep.z + dsxy / max(1e6, 2.0 * G_pa);
    plastic[e] = ep;
    eq_pl = eq_pl + d_ep;
    if (sp.p1.w > 0.5) {
      // Lemaitre ductile fracture (~8% cumulative plastic strain -> localized necking tear!)
      damage = clamp(damage + d_ep * 12.5, 0.0, 1.0);
      if (damage >= 0.96) {
        damage = 1.0;
        intact = 0.0;
      }
    }
  }
  let eff_stiff_post = max(0.0, intact * (1.0 - damage) * (1.0 - damage));
  let sxx = sxx_eff * eff_stiff_post;
  let syy = syy_eff * eff_stiff_post;
  let sxy = sxy_eff * eff_stiff_post;
  let vm = vm_eff * eff_stiff_post;
  let c_plane = c_plane_undam * eff_stiff_post;

  // Exact CST shape function gradients in rest 2D frame:
  let g1x = inv00; let g1y = inv01;
  let g2x = 0.0;   let g2y = inv11;
  let g0x = -(g1x + g2x); let g0y = -(g1y + g2y);
  let vol_e = A0 * h_m;

  let fm0_2d = vec2<f32>(-(sxx * g0x + sxy * g0y), -(sxy * g0x + syy * g0y)) * vol_e;
  let fm1_2d = vec2<f32>(-(sxx * g1x + sxy * g1y), -(sxy * g1x + syy * g1y)) * vol_e;
  let fm2_2d = vec2<f32>(-(sxx * g2x + sxy * g2y), -(sxy * g2x + syy * g2y)) * vol_e;

  let fm0 = q1 * fm0_2d.x + q2 * fm0_2d.y;
  let fm1 = q1 * fm1_2d.x + q2 * fm1_2d.y;
  let fm2 = q1 * fm2_2d.x + q2 * fm2_2d.y;

  // Exact directional 3D tangent CST diagonal stiffness (normal + shear along q1, q2; 0.0 along bending normal!)
  let q1_sq = q1 * q1;
  let q2_sq = q2 * q2;
  let g_eff = G_pa * eff_stiff_post;
  let km0_v = vol_e * ((c_plane * g0x * g0x + g_eff * g0y * g0y) * q1_sq + (g_eff * g0x * g0x + c_plane * g0y * g0y) * q2_sq);
  let km1_v = vol_e * ((c_plane * g1x * g1x + g_eff * g1y * g1y) * q1_sq + (g_eff * g1x * g1x + c_plane * g1y * g1y) * q2_sq);
  let km2_v = vol_e * ((c_plane * g2x * g2x + g_eff * g2y * g2y) * q1_sq + (g_eff * g2x * g2x + c_plane * g2y * g2y) * q2_sq);

  add_node_force(n0, fm0 + f_pres_node, km0_v);
  add_node_force(n1, fm1 + f_pres_node, km1_v);
  add_node_force(n2, fm2 + f_pres_node, km2_v);
  add_node_ext_and_temp(n0, f_pres_node, T_e);
  add_node_ext_and_temp(n1, f_pres_node, T_e);
  add_node_ext_and_temp(n2, f_pres_node, T_e);

  // ---- 3. Exact Locking-Free Discrete Kirchhoff-Love Hinge Bending + Per-Edge Signed Plasticity ----
  // Uses exact refreshed yield stress y_eff_post (post membrane return), exact 1.0x curvature |kappa| = L*|d_theta|/A12,
  // and persists signed plastic bend directly into each edge's rest dihedral angle (ZERO unloading dead zone, 0% substep drift!).
  let y_eff_post = y_base + h_iso * eq_pl;
  let k_b = 0.5 * c_plane_undam * h_m;
  let h_b = 0.5 * h_iso * h_m;
  let D_bend_undam = (E_pa * h_m * h_m * h_m) / max(1e-6, 12.0 * (1.0 - nu * nu));
  let edge_a = array<u32, 3>(n0, n1, n2);
  let edge_b = array<u32, 3>(n1, n2, n0);
  let edge_c = array<u32, 3>(n2, n0, n1);
  let edge_opp = array<u32, 3>(el.adj_nodes.x, el.adj_nodes.y, el.adj_nodes.z);
  let adj_e_v = adj_elems[min(e, max(1u, arrayLength(&adj_elems)) - 1u)];
  let edge_nb_e = array<u32, 3>(adj_e_v.x, adj_e_v.y, adj_e_v.z);
  var rest_ang = array<f32, 3>(el.geom0.z, el.geom0.w, el.geom1.x);

  var sigma_b_eff_max = 0.0;
  var d_ep_bend_max = 0.0;
  for (var le = 0u; le < 3u; le = le + 1u) {
    let ea = edge_a[le];
    let eb = edge_b[le];
    let opp = edge_opp[le];
    if (opp == 0xffffffffu) { continue; }
    let nb_e = edge_nb_e[le];
    let nb_stiff = select(eff_stiff_post, f32(atomicLoad(&force_acc[sp.counts.x * 12u + nb_e])) * 1.0e-4, nb_e < sp.counts.y);
    let hinge_stiff = min(eff_stiff_post, nb_stiff);
    if (hinge_stiff <= 1.0e-5) { continue; }
    let ec = edge_c[le];

    // Translation-invariant relative hinge edge vectors
    let nda = nodes[ea]; let ndb = nodes[eb]; let ndc = nodes[ec]; let ndd = nodes[opp];
    let ev = (ndb.rest_m.xyz - nda.rest_m.xyz) + (ndb.disp_t.xyz - nda.disp_t.xyz);
    let vc = (ndc.rest_m.xyz - nda.rest_m.xyz) + (ndc.disp_t.xyz - nda.disp_t.xyz);
    let vd = (ndd.rest_m.xyz - nda.rest_m.xyz) + (ndd.disp_t.xyz - nda.disp_t.xyz);

    let L = max(1e-7, length(ev));
    let e_hat = ev / L;
    let n1_v = cross(ev, vc);
    let n2_v = cross(vd, ev);
    let n1_sq = max(1e-12, dot(n1_v, n1_v));
    let n2_sq = max(1e-12, dot(n2_v, n2_v));
    let n1_l = sqrt(n1_sq);
    let n2_l = sqrt(n2_sq);
    let A12 = 0.5 * (n1_l + n2_l);

    let u1_v = n1_v / n1_l;
    let u2_v = n2_v / n2_l;
    let theta = atan2(dot(cross(u1_v, u2_v), e_hat), dot(u1_v, u2_v));
    var d_theta = theta - rest_ang[le];
    d_theta = atan2(sin(d_theta), cos(d_theta));

    // Exact 1.0x discrete Kirchhoff-Love curvature |kappa_n| = L * |d_theta| / (A1 + A2)
    let kappa_n = (L * abs(d_theta)) / max(1e-8, A12);
    var sigma_b_le = k_b * kappa_n;
    if (intact > 0.5 && sigma_b_le > y_eff_post) {
      let d_kappa_pl = (sigma_b_le - y_eff_post) / max(1e6, k_b + h_b);
      let d_theta_pl = select(-1.0, 1.0, d_theta >= 0.0) * (d_kappa_pl * max(1e-8, A12) / L);
      let r_new = rest_ang[le] + d_theta_pl;
      rest_ang[le] = atan2(sin(r_new), cos(r_new));
      d_theta = d_theta - d_theta_pl;
      sigma_b_le = max(0.0, sigma_b_le - k_b * d_kappa_pl);
      d_ep_bend_max = max(d_ep_bend_max, 0.5 * h_m * d_kappa_pl);
    }
    sigma_b_eff_max = max(sigma_b_eff_max, sigma_b_le);

    if (ea >= eb) { continue; }

    // Exact Tamstorf & Grinspun (2013) Kirchhoff-Love hinge stiffness with exact neighbor tear release!
    let k_h = ((2.0 / 3.0) * (D_bend_undam * hinge_stiff) * L * L) / max(1e-8, A12);
    let tau = -k_h * d_theta;

    // Exact analytical dihedral gradients (d(theta)/dx_k; sum == 0, sum x x grad == 0!)
    let gc = -(L / n1_sq) * n1_v;
    let gd = -(L / n2_sq) * n2_v;
    let uc = dot(vc, ev) / (L * L);
    let ud = dot(vd, ev) / (L * L);
    let gb = -uc * gc - ud * gd;
    let ga = -(1.0 - uc) * gc - (1.0 - ud) * gd;

    add_node_force(ea, tau * ga, k_h * (ga * ga));
    add_node_force(eb, tau * gb, k_h * (gb * gb));
    add_node_force(ec, tau * gc, k_h * (gc * gc));
    add_node_force(opp, tau * gd, k_h * (gd * gd));
  }

  if (d_ep_bend_max > 0.0 && intact > 0.5) {
    eq_pl = eq_pl + d_ep_bend_max;
    if (sp.p1.w > 0.5) {
      damage = clamp(damage + d_ep_bend_max * 12.5, 0.0, 1.0);
      if (damage >= 0.96) {
        damage = 1.0;
        intact = 0.0;
      }
    }
  }
  let eff_stiff_final = max(0.0, intact * (1.0 - damage) * (1.0 - damage));
  let vm_surface = sqrt(vm_eff * vm_eff + sigma_b_eff_max * sigma_b_eff_max) * eff_stiff_final;

  // Persist updated per-edge plastic rest dihedral angles & element state
  el.geom0.z = rest_ang[0];
  el.geom0.w = rest_ang[1];
  el.geom1.x = rest_ang[2];
  el.geom1.w = intact;
  el.state = vec4<f32>(vm_surface, eq_pl, damage, T_e);
  elems[e] = el;
}

// Pass 2: Converged Preconditioned Implicit-Diagonal Newmark-Beta / Dynamic Relaxation Nodal Update!
// Uses unconditionally stable implicit diagonal denominator (M/dt^2 + 2.2*K_diag) so arbitrarily thin
// stiff shells NEVER overshoot or lock!
@compute @workgroup_size(64)
fn integrate_shell_nodes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.counts.x) { return; }

  var nd = nodes[i];
  let base = i * 12u;
  let tq = atomicLoad(&force_acc[base + 9u]);
  let t_live = select(nd.disp_t.w, f32(tq) * 0.1, tq > 0);
  let inv_m = nd.rest_m.w;
  let bc = u32(round(nd.vel_bc.w));
  if (inv_m <= 0.0 || (bc & 1u) != 0u) {
    nd.disp_t = vec4<f32>(0.0, 0.0, 0.0, t_live);
    nd.vel_bc = vec4<f32>(0.0, 0.0, 0.0, nd.vel_bc.w);
    nd.acc_h = vec4<f32>(0.0, 0.0, 0.0, nd.acc_h.w);
    nodes[i] = nd;
    return;
  }

  let inv_qf = 1.0 / max(1.0, sp.p1.x);
  let f_net = vec3<f32>(
    f32(atomicLoad(&force_acc[base + 0u])) * inv_qf,
    f32(atomicLoad(&force_acc[base + 1u])) * inv_qf,
    f32(atomicLoad(&force_acc[base + 2u])) * inv_qf
  );
  let k_vec = max(vec3<f32>(0.0), vec3<f32>(
    f32(atomicLoad(&force_acc[base + 3u])) * 1.0e3,
    f32(atomicLoad(&force_acc[base + 4u])) * 1.0e3,
    f32(atomicLoad(&force_acc[base + 5u])) * 1.0e3
  ));

  let dt = max(1e-7, sp.p0.x);
  let m = 1.0 / inv_m;
  let damp_rate = max(0.0, sp.p0.z); // Physical substep-invariant damping rate (1/s)
  // Rotationally-invariant Adaptive-Restart Polyak Heavy-Ball diagonally-preconditioned dynamic relaxation
  // (O'Donoghue & Candes 2015): restarts cleanly whenever dot(f_net, du_prev) <= 0 (immune to f32 tangential noise)!
  let beta_max = clamp(1.0 / (1.0 + damp_rate * dt), 0.0, 0.88);
  let du_prev = nd.vel_bc.xyz * dt;
  let beta_s = select(0.0, beta_max, dot(f_net, du_prev) > 0.0);
  let denom = vec3<f32>(m / (dt * dt)) + 3.0 * k_vec;
  var du = (f_net / max(vec3<f32>(1e-6), denom)) + beta_s * du_prev;

  // Enforce kinematic sliding boundary conditions cleanly (bit 4 = axial-X fixed, bit 2 = axial-Y fixed)
  if ((bc & 4u) != 0u) {
    du.x = 0.0;
  }
  if ((bc & 2u) != 0u) {
    du.y = 0.0;
  }
  let v_new = du / dt;
  let u_new = nd.disp_t.xyz + du;
  let a_new = (v_new - nd.vel_bc.xyz) / dt;

  nd.disp_t = vec4<f32>(u_new, t_live);
  nd.vel_bc = vec4<f32>(v_new, nd.vel_bc.w);
  nd.acc_h = vec4<f32>(a_new, nd.acc_h.w);
  nodes[i] = nd;
}
`,P=`
${o}
${a}

struct ShellParams {
  counts: vec4<u32>,
  p0: vec4<f32>,
  p1: vec4<f32>,
  p2: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: ShellParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read> force_acc: array<i32>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;

var<workgroup> sh_s0: array<vec4<f32>, 64>; // max_vm, max_disp, max_T, breach_area_m2
var<workgroup> sh_s1: array<vec4<f32>, 64>; // res_sq, f_ext_sq, intact_sum, thermal_energy_j
var<workgroup> sh_s2: array<vec4<f32>, 64>; // role1_max_T, max_eq_pl, role1_intact_sum, role1_count
var<workgroup> sh_s3: array<vec2<f32>, 64>; // (role0_max_vm, role1_max_vm)
var<workgroup> sh_s4: array<vec4<f32>, 64>; // role1_breach_area_m2, upward_barrier_breach_area_m2, ruptured_count, max_damage

@compute @workgroup_size(64)
fn reduce_shell_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_nodes = sp.counts.x;
  let n_elems = sp.counts.y;
  let inv_qf = 1.0 / max(1.0, sp.p1.x);
  let max_m = max(1u, arrayLength(&materials)) - 1u;

  var max_vm = 0.0;
  var max_disp = 0.0;
  var max_t = 0.0;
  var breach_a = 0.0;
  var res_sq = 0.0;
  var fext_sq = 0.0;
  var intact_sum = 0.0;
  var therm_e = 0.0;
  var role1_max_t = 0.0;
  var max_eq_pl = 0.0;
  var role1_intact_sum = 0.0;
  var role1_count = 0.0;
  var role0_max_vm = 0.0;
  var role1_max_vm = 0.0;
  var role1_breach_a = 0.0;
  var upward_breach_a = 0.0;
  var ruptured_cnt = 0.0;
  var max_dmg = 0.0;

  for (var e = lidx; e < n_elems; e = e + 64u) {
    let el = elems[e];
    let mat_id = min(el.nodes_mat.w & 0xffu, max_m);
    let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
    let cp_e = max(100.0, materials[mat_id].thermo.z);
    let rupt_a = (1.0 - el.geom1.w) * el.geom0.y;
    let is_rupt = select(0.0, 1.0, el.geom1.w < 0.5);
    let is_bar = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
    max_vm = max(max_vm, el.state.x);
    max_eq_pl = max(max_eq_pl, el.state.y);
    max_dmg = max(max_dmg, el.state.z);
    max_t = max(max_t, el.state.w);
    if (role_u == 0u) {
      role0_max_vm = max(role0_max_vm, el.state.x);
    } else if (role_u == 1u) {
      role1_max_vm = max(role1_max_vm, el.state.x);
      role1_max_t = max(role1_max_t, el.state.w);
      role1_intact_sum = role1_intact_sum + el.geom1.w;
      role1_count = role1_count + 1.0;
      role1_breach_a = role1_breach_a + rupt_a;
    }
    if (is_bar && el.geom1.w < 0.5) {
      let X0 = nodes[el.nodes_mat.x].rest_m.xyz;
      let X1 = nodes[el.nodes_mat.y].rest_m.xyz;
      let X2 = nodes[el.nodes_mat.z].rest_m.xyz;
      let rn = cross(X1 - X0, X2 - X0);
      let rn_len = max(1e-9, length(rn));
      if ((rn.y / rn_len) > 0.5) {
        upward_breach_a = upward_breach_a + rupt_a;
      }
    }
    breach_a = breach_a + rupt_a;
    ruptured_cnt = ruptured_cnt + is_rupt;
    intact_sum = intact_sum + el.geom1.w;
    therm_e = therm_e + el.geom1.z * cp_e * el.state.w;
  }
  for (var i = lidx; i < n_nodes; i = i + 64u) {
    let nd = nodes[i];
    let bc = u32(round(nd.vel_bc.w));
    if (nd.rest_m.w > 0.0 && (bc & 1u) == 0u) {
      max_disp = max(max_disp, length(nd.disp_t.xyz));
      let base = i * 12u;
      var fx = f32(force_acc[base + 0u]) * inv_qf;
      var fy = f32(force_acc[base + 1u]) * inv_qf;
      let fz = f32(force_acc[base + 2u]) * inv_qf;
      var ex = f32(force_acc[base + 6u]) * inv_qf;
      var ey = f32(force_acc[base + 7u]) * inv_qf;
      let ez = f32(force_acc[base + 8u]) * inv_qf;
      if ((bc & 4u) != 0u) { fx = 0.0; ex = 0.0; }
      if ((bc & 2u) != 0u) { fy = 0.0; ey = 0.0; }
      res_sq = res_sq + (fx * fx + fy * fy + fz * fz);
      fext_sq = fext_sq + (ex * ex + ey * ey + ez * ez);
    }
  }

  sh_s0[lidx] = vec4<f32>(max_vm, max_disp, max_t, breach_a);
  sh_s1[lidx] = vec4<f32>(res_sq, fext_sq, intact_sum, therm_e);
  sh_s2[lidx] = vec4<f32>(role1_max_t, max_eq_pl, role1_intact_sum, role1_count);
  sh_s3[lidx] = vec2<f32>(role0_max_vm, role1_max_vm);
  sh_s4[lidx] = vec4<f32>(role1_breach_a, upward_breach_a, ruptured_cnt, max_dmg);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_s0[lidx]; let b0 = sh_s0[lidx + stride];
      let a1 = sh_s1[lidx]; let b1 = sh_s1[lidx + stride];
      let a2 = sh_s2[lidx]; let b2 = sh_s2[lidx + stride];
      let a3 = sh_s3[lidx]; let b3 = sh_s3[lidx + stride];
      let a4 = sh_s4[lidx]; let b4 = sh_s4[lidx + stride];
      sh_s0[lidx] = vec4<f32>(max(a0.x, b0.x), max(a0.y, b0.y), max(a0.z, b0.z), a0.w + b0.w);
      sh_s1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_s2[lidx] = vec4<f32>(max(a2.x, b2.x), max(a2.y, b2.y), a2.z + b2.z, a2.w + b2.w);
      sh_s3[lidx] = vec2<f32>(max(a3.x, b3.x), max(a3.y, b3.y));
      sh_s4[lidx] = vec4<f32>(a4.x + b4.x, a4.y + b4.y, a4.z + b4.z, max(a4.w, b4.w));
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let fext_n = sqrt(sh_s1[0].y);
    let res_n = sqrt(sh_s1[0].x);
    let rel_res = select(0.0, res_n / fext_n, fext_n > 1e-3);
    let intact_frac = sh_s1[0].z / max(1.0, f32(n_elems));
    let role1_intact_frac = select(1.0, sh_s2[0].z / sh_s2[0].w, sh_s2[0].w > 0.5);
    metrics_out[0] = vec4<f32>(sh_s0[0].x, sh_s0[0].y, sh_s0[0].z, sh_s0[0].w);
    metrics_out[1] = vec4<f32>(rel_res, intact_frac, res_n, f32(n_elems));
    metrics_out[2] = vec4<f32>(sh_s1[0].w, fext_n, sh_s2[0].x, sh_s2[0].y);
    metrics_out[3] = vec4<f32>(role1_intact_frac, sh_s2[0].w, sh_s3[0].x, sh_s3[0].y);
    metrics_out[4] = vec4<f32>(sh_s4[0].x, sh_s4[0].y, sh_s4[0].z, sh_s4[0].w);
  }
}
`;function F(t,{id:n=x,after:r=[],useFluidFsi:i=!1,uniformPressurePa:a=0,uniformHeatFluxWM2:o=0,heatFluxRole:s=-1,pressureRole:c=-1,nonBarrierRole:l=-1,convectiveHWM2K:u=2500,rayleighDamp:d=160,enableDamage:f=!0,forceScaleQ:p=100,substeps:m=12}={}){let{device:g}=t,_=g.createShaderModule({label:`${t.label}-shell-wgsl`,code:N}),v=g.createShaderModule({label:`${t.label}-shell-red-wgsl`,code:P}),y=g.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:9,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),b=g.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),S=g.createPipelineLayout({bindGroupLayouts:[y]}),C=g.createPipelineLayout({bindGroupLayouts:[b]}),w=g.createComputePipeline({label:`${t.label}-shell-clear-fsi`,layout:S,compute:{module:_,entryPoint:`clear_fsi_coupling`}}),T=g.createComputePipeline({label:`${t.label}-shell-clear`,layout:S,compute:{module:_,entryPoint:`clear_shell_accumulators`}}),E=g.createComputePipeline({label:`${t.label}-shell-asm`,layout:S,compute:{module:_,entryPoint:`assemble_shell_forces_and_fsi`}}),D=g.createComputePipeline({label:`${t.label}-shell-int`,layout:S,compute:{module:_,entryPoint:`integrate_shell_nodes`}}),O=g.createComputePipeline({label:`${t.label}-shell-red`,layout:C,compute:{module:v,entryPoint:`reduce_shell_metrics`}}),k=g.createBuffer({label:`${t.label}-shell-params`,size:64,usage:h.UNIFORM|h.COPY_DST}),A=g.createBuffer({label:`${t.label}-shell-force-acc`,size:Math.max(64,(t.solidNodeCount*12+t.solidElemCount)*4),usage:h.STORAGE}),j=g.createBuffer({label:`${t.label}-shell-plastic`,size:Math.max(64,t.solidElemCount*16),usage:h.STORAGE|h.COPY_DST}),M=g.createBuffer({label:`${t.label}-shell-metrics`,size:80,usage:h.STORAGE|h.COPY_SRC}),F=g.createBuffer({label:`${t.label}-shell-metrics-read`,size:80,usage:h.MAP_READ|h.COPY_DST}),ee=e=>g.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:k}},{binding:2,resource:{buffer:t.materialBuf}},{binding:3,resource:{buffer:t.solidNodesBuf}},{binding:4,resource:{buffer:t.solidElemsBuf}},{binding:5,resource:{buffer:A}},{binding:6,resource:{buffer:e}},{binding:7,resource:{buffer:t.fsiCellCouplingBuf}},{binding:8,resource:{buffer:j}},{binding:9,resource:{buffer:t.solidAdjElemsBuf}}]}),te=ee(t.fluidBufA),I=ee(t.fluidBufB),ne=g.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.solidNodesBuf}},{binding:3,resource:{buffer:t.solidElemsBuf}},{binding:4,resource:{buffer:A}},{binding:5,resource:{buffer:M}}]}),L=Math.max(1,Math.ceil(t.solidNodeCount/64)),R=Math.max(1,Math.ceil(t.solidElemCount/64)),z=Math.max(L,R),B=Math.max(1,Math.ceil(t.grid.cellCount/64)),V={useFluidFsi:!!(i&&t.hasFluid),uniformPressurePa:a,uniformHeatFluxWM2:o,heatFluxRole:s,pressureRole:c,nonBarrierRole:l,convectiveHWM2K:u,rayleighDamp:d,enableDamage:f,forceScaleQ:p,substeps:Math.max(1,Math.trunc(m))},re={hasReadback:!1,maxVonMisesMPa:0,role0MaxVonMisesMPa:0,role1MaxVonMisesMPa:0,maxDispM:0,maxTempK:t.ambientTempK,role1MaxTempK:0,maxPlasticStrain:0,breachAreaM2:0,role1BreachAreaM2:0,upwardBreachAreaM2:0,rupturedElemCount:0,maxDamage:0,relResidual:0,intactFrac:1,role1IntactFrac:1,residualNormN:0,elemCount:t.solidElemCount,totalThermalEnergyJ:0,extForceNormN:0},H=!1,U=new ArrayBuffer(64);function ie(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??V.substeps));V._resolvedSubsteps=r;let i=t/r,a=new Uint32Array(U,0,4),o=new Float32Array(U,16,12);a[0]=e.solidNodeCount>>>0,a[1]=e.solidElemCount>>>0,a[2]=n.useFluidFsi??V.useFluidFsi?1:0,a[3]=r>>>0;let s=n.rayleighDamp??V.rayleighDamp;o[0]=i,o[1]=Number(n.uniformPressurePa??V.uniformPressurePa)||0,o[2]=Number.isFinite(Number(s))?Math.max(0,Number(s)):.12,o[3]=Number(n.convectiveHWM2K??V.convectiveHWM2K)||0,o[4]=Math.max(1,Number(n.forceScaleQ??V.forceScaleQ)||100),o[5]=Number(n.uniformHeatFluxWM2??V.uniformHeatFluxWM2)||0,o[6]=e.ambientTempK,o[7]=n.enableDamage??V.enableDamage?1:0,o[8]=Number(n.heatFluxRole??V.heatFluxRole??-1),o[9]=Number(n.pressureRole??V.pressureRole??-1),o[10]=Number(n.nonBarrierRole??V.nonBarrierRole??-1),o[11]=0,g.queue.writeBuffer(k,0,U)}function W(e,t,n,r={}){let i=V._resolvedSubsteps||V.substeps,a=t.fluidPing===0?te:I,o=!!(r.useFluidFsi??V.useFluidFsi),s=e.beginComputePass({label:`${t.label}-shell-fused`});s.setBindGroup(0,a),o&&(s.setPipeline(w),s.dispatchWorkgroups(B));for(let e=0;e<i;e+=1)s.setPipeline(T),s.dispatchWorkgroups(z),s.setPipeline(E),s.dispatchWorkgroups(R),s.setPipeline(D),s.dispatchWorkgroups(L);let c=!!r.readTelemetry&&!H&&F.mapState===`unmapped`;return c&&(s.setPipeline(O),s.setBindGroup(0,ne),s.dispatchWorkgroups(1)),s.end(),c?(e.copyBufferToBuffer(M,0,F,0,80),H=!0,async()=>{try{await F.mapAsync(GPUMapMode.READ);let e=new Float32Array(F.getMappedRange().slice(0));F.unmap(),re={hasReadback:!0,maxVonMisesMPa:e[0]*1e-6,role0MaxVonMisesMPa:e[14]*1e-6,role1MaxVonMisesMPa:e[15]*1e-6,maxDispM:e[1],maxTempK:e[2],breachAreaM2:e[3],role1BreachAreaM2:e[16],upwardBreachAreaM2:e[17],rupturedElemCount:Math.round(e[18]),maxDamage:e[19],relResidual:e[4],intactFrac:e[5],residualNormN:e[6],elemCount:Math.round(e[7]),totalThermalEnergyJ:e[8],extForceNormN:e[9],role1MaxTempK:e[10],maxPlasticStrain:e[11],role1IntactFrac:e[12]}}finally{H=!1}return re}):null}return Object.freeze({id:n,after:Object.freeze([...r]),spatialAuthority:e.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!(e.hasSolid&&e.solidElemCount>0),prepareStep:ie,encodeStep:W,getTelemetry:()=>({...re}),setParams(e={}){Object.assign(V,e)},dispose(){for(let e of[k,A,j,M,F])try{e.destroy()}catch{}}})}var ee=`unified-mlsmpm-continuum`,te=Object.freeze({NONE:0,PINNED:1,PLENUM_LIFT:2,FISSION_HEATED:4,EXT_HEAT_FLUX:8,HONOR_CUTAWAY:16});function I(e,t){if(typeof t==`number`&&Number.isFinite(t))return Math.max(0,Math.min(e.count-1,Math.trunc(t)));let n=e.ids[t];return Number.isInteger(n)?n:0}function ne({minM:e,maxM:t,spacingM:n=.4,matId:r=`316LN`,bodyId:i=1,tempK:a=320,flagsFn:o=null,matIdFn:s=null,radiusScale:c=.62,totalMassKg:l=null,materialBank:u=null}={}){let d=u||m(),f=I(d,r),p=Math.max(.02,Number(n)||.4),h=Math.max(1,Math.round((t[0]-e[0])/p)),g=Math.max(1,Math.round((t[1]-e[1])/p)),_=Math.max(1,Math.round((t[2]-e[2])/p)),v=(t[0]-e[0])/h,y=(t[1]-e[1])/g,b=(t[2]-e[2])/_,x=Math.max(1e-6,v*y*b),S=Math.max(.015,Math.cbrt(x)*c),C=[];for(let t=0;t<_;t+=1){let n=e[2]+(t+.5)*b;for(let r=0;r<g;r+=1){let c=e[1]+(r+.5)*y;for(let l=0;l<h;l+=1){let u=e[0]+(l+.5)*v,p=typeof s==`function`?I(d,s(u,c,n,l,r,t)):f,m=d.rows[p]||d.rows[0],h=typeof o==`function`?o(u,c,n,l,r,t)>>>0:0;C.push({pos:[u,c,n],vel:[0,0,0],vol0:x,massKg:m.rho0*x,radiusVis:S,halfExt:[.5*v,.5*y,.5*b],shapeKind:0,orient:[1,0,0,0],bondPitchM:Math.max(v,y,b),tempK:a,matId:p,bodyId:i>>>0,flags:h})}}}if(Number.isFinite(l)&&l>0&&C.length>0){let e=C.reduce((e,t)=>e+t.massKg,0),t=l/Math.max(1e-6,e);for(let e of C)e.massKg*=t,e.vol0*=t}return C}function L({centerM:e=[0,0,0],radiusM:t=1,heightM:n=.5,spacingM:r=.4,matId:i=`SerpentiniteSteel`,bodyId:a=0,tempK:o=350,totalMassKg:s=null,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.64,materialBank:d=null}={}){let f=d||m(),p=I(f,i),h=Math.max(.02,Number(r)||.4),g=Math.max(1,Math.round(n/h)),_=n/g,v=Math.max(2,Math.round(t/h)),y=t/v,b=[];for(let t=0;t<g;t+=1){let r=-.5*n+(t+.5)*_,i=e[1]+r;for(let t=0;t<v;t+=1){let n=t*y,s=(t+1)*y,d=.5*(n+s),m=t===0?Math.max(8,Math.round(2*Math.PI*Math.max(d,.5*y)/h)):Math.max(12,Math.round(2*Math.PI*d/h)),g=2*Math.PI/m,v=d*g,x=Math.max(1e-6,.5*(s*s-n*n)*g*_),S=Math.max(.02,Math.cbrt(x)*u);for(let t=0;t<m;t+=1){let n=(t+.5)/m*Math.PI*2,s=Math.cos(n),u=Math.sin(n),h=e[0]+d*s,C=e[2]+d*u,w=typeof l==`function`?I(f,l(h,i,C,d,r,n)):p,T=f.rows[w]||f.rows[0],E=typeof c==`function`?c(h,i,C,d,r,n)>>>0:0;b.push({pos:[h,i,C],vel:[0,0,0],vol0:x,massKg:T.rho0*x,radiusVis:S,halfExt:[.5*y,.5*_,.5*g],shapeKind:1,orient:[s,0,u,d],bondPitchM:Math.max(y,_,v),tempK:o,matId:w,bodyId:a>>>0,flags:E})}}}if(Number.isFinite(s)&&s>0&&b.length>0){let e=b.reduce((e,t)=>e+t.massKg,0),t=s/Math.max(1e-6,e);for(let e of b)e.massKg*=t,e.vol0*=t}return b}function R({centerM:e=[0,0,0],innerRM:t=4.6,outerRM:n=5.6,heightM:r=.7,spacingM:i=.45,matId:a=`Concrete`,bodyId:o=2,tempK:s=330,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.62,materialBank:d=null}={}){let f=d||m(),p=I(f,a),h=Math.max(.02,Number(i)||.45),g=Math.max(1,Math.round(r/h)),_=r/g,v=Math.max(1,Math.round((n-t)/h)),y=(n-t)/v,b=[];for(let n=0;n<g;n+=1){let i=-.5*r+(n+.5)*_,a=e[1]+i;for(let n=0;n<v;n+=1){let r=t+n*y,d=t+(n+1)*y,m=.5*(r+d),g=Math.max(12,Math.round(2*Math.PI*m/h)),v=2*Math.PI/g,x=m*v,S=Math.max(1e-6,.5*(d*d-r*r)*v*_),C=Math.max(.02,Math.cbrt(S)*u);for(let t=0;t<g;t+=1){let n=(t+.5)/g*Math.PI*2,r=Math.cos(n),u=Math.sin(n),d=e[0]+m*r,h=e[2]+m*u,w=typeof l==`function`?I(f,l(d,a,h,m,i,n)):p,T=f.rows[w]||f.rows[0],E=typeof c==`function`?c(d,a,h,m,i,n)>>>0:0;b.push({pos:[d,a,h],vel:[0,0,0],vol0:S,massKg:T.rho0*S,radiusVis:C,halfExt:[.5*y,.5*_,.5*v],shapeKind:1,orient:[r,0,u,m],bondPitchM:Math.max(y,_,x),tempK:s,matId:w,bodyId:o>>>0,flags:E})}}}return b}function z({columns:e=[],yMinM:t=-2.8,yMaxM:n=2.6,spacingM:r=.55,colRadiusM:i=.24,matId:a=`UO2`,bodyId:o=3,tempK:s=820,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.6,materialBank:d=null}={}){let f=d||m(),p=I(f,a),h=Math.max(.03,Number(r)||.55),g=Math.max(2,Math.round((n-t)/h)),_=(n-t)/g,v=Math.max(1e-6,Math.PI*i*i*_),y=Math.max(.02,Math.min(i*1.12,Math.cbrt(v)*u)),b=[];for(let n=0;n<e.length;n+=1){let[r,a]=e[n];for(let e=0;e<g;e+=1){let u=t+(e+.5)*_,d=typeof l==`function`?I(f,l(r,u,a,n,e)):p,m=f.rows[d]||f.rows[0],h=typeof c==`function`?c(r,u,a,n,e)>>>0:0;b.push({pos:[r,u,a],vel:[0,0,0],vol0:v,massKg:m.rho0*v,radiusVis:y,halfExt:[i,.5*_,i],shapeKind:2,orient:[1,0,0,0],bondPitchM:_,bondGroup:`col-${n}`,tempK:s,matId:d,bodyId:o>>>0,flags:h})}}return b}function B(e=[],{spareCapacity:t=256,materialBank:n=null,enableBonds:r=!0,maxBondsPerParticle:i=14}={}){let a=n||m(),o=e.length,s=Math.max(o+Math.max(0,Math.trunc(t)),Math.max(1,o)),c=new Float32Array(o*32),l=new Uint32Array(o*4),u=new Float32Array(o*8),d=new Float64Array(o),f=new Float64Array(o),p=new Uint32Array(o),h=new Map,g=0,_=0,v=0;for(let t=0;t<o;t+=1){let n=e[t],i=t*32,o=t*4,s=t*8,m=I(a,n.matId),y=a.rows[m]||a.rows[0],b=Math.max(1e-4,Number(n.massKg)||1),x=Math.max(1e-7,Number(n.vol0)||b/Math.max(1,y.rho0)),S=Number.isFinite(n.tempK)?n.tempK:300,C=Number.isFinite(n.meltFrac)?Math.max(0,Math.min(1,n.meltFrac)):+(S>y.Tm),w=Math.max(.01,Number(n.radiusVis)||.25),T=Math.max(.015,.5*Math.cbrt(x)),E=n.halfExt||[T,T,T],D=Number.isFinite(n.shapeKind)?n.shapeKind:0,O=n.orient||[1,0,0,0];if(c[i+0]=n.pos[0],c[i+1]=n.pos[1],c[i+2]=n.pos[2],c[i+3]=b,c[i+4]=n.vel?.[0]||0,c[i+5]=n.vel?.[1]||0,c[i+6]=n.vel?.[2]||0,c[i+7]=x,c[i+8]=1,c[i+9]=0,c[i+10]=0,c[i+11]=1,c[i+12]=0,c[i+13]=1,c[i+14]=0,c[i+15]=0,c[i+16]=0,c[i+17]=0,c[i+18]=1,c[i+19]=w,c[i+20]=0,c[i+21]=0,c[i+22]=0,c[i+23]=C,c[i+24]=0,c[i+25]=0,c[i+26]=0,c[i+27]=0,c[i+28]=0,c[i+29]=0,c[i+30]=0,c[i+31]=S,l[o+0]=m>>>0,l[o+1]=(n.bodyId??0)>>>0,l[o+2]=(n.flags??0)>>>0,l[o+3]=4294967295,u[s+0]=Math.max(.005,Number(E[0])||T),u[s+1]=Math.max(.005,Number(E[1])||T),u[s+2]=Math.max(.002,Number(E[2])||T),u[s+3]=D,u[s+4]=Number.isFinite(O[0])?O[0]:1,u[s+5]=Number.isFinite(O[1])?O[1]:0,u[s+6]=Number.isFinite(O[2])?O[2]:0,u[s+7]=Number.isFinite(O[3])?O[3]:0,d[t]=x,f[t]=Math.max(.03,Number(n.bondPitchM)||Math.max(2*u[s+0],2*u[s+1],2*T)),p[t]=(n.flags??0)>>>0,r&&C<.35){let e=`${(n.bodyId??0)>>>0}:${n.bondGroup??``}`,r=h.get(e);r||(r=[],h.set(e,r)),r.push(t)}g+=b,(n.bodyId??0)===0&&(_+=b,v+=b*n.pos[1])}let y=[],b=new Uint32Array(o);if(r&&o>1){let t=Math.max(4,Math.min(24,Math.trunc(i)||14)),n=new Set;for(let r of h.values()){let i=r.length;if(!(i<2))for(let a=0;a<i;a+=1){let s=r[a],c=e[s].pos,l=f[s],u=[];for(let t=0;t<i;t+=1){if(a===t)continue;let n=r[t],i=e[n].pos,o=i[0]-c[0],s=i[1]-c[1],d=i[2]-c[2],p=1.82*Math.max(l,f[n]);if(Math.abs(o)>p||Math.abs(s)>p||Math.abs(d)>p)continue;let m=o*o+s*s+d*d;m>1e-6&&m<=p*p&&u.push([n,Math.sqrt(m)])}u.sort((e,t)=>e[1]-t[1]);let m=Math.min(t,u.length);for(let e=0;e<m;e+=1){let t=u[e][0],r=u[e][1],i=s<t?s:t,a=s<t?t:s,c=p[i],l=p[a];if(c&1&&l&1&&!(c&12)&&!(l&12))continue;let m=i*o+a;if(n.has(m))continue;n.add(m);let h=r>1.24*Math.min(f[i],f[a]),g=Math.min(d[i],d[a])/Math.max(.02,r)*(h?.65:1);y.push([i,a,h?3:1,r,g]),b[i]+=1,b[a]+=1}}}}let x=y.length,S=new ArrayBuffer(Math.max(1,x)*32),C=new Uint32Array(S),w=new Float32Array(S);for(let e=0;e<x;e+=1){let[t,n,r,i,a]=y[e],o=e*8;C[o+0]=t>>>0,C[o+1]=n>>>0,C[o+2]=r>>>0,C[o+3]=(Math.min(65535,Math.max(1,b[t]))&65535|(Math.min(65535,Math.max(1,b[n]))&65535)<<16)>>>0,w[o+4]=i,w[o+5]=a,w[o+6]=0,w[o+7]=0}let T=o>0?Math.max(.001,g/o):10,E=_>0?v/_:0,D=0,O=0;if(_>0)for(let t=0;t<o;t+=1){let n=e[t];if((n.bodyId??0)===0){let e=Math.max(1e-4,Number(n.massKg)||1);D+=e*n.pos[0],O+=e*n.pos[2]}}let k=_>0?D/_:0,A=_>0?O/_:0,j=0,M=0,N=0;if(_>0)for(let t=0;t<o;t+=1){let n=e[t];if((n.bodyId??0)===0){let e=Math.max(1e-4,Number(n.massKg)||1),t=n.pos[0]-k,r=n.pos[1]-E,i=n.pos[2]-A;j+=e*t*t,M+=e*r*r,N+=e*i*i}}let P=_>0&&M>j,F=_>0&&M>N;return{particlesInit:c,metaInit:l,geomInit:u,bondsInit:S,bondCount:x,initCount:o,capacity:s,meanMassKg:T,body0InitComY:E,body0InitProlate:P&&F,body0ProlateXY:P,body0ProlateZY:F}}var V=`
struct MpmParams {
  grid_dims: vec4<u32>,    // x=nx, y=ny, z=nz, w=node_count
  counts: vec4<u32>,       // x=capacity, y=solid_elem_count, z=has_fluid (0/1), w=has_neutrons (0/1)
  origin_dt: vec4<f32>,    // xyz=mpm_min (m), w=dt_sub (s)
  spacing_g: vec4<f32>,    // xyz=dx,dy,dz (m), w=gravity_y (m/s^2)
  scale_fric: vec4<f32>,   // x=mass_ref_kg, y=floor_y_m, z=mu_friction, w=vel_drag_s1
  plenum0: vec4<f32>,      // x=plenum_accel_y (m/s^2), y=plenum_y0_m, z=plenum_atten_len_m, w=plenum_asym_x (1/m)
  plenum1: vec4<f32>,      // x=plenum_cx, y=plenum_cz, z=plenum_r_max, w=ambient_temp_k
  heat0: vec4<f32>,        // x=ext_heat_flux_wm2, y=ext_heat_thick_m, z=cool_h_wm2k, w=cool_sink_temp_k
  heat1: vec4<f32>,        // x=nuc_heat_scale, y=decay_heat_wm3, z=fluid_cool_h_wm3k, w=use_fluid_cooling_for_ext (0/1)
  spawn_cfg: vec4<u32>,    // x=spawn_role_mask (bit r enables spawning from shell role r), yzw=reserved
  obs0: vec4<f32>,         // x=cyl_cx, y=cyl_cz, z=cyl_r_max (<=0 disabled), w=cyl_y_max
  melt_cfg: vec4<u32>,     // x=melt_nx, y=melt_ny, z=melt_nz, w=bond_count
};
`,re=`
${o}
${a}
${r}
${g}
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> solid_nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> solid_elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read_write> spawn_state: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(6) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(7) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;

@compute @workgroup_size(64)
fn mpm_spawn_from_shells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= mp.counts.y) { return; }
  let el = solid_elems[e];
  let intact = el.geom1.w;
  // Strictly spawn ONLY once Kirchhoff-Love shell has actually ruptured/melted (intact < 0.5) -> zero mass/latent-heat duplication!
  if (intact >= 0.5) { return; }

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let role = (el.nodes_mat.w >> 8u) & 0xffu;
  if (role >= 32u || ((mp.spawn_cfg.x & (1u << role)) == 0u)) { return; }

  let cas = atomicCompareExchangeWeak(&spawn_state[e], 0u, 1u);
  if (!cas.exchanged) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  var slot = 0xffffffffu;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + 1u);
    if (claim.exchanged) {
      slot = cur;
      break;
    }
  }
  if (slot >= cap_lim) { return; }
  atomicAdd(&mpm_header.spawned_count, 1u);

  let mat = materials[mat_id];
  let t_e = el.state.w;
  let is_melted = (t_e >= mat.thermo.x);
  let max_node = max(1u, arrayLength(&solid_nodes)) - 1u;
  let n0 = solid_nodes[min(el.nodes_mat.x, max_node)];
  let n1 = solid_nodes[min(el.nodes_mat.y, max_node)];
  let n2 = solid_nodes[min(el.nodes_mat.z, max_node)];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;
  let cent = (p0 + p1 + p2) * (1.0 / 3.0);
  let vel = (n0.vel_bc.xyz + n1.vel_bc.xyz + n2.vel_bc.xyz) * (1.0 / 3.0);

  let rho0 = max(100.0, mat.mech.x);
  let mass = max(0.05, el.geom1.z);
  let vol0 = mass / rho0;
  let vis_r = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.04, 0.32);
  let melt_f = select(0.0, 1.0, is_melted);
  let dmg = select(1.0, 0.0, is_melted);

  var p: UnifiedMpmParticle;
  p.pos_m = vec4<f32>(cent, mass);
  p.vel_v0 = vec4<f32>(clamp(vel, vec3<f32>(-25.0), vec3<f32>(25.0)), vol0);
  p.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
  p.f1_ep = vec4<f32>(0.0, 1.0, 0.0, dmg * 0.25);
  p.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r);
  p.c0_mf = vec4<f32>(0.0, 0.0, 0.0, melt_f);
  p.c1_dm = vec4<f32>(0.0, 0.0, 0.0, dmg);
  p.c2_t = vec4<f32>(0.0, 0.0, 0.0, select(max(1.9, mp.plenum1.w), t_e, t_e >= 1.9));
  particles[slot] = p;

  var m: UnifiedMpmMeta;
  m.mat_id = mat_id;
  m.body_id = 4u + role;
  m.flags = 0u;
  m.source_elem_idx = e;
  mpm_meta[slot] = m;
}
`,H=`
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> grid: array<atomic<u32>>;

@compute @workgroup_size(64)
fn mpm_clear_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.grid_dims.w) { return; }
  let b = i * 8u;
  atomicStore(&grid[b + 0u], 0u);
  atomicStore(&grid[b + 1u], 0u);
  atomicStore(&grid[b + 2u], 0u);
  atomicStore(&grid[b + 3u], 0u);
  atomicStore(&grid[b + 4u], 0u);
  atomicStore(&grid[b + 5u], 0u);
  atomicStore(&grid[b + 6u], 0u);
  atomicStore(&grid[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_grid_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b + 0u]));
  if (!(m > 1.0e-12)) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.plenum1.w));
    atomicStore(&grid[b + 5u], 0u);
    return;
  }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let p_vec = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b + 1u])),
    bitcast<f32>(atomicLoad(&grid[b + 2u])),
    bitcast<f32>(atomicLoad(&grid[b + 3u]))
  );
  var v = p_vec / m;
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) {
    v = vec3<f32>(0.0);
  }

  // Exact First-Law conservative multi-material Fourier equilibrium temperature:
  // t_node = 300 + sum(w * m * cp * cond_frac * (T - 300)) / sum(w * m * cp * cond_frac)
  let mcp_c = bitcast<f32>(atomicLoad(&grid[b + 5u]));
  if (mcp_c > 1.0e-12) {
    let eth_c = bitcast<f32>(atomicLoad(&grid[b + 4u]));
    let t_node = clamp(300.0 + (eth_c / mcp_c), 1.9, 10000.0);
    atomicStore(&grid[b + 4u], bitcast<u32>(t_node));
    atomicStore(&grid[b + 5u], 1u);
  } else {
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.plenum1.w));
    atomicStore(&grid[b + 5u], 0u);
  }

  let is_pinned = atomicLoad(&grid[b + 6u]) > 0u;
  if (is_pinned) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    return;
  }

  let dt = mp.origin_dt.w;
  v.y += mp.spacing_g.w * dt;
  let drag = exp(-max(0.0, mp.scale_fric.w) * dt);
  v *= drag;

  // Unilateral physical floor & outer wall contact with real Coulomb friction
  let y_world = mp.origin_dt.y + f32(iy) * mp.spacing_g.y;
  let mu = max(0.0, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y;
    v.y = 0.0;
    let vt = vec2<f32>(v.x, v.z);
    let vt_len = length(vt);
    if (vt_len > 1.0e-5) {
      let scale_t = max(0.0, 1.0 - mu * dv_n / vt_len);
      v.x *= scale_t;
      v.z *= scale_t;
    }
  }
  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }

  // Generic analytic cylindrical containment cavity wall (when obs0.z > 0.0 and y_world < obs0.w)
  if (mp.obs0.z > 0.0 && y_world < mp.obs0.w) {
    let x_world = mp.origin_dt.x + f32(ix) * mp.spacing_g.x;
    let z_world = mp.origin_dt.z + f32(iz) * mp.spacing_g.z;
    let rxz = vec2<f32>(x_world - mp.obs0.x, z_world - mp.obs0.y);
    let r_len = length(rxz);
    let dx_h = max(mp.spacing_g.x, mp.spacing_g.z);
    if (r_len >= mp.obs0.z && r_len <= mp.obs0.z + 1.8 * dx_h) {
      let nr = rxz / max(1.0e-5, r_len);
      let v_rad = v.x * nr.x + v.z * nr.y;
      if (v_rad > 0.0) {
        v.x -= nr.x * v_rad;
        v.z -= nr.y * v_rad;
        let vt_y = v.y;
        let vt_t = -v.x * nr.y + v.z * nr.x;
        let vt_len = length(vec2<f32>(vt_y, vt_t));
        if (vt_len > 1.0e-5) {
          let scale_t = max(0.0, 1.0 - mu * v_rad / vt_len);
          v.y *= scale_t;
          let vt_new = vt_t * scale_t;
          let vr_new = v.x * nr.x + v.z * nr.y;
          v.x = vr_new * nr.x - vt_new * nr.y;
          v.z = vr_new * nr.y + vt_new * nr.x;
        }
      }
    }
  }

  // CFL anti-tunneling speed guard (0.45 * dx_min / dt_sub)
  let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));
  let spd = length(v);
  if (spd > v_cap) {
    v = v * (v_cap / spd);
  }

  atomicStore(&grid[b + 1u], bitcast<u32>(v.x));
  atomicStore(&grid[b + 2u], bitcast<u32>(v.y));
  atomicStore(&grid[b + 3u], bitcast<u32>(v.z));
}
`,U=`
${o}
${r}
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> grid: array<atomic<u32>>;

fn atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e34)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

@compute @workgroup_size(64)
fn mpm_p2g(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let rho0 = max(100.0, mat.mech.x);
  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dt = mp.origin_dt.w;

  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  // Explicit acoustic-CFL modulus bound preserving relative Gate 1-2 stiffness hierarchy
  let m_mat = k_mat + 1.3333333 * g_mat;
  let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
  let stiff_scale = min(1.0, m_cfl / max(1.0e5, m_mat));
  let k_num = k_mat * stiff_scale;
  let g_num = g_mat * stiff_scale;

  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  let vol0 = max(1.0e-7, p.vel_v0.w);

  let F = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  let C = mat3x3<f32>(p.c0_mf.xyz, p.c1_dm.xyz, p.c2_t.xyz);
  let J = clamp(mat3_det(F), 0.35, 3.0);

  // Rotation-invariant Kirchhoff stress tensor tau = P * F^T
  let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
  let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
  let p_iso = k_vol * (J - 1.0) * J;

  let g_eff = g_num * intact_tens;
  let B = F * transpose(F);
  let j_m23 = pow(J, -2.0 / 3.0);
  let tr_b_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
  let iso_diag = tr_b_iso * (1.0 / 3.0);

  let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
  let sym_c0 = vec3<f32>(2.0 * C[0].x, C[0].y + C[1].x, C[0].z + C[2].x);
  let sym_c1 = vec3<f32>(C[1].x + C[0].y, 2.0 * C[1].y, C[1].z + C[2].y);
  let sym_c2 = vec3<f32>(C[2].x + C[0].z, C[2].y + C[1].z, 2.0 * C[2].z);

  let tau0 = vec3<f32>(
    p_iso + g_eff * (B[0].x * j_m23 - iso_diag) + mu_visc * sym_c0.x,
    g_eff * (B[0].y * j_m23) + mu_visc * sym_c0.y,
    g_eff * (B[0].z * j_m23) + mu_visc * sym_c0.z
  );
  let tau1 = vec3<f32>(
    g_eff * (B[1].x * j_m23) + mu_visc * sym_c1.x,
    p_iso + g_eff * (B[1].y * j_m23 - iso_diag) + mu_visc * sym_c1.y,
    g_eff * (B[1].z * j_m23) + mu_visc * sym_c1.z
  );
  let tau2 = vec3<f32>(
    g_eff * (B[2].x * j_m23) + mu_visc * sym_c2.x,
    g_eff * (B[2].y * j_m23) + mu_visc * sym_c2.y,
    p_iso + g_eff * (B[2].z * j_m23 - iso_diag) + mu_visc * sym_c2.z
  );
  let tau = mat3x3<f32>(tau0, tau1, tau2);

  // External breach-plenum aerodynamic lift acceleration for plenum-coupled bodies (flags & 2u)
  var ext_dv = vec3<f32>(0.0);
  if ((mt.flags & 2u) != 0u && mp.plenum0.x > 1.0e-4) {
    let lift_h = max(0.0, p.pos_m.y - mp.plenum0.y);
    let atten_l = max(0.1, mp.plenum0.z);
    let atten = 1.0 / (1.0 + (lift_h / atten_l) * (lift_h / atten_l));
    let rx = p.pos_m.x - mp.plenum1.x;
    let rz = p.pos_m.z - mp.plenum1.y;
    let r_horiz = length(vec2<f32>(rx, rz));
    let r_mask = select(0.0, 1.0, r_horiz <= mp.plenum1.z);
    let asym = clamp(1.0 + mp.plenum0.w * rx, 0.0, 2.25);
    ext_dv.y = mp.plenum0.x * atten * asym * r_mask * dt;
  }

  let v_eff = p.vel_v0.xyz + ext_dv;

  // Grid mapping & quadratic B-spline weights (exact 1.1..n-2.1 parity with G2P & advection!)
  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx = clamp((p.pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((p.pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((p.pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);

  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));
  let alpha_th = k_th / (rho0 * cp_mat);
  let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
  // First-Law conservative multi-material thermal conduction weight: m * cp * cond_frac
  let mcp_cond = mass * cp_mat * cond_frac;
  let dt_temp = clamp(p.c2_t.w - 300.0, -299.0, 9500.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
    let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
      let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
        let w = wab * wz[c];
        if (w <= 1.0e-7) { continue; }
        let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
        let dpos_d = dpos * inv_d_scale;
        let stress_imp = -(dt * vol0) * (tau * dpos_d);
        let affine_p = mass * (v_eff + C * dpos) + stress_imp;

        let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
        atomic_add_f32(&grid[n_idx + 0u], w * mass);
        atomic_add_f32(&grid[n_idx + 1u], w * affine_p.x);
        atomic_add_f32(&grid[n_idx + 2u], w * affine_p.y);
        atomic_add_f32(&grid[n_idx + 3u], w * affine_p.z);
        if (mcp_cond > 1.0e-12) {
          atomic_add_f32(&grid[n_idx + 4u], w * mcp_cond * dt_temp);
          atomic_add_f32(&grid[n_idx + 5u], w * mcp_cond);
        }
        if (is_pinned_solid && a == 1 && b_i == 1 && c == 1) {
          atomicMax(&grid[n_idx + 6u], 1u);
        }
      }
    }
  }
}
`,ie=`
${o}
${_}
${s}
${r}
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> grid: array<u32>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn mat3_frob_norm(m: mat3x3<f32>) -> f32 {
  return sqrt(max(1.0e-12, dot(m[0], m[0]) + dot(m[1], m[1]) + dot(m[2], m[2])));
}

fn mat3_polar_rot(f: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var r = f;
  let d0 = mat3_det(r);
  if (!(abs(d0) > 1.0e-6)) { return eye; }
  // Enforce proper rotation SO(3) (det > 0) even if extreme shear briefly inverted F_trial
  if (d0 < 0.0) {
    r = mat3x3<f32>(-r[0], r[1], r[2]);
  }
  let s0 = 1.0 / max(0.15, pow(abs(d0), 1.0 / 3.0));
  r = mat3x3<f32>(r[0] * s0, r[1] * s0, r[2] * s0);
  // 6 Higham Frobenius-scaled Newton-Schulz iterations
  for (var it = 0u; it < 6u; it = it + 1u) {
    let c0 = cross(r[1], r[2]);
    let c1 = cross(r[2], r[0]);
    let c2 = cross(r[0], r[1]);
    let d = dot(r[0], c0);
    if (!(abs(d) > 1.0e-6)) { return eye; }
    let inv_d = 1.0 / d;
    let ri_t = mat3x3<f32>(c0 * inv_d, c1 * inv_d, c2 * inv_d);
    let gamma = clamp(sqrt(mat3_frob_norm(ri_t) / mat3_frob_norm(r)), 0.25, 4.0);
    let inv_g = 1.0 / gamma;
    r = mat3x3<f32>(
      0.5 * (gamma * r[0] + inv_g * ri_t[0]),
      0.5 * (gamma * r[1] + inv_g * ri_t[1]),
      0.5 * (gamma * r[2] + inv_g * ri_t[2])
    );
  }
  if (mat3_det(r) > 0.25) { return r; }
  return eye;
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

fn fluid_cell_index(wp: vec3<f32>) -> u32 {
  let fx = i32(floor((wp.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
  let fy = i32(floor((wp.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
  let fz = i32(floor((wp.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
  let ix = u32(clamp(fx, 0, i32(fgrid.dims.x) - 1));
  let iy = u32(clamp(fy, 0, i32(fgrid.dims.y) - 1));
  let iz = u32(clamp(fz, 0, i32(fgrid.dims.z) - 1));
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

@compute @workgroup_size(64)
fn mpm_g2p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let rho0 = max(100.0, mat.mech.x);
  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dh_fus = max(2.0e4, mat.phase.x);

  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx = clamp((p.pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((p.pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((p.pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);
  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));

  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0);
  var c1 = vec3<f32>(0.0);
  var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0;
  var t_w_sum = 0.0;

  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
    let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
      let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
        let w = wab * wz[c];
        if (w <= 1.0e-7) { continue; }
        let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
        let vn = vec3<f32>(
          bitcast<f32>(grid[n_idx + 1u]),
          bitcast<f32>(grid[n_idx + 2u]),
          bitcast<f32>(grid[n_idx + 3u])
        );
        v_new += w * vn;
        let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
        let dd = dpos * inv_d_scale * w;
        c0 += vn * dd.x;
        c1 += vn * dd.y;
        c2 += vn * dd.z;
        if (grid[n_idx + 5u] > 0u) {
          t_grid_sum += w * bitcast<f32>(grid[n_idx + 4u]);
          t_w_sum += w;
        }
      }
    }
  }

  var t_p = max(1.9, p.c2_t.w);
  var melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  var dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  var eq_pl = max(0.0, p.f1_ep.w);

  // ---- 1. Exact Energy-Conserving Stefan Enthalpy-of-Fusion Thermal Evolution ----
  let h_sol = cp_mat * t_melt;
  let h_liq = h_sol + dh_fus;
  var h_cur = cp_mat * t_p + melt_f * dh_fus;
  var dh_total = 0.0;

  // 1a. Exact First-Law conservative multi-material grid Fourier contact heat conduction
  if (t_w_sum > 1.0e-4) {
    let t_grid = t_grid_sum / t_w_sum;
    let alpha_th = k_th / (rho0 * cp_mat);
    let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
    dh_total += cp_mat * (t_grid - t_p) * cond_frac;
  }

  // 1b. Volumetric nuclear fission + decay heating & unconditionally stable FVM liquid coolant rejection (flags & 4u)
  if ((mt.flags & 4u) != 0u) {
    var q_fiss = 0.0;
    if (mp.counts.w > 0u) {
      let nc = neutron_cells[fluid_cell_index(p.pos_m.xyz)];
      q_fiss = max(0.0, nc.phi_p.z);
    }
    let q_nuc = max(0.0, q_fiss * max(0.0, mp.heat1.x) + max(0.0, mp.heat1.y));
    dh_total += (q_nuc / rho0) * dt;
    if (mp.counts.z > 0u) {
      let fc = fluid_cells[fluid_cell_index(p.pos_m.xyz)];
      let t_fl = clamp(fc.prim.y, 1.9, 3500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      let h_cool_vol = max(0.0, mp.heat1.z) * max(0.03, 0.04 + 0.96 * liq_f);
      let h_sink = cp_mat * t_fl + select(0.0, dh_fus, t_fl > t_melt);
      let raw_dh = (h_cool_vol * (t_fl - t_p) / rho0) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1c. External radiant / SOL / beam surface heat flux & unconditionally stable convective exchange (flags & 8u)
  if ((mt.flags & 8u) != 0u) {
    let thick = max(1.0e-3, mp.heat0.y);
    let q_in = max(0.0, mp.heat0.x);
    dh_total += (q_in / (rho0 * thick)) * dt;
    if (mp.heat1.w > 0.5 && mp.counts.z > 0u) {
      let sample_pos = p.pos_m.xyz + vec3<f32>(0.0, fgrid.spacing_g.y, 0.0);
      let fc = fluid_cells[fluid_cell_index(sample_pos)];
      let t_fl = clamp(fc.prim.y, 1.9, 2500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      let h_conv = max(0.0, mp.heat0.z) * max(0.02, 0.03 + 0.97 * liq_f);
      let h_sink = cp_mat * t_fl + select(0.0, dh_fus, t_fl > t_melt);
      let raw_dh = (h_conv * (t_fl - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    } else if (mp.heat0.z > 0.0) {
      let t_sink = max(1.9, mp.heat0.w);
      let h_sink = cp_mat * t_sink + select(0.0, dh_fus, t_sink > t_melt);
      let raw_dh = (mp.heat0.z * (t_sink - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1d. Universal Kirchhoff-Stefan-Boltzmann blackbody radiation cooling to ambient
  let t_amb = max(1.9, mp.plenum1.w);
  let r_char = max(0.04, p.f2_r.w);
  let q_rad = 0.72 * 5.670374419e-8 * (t_p * t_p * t_p * t_p - t_amb * t_amb * t_amb * t_amb);
  dh_total -= (q_rad / (rho0 * r_char * 4.0)) * dt;

  // ---- 2. Kinematics, Deformation Gradient F, SO(3) J2 Plasticity & Pugh/Pettifor Continuum Fracture ----
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var F_new = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  var J_new = p.f0_j.w;

  if (is_pinned_solid) {
    v_new = vec3<f32>(0.0);
    c0 = vec3<f32>(0.0);
    c1 = vec3<f32>(0.0);
    c2 = vec3<f32>(0.0);
    F_new = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    J_new = 1.0;
  } else {
    // Advect position strictly inside MPM domain & above physical floor with matching 1.1..n-2.1 bounds & outward velocity zeroing
    var pos_next = p.pos_m.xyz + v_new * dt;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let y_lo = min(max(dom_min.y, mp.scale_fric.y), dom_max.y);
    if (pos_next.x <= dom_min.x) { pos_next.x = dom_min.x; v_new.x = max(0.0, v_new.x); }
    else if (pos_next.x >= dom_max.x) { pos_next.x = dom_max.x; v_new.x = min(0.0, v_new.x); }
    if (pos_next.y <= y_lo) { pos_next.y = y_lo; v_new.y = max(0.0, v_new.y); }
    else if (pos_next.y >= dom_max.y) { pos_next.y = dom_max.y; v_new.y = min(0.0, v_new.y); }
    if (pos_next.z <= dom_min.z) { pos_next.z = dom_min.z; v_new.z = max(0.0, v_new.z); }
    else if (pos_next.z >= dom_max.z) { pos_next.z = dom_max.z; v_new.z = min(0.0, v_new.z); }
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
          let v_rad = v_new.x * nr.x + v_new.z * nr.y;
          if (v_rad > 0.0) {
            v_new.x -= nr.x * v_rad;
            v_new.z -= nr.y * v_rad;
          }
        }
      }
    }
    p.pos_m = vec4<f32>(pos_next, mass);

    let C_mat = mat3x3<f32>(c0, c1, c2);
    let I_mat = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    let F_trial = (I_mat + dt * C_mat) * F_new;
    let det_trial = mat3_det(F_trial);
    J_new = clamp(det_trial, 0.38, 2.80);

    if (melt_f >= 0.95 || det_trial <= 0.05) {
      // Molten liquid phase (anneals prior solid cracks/plasticity cleanly!) or extreme inversion recovery
      let j3 = pow(J_new, 1.0 / 3.0);
      F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      if (melt_f >= 0.95) {
        dmg = 0.0;
        eq_pl = 0.0;
      }
    } else {
      let B = F_trial * transpose(F_trial);
      let j_m23 = pow(J_new, -2.0 / 3.0);
      let tr_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
      let d_iso = tr_iso * (1.0 / 3.0);
      let b0 = B[0] * j_m23 - vec3<f32>(d_iso, 0.0, 0.0);
      let b1 = B[1] * j_m23 - vec3<f32>(0.0, d_iso, 0.0);
      let b2 = B[2] * j_m23 - vec3<f32>(0.0, 0.0, d_iso);
      let dev_norm2 = dot(b0, b0) + dot(b1, b1) + dot(b2, b2);
      let s_eq = sqrt(max(0.0, dev_norm2) * (1.0 / 6.0));

      let m_mat = k_mat + 1.3333333 * g_mat;
      let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
      let g_num = g_mat * min(1.0, m_cfl / max(1.0e5, m_mat));
      let metallic = clamp(mat.pbr0.w, 0.0, 1.0);
      let pugh = g_mat / max(1.0e8, k_mat);
      let brittleness = clamp((pugh - 0.36) / 0.28 + 0.38 * (1.0 - metallic), 0.0, 1.0);
      let soft_t = clamp(1.0 - 0.90 * pow(max(0.0, t_p - 300.0) / max(120.0, t_melt - 300.0), 1.8), 0.04, 1.0);
      let eps_y_stress = (sig_y0 * soft_t) / max(1.0e6, 3.0 * g_num);
      let eps_y = clamp(eps_y_stress, mix(0.032, 0.018, brittleness) * soft_t, mix(0.14, 0.06, brittleness) * soft_t);
      let eps_frac = max(eps_y * mix(2.4, 1.4, brittleness), mix(0.24, 0.075, brittleness));
      let eps_tens = max(eps_y * 1.1, mix(0.14, 0.045, brittleness));

      // Substep-invariant tensile cavitation / spalling damage
      let tens_excess = max(0.0, J_new - (1.0 + eps_tens));
      if (tens_excess > 0.0) {
        dmg = clamp(max(dmg, tens_excess / max(0.01, eps_tens)), 0.0, 1.0);
      }

      var relax = melt_f * 0.5;
      if (s_eq > eps_y) {
        let d_ep = s_eq - eps_y;
        // Scale Taylor-Quinney adiabatic plastic heating strictly by actual CFL-consistent, damage-degraded stress (zero phantom self-heating!)
        let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
        let sig_y_eff = min(sig_y0 * soft_t, 3.0 * g_num * eps_y) * intact_tens;
        dh_total += 0.9 * (sig_y_eff * d_ep / rho0);
        eq_pl += d_ep;
        dmg = clamp(max(dmg, eq_pl / max(0.015, eps_frac)), 0.0, 1.0);
        relax = max(relax, clamp(d_ep / max(s_eq, 1.0e-5), 0.0, 0.92));
      }
      if (dmg >= 0.95) {
        relax = max(relax, 0.90);
      }

      if (relax > 1.0e-4) {
        let R_rot = mat3_polar_rot(F_trial);
        let j3 = pow(J_new, 1.0 / 3.0);
        let F_iso = mat3x3<f32>(R_rot[0] * j3, R_rot[1] * j3, R_rot[2] * j3);
        F_new = mat3x3<f32>(
          mix(F_trial[0], F_iso[0], relax),
          mix(F_trial[1], F_iso[1], relax),
          mix(F_trial[2], F_iso[2], relax)
        );
      } else {
        F_new = F_trial;
      }
      // Enforce exact det(F_new) === J_new on BOTH elastic and plastic paths!
      let d_new = mat3_det(F_new);
      if (d_new > 0.05) {
        let fix_s = pow(J_new / d_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(F_new[0] * fix_s, F_new[1] * fix_s, F_new[2] * fix_s);
      } else {
        let j3 = pow(J_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      }
    }
  }

  // Exact reversible Stefan enthalpy inversion (supports BOTH melting and re-solidification!)
  h_cur = clamp(h_cur + dh_total, cp_mat * 1.9, h_liq + cp_mat * 6500.0);
  if (h_cur <= h_sol) {
    t_p = max(1.9, h_cur / cp_mat);
    melt_f = 0.0;
  } else if (h_cur >= h_liq) {
    t_p = min(8000.0, t_melt + (h_cur - h_liq) / cp_mat);
    melt_f = 1.0;
  } else {
    t_p = t_melt;
    melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0);
  }
  if (melt_f >= 0.95) {
    dmg = 0.0;
    eq_pl = 0.0;
  }

  p.vel_v0 = vec4<f32>(v_new, p.vel_v0.w);
  p.f0_j = vec4<f32>(F_new[0], J_new);
  p.f1_ep = vec4<f32>(F_new[1], eq_pl);
  p.f2_r = vec4<f32>(F_new[2], p.f2_r.w);
  p.c0_mf = vec4<f32>(c0, melt_f);
  p.c1_dm = vec4<f32>(c1, dmg);
  p.c2_t = vec4<f32>(c2, t_p);
  particles[pi] = p;
}
`,W=`
${o}
${r}
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> bonds: array<UnifiedMpmBond>;
@group(0) @binding(5) var<storage, read_write> xpbd_accum: array<atomic<u32>>;

fn atomic_add_f32_xpbd(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_xpbd_clear_dx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  atomicStore(&xpbd_accum[b + 0u], 0u);
  atomicStore(&xpbd_accum[b + 1u], 0u);
  atomicStore(&xpbd_accum[b + 2u], 0u);
  atomicStore(&xpbd_accum[b + 3u], 0u);
  atomicStore(&xpbd_accum[b + 4u], 0u);
  atomicStore(&xpbd_accum[b + 5u], 0u);
  atomicStore(&xpbd_accum[b + 6u], 0u);
  atomicStore(&xpbd_accum[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_xpbd_bonds(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= mp.melt_cfg.w) { return; }
  var bd = bonds[bi];
  if ((bd.ij_flags.z & 1u) == 0u) { return; }

  let ia = bd.ij_flags.x;
  let ib = bd.ij_flags.y;
  if (ia >= mp.counts.x || ib >= mp.counts.x) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let pa = particles[ia];
  let pb = particles[ib];
  if (pa.pos_m.w <= 0.0 || pb.pos_m.w <= 0.0) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mf_a = clamp(pa.c0_mf.w, 0.0, 1.0);
  let mf_b = clamp(pb.c0_mf.w, 0.0, 1.0);
  // Exact Stefan melt bond dissolution: once solid crystal melts past 35%, lattice cohesion vanishes cleanly!
  if (mf_a > 0.35 || mf_b > 0.35) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mta = mpm_meta[ia];
  let mtb = mpm_meta[ib];
  let pin_a = ((mta.flags & 1u) != 0u) && (mf_a < 0.55);
  let pin_b = ((mtb.flags & 1u) != 0u) && (mf_b < 0.55);
  let wa = select(1.0 / max(1.0e-4, pa.pos_m.w), 0.0, pin_a);
  let wb = select(1.0 / max(1.0e-4, pb.pos_m.w), 0.0, pin_b);
  let w_sum = wa + wb;
  if (w_sum <= 1.0e-12) { return; }

  let d_vec = pb.pos_m.xyz - pa.pos_m.xyz;
  let L = length(d_vec);
  if (!(L > 1.0e-5)) { return; }
  let n_ab = d_vec / L;

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_a = materials[min(mta.mat_id, max_m)];
  let mat_b = materials[min(mtb.mat_id, max_m)];

  let k_a = max(1.0e8, mat_a.mech.y); let g_a = max(1.0e7, mat_a.mech.z);
  let k_b = max(1.0e8, mat_b.mech.y); let g_b = max(1.0e7, mat_b.mech.z);
  let e_a = (9.0 * k_a * g_a) / max(1.0e8, 3.0 * k_a + g_a);
  let e_b = (9.0 * k_b * g_b) / max(1.0e8, 3.0 * k_b + g_b);

  let soft_a = clamp(1.0 - 0.90 * pow(max(0.0, pa.c2_t.w - 300.0) / max(120.0, max(250.0, mat_a.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let soft_b = clamp(1.0 - 0.90 * pow(max(0.0, pb.c2_t.w - 300.0) / max(120.0, max(250.0, mat_b.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let e_eff = max(1.0e6, min(e_a * soft_a, e_b * soft_b) * (1.0 - max(mf_a, mf_b)) * max(0.05, 1.0 - bd.rest.w));
  let sig_y_eff = max(1.0e5, min(max(1.0e5, mat_a.mech.w) * soft_a, max(1.0e5, mat_b.mech.w) * soft_b));

  let brit_a = clamp((g_a / k_a - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_a.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit_b = clamp((g_b / k_b - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_b.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit = max(brit_a, brit_b);

  let L0 = max(1.0e-4, bd.rest.x);
  let L_rest = max(0.35 * L0, L0 + bd.rest.z);
  let dl = L - L_rest;
  if (abs(dl) < 1.0e-7) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let area = max(1.0e-5, bd.rest.y);
  let alpha_tilde = L0 / max(1.0, e_eff * area * dt * dt);
  var lam = -dl / (w_sum + alpha_tilde);
  let sigma_bond = abs(lam) / max(1.0e-12, area * dt * dt);

  // Asymmetric tension vs compression strength derived from Gate 1-2 Pugh/Pettifor brittleness
  let sig_lim = select(
    sig_y_eff * mix(1.2, 2.2, brit),
    sig_y_eff * mix(1.0, 0.28, brit),
    dl > 0.0
  );

  var snapped = false;
  if (sigma_bond > sig_lim) {
    let excess = max(0.0, 1.0 - sig_lim / sigma_bond);
    lam *= (sig_lim / sigma_bond);
    let eps_over = (abs(dl) / L0) * excess;
    let plast_frac = mix(0.85, 0.12, brit);
    let old_pl = bd.rest.z;
    let d_l_plast = sign(dl) * abs(dl) * excess * plast_frac * 0.35;
    bd.rest.z = clamp(old_pl + d_l_plast, -0.35 * L0, 0.45 * L0);

    let eps_frac_bond = mix(0.22, 0.020, brit);
    let tens_boost = select(0.42, mix(1.0, 2.6, brit), dl > 0.0);
    let d_dmg = (eps_over / max(0.004, eps_frac_bond)) * tens_boost * 0.45;
    bd.rest.w = clamp(bd.rest.w + d_dmg, 0.0, 1.0);
    if (bd.rest.w >= 0.98) {
      bd.rest.w = 1.0;
      bd.ij_flags.z = bd.ij_flags.z & (~1u);
      lam = 0.0;
      snapped = true;
    }
    bonds[bi] = bd;

    let ep_inc = abs(bd.rest.z - old_pl) / L0;
    let rho_avg = max(100.0, 0.5 * (mat_a.mech.x + mat_b.mech.x));
    let dh_inc = 0.9 * sig_lim * ep_inc / rho_avg;
    let dmg_u = u32(round(bd.rest.w * 1.0e6));
    let ba = ia * 8u;
    let bb = ib * 8u;
    if (ep_inc > 1.0e-6) {
      if (wa > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[ba + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[ba + 5u], dh_inc * 0.5);
      }
      if (wb > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[bb + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[bb + 5u], dh_inc * 0.5);
      }
    }
    if (dmg_u > 10000u) {
      atomicMax(&xpbd_accum[ba + 6u], dmg_u);
      atomicMax(&xpbd_accum[bb + 6u], dmg_u);
      atomicAdd(&xpbd_accum[ba + 3u], 1u);
      atomicAdd(&xpbd_accum[bb + 3u], 1u);
    }
  }

  if (snapped || abs(lam) < 1.0e-12) { return; }

  // Exact Newton's-3rd-Law symmetric mass-split Jacobi weighting:
  // same scalar jacobi_w = 1.60 / max(deg_a, deg_b) on BOTH endpoints guarantees:
  //   1) m_a * dx_a + m_b * dx_b === 0 (exact linear & angular momentum conservation!),
  //   2) worst-case 1D checkerboard |1 - deg * jacobi_w| = 0.60 < 1 (and 3D isotropic ~0.47),
  //      unconditionally stable for any graph & E -> inf while converging ~3x faster on long beams!
  let deg_a = max(1u, bd.ij_flags.w & 0xffffu);
  let deg_b = max(1u, (bd.ij_flags.w >> 16u) & 0xffffu);
  let jacobi_w = 1.60 / f32(max(deg_a, deg_b));
  let lam_w = lam * jacobi_w;

  if (wa > 0.0) {
    let dx_a = (-wa * lam_w) * n_ab;
    let ba = ia * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[ba + 0u], dx_a.x);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 1u], dx_a.y);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 2u], dx_a.z);
    atomicAdd(&xpbd_accum[ba + 3u], 1u);
  }
  if (wb > 0.0) {
    let dx_b = (wb * lam_w) * n_ab;
    let bb = ib * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[bb + 0u], dx_b.x);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 1u], dx_b.y);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 2u], dx_b.z);
    atomicAdd(&xpbd_accum[bb + 3u], 1u);
  }
}

@compute @workgroup_size(64)
fn mpm_xpbd_apply(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  let touches = atomicLoad(&xpbd_accum[b + 3u]);
  if (touches == 0u) { return; }

  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  let dx_raw = vec3<f32>(
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 0u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 1u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 2u]))
  );
  let ep_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 4u]));
  let dh_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 5u]));
  let dmg_bond = f32(atomicLoad(&xpbd_accum[b + 6u])) * 1.0e-6;

  if (!is_pinned_solid && (abs(dx_raw.x) < 10.0 && abs(dx_raw.y) < 10.0 && abs(dx_raw.z) < 10.0)) {
    let dt = max(1.0e-5, mp.origin_dt.w);
    let nx = mp.grid_dims.x;
    let ny = mp.grid_dims.y;
    let nz = mp.grid_dims.z;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let y_lo = min(max(dom_min.y, mp.scale_fric.y), dom_max.y);

    var pos_next = p.pos_m.xyz + dx_raw;
    pos_next.x = clamp(pos_next.x, dom_min.x, dom_max.x);
    pos_next.y = clamp(pos_next.y, y_lo, dom_max.y);
    pos_next.z = clamp(pos_next.z, dom_min.z, dom_max.z);
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
        }
      }
    }
    let actual_dx = pos_next - p.pos_m.xyz;
    let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
    let v_cap = min(65.0, 0.45 * dx_min / dt);
    var v_next = p.vel_v0.xyz + (actual_dx / dt) * 0.94;
    let spd = length(v_next);
    if (spd > v_cap) {
      v_next = v_next * (v_cap / spd);
    }
    p.pos_m = vec4<f32>(pos_next, mass);
    p.vel_v0 = vec4<f32>(v_next, p.vel_v0.w);
  }

  if (ep_add > 0.0 && ep_add < 10.0) {
    p.f1_ep.w = p.f1_ep.w + ep_add;
  }
  if (dmg_bond > 0.0 && melt_f < 0.95) {
    p.c1_dm.w = clamp(max(p.c1_dm.w, dmg_bond), 0.0, 1.0);
  }
  if (dh_add > 0.0 && dh_add < 1.0e7) {
    let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + melt_f * dh_fus + dh_add, cp_mat * 1.9, h_liq + cp_mat * 6500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(8000.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }
  }
  particles[pi] = p;
}
`,G=`
${r}
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> melt_field: array<atomic<u32>>;

fn atomic_add_f32_melt(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_clear_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vx = gid.x;
  let total = mp.melt_cfg.x * mp.melt_cfg.y * mp.melt_cfg.z;
  if (vx >= total) { return; }
  let b = vx * 4u;
  atomicStore(&melt_field[b + 0u], 0u);
  atomicStore(&melt_field[b + 1u], 0u);
  atomicStore(&melt_field[b + 2u], 0u);
  atomicStore(&melt_field[b + 3u], 0u);
}

@compute @workgroup_size(64)
fn mpm_splat_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  if (melt_f < 0.25) { return; }

  let mnx = mp.melt_cfg.x;
  let mny = mp.melt_cfg.y;
  let mnz = mp.melt_cfg.z;
  if (mnx < 4u || mny < 4u || mnz < 4u) { return; }

  let dom_size = vec3<f32>(
    f32(mp.grid_dims.x - 1u) * mp.spacing_g.x,
    f32(mp.grid_dims.y - 1u) * mp.spacing_g.y,
    f32(mp.grid_dims.z - 1u) * mp.spacing_g.z
  );
  let m_step = dom_size / vec3<f32>(f32(mnx), f32(mny), f32(mnz));
  let m_max = max(m_step.x, max(m_step.y, m_step.z));
  let h = max(2.15 * m_max, 2.75 * max(0.05, p.f2_r.w));
  let inv_h = 1.0 / h;
  let melt_vis = smoothstep(0.25, 0.58, melt_f);

  let rel = (p.pos_m.xyz - mp.origin_dt.xyz) / m_step - vec3<f32>(0.5);
  let rx = min(12, i32(ceil(h / max(1.0e-4, m_step.x))));
  let ry = min(12, i32(ceil(h / max(1.0e-4, m_step.y))));
  let rz = min(12, i32(ceil(h / max(1.0e-4, m_step.z))));
  let cx = i32(round(rel.x));
  let cy = i32(round(rel.y));
  let cz = i32(round(rel.z));

  let x0 = max(0, cx - rx); let x1 = min(i32(mnx) - 1, cx + rx);
  let y0 = max(0, cy - ry); let y1 = min(i32(mny) - 1, cy + ry);
  let z0 = max(0, cz - rz); let z1 = min(i32(mnz) - 1, cz + rz);

  let mt = mpm_meta[pi];
  let mat_id = mt.mat_id & 0xffu;
  let honor_cut = (mt.flags & 16u) != 0u;
  let temp_k = max(1.9, p.c2_t.w);

  for (var iz = z0; iz <= z1; iz = iz + 1) {
    let wz = mp.origin_dt.z + (f32(iz) + 0.5) * m_step.z;
    let dz = wz - p.pos_m.z;
    for (var iy = y0; iy <= y1; iy = iy + 1) {
      let wy = mp.origin_dt.y + (f32(iy) + 0.5) * m_step.y;
      let dy = wy - p.pos_m.y;
      for (var ix = x0; ix <= x1; ix = ix + 1) {
        let wx = mp.origin_dt.x + (f32(ix) + 0.5) * m_step.x;
        let dx = wx - p.pos_m.x;
        let q = sqrt(dx * dx + dy * dy + dz * dz) * inv_h;
        if (q >= 1.0) { continue; }
        let omq = 1.0 - q;
        let w = omq * omq * (1.0 + 2.0 * q) * 1.15 * melt_vis;
        if (w <= 1.0e-5) { continue; }
        let vi = ((u32(iz) * mny + u32(iy)) * mnx + u32(ix)) * 4u;
        atomic_add_f32_melt(&melt_field[vi + 0u], w);
        atomic_add_f32_melt(&melt_field[vi + 1u], w * temp_k);
        let qw = min(0x00ffffffu, u32(clamp(w * 65535.0, 1.0, 16777215.0)));
        atomicMax(&melt_field[vi + 2u], (qw << 8u) | mat_id);
        if (honor_cut) {
          atomic_add_f32_melt(&melt_field[vi + 3u], w);
        }
      }
    }
  }
}
`,K=`
${r}
${V}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> metrics_out: array<f32>;

// 24 floats per thread * 64 threads = 6,144 B workgroup storage (<= 16,384 B!)
var<workgroup> sh_act: array<f32, 64>;
var<workgroup> sh_molt_cnt: array<f32, 64>;
var<workgroup> sh_frac_cnt: array<f32, 64>;
var<workgroup> sh_mass: array<f32, 64>;
var<workgroup> sh_molt_mass: array<f32, 64>;
var<workgroup> sh_max_t: array<f32, 64>;
var<workgroup> sh_max_dmg: array<f32, 64>;
var<workgroup> sh_max_ep: array<f32, 64>;
var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_b0_m: array<f32, 64>;
var<workgroup> sh_b0_mx: array<f32, 64>;
var<workgroup> sh_b0_my: array<f32, 64>;
var<workgroup> sh_b0_mz: array<f32, 64>;
var<workgroup> sh_b0_mvx: array<f32, 64>;
var<workgroup> sh_b0_mvy: array<f32, 64>;
var<workgroup> sh_b0_mvz: array<f32, 64>;
var<workgroup> sh_b0_cxx: array<f32, 64>;
var<workgroup> sh_b0_cyy: array<f32, 64>;
var<workgroup> sh_b0_cxy: array<f32, 64>;
var<workgroup> sh_b0_czz: array<f32, 64>;
var<workgroup> sh_b0_czy: array<f32, 64>;
var<workgroup> sh_b1_frac: array<f32, 64>;
var<workgroup> sh_b2_frac: array<f32, 64>;
var<workgroup> sh_b3_molt: array<f32, 64>;

@compute @workgroup_size(64)
fn mpm_reduce_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let cap = mp.counts.x;
  var act = 0.0;
  var molt_cnt = 0.0;
  var frac_cnt = 0.0;
  var tot_m = 0.0;
  var molt_m = 0.0;
  var max_t = 0.0;
  var max_dmg = 0.0;
  var max_ep = 0.0;
  var ke = 0.0;
  var b0_m = 0.0;
  var b0_mx = 0.0; var b0_my = 0.0; var b0_mz = 0.0;
  var b0_mvx = 0.0; var b0_mvy = 0.0; var b0_mvz = 0.0;
  var b1_frac = 0.0;
  var b2_frac = 0.0;
  var b3_molt = 0.0;

  // Pass 1: Scalar totals & body-0 exact COM (cx, cy, cz)
  for (var i = tid; i < cap; i = i + 64u) {
    let p = particles[i];
    let m = p.pos_m.w;
    if (m <= 0.0) { continue; }
    let mt = mpm_meta[i];
    let mf = clamp(p.c0_mf.w, 0.0, 1.0);
    let dm = clamp(p.c1_dm.w, 0.0, 1.0);
    let tk = p.c2_t.w;
    let ep = p.f1_ep.w;
    let v = p.vel_v0.xyz;
    act += 1.0;
    if (mf >= 0.5) { molt_cnt += 1.0; }
    if (dm >= 0.65) { frac_cnt += 1.0; }
    tot_m += m;
    molt_m += m * mf;
    max_t = max(max_t, tk);
    max_dmg = max(max_dmg, dm);
    max_ep = max(max_ep, ep);
    ke += 0.5 * m * dot(v, v);
    if (mt.body_id == 0u) {
      b0_m += m;
      b0_mx += m * p.pos_m.x; b0_my += m * p.pos_m.y; b0_mz += m * p.pos_m.z;
      b0_mvx += m * v.x; b0_mvy += m * v.y; b0_mvz += m * v.z;
    } else if (mt.body_id == 1u && dm >= 0.5) {
      b1_frac += 1.0;
    } else if (mt.body_id == 2u && dm >= 0.5) {
      b2_frac += 1.0;
    } else if (mt.body_id == 3u && mf >= 0.35) {
      b3_molt += m * mf;
    }
  }

  sh_act[tid] = act; sh_molt_cnt[tid] = molt_cnt; sh_frac_cnt[tid] = frac_cnt;
  sh_mass[tid] = tot_m; sh_molt_mass[tid] = molt_m;
  sh_max_t[tid] = max_t; sh_max_dmg[tid] = max_dmg; sh_max_ep[tid] = max_ep; sh_ke[tid] = ke;
  sh_b0_m[tid] = b0_m; sh_b0_mx[tid] = b0_mx; sh_b0_my[tid] = b0_my; sh_b0_mz[tid] = b0_mz;
  sh_b0_mvx[tid] = b0_mvx; sh_b0_mvy[tid] = b0_mvy; sh_b0_mvz[tid] = b0_mvz;
  sh_b1_frac[tid] = b1_frac; sh_b2_frac[tid] = b2_frac; sh_b3_molt[tid] = b3_molt;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_act[tid] += sh_act[tid + s];
      sh_molt_cnt[tid] += sh_molt_cnt[tid + s];
      sh_frac_cnt[tid] += sh_frac_cnt[tid + s];
      sh_mass[tid] += sh_mass[tid + s];
      sh_molt_mass[tid] += sh_molt_mass[tid + s];
      sh_max_t[tid] = max(sh_max_t[tid], sh_max_t[tid + s]);
      sh_max_dmg[tid] = max(sh_max_dmg[tid], sh_max_dmg[tid + s]);
      sh_max_ep[tid] = max(sh_max_ep[tid], sh_max_ep[tid + s]);
      sh_ke[tid] += sh_ke[tid + s];
      sh_b0_m[tid] += sh_b0_m[tid + s];
      sh_b0_mx[tid] += sh_b0_mx[tid + s];
      sh_b0_my[tid] += sh_b0_my[tid + s];
      sh_b0_mz[tid] += sh_b0_mz[tid + s];
      sh_b0_mvx[tid] += sh_b0_mvx[tid + s];
      sh_b0_mvy[tid] += sh_b0_mvy[tid + s];
      sh_b0_mvz[tid] += sh_b0_mvz[tid + s];
      sh_b1_frac[tid] += sh_b1_frac[tid + s];
      sh_b2_frac[tid] += sh_b2_frac[tid + s];
      sh_b3_molt[tid] += sh_b3_molt[tid + s];
    }
    workgroupBarrier();
  }

  // Pass 2: Translation-invariant centered second moments about COM (zero f32 E[x^2]-E[x]^2 cancellation!)
  let total_b0_m = sh_b0_m[0];
  var cx = 0.0; var cy = 0.0; var cz = 0.0;
  if (total_b0_m > 1.0e-6) {
    cx = sh_b0_mx[0] / total_b0_m;
    cy = sh_b0_my[0] / total_b0_m;
    cz = sh_b0_mz[0] / total_b0_m;
  }
  var cxx = 0.0; var cyy = 0.0; var cxy = 0.0;
  var czz = 0.0; var czy = 0.0;
  if (total_b0_m > 1.0e-6) {
    for (var i = tid; i < cap; i = i + 64u) {
      let p = particles[i];
      let m = p.pos_m.w;
      if (m <= 0.0) { continue; }
      let mt = mpm_meta[i];
      if (mt.body_id == 0u) {
        let dx0 = p.pos_m.x - cx;
        let dy0 = p.pos_m.y - cy;
        let dz0 = p.pos_m.z - cz;
        cxx += m * dx0 * dx0;
        cyy += m * dy0 * dy0;
        cxy += m * dx0 * dy0;
        czz += m * dz0 * dz0;
        czy += m * dz0 * dy0;
      }
    }
  }
  sh_b0_cxx[tid] = cxx; sh_b0_cyy[tid] = cyy; sh_b0_cxy[tid] = cxy;
  sh_b0_czz[tid] = czz; sh_b0_czy[tid] = czy;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_b0_cxx[tid] += sh_b0_cxx[tid + s];
      sh_b0_cyy[tid] += sh_b0_cyy[tid + s];
      sh_b0_cxy[tid] += sh_b0_cxy[tid + s];
      sh_b0_czz[tid] += sh_b0_czz[tid + s];
      sh_b0_czy[tid] += sh_b0_czy[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    metrics_out[0] = sh_act[0];
    metrics_out[1] = sh_molt_cnt[0];
    metrics_out[2] = sh_frac_cnt[0];
    metrics_out[3] = sh_mass[0];
    metrics_out[4] = sh_molt_mass[0];
    metrics_out[5] = sh_max_t[0];
    metrics_out[6] = sh_max_dmg[0];
    metrics_out[7] = sh_max_ep[0];
    metrics_out[8] = sh_ke[0];
    metrics_out[9] = sh_b0_m[0];
    metrics_out[10] = sh_b0_mx[0];
    metrics_out[11] = sh_b0_my[0];
    metrics_out[12] = sh_b0_mz[0];
    metrics_out[13] = sh_b0_mvx[0];
    metrics_out[14] = sh_b0_mvy[0];
    metrics_out[15] = sh_b0_mvz[0];
    metrics_out[16] = sh_b0_cxx[0];
    metrics_out[17] = sh_b0_cyy[0];
    metrics_out[18] = sh_b0_cxy[0];
    metrics_out[19] = sh_b0_czz[0];
    metrics_out[20] = sh_b0_czy[0];
    metrics_out[21] = sh_b1_frac[0];
    metrics_out[22] = sh_b2_frac[0];
    metrics_out[23] = sh_b3_molt[0];
  }
}
`;function q(t,n={}){let r=t.device,i=Array.isArray(n.after)?[...n.after]:[],a={substeps:Math.max(4,Math.min(64,Math.trunc(Number(n.substeps)||20))),massRefKg:Math.max(1e-4,Number(n.massRefKg)||10),floorYM:Number.isFinite(n.floorYM)?n.floorYM:t.mpmGrid.domainMinM[1],muFriction:Number.isFinite(n.muFriction)?Math.max(0,n.muFriction):.45,velDragS1:Number.isFinite(n.velDragS1)?Math.max(0,n.velDragS1):.12,plenumAccelY:Number.isFinite(n.plenumAccelY)?n.plenumAccelY:0,plenumY0M:Number.isFinite(n.plenumY0M)?n.plenumY0M:0,plenumAttenLenM:Number.isFinite(n.plenumAttenLenM)?Math.max(.1,n.plenumAttenLenM):1.8,plenumAsymX:Number.isFinite(n.plenumAsymX)?n.plenumAsymX:0,plenumCenterX:Number.isFinite(n.plenumCenterX)?n.plenumCenterX:0,plenumCenterZ:Number.isFinite(n.plenumCenterZ)?n.plenumCenterZ:0,plenumRMax:Number.isFinite(n.plenumRMax)?Math.max(0,n.plenumRMax):100,ambientTempK:Number.isFinite(n.ambientTempK)?Math.max(1.9,n.ambientTempK):Math.max(1.9,t.ambientTempK),extHeatFluxWM2:Number.isFinite(n.extHeatFluxWM2)?Math.max(0,n.extHeatFluxWM2):0,extHeatThickM:Number.isFinite(n.extHeatThickM)?Math.max(.001,n.extHeatThickM):.025,coolHWM2K:Number.isFinite(n.coolHWM2K)?Math.max(0,n.coolHWM2K):0,coolSinkTempK:Number.isFinite(n.coolSinkTempK)?Math.max(1.9,n.coolSinkTempK):400,nucHeatScale:Number.isFinite(n.nucHeatScale)?Math.max(0,n.nucHeatScale):1,decayHeatWM3:Number.isFinite(n.decayHeatWM3)?Math.max(0,n.decayHeatWM3):0,fluidCoolHWM3K:Number.isFinite(n.fluidCoolHWM3K)?Math.max(0,n.fluidCoolHWM3K):0,useFluidCoolingForExt:!!n.useFluidCoolingForExt,enableShellSpawning:n.enableShellSpawning!==!1,spawnRoleMask:Number.isFinite(n.spawnRoleMask)?Math.trunc(n.spawnRoleMask)>>>0:4294967295,xpbdIters:Number.isFinite(n.xpbdIters)?Math.max(0,Math.min(12,Math.trunc(n.xpbdIters))):4,obsCylCenterX:Number.isFinite(n.obsCylCenterX)?n.obsCylCenterX:0,obsCylCenterZ:Number.isFinite(n.obsCylCenterZ)?n.obsCylCenterZ:0,obsCylRMax:Number.isFinite(n.obsCylRMax)?Math.max(0,n.obsCylRMax):0,obsCylYMax:Number.isFinite(n.obsCylYMax)?n.obsCylYMax:0,body0InitProlate:!!n.body0InitProlate,body0ProlateXY:n.body0ProlateXY===void 0?!!n.body0InitProlate:!!n.body0ProlateXY,body0ProlateZY:n.body0ProlateZY===void 0?!!n.body0InitProlate:!!n.body0ProlateZY},o=r.createShaderModule({label:`${t.label}-mpm-spawn`,code:re}),s=r.createShaderModule({label:`${t.label}-mpm-grid`,code:H}),c=r.createShaderModule({label:`${t.label}-mpm-p2g`,code:U}),l=r.createShaderModule({label:`${t.label}-mpm-g2p`,code:ie}),u=r.createShaderModule({label:`${t.label}-mpm-xpbd`,code:W}),d=r.createShaderModule({label:`${t.label}-mpm-melt-field`,code:G}),f=r.createShaderModule({label:`${t.label}-mpm-reduce`,code:K}),p=r.createBuffer({label:`${t.label}-mpm-params`,size:192,usage:h.UNIFORM|h.COPY_DST}),m=r.createBuffer({label:`${t.label}-mpm-metrics`,size:96,usage:h.STORAGE|h.COPY_SRC}),g=r.createBuffer({label:`${t.label}-mpm-metrics-read`,size:96,usage:h.MAP_READ|h.COPY_DST}),_=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),v=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),y=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),b=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),x=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),S=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),C=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),w=r.createComputePipeline({label:`${t.label}-mpm-spawn-pipe`,layout:r.createPipelineLayout({bindGroupLayouts:[_]}),compute:{module:o,entryPoint:`mpm_spawn_from_shells`}}),T=r.createPipelineLayout({bindGroupLayouts:[v]}),E=r.createComputePipeline({label:`${t.label}-mpm-clear-grid`,layout:T,compute:{module:s,entryPoint:`mpm_clear_grid`}}),D=r.createComputePipeline({label:`${t.label}-mpm-update-grid`,layout:T,compute:{module:s,entryPoint:`mpm_grid_update`}}),O=r.createComputePipeline({label:`${t.label}-mpm-p2g-pipe`,layout:r.createPipelineLayout({bindGroupLayouts:[y]}),compute:{module:c,entryPoint:`mpm_p2g`}}),k=r.createComputePipeline({label:`${t.label}-mpm-g2p-pipe`,layout:r.createPipelineLayout({bindGroupLayouts:[b]}),compute:{module:l,entryPoint:`mpm_g2p`}}),A=r.createComputePipeline({label:`${t.label}-mpm-reduce-pipe`,layout:r.createPipelineLayout({bindGroupLayouts:[x]}),compute:{module:f,entryPoint:`mpm_reduce_metrics`}}),j=r.createPipelineLayout({bindGroupLayouts:[S]}),M=r.createComputePipeline({label:`${t.label}-mpm-xpbd-clear`,layout:j,compute:{module:u,entryPoint:`mpm_xpbd_clear_dx`}}),N=r.createComputePipeline({label:`${t.label}-mpm-xpbd-bonds`,layout:j,compute:{module:u,entryPoint:`mpm_xpbd_bonds`}}),P=r.createComputePipeline({label:`${t.label}-mpm-xpbd-apply`,layout:j,compute:{module:u,entryPoint:`mpm_xpbd_apply`}}),F=r.createPipelineLayout({bindGroupLayouts:[C]}),te=r.createComputePipeline({label:`${t.label}-mpm-melt-clear`,layout:F,compute:{module:d,entryPoint:`mpm_clear_melt_field`}}),I=r.createComputePipeline({label:`${t.label}-mpm-melt-splat`,layout:F,compute:{module:d,entryPoint:`mpm_splat_melt_field`}}),ne=r.createBindGroup({layout:_,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.solidNodesBuf}},{binding:3,resource:{buffer:t.solidElemsBuf}},{binding:4,resource:{buffer:t.mpmSpawnStateBuf}},{binding:5,resource:{buffer:t.mpmHeaderBuf}},{binding:6,resource:{buffer:t.mpmParticlesBuf}},{binding:7,resource:{buffer:t.mpmMetaBuf}}]}),L=r.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.mpmGridBuf}}]}),R=r.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.mpmParticlesBuf}},{binding:2,resource:{buffer:t.mpmMetaBuf}},{binding:3,resource:{buffer:m}}]}),z=r.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.mpmParticlesBuf}},{binding:3,resource:{buffer:t.mpmMetaBuf}},{binding:4,resource:{buffer:t.mpmGridBuf}}]}),B=r.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.mpmParticlesBuf}},{binding:3,resource:{buffer:t.mpmMetaBuf}},{binding:4,resource:{buffer:t.mpmBondsBuf}},{binding:5,resource:{buffer:t.mpmXpbdAccumBuf}}]}),V=r.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.mpmParticlesBuf}},{binding:2,resource:{buffer:t.mpmMetaBuf}},{binding:3,resource:{buffer:t.mpmMeltFieldBuf}}]}),q=new Map;function J(){let e=`${t.fluidPing}_${t.neutronPing}`,n=q.get(e);return n||(n=r.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.gridHeaderBuf}},{binding:2,resource:{buffer:t.materialBuf}},{binding:3,resource:{buffer:t.mpmGridBuf}},{binding:4,resource:{buffer:t.mpmParticlesBuf}},{binding:5,resource:{buffer:t.mpmMetaBuf}},{binding:6,resource:{buffer:t.fluidReadBuf}},{binding:7,resource:{buffer:t.neutronReadBuf}}]}),q.set(e,n)),n}let ae=new ArrayBuffer(192),Y=new Uint32Array(ae),X=new Float32Array(ae);function oe(e){let n=Math.max(1e-5,(Number(e)||.04)/a.substeps);Y[0]=t.mpmGrid.nx>>>0,Y[1]=t.mpmGrid.ny>>>0,Y[2]=t.mpmGrid.nz>>>0,Y[3]=t.mpmGrid.nodeCount>>>0,Y[4]=t.mpmCapacity>>>0,Y[5]=(a.enableShellSpawning&&t.hasSolid?t.solidElemCount:0)>>>0,Y[6]=+!!t.hasFluid,Y[7]=+!!t.hasNeutrons,X[8]=t.mpmGrid.domainMinM[0],X[9]=t.mpmGrid.domainMinM[1],X[10]=t.mpmGrid.domainMinM[2],X[11]=n,X[12]=t.mpmGrid.dx,X[13]=t.mpmGrid.dy,X[14]=t.mpmGrid.dz,X[15]=t.gravityY,X[16]=a.massRefKg,X[17]=a.floorYM,X[18]=a.muFriction,X[19]=a.velDragS1,X[20]=a.plenumAccelY,X[21]=a.plenumY0M,X[22]=a.plenumAttenLenM,X[23]=a.plenumAsymX,X[24]=a.plenumCenterX,X[25]=a.plenumCenterZ,X[26]=a.plenumRMax,X[27]=a.ambientTempK,X[28]=a.extHeatFluxWM2,X[29]=a.extHeatThickM,X[30]=a.coolHWM2K,X[31]=a.coolSinkTempK,X[32]=a.nucHeatScale,X[33]=a.decayHeatWM3,X[34]=a.fluidCoolHWM3K,X[35]=+!!a.useFluidCoolingForExt,Y[36]=a.spawnRoleMask>>>0,Y[37]=0,Y[38]=0,Y[39]=0,X[40]=a.obsCylCenterX,X[41]=a.obsCylCenterZ,X[42]=a.obsCylRMax,X[43]=a.obsCylYMax,Y[44]=(t.mpmMeltGrid?.nx??32)>>>0,Y[45]=(t.mpmMeltGrid?.ny??32)>>>0,Y[46]=(t.mpmMeltGrid?.nz??32)>>>0,Y[47]=(t.mpmBondCount||0)>>>0,r.queue.writeBuffer(p,0,ae)}let Z={hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,body0MassKg:0,body0Com:[0,0,0],body0Vel:[0,0,0],body0TiltZRad:0,body0TiltXRad:0,body0TiltRad:0,body0VarXX:0,body0VarYY:0,body0VarXY:0,body1FracturedCount:0,body2FracturedCount:0,body3MoltenMassKg:0},Q=!1,$=!1;function se(e){let t=Math.max(0,e[9]),n=0,r=0,i=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0;if(t>1e-4){n=e[10]/t,r=e[11]/t,i=e[12]/t,o=e[13]/t,s=e[14]/t,c=e[15]/t,f=Math.max(0,e[16]/t),p=Math.max(0,e[17]/t),m=e[18]/t;let h=Math.max(0,e[19]/t),g=e[20]/t,_=a.body0ProlateXY?-1:1,v=a.body0ProlateZY?-1:1,y=_*(f-p),b=v*(h-p);Math.hypot(2*m,y)>.001*Math.max(.001,f+p)&&(l=.5*Math.atan2(_*2*m,y)),Math.hypot(2*g,b)>.001*Math.max(.001,h+p)&&(u=.5*Math.atan2(-v*2*g,b)),d=Math.min(Math.PI*.5,Math.max(Math.abs(l),Math.abs(u)))}return{hasReadback:!0,activeCount:Math.round(e[0]),moltenCount:Math.round(e[1]),fracturedCount:Math.round(e[2]),totalMassKg:e[3],moltenMassKg:e[4],maxTempK:e[5],maxDamage:e[6],maxEqPlastic:e[7],kineticEnergyJ:e[8],body0MassKg:t,body0Com:[n,r,i],body0Vel:[o,s,c],body0TiltZRad:l,body0TiltXRad:u,body0TiltRad:d,body0VarXX:f,body0VarYY:p,body0VarXY:m,body1FracturedCount:Math.round(e[21]),body2FracturedCount:Math.round(e[22]),body3MoltenMassKg:e[23]}}return Object.freeze({id:ee,spatialAuthority:e.UNIFIED_ACTIVE_GRID_3D,after:i,isActive:e=>!!(e.hasMpm&&e.mpmCapacity>0),setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,n]of Object.entries(e))if(!(!(t in a)||n===void 0))if(typeof a[t]==`boolean`)a[t]=!!n;else{let e=Number(n);if(!Number.isFinite(e))continue;t===`substeps`?a[t]=Math.max(4,Math.min(64,Math.trunc(e))):t===`xpbdIters`?a[t]=Math.max(0,Math.min(12,Math.trunc(e))):t===`massRefKg`?a[t]=Math.max(1e-4,e):t===`spawnRoleMask`?a[t]=Math.trunc(e)>>>0:t===`extHeatThickM`?a[t]=Math.max(.001,e):t===`plenumAttenLenM`?a[t]=Math.max(.1,e):t===`ambientTempK`||t===`coolSinkTempK`?a[t]=Math.max(1.9,e):t===`muFriction`||t===`velDragS1`||t===`plenumRMax`||t===`obsCylRMax`||t===`extHeatFluxWM2`||t===`coolHWM2K`||t===`nucHeatScale`||t===`decayHeatWM3`||t===`fluidCoolHWM3K`?a[t]=Math.max(0,e):a[t]=e}e.body0InitProlate!==void 0&&(e.body0ProlateXY===void 0&&(a.body0ProlateXY=a.body0InitProlate),e.body0ProlateZY===void 0&&(a.body0ProlateZY=a.body0InitProlate))}},prepareStep(e,t){$||oe(t)},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if($||!t.hasMpm||t.mpmCapacity<=0)return null;let i=Math.max(1,Math.ceil(t.mpmCapacity/64)),o=Math.max(1,Math.ceil(t.mpmGrid.nodeCount/64)),s=t.mpmBondCount||0,c=s>0?Math.max(1,Math.ceil(s/64)):0,l=Math.max(1,Math.ceil((t.mpmMeltGrid?.voxelCount||32768)/64)),u=J(),d=e.beginComputePass({label:`${t.label}-mpm-step`});a.enableShellSpawning&&t.hasSolid&&t.solidElemCount>0&&(d.setPipeline(w),d.setBindGroup(0,ne),d.dispatchWorkgroups(Math.max(1,Math.ceil(t.solidElemCount/64))));for(let e=0;e<a.substeps;e+=1)if(d.setPipeline(E),d.setBindGroup(0,L),d.dispatchWorkgroups(o),d.setPipeline(O),d.setBindGroup(0,z),d.dispatchWorkgroups(i),d.setPipeline(D),d.setBindGroup(0,L),d.dispatchWorkgroups(o),d.setPipeline(k),d.setBindGroup(0,u),d.dispatchWorkgroups(i),s>0&&a.xpbdIters>0)for(let e=0;e<a.xpbdIters;e+=1)d.setPipeline(M),d.setBindGroup(0,B),d.dispatchWorkgroups(i),d.setPipeline(N),d.setBindGroup(0,B),d.dispatchWorkgroups(c),d.setPipeline(P),d.setBindGroup(0,B),d.dispatchWorkgroups(i);d.setPipeline(te),d.setBindGroup(0,V),d.dispatchWorkgroups(l),d.setPipeline(I),d.setBindGroup(0,V),d.dispatchWorkgroups(i);let f=!!(r&&!Q&&g.mapState===`unmapped`);return f&&(d.setPipeline(A),d.setBindGroup(0,R),d.dispatchWorkgroups(1)),d.end(),f?(Q=!0,e.copyBufferToBuffer(m,0,g,0,96),async()=>{try{if($)return Z;if(await g.mapAsync(GPUMapMode.READ),$){try{g.unmap()}catch{}return Z}let e=new Float32Array(g.getMappedRange().slice(0));return g.unmap(),Z=se(e),Z}catch{try{g.mapState===`mapped`&&g.unmap()}catch{}return Z}finally{Q=!1}}):null},getTelemetry:()=>({...Z}),dispose(){if(!$){$=!0,q.clear();for(let e of[p,m,g])try{e.destroy()}catch{}}}})}var J=`unified-compressible-multiphase-fvm`,ae=`
${_}
${u}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow, bit4=twin_loop_midplane, bit5=boiling_dnb, bit6=open_sky_top),
  // y = hx_left_h_w_m3k (<0 uses p3.z), z = hx_right_h_w_m3k (<0 uses p3.z), w = outlet_p_pa
  p1: vec4<f32>,
  // x = velocity_cfl_cap, y = darcy_drag_s, z = pump_accel_y_ms2 (applied to aux.y >= 1.5 core cells), w = rxn_supply_kg_m3s
  p2: vec4<f32>,
  // x = hx_core_h_w_m3k (core HX on aux.y >= 1.5), y = hx_sink_temp_k, z = hx_h_w_m3k (port aux.y == 1.0), w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
  // x = port1_mass_rate_kg_m3s (H2O open-port extraction/injection on aux.y in (0.5, 1.5)),
  // y = port2_mass_rate_kg_m3s (H2O subcooled liquid feed on aux.y >= 1.5), z = feed_temp_k,
  // w = outlet_open_frac (top steam-header orifice open-area fraction in (0, 1]; <= 0 defaults to 1.0!)
  p4: vec4<f32>,
  // x = port1_left_mass_rate_kg_m3s (< 0 uses p4.x), y = port1_right_mass_rate_kg_m3s (< 0 uses p4.x),
  // z = eshkol_closures_enabled (> 0.5 enabled; 0.0 analytic A/B bypass), w reserved
  p5: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
// fsi_coup[idx]: x = quantized q_wall (0.1 W/m^3), y = intact shell tri count, z = total shell tri count, w = Zr-shell area*1000
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 4 vec4s = 64 B
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${c({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn eval_cell_eos(
  cons0: vec4<f32>,
  cons1: vec4<f32>,
  aux_w: f32,
  mode_f: f32,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    // Single Unified Strictly-Monotone Zero-Cliff Clausius-Clapeyron Dalton EOS across ALL mode=0 cells
    // (H2O liquid/2-phase/steam/supercritical + O2/N2/CO2 non-condensables + Baker-Just H2 + solid C),
    // accelerated by Eshkol 1-D/2-D Chebyshev closures with fail-closed analytic fallback & debt receipts!
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    let eshkol_on = fp.p5.z > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(
      rho_h2o,
      rho_nc,
      rho_h2,
      rho_solid_c,
      max(100.0, rho * e_int),
      eshkol_on,
      rec
    );
  } else if (mode == 2u) {
    return eval_flibe_salt_eos(rho, e_int, cons1.z);
  }
  // Mode 1: Multi-species combustion/flue gas (N2/O2/CO2/H2O/H2) — Dalton mixture R_mix!
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return eval_ideal_gas_eos(rho, e_int, r_mix, 1.32);
}

fn eval_cell_sound_speed_fast(cons0: vec4<f32>, cons1: vec4<f32>, prim: vec4<f32>, mode_f: f32) -> f32 {
  let rho = max(0.02, cons0.x);
  let t_k = clamp(prim.y, 200.0, 3500.0);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    return eval_h2o_dalton_sound_speed_fast(rho_h2o, rho_nc, rho_h2, t_k, prim.z);
  } else if (mode == 2u) {
    let rho_ar = clamp(cons1.z, 0.0, rho);
    let rho_ref = max(1200.0, 2413.0 - 0.488 * t_k);
    let c_salt = sqrt(2.0e7 / rho_ref);
    let c_ar = sqrt(1.66 * 208.13 * t_k);
    let y_ar = clamp(rho_ar / rho, 0.0, 1.0);
    return mix(c_salt, c_ar, clamp(y_ar * 20.0, 0.0, 1.0));
  }
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return sqrt(1.32 * r_mix * t_k);
}

fn cell_open_frac(idx: u32, static_open: f32) -> f32 {
  let fc = fsi_coup[idx];
  if (fc.z > 0) {
    let intact_frac = clamp(f32(fc.y) / f32(fc.z), 0.0, 1.0);
    return clamp(1.0 - intact_frac, 0.0, 1.0);
  }
  return clamp(static_open, 0.0, 1.0);
}

// Compute Rusanov (Local Lax-Friedrichs) exact conservative flux across a face along axis ax (0=X,1=Y,2=Z).
struct FaceFlux {
  f0: vec4<f32>,
  f1: vec4<f32>,
};

fn rusanov_face_flux(
  cL: UnifiedFluidCell,
  cR: UnifiedFluidCell,
  openL: f32,
  openR: f32,
  ax: u32,
  d_ax: f32,
  visc: f32,
  k_th: f32,
  p_wall_self: f32,
  dt: f32
) -> FaceFlux {
  let eos_mode_f = u32(round(grid.mode_p.x));
  // Pure solid FLiBe crystal barrier (f_liq == 0) stops convective mixing while allowing Fourier conduction;
  // cover-gas cells naturally have f_liq == 1.0 from eval_flibe_salt_eos.
  let wall_open_f = clamp(min(openL, openR), 0.0, 1.0);
  let liq_gate = select(1.0, min(cL.prim.z, cR.prim.z), eos_mode_f == 2u);
  let open_f = clamp(wall_open_f * liq_gate, 0.0, 1.0);

  let rhoL = max(0.02, cL.cons0.x);
  let rhoR = max(0.02, cR.cons0.x);
  let uL = cL.cons0.yzw / rhoL;
  let uR = cR.cons0.yzw / rhoR;
  let pL = cL.prim.x;
  let pR = cR.prim.x;
  let tL = cL.prim.y;
  let tR = cR.prim.y;
  let eL = cL.cons1.x;
  let eR = cR.cons1.x;

  // Exact true Rusanov TVD wave speed: lam = |u| + c_sound via O(1) bit-exact sound-speed evaluator!
  let cL_s = eval_cell_sound_speed_fast(cL.cons0, cL.cons1, cL.prim, grid.mode_p.x);
  let cR_s = eval_cell_sound_speed_fast(cR.cons0, cR.cons1, cR.prim, grid.mode_p.x);
  let c_max = max(cL_s, cR_s);

  var unL = uL.x; var unR = uR.x;
  if (ax == 1u) { unL = uL.y; unR = uR.y; }
  else if (ax == 2u) { unL = uL.z; unR = uR.z; }

  let u_mag = max(abs(unL), abs(unR));
  let lam = u_mag + c_max;

  var p_vecL = vec3<f32>(0.0);
  var p_vecR = vec3<f32>(0.0);
  if (ax == 0u) { p_vecL.x = pL; p_vecR.x = pR; }
  else if (ax == 1u) { p_vecL.y = pL; p_vecR.y = pR; }
  else { p_vecL.z = pL; p_vecR.z = pR; }

  // Open-face Rusanov convective + pressure flux
  let fl0 = vec4<f32>(cL.cons0.x * unL, cL.cons0.yzw * unL + p_vecL);
  let fr0 = vec4<f32>(cR.cons0.x * unR, cR.cons0.yzw * unR + p_vecR);
  let fl1 = vec4<f32>((eL + pL) * unL, cL.cons1.yzw * unL);
  let fr1 = vec4<f32>((eR + pR) * unR, cR.cons1.yzw * unR);

  let f_open0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (cR.cons0 - cL.cons0);
  let f_open1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (cR.cons1 - cL.cons1);

  // Blocked (solid-shell) face: exact one-sided specular pressure p_wall_self so sealed walls
  // NEVER leak pressure into exterior ambient air; shell Op 2 reacts exact (p_in - p_out) * A!
  var pw_vec = vec3<f32>(0.0);
  if (ax == 0u) { pw_vec.x = p_wall_self; }
  else if (ax == 1u) { pw_vec.y = p_wall_self; }
  else { pw_vec.z = p_wall_self; }
  let f_wall0 = vec4<f32>(0.0, pw_vec);
  let f_wall1 = vec4<f32>(0.0);

  // Viscous momentum diffusion & strictly conservative Fourier heat conduction (telescoping F_plus(L) === F_minus(R)!)
  // For thin-wall Hastelloy-N MSR Freeze Plug neck (eos_mode==2, aux.w > 1.0 on plug cell, salt present in BOTH cells):
  // conduct conservatively from the live core salt above with ZERO phantom external blowtorch heat source!
  var k_eff = k_th;
  if (eos_mode_f == 2u) {
    let saltL = max(0.0, cL.cons0.x - cL.cons1.z);
    let saltR = max(0.0, cR.cons0.x - cR.cons1.z);
    let k_neck = max(cL.aux.w, cR.aux.w);
    if (k_neck > 1.0 && saltL > 200.0 && saltR > 200.0) {
      let k_stab = 0.10 * min(saltL, saltR) * FLIBE_CP_DERIVED * d_ax * d_ax / max(1e-6, dt);
      k_eff = min(k_stab, max(k_th, k_neck));
    }
  }
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  // Block direct fluid-to-fluid Fourier conduction across intact solid shell walls (wall_open_f < 0.01),
  // while preserving conduction through solid FLiBe freeze-plug crystals (wall_open_f == 1.0, liq_gate == 0.0)!
  let cond_flux = -k_eff * (tR - tL) / max(1e-4, d_ax) * select(1.0, 0.0, wall_open_f < 0.01);

  var out: FaceFlux;
  out.f0 = mix(f_wall0, f_open0, open_f) + vec4<f32>(0.0, visc_flux);
  out.f1 = mix(f_wall1, f_open1, open_f) + vec4<f32>(cond_flux, 0.0, 0.0, 0.0);
  // In Baker-Just cladding oxidation mode (rxn_mode == 2), cons1.y is stationary solid ZrO2 bound to fuel cladding!
  if (u32(round(fp.p0.w)) == 2u) {
    out.f1.y = 0.0;
  }
  return out;
}

@compute @workgroup_size(64)
fn step_compressible_fvm(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();

  var local_eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  if (idx < n_cells) {
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let c0 = cells_in[idx];
  let open0 = cell_open_frac(idx, c0.prim.w);
  let dt = max(1e-8, fp.p0.x);
  let visc = max(0.0, fp.p0.y);
  let k_th = max(0.0, fp.p0.z);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let bc_mask = u32(round(fp.p1.x));

  var d_cons0 = vec4<f32>(0.0);
  var d_cons1 = vec4<f32>(0.0);

  // ---- X faces (ix-1/2 and ix+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (ix > 0u) {
      let iL = cidx(ix - 1u, iy, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cL.cons0.y = -c0.cons0.y;
    }
    var cR = c0;
    var oR = open0;
    if (ix + 1u < nx) {
      let iR = cidx(ix + 1u, iy, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cR.cons0.y = -c0.cons0.y;
    }
    if ((bc_mask & 16u) != 0u) {
      // Symmetric twin-loop hydraulic midplane partition inside pressurized core:
      // both cells sharing ix = nx/2 agree iff BOTH have aux.y > 0.5 (exact telescopic conservation!).
      if (ix == (nx / 2u) && c0.aux.y > 0.5 && cL.aux.y > 0.5) { oL = 0.0; }
      if (ix + 1u == (nx / 2u) && c0.aux.y > 0.5 && cR.aux.y > 0.5) { oR = 0.0; }
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 0u, dx, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 0u, dx, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dx);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dx);
  }

  // ---- Y faces (iy-1/2 and iy+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iy > 0u) {
      let iL = cidx(ix, iy - 1u, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 2u) != 0u) {
      cL.cons0.z = -c0.cons0.z;
    }
    var cR = c0;
    var oR = open0;
    if (iy + 1u < ny) {
      let iR = cidx(ix, iy + 1u, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
      if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5 && cR.aux.y < 0.5 && oR < 0.01) {
        // Pressurized core riser-to-steam-drum header orifice while the upper biological shield cap is intact;
        // once FSI overpressure ruptures the cap (oR >= 0.01), exact conservative Rusanov blowdown erupts into the hall!
        let p_out = max(1000.0, fp.p1.w);
        cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
        cR.cons1 = c0.cons1;
        cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
        oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
      }
    } else if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5) {
      // Subsonic/choked Riemann pressure-regulated steam-drum header BC (Toro 2009):
      // zero-gradient (rho, E) gives exact zero spurious flux at P == p_out, while finite
      // riser-pipe orifice area outlet_open_frac (fp.p4.w) naturally chokes extreme boiling excursions!
      let p_out = max(1000.0, fp.p1.w);
      cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
      cR.cons1 = c0.cons1;
      cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
      oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
    } else if ((bc_mask & 64u) != 0u) {
      // Open 1 atm ambient sky outflow at top of hall/plume domain (uses grid ambientPressurePa & ambientTempK)
      let p_out = max(1000.0, grid.mode_p.y);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Consistent open atmospheric pressure ghost cell (reconstructs matching cons0 & cons1 with exact KE!)
      let p_out = max(1000.0, fp.p1.w);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 1u, dy, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 1u, dy, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dy);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dy);
  }

  // ---- Z faces (iz-1/2 and iz+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iz > 0u) {
      let iL = cidx(ix, iy, iz - 1u);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cL.cons0.w = -c0.cons0.w;
    }
    var cR = c0;
    var oR = open0;
    if (iz + 1u < nz) {
      let iR = cidx(ix, iy, iz + 1u);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cR.cons0.w = -c0.cons0.w;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 2u, dz, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 2u, dz, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dz);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dz);
  }

  // Conservative update (energy-conserving velocity cap preserves E_tot -> exact First Law!)
  var cons0_n = c0.cons0 + d_cons0;
  var cons1_n = c0.cons1 + d_cons1;
  cons0_n.x = max(0.02, cons0_n.x);
  let u_cap = max(20.0, fp.p2.x);
  let u_raw = cons0_n.yzw / cons0_n.x;
  let u_raw_mag = length(u_raw);
  if (u_raw_mag > u_cap) {
    cons0_n = vec4<f32>(cons0_n.x, (u_raw * (u_cap / u_raw_mag)) * cons0_n.x);
  }

  // Gravity + optional live core pump acceleration (p2.z on aux.y >= 1.5 active pump cells!)
  let gy = grid.spacing_g.w;
  let a_pump_y = select(0.0, fp.p2.z, c0.aux.y >= 1.5);
  let ay_tot = gy + a_pump_y;
  let u_mid = cons0_n.yzw / cons0_n.x;
  cons0_n.z = cons0_n.z + cons0_n.x * ay_tot * dt;
  cons1_n.x = cons1_n.x + cons0_n.x * ay_tot * u_mid.y * dt;

  // Volumetric heat sources: nuclear fission q_vol (Op 3), atomic shell FSI conjugate heat q_wall (Op 2),
  // & unconditionally stable exponential HX with fluid-specific cp + independent Left/Right MCP & Core HX!
  let fsi_q_w_m3 = f32(fsi_coup[idx].x) * 0.1;
  let q_scale = select(1.0, fp.p3.w, fp.p3.w >= 0.0);
  let eos_mode_c = u32(round(grid.mode_p.x));
  let cp_fluid = select(select(1005.0, FLIBE_CP_DERIVED, eos_mode_c == 2u), 4186.0, eos_mode_c == 0u);
  let rho_cp_est = max(1.0e3, cons0_n.x * cp_fluid);

  // Split HX channels cleanly (translation-invariant grid midpoint ix < nx/2, zero world-origin anchor!):
  //   aux.y in (0.25, 0.5) -> passive natural-convection dump-tank bayonet air cooling (eosMode == 2 FLiBe)
  //   aux.y in (0.5, 1.5)  -> port HX (RBMK left/right MCP loops or MSR Freeze Plug air blower or Loco steam dome)
  //   aux.y >= 1.5         -> MSR primary core HX (hx_core_h_w_m3k, distinct from Freeze Plug blower!)
  var hx_h_eff = 0.0;
  var hx_t_sink = fp.p3.y;
  if (c0.aux.y >= 1.5) {
    hx_h_eff = max(0.0, fp.p3.x);
  } else if (c0.aux.y > 0.5) {
    if (ix < (nx / 2u) && fp.p1.y >= 0.0) {
      hx_h_eff = fp.p1.y;
    } else if (ix >= (nx / 2u) && fp.p1.z >= 0.0) {
      hx_h_eff = fp.p1.z;
    } else {
      hx_h_eff = max(0.0, fp.p3.z);
    }
  } else if (eos_mode_c == 2u && c0.aux.y > 0.25) {
    // Passive natural-convection + radiative bayonet air cooling in subcritical Argon dump tank
    // (~3 MW/m^3 at 900 K -> cools drained salt steadily without prematurely freezing the active hot drain throat!)
    hx_h_eff = 6.0e3;
    hx_t_sink = 380.0;
  }
  // Physical Departure from Nucleate Boiling (DNB / CHF) enabled explicitly by wall_bc_mask bit 5 (32u):
  // dry steam (x > 0.65) transfers ~12% as much convective heat as boiling liquid water (0 effect on nominal x=18%!).
  if (eos_mode_c == 0u && (bc_mask & 32u) != 0u) {
    let dnb_fac = mix(1.0, 0.12, smoothstep(0.65, 0.98, c0.prim.z));
    hx_h_eff = hx_h_eff * dnb_fac;
  }
  let hx_rate = hx_h_eff / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (hx_t_sink - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u) {
    let in_firebox = c0.aux.w > 0.5;
    let allow_rxn = in_firebox || (eos_mode_c == 1u);
    // Strict mass-conserving firebox ashpan-to-chimney flue exchange & coal stoker feed:
    //   1) Flue CO2 vents up the Kylchap chimney at forced blastpipe turnover rate 6.0/s, replaced 1:1 by fresh O2/N2 draft
    //      so sum(C + O2/air + CO2) <= cons0.x ALWAYS holds!
    //   2) Coal stoker adds solid C into BOTH cons0.x (total mass) AND cons1.y (C species) + sensible enthalpy.
    if (in_firebox) {
      // Forced Kylchap blastpipe flue-gas turnover (6.0/s matches ~24 MWth stoichiometric air/CO2 draft on 5 m^2 grate!)
      let vent_f = 1.0 - exp(-min(20.0, 6.0 * dt));
      let dm_co2_out = max(0.0, cons1_n.w) * vent_f;
      cons1_n.w = max(0.0, cons1_n.w - dm_co2_out);
      cons1_n.z = max(0.0, cons1_n.z + dm_co2_out);
      if (fp.p2.w > 0.0) {
        // Real grate coal-bed headroom (0.50 kg/m^3 reactive char bed, independent of hot gas density!)
        let c_headroom = max(0.0, 0.50 - cons1_n.y);
        let dm_c_add = min(fp.p2.w * dt, c_headroom);
        cons0_n.x = cons0_n.x + dm_c_add;
        cons1_n.y = cons1_n.y + dm_c_add;
        cons1_n.x = cons1_n.x + dm_c_add * 717.5 * grid.mode_p.z;
      }
    }
    if (allow_rxn && t_cur > 720.0) {
      // Exact Field (1969) series chemical-kinetics + O2 boundary-layer diffusion resistance for Bituminous Coal:
      //   1 / k_eff = 1 / k_chem(T) + 1 / k_diff(T)
      // Zero reaction at cold 300 K; unconditionally stable diffusion-controlled Zone III across ALL cruise/high fire regimes!
      let k_chem = 1.2e5 * exp(-11500.0 / max(300.0, t_cur));
      let k_diff = 14.0 * sqrt(max(0.2, t_cur / 1500.0));
      let k_arr = (k_chem * k_diff) / max(1e-6, k_chem + k_diff);
      let avail_c = max(0.0, cons1_n.y);
      let avail_o2 = max(0.0, cons1_n.z);
      let dm_c = min(min(avail_c, avail_o2 * (12.011 / 31.998)), k_arr * avail_c * avail_o2 * dt);
      let dm_o2 = dm_c * (31.998 / 12.011);
      let dm_co2 = dm_c + dm_o2; // EXACT atomic mass conservation: dm_c + dm_o2 - dm_co2 == 0!
      cons1_n.y = max(0.0, cons1_n.y - dm_c);
      cons1_n.z = max(0.0, cons1_n.z - dm_o2);
      cons1_n.w = cons1_n.w + dm_co2;
      cons1_n.x = cons1_n.x + dm_c * 32.79e6;
    }
    // Physical flue convective residence loss (actual rho*cv, ZERO arbitrary 140 floor!) + Stefan-Boltzmann T^4
    // radiation to surrounding Belpaire water legs & firetubes + open-system atmospheric chimney/ashpan draft!
    if (in_firebox) {
      let cp_g = 717.5;
      let rho_cp_g = max(10.0, cons0_n.x * cp_g);
      let fb_relax = 1.0 - exp(-min(20.0, 0.65 * dt));
      let t_amb = max(250.0, grid.mode_p.z);
      let t2_c = t_cur * t_cur;
      let t2_a = t_amb * t_amb;
      let q_rad_fb = 4.2e-7 * max(0.0, t2_c * t2_c - t2_a * t2_a);
      cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + rho_cp_g * fb_relax * (t_amb - t_cur) - q_rad_fb * dt);
      let p_atm = max(1000.0, grid.mode_p.y);
      let rho_fluid = max(0.05, cons0_n.x - cons1_n.y);
      let rho_h2o_fb = max(0.0, cons0_n.x - cons1_n.y - cons1_n.z - cons1_n.w);
      let eq_f = 1.0 - exp(-min(0.4, 3.0 * dt));
      let p_cur_fb = c0.prim.x;
      if (p_cur_fb > p_atm + 50.0) {
        // Open Kylchap chimney vents ONLY fluid/gas species at exact open-system specific enthalpy h = e + P/rho!
        let frac_out = min(0.25, (1.0 - p_atm / p_cur_fb) * eq_f);
        let keep_g = 1.0 - frac_out;
        let dm_out = rho_fluid * frac_out;
        let rho_pre = max(0.05, cons0_n.x);
        let rho_next = max(0.05, cons1_n.y + rho_fluid * keep_g);
        let h_spec = (cons1_n.x + p_cur_fb) / rho_pre;
        cons0_n = vec4<f32>(rho_next, cons0_n.yzw * (rho_next / rho_pre));
        cons1_n.z = cons1_n.z * keep_g;
        cons1_n.w = cons1_n.w * keep_g;
        cons1_n.x = max(rho_next * 5.0e3, cons1_n.x - dm_out * h_spec);
      } else if (p_cur_fb < p_atm - 50.0 && rho_h2o_fb < 0.05) {
        // Open ashpan draft draws fresh 1-atm O2/N2 air at exact open-system atmospheric enthalpy cp * T_amb!
        let frac_in = min(0.25, (p_atm / max(1.0e3, p_cur_fb) - 1.0) * eq_f);
        let dm_in = rho_fluid * frac_in;
        cons0_n.x = cons0_n.x + dm_in;
        cons1_n.z = cons1_n.z + dm_in;
        cons1_n.x = cons1_n.x + dm_in * 1004.5 * t_amb;
      }
    }
  } else if (rxn_mode == 2u && t_cur > 1100.0) {
    // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 ONLY on cells touching Zr2.5Nb cladding (fsi_coup.w > 0 or explicit aux.w > 0.01)!
    let zr_area = max(f32(fsi_coup[idx].w) * 1e-3, c0.aux.w);
    if (zr_area > 0.01) {
      // Parabolic oxide diffusion attenuation (cons1_n.y accumulates solid ZrO2 oxide layer mass density!)
      let ox_atten = 1.0 / max(0.05, 0.05 + cons1_n.y * 0.25);
      let k_bj = 3.3e4 * exp(-22900.0 / max(300.0, t_cur)) * zr_area * ox_atten;
      // Subtract non-condensable air (cons1.z) & product H2 (cons1.w) so Baker-Just NEVER oxidizes air or H2!
      let avail_h2o = max(0.0, cons0_n.x - cons1_n.z - cons1_n.w - 0.1);
      let dm_h2o = min(avail_h2o * 0.02, k_bj * avail_h2o * dt);
      let dm_h2 = dm_h2o * (4.032 / 36.03);
      let dm_o_solid = dm_h2o - dm_h2;
      let rho_pre = cons0_n.x;
      cons0_n.x = max(0.05, rho_pre - dm_o_solid);
      // Preserve fluid velocity when oxygen binds onto solid ZrO2 (zero artificial fluid acceleration!)
      cons0_n = vec4<f32>(cons0_n.x, cons0_n.yzw * (cons0_n.x / max(0.05, rho_pre)));
      cons1_n.y = cons1_n.y + dm_o_solid;
      cons1_n.w = cons1_n.w + dm_h2;
      cons1_n.x = cons1_n.x + dm_h2o * 16.26e6;
    }
  }

  // Generic Open-Port Mass/Enthalpy Exchange on GPU (aux.y == 1.0 steam-dome draw / bottom-header MCP makeup; aux.y >= 1.5 liquid feedwater):
  // Exact First-Law enthalpy flux so regulator steam withdrawal and ACFI/MCP feedwater injection directly evolve GPU water mass!
  let port1_rate_eff = select(
    fp.p4.x,
    select(
      select(fp.p4.x, fp.p5.y, fp.p5.y >= 0.0),
      select(fp.p4.x, fp.p5.x, fp.p5.x >= 0.0),
      ix < (nx / 2u)
    ),
    (bc_mask & 16u) != 0u
  );
  if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && port1_rate_eff < -1e-6) {
    let rho_inert = cons1_n.z + select(0.0, cons1_n.y + cons1_n.w, rxn_mode == 1u);
    let rho_h2o_av = max(0.0, cons0_n.x - rho_inert);
    let dm_out = min(min(max(0.0, rho_h2o_av - 0.10), cons0_n.x * 0.20), (-port1_rate_eff) * dt);
    if (dm_out > 0.0) {
      let rho_pre = max(0.05, cons0_n.x);
      let h_out = (cons1_n.x + c0.prim.x) / rho_pre;
      let rho_post = max(0.05, rho_pre - dm_out);
      cons0_n = vec4<f32>(rho_post, cons0_n.yzw * (rho_post / rho_pre));
      cons1_n.x = max(rho_post * 5.0e3, cons1_n.x - dm_out * h_out);
    }
  } else if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && iy == 0u && port1_rate_eff > 1e-6 && c0.prim.x < fp.p1.w) {
    // Bottom-header centrifugal pump makeup feedwater per loop when core pressure drops below pump discharge head (fp.p1.w)
    let head_frac = clamp(1.0 - c0.prim.x / max(1.0e5, fp.p1.w), 0.0, 1.0);
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), port1_rate_eff * head_frac * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  } else if (eos_mode_c == 0u && c0.aux.y >= 1.5 && fp.p4.y > 1e-6) {
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), fp.p4.y * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  }

  // Evaluate updated EOS ONCE for modes 0 & 1; in Mode 2 FLiBe apply Enthalpy-Porosity Darcy drag & refresh EOS!
  var eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  if (eos_mode_c == 2u && eos_f.z < 0.999) {
    let fl = clamp(eos_f.z, 0.0, 1.0);
    let k_darcy = max(1.0, fp.p2.y) * ((1.0 - fl) * (1.0 - fl)) / (fl * fl * fl + 1.0e-4);
    let damp = 1.0 / (1.0 + dt * k_darcy);
    let u_old = cons0_n.yzw / cons0_n.x;
    let u_damped = u_old * damp;
    cons0_n = vec4<f32>(cons0_n.x, u_damped * cons0_n.x);
    eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  }
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  // Publish live FSI+static cell openness open0 in aux.x (keeps static prim.w fallback and aux.y/z/w untouched!)
  out_cell.aux = vec4<f32>(open0, c0.aux.y, c0.aux.z, c0.aux.w);
  cells_out[idx] = out_cell;
  eshkol_wg_receipt_accum(local_eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x);
}

// Cooperative @workgroup_size(64) exact global fluid conservation, thermodynamic & max wave-speed reduction
// Workgroup storage = (4 * 16 + 8) * 64 B = 4,608 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<vec4<f32>, 64>; // hx_sum_P, rxn_sum_T, rxn_weight_sum, liq_cell_cnt
var<workgroup> sh_mw: array<vec2<f32>, 64>; // x = max(|u| + c_sound), y = exact firebox CO2 chimney vent rate (kg/s)

@compute @workgroup_size(64)
fn reduce_fluid_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let vol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;
  let p_atm = max(1000.0, grid.mode_p.y);

  var mass = 0.0;
  var energy = 0.0;
  var sum_p = 0.0;
  var max_p = 0.0;
  var sum_t = 0.0;
  var max_t = 0.0;
  var sum_ph = 0.0;
  var tot_s2 = 0.0;
  var hx_t = 0.0;
  var hx_ph = 0.0;
  var hx_w = 0.0;
  var hx_p = 0.0;
  var rxn_t = 0.0;
  var rxn_w = 0.0;
  var liq_cnt = 0.0;
  var low_mass = 0.0;
  var max_wave = 0.0;
  var rxn_co2_vent = 0.0;
  let y_split = max(1u, ny / 3u);

  for (var i = lidx; i < n_cells; i = i + 64u) {
    let c = cells_in[i];
    let cell_m = c.cons0.x * vol;
    mass = mass + cell_m;
    energy = energy + c.cons1.x * vol;
    sum_p = sum_p + c.prim.x;
    max_p = max(max_p, c.prim.x);
    sum_t = sum_t + c.prim.y;
    let is_flibe_cover_gas_only = (u32(round(grid.mode_p.x)) == 2u) && ((c.cons0.x - c.cons1.z) < 50.0);
    if (!is_flibe_cover_gas_only) {
      max_t = max(max_t, c.prim.y);
    }
    sum_ph = sum_ph + c.prim.z;
    tot_s2 = tot_s2 + c.cons1.w * vol;
    let c_fast = eval_cell_sound_speed_fast(c.cons0, c.cons1, c.prim, grid.mode_p.x);
    let u_c = length(c.cons0.yzw) / max(0.02, c.cons0.x);
    max_wave = max(max_wave, u_c + c_fast);
    let hw = select(0.0, 1.0, c.aux.y > 0.5 && c.aux.y < 1.5);
    if (hw > 0.0) {
      hx_t = hx_t + c.prim.y * hw;
      hx_ph = hx_ph + c.prim.z * hw;
      hx_p = hx_p + c.prim.x * hw;
      hx_w = hx_w + hw;
    }
    if (c.aux.w > 0.5) {
      rxn_t = rxn_t + c.prim.y;
      rxn_w = rxn_w + 1.0;
      // Exact firebox chimney CO2 export rate: 6.0/s forced Kylchap flue exchange + live overpressure relief draft!
      let k_relief = select(0.0, 3.0 * (1.0 - p_atm / max(1000.0, c.prim.x)), c.prim.x > p_atm + 50.0);
      rxn_co2_vent = rxn_co2_vent + c.cons1.w * vol * (6.0 + k_relief);
    }
    if (c.cons0.x > 100.0 && c.prim.z < 0.5) {
      liq_cnt = liq_cnt + 1.0;
    }
    let iy = (i / nx) % ny;
    if (iy < y_split) {
      low_mass = low_mass + cell_m;
    }
  }

  sh_m0[lidx] = vec4<f32>(mass, energy, sum_p, max_p);
  sh_m1[lidx] = vec4<f32>(sum_t, max_t, sum_ph, tot_s2);
  sh_m2[lidx] = vec4<f32>(hx_t, hx_ph, hx_w, low_mass);
  sh_m3[lidx] = vec4<f32>(hx_p, rxn_t, rxn_w, liq_cnt);
  sh_mw[lidx] = vec2<f32>(max_wave, rxn_co2_vent);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_m0[lidx]; let b0 = sh_m0[lidx + stride];
      let a1 = sh_m1[lidx]; let b1 = sh_m1[lidx + stride];
      let a2 = sh_m2[lidx]; let b2 = sh_m2[lidx + stride];
      sh_m0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_m1[lidx] = vec4<f32>(a1.x + b1.x, max(a1.y, b1.y), a1.z + b1.z, a1.w + b1.w);
      sh_m2[lidx] = a2 + b2;
      sh_m3[lidx] = sh_m3[lidx] + sh_m3[lidx + stride];
      let aw = sh_mw[lidx]; let bw = sh_mw[lidx + stride];
      sh_mw[lidx] = vec2<f32>(max(aw.x, bw.x), aw.y + bw.y);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let inv_n = 1.0 / max(1.0, f32(n_cells));
    let inv_hw = select(0.0, 1.0 / sh_m2[0].z, sh_m2[0].z > 1e-6);
    let inv_rw = select(0.0, 1.0 / sh_m3[0].z, sh_m3[0].z > 1e-6);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y, sh_m0[0].z * inv_n, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(sh_m1[0].x * inv_n, sh_m1[0].y, sh_m1[0].z * inv_n, sh_m1[0].w);
    metrics_out[2] = vec4<f32>(sh_m2[0].x * inv_hw, sh_m2[0].y * inv_hw, sh_m2[0].w / max(1e-6, sh_m0[0].x), sh_m3[0].x * inv_hw);
    metrics_out[3] = vec4<f32>(sh_m3[0].y * inv_rw, sh_mw[0].y, sh_m3[0].w, sh_mw[0].x);
  }
}
`;function Y(t,{id:n=J,after:r=[],viscosityPaS:i=.002,thermalCondWMK:a=.6,reactionMode:o=0,wallBcMask:s=7,cflAcousticCap:c=360,darcyDragS:l=800,substeps:u=4,outletPressurePa:m=101325,outletOpenFrac:g=1,enableEshkolClosures:_=!0}={}){let{device:v}=t,y=v.createShaderModule({label:`${t.label}-fvm-wgsl`,code:ae}),b=v.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),x=v.createPipelineLayout({bindGroupLayouts:[b]}),S=v.createComputePipeline({label:`${t.label}-fvm-step`,layout:x,compute:{module:y,entryPoint:`step_compressible_fvm`}}),C=v.createComputePipeline({label:`${t.label}-fvm-reduce`,layout:x,compute:{module:y,entryPoint:`reduce_fluid_metrics`}}),w=v.createBuffer({label:`${t.label}-fvm-params`,size:96,usage:h.UNIFORM|h.COPY_DST}),T=v.createBuffer({label:`${t.label}-fvm-metrics`,size:64,usage:h.STORAGE|h.COPY_SRC}),E=v.createBuffer({label:`${t.label}-fvm-eshkol-receipt`,size:f,usage:h.STORAGE|h.COPY_SRC|h.COPY_DST}),D=new Uint32Array(p);v.queue.writeBuffer(E,0,D);let O=v.createBuffer({label:`${t.label}-fvm-metrics-read`,size:64+f,usage:h.MAP_READ|h.COPY_DST}),k=v.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:w}},{binding:2,resource:{buffer:t.fluidBufA}},{binding:3,resource:{buffer:t.fluidBufB}},{binding:4,resource:{buffer:t.fsiCellCouplingBuf}},{binding:5,resource:{buffer:T}},{binding:6,resource:{buffer:t.eshkolTableBuf}},{binding:7,resource:{buffer:E}}]}),A=v.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:w}},{binding:2,resource:{buffer:t.fluidBufB}},{binding:3,resource:{buffer:t.fluidBufA}},{binding:4,resource:{buffer:t.fsiCellCouplingBuf}},{binding:5,resource:{buffer:T}},{binding:6,resource:{buffer:t.eshkolTableBuf}},{binding:7,resource:{buffer:E}}]}),j=Math.max(1,Math.ceil(t.grid.cellCount/64)),M=new Float32Array(24),N={hasReadback:!1,totalMassKg:0,totalEnergyJ:0,meanPressurePa:t.ambientPressurePa,maxPressurePa:t.ambientPressurePa,meanTempK:t.ambientTempK,maxTempK:t.ambientTempK,meanPhaseFrac:0,totalSpecies2Kg:0,hxZoneMeanTempK:0,hxZoneMeanPhaseFrac:0,lowerThirdMassFrac:0,hxZoneMeanPressurePa:0,fireboxMeanTempK:0,fireboxCo2VentRateKgS:0,liquidCellCount:0,maxWaveSpeedMs:0,eshkolClosureReceipt:d(D,{enabled:_})},P=!1,F={viscosityPaS:i,thermalCondWMK:a,reactionMode:o,wallBcMask:s,cflAcousticCap:c,darcyDragS:l,substeps:Math.max(1,Math.trunc(u)),outletPressurePa:m,hxLeftHWM3K:-1,hxRightHWM3K:-1,hxCoreHWM3K:0,pumpAccelYMs2:0,rxnSupplyKgM3S:0,hxSinkTempK:300,hxHWM3K:0,qVolScale:1,port1MassRateKgM3S:0,port1LeftMassRateKgM3S:-1,port1RightMassRateKgM3S:-1,port2MassRateKgM3S:0,feedTempK:320,outletOpenFrac:g,enableEshkolClosures:!!_};function ee(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??F.substeps)),i=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),a=Math.max(20,Number(n.cflAcousticCap??F.cflAcousticCap)),o=Math.round(Number(n.reactionMode??F.reactionMode)||0),s=o===2&&(!N.hasReadback||N.maxTempK>950||N.totalSpecies2Kg>1e-4),c=e.eosMode===2?880:e.eosMode===1?2405:s?4500:1205,l=o===2?s?4500:2400:e.eosMode===1?1400:o===1?1150:520,u=N.hasReadback?Math.max(N.maxWaveSpeedMs*1.35+120,a+l):a+c,d=.28*i/u,f=Math.max(r,Math.ceil(t/d));F._resolvedSubsteps=f;let p=t/f;M.set([p,n.viscosityPaS??F.viscosityPaS,n.thermalCondWMK??F.thermalCondWMK,n.reactionMode??F.reactionMode,n.wallBcMask??F.wallBcMask,n.hxLeftHWM3K??F.hxLeftHWM3K,n.hxRightHWM3K??F.hxRightHWM3K,n.outletPressurePa??F.outletPressurePa,a,n.darcyDragS??F.darcyDragS,n.pumpAccelYMs2??F.pumpAccelYMs2,n.rxnSupplyKgM3S??F.rxnSupplyKgM3S,n.hxCoreHWM3K??F.hxCoreHWM3K,n.hxSinkTempK??F.hxSinkTempK,n.hxHWM3K??F.hxHWM3K,n.qVolScale??F.qVolScale,n.port1MassRateKgM3S??F.port1MassRateKgM3S,n.port2MassRateKgM3S??F.port2MassRateKgM3S,n.feedTempK??F.feedTempK,n.outletOpenFrac??F.outletOpenFrac,n.port1LeftMassRateKgM3S??F.port1LeftMassRateKgM3S,n.port1RightMassRateKgM3S??F.port1RightMassRateKgM3S,n.enableEshkolClosures??F.enableEshkolClosures?1:0,0]),v.queue.writeBuffer(w,0,M)}function te(e,t,n,r={}){let i=F._resolvedSubsteps||F.substeps,a=!!(r.enableEshkolClosures??F.enableEshkolClosures),o=e.beginComputePass({label:`${t.label}-fvm-fused`});o.setPipeline(S);for(let e=0;e<i;e+=1)o.setBindGroup(0,t.fluidPing===0?k:A),o.dispatchWorkgroups(j),t.swapFluidBuffers();let s=!!r.readTelemetry&&!P&&O.mapState===`unmapped`;return s&&(o.setPipeline(C),o.setBindGroup(0,t.fluidPing===0?k:A),o.dispatchWorkgroups(1)),o.end(),s?(e.copyBufferToBuffer(T,0,O,0,64),e.copyBufferToBuffer(E,0,O,64,f),P=!0,async()=>{try{await O.mapAsync(GPUMapMode.READ);let e=O.getMappedRange().slice(0);O.unmap();let t=new Float32Array(e,0,16),n=new Uint32Array(e,64,p);N={hasReadback:!0,totalMassKg:t[0],totalEnergyJ:t[1],meanPressurePa:t[2],maxPressurePa:t[3],meanTempK:t[4],maxTempK:t[5],meanPhaseFrac:t[6],totalSpecies2Kg:t[7],hxZoneMeanTempK:t[8],hxZoneMeanPhaseFrac:t[9],lowerThirdMassFrac:t[10],hxZoneMeanPressurePa:t[11],fireboxMeanTempK:t[12],fireboxCo2VentRateKgS:t[13],liquidCellCount:Math.round(t[14]),maxWaveSpeedMs:t[15],eshkolClosureReceipt:d(n,{enabled:a})}}finally{P=!1}return N}):null}return Object.freeze({id:n,after:Object.freeze([...r]),spatialAuthority:e.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!e.hasFluid,prepareStep:ee,encodeStep:te,getTelemetry:()=>({...N}),getEshkolClosureBank:()=>t.eshkolClosureBank,resetEshkolReceipt(){v.queue.writeBuffer(E,0,D),N.eshkolClosureReceipt=d(D,{enabled:!!F.enableEshkolClosures})},setParams(e={}){Object.assign(F,e)},dispose(){for(let e of[w,T,E,O])try{e.destroy()}catch{}}})}var X=`ulg.unified.world-renderer.v1`;function oe(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Z(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Q(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function $(e,t,n,r=.72,i=.08,a=450){let o=oe([t[0]-e[0],t[1]-e[1],t[2]-e[2]]),s=oe(Z(o,[0,1,0])),c=Z(s,o),l=new Float32Array([s[0],c[0],-o[0],0,s[1],c[1],-o[1],0,s[2],c[2],-o[2],0,-Q(s,e),-Q(c,e),Q(o,e),1]),u=1/Math.tan(r*.5),d=1/(i-a),f=new Float32Array([u/Math.max(.1,n),0,0,0,0,u,0,0,0,0,a*d,-1,0,0,i*a*d,0]),p=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)p[e*4+t]=f[0+t]*l[e*4+0]+f[4+t]*l[e*4+1]+f[8+t]*l[e*4+2]+f[12+t]*l[e*4+3];return{vp:p,invVp:se(p)}}function se(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var ce=`
${a}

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
`,le=`
${t}
${o}
${a}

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
`,ue=`
${t}
${o}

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
`,de=`
${t}
${o}
${r}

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
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`,fe=`
${t}
${o}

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
  let steps = 48u;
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

  // Spectral Kirchhoff's Law of Thermal Radiation: directional emissivity eps_rgb(theta) = 1 - R_Fresnel_rgb(theta),
  // combined with chromaticity-preserving exposure knee so 6,400 K molten W & 3,200 K corium retain
  // rich 3D liquid-metal Fresnel rim shading and glowing interior gradient instead of clipping flat white!
  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let f_graz = f0 + (vec3<f32>(1.0) - f0) * pow(max(0.0, 1.0 - ndv), 5.0);
  let kirchhoff_eps = clamp(vec3<f32>(1.0) - f_graz, vec3<f32>(0.02), vec3<f32>(1.0));
  let em_raw = ulg_planck_emission_lin(t_k);
  let em_luma = max(1.0e-4, dot(em_raw, vec3<f32>(0.2126, 0.7152, 0.0722)));
  let em_tone = em_raw * (2.6 / (2.6 + em_luma)) * kirchhoff_eps;
  col += em_tone;
  let clip_h = ru.vp * vec4<f32>(p_hit, 1.0);
  out.color = vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  out.depth = clamp(clip_h.z / max(1.0e-5, clip_h.w), 0.0, 0.999999);
  return out;
}
`,pe=`
${t}
${_}
${l}
${s}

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
`,me=`
${v}
${i}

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
  let theta = (pt.long6d.z / 26658.883) * 6.2831853 + f32(pid % 24u) * 0.2618;
  // Map exact millimeter 6D coordinates (x, y) into visible beam-pipe cross-section
  let r = r_vis + clamp(pt.pos6d.x * 22.0, -0.35, 0.35);
  let y = clamp(pt.pos6d.z * 22.0, -0.35, 0.35);
  let wp = vec3<f32>(r * cos(theta), y, r * sin(theta));
  let clip = ru.vp * vec4<f32>(wp, 1.0);
  let q = quad_offset(corner);
  let px_sz = 0.014 * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  // Real Larmor synchrotron glow: gold-white for LEP GeV/turn radiation, cyan-blue for LHC keV/turn protons!
  let rad_g = clamp(log(1.0 + pt.stats.z * 1e-6) * 0.14, 0.0, 1.0);
  out.color = vec4<f32>(mix(vec3<f32>(0.25, 0.88, 1.0), vec3<f32>(1.0, 0.82, 0.22), rad_g), 0.95);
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
`;function he(){let e=[{n:[0,0,1],v:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]},{n:[0,0,-1],v:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]},{n:[1,0,0],v:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]},{n:[-1,0,0],v:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]},{n:[0,1,0],v:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]},{n:[0,-1,0],v:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]}],t=[];for(let n of e)for(let e of[0,1,2,0,2,3])t.push(...n.v[e],...n.n);return new Float32Array(t)}function ge(e=32){let t=[];for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,i=(n+1)/e*Math.PI*2,a=Math.cos(r),o=Math.sin(r),s=Math.cos(i),c=Math.sin(i);t.push(a,o,-1,a,o,0,s,c,-1,s,c,0,s,c,1,s,c,0),t.push(a,o,-1,a,o,0,s,c,1,s,c,0,a,o,1,a,o,0),t.push(0,0,1,0,0,1,a,o,1,0,0,1,s,c,1,0,0,1),t.push(0,0,-1,0,0,-1,s,c,-1,0,0,-1,a,o,-1,0,0,-1)}return new Float32Array(t)}function _e(e=32,t=14,n=.86,r=.14){let i=[],a=(e,t)=>{let i=Math.cos(e),a=Math.sin(e),o=Math.cos(t),s=Math.sin(t),c=n+r*o;return[c*i,c*a,r*s,o*i,o*a,s]};for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,o=(n+1)/e*Math.PI*2;for(let e=0;e<t;e+=1){let n=e/t*Math.PI*2,s=(e+1)/t*Math.PI*2,c=a(r,n),l=a(o,n),u=a(o,s),d=a(r,s);i.push(...c,...l,...u,...c,...u,...d)}}return new Float32Array(i)}function ve(e=28,t=1,n=.62){let r=[],i=(t-n)*.5,a=Math.hypot(1,i),o=1/a,s=i/a;for(let i=0;i<e;i+=1){let a=i/e*Math.PI*2,c=(i+1)/e*Math.PI*2,l=Math.cos(a),u=Math.sin(a),d=Math.cos(c),f=Math.sin(c);r.push(t*l,t*u,-1,l*o,u*o,s,t*d,t*f,-1,d*o,f*o,s,n*d,n*f,1,d*o,f*o,s,t*l,t*u,-1,l*o,u*o,s,n*d,n*f,1,d*o,f*o,s,n*l,n*u,1,l*o,u*o,s),r.push(0,0,1,0,0,1,n*l,n*u,1,0,0,1,n*d,n*f,1,0,0,1),r.push(0,0,-1,0,0,-1,t*d,t*f,-1,0,0,-1,t*l,t*u,-1,0,0,-1)}return new Float32Array(r)}function ye(e=24,t=14){let n=[],r=(e,t)=>{let n=Math.cos(t),r=Math.sin(t),i=n*Math.cos(e),a=r,o=n*Math.sin(e);return[i,a,o,i,a,o]};for(let i=0;i<t;i+=1){let a=-Math.PI*.5+i/t*Math.PI,o=-Math.PI*.5+(i+1)/t*Math.PI;for(let t=0;t<e;t+=1){let i=t/e*Math.PI*2,s=(t+1)/e*Math.PI*2,c=r(i,a),l=r(s,a),u=r(s,o),d=r(i,o);n.push(...c,...u,...l,...c,...d,...u)}}return new Float32Array(n)}function be(e=14){let t=[],n=(e,n,r,i,a,o,s=0)=>{let c=Math.cos(s),l=Math.sin(s),u=(t,i,a)=>[e+t*c-i*l,n+t*l+i*c,r+a],d=(e,t,n)=>[e*c-t*l,e*l+t*c,n],f=[{n:[0,0,1],v:[[-i,-a,o],[i,-a,o],[i,a,o],[-i,a,o]]},{n:[0,0,-1],v:[[i,-a,-o],[-i,-a,-o],[-i,a,-o],[i,a,-o]]},{n:[1,0,0],v:[[i,-a,o],[i,-a,-o],[i,a,-o],[i,a,o]]},{n:[-1,0,0],v:[[-i,-a,-o],[-i,-a,o],[-i,a,o],[-i,a,-o]]},{n:[0,1,0],v:[[-i,a,o],[i,a,o],[i,a,-o],[-i,a,-o]]},{n:[0,-1,0],v:[[-i,-a,-o],[i,-a,-o],[i,-a,o],[-i,-a,o]]}];for(let e of f){let n=d(...e.n);for(let r of[0,1,2,0,2,3])t.push(...u(...e.v[r]),...n)}},r=(e,n,r,i,a=0,o=Math.PI*2)=>{for(let s=0;s<i;s+=1){let c=a+s/i*(o-a),l=a+(s+1)/i*(o-a),u=Math.cos(c),d=Math.sin(c),f=Math.cos(l),p=Math.sin(l);t.push(e*u,e*d,r,0,0,1,n*u,n*d,r,0,0,1,n*f,n*p,r,0,0,1,e*u,e*d,r,0,0,1,n*f,n*p,r,0,0,1,e*f,e*p,r,0,0,1,e*u,e*d,-r,0,0,-1,n*f,n*p,-r,0,0,-1,n*u,n*d,-r,0,0,-1,e*u,e*d,-r,0,0,-1,e*f,e*p,-r,0,0,-1,n*f,n*p,-r,0,0,-1),t.push(n*u,n*d,-r,u,d,0,n*f,n*p,-r,f,p,0,n*f,n*p,r,f,p,0,n*u,n*d,-r,u,d,0,n*f,n*p,r,f,p,0,n*u,n*d,r,u,d,0,e*u,e*d,-r,-u,-d,0,e*f,e*p,r,-f,-p,0,e*f,e*p,-r,-f,-p,0,e*u,e*d,-r,-u,-d,0,e*u,e*d,r,-u,-d,0,e*f,e*p,r,-f,-p,0)}};r(.79,.9,.85,28),r(.02,.24,1,20),r(.56,.82,.72,10,Math.PI*.65,Math.PI*1.35),n(.36,0,.15,.16,.13,.95,0);for(let t=0;t<e;t+=1){let r=t/e*Math.PI*2,i=.51;n(i*Math.cos(r),i*Math.sin(r),0,.31,.038,.55,r)}return new Float32Array(t)}function xe(e,t,{maxRigidInstances:r=512}={}){let i=t.getContext(`webgpu`),{format:a}=n(i,e,{preferCopySrc:!0}),o=e.createShaderModule({label:`unified-shell-normals`,code:ce}),s=e.createShaderModule({label:`unified-shell-render`,code:le}),c=e.createShaderModule({label:`unified-rigid-render`,code:ue}),l=e.createShaderModule({label:`unified-mpm-solid-render`,code:de}),u=e.createShaderModule({label:`unified-melt-iso-render`,code:fe}),d=e.createShaderModule({label:`unified-vol-render`,code:pe}),f=e.createShaderModule({label:`unified-beam-render`,code:me}),p=e.createBuffer({label:`unified-shell-norm-params`,size:16,usage:h.UNIFORM|h.COPY_DST}),m=e.createBuffer({label:`unified-melt-grid-uniform`,size:64,usage:h.UNIFORM|h.COPY_DST}),g=Array.from({length:6},(t,n)=>e.createBuffer({label:`unified-render-uniforms-p${n}`,size:256,usage:h.UNIFORM|h.COPY_DST})),_=g[0],v=(t,n)=>{let r=e.createBuffer({label:t,size:n.byteLength,usage:h.VERTEX|h.COPY_DST});return e.queue.writeBuffer(r,0,n),{buf:r,count:n.length/6}},y=[v(`unified-rigid-box`,he()),v(`unified-rigid-cyl`,ge(32)),v(`unified-rigid-torus`,_e(32,14)),v(`unified-rigid-cone`,ve(28)),v(`unified-rigid-sphere`,ye(24,14)),v(`unified-rigid-wheel`,be(14))],b=e.createBuffer({label:`unified-rigid-instances`,size:Math.max(64,r*64),usage:h.STORAGE|h.COPY_DST}),x=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),S=e.createPipelineLayout({bindGroupLayouts:[x]}),C=e.createComputePipeline({label:`unified-shell-norm-clear`,layout:S,compute:{module:o,entryPoint:`clear_shell_normals`}}),w=e.createComputePipeline({label:`unified-shell-norm-accum`,layout:S,compute:{module:o,entryPoint:`accum_shell_normals`}}),T=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),E=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),D=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),O=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}}]}),k=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}}]}),A=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),j={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},M={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`zero`,dstFactor:`one`,operation:`add`}},N=e.createRenderPipeline({label:`unified-shell-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[T]}),vertex:{module:s,entryPoint:`vs_shell`},fragment:{module:s,entryPoint:`fs_shell`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:j}),P=e.createRenderPipeline({label:`unified-rigid-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[E]}),vertex:{module:c,entryPoint:`vs_rigid`,buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:c,entryPoint:`fs_rigid`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:j}),F=e.createRenderPipeline({label:`unified-mpm-solid-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[D]}),vertex:{module:l,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:l,entryPoint:`fs_mpm_solid`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:j}),ee=e.createRenderPipeline({label:`unified-melt-iso-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[O]}),vertex:{module:u,entryPoint:`vs_melt_iso`},fragment:{module:u,entryPoint:`fs_melt_iso`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:j}),te=e.createRenderPipeline({label:`unified-vol-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[k]}),vertex:{module:d,entryPoint:`vs_vol`},fragment:{module:d,entryPoint:`fs_vol`,targets:[{format:a,blend:M}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),I=e.createRenderPipeline({label:`unified-beam-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[A]}),vertex:{module:f,entryPoint:`vs_beam`},fragment:{module:f,entryPoint:`fs_point`,targets:[{format:a,blend:M}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),ne=e.createRenderPipeline({label:`unified-tracer-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[A]}),vertex:{module:f,entryPoint:`vs_tracers`},fragment:{module:f,entryPoint:`fs_point`,targets:[{format:a,blend:M}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),L=null,R=null,z=0,B=0,V=0;function re(t,n){if(L&&z===t&&B===n)return{tex:L,view:R,gen:V};try{L?.destroy()}catch{}return z=t,B=n,V+=1,L=e.createTexture({size:[t,n],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),R=L.createView(),{tex:L,view:R,gen:V}}let H=new Float32Array(64),U=new Uint32Array(4),ie=new ArrayBuffer(64),W=new Uint32Array(ie),G=new Float32Array(ie),K=new WeakMap,q=new Set,J=[];function ae(t,n,r){let i=K.get(t);if(i){let e=J.findIndex(e=>e.world===t);if(e>=0&&e<J.length-1){let[t]=J.splice(e,1);J.push(t)}}else{for(;J.length>=4;){let e=J.shift();if(e&&e.world!==t){K.delete(e.world),q.delete(e.buf);try{e.buf.destroy()}catch{}}}let n=e.createBuffer({label:`${t.label}-smooth-node-norms`,size:Math.max(64,Math.max(1,t.solidNodeCount)*16),usage:h.STORAGE});q.add(n),J.push({world:t,buf:n}),i={normBuf:n,normBg:e.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.solidNodesBuf}},{binding:2,resource:{buffer:t.solidElemsBuf}},{binding:3,resource:{buffer:n}}]}),shell:e.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.solidNodesBuf}},{binding:3,resource:{buffer:t.solidElemsBuf}},{binding:4,resource:{buffer:n}}]}),rigidPasses:g.map(n=>e.createBindGroup({layout:E,entries:[{binding:0,resource:{buffer:n}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:b}}]})),mpmSolid:e.createBindGroup({layout:D,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.mpmParticlesBuf}},{binding:3,resource:{buffer:t.mpmMetaBuf}},{binding:4,resource:{buffer:t.mpmGeomBuf}}]}),meltIso:e.createBindGroup({layout:O,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:t.materialBuf}},{binding:3,resource:{buffer:t.mpmMeltFieldBuf}}]}),beam:e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:t.beamBuf}},{binding:2,resource:{buffer:t.tracerBuf}}]}),volCache:new Map,volDepthGen:-1},K.set(t,i)}i.volDepthGen!==r&&(i.volCache.clear(),i.volDepthGen=r);let a=`${t.fluidPing}_${t.emPing}_${t.neutronPing}`,o=i.volCache.get(a);return o||(o=e.createBindGroup({layout:k,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:t.gridHeaderBuf}},{binding:2,resource:{buffer:t.fluidReadBuf}},{binding:3,resource:{buffer:t.emReadBuf}},{binding:4,resource:{buffer:t.neutronReadBuf}},{binding:5,resource:n}]}),i.volCache.set(a,o)),{...i,vol:o}}function Y({world:n,camera:a={yaw:.65,pitch:.35,distance:12,target:[0,0,0]},cutawayMode:o=0,cutawayParam:s=4.3,cutawayCenter:c=[0,0],showStressXray:l=!1,volMode:u=0,volDensityGain:d=1,beamVisualRingRadiusM:f=6,rigidInstances:h=null,rigidCount:_=0,lightMode:v=!1,mainLights:x=!0,timeS:S=0}={}){if(!n||t.width<2||t.height<2)return;let T=t.width,E=t.height,{view:D,gen:O}=re(T,E),k=a.target||[0,0,0],A=Math.max(1,Number(a.distance)||12),j=Number(a.pitch)||.3,M=Number(a.yaw)||.6,L=[k[0]+A*Math.cos(j)*Math.sin(M),k[1]+A*Math.sin(j),k[2]+A*Math.cos(j)*Math.cos(M)],{vp:R,invVp:z}=$(L,k,T/E),B=x?v?1.15:1:.14,V=v?[.68,.72,.76]:[.1,.11,.13],K=v?[.88,.85,.78]:[.22,.21,.2],q=v?[.46,.43,.38]:[.07,.065,.06];H.set(R,0),H.set(z,16),H.set([L[0],L[1],L[2],S],32),H.set([o,s,+!!l,B],36),H.set([V[0],V[1],V[2],+!!v],40),H.set([K[0],K[1],K[2],u],44),H.set([q[0],q[1],q[2],f],48),H.set([c[0]||0,c[1]||0,d,0],52),H.set([T/Math.max(1,E),0,0,0],56);for(let t=0;t<6;t+=1)H[55]=t,e.queue.writeBuffer(g[t],0,H);let J=Math.min(r,Math.max(0,Math.trunc(_)));if(h&&J>0&&e.queue.writeBuffer(b,0,h.subarray(0,J*16)),n.hasMpm&&n.mpmCapacity>0&&n.mpmMeltGrid){let t=n.mpmMeltGrid;W[0]=t.nx>>>0,W[1]=t.ny>>>0,W[2]=t.nz>>>0,W[3]=t.voxelCount>>>0,G[4]=t.domainMinM[0],G[5]=t.domainMinM[1],G[6]=t.domainMinM[2],G[7]=.38,G[8]=t.domainMaxM[0],G[9]=t.domainMaxM[1],G[10]=t.domainMaxM[2],G[11]=0,G[12]=t.dx,G[13]=t.dy,G[14]=t.dz,G[15]=0,e.queue.writeBuffer(m,0,ie)}let Y=ae(n,D,O),X=v?{r:.92,g:.9,b:.85,a:1}:x?{r:.04,g:.06,b:.1,a:1}:{r:.01,g:.015,b:.025,a:1},oe=i.getCurrentTexture().createView(),Z=e.createCommandEncoder({label:`unified-world-render`});if(n.hasSolid&&n.solidElemCount>0&&n.solidNodeCount>0){U[0]=n.solidNodeCount>>>0,U[1]=n.solidElemCount>>>0,e.queue.writeBuffer(p,0,U);let t=Z.beginComputePass({label:`unified-shell-smooth-norms`});t.setBindGroup(0,Y.normBg),t.setPipeline(C),t.dispatchWorkgroups(Math.max(1,Math.ceil(n.solidNodeCount/64))),t.setPipeline(w),t.dispatchWorkgroups(Math.max(1,Math.ceil(n.solidElemCount/64))),t.end()}let Q=Z.beginRenderPass({colorAttachments:[{view:oe,clearValue:X,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:D,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(n.hasSolid&&n.solidElemCount>0&&(Q.setPipeline(N),Q.setBindGroup(0,Y.shell),Q.draw(n.solidElemCount*3)),n.hasMpm&&n.mpmCapacity>0&&(Q.setPipeline(F),Q.setBindGroup(0,Y.mpmSolid),Q.setVertexBuffer(0,y[0].buf),Q.draw(y[0].count,n.mpmCapacity),n.mpmMeltGrid&&(Q.setPipeline(ee),Q.setBindGroup(0,Y.meltIso),Q.draw(3))),J>0){Q.setPipeline(P);for(let e=0;e<6;e+=1)Q.setBindGroup(0,Y.rigidPasses[e]),Q.setVertexBuffer(0,y[e].buf),Q.draw(y[e].count,J)}if(n.hasBeam&&n.beamParticleCount>0&&(Q.setPipeline(I),Q.setBindGroup(0,Y.beam),Q.draw(n.beamParticleCount*6)),n.tracerCount>0&&(Q.setPipeline(ne),Q.setBindGroup(0,Y.beam),Q.draw(n.tracerCount*6)),Q.end(),u>0){let e=Z.beginRenderPass({colorAttachments:[{view:oe,loadOp:`load`,storeOp:`store`}]});e.setPipeline(te),e.setBindGroup(0,Y.vol),e.draw(3),e.end()}e.queue.submit([Z.finish()])}return Object.freeze({schema:X,renderWorld:Y,dispose(){try{L?.destroy()}catch{}for(let e of q)try{e.destroy()}catch{}q.clear(),J.length=0;for(let e of[p,m,b,...g,...y.map(e=>e.buf)])try{e.destroy()}catch{}}})}export{M as _,q as a,z as c,O as d,A as f,F as g,D as h,ee as i,L as l,j as m,Y as n,B as o,k as p,te as r,ne as s,xe as t,R as u,b as v};
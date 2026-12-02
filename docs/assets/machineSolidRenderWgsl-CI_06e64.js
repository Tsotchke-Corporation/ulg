import{Ua as e,na as t}from"./src-Chs76gOh.js";import{ct as n,ot as r,st as i}from"./canonicalMaterialLookup-CxvcEcGZ.js";import{g as a,h as o,m as s}from"./webgpuComputeLayout-CHUyeeFd.js";import{t as c}from"./sphExactMassWgsl-DwXztSAS.js";import{n as l}from"./sphExactThermalEnergyWgsl-DAccym1I.js";import{a as u,n as d,o as f,r as p}from"./universalMaterialA3SamplerGpu-Tw9uIIq9.js";import{i as m}from"./webgpuCompat-Cd24itW3.js";var h=Object.freeze([64,12,12]),g=h[0]*h[1]*h[2];g*16;var _=`
fn sample_biot_savart_toroidal(pos: vec3<f32>, rz_bounds: vec4<f32>) -> vec4<f32> {
  let R = length(pos.xz);
  let Z = pos.y;
  var phi = atan2(pos.z, pos.x);
  if (phi < 0.0) { phi = phi + 6.28318530718; }

  let n_phi = 64u;
  let n_r = 12u;
  let n_z = 12u;

  let u_phi = (phi / 6.28318530718) * f32(n_phi);
  let ip0 = u32(floor(u_phi)) % n_phi;
  let ip1 = (ip0 + 1u) % n_phi;
  let tp = u_phi - floor(u_phi);

  let u_r = clamp((R - rz_bounds.x) / max(1e-4, rz_bounds.y - rz_bounds.x), 0.0, 0.9999) * f32(n_r - 1u);
  let ir0 = u32(floor(u_r));
  let ir1 = min(ir0 + 1u, n_r - 1u);
  let tr = u_r - floor(u_r);

  let u_z = clamp((Z - rz_bounds.z) / max(1e-4, rz_bounds.w - rz_bounds.z), 0.0, 0.9999) * f32(n_z - 1u);
  let iz0 = u32(floor(u_z));
  let iz1 = min(iz0 + 1u, n_z - 1u);
  let tz = u_z - floor(u_z);

  let c000 = biot_grid[(iz0 * n_r + ir0) * n_phi + ip0];
  let c100 = biot_grid[(iz0 * n_r + ir0) * n_phi + ip1];
  let c010 = biot_grid[(iz0 * n_r + ir1) * n_phi + ip0];
  let c110 = biot_grid[(iz0 * n_r + ir1) * n_phi + ip1];
  let c001 = biot_grid[(iz1 * n_r + ir0) * n_phi + ip0];
  let c101 = biot_grid[(iz1 * n_r + ir0) * n_phi + ip1];
  let c011 = biot_grid[(iz1 * n_r + ir1) * n_phi + ip0];
  let c111 = biot_grid[(iz1 * n_r + ir1) * n_phi + ip1];

  let c00 = mix(c000, c100, tp);
  let c10 = mix(c010, c110, tp);
  let c01 = mix(c001, c101, tp);
  let c11 = mix(c011, c111, tp);
  let c0 = mix(c00, c10, tr);
  let c1 = mix(c01, c11, tr);
  return mix(c0, c1, tz);
}
`,v=`peercompute.ulg.convex-solid.v1`,y=Object.freeze({EXTERIOR:0,INNER_CAVITY:1,END_NEG:2,END_POS:3,FIXED_SUPPORT:4,PORT_WALL:5});function b(e){let t=Number(e?.[0])||0,n=Number(e?.[1])||0,r=Number(e?.[2])||0,i=Number.isFinite(Number(e?.[3]))?Number(e[3]):1,a=Math.hypot(t,n,r,i)||1;return Object.freeze([t/a,n/a,r/a,i/a])}function x(e,t){let[n,r,i]=e,[a,o,s,c]=t,l=2*(o*i-s*r),u=2*(s*n-a*i),d=2*(a*r-o*n);return[n+c*l+(o*d-s*u),r+c*u+(s*l-a*d),i+c*d+(a*u-o*l)]}function S(e,t){return x(e,[-t[0],-t[1],-t[2],t[3]])}function C(e,t,n,r){let i=e.transform;return S([t-i.position[0],n-i.position[1],r-i.position[2]],i.quaternion)}function w(e,t,n,r){let i=e.transform,a=x([t,n,r],i.quaternion);return[a[0]+i.position[0],a[1]+i.position[1],a[2]+i.position[2]]}function T(n=`Fe97Ni3`){let r=f(n),i=Math.max(50,Number(r.rhoSolid)||7850),a=Math.max(1e7,Number(r.youngsModulusPa)||2e11),o=Math.max(4e6,Math.min(a*.495,Number(r.shearModulusPa)||a/2.6)),s=Math.max(.05,Math.min(.46,Number.isFinite(r.poissonRatio)?r.poissonRatio:a/(2*o)-1)),c=Math.max(1e7,Number.isFinite(r.bulkModulusPa)?r.bulkModulusPa:a/(3*(1-2*s))),l=a/(2*(1+s)),u=a*s/((1+s)*(1-2*s)),d=Math.max(120,Number(r.cpJKgK)||460),p=Math.max(.05,Number(r.thermalCondWMK)||45),m=Math.max(250,Number(r.meltTempK)||1750),h=Math.max(m+20,Number(r.boilTempK)||3e3),g=Math.max(1,Number(r.yieldMPa)||250),_=r.metallic>.5?1.65:1.05,y=Math.max(1e-6,Math.min(6e-5,_*i*d/(3*c))),b=Math.sqrt((u+2*l)/i),x=Math.sqrt(l/i),S=p/(i*d),C=t({schema:v,materialId:r.id,formula:r.formula,rho:i,E:a,nu:s,yieldMPa:g,cp:d,kTherm:p,meltTempK:m});return Object.freeze({materialId:r.id,formula:r.formula,name:r.name,rhoSolid:i,youngsModulusPa:a,youngsGPa:a*1e-9,shearModulusPa:l,bulkModulusPa:c,lameLambdaPa:u,lameMuPa:l,poissonRatio:s,yieldMPa:g,yieldPa:g*1e6,cpJKgK:d,thermalCondWMK:p,thermalDiffusivityM2S:S,alphaLinearPerK:y,meltTempK:m,boilTempK:h,pWaveSpeedMs:b,sWaveSpeedMs:x,frictionMu:Number(r.frictionMu)||.3,albedoLinear:r.albedoLinear,f0Rgb:r.f0Rgb,metallic:r.metallic,roughness:r.roughness,closureHash:C,accuracyTier:r.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,source:r.source||`ulg-gate1-2-homogenized`,scientificValidation:!1})}function E(e,t,n,r){let i=-1/0,a=0,o=1,s=0,c=0;for(let l=0;l<e.length;l+=1){let u=e[l],d=u.n[0]*t+u.n[1]*n+u.n[2]*r-u.d;d>i&&(i=d,a=u.n[0],o=u.n[1],s=u.n[2],c=l)}return{sdf:i,normal:[a,o,s],planeIndex:c,faceTag:e[c]?.faceTag??y.EXTERIOR}}function D(e,t=1e-6){let n=e.length,r=[];for(let i=0;i<n;i+=1){let[a,o,s]=e[i].n,c=e[i].d;for(let l=i+1;l<n;l+=1){let[i,u,d]=e[l].n,f=e[l].d,p=o*d-s*u,m=s*i-a*d,h=a*u-o*i;if(!(p*p+m*m+h*h<1e-12))for(let g=l+1;g<n;g+=1){let[l,_,v]=e[g].n,y=e[g].d,b=l*p+_*m+v*h;if(Math.abs(b)<1e-10)continue;let x=u*v-d*_,S=d*l-i*v,C=i*_-u*l,w=_*s-v*o,T=v*a-l*s,E=l*o-_*a,D=1/b,ee=(c*x+f*w+y*p)*D,O=(c*S+f*T+y*m)*D,k=(c*C+f*E+y*h)*D,A=!0;for(let r=0;r<n;r+=1){let n=e[r];if(n.n[0]*ee+n.n[1]*O+n.n[2]*k-n.d>t){A=!1;break}}if(!A)continue;let j=!1;for(let e=0;e<r.length;e+=1){let t=r[e];if(Math.hypot(ee-t[0],O-t[1],k-t[2])<1e-5){j=!0;break}}j||r.push([ee,O,k])}}}return r}function ee(e,t=null){if(e&&e.length>=4){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let[s,c,l]of e)s<t&&(t=s),s>i&&(i=s),c<n&&(n=c),c>a&&(a=c),l<r&&(r=l),l>o&&(o=l);return{min:Object.freeze([t,n,r]),max:Object.freeze([i,a,o])}}return t||{min:Object.freeze([-.5,-.5,-.5]),max:Object.freeze([.5,.5,.5])}}function O(e,t=0){if(!Array.isArray(e)||e.length<4)throw TypeError(`Convex polytope requires at least 4 bounding half-space planes`);return Object.freeze(e.map(e=>{let n=e.n||e.normal||[0,1,0],r=Math.hypot(n[0],n[1],n[2])||1,i=Object.freeze([n[0]/r,n[1]/r,n[2]/r]),a=Number(e.d??e.offset??0)/r,o=Number.isFinite(Number(e.wallThicknessM))?Math.max(0,Number(e.wallThicknessM)):t;return Object.freeze({n:i,d:a,faceTag:Number.isInteger(e.faceTag)?e.faceTag:y.EXTERIOR,wallThicknessM:o})}))}function k(e,t,n,r){let i=[];for(let a of e){let e=a.faceTag===y.END_NEG||a.faceTag===y.END_POS;if(e&&r)i.push(Object.freeze({n:a.n,d:a.d+Math.max(.05,t*2),faceTag:y.INNER_CAVITY,wallThicknessM:0}));else{let r=e?Number.isFinite(n)?Math.max(0,n):t:a.wallThicknessM>0?a.wallThicknessM:t;i.push(Object.freeze({n:a.n,d:a.d-r,faceTag:y.INNER_CAVITY,wallThicknessM:0}))}}return Object.freeze(i)}function A(e,t,n,r,{inLocalSpace:i=!1}={}){let[a,o,s]=i?[t,n,r]:C(e,t,n,r),c=E(e.outerPlanes,a,o,s),l=c.sdf,u=c.normal,d=c.faceTag,f=1/0,p=!1,m=!1,h=e.cavities;for(let e=0;e<h.length;e+=1){let t=E(h[e].planes,a,o,s);t.sdf<f&&(f=t.sdf);let n=-t.sdf;n>l&&(l=n,u=[-t.normal[0],-t.normal[1],-t.normal[2]],d=y.INNER_CAVITY),t.sdf<0&&c.sdf<=0&&(p=!0)}let g=e.ports;for(let e=0;e<g.length;e+=1){let t=E(g[e].planes,a,o,s),n=-t.sdf;n>l&&(l=n,u=[-t.normal[0],-t.normal[1],-t.normal[2]],d=y.PORT_WALL),t.sdf<0&&c.sdf<=0&&(m=!0)}let _=i?u:x(u,e.transform.quaternion),v=l<=0?`solid-wall`:m?`port-opening`:p?`hollow-cavity`:`exterior`;return{sdf:l,sdfOuter:c.sdf,sdfInner:f,inSolid:l<=0,inCavity:l>0&&p&&!m,inPort:l>0&&m,region:v,faceTag:d,normal:_}}function j(e,{sampleResolution:t=22}={}){let n=e.material,r=e.geometryMeta;if(!(e.ports.length>0||e.cavities.length>+!!e.isHollow)&&r){if(r.kind===`cylinder`){let t=r.radius,i=r.length,a=Math.PI*t*t*i,o=0;if(e.isHollow&&r.wallThicknessM>0){let e=Math.max(0,t-r.wallThicknessM),n=r.openEnds?0:Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:r.wallThicknessM,a=Math.max(0,i-2*n);o=Math.PI*e*e*a}let s=Math.max(1e-9,a-o),c=s*n.rhoSolid,l=e.isHollow?Math.max(0,t-r.wallThicknessM):0,u=r.openEnds?0:Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:r.wallThicknessM,d=Math.max(0,i-2*u),f=.5*(a*n.rhoSolid)*t*t,p=.5*(o*n.rhoSolid)*l*l,m=Math.max(1e-9,f-p),h=a*n.rhoSolid*(3*t*t+i*i)/12,g=o*n.rhoSolid*(3*l*l+d*d)/12,_=Math.max(1e-9,h-g),v=r.axis===`x`?[m,_,_]:r.axis===`y`?[_,m,_]:[_,_,m];return Object.freeze({outerVolumeM3:a,cavityVolumeM3:o,solidVolumeM3:s,massKg:c,centerOfMassLocal:Object.freeze([0,0,0]),inertiaDiagKgM2:Object.freeze(v),method:`exact-analytical`})}if(r.kind===`box`){let[t,i,a]=r.halfExtents,o=8*t*i*a,s=0,c=0,l=0,u=0;if(e.isHollow&&r.wallThicknessM>0){let e=r.wallThicknessM,n=Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:e;c=Math.max(0,t-(r.openEnds?0:n)),l=Math.max(0,i-e),u=Math.max(0,a-e),s=8*c*l*u}let d=Math.max(1e-9,o-s),f=d*n.rhoSolid,p=o*n.rhoSolid,m=s*n.rhoSolid,h=Math.max(1e-9,(p*(4*i*i+4*a*a)-m*(4*l*l+4*u*u))/12),g=Math.max(1e-9,(p*(4*t*t+4*a*a)-m*(4*c*c+4*u*u))/12),_=Math.max(1e-9,(p*(4*t*t+4*i*i)-m*(4*c*c+4*l*l))/12);return Object.freeze({outerVolumeM3:o,cavityVolumeM3:s,solidVolumeM3:d,massKg:f,centerOfMassLocal:Object.freeze([0,0,0]),inertiaDiagKgM2:Object.freeze([h,g,_]),method:`exact-analytical`})}}let{min:i,max:a}=e.localBounds,o=Math.max(10,Math.min(48,Math.trunc(t))),s=(a[0]-i[0])/o,c=(a[1]-i[1])/o,l=(a[2]-i[2])/o,u=s*c*l,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0;for(let t=0;t<o;t+=1){let n=i[0]+(t+.5)*s;for(let t=0;t<o;t+=1){let r=i[1]+(t+.5)*c;for(let t=0;t<o;t+=1){let a=i[2]+(t+.5)*l,o=A(e,n,r,a,{inLocalSpace:!0});o.sdfOuter<=0&&(d+=u),o.inSolid?(f+=u,m+=n*u,h+=r*u,g+=a*u,_+=(r*r+a*a)*u,v+=(n*n+a*a)*u,y+=(n*n+r*r)*u):o.inCavity&&(p+=u)}}}let b=Math.max(1e-9,f),x=m/b,S=h/b,C=g/b,w=b*n.rhoSolid,T=Math.max(1e-9,n.rhoSolid*(_-b*(S*S+C*C))),E=Math.max(1e-9,n.rhoSolid*(v-b*(x*x+C*C))),D=Math.max(1e-9,n.rhoSolid*(y-b*(x*x+S*S)));return Object.freeze({outerVolumeM3:d,cavityVolumeM3:p,solidVolumeM3:b,massKg:w,centerOfMassLocal:Object.freeze([x,S,C]),inertiaDiagKgM2:Object.freeze([T,E,D]),method:`voxel-quadrature`})}function M({id:e=`convex-solid`,kind:t=`polyhedron`,planes:n,materialId:r=`Fe97Ni3`,wallThicknessM:i=0,endWallThicknessM:a=void 0,openEnds:o=!1,cavities:s=[],ports:c=[],transform:l={},isStatic:u=!0,initialTempK:d=300,geometryMeta:f=null,fallbackBounds:p=null}={}){let m=Math.max(0,Number(i)||0),h=a===void 0?void 0:Math.max(0,Number(a)),g=O(n,m),_=T(r),y=ee(g.length<=28?D(g):[],p),x=[];if(m>0){let t=k(g,m,h,!!o);x.push(Object.freeze({id:`${e}-shell-cavity`,planes:t,fromWallThickness:!0,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o}))}for(let t=0;t<(s||[]).length;t+=1){let n=s[t],r=O(n.planes||n.outerPlanes||n,0);x.push(Object.freeze({id:n.id||`${e}-cavity-${t}`,planes:r,fromWallThickness:!1}))}let S=(c||[]).map((t,n)=>Object.freeze({id:t.id||`${e}-port-${n}`,planes:O(t.planes||t.outerPlanes||t,0)})),C=l.position||[0,0,0],w=Object.freeze({position:Object.freeze([Number(C[0])||0,Number(C[1])||0,Number(C[2])||0]),quaternion:b(l.quaternion)}),E={schema:v,id:String(e),kind:String(t),materialId:_.materialId,material:_,isHollow:x.length>0,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o,isStatic:!!u,initialTempK:Math.max(2.7,Number(d)||300),transform:w,outerPlanes:g,cavities:Object.freeze(x),ports:Object.freeze(S),localBounds:y,geometryMeta:f?Object.freeze({...f,kind:t,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o}):null};return E.massProperties=j(E),Object.freeze(E)}function N({id:e=`convex-cylinder`,radius:t=.5,length:n=2,axis:r=`x`,segments:i=16,materialId:a=`Fe97Ni3`,wallThicknessM:o=0,endWallThicknessM:s=void 0,openEnds:c=!1,cavities:l=[],ports:u=[],transform:d={},isStatic:f=!0,initialTempK:p=300}={}){let m=Math.max(1e-4,Number(t)||.5),h=Math.max(1e-4,Number(n)||2),g=.5*h,_=Math.max(6,Math.min(32,Math.trunc(i))),v=r===`y`||r===`z`?r:`x`,b=[];v===`x`?(b.push({n:[-1,0,0],d:g,faceTag:y.END_NEG}),b.push({n:[1,0,0],d:g,faceTag:y.END_POS})):v===`y`?(b.push({n:[0,-1,0],d:g,faceTag:y.END_NEG}),b.push({n:[0,1,0],d:g,faceTag:y.END_POS})):(b.push({n:[0,0,-1],d:g,faceTag:y.END_NEG}),b.push({n:[0,0,1],d:g,faceTag:y.END_POS}));for(let e=0;e<_;e+=1){let t=e/_*Math.PI*2,n=Math.cos(t),r=Math.sin(t),i=v===`x`?[0,n,r]:v===`y`?[n,0,r]:[n,r,0];b.push({n:i,d:m,faceTag:y.EXTERIOR})}let x=m/Math.cos(Math.PI/_),S=v===`x`?{min:Object.freeze([-g,-x,-x]),max:Object.freeze([g,x,x])}:v===`y`?{min:Object.freeze([-x,-g,-x]),max:Object.freeze([x,g,x])}:{min:Object.freeze([-x,-x,-g]),max:Object.freeze([x,x,g])};return M({id:e,kind:`cylinder`,planes:b,materialId:a,wallThicknessM:o,endWallThicknessM:s,openEnds:c,cavities:l,ports:u,transform:d,isStatic:f,initialTempK:p,geometryMeta:{radius:m,length:h,axis:v,segments:_},fallbackBounds:S})}var te=`peercompute.ulg.machine-volumetric-continuum.v2`,P=768*24;function F(e,t=`solid_wall_grid`){return`
@group(0) @binding(${e}) var<storage, read> ${t}: array<vec4<f32>>;

fn sample_solid_wall_grid(p: vec3<f32>) -> vec4<f32> {
  let g_min = ${t}[18432u].xyz;
  let g_max = ${t}[18433u].xyz;
  let ext = max(vec3<f32>(1e-4), g_max - g_min);
  let uvw = (p - g_min) / ext;
  if (uvw.x < 0.0 || uvw.x >= 1.0 || uvw.y < 0.0 || uvw.y >= 1.0 || uvw.z < 0.0 || uvw.z >= 1.0) {
    return vec4<f32>(0.0);
  }
  let ix = min(31u, u32(uvw.x * 32.0));
  let iy = min(23u, u32(uvw.y * 24.0));
  let iz = min(23u, u32(uvw.z * 24.0));
  return ${t}[(iz * 24u + iy) * 32u + ix];
}
`}var ne=Object.freeze({SOLID:0,MELTED_LIQUID:1,FRACTURED_SHARD:2});Object.freeze({id:`machine-volumetric-continuum-gpu`,lawNodeId:`law:machine-volumetric-continuum-gpu`,orderConstraint:`after:universal-material-a3-sampler`,adapterMode:r.COUPLED_CONTINUUM_SOLID,spatialAuthority:n.PRIVATE_VOLUME_TET_MESH,reads:Object.freeze([`vol-nodes`,`vol-tets`,`vol-tris`,`tet-ext-load`,`universal-material-a3-props`]),writes:Object.freeze([`vol-nodes`,`tet-rest-moduli`,`tet-state`,`tet-debris`,`solid-feedback-buf`]),accumulates:Object.freeze([`pcg-residuals`,`exact-2^-149-mass-ledger`,`role-breach-areas`]),conservedQuantities:Object.freeze([`exact-2^-149-total-mass`,`linear-momentum`,`latent-enthalpy`]),validityDomain:Object.freeze({temperatureK:[1.8,6500],magneticFieldT:[0,30]}),fallbackPolicy:i.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,100]),fundamentalLaws:Object.freeze([`3d-multi-material-tetrahedral-galerkin-thermo-elasticity`,`dynamic-block-jacobi-pcg-with-progressive-crack-softening`,`universal-a3-representative-material-sampling-fail-closed`,`exact-2^-149-integer-mass-conservation-across-melt-and-fracture`,`sol0-exposed-area-radiation-convection-traction-ownership`,`sol4b-two-plateau-latent-melting-and-reversible-refreezing`,`sol5-pugh-ductility-cohesive-fracture-and-3d-debris-contacts`,`baker-just-parabolic-arrhenius-zr-steam-oxidation`])});var I=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),re=Object.freeze([[0,1,3,4],[1,2,3,6],[4,5,6,1],[4,6,7,3],[1,3,4,6]]),ie=Object.freeze([[0,1,2,5],[0,2,3,7],[0,4,5,7],[2,5,6,7],[0,2,5,7]]);function ae(e,t,n,r){let i=t[0]-e[0],a=t[1]-e[1],o=t[2]-e[2],s=n[0]-e[0],c=n[1]-e[1],l=n[2]-e[2],u=r[0]-e[0],d=r[1]-e[1],f=r[2]-e[2];return i*(c*f-l*d)-a*(s*f-l*u)+o*(s*d-c*u)}function oe(e,t,n){let r=e[0],i=t[0],a=n[0],o=e[1],s=t[1],c=n[1],l=e[2],u=t[2],d=n[2],f=d*s-c*u,p=-d*o+c*l,m=u*o-s*l,h=r*f+i*p+a*m;if(!Number.isFinite(h)||Math.abs(h)<1e-18)return null;let g=1/h;return{det:h,row0:[f*g,(-d*i+a*u)*g,(c*i-a*s)*g],row1:[p*g,(d*r-a*l)*g,(-c*r+a*o)*g],row2:[m*g,(-u*r+i*l)*g,(s*r-i*o)*g]}}function se(e,t,n,r,i,a,o){return[e+t*i*Math.cos(o+r*Math.sin(o)),t*n*a*Math.sin(o)]}function ce(e,t,n,r){return e===`x`?[t,n,r]:e===`y`?[n,t,r]:[n,r,t]}function le(e){let t=new Uint32Array(9),n=new Float32Array(1),r=new Uint32Array(n.buffer);for(let i=0;i<e.length;i+=1){n[0]=e[i];let a=r[0];if(a&2147483648||a>=2139095040||a===0)continue;let o=a>>>23&255,s=a&8388607,c=-149;o!==0&&(s|=8388608,c=o-150);let l=c- -149,u=new Uint32Array(9);for(let e=0;e<24;e+=1){if(!(s&1<<e))continue;let t=e+l;t>=0&&t<288&&(u[Math.floor(t/32)]|=1<<t%32>>>0)}let d=0;for(let e=0;e<9;e+=1){let n=t[e]+u[e]+d;t[e]=n>>>0,d=+(n>4294967295)}}return t}function ue(e=`tokamak`,t={},n={}){let r=e&&typeof e==`object`,i=r?e.facility||`tokamak`:e||`tokamak`,a=r?e.geom||{}:t||{},o=r?e:n||{},s=o.matTable||null,c=o.worldOffset||[0,0,0],l=s||d(),u=e=>l.indexById.get(e)??l.indexById.get(String(e).toLowerCase())??0,f=e=>{let t=l.rows[e];return Math.max(500,Number(t?.rhoSolid||7800))},p=e=>{let t=l.rows[e],n=Math.max(5,Number(t?.K_GPa||140))*1e9,r=Math.max(2,Number(t?.G_GPa||70))*1e9;return{lam:Math.max(1e6,n-2/3*r),mu:r}},m=e=>Math.max(120,Number(l.rows[e]?.cpJKgK||480)),h=e=>Math.max(350,Number(l.rows[e]?.meltTempK||1500)),g=e=>Math.max(5e4,Number(l.rows[e]?.latentHeatFusionKJKg||200)*1e3),_=e=>Math.max(.02,Math.min(.98,Number(l.rows[e]?.emissivity0||.35))),v=u(`Cu`),b=u(`Fe70Cr19Ni11`),x=u(`Fe97Ni3`),S=u(`W`);u(`Nb3Sn`),u(`NbTi`),u(`REBCO`);let C=u(`Nb`),w=u(`Zr97_5Nb2_5`),T=u(`UO2`),E=u(`C_graphite`),D=u(`Ni71Mo16Cr7Fe5`),ee=u(`FLiBe`),O=Number(c[0])||0,k=Number(c[1])||0,A=Number(c[2])||0,j=[],M=[],N=[],P=[],F=new Float32Array(128);for(let e=0;e<32;e+=1)F[e*4+0]=O,F[e*4+1]=k,F[e*4+2]=A,F[e*4+3]=1;let I=(e,t,n,r,i)=>{let a=Math.max(0,Math.min(31,Math.trunc(e)));F[a*4+0]=t,F[a*4+1]=n,F[a*4+2]=r,F[a*4+3]=i},ue=(e,t,n,r,i,a,o,s=0,c=0)=>{let l=j.length;return j.push({x:e+O,y:t+k,z:n+A,tempK:r,tRefK:r,bcMask:s,bodyId:i,role:a,cpRef:o,tMeltK:h(c),dhFusJKg:g(c),eps0:_(c)}),l},de=(e,t,n,r,i)=>{let a=ae([j[e].x,j[e].y,j[e].z],[j[t].x,j[t].y,j[t].z],[j[n].x,j[n].y,j[n].z],[j[r].x,j[r].y,j[r].z]);if(Math.abs(a)<1e-11)return-1;let o=M.length;return M.push({n:a>0?[e,t,n,r]:[e,t,r,n],...i}),o},L=(e,t,n,r,i,a,o,s,c=1)=>{let l=j[e],u=j[t],d=j[n],f=[u.x-l.x,u.y-l.y,u.z-l.z],p=[d.x-l.x,d.y-l.y,d.z-l.z],m=f[1]*p[2]-f[2]*p[1],h=f[2]*p[0]-f[0]*p[2],g=f[0]*p[1]-f[1]*p[0],_=Math.hypot(m,h,g);if(_<1e-11)return;m/=_,h/=_,g/=_;let v=m*i[0]+h*i[1]+g*i[2],y=v<0?n:t,b=v<0?t:n;v<0&&(m=-m,h=-h,g=-g);let x=s[0]>=0?s[0]:0;for(let t=0;t<s.length;t+=1){let n=s[t];if(n<0)continue;let r=M[n].n;if((r[0]===e||r[1]===e||r[2]===e||r[3]===e)&&(r[0]===y||r[1]===y||r[2]===y||r[3]===y)&&(r[0]===b||r[1]===b||r[2]===b||r[3]===b)){x=n;break}}N.push({i0:e,i1:y,i2:b,faceTag:r,role:a,matIdx:o,parentTet:x,nx:m,ny:h,nz:g,area:.5*_*c})},R=(e,t,n,r,i,a,o,s,c,l=1)=>{L(e,t,n,i,a,o,s,c,l),L(e,n,r,i,a,o,s,c,l)};function z({center:e=[0,0,0],axis:t=`x`,length:n=4,rOut:r=1,wallT:i=.05,nA:a=6,nT:o=16,nR:s=1,matIdx:c=b,role:l=0,bodyId:u=0,flags:d=0,tempK:f=300,bcMode:p=`vessel-symmetric`,isSolidPlug:h=!1,yawRad:g=0}){let _=m(c),[v,x,S]=e,C=.5*n,w=Math.cos(g),T=Math.sin(g),E=e=>g===0?e:[e[0]*w+e[2]*T,e[1],-e[0]*T+e[2]*w],D=(e,n,r)=>E(ce(t,e,n,r)),ee=t===`x`?0:t===`y`?1:2;if(I(u,v+O,x+k,S+A,ee),h){let e=j.length,i=1+s*o,m=t=>e+t*i,h=(t,n,r)=>e+t*i+1+(n-1)*o+(r%o+o)%o;for(let e=0;e<=a;e+=1){let t=-C+e/a*n,i=D(t,0,0);ue(v+i[0],x+i[1],S+i[2],f,u,l,_,0,c);for(let n=1;n<=s;n+=1){let i=r*n/s;for(let r=0;r<o;r+=1){let d=r/o*Math.PI*2,m=D(t,i*Math.cos(d),i*Math.sin(d)),h=0;p===`plug-collar`?e===a&&n===s&&r%3==0&&(h=7):p===`base-fixed`&&e===0&&(h=7),ue(v+m[0],x+m[1],S+m[2],f,u,l,_,h,c)}}}let g=D(-1,0,0),b=D(1,0,0);for(let e=0;e<a;e+=1){let t=m(e),n=m(e+1);for(let r=0;r<o;r+=1){let i=(r+1)%o,p=h(e,1,r),m=h(e+1,1,r),_=h(e,1,i),v=h(e+1,1,i),x=[de(t,n,p,_,{matIdx:c,role:l,flags:d,bodyId:u,tempK:f,tRefK:f}),de(n,p,m,_,{matIdx:c,role:l,flags:d,bodyId:u,tempK:f,tRefK:f}),de(n,m,v,_,{matIdx:c,role:l,flags:d,bodyId:u,tempK:f,tRefK:f})],S=(r+.5)/o*Math.PI*2,C=D(0,Math.cos(S),Math.sin(S));s===1&&R(p,m,v,_,y.EXTERIOR,C,l,c,x),e===0&&L(t,p,_,y.EXTERIOR,g,l,c,x),e===a-1&&L(n,m,v,y.INNER_CAVITY,b,l,c,x)}for(let t=1;t<s;t+=1)for(let n=0;n<o;n+=1){let r=(n+1)%o,i=[h(e,t,n),h(e+1,t,n),h(e+1,t+1,n),h(e,t+1,n),h(e,t,r),h(e+1,t,r),h(e+1,t+1,r),h(e,t+1,r)],p=e+t+n&1?ie:re,m=[];for(let[e,t,n,r]of p)m.push(de(i[e],i[t],i[n],i[r],{matIdx:c,role:l,flags:d,bodyId:u,tempK:f,tRefK:f}));let _=(n+.5)/o*Math.PI*2,v=D(0,Math.cos(_),Math.sin(_));t===s-1&&R(i[3],i[2],i[6],i[7],y.EXTERIOR,v,l,c,m),e===0&&R(i[0],i[3],i[7],i[4],y.EXTERIOR,g,l,c,m),e===a-1&&R(i[1],i[2],i[6],i[5],y.INNER_CAVITY,b,l,c,m)}}P.push({role:l,bodyId:u,center:[v+O,x+k,S+A],axis:t,rOut:r,wallT:r,isSolidPlug:!0});return}let M=Math.max(.001,r-i),N=M*M/Math.max(1e-6,r*r-M*M),te=j.length,F=t===`x`?1:t===`y`?2:4,ne=t===`x`?2:1,ae=t===`z`?2:4,oe=Math.floor(a/2),se=(e,t,n)=>te+e*((s+1)*o)+t*o+(n%o+o)%o;for(let e=0;e<=a;e+=1){let i=-C+e/a*n;for(let n=0;n<=s;n+=1){let d=M+(r-M)*(n/s);for(let m=0;m<o;m+=1){let h=m/o*Math.PI*2,g=D(i,d*Math.cos(h),d*Math.sin(h)),y=0;p===`vessel-symmetric`?(e===oe&&(y|=F,Math.abs(Math.sin(h))<1e-4&&(y|=ae),Math.abs(Math.cos(h))<1e-4&&(y|=ne)),t!==`y`&&(e===0||e===a)&&n===s&&g[1]<-r*.85&&(y|=2)):p===`base-fixed`?e===0&&(y=7):p===`both-ends-axial`?e===0&&(y|=F,Math.abs(Math.sin(h))<1e-4&&(y|=ae),Math.abs(Math.cos(h))<1e-4&&(y|=ne)):p===`plug-collar`&&e===a&&n===s&&m%4==0&&(y=7),ue(v+g[0],x+g[1],S+g[2],f,u,l,_,y,c)}}}for(let e=0;e<a;e+=1)for(let t=0;t<s;t+=1)for(let n=0;n<o;n+=1){let r=(n+1)%o,i=[se(e,t,n),se(e+1,t,n),se(e+1,t+1,n),se(e,t+1,n),se(e,t,r),se(e+1,t,r),se(e+1,t+1,r),se(e,t+1,r)],p=e+t+n&1?ie:re,m=[];for(let[e,t,n,r]of p)m.push(de(i[e],i[t],i[n],i[r],{matIdx:c,role:l,flags:d,bodyId:u,tempK:f,tRefK:f}));let h=(n+.5)/o*Math.PI*2,g=D(0,Math.cos(h),Math.sin(h));t===0&&R(i[0],i[1],i[5],i[4],y.INNER_CAVITY,[-g[0],-g[1],-g[2]],l,c,m),t===s-1&&R(i[3],i[2],i[6],i[7],y.EXTERIOR,g,l,c,m),e===0&&R(i[0],i[3],i[7],i[4],y.END_NEG,D(-1,0,0),l,c,m,N),e===a-1&&R(i[1],i[2],i[6],i[5],y.END_POS,D(1,0,0),l,c,m,N)}P.push({role:l,bodyId:u,center:[v+O,x+k,S+A],axis:t,rOut:r,wallT:i})}function fe({nPhi:e=16,nPol:t=12,evalSurface:n,matIdx:r=b,role:i=0,bodyId:a=0,flags:o=0,tempK:s=300,wrapPol:c=!0,anchorBottom:l=!0}){let u=m(r),d=j.length,f=c?t:t+1,p=(n,r,i)=>d+(n%e+e)%e*(2*f)+r*f+(c?(i%t+t)%t:i);for(let o=0;o<e;o+=1){let d=o/e*Math.PI*2;for(let e=0;e<=1;e+=1)for(let o=0;o<f;o+=1){let f=n(d,c?o/t*Math.PI*2:o/Math.max(1,t)*Math.PI*2,e),p=0;l&&e===1&&f.isSupport&&(p=Number.isInteger(f.bcMask)?f.bcMask:7),ue(f.x,f.y,f.z,s,a,i,u,p,r)}}for(let n=0;n<e;n+=1){let l=(n+1)%e;for(let e=0;e<t;e+=1){let u=c?(e+1)%t:e+1,d=[p(n,0,e),p(l,0,e),p(l,1,e),p(n,1,e),p(n,0,u),p(l,0,u),p(l,1,u),p(n,1,u)],f=n+e&1?ie:re,m=[];for(let[e,t,n,c]of f)m.push(de(d[e],d[t],d[n],d[c],{matIdx:r,role:i,flags:o,bodyId:a,tempK:s,tRefK:s}));let h=j[d[0]],g=j[d[3]],_=g.x-h.x,v=g.y-h.y,b=g.z-h.z,x=Math.hypot(_,v,b)||1;_/=x,v/=x,b/=x,R(d[0],d[1],d[5],d[4],y.INNER_CAVITY,[-_,-v,-b],i,r,m),R(d[3],d[2],d[6],d[7],y.EXTERIOR,[_,v,b],i,r,m),!c&&e===0&&R(d[0],d[3],d[2],d[1],y.END_NEG,[0,-1,0],i,r,m),!c&&e===t-1&&R(d[4],d[5],d[6],d[7],y.END_POS,[0,1,0],i,r,m)}}}function pe({nPol:e=14,widthM:t=.34,thickM:n=.28,evalLoop:r,matIdx:i=b,role:a=0,bodyId:o=0,flags:s=4,tempK:c=4.2}){let l=m(i),u=j.length,d=(t,n,r)=>u+(t%e+e)%e*4+n*2+r;for(let s=0;s<e;s+=1){let u=r(s/e*Math.PI*2),d=.5*t;for(let e=0;e<=1;e+=1){let t=e*n;for(let n=0;n<=1;n+=1){let r=n===0?-d:d;ue(u.x+u.nx*t+u.tx*r,u.y+u.ny*t+u.ty*r,u.z+u.nz*t+u.tz*r,c,o,a,l,e===1&&u.isSupport?7:0,i)}}}for(let t=0;t<e;t+=1){let n=(t+1)%e,r=[d(t,0,0),d(n,0,0),d(n,1,0),d(t,1,0),d(t,0,1),d(n,0,1),d(n,1,1),d(t,1,1)],l=t&1?ie:re,u=[];for(let[e,t,n,d]of l)u.push(de(r[e],r[t],r[n],r[d],{matIdx:i,role:a,flags:s,bodyId:o,tempK:c,tRefK:c}));let f=j[r[0]],p=j[r[3]],m=j[r[4]],h=p.x-f.x,g=p.y-f.y,_=p.z-f.z,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v;let b=m.x-f.x,x=m.y-f.y,S=m.z-f.z,C=Math.hypot(b,x,S)||1;b/=C,x/=C,S/=C,R(r[0],r[1],r[5],r[4],y.INNER_CAVITY,[-h,-g,-_],a,i,u),R(r[3],r[2],r[6],r[7],y.EXTERIOR,[h,g,_],a,i,u),R(r[0],r[1],r[2],r[3],y.EXTERIOR,[-b,-x,-S],a,i,u),R(r[4],r[5],r[6],r[7],y.EXTERIOR,[b,x,S],a,i,u)}}let me=0,he=-6,ge=[4.2,4.2,540,820],_e=1,ve=[O,k,A];if(i===`tokamak`){me=0;let e=Number(a.R0)||6.2,t=Number(a.a)||2,n=Number(a.kappa)||1.7,r=Number(a.delta)||.33,i=Number(a.B0??a.toroidalFieldB0T??5.3)>=10?20:4.2;he=-t*n*2.1,ge=[i,i,540,820],_e=1;for(let a=0;a<6;a+=1){let o=a/6*Math.PI*2,s=Math.cos(o),c=Math.sin(o);pe({nPol:14,widthM:Math.max(.48,t*.3),thickM:Math.max(.56,t*.42),matIdx:b,role:0,bodyId:a,flags:4,tempK:i,evalLoop:i=>{let[a,o]=se(e,t,n,r*.85,1.56,1.55,i),l=a-e,u=Math.hypot(l,o)||1;return{x:a*s,y:o,z:a*c,nx:l/u*s,ny:o/u,nz:l/u*c,tx:-c,ty:0,tz:s,isSupport:Math.sin(i)<-.78||Math.cos(i)<-.6}}})}fe({nPhi:16,nPol:12,matIdx:b,role:2,bodyId:10,flags:2,tempK:540,evalSurface:(i,a,o)=>{let[s,c]=se(e,t,n,r,1.24+.14/t*o,1.28+o*(.14/(t*n)),a);return{x:s*Math.cos(i),y:c,z:s*Math.sin(i),isSupport:Math.sin(a)<-.82&&Math.abs(Math.sin(i*2))<.35}}});let o=e-.28*t,s=-1.18*t*n;fe({nPhi:16,nPol:2,wrapPol:!1,anchorBottom:!0,matIdx:S,role:3,bodyId:20,flags:0,tempK:820,evalSurface:(e,n,r)=>{let i=n/(Math.PI*2)-.5,a=Math.max(.55,o+i*t*.46),c=s+Math.abs(i)*t*.16-r*.06,l=Math.cos(e),u=r===1&&i<-.35,d=Math.abs(l)>.96?6:Math.abs(l)<.08?3:2;return{x:a*l,y:c,z:a*Math.sin(e),isSupport:u,bcMask:d}}})}else if(i===`stellarator`){me=1;let e=Number(a.R0)||5.5,t=Number(a.a)||.85,n=Number(a.kappa)||1.95,r=Math.max(2,Math.round(Number(a.fieldPeriods)||5)),i=Number.isFinite(Number(a.axisExcursionM))?Number(a.axisExcursionM):t*.16,o=Number(a.B0??a.toroidalFieldB0T??3)>=6.5?20:4.2;he=-t*n*2.2,ge=[o,o,480,760],_e=1;for(let n=0;n<5;n+=1){let a=n/5*Math.PI*2,s=e+i*Math.cos(r*a),c=i*Math.sin(r*a),l=t*1.88;pe({nPol:14,widthM:Math.max(.22,t*.26),thickM:Math.max(.24,t*.28),matIdx:b,role:0,bodyId:n,flags:4,tempK:o,evalLoop:e=>{let t=a+.085*Math.sin(2*e-r*a),n=s+l*Math.cos(e),i=c+l*Math.sin(e);return{x:n*Math.cos(t),y:i,z:n*Math.sin(t),nx:Math.cos(e)*Math.cos(t),ny:Math.sin(e),nz:Math.cos(e)*Math.sin(t),tx:-Math.sin(t),ty:0,tz:Math.cos(t),isSupport:Math.sin(e)<-.78}}})}fe({nPhi:20,nPol:10,matIdx:b,role:2,bodyId:10,flags:2,tempK:480,evalSurface:(a,o,s)=>{let c=e+i*Math.cos(r*a),l=i*Math.sin(r*a),u=.5*r*a,d=(t*1.18+s*.11)*(.72+.14*Math.cos(2*o)),f=(t*1.18+s*.11)*n*.65,p=d*Math.cos(o),m=f*Math.sin(o),h=p*Math.cos(u)-m*Math.sin(u),g=p*Math.sin(u)+m*Math.cos(u),_=c+h,v=l+g;return{x:_*Math.cos(a),y:v,z:_*Math.sin(a),isSupport:g<-t*.9&&Math.abs(Math.sin(a*2.5))<.35}}}),fe({nPhi:12,nPol:2,wrapPol:!1,anchorBottom:!0,matIdx:S,role:3,bodyId:20,flags:0,tempK:760,evalSurface:(a,o,s)=>{let c=o/(Math.PI*2)-.5,l=e+i*Math.cos(r*a),u=i*Math.sin(r*a),d=Math.max(.55,l+c*t*.52),f=u-t*n*.72+Math.abs(c)*t*.12-s*.025,p=Math.cos(a),m=s===1&&c<-.35,h=Math.abs(p)>.96?6:Math.abs(p)<.08?3:2;return{x:d*p,y:f,z:d*Math.sin(a),isSupport:m,bcMask:h}}})}else if(i===`accelerator`){me=2;let e=Number(a.ringR)||8.2,t=Number(a.pipeR)||.72;he=-t*3.5,ge=[1.9,1.9,20,320],_e=1,fe({nPhi:16,nPol:12,matIdx:b,role:0,bodyId:0,flags:4,tempK:1.9,evalSurface:(n,r,i)=>{let a=t*.85+i*.24,o=e+a*Math.cos(r),s=a*Math.sin(r);return{x:o*Math.cos(n),y:s,z:o*Math.sin(n),isSupport:Math.sin(r)<-.82&&Math.abs(Math.sin(n*4))<.35}}});for(let n=0;n<2;n+=1)z({center:[0,0,(n===0?1:-1)*e],axis:`x`,length:2.2,rOut:t*.65,wallT:.028,nA:4,nT:12,matIdx:C,role:1,bodyId:10+n,flags:0,tempK:1.9,bcMode:`vessel-symmetric`});fe({nPhi:12,nPol:8,matIdx:v,role:2,bodyId:20,flags:0,tempK:20,evalSurface:(n,r,i)=>{let a=t*.56+i*.012,o=e+a*Math.cos(r),s=a*Math.sin(r);return{x:o*Math.cos(n),y:s,z:o*Math.sin(n),isSupport:Math.sin(r)<-.8&&Math.abs(Math.sin(n*3))<.4}}});let n=8/12*Math.PI*2;for(let r=0;r<2;r+=1){let i=n+(r===0?-.07:.07);z({center:[e*Math.cos(i),0,e*Math.sin(i)],axis:`z`,yawRad:-i,length:.92,rOut:t*.48,wallT:.028,nA:3,nT:8,matIdx:S,role:3,bodyId:24+r,flags:0,tempK:320,bcMode:`base-fixed`})}}else if(i===`rbmk`){me=4,he=-.35,ge=[620,740,920,560],_e=1,ve=[O,2.55+k,A];let e=[.4,1.97,3.54,5.11];for(let t=0;t<e.length;t+=1){let n=e[t],r=t%2==0?.55:1.45;z({center:[r*Math.cos(n),2.55,r*Math.sin(n)],axis:`y`,length:4.4,rOut:.044,wallT:.004,nA:4,nT:8,nR:1,matIdx:w,role:0,bodyId:t,flags:18,tempK:620,bcMode:`vessel-symmetric`})}z({center:[0,2.55,0],axis:`y`,length:4.4,rOut:2.85,wallT:.28,nA:4,nT:16,matIdx:E,role:1,bodyId:10,flags:0,tempK:740,bcMode:`base-fixed`});for(let e=0;e<2;e+=1){let t=e*Math.PI+1.1;z({center:[1.15*Math.cos(t),2.55,1.15*Math.sin(t)],axis:`y`,length:3.8,rOut:.13,wallT:.055,nA:4,nT:8,matIdx:T,role:2,bodyId:20+e,flags:0,tempK:920,bcMode:`both-ends-axial`})}for(let e=0;e<2;e+=1)z({center:[e===0?-6:6,7.35,0],axis:`z`,length:4.8,rOut:1.32,wallT:.11,nA:4,nT:12,nR:2,matIdx:b,role:3,bodyId:30+e,flags:2,tempK:560,bcMode:`vessel-symmetric`})}else if(i===`msr`)me=3,he=-6.8,ge=[910,925,610,360],_e=1,ve=[O,.42+k,A],z({center:[0,.42,0],axis:`y`,length:4.7,rOut:2.55,wallT:.075,nA:5,nT:16,nR:2,matIdx:D,role:0,bodyId:0,flags:2,tempK:910,bcMode:`vessel-symmetric`}),z({center:[0,.3,0],axis:`y`,length:3.8,rOut:1.85,wallT:.24,nA:4,nT:12,matIdx:E,role:1,bodyId:10,flags:0,tempK:925,bcMode:`base-fixed`}),z({center:[0,-2.87,0],axis:`y`,length:.014,rOut:.48,wallT:.48,nA:1,nT:12,nR:1,matIdx:ee,role:2,bodyId:20,flags:8,tempK:610,bcMode:`plug-collar`,isSolidPlug:!0}),z({center:[0,-5.25,0],axis:`y`,length:2,rOut:4.02,wallT:.12,nA:3,nT:16,matIdx:v,role:3,bodyId:30,flags:0,tempK:360,bcMode:`base-fixed`});else{me=5,he=0,ge=[485,560,520,320],_e=0,ve=[.55+O,3.05+k,A],z({center:[.55,3.05,0],axis:`x`,length:5.4,rOut:.94,wallT:.022,nA:6,nT:16,nR:1,matIdx:x,role:0,bodyId:0,flags:2,tempK:485,bcMode:`vessel-symmetric`}),z({center:[-3.55,2.68,0],axis:`x`,length:2.76,rOut:.86,wallT:.016,nA:5,nT:12,matIdx:v,role:1,bodyId:10,flags:2,tempK:560,bcMode:`vessel-symmetric`});for(let e=0;e<2;e+=1)z({center:[.56,2.78+(e-.5)*.42,0],axis:`x`,length:5.36,rOut:.11,wallT:.012,nA:4,nT:8,matIdx:x,role:2,bodyId:20+e,flags:0,tempK:520,bcMode:`vessel-symmetric`})}let B=j.length,V=M.length,ye=N.length,be=new Float32Array(B),xe=new Uint32Array(Math.max(1,V)*4),H=new Uint32Array(Math.max(1,V)*4),U=new Float32Array(Math.max(1,V)*12),W=new Float32Array(Math.max(1,V)*8),G=new Float32Array(Math.max(1,V)*8),K=new Float32Array(V),q=Array.from({length:B},()=>[]),J=Array.from({length:B},()=>[]),Se=[0,0,0,0],Ce=0;for(let e=0;e<V;e+=1){let t=M[e],[n,r,i,a]=t.n,o=j[n],s=j[r],c=j[i],l=j[a],u=oe([s.x-o.x,s.y-o.y,s.z-o.z],[c.x-o.x,c.y-o.y,c.z-o.z],[l.x-o.x,l.y-o.y,l.z-o.z]),d=u?Math.max(1e-9,Math.abs(u.det)/6):1e-6,m=d*f(t.matIdx);K[e]=m,Ce+=m;for(let n=0;n<4;n+=1)be[t.n[n]]+=.25*m,q[t.n[n]].push(e<<2|n);let{lam:h,mu:g}=p(t.matIdx);xe[e*4+0]=n,xe[e*4+1]=r,xe[e*4+2]=i,xe[e*4+3]=a,H[e*4+0]=t.matIdx,H[e*4+1]=t.role,H[e*4+2]=t.flags,H[e*4+3]=t.bodyId,t.role<4&&(Se[t.role]+=1);let _=e*12,v=u?u.row0:[0,0,0],y=u?u.row1:[0,0,0],b=u?u.row2:[0,0,0];U[_+0]=v[0],U[_+1]=v[1],U[_+2]=v[2],U[_+3]=d,U[_+4]=y[0],U[_+5]=y[1],U[_+6]=y[2],U[_+7]=h,U[_+8]=b[0],U[_+9]=b[1],U[_+10]=b[2],U[_+11]=g;let x=e*8;W[x+0]=t.tempK,W[x+1]=0,W[x+2]=0,W[x+3]=0,W[x+4]=ne.SOLID,W[x+5]=0,W[x+6]=0,W[x+7]=0;let S=.25*(o.x+s.x+c.x+l.x),C=.25*(o.y+s.y+c.y+l.y),w=.25*(o.z+s.z+c.z+l.z),T=Math.max(.04,Math.cbrt(3*d/(4*Math.PI)));G[x+0]=S,G[x+1]=C,G[x+2]=w,G[x+3]=T,G[x+4]=0,G[x+5]=0,G[x+6]=0,G[x+7]=m}let Y=5e7,we=new Uint32Array(Math.max(1,V)*4),Te=new Float32Array(Math.max(1,V)*4);for(let e=0;e<V;e+=1){let t=Math.max(1,Math.min(35e8,Math.round(K[e]*1e6)));we[e*4+0]=t,we[e*4+1]=0,we[e*4+2]=Y,we[e*4+3]=t,Te[e*4+0]=(t>>>16)*65536,Te[e*4+1]=t&65535,Te[e*4+2]=(Y>>>16)*65536,Te[e*4+3]=61568}let Ee=le(Te),De=new Uint32Array(Math.max(1,ye)*4),Oe=new Float32Array(Math.max(1,ye)*4),ke=new Uint32Array(Math.max(1,ye));for(let e=0;e<ye;e+=1){let t=N[e];J[t.i0].push(e),J[t.i1].push(e),J[t.i2].push(e),De[e*4+0]=t.i0,De[e*4+1]=t.i1,De[e*4+2]=t.i2,De[e*4+3]=t.faceTag&15|(t.role&15)<<4|(t.matIdx&63)<<8,Oe[e*4+0]=t.nx,Oe[e*4+1]=t.ny,Oe[e*4+2]=t.nz,Oe[e*4+3]=t.area,ke[e]=t.parentTet}let Ae=new Uint32Array(B+1),je=0;for(let e=0;e<B;e+=1)Ae[e]=je,je+=q[e].length;Ae[B]=je;let Me=new Uint32Array(Math.max(1,je));for(let e=0;e<B;e+=1){let t=Ae[e],n=q[e];for(let e=0;e<n.length;e+=1)Me[t+e]=n[e]}let Ne=new Uint32Array(B+1),Pe=0;for(let e=0;e<B;e+=1)Ne[e]=Pe,Pe+=J[e].length;Ne[B]=Pe;let Fe=new Uint32Array(Math.max(1,Pe));for(let e=0;e<B;e+=1){let t=Ne[e],n=J[e];for(let e=0;e<n.length;e+=1)Fe[t+e]=n[e]}let X=new Float32Array(Math.max(1,B)*16);for(let e=0;e<B;e+=1){let t=j[e],n=e*16;X[n+0]=t.x,X[n+1]=t.y,X[n+2]=t.z,X[n+3]=Math.max(.001,be[e]),X[n+4]=0,X[n+5]=0,X[n+6]=0,X[n+7]=t.tempK,X[n+8]=t.bcMask,X[n+9]=0,X[n+10]=t.tRefK,X[n+11]=t.cpRef,X[n+12]=0,X[n+13]=t.tMeltK,X[n+14]=t.dhFusJKg,X[n+15]=t.eps0}let Ie=new Float32Array(V*16),Le=new Uint32Array(Ie.buffer);for(let e=0;e<V;e+=1){let t=e*16;Ie[t+0]=G[e*8+0],Ie[t+1]=G[e*8+1],Ie[t+2]=G[e*8+2],Ie[t+3]=G[e*8+3],Le[t+12]=H[e*4+0],Le[t+13]=H[e*4+1],Le[t+14]=H[e*4+2],Le[t+15]=H[e*4+3]}return Object.freeze({schema:te,facility:i,facilityMode:me,matTable:l,nodeCount:B,tetCount:V,triCount:ye,cellCount:V,nodeInitBuf:X,tetIdxBuf:xe,tetMetaBuf:H,tetRestBuf:U,tetStateInit:W,tetDebrisInit:G,tetPhaseMassInit:we,steamReservoirQuantaPerTet:Y,triIdxBuf:De,triGeomBuf:Oe,triTetBuf:ke,nodeTetOff:Ae,nodeTetList:Me,nodeTriOff:Ne,nodeTriList:Fe,roleTetCounts:Se,totalMassKg:Ce,exactInitialMassWords:Ee,floorY:he+k,nominalTempsK:ge,primaryAxis:_e,primaryCenter:ve,bodyCentersF32:F,worldOffset:[O,k,A],idxZr:w,restF32:Ie,restU32:Le})}function de(e,t,{strideFloats:n=8,roleMap:r=null,strictRole:i=!1,maxDistM:a=0}={}){let o=Math.floor(e.length/n),s=new Uint32Array(o),c=t.tetCount,l=t.restF32,u=t.restU32,d=a>0?a*a:1/0;for(let t=0;t<o;t+=1){let a=t*n,o=e[a+0],f=e[a+1],p=e[a+2],m=Math.round(e[a+6]||0),h=m>=16?m%16:m,g=r?r[h]??-1:-1;if(i&&g<0){s[t]=4294967295;continue}let _=4294967295,v=1/0,y=1/0;for(let e=0;e<c;e+=1){if(i&&g>=0&&u[e*16+13]!==g)continue;let t=e*16,n=o-l[t+0],r=f-l[t+1],a=p-l[t+2],s=n*n+r*r+a*a,c=s;g>=0&&u[t+13]!==g&&(c+=12),c<v&&(v=c,y=s,_=e)}s[t]=_!==4294967295&&y<=d?_:4294967295}return s}var L=`
const STEFAN_BOLTZMANN: f32 = 5.670374e-8;

struct VolUniforms {
  // x = node_count, y = tet_count, z = tri_count, w = node_wgs
  counts: vec4<u32>,
  // x = dt_s, y = floor_y, z = gravity_y, w = axis_id_f32 (0=x, 1=y, 2=z)
  step_p: vec4<f32>,
  // xyz = primary_center, w = gpu_coupled_mode (1 = preserve GPU ext_load_buf, 0 = apply uniform defaults)
  geom: vec4<f32>,
  // Per-role boundary ambient/sink temperature [K] (roles 0..3)
  role_sink_t: vec4<f32>,
  // Per-role boundary heat transfer coefficient h [W/(m^2 K)] (roles 0..3)
  role_h_conv: vec4<f32>,
  // Per-role default volumetric heat [MW/m^3] (used ONLY when gpu_coupled_mode == 0!)
  role_heat_mw: vec4<f32>,
  // Per-role default internal pressure traction [Pa] (used ONLY when gpu_coupled_mode == 0!)
  role_press_pa: vec4<f32>,
  // x = default_lorentz_pa, y = default_b_field_t, z = default_oxidizer_01, w = refreeze_cool_gain
  aux_loads: vec4<f32>,
  // Role rest tet counts [0..3] for exact intact fraction reduction
  role_counts: vec4<f32>,
  // Per-body local cylinder axis centers [cx, cy, cz, axis_id (0=x, 1=y, 2=z)] for exact multi-vessel hoop projection!
  body_centers: array<vec4<f32>, 32>,
};

struct FeaNode {
  rest_m: vec4<f32>,     // xyz = rest world pos (m), w = nodal mass (kg)
  disp_t: vec4<f32>,     // xyz = displacement u (m), w = nodal temperature T (K)
  bc_aux: vec4<f32>,     // x = static bc_mask_f32, y = q_cond_w, z = t_ref_k, w = cp_ref_j_kgk
  h_mat:  vec4<f32>,     // x = exact latent melt_frac [0..1], y = t_melt (K), z = dh_fus (J/kg), w = live A3 eps_rad
};

struct PcgNode {
  rhs_b: vec4<f32>,
  res_r: vec4<f32>,
  pre_z: vec4<f32>,
  dir_p: vec4<f32>,
  ap_q:  vec4<f32>,
  minv0: vec4<f32>,
  minv1: vec4<f32>,
  minv2: vec4<f32>,
  u_prev_k: vec4<f32>,   // xyz = u^{n}, w = Galerkin thermal conduction diagonal k_cond_diag [W/K]
  vel_n:    vec4<f32>,   // xyz = Newmark-beta nodal velocity v^{n} (m/s), w = a0 * m_i inertial stiffness
  acc_n:    vec4<f32>,   // xyz = Newmark-beta nodal accel a^{n} (m/s^2), w = 0
};

struct TetRest {
  r0_v: vec4<f32>,       // xyz = grad N1, w = rest volume V_e
  r1_p: vec4<f32>,       // xyz = grad N2, w = LIVE softened lam_eff (Pa)!
  r2_p: vec4<f32>,       // xyz = grad N3, w = LIVE softened mu_eff (Pa)!
};

struct TetProps {
  thermo: vec4<f32>,     // x = alpha_l (1/K), y = cp (J/kgK), z = k_th (W/mK), w = yield_eff (MPa)
  phase_kin: vec4<f32>,  // x = t_melt (K), y = dh_fus (J/kg), z = rho (kg/m3), w = k_arr (1/s)
};

struct TetState {
  s0: vec4<f32>,         // x = temp_k, y = melt_h (0..1), z = damage (0..1), w = oxide_f (0..1)
  s1: vec4<f32>,         // x = regime (0/1/2), y = von_mises_mpa, z = hoop_mpa, w = strain_norm
};

struct TetDebris {
  pos_rad: vec4<f32>,    // xyz = live centroid / debris world pos (m), w = equivalent radius (m)
  vel_mass: vec4<f32>,   // xyz = velocity (m/s), w = exact tet mass (kg)
};

struct TetPlast {
  p0: vec4<f32>,         // [ep_xx, ep_yy, j_det, eps_p_eq]   (traceless J2: ep_zz = -(ep_xx + ep_yy))
  p1: vec4<f32>,         // [ep_xy, ep_xz, ep_yz, q_plast_mw] (shear comps + Taylor-Quinney heating [MW/m^3])
};

fn corner_grad(tr: TetRest, corner: u32) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  if (corner == 1u) { return g1; }
  if (corner == 2u) { return g2; }
  if (corner == 3u) { return g3; }
  return -(g1 + g2 + g3);
}

fn mask_bc(v: vec3<f32>, bcm: u32) -> vec3<f32> {
  return vec3<f32>(
    select(v.x, 0.0, (bcm & 1u) != 0u),
    select(v.y, 0.0, (bcm & 2u) != 0u),
    select(v.z, 0.0, (bcm & 4u) != 0u)
  );
}

fn apply_block_minv(pn: PcgNode, v: vec3<f32>) -> vec3<f32> {
  return vec3<f32>(
    dot(pn.minv0.xyz, v),
    dot(pn.minv1.xyz, v),
    dot(pn.minv2.xyz, v)
  );
}

// Exact 3D linear tetrahedral stiffness action with per-tet LIVE A3 & crack-softened (lam_eff, mu_eff)!
fn eval_tet_stiff_corner_live(
  v0: vec3<f32>, v1: vec3<f32>, v2: vec3<f32>, v3: vec3<f32>,
  tr: TetRest, corner: u32
) -> vec3<f32> {
  let lam = tr.r1_p.w;
  let mu = tr.r2_p.w;
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  let dv1 = v1 - v0;
  let dv2 = v2 - v0;
  let dv3 = v3 - v0;
  let h0 = dv1.x * g1 + dv2.x * g2 + dv3.x * g3;
  let h1 = dv1.y * g1 + dv2.y * g2 + dv3.y * g3;
  let h2 = dv1.z * g1 + dv2.z * g2 + dv3.z * g3;
  let exx = h0.x;
  let eyy = h1.y;
  let ezz = h2.z;
  let exy = 0.5 * (h0.y + h1.x);
  let exz = 0.5 * (h0.z + h2.x);
  let eyz = 0.5 * (h1.z + h2.y);
  let tr_e = exx + eyy + ezz;
  let sxx = lam * tr_e + 2.0 * mu * exx;
  let syy = lam * tr_e + 2.0 * mu * eyy;
  let szz = lam * tr_e + 2.0 * mu * ezz;
  let sxy = 2.0 * mu * exy;
  let sxz = 2.0 * mu * exz;
  let syz = 2.0 * mu * eyz;
  let ga = corner_grad(tr, corner);
  let vol = tr.r0_v.w;
  return vol * vec3<f32>(
    sxx * ga.x + sxy * ga.y + sxz * ga.z,
    sxy * ga.x + syy * ga.y + syz * ga.z,
    sxz * ga.x + syz * ga.y + szz * ga.z
  );
}

fn vol_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn role_vec4_get(v: vec4<f32>, role: u32) -> f32 {
  if (role == 0u) { return v.x; }
  if (role == 1u) { return v.y; }
  if (role == 2u) { return v.z; }
  return v.w;
}
`,R=`
${L}

struct UniA3Member {
  x_state: vec4<f32>, // [T_K, log10_P_Pa, B_tesla, unused]
  ids: vec4<f32>,     // [bitcast<f32>(region_id), bitcast<f32>(mat_id), stress_ratio_01, unused]
};

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(3) var<storage, read_write> tet_ext_load: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> a3_members: array<UniA3Member>;

@compute @workgroup_size(64)
fn pack_tet_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.y) { return; }
  let tmeta = tet_meta[e];
  let mat_id = tmeta.x;
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let body_id = tmeta.w;
  let st = tet_state[e];

  // When running standalone (gpu_coupled_mode < 0.5), seed uniform default external loads;
  // when GPU-coupled (gpu_coupled_mode > 0.5), preserve live GPU-deposited ext_load!
  var ext = tet_ext_load[e];
  if (u.geom.w < 0.5) {
    let q_def = role_vec4_get(u.role_heat_mw, role);
    let p_def = select(0.0, role_vec4_get(u.role_press_pa, role), (flags & 2u) != 0u);
    let l_def = select(0.0, u.aux_loads.x, (flags & 4u) != 0u);
    let ox_def = select(0.0, u.aux_loads.z, (flags & 16u) != 0u);
    ext = vec4<f32>(q_def, p_def, l_def, ox_def);
    tet_ext_load[e] = ext;
  }

  let b_loc = select(
    max(0.0, u.aux_loads.y),
    sqrt(max(0.0, ext.z) * 2.5132741e-6),
    u.geom.w > 0.5 && ext.z > 0.0
  );
  let p_tot = max(1.013e5, ext.y + ext.z);
  let log10_p = log(p_tot) * 0.4342945;
  // Partition tetrahedra into 16 coherent A3 spatial-role regions (4 subzones per role)
  let reg_id = min(15u, role * 4u + (body_id & 3u));
  a3_members[e] = UniA3Member(
    vec4<f32>(clamp(st.s0.x, 1.8, 6500.0), clamp(log10_p, 4.0, 10.5), b_loc, 0.0),
    vec4<f32>(bitcast<f32>(reg_id), bitcast<f32>(mat_id), clamp(st.s1.w, 0.0, 2.0), 0.0)
  );
}
`,z=`
${L}

struct UniversalMatRow {
  m0: vec4<f32>, // [rhoS, rhoL, K_GPa, G_GPa]
  m1: vec4<f32>, // [yieldMPa, meltK, boilK, cp]
  m2: vec4<f32>, // [kTh, dhFusKJ, thetaD, grunG]
  m3: vec4<f32>, // [viscL, sigma300, rrr, tc0]
  m4: vec4<f32>, // [bc2, jc0MAM2, tCurie, muR0]
  m5: vec4<f32>, // [eps0, actTempK, molarMass, matClass]
  m6: vec4<f32>, // [sigA, sigF, sigS, dhVapKJ]
};

struct UniversalPropPack {
  mech: vec4<f32>,   // [K_GPa, G_GPa, sigma_y_MPa, log10_visc]
  thermo: vec4<f32>, // [cp_J_kgK, k_th_W_mK, alpha_V_1e6, h_kJ_kg]
  em: vec4<f32>,     // [log10_sigma_S_m, J_c_MA_m2, mu_r, eps]
  react: vec4<f32>,  // [log10_k_arr, Sigma_a, Sigma_f, Sigma_s]
};

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> mat_rows: array<UniversalMatRow>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> a3_props: array<UniversalPropPack>;
@group(0) @binding(4) var<storage, read_write> tet_rest: array<TetRest>;
@group(0) @binding(5) var<storage, read_write> tet_props: array<TetProps>;
@group(0) @binding(6) var<storage, read_write> tet_state: array<TetState>;
@group(0) @binding(7) var<storage, read_write> tet_ext_load: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read_write> tet_phase_mass: array<vec4<u32>>; // [q_solid_mg, q_h2_mg, q_steam_rem_mg, q_solid_rest_mg]

@compute @workgroup_size(64)
fn apply_a3_props_and_ox(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.y) { return; }
  let tmeta = tet_meta[e];
  let mat_id = min(max(1u, arrayLength(&mat_rows)) - 1u, tmeta.x);
  let flags = tmeta.z;
  let mat = mat_rows[mat_id];
  let ap = a3_props[e];
  var st = tet_state[e];
  var ext = tet_ext_load[e];

  let dt = clamp(u.step_p.x, 1e-4, 0.25);
  let temp_k = st.s0.x;
  let melt_h = clamp(st.s0.y, 0.0, 1.0);
  let damage = clamp(st.s0.z, 0.0, 1.0);
  var ox = clamp(st.s0.w, 0.0, 1.0);
  let regime = i32(round(st.s1.x));

  // Real Baker-Just parabolic Arrhenius Zr + 2 H2O -> ZrO2 + 2 H2 driven directly by LIVE Stage 1 A3 ap.react.x!
  // Mutates live per-phase integer-milligram mass ledger cumulatively (q_solid += dq_o, q_h2 += dq_h2, q_steam -= dq_o + dq_h2)!
  let is_zr_ox = (flags & 16u) != 0u;
  var q_ox_mw = 0.0;
  if (is_zr_ox && ext.w > 0.05) {
    let arr_fac = pow(10.0, clamp(ap.react.x, -38.0, 0.0));
    let k_bj = 2.4e4 * arr_fac;
    let d_ox_cand = min(0.25, (k_bj / max(0.05, ox + 0.05)) * dt * ext.w);
    let d_ox = min(d_ox_cand, max(0.0, 1.0 - ox));
    if (d_ox > 1e-10) {
      let next_ox = clamp(ox + d_ox, 0.0, 1.0);
      var pm = tet_phase_mass[e];
      let m_rest_mg = f32(pm.w);
      let target_o = u32(round(next_ox * 0.03 * m_rest_mg * (31.998 / 91.224)));
      let target_h2 = u32(round(next_ox * 0.03 * m_rest_mg * (4.03176 / 91.224)));
      let cur_o = select(0u, pm.x - pm.w, pm.x >= pm.w);
      let dq_o = select(0u, target_o - cur_o, target_o > cur_o);
      let dq_h2 = select(0u, target_h2 - pm.y, target_h2 > pm.y);
      let dq_steam = dq_o + dq_h2;
      if (pm.z >= dq_steam) {
        ox = next_ox;
        if (dq_steam > 0u) {
          pm.x = pm.x + dq_o;
          pm.y = pm.y + dq_h2;
          pm.z = pm.z - dq_steam;
          tet_phase_mass[e] = pm;
        }
        // Exothermic oxidation heat (6.5 MJ/kg Zr * 3% outer cladding skin mass) stored per-substep in tet_props.phase_kin.w!
        q_ox_mw = (d_ox / dt) * 0.03 * 6.5e6 * mat.m0.x * 1e-6;
        st.s0.w = ox;
        tet_state[e] = st;
      }
    }
  }
  if (regime > 0) {
    // Detached melted/fractured tetrahedra carry zero surface pressure traction!
    tet_ext_load[e] = vec4<f32>(ext.x, 0.0, 0.0, ext.w);
  }

  // Extract LIVE Stage 1 A3 material moduli & thermo-mechanical/optical parameters (strict fail-safe floor!)
  let k_gpa = max(2.0, ap.mech.x);
  let g_gpa = max(1.0, ap.mech.y);
  let yield_base = max(12.0, ap.mech.z);
  let yield_eff = max(12.0, yield_base * (1.0 - 0.55 * ox));

  let cp_j = max(120.0, ap.thermo.x);
  let k_th = max(0.5, ap.thermo.y);
  let alpha_l = clamp(ap.thermo.z * 1e-6 / 3.0, 1e-7, 8e-5);
  let t_melt = max(350.0, mat.m1.y);
  let dh_fus = max(5.0e4, mat.m2.y * 1000.0);
  let eps_a3 = clamp(ap.em.w, 0.02, 0.98);

  // Progressive Lemaitre continuum damage softening: intact -> (1-d)^2, detached/melted -> EXACT 0.0 stiffness!
  // Zero ghost spring forces across cracks/holes & zero 10^5 ill-conditioning in global PCG!
  let intact_f = (1.0 - damage) * (1.0 - damage) * (1.0 - 0.98 * melt_h);
  let stiff_mult = select(0.0, max(1e-3, intact_f), regime == 0);
  let lam_pa = select(0.0, max(1e5, (k_gpa - (2.0 / 3.0) * g_gpa) * 1.0e9 * stiff_mult), regime == 0);
  let mu_pa = select(0.0, max(1e5, g_gpa * 1.0e9 * stiff_mult), regime == 0);

  tet_rest[e].r1_p.w = lam_pa;
  tet_rest[e].r2_p.w = mu_pa;
  tet_props[e] = TetProps(
    vec4<f32>(alpha_l, cp_j, k_th, yield_eff),
    vec4<f32>(t_melt, dh_fus, eps_a3, q_ox_mw)
  );
}
`,fe=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> tet_props: array<TetProps>;
@group(0) @binding(5) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(6) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(7) var<storage, read_write> pcg: array<PcgNode>;

fn invert_sym3_bc(kxx: f32, kxy: f32, kxz: f32, kyy: f32, kyz: f32, kzz: f32, bcm: u32) -> mat3x3<f32> {
  let fx = (bcm & 1u) != 0u;
  let fy = (bcm & 2u) != 0u;
  let fz = (bcm & 4u) != 0u;
  let a00 = select(max(1e3, kxx), 1.0, fx);
  let a11 = select(max(1e3, kyy), 1.0, fy);
  let a22 = select(max(1e3, kzz), 1.0, fz);
  let a01 = select(kxy, 0.0, fx || fy);
  let a02 = select(kxz, 0.0, fx || fz);
  let a12 = select(kyz, 0.0, fy || fz);

  // Scale-normalize by max diagonal so thin-shell K_ii ~ 1e13 N/m never overflows f32 det ~ K^3 > 3.4e38!
  let s_norm = max(1.0, max(a00, max(a11, a22)));
  let inv_s = 1.0 / s_norm;
  let m00 = a00 * inv_s;
  let m11 = a11 * inv_s;
  let m22 = a22 * inv_s;
  let m01 = a01 * inv_s;
  let m02 = a02 * inv_s;
  let m12 = a12 * inv_s;

  let b01 = m22 * m11 - m12 * m12;
  let b11 = -m22 * m01 + m12 * m02;
  let b21 = m12 * m01 - m11 * m02;
  let det = m00 * b01 + m01 * b11 + m02 * b21;
  if (abs(det) < 1e-12) {
    return mat3x3<f32>(
      vec3<f32>(select(1.0 / a00, 0.0, fx), 0.0, 0.0),
      vec3<f32>(0.0, select(1.0 / a11, 0.0, fy), 0.0),
      vec3<f32>(0.0, 0.0, select(1.0 / a22, 0.0, fz))
    );
  }
  let inv = inv_s / det;
  let r0 = vec3<f32>(
    select(b01 * inv, 0.0, fx),
    select((-m22 * m01 + m02 * m12) * inv, 0.0, fx || fy),
    select((m12 * m01 - m02 * m11) * inv, 0.0, fx || fz)
  );
  let r1 = vec3<f32>(
    r0.y,
    select((m22 * m00 - m02 * m02) * inv, 0.0, fy),
    select((-m12 * m00 + m02 * m01) * inv, 0.0, fy || fz)
  );
  let r2 = vec3<f32>(
    r0.z,
    r1.z,
    select((m11 * m00 - m01 * m01) * inv, 0.0, fz)
  );
  return mat3x3<f32>(r0, r1, r2);
}

@compute @workgroup_size(64)
fn vol_step_thermal_and_tet_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  let nd = nodes[i];
  let bcm = u32(round(nd.bc_aux.x));
  let off0 = node_tet_off[i];
  let off1 = node_tet_off[i + 1u];

  var q_cond = 0.0;
  var k_cond_diag = 0.0;
  var f_therm = vec3<f32>(0.0);
  var kxx = 0.0; var kxy = 0.0; var kxz = 0.0;
  var kyy = 0.0; var kyz = 0.0; var kzz = 0.0;
  var cp_sum = 0.0;
  var eps_sum = 0.0;
  var w_sum = 0.0;
  var has_intact = false;

  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let packed = node_tet_list[ptr];
    let e = packed >> 2u;
    let corner = packed & 3u;
    let idx = tet_idx[e];
    let tr = tet_rest[e];
    let pr = tet_props[e];
    let vol = tr.r0_v.w;
    let lam = tr.r1_p.w;
    let mu = tr.r2_p.w;
    let ga = corner_grad(tr, corner);
    if (mu > 5.0e6) { has_intact = true; }

    let t0 = nodes[idx.x].disp_t.w;
    let t1 = nodes[idx.y].disp_t.w;
    let t2 = nodes[idx.z].disp_t.w;
    let t3 = nodes[idx.w].disp_t.w;

    // 3D Galerkin Fourier conduction + exact diagonal conductivity matrix entry for CFL semi-implicit stabilization!
    let intact_k = select(0.0, 1.0, mu > 5.0e6);
    let g2 = dot(ga, ga);
    let grad_t = (t1 - t0) * tr.r0_v.xyz + (t2 - t0) * tr.r1_p.xyz + (t3 - t0) * tr.r2_p.xyz;
    q_cond = q_cond - vol * pr.thermo.z * intact_k * dot(grad_t, ga);
    k_cond_diag = k_cond_diag + vol * pr.thermo.z * intact_k * g2;

    // Exact 3D Grüneisen thermal expansion load: f_th_a = +V * (3 lam + 2 mu) * alpha_l * (T_e - T_ref) * grad N_a
    let t_elem = 0.25 * (t0 + t1 + t2 + t3);
    let t_ref = nd.bc_aux.z;
    let sig_th = (3.0 * lam + 2.0 * mu) * pr.thermo.x * (t_elem - t_ref);
    f_therm = f_therm + (vol * sig_th) * ga;

    // Live exact 3x3 diagonal stiffness block K_ii = sum_e V * [(lam + mu)(ga x ga) + mu |ga|^2 I]
    let lm = lam + mu;
    kxx = kxx + vol * (lm * ga.x * ga.x + mu * g2);
    kxy = kxy + vol * (lm * ga.x * ga.y);
    kxz = kxz + vol * (lm * ga.x * ga.z);
    kyy = kyy + vol * (lm * ga.y * ga.y + mu * g2);
    kyz = kyz + vol * (lm * ga.y * ga.z);
    kzz = kzz + vol * (lm * ga.z * ga.z + mu * g2);

    cp_sum = cp_sum + pr.thermo.y * vol;
    eps_sum = eps_sum + pr.phase_kin.z * vol;
    w_sum = w_sum + vol;
  }

  // Implicit Newmark-beta dynamic inertia (gamma = 0.60, beta = 0.3025 HHT-damped unconditionally stable!):
  // Solves (K + a0 * M) * u^{n+1} = f_ext + M * (a0*u^n + a1*v^n + a2*a^n), recovering exact K*u = f at steady state!
  let dt = clamp(u.step_p.x, 1e-4, 0.25);
  let nm_beta = 0.3025;
  let a0 = 1.0 / (nm_beta * dt * dt);
  let a1 = 1.0 / (nm_beta * dt);
  let a2 = (1.0 / (2.0 * nm_beta)) - 1.0;
  let mass_n = max(1e-3, nd.rest_m.w);
  let m_a0 = select(0.0, mass_n * a0, has_intact);
  kxx = kxx + m_a0;
  kyy = kyy + m_a0;
  kzz = kzz + m_a0;

  // Cleanly Dirichlet-decouple fully detached/melted nodes inside PCG (preserves exact linear CG r = b - A*x!)
  let eff_bcm = select(7u, bcm, has_intact);
  let minv = invert_sym3_bc(kxx, kxy, kxz, kyy, kyz, kzz, eff_bcm);
  pcg[i].minv0 = vec4<f32>(minv[0], 0.0);
  pcg[i].minv1 = vec4<f32>(minv[1], 0.0);
  pcg[i].minv2 = vec4<f32>(minv[2], 0.0);

  // CFL-stabilized semi-implicit Galerkin Fourier conduction (1 / (1 + alpha_cond), ZERO arbitrary dq clamp!)
  let cp_eff = select(max(120.0, nd.bc_aux.w), max(120.0, cp_sum / w_sum), w_sum > 1e-12);
  let alpha_cond = (k_cond_diag * dt) / (mass_n * cp_eff);
  nodes[i].bc_aux.y = q_cond / (1.0 + alpha_cond);
  if (w_sum > 1e-12) {
    nodes[i].bc_aux.w = cp_eff;
    nodes[i].h_mat.w = clamp(eps_sum / w_sum, 0.02, 0.98);
  }
  var u_cur = nd.disp_t.xyz;
  if (!has_intact) {
    u_cur = vec3<f32>(0.0);
    nodes[i].disp_t.x = 0.0;
    nodes[i].disp_t.y = 0.0;
    nodes[i].disp_t.z = 0.0;
    pcg[i].vel_n = vec4<f32>(0.0);
    pcg[i].acc_n = vec4<f32>(0.0);
  }
  pcg[i].u_prev_k = vec4<f32>(u_cur, k_cond_diag);
  pcg[i].vel_n.w = m_a0;
  let f_inert = select(
    vec3<f32>(0.0),
    mass_n * (a0 * u_cur + a1 * pcg[i].vel_n.xyz + a2 * pcg[i].acc_n.xyz),
    has_intact
  );
  // Real 3D gravitational body force + thermal expansion + Newmark-beta dynamic inertia RHS!
  let f_grav = vec3<f32>(0.0, nd.rest_m.w * u.step_p.z, 0.0);
  pcg[i].rhs_b = vec4<f32>(mask_bc(f_therm + f_grav + f_inert, eff_bcm), f32(eff_bcm));
}
`,pe=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(3) var<storage, read> tet_ext_load: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> tet_props: array<TetProps>;
@group(0) @binding(5) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(6) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(7) var<storage, read> tet_plast: array<TetPlast>;

@compute @workgroup_size(64)
fn vol_add_tet_heat_sources(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }
  let off0 = node_tet_off[i];
  let off1 = node_tet_off[i + 1u];
  var q_vol = 0.0;
  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let e = node_tet_list[ptr] >> 2u;
    let vol = tet_rest[e].r0_v.w;
    let ext = tet_ext_load[e];
    let q_ox_mw = tet_props[e].phase_kin.w;
    let q_plast_mw = max(0.0, tet_plast[e].p1.w);
    // Volumetric heat deposition + Baker-Just oxidation + Taylor-Quinney plastic dissipation [MW/m^3 -> W]!
    q_vol = q_vol + ((ext.x + q_ox_mw + q_plast_mw) * 1.0e6) * (0.25 * vol);
  }
  nodes[i].bc_aux.y = nodes[i].bc_aux.y + q_vol;
}
`,me=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(2) var<storage, read> tet_plast: array<TetPlast>;
@group(0) @binding(3) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(4) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(5) var<storage, read_write> pcg: array<PcgNode>;

@compute @workgroup_size(64)
fn vol_add_plastic_eigenstrain_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }
  let eff_bcm = u32(round(pcg[i].rhs_b.w));
  if (eff_bcm == 7u) { return; }
  let off0 = node_tet_off[i];
  let off1 = node_tet_off[i + 1u];
  var f_plast = vec3<f32>(0.0);
  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let packed = node_tet_list[ptr];
    let e = packed >> 2u;
    let corner = packed & 3u;
    let tr = tet_rest[e];
    let mu = tr.r2_p.w;
    if (mu <= 5.0e6) { continue; }
    let pl = tet_plast[e];
    if (pl.p0.w <= 1.0e-8) { continue; }
    let vol = tr.r0_v.w;
    let ga = corner_grad(tr, corner);
    // J2 plastic strain eps_p is strictly deviatoric (tr(eps_p) == 0) -> C : eps_p = 2 * mu * eps_p!
    let two_mu_v = 2.0 * mu * vol;
    let ep_xx = pl.p0.x;
    let ep_yy = pl.p0.y;
    let ep_zz = -(ep_xx + ep_yy);
    let ep_xy = pl.p1.x;
    let ep_xz = pl.p1.y;
    let ep_yz = pl.p1.z;
    f_plast = f_plast + two_mu_v * vec3<f32>(
      ep_xx * ga.x + ep_xy * ga.y + ep_xz * ga.z,
      ep_xy * ga.x + ep_yy * ga.y + ep_yz * ga.z,
      ep_xz * ga.x + ep_yz * ga.y + ep_zz * ga.z
    );
  }
  if (dot(f_plast, f_plast) > 0.0) {
    pcg[i].rhs_b = vec4<f32>(mask_bc(pcg[i].rhs_b.xyz + f_plast, eff_bcm), f32(eff_bcm));
  }
}
`,he=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_geom: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> tet_ext_load: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> node_tri_off: array<u32>;
@group(0) @binding(6) var<storage, read> node_tri_list: array<u32>;
@group(0) @binding(7) var<storage, read_write> pcg: array<PcgNode>;

@compute @workgroup_size(64)
fn vol_add_boundary_tractions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  var nd = nodes[i];
  let eff_bcm = u32(round(pcg[i].rhs_b.w));
  let off0 = node_tri_off[i];
  let off1 = node_tri_off[i + 1u];

  var f_bc = vec3<f32>(0.0);
  var q_rad = 0.0;
  var h_t_num = 0.0;
  var h_den = 0.0;
  // Consume LIVE Stage 1 Universal A3 Hagen-Rubens emissivity (ZERO hardcoded 0.38!)
  let eps_rad = clamp(nd.h_mat.w, 0.02, 0.98);

  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let tid = node_tri_list[ptr];
    let ti = tri_idx[tid];
    let tg = tri_geom[tid];
    let n_out = tg.xyz;
    let a3 = tg.w / 3.0;
    let packed = ti.w;
    let tag = packed & 3u;
    let role = (packed >> 2u) & 3u;
    let is_rev_freeze = ((packed >> 4u) & 1u) != 0u;
    let parent_tet = packed >> 5u;
    let ext = tet_ext_load[min(parent_tet, max(1u, u.counts.y) - 1u)];
    let p_loc = max(0.0, ext.y);
    let p_lor = max(0.0, ext.z);
    let t_s = (nodes[ti.x].disp_t.w + nodes[ti.y].disp_t.w + nodes[ti.z].disp_t.w) / 3.0;
    let ts2 = t_s * t_s;

    if (tag == 1u) {
      // INNER_CAVITY: Exact 3D surface pressure & Lorentz magnetic pressure traction (-P * n_out * A/3)!
      // ZERO thin-wall P*(R/t) formula — real 3D hoop & bending stress emerges purely from K*u = f!
      f_bc = f_bc - ((p_loc + p_lor) * a3) * n_out;
      let t_sink = role_vec4_get(u.role_sink_t, role);
      let h_conv = max(0.0, role_vec4_get(u.role_h_conv, role));
      let ts_k2 = t_sink * t_sink;
      h_t_num = h_t_num + h_conv * t_sink * a3;
      h_den = h_den + h_conv * a3;
      q_rad = q_rad + eps_rad * STEFAN_BOLTZMANN * (ts_k2 * ts_k2 - ts2 * ts2) * a3;
    } else if (tag == 0u) {
      // EXTERIOR exposed surface: ambient/cryo-blower forced convection (gated STRICTLY on flags & 8u freeze plug!)
      let t_sink = role_vec4_get(u.role_sink_t, role);
      let blower_mult = select(0.45, max(0.45, u.aux_loads.w), is_rev_freeze);
      let h_ext = max(0.0, role_vec4_get(u.role_h_conv, role) * blower_mult);
      let te2 = t_sink * t_sink;
      h_t_num = h_t_num + h_ext * t_sink * a3;
      h_den = h_den + h_ext * a3;
      q_rad = q_rad + eps_rad * STEFAN_BOLTZMANN * (te2 * te2 - ts2 * ts2) * a3;
    } else if (tag == 2u || tag == 3u) {
      // Exact closed-end pressure vessel axial force P * pi * r_in^2 (a3 already carries exact bore-area share!)
      f_bc = f_bc + (p_loc * a3) * n_out;
    }
  }

  // EXACT SOL-4b Energy-Conserving Two-Plateau Caloric Update (Isothermal T == T_melt plateau, dt-convergent, zero double-counting!):
  let mass_n = max(1.0e-3, nd.rest_m.w);
  let cp_s = max(120.0, nd.bc_aux.w);
  let cp_l = cp_s * 1.12;
  let t_m = max(350.0, nd.h_mat.y);
  let dh_f = max(5.0e4, nd.h_mat.z);
  let dt = clamp(u.step_p.x, 1e-4, 0.25);

  var t_cur = nd.disp_t.w;
  var f_melt = clamp(nd.h_mat.x, 0.0, 1.0);
  let q_src_raw = nd.bc_aux.y + q_rad;
  let q_src = select(0.0, q_src_raw, q_src_raw == q_src_raw);
  // Isothermal-plateau-aware semi-implicit convection:
  // - Sensible regimes use 1/(1+alpha_c) so cryogenic 1.9 K & 14,000 W/(m^2 K) remain unconditionally stable!
  // - On/crossing the isothermal latent plateau (T pinned at T_melt -> T does not approach T_eq while fusing/freezing),
  //   convection delivers full physical h*(T_eq - T_cur)*dt bounded strictly so post-phase T never overshoots T_eq!
  let alpha_c = (h_den * dt) / (mass_n * cp_s);
  var dq_conv = 0.0;
  if (h_den > 1.0e-9) {
    let t_eq = h_t_num / h_den;
    let raw_dq = ((h_t_num - h_den * t_cur) / mass_n) * dt;
    let sens_dq = raw_dq / (1.0 + alpha_c);
    let crossing_melt = (raw_dq > 0.0 && f_melt < 1.0 && t_eq > t_m) || (raw_dq < 0.0 && f_melt > 0.0 && t_eq < t_m);
    if (crossing_melt) {
      let need_to_tm = select(max(0.0, (t_cur - t_m) * cp_l), max(0.0, (t_m - t_cur) * cp_s), raw_dq > 0.0);
      let latent_rem = select(f_melt * dh_f, (1.0 - f_melt) * dh_f, raw_dq > 0.0);
      let post_sens = select(max(0.0, (t_m - t_eq) * cp_s), max(0.0, (t_eq - t_m) * cp_l), raw_dq > 0.0);
      let max_mag = need_to_tm + latent_rem + post_sens / (1.0 + alpha_c);
      dq_conv = clamp(raw_dq, -max_mag, max_mag);
    } else {
      dq_conv = sens_dq;
    }
  }
  // Physical CFL-stabilized caloric increment (semi-implicit conduction + convection — ZERO arbitrary [-5.5e5, 6.5e5] clamp!)
  let dq_raw = (q_src / mass_n) * dt + dq_conv;
  var dq = select(0.0, dq_raw, dq_raw == dq_raw);

  if (dq > 0.0) {
    // 1. Solid sensible heating up to T_melt
    if (f_melt <= 0.0 && t_cur < t_m) {
      let need_s = (t_m - t_cur) * cp_s;
      if (dq <= need_s) {
        t_cur = t_cur + dq / cp_s;
        dq = 0.0;
      } else {
        t_cur = t_m;
        dq = dq - need_s;
      }
    }
    // 2. Exact isothermal melting plateau (T PINNED AT T_melt while latent heat of fusion absorbs!)
    if (dq > 0.0 && f_melt < 1.0) {
      let need_l = (1.0 - f_melt) * dh_f;
      if (dq <= need_l) {
        f_melt = f_melt + dq / dh_f;
        t_cur = t_m;
        dq = 0.0;
      } else {
        f_melt = 1.0;
        t_cur = t_m;
        dq = dq - need_l;
      }
    }
    // 3. Superheated liquid sensible heating above T_melt
    if (dq > 0.0 && f_melt >= 1.0) {
      t_cur = t_cur + dq / cp_l;
    }
  } else if (dq < 0.0) {
    var rem = -dq;
    // 1. Liquid sensible cooling down to T_melt
    if (f_melt >= 1.0 && t_cur > t_m) {
      let avail_l = (t_cur - t_m) * cp_l;
      if (rem <= avail_l) {
        t_cur = t_cur - rem / cp_l;
        rem = 0.0;
      } else {
        t_cur = t_m;
        rem = rem - avail_l;
      }
    }
    // 2. Exact isothermal freezing plateau (T PINNED AT T_melt while latent heat of fusion releases!)
    if (rem > 0.0 && f_melt > 0.0) {
      let avail_f = f_melt * dh_f;
      if (rem <= avail_f) {
        f_melt = f_melt - rem / dh_f;
        t_cur = t_m;
        rem = 0.0;
      } else {
        f_melt = 0.0;
        t_cur = t_m;
        rem = rem - avail_f;
      }
    }
    // 3. Solid sensible cooling below T_melt
    if (rem > 0.0 && f_melt <= 0.0) {
      t_cur = t_cur - rem / cp_s;
    }
  }

  nd.disp_t.w = clamp(t_cur, 1.8, 6500.0);
  nd.h_mat.x = clamp(f_melt, 0.0, 1.0);
  nodes[i] = nd;
  pcg[i].rhs_b = vec4<f32>(mask_bc(pcg[i].rhs_b.xyz + f_bc, eff_bcm), f32(eff_bcm));
}
`,ge=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(7) var<storage, read_write> wg_dots: array<vec4<f32>>;

var<workgroup> sh_dot: array<vec3<f32>, 64>; // (rz/pap, bb, rr)

@compute @workgroup_size(64)
fn vol_pcg_init(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var acc = vec3<f32>(0.0);
  if (i < u.counts.x) {
    let bcm = u32(round(pcg[i].rhs_b.w));
    let off0 = node_tet_off[i];
    let off1 = node_tet_off[i + 1u];
    var ku = vec3<f32>(0.0);
    for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
      let packed = node_tet_list[ptr];
      let e = packed >> 2u;
      let corner = packed & 3u;
      let idx = tet_idx[e];
      ku = ku + eval_tet_stiff_corner_live(
        nodes[idx.x].disp_t.xyz, nodes[idx.y].disp_t.xyz, nodes[idx.z].disp_t.xyz, nodes[idx.w].disp_t.xyz,
        tet_rest[e], corner
      );
    }
    var pn = pcg[i];
    // Include Newmark-beta dynamic inertia (a0 * M) * u in A * u!
    ku = ku + pn.vel_n.w * nodes[i].disp_t.xyz;
    let b_m = mask_bc(pn.rhs_b.xyz, bcm);
    let r = mask_bc(b_m - ku, bcm);
    let z = mask_bc(apply_block_minv(pn, r), bcm);
    pn.res_r = vec4<f32>(r, 0.0);
    pn.pre_z = vec4<f32>(z, 0.0);
    pn.dir_p = vec4<f32>(z, 0.0);
    pcg[i] = pn;
    acc = vec3<f32>(dot(r, z), dot(b_m, b_m), dot(r, r));
  }
  sh_dot[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_dot[lidx] = sh_dot[lidx] + sh_dot[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    wg_dots[wid.x].y = sh_dot[0].x;
    wg_dots[wid.x].z = sh_dot[0].y;
    wg_dots[wid.x].w = sh_dot[0].z;
  }
}

@compute @workgroup_size(64)
fn vol_pcg_ap(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var pap = 0.0;
  if (i < u.counts.x) {
    let bcm = u32(round(pcg[i].rhs_b.w));
    let off0 = node_tet_off[i];
    let off1 = node_tet_off[i + 1u];
    var q = vec3<f32>(0.0);
    for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
      let packed = node_tet_list[ptr];
      let e = packed >> 2u;
      let corner = packed & 3u;
      let idx = tet_idx[e];
      q = q + eval_tet_stiff_corner_live(
        pcg[idx.x].dir_p.xyz, pcg[idx.y].dir_p.xyz, pcg[idx.z].dir_p.xyz, pcg[idx.w].dir_p.xyz,
        tet_rest[e], corner
      );
    }
    // Include Newmark-beta dynamic inertia (a0 * M) * p in A * p!
    q = q + pcg[i].vel_n.w * pcg[i].dir_p.xyz;
    let q_m = mask_bc(q, bcm);
    pcg[i].ap_q = vec4<f32>(q_m, 0.0);
    pap = dot(pcg[i].dir_p.xyz, q_m);
  }
  sh_dot[lidx] = vec3<f32>(pap, 0.0, 0.0);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_dot[lidx].x = sh_dot[lidx].x + sh_dot[lidx + s].x; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].x = sh_dot[0].x; }
}
`,_e=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(3) var<storage, read_write> wg_dots: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> scalars: array<vec4<f32>>;

var<workgroup> sh_s: array<vec3<f32>, 64>; // (rz/pap, bb, rr)

@compute @workgroup_size(64)
fn vol_pcg_reduce_rz0(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u.counts.w);
  var acc = vec3<f32>(0.0);
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    let wd = wg_dots[k];
    acc = acc + vec3<f32>(wd.y, wd.z, wd.w);
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let rz0 = max(0.0, sh_s[0].x);
    let bb = max(0.0, sh_s[0].y);
    let rr0 = max(0.0, sh_s[0].z);
    let rel0 = select(0.0, sqrt(rr0 / bb), bb > 1e-18);
    scalars[0] = vec4<f32>(0.0, 0.0, rz0, 1.0);
    scalars[1] = vec4<f32>(bb, rr0, rel0, select(0.0, 1.0, rel0 <= 1e-2 || bb <= 1e-18));
  }
}

@compute @workgroup_size(64)
fn vol_pcg_reduce_alpha(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u.counts.w);
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].x;
    k = k + 64u;
  }
  sh_s[lidx] = vec3<f32>(acc, 0.0, 0.0);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx].x = sh_s[lidx].x + sh_s[lidx + s].x; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let pap = sh_s[0].x;
    let rz = scalars[0].z;
    let alpha = select(0.0, rz / pap, pap > 1e-22 && rz > 1e-22);
    scalars[0].x = alpha;
    scalars[0].w = pap;
  }
}

@compute @workgroup_size(64)
fn vol_pcg_update_xr(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var rz_new = 0.0;
  var rr_new = 0.0;
  if (i < u.counts.x) {
    let alpha = scalars[0].x;
    let bcm = u32(round(pcg[i].rhs_b.w));
    var pn = pcg[i];
    // Pure linear CG displacement update (detached nodes are Dirichlet-masked via eff_bcm -> exact r = b - A*x!)
    let u_new = mask_bc(nodes[i].disp_t.xyz + alpha * pn.dir_p.xyz, bcm);
    nodes[i].disp_t.x = u_new.x;
    nodes[i].disp_t.y = u_new.y;
    nodes[i].disp_t.z = u_new.z;

    let r_new = mask_bc(pn.res_r.xyz - alpha * pn.ap_q.xyz, bcm);
    let z_new = mask_bc(apply_block_minv(pn, r_new), bcm);
    pn.res_r = vec4<f32>(r_new, 0.0);
    pn.pre_z = vec4<f32>(z_new, 0.0);
    pcg[i] = pn;
    rz_new = dot(r_new, z_new);
    rr_new = dot(r_new, r_new);
  }
  sh_s[lidx] = vec3<f32>(rz_new, 0.0, rr_new);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    wg_dots[wid.x].y = sh_s[0].x;
    wg_dots[wid.x].w = sh_s[0].z;
  }
}

@compute @workgroup_size(64)
fn vol_pcg_reduce_beta(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u.counts.w);
  var acc = vec2<f32>(0.0);
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    let wd = wg_dots[k];
    acc = acc + vec2<f32>(wd.y, wd.w);
    k = k + 64u;
  }
  sh_s[lidx] = vec3<f32>(acc.x, 0.0, acc.y);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let rz_new = max(0.0, sh_s[0].x);
    let rr_new = max(0.0, sh_s[0].z);
    let rz_old = scalars[0].z;
    let beta = select(0.0, rz_new / rz_old, rz_old > 1e-22 && rz_new > 1e-22);
    scalars[0].y = beta;
    scalars[0].z = rz_new;
    let bb = scalars[1].x;
    let rel_res = select(0.0, sqrt(rr_new / bb), bb > 1e-18);
    scalars[1].y = rr_new;
    scalars[1].z = rel_res;
    scalars[1].w = select(0.0, 1.0, rel_res <= 1e-2 || bb <= 1e-18);
  }
}

@compute @workgroup_size(64)
fn vol_pcg_update_p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }
  let beta = scalars[0].y;
  let bcm = u32(round(pcg[i].rhs_b.w));
  var pn = pcg[i];
  pn.dir_p = vec4<f32>(mask_bc(pn.pre_z.xyz + beta * pn.dir_p.xyz, bcm), 0.0);
  pcg[i] = pn;
}

@compute @workgroup_size(64)
fn vol_newmark_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }
  let bcm = u32(round(pcg[i].rhs_b.w));
  let dt = clamp(u.step_p.x, 1e-4, 0.25);
  let nm_beta = 0.3025;
  let nm_gamma = 0.60;
  let a0 = 1.0 / (nm_beta * dt * dt);
  let a1 = 1.0 / (nm_beta * dt);
  let a2 = (1.0 / (2.0 * nm_beta)) - 1.0;
  let u_new = mask_bc(nodes[i].disp_t.xyz, bcm);
  let u_old = pcg[i].u_prev_k.xyz;
  let v_old = pcg[i].vel_n.xyz;
  let a_old = pcg[i].acc_n.xyz;
  let a_new = clamp(mask_bc(a0 * (u_new - u_old) - a1 * v_old - a2 * a_old, bcm), vec3<f32>(-5.0e4), vec3<f32>(5.0e4));
  let v_new = clamp(mask_bc(v_old + dt * ((1.0 - nm_gamma) * a_old + nm_gamma * a_new), bcm), vec3<f32>(-120.0), vec3<f32>(120.0));
  pcg[i].vel_n = vec4<f32>(v_new, pcg[i].vel_n.w);
  pcg[i].acc_n = vec4<f32>(a_new, 0.0);
}
`,ve=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> tet_props: array<TetProps>;
@group(0) @binding(5) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(6) var<storage, read_write> tet_state: array<TetState>;
@group(0) @binding(7) var<storage, read_write> tet_debris: array<TetDebris>;
@group(0) @binding(8) var<storage, read_write> tet_plast: array<TetPlast>; // [eps_p, q_plast_mw_m3, j_det, 0]

// Quadratically convergent Higham (1986) 3x3 Polar Decomposition F = R * U (4 iters -> <1e-6 orthonormal!)
fn polar_rotation_3x3(F: mat3x3<f32>) -> mat3x3<f32> {
  var R = F;
  for (var it = 0u; it < 4u; it = it + 1u) {
    let c0 = R[0]; let c1 = R[1]; let c2 = R[2];
    let cf0 = cross(c1, c2);
    let cf1 = cross(c2, c0);
    let cf2 = cross(c0, c1);
    let det = dot(c0, cf0);
    if (abs(det) < 1e-6) {
      return mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    }
    let inv_d = 1.0 / det;
    // R^{-T} has columns cf0/det, cf1/det, cf2/det!
    let R_invT = mat3x3<f32>(cf0 * inv_d, cf1 * inv_d, cf2 * inv_d);
    R = mat3x3<f32>(0.5 * (R[0] + R_invT[0]), 0.5 * (R[1] + R_invT[1]), 0.5 * (R[2] + R_invT[2]));
  }
  return R;
}

@compute @workgroup_size(64)
fn vol_eval_stress_phase_fracture(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.y) { return; }

  let idx = tet_idx[e];
  let n0 = nodes[idx.x];
  let n1 = nodes[idx.y];
  let n2 = nodes[idx.z];
  let n3 = nodes[idx.w];
  let tr = tet_rest[e];
  let pr = tet_props[e];
  let tmeta = tet_meta[e];
  let flags = tmeta.z;
  let is_reversible_freeze = (flags & 8u) != 0u;
  let dt = clamp(u.step_p.x, 1e-4, 0.25);

  var st = tet_state[e];
  var deb = tet_debris[e];
  var regime = i32(round(st.s1.x));
  var damage = clamp(st.s0.z, 0.0, 1.0);
  let t_nodal = 0.25 * (n0.disp_t.w + n1.disp_t.w + n2.disp_t.w + n3.disp_t.w);
  // Exact SOL-4b nodal latent melt fraction directly from the two-plateau caloric solver (zero double-counting!)
  var melt_h = clamp(0.25 * (n0.h_mat.x + n1.h_mat.x + n2.h_mat.x + n3.h_mat.x), 0.0, 1.0);
  let t_melt = pr.phase_kin.x;
  let rho = max(500.0, deb.vel_mass.w / max(1e-9, tr.r0_v.w));
  let yield_eff = pr.thermo.w;

  let rest_c = 0.25 * (n0.rest_m.xyz + n1.rest_m.xyz + n2.rest_m.xyz + n3.rest_m.xyz);
  let disp_c = 0.25 * (n0.disp_t.xyz + n1.disp_t.xyz + n2.disp_t.xyz + n3.disp_t.xyz);

  var vm_mpa = 0.0;
  var hoop_mpa = 0.0;
  var strain_norm = 0.0;
  var temp_k = t_nodal;

  if (regime == 0) {
    // 1. Corotational Finite-Strain Kinematics (F = I + grad u, Polar F = R * U, Biot Strain E = sym(R^T F) - I)!
    //    Frame-indifferent under arbitrary large rigid rotations (E == 0 on rigid rotation) & exact Lamé at small strain!
    let g1 = tr.r0_v.xyz;
    let g2 = tr.r1_p.xyz;
    let g3 = tr.r2_p.xyz;
    let du1 = n1.disp_t.xyz - n0.disp_t.xyz;
    let du2 = n2.disp_t.xyz - n0.disp_t.xyz;
    let du3 = n3.disp_t.xyz - n0.disp_t.xyz;
    let h0 = du1.x * g1 + du2.x * g2 + du3.x * g3;
    let h1 = du1.y * g1 + du2.y * g2 + du3.y * g3;
    let h2 = du1.z * g1 + du2.z * g2 + du3.z * g3;

    // Build deformation gradient F = I + grad(u) in WGSL column-major layout (col k = [F_{0k}, F_{1k}, F_{2k}])
    let F_mat = mat3x3<f32>(
      vec3<f32>(1.0 + h0.x, h1.x, h2.x),
      vec3<f32>(h0.y, 1.0 + h1.y, h2.y),
      vec3<f32>(h0.z, h1.z, 1.0 + h2.z)
    );
    let j_det = dot(F_mat[0], cross(F_mat[1], F_mat[2]));
    let R_mat = polar_rotation_3x3(F_mat);
    let U_mat = transpose(R_mat) * F_mat;
    // Symmetric finite Biot strain E = 0.5 * (U + U^T) - I
    let exx = U_mat[0].x - 1.0;
    let eyy = U_mat[1].y - 1.0;
    let ezz = U_mat[2].z - 1.0;
    let exy = 0.5 * (U_mat[1].x + U_mat[0].y);
    let exz = 0.5 * (U_mat[2].x + U_mat[0].z);
    let eyz = 0.5 * (U_mat[2].y + U_mat[1].z);

    let t_ref = 0.25 * (n0.bc_aux.z + n1.bc_aux.z + n2.bc_aux.z + n3.bc_aux.z);
    let eps_th = pr.thermo.x * (t_nodal - t_ref);

    // 1b. Coupled Associative J2 Radial-Return Elasto-Plasticity (Subtract stored plastic tensor eps_p from Biot strain!)
    let pl_prev = tet_plast[e];
    var ep_xx = clamp(pl_prev.p0.x, -0.35, 0.35);
    var ep_yy = clamp(pl_prev.p0.y, -0.35, 0.35);
    var ep_zz = -(ep_xx + ep_yy);
    var eps_p = clamp(pl_prev.p0.w, 0.0, 2.0);
    var ep_xy = clamp(pl_prev.p1.x, -0.35, 0.35);
    var ep_xz = clamp(pl_prev.p1.y, -0.35, 0.35);
    var ep_yz = clamp(pl_prev.p1.z, -0.35, 0.35);

    let el_xx = exx - eps_th - ep_xx;
    let el_yy = eyy - eps_th - ep_yy;
    let el_zz = ezz - eps_th - ep_zz;
    let el_xy = exy - ep_xy;
    let el_xz = exz - ep_xz;
    let el_yz = eyz - ep_yz;
    let tr_el = el_xx + el_yy + el_zz;

    let lam = tr.r1_p.w;
    let mu = tr.r2_p.w;
    // Elastic trial stress tensor sigma_tr = C : (E_biot - eps_th I - eps_p) in rotated material frame!
    var sxx = lam * tr_el + 2.0 * mu * el_xx;
    var syy = lam * tr_el + 2.0 * mu * el_yy;
    var szz = lam * tr_el + 2.0 * mu * el_zz;
    var sxy = 2.0 * mu * el_xy;
    var sxz = 2.0 * mu * el_xz;
    var syz = 2.0 * mu * el_yz;

    let p_h = (sxx + syy + szz) / 3.0;
    let sd_xx = sxx - p_h;
    let sd_yy = syy - p_h;
    let sd_zz = szz - p_h;
    let vm_tr_pa = sqrt(max(0.0, 1.5 * (sd_xx * sd_xx + sd_yy * sd_yy + sd_zz * sd_zz + 2.0 * (sxy * sxy + sxz * sxz + syz * syz))));
    let vm_tr_mpa = vm_tr_pa * 1e-6;

    // Associative J2 flow rule with isotropic hardening (H = 0.03 * E) + exact Taylor-Quinney dissipation!
    // Because eps_p feeds back into PCG RHS (f_plast) AND is subtracted from trial strain above,
    // static load relaxes cleanly onto the yield surface (d_eps_p -> 0, ZERO 1/dt heat pump!)
    // and unloading retains genuine permanent plastic deformation!
    var q_plast_mw = 0.0;
    var d_eps_p = 0.0;
    let e_young_pa = max(1e6, (mu * (3.0 * lam + 2.0 * mu)) / max(1e5, lam + mu));
    let h_hard_pa = 0.03 * e_young_pa;
    let sig_y_pa = max(12.0e6, yield_eff * 1.0e6 + h_hard_pa * eps_p);
    var vm_ret_pa = vm_tr_pa;
    if (!is_reversible_freeze && vm_tr_pa > sig_y_pa && mu > 1e6) {
      d_eps_p = clamp((vm_tr_pa - sig_y_pa) / max(1e6, 3.0 * mu + h_hard_pa), 0.0, 0.20);
      let flow_fac = (1.5 * d_eps_p) / max(1.0, vm_tr_pa);
      ep_xx = clamp(ep_xx + flow_fac * sd_xx, -0.35, 0.35);
      ep_yy = clamp(ep_yy + flow_fac * sd_yy, -0.35, 0.35);
      ep_zz = -(ep_xx + ep_yy);
      ep_xy = clamp(ep_xy + flow_fac * sxy, -0.35, 0.35);
      ep_xz = clamp(ep_xz + flow_fac * sxz, -0.35, 0.35);
      ep_yz = clamp(ep_yz + flow_fac * syz, -0.35, 0.35);
      eps_p = min(2.0, eps_p + d_eps_p);
      vm_ret_pa = max(sig_y_pa, vm_tr_pa - 3.0 * mu * d_eps_p);
      // Radial return on deviatoric stress while preserving exact hydrostatic pressure p_h!
      let ret_s = vm_ret_pa / max(1.0, vm_tr_pa);
      sxx = p_h + sd_xx * ret_s;
      syy = p_h + sd_yy * ret_s;
      szz = p_h + sd_zz * ret_s;
      sxy = sxy * ret_s;
      sxz = sxz * ret_s;
      syz = syz * ret_s;
      // Exact Taylor-Quinney dissipation power (integrates to 0.90 * vm_ret * d_eps_p and vanishes once yielded!)
      q_plast_mw = clamp(0.90 * vm_ret_pa * (d_eps_p / max(1e-4, dt)) * 1e-6, 0.0, 4000.0);
    }
    tet_plast[e] = TetPlast(
      vec4<f32>(ep_xx, ep_yy, j_det, eps_p),
      vec4<f32>(ep_xy, ep_xz, ep_yz, q_plast_mw)
    );

    vm_mpa = vm_ret_pa * 1e-6;

    // Exact per-body local cylinder axis circumferential hoop projection (diagnostics only — NEVER computes stress!)
    let bc_ax = u.body_centers[min(31u, tmeta.w)];
    let rel = rest_c - bc_ax.xyz;
    let ax = u32(round(bc_ax.w));
    var t_hat = vec3<f32>(0.0, 0.0, 1.0);
    if (ax == 0u) {
      let rl = max(1e-5, sqrt(rel.y * rel.y + rel.z * rel.z));
      t_hat = vec3<f32>(0.0, -rel.z / rl, rel.y / rl);
    } else if (ax == 1u) {
      let rl = max(1e-5, sqrt(rel.x * rel.x + rel.z * rel.z));
      t_hat = vec3<f32>(-rel.z / rl, 0.0, rel.x / rl);
    } else {
      let rl = max(1e-5, sqrt(rel.x * rel.x + rel.y * rel.y));
      t_hat = vec3<f32>(-rel.y / rl, rel.x / rl, 0.0);
    }
    let st_v = vec3<f32>(
      sxx * t_hat.x + sxy * t_hat.y + sxz * t_hat.z,
      sxy * t_hat.x + syy * t_hat.y + syz * t_hat.z,
      sxz * t_hat.x + syz * t_hat.y + szz * t_hat.z
    );
    hoop_mpa = dot(t_hat, st_v) * 1e-6;
    strain_norm = clamp(vm_tr_mpa / max(12.0, yield_eff), 0.0, 4.0);

    // Track live deformed centroid for intact wall collision bounds
    deb.pos_rad = vec4<f32>(rest_c + disp_c, deb.pos_rad.w);
    deb.vel_mass = vec4<f32>(0.0, 0.0, 0.0, deb.vel_mass.w);

    // 2. SOL-4b Exact Two-Plateau Latent-Enthalpy In-Place Melting Transition!
    if (melt_h >= 0.999) {
      regime = 1;
      tet_plast[e].p1.w = 0.0;
      deb.vel_mass = vec4<f32>(0.0, 0.0, 0.0, deb.vel_mass.w);
    }

    // 3. SOL-5 Lemaitre Effective-Stress & J2 Plastic-Strain Cohesive Damage & Progressive Continuum Fracture!
    // Effective trial stress sigma_eff = sigma_tr / (1-d)^2 on remaining undamaged ligaments prevents softening arrest!
    let stiff_e = max(1e-3, (1.0 - damage) * (1.0 - damage) * (1.0 - 0.98 * melt_h));
    let vm_eff_mpa = vm_tr_mpa / stiff_e;
    // Exact per-corner Dirichlet anchor check (NOT bitwise OR across corners!)
    let b0 = u32(round(n0.bc_aux.x));
    let b1 = u32(round(n1.bc_aux.x));
    let b2 = u32(round(n2.bc_aux.x));
    let b3 = u32(round(n3.bc_aux.x));
    let any_fixed = (b0 == 7u) || (b1 == 7u) || (b2 == 7u) || (b3 == 7u);
    if (regime == 0 && !is_reversible_freeze && !any_fixed && vm_eff_mpa > yield_eff * 1.02) {
      let excess = (vm_eff_mpa - yield_eff) / max(12.0, yield_eff);
      let k_over_g = max(0.4, (lam + (2.0 / 3.0) * mu) / max(1e5, mu));
      let pugh_brittle = clamp(1.75 / k_over_g, 0.45, 3.0);
      damage = clamp(damage + (excess + d_eps_p * 6.0) * pugh_brittle * dt * 3.5, 0.0, 1.0);
      if (damage >= 0.999) {
        regime = 2;
        tet_plast[e].p1.w = 0.0;
        let d_len = max(1e-5, length(disp_c));
        let out_dir = select(normalize(rel + vec3<f32>(1e-4, 0.2, 0.0)), disp_c / d_len, d_len > 1e-6);
        // Exact elastic strain-energy-bounded release: 0.5 * rho * v_burst^2 <= U_elastic (zero hash momentum creation!)
        let u_el = max(0.0, 0.5 * (
          sxx * el_xx + syy * el_yy + szz * el_zz
          + 2.0 * (sxy * el_xy + sxz * el_xz + syz * el_yz)
        ));
        let v_burst = min(24.0, sqrt((2.0 * u_el) / max(200.0, rho)));
        deb.vel_mass = vec4<f32>(out_dir * v_burst, deb.vel_mass.w);
      }
    }
  } else if (regime == 1 && is_reversible_freeze) {
    // Reversible molten FLiBe Freeze Plug refreezes strictly when exact nodal enthalpy releases all latent heat!
    tet_plast[e].p1.w = 0.0;
    temp_k = t_nodal;
    if (melt_h <= 0.02 && t_nodal <= t_melt) {
      regime = 0;
      damage = 0.0;
      deb.pos_rad = vec4<f32>(rest_c, deb.pos_rad.w);
      deb.vel_mass = vec4<f32>(0.0, 0.0, 0.0, deb.vel_mass.w);
    }
  } else if (regime > 0) {
    tet_plast[e].p1.w = 0.0;
    let role = min(3u, tmeta.y);
    let t_sink = role_vec4_get(u.role_sink_t, role);
    if (regime == 2 && (melt_h >= 0.999 || t_nodal >= t_melt)) {
      // Fractured solid shards in a hot furnace still physically melt into molten droplets once latent fusion completes!
      temp_k = max(t_nodal, t_melt);
      if (melt_h >= 0.999) {
        regime = 1;
      }
    } else {
      temp_k = clamp(st.s0.x + (t_sink - st.s0.x) * min(0.85, dt * 0.5), 1.8, 6500.0);
    }
  }

  tet_state[e] = TetState(
    vec4<f32>(temp_k, melt_h, damage, st.s0.w),
    vec4<f32>(f32(regime), vm_mpa, hoop_mpa, strain_norm)
  );
  tet_debris[e] = deb;
}
`,B=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(2) var<storage, read> debris_in: array<TetDebris>;
@group(0) @binding(3) var<storage, read_write> debris_out: array<TetDebris>;

var<workgroup> sh_pos: array<vec4<f32>, 64>; // xyz = pos, w = rad
var<workgroup> sh_vel: array<vec4<f32>, 64>; // xyz = vel, w = regime_f32
var<workgroup> sh_mass: array<f32, 64>;      // exact per-tet mass m_j [kg] for Newton's 3rd Law!

@compute @workgroup_size(64)
fn vol_step_debris_contacts(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let e = gid.x;
  let lidx = lid.x;
  let n_tets = u.counts.y;
  let is_valid = e < n_tets;

  var deb = TetDebris(vec4<f32>(0.0), vec4<f32>(0.0));
  var regime = 0;
  if (is_valid) {
    deb = debris_in[e];
    regime = i32(round(tet_state[e].s1.x));
  }

  let is_free = is_valid && (regime > 0);
  var pos = deb.pos_rad.xyz;
  let rad = max(0.04, deb.pos_rad.w);
  var vel = deb.vel_mass.xyz;
  let mass_i = max(1e-3, deb.vel_mass.w);
  let inv_mass_i = 1.0 / mass_i;
  let dt = clamp(u.step_p.x, 1e-4, 0.12);
  var acc = vec3<f32>(0.0, select(0.0, u.step_p.z, is_free), 0.0);

  // Tiled 64-element shared-memory pairwise contact loop with EXACT Newton's 3rd Law (F_ij = -F_ji, a_i = F_ij / m_i)!
  let n_tiles = (n_tets + 63u) / 64u;
  for (var tile = 0u; tile < n_tiles; tile = tile + 1u) {
    let j = tile * 64u + lidx;
    if (j < n_tets) {
      sh_pos[lidx] = debris_in[j].pos_rad;
      sh_vel[lidx] = vec4<f32>(debris_in[j].vel_mass.xyz, tet_state[j].s1.x);
      sh_mass[lidx] = max(1e-3, debris_in[j].vel_mass.w);
    } else {
      sh_pos[lidx] = vec4<f32>(1e9, 1e9, 1e9, 0.0);
      sh_vel[lidx] = vec4<f32>(0.0, 0.0, 0.0, -1.0);
      sh_mass[lidx] = 1.0;
    }
    workgroupBarrier();

    if (is_free) {
      for (var k = 0u; k < 64u; k = k + 1u) {
        let j_idx = tile * 64u + k;
        if (j_idx >= n_tets || j_idx == e) { continue; }
        let pj = sh_pos[k];
        let vj = sh_vel[k];
        let diff = pos - pj.xyz;
        let r_sum = rad + max(0.04, pj.w);
        let d2 = dot(diff, diff);
        if (d2 > 1e-8 && d2 < r_sum * r_sum) {
          let dist = sqrt(d2);
          let nrm = diff / dist;
          let pen = r_sum - dist;
          let other_reg = i32(round(vj.w));
          let rel_v = vel - vj.xyz;
          let vn = dot(rel_v, nrm);
          let mass_j = sh_mass[k];
          // Exact symmetric reduced mass m_eff = (m_i * m_j) / (m_i + m_j) for free-free pairs -> F_ij = -F_ji!
          let m_eff = select((mass_i * mass_j) / (mass_i + mass_j), mass_i, other_reg == 0);
          let any_liq = (regime == 1) || (other_reg == 1);
          let omega_n = select(32.0, 44.0, other_reg == 0);
          let zeta = select(0.55, 0.85, any_liq);
          let k_n = m_eff * omega_n * omega_n;
          let c_n = 2.0 * zeta * omega_n * m_eff;
          // Strictly repulsive, symmetric normal force F_n >= 0
          let f_n = max(0.0, k_n * pen - vn * c_n);
          // Symmetric Coulomb-bounded tangential friction force F_t = -F_t(j, i)
          let vt = rel_v - nrm * vn;
          let vt_len = length(vt);
          let mu_t = select(0.35, 0.18, any_liq);
          let c_t = 0.9 * omega_n * m_eff;
          let f_t_mag = min(mu_t * f_n, c_t * vt_len);
          let f_t = select(vec3<f32>(0.0), -(vt / vt_len) * f_t_mag, vt_len > 1e-6);
          let f_ij = nrm * f_n + f_t;
          acc = acc + f_ij * inv_mass_i;
        }
      }
    }
    workgroupBarrier();
  }

  if (is_valid) {
    if (is_free) {
      // Physical dt-independent viscous drag exp(-gamma * dt) (zero per-substep magic multiplier!)
      let gamma_drag = select(0.18, 0.45, regime == 1);
      let dv = acc * dt;
      let dv_len = length(dv);
      let dv_safe = select(dv, dv * (35.0 / dv_len), dv_len > 35.0);
      vel = (vel + dv_safe) * exp(-gamma_drag * dt);
      pos = pos + vel * dt;

      let floor_y = u.step_p.y;
      if (pos.y - rad < floor_y) {
        pos.y = floor_y + rad;
        if (vel.y < 0.0) {
          vel.y = -vel.y * select(0.12, 0.30, regime == 2);
        }
        let mu_f = select(0.55, 0.35, regime == 2);
        let floor_damp = exp(-mu_f * 8.0 * dt);
        vel.x = vel.x * floor_damp;
        vel.z = vel.z * floor_damp;
      }
      debris_out[e] = TetDebris(vec4<f32>(pos, rad), vec4<f32>(vel, deb.vel_mass.w));
    } else {
      debris_out[e] = deb;
    }
  }
}
`,V=`
${L}
${c(l)}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(3) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(4) var<storage, read> tet_debris: array<TetDebris>;
@group(0) @binding(5) var<storage, read_write> feedback_out: array<vec4<f32>>; // 16 vec4s = 256 bytes
@group(0) @binding(6) var<storage, read> tet_plast: array<TetPlast>;
@group(0) @binding(7) var<storage, read> tet_phase_mass: array<vec4<u32>>;     // [q_solid_mg, q_h2_mg, q_steam_rem_mg, q_solid_rest_mg]

var<workgroup> sh_m0: array<vec4<f32>, 64>; // maxT, maxVM, maxHoop0, maxOx
var<workgroup> sh_c0: array<vec4<f32>, 64>; // solidCnt, meltCnt, fracCnt, h2Moles
var<workgroup> sh_rt: array<vec4<f32>, 64>; // roleMaxT[0..3]
var<workgroup> sh_rs: array<vec4<f32>, 64>; // roleMaxVM[0..3]
var<workgroup> sh_ri: array<vec4<f32>, 64>; // roleIntactCnt[0..3]
var<workgroup> sh_rb: array<vec4<f32>, 64>; // roleBreachAreaM2[0..3]
var<workgroup> sh_misc: array<vec4<f32>, 64>; // sumHoop0, cnt0, detachedMassKg, totalMassKg
var<workgroup> sh_yr: array<vec4<f32>, 64>;   // maxYieldRatioGlobal, maxYieldRatioRole0, oxideGainKg, h2MassKg
var<workgroup> sh_pm: array<vec4<f32>, 64>;   // intactSolidMassKg, moltenMassKg, shardMassKg, steamConsumedMassKg
var<workgroup> sh_pl: array<vec4<f32>, 64>;   // maxPlasticStrain, maxPlasticHeatMWm3, minDetJ, maxDetJ
var<workgroup> sh_em: array<ExactMass, 64>;   // Exact 9-limb 2^-149 cross-phase stoichiometric mass ledger!

@compute @workgroup_size(64)
fn vol_reduce_feedback(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lid = lid_v.x;
  let n = u.counts.y;

  var m0 = vec4<f32>(0.0);
  var c0 = vec4<f32>(0.0);
  var rt = vec4<f32>(0.0);
  var rs = vec4<f32>(0.0);
  var ri = vec4<f32>(0.0);
  var rb = vec4<f32>(0.0);
  var misc = vec4<f32>(0.0);
  var yr = vec4<f32>(0.0);
  var pm = vec4<f32>(0.0);
  var pl_r = vec4<f32>(0.0, 0.0, 10.0, 0.0);
  var em_acc: ExactMass;

  var i = lid;
  loop {
    if (i >= n) { break; }
    let tmeta = tet_meta[i];
    let role = min(3u, tmeta.y);
    let st = tet_state[i];
    let deb = tet_debris[i];
    let pl = tet_plast[i];
    let ph_q = tet_phase_mass[i];
    let vol = tet_rest[i].r0_v.w;
    let reg = i32(round(st.s1.x));
    let t_k = st.s0.x;
    let vm = st.s1.y;
    let hoop = st.s1.z;
    let ox = st.s0.w;
    let mass = deb.vel_mass.w;
    let y_rat = st.s1.w;
    let j_det = select(1.0, pl.p0.z, pl.p0.z > 0.01);
    let q_plast_act = select(0.0, pl.p1.w, reg == 0);
    pl_r = vec4<f32>(max(pl_r.x, pl.p0.w), max(pl_r.y, q_plast_act), min(pl_r.z, j_det), max(pl_r.w, j_det));

    // NON-TAUTOLOGICAL Cross-Phase Exact 9-Limb 2^-149 Mass Ledger:
    // Splits each 32-bit integer-milligram phase accumulator into exact 16-bit (hi * 65536 + lo) pairs
    // and sums q_solid_live + q_h2_gas + q_steam_rem directly — ZERO algebraic (a + b - b) cancellation!
    let hi_sol = em_from_f32_bits(bitcast<u32>(f32(ph_q.x >> 16u) * 65536.0));
    let lo_sol = em_from_f32_bits(bitcast<u32>(f32(ph_q.x & 0xffffu)));
    let hi_h2 = em_from_f32_bits(bitcast<u32>(f32(ph_q.y >> 16u) * 65536.0));
    let lo_h2 = em_from_f32_bits(bitcast<u32>(f32(ph_q.y & 0xffffu)));
    let hi_stm = em_from_f32_bits(bitcast<u32>(f32(ph_q.z >> 16u) * 65536.0));
    let lo_stm = em_from_f32_bits(bitcast<u32>(f32(ph_q.z & 0xffffu)));
    if ((hi_sol.error | lo_sol.error | hi_h2.error | lo_h2.error | hi_stm.error | lo_stm.error) == 0u) {
      let e_sol = em_add(hi_sol.value, lo_sol.value).value;
      let e_h2 = em_add(hi_h2.value, lo_h2.value).value;
      let e_stm = em_add(hi_stm.value, lo_stm.value).value;
      let e_tot = em_add(em_add(e_sol, e_h2).value, e_stm).value;
      em_acc = em_add(em_acc, e_tot).value;
    }

    let is_zr = (tmeta.z & 16u) != 0u;
    let m_o_bound = select(0.0, f32(ph_q.x - min(ph_q.x, ph_q.w)) * 1.0e-6, is_zr);
    let m_h2_prod = f32(ph_q.y) * 1.0e-6;
    let m_steam_cons = select(0.0, f32(50000000u - min(50000000u, ph_q.z)) * 1.0e-6, is_zr);
    let m_solid_live = f32(ph_q.x) * 1.0e-6;

    m0 = vec4<f32>(max(m0.x, t_k), max(m0.y, vm), max(m0.z, select(0.0, abs(hoop), role == 0u)), max(m0.w, ox));
    if (reg == 0) {
      yr.x = max(yr.x, y_rat);
      if (role == 0u) { yr.y = max(yr.y, y_rat); }
    }
    yr.z = yr.z + m_o_bound;
    yr.w = yr.w + m_h2_prod;
    pm.x = pm.x + select(0.0, m_solid_live, reg == 0);
    pm.y = pm.y + select(0.0, m_solid_live, reg == 1);
    pm.z = pm.z + select(0.0, m_solid_live, reg == 2);
    pm.w = pm.w + m_steam_cons;

    c0.x = c0.x + select(0.0, 1.0, reg == 0);
    c0.y = c0.y + select(0.0, 1.0, reg == 1);
    c0.z = c0.z + select(0.0, 1.0, reg == 2);
    // Exact H2 moles from live mutated H2 gas mass accumulator (1 mg = 1e-3 g; 2.01588 g/mol H2)
    c0.w = c0.w + select(0.0, (f32(ph_q.y) * 1.0e-3) / 2.01588, is_zr);

    // Cross-sectional breach area ~ V^(2/3) for any melted/fractured tetrahedron!
    let area_b = select(0.0, pow(max(1e-9, vol), 0.6666667), reg > 0);
    if (role == 0u) {
      rt.x = max(rt.x, t_k); rs.x = max(rs.x, vm);
      ri.x = ri.x + select(0.0, 1.0, reg == 0); rb.x = rb.x + area_b;
      if (reg == 0) { misc.x = misc.x + hoop; misc.y = misc.y + 1.0; }
    } else if (role == 1u) {
      rt.y = max(rt.y, t_k); rs.y = max(rs.y, vm);
      ri.y = ri.y + select(0.0, 1.0, reg == 0); rb.y = rb.y + area_b;
    } else if (role == 2u) {
      rt.z = max(rt.z, t_k); rs.z = max(rs.z, vm);
      ri.z = ri.z + select(0.0, 1.0, reg == 0); rb.z = rb.z + area_b;
    } else {
      rt.w = max(rt.w, t_k); rs.w = max(rs.w, vm);
      ri.w = ri.w + select(0.0, 1.0, reg == 0); rb.w = rb.w + area_b;
    }
    misc.z = misc.z + select(0.0, mass + m_o_bound, reg > 0);
    misc.w = misc.w + mass;

    i = i + 64u;
  }

  sh_m0[lid] = m0; sh_c0[lid] = c0; sh_rt[lid] = rt; sh_rs[lid] = rs;
  sh_ri[lid] = ri; sh_rb[lid] = rb; sh_misc[lid] = misc; sh_yr[lid] = yr; sh_pm[lid] = pm; sh_pl[lid] = pl_r; sh_em[lid] = em_acc;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lid < stride) {
      sh_m0[lid] = max(sh_m0[lid], sh_m0[lid + stride]);
      sh_c0[lid] = sh_c0[lid] + sh_c0[lid + stride];
      sh_rt[lid] = max(sh_rt[lid], sh_rt[lid + stride]);
      sh_rs[lid] = max(sh_rs[lid], sh_rs[lid + stride]);
      sh_ri[lid] = sh_ri[lid] + sh_ri[lid + stride];
      sh_rb[lid] = sh_rb[lid] + sh_rb[lid + stride];
      sh_misc[lid] = sh_misc[lid] + sh_misc[lid + stride];
      let y0 = sh_yr[lid];
      let y1 = sh_yr[lid + stride];
      sh_yr[lid] = vec4<f32>(max(y0.x, y1.x), max(y0.y, y1.y), y0.z + y1.z, y0.w + y1.w);
      sh_pm[lid] = sh_pm[lid] + sh_pm[lid + stride];
      let p0 = sh_pl[lid];
      let p1 = sh_pl[lid + stride];
      sh_pl[lid] = vec4<f32>(max(p0.x, p1.x), max(p0.y, p1.y), min(p0.z, p1.z), max(p0.w, p1.w));
      sh_em[lid] = em_add(sh_em[lid], sh_em[lid + stride]).value;
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lid == 0u) {
    let rc = max(vec4<f32>(1.0), u.role_counts);
    let intact_frac = sh_ri[0] / rc;
    let avg_hoop0 = select(0.0, sh_misc[0].x / sh_misc[0].y, sh_misc[0].y > 0.5);
    let sf_min = clamp(1.0 / max(0.05, sh_yr[0].x), 0.1, 20.0);
    feedback_out[0] = sh_m0[0];
    feedback_out[1] = sh_c0[0];
    feedback_out[2] = sh_rt[0];
    feedback_out[3] = sh_rs[0];
    feedback_out[4] = intact_frac;
    feedback_out[5] = sh_rb[0];
    feedback_out[6] = vec4<f32>(avg_hoop0, sh_misc[0].z, sh_misc[0].w, 0.0);
    feedback_out[7] = vec4<f32>(sf_min, sh_yr[0].x, sh_yr[0].y, 0.0);
    // Pack exact 9-limb 2^-149 cross-phase stoichiometric mass ledger words into feedback_out[8..10]
    let em = sh_em[0];
    feedback_out[8] = vec4<f32>(bitcast<f32>(em.words[0]), bitcast<f32>(em.words[1]), bitcast<f32>(em.words[2]), bitcast<f32>(em.words[3]));
    feedback_out[9] = vec4<f32>(bitcast<f32>(em.words[4]), bitcast<f32>(em.words[5]), bitcast<f32>(em.words[6]), bitcast<f32>(em.words[7]));
    feedback_out[10] = vec4<f32>(bitcast<f32>(em.words[8]), 0.0, 0.0, 0.0);
    feedback_out[11] = vec4<f32>(0.0, 0.0, sh_yr[0].z, sh_yr[0].w); // [pcgConv, bbNormSq, oxideGainKg, h2MassKg]
    feedback_out[12] = sh_pm[0];                                    // [intactMassKg, moltenMassKg, shardMassKg, steamConsumedKg]
    feedback_out[13] = sh_pl[0];                                    // [maxPlasticStrain, maxPlasticHeatMWm3, minDetJ, maxDetJ]
  }
}
`,ye=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> scalars: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> feedback_out: array<vec4<f32>>;

var<workgroup> sh_d: array<vec4<f32>, 64>; // x = maxDispM, y = maxRadMm, z = sumRadMm, w = cnt

@compute @workgroup_size(64)
fn vol_reduce_node_disp(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lid = lid_v.x;
  let n = u.counts.x;
  var md = 0.0;
  var mr = 0.0;
  var sr = 0.0;
  var cnt = 0.0;
  var i = lid;
  loop {
    if (i >= n) { break; }
    let nd = nodes[i];
    let d = length(nd.disp_t.xyz);
    md = max(md, d);
    let rel = nd.rest_m.xyz - u.geom.xyz;
    let ax = u32(round(u.step_p.w));
    var ru = 0.0;
    if (ax == 0u) {
      let rl = max(1e-5, sqrt(rel.y * rel.y + rel.z * rel.z));
      ru = (nd.disp_t.y * rel.y + nd.disp_t.z * rel.z) / rl;
    } else if (ax == 1u) {
      let rl = max(1e-5, sqrt(rel.x * rel.x + rel.z * rel.z));
      ru = (nd.disp_t.x * rel.x + nd.disp_t.z * rel.z) / rl;
    } else {
      let rl = max(1e-5, sqrt(rel.x * rel.x + rel.y * rel.y));
      ru = (nd.disp_t.x * rel.x + nd.disp_t.y * rel.y) / rl;
    }
    let arm = abs(ru) * 1000.0;
    mr = max(mr, arm);
    sr = sr + arm;
    cnt = cnt + 1.0;
    i = i + 64u;
  }
  sh_d[lid] = vec4<f32>(md, mr, sr, cnt);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lid < s) {
      let a = sh_d[lid];
      let b = sh_d[lid + s];
      sh_d[lid] = vec4<f32>(max(a.x, b.x), max(a.y, b.y), a.z + b.z, a.w + b.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lid == 0u) {
    let avg_r = select(0.0, sh_d[0].z / sh_d[0].w, sh_d[0].w > 0.5);
    feedback_out[6].w = sh_d[0].x;
    feedback_out[10].y = avg_r;
    feedback_out[10].z = sh_d[0].y;
    feedback_out[10].w = scalars[1].z; // pcgRelResidual = ||r||/||b||
    feedback_out[11].x = scalars[1].w; // pcgConverged (1.0 if relRes <= 1e-2 or ||b||^2 <= 1e-18)
    feedback_out[11].y = scalars[1].x; // bbNormSq = ||b||^2
  }
}
`,be=`
${L}

@group(0) @binding(0) var<uniform> u: VolUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_tet: array<u32>;
@group(0) @binding(4) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(5) var<storage, read_write> wall_acc: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> solid_wall_grid: array<vec4<f32>>;

fn closest_pt_tri_wg(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> vec3<f32> {
  let ab = b - a;
  let ac = c - a;
  let ap = p - a;
  let d1 = dot(ab, ap);
  let d2 = dot(ac, ap);
  if (d1 <= 0.0 && d2 <= 0.0) { return a; }
  let bp = p - b;
  let d3 = dot(ab, bp);
  let d4 = dot(ac, bp);
  if (d3 >= 0.0 && d4 <= d3) { return b; }
  let vc = d1 * d4 - d3 * d2;
  if (vc <= 0.0 && d1 >= 0.0 && d3 <= 0.0) {
    let v = d1 / max(1e-12, d1 - d3);
    return a + v * ab;
  }
  let cp = p - c;
  let d5 = dot(ab, cp);
  let d6 = dot(ac, cp);
  if (d6 >= 0.0 && d5 <= d6) { return c; }
  let vb = d5 * d2 - d1 * d6;
  if (vb <= 0.0 && d2 >= 0.0 && d6 <= 0.0) {
    let w = d2 / max(1e-12, d2 - d6);
    return a + w * ac;
  }
  let va = d3 * d6 - d5 * d4;
  if (va <= 0.0 && (d4 - d3) >= 0.0 && (d5 - d6) >= 0.0) {
    let w = (d4 - d3) / max(1e-12, (d4 - d3) + (d5 - d6));
    return b + w * (c - b);
  }
  let denom = 1.0 / max(1e-12, va + vb + vc);
  let v = vb * denom;
  let w = vc * denom;
  return a + ab * v + ac * w;
}

@compute @workgroup_size(64)
fn vol_wall_grid_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= 18432u) { return; }
  atomicStore(&wall_acc[idx], 0u);
}

@compute @workgroup_size(64)
fn vol_wall_grid_raster(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ti = gid.x;
  if (ti >= u.counts.z) { return; }
  let e = tri_tet[ti];
  if (e >= u.counts.y) { return; }
  let reg = i32(round(tet_state[e].s1.x));
  // Melted (regime == 1) and fractured (regime == 2) tetrahedra DO NOT rasterize -> REAL 3D BREACH HOLE!
  if (reg != 0) { return; }

  let tri = tri_idx[ti];
  let n0 = nodes[tri.x];
  let n1 = nodes[tri.y];
  let n2 = nodes[tri.z];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;
  let t_wall = clamp((n0.disp_t.w + n1.disp_t.w + n2.disp_t.w) * 0.3333333, 1.8, 6500.0);
  let t_u32 = max(1u, u32(round(t_wall * 8.0)));

  let g_min = solid_wall_grid[18432u].xyz;
  let g_max = solid_wall_grid[18433u].xyz;
  let g_ext = max(vec3<f32>(1e-4), g_max - g_min);
  let cell_sz = g_ext / vec3<f32>(32.0, 24.0, 24.0);
  let half_diag = 0.62 * length(cell_sz);
  let rad2 = half_diag * half_diag;

  let bmin = min(p0, min(p1, p2)) - cell_sz * 0.55;
  let bmax = max(p0, max(p1, p2)) + cell_sz * 0.55;
  let u0 = clamp((bmin - g_min) / g_ext, vec3<f32>(0.0), vec3<f32>(0.9999));
  let u1 = clamp((bmax - g_min) / g_ext, vec3<f32>(0.0), vec3<f32>(0.9999));
  let ix0 = min(31u, u32(u0.x * 32.0));
  let iy0 = min(23u, u32(u0.y * 24.0));
  let iz0 = min(23u, u32(u0.z * 24.0));
  let ix1 = min(31u, min(ix0 + 7u, u32(u1.x * 32.0)));
  let iy1 = min(23u, min(iy0 + 7u, u32(u1.y * 24.0)));
  let iz1 = min(23u, min(iz0 + 7u, u32(u1.z * 24.0)));

  for (var iz = iz0; iz <= iz1; iz = iz + 1u) {
    let cz = g_min.z + (f32(iz) + 0.5) * cell_sz.z;
    for (var iy = iy0; iy <= iy1; iy = iy + 1u) {
      let cy = g_min.y + (f32(iy) + 0.5) * cell_sz.y;
      for (var ix = ix0; ix <= ix1; ix = ix + 1u) {
        let cx = g_min.x + (f32(ix) + 0.5) * cell_sz.x;
        let pc = vec3<f32>(cx, cy, cz);
        let q = closest_pt_tri_wg(pc, p0, p1, p2);
        let d = pc - q;
        if (dot(d, d) <= rad2) {
          let vidx = (iz * 24u + iy) * 32u + ix;
          atomicMax(&wall_acc[vidx], t_u32);
        }
      }
    }
  }
}

@compute @workgroup_size(64)
fn vol_wall_grid_resolve(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= 18432u) { return; }
  let tv = atomicLoad(&wall_acc[idx]);
  if (tv == 0u) {
    solid_wall_grid[idx] = vec4<f32>(0.0);
    return;
  }
  let ix = idx & 31u;
  let iy = (idx >> 5u) % 24u;
  let iz = idx / (32u * 24u);
  let oxm = select(0.0, select(0.0, 1.0, atomicLoad(&wall_acc[(iz * 24u + iy) * 32u + (ix - 1u)]) > 0u), ix > 0u);
  let oxp = select(0.0, select(0.0, 1.0, atomicLoad(&wall_acc[(iz * 24u + iy) * 32u + (ix + 1u)]) > 0u), ix < 31u);
  let oym = select(0.0, select(0.0, 1.0, atomicLoad(&wall_acc[(iz * 24u + (iy - 1u)) * 32u + ix]) > 0u), iy > 0u);
  let oyp = select(0.0, select(0.0, 1.0, atomicLoad(&wall_acc[(iz * 24u + (iy + 1u)) * 32u + ix]) > 0u), iy < 23u);
  let ozm = select(0.0, select(0.0, 1.0, atomicLoad(&wall_acc[((iz - 1u) * 24u + iy) * 32u + ix]) > 0u), iz > 0u);
  let ozp = select(0.0, select(0.0, 1.0, atomicLoad(&wall_acc[((iz + 1u) * 24u + iy) * 32u + ix]) > 0u), iz < 23u);
  // Outward occupancy gradient pointing from intact solid into open fluid/plasma
  let g = vec3<f32>(oxm - oxp, oym - oyp, ozm - ozp);
  let gl = length(g);
  let nrm = select(vec3<f32>(0.0), g / gl, gl > 1e-4);
  solid_wall_grid[idx] = vec4<f32>(nrm, f32(tv) * 0.125);
}
`;function xe(t,{facility:n=`tokamak`,geom:r={},matTable:i=null,worldOffset:c=[0,0,0],gpuCoupledMode:l=!1,pcgIterations:u=28,label:d=`ulg-vol-solids-${n}`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createMachineSolidAssemblySessionWebGpu requires a live WebGPU GPUDevice`);let f=ue(n,r,{matTable:i,worldOffset:c}),m=f.nodeCount,h=f.tetCount,g=f.triCount,_=Math.max(1,Math.ceil(m/64)),v=Math.max(1,Math.ceil(h/64)),y=p(t,{materialIds:f.matTable.rows.map(e=>e.id),memberCapacity:Math.max(64,h),regionCapacity:16,label:`${d}-a3`}),b=y.getResidentBuffers(),x=new Uint32Array(Math.max(1,g)*4);for(let e=0;e<g;e+=1){let t=f.triIdxBuf[e*4+3]&3,n=f.triIdxBuf[e*4+3]>>>4&3,r=f.triTetBuf[e]&134217727,i=f.tetMetaBuf[r*4+2]&8?1:0;x[e*4+0]=f.triIdxBuf[e*4+0],x[e*4+1]=f.triIdxBuf[e*4+1],x[e*4+2]=f.triIdxBuf[e*4+2],x[e*4+3]=(t|n<<2|i<<4|r<<5)>>>0}let S=(e,n,r=I.STORAGE|I.COPY_DST)=>{let i=ArrayBuffer.isView(n),a=Math.max(16,Math.ceil((i?n.byteLength:n)/16)*16),o=t.createBuffer({label:`${d}-${e}`,size:a,usage:r});return i&&t.queue.writeBuffer(o,0,n),o},C=S(`u`,672,I.UNIFORM|I.COPY_DST),w=S(`nodes`,f.nodeInitBuf,I.STORAGE|I.COPY_DST|I.COPY_SRC),T=S(`pcg`,m*176,I.STORAGE|I.COPY_DST),E=S(`wg-dots`,_*16,I.STORAGE),D=S(`scalars`,32,I.STORAGE),ee=S(`tet-idx`,f.tetIdxBuf),O=S(`tet-meta`,f.tetMetaBuf),k=S(`tet-rest`,f.tetRestBuf),A=S(`tet-props`,h*32,I.STORAGE),j=S(`tet-state`,f.tetStateInit,I.STORAGE|I.COPY_DST|I.COPY_SRC),M=S(`tet-plast`,h*32,I.STORAGE|I.COPY_DST),N=S(`tet-phase-mass`,f.tetPhaseMassInit,I.STORAGE|I.COPY_DST),F=S(`tet-debris-a`,f.tetDebrisInit,I.STORAGE|I.COPY_DST|I.COPY_SRC),ne=S(`tet-debris-b`,f.tetDebrisInit,I.STORAGE|I.COPY_DST|I.COPY_SRC),re=new Float32Array(Math.max(1,h)*4);for(let e=0;e<h;e+=1)re[e*4+0]=f.tetDebrisInit[e*8+0],re[e*4+1]=f.tetDebrisInit[e*8+1],re[e*4+2]=f.tetDebrisInit[e*8+2],re[e*4+3]=f.tetRestBuf[e*12+3];let ie=S(`tet-centroids`,re),ae=S(`tet-ext-load`,h*16,I.STORAGE|I.COPY_DST),oe=S(`tri-idx-packed`,x),se=S(`tri-idx-render`,f.triIdxBuf),ce=S(`tri-geom`,f.triGeomBuf),le=S(`tri-tet`,f.triTetBuf),de=S(`node-tet-off`,f.nodeTetOff),L=S(`node-tet-list`,f.nodeTetList),xe=S(`node-tri-off`,f.nodeTriOff),H=S(`node-tri-list`,f.nodeTriList),U=S(`feedback`,256,I.STORAGE|I.COPY_SRC|I.COPY_DST),W=S(`feedback-read`,256,I.MAP_READ|I.COPY_DST),G=S(`a3-ctrl-read`,48,I.MAP_READ|I.COPY_DST),K=[1/0,1/0,1/0],q=[-1/0,-1/0,-1/0];for(let e=0;e<m;e+=1){let t=f.nodeInitBuf[e*16+0],n=f.nodeInitBuf[e*16+1],r=f.nodeInitBuf[e*16+2];t<K[0]&&(K[0]=t),n<K[1]&&(K[1]=n),r<K[2]&&(K[2]=r),t>q[0]&&(q[0]=t),n>q[1]&&(q[1]=n),r>q[2]&&(q[2]=r)}for(let e=0;e<3;e+=1)Number.isFinite(K[e])||(K[e]=-5,q[e]=5),K[e]-=.45,q[e]+=.45;let J=new Float32Array(18434*4);J[73728]=K[0],J[73729]=K[1],J[73730]=K[2],J[73731]=32,J[73732]=q[0],J[73733]=q[1],J[73734]=q[2],J[73735]=6168;let Se=S(`wall-acc`,P*4,I.STORAGE|I.COPY_DST),Ce=S(`solid-wall-grid`,J,I.STORAGE|I.COPY_DST|I.COPY_SRC),Y=(e,n,r,i)=>a(t,{cacheKey:`ulg-vol-solids-${e}.v15`,label:`${d}-${e}`,code:n,entryPoint:r,bindings:i.map((e,t)=>s(t,e))}),we=Y(`pack-a3`,R,`pack_tet_a3_members`,[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`]),Te=Y(`apply-a3`,z,`apply_a3_props_and_ox`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`]),Ee=Y(`therm-pre`,fe,`vol_step_thermal_and_tet_rhs`,[`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),De=Y(`dep-heat`,pe,`vol_add_tet_heat_sources`,[`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`]),Oe=Y(`plast-rhs`,me,`vol_add_plastic_eigenstrain_rhs`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),ke=Y(`bound-tract`,he,`vol_add_boundary_tractions`,[`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),Ae=Y(`pcg-init`,ge,`vol_pcg_init`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`]),je=Y(`pcg-ap`,ge,`vol_pcg_ap`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`]),Me=Y(`pcg-rz0`,_e,`vol_pcg_reduce_rz0`,[`uniform`,`storage`,`storage`,`storage`,`storage`]),Ne=Y(`pcg-alpha`,_e,`vol_pcg_reduce_alpha`,[`uniform`,`storage`,`storage`,`storage`,`storage`]),Pe=Y(`pcg-xr`,_e,`vol_pcg_update_xr`,[`uniform`,`storage`,`storage`,`storage`,`storage`]),Fe=Y(`pcg-beta`,_e,`vol_pcg_reduce_beta`,[`uniform`,`storage`,`storage`,`storage`,`storage`]),X=Y(`pcg-upp`,_e,`vol_pcg_update_p`,[`uniform`,`storage`,`storage`,`storage`,`storage`]),Ie=Y(`newmark-up`,_e,`vol_newmark_update`,[`uniform`,`storage`,`storage`,`storage`,`storage`]),Le=Y(`stress-phase`,ve,`vol_eval_stress_phase_fracture`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`]),Re=Y(`debris`,B,`vol_step_debris_contacts`,[`uniform`,`read-only-storage`,`read-only-storage`,`storage`]),ze=Y(`reduce-fb`,V,`vol_reduce_feedback`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`,`read-only-storage`]),Be=Y(`reduce-disp`,ye,`vol_reduce_node_disp`,[`uniform`,`read-only-storage`,`read-only-storage`,`storage`]),Ve=Y(`wall-clear`,be,`vol_wall_grid_clear`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`]),He=Y(`wall-raster`,be,`vol_wall_grid_raster`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`]),Ue=Y(`wall-resolve`,be,`vol_wall_grid_resolve`,[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`]),Z=(e,n,r)=>o(t,{label:`${d}-bg-${e}`,layout:n.bindGroupLayout,entries:r.map((e,t)=>({binding:t,resource:{buffer:e}}))}),We=Z(`pack-a3`,we,[C,O,j,ae,b.membersBuf]),Ge=Z(`apply-a3`,Te,[C,b.matBuf,O,b.outPropsBuf,k,A,j,ae,N]),Ke=Z(`therm-pre`,Ee,[C,w,ee,k,A,de,L,T]),qe=Z(`dep-heat`,De,[C,w,k,ae,A,de,L,M]),Je=Z(`plast-rhs`,Oe,[C,k,M,de,L,T]),Ye=Z(`bound-tract`,ke,[C,w,oe,ce,ae,xe,H,T]),Xe=Z(`pcg`,Ae,[C,w,ee,k,de,L,T,E]),Ze=Z(`pcg-ops`,Me,[C,w,T,E,D]),Qe=Z(`stress-a`,Le,[C,w,ee,k,A,O,j,F,M]),$e=Z(`stress-b`,Le,[C,w,ee,k,A,O,j,ne,M]),et=Z(`debris-ab`,Re,[C,j,F,ne]),tt=Z(`debris-ba`,Re,[C,j,ne,F]),nt=Z(`reduce-a`,ze,[C,O,k,j,F,U,M,N]),rt=Z(`reduce-b`,ze,[C,O,k,j,ne,U,M,N]),it=Z(`reduce-disp`,Be,[C,w,D,U]),at=Z(`wall-grid`,Ve,[C,w,se,le,j,Se,Ce]),ot=Math.max(1,Math.ceil(g/64)),st=Math.ceil(P/64),Q={gpuCoupled:!!l,roleSinkT:[...f.nominalTempsK],roleHConv:n===`locomotive`?[650,2200,900,120]:n===`msr`?[850,400,14e3,220]:n===`rbmk`?[2400,350,600,450]:[280,280,450,650],roleHeatMWPerM3:[0,0,0,0],rolePressPa:[0,0,0,0],lorentzPressurePa:0,bFieldT:0,oxidizer01:+(n===`rbmk`),refreezeCoolGain:1.5};function ct(e={}){if(typeof e.gpuCoupled==`boolean`&&(Q.gpuCoupled=e.gpuCoupled),Array.isArray(e.roleSinkT))for(let t=0;t<4;t+=1)Number.isFinite(Number(e.roleSinkT[t]))&&(Q.roleSinkT[t]=Number(e.roleSinkT[t]));if(Array.isArray(e.roleHConv))for(let t=0;t<4;t+=1)Number.isFinite(Number(e.roleHConv[t]))&&(Q.roleHConv[t]=Number(e.roleHConv[t]));if(Array.isArray(e.roleHeatMWPerM3))for(let t=0;t<4;t+=1)Number.isFinite(Number(e.roleHeatMWPerM3[t]))&&(Q.roleHeatMWPerM3[t]=Number(e.roleHeatMWPerM3[t]));if(Array.isArray(e.rolePressPa))for(let t=0;t<4;t+=1)Number.isFinite(Number(e.rolePressPa[t]))&&(Q.rolePressPa[t]=Number(e.rolePressPa[t]));if(Number.isFinite(Number(e.internalPressureMPa))){let t=Math.max(0,Number(e.internalPressureMPa))*1e6;Q.rolePressPa[0]=t,Q.rolePressPa[1]=n===`locomotive`?t:0,Q.rolePressPa[2]=n===`tokamak`||n===`stellarator`?t:0,Q.rolePressPa[3]=Number.isFinite(Number(e.drumPressureMPa))?Math.max(0,Number(e.drumPressureMPa))*1e6:n===`rbmk`?Math.min(85e5,t):0}Number.isFinite(Number(e.drumPressureMPa))&&(Q.rolePressPa[3]=Math.max(0,Number(e.drumPressureMPa))*1e6),Number.isFinite(Number(e.lorentzPressureMPa))&&(Q.lorentzPressurePa=Math.max(0,Number(e.lorentzPressureMPa))*1e6),Number.isFinite(Number(e.bFieldT))&&(Q.bFieldT=Math.max(0,Number(e.bFieldT))),Number.isFinite(Number(e.steamOxidizer01))&&(Q.oxidizer01=Math.max(0,Math.min(1,Number(e.steamOxidizer01)))),Number.isFinite(Number(e.refreezeCoolGain))&&(Q.refreezeCoolGain=Math.max(.05,Number(e.refreezeCoolGain)))}let lt=new ArrayBuffer(672),ut=new Uint32Array(lt),$=new Float32Array(lt);$.set(f.bodyCentersF32,36);let dt=!0,ft=0,pt=!1,mt=null,ht=!1,gt=Object.freeze({schema:te,facility:n,nodeCount:m,tetCount:h,triCount:g,cellCount:h,solidCellCount:h,meltedCellCount:0,fracturedCellCount:0,maxTempK:Math.max(...f.nominalTempsK),maxVonMisesMPa:0,avgHoopMPa:0,avgHoopStressMPa:0,safetyFactor:20,maxYieldRatio:0,role0MaxYieldRatio:0,maxDispM:0,avgRadialExpansionMm:0,maxOxideFrac:0,h2GeneratedMoles:0,roleMaxTempK:[...f.nominalTempsK],roleMaxVonMisesMPa:[0,0,0,0],roleIntactFrac:[1,1,1,1],roleBreachAreaM2:[0,0,0,0],totalMassKg:f.totalMassKg,detachedMassKg:0,intactSolidMassKg:f.totalMassKg,moltenMassKg:0,fracturedMassKg:0,oxideOxygenGainKg:0,h2GasMassKg:0,steamConsumedMassKg:0,pcgRelResidual:0,pcgConverged:!0,pcgConvergenceDebt:!1,exactMassLedgerConserved:!0,a3Active:!0,a3FitCount:0,a3CachedLookups:0,a3DirectEvaluations:0,a3InterfaceRegions:0,trueVolumetric3dT4:!0,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function _t(e){ut[0]=m,ut[1]=h,ut[2]=g,ut[3]=_,$[4]=e,$[5]=f.floorY,$[6]=-9.81,$[7]=f.primaryAxis,$[8]=f.primaryCenter[0],$[9]=f.primaryCenter[1],$[10]=f.primaryCenter[2],$[11]=+!!Q.gpuCoupled;for(let e=0;e<4;e+=1)$[12+e]=Q.roleSinkT[e],$[16+e]=Q.roleHConv[e],$[20+e]=Q.roleHeatMWPerM3[e],$[24+e]=Q.rolePressPa[e];$[28]=Q.lorentzPressurePa,$[29]=Q.bFieldT,$[30]=Q.oxidizer01,$[31]=Q.refreezeCoolGain;for(let e=0;e<4;e+=1)$[32+e]=Math.max(1,f.roleTetCounts[e]);t.queue.writeBuffer(C,0,lt)}function vt(e){e.setPipeline(Ve.pipeline),e.setBindGroup(0,at),e.dispatchWorkgroups(st),e.setPipeline(He.pipeline),e.setBindGroup(0,at),e.dispatchWorkgroups(ot),e.setPipeline(Ue.pipeline),e.setBindGroup(0,at),e.dispatchWorkgroups(st)}_t(.05);{let e=t.createCommandEncoder({label:`${d}-wall-grid-init`}),n=e.beginComputePass({label:`${d}-wall-grid-init-pass`});vt(n),n.end(),t.queue.submit([e.finish()])}function yt(e,{substeps:t=1,dtS:n=.06,iterations:r=u,requestReadback:i=!1}={}){if(ht)return!1;let a=Math.max(1,Math.min(8,Math.trunc(t))),o=Math.max(.002,Math.min(.12,Number(n)/a)),s=Math.max(8,Math.min(256,Math.trunc(r)));_t(o);let c=!!(i&&!pt&&W.mapState===`unmapped`&&G.mapState===`unmapped`),l=e.beginComputePass({label:`${d}-vol-step`});for(let t=0;t<a;t+=1){l.setPipeline(we.pipeline),l.setBindGroup(0,We),l.dispatchWorkgroups(v),y.encodeStep(e,{membersBuffer:b.membersBuf,regionCount:16,memberCount:h,pass:l}),l.setPipeline(Te.pipeline),l.setBindGroup(0,Ge),l.dispatchWorkgroups(v),l.setPipeline(Ee.pipeline),l.setBindGroup(0,Ke),l.dispatchWorkgroups(_),l.setPipeline(De.pipeline),l.setBindGroup(0,qe),l.dispatchWorkgroups(_),l.setPipeline(Oe.pipeline),l.setBindGroup(0,Je),l.dispatchWorkgroups(_),l.setPipeline(ke.pipeline),l.setBindGroup(0,Ye),l.dispatchWorkgroups(_),l.setPipeline(Ae.pipeline),l.setBindGroup(0,Xe),l.dispatchWorkgroups(_),l.setPipeline(Me.pipeline),l.setBindGroup(0,Ze),l.dispatchWorkgroups(1);for(let e=0;e<s;e+=1)l.setPipeline(je.pipeline),l.setBindGroup(0,Xe),l.dispatchWorkgroups(_),l.setPipeline(Ne.pipeline),l.setBindGroup(0,Ze),l.dispatchWorkgroups(1),l.setPipeline(Pe.pipeline),l.setBindGroup(0,Ze),l.dispatchWorkgroups(_),l.setPipeline(Fe.pipeline),l.setBindGroup(0,Ze),l.dispatchWorkgroups(1),l.setPipeline(X.pipeline),l.setBindGroup(0,Ze),l.dispatchWorkgroups(_);l.setPipeline(Ie.pipeline),l.setBindGroup(0,Ze),l.dispatchWorkgroups(_),l.setPipeline(Le.pipeline),l.setBindGroup(0,dt?Qe:$e),l.dispatchWorkgroups(v),l.setPipeline(Re.pipeline),l.setBindGroup(0,dt?et:tt),l.dispatchWorkgroups(v),dt=!dt,ft+=1}return vt(l),l.setPipeline(ze.pipeline),l.setBindGroup(0,dt?nt:rt),l.dispatchWorkgroups(1),l.setPipeline(Be.pipeline),l.setBindGroup(0,it),l.dispatchWorkgroups(1),l.end(),c&&(pt=!0,e.copyBufferToBuffer(U,0,W,0,256),e.copyBufferToBuffer(b.controlBuf,0,G,0,48)),c}async function bt(){if(mt)try{await mt}catch{}return gt}function xt(){return pt?mt||(mt=(async()=>{try{if(await Promise.all([W.mapAsync(I.MAP_READ),G.mapAsync(I.MAP_READ)]),!ht){let t=W.getMappedRange(0,256),r=new Float32Array(t),i=new Uint32Array(t),a=new Uint32Array(G.getMappedRange(0,48)),o=!0;for(let e=0;e<9;e+=1)if(i[32+e]!==f.exactInitialMassWords[e]){o=!1;break}let s=Number.isFinite(r[43])?r[43]:1,c=r[44]>.5||s<=.01;gt=Object.freeze({schema:te,facility:n,nodeCount:m,tetCount:h,triCount:g,cellCount:h,maxTempK:r[0],maxVonMisesMPa:r[1],maxHoopRole0MPa:r[2],maxOxideFrac:r[3],solidCellCount:Math.round(r[4]),intactSolidCount:Math.round(r[4]),meltedCellCount:Math.round(r[5]),fracturedCellCount:Math.round(r[6]),h2GeneratedMoles:r[7],roleMaxTempK:[r[8],r[9],r[10],r[11]],roleMaxVonMisesMPa:[r[12],r[13],r[14],r[15]],roleIntactFrac:[r[16],r[17],r[18],r[19]],roleBreachAreaM2:[r[20],r[21],r[22],r[23]],avgHoopMPa:r[24],avgHoopStressMPa:r[24],detachedMassKg:r[25],totalMassKg:r[26],maxDispM:r[27],safetyFactor:r[28]>0?r[28]:20,maxYieldRatio:r[29],role0MaxYieldRatio:r[30],avgRadialExpansionMm:r[41],maxRadialExpansionMm:r[42],pcgRelResidual:s,pcgConverged:c,pcgConvergenceDebt:!c,oxideOxygenGainKg:r[46],h2GasMassKg:r[47],intactSolidMassKg:r[48],moltenMassKg:r[49],fracturedMassKg:r[50],steamConsumedMassKg:r[51],maxPlasticStrain:r[52],maxPlasticHeatMWm3:r[53],minDetJ:r[54],maxDetJ:r[55],exactMassLedgerConserved:o,a3Active:!0,a3DirectEvaluations:a[0]||0,a3CachedLookups:a[1]||0,a3FitCount:a[2]||0,a3RefusedFits:a[3]||0,a3InterfaceRegions:a[4]||0,trueVolumetric3dT4:!0,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{W.unmap()}catch{}try{G.unmap()}catch{}}catch(e){try{W.mapState===`mapped`&&W.unmap()}catch{}try{G.mapState===`mapped`&&G.unmap()}catch{}if(!ht&&e?.name!==`AbortError`)throw e}finally{pt=!1,mt=null}return gt})(),mt):Promise.resolve(gt)}async function St({substeps:e=2,dtS:n=.08,iterations:r=u,readTelemetry:i=!1}={}){if(ht)return gt;i&&await bt();let a=t.createCommandEncoder({label:`${d}-step-${ft}`}),o=yt(a,{substeps:e,dtS:n,iterations:r,requestReadback:i});return t.queue.submit([a.finish()]),o?xt():gt}function Ct(){return{nodeBuf:w,tetIdxBuf:ee,triIdxBuf:se,triTetBuf:le,tetMetaBuf:O,tetStateBuf:j,tetDebrisBuf:dt?F:ne,tetRestBuf:k,solidWallGridBuf:Ce,nodeCount:m,tetCount:h,triCount:g,cellCount:h,restBuf:k,stateBuf:j,stateBuffer:j}}function wt(){return Object.freeze({buffer:Ce,dims:Object.freeze([32,24,24]),voxelCount:P,min:Object.freeze([...K]),max:Object.freeze([...q])})}function Tt(){if(ht)return;y.resetAllRegions(),t.queue.writeBuffer(w,0,f.nodeInitBuf),t.queue.writeBuffer(T,0,new Float32Array(m*44)),t.queue.writeBuffer(k,0,f.tetRestBuf),t.queue.writeBuffer(j,0,f.tetStateInit),t.queue.writeBuffer(M,0,new Float32Array(h*8)),t.queue.writeBuffer(N,0,f.tetPhaseMassInit),t.queue.writeBuffer(F,0,f.tetDebrisInit),t.queue.writeBuffer(ne,0,f.tetDebrisInit),t.queue.writeBuffer(ae,0,new Float32Array(h*4)),dt=!0,ft=0,_t(.05);let e=t.createCommandEncoder({label:`${d}-wall-grid-reset`}),n=e.beginComputePass({label:`${d}-wall-grid-reset-pass`});vt(n),n.end(),t.queue.submit([e.finish()])}function Et(){if(!ht){ht=!0;try{y.dispose()}catch{}for(let e of[C,w,T,E,D,ee,O,k,A,j,M,N,F,ne,ie,ae,oe,se,ce,le,de,L,xe,H,U,W,G,Se,Ce])try{e?.destroy()}catch{}}}return Object.freeze({schema:te,facility:n,assembly:f,meshSummary:Object.freeze({nodeCount:m,tetCount:h,triCount:g}),nodeCount:m,tetCount:h,triCount:g,cellCount:h,setLoads:ct,resetState:Tt,encodeStep:yt,finishReadback:xt,flushPendingReadback:bt,step:St,getTelemetry:()=>gt,getExternalLoadBuffer:()=>ae,getFeedbackBuffer:()=>U,getTetCentroidBuffer:()=>ie,getTetMetaBuffer:()=>O,getTetDebrisBuffer:()=>dt?F:ne,getTetStateBuffer:()=>j,getSolidWallGridBuffer:()=>Ce,getSolidWallGridDescriptor:wt,getA3Sampler:()=>y,getResidentSolidRenderBuffers:Ct,dispose:Et})}var H=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),U=`
struct MagCoupleUniforms {
  counts: vec4<u32>,    // x = tet_count, y = particle_count, z = role3_count, w = facility_mode (0=tok,1=stel,2=acc)
  bs_rz: vec4<f32>,     // [rMin, rMax, zMin, zMax] of 64x12x12 raw Biot-Savart grid
  loads: vec4<f32>,     // x = p_vac_pa, y = neutron_mw_m3, z = coil_joule_mw_m3, w = strike_scale_kw
  geom: vec4<f32>,      // x = r0_or_ring_r, y = a_or_pipe_r, z = kappa, w = use_biot_and_bfallback (<0: use biot, >=0: b_fallback_t)
};

@group(0) @binding(0) var<uniform> u: MagCoupleUniforms;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> biot_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> tet_ext_load: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> strike_acc: array<atomic<u32>>;

${_}

@compute @workgroup_size(64)
fn mag_clear_and_lorentz(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  atomicStore(&strike_acc[e], 0u);
  let pos = tet_centroid[e].xyz;
  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;

  // Sample exact local 3D raw Biot-Savart magnetic field |B(x)| at this tetrahedron's world position!
  var b_mag = max(0.0, u.geom.w);
  if (u.geom.w < -0.5) {
    // Clamp sample coordinates cleanly into the live toroidal Biot-Savart grid bounds so outer coil casings
    // receive the real nearby conductor field (preserving azimuthal quench asymmetry!).
    let R = max(0.15, length(pos.xz));
    let R_cl = clamp(R, u.bs_rz.x, u.bs_rz.y);
    let Z_cl = clamp(pos.y, u.bs_rz.z, u.bs_rz.w);
    let sc = R_cl / R;
    let p_cl = vec3<f32>(pos.x * sc, Z_cl, pos.z * sc);
    let bs4 = sample_biot_savart_toroidal(p_cl, u.bs_rz);
    b_mag = bs4.w;
  }

  let p_lor = (b_mag * b_mag) / (2.0 * 1.256637e-6);
  let lor_eff = select(0.0, p_lor, (flags & 4u) != 0u);
  let p_eff = select(0.0, u.loads.x, (flags & 2u) != 0u);

  var q_base = 0.0;
  if (role == 0u) {
    q_base = u.loads.z; // Live superconducting coil quench Joule heating [MW/m^3]
  } else if (role == 2u) {
    q_base = u.loads.y; // Live fusion neutron volumetric heating in blanket / first wall [MW/m^3]
  }
  tet_ext_load[e] = vec4<f32>(q_base, p_eff, lor_eff, 0.0);
}
`,W=`
struct MagCoupleUniforms {
  counts: vec4<u32>,
  bs_rz: vec4<f32>,
  loads: vec4<f32>,
  geom: vec4<f32>,
};

struct PicParticle {
  pos_e: vec4<f32>,    // xyz = pos, w = energy_kev_or_vis
  vel_sp: vec4<f32>,   // xyz = vel, w = species_or_role
  meta_orb: vec4<f32>, // x = psi_or_dr, y = vpar_or_dz, z = bounces_or_turns, w = hit_or_lost_flag
};

@group(0) @binding(0) var<uniform> u: MagCoupleUniforms;
@group(0) @binding(1) var<storage, read> particles: array<PicParticle>;
@group(0) @binding(2) var<storage, read> role3_ids: array<u32>;
@group(0) @binding(3) var<storage, read_write> strike_acc: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read> macro_state: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mag_deposit_pic_strikes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.y || u.counts.z == 0u) { return; }

  let pt = particles[i];
  let mode = u.counts.w;
  let hit_flag = pt.meta_orb.w;
  var strike_kw = 0.0;

  // Unified physical macroparticle exhaust energy flux [kW / particle] directly from live GPU macro_state[2].y (P_exhaust MW)
  // across BOTH Tokamak and Stellarator (ZERO 163x per-facility arbitrary multiplier!).
  let has_gpu_macro = (mode == 0u || mode == 1u) && (arrayLength(&macro_state) >= 4u) && (macro_state[3].w > 0.5);
  let p_exh_mw = select(max(1.0, u.loads.w), max(0.5, macro_state[2].y), has_gpu_macro);
  let w_macro_kw = (p_exh_mw * 1000.0) / max(1.0, f32(u.counts.y));

  if (mode == 2u) {
    // LHC Accelerator: lost beam macroparticles (role < 1.5) deposit stored kinetic energy W_beam / (N_beam * tau_dep) onto 3D W collimator!
    if (pt.vel_sp.w < 1.5 && hit_flag > 0.5) {
      let e_rel = clamp(pt.pos_e.w / 10.0, 0.2, 2.5);
      strike_kw = e_rel * max(1.0, u.loads.w);
    }
  } else {
    // Tokamak / Stellarator: live PIC particles striking wall/divertor OR streaming along open lower-X / island SOL field lines!
    let rn_p = (length(pt.pos_e.xz) - u.geom.x) / max(0.15, u.geom.y);
    let zn_p = pt.pos_e.y / max(0.15, u.geom.y * u.geom.z);
    let rho2_geom = rn_p * rn_p + zn_p * zn_p;
    let is_wall_hit = hit_flag > 0.5;
    let is_lower_sol = (rho2_geom > 0.46) && (zn_p < -0.44);
    if (is_wall_hit || is_lower_sol) {
      // Decode preserved pre-respawn strike kinetic energy when latched in hit_flag (> 1.0), else live particle energy!
      let e_impact = select(pt.pos_e.w, (hit_flag - 1.0) * 20.0, hit_flag > 1.01);
      let e_ref = max(1.0, select(10.0, macro_state[0].x, has_gpu_macro));
      let e_ratio = clamp(e_impact / e_ref, 0.15, 6.0);
      // Direct wall/divertor impact transfers full macroparticle impulse; open-SOL parallel streaming transfers tau_par/tau_E share
      let flux_share = select(5.5, 95.0, is_wall_hit);
      strike_kw = e_ratio * flux_share * w_macro_kw;
    }
  }

  if (strike_kw > 0.01) {
    var phi = atan2(pt.pos_e.z, pt.pos_e.x);
    if (phi < 0.0) { phi = phi + 6.28318530718; }
    let r3_n = u.counts.z;
    let base_idx = u32(floor((phi / 6.28318530718) * f32(r3_n))) % r3_n;
    let slot = (base_idx + (i & 3u)) % r3_n;
    let target_tet = role3_ids[slot];
    let add_u = u32(clamp(strike_kw * 10.0, 1.0, 2000000.0));
    atomicAdd(&strike_acc[target_tet], add_u);
  }
}
`,G=`
struct MagCoupleUniforms {
  counts: vec4<u32>,
  bs_rz: vec4<f32>,
  loads: vec4<f32>,
  geom: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: MagCoupleUniforms;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> strike_acc: array<u32>;
@group(0) @binding(3) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mag_finalize_ext_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }
  let acc = f32(strike_acc[e]) * 0.1; // kW deposited into this tet
  if (acc > 0.0) {
    let vol = max(1.0e-5, tet_centroid[e].w);
    // Volumetric power density [MW/m^3] = (kW * 1e-3) / V_e (28 mm ITER W monoblock / LHC collimator)
    let q_strike_mw_m3 = clamp((acc * 1.0e-3) / vol, 0.0, 25000.0);
    tet_ext_load[e].x = tet_ext_load[e].x + q_strike_mw_m3;
  }
}
`;function K(e,{machineSolids:t,particlesBuffer:n,particleCount:r,macroStateBuffer:i=null,facility:c=`tokamak`,label:l=`ulg-mag-solid-coupler-${c}`}={}){let u=t.tetCount,d=t.assembly,f=d.tetMetaBuf,p=d.tetDebrisInit,m=[0,0,0,0],h=d.tetRestBuf;for(let e=0;e<u;e+=1){let t=f[e*4+1];t<4&&(m[t]+=Math.max(0,Number(h[e*12+3])||0))}let g=Math.max(.05,m[0]),_=[];for(let e=0;e<u;e+=1)if(f[e*4+1]===3){let t=Math.atan2(p[e*8+2],p[e*8+0]);t<0&&(t+=Math.PI*2),_.push({e,phi:t})}_.sort((e,t)=>e.phi-t.phi);let v=_.length,y=new Uint32Array(Math.max(1,v));for(let e=0;e<v;e+=1)y[e]=_[e].e;let b=e.createBuffer({label:`${l}-u`,size:64,usage:H.UNIFORM|H.COPY_DST}),x=e.createBuffer({label:`${l}-acc`,size:Math.max(16,u*4),usage:H.STORAGE}),S=e.createBuffer({label:`${l}-r3ids`,size:Math.max(16,y.byteLength),usage:H.STORAGE|H.COPY_DST});e.queue.writeBuffer(S,0,y);let C=e.createBuffer({label:`${l}-dummy-biot`,size:16,usage:H.STORAGE}),w=e.createBuffer({label:`${l}-dummy-macro`,size:64,usage:H.STORAGE}),T=a(e,{cacheKey:`ulg-couple-mag-clear-lor.v1`,label:`${l}-clear-lor`,code:U,entryPoint:`mag_clear_and_lorentz`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`read-only-storage`),s(4,`storage`),s(5,`storage`)]}),E=a(e,{cacheKey:`ulg-couple-mag-strike.v19`,label:`${l}-strike`,code:W,entryPoint:`mag_deposit_pic_strikes`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`storage`),s(4,`read-only-storage`)]}),D=a(e,{cacheKey:`ulg-couple-mag-final.v3`,label:`${l}-final`,code:G,entryPoint:`mag_finalize_ext_loads`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`storage`)]}),ee=n=>o(e,{layout:T.bindGroupLayout,label:`${l}-bg-clear`,entries:[{binding:0,resource:{buffer:b}},{binding:1,resource:{buffer:t.getTetCentroidBuffer()}},{binding:2,resource:{buffer:t.getTetMetaBuffer()}},{binding:3,resource:{buffer:n}},{binding:4,resource:{buffer:t.getExternalLoadBuffer()}},{binding:5,resource:{buffer:x}}]}),O=C,k=ee(O),A=o(e,{layout:E.bindGroupLayout,label:`${l}-bg-strike`,entries:[{binding:0,resource:{buffer:b}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:S}},{binding:3,resource:{buffer:x}},{binding:4,resource:{buffer:i||w}}]}),j=o(e,{layout:D.bindGroupLayout,label:`${l}-bg-final`,entries:[{binding:0,resource:{buffer:b}},{binding:1,resource:{buffer:t.getTetCentroidBuffer()}},{binding:2,resource:{buffer:x}},{binding:3,resource:{buffer:t.getExternalLoadBuffer()}}]}),M=c===`accelerator`?2:+(c===`stellarator`),N=new ArrayBuffer(64),te=new Uint32Array(N),P=new Float32Array(N),F=Math.max(1,Math.ceil(u/64)),ne=Math.max(1,Math.ceil(r/64)),I=!1;function re(t,{biotGridBuf:n=null,rzBounds:i=[1,10,-4,4],useBiot:a=!1,pVacPa:o=101325,neutronWallMWm3:s=0,coilJouleMWm3:c=0,strikeEnergyScaleKW:d=6.5,r0OrRingR:f=6.2,aOrPipeR:p=2,kappa:m=1.7,bFallbackT:h=5.3}={}){if(I)return;let g=a&&n?n:C;g!==O&&(O=g,k=ee(O)),te[0]=u,te[1]=r,te[2]=v,te[3]=M,P[4]=i[0],P[5]=i[1],P[6]=i[2],P[7]=i[3],P[8]=o,P[9]=s,P[10]=c,P[11]=d,P[12]=f,P[13]=p,P[14]=m,P[15]=a&&n?-1:Math.max(0,h),e.queue.writeBuffer(b,0,N);let _=t.beginComputePass({label:`${l}-pass`});_.setPipeline(T.pipeline),_.setBindGroup(0,k),_.dispatchWorkgroups(F),_.setPipeline(E.pipeline),_.setBindGroup(0,A),_.dispatchWorkgroups(ne),_.setPipeline(D.pipeline),_.setBindGroup(0,j),_.dispatchWorkgroups(F),_.end()}function ie(){if(!I){I=!0;for(let e of[b,x,S,C,w])try{e?.destroy()}catch{}}}return Object.freeze({encodeDeposit:re,dispose:ie,role0VolumeM3:g,roleVolumesM3:Object.freeze([...m])})}var q=`
struct LocoCoupleU {
  counts: vec4<u32>,  // x = tet_count, y = dyn_count, z = 0, w = 0
  geom: vec4<f32>,    // x = firebox_x_split (-1.85), y = crown_y (2.55), z = water_seed_count, w = 0
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = temp_k, y = melt_frac, z = damage, w = regime (1=sph_liq, 2=solid, 3=vapor)
};

@group(0) @binding(0) var<uniform> u: LocoCoupleU;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> slot_roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> zone_acc: array<atomic<u32>>;
// zone_acc: [0]=fb_wet_h2o_cnt, [1]=boiler_wet_h2o_cnt, [2]=fb_rad_kw_m2_sum, [3]=fb_hot_cnt,
//           [4]=flue_rad_kw_m2_sum, [5]=flue_hot_cnt

@compute @workgroup_size(64)
fn loco_clear_couple_acc(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 8u) {
    atomicStore(&zone_acc[gid.x], 0u);
  }
}

@compute @workgroup_size(64)
fn loco_sample_wcsph_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.y) { return; }

  let wp = world_parts[i];
  let role = slot_roles[i];
  let reg = u32(round(wp.thermo.w));
  let t_k = wp.thermo.x;
  let px = wp.pos_r.x;
  let py = wp.pos_r.y;

  if (role == 2u) {
    // Live pressurized H2O liquid coverage (skip parked reserve slots!)
    let is_parked = (reg == 3u && py > 3.70 && px > 2.68);
    if (!is_parked && reg == 1u) {
      if (px < u.geom.x + 0.35) {
        atomicAdd(&zone_acc[0], 1u);
      } else {
        atomicAdd(&zone_acc[1], 1u);
      }
    }
  } else if (role == 0u || role == 1u) {
    // Live coal char & combustion exhaust gas Stefan-Boltzmann radiative + convective flux!
    let is_parked = (px > 3.12 && t_k < 330.0);
    if (!is_parked && t_k > 460.0) {
      let tk = clamp(t_k * 0.001, 0.46, 3.2);
      // Real Stefan-Boltzmann q_rad = eps * sigma * (T_gas^4 - T_wall^4) [kW/m^2] + convective term!
      let q_rad_kw = 56.70374 * 0.84 * max(0.0, tk * tk * tk * tk - 0.0915) + max(0.0, t_k - 550.0) * 0.065;
      let q_u = u32(clamp(q_rad_kw * 10.0, 1.0, 100000.0));
      if (px < u.geom.x + 0.15) {
        atomicAdd(&zone_acc[2], q_u);
        atomicAdd(&zone_acc[3], 1u);
      } else {
        atomicAdd(&zone_acc[4], q_u);
        atomicAdd(&zone_acc[5], 1u);
      }
    }
  }
}
`,J=`
struct LocoCoupleU {
  counts: vec4<u32>,
  geom: vec4<f32>,
};

struct TetState {
  s0: vec4<f32>,
  s1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoCoupleU;
@group(0) @binding(1) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(3) var<storage, read> boiler_man: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> zone_acc: array<u32>;
@group(0) @binding(5) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn loco_finalize_ext_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let t_tet = tet_state[e].s0.x;

  // LIVE GPU-to-GPU gauge pressure directly from boiler_man[0].x [bar -> Pa]!
  // At 0 bar gauge -> exact 0.00 Pa -> 0.00 MPa hoop; at 20 bar gauge -> 2.0 MPa -> 83.5 MPa 3D Lamé hoop!
  let p_gauge_pa = max(0.0, boiler_man[0].x) * 1.0e5;
  let p_eff = select(0.0, p_gauge_pa, (flags & 2u) != 0u);

  let water_seed = max(12.0, u.geom.z);
  let fb_wet_cnt = f32(zone_acc[0]);
  let bl_wet_cnt = f32(zone_acc[1]);
  let fb_hot_cnt = f32(zone_acc[3]);
  let fl_hot_cnt = f32(zone_acc[5]);

  // Continuous live physical water-film coverage over the Copper firebox crown sheet!
  // Zero binary trigger & zero phantom forward-barrel cooling: transitions smoothly from full
  // nucleate-boiling cooling (wet_cov=1) to uncooled coal-radiation exposure (wet_cov=0) strictly
  // as liquid WCSPH H2O resting over the crown sheet (x < -1.50) boils away!
  let wet_cov_fb = clamp(fb_wet_cnt / max(6.0, water_seed * 0.16), 0.0, 1.0);
  let avg_q_fb_kw_m2 = select(0.0, (f32(zone_acc[2]) * 0.1) / fb_hot_cnt, fb_hot_cnt > 0.5);
  let avg_q_fl_kw_m2 = select(0.0, (f32(zone_acc[4]) * 0.1) / fl_hot_cnt, fl_hot_cnt > 0.5);

  var q_mw_m3 = 0.0;
  if (role == 1u) {
    // Authentic SNCF 242 A 1 Belpaire Copper firebox plate (16 mm thick): real radiative flux / thickness
    // minus continuous nucleate-boiling removal (ZERO artificial dryout multiplier!)
    let q_in_mw = (avg_q_fb_kw_m2 * 1.0e-3) / 0.016;
    let h_boil = 18500.0 * wet_cov_fb;
    let t_sat = max(373.15, boiler_man[2].z);
    let q_cool_mw = (h_boil * max(0.0, t_tet - t_sat) * 1.0e-6) / 0.016;
    q_mw_m3 = max(0.0, q_in_mw - q_cool_mw);
  } else if (role == 0u || role == 2u) {
    let q_fl_mw = (avg_q_fl_kw_m2 * 1.0e-3) / 0.022;
    q_mw_m3 = max(0.0, q_fl_mw * 0.12);
  }

  tet_ext_load[e] = vec4<f32>(q_mw_m3, p_eff, 0.0, 0.0);
}
`;function Se(e,{machineSolids:t,boilerManifoldBuf:n,worldPartsBuf:r,slotRolesBuf:i,dynCount:c,waterSeedCount:l=144,label:u=`ulg-loco-solid-coupler`}={}){let d=t.tetCount,f=e.createBuffer({label:`${u}-u`,size:32,usage:H.UNIFORM|H.COPY_DST}),p=e.createBuffer({label:`${u}-acc`,size:32,usage:H.STORAGE}),m=a(e,{cacheKey:`ulg-couple-loco-clear.v1`,label:`${u}-clear`,code:q,entryPoint:`loco_clear_couple_acc`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`storage`)]}),h=a(e,{cacheKey:`ulg-couple-loco-sample.v1`,label:`${u}-sample`,code:q,entryPoint:`loco_sample_wcsph_loads`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`storage`)]}),g=a(e,{cacheKey:`ulg-couple-loco-final.v3`,label:`${u}-final`,code:J,entryPoint:`loco_finalize_ext_loads`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`read-only-storage`),s(4,`read-only-storage`),s(5,`storage`)]}),_=o(e,{layout:h.bindGroupLayout,label:`${u}-bg-sample`,entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:r}},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:p}}]}),v=o(e,{layout:g.bindGroupLayout,label:`${u}-bg-final`,entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:t.getTetMetaBuffer()}},{binding:2,resource:{buffer:t.getTetStateBuffer()}},{binding:3,resource:{buffer:n}},{binding:4,resource:{buffer:p}},{binding:5,resource:{buffer:t.getExternalLoadBuffer()}}]}),y=new ArrayBuffer(32);new Uint32Array(y,0,4).set([d,c,0,0]),new Float32Array(y,16,4).set([-1.85,2.55,l,0]),e.queue.writeBuffer(f,0,y);let b=Math.max(1,Math.ceil(c/64)),x=Math.max(1,Math.ceil(d/64)),S=!1;function C(e){if(S)return;let t=e.beginComputePass({label:`${u}-pass`});t.setPipeline(m.pipeline),t.setBindGroup(0,_),t.dispatchWorkgroups(1),t.setPipeline(h.pipeline),t.setBindGroup(0,_),t.dispatchWorkgroups(b),t.setPipeline(g.pipeline),t.setBindGroup(0,v),t.dispatchWorkgroups(x),t.end()}function w(){if(!S){S=!0;try{f.destroy()}catch{}try{p.destroy()}catch{}}}return Object.freeze({encodeDeposit:C,dispose:w})}var Ce=`
struct MsrCoupleU {
  counts: vec4<u32>,  // x = tet_count, y = dyn_count, z = 0, w = 0
  phys: vec4<f32>,    // x = rho_flibe (1940), y = thaw_heater_mw_m3 (ONLY when explicit electric thaw coil ON!), z = 0, w = 0
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: MsrCoupleU;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> zone_acc: array<atomic<u32>>;
// zone_acc: [0]=core_salt_cnt, [1]=core_t_sum, [2]=plug_contact_cnt, [3]=plug_contact_t_sum,
//           [4]=dump_salt_cnt, [5]=dump_t_sum

@compute @workgroup_size(64)
fn msr_clear_couple_acc(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 8u) { atomicStore(&zone_acc[gid.x], 0u); }
}

@compute @workgroup_size(64)
fn msr_sample_wcsph_salt(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.y) { return; }
  if (roles[i] != 1u) { return; } // Live molten FLiBe fuel salt only!
  let wp = world_parts[i];
  let py = wp.pos_r.y;
  let r = length(wp.pos_r.xz);
  let t_u = u32(clamp(wp.thermo.x, 300.0, 2200.0));
  if (py <= -4.18) {
    atomicAdd(&zone_acc[4], 1u);
    atomicAdd(&zone_acc[5], t_u);
  } else {
    atomicAdd(&zone_acc[0], 1u);
    atomicAdd(&zone_acc[1], t_u);
    if (py <= -0.6 && r < 2.2) {
      atomicAdd(&zone_acc[2], 1u);
      atomicAdd(&zone_acc[3], t_u);
    }
  }
}
`,Y=`
struct MsrCoupleU {
  counts: vec4<u32>,
  phys: vec4<f32>,
};

struct TetState {
  s0: vec4<f32>,
  s1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: MsrCoupleU;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(4) var<storage, read> zone_acc: array<u32>;
@group(0) @binding(5) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn msr_finalize_ext_loads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  let pos = tet_centroid[e].xyz;
  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let t_tet = tet_state[e].s0.x;

  let core_n = f32(zone_acc[0]);
  let t_core = select(620.0, f32(zone_acc[1]) / core_n, core_n > 0.5);
  let plug_n = f32(zone_acc[2]);
  let t_above_plug = select(t_core, f32(zone_acc[3]) / plug_n, plug_n > 0.5);
  let dump_n = f32(zone_acc[4]);
  let t_dump = select(380.0, f32(zone_acc[5]) / dump_n, dump_n > 0.5);

  let rho_flibe = max(1200.0, u.phys.x);
  // Real hydrostatic pressure from live molten FLiBe column + 1 atm He cover gas!
  let salt_frac = clamp(core_n / max(10.0, f32(u.counts.y) * 0.45), 0.0, 1.0);
  let head_m = max(0.0, (2.8 - pos.y) * salt_frac);
  let p_hyd_pa = 1.01325e5 + rho_flibe * 9.81 * head_m;
  let p_eff = select(0.0, p_hyd_pa, (flags & 2u) != 0u);

  var q_mw_m3 = 0.0;
  if (role == 0u) {
    // Hastelloy-N primary vessel: real forced-salt convection from live WCSPH FLiBe (wall thickness 0.075 m)
    q_mw_m3 = max(0.0, (1800.0 * (t_core - t_tet) * 1.0e-6) / 0.075);
  } else if (role == 2u) {
    // 14 mm ORNL MSRE flattened solid FLiBe Freeze Plug wafer: pure physical salt convection from live molten FLiBe resting above!
    // ZERO blackout fake heater: melts on blackout ONLY because forced air-blower convection shuts off!
    let h_salt = select(85.0, 15000.0, core_n > 4.0);
    q_mw_m3 = max(0.0, (h_salt * (t_above_plug - t_tet) * 1.0e-6) / 0.014) + max(0.0, u.phys.y);
  } else if (role == 3u && dump_n > 2.0) {
    // Copper passive dump-tank radiator fins receiving drained hot FLiBe heat
    q_mw_m3 = max(0.0, (1200.0 * (t_dump - t_tet) * 1.0e-6) / 0.030);
  }

  tet_ext_load[e] = vec4<f32>(q_mw_m3, p_eff, 0.0, 0.0);
}
`;function we(e,{machineSolids:t,worldPartsBuf:n,rolesBuf:r,dynCount:i,rhoFlibe:c=1940,label:l=`ulg-msr-solid-coupler`}={}){let u=t.tetCount,d=e.createBuffer({label:`${l}-u`,size:32,usage:H.UNIFORM|H.COPY_DST}),f=e.createBuffer({label:`${l}-acc`,size:32,usage:H.STORAGE}),p=a(e,{cacheKey:`ulg-couple-msr-clear.v1`,label:`${l}-clear`,code:Ce,entryPoint:`msr_clear_couple_acc`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`storage`)]}),m=a(e,{cacheKey:`ulg-couple-msr-sample.v1`,label:`${l}-sample`,code:Ce,entryPoint:`msr_sample_wcsph_salt`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`storage`)]}),h=a(e,{cacheKey:`ulg-couple-msr-final.v4`,label:`${l}-final`,code:Y,entryPoint:`msr_finalize_ext_loads`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`read-only-storage`),s(4,`read-only-storage`),s(5,`storage`)]}),g=o(e,{layout:m.bindGroupLayout,label:`${l}-bg-sample`,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:f}}]}),_=o(e,{layout:h.bindGroupLayout,label:`${l}-bg-final`,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t.getTetCentroidBuffer()}},{binding:2,resource:{buffer:t.getTetMetaBuffer()}},{binding:3,resource:{buffer:t.getTetStateBuffer()}},{binding:4,resource:{buffer:f}},{binding:5,resource:{buffer:t.getExternalLoadBuffer()}}]}),v=new ArrayBuffer(32),y=new Uint32Array(v,0,4),b=new Float32Array(v,16,4),x=Math.max(1,Math.ceil(i/64)),S=Math.max(1,Math.ceil(u/64)),C=!1;function w(t,{thawElectricCoilMWPerM3:n=0}={}){if(C)return;y.set([u,i,0,0]),b.set([c,Math.max(0,n),0,0]),e.queue.writeBuffer(d,0,v);let r=t.beginComputePass({label:`${l}-pass`});r.setPipeline(p.pipeline),r.setBindGroup(0,g),r.dispatchWorkgroups(1),r.setPipeline(m.pipeline),r.setBindGroup(0,g),r.dispatchWorkgroups(x),r.setPipeline(h.pipeline),r.setBindGroup(0,_),r.dispatchWorkgroups(S),r.end()}function T(){if(!C){C=!0;try{d.destroy()}catch{}try{f.destroy()}catch{}}}return Object.freeze({encodeDeposit:w,dispose:T})}var Te=`
struct RbmkCoupleU {
  counts: vec4<u32>,  // x = tet_count, y = 12, z = 12, w = 12
  bounds: vec4<f32>,  // x = core_width_m (6.0), y = core_y0 (0.25), z = core_h (4.70), w = 0
};

struct CoreCell {
  neut: vec4<f32>,    // x = phi1, y = phi2, z = i135, w = xe135
  th: vec4<f32>,      // x = t_fuel_k, y = void_f, z = p_chan_mpa, w = rupt
};

struct TetState {
  s0: vec4<f32>,
  s1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: RbmkCoupleU;
@group(0) @binding(1) var<storage, read> tet_centroid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(4) var<storage, read> core_cells: array<CoreCell>;
@group(0) @binding(5) var<storage, read> rbmk_mech: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> tet_ext_load: array<vec4<f32>>;

@compute @workgroup_size(64)
fn rbmk_deposit_neutronics_to_solids(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= u.counts.x) { return; }

  let pos = tet_centroid[e].xyz;
  let tmeta = tet_meta[e];
  let role = min(3u, tmeta.y);
  let flags = tmeta.z;
  let t_tet = tet_state[e].s0.x;

  // Map 3D tet centroid directly into the live 12x12x12 3D GPU 2-group neutronics grid!
  let fx = clamp((pos.x / u.bounds.x + 0.5) * 12.0, 0.0, 11.99);
  let fy = clamp(((pos.y - u.bounds.y) / u.bounds.z) * 12.0, 0.0, 11.99);
  let fz = clamp((pos.z / u.bounds.x + 0.5) * 12.0, 0.0, 11.99);
  let c_idx = (u32(fy) * 12u + u32(fz)) * 12u + u32(fx);

  let cell = core_cells[c_idx];
  let phi2 = max(0.0, cell.neut.y);
  let t_fuel = max(340.0, cell.th.x);
  let void_f = clamp(cell.th.y, 0.0, 1.0);
  // UNCLAMPED real channel pressure directly from 3D GPU neutronics (ZERO Math.min(34, ...)!)
  let p_chan_pa = max(1.01325e5, cell.th.z * 1.0e6);
  let p_drum_pa = max(1.01325e5, rbmk_mech[3].w * 1.0e6);

  var q_mw_m3 = 0.0;
  var p_pa = 0.0;
  var ox = 0.0;

  if (role == 0u) {
    // 4 mm Zr-2.5%Nb fuel pressure tube: continuous gap conduction + exact Stefan-Boltzmann T^4 fuel-to-tube radiation + channel pressure + steam oxidizer!
    p_pa = select(0.0, p_chan_pa, (flags & 2u) != 0u);
    let h_gap = mix(420.0, 2600.0, clamp((t_fuel - 850.0) / 1400.0, 0.0, 1.0)) * (0.45 + 0.55 * void_f);
    let q_gap_mw = max(0.0, (h_gap * max(0.0, t_fuel - t_tet) * 1.0e-6) / 0.004);
    let tf2 = t_fuel * t_fuel;
    let tt2 = t_tet * t_tet;
    let q_rad_gap_mw = max(0.0, (0.78 * 5.670374e-8 * (tf2 * tf2 - tt2 * tt2) * 1.0e-6) / 0.004) * (0.35 + 0.65 * void_f);
    let q_gam_mw = phi2 * 4.5; // Direct gamma/neutron heating in Zircaloy wall
    q_mw_m3 = q_gap_mw + q_rad_gap_mw + q_gam_mw;
    ox = clamp(0.18 + 0.82 * void_f, 0.0, 1.0);
  } else if (role == 1u) {
    // Graphite moderator column: gamma/neutron slowing-down volumetric heating
    q_mw_m3 = phi2 * 2.2;
    p_pa = select(0.0, 1.01325e5, (flags & 2u) != 0u);
  } else if (role == 2u) {
    // UO2 fuel pellets: direct volumetric fission power density!
    q_mw_m3 = phi2 * 36.0;
    p_pa = select(0.0, p_chan_pa, (flags & 2u) != 0u);
  } else {
    // Twin Fe70Cr19Ni11 steel steam separator drums: separate real drum steam pressure!
    p_pa = select(0.0, p_drum_pa, (flags & 2u) != 0u);
    q_mw_m3 = 0.0;
  }

  tet_ext_load[e] = vec4<f32>(q_mw_m3, p_pa, 0.0, ox);
}
`;function Ee(e,{machineSolids:t,rbmkMechBuf:n,label:r=`ulg-rbmk-solid-coupler`}={}){let i=t.tetCount,c=e.createBuffer({label:`${r}-u`,size:32,usage:H.UNIFORM|H.COPY_DST}),l=new ArrayBuffer(32);new Uint32Array(l,0,4).set([i,12,12,12]),new Float32Array(l,16,4).set([6,.25,4.7,0]),e.queue.writeBuffer(c,0,l);let u=a(e,{cacheKey:`ulg-couple-rbmk-neut.v2`,label:`${r}-dep`,code:Te,entryPoint:`rbmk_deposit_neutronics_to_solids`,bindings:[s(0,`uniform`),s(1,`read-only-storage`),s(2,`read-only-storage`),s(3,`read-only-storage`),s(4,`read-only-storage`),s(5,`read-only-storage`),s(6,`storage`)]}),d=new WeakMap,f=i=>{let a=d.get(i);return a||(a=o(e,{layout:u.bindGroupLayout,label:`${r}-bg`,entries:[{binding:0,resource:{buffer:c}},{binding:1,resource:{buffer:t.getTetCentroidBuffer()}},{binding:2,resource:{buffer:t.getTetMetaBuffer()}},{binding:3,resource:{buffer:t.getTetStateBuffer()}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:n}},{binding:6,resource:{buffer:t.getExternalLoadBuffer()}}]}),d.set(i,a)),a},p=Math.max(1,Math.ceil(i/64)),m=!1;function h(e,t){if(m||!t)return;let n=e.beginComputePass({label:`${r}-pass`});n.setPipeline(u.pipeline),n.setBindGroup(0,f(t)),n.dispatchWorkgroups(p),n.end()}function g(){if(!m){m=!0;try{c.destroy()}catch{}}}return Object.freeze({encodeDeposit:h,dispose:g})}var De=`
struct SolidRenderUniforms {
  view_proj: mat4x4<f32>,
  // xyz = camera eye, w = time_s
  cam_pos: vec4<f32>,
  // xyz = camera right, w = disp_exag
  cam_right: vec4<f32>,
  // xyz = camera up, w = radius_scale
  cam_up: vec4<f32>,
  // x = stress_overlay (0/1), y = opacity, z = main_lights (0/1), w = light_mode (0/1)
  viz: vec4<f32>,
  // x = cutaway_half_rad, y = cutaway_center_rad, z = axis_mode (0=y-vert, 1=x-horiz), w = cutaway_enabled
  cutaway: vec4<f32>,
  // x = wire_gain, y = cutaway_center_y_offset, z = pad, w = pad
  extra: vec4<f32>,
  // 16 ULG Gate 1-2 derived PBR material slots (2 vec4/slot = 32 vec4s)
  mat_pbr: array<vec4<f32>, 32>,
};

struct FeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  bc_aux: vec4<f32>,
  h_mat:  vec4<f32>,
};

struct TetState {
  s0: vec4<f32>, // temp_k, melt_h, damage, oxide_f
  s1: vec4<f32>, // regime, von_mises_mpa, hoop_mpa, strain_norm
};

struct TetDebris {
  pos_rad: vec4<f32>, // xyz = live pos, w = rad
  vel_mass: vec4<f32>,
};

fn solid_stress_palette(sr: f32) -> vec3<f32> {
  let t = clamp(sr, 0.0, 1.25);
  let c0 = vec3<f32>(0.04, 0.22, 0.72);
  let c1 = vec3<f32>(0.04, 0.76, 0.64);
  let c2 = vec3<f32>(0.92, 0.76, 0.06);
  let c3 = vec3<f32>(1.30, 0.14, 0.04);
  if (t < 0.35) { return mix(c0, c1, t / 0.35); }
  if (t < 0.72) { return mix(c1, c2, (t - 0.35) / 0.37); }
  return mix(c2, c3, clamp((t - 0.72) / 0.38, 0.0, 1.0));
}

fn cutaway_clips(p: vec3<f32>, cut: vec4<f32>, center_y_off: f32) -> bool {
  if (cut.w <= 0.5 || cut.x <= 0.02) { return false; }
  var ang = atan2(p.z, p.x);
  if (cut.z > 0.5) { ang = atan2(p.z, p.y - center_y_off); }
  var d = ang - cut.y;
  d = d - 6.2831853 * floor((d + 3.14159265) / 6.2831853);
  return abs(d) < cut.x;
}
`,Oe=`
${m}
${De}

@group(0) @binding(0) var<uniform> u: SolidRenderUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_tet: array<u32>;
@group(0) @binding(4) var<storage, read> tet_state: array<TetState>;

struct VolVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) bary: vec3<f32>,
  // x = temp_k, y = strain_norm, z = mat_idx_f32, w = oxide_f
  @location(3) metrics: vec4<f32>,
};

@vertex
fn vs_vol_mesh(@builtin(vertex_index) vid: u32) -> VolVsOut {
  let tid = vid / 3u;
  let corner = vid % 3u;
  let ti = tri_idx[tid];
  let tet_id = tri_tet[tid];
  let ts = tet_state[tet_id];
  let regime = i32(round(ts.s1.x));

  var out: VolVsOut;
  if (regime != 0) {
    // Real in-place volumetric ablation: detached/melted tetrahedron opens a true 3D hole!
    out.clip_pos = vec4<f32>(0.0, 0.0, -2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.bary = vec3<f32>(1.0, 0.0, 0.0);
    out.metrics = vec4<f32>(300.0, 0.0, 0.0, 0.0);
    return out;
  }

  let exag = u.cam_right.w;
  let n0 = nodes[ti.x];
  let n1 = nodes[ti.y];
  let n2 = nodes[ti.z];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz * exag;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz * exag;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz * exag;

  let cr = cross(p1 - p0, p2 - p0);
  let cl = length(cr);
  let wn = select(vec3<f32>(0.0, 1.0, 0.0), cr / cl, cl > 1e-8);

  var wp = p0;
  var tk = n0.disp_t.w;
  var bary = vec3<f32>(1.0, 0.0, 0.0);
  if (corner == 1u) { wp = p1; tk = n1.disp_t.w; bary = vec3<f32>(0.0, 1.0, 0.0); }
  else if (corner == 2u) { wp = p2; tk = n2.disp_t.w; bary = vec3<f32>(0.0, 0.0, 1.0); }

  let mat_id = (ti.w >> 8u) & 0x3fu;
  out.clip_pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.bary = bary;
  out.metrics = vec4<f32>(tk, ts.s1.w, f32(mat_id), ts.s0.w);
  return out;
}

@fragment
fn fs_vol_mesh(in: VolVsOut) -> @location(0) vec4<f32> {
  if (cutaway_clips(in.world_pos, u.cutaway, u.extra.y)) { discard; }
  let V = normalize(u.cam_pos.xyz - in.world_pos);
  let N = normalize(in.world_n);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);

  let mat_slot = min(15u, u32(max(0.0, round(in.metrics.z))));
  let p0 = u.mat_pbr[mat_slot * 2u];
  let p1 = u.mat_pbr[mat_slot * 2u + 1u];
  var albedo = p0.xyz;
  let rough = clamp(p0.w, 0.10, 0.94);
  var f0 = p1.xyz;
  var metal = clamp(p1.w, 0.0, 0.96);

  // Dark ZrO2 ceramic oxide crust darkening on oxidized Zircaloy tubes!
  let ox = clamp(in.metrics.w, 0.0, 1.0);
  if (ox > 0.02) {
    albedo = mix(albedo, vec3<f32>(0.09, 0.10, 0.12), ox * 0.72);
    metal = metal * (1.0 - ox * 0.65);
  }

  let stress_on = u.viz.x > 0.5;
  let st_col = solid_stress_palette(in.metrics.y * 0.95);
  if (stress_on) {
    albedo = mix(albedo, st_col, 0.78);
  }

  let main_l = clamp(u.viz.z, 0.0, 1.0);
  let light_mode = clamp(u.viz.w, 0.0, 1.0);
  let hall = mix(0.03, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.24, 0.32, 0.42), vec3<f32>(0.90, 0.88, 0.84), light_mode) * hall;
  let sky_hor = mix(vec3<f32>(0.12, 0.16, 0.24), vec3<f32>(0.76, 0.74, 0.70), light_mode) * hall;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.40, 0.38, 0.36), light_mode) * hall;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metal, rough, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metal, rough, vec3<f32>(2.3, 2.25, 2.15) * hall);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metal, rough, vec3<f32>(0.75, 0.95, 1.25) * hall);

  // Live per-tetrahedron Planck incandescence above 920 K
  let tk = in.metrics.x;
  if (tk > 920.0) {
    let ramp = smoothstep(920.0, 1300.0, tk);
    col = col + ulg_thermal_emission_lin(tk, 0.0) * (0.28 + 0.95 * ramp);
  }

  // Crisp tetrahedral wireframe + stress X-Ray emission when Stress X-Ray is enabled!
  if (stress_on) {
    let edge_d = min(in.bary.x, min(in.bary.y, in.bary.z));
    let wire = (1.0 - smoothstep(0.015, 0.065, edge_d)) * clamp(u.extra.x, 0.0, 1.0);
    col = col + st_col * (0.24 + 0.45 * clamp(in.metrics.y, 0.0, 1.0));
    col = mix(col, st_col * 1.45 + vec3<f32>(0.12), wire * 0.55);
  }

  return vec4<f32>(col, clamp(u.viz.y, 0.05, 1.0));
}
`,ke=`
${m}
${De}

@group(0) @binding(0) var<uniform> u: SolidRenderUniforms;
@group(0) @binding(1) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(3) var<storage, read> tet_debris: array<TetDebris>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
  @location(2) params0: vec4<f32>, // temp_k, strain_norm, regime_f32, mat_idx_f32
  @location(3) params1: vec4<f32>, // oxide_f, melt_h, angle_rad, pad
};

@vertex
fn vs_solid_cell(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let tmeta = tet_meta[iid];
  let st = tet_state[iid];
  let deb = tet_debris[iid];
  let regime = i32(round(st.s1.x));

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  var out: VsOut;

  // Render ONLY detached molten droplets (regime 1) & fractured ballistic shards (regime 2)!
  if (regime == 0) {
    out.clip_pos = vec4<f32>(0.0, 0.0, -2.0, 1.0);
    out.quad_uv = uv;
    out.world_pos = vec3<f32>(0.0);
    out.params0 = vec4<f32>(0.0);
    out.params1 = vec4<f32>(0.0);
    return out;
  }

  let wp = deb.pos_rad.xyz;
  let r_base = max(0.06, deb.pos_rad.w * max(0.45, u.cam_up.w));
  let rad = select(r_base * 1.15, r_base * 0.92, regime == 1);
  // Static crystal fracture facet angle from element id (ZERO fake time-driven tumble spin!)
  let facet_ang = f32(iid % 13u) * 0.4833219;
  let c_t = cos(facet_ang);
  let s_t = sin(facet_ang);
  let rot_uv = select(uv, vec2<f32>(uv.x * c_t - uv.y * s_t, uv.x * s_t + uv.y * c_t), regime == 2);

  let world_pt = wp + u.cam_right.xyz * (rot_uv.x * rad) + u.cam_up.xyz * (rot_uv.y * rad);
  out.clip_pos = u.view_proj * vec4<f32>(world_pt, 1.0);
  out.quad_uv = uv;
  out.world_pos = world_pt;
  out.params0 = vec4<f32>(st.s0.x, st.s1.w, f32(regime), f32(tmeta.x));
  out.params1 = vec4<f32>(st.s0.w, st.s0.y, facet_ang, 0.0);
  return out;
}

@fragment
fn fs_solid_cell(in: VsOut) -> @location(0) vec4<f32> {
  let regime = i32(round(in.params0.z));
  if (regime == 0 || cutaway_clips(in.world_pos, u.cutaway, u.extra.y)) { discard; }

  let uv = in.quad_uv;
  let r2 = dot(uv, uv);
  if (regime == 2) {
    // Angular crystalline fractured shard silhouette
    let hex_d = max(abs(uv.x) * 0.92 + abs(uv.y) * 0.55, abs(uv.y) * 0.95);
    if (hex_d > 0.88) { discard; }
  } else {
    if (r2 > 1.0) { discard; }
  }

  let nz = sqrt(max(0.02, 1.0 - min(0.98, r2)));
  let V = normalize(u.cam_pos.xyz - in.world_pos);
  let N = normalize(u.cam_right.xyz * uv.x + u.cam_up.xyz * uv.y + V * nz);

  let mat_slot = min(15u, u32(max(0.0, round(in.params0.w))));
  let p0 = u.mat_pbr[mat_slot * 2u];
  let p1 = u.mat_pbr[mat_slot * 2u + 1u];
  var albedo = p0.xyz;
  let rough = select(clamp(p0.w, 0.14, 0.92), 0.12, regime == 1);
  let f0 = p1.xyz;
  let metal = clamp(p1.w, 0.0, 0.96);

  let main_l = clamp(u.viz.z, 0.0, 1.0);
  let light_mode = clamp(u.viz.w, 0.0, 1.0);
  let hall = mix(0.05, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.25, 0.33, 0.45), vec3<f32>(0.90, 0.88, 0.84), light_mode) * hall;
  let sky_hor = mix(vec3<f32>(0.12, 0.16, 0.24), vec3<f32>(0.76, 0.74, 0.70), light_mode) * hall;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.40, 0.38, 0.36), light_mode) * hall;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  var col = ulg_pbr_env_hemi(N, V, albedo, f0, metal, rough, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N, V, L1, albedo, f0, metal, rough, vec3<f32>(2.4, 2.35, 2.25) * hall);

  // Live Planck blackbody glow on hot molten droplets & glowing fractured shards!
  let tk = in.params0.x;
  if (tk > 780.0) {
    col = col + ulg_thermal_emission_lin(tk, 0.0) * select(1.45, 2.25, regime == 1);
  }
  return vec4<f32>(col, 1.0);
}
`;function Ae(e,{colorFormat:t=`rgba16float`,depthFormat:n=`depth24plus`,label:r=`ulg-machine-solid-renderer`}={}){let i=e.createBuffer({label:`${r}-u`,size:672,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),a=e.createShaderModule({label:`${r}-vol-mod`,code:Oe}),o=e.createBindGroupLayout({label:`${r}-vol-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),s=e.createRenderPipeline({label:`${r}-vol-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:a,entryPoint:`vs_vol_mesh`},fragment:{module:a,entryPoint:`fs_vol_mesh`,targets:[{format:t,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:n,depthWriteEnabled:!0,depthCompare:`less-equal`}}),c=e.createShaderModule({label:`${r}-deb-mod`,code:ke}),l=e.createBindGroupLayout({label:`${r}-deb-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),d=e.createRenderPipeline({label:`${r}-deb-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),vertex:{module:c,entryPoint:`vs_solid_cell`},fragment:{module:c,entryPoint:`fs_solid_cell`,targets:[{format:t}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:n,depthWriteEnabled:!0,depthCompare:`less`}}),f=new WeakMap,p=new WeakMap,m=new WeakMap,h=new Float32Array(168);function g(e,t=null){let n=e?.assembly?.matTable;if(n&&Array.isArray(n.rows)&&n.rows.length>0){let e=m.get(n);return e||(e=u(n.rows.map(e=>e.id)),m.set(n,e)),e}return t}function _({viewProj:t,eye:n,camRight:r=[1,0,0],camUp:a=[0,1,0],timeS:o=0,dispExag:s=3,showStressOverlay:c=!1,opacity:l=.86,radiusScale:u=1,cutawayRad:d=0,cutawayCenterRad:f=0,cutawayAxis:p=`y`,cutawayCenterOffset:m=3.05,mainLights:g=!0,lightMode:_=!1,wireGain:v=.65,paletteFloat32:y=null}){if(h.set(t,0),h.set([n[0],n[1],n[2],o],16),h.set([r[0],r[1],r[2],s],20),h.set([a[0],a[1],a[2],u],24),h.set([+!!c,l,+!!g,+!!_],28),h.set([d*.5,f,+(p===`x`),+(d>.02)],32),h.set([v,Number.isFinite(Number(m))?Number(m):3.05,0,0],36),y){let e=Math.min(128,y.length);for(let t=0;t<e;t+=1)h[40+t]=y[t]}e.queue.writeBuffer(i,0,h)}function v(t,n,a={}){if(!n||typeof n.getResidentSolidRenderBuffers!=`function`)return;let c=n.getResidentSolidRenderBuffers();if(!c?.tetStateBuf||!c?.tetMetaBuf)return;let u=g(n,a.paletteFloat32||null);if(_({...a,paletteFloat32:u}),a.drawVolumetricMesh&&c.nodeBuf&&c.triIdxBuf&&c.triTetBuf&&c.triCount>0){let n=f.get(c.nodeBuf);n||(n=e.createBindGroup({label:`${r}-vol-bg`,layout:o,entries:[{binding:0,resource:{buffer:i}},{binding:1,resource:{buffer:c.nodeBuf}},{binding:2,resource:{buffer:c.triIdxBuf}},{binding:3,resource:{buffer:c.triTetBuf}},{binding:4,resource:{buffer:c.tetStateBuf}}]}),f.set(c.nodeBuf,n)),t.setPipeline(s),t.setBindGroup(0,n),t.draw(c.triCount*3)}if(c.tetDebrisBuf&&c.tetCount>0){let n=p.get(c.tetDebrisBuf);n||(n=e.createBindGroup({label:`${r}-deb-bg`,layout:l,entries:[{binding:0,resource:{buffer:i}},{binding:1,resource:{buffer:c.tetMetaBuf}},{binding:2,resource:{buffer:c.tetStateBuf}},{binding:3,resource:{buffer:c.tetDebrisBuf}}]}),p.set(c.tetDebrisBuf,n)),t.setPipeline(d),t.setBindGroup(0,n),t.draw(6,c.tetCount)}}function y(){try{i.destroy()}catch{}}return Object.freeze({drawMachineSolids:v,dispose:y})}export{Ee as a,xe as c,A as d,w as f,_ as h,we as i,F as l,g as m,Se as n,P as o,h as p,K as r,de as s,Ae as t,N as u};
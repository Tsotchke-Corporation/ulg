import{C as e}from"./peercomputeCore-D92Vyha_.js";import{f as t,m as n,s as r}from"./managedGpuDevice-SEMtv7Gn.js";import{t as i}from"./ClosureRegistry-x4wt2jX-.js";import{f as a}from"./canonicalMaterialLookup-DLcnwq7z.js";import{r as o,t as s}from"./dynamicsContinuumBridge-C4mlqC_c.js";import{i as c,o as l,t as u}from"./materialDynamicsBank-V1UqGdLe.js";import{a as d,c as f,i as p,l as m,n as h,o as g,r as _,s as v,t as y}from"./hybridRigidSphDynamicsGpu-BoSlZdmR.js";import{i as b,n as x,r as S,t as C}from"./webgpuCompat-Cd24itW3.js";import{t as w}from"./ulgFacetedShardGeometry-DtloI5aw.js";import{t as T}from"./simulationModuleRegistry-1bxWjkHc.js";var E=`peercompute.ulg.mesh-rigid-particles.v1`,D=Object.freeze({Gear:10,Torus:11,GripperJaw:12,Crucible:13,Beam:14,Arch:15});function O(e,t,n){let r=Math.hypot(e,t,n);return r<1e-12?[0,1,0]:[e/r,t/r,n/r]}function k(e){if(e instanceof Uint32Array)return{indices:e,indexFormat:`uint32`};if(e.length%2!=0){let t=new Uint16Array(e.length+1);return t.set(e),t[e.length]=e[e.length-1]||0,{indices:t,indexFormat:`uint16`,drawIndexCount:e.length}}return{indices:e,indexFormat:`uint16`,drawIndexCount:e.length}}function A(e,t,{smoothNormals:n=!1,flipWinding:r=!1}={}){let i=Math.floor(t.length/3),a=Math.floor(e.length/3);if(i<=0||a<=0)throw Error(`buildInterleavedMesh requires at least one valid triangle`);if(n){let n=new Float32Array(a*3),o=new Uint32Array(i*3);for(let a=0;a<i;a+=1){let i=t[a*3+0],s=r?t[a*3+2]:t[a*3+1],c=r?t[a*3+1]:t[a*3+2];o[a*3+0]=i,o[a*3+1]=s,o[a*3+2]=c;let l=e[i*3+0],u=e[i*3+1],d=e[i*3+2],f=e[s*3+0],p=e[s*3+1],m=e[s*3+2],h=e[c*3+0],g=e[c*3+1],_=e[c*3+2],v=f-l,y=p-u,b=m-d,x=h-l,S=g-u,C=_-d,w=y*C-b*S,T=b*x-v*C,E=v*S-y*x;for(let e of[i,s,c])n[e*3+0]+=w,n[e*3+1]+=T,n[e*3+2]+=E}let s=new Float32Array(a*6);for(let t=0;t<a;t+=1){let[r,i,a]=O(n[t*3+0],n[t*3+1],n[t*3+2]);s[t*6+0]=e[t*3+0],s[t*6+1]=e[t*3+1],s[t*6+2]=e[t*3+2],s[t*6+3]=r,s[t*6+4]=i,s[t*6+5]=a}let{indices:c,indexFormat:l,drawIndexCount:u}=k(a<=65535?new Uint16Array(o):o);return{vertices:s,indices:c,indexFormat:l,indexCount:u??c.length,positions:Float32Array.from(e),triangles:o}}let o=i*3,s=new Float32Array(o*6),c=new Uint32Array(o),l=new Float32Array(o*3);for(let n=0;n<i;n+=1){let i=t[n*3+0],a=r?t[n*3+2]:t[n*3+1],o=r?t[n*3+1]:t[n*3+2],u=[e[i*3+0],e[i*3+1],e[i*3+2]],d=[e[a*3+0],e[a*3+1],e[a*3+2]],f=[e[o*3+0],e[o*3+1],e[o*3+2]],p=d[0]-u[0],m=d[1]-u[1],h=d[2]-u[2],g=f[0]-u[0],_=f[1]-u[1],v=f[2]-u[2],[y,b,x]=O(m*v-h*_,h*g-p*v,p*_-m*g),S=[u,d,f];for(let e=0;e<3;e+=1){let t=n*3+e;c[t]=t,l[t*3+0]=S[e][0],l[t*3+1]=S[e][1],l[t*3+2]=S[e][2],s[t*6+0]=S[e][0],s[t*6+1]=S[e][1],s[t*6+2]=S[e][2],s[t*6+3]=y,s[t*6+4]=b,s[t*6+5]=x}}let{indices:u,indexFormat:d,drawIndexCount:f}=k(o<=65535?new Uint16Array(c):c);return{vertices:s,indices:u,indexFormat:d,indexCount:f??u.length,positions:l,triangles:c}}function j(e,t=[0,0,0]){let[n,r,i]=t,a=new Float32Array(e.vertices),o=a.length/6;for(let e=0;e<o;e+=1)a[e*6+0]-=n,a[e*6+1]-=r,a[e*6+2]-=i;let s=e.positions?new Float32Array(e.positions):new Float32Array(o*3);if(e.positions)for(let e=0;e<s.length;e+=3)s[e+0]-=n,s[e+1]-=r,s[e+2]-=i;else for(let e=0;e<o;e+=1)s[e*3+0]=a[e*6+0],s[e*3+1]=a[e*6+1],s[e*3+2]=a[e*6+2];return{...e,vertices:a,positions:s}}function M(e,{targetRadius:t=1,smoothNormals:n=!1,flipWinding:r=!1}={}){if(typeof e!=`string`||!e.trim())throw Error(`parseObjMesh requires non-empty Wavefront OBJ text`);let i=[],a=[],o=e.split(/\r?\n/);for(let e of o){let t=e.trim();if(!t||t.startsWith(`#`))continue;let n=t.split(/\s+/),r=n[0];if(r===`v`&&n.length>=4){let e=Number(n[1]),t=Number(n[2]),r=Number(n[3]);Number.isFinite(e)&&Number.isFinite(t)&&Number.isFinite(r)&&i.push(e,t,r)}else if(r===`f`&&n.length>=4){let e=i.length/3,t=[];for(let r=1;r<n.length;r+=1){let i=n[r].split(`/`)[0],a=Number.parseInt(i,10);!Number.isFinite(a)||a===0||(a=a>0?a-1:e+a,a>=0&&a<e&&t.push(a))}for(let e=1;e+1<t.length;e+=1)a.push(t[0],t[e],t[e+1])}}if(i.length<9||a.length<3)throw Error(`parseObjMesh found no valid vertices/faces in OBJ payload`);let s=1/0,c=1/0,l=1/0,u=-1/0,d=-1/0,f=-1/0;for(let e=0;e<i.length;e+=3)i[e]<s&&(s=i[e]),i[e]>u&&(u=i[e]),i[e+1]<c&&(c=i[e+1]),i[e+1]>d&&(d=i[e+1]),i[e+2]<l&&(l=i[e+2]),i[e+2]>f&&(f=i[e+2]);let p=.5*(s+u),m=.5*(c+d),h=.5*(l+f),g=1e-6;for(let e=0;e<i.length;e+=3){let t=Math.hypot(i[e]-p,i[e+1]-m,i[e+2]-h);t>g&&(g=t)}let _=(Number(t)>0?Number(t):1)/g,v=new Float32Array(i.length);for(let e=0;e<i.length;e+=3)v[e+0]=(i[e+0]-p)*_,v[e+1]=(i[e+1]-m)*_,v[e+2]=(i[e+2]-h)*_;return A(v,new Uint32Array(a),{smoothNormals:n,flipWinding:r})}function N(e,t,n){let r=e.length,i=t?t.length:0,a=[],o=[],s=(e,t,n)=>o.push(e,t,n),c=(e,t,n)=>{let r=a.length/3;return a.push(e,t,n),r};if(i===0){let t=0,i=0;for(let n of e)t+=n[0],i+=n[1];t/=r,i/=r;let a=c(t,i,n),o=c(t,i,-n),l=e.map(e=>c(e[0],e[1],n)),u=e.map(e=>c(e[0],e[1],-n));for(let e=0;e<r;e+=1){let t=(e+1)%r;s(a,l[e],l[t]),s(o,u[t],u[e]),s(l[e],u[e],u[t]),s(l[e],u[t],l[t])}}else{let i=e.map(e=>c(e[0],e[1],n)),a=e.map(e=>c(e[0],e[1],-n)),o=t.map(e=>c(e[0],e[1],n)),l=t.map(e=>c(e[0],e[1],-n));for(let e=0;e<r;e+=1){let t=(e+1)%r;s(o[e],i[e],i[t]),s(o[e],i[t],o[t]),s(l[e],a[t],a[e]),s(l[e],l[t],a[t]),s(i[e],a[e],a[t]),s(i[e],a[t],i[t]),s(o[e],o[t],l[t]),s(o[e],l[t],l[e])}}return A(new Float32Array(a),new Uint32Array(o),{smoothNormals:!1})}function ee({teeth:e=8,outerRadius:t=1.05,rootRadius:n=.72,holeRadius:r=.24,thickness:i=.38}={}){let a=Math.max(5,Math.min(24,Math.trunc(e))),o=[],s=[],c=a*4;for(let e=0;e<c;e+=1){let i=Math.floor(e/4),l=e%4,u=i/a*Math.PI*2,d=Math.PI*2/a,f=u,p=n;l===0?(f=u+d*.06,p=n):l===1?(f=u+d*.22,p=t):l===2?(f=u+d*.48,p=t):(f=u+d*.64,p=n),o.push([Math.cos(f)*p,Math.sin(f)*p]);let m=e/c*Math.PI*2;s.push([Math.cos(m)*r,Math.sin(m)*r])}return N(o,r>.04?s:null,i*.5)}function te({majorRadius:e=.85,minorRadius:t=.28,radialSegs:n=24,tubularSegs:r=12}={}){let i=[],a=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2,s=Math.cos(o),c=Math.sin(o);for(let n=0;n<r;n+=1){let a=n/r*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=e+t*o;i.push(u*s,t*l,u*c)}}for(let e=0;e<n;e+=1){let t=(e+1)%n;for(let n=0;n<r;n+=1){let i=(n+1)%r,o=e*r+n,s=t*r+n,c=t*r+i,l=e*r+i;a.push(o,c,s,o,l,c)}}return A(new Float32Array(i),new Uint32Array(a),{smoothNormals:!0})}function P({length:e=1.65,width:t=.34,thickness:n=.36,tipHook:r=.52,side:i=1}={}){let a=i>=0?1:-1,o=e*.5,s=t*.5,c=[[-a*s,o],[a*s,o],[a*s,-o],[-a*(s+r),-o],[-a*(s+r),-o+t*.88],[-a*s,-o+t*.88]];return N(a>=0?c.reverse():c,null,n*.5)}function F({outerRadius:e=1.15,wallThickness:t=.24,height:n=1.15,segments:r=18}={}){let i=e,a=Math.max(.15,e-t),o=n*.5,s=-o+t,c=[],l=[],u=(e,t,n)=>{let r=c.length/3;return c.push(e,t,n),r},d=u(0,-o,0),f=u(0,s,0),p=[],m=[],h=[],g=[];for(let e=0;e<r;e+=1){let t=e/r*Math.PI*2,n=Math.cos(t),c=Math.sin(t);p.push(u(i*n,-o,i*c)),m.push(u(i*n,o,i*c)),h.push(u(a*n,o,a*c)),g.push(u(a*n,s,a*c))}for(let e=0;e<r;e+=1){let t=(e+1)%r;l.push(p[e],m[e],m[t]),l.push(p[e],m[t],p[t]),l.push(m[e],h[e],h[t]),l.push(m[e],h[t],m[t]),l.push(h[e],g[e],g[t]),l.push(h[e],g[t],h[t]),l.push(f,g[t],g[e]),l.push(d,p[e],p[t])}return A(new Float32Array(c),new Uint32Array(l),{smoothNormals:!1})}function I({halfExtents:e=[1.1,.24,.26]}={}){let[t,n,r]=e;return N([[-t,-n],[t,-n],[t,n],[-t,n]],null,r)}function L({outerRadius:e=1.2,innerRadius:t=.72,depth:n=.48,segments:r=12}={}){let i=[];for(let t=0;t<=r;t+=1){let n=t/r*Math.PI;i.push([Math.cos(n)*e,Math.sin(n)*e])}for(let e=r;e>=0;--e){let n=e/r*Math.PI;i.push([Math.cos(n)*t,Math.sin(n)*t])}return N(i,null,n*.5)}function ne(e,t={}){switch(e){case`Gear`:return ee(t);case`Torus`:return te(t);case`GripperJaw`:return P(t);case`Crucible`:return F(t);case`Beam`:return I(t);case`Arch`:return L(t);default:return I(t)}}function R(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m){let h=l-o,g=u-s,_=d-c,v=f-o,y=p-s,b=m-c,x=i*b-a*y,S=a*v-r*b,C=r*y-i*v,w=h*x+g*S+_*C;if(Math.abs(w)<1e-9)return!1;let T=1/w,E=e-o,D=t-s,O=n-c,k=(E*x+D*S+O*C)*T;if(k<-1e-6||k>1.000001)return!1;let A=D*_-O*g,j=O*h-E*_,M=E*g-D*h,N=(r*A+i*j+a*M)*T;return N<-1e-6||k+N>1.000001?!1:(v*A+y*j+b*M)*T>1e-6}function re(e,t,n,r,i,a,o,s,c,l,u,d){let f=o-r,p=s-i,m=c-a,h=l-r,g=u-i,_=d-a,v=e-r,y=t-i,b=n-a,x=f*v+p*y+m*b,S=h*v+g*y+_*b;if(x<=0&&S<=0)return v*v+y*y+b*b;let C=e-o,w=t-s,T=n-c,E=f*C+p*w+m*T,D=h*C+g*w+_*T;if(E>=0&&D<=E)return C*C+w*w+T*T;let O=x*D-E*S;if(O<=0&&x>=0&&E<=0){let o=x/(x-E),s=e-(r+o*f),c=t-(i+o*p),l=n-(a+o*m);return s*s+c*c+l*l}let k=e-l,A=t-u,j=n-d,M=f*k+p*A+m*j,N=h*k+g*A+_*j;if(N>=0&&M<=N)return k*k+A*A+j*j;let ee=M*S-x*N;if(ee<=0&&S>=0&&N<=0){let o=S/(S-N),s=e-(r+o*h),c=t-(i+o*g),l=n-(a+o*_);return s*s+c*c+l*l}let te=E*N-M*D;if(te<=0&&D-E>=0&&M-N>=0){let r=(D-E)/(D-E+(M-N)),i=e-(o+r*(l-o)),a=t-(s+r*(u-s)),f=n-(c+r*(d-c));return i*i+a*a+f*f}let P=1/(te+ee+O),F=ee*P,I=O*P,L=e-(r+f*F+h*I),ne=t-(i+p*F+g*I),R=n-(a+m*F+_*I);return L*L+ne*ne+R*R}function z({mesh:e,particleRadius:t=.14,material:n=`Fe`,shellOnly:r=!1,maxParticles:i=280}={}){if(!e||!e.vertices||!e.indices)throw Error(`voxelizeMeshToRigidParticles requires a mesh with { vertices, indices }`);let a=typeof n==`object`&&n?.rhoSolid?n:l(n||`Fe`),o=e.vertices,s=e.triangles||e.indices,c=Math.floor((e.indexCount||s.length)/3),u=!e.positions,d=t=>u?[o[t*6+0],o[t*6+1],o[t*6+2]]:[e.positions[t*3+0],e.positions[t*3+1],e.positions[t*3+2]],f=new Float32Array(c*9),p=1/0,m=1/0,h=1/0,g=-1/0,_=-1/0,v=-1/0;for(let e=0;e<c;e+=1){let t=d(s[e*3+0]),n=d(s[e*3+1]),r=d(s[e*3+2]),i=e*9;f[i+0]=t[0],f[i+1]=t[1],f[i+2]=t[2],f[i+3]=n[0],f[i+4]=n[1],f[i+5]=n[2],f[i+6]=r[0],f[i+7]=r[1],f[i+8]=r[2];for(let e of[t,n,r])e[0]<p&&(p=e[0]),e[0]>g&&(g=e[0]),e[1]<m&&(m=e[1]),e[1]>_&&(_=e[1]),e[2]<h&&(h=e[2]),e[2]>v&&(v=e[2])}let y=Math.max(.035,Number(t)||.14),b=Math.max(1e-4,g-p),x=Math.max(1e-4,_-m),S=Math.max(1e-4,v-h),C=Math.max(1,Math.round(b/(2*y))),w=Math.max(1,Math.round(x/(2*y))),T=Math.max(1,Math.round(S/(2*y)));for(;C*w*T>Math.max(64,i*4);)y*=1.12,C=Math.max(1,Math.round(b/(2*y))),w=Math.max(1,Math.round(x/(2*y))),T=Math.max(1,Math.round(S/(2*y)));let D=[O(1,.0137,.0079),O(.0091,1,.0113),O(.0117,.0083,1)],k=(e,t,n)=>{let r=0;for(let i=0;i<3;i+=1){let[a,o,s]=D[i],l=0;for(let r=0;r<c;r+=1){let i=r*9;R(e,t,n,a,o,s,f[i+0],f[i+1],f[i+2],f[i+3],f[i+4],f[i+5],f[i+6],f[i+7],f[i+8])&&(l+=1)}(l&1)==1&&(r+=1)}return r>=2},A=(e,t,n)=>{let r=1/0;for(let i=0;i<c;i+=1){let a=i*9,o=re(e,t,n,f[a+0],f[a+1],f[a+2],f[a+3],f[a+4],f[a+5],f[a+6],f[a+7],f[a+8]);o<r&&(r=o)}return r},M=b/C,N=x/w,ee=S/T,te=y*.78*(y*.78),P=[];for(let e=0;e<C;e+=1){let t=p+(e+.5)*M;for(let e=0;e<w;e+=1){let n=m+(e+.5)*N;for(let e=0;e<T;e+=1){let i=h+(e+.5)*ee,a=k(t,n,i);if(r){let e=A(t,n,i);(e<=te||a&&e<=y*1.45*(y*1.45))&&P.push([t,n,i])}else (a||A(t,n,i)<=y*.42*(y*.42))&&P.push([t,n,i])}}}if(P.length===0){let e=Math.max(1,Math.floor(c/Math.max(8,Math.min(64,i))));for(let t=0;t<c;t+=e){let e=t*9;P.push([(f[e+0]+f[e+3]+f[e+6])/3,(f[e+1]+f[e+4]+f[e+7])/3,(f[e+2]+f[e+5]+f[e+8])/3])}}let F=P;if(P.length>i){F=[];let e=P.length/i;for(let t=0;t<i;t+=1)F.push(P[Math.min(P.length-1,Math.floor(t*e))])}let I=0,L=0,ne=0;for(let e of F)I+=e[0],L+=e[1],ne+=e[2];I/=F.length,L/=F.length,ne/=F.length;let z=(2*y)**3*.96,ie=a.rhoSolid*z,ae=F.map(e=>({localPos:[e[0]-I,e[1]-L,e[2]-ne],radius:y,mass:ie,restVol:z}));return{schema:E,particles:ae,centeredMesh:j(e,[I,L,ne]),comOffset:[I,L,ne],renderScale:1,particleRadius:y,restVol:z,particleMass:ie,totalMass:ie*ae.length,bounds:{min:[p-I,m-L,h-ne],max:[g-I,_-L,v-ne]}}}function ie(){return{vertices:new Float32Array([-1,-1,1,0,0,1,1,-1,1,0,0,1,1,1,1,0,0,1,-1,1,1,0,0,1,1,-1,-1,0,0,-1,-1,-1,-1,0,0,-1,-1,1,-1,0,0,-1,1,1,-1,0,0,-1,-1,1,1,0,1,0,1,1,1,0,1,0,1,1,-1,0,1,0,-1,1,-1,0,1,0,-1,-1,-1,0,-1,0,1,-1,-1,0,-1,0,1,-1,1,0,-1,0,-1,-1,1,0,-1,0,1,-1,1,1,0,0,1,-1,-1,1,0,0,1,1,-1,1,0,0,1,1,1,1,0,0,-1,-1,-1,-1,0,0,-1,-1,1,-1,0,0,-1,1,1,-1,0,0,-1,1,-1,-1,0,0]),indices:new Uint16Array([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23])}}function ae(e=1,t=20,n=14){let r=[],i=[];for(let i=0;i<=n;i+=1){let a=i/n*Math.PI;for(let n=0;n<=t;n+=1){let i=n/t*Math.PI*2,o=-Math.sin(a)*Math.cos(i),s=Math.cos(a),c=Math.sin(a)*Math.sin(i);r.push(o*e,s*e,c*e,o,s,c)}}let a=t+1;for(let e=0;e<n;e+=1)for(let r=0;r<t;r+=1){let t=e*a+r,o=t+1,s=t+a,c=s+1;e!==0&&i.push(t,c,o),e!==n-1&&i.push(t,s,c)}return{vertices:new Float32Array(r),indices:new Uint16Array(i)}}function oe(e=20){let t=[],n=[];t.push(0,1,0,0,1,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/6;t.push(0,-1,0,0,-1,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/6;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,i,-1,a,i,0,a)}for(let t=0;t<e;t+=1){let e=i+t*2,r=e+1,a=e+2,o=e+3;n.push(e,r,o,e,o,a)}return{vertices:new Float32Array(t),indices:new Uint16Array(n)}}function se(e){let t=d(e),n=ie(),r=n.vertices.length/6,i=n.indices.length,a=new Float32Array(r*4*6),o=new Uint16Array(i*4),s=0,c=0,l=0;for(let e of t)s+=e[0],c+=e[1],l+=e[2];s/=4,c/=4,l/=4;for(let e=0;e<4;e+=1){let u=t[e][0]-s,d=t[e][1]-c,f=t[e][2]-l;for(let t=0;t<r;t+=1){let i=(e*r+t)*6;a[i+0]=n.vertices[t*6+0]*.495+u,a[i+1]=n.vertices[t*6+1]*.495+d,a[i+2]=n.vertices[t*6+2]*.495+f,a[i+3]=n.vertices[t*6+3],a[i+4]=n.vertices[t*6+4],a[i+5]=n.vertices[t*6+5]}for(let t=0;t<i;t+=1)o[e*i+t]=n.indices[t]+e*r}return{vertices:a,indices:o}}function ce(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(1e-4,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function le(e,t,n,r,i,a){let o=new Float32Array(16),s=1/(e-t),c=1/(n-r),l=1/(i-a);return o[0]=-2*s,o[5]=-2*c,o[10]=l,o[12]=(e+t)*s,o[13]=(r+n)*c,o[14]=i*l,o[15]=1,o}function ue(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function de(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function fe(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?(t[0]=t[5]=t[10]=t[15]=1,t):(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var B=`
${b}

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
`,pe=`
${B}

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
`,V=`
${B}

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
`,me=`
${B}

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
`,H=`
${B}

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
`,he=`
${B}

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
  // Real copper F0 (Cu Gate 1 optics) + subtle energized RF field pulse along energized turns
  let alb = vec3<f32>(0.92, 0.44, 0.24);
  let f0 = vec3<f32>(0.96, 0.64, 0.54);
  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  var col = shade_studio_pbr(n, v, in.world_pos, alb, f0, 0.96, 0.20, 0.0, 293.0, shadow, u);
  let pulse = 0.55 + 0.45 * sin(u.sphere_thermo.z * 7.5 + in.world_pos.y * 2.5);
  let rim = pow(clamp(1.0 - max(0.0, dot(n, v)), 0.0, 1.0), 2.5);
  col = col + vec3<f32>(0.18, 0.62, 1.15) * (rim * 0.45 * in.drive_level * pulse);
  return vec4<f32>(col, 1.0);
}
`,ge=`
${B}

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
`,U=`
${B}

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
`,W=`
${B}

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
`,_e=`
${B}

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
`,ve=`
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
`,G=`
${B}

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
`;function ye(e,t,n){let r=1024,i=t.getContext(`webgpu`);n=C(i,e,{preferCopySrc:!1}).format||n;let a=e.createBuffer({label:`ulg-dyn-render-uniforms`,size:576,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=e.createBuffer({label:`ulg-dyn-blur-h`,size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s=e.createBuffer({label:`ulg-dyn-blur-v`,size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(o,0,new Float32Array([1,0,8,.45])),e.queue.writeBuffer(s,0,new Float32Array([0,1,8,.45]));let c=new Map,l=new Map,u=(t,n,r)=>{let i=t.get(n);if(i)try{i.vb.destroy(),i.ib.destroy()}catch{}let a=r.indexFormat||(r.indices instanceof Uint32Array?`uint32`:`uint16`),o=r.indices,s=o;a===`uint16`&&o.length%2!=0&&(s=new Uint16Array(o.length+1),s.set(o),s[o.length]=o[o.length-1]||0);let c=e.createBuffer({label:`ulg-dyn-vb-${n}`,size:Math.max(24,r.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),l=e.createBuffer({label:`ulg-dyn-ib-${n}`,size:Math.max(4,Math.ceil(s.byteLength/4)*4),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(c,0,r.vertices),e.queue.writeBuffer(l,0,s),t.set(n,{vb:c,ib:l,indexCount:r.indexCount||o.length,indexFormat:a})},d=(e,t)=>u(c,e,t),f=e=>l.get(e)||c.get(e);d(y.Box,ie()),d(y.Cylinder,oe(20)),d(y.Sphere,ae(1,20,14));for(let e of h)d(y[`Tetris_${e}`],se(e));let p=te({majorRadius:1,minorRadius:.085,radialSegs:28,tubularSegs:12}),m=e.createBuffer({label:`ulg-dyn-coil-vb`,size:p.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),g=e.createBuffer({label:`ulg-dyn-coil-ib`,size:Math.ceil(p.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(m,0,p.vertices),e.queue.writeBuffer(g,0,p.indices);let _=ae(1,32,24),v=e.createBuffer({label:`ulg-dyn-hisp-vb`,size:_.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),b=e.createBuffer({label:`ulg-dyn-hisp-ib`,size:Math.ceil(_.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(v,0,_.vertices),e.queue.writeBuffer(b,0,_.indices);let x=w(),S=e.createBuffer({label:`ulg-dyn-shard-vb`,size:x.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),T=e.createBuffer({label:`ulg-dyn-shard-ib`,size:Math.ceil(x.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(S,0,x.vertices),e.queue.writeBuffer(T,0,x.indices);let E=e.createTexture({label:`ulg-dyn-shadow-tex`,size:[r,r],format:`depth32float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),D=E.createView(),O=0,k=0,A=null,j=null,M=null,N=null,ee=null,P=null,F=null,I=null,L=null,ne=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}],R=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`}]}],re=e.createShaderModule({label:`ulg-dyn-shadow-mesh`,code:pe}),z=e.createShaderModule({label:`ulg-dyn-shadow-part`,code:V}),B=e.createShaderModule({label:`ulg-dyn-studio-env`,code:me}),ye=e.createShaderModule({label:`ulg-dyn-solid-pbr`,code:H}),K=e.createShaderModule({label:`ulg-dyn-joint-coil`,code:he}),be=e.createShaderModule({label:`ulg-dyn-shard-mesh`,code:ge}),q=e.createShaderModule({label:`ulg-dyn-part-imp`,code:U}),xe=e.createShaderModule({label:`ulg-dyn-vapor`,code:W}),Se=e.createShaderModule({label:`ulg-dyn-fluid-splat`,code:_e}),Ce=e.createShaderModule({label:`ulg-dyn-fluid-blur`,code:ve}),J=e.createShaderModule({label:`ulg-dyn-fluid-comp`,code:G}),we=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-mesh`,layout:`auto`,vertex:{module:re,entryPoint:`vs_shadow_mesh`,buffers:R},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),Te=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-sp`,layout:`auto`,vertex:{module:re,entryPoint:`vs_shadow_sphere`,buffers:R},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),Y=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-part`,layout:`auto`,vertex:{module:z,entryPoint:`vs_shadow_part`,buffers:R},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),Ee=e.createRenderPipeline({label:`ulg-dyn-pipe-bg`,layout:`auto`,vertex:{module:B,entryPoint:`vs_bg`},fragment:{module:B,entryPoint:`fs_bg`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),De=e.createRenderPipeline({label:`ulg-dyn-pipe-floor`,layout:`auto`,vertex:{module:B,entryPoint:`vs_floor`},fragment:{module:B,entryPoint:`fs_floor`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Oe=e.createRenderPipeline({label:`ulg-dyn-pipe-rigid`,layout:`auto`,vertex:{module:ye,entryPoint:`vs_rigid_mesh`,buffers:ne},fragment:{module:ye,entryPoint:`fs_rigid_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ke=e.createRenderPipeline({label:`ulg-dyn-pipe-wreck`,layout:`auto`,vertex:{module:ye,entryPoint:`vs_wrecking_sphere`,buffers:ne},fragment:{module:ye,entryPoint:`fs_wrecking_sphere`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Ae=e.createRenderPipeline({label:`ulg-dyn-pipe-joint`,layout:`auto`,vertex:{module:K,entryPoint:`vs_joint_mesh`,buffers:ne},fragment:{module:K,entryPoint:`fs_joint_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),je=e.createRenderPipeline({label:`ulg-dyn-pipe-em-coil`,layout:`auto`,vertex:{module:K,entryPoint:`vs_em_coil`,buffers:ne},fragment:{module:K,entryPoint:`fs_em_coil`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Me=e.createRenderPipeline({label:`ulg-dyn-pipe-shard-mesh`,layout:`auto`,vertex:{module:be,entryPoint:`vs_shard_mesh`,buffers:ne},fragment:{module:be,entryPoint:`fs_shard_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Ne=e.createRenderPipeline({label:`ulg-dyn-pipe-part-imp`,layout:`auto`,vertex:{module:q,entryPoint:`vs_part_impostor`},fragment:{module:q,entryPoint:`fs_part_impostor`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Pe=e.createRenderPipeline({label:`ulg-dyn-pipe-vapor`,layout:`auto`,vertex:{module:xe,entryPoint:`vs_vapor`},fragment:{module:xe,entryPoint:`fs_vapor`,targets:[{format:`rgba16float`,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),Fe=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-depth`,layout:`auto`,vertex:{module:Se,entryPoint:`vs_fluid_splat`},fragment:{module:Se,entryPoint:`fs_fluid_depth`,targets:[{format:`rg32float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Ie={color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}},Le=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-thick`,layout:`auto`,vertex:{module:Se,entryPoint:`vs_fluid_splat`},fragment:{module:Se,entryPoint:`fs_fluid_thick`,targets:[{format:`rgba16float`,blend:Ie},{format:`rgba16float`,blend:Ie},{format:`rgba16float`,blend:Ie}]},primitive:{topology:`triangle-list`}}),Re=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-blur`,layout:`auto`,vertex:{module:Ce,entryPoint:`vs_full`},fragment:{module:Ce,entryPoint:`fs_bilateral`,targets:[{format:`rg32float`}]},primitive:{topology:`triangle-list`}}),ze=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-comp`,layout:`auto`,vertex:{module:J,entryPoint:`vs_comp`},fragment:{module:J,entryPoint:`fs_comp`,targets:[{format:n}]},primitive:{topology:`triangle-list`}}),Be=e.createBindGroup({layout:Ee.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}),Ve=e.createBindGroup({layout:De.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:D}]}),He=e.createBindGroup({layout:Te.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}),X=e.createBindGroup({layout:ke.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:4,resource:D}]}),Z=e.createBindGroup({layout:je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:3,resource:D}]}),Q=null,Ue=[],We=null,Ge=null,Ke=null,$=null,qe=null,Je=null,Ye=null,Xe=null,Ze=null,Qe=null,$e=null;function et(t,n){if(t===O&&n===k&&A)return;O=Math.max(1,Math.trunc(t)),k=Math.max(1,Math.trunc(n));for(let e of[A,j,M,N,ee,P,F,I,L])try{e?.destroy()}catch{}let r=t=>e.createTexture({label:t,size:[O,k],format:`rgba16float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),i=t=>e.createTexture({label:t,size:[O,k],format:`rg32float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),c=t=>e.createTexture({label:t,size:[O,k],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});A=r(`ulg-dyn-scene-col`),j=c(`ulg-dyn-scene-depth`),M=i(`ulg-dyn-fl-depth`),N=c(`ulg-dyn-fl-hwdepth`),ee=i(`ulg-dyn-fl-blur-tmp`),P=i(`ulg-dyn-fl-depth-smooth`),F=r(`ulg-dyn-fl-thick`),I=r(`ulg-dyn-fl-alb`),L=r(`ulg-dyn-fl-f0`),Xe=e.createBindGroup({layout:Re.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:M.createView()}]}),Ze=e.createBindGroup({layout:Re.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:P.createView()}]}),Qe=e.createBindGroup({layout:Re.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:ee.createView()}]}),$e=e.createBindGroup({layout:ze.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:A.createView()},{binding:2,resource:j.createView()},{binding:3,resource:P.createView()},{binding:4,resource:F.createView()},{binding:5,resource:I.createView()},{binding:6,resource:L.createView()},{binding:7,resource:D}]}),Q&&tt()}function tt(){if(!Q||!j)return;let t=Q.getResidentMaterialLutBuffer(),n=Q.getResidentLocalParticlesBuffer(),r=Q.getResidentWorldParticlesBuffer(),i=Q.getResidentSphStateBuffer();Je=e.createBindGroup({layout:Fe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:j.createView()},{binding:6,resource:{buffer:i}}]}),Ye=e.createBindGroup({layout:Le.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:j.createView()},{binding:5,resource:M.createView()},{binding:6,resource:{buffer:i}}]})}function nt(n,r=[]){for(let e of Ue)try{e.idxBuf.destroy()}catch{}for(let e of l.values())try{e.vb.destroy(),e.ib.destroy()}catch{}if(l.clear(),Ue=[],We=null,Q=n,!n)return;let i=n.getResidentBodiesBuffer(),o=n.getResidentMaterialLutBuffer(),s=n.getResidentLocalParticlesBuffer(),c=n.getResidentWorldParticlesBuffer(),d=n.getResidentJointsBuffer?.()||null;d&&(n.jointCount||0)>0&&(We=e.createBindGroup({layout:Ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:d}},{binding:3,resource:D}]}));let f=new Map;for(let e=0;e<r.length;e+=1){let t=r[e],n=Number.isFinite(Number(t.shapeId))?Number(t.shapeId):y[t.shape]??0;t.customMesh&&!l.has(n)&&u(l,n,t.customMesh),f.has(n)||f.set(n,[]),f.get(n).push(e)}for(let[t,n]of f.entries()){let r=new Uint32Array(n),s=e.createBuffer({label:`ulg-dyn-shape-idx-${t}`,size:Math.max(4,r.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(s,0,r);let c=e.createBindGroup({layout:we.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:s}}]}),l=e.createBindGroup({layout:Oe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:s}},{binding:4,resource:D}]});Ue.push({shapeId:t,idxBuf:s,count:n.length,bgShadow:c,bgRigid:l})}Ge=e.createBindGroup({layout:Y.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:c}}]}),Ke=e.createBindGroup({layout:Me.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:c}},{binding:4,resource:D}]}),$=e.createBindGroup({layout:Ne.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:c}},{binding:4,resource:D}]}),qe=e.createBindGroup({layout:Pe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:c}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:o}}]}),et(t.width,t.height),tt()}function rt({cameraPos:n=[12,9,14],cameraTarget:r=[0,2.5,0],renderMode:o=0,isLightTheme:s=!1,mainLight:l=!0,particleScale:u=1,timeSec:d=0}={}){if(!Q)return;et(t.width,t.height);let h=Math.max(.2,t.width/Math.max(1,t.height)),C=ue(n,r,[0,1,0]),w=ce(44*Math.PI/180,h,.15,480),E=de(w,C),te=fe(w),ne=fe(C),R=Q.getStateParams(),re=.5*(R.boxMin[0]+R.boxMax[0]),z=.5*(R.boxMin[1]+R.boxMax[1]),ie=.5*(R.boxMin[2]+R.boxMax[2]),ae=[.46,.8,.38],oe=Math.hypot(...ae),se=ae.map(e=>e/oe),B=Math.max(11,Math.max(R.boxMax[0]-R.boxMin[0],R.boxMax[2]-R.boxMin[2])*.95),pe=Math.max(26,B*2.35),V=ue([re+se[0]*pe,z+se[1]*pe,ie+se[2]*pe],[re,Math.max(1.5,R.boxMin[1]+2),ie],[0,1,0]),me=de(le(-B,B,-B,B,2,Math.max(62,pe*2.5)),V),H=l?s?[.68,.74,.8]:[.028,.052,.095]:[.004,.006,.012],he=l?s?[.88,.86,.8]:[.082,.125,.19]:[.008,.012,.02],ge=l?s?[.58,.55,.5]:[.032,.042,.056]:[.003,.004,.007],U=new Float32Array(144);U.set(E,0),U.set(C,16),U.set(w,32),U.set(te,48),U.set(ne,64),U.set(me,80),U.set([n[0],n[1],n[2],o],96),U.set([se[0],se[1],se[2],+!!s],100),U.set([R.spherePos[0],R.spherePos[1],R.spherePos[2],R.sphereRadius],104),U.set([R.sphereTempK,R.floorTempK,d,u],108),U.set([R.boxMin[0],R.boxMin[1],R.boxMin[2],O],112),U.set([R.boxMax[0],R.boxMax[1],R.boxMax[2],k],116),U.set([H[0],H[1],H[2],+!!l],120),U.set([he[0],he[1],he[2],1],124),U.set([ge[0],ge[1],ge[2],1],128);let W=Array.isArray(R.hotLightPos)?R.hotLightPos:[0,0,0],_e=Number(R.hotLightTempK)||0;U.set([W[0],W[1],W[2],_e],132);let ve=Array.isArray(R.emCoilPos)?R.emCoilPos:[0,1.8,0];U.set([ve[0],ve[1],ve[2],Number(R.emCoilRadius)||0],136),U.set([Number(R.emCoilCurrentA)||0,Number(R.emFreqHz)||25e3,0,0],140),e.queue.writeBuffer(a,0,U);let G=e.createCommandEncoder({label:`ulg-dyn-render`});{let e=G.beginRenderPass({label:`ulg-dyn-shadow-pass`,colorAttachments:[],depthStencilAttachment:{view:D,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(o!==3){e.setPipeline(we);for(let t of Ue){let n=f(t.shapeId);!n||t.count<=0||(e.setBindGroup(0,t.bgShadow),e.setVertexBuffer(0,n.vb),e.setIndexBuffer(n.ib,n.indexFormat||`uint16`),e.drawIndexed(n.indexCount,t.count))}}if(R.sphereRadius>0&&(e.setPipeline(Te),e.setBindGroup(0,He),e.setVertexBuffer(0,v),e.setIndexBuffer(b,`uint16`),e.drawIndexed(_.indices.length,1)),Q.particleCount>0&&Ge){let t=c.get(y.Sphere);e.setPipeline(Y),e.setBindGroup(0,Ge),e.setVertexBuffer(0,t.vb),e.setIndexBuffer(t.ib,`uint16`),e.drawIndexed(t.indexCount,Q.particleCount)}e.end()}{let e=G.beginRenderPass({label:`ulg-dyn-scene-pass`,colorAttachments:[{view:A.createView(),clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:j.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(e.setPipeline(Ee),e.setBindGroup(0,Be),e.draw(3),e.setPipeline(De),e.setBindGroup(0,Ve),e.draw(6),o!==3){e.setPipeline(Oe);for(let t of Ue){let n=f(t.shapeId);!n||t.count<=0||(e.setBindGroup(0,t.bgRigid),e.setVertexBuffer(0,n.vb),e.setIndexBuffer(n.ib,n.indexFormat||`uint16`),e.drawIndexed(n.indexCount,t.count))}}if(o!==3&&We&&(Q.jointCount||0)>0){let t=c.get(y.Cylinder);e.setPipeline(Ae),e.setBindGroup(0,We),e.setVertexBuffer(0,t.vb),e.setIndexBuffer(t.ib,t.indexFormat||`uint16`),e.drawIndexed(t.indexCount,Q.jointCount)}R.emCoilRadius>.05&&R.emCoilCurrentA>.001&&(e.setPipeline(je),e.setBindGroup(0,Z),e.setVertexBuffer(0,m),e.setIndexBuffer(g,p.indexFormat||`uint16`),e.drawIndexed(p.indexCount,4)),R.sphereRadius>0&&(e.setPipeline(ke),e.setBindGroup(0,X),e.setVertexBuffer(0,v),e.setIndexBuffer(b,`uint16`),e.drawIndexed(_.indices.length,1)),o!==3&&Q.particleCount>0&&Ke&&(e.setPipeline(Me),e.setBindGroup(0,Ke),e.setVertexBuffer(0,S),e.setIndexBuffer(T,`uint16`),e.drawIndexed(x.indices.length,Q.particleCount)),o===3&&Q.particleCount>0&&$&&(e.setPipeline(Ne),e.setBindGroup(0,$),e.draw(6,Q.particleCount)),Q.particleCount>0&&qe&&(e.setPipeline(Pe),e.setBindGroup(0,qe),e.draw(6,Q.particleCount)),e.end()}let ye=o!==3&&Q.particleCount>0&&Je&&Ye;{let e=G.beginRenderPass({label:`ulg-dyn-fluid-depth`,colorAttachments:[{view:M.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:N.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});ye&&(e.setPipeline(Fe),e.setBindGroup(0,Je),e.draw(6,Q.particleCount)),e.end();let t=G.beginRenderPass({label:`ulg-dyn-fluid-thick`,colorAttachments:[{view:F.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`},{view:I.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`},{view:L.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});ye&&(t.setPipeline(Le),t.setBindGroup(0,Ye),t.draw(6,Q.particleCount)),t.end();for(let e=0;e<2;e+=1){let t=G.beginRenderPass({label:`ulg-dyn-blur-h-${e}`,colorAttachments:[{view:ee.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});t.setPipeline(Re),t.setBindGroup(0,e===0?Xe:Ze),t.draw(3),t.end();let n=G.beginRenderPass({label:`ulg-dyn-blur-v-${e}`,colorAttachments:[{view:P.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});n.setPipeline(Re),n.setBindGroup(0,Qe),n.draw(3),n.end()}}{let e=G.beginRenderPass({label:`ulg-dyn-composite`,colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:`clear`,storeOp:`store`}]});e.setPipeline(ze),e.setBindGroup(0,$e),e.draw(3),e.end()}e.queue.submit([G.finish()])}function it(){for(let e of Ue)try{e.idxBuf.destroy()}catch{}Ue=[];for(let e of l.values())try{e.vb.destroy(),e.ib.destroy()}catch{}l.clear();for(let e of c.values())try{e.vb.destroy(),e.ib.destroy()}catch{}for(let e of[a,o,s,v,b,S,T,m,g])try{e.destroy()}catch{}for(let e of[E,A,j,M,N,ee,P,F,I,L])try{e?.destroy()}catch{}}return Object.freeze({bindSession:nt,render:rt,dispose:it})}var K=20284884,be=new Set([`Mix`,`Box`,`Cylinder`,`Sphere`,`Tetris`,`Gear`,`Torus`,`Crucible`,`Arch`,`GripperJaw`,`CustomObj`]),q=new Set([`preset-mix`,`selected-only`]),xe=Object.freeze([`preset`,`count`,`res`,`shape`,`matMode`,`mat`,`mats`,`source`,`view`,`light`,`bath`,`bathDepth`,`bathThermo`,`bathChem`,`floorT`,`ceilT`,`sphereT`,`sphereR`,`osc`,`grav`,`therm`,`frac`,`rxn`,`paused`,`seed`]),Se=Object.freeze({"₀":`0`,"₁":`1`,"₂":`2`,"₃":`3`,"₄":`4`,"₅":`5`,"₆":`6`,"₇":`7`,"₈":`8`,"₉":`9`});function Ce(e){return String(e||``).replace(/[₀-₉]/g,e=>Se[e]||e).trim()}function J(e,t,n,r){if(e==null||e===``)return r;let i=Number(e);return Number.isFinite(i)?Math.max(t,Math.min(n,i)):r}function we(e,t,n,r){let i=J(e,t,n,r);return Math.trunc(Math.round(i))}function Te(e,t){if(e==null||e===``)return t;let n=String(e).trim().toLowerCase();return n===`1`||n===`true`||n===`yes`||n===`on`?!0:n===`0`||n===`false`||n===`no`||n===`off`?!1:t}function Y(e,t,n=.001){return Math.abs(Number(e)-Number(t))<=n}function Ee(e,t=2){let n=Number(e);return Number.isFinite(n)?Number(n.toFixed(t)).toString():`0`}function De(e,{maxBodyCount:t=3200,isMobile:n=!1}={}){return{presetId:e.id,objectCount:Math.min(t,e.objectCount),resolution:n?1:e.resolution,spawnShape:e.shape,selectedMaterial:e.materials?.[0]||`H2O`,customMaterials:[],sourceLabel:``,spawnMaterialMode:`preset-mix`,renderMode:0,mainLight:!0,waterBath:!!e.initialFluidPool,waterBathLayers:n?Math.min(8,e.poolLayers||8):e.poolLayers||8,waterBathThermal:!!e.waterBathThermal,waterBathChemical:!!e.waterBathChemical,floorTempK:e.floorTempK,ceilingTempK:Number.isFinite(Number(e.ceilingTempK))?Number(e.ceilingTempK):180,sphereTempK:e.sphereTempK,sphereRadius:e.sphereRadius,oscillate:!!e.oscillate,gravityY:e.gravityY,thermalGain:e.thermalGain,fractureGain:e.fractureGain,reactionGain:Number(e.reactionGain)||0,paused:!1,seed:K}}function Oe(e,t,{maxBodyCount:n=3200,resolveMaterialKey:r=null}={}){let i=e instanceof URLSearchParams?e:new URLSearchParams(typeof e==`string`?e:``),a={...t};if(i.has(`count`)&&(a.objectCount=we(i.get(`count`),8,n,a.objectCount)),i.has(`res`)&&(a.resolution=we(i.get(`res`),1,3,a.resolution)),i.has(`shape`)){let e=String(i.get(`shape`)||``).trim();be.has(e)&&(a.spawnShape=e)}if(i.has(`matMode`)){let e=String(i.get(`matMode`)||``).trim();q.has(e)&&(a.spawnMaterialMode=e)}if(i.has(`mats`)){let e=String(i.get(`mats`)||``).split(`,`).map(e=>Ce(e)).filter(e=>e&&/^[A-Za-z0-9()[\]+-]+$/.test(e)).slice(0,8),t=[];for(let n of e){let e=typeof r==`function`?r(n):n;e&&!t.includes(e)&&t.push(e)}t.length>0&&(a.customMaterials=t,i.has(`mat`)||(a.selectedMaterial=t[0]))}if(i.has(`source`)&&(a.sourceLabel=String(i.get(`source`)||``).trim().slice(0,64)),i.has(`mat`)||i.has(`formula`)){let e=Ce(i.get(`mat`)||i.get(`formula`));e&&(a.selectedMaterial=typeof r==`function`?r(e)||a.selectedMaterial:e,!a.customMaterials?.length&&i.has(`formula`)&&(a.customMaterials=[a.selectedMaterial],i.has(`matMode`)||(a.spawnMaterialMode=`selected-only`)))}if(i.has(`view`)&&(a.renderMode=we(i.get(`view`),0,3,a.renderMode)),i.has(`light`)&&(a.mainLight=Te(i.get(`light`),a.mainLight)),i.has(`bath`)&&(a.waterBath=Te(i.get(`bath`),a.waterBath)),i.has(`bathDepth`)&&(a.waterBathLayers=we(i.get(`bathDepth`),3,24,a.waterBathLayers)),i.has(`bathThermo`)&&(a.waterBathThermal=Te(i.get(`bathThermo`),a.waterBathThermal)),i.has(`bathChem`)&&(a.waterBathChemical=Te(i.get(`bathChem`),a.waterBathChemical)),!i.has(`bath`)&&(a.waterBathThermal||a.waterBathChemical)&&(a.waterBath=!0),i.has(`floorT`)&&(a.floorTempK=J(i.get(`floorT`),100,2200,a.floorTempK)),i.has(`ceilT`)&&(a.ceilingTempK=J(i.get(`ceilT`),80,1200,a.ceilingTempK)),i.has(`sphereT`)&&(a.sphereTempK=J(i.get(`sphereT`),80,2400,a.sphereTempK)),i.has(`sphereR`)&&(a.sphereRadius=J(i.get(`sphereR`),0,4.5,a.sphereRadius)),i.has(`osc`)&&(a.oscillate=Te(i.get(`osc`),a.oscillate)),i.has(`grav`)&&(a.gravityY=J(i.get(`grav`),-24,6,a.gravityY)),i.has(`therm`)&&(a.thermalGain=J(i.get(`therm`),1,120,a.thermalGain)),i.has(`frac`)&&(a.fractureGain=J(i.get(`frac`),0,4,a.fractureGain)),i.has(`rxn`)&&(a.reactionGain=J(i.get(`rxn`),0,3,a.reactionGain)),i.has(`paused`)&&(a.paused=Te(i.get(`paused`),a.paused)),i.has(`seed`)){let e=Number(i.get(`seed`));Number.isFinite(e)&&e>=0&&(a.seed=Math.trunc(e)>>>0)}return a}function ke(e,t,n=``){let r=new URLSearchParams(typeof n==`string`?n:``);for(let e of xe)r.delete(e);r.set(`preset`,String(e.presetId||t.presetId||`toychest-mix`)),Math.trunc(e.objectCount)!==Math.trunc(t.objectCount)&&r.set(`count`,String(Math.trunc(e.objectCount))),Math.trunc(e.resolution)!==Math.trunc(t.resolution)&&r.set(`res`,String(Math.trunc(e.resolution))),e.spawnShape!==t.spawnShape&&r.set(`shape`,String(e.spawnShape)),e.spawnMaterialMode!==t.spawnMaterialMode&&r.set(`matMode`,String(e.spawnMaterialMode)),Array.isArray(e.customMaterials)&&e.customMaterials.length>0&&r.set(`mats`,e.customMaterials.join(`,`)),e.sourceLabel&&r.set(`source`,String(e.sourceLabel).slice(0,64)),String(e.selectedMaterial||``).toLowerCase()!==String(t.selectedMaterial||``).toLowerCase()&&r.set(`mat`,String(e.selectedMaterial)),Math.trunc(e.renderMode)!==Math.trunc(t.renderMode)&&r.set(`view`,String(Math.trunc(e.renderMode))),!!e.mainLight!=!!t.mainLight&&r.set(`light`,e.mainLight?`1`:`0`),!!e.waterBath!=!!t.waterBath&&r.set(`bath`,e.waterBath?`1`:`0`),e.waterBath&&Math.trunc(e.waterBathLayers)!==Math.trunc(t.waterBathLayers)&&r.set(`bathDepth`,String(Math.trunc(e.waterBathLayers))),!!e.waterBathThermal!=!!t.waterBathThermal&&r.set(`bathThermo`,e.waterBathThermal?`1`:`0`),!!e.waterBathChemical!=!!t.waterBathChemical&&r.set(`bathChem`,e.waterBathChemical?`1`:`0`),Y(e.floorTempK,t.floorTempK,.5)||r.set(`floorT`,Ee(e.floorTempK,0)),Y(e.ceilingTempK,t.ceilingTempK,.5)||r.set(`ceilT`,Ee(e.ceilingTempK,0)),Y(e.sphereTempK,t.sphereTempK,.5)||r.set(`sphereT`,Ee(e.sphereTempK,0)),Y(e.sphereRadius,t.sphereRadius,.02)||r.set(`sphereR`,Ee(e.sphereRadius,2)),!!e.oscillate!=!!t.oscillate&&r.set(`osc`,e.oscillate?`1`:`0`),Y(e.gravityY,t.gravityY,.05)||r.set(`grav`,Ee(e.gravityY,2)),Y(e.thermalGain,t.thermalGain,.2)||r.set(`therm`,Ee(e.thermalGain,1)),Y(e.fractureGain,t.fractureGain,.02)||r.set(`frac`,Ee(e.fractureGain,2)),Y(e.reactionGain,t.reactionGain,.02)||r.set(`rxn`,Ee(e.reactionGain,2)),e.paused&&r.set(`paused`,`1`),e.seed>>>0!=t.seed>>>0&&r.set(`seed`,String(e.seed>>>0));let i=r.toString();return i?`?${i}`:``}var Ae=Object.freeze([{id:`toychest-mix`,name:`Toychest Mix (Multi-Material)`,tag:`WATER + RXN`,summary:`512 Gate 1-2 buoyant floaters (Li, K, Ice, Na) & dense metals (Ca, Fe, Au, Cu, Al, SiO₂, Sn, NaCl) immersed in a 24-layer thermodynamic & reactive H₂O bath stirred by a 960 K glowing sphere — steam expands into billowing clouds, condenses on the cold 180 K ceiling & rains back down!`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Fe`,`Au`,`Cu`,`Al`,`SiO2`,`Sn`,`NaCl`],shape:`Mix`,objectCount:512,resolution:2,initTempK:262,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:960,sphereRadius:2.1,oscillate:!0,ampX:3.4,ampY:1.4,ampZ:3.4,gravityY:-9.81,boxHalfX:6.2,boxHeight:15,boxHalfZ:6.2,thermalGain:60,fractureGain:.5,reactionGain:1,initialFluidPool:!0,poolLayers:24,poolMaterial:`H2O`,poolTempK:295,waterBathThermal:!0,waterBathChemical:!0},{id:`alkali-water-rxn`,name:`Alkali + Water Reaction (Na/Cs + H₂O)`,tag:`RXN + SPH`,summary:`Gate 2 chemistry live on GPU: Sodium (Na) & Cesium (Cs) ignite on contact with the H₂O SPH pool (2 M + 2 H₂O → 2 MOH + H₂), releasing exothermic heat, rising H₂ gas plumes & molten hydroxide while Fe & Au stay inert!`,materials:[`Na`,`Cs`,`Fe`,`Au`],shape:`Box`,objectCount:44,resolution:2,initTempK:295,floorTempK:295,ambientTempK:295,sphereTempK:295,sphereRadius:1.5,oscillate:!0,ampX:3,ampY:.6,ampZ:2.2,gravityY:-9.81,boxHalfX:5.4,boxHeight:14,boxHalfZ:5.4,thermalGain:16,fractureGain:.35,reactionGain:1.5,initialFluidPool:!0,waterBathThermal:!0,waterBathChemical:!0,poolMaterial:`H2O`,poolTempK:296},{id:`thermite-ignition`,name:`Thermite Ignition (Al + Fe₂O₃)`,tag:`THERMITE`,summary:`Aluminum (Al) & Hematite (Fe₂O₃) sit safely inert below 860 K until the 1,950 K actuator sphere sweeps through — triggering 2 Al + Fe₂O₃ → Al₂O₃ + 2 Fe and pouring blazing molten Iron SPH!`,materials:[`Al`,`Fe2O3`,`Al`,`Fe2O3`,`W`],shape:`Box`,objectCount:84,resolution:2,initTempK:420,floorTempK:480,ambientTempK:360,sphereTempK:1950,sphereRadius:2.2,oscillate:!0,ampX:2.8,ampY:.7,ampZ:2.8,gravityY:-9.81,boxHalfX:5,boxHeight:14,boxHalfZ:5,thermalGain:48,fractureGain:.25,reactionGain:2.2,initialFluidPool:!1},{id:`mega-toychest-1k`,name:`Mega Swarm (1,200 Bodies)`,tag:`10× SCALE`,summary:`High-density 10× GPU scaling showcase: 1,200 multi-material Gate 1–2 rigid shapes (incl. buoyant Li, K, Ice, Na & reactive Ca — crank slider up to 3,200!) densely packed inside the fixed laboratory container with exact Blelloch-scan CSR & instanced PBR.`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Fe`,`Au`,`Cu`,`Al`,`SiO2`,`Sn`,`NaCl`],shape:`Mix`,objectCount:1200,resolution:1,initTempK:262,floorTempK:293,ambientTempK:293,sphereTempK:340,sphereRadius:2.1,oscillate:!0,ampX:3.4,ampY:1.4,ampZ:3.4,gravityY:-9.81,boxHalfX:6.2,boxHeight:15,boxHalfZ:6.2,thermalGain:10,fractureGain:.2,reactionGain:0,initialFluidPool:!1,waterBathThermal:!1,waterBathChemical:!1},{id:`thermal-forge`,name:`Thermal Forge Melt → Localized SPH`,tag:`MELT → SPH`,summary:`A 1,450 K forge floor & 1,650 K glowing tungsten sphere melt H₂O Ice (273 K), Na (371 K), Sn (505 K) & Pb (601 K) into live localized SPH pools while Fe, Au & SiO₂ stay solid!`,materials:[`H2O`,`Na`,`Sn`,`Pb`,`Al`,`Au`,`Fe`,`SiO2`],shape:`Mix`,objectCount:84,resolution:2,initTempK:262,floorTempK:1450,ambientTempK:420,sphereTempK:1650,sphereRadius:2,oscillate:!0,ampX:3.2,ampY:1,ampZ:3.2,gravityY:-9.81,boxHalfX:5.8,boxHeight:14,boxHalfZ:5.8,thermalGain:38,fractureGain:.7,initialFluidPool:!1},{id:`brittle-impact`,name:`Brittle vs Ductile Impact Lab`,tag:`PUGH K/G`,summary:`High-energy drop & fast Tungsten sphere: low-Pugh-ratio brittle SiO₂ Glass, Halite NaCl & H₂O Ice shatter into granular shards while ductile Gold, Copper, Iron & Tungsten rebound!`,materials:[`SiO2`,`NaCl`,`H2O`,`Au`,`Cu`,`Fe`,`W`],shape:`Mix`,objectCount:80,resolution:2,initTempK:258,floorTempK:258,ambientTempK:258,sphereTempK:293,sphereRadius:2.35,oscillate:!0,ampX:4.4,ampY:2.4,ampZ:4.4,gravityY:-14.5,boxHalfX:6.4,boxHeight:18,boxHalfZ:6.4,thermalGain:8,fractureGain:2.2,initialFluidPool:!1},{id:`buoyancy-tank`,name:`Localized SPH Buoyancy Tank`,tag:`ARCHIMEDES`,summary:`Real localized H₂O SPH liquid pool (1,000 kg/m³) with exact Akinci buoyancy & displacement: Lithium (534), Potassium (862), Ice (917) & Sodium (968) bob and float while Calcium (1,550), Al (2,700), Fe (7,874) & Au (19,300) plunge and displace water!`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Al`,`Cu`,`Fe`,`Au`],shape:`Box`,objectCount:36,resolution:2,initTempK:262,floorTempK:293,ambientTempK:293,sphereTempK:293,sphereRadius:1.5,oscillate:!0,ampX:3.2,ampY:.7,ampZ:2.4,gravityY:-9.81,boxHalfX:5.2,boxHeight:14,boxHalfZ:5.2,thermalGain:6,fractureGain:.5,initialFluidPool:!0,waterBathThermal:!1,waterBathChemical:!1,poolMaterial:`H2O`,poolTempK:295},{id:`cryo-quench`,name:`Cryo-Quench & Solidification`,tag:`FREEZE`,summary:`Hot molten Tin (680 K) & liquid Water (315 K) pour onto a 140 K cryogenic floor plate and LN₂ sphere, freezing via real Gate 1-2 latent heat extraction into solid grains!`,materials:[`H2O`,`Sn`,`Fe`,`SiO2`],shape:`Mix`,objectCount:30,resolution:2,initTempK:265,floorTempK:140,ambientTempK:175,sphereTempK:120,sphereRadius:1.85,oscillate:!0,ampX:2.6,ampY:.8,ampZ:2.6,gravityY:-9.81,boxHalfX:5.4,boxHeight:14,boxHalfZ:5.4,thermalGain:32,fractureGain:.6,initialFluidPool:!0,waterBathThermal:!0,waterBathChemical:!1,poolMaterial:`H2O`,poolTempK:305,secondPoolMaterial:`Sn`,secondPoolTempK:640},{id:`robotic-gripper-ice`,name:`Articulated Gripper & Melting Ice`,tag:`JOINTS + MESH`,summary:`Anchored Tungsten gantry + twin motorized GPU Revolute Hinge robotic gripper jaws clamping an H₂O Ice & Tin payload above a heated hollow crucible — watch heat melt the ice into SPH liquid right out of the jaws!`,materials:[`W`,`Fe`,`Cu`,`H2O`,`Sn`],shape:`Box`,objectCount:18,resolution:2,initTempK:262,floorTempK:680,ceilingTempK:180,ambientTempK:310,sphereTempK:620,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-9.81,boxHalfX:5.2,boxHeight:12,boxHalfZ:5.2,thermalGain:42,fractureGain:.4,reactionGain:0,initialFluidPool:!1,motorTargetVel:2.2,emCoilCurrentA:0,shockEosGain:0,capillaryWettingGain:.6,customRig:`robotic-gripper`},{id:`gear-piston-rig`,name:`Driven Gear Train & Piston`,tag:`GEARS + MOTOR`,summary:`Voxelized concave Copper & Steel spur gears driven by GPU Revolute Hinge motors, a Prismatic Slider piston, and a Breakable Weld pendulum striking a multi-material stack!`,materials:[`Cu`,`Fe`,`Au`,`SiO2`,`W`],shape:`Gear`,objectCount:16,resolution:2,initTempK:293,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:293,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-9.81,boxHalfX:5.4,boxHeight:12,boxHalfZ:5.4,thermalGain:10,fractureGain:1,reactionGain:0,initialFluidPool:!1,motorTargetVel:3.4,emCoilCurrentA:0,shockEosGain:.2,capillaryWettingGain:0,customRig:`gear-piston`},{id:`em-induction-forge`,name:`EM Induction Forge & Levitation`,tag:`MAXWELL EM`,summary:`25 kHz 1,800 A copper induction coil consuming Gate 1–2 conductivity σ, susceptibility χ & Curie T_C: Copper, Tin & Iron levitate and eddy-heat into glowing molten pools (Fe loses ferromagnetism past T_C = 1,043 K!) while insulating SiO₂ glass stays cold!`,materials:[`Cu`,`Sn`,`Fe`,`Al`,`SiO2`,`Au`],shape:`Mix`,objectCount:48,resolution:2,initTempK:295,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:293,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-9.81,boxHalfX:5.2,boxHeight:12,boxHalfZ:5.2,thermalGain:48,fractureGain:.3,reactionGain:0,initialFluidPool:!1,motorTargetVel:0,emCoilCurrentA:1850,emCoilRadius:2.8,emCoilPos:[0,2.2,0],shockEosGain:0,capillaryWettingGain:.4},{id:`hypervelocity-shock`,name:`Mie–Grüneisen Impact Shock`,tag:`SHOCK + PLAST`,summary:`High-speed Tungsten (W) penetrators slam into layered ductile Copper/Gold (von Mises yield + Taylor–Quinney plastic heating) & brittle Quartz SiO₂ (Pugh cleave) with stiff Rankine–Hugoniot Mie–Grüneisen shock EOS!`,materials:[`W`,`Cu`,`Au`,`SiO2`,`Fe`],shape:`Box`,objectCount:54,resolution:2,initTempK:293,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:293,sphereRadius:1.6,oscillate:!0,ampX:3.6,ampY:1.8,ampZ:3.6,gravityY:-16,boxHalfX:5.6,boxHeight:16,boxHalfZ:5.6,thermalGain:36,fractureGain:2.1,reactionGain:0,initialFluidPool:!1,motorTargetVel:0,emCoilCurrentA:0,shockEosGain:1.8,capillaryWettingGain:0,customRig:`hypervelocity-shock`},{id:`capillary-wetting-beads`,name:`Capillary Wetting & Meniscus`,tag:`CSF + WETTING`,summary:`Curvature-driven CSF surface tension (f = γ κ ∇c) + Young–Dupré wetting angles: H₂O & molten Sn droplets wet hydrophilic Quartz (SiO₂, cos θ > 0) while beading off hydrophobic Graphite (C, cos θ < 0)!`,materials:[`SiO2`,`C`,`H2O`,`Sn`],shape:`Box`,objectCount:12,resolution:2,initTempK:295,floorTempK:295,ceilingTempK:180,ambientTempK:295,sphereTempK:295,sphereRadius:0,oscillate:!1,ampX:0,ampY:0,ampZ:0,gravityY:-4.2,boxHalfX:4.8,boxHeight:10,boxHalfZ:4.8,thermalGain:4,fractureGain:.1,reactionGain:0,initialFluidPool:!1,motorTargetVel:0,emCoilCurrentA:0,shockEosGain:0,capillaryWettingGain:1.8,customRig:`capillary-wetting`}]);function je(e=K){let t=e>>>0||1;return()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296)}function Me(e){let t=e(),n=e()*Math.PI*2,r=e()*Math.PI*2,i=Math.sqrt(Math.max(0,1-t)),a=Math.sqrt(Math.max(0,t));return[i*Math.sin(n),i*Math.cos(n),a*Math.sin(r),a*Math.cos(r)]}async function Ne(){let d=a({labId:`dynamics`}),b=document.getElementById(`dyn-canvas`),C=document.getElementById(`dyn-error`),w=document.getElementById(`dyn-preset-list`),E=document.getElementById(`dyn-mat-grid`),O=document.getElementById(`dyn-mat-inspect`),k=new URLSearchParams(window.location.search),A=k.get(`preset`)||`toychest-mix`,j=e=>Ae.find(t=>t.id===e)||Ae[0],N=n(),te=await t({overrides:N}),L=r(te.tier)||{},R=Math.min(2,Number(L.maxDpr||L.pixelRatioCap||window.devicePixelRatio||1.5));e({kind:`count`,name:`ulg-dynamics-toychest`,baseCount:te.tier===`mobile`?48:112,minCount:24,maxCount:3600,multiple:16,strideBytes:256,buffersCount:4,memoryFraction:.35},{capabilities:te,overrides:N});let re=te.tier===`mobile`?1200:3200,ie=null,ae=`bgra8unorm`;try{let e=await S({label:`ulg-dynamics-toychest`});ie=e.device,ae=e.format||navigator.gpu.getPreferredCanvasFormat()}catch(e){return C&&(C.hidden=!1,C.textContent=e?.message||`WebGPU is not available in this browser.`),null}let oe=[];ie.addEventListener(`uncapturederror`,e=>{oe.push(String(e.error?.message||e)),console.error(`[ulg-dynamics] WebGPU error:`,e.error)});let se=T();v(se),m(se);let ce=o({getDevice:()=>ie,useWorkerBroadcast:!1}),le=new Map,ue=0,de=new i({artifactCache:{async put(e){ue+=1;let t=`ulg-dynamics://closure/${e.closureId||`item`}#${ue}`;return le.set(t,e),{uri:t,hash:e.inputHash||String(ue)}},async get(e){return le.get(e?.uri)||null}}}),fe=[],B=Promise.resolve(),pe=ye(ie,b,ae),V={yaw:.62,pitch:.36,dist:24.5,target:[0,4.6,0]},me=()=>[V.target[0]+V.dist*Math.cos(V.pitch)*Math.sin(V.yaw),V.target[1]+V.dist*Math.sin(V.pitch),V.target[2]+V.dist*Math.cos(V.pitch)*Math.cos(V.yaw)],H=j(A),he=te.tier===`mobile`,ge=e=>De(e,{maxBodyCount:re,isMobile:he}),U=Oe(k,ge(H),{maxBodyCount:re,resolveMaterialKey:e=>l(e).key}),W={presetId:H.id,objectCount:U.objectCount,resolution:U.resolution,spawnShape:U.spawnShape,selectedMaterial:U.selectedMaterial,customMaterials:Array.isArray(U.customMaterials)?[...U.customMaterials]:[],sourceLabel:U.sourceLabel||``,spawnMaterialMode:U.spawnMaterialMode,particleRadius:.175,gravityY:U.gravityY,floorTempK:U.floorTempK,ceilingTempK:U.ceilingTempK,ambientTempK:H.ambientTempK,sphereTempK:U.sphereTempK,sphereRadius:U.sphereRadius,oscillate:U.oscillate,ampX:H.ampX,ampY:H.ampY,ampZ:H.ampZ,thermalGain:U.thermalGain,fractureGain:U.fractureGain,reactionGain:U.reactionGain,waterBath:U.waterBath,waterBathLayers:U.waterBathLayers,waterBathThermal:U.waterBathThermal,waterBathChemical:U.waterBathChemical,boxHalfX:H.boxHalfX,boxHeight:H.boxHeight,boxHalfZ:H.boxHalfZ,renderMode:U.renderMode,mainLight:U.mainLight,paused:U.paused,seed:U.seed??20284884,motorTargetVel:Number(H.motorTargetVel)||0,emCoilCurrentA:Number(H.emCoilCurrentA)||0,emCoilRadius:Number(H.emCoilRadius)||0,emCoilPos:Array.isArray(H.emCoilPos)?[...H.emCoilPos]:[0,2.2,0],shockEosGain:Number(H.shockEosGain)||0,capillaryWettingGain:Number(H.capillaryWettingGain)||0},_e=null,ve=[];function G(){if(typeof window>`u`||!window.history?.replaceState)return``;try{let e=ke(W,ge(j(W.presetId)),window.location.search),t=`${window.location.pathname}${e}${window.location.hash||``}`;return t!==`${window.location.pathname}${window.location.search}${window.location.hash||``}`&&window.history.replaceState(null,``,t),e}catch{return window.location.search||``}}let K=null,be=[],q={halfX:W.boxHalfX,height:W.boxHeight,halfZ:W.boxHalfZ},xe=[],Se=0,Ce=!1,J=`orbit`,we=0,Te=0,Y=[0,2.4,0],Ee=60,Ne=0,Pe=performance.now(),Fe=performance.now(),Ie=0,Le=!1,Re=()=>document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`;function ze(){return{halfX:W.boxHalfX,height:W.boxHeight,halfZ:W.boxHalfZ}}function Be(){let e=j(W.presetId),t=je(W.seed),{materialTable:n,reactionTable:r}=c([...new Set([...u.map(e=>e.key),...e.materials,...Array.isArray(W.customMaterials)?W.customMaterials:[],...W.waterBath?[`H2O`]:[],...e.poolMaterial?[e.poolMaterial]:[],...e.secondPoolMaterial?[e.secondPoolMaterial]:[],W.selectedMaterial])]);xe=r.reactions;let i=W.spawnMaterialMode===`selected-only`?[W.selectedMaterial]:Array.isArray(W.customMaterials)&&W.customMaterials.length>0?W.customMaterials:e.materials,a=W.resolution,o=ze();q=o;let s=[],d=[],p=[];if(ve=[],e.customRig===`robotic-gripper`){let e=.14,i=z({mesh:I({halfExtents:[1.8,.24,.34]}),particleRadius:e,material:`W`});s.push({position:[0,5.4,0],isStatic:!0,materialKey:`W`,shapeId:20,customMesh:i.centeredMesh,renderScale:1,temperatureK:295,particles:i.particles});let a=z({mesh:P({length:2.2,width:.34,thickness:.42,tipHook:.65,side:-1}),particleRadius:e,material:`Fe`}),o=z({mesh:P({length:2.2,width:.34,thickness:.42,tipHook:.65,side:1}),particleRadius:e,material:`Fe`}),c=-1.05,l=1.05,u=5.1;s.push({position:[c-a.comOffset[0],u-(1-a.comOffset[1]),0],materialKey:`Fe`,shapeId:21,customMesh:a.centeredMesh,renderScale:1,temperatureK:295,particles:a.particles}),s.push({position:[l-o.comOffset[0],u-(1-o.comOffset[1]),0],materialKey:`Fe`,shapeId:22,customMesh:o.centeredMesh,renderScale:1,temperatureK:295,particles:o.particles}),p.push({bodyA:1,bodyB:0,type:f.REVOLUTE_HINGE,anchorA:[-a.comOffset[0],1-a.comOffset[1],0],anchorB:[c,-.3,0],axisA:[0,0,1],axisB:[0,0,1],limitMin:-.55,limitMax:.45,motorTargetVel:W.motorTargetVel,motorMaxTorque:36e3}),p.push({bodyA:2,bodyB:0,type:f.REVOLUTE_HINGE,anchorA:[-o.comOffset[0],1-o.comOffset[1],0],anchorB:[l,-.3,0],axisA:[0,0,1],axisB:[0,0,1],limitMin:-.45,limitMax:.55,motorTargetVel:-W.motorTargetVel,motorMaxTorque:36e3}),ve.push(0,1);let m=z({mesh:F({outerRadius:1.85,wallThickness:.3,height:1.55,segments:20}),particleRadius:.16,material:`W`});s.push({position:[0,.85,0],isStatic:!0,materialKey:`W`,shapeId:23,customMesh:m.centeredMesh,renderScale:1,temperatureK:W.floorTempK,particles:m.particles});let h=_({shape:`Box`,resolution:2,particleRadius:.17,material:`H2O`}),g=_({shape:`Box`,resolution:2,particleRadius:.16,material:`Sn`});for(let e=0;e<6;e+=1){let n=e%2==0,r=n?h:g;s.push({position:[(e%3-1)*.48,3.3+Math.floor(e/3)*.72,(t()-.5)*.35],quaternion:Me(t),materialKey:n?`H2O`:`Sn`,shape:`Box`,shapeId:y.Box,renderScale:r.renderScale,temperatureK:n?265:440,particles:r.particles})}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:d,jointSpecs:p}}if(e.customRig===`gear-piston`){let e=.14,i=z({mesh:ee({teeth:8,outerRadius:1.35,rootRadius:.92,holeRadius:.28,thickness:.44}),particleRadius:e,material:`Cu`}),a=z({mesh:ee({teeth:8,outerRadius:1.35,rootRadius:.92,holeRadius:.28,thickness:.44}),particleRadius:e,material:`Fe`});s.push({position:[-1.22,3.6,0],materialKey:`Cu`,shapeId:24,customMesh:i.centeredMesh,renderScale:1,temperatureK:295,particles:i.particles}),s.push({position:[1.22,3.6,0],quaternion:[0,0,Math.sin(Math.PI/16),Math.cos(Math.PI/16)],materialKey:`Fe`,shapeId:25,customMesh:a.centeredMesh,renderScale:1,temperatureK:295,particles:a.particles}),p.push({bodyA:0,bodyB:-1,type:f.REVOLUTE_HINGE,anchorA:[0,0,0],anchorB:[-1.22,3.6,0],axisA:[0,0,1],axisB:[0,0,1],motorTargetVel:W.motorTargetVel,motorMaxTorque:85e3}),p.push({bodyA:1,bodyB:-1,type:f.REVOLUTE_HINGE,anchorA:[0,0,0],anchorB:[1.22,3.6,0],axisA:[0,0,1],axisB:[0,0,1],damping:.04}),ve.push(0);let o=z({mesh:I({halfExtents:[.55,.35,.45]}),particleRadius:e,material:`W`});s.push({position:[3.2,3.8,0],materialKey:`W`,shapeId:26,customMesh:o.centeredMesh,renderScale:1,temperatureK:295,particles:o.particles}),p.push({bodyA:2,bodyB:-1,type:f.PRISMATIC_SLIDER,anchorA:[0,0,0],anchorB:[3.2,2.2,0],axisA:[0,1,0],axisB:[0,1,0],limitMin:-1.1,limitMax:2.2,motorTargetVel:-1.6,motorMaxForce:42e3});let c=_({shape:`Sphere`,resolution:2,particleRadius:.22,material:`Au`});s.push({position:[-3.2,5.2,0],velocity:[4.5,0,0],materialKey:`Au`,shape:`Sphere`,shapeId:y.Sphere,renderScale:c.renderScale,temperatureK:295,particles:c.particles}),p.push({bodyA:3,bodyB:-1,type:f.SPRING_DAMPER,anchorA:[0,.35,0],anchorB:[-3.2,7.6,0],restLength:2,stiffness:18e3,damping:120});let l=[`Au`,`SiO2`,`Cu`,`Fe`];for(let e=0;e<12;e+=1){let n=l[e%l.length],r=_({shape:`Box`,resolution:2,particleRadius:.16,material:n});s.push({position:[-2+e%4*1.45,5.8+Math.floor(e/4)*.95,(t()-.5)*.45],quaternion:Me(t),materialKey:n,shape:`Box`,shapeId:y.Box,renderScale:r.renderScale,temperatureK:295,particles:r.particles})}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:d,jointSpecs:p}}if(e.customRig===`hypervelocity-shock`){let e=[`Cu`,`Au`,`SiO2`,`Fe`];for(let t=0;t<3;t+=1)for(let n=-2;n<=2;n+=1)for(let r=-1;r<=1;r+=1){let i=e[(t+Math.abs(n))%e.length],a=_({shape:`Box`,resolution:2,particleRadius:.17,material:i});s.push({position:[n*.78,.42+t*.78,r*.78],materialKey:i,shape:`Box`,shapeId:y.Box,renderScale:a.renderScale,temperatureK:293,particles:a.particles})}let t=_({shape:`Sphere`,resolution:2,particleRadius:.22,material:`W`});for(let e=0;e<4;e+=1)s.push({position:[-1.5+e*1,9.5+e*1.4,e%2==0?-.35:.35],velocity:[0,-24,0],materialKey:`W`,shape:`Sphere`,shapeId:y.Sphere,renderScale:t.renderScale,temperatureK:320,particles:t.particles});return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:d,jointSpecs:p}}if(e.customRig===`capillary-wetting`){let e=z({mesh:I({halfExtents:[1.8,.26,1.8]}),particleRadius:.16,material:`SiO2`}),t=z({mesh:I({halfExtents:[1.8,.26,1.8]}),particleRadius:.16,material:`C`});s.push({position:[-2.1,.45,0],isStatic:!0,materialKey:`SiO2`,shapeId:27,customMesh:e.centeredMesh,renderScale:1,temperatureK:295,particles:e.particles}),s.push({position:[2.1,.45,0],isStatic:!0,materialKey:`C`,shapeId:28,customMesh:t.centeredMesh,renderScale:1,temperatureK:295,particles:t.particles});let i=.15;for(let e of[[-2.1,1.85,0],[2.1,1.85,0]])for(let t=-3;t<=3;t+=1)for(let n=-3;n<=3;n+=1)for(let r=-3;r<=3;r+=1)t*t+n*n+r*r>9.2||d.push({position:[e[0]+t*i*1.9,e[1]+n*i*1.9,e[2]+r*i*1.9],velocity:[0,-.4,0],radius:i,materialKey:`H2O`,temperatureK:296,regime:1,isBath:!1});return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:d,jointSpecs:p}}let m=W.waterBath?.65:1,g=W.spawnShape===`Mix`||W.spawnShape===`Tetris`?2.15:1.32,v=Math.max(.09,Math.min(.24,W.particleRadius*(2/Math.max(1,a)))),b=Math.max(2*v*a*g,.36),x=.45,S=Math.max(2,2*(o.halfX-x)),C=Math.max(2,2*(o.halfZ-x)),w=Math.max(2,o.height-m-x),T=Math.cbrt(S*C*w*.78/Math.max(1,W.objectCount));if(b>T){let e=T/b;v=Math.max(.036,v*e),b=Math.max(2*v*a*g,T*.96)}let E=b,O=Math.max(.25,Math.min(.75,E*.55)),k=Math.max(2,2*(o.halfX-O)),A=Math.max(2,2*(o.halfZ-O)),M=Math.max(2,o.height-m-O),N=Math.max(2,Math.floor(k/E)),L=Math.max(2,Math.floor(A/E)),R=N*L,re=k/N,ie=A/L,ae=Math.max(1,Math.ceil(W.objectCount/R)),oe=Math.min(E*1.12,M/ae),se=new Map,ce=(e,t)=>{let n=`${e}|${t}|${a}|${v}`;if(se.has(n))return se.get(n);if(e===`CustomObj`&&_e){let e=z({mesh:_e,particleRadius:Math.max(.11,v*.9),material:l(t),maxParticles:96}),r={...e,shapeId:30,customMesh:e.centeredMesh};return se.set(n,r),r}if(D[e]!==void 0){let r=Math.max(.45,Math.min(1,a*v/.42)),i=z({mesh:ne(e,{outerRadius:.95*r,rootRadius:.66*r,holeRadius:.22*r,thickness:.36*r,majorRadius:.72*r,minorRadius:.24*r,height:.95*r,wallThickness:.2*r,length:1.35*r,width:.3*r,innerRadius:.56*r,depth:.42*r}),particleRadius:Math.max(.1,v*.92),material:l(t),maxParticles:96}),o={...i,shapeId:D[e],customMesh:i.centeredMesh};return se.set(n,o),o}let r=_({shape:e,resolution:a,particleRadius:v,material:l(t)});return se.set(n,r),r},le=Math.max(1.5,E*1.2),ue=new Map,de=(e,t,n)=>`${e},${t},${n}`,fe=[0,Math.max(W.sphereRadius+.35,2.2),0];for(let n=0;n<W.objectCount;n+=1){let r=W.spawnShape;if(r===`Mix`){let e=t();r=e<.3?`Box`:e<.56?`Cylinder`:e<.78?`Sphere`:`Tetris_${h[Math.floor(t()*h.length)]}`}else r===`Tetris`&&(r=`Tetris_${h[Math.floor(t()*h.length)]}`);let a=i[n%i.length],c=ce(r,a),l=Math.floor(n/R),u=n%R,d=u%N,f=Math.floor(u/N),p=(t()-.5)*Math.min(.28,re*.22),g=(t()-.5)*Math.min(.28,ie*.22),_=(t()-.5)*Math.min(.18,oe*.14),v=-o.halfX+O+(d+.5)*re+p,b=-o.halfZ+O+(f+.5)*ie+g,x=m+(l+.5)*oe+_,S=W.presetId===`brittle-impact`?-(3.5+t()*3.5):(t()-.5)*.6,C=r.startsWith(`Tetris_`)?c.renderScale*1.15:c.renderScale*1.22;if(s.push({position:[v,x,b],quaternion:Me(t),velocity:[(t()-.5)*.9,S,(t()-.5)*.9],angularVelocity:[(t()-.5)*1.2,(t()-.5)*1.2,(t()-.5)*1.2],materialKey:a,shape:r,shapeId:c.shapeId??y[r]??0,customMesh:c.customMesh||null,renderScale:c.renderScale,temperatureK:e.initTempK,particles:c.particles}),W.waterBath){let e=de(Math.floor(v/le),Math.floor(x/le),Math.floor(b/le));ue.has(e)||ue.set(e,[]),ue.get(e).push({x:v,y:x,z:b,r:C})}}if(W.waterBath){let n=Math.max(2.2,o.halfX-.45),r=Math.max(2.2,o.halfZ-.45),i=Math.max(2,Math.min(24,Math.trunc(Number(W.waterBathLayers)||8))),a=te.tier===`mobile`?1800:4800,s=Math.round(a*Math.max(1,i/12)),c=W.particleRadius,l=2*n/(c*1.98)*(2*r/(c*1.98))*i,u=l>s*1.15?Math.cbrt(l/(s*1.05)):1,f=Math.min(.32,c*u),p=f*2.02,m=e.initialFluidPool&&e.poolMaterial?e.poolMaterial:`H2O`,h=e.initialFluidPool&&e.poolTempK!=null?e.poolTempK:295,g=e.initialFluidPool&&e.secondPoolMaterial?e.secondPoolMaterial:null,_=e.initialFluidPool&&e.secondPoolTempK!=null?e.secondPoolTempK:640,v=(e,t,n)=>{if(W.sphereRadius>0){let r=e-fe[0],i=t-fe[1],a=n-fe[2],o=W.sphereRadius+f*1.28;if(r*r+i*i+a*a<o*o)return!0}let r=Math.floor(e/le),i=Math.floor(t/le),a=Math.floor(n/le);for(let o=-1;o<=1;o+=1)for(let s=-1;s<=1;s+=1)for(let c=-1;c<=1;c+=1){let l=ue.get(de(r+c,i+s,a+o));if(l)for(let r=0;r<l.length;r+=1){let i=l[r],a=e-i.x,o=t-i.y,s=n-i.z,c=i.r+f*1.15;if(a*a+o*o+s*s<c*c)return!0}}return!1};for(let e=0;e<i;e+=1){let i=f+.08+e*p;if(i>q.height-f)break;for(let a=-n+f;a<=n-f;a+=p)for(let n=-r+f;n<=r-f&&!(d.length>=s);n+=p){if(v(a,i,n))continue;let r=!!g&&a>.2&&e>=2;d.push({position:[a+(t()-.5)*.04,i+(t()-.5)*.02,n+(t()-.5)*.04],velocity:[0,0,0],radius:f,materialKey:r?g:m,temperatureK:r?_:h,regime:1,isBath:!r})}}}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:d,jointSpecs:p}}function Ve(){let e=Math.max(1,q.halfX/6.2);V.dist=Math.min(92,24.5*e),V.target=[0,Math.min(14,4.6*e),0]}function He(){let e=document.getElementById(`dyn-rxn-list`);if(!e)return;let t=xe.filter(e=>{let t=j(W.presetId),n=new Set([...W.spawnMaterialMode===`selected-only`?[W.selectedMaterial]:t.materials,...W.waterBath?[`H2O`]:[],...t.poolMaterial?[t.poolMaterial]:[],...t.secondPoolMaterial?[t.secondPoolMaterial]:[]].map(e=>String(e).toLowerCase()));return n.has(e.leftKey.toLowerCase())&&n.has(e.rightKey.toLowerCase())}),n=t.length?t:xe.slice(0,6);if(!n.length){e.innerHTML=`<div>No exothermic pairs in current material set.</div>`;return}let r=j(W.presetId),i=String(r.initialFluidPool&&r.poolMaterial?r.poolMaterial:`H2O`).toLowerCase();e.innerHTML=(W.waterBath&&W.waterBathChemical&&!t.some(e=>e.leftKey.toLowerCase()===i||e.rightKey.toLowerCase()===i)?`<div style="padding:4px 6px;border:1px dashed var(--accent);border-radius:4px;color:var(--text);">Water Chemistry ON — current solids are water-inert. Pick <b>Li</b>, <b>K</b>, <b>Na</b>, <b>Cs</b> or <b>Ca</b> to react!</div>`:``)+n.slice(0,8).map(e=>{let t=(e.leftKey.toLowerCase()===i||e.rightKey.toLowerCase()===i)&&W.waterBath,n=t?!!W.waterBathChemical:W.reactionGain>0,r=t?W.waterBathChemical?`ACTIVE (WATER BATH)`:`OFF (Water Chem OFF)`:W.reactionGain>0?`ACTIVE`:`OFF (gain=0)`;return`
      <div style="padding:4px 6px;border:1px solid var(--border);border-radius:4px;opacity:${n?`1`:`0.62`};">
        <div style="color:var(--text);font-weight:700;">${e.equation}</div>
        <div>T_ign ≥ ${e.activationTempK} K · ΔH = ${e.enthalpyKJPerEq} kJ · ${r}</div>
      </div>
    `}).join(``)}function X(){K&&=(K.dispose(),null);let e=q.halfX,{materialTable:t,reactionTable:n,rigidBodySpecs:r,freeFluidParticles:i,jointSpecs:a}=Be();be=r,Se=0,Y=[0,Math.max(W.sphereRadius+.35,2.2),0],K=p(ie,{rigidBodySpecs:r,freeFluidParticles:i,jointSpecs:a,materialTable:t,reactionTable:n,boxMin:[-q.halfX,0,-q.halfZ],boxMax:[q.halfX,q.height,q.halfZ],enableBoxBounds:!0,gravity:[0,W.gravityY,0],floorTempK:W.floorTempK,ceilingTempK:W.ceilingTempK,ambientTempK:W.ambientTempK,spherePos:Y,sphereRadius:W.sphereRadius,sphereTempK:W.sphereTempK,thermalGain:W.thermalGain,fractureGain:W.fractureGain,reactionGain:W.reactionGain,waterBathThermal:W.waterBathThermal,waterBathChemical:W.waterBathChemical,shockEosGain:W.shockEosGain,capillaryWettingGain:W.capillaryWettingGain,emCoilCurrentA:W.emCoilCurrentA,emCoilRadius:W.emCoilCurrentA>0?W.emCoilRadius>0?W.emCoilRadius:2.8:0,emCoilPos:W.emCoilPos}),Math.abs(q.halfX-e)>2&&Ve(),pe.bindSession(K,be),B=g(de,{materialTable:t,reactionTable:n}).then(e=>{fe=[...e?.closureIds||[]]}).catch(()=>{}),We(K.getTelemetry()),Ue(W.selectedMaterial),He()}function Z(){if(K){if(K.setRuntimeParams({gravity:[0,W.gravityY,0],boxMin:[-q.halfX,0,-q.halfZ],boxMax:[q.halfX,q.height,q.halfZ],floorTempK:W.floorTempK,ceilingTempK:W.ceilingTempK,ambientTempK:W.ambientTempK,sphereRadius:W.sphereRadius,sphereTempK:W.sphereTempK,thermalGain:W.thermalGain,fractureGain:W.fractureGain,reactionGain:W.reactionGain,waterBathThermal:W.waterBathThermal,waterBathChemical:W.waterBathChemical,shockEosGain:W.shockEosGain,capillaryWettingGain:W.capillaryWettingGain,emCoilCurrentA:W.emCoilCurrentA,emCoilRadius:W.emCoilCurrentA>0?W.emCoilRadius>0?W.emCoilRadius:2.8:0,emCoilPos:W.emCoilPos}),ve.length>0&&K.setJointMotor)for(let e=0;e<ve.length;e+=1){let t=ve[e],n=W.presetId===`robotic-gripper-ice`&&e===1?-1:1;K.setJointMotor(t,{targetVel:W.motorTargetVel*n})}He()}}function Q(e,t=1){return Number.isFinite(e)?Math.abs(e)>=1e9?`${(e/1e9).toFixed(1)} GPa`:Math.abs(e)>=1e6?`${(e/1e6).toFixed(1)} MPa`:e.toFixed(t):`—`}function Ue(e){let t=l(e),n=document.getElementById(`ctrl-z-picker`);if(n&&Number.isFinite(t.atomicNumber)&&t.atomicNumber>=1&&t.atomicNumber<=118&&(n.value=String(t.atomicNumber)),!O)return;let r=t.albedoLinear.map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),i=t.f0Rgb.map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),a=t.metallic>.45?i:r;O.innerHTML=`
      <div class="mat-hdr">
        <span class="mat-swatch" style="background:rgb(${a[0]},${a[1]},${a[2]});"></span>
        <div>
          <strong>${t.name} (${t.key})</strong>
          <small>${t.crystalStructure} · ${t.isDuctile?`Ductile`:`Brittle`} (K/G=${t.pughRatio}) · ${t.pbrSource}</small>
        </div>
      </div>
      <div class="kv-grid">
        <div class="kv"><span>Density (solid/liq)</span><b>${Math.round(t.rhoSolid)} / ${Math.round(t.rhoLiquid)} kg/m³</b></div>
        <div class="kv"><span>Young's E / Shear G</span><b>${Q(t.youngsModulusPa)} / ${Q(t.shearModulusPa)}</b></div>
        <div class="kv"><span>Melt Tₘ / Boil T_b</span><b>${Math.round(t.meltTempK)} K / ${Math.round(t.boilTempK)} K</b></div>
        <div class="kv"><span>Latent ΔH_fus / C_p</span><b>${(t.latentHeatFusionJKg/1e3).toFixed(0)} kJ/kg · ${Math.round(t.cpJKgK)} J/kg·K</b></div>
        <div class="kv"><span>Conductivity k / γ</span><b>${t.thermalCondWMK.toFixed(1)} W/m·K · ${t.surfaceTensionNM.toFixed(2)} N/m</b></div>
        <div class="kv"><span>EM σ / Curie T_C</span><b>${t.electricalConductivitySPerM>=100?`${(t.electricalConductivitySPerM*1e-6).toFixed(1)} MS/m`:`Insulator`} · ${t.curieOrNeelTempK>0?`${Math.round(t.curieOrNeelTempK)} K`:t.magneticPhase}</b></div>
        <div class="kv"><span>Grüneisen γ / Wetting</span><b>γ₀=${t.gruneisenGamma.toFixed(2)} (s=${t.hugoniotSlopeS.toFixed(2)}) · cos θ=${t.contactAngleCos.toFixed(2)}</b></div>
        <div class="kv"><span>PBR (M / R / IOR)</span><b>${t.metallic.toFixed(2)} / ${t.roughness.toFixed(2)} / n=${t.ior.toFixed(2)}</b></div>
      </div>
    `}function We(e){if(!e)return;let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=String(t))};t(`hud-fps`,`${Math.round(Ee)}`),t(`hud-bodies`,`${e.intactBodyCount}/${e.bodyCount}`),t(`hud-particles`,`${e.particleCount}`),t(`hud-rigid`,`${e.rigidParticleCount}`),t(`hud-sph`,`${e.sphLiquidCount}`),t(`hud-frac`,`${e.fracturedCount}`),t(`hud-vapor`,`${e.vaporCount}`),t(`hud-rxn`,`${e.reactionEventCount||0}`),t(`hud-rxn-badge`,`${e.reactionEventCount||0}`),t(`hud-temp`,`${Math.round(e.avgTempK)} K`),t(`hud-ke`,e.kineticEnergy>=1e6?`${(e.kineticEnergy/1e6).toFixed(2)} MJ`:`${(e.kineticEnergy/1e3).toFixed(1)} kJ`);let n=document.getElementById(`hud-sph-status`);if(n){let t=e.sphLiquidCount>0||e.vaporCount>0;n.textContent=t?`SPH ACTIVE (${e.sphLiquidCount})`:`SPH DORMANT (0)`,n.dataset.active=t?`1`:`0`}let r=document.getElementById(`hud-rxn-chip`);r&&(r.dataset.active=(e.reactionEventCount||0)>0?`1`:`0`)}function Ge(){if(w){w.innerHTML=``;for(let e of Ae){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn${e.id===W.presetId?` active`:``}`,t.dataset.presetId=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>qe(e.id)),w.appendChild(t)}}}function Ke(){if(!E)return;E.innerHTML=``;let e=new Set(u.map(e=>e.key)),t=[...(Array.isArray(W.customMaterials)?W.customMaterials:[]).filter(t=>t&&!e.has(t)).map(e=>({key:e,label:`${e} (Sampled)`})),...u];for(let e of t){let t=l(e.key),n=(t.metallic>.45?t.f0Rgb:t.albedoLinear).map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),r=document.createElement(`button`);r.type=`button`,r.className=`mat-chip${e.key===W.selectedMaterial?` active`:``}`,r.title=`${e.label} — ρ=${Math.round(t.rhoSolid)} kg/m³, T_m=${Math.round(t.meltTempK)} K`,r.innerHTML=`<span class="dot" style="background:rgb(${n[0]},${n[1]},${n[2]});"></span><span>${t.key}</span>`,r.addEventListener(`click`,()=>{W.selectedMaterial=e.key,Ue(e.key),Ke(),G(),W.spawnMaterialMode===`selected-only`&&X()}),E.appendChild(r)}}function $(){let e=(e,t,n,r)=>{let i=document.getElementById(e);i&&(i.value=String(t));let a=document.getElementById(n);a&&(a.textContent=r?r(t):String(t))};e(`ctrl-count`,W.objectCount,`val-count`),e(`ctrl-res`,W.resolution,`val-res`,e=>`${e}³`),e(`ctrl-shape`,W.spawnShape),e(`ctrl-mat-mode`,W.spawnMaterialMode),e(`ctrl-render-mode`,W.renderMode),e(`ctrl-floor-temp`,W.floorTempK,`val-floor-temp`,e=>`${Math.round(e)} K`),e(`ctrl-ceil-temp`,W.ceilingTempK,`val-ceil-temp`,e=>`${Math.round(e)} K`),e(`ctrl-sphere-temp`,W.sphereTempK,`val-sphere-temp`,e=>`${Math.round(e)} K`),e(`ctrl-sphere-rad`,W.sphereRadius,`val-sphere-rad`,e=>`${Number(e).toFixed(1)} m`),e(`ctrl-gravity`,W.gravityY,`val-gravity`,e=>`${Number(e).toFixed(1)} m/s²`),e(`ctrl-thermal`,W.thermalGain,`val-thermal`,e=>`${Number(e).toFixed(0)}×`),e(`ctrl-fracture`,W.fractureGain,`val-fracture`,e=>`${Number(e).toFixed(1)}×`),e(`ctrl-rxn-gain`,W.reactionGain,`val-rxn-gain`,e=>`${Number(e).toFixed(1)}×`),e(`ctrl-water-depth`,W.waterBathLayers,`val-water-depth`,e=>`${Math.round(e)} layers`),e(`ctrl-motor-vel`,W.motorTargetVel,`val-motor-vel`,e=>`${Number(e).toFixed(1)} rad/s`),e(`ctrl-em-coil`,W.emCoilCurrentA,`val-em-coil`,e=>`${Math.round(e)} A`);let t=document.getElementById(`ctrl-shock-eos`);t&&(t.checked=W.shockEosGain>.01);let n=document.getElementById(`ctrl-cap-wet`);n&&(n.checked=W.capillaryWettingGain>.01);let r=document.getElementById(`ctrl-main-light`);r&&(r.checked=W.mainLight);let i=document.getElementById(`btn-stage-main-light`);i&&(i.dataset.on=W.mainLight?`1`:`0`,i.setAttribute(`aria-pressed`,W.mainLight?`true`:`false`),i.textContent=W.mainLight?`💡 Light ON`:`🌙 Light OFF`);let a=document.getElementById(`ctrl-water-bath`);a&&(a.checked=W.waterBath);let o=document.getElementById(`ctrl-water-thermo`);o&&(o.checked=W.waterBathThermal);let s=document.getElementById(`ctrl-water-chem`);s&&(s.checked=W.waterBathChemical);let c=document.getElementById(`water-bath-subopts`);c&&(c.style.opacity=W.waterBath?`1`:`0.62`);let l=document.getElementById(`ctrl-oscillate`);l&&(l.checked=W.oscillate);let u=document.getElementById(`btn-pause`);u&&(u.textContent=W.paused?`▶ Play`:`⏸ Pause`);let d=document.getElementById(`dyn-preset-pill`),f=j(W.presetId),p=Array.isArray(W.customMaterials)&&W.customMaterials.length>0;if(d){d.textContent=``;let e=p?W.sourceLabel||`Universes Sample`:f.name,t=p?W.customMaterials.slice(0,4).join(` · `):f.tag;d.appendChild(document.createTextNode(`${e} `));let n=document.createElement(`span`);n.className=`pill-tag`,n.textContent=t,d.appendChild(n)}let m=document.getElementById(`dyn-preset-desc`);m&&(m.textContent=p?`Sampled from ${W.sourceLabel||`ULG Universes`} — simulating ${W.customMaterials.join(`, `)} at T=${Math.round(W.floorTempK)} K, g=${Math.abs(W.gravityY).toFixed(2)} m/s² with live Gate 1–2 PBR, SPH melting/boiling, Pugh fracture & GPU reactions.`:f.summary),G()}function qe(e){let t=j(e),n=ge(t);W.presetId=t.id,W.customMaterials=[],W.sourceLabel=``,W.objectCount=n.objectCount,W.resolution=n.resolution,W.spawnShape=n.spawnShape,W.spawnMaterialMode=n.spawnMaterialMode,W.renderMode=n.renderMode,W.mainLight=n.mainLight,W.floorTempK=n.floorTempK,W.ceilingTempK=n.ceilingTempK,W.ambientTempK=t.ambientTempK,W.sphereTempK=n.sphereTempK,W.sphereRadius=n.sphereRadius,W.oscillate=n.oscillate,W.ampX=t.ampX,W.ampY=t.ampY,W.ampZ=t.ampZ,W.gravityY=n.gravityY,W.boxHalfX=t.boxHalfX,W.boxHeight=t.boxHeight,W.boxHalfZ=t.boxHalfZ,W.thermalGain=n.thermalGain,W.fractureGain=n.fractureGain,W.reactionGain=n.reactionGain,W.waterBath=n.waterBath,W.waterBathLayers=n.waterBathLayers,W.waterBathThermal=n.waterBathThermal,W.waterBathChemical=n.waterBathChemical,W.selectedMaterial=n.selectedMaterial,W.seed=n.seed,W.motorTargetVel=Number(t.motorTargetVel)||0,W.emCoilCurrentA=Number(t.emCoilCurrentA)||0,W.emCoilRadius=Number(t.emCoilRadius)||0,W.emCoilPos=Array.isArray(t.emCoilPos)?[...t.emCoilPos]:[0,2.2,0],W.shockEosGain=Number(t.shockEosGain)||0,W.capillaryWettingGain=Number(t.capillaryWettingGain)||0,Ge(),Ke(),$(),X()}function Je(){let e=(e,t,n)=>document.getElementById(e)?.addEventListener(t,n),t=e=>{W.objectCount=Math.max(8,Math.min(re,Math.trunc(Number(e)||96))),W.objectCount>=1e3&&W.resolution>=3&&(W.resolution=1),$(),X()};e(`ctrl-count`,`change`,e=>t(e.target.value));for(let e of document.querySelectorAll(`.count-quick`))e.addEventListener(`click`,()=>{let n=Number(e.dataset.count)||96;n>=1e3&&W.resolution>1&&(W.resolution=1),t(n)});e(`ctrl-res`,`change`,e=>{W.resolution=Math.max(1,Math.min(3,Number(e.target.value)||2)),$(),X()}),e(`ctrl-shape`,`change`,e=>{W.spawnShape=e.target.value,G(),X()}),e(`ctrl-mat-mode`,`change`,e=>{W.spawnMaterialMode=e.target.value,G(),X()}),e(`ctrl-render-mode`,`change`,e=>{W.renderMode=Number(e.target.value)||0,G()}),e(`ctrl-main-light`,`change`,e=>{W.mainLight=!!e.target.checked,$()}),e(`btn-stage-main-light`,`click`,()=>{W.mainLight=!W.mainLight,$()}),e(`ctrl-water-bath`,`change`,e=>{W.waterBath=!!e.target.checked,$(),X()}),e(`ctrl-water-depth`,`change`,e=>{W.waterBathLayers=Math.max(3,Math.min(24,Math.trunc(Number(e.target.value)||8))),W.waterBath||=!0,$(),X()}),e(`ctrl-water-thermo`,`change`,e=>{W.waterBathThermal=!!e.target.checked;let t=W.waterBathThermal&&!W.waterBath;t&&(W.waterBath=!0),$(),t?X():Z()}),e(`ctrl-water-chem`,`change`,e=>{W.waterBathChemical=!!e.target.checked;let t=W.waterBathChemical&&!W.waterBath;t&&(W.waterBath=!0),$(),t?X():Z()}),e(`ctrl-floor-temp`,`input`,e=>{W.floorTempK=Number(e.target.value),$(),Z()}),e(`ctrl-ceil-temp`,`input`,e=>{W.ceilingTempK=Number(e.target.value),$(),Z()}),e(`ctrl-sphere-temp`,`input`,e=>{W.sphereTempK=Number(e.target.value),$(),Z()}),e(`ctrl-sphere-rad`,`input`,e=>{W.sphereRadius=Number(e.target.value),$(),Z()}),e(`ctrl-gravity`,`input`,e=>{W.gravityY=Number(e.target.value),$(),Z()}),e(`ctrl-thermal`,`input`,e=>{W.thermalGain=Number(e.target.value),$(),Z()}),e(`ctrl-fracture`,`input`,e=>{W.fractureGain=Number(e.target.value),$(),Z()}),e(`ctrl-rxn-gain`,`input`,e=>{W.reactionGain=Number(e.target.value),$(),Z()}),e(`ctrl-motor-vel`,`input`,e=>{W.motorTargetVel=Number(e.target.value),$(),Z()}),e(`ctrl-em-coil`,`input`,e=>{W.emCoilCurrentA=Number(e.target.value),W.emCoilCurrentA>0&&W.emCoilRadius<=0&&(W.emCoilRadius=2.8),$(),Z()}),e(`ctrl-shock-eos`,`change`,e=>{W.shockEosGain=e.target.checked?1.6:0,Z()}),e(`ctrl-cap-wet`,`change`,e=>{W.capillaryWettingGain=e.target.checked?1.5:0,Z()}),e(`btn-open-law-ir`,`click`,()=>{ce.open()}),e(`btn-open-studio`,`click`,()=>{let e=j(W.presetId);s({...W,materials:W.spawnMaterialMode===`selected-only`?[W.selectedMaterial,`H2O`]:W.customMaterials.length>0?W.customMaterials:e.materials},d)}),e(`ctrl-obj-upload`,`change`,async e=>{let t=e.target?.files?.[0];if(t)try{_e=M(await t.text(),{targetRadius:.72,smoothNormals:!1}),W.spawnShape=`CustomObj`,W.objectCount=Math.min(W.objectCount,36),$(),X()}catch(e){C&&(C.hidden=!1,C.textContent=`OBJ parse error: ${e?.message||e}`)}}),e(`ctrl-oscillate`,`change`,e=>{W.oscillate=!!e.target.checked,G()}),e(`ctrl-z-picker`,`change`,e=>{let t=l(Math.max(1,Math.min(118,Math.trunc(Number(e.target.value)||26))));W.selectedMaterial=t.key,Ue(t.key),Ke(),G(),W.spawnMaterialMode===`selected-only`&&X()}),e(`btn-pause`,`click`,()=>{W.paused=!W.paused,$()}),e(`btn-step`,`click`,()=>{W.paused=!0,$(),Ze(1/60,!0)}),e(`btn-reset`,`click`,()=>{W.seed=W.seed+7919>>>0,G(),X()}),e(`btn-reset-cam`,`click`,()=>{V.yaw=.62,V.pitch=.36,Ve()});let n=async e=>{G();let t=window.location.href,n=document.getElementById(e),r=n?.textContent||``;try{await navigator.clipboard?.writeText?.(t),n&&(n.textContent=`✓ Copied`,setTimeout(()=>{n&&(n.textContent=r)},1400))}catch{n&&(n.textContent=`✓ URL Ready`,setTimeout(()=>{n&&(n.textContent=r)},1400))}};e(`btn-share-link`,`click`,()=>{n(`btn-share-link`)}),e(`btn-copy-url`,`click`,()=>{n(`btn-copy-url`)}),e(`btn-drop-selected`,`click`,()=>{W.spawnMaterialMode=`selected-only`,$(),X()}),e(`btn-heat-blast`,`click`,()=>{W.floorTempK=1550,W.sphereTempK=1850,W.thermalGain=42,$(),Z()}),e(`btn-cryo-blast`,`click`,()=>{W.floorTempK=120,W.sphereTempK=95,W.thermalGain=36,$(),Z()});let r=document.getElementById(`dyn-shell`);e(`btn-mobile-controls`,`click`,()=>r?.classList.toggle(`mobile-controls-open`)),e(`btn-mobile-telemetry`,`click`,()=>r?.classList.toggle(`mobile-right-open`)),e(`btn-help`,`click`,()=>{let e=document.getElementById(`dyn-help-modal`);e&&(e.hidden=!e.hidden)}),e(`btn-help-close`,`click`,()=>{let e=document.getElementById(`dyn-help-modal`);e&&(e.hidden=!0)});let i=e=>Math.max(2.8,Math.min(115,e)),a=e=>{V.dist=i(V.dist*e)};window.addEventListener(`keydown`,e=>{e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||(e.key===`+`||e.key===`=`?a(.84):e.key===`-`||e.key===`_`?a(1.19):(e.key===`l`||e.key===`L`)&&(W.mainLight=!W.mainLight,$()))});let o=new Map,c=0,u=0,f=0,p=()=>{let e=[...o.values()];if(e.length<2)return null;let t=e[0],n=e[1];return{dist:Math.max(12,Math.hypot(n.x-t.x,n.y-t.y)),midX:.5*(t.x+n.x),midY:.5*(t.y+n.y)}};b.addEventListener(`touchstart`,e=>{e.touches.length>=2&&e.preventDefault()},{passive:!1}),b.addEventListener(`touchmove`,e=>{e.preventDefault()},{passive:!1}),b.addEventListener(`pointerdown`,e=>{o.set(e.pointerId,{x:e.clientX,y:e.clientY});try{b.setPointerCapture?.(e.pointerId)}catch{}if(o.size>=2){let e=p();e&&(c=e.dist,u=e.midX,f=e.midY),Ce=!0,J=`pinch`;return}Ce=!0,we=e.clientX,Te=e.clientY,J=e.shiftKey?`sphere`:e.button===2||e.altKey?`pan`:`orbit`}),b.addEventListener(`pointermove`,e=>{if(o.has(e.pointerId)&&o.set(e.pointerId,{x:e.clientX,y:e.clientY}),!Ce)return;if(o.size>=2){let e=p();if(e){if(c>0){let t=c/e.dist;a(Math.max(.75,Math.min(1.33,t)))}let t=e.midX-u,n=e.midY-f,r=.0014*V.dist,i=Math.cos(V.yaw),o=-Math.sin(V.yaw);V.target[0]-=i*t*r,V.target[2]-=o*t*r,V.target[1]=Math.max(.5,Math.min(q.height,V.target[1]+n*r)),c=e.dist,u=e.midX,f=e.midY}return}let t=e.clientX-we,n=e.clientY-Te;if(we=e.clientX,Te=e.clientY,J===`orbit`)V.yaw-=t*.007,V.pitch=Math.max(.06,Math.min(1.48,V.pitch+n*.007));else if(J===`pan`){let e=.0014*V.dist,r=Math.cos(V.yaw),i=-Math.sin(V.yaw);V.target[0]-=r*t*e,V.target[2]-=i*t*e,V.target[1]=Math.max(.5,Math.min(q.height,V.target[1]+n*e))}else if(J===`sphere`){if(W.oscillate){W.oscillate=!1;let e=document.getElementById(`ctrl-oscillate`);e&&(e.checked=!1),G()}let e=Math.cos(V.yaw),r=-Math.sin(V.yaw);Y[0]=Math.max(-q.halfX,Math.min(q.halfX,Y[0]+e*t*.04)),Y[2]=Math.max(-q.halfZ,Math.min(q.halfZ,Y[2]+r*t*.04)),Y[1]=Math.max(W.sphereRadius*.6,Math.min(q.height-1,Y[1]-n*.04))}});let m=e=>{if(o.delete(e.pointerId),o.size>=2){let e=p();e&&(c=e.dist,u=e.midX,f=e.midY);return}if(c=0,o.size===1){let[e]=o.values();we=e.x,Te=e.y,J=`orbit`,Ce=!0}else Ce=!1};b.addEventListener(`pointerup`,m),b.addEventListener(`pointercancel`,m),b.addEventListener(`lostpointercapture`,m),b.addEventListener(`contextmenu`,e=>e.preventDefault()),b.addEventListener(`wheel`,e=>{e.preventDefault();let t=x(e);a(Math.exp(t*.0012))},{passive:!1})}function Ye(){let e=b.getBoundingClientRect(),t=Math.max(2,Math.floor((e.width||window.innerWidth)*R)),n=Math.max(2,Math.floor((e.height||window.innerHeight)*R));(b.width!==t||b.height!==n)&&(b.width=t,b.height=n)}window.addEventListener(`resize`,Ye),Ye();let Xe=0;async function Ze(e,t=!1){if(!K||Le)return;if(Se+=e,W.oscillate&&W.sphereRadius>0){let t=Math.sin(Se*1.9)*W.ampX,n=Math.cos(Se*1.35)*W.ampZ,r=Math.max(W.sphereRadius*.82,1.4+Math.sin(Se*2.8)*W.ampY);K.setRuntimeParams({spherePos:[t,r,n],sphereDt:e})}else K.setRuntimeParams({spherePos:Y,sphereDt:e});Xe+=1;let n=t||Xe%6==0,r=K.particleCount>18e3,i=await K.step({dt:r?1/180:1/240,substeps:r?3:4,readTelemetry:n});n&&We(i),Ye(),pe.render({cameraPos:me(),cameraTarget:V.target,renderMode:W.renderMode,isLightTheme:Re(),mainLight:W.mainLight,particleScale:1,timeSec:Se})}function Qe(e){if(Le)return;Ie=requestAnimationFrame(Qe);let t=Math.min(.05,Math.max(.004,(e-Fe)*.001));Fe=e,Ne+=1,e-Pe>=500&&(Ee=Ne*1e3/Math.max(1,e-Pe),Ne=0,Pe=e),!W.paused&&K?Ze(t,!1):K&&(Ye(),pe.render({cameraPos:me(),cameraTarget:V.target,renderMode:W.renderMode,isLightTheme:Re(),mainLight:W.mainLight,particleScale:1,timeSec:Se}))}Je(),Ge(),Ke(),$(),X(),await B,Ie=requestAnimationFrame(Qe);let $e=Object.freeze({getState:()=>({presetId:W.presetId,params:{...W},telemetry:K?.getTelemetry()||null,gpuErrors:[...oe],hardwareTier:te.tier,maxBodyCount:re,arena:{...q},cameraDist:V.dist,discoveredReactions:xe,moduleRegistered:se.hasModule(`hybrid-rigid-sph-dynamics@1`),closureCount:de.list().length,closureIds:[...fe]}),getTelemetry:()=>K?.getTelemetry()||null,zoomBy:e=>(V.dist=Math.max(2.8,Math.min(115,V.dist*Number(e||1))),V.dist),setPreset:e=>(qe(e),$e.getState()),setParams:(e={})=>(Object.assign(W,e),$(),Z(),(e.objectCount!==void 0||e.resolution!==void 0||e.spawnShape!==void 0||e.spawnMaterialMode!==void 0||e.selectedMaterial!==void 0||e.waterBath!==void 0||e.waterBathLayers!==void 0||e.seed!==void 0)&&(Ue(W.selectedMaterial),Ke(),X()),$e.getState()),stepOnce:async(e=1)=>{for(let t=0;t<e;t+=1)await Ze(1/60,t===e-1);return K?.getTelemetry()||null},readSnapshot:()=>K?.readSnapshot?.()||null,getMaterialTable:()=>K?.materialTable||null,capturePng:()=>(K&&pe.render({cameraPos:me(),cameraTarget:V.target,renderMode:W.renderMode,isLightTheme:Re(),mainLight:W.mainLight,particleScale:1,timeSec:Se}),b.toDataURL(`image/png`)),dispose:()=>{Le=!0,cancelAnimationFrame(Ie),K?.dispose(),pe.dispose(),d?.dispose?.()}});return window.__ulgDynamicsDemo=$e,$e}typeof document<`u`&&document.getElementById(`dyn-canvas`)&&Ne().catch(e=>{let t=document.getElementById(`dyn-error`);t&&(t.hidden=!1,t.textContent=`Initialization error: ${e?.message||e}`),console.error(`[ulg-dynamics] fatal:`,e)});
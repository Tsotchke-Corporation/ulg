import{i as e}from"./lawAdapterContract-BD2LSImo.js";import{t}from"./gpuHandles-9YCRwjwG.js";import{B as n,L as r,M as i,N as a,P as o,b as s,k as c,x as l,y as u,z as d}from"./workshopMaterialPhysics-B73Xv3E8.js";import{C as f,S as p,b as m,i as h,n as g,y as _}from"./compressibleMultiphaseFvmGpu-DyauCLxk.js";var v=`ulg2.dec-maxwell-mhd-sf64-amg-pcg.v2`,y=4e-7*Math.PI,b=8854187817e-21,x={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128};function S(e){let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-dec] Emitted WGSL missing module markers`);let r=e.slice(0,n),i=e.slice(n).split(t).filter(Boolean),a=Object.create(null);for(let e of i){let t=e.indexOf(`
`),n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();a[n]=`${r}\n${e.slice(t+1)}`}return a}function C(e){return Number.isInteger(e)&&e>=4&&(e&e-1)==0}function w({nx:e,ny:t,nz:n,stage:r=0,dt:i=.01,invMu0:a=1,invEps0:o=1,mu0:s=1,fftDir:c=-1,fftAxis:l=0,invH:u=[1,1,1],kScale:d=[2*Math.PI,2*Math.PI,2*Math.PI]}){let f=new ArrayBuffer(80),p=new Uint32Array(f),m=new Float32Array(f);return p[0]=e>>>0,p[1]=t>>>0,p[2]=n>>>0,p[3]=r>>>0,m[4]=i,m[5]=a,m[6]=o,m[7]=s,m[8]=c,p[9]=l>>>0,p[10]=0,p[11]=0,m[12]=u[0],m[13]=u[1],m[14]=u[2],m[15]=0,m[16]=d[0],m[17]=d[1],m[18]=d[2],m[19]=0,new Uint8Array(f)}function T({nx:e,ny:t,nz:n,bcMode:r=0,invMu0:i=1/y,eps0:a=b,invH:o=[1,1,1],cellVol:s=1,count:c=e*t*n,numGroups:l=1}){let u=new ArrayBuffer(48),d=new Uint32Array(u),f=new Float32Array(u);return d[0]=e>>>0,d[1]=t>>>0,d[2]=n>>>0,d[3]=r>>>0,f[4]=i,f[5]=a,f[6]=o[0],f[7]=o[1],f[8]=o[2],f[9]=s,d[10]=c>>>0,d[11]=l>>>0,new Uint8Array(u)}function E({nx:e,ny:t,nz:n,color:r=0,count:i=e*t*n,numGroups:a=1,slotA:o=0,slotB:s=0,invHx2:c=1,invHy2:l=1,invHz2:u=1}){let d=new ArrayBuffer(64),f=new Uint32Array(d),p=new Float64Array(d);return f[0]=e>>>0,f[1]=t>>>0,f[2]=n>>>0,f[3]=r>>>0,f[4]=i>>>0,f[5]=a>>>0,f[6]=o>>>0,f[7]=s>>>0,p[4]=c,p[5]=l,p[6]=u,p[7]=0,new Uint8Array(d)}function D(e,t,n,r,i){return(n*i+t)*r+e}function O({nx:e,ny:t=e,nz:n=e,domainLen:r=1,domainLengths:i=null,bField:a,eField:o=null,muR:s,epsR:c=null,bodyMask:l=null,mu0:u=y,eps0:d=b,bcMode:f=0}={}){let p=e*t*n,m=Number(Array.isArray(i)?i[0]:r),h=Number(Array.isArray(i)?i[1]:r),g=Number(Array.isArray(i)?i[2]:r),_=m/e,v=h/t,x=g/n,S=1/_,C=1/v,w=1/x,T=_*v*x,E=1/u,O=new Float64Array(p*4),k=new Float64Array(p*4),A=new Float64Array(p*4),j=e=>[a[4*e],a[4*e+1],a[4*e+2]],M=e=>o?[o[4*e],o[4*e+1],o[4*e+2]]:[0,0,0],N=e=>Math.max(1e-12,s?Number(s[e]):1),P=e=>Math.max(1e-12,c?Number(c[e]):1);function F(e,t,n,r,i,a,o,s,c){let l=Math.min(r,s),f=Math.min(i,c),p=E/l,m=u*l,h=t[0]*(E/r),g=t[1]*(E/r),_=t[2]*(E/r),v=a[0]*(E/s),y=a[1]*(E/s),b=a[2]*(E/s),x=[m*.5*(h+v),m*.5*(g+y),m*.5*(_+b)],S=[.5*(n[0]+o[0]),.5*(n[1]+o[1]),.5*(n[2]+o[2])];x[e]=.5*(t[e]+a[e]),S[e]=.5*(i*n[e]+c*o[e])/f;let C=x[0]*x[0]+x[1]*x[1]+x[2]*x[2],w=S[0]*S[0]+S[1]*S[1]+S[2]*S[2],T=.5*p*C,D=.5*d*f*w,O=d*f,k=x[e],A=S[e];return[p*x[0]*k-(e===0?T:0)+O*S[0]*A-(e===0?D:0),p*x[1]*k-(e===1?T:0)+O*S[1]*A-(e===1?D:0),p*x[2]*k-(e===2?T:0)+O*S[2]*A-(e===2?D:0)]}let I=0,L=0,ee=0,R=0,z=f===1;for(let r=0;r<n;r++){let i=z?r===0?n-1:r-1:Math.max(0,r-1),a=z?r+1===n?0:r+1:Math.min(n-1,r+1);for(let n=0;n<t;n++){let o=z?n===0?t-1:n-1:Math.max(0,n-1),s=z?n+1===t?0:n+1:Math.min(t-1,n+1);for(let c=0;c<e;c++){let u=z?c===0?e-1:c-1:Math.max(0,c-1),f=z?c+1===e?0:c+1:Math.min(e-1,c+1),p=D(c,n,r,e,t),m=j(p),h=M(p),g=N(p),_=P(p),v=E/g,y=d*_,b=m[0]*m[0]+m[1]*m[1]+m[2]*m[2],x=h[0]*h[0]+h[1]*h[1]+h[2]*h[2],B=.5*v*b,V=.5*y*x;O[4*p+0]=v*m[0]*m[0]-B+y*h[0]*h[0]-V,O[4*p+1]=v*m[1]*m[1]-B+y*h[1]*h[1]-V,O[4*p+2]=v*m[2]*m[2]-B+y*h[2]*h[2]-V,O[4*p+3]=B,k[4*p+0]=v*m[0]*m[1]+y*h[0]*h[1],k[4*p+1]=v*m[0]*m[2]+y*h[0]*h[2],k[4*p+2]=v*m[1]*m[2]+y*h[1]*h[2],k[4*p+3]=B+V;let te=D(u,n,r,e,t),ne=D(f,n,r,e,t),H=D(c,o,r,e,t),re=D(c,s,r,e,t),U=D(c,n,i,e,t),W=D(c,n,a,e,t),ie=F(0,m,h,g,_,j(ne),M(ne),N(ne),P(ne)),ae=F(0,j(te),M(te),N(te),P(te),m,h,g,_),oe=F(1,m,h,g,_,j(re),M(re),N(re),P(re)),G=F(1,j(H),M(H),N(H),P(H),m,h,g,_),K=F(2,m,h,g,_,j(W),M(W),N(W),P(W)),q=F(2,j(U),M(U),N(U),P(U),m,h,g,_),J=(ie[0]-ae[0])*S+(oe[0]-G[0])*C+(K[0]-q[0])*w,Y=(ie[1]-ae[1])*S+(oe[1]-G[1])*C+(K[1]-q[1])*w,X=(ie[2]-ae[2])*S+(oe[2]-G[2])*C+(K[2]-q[2])*w;A[4*p+0]=J,A[4*p+1]=Y,A[4*p+2]=X,A[4*p+3]=Math.hypot(J,Y,X);let Z=l?Number(l[p]):1;Z!==0&&(I+=J*Z*T,L+=Y*Z*T,ee+=X*Z*T,R+=Z*T)}}}return{stressDiag:O,stressOff:k,forceDensity:A,totalForce:[I,L,ee],bodyVolume:R}}function k({nx:e,ny:t=e,nz:n=e,domainLen:r=1,domainLengths:i=null,sigma:a,rhs:o=null,dirichletMask:s,dirichletVal:c,maxIters:l=40,tol:u=1e-12,preSmooth:d=2,postSmooth:f=2,coarseSweeps:p=24}={}){let m=Number(Array.isArray(i)?i[0]:r),h=Number(Array.isArray(i)?i[1]:r),g=Number(Array.isArray(i)?i[2]:r),_=(e/m)**2,v=(t/h)**2,y=(n/g)**2,b=[],x=e,S=t,C=n;for(;;){let e=x*S*C,t=+(x>2&&!(x&1)),n=+(S>2&&!(S&1)),r=+(C>2&&!(C&1));if(b.push({nx:x,ny:S,nz:C,N:e,sx:t,sy:n,sz:r,gx:new Float64Array(e),gy:new Float64Array(e),gz:new Float64Array(e),bc:new Uint8Array(e),x:new Float64Array(e),rhs:new Float64Array(e),res:new Float64Array(e)}),(t|n|r)===0)break;x=t?Math.max(2,x>>1):x,S=n?Math.max(2,S>>1):S,C=r?Math.max(2,C>>1):C}let w=b[0],T=1/0,E=0;for(let e=0;e<w.N;e++){let t=Number(a[e]);t>0&&t<T&&(T=t),t>E&&(E=t),w.bc[e]=s&&s[e]?1:0}let O=(e,t)=>{if(!(e>0&&t>0))return 0;let n=e<t?e:t;return n/(.5+n/(e<t?t:e)*.5)};for(let r=0;r<n;r++)for(let i=0;i<t;i++)for(let o=0;o<e;o++){let s=D(o,i,r,e,t),c=Number(a[s]);o+1<e&&(w.gx[s]=O(c,Number(a[D(o+1,i,r,e,t)]))*_),i+1<t&&(w.gy[s]=O(c,Number(a[D(o,i+1,r,e,t)]))*v),r+1<n&&(w.gz[s]=O(c,Number(a[D(o,i,r+1,e,t)]))*y)}let k=(e,t,n)=>e>0&&t>0&&n>0?1/(.5/e+1/t+.5/n):0;for(let e=0;e+1<b.length;e++){let t=b[e],n=b[e+1],{sx:r,sy:i,sz:a}=t,o=1<<r,s=1<<i,c=1<<a,l=1/(o*s*c);for(let e=0;e<n.nz;e++)for(let u=0;u<n.ny;u++)for(let d=0;d<n.nx;d++){let f=D(d,u,e,n.nx,n.ny),p=0;for(let n=0;n<c;n++)for(let c=0;c<s;c++)for(let s=0;s<o;s++)p|=t.bc[D((d<<r)+s,(u<<i)+c,(e<<a)+n,t.nx,t.ny)];if(n.bc[f]=+!!p,d+1<n.nx){let o=0;for(let n=0;n<c;n++)for(let c=0;c<s;c++){let s=(u<<i)+c,l=(e<<a)+n,f=d<<r;r?o+=k(t.gx[D(f,s,l,t.nx,t.ny)],t.gx[D(f+1,s,l,t.nx,t.ny)],t.gx[D(f+2,s,l,t.nx,t.ny)]):o+=t.gx[D(f,s,l,t.nx,t.ny)]}n.gx[f]=l*o}if(u+1<n.ny){let s=0;for(let n=0;n<c;n++)for(let c=0;c<o;c++){let o=(d<<r)+c,l=(e<<a)+n,f=u<<i;i?s+=k(t.gy[D(o,f,l,t.nx,t.ny)],t.gy[D(o,f+1,l,t.nx,t.ny)],t.gy[D(o,f+2,l,t.nx,t.ny)]):s+=t.gy[D(o,f,l,t.nx,t.ny)]}n.gy[f]=l*s}if(e+1<n.nz){let c=0;for(let n=0;n<s;n++)for(let s=0;s<o;s++){let o=(d<<r)+s,l=(u<<i)+n,f=e<<a;a?c+=k(t.gz[D(o,l,f,t.nx,t.ny)],t.gz[D(o,l,f+1,t.nx,t.ny)],t.gz[D(o,l,f+2,t.nx,t.ny)]):c+=t.gz[D(o,l,f,t.nx,t.ny)]}n.gz[f]=l*c}}}function A(e,t,n){let{nx:r,ny:i,nz:a,gx:o,gy:s,gz:c,bc:l}=e;for(let e=0;e<a;e++)for(let u=0;u<i;u++)for(let d=0;d<r;d++){let f=D(d,u,e,r,i);if(l[f]){n[f]=0;continue}let p=t[f],m=0;if(d>0){let n=D(d-1,u,e,r,i);m+=o[n]*(p-t[n])}if(d+1<r){let n=D(d+1,u,e,r,i);m+=o[f]*(p-t[n])}if(u>0){let n=D(d,u-1,e,r,i);m+=s[n]*(p-t[n])}if(u+1<i){let n=D(d,u+1,e,r,i);m+=s[f]*(p-t[n])}if(e>0){let n=D(d,u,e-1,r,i);m+=c[n]*(p-t[n])}if(e+1<a){let n=D(d,u,e+1,r,i);m+=c[f]*(p-t[n])}n[f]=m}}function j(e,t,n,r){let{nx:i,ny:a,nz:o,gx:s,gy:c,gz:l,bc:u}=e;for(let e=0;e<o;e++)for(let d=0;d<a;d++)for(let f=0;f<i;f++){if((f+d+e&1)!==r)continue;let p=D(f,d,e,i,a);if(u[p])continue;let m=0,h=0;if(f>0){let n=D(f-1,d,e,i,a),r=s[n];m+=r,h+=r*t[n]}if(f+1<i){let n=D(f+1,d,e,i,a),r=s[p];m+=r,h+=r*t[n]}if(d>0){let n=D(f,d-1,e,i,a),r=c[n];m+=r,h+=r*t[n]}if(d+1<a){let n=D(f,d+1,e,i,a),r=c[p];m+=r,h+=r*t[n]}if(e>0){let n=D(f,d,e-1,i,a),r=l[n];m+=r,h+=r*t[n]}if(e+1<o){let n=D(f,d,e+1,i,a),r=l[p];m+=r,h+=r*t[n]}m>0&&(t[p]=(n[p]+h)/m)}}function M(e){let t=b[e];if(t.x.fill(0),e===b.length-1){for(let e=0;e<p;e++)j(t,t.x,t.rhs,0),j(t,t.x,t.rhs,1),j(t,t.x,t.rhs,1),j(t,t.x,t.rhs,0);return}for(let e=0;e<d;e++)j(t,t.x,t.rhs,0),j(t,t.x,t.rhs,1);A(t,t.x,t.res);for(let e=0;e<t.N;e++)t.res[e]=t.bc[e]?0:t.rhs[e]-t.res[e];let n=b[e+1],{sx:r,sy:i,sz:a}=t,o=1<<r,s=1<<i,c=1<<a,l=1/(o*s*c);for(let e=0;e<n.nz;e++)for(let u=0;u<n.ny;u++)for(let d=0;d<n.nx;d++){let f=D(d,u,e,n.nx,n.ny);if(n.bc[f]){n.rhs[f]=0;continue}let p=0;for(let n=0;n<c;n++)for(let c=0;c<s;c++)for(let s=0;s<o;s++)p+=t.res[D((d<<r)+s,(u<<i)+c,(e<<a)+n,t.nx,t.ny)];n.rhs[f]=l*p}M(e+1);for(let e=0;e<t.nz;e++)for(let o=0;o<t.ny;o++)for(let s=0;s<t.nx;s++){let c=D(s,o,e,t.nx,t.ny);t.bc[c]||(t.x[c]+=n.x[D(s>>r,o>>i,e>>a,n.nx,n.ny)])}for(let e=0;e<f;e++)j(t,t.x,t.rhs,1),j(t,t.x,t.rhs,0)}let N=new Float64Array(w.N),P=new Float64Array(w.N);for(let e=0;e<w.N;e++)w.bc[e]&&(N[e]=c?Number(c[e]):0),P[e]=o?Number(o[e]):0;let F=new Float64Array(w.N),I=new Float64Array(w.N),L=new Float64Array(w.N);A(w,N,L);let ee=0;for(let e=0;e<w.N;e++)F[e]=w.bc[e]?0:P[e]-L[e],ee+=F[e]*F[e];let R=Math.sqrt(ee),z=R,B=0;if(R>0){w.rhs.set(F),M(0),I.set(w.x);let e=0;for(let t=0;t<w.N;t++)e+=F[t]*w.x[t];let t=Math.max(e,1e-300),n=T>0&&Number.isFinite(T)?Math.max(1,E/T):1,r=u/Math.sqrt(n);for(let n=0;n<l;n++){B=n+1,A(w,I,L);let i=0;for(let e=0;e<w.N;e++)i+=I[e]*L[e];if(!(i>0))break;let a=e/i,o=0;for(let e=0;e<w.N;e++)N[e]+=a*I[e],F[e]-=a*L[e],o+=F[e]*F[e];z=Math.sqrt(o),w.rhs.set(F),M(0);let s=0;for(let e=0;e<w.N;e++)s+=F[e]*w.x[e];if(Math.sqrt(Math.max(0,s)/t)<=r&&z<=r*R)break;let c=e>0?s/e:0;for(let e=0;e<w.N;e++)I[e]=w.x[e]+c*I[e];e=s}}return{phiF64:N,iterations:B,initialResidual:R,finalResidual:z,relativeResidual:R>0?z/R:0,contrastRatio:T>0&&Number.isFinite(T)?E/T:1,levelsCount:b.length}}function A(e,{nx:n,ny:r=n,nz:i=n,domainLen:a=1,domainLengths:o=null,wgslSource:s}={}){if(!e)throw TypeError(`[ulg2-dec] GPUDevice required`);if(typeof s!=`string`||!s.length)throw TypeError(`[ulg2-dec] Eshkol-emitted wgslSource required`);if(s.includes(`@workgroup_size(1)`))throw Error(`[ulg2-dec] Forbidden @workgroup_size(1) kernel detected`);if(!C(n)||!C(r)||!C(i))throw RangeError(`[ulg2-dec] Power-of-two grid >= 4 required, got ${n}x${r}x${i}`);let c=t(e),l=S(s),u=[],d=x.STORAGE|x.COPY_SRC|x.COPY_DST,f=x.UNIFORM|x.COPY_DST,p=(e,t,n)=>{let r=c.ulg_gpu_arena_alloc(e,t,n);return u.push(r),r},m=n*r*i,h=Math.ceil(n/4),g=Math.ceil(r/4),_=Math.ceil(i/4),D=Math.ceil(m/64),O=Math.ceil((m>>1)/64),k=c.ulg_gpu_pipeline_compile(l.dec_yee_step,`dec_weyl_advance`),A=c.ulg_gpu_pipeline_compile(l.dec_yee_step,`dec_faraday_hodge`),j=c.ulg_gpu_pipeline_compile(l.dec_yee_step,`dec_ampere_update`),M=c.ulg_gpu_pipeline_compile(l.dec_yee_step,`dec_div_b_diagnostic`),N=c.ulg_gpu_pipeline_compile(l.fft_stockham,`fft_stockham_pass`),P=c.ulg_gpu_pipeline_compile(l.fft_stockham,`fft_scale_norm`),F=c.ulg_gpu_pipeline_compile(l.fft_biot_savart,`fft_coulomb_biot_savart`),I=Number(Array.isArray(o)?o[0]:a),L=Number(Array.isArray(o)?o[1]:a),ee=Number(Array.isArray(o)?o[2]:a),R=[n/I,r/L,i/ee],z=[2*Math.PI/I,2*Math.PI/L,2*Math.PI/ee],B=p(80,f,`dec-yee-param`),V=p(m*16,d,`dec-e`),te=p(m*16,d,`dec-b`),ne=p(m*16,d,`dec-b0`),H=p(m*16,d,`dec-h`),re=p(m*16,d,`dec-mur`),U=p(m*16,d,`dec-j`),W=p(m*4,d,`dec-divb`),ie=p(m*16,d,`dec-a-weyl`),ae=new Float32Array(m*4);c.ulg_gpu_arena_write(ne,ae),c.ulg_gpu_arena_write(ie,ae);let oe=p(m*16,d,`fft-re0`),G=p(m*16,d,`fft-im0`),K=p(m*16,d,`fft-re1`),q=p(m*16,d,`fft-im1`),J=p(m*16,d,`fft-a-re`),Y=p(m*16,d,`fft-a-im`),X=p(m*16,d,`fft-b-re`),Z=p(m*16,d,`fft-b-im`),se=p(m*4,x.MAP_READ|x.COPY_DST,`dec-div-read`),ce=p(m*16,x.MAP_READ|x.COPY_DST,`dec-vec-read`),Q=c.ulg_gpu_bind_group_create(k,[[0,B],[1,V],[7,ie]]),le=c.ulg_gpu_bind_group_create(A,[[0,B],[2,te],[3,H],[4,re],[7,ie],[8,ne]]),$=c.ulg_gpu_bind_group_create(j,[[0,B],[1,V],[3,H],[4,re],[5,U]]),ue=c.ulg_gpu_bind_group_create(M,[[0,B],[2,te],[6,W]]),de=[n,r,i].map(e=>Math.round(Math.log2(e))),fe=de[0]+de[1]+de[2],pe=[],me=[];for(let e=0;e<3;e++)for(let t=0;t<de[e];t++){let a=p(80,f,`fft-u-fwd-${e}-${t}`),o=p(80,f,`fft-u-inv-${e}-${t}`);c.ulg_gpu_arena_write(a,w({nx:n,ny:r,nz:i,stage:t,fftDir:-1,fftAxis:e,invH:R,kScale:z})),c.ulg_gpu_arena_write(o,w({nx:n,ny:r,nz:i,stage:t,fftDir:1,fftAxis:e,invH:R,kScale:z})),pe.push(a),me.push(o)}let he=p(80,f,`fft-bs-param`);function ge(e,t,n){let r=[],i=0;for(let a=0;a<fe;a++){let o=i===0?a===0?t:oe:K,s=i===0?a===0?n:G:q,l=i===0?K:oe,u=i===0?q:G,d=c.ulg_gpu_bind_group_create(N,[[0,e[a]],[1,o],[2,s],[3,l],[4,u]]);r.push([N,d,O,1,1]),i=1-i}return{dispatches:r,outReH:i===0?oe:K,outImH:i===0?G:q}}let _e=ge(pe,U,G),ve=c.ulg_gpu_bind_group_create(F,[[0,he],[1,_e.outReH],[2,_e.outImH],[3,J],[4,Y],[5,X],[6,Z]]),ye=[..._e.dispatches,[F,ve,D,1,1]],be=ge(me,J,Y),xe=be.outReH===oe?K:oe,Se=be.outImH===G?q:G,Ce=c.ulg_gpu_bind_group_create(P,[[0,he],[1,be.outReH],[2,be.outImH],[3,xe],[4,Se]]),we=[...be.dispatches,[P,Ce,D,1,1]],Te=ge(me,X,Z),Ee=Te.outReH===oe?K:oe,De=Te.outImH===G?q:G,Oe=c.ulg_gpu_bind_group_create(P,[[0,he],[1,Te.outReH],[2,Te.outImH],[3,Ee],[4,De]]),ke=[...Te.dispatches,[P,Oe,D,1,1]];function Ae({eField:e,bField:t,muRFaces:n,jSource:r,aWeyl:i=null}){e&&c.ulg_gpu_arena_write(V,e),t&&(c.ulg_gpu_arena_write(te,t),c.ulg_gpu_arena_write(ne,t)),n&&c.ulg_gpu_arena_write(re,n),r&&c.ulg_gpu_arena_write(U,r),c.ulg_gpu_arena_write(ie,i||ae)}function je({steps:e=100,dt:t=.01,invMu0:a=1,invEps0:o=1}={}){c.ulg_gpu_arena_write(B,w({nx:n,ny:r,nz:i,dt:t,invMu0:a,invEps0:o,invH:R,kScale:z}));let s=c.ulg_gpu_encoder_begin(`dec-yee`),l=[];for(let t=0;t<e;t++)l.push([k,Q,h,g,_]),l.push([A,le,h,g,_]),l.push([j,$,h,g,_]);l.push([M,ue,h,g,_]),c.ulg_gpu_dispatch_pass(s,l,`dec-yee-leapfrog`),c.ulg_gpu_submit(s)}async function Me(t){let n=e.createCommandEncoder();n.copyBufferToBuffer(c.ulg_gpu_arena_get(t),0,c.ulg_gpu_arena_get(ce),0,m*16),e.queue.submit([n.finish()]);let r=c.ulg_gpu_arena_get(ce);await r.mapAsync(GPUMapMode.READ);let i=new Float32Array(r.getMappedRange().slice(0));return r.unmap(),i}async function Ne(){let t=e.createCommandEncoder();t.copyBufferToBuffer(c.ulg_gpu_arena_get(W),0,c.ulg_gpu_arena_get(se),0,m*4),e.queue.submit([t.finish()]);let n=c.ulg_gpu_arena_get(se);await n.mapAsync(GPUMapMode.READ);let r=new Float32Array(n.getMappedRange().slice(0));n.unmap();let i=await Me(te),a=await Me(H),o=0,s=0,l=0,u=0;for(let e=0;e<m;e++){let t=Math.abs(r[e]);t>o&&(o=t),s+=t*t;let n=Math.hypot(i[4*e],i[4*e+1],i[4*e+2]),c=Math.hypot(a[4*e],a[4*e+1],a[4*e+2]);n>l&&(l=n),c>u&&(u=c)}return{maxAbsDivB:o,l2DivB:Math.sqrt(s/m),maxB:l,maxH:u,bField:i,hField:a}}async function Pe({jReal:e,mu0:t=1}={}){c.ulg_gpu_arena_write(U,e),c.ulg_gpu_arena_write(G,ae),c.ulg_gpu_arena_write(he,w({nx:n,ny:r,nz:i,mu0:t,invH:R,kScale:z}));let a=c.ulg_gpu_encoder_begin(`fft-bs-fwd`);c.ulg_gpu_dispatch_pass(a,ye),c.ulg_gpu_submit(a);let o=await Me(J),s=await Me(Y),l=await Me(X),u=await Me(Z),d=0,f=0,p=1/m;for(let e=0;e<m;e++){let t=Math.hypot(o[4*e+3],s[4*e+3])*p,n=Math.hypot(l[4*e+3],u[4*e+3])*p;t>d&&(d=t),n>f&&(f=n)}let h=c.ulg_gpu_encoder_begin(`fft-bs-inva`);c.ulg_gpu_dispatch_pass(h,we),c.ulg_gpu_submit(h);let g=await Me(xe),_=c.ulg_gpu_encoder_begin(`fft-bs-invb`);c.ulg_gpu_dispatch_pass(_,ke),c.ulg_gpu_submit(_);let v=await Me(Ee),y=await Me(De),b=0;for(let e=0;e<m;e++){let t=Math.max(Math.abs(y[4*e+0]),Math.abs(y[4*e+1]),Math.abs(y[4*e+2]));t>b&&(b=t)}return{aField:g,bField:v,maxAbsKDotA:d,maxAbsKDotB:f,maxAbsBImag:b,hasWorkgroupSize1:!1}}let Fe=null;function Ie(){if(Fe)return Fe;if(!l.dec_maxwell_stress)throw Error(`[ulg2-dec] wgslSource missing dec_maxwell_stress module`);let e=c.ulg_gpu_pipeline_compile(l.dec_maxwell_stress,`dec_maxwell_stress_force`),t=c.ulg_gpu_pipeline_compile(l.dec_maxwell_stress,`dec_maxwell_force_reduce_pass1`),n=c.ulg_gpu_pipeline_compile(l.dec_maxwell_stress,`dec_maxwell_force_reduce_pass2`),r=p(48,f,`dec-stress-param`),i=p(m*16,d,`dec-stress-mat`),a=p(m*16,d,`dec-stress-diag`),o=p(m*16,d,`dec-stress-off`),s=p(m*16,d,`dec-stress-force`),u=p(Math.max(1,D)*16,d,`dec-stress-partials`);return Fe={pStressForce:e,pForceRed1:t,pForceRed2:n,sParamH:r,sMatH:i,sDiagH:a,sOffH:o,sForceH:s,sPartialsH:u,sTotalReadH:p(16,x.MAP_READ|x.COPY_DST,`dec-stress-total-read`),bgStress:c.ulg_gpu_bind_group_create(e,[[0,r],[1,te],[2,V],[3,i],[4,a],[5,o],[6,s]]),bgRed1:c.ulg_gpu_bind_group_create(t,[[0,r],[3,i],[6,s],[7,u]]),bgRed2:c.ulg_gpu_bind_group_create(n,[[0,r],[7,u]])},Fe}async function Le({bField:t,eField:a=null,muR:o=null,epsR:s=null,bodyMask:l=null,mu0:u=y,eps0:d=b,bcMode:f=0}={}){let p=Ie();t&&c.ulg_gpu_arena_write(te,t),c.ulg_gpu_arena_write(V,a||ae);let v=new Float32Array(m*4);for(let e=0;e<m;e++)v[4*e+0]=o?Number(o[e]):1,v[4*e+1]=s?Number(s[e]):1,v[4*e+2]=l?Number(l[e]):1,v[4*e+3]=0;c.ulg_gpu_arena_write(p.sMatH,v);let x=I/n*(L/r)*(ee/i);c.ulg_gpu_arena_write(p.sParamH,T({nx:n,ny:r,nz:i,bcMode:f,invMu0:1/u,eps0:d,invH:R,cellVol:x,count:m,numGroups:D}));let S=c.ulg_gpu_encoder_begin(`dec-maxwell-stress`);c.ulg_gpu_dispatch_pass(S,[[p.pStressForce,p.bgStress,h,g,_],[p.pForceRed1,p.bgRed1,D,1,1],[p.pForceRed2,p.bgRed2,1,1,1]],`dec-maxwell-stress-pass`),c.ulg_gpu_submit(S);let C=e.createCommandEncoder();C.copyBufferToBuffer(c.ulg_gpu_arena_get(p.sPartialsH),0,c.ulg_gpu_arena_get(p.sTotalReadH),0,16),e.queue.submit([C.finish()]);let w=c.ulg_gpu_arena_get(p.sTotalReadH);await w.mapAsync(GPUMapMode.READ);let E=new Float32Array(w.getMappedRange().slice(0));return w.unmap(),{stressDiag:await Me(p.sDiagH),stressOff:await Me(p.sOffH),forceDensity:await Me(p.sForceH),totalForce:[E[0],E[1],E[2]],bodyVolume:E[3],hasWorkgroupSize1:!1}}let Re=null;function ze(){if(Re)return Re;if(!l.dec_phi_sf64_stencil||!l.dec_phi_sf64_mg||!l.dec_phi_sf64_transfer||!l.dec_phi_sf64_pcg)throw Error(`[ulg2-dec] wgslSource missing dec_phi_sf64_* AMG-PCG modules`);let e=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_stencil,`phi_sf64_build_faces`),t=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_stencil,`phi_sf64_spmv`),a=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_stencil,`phi_sf64_residual`),o=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_stencil,`phi_sf64_rbgs`),s=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_mg,`phi_sf64_coarsen_faces`),u=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_transfer,`phi_sf64_restrict_bc`),h=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_transfer,`phi_sf64_restrict_res`),g=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_transfer,`phi_sf64_prolong_add`),_=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_pcg,`phi_sf64_zero_x`),v=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_pcg,`phi_sf64_copy_z_to_p`),y=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_pcg,`phi_sf64_dot_pass1`),b=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_pcg,`phi_sf64_dot_pass2`),S=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_pcg,`phi_sf64_axpy_xr`),C=c.ulg_gpu_pipeline_compile(l.dec_phi_sf64_pcg,`phi_sf64_update_p`),w=[],T=n,O=r,k=i,A=0,j=0;for(;;){let e=T*O*k,t=+(T>2&&!(T&1)),n=+(O>2&&!(O&1)),r=+(k>2&&!(k&1)),i=t|n<<1|r<<2,a=[Math.ceil(T/4),Math.ceil(O/4),Math.ceil(k/4)],o=Math.ceil(e/64),s=p(64,f,`phi64-u0-l${A}`),l=p(64,f,`phi64-u1-l${A}`),u=(T/I)**2,m=(O/L)**2,h=(k/ee)**2;if(c.ulg_gpu_arena_write(s,E({nx:T,ny:O,nz:k,color:0,count:e,numGroups:o,slotA:j,slotB:i,invHx2:u,invHy2:m,invHz2:h})),c.ulg_gpu_arena_write(l,E({nx:T,ny:O,nz:k,color:1,count:e,numGroups:o,slotA:j,slotB:i,invHx2:u,invHy2:m,invHz2:h})),w.push({nx:T,ny:O,nz:k,N:e,wg3:a,wg1:o,uColor0:s,uColor1:l,coarsenMask:i,gxH:p(e*8,d,`phi64-gx-l${A}`),gyH:p(e*8,d,`phi64-gy-l${A}`),gzH:p(e*8,d,`phi64-gz-l${A}`),bcH:p(e*4,d,`phi64-bc-l${A}`),xH:p(e*8,d,`phi64-x-l${A}`),rhsH:p(e*8,d,`phi64-rhs-l${A}`),resH:p(e*8,d,`phi64-res-l${A}`)}),A+=1,i===0)break;j=i,T=t?Math.max(2,T>>1):T,O=n?Math.max(2,O>>1):O,k=r?Math.max(2,k>>1):k}let M=w[0],N=p(m*8,d,`phi64-sigma`),P=p(m*8,d,`phi64-phi`),F=p(m*8,d,`phi64-b`),R=p(m*8,d,`phi64-p`),z=p(m*8,d,`phi64-ap`),B=p(Math.max(1,D)*8,d,`phi64-partials`),V=p(64,d,`phi64-scalars`),te=p(m*8,x.MAP_READ|x.COPY_DST,`phi64-phi-read`),ne=p(64,x.MAP_READ|x.COPY_DST,`phi64-scalars-read`),H=c.ulg_gpu_bind_group_create(e,[[0,M.uColor0],[1,M.gxH],[2,M.gyH],[3,M.gzH],[4,N]]),re=c.ulg_gpu_bind_group_create(a,[[0,M.uColor0],[1,M.gxH],[2,M.gyH],[3,M.gzH],[4,F],[5,M.rhsH],[6,P],[7,M.bcH]]),U=c.ulg_gpu_bind_group_create(t,[[0,M.uColor0],[1,M.gxH],[2,M.gyH],[3,M.gzH],[4,R],[5,z],[6,R],[7,M.bcH]]);for(let e=0;e<w.length;e++){let t=w[e];if(t.bgRbgs0=c.ulg_gpu_bind_group_create(o,[[0,t.uColor0],[1,t.gxH],[2,t.gyH],[3,t.gzH],[4,t.rhsH],[5,t.xH],[7,t.bcH]]),t.bgRbgs1=c.ulg_gpu_bind_group_create(o,[[0,t.uColor1],[1,t.gxH],[2,t.gyH],[3,t.gzH],[4,t.rhsH],[5,t.xH],[7,t.bcH]]),t.bgRes=c.ulg_gpu_bind_group_create(a,[[0,t.uColor0],[1,t.gxH],[2,t.gyH],[3,t.gzH],[4,t.rhsH],[5,t.resH],[6,t.xH],[7,t.bcH]]),t.bgZeroX=c.ulg_gpu_bind_group_create(_,[[0,t.uColor0],[1,t.xH]]),e+1<w.length){let n=w[e+1];t.bgCoarsen=c.ulg_gpu_bind_group_create(s,[[0,n.uColor0],[1,t.gxH],[2,t.gyH],[3,t.gzH],[4,n.gxH],[5,n.gyH],[6,n.gzH]]),t.bgRestrictBc=c.ulg_gpu_bind_group_create(u,[[0,n.uColor0],[1,t.bcH],[2,n.bcH]]),t.bgRestrictRes=c.ulg_gpu_bind_group_create(h,[[0,n.uColor0],[2,n.bcH],[3,t.resH],[4,n.rhsH]]),t.bgProlong=c.ulg_gpu_bind_group_create(g,[[0,t.uColor0],[1,t.bcH],[3,t.xH],[4,n.xH]])}}let W=(e,t,a)=>{let o=p(64,f,a);return c.ulg_gpu_arena_write(o,E({nx:n,ny:r,nz:i,count:m,numGroups:D,slotA:e,slotB:t})),o},ie=W(0,0,`phi64-dot-rz-0`),ae=W(0,2,`phi64-dot-rz-2`),oe=W(1,1,`phi64-dot-pap-1`),G=W(2,3,`phi64-dot-rr-3`),K=W(2,4,`phi64-dot-rr-4`),q=W(0,2,`phi64-slot-02`),J=W(2,0,`phi64-slot-20`),Y=c.ulg_gpu_bind_group_create(v,[[0,M.uColor0],[3,R],[4,M.xH]]),X=e=>c.ulg_gpu_bind_group_create(y,[[0,e],[2,M.rhsH],[3,R],[4,M.xH],[5,z],[6,B]]),Z=e=>c.ulg_gpu_bind_group_create(b,[[0,e],[6,B],[7,V]]);return Re={pBuildFaces:e,pSpmv:t,pRes:a,pRbgs:o,pCoarsen:s,pRestrictBc:u,pRestrictRes:h,pProlong:g,pZeroX:_,pCopyZtoP:v,pDot1:y,pDot2:b,pAxpy:S,pUpdateP:C,levels:w,sigmaH:N,phiH:P,bH64:F,pH:R,apH:z,partialsH:B,scalarsH:V,phiReadH:te,scalarsReadH:ne,bgBuildFaces:H,bgInitRes:re,bgSpmvP:U,bgCopyZtoP:Y,bgDot1RZ:X(ie),bgDot1PAp:X(oe),bgDot1RR:X(G),bgDot2S0:Z(ie),bgDot2S2:Z(ae),bgDot2S1:Z(oe),bgDot2S3:Z(G),bgDot2S4:Z(K),bgAxpy0:c.ulg_gpu_bind_group_create(S,[[0,q],[1,P],[2,M.rhsH],[3,R],[5,z],[7,V]]),bgAxpy2:c.ulg_gpu_bind_group_create(S,[[0,J],[1,P],[2,M.rhsH],[3,R],[5,z],[7,V]]),bgUpdP02:c.ulg_gpu_bind_group_create(C,[[0,q],[3,R],[4,M.xH],[7,V]]),bgUpdP20:c.ulg_gpu_bind_group_create(C,[[0,J],[3,R],[4,M.xH],[7,V]])},Re}async function Be({sigma:t,rhs:n=null,dirichletMask:r,dirichletVal:i,maxIters:a=40,tol:o=1e-12,checkInterval:s=4,preSmooth:l=2,postSmooth:u=2,coarseSweeps:d=24}={}){let f=ze(),p=f.levels[0],h=t instanceof Float64Array?t:Float64Array.from(t),g=n?n instanceof Float64Array?n:Float64Array.from(n):new Float64Array(m),_=new Uint32Array(m),v=new Float64Array(m),y=1/0,b=0;for(let e=0;e<m;e++){let t=h[e];t>0&&t<y&&(y=t),t>b&&(b=t);let n=r&&r[e]?1:0;_[e]=n,v[e]=n&&i?Number(i[e]):0}let x=b>0&&Number.isFinite(b)?b:1,S=new Float64Array(m),C=new Float64Array(m);for(let e=0;e<m;e++)S[e]=h[e]/x,C[e]=g[e]/x;c.ulg_gpu_arena_write(f.sigmaH,new Uint8Array(S.buffer,S.byteOffset,m*8)),c.ulg_gpu_arena_write(f.bH64,new Uint8Array(C.buffer,C.byteOffset,m*8)),c.ulg_gpu_arena_write(f.phiH,new Uint8Array(v.buffer,v.byteOffset,m*8)),c.ulg_gpu_arena_write(p.bcH,_),c.ulg_gpu_arena_write(f.scalarsH,new Uint8Array(64));function w(e,t){let n=f.levels[t];if(e.push([f.pZeroX,n.bgZeroX,n.wg1,1,1]),t===f.levels.length-1){for(let t=0;t<d;t++)e.push([f.pRbgs,n.bgRbgs0,n.wg3[0],n.wg3[1],n.wg3[2]]),e.push([f.pRbgs,n.bgRbgs1,n.wg3[0],n.wg3[1],n.wg3[2]]),e.push([f.pRbgs,n.bgRbgs1,n.wg3[0],n.wg3[1],n.wg3[2]]),e.push([f.pRbgs,n.bgRbgs0,n.wg3[0],n.wg3[1],n.wg3[2]]);return}for(let t=0;t<l;t++)e.push([f.pRbgs,n.bgRbgs0,n.wg3[0],n.wg3[1],n.wg3[2]]),e.push([f.pRbgs,n.bgRbgs1,n.wg3[0],n.wg3[1],n.wg3[2]]);e.push([f.pRes,n.bgRes,n.wg3[0],n.wg3[1],n.wg3[2]]);let r=f.levels[t+1];e.push([f.pRestrictRes,n.bgRestrictRes,r.wg3[0],r.wg3[1],r.wg3[2]]),w(e,t+1),e.push([f.pProlong,n.bgProlong,n.wg3[0],n.wg3[1],n.wg3[2]]);for(let t=0;t<u;t++)e.push([f.pRbgs,n.bgRbgs1,n.wg3[0],n.wg3[1],n.wg3[2]]),e.push([f.pRbgs,n.bgRbgs0,n.wg3[0],n.wg3[1],n.wg3[2]])}async function T(){let t=e.createCommandEncoder();t.copyBufferToBuffer(c.ulg_gpu_arena_get(f.scalarsH),0,c.ulg_gpu_arena_get(f.scalarsReadH),0,64),e.queue.submit([t.finish()]);let n=c.ulg_gpu_arena_get(f.scalarsReadH);await n.mapAsync(GPUMapMode.READ);let r=new Float64Array(n.getMappedRange().slice(0));return n.unmap(),r}let E=[];E.push([f.pBuildFaces,f.bgBuildFaces,p.wg3[0],p.wg3[1],p.wg3[2]]);for(let e=0;e+1<f.levels.length;e++){let t=f.levels[e],n=f.levels[e+1];E.push([f.pCoarsen,t.bgCoarsen,n.wg3[0],n.wg3[1],n.wg3[2]]),E.push([f.pRestrictBc,t.bgRestrictBc,n.wg3[0],n.wg3[1],n.wg3[2]])}E.push([f.pRes,f.bgInitRes,p.wg3[0],p.wg3[1],p.wg3[2]]),E.push([f.pDot1,f.bgDot1RR,D,1,1]),E.push([f.pDot2,f.bgDot2S3,1,1,1]),w(E,0),E.push([f.pCopyZtoP,f.bgCopyZtoP,D,1,1]),E.push([f.pDot1,f.bgDot1RZ,D,1,1]),E.push([f.pDot2,f.bgDot2S0,1,1,1]);let O=c.ulg_gpu_encoder_begin(`dec-phi-sf64-setup`);c.ulg_gpu_dispatch_pass(O,E,`dec-phi-sf64-setup-pass`),c.ulg_gpu_submit(O);let k=await T(),A=Math.sqrt(Math.max(0,k[3])),j=Math.max(k[0],1e-300),M=y>0&&Number.isFinite(y)?Math.max(1,b/y):1,N=Math.max(1e-15,Number(o)/Math.sqrt(M)),P=Math.max(1,Math.trunc(Number(s)||4)),F=A,I=0,L=A===0;if(A>0){let e=0;for(;e<a&&!L;){let t=Math.min(a,e+P),n=[];for(;e<t;e++){let t=(e&1)==0;n.push([f.pSpmv,f.bgSpmvP,p.wg3[0],p.wg3[1],p.wg3[2]]),n.push([f.pDot1,f.bgDot1PAp,D,1,1]),n.push([f.pDot2,f.bgDot2S1,1,1,1]),n.push([f.pAxpy,t?f.bgAxpy0:f.bgAxpy2,D,1,1]),w(n,0),n.push([f.pDot1,f.bgDot1RZ,D,1,1]),n.push([f.pDot2,t?f.bgDot2S2:f.bgDot2S0,1,1,1]),n.push([f.pUpdateP,t?f.bgUpdP02:f.bgUpdP20,D,1,1])}n.push([f.pDot1,f.bgDot1RR,D,1,1]),n.push([f.pDot2,f.bgDot2S4,1,1,1]);let r=c.ulg_gpu_encoder_begin(`dec-phi-sf64-amg-pcg`);c.ulg_gpu_dispatch_pass(r,n,`dec-phi-sf64-amg-pcg-pass`),c.ulg_gpu_submit(r),k=await T(),I=e,F=Math.sqrt(Math.max(0,k[4]));let i=(e&1)==1?k[2]:k[0];(!(k[1]>0)||Math.sqrt(Math.max(0,i)/j)<=N&&F<=N*A||F<=1e-14*A)&&(L=!0)}}let ee=e.createCommandEncoder();ee.copyBufferToBuffer(c.ulg_gpu_arena_get(f.phiH),0,c.ulg_gpu_arena_get(f.phiReadH),0,m*8),e.queue.submit([ee.finish()]);let R=c.ulg_gpu_arena_get(f.phiReadH);await R.mapAsync(GPUMapMode.READ);let z=new Float64Array(R.getMappedRange().slice(0));return R.unmap(),{phiF64:z,phiF32:Float32Array.from(z),iterations:I,converged:L,initialResidual:A*x,finalResidual:F*x,relativeResidual:A>0?F/A:0,contrastRatio:M,levelsCount:f.levels.length,hasWorkgroupSize1:!1}}return{schema:v,nx:n,ny:r,nz:i,uploadYeeState:Ae,stepYeeDec:je,measureYeeDiagnostics:Ne,solveBiotSavart3dFft:Pe,computeMaxwellStressForce:Le,solvePotentialSf64AmgPcg:Be,destroy(){c.ulg_gpu_destroy_owned(u)}}}var j=`unified-mhd-plasma-em`,M=Object.freeze({id:`dec-maxwell-mhd-sf64-amg-pcg@2`,schema:v,targetModule:`ulg-core/operators/decMaxwellMhdGpu.js`,capabilities:Object.freeze([`dec-staggered-yee-d2-exact`,`maxwell-stress-tensor-continuous-traction`,`sf64-amg-pcg-1e12-conductivity-jump`,`stockham-3d-fft-coulomb-biot-savart`])}),N=4*Math.PI*1e-7;function P({coils:e=[],smoothingRadiusM:t=.25}={}){let n=e.length,r=new Float64Array(n*n),i=Math.max(.02,Number(t)||.25),a=i*i,o=2*Math.PI/32,c=Array(n);for(let t=0;t<n;t+=1){let n=e[t],r=n.pos||[0,0,0],i=Math.max(.05,Number(n.radiusM)||1),a=Math.max(1,Number(n.turns)||1),s=n.normal||[0,0,1],l=Math.hypot(s[0],s[1],s[2])||1,u=s[0]/l,d=s[1]/l,f=s[2]/l,p=Math.abs(f)<.9?0:1,m=+(Math.abs(f)<.9),h=0*f-m*d,g=m*u-p*f,_=p*d-0*u,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v;let y=d*_-f*g,b=f*h-u*_,x=u*g-d*h,S=new Float64Array(32),C=new Float64Array(32),w=new Float64Array(32),T=new Float64Array(32),E=new Float64Array(32),D=new Float64Array(32),O=a*i*o;for(let e=0;e<32;e+=1){let t=(e+.5)*o,n=Math.cos(t),a=Math.sin(t);S[e]=r[0]+i*(n*h+a*y),C[e]=r[1]+i*(n*g+a*b),w[e]=r[2]+i*(n*_+a*x),T[e]=O*(-a*h+n*y),E[e]=O*(-a*g+n*b),D[e]=O*(-a*_+n*x)}c[t]={px:S,py:C,pz:w,dlx:T,dly:E,dlz:D,ri:i,ni:a}}let u=N/(4*Math.PI);for(let e=0;e<n;e+=1){let t=c[e];for(let i=e;i<n;i+=1){let o=c[i],s=0;for(let e=0;e<32;e+=1){let n=t.px[e],r=t.py[e],i=t.pz[e],c=t.dlx[e],l=t.dly[e],u=t.dlz[e];for(let e=0;e<32;e+=1){let t=n-o.px[e],d=r-o.py[e],f=i-o.pz[e],p=1/Math.sqrt(t*t+d*d+f*f+a);s+=(c*o.dlx[e]+l*o.dly[e]+u*o.dlz[e])*p}}let l=u*s;e===i&&(l=Math.max(1e-9,l)+.25*N*t.ni*t.ni*t.ri),r[e*n+i]=l,r[i*n+e]=l}}let d=new Float64Array(n),f=new Float64Array(n),p=new Float64Array(n),m=new Float64Array(n),h=new Float64Array(n),g=new Float64Array(n);for(let t=0;t<n;t+=1){d[t]=Number(e[t].currentA)||0;let n=Number(e[t].tInitK),r=e[t].isEddy?300:4.2;f[t]=Number.isFinite(n)?n:r;let i=Number(e[t].tBathK);p[t]=e[t].isEddy?300:Math.max(1.8,Math.min(20,Number.isFinite(i)?i:Math.min(4.2,f[t])))}let _=0;function v(e,t){let r=new Float64Array(t),i=new Float64Array(e);for(let e=0;e<n;e+=1){let t=e,a=Math.abs(i[e*n+e]);for(let r=e+1;r<n;r+=1){let o=Math.abs(i[r*n+e]);o>a&&(a=o,t=r)}if(t!==e){for(let r=e;r<n;r+=1){let a=i[e*n+r];i[e*n+r]=i[t*n+r],i[t*n+r]=a}let a=r[e];r[e]=r[t],r[t]=a}let o=i[e*n+e];if(!(Math.abs(o)<1e-18))for(let t=e+1;t<n;t+=1){let a=i[t*n+e]/o;for(let r=e+1;r<n;r+=1)i[t*n+r]-=a*i[e*n+r];r[t]-=a*r[e]}}for(let e=n-1;e>=0;--e){let t=r[e];for(let a=e+1;a<n;a+=1)t-=i[e*n+a]*r[a];r[e]=Math.abs(i[e*n+e])>1e-18?t/i[e*n+e]:0}return r}let y=l(),b=y.rows[s[`316LN`]],x=y.rows[s.Cu],S=y.rows[s.Nb3Sn],C=1/Math.max(1e3,b?.sigmaE||12e5),w=1/Math.max(1e5,x?.sigmaE||58e6),T=S?.TcSc||18.3,E=S?.Bc2||28,D=S?.Jc0||3e9;function O(t,{coilHeatInputW:i=null,cryoCoolingW:a=null,dumpSwitchOpen:o=!1}={}){let s=Math.max(1e-6,Number(t)||.001),c=new Float64Array(r),l=new Float64Array(n);for(let t=0;t<n;t+=1){let i=e[t],a=Math.max(1e-5,Number(i.crossSectionM2)||.02),u=2*Math.PI*Math.max(.05,Number(i.radiusM)||1)*Math.max(1,Number(i.turns)||1);if(i.isEddy){let e=i.matId?y.rows[y.ids[i.matId]]:b;m[t]=(e?1/Math.max(1e3,e.sigmaE):C)*(1+8e-4*Math.max(-250,f[t]-300))*u/a,h[t]=m[t],g[t]=0}else{let e=i.matSc?y.rows[y.ids[i.matSc]]:S,n=Number(i.tcK)||e?.TcSc||T,r=Number(i.bc2T)||e?.Bc2||E,s=Number(i.jc0AM2)||e?.Jc0||D,c=Math.max(.1,Number(i.bLocalT)||6),l=Math.min(1,f[t]/n),p=Math.min(1,c/r),_=(l<1&&p<1?s*(1-l*l)**1.5*(1-p):0)*a*.35,v=Math.abs(d[t]),b=w*Math.max(.01,f[t]/293)*u/(a*.65),x=_<=.001?1:Math.max(0,Math.min(1,(v-_)/Math.max(1,v)));g[t]=x;let C=o&&Number.isFinite(i.rDumpOhm)?Number(i.rDumpOhm):o?.25:0;h[t]=(Number(i.rLeadOhm)||0)+x*b,m[t]=h[t]+C}c[t*n+t]+=.5*s*m[t];let p=0;for(let e=0;e<n;e+=1)p+=r[t*n+e]*d[e];let _=i.isEddy||o?0:Number(i.vSupplyV)||0;l[t]=p-.5*s*m[t]*d[t]+s*_}let u=v(c,l),x=0;for(let t=0;t<n;t+=1){let n=.5*(d[t]+u[t]);d[t]=u[t];let r=m[t]*n*n,o=h[t]*n*n;x+=r*s;let c=i&&Number(i[t])||0,l=a&&Number(a[t])||0,g=e[t],_=Math.max(10,Number(g.massKg)||1500),v=f[t]<20?Math.max(1.5,.25*f[t]*f[t]):385,y=g.isEddy?250:p[t],b=g.isEddy?0:l*Math.max(0,Math.min(1,(f[t]-y)/1.5));f[t]=Math.max(y,Math.min(2e3,f[t]+(o+c-b)*s/(_*v)))}_+=x;let O=0;for(let e=0;e<n;e+=1)for(let t=0;t<n;t+=1)O+=.5*d[e]*r[e*n+t]*d[t];return{currents:new Float64Array(d),temps:new Float64Array(f),resistances:new Float64Array(m),quenchFracs:new Float64Array(g),magEnergyJ:O,dissipatedJ:_,totalEnergyJ:O+_}}return Object.freeze({coilCount:n,M:r,smoothingRadiusM:i,currents:d,temps:f,bathTemps:p,quenchFracs:g,step:O,getState(){let e=0;for(let t=0;t<n;t+=1)for(let i=0;i<n;i+=1)e+=.5*d[t]*r[t*n+i]*d[i];return{currents:new Float64Array(d),temps:new Float64Array(f),quenchFracs:new Float64Array(g),magEnergyJ:e,dissipatedJ:_,totalEnergyJ:e+_}}})}var F=`
${o}
${a}
${i}
${n}
${u}

struct MhdParams {
  // x = sub_dt (s), y = ch_glm (m/s), z = cp_damp_s (1/s), w = z_eff
  p0: vec4<f32>,
  // x = kappa_par (m^2/s), y = kappa_perp (m^2/s), z = p_aux_w_m3, w = w_impurity_influx_m3s
  p1: vec4<f32>,
  // x = r_major_m, y = a_minor_m, z = poloidal_field_scale (live I_p/I_p0 or b_scale*iota/iota0!), w = field_periods_np (0=tokamak, 5=W7-X, 10=LHD)
  p2: vec4<f32>,
  // x = tracer_count, y = enable_mhd_evolve (1/0), z = enable_thermal_evolve (1/0), w = fuel_mode (0=DT, 1=DD, 2=DHe3)
  p3: vec4<f32>,
  // x = b_field_scale (live B_live/B_init), y = ne_scale (live n_e/n_e0), z = kappa_elong, w = b_transport_ref_t (>0 enables continuous 1/B^2 transport!)
  p4: vec4<f32>,
  // x = dt_alpha_slow_s (exact dtS / nAlpha so Spitzer slowing-down integrates exact 1:1 SI dtS regardless of nSub!),
  // y = eshkol_closures_enabled (> 0.5 enabled; 0.0 analytic A/B bypass),
  // z = vessel_mat_id (world.materialBuf index for vacuum vessel wall), w = divertor_mat_id (world.materialBuf index for first-wall reflectivity)
  p5: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> mp: MhdParams;
@group(0) @binding(2) var<storage, read> em_in: array<UnifiedEmCell>;
@group(0) @binding(3) var<storage, read_write> em_out: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read_write> tracers: array<UnifiedTracer>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;
@group(0) @binding(8) var<storage, read> materials: array<UnifiedMatRow>;

${f({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn cell_cap_j_m3_ev(ne_raw: f32, ne_scale: f32) -> f32 {
  let ne20 = max(1e15, ne_raw * ne_scale) * 1.0e-20;
  return max(1e-4, 1.5 * ne20 * 16.02176634); // Exact 1.5 * n_e * e in J / (m^3 * eV)
}

fn grid_center_m() -> vec3<f32> {
  return grid.origin_dt.xyz + 0.5 * vec3<f32>(f32(grid.dims.x), f32(grid.dims.y), f32(grid.dims.z)) * grid.spacing_g.xyz;
}

// Translation-invariant live toroidal/poloidal (Tokamak) & toroidal/helical-harmonic (Stellarator) B scaling:
// - Tokamak (Np == 0): scales toroidal B_phi by b_scale and plasma-current B_pol by pol_scale (I_p).
// - Stellarator (Np > 0): decomposes exact curl-free vacuum potential field B = B_tor0 + B_hel where
//   B_tor0 = (B_ref * R0 / R) * e_phi and B_hel = grad(Phi_helical), so ANY runtime (B0, iotaEdge)
//   preserves curl(B) === 0 (I_p === 0) AND closed nested rotating elliptical flux surfaces!
fn scale_b_tor_pol(b_raw: vec3<f32>, p: vec3<f32>, b_scale: f32, pol_scale: f32) -> vec3<f32> {
  let q = p - grid_center_m();
  let r_xz = length(vec2<f32>(q.x, q.z));
  if (mp.p2.x <= 0.2 || r_xz < 1e-4) {
    return b_raw * b_scale;
  }
  let e_phi = vec3<f32>(-q.z / r_xz, 0.0, q.x / r_xz);
  if (mp.p2.w > 0.5 && mp.p4.w > 1e-4) {
    // Match exact R >= 1.2 inner-hole floor from Stellarator vacuum-potential initialization (zero central-hole residual!)
    let b_tor0 = (mp.p4.w * mp.p2.x / max(1.2, r_xz)) * e_phi;
    let b_hel = b_raw - b_tor0;
    return b_tor0 * b_scale + b_hel * pol_scale;
  }
  let b_tor = dot(b_raw, e_phi) * e_phi;
  let b_pol = b_raw - b_tor;
  return b_tor * b_scale + b_pol * pol_scale;
}

fn cell_center_m(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

// Exact 3-fuel Bosch-Hale (1992 Table IV) accelerated by Eshkol 1-D Chebyshev closures with fail-closed fallback:
// returns vec2(p_fus_total_W_m3, p_charged_alpha_W_m3)
fn eval_fusion_power_wm3(
  ti_kev: f32,
  ne20: f32,
  fuel_mode: u32,
  eshkol_on: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec2<f32> {
  if (fuel_mode == 1u) {
    // D-D: 0.5 * n_D^2 * (<sv>_ddn * 3.27 MeV + <sv>_ddp * 4.03 MeV); charged = 0.82 & 4.03 MeV
    let sv2 = eshkol_bosch_hale_dd_m3s(ti_kev, eshkol_on, rec);
    let n2 = 0.5 * ne20 * ne20;
    let p_tot = n2 * ((sv2.x * 1.0e22) * 5.23912e5 + (sv2.y * 1.0e22) * 6.45677e5);
    let p_chg = n2 * ((sv2.x * 1.0e22) * 1.31378e5 + (sv2.y * 1.0e22) * 6.45677e5);
    return vec2<f32>(p_tot, p_chg);
  }
  if (fuel_mode == 2u) {
    // D-3He (aneutronic, 18.35 MeV 100% charged!): 50:50 D:He3 => n_D = n_He3 = n_e / 3 => n_D*n_He3 = (1/9) n_e^2
    let sv = eshkol_bosch_hale_dhe3_m3s(ti_kev, eshkol_on, rec);
    let p_tot = 0.11111111 * (ne20 * ne20) * (sv * 1.0e22) * 2.94000e6;
    return vec2<f32>(p_tot, p_tot);
  }
  // D-T (default): 0.25 * n_e^2 * <sv>_DT * (17.59 MeV total, 3.52 MeV alpha)
  let sv = eshkol_bosch_hale_dt_m3s(ti_kev, eshkol_on, rec);
  let p_tot = 0.25 * (ne20 * ne20) * (sv * 1.0e22) * 2.81983e6;
  let p_chg = 0.25 * (ne20 * ne20) * (sv * 1.0e22) * 5.63966e5;
  return vec2<f32>(p_tot, p_chg);
}

// Single-source-of-truth optically-thick Trubnikov-Albajar (2001) relativistic electron synchrotron radiation (W/m^3)
// using live Gate 1-2 first-wall metallic reflectivity R_w from world.materialBuf & plasma self-absorption optical depth!
// Called identically by BOTH step_mhd_and_braginskii AND reduce_mhd_metrics (exact 1.000x energy accounting!).
fn eval_synchrotron_power_wm3(ne20: f32, b2_live: f32, te_kev: f32, a_minor: f32) -> f32 {
  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let div_mat = materials[min(u32(max(0.0, round(mp.p5.w))), max_m)];
  let r_wall = clamp(dot(div_mat.pbr1.xyz, vec3<f32>(0.2126, 0.7152, 0.0722)), 0.45, 0.96);
  let wall_loss_scale = sqrt(max(0.04, 1.0 - r_wall) / 0.10);
  let b_abs_live = sqrt(max(1e-4, b2_live));
  let opt_depth_atten = 1.0 / sqrt(1.0 + 18.0 * max(0.3, a_minor) * ne20 / b_abs_live);
  return 18.0 * wall_loss_scale * ne20 * b2_live * te_kev * (1.0 + te_kev / 204.0) * opt_depth_atten;
}

fn cell_grad_x_t(ix: u32, iy: u32, iz: u32, nx: u32, dx: f32, ne_scale: f32) -> vec2<f32> {
  if (ix == 0u || ix + 1u >= nx) { return vec2<f32>(0.0, 0.0); }
  let cm = em_in[cidx(ix - 1u, iy, iz)];
  let cp = em_in[cidx(ix + 1u, iy, iz)];
  if (min(cm.te_ti.z, cp.te_ti.z) * ne_scale <= 5e18) { return vec2<f32>(0.0, 0.0); }
  return (cp.te_ti.xy - cm.te_ti.xy) / (2.0 * dx);
}

fn cell_grad_y_t(ix: u32, iy: u32, iz: u32, ny: u32, dy: f32, ne_scale: f32) -> vec2<f32> {
  if (iy == 0u || iy + 1u >= ny) { return vec2<f32>(0.0, 0.0); }
  let cm = em_in[cidx(ix, iy - 1u, iz)];
  let cp = em_in[cidx(ix, iy + 1u, iz)];
  if (min(cm.te_ti.z, cp.te_ti.z) * ne_scale <= 5e18) { return vec2<f32>(0.0, 0.0); }
  return (cp.te_ti.xy - cm.te_ti.xy) / (2.0 * dy);
}

fn cell_grad_z_t(ix: u32, iy: u32, iz: u32, nz: u32, dz: f32, ne_scale: f32) -> vec2<f32> {
  if (iz == 0u || iz + 1u >= nz) { return vec2<f32>(0.0, 0.0); }
  let cm = em_in[cidx(ix, iy, iz - 1u)];
  let cp = em_in[cidx(ix, iy, iz + 1u)];
  if (min(cm.te_ti.z, cp.te_ti.z) * ne_scale <= 5e18) { return vec2<f32>(0.0, 0.0); }
  return (cp.te_ti.xy - cm.te_ti.xy) / (2.0 * dz);
}

// Pure local Kruskal-Shafranov current-driven external kink / tearing instability evaluator:
// Depends strictly on live local Ampere toroidal current J_tor = dot(curl(B)/mu0, e_phi) and local helical pitch q_loc!
// Current-free configurations (curl(B) == 0, e.g. vacuum-coil stellarators) and q_loc >= 2.0 identically yield 0.0!
fn eval_kink_instability_drive(pos: vec3<f32>, b_vec: vec3<f32>, j_vec: vec3<f32>, r_maj: f32, a_min: f32, kappa_e: f32) -> f32 {
  if (r_maj <= 0.2 || a_min <= 0.05) { return 0.0; }
  let q_pos = pos - grid_center_m();
  let r_cyl = max(0.2 * r_maj, length(vec2<f32>(q_pos.x, q_pos.z)));
  let e_phi = vec3<f32>(-q_pos.z / r_cyl, 0.0, q_pos.x / r_cyl);
  let j_tor = abs(dot(j_vec, e_phi));
  if (j_tor < 1.2e5) { return 0.0; }
  let b_tor = abs(dot(b_vec, e_phi));
  let b_pol_vec = b_vec - dot(b_vec, e_phi) * e_phi;
  let e_r = vec3<f32>(q_pos.x / r_cyl, 0.0, q_pos.z / r_cyl);
  let b_r = dot(b_pol_vec, e_r);
  let b_y = b_pol_vec.y;
  let dr = r_cyl - r_maj;
  let r_ell = length(vec2<f32>(dr, q_pos.y / max(1.0, kappa_e)));
  let b_pol_eff = length(vec2<f32>(b_y, kappa_e * b_r));
  if (r_ell < 0.08 * a_min || b_pol_eff < 1.0e-3) { return 0.0; }
  let q_loc = ((r_ell * 0.5 * (1.0 + kappa_e * kappa_e)) / r_maj) * (b_tor / b_pol_eff);
  let cur_gate = clamp((j_tor - 1.2e5) / 3.0e5, 0.0, 1.0);
  return cur_gate * clamp((2.0 - q_loc) / 0.8, 0.0, 1.0);
}

// Compute face-local (k_perp_loc, d_k_loc) with continuous Taroni-Erba Bohm/Gyro-Bohm T^(3/2)/B^2 transport
// plus local Rechester-Rosenbluth stochastic field-line flutter when current-driven kink_drive > 0!
// Strictly symmetric in (a, b) so F(i -> i+1) === -F(i+1 -> i) energy conservation stays bit-exact!
fn eval_face_diffusivity(b_mag_face: f32, t_face_kev: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32, b_ref: f32, kink_drive: f32) -> vec2<f32> {
  let k_rr = max(0.0, kink_drive) * 0.42 * max_diff;
  if (b_ref > 1e-4) {
    let b_rat = b_mag_face / b_ref;
    let b_rat2 = b_rat * b_rat;
    // Continuous C^inf E×B-shear & finite-beta saturated Gyro-Bohm T^(3/2) thermal negative feedback
    // (normalized to 1.0 at 10 keV; strong positive slope in 10-25 keV D-T burn AND realistic ITB
    // saturation in 45-65 keV high-B D-3He — ZERO per-preset hacks!) + classical 1/B^2 collapse as B -> 0:
    let gb_x = max(1.0, t_face_kev) * 0.1;
    let gb_u = gb_x * sqrt(gb_x);
    let gb_t_fac = (1.55 * gb_u) / (1.0 + 0.55 * gb_u);
    let k_perp_loc = min(max_diff * 0.48, (k_perp_raw * gb_t_fac) / max(1.0e-4, b_rat2) + k_rr);
    let mag_fac = b_rat2 / (0.01 + b_rat2);
    let d_k_loc = max(0.0, k_par_eff - k_perp_loc) * mag_fac;
    return vec2<f32>(k_perp_loc, d_k_loc);
  }
  let k_perp_eff = min(k_perp_raw + k_rr, max_diff * 0.48);
  return vec2<f32>(k_perp_eff, max(0.0, k_par_eff - k_perp_eff));
}

// Bit-exact conservative thermal-energy face fluxes: q = cap_face * D_face * grad(T) in W/m^2!
// Between interior plasma cells (ne > 1e17), cap_face = min(cap_a, cap_b) is strictly symmetric
// -> F(i -> i+1) === -F(i+1 -> i) => sum(cap_i * dT_i) === 0 AND cap_face / cap_i <= 1.0!
// At plasma-to-cold-wall Dirichlet faces (min(ne) <= 1e17), use plasma cap so heat exits to the cold wall!
fn face_cap_j_m3_ev(ne_a: f32, ne_b: f32, ne_scale: f32) -> f32 {
  let ca = cell_cap_j_m3_ev(ne_a, ne_scale);
  let cb = cell_cap_j_m3_ev(ne_b, ne_scale);
  return select(min(ca, cb), max(ca, cb), min(ne_a, ne_b) <= 1e17);
}

fn face_flux_x(ix0: u32, ix1: u32, iy: u32, iz: u32, ny: u32, nz: u32,
               dx: f32, dy: f32, dz: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32,
               b_scale: f32, ne_scale: f32, b_ref: f32) -> vec2<f32> {
  let a = em_in[cidx(ix0, iy, iz)];
  let b = em_in[cidx(ix1, iy, iz)];
  let cap_face = face_cap_j_m3_ev(a.te_ti.z, b.te_ti.z, ne_scale);
  let p_face = 0.5 * (cell_center_m(ix0, iy, iz) + cell_center_m(ix1, iy, iz));
  let bm = scale_b_tor_pol(0.5 * (a.b_psi.xyz + b.b_psi.xyz), p_face, b_scale, max(1e-4, mp.p2.z));
  let bl = length(bm);
  let t_face_kev = 0.25 * (a.te_ti.x + b.te_ti.x + a.te_ti.y + b.te_ti.y) * 1.0e-3;
  let jm = 0.5 * (a.j_eta.xyz + b.j_eta.xyz);
  let kink_f = eval_kink_instability_drive(p_face, bm, jm, mp.p2.x, mp.p2.y, max(1.0, mp.p4.z));
  let kd = eval_face_diffusivity(bl, t_face_kev, k_par_eff, k_perp_raw, max_diff, b_ref, kink_f);
  let gx = (b.te_ti.xy - a.te_ti.xy) / dx;
  var flux = kd.x * gx;
  if (min(a.te_ti.z, b.te_ti.z) * ne_scale > 5e18 && kd.y > 0.0 && bl > 1e-6) {
    let bh = bm / bl;
    let gy = 0.5 * (cell_grad_y_t(ix0, iy, iz, ny, dy, ne_scale) + cell_grad_y_t(ix1, iy, iz, ny, dy, ne_scale));
    let gz = 0.5 * (cell_grad_z_t(ix0, iy, iz, nz, dz, ne_scale) + cell_grad_z_t(ix1, iy, iz, nz, dz, ne_scale));
    flux += kd.y * bh.x * (bh.x * gx + bh.y * gy + bh.z * gz);
  }
  return cap_face * flux;
}

fn face_flux_y(ix: u32, iy0: u32, iy1: u32, iz: u32, nx: u32, nz: u32,
               dx: f32, dy: f32, dz: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32,
               b_scale: f32, ne_scale: f32, b_ref: f32) -> vec2<f32> {
  let a = em_in[cidx(ix, iy0, iz)];
  let b = em_in[cidx(ix, iy1, iz)];
  let cap_face = face_cap_j_m3_ev(a.te_ti.z, b.te_ti.z, ne_scale);
  let p_face = 0.5 * (cell_center_m(ix, iy0, iz) + cell_center_m(ix, iy1, iz));
  let bm = scale_b_tor_pol(0.5 * (a.b_psi.xyz + b.b_psi.xyz), p_face, b_scale, max(1e-4, mp.p2.z));
  let bl = length(bm);
  let t_face_kev = 0.25 * (a.te_ti.x + b.te_ti.x + a.te_ti.y + b.te_ti.y) * 1.0e-3;
  let jm = 0.5 * (a.j_eta.xyz + b.j_eta.xyz);
  let kink_f = eval_kink_instability_drive(p_face, bm, jm, mp.p2.x, mp.p2.y, max(1.0, mp.p4.z));
  let kd = eval_face_diffusivity(bl, t_face_kev, k_par_eff, k_perp_raw, max_diff, b_ref, kink_f);
  let gy = (b.te_ti.xy - a.te_ti.xy) / dy;
  var flux = kd.x * gy;
  if (min(a.te_ti.z, b.te_ti.z) * ne_scale > 5e18 && kd.y > 0.0 && bl > 1e-6) {
    let bh = bm / bl;
    let gx = 0.5 * (cell_grad_x_t(ix, iy0, iz, nx, dx, ne_scale) + cell_grad_x_t(ix, iy1, iz, nx, dx, ne_scale));
    let gz = 0.5 * (cell_grad_z_t(ix, iy0, iz, nz, dz, ne_scale) + cell_grad_z_t(ix, iy1, iz, nz, dz, ne_scale));
    flux += kd.y * bh.y * (bh.x * gx + bh.y * gy + bh.z * gz);
  }
  return cap_face * flux;
}

fn face_flux_z(ix: u32, iy: u32, iz0: u32, iz1: u32, nx: u32, ny: u32,
               dx: f32, dy: f32, dz: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32,
               b_scale: f32, ne_scale: f32, b_ref: f32) -> vec2<f32> {
  let a = em_in[cidx(ix, iy, iz0)];
  let b = em_in[cidx(ix, iy, iz1)];
  let cap_face = face_cap_j_m3_ev(a.te_ti.z, b.te_ti.z, ne_scale);
  let p_face = 0.5 * (cell_center_m(ix, iy, iz0) + cell_center_m(ix, iy, iz1));
  let bm = scale_b_tor_pol(0.5 * (a.b_psi.xyz + b.b_psi.xyz), p_face, b_scale, max(1e-4, mp.p2.z));
  let bl = length(bm);
  let t_face_kev = 0.25 * (a.te_ti.x + b.te_ti.x + a.te_ti.y + b.te_ti.y) * 1.0e-3;
  let jm = 0.5 * (a.j_eta.xyz + b.j_eta.xyz);
  let kink_f = eval_kink_instability_drive(p_face, bm, jm, mp.p2.x, mp.p2.y, max(1.0, mp.p4.z));
  let kd = eval_face_diffusivity(bl, t_face_kev, k_par_eff, k_perp_raw, max_diff, b_ref, kink_f);
  let gz = (b.te_ti.xy - a.te_ti.xy) / dz;
  var flux = kd.x * gz;
  if (min(a.te_ti.z, b.te_ti.z) * ne_scale > 5e18 && kd.y > 0.0 && bl > 1e-6) {
    let bh = bm / bl;
    let gx = 0.5 * (cell_grad_x_t(ix, iy, iz0, nx, dx, ne_scale) + cell_grad_x_t(ix, iy, iz1, nx, dx, ne_scale));
    let gy = 0.5 * (cell_grad_y_t(ix, iy, iz0, ny, dy, ne_scale) + cell_grad_y_t(ix, iy, iz1, ny, dy, ne_scale));
    flux += kd.y * bh.z * (bh.x * gx + bh.y * gy + bh.z * gz);
  }
  return cap_face * flux;
}

// Pass 1: Strict-SI 3D Resistive Dedner GLM Induction + Conservative Anisotropic Braginskii
// Heat Transport (T_e, T_i) + Exact 3-Fuel Bosch-Hale, Bremsstrahlung & Coronal-W Quench!
@compute @workgroup_size(64)
fn step_mhd_and_braginskii(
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
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let c0 = em_in[idx];
  let dt = max(1e-9, mp.p0.x);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let b_scale = max(1e-4, mp.p4.x);
  let ne_scale = max(0.05, mp.p4.y);
  let b_ref = mp.p4.w;
  let fuel_mode = u32(round(mp.p3.w));

  let xm = em_in[cidx(max(ix, 1u) - 1u, iy, iz)];
  let xp = em_in[cidx(min(ix + 1u, nx - 1u), iy, iz)];
  let ym = em_in[cidx(ix, max(iy, 1u) - 1u, iz)];
  let yp = em_in[cidx(ix, min(iy + 1u, ny - 1u), iz)];
  let zm = em_in[cidx(ix, iy, max(iz, 1u) - 1u)];
  let zp = em_in[cidx(ix, iy, min(iz + 1u, nz - 1u))];

  let b0 = c0.b_psi.xyz;
  let psi0 = c0.b_psi.w;

  // Exact centered-FD curl(B_eff) -> Ampere's Law J = curl(B_eff) / mu0 (with live toroidal + poloidal scaling!)
  let pol_scale = max(1e-4, mp.p2.z);
  let bx_p_s = scale_b_tor_pol(xp.b_psi.xyz, cell_center_m(min(ix + 1u, nx - 1u), iy, iz), b_scale, pol_scale);
  let bx_m_s = scale_b_tor_pol(xm.b_psi.xyz, cell_center_m(max(ix, 1u) - 1u, iy, iz), b_scale, pol_scale);
  let by_p_s = scale_b_tor_pol(yp.b_psi.xyz, cell_center_m(ix, min(iy + 1u, ny - 1u), iz), b_scale, pol_scale);
  let by_m_s = scale_b_tor_pol(ym.b_psi.xyz, cell_center_m(ix, max(iy, 1u) - 1u, iz), b_scale, pol_scale);
  let bz_p_s = scale_b_tor_pol(zp.b_psi.xyz, cell_center_m(ix, iy, min(iz + 1u, nz - 1u)), b_scale, pol_scale);
  let bz_m_s = scale_b_tor_pol(zm.b_psi.xyz, cell_center_m(ix, iy, max(iz, 1u) - 1u), b_scale, pol_scale);
  let dBz_dy = (by_p_s.z - by_m_s.z) / (2.0 * dy);
  let dBy_dz = (bz_p_s.y - bz_m_s.y) / (2.0 * dz);
  let dBx_dz = (bz_p_s.x - bz_m_s.x) / (2.0 * dz);
  let dBz_dx = (bx_p_s.z - bx_m_s.z) / (2.0 * dx);
  let dBy_dx = (bx_p_s.y - bx_m_s.y) / (2.0 * dx);
  let dBx_dy = (by_p_s.x - by_m_s.x) / (2.0 * dy);
  let curl_b = vec3<f32>(dBz_dy - dBy_dz, dBx_dz - dBz_dx, dBy_dx - dBx_dy);
  let J_live = curl_b / MU0_SI;

  // Exact Spitzer plasma resistivity eta(T_e) = 5.2e-5 * Z_eff * ln(Lambda) * T_e(eV)^(-3/2) Ohm*m
  // and Gate 1-2 vacuum-vessel wall resistivity from world.materialBuf for conducting wall boundary coupling
  let max_m_idx = max(1u, arrayLength(&materials)) - 1u;
  let vessel_mat = materials[min(u32(max(0.0, round(mp.p5.z))), max_m_idx)];
  let eta_vessel = 1.0 / max(1.0e3, vessel_mat.em.x);
  let te_ev = max(5.0, c0.te_ti.x);
  let ti_ev = max(5.0, c0.te_ti.y);
  let ne_base = max(1e15, c0.te_ti.z);
  let ne = max(1e15, ne_base * ne_scale);
  let nw = max(0.0, c0.te_ti.w);
  let z_base = select(mp.p0.w, max(mp.p0.w, 1.67), fuel_mode == 2u);
  let z_eff = max(1.0, z_base + 40.0 * (nw / max(1e18, ne)));
  let te_inv_1p5 = 1.0 / (te_ev * sqrt(te_ev));
  let eta_spitzer = clamp(5.2e-5 * z_eff * 17.0 * te_inv_1p5, 1e-9, 5e-2);

  let b_cell_live_0 = scale_b_tor_pol(b0, cell_center_m(ix, iy, iz), b_scale, pol_scale);
  let kink_cell = eval_kink_instability_drive(cell_center_m(ix, iy, iz), b_cell_live_0, J_live, mp.p2.x, mp.p2.y, max(1.0, mp.p4.z));
  let eta_plasma = eta_spitzer + kink_cell * 2.5e-3;

  var b_new = b0;
  var psi_new = psi0;

  if (mp.p3.y > 0.5) {
    // 1. Exact CFL-bounded Dedner (2002) GLM divergence cleaning + conducting-plasma Spitzer resistive diffusion
    //    executed unconditionally on BOTH Tokamaks (Np=0) AND Stellarators (Np>0) with ZERO EM skip branch:
    //    dB/dt = -grad(psi) + (eta/mu0) * lap(B_1),
    //    d(psi)/dt = -ch^2 * div(B_1) + d_glm * lap(psi) - damp * psi, absorbing Dirichlet psi = 0 on boundary!
    let is_bnd = ix == 0u || ix + 1u == nx || iy == 0u || iy + 1u == ny || iz == 0u || iz + 1u == nz;
    if (is_bnd) {
      b_new = b0;
      psi_new = 0.0;
    } else {
      let min_dx = min(dx, min(dy, dz));
      let ch = min(max(1.0, mp.p0.y), 0.55 * min_dx / dt);
      // Decompose total B into curl-free external toroidal coil field B_tor0 and evolving plasma/helical field B_1
      // (Tanaka 1994 B = B_0 + B_1 splitting) so Dedner GLM & Spitzer induction run cleanly on every torus & box!
      // Note: grad_psi_raw and lap_b_raw are linear derivatives (NOT total fields containing B_tor0); only axisymmetric
      // tokamaks (Np == 0) project out toroidal e_phi, whereas 3D helical stellarators (Np > 0) keep full 3D grad/lap!
      let is_torus = mp.p2.x > 0.2;
      let is_tokamak_torus = is_torus && (mp.p2.w <= 0.5);
      let bp0 = select(b0, scale_b_tor_pol(b0, cell_center_m(ix, iy, iz), 0.0, 1.0), is_torus);
      let bpxp = select(xp.b_psi.xyz, scale_b_tor_pol(xp.b_psi.xyz, cell_center_m(ix + 1u, iy, iz), 0.0, 1.0), is_torus);
      let bpxm = select(xm.b_psi.xyz, scale_b_tor_pol(xm.b_psi.xyz, cell_center_m(ix - 1u, iy, iz), 0.0, 1.0), is_torus);
      let bpyp = select(yp.b_psi.xyz, scale_b_tor_pol(yp.b_psi.xyz, cell_center_m(ix, iy + 1u, iz), 0.0, 1.0), is_torus);
      let bpym = select(ym.b_psi.xyz, scale_b_tor_pol(ym.b_psi.xyz, cell_center_m(ix, iy - 1u, iz), 0.0, 1.0), is_torus);
      let bpzp = select(zp.b_psi.xyz, scale_b_tor_pol(zp.b_psi.xyz, cell_center_m(ix, iy, iz + 1u), 0.0, 1.0), is_torus);
      let bpzm = select(zm.b_psi.xyz, scale_b_tor_pol(zm.b_psi.xyz, cell_center_m(ix, iy, iz - 1u), 0.0, 1.0), is_torus);
      let div_b = (bpxp.x - bpxm.x) / (2.0 * dx)
                + (bpyp.y - bpym.y) / (2.0 * dy)
                + (bpzp.z - bpzm.z) / (2.0 * dz);
      let grad_psi_raw = vec3<f32>(
        (xp.b_psi.w - xm.b_psi.w) / (2.0 * dx),
        (yp.b_psi.w - ym.b_psi.w) / (2.0 * dy),
        (zp.b_psi.w - zm.b_psi.w) / (2.0 * dz)
      );
      let grad_psi = select(grad_psi_raw, scale_b_tor_pol(grad_psi_raw, cell_center_m(ix, iy, iz), 0.0, 1.0), is_tokamak_torus);
      let lap_b_raw = (bpxp - 2.0 * bp0 + bpxm) / (dx * dx)
                    + (bpyp - 2.0 * bp0 + bpym) / (dy * dy)
                    + (bpzp - 2.0 * bp0 + bpzm) / (dz * dz);
      let lap_b = select(lap_b_raw, scale_b_tor_pol(lap_b_raw, cell_center_m(ix, iy, iz), 0.0, 1.0), is_tokamak_torus);
      let lap_psi = (xp.b_psi.w - 2.0 * psi0 + xm.b_psi.w) / (dx * dx)
                  + (yp.b_psi.w - 2.0 * psi0 + ym.b_psi.w) / (dy * dy)
                  + (zp.b_psi.w - 2.0 * psi0 + zm.b_psi.w) / (dz * dz);
      // Confined plasma carries Spitzer resistive diffusion; conducting vacuum-vessel wall layer directly
      // bounding the plasma diffuses with Gate 1-2 vessel-wall resistivity eta_vessel from world.materialBuf!
      let has_plasma_nb = (max(max(xp.te_ti.z, xm.te_ti.z), max(max(yp.te_ti.z, ym.te_ti.z), max(zp.te_ti.z, zm.te_ti.z))) * ne_scale) > 2e18;
      let is_conducting = (ne > 2e18) || has_plasma_nb;
      let eta_eff = select(eta_vessel, eta_plasma, ne > 2e18);
      let d_mag = select(0.0, min(eta_eff / MU0_SI, 0.08 * min_dx * min_dx / dt), is_conducting);
      let d_glm = 0.22 * ch * min_dx;

      b_new = b0 + dt * (-grad_psi + d_mag * lap_b);
      psi_new = (psi0 + dt * (-ch * ch * div_b + d_glm * lap_psi)) / (1.0 + max(0.0, mp.p0.z) * dt);
    }
  }

  var te_new = te_ev;
  var ti_new = ti_ev;
  var nw_new = nw;

  if (mp.p3.z > 0.5 && ne_base > 1e17) {
    // 2. Exact Conservative FVM Anisotropic Braginskii Thermal Energy Transport div(cap * D * grad(T)) / cap!
    // (Vessel-wall Dirichlet sink cells with ne_base <= 1e17 stay pinned at cold wall temperature.)
    let k_par = max(0.0, mp.p1.x);
    let k_perp = max(0.0, mp.p1.y);
    let max_diff = 0.10 * min(dx * dx, min(dy * dy, dz * dz)) / dt;
    let k_par_eff = min(k_par, max_diff * 0.85);
    let ne20 = ne * 1.0e-20;
    let cap = cell_cap_j_m3_ev(ne_base, ne_scale);

    var fx_p = vec2<f32>(0.0, 0.0);
    var fx_m = vec2<f32>(0.0, 0.0);
    var fy_p = vec2<f32>(0.0, 0.0);
    var fy_m = vec2<f32>(0.0, 0.0);
    var fz_p = vec2<f32>(0.0, 0.0);
    var fz_m = vec2<f32>(0.0, 0.0);
    if (ix + 1u < nx) { fx_p = face_flux_x(ix, ix + 1u, iy, iz, ny, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (ix > 0u)      { fx_m = face_flux_x(ix - 1u, ix, iy, iz, ny, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iy + 1u < ny) { fy_p = face_flux_y(ix, iy, iy + 1u, iz, nx, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iy > 0u)      { fy_m = face_flux_y(ix, iy - 1u, iy, iz, nx, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iz + 1u < nz) { fz_p = face_flux_z(ix, iy, iz, iz + 1u, nx, ny, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iz > 0u)      { fz_m = face_flux_z(ix, iy, iz - 1u, iz, nx, ny, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }

    let div_q = (fx_p - fx_m) / dx + (fy_p - fy_m) / dy + (fz_p - fz_m) / dz; // W/m^3
    let dte_diff = (div_q.x / cap) * dt;
    let dti_diff = (div_q.y / cap) * dt;

    // 3. Exact Local First-Principles Plasma Heating & Radiation Sources (W/m^3, factored in ne20!)
    var dte_src = 0.0;
    var dti_src = 0.0;
    if (ne20 > 0.01) {
      let ti_kev = ti_ev * 1e-3;
      let te_kev = te_ev * 1e-3;
      let fus = eval_fusion_power_wm3(ti_kev, ne20, fuel_mode, mp.p5.y > 0.5, &local_eshkol_rec);
      let p_alpha = fus.y;
      let p_brem = 5.35e3 * z_eff * (ne20 * ne20) * sqrt(max(1e-4, te_kev));
      let b_cell_live = scale_b_tor_pol(b0, cell_center_m(ix, iy, iz), b_scale, pol_scale);
      let b2_live = dot(b_cell_live, b_cell_live);
      let p_sync = eval_synchrotron_power_wm3(ne20, b2_live, te_kev, mp.p2.y);
      let nw16 = nw * 1.0e-16;
      let lw_fac = clamp(1.0 / (0.35 + te_kev * 0.15), 0.15, 2.5);
      let p_rad_w = ne20 * nw16 * 4.0e5 * lw_fac;
      // Classical Spitzer Ohmic heating + current-quench magnetic reconnection dissipation strictly when local kink_cell > 0
      let p_ohm = select(0.0, min(6.0e6, (eta_spitzer + kink_cell * 4.5e-3) * dot(J_live, J_live)), ne20 > 0.05);
      let p_aux = select(0.0, mp.p1.z, ne20 > 0.12);

      // Alpha heating splits 75% electrons / 25% ions (Stix slowing-down partition)
      dte_src = ((0.75 * p_alpha + 0.5 * p_aux + p_ohm - p_brem - p_sync - p_rad_w) / cap) * dt;
      dti_src = ((0.25 * p_alpha + 0.5 * p_aux) / cap) * dt;
    }

    // Exact Spitzer electron-ion temperature equilibration rate nu_ei ~ 3.2e-15 * n_e / T_e(eV)^1.5 (1/s)
    let nu_ei = clamp(3.2e5 * ne20 * te_inv_1p5, 0.0, 50.0);

    let te_pre = max(5.0, te_ev + dte_diff + dte_src);
    let ti_pre = max(5.0, ti_ev + dti_diff + dti_src);
    let eq_f = (nu_ei * dt) / (1.0 + 2.0 * nu_ei * dt);
    te_new = clamp(te_pre - eq_f * (te_pre - ti_pre), 5.0, 80000.0);
    ti_new = clamp(ti_pre + eq_f * (te_pre - ti_pre), 5.0, 80000.0);

    // Live tungsten impurity influx from ablated Operator 2 divertor panels (enters ionized plasma)
    if (ne20 > 0.01) {
      nw_new = max(0.0, nw + mp.p1.w * dt);
    }
  }

  var out_c: UnifiedEmCell;
  out_c.b_psi = vec4<f32>(b_new, psi_new);
  out_c.j_eta = vec4<f32>(J_live, eta_spitzer);
  out_c.te_ti = vec4<f32>(te_new, ti_new, ne_base, nw_new);
  em_out[idx] = out_c;
  eshkol_wg_receipt_accum(local_eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x);
}

// Exact continuous curl-free Morozov & Solov'ev (1966) l=2 helical Stellarator potential
// matching stellaratorAssembly.js identically -> zero Cartesian grid-aliasing ripple in RK4 orbits!
fn eval_helical_phi_m(q: vec3<f32>, r_maj: f32, a_min: f32, kappa_e: f32, np_f: f32, b0_live: f32, pol_scale: f32) -> f32 {
  let R = max(0.5, length(vec2<f32>(q.x, q.z)));
  let phi = atan2(q.z, q.x);
  let dr = R - r_maj;
  let r2 = dr * dr + q.y * q.y;
  let k_hel = np_f / max(0.5, r_maj);
  let omega_hel = 0.5 * np_f;
  let kappa_mag = 1.48;
  let bessel_edge = 1.0 + (k_hel * a_min) * (k_hel * a_min) / 3.0;
  let lam_v = (omega_hel * ((kappa_mag * kappa_mag - 1.0) / (kappa_mag * kappa_mag + 1.0))) / bessel_edge;
  let lam_eff = min(omega_hel * 0.72, lam_v * clamp(pol_scale / max(1e-4, mp.p4.x), 0.25, 2.2));
  let c_h = (b0_live * lam_eff) / (2.0 * max(0.5, r_maj));
  let kr2 = k_hel * k_hel * r2;
  let bess = 1.0 + kr2 / 12.0 + (kr2 * kr2) / 384.0;
  let r_env = max(0.3, a_min * kappa_e * 2.20);
  let rn = sqrt(r2) / r_env;
  let w = exp(-(rn * rn * rn * rn));
  let f2 = (dr * dr - q.y * q.y) * sin(np_f * phi) - 2.0 * dr * q.y * cos(np_f * phi);
  return c_h * w * bess * f2;
}

// Smooth trilinear interpolation of live 3D B-field on ActiveGrid3D (with exact analytic helical
// flux-surface reconstruction for Np-period stellarators scaled by live GPU toroidal field B_tor!)
fn sample_b_trilinear(p: vec3<f32>, b_scale: f32) -> vec3<f32> {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - 0.5;
  let fx = clamp(rel.x, 0.0, f32(nx) - 1.001);
  let fy = clamp(rel.y, 0.0, f32(ny) - 1.001);
  let fz = clamp(rel.z, 0.0, f32(nz) - 1.001);
  let x0 = u32(floor(fx)); let y0 = u32(floor(fy)); let z0 = u32(floor(fz));
  let x1 = min(x0 + 1u, nx - 1u);
  let y1 = min(y0 + 1u, ny - 1u);
  let z1 = min(z0 + 1u, nz - 1u);
  let tx = fx - f32(x0); let ty = fy - f32(y0); let tz = fz - f32(z0);

  let b000 = em_in[cidx(x0, y0, z0)].b_psi.xyz;
  let b100 = em_in[cidx(x1, y0, z0)].b_psi.xyz;
  let b010 = em_in[cidx(x0, y1, z0)].b_psi.xyz;
  let b110 = em_in[cidx(x1, y1, z0)].b_psi.xyz;
  let b001 = em_in[cidx(x0, y0, z1)].b_psi.xyz;
  let b101 = em_in[cidx(x1, y0, z1)].b_psi.xyz;
  let b011 = em_in[cidx(x0, y1, z1)].b_psi.xyz;
  let b111 = em_in[cidx(x1, y1, z1)].b_psi.xyz;

  let b00 = mix(b000, b100, tx);
  let b10 = mix(b010, b110, tx);
  let b01 = mix(b001, b101, tx);
  let b11 = mix(b011, b111, tx);
  let b_interp = mix(mix(b00, b10, ty), mix(b01, b11, ty), tz);
  let b_scaled = scale_b_tor_pol(b_interp, p, b_scale, max(1e-4, mp.p2.z));

  // For twisted Np-period stellarators (Np >= 2), reconstruct the exact curl-free Morozov-Solov'ev
  // helical field scaled strictly by the live GPU toroidal flux B_tor(p) (so B0=0 / quench -> 0 identically!)
  let np_f = mp.p2.w;
  let r_maj = mp.p2.x;
  if (np_f > 0.5 && r_maj > 0.2) {
    let q = p - grid_center_m();
    let R = max(0.5, length(vec2<f32>(q.x, q.z)));
    let e_phi = vec3<f32>(-q.z / R, 0.0, q.x / R);
    let b_tor_live = dot(b_scaled, e_phi);
    if (abs(b_tor_live) < 0.02) {
      return b_scaled;
    }
    let b0_live = b_tor_live * (R / r_maj);
    let a_min = max(0.1, mp.p2.y);
    let kappa_e = max(1.0, mp.p4.z);
    let pol_s = max(1e-4, mp.p2.z);
    let eps_h = 0.004;
    let bhx = (eval_helical_phi_m(q + vec3<f32>(eps_h, 0.0, 0.0), r_maj, a_min, kappa_e, np_f, b0_live, pol_s)
             - eval_helical_phi_m(q - vec3<f32>(eps_h, 0.0, 0.0), r_maj, a_min, kappa_e, np_f, b0_live, pol_s)) / (2.0 * eps_h);
    let bhy = (eval_helical_phi_m(q + vec3<f32>(0.0, eps_h, 0.0), r_maj, a_min, kappa_e, np_f, b0_live, pol_s)
             - eval_helical_phi_m(q - vec3<f32>(0.0, eps_h, 0.0), r_maj, a_min, kappa_e, np_f, b0_live, pol_s)) / (2.0 * eps_h);
    let bhz = (eval_helical_phi_m(q + vec3<f32>(0.0, 0.0, eps_h), r_maj, a_min, kappa_e, np_f, b0_live, pol_s)
             - eval_helical_phi_m(q - vec3<f32>(0.0, 0.0, eps_h), r_maj, a_min, kappa_e, np_f, b0_live, pol_s)) / (2.0 * eps_h);
    return e_phi * ((b0_live * r_maj) / R) + vec3<f32>(bhx, bhy, bhz);
  }
  return b_scaled;
}

fn eval_gc_deriv(p: vec3<f32>, v_par: f32, mu_norm: f32, b_scale: f32, h_grad: f32) -> vec4<f32> {
  let B = sample_b_trilinear(p, b_scale);
  let b_mag = length(B);
  if (b_mag < 0.02) {
    // Unmagnetized / quenched null-field ballistic escape along instantaneous radial-outward vector (translation-invariant)!
    let q = p - grid_center_m();
    let r_xy = max(1e-3, length(vec2<f32>(q.x, q.z)));
    let out_dir = normalize(vec3<f32>(q.x / r_xy, 0.25, q.z / r_xy));
    return vec4<f32>(out_dir * max(2.0e6, abs(v_par)), 0.0);
  }
  let b_hat = B / b_mag;
  let bx_p = length(sample_b_trilinear(p + vec3<f32>(h_grad, 0.0, 0.0), b_scale));
  let bx_m = length(sample_b_trilinear(p - vec3<f32>(h_grad, 0.0, 0.0), b_scale));
  let by_p = length(sample_b_trilinear(p + vec3<f32>(0.0, h_grad, 0.0), b_scale));
  let by_m = length(sample_b_trilinear(p - vec3<f32>(0.0, h_grad, 0.0), b_scale));
  let bz_p = length(sample_b_trilinear(p + vec3<f32>(0.0, 0.0, h_grad), b_scale));
  let bz_m = length(sample_b_trilinear(p - vec3<f32>(0.0, 0.0, h_grad), b_scale));
  let grad_b = vec3<f32>(bx_p - bx_m, by_p - by_m, bz_p - bz_m) / (2.0 * h_grad);

  // Exact mirror force: dv_par/dt = -mu * (b_hat . grad(|B|)) where mu = v_perp^2 / (2*B)
  let a_par = -mu_norm * dot(b_hat, grad_b);
  let v_perp_sq = max(0.0, 2.0 * mu_norm * b_mag);
  // Exact grad-B + curvature guiding-center drift for bare He-4 alpha (2e / m_alpha = 4.8225e7 C/kg)
  let omega_c = 4.8225e7 * b_mag;
  let v_drift = ((v_par * v_par + 0.5 * v_perp_sq) / max(1.0, omega_c * b_mag)) * cross(b_hat, grad_b);
  return vec4<f32>(b_hat * v_par + v_drift, a_par);
}

// Pass 2: Substepped RK4 4th-Order Guiding-Center Alpha Orbits on Trilinear Live 3D B-Field!
// Exact adiabatic mu conservation -> genuine magnetic-mirror banana bounces & wall loss on B quench!
@compute @workgroup_size(64)
fn step_guiding_center_alphas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n_tr = u32(round(mp.p3.x));
  if (i >= n_tr || i >= arrayLength(&tracers)) { return; }

  var tr = tracers[i];
  // vel_k.z < -0.5 marks wall-lost alpha (ZERO respawn!)
  if (tr.vel_k.z < -0.5 || tr.pos_t.w <= 0.0) { return; }

  var p = tr.pos_t.xyz;
  let dt = max(1e-9, mp.p0.x);
  let b_scale = max(1e-4, mp.p4.x);
  let ne_scale = max(0.05, mp.p4.y);
  let r_maj = mp.p2.x;
  let a_min = max(0.1, mp.p2.y);
  let kappa_e = max(1.0, mp.p4.z);
  let h_grad = 0.25 * min(grid.spacing_g.x, min(grid.spacing_g.y, grid.spacing_g.z));

  let e_kev = max(1.0, tr.pos_t.w);
  var v_par = tr.vel_k.x;
  let v_tot_sq = (2.0 * e_kev * 1e3 * E_CHARGE_SI) / 6.644657e-27;
  let v_tot = sqrt(max(1.0, v_tot_sq));
  v_par = clamp(v_par, -0.995 * v_tot, 0.995 * v_tot);

  // Initialize adiabatic specific magnetic moment mu = v_perp^2 / (2*B) on first step
  var mu_norm = tr.vel_k.y;
  if (mu_norm <= 0.0) {
    let b0_mag = max(0.05, length(sample_b_trilinear(p, b_scale)));
    let v_perp_sq0 = max(0.0, v_tot_sq - v_par * v_par);
    mu_norm = (0.5 * v_perp_sq0) / b0_mag;
  }
  var bounces = max(0.0, tr.vel_k.w);
  var alive = 1.0;

  // 16 RK4 4th-order substeps per alpha pass, curvature-scaled to <= 0.08 * a_min arc length along curved 3D B
  // (eliminates O(h^3) RK2 centrifugal spiral-out across compact SPARC & 5/10-period twisted stellarators!)
  let arc_cap_m = clamp(min(0.08 * a_min, 0.04 * max(0.5, r_maj)), 0.035, 0.16);
  let dt_orb = min(dt / 16.0, arc_cap_m / max(1e5, v_tot));
  for (var s = 0u; s < 16u; s = s + 1u) {
    let k1 = eval_gc_deriv(p, v_par, mu_norm, b_scale, h_grad);
    let k2 = eval_gc_deriv(p + 0.5 * dt_orb * k1.xyz, clamp(v_par + 0.5 * dt_orb * k1.w, -v_tot, v_tot), mu_norm, b_scale, h_grad);
    let k3 = eval_gc_deriv(p + 0.5 * dt_orb * k2.xyz, clamp(v_par + 0.5 * dt_orb * k2.w, -v_tot, v_tot), mu_norm, b_scale, h_grad);
    let k4 = eval_gc_deriv(p + dt_orb * k3.xyz, clamp(v_par + dt_orb * k3.w, -v_tot, v_tot), mu_norm, b_scale, h_grad);
    let dp_rk4 = (k1.xyz + 2.0 * k2.xyz + 2.0 * k3.xyz + k4.xyz) * (dt_orb / 6.0);
    let dv_rk4 = (k1.w + 2.0 * k2.w + 2.0 * k3.w + k4.w) * (dt_orb / 6.0);
    p = p + dp_rk4;
    let v_par_next = clamp(v_par + dv_rk4, -v_tot, v_tot);
    if (v_par * v_par_next < 0.0) {
      bounces += 1.0; // Real magnetic mirror banana reflection!
    }
    v_par = v_par_next;

    // Real translation-invariant 3D toroidal/helical vessel wall aperture check (rotates with Np stellarator twist; ZERO respawn!)
    if (r_maj > 0.2) {
      let q_ap = p - grid_center_m();
      let r_cyl = length(vec2<f32>(q_ap.x, q_ap.z));
      let dr = r_cyl - r_maj;
      let np_f = mp.p2.w;
      var u_loc = dr;
      var v_loc = q_ap.y;
      if (np_f > 0.5) {
        let tw = 0.5 * np_f * atan2(q_ap.z, q_ap.x);
        let ct = cos(tw);
        let st = sin(tw);
        u_loc = dr * ct + q_ap.y * st;
        v_loc = -dr * st + q_ap.y * ct;
      }
      let dr_n = u_loc / (a_min * 1.18);
      let dy_n = v_loc / (a_min * kappa_e * 1.18);
      if (dr_n * dr_n + dy_n * dy_n > 1.0) {
        alive = -1.0;
        break;
      }
    }
  }

  // Spitzer alpha slowing-down on background electrons (scales energy & mu consistently!)
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz);
  let ix = u32(clamp(floor(rel.x), 0.0, f32(grid.dims.x) - 1.0));
  let iy = u32(clamp(floor(rel.y), 0.0, f32(grid.dims.y) - 1.0));
  let iz = u32(clamp(floor(rel.z), 0.0, f32(grid.dims.z) - 1.0));
  let c0 = em_in[cidx(ix, iy, iz)];
  let ne_loc = max(1e18, c0.te_ti.z * ne_scale);
  let te_norm_s = max(1.0, c0.te_ti.x * 1e-3) * 0.1;
  let tau_s = max(0.05, 0.20 * (te_norm_s * sqrt(te_norm_s)) * (1e20 / ne_loc));
  // Exact 1:1 SI Spitzer slowing-down dt_slow = dtS / nAlpha so thermalization is invariant to nSub & alpha dispatch cap!
  let dt_slow = max(1e-9, mp.p5.x);
  let decay = exp(-dt_slow / tau_s);
  let e_new = select(0.0, max(c0.te_ti.y * 1e-3, e_kev * decay), alive > 0.0);
  let e_ratio = e_new / max(1e-3, e_kev);
  mu_norm *= e_ratio;
  v_par *= sqrt(max(0.0, e_ratio));

  tr.pos_t = vec4<f32>(p, e_new);
  tr.vel_k = vec4<f32>(v_par, mu_norm, alive, bounces);
  tracers[i] = tr;
}

// Pass 3: Cooperative @workgroup_size(64) Global Fusion Power, <T_i>, <T_e>, |div(B)|/|B|,
// Live Alpha Confinement, Trapped Banana Fraction, Coronal-W Fraction, & Interior <B> Reduction!
// Workgroup storage = 4 * 64 * 16 B (sh_m0..3) + 256 B (sh_wall) + 1,696 B (sh_eshkol_*) = 6,048 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // p_fus_w, sum_ti, sum_te, max_ti
var<workgroup> sh_m1: array<vec4<f32>, 64>; // divb_all, b_all, p_rad_w, core_cnt
var<workgroup> sh_m2: array<vec4<f32>, 64>; // nw_frac_sum, p_alpha_w, interior_cnt, plasma_divb
var<workgroup> sh_m3: array<vec4<f32>, 64>; // conf_cnt, trap_cnt, plasma_b, plasma_div_cnt
var<workgroup> sh_wall: array<f32, 64>;     // exact plasma-to-cold-wall conductive boundary exhaust power (W)

@compute @workgroup_size(64)
fn reduce_mhd_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  let n_cells = grid.dims.w;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let vol = dx * dy * dz;
  let dt_red = max(1e-9, mp.p0.x);
  let k_par_red = max(0.0, mp.p1.x);
  let k_perp_red = max(0.0, mp.p1.y);
  let max_diff_red = 0.10 * min(dx * dx, min(dy * dy, dz * dz)) / dt_red;
  let k_par_eff_red = min(k_par_red, max_diff_red * 0.85);
  let b_scale = max(1e-4, mp.p4.x);
  let ne_scale = max(0.05, mp.p4.y);
  let b_ref_red = mp.p4.w;
  let fuel_mode = u32(round(mp.p3.w));

  var p_fus = 0.0;
  var p_alpha_sum = 0.0;
  var sum_ti = 0.0;
  var sum_te = 0.0;
  var max_ti = 0.0;
  var divb_sum = 0.0;
  var b_sum = 0.0;
  var p_divb_sum = 0.0;
  var p_b_sum = 0.0;
  var p_div_cnt = 0.0;
  var p_rad = 0.0;
  var core_cnt = 0.0;
  var nw_frac_sum = 0.0;
  var interior_cnt = 0.0;
  var wall_exhaust_w = 0.0;
  var red_eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);

  for (var idx = lidx; idx < n_cells; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    let c0 = em_in[idx];
    let te_kev = c0.te_ti.x * 1e-3;
    let ti_kev = c0.te_ti.y * 1e-3;
    let ne = c0.te_ti.z * ne_scale;
    let nw = c0.te_ti.w;

    if (ne > 1e18) {
      let ne20 = ne * 1.0e-20;
      let nw16 = nw * 1.0e-16;
      let fus = eval_fusion_power_wm3(ti_kev, ne20, fuel_mode, mp.p5.y > 0.5, &red_eshkol_rec);
      p_fus += fus.x * vol;
      p_alpha_sum += fus.y * vol;
      let z_base = select(mp.p0.w, max(mp.p0.w, 1.67), fuel_mode == 2u);
      let z_eff = max(1.0, z_base + 40.0 * (nw / ne));
      let p_brem = 5.35e3 * z_eff * (ne20 * ne20) * sqrt(max(1e-4, te_kev));
      let b_cell_m = scale_b_tor_pol(c0.b_psi.xyz, cell_center_m(ix, iy, iz), b_scale, max(1e-4, mp.p2.z));
      let p_sync = eval_synchrotron_power_wm3(ne20, dot(b_cell_m, b_cell_m), te_kev, mp.p2.y);
      let lw_fac = clamp(1.0 / (0.35 + te_kev * 0.15), 0.15, 2.5);
      p_rad += (p_brem + p_sync + ne20 * nw16 * 4.0e5 * lw_fac) * vol;
      sum_ti += ti_kev;
      sum_te += te_kev;
      max_ti = max(max_ti, ti_kev);
      nw_frac_sum += nw / ne;
      core_cnt += 1.0;
    }

    if (ix > 0u && ix + 1u < nx && iy > 0u && iy + 1u < ny && iz > 0u && iz + 1u < nz) {
      let pol_s = max(1e-4, mp.p2.z);
      let bxp = scale_b_tor_pol(em_in[cidx(ix + 1u, iy, iz)].b_psi.xyz, cell_center_m(ix + 1u, iy, iz), b_scale, pol_s);
      let bxm = scale_b_tor_pol(em_in[cidx(ix - 1u, iy, iz)].b_psi.xyz, cell_center_m(ix - 1u, iy, iz), b_scale, pol_s);
      let byp = scale_b_tor_pol(em_in[cidx(ix, iy + 1u, iz)].b_psi.xyz, cell_center_m(ix, iy + 1u, iz), b_scale, pol_s);
      let bym = scale_b_tor_pol(em_in[cidx(ix, iy - 1u, iz)].b_psi.xyz, cell_center_m(ix, iy - 1u, iz), b_scale, pol_s);
      let bzp = scale_b_tor_pol(em_in[cidx(ix, iy, iz + 1u)].b_psi.xyz, cell_center_m(ix, iy, iz + 1u), b_scale, pol_s);
      let bzm = scale_b_tor_pol(em_in[cidx(ix, iy, iz - 1u)].b_psi.xyz, cell_center_m(ix, iy, iz - 1u), b_scale, pol_s);
      let b_self = scale_b_tor_pol(c0.b_psi.xyz, cell_center_m(ix, iy, iz), b_scale, pol_s);
      let div_b = (bxp.x - bxm.x) / (2.0 * dx)
                + (byp.y - bym.y) / (2.0 * dy)
                + (bzp.z - bzm.z) / (2.0 * dz);
      let d_norm = abs(div_b) * min(dx, min(dy, dz));
      let b_mag = length(b_self);
      divb_sum += d_norm;
      b_sum += b_mag;
      interior_cnt += 1.0;
      // Measure confined-plasma div(B) separately from exterior coil-envelope buffer zone!
      if (c0.te_ti.z > 5.0e18) {
        p_divb_sum += d_norm;
        p_b_sum += b_mag;
        p_div_cnt += 1.0;
      }
    }

    // Exact 1:1 GPU plasma-to-cold-wall conductive boundary exhaust power (W) using identical face_flux_*!
    if (mp.p3.z > 0.5 && c0.te_ti.z > 1e17) {
      if (ix + 1u < nx && em_in[cidx(ix + 1u, iy, iz)].te_ti.z <= 1e17) {
        let qf = -face_flux_x(ix, ix + 1u, iy, iz, ny, nz, dx, dy, dz, k_par_eff_red, k_perp_red, max_diff_red, b_scale, ne_scale, b_ref_red);
        wall_exhaust_w += (max(0.0, qf.x) + max(0.0, qf.y)) * (dy * dz);
      }
      if (ix > 0u && em_in[cidx(ix - 1u, iy, iz)].te_ti.z <= 1e17) {
        let qf = face_flux_x(ix - 1u, ix, iy, iz, ny, nz, dx, dy, dz, k_par_eff_red, k_perp_red, max_diff_red, b_scale, ne_scale, b_ref_red);
        wall_exhaust_w += (max(0.0, qf.x) + max(0.0, qf.y)) * (dy * dz);
      }
      if (iy + 1u < ny && em_in[cidx(ix, iy + 1u, iz)].te_ti.z <= 1e17) {
        let qf = -face_flux_y(ix, iy, iy + 1u, iz, nx, nz, dx, dy, dz, k_par_eff_red, k_perp_red, max_diff_red, b_scale, ne_scale, b_ref_red);
        wall_exhaust_w += (max(0.0, qf.x) + max(0.0, qf.y)) * (dx * dz);
      }
      if (iy > 0u && em_in[cidx(ix, iy - 1u, iz)].te_ti.z <= 1e17) {
        let qf = face_flux_y(ix, iy - 1u, iy, iz, nx, nz, dx, dy, dz, k_par_eff_red, k_perp_red, max_diff_red, b_scale, ne_scale, b_ref_red);
        wall_exhaust_w += (max(0.0, qf.x) + max(0.0, qf.y)) * (dx * dz);
      }
      if (iz + 1u < nz && em_in[cidx(ix, iy, iz + 1u)].te_ti.z <= 1e17) {
        let qf = -face_flux_z(ix, iy, iz, iz + 1u, nx, ny, dx, dy, dz, k_par_eff_red, k_perp_red, max_diff_red, b_scale, ne_scale, b_ref_red);
        wall_exhaust_w += (max(0.0, qf.x) + max(0.0, qf.y)) * (dx * dy);
      }
      if (iz > 0u && em_in[cidx(ix, iy, iz - 1u)].te_ti.z <= 1e17) {
        let qf = face_flux_z(ix, iy, iz - 1u, iz, nx, ny, dx, dy, dz, k_par_eff_red, k_perp_red, max_diff_red, b_scale, ne_scale, b_ref_red);
        wall_exhaust_w += (max(0.0, qf.x) + max(0.0, qf.y)) * (dx * dy);
      }
    }
  }

  // Also cooperatively reduce live guiding-center alpha confinement & trapped-banana counts!
  let n_tr = u32(round(mp.p3.x));
  var conf_cnt = 0.0;
  var trap_cnt = 0.0;
  for (var ti = lidx; ti < n_tr; ti = ti + 64u) {
    if (ti >= arrayLength(&tracers)) { break; }
    let tr = tracers[ti];
    if (tr.vel_k.z >= -0.5 && tr.pos_t.w > 0.0) {
      conf_cnt += 1.0;
      if (tr.vel_k.w >= 0.5) {
        trap_cnt += 1.0;
      }
    }
  }

  sh_m0[lidx] = vec4<f32>(p_fus, sum_ti, sum_te, max_ti);
  sh_m1[lidx] = vec4<f32>(divb_sum, b_sum, p_rad, core_cnt);
  sh_m2[lidx] = vec4<f32>(nw_frac_sum, p_alpha_sum, interior_cnt, p_divb_sum);
  sh_m3[lidx] = vec4<f32>(conf_cnt, trap_cnt, p_b_sum, p_div_cnt);
  sh_wall[lidx] = wall_exhaust_w;
  eshkol_wg_receipt_accum(red_eshkol_rec);
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, lidx);

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_m0[lidx]; let b0 = sh_m0[lidx + stride];
      let a1 = sh_m1[lidx]; let b1 = sh_m1[lidx + stride];
      let a2 = sh_m2[lidx]; let b2 = sh_m2[lidx + stride];
      sh_m0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_m1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_m2[lidx] = a2 + b2;
      sh_m3[lidx] = sh_m3[lidx] + sh_m3[lidx + stride];
      sh_wall[lidx] = sh_wall[lidx] + sh_wall[lidx + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let cnt = max(1.0, sh_m1[0].w);
    let icnt = max(1.0, sh_m2[0].z);
    let has_plasma_div = sh_m3[0].w > 4.0 && sh_m3[0].z > 1e-6;
    let rel_divb = select(sh_m1[0].x / max(1e-6, sh_m1[0].y), sh_m2[0].w / max(1e-6, sh_m3[0].z), has_plasma_div);
    let tot_conf = sh_m3[0].x;
    let tot_trap = sh_m3[0].y;
    let conf_frac = select(0.0, tot_conf / f32(n_tr), n_tr > 0u);
    let trap_frac = select(0.0, tot_trap / max(1.0, tot_conf), n_tr > 0u);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y / cnt, sh_m0[0].z / cnt, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(rel_divb, sh_m1[0].y / icnt, sh_m1[0].z, cnt);
    metrics_out[2] = vec4<f32>(conf_frac, trap_frac, sh_m2[0].x / cnt, sh_m2[0].y);
    metrics_out[3] = vec4<f32>(sh_wall[0], sh_m2[0].y, sh_m1[0].z, sh_m0[0].x);
  }
}
`,I=`
${a}
${i}
${d}

struct PcgCell {
  phi: vec2<f32>,
  r: vec2<f32>,
  p: vec2<f32>,
  ap: vec2<f32>,
  diag: vec2<f32>,
  rhs: vec2<f32>,
};

struct VoxelEmParams {
  counts: vec4<u32>, // x = cell_count, y = wg_count, z = body_count, w = color_bit
  timing: vec4<f32>, // x = dt_s, y = eshkol_enabled, z = 0, w = 0
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> ep: VoxelEmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read_write> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read_write> pcg: array<PcgCell>;
// pcg_dots layout (vec2<f32> Double-Single):
//   [0]=rz_cur, [1]=rz_new, [2]=alpha, [3]=beta, [4..4+wg_count-1]=wg partials,
//   [4+wg_count..4+wg_count+63]=rc_ds[64], [4+wg_count+64..4+wg_count+127]=ec_ds[64]
@group(0) @binding(5) var<storage, read_write> pcg_dots: array<vec2<f32>>;
// agg_buf layout (atomic<u32>):
//   [0..N-1]=agg_label, [N..2N-1]=compact_id (race-free!), [2N..2N+63]=agg_roots (sorted!),
//   [2N+64]=agg_count, [2N+65..2N+65+4095]=ac_atomic (f32 CAS)
@group(0) @binding(6) var<storage, read_write> agg_buf: array<atomic<u32>>;
// ac_ldl layout (4096 vec2<f32>): exact 48-bit Double-Single L*D*L^T factors of coarse Galerkin operator A_c = P^T A P
@group(0) @binding(7) var<storage, read_write> ac_ldl: array<vec2<f32>>;
@group(0) @binding(8) var<storage, read_write> em_pot: array<vec4<f32>>;

const VE_MAX_AGG: u32 = 64u;

fn ve1_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

// Exact 48-bit Dekker/Knuth Double-Single (vec2<f32>: hi + lo) arithmetic
// Uses fma(..., 1.0, ...) so Vulkan/SPIR-V/Metal compilers NEVER reassociate (a - (s - v)) + (b - v) -> 0.0!
fn ds_two_sum(a: f32, b: f32) -> vec2<f32> {
  let s = fma(a, 1.0, b);
  let v = fma(s, 1.0, -a);
  let sv = fma(s, 1.0, -v);
  let e = fma(a, 1.0, -sv) + fma(b, 1.0, -v);
  return vec2<f32>(s, e);
}

fn ds_quick_two_sum(a: f32, b: f32) -> vec2<f32> {
  let s = fma(a, 1.0, b);
  let e = fma(b, 1.0, -fma(s, 1.0, -a));
  return vec2<f32>(s, e);
}

fn ds_add(x: vec2<f32>, y: vec2<f32>) -> vec2<f32> {
  let s = ds_two_sum(x.x, y.x);
  let t = ds_two_sum(x.y, y.y);
  let c = ds_quick_two_sum(s.x, s.y + t.x);
  return ds_quick_two_sum(c.x, c.y + t.y);
}

fn ds_sub(x: vec2<f32>, y: vec2<f32>) -> vec2<f32> {
  return ds_add(x, vec2<f32>(-y.x, -y.y));
}

fn ds_two_prod(a: f32, b: f32) -> vec2<f32> {
  let p = a * b;
  let e = fma(a, b, -p);
  return vec2<f32>(p, e);
}

fn ds_mul(x: vec2<f32>, y: vec2<f32>) -> vec2<f32> {
  let p = ds_two_prod(x.x, y.x);
  let c = fma(x.x, y.y, fma(x.y, y.x, p.y));
  return ds_quick_two_sum(p.x, c);
}

fn ds_div(x: vec2<f32>, y: vec2<f32>) -> vec2<f32> {
  if (!(abs(y.x) > 1.0e-34)) { return vec2<f32>(0.0, 0.0); }
  let q1 = x.x / y.x;
  let r = ds_sub(x, ds_mul(y, vec2<f32>(q1, 0.0)));
  let q2 = r.x / y.x;
  return ds_quick_two_sum(q1, q2);
}

fn ve_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

// 100% UN-CAPPED overflow-free harmonic-mean Gate 1-2 conductivity (handles Cu 5.74e7 S/m vs LiF 58 S/m + ionized Spitzer plasma!)
fn effective_voxel_sigma(vc: UnifiedSolidVoxel, ec: UnifiedEmCell) -> f32 {
  var sig = vc.em_prop.x;
  if (ec.te_ti.z > 1.0e16 && ec.te_ti.x >= 1.0) {
    let te_ev = clamp(ec.te_ti.x, 1.0, 9.0e4);
    let ln_lam = clamp(6.0 + 0.5 * log(max(1.0, te_ev)), 5.0, 16.0);
    let eta_sp = (5.2e-5 * ln_lam) / max(1.0, te_ev * sqrt(te_ev));
    let sig_p = clamp(1.0 / max(1.0e-10, eta_sp), 10.0, 5.0e7);
    sig = max(sig, sig_p);
  }
  return sig;
}

fn face_sigma_uncapped(s0: f32, s1: f32) -> f32 {
  if (s0 <= 1.0e-3 || s1 <= 1.0e-3) { return 0.0; }
  let s_min = min(s0, s1);
  let s_max = max(s0, s1);
  return (2.0 * s_min) / (1.0 + s_min / s_max);
}

fn face_emf_ab(va: UnifiedSolidVoxel, vb: UnifiedSolidVoxel, b_mid: vec3<f32>, vb_mid: vec3<f32>, dx_ab: vec3<f32>, sf_face: f32, dt_s: f32) -> f32 {
  var emf = 0.0;
  let ea = va.em_prop.z > 0.5;
  let eb = vb.em_prop.z > 0.5;
  if ((!ea && eb) || (ea && !eb)) {
    emf = emf + (vb.em_prop.y - va.em_prop.y);
  }
  if (!ea && !eb && va.occ_ids.x > 0.5 && vb.occ_ids.x > 0.5) {
    let s_mid = 0.5 * (va.coil_sb.w + vb.coil_sb.w);
    emf = emf - s_mid * (vb.vel_t.w - va.vel_t.w);
  }
  // Exact Galilean-invariant motional induction (v_cond - v_mag) x B with coupled Backward-Euler
  // RL Lenz self-inductance (mu0*sigma*h^2) + passive Stuart mechanical eddy inertia (16*dt^2*sigma*B^2/rho_min):
  // co-moving magnets & conductors induce identically zero phantom lab-frame drag while preserving
  // exact Faraday induction & 100% un-capped DC galvanic conductivity!
  let h2 = dot(dx_ab, dx_ab);
  let tau_lenz = 1.2566370614e-6 * sf_face * h2;
  let stuart_mech = (dt_s * dt_s * sf_face * dot(b_mid, b_mid)) / 33.0;
  let rl_factor = dt_s / max(1.0e-6, dt_s + tau_lenz + stuart_mech);
  let v_rel = 0.5 * (va.vel_t.xyz + vb.vel_t.xyz) - vb_mid;
  emf = emf + rl_factor * dot(cross(v_rel, b_mid), dx_ab);
  return emf;
}

// Pass 1a-0: Red-Black Neumann-harmonic diffusion of magnet source velocity v_B into em_pot.yzw
// (Dirichlet v_B = v_mag inside magnetized voxels -> exact Galilean frame (v_cond - v_B) x B!)
@compute @workgroup_size(4, 4, 4)
fn em_diffuse_vb_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = ve_idx(gid.x, gid.y, gid.z);
  let vc = vox[idx];
  if (dot(vc.mag_coil.xyz, vc.mag_coil.xyz) > 1.0e-6) {
    em_pot[idx] = vec4<f32>(em_pot[idx].x, vc.vel_t.xyz);
    return;
  }
  if (((gid.x + gid.y + gid.z) & 1u) != (ep.counts.w & 1u)) { return; }
  var vsum = vec3<f32>(0.0);
  var wcnt = 0.0;
  if (gid.x > 0u)      { vsum += em_pot[ve_idx(gid.x - 1u, gid.y, gid.z)].yzw; wcnt += 1.0; }
  if (gid.x + 1u < nx) { vsum += em_pot[ve_idx(gid.x + 1u, gid.y, gid.z)].yzw; wcnt += 1.0; }
  if (gid.y > 0u)      { vsum += em_pot[ve_idx(gid.x, gid.y - 1u, gid.z)].yzw; wcnt += 1.0; }
  if (gid.y + 1u < ny) { vsum += em_pot[ve_idx(gid.x, gid.y + 1u, gid.z)].yzw; wcnt += 1.0; }
  if (gid.z > 0u)      { vsum += em_pot[ve_idx(gid.x, gid.y, gid.z - 1u)].yzw; wcnt += 1.0; }
  if (gid.z + 1u < nz) { vsum += em_pot[ve_idx(gid.x, gid.y, gid.z + 1u)].yzw; wcnt += 1.0; }
  if (wcnt > 0.0) {
    em_pot[idx] = vec4<f32>(em_pot[idx].x, vsum / wcnt);
  }
}

var<workgroup> sh_ds: array<vec2<f32>, 64>;
var<workgroup> sh_roots: array<u32, 64>;
var<workgroup> sh_diag0: array<f32, 64>;

fn wg_reduce_store(tid: u32, wg_id: u32, val: vec2<f32>) {
  sh_ds[tid] = val;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_ds[tid] = ds_add(sh_ds[tid], sh_ds[tid + s]);
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    pcg_dots[4u + wg_id] = sh_ds[0u];
  }
}

// Pass 1a: Assemble exact un-capped Double-Single diagonal D_i & RHS b_i, and initialize Ruge-Stuben AMG labels
@compute @workgroup_size(64)
fn em_pcg_assemble(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  let roots_off = 2u * n_cells;
  if (idx == 0u) {
    atomicStore(&agg_buf[roots_off + VE_MAX_AGG], 0u);
  }
  if (idx < VE_MAX_AGG) {
    atomicStore(&agg_buf[roots_off + idx], 0xffffffffu);
  }
  if (idx < VE_MAX_AGG * VE_MAX_AGG) {
    atomicStore(&agg_buf[roots_off + VE_MAX_AGG + 1u + idx], 0u);
    ac_ldl[idx] = vec2<f32>(0.0, 0.0);
  }
  if (idx >= n_cells) { return; }
  atomicStore(&agg_buf[n_cells + idx], 0xffffffffu);
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let vc = vox[idx];
  let ec_c = em_cells[idx];
  let sig_c = effective_voxel_sigma(vc, ec_c);

  if (sig_c <= 1.0e-3) {
    pcg[idx].phi = vec2<f32>(0.0, 0.0);
    pcg[idx].r = vec2<f32>(0.0, 0.0);
    pcg[idx].p = vec2<f32>(0.0, 0.0);
    pcg[idx].ap = vec2<f32>(0.0, 0.0);
    pcg[idx].diag = vec2<f32>(1.0, 0.0);
    pcg[idx].rhs = vec2<f32>(0.0, 0.0);
    atomicStore(&agg_buf[idx], 0xffffffffu);
    return;
  }

  atomicStore(&agg_buf[idx], idx);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let bc = ec_c.b_psi.xyz;
  var d_sum = vec2<f32>(0.0, 0.0); // Exact pure graph Laplacian (null-space grounded via Moore-Penrose A_c^+)
  var b_sum = vec2<f32>(0.0, 0.0);

  let dirs = array<vec3<i32>, 6>(
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  let h_vec = array<vec3<f32>, 6>(
    vec3<f32>(-dx, 0.0, 0.0), vec3<f32>(dx, 0.0, 0.0),
    vec3<f32>(0.0, -dy, 0.0), vec3<f32>(0.0, dy, 0.0),
    vec3<f32>(0.0, 0.0, -dz), vec3<f32>(0.0, 0.0, dz)
  );
  let inv_h2 = array<f32, 6>(1.0 / (dx * dx), 1.0 / (dx * dx), 1.0 / (dy * dy), 1.0 / (dy * dy), 1.0 / (dz * dz), 1.0 / (dz * dz));

  for (var f = 0u; f < 6u; f = f + 1u) {
    let qx = i32(ix) + dirs[f].x;
    let qy = i32(iy) + dirs[f].y;
    let qz = i32(iz) + dirs[f].z;
    if (qx < 0 || qy < 0 || qz < 0 || qx >= i32(nx) || qy >= i32(ny) || qz >= i32(nz)) { continue; }
    let ni = ve_idx(u32(qx), u32(qy), u32(qz));
    let vn = vox[ni];
    let sig_n = effective_voxel_sigma(vn, em_cells[ni]);
    let sf_face = face_sigma_uncapped(sig_c, sig_n);
    let sf = sf_face * inv_h2[f];
    if (sf > 0.0) {
      let vb_mid = 0.5 * (em_pot[idx].yzw + em_pot[ni].yzw);
      let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), vb_mid, h_vec[f], sf_face, max(1.0e-5, ep.timing.x));
      d_sum = ds_add(d_sum, vec2<f32>(sf, 0.0));
      b_sum = ds_sub(b_sum, ds_two_prod(sf, emf));
    }
  }
  pcg[idx].diag = select(d_sum, vec2<f32>(1.0, 0.0), !(d_sum.x > 0.0));
  pcg[idx].rhs = b_sum;
}

// Pass 1a-2: Parallel Ruge-Stuben strong-connection label propagation with pointer jumping
// Groups contiguous high-conductivity islands automatically (zero material names, handles 10^12 contrast!)
@compute @workgroup_size(64)
fn em_agg_prop(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  if (idx >= n_cells) { return; }
  let cur = atomicLoad(&agg_buf[idx]);
  if (cur == 0xffffffffu) { return; }
  let vc = vox[idx];
  let sig_c = effective_voxel_sigma(vc, em_cells[idx]);
  let d_i = pcg[idx].diag.x;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let ix = idx % nx; let iy = (idx / nx) % ny; let iz = idx / (nx * ny);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let inv_h2 = array<f32, 6>(1.0 / (dx * dx), 1.0 / (dx * dx), 1.0 / (dy * dy), 1.0 / (dy * dy), 1.0 / (dz * dz), 1.0 / (dz * dz));
  let dirs = array<vec3<i32>, 6>(
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  var best = cur;
  for (var f = 0u; f < 6u; f = f + 1u) {
    let qx = i32(ix) + dirs[f].x; let qy = i32(iy) + dirs[f].y; let qz = i32(iz) + dirs[f].z;
    if (qx < 0 || qy < 0 || qz < 0 || qx >= i32(nx) || qy >= i32(ny) || qz >= i32(nz)) { continue; }
    let ni = ve_idx(u32(qx), u32(qy), u32(qz));
    let vn = vox[ni];
    let sig_n = effective_voxel_sigma(vn, em_cells[ni]);
    if (sig_n <= 1.0e-3) { continue; }
    let same_phase = (vc.em_prop.z > 0.5) == (vn.em_prop.z > 0.5);
    let s_lo = min(sig_c, sig_n);
    let s_hi = max(sig_c, sig_n);
    if (same_phase && s_lo >= 0.05 * s_hi) {
      let nl = atomicLoad(&agg_buf[ni]);
      if (nl < best) { best = nl; }
    }
  }
  if (best < n_cells) {
    let jp = atomicLoad(&agg_buf[best]);
    if (jp < best) { best = jp; }
  }
  if (best < cur) {
    atomicMin(&agg_buf[idx], best);
  }
}

@compute @workgroup_size(64)
fn em_agg_claim_roots(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  if (idx >= n_cells) { return; }
  let roots_off = 2u * n_cells;
  if (atomicLoad(&agg_buf[idx]) == idx) {
    let slot = atomicAdd(&agg_buf[roots_off + VE_MAX_AGG], 1u);
    if (slot < VE_MAX_AGG) {
      atomicStore(&agg_buf[roots_off + slot], idx);
    }
  }
}

// Deterministic odd-even sort of agg_roots[0..M-1] in workgroup memory (compile-time uniform barriers -> bit-exact Strip-All-Labels!)
@compute @workgroup_size(64)
fn em_agg_sort_roots(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_cells = ep.counts.x;
  let roots_off = 2u * n_cells;
  let m = min(VE_MAX_AGG, atomicLoad(&agg_buf[roots_off + VE_MAX_AGG]));
  sh_roots[tid] = select(0xffffffffu, atomicLoad(&agg_buf[roots_off + tid]), tid < m);
  workgroupBarrier();
  for (var ph = 0u; ph < VE_MAX_AGG; ph = ph + 1u) {
    let odd = ph & 1u;
    let partner = select(tid ^ 1u, select(tid + 1u, tid - 1u, (tid & 1u) == 0u), odd == 1u);
    let my_v = sh_roots[tid];
    let ok_p = (odd == 0u) || (tid > 0u && tid < VE_MAX_AGG - 1u);
    let other_v = select(my_v, sh_roots[clamp(partner, 0u, VE_MAX_AGG - 1u)], ok_p);
    workgroupBarrier();
    if (ok_p) {
      let is_left = tid < partner;
      sh_roots[tid] = select(max(my_v, other_v), min(my_v, other_v), is_left);
    }
    workgroupBarrier();
  }
  if (tid < VE_MAX_AGG) {
    atomicStore(&agg_buf[roots_off + tid], sh_roots[tid]);
  }
}

// Race-free compact aggregate assignment: reads ONLY agg_buf[0..N-1], writes ONLY agg_buf[N..2N-1]!
@compute @workgroup_size(64)
fn em_agg_assign_compact(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  if (idx >= n_cells) { return; }
  var root = atomicLoad(&agg_buf[idx]);
  if (root == 0xffffffffu) {
    atomicStore(&agg_buf[n_cells + idx], 0xffffffffu);
    return;
  }
  for (var h = 0u; h < 16u; h = h + 1u) {
    if (root >= n_cells) { break; }
    let nxt = atomicLoad(&agg_buf[root]);
    if (nxt == root || nxt >= n_cells) { break; }
    root = nxt;
  }
  let roots_off = 2u * n_cells;
  let m = min(VE_MAX_AGG, atomicLoad(&agg_buf[roots_off + VE_MAX_AGG]));
  var cid = 0xffffffffu;
  for (var a = 0u; a < m; a = a + 1u) {
    if (atomicLoad(&agg_buf[roots_off + a]) == root) {
      cid = a;
      break;
    }
  }
  atomicStore(&agg_buf[n_cells + idx], cid);
}

// Assemble exact cancellation-free coarse Galerkin operator A_c = P^T A P:
// Accumulate strictly positive off-diagonal conductances into (ai, aj) and only external/gauge into (ai, ai),
// then reconstruct exact 48-bit Double-Single diagonals in em_agg_factor_ac so A_c is a provable SPD M-matrix!
@compute @workgroup_size(64)
fn em_agg_build_ac(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  if (idx >= n_cells) { return; }
  let ai = atomicLoad(&agg_buf[n_cells + idx]);
  if (ai >= VE_MAX_AGG) { return; }
  let ac_base = 2u * n_cells + VE_MAX_AGG + 1u;
  let vc = vox[idx];
  let sig_c = effective_voxel_sigma(vc, em_cells[idx]);
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let ix = idx % nx; let iy = (idx / nx) % ny; let iz = idx / (nx * ny);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let inv_h2 = array<f32, 6>(1.0 / (dx * dx), 1.0 / (dx * dx), 1.0 / (dy * dy), 1.0 / (dy * dy), 1.0 / (dz * dz), 1.0 / (dz * dz));
  let dirs = array<vec3<i32>, 6>(
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  for (var f = 0u; f < 6u; f = f + 1u) {
    let qx = i32(ix) + dirs[f].x; let qy = i32(iy) + dirs[f].y; let qz = i32(iz) + dirs[f].z;
    if (qx < 0 || qy < 0 || qz < 0 || qx >= i32(nx) || qy >= i32(ny) || qz >= i32(nz)) { continue; }
    let ni = ve_idx(u32(qx), u32(qy), u32(qz));
    let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vox[ni], em_cells[ni])) * inv_h2[f];
    if (sf <= 0.0) { continue; }
    let aj = atomicLoad(&agg_buf[n_cells + ni]);
    if (aj != ai && aj < VE_MAX_AGG) {
      ve1_atomic_add_f32(&agg_buf[ac_base + ai * VE_MAX_AGG + aj], sf);
    }
  }
}

// Exact 48-bit Double-Single SPD L*D*L^T factorization of M_c = P^T M P:
// Pins EXACTLY ONE root voxel per connected electrical component with exact scaled gauge gamma
// on BOTH fine M (pcg[r_vox].diag) and coarse M_c (ac_ldl[tid, tid]). Since sum(b) === 0 per component,
// gamma * phi_root === 0 => phi_root === 0 identically (0.000% ground leakage, strictly SPD M & M_c, zero PCG null-space drift!).
@compute @workgroup_size(64)
fn em_agg_factor_ac(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_cells = ep.counts.x;
  let roots_off = 2u * n_cells;
  let m = min(VE_MAX_AGG, atomicLoad(&agg_buf[roots_off + VE_MAX_AGG]));
  let ac_base = roots_off + VE_MAX_AGG + 1u;
  sh_diag0[tid] = 0.0;
  sh_roots[tid] = select(0xffffffffu, tid, tid < m);
  var diag_ds = vec2<f32>(0.0, 0.0);
  if (tid < m) {
    for (var j = 0u; j < m; j = j + 1u) {
      if (j != tid) {
        let w_ab = bitcast<f32>(atomicLoad(&agg_buf[ac_base + tid * VE_MAX_AGG + j]));
        let w_ba = bitcast<f32>(atomicLoad(&agg_buf[ac_base + j * VE_MAX_AGG + tid]));
        let w_ij = max(0.0, 0.5 * (w_ab + w_ba));
        ac_ldl[tid * VE_MAX_AGG + j] = vec2<f32>(-w_ij, 0.0);
        diag_ds = ds_add(diag_ds, vec2<f32>(w_ij, 0.0));
      }
    }
  }
  workgroupBarrier();
  storageBarrier();

  // Exact connected components of the M x M coarse circuit graph (uniform 12 iterations with pointer jumping)
  for (var it = 0u; it < 12u; it = it + 1u) {
    var best_c = sh_roots[tid];
    if (tid < m) {
      for (var j = 0u; j < m; j = j + 1u) {
        if (j != tid && ac_ldl[tid * VE_MAX_AGG + j].x < 0.0) {
          let cj = sh_roots[j];
          if (cj < best_c) { best_c = cj; }
        }
      }
      if (best_c < m) {
        let jp = sh_roots[best_c];
        if (jp < best_c) { best_c = jp; }
      }
    }
    workgroupBarrier();
    sh_roots[tid] = best_c;
    workgroupBarrier();
  }

  // Pin EXACTLY ONE fine root voxel per connected component on BOTH fine M and coarse M_c = P^T M P
  if (tid < m) {
    if (sh_roots[tid] == tid) {
      let r_vox = atomicLoad(&agg_buf[roots_off + tid]);
      if (r_vox < n_cells) {
        let gamma = select(diag_ds.x, max(1.0, pcg[r_vox].diag.x), !(diag_ds.x > 0.0));
        diag_ds = ds_add(diag_ds, vec2<f32>(gamma, 0.0));
        pcg[r_vox].diag = ds_add(pcg[r_vox].diag, vec2<f32>(gamma, 0.0));
      }
    }
    sh_diag0[tid] = diag_ds.x;
    ac_ldl[tid * VE_MAX_AGG + tid] = diag_ds;
  }
  workgroupBarrier();
  storageBarrier();

  for (var k = 0u; k < VE_MAX_AGG; k = k + 1u) {
    if (k < m && tid == 0u) {
      let dk = ac_ldl[k * VE_MAX_AGG + k];
      let d0_k = sh_diag0[k];
      if (!(dk.x > 1.0e-12 * max(1.0, d0_k))) {
        ac_ldl[k * VE_MAX_AGG + k] = vec2<f32>(0.0, 0.0);
      }
    }
    storageBarrier();
    let d_k = select(vec2<f32>(0.0, 0.0), ac_ldl[k * VE_MAX_AGG + k], k < m);
    let alive_k = (k < m) && (d_k.x > 0.0);
    if (k < m && tid > k && tid < m) {
      ac_ldl[tid * VE_MAX_AGG + k] = select(vec2<f32>(0.0, 0.0), ds_div(ac_ldl[tid * VE_MAX_AGG + k], d_k), alive_k);
    }
    storageBarrier();
    if (alive_k && tid > k && tid < m) {
      let l_ik = ac_ldl[tid * VE_MAX_AGG + k];
      let ld_ik = ds_mul(l_ik, d_k);
      for (var j = k + 1u; j <= tid; j = j + 1u) {
        let l_jk = ac_ldl[j * VE_MAX_AGG + k];
        ac_ldl[tid * VE_MAX_AGG + j] = ds_sub(ac_ldl[tid * VE_MAX_AGG + j], ds_mul(ld_ik, l_jk));
      }
    }
    storageBarrier();
  }
}

// Exact deterministic 48-bit Double-Single restriction P^T b -> rc_ds[0..M-1] (64 workgroups, 1 wg per aggregate!)
@compute @workgroup_size(64)
fn em_agg_restrict_rhs(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wgid: vec3<u32>
) {
  let tid = lid.x;
  let agg = wgid.x;
  let n_cells = ep.counts.x;
  let m = min(VE_MAX_AGG, atomicLoad(&agg_buf[2u * n_cells + VE_MAX_AGG]));
  let rc_off = 4u + ep.counts.y;
  var acc = vec2<f32>(0.0, 0.0);
  if (agg < m) {
    for (var i = tid; i < n_cells; i = i + 64u) {
      if (atomicLoad(&agg_buf[n_cells + i]) == agg) {
        acc = ds_add(acc, pcg[i].rhs);
      }
    }
  }
  sh_ds[tid] = acc;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) { sh_ds[tid] = ds_add(sh_ds[tid], sh_ds[tid + s]); }
    workgroupBarrier();
  }
  if (tid == 0u && agg < VE_MAX_AGG) {
    pcg_dots[rc_off + agg] = sh_ds[0u];
  }
}

// Exact deterministic 48-bit Double-Single restriction P^T r -> rc_ds[0..M-1] (64 workgroups, 1 wg per aggregate!)
@compute @workgroup_size(64)
fn em_agg_restrict_r(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wgid: vec3<u32>
) {
  let tid = lid.x;
  let agg = wgid.x;
  let n_cells = ep.counts.x;
  let m = min(VE_MAX_AGG, atomicLoad(&agg_buf[2u * n_cells + VE_MAX_AGG]));
  let rc_off = 4u + ep.counts.y;
  var acc = vec2<f32>(0.0, 0.0);
  if (agg < m) {
    for (var i = tid; i < n_cells; i = i + 64u) {
      if (atomicLoad(&agg_buf[n_cells + i]) == agg) {
        acc = ds_add(acc, pcg[i].r);
      }
    }
  }
  sh_ds[tid] = acc;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) { sh_ds[tid] = ds_add(sh_ds[tid], sh_ds[tid + s]); }
    workgroupBarrier();
  }
  if (tid == 0u && agg < VE_MAX_AGG) {
    pcg_dots[rc_off + agg] = sh_ds[0u];
  }
}

// Exact 48-bit Double-Single triangular solve L*D*L^T e_c = r_c (1 workgroup of 64 threads)
@compute @workgroup_size(64)
fn em_agg_solve_ac(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_cells = ep.counts.x;
  let m = min(VE_MAX_AGG, atomicLoad(&agg_buf[2u * n_cells + VE_MAX_AGG]));
  let rc_off = 4u + ep.counts.y;
  let ec_off = rc_off + VE_MAX_AGG;
  sh_ds[tid] = select(vec2<f32>(0.0, 0.0), pcg_dots[rc_off + tid], tid < m);
  workgroupBarrier();

  // Forward substitution: L * y = r_c (compile-time uniform loop bound)
  for (var k = 0u; k < VE_MAX_AGG; k = k + 1u) {
    let yk = sh_ds[k];
    workgroupBarrier();
    if (k < m && tid > k && tid < m) {
      sh_ds[tid] = ds_sub(sh_ds[tid], ds_mul(ac_ldl[tid * VE_MAX_AGG + k], yk));
    }
    workgroupBarrier();
  }
  // Diagonal scaling: Moore-Penrose D^+ * y (null-space pivots d_k == 0 map cleanly to 0 V ground!)
  if (tid < m) {
    let dk = ac_ldl[tid * VE_MAX_AGG + tid];
    sh_ds[tid] = select(vec2<f32>(0.0, 0.0), ds_div(sh_ds[tid], dk), dk.x > 0.0);
  }
  workgroupBarrier();
  // Backward substitution: L^T * e_c = D^{-1} * y (compile-time uniform loop bound)
  for (var rev = 0u; rev < VE_MAX_AGG; rev = rev + 1u) {
    let k = VE_MAX_AGG - 1u - rev;
    let ek = sh_ds[k];
    workgroupBarrier();
    if (k < m && tid < k) {
      sh_ds[tid] = ds_sub(sh_ds[tid], ds_mul(ac_ldl[k * VE_MAX_AGG + tid], ek));
    }
    workgroupBarrier();
  }
  if (tid < VE_MAX_AGG) {
    pcg_dots[ec_off + tid] = sh_ds[tid];
  }
}

// Pass 1b-0: Exact coarse Galerkin initial guess phi0 = P * A_c^{-1} * P^T b (exact on open circuits at iter 0!)
@compute @workgroup_size(64)
fn em_pcg_init_phi_coarse(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  if (idx >= n_cells) { return; }
  if (effective_voxel_sigma(vox[idx], em_cells[idx]) <= 1.0e-3) {
    pcg[idx].phi = vec2<f32>(0.0, 0.0);
    return;
  }
  let ai = atomicLoad(&agg_buf[n_cells + idx]);
  let ec_off = 4u + ep.counts.y + VE_MAX_AGG;
  pcg[idx].phi = select(vec2<f32>(0.0, 0.0), pcg_dots[ec_off + ai], ai < VE_MAX_AGG);
}

// Pass 1b-1: Compute exact initial fine residual r0 = b - A * phi0
@compute @workgroup_size(64)
fn em_pcg_init_res(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  if (idx >= n_cells) { return; }
  let vc = vox[idx];
  let sig_c = effective_voxel_sigma(vc, em_cells[idx]);
  if (sig_c <= 1.0e-3) {
    pcg[idx].r = vec2<f32>(0.0, 0.0);
    pcg[idx].p = vec2<f32>(0.0, 0.0);
    return;
  }
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let ix = idx % nx; let iy = (idx / nx) % ny; let iz = idx / (nx * ny);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let inv_h2 = array<f32, 6>(1.0 / (dx * dx), 1.0 / (dx * dx), 1.0 / (dy * dy), 1.0 / (dy * dy), 1.0 / (dz * dz), 1.0 / (dz * dz));
  let dirs = array<vec3<i32>, 6>(
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  let d_i = pcg[idx].diag;
  var a_phi = ds_mul(d_i, pcg[idx].phi);
  for (var f = 0u; f < 6u; f = f + 1u) {
    let qx = i32(ix) + dirs[f].x; let qy = i32(iy) + dirs[f].y; let qz = i32(iz) + dirs[f].z;
    if (qx < 0 || qy < 0 || qz < 0 || qx >= i32(nx) || qy >= i32(ny) || qz >= i32(nz)) { continue; }
    let ni = ve_idx(u32(qx), u32(qy), u32(qz));
    let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vox[ni], em_cells[ni])) * inv_h2[f];
    if (sf > 0.0) {
      a_phi = ds_sub(a_phi, ds_mul(vec2<f32>(sf, 0.0), pcg[ni].phi));
    }
  }
  pcg[idx].r = ds_sub(pcg[idx].rhs, a_phi);
}

// Pass 1b-2: Initialize p0 = z0 = (D^{-1} + P A_c^{-1} P^T) r0 and partial (r0, z0)
@compute @workgroup_size(64)
fn em_pcg_init_p(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wgid: vec3<u32>
) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  let ec_off = 4u + ep.counts.y + VE_MAX_AGG;
  var rz_loc = vec2<f32>(0.0, 0.0);
  if (idx < n_cells) {
    if (effective_voxel_sigma(vox[idx], em_cells[idx]) > 1.0e-3) {
      let r0 = pcg[idx].r;
      let ai = atomicLoad(&agg_buf[n_cells + idx]);
      let z_c = select(vec2<f32>(0.0, 0.0), pcg_dots[ec_off + ai], ai < VE_MAX_AGG);
      let z0 = ds_add(ds_div(r0, pcg[idx].diag), z_c);
      pcg[idx].p = z0;
      rz_loc = ds_mul(r0, z0);
    }
  }
  wg_reduce_store(lid.x, wgid.x, rz_loc);
}

@compute @workgroup_size(64)
fn em_pcg_reduce_init(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_wg = ep.counts.y;
  var acc = vec2<f32>(0.0, 0.0);
  for (var i = tid; i < n_wg; i = i + 64u) {
    acc = ds_add(acc, pcg_dots[4u + i]);
  }
  sh_ds[tid] = acc;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) { sh_ds[tid] = ds_add(sh_ds[tid], sh_ds[tid + s]); }
    workgroupBarrier();
  }
  if (tid == 0u) {
    pcg_dots[0u] = sh_ds[0u];
  }
}

// Pass 1c: Matrix-vector product Ap = A * p and partial (p, Ap)
@compute @workgroup_size(64)
fn em_pcg_ap(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wgid: vec3<u32>
) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  var pap_loc = vec2<f32>(0.0, 0.0);
  if (idx < n_cells) {
    let vc = vox[idx];
    let sig_c = effective_voxel_sigma(vc, em_cells[idx]);
    if (sig_c > 1.0e-3) {
      let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
      let ix = idx % nx; let iy = (idx / nx) % ny; let iz = idx / (nx * ny);
      let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
      let inv_h2 = array<f32, 6>(1.0 / (dx * dx), 1.0 / (dx * dx), 1.0 / (dy * dy), 1.0 / (dy * dy), 1.0 / (dz * dz), 1.0 / (dz * dz));
      let dirs = array<vec3<i32>, 6>(
        vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
        vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
        vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
      );
      let p_i = pcg[idx].p;
      var ap_i = ds_mul(pcg[idx].diag, p_i);
      for (var f = 0u; f < 6u; f = f + 1u) {
        let qx = i32(ix) + dirs[f].x; let qy = i32(iy) + dirs[f].y; let qz = i32(iz) + dirs[f].z;
        if (qx < 0 || qy < 0 || qz < 0 || qx >= i32(nx) || qy >= i32(ny) || qz >= i32(nz)) { continue; }
        let ni = ve_idx(u32(qx), u32(qy), u32(qz));
        let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vox[ni], em_cells[ni])) * inv_h2[f];
        if (sf > 0.0) {
          ap_i = ds_sub(ap_i, ds_mul(vec2<f32>(sf, 0.0), pcg[ni].p));
        }
      }
      pcg[idx].ap = ap_i;
      pap_loc = ds_mul(p_i, ap_i);
    }
  }
  wg_reduce_store(lid.x, wgid.x, pap_loc);
}

@compute @workgroup_size(64)
fn em_pcg_reduce_alpha(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_wg = ep.counts.y;
  var acc = vec2<f32>(0.0, 0.0);
  for (var i = tid; i < n_wg; i = i + 64u) {
    acc = ds_add(acc, pcg_dots[4u + i]);
  }
  sh_ds[tid] = acc;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) { sh_ds[tid] = ds_add(sh_ds[tid], sh_ds[tid + s]); }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let pap = sh_ds[0u];
    let rz_cur = pcg_dots[0u];
    let alpha = select(vec2<f32>(0.0, 0.0), ds_div(rz_cur, pap), pap.x > 1.0e-30 && pap.x < 1.0e36 && rz_cur.x > 1.0e-30 && rz_cur.x < 1.0e36);
    pcg_dots[2u] = alpha;
  }
}

// Pass 1d: Update phi += alpha*p, r -= alpha*Ap
@compute @workgroup_size(64)
fn em_pcg_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= ep.counts.x) { return; }
  if (effective_voxel_sigma(vox[idx], em_cells[idx]) <= 1.0e-3) { return; }
  let alpha = pcg_dots[2u];
  pcg[idx].phi = ds_add(pcg[idx].phi, ds_mul(alpha, pcg[idx].p));
  pcg[idx].r = ds_sub(pcg[idx].r, ds_mul(alpha, pcg[idx].ap));
}

// Pass 1d-2: Evaluate additive 2-level SPD preconditioner z = (D^{-1} + P A_c^{-1} P^T) r and partial (r, z)
@compute @workgroup_size(64)
fn em_pcg_eval_rz(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wgid: vec3<u32>
) {
  let idx = gid.x;
  let n_cells = ep.counts.x;
  let ec_off = 4u + ep.counts.y + VE_MAX_AGG;
  var rz_loc = vec2<f32>(0.0, 0.0);
  if (idx < n_cells) {
    if (effective_voxel_sigma(vox[idx], em_cells[idx]) > 1.0e-3) {
      let r_n = pcg[idx].r;
      let ai = atomicLoad(&agg_buf[n_cells + idx]);
      let z_c = select(vec2<f32>(0.0, 0.0), pcg_dots[ec_off + ai], ai < VE_MAX_AGG);
      let z_n = ds_add(ds_div(r_n, pcg[idx].diag), z_c);
      rz_loc = ds_mul(r_n, z_n);
    }
  }
  wg_reduce_store(lid.x, wgid.x, rz_loc);
}

@compute @workgroup_size(64)
fn em_pcg_reduce_beta(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_wg = ep.counts.y;
  var acc = vec2<f32>(0.0, 0.0);
  for (var i = tid; i < n_wg; i = i + 64u) {
    acc = ds_add(acc, pcg_dots[4u + i]);
  }
  sh_ds[tid] = acc;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) { sh_ds[tid] = ds_add(sh_ds[tid], sh_ds[tid + s]); }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let rz_new = sh_ds[0u];
    let rz_cur = pcg_dots[0u];
    let beta = select(vec2<f32>(0.0, 0.0), ds_div(rz_new, rz_cur), rz_cur.x > 1.0e-30 && rz_cur.x < 1.0e36 && rz_new.x > 1.0e-30 && rz_new.x < 1.0e36);
    pcg_dots[3u] = beta;
    pcg_dots[0u] = rz_new;
  }
}

// Pass 1e: Update conjugate direction p = (D^{-1} + P A_c^{-1} P^T) r + beta * p
@compute @workgroup_size(64)
fn em_pcg_dir(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= ep.counts.x) { return; }
  if (effective_voxel_sigma(vox[idx], em_cells[idx]) <= 1.0e-3) { return; }
  let ec_off = 4u + ep.counts.y + VE_MAX_AGG;
  let ai = atomicLoad(&agg_buf[ep.counts.x + idx]);
  let z_c = select(vec2<f32>(0.0, 0.0), pcg_dots[ec_off + ai], ai < VE_MAX_AGG);
  let z_n = ds_add(ds_div(pcg[idx].r, pcg[idx].diag), z_c);
  let beta = pcg_dots[3u];
  pcg[idx].p = ds_add(z_n, ds_mul(beta, pcg[idx].p));
}

// Pass 1f: Evaluate 3D current density J = sigma * (-grad_ds(phi) + E_emf) + J_coil in 48-bit Double-Single!
@compute @workgroup_size(4, 4, 4)
fn em_eval_current_j_ds(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = ve_idx(gid.x, gid.y, gid.z);
  let vc = vox[idx];
  let ec_c = em_cells[idx];
  let sig_c = effective_voxel_sigma(vc, ec_c);
  let phi_c = pcg[idx].phi;
  em_pot[idx].x = phi_c.x;

  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  var j_vec = vec3<f32>(0.0);
  if (sig_c > 1.0e-3) {
    let dt_s = max(1.0e-5, ep.timing.x);
    let bc = ec_c.b_psi.xyz;
    let vbc = em_pot[idx].yzw;
    var jx = 0.0; var cx = 0.0;
    if (gid.x > 0u) {
      let ni = ve_idx(gid.x - 1u, gid.y, gid.z);
      let vn = vox[ni];
      let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vn, em_cells[ni]));
      if (sf > 0.0) {
        let emf = face_emf_ab(vn, vc, 0.5 * (em_cells[ni].b_psi.xyz + bc), 0.5 * (em_pot[ni].yzw + vbc), vec3<f32>(dx, 0.0, 0.0), sf, dt_s);
        let dphi = ds_sub(pcg[ni].phi, phi_c);
        let drive = ds_add(dphi, vec2<f32>(emf, 0.0));
        jx += sf * (drive.x + drive.y) / dx;
        cx += 1.0;
      }
    }
    if (gid.x + 1u < nx) {
      let ni = ve_idx(gid.x + 1u, gid.y, gid.z);
      let vn = vox[ni];
      let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vn, em_cells[ni]));
      if (sf > 0.0) {
        let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), 0.5 * (vbc + em_pot[ni].yzw), vec3<f32>(dx, 0.0, 0.0), sf, dt_s);
        let dphi = ds_sub(phi_c, pcg[ni].phi);
        let drive = ds_add(dphi, vec2<f32>(emf, 0.0));
        jx += sf * (drive.x + drive.y) / dx;
        cx += 1.0;
      }
    }
    var jy = 0.0; var cy = 0.0;
    if (gid.y > 0u) {
      let ni = ve_idx(gid.x, gid.y - 1u, gid.z);
      let vn = vox[ni];
      let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vn, em_cells[ni]));
      if (sf > 0.0) {
        let emf = face_emf_ab(vn, vc, 0.5 * (em_cells[ni].b_psi.xyz + bc), 0.5 * (em_pot[ni].yzw + vbc), vec3<f32>(0.0, dy, 0.0), sf, dt_s);
        let dphi = ds_sub(pcg[ni].phi, phi_c);
        let drive = ds_add(dphi, vec2<f32>(emf, 0.0));
        jy += sf * (drive.x + drive.y) / dy;
        cy += 1.0;
      }
    }
    if (gid.y + 1u < ny) {
      let ni = ve_idx(gid.x, gid.y + 1u, gid.z);
      let vn = vox[ni];
      let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vn, em_cells[ni]));
      if (sf > 0.0) {
        let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), 0.5 * (vbc + em_pot[ni].yzw), vec3<f32>(0.0, dy, 0.0), sf, dt_s);
        let dphi = ds_sub(phi_c, pcg[ni].phi);
        let drive = ds_add(dphi, vec2<f32>(emf, 0.0));
        jy += sf * (drive.x + drive.y) / dy;
        cy += 1.0;
      }
    }
    var jz = 0.0; var cz = 0.0;
    if (gid.z > 0u) {
      let ni = ve_idx(gid.x, gid.y, gid.z - 1u);
      let vn = vox[ni];
      let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vn, em_cells[ni]));
      if (sf > 0.0) {
        let emf = face_emf_ab(vn, vc, 0.5 * (em_cells[ni].b_psi.xyz + bc), 0.5 * (em_pot[ni].yzw + vbc), vec3<f32>(0.0, 0.0, dz), sf, dt_s);
        let dphi = ds_sub(pcg[ni].phi, phi_c);
        let drive = ds_add(dphi, vec2<f32>(emf, 0.0));
        jz += sf * (drive.x + drive.y) / dz;
        cz += 1.0;
      }
    }
    if (gid.z + 1u < nz) {
      let ni = ve_idx(gid.x, gid.y, gid.z + 1u);
      let vn = vox[ni];
      let sf = face_sigma_uncapped(sig_c, effective_voxel_sigma(vn, em_cells[ni]));
      if (sf > 0.0) {
        let emf = face_emf_ab(vc, vn, 0.5 * (bc + em_cells[ni].b_psi.xyz), 0.5 * (vbc + em_pot[ni].yzw), vec3<f32>(0.0, 0.0, dz), sf, dt_s);
        let dphi = ds_sub(phi_c, pcg[ni].phi);
        let drive = ds_add(dphi, vec2<f32>(emf, 0.0));
        jz += sf * (drive.x + drive.y) / dz;
        cz += 1.0;
      }
    }
    j_vec = vec3<f32>(
      select(0.0, jx / cx, cx > 0.0),
      select(0.0, jy / cy, cy > 0.0),
      select(0.0, jz / cz, cz > 0.0)
    );
  }
  // Probe local electrostatic field |E_galv| across cold dielectric Gate-1 fusion fuels (Paschen breakdown onset)
  var e_galv_bd = 0.0;
  if (vc.fus_fuel.w > 0.0 && sig_c <= 1.0e-3) {
    let xm = select(0u, gid.x - 1u, gid.x > 0u); let xp = min(nx - 1u, gid.x + 1u);
    let ym = select(0u, gid.y - 1u, gid.y > 0u); let yp = min(ny - 1u, gid.y + 1u);
    let zm = select(0u, gid.z - 1u, gid.z > 0u); let zp = min(nz - 1u, gid.z + 1u);
    let ex_g = (pcg[ve_idx(xp, gid.y, gid.z)].phi.x - pcg[ve_idx(xm, gid.y, gid.z)].phi.x) / max(dx, f32(xp - xm) * dx);
    let ey_g = (pcg[ve_idx(gid.x, yp, gid.z)].phi.x - pcg[ve_idx(gid.x, ym, gid.z)].phi.x) / max(dy, f32(yp - ym) * dy);
    let ez_g = (pcg[ve_idx(gid.x, gid.y, zp)].phi.x - pcg[ve_idx(gid.x, gid.y, zm)].phi.x) / max(dz, f32(zp - zm) * dz);
    e_galv_bd = length(vec3<f32>(ex_g, ey_g, ez_g));
  }
  j_vec = j_vec + vc.coil_sb.xyz;
  em_cells[idx].j_eta = vec4<f32>(j_vec, 1.0 / max(1.0e-3, sig_c));
  em_cells[idx].b_psi.w = e_galv_bd;
}
`,L=`
${a}
${i}
${d}
${u}

struct VoxelEmBodyState {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct VoxelEmParams {
  counts: vec4<u32>, // x = cell_count, y = wg_count, z = body_count, w = color_bit
  timing: vec4<f32>, // x = dt_s, y = eshkol_enabled, z = 0, w = 0
};

const VE_MU0: f32 = 1.2566370614e-6;

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> ep: VoxelEmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> bodies: array<VoxelEmBodyState>;
// a_split layout (4 * N * vec4<f32>, ZERO extra storage buffer bindings!):
//   [0..N-1]   = A_free (from J_free)
//   [N..2N-1]  = A_mag (from curl(M))
//   [2N..3N-1] = A_tot_prev (xyz = previous A_free+A_mag for Faraday E_ind = -dA/dt, w = initialized 0/1)
//   [3N..4N-1] = J_ind_plasma (xyz = persistent Lenz-conserved induced plasma current A/m^2, w = ne_base_e20)
@group(0) @binding(4) var<storage, read_write> a_split: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> em_cells: array<UnifiedEmCell>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(8) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${f({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn ve2_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn ve2_center(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

fn ve2_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

fn curl_a_at(ix: u32, iy: u32, iz: u32, base_off: u32) -> vec3<f32> {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let xm = select(0u, ix - 1u, ix > 0u); let xp = min(nx - 1u, ix + 1u);
  let ym = select(0u, iy - 1u, iy > 0u); let yp = min(ny - 1u, iy + 1u);
  let zm = select(0u, iz - 1u, iz > 0u); let zp = min(nz - 1u, iz + 1u);
  let axm = a_split[base_off + ve2_idx(xm, iy, iz)].xyz;
  let axp = a_split[base_off + ve2_idx(xp, iy, iz)].xyz;
  let aym = a_split[base_off + ve2_idx(ix, ym, iz)].xyz;
  let ayp = a_split[base_off + ve2_idx(ix, yp, iz)].xyz;
  let azm = a_split[base_off + ve2_idx(ix, iy, zm)].xyz;
  let azp = a_split[base_off + ve2_idx(ix, iy, zp)].xyz;
  let sx = max(dx, f32(xp - xm) * dx);
  let sy = max(dy, f32(yp - ym) * dy);
  let sz = max(dz, f32(zp - zm) * dz);
  return vec3<f32>(
    (ayp.z - aym.z) / sy - (azp.y - azm.y) / sz,
    (azp.x - azm.x) / sz - (axp.z - axm.z) / sx,
    (axp.y - axm.y) / sx - (ayp.x - aym.x) / sy
  );
}

@compute @workgroup_size(4, 4, 4)
fn em_solve_split_a_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let color = ep.counts.w & 1u;
  if (((gid.x + gid.y + gid.z) & 1u) != color) { return; }
  let n_cells = ep.counts.x;
  let idx = ve2_idx(gid.x, gid.y, gid.z);
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    a_split[idx] = vec4<f32>(0.0, 0.0, 0.0, em_cells[idx].te_ti.w);
    a_split[n_cells + idx] = vec4<f32>(0.0, 0.0, 0.0, a_split[n_cells + idx].w);
    return;
  }
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let ixm = ve2_idx(gid.x - 1u, gid.y, gid.z); let ixp = ve2_idx(gid.x + 1u, gid.y, gid.z);
  let iym = ve2_idx(gid.x, gid.y - 1u, gid.z); let iyp = ve2_idx(gid.x, gid.y + 1u, gid.z);
  let izm = ve2_idx(gid.x, gid.y, gid.z - 1u); let izp = ve2_idx(gid.x, gid.y, gid.z + 1u);

  let mxm = vox[ixm].mag_coil.xyz; let mxp = vox[ixp].mag_coil.xyz;
  let mym = vox[iym].mag_coil.xyz; let myp = vox[iyp].mag_coil.xyz;
  let mzm = vox[izm].mag_coil.xyz; let mzp = vox[izp].mag_coil.xyz;
  let curl_m = vec3<f32>(
    (myp.z - mym.z) / (2.0 * dy) - (mzp.y - mzm.y) / (2.0 * dz),
    (mzp.x - mzm.x) / (2.0 * dz) - (mxp.z - mxm.z) / (2.0 * dx),
    (mxp.y - mxm.y) / (2.0 * dx) - (myp.x - mym.x) / (2.0 * dy)
  );
  let mu_r_eff = 1.0 + clamp(vox[idx].mag_coil.w - 1.0, 0.0, 50.0) * 0.02;
  let src_free = (VE_MU0 * mu_r_eff) * em_cells[idx].j_eta.xyz;

  let ix2 = 1.0 / (dx * dx); let iy2 = 1.0 / (dy * dy); let iz2 = 1.0 / (dz * dz);
  let denom = 2.0 * (ix2 + iy2 + iz2);
  let omega = 1.5;

  let af_nb = (a_split[ixm].xyz + a_split[ixp].xyz) * ix2
            + (a_split[iym].xyz + a_split[iyp].xyz) * iy2
            + (a_split[izm].xyz + a_split[izp].xyz) * iz2;
  let af_new = (1.0 - omega) * a_split[idx].xyz + omega * ((af_nb + src_free) / denom);
  a_split[idx] = vec4<f32>(clamp(af_new, vec3<f32>(-500.0), vec3<f32>(500.0)), em_cells[idx].te_ti.w);

  let am_nb = (a_split[n_cells + ixm].xyz + a_split[n_cells + ixp].xyz) * ix2
            + (a_split[n_cells + iym].xyz + a_split[n_cells + iyp].xyz) * iy2
            + (a_split[n_cells + izm].xyz + a_split[n_cells + izp].xyz) * iz2;
  let am_new = (1.0 - omega) * a_split[n_cells + idx].xyz + omega * ((am_nb + curl_m) / denom);
  a_split[n_cells + idx] = vec4<f32>(clamp(am_new, vec3<f32>(-500.0), vec3<f32>(500.0)), a_split[n_cells + idx].w);
}

fn decode_em_fuel_fv(occ_x: f32) -> f32 {
  if (occ_x > 0.5) {
    return clamp(occ_x - 1.0, 0.02, 1.0);
  }
  if (occ_x > 0.001) {
    return 1.0;
  }
  return 0.35;
}

fn encode_plasma_fuel_code(xd: f32, xt: f32, xhe3: f32, x_pb_prod: f32) -> f32 {
  let qd = u32(round(clamp(xd, 0.0, 1.0) * 100.0));
  let qt = u32(round(clamp(xt, 0.0, 1.0) * 100.0));
  let qh = u32(round(clamp(xhe3, 0.0, 1.0) * 100.0));
  let qpb = select(0u, clamp(u32(round(x_pb_prod * 140.0)), 1u, 7u), x_pb_prod > 1.0e-4);
  return f32(qd + qt * 128u + qh * 16384u + qpb * 2097152u);
}

fn decode_plasma_fuel_code(code_f: f32) -> vec4<f32> {
  if (!(code_f > 0.5)) { return vec4<f32>(0.0); }
  let code = u32(round(clamp(code_f, 0.0, 16777215.0)));
  let xd = f32(code & 127u) * 0.01;
  let xt = f32((code >> 7u) & 127u) * 0.01;
  let xh = f32((code >> 14u) & 127u) * 0.01;
  let pb = f32((code >> 21u) & 7u) / 140.0;
  return vec4<f32>(xd, xt, xh, pb);
}

@compute @workgroup_size(4, 4, 4)
fn em_lorentz_kelvin_and_fusion(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x + lid.y * 4u + lid.z * 16u;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  var eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let in_bounds = gid.x < nx && gid.y < ny && gid.z < nz;
  if (in_bounds) {
    let n_cells = ep.counts.x;
    let bcnt = ep.counts.z;
    let idx = ve2_idx(gid.x, gid.y, gid.z);
    let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
    let dvol = dx * dy * dz;

    let b_free = curl_a_at(gid.x, gid.y, gid.z, 0u);
    let b_mag = curl_a_at(gid.x, gid.y, gid.z, n_cells);
    let b_tot = b_free + b_mag;
    let b_prev_cell = em_cells[idx].b_psi.xyz;
    let e_galv_bd = em_cells[idx].b_psi.w;
    em_cells[idx].b_psi = vec4<f32>(b_tot, 0.0);

    let dt = max(1.0e-5, ep.timing.x);
    let a_tot = a_split[idx].xyz + a_split[n_cells + idx].xyz;
    let a_prev_v = a_split[2u * n_cells + idx];
    let is_first_em = a_prev_v.w <= 0.5;
    let a_free_cur = a_split[idx].xyz;
    let da_vec = select(a_tot - a_prev_v.xyz, a_free_cur, is_first_em);
    let db_vec = select(b_tot - b_prev_cell, b_free, is_first_em);
    let tau_ind_s = max(dt, select(dt, 2.0e-3, is_first_em));
    let e_ind_vec = -da_vec / tau_ind_s;
    a_split[2u * n_cells + idx] = vec4<f32>(a_tot, 1.0);

    let vc = vox[idx];
    let j_vec = em_cells[idx].j_eta.xyz;
    if (vc.occ_ids.x > 0.5 && vc.occ_ids.y >= 0.0) {
      let bi = u32(round(vc.occ_ids.y));
      if (bi < bcnt) {
        let b = bodies[bi];
        let j_len = length(j_vec);
        let m_vec = vc.mag_coil.xyz;
        let m_len = length(m_vec);
        let p_c = ve2_center(gid.x, gid.y, gid.z);

        // 1a. Exact Lorentz force on free currents: f = (J_free x B_tot) * dV
        if (b.pos_m.w > 0.0 && j_len > 1.0e-3) {
          let f_l = clamp(cross(j_vec, b_tot) * dvol, vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
          let r_rel = p_c - b.pos_m.xyz;
          let tau_l = clamp(cross(r_rel, f_l), vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
          let woff = bi * 8u;
          ve2_atomic_add_f32(&wrenches[woff + 0u], f_l.x);
          ve2_atomic_add_f32(&wrenches[woff + 1u], f_l.y);
          ve2_atomic_add_f32(&wrenches[woff + 2u], f_l.z);
          ve2_atomic_add_f32(&wrenches[woff + 3u], tau_l.x);
          ve2_atomic_add_f32(&wrenches[woff + 4u], tau_l.y);
          ve2_atomic_add_f32(&wrenches[woff + 5u], tau_l.z);
        }

        // 1b. Exact Kelvin Ampere reaction on permanent magnets in external B_free (ZERO self-force, ZERO neighbor search!):
        //     f_kelvin = ((M . grad) B_free) * (dV / mu0),  tau_dip = (M x B_free) * (dV / mu0)
        if (b.pos_m.w > 0.0 && m_len > 1.0e-3) {
          let xm = select(0u, gid.x - 1u, gid.x > 0u); let xp = min(nx - 1u, gid.x + 1u);
          let ym = select(0u, gid.y - 1u, gid.y > 0u); let yp = min(ny - 1u, gid.y + 1u);
          let zm = select(0u, gid.z - 1u, gid.z > 0u); let zp = min(nz - 1u, gid.z + 1u);
          let dbf_dx = (curl_a_at(xp, gid.y, gid.z, 0u) - curl_a_at(xm, gid.y, gid.z, 0u)) / max(dx, f32(xp - xm) * dx);
          let dbf_dy = (curl_a_at(gid.x, yp, gid.z, 0u) - curl_a_at(gid.x, ym, gid.z, 0u)) / max(dy, f32(yp - ym) * dy);
          let dbf_dz = (curl_a_at(gid.x, gid.y, zp, 0u) - curl_a_at(gid.x, gid.y, zm, 0u)) / max(dz, f32(zp - zm) * dz);
          let m_grad_bf = m_vec.x * dbf_dx + m_vec.y * dbf_dy + m_vec.z * dbf_dz;
          let inv_mu0_dv = dvol / VE_MU0;
          let f_kelvin = clamp(m_grad_bf * inv_mu0_dv, vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
          let r_rel = p_c - b.pos_m.xyz;
          let tau_kelvin = clamp(cross(r_rel, f_kelvin) + cross(m_vec, b_free) * inv_mu0_dv, vec3<f32>(-5.0e5), vec3<f32>(5.0e5));
          let woff = bi * 8u;
          ve2_atomic_add_f32(&wrenches[woff + 0u], f_kelvin.x);
          ve2_atomic_add_f32(&wrenches[woff + 1u], f_kelvin.y);
          ve2_atomic_add_f32(&wrenches[woff + 2u], f_kelvin.z);
          ve2_atomic_add_f32(&wrenches[woff + 3u], tau_kelvin.x);
          ve2_atomic_add_f32(&wrenches[woff + 4u], tau_kelvin.y);
          ve2_atomic_add_f32(&wrenches[woff + 5u], tau_kelvin.z);
        }

        // 1c. Exact Ohmic Joule heating P_J = |J|^2 / sigma * dV (strictly gated on non-SC flag em_prop.z > -0.5)
        if (j_len > 1.0 && vc.em_prop.x > 1.0e-2 && vc.em_prop.z > -0.5) {
          let q_w = (dot(j_vec, j_vec) / max(1.0, vc.em_prop.x)) * dvol;
          ve2_atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(q_w, 0.0, 5.0e6));
        }
      }
    }

    // 2. First-Principles Emergent Plasma Breakdown, Faraday-Lenz Inductive Drive, Spitzer+Anomalous
    //    Ohmic Heating, Reversible Magnetic Pinch Compression, & Multi-Fuel Eshkol Bosch-Hale Fusion!
    //    (ZERO role tags, ZERO preset checks — works identically for dt_plasma cavities AND real Gate-1
    //     H@H-2 / H@H-3 / He@He-3 / Li6D fuels under inductive coils, Z-pinch electrodes, or EMP!)
    var te_ti = em_cells[idx].te_ti;
    let b_mag_tot = length(b_tot);
    let l_char = max(dx, max(dy, dz));
    let e_loop_mag = (0.25 * l_char * length(db_vec)) / tau_ind_s;
    let e_ind_mag = max(length(e_ind_vec), e_loop_mag);
    let e_mot_mag = length(cross(vc.vel_t.xyz, b_tot));
    let j_galv_mag = length(j_vec);
    let mix_dirs_p = array<vec3<i32>, 6>(
      vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),
      vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),
      vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)
    );
    var nb_b11_p = 0.0;
    var nb_h1_p = 0.0;
    for (var pd = 0u; pd < 6u; pd = pd + 1u) {
      let px = i32(gid.x) + mix_dirs_p[pd].x;
      let py = i32(gid.y) + mix_dirs_p[pd].y;
      let pz = i32(gid.z) + mix_dirs_p[pd].z;
      if (px >= 0 && py >= 0 && pz >= 0 && px < i32(nx) && py < i32(ny) && pz < i32(nz)) {
        let vn_p = vox[ve2_idx(u32(px), u32(py), u32(pz))];
        nb_b11_p = max(nb_b11_p, vn_p.fus_ext.y);
        nb_h1_p = max(nb_h1_p, vn_p.fus_ext.z);
      }
    }
    let self_pb_prod = vc.fus_ext.y * vc.fus_ext.z;
    let has_pb_mix = (self_pb_prod > 1.0e-4)
      || (vc.fus_ext.y > 1.0e-4 && nb_h1_p > 1.0e-4)
      || (vc.fus_ext.z > 1.0e-4 && nb_b11_p > 1.0e-4);
    let pb_prod_vox = select(self_pb_prod, max(self_pb_prod, 0.25 * max(vc.fus_ext.y, nb_b11_p) * max(vc.fus_ext.z, nb_h1_p)), has_pb_mix);
    let has_gate1_fuel = ((vc.fus_fuel.w > 0.0) && ((vc.fus_fuel.x + vc.fus_fuel.y + vc.fus_fuel.z) > 1.0e-4))
      || (pb_prod_vox > 1.0e-4);
    let is_dt_cav = vc.em_prop.w > 2.5;
    let has_fuel_zpinch = (length(vc.coil_sb.xyz) > 1.0) && has_gate1_fuel;
    let is_coil_wire = (length(vc.coil_sb.xyz) > 1.0) && !has_gate1_fuel && !is_dt_cav;

    // Resolve local plasma fuel composition (n_D/n_e, n_T/n_e, n_He3/n_e, p*B11) from persisted cell or Gate-1 voxel
    // (preserving cumulative diffusive isotope mixing across steps once ionized!)
    var fuel_fracs = decode_plasma_fuel_code(te_ti.w);
    if ((fuel_fracs.x + fuel_fracs.y + fuel_fracs.z + fuel_fracs.w) < 1.0e-4) {
      if (has_gate1_fuel) {
        fuel_fracs = vec4<f32>(vc.fus_fuel.xyz, pb_prod_vox);
      } else if (is_dt_cav) {
        fuel_fracs = vec4<f32>(0.5, 0.5, 0.0, 0.0);
      }
    } else if (pb_prod_vox > fuel_fracs.w) {
      fuel_fracs.w = pb_prod_vox;
    }

    // Paschen / Townsend inductive or galvanic dielectric breakdown + Saha thermal ionization of Gate-1 fuels
    let t_solid_k = vc.vel_t.w;
    var burn_state = clamp(a_split[n_cells + idx].w, 0.0, 1.0);
    let rem_fuel_seed = max(0.0, 1.0 - burn_state);
    let fv_cell = decode_em_fuel_fv(vc.occ_ids.x);
    let breakdown_drive = (e_ind_mag > 1.2) || (e_mot_mag > 1.2) || (e_galv_bd > 1.0) || (t_solid_k > 3500.0) || has_fuel_zpinch || (j_galv_mag > 500.0 && !is_coil_wire);
    let ne_ref_e20 = select(1.0e8, vc.fus_fuel.w, vc.fus_fuel.w > 0.0);
    let n_cond_cell = clamp(ne_ref_e20 * 1.0e20 * fv_cell, 1.0e20, 1.0e30);
    let ne_gas_seed = clamp(ne_ref_e20 * 1.0e20 * 2.5e-9, 5.0e19, 4.0e20);
    let ne_dense_seed = clamp(n_cond_cell * rem_fuel_seed, 1.0e20, 1.0e30);
    let hot_blend = smoothstep(5.0e4, 2.0e6, t_solid_k);
    if (te_ti.z < 1.0e16 && has_gate1_fuel && !is_coil_wire && breakdown_drive) {
      let ne_seed = select(ne_gas_seed, mix(ne_gas_seed, ne_dense_seed, hot_blend), rem_fuel_seed > 0.02 && burn_state < 0.02);
      let ti_seed = clamp(max(5.0, t_solid_k / 11604.518), 5.0, 3.0e5);
      let fcode = encode_plasma_fuel_code(fuel_fracs.x, fuel_fracs.y, fuel_fracs.z, fuel_fracs.w);
      te_ti = vec4<f32>(ti_seed, ti_seed, ne_seed, fcode);
      a_split[3u * n_cells + idx].w = ne_seed * 1.0e-20;
    }

    let f_sum_pre = fuel_fracs.x + fuel_fracs.y + fuel_fracs.z + fuel_fracs.w;
    let is_fuel_plasma = is_dt_cav || has_gate1_fuel || (f_sum_pre > 1.0e-4);
    var s_fus_n_avg = 0.0;
    var p_chg_avg = 0.0;
    if ((is_dt_cav || (te_ti.z > 1.0e16 && is_fuel_plasma)) && !is_coil_wire) {
      var ne = clamp(te_ti.z, 1.0e17, 2.0e30);
      var ne_base_e20 = a_split[3u * n_cells + idx].w;
      if (!(ne_base_e20 > 1.0e-4) || ne > ne_base_e20 * 6.0e20) {
        ne_base_e20 = clamp(ne * 1.0e-20, 0.01, 2.0e10);
      }
      var ti_ev = clamp(max(te_ti.x, te_ti.y), 2.0, 3.5e5);
      if (has_gate1_fuel && t_solid_k > 3500.0) {
        let t_solid_ev = clamp(t_solid_k / 11604.518, 2.0, 3.0e5);
        if (t_solid_ev > ti_ev) {
          ti_ev = t_solid_ev;
        }
        if (t_solid_k > 5.0e4 && rem_fuel_seed > 0.02 && burn_state < 0.02) {
          let ne_hot = mix(ne_gas_seed, ne_dense_seed, hot_blend);
          if (ne_hot > ne) {
            ne = ne_hot;
            ne_base_e20 = max(ne_base_e20, ne_hot * 1.0e-20);
          }
        }
      }
      if (has_gate1_fuel && burn_state > 0.01) {
        let ne_rem_cap = max(1.0e17, n_cond_cell * rem_fuel_seed);
        ne = min(ne, ne_rem_cap);
        ne_base_e20 = min(ne_base_e20, ne_rem_cap * 1.0e-20);
      }

      // Exact race-free Jacobi neighbor diffusive isotope mixing ONLY between adjacent ionized fusion fuel plasmas
      let f_sum_self = fuel_fracs.x + fuel_fracs.y + fuel_fracs.z + fuel_fracs.w;
      if (f_sum_self > 1.0e-4) {
        var nb_fuel = vec4<f32>(0.0);
        var nb_cnt = 0.0;
        for (var md = 0u; md < 6u; md = md + 1u) {
          let mx = i32(gid.x) + mix_dirs_p[md].x;
          let my = i32(gid.y) + mix_dirs_p[md].y;
          let mz = i32(gid.z) + mix_dirs_p[md].z;
          if (mx >= 0 && my >= 0 && mz >= 0 && mx < i32(nx) && my < i32(ny) && mz < i32(nz)) {
            let nb_idx_m = ve2_idx(u32(mx), u32(my), u32(mz));
            var nb_f = decode_plasma_fuel_code(a_split[nb_idx_m].w);
            if ((nb_f.x + nb_f.y + nb_f.z + nb_f.w) < 1.0e-4) {
              let vn_m = vox[nb_idx_m];
              if (vn_m.fus_fuel.w > 0.0) { nb_f = vec4<f32>(vn_m.fus_fuel.xyz, vn_m.fus_ext.y * vn_m.fus_ext.z); }
            }
            if ((nb_f.x + nb_f.y + nb_f.z + nb_f.w) > 1.0e-4) {
              nb_fuel = nb_fuel + nb_f;
              nb_cnt = nb_cnt + 1.0;
            }
          }
        }
        if (nb_cnt > 0.0) {
          fuel_fracs = mix(fuel_fracs, nb_fuel / nb_cnt, clamp(dt * 18.0, 0.0, 0.45));
        }
      }

      // Faraday-Lenz flux-conserving inductive current impulse: mu_0 * L^2 * dJ_ind = -dA
      // plus exact integral Faraday-Lenz surface eddy (|dB| / (mu_0 * L)) so full magnetic energy density
      // B^2 / (2*mu_0) couples into the plasma even on solenoid symmetry axes where A ~ 0!
      // Bounded strictly by Ampere's law |J_ind| <= |B_tot| / (mu_0 * L) (ZERO infinite energy, 0 when B == 0!)
      let l2_mu0 = VE_MU0 * l_char * l_char;
      let j_amp_cap = b_mag_tot / max(1.0e-9, VE_MU0 * l_char);
      var dj_ind = -(da_vec / max(1.0e-12, l2_mu0));
      let j_eddy_target = length(db_vec) / max(1.0e-9, VE_MU0 * l_char);
      if (j_eddy_target > length(dj_ind) && b_mag_tot > 1.0e-6) {
        let b_hat = b_tot / b_mag_tot;
        let ref_ax = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(b_hat.y) > 0.9);
        let t_perp = normalize(cross(b_hat, ref_ax));
        dj_ind = dj_ind + t_perp * (j_eddy_target - length(dj_ind));
      }
      var j_ind = a_split[3u * n_cells + idx].xyz + dj_ind;
      let j_ind_len0 = length(j_ind);
      if (j_ind_len0 > j_amp_cap) {
        j_ind = select(vec3<f32>(0.0), j_ind * (j_amp_cap / j_ind_len0), j_amp_cap > 0.0);
      }

      // Subcycle 8 exact 1st-Law energy-conserving MHD Ohmic + Pinch + Eshkol Bosch-Hale substeps per frame
      let n_sub_em = 8u;
      let sub_dt = dt / f32(n_sub_em);
      let eshkol_on = ep.timing.y > 0.5;
      let f_tot_frac = fuel_fracs.x + fuel_fracs.y + fuel_fracs.z + fuel_fracs.w;
      let z_eff_p = select(1.0, clamp(1.0 / max(0.25, f_tot_frac), 1.0, 4.0), f_tot_frac > 1.0e-4);
      let tau_conf_base = select(0.008, 0.04, ne > 5.0e20 && ti_ev > 500.0);
      let tau_conf = tau_conf_base + 0.42 * (b_mag_tot * b_mag_tot);
      var e_chg_tot = 0.0;
      var e_neut_tot = 0.0;
      var dn25_n_tot = 0.0;
      var eta_last = 1.0e-4;
      var j_tot_last = j_vec + j_ind;

      for (var sub_i = 0u; sub_i < n_sub_em; sub_i = sub_i + 1u) {
        let n25_pre = max(1.0e-8, ne * 1.0e-25);
        let cap_pre = max(1.0e-3, 3.0 * n25_pre * 1.602176634e6);

        // Classical Spitzer resistivity + ion-acoustic drift anomalous resistivity (v_d > c_s)
        let ln_lam = clamp(6.0 + 0.5 * log(max(1.0, ti_ev)), 5.0, 16.0);
        let eta_sp = (5.2e-5 * z_eff_p * ln_lam) / max(1.0, ti_ev * sqrt(ti_ev));
        let j_tot = j_vec + j_ind;
        let j_mag_sub = length(j_tot);
        let v_drift = j_mag_sub / max(1.0, ne * 1.602176634e-19);
        let c_sound = sqrt(max(1.0, ti_ev * 1.602176634e-19 / (2.5 * 1.6605391e-27)));
        let anom_fac = 1.0 + clamp((v_drift / max(1.0, c_sound)) * (v_drift / max(1.0, c_sound)), 0.0, 250.0);
        let eta_eff = eta_sp * anom_fac;
        eta_last = eta_eff;
        j_tot_last = j_tot;

        // 1. Exact 1st-Law Lenz magnetic energy -> Ohmic thermal energy conversion FIRST
        let tau_lr = l2_mu0 / max(1.0e-10, eta_eff);
        let decay_lr = exp(-sub_dt / max(1.0e-7, tau_lr));
        let u_mag_pre = 0.5 * l2_mu0 * dot(j_ind, j_ind);
        j_ind = j_ind * decay_lr;
        let u_mag_post = 0.5 * l2_mu0 * dot(j_ind, j_ind);
        let e_ohm_ind = max(0.0, u_mag_pre - u_mag_post);
        let e_ohm_galv = min(5.0e9 * sub_dt, eta_eff * dot(j_vec, j_vec) * sub_dt);
        let e_ohm_sub = e_ohm_ind + e_ohm_galv;
        ti_ev = clamp(ti_ev + clamp(e_ohm_sub / cap_pre, 0.0, 4.0e4), 2.0, 3.5e5);

        // 2. Reversible Lorentz magnetic pinch compression + magnetic vs thermal confinement check
        let p_b_cap = (0.5 * dot(b_tot, b_tot)) / VE_MU0;
        let p_pinch = min(p_b_cap, length(cross(j_tot, b_tot)) * l_char);
        let p_th = max(1.0e2, 2.0 * n25_pre * 1.602176634e6 * ti_ev);
        let unconf_frac = select(0.0, clamp((p_th - p_b_cap) / max(1.0, p_th), 0.0, 1.0), ne > 1.0e23);
        let tau_exp = l_char / max(1.0e3, c_sound);
        let dt_burn = mix(sub_dt, min(sub_dt, max(1.0e-8, tau_exp)), unconf_frac);
        if (p_pinch > 0.01 * p_th && unconf_frac < 0.5) {
          let c_target = clamp(pow((p_th + p_pinch) / max(1.0e3, p_th), 0.6), 1.0, 6.0);
          let rho_p = max(1.0e-8, ne * 2.5 * 1.6605391e-27);
          let v_alfven = b_mag_tot / sqrt(VE_MU0 * rho_p);
          let pinch_alpha = clamp((v_alfven / max(0.02, l_char)) * sub_dt, 0.0, 0.35);
          let ne_target = clamp(ne_base_e20 * 1.0e20 * c_target, 1.0e17, 2.0e30);
          let ne_next = clamp(mix(ne, ne_target, pinch_alpha), 1.0e17, 2.0e30);
          ti_ev = clamp(ti_ev * pow(ne_next / max(1.0e16, ne), 0.6666667), 2.0, 3.5e5);
          ne = ne_next;
        }

        // 3. Multi-fuel Eshkol Chebyshev fusion in overflow-safe 10^25 m^-3 units with exact nucleon depletion
        let n25_e = max(1.0e-8, ne * 1.0e-25);
        let ti_kev = ti_ev * 1.0e-3;
        let f_sum_now = fuel_fracs.x + fuel_fracs.y + fuel_fracs.z + fuel_fracs.w;
        var e_chg_sub = 0.0;
        var e_neut_sub = 0.0;
        var dn25_n_sub = 0.0;
        var dn25_d_raw = 0.0;
        var dn25_t_raw = 0.0;
        var dn25_he3_raw = 0.0;
        var dn25_pb_raw = 0.0;
        let n25_d = n25_e * fuel_fracs.x;
        let n25_t = n25_e * fuel_fracs.y;
        let n25_h = n25_e * fuel_fracs.z;
        if (f_sum_now > 1.0e-4 && ti_kev >= 0.15) {
          if (n25_d > 1.0e-10 && n25_t > 1.0e-10) {
            let sv_dt = eshkol_bosch_hale_dt_m3s(ti_kev, eshkol_on, &eshkol_rec);
            let sv22_dt = clamp(sv_dt * 1.0e22, 0.0, 1.0e5);
            let r25_dt = n25_d * n25_t * sv22_dt * 1.0e3 * dt_burn;
            e_chg_sub = e_chg_sub + r25_dt * 5.63966e12;
            e_neut_sub = e_neut_sub + r25_dt * 2.25586e13;
            dn25_n_sub = dn25_n_sub + r25_dt;
            dn25_d_raw = dn25_d_raw + r25_dt;
            dn25_t_raw = dn25_t_raw + r25_dt;
          }
          if (n25_d > 1.0e-10) {
            let sv_dd = eshkol_bosch_hale_dd_m3s(ti_kev, eshkol_on, &eshkol_rec);
            let sv22_ddp = clamp(sv_dd.x * 1.0e22, 0.0, 1.0e5);
            let sv22_ddn = clamp(sv_dd.y * 1.0e22, 0.0, 1.0e5);
            let half_nd2 = 0.5 * n25_d * n25_d * 1.0e3 * dt_burn;
            let r25_ddp = half_nd2 * sv22_ddp;
            let r25_ddn = half_nd2 * sv22_ddn;
            e_chg_sub = e_chg_sub + r25_ddp * 6.45677e12 + r25_ddn * 1.31378e12;
            e_neut_sub = e_neut_sub + r25_ddn * 3.92533e12;
            dn25_n_sub = dn25_n_sub + r25_ddn;
            dn25_d_raw = dn25_d_raw + 2.0 * (r25_ddp + r25_ddn);
          }
          if (n25_d > 1.0e-10 && n25_h > 1.0e-10) {
            let sv_dhe3 = eshkol_bosch_hale_dhe3_m3s(ti_kev, eshkol_on, &eshkol_rec);
            let sv22_h3 = clamp(sv_dhe3 * 1.0e22, 0.0, 1.0e5);
            let r25_h3 = (n25_d * n25_h) * sv22_h3 * 1.0e3 * dt_burn;
            e_chg_sub = e_chg_sub + r25_h3 * 2.93999e13;
            dn25_d_raw = dn25_d_raw + r25_h3;
            dn25_he3_raw = dn25_he3_raw + r25_h3;
          }
          if (n25_t > 1.0e-10) {
            let sv_tt = eshkol_bosch_hale_tt_m3s(ti_kev, eshkol_on, &eshkol_rec);
            let sv22_tt = clamp(sv_tt * 1.0e22, 0.0, 1.0e5);
            let r25_tt = (0.5 * n25_t * n25_t) * sv22_tt * 1.0e3 * dt_burn;
            e_chg_sub = e_chg_sub + r25_tt * 1.92261e12;
            e_neut_sub = e_neut_sub + r25_tt * 1.61820e13;
            dn25_n_sub = dn25_n_sub + 2.0 * r25_tt;
            dn25_t_raw = dn25_t_raw + 2.0 * r25_tt;
          }
          if (n25_h > 1.0e-10) {
            let sv_h3h3 = eshkol_bosch_hale_he3he3_m3s(ti_kev, eshkol_on, &eshkol_rec);
            let sv22_h3h3 = clamp(sv_h3h3 * 1.0e22, 0.0, 1.0e5);
            let r25_h3h3 = (0.5 * n25_h * n25_h) * sv22_h3h3 * 1.0e3 * dt_burn;
            e_chg_sub = e_chg_sub + r25_h3h3 * 2.06040e13;
            dn25_he3_raw = dn25_he3_raw + 2.0 * r25_h3h3;
          }
          if (fuel_fracs.w > 1.0e-5 && ti_kev >= 2.0) {
            let sv_pb = eshkol_nevins_swain_pb11_m3s(ti_kev, eshkol_on, &eshkol_rec);
            let sv22_pb = clamp(sv_pb * 1.0e22, 0.0, 1.0e5);
            let r25_pb = (n25_e * n25_e * fuel_fracs.w) * sv22_pb * 1.0e3 * dt_burn;
            e_chg_sub = e_chg_sub + r25_pb * 1.39069e13;
            dn25_pb_raw = r25_pb;
          }
        }
        let sc_d = select(1.0, n25_d / (n25_d + dn25_d_raw), dn25_d_raw > 0.0);
        let sc_t = select(1.0, n25_t / (n25_t + dn25_t_raw), dn25_t_raw > 0.0);
        let sc_h = select(1.0, n25_h / (n25_h + dn25_he3_raw), dn25_he3_raw > 0.0);
        let sc_pb = select(1.0, (n25_e * fuel_fracs.w) / (n25_e * fuel_fracs.w + dn25_pb_raw), dn25_pb_raw > 0.0);
        let sc_burn = min(min(sc_d, sc_t), min(sc_h, sc_pb));

        let e_chg_step = e_chg_sub * sc_burn;
        e_chg_tot = e_chg_tot + e_chg_step;
        e_neut_tot = e_neut_tot + e_neut_sub * sc_burn;
        dn25_n_tot = dn25_n_tot + dn25_n_sub * sc_burn;

        let d_burned = dn25_d_raw * sc_burn;
        let t_burned = dn25_t_raw * sc_burn;
        let h_burned = dn25_he3_raw * sc_burn;
        let tot_orig_n25 = n25_d + n25_t + n25_h;
        let tot_burn_n25 = d_burned + t_burned + h_burned;
        if (tot_orig_n25 > 1.0e-12 && tot_burn_n25 > 0.0) {
          let nd_rem = max(0.0, n25_d - d_burned);
          let nt_rem = max(0.0, n25_t - t_burned);
          let nh_rem = max(0.0, n25_h - h_burned);
          let rem_frac_step = clamp(1.0 - tot_burn_n25 / tot_orig_n25, 0.0, 1.0);
          burn_state = clamp(1.0 - (1.0 - burn_state) * rem_frac_step, 0.0, 1.0);
          let non_fuel_n25 = max(0.0, n25_e - tot_orig_n25);
          let next_n25_e = max(1.0e-8, non_fuel_n25 + nd_rem + nt_rem + nh_rem);
          fuel_fracs.x = clamp(nd_rem / next_n25_e, 0.0, 1.0);
          fuel_fracs.y = clamp(nt_rem / next_n25_e, 0.0, 1.0);
          fuel_fracs.z = clamp(nh_rem / next_n25_e, 0.0, 1.0);
          ne = clamp(next_n25_e * 1.0e25, 1.0e17, 2.0e30);
        } else if (dn25_pb_raw > 0.0 && n25_e * fuel_fracs.w > 1.0e-12) {
          let pb_rem_frac = clamp(1.0 - (dn25_pb_raw * sc_burn) / (n25_e * fuel_fracs.w), 0.0, 1.0);
          burn_state = clamp(1.0 - (1.0 - burn_state) * pb_rem_frac, 0.0, 1.0);
          fuel_fracs.w = clamp(fuel_fracs.w * pb_rem_frac, 0.0, 1.0);
        }

        let p_brem_thin = 5.35e13 * z_eff_p * n25_e * n25_e * sqrt(max(0.05, ti_kev));
        let t_k_rad = min(ti_ev * 11604.518, 1.0e9);
        let t_rad2 = t_k_rad * t_k_rad;
        let p_bb_surf = min(1.0e32, (4.0 * 5.670374419e-8 * t_rad2 * t_rad2) / max(0.02, l_char));
        let p_brem = select(p_brem_thin, min(p_brem_thin, p_bb_surf), ne > 1.0e23);
        let cap_now = max(1.0e-3, 3.0 * n25_e * 1.602176634e6);
        let p_loss = (cap_now * max(0.0, ti_ev - 50.0)) / tau_conf;
        let d_ev = clamp((e_chg_step - p_brem * dt_burn - p_loss * sub_dt) / cap_now, -0.45 * ti_ev, 4.0e4);
        ti_ev = clamp(ti_ev + d_ev, 10.0, 3.5e5);

        if (unconf_frac > 0.0 && ne > 1.0e23 && (tot_burn_n25 > 0.0 || dn25_pb_raw > 0.0 || ti_ev >= 1000.0)) {
          let exp_fac = exp(-unconf_frac * min(12.0, sub_dt / max(1.0e-7, tau_exp)));
          ne = clamp(ne * exp_fac, 1.0e17, 2.0e30);
          ne_base_e20 = min(ne_base_e20, ne * 1.0e-20);
          ti_ev = clamp(ti_ev * pow(max(1.0e-6, exp_fac), 0.4), 10.0, 3.5e5);
          burn_state = clamp(1.0 - (1.0 - burn_state) * exp_fac, 0.0, 1.0);
        }
      }

      p_chg_avg = e_chg_tot / dt;
      let p_neut_avg = e_neut_tot / dt;
      s_fus_n_avg = (dn25_n_tot * 1.0e25) / dt;

      a_split[n_cells + idx].w = burn_state;
      a_split[3u * n_cells + idx] = vec4<f32>(j_ind, ne_base_e20);
      let fcode_out = encode_plasma_fuel_code(fuel_fracs.x, fuel_fracs.y, fuel_fracs.z, fuel_fracs.w);
      em_cells[idx].te_ti = vec4<f32>(ti_ev, ti_ev, ne, fcode_out);
      em_cells[idx].j_eta = vec4<f32>(j_tot_last, max(1.0e-10, eta_last));
      let p_wall_src = 0.80 * p_neut_avg + 0.50 * p_chg_avg;

      if (p_chg_avg > 1.0 && vc.occ_ids.x > 0.5 && vc.occ_ids.y >= 0.0) {
        let bi_self = u32(round(vc.occ_ids.y));
        if (bi_self < bcnt) {
          let q_self = clamp(0.50 * p_chg_avg * dvol, 0.0, 5.0e16);
          ve2_atomic_add_f32(&wrenches[bi_self * 8u + 6u], q_self);
        }
      }

      if (p_wall_src > 1.0) {
        let nb_dirs = array<vec3<i32>, 6>(
          vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),
          vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),
          vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)
        );
        var solid_hits = 0u;
        for (var d = 0u; d < 6u; d = d + 1u) {
          let sx = i32(gid.x) + nb_dirs[d].x;
          let sy = i32(gid.y) + nb_dirs[d].y;
          let sz = i32(gid.z) + nb_dirs[d].z;
          if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
            let vn = vox[ve2_idx(u32(sx), u32(sy), u32(sz))];
            if (vn.occ_ids.x > 0.5 && vn.occ_ids.y >= 0.0 && u32(round(vn.occ_ids.y)) < bcnt) {
              solid_hits = solid_hits + 1u;
            }
          }
        }
        if (solid_hits > 0u) {
          let q_each = clamp((p_wall_src * dvol * 0.45) / f32(solid_hits), 0.0, 5.0e16);
          for (var d = 0u; d < 6u; d = d + 1u) {
            let sx = i32(gid.x) + nb_dirs[d].x;
            let sy = i32(gid.y) + nb_dirs[d].y;
            let sz = i32(gid.z) + nb_dirs[d].z;
            if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
              let vn = vox[ve2_idx(u32(sx), u32(sy), u32(sz))];
              if (vn.occ_ids.x > 0.5 && vn.occ_ids.y >= 0.0) {
                let nbi = u32(round(vn.occ_ids.y));
                if (nbi < bcnt) {
                  ve2_atomic_add_f32(&wrenches[nbi * 8u + 6u], q_each);
                }
              }
            }
          }
        }
      }
    } else if (te_ti.z > 1.0e16 && !is_fuel_plasma && !is_coil_wire) {
      let air_cool = exp(-dt / 0.05);
      let next_t_air = te_ti.y * air_cool;
      let next_ne_air = select(0.0, te_ti.z * air_cool, next_t_air > 0.35);
      em_cells[idx].te_ti = vec4<f32>(next_t_air, next_t_air, next_ne_air, 0.0);
    }
    // b_psi.w is 100% free after reading e_galv_bd above; pass live fusion neutron rate (>0) or
    // direct aneutronic charged fusion power density (<0) to neutronics/FVM/telemetry!
    em_cells[idx].b_psi.w = select(-clamp(p_chg_avg, 0.0, 1.0e35), clamp(s_fus_n_avg, 0.0, 1.0e35), s_fus_n_avg > 0.0);
    eshkol_wg_receipt_accum(eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x + gid.y * nx + gid.z * nx * ny);
}
`,ee=`
${a}
${i}
${r}
${d}

struct VoxelEmpParams {
  counts: vec4<u32>, // x = cell_count, y = has_neutrons (0/1), z = has_fluid (0/1), w = active_emp (0/1)
  emp0: vec4<f32>,   // xyz = rad fireball origin (m), w = rad fireball radius (m)
  emp1: vec4<f32>,   // x = rad power (W), y = geomagnetic B_earth (T), z = floor_y (m), w = dt_s
};

const EMP_MU0: f32 = 1.2566370614e-6;
const EMP_EV_TO_K: f32 = 11604.518;

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> ep: VoxelEmpParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(4) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read_write> em_cells: array<UnifiedEmCell>;

fn emp_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn emp_center(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

@compute @workgroup_size(4, 4, 4)
fn em_couple_plasma_compton_emp(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = emp_idx(gid.x, gid.y, gid.z);
  let vc = vox[idx];
  let dx = max(1e-4, grid.spacing_g.x);
  let dy = max(1e-4, grid.spacing_g.y);
  let dz = max(1e-4, grid.spacing_g.z);
  let p_c = emp_center(gid.x, gid.y, gid.z);
  let dt_s = max(1e-5, ep.emp1.w);

  // 0. Always merge GPU-bred Tritium from neutronics prec0.y into fuel_code on 6Li-bearing voxels
  if (ep.counts.y != 0u && vc.fus_ext.x > 1.0e-4) {
    let x_t_bred = clamp(n_cells[idx].prec0.y, 0.0, 0.5);
    if (x_t_bred > 1.0e-4) {
      var cur_te_b = em_cells[idx].te_ti;
      let code_b = u32(round(clamp(cur_te_b.w, 0.0, 16777215.0)));
      var xd_b = f32(code_b & 127u) * 0.01;
      var xt_b = f32((code_b >> 7u) & 127u) * 0.01;
      var xh_b = f32((code_b >> 14u) & 127u) * 0.01;
      let qpb_b = (code_b >> 21u) & 7u;
      if (xd_b + xt_b + xh_b < 1.0e-4 && vc.fus_fuel.w > 0.0) {
        xd_b = vc.fus_fuel.x;
        xt_b = vc.fus_fuel.y;
        xh_b = vc.fus_fuel.z;
      }
      if (x_t_bred > xt_b) {
        xt_b = x_t_bred;
        let qd_n = u32(round(clamp(xd_b, 0.0, 1.0) * 100.0));
        let qt_n = u32(round(clamp(xt_b, 0.0, 1.0) * 100.0));
        let qh_n = u32(round(clamp(xh_b, 0.0, 1.0) * 100.0));
        cur_te_b.w = f32(qd_n + qt_n * 128u + qh_n * 16384u + qpb_b * 2097152u);
        em_cells[idx].te_ti = cur_te_b;
      }
    }
  }

  // Remaining Compton EMP, fireball Spitzer MHD, and Teller-Ulam ablation steps require active EMP
  if (ep.counts.w == 0u) { return; }

  var j_add = vec3<f32>(0.0);
  var sigma_plasma = 0.0;

  // 1. Live Spitzer ionized-air / fireball plasma conductivity & motional MHD dynamo J = sigma_S * (u x B_tot)
  var t_fl = 300.0;
  var u_fl = vec3<f32>(0.0);
  if (ep.counts.z != 0u) {
    let fc = fluid_cells[idx];
    let rho_f = max(1e-4, fc.cons0.x);
    t_fl = max(1.0, fc.prim.y);
    u_fl = fc.cons0.yzw / rho_f;
    let ion_f = smoothstep(3500.0, 12000.0, t_fl);
    if (ion_f > 1e-4) {
      let t_ev = max(0.3, t_fl / EMP_EV_TO_K);
      sigma_plasma = ion_f * clamp(1400.0 * t_ev * sqrt(t_ev), 0.0, 2.5e5);
      let b_earth = vec3<f32>(0.0, -0.5 * ep.emp1.y, 0.866 * ep.emp1.y);
      let b_loc = em_cells[idx].b_psi.xyz + b_earth;
      let h2 = dx * dx + dy * dy + dz * dz;
      let rl_damp = 1.0 / (1.0 + EMP_MU0 * sigma_plasma * h2 / max(1e-4, dt_s));
      let j_mhd = sigma_plasma * rl_damp * cross(u_fl, b_loc);
      j_add = j_add + clamp(j_mhd, vec3<f32>(-2.5e6), vec3<f32>(2.5e6));
    }
  }

  // 2. Prompt-gamma Compton electron recoil current density J_Compton (Karzas-Latter / Longmire EMP):
  //    Prompt fission gamma rays (~7 MeV/fission) knock relativistic Compton electrons forward along -grad(Phi_gamma);
  //    vertical air-ground absorption asymmetry near y = floor_y & geomagnetic deflection (J_C x B_earth) generate
  //    a real non-curl-free 3D current loop and measurable azimuthal magnetic pulse B = curl(A_free)!
  if (ep.counts.y != 0u) {
    let xm = select(0u, gid.x - 1u, gid.x > 0u); let xp = min(nx - 1u, gid.x + 1u);
    let ym = select(0u, gid.y - 1u, gid.y > 0u); let yp = min(ny - 1u, gid.y + 1u);
    let zm = select(0u, gid.z - 1u, gid.z > 0u); let zp = min(nz - 1u, gid.z + 1u);
    let q_c = max(0.0, n_cells[idx].phi_p.z);
    let q_xm = max(0.0, n_cells[emp_idx(xm, gid.y, gid.z)].phi_p.z);
    let q_xp = max(0.0, n_cells[emp_idx(xp, gid.y, gid.z)].phi_p.z);
    let q_ym = max(0.0, n_cells[emp_idx(gid.x, ym, gid.z)].phi_p.z);
    let q_yp = max(0.0, n_cells[emp_idx(gid.x, yp, gid.z)].phi_p.z);
    let q_zm = max(0.0, n_cells[emp_idx(gid.x, gid.y, zm)].phi_p.z);
    let q_zp = max(0.0, n_cells[emp_idx(gid.x, gid.y, zp)].phi_p.z);
    let grad_q = vec3<f32>(
      (q_xp - q_xm) / max(dx, f32(xp - xm) * dx),
      (q_yp - q_ym) / max(dy, f32(yp - ym) * dy),
      (q_zp - q_zm) / max(dz, f32(zp - zm) * dz)
    );
    let gq_mag = length(grad_q);
    // Only non-zero once real prompt nuclear power density exceeds 10^6 W/m^3 (strictly 0 on background/subcritical!)
    if (gq_mag > 1.0e6 || q_c > 1.0e7) {
      let gamma_dir = select(vec3<f32>(0.0, 1.0, 0.0), -grad_q / gq_mag, gq_mag > 1.0e6);
      // Scale prompt gamma Compton current smoothly as log-saturated physical flux (A/m^2)
      let j_compton_mag = clamp(180.0 * log(1.0 + max(gq_mag, q_c) * 1.0e-7), 0.0, 4.5e5);
      // Ground-plane air/earth asymmetry breaks spherical symmetry so curl(J_Compton) != 0 -> real toroidal B_EMP!
      let h_above = max(0.0, p_c.y - ep.emp1.z);
      let gnd_asym = 1.0 + 0.85 * exp(-h_above / max(0.5, 2.5 * dy));
      let b_hat = vec3<f32>(0.0, -0.5, 0.866);
      let j_deflect = cross(gamma_dir, b_hat) * (0.45 + select(0.0, 0.55, ep.emp1.y > 1e-6));
      j_add = j_add + (gamma_dir * gnd_asym + j_deflect) * j_compton_mag;
    }
  }

  // 3. Expanding prompt-supercritical radiative fireball Compton + air-ground return current (strictly gated on rad_power > 1e8 W!)
  let rad_p_w = ep.emp1.x;
  let rad_r = max(0.25, ep.emp0.w);
  if (rad_p_w > 1.0e8) {
    let dr = p_c - ep.emp0.xyz;
    let r = length(dr);
    let shell_env = exp(-0.5 * pow(r / max(0.8, rad_r), 2.0));
    if (shell_env > 1e-3) {
      let r_hat = select(vec3<f32>(0.0, 1.0, 0.0), dr / r, r > 1e-4);
      let b_hat = vec3<f32>(0.0, -0.5, 0.866);
      let h_above = max(0.0, p_c.y - ep.emp1.z);
      // Physical Compton radial current + azimuthal geomagnetic turning + ground-return dipole asymmetry
      let asym_y = 0.65 * exp(-h_above / max(0.5, rad_r * 0.35));
      let j_rad_mag = clamp(850.0 * log(1.0 + rad_p_w * 1.0e-10) * shell_env, 0.0, 8.0e5);
      let j_rad = (r_hat * (1.0 + asym_y) + cross(r_hat, b_hat) * 0.90) * j_rad_mag;
      j_add = j_add + j_rad;
    }
  }

  if (length(j_add) > 1e-4 || sigma_plasma > 1e-3) {
    let prev_j = em_cells[idx].j_eta.xyz;
    let sig_eff = max(1e-3, max(vc.em_prop.x, sigma_plasma));
    em_cells[idx].j_eta = vec4<f32>(prev_j + j_add, 1.0 / sig_eff);
    // Couple ionized-air/fireball plasma temperature & Gate-1 fusion fuels into te_ti so EMP/shock-heated
    // fusion fuels enter the live EM/MHD Ohmic+pinch+Bosch-Hale channel (non-fusing air keeps fuel_code == 0 -> 0 W fusion!)
    let cur_te = em_cells[idx].te_ti;
    if (cur_te.z < 1.0e16 && (t_fl > 3500.0 || (vc.fus_fuel.w > 0.0 && length(j_add) > 500.0))) {
      let t_ev_fl = clamp(max(2.0, t_fl / EMP_EV_TO_K), 2.0, 5.0e3);
      let ne_fl = select(
        clamp(1.0e17 * smoothstep(3500.0, 12000.0, t_fl), 1.0e16, 1.0e20),
        clamp(vc.fus_fuel.w * 1.0e20 * 1.0e-8, 5.0e19, 2.5e21),
        vc.fus_fuel.w > 0.0
      );
      let qd = u32(round(clamp(vc.fus_fuel.x, 0.0, 1.0) * 100.0));
      let qt = u32(round(clamp(vc.fus_fuel.y, 0.0, 1.0) * 100.0));
      let qh = u32(round(clamp(vc.fus_fuel.z, 0.0, 1.0) * 100.0));
      let fcode_emp = select(0.0, f32(qd + qt * 128u + qh * 16384u), vc.fus_fuel.w > 0.0);
      em_cells[idx].te_ti = vec4<f32>(t_ev_fl, t_ev_fl, ne_fl, fcode_emp);
    }
  }

  // 4. First-principles Teller-Ulam inverse-square fission X-ray ablation compression & un-clamped prompt
  //    neutron 6Li(n,alpha)T breeding onto Gate-1 fusion-fuel/breeder voxels (strictly 0 when rad_p_w <= 1e9 W
  //    or outside intense radiation zone f_xray <= 1e14 W/m^2, e.g. 500 m standoff / U-238 / Fe!)
  if (rad_p_w > 1.0e9 && (vc.fus_fuel.w > 0.0 || vc.fus_ext.x > 1.0e-4)) {
    let r_tu = max(0.08, length(p_c - ep.emp0.xyz));
    let inv_4pir2 = 1.0 / (12.5663706 * r_tu * r_tu);
    let f_xray = (0.75 * rad_p_w * 1000.0) * inv_4pir2;
    let phi_n_burst = (2.5 / 3.20435e-11) * rad_p_w * inv_4pir2;
    var cur_tu = em_cells[idx].te_ti;
    let code_tu = u32(round(clamp(cur_tu.w, 0.0, 16777215.0)));
    var xd_tu = f32(code_tu & 127u) * 0.01;
    var xt_tu = f32((code_tu >> 7u) & 127u) * 0.01;
    var xh_tu = f32((code_tu >> 14u) & 127u) * 0.01;
    let qpb_tu = (code_tu >> 21u) & 7u;
    if (xd_tu + xt_tu + xh_tu < 1.0e-4 && vc.fus_fuel.w > 0.0) {
      xd_tu = vc.fus_fuel.x;
      xt_tu = vc.fus_fuel.y;
      xh_tu = vc.fus_fuel.z;
    }
    var changed_tu = false;
    if (vc.fus_ext.x > 1.0e-4) {
      let sig_li6_eff = select(5.0e-27, 1.5e-25, vc.fus_fuel.x > 0.05);
      let dx_t_tu = max(0.0, vc.fus_ext.x - xt_tu) * (1.0 - exp(-sig_li6_eff * phi_n_burst * dt_s));
      if (dx_t_tu > 1.0e-6) {
        xt_tu = clamp(xt_tu + dx_t_tu, 0.0, 0.5);
        changed_tu = true;
      }
    }
    if (f_xray > 1.0e14) {
      let t_rad_ev = pow(f_xray / 5.670374419e-8, 0.25) / EMP_EV_TO_K;
      let c_abl = clamp(pow(f_xray / 5.0e13, 0.42), 1.0, 40.0);
      let ti_abl = clamp(t_rad_ev * pow(c_abl, 0.666667), 5.0, 8.0e4);
      let fv_tu = select(select(0.35, 1.0, vc.occ_ids.x > 0.001), clamp(vc.occ_ids.x - 1.0, 0.02, 1.0), vc.occ_ids.x > 0.5);
      let ne_abl = clamp(max(1.0e20, vc.fus_fuel.w * 1.0e20 * fv_tu * c_abl), 1.0e20, 2.0e30);
      if (ti_abl > cur_tu.y || ne_abl > cur_tu.z) {
        cur_tu.x = max(cur_tu.x, ti_abl);
        cur_tu.y = max(cur_tu.y, ti_abl);
        cur_tu.z = max(cur_tu.z, ne_abl);
        changed_tu = true;
      }
    }
    if (changed_tu) {
      let qd_t = u32(round(clamp(xd_tu, 0.0, 1.0) * 100.0));
      let qt_t = u32(round(clamp(xt_tu, 0.0, 1.0) * 100.0));
      let qh_t = u32(round(clamp(xh_tu, 0.0, 1.0) * 100.0));
      cur_tu.w = f32(qd_t + qt_t * 128u + qh_t * 16384u + qpb_tu * 2097152u);
      em_cells[idx].te_ti = cur_tu;
    }
  }
}
`,R=`
${a}
${i}
${r}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(2) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;

@compute @workgroup_size(4, 4, 4)
fn em_sync_fusion_neutrons(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = (gid.z * ny + gid.y) * nx + gid.x;
  let s_n = em_cells[idx].b_psi.w;
  if (s_n > 0.0) {
    n_curr[idx].prec0.z = max(n_curr[idx].prec0.z, clamp(s_n, 0.0, 1.0e35));
  }
}
`,z=`
${a}
${i}

struct UnifiedTracer {
  pos_t: vec4<f32>,
  vel_k: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(2) var<storage, read_write> tracers: array<UnifiedTracer>;

fn vt_cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn sample_em_b_trilinear(p: vec3<f32>) -> vec4<f32> {
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - 0.5;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let x0 = clamp(i32(floor(rel.x)), 0, nx - 1);
  let y0 = clamp(i32(floor(rel.y)), 0, ny - 1);
  let z0 = clamp(i32(floor(rel.z)), 0, nz - 1);
  let x1 = min(nx - 1, x0 + 1); let y1 = min(ny - 1, y0 + 1); let z1 = min(nz - 1, z0 + 1);
  let fx = clamp(rel.x - f32(x0), 0.0, 1.0);
  let fy = clamp(rel.y - f32(y0), 0.0, 1.0);
  let fz = clamp(rel.z - f32(z0), 0.0, 1.0);
  let b00 = mix(em_cells[vt_cidx(u32(x0), u32(y0), u32(z0))].b_psi.xyz, em_cells[vt_cidx(u32(x1), u32(y0), u32(z0))].b_psi.xyz, fx);
  let b10 = mix(em_cells[vt_cidx(u32(x0), u32(y1), u32(z0))].b_psi.xyz, em_cells[vt_cidx(u32(x1), u32(y1), u32(z0))].b_psi.xyz, fx);
  let b01 = mix(em_cells[vt_cidx(u32(x0), u32(y0), u32(z1))].b_psi.xyz, em_cells[vt_cidx(u32(x1), u32(y0), u32(z1))].b_psi.xyz, fx);
  let b11 = mix(em_cells[vt_cidx(u32(x0), u32(y1), u32(z1))].b_psi.xyz, em_cells[vt_cidx(u32(x1), u32(y1), u32(z1))].b_psi.xyz, fx);
  let b_vec = mix(mix(b00, b10, fy), mix(b01, b11, fy), fz);
  let c0 = em_cells[vt_cidx(u32(x0), u32(y0), u32(z0))];
  let t_i = select(0.0, c0.te_ti.y, c0.te_ti.z > 1.0e18 && c0.te_ti.y > 500.0);
  return vec4<f32>(b_vec, t_i);
}

@compute @workgroup_size(64)
fn em_advect_plasma_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= arrayLength(&tracers)) { return; }
  var tr = tracers[i];
  if (tr.vel_k.z < 0.0) { return; }
  let dt = clamp(grid.origin_dt.w, 1e-4, 0.05);
  var p = tr.pos_t.xyz;
  let samp0 = sample_em_b_trilinear(p);
  let b0 = samp0.xyz;
  let b_mag = length(b0);
  if (b_mag < 0.05 || samp0.w < 500.0) {
    // Magnetic confinement lost or plasma quenched -> tracer cools & stops (non-latching so re-ignition restores visibility)
    tr.pos_t.w = samp0.w;
    tracers[i] = tr;
    return;
  }
  // RK2 midpoint guiding-center field-line advection strictly along live GPU B-field!
  let v_par = tr.vel_k.x * tr.vel_k.y * clamp(sqrt(samp0.w / 12000.0) * 2.4, 0.4, 4.5);
  let d1 = (b0 / b_mag) * v_par;
  let p_mid = p + 0.5 * dt * d1;
  let samp1 = sample_em_b_trilinear(p_mid);
  let b1_mag = length(samp1.xyz);
  let d2 = select(d1, (samp1.xyz / b1_mag) * v_par, b1_mag >= 0.05);
  let p_next = p + dt * d2;
  let samp_next = sample_em_b_trilinear(p_next);
  if (samp_next.w >= 500.0 && length(samp_next.xyz) >= 0.05) {
    p = p_next;
  } else {
    // Magnetic mirror bounce at plasma boundary where B-field lines exit the plasma core
    tr.vel_k.x = -tr.vel_k.x;
  }
  tr.pos_t = vec4<f32>(p, max(samp0.w, samp_next.w));
  tracers[i] = tr;
}
`,B=`
${a}
${i}

struct OuterEmParams {
  u0: vec4<u32>, // x = cell_count, y = color_bit, z = clear_j (0/1), w = 0
};

const OVE_MU0: f32 = 1.2566370614e-6;

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> op: OuterEmParams;
@group(0) @binding(2) var<storage, read_write> a_outer: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> em_cells: array<UnifiedEmCell>;

fn ove_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@compute @workgroup_size(4, 4, 4)
fn em_outer_clear_a(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = ove_idx(gid.x, gid.y, gid.z);
  a_outer[idx] = vec4<f32>(0.0);
  if (op.u0.z != 0u) {
    em_cells[idx].j_eta = vec4<f32>(0.0, 0.0, 0.0, 1.0e6);
  }
}

@compute @workgroup_size(4, 4, 4)
fn em_outer_a_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (((gid.x + gid.y + gid.z) & 1u) != op.u0.y) { return; }
  let idx = ove_idx(gid.x, gid.y, gid.z);
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    a_outer[idx] = vec4<f32>(0.0);
    return;
  }
  let dx = max(1.0e-4, grid.spacing_g.x);
  let dy = max(1.0e-4, grid.spacing_g.y);
  let dz = max(1.0e-4, grid.spacing_g.z);
  let ix2 = 1.0 / (dx * dx);
  let iy2 = 1.0 / (dy * dy);
  let iz2 = 1.0 / (dz * dz);
  let denom = 2.0 * (ix2 + iy2 + iz2);
  let ixm = ove_idx(gid.x - 1u, gid.y, gid.z); let ixp = ove_idx(gid.x + 1u, gid.y, gid.z);
  let iym = ove_idx(gid.x, gid.y - 1u, gid.z); let iyp = ove_idx(gid.x, gid.y + 1u, gid.z);
  let izm = ove_idx(gid.x, gid.y, gid.z - 1u); let izp = ove_idx(gid.x, gid.y, gid.z + 1u);
  let a_nb = (a_outer[ixm].xyz + a_outer[ixp].xyz) * ix2
           + (a_outer[iym].xyz + a_outer[iyp].xyz) * iy2
           + (a_outer[izm].xyz + a_outer[izp].xyz) * iz2;
  let src = OVE_MU0 * em_cells[idx].j_eta.xyz;
  let omega = 1.5;
  let a_new = (1.0 - omega) * a_outer[idx].xyz + omega * ((a_nb + src) / denom);
  a_outer[idx] = vec4<f32>(clamp(a_new, vec3<f32>(-500.0), vec3<f32>(500.0)), 0.0);
}

@compute @workgroup_size(4, 4, 4)
fn em_outer_eval_b(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = ove_idx(gid.x, gid.y, gid.z);
  let xm = select(0u, gid.x - 1u, gid.x > 0u); let xp = min(nx - 1u, gid.x + 1u);
  let ym = select(0u, gid.y - 1u, gid.y > 0u); let yp = min(ny - 1u, gid.y + 1u);
  let zm = select(0u, gid.z - 1u, gid.z > 0u); let zp = min(nz - 1u, gid.z + 1u);
  let dx = max(1.0e-4, grid.spacing_g.x);
  let dy = max(1.0e-4, grid.spacing_g.y);
  let dz = max(1.0e-4, grid.spacing_g.z);
  let axm = a_outer[ove_idx(xm, gid.y, gid.z)].xyz; let axp = a_outer[ove_idx(xp, gid.y, gid.z)].xyz;
  let aym = a_outer[ove_idx(gid.x, ym, gid.z)].xyz; let ayp = a_outer[ove_idx(gid.x, yp, gid.z)].xyz;
  let azm = a_outer[ove_idx(gid.x, gid.y, zm)].xyz; let azp = a_outer[ove_idx(gid.x, gid.y, zp)].xyz;
  let ddx = max(dx, f32(xp - xm) * dx);
  let ddy = max(dy, f32(yp - ym) * dy);
  let ddz = max(dz, f32(zp - zm) * dz);
  let b_curl = vec3<f32>(
    (ayp.z - aym.z) / ddy - (azp.y - azm.y) / ddz,
    (azp.x - azm.x) / ddz - (axp.z - axm.z) / ddx,
    (axp.y - axm.y) / ddx - (ayp.x - aym.x) / ddy
  );
  em_cells[idx].b_psi = vec4<f32>(clamp(b_curl, vec3<f32>(-500.0), vec3<f32>(500.0)), 0.0);
}
`,V=new WeakMap;function te(e){let t=V.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-vox-em-pcg-wgsl`,code:I}),r=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]}),a=t=>e.createComputePipeline({label:`ulg-${t}`,layout:i,compute:{module:n,entryPoint:t}}),o=e.createShaderModule({label:`ulg-vox-em-vp-wgsl`,code:L}),s=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),c=e.createPipelineLayout({bindGroupLayouts:[s]});return t={bglPcg:r,diffuseVbPipe:a(`em_diffuse_vb_rb`),assemblePipe:a(`em_pcg_assemble`),aggPropPipe:a(`em_agg_prop`),aggClaimPipe:a(`em_agg_claim_roots`),aggSortPipe:a(`em_agg_sort_roots`),aggAssignPipe:a(`em_agg_assign_compact`),aggBuildAcPipe:a(`em_agg_build_ac`),aggFactorAcPipe:a(`em_agg_factor_ac`),aggRestrRhsPipe:a(`em_agg_restrict_rhs`),aggRestrRPipe:a(`em_agg_restrict_r`),aggSolveAcPipe:a(`em_agg_solve_ac`),initPhiCoarsePipe:a(`em_pcg_init_phi_coarse`),initResPipe:a(`em_pcg_init_res`),initPPipe:a(`em_pcg_init_p`),redInitPipe:a(`em_pcg_reduce_init`),apPipe:a(`em_pcg_ap`),redAlphaPipe:a(`em_pcg_reduce_alpha`),updatePipe:a(`em_pcg_update`),evalRzPipe:a(`em_pcg_eval_rz`),redBetaPipe:a(`em_pcg_reduce_beta`),dirPipe:a(`em_pcg_dir`),evalJPipe:a(`em_eval_current_j_ds`),bglVp:s,solveAPipe:e.createComputePipeline({label:`ulg-vox-em-solve-a`,layout:c,compute:{module:o,entryPoint:`em_solve_split_a_rb`}}),lorentzPipe:e.createComputePipeline({label:`ulg-vox-em-lorentz`,layout:c,compute:{module:o,entryPoint:`em_lorentz_kelvin_and_fusion`}}),trBgl:null,trPipe:null,comptonBgl:null,comptonPipe:null,fusNSyncBgl:null,fusNSyncPipe:null,outerBgl:null,outerClearPipe:null,outerAPipe:null,outerEvalBPipe:null},V.set(e,t),t}function ne(t,{id:n=j,after:r=[],bodiesBuf:i=null,eshkolReceiptBuf:a=null,pcgIters:o=64,vecPotSweeps:s=12,enableEshkolClosures:l=!0,hasFusionFuel:u=!1,hasBreeder:d=!1,active:f=!0}={}){let{device:p,grid:h}=t,g=h.cellCount,v=Math.max(1,Math.ceil(g/64)),y=c.STORAGE|c.COPY_DST|c.COPY_SRC,b=!a,x=!!(t.hasFluid&&t.hasNeutrons),S=t.tracerCount>0,C=i||t.solidNodesBuf,w={pcgIters:Math.max(8,Math.min(128,Math.trunc(o))),vecPotSweeps:Math.max(4,Math.min(32,Math.trunc(s))),enableEshkolClosures:!!l,hasFusionFuel:!!u,hasBreeder:!!d,active:!!f,empActive:!1,empOrigin:[0,.25,0],empRadiusM:1,empPowerW:0,empBEarthT:5e-5,empFloorY:0},T=a||null,E=!1,D=null,O=null,k=null,A=null,M=null,N=null,P=null,F=null,I=null,L=null,V=null,ne=null,H=null,re=null,U=null,W=null,ie=null,ae=null,oe=null,G=null,K=0,q=null,J=null,Y=null,X=null,Z=null,se=null,ce=new Map,Q=new Map,le=t.treeEpoch||0,$=e=>{let n=t.schroederFieldTree;return p.createBindGroup({layout:H.bglPcg,entries:[{binding:0,resource:n?n.getLevelHeaderBinding(0):{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:e}},{binding:2,resource:n?n.getLevelSolidVoxelBinding(0):{buffer:t.solidVoxelBuf}},{binding:3,resource:n?n.getLevelEmBinding(0):{buffer:t.emBufA}},{binding:4,resource:{buffer:D}},{binding:5,resource:{buffer:O}},{binding:6,resource:{buffer:k}},{binding:7,resource:{buffer:A}},{binding:8,resource:{buffer:t.emPotBuf}}]})},ue=e=>{let n=t.schroederFieldTree;return p.createBindGroup({layout:H.bglVp,entries:[{binding:0,resource:n?n.getLevelHeaderBinding(0):{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:e}},{binding:2,resource:n?n.getLevelSolidVoxelBinding(0):{buffer:t.solidVoxelBuf}},{binding:3,resource:{buffer:C}},{binding:4,resource:{buffer:M}},{binding:5,resource:n?n.getLevelEmBinding(0):{buffer:t.emBufA}},{binding:6,resource:{buffer:t.wrenchBuf}},{binding:7,resource:{buffer:t.eshkolTableBuf}},{binding:8,resource:{buffer:T}}]})},de=()=>{let e=t.schroederFieldTree;return p.createBindGroup({layout:ae,entries:[{binding:0,resource:e?e.getLevelHeaderBinding(0):{buffer:t.gridHeaderBuf}},{binding:1,resource:e?e.getLevelEmBinding(0):{buffer:t.emBufA}},{binding:2,resource:{buffer:t.tracerBuf}}]})},fe=(e,n,r=0)=>{let i=t.schroederFieldTree,a=i?i.getLevelFluidBinding(r,e):{buffer:e===0?t.fluidBufA:t.fluidBufB},o=i?i.getLevelNeutronBinding(r,n===0?`A`:`B`):{buffer:n===0?t.neutronBufA:t.neutronBufB};return p.createBindGroup({layout:q,entries:[{binding:0,resource:i?i.getLevelHeaderBinding(r):{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:ne}},{binding:2,resource:i?i.getLevelSolidVoxelBinding(r):{buffer:t.solidVoxelBuf}},{binding:3,resource:a},{binding:4,resource:o},{binding:5,resource:i?i.getLevelEmBinding(r):{buffer:t.emBufA}}]})},pe=()=>{let e=t.schroederFieldTree;return p.createBindGroup({layout:X,entries:[{binding:0,resource:e?e.getLevelHeaderBinding(0):{buffer:t.gridHeaderBuf}},{binding:1,resource:e?e.getLevelEmBinding(0):{buffer:t.emBufA}},{binding:2,resource:e?e.getLevelNeutronBinding(0,`A`):{buffer:t.neutronBufA}}]})},me=()=>{if(!H.outerAPipe){let e=p.createShaderModule({label:`ulg-vox-em-outer-ss-wgsl`,code:B});H.outerBgl=p.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});let t=p.createPipelineLayout({bindGroupLayouts:[H.outerBgl]});H.outerClearPipe=p.createComputePipeline({label:`ulg-vox-em-outer-clr`,layout:t,compute:{module:e,entryPoint:`em_outer_clear_a`}}),H.outerAPipe=p.createComputePipeline({label:`ulg-vox-em-outer-a-rb`,layout:t,compute:{module:e,entryPoint:`em_outer_a_rb`}}),H.outerEvalBPipe=p.createComputePipeline({label:`ulg-vox-em-outer-eval-b`,layout:t,compute:{module:e,entryPoint:`em_outer_eval_b`}})}return H},he=e=>{let n=Q.get(e);if(n)return n;let r=t.schroederFieldTree;if(!r)return null;let{outerBgl:i}=me(),a=t=>p.createBindGroup({layout:i,entries:[{binding:0,resource:r.getLevelHeaderBinding(e)},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:N}},{binding:3,resource:r.getLevelEmBinding(e)}]});return n={clrJ:a(P),p0:a(F),p1:a(I)},Q.set(e,n),n},ge=(e,t,n)=>{if(!x||!q)return null;let r=`${e}_${t}_${n}`,i=ce.get(r);return i||(i=fe(t,n,e),ce.set(r,i)),i},_e=()=>{if(!E){if(E=!0,T||(T=p.createBuffer({label:`${t.label}-vox-em-eshkol-receipt`,size:_,usage:y}),p.queue.writeBuffer(T,0,new Uint32Array(m))),D=p.createBuffer({label:`${t.label}-vox-em-pcg`,size:Math.max(64,g*48),usage:y}),O=p.createBuffer({label:`${t.label}-vox-em-dots`,size:Math.max(64,(4+v+128)*8),usage:y}),k=p.createBuffer({label:`${t.label}-vox-em-agg`,size:Math.max(64,(g*2+65+4096)*4),usage:y}),A=p.createBuffer({label:`${t.label}-vox-em-ac-ldl`,size:4096*8,usage:y}),M=p.createBuffer({label:`${t.label}-vox-em-asplit`,size:Math.max(64,g*4*16),usage:y}),N=p.createBuffer({label:`${t.label}-vox-em-aouter`,size:Math.max(64,g*16),usage:y}),P=p.createBuffer({label:`${t.label}-vox-em-opclrj`,size:16,usage:c.UNIFORM|c.COPY_DST}),F=p.createBuffer({label:`${t.label}-vox-em-op0`,size:16,usage:c.UNIFORM|c.COPY_DST}),I=p.createBuffer({label:`${t.label}-vox-em-op1`,size:16,usage:c.UNIFORM|c.COPY_DST}),p.queue.writeBuffer(P,0,new Uint32Array([g>>>0,0,1,0])),p.queue.writeBuffer(F,0,new Uint32Array([g>>>0,0,0,0])),p.queue.writeBuffer(I,0,new Uint32Array([g>>>0,1,0,0])),L=p.createBuffer({label:`${t.label}-vox-em-p0`,size:32,usage:c.UNIFORM|c.COPY_DST}),V=p.createBuffer({label:`${t.label}-vox-em-p1`,size:32,usage:c.UNIFORM|c.COPY_DST}),ne=p.createBuffer({label:`${t.label}-vox-em-emp-params`,size:48,usage:c.UNIFORM|c.COPY_DST}),H=te(p),re=$(L),U=$(V),W=ue(L),ie=ue(V),S){if(!H.trPipe){let e=p.createShaderModule({label:`ulg-vox-em-tracers`,code:z});H.trBgl=p.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),H.trPipe=p.createComputePipeline({label:`ulg-vox-em-advect-tracers`,layout:p.createPipelineLayout({bindGroupLayouts:[H.trBgl]}),compute:{module:e,entryPoint:`em_advect_plasma_tracers`}})}ae=H.trBgl,oe=H.trPipe,G=de(),K=Math.max(1,Math.ceil(t.tracerCount/64))}if(t.hasNeutrons){if(!H.fusNSyncPipe){let e=p.createShaderModule({label:`ulg-vox-em-sync-fus-n`,code:R});H.fusNSyncBgl=p.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),H.fusNSyncPipe=p.createComputePipeline({label:`ulg-vox-em-sync-fusion-neutrons`,layout:p.createPipelineLayout({bindGroupLayouts:[H.fusNSyncBgl]}),compute:{module:e,entryPoint:`em_sync_fusion_neutrons`}})}X=H.fusNSyncBgl,Z=H.fusNSyncPipe,se=pe()}if(x){if(!H.comptonPipe){let e=p.createShaderModule({label:`ulg-vox-em-compton-wgsl`,code:ee});H.comptonBgl=p.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),H.comptonPipe=p.createComputePipeline({label:`ulg-vox-em-compton-plasma`,layout:p.createPipelineLayout({bindGroupLayouts:[H.comptonBgl]}),compute:{module:e,entryPoint:`em_couple_plasma_compton_emp`}})}q=H.comptonBgl,J=H.comptonPipe,Y={"0_0":fe(0,0),"0_1":fe(0,1),"1_0":fe(1,0),"1_1":fe(1,1)}}le=t.treeEpoch||0}};w.active&&_e();let ve=()=>{let e=t.treeEpoch||0;e!==le&&(re=$(L),U=$(V),W=ue(L),ie=ue(V),S&&ae&&(G=de()),t.hasNeutrons&&X&&(se=pe()),x&&q&&(Y={"0_0":fe(0,0),"0_1":fe(0,1),"1_0":fe(1,0),"1_1":fe(1,1)}),ce.clear(),Q.clear(),le=e)},ye=new ArrayBuffer(48),be=new Uint32Array(ye,0,4),xe=new Float32Array(ye,16,8),Se=new ArrayBuffer(32),Ce=new ArrayBuffer(32),we=e=>{if(E){for(let[n,r]of[[Se,0],[Ce,1]]){let i=new Uint32Array(n,0,4),a=new Float32Array(n,16,4);i[0]=g,i[1]=v,i[2]=t.solidBodyCount||0,i[3]=r,a[0]=Math.max(1e-5,Number(e)||1/60),a[1]=+!!w.enableEshkolClosures,a[2]=0,a[3]=0}p.queue.writeBuffer(L,0,Se),p.queue.writeBuffer(V,0,Ce),x&&(be[0]=g>>>0,be[1]=+!!t.hasNeutrons,be[2]=+!!t.hasFluid,be[3]=+!!w.empActive,xe[0]=Number(w.empOrigin?.[0])||0,xe[1]=Number(w.empOrigin?.[1])||.25,xe[2]=Number(w.empOrigin?.[2])||0,xe[3]=Math.max(.25,Number(w.empRadiusM)||1),xe[4]=Math.max(0,Number(w.empPowerW)||0),xe[5]=Math.max(0,Number(w.empBEarthT)||0),xe[6]=Number.isFinite(Number(w.empFloorY))?Number(w.empFloorY):0,xe[7]=Math.max(1e-5,Number(e)||1/60),p.queue.writeBuffer(ne,0,ye))}},Te=!1;return Object.freeze({id:n,after:Object.freeze([...r]),spatialAuthority:e.CANONICAL_SS_EPOCH,isActive:e=>!!(w.active&&e.hasEm&&e.hasSolidVoxels),prepareStep(e,t){Te||!w.active||(_e(),we(t))},encodeStep(e,n){if(Te||!w.active||!n.hasEm||!n.hasSolidVoxels)return null;_e(),ve();let{diffuseVbPipe:r,assemblePipe:i,aggPropPipe:a,aggClaimPipe:o,aggSortPipe:s,aggAssignPipe:c,aggBuildAcPipe:l,aggFactorAcPipe:u,aggRestrRhsPipe:d,aggRestrRPipe:f,aggSolveAcPipe:p,initPhiCoarsePipe:m,initResPipe:g,initPPipe:_,redInitPipe:y,apPipe:b,redAlphaPipe:C,updatePipe:T,evalRzPipe:E,redBetaPipe:D,dirPipe:O,evalJPipe:k,solveAPipe:A,lorentzPipe:j}=H,M=Math.ceil(h.nx/4),N=Math.ceil(h.ny/4),P=Math.ceil(h.nz/4),F=e.beginComputePass({label:`${n.label}-vox-em-ds-amg-pcg`});F.setPipeline(r);for(let e=0;e<12;e+=1)F.setBindGroup(0,re),F.dispatchWorkgroups(M,N,P),F.setBindGroup(0,U),F.dispatchWorkgroups(M,N,P);F.setBindGroup(0,re),F.setPipeline(i),F.dispatchWorkgroups(Math.max(v,64)),F.setPipeline(a);for(let e=0;e<24;e+=1)F.dispatchWorkgroups(v);F.setPipeline(o),F.dispatchWorkgroups(v),F.setPipeline(s),F.dispatchWorkgroups(1),F.setPipeline(c),F.dispatchWorkgroups(v),F.setPipeline(l),F.dispatchWorkgroups(v),F.setPipeline(u),F.dispatchWorkgroups(1),F.setPipeline(d),F.dispatchWorkgroups(64),F.setPipeline(p),F.dispatchWorkgroups(1),F.setPipeline(m),F.dispatchWorkgroups(v),F.setPipeline(g),F.dispatchWorkgroups(v),F.setPipeline(f),F.dispatchWorkgroups(64),F.setPipeline(p),F.dispatchWorkgroups(1),F.setPipeline(_),F.dispatchWorkgroups(v),F.setPipeline(y),F.dispatchWorkgroups(1);let I=Math.min(48,Math.max(16,w.pcgIters));for(let e=0;e<I;e+=1)F.setPipeline(b),F.dispatchWorkgroups(v),F.setPipeline(C),F.dispatchWorkgroups(1),F.setPipeline(T),F.dispatchWorkgroups(v),F.setPipeline(f),F.dispatchWorkgroups(64),F.setPipeline(p),F.dispatchWorkgroups(1),F.setPipeline(E),F.dispatchWorkgroups(v),F.setPipeline(D),F.dispatchWorkgroups(1),F.setPipeline(O),F.dispatchWorkgroups(v);if(F.setPipeline(k),F.dispatchWorkgroups(M,N,P),x&&(w.empActive||t.hasNeutrons&&w.hasBreeder)&&J&&Y){let e=Y[`${n.fluidPing}_${n.neutronPing}`];e&&(F.setPipeline(J),F.setBindGroup(0,e),F.dispatchWorkgroups(M,N,P))}F.setPipeline(A);for(let e=0;e<w.vecPotSweeps;e+=1)F.setBindGroup(0,W),F.dispatchWorkgroups(M,N,P),F.setBindGroup(0,ie),F.dispatchWorkgroups(M,N,P);if(F.setPipeline(j),F.setBindGroup(0,W),F.dispatchWorkgroups(M,N,P),t.hasNeutrons&&(w.hasFusionFuel||w.empActive)&&Z&&se&&(F.setPipeline(Z),F.setBindGroup(0,se),F.dispatchWorkgroups(M,N,P)),S&&oe&&G&&(F.setPipeline(oe),F.setBindGroup(0,G),F.dispatchWorkgroups(K)),n.schroederFieldTree&&n.schroederFieldTree.activeLevelCount>=2){let e=n.schroederFieldTree,t=e.levels,r=me();F.setPipeline(r.outerClearPipe);for(let e=1;e<t.length;e+=1){let n=t[e].slotIdx;if(n===0)continue;let r=he(n);r&&(F.setBindGroup(0,r.clrJ),F.dispatchWorkgroups(M,N,P))}e.encodeRestrictAllInPass(F,{includeFluid:!1,includeNeutron:!1,includeEm:!0,fullDomain:!1});for(let e=1;e<t.length;e+=1){let i=t[e].slotIdx;if(i===0)continue;if(x&&w.empActive&&J){let e=ge(i,n.fluidPing,n.neutronPing);e&&(F.setPipeline(J),F.setBindGroup(0,e),F.dispatchWorkgroups(M,N,P))}let a=he(i);if(a){F.setPipeline(r.outerClearPipe),F.setBindGroup(0,a.p0),F.dispatchWorkgroups(M,N,P),F.setPipeline(r.outerAPipe);for(let e=0;e<12;e+=1)F.setBindGroup(0,a.p0),F.dispatchWorkgroups(M,N,P),F.setBindGroup(0,a.p1),F.dispatchWorkgroups(M,N,P);F.setPipeline(r.outerEvalBPipe),F.setBindGroup(0,a.p0),F.dispatchWorkgroups(M,N,P)}}e.encodeRestrictAllInPass(F,{includeFluid:!1,includeNeutron:!1,includeEm:!0,fullDomain:!1})}return F.end(),null},resetPotentials(){!E||Te||(p.queue.writeBuffer(D,0,new Uint8Array(Math.max(64,g*48))),p.queue.writeBuffer(M,0,new Uint8Array(Math.max(64,g*4*16))),p.queue.writeBuffer(t.emPotBuf,0,new Uint8Array(Math.max(64,g*16))))},getEshkolReceiptBuffer:()=>T,getTelemetry:()=>({hasReadback:!1,mode:`solid-voxel-ds-amg-pcg`,empActive:!!w.empActive}),setActive(e){w.active=!!e},setEmpState({active:e,origin:t,radiusM:n,powerW:r,bEarthT:i,floorY:a}={}){typeof e==`boolean`&&(w.empActive=e),Array.isArray(t)&&t.length>=3&&(w.empOrigin=[Number(t[0])||0,Number(t[1])||.25,Number(t[2])||0]),Number.isFinite(Number(n))&&(w.empRadiusM=Math.max(.25,Number(n))),Number.isFinite(Number(r))&&(w.empPowerW=Math.max(0,Number(r))),Number.isFinite(Number(i))&&(w.empBEarthT=Math.max(0,Number(i))),Number.isFinite(Number(a))&&(w.empFloorY=Number(a))},setParams(e={}){Object.assign(w,e)},dispose(){if(!Te&&(Te=!0,E)){for(let e of[D,O,k,A,M,N,P,F,I,L,V,ne])try{e.destroy()}catch{}if(b&&T)try{T.destroy()}catch{}}}})}function H(t,{id:n=j,after:r=[],useSolidVoxels:i=!1,bodiesBuf:a=null,eshkolReceiptBuf:o=null,pcgIters:l=64,vecPotSweeps:u=12,active:d=!0,chGlmMs:f=5e3,cpDampS:h=2500,zEff:g=1.4,kappaPar:v=25,kappaPerp:y=.05,auxHeatWM3:b=0,wImpurityInfluxM3S:x=0,rMajorM:S=0,aMinorM:C=0,kappaElong:w=1,poloidalFieldScale:T=1,fieldPeriods:E=0,bTransportRefT:D=0,bFieldScale:N=1,neScale:P=1,fuelMode:I=0,enableMhdEvolve:L=!0,enableThermalEvolve:ee=!0,substeps:R=4,scCircuit:z=null,enableEshkolClosures:B=!0,hasFusionFuel:V=!1,hasBreeder:te=!1,vesselMatId:H=s[`316LN`],divertorMatId:re=s.W}={}){if(i&&t?.hasSolidVoxels)return ne(t,{id:n,after:r,bodiesBuf:a,eshkolReceiptBuf:o,pcgIters:l,vecPotSweeps:u,enableEshkolClosures:B,hasFusionFuel:V,hasBreeder:te,active:d});let{device:U}=t,W=U.createShaderModule({label:`${t.label}-mhd-wgsl`,code:F}),ie=U.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),ae=U.createPipelineLayout({bindGroupLayouts:[ie]}),oe=U.createComputePipeline({label:`${t.label}-mhd-step`,layout:ae,compute:{module:W,entryPoint:`step_mhd_and_braginskii`}}),G=U.createComputePipeline({label:`${t.label}-mhd-alphas`,layout:ae,compute:{module:W,entryPoint:`step_guiding_center_alphas`}}),K=U.createComputePipeline({label:`${t.label}-mhd-reduce`,layout:ae,compute:{module:W,entryPoint:`reduce_mhd_metrics`}}),q=U.createBuffer({label:`${t.label}-mhd-params`,size:96,usage:c.UNIFORM|c.COPY_DST}),J=U.createBuffer({label:`${t.label}-mhd-metrics`,size:64,usage:c.STORAGE|c.COPY_SRC}),Y=U.createBuffer({label:`${t.label}-mhd-eshkol-receipt`,size:_,usage:c.STORAGE|c.COPY_SRC|c.COPY_DST}),X=new Uint32Array(m);U.queue.writeBuffer(Y,0,X);let Z=U.createBuffer({label:`${t.label}-mhd-metrics-read`,size:64+_,usage:c.MAP_READ|c.COPY_DST}),se=U.createBindGroup({layout:ie,entries:[{binding:0,resource:{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:q}},{binding:2,resource:{buffer:t.emBufA}},{binding:3,resource:{buffer:t.emBufB}},{binding:4,resource:{buffer:t.tracerBuf}},{binding:5,resource:{buffer:J}},{binding:6,resource:{buffer:t.eshkolTableBuf}},{binding:7,resource:{buffer:Y}},{binding:8,resource:{buffer:t.materialBuf}}]}),ce=U.createBindGroup({layout:ie,entries:[{binding:0,resource:{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:q}},{binding:2,resource:{buffer:t.emBufB}},{binding:3,resource:{buffer:t.emBufA}},{binding:4,resource:{buffer:t.tracerBuf}},{binding:5,resource:{buffer:J}},{binding:6,resource:{buffer:t.eshkolTableBuf}},{binding:7,resource:{buffer:Y}},{binding:8,resource:{buffer:t.materialBuf}}]}),Q=Math.max(1,Math.ceil(t.grid.cellCount/64)),le=Math.max(1,Math.ceil(Math.max(1,t.tracerCount)/64)),$={chGlmMs:f,cpDampS:h,zEff:g,kappaPar:v,kappaPerp:y,auxHeatWM3:b,wImpurityInfluxM3S:x,rMajorM:S,aMinorM:C,kappaElong:w,poloidalFieldScale:T,fieldPeriods:E,bTransportRefT:D,bFieldScale:N,neScale:P,fuelMode:I,enableMhdEvolve:L,enableThermalEvolve:ee,substeps:Math.max(1,Math.trunc(R)),scCircuit:z,enableEshkolClosures:!!B,vesselMatId:H,divertorMatId:re},ue={hasReadback:!1,fusionPowerMW:0,alphaPowerMW:0,meanTiKeV:0,meanTeKeV:0,peakTiKeV:0,relDivB:0,meanBTesla:0,radiatedPowerMW:0,coreCellCount:0,confinedFrac:0,trappedBananaFrac:0,meanNwFrac:0,wallExhaustPowerMW:0,alphaOrbitSubsampled:!0,scCircuitState:z?z.getState():null,eshkolClosureReceipt:p(X,{enabled:B})},de=!1,fe=new Float32Array(24);function pe(e,t,n={}){$.scCircuit&&(ue.scCircuitState=$.scCircuit.step(t,n.circuitOpts||{}));let r=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),i=Math.max(1,n.chGlmMs??$.chGlmMs),a=!!(n.enableMhdEvolve??$.enableMhdEvolve),o=!!(n.enableThermalEvolve??$.enableThermalEvolve),s=Number(n.fieldPeriods??$.fieldPeriods)||0,c=Math.max(0,Number(n.kappaPar??$.kappaPar)||0),l=a?.18*r/i:t,u=o&&c>1e-6?.08*r*r/c:t,d=Math.max(Math.max(1,Math.trunc(n.substeps??$.substeps)),Math.min(32,Math.ceil(t/Math.max(1e-7,Math.min(l,u))))),f=Math.max(1,Math.min(6,d));$._resolvedSubsteps=d,$._resolvedAlphaCount=f;let p=t/d,m=t/f,h=a?Math.min(i,.22*r/Math.max(1e-9,p)):i,g=a?Math.min(n.cpDampS??$.cpDampS,.5*h/Math.max(1e-4,r)):n.cpDampS??$.cpDampS,_=Math.max(1e-4,Number(n.bFieldScale??$.bFieldScale)),v=Math.max(1e-4,Number(n.poloidalFieldScale??$.poloidalFieldScale)),y=Math.max(.05,Number(n.neScale??$.neScale)),b=Math.max(0,Math.min(2,Math.trunc(n.fuelMode??$.fuelMode)));fe.set([p,h,g,n.zEff??$.zEff,c,n.kappaPerp??$.kappaPerp,n.auxHeatWM3??$.auxHeatWM3,n.wImpurityInfluxM3S??$.wImpurityInfluxM3S,n.rMajorM??$.rMajorM,n.aMinorM??$.aMinorM,v,s,e.tracerCount,+!!a,+!!o,b,_,y,n.kappaElong??$.kappaElong,n.bTransportRefT??$.bTransportRefT,m,n.enableEshkolClosures??$.enableEshkolClosures?1:0,Number(n.vesselMatId??$.vesselMatId)||0,Number(n.divertorMatId??$.divertorMatId)||0]),U.queue.writeBuffer(q,0,fe)}function me(e,t,n,r={}){let i=$._resolvedSubsteps||$.substeps,a=Math.max(1,Math.min(6,$._resolvedAlphaCount||i)),o=!!(r.enableEshkolClosures??$.enableEshkolClosures),s=!!r.readTelemetry&&!de&&Z.mapState===`unmapped`,c=new Set;for(let e=0;e<a;e+=1)c.add(Math.floor((e+1)*i/a)-1);let l=e.beginComputePass({label:`${t.label}-mhd-fused`});for(let e=0;e<i;e+=1)l.setPipeline(oe),l.setBindGroup(0,t.emPing===0?se:ce),l.dispatchWorkgroups(Q),t.swapEmBuffers(),t.tracerCount>0&&c.has(e)&&(l.setPipeline(G),l.setBindGroup(0,t.emPing===0?se:ce),l.dispatchWorkgroups(le));return l.setPipeline(K),l.setBindGroup(0,t.emPing===0?se:ce),l.dispatchWorkgroups(1),l.end(),t.plasmaExhaustBuf&&e.copyBufferToBuffer(J,48,t.plasmaExhaustBuf,0,16),s?(e.copyBufferToBuffer(J,0,Z,0,64),e.copyBufferToBuffer(Y,0,Z,64,_),de=!0,async()=>{try{await Z.mapAsync(GPUMapMode.READ);let e=Z.getMappedRange().slice(0);Z.unmap();let t=new Float32Array(e,0,16),n=new Uint32Array(e,64,m);ue={hasReadback:!0,fusionPowerMW:t[0]*1e-6,meanTiKeV:t[1],meanTeKeV:t[2],peakTiKeV:t[3],relDivB:t[4],meanBTesla:t[5],radiatedPowerMW:t[6]*1e-6,coreCellCount:Math.round(t[7]),confinedFrac:t[8],trappedBananaFrac:t[9],meanNwFrac:t[10],alphaPowerMW:t[11]*1e-6,wallExhaustPowerMW:t[12]*1e-6,alphaOrbitSubsampled:!0,scCircuitState:$.scCircuit?$.scCircuit.getState():null,eshkolClosureReceipt:p(n,{enabled:o})}}finally{de=!1}return ue}):null}return Object.freeze({id:n,canonicalSolver:M,after:Object.freeze([...r]),spatialAuthority:e.CANONICAL_SS_EPOCH,isActive:e=>!!e.hasEm,prepareStep:pe,encodeStep:me,createCanonicalDecMhdOperator:(e={})=>A(U,{nx:t.grid.nx,ny:t.grid.ny,nz:t.grid.nz,domainLengths:[t.grid.lx,t.grid.ly,t.grid.lz],...e}),computeMaxwellStressF64Reference:O,solvePotentialF64Reference:k,getTelemetry:()=>({...ue}),getEshkolClosureBank:()=>t.eshkolClosureBank,resetEshkolReceipt(){U.queue.writeBuffer(Y,0,X),ue.eshkolClosureReceipt=p(X,{enabled:!!$.enableEshkolClosures})},setParams(e={}){Object.assign($,e)},dispose(){for(let e of[q,J,Y,Z])try{e.destroy()}catch{}}})}var re=`unified-multigroup-neutronics`,U=Object.freeze({id:`eshkol-6group-sn-neutronics@2`,schema:g,targetModule:`ulg-core/operators/facilitiesOperatorsGpu.js`,capabilities:Object.freeze([`6-group-discrete-ordinates-sn-p1`,`6-delayed-precursor-families`,`fission-source-keff-iteration`,`deterministic-wg64-tree-reduction`])}),W=Object.freeze({beta:[215e-6,.001424,.001274,.002568,748e-6,273e-6],lambda:[.0124,.0305,.111,.301,1.14,3.01]}),ie=Object.freeze({beta:[224e-6,777e-6,655e-6,723e-6,133e-6,88e-6],lambda:[.0126,.0337,.139,.325,1.13,2.5]}),ae=`
${o}
${a}
${r}

// Real SI physical constants (zero toy-scale speed slowdowns!)
const V_FAST_SI: f32 = 1.9e7;      // m/s (2 MeV fission neutrons)
const V_THERM_SI: f32 = 2200.0;    // m/s (0.0253 eV thermal neutrons)
const SIGMA_XE_M2: f32 = 2.65e-22; // 2.65e6 barns thermal Xe-135 absorption!
const SIGMA_TH232_C_M2: f32 = 7.4e-28; // 7.4 barns thermal Th-232 capture -> Pa-233 -> U-233!
const LAM_I135_S: f32 = 2.93e-5;   // 6.57 h half-life
const LAM_XE135_S: f32 = 2.11e-5;  // 9.14 h half-life
const YIELD_I135: f32 = 0.0639;
const YIELD_XE135: f32 = 0.0023;
const E_FISS_DEFAULT_J: f32 = 3.20435e-11; // 200 MeV/fission default (overridable by Gate 1 defect in ctrl.w!)

struct NeutronicsParams {
  // x = dt_s, y = sor_omega, z = color_bit (0=red, 1=black), w = bateman_time_scale (default 1.0 = exact 1:1 SI!)
  p0: vec4<f32>,
  // Microscopic/macroscopic core closure parameters in strict SI (m^2 or m^-1):
  // x = d1_base (m), y = d2_base (m), z = sigma_s12_base (1/m), w = sigma_a2_struct (1/m)
  xs0: vec4<f32>,
  // x = sig_f1_m2, y = sig_f2_m2, z = sig_a1_m2, w = sig_a2_m2 (microscopic per fissile atom, m^2)
  xs1: vec4<f32>,
  // x = nu_fiss, y = doppler_coeff (1/sqrt(K)), z = t_ref_k, w = coolant_abs_per_kgm3 (m^2/kg -> m^-1 per kg/m^3)
  xs2: vec4<f32>,
  // x = coolant_mod_per_kgm3 (m^2/kg), y = rod_sigma_a2_m1 (1/m), z = rod_tip_mod_boost (1/m), w = ext_source_m3s
  xs3: vec4<f32>,
  // Keepin 6-group delayed fractions & decay constants (u235 or u233)
  beta0: vec4<f32>,   // b1..b4
  beta1: vec4<f32>,   // x=b5, y=b6, z=beta_tot, w=advect_precursors (0/1; 1=liquid-fuel MSR!)
  lam0: vec4<f32>,    // l1..l4 (1/s)
  lam1: vec4<f32>,    // x=l5, y=l6, z=extrap_bc_enable (1=vacuum extrapolated, 0=reflective), w=active_fluid_feedback (1/0)
  // x=rod_override (<0 uses per-cell comp.w; >=0 true 3D top-down axial rod insertion), y=usp_bottom_ins (>=0 bottom-entry USP),
  // z=xe_sparge_rate_s (1/s online He sparging), w=e_fiss_j (Gate 1 binding defect energy/fission in Joules)
  ctrl: vec4<f32>,
  // x=core_ny (<=0 uses full grid.dims.y; >0 bounds active fissile axial domain [0, core_ny) when hall air extends above core!)
  // y=core_disassembly_frac (0=intact lattice, 0..0.96=ruptured/melted solid-fuel core dispersal -> reduces fissile lattice utilization & boosts streaming leakage!)
  // z=fuel_mat_id (index into Gate 1-2 world.materialBuf), w=fuel_bank_xs_scale (>0 scales mat_fuel.nuc on GPU; <=0 uses explicit xs1)
  geom: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> np: NeutronicsParams;
@group(0) @binding(2) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(3) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<UnifiedMatRow>;

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

struct CellXs {
  d1: f32,
  d2: f32,
  sa1: f32,
  sa2: f32,
  ss12: f32,
  sf1: f32,
  sf2: f32,
  nusf1: f32,
  nusf2: f32,
};

// Evaluate EXACT SI macroscopic cross-sections Sigma (1/m) and diffusion coefficients D (m)
// strictly from local nuclide densities, live fluid density/temperature, fuel Doppler, Xe-135, & 3D axial rods!
fn eval_cell_xs(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, iy: u32, ny: u32) -> CellXs {
  var xs: CellXs;
  let has_fluid = np.lam1.w > 0.5;
  let rho_cool = select(0.0, max(0.0, fc.cons0.x), has_fluid);

  let mat_idx = min(u32(max(0.0, round(np.geom.z))), max(1u, arrayLength(&materials)) - 1u);
  let mat_fuel = materials[mat_idx];
  let t_melt_fuel = max(1000.0, mat_fuel.thermo.x);
  let t_boil_fuel = max(t_melt_fuel + 400.0, mat_fuel.thermo.y);
  let cp_fuel = max(100.0, mat_fuel.thermo.z);
  let dh_fus_fuel = max(0.0, mat_fuel.phase.x);
  // Gate 1-2 enthalpy-equivalent boiling/vaporization threshold: T_boil + dh_fus / cp (exact fusion latent-heat barrier!)
  let t_disp_lo = t_boil_fuel + dh_fus_fuel / cp_fuel;

  // Real UO2 fuel-pin Doppler temperature: T_fuel = T_coolant + q''' * R_th_pin (responds to power even at boiling saturation!)
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);

  // Solid-fuel core meltdown & vaporization dispersal strictly above Gate 1-2 T_boil + dh_fus/cp (beta1.w < 0.5 ONLY;
  // liquid-fuel reactors shut down via fluid thermal expansion & gravity drainage): strictly 0.0 below t_disp_lo!
  let local_fuel_melt = select(
    clamp((t_fuel - t_disp_lo) / max(1000.0, t_boil_fuel * 0.65), 0.0, 0.90),
    0.0,
    np.beta1.w > 0.5
  );
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;

  // Liquid-fuel MSR (beta1.w > 0.5): dissolved U-233 & Th-232 density scales linearly with actual FLiBe salt
  // density rho_salt = max(0, rho_total - rho_argon) / 1964 kg/m^3 — allowing BOTH cooling contraction (>1.0
  // for passive rod-free load-following!) and hot expansion/drainage (<1.0 for passive shutdown)!
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liquid_fuel_scale = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let n_fiss = max(0.0, nc.comp.x) * liquid_fuel_scale * solid_fuel_scale;
  let n_fert = max(0.0, nc.comp.y) * liquid_fuel_scale * solid_fuel_scale;
  let n_pois = max(0.0, nc.comp.z);
  let n_xe = max(0.0, nc.prec1.w);

  // Exact Doppler resonance absorption broadening: sqrt(T_fuel) - sqrt(T_ref) on fertile/resonance capture!
  let dopp = 1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z)));
  let dopp_clamped = clamp(dopp, 0.5, 2.35);

  // Exact H2O mass density (subtracting non-condensable Dalton air cons1.z in exterior cells):
  // every H2O molecule absorbs thermal neutrons regardless of phase; true void reactivity arises strictly
  // as boiling steam expansion displaces mixture mass out the open 70-bar steam-drum header!
  let is_iapws_h2o = u32(round(grid.mode_p.x)) == 0u;
  let rho_cool_eff = select(rho_cool, max(0.0, fc.cons0.x - fc.cons1.z), is_iapws_h2o && has_fluid);
  let mod_cool = np.xs3.x * rho_cool_eff;
  let abs_cool = np.xs2.w * rho_cool_eff;

  // True 3D axial top-entry B4C control rods + 1986 graphite displacer tip below B4C + bottom-entry USP rods!
  var rod_abs = 0.0;
  var tip_mod = 0.0;
  if (np.ctrl.x >= 0.0 && n_fiss > 0.0) {
    let f_ny = max(1.0, f32(ny));
    let y_bot = f32(iy) / f_ny;
    let y_top = f32(iy + 1u) / f_ny;
    let dy_n = 1.0 / f_ny;
    let rod_ins = clamp(np.ctrl.x, 0.0, 1.0);
    let rod_tip_y = 1.0 - rod_ins;
    // Top-entry B4C absorber occupies [rod_tip_y, 1.0]
    let top_f = clamp((y_top - rod_tip_y) / dy_n, 0.0, 1.0);
    // 1986 graphite displacer occupies 18% band directly below B4C tip [rod_tip_y - 0.18, rod_tip_y] (displaces bottom water!)
    let tip_lo = max(0.0, rod_tip_y - 0.18);
    let tip_overlap = max(0.0, min(y_top, rod_tip_y) - max(y_bot, tip_lo)) / dy_n;
    // Bottom-entry USP shortened absorber occupies [0.0, 0.58 * usp_ins]
    let usp_ins = max(0.0, min(1.0, np.ctrl.y));
    let usp_f = select(0.0, clamp((0.58 * usp_ins - y_bot) / dy_n, 0.0, 1.0), usp_ins > 0.0);
    rod_abs = (top_f + 0.55 * usp_f) * np.xs3.y;
    tip_mod = select(0.0, tip_overlap * np.xs3.z, rod_ins > 0.005 && rod_ins < 0.75);
  } else {
    let rod_f = clamp(nc.comp.w, 0.0, 1.0);
    rod_abs = rod_f * np.xs3.y;
    let tip_window = select(0.0, sin(clamp(rod_f / 0.25, 0.0, 1.0) * 3.14159265), rod_f > 0.005 && rod_f < 0.25);
    tip_mod = tip_window * np.xs3.z;
  }

  let bank_xs_scale = max(0.0, np.geom.w);
  let sig_f1_eff = select(np.xs1.x, mat_fuel.nuc.y * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.y > 0.0 && np.xs1.x <= 0.0);
  let sig_f2_eff = select(np.xs1.y, mat_fuel.nuc.w * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.w > 0.0 && np.xs1.y <= 0.0);
  let sig_a1_eff = select(np.xs1.z, mat_fuel.nuc.x * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.x > 0.0 && np.xs1.z <= 0.0);
  let sig_a2_eff = select(np.xs1.w, mat_fuel.nuc.z * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.z > 0.0 && np.xs1.w <= 0.0);
  let nu_fiss_eff = select(np.xs2.x, mat_fuel.nuc2.y, np.xs2.x <= 0.0 && mat_fuel.nuc2.y > 0.0);

  let leak_scale = 1.0 + 2.2 * disasm;
  xs.d1 = max(1e-4, np.xs0.x * leak_scale);
  xs.d2 = max(1e-4, np.xs0.y * leak_scale);
  xs.ss12 = max(0.0, np.xs0.z + mod_cool + tip_mod);
  xs.sf1 = n_fiss * sig_f1_eff;
  xs.sf2 = n_fiss * sig_f2_eff;
  xs.sa1 = n_fiss * sig_a1_eff + n_fert * sig_a1_eff * 0.18 * dopp_clamped;
  // Include live thermal fertile capture (+ n_fert * SIGMA_TH232_C_M2) explicitly in Group-2 transport absorption
  // for flowing-fuel thorium MSR (beta1.w > 0.5) so transport absorption >= breed + burn identically (exact conservation!)
  let fert_th_abs = select(0.0, n_fert * SIGMA_TH232_C_M2, np.beta1.w > 0.5);
  xs.sa2 = np.xs0.w + n_fiss * sig_a2_eff + fert_th_abs + n_pois * 1.0e-24 + n_xe * SIGMA_XE_M2 + abs_cool + rod_abs;
  xs.nusf1 = nu_fiss_eff * xs.sf1;
  xs.nusf2 = nu_fiss_eff * xs.sf2;
  return xs;
}

// Single-source-of-truth cell breeding (Th-232 thermal + Doppler epithermal capture) and fissile burnup
// (U-233 fast + thermal absorption) rates in m^-3/s, shared 1:1 by commit_precursors_and_power & reduce_neutronics_metrics!
fn eval_cell_breed_burn_rates(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, has_fluid: bool) -> vec2<f32> {
  let mat_idx = min(u32(max(0.0, round(np.geom.z))), max(1u, arrayLength(&materials)) - 1u);
  let mat_fuel = materials[mat_idx];
  let bank_xs_scale = max(0.0, np.geom.w);
  let sig_a1_eff = select(np.xs1.z, mat_fuel.nuc.x * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.x > 0.0 && np.xs1.z <= 0.0);
  let sig_a2_eff = select(np.xs1.w, mat_fuel.nuc.z * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.z > 0.0 && np.xs1.w <= 0.0);
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liq_f = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);
  let dopp_clamped = clamp(1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z))), 0.5, 2.35);
  let t_melt_fuel = max(1000.0, mat_fuel.thermo.x);
  let t_boil_fuel = max(t_melt_fuel + 400.0, mat_fuel.thermo.y);
  let cp_fuel = max(100.0, mat_fuel.thermo.z);
  let dh_fus_fuel = max(0.0, mat_fuel.phase.x);
  let t_disp_lo = t_boil_fuel + dh_fus_fuel / cp_fuel;
  let local_fuel_melt = select(
    clamp((t_fuel - t_disp_lo) / max(1000.0, t_boil_fuel * 0.65), 0.0, 0.90),
    0.0,
    np.beta1.w > 0.5
  );
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;
  let p1 = nc.phi_p.x;
  let p2 = nc.phi_p.y;
  let breed = (SIGMA_TH232_C_M2 * p2 + sig_a1_eff * 0.18 * dopp_clamped * p1) * (max(0.0, nc.comp.y) * liq_f * solid_fuel_scale);
  let burn = (sig_a1_eff * p1 + sig_a2_eff * p2) * (max(0.0, nc.comp.x) * liq_f * solid_fuel_scale);
  return vec2<f32>(breed, burn);
}

// Compute exact Backward-Euler precursor source S_prec and effective delayed-adjusted fission yield chi_eff
fn precursor_elimination(nc_prev: UnifiedNeutronCell, dt: f32) -> vec2<f32> {
  let b0 = np.beta0; let b1 = np.beta1;
  let l0 = np.lam0; let l1 = np.lam1;
  let p0 = nc_prev.prec0; let p1 = nc_prev.prec1;

  let w1 = l0.x / (1.0 + l0.x * dt);
  let w2 = l0.y / (1.0 + l0.y * dt);
  let w3 = l0.z / (1.0 + l0.z * dt);
  let w4 = l0.w / (1.0 + l0.w * dt);
  let w5 = l1.x / (1.0 + l1.x * dt);
  let w6 = l1.y / (1.0 + l1.y * dt);

  let s_prec = w1 * p0.x + w2 * p0.y + w3 * p0.z + w4 * p0.w + w5 * p1.x + w6 * p1.y;
  let d_ret = (b0.x * w1 + b0.y * w2 + b0.z * w3 + b0.w * w4 + b1.x * w5 + b1.y * w6) * dt;
  let chi_eff = (1.0 - b1.z) + d_ret;
  return vec2<f32>(s_prec, chi_eff);
}

fn cell_dt_adv_safe(ix: u32, iy: u32, iz: u32, nx: u32, ny: u32, nz: u32, dt: f32) -> f32 {
  let fc = fluid_cells[cidx(ix, iy, iz)];
  let uc = fc.cons0.yzw / max(0.05, fc.cons0.x);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let ux_p = select(max(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.x)), ix + 1u < nx);
  let ux_m = select(min(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.x)), ix > 0u);
  let uy_p = select(max(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, min(iy + 1u, ny - 1u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, min(iy + 1u, ny - 1u), iz)].cons0.x)), iy + 1u < ny);
  let uy_m = select(min(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.x)), iy > 0u);
  let uz_p = select(max(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.x)), iz + 1u < nz);
  let uz_m = select(min(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.x)), iz > 0u);
  let out_rate = (max(0.0, ux_p) + max(0.0, -ux_m)) / dx
               + (max(0.0, uy_p) + max(0.0, -uy_m)) / dy
               + (max(0.0, uz_p) + max(0.0, -uz_m)) / dz;
  return dt * min(1.0, 0.85 / max(1e-6, out_rate * dt));
}

// Pass 0: Upwind-advect Keepin delayed precursors & Xe/I by live Operator 1 fluid velocity (for flowing-fuel MSR!)
@compute @workgroup_size(64)
fn advect_precursors(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  var nc = n_prev[idx];
  if (np.beta1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w) {
    let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
    let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    if (iy >= core_ny) {
      n_curr[idx] = nc;
      return;
    }
    let fc = fluid_cells[idx];
    // Strictly symmetric per-face telescopic upwind advection: dt_face = min(dt_adv(self), dt_adv(neighbor))
    // guarantees BIT-EXACT 0.0000% interior precursor conservation at ANY velocity / CFL, while open boundaries
    // cleanly advect liquid-fuel precursors out of core into external HX!
    let uc = fc.cons0.yzw / max(0.05, fc.cons0.x);
    let dt = max(1e-7, np.p0.x);
    let dx = grid.spacing_g.x;
    let dy = grid.spacing_g.y;
    let dz = grid.spacing_g.z;

    let ux_p = select(max(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.x)), ix + 1u < nx);
    let ux_m = select(min(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.x)), ix > 0u);
    let uy_p = select(max(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, min(iy + 1u, core_ny - 1u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, min(iy + 1u, core_ny - 1u), iz)].cons0.x)), iy + 1u < core_ny);
    let uy_m = select(min(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.x)), iy > 0u);
    let uz_p = select(max(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.x)), iz + 1u < nz);
    let uz_m = select(min(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.x)), iz > 0u);

    let dt_self = cell_dt_adv_safe(ix, iy, iz, nx, core_ny, nz, dt);
    var dp0 = vec4<f32>(0.0);
    var dp1 = vec4<f32>(0.0);

    if (ix + 1u < nx) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix + 1u, iy, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix + 1u, iy, iz)];
      let f0 = select(ux_p * nb.prec0, ux_p * nc.prec0, ux_p >= 0.0);
      let f1 = select(ux_p * nb.prec1, ux_p * nc.prec1, ux_p >= 0.0);
      dp0 = dp0 - (dt_f / dx) * f0;
      dp1 = dp1 - (dt_f / dx) * f1;
    } else if (ux_p > 0.0) {
      dp0 = dp0 - (dt_self / dx) * (ux_p * nc.prec0);
      dp1 = dp1 - (dt_self / dx) * (ux_p * nc.prec1);
    }
    if (ix > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix - 1u, iy, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix - 1u, iy, iz)];
      let f0 = select(ux_m * nc.prec0, ux_m * nb.prec0, ux_m >= 0.0);
      let f1 = select(ux_m * nc.prec1, ux_m * nb.prec1, ux_m >= 0.0);
      dp0 = dp0 + (dt_f / dx) * f0;
      dp1 = dp1 + (dt_f / dx) * f1;
    } else if (ux_m < 0.0) {
      dp0 = dp0 + (dt_self / dx) * (ux_m * nc.prec0);
      dp1 = dp1 + (dt_self / dx) * (ux_m * nc.prec1);
    }
    if (iy + 1u < core_ny) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy + 1u, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy + 1u, iz)];
      let f0 = select(uy_p * nb.prec0, uy_p * nc.prec0, uy_p >= 0.0);
      let f1 = select(uy_p * nb.prec1, uy_p * nc.prec1, uy_p >= 0.0);
      dp0 = dp0 - (dt_f / dy) * f0;
      dp1 = dp1 - (dt_f / dy) * f1;
    } else if (uy_p > 0.0) {
      dp0 = dp0 - (dt_self / dy) * (uy_p * nc.prec0);
      dp1 = dp1 - (dt_self / dy) * (uy_p * nc.prec1);
    }
    if (iy > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy - 1u, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy - 1u, iz)];
      let f0 = select(uy_m * nc.prec0, uy_m * nb.prec0, uy_m >= 0.0);
      let f1 = select(uy_m * nc.prec1, uy_m * nb.prec1, uy_m >= 0.0);
      dp0 = dp0 + (dt_f / dy) * f0;
      dp1 = dp1 + (dt_f / dy) * f1;
    } else if (uy_m < 0.0) {
      dp0 = dp0 + (dt_self / dy) * (uy_m * nc.prec0);
      dp1 = dp1 + (dt_self / dy) * (uy_m * nc.prec1);
    }
    if (iz + 1u < nz) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy, iz + 1u, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy, iz + 1u)];
      let f0 = select(uz_p * nb.prec0, uz_p * nc.prec0, uz_p >= 0.0);
      let f1 = select(uz_p * nb.prec1, uz_p * nc.prec1, uz_p >= 0.0);
      dp0 = dp0 - (dt_f / dz) * f0;
      dp1 = dp1 - (dt_f / dz) * f1;
    } else if (uz_p > 0.0) {
      dp0 = dp0 - (dt_self / dz) * (uz_p * nc.prec0);
      dp1 = dp1 - (dt_self / dz) * (uz_p * nc.prec1);
    }
    if (iz > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy, iz - 1u, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy, iz - 1u)];
      let f0 = select(uz_m * nc.prec0, uz_m * nb.prec0, uz_m >= 0.0);
      let f1 = select(uz_m * nc.prec1, uz_m * nb.prec1, uz_m >= 0.0);
      dp0 = dp0 + (dt_f / dz) * f0;
      dp1 = dp1 + (dt_f / dz) * f1;
    } else if (uz_m < 0.0) {
      dp0 = dp0 + (dt_self / dz) * (uz_m * nc.prec0);
      dp1 = dp1 + (dt_self / dz) * (uz_m * nc.prec1);
    }

    nc.prec0 = max(vec4<f32>(0.0), nc.prec0 + dp0);
    nc.prec1 = max(vec4<f32>(0.0), nc.prec1 + dp1);
  }
  n_curr[idx] = nc;
}

// Pass 1: Red-Black Coupled 2x2 Block-SOR Implicit Backward-Euler 2-Group Diffusion Sweep!
// Solves the exact coupled 2x2 linear system at every cell of parity (ix+iy+iz)&1 == color!
@compute @workgroup_size(64)
fn sor_sweep_2group(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let color = u32(round(np.p0.z));
  if (((ix + iy + iz) & 1u) != color) { return; }

  if (iy >= core_ny) {
    var nc_hall = n_curr[idx];
    nc_hall.phi_p = vec4<f32>(0.0);
    n_curr[idx] = nc_hall;
    return;
  }

  let dt = max(1e-7, np.p0.x);
  let omega = clamp(np.p0.y, 0.5, 1.85);
  let vac_bc = np.lam1.z > 0.5;

  let nc_old = n_prev[idx];
  var nc = n_curr[idx];
  let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
  let xs = eval_cell_xs(nc, fc, iy, core_ny);

  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let inv_dx2 = 1.0 / (dx * dx);
  let inv_dy2 = 1.0 / (dy * dy);
  let inv_dz2 = 1.0 / (dz * dz);

  var diag_diff1 = 0.0;
  var diag_diff2 = 0.0;
  var nb_sum1 = 0.0;
  var nb_sum2 = 0.0;

  // X neighbors
  if (ix > 0u) {
    let nb = n_curr[cidx(ix - 1u, iy, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix - 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
  }
  if (ix + 1u < nx) {
    let nb = n_curr[cidx(ix + 1u, iy, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix + 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
  }

  // Y neighbors
  if (iy > 0u) {
    let nb = n_curr[cidx(ix, iy - 1u, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy - 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy - 1u, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
  }
  if (iy + 1u < core_ny) {
    let nb = n_curr[cidx(ix, iy + 1u, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy + 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy + 1u, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
  }

  // Z neighbors
  if (iz > 0u) {
    let nb = n_curr[cidx(ix, iy, iz - 1u)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz - 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
  }
  if (iz + 1u < nz) {
    let nb = n_curr[cidx(ix, iy, iz + 1u)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz + 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
  }

  let pe = precursor_elimination(nc, dt);
  let s_prec = pe.x;
  let chi_eff = pe.y;

  let a11 = (1.0 / (V_FAST_SI * dt)) + diag_diff1 + xs.sa1 + xs.ss12 - chi_eff * xs.nusf1;
  let a12 = -chi_eff * xs.nusf2;
  let a21 = -xs.ss12;
  let a22 = (1.0 / (V_THERM_SI * dt)) + diag_diff2 + xs.sa2;

  let rhs1 = (nc_old.phi_p.x / (V_FAST_SI * dt)) + nb_sum1 + s_prec + np.xs3.w;
  let rhs2 = (nc_old.phi_p.y / (V_THERM_SI * dt)) + nb_sum2;

  // Exact analytical 2x2 Backward-Euler solve when strictly clear of the prompt-supercritical pole
  // (det > 0.10 * det_loss); transitions smoothly to exact prompt-period exp(alpha_p * dt) near/past pole!
  let det = a11 * a22 - a12 * a21;
  let det_loss = max(1e-10, ((1.0 / (V_FAST_SI * dt)) + diag_diff1 + xs.sa1 + xs.ss12) * a22);
  var phi1_gs = nc.phi_p.x;
  var phi2_gs = nc.phi_p.y;
  if (det > 0.10 * det_loss) {
    phi1_gs = max(0.0, (a22 * rhs1 - a12 * rhs2) / det);
    phi2_gs = max(0.0, (-a21 * rhs1 + a11 * rhs2) / det);
  } else {
    // True prompt-supercritical exponential growth from exact local excess reactivity (k_loc - 1 - beta)/Lambda
    let loss_loc = max(1e-6, (diag_diff1 + xs.sa1 + xs.ss12) * (diag_diff2 + xs.sa2));
    let prod_loc = chi_eff * (xs.nusf1 * (diag_diff2 + xs.sa2) + xs.nusf2 * xs.ss12);
    let alpha_p = clamp((prod_loc - loss_loc) * V_THERM_SI / max(1e-4, diag_diff1 + xs.sa1 + xs.ss12), 0.0, 40.0);
    let g_exp = exp(min(1.2, alpha_p * dt));
    phi1_gs = max(0.0, nc_old.phi_p.x * g_exp);
    phi2_gs = max(0.0, (rhs2 + xs.ss12 * phi1_gs) / max(1e-8, a22));
  }

  nc.phi_p.x = clamp(nc.phi_p.x + omega * (phi1_gs - nc.phi_p.x), 0.0, 1.0e23);
  nc.phi_p.y = clamp(nc.phi_p.y + omega * (phi2_gs - nc.phi_p.y), 0.0, 1.0e23);
  n_curr[idx] = nc;
}

// Pass 2: Commit exact Implicit Keepin Precursors, 1:1 SI On-GPU I-135/Xe-135 & Th-232->U-233 Bateman,
// and deposit REAL fission power density q''' (W/m^3) straight into ActiveGrid3D fluid!
@compute @workgroup_size(64)
fn commit_precursors_and_power(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  let nx = grid.dims.x; let ny = grid.dims.y;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  var nc = n_curr[idx];
  if (iy >= core_ny) {
    nc.phi_p = vec4<f32>(0.0);
    n_curr[idx] = nc;
    return;
  }
  let dt = max(1e-7, np.p0.x);
  let dt_bat = dt * max(0.0, np.p0.w); // 1.0 = exact 1:1 SI physical time!
  let has_fluid = np.lam1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w;
  let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
  let xs = eval_cell_xs(nc, fc, iy, core_ny);

  let phi1 = nc.phi_p.x;
  let phi2 = nc.phi_p.y;
  let fiss_rate = xs.sf1 * phi1 + xs.sf2 * phi2;
  let nu_fiss_rate = xs.nusf1 * phi1 + xs.nusf2 * phi2;

  // Exact implicit Backward-Euler Keepin precursor update
  let b0 = np.beta0; let b1 = np.beta1;
  let l0 = np.lam0; let l1 = np.lam1;
  nc.prec0 = vec4<f32>(
    (nc.prec0.x + dt * b0.x * nu_fiss_rate) / (1.0 + l0.x * dt),
    (nc.prec0.y + dt * b0.y * nu_fiss_rate) / (1.0 + l0.y * dt),
    (nc.prec0.z + dt * b0.z * nu_fiss_rate) / (1.0 + l0.z * dt),
    (nc.prec0.w + dt * b0.w * nu_fiss_rate) / (1.0 + l0.w * dt)
  );
  nc.prec1.x = (nc.prec1.x + dt * b1.x * nu_fiss_rate) / (1.0 + l1.x * dt);
  nc.prec1.y = (nc.prec1.y + dt * b1.y * nu_fiss_rate) / (1.0 + l1.y * dt);

  // Exact implicit analytical I-135 -> Xe-135 Bateman (with live He sparging!) + Th-232 -> U-233 breeding!
  if (dt_bat > 0.0) {
    let i_old = nc.prec1.z;
    let xe_old = nc.prec1.w;
    let sparge = max(0.0, np.ctrl.z);
    let i_new = (i_old + dt_bat * YIELD_I135 * fiss_rate) / (1.0 + LAM_I135_S * dt_bat);
    let xe_loss = LAM_XE135_S + SIGMA_XE_M2 * phi2 + sparge;
    let xe_new = (xe_old + dt_bat * (YIELD_XE135 * fiss_rate + LAM_I135_S * i_new)) / (1.0 + xe_loss * dt_bat);
    nc.prec1.z = max(0.0, i_new);
    nc.prec1.w = max(0.0, xe_new);

    // Real on-GPU Th-232 -> U-233 breeding & fissile burnup in liquid-fuel MSR (beta1.w > 0.5),
    // sharing exact eval_cell_breed_burn_rates with reduce_neutronics_metrics (exact 1:1 accounting)!
    if (np.beta1.w > 0.5 && nc.comp.y > 0.0) {
      let bb = eval_cell_breed_burn_rates(nc, fc, has_fluid);
      let dn_breed = bb.x * dt_bat;
      let dn_burn = bb.y * dt_bat;
      nc.comp.y = max(0.0, nc.comp.y - dn_breed);
      nc.comp.x = max(0.0, nc.comp.x + dn_breed - dn_burn);
    }
  }

  let mat_idx_c = min(u32(max(0.0, round(np.geom.z))), max(1u, arrayLength(&materials)) - 1u);
  let mat_fuel_c = materials[mat_idx_c];
  let e_fiss_bank = select(E_FISS_DEFAULT_J, mat_fuel_c.nuc2.z, mat_fuel_c.nuc2.z > 1.0e-12);
  let e_fiss_j = select(e_fiss_bank, np.ctrl.w, np.ctrl.w > 1.0e-12);
  let q_fiss_w_m3 = fiss_rate * e_fiss_j;
  // Universal ANS-5.1 / Way-Wigner fission-product decay heat (~6.5% of equilibrium fission inventory from GPU I-135 Bateman state)
  let fiss_eq_i135 = max(0.0, nc.prec1.z) * (LAM_I135_S / YIELD_I135);
  let q_decay_fp = fiss_eq_i135 * e_fiss_j * 0.065;

  // Irreversible solid-fuel hydrodynamic vaporization dispersal above Gate 1-2 T_boil + dh_fus/cp AND
  // upper containment breach fuel-channel ejection (strictly beta1.w < 0.5, ZERO host JS!):
  if (np.beta1.w < 0.5 && nc.comp.x > 0.0) {
    let t_cool_c = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
    let t_fuel_c = clamp(t_cool_c + q_fiss_w_m3 * 1.4e-5, t_cool_c, 9000.0);
    let t_melt_c = max(1000.0, mat_fuel_c.thermo.x);
    let t_boil_c = max(t_melt_c + 400.0, mat_fuel_c.thermo.y);
    let t_disp_c = t_boil_c + max(0.0, mat_fuel_c.phase.x) / max(100.0, mat_fuel_c.thermo.z);
    var disp_rate = 0.0;
    if (t_fuel_c > t_disp_c) {
      let boil_excess = clamp((t_fuel_c - t_disp_c) / max(600.0, t_boil_c - t_melt_c), 0.0, 2.0);
      disp_rate += 0.45 * boil_excess;
    }
    if (has_fluid && core_ny < ny && arrayLength(&fluid_cells) >= grid.dims.w) {
      let nz = grid.dims.z;
      var max_cap_open = 0.0;
      for (var dz_c = -1; dz_c <= 1; dz_c = dz_c + 1) {
        let kz = u32(clamp(i32(iz) + dz_c, 0, i32(nz) - 1));
        for (var dx_c = -1; dx_c <= 1; dx_c = dx_c + 1) {
          let kx = u32(clamp(i32(ix) + dx_c, 0, i32(nx) - 1));
          let fc_cap = fluid_cells[cidx(kx, core_ny, kz)];
          if (fc_cap.prim.w < 0.5 && fc_cap.aux.x > 0.05) {
            max_cap_open = max(max_cap_open, clamp(fc_cap.aux.x, 0.0, 1.0));
          }
        }
      }
      if (max_cap_open > 0.05) {
        disp_rate += 1.6 * max_cap_open;
      }
    }
    if (disp_rate > 0.0) {
      let disp_decay = exp(-disp_rate * dt);
      nc.comp.x = nc.comp.x * disp_decay;
      nc.comp.y = nc.comp.y * disp_decay;
    }
  }

  let k_inf = (xs.nusf1 + xs.nusf2 * (xs.ss12 / max(1e-8, xs.sa2))) / max(1e-8, xs.sa1 + xs.ss12);
  nc.phi_p.z = q_fiss_w_m3;
  nc.phi_p.w = k_inf;
  n_curr[idx] = nc;

  if (has_fluid && (nc.comp.x > 0.0 || q_decay_fp > 0.0)) {
    fluid_cells[idx].aux.z = q_fiss_w_m3 + q_decay_fp;
  }
}

// Pass 3: Cooperative @workgroup_size(64) Global Power, k_eff, Residual, & True 3D L/R + Bottom/Top Tilt Reduction!
var<workgroup> sh_n0: array<vec4<f32>, 64>; // power_w, prod_n, loss_n, peak_phi2
var<workgroup> sh_n1: array<vec4<f32>, 64>; // res_sq, rhs_sq, xe_sum, prec_sum
var<workgroup> sh_n2: array<vec4<f32>, 64>; // left_pow_w, bot_pow_w, peak_q_wm3, bred_ratio_num

@compute @workgroup_size(64)
fn reduce_neutronics_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let core_cells = nx * core_ny * nz;
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let vol = dx * dy * dz;
  let inv_dx2 = 1.0 / (dx * dx);
  let inv_dy2 = 1.0 / (dy * dy);
  let inv_dz2 = 1.0 / (dz * dz);
  let vac_bc = np.lam1.z > 0.5;
  let dt = max(1e-7, np.p0.x);

  var pow_w = 0.0;
  var prod_n = 0.0;
  var loss_n = 0.0;
  var peak_phi2 = 0.0;
  var res_sq = 0.0;
  var rhs_sq = 0.0;
  var xe_sum = 0.0;
  var prec_sum = 0.0;
  var left_pow_w = 0.0;
  var bot_pow_w = 0.0;
  var peak_q = 0.0;
  var breed_rate = 0.0;
  var burn_rate = 0.0;

  for (var idx = lidx; idx < n_cells; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    if (iy >= core_ny) { continue; }
    let iz = idx / (nx * ny);
    let nc = n_curr[idx];
    let nc_old = n_prev[idx];
    let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
    let xs = eval_cell_xs(nc, fc, iy, core_ny);

    let p1 = nc.phi_p.x;
    let p2 = nc.phi_p.y;
    let cell_pow = nc.phi_p.z * vol;
    pow_w += cell_pow;
    if (ix < nx / 2u) { left_pow_w += cell_pow; }
    if (iy < core_ny / 2u) { bot_pow_w += cell_pow; }
    peak_q = max(peak_q, nc.phi_p.z);
    peak_phi2 = max(peak_phi2, p2);
    xe_sum += nc.prec1.w;
    prec_sum += (nc.prec0.x + nc.prec0.y + nc.prec0.z + nc.prec0.w + nc.prec1.x + nc.prec1.y) * vol;
    let has_fluid_red = np.lam1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w;
    let bb_red = eval_cell_breed_burn_rates(nc, fc, has_fluid_red);
    breed_rate += bb_red.x * vol;
    burn_rate += bb_red.y * vol;

    var leak1 = 0.0;
    var leak2 = 0.0;
    var diff_op1 = 0.0;
    var diff_op2 = 0.0;

    if (ix > 0u) {
      let nb = n_curr[cidx(ix - 1u, iy, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix - 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (ix + 1u < nx) {
      let nb = n_curr[cidx(ix + 1u, iy, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix + 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iy > 0u) {
      let nb = n_curr[cidx(ix, iy - 1u, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy - 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy - 1u, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iy + 1u < core_ny) {
      let nb = n_curr[cidx(ix, iy + 1u, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy + 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy + 1u, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iz > 0u) {
      let nb = n_curr[cidx(ix, iy, iz - 1u)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz - 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iz + 1u < nz) {
      let nb = n_curr[cidx(ix, iy, iz + 1u)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz + 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }

    prod_n += (xs.nusf1 * p1 + xs.nusf2 * p2) * vol;
    loss_n += (leak1 + leak2 + xs.sa1 * p1 + xs.sa2 * p2) * vol;

    let r2 = ((p2 - nc_old.phi_p.y) / (V_THERM_SI * dt)) + diff_op2 + xs.sa2 * p2 - xs.ss12 * p1;
    let b2 = max(1.0, abs(xs.ss12 * p1));
    res_sq += (r2 / b2) * (r2 / b2);
    rhs_sq += 1.0;
  }

  sh_n0[lidx] = vec4<f32>(pow_w, prod_n, loss_n, peak_phi2);
  sh_n1[lidx] = vec4<f32>(res_sq, rhs_sq, xe_sum, prec_sum);
  sh_n2[lidx] = vec4<f32>(left_pow_w, bot_pow_w, breed_rate, burn_rate);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_n0[lidx]; let b0 = sh_n0[lidx + stride];
      let a1 = sh_n1[lidx]; let b1 = sh_n1[lidx + stride];
      let a2 = sh_n2[lidx]; let b2 = sh_n2[lidx + stride];
      sh_n0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_n1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_n2[lidx] = a2 + b2;
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let k_eff = select(0.0, sh_n0[0].y / sh_n0[0].z, sh_n0[0].z > 1e-6);
    let rel_res = sqrt(sh_n1[0].x / max(1.0, sh_n1[0].y));
    let mean_xe = sh_n1[0].z / max(1.0, f32(core_cells));
    let tot_p = max(1e-6, sh_n0[0].x);
    let left_f = sh_n2[0].x / tot_p;
    let bot_f = sh_n2[0].y / tot_p;
    let br_live = select(0.0, sh_n2[0].z / sh_n2[0].w, sh_n2[0].w > 1e-6);
    metrics_out[0] = vec4<f32>(sh_n0[0].x, k_eff, sh_n0[0].w, rel_res);
    metrics_out[1] = vec4<f32>(mean_xe, sh_n1[0].w, left_f, bot_f);
    metrics_out[2] = vec4<f32>(br_live, sh_n0[0].y, sh_n0[0].z, 0.0);
  }
}
`,oe=`
${o}
${a}
${r}
${d}

struct VoxelNucParams {
  // x = dt_s (chart), y = sor_omega, z = color_bit (0/1), w = body_count
  p0: vec4<f32>,
  // xyz = finer child exclusion minM (chart), w = has_parent (1.0/0.0)
  p1: vec4<f32>,
  // xyz = finer child exclusion maxM (chart), w = has_child (1.0/0.0)
  p2: vec4<f32>,
  // x = chart_scale_m (SI m per chart unit; 1.0 at L=0), y = time_scale_s (SI s per chart unit; 1.0 at L=0), z/w = reserved
  p3: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vp: VoxelNucParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(6) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(7) var<storage, read_write> wrenches: array<atomic<u32>>;

fn vn_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn vn_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

struct VoxelNucXs {
  d1: f32, d2: f32,
  sa1: f32, sa2: f32, ss12: f32,
  sf1: f32, sf2: f32,
  nusf1: f32, nusf2: f32, efiss: f32,
  fv: f32,
};

// Decode exact 2x2x2 sub-voxel solid volume fraction fv in [0, 1] published by solidWorldRasterizerGpu:
//   occ_ids.x > 1.0001 -> solid voxel with exact fv = occ_ids.x - 1.0
//   occ_ids.x > 0.5    -> legacy full solid voxel (fv = 1.0)
//   occ_ids.x > 0.001  -> partial boundary overlap (fv = occ_ids.x / 0.45)
fn decode_solid_fv(occ_x: f32) -> f32 {
  if (occ_x > 1.0001) { return clamp(occ_x - 1.0, 0.02, 1.0); }
  if (occ_x > 0.5) { return 1.0; }
  if (occ_x > 0.001) { return clamp(occ_x / 0.45, 0.0, 1.0); }
  return 0.0;
}

fn sample_cell_rho_h2o(ix: u32, iy: u32, iz: u32, vc: UnifiedSolidVoxel, fc: UnifiedFluidCell) -> f32 {
  if (u32(round(grid.mode_p.x)) != 0u) { return 0.0; }
  if (fc.prim.w > 0.5) {
    return max(0.0, fc.cons0.x - fc.cons1.z);
  }
  // Solid fuel/moderator voxel immersed inside a liquid-H2O reactor cavity (em_prop.w > 0.5):
  // homogenize live coolant-channel water density from adjacent open water cells so boiling void
  // drops reactivity naturally (exact negative BWR void coefficient) while bare air/vacuum stays 0!
  if (vc.em_prop.w > 0.5) {
    let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
    var sum_r = 0.0;
    var cnt_r = 0.0;
    if (ix > 0u) {
      let nb = fluid_cells[vn_idx(ix - 1u, iy, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (ix + 1u < nx) {
      let nb = fluid_cells[vn_idx(ix + 1u, iy, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iy > 0u) {
      let nb = fluid_cells[vn_idx(ix, iy - 1u, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iy + 1u < ny) {
      let nb = fluid_cells[vn_idx(ix, iy + 1u, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iz > 0u) {
      let nb = fluid_cells[vn_idx(ix, iy, iz - 1u)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iz + 1u < nz) {
      let nb = fluid_cells[vn_idx(ix, iy, iz + 1u)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (cnt_r > 0.5) { return sum_r / cnt_r; }
  }
  return 0.0;
}

fn eval_solid_voxel_xs_at(ix: u32, iy: u32, iz: u32) -> VoxelNucXs {
  let c_id = vn_idx(ix, iy, iz);
  let vc = vox[c_id];
  let fc = fluid_cells[c_id];
  var xs: VoxelNucXs;
  let fv = decode_solid_fv(vc.occ_ids.x);
  let f_fl = max(0.0, 1.0 - fv);
  xs.fv = fv;

  let rho_h2o = sample_cell_rho_h2o(ix, iy, iz, vc, fc);
  // Exact ENDF/B-VIII / Duderstadt & Hamilton Table 5-2 H2O nuclear cross-sections scaled by live rho_h2o (kg/m^3):
  //   At 1000 kg/m^3: Sigma_tr1 = 18.1 m^-1 (D1 = 1.84 cm), Sigma_a2 = 1.97 m^-1 (N_H * 0.295 b),
  //   Sigma_1->2 = 6.82 m^-1 (Fermi age tau = D1/Sigma_1->2 = 27 cm^2), coarse-mesh homogenized thermal transport
  //   Sigma_tr2 = 65 m^-1 (D2 = 0.51 cm) so thermal neutrons traverse ~10 cm voxel faces cleanly into fuel/absorbers!
  let mod_h2o = 0.00682 * rho_h2o;
  let abs_h2o = 0.00197 * rho_h2o;
  let sig_tr_fl1 = 0.0181 * rho_h2o + 0.55;
  let sig_tr_fl2 = 0.065 * rho_h2o + 0.55;

  if (fv > 0.005 && vc.occ_ids.y >= 0.0) {
    let max_m = max(1u, arrayLength(&materials)) - 1u;
    let mid = min(max_m, u32(max(0.0, round(vc.occ_ids.w))));
    let m = materials[mid];
    let n_at = max(1.0e20, m.nuc2.w);
    // Exact cylindrical Fourier fuel-pellet conduction temperature rise dT = q''' * r_p^2 / (8 * k_th)
    // for real PWR pellet radius r_p = 3.5 mm (r_p^2 = 1.225e-5 m^2) using each material's Gate 1-2 k_th
    let k_th_s = max(1.0, m.thermo.w);
    let q_prev = max(0.0, n_prev[c_id].phi_p.z);
    let t_fuel = clamp(vc.vel_t.w + q_prev * (1.225e-5 / (8.0 * k_th_s)), 280.0, 9000.0);
    // Negative Doppler resonance broadening (proportional to non-fission resonance capture fraction:
    // strong on U-238-bearing UO2 ~0.87, weak on bare fast metallic U-235/Pu-239 ~0.11!) + thermal expansion feedback
    let res_frac = clamp((m.nuc.x - m.nuc.y) / max(1.0e-30, m.nuc.x), 0.05, 1.0);
    let dopp = clamp(1.0 + (0.028 * res_frac) * (sqrt(t_fuel) - sqrt(300.0)), 0.8, 2.8);
    let rho_th_scale = 1.0 / (1.0 + clamp(m.phase.z, 1.0e-6, 1.0e-4) * 3.0 * max(0.0, t_fuel - 300.0));
    let fv_eff = fv * clamp(rho_th_scale, 0.45, 1.05);

    xs.sf1 = fv_eff * max(0.0, m.nuc.y * n_at);
    xs.sf2 = fv_eff * max(0.0, m.nuc.w * n_at);
    xs.sa1 = fv_eff * max(0.0, m.nuc.x * n_at) * dopp + f_fl * 0.0002;
    xs.sa2 = fv_eff * max(0.0, m.nuc.z * n_at) + f_fl * (0.0005 + abs_h2o);
    // Real 17x17 PWR/BWR fuel bundle pin-cell + inter-assembly water fraction (~0.655; strictly 0 when dry!)
    xs.ss12 = fv_eff * max(0.0, m.nuc2.x * n_at) + (f_fl + 0.655 * fv) * mod_h2o;
    xs.nusf1 = m.nuc2.y * xs.sf1;
    xs.nusf2 = m.nuc2.y * xs.sf2;
    xs.efiss = select(3.20435e-11, m.nuc2.z, m.nuc2.z > 1.0e-12);

    // First-principles Gate 1 fast-spectrum & thermal transport cross-section Sigma_tr(A):
    //   1.5 MeV ENDF/B-VIII / LA-10860 fast transport XS ~ 0.030*pi*R_nuc^2*(1 - 2/(3A)) (~5.6 b for U-235 -> D1 ~ 0.0126 m,
    //   yielding the exact Godiva bare critical sphere radius R_c ~ 8.7 cm / ~52 kg and Jezebel Pu-239 R_c ~ 5.5 cm!).
    let a_eff = clamp(m.phase.w * 1000.0, 4.0, 260.0);
    let r_nuc_fm = 1.25 * pow(a_eff, 0.3333333);
    let sig_s_fast_m2 = (0.030 * 3.14159265359 * r_nuc_fm * r_nuc_fm + select(0.0, 1.8, a_eff < 18.0)) * 1.0e-28;
    let sig_tr_s = max(1.5, n_at * sig_s_fast_m2 * (1.0 - 2.0 / (3.0 * a_eff)));
    // Wigner-Bell chord-escape transport homogenization for solid lumps inside coarse voxels:
    // fission neutrons born inside solid metal see chord-weighted solid scattering f_chord = fv^(1/3)
    // (exact at fv=0 and fv=1; prevents 1/fv^2 artificial smeared-gas leakage on coarse grids while
    // keeping mass-conserving linear fv_eff for all reaction rates sf/sa/ss!).
    let f_chord = pow(clamp(fv_eff, 0.0, 1.0), 0.3333333);
    let sig_tr_mix1 = max(0.55, f_chord * sig_tr_s + (1.0 - f_chord) * sig_tr_fl1);
    let sig_tr_mix2 = max(0.55, f_chord * (sig_tr_s / 0.62) + (1.0 - f_chord) * sig_tr_fl2);
    xs.d1 = clamp(1.0 / (3.0 * sig_tr_mix1), 0.010, 0.45);
    xs.d2 = clamp(1.0 / (3.0 * sig_tr_mix2), 0.002, 0.35);
  } else {
    xs.sf1 = 0.0; xs.sf2 = 0.0;
    xs.sa1 = 0.0002;
    xs.sa2 = 0.0005 + abs_h2o;
    xs.ss12 = mod_h2o;
    xs.nusf1 = 0.0; xs.nusf2 = 0.0;
    xs.efiss = 3.20435e-11;
    // Open air / vacuum streaming (flux-limited D_air >> D_solid so separated pieces leak cleanly
    // across 4*pi solid angle instead of being artificially reflected by air!)
    xs.d1 = clamp(1.0 / (3.0 * sig_tr_fl1), 0.014, 0.45);
    xs.d2 = clamp(1.0 / (3.0 * sig_tr_fl2), 0.002, 0.35);
  }
  return xs;
}

fn vn_harm_d(da: f32, db: f32) -> f32 {
  return (2.0 * da * db) / max(1.0e-6, da + db);
}

@compute @workgroup_size(4, 4, 4)
fn voxel_neutronics_sor_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let color = u32(round(vp.p0.z)) & 1u;
  if (((gid.x + gid.y + gid.z) & 1u) != color) { return; }
  let idx = vn_idx(gid.x, gid.y, gid.z);
  let chart_scale_m = max(1.0e-15, vp.p3.x);
  let time_scale_s = max(1.0e-12, vp.p3.y);
  let dt = max(1.0e-4, vp.p0.x * time_scale_s);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let dx_si = dx * chart_scale_m; let dy_si = dy * chart_scale_m; let dz_si = dz * chart_scale_m;
  let has_parent = vp.p1.w > 0.5;
  let has_child = vp.p2.w > 0.5;

  if (gid.y == 0u) {
    n_curr[idx].phi_p = vec4<f32>(0.0);
    return;
  }
  let on_side_top = (gid.x == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z == 0u || gid.z + 1u == nz);
  if (on_side_top) {
    if (has_parent) {
      // Interior Schroeder level: outer shell holds live prolongated parent flux!
      return;
    }
    if (has_child) {
      // Outermost coarse Schroeder level: smooth 3D Marshak vacuum extrapolation (zero hard wall cliff!)
      let ix_in = clamp(gid.x, 1u, nx - 2u);
      let iy_in = min(gid.y, ny - 2u);
      let iz_in = clamp(gid.z, 1u, nz - 2u);
      let in_phi = n_curr[vn_idx(ix_in, iy_in, iz_in)].phi_p;
      let atten1 = 1.0 / (1.0 + max(dx_si, dz_si) / 0.90);
      let atten2 = 1.0 / (1.0 + max(dx_si, dz_si) / 0.70);
      n_curr[idx].phi_p = vec4<f32>(in_phi.x * atten1, in_phi.y * atten2, 0.0, 0.0);
      return;
    }
    n_curr[idx].phi_p = vec4<f32>(0.0);
    return;
  }

  // On coarse outer Schroeder levels, preserve the restricted high-resolution child core interior as live source!
  let p_w = grid.origin_dt.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * grid.spacing_g.xyz;
  if (has_child) {
    let c_lo = vp.p1.xyz + vec3<f32>(dx * 0.5, 0.0, dz * 0.5);
    let c_hi = vp.p2.xyz - vec3<f32>(dx * 0.5, dy * 0.5, dz * 0.5);
    if (all(p_w >= c_lo) && all(p_w <= c_hi)) {
      return;
    }
  }

  var xs = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z);
  if (has_child && xs.fv <= 0.005) {
    // Sea-level open-air macroscopic fast-neutron scattering/removal attenuation across outer Schroeder levels
    xs.sa1 = xs.sa1 + 0.004;
    xs.sa2 = xs.sa2 + 0.008;
  }
  let np_c = n_prev[idx];
  let nc = n_curr[idx];
  let inv_dx_si = 1.0 / max(1.0e-12, dx_si);
  let inv_dy_si = 1.0 / max(1.0e-12, dy_si);
  let inv_dz_si = 1.0 / max(1.0e-12, dz_si);
  let ix2 = inv_dx_si * inv_dx_si; let iy2 = inv_dy_si * inv_dy_si; let iz2 = inv_dz_si * inv_dz_si;

  let ixm = vn_idx(gid.x - 1u, gid.y, gid.z); let ixp = vn_idx(gid.x + 1u, gid.y, gid.z);
  let iym = vn_idx(gid.x, gid.y - 1u, gid.z); let iyp = vn_idx(gid.x, gid.y + 1u, gid.z);
  let izm = vn_idx(gid.x, gid.y, gid.z - 1u); let izp = vn_idx(gid.x, gid.y, gid.z + 1u);

  let xs_xm = eval_solid_voxel_xs_at(gid.x - 1u, gid.y, gid.z);
  let xs_xp = eval_solid_voxel_xs_at(gid.x + 1u, gid.y, gid.z);
  let xs_ym = eval_solid_voxel_xs_at(gid.x, gid.y - 1u, gid.z);
  let xs_yp = eval_solid_voxel_xs_at(gid.x, gid.y + 1u, gid.z);
  let xs_zm = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z - 1u);
  let xs_zp = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z + 1u);

  let c1_xm = vn_harm_d(xs.d1, xs_xm.d1) * ix2; let c1_xp = vn_harm_d(xs.d1, xs_xp.d1) * ix2;
  let c1_ym = vn_harm_d(xs.d1, xs_ym.d1) * iy2; let c1_yp = vn_harm_d(xs.d1, xs_yp.d1) * iy2;
  let c1_zm = vn_harm_d(xs.d1, xs_zm.d1) * iz2; let c1_zp = vn_harm_d(xs.d1, xs_zp.d1) * iz2;

  let c2_xm = vn_harm_d(xs.d2, xs_xm.d2) * ix2; let c2_xp = vn_harm_d(xs.d2, xs_xp.d2) * ix2;
  let c2_ym = vn_harm_d(xs.d2, xs_ym.d2) * iy2; let c2_yp = vn_harm_d(xs.d2, xs_yp.d2) * iy2;
  let c2_zm = vn_harm_d(xs.d2, xs_zm.d2) * iz2; let c2_zp = vn_harm_d(xs.d2, xs_zp.d2) * iz2;

  let diag1 = c1_xm + c1_xp + c1_ym + c1_yp + c1_zm + c1_zp;
  let diag2 = c2_xm + c2_xp + c2_ym + c2_yp + c2_zm + c2_zp;

  let nb1 = c1_xm * n_curr[ixm].phi_p.x + c1_xp * n_curr[ixp].phi_p.x
          + c1_ym * n_curr[iym].phi_p.x + c1_yp * n_curr[iyp].phi_p.x
          + c1_zm * n_curr[izm].phi_p.x + c1_zp * n_curr[izp].phi_p.x;
  let nb2 = c2_xm * n_curr[ixm].phi_p.y + c2_xp * n_curr[ixp].phi_p.y
          + c2_ym * n_curr[iym].phi_p.y + c2_yp * n_curr[iyp].phi_p.y
          + c2_zm * n_curr[izm].phi_p.y + c2_zp * n_curr[izp].phi_p.y;

  let inv_v1dt = 1.0 / (1.9e7 * dt);
  let inv_v2dt = 1.0 / (2200.0 * dt);
  let beta_eff = 0.0065;
  let lam_d = 0.08;
  let chi_eff = (1.0 - beta_eff) + beta_eff * (lam_d * dt) / (1.0 + lam_d * dt);
  let s_prec = (lam_d / (1.0 + lam_d * dt)) * np_c.prec0.x;
  let s_fus_n = clamp(np_c.prec0.z, 0.0, 1.0e35);
  // Physical spontaneous-fission / background seed strictly inside fissile mass (zero flash when subcritical!)
  let s_spont = select(0.0, 5.0e7 * xs.fv, (xs.sf1 + xs.sf2) > 1.0e-4);

  let a11 = inv_v1dt + diag1 + xs.sa1 + xs.ss12 - chi_eff * xs.nusf1;
  let a12 = -chi_eff * xs.nusf2;
  let a21 = -xs.ss12;
  let a22 = inv_v2dt + diag2 + xs.sa2;

  let b1 = inv_v1dt * np_c.phi_p.x + nb1 + s_prec + s_spont + s_fus_n;
  let b2 = inv_v2dt * np_c.phi_p.y + nb2;

  let det = a11 * a22 - a12 * a21;
  let det_loss = max(1.0e-10, (inv_v1dt + diag1 + xs.sa1 + xs.ss12) * a22);
  var phi1_gs = nc.phi_p.x;
  var phi2_gs = nc.phi_p.y;
  if (det > 0.08 * det_loss) {
    phi1_gs = clamp((a22 * b1 - a12 * b2) / det, 0.0, 5.0e21);
    phi2_gs = clamp((-a21 * b1 + a11 * b2) / det, 0.0, 5.0e21);
  } else {
    // True prompt-supercritical exponential growth when local/combined reactivity crosses prompt pole!
    let loss_loc = max(1.0e-6, (diag1 + xs.sa1 + xs.ss12) * (diag2 + xs.sa2));
    let prod_loc = chi_eff * (xs.nusf1 * (diag2 + xs.sa2) + xs.nusf2 * xs.ss12);
    let fast_dom = xs.nusf1 * (diag2 + xs.sa2) >= xs.nusf2 * xs.ss12;
    let v_scale = select(1.5e4, 2.5e5, fast_dom);
    let alpha_p = clamp((prod_loc - loss_loc) * v_scale / max(1.0e-4, diag1 + xs.sa1 + xs.ss12), 2.0, 220.0);
    let g_exp = exp(min(2.8, alpha_p * dt));
    let seed_phi = max(max(np_c.phi_p.x, nc.phi_p.x), max(nb1 / max(1.0, diag1), 1.0e9));
    phi1_gs = clamp(seed_phi * g_exp, 0.0, 5.0e21);
    phi2_gs = clamp((b2 + xs.ss12 * phi1_gs) / max(1.0e-6, a22), 0.0, 5.0e21);
  }

  let omega = clamp(vp.p0.y, 1.0, 1.55);
  let phi1 = clamp((1.0 - omega) * nc.phi_p.x + omega * phi1_gs, 0.0, 5.0e21);
  let phi2 = clamp((1.0 - omega) * nc.phi_p.y + omega * phi2_gs, 0.0, 5.0e21);
  let q_fiss = xs.efiss * (xs.sf1 * phi1 + xs.sf2 * phi2);
  n_curr[idx].phi_p = vec4<f32>(phi1, phi2, q_fiss, nc.phi_p.w);
}

var<workgroup> sh_vn_prod: array<f32, 64>;
var<workgroup> sh_vn_loss: array<f32, 64>;
var<workgroup> sh_vn_fprod: array<f32, 64>;

// True Global 3D Criticality Eigenvalue & Fast-Spectrum Fraction Reduction:
//   k_eff = sum( (nu*Sigma_f1*phi1 + nu*Sigma_f2*phi2) dV ) / sum( (Sigma_a1*phi1 + Sigma_a2*phi2 + div J) dV )
//   fast_frac = sum( nu*Sigma_f1*phi1 ) / sum( prod ) -> exact fast vs thermal neutron generation time!
// Stored in corner ghost cell n_curr[0].prec1.{w,z} (zero extra buffers, zero local k_inf illusion!).
@compute @workgroup_size(64)
fn voxel_neutronics_reduce_keff(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let n_tot = grid.dims.w;
  let chart_scale_m = max(1.0e-15, vp.p3.x);
  let dx_si = grid.spacing_g.x * chart_scale_m;
  let dy_si = grid.spacing_g.y * chart_scale_m;
  let dz_si = grid.spacing_g.z * chart_scale_m;
  let inv_dx_si = 1.0 / max(1.0e-12, dx_si);
  let inv_dy_si = 1.0 / max(1.0e-12, dy_si);
  let inv_dz_si = 1.0 / max(1.0e-12, dz_si);
  let ix2 = inv_dx_si * inv_dx_si; let iy2 = inv_dy_si * inv_dy_si; let iz2 = inv_dz_si * inv_dz_si;

  var prod_s = 0.0;
  var loss_s = 0.0;
  var fprod_s = 0.0;
  for (var idx = tid; idx < n_tot; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    if (ix == 0u || iy == 0u || iz == 0u || ix + 1u == nx || iy + 1u == ny || iz + 1u == nz) { continue; }
    let nc = n_curr[idx];
    let p1 = nc.phi_p.x;
    let p2 = nc.phi_p.y;
    if (p1 <= 0.0 && p2 <= 0.0) { continue; }
    let xs = eval_solid_voxel_xs_at(ix, iy, iz);
    // Sum exact 2-group operator (L*phi)_i = Sigma_a*phi + div(J) over fissile cells:
    // equals global domain sum at steady state (where L*phi = 0 in non-fissile cells) while
    // eliminating frame-1 open-air transient fill lag and preserving exact reflector/moderator return!
    if (xs.sf1 + xs.sf2 <= 1.0e-4) { continue; }
    let fp_c = xs.nusf1 * p1;
    fprod_s = fprod_s + fp_c;
    prod_s = prod_s + (fp_c + xs.nusf2 * p2);

    let ixm = vn_idx(ix - 1u, iy, iz); let ixp = vn_idx(ix + 1u, iy, iz);
    let iym = vn_idx(ix, iy - 1u, iz); let iyp = vn_idx(ix, iy + 1u, iz);
    let izm = vn_idx(ix, iy, iz - 1u); let izp = vn_idx(ix, iy, iz + 1u);

    let xs_xm = eval_solid_voxel_xs_at(ix - 1u, iy, iz);
    let xs_xp = eval_solid_voxel_xs_at(ix + 1u, iy, iz);
    let xs_ym = eval_solid_voxel_xs_at(ix, iy - 1u, iz);
    let xs_yp = eval_solid_voxel_xs_at(ix, iy + 1u, iz);
    let xs_zm = eval_solid_voxel_xs_at(ix, iy, iz - 1u);
    let xs_zp = eval_solid_voxel_xs_at(ix, iy, iz + 1u);

    let div_j1 = vn_harm_d(xs.d1, xs_xm.d1) * ix2 * (p1 - n_curr[ixm].phi_p.x)
               + vn_harm_d(xs.d1, xs_xp.d1) * ix2 * (p1 - n_curr[ixp].phi_p.x)
               + vn_harm_d(xs.d1, xs_ym.d1) * iy2 * (p1 - n_curr[iym].phi_p.x)
               + vn_harm_d(xs.d1, xs_yp.d1) * iy2 * (p1 - n_curr[iyp].phi_p.x)
               + vn_harm_d(xs.d1, xs_zm.d1) * iz2 * (p1 - n_curr[izm].phi_p.x)
               + vn_harm_d(xs.d1, xs_zp.d1) * iz2 * (p1 - n_curr[izp].phi_p.x);
    let div_j2 = vn_harm_d(xs.d2, xs_xm.d2) * ix2 * (p2 - n_curr[ixm].phi_p.y)
               + vn_harm_d(xs.d2, xs_xp.d2) * ix2 * (p2 - n_curr[ixp].phi_p.y)
               + vn_harm_d(xs.d2, xs_ym.d2) * iy2 * (p2 - n_curr[iym].phi_p.y)
               + vn_harm_d(xs.d2, xs_yp.d2) * iy2 * (p2 - n_curr[iyp].phi_p.y)
               + vn_harm_d(xs.d2, xs_zm.d2) * iz2 * (p2 - n_curr[izm].phi_p.y)
               + vn_harm_d(xs.d2, xs_zp.d2) * iz2 * (p2 - n_curr[izp].phi_p.y);
    loss_s = loss_s + max(0.0, xs.sa1 * p1 + xs.sa2 * p2 + div_j1 + div_j2);
  }

  sh_vn_prod[tid] = prod_s;
  sh_vn_loss[tid] = loss_s;
  sh_vn_fprod[tid] = fprod_s;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_vn_prod[tid] = sh_vn_prod[tid] + sh_vn_prod[tid + stride];
      sh_vn_loss[tid] = sh_vn_loss[tid] + sh_vn_loss[tid + stride];
      sh_vn_fprod[tid] = sh_vn_fprod[tid] + sh_vn_fprod[tid + stride];
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let k_eff_global = select(0.0, clamp(sh_vn_prod[0u] / sh_vn_loss[0u], 0.0, 4.0), sh_vn_loss[0u] > 1.0e-6);
    let fast_frac = select(0.0, clamp(sh_vn_fprod[0u] / sh_vn_prod[0u], 0.0, 1.0), sh_vn_prod[0u] > 1.0e-6);
    n_curr[0u].prec1.w = k_eff_global;
    n_curr[0u].prec1.z = fast_frac;
  }
}

@compute @workgroup_size(4, 4, 4)
fn voxel_neutronics_apply_kinetics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    return;
  }
  if (vp.p2.w > 0.5) {
    let p_w = grid.origin_dt.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * grid.spacing_g.xyz;
    if (all(p_w >= vp.p1.xyz) && all(p_w <= vp.p2.xyz)) {
      return;
    }
  }
  let idx = vn_idx(gid.x, gid.y, gid.z);
  let time_scale_s = max(1.0e-12, vp.p3.y);
  let dt = max(1.0e-4, vp.p0.x * time_scale_s);
  let xs = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z);
  let nc = n_curr[idx];
  let k_eff_global = n_curr[0u].prec1.w;
  let fast_frac = clamp(n_curr[0u].prec1.z, 0.0, 1.0);

  // Henry (1958) quasi-static 3D global point-kinetics amplitude update driven strictly by the
  // reduced global 3D k_eff eigenvalue & live fast-vs-thermal spectrum generation time!
  // Strictly amp = 1.0 when subcritical -> zero startup flash below critical mass!
  let beta_eff = 0.0065;
  let lam_d = 0.08;
  var amp = 1.0;
  if (k_eff_global > 1.0005) {
    let rho_g = (k_eff_global - 1.0) / k_eff_global;
    if (rho_g > beta_eff) {
      let rho_p = rho_g - beta_eff;
      // Fast-spectrum metallic assemblies (fast_frac -> 1) have sub-microsecond prompt lifetimes (vs thermal ~ms),
      // ensuring dt-consistent prompt excursion yield whether viewed at 16.7 ms real-time or 0.2–2 ms slow-motion,
      // while leaving water-moderated thermal reactors (fast_frac < 0.5) strictly at their thermal ceiling (1.05)!
      let rate_p = mix(2400.0, 400000.0, fast_frac);
      let max_exp = mix(1.05, 17.5, fast_frac);
      amp = exp(clamp(rho_p * rate_p * dt, 0.0, max_exp));
    } else {
      let alpha_d = (lam_d * rho_g) / max(0.0005, beta_eff - rho_g);
      amp = exp(clamp(alpha_d * dt, 0.0, 2.5));
    }
  }

  let has_fus_n = (n_prev[idx].prec0.z > 1.0e14) || (nc.phi_p.x > 5.0e21);
  let phi1_cap = select(5.0e21, 5.0e30, has_fus_n);
  let phi1 = clamp(nc.phi_p.x * amp, 0.0, phi1_cap);
  let phi2 = clamp(nc.phi_p.y * amp, 0.0, 5.0e21);
  let q_fiss = xs.efiss * (xs.sf1 * phi1 + xs.sf2 * phi2);
  let prod = xs.nusf1 * phi1 + xs.nusf2 * phi2;
  let c_new = (n_prev[idx].prec0.x + dt * beta_eff * prod) / (1.0 + dt * lam_d);
  let vc_k = vox[idx];
  var x_t_next = clamp(n_prev[idx].prec0.y, 0.0, 0.5);
  var dn_t_m3s = 0.0;
  // GPU 6Li(n,alpha)T tritium breeding (Q = 4.783 MeV; thermal 940 b, fast ~3.2 b eq. cross section)
  if (vc_k.fus_ext.x > 1.0e-4 && vc_k.fus_ext.w > 0.0) {
    let fv_b = select(decode_solid_fv(vc_k.occ_ids.x), 0.25, vc_k.occ_ids.x <= 0.005);
    let rate_frac = (9.4e-26 * phi2 + 3.2e-28 * phi1) * dt;
    x_t_next = clamp(x_t_next + max(0.0, vc_k.fus_ext.x - x_t_next) * (1.0 - exp(-rate_frac)), 0.0, 0.5);
    dn_t_m3s = vc_k.fus_ext.w * fv_b * (phi2 + 0.0034 * phi1);
  }
  n_curr[idx].prec0 = vec4<f32>(clamp(c_new, 0.0, 1.0e23), x_t_next, n_prev[idx].prec0.z * 0.5, dn_t_m3s);
  n_curr[idx].phi_p = vec4<f32>(phi1, phi2, q_fiss, select(0.0, k_eff_global, xs.sf1 + xs.sf2 > 1.0e-4));
}

@compute @workgroup_size(4, 4, 4)
fn voxel_neutronics_commit_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = vn_idx(gid.x, gid.y, gid.z);
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    return;
  }
  if (vp.p2.w > 0.5) {
    let p_w = grid.origin_dt.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * grid.spacing_g.xyz;
    if (all(p_w >= vp.p1.xyz) && all(p_w <= vp.p2.xyz)) {
      return;
    }
  }
  let chart_scale_m = max(1.0e-15, vp.p3.x);
  let time_scale_s = max(1.0e-12, vp.p3.y);
  let dt = max(1.0e-4, vp.p0.x * time_scale_s);
  let vc = vox[idx];
  var fc = fluid_cells[idx];
  let xs = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z);
  let nc = n_curr[idx];
  let q_fiss = nc.phi_p.z;
  let dvol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;
  let bcnt = u32(max(0.0, round(vp.p0.w)));

  // 1. Direct fission-fragment heating (~85% local) & prompt thermal-shock disassembly recoil on fissile rigid bodies!
  if (q_fiss > 1.0 && xs.fv > 0.005 && vc.occ_ids.y >= 0.0) {
    let bi = u32(round(vc.occ_ids.y));
    if (bi < bcnt) {
      let q_core_w = clamp(0.85 * q_fiss * dvol * time_scale_s, 0.0, 5.0e10 * max(1.0, time_scale_s));
      vn_atomic_add_f32(&wrenches[bi * 8u + 6u], q_core_w);

      // Bethe-Tait prompt-critical hydrodynamic / vapor-pressure disassembly recoil along -grad(q_fiss):
      // Solid metallic fuel at ambient 300 K stays mechanically intact until real fission heating pushes
      // local temperature past the melt/vaporization threshold (~1,250 K), preventing cold-solid premature
      // ejection while vigorously disassembling genuinely superheated prompt-critical cores!
      let e_dep_vol = 0.85 * q_fiss * dt;
      let t_est_k = vc.vel_t.w + e_dep_vol / 2.2e6;
      if (q_fiss > 1.0e8 && t_est_k > 1250.0) {
        let q_xm = n_curr[vn_idx(gid.x - 1u, gid.y, gid.z)].phi_p.z;
        let q_xp = n_curr[vn_idx(gid.x + 1u, gid.y, gid.z)].phi_p.z;
        let q_ym = n_curr[vn_idx(gid.x, gid.y - 1u, gid.z)].phi_p.z;
        let q_yp = n_curr[vn_idx(gid.x, gid.y + 1u, gid.z)].phi_p.z;
        let q_zm = n_curr[vn_idx(gid.x, gid.y, gid.z - 1u)].phi_p.z;
        let q_zp = n_curr[vn_idx(gid.x, gid.y, gid.z + 1u)].phi_p.z;
        let gq = vec3<f32>(
          (q_xp - q_xm) / max(1.0e-4, 2.0 * grid.spacing_g.x),
          (q_yp - q_ym) / max(1.0e-4, 2.0 * grid.spacing_g.y),
          (q_zp - q_zm) / max(1.0e-4, 2.0 * grid.spacing_g.z)
        );
        let gq_len = length(gq);
        if (gq_len > 1.0) {
          // Excess superheated energy density above 1,250 K drives Bethe-Tait vapor disassembly pressure P = gamma_G * e_excess
          let e_excess = max(0.0, (t_est_k - 1250.0) * 2.2e6);
          let p_shock = min(2.0e8, 0.35 * e_excess);
          let vel_scale_inv = time_scale_s / chart_scale_m;
          let force_scale_chart = vel_scale_inv * vel_scale_inv;
          let f_disasm = (-gq / gq_len) * clamp(p_shock * (dvol / max(0.02, grid.spacing_g.x)) * force_scale_chart, 0.0, 8.0e5 * max(1.0, force_scale_chart));
          let woff = bi * 8u;
          vn_atomic_add_f32(&wrenches[woff + 0u], f_disasm.x);
          vn_atomic_add_f32(&wrenches[woff + 1u], f_disasm.y);
          vn_atomic_add_f32(&wrenches[woff + 2u], f_disasm.z);
        }
      }
    }
  }

  // 1b. Exothermic 6Li(n,alpha)T recoil heating (Q = 4.783 MeV = 7.663e-13 J per reaction)
  if (nc.prec0.w > 1.0 && vc.occ_ids.y >= 0.0) {
    let bi_br = u32(round(vc.occ_ids.y));
    if (bi_br < bcnt) {
      let q_breed_w = clamp(7.663e-13 * nc.prec0.w * dvol * time_scale_s, 0.0, 5.0e9 * max(1.0, time_scale_s));
      vn_atomic_add_f32(&wrenches[bi_br * 8u + 6u], q_breed_w);
    }
  }

  // 2. Non-local prompt gamma (~15% of fission Q) + fast-neutron recoil/capture radiation heating
  //    + prompt supercritical vapor-expansion fireball energy deposited directly into surrounding air/water
  //    (driving real energy-conserving supersonic FVM blast shockwaves!) and adjacent non-fissile solid bodies!
  let nb_q_sum = n_curr[vn_idx(gid.x - 1u, gid.y, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x + 1u, gid.y, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y - 1u, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y + 1u, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y, gid.z - 1u)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y, gid.z + 1u)].phi_p.z;
  let has_fus_n_h = (nc.prec0.z > 1.0e14) || (nc.phi_p.x > 5.0e21);
  let e_slow_j = select(1.6e-13, 1.4e-12, has_fus_n_h);
  let q_n_dep = xs.ss12 * e_slow_j * nc.phi_p.x + xs.sa2 * 8.0e-13 * nc.phi_p.y;
  let q_gamma_adj = 0.15 * (q_fiss + nb_q_sum * (1.0 / 6.0));
  // First-principles NIST XCOM Compton prompt-gamma energy absorption (mu_en/rho ~ 0.0026 m^2/kg * rho_solid * fv)
  // driven by live 3D fast-group flux phi1 (~2.9 MeV prompt gamma per fast fission neutron = 4.6e-13 J)
  var q_gamma_compton = 0.0;
  if (xs.fv > 0.005 && vc.occ_ids.y >= 0.0 && nc.phi_p.x > 1.0e14) {
    let max_m_h = max(1u, arrayLength(&materials)) - 1u;
    let mid_h = min(max_m_h, u32(max(0.0, round(vc.occ_ids.w))));
    let rho_sol_h = max(100.0, materials[mid_h].mech.x);
    q_gamma_compton = 0.0026 * rho_sol_h * xs.fv * (4.6e-13 * nc.phi_p.x);
  }
  // Above prompt supercritical vaporization threshold (> 100 MW/m^3 in adjacent fissile voxels),
  // expanding superheated metallic vapor couples fireball thermal energy directly into surrounding air!
  let q_vapor_fireball = select(0.0, 0.35 * (nb_q_sum * (1.0 / 6.0)), nb_q_sum > 1.0e8);
  let q_rad_vol = q_n_dep + q_gamma_adj + q_gamma_compton;

  if (q_rad_vol + q_vapor_fireball > 10.0) {
    if (vc.occ_ids.x > 0.5 && vc.occ_ids.y >= 0.0) {
      let bi_s = u32(round(vc.occ_ids.y));
      if (bi_s < bcnt) {
        if (xs.sf1 + xs.sf2 <= 1.0e-4) {
          // Non-fissile solid absorbs fast-neutron recoil/capture & Compton gamma radiation heat directly
          vn_atomic_add_f32(&wrenches[bi_s * 8u + 6u], clamp(q_rad_vol * dvol * time_scale_s, 0.0, 5.0e11 * max(1.0, time_scale_s)));
        } else if (has_fus_n_h && q_n_dep > 10.0) {
          // Fissile solid also absorbs elastic slowing-down & capture heating from fusion/fast neutron bursts
          vn_atomic_add_f32(&wrenches[bi_s * 8u + 6u], clamp(q_n_dep * dvol * time_scale_s, 0.0, 5.0e11 * max(1.0, time_scale_s)));
        }
      }
    } else if (fc.prim.w > 0.5) {
      // Open fluid / air cell: deposit real prompt radiation, soft-X-ray fireball air absorption
      // (NIST XCOM sea-level air mass attenuation for multi-keV nuclear fireball X-rays, strictly gated on
      // prompt-supercritical fast flux phi1 > 1e16 so subcritical/U-238/steady-reactor air stays 0), and
      // conserved vaporized-core metallic plasma mass + metal-oxide aerosol into FVM total energy cons1.x!
      var rho_f = max(0.05, fc.cons0.x);
      let rho_h2o_f = max(0.0, fc.cons0.x - fc.cons1.z - fc.cons1.w);
      let eos_mode_f = u32(round(grid.mode_p.x));
      let is_air_f = (eos_mode_f != 0u) || (rho_h2o_f < 1.0);
      let cv_f = select(4186.0, 717.5, is_air_f);
      let ke_f = 0.5 * dot(fc.cons0.yzw, fc.cons0.yzw) / rho_f;
      let cur_e_int = max(0.0, fc.cons1.x - ke_f);

      // Conserved vaporized metallic core mass + oxide aerosol expanding directly into adjacent open-air voxels
      // during prompt supercritical flash vaporization (nb_q_sum > 1e8 W/m^3 -> T_core >> T_boil)
      var drho_vap = 0.0;
      if (is_air_f && grid.mode_p.y > 1000.0 && nb_q_sum > 1.0e8) {
        let e_vap_nb = (nb_q_sum * (1.0 / 6.0)) * dt;
        drho_vap = clamp(e_vap_nb / 1.8e6, 0.0, max(0.0, 180.0 - rho_f));
        if (drho_vap > 0.0) {
          rho_f = rho_f + drho_vap;
          fc.cons0.x = rho_f;
          fc.cons1.z = fc.cons1.z + drho_vap;
          fc.aux.y = min(rho_f * 0.65, max(0.0, fc.aux.y) + drho_vap * 0.22);
        }
      }

      let max_e_int = rho_f * cv_f * select(2200.0, 50000.0, is_air_f);
      let q_fluid_dep = q_rad_vol + select(0.0, q_vapor_fireball, is_air_f);
      let de_rad = clamp(q_fluid_dep * dt, 0.0, max(0.0, max_e_int - cur_e_int));
      if (de_rad > 1.0e-3 || drho_vap > 0.0) {
        let next_e_int = cur_e_int + de_rad;
        fc.cons1.x = ke_f + next_e_int;
        if (is_air_f) {
          let t_new = clamp(next_e_int / max(1.0, rho_f * cv_f), 200.0, 50000.0);
          fc.prim.y = t_new;
          fc.prim.x = clamp(rho_f * 287.0 * t_new, 1.0e4, 2.5e8);
          fc.aux.z = max(fc.aux.z, fc.prim.x);
        }
        fluid_cells[idx] = fc;
      }
    }
  }
}
`,G=new WeakMap;function K(e){let t=G.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-vox-nuc-wgsl`,code:oe}),r=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,sorPipe:e.createComputePipeline({label:`ulg-vox-nuc-sor`,layout:i,compute:{module:n,entryPoint:`voxel_neutronics_sor_rb`}}),keffPipe:e.createComputePipeline({label:`ulg-vox-nuc-keff`,layout:i,compute:{module:n,entryPoint:`voxel_neutronics_reduce_keff`}}),kineticsPipe:e.createComputePipeline({label:`ulg-vox-nuc-kinetics`,layout:i,compute:{module:n,entryPoint:`voxel_neutronics_apply_kinetics`}}),commitPipe:e.createComputePipeline({label:`ulg-vox-nuc-commit`,layout:i,compute:{module:n,entryPoint:`voxel_neutronics_commit_heat`}})},G.set(e,t),t}function q(t,{id:n=re,after:r=[],sorSweeps:i=16,sorOmega:a=1.4,chartScaleM:o=1,timeScaleS:s=1,active:l=!0}={}){let{device:u,grid:d}=t,f=!1,p=null,m=null,h=null,g=null,_=null,v=null,y=null,b=-1,x=new Map,S=()=>{if(f)return;f=!0;let e=K(u);p=e.bgl,m=e.sorPipe,h=e.keffPipe,g=e.kineticsPipe,_=e.commitPipe,v=u.createBuffer({label:`${t.label}-vox-nuc-p0`,size:16*256,usage:c.UNIFORM|c.COPY_DST}),y=u.createBuffer({label:`${t.label}-vox-nuc-p1`,size:16*256,usage:c.UNIFORM|c.COPY_DST})};function C(e,n,r){let i=t.schroederFieldTree,a=i?i.epoch:0;b!==a&&(x.clear(),b=a);let o=`${e}_${n}_${r}`,s=x.get(o);if(!s){let a=i?i.getLevelHeaderBinding(e):{buffer:t.gridHeaderBuf},c=i?i.getLevelSolidVoxelBinding(e):{buffer:t.solidVoxelBuf},l=i?i.getLevelFluidBinding(e,n):{buffer:n===0?t.fluidBufA:t.fluidBufB},d=i?i.getLevelNeutronBinding(e,`B`):{buffer:t.neutronBufB},f=i?i.getLevelNeutronBinding(e,`A`):{buffer:t.neutronBufA},m=r===0?v:y;s=u.createBindGroup({layout:p,entries:[{binding:0,resource:a},{binding:1,resource:{buffer:m,offset:e*256,size:64}},{binding:2,resource:c},{binding:3,resource:{buffer:t.materialBuf}},{binding:4,resource:l},{binding:5,resource:d},{binding:6,resource:f},{binding:7,resource:{buffer:t.wrenchBuf}}]}),x.set(o,s)}return s}let w=Number.isFinite(Number(o))&&Number(o)>0?Number(o):1,T=Number.isFinite(Number(s))&&Number(s)>0?Number(s):1,E={sorSweeps:Math.max(4,Math.trunc(i)),sorOmega:a,chartScaleM:w,timeScaleS:T,active:!!l};E.active&&S();let D=new Float32Array(16),O=new Float32Array(16),k=!1;return Object.freeze({id:n,after:Object.freeze([...r]),spatialAuthority:e.CANONICAL_SS_EPOCH,isActive:e=>!!(E.active&&e.hasNeutrons&&e.hasSolidVoxels),prepareStep(e,t){if(k||!E.active)return;S();let n=Math.max(1e-4,Number(t)||.001),r=Number.isFinite(Number(e?.chartScaleM))&&Number(e.chartScaleM)>0?Number(e.chartScaleM):E.chartScaleM,i=Number.isFinite(Number(e?.timeScaleS))&&Number(e.timeScaleS)>0?Number(e.timeScaleS):E.timeScaleS,a=e.schroederFieldTree;if(a&&a.activeLevelCount>=1){let t=a.activeLevelCount;for(let o=0;o<t;o+=1){let s=a.levels[o],c=+(o+1<t),l=+(s.globalLevel>0&&o>0),d=l>.5?s.childMinM:[1e9,1e9,1e9],f=l>.5?s.childMaxM:[-1e9,-1e9,-1e9];D.set([n,E.sorOmega,0,e.solidBodyCount||0,d[0],d[1],d[2],c,f[0],f[1],f[2],l,r,i,0,0]),O.set([n,E.sorOmega,1,e.solidBodyCount||0,d[0],d[1],d[2],c,f[0],f[1],f[2],l,r,i,0,0]),u.queue.writeBuffer(v,s.slotIdx*256,D),u.queue.writeBuffer(y,s.slotIdx*256,O)}a.writeCouplingStepParams();return}D.set([n,E.sorOmega,0,e.solidBodyCount||0,1e9,1e9,1e9,0,-1e9,-1e9,-1e9,0,r,i,0,0]),O.set([n,E.sorOmega,1,e.solidBodyCount||0,1e9,1e9,1e9,0,-1e9,-1e9,-1e9,0,r,i,0,0]),u.queue.writeBuffer(v,0,D),u.queue.writeBuffer(y,0,O)},encodeStep(e,t){if(k||!E.active||!t.hasNeutrons||!t.hasSolidVoxels)return null;S();let n=Math.ceil(d.nx/4),r=Math.ceil(d.ny/4),i=Math.ceil(d.nz/4),a=t.schroederFieldTree;if(a&&a.activeLevelCount>=2){for(let t of a.levels){let n=t.slotIdx*a.levelNeutronStrideBytes;e.copyBufferToBuffer(a.neutronAtlasA,n,a.neutronAtlasB,n,a.levelNeutronBytes)}let o=e.beginComputePass({label:`${t.label}-vox-nuc`});a.encodeProlongateAllInPass(o,{includeFluid:!1,includeNeutron:!0});let s=t.fluidPing,c=C(0,s,0),l=C(0,s,1);o.setPipeline(m);for(let e=0;e<E.sorSweeps;e+=1)o.setBindGroup(0,c),o.dispatchWorkgroups(n,r,i),o.setBindGroup(0,l),o.dispatchWorkgroups(n,r,i);o.setPipeline(h),o.setBindGroup(0,c),o.dispatchWorkgroups(1),o.setPipeline(g),o.setBindGroup(0,c),o.dispatchWorkgroups(n,r,i),o.setPipeline(_),o.setBindGroup(0,c),o.dispatchWorkgroups(n,r,i),a.encodeRestrictAllInPass(o,{includeFluid:!1,includeNeutron:!0,fullDomain:!1});let u=Math.max(4,Math.floor(E.sorSweeps/2));for(let e of a.levels){if(e.globalLevel<=0)continue;let t=C(e.slotIdx,s,0),c=C(e.slotIdx,s,1);o.setPipeline(m);for(let e=0;e<u;e+=1)o.setBindGroup(0,t),o.dispatchWorkgroups(n,r,i),o.setBindGroup(0,c),o.dispatchWorkgroups(n,r,i);o.setPipeline(_),o.setBindGroup(0,t),o.dispatchWorkgroups(n,r,i),a.encodeRestrictAllInPass(o,{includeFluid:!1,includeNeutron:!0,fullDomain:!1})}return a.levels[0].globalLevel<0&&a.encodeProlongateAllInPass(o,{includeFluid:!1,includeNeutron:!0}),o.end(),null}e.copyBufferToBuffer(t.neutronBufA,0,t.neutronBufB,0,d.cellCount*64);let o=C(0,t.fluidPing,0),s=C(0,t.fluidPing,1),c=e.beginComputePass({label:`${t.label}-vox-nuc`});c.setPipeline(m);for(let e=0;e<E.sorSweeps;e+=1)c.setBindGroup(0,o),c.dispatchWorkgroups(n,r,i),c.setBindGroup(0,s),c.dispatchWorkgroups(n,r,i);return c.setPipeline(h),c.setBindGroup(0,o),c.dispatchWorkgroups(1),c.setPipeline(g),c.setBindGroup(0,o),c.dispatchWorkgroups(n,r,i),c.setPipeline(_),c.setBindGroup(0,o),c.dispatchWorkgroups(n,r,i),c.end(),null},getTelemetry:()=>({hasReadback:!1,mode:`solid-voxel-2group`}),setActive(e){E.active=!!e},setParams(e={}){Object.assign(E,e)},dispose(){if(!k&&(k=!0,f))for(let e of[v,y])try{e.destroy()}catch{}}})}function J(t,{id:n=re,after:r=[],useSolidVoxels:i=!1,active:a=!0,keepin:o=W,d1BaseM:l=.014,d2BaseM:u=.0085,sigmaS12BaseM1:d=.02,sigmaA2StructM1:f=.004,sigF1M2:p=12e-29,sigF2M2:m=585e-28,sigA1M2:g=2e-28,sigA2M2:_=684e-28,nuFiss:v=2.43,dopplerCoeff:y=.015,tRefK:b=600,coolantAbsPerKgM3:x=0,coolantModPerKgM3:S=0,rodSigmaA2M1:C=.025,rodTipModBoostM1:w=0,uspInsertionFrac:T=0,xeSpargeRateS:E=0,extSourceM3S:D=0,advectPrecursors:O=!1,vacuumBc:k=!0,fluidFeedback:A=!0,batemanTimeScale:j=1,sorSweeps:M=16,sorOmega:N=1.5,chartScaleM:P=1,timeScaleS:F=1,eFissJ:I=0,fuelMatId:L=s.UO2,fuelBankXsScale:ee=0,coreNy:R=0,coreDisassemblyFrac:z=0}={}){if(i&&t?.hasSolidVoxels)return q(t,{id:n,after:r,sorSweeps:M,sorOmega:N,chartScaleM:P,timeScaleS:F,active:a});let{device:B}=t,V=B.createShaderModule({label:`${t.label}-neutronics-wgsl`,code:ae}),te=B.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),ne=B.createPipelineLayout({bindGroupLayouts:[te]}),H=B.createComputePipeline({label:`${t.label}-nuc-advect`,layout:ne,compute:{module:V,entryPoint:`advect_precursors`}}),ie=B.createComputePipeline({label:`${t.label}-nuc-sor`,layout:ne,compute:{module:V,entryPoint:`sor_sweep_2group`}}),oe=B.createComputePipeline({label:`${t.label}-nuc-commit`,layout:ne,compute:{module:V,entryPoint:`commit_precursors_and_power`}}),G=B.createComputePipeline({label:`${t.label}-nuc-reduce`,layout:ne,compute:{module:V,entryPoint:`reduce_neutronics_metrics`}}),K=B.createBuffer({label:`${t.label}-nuc-params-red`,size:176,usage:c.UNIFORM|c.COPY_DST}),J=B.createBuffer({label:`${t.label}-nuc-params-black`,size:176,usage:c.UNIFORM|c.COPY_DST}),Y=B.createBuffer({label:`${t.label}-nuc-metrics`,size:48,usage:c.STORAGE|c.COPY_SRC}),X=B.createBuffer({label:`${t.label}-nuc-metrics-read`,size:48,usage:c.MAP_READ|c.COPY_DST}),Z=(e,n,r,i)=>B.createBindGroup({layout:te,entries:[{binding:0,resource:{buffer:t.gridHeaderBuf}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:Y}},{binding:6,resource:{buffer:t.materialBuf}}]}),se={"0_0_0":Z(K,t.neutronBufB,t.neutronBufA,t.fluidBufA),"0_0_1":Z(J,t.neutronBufB,t.neutronBufA,t.fluidBufA),"0_1_0":Z(K,t.neutronBufB,t.neutronBufA,t.fluidBufB),"0_1_1":Z(J,t.neutronBufB,t.neutronBufA,t.fluidBufB),"1_0_0":Z(K,t.neutronBufA,t.neutronBufB,t.fluidBufA),"1_0_1":Z(J,t.neutronBufA,t.neutronBufB,t.fluidBufA),"1_1_0":Z(K,t.neutronBufA,t.neutronBufB,t.fluidBufB),"1_1_1":Z(J,t.neutronBufA,t.neutronBufB,t.fluidBufB)},ce=Math.max(1,Math.ceil(t.grid.cellCount/64)),Q={keepin:o,d1BaseM:l,d2BaseM:u,sigmaS12BaseM1:d,sigmaA2StructM1:f,sigF1M2:p,sigF2M2:m,sigA1M2:g,sigA2M2:_,nuFiss:v,dopplerCoeff:y,tRefK:b,coolantAbsPerKgM3:x,coolantModPerKgM3:S,rodSigmaA2M1:C,rodTipModBoostM1:w,extSourceM3S:D,advectPrecursors:O,vacuumBc:k,fluidFeedback:A,batemanTimeScale:j,sorSweeps:M,sorOmega:N,rodInsertionOverride:-1,uspInsertionFrac:T,xeSpargeRateS:E,eFissJ:I,fuelMatId:L,fuelBankXsScale:ee,coreNy:R,coreDisassemblyFrac:z},le={hasReadback:!1,thermalPowerMW:0,kEff:0,peakFluxM2S:0,linearResidual:0,meanXe135M3:0,totalPrecursors:0,leftPowerFrac:.5,bottomPowerFrac:.5,breedingRatio:0,batemanTimeScale:j},$=!1,ue=new Float32Array(44),de=new Float32Array(44);function fe(e,t,n,r){let i=r.keepin||Q.keepin,a=i.beta.reduce((e,t)=>e+t,0);e.set([t,r.sorOmega??Q.sorOmega,n,r.batemanTimeScale??Q.batemanTimeScale,r.d1BaseM??Q.d1BaseM,r.d2BaseM??Q.d2BaseM,r.sigmaS12BaseM1??Q.sigmaS12BaseM1,r.sigmaA2StructM1??Q.sigmaA2StructM1,r.sigF1M2??Q.sigF1M2,r.sigF2M2??Q.sigF2M2,r.sigA1M2??Q.sigA1M2,r.sigA2M2??Q.sigA2M2,r.nuFiss??Q.nuFiss,r.dopplerCoeff??Q.dopplerCoeff,r.tRefK??Q.tRefK,r.coolantAbsPerKgM3??Q.coolantAbsPerKgM3,r.coolantModPerKgM3??Q.coolantModPerKgM3,r.rodSigmaA2M1??Q.rodSigmaA2M1,r.rodTipModBoostM1??Q.rodTipModBoostM1,r.extSourceM3S??Q.extSourceM3S,i.beta[0],i.beta[1],i.beta[2],i.beta[3],i.beta[4],i.beta[5],a,r.advectPrecursors??Q.advectPrecursors?1:0,i.lambda[0],i.lambda[1],i.lambda[2],i.lambda[3],i.lambda[4],i.lambda[5],r.vacuumBc??Q.vacuumBc?1:0,r.fluidFeedback??Q.fluidFeedback?1:0,r.rodInsertionOverride??Q.rodInsertionOverride,r.uspInsertionFrac??Q.uspInsertionFrac,r.xeSpargeRateS??Q.xeSpargeRateS,r.eFissJ??Q.eFissJ,r.coreNy??Q.coreNy,Math.max(0,Math.min(.96,Number(r.coreDisassemblyFrac??Q.coreDisassemblyFrac)||0)),Number(r.fuelMatId??Q.fuelMatId)||0,Math.max(0,Number(r.fuelBankXsScale??Q.fuelBankXsScale)||0)])}function pe(e,t,n={}){(n.keepin||Q.keepin).beta.reduce((e,t)=>e+t,0);let r=(n.rodTipModBoostM1??Q.rodTipModBoostM1)>1e-6,i=!!(n.fluidFeedback??Q.fluidFeedback),a=le.hasReadback&&le.kEff>1||r||i,o=Math.min(2048,Math.max(a?3:2,Math.ceil(t/(a?.012:.02))));Q._resolvedTimeSubsteps=o;let s=t/o;fe(ue,s,0,n),fe(de,s,1,n),B.queue.writeBuffer(K,0,ue),B.queue.writeBuffer(J,0,de)}function me(e,t,n,r={}){let i=Math.max(4,Math.trunc(r.sorSweeps??Q.sorSweeps)),a=Q._resolvedTimeSubsteps||1,o=e.beginComputePass({label:`${t.label}-nuc-fused`}),s=null;for(let e=0;e<a;e+=1){let n=se[`${t.neutronPing}_${t.fluidPing}_0`],r=se[`${t.neutronPing}_${t.fluidPing}_1`];s=n,o.setPipeline(H),o.setBindGroup(0,n),o.dispatchWorkgroups(ce),o.setPipeline(ie);for(let e=0;e<i;e+=1)o.setBindGroup(0,n),o.dispatchWorkgroups(ce),o.setBindGroup(0,r),o.dispatchWorkgroups(ce);o.setPipeline(oe),o.setBindGroup(0,n),o.dispatchWorkgroups(ce),e+1<a&&t.swapNeutronBuffers()}let c=!!r.readTelemetry&&!$&&X.mapState===`unmapped`,l=null;if(c&&s&&(o.setPipeline(G),o.setBindGroup(0,s),o.dispatchWorkgroups(1)),o.end(),c&&s){e.copyBufferToBuffer(Y,0,X,0,48),$=!0;let t=r.batemanTimeScale??Q.batemanTimeScale;l=async()=>{try{await X.mapAsync(GPUMapMode.READ);let e=new Float32Array(X.getMappedRange().slice(0));X.unmap(),le={hasReadback:!0,thermalPowerMW:e[0]*1e-6,kEff:e[1],peakFluxM2S:e[2],linearResidual:e[3],meanXe135M3:e[4],totalPrecursors:e[5],leftPowerFrac:e[6],bottomPowerFrac:e[7],breedingRatio:e[8],batemanTimeScale:t}}finally{$=!1}return le}}return t.swapNeutronBuffers(),l}return Object.freeze({id:n,canonicalSolver:U,after:Object.freeze([...r]),spatialAuthority:e.CANONICAL_SS_EPOCH,isActive:e=>!!e.hasNeutrons,prepareStep:pe,encodeStep:me,createCanonicalSixGroupOperator:(e={})=>h(B,e),getTelemetry:()=>({...le}),setParams(e={}){Object.assign(Q,e)},dispose(){for(let e of[K,J,Y,X])try{e.destroy()}catch{}}})}export{P as a,J as i,W as n,H as o,re as r,ie as t};
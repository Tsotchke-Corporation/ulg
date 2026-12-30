import{I as e,P as t,d as n,k as r,m as i,o as a}from"./peercomputeCore-D4iLzH_C.js";import{d as o,f as s}from"./managedGpuDevice-SEMtv7Gn.js";import{t as c}from"./ClosureRegistry-BI7-KDuu.js";import{n as l,t as u}from"./ulgExoWebTuiBridge-DQKXgvNP.js";import{Pt as d,h as f,jt as p}from"./lawAdapterContract-BD2LSImo.js";import{E as m,Rt as h,Vt as g,ct as _,ft as v,lt as y,zt as b}from"./materialDynamicsBank-DLKCAJ9c.js";import{c as x,m as S,u as C}from"./ulgEngineeringMaterialResolver-BXCtk9Wv.js";import{i as w,n as T,r as E}from"./ulgPeerComputeCapabilities-r5RQifvu.js";import{r as D}from"./eshkolLiveLawPanel-YdOxrhwT.js";import{n as O,r as k,t as A}from"./webgpuCompat-Dy0OYpFG.js";import{t as j}from"./ulgMaterialPbrWgsl-Gm4CTjh5.js";import{L as M,M as ee,N as te,V as N,c as ne,i as re,k as P,l as ie,m as ae,n as F,t as oe,u as se}from"./workshopMaterialPhysics-B73Xv3E8.js";import{a as I,c as ce,o as le,r as ue,s as de,t as L}from"./ulgMaterialPolytopeSelector-CuLh_4u4.js";/* empty css                      */import{$ as fe,$t as pe,A as me,An as he,At as ge,B as _e,Bn as ve,Bt as ye,Cn as be,Ct as xe,D as Se,Dn as Ce,Dt as we,En as Te,Et as Ee,F as De,Fn as R,Ft as Oe,G as z,Gt as ke,H as Ae,Hn as je,Ht as Me,I as Ne,In as Pe,It as Fe,J as Ie,Jt as Le,K as Re,Kt as ze,L as Be,Ln as Ve,Lt as He,M as Ue,Mn as We,Mt as Ge,N as Ke,Nn as qe,Nt as Je,O as Ye,On as B,Ot as Xe,P as Ze,Pn as Qe,Pt as $e,Q as et,Qt as tt,R as nt,Rn as rt,Rt as it,S as at,Sn as ot,St as st,T as ct,Tn as lt,Tt as ut,U as dt,Ut as ft,V as pt,Vn as mt,Vt as ht,W as gt,Wt as V,X as _t,Xt as vt,Y as H,Yt as yt,Z as bt,Zt as xt,_n as St,_t as Ct,a as wt,an as Tt,at as Et,b as Dt,bn as Ot,c as kt,cn as At,ct as jt,d as Mt,dn as Nt,dt as Pt,en as Ft,et as It,f as Lt,fn as Rt,ft as zt,g as Bt,gn as Vt,gt as Ht,h as Ut,hn as Wt,ht as Gt,i as Kt,in as qt,it as Jt,jn as Yt,jt as Xt,k as Zt,kn as Qt,kt as $t,l as en,ln as tn,lt as nn,m as rn,mn as an,mt as on,n as sn,nn as cn,nt as ln,o as un,on as dn,ot as fn,pn,pt as mn,q as hn,qt as gn,r as _n,rn as vn,rt as yn,s as bn,sn as xn,st as Sn,tn as Cn,tt as wn,u as Tn,un as En,ut as Dn,vn as On,vt as kn,wn as An,wt as jn,xn as Mn,y as Nn,yn as Pn,z as Fn,zn as In,zt as Ln}from"./workshopAstrophysicsBridge-aElqe5No.js";import{A as Rn,E as zn,F as Bn,I as Vn,L as Hn,P as Un,_ as Wn,j as Gn,v as Kn,z as qn}from"./compressibleMultiphaseFvmGpu-DyauCLxk.js";import{n as Jn,r as Yn,t as Xn}from"./unifiedWorldRenderer-BPITF0Rm.js";import{C as Zn,S as Qn,_ as $n,a as er,b as tr,c as nr,d as rr,f as ir,g as ar,h as or,i as sr,l as cr,m as lr,n as ur,o as dr,p as fr,r as pr,s as mr,t as hr,u as gr,v as _r,w as vr,x as yr,y as br}from"./ulgNuclearInfrastructureRenderer-8MqEh8Qi.js";import{D as xr,K as Sr,L as Cr,M as wr,N as Tr,S as Er,U as Dr,V as Or,_ as kr,a as Ar,c as jr,i as Mr,s as Nr,t as Pr,v as Fr}from"./organismSdfMorphogenesisGpu-B-OXGYTv.js";import{c as Ir,i as Lr,l as Rr,o as zr,r as Br}from"./organicMolecularGraphGpu-CoTCrfdr.js";import{c as Vr,f as Hr,i as Ur}from"./orbitalPointCloudWebGpu-BzCgkBBI.js";import{t as Wr}from"./spinLatticeMagnetismWebGpu-yNvavgLA.js";var Gr={p:`pos`,s:`scale`,r:`rotDeg`,m:`magnetizationT`,v:`initVel`,w:`initAngVel`},Kr={"inp-temp":`tempK`,"inp-coil":`coilCurrentA`,"inp-inner":`innerRadiusRatio`,"inp-teeth":`teeth`};function qr(e){let t=dt(e);if(!Number.isFinite(t))throw RangeError(`Enter a number.`);return t}function Jr(e,{id:t,value:n,checked:r,materialSpec:i}){let a=/^inp-([psrmvw])([xyz])$/.exec(t);if(a){let t=Gr[a[1]],r=`xyz`.indexOf(a[2]),i=t===`pos`||t===`scale`,o=i?Je(n):qr(n);if(i&&(!Number.isFinite(o)||Math.abs(o)>1e26))throw RangeError(`Enter a length in metres or include a unit, such as 5 mm.`);if(t===`scale`){if(e.customMesh)throw RangeError(`Use Scale on the canvas to resize a mesh.`);if(o<1e-16||o>Se)throw RangeError(`Enter a positive half extent within the Workshop scale range.`)}return{shared:!i&&t!==`rotDeg`,apply:e=>({[t]:e[t].map((e,t)=>t===r?o:e)})}}if(Object.hasOwn(Kr,t)){let e=Kr[t],r=qr(n);return{shared:e===`tempK`||e===`coilCurrentA`,apply:()=>({[e]:r})}}switch(t){case`inp-part-name`:return{apply:()=>({name:n.trim()||e.name})};case`sel-part-shape`:return{apply:()=>({shape:n,customMesh:n===`CustomMesh`?e.customMesh||Me(e):null})};case`inp-density`:{let e=n.trim()===``?null:qr(n);if(e!=null&&(e<1e-30||e>0xde0b6b3a7640000))throw RangeError(`Enter a positive density within range or leave it blank to use the material density.`);return{shared:!0,apply:()=>({densityKgM3:e})}}case`sel-part-mat`:return{shared:!0,apply:e=>({material:n,isotope:i?i.isotope:e.material===n?e.isotope:null,polytopeId:i?i.polytopeId:e.material===n?e.polytopeId:null})};case`sel-part-isotope`:return{shared:!0,apply:()=>({isotope:n||null})};case`sel-part-polytope`:return{shared:!0,apply:()=>({polytopeId:n||null})};case`chk-part-static`:return{shared:!0,apply:()=>({isStatic:r})};case`inp-part-weld`:return{shared:!0,apply:()=>({weldGroupId:n.trim()||null})};case`sel-cavity`:return{shared:!0,apply:()=>({cavityFill:n})};default:throw Error(`Unknown Workshop property `+t)}}function Yr(e,t,n,r){let i=Jr(e[t],r);return e.map((e,r)=>r!==t&&!(i.shared&&n.has(r))?e:et({...e,...i.apply(e)},r))}var Xr=`ulg.workshop.eshkol-distilled-closure.v1`,Zr=`ulg.se3.taylor-surrogate.v1`,Qr=Object.freeze([`temperatureK`,`initialOmegaRadS`]),$r=`ULG_ERR_ENVELOPE_EXIT`,ei=Object.freeze([`I1`,`I2`,`J`,`T_norm`,`grad_T_norm`,`p_hydro`,`vonMises`,`v_rel_norm`]),ti=new Set([`name`,`label`,`material`,`materialName`,`materialLabel`,`scenario`,`id`,`tag`,`tags`,`title`,`description`,`weldGroupId`,`preset`,`presetId`,`category`,`notes`,`metadata`,`author`,`displayName`]),ni=new ArrayBuffer(8),ri=new Float64Array(ni),ii=new BigUint64Array(ni);function ai(e){if(!Number.isFinite(e))return e;if(e===0)return Number.MIN_VALUE;ri[0]=e;let t=ii[0];return t=e>0?t+1n:t-1n,ii[0]=t,ri[0]}function oi(e){if(!Number.isFinite(e))return e;if(e===0)return-Number.MIN_VALUE;ri[0]=e;let t=ii[0];return t=e>0?t-1n:t+1n,ii[0]=t,ri[0]}function si(e,t){if(!Array.isArray(e)||e.length<2||typeof e[0]!=`number`||typeof e[1]!=`number`||!Number.isFinite(e[0])||!Number.isFinite(e[1])||e[0]>e[1])throw RangeError(`${t}: expected finite ordered interval [lo, hi]`)}function ci(e,t){return si(e,`iaAdd`),si(t,`iaAdd`),[oi(e[0]+t[0]),ai(e[1]+t[1])]}function li(e,t){si(e,`iaMul`),si(t,`iaMul`);let n=e[0]*t[0],r=e[0]*t[1],i=e[1]*t[0],a=e[1]*t[1];return[oi(Math.min(n,r,i,a)),ai(Math.max(n,r,i,a))]}function ui(e,t){if(si(e,`iaDiv`),si(t,`iaDiv`),t[0]<=0&&t[1]>=0)throw RangeError(`iaDiv: denominator interval [${t[0]}, ${t[1]}] contains zero`);return li(e,[oi(1/t[1]),ai(1/t[0])])}function di(e,t){if(si(e,`iaIPow`),!Number.isInteger(t)||t<0)throw RangeError(`iaIPow: exponent must be non-negative integer, got ${t}`);if(t===0)return[1,1];if(t===1)return[e[0],e[1]];if(t%2==0&&e[0]<=0&&e[1]>=0){let n=Math.max(Math.abs(e[0]),Math.abs(e[1])),r=[n,n];for(let e=1;e<t;e+=1)r=li(r,[n,n]);return[0,r[1]]}let n=[e[0],e[1]];for(let r=1;r<t;r+=1)n=li(n,e);return n}function fi(e){if(typeof e!=`object`||!e)return e;if(Array.isArray(e))return e.map(fi);if(ArrayBuffer.isView(e))return Array.from(e);let t={};for(let n of Object.keys(e))ti.has(n)||(t[n]=fi(e[n]));return t}function pi(e,t=!0){if(!e)return t?[[1,0,0],[0,1,0],[0,0,1]]:[[0,0,0],[0,0,0],[0,0,0]];if(Array.isArray(e)&&e.length===9&&typeof e[0]==`number`)return[[e[0],e[1],e[2]],[e[3],e[4],e[5]],[e[6],e[7],e[8]]];if(Array.isArray(e)&&e.length===3&&Array.isArray(e[0]))return[[Number(e[0][0]),Number(e[0][1]),Number(e[0][2])],[Number(e[1][0]),Number(e[1][1]),Number(e[1][2])],[Number(e[2][0]),Number(e[2][1]),Number(e[2][2])]];throw RangeError(`Expected 3x3 matrix or flat 9-element array`)}function mi(e,t){let n=[[0,0,0],[0,0,0],[0,0,0]];for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1)n[r][i]=e[r][0]*t[0][i]+e[r][1]*t[1][i]+e[r][2]*t[2][i];return n}function hi(e){return[[e[0][0],e[1][0],e[2][0]],[e[0][1],e[1][1],e[2][1]],[e[0][2],e[1][2],e[2][2]]]}function gi(e){return e[0][0]*(e[1][1]*e[2][2]-e[1][2]*e[2][1])-e[0][1]*(e[1][0]*e[2][2]-e[1][2]*e[2][0])+e[0][2]*(e[1][0]*e[2][1]-e[1][1]*e[2][0])}function _i(e){return e[0][0]+e[1][1]+e[2][2]}function vi(e,{tRef:t=300,tScale:n=300}={}){let r=fi(e||{}),i=pi(r.F,!0),a=r.C?pi(r.C,!0):mi(hi(i),i),o=mi(a,a),s=_i(a),c=_i(o),l=s,u=.5*(s*s-c),d=r.J===void 0?gi(i):Number(r.J),f=((r.T===void 0?r.temperatureK===void 0?t:Number(r.temperatureK):Number(r.T))-t)/n,p=Array.isArray(r.gradT)?r.gradT:[0,0,0],m=Math.hypot(Number(p[0]),Number(p[1]),Number(p[2])),h=0,g=0;if(r.sigma){let e=pi(r.sigma,!1),t=_i(e)/3;h=r.pHydro===void 0?-t:Number(r.pHydro);let n=0;for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1){let a=e[r][i]-(r===i?t:0);n+=a*a}g=Math.sqrt(1.5*n)}else{h=r.pHydro===void 0?0:Number(r.pHydro);let e=.5*(s-3)/3,t=0;for(let n=0;n<3;n+=1)for(let r=0;r<3;r+=1){let i=.5*(a[n][r]-+(n===r))-(n===r?e:0);t+=i*i}g=Math.sqrt(1.5*t)}let _=Array.isArray(r.vRel)?r.vRel:[0,0,0],v=Math.hypot(Number(_[0]),Number(_[1]),Number(_[2])),y=[l,u,d,f,m,h,g,v],b=typeof d==`number`&&Number.isFinite(d)&&d>0,x=b&&Number.isFinite(t)&&Number.isFinite(n)&&n>0&&y.every(e=>typeof e==`number`&&Number.isFinite(e));return{I1:l,I2:u,J:d,T_norm:f,grad_T_norm:m,p_hydro:h,vonMises:g,v_rel_norm:v,positiveJacobian:b,vector:y,allFinite:x}}function yi(e,t){let n=[],r=Array(e).fill(0);function i(t,a){if(t===e){n.push(r.slice());return}for(let e=0;e<=a;e+=1)r[t]=e,i(t+1,a-e)}return i(0,t),n.sort((e,t)=>e.reduce((e,t)=>e+t,0)-t.reduce((e,t)=>e+t,0)),n}function bi(e,t){let n=1;for(let r=0;r<t.length;r+=1){let i=t[r];i===1?n*=e[r]:i===2?n*=e[r]*e[r]:i>2&&(n*=e[r]**+i)}return n}function xi(e,t){let n=t.length,r=e.map((e,n)=>[...e,t[n]]);for(let e=0;e<n;e+=1){let t=e,i=Math.abs(r[e][e]);for(let a=e+1;a<n;a+=1){let n=Math.abs(r[a][e]);n>i&&(i=n,t=a)}if(i<1e-15)throw RangeError(`Singular normal matrix at col ${e}`);if(t!==e){let n=r[e];r[e]=r[t],r[t]=n}let a=r[e][e];for(let t=e;t<=n;t+=1)r[e][t]/=a;for(let t=0;t<n;t+=1){if(t===e)continue;let i=r[t][e];if(i!==0)for(let a=e;a<=n;a+=1)r[t][a]-=i*r[e][a]}}return r.map(e=>e[n])}function Si(e,t,n=1e-8){let r=e.length,i=e[0].length,a=Array.from({length:i},()=>Array(i).fill(0)),o=Array(i).fill(0);for(let n=0;n<r;n+=1){let r=e[n],s=t[n];for(let e=0;e<i;e+=1){let t=r[e];o[e]+=t*s;for(let n=e;n<i;n+=1)a[e][n]+=t*r[n]}}for(let e=0;e<i;e+=1){for(let t=0;t<e;t+=1)a[e][t]=a[t][e];e>0&&(a[e][e]+=n)}return xi(a,o)}function Ci(e,t,n){let r=0;for(let i=0;i<t.length;i+=1)r+=n[i]*bi(e,t[i]);return r}function wi(e,t){let n=[0,0],r=[-1,1];for(let i=0;i<e.length;i+=1){let a=t[i];if(a===0)continue;let o=[a,a];for(let t=0;t<e[i].length;t+=1)e[i][t]>0&&(o=li(o,di(r,e[i][t])));n=ci(n,o)}return n}function Ti(e){if(typeof e!=`number`||!Number.isFinite(e))throw RangeError(`Cannot emit non-finite Eshkol float literal: ${e}`);if(Object.is(e,-0)||e===0)return`0.0`;let t=e.toPrecision(17);return t.includes(`.`)||t.includes(`e`)||t.includes(`E`)?t:`${t}.0`}function Ei(e){let t=String(e.lawId||`ulg-se3-surrogate`).replace(/[^a-zA-Z0-9_-]/g,`-`),n=e.activeIndices.map(e=>ei[e].replace(/_/g,`-`)),[r,i]=e.taylorModel.remainder,a=e=>{let t=[];for(let n=0;n<e.length;n+=1)for(let r=0;r<e[n];r+=1)t.push(`u${n}`);return t.length===0?null:t.length===1?t[0]:`(* ${t.join(` `)})`},o=(e,t)=>{let n=[];for(let r=0;r<e.length;r+=1){if(Math.abs(t[r])<1e-15)continue;let i=a(e[r]),o=Ti(Number(t[r]));n.push(i?`(* ${o} ${i})`:o)}return n.length===0?`0.0`:n.length===1?n[0]:`(+ ${n.join(` `)})`},s=[`;; ULG 2.0 Certified SE(3)-Invariant Taylor-Model Surrogate Law`,`;; Remainder Enclosure I_rem = [${Ti(r)}, ${Ti(i)}]`,`(require core.ad.rigorous_taylor_models)`,`(define (${t} ${n.join(` `)})`,`  (let* (`];for(let t=0;t<e.activeIndices.length;t+=1){let r=n[t],i=oi(e.domainBox.min[t]),a=ai(e.domainBox.max[t]),o=e.domainBox.center[t],c=e.domainBox.radius[t];s.push(`         (in-box-${t} (and (>= ${r} ${Ti(i)}) (<= ${r} ${Ti(a)})))`),s.push(`         (u${t} (/ (- ${r} ${Ti(o)}) ${Ti(c)}))`)}let c=e.activeIndices.length===1?`in-box-0`:`(and ${e.activeIndices.map((e,t)=>`in-box-${t}`).join(` `)})`,l=o(e.numBasis,e.numCoeffs),u=e.representation===`pade`&&Array.isArray(e.denBasis);u&&s.push(`         (pade-den (+ 1.0 ${o(e.denBasis,e.denCoeffs)}))`);let d=u?`(and ${c} (>= (abs pade-den) 0.05))`:c,f=u?`(/ ${l} pade-den)`:l;return s.push(`        )`),s.push(`    (if (not ${d}) '${$r} ${f})))`),s.join(`
`)+`
`}function Di(e,t){let n=e.length,r=n>0?e[0].u.length:1,i=2*Math.sqrt(r);if(n<2)return{fillDistance:i,estimatedHessianBound:0};let a=(e,t)=>{let n=0;for(let r=0;r<e.length;r+=1){let i=e[r]-t[r];n+=i*i}return n},o=e.map(e=>t(e.u)-e.y),s=0;for(let t=0;t<n;t+=1){let r=1/0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=a(e[t].u,e[i].u);n<r&&(r=n)}if(Number.isFinite(r)){let e=Math.sqrt(r);e>s&&(s=e)}}let c=Math.min(i,Math.max(.5*s,1e-12)),l=Math.max(1e-6,.5*s),u=Array(n).fill(0);for(let t=0;t<n;t+=1){let r=0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=Math.sqrt(a(e[t].u,e[i].u));if(n<l)continue;let s=Math.abs(o[i]-o[t])/n;s>r&&(r=s)}u[t]=r}let d=0;for(let t=0;t<n;t+=1)for(let r=t+1;r<n;r+=1){let n=Math.sqrt(a(e[t].u,e[r].u));if(n<l)continue;let i=Math.abs(u[r]-u[t])/n;i>d&&(d=i)}return{fillDistance:c,estimatedHessianBound:d}}function Oi(e,{lawId:t=`ulg:se3-constitutive-surrogate`,order:n=2,representation:r=`polynomial`,padeDenOrder:i=1,ridgeLambda:a=1e-8,maxRelError:o=.05,holdoutFraction:s=.25,lipschitzHessianBound:c=null,tRef:l=300,tScale:u=300,outputUnit:d=`Pa`,observable:f=`constitutive_response`}={}){if(!Array.isArray(e)||e.length<4)throw RangeError(`distillSe3Surrogate requires at least 4 PDE trajectory samples`);if(typeof o!=`number`||!Number.isFinite(o)||o<0)throw RangeError(`Invalid maxRelError tolerance: ${o}`);if(c!==null&&(typeof c!=`number`||!Number.isFinite(c)||c<0))throw RangeError(`Invalid lipschitzHessianBound: ${c}`);let p=e.map((e,t)=>{let n=Number(e.target??e.y);if(!Number.isFinite(n))throw RangeError(`Non-finite target at sample ${t}`);let r=vi(e.state??e,{tRef:l,tScale:u});if(!r.allFinite)throw RangeError(`Non-finite or invalid SE(3) invariant at sample ${t}`);return{vec:r.vector,y:n}}),m=Array(ei.length).fill(1/0),h=Array(ei.length).fill(-1/0);for(let e of p)for(let t=0;t<ei.length;t+=1)e.vec[t]<m[t]&&(m[t]=e.vec[t]),e.vec[t]>h[t]&&(h[t]=e.vec[t]);let g=[];for(let e=0;e<ei.length;e+=1)h[e]-m[e]>1e-12&&g.push(e);g.length===0&&g.push(0);let _=g.map(e=>m[e]),v=g.map(e=>h[e]>m[e]+1e-12?h[e]:m[e]+1),y=g.map((e,t)=>.5*(_[t]+v[t])),b=g.map((e,t)=>.5*(v[t]-_[t])),x=e=>g.map((t,n)=>(e[t]-y[n])/b[n]),S=Number.isFinite(s)&&s>0?Math.min(.5,Math.max(.25,s)):.25,C=p.length-2,w=Math.max(1,Math.min(C,Math.floor(p.length*S))),T=new Set;for(let e=0;e<w;e+=1){let t=1+Math.floor((e+.5)*C/w);T.add(Math.min(p.length-2,Math.max(1,t)))}let E=[],D=[];for(let e=0;e<p.length;e+=1){let t={u:x(p[e].vec),y:p[e].y};T.has(e)?D.push(t):E.push(t)}let O=g.length,k=Math.max(1,Math.min(4,Math.trunc(n))),A=yi(O,k),j=E.map(e=>A.map(t=>bi(e.u,t))),M=E.map(e=>e.y),ee=`polynomial`,te=Si(j,M,a),N=null,ne=null,re=[1,1];if(r===`pade`&&E.length>A.length+O+2){let e=yi(O,Math.max(1,Math.min(2,i))).slice(1),t=E.map(t=>[...A.map(e=>bi(t.u,e)),...e.map(e=>-t.y*bi(t.u,e))]);try{let n=Si(t,M,Math.max(a,1e-6)),r=n.slice(0,A.length),i=n.slice(A.length),o=ci([1,1],wi(e,i));o[0]>.15&&(ee=`pade`,te=r,N=e,ne=i,re=o)}catch{}}let P=e=>{let t=Ci(e,A,te);return ee===`pade`&&N?t/(1+Ci(e,N,ne)):t},ie=0,ae=0,F=1e-6;for(let e of E)ie=Math.max(ie,Math.abs(P(e.u)-e.y)),F=Math.max(F,Math.abs(e.y));for(let e of D)ae=Math.max(ae,Math.abs(P(e.u)-e.y)),F=Math.max(F,Math.abs(e.y));let oe=wi(A,te),se=ee===`pade`?ui(oe,re):oe,I=Math.max(ie,ae),{fillDistance:ce,estimatedHessianBound:le}=Di([...E,...D],P),ue=c!==null,de=ue?c:le,L=ue?`analytical-lipschitz-certified`:`empirical-holdout-plus-lipschitz-estimate`,fe=ai(.5*de*ce*ce),pe=A.length+(N?N.length:0),me=Math.max(1,E.length-pe),he=1.25+Math.min(2,Math.sqrt(pe/me)*.5),ge=ai(Math.max(Math.abs(se[0]),Math.abs(se[1]),1)*1e-11),_e=ai(ai(I*he)+fe+ge),ve=[-_e,_e],ye=g.map((e,t)=>{let n=Array(k+1).fill(0);for(let e=0;e<A.length;e+=1)A[e].every((e,n)=>n===t||e===0)&&(n[A[e][t]]+=te[e]);return{tag:`rigorous-taylor-model`,axisName:ei[e],order:k,coeffs:n.map((e,n)=>e/b[t]**+n),center:y[t],radius:b[t],remainder:ve}}),be=_e/F,xe={schema:Zr,lawId:t,observable:f,outputUnit:d,representation:ee,order:k,activeIndices:Object.freeze(g),activeNames:Object.freeze(g.map(e=>ei[e])),tRef:l,tScale:u,domainBox:Object.freeze({min:Object.freeze(_),max:Object.freeze(v),center:Object.freeze(y),radius:Object.freeze(b)}),numBasis:Object.freeze(A.map(e=>Object.freeze(e))),numCoeffs:Object.freeze(te),denBasis:N?Object.freeze(N.map(e=>Object.freeze(e))):null,denCoeffs:ne?Object.freeze(ne):null,denEnclosure:Object.freeze(re),taylorModel:Object.freeze({tag:`rigorous-taylor-model`,order:k,remainder:Object.freeze(ve),epsR:_e,boundKind:L,analyticalBoundProvided:ue,fillDistance:ce,hessianLipBound:de,analyticalRemainderTerm:fe,certifiedBoxRange:Object.freeze(ci(se,ve)),axisModels:Object.freeze(ye)}),diagnostics:Object.freeze({trainCount:E.length,holdoutCount:D.length,maxTrainAbsErr:ie,maxHoldoutAbsErr:ae,refScale:F,fillDistance:ce,hessianLipBound:de,analyticalRemainderTerm:fe,boundKind:L,analyticalBoundProvided:ue,maxRelErrorBound:be,maxAllowedRelError:o}),certifiedWithinTolerance:Number.isFinite(be)&&be<=o};return Object.freeze({...xe,eshkolSource:Ei(xe)})}function ki(e,t,n){let r=e.length;if(r===0)return 0;if(r===1)return t[0];let i=0,a=0;for(let o=0;o<r;o+=1){let s=n-e[o];if(Math.abs(s)<1e-12)return t[o];let c=(o===0||o===r-1?.5:1)*(o%2==0?1:-1)/s;i+=c*t[o],a+=c}return a===0?t[0]:i/a}async function Ai(e,t,{axisName:n=`temperatureK`,xVal:r=300,stepsPerSample:i=6,dtFrame:a=1/60,probeTag:o=`sample`,signal:s=null}={}){if(s?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}let c=rn(e,bt({...t,parts:(t.parts||[]).map(e=>n===`temperatureK`?{...e,tempK:r}:e.isStatic?e:{...e,initAngVel:[0,0,r]})}),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-distill-${o}`}),l=null;try{for(let e=0;e<i;e+=1){if(s?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}l=await c.step(a,{readTelemetry:e===i-1})}}finally{c.dispose()}return l}async function ji(e,t,{axisName:n=`temperatureK`,axisUnit:r=`K`,range:i=[300,900],sampleCount:a=5,stepsPerSample:o=8,dtFrame:s=1/60,degree:c=4,observable:l=`auto`,signal:u=null,pooledExecutor:d=null}={}){let p=bt(t);if(!Qr.includes(n))throw RangeError(`Unsupported Eshkol distillation axis "${n}" (supported: ${Qr.join(`, `)})`);let m=()=>{if(u?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}};m();let h=Gt(p),g=f(JSON.stringify({environment:h.environment,parts:h.parts}),`ws-geom`),b=ct[p.environment]?.ambientPressurePa??101325,x=Array.isArray(i)?dt(i[0]):null,S=Array.isArray(i)?dt(i[1]):null,C=x===null?n===`temperatureK`?300:0:x,w=S===null?n===`temperatureK`?900:12:S,T=Math.min(C,w),E=Math.max(T+.001,Math.max(C,w)),D=Math.max(3,Math.min(9,Math.trunc(Number(a)||5)));async function O(t,r){return m(),Ai(e,h,{axisName:n,xVal:t,stepsPerSample:o,dtFrame:s,probeTag:r,signal:u})}let k=[];for(let e=0;e<D;e+=1){let t=Math.PI*(1-e/Math.max(1,D-1));k.push(.5*(T+E)+.5*(E-T)*Math.cos(t))}let A=[T+.31*(E-T),T+.69*(E-T)],j=[],M=[],ee=null;if(typeof d==`function`){let e=[...k.map((e,t)=>({kind:`eshkol-distill-sample`,payload:{strippedAssembly:h,axisName:n,xVal:e,stepsPerSample:o,dtFrame:s,probeTag:`train-${t}`},_isHoldout:!1,_x:e})),...A.map((e,t)=>({kind:`eshkol-distill-sample`,payload:{strippedAssembly:h,axisName:n,xVal:e,stepsPerSample:o,dtFrame:s,probeTag:`holdout-${t}`},_isHoldout:!0,_x:e}))],t=await d(e,async e=>O(e.payload.xVal,e.payload.probeTag));m();let r=Array.isArray(t?.results)?t.results:[];for(let t=0;t<e.length;t+=1){let n={x:e[t]._x,tel:r[t]?.result||null};e[t]._isHoldout?M.push(n):j.push(n)}ee=Object.freeze({usedPool:!0,remoteCount:Number(t?.remoteCount)||0,localCount:Number(t?.localCount)||0,workerIds:Object.freeze([...new Set(r.map(e=>e?.workerId).filter(Boolean))])})}else{for(let e=0;e<k.length;e+=1)j.push({x:k[e],tel:await O(k[e],`train-${e}`)});for(let e=0;e<A.length;e+=1)M.push({x:A[e],tel:await O(A[e],`holdout-${e}`)})}let te=l,N=`W`;if(te===`auto`){let e=Math.max(...j.map(e=>e.tel?.nucFissionPowerW||0)),t=Math.min(...j.map(e=>e.tel?.nucFissionPowerW||0)),n=Math.max(...j.map(e=>e.tel?.fusionPowerW||0)),r=Math.min(...j.map(e=>e.tel?.fusionPowerW||0)),i=Math.max(...j.map(e=>e.tel?.emLorentzTorqueNm||0)),a=Math.max(...j.map(e=>(e.tel?.fvmPeakPressurePa||0)-b));e>10&&t>1?(te=`nucFissionPowerW`,N=`W`):n>10&&r>1?(te=`fusionPowerW`,N=`W`):i>1e-4?(te=`emLorentzTorqueNm`,N=`N*m`):a>1e3?(te=`fvmPeakPressurePa`,N=`Pa`):(te=`totalKeJ`,N=`J`)}else N=te.endsWith(`Pa`)?`Pa`:te.endsWith(`Nm`)?`N*m`:te.endsWith(`J`)?`J`:`W`;let ne=(e,t)=>e.map((e,n)=>{let r=e?.tel?.[te];if(typeof r!=`number`||!Number.isFinite(r))throw RangeError(`Non-finite GPU probe telemetry "${te}" at ${t} sample ${n}: ${r}`);return r}),re=ne(j,`train`),P=ne(M,`holdout`),ie=`workshop-distilled:${g}:${te}`,ae=[...k.map((e,t)=>({x:e,y:re[t]})),...A.map((e,t)=>({x:e,y:P[t]}))],F=Oi(ae.map(e=>({state:n===`temperatureK`?{T:e.x}:{vRel:[0,0,e.x]},target:e.y})),{lawId:ie,order:Math.min(3,Math.max(1,D-2)),maxRelError:.25,outputUnit:N,observable:te}),oe=v({id:ie,version:`2.0.0`,inputs:[{name:n,unit:r}],output:{name:te,unit:N},parameters:{geometryFingerprint:g,stepsPerSample:o},envelope:{phase:`emergent-multiphysics`,ranges:{[n]:[T,E]},...n===`temperatureK`?{temperatureRangeK:[T,E]}:{}},fallbackPolicy:_.STRICT,sourceMethod:`gpu-first-principles-se3-taylor-distillation`,eshkolBody:F.eshkolSource,evaluate(e){return ki(k,re,Number(e[n]))}}),se=Math.max(2,Math.min(D-1,Math.trunc(Number(c)||D-1))),I=y(oe,{representation:`chebyshev`,box:[[T,E]],degrees:[se],relativeTolerance:.25,heldOutPerAxis:4}),ce=0,le=1e-6;for(let e of ae){let t=I.evaluateHost([e.x]),n=t?.ok?Number(t.value):NaN,r=Number.isFinite(n)?Math.abs(n-e.y):1/0;r>ce&&(ce=r),Math.abs(e.y)>le&&(le=Math.abs(e.y))}let ue=ce/le,de=ai(ce*1.15+ai(le*1e-13));return Object.freeze({schema:Xr,lawId:ie,sourceHash:I.sourceHash,domainHash:I.domainHash,invalidationKey:I.invalidationKey,geometryFingerprint:g,axisName:n,axisUnit:r,observable:te,outputUnit:N,validityBox:Object.freeze([T,E]),degree:se,observedSamples:Object.freeze(k.map((e,t)=>Object.freeze({x:e,y:re[t]}))),heldOutSamples:Object.freeze(A.map((e,t)=>Object.freeze({x:e,y:P[t]}))),coefficients:Object.freeze(Array.from(I.responseFunction.coefficients||[])),packedGpuTable:Object.freeze(Array.from(I.packed?.data||[])),taylorRemainder:Object.freeze([-de,de]),se3Surrogate:F,eshkolSource:F.eshkolSource,maxAbsError:ce,maxRelError:ue,certifiedWithinTolerance:Number.isFinite(ue)&&ue<=.25,fallbackPolicy:_.STRICT,scientificValidation:!1,...ee?{peerComputePool:ee}:{},distilledAtIso:new Date().toISOString()})}var Mi=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ni=`
struct InVolUniforms {
  vp: mat4x4<f32>,         // Workshop active camera view-projection in render-chart space
  cam_pos_mode: vec4<f32>, // xyz = eye in render-chart space, w = mode / rep_style
  cam_right_aux: vec4<f32>,// xyz = camera right, w = espBlend / aux0
  cam_up_time: vec4<f32>,  // xyz = camera up, w = timeSec
  xform: vec4<f32>,        // xyz = (centerWorldM - renderOrigin) * invRenderScale, w = scaleToWorldM * invRenderScale
  params0: vec4<f32>,      // x = paramA (boxHalf / fieldMode / dim / atomicZ), y = paramB (fieldW / radius / count), z = paramC (fieldH / pointSize / clipZ), w = sphereScale / opacity
  params1: vec4<f32>,      // x = linkMode / colorMode, y = lightTheme (0/1), z = aux2 (tempScale / spanLocal), w = aux3 (densityScale / boxLx)
  tint_a: vec4<f32>,       // rgb = primary tint / colorA / boxCenterX..Z, w = tintMix
  tint_b: vec4<f32>,       // rgb = secondary tint / colorB / boxLenX..Z, w = aux4 (gaitHz)
};

fn iv_to_render(p_loc: vec3<f32>, xf: vec4<f32>) -> vec3<f32> {
  return xf.xyz + p_loc * xf.w;
}

fn iv_tonemap(lin: vec3<f32>) -> vec3<f32> {
  return ulg_linear_to_srgb(ulg_aces_filmic(max(lin, vec3<f32>(0.0))));
}
`,Pi=`
${j}
${Ni}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> vol_data: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_pos: vec3<f32>,
};

const CUBE_VERTS = array<vec3<f32>, 36>(
  vec3<f32>(-1.0, -1.0,  1.0), vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>( 1.0,  1.0,  1.0),
  vec3<f32>(-1.0, -1.0,  1.0), vec3<f32>( 1.0,  1.0,  1.0), vec3<f32>(-1.0,  1.0,  1.0),
  vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>(-1.0,  1.0, -1.0),
  vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>(-1.0,  1.0, -1.0), vec3<f32>( 1.0,  1.0, -1.0),
  vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>( 1.0,  1.0, -1.0),
  vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>( 1.0,  1.0, -1.0), vec3<f32>( 1.0,  1.0,  1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>(-1.0, -1.0,  1.0), vec3<f32>(-1.0,  1.0,  1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>(-1.0,  1.0,  1.0), vec3<f32>(-1.0,  1.0, -1.0),
  vec3<f32>(-1.0,  1.0,  1.0), vec3<f32>( 1.0,  1.0,  1.0), vec3<f32>( 1.0,  1.0, -1.0),
  vec3<f32>(-1.0,  1.0,  1.0), vec3<f32>( 1.0,  1.0, -1.0), vec3<f32>(-1.0,  1.0, -1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>( 1.0, -1.0,  1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>(-1.0, -1.0,  1.0)
);

@vertex
fn vs_iv_vol(@builtin(vertex_index) vid: u32) -> VsOut {
  let lp = CUBE_VERTS[vid % 36u] * max(0.05, u.params0.y);
  let wp = iv_to_render(lp, u.xform);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_pos = lp;
  return out;
}

fn sample_vol_trilinear(p_norm: vec3<f32>, dim: u32) -> vec4<f32> {
  let fdim = f32(dim);
  let uvw = clamp(p_norm * 0.5 + 0.5, vec3<f32>(0.0), vec3<f32>(0.9995)) * (fdim - 1.0);
  let i0 = vec3<u32>(floor(uvw));
  let i1 = min(i0 + vec3<u32>(1u), vec3<u32>(dim - 1u));
  let f = fract(uvw);
  let s = dim;
  let ss = dim * dim;
  let c000 = vol_data[i0.z * ss + i0.y * s + i0.x];
  let c100 = vol_data[i0.z * ss + i0.y * s + i1.x];
  let c010 = vol_data[i0.z * ss + i1.y * s + i0.x];
  let c110 = vol_data[i0.z * ss + i1.y * s + i1.x];
  let c001 = vol_data[i1.z * ss + i0.y * s + i0.x];
  let c101 = vol_data[i1.z * ss + i0.y * s + i1.x];
  let c011 = vol_data[i1.z * ss + i1.y * s + i0.x];
  let c111 = vol_data[i1.z * ss + i1.y * s + i1.x];
  let c00 = mix(c000, c100, f.x);
  let c10 = mix(c010, c110, f.x);
  let c01 = mix(c001, c101, f.x);
  let c11 = mix(c011, c111, f.x);
  return mix(mix(c00, c10, f.y), mix(c01, c11, f.y), f.z);
}

@fragment
fn fs_iv_vol(in: VsOut) -> @location(0) vec4<f32> {
  let dim = max(4u, u32(round(u.params0.x)));
  let box_half = max(0.05, u.params0.y);
  let ro_loc = (u.cam_pos_mode.xyz - u.xform.xyz) / max(1.0e-7, u.xform.w);
  let rd = normalize(in.local_pos - ro_loc);
  let inv_rd = 1.0 / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (-vec3<f32>(box_half) - ro_loc) * inv_rd;
  let t1 = ( vec3<f32>(box_half) - ro_loc) * inv_rd;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.0, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let steps = 44u;
  let dt = (t_exit - t_enter) / f32(steps);
  let dens_gain = max(0.4, u.params1.w);
  var accum = vec3<f32>(0.0);
  var alpha = 0.0;

  for (var i = 0u; i < steps; i = i + 1u) {
    let t = t_enter + (f32(i) + 0.5) * dt;
    let p_norm = (ro_loc + rd * t) / box_half;
    let s = sample_vol_trilinear(p_norm, dim);
    let d = clamp(s.w, 0.0, 1.0);
    if (d > 0.015) {
      let step_a = 1.0 - exp(-d * dens_gain * (dt / box_half) * 3.8);
      let emit = ulg_srgb_to_linear(clamp(s.rgb, vec3<f32>(0.0), vec3<f32>(1.0))) * (1.35 + 0.9 * d);
      accum += (1.0 - alpha) * emit * step_a;
      alpha += (1.0 - alpha) * step_a;
      if (alpha > 0.96) { break; }
    }
  }
  if (alpha < 0.01) { discard; }
  let mapped = iv_tonemap(accum / max(0.02, alpha));
  return vec4<f32>(mapped * alpha, clamp(alpha, 0.0, 0.96));
}
`,Fi=`
${j}
${Ni}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> pts: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) amp: f32,
};

@vertex
fn vs_iv_pts(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let pt = pts[iid];
  let sz_r = max(1.0e-5, u.params0.z * u.xform.w) * (0.62 + 0.52 * clamp(abs(pt.w), 0.1, 1.5));
  let wp = iv_to_render(pt.xyz, u.xform) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * sz_r;
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv;
  out.amp = pt.w;
  return out;
}

@fragment
fn fs_iv_pts(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let g = exp(-r2 * 3.4);
  let col_raw = select(u.tint_b.rgb, u.tint_a.rgb, in.amp >= 0.0);
  let is_light = u.params1.y > 0.5;
  let col = select(col_raw, col_raw * vec3<f32>(0.55, 0.58, 0.72), is_light);
  let op = clamp(u.params0.w, 0.04, 0.85);
  let alpha = clamp(abs(in.amp) * g * select(op, op * 1.45, is_light), 0.0, select(0.55, 0.72, is_light));
  return vec4<f32>(col * alpha * select(1.25, 1.0, is_light), alpha);
}
`,Ii=`
${j}
${Ni}

struct OrgAtom {
  pos_m: vec4<f32>,
  vel_q: vec4<f32>,
  frc_r: vec4<f32>,
  vis_z: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> atoms: array<OrgAtom>;
@group(0) @binding(2) var<storage, read> element_pbr_lut: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) color: vec3<f32>,
  @location(2) charge: f32,
  @location(3) world_pos: vec3<f32>,
  @location(4) rad_r: f32,
  @location(5) atomic_z: f32,
};

struct FsOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

fn esp_color(q: f32) -> vec3<f32> {
  let t = clamp(q * 2.2, -1.0, 1.0);
  if (t < 0.0) { return mix(vec3<f32>(0.88, 0.92, 0.96), vec3<f32>(1.0, 0.18, 0.22), -t); }
  return mix(vec3<f32>(0.88, 0.92, 0.96), vec3<f32>(0.16, 0.56, 1.0), t);
}

@vertex
fn vs_iv_org_atom(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let a = atoms[iid];
  let rep_mode = u32(round(u.cam_pos_mode.w));
  let base_rad = clamp(a.frc_r.w * 0.56 + 0.08, 0.22, 0.62);
  let vdw_rad = clamp(a.frc_r.w * 1.48 + 0.42, 0.92, 1.95);
  let rad_loc = select(select(base_rad, vdw_rad, rep_mode == 1u), 0.175, rep_mode == 2u) * u.params0.w;
  let rad_r = rad_loc * u.xform.w;
  let center_r = iv_to_render(a.pos_m.xyz, u.xform);
  let to_cam = normalize(u.cam_pos_mode.xyz - center_r);
  let wp = center_r + to_cam * (rad_r * 0.35) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * (rad_r * 1.08);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv * 1.08;
  out.color = mix(a.vis_z.rgb, esp_color(a.vel_q.w), clamp(u.cam_right_aux.w, 0.0, 1.0));
  out.charge = a.vel_q.w;
  out.world_pos = center_r;
  out.rad_r = rad_r;
  out.atomic_z = a.vis_z.w;
  return out;
}

@fragment
fn fs_iv_org_atom(in: VsOut) -> FsOut {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.local_uv.x, in.local_uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);
  let to_cam = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let p_surf = in.world_pos + (u.cam_right_aux.xyz * in.local_uv.x + u.cam_up_time.xyz * in.local_uv.y + to_cam * nz) * in.rad_r;
  let clip = u.vp * vec4<f32>(p_surf, 1.0);
  let l1 = normalize(vec3<f32>(0.55, 0.72, 0.58));
  let l2 = normalize(vec3<f32>(-0.65, -0.35, 0.55));
  let z = clamp(u32(round(max(1.0, in.atomic_z))), 1u, 118u);
  let pbr0 = element_pbr_lut[z * 2u];
  let pbr1 = element_pbr_lut[z * 2u + 1u];
  let esp_w = clamp(u.cam_right_aux.w, 0.0, 1.0);
  let metallic = clamp(pbr0.w, 0.0, 0.98) * (1.0 - esp_w);
  let roughness = mix(clamp(pbr1.w, 0.06, 0.90), 0.28, esp_w);
  let albedo_lin = ulg_srgb_to_linear(in.color);
  let f0_rgb = mix(clamp(pbr0.rgb, vec3<f32>(0.02), vec3<f32>(0.99)), vec3<f32>(0.045), esp_w);
  let direct = ulg_pbr_direct(n_view, v_view, l1, albedo_lin, f0_rgb, metallic, roughness, vec3<f32>(2.40, 2.38, 2.32))
    + ulg_pbr_direct(n_view, v_view, l2, albedo_lin, f0_rgb, metallic, roughness, vec3<f32>(0.72, 0.86, 1.08));
  let env = ulg_pbr_env_hemi(
    n_view, v_view, albedo_lin, f0_rgb, metallic, roughness,
    vec3<f32>(0.24, 0.34, 0.50), vec3<f32>(0.12, 0.18, 0.28), vec3<f32>(0.04, 0.06, 0.10)
  );
  let fres_q = pow(max(0.0, 1.0 - nz), 3.2) * 0.22;
  let rim_tint = select(vec3<f32>(0.18, 0.52, 0.92), vec3<f32>(0.92, 0.22, 0.14), in.charge < -0.18);
  var out: FsOut;
  out.color = vec4<f32>(iv_tonemap(direct + env + rim_tint * fres_q), 1.0);
  out.depth = clamp(clip.z / max(1e-5, clip.w), 0.0, 1.0);
  return out;
}
`,Li=`
${j}
${Ni}

struct OrgAtom { pos_m: vec4<f32>, vel_q: vec4<f32>, frc_r: vec4<f32>, vis_z: vec4<f32>, };
struct OrgBond { ab_ord: vec4<f32>, dyn: vec4<f32>, };

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> atoms: array<OrgAtom>;
@group(0) @binding(2) var<storage, read> bonds: array<OrgBond>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) along_across: vec2<f32>,
  @location(1) color: vec3<f32>,
  @location(2) bond_info: vec2<f32>,
};

@vertex
fn vs_iv_org_bond(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let qv = quad[vid];
  let b = bonds[iid];
  let ia = u32(b.ab_ord.x + 0.5);
  let ib = u32(b.ab_ord.y + 0.5);
  let live_ord = b.dyn.x;
  let is_hb = b.dyn.w;
  var out: VsOut;
  let rep_mode = u32(round(u.cam_pos_mode.w));
  if (live_ord < 0.04 || (rep_mode == 1u && is_hb < 0.5)) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.along_across = vec2<f32>(0.0);
    out.color = vec3<f32>(0.0);
    out.bond_info = vec2<f32>(0.0);
    return out;
  }
  let pa = iv_to_render(atoms[ia].pos_m.xyz, u.xform);
  let pb = iv_to_render(atoms[ib].pos_m.xyz, u.xform);
  let mid = mix(pa, pb, qv.x);
  let dir = pb - pa;
  let dlen = max(length(dir), 1e-6);
  let axis = dir / dlen;
  let view_dir = normalize(u.cam_pos_mode.xyz - mid);
  var side = cross(axis, view_dir);
  if (length(side) < 1e-4) { side = u.cam_right_aux.xyz; } else { side = normalize(side); }
  let cov_thick = select(0.085 + 0.065 * clamp(live_ord, 0.2, 2.5), 0.165, rep_mode == 2u);
  let base_thick = select(cov_thick, select(0.055, 0.045 + 0.055 * clamp(live_ord, 0.0, 1.0), is_hb > 1.5), is_hb > 0.5);
  let wp = mid + side * (qv.y * base_thick * u.params0.w * u.xform.w);
  let cov_col = mix(mix(atoms[ia].vis_z.rgb, atoms[ib].vis_z.rgb, smoothstep(0.38, 0.62, qv.x)), vec3<f32>(0.76, 0.86, 0.98), 0.35);
  let pi_glow = select(vec3<f32>(0.0), vec3<f32>(0.18, 0.42, 0.55), live_ord > 1.32 && is_hb < 0.5);
  let nonbond_col = select(vec3<f32>(0.18, 0.96, 1.0), vec3<f32>(1.0, 0.72, 0.18) * (0.55 + 0.85 * clamp(live_ord, 0.0, 1.0)), is_hb > 1.5);
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.along_across = qv;
  out.color = select(cov_col + pi_glow, nonbond_col, is_hb > 0.5);
  out.bond_info = vec2<f32>(live_ord, is_hb);
  return out;
}

@fragment
fn fs_iv_org_bond(in: VsOut) -> @location(0) vec4<f32> {
  let across = in.along_across.y;
  let cy = sqrt(max(0.0, 1.0 - across * across));
  if (in.bond_info.y > 1.5) {
    if (sin(in.along_across.x * 28.0 - u.cam_up_time.w * 5.0) < -0.15) { discard; }
    return vec4<f32>(iv_tonemap(ulg_srgb_to_linear(in.color) * (0.65 + 0.85 * cy)), 0.72 * clamp(in.bond_info.x, 0.0, 1.0));
  }
  if (in.bond_info.y > 0.5) {
    if (sin(in.along_across.x * 36.0 - u.cam_up_time.w * 4.0) < 0.0) { discard; }
    return vec4<f32>(iv_tonemap(ulg_srgb_to_linear(in.color) * (0.7 + 0.8 * cy)), 0.92);
  }
  let rail = select(1.0, 0.72 + 0.58 * smoothstep(0.18, 0.62, abs(across)), in.bond_info.x >= 1.35);
  let n_cyl = normalize(vec3<f32>(0.0, across, cy));
  let alb_b = ulg_srgb_to_linear(in.color) * rail;
  let f0_b = vec3<f32>(0.045);
  let col_b = ulg_pbr_direct(n_cyl, vec3<f32>(0.0, 0.0, 1.0), normalize(vec3<f32>(0.45, 0.65, 0.60)), alb_b, f0_b, 0.08, 0.28, vec3<f32>(2.30, 2.28, 2.22))
    + ulg_pbr_env_hemi(n_cyl, vec3<f32>(0.0, 0.0, 1.0), alb_b, f0_b, 0.08, 0.28, vec3<f32>(0.24, 0.32, 0.44), vec3<f32>(0.12, 0.16, 0.24), vec3<f32>(0.04, 0.06, 0.09));
  return vec4<f32>(iv_tonemap(col_b), 1.0);
}
`,Ri=`
${j}
${Ni}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> pos_buf: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> vel_buf: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> element_pbr_lut: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
  @location(2) rad_r: f32,
  @location(3) heat: f32,
};

struct FsOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_iv_md(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let p = pos_buf[iid].xyz - u.tint_a.xyz;
  let v = vel_buf[iid];
  let ke_ev = 0.5 * max(1.0, v.w) * dot(v.xyz, v.xyz);
  let t_inst_k = (ke_ev / 0.00012926) * 0.6667;
  let heat = clamp(t_inst_k / max(150.0, u.params1.z), 0.0, 1.6);
  let rad_r = max(0.05, u.params0.y) * u.xform.w;
  let center_r = iv_to_render(p, u.xform);
  let to_cam = normalize(u.cam_pos_mode.xyz - center_r);
  let wp = center_r + to_cam * (rad_r * 0.32) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * (rad_r * 1.06);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv * 1.06;
  out.world_pos = center_r;
  out.rad_r = rad_r;
  out.heat = heat;
  return out;
}

@fragment
fn fs_iv_md(in: VsOut) -> FsOut {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.local_uv.x, in.local_uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);
  let to_cam = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let p_surf = in.world_pos + (u.cam_right_aux.xyz * in.local_uv.x + u.cam_up_time.xyz * in.local_uv.y + to_cam * nz) * in.rad_r;
  let clip = u.vp * vec4<f32>(p_surf, 1.0);
  let z = clamp(u32(round(max(1.0, u.params0.x))), 1u, 118u);
  let pbr0 = element_pbr_lut[z * 2u];
  let pbr1 = element_pbr_lut[z * 2u + 1u];
  let base_alb = clamp(pbr1.rgb, vec3<f32>(0.05), vec3<f32>(0.98));
  let therm_col = mix(vec3<f32>(0.18, 0.56, 0.96), vec3<f32>(1.0, 0.36, 0.10), clamp(in.heat * 0.65, 0.0, 1.0));
  let use_therm = u.params1.x > 0.5;
  let alb = select(base_alb, mix(base_alb, ulg_srgb_to_linear(therm_col), 0.72), use_therm);
  let metallic = clamp(pbr0.w, 0.0, 0.98);
  let roughness = clamp(pbr1.w, 0.08, 0.85);
  let f0 = clamp(pbr0.rgb, vec3<f32>(0.03), vec3<f32>(0.98));
  let direct = ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(0.5, 0.78, 0.55)), alb, f0, metallic, roughness, vec3<f32>(2.4, 2.38, 2.32))
    + ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(-0.6, -0.3, 0.55)), alb, f0, metallic, roughness, vec3<f32>(0.72, 0.84, 1.06));
  let env = ulg_pbr_env_hemi(n_view, v_view, alb, f0, metallic, roughness, vec3<f32>(0.26, 0.36, 0.52), vec3<f32>(0.14, 0.20, 0.28), vec3<f32>(0.05, 0.07, 0.10));
  var out: FsOut;
  out.color = vec4<f32>(iv_tonemap(direct + env), 1.0);
  out.depth = clamp(clip.z / max(1e-5, clip.w), 0.0, 1.0);
  return out;
}
`,zi=`
${j}
${Ni}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> spins: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) along_across: vec2<f32>,
  @location(1) col: vec3<f32>,
};

@vertex
fn vs_iv_spin(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let qv = quad[vid];
  let nx = max(1u, u32(round(u.params0.x)));
  let ny = max(1u, u32(round(u.params0.y)));
  let nz = max(1u, u32(round(u.params0.z)));
  let ix = iid % nx;
  let iy = (iid / nx) % ny;
  let iz = iid / (nx * ny);
  let sp = max(0.05, u.params0.w);
  let site_loc = (vec3<f32>(f32(ix), f32(iy), f32(iz)) - 0.5 * vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u))) * sp;
  let sv = spins[iid].xyz;
  let sl = max(1.0e-5, length(sv));
  let sdir = sv / sl;
  let p0 = iv_to_render(site_loc - sdir * (0.36 * sp), u.xform);
  let p1 = iv_to_render(site_loc + sdir * (0.44 * sp), u.xform);
  let mid = mix(p0, p1, qv.x);
  let axis = normalize(p1 - p0);
  let vdir = normalize(u.cam_pos_mode.xyz - mid);
  var side = cross(axis, vdir);
  if (length(side) < 1e-4) { side = u.cam_right_aux.xyz; } else { side = normalize(side); }
  let shaft_w = 0.085 * sp * u.xform.w;
  let head_w = select(shaft_w, shaft_w * 2.4 * max(0.0, (1.0 - qv.x) / 0.32), qv.x > 0.68);
  let wp = mid + side * (qv.y * head_w);
  let sz_norm = clamp(sdir.y * 0.5 + 0.5, 0.0, 1.0);
  let col_up = vec3<f32>(0.18, 0.90, 1.0);
  let col_dn = vec3<f32>(1.0, 0.30, 0.42);
  let col_mid = vec3<f32>(0.96, 0.84, 0.24);
  let c_spin = select(mix(col_dn, col_mid, sz_norm * 2.0), mix(col_mid, col_up, (sz_norm - 0.5) * 2.0), sz_norm >= 0.5);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.along_across = qv;
  out.col = c_spin;
  return out;
}

@fragment
fn fs_iv_spin(in: VsOut) -> @location(0) vec4<f32> {
  let cy = sqrt(max(0.0, 1.0 - in.along_across.y * in.along_across.y));
  let tip_boost = 0.72 + 0.55 * smoothstep(0.55, 0.95, in.along_across.x);
  let lin = ulg_srgb_to_linear(in.col) * (0.55 + 0.65 * cy) * tip_boost;
  return vec4<f32>(iv_tonemap(lin), 1.0);
}
`,Bi=`
${j}
${Ni}

struct BioBead { pos_a: vec4<f32>, vel_b: vec4<f32>, col_r: vec4<f32>, };
@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> beads: array<BioBead>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) color: vec3<f32>,
  @location(2) world_pos: vec3<f32>,
  @location(3) rad_r: f32,
  @location(4) loc_z: f32,
};

struct FsOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_iv_bio_bead(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let b = beads[iid];
  var out: VsOut;
  if (u.params0.z < 90.0 && b.pos_a.z > u.params0.z) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.local_uv = vec2<f32>(0.0);
    out.color = vec3<f32>(0.0);
    out.world_pos = vec3<f32>(0.0);
    out.rad_r = 0.0;
    out.loc_z = 0.0;
    return out;
  }
  let rad_r = max(0.012, b.col_r.w) * u.params0.w * u.xform.w;
  let center_r = iv_to_render(b.pos_a.xyz, u.xform);
  let to_cam = normalize(u.cam_pos_mode.xyz - center_r);
  let wp = center_r + to_cam * (rad_r * 0.35) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * (rad_r * 1.08);
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv * 1.08;
  out.color = b.col_r.rgb;
  out.world_pos = center_r;
  out.rad_r = rad_r;
  out.loc_z = b.pos_a.z;
  return out;
}

@fragment
fn fs_iv_bio_bead(in: VsOut) -> FsOut {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.local_uv.x, in.local_uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);
  let to_cam = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let p_surf = in.world_pos + (u.cam_right_aux.xyz * in.local_uv.x + u.cam_up_time.xyz * in.local_uv.y + to_cam * nz) * in.rad_r;
  let clip = u.vp * vec4<f32>(p_surf, 1.0);
  let org_mix = clamp(u.tint_a.w, 0.0, 1.0);
  let luma = dot(in.color, vec3<f32>(0.299, 0.587, 0.114));
  let role_sel = smoothstep(-0.2, 0.9, in.color.b - in.color.r);
  let org_col = mix(u.tint_b.rgb, u.tint_a.rgb, role_sel) * (0.62 + 0.58 * luma);
  let alb = ulg_srgb_to_linear(mix(in.color, org_col, org_mix));
  let f0 = vec3<f32>(ulg_dielectric_f0(1.42));
  let direct = ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(0.48, 0.78, 0.56)), alb, f0, 0.0, 0.30, vec3<f32>(2.40, 2.38, 2.32))
    + ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(-0.55, -0.30, 0.62)), alb, f0, 0.0, 0.30, vec3<f32>(0.76, 0.90, 1.08));
  let env = ulg_pbr_env_hemi(n_view, v_view, alb, f0, 0.0, 0.30, vec3<f32>(0.24, 0.38, 0.48), vec3<f32>(0.12, 0.20, 0.28), vec3<f32>(0.04, 0.07, 0.10));
  let cut_rim = select(0.0, (1.0 - smoothstep(0.0, 0.85, abs(in.loc_z - u.params0.z))) * 0.55, u.params0.z < 90.0);
  var out: FsOut;
  out.color = vec4<f32>(iv_tonemap(direct + env + vec3<f32>(0.12, 0.86, 0.72) * cut_rim), 1.0);
  out.depth = clamp(clip.z / max(1e-5, clip.w), 0.0, 1.0);
  return out;
}
`,Vi=`
${j}
${Ni}

struct BioBead { pos_a: vec4<f32>, vel_b: vec4<f32>, col_r: vec4<f32>, };
@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> beads: array<BioBead>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) along_across: vec2<f32>,
  @location(1) color: vec3<f32>,
};

@vertex
fn vs_iv_bio_link(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let qv = quad[vid];
  let link_mode = u32(round(u.params1.x));
  var ia = iid;
  var ib = iid + 1u;
  if (link_mode == 2u) {
    let lip = iid / 2u;
    ia = lip * 3u + (iid % 2u);
    ib = ia + 1u;
  }
  let ba = beads[ia];
  let bb = beads[ib];
  let d_loc = length(bb.pos_a.xyz - ba.pos_a.xyz);
  var out: VsOut;
  if (d_loc < 1e-4 || d_loc > 3.6 || (u.params0.z < 90.0 && max(ba.pos_a.z, bb.pos_a.z) > u.params0.z)) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.along_across = vec2<f32>(0.0);
    out.color = vec3<f32>(0.0);
    return out;
  }
  let pa = iv_to_render(ba.pos_a.xyz, u.xform);
  let pb = iv_to_render(bb.pos_a.xyz, u.xform);
  let mid = mix(pa, pb, qv.x);
  let axis = normalize(pb - pa);
  let vdir = normalize(u.cam_pos_mode.xyz - mid);
  var side = cross(axis, vdir);
  if (length(side) < 1e-4) { side = u.cam_right_aux.xyz; } else { side = normalize(side); }
  let thick = select(0.24, 0.11, link_mode == 2u) * u.params0.w * u.xform.w;
  out.pos = u.vp * vec4<f32>(mid + side * (qv.y * thick), 1.0);
  out.along_across = qv;
  out.color = mix(ba.col_r.rgb, bb.col_r.rgb, qv.x);
  return out;
}

@fragment
fn fs_iv_bio_link(in: VsOut) -> @location(0) vec4<f32> {
  let y = in.along_across.y;
  let cy = sqrt(max(0.0, 1.0 - y * y));
  let n_c = normalize(vec3<f32>(0.0, y, cy));
  let alb = ulg_srgb_to_linear(in.color);
  let f0 = vec3<f32>(ulg_dielectric_f0(1.42));
  let col = ulg_pbr_direct(n_c, vec3<f32>(0.0, 0.0, 1.0), normalize(vec3<f32>(0.42, 0.68, 0.60)), alb, f0, 0.0, 0.34, vec3<f32>(2.25, 2.22, 2.18))
    + ulg_pbr_env_hemi(n_c, vec3<f32>(0.0, 0.0, 1.0), alb, f0, 0.0, 0.34, vec3<f32>(0.22, 0.34, 0.44), vec3<f32>(0.12, 0.18, 0.24), vec3<f32>(0.04, 0.06, 0.09));
  return vec4<f32>(iv_tonemap(col), 1.0);
}
`,Hi=`
${j}
${Ni}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> field_data: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
};

fn sample_fld(uv_in: vec2<f32>) -> vec4<f32> {
  let w = max(16u, u32(round(u.params0.y)));
  let h = max(16u, u32(round(u.params0.z)));
  let fx = fract(uv_in.x) * f32(w) - 0.5;
  let fy = fract(uv_in.y) * f32(h) - 0.5;
  let x0 = u32((i32(floor(fx)) % i32(w) + i32(w)) % i32(w));
  let y0 = u32((i32(floor(fy)) % i32(h) + i32(h)) % i32(h));
  let x1 = (x0 + 1u) % w;
  let y1 = (y0 + 1u) % h;
  let tx = fract(fx);
  let ty = fract(fy);
  return mix(
    mix(field_data[y0 * w + x0], field_data[y0 * w + x1], tx),
    mix(field_data[y1 * w + x0], field_data[y1 * w + x1], tx),
    ty
  );
}

@vertex
fn vs_iv_field(@builtin(vertex_index) vid: u32) -> VsOut {
  let gx = 96u;
  let gy = 96u;
  let cell = vid / 6u;
  let corner = vid % 6u;
  let cx = cell % gx;
  let cy = cell / gx;
  var off = array<vec2<u32>, 6>(
    vec2<u32>(0u, 0u), vec2<u32>(1u, 0u), vec2<u32>(1u, 1u),
    vec2<u32>(0u, 0u), vec2<u32>(1u, 1u), vec2<u32>(0u, 1u)
  );
  let p = vec2<u32>(cx, cy) + off[corner];
  let uv = vec2<f32>(f32(p.x) / f32(gx), f32(p.y) / f32(gy));
  let s = sample_fld(uv);
  let fmode = u32(round(u.params0.x));
  var elev = 0.0;
  if (fmode == 0u) { elev = (s.x - s.y) * 0.55; }
  else if (fmode == 1u) { elev = s.x * 0.72; }
  else if (fmode == 2u) { elev = (s.y + s.z * 0.7) * 0.55; }
  else if (fmode == 3u) { elev = clamp((s.x + 65.0) / 100.0, -0.1, 1.2) * 0.95; }
  else { elev = s.y * 1.15 - 0.18; }
  let span = select(6.4, 8.0, fmode == 4u);
  let p_loc = vec3<f32>((uv.x - 0.5) * 2.0 * span, elev, (uv.y - 0.5) * 2.0 * span);
  let wp = iv_to_render(p_loc, u.xform);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.uv = uv;
  out.world_pos = wp;
  return out;
}

@fragment
fn fs_iv_field(in: VsOut) -> @location(0) vec4<f32> {
  let eps = 1.0 / max(u.params0.y, 64.0);
  let s = sample_fld(in.uv);
  let sx = sample_fld(in.uv + vec2<f32>(eps, 0.0));
  let sxm = sample_fld(in.uv - vec2<f32>(eps, 0.0));
  let sy = sample_fld(in.uv + vec2<f32>(0.0, eps));
  let sym = sample_fld(in.uv - vec2<f32>(0.0, eps));
  let fmode = u32(round(u.params0.x));
  var col = vec3<f32>(0.05, 0.08, 0.14);
  var dhx = 0.0;
  var dhy = 0.0;
  if (fmode == 0u) {
    let L = clamp(s.x * 1.35, 0.0, 1.4);
    let D = clamp(s.y * 1.35, 0.0, 1.4);
    let ee = (L - D) / max(L + D, 0.05);
    col = mix(vec3<f32>(0.04, 0.05, 0.09), mix(vec3<f32>(1.0, 0.22, 0.68), vec3<f32>(0.06, 0.88, 1.0), smoothstep(-0.35, 0.35, ee)) * (0.35 + 0.85 * min(1.0, L + D)), smoothstep(0.08, 0.62, abs(ee)));
    dhx = 0.5 * ((sx.x - sx.y) - (sxm.x - sxm.y));
    dhy = 0.5 * ((sy.x - sy.y) - (sym.x - sym.y));
  } else if (fmode == 1u) {
    let ua = clamp(s.x, 0.0, 1.2);
    let vi = clamp(s.y * 2.2, 0.0, 1.2);
    col = mix(vec3<f32>(0.03, 0.04, 0.12), vec3<f32>(0.18, 0.28, 0.78), smoothstep(0.06, 0.55, vi));
    col = mix(col, vec3<f32>(0.12, 0.92, 1.0), smoothstep(0.18, 0.65, ua));
    col = mix(col, vec3<f32>(1.35, 0.92, 0.28), smoothstep(0.60, 0.96, ua));
    dhx = 0.5 * (sx.x - sxm.x); dhy = 0.5 * (sy.x - sym.x);
  } else if (fmode == 2u) {
    col = vec3<f32>(0.04, 0.05, 0.09) + vec3<f32>(0.42, 0.24, 0.06) * clamp(s.x, 0.0, 1.2) * 0.65
      + vec3<f32>(0.10, 0.95, 0.56) * clamp(s.y * 1.4, 0.0, 1.3) * 0.95
      + vec3<f32>(0.68, 0.36, 1.25) * clamp(s.z * 1.4, 0.0, 1.3) * 0.95;
    dhx = 0.5 * ((sx.y + sx.z) - (sxm.y + sxm.z)); dhy = 0.5 * ((sy.y + sy.z) - (sym.y + sym.z));
  } else if (fmode == 3u) {
    let vn = clamp((s.x + 75.0) / 110.0, 0.0, 1.15);
    let refr = clamp((s.z - 0.32) * 2.4, 0.0, 1.0);
    col = mix(vec3<f32>(0.025, 0.04, 0.11), vec3<f32>(0.24, 0.14, 0.54), refr * 0.85);
    col = mix(col, vec3<f32>(0.12, 0.72, 1.0), smoothstep(0.18, 0.55, vn));
    col = mix(col, vec3<f32>(1.45, 0.88, 0.22), smoothstep(0.55, 0.92, vn));
    col = mix(col, vec3<f32>(1.65, 1.55, 1.35), smoothstep(0.88, 1.08, vn));
    dhx = 0.5 * (sx.x - sxm.x) * 0.02; dhy = 0.5 * (sy.x - sym.x) * 0.02;
  } else {
    let va = clamp(s.y * 2.3, 0.0, 1.3);
    let om = clamp(u.tint_a.w, 0.0, 1.0);
    let c0 = mix(vec3<f32>(0.02, 0.045, 0.09), clamp(u.tint_b.rgb * 0.34, vec3<f32>(0.02), vec3<f32>(0.36)), om * 0.85);
    let c1 = mix(vec3<f32>(0.06, 0.54, 0.58), clamp(u.tint_b.rgb * 0.96, vec3<f32>(0.05), vec3<f32>(1.05)), om * 0.92);
    let c2 = mix(vec3<f32>(0.22, 0.96, 0.64), clamp(u.tint_a.rgb * 1.24, vec3<f32>(0.10), vec3<f32>(1.28)), om * 0.92);
    let c3 = mix(vec3<f32>(1.28, 0.96, 0.34), clamp(u.tint_a.rgb * 1.48 + vec3<f32>(0.12), vec3<f32>(0.22), vec3<f32>(1.45)), om * 0.85);
    col = mix(mix(mix(c0, c1, smoothstep(0.08, 0.46, va)), c2, smoothstep(0.42, 0.80, va)), c3, smoothstep(0.76, 1.10, va));
    dhx = 0.5 * (sx.y - sxm.y) * 2.4; dhy = 0.5 * (sy.y - sym.y) * 2.4;
  }
  let n = normalize(vec3<f32>(-dhx * 16.0, 1.0, -dhy * 16.0));
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let col_lin = ulg_srgb_to_linear(col);
  let f0 = vec3<f32>(ulg_dielectric_f0(1.38));
  let lit = ulg_pbr_direct(n, v, normalize(vec3<f32>(0.45, 0.85, 0.35)), col_lin, f0, 0.0, 0.32, vec3<f32>(2.25))
    + ulg_pbr_env_hemi(n, v, col_lin, f0, 0.0, 0.32, vec3<f32>(0.42, 0.50, 0.62), vec3<f32>(0.28, 0.34, 0.42), vec3<f32>(0.14, 0.18, 0.24));
  let edge_d = min(min(in.uv.x, 1.0 - in.uv.x), min(in.uv.y, 1.0 - in.uv.y));
  let rim = (1.0 - smoothstep(0.0, 0.012, edge_d)) * 0.25;
  return vec4<f32>(iv_tonemap(lit + ulg_srgb_to_linear(vec3<f32>(0.35, 0.72, 1.0)) * rim), 1.0);
}
`,Ui=`
${j}
${Ni}

@group(0) @binding(0) var<uniform> u: InVolUniforms;

struct VsIn {
  @location(0) pos_part: vec4<f32>,
  @location(1) norm_zone: vec4<f32>,
  @location(2) col_emiss: vec4<f32>,
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) col_emiss: vec4<f32>,
  @location(3) zone: f32,
};

@vertex
fn vs_iv_spec(in: VsIn) -> VsOut {
  var pos = in.pos_part.xyz;
  var nrm = in.norm_zone.xyz;
  let zone = in.norm_zone.w;
  if (zone >= 1.5 && zone < 5.5) {
    let t = u.cam_up_time.w;
    let bone = in.pos_part.w;
    let arousal = clamp(u.tint_a.w, 0.0, 1.5);
    let gait_hz = select(1.15, clamp(u.tint_b.w, 0.35, 3.6), u.tint_b.w > 0.10);
    let h_lift = clamp((pos.y + 1.86) * 0.58, 0.0, 1.35);
    let breath_ph = t * (1.7 + arousal * 1.45);
    let breath = sin(breath_ph) * (0.022 + arousal * 0.016) * h_lift;
    let lat_n = normalize(vec3<f32>(nrm.x, 0.0, nrm.z) + vec3<f32>(1.0e-4, 0.0, 0.0));
    pos = pos + lat_n * breath;
    pos.y = pos.y + cos(breath_ph) * (0.018 + arousal * 0.014) * h_lift;
    let wave_ph = t * gait_hz * 3.14159265 - pos.z * 1.55 + bone * 0.75;
    let is_app = bone >= 1.5;
    let sway = select(0.036, 0.088, is_app) * (0.75 + 0.45 * arousal) * h_lift;
    pos = pos + vec3<f32>(sin(wave_ph) * sway, cos(wave_ph + bone * 0.45) * select(0.016, 0.052, is_app) * (0.75 + 0.45 * arousal) * h_lift, select(0.0, sin(wave_ph + 1.57) * 0.042 * h_lift, is_app));
  }
  let wp = iv_to_render(pos, u.xform);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.norm = nrm;
  out.col_emiss = in.col_emiss;
  out.zone = zone;
  return out;
}

@fragment
fn fs_iv_spec_solid(in: VsOut) -> @location(0) vec4<f32> {
  let n = normalize(in.norm);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let l1 = normalize(vec3<f32>(0.42, 0.86, 0.48));
  let base_lin = ulg_srgb_to_linear(in.col_emiss.rgb);
  let is_floor = in.zone < 1.5;
  let is_mineral = in.zone > 3.5 && in.zone < 5.5;
  let metallic = select(0.0, 0.22, is_mineral);
  let roughness = select(select(0.32, 0.24, is_mineral), 0.68, is_floor);
  let f0 = mix(vec3<f32>(ulg_dielectric_f0(select(1.44, 1.54, is_floor || is_mineral))), base_lin, metallic);
  let direct = ulg_pbr_direct(n, v, l1, base_lin, f0, metallic, roughness, vec3<f32>(2.45, 2.42, 2.34))
    + ulg_pbr_direct(n, v, normalize(vec3<f32>(-0.62, 0.28, -0.58)), base_lin, f0, metallic, roughness, vec3<f32>(0.74, 0.92, 1.06));
  let env = ulg_pbr_env_hemi(n, v, base_lin, f0, metallic, roughness, vec3<f32>(0.22, 0.42, 0.52), vec3<f32>(0.12, 0.24, 0.30), vec3<f32>(0.04, 0.08, 0.10));
  let col = direct + env + base_lin * max(0.0, in.col_emiss.w) * 1.45;
  return vec4<f32>(iv_tonemap(col), 1.0);
}

@fragment
fn fs_iv_spec_glass(in: VsOut) -> @location(0) vec4<f32> {
  let n = normalize(in.norm);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let ndv = abs(dot(n, v));
  let fres = ulg_fresnel_schlick(ndv, vec3<f32>(ulg_dielectric_f0(1.52))).x;
  let base_g = ulg_srgb_to_linear(in.col_emiss.rgb);
  if (in.zone > 5.5) {
    return vec4<f32>(iv_tonemap(base_g * (1.45 + 0.85 * ndv)), clamp(in.col_emiss.w * 0.55, 0.25, 0.95));
  }
  let alpha = clamp(in.col_emiss.w * (0.35 + 1.45 * fres), 0.05, 0.58);
  return vec4<f32>(iv_tonemap(base_g * (0.75 + 1.35 * fres) + vec3<f32>(0.45, 0.82, 1.0) * fres * 0.55), alpha);
}
`;function U(e,t){let n=e.createBuffer({label:`ws-invol-uniforms`,size:256*8,usage:Mi.UNIFORM|Mi.COPY_DST}),r=new Float32Array(52),i=m(),a=e.createBuffer({label:`ws-invol-pbr-lut`,size:i.byteLength,usage:Mi.STORAGE|Mi.COPY_DST});e.queue.writeBuffer(a,0,i);let o={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},s={color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},c={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},l={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},u={format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`},d=(n,r,i,a,{blend:o=null,depth:s=l,cullMode:c=`none`,buffers:u=[]}={})=>{let d=e.createShaderModule({label:n,code:r});return e.createRenderPipeline({label:n,layout:`auto`,vertex:{module:d,entryPoint:i,buffers:u},fragment:{module:d,entryPoint:a,targets:[{format:t,...o?{blend:o}:{}}]},primitive:{topology:`triangle-list`,cullMode:c},depthStencil:s})},f=d(`ws-iv-vol`,Pi,`vs_iv_vol`,`fs_iv_vol`,{blend:o,depth:u,cullMode:`front`}),p=d(`ws-iv-pts`,Fi,`vs_iv_pts`,`fs_iv_pts`,{blend:s,depth:u}),h=d(`ws-iv-pts-light`,Fi,`vs_iv_pts`,`fs_iv_pts`,{blend:o,depth:u}),g=d(`ws-iv-org-atom`,Ii,`vs_iv_org_atom`,`fs_iv_org_atom`,{depth:l}),_=d(`ws-iv-org-bond`,Li,`vs_iv_org_bond`,`fs_iv_org_bond`,{blend:c,depth:l}),v=d(`ws-iv-md-atom`,Ri,`vs_iv_md`,`fs_iv_md`,{depth:l}),y=d(`ws-iv-spin`,zi,`vs_iv_spin`,`fs_iv_spin`,{depth:l}),b=d(`ws-iv-bio-bead`,Bi,`vs_iv_bio_bead`,`fs_iv_bio_bead`,{depth:l}),x=d(`ws-iv-bio-link`,Vi,`vs_iv_bio_link`,`fs_iv_bio_link`,{depth:l}),S=d(`ws-iv-field`,Hi,`vs_iv_field`,`fs_iv_field`,{depth:l}),C=[{arrayStride:48,attributes:[{shaderLocation:0,offset:0,format:`float32x4`},{shaderLocation:1,offset:16,format:`float32x4`},{shaderLocation:2,offset:32,format:`float32x4`}]}],w=d(`ws-iv-spec-solid`,Ui,`vs_iv_spec`,`fs_iv_spec_solid`,{depth:l,buffers:C}),T=d(`ws-iv-spec-glass`,Ui,`vs_iv_spec`,`fs_iv_spec_glass`,{blend:c,depth:u,buffers:C});function E(t,{vp:i,eye:a,right:o,up:s,timeSec:c,xform:l,mode:u=0,aux0:d=0,p0:f=[0,0,0,1],p1:p=[0,0,0,1],tintA:m=[.22,.85,.62,0],tintB:h=[.92,.68,.24,0]}){return r.set(i,0),r[16]=a[0],r[17]=a[1],r[18]=a[2],r[19]=u,r[20]=o[0],r[21]=o[1],r[22]=o[2],r[23]=d,r[24]=s[0],r[25]=s[1],r[26]=s[2],r[27]=c,r[28]=l[0],r[29]=l[1],r[30]=l[2],r[31]=l[3],r[32]=f[0],r[33]=f[1],r[34]=f[2],r[35]=f[3],r[36]=p[0],r[37]=p[1],r[38]=p[2],r[39]=p[3],r[40]=m[0],r[41]=m[1],r[42]=m[2],r[43]=m[3],r[44]=h[0],r[45]=h[1],r[46]=h[2],r[47]=h[3],e.queue.writeBuffer(n,t*256,r),{buffer:n,offset:t*256,size:208}}let D=!1;function O(t,n,{vp:r,eye:i,right:o,up:s,renderOrigin:c,renderScale:l,timeSec:u=0,lightTheme:d=!1}={}){if(D||!n)return;let m=1/Math.max(1e-30,Number(l)||1),C=Array.isArray(n.centerWorldM)?n.centerWorldM:[0,0,0],O=Number.isFinite(n.scaleToWorldM)&&n.scaleToWorldM>0?n.scaleToWorldM:1,k=[(C[0]-(c?.[0]||0))*m,(C[1]-(c?.[1]||0))*m,(C[2]-(c?.[2]||0))*m,O*m];if(!Number.isFinite(k[3])||k[3]<=1e-7||k[3]>=1e7)return;let A=+!!d,j=0;if(n.spatialField?.fieldBuffer){let a=n.spatialField,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[a.fieldMode??0,a.fieldW??128,a.fieldH??128,1],p1:[0,A,0,1],tintA:a.orgTintA||[.22,.85,.62,0],tintB:a.orgTintB||[.92,.68,.24,0]}),l=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.fieldBuffer}}]});t.setPipeline(S),t.setBindGroup(0,l),t.draw(9216*6)}if(n.organicMol?.atomsBuffer&&n.organicMol.atomCount>0){let c=n.organicMol,l=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,mode:c.repStyle??0,aux0:c.espBlend??0,p0:[0,c.atomCount,c.piPointSize??.17,c.sphereScale??1],p1:[0,A,0,1],tintA:[.12,.84,1,0],tintB:[1,.24,.68,0]});if(c.bondsBuffer&&c.bondCount>0){let n=e.createBindGroup({layout:_.getBindGroupLayout(0),entries:[{binding:0,resource:l},{binding:1,resource:{buffer:c.atomsBuffer}},{binding:2,resource:{buffer:c.bondsBuffer}}]});t.setPipeline(_),t.setBindGroup(0,n),t.draw(6,c.bondCount)}let f=e.createBindGroup({layout:g.getBindGroupLayout(0),entries:[{binding:0,resource:l},{binding:1,resource:{buffer:c.atomsBuffer}},{binding:2,resource:{buffer:a}}]});if(t.setPipeline(g),t.setBindGroup(0,f),t.draw(6,c.atomCount),c.piCloudBuffer&&c.piCloudCount>0&&c.showPiMo!==!1){let n=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[0,c.piCloudCount,c.piPointSize??.18,.16],p1:[0,A,0,1],tintA:[.12,.84,1,0],tintB:[1,.24,.68,0]}),a=d?h:p,l=e.createBindGroup({layout:a.getBindGroupLayout(0),entries:[{binding:0,resource:n},{binding:1,resource:{buffer:c.piCloudBuffer}}]});t.setPipeline(a),t.setBindGroup(0,l),t.draw(6,c.piCloudCount)}}if(n.mdAtoms?.positionsBuffer&&n.mdAtoms?.velocitiesBuffer&&n.mdAtoms.atomCount>0){let c=n.mdAtoms,l=c.boxLengthsA||[10,10,10],d=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[c.atomicZ??26,c.radiusLocal??.95,0,1],p1:[c.colorMode??0,A,c.tempScaleK??600,1],tintA:[l[0]*.5,l[1]*.5,l[2]*.5,0],tintB:[l[0],l[1],l[2],0]}),f=e.createBindGroup({layout:v.getBindGroupLayout(0),entries:[{binding:0,resource:d},{binding:1,resource:{buffer:c.positionsBuffer}},{binding:2,resource:{buffer:c.velocitiesBuffer}},{binding:3,resource:{buffer:a}}]});t.setPipeline(v),t.setBindGroup(0,f),t.draw(6,c.atomCount)}if(n.spinLattice?.spinsBuffer&&Array.isArray(n.spinLattice.dims)){let a=n.spinLattice,[c,l,d]=a.dims,f=c*l*d;if(f>0){let n=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[c,l,d,a.spacingLocal??.35],p1:[0,A,0,1]}),p=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:n},{binding:1,resource:{buffer:a.spinsBuffer}}]});t.setPipeline(y),t.setBindGroup(0,p),t.draw(6,f)}}if(n.bioEntities){let a=n.bioEntities,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[0,a.beadCount??0,Number.isFinite(a.clipZ)?a.clipZ:999,a.sphereScale??1],p1:[a.linkMode??0,A,0,1],tintA:a.orgTintA||[.22,.85,.62,0],tintB:a.orgTintB||[.92,.68,.24,1.15]});if(a.solidMeshBuffer&&a.solidMeshVertCount>0){let n=e.createBindGroup({layout:w.getBindGroupLayout(0),entries:[{binding:0,resource:c}]});t.setPipeline(w),t.setBindGroup(0,n),t.setVertexBuffer(0,a.solidMeshBuffer),t.draw(a.solidMeshVertCount)}if(a.beadsBuffer&&a.beadCount>0){if(a.linkCount>0&&a.linkMode>0){let n=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.beadsBuffer}}]});t.setPipeline(x),t.setBindGroup(0,n),t.draw(6,a.linkCount)}let n=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.beadsBuffer}}]});t.setPipeline(b),t.setBindGroup(0,n),t.draw(6,a.beadCount)}if(a.glassMeshBuffer&&a.glassMeshVertCount>0){let n=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:[{binding:0,resource:c}]});t.setPipeline(T),t.setBindGroup(0,n),t.setVertexBuffer(0,a.glassMeshBuffer),t.draw(a.glassMeshVertCount)}}if(n.volume3d?.buffer&&n.volume3d.dim>0){let a=n.volume3d,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[a.dim,a.boxHalfLocal??1,0,1],p1:[0,A,0,a.densityScale??2.2]}),l=e.createBindGroup({layout:f.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.buffer}}]});t.setPipeline(f),t.setBindGroup(0,l),t.draw(36)}if(n.pointCloud?.buffer&&n.pointCloud.count>0){let a=n.pointCloud,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[0,a.count,a.pointSizeLocal??.022,a.opacity??.24],p1:[0,A,0,1],tintA:a.colorA||[.35,.88,1,1],tintB:a.colorB||[.68,.36,1,1]}),l=d?h:p,f=e.createBindGroup({layout:l.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.buffer}}]});t.setPipeline(l),t.setBindGroup(0,f),t.draw(6,a.count)}}function k(){if(!D){D=!0;try{n.destroy()}catch{}try{a.destroy()}catch{}}}return Object.freeze({drawInPass:O,dispose:k})}var Wi=`ulg.workshop.webgpu-renderer.v1`;function Gi(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Ki(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function qi(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function Ji(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return!Number.isFinite(A)||Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}function Yi(e){let t=Math.max(1e-16,Number.isFinite(e?.distance)?e.distance:2.65),n=Number.isFinite(e?.target?.[0])?e.target[0]:0,r=Number.isFinite(e?.target?.[1])?e.target[1]:.55,i=Number.isFinite(e?.target?.[2])?e.target[2]:0;return t>=.25&&t<=250&&Math.max(Math.abs(n),Math.abs(r),Math.abs(i))<=250?{isFloatingOrigin:!1,renderOrigin:[0,0,0],renderScale:1,distSi:t,targetSi:[n,r,i]}:{isFloatingOrigin:!0,renderOrigin:[n,r,i],renderScale:2**Math.max(-64,Math.min(96,Math.round(Math.log2(t)))),distSi:t,targetSi:[n,r,i]}}function Xi(e,t){let n=Math.max(-1.52,Math.min(1.52,Number.isFinite(e?.pitch)?e.pitch:.42)),r=Number.isFinite(e?.yaw)?e.yaw:.62,{isFloatingOrigin:i,renderOrigin:a,renderScale:o,distSi:s,targetSi:c}=Yi(e),l=Number.isFinite(t)&&t>.05?t:1,u=Math.cos(r),d=Math.sin(r),f=Math.cos(n),p=Math.sin(n),m=[c[0]+s*f*d,c[1]+s*p,c[2]+s*f*u],h=s/o,g=i?0:c[0],_=i?0:c[1],v=i?0:c[2],y=[g+h*f*d,_+h*p,v+h*f*u],b=Gi([g-y[0],_-y[1],v-y[2]]),x=Ki(b,[0,1,0]),S=Math.hypot(x[0],x[1],x[2])>1e-5?Gi(x):Gi([u,0,-d]),C=Ki(S,b),w=new Float32Array([S[0],C[0],-b[0],0,S[1],C[1],-b[1],0,S[2],C[2],-b[2],0,-qi(S,y),-qi(C,y),qi(b,y),1]),T=Math.max(1e-4,h*.02),E=Math.max(400,i?h*2e3:Math.max(8500,h*2e3)),D=1/Math.tan(.72*.5),O=1/(T-E),k=new Float32Array([D/Math.max(.2,l),0,0,0,0,D,0,0,0,0,E*O,-1,0,0,T*E*O,0]),A=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)A[e*4+t]=k[0+t]*w[e*4+0]+k[4+t]*w[e*4+1]+k[8+t]*w[e*4+2]+k[12+t]*w[e*4+3];return{eye:y,eyeSi:m,vp:A,invVp:Ji(A),right:S,up:C,forward:b,renderOrigin:a,renderScale:o,isFloatingOrigin:i}}function Zi(e,t,n,r){let{eyeSi:i,invVp:a}=Xi(e,t),o=e=>{let t=a[0]*n+a[4]*r+a[8]*e+a[12],i=a[1]*n+a[5]*r+a[9]*e+a[13],o=a[2]*n+a[6]*r+a[10]*e+a[14],s=a[3]*n+a[7]*r+a[11]*e+a[15]||1;return[t/s,i/s,o/s]},s=o(0),c=o(1);return{origin:i,dir:Gi([c[0]-s[0],c[1]-s[1],c[2]-s[2]])}}function Qi(e,t,n,r,i,a=null){if(!e||!Array.isArray(e.pos)||!Array.isArray(e.scale))return null;let{vp:o,renderOrigin:s,renderScale:c}=a||Xi(t,n),l=1/c,u=(e.pos[0]-s[0])*l,d=(e.pos[1]-s[1])*l,f=(e.pos[2]-s[2])*l,p=Ae(e.rotDeg),m=Math.abs(e.scale[0]||0)*l,h=Math.abs(e.scale[1]||0)*l,g=Math.abs(e.scale[2]||0)*l,_=(e,t,n)=>{let a=o[0]*e+o[4]*t+o[8]*n+o[12],s=o[1]*e+o[5]*t+o[9]*n+o[13],c=o[2]*e+o[6]*t+o[10]*n+o[14],l=o[3]*e+o[7]*t+o[11]*n+o[15];if(!(l>1e-7)||c<-l||c>l*1.0001)return null;let u=a/l,d=s/l;return[(u*.5+.5)*r,(.5-d*.5)*i]},v=1/0,y=1/0,b=-1/0,x=-1/0,S=0,C=_(u,d,f);C&&(v=b=C[0],y=x=C[1],S+=1);for(let e of[-1,1])for(let t of[-1,1])for(let n of[-1,1]){let r=Et(p,[e*m,t*h,n*g]),i=_(u+r[0],d+r[1],f+r[2]);i&&(i[0]<v&&(v=i[0]),i[0]>b&&(b=i[0]),i[1]<y&&(y=i[1]),i[1]>x&&(x=i[1]),S+=1)}return S===0?null:{minX:v,minY:y,maxX:b,maxY:x,centerX:C?C[0]:.5*(v+b),centerY:C?C[1]:.5*(y+x),inFront:!0}}function $i(e){let t=e instanceof Uint16Array?e:new Uint16Array(e);if(t.length%2!=0){let e=new Uint16Array(t.length+1);return e.set(t),e[t.length]=t[t.length-1]||0,{indices:e,drawCount:t.length}}return{indices:t,drawCount:t.length}}function ea(){let e=[-1,-1,1,0,0,1,0,0,1,-1,1,0,0,1,0,0,1,1,1,0,0,1,0,0,-1,1,1,0,0,1,0,0,1,-1,-1,0,0,-1,0,0,-1,-1,-1,0,0,-1,0,0,-1,1,-1,0,0,-1,0,0,1,1,-1,0,0,-1,0,0,-1,1,1,0,1,0,0,0,1,1,1,0,1,0,0,0,1,1,-1,0,1,0,0,0,-1,1,-1,0,1,0,0,0,-1,-1,-1,0,-1,0,0,0,1,-1,-1,0,-1,0,0,0,1,-1,1,0,-1,0,0,0,-1,-1,1,0,-1,0,0,0,1,-1,1,1,0,0,0,0,1,-1,-1,1,0,0,0,0,1,1,-1,1,0,0,0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0,0,0,-1,-1,1,-1,0,0,0,0,-1,1,1,-1,0,0,0,0,-1,1,-1,-1,0,0,0,0],t=$i([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23]);return{vertices:new Float32Array(e),indices:t.indices,drawCount:t.drawCount}}function ta(e=24){let t=[],n=[];t.push(0,1,0,0,1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/8;t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let a=$i(n);return{vertices:new Float32Array(t),indices:a.indices,drawCount:a.drawCount}}function na(e=20,t=14){let n=[],r=[];for(let r=0;r<=t;r+=1){let i=r/t*Math.PI;for(let t=0;t<=e;t+=1){let r=t/e*Math.PI*2,a=-Math.sin(i)*Math.cos(r),o=Math.cos(i),s=Math.sin(i)*Math.sin(r);n.push(a,o,s,a,o,s,0,0)}}let i=e+1;for(let n=0;n<t;n+=1)for(let a=0;a<e;a+=1){let e=n*i+a,o=e+1,s=e+i,c=s+1;n!==0&&r.push(e,c,o),n!==t-1&&r.push(e,s,c)}let a=$i(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function ra(e=28){let t=[],n=[];for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=0+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let r=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,-i,0,-a,1,0,i,-1,a,-i,0,-a,1,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+3,e+1,e,e+2,e+3)}let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,0,1,0,0,0,i,1,a,0,1,0,1,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+2,e+3,e,e+3,e+1)}let a=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,-1,a,0,-1,0,0,0,i,-1,a,0,-1,0,1,0)}for(let t=0;t<e;t+=1){let e=a+t*2;n.push(e,e+3,e+2,e,e+1,e+3)}let o=$i(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function ia(e=24){let t=[],n=[];t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,(t+1)%e+1,t+1);let r=t.length/8,i=1/Math.sqrt(5),a=2/Math.sqrt(5);for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,o=Math.sin(r),s=Math.cos(r);t.push(0,1,0,o*a,i,s*a,0,0,o,-1,s,o*a,i,s*a,0,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+1,e+3)}let o=$i(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function aa(e=28,t=16){let n=[],r=[];for(let r=0;r<=e;r+=1){let i=r/e*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let e=0;e<=t;e+=1){let r=e/t*Math.PI*2,i=Math.cos(r),s=Math.sin(r);n.push(a,0,o,i*a,s,i*o,0,0)}}let i=t+1;for(let n=0;n<e;n+=1)for(let e=0;e<t;e+=1){let t=n*i+e,a=t+1,o=t+i,s=o+1;r.push(t,o,a,a,o,s)}let a=$i(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function oa(e=12){let t=Nn(e,1),n=t.length,r=[],i=[];r.push(0,1,0,0,1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],1,t[e][1],0,1,0,0,0);for(let e=0;e<n;e+=1)i.push(0,e+1,(e+1)%n+1);let a=r.length/8;r.push(0,-1,0,0,-1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],-1,t[e][1],0,-1,0,0,0);for(let e=0;e<n;e+=1)i.push(a,a+(e+1)%n+1,a+e+1);for(let e=0;e<n;e+=1){let a=t[e][0],o=t[e][1],s=t[(e+1)%n][0],c=t[(e+1)%n][1],l=s-a,[u,d,f]=Gi([-(c-o),0,l]),p=r.length/8;r.push(a,1,o,u,d,f,0,0),r.push(a,-1,o,u,d,f,0,0),r.push(s,-1,c,u,d,f,0,0),r.push(s,1,c,u,d,f,0,0),i.push(p,p+1,p+2,p,p+2,p+3)}let o=$i(i);return{vertices:new Float32Array(r),indices:o.indices,drawCount:o.drawCount}}function sa(){return ea()}function ca(){let e=[],t=[],n=(t,n,r,i,a,o,s,c)=>{let l=e.length/8;return e.push(t,n,r,i,a,o,s,c),l},r=(r,i,a,o)=>{let s=.015,c=.315,l=.46,u=.044,d=(e,t,n,r)=>[i[0]*e+(a[0]*n+o[0]*r)*t,i[1]*e+(a[1]*n+o[1]*r)*t,i[2]*e+(a[2]*n+o[2]*r)*t],f=e.length/8;for(let e=0;e<=12;e+=1){let t=e/12*Math.PI*2,i=Math.cos(t),c=Math.sin(t),l=[a[0]*i+o[0]*c,a[1]*i+o[1]*c,a[2]*i+o[2]*c],u=d(.028,s,i,c),f=d(.33,s,i,c);n(u[0],u[1],u[2],l[0],l[1],l[2],r,0),n(f[0],f[1],f[2],l[0],l[1],l[2],r,0)}for(let e=0;e<12;e+=1){let n=f+e*2;t.push(n,n+2,n+3,n,n+3,n+1)}let p=l-c,m=1/Math.hypot(p,u),h=[i[0]*l,i[1]*l,i[2]*l];for(let e=0;e<12;e+=1){let s=e/12*Math.PI*2,l=(e+1)/12*Math.PI*2,f=.5*(s+l),g=Math.cos(s),_=Math.sin(s),v=Math.cos(l),y=Math.sin(l),b=Math.cos(f),x=Math.sin(f),S=d(c,u,g,_),C=d(c,u,v,y),w=[((a[0]*g+o[0]*_)*p+i[0]*u)*m,((a[1]*g+o[1]*_)*p+i[1]*u)*m,((a[2]*g+o[2]*_)*p+i[2]*u)*m],T=[((a[0]*v+o[0]*y)*p+i[0]*u)*m,((a[1]*v+o[1]*y)*p+i[1]*u)*m,((a[2]*v+o[2]*y)*p+i[2]*u)*m],E=[((a[0]*b+o[0]*x)*p+i[0]*u)*m,((a[1]*b+o[1]*x)*p+i[1]*u)*m,((a[2]*b+o[2]*x)*p+i[2]*u)*m],D=n(S[0],S[1],S[2],w[0],w[1],w[2],r,1),O=n(C[0],C[1],C[2],T[0],T[1],T[2],r,1),k=n(h[0],h[1],h[2],E[0],E[1],E[2],r,1);t.push(D,O,k)}let g=n(i[0]*c,i[1]*c,i[2]*c,-i[0],-i[1],-i[2],r,1),_=e.length/8;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=d(c,u,Math.cos(t),Math.sin(t));n(a[0],a[1],a[2],-i[0],-i[1],-i[2],r,1)}for(let e=0;e<12;e+=1)t.push(g,_+(e+1)%12,_+e)};r(0,[1,0,0],[0,1,0],[0,0,1]),r(1,[0,1,0],[0,0,1],[1,0,0]),r(2,[0,0,1],[1,0,0],[0,1,0]);let i=.03,a=ea(),o=e.length/8;for(let t=0;t<a.vertices.length;t+=8)e.push(a.vertices[t]*i,a.vertices[t+1]*i,a.vertices[t+2]*i,a.vertices[t+3],a.vertices[t+4],a.vertices[t+5],3,0);for(let e=0;e<a.drawCount;e+=1)t.push(o+a.indices[e]);let s=$i(t);return{vertices:new Float32Array(e),indices:s.indices,drawCount:s.drawCount}}function la(){let e=[],t=[],n=n=>{let r=.013,i=e.length/8;for(let t=0;t<=24;t+=1){let i=t/24*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let t=0;t<=8;t+=1){let i=t/8*Math.PI*2,s=Math.cos(i),c=Math.sin(i),l=.23+r*s,u=l*a,d=r*c,f=l*o,p=s*a,m=c,h=s*o;n?e.push(u,d,f,p,m,h,0,0):e.push(u,f,d,p,h,m,0,0)}}for(let e=0;e<24;e+=1)for(let n=0;n<8;n+=1){let r=i+e*9+n,a=r+9;t.push(r,a,a+1,r,a+1,r+1)}};n(!0),n(!1);let r=na(12,8),i=e.length/8,a=.052;for(let t=0;t<r.vertices.length;t+=8)e.push(r.vertices[t]*a,r.vertices[t+1]*a,r.vertices[t+2]*a,r.vertices[t+3],r.vertices[t+4],r.vertices[t+5],1,0);for(let e=0;e<r.drawCount;e+=1)t.push(i+r.indices[e]);let o=$i(t);return{vertices:new Float32Array(e),indices:o.indices,drawCount:o.drawCount}}var ua=8,da=640,fa=Rn(`fr.em_sensor`),pa=`
struct FrameUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  eye_time: vec4<f32>,         // xyz = eye (render-chart), w = sim_time
  light_dir: vec4<f32>,        // xyz = sun dir, w = light_theme (0 dark, 1 paper light, -1 lights out)
  grid_dims: vec4<u32>,        // xyz = nx, ny, nz, w = cell_count
  domain_min: vec4<f32>,       // xyz = minM (sim-chart), w = overlay_mode (0=auto, 1=em, 2=fluid, 3=neutron, 4=off)
  domain_max: vec4<f32>,       // xyz = maxM (sim-chart), w = primary selected_sub_idx (-1 none)
  gizmo_pos: vec4<f32>,        // xyz = gizmo anchor (render-chart), w = gizmo_scale_render (0 hidden)
  cam_target: vec4<f32>,       // xyz = camera target (render-chart), w = gizmo_hover_axis (-1 none, 0/1/2)
  tool_ind: vec4<f32>,         // xyz = interactive tool pos (render-chart), w = tool_code (0 none, 1 grab, 2 torch, 3 cryo)
  sel_mask: array<vec4<u32>, 3>, // 384-bit multi-part selection bitmask (1 bit per sub_idx in 0..383)
  sim_xform: vec4<f32>,        // xyz = (simOrigin - renderOrigin) / renderScale, w = simScale / renderScale
  grid_params: vec4<f32>,      // x = floor_y_render, y = grid_minor_render, z = grid_major_render, w = grid_extent_render
  grid_origin: vec4<f32>,      // x = phase_major_x, y = phase_major_z, z = world_origin_x_render, w = world_origin_z_render
  em_sensor: vec4<f32>,        // x = log10LambdaMin [-13..+1], y = log10LambdaMax, z = sensorActive (0|1), w = gain
  bb_meta: vec4<f32>,                  // x = active_count (0..8), y = enabled (0|1), z = reserved, w = reserved
  bb_lights_pos: array<vec4<f32>, 8>,  // xyz = pos (render-chart), w = radius_render
  bb_lights_spec: array<vec4<f32>, 8>, // x = temp_k, y = emissivity, z = radius_si, w = source_sub_idx (-1 non-solid)
};
`,ma=`
fn ws_planck_vis_radiance(temp_k: f32, eps: f32) -> vec3<f32> {
  if (temp_k <= 760.0 || eps <= 1.0e-4) { return vec3<f32>(0.0); }
  let t_p = clamp(temp_k, 760.0, 40000.0);
  let c2 = 14387.769;
  let lam = vec3<f32>(0.615, 0.540, 0.455);
  let lam5 = lam * lam * lam * lam * lam;
  let ex = min(vec3<f32>(70.0), vec3<f32>(c2) / (lam * t_p));
  let b_raw = vec3<f32>(1.0) / (lam5 * max(vec3<f32>(1.0e-6), exp(ex) - vec3<f32>(1.0)));
  let ex65 = vec3<f32>(c2) / (lam * 6500.0);
  let b65 = vec3<f32>(1.0) / (lam5 * (exp(ex65) - vec3<f32>(1.0)));
  let wb_ref = b65 / max(1.0e-12, max(b65.r, max(b65.g, b65.b)));
  let wb = b_raw / max(vec3<f32>(1.0e-12), wb_ref);
  let max_c = max(1.0e-20, max(wb.r, max(wb.g, wb.b)));
  let chrom = wb / max_c;
  let ramp = smoothstep(760.0, 1140.0, t_p);
  let sb_lin = clamp(pow(t_p / 1200.0, 1.55) * 0.90 + log(1.0 + max(0.0, t_p - 1200.0) / 1400.0) * 0.70, 0.0, 9.0);
  return chrom * (ramp * sb_lin * eps);
}

fn ws_planck_point_radiance(temp_k: f32, eps: f32) -> vec3<f32> {
  if (eps <= 1.0e-4) { return vec3<f32>(0.0); }
  if (fr.em_sensor.z > 0.5) {
    if (temp_k <= 330.0) { return vec3<f32>(0.0); }
    let t_p = clamp(temp_k, 330.0, 40000.0);
    let bb_vis = ws_planck_vis_radiance(t_p, eps);
    let uv_s = smoothstep(2400.0, 8500.0, t_p) * 1.15 * eps;
    let xr_s = (smoothstep(8000.0, 24000.0, t_p) * 0.92 + smoothstep(1.0e5, 2.0e7, t_p) * 0.58) * eps;
    let warm_gain = smoothstep(330.0, 520.0, t_p) * eps;
    return em_sensor_map_rgb(bb_vis, t_p, uv_s, xr_s, 0.0, 0.0) * max(0.35, warm_gain);
  }
  return ws_planck_vis_radiance(temp_k, eps);
}

fn ws_bb_point_atten(dist_c: f32, light_r: f32) -> f32 {
  let r_eff = max(1.0e-5, light_r);
  let d_ratio = max(0.35, (dist_c - r_eff * 0.55) / r_eff);
  return 3.2 / (0.40 + d_ratio * d_ratio * 0.14);
}

fn ws_eval_bb_solid(
  world_pos: vec3<f32>,
  n: vec3<f32>,
  v: vec3<f32>,
  albedo_lin: vec3<f32>,
  f0_rgb: vec3<f32>,
  metallic: f32,
  roughness: f32,
  transmission: f32,
  self_sub_idx: f32
) -> vec3<f32> {
  if (fr.bb_meta.y < 0.5 || fr.bb_meta.x < 0.5) { return vec3<f32>(0.0); }
  let cnt = min(8u, u32(round(fr.bb_meta.x)));
  var acc = vec3<f32>(0.0);
  for (var i = 0u; i < cnt; i = i + 1u) {
    let spec = fr.bb_lights_spec[i];
    if (spec.w >= -0.25 && abs(spec.w - self_sub_idx) < 0.25) { continue; }
    let lp = fr.bb_lights_pos[i];
    let to_l = lp.xyz - world_pos;
    let dist_c = length(to_l);
    let l_dir = to_l / max(1.0e-5, dist_c);
    let rad = ws_planck_point_radiance(spec.x, spec.y) * ws_bb_point_atten(dist_c, lp.w);
    acc = acc + ulg_pbr_direct(n, v, l_dir, albedo_lin, f0_rgb, metallic, roughness, rad);
    if (transmission > 0.05) {
      let wrap = clamp(dot(n, l_dir) * 0.45 + 0.55, 0.0, 1.0);
      acc = acc + albedo_lin * transmission * rad * wrap * 0.16;
    }
  }
  return acc;
}

fn ws_eval_bb_floor(world_pos: vec3<f32>, v: vec3<f32>, albedo_lin: vec3<f32>, roughness: f32) -> vec3<f32> {
  if (fr.bb_meta.y < 0.5 || fr.bb_meta.x < 0.5) { return vec3<f32>(0.0); }
  let cnt = min(8u, u32(round(fr.bb_meta.x)));
  let n_up = vec3<f32>(0.0, 1.0, 0.0);
  var acc = vec3<f32>(0.0);
  for (var i = 0u; i < cnt; i = i + 1u) {
    let lp = fr.bb_lights_pos[i];
    let spec = fr.bb_lights_spec[i];
    let to_l = lp.xyz - world_pos;
    let dist_c = length(to_l);
    let l_dir = to_l / max(1.0e-5, dist_c);
    let rad = ws_planck_point_radiance(spec.x, spec.y) * ws_bb_point_atten(dist_c, lp.w);
    acc = acc + ulg_pbr_direct(n_up, v, l_dir, albedo_lin, vec3<f32>(0.04), 0.0, roughness, rad);
  }
  return acc;
}

fn ws_eval_bb_vol_scatter(p_sim: vec3<f32>) -> vec3<f32> {
  if (fr.bb_meta.y < 0.5 || fr.bb_meta.x < 0.5) { return vec3<f32>(0.0); }
  let p_render = fr.sim_xform.xyz + p_sim * fr.sim_xform.w;
  let cnt = min(8u, u32(round(fr.bb_meta.x)));
  var acc = vec3<f32>(0.0);
  for (var i = 0u; i < cnt; i = i + 1u) {
    let lp = fr.bb_lights_pos[i];
    let spec = fr.bb_lights_spec[i];
    let dist_c = length(lp.xyz - p_render);
    acc = acc + ws_planck_point_radiance(spec.x, spec.y) * (ws_bb_point_atten(dist_c, lp.w) * 0.28);
  }
  return acc;
}
`,ha=`
${pa}
${F}
${j}
${fa}
${ma}

struct WorkshopBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,
  lquat: vec4<f32>,
  scale_inner: vec4<f32>,
  sub_meta: vec4<f32>,
  mag_curr: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> subs: array<WorkshopSubPrim>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read> draw_list: array<u32>;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}
fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

struct VsIn {
  @location(0) pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) tag: vec2<f32>,
};

struct VsOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wpos: vec3<f32>,
  @location(1) wnorm: vec3<f32>,
  @location(2) @interpolate(flat) mat_idx: u32,
  @location(3) @interpolate(flat) temp_k: f32,
  @location(4) @interpolate(flat) selected: f32,
  @location(5) @interpolate(flat) damage: f32,
  @location(6) @interpolate(flat) em_mag_curr: vec2<f32>, // x = |M| (T), y = |I_coil| (A)
  @location(7) @interpolate(flat) sub_idx_f: f32,
};

@vertex
fn vs_solid(in: VsIn, @builtin(instance_index) inst: u32) -> VsOut {
  let dl_len = max(1u, arrayLength(&draw_list));
  let sub_idx = min(draw_list[min(inst, dl_len - 1u)], max(1u, arrayLength(&subs)) - 1u);
  let s = subs[sub_idx];
  let bi = min(u32(max(0.0, round(s.sub_meta.x))), max(1u, arrayLength(&bodies)) - 1u);
  let b = bodies[bi];
  // Rigid bodies whose mass transferred to MLS-MPM continuum (intactFrac < 0.05) or individually shattered
  // sub-primitives (state.z >= 0.999) render strictly via ULG's MPM rubble/droplet/isosurface pipelines!
  if (b.thermo.y < 0.05 || s.state.z >= 0.999) {
    var hidden: VsOut;
    hidden.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    hidden.wpos = vec3<f32>(0.0);
    hidden.wnorm = vec3<f32>(0.0, 1.0, 0.0);
    hidden.mat_idx = 0u;
    hidden.temp_k = 300.0;
    hidden.selected = 0.0;
    hidden.damage = 0.0;
    hidden.em_mag_curr = vec2<f32>(0.0);
    hidden.sub_idx_f = -1.0;
    return hidden;
  }
  let wp_sub = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
  let wq_sub = normalize(q_mul(b.quat, s.lquat));
  let sid = u32(round(s.lpos_shape.w));

  var wpos_sim = wp_sub;
  var wnorm = vec3<f32>(0.0, 1.0, 0.0);

  if (sid == 8u) {
    // Exact local metric custom Wings3D closed-manifold mesh (vertices in sim/render chart units with crease normals!)
    wpos_sim = wp_sub + q_rot(wq_sub, in.pos);
    wnorm = normalize(q_rot(wq_sub, in.norm));
  } else if (sid == 5u) {
    // Exact parametric Torus matching sub_solid_sdf_local (R = 0.72*r_out, r_min = min(sc.y, 0.28*r_out))
    let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_maj = max(1.0e-5, r_out * 0.72);
    let r_min = max(1.0e-5, min(s.scale_inner.y, r_out * 0.28));
    let torus_p = in.pos * r_maj + in.norm * r_min;
    wpos_sim = wp_sub + q_rot(wq_sub, torus_p);
    wnorm = normalize(q_rot(wq_sub, in.norm));
  } else {
    var lp = in.pos;
    // Scale inner bore vertices of Tube cleanly to exact per-instance innerRadiusRatio!
    if (sid == 3u && in.tag.x > 0.5) {
      let ir = clamp(s.scale_inner.w, 0.15, 0.92);
      lp = vec3<f32>(lp.x * ir, lp.y, lp.z * ir);
    }
    // Match exact isotropic physics radii (Sphere mean r; Cylinder/Tube/Cone/Gear mean XZ r) so visuals === SDF/inertia!
    var eff_sc = s.scale_inner.xyz;
    if (sid == 2u) {
      let r_sph = max(1.0e-5, (eff_sc.x + eff_sc.y + eff_sc.z) * 0.333333);
      eff_sc = vec3<f32>(r_sph, r_sph, r_sph);
    } else if (sid == 1u || sid == 3u || sid == 4u || sid == 6u) {
      let r_xz = 0.5 * (eff_sc.x + eff_sc.z);
      eff_sc = vec3<f32>(r_xz, eff_sc.y, r_xz);
    }
    var scaled = lp * eff_sc;
    let inv_s = vec3<f32>(1.0) / max(eff_sc, vec3<f32>(1.0e-6));
    var n_loc = normalize(in.norm * inv_s);
    if (sid == 7u) {
      let cb = cos(0.45);
      let sb = sin(0.45);
      scaled = vec3<f32>(scaled.x * cb - scaled.z * sb, scaled.y, scaled.x * sb + scaled.z * cb);
      n_loc = vec3<f32>(n_loc.x * cb - n_loc.z * sb, n_loc.y, n_loc.x * sb + n_loc.z * cb);
    }
    wpos_sim = wp_sub + q_rot(wq_sub, scaled);
    wnorm = normalize(q_rot(wq_sub, n_loc));
  }

  let wpos = fr.sim_xform.xyz + wpos_sim * fr.sim_xform.w;

  // 384-bit multi-part selection bitmask lookup (primary = 1.0, secondary multi-selected = 0.7)
  let word_idx = sub_idx >> 5u;
  let bit_mask = 1u << (sub_idx & 31u);
  let vec_idx = word_idx >> 2u;
  let comp_idx = word_idx & 3u;
  var mask_word = 0u;
  if (vec_idx == 0u) { mask_word = fr.sel_mask[0][comp_idx]; }
  else if (vec_idx == 1u) { mask_word = fr.sel_mask[1][comp_idx]; }
  else if (vec_idx == 2u) { mask_word = fr.sel_mask[2][comp_idx]; }
  let is_primary = i32(sub_idx) == i32(round(fr.domain_max.w));
  let is_multi = (mask_word & bit_mask) != 0u;

  var out: VsOut;
  out.clip = fr.vp * vec4<f32>(wpos, 1.0);
  out.wpos = wpos;
  out.wnorm = wnorm;
  out.mat_idx = u32(max(0.0, round(s.sub_meta.y)));
  // Honest per-sub temperature tracking (preserves cryo Nb3Sn 4.2 K vs hot W vessel on same welded body!)
  out.temp_k = max(1.8, s.state.x + (b.thermo.x - s.state.y));
  out.selected = select(select(0.0, 0.7, is_multi), 1.0, is_primary);
  out.damage = clamp(max(s.state.z, 1.0 - b.thermo.y), 0.0, 1.0);
  out.em_mag_curr = vec2<f32>(length(s.mag_curr.xyz), abs(s.mag_curr.w));
  out.sub_idx_f = f32(sub_idx);
  return out;
}

@fragment
fn fs_solid(in: VsOut) -> @location(0) vec4<f32> {
  let max_m = max(1u, arrayLength(&mats)) - 1u;
  let m = mats[min(in.mat_idx, max_m)];
  let n = normalize(in.wnorm);
  let v = normalize(fr.eye_time.xyz - in.wpos);
  let l1 = normalize(fr.light_dir.xyz);
  let l2 = normalize(vec3<f32>(-0.65, 0.55, -0.52));
  let lights_out = fr.light_dir.w < -0.5;
  let room_lit = select(1.0, 0.0, lights_out);
  let is_light = fr.light_dir.w > 0.5;

  let sky_zen = select(vec3<f32>(0.16, 0.24, 0.36), vec3<f32>(0.34, 0.44, 0.58), is_light);
  let sky_hor = select(vec3<f32>(0.08, 0.11, 0.16), vec3<f32>(0.46, 0.48, 0.48), is_light);
  let ground = select(vec3<f32>(0.04, 0.05, 0.06), vec3<f32>(0.16, 0.16, 0.15), is_light);

  var albedo_m = m.pbr0.xyz;
  var rough_m = m.pbr1.w;
  if (in.damage > 0.05) {
    albedo_m = albedo_m * mix(1.0, 0.44, in.damage);
    rough_m = clamp(rough_m + in.damage * 0.42, 0.08, 0.96);
  }
  let trans_m = clamp(m.optics.y, 0.0, 0.96);
  let is_trans_diel = (trans_m > 0.15) && (m.pbr0.w < 0.25);
  // Energy-conserving dielectric transmission: transparent ice/cryo/glass transmits light rather than
  // scattering opaque matte diffuse, with crisp Fresnel grazing specular highlights!
  let albedo_eff = select(albedo_m, albedo_m * (1.0 - trans_m * 0.78), is_trans_diel);
  let rough_eff = select(rough_m, min(rough_m, 0.14), is_trans_diel);
  let f0_eff = select(m.pbr1.xyz, max(m.pbr1.xyz, vec3<f32>(0.045)), is_trans_diel);

  let direct1 = ulg_pbr_direct(n, v, l1, albedo_eff, f0_eff, m.pbr0.w, rough_eff, vec3<f32>(2.85, 2.75, 2.55));
  let direct2 = ulg_pbr_direct(n, v, l2, albedo_eff, f0_eff, m.pbr0.w, rough_eff, vec3<f32>(0.95, 1.05, 1.25));
  let env = ulg_pbr_env_hemi(n, v, albedo_eff, f0_eff, m.pbr0.w, rough_eff, sky_zen, sky_hor, ground);
  var thermal_em = ulg_thermal_emission_lin(in.temp_k, m.optics.y);
  let ndv_surf = clamp(max(0.0, dot(n, v)), 0.0, 1.0);
  if (in.temp_k > 7500.0) {
    // Above 7,500 K Wien's peak shifts into UV/soft-X-rays: preserve full dark-shadowed Cook-Torrance
    // metallic PBR contrast on faces (zero flat diffuse wash!) and concentrate visible Rayleigh-Jeans
    // ionizing plasma-sheath glow strictly into a tight grazing Fresnel silhouette rim + subtle F0 warm glint.
    let hi_blend = smoothstep(7500.0, 4.0e4, in.temp_k);
    let rim_sheath = pow(max(0.0, 1.0 - ndv_surf), 4.8);
    let log_exc = clamp(log(in.temp_k / 7500.0) / 8.0, 0.0, 1.0);
    let k_em = ulg_kirchhoff_emissivity(m.optics.y);
    let metal_f0 = mix(albedo_m, m.pbr1.xyz, clamp(m.pbr0.w, 0.0, 1.0));
    let ndl_spec = pow(max(0.0, dot(n, l1)), 2.5);
    let rj_sheath = (
      metal_f0 * (0.02 + 0.10 * ndl_spec) * (0.50 + 0.50 * log_exc)
      + vec3<f32>(0.24, 0.56, 1.35) * rim_sheath * (0.28 + 0.42 * log_exc)
    ) * k_em;
    thermal_em = mix(thermal_em, rj_sheath, hi_blend);
  }

  let bb_col = ws_eval_bb_solid(in.wpos, n, v, albedo_eff, f0_eff, m.pbr0.w, rough_eff, trans_m, in.sub_idx_f);
  var col = (direct1 + direct2 + env) * room_lit + thermal_em;
  if (is_trans_diel && fr.em_sensor.z < 0.5) {
    // Physical Fresnel glazing + subtle internal scatter glow on translucent cryogenic/glass solids
    let fres_d = pow(max(0.0, 1.0 - ndv_surf), 2.8);
    let core_tint = albedo_m * vec3<f32>(0.38, 0.72, 1.12);
    col = col + core_tint * (0.08 + 0.58 * fres_d) * room_lit;
  }
  if (fr.em_sensor.z > 0.5) {
    let t_solid = max(2.7, in.temp_k);
    let ndv_em = clamp(max(0.0, dot(n, v)), 0.0, 1.0);
    let rim_em = pow(max(0.0, 1.0 - ndv_em), 1.8);
    let l_min_em = min(fr.em_sensor.x, fr.em_sensor.y);
    let l_max_em = max(l_min_em + 0.12, max(fr.em_sensor.x, fr.em_sensor.y));
    let l_mid_em = 0.5 * (l_min_em + l_max_em);
    let is_xray_band = l_max_em < -7.8;
    let is_ir_band = l_mid_em > -6.0 && l_mid_em < -3.6;
    // Physical UV/X-ray thermal tails + Gate 1-2 electromagnetic/magnetic/superconducting Radio + nuclear Gamma
    let uv_s = smoothstep(2400.0, 8500.0, t_solid) * 1.15;
    let xr_s = smoothstep(8000.0, 24000.0, t_solid) * 0.92 + smoothstep(1.0e5, 2.0e7, t_solid) * 0.58;
    let mag_sig = clamp(in.em_mag_curr.x * 0.65 + m.em1.x * 0.22, 0.0, 1.15);
    let coil_sig = clamp(log(1.0 + in.em_mag_curr.y * 0.005) * 0.35, 0.0, 1.35);
    let sc_sig = select(0.0, 0.45, m.em0.w > 0.5);
    let rad_s = clamp(mag_sig + coil_sig + sc_sig, 0.0, 1.65);
    let is_fissile = (m.nuc0.x + m.nuc0.y) > 1.0e-4 && m.nuc1.y > 1.0;
    let gam_s = select(0.0, 0.42 + 1.65 * smoothstep(320.0, 2200.0, t_solid), is_fissile);
    col = em_sensor_map_rgb(col, t_solid, uv_s, xr_s, rad_s, gam_s);
    // Physical Stefan-Boltzmann dynamic range compression in IR bands (300 K room-temp solids read dim/cool
    // while 450-3000 K heated vessels, flames & cores blaze brightly instead of saturating uniformly at 300 K!)
    if (is_ir_band) {
      let t_dyn = clamp(pow(t_solid / 540.0, 2.35), 0.14, 3.6);
      let hot_shift = smoothstep(380.0, 1400.0, t_solid);
      let ir_tint = mix(vec3<f32>(0.72, 0.24, 0.48), vec3<f32>(1.15, 0.98, 0.72), hot_shift);
      col = col * t_dyn * ir_tint;
    }
    // Crisp Beer-Lambert radiographic silhouette on non-emitting structural housings in X-Ray / Gamma mode
    if (is_xray_band) {
      let rho_norm = clamp(m.mech.x / 18500.0, 0.05, 1.0);
      let xray_shell = vec3<f32>(0.06, 0.18, 0.30) * (0.18 + 0.82 * rho_norm) * (0.24 + 0.95 * rim_em);
      col = col + xray_shell;
    }
    // Preserve readable 3D shading across non-visible EM bands
    let lam_n = 0.48 + 0.52 * clamp(dot(n, l1) * 0.5 + 0.5, 0.0, 1.0);
    col = col * mix(1.0, lam_n, select(0.45, 0.20, is_xray_band)) + bb_col;
  } else {
    col = col + bb_col;
  }
  if (in.selected > 0.35) {
    let rim = pow(clamp(1.0 - max(0.0, dot(n, v)), 0.0, 1.0), 2.0);
    let is_primary = in.selected > 0.85;
    if (is_light && fr.em_sensor.z < 0.5) {
      let tint = select(vec3<f32>(0.02, 0.52, 0.46), vec3<f32>(0.02, 0.36, 0.78), is_primary);
      col = mix(col, tint, 0.28 + 0.52 * rim);
    } else {
      let glow = select(vec3<f32>(0.12, 0.92, 0.68), vec3<f32>(0.22, 0.65, 1.0), is_primary);
      col = col + glow * (0.28 + 1.15 * rim);
    }
  }
  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  let fres_a = pow(max(0.0, 1.0 - ndv_surf), 2.2);
  let diel_alpha = clamp((1.0 - trans_m * 0.72) + fres_a * 0.58, 0.24, 0.92);
  let alpha = select(1.0, select(clamp(1.0 - m.optics.y * 0.48, 0.45, 0.96), diel_alpha, is_trans_diel), m.optics.y > 0.05);
  return vec4<f32>(mapped, alpha);
}
`,W=`
${pa}
${j}
${fa}
${ma}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct BgOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_bg(@builtin(vertex_index) vid: u32) -> BgOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: BgOut;
  out.clip = vec4<f32>(pts[vid], 0.9999, 1.0);
  out.ndc = pts[vid];
  return out;
}

fn bg_unproj(ndc: vec2<f32>, z: f32) -> vec3<f32> {
  let h = fr.inv_vp * vec4<f32>(ndc, z, 1.0);
  return h.xyz / max(1.0e-6, abs(h.w)) * select(-1.0, 1.0, h.w >= 0.0);
}

@fragment
fn fs_bg(in: BgOut) -> @location(0) vec4<f32> {
  let lights_out = fr.light_dir.w < -0.5;
  let is_light = fr.light_dir.w > 0.5;
  let rd = normalize(bg_unproj(in.ndc, 1.0) - bg_unproj(in.ndc, 0.0));
  let t = clamp(rd.y * 0.95 + 0.45, 0.0, 1.0);
  let bot = select(vec3<f32>(0.035, 0.045, 0.065), vec3<f32>(0.86, 0.84, 0.80), is_light);
  let top = select(vec3<f32>(0.085, 0.12, 0.19), vec3<f32>(0.96, 0.95, 0.92), is_light);
  var sky = select(mix(bot, top, t), vec3<f32>(0.0, 0.0, 0.0), lights_out);
  if (fr.em_sensor.z > 0.5) {
    // True 2.725 K Cosmic Microwave Background sky response (glows softly in CMB mm band, dark observatory sky elsewhere!)
    let sky_em = em_sensor_map_rgb(sky * 0.15, 2.725, 0.0, 0.0, 0.0, 0.0) * 0.24;
    sky = ulg_linear_to_srgb(ulg_aces_filmic(sky_em + vec3<f32>(0.002, 0.004, 0.008)));
  }
  return vec4<f32>(sky, 1.0);
}

struct FlOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wpos: vec3<f32>,
};

@vertex
fn vs_floor(@builtin(vertex_index) vid: u32) -> FlOut {
  let pts = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  // Translation-invariant, 40-OOM adaptive SI-decade floor centered beneath active camera target!
  let ext = max(20.0, fr.grid_params.w);
  let p = vec3<f32>(pts[vid].x * ext + fr.cam_target.x, fr.grid_params.x, pts[vid].y * ext + fr.cam_target.z);
  var out: FlOut;
  out.clip = fr.vp * vec4<f32>(p, 1.0);
  out.wpos = p;
  return out;
}

@fragment
fn fs_floor(in: FlOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let cam_dist = max(1e-4, length(fr.eye_time.xyz - fr.cam_target.xyz));
  let floor_y = fr.grid_params.x;
  let alt_fade = 1.0 - smoothstep(cam_dist * 4.5, cam_dist * 12.0, abs(fr.eye_time.y - floor_y));
  if (alt_fade < 0.01) { discard; }

  let p = in.wpos.xz;
  let g_min_step = max(1e-5, fr.grid_params.y);
  let g_maj_step = max(1e-5, fr.grid_params.z);
  let fade_r = max(g_maj_step * 52.0, cam_dist * 3.8);
  let dist = length(p - fr.cam_target.xz);
  let fade = clamp(1.0 - dist / fade_r, 0.0, 1.0) * alt_fade;

  // Crisp anti-aliased adaptive SI decade grid (0.2x minor, 1.0x major — bit-exact 0.2m/1.0m at L=0!)
  let u_min = (p + fr.grid_origin.xy) / g_min_step;
  let g_min = abs(fract(u_min - 0.5) - 0.5) / max(vec2<f32>(1e-4), fwidth(u_min));
  let line_min = 1.0 - clamp(min(g_min.x, g_min.y), 0.0, 1.0);
  let u_maj = (p + fr.grid_origin.xy) / g_maj_step;
  let g_maj = abs(fract(u_maj - 0.5) - 0.5) / max(vec2<f32>(1e-4), fwidth(u_maj));
  let line_maj = 1.0 - clamp(min(g_maj.x, g_maj.y), 0.0, 1.0);

  let base_lin = select(select(vec3<f32>(0.008, 0.011, 0.017), vec3<f32>(0.68, 0.66, 0.60), is_light), vec3<f32>(0.0), fr.light_dir.w < -0.5);
  let minor_lin = select(select(vec3<f32>(0.022, 0.036, 0.058), vec3<f32>(0.48, 0.47, 0.42), is_light), vec3<f32>(0.002, 0.003, 0.005), fr.light_dir.w < -0.5);
  let major_lin = select(select(vec3<f32>(0.065, 0.13, 0.24), vec3<f32>(0.22, 0.27, 0.34), is_light), vec3<f32>(0.006, 0.011, 0.020), fr.light_dir.w < -0.5);
  var col_lin = mix(base_lin, minor_lin, line_min * 0.48 * fade);
  col_lin = mix(col_lin, major_lin, line_maj * 0.78 * fade);
  let ax_w0 = g_maj_step * 0.008;
  let ax_w1 = g_maj_step * 0.025;
  let ax_x = 1.0 - smoothstep(ax_w0, ax_w1, abs(p.y - fr.grid_origin.w));
  let ax_z = 1.0 - smoothstep(ax_w0, ax_w1, abs(p.x - fr.grid_origin.z));
  let ax_gain = select(0.45, 0.08, fr.light_dir.w < -0.5);
  col_lin = mix(col_lin, vec3<f32>(0.45, 0.06, 0.06), ax_x * ax_gain * fade);
  col_lin = mix(col_lin, vec3<f32>(0.06, 0.18, 0.52), ax_z * ax_gain * fade);
  let v_fl = normalize(fr.eye_time.xyz - in.wpos);
  let floor_albedo = select(vec3<f32>(0.34, 0.36, 0.40), vec3<f32>(0.68, 0.66, 0.60), is_light);
  let bb_floor = ws_eval_bb_floor(in.wpos, v_fl, floor_albedo, 0.72) * fade;
  if (fr.em_sensor.z > 0.5) {
    // 300 K laboratory bench baseline under active EM passband: dim dark-indigo/cool baseline so heated parts pop!
    let l_mid_f = 0.5 * (fr.em_sensor.x + fr.em_sensor.y);
    let is_ir_f = l_mid_f > -6.0 && l_mid_f < -3.6;
    let floor_base_scale = select(0.08, 0.035, is_ir_f);
    let floor_em = em_sensor_map_rgb(col_lin * 0.15, 300.0, 0.0, 0.0, 0.0, 0.0) * floor_base_scale;
    let grid_hint = vec3<f32>(0.025, 0.055, 0.095) * ((line_min * 0.25 + line_maj * 0.65) * fade);
    col_lin = floor_em + grid_hint + bb_floor;
  } else {
    col_lin = col_lin + bb_floor;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col_lin)), 1.0);
}
`,ga=`
${pa}
${j}
${fa}
${ma}
${te}
${ee}
${M}
${Kn}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(3) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(4) var depth_tex: texture_depth_2d;
@group(0) @binding(5) var<uniform> ss_tree: SchroederTreeMeta;

struct VolOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

struct VolSample {
  emit: vec3<f32>,
  sigma_t: f32, // Physical extinction coefficient (1/m) for Beer-Lambert law
};

@vertex
fn vs_vol(@builtin(vertex_index) vid: u32) -> VolOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VolOut;
  out.clip = vec4<f32>(pts[vid], 0.0, 1.0);
  out.ndc = pts[vid];
  return out;
}

fn unproj(ndc: vec2<f32>, z: f32) -> vec3<f32> {
  let h = fr.inv_vp * vec4<f32>(ndc, z, 1.0);
  return h.xyz / max(1.0e-6, abs(h.w)) * select(-1.0, 1.0, h.w >= 0.0);
}

fn blackbody_plasma_lin(t_k: f32) -> vec3<f32> {
  // Continuous incandescent emission from 900 K deep amber -> 3000 K gold-white -> 15000+ K electric blue-white plasma
  let a = clamp((t_k - 850.0) / 2200.0, 0.0, 1.0);
  let b = clamp((t_k - 3200.0) / 10000.0, 0.0, 1.0);
  let low = mix(vec3<f32>(1.65, 0.28, 0.03), vec3<f32>(2.40, 1.45, 0.52), a);
  return mix(low, vec3<f32>(1.95, 2.35, 3.20), b);
}

fn schroeder_find_finest_level(p: vec3<f32>, active_levels: u32) -> u32 {
  for (var lv = 0u; lv < active_levels; lv = lv + 1u) {
    let ld = ss_tree.levels[lv];
    if (all(p >= ld.domain_min.xyz) && all(p <= ld.domain_max.xyz)) {
      return lv;
    }
  }
  return active_levels - 1u;
}

fn schroeder_sample_level(p: vec3<f32>, lv_idx: u32, mode: u32, behind_wall: bool) -> VolSample {
  let ld = ss_tree.levels[lv_idx];
  let nx = ss_tree.dims.x;
  let ny = ss_tree.dims.y;
  let nz = ss_tree.dims.z;
  let stride = ss_tree.dims.w;
  let slot = u32(max(0.0, round(ld.inv_span.w)));
  let base_off = slot * stride;
  let eos_mode = ss_tree.counts.w;
  let p_amb = max(1.0e3, ss_tree.ambient.x);

  let coord = (p - ld.domain_min.xyz) / max(vec3<f32>(1.0e-4), ld.spacing.xyz) - vec3<f32>(0.5);
  let max_i = vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i);
  let i0 = clamp(vec3<i32>(floor(coord)), vec3<i32>(0i), max_i);
  let i1 = min(i0 + vec3<i32>(1i), max_i);
  let f = clamp(coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var w_fl = 0.0;
  var p_fl = 0.0;
  var t_fl = 0.0;
  var z_fl = 0.0;
  var q_comb = 0.0;
  var rho_aer = 0.0;
  var rho_h2o = 0.0;
  var spd_fl = 0.0;
  var phi1 = 0.0;
  var phi2 = 0.0;
  var j_mag = 0.0;
  var b_mag = 0.0;
  var p_ne = 0.0;
  var p_ti = 0.0;

  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - f.z, f.z, dz == 1u);
    let cz = select(u32(i0.z), u32(i1.z), dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - f.y, f.y, dy == 1u);
      let cy = select(u32(i0.y), u32(i1.y), dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - f.x, f.x, dx == 1u);
        let cx = select(u32(i0.x), u32(i1.x), dx == 1u);
        let wt = wx * wy * wz;
        let idx = base_off + (cz * ny + cy) * nx + cx;

        let fc = fluid_cells[idx];
        if (fc.prim.w > 0.5) {
          w_fl = w_fl + wt;
          p_fl = p_fl + fc.prim.x * wt;
          t_fl = t_fl + fc.prim.y * wt;
          z_fl = z_fl + fc.prim.z * wt;
          q_comb = q_comb + max(0.0, fc.aux.w) * wt;
          rho_aer = rho_aer + max(0.0, fc.aux.y) * wt;
          rho_h2o = rho_h2o + max(0.0, fc.cons0.x - fc.cons1.z - fc.cons1.w) * wt;
          spd_fl = spd_fl + (length(fc.cons0.yzw) / max(0.05, fc.cons0.x)) * wt;
        }
        if (mode == 0u || mode == 3u) {
          let nc = n_cells[idx];
          phi1 = phi1 + nc.phi_p.x * wt;
          phi2 = phi2 + nc.phi_p.y * wt;
        }
        if (mode == 0u || mode == 1u) {
          let ec = em_cells[idx];
          j_mag = j_mag + length(ec.j_eta.xyz) * wt;
          b_mag = b_mag + length(ec.b_psi.xyz) * wt;
          p_ne = p_ne + ec.te_ti.z * wt;
          p_ti = p_ti + ec.te_ti.y * wt;
        }
      }
    }
  }

  if (w_fl > 1.0e-4) {
    let inv_wf = 1.0 / w_fl;
    p_fl = p_fl * inv_wf;
    t_fl = t_fl * inv_wf;
    z_fl = z_fl * inv_wf;
    q_comb = q_comb * inv_wf;
    rho_aer = rho_aer * inv_wf;
    rho_h2o = rho_h2o * inv_wf;
    spd_fl = spd_fl * inv_wf;
  }

  var emit = vec3<f32>(0.0);
  var sigma_t = 0.0;

  let em_active = fr.em_sensor.z > 0.5;
  if (em_active) {
    // Full-Spectrum Volumetric EM Sensor Mode (10^-13 m Gamma -> 10^1 m Radio):
    //   - JWST / Thermal IR pierces Mie smoke/dust (mie_vis_atten -> 0.18) and reveals live 3D thermal plumes >= 315 K!
    //   - 21 cm Radio / Synchrotron reveals live 3D EM current |J| and magnetic field |B|!
    //   - UV reveals live Cherenkov, N2+ air fluorescence, fusion plasma, and hot ionized fireballs!
    //   - X-Ray / Gamma reveals live 3D fission flux (phi1 + phi2), fusion Bremsstrahlung, and > 8,000 K plasma,
    //     penetrating solid steel containment walls with physical radiographic attenuation (behind_wall -> 0.55)!
    let l_min_v = min(fr.em_sensor.x, fr.em_sensor.y);
    let l_max_v = max(l_min_v + 0.12, max(fr.em_sensor.x, fr.em_sensor.y));
    let l_mid_v = 0.5 * (l_min_v + l_max_v);
    let is_xray_band_v = l_max_v < -7.8;
    let is_gamma_band_v = l_max_v < -10.5;
    let wall_atten = select(1.0, 0.55, behind_wall);
    let t_amb_v = max(200.0, ss_tree.ambient.y);
    let dx_v = max(0.05, ld.domain_max.w);
    let vol_scale_v = 1.0 / (1.0 + max(0.0, dx_v - 1.0) * 0.65);
    let rad_col_scale = 1.0 / (1.0 + max(0.0, dx_v - 0.15) * 2.4);

    var vis_v = vec3<f32>(0.0);
    var uv_v = 0.0;
    var xr_v = 0.0;
    var rad_v = 0.0;
    var gam_v = 0.0;
    var t_emit_v = 2.7;
    var sigma_v = 0.0;

    if (!behind_wall) {
      // 1. Live 3D EM |J|, |B| -> Radio / Synchrotron + Plasma UV/X-Ray/Gamma (column-depth scaled across SS levels)
      if (mode == 0u || mode == 1u) {
        let em_vol_scale_v = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 1.6);
        if (j_mag > 10.0) {
          let jf_v = clamp(log(1.0 + j_mag * 0.004) * 0.58, 0.0, 1.5);
          rad_v += jf_v;
          vis_v += vec3<f32>(0.06, 0.72, 1.35) * jf_v * 0.5;
          sigma_v += jf_v * 0.42 * em_vol_scale_v * select(1.0, 0.0, is_xray_band_v);
        }
        if (b_mag > 0.015) {
          let bf_v = clamp(b_mag * 0.82, 0.0, 1.35);
          rad_v += bf_v;
          sigma_v += bf_v * 0.28 * em_vol_scale_v * select(1.0, 0.0, is_xray_band_v);
        }
      }
      // 2. Live 3D Fluid Temperature (even invisible warm air/steam plumes > T_amb + 14 K glow in Thermal/JWST IR!)
      if ((mode == 0u || mode == 2u) && w_fl > 0.08) {
        let dt_fl = max(0.0, t_fl - t_amb_v);
        if (dt_fl > 14.0) {
          t_emit_v = max(t_emit_v, t_fl);
          let hot_w = clamp(dt_fl / 240.0, 0.06, 1.85);
          if (!is_xray_band_v || (t_fl > 9500.0 && !is_gamma_band_v)) {
            sigma_v += hot_w * 0.55 * w_fl * vol_scale_v * select(1.0, rad_col_scale * 0.35, is_xray_band_v);
          }
          if (t_fl > 680.0) {
            vis_v += blackbody_plasma_lin(t_fl) * clamp((t_fl - 650.0) / 2000.0, 0.0, 2.0);
          }
          if (t_fl > 3600.0) {
            uv_v += clamp((t_fl - 3600.0) / 7000.0, 0.0, 1.6);
          }
          if (t_fl > 9500.0) {
            xr_v += clamp((t_fl - 9500.0) / 18000.0, 0.0, 1.8);
          }
        }
        // Mie smoke/dust veil: optically thick in Visible, pierces smoothly in JWST IR / Thermal IR / Radio / X-Ray!
        if (rho_aer > 0.0006) {
          let mie_vis_atten = clamp(1.0 - smoothstep(-6.0, -4.4, l_mid_v) * 0.80 - smoothstep(-4.4, -2.0, l_mid_v) * 0.18, 0.03, 1.0)
            * select(1.0, 0.0, is_xray_band_v);
          let aer_n_v = smoothstep(0.0006, 0.006, rho_aer);
          let s_sm_v = clamp(aer_n_v * 0.48 + rho_aer * 16.0, 0.0, 2.6) * w_fl * vol_scale_v * mie_vis_atten;
          t_emit_v = max(t_emit_v, max(t_amb_v, t_fl));
          vis_v += vec3<f32>(0.55, 0.52, 0.48) * mie_vis_atten;
          sigma_v += s_sm_v;
        }
        // Compressible blast shockwave front compression heating & synchrotron ionization
        if (!is_xray_band_v && eos_mode == 0u && rho_h2o < 10.0 && p_fl > p_amb * 1.25) {
          let vol_scale_sh_v = 1.0 / (1.0 + max(0.0, dx_v - 1.0) * 1.80);
          let p_ov_v = clamp(log(p_fl / p_amb) * 0.45, 0.0, 1.5);
          t_emit_v = max(t_emit_v, max(t_fl, 420.0));
          rad_v += p_ov_v * 0.35;
          sigma_v += p_ov_v * 0.16 * w_fl * vol_scale_sh_v;
        }
      }
    }

    // 3. Penetrating High-Energy Emitters (visible both in open air AND radiographically through opaque walls in X-Ray/Gamma!)
    if ((mode == 0u || mode == 1u) && p_ne > 1.0e18 && p_ti > 500.0) {
      let pf_v = clamp(p_ti / 10000.0, 0.15, 1.8);
      t_emit_v = max(t_emit_v, max(20000.0, p_ti * 11604.0));
      uv_v += pf_v * 1.15;
      xr_v += pf_v * 1.85;
      gam_v += pf_v * 1.35 * smoothstep(500.0, 8000.0, p_ti);
      if (!behind_wall) { rad_v += pf_v * 0.65; }
      sigma_v += pf_v * 0.85 * rad_col_scale * wall_atten;
    }
    if (behind_wall && (mode == 0u || mode == 2u) && w_fl > 0.08 && t_fl > 8000.0) {
      let xhot = clamp((t_fl - 8000.0) / 18000.0, 0.0, 1.6);
      xr_v += xhot * 1.4;
      sigma_v += xhot * 0.45 * rad_col_scale * wall_atten;
    }
    if (mode == 0u || mode == 3u) {
      let phi_tot = phi1 + phi2;
      let in_water_v = (eos_mode == 0u) && (w_fl > 0.05) && (rho_h2o >= 5.0);
      // Localize prompt Gamma & X-Ray emission tightly to the active high-flux core (water moderator / fuel core
      // phi > 4e15 or prompt open-air core phi > 1e18) with steep power-law HDR falloff so ambient room air stays crystal-clear!
      let phi_thresh = select(1.0e18, 4.0e15, in_water_v || behind_wall);
      if (phi_tot > phi_thresh) {
        let log_n = clamp(log(phi_tot / phi_thresh) / 14.5, 0.0, 1.0);
        let nf_g = select(0.0, pow(log_n, 2.6), log_n > 0.0) * 1.95;
        gam_v += nf_g * 1.75;
        xr_v += nf_g * 1.20;
        if (!behind_wall) {
          if (in_water_v) {
            uv_v += nf_g * 1.45;
          } else if (phi_tot > 2.0e17) {
            uv_v += pow(clamp((phi_tot - 2.0e17) / 4.0e20, 0.0, 1.0), 0.55) * 1.8;
          }
        }
        sigma_v += nf_g * 0.62 * rad_col_scale * wall_atten;
      }
    }

    if (sigma_v <= 1.0e-4) {
      return VolSample(vec3<f32>(0.0), 0.0);
    }
    var mapped_v = em_sensor_map_rgb(vis_v, t_emit_v, uv_v, xr_v, rad_v, gam_v) * wall_atten;
    if (l_mid_v > -6.0 && l_mid_v < -3.6 && t_emit_v > 10.0) {
      let t_dyn_v = clamp(pow(t_emit_v / 520.0, 2.0), 0.16, 3.2);
      let hot_v = smoothstep(360.0, 1400.0, t_emit_v);
      mapped_v = mapped_v * t_dyn_v * mix(vec3<f32>(0.85, 0.30, 0.45), vec3<f32>(1.15, 0.96, 0.70), hot_v);
    }
    let lum_v = dot(mapped_v, vec3<f32>(0.2126, 0.7152, 0.0722));
    if (lum_v < 0.008) {
      return VolSample(vec3<f32>(0.0), 0.0);
    }
    let eff_sigma = sigma_v * clamp(lum_v * 1.15, 0.04, 1.45) * select(1.0, 0.65, is_xray_band_v && dx_v > 1.0);
    let emit_boost = select(1.0, 1.55, is_xray_band_v && dx_v > 1.0);
    return VolSample(mapped_v * eff_sigma * emit_boost, eff_sigma);
  }

  // 1. EM Current |J|, Magnetic |B|, & D-T Plasma Glow (linear radiance, m^-1 Beer-Lambert extinction)
  //    Scale optical depth across coarse Schroeder levels (1.0 at lab conductor scale dx <= 0.5 m) and keep
  //    luminous emission hue constant as |J| weakens (prevents opaque dark-teal absorption mud at multi-km scale!).
  //    In Human Visible Auto mode (mode == 0u), ambient-air EMP drift currents on coarse outer Schroeder levels
  //    (dx > 0.55 m) are optically invisible to the eye (visible light comes from incandescent fireball plasma,
  //    fusion Bremsstrahlung, water Cherenkov, and N2+ fluorescence); explicit EM Fields overlay (mode == 1u),
  //    21 cm Radio EM Sensor, or 3D EM Field Lines visualize |J| & |B| cleanly across all Schroeder levels!
  let em_vol_scale = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 1.6);
  if (mode == 0u || mode == 1u) {
    let show_j_vis = (mode == 1u) || (ld.domain_max.w <= 0.55);
    if (show_j_vis && j_mag > 15.0) {
      let jf = clamp(log(1.0 + j_mag * 0.002) * 0.35, 0.0, 1.0);
      let s_j = jf * jf * 0.34 * em_vol_scale;
      emit += vec3<f32>(0.08, 0.78, 1.48) * s_j;
      sigma_t += s_j;
    }
    if (mode == 1u && b_mag > 0.04) {
      let bf = clamp(b_mag * 0.45, 0.0, 1.0);
      let s_b = bf * bf * 0.22 * em_vol_scale;
      emit += vec3<f32>(0.46, 0.18, 1.22) * s_b;
      sigma_t += s_b;
    }
    if (p_ne > 1.0e18 && p_ti > 500.0) {
      let pf = clamp(p_ti / 12000.0, 0.05, 1.5);
      let s_p = pf * 0.85 * em_vol_scale;
      emit += vec3<f32>(1.65, 0.24, 1.15) * pf * s_p;
      sigma_t += s_p;
    }
  }

  // 2. Fluid Fireball Plasma, Billowing Smoke/Aerosol Mushroom Plume, Shockwave Front, Combustion & Steam
  //    Preserve bit-exact 1.0 optical depth on all lab levels (dx <= 1.0 m) while normalizing coarse multi-km
  //    Schroeder raymarch steps (ds = 0.75 * dx up to 224 m) so translucent shockwaves stay crystal-clear
  //    and giant rising mushroom clouds remain richly sculpted, luminous, and self-shadowed instead of flat fog!
  let t_amb = max(200.0, ss_tree.ambient.y);
  let dx_excess = max(0.0, ld.domain_max.w - 1.0);
  let vol_scale = 1.0 / (1.0 + dx_excess * 0.62);
  let vol_scale_sm = 1.0 / (1.0 + dx_excess * 0.38);
  let vol_scale_sh = 1.0 / (1.0 + dx_excess * 1.80);
  // Metal/oxide vapor condenses physically into optically opaque particulate fume/ash as T drops below ~4,200 K.
  let cond_f = 1.0 - smoothstep(3200.0, 5200.0, t_fl);
  let aer_vis = rho_aer * cond_f;
  if ((mode == 0u || mode == 2u) && w_fl > 0.08) {
    if (t_fl > 680.0) {
      // Incandescent blackbody fireball / hot rising plasma torus (physically attenuated inside opaque ash shroud!)
      let tf = clamp((t_fl - 650.0) / 2000.0, 0.0, 2.4);
      let dust_shroud = exp(-aer_vis * 2.2);
      let s_fb = clamp(tf * 1.10, 0.04, 2.35) * w_fl * vol_scale * dust_shroud;
      emit += blackbody_plasma_lin(t_fl) * (0.95 + 0.70 * tf) * s_fb;
      sigma_t += s_fb;
    } else if (q_comb > 5.0e3 || (t_fl > 620.0 && eos_mode == 1u)) {
      let ff = clamp((t_fl - 560.0) / 1400.0, 0.0, 1.2);
      let s_f = ff * 0.72 * w_fl * vol_scale;
      emit += vec3<f32>(1.90, 0.48, 0.05) * ff * s_f;
      sigma_t += s_f;
    }

    // Conserved smoke / vaporized-oxide / ground-scour dust plume (fc.aux.y) with physical sub-micron Mie
    // scattering (real cumulus / oxide fume onset at 0.6 g/m^3 = 0.0006 kg/m^3), real 3-tap cross-level
    // Beer-Lambert sun self-shadowing (bright sunlit cream-white cap tops, 3D grey folds, dark undersides),
    // and incandescent fireball core glow!
    let has_media_scatter = (aer_vis > 0.0006)
      || (rho_h2o > 0.15 && z_fl > 0.08 && t_fl > 365.0)
      || ((eos_mode == 0u) && (rho_h2o < 10.0) && (p_amb > 5.0e4) && (p_fl < p_amb * 0.82) && (t_fl < t_amb - 12.0));
    let bb_vol_irr = select(vec3<f32>(0.0), ws_eval_bb_vol_scatter(p), has_media_scatter);
    if (aer_vis > 0.0006) {
      let aer_n = smoothstep(0.0006, 0.006, aer_vis);
      let s_sm = clamp(aer_n * sqrt(aer_n) * 0.36 + aer_vis * 14.0, 0.0, 2.6) * w_fl * vol_scale_sm;
      let is_light_bg = fr.light_dir.w > 0.5;
      let sun_dir = normalize(fr.light_dir.xyz);
      let step_b = max(0.22, ld.domain_max.w);
      var tau_sun = 0.0;
      let taps = array<f32, 3>(1.4, 3.4, 6.8);
      let tap_ds = array<f32, 3>(1.6 * step_b, 2.5 * step_b, 3.8 * step_b);
      let active_lv_sh = clamp(ss_tree.counts.x, 1u, 16u);
      let outer_sh = ss_tree.levels[active_lv_sh - 1u];
      for (var st = 0u; st < 3u; st = st + 1u) {
        let p_sun = p + sun_dir * (taps[st] * step_b);
        if (all(p_sun >= outer_sh.domain_min.xyz) && all(p_sun <= outer_sh.domain_max.xyz)) {
          let slv = schroeder_find_finest_level(p_sun, active_lv_sh);
          let sld = ss_tree.levels[slv];
          let sslot = u32(max(0.0, round(sld.inv_span.w)));
          let su = (p_sun - sld.domain_min.xyz) * sld.inv_span.xyz;
          let sc = su * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
          let si = clamp(vec3<i32>(round(sc)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
          let sidx = sslot * stride + (u32(si.z) * ny + u32(si.y)) * nx + u32(si.x);
          let sfc = fluid_cells[sidx];
          if (sfc.prim.w > 0.5) {
            let cond_s = 1.0 - smoothstep(3200.0, 5200.0, sfc.prim.y);
            let ra_s = max(0.0, sfc.aux.y) * cond_s;
            let s_vol = 1.0 / (1.0 + max(0.0, sld.domain_max.w - 1.0) * 0.18);
            let ra_n = smoothstep(0.0006, 0.006, ra_s);
            tau_sun += (ra_n * sqrt(ra_n) * 0.62 + ra_s * 22.0) * s_vol * tap_ds[st];
          }
        }
      }
      let sun_trans = exp(-tau_sun);
      let lights_out_v = fr.light_dir.w < -0.5;
      let stem_col = select(vec3<f32>(0.05, 0.05, 0.06), vec3<f32>(0.18, 0.17, 0.17), is_light_bg);
      let cap_col = select(vec3<f32>(0.96, 0.90, 0.82), vec3<f32>(0.84, 0.80, 0.74), is_light_bg);
      let lit_smoke = mix(stem_col, cap_col, clamp(0.05 + 0.95 * sun_trans, 0.0, 1.0)) * select(1.0, 0.03, lights_out_v);
      // Warm incandescent orange-gold inner glow when heated by the core fireball (440-4600 K) without bleaching to chalk!
      let ember_f = smoothstep(440.0, 2200.0, t_fl);
      let bb_ember = blackbody_plasma_lin(clamp(t_fl, 950.0, 4600.0)) * (1.15 + 0.90 * ember_f);
      let smoke_rad = mix(lit_smoke, bb_ember, ember_f * 0.92) + bb_vol_irr * vec3<f32>(0.68, 0.64, 0.58);
      emit += smoke_rad * s_sm;
      sigma_t += s_sm;
    }

    // Boiler H2O steam OR adiabatic Wilson condensation cloud in supersonic rarefaction behind shockwave!
    let is_wilson = (eos_mode == 0u) && (rho_h2o < 10.0) && (p_amb > 5.0e4) && (p_fl < p_amb * 0.82) && (t_fl < t_amb - 12.0);
    let scatter_lit_gain = select(1.0, 0.06, fr.light_dir.w < -0.5);
    if (rho_h2o > 0.15 && z_fl > 0.08 && t_fl > 365.0) {
      let sf = clamp(z_fl * 0.75, 0.0, 0.85);
      let s_s = sf * 0.42 * w_fl * vol_scale;
      emit += (vec3<f32>(0.74, 0.85, 0.96) * scatter_lit_gain * sf + bb_vol_irr * vec3<f32>(0.78, 0.84, 0.90)) * s_s;
      sigma_t += s_s;
    } else if (is_wilson) {
      let wf = clamp((p_amb * 0.82 - p_fl) / (0.28 * p_amb), 0.0, 1.0);
      let s_w = wf * 0.42 * w_fl * vol_scale_sh;
      emit += (vec3<f32>(0.90, 0.95, 1.00) * scatter_lit_gain + bb_vol_irr * vec3<f32>(0.88, 0.92, 0.96)) * s_w;
      sigma_t += s_w;
    } else if (eos_mode == 0u && rho_h2o > 25.0 && z_fl <= 0.25 && t_fl <= 370.0) {
      // Physical liquid H2O optical scattering & high-speed whitewater froth aeration (e.g. hydro reservoir & penstock jet!)
      let liq_f = clamp(rho_h2o / 420.0, 0.0, 1.0);
      let foam_f = clamp((spd_fl - 4.0) / 28.0, 0.0, 1.0);
      let water_col = mix(vec3<f32>(0.05, 0.36, 0.68), vec3<f32>(0.84, 0.94, 1.00), foam_f * 0.80);
      let s_liq = liq_f * (0.48 + 0.95 * foam_f) * w_fl;
      emit += water_col * (0.76 + 0.62 * foam_f) * s_liq;
      sigma_t += s_liq;
    }

    // Translucent compressible blast shockwave shell (P > 1.25 * P_amb in open air!)
    if (eos_mode == 0u && rho_h2o < 10.0 && p_fl > p_amb * 1.25) {
      let p_over = clamp(log(p_fl / p_amb) * 0.45, 0.0, 1.5);
      let warm = clamp((t_fl - 360.0) / 720.0, 0.0, 1.0);
      let sh_col = mix(vec3<f32>(0.78, 0.92, 1.22), vec3<f32>(2.40, 1.28, 0.42), warm);
      let s_sh = p_over * 0.16 * w_fl * vol_scale_sh;
      emit += sh_col * (0.85 + 0.85 * p_over) * s_sh;
      sigma_t += s_sh;
    }
  }

  // 3. Water Cherenkov vs Open-Air Prompt N2+ Ionizing Fluorescence (ZERO flat-log cyan cube!)
  if (mode == 0u || mode == 3u) {
    let in_water = (eos_mode == 0u) && (w_fl > 0.05) && (rho_h2o >= 5.0);
    if (in_water) {
      // Dense liquid water Cherenkov radiation (strictly localized inside moderator pool!)
      let nf_th = select(0.0, clamp(log(phi2 / 1.0e14) * 0.22, 0.0, 1.0), phi2 > 1.0e14);
      let nf_fa = select(0.0, clamp(log(phi1 / 5.0e15) * 0.20, 0.0, 1.1), phi1 > 5.0e15);
      let nf_w = max(nf_th, nf_fa);
      if (nf_w > 0.005) {
        let s_cw = nf_w * 0.68;
        emit += vec3<f32>(0.08, 0.46, 1.95) * nf_w * s_cw;
        sigma_t += s_cw;
      }
    } else {
      // Open-air N2+ 391nm blue-violet fluorescence: power-law HDR falloff tracks true 1/r^2 dose rate
      // (blinding blue core at prompt peak, fading seamlessly to transparent sky with ZERO box edge!)
      let phi_air = phi1 + 0.5 * phi2;
      if (phi_air > 2.0e17) {
        let rad_col_scale_vis = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 2.4);
        let norm_p = clamp((phi_air - 2.0e17) / 4.0e20, 0.0, 1.0);
        let nf_a = pow(norm_p, 0.55) * 1.9;
        let s_ca = nf_a * 0.24 * rad_col_scale_vis;
        emit += vec3<f32>(0.12, 0.52, 2.35) * nf_a * s_ca;
        sigma_t += s_ca;
      }
    }
  }

  return VolSample(emit, sigma_t);
}

@fragment
fn fs_vol(in: VolOut) -> @location(0) vec4<f32> {
  let mode = u32(round(fr.domain_min.w));
  if (mode >= 4u) { discard; }
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let outer_ld = ss_tree.levels[active_levels - 1u];

  let sim_s = max(1.0e-20, fr.sim_xform.w);
  let inv_sim_s = 1.0 / sim_s;
  let ro_render = fr.eye_time.xyz;
  let ro = (ro_render - fr.sim_xform.xyz) * inv_sim_s;
  let p_near = unproj(in.ndc, 0.0);
  let p_far = unproj(in.ndc, 1.0);
  let rd = normalize(p_far - p_near);

  let bmin = outer_ld.domain_min.xyz;
  let bmax = outer_ld.domain_max.xyz;
  let inv_rd = vec3<f32>(1.0) / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (bmin - ro) * inv_rd;
  let t1 = (bmax - ro) * inv_rd;
  let tmin = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), max(min(t0.z, t1.z), 0.02));
  var tmax = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));

  // Clip ray against opaque solid & floor depth buffer so volumetric fields NEVER X-ray through opaque walls
  // in Human Visible / IR / UV / Radio modes — while in X-Ray / Gamma mode (em_sensor active & lambda_max < 16 nm),
  // allow penetrating nuclear & fusion gamma/X-ray emission to shine radiographically through opaque vessels!
  let dims = textureDimensions(depth_tex);
  let pix = clamp(vec2<i32>(in.clip.xy), vec2<i32>(0), vec2<i32>(dims) - vec2<i32>(1));
  let scene_z = textureLoad(depth_tex, pix, 0);
  let is_xray_pen = (fr.em_sensor.z > 0.5) && (max(fr.em_sensor.x, fr.em_sensor.y) < -7.8);
  var t_scene_hit = tmax + 1.0;
  if (scene_z < 0.9998) {
    let p_hit = unproj(in.ndc, scene_z);
    let t_scene = dot(p_hit - ro_render, rd) * inv_sim_s;
    t_scene_hit = t_scene + 0.015;
    if (!is_xray_pen) {
      tmax = min(tmax, t_scene_hit);
    }
  }
  if (tmax <= tmin) { discard; }

  let ray_len = tmax - tmin;
  // Jiménez (2014) per-pixel interleaved gradient noise start jitter eliminates coarse-voxel raymarch slicing bands!
  let ign = fract(52.9829189 * fract(dot(in.clip.xy, vec2<f32>(0.06711056, 0.00583715))));
  let lv_init = schroeder_find_finest_level(ro + rd * tmin, active_levels);
  let ds_init = min(max(0.05, ss_tree.levels[lv_init].domain_max.w * 0.55), ray_len);
  var t = min(tmax, tmin + ds_init * ign * 0.95);
  var accum = vec3<f32>(0.0);
  var trans = 1.0;

  // Exact O(log R) Schroeder Tree hierarchical raymarch: each nested dyadic level steps at 0.55 * dx_level
  // (0.08 m crisp steps inside the core stem & fireball, scaling smoothly 2x per outer level across 512+ m
  // WITHOUT inflating step size inside the core or introducing coarse slicing ribs!)
  for (var s = 0u; s < 128u; s = s + 1u) {
    if (t >= tmax || trans < 0.03) { break; }
    let p_cur = ro + rd * t;
    let lv = schroeder_find_finest_level(p_cur, active_levels);
    let ld = ss_tree.levels[lv];
    let rem_steps = f32(128u - s);
    let ds_cover = (tmax - t) / rem_steps;
    let ds_level = max(0.05, ld.domain_max.w * 0.55);
    let ds = min(select(ds_level, max(ds_level, ds_cover), lv >= 3u), tmax - t);
    let p = ro + rd * (t + 0.5 * ds);
    let behind_wall = is_xray_pen && ((t + 0.5 * ds) > t_scene_hit);

    var smp = schroeder_sample_level(p, lv, mode, behind_wall);
    let d_x = min(p.x - ld.domain_min.x, ld.domain_max.x - p.x) / max(1.0e-4, ld.spacing.x);
    let d_z = min(p.z - ld.domain_min.z, ld.domain_max.z - p.z) / max(1.0e-4, ld.spacing.z);
    let d_y = (ld.domain_max.y - p.y) / max(1.0e-4, ld.spacing.y);
    let d_edge = min(min(d_x, d_z), d_y);

    let c_lv = 0.5 * (ld.domain_min.xyz + ld.domain_max.xyz);
    let h_lv = max(vec3<f32>(1.0e-4), 0.5 * (ld.domain_max.xyz - ld.domain_min.xyz));
    let rel_xz_l = vec2<f32>((p.x - c_lv.x) / h_lv.x, (p.z - c_lv.z) / h_lv.z);
    let rel_y_l = max(0.0, (p.y - ld.domain_min.y) / max(1.0e-4, ld.domain_max.y - ld.domain_min.y));
    let r_ellip = length(vec3<f32>(rel_xz_l.x, max(0.0, rel_y_l - 0.04) * 1.14, rel_xz_l.y));

    if (lv + 1u < active_levels && (d_edge < 3.2 || r_ellip > 0.72)) {
      // Seamless ellipsoidal + 3.2-cell cross-fade into parent Schroeder level (ZERO visible nested cube seams!)
      let parent_smp = schroeder_sample_level(p, lv + 1u, mode, behind_wall);
      let w_fine = smoothstep(0.0, 3.2, d_edge) * (1.0 - smoothstep(0.72, 0.96, r_ellip));
      smp.emit = mix(parent_smp.emit, smp.emit, w_fine);
      smp.sigma_t = mix(parent_smp.sigma_t, smp.sigma_t, w_fine);
    } else if (lv + 1u == active_levels) {
      // Gentle ellipsoidal + edge outer-shell fade so late-time multi-km clouds never clip into a flat roof or box!
      let w_radial = select(1.0, 1.0 - smoothstep(0.58, 0.95, r_ellip), active_levels >= 2u);
      let s_e = smoothstep(0.0, 2.8, d_edge);
      let w_edge = select(1.0, s_e * sqrt(max(0.0, s_e)), d_edge < 2.8);
      let w_out = w_radial * w_edge;
      smp.emit = smp.emit * w_out;
      smp.sigma_t = smp.sigma_t * w_out;
    }

    if (smp.sigma_t > 1.0e-4) {
      let step_a = 1.0 - exp(-smp.sigma_t * ds);
      let avg_emit = smp.emit / smp.sigma_t;
      accum += trans * avg_emit * step_a;
      trans *= (1.0 - step_a);
    }
    t = t + ds;
  }

  let alpha_acc = 1.0 - trans;
  if (alpha_acc < 0.008) { discard; }
  // Tonemap linear volume radiance with canonical ACES + sRGB and output clean premultiplied alpha!
  let avg_lin = accum / max(1.0e-4, alpha_acc);
  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(avg_lin));
  let a_out = clamp(alpha_acc, 0.0, 0.94);
  return vec4<f32>(mapped * a_out, a_out);
}
`,_a=`
${pa}
${fa}

struct UnifiedTracer {
  pos_t: vec4<f32>,
  vel_k: vec4<f32>,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> tracers: array<UnifiedTracer>;

struct TrOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) col: vec4<f32>,
};

@vertex
fn vs_tracer(@builtin(vertex_index) vid: u32) -> TrOut {
  var out: TrOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let tr = tracers[min(pid, max(1u, arrayLength(&tracers)) - 1u)];
  if (tr.pos_t.w < 500.0 || tr.vel_k.z < 0.0) {
    out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.col = vec4<f32>(0.0);
    return out;
  }
  var q = vec2<f32>(0.0);
  if (corner == 0u) { q = vec2<f32>(-1.0, -1.0); }
  else if (corner == 1u) { q = vec2<f32>(1.0, -1.0); }
  else if (corner == 2u) { q = vec2<f32>(1.0, 1.0); }
  else if (corner == 3u) { q = vec2<f32>(-1.0, -1.0); }
  else if (corner == 4u) { q = vec2<f32>(1.0, 1.0); }
  else { q = vec2<f32>(-1.0, 1.0); }
  let tr_render = fr.sim_xform.xyz + tr.pos_t.xyz * fr.sim_xform.w;
  let clip = fr.vp * vec4<f32>(tr_render, 1.0);
  let sz = 0.022 * clip.w;
  out.clip = vec4<f32>(clip.x + q.x * sz, clip.y + q.y * sz, clip.z, clip.w);
  out.uv = q;
  let hot = clamp(tr.pos_t.w / 14000.0, 0.0, 1.0);
  var tr_col = mix(vec3<f32>(0.55, 0.88, 1.0), vec3<f32>(1.0, 0.96, 0.72), hot);
  if (fr.em_sensor.z > 0.5) {
    let t_tr = max(1000.0, tr.pos_t.w * 11604.0);
    tr_col = em_sensor_map_rgb(tr_col, t_tr, 0.9 + hot * 0.8, 1.1 + hot * 1.2, 0.65, 0.5 + hot * 1.1);
  }
  out.col = vec4<f32>(tr_col, 0.92);
  return out;
}

@fragment
fn fs_tracer(in: TrOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let a = exp(-r2 * 3.0) * in.col.a;
  return vec4<f32>(in.col.rgb * a, a);
}
`,va=`
${pa}
${j}
${fa}

struct StellarHydroRenderUniforms {
  hydro_xform: vec4<f32>, // xyz = (hydroOriginM - renderOrigin) / renderScale, w = hydroScaleM / renderScale
  params: vec4<f32>,      // x = pt_size_world, y = alpha_gain, z = teff_log10_or_param, w = particle_count
  extra: vec4<f32>,       // x = astroMode (0=stellar-hydro, 1=proto-disk, 2=galactic-pm, 3=cosmo-treepm, 4=embryo-spheres), y = scaleParam, z = boxHalf, w = reserved
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<uniform> sh: StellarHydroRenderUniforms;
@group(0) @binding(2) var<storage, read> hydro_raw: array<vec4<f32>>;

struct ShOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) col: vec4<f32>,
  @location(2) core_w: f32,
};

fn stellar_blackbody_rgb(log10_t: f32) -> vec3<f32> {
  if (log10_t < 2.2) { return vec3<f32>(0.42, 0.24, 0.82); }
  if (log10_t < 3.45) {
    let f = clamp((log10_t - 2.2) / 1.25, 0.0, 1.0);
    return mix(vec3<f32>(0.82, 0.26, 0.14), vec3<f32>(1.0, 0.58, 0.20), f);
  }
  if (log10_t < 4.1) {
    let f = clamp((log10_t - 3.45) / 0.65, 0.0, 1.0);
    return mix(vec3<f32>(1.0, 0.62, 0.24), vec3<f32>(1.0, 0.96, 0.84), f);
  }
  let f = clamp((log10_t - 4.1) / 2.2, 0.0, 1.0);
  return mix(vec3<f32>(0.96, 0.98, 1.0), vec3<f32>(0.44, 0.80, 1.0), f);
}

// Physically grounded ICF Deuterium plasma & X-ray ablation corona spectral mapper:
//   - Cryogenic D2 (< 3,000 K): deep translucent sapphire-ice solid/liquid sphere
//   - X-ray irradiated ablation corona (1e4..4e6 K): luminous UV-violet / indigo blowoff plumes
//   - Converging keV stagnation shell (4e6..2e7 K): vivid electric cyan-aqua compressed core
//   - Bosch-Hale D-D thermonuclear ignition (> 2e7 K, eps_fus > 0): blinding incandescent star core
fn icf_plasma_rgb(log10_t: f32, x_rad: f32, fus_glow: f32) -> vec3<f32> {
  let c_cryo = vec3<f32>(0.08, 0.48, 0.98);
  let c_warm = vec3<f32>(0.24, 0.42, 1.00);
  let c_ablate = vec3<f32>(0.68, 0.22, 1.00);
  let c_shock = vec3<f32>(0.18, 0.86, 1.00);
  let c_ignite = vec3<f32>(1.00, 0.95, 0.84);
  var c = mix(c_cryo, c_warm, smoothstep(2.4, 4.4, log10_t));
  c = mix(c, c_ablate, clamp(x_rad * 0.78 + smoothstep(4.2, 6.0, log10_t) * 0.42, 0.0, 1.0));
  c = mix(c, c_shock, smoothstep(5.9, 7.1, log10_t));
  c = mix(c, c_ignite, clamp(smoothstep(7.2, 8.1, log10_t) * 0.65 + fus_glow * 0.85, 0.0, 1.0));
  return c;
}

@vertex
fn vs_stellar_hydro(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) iid: u32
) -> ShOut {
  var out: ShOut;
  let astro_mode = u32(round(sh.extra.x));
  let stride_v4 = select(4u, 2u, astro_mode == 2u || astro_mode == 4u);
  let max_p = arrayLength(&hydro_raw) / stride_v4;
  if (iid >= max_p || f32(iid) >= sh.params.w) {
    out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.col = vec4<f32>(0.0);
    out.core_w = 0.0;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid % 6u];
  let base = iid * stride_v4;
  let pm = hydro_raw[base + 0u];
  var p_render = sh.hydro_xform.xyz + pm.xyz * sh.hydro_xform.w;
  var col = vec3<f32>(1.0);
  var alpha_out = sh.params.y;
  var world_r = sh.params.x;
  var min_ndc = 0.009;
  var max_ndc = 0.060;
  var core_w = 0.35;
  var em_temp_k = 5778.0;
  var em_uv = 0.0;
  var em_xr = 0.0;
  var em_rad = 0.0;
  var em_gam = 0.0;
  var is_dark_matter = false;

  if (astro_mode == 0u) {
    // Self-Gravitating Stellar Hydro (64 B = 4 vec4s)
    let th = hydro_raw[base + 2u];
    let st = hydro_raw[base + 3u];
    let log_t = th.x;
    let log_rho = th.y;
    let log_eps = th.w;
    let f_mol = clamp(st.x, 0.0, 1.0);
    let x_ion = clamp(st.y, 0.0, 1.0);

    let fusion_glow = smoothstep(-0.8, 4.2, log_eps);
    let dens_w = clamp((log_rho + 18.0) / 22.0, 0.12, 1.0);
    let thick_star = smoothstep(3.05, 3.85, log_t);
    let teff_log = select(3.76, sh.params.z, sh.params.z > 2.5);
    let t_phot = clamp(mix(teff_log, clamp(log_t - 2.35, 3.0, 4.7), 0.36), 3.0, 4.65);

    let c_bd = vec3<f32>(0.76, 0.16, 0.28);
    let c_rsg = vec3<f32>(1.00, 0.22, 0.06);
    let c_sun = vec3<f32>(1.00, 0.74, 0.26);
    let c_ob = vec3<f32>(0.40, 0.76, 1.00);
    var phot_col = mix(c_bd, c_rsg, smoothstep(3.05, 3.48, t_phot));
    phot_col = mix(phot_col, c_sun, smoothstep(3.52, 3.82, t_phot));
    phot_col = mix(phot_col, c_ob, smoothstep(3.88, 4.38, t_phot));

    let env_t = clamp((log_t - 4.6) / 2.6, 0.0, 1.0);
    let core_tint = mix(vec3<f32>(1.0, 0.90, 0.66), vec3<f32>(0.80, 0.95, 1.0), smoothstep(3.85, 4.30, teff_log));
    let solar_mid = mix(phot_col * (0.76 + 0.55 * env_t), core_tint, smoothstep(0.50, 0.98, env_t) * 0.75);
    let sn_flash = smoothstep(7.7, 8.6, log_t);
    let star_col = mix(solar_mid, vec3<f32>(0.76, 0.94, 1.0), clamp(fusion_glow * 0.45 + sn_flash * 0.85, 0.0, 1.0));
    let cold_neb = mix(vec3<f32>(0.28, 0.38, 0.96), vec3<f32>(0.74, 0.34, 0.92), 1.0 - f_mol * 0.55);
    let cloud_base = mix(cold_neb, stellar_blackbody_rgb(log_t), smoothstep(2.05, 2.85, log_t));
    let cloud_col = mix(cloud_base, vec3<f32>(0.54, 0.90, 1.0), clamp(fusion_glow * 0.48 + x_ion * 0.20, 0.0, 0.74));
    col = mix(cloud_col, star_col, thick_star) * (0.86 + 0.78 * fusion_glow + 0.40 * sn_flash);

    let compact_fac = mix(1.25, 0.56, smoothstep(0.35, 0.92, dens_w));
    world_r = sh.params.x * compact_fac * (1.0 + 0.34 * fusion_glow);
    min_ndc = select(0.009, 0.015, thick_star > 0.35 || fusion_glow > 0.15);
    max_ndc = select(0.060, 0.088, fusion_glow > 0.25);
    let crowd_atten = mix(1.0, 0.42, smoothstep(0.45, 0.95, dens_w));
    alpha_out = clamp(sh.params.y * crowd_atten * (0.48 + 0.58 * dens_w + 0.40 * fusion_glow), 0.025, 0.60);
    core_w = clamp(thick_star * 0.58 + fusion_glow * 0.42, 0.0, 1.0);
    em_temp_k = pow(10.0, clamp(log_t, 0.5, 8.8));
    em_uv = x_ion * 0.85 + smoothstep(3.8, 5.2, log_t) * 0.95;
    em_xr = smoothstep(5.5, 7.6, log_t) * 1.45 + fusion_glow * 0.90;
    em_rad = f_mol * 0.95 + (1.0 - x_ion) * 0.55;
    em_gam = fusion_glow * 1.65 + sn_flash * 2.00;
  } else if (astro_mode == 1u) {
    // Protoplanetary Disk Gas-Drag Pebbles (64 B = 4 vec4s: p0=pos/m, p2=[tempK, iceFrac, dragHeat, rAu], p3=[accBody, clump, seed, active])
    let th = hydro_raw[base + 2u];
    let info = hydro_raw[base + 3u];
    if (info.w < 0.5 || pm.w <= 0.0) {
      out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
      out.uv = vec2<f32>(0.0);
      out.col = vec4<f32>(0.0);
      out.core_w = 0.0;
      return out;
    }
    let temp_k = th.x;
    let ice_f = clamp(th.y, 0.0, 1.0);
    let hot_inner = smoothstep(240.0, 950.0, temp_k);
    let rocky_col = mix(vec3<f32>(0.96, 0.54, 0.20), vec3<f32>(1.00, 0.90, 0.55), hot_inner);
    let icy_col = mix(vec3<f32>(0.36, 0.72, 1.00), vec3<f32>(0.72, 0.90, 1.00), smoothstep(45.0, 165.0, temp_k));
    col = mix(rocky_col, icy_col, ice_f) * (0.95 + 0.45 * hot_inner);
    world_r = sh.params.x * mix(0.85, 1.15, ice_f);
    min_ndc = 0.008;
    max_ndc = 0.036;
    alpha_out = clamp(sh.params.y * (0.72 + 0.40 * hot_inner), 0.10, 0.68);
    core_w = 0.45 + 0.35 * hot_inner;
    em_temp_k = max(20.0, temp_k);
    em_rad = 0.18 + ice_f * 0.62;
  } else if (astro_mode == 2u) {
    // Galactic Particle-Mesh (32 B = 2 vec4s: p0=[x,y,z,m], p1=[vx,vy,vz,popTag])
    let vp = hydro_raw[base + 1u];
    let pop = vp.w;
    if (iid == 0u) {
      // Blazing central SMBH galactic nucleus
      col = vec3<f32>(1.00, 0.94, 0.78) * 2.2;
      world_r = sh.params.x * 3.8;
      min_ndc = 0.022;
      max_ndc = 0.095;
      alpha_out = 0.88;
      core_w = 0.95;
      em_temp_k = 1.5e6;
      em_uv = 1.6;
      em_xr = 2.2;
      em_rad = 1.9;
      em_gam = 1.8;
    } else if (pop < -0.5) {
      // Subtle translucent dark-matter halo tracer (strictly electromagnetically dark under real EM bands!)
      col = vec3<f32>(0.24, 0.22, 0.62);
      world_r = sh.params.x * 1.45;
      min_ndc = 0.007;
      max_ndc = 0.032;
      alpha_out = 0.09;
      core_w = 0.12;
      is_dark_matter = true;
    } else if (pop < 0.28) {
      // Warm golden central bulge stars
      col = mix(vec3<f32>(1.00, 0.72, 0.32), vec3<f32>(1.00, 0.92, 0.70), clamp(pop / 0.28, 0.0, 1.0)) * 1.25;
      world_r = sh.params.x * 1.05;
      min_ndc = 0.009;
      max_ndc = 0.044;
      alpha_out = 0.34;
      core_w = 0.68;
      em_temp_k = 4200.0;
    } else if (pop > 0.80) {
      // Star-forming magenta-pink H-II emission knots along spiral arms
      col = mix(vec3<f32>(1.00, 0.32, 0.68), vec3<f32>(0.64, 0.86, 1.00), clamp((pop - 0.80) / 0.20, 0.0, 1.0)) * 1.38;
      world_r = sh.params.x * 1.28;
      min_ndc = 0.010;
      max_ndc = 0.052;
      alpha_out = 0.42;
      core_w = 0.72;
      em_temp_k = 340.0;
      em_uv = 1.65;
      em_xr = 0.35;
      em_rad = 1.15;
    } else {
      // Young sapphire-blue / ivory OB spiral-arm disk stars
      let t_arm = clamp((pop - 0.28) / 0.52, 0.0, 1.0);
      col = mix(vec3<f32>(0.92, 0.90, 0.98), vec3<f32>(0.38, 0.74, 1.00), t_arm) * 1.18;
      world_r = sh.params.x * 0.98;
      min_ndc = 0.008;
      max_ndc = 0.042;
      alpha_out = 0.32;
      core_w = 0.58;
      em_temp_k = mix(5800.0, 16000.0, t_arm);
      em_uv = 0.45 + 0.75 * t_arm;
      em_rad = 0.88;
    }
  } else if (astro_mode == 3u) {
    // Supergalactic FLRW 3D-FFT TreePM Cosmic Web (64 B = 4 vec4s: p0=[x,y,z,m] in Mpc, p1=[vx,vy,vz,overdensity])
    let vp = hydro_raw[base + 1u];
    let delta = max(0.05, vp.w);
    let log_d = clamp(log(delta + 0.15) * 0.42 + 0.35, 0.0, 1.0);
    // Physical FLRW comoving box centered on hydro_xform.xyz
    let box_half = max(1.0, sh.extra.z);
    let rel_mpc = pm.xyz - vec3<f32>(box_half);
    p_render = sh.hydro_xform.xyz + rel_mpc * sh.hydro_xform.w;
    let c_void = vec3<f32>(0.16, 0.18, 0.58);
    let c_fil = vec3<f32>(0.36, 0.68, 1.00);
    let c_web = vec3<f32>(0.86, 0.44, 0.96);
    let c_node = vec3<f32>(1.00, 0.92, 0.64);
    var web_c = mix(c_void, c_fil, smoothstep(0.10, 0.48, log_d));
    web_c = mix(web_c, c_web, smoothstep(0.45, 0.74, log_d));
    web_c = mix(web_c, c_node, smoothstep(0.72, 0.98, log_d));
    col = web_c * (0.75 + 1.25 * log_d);
    world_r = sh.params.x * mix(1.15, 0.72, log_d);
    min_ndc = 0.008;
    max_ndc = 0.048;
    alpha_out = clamp(sh.params.y * (0.28 + 0.92 * log_d), 0.05, 0.72);
    core_w = 0.25 + 0.68 * log_d;
    // Live FLRW CMB T(z) = 2.7255 / aScale + virial ICM cluster X-rays + 21 cm H I cosmic filaments!
    em_temp_k = 2.7255 / max(0.02, sh.extra.y);
    em_xr = pow(log_d, 2.2) * 1.85;
    em_rad = 0.25 + log_d * 0.95;
    em_uv = smoothstep(0.65, 0.98, log_d) * 0.75;
    em_gam = smoothstep(0.82, 0.99, log_d) * 1.10;
  } else if (astro_mode == 5u) {
    // Mode 5: Zero-Copy GPU 3D X-Ray Radiation-Hydrodynamics & Bosch-Hale ICF Plasma (64 B = 4 vec4s)
    //   p0 = pos_mass (R0 units), p2 = [log10(T_K), log10(rho_SI), log10(P_Pa), log10(eps_fus)],
    //   p3 = [f_D, f_T, f_He3, x_rad_corona]
    //   Overlapping smooth Gaussian volumetric splats (h ~ 2.0 * d_sep, low alpha) reconstruct a
    //   continuous 3D translucent cryogenic sphere -> silky UV-cyan ablation halo -> blinding fusion core!
    let th = hydro_raw[base + 2u];
    let cp = hydro_raw[base + 3u];
    let log_t = th.x;
    let log_rho = th.y;
    let log_eps = th.w;
    let x_rad = clamp(cp.w, 0.0, 1.0);
    let fus_glow = smoothstep(12.2, 19.8, log_eps);
    let dens_w = clamp((log_rho - 0.5) / 3.8, 0.04, 1.0);
    let hot_core = smoothstep(6.8, 8.0, log_t);
    let em_atten = select(1.0, 0.48, fr.em_sensor.z > 0.5);
    col = icf_plasma_rgb(log_t, x_rad, fus_glow) * (0.28 + 0.28 * x_rad + 0.78 * hot_core + 2.65 * fus_glow);
    // Wide overlapping Gaussian kernels (~1.8-2.4x inter-particle spacing) eliminate dotty confetti!
    let compact_fac = mix(1.30, 0.70, smoothstep(0.28, 0.90, dens_w));
    world_r = sh.params.x * compact_fac * (0.95 + 0.28 * x_rad + 0.42 * fus_glow);
    min_ndc = select(0.010, 0.015, hot_core > 0.35 || fus_glow > 0.20);
    max_ndc = select(0.060, 0.095, fus_glow > 0.25);
    let crowd_atten = mix(0.50, 0.14, smoothstep(0.28, 0.90, dens_w));
    let sparse_fade = smoothstep(0.04, 0.34, dens_w);
    alpha_out = clamp(
      sh.params.y * crowd_atten * em_atten * (0.18 + 0.34 * sparse_fade + 0.24 * x_rad + 0.95 * fus_glow),
      0.004,
      0.068
    );
    // Keep outer cold/corona kernels super-soft (low core_w -> zero pinprick dots!); brighten core ONLY on ignition!
    core_w = clamp(0.04 + 0.08 * dens_w + 0.24 * hot_core + 0.72 * fus_glow, 0.03, 0.96);
    em_temp_k = pow(10.0, clamp(log_t, 1.0, 9.0));
    em_uv = x_rad * 1.15 + smoothstep(4.2, 6.0, log_t) * 0.95;
    em_xr = x_rad * 0.85 + smoothstep(6.0, 7.8, log_t) * 1.55 + fus_glow * 1.85;
    // Ionized Biermann-battery plasma cyclotron / bremsstrahlung radio signature (> 8,000 K; strictly 0 on 300 K cold fuel)
    em_rad = smoothstep(3.9, 5.8, log_t) * (0.45 + 0.85 * x_rad + 0.65 * hot_core);
    em_gam = fus_glow * 2.55;
  } else {
    // Mode 4: Protoplanetary Protostar & Orbiting Rigid Planetesimal Embryo Spheres (32 B = 2 vec4s: [x,y,z,r], [r,g,b,kind])
    let cinfo = hydro_raw[base + 1u];
    col = cinfo.xyz * select(1.35, 2.25, cinfo.w < 0.5);
    world_r = max(sh.params.x, pm.w * sh.hydro_xform.w * select(1.4, 1.8, cinfo.w < 0.5));
    min_ndc = select(0.016, 0.036, cinfo.w < 0.5);
    max_ndc = select(0.075, 0.140, cinfo.w < 0.5);
    alpha_out = select(0.85, 0.96, cinfo.w < 0.5);
    core_w = select(0.72, 0.98, cinfo.w < 0.5);
    let is_star_e = cinfo.w < 0.5;
    em_temp_k = select(mix(110.0, 580.0, clamp(cinfo.x, 0.0, 1.0)), 4800.0, is_star_e);
    em_uv = select(0.0, 0.68, is_star_e);
    em_xr = select(0.0, 0.45, is_star_e);
  }

  if (fr.em_sensor.z > 0.5) {
    if (is_dark_matter) {
      col = vec3<f32>(0.0);
      alpha_out = 0.0;
    } else {
      col = em_sensor_map_rgb(col, em_temp_k, em_uv, em_xr, em_rad, em_gam);
    }
  }

  let clip_c = fr.vp * vec4<f32>(p_render, 1.0);
  if (clip_c.w <= 1.0e-5) {
    out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.col = vec4<f32>(0.0);
    out.core_w = 0.0;
    return out;
  }
  let focal_x = length(vec3<f32>(fr.vp[0][0], fr.vp[1][0], fr.vp[2][0]));
  let focal_y = length(vec3<f32>(fr.vp[0][1], fr.vp[1][1], fr.vp[2][1]));
  let sx = clamp((world_r * focal_x) / clip_c.w, min_ndc, max_ndc) * clip_c.w;
  let sy = clamp((world_r * focal_y) / clip_c.w, min_ndc, max_ndc) * clip_c.w;
  out.clip = vec4<f32>(clip_c.x + uv.x * sx, clip_c.y + uv.y * sy, clip_c.z, clip_c.w);
  out.uv = uv;
  out.col = vec4<f32>(col, alpha_out);
  out.core_w = core_w;
  return out;
}

@fragment
fn fs_stellar_hydro(in: ShOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let soft_halo = exp(-r2 * mix(2.8, 4.8, in.core_w));
  let hot_core = exp(-r2 * 13.0) * in.core_w;
  let rad = in.col.rgb * (soft_halo * 0.52 + hot_core * 1.05) * in.col.a;
  let a = clamp((soft_halo * 0.45 + hot_core * 0.72) * in.col.a, 0.0, 0.78);
  return vec4<f32>(rad, a);
}
`,ya=`
${pa}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct GIn {
  @location(0) pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) tag: vec2<f32>,
};

struct GOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wnorm: vec3<f32>,
  @location(1) @interpolate(flat) tag_x: f32,
};

@vertex
fn vs_gizmo(in: GIn) -> GOut {
  var out: GOut;
  let g_scale = max(1.0e-4, fr.gizmo_pos.w);
  out.clip = fr.vp * vec4<f32>(fr.gizmo_pos.xyz + in.pos * g_scale, 1.0);
  out.wnorm = in.norm;
  out.tag_x = in.tag.x;
  return out;
}

@fragment
fn fs_gizmo(in: GOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let aid = u32(round(in.tag_x));
  var base = select(vec3<f32>(0.94, 0.96, 1.0), vec3<f32>(0.18, 0.20, 0.24), is_light);
  if (aid == 0u) {
    base = select(vec3<f32>(1.0, 0.24, 0.24), vec3<f32>(0.86, 0.14, 0.14), is_light);
  } else if (aid == 1u) {
    base = select(vec3<f32>(0.22, 0.94, 0.42), vec3<f32>(0.08, 0.62, 0.24), is_light);
  } else if (aid == 2u) {
    base = select(vec3<f32>(0.26, 0.60, 1.0), vec3<f32>(0.10, 0.36, 0.86), is_light);
  }
  let hovered = (fr.cam_target.w >= -0.25) && (abs(in.tag_x - fr.cam_target.w) < 0.25);
  if (hovered) {
    base = mix(base, vec3<f32>(1.0, 0.95, 0.55), 0.55);
  }
  let n = normalize(in.wnorm);
  let l = normalize(fr.light_dir.xyz);
  let shade = 0.58 + 0.42 * max(0.0, dot(n, l));
  return vec4<f32>(clamp(base * shade, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}

@vertex
fn vs_reticle(in: GIn) -> GOut {
  let t = fr.eye_time.w;
  let is_core = in.tag.x > 0.5;
  let pulse = select(1.0 + 0.08 * sin(t * 14.0), 1.0 + 0.15 * sin(t * 18.0), is_core);
  let r_scale = max(1.0e-4, fr.gizmo_pos.w);
  var out: GOut;
  out.clip = fr.vp * vec4<f32>(fr.tool_ind.xyz + in.pos * (pulse * r_scale), 1.0);
  out.wnorm = in.norm;
  out.tag_x = in.tag.x;
  return out;
}

@fragment
fn fs_reticle(in: GOut) -> @location(0) vec4<f32> {
  let code = u32(round(fr.tool_ind.w));
  let is_core = in.tag_x > 0.5;
  var col = vec3<f32>(0.20, 0.96, 0.68);
  if (code == 2u) {
    col = select(vec3<f32>(1.0, 0.44, 0.06), vec3<f32>(1.0, 0.92, 0.55), is_core);
  } else if (code == 3u) {
    col = select(vec3<f32>(0.16, 0.84, 1.0), vec3<f32>(0.84, 0.97, 1.0), is_core);
  } else {
    col = select(vec3<f32>(0.18, 0.96, 0.64), vec3<f32>(0.76, 1.0, 0.90), is_core);
  }
  let n = normalize(in.wnorm);
  let l = normalize(fr.light_dir.xyz);
  let shade = 0.64 + 0.36 * max(0.0, dot(n, l));
  let alpha = select(0.84, 0.95, is_core);
  return vec4<f32>(clamp(col * shade, vec3<f32>(0.0), vec3<f32>(1.0)), alpha);
}
`,ba=`
${pa}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct OvIn {
  @location(0) pos: vec3<f32>,
  @location(1) col: vec4<f32>,
};

struct OvOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) col: vec4<f32>,
};

@vertex
fn vs_overlay(in: OvIn) -> OvOut {
  var out: OvOut;
  out.clip = fr.vp * vec4<f32>(in.pos, 1.0);
  out.col = in.col;
  return out;
}

@fragment
fn fs_overlay(in: OvOut) -> @location(0) vec4<f32> {
  return in.col;
}
`,xa=8,Sa=6,Ca=8,wa=528,Ta=wa*2,Ea=84,Da=7,Oa=`
struct EmFlSmoothParams {
  count_vec4: u32,
  alpha: f32,
  pad0: u32,
  pad1: u32,
};

@group(0) @binding(0) var<uniform> sp: EmFlSmoothParams;
@group(0) @binding(1) var<storage, read> em_src: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> em_disp: array<vec4<f32>>;

@compute @workgroup_size(64)
fn em_fl_smooth_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.count_vec4) { return; }
  let s = em_src[i];
  if (sp.alpha >= 0.999) {
    em_disp[i] = s;
  } else {
    em_disp[i] = mix(em_disp[i], s, sp.alpha);
  }
}
`,ka=`
${pa}

struct EmRibbonParams {
  inv_res: vec2<f32>,
  half_width_px: f32,
  pad: f32,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<uniform> rp: EmRibbonParams;

struct EmSegIn {
  @location(0) p0: vec3<f32>,
  @location(1) c0: vec4<f32>,
  @location(2) p1: vec3<f32>,
  @location(3) c1: vec4<f32>,
};

struct EmRibOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) col: vec4<f32>,
  @location(1) edge: f32,
};

@vertex
fn vs_em_ribbon(@builtin(vertex_index) vid: u32, seg: EmSegIn) -> EmRibOut {
  var out: EmRibOut;
  let d3 = seg.p1 - seg.p0;
  if (seg.c0.a + seg.c1.a <= 0.002 || dot(d3, d3) < 1.0e-18) {
    out.clip = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    out.col = vec4<f32>(0.0);
    out.edge = 0.0;
    return out;
  }
  var a_clip = fr.vp * vec4<f32>(seg.p0, 1.0);
  var b_clip = fr.vp * vec4<f32>(seg.p1, 1.0);
  var ca = seg.c0;
  var cb = seg.c1;
  let w_near = 1.0e-4;
  if (a_clip.w <= w_near && b_clip.w <= w_near) {
    out.clip = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    out.col = vec4<f32>(0.0);
    out.edge = 0.0;
    return out;
  }
  if (a_clip.w <= w_near) {
    let t = (w_near - a_clip.w) / (b_clip.w - a_clip.w);
    a_clip = mix(a_clip, b_clip, t);
    ca = mix(ca, cb, t);
  } else if (b_clip.w <= w_near) {
    let t = (w_near - b_clip.w) / (a_clip.w - b_clip.w);
    b_clip = mix(b_clip, a_clip, t);
    cb = mix(cb, ca, t);
  }
  let ndc_a = a_clip.xy / a_clip.w;
  let ndc_b = b_clip.xy / b_clip.w;
  let d_px = (ndc_b - ndc_a) / max(rp.inv_res, vec2<f32>(1.0e-6));
  let len_px = length(d_px);
  if (len_px < 0.02) {
    out.clip = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    out.col = vec4<f32>(0.0);
    out.edge = 0.0;
    return out;
  }
  let n_px = vec2<f32>(-d_px.y, d_px.x) / len_px;
  var end_t = 0.0;
  var side = -1.0;
  switch (vid) {
    case 0u: { end_t = 0.0; side = -1.0; }
    case 1u: { end_t = 1.0; side = -1.0; }
    case 2u: { end_t = 0.0; side = 1.0; }
    case 3u: { end_t = 0.0; side = 1.0; }
    case 4u: { end_t = 1.0; side = -1.0; }
    default: { end_t = 1.0; side = 1.0; }
  }
  var clip = select(a_clip, b_clip, end_t > 0.5);
  let off_ndc = n_px * (side * rp.half_width_px * 2.0) * rp.inv_res;
  clip.x += off_ndc.x * clip.w;
  clip.y += off_ndc.y * clip.w;
  out.clip = clip;
  out.col = select(ca, cb, end_t > 0.5);
  out.edge = side;
  return out;
}

@fragment
fn fs_em_ribbon(in: EmRibOut) -> @location(0) vec4<f32> {
  let cov = 1.0 - smoothstep(0.25, 1.0, abs(in.edge));
  if (cov <= 0.002) { discard; }
  return vec4<f32>(in.col.rgb, in.col.a * cov);
}
`,G=`
${Kn}

struct EmFieldLineParams {
  dims: vec4<u32>,         // x=nx, y=ny, z=nz, w=stride_vec4 (3=UnifiedEmCell, 4=IcfHydroGrid)
  seeds: vec4<u32>,        // x=sx, y=sy, z=sz, w=flags (bit0=B, bit1=J, bits2..3=b_off, bits4..5=j_off, bit6=use_ss_tree)
  dom_min: vec4<f32>,      // xyz=seed_min_local, w=min_step_len_local
  dom_span: vec4<f32>,     // xyz=seed_span_local, w=time_s
  render_xform: vec4<f32>, // xyz=(simOrigin - renderOrigin)*invRenderScale, w=simScale*invRenderScale
  style: vec4<f32>,        // x=b_min_thresh, y=j_min_thresh, z=light_theme(0/1), w=arrow_len_local
};

@group(0) @binding(0) var<uniform> fp: EmFieldLineParams;
@group(0) @binding(1) var<storage, read> em_field_src: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> out_verts: array<f32>;
@group(0) @binding(3) var<uniform> ss_tree: SchroederTreeMeta;

fn em_fl_sample_slot(p_loc: vec3<f32>, vec_off: u32, bmin: vec3<f32>, bspan: vec3<f32>, nx: u32, ny: u32, nz: u32, slot_cell_off: u32) -> vec3<f32> {
  let stride = fp.dims.w;
  let u = ((p_loc - bmin) / max(bspan, vec3<f32>(1.0e-9)))
    * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
  let ix0 = u32(clamp(floor(u.x), 0.0, f32(nx - 1u)));
  let iy0 = u32(clamp(floor(u.y), 0.0, f32(ny - 1u)));
  let iz0 = u32(clamp(floor(u.z), 0.0, f32(nz - 1u)));
  let ix1 = min(nx - 1u, ix0 + 1u);
  let iy1 = min(ny - 1u, iy0 + 1u);
  let iz1 = min(nz - 1u, iz0 + 1u);
  let fx = clamp(u.x - f32(ix0), 0.0, 1.0);
  let fy = clamp(u.y - f32(iy0), 0.0, 1.0);
  let fz = clamp(u.z - f32(iz0), 0.0, 1.0);

  let c000 = em_field_src[(slot_cell_off + (iz0 * ny + iy0) * nx + ix0) * stride + vec_off].xyz;
  let c100 = em_field_src[(slot_cell_off + (iz0 * ny + iy0) * nx + ix1) * stride + vec_off].xyz;
  let c010 = em_field_src[(slot_cell_off + (iz0 * ny + iy1) * nx + ix0) * stride + vec_off].xyz;
  let c110 = em_field_src[(slot_cell_off + (iz0 * ny + iy1) * nx + ix1) * stride + vec_off].xyz;
  let c001 = em_field_src[(slot_cell_off + (iz1 * ny + iy0) * nx + ix0) * stride + vec_off].xyz;
  let c101 = em_field_src[(slot_cell_off + (iz1 * ny + iy0) * nx + ix1) * stride + vec_off].xyz;
  let c011 = em_field_src[(slot_cell_off + (iz1 * ny + iy1) * nx + ix0) * stride + vec_off].xyz;
  let c111 = em_field_src[(slot_cell_off + (iz1 * ny + iy1) * nx + ix1) * stride + vec_off].xyz;

  let c00 = mix(c000, c100, fx);
  let c10 = mix(c010, c110, fx);
  let c01 = mix(c001, c101, fx);
  let c11 = mix(c011, c111, fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Returns vec4(Fx, Fy, Fz, local_dx) sampling seamlessly across ALL active Schroeder Field Tree levels (L0..L_k)
fn em_fl_sample(p_loc: vec3<f32>, vec_off: u32) -> vec4<f32> {
  let use_ss = (fp.seeds.w & 64u) != 0u;
  if (!use_ss) {
    let v = em_fl_sample_slot(p_loc, vec_off, fp.dom_min.xyz, fp.dom_span.xyz, fp.dims.x, fp.dims.y, fp.dims.z, 0u);
    return vec4<f32>(v, max(1.0e-7, fp.dom_min.w));
  }
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let nx = ss_tree.dims.x;
  let ny = ss_tree.dims.y;
  let nz = ss_tree.dims.z;
  let cell_stride = ss_tree.dims.w;

  var lv = active_levels - 1u;
  for (var i = 0u; i < active_levels; i = i + 1u) {
    let ld_chk = ss_tree.levels[i];
    if (all(p_loc >= ld_chk.domain_min.xyz) && all(p_loc <= ld_chk.domain_max.xyz)) {
      lv = i;
      break;
    }
  }
  let ld = ss_tree.levels[lv];
  let slot = u32(max(0.0, round(ld.inv_span.w)));
  let span = max(vec3<f32>(1.0e-5), ld.domain_max.xyz - ld.domain_min.xyz);
  var v = em_fl_sample_slot(p_loc, vec_off, ld.domain_min.xyz, span, nx, ny, nz, slot * cell_stride);
  var local_dx = max(1.0e-5, ld.domain_max.w);

  // Smooth cross-level feathering near fine-level boundary so field lines arch across SS levels without kinks!
  if (lv + 1u < active_levels) {
    let ld_p = ss_tree.levels[lv + 1u];
    let d_x = min(p_loc.x - ld.domain_min.x, ld.domain_max.x - p_loc.x) / max(1.0e-4, ld.spacing.x);
    let d_z = min(p_loc.z - ld.domain_min.z, ld.domain_max.z - p_loc.z) / max(1.0e-4, ld.spacing.z);
    let d_y_lo = select(100.0, (p_loc.y - ld.domain_min.y) / max(1.0e-4, ld.spacing.y), ld.domain_min.y > ld_p.domain_min.y + 1.0e-4);
    let d_y = min(d_y_lo, (ld.domain_max.y - p_loc.y) / max(1.0e-4, ld.spacing.y));
    let d_edge = min(min(d_x, d_z), d_y);
    if (d_edge < 2.0) {
      let slot_p = u32(max(0.0, round(ld_p.inv_span.w)));
      let span_p = max(vec3<f32>(1.0e-5), ld_p.domain_max.xyz - ld_p.domain_min.xyz);
      let v_p = em_fl_sample_slot(p_loc, vec_off, ld_p.domain_min.xyz, span_p, nx, ny, nz, slot_p * cell_stride);
      let w_fine = smoothstep(0.0, 2.0, d_edge);
      v = mix(v_p, v, w_fine);
      local_dx = mix(max(1.0e-5, ld_p.domain_max.w), local_dx, w_fine);
    }
  }
  return vec4<f32>(v, local_dx);
}

fn em_fl_write_seg(base_v: u32, p0_loc: vec3<f32>, p1_loc: vec3<f32>, c0: vec4<f32>, c1: vec4<f32>) {
  let r0 = p0_loc * fp.render_xform.w + fp.render_xform.xyz;
  let r1 = p1_loc * fp.render_xform.w + fp.render_xform.xyz;
  let o0 = base_v * 7u;
  out_verts[o0 + 0u] = r0.x; out_verts[o0 + 1u] = r0.y; out_verts[o0 + 2u] = r0.z;
  out_verts[o0 + 3u] = c0.x; out_verts[o0 + 4u] = c0.y; out_verts[o0 + 5u] = c0.z; out_verts[o0 + 6u] = c0.w;
  let o1 = (base_v + 1u) * 7u;
  out_verts[o1 + 0u] = r1.x; out_verts[o1 + 1u] = r1.y; out_verts[o1 + 2u] = r1.z;
  out_verts[o1 + 3u] = c1.x; out_verts[o1 + 4u] = c1.y; out_verts[o1 + 5u] = c1.z; out_verts[o1 + 6u] = c1.w;
}

fn em_fl_color(mag: f32, is_j: bool, phase_t: f32, taper: f32) -> vec4<f32> {
  let is_light = fp.style.z > 0.5;
  let pulse = 0.94 + 0.06 * sin(phase_t * 6.2831853 - fp.dom_span.w * 2.2);
  if (!is_j) {
    let t = clamp((log(max(1.0e-5, mag)) * 0.43429448 + 5.0) / 7.5, 0.0, 1.0);
    let col_dark = mix(vec3<f32>(0.08, 0.78, 0.98), vec3<f32>(1.0, 0.88, 0.36), smoothstep(0.15, 0.92, t));
    let col_light = mix(vec3<f32>(0.02, 0.45, 0.70), vec3<f32>(0.78, 0.36, 0.04), smoothstep(0.15, 0.92, t));
    let rgb = select(col_dark, col_light, is_light) * select(pulse, 0.92 + 0.08 * pulse, is_light);
    let a = clamp((0.28 + 0.46 * smoothstep(0.0, 0.75, t)) * taper, 0.0, 0.82);
    return vec4<f32>(rgb, a);
  }
  let t = clamp((log(max(1.0, mag)) * 0.43429448 - 0.5) / 8.5, 0.0, 1.0);
  let col_dark = mix(vec3<f32>(0.90, 0.28, 0.96), vec3<f32>(1.0, 0.76, 0.22), smoothstep(0.15, 0.92, t));
  let col_light = mix(vec3<f32>(0.68, 0.08, 0.56), vec3<f32>(0.84, 0.30, 0.04), smoothstep(0.15, 0.92, t));
  let rgb = select(col_dark, col_light, is_light) * select(pulse, 0.92 + 0.08 * pulse, is_light);
  let a = clamp((0.28 + 0.46 * smoothstep(0.0, 0.75, t)) * taper, 0.0, 0.82);
  return vec4<f32>(rgb, a);
}

@compute @workgroup_size(64)
fn em_trace_field_lines(@builtin(global_invocation_id) gid: vec3<u32>) {
  let sx_o = fp.seeds.x;
  let sy_o = fp.seeds.y;
  let sz_o = fp.seeds.z;
  let outer_count = sx_o * sy_o * sz_o;
  let sx_c = 6u;
  let sy_c = 4u;
  let sz_c = 6u;
  let core_count = sx_c * sy_c * sz_c;
  let per_field = outer_count + core_count;
  let flags = fp.seeds.w;
  let do_b = (flags & 1u) != 0u;
  let do_j = (flags & 2u) != 0u;
  let total_streams = select(per_field, per_field * 2u, do_b && do_j);
  let sid = gid.x;
  if (sid >= total_streams) { return; }

  let is_j = select(!do_b, sid >= per_field, do_b && do_j);
  let local_id = select(sid, sid - per_field, do_b && do_j && is_j);
  let is_core = local_id >= outer_count;
  let b_off = (flags >> 2u) & 3u;
  let j_off = (flags >> 4u) & 3u;
  let vec_off = select(b_off, j_off, is_j);
  let thresh = select(fp.style.x, fp.style.y, is_j);
  let use_ss = (fp.seeds.w & 64u) != 0u;
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let outer_min = select(fp.dom_min.xyz, ss_tree.levels[active_levels - 1u].domain_min.xyz, use_ss);
  let outer_max = select(fp.dom_min.xyz + fp.dom_span.xyz, ss_tree.levels[active_levels - 1u].domain_max.xyz, use_ss);

  // Subtle spatial offset between B and J seed lattices when both are visible so lines never overlap identically
  let j_jitter = select(vec3<f32>(0.0), vec3<f32>(0.22, 0.22, 0.22), is_j && do_b);
  var p0 = vec3<f32>(0.0);
  var is_dense_core = false;
  if (!is_core) {
    let iz = local_id / (sx_o * sy_o);
    let rem = local_id - iz * (sx_o * sy_o);
    let iy = rem / sx_o;
    let ix = rem - iy * sx_o;
    let u_seed = (vec3<f32>(f32(ix), f32(iy), f32(iz)) + vec3<f32>(0.5) + j_jitter)
      / vec3<f32>(f32(sx_o), f32(sy_o), f32(sz_o));
    let u_clamped = clamp(vec3<f32>(0.04) + u_seed * 0.92, vec3<f32>(0.03), vec3<f32>(0.97));
    p0 = fp.dom_min.xyz + u_clamped * fp.dom_span.xyz;
  } else {
    let cid = local_id - outer_count;
    let iz = cid / (sx_c * sy_c);
    let rem = cid - iz * (sx_c * sy_c);
    let iy = rem / sx_c;
    let ix = rem - iy * sx_c;
    let u_seed = (vec3<f32>(f32(ix), f32(iy), f32(iz)) + vec3<f32>(0.5) + j_jitter)
      / vec3<f32>(f32(sx_c), f32(sy_c), f32(sz_c));
    let u_clamped = clamp(vec3<f32>(0.06) + u_seed * 0.88, vec3<f32>(0.04), vec3<f32>(0.96));
    if (use_ss && active_levels >= 2u) {
      let l0 = ss_tree.levels[0u];
      let l0_span = max(vec3<f32>(1.0e-4), l0.domain_max.xyz - l0.domain_min.xyz);
      if (max(fp.dom_span.x, fp.dom_span.z) > 2.2 * max(l0_span.x, l0_span.z)) {
        let c_em = fp.dom_min.xyz + 0.5 * fp.dom_span.xyz;
        let half_c = max(0.5 * l0_span, 0.22 * fp.dom_span.xyz);
        let c_min = max(outer_min, c_em - half_c);
        let c_max = min(outer_max, c_em + half_c);
        p0 = c_min + u_clamped * max(vec3<f32>(1.0e-4), c_max - c_min);
        is_dense_core = true;
      } else {
        let u_stag = fract(u_clamped + vec3<f32>(0.5) / vec3<f32>(f32(sx_c), f32(sy_c), f32(sz_c)));
        p0 = fp.dom_min.xyz + (vec3<f32>(0.04) + u_stag * 0.92) * fp.dom_span.xyz;
      }
    } else {
      let u_stag = fract(u_clamped + vec3<f32>(0.5) / vec3<f32>(f32(sx_c), f32(sy_c), f32(sz_c)));
      p0 = fp.dom_min.xyz + (vec3<f32>(0.04) + u_stag * 0.92) * fp.dom_span.xyz;
    }
  }
  let base_stream_v = sid * 84u;

  let s_seed = em_fl_sample(p0, vec_off);
  let f_seed = s_seed.xyz;
  let m_seed = length(f_seed);
  if (!(m_seed >= thresh)) {
    let zc = vec4<f32>(0.0);
    for (var k = 0u; k < 42u; k = k + 1u) {
      em_fl_write_seg(base_stream_v + k * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zc, zc);
    }
    return;
  }

  let base_step_len = max(1.0e-7, fp.dom_min.w);
  let l0_dx = max(1.0e-5, ss_tree.levels[0u].domain_max.w);
  let zero_c = vec4<f32>(0.0);

  // Trace 20 adaptive multi-scale RK2 midpoint segments forward (+F) and 20 backward (-F)
  for (var dir_i = 0u; dir_i < 2u; dir_i = dir_i + 1u) {
    let dir_sign = select(1.0, -1.0, dir_i == 1u);
    var p = p0;
    var alive = true;
    for (var s = 0u; s < 20u; s = s + 1u) {
      let seg_idx = dir_i * 20u + s;
      if (!alive) {
        em_fl_write_seg(base_stream_v + seg_idx * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zero_c, zero_c);
        continue;
      }
      let smp0 = em_fl_sample(p, vec_off);
      let f0 = smp0.xyz;
      let m0 = length(f0);
      if (!(m0 >= thresh * 0.35)) {
        alive = false;
        em_fl_write_seg(base_stream_v + seg_idx * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zero_c, zero_c);
        continue;
      }
      let step_len = select(
        select(base_step_len, clamp(smp0.w * 0.78, l0_dx * 0.65, max(l0_dx, base_step_len * 1.15)), use_ss),
        max(l0_dx * 0.75, smp0.w * 0.72),
        is_dense_core
      );
      let d0 = (f0 / m0) * dir_sign;
      let p_mid = p + d0 * (0.5 * step_len);
      let smp1 = em_fl_sample(p_mid, vec_off);
      let f1 = smp1.xyz;
      let m1 = length(f1);
      let d1 = select(d0, (f1 / max(1.0e-20, m1)) * dir_sign, m1 >= thresh * 0.25);
      let p_next = p + d1 * step_len;
      let in_box = all(p_next >= outer_min) && all(p_next <= outer_max);
      if (!in_box) {
        alive = false;
        em_fl_write_seg(base_stream_v + seg_idx * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zero_c, zero_c);
        continue;
      }
      let taper0 = 1.0 - f32(s) / 20.5;
      let taper1 = 1.0 - f32(s + 1u) / 20.5;
      let ph0 = dir_sign * f32(s) * 0.14;
      let ph1 = dir_sign * f32(s + 1u) * 0.14;
      let c0 = em_fl_color(m0, is_j, ph0, taper0);
      let c1 = em_fl_color(max(m0 * 0.5, m1), is_j, ph1, taper1);
      em_fl_write_seg(base_stream_v + seg_idx * 2u, p, p_next, c0, c1);
      p = p_next;
    }
  }

  // Directional polarity chevron arrowhead at seed midpoint p0 pointing along +F/|F|
  let t_hat = f_seed / m_seed;
  let ref_up = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(t_hat.y) > 0.85);
  let perp = normalize(cross(t_hat, ref_up));
  let alen = select(max(1.0e-7, fp.style.w), max(fp.style.w, s_seed.w * 0.55), use_ss);
  let tip = p0 + t_hat * (0.45 * alen);
  let wing_a = tip - t_hat * alen + perp * (0.46 * alen);
  let wing_b = tip - t_hat * alen - perp * (0.46 * alen);
  let ca = em_fl_color(m_seed * 1.4, is_j, 0.0, 1.0);
  em_fl_write_seg(base_stream_v + 80u, tip, wing_a, ca, ca);
  em_fl_write_seg(base_stream_v + 82u, tip, wing_b, ca, ca);
}
`;function Aa(e,t){let n=t.getContext(`webgpu`),{format:r}=A(n,e,{preferCopySrc:!1}),i=(t,n=`uint16`)=>{let r=e.createBuffer({size:Math.max(32,t.vertices.byteLength),usage:P.VERTEX|P.COPY_DST}),i=e.createBuffer({size:Math.max(16,t.indices.byteLength),usage:P.INDEX|P.COPY_DST});return e.queue.writeBuffer(r,0,t.vertices),e.queue.writeBuffer(i,0,t.indices),{vb:r,ib:i,drawCount:t.drawCount,indexFormat:n}},a=new Map;function o(e){if(!e)return s[0];let t=a.get(e);if(t)return t;let n=ye(e),r=n.verts.length/6,o=new Float32Array(r*8);for(let e=0;e<r;e+=1)o[e*8+0]=n.verts[e*6+0],o[e*8+1]=n.verts[e*6+1],o[e*8+2]=n.verts[e*6+2],o[e*8+3]=n.verts[e*6+3],o[e*8+4]=n.verts[e*6+4],o[e*8+5]=n.verts[e*6+5];let c=i({vertices:o,indices:n.indices,drawCount:n.indexCount},`uint32`);if(a.set(e,c),a.size>64){let e=a.keys().next().value,t=a.get(e);a.delete(e);try{t?.vb?.destroy()}catch{}try{t?.ib?.destroy()}catch{}}return c}let s=[i(ea()),i(ta()),i(na()),i(ra()),i(ia()),i(aa()),i(oa(12)),i(sa())],c=new Map([[12,s[6]]]),l=i(ca()),u=i(la());function d(e){let t=Math.max(6,Math.min(24,Math.round(Number(e)||12))),n=c.get(t);return n||(n=i(oa(t)),c.set(t,n)),n}let f=e.createShaderModule({label:`ulg-ws-pbr-solid`,code:ha}),p=e.createShaderModule({label:`ulg-ws-bg-floor`,code:W}),m=e.createShaderModule({label:`ulg-ws-vol`,code:ga}),h=e.createShaderModule({label:`ulg-ws-gizmo`,code:ya}),g=e.createShaderModule({label:`ulg-ws-mpm-solid`,code:Yn}),_=e.createShaderModule({label:`ulg-ws-melt-iso`,code:Xn}),v=e.createBindGroupLayout({label:`ulg-ws-solid-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),y=e.createPipelineLayout({bindGroupLayouts:[v]}),b={module:f,entryPoint:`vs_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},x=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_bg`},fragment:{module:p,entryPoint:`fs_bg`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),S=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_floor`},fragment:{module:p,entryPoint:`fs_floor`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`,depthBias:6,depthBiasSlopeScale:2.5}}),C=e.createRenderPipeline({layout:y,vertex:b,fragment:{module:f,entryPoint:`fs_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),w=e.createRenderPipeline({layout:y,vertex:b,fragment:{module:f,entryPoint:`fs_solid`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),T=e.createRenderPipeline({layout:`auto`,vertex:{module:m,entryPoint:`vs_vol`},fragment:{module:m,entryPoint:`fs_vol`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`}}),E=[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}],D=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_gizmo`,buffers:E},fragment:{module:h,entryPoint:`fs_gizmo`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),O=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_reticle`,buffers:E},fragment:{module:h,entryPoint:`fs_reticle`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),k=e.createRenderPipeline({layout:`auto`,vertex:{module:g,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:g,entryPoint:`fs_mpm_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),j=e.createRenderPipeline({layout:`auto`,vertex:{module:_,entryPoint:`vs_melt_iso`},fragment:{module:_,entryPoint:`fs_melt_iso`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),M=e.createShaderModule({label:`workshop-mpm-melt-droplet-wgsl`,code:Jn}),ee=e.createRenderPipeline({layout:`auto`,vertex:{module:M,entryPoint:`vs_mpm_melt_droplet`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:M,entryPoint:`fs_mpm_melt_droplet`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`front`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),te=e.createShaderModule({label:`workshop-tracer-wgsl`,code:_a}),N=e.createRenderPipeline({layout:`auto`,vertex:{module:te,entryPoint:`vs_tracer`},fragment:{module:te,entryPoint:`fs_tracer`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),ne=null,re=null,ie=e.createShaderModule({label:`workshop-stellar-hydro-wgsl`,code:va}),ae=e.createRenderPipeline({layout:`auto`,vertex:{module:ie,entryPoint:`vs_stellar_hydro`},fragment:{module:ie,entryPoint:`fs_stellar_hydro`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),F=e.createBuffer({size:48,usage:P.UNIFORM|P.COPY_DST}),oe=e.createBuffer({size:48,usage:P.UNIFORM|P.COPY_DST}),se=null,I=null,ce=e.createBuffer({size:48,usage:P.UNIFORM|P.COPY_DST}),le=e.createBuffer({size:2048,usage:P.STORAGE|P.COPY_DST}),ue=null,de=null,L=e.createBuffer({size:da,usage:P.UNIFORM|P.COPY_DST}),fe=e.createBuffer({size:256,usage:P.UNIFORM|P.COPY_DST}),pe=e.createBuffer({size:64,usage:P.UNIFORM|P.COPY_DST}),me=e.createBuffer({size:384*4,usage:P.STORAGE|P.COPY_DST}),he=new Uint32Array(384),ge=e.createBuffer({size:12288,usage:P.STORAGE|P.COPY_DST}),_e=e.createBuffer({size:384*96,usage:P.STORAGE|P.COPY_DST}),ve=e.createBuffer({size:12288,usage:P.STORAGE|P.COPY_DST}),be=e.createBuffer({label:`ulg-ws-fallback-tree-meta`,size:Wn,usage:P.UNIFORM|P.COPY_DST}),xe=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Se=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Ce=e.createBindGroup({layout:D.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),we=e.createBindGroup({layout:O.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Te=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:ce}},{binding:2,resource:{buffer:le}}]}),Ee=e.createShaderModule({label:`ulg-ws-overlay-wgsl`,code:ba}),De={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},R=[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`}]}],Oe=e.createRenderPipeline({layout:`auto`,vertex:{module:Ee,entryPoint:`vs_overlay`,buffers:R},fragment:{module:Ee,entryPoint:`fs_overlay`,targets:[{format:r,blend:De}]},primitive:{topology:`line-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),z=e.createRenderPipeline({layout:`auto`,vertex:{module:Ee,entryPoint:`vs_overlay`,buffers:R},fragment:{module:Ee,entryPoint:`fs_overlay`,targets:[{format:r,blend:De}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),ke=e.createRenderPipeline({layout:`auto`,vertex:{module:Ee,entryPoint:`vs_overlay`,buffers:R},fragment:{module:Ee,entryPoint:`fs_overlay`,targets:[{format:r,blend:De}]},primitive:{topology:`line-list`}}),je=e.createRenderPipeline({layout:`auto`,vertex:{module:Ee,entryPoint:`vs_overlay`,buffers:R},fragment:{module:Ee,entryPoint:`fs_overlay`,targets:[{format:r,blend:De}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),Me=e.createBindGroup({layout:Oe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Ne=e.createBindGroup({layout:z.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Pe=e.createBindGroup({layout:ke.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Fe=e.createBindGroup({layout:je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}}]}),Ie=null,Le=0,Re=null,ze=0,Be=null,Ve=0,He=null,Ue=0,We=e.createShaderModule({label:`ulg-ws-em-field-lines-wgsl`,code:G}),Ge=e.createComputePipeline({layout:`auto`,compute:{module:We,entryPoint:`em_trace_field_lines`}}),Ke=e.createBuffer({label:`ulg-ws-em-field-line-uniforms`,size:96,usage:P.UNIFORM|P.COPY_DST}),qe=e.createBuffer({label:`ulg-ws-em-field-line-verts`,size:Ta*Ea*Da*4,usage:P.STORAGE|P.VERTEX}),Je=e.createShaderModule({label:`ulg-ws-em-fl-smooth-wgsl`,code:Oa}),Ye=e.createComputePipeline({layout:`auto`,compute:{module:Je,entryPoint:`em_fl_smooth_field`}}),B=e.createBuffer({label:`ulg-ws-em-fl-smooth-uniforms`,size:16,usage:P.UNIFORM|P.COPY_DST}),Xe=e.createShaderModule({label:`ulg-ws-em-ribbon-wgsl`,code:ka}),Ze=e.createBuffer({label:`ulg-ws-em-ribbon-uniforms`,size:16,usage:P.UNIFORM|P.COPY_DST}),Qe=e.createRenderPipeline({layout:`auto`,vertex:{module:Xe,entryPoint:`vs_em_ribbon`,buffers:[{arrayStride:56,stepMode:`instance`,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`},{shaderLocation:2,offset:28,format:`float32x3`},{shaderLocation:3,offset:40,format:`float32x4`}]}]},fragment:{module:Xe,entryPoint:`fs_em_ribbon`,targets:[{format:r,blend:De}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),$e=e.createBindGroup({layout:Qe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:Ze}}]}),et=null,tt=0,nt=null,rt=null,it=null,at=-1,ot=-1,st=!1,ct=null,lt=null,ut=null,dt=null,ft=null,pt=0;function mt(t,n){if(!n||n.byteLength===0)return null;let r=Math.max(256,Math.ceil(n.byteLength/256)*256);if(t===`wings-line`){if(!Ie||Le<r){try{Ie?.destroy()}catch{}Le=r*2,Ie=e.createBuffer({label:`ulg-ws-overlay-lines`,size:Le,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(Ie,0,n),Ie}if(t===`wings-face`){if(!Re||ze<r){try{Re?.destroy()}catch{}ze=r*2,Re=e.createBuffer({label:`ulg-ws-overlay-faces`,size:ze,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(Re,0,n),Re}if(t===`xr-line`){if(!Be||Ve<r){try{Be?.destroy()}catch{}Ve=r*2,Be=e.createBuffer({label:`ulg-ws-xr-overlay-lines`,size:Ve,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(Be,0,n),Be}if(!He||Ue<r){try{He?.destroy()}catch{}Ue=r*2,He=e.createBuffer({label:`ulg-ws-xr-overlay-faces`,size:Ue,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(He,0,n),He}let ht=null,gt=0,V=0,_t=null,vt=0,H=0,yt=null,bt=e.createSampler({magFilter:`linear`,minFilter:`linear`}),xt=e.createShaderModule({label:`ulg-ws-xr-blit-wgsl`,code:`
      struct BlitU { is_srgb: f32, pad0: f32, pad1: f32, pad2: f32 };
      @group(0) @binding(0) var src_tex: texture_2d<f32>;
      @group(0) @binding(1) var src_samp: sampler;
      @group(0) @binding(2) var<uniform> u: BlitU;
      struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
      @vertex fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
        var pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
        var o: VsOut;
        o.pos = vec4<f32>(pts[vid], 0.0, 1.0);
        o.uv = vec2<f32>(pts[vid].x * 0.5 + 0.5, 0.5 - pts[vid].y * 0.5);
        return o;
      }
      @fragment fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
        let c = textureSample(src_tex, src_samp, in.uv);
        if (u.is_srgb > 0.5) {
          // Offscreen Workshop render target already encoded gamma (~pow(1/2.2)); decode back to linear for hardware-sRGB XR swapchain!
          return vec4<f32>(pow(max(c.rgb, vec3<f32>(0.0)), vec3<f32>(2.2)), c.a);
        }
        return c;
      }
    `}),St=e.createBindGroupLayout({label:`ulg-ws-xr-blit-bgl`,entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),Ct=e.createPipelineLayout({bindGroupLayouts:[St]}),wt=e.createBuffer({size:16,usage:P.UNIFORM|P.COPY_DST}),Tt=new Map,Dt=kt(e,{colorFormat:r,depthFormat:null,reversedZ:!1,linearOutput:!1});function Ot(t){let n=t||r,i=Tt.get(n);return i||(i=e.createRenderPipeline({label:`ulg-ws-xr-blit-${n}`,layout:Ct,vertex:{module:xt,entryPoint:`vs_main`},fragment:{module:xt,entryPoint:`fs_main`,targets:[{format:n}]},primitive:{topology:`triangle-list`}}),Tt.set(n,i)),i}function At(t,n){if(_t&&vt===t&&H===n)return _t;try{_t?.destroy()}catch{}return vt=Math.max(1,t),H=Math.max(1,n),_t=e.createTexture({label:`ulg-ws-xr-eye-color`,size:[vt,H],format:r,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),yt=e.createBindGroup({layout:St,entries:[{binding:0,resource:_t.createView()},{binding:1,resource:bt},{binding:2,resource:{buffer:wt}}]}),_t}let jt=!1,Mt=null,Nt=null,Pt=null,Ft=null,It=null,Lt=null,Rt=null,zt=null,Bt=null;function Vt(t,n){if(ht&&gt===t&&V===n)return ht;try{ht?.destroy()}catch{}return gt=Math.max(1,t),V=Math.max(1,n),ht=e.createTexture({size:[gt,V],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),Ft=null,Pt=null,ht}function Ht({camera:i,compiled:a=null,session:c=null,selectedSubIdx:f=-1,selectedSubIndices:p=null,gizmoPos:m=null,gizmoHoverAxis:h=-1,toolIndicator:g=null,trackedOverlay:_=null,overlayMode:y=0,emSensor:b=null,emFieldLines:E=null,inVolumeScene:A=null,lightTheme:M=!1,lightsOut:te=!1,blackbodyLights:ie=!0,wingsOverlay:ye=null,xrOverlay:Ee=null,xrPanel:De=null,xrEyeView:R=null}){if(jt)return;let Ie=!!(R&&R.colorView),Le=Ie&&R.viewport?R.viewport:null,Re=Ie&&R.colorFormat||r,ze=!!(Ie&&(Re!==r||Le&&(Le.x>0||Le.y>0||R.targetWidth&&Le.width!==R.targetWidth||R.targetHeight&&Le.height!==R.targetHeight))),Be=Ie?Math.max(1,Math.round(Le?.width||R.targetWidth||t.width||800)):Math.max(1,t.width||800),Ve=Ie?Math.max(1,Math.round(Le?.height||R.targetHeight||t.height||600)):Math.max(1,t.height||600),He=Vt(ze?Be:Ie?Math.max(1,R.targetWidth||Be):Be,ze?Ve:Ie?Math.max(1,R.targetHeight||Ve):Ve),Ue=ze?At(Be,Ve):null,{eye:We,vp:Je,invVp:Xe,right:ht,up:gt,renderOrigin:V,renderScale:_t,isFloatingOrigin:vt}=Ie&&R.vp&&R.invVp&&R.eye?{eye:R.eye,eyeSi:R.eye,vp:R.vp,invVp:R.invVp,right:[1,0,0],up:[0,1,0],renderOrigin:[0,0,0],renderScale:1,isFloatingOrigin:!1}:Xi(i,Be/Ve),H=1/_t,bt=c?.compiled||a,xt=c?c.bodiesBuf:ge,St=c?c.subsBuf:_e,Ct=c?c.matBuf:ve,Tt=c?.scaleChart||bt?.scaleChart||{chartOriginM:[0,0,0],chartScaleM:1,isIdentityChart:!0},kt=Tt.chartOriginM||[0,0,0],Ht=Tt.chartScaleM||1,Ut=c?[]:[...Array.isArray(a?.selfGravitatingHydroParts)?a.selfGravitatingHydroParts:[],...Array.isArray(a?.icfHydroParts)?a.icfHydroParts:[]],Wt=!!(!c&&a&&(!Tt.isIdentityChart||vt||Ut.length>0)),Gt=Wt?new Set:null,Kt=[];if(!c&&a){let t=Math.min(a.materialBank.packed.byteLength,12288);if(t>0&&e.queue.writeBuffer(ve,0,a.materialBank.packed.buffer,a.materialBank.packed.byteOffset,t),Wt){let t=Math.min(96,a.bodyCount||0),n=Math.min(384,a.subCount||0),r=Math.min(96,t+Ut.length),i=Math.min(384,n+Ut.length),o=new Float32Array(Math.max(1,r)*32),s=new Float32Array(Math.max(1,i)*24);a.bodiesPacked.length>0&&o.set(a.bodiesPacked.subarray(0,t*32),0),a.subsPacked.length>0&&s.set(a.subsPacked.subarray(0,n*24),0);let c=a.assembly?.parts||[];for(let e=0;e<t;e+=1){let t=a.bodies[e],n=e*32,r=t.posSi||[kt[0]+t.pos[0]*Ht,kt[1]+t.pos[1]*Ht,kt[2]+t.pos[2]*Ht],i=(r[0]-V[0])*H,s=(r[1]-V[1])*H,c=(r[2]-V[2])*H,l=(t.boundRSi||t.boundR*Ht)*H,u=Math.hypot(i,s,c);Number.isFinite(l)&&l>=1e-5&&l<=1e5&&u<=1e5?(o[n+0]=i,o[n+1]=s,o[n+2]=c,o[n+19]=l,o[n+25]=1):o[n+25]=0}let l=Ht*H;for(let e=0;e<n;e+=1){let t=a.subPrims[e],n=e*24;if(!a.bodies[t.bodyIdx]||o[t.bodyIdx*32+25]<.5){Gt.add(e);continue}let r=Number.isInteger(t.origPartIndex)?c[t.origPartIndex]:null;t.outsideActiveChart&&r?(s[n+0]=0,s[n+1]=0,s[n+2]=0,s[n+8]=r.scale[0]*H,s[n+9]=r.scale[1]*H,s[n+10]=r.scale[2]*H):(s[n+0]=t.localPos[0]*l,s[n+1]=t.localPos[1]*l,s[n+2]=t.localPos[2]*l,s[n+8]=t.scale[0]*l,s[n+9]=t.scale[1]*l,s[n+10]=t.scale[2]*l)}for(let e=0;e<Ut.length&&t+e<96&&n+e<384;e+=1){let r=Ut[e],i=t+e,a=n+e,c=i*32,l=a*24,u=(r.pos[0]-V[0])*H,d=(r.pos[1]-V[1])*H,f=(r.pos[2]-V[2])*H,p=r.boundRSi*H,m=Math.hypot(u,d,f);if(!(Number.isFinite(p)&&p>=1e-5&&p<=1e5&&m<=1e5))continue;let h=Ae(r.rotDeg);o[c+0]=u,o[c+1]=d,o[c+2]=f,o[c+3]=1,o[c+4]=h[0],o[c+5]=h[1],o[c+6]=h[2],o[c+7]=h[3],o[c+19]=p,o[c+20]=a,o[c+21]=1,o[c+22]=r.matIdx,o[c+23]=0,o[c+24]=r.tempK,o[c+25]=1,o[c+26]=1,o[c+27]=0,s[l+0]=0,s[l+1]=0,s[l+2]=0,s[l+3]=r.shapeId,s[l+4]=0,s[l+5]=0,s[l+6]=0,s[l+7]=1,s[l+8]=r.scale[0]*H,s[l+9]=r.scale[1]*H,s[l+10]=r.scale[2]*H,s[l+11]=r.innerRadiusRatio||.68,s[l+12]=i,s[l+13]=r.matIdx,s[l+14]=r.teeth||12,s[l+15]=0,s[l+20]=r.tempK,s[l+21]=r.tempK,Kt.push({si:a,shapeId:r.shapeId,teeth:r.teeth||12,customMesh:r.customMesh||null,matIdx:r.matIdx,forceTranslucent:!0})}o.byteLength>0&&e.queue.writeBuffer(ge,0,o),s.byteLength>0&&e.queue.writeBuffer(_e,0,s)}else{let t=Math.min(a.bodiesPacked.byteLength,12288),n=Math.min(a.subsPacked.byteLength,384*96);t>0&&e.queue.writeBuffer(ge,0,a.bodiesPacked.buffer,a.bodiesPacked.byteOffset,t),n>0&&e.queue.writeBuffer(_e,0,a.subsPacked.buffer,a.subsPacked.byteOffset,n)}}let qt=new Map,Jt=new Map,Yt=Math.min(384,bt?.subCount||0),Xt=bt?.materialBank?.materials||[],Zt=(e,t,n,r,i,a=!1)=>{let o=Math.max(0,Math.min(8,Math.round(t||0))),c=Xt[i],l=a||(c?.transmission||0)>.05?Jt:qt,u,d=null;o===8&&r?(u=`cm:${e}`,d=r):u=o===6?`g:${Math.max(6,Math.min(24,Math.round(n||12)))}`:`s:${Math.min(s.length-1,o)}`;let f=l.get(u);f||(f={sid:o,teeth:n||12,customMesh:d,indices:[]},l.set(u,f)),f.indices.push(e)};for(let e=0;e<Yt;e+=1){if(Gt&&Gt.has(e))continue;let t=bt.subPrims[e];Zt(e,t.shapeId,t.teeth,t.customMesh,t.matIdx,!1)}for(let e of Kt)Zt(e.si,e.shapeId,e.teeth,e.customMesh,e.matIdx,e.forceTranslucent);let Qt=0,$t=Wt?Ht*H:1,en=e=>Math.abs($t-1)<=1e-6?o(e):o({...e,verts:e.verts.map(e=>[e[0]*$t,e[1]*$t,e[2]*$t])}),tn=[];for(let e of qt.values()){let t=Qt;for(let t of e.indices)he[Qt++]=t;let n=e.customMesh?en(e.customMesh):e.sid===6?d(e.teeth):s[Math.min(s.length-1,e.sid)];tn.push({mesh:n,first:t,count:e.indices.length})}let nn=[];for(let e of Jt.values()){let t=Qt;for(let t of e.indices)he[Qt++]=t;let n=e.customMesh?en(e.customMesh):e.sid===6?d(e.teeth):s[Math.min(s.length-1,e.sid)];nn.push({mesh:n,first:t,count:e.indices.length})}Qt>0&&e.queue.writeBuffer(me,0,he.buffer,0,Qt*4);let rn=e=>{if(!e||!vt||Ie)return e;let t=new Float32Array(e.length);for(let n=0;n<e.length;n+=7)t[n+0]=(e[n+0]-V[0])*H,t[n+1]=(e[n+1]-V[1])*H,t[n+2]=(e[n+2]-V[2])*H,t[n+3]=e[n+3],t[n+4]=e[n+4],t[n+5]=e[n+5],t[n+6]=e[n+6];return t},an=e=>{if(!e||!Array.isArray(e.pos)||e.pos.length<3||Ie)return null;let t=(e.pos[0]-V[0])*H,n=(e.pos[1]-V[1])*H,r=(e.pos[2]-V[2])*H;if(!Number.isFinite(t)||!Number.isFinite(n)||!Number.isFinite(r))return null;let i=Math.hypot(t-We[0],n-We[1],r-We[2]),a=Math.max(0,Number(e.radiusSi)||0)*H,o=Math.max(a*1.25,i*.044);if(!(o>0)||!Number.isFinite(o))return null;let s=new Float32Array(448),c=M?.05:.24,l=M?.44:.88,u=M?.56:.98,d=M?.92:.88,f=0,p=(e,t,n,r,i,a)=>{s[f++]=e,s[f++]=t,s[f++]=n,s[f++]=c,s[f++]=l,s[f++]=u,s[f++]=d,s[f++]=r,s[f++]=i,s[f++]=a,s[f++]=c,s[f++]=l,s[f++]=u,s[f++]=d};for(let e=0;e<28;e+=1){let i=e/28*Math.PI*2,a=(e+1)/28*Math.PI*2,s=Math.cos(i)*o,c=Math.sin(i)*o,l=Math.cos(a)*o,u=Math.sin(a)*o;p(t+ht[0]*s+gt[0]*c,n+ht[1]*s+gt[1]*c,r+ht[2]*s+gt[2]*c,t+ht[0]*l+gt[0]*u,n+ht[1]*l+gt[1]*u,r+ht[2]*l+gt[2]*u)}let m=o*1.08,h=o*1.38;for(let[e,i]of[[1,0],[-1,0],[0,1],[0,-1]])p(t+(ht[0]*e+gt[0]*i)*m,n+(ht[1]*e+gt[1]*i)*m,r+(ht[2]*e+gt[2]*i)*m,t+(ht[0]*e+gt[0]*i)*h,n+(ht[1]*e+gt[1]*i)*h,r+(ht[2]*e+gt[2]*i)*h);return s},on=rn(ye?.lines||null),sn=c?an(_):null,cn=on;sn&&sn.length>0&&(on&&on.length>0?(cn=new Float32Array(on.length+sn.length),cn.set(on,0),cn.set(sn,on.length)):cn=sn);let ln=rn(ye?.tris||null),un=Ee?.lines||null,dn=Ee?.tris||null,fn=mt(`wings-line`,cn),pn=mt(`wings-face`,ln),mn=cn?cn.length/7:0,hn=ln?ln.length/7:0,gn=mt(`xr-line`,un),_n=mt(`xr-face`,dn),vn=un?un.length/7:0,yn=dn?dn.length/7:0,bn=new Uint32Array(12);if(f>=0&&f<384&&(bn[f>>5]|=1<<(f&31)>>>0),p)for(let e of p){let t=e|0;t>=0&&t<384&&(bn[t>>5]|=1<<(t&31)>>>0)}let xn=Math.max(1e-16,Number.isFinite(i?.distance)?i.distance:2.65),Sn=xn*H,Cn=Ie?1:Sn*.36,wn=10**Math.floor(Math.log10(Math.max(1e-16,xn*.45))),Tn=wn*.2,En=(0-V[1])*H,Dn=Tn*H,On=wn*H,kn=vt?Math.max(60,Sn*90):2600,An=(e,t)=>(e%t+t)%t,jn=vt?An(V[0],wn)*H:0,Mn=vt?An(V[2],wn)*H:0,Nn=vt?Math.max(-1e7,Math.min(1e7,-V[0]*H)):0,Pn=vt?Math.max(-1e7,Math.min(1e7,-V[2]*H)):0,Fn=Wt?[0,0,0,1]:[(kt[0]-V[0])*H,(kt[1]-V[1])*H,(kt[2]-V[2])*H,Ht*H],In=Hn(b),Ln=In[2]>.5,Rn=c?.world?.grid||{nx:24,ny:18,nz:24,cellCount:10368,domainMinM:[-1.5,0,-1.5],domainMaxM:[2.5,2,1.5]},zn=[];if(ie&&bt){let e=Ln?330:760,t=c?.getTelemetry?.()||null,n=Array.isArray(t?.bodies)?t.bodies:null,r=Array.isArray(bt.bodies)?bt.bodies:[],i=Array.isArray(bt.subPrims)?bt.subPrims:[],a=bt.materialBank?.materials||[];for(let t=0;t<Math.min(384,i.length);t+=1){let o=i[t];if(!o||o.outsideActiveChart)continue;let s=r[o.bodyIdx];if(!s||s.outsideActiveChart)continue;let c=a[o.matIdx],l=Math.max(0,Math.min(1,Number(c?.transmission)||0)),u=Math.max(0,1-l)**3;if(u<=1e-4)continue;let d=n?n[o.bodyIdx]:null;if(n&&(!d||Number.isFinite(d.intactFrac)&&d.intactFrac<.05))continue;let f=d&&Number.isFinite(d.tempK)?d.tempK:Number.isFinite(o.tempK)?o.tempK:Number.isFinite(s.tempK)?s.tempK:300;if(!(f>e))continue;let p=o.localPos||[0,0,0],m=Et(d?.quat||s.quat||[0,0,0,1],[p[0]*Ht,p[1]*Ht,p[2]*Ht]),h=d?.pos||s.posSi||[kt[0]+(s.pos?.[0]||0)*Ht,kt[1]+(s.pos?.[1]||0)*Ht,kt[2]+(s.pos?.[2]||0)*Ht],g=h[0]+m[0],_=h[1]+m[1],v=h[2]+m[2],y=Array.isArray(o.scaleSi)?o.scaleSi:[(o.scale?.[0]||.05)*Ht,(o.scale?.[1]||.05)*Ht,(o.scale?.[2]||.05)*Ht],b=Math.max(1e-6,(Math.abs(y[0])+Math.abs(y[1])+Math.abs(y[2]))/3),x=Math.min(f,25e3),S=x*x,C=u*b*b*S*S;zn.push({rx:(g-V[0])*H,ry:(_-V[1])*H,rz:(v-V[2])*H,rRender:Math.max(1e-5,b*H),rSi:b,tempK:f,eps:u,sourceSubIdx:t,score:C})}if(c&&t&&Number(t.fvmPeakTempK)>1200){let e=c.emFieldBounds,n=e&&e.valid?.5*(e.minM[0]+e.maxM[0]):.5*(Rn.domainMinM[0]+Rn.domainMaxM[0]),r=e&&e.valid?.5*(e.minM[1]+e.maxM[1]):.5*(Rn.domainMinM[1]+Rn.domainMaxM[1]),i=e&&e.valid?.5*(e.minM[2]+e.maxM[2]):.5*(Rn.domainMinM[2]+Rn.domainMaxM[2]),a=Math.max(.5,Rn.domainMaxM[0]-Rn.domainMinM[0]),o=Math.max(.25,.12*a)*Ht,s=Math.min(4e4,Number(t.fvmPeakTempK)),l=Math.min(s,25e3),u=l*l;zn.push({rx:Fn[0]+n*Fn[3],ry:Fn[1]+r*Fn[3],rz:Fn[2]+i*Fn[3],rRender:Math.max(1e-5,o*H),rSi:o,tempK:s,eps:1,sourceSubIdx:-1,score:o*o*u*u})}zn.sort((e,t)=>t.score-e.score)}let Bn=Math.min(ua,zn.length);pt=Bn;let Vn=new ArrayBuffer(da),Un=new Float32Array(Vn),Gn=new Uint32Array(Vn);Un.set(Je,0),Un.set(Xe,16),Un[32]=We[0],Un[33]=We[1],Un[34]=We[2],Un[35]=c?.simTimeS||0,Un[36]=.58,Un[37]=.78,Un[38]=.42,Un[39]=te?-1:+!!M,Gn[40]=Rn.nx>>>0,Gn[41]=Rn.ny>>>0,Gn[42]=Rn.nz>>>0,Gn[43]=Rn.cellCount>>>0,Un[44]=Rn.domainMinM[0],Un[45]=Rn.domainMinM[1],Un[46]=Rn.domainMinM[2],Un[47]=c?y:4,Un[48]=Rn.domainMaxM[0],Un[49]=Rn.domainMaxM[1],Un[50]=Rn.domainMaxM[2],Un[51]=f,Un[52]=m?(m[0]-V[0])*H:0,Un[53]=m?(m[1]-V[1])*H:0,Un[54]=m?(m[2]-V[2])*H:0,Un[55]=m?Cn:0,Un[56]=Ie?Math.round(We[0]):vt?0:i.target[0]||0,Un[57]=Ie||vt?0:i.target[1]||0,Un[58]=Ie?Math.round(We[2]):vt?0:i.target[2]||0,Un[59]=Number.isInteger(h)?h:-1;let Kn=!!(c&&g&&g.code>0&&Array.isArray(g.pos));Un[60]=Kn?(g.pos[0]-V[0])*H:0,Un[61]=Kn?(g.pos[1]-V[1])*H:0,Un[62]=Kn?(g.pos[2]-V[2])*H:0,Un[63]=Kn?g.code:0;for(let e=0;e<12;e+=1)Gn[64+e]=bn[e];Un[76]=Fn[0],Un[77]=Fn[1],Un[78]=Fn[2],Un[79]=Fn[3],Un[80]=En,Un[81]=Dn,Un[82]=On,Un[83]=kn,Un[84]=jn,Un[85]=Mn,Un[86]=Nn,Un[87]=Pn,Un[88]=In[0],Un[89]=In[1],Un[90]=In[2],Un[91]=In[3],Un[92]=Bn,Un[93]=+!!ie,Un[94]=0,Un[95]=0;for(let e=0;e<Bn;e+=1){let t=zn[e],n=96+e*4,r=128+e*4;Un[n+0]=t.rx,Un[n+1]=t.ry,Un[n+2]=t.rz,Un[n+3]=t.rRender,Un[r+0]=t.tempK,Un[r+1]=t.eps,Un[r+2]=t.rSi,Un[r+3]=t.sourceSubIdx}e.queue.writeBuffer(L,0,Vn),(!Nt||Mt?.b!==xt||Mt?.s!==St||Mt?.m!==Ct)&&(Mt={b:xt,s:St,m:Ct},Nt=e.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:xt}},{binding:2,resource:{buffer:St}},{binding:3,resource:{buffer:Ct}},{binding:4,resource:{buffer:me}}]}));let qn=ze?Ue.createView():Ie?R.colorView:n.getCurrentTexture().createView(),Jn=He.createView(),Yn=e.createCommandEncoder({label:Ie?`ulg-ws-xr-render`:`ulg-ws-render`}),Xn=e=>{!ze&&Le&&(e.setViewport(Le.x,Le.y,Le.width,Le.height,0,1),e.setScissorRect(Le.x,Le.y,Le.width,Le.height))},Zn=!ze&&Ie&&R.preserve?`load`:`clear`,Qn=!!(Ie&&R.transparentBg),$n=Yn.beginRenderPass({colorAttachments:[{view:qn,loadOp:Zn,storeOp:`store`,clearValue:Qn?{r:0,g:0,b:0,a:0}:te?{r:0,g:0,b:0,a:1}:M?{r:.92,g:.91,b:.88,a:1}:{r:.04,g:.05,b:.07,a:1}}],depthStencilAttachment:{view:Jn,depthClearValue:1,depthLoadOp:Zn,depthStoreOp:`store`}});if(Xn($n),Qn||($n.setPipeline(x),$n.setBindGroup(0,xe),$n.draw(3)),!(typeof c?.getEnvironment==`function`?c.getEnvironment().floorEnabled!==!1:bt?.environment?.floorEnabled!==!1)||c&&c.selfGravitatingHydro||($n.setPipeline(S),$n.setBindGroup(0,Se),$n.draw(6)),tn.length>0){$n.setPipeline(C),$n.setBindGroup(0,Nt);for(let e of tn)$n.setVertexBuffer(0,e.mesh.vb),$n.setIndexBuffer(e.mesh.ib,e.mesh.indexFormat||`uint16`),$n.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}let er=c?.world;if(er?.hasMpm&&er.mpmCapacity>0){let t=new Float32Array(64),n=Je,r=Xe,i=We;if(Math.abs(Fn[3]-1)>1e-6||Math.hypot(Fn[0],Fn[1],Fn[2])>1e-6){let e=Fn[0],t=Fn[1],a=Fn[2],o=Fn[3];n=new Float32Array(16);for(let r=0;r<4;r+=1)n[0+r]=Je[0+r]*o,n[4+r]=Je[4+r]*o,n[8+r]=Je[8+r]*o,n[12+r]=Je[0+r]*e+Je[4+r]*t+Je[8+r]*a+Je[12+r];r=Ji(n);let s=1/Math.max(1e-20,o);i=[(We[0]-e)*s,(We[1]-t)*s,(We[2]-a)*s]}t.set(n,0),t.set(r,16),t[32]=i[0],t[33]=i[1],t[34]=i[2],t[35]=0,t[36]=0,t[37]=0,t[38]=0,t[39]=+!te;let a=te?[0,0,0]:M?[.34,.44,.58]:[.16,.24,.36],o=te?[0,0,0]:M?[.46,.48,.48]:[.08,.11,.16],c=te?[0,0,0]:M?[.16,.16,.15]:[.04,.05,.06];t[40]=a[0],t[41]=a[1],t[42]=a[2],t[43]=0,t[44]=o[0],t[45]=o[1],t[46]=o[2],t[47]=0,t[48]=c[0],t[49]=c[1],t[50]=c[2],t[51]=0,t[56]=In[0],t[57]=In[1],t[58]=In[2],t[59]=In[3],e.queue.writeBuffer(fe,0,t);let l=er.mpmMeltGrid,u=new ArrayBuffer(64),d=new Uint32Array(u,0,4),f=new Float32Array(u,16,12);d[0]=l.nx,d[1]=l.ny,d[2]=l.nz,d[3]=l.voxelCount,f[0]=l.domainMinM[0],f[1]=l.domainMinM[1],f[2]=l.domainMinM[2],f[3]=.52,f[4]=l.domainMaxM[0],f[5]=l.domainMaxM[1],f[6]=l.domainMaxM[2],f[7]=0,f[8]=l.dx,f[9]=l.dy,f[10]=l.dz,f[11]=0,e.queue.writeBuffer(pe,0,u),It!==er&&(It=er,Lt=e.createBindGroup({layout:k.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:fe}},{binding:1,resource:{buffer:er.materialBuf}},{binding:2,resource:{buffer:er.mpmParticlesBuf}},{binding:3,resource:{buffer:er.mpmMetaBuf}},{binding:4,resource:{buffer:er.mpmGeomBuf}}]}),Rt=e.createBindGroup({layout:ee.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:fe}},{binding:1,resource:{buffer:er.materialBuf}},{binding:2,resource:{buffer:er.mpmParticlesBuf}},{binding:3,resource:{buffer:er.mpmMetaBuf}},{binding:4,resource:{buffer:er.mpmGeomBuf}}]}),zt=e.createBindGroup({layout:j.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:fe}},{binding:1,resource:{buffer:pe}},{binding:2,resource:{buffer:er.materialBuf}},{binding:3,resource:{buffer:er.mpmMeltFieldBuf}}]})),$n.setPipeline(k),$n.setBindGroup(0,Lt),$n.setVertexBuffer(0,s[0].vb),$n.setIndexBuffer(s[0].ib,`uint16`),$n.drawIndexed(s[0].drawCount,er.mpmCapacity,0,0,0),$n.setPipeline(ee),$n.setBindGroup(0,Rt),$n.setVertexBuffer(0,s[0].vb),$n.setIndexBuffer(s[0].ib,`uint16`),$n.drawIndexed(s[0].drawCount,er.mpmCapacity,0,0,0),$n.setPipeline(j),$n.setBindGroup(0,zt),$n.draw(3)}if($n.end(),c&&y<4&&(c.compiled?.bodyCount>0||c.compiled?.continuumParts?.length>0)){let t=c.schroederTreeMetaBuf||be;if(!c.schroederTreeMetaBuf){let t=new ArrayBuffer(Wn),n=new Uint32Array(t),r=new Float32Array(t);n[0]=Rn.nx>>>0,n[1]=Rn.ny>>>0,n[2]=Rn.nz>>>0,n[3]=Rn.cellCount>>>0,n[4]=1,n[5]=0,n[6]=0,n[7]=(c?.world?.eosMode||0)>>>0,r[8]=101325,r[9]=300,r[10]=1.177,r[11]=717.5;let i=Math.max(1e-4,Rn.domainMaxM[0]-Rn.domainMinM[0]),a=Math.max(1e-4,Rn.domainMaxM[1]-Rn.domainMinM[1]),o=Math.max(1e-4,Rn.domainMaxM[2]-Rn.domainMinM[2]);r[12]=Rn.domainMinM[0],r[13]=Rn.domainMinM[1],r[14]=Rn.domainMinM[2],r[15]=0,r[16]=Rn.domainMaxM[0],r[17]=Rn.domainMaxM[1],r[18]=Rn.domainMaxM[2],r[19]=Math.min(i/Rn.nx,a/Rn.ny,o/Rn.nz),r[20]=1/i,r[21]=1/a,r[22]=1/o,r[23]=0,r[24]=i/Rn.nx,r[25]=a/Rn.ny,r[26]=o/Rn.nz,r[27]=0,r[28]=1e9,r[29]=1e9,r[30]=1e9,r[31]=0,r[32]=-1e9,r[33]=-1e9,r[34]=-1e9,r[35]=0,e.queue.writeBuffer(be,0,t)}(!Ft||Pt?.f!==c.fluidBuf||Pt?.e!==c.emBuf||Pt?.n!==c.neutronBuf||Pt?.d!==He||Pt?.t!==t)&&(Pt={f:c.fluidBuf,e:c.emBuf,n:c.neutronBuf,d:He,t},Ft=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:c.fluidBuf}},{binding:2,resource:{buffer:c.emBuf}},{binding:3,resource:{buffer:c.neutronBuf}},{binding:4,resource:Jn},{binding:5,resource:{buffer:t}}]}));let n=Yn.beginRenderPass({colorAttachments:[{view:qn,loadOp:`load`,storeOp:`store`}]});Xn(n),n.setPipeline(T),n.setBindGroup(0,Ft),n.draw(3),n.end()}let tr=c?.selfGravitatingHydro||null,nr=tr?tr.getResidentBuffer():null,rr=!!(tr&&nr&&tr.count>0),ir=c?.icfHydro||null,ar=ir?ir.getResidentBuffer():null,or=!!(ir&&ar&&ir.count>0),sr=!!(c&&c.tracerCount>0&&c.tracerBuf&&y<4),cr=mn>0||hn>0,lr=vn>0||yn>0,ur=!!(De&&Dt.prepareDraw(De,Je,{reversedLogDepth:!1,opacity:.96})),dr=0;if(E?.enabled&&c){let t=E.mode===`b`||E.mode===`j`?E.mode:`both`,n=t===`b`||t===`both`,r=t===`j`||t===`both`,i=!!(or&&typeof ir.getHydroGridBuffer==`function`&&ir.getHydroGridBuffer()),a=i?ir.getHydroGridBuffer():c.emBuf||null,o=!i&&c.schroederTreeMetaBuf?c.schroederTreeMetaBuf:be,s=!!(!i&&c.schroederTreeMetaBuf);if(a&&(n||r)){a!==it&&(ct=null);let t=1,l=1,u=1,d=3,f=0,p=1,m=0,h=0,g=0,_=1,v=1,y=1,b=0,x=0,S=0,C=1,w=i?null:c.schroederFieldTree?.getSummary?.()||null;if(i){let e=ir.config,n=ir.gridDim||32,r=ir.boxHalfSim||1.65;t=n,l=n,u=n,d=4,f=2,p=3,m=-r,h=-r,g=-r,_=2*r,v=2*r,y=2*r;let i=Math.max(1e-9,e.radiusM||.0012);b=(e.originM[0]-V[0])*H,x=(e.originM[1]-V[1])*H,S=(e.originM[2]-V[2])*H,C=i*H}else{t=Math.max(1,Rn.nx||24),l=Math.max(1,Rn.ny||18),u=Math.max(1,Rn.nz||24),d=3,f=0,p=1;let e=w&&w.activeLevelCount>=2&&w.outerDomainMinM?w.outerDomainMinM:Rn.domainMinM,n=w&&w.activeLevelCount>=2&&w.outerDomainMaxM?w.outerDomainMaxM:Rn.domainMaxM,r=Math.max(1e-4,Rn.domainMaxM[0]-Rn.domainMinM[0]),i=Math.max(1e-4,Rn.domainMaxM[1]-Rn.domainMinM[1]),a=Math.max(1e-4,Rn.domainMaxM[2]-Rn.domainMinM[2]),o=c.getTelemetry?.()||null,s=c.emFieldBounds&&c.emFieldBounds.valid?c.emFieldBounds:o?.emFieldBoundsMinM&&o?.emFieldBoundsMaxM?{valid:!0,minM:o.emFieldBoundsMinM,maxM:o.emFieldBoundsMaxM}:null;if(s&&s.valid&&s.maxM[0]>s.minM[0]&&s.maxM[1]>s.minM[1]&&s.maxM[2]>s.minM[2]){let t=.5*(s.minM[0]+s.maxM[0]),o=.5*(s.minM[1]+s.maxM[1]),c=.5*(s.minM[2]+s.maxM[2]),l=Math.max(.25*r,.56*(s.maxM[0]-s.minM[0])),u=Math.max(.25*i,.56*(s.maxM[1]-s.minM[1])),d=Math.max(.25*a,.56*(s.maxM[2]-s.minM[2])),f=Math.max(e[0],t-l),p=Math.min(n[0],t+l),b=Math.max(e[1],o-u),x=Math.min(n[1],o+u),S=Math.max(e[2],c-d),C=Math.min(n[2],c+d);m=f,h=b,g=S,_=Math.max(1e-4,p-f),v=Math.max(1e-4,x-b),y=Math.max(1e-4,C-S)}else m=e[0],h=e[1],g=e[2],_=Math.max(1e-5,n[0]-e[0]),v=Math.max(1e-5,n[1]-e[1]),y=Math.max(1e-5,n[2]-e[2]);let T=[m,h,g],E=[m+_,h+v,g+y];if(!ct)ct={min:T,max:E};else{let t=Math.max(_,v,y),r=Math.max(ct.max[0]-ct.min[0],ct.max[1]-ct.min[1],ct.max[2]-ct.min[2]),i=!1,a=[...ct.min],o=[...ct.max];for(let t=0;t<3;t+=1){let r=Math.max(1e-4,(E[t]-T[t])*.08);T[t]<ct.min[t]-1e-4&&(a[t]=Math.max(e[t],T[t]-r),i=!0),E[t]>ct.max[t]+1e-4&&(o[t]=Math.min(n[t],E[t]+r),i=!0)}if(i)ct={min:a,max:o};else if(t<r*.65)for(let e=0;e<3;e+=1)ct.min[e]+=(T[e]-ct.min[e])*.15,ct.max[e]+=(E[e]-ct.max[e])*.15}m=ct.min[0],h=ct.min[1],g=ct.min[2],_=Math.max(1e-4,ct.max[0]-m),v=Math.max(1e-4,ct.max[1]-h),y=Math.max(1e-4,ct.max[2]-g),b=(kt[0]-V[0])*H,x=(kt[1]-V[1])*H,S=(kt[2]-V[2])*H,C=Ht*H}let T=Math.min(_,v,y),E=Math.max(_,v,y)*.036,D=T*.028;ft={valid:!0,minM:[m,h,g],maxM:[m+_,h+v,g+y],spanM:[_,v,y]};let O=e.limits?.maxStorageBufferBindingSize||a.size,k=Math.max(16,Math.min(a.size,O)&-16),A=k>>>4,j=!1;if(!et||tt<k){try{et?.destroy()}catch{}tt=Math.min(Math.max(k,64),O)&-16,et=e.createBuffer({label:`ulg-ws-em-fl-smooth-disp`,size:Math.max(16,tt),usage:P.STORAGE|P.COPY_DST}),nt=null,lt=null,j=!0}nt!==a&&(nt=a,rt=e.createBindGroup({layout:Ye.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:B}},{binding:1,resource:{buffer:a}},{binding:2,resource:{buffer:et}}]}));let ee=Number.isFinite(Number(c.stepCount))?Number(c.stepCount):-1,N=Number(w?.activeLevelCount||1),ne=at>=0&&ee>=0?ee-at:999,re=0;j||a!==it||!st||N!==ot||ne<0||ne>=3?re=1:ne>0&&(re=.14),it=a,at=ee,ot=N,st=!0;let ie=!!n|(r?2:0)|(f&3)<<2|(p&3)<<4|(s?64:0),ae=new ArrayBuffer(96),F=new Uint32Array(ae),oe=new Float32Array(ae);F[0]=t>>>0,F[1]=l>>>0,F[2]=u>>>0,F[3]=d>>>0,F[4]=xa,F[5]=Sa,F[6]=Ca,F[7]=ie>>>0;let se=Number(c.simTimeS)||0;oe[8]=m,oe[9]=h,oe[10]=g,oe[11]=E,oe[12]=_,oe[13]=v,oe[14]=y,oe[15]=se,oe[16]=b,oe[17]=x,oe[18]=S,oe[19]=C,oe[20]=i?.001:1e-6,oe[21]=i?1e4:2,oe[22]=M&&!te?1:0,oe[23]=D,e.queue.writeBuffer(Ke,0,ae),e.queue.writeBuffer(Ze,0,new Float32Array([1/Be,1/Ve,1.45,0])),(lt!==et||ut!==o)&&(lt=et,ut=o,dt=e.createBindGroup({layout:Ge.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:Ke}},{binding:1,resource:{buffer:et}},{binding:2,resource:{buffer:qe}},{binding:3,resource:{buffer:o}}]}));let I=n&&r?Ta:wa,ce=Yn.beginComputePass();if(re>0){let t=new ArrayBuffer(16);new Uint32Array(t,0,1)[0]=A>>>0,new Float32Array(t,4,1)[0]=re,e.queue.writeBuffer(B,0,t),ce.setPipeline(Ye),ce.setBindGroup(0,rt),ce.dispatchWorkgroups(Math.ceil(A/64))}ce.setPipeline(Ge),ce.setBindGroup(0,dt),ce.dispatchWorkgroups(Math.ceil(I/64)),ce.end(),dr=I*Ea}}else st=!1;let fr=!!A;if(nn.length>0||rr||or||sr||!c&&m||Kn||cr||dr>0||fr){let t=Yn.beginRenderPass({colorAttachments:[{view:qn,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:Jn,depthLoadOp:`load`,depthStoreOp:`store`}});if(Xn(t),rr){let n=tr.config,r=tr.getTelemetry(),i=tr.astroRegime||n.astroRegime||`stellar-hydro`,a=i===`protoplanetary-disk`?1:i===`galactic-pm`?2:i===`cosmology-treepm`?3:0,o=(Number.isFinite(r?.hydroScaleM)&&r.hydroScaleM>0?r.hydroScaleM:n.hydroScaleM)*H,s=Math.log10(Math.max(1200,Math.min(4e4,r?.photosphereTempK||5778))),c=Number.isFinite(r?.r90Sim)&&r.r90Sim>0?r.r90Sim:7.5,l=Math.max(.016,Math.min(1,c/4.2)),u=Math.max(1e-5,o*.42*l),d=.28,f=1,p=0;if(a===1)u=Math.max(1e-5,o*.2),d=.34,f=r?.snowLineAu||2.7;else if(a===2)u=Math.max(1e-5,o*.34),d=.34;else if(a===3){let e=r?.boxLengthMpc||n.boxLengthMpc||200;u=Math.max(1e-5,e/26*o),d=.42,f=r?.scaleFactorA||.08,p=e*.5}let m=new Float32Array([(n.hydroOriginM[0]-V[0])*H,(n.hydroOriginM[1]-V[1])*H,(n.hydroOriginM[2]-V[2])*H,o,u,d,s,tr.count,a,f,p,0]);if(e.queue.writeBuffer(F,0,m),de!==nr&&(de=nr,ue=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:F}},{binding:2,resource:{buffer:nr}}]})),t.setPipeline(ae),t.setBindGroup(0,ue),t.draw(6,tr.count),a===1&&typeof tr.getEmbryoRenderSpheres==`function`){let r=tr.getEmbryoRenderSpheres(1),i=Math.min(64,Array.isArray(r)?r.length:0);if(i>0){let a=new Float32Array(i*8);for(let e=0;e<i;e+=1){let t=r[e],n=e*8;a[n+0]=t.pos?.[0]||0,a[n+1]=t.pos?.[1]||0,a[n+2]=t.pos?.[2]||0,a[n+3]=t.radius||.16,a[n+4]=t.color0?.[0]??1,a[n+5]=t.color0?.[1]??.8,a[n+6]=t.color0?.[2]??.5,a[n+7]=t.kind??1}e.queue.writeBuffer(le,0,a);let s=new Float32Array([(n.hydroOriginM[0]-V[0])*H,(n.hydroOriginM[1]-V[1])*H,(n.hydroOriginM[2]-V[2])*H,o,Math.max(1e-5,o*.28),.92,3.76,i,4,1,0,0]);e.queue.writeBuffer(ce,0,s),t.setBindGroup(0,Te),t.draw(6,i)}}}if(or){let n=ir.config,r=ir.getTelemetry(),i=Math.max(1e-9,n.radiusM||.0012)*H,a=Number.isFinite(r?.r90Sim)&&r.r90Sim>0?r.r90Sim:.97,o=Math.max(1e-5,i*.19*Math.max(.38,Math.min(1.55,a))),s=new Float32Array([(n.originM[0]-V[0])*H,(n.originM[1]-V[1])*H,(n.originM[2]-V[2])*H,i,o,.032,Math.log10(Math.max(20,r?.coreTempK||20)),ir.count,5,1,0,0]);e.queue.writeBuffer(oe,0,s),se!==ar&&(se=ar,I=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:oe}},{binding:2,resource:{buffer:ar}}]})),t.setPipeline(ae),t.setBindGroup(0,I),t.draw(6,ir.count)}if(sr&&(re!==c.tracerBuf&&(re=c.tracerBuf,ne=e.createBindGroup({layout:N.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:c.tracerBuf}}]})),t.setPipeline(N),t.setBindGroup(0,ne),t.draw(c.tracerCount*6)),nn.length>0){t.setPipeline(w),t.setBindGroup(0,Nt);for(let e of nn)t.setVertexBuffer(0,e.mesh.vb),t.setIndexBuffer(e.mesh.ib,e.mesh.indexFormat||`uint16`),t.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}!c&&m&&(t.setPipeline(D),t.setBindGroup(0,Ce),t.setVertexBuffer(0,l.vb),t.setIndexBuffer(l.ib,`uint16`),t.drawIndexed(l.drawCount)),Kn&&(t.setPipeline(O),t.setBindGroup(0,we),t.setVertexBuffer(0,u.vb),t.setIndexBuffer(u.ib,`uint16`),t.drawIndexed(u.drawCount)),pn&&hn>0&&(t.setPipeline(z),t.setBindGroup(0,Ne),t.setVertexBuffer(0,pn),t.draw(hn)),fn&&mn>0&&(t.setPipeline(Oe),t.setBindGroup(0,Me),t.setVertexBuffer(0,fn),t.draw(mn)),dr>0&&(t.setPipeline(Qe),t.setBindGroup(0,$e),t.setVertexBuffer(0,qe),t.draw(6,Math.floor(dr/2))),fr&&(Bt||=U(e,r),Bt.drawInPass(t,A,{vp:Je,eye:We,right:ht,up:gt,renderOrigin:V,renderScale:_t,timeSec:(typeof performance<`u`?performance.now():Date.now())*.001,lightTheme:M})),t.end()}if(ur||lr){let e=Yn.beginRenderPass({colorAttachments:[{view:qn,loadOp:`load`,storeOp:`store`}]});Xn(e),ur&&Dt.recordDraw(e),_n&&yn>0&&(e.setPipeline(je),e.setBindGroup(0,Fe),e.setVertexBuffer(0,_n),e.draw(yn)),gn&&vn>0&&(e.setPipeline(ke),e.setBindGroup(0,Pe),e.setVertexBuffer(0,gn),e.draw(vn)),e.end()}if(ze&&yt){let t=+!!String(Re).endsWith(`-srgb`);e.queue.writeBuffer(wt,0,new Float32Array([t,0,0,0]));let n=Yn.beginRenderPass({colorAttachments:[{view:R.colorView,loadOp:R.preserve?`load`:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:+!Qn}}]});Le&&(n.setViewport(Le.x,Le.y,Le.width,Le.height,0,1),n.setScissorRect(Le.x,Le.y,Le.width,Le.height)),n.setPipeline(Ot(Re)),n.setBindGroup(0,yt),n.draw(3),n.end()}e.queue.submit([Yn.finish()])}function Ut(){if(jt)return;jt=!0,Nt=null,Mt=null,Ft=null,Pt=null,It=null,Lt=null,Rt=null,zt=null,ue=null,de=null;try{ht?.destroy()}catch{}try{_t?.destroy()}catch{}try{wt?.destroy()}catch{}try{Dt.dispose()}catch{}try{Bt?.dispose()}catch{}Bt=null,ht=null;let e=new Set;for(let t of[...s,...c.values(),...a.values(),l,u])if(!e.has(t)){e.add(t);try{t.vb.destroy()}catch{}try{t.ib.destroy()}catch{}}c.clear(),a.clear();try{Ie?.destroy()}catch{}try{Re?.destroy()}catch{}try{Be?.destroy()}catch{}try{He?.destroy()}catch{}try{et?.destroy()}catch{}et=null,rt=null,dt=null;for(let e of[me,L,be,fe,pe,F,oe,ce,le,ge,_e,ve,Ke,qe,B,Ze])try{e.destroy()}catch{}}return{schema:Wi,context:n,format:r,render:Ht,getLastBlackbodyLightCount:()=>pt,getLastEmFieldLineBounds:()=>ft?{valid:ft.valid,minM:[...ft.minM],maxM:[...ft.maxM],spanM:[...ft.spanM]}:null,dispose:Ut}}function ja(e,t,n=.08,r=.44){if(!t)return null;let i=[{axis:0,dir:[1,0,0]},{axis:1,dir:[0,1,0]},{axis:2,dir:[0,0,1]}],a=null,o=n,s=Math.max(1e-16,Number(r)||.44),c=.05/.44*s;for(let n of i){let r=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],i=qi(e.dir,n.dir),l=qi(e.dir,r),u=qi(n.dir,r),d=1-i*i;if(d<1e-6)continue;let f=Math.max(0,(i*u-l)/d),p=Math.max(c,Math.min(s,(u-i*l)/d)),m=[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f],h=[t[0]+n.dir[0]*p,t[1]+n.dir[1]*p,t[2]+n.dir[2]*p],g=Math.hypot(m[0]-h[0],m[1]-h[1],m[2]-h[2]);g<o&&(o=g,a=n.axis)}return a}function Ma(e,t,n){let r=n===0?[1,0,0]:n===1?[0,1,0]:[0,0,1],i=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],a=qi(e.dir,r),o=qi(e.dir,i),s=qi(r,i),c=1-a*a;return Math.abs(c)<1e-6?0:(s-a*o)/c}function Na(e,t,n,r){let i=.5*(n[0]+n[2]),a=i*Math.max(.15,Math.min(.92,r||.65)),o=n[1],s=Math.max(1e-18,Math.max(i,o)*1e-4),c=1/0,l=n=>{let r=t[0]*t[0]+t[2]*t[2];if(r<1e-10)return;let i=2*(e[0]*t[0]+e[2]*t[2]),a=e[0]*e[0]+e[2]*e[2]-n*n,l=i*i-4*r*a;if(l<0)return;let u=Math.sqrt(l);for(let n of[(-i-u)/(2*r),(-i+u)/(2*r)])if(n>s&&n<c){let r=e[1]+t[1]*n;Math.abs(r)<=o&&(c=n)}};if(l(i),l(a),Math.abs(t[1])>1e-6)for(let n of[-o,o]){let r=(n-e[1])/t[1];if(r>s&&r<c){let n=e[0]+t[0]*r,o=e[2]+t[2]*r,s=Math.hypot(n,o);s>=a&&s<=i&&(c=r)}}return c}function K(e,{pos:t,quat:n,scale:r,shape:i,innerRadiusRatio:a=.65,customMesh:o=null}){let s=Jt(n||[0,0,0,1]),c=[-s[0],-s[1],-s[2],s[3]],l=Et(c,[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]]),u=Et(c,e.dir),d=r||[.1,.1,.1],f=Math.max(Math.abs(d[0]||0),Math.abs(d[1]||0),Math.abs(d[2]||0),1e-16),p=f>=.015;if(i===`CustomMesh`&&o){let e=ze(o,l,u,`body`);return e&&Number.isFinite(e.t)?e.t:1/0}if(i===`Tube`)return Na(l,u,d,a);if(i===`Blade`){let e=Math.cos(-.45),t=Math.sin(-.45);l=[l[0]*e-l[2]*t,l[1],l[0]*t+l[2]*e],u=[u[0]*e-u[2]*t,u[1],u[0]*t+u[2]*e]}if(i===`Sphere`){let e=Math.max(p?.015:1e-16,(d[0]+d[1]+d[2])/3),t=Math.max(1e-18,e*1e-4),n=l[0]*u[0]+l[1]*u[1]+l[2]*u[2],r=l[0]*l[0]+l[1]*l[1]+l[2]*l[2]-e*e,i=n*n-r;if(i<0)return 1/0;let a=Math.sqrt(i),o=-n-a;if(o>t)return o;let s=-n+a;return s>t?s:1/0}let m=i===`Torus`?(()=>{let e=.5*(d[0]+d[2]),t=Math.max(p?.02:1e-16,e*.72),n=Math.max(p?.012:1e-16,Math.min(d[1],e*.28));return[t+n,n,t+n]})():i===`Cylinder`||i===`Cone`||i===`Gear`?[.5*(d[0]+d[2]),d[1],.5*(d[0]+d[2])]:d,h=Math.max(1e-18,f*1e-4),g=Math.max(1e6,f*1e8);for(let e=0;e<3;e+=1)if(Math.abs(u[e])<1e-6){if(Math.abs(l[e])>m[e]){h=1/0;break}}else{let t=(-m[e]-l[e])/u[e],n=(m[e]-l[e])/u[e];if(t>n){let e=t;t=n,n=e}h=Math.max(h,t),g=Math.min(g,n)}return h<=g?h:1/0}function Pa(e,t=[]){let n=-1,r=1/0;for(let i=0;i<t.length;i+=1){let a=t[i],o=K(e,{pos:a.pos,quat:Ae(a.rotDeg),scale:a.scale,shape:a.shape,innerRadiusRatio:a.innerRadiusRatio,customMesh:a.customMesh});o<r&&(r=o,n=i)}return n<0||!Number.isFinite(r)?{index:-1,dist:1/0,point:null}:{index:n,dist:r,point:[e.origin[0]+e.dir[0]*r,e.origin[1]+e.dir[1]*r,e.origin[2]+e.dir[2]*r]}}function Fa(e,t=[]){return Pa(e,t).index}function Ia(e,t,{chartScaleM:n=1}={}){if(!e||!t||!Array.isArray(t.pos))return null;let r=Number.isFinite(n)&&n>0?n:1,i=e.localPos||[0,0,0],a=[i[0]*r,i[1]*r,i[2]*r],o=Jt(t.quat||[0,0,0,1]),s=Et(o,a),c=[t.pos[0]+s[0],t.pos[1]+s[1],t.pos[2]+s[2]],l=Jt(yn(o,e.localQuat||[0,0,0,1])),u=Array.isArray(e.scaleSi)?[...e.scaleSi]:[(e.scale?.[0]||.1)*r,(e.scale?.[1]||.1)*r,(e.scale?.[2]||.1)*r];return{pos:c,quat:l,scale:u,boundRSi:Math.max(1e-16,Math.hypot(u[0],u[1],u[2])),bodyPos:[t.pos[0],t.pos[1],t.pos[2]],intactFrac:Number.isFinite(t.intactFrac)?t.intactFrac:1}}function La(e,t,n,r,i=0,a=[]){if(!e)return null;let o=Number.isInteger(e.origPartIndex)?e.origPartIndex:t,s=a[o]||e,c=s?.scale||e.scale||[0x38d7ea4c68000,0x38d7ea4c68000,0x38d7ea4c68000],l=Math.max(1e-16,(c[0]+c[1]+c[2])/3),u=Array.isArray(e.initVel)?e.initVel:[0,0,0],d=Number.isFinite(i)?i:0;if(Array.isArray(n)&&n.length===1&&r){let n=Array.isArray(r.liveCorePosSiM)&&r.liveCorePosSiM.length>=3&&Number.isFinite(r.liveCorePosSiM[0])&&Number.isFinite(r.liveCorePosSiM[1])&&Number.isFinite(r.liveCorePosSiM[2]),i=Array.isArray(r.liveComSiM)&&r.liveComSiM.length>=3&&Number.isFinite(r.liveComSiM[0])&&Number.isFinite(r.liveComSiM[1])&&Number.isFinite(r.liveComSiM[2]);return{pos:n?[...r.liveCorePosSiM]:i?[...r.liveComSiM]:[(r.hydroOriginM?.[0]??e.pos?.[0]??0)+(u[0]||0)*d,(r.hydroOriginM?.[1]??e.pos?.[1]??0)+(u[1]||0)*d,(r.hydroOriginM?.[2]??e.pos?.[2]??0)+(u[2]||0)*d],boundRSi:Number.isFinite(r.liveRadiusM)&&r.liveRadiusM>0?Math.max(1e-16,r.liveRadiusM):l,initRSi:l,partIdx:o,name:s?.name||e.name||`Cloud ${t+1}`}}let f=Array.isArray(r?.liveComSiM)&&Array.isArray(r?.hydroOriginM)?[r.liveComSiM[0]-r.hydroOriginM[0]||0,r.liveComSiM[1]-r.hydroOriginM[1]||0,r.liveComSiM[2]-r.hydroOriginM[2]||0]:[0,0,0],p=Array.isArray(e.pos)?e.pos:[0,0,0];return{pos:[p[0]+f[0]+(u[0]||0)*d,p[1]+f[1]+(u[1]||0)*d,p[2]+f[2]+(u[2]||0)*d],boundRSi:l,initRSi:l,partIdx:o,name:s?.name||e.name||`Cloud ${t+1}`}}function Ra(e,{compiled:t,telemetry:n,parts:r=[],viewportH:i=720,minPickPx:a=22}={}){if(!e||!t)return null;let o=Number.isFinite(t.scaleChart?.chartScaleM)&&t.scaleChart.chartScaleM>0?t.scaleChart.chartScaleM:1,s=Array.isArray(n?.bodies)?n.bodies:[],c=Array.isArray(t.subPrims)?t.subPrims:[],l=Math.tan(.72*.5),u=Math.max(160,Number(i)||720),d=Math.max(4,Number(a)||22),f=u*.5/l,p=null,m=1/0,h=null,g=1/0,_=1/0,v=t=>{let n=t.pos[0]-e.origin[0],r=t.pos[1]-e.origin[1],i=t.pos[2]-e.origin[2],a=n*e.dir[0]+r*e.dir[1]+i*e.dir[2];if(!(a>Math.max(1e-18,t.boundRSi*.15)))return;let o=n-e.dir[0]*a,s=r-e.dir[1]*a,c=i-e.dir[2]*a,l=Math.hypot(o,s,c)/a*f;l<=d&&(l<g-1.5||Math.abs(l-g)<=1.5&&a<_)&&(g=l,_=a,h={...t,dist:a,point:[e.origin[0]+e.dir[0]*a,e.origin[1]+e.dir[1]*a,e.origin[2]+e.dir[2]*a]})};for(let t=0;t<c.length;t+=1){let n=c[t],i=s[n.bodyIdx];if(!i||Number.isFinite(i.intactFrac)&&i.intactFrac<.05)continue;let a=Ia(n,i,{chartScaleM:o});if(!a)continue;let l=Number.isInteger(n.origPartIndex)?n.origPartIndex:n.partIndex,u=r[l]||null,d={kind:`sub`,partIdx:l,bodyIdx:n.bodyIdx,subIdx:t,hydroIdx:-1,pos:a.pos,bodyPos:a.bodyPos,boundRSi:a.boundRSi,name:u?.name||n.partId||`Part ${l+1}`},f=K(e,{pos:a.pos,quat:a.quat,scale:a.scale,shape:u?.shape||`Box`,innerRadiusRatio:u?.innerRadiusRatio??n.innerRatio??.65,customMesh:u?.customMesh||null});f<m?(m=f,p={...d,dist:f,point:[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f]}):v(d)}let y=Array.isArray(t.selfGravitatingHydroParts)?t.selfGravitatingHydroParts:[],b=n?.stellarHydro||null,x=Number.isFinite(n?.simTimeS)?n.simTimeS:0;for(let t=0;t<y.length;t+=1){let n=y[t],i=La(n,t,y,b,x,r);if(!i)continue;let a={kind:`hydro`,partIdx:i.partIdx,bodyIdx:-1,subIdx:c.length+t,hydroIdx:t,pos:i.pos,bodyPos:[...i.pos],boundRSi:i.boundRSi,name:i.name},o=[e.origin[0]-i.pos[0],e.origin[1]-i.pos[1],e.origin[2]-i.pos[2]],s=o[0]*e.dir[0]+o[1]*e.dir[1]+o[2]*e.dir[2],l=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-i.boundRSi*i.boundRSi,u=s*s-l,d=Math.max(1e-18,i.boundRSi*1e-4),f=u>=0?-s-Math.sqrt(u):1/0;f>d&&f<m?(m=f,p={...a,dist:f,point:[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f]}):v(a)}let S=Array.isArray(t.icfHydroParts)?t.icfHydroParts:[],C=n?.icfHydro||null;for(let t=0;t<S.length;t+=1){let n=S[t],i=Number.isInteger(n.origPartIndex)?n.origPartIndex:-1,a=S.length===1&&Array.isArray(C?.liveComSiM)?[...C.liveComSiM]:[...n.pos],o=Math.max(1e-6,S.length===1&&Number.isFinite(C?.liveRadiusM)?C.liveRadiusM:n.boundRSi),s=i>=0?r[i]:null,l={kind:`icf`,partIdx:i,bodyIdx:-1,subIdx:c.length+y.length+t,icfIdx:t,pos:a,bodyPos:[...a],boundRSi:o,name:s?.name||n.name||`ICF Target`},u=[e.origin[0]-a[0],e.origin[1]-a[1],e.origin[2]-a[2]],d=u[0]*e.dir[0]+u[1]*e.dir[1]+u[2]*e.dir[2],f=u[0]*u[0]+u[1]*u[1]+u[2]*u[2]-o*o,h=d*d-f,g=Math.max(1e-18,o*1e-4),_=h>=0?-d-Math.sqrt(h):1/0;_>g&&_<m?(m=_,p={...l,dist:_,point:[e.origin[0]+e.dir[0]*_,e.origin[1]+e.dir[1]*_,e.origin[2]+e.dir[2]*_]}):v(l)}return p||h}function za(e,t,n,{prevDesiredTarget:r=null,smoothVel:i=null,timeConstantS:a=.085,velTimeConstantS:o=.075,minY:s=null,maxAbsCoord:c=1e26}={}){let l=Math.max(.001,Math.min(.1,Number.isFinite(n)?n:1/60)),u=Math.max(.015,Number(a)||.085),d=Math.max(.015,Number(o)||.075),f=1-Math.exp(-l/u),p=1-Math.exp(-l/d),m=[Number.isFinite(e?.[0])?e[0]:0,Number.isFinite(e?.[1])?e[1]:0,Number.isFinite(e?.[2])?e[2]:0],h=[Number.isFinite(t?.[0])?t[0]:m[0],Number.isFinite(t?.[1])?t[1]:m[1],Number.isFinite(t?.[2])?t[2]:m[2]],g=[Number.isFinite(i?.[0])?i[0]:0,Number.isFinite(i?.[1])?i[1]:0,Number.isFinite(i?.[2])?i[2]:0];if(Array.isArray(r)&&r.length>=3)for(let e=0;e<3;e+=1){let t=(h[e]-r[e])/l;Number.isFinite(t)&&(g[e]+=(t-g[e])*p)}else g[0]*=1-p,g[1]*=1-p,g[2]*=1-p;let _=[0,0,0];for(let e=0;e<3;e+=1){let t=m[e]+g[e]*l,n=t+(h[e]-t)*f;Number.isFinite(n)||(n=h[e]),n=Math.max(-c,Math.min(c,n)),_[e]=n}return s!==null&&Number.isFinite(s)&&(_[1]=Math.max(s,_[1])),{target:_,smoothVel:g}}var q=50;function J(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Ba(e){return e.map(e=>({...e,pos:[...e.pos],rotDeg:[...e.rotDeg],scale:[...e.scale],initVel:[...e.initVel],initAngVel:[...e.initAngVel],magnetizationT:[...e.magnetizationT],customMesh:e.customMesh?ht(e.customMesh):null}))}function Va(e,t){let n=Et(Ae(e.rotDeg),t);return[e.pos[0]+n[0],e.pos[1]+n[1],e.pos[2]+n[2]]}function Ha(e,t){let n=Ae(e.rotDeg),r=ln(n);return{ro:Et(r,[t.origin[0]-e.pos[0],t.origin[1]-e.pos[1],t.origin[2]-e.pos[2]]),rd:Et(r,t.dir),q:n,invQ:r}}function Ua({viewportEl:e,getParts:t,setParts:n,getSelectedIdx:r,getMultiSelectedIndices:i,selectPartIndex:a,addCustomMeshPart:o,markAssemblyMutated:s,showToast:c,isBuildMode:l,signal:u}){let d=`body`,f=`move`,p=!1,m=!1,h=.22,g=`bell`,_=!1,v=[],y=null,b=null,x=null,S=null,C=null,w=[],T=[],E=J(`div`,{id:`wings-ctx-menu`,className:`wings-ctx-menu hidden`,role:`menu`,"aria-label":`Wings3D Context Commands`});e.appendChild(E);let D=J(`div`,{id:`wings-modal-hud`,className:`wings-modal-hud hidden`,role:`status`}),O=J(`span`,{className:`wings-modal-label`}),k=J(`span`,{className:`wings-modal-val`}),A=J(`input`,{id:`wings-modal-num`,className:`wings-modal-num hidden`,type:`number`,step:`0.01`,"aria-label":`Exact numeric parameter`}),j=typeof window<`u`&&typeof window.matchMedia==`function`?window.matchMedia(`(pointer: coarse)`).matches:!1,M=J(`span`,{className:`wings-modal-hint`},j?`Drag canvas or tap Exact #`:`LMB confirm · RMB/Esc cancel · Tab exact`),ee=J(`button`,{id:`btn-wings-modal-exact`,className:`btn wings-mini-btn`,type:`button`,title:`Type exact numeric value (Tab)`},`Exact #`),te=J(`button`,{className:`btn primary wings-mini-btn`,type:`button`},`Apply`),N=J(`button`,{className:`btn wings-mini-btn`,type:`button`},`Cancel`);D.append(O,k,A,ee,te,N,M),(e.querySelector?.(`.viewport-overlay-grid`)||e).appendChild(D);let ne=document.getElementById(`wings-toolbar`),re=ne?Array.from(ne.querySelectorAll(`[data-wings-mode]`)):[],P=ne?Array.from(ne.querySelectorAll(`[data-wings-gizmo]`)):[],ie=document.getElementById(`btn-wings-wire`),ae=document.getElementById(`btn-wings-magnet`),F=document.getElementById(`btn-wings-tweak`),oe=document.getElementById(`btn-wings-undo`),se=document.getElementById(`btn-wings-redo`),I=document.getElementById(`btn-wings-actions`),ce=document.getElementById(`btn-wings-convert`),le=document.getElementById(`sel-wings-prim`),ue=document.getElementById(`btn-add-wings-prim`),de=document.getElementById(`wings-sel-status`);if(le){le.replaceChildren();for(let e of it)le.appendChild(J(`option`,{value:e},e))}function L(){let e=t(),n=r();return n>=0&&n<e.length?e[n]:null}function fe(e=L(),{silent:t=!1}={}){return e?e.shape===`CustomMesh`&&e.customMesh?e.customMesh:(me(`Convert ${e.shape} to Editable Mesh`),e.customMesh=Me(e),e.shape=`CustomMesh`,s({refreshInspector:!0,refreshList:!0}),t||c(`Converted ${e.name} to editable Wings3D mesh.`),e.customMesh):null}function me(e=`Edit`){let n=t();w.push({label:e,parts:Ba(n),selectedIdx:r(),selMode:d,subSelection:[...v]}),w.length>q&&w.shift(),T.length=0,xe()}function ge(e){n(Ba(e.parts)),d=e.selMode||`body`,v=[...e.subSelection||[]],e.selectedIdx>=0&&e.selectedIdx<e.parts.length&&a(e.selectedIdx,{multi:!1}),s({refreshInspector:!0,refreshList:!0}),xe()}function _e(){if(C&&Fe(),w.length===0)return c(`Nothing to undo.`),!1;let e=t();T.push({label:`Redo`,parts:Ba(e),selectedIdx:r(),selMode:d,subSelection:[...v]});let n=w.pop();return ge(n),c(`Undo: ${n.label}`),!0}function ye(){if(C&&Fe(),T.length===0)return c(`Nothing to redo.`),!1;let e=t();return w.push({label:`Undo`,parts:Ba(e),selectedIdx:r(),selMode:d,subSelection:[...v]}),ge(T.pop()),c(`Redo applied.`),!0}function xe(){ne&&ne.classList.toggle(`hidden`,!l());for(let e of re){let t=e.dataset.wingsMode===d;e.classList.toggle(`active`,t),e.setAttribute(`aria-pressed`,t?`true`:`false`)}for(let e of P){let t=e.dataset.wingsGizmo===f;e.classList.toggle(`active`,t),e.setAttribute(`aria-pressed`,t?`true`:`false`)}if(ie?.classList.toggle(`active`,p),ie?.setAttribute(`aria-pressed`,p?`true`:`false`),ae?.classList.toggle(`active`,m),ae?.setAttribute(`aria-pressed`,m?`true`:`false`),F?.classList.toggle(`active`,_),F?.setAttribute(`aria-pressed`,_?`true`:`false`),oe&&(oe.disabled=w.length===0),se&&(se.disabled=T.length===0),de){let e=L();if(!e)de.textContent=j?`No part · Actions ▾`:`No part selected · RMB menu`;else if(e.shape===`CustomMesh`&&e.customMesh){let t=Ln(e.customMesh),n=d===`body`?1:v.length,r=e.customMesh.virtualMirrorPlane?` · Mirror`:``;de.textContent=`${d.toUpperCase()} (${n}) · V:${t.V} E:${t.E} F:${t.F} χ:${t.eulerChi}${r}`}else de.textContent=`${e.shape} · Switch to F/E/V to sculpt`}}function Se(e){if(![`body`,`face`,`edge`,`vertex`].includes(e))return;C&&Ne();let t=L();if(e!==`body`&&t){let n=fe(t,{silent:!1});n&&(v=qt(n,d,e,v))}else e===`body`&&(v=t?[0]:[]);d=e,y=null,xe()}function we(e){[`move`,`rotate`,`scale`].includes(e)&&(f=e,xe())}function Ee(){E.classList.add(`hidden`),E.replaceChildren()}function De(){if(!C){D.classList.add(`hidden`);return}D.classList.remove(`hidden`),O.textContent=`${C.label}:`,k.textContent=C.unit===`°`?`${(C.currentVal*180/Math.PI).toFixed(1)}°`:C.unit===`x`?`${(1+C.currentVal).toFixed(3)}x`:`${C.currentVal.toFixed(3)} ${C.unit}`,A.classList.toggle(`hidden`,!C.numericOpen)}function Oe(e){if(!C)return;let t=L();if(!t||!t.customMesh){Fe();return}C.currentVal=e;let n=C.applyFn(C.baseMesh,C.baseSel,e);n&&n.mesh&&(t.customMesh=n.mesh,v=n.selection?[...n.selection]:[...C.baseSel],n.mode&&(d=n.mode),s({refreshInspector:!0,refreshList:!1})),De(),xe()}function z({label:e,unit:t=`m`,scalePerPx:n=.0025,initialVal:r=.05,clientX:i=0,clientY:a=0,applyFn:o}){let s=L();if(!s)return;let c=fe(s,{silent:!0});if(!c)return;C&&Ne(),Ee();let l=ht(c),u=[...v];me(e),C={label:e,unit:t,scalePerPx:n,initialVal:r,currentVal:r,baseMesh:l,baseSel:u,applyFn:o,startX:i,startY:a,numericOpen:!1},Oe(r)}function Ne(){if(!C)return;let e=C.label;C=null,D.classList.add(`hidden`),s({refreshInspector:!0,refreshList:!0}),xe(),c(`Applied ${e}.`)}function Fe(){if(!C)return;let e=L();e&&(e.customMesh=ht(C.baseMesh),v=[...C.baseSel]),w.length>0&&w.pop(),C=null,D.classList.add(`hidden`),s({refreshInspector:!0,refreshList:!0}),xe(),c(`Cancelled operation.`)}function Ie(){C&&(C.numericOpen=!0,A.value=C.unit===`°`?(C.currentVal*180/Math.PI).toFixed(2):C.currentVal.toFixed(4),De(),A.focus(),A.select())}ee.addEventListener(`click`,()=>Ie(),{signal:u}),te.addEventListener(`click`,()=>Ne(),{signal:u}),N.addEventListener(`click`,()=>Fe(),{signal:u}),A.addEventListener(`input`,()=>{if(!C)return;let e=Number(A.value);Number.isFinite(e)&&Oe(C.unit===`°`?e*Math.PI/180:e)},{signal:u}),A.addEventListener(`keydown`,e=>{e.key===`Enter`?(e.preventDefault(),Ne()):e.key===`Escape`&&(e.preventDefault(),Fe())},{signal:u});function Re(e,t){let n=L();if(!n){c(`Select a part first.`);return}let r=fe(n,{silent:!0});if(!r)return;Ee(),me(e);let i=t(r,v);i&&i.mesh?(n.customMesh=i.mesh,i.mode&&(d=i.mode),Array.isArray(i.selection)&&(v=[...i.selection]),s({refreshInspector:!0,refreshList:!0}),xe(),c(i.description||e)):w.pop()}function Be(){return m?{enabled:!0,radius:h,profile:g}:null}function He(e,t){let n=L(),r=!!(n&&n.shape===`CustomMesh`&&n.customMesh),i=(n,r,i,a,o)=>[{label:`Normal`,run:()=>z({label:`${n} Normal`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`normal`)})},{label:`X Axis`,run:()=>z({label:`${n} X`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`x`)})},{label:`Y Axis`,run:()=>z({label:`${n} Y`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`y`)})},{label:`Z Axis`,run:()=>z({label:`${n} Z`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`z`)})}],a=()=>[{label:`Move ▸`,sub:i(`Move`,`m`,.0025,.04,e=>(t,n,r)=>R(t,{mode:d,selection:n,op:`move`,axis:e,amount:r,magnet:Be()}))},{label:`Rotate ▸`,sub:i(`Rotate`,`°`,.012,Math.PI/12,e=>(t,n,r)=>R(t,{mode:d,selection:n,op:`rotate`,axis:e,amount:r,magnet:Be()}))},{label:`Scale ▸`,sub:[{label:`Uniform`,run:()=>z({label:`Scale Uniform`,unit:`x`,scalePerPx:.005,initialVal:.15,clientX:e,clientY:t,applyFn:(e,t,n)=>R(e,{mode:d,selection:t,op:`scale`,axis:`uniform`,amount:n,magnet:Be()})})},{label:`Radial (Normal)`,run:()=>z({label:`Scale Radial`,unit:`x`,scalePerPx:.005,initialVal:.15,clientX:e,clientY:t,applyFn:(e,t,n)=>R(e,{mode:d,selection:t,op:`scale_radial`,axis:`normal`,amount:n,magnet:Be()})})},...i(`Scale`,`x`,.005,.15,e=>(t,n,r)=>R(t,{mode:d,selection:n,op:`scale`,axis:e,amount:r,magnet:Be()}))]}],s=()=>({label:`Select ▸`,sub:[{label:`Grow (+)`,run:()=>{r&&(v=Qt(n.customMesh,d,v),xe())}},{label:`Shrink (-)`,run:()=>{r&&(v=Qe(n.customMesh,d,v),xe())}},{label:`Invert (Ctrl+I)`,run:()=>{r&&(v=he(n.customMesh,d,v),xe())}},{label:`Similar`,run:()=>{r&&(v=qe(n.customMesh,d,v),xe())}},{sep:!0},{label:`Convert → Vertices (V)`,run:()=>Se(`vertex`)},{label:`Convert → Edges (E)`,run:()=>Se(`edge`)},{label:`Convert → Faces (F)`,run:()=>Se(`face`)},{label:`Convert → Body (B)`,run:()=>Se(`body`)}]});if(!n||d===`body`){let i=it.map(e=>({label:e,run:()=>{Ee(),me(`Add ${e}`),o(e,V(e,{sx:.16,sy:.16,sz:.16})),xe()}})),s=[{header:n?`BODY: ${n.name}`:`WORKSHOP SCENE`},{label:`Add Wings3D Primitive ▸`,sub:i}];return n&&(r||s.push({label:`Convert to Editable Mesh`,run:()=>{Ee(),fe(n),xe()}}),s.push({sep:!0},...a(),{sep:!0},{label:`Smooth (Catmull-Clark) (S)`,run:()=>Re(`Catmull-Clark Smooth`,e=>cn(e,1))},{label:`Hollow / Shell`,run:()=>z({label:`Hollow Thickness`,unit:`m`,scalePerPx:5e-4,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>pe(e,Math.max(.005,n))})},{label:`Flip / Mirror ▸`,sub:[`X`,`Y`,`Z`].map(e=>({label:`Mirror ${e}`,run:()=>Re(`Mirror ${e}`,t=>xt(t,e))}))},{label:`Freeze Virtual Mirror`,run:()=>Re(`Freeze Virtual Mirror`,e=>tt(e))},{sep:!0},{label:`Combine Multi-Selected`,run:()=>Ue()},{label:`Separate Disconnected Shells`,run:()=>Ge()},{label:`Auto-Smooth (45°)`,run:()=>Re(`Auto-Smooth`,e=>Le(e,45))},{label:`Put On Ground`,run:()=>Ke()},{label:`Center Local Origin`,run:()=>Je()})),s}return d===`face`?[{header:`FACE (${v.length} selected)`},{label:`Extrude (X) ▸`,sub:i(`Extrude`,`m`,.0025,.08,e=>(t,n,r)=>Mn(t,n,r,e))},{label:`Extrude Region ▸`,sub:i(`Extrude Region`,`m`,.0025,.08,e=>(t,n,r)=>ot(t,n,r,e))},{label:`Inset (I)`,run:()=>z({label:`Inset`,unit:`frac`,scalePerPx:.003,initialVal:.28,clientX:e,clientY:t,applyFn:(e,t,n)=>An(e,t,n,!0)})},{label:`Inset Region`,run:()=>z({label:`Inset Region`,unit:`frac`,scalePerPx:.003,initialVal:.25,clientX:e,clientY:t,applyFn:(e,t,n)=>An(e,t,n,!1)})},{label:`Bevel (K)`,run:()=>z({label:`Face Bevel`,unit:`m`,scalePerPx:.001,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>Vt(e,t,n)})},{label:`Intrude (Hollow Shell)`,run:()=>z({label:`Intrude Wall`,unit:`m`,scalePerPx:5e-4,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>lt(e,t,Math.max(.005,n))})},{label:`Bridge (2 Faces) (J)`,run:()=>Re(`Bridge Faces`,(e,t)=>St(e,t))},{label:`Bump`,run:()=>z({label:`Bump`,unit:`m`,scalePerPx:.002,initialVal:.05,clientX:e,clientY:t,applyFn:(e,t,n)=>On(e,t,n)})},{label:`Lift (Hinge)`,run:()=>z({label:`Lift Angle`,unit:`°`,scalePerPx:.012,initialVal:Math.PI/6,clientX:e,clientY:t,applyFn:(e,t,n)=>Te(e,t,null,n)})},{label:`Flatten ▸`,sub:[`Normal`,`X`,`Y`,`Z`].map(e=>({label:e,run:()=>Re(`Flatten ${e}`,(t,n)=>be(t,n,e.toLowerCase()))}))},{sep:!0},...a(),{sep:!0},{label:`Tessellate ▸`,sub:[{label:`Triangulate`,run:()=>Re(`Triangulate`,(e,t)=>B(e,t,`tri`))},{label:`Quadrangulate`,run:()=>Re(`Quadrangulate`,(e,t)=>B(e,t,`quad`))}]},{label:`Mirror Across Face`,run:()=>Re(`Mirror Face`,(e,t)=>Ce(e,t))},{label:`Virtual Mirror on Face`,run:()=>Re(`Virtual Mirror`,(e,t)=>vn(e,t[0]??0))},{label:`Dissolve`,run:()=>Re(`Face Dissolve`,(e,t)=>Ot(e,t))},{label:`Collapse`,run:()=>Re(`Face Collapse`,(e,t)=>Pn(e,t))},{sep:!0},s()]:d===`edge`?[{header:`EDGE (${v.length} selected)`},...a(),{sep:!0},{label:`Slide`,run:()=>z({label:`Edge Slide`,unit:`frac`,scalePerPx:.004,initialVal:.2,clientX:e,clientY:t,applyFn:(e,t,n)=>an(e,t,n)})},{label:`Bevel (K)`,run:()=>z({label:`Edge Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>Tt(e,t,Math.max(.003,n))})},{label:`Cut ▸`,sub:[2,3,4,5,6].map(e=>({label:`Cut into ${e}`,run:()=>Re(`Edge Cut (${e})`,(t,n)=>tn(t,n,e))}))},{label:`Connect (C)`,run:()=>Re(`Edge Connect`,(e,t)=>At(e,t,.5))},{label:`Loop Cut`,run:()=>z({label:`Loop Cut`,unit:`frac`,scalePerPx:.003,initialVal:.5,clientX:e,clientY:t,applyFn:(e,t,n)=>Nt(e,t,n)})},{sep:!0},{label:`Edge Loop (L)`,run:()=>{r&&(v=Yt(n.customMesh,v),Ee(),xe())}},{label:`Edge Ring (G)`,run:()=>{r&&(v=We(n.customMesh,v),Ee(),xe())}},{label:`Circularise`,run:()=>Re(`Circularise`,(e,t)=>dn(e,t,1))},{label:`Turn Diagonal`,run:()=>Re(`Edge Turn`,(e,t)=>Wt(e,t))},{label:`Hardness / Crease ▸`,sub:[{label:`Mark Hard`,run:()=>Re(`Hard Edge`,(e,t)=>pn(e,t,!0))},{label:`Mark Soft`,run:()=>Re(`Soft Edge`,(e,t)=>pn(e,t,!1))},{label:`Crease 1.0 (Sharp)`,run:()=>Re(`Crease 1.0`,(e,t)=>Rt(e,t,1))},{label:`Crease 0.5 (Semi)`,run:()=>Re(`Crease 0.5`,(e,t)=>Rt(e,t,.5))},{label:`Clear Crease`,run:()=>Re(`Clear Crease`,(e,t)=>Rt(e,t,0))}]},{label:`Dissolve (Backspace)`,run:()=>Re(`Edge Dissolve`,(e,t)=>En(e,t))},{label:`Collapse`,run:()=>Re(`Edge Collapse`,(e,t)=>xn(e,t))},{sep:!0},s()]:[{header:`VERTEX (${v.length} selected)`},...a(),{sep:!0},{label:`Bevel (K)`,run:()=>z({label:`Vertex Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>Pe(e,t,Math.max(.003,n))})},{label:`Connect (C)`,run:()=>Re(`Vertex Connect`,(e,t)=>Ve(e,t))},{label:`Weld Selected`,run:()=>Re(`Vertex Weld`,(e,t)=>je(e,t,1/0))},{label:`Inflate`,run:()=>z({label:`Inflate`,unit:`m`,scalePerPx:.001,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>ve(e,t,n)})},{label:`Tighten (Smooth)`,run:()=>z({label:`Tighten`,unit:`frac`,scalePerPx:.004,initialVal:.4,clientX:e,clientY:t,applyFn:(e,t,n)=>mt(e,t,n)})},{label:`Flatten ▸`,sub:[`Normal`,`X`,`Y`,`Z`].map(e=>({label:e,run:()=>Re(`Flatten ${e}`,(t,n)=>In(t,n,e.toLowerCase()))}))},{label:`Dissolve (Backspace)`,run:()=>Re(`Vertex Dissolve`,(e,t)=>rt(e,t))},{sep:!0},s()]}function Ue(){Ee();let e=t(),n=i();if(n.length<2){c(`Shift-click 2+ parts in the Parts list to Combine.`);return}me(`Combine Parts`);let r=e[n[0]],o=ln(Ae(r.rotDeg)),l=[];for(let t of n){let n=e[t],i=Me(n),a=Ae(n.rotDeg),s=ht(i);s.verts=s.verts.map(e=>{let t=Et(a,e);return Et(o,[n.pos[0]+t[0]-r.pos[0],n.pos[1]+t[1]-r.pos[1],n.pos[2]+t[2]-r.pos[2]])}),l.push(s)}r.shape=`CustomMesh`,r.customMesh=vt(l).mesh;let u=n.slice(1).sort((e,t)=>t-e);for(let t of u)e.splice(t,1);a(Math.min(n[0],e.length-1),{multi:!1}),s({refreshInspector:!0,refreshList:!0}),c(`Combined ${n.length} parts into one CustomMesh.`)}function Ge(){Ee();let e=L();if(!e||e.shape!==`CustomMesh`||!e.customMesh){c(`Select a CustomMesh with multiple shells.`);return}let t=Cn(e.customMesh);if(t.meshes.length<=1){c(`Mesh is a single connected shell.`);return}me(`Separate Shells`),e.customMesh=t.meshes[0];for(let n=1;n<t.meshes.length;n+=1)o(`${e.name} Shell ${n+1}`,t.meshes[n],{material:e.material,isotope:e.isotope,pos:[...e.pos],rotDeg:[...e.rotDeg]});s({refreshInspector:!0,refreshList:!0}),c(`Separated into ${t.meshes.length} shells.`)}function Ke(){Ee();let e=L();if(e){if(me(`Put On Ground`),e.shape===`CustomMesh`&&e.customMesh){let t=Ae(e.rotDeg),n=1/0;for(let r of e.customMesh.verts){let i=Et(t,r);e.pos[1]+i[1]<n&&(n=e.pos[1]+i[1])}Number.isFinite(n)&&(e.pos[1]=Math.max(.02,Number((e.pos[1]-n).toFixed(4))))}else{let{deltaY:t}=Ft(Me(e));e.pos[1]=Math.max(.02,Number(t.toFixed(4)))}s({refreshInspector:!0,refreshList:!1}),c(`Placed on ground (y = 0).`)}}function Je(){Ee();let e=L();if(!e)return;let t=fe(e,{silent:!0});if(!t)return;me(`Center Origin`);let n=yt(t),r=Et(Ae(e.rotDeg),n.offset);e.customMesh=n.mesh,e.pos=[Number((e.pos[0]+r[0]).toFixed(4)),Math.max(.02,Number((e.pos[1]+r[1]).toFixed(4))),Number((e.pos[2]+r[2]).toFixed(4))],s({refreshInspector:!0,refreshList:!1}),c(`Centered mesh origin to exact COM.`)}function Ye(e,t){e.replaceChildren();for(let n of t){if(n.sep){e.appendChild(J(`div`,{className:`wings-ctx-sep`,role:`separator`}));continue}if(n.header){e.appendChild(J(`div`,{className:`wings-ctx-hdr`},n.header));continue}if(Array.isArray(n.sub)){let t=J(`div`,{className:`wings-ctx-subwrap`}),r=J(`button`,{className:`wings-ctx-item has-sub`,type:`button`,role:`menuitem`},n.label),i=J(`div`,{className:`wings-ctx-submenu`});Ye(i,n.sub),r.addEventListener(`click`,e=>{e.stopPropagation(),t.classList.toggle(`open`)},{signal:u}),t.append(r,i),e.appendChild(t)}else{let t=J(`button`,{className:`wings-ctx-item`,type:`button`,role:`menuitem`},n.label);t.addEventListener(`click`,e=>{e.stopPropagation(),Ee(),n.run?.()},{signal:u}),e.appendChild(t)}}}function Xe(t,n,{anchorBottom:r=!1}={}){if(!l())return;if(C){Fe();return}Ye(E,He(t,n)),E.classList.remove(`hidden`);let i=e.getBoundingClientRect(),a=Math.min(220,i.width-16),o=Math.min(380,i.height-16),s=Math.min(o,E.scrollHeight||o),c=Math.max(8,Math.min(i.width-a-8,t-i.left)),u=r?n-i.top-s:n-i.top,d=Math.max(8,Math.min(i.height-s-8,u));E.style.left=`${c}px`,E.style.top=`${d}px`}function Ze(e,{shiftKey:t=!1}={}){let n=L();if(!n||d===`body`)return!1;let r=n.shape===`CustomMesh`&&n.customMesh?n.customMesh:null;if(!r)return!1;let{ro:i,rd:a}=Ha(n,e),o=ze(r,i,a,d,.035);if(!o)return t||(v=[]),xe(),!1;let s=d===`face`?o.faceIdx:d===`edge`?o.edgeKey:o.vertIdx;if(t){let e=v.indexOf(s);e>=0?v.splice(e,1):v.push(s)}else v=[s];return xe(),!0}function $e(e){if(!l()||d===`body`||C)return y=null,null;let t=L();if(!t||t.shape!==`CustomMesh`||!t.customMesh)return y=null,null;let{ro:n,rd:r}=Ha(t,e);return y=ze(t.customMesh,n,r,d,.048),y}function et(e,t=.16){if(!l()||d===`body`||C||!Array.isArray(e))return y=null,null;let n=L();if(!n||n.shape!==`CustomMesh`||!n.customMesh)return y=null,null;let r=Et(ln(Ae(n.rotDeg)),[e[0]-n.pos[0],e[1]-n.pos[1],e[2]-n.pos[2]]);return y=ke(n.customMesh,r,d,t),y}function nt(e,t=.16,{shiftKey:n=!1}={}){let r=et(e,t);if(!r)return!1;let i=d===`face`?r.faceIdx:d===`edge`?r.edgeKey:r.vertIdx;if(n){let e=v.indexOf(i);e>=0?v.splice(e,1):v.push(i)}else v.includes(i)||(v=[i]);return xe(),!0}function at(){let e=L();if(!e||e.shape!==`CustomMesh`||!e.customMesh)return null;let t=Ln(e.customMesh),n=Ae(e.rotDeg),r=new Set,i=[0,0,0];if(d===`face`)for(let e of v){let n=t.faces[e];if(!n)continue;for(let e of n)r.add(e);let a=t.faceNormals[e];i[0]+=a[0],i[1]+=a[1],i[2]+=a[2]}else if(d===`edge`)for(let e of v){let n=t.edgeMap.get(e);if(n){if(r.add(n.v0),r.add(n.v1),n.f0>=0){let e=t.faceNormals[n.f0];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}if(n.f1>=0){let e=t.faceNormals[n.f1];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}}}else if(d===`vertex`){for(let e of v)if(!(e<0||e>=t.verts.length)){r.add(e);for(let n of t.vertFaces[e]){let e=t.faceNormals[n];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}}}if(r.size===0)return null;let a=0,o=0,s=0;for(let n of r){let r=Va(e,t.verts[n]);a+=r[0],o+=r[1],s+=r[2]}let c=1/r.size,l=Math.hypot(i[0],i[1],i[2]),u=l>1e-6?[i[0]/l,i[1]/l,i[2]/l]:[0,1,0],f=Et(n,u);return{center:[a*c,o*c,s*c],normal:f,normalLocal:u}}function st(e,t){if(!C||C.numericOpen)return!1;let n=e-C.startX-(t-C.startY)*.35;return Oe(C.initialVal+n*C.scalePerPx),!0}function ct(){if(!l())return null;let e=L();if(!e)return null;let t=e.shape===`CustomMesh`&&e.customMesh?e.customMesh:null;if(!t&&!p)return null;let n=[],r=[],i=(e,t,r,i,a,o)=>{n.push(e[0],e[1],e[2],r,i,a,o,t[0],t[1],t[2],r,i,a,o)},a=(e,t,n,i,a,o,s)=>{r.push(e[0],e[1],e[2],i,a,o,s,t[0],t[1],t[2],i,a,o,s,n[0],n[1],n[2],i,a,o,s)};if(t){let n=Ln(t),r=n.verts.map(t=>Va(e,t)),o=new Set(t.hardEdges||[]);if(p||d!==`body`)for(let e=0;e<n.edges.length;e+=1){let t=n.edges[e],a=o.has(t.key),s=r[t.v0],c=r[t.v1];a?i(s,c,.28,.85,1,.85):i(s,c,.65,.78,.85,.35)}let s=(t,o,s)=>{if(t<0||t>=n.faces.length)return;let c=Et(Ae(e.rotDeg),n.faceNormals[t]),l=.0024,u=n.faces[t],d=gn(n.verts,u);for(let[e,t,n]of d)a([r[e][0]+c[0]*l,r[e][1]+c[1]*l,r[e][2]+c[2]*l],[r[t][0]+c[0]*l,r[t][1]+c[1]*l,r[t][2]+c[2]*l],[r[n][0]+c[0]*l,r[n][1]+c[1]*l,r[n][2]+c[2]*l],o[0],o[1],o[2],o[3]);if(s){let e=.0032;for(let t=0;t<u.length;t+=1){let n=r[u[t]],a=r[u[(t+1)%u.length]];i([n[0]+c[0]*e,n[1]+c[1]*e,n[2]+c[2]*e],[a[0]+c[0]*e,a[1]+c[1]*e,a[2]+c[2]*e],s[0],s[1],s[2],s[3])}}};if(d===`face`){for(let e of v)s(e,[1,.56,.1,.56],[1,.88,.28,1]);y&&y.mode===`face`&&!v.includes(y.faceIdx)&&s(y.faceIdx,[.22,.98,.78,.44],[.45,1,.9,1])}let c=(e,t,n,r=.0022)=>{i(e,t,n[0],n[1],n[2],n[3]);for(let a of[[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r]])i([e[0]+a[0],e[1]+a[1],e[2]+a[2]],[t[0]+a[0],t[1]+a[1],t[2]+a[2]],n[0],n[1],n[2],n[3]*.85)};if(d===`edge`){for(let e of v){let t=n.edgeMap.get(e);t&&c(r[t.v0],r[t.v1],[1,.66,.1,1],.0026)}if(y&&y.mode===`edge`&&!v.includes(y.edgeKey)){let e=n.edgeMap.get(y.edgeKey);e&&c(r[e.v0],r[e.v1],[.25,.98,.8,1],.0022)}}if(d===`vertex`){let e=new Set(v),t=(e,t,n,r=0)=>{let o=[e[0]+t,e[1],e[2]],s=[e[0]-t,e[1],e[2]],c=[e[0],e[1]+t,e[2]],l=[e[0],e[1]-t,e[2]],u=[e[0],e[1],e[2]+t],d=[e[0],e[1],e[2]-t];i(s,o,n[0],n[1],n[2],n[3]),i(l,c,n[0],n[1],n[2],n[3]),i(d,u,n[0],n[1],n[2],n[3]),r>.01&&(a(c,o,u,n[0],n[1],n[2],r),a(c,u,s,n[0],n[1],n[2],r),a(c,s,d,n[0],n[1],n[2],r),a(c,d,o,n[0],n[1],n[2],r),a(l,u,o,n[0],n[1],n[2],r),a(l,s,u,n[0],n[1],n[2],r),a(l,d,s,n[0],n[1],n[2],r),a(l,o,d,n[0],n[1],n[2],r))};for(let n=0;n<r.length;n+=1)e.has(n)?t(r[n],.017,[1,.68,.1,1],.82):y&&y.mode===`vertex`&&y.vertIdx===n?t(r[n],.015,[.24,.98,.8,1],.72):t(r[n],.0085,[.85,.92,1,.72],.32)}if(b&&b.active&&b.startWorld&&b.curWorld){let e=b.startWorld,t=b.curWorld;c(e,t,[1,.88,.22,1],.0024);let n=.016;for(let e=0;e<12;e+=1){let r=e/12*Math.PI*2,a=(e+1)/12*Math.PI*2;i([t[0]+Math.cos(r)*n,t[1]+Math.sin(r)*n,t[2]],[t[0]+Math.cos(a)*n,t[1]+Math.sin(a)*n,t[2]],1,.86,.24,.95)}}if(x&&x.active&&x.originWorld&&x.axisDirWorld){let e=x.originWorld,t=x.axisDirWorld,n=x.color||[.24,.96,1,.95],r=.55;c([e[0]-t[0]*r,e[1]-t[1]*r,e[2]-t[2]*r],[e[0]+t[0]*r,e[1]+t[1]*r,e[2]+t[2]*r],n,.002);let a=Math.abs(t[1])<.9?[0,1,0]:[1,0,0],o=[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],s=Math.hypot(o[0],o[1],o[2])||1,l=[o[0]/s,o[1]/s,o[2]/s],u=[t[1]*l[2]-t[2]*l[1],t[2]*l[0]-t[0]*l[2],t[0]*l[1]-t[1]*l[0]];for(let r=-.4;r<=.401;r+=.05){let a=Math.abs(Math.round(r*10)-r*10)<.05,o=a?.016:.008,s=[e[0]+t[0]*r,e[1]+t[1]*r,e[2]+t[2]*r];i([s[0]-l[0]*o,s[1]-l[1]*o,s[2]-l[2]*o],[s[0]+l[0]*o,s[1]+l[1]*o,s[2]+l[2]*o],n[0],n[1],n[2],a?.92:.55)}let d=Number(x.deltaM)||0,f=[e[0]+t[0]*d,e[1]+t[1]*d,e[2]+t[2]*d],p=.022;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,n=(e+1)/12*Math.PI*2;i([f[0]+(l[0]*Math.cos(t)+u[0]*Math.sin(t))*p,f[1]+(l[1]*Math.cos(t)+u[1]*Math.sin(t))*p,f[2]+(l[2]*Math.cos(t)+u[2]*Math.sin(t))*p],[f[0]+(l[0]*Math.cos(n)+u[0]*Math.sin(n))*p,f[1]+(l[1]*Math.cos(n)+u[1]*Math.sin(n))*p,f[2]+(l[2]*Math.cos(n)+u[2]*Math.sin(n))*p],1,.88,.22,1)}}if(t.virtualMirrorPlane){let{normal:r,d:o}=t.virtualMirrorPlane,s=[r[0]*o,r[1]*o,r[2]*o],l=Math.abs(r[1])<.9?[0,1,0]:[1,0,0],u=[l[1]*r[2]-l[2]*r[1],l[2]*r[0]-l[0]*r[2],l[0]*r[1]-l[1]*r[0]],d=Math.hypot(...u)||1;u[0]/=d,u[1]/=d,u[2]/=d;let f=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]],p=.44,m=(t,n)=>Va(e,[s[0]+u[0]*t+f[0]*n,s[1]+u[1]*t+f[1]*n,s[2]+u[2]*t+f[2]*n]),h=[m(-.44,-.44),m(p,-.44),m(p,p),m(-.44,p)];a(h[0],h[1],h[2],.16,.88,1,.2),a(h[0],h[2],h[3],.16,.88,1,.2);for(let e=0;e<4;e+=1)c(h[e],h[(e+1)%4],[.28,.96,1,.96],.0018);for(let e=1;e<6;e+=1){let t=-.44+e/6*(2*p),n=e===3?.65:.34;i(m(t,-.44),m(t,p),.28,.96,1,n),i(m(-.44,t),m(p,t),.28,.96,1,n)}let g=e=>{let t=e[0]*r[0]+e[1]*r[1]+e[2]*r[2]-o;return[e[0]-2*t*r[0],e[1]-2*t*r[1],e[2]-2*t*r[2]]},_=n.verts.map(t=>Va(e,g(t)));for(let e=0;e<n.edges.length;e+=1){let t=n.edges[e];i(_[t.v0],_[t.v1],.24,.94,.96,.58)}}if(m&&d!==`body`&&h>.01){let t=at()?.center||(y?.point?Va(e,y.point):e.pos),n=h,r=g===`spike`?[.78,.42,1,.92]:g===`straight`?[.34,.78,1,.9]:g===`dome`?[.22,.62,1,.95]:[.36,.56,1,.95],a=(e,n,r)=>{for(let a=0;a<28;a+=1){let o=a/28*Math.PI*2,s=(a+1)/28*Math.PI*2,c=r=>{let i=Math.cos(r)*e,a=Math.sin(r)*e;return n===0?[t[0]+i,t[1],t[2]+a]:n===1?[t[0]+i,t[1]+a,t[2]]:[t[0],t[1]+i,t[2]+a]};i(c(o),c(s),r[0],r[1],r[2],r[3])}};a(n,0,r),a(n,1,r),a(n,2,r),a(n*.5,0,[r[0],r[1],r[2],.48])}}if(S&&Array.isArray(S.pos)){let e=S.pos;i(e,[e[0],.004,e[2]],.3,.96,.78,.9);let t=.45;i([e[0]-t,.004,e[2]],[e[0]+t,.004,e[2]],1,.42,.36,.72),i([e[0],.004,e[2]-t],[e[0],.004,e[2]+t],.36,.72,1,.72);let n=.04;for(let t=0;t<16;t+=1){let r=t/16*Math.PI*2,a=(t+1)/16*Math.PI*2;i([e[0]+Math.cos(r)*n,.004,e[2]+Math.sin(r)*n],[e[0]+Math.cos(a)*n,.004,e[2]+Math.sin(a)*n],.3,.98,.8,.95)}}if(f===`rotate`||f===`scale`){let t=e.pos,n=.34,r=[[.96,.32,.32,.85],[.28,.92,.56,.85],[.3,.66,.98,.85]];for(let e=0;e<3;e+=1){let a=r[e];for(let r=0;r<28;r+=1){let o=r/28*Math.PI*2,s=(r+1)/28*Math.PI*2,c=r=>{let i=Math.cos(r)*n,a=Math.sin(r)*n;return e===0?[t[0],t[1]+i,t[2]+a]:e===1?[t[0]+i,t[1],t[2]+a]:[t[0]+i,t[1]+a,t[2]]};(f===`rotate`||r%2==0)&&i(c(o),c(s),a[0],a[1],a[2],a[3])}}}return n.length===0&&r.length===0?null:{lines:new Float32Array(n),tris:new Float32Array(r)}}for(let e of re)e.addEventListener(`click`,()=>Se(e.dataset.wingsMode),{signal:u});for(let e of P)e.addEventListener(`click`,()=>we(e.dataset.wingsGizmo),{signal:u});return ie?.addEventListener(`click`,()=>{p=!p,xe()},{signal:u}),ae?.addEventListener(`click`,()=>{m=!m,xe(),c(m?`Magnet soft-selection ON (r=${h.toFixed(2)}m)`:`Magnet soft-selection OFF`)},{signal:u}),F?.addEventListener(`click`,()=>{_=!_,xe(),c(_?`Tweak mode ON: drag sub-elements directly.`:`Tweak mode OFF.`)},{signal:u}),oe?.addEventListener(`click`,()=>_e(),{signal:u}),se?.addEventListener(`click`,()=>ye(),{signal:u}),ce?.addEventListener(`click`,()=>{let e=L();if(!e){c(`Select a part first.`);return}fe(e),xe()},{signal:u}),ue?.addEventListener(`click`,()=>{let e=le?.value||`Cube`;me(`Add ${e}`),o(e,V(e,{sx:.16,sy:.16,sz:.16})),xe()},{signal:u}),I?.addEventListener(`click`,e=>{e.stopPropagation();let t=I.getBoundingClientRect();Xe(t.left,t.top-8,{anchorBottom:!0})},{signal:u}),document.addEventListener(`pointerdown`,e=>{!E.classList.contains(`hidden`)&&!E.contains(e.target)&&e.target!==I&&Ee()},{signal:u}),window.addEventListener(`keydown`,t=>{if(!l()||t.defaultPrevented||document.querySelector(`dialog[open]`))return;let n=document.activeElement,r=String(n?.tagName||``).toUpperCase();if(r===`INPUT`||r===`TEXTAREA`||r===`SELECT`||n?.isContentEditable)return;let i=t.key.toLowerCase();if((t.ctrlKey||t.metaKey)&&i===`z`&&!t.shiftKey){t.preventDefault(),_e();return}if((t.ctrlKey||t.metaKey)&&(i===`y`||i===`z`&&t.shiftKey)){t.preventDefault(),ye();return}if((t.ctrlKey||t.metaKey)&&i===`i`){t.preventDefault();let e=L();e?.shape===`CustomMesh`&&e.customMesh&&(v=he(e.customMesh,d,v),xe());return}if(C){if(t.key===`Tab`){t.preventDefault(),Ie();return}if(t.key===`Enter`){t.preventDefault(),Ne();return}if(t.key===`Escape`){t.preventDefault(),Fe();return}}if(t.ctrlKey||t.metaKey||t.altKey)return;if(i===`b`){Se(`body`);return}if(i===`f`){Se(`face`);return}if(i===`e`){Se(`edge`);return}if(i===`v`){Se(`vertex`);return}if(i===`w`){p=!p,xe();return}if(i===`m`){m=!m,xe();return}if(i===`t`){_=!_,xe();return}if(t.key===`Escape`){Ee(),v=[],xe();return}let a=L();if(!a)return;let o=e.getBoundingClientRect(),s=o.left+o.width*.5,c=o.top+o.height*.5;i===`s`&&d===`body`?Re(`Catmull-Clark Smooth`,e=>cn(e,1)):i===`x`&&d===`face`&&v.length>0?z({label:`Extrude Normal`,unit:`m`,scalePerPx:.0025,initialVal:.08,clientX:s,clientY:c,applyFn:(e,t,n)=>Mn(e,t,n,`normal`)}):i===`i`&&d===`face`&&v.length>0?z({label:`Inset`,unit:`frac`,scalePerPx:.003,initialVal:.28,clientX:s,clientY:c,applyFn:(e,t,n)=>An(e,t,n,!0)}):i===`j`&&d===`face`&&v.length===2?Re(`Bridge Faces`,(e,t)=>St(e,t)):i===`k`&&v.length>0?d===`face`?z({label:`Face Bevel`,unit:`m`,scalePerPx:.001,initialVal:.03,clientX:s,clientY:c,applyFn:(e,t,n)=>Vt(e,t,n)}):d===`edge`?z({label:`Edge Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.025,clientX:s,clientY:c,applyFn:(e,t,n)=>Tt(e,t,Math.max(.003,n))}):d===`vertex`&&z({label:`Vertex Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.03,clientX:s,clientY:c,applyFn:(e,t,n)=>Pe(e,t,Math.max(.003,n))}):i===`l`&&d===`edge`&&a.customMesh?(v=Yt(a.customMesh,v),xe()):i===`g`&&d===`edge`&&a.customMesh?(v=We(a.customMesh,v),xe()):i===`c`&&v.length>0?d===`edge`?Re(`Edge Connect`,(e,t)=>At(e,t,.5)):d===`vertex`&&Re(`Vertex Connect`,(e,t)=>Ve(e,t)):(t.key===`+`||t.key===`=`)&&a.customMesh?(v=Qt(a.customMesh,d,v),xe()):t.key===`-`&&a.customMesh?(v=Qe(a.customMesh,d,v),xe()):t.key===`Backspace`&&v.length>0&&(t.preventDefault(),d===`edge`?Re(`Edge Dissolve`,(e,t)=>En(e,t)):d===`face`?Re(`Face Dissolve`,(e,t)=>Ot(e,t)):d===`vertex`&&Re(`Vertex Dissolve`,(e,t)=>rt(e,t)))},{signal:u}),xe(),{getSelectionMode:()=>d,getGizmoMode:()=>f,getSubSelection:()=>[...v],setSubSelection:e=>{v=Array.isArray(e)?[...e]:[],xe()},setSelectionMode:Se,setGizmoMode:we,isModalActive:()=>!!C,isTweakEnabled:()=>_,isWireframeEnabled:()=>p,setWireframeEnabled:e=>{p=!!e,xe()},isMagnetEnabled:()=>m,getMagnetState:()=>({enabled:m,radius:h,profile:g}),setMagnetState:({enabled:e,radius:t,profile:n}={})=>{e!==void 0&&(m=!!e),Number.isFinite(t)&&(h=Math.max(.06,Math.min(1.2,Number(t)))),n&&[`dome`,`bell`,`straight`,`spike`].includes(n)&&(g=n),xe()},cycleMagnetMode:()=>{let e=[null,`dome`,`bell`,`straight`,`spike`],t=m?g:null,n=e[(e.indexOf(t)+1)%e.length];return n?(m=!0,g=n):m=!1,xe(),{enabled:m,radius:h,profile:g}},getUndoDepth:()=>w.length,getRedoDepth:()=>T.length,pushUndoSnapshot:me,undo:_e,redo:ye,openContextMenu:Xe,hideContextMenu:Ee,pickSubElement:Ze,pickSubElementByPoint:nt,updateHoverSubElement:$e,updateHoverSubElementPoint:et,getHoverHit:()=>y,getSubSelectionWorldFrame:at,setVrTweakVisual:e=>{b=e||null},setVrModalVisual:e=>{x=e||null},setVrSnapGuides:e=>{S=e||null},handleModalPointerMove:st,commitModalOp:Ne,cancelModalOp:Fe,runImmediateOp:Re,startModalOp:z,ensureEditableMesh:fe,buildOverlayGeometry:ct,syncToolbarUi:xe,onPartSelectionChanged:()=>{C&&Fe(),v=[],y=null,xe()},dispose:()=>{Ee(),E.remove(),D.remove()}}}var Y=`ulg.workshop.full-law-graph-modal.v1`,Wa=`http://www.w3.org/2000/svg`;function Ga(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Ka(e,t={},n=null){let r=document.createElementNS(Wa,e);for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function qa({getFullLawGraph:e,getAssemblyParts:t,onOpenChange:n=null,signal:r=null}){let i=!1,a=`em-mhd`,o=-1,s=`all`,c=null,l=0,u=Ga(`div`,{id:`ws-law-modal-backdrop`,className:`ws-law-modal-backdrop hidden`,"aria-hidden":`true`}),d=Ga(`div`,{id:`ws-law-modal`,className:`ws-law-modal hidden`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`ws-law-modal-title`}),f=Ga(`div`,{className:`ws-law-modal-head`}),p=Ga(`div`,{className:`ws-law-modal-title-wrap`}),m=Ga(`h2`,{id:`ws-law-modal-title`,className:`ws-law-modal-title`},`ULG UNIVERSAL LAW GRAPH — ALL 19 LAW FAMILIES`),h=Ga(`div`,{id:`ws-law-modal-sub`,className:`ws-law-modal-sub`},`Whole Assembly · 0/19 Active`);p.append(m,h);let g=Ga(`div`,{className:`ws-law-modal-controls`}),_=Ga(`label`,{className:`ws-law-scope-wrap`});_.appendChild(Ga(`span`,{className:`ws-law-ctrl-lbl`},`Scope`));let v=Ga(`select`,{id:`ws-law-scope-sel`,"aria-label":`Law Graph Entity Scope`});_.appendChild(v);let y=Ga(`div`,{className:`ws-law-filter-group`,role:`group`,"aria-label":`Filter Law Families`}),b=[{id:`all`,label:`All 19`},{id:`active`,label:`Active`},{id:`scene`,label:`Scene`},{id:`dormant`,label:`Dormant`}],x=new Map;for(let e of b){let t=Ga(`button`,{type:`button`,className:`btn ws-law-filter-btn${e.id===`all`?` active`:``}`,"data-law-filter":e.id,"aria-pressed":e.id===`all`?`true`:`false`},e.label);t.addEventListener(`click`,()=>{s=e.id;for(let[e,t]of x.entries()){let n=e===s;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}N({force:!0})},r?{signal:r}:void 0),x.set(e.id,t),y.appendChild(t)}let S=Ga(`button`,{id:`ws-law-modal-close`,className:`btn danger`,type:`button`,"aria-label":`Close Universal Law Graph Window`},`✕ Close`);g.append(_,y,S),f.append(p,g);let C=Ga(`div`,{className:`ws-law-modal-legend`}),w=(e,t)=>{let n=Ga(`span`,{className:`ws-law-legend-item`});n.append(Ga(`i`,{className:`lg-dot ${e}`}),document.createTextNode(t)),C.appendChild(n)};w(`active`,`Active (Executing on GPU)`),w(`wake`,`Dynamic Wake (Runtime Triggered)`),w(`scene`,`Scene Active (Coupled Elsewhere)`),w(`armed`,`Armed (0 Passes Until Trigger)`),w(`dormant`,`Dormant (0 GPU Passes)`);let T=Ga(`span`,{id:`ws-law-scale-note`,className:`ws-law-scale-note`},``);C.appendChild(T);let E=Ga(`div`,{className:`ws-law-modal-body`}),D=Ga(`div`,{className:`ws-law-canvas-pane`}),O=Ka(`svg`,{id:`ws-full-law-graph-svg`,class:`ws-full-law-graph-svg`,viewBox:`0 0 1160 620`,role:`img`,"aria-label":`Full 19-Family ULG Universal Law Graph DAG`});D.appendChild(O);let k=Ga(`aside`,{className:`ws-law-detail-pane`,"aria-label":`Selected Law Family Details`});E.append(D,k),d.append(f,C,E),document.body.append(u,d);let A=``;function j(){let e=typeof t==`function`&&t()||[],n=e.map((e,t)=>`${t}:${e?.id||``}:${e?.name||``}:${e?.material||``}`).join(`|`);if(n===A&&v.options.length>0){v.value=String(o);return}A=n,o>=e.length&&(o=-1),v.replaceChildren(),v.appendChild(Ga(`option`,{value:`-1`},`Whole Assembly (${e.length} parts)`)),e.forEach((e,t)=>{let n=e.isotope||e.material||``;v.appendChild(Ga(`option`,{value:String(t)},`#${t+1} ${e.name||e.shape} (${n})`))}),v.value=String(o)}v.addEventListener(`change`,()=>{let e=Math.trunc(Number(v.value));o=Number.isInteger(e)&&e>=0?e:-1,N({force:!0})},r?{signal:r}:void 0);function M(e){if(k.replaceChildren(),!e?.nodes?.length)return;let t=e.nodes.find(e=>e.id===a)||null;t||(t=e.nodes.find(e=>e.dynamicWake)||e.nodes.find(e=>e.activeForEntity&&e.tier>=1)||e.nodes[0],a=t.id);let n=Ga(`div`,{className:`ws-law-detail-hdr`});n.appendChild(Ga(`div`,{className:`ws-law-detail-title`},t.label));let r=Ga(`div`,{className:`ws-law-detail-pills`}),i=t.status===`active`?`ACTIVE`:t.status===`scene`?`SCENE`:t.armed?`ARMED`:`DORMANT`,o=t.armed?`armed`:t.status;if(r.appendChild(Ga(`span`,{className:`law-status-pill ${o}`},i)),t.dynamicWake&&r.appendChild(Ga(`span`,{className:`law-status-pill wake`},`⚡ DYNAMIC WAKE`)),n.appendChild(r),k.appendChild(n),k.appendChild(Ga(`div`,{className:`ws-law-detail-tier`},t.tierLabel||`Tier ${t.tier}`)),t.operatorId){let e=Ga(`div`,{className:`ws-law-op-row`});e.append(Ga(`span`,{className:`tel-k`},`Canonical GPU Operator`),Ga(`code`,{className:`ws-law-code`},t.operatorId)),k.appendChild(e)}if(t.equation){let e=Ga(`div`,{className:`ws-law-eq-box`});e.append(Ga(`span`,{className:`tel-k`},`Governing Physical Law`),Ga(`div`,{className:`ws-law-eq`},t.equation)),k.appendChild(e)}if(k.appendChild(Ga(`div`,{className:`ws-law-detail-reason`},t.reason||``)),Array.isArray(t.metrics)&&t.metrics.length>0){let e=Ga(`div`,{className:`law-metrics-grid`});for(let n of t.metrics){let t=Ga(`div`,{className:`law-metric-cell`});t.append(Ga(`span`,{className:`tel-k`},n.k),Ga(`span`,{className:`tel-v`,style:`font-size:10.5px;`},n.v)),e.appendChild(t)}k.appendChild(e)}let s=new Map(e.nodes.map(e=>[e.id,e])),c=(e.edges||[]).filter(e=>e.to===t.id).map(e=>s.get(e.from)).filter(Boolean),l=(e.edges||[]).filter(e=>e.from===t.id).map(e=>s.get(e.to)).filter(Boolean),u=(e,t)=>{if(t.length===0)return;let n=Ga(`div`,{className:`ws-law-links-sec`});n.appendChild(Ga(`div`,{className:`tel-k`},e));let r=Ga(`div`,{className:`ws-law-links-wrap`});for(let e of t){let t=Ga(`button`,{type:`button`,className:`btn ws-law-link-chip ${e.status}`},e.shortLabel||e.label);t.addEventListener(`click`,()=>{a=e.id,N({force:!0})}),r.appendChild(t)}n.appendChild(r),k.appendChild(n)};u(`Upstream Physical Drivers`,c),u(`Downstream Coupled Laws`,l)}function ee(e){return s===`all`?!0:s===`active`?e.status===`active`:s===`scene`?e.status===`active`||e.status===`scene`:s===`dormant`?e.status===`dormant`:!0}function te(e){O.replaceChildren();let t=new Map(e.nodes.map(e=>[e.id,e])),n=Ka(`defs`),r=(e,t)=>{let r=Ka(`marker`,{id:e,viewBox:`0 0 10 10`,refX:`8.5`,refY:`5`,markerWidth:`6`,markerHeight:`6`,orient:`auto-start-reverse`});r.appendChild(Ka(`path`,{d:`M 0 1 L 10 5 L 0 9 z`,class:t})),n.appendChild(r)};r(`ws-lg-arr-active`,`ws-lg-arr active`),r(`ws-lg-arr-scene`,`ws-lg-arr scene`),r(`ws-lg-arr-dormant`,`ws-lg-arr dormant`),O.appendChild(n);let i=Ka(`g`,{class:`ws-lg-tiers`}),o=Array.isArray(e.tiers)?e.tiers:[];for(let e of o){let t=e.y-48,n=e.tier===4?92:108;i.appendChild(Ka(`rect`,{class:`ws-lg-tier-band tier-${e.tier}`,x:`10`,y:String(t),width:`1140`,height:String(n),rx:`8`})),i.appendChild(Ka(`text`,{class:`ws-lg-tier-lbl`,x:`20`,y:String(t+14)},e.label))}O.appendChild(i);let s=Ka(`g`,{class:`ws-lg-edges`});for(let n of e.edges||[]){let e=t.get(n.from),r=t.get(n.to);if(!e||!r)continue;let i=n.from===a||n.to===a,o=Math.abs(e.y-r.y)<1,c=``;if(o){let t=r.x>=e.x?1:-1,n=e.x+198*.5*t,i=r.x-198*.5*t,a=e.y-14;c=`M ${n} ${e.y} Q ${(n+i)*.5} ${a}, ${i} ${r.y}`}else{let t=r.y>e.y,n=e.x,i=e.y+(t?62*.5:-62*.5),a=r.x,o=r.y+(t?-62*.5:62*.5),s=i+(o-i)*.5;c=`M ${n} ${i} C ${n} ${s}, ${a} ${s}, ${a} ${o}`}let l=`ws-lg-edge${n.active?` active`:n.sceneActive?` scene`:``}${i?` focused`:``}`,u=n.active?`url(#ws-lg-arr-active)`:n.sceneActive?`url(#ws-lg-arr-scene)`:`url(#ws-lg-arr-dormant)`;s.appendChild(Ka(`path`,{class:l,d:c,"marker-end":u}))}O.appendChild(s);let c=Ka(`g`,{class:`ws-lg-nodes`});for(let t of e.nodes){let e=!ee(t),n=Ka(`g`,{class:[`ws-lg-node`,t.status,t.armed?`armed`:``,t.dynamicWake?`wake`:``,t.id===a?`selected`:``,e?`dimmed`:``].filter(Boolean).join(` `),"data-full-law-node-id":t.id,"data-law-status":t.status,"data-law-wake":t.dynamicWake?`1`:`0`,tabindex:`0`,role:`button`,"aria-label":`${t.label}: ${t.status}${t.dynamicWake?` (dynamic wake)`:``}`});n.appendChild(Ka(`rect`,{class:`ws-lg-node-box`,x:t.x-198*.5,y:t.y-62*.5,width:198,height:62,rx:`8`}));let r=t.dynamicWake?`wake`:t.armed?`armed`:t.status;n.appendChild(Ka(`circle`,{class:`ws-lg-node-dot ${r}`,cx:t.x-198*.5+12,cy:t.y-62*.5+14,r:`4`})),t.dynamicWake?(n.appendChild(Ka(`rect`,{class:`ws-lg-wake-pill`,x:t.x+198*.5-48,y:t.y-62*.5+5,width:`42`,height:`14`,rx:`4`})),n.appendChild(Ka(`text`,{class:`ws-lg-wake-txt`,x:t.x+198*.5-27,y:t.y-62*.5+15},`WAKE`))):t.armed&&n.appendChild(Ka(`text`,{class:`ws-lg-armed-txt`,x:t.x+198*.5-8,y:t.y-62*.5+15},`ARMED`)),n.appendChild(Ka(`text`,{class:`ws-lg-node-title`,x:t.x-198*.5+22,y:t.y-62*.5+18},String(t.shortLabel||t.label).slice(0,18))),n.appendChild(Ka(`text`,{class:`ws-lg-node-sub`,x:t.x-198*.5+10,y:t.y+4},String(t.summary||`Dormant`).slice(0,26))),n.appendChild(Ka(`text`,{class:`ws-lg-node-op`,x:t.x-198*.5+10,y:t.y+20},String(t.operatorId||``).slice(0,28))),n.addEventListener(`click`,()=>{a=t.id,N({force:!0})}),n.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),a=t.id,N({force:!0}))}),c.appendChild(n)}O.appendChild(c)}function N({force:t=!1,tel:n=null}={}){if(!i&&!t)return c;let r=typeof performance<`u`?performance.now():Date.now();if(!t&&r-l<180)return c;l=r,j();let a=typeof e==`function`?e(o,n):null;if(!a)return null;c=a;let s=a.dynamicWakeCount>0?` · ⚡ ${a.dynamicWakeCount} Dynamic Wake`:``;h.textContent=`${a.entityLabel||`Whole Assembly`} · ${a.activeCount}/${a.totalCount} Active (${a.sceneActiveCount} Scene)${s}`,T.textContent=a.scaleRegimeNote||``;let u=a.nodes.filter(e=>e.status===`active`).length,d=a.nodes.filter(e=>e.status===`active`||e.status===`scene`).length,f=a.nodes.filter(e=>e.status===`dormant`).length;return x.has(`all`)&&(x.get(`all`).textContent=`All (${a.totalCount})`),x.has(`active`)&&(x.get(`active`).textContent=`Active (${u})`),x.has(`scene`)&&(x.get(`scene`).textContent=`Scene (${d})`),x.has(`dormant`)&&(x.get(`dormant`).textContent=`Dormant (${f})`),te(a),M(a),a}function ne(e,{focusNodeId:t=null,partIdx:r=void 0}={}){return i=!!e,r!==void 0&&(o=Number.isInteger(r)&&r>=0?r:-1),t&&(a=String(t)),d.classList.toggle(`hidden`,!i),u.classList.toggle(`hidden`,!i),u.setAttribute(`aria-hidden`,i?`false`:`true`),i&&(N({force:!0}),S.focus?.({preventScroll:!0})),typeof n==`function`&&n(i),i}return S.addEventListener(`click`,()=>ne(!1),r?{signal:r}:void 0),u.addEventListener(`click`,()=>ne(!1),r?{signal:r}:void 0),window.addEventListener(`keydown`,e=>{i&&e.key===`Escape`&&(e.preventDefault(),ne(!1))},r?{signal:r}:void 0),Object.freeze({schema:Y,isOpen:()=>i,open:(e={})=>ne(!0,e),close:()=>ne(!1),toggle:(e={})=>ne(!i,e),selectNode:e=>{a=String(e),i&&N({force:!0})},setScopePartIdx:e=>{o=Number.isInteger(e)&&e>=0?e:-1,i&&N({force:!0})},refresh:N,getLastGraph:()=>c,dispose(){i=!1;try{d.remove()}catch{}try{u.remove()}catch{}}})}var Ja=`ulg.workshop.peercompute-multiplayer.v1`,Ya=`bench:shared-main`,Xa=Object.freeze([`./peercompute-relay.json`,`./relay-config.json`,`./net-config.json`]),Za=Object.freeze({bootstrapPeers:Object.freeze([`/dns4/secretworkshop.net/tcp/443/wss/p2p/12D3KooWG27Q2pJ8X8v9wA3xF6x4sM3sW7v8M3W9b4N7Q2pJ8X8v`]),pubsubType:`gossipsub`,gossipsub:Object.freeze({allowPublishToZeroTopicPeers:!0,emitSelf:!1}),webrtc:Object.freeze({iceServers:Object.freeze([Object.freeze({urls:`stun:stun.l.google.com:19302`}),Object.freeze({urls:`stun:stun1.l.google.com:19302`})])})}),Qa=Object.freeze({faultTolerance:1}),$a=Object.freeze({tickRateHz:15,maxEventsPerTick:48}),eo=Object.freeze([Object.freeze([7.5,0,0]),Object.freeze([-7.5,0,0]),Object.freeze([0,0,7.5]),Object.freeze([0,0,-7.5]),Object.freeze([7.5,0,7.5]),Object.freeze([-7.5,0,7.5]),Object.freeze([7.5,0,-7.5]),Object.freeze([-7.5,0,-7.5])]),to=Object.freeze([Object.freeze([.22,.94,.7]),Object.freeze([.24,.8,.98]),Object.freeze([.98,.72,.18]),Object.freeze([.98,.38,.58]),Object.freeze([.74,.52,.98]),Object.freeze([.44,.96,.36])]);function no(e,t,n){return Math.max(t,Math.min(n,e))}function ro(e){let t=String(e||`medium`).toLowerCase();return t===`ultra`||t===`desktop-high`||t===`high`?3:t===`medium`||t===`mid`||t===`balanced`?2:1}function X(e){let t=String(e||``),n=2166136261;for(let e=0;e<t.length;e+=1)n^=t.charCodeAt(e),n=Math.imul(n,16777619)>>>0;return n}function io(e){if(e==null)return null;try{return JSON.parse(JSON.stringify(e))}catch{return null}}async function ao(e=``){if(typeof globalThis.fetch!=`function`)return Za;let t=e?[e,...Xa]:Xa;for(let e of t)try{let t=await globalThis.fetch(e,{cache:`no-cache`});if(!t.ok)continue;let n=await t.json();if(n&&typeof n==`object`)return{...Za,...n}}catch{}return Za}function oo(e=[]){let t=[],n=new Set;for(let r of e||[]){let e=String(r||``).trim();!e||n.has(e)||(n.add(e),t.push(e))}return t}function so(e,t,n,r){if(typeof globalThis.WebSocket!=`function`||!e)return null;let i=null,a=!1,o=!1,s=[];return(()=>{if(!a)try{i=new globalThis.WebSocket(e),i.addEventListener(`open`,()=>{o=!0;try{i.send(JSON.stringify({type:`join`,roomId:t,peerId:n}))}catch{}for(;s.length>0&&o;)try{i.send(s.shift())}catch{break}}),i.addEventListener(`message`,e=>{try{let t=typeof e.data==`string`?JSON.parse(e.data):null;t&&r(t)}catch{}}),i.addEventListener(`close`,()=>{o=!1}),i.addEventListener(`error`,()=>{o=!1})}catch{}})(),{send(e){if(a)return!1;let t=JSON.stringify(e);if(o&&i&&i.readyState===1)try{return i.send(t),!0}catch{return!1}return s.length<32&&s.push(t),!1},isOpen:()=>o,close(){a=!0,o=!1;try{i?.close?.()}catch{}i=null}}}function co({peerId:c=null,callsign:l=null,colorRgb:u=null,hardwareCaps:d=null,testBus:f=null,enableNodeKernel:p=!0,onRemoteAssemblySync:m=null,onRemoteBenchUpdated:h=null,onRemoteSimControl:g=null,onRemoteBenchLiveState:_=null,onComputeTaskRequest:v=null,onStateChange:y=null}={}){let b=c||`ws-${Math.random().toString(36).slice(2,8)}`,x=X(b),S=String(l||`Maker-${b.slice(-4).toUpperCase()}`).slice(0,24),C=Array.isArray(u)&&u.length===3?[no(Number(u[0])||.22,0,1),no(Number(u[1])||.94,0,1),no(Number(u[2])||.7,0,1)]:[...to[x%to.length]],w=new r(null,{enablePersistence:!1,disableBroadcast:!0}),T=new n,E=new i({enableGPU:!1,maxWorkers:2}),D=new e({name:`ulg-workshop-compute-pool:${b}`,defaultLeaseMs:18e3,maxEntries:256}),O=new t({name:`ulg-workshop-benches:${b}`,defaultTtlMs:3e4,maxTiles:32}),k=d?{...d}:{hasWebGpu:!!(globalThis.navigator!==void 0&&globalThis.navigator?.gpu),cores:Math.max(1,Number(globalThis.navigator===void 0?4:globalThis.navigator?.hardwareConcurrency)||4),maxStorageMB:128,tier:`medium`,adapterName:`Local WebGPU`};if(!d&&typeof s==`function`)try{let e=s();if(e&&typeof e==`object`){let t=typeof o==`function`?o(e):null;k={hasWebGpu:!!(e.webgpu?.available??k.hasWebGpu),cores:Math.max(1,Number(e.hardwareConcurrency)||k.cores),maxStorageMB:Math.max(32,Math.round((Number(e.webgpu?.limits?.maxStorageBufferBindingSize)||128*1024*1024)/(1024*1024))),tier:String(t?.tier||t||(k.hasWebGpu?`high`:`low`)),adapterName:String(e.webgpu?.adapterInfo?.description||e.webgpu?.adapterInfo?.architecture||k.adapterName)}}}catch{}let A=``,j=``,M=!1,ee=0,te=null,N=null,ne=null,re=null,P=null,ie=null,ae=null,F=[],oe=!1,se=0,I=`offline`,ce=null,le=null,ue=`shared`,de=Ya,L=!1,fe=!0,pe=0,me=1,he=1,ge=1,_e=1,ve=new Map,ye=new Map,be=new Map,xe=new Map,Se=0,Ce=0,we=0,Te=0,Ee=0,De=0,R=0,Oe=0;ye.set(Ya,{benchId:Ya,kind:`shared`,ownerPeerId:null,ownerCallsign:`Shared Space`,colorRgb:[.34,.94,.72],origin:[0,0,0],halfExtentM:2.6,editableByAll:!0,revision:0,updatedAtMs:Date.now(),assembly:null,liveBodyPoses:null,simSummary:null,computeOwnerPeerId:b});let z=()=>{if(typeof y==`function`)try{y($e())}catch{}};function ke(e){return`bench:peer-${String(e||b)}`}function Ae(e,t=_e){let n=new Set;for(let t of ye.values())t.kind===`personal`&&t.ownerPeerId!==e&&Number.isInteger(t.slotIndex)&&n.add(t.slotIndex);let r=X(e)%eo.length;for(let e=0;e<eo.length;e+=1){let t=(r+e)%eo.length;if(!n.has(t)){r=t;break}}let i=eo[r],a=Math.max(1e-6,Number(t)||1);return{slotIndex:r,origin:[i[0]*a,i[1]*a,i[2]*a],halfExtentM:2.2*a}}function je(e,t,n={},r=!1){let i=be.get(e);if(i&&i.peerId===t){let t=O.renewTile(i,{ttlMs:3e4});if(t?.ok&&t.lease)return be.set(e,t.lease),t.lease}if(i&&r&&i.peerId!==t){try{O.releaseTile(i,{reason:`handover`})}catch{}be.delete(e)}let a=O.acquireTile({tileId:e,peerId:String(t),ttlMs:3e4,metadata:n});return a?.ok&&a.lease?(be.set(e,a.lease),a.lease):i||null}function Me(e,{reliable:t=!0}={}){if(!M||!A)return!1;let n={...e,from:b,roomId:A,sentAtMs:Date.now()},r=!1;if(f)try{f.publish(A,b,n),r=!0}catch{}if(te)try{te.postMessage(n),r=!0}catch{}if(N)try{N.send(n)&&(r=!0)}catch{}if(P)try{P.queueEvent?.(n,{reliable:!!t}),r=!0}catch{}return r&&(Se+=1),r}function Ne(e,t){if(!e||!e.benchId)return null;let n=ye.get(e.benchId),r=Number(e.revision)||0;if(n&&r>0&&n.revision>r)return n;let i={benchId:String(e.benchId),kind:e.kind===`personal`?`personal`:`shared`,slotIndex:Number.isInteger(e.slotIndex)?e.slotIndex:n?.slotIndex??null,ownerPeerId:e.ownerPeerId??n?.ownerPeerId??(e.kind===`personal`?t:null),ownerCallsign:e.ownerCallsign||n?.ownerCallsign||(e.kind===`personal`?t:`Shared Space`),colorRgb:Array.isArray(e.colorRgb)?[...e.colorRgb]:n?.colorRgb||[.34,.94,.72],origin:Array.isArray(e.origin)&&e.origin.length>=3?[...e.origin]:n?.origin||[0,0,0],halfExtentM:Number.isFinite(Number(e.halfExtentM))?Number(e.halfExtentM):n?.halfExtentM||2.2,editableByAll:typeof e.editableByAll==`boolean`?e.editableByAll:n?.editableByAll??e.kind!==`personal`,revision:Math.max(r,n?.revision||0),updatedAtMs:Date.now(),assembly:e.assembly===void 0?n?.assembly||null:io(e.assembly),liveBodyPoses:e.liveBodyPoses===void 0?n?.liveBodyPoses||null:e.liveBodyPoses,simSummary:e.simSummary===void 0?n?.simSummary||null:e.simSummary,computeOwnerPeerId:e.computeOwnerPeerId||n?.computeOwnerPeerId||t||b};ye.set(i.benchId,i);try{w.write(`bench:${i.benchId}`,{benchId:i.benchId,revision:i.revision,ownerPeerId:i.ownerPeerId,computeOwnerPeerId:i.computeOwnerPeerId,partCount:i.assembly?.parts?.length||0,updatedAtMs:i.updatedAtMs})}catch{}return i.computeOwnerPeerId&&je(`compute:${i.benchId}`,i.computeOwnerPeerId,{benchId:i.benchId,kind:i.kind},!0),i}function Pe(e){if(!(!e||e===b)){ve.delete(e);try{O.evictPeer(e,{reason:`peer-departed`})}catch{}for(let[t,n]of be.entries())n?.peerId===e&&be.delete(t);for(let[t,n]of xe.entries())n.targetPeerId===e&&(clearTimeout(n.timer),xe.delete(t),De+=1,n.reject(Error(`Peer ${e} departed during compute task ${t}`)));for(let t of ye.values())t.computeOwnerPeerId===e&&(t.computeOwnerPeerId=b,je(`compute:${t.benchId}`,b,{benchId:t.benchId,failover:!0},!0),De+=1);z()}}async function Fe(e){let t=String(e.taskId||``),n=String(e.taskType||``);if(!t||!n||e.targetPeerId&&e.targetPeerId!==b)return;if(!fe){Me({type:`compute-task-result`,taskId:t,ok:!1,error:`peer-compute-pool-disabled`,workerPeerId:b,epoch:e.epoch});return}let r=Date.now();pe+=1,z();try{let i=null;if(typeof v==`function`)i=await v({taskId:t,taskType:n,payload:e.payload,fromPeerId:e.from,epoch:e.epoch});else throw Error(`No workshop compute handler registered for ${n}`);Ee+=1,Me({type:`compute-task-result`,taskId:t,ok:!0,result:i,workerPeerId:b,workerCallsign:S,workerTier:k.tier,durationMs:Math.max(0,Date.now()-r),epoch:e.epoch})}catch(n){Me({type:`compute-task-result`,taskId:t,ok:!1,error:String(n?.message||n),workerPeerId:b,durationMs:Math.max(0,Date.now()-r),epoch:e.epoch})}finally{pe=Math.max(0,pe-1),z()}}function Ie(e){if(!e||typeof e!=`object`||e.from===b||ae&&e.from===ae||A&&e.roomId&&e.roomId!==A)return;Ce+=1;let t=Date.now();if(e.type===`peer-presence`&&e.from){let n=ve.get(e.from)||{};ve.set(e.from,{...n,peerId:e.from,callsign:String(e.callsign||n.callsign||e.from).slice(0,24),colorRgb:Array.isArray(e.colorRgb)&&e.colorRgb.length===3?[...e.colorRgb]:n.colorRgb||[.3,.85,1],workMode:e.workMode===`personal`?`personal`:`shared`,activeBenchId:String(e.activeBenchId||`bench:shared-main`),selectedPartIds:Array.isArray(e.selectedPartIds)?e.selectedPartIds.slice(0,32):n.selectedPartIds||[],selectedIdx:Number.isInteger(e.selectedIdx)?e.selectedIdx:-1,cursorWorld:Array.isArray(e.cursorWorld)?[...e.cursorWorld]:n.cursorWorld||null,cameraTarget:Array.isArray(e.cameraTarget)?[...e.cameraTarget]:n.cameraTarget||null,mode:e.mode===`simulate`?`simulate`:`build`,simPlaying:!!e.simPlaying,caps:e.caps&&typeof e.caps==`object`?{...e.caps}:n.caps||{hasWebGpu:!0,cores:4,tier:`medium`},computePoolEnabled:typeof e.computePoolEnabled==`boolean`?e.computePoolEnabled:!0,activeJobs:Math.max(0,Number(e.activeJobs)||0),lastSeenMs:t}),e.benchSummary&&e.benchSummary.benchId&&Ne(e.benchSummary,e.from),z();return}if(e.type===`sync-request`&&e.from){Re();for(let e of ye.values())e.assembly&&(e.ownerPeerId===b||e.kind===`shared`&&e.revision>0)&&Me({type:`bench-assembly-sync`,bench:{benchId:e.benchId,kind:e.kind,slotIndex:e.slotIndex,ownerPeerId:e.ownerPeerId,ownerCallsign:e.ownerCallsign,colorRgb:e.colorRgb,origin:e.origin,halfExtentM:e.halfExtentM,editableByAll:e.editableByAll,revision:e.revision,computeOwnerPeerId:e.computeOwnerPeerId,assembly:e.assembly},reason:`sync-response`});return}if(e.type===`bench-assembly-sync`&&e.bench&&e.bench.benchId){let t=Ne(e.bench,e.from);t&&(t.benchId===de&&t.assembly&&typeof m==`function`&&m(io(t.assembly),{benchId:t.benchId,fromPeerId:e.from,revision:t.revision,reason:e.reason||`edit`}),typeof h==`function`&&h(t,e.from)),z();return}if(e.type===`bench-live-state`&&e.benchId){let n=ye.get(e.benchId);if(n){n.liveBodyPoses=Array.isArray(e.bodyPoses)?e.bodyPoses:n.liveBodyPoses,n.simSummary=e.telemetrySummary||n.simSummary,n.updatedAtMs=t;try{w.write(`live:${e.benchId}`,{stepIndex:e.stepIndex||0,simTimeS:e.simTimeS||0,computePeerId:e.from})}catch{}}typeof _==`function`&&_({benchId:e.benchId,fromPeerId:e.from,stepIndex:e.stepIndex||0,simTimeS:e.simTimeS||0,bodyPoses:e.bodyPoses||[],telemetrySummary:e.telemetrySummary||null});return}if(e.type===`sim-control`&&e.benchId){e.benchId===de&&typeof g==`function`&&g({benchId:e.benchId,fromPeerId:e.from,mode:e.mode,simPlaying:e.simPlaying,simDtSec:e.simDtSec,reset:!!e.reset}),z();return}if(e.type===`bench-compute-claim`&&e.benchId&&e.computeOwnerPeerId){let t=ye.get(e.benchId);t&&(t.computeOwnerPeerId=String(e.computeOwnerPeerId),je(`compute:${t.benchId}`,t.computeOwnerPeerId,{benchId:t.benchId},!0)),z();return}if(e.type===`compute-task-request`){Fe(e);return}if(e.type===`compute-task-result`&&e.taskId){let t=xe.get(e.taskId);if(!t)return;clearTimeout(t.timer),xe.delete(e.taskId);let n=Math.max(0,Date.now()-t.startMs);if(e.ok){we+=1,R+=n,Oe+=1;try{D.complete?.(t.reservationKey,t.leaseId,{status:`done`,workerPeerId:e.workerPeerId})}catch{}try{w.write(`compute:${e.taskId}`,{ok:!0,workerPeerId:e.workerPeerId,durationMs:e.durationMs||n,rttMs:n})}catch{}t.resolve({ok:!0,remote:!0,executedBy:`remote-peer`,workerPeerId:e.workerPeerId||e.from,workerCallsign:e.workerCallsign||e.from,workerTier:e.workerTier||`medium`,durationMs:e.durationMs||n,rttMs:n,result:e.result})}else{try{D.release?.(t.reservationKey,t.leaseId,{reason:e.error||`remote-error`})}catch{}t.reject(Error(e.error||`Remote compute worker failed`))}z();return}(e.type===`peer-leave`||e.type===`peer-disconnect`)&&(e.from||e.peerId)&&Pe(e.from||e.peerId)}let Le={selectedPartIds:[],selectedIdx:-1,cursorWorld:null,cameraTarget:[0,.5,0],mode:`build`,simPlaying:!1};function Re(e=null){if(e&&typeof e==`object`&&(Le={...Le,...e}),!M)return!1;let t=ye.get(de);return Me({type:`peer-presence`,callsign:S,colorRgb:C,workMode:ue,activeBenchId:de,selectedPartIds:Le.selectedPartIds,selectedIdx:Le.selectedIdx,cursorWorld:Le.cursorWorld,cameraTarget:Le.cameraTarget,mode:Le.mode,simPlaying:Le.simPlaying,caps:k,computePoolEnabled:fe,activeJobs:pe,benchSummary:t?{benchId:t.benchId,kind:t.kind,slotIndex:t.slotIndex,ownerPeerId:t.ownerPeerId,ownerCallsign:t.ownerCallsign,colorRgb:t.colorRgb,origin:t.origin,halfExtentM:t.halfExtentM,editableByAll:t.editableByAll,revision:t.revision,computeOwnerPeerId:t.computeOwnerPeerId}:null},{reliable:!1})}async function ze(e,t,n=``){if(!p||f||globalThis.window===void 0||typeof globalThis.WebSocket!=`function`){I=f?`loopback-bus`:`local-broadcast`,z();return}I=`connecting`,ce=null,z();try{let r=await ao(n);if(e!==ee||!M)return;let i=oo(r.bootstrapPeers||[]);F=i.map(e=>{let t=String(e).match(/\/p2p\/([^/]+)$/);return t?t[1]:null}).filter(Boolean);let o=new a({bootstrapPeers:i,enablePersistence:!1,gameId:`ulg-workshop`,roomId:t,maxConnections:12,transportManager:Qa,...r.pubsubType?{pubsubType:String(r.pubsubType).trim().toLowerCase()}:{pubsubType:`gossipsub`},...r.gossipsub&&typeof r.gossipsub==`object`?{gossipsub:{...r.gossipsub}}:{},...r.webrtc&&typeof r.webrtc==`object`?{webrtc:{...r.webrtc}}:{}});if(await o.initialize(),e!==ee||!M){try{await o.stop()}catch{}return}if(await o.start(),e!==ee||!M){try{await o.stop()}catch{}return}let s=o.getNetworkManager(),c=s?.getLibp2pNode?.()||null;re=o,P=s,ie=c,ae=o.getStatus?.()?.network?.peerId||null,s.configureScheduler?.($a),s.addEventHandler?.((t,n)=>{if(e!==ee||!M)return;let r=n?.header?.peerId||t;if(!r||r===ae)return;let i=Array.isArray(n?.payload)?n.payload:[];for(let e of i){let t=e?.payload;!t||typeof t!=`object`||Ie({...t,from:t.from||r})}});let l=()=>{if(!ie)return;let e=ie.getConnections?.()||[],t=Array.isArray(e)?e:Array.from(e.values?.()||[]).flat(),n=!1,r=new Set;for(let e of t){let t=e?.remotePeer?.toString?.()||``;t&&(F.includes(t)?n=!0:r.add(t))}oe=n,se=r.size,I=se>0?`p2p-mesh`:oe?`relay-online`:`local-broadcast`,z()};c&&(c.addEventListener(`connection:open`,l),c.addEventListener(`connection:close`,l)),l()}catch(e){ce=String(e?.message||e),I=`local-broadcast`,z()}}function Be(e,t={}){let n=e&&typeof e==`object`?e:t||{},r=e&&typeof e==`object`?n.roomId:e,{relayUrl:i=``,callsign:a=null,colorRgb:o=null,initialMode:s=null,initialAssembly:c=null}=n;Ve();let l=String(r||`ulg-workshop-public`).trim().slice(0,48)||`ulg-workshop-public`;a&&(S=String(a).trim().slice(0,24)||S),Array.isArray(o)&&o.length===3&&(C=[...o]),A=l,j=String(i||``).trim(),M=!0;let u=++ee;if(f)ne=f.subscribe(l,b,e=>Ie(e)),I=`loopback-bus`;else if(typeof globalThis.BroadcastChannel==`function`)try{te=new globalThis.BroadcastChannel(`ulg-workshop-mp:${l}`),te.onmessage=e=>Ie(e.data)}catch{}if(j&&/^wss?:\/\//i.test(j)&&(N=so(j,l,b,e=>Ie(e))),s===`personal`)He(c);else{ue=`shared`,de=Ya;let e=ye.get(Ya);e&&c&&(e.assembly=io(c)),je(`compute:${Ya}`,b,{benchId:Ya,kind:`shared`})}return ze(u,l,/^https?:\/\//i.test(j)?j:``),Re(),Me({type:`sync-request`}),typeof globalThis.setInterval==`function`&&(le=globalThis.setInterval(()=>{if(!M)return;let e=Date.now();for(let[t,n]of ve.entries())e-(n.lastSeenMs||0)>18e3&&Pe(t);for(let[e,t]of be.entries())if(t?.peerId===b)try{let n=O.renewTile(t,{ttlMs:3e4});n?.ok&&n.lease&&be.set(e,n.lease)}catch{}Re()},2500),typeof le?.unref==`function`&&le.unref()),z(),$e()}function Ve(){if(M&&Me({type:`peer-leave`,peerId:b}),ee+=1,M=!1,I=`offline`,oe=!1,se=0,le&&=(clearInterval(le),null),ne){try{ne()}catch{}ne=null}if(te){try{te.close()}catch{}te=null}if(N){try{N.close()}catch{}N=null}if(re){let e=re;re=null,P=null,ie=null,ae=null;try{e.stop?.()}catch{}}for(let[e,t]of xe.entries())clearTimeout(t.timer),t.reject(Error(`Left room during task ${e}`));xe.clear();try{O.evictPeer(b,{reason:`self-leave`})}catch{}be.clear(),ve.clear(),z()}function He(e=null){let t=ke(b),n=ye.get(t);if(n)e&&(n.assembly=io(e),n.revision=Math.max(n.revision+1,he++));else{let r=Ae(b,_e);n={benchId:t,kind:`personal`,slotIndex:r.slotIndex,ownerPeerId:b,ownerCallsign:S,colorRgb:[...C],origin:r.origin,halfExtentM:r.halfExtentM,editableByAll:L,revision:he++,updatedAtMs:Date.now(),assembly:e?io(e):null,liveBodyPoses:null,simSummary:null,computeOwnerPeerId:b},ye.set(t,n)}return ue=`personal`,de=t,je(`zone:${t}`,b,{benchId:t,kind:`personal`,origin:n.origin},!0),je(`compute:${t}`,n.computeOwnerPeerId||b,{benchId:t,kind:`personal`},!0),M&&(Me({type:`bench-assembly-sync`,bench:n,reason:`claim-personal-bench`}),Re()),z(),n}function Ue(e,{currentAssembly:t=null}={}){let n=ye.get(e);return n?n.kind===`personal`&&n.ownerPeerId!==b&&!n.editableByAll?{ok:!1,reason:`bench-solo-locked`,bench:n}:(ue=n.kind===`personal`&&n.ownerPeerId===b?`personal`:`shared`,de=n.benchId,!n.assembly&&t&&(n.assembly=io(t)),M&&Re(),z(),{ok:!0,bench:n}):null}function We(){return ue=`shared`,de=Ya,M&&Re(),z(),ye.get(Ya)}function Ge(e){L=!!e;let t=ye.get(ke(b));t&&(t.editableByAll=L,t.revision=Math.max(t.revision+1,he++),M&&Me({type:`bench-assembly-sync`,bench:t,reason:`collab-policy`})),z()}function Ke(e,{reason:t=`edit`,benchId:n=de}={}){ge+=1;let r=ye.get(n)||ye.get(`bench:shared-main`);if(!r||r.kind===`personal`&&r.ownerPeerId!==b&&!r.editableByAll)return null;r.assembly=io(e),r.revision=Math.max((r.revision||0)+1,he++),r.updatedAtMs=Date.now();try{w.write(`bench:${r.benchId}`,{benchId:r.benchId,revision:r.revision,partCount:r.assembly?.parts?.length||0,updatedAtMs:r.updatedAtMs})}catch{}return M&&Me({type:`bench-assembly-sync`,bench:{benchId:r.benchId,kind:r.kind,slotIndex:r.slotIndex,ownerPeerId:r.ownerPeerId,ownerCallsign:r.ownerCallsign,colorRgb:r.colorRgb,origin:r.origin,halfExtentM:r.halfExtentM,editableByAll:r.editableByAll,revision:r.revision,computeOwnerPeerId:r.computeOwnerPeerId,assembly:r.assembly},reason:t}),z(),r}function qe({mode:e,simPlaying:t,simDtSec:n,reset:r=!1,benchId:i=de}={}){return M?Me({type:`sim-control`,benchId:i,mode:e,simPlaying:t,simDtSec:n,reset:!!r}):!1}function Je({benchId:e=de,stepIndex:t=0,simTimeS:n=0,bodyPoses:r=[],telemetrySummary:i=null}={}){let a=ye.get(e);return a&&(a.liveBodyPoses=r,a.simSummary=i,a.updatedAtMs=Date.now()),M?Me({type:`bench-live-state`,benchId:e,stepIndex:t,simTimeS:n,bodyPoses:r,telemetrySummary:i},{reliable:!1}):!1}function Ye(){let e=[];for(let t of ve.values())t.computePoolEnabled&&e.push(t);return e.sort((e,t)=>{let n=!!t.caps?.hasWebGpu-+!!e.caps?.hasWebGpu;if(n!==0)return n;let r=ro(t.caps?.tier)-ro(e.caps?.tier);if(r!==0)return r;let i=(e.activeJobs||0)-(t.activeJobs||0);return i===0?(t.caps?.cores||1)-(e.caps?.cores||1):i}),e}function B(e=de){let t=ye.get(e);if(!t)return null;let n=Ye(),r=n[0]?n[0].peerId:b;return t.computeOwnerPeerId=r,je(`compute:${t.benchId}`,r,{benchId:t.benchId,delegated:r!==b},!0),M&&Me({type:`bench-compute-claim`,benchId:t.benchId,computeOwnerPeerId:r}),z(),{benchId:t.benchId,computeOwnerPeerId:r,isRemote:r!==b,workerCallsign:r===b?S:ve.get(r)?.callsign||r}}async function Xe(e,t,{preferredWorkerIndex:n=0,timeoutMs:r=15e3,localExecutor:i=null,epoch:a=ge,allowRemote:o=!0}={}){let s=`pc-task-${b.slice(-4)}-${me++}-${Date.now().toString(36).slice(-3)}`,c=`task:${e}:${s}`,l=M&&fe&&o?Ye():[];if(l.length>0){let o=l[Math.abs(n)%l.length],u=D.tryClaim?.(c,o.peerId,{leaseMs:Math.max(5e3,r),metadata:{taskId:s,taskType:e,epoch:a}}),d=u?.leaseId||u?.entry?.leaseId||s;try{let n=await new Promise((n,i)=>{let l=setTimeout(()=>{xe.delete(s),De+=1;try{D.release?.(c,d,{reason:`timeout`})}catch{}i(Error(`Remote PeerCompute task ${s} timed out after ${r} ms`))},r);typeof l?.unref==`function`&&l.unref(),xe.set(s,{resolve:n,reject:i,timer:l,startMs:Date.now(),targetPeerId:o.peerId,reservationKey:c,leaseId:d}),o.activeJobs=(o.activeJobs||0)+1,Me({type:`compute-task-request`,taskId:s,taskType:e,payload:t,targetPeerId:o.peerId,epoch:a})});return o.activeJobs=Math.max(0,(o.activeJobs||1)-1),n}catch(e){if(o.activeJobs=Math.max(0,(o.activeJobs||1)-1),typeof i!=`function`)throw e}}if(typeof i!=`function`)throw Error(`No pooled peer or local executor available for ${e}`);let u=Date.now();pe+=1,z();try{let e=await i(t);return Te+=1,{ok:!0,remote:!1,executedBy:`local-gpu`,workerPeerId:b,workerCallsign:S,workerTier:k.tier,durationMs:Math.max(0,Date.now()-u),rttMs:0,result:e}}finally{pe=Math.max(0,pe-1),z()}}async function Ze(e=[],{taskType:t=`eshkol-distill-sample`,localExecutor:n,timeoutMs:r=25e3,epoch:i=ge}={}){let a=M&&fe?Ye():[],o=Array(e.length),s=a.length+1;if(a.length===0){for(let a=0;a<e.length;a+=1)o[a]=await Xe(t,e[a],{localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!1});return o}let c=[],l=[];for(let u=0;u<e.length;u+=1){let d=u%s;d<a.length?c.push(Xe(t,e[u],{preferredWorkerIndex:d,localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!0}).then(e=>{o[u]=e})):l.push(u)}let u=(async()=>{for(let a of l)o[a]=await Xe(t,e[a],{localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!1})})();return await Promise.all([...c,u]),o}function Qe(e=null){if(!M&&ye.size<=1)return null;let t=[],n=(e,n,r,i,a,o,s,c,l,u)=>{t.push(e,n,r,s,c,l,u,i,a,o,s,c,l,u)},r=(e,t,r,i,a,o,s,c,l,u)=>{let d=e-i,f=e+i,p=t-a,m=t+a,h=r-o,g=r+o;n(d,p,h,f,p,h,s,c,l,u),n(f,p,h,f,p,g,s,c,l,u),n(f,p,g,d,p,g,s,c,l,u),n(d,p,g,d,p,h,s,c,l,u),n(d,m,h,f,m,h,s,c,l,u),n(f,m,h,f,m,g,s,c,l,u),n(f,m,g,d,m,g,s,c,l,u),n(d,m,g,d,m,h,s,c,l,u),n(d,p,h,d,m,h,s,c,l,u),n(f,p,h,f,m,h,s,c,l,u),n(f,p,g,f,m,g,s,c,l,u),n(d,p,g,d,m,g,s,c,l,u)};for(let e of ye.values()){let t=e.benchId===de,[i,a,o]=e.origin||[0,0,0],s=Math.max(.25,Number(e.halfExtentM)||2.2),[c,l,u]=e.colorRgb||[.34,.94,.72],d=t?.92:.68,f=a+.012;n(i-s,f,o-s,i+s,f,o-s,c,l,u,d),n(i+s,f,o-s,i+s,f,o+s,c,l,u,d),n(i+s,f,o+s,i-s,f,o+s,c,l,u,d),n(i-s,f,o+s,i-s,f,o-s,c,l,u,d);let p=s*.14;for(let e of[-s,s])for(let t of[-s,s])n(i+e,f,o+t,i+e,f+p,o+t,c,l,u,d);if(e.benchId!==de&&e.assembly&&Array.isArray(e.assembly.parts)){let t=e.assembly.parts,n=Array.isArray(e.liveBodyPoses)?e.liveBodyPoses:null;for(let e=0;e<t.length&&e<64;e+=1){let s=t[e];if(!s||!Array.isArray(s.pos)||!Array.isArray(s.scale))continue;let d=n&&n[e]&&Array.isArray(n[e].pos)?n[e].pos:s.pos;r(i+(Number(d[0])||0),a+(Number(d[1])||0),o+(Number(d[2])||0),Math.max(.01,Math.abs(s.scale[0]||.1)),Math.max(.01,Math.abs(s.scale[1]||.1)),Math.max(.01,Math.abs(s.scale[2]||.1)),c,l,u,.78)}}}for(let t of ve.values()){let[i,a,o]=t.colorRgb||[.24,.8,.98],s=ye.get(t.activeBenchId)?.origin||[0,0,0];if(Array.isArray(t.cursorWorld)&&t.cursorWorld.length>=3){let e=t.cursorWorld[0],r=t.cursorWorld[1],s=t.cursorWorld[2],c=.08*Math.max(1e-4,_e);n(e-c,r,s,e+c,r,s,i,a,o,.96),n(e,r-c,s,e,r+c,s,i,a,o,.96),n(e,r,s-c,e,r,s+c,i,a,o,.96)}if(t.activeBenchId===de&&e&&Array.isArray(e.parts)&&t.selectedPartIds?.length>0){let n=new Set(t.selectedPartIds);for(let t of e.parts)!n.has(t.id)||!Array.isArray(t.pos)||!Array.isArray(t.scale)||r(s[0]+t.pos[0],s[1]+t.pos[1],s[2]+t.pos[2],Math.abs(t.scale[0]||.1)*1.06,Math.abs(t.scale[1]||.1)*1.06,Math.abs(t.scale[2]||.1)*1.06,i,a,o,.95)}}return t.length>0?new Float32Array(t):null}function $e(){let e=Array.from(ve.values()).map(e=>({...e})),t=Array.from(ye.values()).map(e=>({benchId:e.benchId,kind:e.kind,ownerPeerId:e.ownerPeerId,ownerCallsign:e.ownerCallsign,colorRgb:[...e.colorRgb],origin:[...e.origin],halfExtentM:e.halfExtentM,editableByAll:e.editableByAll,revision:e.revision,partCount:e.assembly?.parts?.length||0,computeOwnerPeerId:e.computeOwnerPeerId,hasLiveSim:!!(e.liveBodyPoses&&e.liveBodyPoses.length>0),simSummary:e.simSummary})),n=e.filter(e=>e.computePoolEnabled),r=(fe?k.cores:0)+n.reduce((e,t)=>e+(Number(t.caps?.cores)||1),0),i=f?`PeerCompute Loopback Bus`:I===`p2p-mesh`?`PeerCompute WebRTC P2P (${se} direct)`:I===`relay-online`?`PeerCompute Relay + BroadcastChannel`:N?.isOpen?.()?`Custom WS Relay + BroadcastChannel`:`BroadcastChannel (Local Multi-Tab)`;return{schema:Ja,connected:M,roomId:A,relayUrl:j,selfId:b,callsign:S,colorRgb:[...C],selfCaps:{...k},workMode:ue,activeBenchId:de,personalBenchEditableByAll:L,computePoolEnabled:fe,poolWorkerCount:+!!fe+n.length,remotePoolWorkerCount:n.length,totalPoolCores:r,activeLeaseCount:be.size,remoteJobsCompleted:we,localJobsCompleted:Te,jobsExecutedForPeers:Ee,failovers:De,avgRttMs:Oe>0?R/Oe:0,messagesSent:Se,messagesReceived:Ce,peerCount:e.length,peers:e,benches:t,pcStatus:I,pcError:ce,transportKind:i,hasOfficialPeerComputeCore:!!(w&&E&&T&&D&&O)}}return Object.freeze({schema:Ja,selfId:b,stateManager:w,computeManager:E,gpuHub:T,reservationLedger:D,benchLeaseBroker:O,getStatus:$e,getBenches:()=>Array.from(ye.values()),getBench:e=>ye.get(e)||null,getActiveBench:()=>ye.get(de)||ye.get(`bench:shared-main`),getRemotePeers:()=>Array.from(ve.values()),setIdentity({callsign:e,colorRgb:t}={}){e&&(S=String(e).trim().slice(0,24)||S),Array.isArray(t)&&t.length===3&&(C=[...t]);let n=ye.get(ke(b));n&&(n.ownerCallsign=S,n.colorRgb=[...C]),M&&Re(),z()},setWorkingScaleM(e){_e=Math.max(1e-6,Number(e)||1)},setComputePoolEnabled(e){return fe=!!e,M&&Re(),z(),fe},joinRoom:Be,leaveRoom:Ve,claimPersonalBench:He,switchToBench:Ue,switchToSharedBench:We,setPersonalBenchCollab:Ge,publishPresence:Re,publishAssemblyEdit:Ke,publishSimControl:qe,publishBenchLiveState:Je,delegateBenchComputeToStrongestPeer:B,dispatchPooledTask:Xe,executePooledSweep:Ze,buildPeer3dOverlayGeometry:Qe,dispose(){Ve();try{E.shutdown?.()}catch{}}})}var lo=`ulg.workshop.multiplayer-ui.v1`,uo=Object.freeze([Object.freeze({name:`Emerald`,hex:`#38f0b2`,rgb:[.22,.94,.7]}),Object.freeze({name:`Cyan`,hex:`#3dccfa`,rgb:[.24,.8,.98]}),Object.freeze({name:`Amber`,hex:`#fab82e`,rgb:[.98,.72,.18]}),Object.freeze({name:`Rose`,hex:`#fa6194`,rgb:[.98,.38,.58]}),Object.freeze({name:`Violet`,hex:`#bd85fa`,rgb:[.74,.52,.98]}),Object.freeze({name:`Lime`,hex:`#70f55c`,rgb:[.44,.96,.36]})]);function Z(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function fo(e){if(!Array.isArray(e)||e.length<3)return`#38f0b2`;let t=e=>Math.max(0,Math.min(255,Math.round(Number(e)*255))).toString(16).padStart(2,`0`);return`#${t(e[0])}${t(e[1])}${t(e[2])}`}function po({mp:e,getCurrentAssembly:t,onJoinRoom:n,onLeaveRoom:r,onSwitchSharedBench:i,onClaimPersonalBench:a,onSwitchToBench:o,onCopyBenchToLocal:s,onWarpToOrigin:c,onTogglePersonalCollab:l,onToggleComputePool:u,onDelegateStrongestPeer:d,onDistillEshkolPooled:f,onCopyInviteUrl:p,onOpenChange:m=null,signal:h=null}){let g=!1,_=h?{signal:h}:void 0,v=Z(`div`,{id:`ws-mp-modal-backdrop`,className:`ws-mp-modal-backdrop hidden`,"aria-hidden":`true`}),y=Z(`div`,{id:`ws-mp-modal`,className:`ws-mp-modal hidden`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`ws-mp-modal-title`}),b=Z(`div`,{className:`ws-mp-modal-head`}),x=Z(`div`,{className:`ws-mp-title-wrap`});x.append(Z(`h2`,{id:`ws-mp-modal-title`,className:`ws-mp-modal-title`},`PEERCOMPUTE MULTIPLAYER WORKBENCH & COMPUTE POOL`),Z(`div`,{id:`ws-mp-status-sub`,className:`ws-mp-status-sub`},`Offline · Ready to join a PeerCompute room`));let S=Z(`button`,{id:`ws-mp-close`,className:`btn danger`,type:`button`,"aria-label":`Close Multiplayer Window`},`✕ Close`);b.append(x,S);let C=Z(`div`,{className:`ws-mp-modal-body`}),w=Z(`div`,{className:`ws-mp-col`}),T=Z(`section`,{className:`ws-mp-card`});T.appendChild(Z(`h3`,{},`1. Room Connection & Identity`));let E=Z(`div`,{className:`grid-2`}),D=Z(`div`,{className:`field-row`});D.append(Z(`label`,{for:`inp-mp-room`},`Room ID`),Z(`input`,{id:`inp-mp-room`,type:`text`,value:`ulg-workshop-lab`,placeholder:`room-name`,"aria-label":`Multiplayer Room ID`}));let O=Z(`div`,{className:`field-row`});O.append(Z(`label`,{for:`inp-mp-callsign`},`Callsign`),Z(`input`,{id:`inp-mp-callsign`,type:`text`,value:e.getStatus().callsign,placeholder:`Maker-1`,"aria-label":`Peer Callsign`})),E.append(D,O);let k=Z(`div`,{className:`field-row`});k.append(Z(`label`,{for:`inp-mp-relay`},`Optional WS Relay URL (blank = Local Tabs + PeerCompute P2P)`),Z(`input`,{id:`inp-mp-relay`,type:`text`,value:``,placeholder:`wss://relay.example/ws (optional)`,"aria-label":`Optional WebSocket Relay URL`}));let A=Z(`div`,{className:`ws-mp-swatches`,role:`group`,"aria-label":`Peer Color`});A.appendChild(Z(`span`,{className:`note-muted`},`Color:`));let j=[];for(let t of uo){let n=Z(`button`,{type:`button`,className:`ws-mp-swatch`,title:t.name,"aria-label":`Peer color ${t.name}`,style:`background:${t.hex};`});n.addEventListener(`click`,()=>{e.setIdentity({colorRgb:t.rgb}),ke()},_),j.push({btn:n,rgb:t.rgb}),A.appendChild(n)}let M=Z(`div`,{className:`grid-3`}),ee=Z(`button`,{id:`btn-mp-join`,className:`btn primary`,type:`button`},`Join Room`),te=Z(`button`,{id:`btn-mp-leave`,className:`btn danger`,type:`button`,disabled:`true`},`Leave`),N=Z(`button`,{id:`btn-mp-copy-invite`,className:`btn cyan`,type:`button`},`Copy Invite`);M.append(ee,te,N);let ne=Z(`div`,{id:`ws-mp-transport`,className:`ws-mp-mono-note`},`Transport: Idle (PeerCompute Core ready)`);T.append(E,k,A,M,ne);let re=Z(`section`,{className:`ws-mp-card`});re.appendChild(Z(`h3`,{},`2. Workbench Space Mode`));let P=Z(`div`,{className:`note-muted`},`Collaborate live on the shared main assembly OR claim your own non-overlapping spatial workbench zone in the shared 3D space.`),ie=Z(`div`,{className:`grid-2`}),ae=Z(`button`,{id:`btn-mp-mode-shared`,className:`btn primary active`,type:`button`,"aria-pressed":`true`},`🤝 Shared Main Bench`),F=Z(`button`,{id:`btn-mp-mode-personal`,className:`btn cyan`,type:`button`,"aria-pressed":`false`},`🛠 Claim Personal Bench`);ie.append(ae,F);let oe=Z(`label`,{className:`ws-mp-toggle-row`}),se=Z(`input`,{id:`chk-mp-personal-collab`,type:`checkbox`});oe.append(se,Z(`span`,{},`Allow other peers to edit my personal bench (unchecked = Solo Lock)`));let I=Z(`div`,{id:`ws-mp-active-bench`,className:`ws-mp-mono-note`},`Active Bench: bench:shared-main · Origin (0, 0, 0) m`);re.append(P,ie,oe,I);let ce=Z(`section`,{className:`ws-mp-card`});ce.appendChild(Z(`h3`,{},`3. PeerCompute Resource Pool (GPU / CPU)`));let le=Z(`label`,{className:`ws-mp-toggle-row`}),ue=Z(`input`,{id:`chk-mp-pool-enable`,type:`checkbox`,checked:`checked`});le.append(ue,Z(`span`,{},`Share my WebGPU / CPU compute with room peers (CAS-sharded sweeps & simulation offload)`));let de=Z(`div`,{id:`ws-mp-pool-stats`,className:`ws-mp-stats-grid`}),L={};for(let[e,t]of[[`workers`,`Pool Workers`],[`cores`,`Total Cores`],[`leases`,`Tile Leases`],[`remoteJobs`,`Remote Jobs`],[`localJobs`,`Local Jobs`],[`peerJobs`,`Served Peers`],[`failovers`,`Failovers`],[`rtt`,`Mesh RTT`]]){let n=Z(`div`,{className:`tel-box`});n.appendChild(Z(`span`,{className:`tel-k`},t));let r=Z(`span`,{className:`tel-v`,id:`ws-mp-stat-${e}`},`0`);n.appendChild(r),L[e]=r,de.appendChild(n)}let fe=Z(`div`,{className:`grid-2`}),pe=Z(`button`,{id:`btn-mp-delegate-sim`,className:`btn cyan`,type:`button`},`⚡ Delegate Sim to Strongest Peer`),me=Z(`button`,{id:`btn-mp-pooled-distill`,className:`btn primary`,type:`button`},`⚛ Run Pooled Eshkol Sweep`);fe.append(pe,me);let he=Z(`div`,{id:`ws-mp-self-caps`,className:`ws-mp-mono-note`},``);ce.append(le,de,fe,he),w.append(T,re,ce);let ge=Z(`div`,{className:`ws-mp-col`}),_e=Z(`section`,{className:`ws-mp-card ws-mp-card-grow`}),ve=Z(`h3`,{}),ye=Z(`span`,{},`Connected Peers`),be=Z(`span`,{id:`ws-mp-peers-badge`,className:`badge`},`1 online`);ve.append(ye,be);let xe=Z(`div`,{id:`ws-mp-peers-list`,className:`ws-mp-roster-list`});_e.append(ve,xe);let Se=Z(`section`,{className:`ws-mp-card ws-mp-card-grow`}),Ce=Z(`h3`,{}),we=Z(`span`,{},`3D Spatial Workbenches in Room`),Te=Z(`span`,{id:`ws-mp-benches-badge`,className:`badge`},`1 bench`);Ce.append(we,Te);let Ee=Z(`div`,{id:`ws-mp-benches-list`,className:`ws-mp-roster-list`});Se.append(Ce,Ee),ge.append(_e,Se),C.append(w,ge),y.append(b,C),document.body.append(v,y);let De=y.querySelector(`#inp-mp-room`),R=y.querySelector(`#inp-mp-callsign`),Oe=y.querySelector(`#inp-mp-relay`),z=y.querySelector(`#ws-mp-status-sub`);R?.addEventListener(`change`,()=>{e.setIdentity({callsign:R.value}),ke()},_),ee.addEventListener(`click`,async()=>{e.setIdentity({callsign:R?.value||void 0});let t=String(De?.value||`ulg-workshop-lab`).trim()||`ulg-workshop-lab`,r=String(Oe?.value||``).trim();typeof n==`function`&&await n({roomId:t,relayUrl:r}),ke()},_),te.addEventListener(`click`,()=>{typeof r==`function`&&r(),ke()},_),N.addEventListener(`click`,()=>{let t=String(De?.value||e.getStatus().roomId||`ulg-workshop-lab`).trim(),n=String(Oe?.value||e.getStatus().relayUrl||``).trim();typeof p==`function`&&p({roomId:t,relayUrl:n})},_),ae.addEventListener(`click`,()=>{typeof i==`function`&&i(),ke()},_),F.addEventListener(`click`,()=>{typeof a==`function`&&a(),ke()},_),se.addEventListener(`change`,()=>{typeof l==`function`&&l(!!se.checked),ke()},_),ue.addEventListener(`change`,()=>{typeof u==`function`&&u(!!ue.checked),ke()},_),pe.addEventListener(`click`,()=>{typeof d==`function`&&d(),ke()},_),me.addEventListener(`click`,()=>{typeof f==`function`&&f()},_),Ee.addEventListener(`click`,t=>{let n=t.target?.closest?.(`[data-bench-act]`);if(!n||!Ee.contains(n))return;let r=n.getAttribute(`data-bench-act`),i=n.getAttribute(`data-bench-id`),a=e.getBench(i);a&&(r===`warp`&&typeof c==`function`?c(a.origin,a.benchId):r===`switch`&&typeof o==`function`?(o(i),ke()):r===`copy`&&typeof s==`function`&&(s(i),ke()))},_);function ke(){let n=e.getStatus();z&&(z.textContent=n.connected?`Connected · Room "${n.roomId}" · ${n.peerCount+1} peers · ${n.poolWorkerCount} compute worker${n.poolWorkerCount===1?``:`s`}`:`Offline · Join a room to collaborate & pool PeerCompute GPU/CPU resources`),De&&document.activeElement!==De&&n.roomId&&(De.value=n.roomId),R&&document.activeElement!==R&&(R.value=n.callsign),Oe&&document.activeElement!==Oe&&n.relayUrl&&(Oe.value=n.relayUrl),ee.textContent=n.connected?`Reconnect`:`Join Room`,te.disabled=!n.connected;let r=fo(n.colorRgb);for(let e of j)e.btn.classList.toggle(`active`,fo(e.rgb)===r);ne.textContent=`Transport: ${n.connected?n.transportKind:`Offline`} · PeerCompute Core ${n.hasOfficialPeerComputeCore?`ACTIVE`:`N/A`}`;let i=n.workMode===`shared`||n.activeBenchId===`bench:shared-main`;ae.classList.toggle(`active`,i),F.classList.toggle(`active`,!i),ae.setAttribute(`aria-pressed`,i?`true`:`false`),F.setAttribute(`aria-pressed`,i?`false`:`true`),se.checked=!!n.personalBenchEditableByAll,ue.checked=!!n.computePoolEnabled;let a=e.getActiveBench(),o=a?.origin||[0,0,0],s=a?.computeOwnerPeerId?a.computeOwnerPeerId===n.selfId?`Compute: Local GPU`:`Compute: Peer ${a.computeOwnerPeerId.slice(-6)}`:`Compute: Local GPU`;I.textContent=`Active: ${n.activeBenchId} · Origin (${o[0].toFixed(1)}, ${o[1].toFixed(1)}, ${o[2].toFixed(1)}) m · ${s}`,L.workers.textContent=String(n.poolWorkerCount),L.cores.textContent=String(n.totalPoolCores),L.leases.textContent=String(n.activeLeaseCount),L.remoteJobs.textContent=String(n.remoteJobsCompleted),L.localJobs.textContent=String(n.localJobsCompleted),L.peerJobs.textContent=String(n.jobsExecutedForPeers),L.failovers.textContent=String(n.failovers),L.rtt.textContent=n.avgRttMs>0?`${n.avgRttMs.toFixed(1)} ms`:`—`,he.textContent=`Local Node (${n.selfId}): ${n.selfCaps.hasWebGpu?`WebGPU`:`CPU`} · ${n.selfCaps.cores} cores · tier=${n.selfCaps.tier} · maxStorage=${n.selfCaps.maxStorageMB} MB`,be.textContent=`${n.peerCount+1} online`,xe.replaceChildren();let c=(e,t)=>{let n=Z(`div`,{className:`ws-mp-roster-item${t?` self`:``}`}),r=Z(`div`,{className:`ws-mp-roster-top`}),i=Z(`div`,{className:`ws-mp-roster-name`});i.append(Z(`span`,{className:`ws-mp-dot`,style:`background:${fo(e.colorRgb)};`}),Z(`strong`,{},`${e.callsign}${t?` (You)`:``}`));let a=Z(`span`,{className:`badge`},e.computePoolEnabled?`Pool: ${e.caps?.hasWebGpu?`GPU`:`CPU`} · ${e.caps?.cores||1}c`:`Pool Off`);r.append(i,a);let o=Z(`div`,{className:`ws-mp-roster-sub`},`Bench: ${e.activeBenchId||`bench:shared-main`} · Mode: ${e.workMode||`shared`}${e.simMode?` · SIM`:` · CAD`}`);n.append(r,o),xe.appendChild(n)};c({callsign:n.callsign,colorRgb:n.colorRgb,computePoolEnabled:n.computePoolEnabled,caps:n.selfCaps,activeBenchId:n.activeBenchId,workMode:n.workMode,simMode:!1},!0);for(let e of n.peers)c(e,!1);let l=n.benches||[];Te.textContent=`${l.length} bench${l.length===1?``:`es`}`,Ee.replaceChildren();let u=typeof t==`function`&&t()?.parts?.length||0;for(let e of l){let t=e.benchId===n.activeBenchId,r=e.ownerPeerId===n.selfId,i=e.kind===`shared`||r||e.editableByAll,a=Z(`div`,{className:`ws-mp-roster-item${t?` active-bench`:``}`}),o=Z(`div`,{className:`ws-mp-roster-top`}),s=Z(`div`,{className:`ws-mp-roster-name`});s.append(Z(`span`,{className:`ws-mp-dot`,style:`background:${fo(e.colorRgb)};`}),Z(`strong`,{},e.kind===`shared`?`Shared Main Bench`:`${e.ownerCallsign}'s Bench`));let c=e.kind===`shared`?`SHARED COLLAB`:e.editableByAll?`OPEN COLLAB`:`SOLO LOCK`;o.append(s,Z(`span`,{className:`badge`},c));let l=t?Math.max(e.partCount,u):e.partCount,d=Z(`div`,{className:`ws-mp-roster-sub`},`Origin (${e.origin[0].toFixed(1)}, ${e.origin[2].toFixed(1)}) m · ${l} parts · rev ${e.revision}${e.hasLiveSim?` · LIVE SIM`:``}`),f=Z(`div`,{className:`ws-mp-roster-acts`});f.appendChild(Z(`button`,{className:`btn`,type:`button`,"data-bench-act":`warp`,"data-bench-id":e.benchId},`⌖ Warp`)),!t&&i&&f.appendChild(Z(`button`,{className:`btn primary`,type:`button`,"data-bench-act":`switch`,"data-bench-id":e.benchId},`Enter Bench`)),!t&&e.partCount>0&&f.appendChild(Z(`button`,{className:`btn cyan`,type:`button`,"data-bench-act":`copy`,"data-bench-id":e.benchId},`Copy Here`)),a.append(o,d,f),Ee.appendChild(a)}}function Ae(e){return g=!!e,y.classList.toggle(`hidden`,!g),v.classList.toggle(`hidden`,!g),v.setAttribute(`aria-hidden`,g?`false`:`true`),g&&(ke(),S.focus?.({preventScroll:!0})),typeof m==`function`&&m(g),g}return S.addEventListener(`click`,()=>Ae(!1),_),v.addEventListener(`click`,()=>Ae(!1),_),window.addEventListener(`keydown`,e=>{g&&e.key===`Escape`&&(e.preventDefault(),Ae(!1))},_),ke(),Object.freeze({schema:lo,isOpen:()=>g,open:()=>Ae(!0),close:()=>Ae(!1),toggle:()=>Ae(!g),refresh:ke,dispose(){g=!1;try{y.remove()}catch{}try{v.remove()}catch{}}})}var mo=0;function ho({label:e,min:t,max:n,step:r,value:i,formatVal:a=String,onInput:o,commitOnRelease:s=!1,signal:c}){let l=document.createElement(`div`);l.className=`field-row`;let u=document.createElement(`div`);u.className=`dt-header`;let d=document.createElement(`label`),f=document.createElement(`output`);f.className=`badge`;let p=document.createElement(`div`);p.className=`lab-range-fields`;let m=document.createElement(`input`),h=document.createElement(`input`);m.type=`range`,h.type=`number`,m.id=`ws-lab-range-`+ ++mo,h.id=m.id+`-value`,h.required=!0,h.setAttribute(`aria-label`,e+` value`),d.textContent=e,d.htmlFor=m.id,f.htmlFor.add(m.id,h.id);for(let e of[m,h])e.min=String(t),e.max=String(n),e.value=String(i),e.disabled=t===n;m.step=String(r),h.step=r===1?`1`:`any`,u.append(d,f),p.append(m,h),l.append(u,p);function g(e){let t=a(e);f.textContent=t,m.setAttribute(`aria-valuetext`,t)}let _=Number(i);function v(e){_!==e&&(_=e,o(e))}return g(_),m.addEventListener(`input`,()=>{h.value=m.value,g(m.valueAsNumber),s||v(m.valueAsNumber)},{signal:c}),m.addEventListener(`change`,()=>{h.value=m.value,g(m.valueAsNumber),v(m.valueAsNumber)},{signal:c}),h.addEventListener(`keydown`,e=>{e.key===`Escape`&&(e.preventDefault(),h.value=String(_),h.blur()),e.key===`Enter`&&(e.preventDefault(),h.reportValidity()&&h.blur())},{signal:c}),h.addEventListener(`change`,()=>{if(!h.reportValidity()){h.value=String(_);return}m.value=h.value,g(m.valueAsNumber),v(m.valueAsNumber)},{signal:c}),l}function go(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function _o({device:e,canvas:t,existingContext:n=null,existingFormat:r=null,isLightTheme:i=()=>!1,onApplyCameraPose:a=null,onStateChange:o=null,showToast:s=()=>{},signal:l=null}={}){let u=!1,d=`tokamak`,f=`iter-q10`,p=!1,m=250,h=!0,g=!0,_=!1,v=`auto`,y=null,b=E(null,`auto`),x=5.3,S=0,C=0,D=!1,O=!1,k=null,A=null,j=null,M=new Float32Array,ee=Promise.resolve(),te=Promise.resolve(),ne=0,re=!1,P=[],ie=[],ae=[],F=[],oe=[],se=null,I=null,ce=null,le=null,ue=null,de=null,L=null,fe=null,pe=null,me=null,he=null,ge=null,_e=null,ve=null,ye=new Map,be=null;function xe(){P.length=0,ie.length=0,ae.length=0,F.length=0,oe.length=0,M=new Float32Array}function Se(e){e&&Promise.allSettled([ee,te]).then(()=>{try{e.dispose?.()}catch{}})}function Ce(){return A||D||!e||!t||(A=hr(e,t,{existingContext:n,existingFormat:r})),A}async function we(){O||(k||=(async()=>{try{y=await T(),b=E(y,v)}catch{y=null}br(N());let e=new Map,t=0;await _r(new c({artifactCache:{async put(n){t+=1;let r=`ulg-workshop-nuclear://closure/${n.closureId||`item`}#${t}`;return e.set(r,n),r},async get(t){return e.get(t)??null},async has(t){return e.has(t)}}})),O=!0})(),await k)}function Te(e){let t=String(e||``).trim();return t&&er.has(t)?er.get(t):t&&ur.includes(t)?sr.find(e=>e.facility===t)||sr[0]:er.get(f)||sr[0]}function Ee(e){let t=ar(e);return a?.(t),t}function De(t){d=t.facility,f=t.id,t.cutawayDeg!==void 0&&(m=t.cutawayDeg);let n=j;xe(),j=nr(e,t,b.id),Se(n),t.autoTriggerAz5&&typeof j.triggerAz5Scram==`function`&&j.triggerAz5Scram(),x=Number(t.toroidalFieldB0T??t.dipoleFieldT??0),Ee(t),se&&Me(se),Ne(j.getTelemetry(),{recordHistory:!1}),o?.(Be())}function R(t={}){let n=Te(f),r=j?.getStateParams?.()||{},i={...n,...r,...t,facility:d};if(d===`accelerator`&&t.species!==void 0){let e=String(r.species||n.species||``).toLowerCase(),a=String(t.species).toLowerCase(),o=e===Zn.ELECTRON,s=a===Zn.ELECTRON;if(s!==o){let e=s?{bendingRadiusM:3096.175,dipoleFieldT:.1126,quadGradientTM:4.5,rfVoltageMV:4200}:{bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16};t.bendingRadiusM===void 0&&(i.bendingRadiusM=e.bendingRadiusM),t.dipoleFieldT===void 0&&(i.dipoleFieldT=e.dipoleFieldT),t.quadGradientTM===void 0&&(i.quadGradientTM=e.quadGradientTM),t.rfVoltageMV===void 0&&(i.rfVoltageMV=e.rfVoltageMV)}}let a=j;xe(),j=nr(e,i,b.id),Se(a),x=Number(i.toroidalFieldB0T??i.dipoleFieldT??0),se&&Ae(),Ne(j.getTelemetry(),{recordHistory:!1}),o?.(Be())}function Oe(e,t,n,r,i,a,o){return ho({label:e,min:t,max:n,step:r,value:i,formatVal:a,signal:l,onInput(e){o(e),j&&Ne(j.getTelemetry(),{recordHistory:!1})}})}function z(e,t,n,r,i=null){let a=go(`div`,{className:`field-row`});a.appendChild(go(`label`,{},e));let o={"aria-label":e};i&&(o.id=i);let s=go(`select`,o);for(let[e,r]of t){let t=go(`option`,{value:e},r);e===n&&(t.selected=!0),s.appendChild(t)}return s.addEventListener(`change`,()=>{r(s.value),j&&Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l}),a.appendChild(s),a}function ke(e,t,n,r=null){let i=go(`label`,{className:`note-muted`,style:`display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;`});i.appendChild(go(`span`,{},e));let a={type:`checkbox`};r&&(a.id=r);let o=go(`input`,a);return o.checked=!!t,o.addEventListener(`change`,()=>{n(!!o.checked),j&&Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l}),i.appendChild(o),i}function Ae(){if(!I||!j)return;I.replaceChildren();let e=j.getStateParams();if(d===`tokamak`)I.appendChild(z(`Fusion Fuel Channel`,[[vr.DT,`D + T → ⁴He + n (17.589 MeV)`],[vr.DD,`D + D → ³He+n / T+p (3.651 MeV)`],[vr.DHe3,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>j.setRuntimeParams({fuel:e}),`ws-nuc-fuel`)),I.appendChild(Oe(`Toroidal Field B₀`,0,16,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{x=e,j.setRuntimeParams({toroidalFieldB0T:e})})),I.appendChild(Oe(`Plasma Current I_p`,0,24,.5,e.plasmaCurrentMA,e=>`${e.toFixed(1)} MA`,e=>j.setRuntimeParams({plasmaCurrentMA:e}))),I.appendChild(Oe(`Electron Density n_e`,.2,3.5,.05,e.electronDensity1e20,e=>`${e.toFixed(2)}×10²⁰`,e=>j.setRuntimeParams({electronDensity1e20:e}))),I.appendChild(Oe(`Aux Heating (NBI+ECRH)`,0,150,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>j.setRuntimeParams({auxHeatingMW:e}))),I.appendChild(Oe(`3D Vessel Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e}));else if(d===`stellarator`)I.appendChild(z(`Fusion Fuel Channel`,[[vr.DT,`D + T → ⁴He + n (17.589 MeV)`],[vr.DD,`D + D → ³He+n / T+p (3.651 MeV)`],[vr.DHe3,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>j.setRuntimeParams({fuel:e}),`ws-nuc-fuel`)),I.appendChild(Oe(`Modular Coil Field B₀`,0,12,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{x=e,j.setRuntimeParams({toroidalFieldB0T:e})})),I.appendChild(Oe(`Rotational Transform ι`,.35,1.75,.02,e.iotaEdge,e=>e.toFixed(2),e=>j.setRuntimeParams({iotaEdge:e}))),I.appendChild(Oe(`Helical Ripple ε_eff`,.004,.1,.002,e.effectiveRippleEps,e=>`${(e*100).toFixed(1)}%`,e=>j.setRuntimeParams({effectiveRippleEps:e}))),I.appendChild(Oe(`Aux ECRH Heating`,0,120,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>j.setRuntimeParams({auxHeatingMW:e}))),I.appendChild(Oe(`3D Twisted Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e}));else if(d===`accelerator`){let t=String(e.species||``).toLowerCase()===Zn.ELECTRON;I.appendChild(z(`Beam Particle Species`,[[Zn.PROTON,`Protons (p⁺ + p⁺ · 938 MeV)`],[Zn.ELECTRON,`Electrons / Positrons (e⁻ + e⁺ · γ⁴)`],[Zn.LEAD208,`Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)`]],e.species,e=>R({species:e}),`ws-nuc-species`)),I.appendChild(Oe(`Dipole Field B`,0,t?.5:14,t?2e-4:.01,e.dipoleFieldT,e=>`${t||e<1?e.toFixed(4):e.toFixed(2)} T`,e=>{x=e,j.setRuntimeParams({dipoleFieldT:e})})),I.appendChild(Oe(`FODO Quadrupole G`,0,t?15:360,t?.25:5,e.quadGradientTM,e=>`${t||e<20?e.toFixed(1):Math.round(e)} T/m`,e=>j.setRuntimeParams({quadGradientTM:e}))),I.appendChild(Oe(`Nb RF Cavity Voltage`,0,4500,2,e.rfVoltageMV,e=>`${Math.round(e)} MV`,e=>j.setRuntimeParams({rfVoltageMV:e}))),I.appendChild(Oe(`Dipole Magnet Quench`,0,100,2,Math.round(e.dipoleQuenchFrac*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({dipoleQuenchFrac:e/100}))),I.appendChild(ke(`Counter-Rotating Collisions (IP1/IP2)`,e.collidingMode,e=>j.setRuntimeParams({collidingMode:e})))}else if(d===`rbmk`){let t=go(`div`,{className:`grid-2`}),n=go(`button`,{className:`btn`,type:`button`,id:`btn-ws-rbmk-raise`},`▲ Raise RR (−10%)`);n.addEventListener(`click`,()=>{j.nudgeControlRods(-.1),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l});let r=go(`button`,{className:`btn`,type:`button`,id:`btn-ws-rbmk-lower`},`▼ Lower RR (+10%)`);r.addEventListener(`click`,()=>{j.nudgeControlRods(.1),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l}),t.appendChild(n),t.appendChild(r),I.appendChild(t);let i=go(`button`,{className:`btn danger`,type:`button`,id:`btn-ws-rbmk-az5`},`☢ PRESS AZ-5 EMERGENCY SCRAM`);i.addEventListener(`click`,()=>{j.triggerAz5Scram(),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l}),I.appendChild(i),I.appendChild(Oe(`Manual Rods (RR · Top)`,0,100,1,Math.round((e.rrRodIns??e.rodInsertionFrac)*100),e=>`${Math.round(e)}%`,e=>{j.setRuntimeParams({autoRegulatorEnabled:!1,rodInsertionFrac:e/100})})),I.appendChild(Oe(`Bottom Short Rods (USP)`,0,100,1,Math.round((e.uspRodIns??.28)*100),e=>`${Math.round(e)}%`,e=>{j.setRuntimeParams({uspInsertionFrac:e/100})})),I.appendChild(ke(`Auto Power Regulator (LAC-LAR)`,e.autoRegulatorEnabled,e=>j.setRuntimeParams({autoRegulatorEnabled:e}))),I.appendChild(ke(`1986 Graphite-Tipped Rods`,e.graphiteTippedRods,e=>j.setRuntimeParams({graphiteTippedRods:e}))),I.appendChild(Oe(`Left Loop MCPs`,0,150,5,Math.round((e.leftPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({leftPumpFlowFrac:e/100}))),I.appendChild(Oe(`Right Loop MCPs`,0,150,5,Math.round((e.rightPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({rightPumpFlowFrac:e/100}))),I.appendChild(Oe(`Steam Condenser Temp`,120,540,10,Math.round(e.condenserTempK),e=>`${Math.round(e)} K`,e=>j.setRuntimeParams({condenserTempK:e}))),I.appendChild(Oe(`3D Facility Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e})),I.appendChild(ke(`Live 3D Transport Neutrons`,h,e=>{h=e}))}else if(d===`msr`){let t=go(`div`,{className:`grid-2`}),n=go(`button`,{className:e.stationBlackout?`btn`:`btn cyan`,type:`button`,id:`btn-ws-msr-blackout`},e.stationBlackout?`⚡ Restore Power`:`⚡ Blackout`);n.addEventListener(`click`,()=>{j.getStateParams().stationBlackout?j.setRuntimeParams({stationBlackout:!1,freezePlugCoolingOn:!0,pumpFlowFrac:1}):j.triggerStationBlackout(),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l});let r=e.freezePlugCoolingOn!==!1,i=go(`button`,{className:r?`btn danger`:`btn`,type:`button`,id:`btn-ws-msr-drain`},r?`🔥 Melt Freeze Plug`:`❄ Refreeze Plug`);i.addEventListener(`click`,()=>{j.getStateParams().freezePlugCoolingOn===!1?j.setRuntimeParams({freezePlugCoolingOn:!0}):j.triggerFreezePlugDrain(),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l}),t.appendChild(n),t.appendChild(i),I.appendChild(t),I.appendChild(Oe(`Grid Load Demand (HX)`,50,900,10,Math.round(e.gridLoadDemandMW),e=>`${Math.round(e)} MWth`,e=>j.setRuntimeParams({gridLoadDemandMW:e}))),I.appendChild(Oe(`FLiBe Salt Pump Flow`,0,150,5,Math.round(e.pumpFlowFrac*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({pumpFlowFrac:e/100}))),I.appendChild(Oe(`Online He ¹³⁵Xe Sparge`,0,100,5,Math.round(e.xeSpargeRate*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({xeSpargeRate:e/100}))),I.appendChild(Oe(`3D Vessel Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e}))}I.appendChild(ke(`3D Vessel Stress X-Ray Overlay`,_,e=>{_=e},`chk-ws-nuc-xray`)),I.appendChild(ke(`Unified Machine Telemetry`,g,e=>{g=e,Ae()}));let t=d===`tokamak`||d===`stellarator`||d===`accelerator`,n=j?.getWorld?.(),r=d===`accelerator`?`${n?.beamParticleCount||0} beam`:t?`${n?.tracerCount||0} α`:`${n?.grid?.cellCount||0} cells`,i=mr(d,j);if(_e&&(_e.textContent=`${t?b.id.toUpperCase():`FIXED GRID`} · ${r} · ${i.elementCount} tri`),t){let e=tr(E(y,`auto`).id);I.appendChild(z(`PeerCompute Particle Fidelity`,[[`auto`,`Auto (${e.tracers} α / ${e.beam} Beam)`],[`mobile-compact`,`Mobile Compact (256 α · 1,024 Beam)`],[`balanced`,`Balanced (512 α · 2,048 Beam)`],[`workstation`,`Workstation High (1,024 α · 4,096 Beam)`],[`ultra`,`Ultra Max (2,048 α · 8,192 Beam)`]],v,e=>{v=e,b=E(y,v),De(Te(f))},`ws-nuc-fidelity`))}if(g&&$n(d)){I.appendChild(Oe(`Cryo He Magnet Cooling`,0,150,5,Math.round(i.cryoCoolPowerFrac*100),e=>`${Math.round(e)}%`,e=>{j.setRuntimeParams({cryoCoolPowerFrac:e/100})}));let e=go(`div`,{className:`grid-2`}),t=go(`button`,{className:`btn danger`,type:`button`,id:`btn-ws-nuc-quench`},`⚡ Test Coil Quench`);t.addEventListener(`click`,()=>{j.triggerCoilQuench?.(),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l});let n=go(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-cryo`},`❄ Restore Cryo`);n.addEventListener(`click`,()=>{j.restoreCryo?.(),d===`tokamak`||d===`stellarator`?j.setRuntimeParams({toroidalFieldB0T:x}):d===`accelerator`&&j.setRuntimeParams({dipoleFieldT:x,dipoleQuenchFrac:0}),Ae(),Ne(j.getTelemetry(),{recordHistory:!1})},{signal:l}),e.appendChild(t),e.appendChild(n),I.appendChild(e)}let a=go(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-bench`},y?.benchmark?.overallScore?`⚡ Re-Benchmark GPU (${Math.round(y.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`);a.addEventListener(`click`,async()=>{a.disabled=!0,a.textContent=`Benchmarking…`;try{y=await w({force:!0}),b=E(y,v),De(Te(f))}catch{a.disabled=!1,a.textContent=`⚡ Benchmark GPU`}},{signal:l}),I.appendChild(a)}function je(e,t){if(e){e.replaceChildren();for(let[n,r]of t||[]){let t=go(`span`,{style:`display:inline-flex;align-items:center;gap:3px;`}),i=go(`i`,{style:`display:inline-block;width:7px;height:7px;border-radius:50%;background:${n};`});t.appendChild(i),t.appendChild(document.createTextNode(r)),e.appendChild(t)}}}function Me(e){if(se=e,!e)return;e.replaceChildren();let t=pr[d]||pr.tokamak,n=Te(f),r=go(`div`,{className:`grid-3`,"aria-label":`Nuclear Infrastructure Facilities`});ye=new Map;for(let e of ur){let t=pr[e],n=go(`button`,{className:`btn${e===d?` primary active`:``}`,type:`button`,"data-ws-nuc-fac":e,style:`font-size:9.5px;padding:4px 4px;min-height:26px;`},`${t.icon} ${t.shortLabel}`);n.addEventListener(`click`,()=>{let t=sr.find(t=>t.facility===e);t&&De(t)},{signal:l}),ye.set(e,n),r.appendChild(n)}e.appendChild(r);let i=go(`div`,{className:`field-row`});i.appendChild(go(`label`,{},t.presetsTitle)),be=go(`select`,{id:`sel-ws-nuc-preset`,"aria-label":`Nuclear Facility Scenario`});for(let e of sr.filter(e=>e.facility===d)){let t=go(`option`,{value:e.id},`${e.name} [${e.tag}]`);e.id===f&&(t.selected=!0),be.appendChild(t)}be.addEventListener(`change`,()=>{De(Te(be.value))},{signal:l}),i.appendChild(be),e.appendChild(i),ge=go(`div`,{className:`note-muted`},n.summary),e.appendChild(ge);let a=go(`div`,{className:`grid-4`});ve=go(`button`,{className:`btn primary`,type:`button`,id:`btn-ws-nuc-play`},p?`▶ Play`:`⏸ Pause`),ve.addEventListener(`click`,()=>{p=!p,ve.textContent=p?`▶ Play`:`⏸ Pause`,o?.(Be())},{signal:l});let s=go(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-step`},`⏭ Step`);s.addEventListener(`click`,async()=>{p=!0,ve&&(ve.textContent=`▶ Play`),await Le(2)},{signal:l});let c=go(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-reset`},`↺ Reset`);c.addEventListener(`click`,()=>De(Te(f)),{signal:l});let u=go(`button`,{className:`btn cyan`,type:`button`,id:`btn-ws-nuc-cam`,title:`Refit camera to active nuclear facility`},`⌖ Fit`);u.addEventListener(`click`,()=>Ee(Te(f)),{signal:l}),a.appendChild(ve),a.appendChild(s),a.appendChild(c),a.appendChild(u),e.appendChild(a);let m=go(`div`,{className:`row`,style:`justify-content:space-between;`});ce=go(`span`,{className:`badge`,id:`ws-nuc-status`},`INIT`),_e=go(`span`,{className:`muted`,style:`font-size:9px;`},`AUTO`),m.appendChild(ce),m.appendChild(_e),e.appendChild(m),le=go(`div`,{className:`tel-grid`}),e.appendChild(le),I=go(`div`,{className:`part-form`}),e.appendChild(I),Ae(),ue=go(`div`,{className:`tel-grid`}),e.appendChild(ue),de=go(`div`,{className:`note-muted`,style:`font-weight:700;margin-top:4px;`},t.scope1Title),fe=go(`canvas`,{className:`ws-scale-lab-plot`,id:`ws-nuc-scope-1`,width:280,height:116}),me=go(`div`,{className:`row`,style:`font-size:9px;gap:6px;color:var(--muted);font-family:ui-monospace,monospace;`}),je(me,t.scope1Legend),L=go(`div`,{className:`note-muted`,style:`font-weight:700;margin-top:4px;`},t.scope2Title),pe=go(`canvas`,{className:`ws-scale-lab-plot`,id:`ws-nuc-scope-2`,width:280,height:116}),he=go(`div`,{className:`row`,style:`font-size:9px;gap:6px;color:var(--muted);font-family:ui-monospace,monospace;`}),je(he,t.scope2Legend),e.appendChild(de),e.appendChild(fe),e.appendChild(me),e.appendChild(L),e.appendChild(pe),e.appendChild(he)}function Ne(e,{recordHistory:t=!0}={}){if(!e||!u)return;let n=dr(d,e,j,{simulateMachineMaterials:g});if(ce&&(ce.textContent=n.statusText,ce.dataset.state=n.statusState),n.scope1TitleOverride&&de&&(de.textContent=n.scope1TitleOverride),le){le.replaceChildren();for(let[e,t]of n.hudChips){let n=go(`div`,{className:`tel-box`});n.appendChild(go(`span`,{className:`tel-k`},e)),n.appendChild(go(`span`,{className:`tel-v`},t)),le.appendChild(n)}}if(ue){ue.replaceChildren();for(let[e,t]of n.kvRows){let n=go(`div`,{className:`tel-box`});n.appendChild(go(`span`,{className:`tel-k`},e)),n.appendChild(go(`span`,{className:`tel-v`,style:`font-size:9.5px;`},t)),ue.appendChild(n)}}let r=!!i();if(d===`tokamak`)t&&(oe.push([e.coreTempKev,e.lawsonTriple]),oe.length>60&&oe.shift()),or(fe,j?.getEquilibrium?.(),e,M,r),gr(pe,e,oe,r);else if(d===`stellarator`)t&&(oe.push([e.coreTempKev,e.lawsonTriple]),oe.length>60&&oe.shift()),lr(fe,j?.getEquilibrium?.(),e,M,r),gr(pe,e,oe,r);else if(d===`accelerator`)t&&(P.push((e.beamSurvivalFrac||0)*100),ie.push(Math.min(100,Math.log10(1+(e.syncLossMeVPerTurn||0))*28)),ae.push(Math.min(100,(e.rmsEmittanceNorm||0)*100)),P.length>60&&(P.shift(),ie.shift(),ae.shift())),cr(fe,e,M,r),rr(pe,[{values:P,min:0,max:100,color:`#38bdf8`},{values:ie,min:0,max:100,color:`#facc15`},{values:ae,min:0,max:100,color:`#56f0b8`}],`Survival % · Log Sync Rad · Emittance`,null,``,r);else if(d===`rbmk`){let t=j?.getSkalaSnapshot?.();t&&(fr(fe,t,e,r),ir(pe,t,e,r))}else d===`msr`&&(t&&(P.push(e.saltTempK),ie.push(e.thermalPowerMW),ae.push((e.coreSaltFraction||0)*100),F.push((e.kEff||0)*100),P.length>60&&(P.shift(),ie.shift(),ae.shift(),F.shift())),rr(fe,[{values:P,min:550,max:1300,color:`#fb923c`},{values:ie,min:0,max:950,color:`#56f0b8`}],`Salt Temp (K) & Power (MWth)`,(Qn-550)/750,`${Math.round(Qn)} K Melt`,r),rr(pe,[{values:ae,min:0,max:100,color:`#56f0b8`},{values:ae.map(e=>100-e),min:0,max:100,color:`#facc15`},{values:F,min:0,max:120,color:`#c084fc`}],`Core Salt % vs Dump % & k_eff`,null,``,r))}async function Pe(e=null,t=null){if(D||(t&&(se=t),u=!0,Ce(),await we(),D||!u))return null;let n=Te(e||f);return De(n),s(`Loaded ${pr[n.facility].shortLabel}: ${n.name}`,2e3),Be()}function Fe(){if(!u&&!j)return;u=!1;let e=j;j=null,xe(),Se(e),o?.(Be())}function Ie(e=1/60){if(!u||p||!j||D||ne>0)return;ne+=1,C+=1,S+=Math.max(.001,Math.min(.05,Number(e)||1/60));let t=j,n=d,r=C%6==0||!t.getTelemetry().hasGpuTelemetry,i=n===`rbmk`?.024:n===`msr`?.032:.04,a=async()=>{try{if(D||!u||t!==j)return;let e=await yr(n,t,{readTelemetry:r,dtMacroS:i});r&&!D&&u&&t===j&&e&&Ne(e)}catch(e){!D&&t===j&&console.error(`[workshopNuclearFacilityLab] step error:`,e)}finally{ne=Math.max(0,ne-1)}};if(ee=ee.then(a,a),C%12==0&&!re&&typeof j.readParticleSample==`function`){re=!0;let e=j;te=e.readParticleSample(520).then(t=>{!D&&u&&e===j&&(M=t)}).catch(()=>{}).finally(()=>{re=!1})}}async function Le(e=2){if(!u||!j||D)return null;let t=j,n=d;ne+=1;let r=async()=>{try{let r=null;for(let i=0;i<e&&!(D||!u||t!==j);i+=1)r=await yr(n,t,{readTelemetry:i===e-1||i%4==3});if(!D&&u&&t===j&&typeof t.readParticleSample==`function`)try{let e=await t.readParticleSample(520);!D&&u&&t===j&&(M=e)}catch{}return t===j?r||t.getTelemetry():null}finally{ne=Math.max(0,ne-1)}},i=ee.then(r,r);ee=i.then(()=>{},()=>{});let a=await i;return a&&!D&&u&&t===j&&Ne(a),a}function Re({camera:e,lightMode:t=!1,lightsOut:n=!1,emSensor:r=null,timeS:i=null}={}){if(!u||!j||D)return!1;let a=Ce();return a?(a.render({facility:d,session:j,showFeaStressMesh:g&&_,showMachineOverlay:g&&_,showNeutrons:h,camera:e,cutawayDeg:m,lightMode:!!t,mainLights:!n,emSensor:r?.active?r:null,timeS:i??S}),!0):!1}function ze(e){if(!j)return null;e===`az5`&&typeof j.triggerAz5Scram==`function`?j.triggerAz5Scram():e===`raise-rods`&&typeof j.nudgeControlRods==`function`?j.nudgeControlRods(-.15):e===`lower-rods`&&typeof j.nudgeControlRods==`function`?j.nudgeControlRods(.15):e===`blackout`&&typeof j.triggerStationBlackout==`function`?j.triggerStationBlackout():e===`freeze-plug`&&typeof j.triggerFreezePlugDrain==`function`?j.triggerFreezePlugDrain():e===`coil-quench`&&typeof j.triggerCoilQuench==`function`?j.triggerCoilQuench():e===`restore-cryo`&&typeof j.restoreCryo==`function`&&(j.restoreCryo(),d===`tokamak`||d===`stellarator`?j.setRuntimeParams({toroidalFieldB0T:x}):d===`accelerator`&&j.setRuntimeParams({dipoleFieldT:x,dipoleQuenchFrac:0})),se&&Ae();let t=j.getTelemetry();return Ne(t,{recordHistory:!1}),t}function Be(){return{active:u,facility:d,presetId:f,paused:p,cutawayDeg:m,showNeutrons:h,showMachineOverlay:_,simulateMachineMaterials:g,hasSession:!!j,telemetry:j?j.getTelemetry():null,params:j?j.getStateParams():null,machineTelemetry:j?mr(d,j):null}}return{activate:Pe,deactivate:Fe,renderDockInto:e=>{u&&e&&(Me(e),j&&Ne(j.getTelemetry(),{recordHistory:!1}))},isActive:()=>u,getCameraPose:()=>ar(Te(f)),stepFrame:Ie,stepNow:Le,renderFrame:Re,triggerAction:ze,syncTheme:()=>{u&&j&&Ne(j.getTelemetry(),{recordHistory:!1})},getState:Be,dispose(){D=!0,u=!1;let e=j,t=A;j=null,A=null,xe(),Promise.allSettled([ee,te]).then(()=>{try{e?.dispose?.()}catch{}try{t?.dispose?.()}catch{}})}}}var vo=new Set([`frank-chiral`,`belousov-zhabotinsky`,`prebiotic-raf`]),Q=Object.freeze([Object.freeze({id:`materials`,label:`Materials`,icon:`⚛`,title:`Material Physics (Nuclear · Dirac-KS · Crystal MD · LLG Spin)`,modes:Object.freeze([Object.freeze({id:`nuclear-fission`,label:`Nuclear Fission Saddle (1 fm)`,scaleM:1e-15}),Object.freeze({id:`nuclear-tdse`,label:`Nuclear Alpha TDSE (1 fm)`,scaleM:1e-15}),Object.freeze({id:`atomic-orbital`,label:`Dirac-KS Atomic Orbital (1 Å)`,scaleM:1e-10}),Object.freeze({id:`crystal-md`,label:`WebGPU Crystal MD (1 nm)`,scaleM:1e-9}),Object.freeze({id:`spin-llg`,label:`3D LLG Spin Magnetism (1 nm)`,scaleM:1e-9})])}),Object.freeze({id:`organic`,label:`Organic`,icon:`⬡`,title:`Organic Chemistry (π-MO · Chirality · QEq Reactive MD · RD)`,modes:Object.freeze([Object.freeze({id:`sulflower-bearing`,label:`Sulflower Bearing C₁₆S₈@Calix[11]`,scaleM:1e-9}),Object.freeze({id:`benzene`,label:`Benzene 6π Aromatic (C₆H₆)`,scaleM:1e-10}),Object.freeze({id:`cyclobutadiene`,label:`Cyclobutadiene 4π Antiaromatic`,scaleM:1e-10}),Object.freeze({id:`naphthalene`,label:`Naphthalene 10π (C₁₀H₈)`,scaleM:1e-10}),Object.freeze({id:`butadiene`,label:`1,3-Butadiene Conjugated`,scaleM:1e-10}),Object.freeze({id:`adenine`,label:`Adenine Nucleobase (C₅H₅N₅)`,scaleM:1e-10}),Object.freeze({id:`cyclohexane`,label:`Cyclohexane Chair (C₆H₁₂)`,scaleM:1e-10}),Object.freeze({id:`butane`,label:`n-Butane Dihedral Rotor`,scaleM:1e-10}),Object.freeze({id:`l-alanine`,label:`L-Alanine (S) Chiral AA`,scaleM:1e-10}),Object.freeze({id:`d-alanine`,label:`D-Alanine (R) Enantiomer`,scaleM:1e-10}),Object.freeze({id:`ethanol`,label:`Ethanol Protic (C₂H₆O)`,scaleM:1e-10}),Object.freeze({id:`dimethyl-ether`,label:`Dimethyl Ether Isomer`,scaleM:1e-10}),Object.freeze({id:`ethanol-water-hbond`,label:`Ethanol–Water H-Bonds`,scaleM:1e-9}),Object.freeze({id:`sn2-walden`,label:`SN2 Walden Inversion (Cl⁻+CH₃Br)`,scaleM:1e-9}),Object.freeze({id:`diels-alder`,label:`Diels–Alder [4+2] Cycloaddition`,scaleM:1e-9}),Object.freeze({id:`acetic-acid`,label:`Acetic Acid pKa Titration`,scaleM:1e-10}),Object.freeze({id:`frank-chiral`,label:`Frank Chiral Breaking (128² RD)`,scaleM:1e-6}),Object.freeze({id:`belousov-zhabotinsky`,label:`BZ Chemical Spirals (128² RD)`,scaleM:1e-6}),Object.freeze({id:`prebiotic-raf`,label:`Prebiotic RAF Network (128² RD)`,scaleM:1e-6})])}),Object.freeze({id:`life`,label:`Bio Lab`,icon:`🧬`,title:`Biophysics & Emergent Life (Vivarium · Membranes · Folding · XNA · HH · Turing)`,modes:Object.freeze([Object.freeze({id:`organism-overview`,label:`3D Living Organism Vivarium (1 mm)`,scaleM:.001}),Object.freeze({id:`bio-mol-membrane`,label:`Native Membrane Biomolecule (1 Å)`,scaleM:1e-10}),Object.freeze({id:`amphipathic-helix-bundle`,label:`Protein α-Helix Folding (1 nm)`,scaleM:1e-9}),Object.freeze({id:`globular-hydrophobic-core`,label:`Enzyme Globule Folding (1 nm)`,scaleM:1e-9}),Object.freeze({id:`beta-hairpin-fold`,label:`β-Hairpin Sheet Fold (1 nm)`,scaleM:1e-9}),Object.freeze({id:`protocell-vesicle`,label:`3D Protocell Lipid Vesicle (1 µm)`,scaleM:1e-6}),Object.freeze({id:`lipid-bilayer`,label:`Fluid Lipid Bilayer Patch (1 µm)`,scaleM:1e-6}),Object.freeze({id:`lipid-soup`,label:`Amphiphile Self-Assembly (1 µm)`,scaleM:1e-6}),Object.freeze({id:`quasispecies-evolution`,label:`XNA Quasispecies & Eigen (1 µm)`,scaleM:1e-6}),Object.freeze({id:`excitable-spiral`,label:`Hodgkin–Huxley Spike Spirals (1 µm)`,scaleM:1e-6}),Object.freeze({id:`excitable-pulse`,label:`Metabolic Pacemaker Pulse (1 µm)`,scaleM:1e-6}),Object.freeze({id:`turing-spots`,label:`Turing Spots + 2K Cells (1 mm)`,scaleM:.001}),Object.freeze({id:`turing-labyrinth`,label:`Embryonic Stripes + 2K Cells (1 mm)`,scaleM:.001}),Object.freeze({id:`mitosis-division`,label:`Cellular Mitosis RD (1 mm)`,scaleM:.001})])}),Object.freeze({id:`nuclear`,label:`Nuclear`,icon:`☢`,title:`Nuclear Infrastructure (Tokamak · Stellarator · Collider · RBMK · Thorium MSR)`,modes:Object.freeze(sr.map(e=>Object.freeze({id:e.id,label:`[${e.facility.toUpperCase()}] ${e.name}`,scaleM:10,facility:e.facility})))})]),yo=new Map(Q.map(e=>[e.id,e]));function bo(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function xo(e=null){if(!e||typeof e!=`object`)return{Z:26,A:56,symbol:`Fe`,label:`Fe-56`,fromPart:!1};let t=String(e.isotope||``).trim().match(/^([A-Za-z]{1,3})[-\s]?(\d{1,3})$/);if(t){let e=d(t[1]);if(e>=1&&e<=118){let n=Math.max(e,Math.min(310,Math.trunc(Number(t[2]))));return{Z:e,A:n,symbol:p(e),label:`${p(e)}-${n}`,fromPart:!0}}}let n=String(e.material||``).trim(),r=d(n);if(r>=1&&r<=118){let e=g(r);return{Z:r,A:e,symbol:p(r),label:`${p(r)}-${e}`,fromPart:!0}}let i=n.match(/[A-Z][a-z]?/g)||[],a=26,o=!1;for(let e of i){let t=d(e);t>=1&&t<=118&&(!o||t>a)&&(a=t,o=!0)}let s=g(a);return{Z:a,A:s,symbol:p(a),label:o?`${p(a)}-${s} (from ${n})`:`Fe-56`,fromPart:o}}function So(e=1,t=null){let n=Number.isFinite(e)&&e>0?e:1,r=Math.log10(n),i=xo(t),a=Xe(n,2);if(r<=-12.5){let e=i.Z>=90;return{regimeId:`nuclear`,regimeLabel:`Nuclear Scale`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:e?`nuclear-fission`:`nuclear-tdse`},chips:[{domain:`materials`,modeId:`nuclear-fission`,label:`⚛ ${i.symbol}-${i.A} Fission`,primary:e},{domain:`materials`,modeId:`nuclear-tdse`,label:`⚛ ${i.symbol}-${i.A} TDSE`,primary:!e}]}}return r<=-9.5?{regimeId:`atomic`,regimeLabel:`Atomic & Molecular Bonding`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:`atomic-orbital`},chips:[{domain:`materials`,modeId:`atomic-orbital`,label:`⚛ ${i.symbol} Dirac-KS`,primary:!0},{domain:`organic`,modeId:`benzene`,label:`⬡ Benzene 6π`,primary:!1},{domain:`life`,modeId:`bio-mol-membrane`,label:`🧬 Biomolecule`,primary:!1}]}:r<=-7.5?{regimeId:`nano`,regimeLabel:`Nanoscale · Crystal · Organic · Folding`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:`crystal-md`},chips:[{domain:`materials`,modeId:`crystal-md`,label:`⚛ ${i.symbol} Crystal MD`,primary:!0},{domain:`materials`,modeId:`spin-llg`,label:`⚛ 3D Spin LLG`,primary:!1},{domain:`organic`,modeId:`sulflower-bearing`,label:`⬡ Sulflower Bearing`,primary:!1},{domain:`life`,modeId:`amphipathic-helix-bundle`,label:`🧬 Protein Fold`,primary:!1}]}:r<=-4.5?{regimeId:`micro`,regimeLabel:`Microscale · Membranes · XNA · RD`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`life`,modeId:`protocell-vesicle`},chips:[{domain:`life`,modeId:`protocell-vesicle`,label:`🧬 Protocell Vesicle`,primary:!0},{domain:`life`,modeId:`excitable-spiral`,label:`🧬 HH Nerve Spiral`,primary:!1},{domain:`life`,modeId:`quasispecies-evolution`,label:`🧬 XNA Eigen`,primary:!1},{domain:`organic`,modeId:`belousov-zhabotinsky`,label:`⬡ BZ Spirals`,primary:!1}]}:r<=-1.5?{regimeId:`milli`,regimeLabel:`Millimeter · Organisms & Morphogenesis`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`life`,modeId:`organism-overview`},chips:[{domain:`life`,modeId:`organism-overview`,label:`🧬 3D Bio Vivarium`,primary:!0},{domain:`life`,modeId:`turing-spots`,label:`🧬 Turing + 2K Cells`,primary:!1},{domain:`materials`,modeId:`crystal-md`,label:`⚛ ${i.symbol} MD`,primary:!1}]}:{regimeId:r>3.5?`astro`:`macro`,regimeLabel:r>3.5?`Planetary to Cosmic Scale`:`Lab Bench & Industrial Scale`,scaleM:n,scaleLabel:a,autoActivate:!1,primary:null,chips:[{domain:`materials`,modeId:`atomic-orbital`,label:`⚛ ${i.symbol} Materials`,primary:!1},{domain:`organic`,modeId:`sulflower-bearing`,label:`⬡ Organic Lab`,primary:!1},{domain:`life`,modeId:`organism-overview`,label:`🧬 Bio Lab`,primary:!1},{domain:`nuclear`,modeId:`iter-q10`,label:`☢ Nuclear Lab`,primary:!1}]}}function Co(e,{title:t=``,series:n=[],xMin:r=0,xMax:i=1,yMin:a=0,yMax:o=1,vMarker:s=null,light:c=!1}={}){if(!e)return;let l=e.getContext(`2d`);if(!l)return;let u=e.width,d=e.height;l.fillStyle=c?`#f4f0e8`:`#050b14`,l.fillRect(0,0,u,d);let f=Math.max(10,u-26-8),p=Math.max(10,d-16-14),m=Math.max(1e-9,i-r),h=Math.max(1e-9,o-a),g=e=>26+(e-r)/m*f,_=e=>16+p-(e-a)/h*p;l.strokeStyle=c?`rgba(20,40,35,0.14)`:`rgba(140,180,220,0.14)`,l.lineWidth=1;for(let e=0;e<=3;e+=1){let t=16+e/3*p;l.beginPath(),l.moveTo(26,t),l.lineTo(u-8,t),l.stroke()}if(s!=null&&Number.isFinite(s)){let e=g(s);l.save(),l.strokeStyle=c?`#b45309`:`#facc15`,l.setLineDash([3,3]),l.beginPath(),l.moveTo(e,16),l.lineTo(e,16+p),l.stroke(),l.restore()}for(let e of n)if(!(!e.pts||e.pts.length<2)){l.strokeStyle=e.color||(c?`#0c7a57`:`#56f0b8`),l.lineWidth=e.width||1.8,l.beginPath();for(let t=0;t<e.pts.length;t+=1){let n=g(e.pts[t][0]),r=_(Math.max(a,Math.min(o,e.pts[t][1])));t===0?l.moveTo(n,r):l.lineTo(n,r)}l.stroke()}l.fillStyle=c?`#15221e`:`#c8e4dc`,l.font=`bold 9.5px ui-monospace, monospace`,l.fillText(t,6,11)}function wo({device:e,canvas:t=null,existingContext:n=null,existingFormat:r=null,dockMountEl:i=null,scaleStripEl:a=null,viewportBarEl:o=null,autoCheckboxEl:s=null,headerBtnEl:c=null,getScaleM:l=()=>1,getCameraTarget:u=null,getSelectedPart:d=()=>null,isLightTheme:f=()=>!1,onSnapScale:m=null,onApplyCameraPose:_=null,onFocusDockTab:v=null,onStateChange:y=null,showToast:w=()=>{},signal:T=null}={}){let E=e&&t?_o({device:e,canvas:t,existingContext:n,existingFormat:r,isLightTheme:f,onApplyCameraPose:_,onStateChange:()=>{k===`nuclear`&&y?.(Ht())},showToast:w,signal:T}):null,D=null,O=!1,k=null,A=null,j=!0,M=!1,ee=null,te=!1,N=[0,.35,0],ne=1,re=0,P=!1,ie=!1,ae=!1,F=26,oe=56,se=null,I=null,ce=.62,le=null,ue=null,de=null,L=null,fe=3,pe=2,me=0,he=0,ge=!0,_e=null,ve=null,ye=null,be=300,xe=0,Se=null,Ce=null,we=300,Te=.5,Ee=!1,De=1,R=null,Oe=null,z=null,ke=null,Ae=null,je=null,Me=null,Ne=300,Pe=78.4,Fe=7,Ie=!1,Le=!0,Re=0,ze=0,Be=0,Ve=1,He=!0,Ue=.45,We=1.85,Ge=.16,Ke=0,qe=jr(Ar[0]),Je=(qe.species||[]).find(e=>e.kingdom===`fauna`)||qe.species?.[0]||null,Ye=Je?Nr(Je,qe):null,B=null,Xe=`vivarium`,Ze=null,Qe=null,$e=null,et=null,tt=0,nt=0,rt=0,it=null,at=1.85,ot=300,st=8,ct=`HPPHH+PHHPPHH-PHPPPHHPPHH+PHHPPHH-PP`,lt=300,ut=1.95,dt=1.45,ft=.025,pt=4.5,mt=120,ht=.95,gt=1.6,V=[],_t=[],vt=null,H=null,yt=null,bt=null,xt=null;function St(e){return e===`organism-overview`?`vivarium`:String(e||``).startsWith(`bio-mol-`)?`molecule`:e===`lipid-soup`||e===`protocell-vesicle`||e===`lipid-bilayer`?`membrane`:e===`amphipathic-helix-bundle`||e===`globular-hydrophobic-core`||e===`beta-hairpin-fold`?`fold`:e===`quasispecies-evolution`?`evo`:e===`excitable-spiral`||e===`excitable-pulse`?`hh`:`morph`}function Ct(){try{de?.destroy?.()}catch{}de=null,L=null;try{ve?.destroy?.()}catch{}ve=null,ye=null;try{Se?.destroy?.()}catch{}Se=null,Ce=null;try{je?.dispose?.()}catch{}je=null;try{Me?.dispose?.()}catch{}if(Me=null,z?.pointsBuffer)try{z.pointsBuffer.destroy()}catch{}z=null;try{B?.dispose?.()}catch{}if(B=null,Ze?.pointsBuffer)try{Ze.pointsBuffer.destroy()}catch{}Ze=null,tt=0,nt=0,rt=0}function wt(){e&&(Qe||=e.createBuffer({label:`ws-iv-viv-solid`,size:49152*48,usage:40}),$e||=e.createBuffer({label:`ws-iv-viv-glass`,size:4096*48,usage:40}),et||=e.createBuffer({label:`ws-iv-viv-beads`,size:256*48,usage:136}))}function Tt(){if(!B||Xe!==`vivarium`||!e)return;wt();let t=B.buildFrameBuffers(),n=Math.min(4096,t.glassVertCount||0),r=Math.min(256,t.beadCount||0);if(it?.vertsF32&&it.vertCount>0){let n=Math.floor(Math.min(4092,t.envVertCount||0,t.solidVertCount||0)/3)*3,r=Math.floor(Math.min(49152-n,it.vertCount)/3)*3;n>0&&e.queue.writeBuffer(Qe,0,t.solidF32.subarray(0,n*12)),r>0&&e.queue.writeBuffer(Qe,n*48,it.vertsF32.subarray(0,r*12)),tt=n+r}else{let n=Math.floor(Math.min(49152,t.solidVertCount||0)/3)*3;n>0&&e.queue.writeBuffer(Qe,0,t.solidF32.subarray(0,n*12)),tt=n}n>0&&e.queue.writeBuffer($e,0,t.glassF32.subarray(0,n*12)),r>0&&e.queue.writeBuffer(et,0,t.beadsF32.subarray(0,r*12)),nt=n,rt=r}function Et(){if(!e)return;pe=Math.max(0,Math.min(fe-1,pe)),me=Math.max(-pe,Math.min(pe,me));let t=I?.atom||null,n=null;if(Array.isArray(t?.orbitalWavefunctions)&&Array.isArray(t?.orbitals)){let e=t.orbitals.findIndex(e=>e.n===fe&&e.l===pe);e>=0&&t.orbitalWavefunctions[e]&&(n=t.orbitalWavefunctions[e])}_e=Ur(e,{Z:F,n:fe,l:pe,m:me,pointCount:48e3,rGrid:t?.radialGrid?.r||null,orbitalU:n,screeningExchange:!0,relativisticSpinOrbit:ge,colorMode:he,reuseBuffer:_e?.pointsBuffer||null})}function Dt(){e&&(le=h(F,oe),ue=b(e,{Z:F,A:oe},{beta2:A===`nuclear-fission`?ce:0,dim:28,reuseBuffer:ue?.buffer||null}))}async function Ot(t,n){let r=await Hr(e,F,{massNumberA:oe,runNuclearGpuVolume:!1,runLiveMd:!1,returnOrbitalWavefunctions:t===`atomic-orbital`});if(n!==re||ae)return;se=r.bundle,I=r.visualData;let i=se.nuclear;if(oe=i.A,t===`nuclear-fission`)le=h(F,oe),ce=Math.min(1.25,Math.max(.2,le.saddleBeta||.65)),Dt();else if(t===`nuclear-tdse`)Dt(),de=Vr(e,I?.nuclear||i),L=await de.stepBatch(12);else if(t===`atomic-orbital`){let e=I?.atom?.orbitals,t=(Array.isArray(e)&&e.length>0?e[e.length-1]:null)||se.electronic?.valenceShell||{n:F<=2?1:F<=10?2:F<=18?3:4,l:F<=4?0:F<=20?1:2};fe=Math.max(1,Math.min(6,Math.trunc(Number(t.n)||3))),pe=Math.max(0,Math.min(fe-1,Math.trunc(Number(t.l)||0))),me=0,Et()}else if(t===`crystal-md`){let t=I?.bulk||{},n=I?.thermo?.potential||{},r=Math.max(1,Number(i.atomicMassU||oe||28)),a=Math.max(20,Number(se.thermodynamic?.meltingPointK||600));be=Math.round(Math.max(40,Math.min(a*.55,450)));let o=C({crystalStructure:t.crystalStructure||`fcc`,cellsVec:[3,3,3],latticeConstantA:n.mdLatticeConstantA||Math.max(2.5,Number(t.latticeConstantA||3.6)),massU:r,temperatureK:be}),s=Math.min(Number(n.rcutA)||6,.48*Math.min(...o.boxLengthsA));ve=S(e,{...o,potentialModel:n.potentialModel||`lj`,epsilonEv:n.epsilonEv??.15,sigmaOrR0A:n.sigmaOrR0A??o.rNearestNeighborA/1.12246,alphaOrLambda:n.alphaOrLambda??1,rcutA:s,eamAEv:n.eamAEv??0,eamBeta:n.eamBeta??0,swGamma:n.swGamma??0,dtFs:Math.min(2,Math.max(.45,.09*Math.sqrt(r))),targetTemperatureK:be,thermostatCouplingFs:18,meltingPointK:a,bulkModulusGPa:Math.max(1,Number(t.bulkModulusPa||4e10)/1e9),cohesiveEnergyEv:Math.max(.05,Number(t.cohesiveEnergyEv||2))}),ye=await ve.stepBatch(8,{readTelemetry:!0,temperatureK:be})}else t===`spin-llg`&&(Se=Wr(e,se.electromagnetic||{},se.mechanical||{},{nx:6,ny:6,nz:6,temperatureK:we,fieldBZTesla:Te}),Se.stepSync(12,{temperatureK:we,fieldBZTesla:Te,collectObsOnLast:!0}),Ce=await Se.readTelemetry())}async function kt(t,n,r=null){if(vo.has(t))R=null,Oe=null,ke=null,Ae=null,Me=Or(e,{width:128,height:128,mode:t,kInhib:We,feedRate:Ge}),await Me.step({dt:.16,substeps:24,readTelemetry:!0});else{if(R=r||Br(t),Oe=await Ir(e,R),n!==re||ae)return;Re=Oe?.piAtomCount>0?Oe.homoIndex??0:0,Le=t!==`sulflower-bearing`&&(Oe?.piAtomCount||0)>0,Oe?.piAtomCount>0&&(z=Lr(e,R,Oe,{moIndex:Re})),ke=Rr(R,{dielectricEr:Pe}),Ae=Dr(R,Fe,Pe),Be=0,je=Sr(e,{graph:R,temperatureK:Ne,dielectricEr:Pe}),R.rotorMeta?.kind===`molecular-bearing`&&je.setReactionProgress(Ue),await je.step({dt:.012,substeps:6,readTelemetry:!0})}}async function At(t,n){Xe=St(t),Ye=Je?Nr(Je,qe):null;let r=Ye;if(Xe===`vivarium`){B=Mr(Je,qe),it=null,B.step(.02),Tt();let t=Je?.developmentalGenome;t&&Pr(e,t,{gridDim:36,turingDim:16,turingSteps:20,maxVerts:36e3,scaleOut:t.kingdom===`flora`?2.1:t.kingdom===`fungi`?1.85:2.15,offset:[0,t.medium===`buoyant`||t.medium===`aerial`||t.medium===`aquatic`?-.45:-1.86,0],formatMode:0}).then(e=>{ae||n!==re||Xe!==`vivarium`||e?.vertsF32&&e.vertCount>0&&(it=e,Tt())}).catch(()=>{})}else if(Xe===`molecule`){let i=r?.molecules?.[t]||r?.molecules?.[`bio-mol-membrane`]||{graph:Br(`l-alanine`)};B=Sr(e,{graph:i.graph,temperatureK:r?.baseTempK??300,dielectricEr:r?.dielectricEr??78.4}),await B.step({dt:.014,substeps:6,readTelemetry:!0});try{let t=await Ir(e,i.graph);t?.piAtomCount>=2&&n===re&&!ae&&(Ze=Lr(e,i.graph,t,{moIndex:t.homoIndex??0,pointCount:4096}))}catch{}}else if(Xe===`membrane`){let n=t===`protocell-vesicle`?`vesicle`:t===`lipid-bilayer`?`bilayer`:`soup`;B=Cr(e,{lipidCount:n===`vesicle`?280:240,initMode:n,hydrophobicCoupling:at,temperatureK:ot,osmoticPressure:0,solventPolarity:r?.solventPolarity??1,isMonolayer:!!r?.isMonolayer}),await B.step({dt:.015,substeps:8,readTelemetry:!0})}else if(Xe===`fold`)ct=wr[t]?.sequence||r?.foldSeq||ct,B=Tr(e,{sequence:ct,temperatureK:lt,hydrophobicCoupling:ut,hBondStrength:dt,dielectricEr:r?.dielectricEr??78.4}),await B.step({dt:.014,substeps:12,readTelemetry:!0});else if(Xe===`evo`)B=xr(e,{populationCount:1024,mutationRateMu:ft,selectionBeta:pt,temperatureK:r?.baseTempK??310}),await B.step({substeps:6,readTelemetry:!0});else if(Xe===`hh`)B=Er(e,{width:128,height:128,initSpiral:t!==`excitable-pulse`,pacemakerMode:t===`excitable-pulse`,gNa:mt,gK:36,deltaPsiMv:160,deltaPh:1,uncouplerLeak:0}),await B.step({dt:.025,substeps:16,readTelemetry:!0});else{let n=kr[t]?t:`turing-spots`,r=kr[n];B=Fr(e,{width:128,height:128,agentCount:2048,regimeId:n,feedF:r.F,killK:r.k,v0Propel:ht,chemoGain:gt}),B.setDiffusionRatio(2),await B.step({substeps:24,readTelemetry:!0})}}async function jt(t,n=null,{snapScale:r=!1,syncPart:i=!0,focusDock:a=!1,customGraph:o=null}={}){if(ae||!e)return Ht();let s=yo.get(t);if(!s)return Ht();let c=n&&s.modes.some(e=>e.id===n)?n:s.modes[0].id,f=s.modes.find(e=>e.id===c),p=++re;if(i&&t===`materials`){let e=xo(d());e.fromPart&&(F=e.Z,oe=e.A)}if(O=!0,k=t,A=c,P=!0,V=[],_t=[],Ct(),t!==`nuclear`&&E?.deactivate?.(),r&&t!==`nuclear`&&f?.scaleM&&m){te=!0;try{m(f.scaleM)}finally{te=!1}}ne=Math.max(1e-16,Number(l())||Number(f?.scaleM)||1);let h=typeof u==`function`?u():null;N=Array.isArray(h)&&h.length>=3&&h.every(Number.isFinite)?[h[0],h[1],h[2]]:[0,.38*ne,0],ee=So(l(),d()).regimeId,a&&v&&v(),Lt(),Rt();try{t===`materials`?await Ot(c,p):t===`organic`?await kt(c,p,o):t===`life`?await At(c,p):t===`nuclear`&&(E?await E.activate(n||c,D):w(`Nuclear Infrastructure Lab requires a live WebGPU canvas.`))}catch(e){console.error(`[ws-scale-lab-init-error]`,e),w(`Scale Lab init error: ${e?.message||e}`)}return p!==re||ae?Ht():(P=!1,t!==`nuclear`&&(Lt(),Ft()),Rt(),y?.(Ht()),Ht())}function Mt({silent:e=!1}={}){return O?(++re,P=!1,O=!1,k=null,A=null,ee=So(l(),d()).regimeId,Ct(),E?.deactivate?.(),Lt(),Rt(),y?.(Ht()),e||w(`In-volume Scale Lab cleared`,1400),Ht()):Ht()}async function Nt(t=1/60){if(O&&k===`nuclear`){j&&E?.stepFrame?.(t);return}if(!O||!j||P||ie||ae||!e)return;ie=!0;let n=re;try{if(k===`materials`){if(A===`nuclear-fission`)ce=(ce+t*.24)%1.28,Dt();else if(A===`nuclear-tdse`&&de){let e=await de.stepBatch(8,{nonBlocking:!0});e&&n===re&&(L=e,e.stepCount>=1200&&de.resetWavepacket())}else if(A===`crystal-md`&&ve){let e=await ve.stepBatch(4,{readTelemetry:!0,temperatureK:be,nonBlocking:!0});e&&n===re&&(ye=e,V.push(Number(e.temperatureK)||be),_t.push(Number(e.msdA2)||0),V.length>60&&(V.shift(),_t.shift()))}else if(A===`spin-llg`&&Se){Ee&&(Te+=De*.08,Te>=5&&(Te=5,De=-1),Te<=-5&&(Te=-5,De=1)),Se.stepSync(6,{temperatureK:we,fieldBZTesla:Te,collectObsOnLast:!0});let e=await Se.readTelemetry({nonBlocking:!0});e&&n===re&&(Ce=e,V.push(Number(e.mz)||0),_t.push(Te),V.length>80&&(V.shift(),_t.shift()))}}else if(k===`organic`){if(je){let e=je;if((A===`sn2-walden`||A===`diels-alder`)&&He&&(Be+=Ve*.008,Be>=1&&(Be=1,Ve=-1),Be<=0&&(Be=0,Ve=1),e.setReactionProgress(Be)),await e.step({dt:.012,substeps:3,readTelemetry:!0}),n!==re||ae||je!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.instTempK)||Ne),V.length>60&&V.shift())}else if(Me){let e=Me;if(await e.step({dt:.16,substeps:6,readTelemetry:!0}),n!==re||ae||Me!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.localChiralPurity)||0),_t.push(Number(t.globalEnantiomericExcess)||0),V.length>60&&(V.shift(),_t.shift()))}}else if(k===`life`&&B){let e=B;if(Xe===`vivarium`){e.step(Math.min(.05,t)),Tt();let n=e.getTelemetry();n&&(V.push(Number(n.kleiberWatts)||0),V.length>60&&V.shift())}else if(Xe===`molecule`)await e.step({dt:.014,substeps:3,readTelemetry:!0});else if(Xe===`membrane`){if(await e.step({dt:.015,substeps:4,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.meanTailCoordination)||0),_t.push(Number(t.radialHeadOrder)||0),V.length>60&&(V.shift(),_t.shift()))}else if(Xe===`fold`){if(await e.step({dt:.014,substeps:6,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.radiusOfGyrationA)||0),V.length>60&&V.shift())}else if(Xe===`evo`){if(await e.step({substeps:3,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.meanFitness)||0),V.length>60&&V.shift())}else if(Xe===`hh`){if(await e.step({dt:.025,substeps:6,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.peakVoltageMv)||-65),V.length>60&&V.shift())}else{if(await e.step({substeps:6,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(V.push(Number(t.patternContrast)||0),V.length>60&&V.shift())}}n===re&&!ae&&Ft()}catch(e){n===re&&!ae&&console.error(`[ws-scale-lab-step-error]`,e)}finally{ie=!1}}function Pt(){if(!O||!k||k===`nuclear`)return null;let e=Math.max(1e-16,Number(ne)||Number(l())||1),t=[N[0],Math.max(N[1],.58*e),N[2]];if(k===`materials`){if((A===`nuclear-fission`||A===`nuclear-tdse`)&&ue?.buffer)return{centerWorldM:t,scaleToWorldM:.62*e,volume3d:{buffer:ue.buffer,dim:ue.dim,boxHalfLocal:1,densityScale:2.35}};if(A===`atomic-orbital`&&_e?.pointsBuffer)return{centerWorldM:t,scaleToWorldM:.72*e,pointCloud:{buffer:_e.pointsBuffer,count:_e.pointCount,pointSizeLocal:.013,opacity:.075,colorA:he===1?[.1,.84,1,1]:[.22,.76,1,1],colorB:he===1?[1,.24,.64,1]:[.76,.26,.98,1]}};if(A===`crystal-md`&&ve?.positionsBuffer){let n=ve.boxLengthsA||[10,10,10],r=Math.max(4,n[0],n[1],n[2]);return{centerWorldM:t,scaleToWorldM:1.15*e/r,mdAtoms:{positionsBuffer:ve.positionsBuffer,velocitiesBuffer:ve.velocitiesBuffer,atomCount:ve.atomCount,boxLengthsA:n,atomicZ:F,radiusLocal:Math.max(.45,(ve.rNearestNeighborA||2.6)*.34),colorMode:xe,tempScaleK:Math.max(300,Number(se?.thermodynamic?.meltingPointK||900))}}}if(A===`spin-llg`&&Se){let n=Se.dims||[6,6,6],r=Math.max(2,n[0],n[1],n[2]);return{centerWorldM:t,scaleToWorldM:1.2*e/r,spinLattice:{spinsBuffer:Se.getActiveSpinsBuffer(),dims:n,spacingLocal:.92}}}return null}if(k===`organic`){if(je){let n=A===`sulflower-bearing`?18:8.5;return{centerWorldM:t,scaleToWorldM:1.35*e/n,organicMol:{atomsBuffer:je.getResidentAtomsBuffer(),atomCount:je.atomCount,bondsBuffer:je.getResidentBondsBuffer(),bondCount:je.bondCount,piCloudBuffer:z?.pointsBuffer||null,piCloudCount:z?.pointCount||0,showPiMo:Le,espBlend:Ie?.92:0,repStyle:ze,sphereScale:1,piPointSize:.18}}}if(Me){let t=A===`frank-chiral`?0:A===`belousov-zhabotinsky`?1:2;return{centerWorldM:[N[0],Math.max(N[1]-.14*e,.14*e),N[2]],scaleToWorldM:1.55*e/13,spatialField:{fieldBuffer:Me.getResidentFieldBuffer(),fieldMode:t,fieldW:128,fieldH:128}}}return null}if(k===`life`&&B){let n=Je?.primaryRgb||[.22,.85,.62],r=Je?.secondaryRgb||[.92,.68,.24];if(Xe===`vivarium`&&Qe&&tt>0){let t=B.getTelemetry?.();return{centerWorldM:[N[0],Math.max(N[1],.52*e),N[2]],scaleToWorldM:1.35*e/5.5,bioEntities:{solidMeshBuffer:Qe,solidMeshVertCount:tt,glassMeshBuffer:$e,glassMeshVertCount:nt,beadsBuffer:et,beadCount:rt,linkMode:0,linkCount:0,sphereScale:.72,orgTintA:[n[0],n[1],n[2],Number(t?.arousal??.2)],orgTintB:[r[0],r[1],r[2],Number(Je?.developmentalGenome?.gaitFreqHz??1.25)]}}}return Xe===`molecule`?{centerWorldM:t,scaleToWorldM:1.25*e/9,organicMol:{atomsBuffer:B.getResidentAtomsBuffer(),atomCount:B.atomCount,bondsBuffer:B.getResidentBondsBuffer(),bondCount:B.bondCount,piCloudBuffer:Ze?.pointsBuffer||null,piCloudCount:Ze?.pointCount||0,showPiMo:!0,espBlend:0,repStyle:0,sphereScale:1,piPointSize:.17}}:Xe===`membrane`?{centerWorldM:t,scaleToWorldM:1.4*e/15,bioEntities:{beadsBuffer:B.getResidentBeadsBuffer(),beadCount:B.beadCount,linkMode:2,linkCount:B.lipidCount*2,clipZ:st>=7.8?999:st,sphereScale:1,orgTintA:[n[0],n[1],n[2],.45],orgTintB:[r[0],r[1],r[2],0]}}:Xe===`fold`?{centerWorldM:t,scaleToWorldM:1.35*e/14,bioEntities:{beadsBuffer:B.getResidentResiduesBuffer(),beadCount:B.residueCount,linkMode:1,linkCount:Math.max(0,B.residueCount-1),clipZ:999,sphereScale:1.12,orgTintA:[n[0],n[1],n[2],.35],orgTintB:[r[0],r[1],r[2],0]}}:Xe===`evo`?{centerWorldM:t,scaleToWorldM:1.4*e/14,bioEntities:{beadsBuffer:B.getResidentPopulationBuffer(),beadCount:B.populationCount,linkMode:0,linkCount:0,clipZ:999,sphereScale:1.18,orgTintA:[n[0],n[1],n[2],.5],orgTintB:[r[0],r[1],r[2],.33]}}:Xe===`hh`?{centerWorldM:[N[0],Math.max(N[1]-.14*e,.14*e),N[2]],scaleToWorldM:1.55*e/13,spatialField:{fieldBuffer:B.getResidentFieldBuffer(),fieldMode:3,fieldW:B.width||128,fieldH:B.height||128,orgTintA:[n[0],n[1],n[2],.55],orgTintB:[r[0],r[1],r[2],0]}}:{centerWorldM:[N[0],Math.max(N[1]-.14*e,.14*e),N[2]],scaleToWorldM:1.55*e/16,spatialField:{fieldBuffer:B.getResidentFieldBuffer(),fieldMode:4,fieldW:B.width||128,fieldH:B.height||128,orgTintA:[n[0],n[1],n[2],.72],orgTintB:[r[0],r[1],r[2],0]},bioEntities:{beadsBuffer:B.getResidentAgentsBuffer(),beadCount:B.agentCount,linkMode:0,linkCount:0,clipZ:999,sphereScale:.95,orgTintA:[n[0],n[1],n[2],.72],orgTintB:[r[0],r[1],r[2],0]}}}return null}function Ft(){if(!O)return;let e=f(),t=[];if(k===`materials`){let n=p(F),r=se?.nuclear;if(A===`nuclear-fission`&&le){t.push([`Nuclide`,`${n}-${oe} (Z=${F})`]),t.push([`E_B / A`,`${(r?.bindingPerNucleonMeV??0).toFixed(3)} MeV`]),t.push([`Fissility x`,`${(le.fissility??0).toFixed(3)}`]),t.push([`Barrier / β₂`,`${(le.barrierMeV??0).toFixed(2)} MeV · ${ce.toFixed(2)}`]);let i=Array.from(le.betas||[],(e,t)=>[e,le.deltaEMeV?.[t]??0]),a=i.map(e=>e[1]);Co(vt,{title:`Bohr-Wheeler ΔE(β₂) · ${n}-${oe}`,series:[{pts:i,color:e?`#0c7a57`:`#56f0b8`}],xMin:0,xMax:1.35,yMin:Math.min(-25,...a),yMax:Math.max(10,...a)*1.15,vMarker:ce,light:e})}else if(A===`nuclear-tdse`){if(t.push([`Nuclide`,`${n}-${oe}`]),t.push([`Q_eff`,`${(L?.qEffMeV??0).toFixed(2)} MeV`]),t.push([`P_inside`,`${((L?.pInside??1)*100).toFixed(1)}%`]),t.push([`P_tunneled`,`${((L?.pTunneled??0)*100).toFixed(2)}%`]),L?.rGridFm){let t=L.rGridFm,r=L.potRawMeV,i=L.prob,a=Math.max(1e-6,...i);Co(vt,{title:`Nuclear TDSE V(r) & |ψ|² · ${n}-${oe}`,series:[{pts:Array.from(t,(e,t)=>[e,r[t]]),color:`#f59e0b`},{pts:Array.from(t,(e,t)=>[e,i[t]/a*28]),color:`#38bdf8`}],xMin:0,xMax:t[t.length-1]||30,yMin:-40,yMax:35,light:e})}}else if(A===`atomic-orbital`){let r=[`s`,`p`,`d`,`f`,`g`,`h`][pe]||String(pe),i=Number(se?.atomic?.totalEnergyHa);t.push([`Atom / Orbital`,`${n} (Z=${F}) · ${fe}${r} m=${me}`]),t.push([`Dirac-KS E_tot`,Number.isFinite(i)?`${i.toFixed(1)} Ha`:se?.atomic?.configurationString||`—`]),t.push([`GPU Points`,`${_e?.pointCount||0}`]),t.push([`Extent / Nodes`,`${(_e?.rExtentBohr??0).toFixed(2)} a₀ · ${_e?.radialNodeCount??0}`]);let a=I?.atom?.radialGrid?.r,o=I?.atom?.radialGrid?.rho;if(a&&o){let t=[],r=1e-4;for(let e=0;e<a.length&&!(a[e]>10);e+=2){let n=a[e]*a[e]*o[e];n>r&&(r=n),t.push([a[e],n])}Co(vt,{title:`Dirac-KS Radial 4πr²ρ(r) · ${n}`,series:[{pts:t,color:`#38bdf8`}],xMin:0,xMax:10,yMin:0,yMax:r*1.15,light:e})}}else A===`crystal-md`?(t.push([`Crystal`,`${n} · ${ve?.atomCount||0} atoms`]),t.push([`T_inst / T_m`,`${Math.round(ye?.temperatureK??be)} K / ${Math.round(se?.thermodynamic?.meltingPointK??600)} K`]),t.push([`Pressure`,`${(ye?.pressureGPa??0).toFixed(2)} GPa`]),t.push([`MSD`,`${(ye?.msdA2??0).toFixed(3)} Å²`]),Co(vt,{title:`WebGPU MD Temperature T(t) · ${n}`,series:[{pts:V.map((e,t)=>[t,e]),color:`#f59e0b`}],xMin:0,xMax:Math.max(10,V.length),yMin:0,yMax:Math.max(400,...V)*1.15,light:e})):A===`spin-llg`&&(t.push([`Phase`,`${Se?.params?.magneticPhase||`paramagnetic`}`]),t.push([`M_z / |M|`,`${(Ce?.mz??0).toFixed(3)} / ${(Ce?.mMag??0).toFixed(3)}`]),t.push([`T / B_z`,`${Math.round(we)} K · ${Te.toFixed(2)} T`]),t.push([`Spins`,`${Se?.spinCount||216} (3D sLLG)`]),Co(vt,{title:`3D sLLG Magnetization M_z(t) · ${n}`,series:[{pts:V.map((e,t)=>[t,e]),color:`#38bdf8`}],xMin:0,xMax:Math.max(10,V.length),yMin:-1.1,yMax:1.1,light:e}))}else if(k===`organic`){if(je&&R){let n=je.getTelemetry();t.push([`Molecule`,`${R.formula} (${R.atomCount} atoms)`]),t.push([`HOMO–LUMO`,Oe?.piAtomCount?`${Oe.homoLumoGapEv.toFixed(2)} eV`:`${Math.round(n?.instTempK||Ne)} K`]),t.push([`QEq Dipole`,`${(ke?.dipoleDebye??0).toFixed(2)} D · Q=${(Ae?.netChargeAtPh??0).toFixed(2)}`]),t.push([`Bonds / H-B`,`${n?.activeBondCount||0} cov · ${n?.hBondCount||0} H-b`]);let r=Array.from({length:29},(e,t)=>{let n=t*.5;return[n,Dr(R,n,Pe).netChargeAtPh]});Co(vt,{title:`QEq Titration Q(pH) · ${R.formula}`,series:[{pts:r,color:`#38bdf8`}],xMin:0,xMax:14,yMin:-2.2,yMax:2.2,vMarker:Fe,light:e})}else if(Me){let n=Me.getTelemetry();t.push([`Mode`,A]),t.push([`Chiral Purity`,`${((n?.localChiralPurity??0)*100).toFixed(1)}%`]),t.push([`Global ee`,`${((n?.globalEnantiomericExcess??0)*100).toFixed(1)}%`]),t.push([`k_inhib / Feed`,`${We.toFixed(2)} · ${Ge.toFixed(2)}`]),Co(vt,{title:`128² Autocatalytic Purity & ee(t)`,series:[{pts:V.map((e,t)=>[t,e]),color:`#38bdf8`},{pts:_t.map((e,t)=>[t,Math.abs(e)]),color:`#f472b6`}],xMin:0,xMax:Math.max(10,V.length),yMin:0,yMax:1.05,light:e})}}else if(k===`life`&&B){let n=B.getTelemetry?.()||{};t.push([`Organism`,`${Je?.speciesName||`Specimen`}`]),t.push([`World`,`${qe?.worldName||`Earth`} (${qe?.solventFormula||`H2O`})`]),Xe===`vivarium`?(t.push([`Metabolism`,`${(n.kleiberWatts??0).toFixed(2)} W · ${Math.round(n.chamberTempK??288)} K`]),t.push([`Arousal`,`${((n.arousal??0)*100).toFixed(0)}% · ${Je?.morphClass||``}`])):Xe===`membrane`?(t.push([`Tail Coord`,`${(n.meanTailCoordination??0).toFixed(2)} nbrs`]),t.push([`Head Order`,`${(n.radialHeadOrder??0).toFixed(3)}`])):Xe===`fold`?(t.push([`R_g`,`${(n.radiusOfGyrationA??0).toFixed(2)} Å`]),t.push([`k_cat / k_0`,`${(n.catalyticRateBoost??1).toFixed(1)}×`])):Xe===`evo`?(t.push([`Mean Fitness`,`${(n.meanFitness??0).toFixed(3)}`]),t.push([`Mutation μ`,`${ft.toFixed(3)} (μ_c≈0.112)`])):Xe===`hh`?(t.push([`Peak V_m`,`${(n.peakVoltageMv??-65).toFixed(1)} mV`]),t.push([`ATP Rate`,`${(n.atpSynthaseRate??0).toFixed(2)}`])):Xe===`morph`?(t.push([`Contrast`,`${(n.patternContrast??0).toFixed(3)}`]),t.push([`Agents`,`${B.agentCount||2048} cells`])):(t.push([`Atoms`,`${B.atomCount||0}`]),t.push([`Bonds`,`${n.activeBondCount||0} cov`]));let r=V.length?V:[0,1];Co(vt,{title:`Live Bio Trajectory (${Xe})`,series:[{pts:V.map((e,t)=>[t,e]),color:e?`#0c7a57`:`#34d399`}],xMin:0,xMax:Math.max(10,V.length),yMin:Math.min(0,...r),yMax:Math.max(1,...r)*1.15,light:e})}if(H){H.replaceChildren();for(let[e,n]of t){let t=bo(`div`,{className:`tel-box`});t.appendChild(bo(`span`,{className:`tel-k`},e)),t.appendChild(bo(`span`,{className:`tel-v`},n)),H.appendChild(t)}}}function It(e,t){e.appendChild(ho({...t,signal:T}))}function Lt(){if(!i)return;i.replaceChildren();let e=bo(`div`,{className:`ws-slab-dom-row`});for(let t of Q){let n=O&&k===t.id,r=bo(`button`,{className:`btn${n?` active`:``}`,type:`button`,"data-slab-domain":t.id,"aria-pressed":String(n),title:t.title},t.label);r.addEventListener(`click`,()=>{let e=So(l(),d()).chips.find(e=>e.domain===t.id);jt(t.id,e?.modeId||t.modes[0].id,{snapScale:!e&&t.id!==`nuclear`,syncPart:!0})},{signal:T}),e.appendChild(r)}if(!c&&O){let t=bo(`button`,{className:`btn`,type:`button`,"data-slab-domain":`off`},`Stop lab`);t.addEventListener(`click`,()=>Mt(),{signal:T}),e.appendChild(t)}if(i.appendChild(e),!O){D=null;let e=So(l(),d());i.appendChild(bo(`div`,{className:`note-muted`},`Choose a lab to run in the viewport at ${e.scaleLabel}. The suggested lab follows the current scale and selected part.`));return}if(k===`nuclear`){D=bo(`div`,{className:`part-form`,id:`ws-nuc-dock-body`}),i.appendChild(D),E?.isActive?.()?E.renderDockInto(D):D.appendChild(bo(`div`,{className:`note-muted`},`Initializing Nuclear Infrastructure WebGPU facility…`));return}D=null;let t=yo.get(k),n=bo(`div`,{className:`field-row`});n.appendChild(bo(`label`,{for:`sel-ws-scale-lab-mode`},`${t.label} mode`)),bt=bo(`select`,{id:`sel-ws-scale-lab-mode`,"aria-label":`In-Volume Scale Lab Mode`});for(let e of t.modes){let t=bo(`option`,{value:e.id},e.label);e.id===A&&(t.selected=!0),bt.appendChild(t)}bt.addEventListener(`change`,()=>{jt(k,bt.value,{snapScale:!0,syncPart:!1})},{signal:T}),n.appendChild(bt),i.appendChild(n);let r=bo(`div`,{className:`grid-3`}),a=bo(`button`,{className:`btn primary`,type:`button`},j?`⏸ Pause`:`▶ Play`);a.addEventListener(`click`,()=>{j=!j,a.textContent=j?`⏸ Pause`:`▶ Play`},{signal:T});let o=bo(`button`,{className:`btn`,type:`button`},`↺ Reset`);o.addEventListener(`click`,()=>{jt(k,A,{snapScale:!1,syncPart:!1})},{signal:T});let s=bo(`button`,{className:`btn cyan`,type:`button`,title:`Sync Z/A from selected Workshop part`},`⟳ Part`);if(s.addEventListener(`click`,()=>{let e=xo(d());F=e.Z,oe=e.A,jt(k,A,{snapScale:!1,syncPart:!0}),w(`Synced ${e.label} into in-volume ${t.label} lab`,1600)},{signal:T}),r.appendChild(a),r.appendChild(o),r.appendChild(s),i.appendChild(r),yt=bo(`div`,{className:`part-form`}),k===`materials`){if(It(yt,{label:`Element Z (1..118)`,commitOnRelease:!0,min:1,max:118,step:1,value:F,formatVal:e=>`Z=${Math.round(e)} (${p(Math.round(e))})`,onInput:e=>{F=Math.round(e),oe=g(F),jt(`materials`,A,{snapScale:!1,syncPart:!1})}}),A===`nuclear-fission`)It(yt,{label:`Quadrupole Deformation β₂`,min:0,max:1.32,step:.02,value:ce,formatVal:e=>e.toFixed(2),onInput:e=>{ce=e,j=!1,Dt(),Ft()}});else if(A===`atomic-orbital`){It(yt,{label:`Principal Quantum n`,commitOnRelease:!0,min:1,max:6,step:1,value:fe,formatVal:e=>`n=${Math.round(e)}`,onInput:e=>{fe=Math.round(e),pe=Math.min(pe,fe-1),me=Math.max(-pe,Math.min(pe,me)),Et(),Lt(),Ft()}}),It(yt,{label:`Angular Momentum l`,commitOnRelease:!0,min:0,max:Math.max(0,fe-1),step:1,value:pe,formatVal:e=>`l=${Math.round(e)} (${[`s`,`p`,`d`,`f`,`g`,`h`][Math.round(e)]||``})`,onInput:e=>{pe=Math.round(e),me=Math.max(-pe,Math.min(pe,me)),Et(),Lt(),Ft()}}),It(yt,{label:`Magnetic Quantum m`,min:-pe,max:pe,step:1,value:me,formatVal:e=>`m=${Math.round(e)}`,onInput:e=>{me=Math.round(e),Et(),Ft()}});let e=bo(`div`,{className:`grid-2`}),t=bo(`button`,{className:`btn${he===1?` active`:``}`,type:`button`},he===1?`±ψ Phase`:`Radial Shells`);t.addEventListener(`click`,()=>{he^=1,Et(),Lt()},{signal:T});let n=bo(`button`,{className:`btn${ge?` active`:``}`,type:`button`},ge?`Dirac Rel: ON`:`Dirac Rel: OFF`);n.addEventListener(`click`,()=>{ge=!ge,Et(),Lt()},{signal:T}),e.appendChild(t),e.appendChild(n),yt.appendChild(e)}else if(A===`crystal-md`){It(yt,{label:`MD Temperature T`,min:20,max:4e3,step:20,value:be,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{be=Math.round(e)}});let e=bo(`div`,{className:`grid-2`}),t=bo(`button`,{className:`btn${xe===1?` active`:``}`,type:`button`},xe===1?`Color: Thermal`:`Color: PBR`);t.addEventListener(`click`,()=>{xe^=1,Lt()},{signal:T});let n=bo(`button`,{className:`btn`,type:`button`},`Apply 4% Strain`);n.addEventListener(`click`,()=>{ve?.setExperimentMode?.(x.STRAIN),ve?.applyStrain?.({strainX:.04,shearXY:0})},{signal:T}),e.appendChild(t),e.appendChild(n),yt.appendChild(e)}else if(A===`spin-llg`){It(yt,{label:`Spin Temp T`,min:10,max:1800,step:10,value:we,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{we=Math.round(e)}}),It(yt,{label:`External Field B_z`,min:-5,max:5,step:.1,value:Te,formatVal:e=>`${e.toFixed(1)} T`,onInput:e=>{Te=e}});let e=bo(`button`,{className:`btn${Ee?` active`:``}`,type:`button`},Ee?`Hysteresis Sweep: ON`:`Hysteresis Sweep: OFF`);e.addEventListener(`click`,()=>{Ee=!Ee,Lt()},{signal:T}),yt.appendChild(e)}}else if(k===`organic`)if(vo.has(A))It(yt,{label:`Chiral Antagonism k_inhib`,min:0,max:3,step:.05,value:We,formatVal:e=>e.toFixed(2),onInput:e=>{We=e,Me?.setKInhib?.(e)}}),It(yt,{label:`Feedstock Flux`,min:0,max:.45,step:.01,value:Ge,formatVal:e=>e.toFixed(2),onInput:e=>{Ge=e,Me?.setFeedRate?.(e)}});else{It(yt,{label:`Temperature T`,min:40,max:1e3,step:10,value:Ne,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{Ne=e,je?.setTemperatureK?.(e)}}),It(yt,{label:`Solvent Dielectric ε_r`,min:1,max:80,step:.5,value:Pe,formatVal:e=>e.toFixed(1),onInput:e=>{Pe=e,je?.setDielectricEr?.(e),R&&(ke=Rr(R,{dielectricEr:Pe}),Ae=Dr(R,Fe,Pe)),Ft()}}),It(yt,{label:`Solution pH`,min:0,max:14,step:.2,value:Fe,formatVal:e=>e.toFixed(1),onInput:e=>{Fe=e,R&&(Ae=Dr(R,Fe,Pe)),Ft()}}),A===`sulflower-bearing`&&It(yt,{label:`Bearing Torque τ`,min:0,max:1.5,step:.05,value:Ue,formatVal:e=>e.toFixed(2),onInput:e=>{Ue=e,je?.setReactionProgress?.(e)}}),(A===`sn2-walden`||A===`diels-alder`)&&It(yt,{label:`Reaction Drive ξ`,min:0,max:1,step:.02,value:Be,formatVal:e=>e.toFixed(2),onInput:e=>{Be=e,He=!1,je?.setReactionProgress?.(e)}});let e=bo(`div`,{className:`grid-3`}),t=bo(`button`,{className:`btn${Le?` active`:``}`,type:`button`},`π-MO`);t.addEventListener(`click`,()=>{Le=!Le,Lt()},{signal:T});let n=bo(`button`,{className:`btn${Ie?` active`:``}`,type:`button`},`ESP QEq`);n.addEventListener(`click`,()=>{Ie=!Ie,Lt()},{signal:T});let r=bo(`button`,{className:`btn`,type:`button`},`🪞 R↔S`);r.addEventListener(`click`,()=>{R&&jt(`organic`,A,{snapScale:!1,syncPart:!1,customGraph:zr(R)})},{signal:T}),e.appendChild(t),e.appendChild(n),e.appendChild(r),yt.appendChild(e);let i=bo(`div`,{className:`grid-3`});[`Ball&Stick`,`CPK vdW`,`Licorice`].forEach((e,t)=>{let n=bo(`button`,{className:`btn${ze===t?` active`:``}`,type:`button`},e);n.addEventListener(`click`,()=>{ze=t,Lt()},{signal:T}),i.appendChild(n)}),yt.appendChild(i)}else if(k===`life`){let e=bo(`div`,{className:`field-row`});e.appendChild(bo(`label`,{},`Xenobiology World Profile`));let t=bo(`select`,{"aria-label":`Xenobiology World Preset`});if(Ar.forEach((e,n)=>{let r=bo(`option`,{value:String(n)},e.label||e.worldName||e.id||`World ${n+1}`);n===Ke&&(r.selected=!0),t.appendChild(r)}),t.addEventListener(`change`,()=>{Ke=Math.max(0,Math.min(Ar.length-1,Number(t.value)||0)),qe=jr(Ar[Ke]),Je=(qe.species||[]).find(e=>e.kingdom===`fauna`)||qe.species?.[0]||null,jt(`life`,A,{snapScale:!1,syncPart:!1})},{signal:T}),e.appendChild(t),yt.appendChild(e),Xe===`vivarium`){let e=bo(`div`,{className:`grid-4`});for(let[t,n]of[[`probe`,`👉 Probe`],[`heat`,`🔥 Heat`],[`cool`,`❄️ Cool`],[`stim`,`⚡ Stim`]]){let r=bo(`button`,{className:`btn`,type:`button`},n);r.addEventListener(`click`,()=>{if(!B)return;let e=[...B.state?.pos||[0,0,0]];B.applyInteraction(t,{id:`head`,center:e,point:e},e),Tt(),Ft()},{signal:T}),e.appendChild(r)}yt.appendChild(e)}else if(Xe===`membrane`)It(yt,{label:`Hydrophobic ε_hp`,min:0,max:3,step:.05,value:at,formatVal:e=>e.toFixed(2),onInput:e=>{at=e,B?.setHydrophobicCoupling?.(e)}}),It(yt,{label:`3D Cutaway clipZ`,min:-5.5,max:8,step:.25,value:st,formatVal:e=>e>=7.8?`Full`:`${e.toFixed(1)} Å`,onInput:e=>{st=e}}),It(yt,{label:`Temperature T`,min:75,max:750,step:10,value:ot,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{ot=e,B?.setTemperatureK?.(e)}});else if(Xe===`fold`)It(yt,{label:`Folding Temp T`,min:100,max:850,step:10,value:lt,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{lt=e,B?.setTemperatureK?.(e)}}),It(yt,{label:`Hydrophobic ε_hp`,min:0,max:3,step:.05,value:ut,formatVal:e=>e.toFixed(2),onInput:e=>{ut=e,B?.setHydrophobicCoupling?.(e)}}),It(yt,{label:`H-Bond ε_hb`,min:0,max:3,step:.05,value:dt,formatVal:e=>e.toFixed(2),onInput:e=>{dt=e,B?.setHBondStrength?.(e)}});else if(Xe===`evo`)It(yt,{label:`Mutation Rate μ`,min:0,max:.45,step:.005,value:ft,formatVal:e=>e.toFixed(3),onInput:e=>{ft=e,B?.setMutationRateMu?.(e)}}),It(yt,{label:`Selection β`,min:0,max:10,step:.2,value:pt,formatVal:e=>e.toFixed(1),onInput:e=>{pt=e,B?.setSelectionBeta?.(e)}});else if(Xe===`hh`){It(yt,{label:`Na⁺ Conductance g_Na`,min:0,max:200,step:5,value:mt,formatVal:e=>`${Math.round(e)} mS`,onInput:e=>{mt=e,B?.setGNa?.(e)}});let e=bo(`div`,{className:`grid-2`}),t=bo(`button`,{className:`btn primary`,type:`button`},`⚡ Stimulate`);t.addEventListener(`click`,()=>B?.triggerStimulus?.(),{signal:T});let n=bo(`button`,{className:`btn danger`,type:`button`},`TTX Block (g_Na=0)`);n.addEventListener(`click`,()=>{mt=0,B?.setGNa?.(0),Lt()},{signal:T}),e.appendChild(t),e.appendChild(n),yt.appendChild(e)}else Xe===`morph`&&(It(yt,{label:`Active Speed v₀`,min:0,max:2.5,step:.05,value:ht,formatVal:e=>e.toFixed(2),onInput:e=>{ht=e,B?.setV0Propel?.(e)}}),It(yt,{label:`Chemotaxis Gain`,min:0,max:4,step:.1,value:gt,formatVal:e=>e.toFixed(1),onInput:e=>{gt=e,B?.setChemoGain?.(e)}}))}i.appendChild(yt),H=bo(`div`,{className:`tel-grid`}),i.appendChild(H),vt=bo(`canvas`,{className:`ws-scale-lab-plot`,width:280,height:112}),i.appendChild(vt)}function Rt(){let e=So(l(),d());if(c&&(c.classList.toggle(`active`,O),c.setAttribute(`aria-pressed`,O?`true`:`false`)),a){a.replaceChildren();let t=bo(`div`,{className:`ws-scale-lab-hdr`});t.appendChild(bo(`span`,{className:`ws-scale-lab-title`},`In-Volume Labs · ${e.regimeLabel}`)),xt=bo(`span`,{className:`badge`},O?`${k}`:`3D Bench`),t.appendChild(xt),a.appendChild(t);let n=bo(`div`,{className:`ws-scale-lab-chips`});for(let t of e.chips){let r=O&&k===t.domain&&A===t.modeId,i=bo(`button`,{className:`btn ws-scale-lab-chip${t.primary?` cyan`:``}${r?` active`:``}`,type:`button`,"data-slab-domain":t.domain,"data-slab-mode":t.modeId},t.label);i.addEventListener(`click`,()=>{jt(t.domain,t.modeId,{snapScale:!e.autoActivate,syncPart:!0,focusDock:!0})},{signal:T}),n.appendChild(i)}if(O){let e=bo(`button`,{className:`btn ws-scale-lab-chip`,type:`button`,"data-slab-off":`1`},`✕ Clear`);e.addEventListener(`click`,()=>Mt(),{signal:T}),n.appendChild(e)}a.appendChild(n)}if(o){o.replaceChildren();let t=O||M&&e.autoActivate;if(o.classList.toggle(`hidden`,!t),t){o.appendChild(bo(`span`,{className:`ws-vlab-label`},`${e.scaleLabel} In-Volume:`));for(let t of e.chips.slice(0,4)){let e=bo(`button`,{className:`btn ws-vlab-btn${O&&k===t.domain&&A===t.modeId?` primary active`:t.primary?` cyan`:``}`,type:`button`,"data-slab-domain":t.domain,"data-slab-mode":t.modeId},t.label);e.addEventListener(`click`,()=>{jt(t.domain,t.modeId,{snapScale:!1,syncPart:!0,focusDock:!0})},{signal:T}),o.appendChild(e)}if(O){let e=bo(`button`,{className:`btn ws-vlab-btn`,type:`button`,"data-slab-off":`1`,title:`Clear in-volume scale overlay`},`✕`);e.addEventListener(`click`,()=>Mt(),{signal:T}),o.appendChild(e)}}}}function zt({allowAutoActivate:e=!0}={}){if(ae||te)return;let t=So(l(),d());Rt(),!(!e||!M)&&t.regimeId!==ee&&(ee=t.regimeId,t.autoActivate&&t.primary?jt(t.primary.domain,t.primary.modeId,{snapScale:!1,syncPart:!0,focusDock:!0}):!t.autoActivate&&O&&Mt({silent:!0}))}function Bt(e){return M=!!e,s&&(s.checked=M),ee=null,M&&zt({allowAutoActivate:!0}),M}function Vt(e,t){return e===`Z`?(F=Math.max(1,Math.min(118,Math.round(Number(t)||26))),oe=g(F),jt(`materials`,A||`atomic-orbital`,{snapScale:!1,syncPart:!1})):e===`beta2`?(ce=Math.max(0,Math.min(1.35,Number(t)||0)),Dt()):e===`n`?(fe=Math.max(1,Math.min(6,Math.round(Number(t)||3))),Et()):e===`l`?(pe=Math.max(0,Math.min(fe-1,Math.round(Number(t)||0))),Et()):e===`m`?(me=Math.max(-pe,Math.min(pe,Math.round(Number(t)||0))),Et()):e===`mdTempK`?be=Math.max(20,Number(t)||300):e===`spinFieldB`?Te=Number(t)||0:e===`orgTempK`?(Ne=Number(t)||300,je?.setTemperatureK?.(Ne)):e===`orgEsp`?Ie=!!t:e===`bioMemClipZ`?st=Number(t)||8:e===`bioMemEps`&&(at=Number(t)||1.85,B?.setHydrophobicCoupling?.(at)),Ft(),Ht()}function Ht(){let e=So(l(),d());return{active:O,ready:O&&!P&&(k===`nuclear`?!!E?.getState?.()?.hasSession:!!Pt()),domain:k,modeId:A,playing:j,autoByScale:M,regimeId:e.regimeId,scaleM:l(),hasRenderScene:k===`nuclear`?!!E?.getState?.()?.hasSession:!!Pt(),nuclear:k===`nuclear`&&E?.getState?.()||null,materials:k===`materials`?{Z:F,A:oe,orbN:fe,orbL:pe,orbM:me,fissionBeta2:ce,mdAtomCount:ve?.atomCount||0,spinCount:Se?.spinCount||0,orbPointCount:_e?.pointCount||0}:null,organic:k===`organic`?{formula:R?.formula||null,atomCount:je?.atomCount||0,isSpatial:vo.has(A),esp:Ie,showPi:Le}:null,life:k===`life`?{layer:Xe,species:Je?.speciesName||null,world:qe?.worldName||null,vivSolidVerts:tt,beadCount:B?.beadCount||B?.residueCount||B?.populationCount||B?.agentCount||0}:null}}return s&&(s.checked=M,s.addEventListener(`change`,()=>Bt(!!s.checked),{signal:T})),c?.addEventListener(`click`,()=>{if(O)Mt();else{let e=So(l(),d()),t=e.primary||{domain:`materials`,modeId:`atomic-orbital`};jt(t.domain,t.modeId,{snapScale:!e.autoActivate,syncPart:!0,focusDock:!0})}},{signal:T}),Lt(),Rt(),{activate:jt,deactivate:Mt,isActive:()=>O,isNuclearActive:()=>!!(O&&k===`nuclear`&&E?.isActive?.()),getNuclearCameraPose:()=>E?E.getCameraPose():null,renderNuclearFrame:e=>O&&k===`nuclear`&&E?E.renderFrame(e):!1,triggerNuclearAction:e=>E?E.triggerAction(e):null,stepFrame:Nt,stepNow:async(e=1/60)=>{if(O&&k===`nuclear`&&E)return await E.stepNow(2),Ht();let t=j;j=!0;try{await Nt(e)}finally{j=t}return Ht()},recenterToCamera:()=>{ne=Math.max(1e-16,Number(l())||ne);let e=typeof u==`function`?u():null;Array.isArray(e)&&e.length>=3&&e.every(Number.isFinite)&&(N=[e[0],e[1],e[2]])},getRenderScene:Pt,getState:Ht,setParam:Vt,setAutoByScale:Bt,refreshForScaleAndPart:zt,syncTheme:()=>{O&&(k===`nuclear`?E?.syncTheme?.():Ft())},dispose(){ae=!0,Ct(),E?.dispose?.();try{ue?.buffer?.destroy?.()}catch{}try{_e?.pointsBuffer?.destroy?.()}catch{}try{Qe?.destroy?.()}catch{}try{$e?.destroy?.()}catch{}try{et?.destroy?.()}catch{}}}}function To(e,t){let n=t.toLowerCase().trim().split(/\s+/).filter(Boolean),r=n.join(` `),i=[],a=[],o=[];for(let t of e){let{label:e,group:s=``,value:c=``,keywords:l=``}=t,u=[e,s,c,l].join(` `).toLowerCase();n.every(e=>u.includes(e))&&(r&&(c.toLowerCase()===r||e.toLowerCase()===r)?o.push(t):r&&e.toLowerCase().startsWith(r)?a.push(t):i.push(t))}return[...o,...a,...i]}function Eo({layout:e,showProperties:t,signal:n}){let r=e=>document.getElementById(e),i=r(`workshop-finder`),a=r(`find-query`),o=r(`find-results`),s=[...document.querySelectorAll(`[data-catalog]`)],c=[],l=[],u=-1;function d(){for(let e of s){let t=r(e.dataset.catalog),n=t.selectedOptions[0]?.label||`Choose…`,i=e.querySelector(`span`);i.textContent!==n&&(i.textContent=n),e.disabled=t.disabled||!t.options.length,e.setAttribute(`aria-label`,e.labels[0].textContent+`, `+n)}}function f(e,t=!0){let n=o.children;if(n[u]?.setAttribute(`aria-selected`,`false`),u=Math.min(n.length-1,Math.max(0,e)),u<0){a.removeAttribute(`aria-activedescendant`);return}let r=n[u];r.setAttribute(`aria-selected`,`true`),a.setAttribute(`aria-activedescendant`,r.id),t&&r.scrollIntoView({block:`nearest`})}function p(){l=To(c,a.value);let e=document.createDocumentFragment();for(let[t,n]of l.entries()){let r=document.createElement(`div`);if(r.id=`find-option-`+t,r.dataset.index=t,n.value!=null&&(r.dataset.value=n.value),r.setAttribute(`role`,`option`),r.setAttribute(`aria-selected`,`false`),r.textContent=n.label,n.group||n.current){let e=document.createElement(`small`);e.textContent=[n.group,n.current&&`Selected`].filter(Boolean).join(` · `),r.appendChild(e)}e.appendChild(r)}o.replaceChildren(e),r(`find-empty`).hidden=!!l.length,o.scrollTop=0,f(a.value?0:l.findIndex(e=>e.current))}function m(e,t,n){r(`find-title`).textContent=e,a.placeholder=n,a.value=``,c=t,i.open||i.showModal(),a.focus(),p()}function h(e){let t=l[e];t&&(i.close(),t.run())}for(let e of s){let t=r(e.dataset.catalog);e.addEventListener(`click`,()=>{let n=Array.from(t.options).filter(e=>!e.matches(`:disabled,[hidden]`)).map(e=>({group:e.parentElement.label,label:e.label,value:e.value,current:e.selected,run(){t.disabled||!t.contains(e)||e.disabled||(t.value=e.value,t.dispatchEvent(new Event(`change`,{bubbles:!0})),d())}}));m(e.labels[0].textContent,n,`Type to filter…`)},{signal:n})}let g=[...document.querySelectorAll(`[data-task]`)];function _(n,r){!n&&r.closest(`.viewport`)&&e.closeMobileDrawers({restoreFocus:!1}),n&&(n.getAttribute(`aria-controls`)===`panel-left`?e.setLeftSection(n.dataset.task):e.setRightDockTab(n.dataset.task));let i=r.closest(`[data-properties]`)?.dataset.properties;i&&t(i);let a=r.closest(`details`);a&&(a.open=!0),r.matches(`h2`)&&(r.closest(`aside`).querySelector(`.dock-scroll-body`).scrollTop=0),r.focus({preventScroll:!0}),r.scrollIntoView({block:`nearest`})}function v(){let e=g.map(e=>({label:e.dataset.title,keywords:e.textContent,group:`Workspace`,run:()=>_(e,r(e.getAttribute(`aria-controls`)).querySelector(`h2`))}));for(let t of document.querySelectorAll(`[data-pane] :is(input, button, select, textarea, summary, a), [data-find], .viewport :is(button,summary), #btn-open-law-graph`)){if(t.disabled||t.closest(`.hidden, [hidden]:not(aside,[data-pane],[data-properties])`)||t.closest(`[data-tpl-act], [data-inspect]`))continue;let n=g.find(e=>e.dataset.task===t.closest(`[data-pane]`)?.dataset.pane),r=t.dataset.find||t.dataset.catalog&&t.labels?.[0]?.textContent||t.getAttribute(`aria-label`)||t.labels?.[0]?.textContent||(t.matches(`button,summary,a`)?t.textContent.trim()||t.title:``);if(!r.trim())continue;let i=t.id===`btn-open-law-graph`?g.find(e=>e.dataset.task===`laws`):n;e.push({label:r.trim(),group:[i?.dataset.title||`Canvas`,t.closest(`[data-properties]`)?.dataset.properties].filter(Boolean).join(` · `),keywords:[t.title,t.dataset.catalog,t.id,t.placeholder].filter(Boolean).join(` `),run:()=>_(i,t)})}m(`Find tools`,e,`Search by name, property or control…`)}function y(){e.setLeftSection(`library`);let t=r(`inp-tpl-name`);t.focus(),t.select()}return r(`btn-project`).addEventListener(`click`,()=>e.setLeftSection(`library`),{signal:n}),r(`btn-project-save`).addEventListener(`click`,y,{signal:n}),r(`btn-find`).addEventListener(`click`,v,{signal:n}),r(`find-close`).addEventListener(`click`,()=>i.close(),{signal:n}),i.addEventListener(`click`,e=>{if(e.target!==i)return;let t=i.getBoundingClientRect();(e.clientX<t.left||e.clientX>t.right||e.clientY<t.top||e.clientY>t.bottom)&&i.close()},{signal:n}),i.addEventListener(`close`,()=>{i.open||(c=[],l=[],o.replaceChildren())},{signal:n}),o.addEventListener(`click`,e=>{let t=e.target.closest(`[data-index]`);t&&h(Number(t.dataset.index))},{signal:n}),a.addEventListener(`input`,p,{signal:n}),a.addEventListener(`keydown`,e=>{e.isComposing||(e.key===`Escape`?(e.preventDefault(),i.close()):e.key===`Enter`?(e.preventDefault(),h(u)):(e.key===`ArrowUp`||e.key===`ArrowDown`)&&(e.preventDefault(),f(u+(e.key===`ArrowDown`?1:-1))))},{signal:n}),window.addEventListener(`keydown`,e=>{if(e.defaultPrevented||e.altKey||!(e.ctrlKey||e.metaKey)||[...document.querySelectorAll(`dialog[open], [role="dialog"]`)].some(e=>e.getClientRects().length))return;let t=e.key.toLowerCase();t!==`k`&&t!==`s`||(e.preventDefault(),t===`k`?v():y())},{signal:n}),{syncCatalogs:d}}var Do=Object.freeze([`parts`,`create`,`library`]),Oo=Object.freeze({leftSection:`parts`,rightTab:`inspector`,desktop:`left`,mobileDrawer:null,expanded:!1});function ko(e,t){let{side:n,mobile:r}=t,i=r?e.mobileDrawer:e.desktop,a=i===`split`||i===n;switch(t.type){case`visit`:{let o=n===`left`?`leftSection`:`rightTab`,s=t.task||e[o],c=t.toggle&&a&&s===e[o];if(r)return{...e,[o]:s,mobileDrawer:c?null:n,expanded:!c&&e.expanded};let l=c?i===`split`?n===`left`?`right`:`left`:null:i===`split`?`split`:n;return{...e,[o]:s,desktop:l}}case`collapse`:{if(r)return{...e,mobileDrawer:t.collapsed?null:n,expanded:!1};let a=n===`left`?`right`:`left`,o=i===a||i===`split`,s=t.collapsed?o?a:null:o?`split`:n;return{...e,desktop:s}}case`split`:return{...e,desktop:i===`split`?n:`split`};case`mode`:{let n=e.desktop,r=e.rightTab;return t.mode===`simulate`&&n===`left`?(n=`right`,r=`inspector`):t.mode===`build`&&n===`right`&&r===`inspector`&&(n=`left`),{...e,desktop:n,rightTab:r,mobileDrawer:null,expanded:!1}}case`expand`:return{...e,expanded:!!(e.mobileDrawer&&!e.expanded)};case`dismiss`:return{...e,mobileDrawer:null,expanded:!1};default:return e}}function Ao(e){let t=String(e||``).toLowerCase();return t===`create`||t===`add`?`create`:t===`library`||t===`presets`||t===`templates`?`library`:`parts`}function jo(e){switch(String(e||``).toLowerCase()){case`em`:case`view`:return`em`;case`law-graph`:case`laws`:return`laws`;case`labs`:case`scale-lab`:return`scale-lab`;case`scale`:return`scale`;default:return`inspector`}}function Mo({workspaceBody:e,onLayoutChange:t,onShowLaws:n,signal:r}){let i=e=>document.getElementById(e),a=window.matchMedia(`(max-width: 980px)`),o=()=>a.matches,s=i(`panel-left`),c=i(`panel-right`),l=i(`mobile-backdrop`),u=i(`btn-workshop-split`),d=i(`right-dock-tabs`),f=i(`btn-mobile-insp`),p=[...e.querySelectorAll(`[data-task]`)],m=e.querySelectorAll(`[data-expand-sheet]`),h=new Map(p.map(e=>[e.dataset.task,e.dataset.title])),g=e.querySelectorAll(`[data-pane]`),_=i(`left-dock-scroll`),v=i(`right-dock-scroll`),y=new Map,b=Oo;function x(){return{...b,isMobile:o(),leftCollapsed:b.desktop!==`left`&&b.desktop!==`split`,rightCollapsed:b.desktop!==`right`&&b.desktop!==`split`}}function S(e){let t=e===`left`?b.leftSection:b.rightTab;return e===`right`&&o()&&t!==`scale-lab`?f:p.find(e=>e.dataset.task===t)}function C(t){let r=o(),a=r?b.mobileDrawer:b.desktop,d=a===`left`||a===`split`,x=a===`right`||a===`split`,S=b.leftSection,C=b.rightTab;e.dataset.layout=a||`canvas`,e.toggleAttribute(`data-expanded`,r&&b.expanded),s.hidden=!d,c.hidden=!x,s.classList.toggle(`mobile-open`,r&&d),c.classList.toggle(`mobile-open`,r&&x),l.hidden=!r||!a,e.querySelector(`.viewport`).inert=r&&!!a,i(`mobile-observers`).hidden=C===`scale-lab`,i(`left-title`).textContent=h.get(S),i(`right-title`).textContent=h.get(C);for(let e of g)e.hidden=e.dataset.pane!==S&&e.dataset.pane!==C;for(let e of p){let t=e.dataset.task,n=d&&t===S||x&&t===C;e.setAttribute(`aria-expanded`,String(n))}f.setAttribute(`aria-expanded`,String(x&&C!==`scale-lab`)),u.setAttribute(`aria-pressed`,String(a===`split`)),u.title=a===`split`?`Return to one inspector`:`Show both inspectors ([ and ] toggle each)`;for(let e of m)e.setAttribute(`aria-label`,b.expanded?`Reduce sheet`:`Expand sheet`),e.setAttribute(`aria-expanded`,String(b.expanded));d&&(t.leftSection!==S||!t.leftVisible)&&(_.scrollTop=y.get(S)||0),x&&(t.rightTab!==C||!t.rightVisible)&&(v.scrollTop=y.get(C)||0,C===`laws`&&n())}function w(e){let n={...b,leftVisible:!s.hidden,rightVisible:!c.hidden};n.leftVisible&&y.set(b.leftSection,_.scrollTop),n.rightVisible&&y.set(b.rightTab,v.scrollTop),b=ko(b,{...e,mobile:o()}),C(n),n.desktop!==b.desktop&&t?.()}function T(e,t,{toggle:n=!1,focusClose:r=!1}={}){w({type:`visit`,side:e,task:t,toggle:n}),r&&b.mobileDrawer&&i(`btn-close-`+e).focus({preventScroll:!0})}function E(e,t){let n=Ao(e);return T(`left`,n,t),n}function D(e,t){let n=jo(e);return T(`right`,n,t),n}function O({restoreFocus:e=!0}={}){let t=b.mobileDrawer;t&&(w({type:`dismiss`}),e&&S(t)?.focus({preventScroll:!0}))}function k(e,{section:t,focusClose:n=!0}={}){return e===`left`?T(e,t?Ao(t):b.leftSection,{focusClose:n}):e===`right`?T(e,b.rightTab,{focusClose:n}):O({restoreFocus:n}),e===`left`||e===`right`?e:null}function A(e,t,{restoreFocus:n=!1}={}){e!==`left`&&e!==`right`||(w({type:`collapse`,side:e,collapsed:t}),n&&t&&S(e)?.focus({preventScroll:!0}))}function j(e){let t=o()?b.mobileDrawer===e:b.desktop===e||b.desktop===`split`;return A(e,t,{restoreFocus:!!(t&&(e===`left`?s:c)?.contains(document.activeElement))})}function M(){i(o()?`mobile-observers`:`rail-observers`).append(d),w({type:`dismiss`})}e.addEventListener(`click`,e=>{let t=e.target.closest(`[data-task]`);if(!t)return;let n=t.dataset.task,r=!o()||!d.contains(t);T(Do.includes(n)?`left`:`right`,n,{toggle:r,focusClose:o()&&r})},{signal:r}),i(`btn-close-left`).addEventListener(`click`,()=>A(`left`,!0,{restoreFocus:!0}),{signal:r}),i(`btn-close-right`).addEventListener(`click`,()=>A(`right`,!0,{restoreFocus:!0}),{signal:r});for(let e of m)e.addEventListener(`click`,()=>w({type:`expand`}),{signal:r});return f.addEventListener(`click`,()=>{b.mobileDrawer===`right`&&b.rightTab!==`scale-lab`?O():D(b.rightTab===`scale-lab`?`inspector`:b.rightTab,{focusClose:!0})},{signal:r}),u.addEventListener(`click`,()=>{w({type:`split`,side:c.dataset.mode===`simulate`?`right`:`left`})},{signal:r}),l.addEventListener(`click`,()=>O(),{signal:r}),a.addEventListener(`change`,M,{signal:r}),M(),{isMobileLayout:o,getMobileDrawer:()=>b.mobileDrawer,setMobileDrawer:k,closeMobileDrawers:O,setLeftSection:E,getLeftSection:()=>b.leftSection,setRightDockTab:D,getRightDockTab:()=>b.rightTab,setMode:e=>w({type:`mode`,mode:e}),setDockCollapsed:A,toggleDockCollapsed:j,getLayoutState:x}}var No=Object.freeze({id:`paper-light`,label:`Paper Light`,background:[236,234,227],surface:[244,242,236],surfaceStrong:[255,254,250],border:[148,160,152],text:[21,34,30],muted:[75,97,90],accent:[12,122,87],onAccent:[255,255,255],isLight:!0,success:[22,128,72],warning:[180,83,9],danger:[185,28,28]}),Po=Object.freeze({id:`section9`,label:`Section 9`,background:[7,13,20],surface:[10,17,28],surfaceStrong:[16,26,42],border:[54,118,102],text:[230,244,240],muted:[143,178,170],accent:[86,240,184],onAccent:[4,16,13],isLight:!1,success:[75,232,154],warning:[245,158,11],danger:[248,113,113]});function Fo(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Io(e,t=2){return Number.isFinite(e)?Number(e).toFixed(t):`0`}function Lo(e,t){let n=Number(e);if(!Number.isFinite(n))return`0 ${t}`;let r=Math.abs(n);return r>=1e21?`${n.toExponential(2)} ${t}`:r>=0xde0b6b3a7640000?`${(n/0xde0b6b3a7640000).toFixed(2)} E${t}`:r>=0x38d7ea4c68000?`${(n/0x38d7ea4c68000).toFixed(2)} P${t}`:r>=0xe8d4a51000?`${(n/0xe8d4a51000).toFixed(2)} T${t}`:r>=1e9?`${(n/1e9).toFixed(2)} G${t}`:r>=1e6?`${(n/1e6).toFixed(2)} M${t}`:r>=1e3?`${(n/1e3).toFixed(2)} k${t}`:`${n.toFixed(r<10?2:1)} ${t}`}function Ro(e){return Lo(e,`J`)}function zo(e){let t=Number(e);return!Number.isFinite(t)||t<=0?`0 g TNT`:t>=0xedd5369bd8000?`${(t/0xedd5369bd8000).toFixed(t>=0x94a54221670000?1:2)} Mt TNT`:t>=4184e9?`${(t/4184e9).toFixed(t>=4184e11?0:t>=4184e10?1:2)} kt TNT`:t>=4184e6?`${(t/4184e6).toFixed(t>=4184e7?1:2)} t TNT`:t>=4184e3?`${(t/4184e3).toFixed(t>=4184e4?1:2)} kg TNT`:`${(t/4184).toFixed(t>=41840?0:1)} g TNT`}function Bo(e){return wn(e).groups.length}async function Vo(){let e=l({labId:`workshop`});Bt();let t=document.getElementById(`ws-canvas`);if(!t)throw Error(`Missing #ws-canvas`);function n(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(1,Math.round(e.width*n)),i=Math.max(1,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}n();let r=new AbortController,i=r.signal,{device:a}=await k({label:`ulg-workshop`,xrCompatible:!0});a.addEventListener(`uncapturederror`,e=>{console.error(`[ulg-workshop-gpu-error]`,e?.error?.message||e)},{signal:i});let o=Aa(a,t),s=Ze(),c=e=>document.getElementById(e),d=c(`btn-mode-build`),f=c(`btn-mode-sim`),m=c(`btn-sim-play`),h=c(`btn-sim-step`),g=c(`btn-sim-reset`),_=c(`btn-cam-zoom-in`),v=c(`btn-cam-zoom-out`),y=c(`btn-cam-frame`),b=c(`btn-open-law-graph`),x=c(`btn-workshop-labs`),S=c(`btn-workshop-mp`),C=c(`ws-scale-lab-strip`),w=c(`chk-scale-auto-lab`),T=c(`ws-viewport-lab-strip`),E=c(`btn-workshop-xr`),A=c(`embedded-deploy-bar`),j=c(`embedded-planet-chip`),M=c(`btn-deploy-to-world`),ee=c(`panel-right`),te=c(`workspace-body`),N=c(`inp-scale`),P=c(`filter-parts`),F=c(`btn-multi-select`),he=c(`more-tools`),ye=c(`sim-tool-bar`),Ce=c(`sim-bar-dt-badge`),Te=c(`sel-preset`),ke=c(`btn-load-preset`),Me=c(`btn-empty-canvas`),Le=c(`link-preset-direct`),ze=c(`link-preset-sim`),qe=c(`btn-copy-preset-link`),B=c(`preset-desc`),it=c(`sel-add-mat`),ot=c(`sel-add-isotope`),dt=c(`sel-add-polytope`),V=c(`add-mat-physics-readout`),vt=c(`btn-brush-match-sel`),yt=c(`btn-brush-apply-sel`),xt=c(`btn-open-add-mat-selector`),kt=c(`btn-add-polytope-mesh`),Ft=c(`chk-grid-snap`),Rt=c(`lbl-grid-snap`),Wt=c(`rng-working-scale`),Gt=c(`scale-level-badge`),qt=c(`scale-regime-bar`),tn=c(`scale-atlas-readout`),ln=c(`btn-scale-focus`),gn=c(`btn-tool-box-select`),xn=c(`ws-marquee-box`),Cn=c(`ws-marquee-badge`),Nn=c(`inspector-sel-badge`),Pn=c(`btn-snap-concentric`),In=c(`btn-snap-flush`),Ln=c(`parts-list`),Rn=c(`parts-count-badge`),Hn=c(`btn-weld-selected`),Wn=c(`btn-unweld-selected`),Kn=c(`btn-copy-part`),Jn=c(`btn-paste-part`),Yn=c(`btn-dup-part`),Xn=c(`btn-del-part`),Zn=c(`inp-tpl-name`),Qn=c(`btn-save-tpl`),$n=c(`btn-distill-eshkol`),er=c(`eshkol-status`),tr=c(`tpl-list`),nr=c(`btn-export-json`),rr=c(`btn-import-json`),ir=c(`json-io-box`),ar=c(`txt-json-io`),or=c(`btn-apply-import`),cr=c(`btn-close-json`),lr=c(`no-sel-msg`),dr=c(`part-form`),fr=c(`inp-part-name`),pr=c(`sel-part-shape`),mr=c(`sel-part-mat`),hr=c(`sel-part-isotope`),gr=c(`sel-part-polytope`),_r=c(`btn-open-part-mat-selector`),vr=c(`btn-apply-polytope-habit`),yr=c(`mat-physics-readout`),br=c(`chk-part-static`),xr=c(`inp-part-weld`),Sr=c(`inp-px`),Cr=c(`inp-py`),wr=c(`inp-pz`),Tr=c(`inp-sx`),Er=c(`inp-sy`),Dr=c(`inp-sz`),Or=c(`inp-rx`),kr=c(`inp-ry`),Ar=c(`inp-rz`),jr=c(`inp-inner`),Mr=c(`inp-teeth`),Nr=c(`inp-temp`),Pr=c(`inp-density`),Fr=[`inp-vx`,`inp-vy`,`inp-vz`].map(c),Ir=[`inp-wx`,`inp-wy`,`inp-wz`].map(c),Lr=c(`inp-mx`),Rr=c(`inp-my`),zr=c(`inp-mz`),Br=c(`inp-coil`),Vr=c(`sel-cavity`),Hr=c(`row-shape-extras`),Ur=c(`field-inner`),Wr=c(`field-teeth`),Gr=c(`row-em-mag`),Kr=c(`row-em-coil-cavity`),qr=c(`field-coil`),Jr=c(`field-cavity`),Xr=c(`sel-env`),Zr=c(`sel-overlay`),Qr=c(`chk-env-floor`),$r=c(`chk-env-gravity`),ei=c(`tab-law-count`),ti=c(`tab-em-badge`),ni=c(`tab-scale-lab-badge`);c(`card-inspector`);let ri=c(`workshop-em-sensor-mount`),ii=c(`workshop-scale-lab-mount`),ai=c(`law-graph-entity-badge`),oi=c(`btn-expand-law-graph`),si=c(`law-graph-svg`),ci=c(`law-graph-detail`),li=c(`rng-sim-dt`),ui=c(`val-sim-dt`),di=c(`dt-presets`),fi=c(`inp-sim-dt`),pi=c(`hud-bodies`),mi=c(`hud-scale`),hi=c(`hud-physics`),gi=c(`hud-yield`),_i=c(`hud-em`),vi=c(`hud-fps`),yi=c(`hud-track`),bi=c(`hud-track-zoom`),xi=c(`toast-msg`),Si=c(`tel-ke`),Ci=c(`tel-vel`),wi=c(`tel-temp`),Ti=c(`tel-contacts`),Ei=c(`tel-em`),Di=c(`tel-tau`),Oi=c(`tel-fvm`),ki=c(`tel-nuc`),Mi=c(`card-eshkol-live-law`),Ni=c(`workshop-eshkol-live-law-mount`),Pi=c(`workshop-eshkol-law-readout`);Te.replaceChildren();let Fi=Fo(`optgroup`,{label:`Lab-scale machines`}),Ii=Fo(`optgroup`,{label:`Scale ladder and fusion`}),Li=Fo(`optgroup`,{label:`Nuclear facilities`});s.forEach((e,t)=>{let n=Fo(`option`,{value:e.id},e.name);t<9?Fi.appendChild(n):Ii.appendChild(n)});for(let e of sr)Li.appendChild(Fo(`option`,{value:`nuclear:${e.id}`},`[${e.facility.toUpperCase()}] ${e.name}`));Te.appendChild(Fi),Ii.childElementCount>0&&Te.appendChild(Ii),Li.childElementCount>0&&Te.appendChild(Li);function Ri(e,{includeAuto:t=!1}={}){if(!e)return;let n=e.value;e.replaceChildren(),t&&e.appendChild(Fo(`option`,{value:``},`Auto (By Shape)`));let r=new Set,i=I();if(i.length>0){let t=Fo(`optgroup`,{label:`Custom User Compounds & Molecules`});for(let e of i)r.add(e.key),t.appendChild(Fo(`option`,{value:e.key},`${e.name} (${e.displayFormula})`));e.appendChild(t)}let a=Fo(`optgroup`,{label:`Curated Engineering & Physics Materials`});for(let e of oe)r.has(e.key)||(r.add(e.key),a.appendChild(Fo(`option`,{value:e.key},e.label)));e.appendChild(a);let o=Fo(`optgroup`,{label:`All Gate 1 Elements (Z = 1..118)`});for(let e=1;e<=118;e+=1){let t=p(e);!t||r.has(t)||o.appendChild(Fo(`option`,{value:t},`${ue[e-1]} (${t}) · Z=${e}`))}e.appendChild(o),n&&Array.from(e.options).some(e=>e.value===n)&&(e.value=n)}function zi(e,t,n=null){if(!e)return;if(e.replaceChildren(),!t){e.appendChild(Fo(`option`,{value:``},`Auto (Default Crystal)`)),e.value=``,e.disabled=!0;return}e.disabled=!1;let r=le(t),i=r.suggestedStructureId||`fcc-A1`;if(e.appendChild(Fo(`option`,{value:``},`Auto (${i})`)),r.knownPolymorphs.length>0){let t=Fo(`optgroup`,{label:`Known Polymorphs (${r.materialKey})`});for(let e of r.knownPolymorphs)t.appendChild(Fo(`option`,{value:e.id},`${e.label} [${e.structure.spaceGroup.symbol}]`));e.appendChild(t)}let a=Fo(`optgroup`,{label:`All Ice9 Polytopes (What-If)`});for(let e of r.whatIfPolytopes)a.appendChild(Fo(`option`,{value:e.id},e.label));e.appendChild(a),e.value=se(n)||``}function Bi(e,t,n=null){if(!e)return;if(e.replaceChildren(),e.appendChild(Fo(`option`,{value:``},`Natural / Standard`)),!t){e.value=``,e.disabled=!0;return}e.disabled=!1;let r=ne(t),i=ie(t,n),a=!1;for(let t of r)t.isotope===i&&(a=!0),e.appendChild(Fo(`option`,{value:t.isotope},t.label));i&&!a&&e.appendChild(Fo(`option`,{value:i},`${i} (Custom Gate 1)`)),e.value=i||``,e.disabled=e.options.length<2}pr.replaceChildren();for(let e of Ke)pr.appendChild(Fo(`option`,{value:e},e));Ri(mr,{includeAuto:!1}),Ri(it,{includeAuto:!0}),Bi(ot,it?.value||``,null),zi(dt,it?.value||``,null),Xr.replaceChildren();for(let e of Object.values(ct))Xr.appendChild(Fo(`option`,{value:e.id},e.label));let Vi=Oe(window.location.search,window.location.hash,s,`electric-motor-cart`),Hi=Vi.startEmpty,Ui=!1,U=`build`,Wi=!0,Gi=Ee(Vi.simDtSec??.016666666666666666,{allowExtended:!0}),Ki=!!Vi.hasCustomDt,qi=null,Ji=!1,Yi=0,$i=!1,ea=Promise.resolve(),ta=!1,na=!1;function ra(e){Yi+=1,Ji=!0;let t=ea.catch(()=>{}).then(async()=>na||ta?null:e());return ea=t.catch(()=>{}).finally(()=>{Yi=Math.max(0,Yi-1),Ji=Yi>0}),t}let ia=`orbit`,aa=0,oa=Vi.emSensor?Vn(Vi.emSensor.log10LambdaMin,Vi.emSensor.log10LambdaMax,{active:Vi.emSensor.active,preset:Vi.emSensor.preset,gain:Vi.emSensor.gain}):Gn(),sa=null,ca=typeof window<`u`?new URLSearchParams(window.location?.search||``):null,la=ca?ca.get(`emlines`):null,ua={enabled:!!(la&&la!==`0`&&la!==`false`),mode:la===`b`||la===`j`||la===`both`?la:`both`},da=!!(ca&&(ca.get(`lights`)===`off`||ca.get(`darkroom`)===`1`)),fa=!(ca&&(ca.get(`bblights`)===`off`||ca.get(`bblights`)===`0`)),pa=1,ma=1,ha=null,W=null,ga=-1,_a=H(),va=Sn({urlOpts:Vi,savedTemplates:_a,storedActiveTemplateId:hn()}),ya=va.templateId,ba=va.pendingIdbTemplateId,xa=!1,Sa=va.template?JSON.stringify(bt(va.template)):null,Ca=Number(va.template?.savedAtMs)||0,wa=Promise.resolve();function Ta(e){let t=wa.then(e,e);return wa=t.then(()=>void 0,()=>void 0),t}let Ea=pa;function Da(){try{let e=window.localStorage?.getItem?.(at);return e?It(e):null}catch{return null}}let Oa=Da(),ka=0,G=Hi?bt({id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[],workingScaleM:Vi.hasCustomScale?Vi.workingScaleM:null}):va.template?bt(va.template):bt(Vi.resolvedPreset||s[0]);!Vi.hasCustomDt&&va.template&&Number.isFinite(G.simDtSec)&&G.simDtSec>0&&(Gi=Ee(G.simDtSec,{allowExtended:!0}),Ki=!0);let Na=ut(Vi.hasCustomScale?Vi.workingScaleM:G.workingScaleM??1),K=Be(G),q=null,J=G.parts.length>0?0:-1,Ba=-1,Va=J,Ha=!1,Y=new Set(J>=0?[J]:[]),Wa=null,Ga=null,Ka=!0,Ja=0,Ya=null,Xa=performance.now(),Za=60,Qa=0,$a=null,eo=null,to=new URL(`./service-assets/eshkol/ulg_mpm_emitter.mjs`,document.baseURI).href,no=new URL(`./service-assets/eshkol/vm`,document.baseURI).href;function ro(){return $a||na||!Ni||($a=D(Ni,{emitterUrl:to,vmBaseUrl:no,getGpuDevice:()=>na||ta?null:a,onCompiled(e){if(!e||e.ok!==!0||e.wgslErrors!==0||typeof e.wgsl!=`string`||e.wgsl.trim().length===0||!e.lawHashSha256)return;let t=Number(e.coupling?.bulkModulusFactor),n=Number(e.coupling?.thermalAlphaFactor),r=Number.isFinite(t)&&t>0?Math.min(10,Math.max(.1,t)):1,i=Number.isFinite(n)&&n>0?Math.min(10,Math.max(.1,n)):1,a=Number.isFinite(Number(e.compileMs))?Number(e.compileMs):0,o=Object.freeze({bulkModulusFactor:r,thermalAlphaFactor:i});eo=Object.freeze({lawHashSha256:String(e.lawHashSha256),wgslHashSha256:String(e.wgslHashSha256||``),wgslChars:e.wgsl.length,coupling:o,compileMs:a,schemaVersion:String(e.schema||`ulg2.view.eshkol-live-law-panel.v1`)}),Pi&&(Pi.textContent=`law: ${eo.lawHashSha256.slice(0,10)} | k_eff=${r.toFixed(2)}x | alpha=${i.toFixed(2)}x (${a.toFixed(1)} ms)`)}})),$a}Mi&&(Mi.addEventListener(`toggle`,()=>{Mi.open&&ro()},{signal:i}),Mi.querySelector(`summary`)?.addEventListener(`click`,()=>{Mi.open||ro()},{signal:i}),Mi.open&&ro());let X={yaw:.62,pitch:.42,distance:2.65,target:[0,.55,0]};function io(){let e=q?.scaleChart||K?.scaleChart;return(!e||e.isIdentityChart!==!1)&&G.floorEnabled!==!1&&Na>=.02&&Na<=5e3}function ao(){return Na>=.25&&Na<=4?.05:.05*10**Math.round(Math.log10(ut(Na)))}function oo(){let e=Math.max(1e-16,Number.isFinite(X.distance)?X.distance:2.65);return{threshold:e*.032,length:e*.168}}function so(){return Ct}function lo(){return kn}function uo(){if(Number.isFinite(X.yaw)||(X.yaw=.62),Number.isFinite(X.pitch)||(X.pitch=.42),fo?.isNuclearActive?.()){X.pitch=Math.max(-1.45,Math.min(1.45,X.pitch)),X.distance=jn(Number.isFinite(X.distance)?X.distance:18,220,.5),!Array.isArray(X.target)||X.target.length<3?X.target=[0,0,0]:(X.target[0]=Number.isFinite(X.target[0])?Math.max(-80,Math.min(80,X.target[0])):0,X.target[1]=Number.isFinite(X.target[1])?Math.max(-25,Math.min(25,X.target[1])):0,X.target[2]=Number.isFinite(X.target[2])?Math.max(-80,Math.min(80,X.target[2])):0);return}let e=io();X.pitch=Math.max(e?.06:-1.48,Math.min(1.48,X.pitch)),X.distance=jn(Number.isFinite(X.distance)?X.distance:2.65*Na,Ct,kn),!Array.isArray(X.target)||X.target.length<3?X.target=[0,.55*Na,0]:(Number.isFinite(X.target[0])||(X.target[0]=0),Number.isFinite(X.target[1])||(X.target[1]=.55*Na),Number.isFinite(X.target[2])||(X.target[2]=0),e?X.target[1]=Math.max(.05,X.target[1]):(X.target[0]=Math.max(-me,Math.min(me,X.target[0])),X.target[1]=Math.max(-me,Math.min(me,X.target[1])),X.target[2]=Math.max(-me,Math.min(me,X.target[2]))))}function Z(){let e=document.documentElement,t=e.getAttribute(`data-ulg-theme`);return t===`paper-light`||t===`paper`||e.getAttribute(`data-ulg-theme-mode`)===`light`}let fo=null,mo=!1;function ho(){let e=Z(),t=document.querySelector(`meta[name="theme-color"]`);t&&t.setAttribute(`content`,e?`#fffefa`:`#171b22`),fo?.syncTheme?.()}function go(e){let t=String(e||``).toLowerCase();return u(t===`paper-light`||t===`paper`||t===`light`?No:Po),ho(),Z()}let _o=new MutationObserver(()=>ho());_o.observe(document.documentElement,{attributes:!0,attributeFilter:[`data-ulg-theme`,`data-ulg-theme-mode`]}),ho();let vo=null;a.lost.then(e=>{na||(ta=!0,vo?.abort(),vo=null,cc(!1),lc(),U===`simulate`&&dc(`build`),vi.textContent=`GPU LOST`,Q(`WebGPU device lost (${e?.reason||`unknown`}). Reload to recover.`,6e3))}).catch(()=>{});function Q(e,t=2400){xi.textContent=String(e),xi.classList.remove(`hidden`),Ya&&clearTimeout(Ya),Ya=setTimeout(()=>{xi.classList.add(`hidden`)},t)}let yo=null,bo=c(`json-file`),xo=c(`btn-download-json`);function Co(){xo.hasAttribute(`href`)&&URL.revokeObjectURL(xo.href),xo.removeAttribute(`href`)}i.addEventListener(`abort`,Co,{once:!0}),bo.addEventListener(`change`,async()=>{let e=bo.files[0];if(e)try{let t=await e.text();if(e!==bo.files[0]||ar.readOnly||na)return;ar.value=t,ar.focus()}catch{Q(`Could not read this file. Choose a JSON file or paste the assembly.`)}},{signal:i});function To({restoreFocus:e=!0}={}){if(!ir||ir.classList.contains(`hidden`))return;let t=ir.contains(document.activeElement);ir.classList.add(`hidden`),Co(),bo.value=``,e&&t&&yo&&typeof yo.focus==`function`&&yo.focus()}let Do=Mo({workspaceBody:te,onShowLaws:()=>Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),onLayoutChange:()=>{n(),!na&&!ta&&kl()},signal:i}),{setRightDockTab:Oo}=Do;function ko(e){for(let t of dr.querySelectorAll(`[data-inspect]`))t.setAttribute(`aria-pressed`,String(t.dataset.inspect===e));for(let t of dr.querySelectorAll(`[data-properties]`))t.hidden=t.dataset.properties!==e}for(let e of dr.querySelectorAll(`[data-inspect]`))e.addEventListener(`click`,()=>ko(e.dataset.inspect),{signal:i});let{syncCatalogs:Ao}=Eo({layout:Do,showProperties:ko,signal:i});document.addEventListener(`pointerdown`,e=>{he.contains(e.target)||(he.open=!1)},{signal:i});function jo({restoreFocus:e=!0}={}){Do.closeMobileDrawers({restoreFocus:e})}function Vo(){if(W){t.style.cursor=W.kind===`interact`||W.kind===`marquee-or-click`?`crosshair`:`grabbing`;return}U===`simulate`&&ia!==`orbit`||U===`build`&&Ha&&$?.getSelectionMode?.()===`body`?t.style.cursor=`crosshair`:U===`build`&&ga>=0?t.style.cursor=`pointer`:t.style.cursor=`grab`}function Ho(){xn?.classList.add(`hidden`)}function Uo({releaseCapture:e=!0}={}){if(e&&W&&W.pointerId!==void 0&&W.pointerType!==`touch`)try{t.hasPointerCapture?.(W.pointerId)&&t.releasePointerCapture(W.pointerId)}catch{}W=null,Ho(),q&&q.setInteraction(null),Vo()}function Wo(){Number.isFinite(X.yaw)||(X.yaw=.62),Number.isFinite(X.pitch)||(X.pitch=.42);let e=Math.log10(ut(Na)),t=G.parts.filter(t=>{let n=Math.max(Ue,t.scale[0],t.scale[1],t.scale[2]);return Math.abs(Math.log10(n/.14)-e)<=1.25});if(t.length>0){let e=1/0,n=-1/0,r=1/0,i=-1/0,a=1/0,o=-1/0;for(let s of t)e=Math.min(e,s.pos[0]-s.scale[0]),n=Math.max(n,s.pos[0]+s.scale[0]),r=Math.min(r,s.pos[1]-s.scale[1]),i=Math.max(i,s.pos[1]+s.scale[1]),a=Math.min(a,s.pos[2]-s.scale[2]),o=Math.max(o,s.pos[2]+s.scale[2]);X.target=[.5*(e+n),.5*(r+i),.5*(a+o)],X.distance=Math.max(Na*.6,Math.hypot(n-e,i-r,o-a))*1.65}else X.target=Na>=1e6?[0,0,0]:[0,.55*Na,0],X.distance=2.85*Na;uo()}function Go({smooth:e=!1}={}){if(Number.isFinite(X.yaw)||(X.yaw=.62),Number.isFinite(X.pitch)||(X.pitch=.42),U===`simulate`&&Wa){let t=Us(Wa);if(t){Wa.lastPos=[...t.pos],Wa.boundRSi=t.boundRSi;let n=jn(Math.max(io()?.55:t.boundRSi*3.8,t.boundRSi*3.8),Ct,kn);e?Ga=n:(X.target=[...t.pos],X.distance=n,Ga=null,uo(),Zo({syncUrl:!1}));return}}if(U===`simulate`&&q){let e=q.compiled||K,t=q.getTelemetry?.(),n=Number.isFinite(e?.scaleChart?.chartScaleM)&&e.scaleChart.chartScaleM>0?e.scaleChart.chartScaleM:1,r=1/0,i=-1/0,a=1/0,o=-1/0,s=1/0,c=-1/0,l=0,u=Array.isArray(e?.subPrims)?e.subPrims:[],d=Array.isArray(t?.bodies)?t.bodies:[];for(let e=0;e<u.length;e+=1){let t=u[e],f=d[t.bodyIdx];if(!f||Number.isFinite(f.intactFrac)&&f.intactFrac<.05)continue;let p=Ia(t,f,{chartScaleM:n});if(!p)continue;let m=p.boundRSi;r=Math.min(r,p.pos[0]-m),i=Math.max(i,p.pos[0]+m),a=Math.min(a,p.pos[1]-m),o=Math.max(o,p.pos[1]+m),s=Math.min(s,p.pos[2]-m),c=Math.max(c,p.pos[2]+m),l+=1}let f=Array.isArray(e?.selfGravitatingHydroParts)?e.selfGravitatingHydroParts:[];for(let e=0;e<f.length;e+=1){let n=La(f[e],e,f,t?.stellarHydro||null,t?.simTimeS||0,G.parts);if(!n)continue;let u=n.boundRSi;r=Math.min(r,n.pos[0]-u),i=Math.max(i,n.pos[0]+u),a=Math.min(a,n.pos[1]-u),o=Math.max(o,n.pos[1]+u),s=Math.min(s,n.pos[2]-u),c=Math.max(c,n.pos[2]+u),l+=1}if(l>0&&Number.isFinite(r)){let e=Math.hypot(i-r,o-a,c-s);io()?(X.target=[.5*(r+i),Math.max(.25,.5*(a+o)),.5*(s+c)],X.distance=jn(Math.max(1.6,Math.min(12,Math.max(.9,e)*1.55)))):(X.target=[.5*(r+i),.5*(a+o),.5*(s+c)],X.distance=jn(Math.max(Ue,e)*1.35,so(),lo())),uo(),Zo({syncUrl:!1});return}}if(!G.parts.length){X.target=[0,.35*Na,0],X.distance=2.4*Na,uo();return}let t=1/0,n=0;for(let e of G.parts){let r=Math.max(Ue,e.scale[0],e.scale[1],e.scale[2]);r<t&&(t=r),r>n&&(n=r)}let r=G.parts,i=K?.scaleChart,a=K?.domainMaxM&&K?.domainMinM?Math.max(K.domainMaxM[0]-K.domainMinM[0],K.domainMaxM[2]-K.domainMinM[2]):0,o=K?.assemblyBoundsMaxM&&K?.assemblyBoundsMinM?Math.max(K.assemblyBoundsMaxM[0]-K.assemblyBoundsMinM[0],K.assemblyBoundsMaxM[2]-K.assemblyBoundsMinM[2]):0;if(n/Math.max(1e-16,t)>1e5){let e=[...Y].map(e=>G.parts[e]).filter(Boolean);if(e.length>0)r=e;else{let e=Math.log10(ut(Na)),t=G.parts.filter(t=>{let n=Math.max(Ue,t.scale[0],t.scale[1],t.scale[2]);return Math.abs(Math.log10(n/.14)-e)<=3});t.length>0&&(r=t)}}else if(i?.isIdentityChart&&a>0&&o>Math.max(30,a*4)){let e=.5*(K.domainMinM[0]+K.domainMaxM[0]),t=.5*(K.domainMinM[2]+K.domainMaxM[2]),n=Math.max(4.5,a*1.4),i=G.parts.filter(r=>Math.hypot(r.pos[0]-e,r.pos[2]-t)<=n);i.length>0&&(r=i)}let s=1/0,c=-1/0,l=1/0,u=-1/0,d=1/0,f=-1/0;for(let e of r)s=Math.min(s,e.pos[0]-e.scale[0]),c=Math.max(c,e.pos[0]+e.scale[0]),l=Math.min(l,e.pos[1]-e.scale[1]),u=Math.max(u,e.pos[1]+e.scale[1]),d=Math.min(d,e.pos[2]-e.scale[2]),f=Math.max(f,e.pos[2]+e.scale[2]);let p=Math.hypot(c-s,u-l,f-d);io()?(X.target=[.5*(s+c),Math.max(.25,.5*(l+u)),.5*(d+f)],X.distance=jn(Math.max(1.6,Math.min(12,Math.max(.9,p)*1.55)))):(X.target=[.5*(s+c),.5*(l+u),.5*(d+f)],X.distance=jn(Math.max(Ue,p)*1.65,so(),lo())),uo(),Zo({syncUrl:!1})}let Ko=!1;function qo(){c(`project-name`).textContent=G.name,c(`btn-project`).title=`${G.name} · Open library`;let e=s.find(e=>e.id===Te.value)||sr.find(e=>`nuclear:`+e.id===Te.value);B.textContent=e?.description||e?.summary||``}function Jo(){let e=Ko?null:ya,t=e?null:Te.value,n=t?.startsWith(`nuclear:`),r=new URLSearchParams,i=new URLSearchParams(window.location.search).get(`theme`);i&&r.set(`theme`,i),n&&r.set(`slab`,t);for(let i of[Le,ze])i.setAttribute(`href`,xe({presetId:n?null:t,templateId:e,sim:i===ze,dtSec:Gi,emSensor:oa,baseSearch:r.toString()}));c(`share-target`).textContent=e?`“${G.name}” is saved in this browser. Its link opens here only. Export JSON to share it elsewhere.`:`Opens the original preset “${Te.selectedOptions[0]?.label}”. Use JSON to include edits.`,qe.querySelector(`span`).textContent=U===`simulate`?`Copy simulation link`:`Copy build link`,c(`share-fallback`).hidden=!0}function Yo(){let e=Fe(Na),t=e>0?`+${e}`:String(e),n=Xe(Na,2),r=He(Na),i=K?.scaleChart,a=i?.activeChartCount||1,o=i?.spanOrdersOfMagnitude||0;if(Gt&&(Gt.textContent=`L=${t} · ${n}`),document.activeElement!==N&&(N.value=we(Na)),Wt.setAttribute(`aria-valuetext`,n),Wt&&(Wt.value=Math.log10(ut(Na)).toFixed(1)),tn){let e=o>.1?` · ${o.toFixed(1)} OOM (L=${i.minPartLevel}..${i.maxPartLevel})`:` · 0.0 OOM`;tn.textContent=`${r} · ${a} chart${a===1?``:`s`}${e}`}if(mi&&(mi.textContent=a>1?`Scale L${t} · ${n} (${a} charts · ${o.toFixed(1)} OOM)`:`Scale L${t} · ${n}`),Rt&&(Rt.textContent=`Gizmo Snap ${Xe(ao(),2)}`),qt){let e=Math.log10(ut(Na)),t=null,n=1/0;for(let r of qt.querySelectorAll(`button[data-scale-m]`)){let i=Number(r.getAttribute(`data-scale-m`));if(!Number.isFinite(i)||i<=0)continue;let a=Math.abs(Math.log10(i)-e);a<n&&(n=a,t=r)}for(let e of qt.querySelectorAll(`button[data-scale-m]`)){let r=e===t&&n<=.9;e.classList.toggle(`active`,r),e.setAttribute(`aria-pressed`,r?`true`:`false`)}}fo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),Is()}function Xo(){qi&&clearTimeout(qi),qi=setTimeout(()=>{qi=null,na||$o({})},240)}function Zo({syncUrl:e=!1}={}){let t=Number.isFinite(X.distance)&&X.distance>0?X.distance:2.65,n=q?.scaleChart||K?.scaleChart,r=!n||n.isIdentityChart!==!1,i=t>=.45&&t<=48&&r?1:ut(t/2.65),a=Math.log10(ut(Na)),o=Math.log10(ut(i));return Math.abs(o-a)<.015&&i===Na?Na:(Na=i,(G.parts.length===0||!r)&&(Math.abs(o)>.05?G.workingScaleM=Na:delete G.workingScaleM),Yo(),os({autoAdoptDefault:U===`build`}),mo||fo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),e?$o({}):Xo(),Na)}function Qo(e,{focusCamera:t=!1,syncUrl:n=!0}={}){return Na=ut(e),Math.abs(Math.log10(Na))>.05?G.workingScaleM=Na:delete G.workingScaleM,hs(),t?Wo():uo(),Yo(),os({autoAdoptDefault:U===`build`}),mo||fo?.refreshForScaleAndPart?.({allowAutoActivate:!0}),n&&$o({}),Na}function $o({presetId:e=void 0,templateId:t=void 0,empty:n=void 0,sim:r=void 0}={}){if(Ui)return;let i=t===void 0?(t===void 0&&e===void 0&&!ya&&ba&&!xa?ba:null)||(e==null&&(ya||G.parts.length>0)?ya:null):t,a=n===void 0?!i&&G.parts.length===0:!!n,o=i?null:e===void 0?s.some(e=>e.id===G.id)?G.id:null:e,c=r===void 0?U===`simulate`:!!r,l=cs?cs.getStatus():null;try{let e=st(window.location.href,{presetId:o,templateId:i,empty:a,sim:c,dtSec:Gi,scaleM:Na,emSensor:oa,roomId:l?.connected?l.roomId:``,relayUrl:l?.connected?l.relayUrl:``,benchMode:l?.connected?l.workMode:`shared`});e!==window.location.href&&window.history.replaceState(null,``,e)}catch{}Jo()}function es(){let e=q?.selfGravitatingHydro?.config||K?.selfGravitatingHydroConfig,t=q?.scaleChart||K?.scaleChart;if(e&&Number.isFinite(e.boundingRadiusM)&&e.boundingRadiusM>0){let n=t&&!t.isIdentityChart&&Number.isFinite(t.chartScaleM)&&t.chartScaleM>0?t.chartScaleM:0;return ut(Math.max(e.boundingRadiusM*2,n))}return t&&!t.isIdentityChart&&Number.isFinite(t.chartScaleM)&&t.chartScaleM>0?ut(Math.max(Na,t.chartScaleM)):G.parts.length>0&&t&&t.isIdentityChart?1:ut(Na)}let ts=Ge(es());!Vi.hasCustomDt&&!ts.isLab&&(Gi=ts.defaultS);function ns(e){let t=Math.log(ts.minS),n=Math.log(ts.maxS),r=Math.max(ts.minS,Math.min(ts.maxS,Number(e)||ts.defaultS));return Math.round((Math.log(r)-t)/Math.max(1e-6,n-t)*1e3)}function rs(e){let t=Math.log(ts.minS),n=Math.log(ts.maxS),r=Math.max(0,Math.min(1,Number(e)/1e3));return Ee(Math.exp(t+r*(n-t)),{allowExtended:!0})}function is(){if(!di)return;let e=Array.from(di.querySelectorAll(`button`)),t=ts.presets||[];for(let n=0;n<e.length&&n<t.length;n+=1){let r=e[n],i=t[n];r.textContent=i.label,r.title=i.title,r.setAttribute(`data-dt-s`,String(i.dtS)),i.dtMs==null?r.removeAttribute(`data-dt-ms`):r.setAttribute(`data-dt-ms`,String(i.dtMs))}li&&li.setAttribute(`aria-label`,`Simulation Time Step dt (${$t(ts.minS)} to ${$t(ts.maxS)})`)}function as(){let e=ge(Gi);if(ui&&(ui.textContent=e),Ce&&(Ce.textContent=`dt: ${e}`),li.setAttribute(`aria-valuetext`,e),li&&(li.value=String(ns(Gi))),fi&&document.activeElement!==fi&&(fi.value=Xt(Gi)),di)for(let e of di.querySelectorAll(`button`)){let t=e.getAttribute(`data-dt-s`),n=e.getAttribute(`data-dt-ms`),r=t===null?n===null?NaN:Number(n)*.001:Number(t),i=Number.isFinite(r)&&r>0&&Math.abs(Math.log(Gi/r))<.08;e.classList.toggle(`active`,i),e.setAttribute(`aria-pressed`,i?`true`:`false`)}}function os({autoAdoptDefault:e=!1,forceReset:t=!1}={}){let n=(q?.icfHydro||K?.activePhysics?.icfRadiationHydro)&&!K?.activePhysics?.selfGravitatingHydro?Object.freeze({regimeId:`icf-ns`,isLab:!1,minS:1e-11,maxS:5e-9,defaultS:1e-10,presets:Object.freeze([Object.freeze({label:`50ps`,dtS:5e-11,dtMs:null,title:`50 ps ultra slow-motion (ablation front)`}),Object.freeze({label:`100ps`,dtS:1e-10,dtMs:null,title:`100 ps per step (ICF implosion & bang time)`}),Object.freeze({label:`0.5ns`,dtS:5e-10,dtMs:null,title:`0.5 ns per step`}),Object.freeze({label:`1ns`,dtS:1e-9,dtMs:null,title:`1.0 ns per step (fast post-ignition blast)`})])}):Ge(es()),r=n.regimeId!==ts.regimeId;ts=n,(r||t)&&(is(),(e&&!Ki||t)&&(Gi=n.defaultS)),as()}function ss(e,{syncUrl:t=!0,pin:n=!0}={}){let r=Ee(e,{allowExtended:!0});return Gi=r,n&&(Ki=!0),(r<ts.minS||r>ts.maxS)&&(ts=Object.freeze({...ts,minS:Math.min(ts.minS,r),maxS:Math.max(ts.maxS,r)})),as(),t&&$o({}),Gi}is(),as();let cs=null,ls=null,us=null,ds=!1,fs=0,ps=0;function ms(e,t=null){if(!e||!hi)return;let n=t?.activePhysicsLive||e.activePhysics||{},r=e.activePhysics||{},i=[];if(n.icfRadiationHydro&&i.push(`X-RAY RAD`,n.icfRadiationHydro&&!r.icfRadiationHydro?`ICF-HYDRO⚡`:`ICF-HYDRO`,`BOSCH-HALE D-D`),n.selfGravitatingHydro){let e=n.astroRegime;e===`protoplanetary-disk`?i.push(`PROTO-DISK`,`SNOW-LINE`,`ACCRETION`):e===`galactic-pm`?i.push(`SS-MULTIPOLE`,`NFW-DM`,`SMBH`):e===`cosmology-treepm`?i.push(`FLRW-TREEPM`,`3D-FFT`,`P(k)`):i.push(`SS-GRAV`,`HYDRO`,`EOS`,`FUSION`)}(e.bodyCount>0||!n.selfGravitatingHydro)&&i.push(`PPF`),e.bodyCount>0&&e.scaleChart&&e.scaleChart.selfGravityGChart>0&&i.push(`GRAV`),n.em&&i.push(r.em?`EM/MHD`:`EM/MHD⚡`),n.neutronics&&i.push(r.neutronics?`NUC-2G`:`NUC-2G⚡`),n.fluid&&i.push(r.fluid?`FVM-FSI`:`FVM-FSI⚡`),n.plasma&&i.push(r.plasma?`BOSCH-HALE`:`BOSCH-HALE⚡`),hi.textContent=`Laws · ${i.join(` + `)}`}function hs(){K=Be(G);let e=K.disconnectedWeldSplits?.length||0,t=K.selfGravitatingHydroParts?.length||0,n=K.icfHydroParts?.length||0,r=t>0?` · CLOUDS: ${t}`:n>0?` · ICF: ${n}`:``;pi.textContent=e>0?`${K.bodyCount} bodies · ${K.subCount} parts${r} · ${e} UNTOUCHED SPLIT`:`${K.bodyCount} bodies · ${K.subCount} parts${r}`;let i=U===`simulate`&&q?q.getTelemetry():null;if(ms(K,i),Yo(),os({autoAdoptDefault:U===`build`}),qo(),G.eshkolClosure){let e=G.eshkolClosure,t=(e.maxRelError*100).toFixed(2),n=e.peerComputePool?.usedPool?` · Pool ${e.peerComputePool.remoteCount}R/${e.peerComputePool.localCount}L`:``;er.textContent=e.certifiedWithinTolerance===!0?`Eshkol Tier-1: ${e.observable}(${e.axisName} ∈ [${Io(e.validityBox[0],0)}, ${Io(e.validityBox[1],0)}]) deg ${e.degree}, err ${t}%${n} (sciVal=false)`:`WARN: UNCERTIFIED Eshkol fit — ${e.observable} err ${t}% > 25% (fail-closed to GPU PDEs, sciVal=false)`}else er.textContent=`No distilled Tier-1 closure attached yet (runs full GPU PDEs).`;U===`build`&&oc(),vs(),Ns(i,{force:!0}),us?.refresh?.({force:!1,tel:i})}let gs=`neutronics-2g`,_s=0;function vs(){let e=jt(G);Xr&&Xr.value!==e.id&&(Xr.value=e.id),Ao(),Qr&&(Qr.checked=!!e.floorEnabled),$r&&($r.checked=!!e.gravityEnabled)}function ys(){let e=Un(oa),t=ua.enabled?ua.mode===`b`?`·B`:ua.mode===`j`?`·J`:`·B+J`:``,n=da?`·🌙`:``;ti&&(ti.textContent=`${e}${t}${n}`),_i&&(_i.textContent=ua.enabled?`EM · ${e} · 🧲 ${ua.mode.toUpperCase()}${n}`:`EM · ${e}${n}`,_i.classList.toggle(`active`,!!(oa.active||ua.enabled||da)))}function bs(e,{syncWidget:t=!0}={}){return da=!!e,t&&sa&&typeof sa.setLightsOutState==`function`&&sa.setLightsOutState(da,{silent:!0}),ys(),kl(),da}function xs(e,{syncWidget:t=!0}={}){return fa=!!e,t&&sa&&typeof sa.setBlackbodyLightsState==`function`&&sa.setBlackbodyLightsState(fa,{silent:!0}),ys(),kl(),fa}function Ss(e,{syncWidget:t=!0}={}){return e?(ua={enabled:e.enabled===void 0?ua.enabled:!!e.enabled,mode:e.mode===`b`||e.mode===`j`||e.mode===`both`?e.mode:ua.mode},t&&sa&&typeof sa.setFieldLinesState==`function`&&sa.setFieldLinesState(ua,{silent:!0}),ys(),kl(),{...ua}):{...ua}}function Cs(e,{syncUrl:t=!0,syncWidget:n=!0}={}){return oa=Vn(e.log10LambdaMin,e.log10LambdaMax,{active:e.active,preset:e.preset,gain:e.gain}),n&&sa&&sa.setState(oa,{silent:!0}),ys(),Es(),t&&$o({}),kl(),{...oa}}function ws(e,t,{active:n=null,preset:r=`custom`,gain:i=oa.gain,syncUrl:a=!0}={}){return Cs(Vn(e,t,{active:n,preset:r,gain:i}),{syncUrl:a,syncWidget:!0})}function Ts(e,{gain:t=oa.gain,syncUrl:n=!0}={}){let r=qn(e,{gain:t});return r?Cs(r,{syncUrl:n,syncWidget:!0}):{...oa}}function Es(){let[e,t]=[oa.log10LambdaMin,oa.log10LambdaMax],n=e=>{let t=Bn(e);return Math.abs(Math.log10(Je(t))-e)<1e-10?t:Number((10**e).toPrecision(12))+` m`};c(`ws-em-short`).value=n(e),c(`ws-em-long`).value=n(t),c(`ws-em-band-error`).textContent=``}if(ri){let e=c(`ws-em-band`);c(`ws-em-band-hint`).textContent=`Enter lengths from ${Bn(-13)} to ${Bn(1)}. Plain numbers are metres.`,c(`ws-em-band-form`).addEventListener(`submit`,t=>{t.preventDefault();let n=Math.log10(Je(c(`ws-em-short`).value)),r=Math.log10(Je(c(`ws-em-long`).value)),i=c(`ws-em-band-error`);!Number.isFinite(n)||!Number.isFinite(r)||n<-13||r>1?i.textContent=`Enter two positive wavelengths within range, including their units.`:r-n<.15?i.textContent=`The longest wavelength must be at least ${(10**zn).toFixed(3)}× the shortest.`:(ws(n,r,{active:!0}),e.open=!1,e.querySelector(`summary`).focus())},{signal:i}),Es(),sa=Dt(ri,{initialState:oa,showGain:!0,idPrefix:`ws-em`,lightSwitchesOnly:!0,bandEditor:e,fieldLines:{enabled:ua.enabled,mode:ua.mode,hint:`Live 3D GPU streamlines (Simulate): B (cyan→gold) · J (magenta→amber) with polarity arrows`,onChange:e=>{Ss(e,{syncWidget:!1})}},roomLights:{lightsOut:da,onChange:e=>{bs(e,{syncWidget:!1})}},blackbodyLights:{enabled:fa,onChange:e=>{xs(e,{syncWidget:!1})}},tipText:`Observatory Tip: Switch to 🔥 Thermal IR to see warm solids, friction & plumes; 🔭 JWST IR to pierce smoke & dust clouds; ☢️ X-Ray / γ to radiograph live fission & fusion cores through steel vessels; 📡 21cm Radio for live |J|/|B| coils & neutral H I; 🌌 CMB μW for cosmological T_CMB(z).`,onChange:e=>{Cs(e,{syncUrl:!0,syncWidget:!1})}});for(let e of ri.querySelectorAll(`.ulg-em-fl-toggle`))e.classList.add(`switch`)}ys();function Ds(e=null){let t=e||fo?.getState?.(),n=t?.active?t.domain===`materials`?`MAT`:t.domain===`organic`?`ORG`:t.domain===`nuclear`?`NUC`:`BIO`:`OFF`;ni&&(ni.textContent=n),x.textContent=t?.active?`Stop lab`:`Start suggested lab`}function Os(){return U===`simulate`&&Wa&&Number.isInteger(Wa.partIdx)&&Wa.partIdx>=0&&Wa.partIdx<G.parts.length?Wa.partIdx:Number.isInteger(J)&&J>=0&&J<G.parts.length?J:-1}function ks(e=-1,t=null){return z(U===`simulate`&&q?.compiled?q.compiled:K,Number.isInteger(e)?e:-1,t??(U===`simulate`&&q?q.getTelemetry():null),U===`simulate`&&q&&typeof q.getEnvironment==`function`?{floorEnabled:q.getEnvironment().floorEnabled,gravityEnabled:q.getEnvironment().gravityEnabled}:{floorEnabled:typeof G.floorEnabled==`boolean`?G.floorEnabled:void 0,gravityEnabled:typeof G.gravityEnabled==`boolean`?G.gravityEnabled:void 0},cs?cs.getStatus():null)}function As(e=null,t=null){return gt(U===`simulate`&&q?.compiled?q.compiled:K,Number.isInteger(e)?e:Os(),t??(U===`simulate`&&q?q.getTelemetry():null),U===`simulate`&&q&&typeof q.getEnvironment==`function`?{floorEnabled:q.getEnvironment().floorEnabled,gravityEnabled:q.getEnvironment().gravityEnabled}:{floorEnabled:typeof G.floorEnabled==`boolean`?G.floorEnabled:void 0,gravityEnabled:typeof G.gravityEnabled==`boolean`?G.gravityEnabled:void 0})}function js(e){if(!ci||!e?.nodes?.length)return;let t=e.nodes.find(e=>e.id===gs)||null;t||(t=e.nodes.find(e=>e.activeForEntity&&e.id!==`gate1-mat`&&e.id!==`ss-atlas`)||e.nodes[0],gs=t.id),ci.replaceChildren();let n=Fo(`div`,{class:`law-graph-detail-hdr`});n.appendChild(Fo(`span`,{},t.label));let r=t.status===`active`?t.dynamicWake?`⚡ WAKE`:`ACTIVE`:t.status===`scene`?`SCENE`:t.armed?`ARMED`:`DORMANT`;if(n.appendChild(Fo(`span`,{class:`law-status-pill ${t.status}${t.armed?` armed`:``}`},r)),ci.appendChild(n),ci.appendChild(Fo(`div`,{class:`note-muted`},t.reason)),Array.isArray(t.metrics)&&t.metrics.length>0){let e=Fo(`div`,{class:`law-metrics-grid`});for(let n of t.metrics){let t=Fo(`div`,{class:`law-metric-cell`});t.appendChild(Fo(`span`,{class:`tel-k`},n.k)),t.appendChild(Fo(`span`,{class:`tel-v`,style:`font-size:10px;`},n.v)),e.appendChild(t)}ci.appendChild(e)}}function Ms(e,t={},n=null){let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!==null&&(r.textContent=String(n)),r}function Ns(e=null,{force:t=!1}={}){let n=performance.now();if(!t&&Do.getRightDockTab()===`laws`&&n-_s<220)return;let r=As(null,e);if(ei&&(ei.textContent=`${r.activeCount}/${r.totalCount}`),ai&&(ai.textContent=String(r.entityLabel||`Scene`).slice(0,24)),ee.hidden||Do.getRightDockTab()!==`laws`||!si)return;if(_s=n,!r.nodes.some(e=>e.id===gs)){let e=r.nodes.find(e=>e.activeForEntity&&e.id!==`gate1-mat`&&e.id!==`ss-atlas`)||r.nodes[0];e&&(gs=e.id)}let i=new Map(r.nodes.map(e=>[e.id,e]));si.replaceChildren();let a=Ms(`g`,{class:`lg-edges`});for(let e of r.edges){let t=i.get(e.from),n=i.get(e.to);if(!t||!n)continue;let r=t.x,o=t.y+(n.y>t.y?38*.5:n.y<t.y?-38*.5:0),s=n.x,c=n.y+(n.y>t.y?-38*.5:n.y<t.y?38*.5:0),l=.5*(o+c),u=Math.abs(t.y-n.y)<1?`M ${t.x+(n.x>t.x?82*.5:-82*.5)} ${t.y} L ${n.x+(n.x>t.x?-82*.5:82*.5)} ${n.y}`:`M ${r} ${o} C ${r} ${l}, ${s} ${l}, ${s} ${c}`,d=e.active?`lg-edge active`:e.sceneActive?`lg-edge scene`:`lg-edge`;a.appendChild(Ms(`path`,{class:d,d:u}))}si.appendChild(a);let o=Ms(`g`,{class:`lg-nodes`});for(let e of r.nodes){let t=Ms(`g`,{class:`lg-node ${e.status}${e.armed?` armed`:``}${e.dynamicWake?` wake`:``}${e.id===gs?` selected`:``}`,"data-law-node-id":e.id,"data-law-status":e.status,tabindex:`0`,role:`button`,"aria-label":`${e.label}: ${e.status}`});t.appendChild(Ms(`rect`,{x:e.x-82*.5,y:e.y-38*.5,width:82,height:38})),t.appendChild(Ms(`text`,{class:`lg-title`,x:e.x,y:e.y-3},e.shortLabel)),t.appendChild(Ms(`text`,{class:`lg-sub`,x:e.x,y:e.y+11},String(e.summary||``).slice(0,14))),t.addEventListener(`click`,()=>{gs=e.id,Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0})}),t.addEventListener(`keydown`,t=>{(t.key===`Enter`||t.key===` `)&&(t.preventDefault(),gs=e.id,Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0}))}),o.appendChild(t)}si.appendChild(o),js(r)}function Ps({restartIfSim:e=!1,refreshList:t=!1,refreshInspector:n=!0}={}){G.eshkolClosure=null,pa+=1,hs(),t&&Qs(),n&&ec(),e&&U===`simulate`&&uc(),!ds&&cs&&cs.getStatus().connected&&cs.publishAssemblyEdit(G,{reason:`local-edit`})}function Fs(){Rn&&(Rn.textContent=Y.size>1?`${Y.size}/${G.parts.length}`:String(G.parts.length)),c(`batch-hint`).hidden=Y.size<2,Nn&&(Y.size>1?(Nn.textContent=`${Y.size} sel`,Nn.classList.remove(`hidden`)):Nn.classList.add(`hidden`));let e=c(`wings-sel-status`);e&&U===`build`&&$?.getSelectionMode?.()===`body`&&(Y.size>1?e.textContent=`${Y.size} parts selected · Gizmo moves group`:Ha&&(e.textContent=`Box Select · Drag rect (Shift add, Ctrl toggle)`)),fo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),Is()}function Is(){let e=Y.size>0||J>=0&&J<G.parts.length;Kn.disabled=!e,Xn.disabled=!e,Yn.disabled=!e,Hn.disabled=Y.size<2,Wn.disabled=![...Y].some(e=>G.parts[e]?.weldGroupId),vt.disabled=!e,yt.disabled=!e||!it.value,Jn&&(Jn.disabled=!(Oa&&Array.isArray(Oa.parts)&&Oa.parts.length>0))}function Ls(e){return Ha=!!e,gn&&(gn.classList.toggle(`active`,Ha),gn.setAttribute(`aria-pressed`,Ha?`true`:`false`)),Vo(),Fs(),Ha}function Rs(){nc(),J=-1,Va=-1,Y.clear(),Qs(),ec(),Fs()}function zs(e,t=null){nc(),Y.clear();for(let t of e||[]){let e=t|0;e>=0&&e<G.parts.length&&Y.add(e)}Y.size===0?(J=-1,Va=-1):Number.isInteger(t)&&Y.has(t)?(J=t,Va=t):(J=[...Y][Y.size-1],Va=J),Qs(),ec(),Fs()}function Bs(e,{multi:t=!1,mode:n=null}={}){if(e<0||e>=G.parts.length)return;nc();let r=n||(t?`toggle`:`replace`);if(r===`toggle`)Y.has(e)?(Y.delete(e),J===e&&(J=Y.size>0?[...Y][Y.size-1]:-1)):(Y.add(e),J=e),Va=e;else if(r===`add`)Y.add(e),J=e,Va<0&&(Va=e);else if(r===`range`){let t=Va>=0&&Va<G.parts.length?Va:J>=0?J:e,n=Math.min(t,e),r=Math.max(t,e);for(let e=n;e<=r;e+=1)Y.add(e);J=e}else Ba=J,J=e,Va=e,Y.clear(),Y.add(e);Qs(),ec(),Fs()}function Vs(){let e=[...Y].filter(e=>e>=0&&e<G.parts.length);if(e.length===0)return J>=0&&J<G.parts.length?[...G.parts[J].pos]:null;if(e.length===1)return[...G.parts[e[0]].pos];let t=0,n=0,r=0;for(let i of e)t+=G.parts[i].pos[0],n+=G.parts[i].pos[1],r+=G.parts[i].pos[2];let i=1/e.length;return[t*i,n*i,r*i]}function Hs(){yi&&(U===`simulate`&&Wa?(yi.textContent=`LOCK: ${String(Wa.label||`Part ${(Wa.partIdx??0)+1}`).slice(0,28)} ×`,yi.classList.remove(`hidden`),bi?.classList.remove(`hidden`)):(yi.textContent=``,yi.classList.add(`hidden`),bi?.classList.add(`hidden`)))}function Us(e){if(!e||!q)return null;let t=q.compiled||K,n=q.getTelemetry?.();if(!t||!n)return null;if(e.kind===`icf`){let r=Array.isArray(t.icfHydroParts)?t.icfHydroParts:[],i=Number.isInteger(e.icfIdx)&&e.icfIdx>=0&&e.icfIdx<r.length?e.icfIdx:r.findIndex(t=>t.origPartIndex===e.partIdx),a=i>=0?r[i]:null;if(!a)return null;let o=n.icfHydro||null;return{pos:r.length===1&&Array.isArray(o?.liveComSiM)?[...o.liveComSiM]:[...a.pos],boundRSi:Math.max(1e-6,r.length===1&&Number.isFinite(o?.liveRadiusM)?o.liveRadiusM:a.boundRSi),label:a.name||`ICF Target`}}if(e.kind===`hydro`){let r=Array.isArray(t.selfGravitatingHydroParts)?t.selfGravitatingHydroParts:[],i=Number.isInteger(e.hydroIdx)&&e.hydroIdx>=0&&e.hydroIdx<r.length?e.hydroIdx:r.findIndex(t=>t.origPartIndex===e.partIdx),a=i>=0?r[i]:null;if(!a)return null;let o=La(a,i,r,n.stellarHydro||null,n.simTimeS||0,G.parts);return o?{pos:o.pos,boundRSi:o.boundRSi,intact:!0}:null}let r=Array.isArray(t.subPrims)?t.subPrims:[],i=Number.isInteger(e.subIdx)&&e.subIdx>=0&&e.subIdx<r.length?r[e.subIdx]:r.find(t=>(Number.isInteger(t.origPartIndex)?t.origPartIndex:t.partIndex)===e.partIdx);if(!i)return null;let a=Array.isArray(n.bodies)?n.bodies[i.bodyIdx]:null;if(!a)return null;if(Number.isFinite(a.intactFrac)&&a.intactFrac<.05)return{pos:[...e.lastPos||a.pos],boundRSi:e.boundRSi||.2,intact:!1};let o=Ia(i,a,{chartScaleM:Number.isFinite(t.scaleChart?.chartScaleM)&&t.scaleChart.chartScaleM>0?t.scaleChart.chartScaleM:1});return o?{pos:o.pos,boundRSi:o.boundRSi,intact:!0}:null}function Ws({silent:e=!0}={}){let t=!!Wa;Wa=null,Ga=null,Hs(),Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),t&&!e&&Q(`Camera unlocked`,1400)}function Gs(e,{frame:t=!1,toast:n=!0}={}){if(!e||U!==`simulate`||!q)return null;Number.isInteger(e.partIdx)&&e.partIdx>=0&&e.partIdx<G.parts.length&&Bs(e.partIdx,{mode:`replace`});let r=Array.isArray(e.pos)?[...e.pos]:[...X.target],i=Math.max(1e-16,Number(e.boundRSi)||.25),a=e.name||G.parts[e.partIdx]?.name||`Part ${(e.partIdx??0)+1}`;return Wa={kind:e.kind||`sub`,partIdx:Number.isInteger(e.partIdx)?e.partIdx:-1,bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,subIdx:Number.isInteger(e.subIdx)?e.subIdx:-1,hydroIdx:Number.isInteger(e.hydroIdx)?e.hydroIdx:-1,label:a,lastPos:r,smoothVel:[0,0,0],boundRSi:i},Ga=t?jn(Math.max(io()?.55:i*3.6,i*3.6),Ct,kn):null,Hs(),Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),n&&Q(`Tracking "${a}" — wheel to zoom, Esc or pan to unlock`,2200),{kind:Wa.kind,partIdx:Wa.partIdx,bodyIdx:Wa.bodyIdx,subIdx:Wa.subIdx,label:Wa.label,pos:[...r]}}function Ks(e,{frame:t=!1,toast:n=!0}={}){if(U!==`simulate`||!q||!Number.isInteger(e)||e<0||e>=G.parts.length)return null;let r=q.compiled||K,i=G.parts[e],a=Array.isArray(r?.subPrims)?r.subPrims:[],o=a.findIndex(t=>(Number.isInteger(t.origPartIndex)?t.origPartIndex:t.partIndex)===e);if(o>=0){let r=a[o],s=Us({kind:`sub`,partIdx:e,bodyIdx:r.bodyIdx,subIdx:o,hydroIdx:-1,lastPos:[...i.pos],boundRSi:.25});return s?Gs({kind:`sub`,partIdx:e,bodyIdx:r.bodyIdx,subIdx:o,hydroIdx:-1,pos:s.pos,boundRSi:s.boundRSi,name:i.name},{frame:t,toast:n}):null}let s=(Array.isArray(r?.selfGravitatingHydroParts)?r.selfGravitatingHydroParts:[]).findIndex(t=>t.origPartIndex===e);if(s>=0){let r=Us({kind:`hydro`,partIdx:e,bodyIdx:-1,subIdx:a.length+s,hydroIdx:s,lastPos:[...i.pos],boundRSi:0x38d7ea4c68000});return r?Gs({kind:`hydro`,partIdx:e,bodyIdx:-1,subIdx:a.length+s,hydroIdx:s,pos:r.pos,boundRSi:r.boundRSi,name:i.name},{frame:t,toast:n}):null}return null}yi?.addEventListener(`click`,()=>Ws({silent:!1}),{signal:i}),bi?.addEventListener(`click`,()=>Go({smooth:!0}),{signal:i});function qs(){let e=new Set;if(U===`simulate`)return Wa&&Number.isInteger(Wa.subIdx)&&Wa.subIdx>=0&&e.add(Wa.subIdx),e;if(U!==`build`||Y.size===0)return e;let t=K?.subPrims||[];for(let n=0;n<t.length;n+=1){let r=Number.isInteger(t[n].origPartIndex)?t[n].origPartIndex:t[n].partIndex;Y.has(r)&&e.add(n)}let n=K?.selfGravitatingHydroParts||[];for(let r=0;r<n.length;r+=1)Y.has(n[r].origPartIndex)&&e.add(t.length+r);return e}function Js(e){let n=t.getBoundingClientRect(),r=Math.max(1,n.width),i=Math.max(1,n.height),a=Math.max(.2,r/i),o=Math.min(e.x0,e.x1),s=Math.max(e.x0,e.x1),c=Math.min(e.y0,e.y1),l=Math.max(e.y0,e.y1),u=Xi(X,a),d=[];for(let e=0;e<G.parts.length;e+=1){let t=Qi(G.parts[e],X,a,r,i,u);!t||!t.inFront||t.maxX>=o&&t.minX<=s&&t.maxY>=c&&t.minY<=l&&d.push(e)}return d}function Ys(e,t=`replace`){nc();let n=Js(e);if(t===`replace`){Y.clear();for(let e of n)Y.add(e)}else if(t===`add`)for(let e of n)Y.add(e);else if(t===`toggle`)for(let e of n)Y.has(e)?Y.delete(e):Y.add(e);return Y.size===0?(J=-1,Va=-1):Y.has(J)||(J=[...Y][Y.size-1],Va=J),Qs(),ec(),Fs(),$?.onPartSelectionChanged?.(),Y.size>0?Q(`Selected ${Y.size} part${Y.size===1?``:`s`}`,1600):Q(`Selection cleared`,1400),[...Y].sort((e,t)=>e-t)}function Xs(){let e=P.value.toLowerCase().trim().split(/\s+/).filter(Boolean),t=e.length?new Map(Array.from(mr.options,e=>[e.value,e.label])):null,n=null,r=null;for(let i of Ln.children){let a=G.parts[Number(i.dataset.partIdx)],o=[a.name,a.shape,a.material,t?.get(a.material),a.isotope,a.weldGroupId].join(` `).toLowerCase();i.hidden=!e.every(e=>o.includes(e)),i.tabIndex=-1,i.hidden||(n||=i,i.classList.contains(`selected`)&&(r=i))}let i=r||n;i&&(i.tabIndex=0);let a=c(`parts-empty`);a.hidden=!!n,a.textContent=n?``:G.parts.length?`No matching parts.`:`Choose Create to add your first part.`}P.addEventListener(`input`,Xs,{signal:i}),P.addEventListener(`keydown`,e=>{if(e.key!==`ArrowDown`&&e.key!==`Enter`)return;e.preventDefault();let t=Ln.querySelector(`[role="option"]:not([hidden])`);t?.focus(),e.key===`Enter`&&t?.click()},{signal:i}),F.addEventListener(`click`,()=>{let e=F.getAttribute(`aria-pressed`)!==`true`;F.setAttribute(`aria-pressed`,String(e)),F.textContent=e?`Done selecting`:`Select multiple`},{signal:i});function Zs(e,t,n){let r=n===J,i=Y.has(n),a=`list-item${r?` selected`:i?` multi-selected`:``}`;e.className!==a&&(e.className=a),e.setAttribute(`data-part-idx`,String(n)),e.setAttribute(`aria-selected`,r||i?`true`:`false`);let o=e.children[1],s=o?.nextElementSibling;if(!o||!s){e.replaceChildren();let t=document.createElementNS(`http://www.w3.org/2000/svg`,`svg`);t.setAttribute(`viewBox`,`0 0 24 24`),t.setAttribute(`class`,`icon`),t.setAttribute(`aria-hidden`,`true`),t.appendChild(document.createElementNS(t.namespaceURI,`use`)),e.appendChild(t),o=Fo(`span`,{className:`part-name`}),s=Fo(`span`,{className:`row`}),e.appendChild(o),e.appendChild(s)}e.firstElementChild.firstElementChild.setAttribute(`href`,`#i-`+(t.shape===`CustomMesh`?`workshop`:t.shape)),e.title=t.shape,o.textContent!==t.name&&(o.textContent=t.name);let c=s.firstElementChild;c||(c=Fo(`span`,{className:`badge`}),s.appendChild(c));let l=t.isotope?t.material===t.isotope.split(`-`)[0]?t.isotope:`${t.material} (${t.isotope})`:t.material;c.textContent!==l&&(c.textContent=l);let u=c.nextElementSibling;if(t.weldGroupId){let e=`W · ${t.weldGroupId}`;u?u.textContent!==e&&(u.textContent=e):(u=Fo(`span`,{className:`badge`},e),s.appendChild(u))}else u&&u.remove()}function Qs(){if(Rn.textContent=Y.size>1?`${Y.size}/${G.parts.length}`:String(G.parts.length),Ln.children.length===G.parts.length){for(let e=0;e<G.parts.length;e+=1)Zs(Ln.children[e],G.parts[e],e);Xs();return}let e=document.activeElement,t=e&&Ln.contains(e)?e.closest(`[data-part-idx]`):null,n=t?Number(t.getAttribute(`data-part-idx`)):-1;if(Ln.replaceChildren(),G.parts.forEach((e,t)=>{let n=Fo(`div`,{className:`list-item`,"data-part-idx":String(t),role:`option`,tabindex:`0`,"aria-selected":`false`});Zs(n,e,t),Ln.appendChild(n)}),Xs(),n>=0&&G.parts.length>0){let e=Math.min(n,G.parts.length-1);Ln.querySelector(`[data-part-idx="${e}"]`)?.focus?.({preventScroll:!0})}}Ln.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Ln.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&(e.ctrlKey||e.metaKey||F.getAttribute(`aria-pressed`)===`true`?Bs(n,{mode:`toggle`}):e.shiftKey?Bs(n,{mode:`range`}):(Bs(n,{mode:`replace`}),U===`simulate`&&q&&Ks(n,{frame:!1,toast:!0})))},{signal:i}),Ln.addEventListener(`dblclick`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Ln.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));!Number.isInteger(n)||n<0||n>=G.parts.length||(Bs(n,{mode:`replace`}),U===`simulate`&&q?Ks(n,{frame:!0,toast:!0}):Go())},{signal:i}),Ln.addEventListener(`keydown`,e=>{if([`Home`,`End`,`ArrowUp`,`ArrowDown`].includes(e.key)){e.preventDefault();let t=[...Ln.querySelectorAll(`[role="option"]:not([hidden])`)],n=t.indexOf(e.target),r=t[e.key===`Home`?0:e.key===`End`?t.length-1:n+(e.key===`ArrowUp`?-1:1)];if(r){for(let e of t)e.tabIndex=-1;r.tabIndex=0,r.focus()}return}if(e.key!==`Enter`&&e.key!==` `)return;let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Ln.contains(t))return;e.preventDefault();let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&(e.ctrlKey||e.metaKey||F.getAttribute(`aria-pressed`)===`true`?Bs(n,{mode:`toggle`}):e.shiftKey?Bs(n,{mode:`range`}):(Bs(n,{mode:`replace`}),U===`simulate`&&q&&Ks(n,{frame:!1,toast:!0})))},{signal:i});function $s(){if(J>=0&&Ba>=0&&Ba!==J&&Ba<G.parts.length){let e=G.parts[Ba].name;Pn.title=`Align selected part concentrically with "${e}"`,In.title=`Snap selected part flush against "${e}" (+X face)`}else Pn.title=`Align selected part concentrically inside previous part bore`,In.title=`Snap selected part flush against previous part +X face`}function ec(){ha=null,$s();let e=J>=0&&J<G.parts.length?G.parts[J]:null;if(!e){lr.classList.remove(`hidden`),dr.classList.add(`hidden`),Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0});return}lr.classList.add(`hidden`),dr.classList.remove(`hidden`),fr.value=e.name,pr.value=e.shape,Array.from(mr.options).some(t=>t.value===e.material)||mr.appendChild(Fo(`option`,{value:e.material},e.material)),mr.value=e.material,Bi(hr,e.material,e.isotope||null),zi(gr,e.material,e.polytopeId||null),br.checked=!!e.isStatic,xr.value=e.weldGroupId||``,Ao();for(let[t,n]of[[[Sr,Cr,wr],e.pos],[[Tr,Er,Dr],e.scale],[[Or,kr,Ar],e.rotDeg],[Fr,e.initVel],[Ir,e.initAngVel],[[Lr,Rr,zr],e.magnetizationT]])t.forEach((e,t)=>{e.value=String(n[t])});for(let t of[Tr,Er,Dr])t.readOnly=!!e.customMesh;c(`mesh-size-hint`).hidden=!e.customMesh,Fs(),jr.value=String(e.innerRadiusRatio),Mr.value=String(e.teeth),Nr.value=String(e.tempK),Pr.value=e.densityKgM3==null?``:String(e.densityKgM3),Br.value=String(e.coilCurrentA),Vr.value=e.cavityFill||`none`;let t=ae(e.material,e.isotope||null,e.polytopeId||null),n=t.mSatT>.01,r=Math.hypot(e.magnetizationT?.[0]||0,e.magnetizationT?.[1]||0,e.magnetizationT?.[2]||0)>1e-4;Lr.disabled=!n,Rr.disabled=!n,zr.disabled=!n;let i=e.shape===`Tube`,a=e.shape===`Gear`;Ur?.classList.toggle(`hidden`,!i),Wr?.classList.toggle(`hidden`,!a),Hr?.classList.toggle(`hidden`,!i&&!a),Hr?.classList.toggle(`single-col`,i!==a),Gr?.classList.toggle(`hidden`,!n&&!r);let o=(t.sigmaSPerM>10||t.tcScK>1)&&(e.shape===`Torus`||e.shape===`Tube`||e.shape===`Cylinder`)||Math.abs(e.coilCurrentA||0)>0,s=e.shape===`Tube`||e.shape===`Torus`||e.cavityFill&&e.cavityFill!==`none`;qr?.classList.toggle(`hidden`,!o),Jr?.classList.toggle(`hidden`,!s),Kr?.classList.toggle(`hidden`,!o&&!s),Kr?.classList.toggle(`single-col`,o!==s);let l=nt(e,t,ct[G.environment]||null),u=t.isotope&&t.nuclearClosure?`${t.isotope} (${t.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${t.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV, ${t.nuclearClosure.dominantMode}) · `:``,d=t.polytope?`Polytope ${t.polytope.id} [${t.polytope.spaceGroupSymbol}, ${t.polytope.bondingTopology}] · `:``,f=l.isSelfGravitatingGasCloud?` · Self-Grav Gas Cloud: ρ=${l.densityKgM3.toExponential(2)} kg/m³ · M=${l.massSolar.toFixed(2)} M☉ (M_J=${l.jeansMassSolar.toFixed(2)} M☉, t_ff=${$t(l.freeFallTimeS)})`:``;yr.textContent=u+d+`ρ=${Math.round(t.rhoSolid)} kg/m³ · Tm=${Math.round(t.meltTempK)} K · Tb=${Math.round(t.boilTempK)} K · σ=${Lo(t.sigmaSPerM,`S/m`)} · E°=${t.stdPotentialV>=0?`+`:``}${t.stdPotentialV.toFixed(2)}V`+(n?` · Ferromagnet B_r≤${t.mSatT.toFixed(2)}T (Tc=${Math.round(t.curieTK)}K)`:``)+(t.isElectrolyte?` · Ionic Electrolyte`:``)+(t.tcScK>1?` · SC Tc=${t.tcScK.toFixed(1)}K`:``)+(t.nuclear.macroSigF2>1e-4?` · Fissile Σf2=${t.nuclear.macroSigF2.toFixed(2)}/m`:t.isotopeZ>=90?` · Fertile (Σf2=0, Σa2=${t.nuclear.macroSigA2.toFixed(1)}/m)`:``)+(t.nuclear.macroSigA2>50?` · Absorber Σa2=${t.nuclear.macroSigA2.toFixed(0)}/m`:``)+f,Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0})}function tc(e,t=null){if(ha=null,!e||J<0||J>=G.parts.length)return!1;let n;try{if(!e.validity.valid)throw RangeError(e.validationMessage);n=Yr(G.parts,J,Y,{id:e.id,value:e.value,checked:e.checked,materialSpec:t})}catch(e){if(!(e instanceof RangeError))throw e;return Q(e.message),ec(),!1}let r=n[J];if(Bo(n)>96){ec(),Q(`Cannot change weld group: exceeds 96 rigid body limit.`);return}if(re(n)>64){ec(),Q(`Cannot assign material "${r.material}": exceeds 64 unique material limit.`);return}return G.parts=n,Ps({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),!0}function nc(){ha&&tc(ha)}function rc(){let e=Zn.value.trim().toLowerCase();Qn.textContent=_a.some(t=>t.name.trim().toLowerCase()===e)?`Update template`:`Save template`,Qn.disabled=!e}function ic(){rc(),c(`tpl-count`).textContent=String(_a.length),tr.replaceChildren(),_a.length||tr.appendChild(Fo(`div`,{className:`note-muted`},`Saved on this device. Give your project a name to keep a copy.`));for(let e of _a){let t=e.id===ya,n=Fo(`div`,{className:`tpl-item`,"data-tpl-id":e.id,"aria-current":String(t)}),r=Fo(`div`,{className:`row`});r.appendChild(Fo(`span`,{className:`note-muted`},`${e.parts.length} ${e.parts.length===1?`part`:`parts`}`)),t&&r.appendChild(Fo(`span`,{className:`badge`},`Active`));let i=Fo(`div`,{className:`tpl-actions`});for(let[t,n,r]of[[`load`,`Load`,`Load template`],[`drop`,`Add to scene`,`Add to scene`],[`del`,`Delete`,`Delete template`]])i.appendChild(Fo(`button`,{className:t===`del`?`btn danger`:`btn`,type:`button`,"data-tpl-act":t,"data-tpl-id":e.id,"aria-label":`${r} ${e.name}`},n));n.append(Fo(`strong`,{},e.name),r,i),tr.appendChild(n)}}Zn.addEventListener(`input`,()=>{Zn.value.includes(`
`)&&(Zn.value=Zn.value.replace(/\n+/g,` `)),rc()},{signal:i});let ac=c(`delete-template`);tr.addEventListener(`click`,e=>{let t=e.target.closest(`[data-tpl-act]`);if(!t||!tr.contains(t))return;let n=t.dataset.tplAct,r=_a.find(e=>e.id===t.dataset.tplId);if(r)if(n===`load`)try{fc(r,{activeTemplateId:r.id}),Q(`Loaded template "${r.name}"`)}catch(e){Q(`Cannot load template "${r.name}": ${e?.message||e}`)}else if(n===`drop`){if(nc(),!Array.isArray(r.parts)||r.parts.length===0){Q(`Template "${r.name}" has 0 parts — nothing to drop.`);return}if(G.parts.length+r.parts.length>384){Q(`Cannot drop "${r.name}": exceeds 384 primitive limit.`);return}let e=pt(G,r,{offset:[.65*Na,0,0],tagPrefix:`drop${ma++}`});if(Bo(e.parts)>96){Q(`Cannot drop "${r.name}": exceeds 96 rigid body limit.`);return}if(re(e.parts)>64){Q(`Cannot drop "${r.name}": exceeds 64 unique material limit.`);return}dc(`build`),G=e,J=G.parts.length-1,Y.clear(),J>=0&&Y.add(J),Ps({refreshList:!0,refreshInspector:!0}),jo(),Q(`Dropped "${r.name}" into scene (+${r.parts.length} parts)`)}else n===`del`&&(ac.dataset.template=r.id,c(`delete-name`).textContent=`“${r.name}” will be removed from this browser.`,ac.returnValue=``,ac.showModal())},{signal:i}),ac.addEventListener(`submit`,e=>{if(e.submitter?.value===`delete`){e.preventDefault(),ac.close(`delete`);let t=ac.dataset.template,n=++Ja;try{let e=_e(t,void 0,_a);_a=e.templates,Ka=e.persisted,ya===t&&(ya=null,ba=null,De(),$o({templateId:null}),Ta(()=>Ne())),ic(),Zn.focus()}catch(e){Q(`Delete failed: ${e?.message||e}`,4500);return}Ta(async()=>{try{let{templates:e,persisted:r}=await Fn(t,void 0,Ka?null:_a);if(na||n!==Ja)return;_a=e,Ka=r,ic(),Q(r?`Deleted saved template`:`Deleted template in session only (browser storage unavailable or full)`)}catch(e){na||Q(`Delete failed: ${e?.message||e}`,4500)}})}},{signal:i});function oc(){let e=ct[G.environment]||ct.earth_lab,t=Number(e.ambientTempK)||300,n=(Number(e.ambientPressurePa)||101325)/1e5,r=G.parts.length>0?0:t;for(let e of G.parts)Number.isFinite(e.tempK)&&e.tempK>r&&(r=e.tempK);r<=0&&(r=t),Si.textContent=`0.00 J`,Ci.textContent=`0.0 r/s · 0.00 m/s`,wi.textContent=`${Math.round(r)} K`,Ti.textContent=`0`,Ei.textContent=`0 A/m² · 0.00 T`,Di.textContent=`0.00 N·m`,Oi.textContent=`${Io(n,2)} bar · 0 W`,ki.textContent=`0 W`,gi&&(gi.style.display=`none`,gi.textContent=`Yield: 0 J`)}function sc(e){if(!e)return;ms(q?.compiled||K,e);let t=e.icfHydro;if(t){let n=Number(t.compressionRatio)||1,r=Number(t.peakCompressionRatio)||n,i=(Number(t.peakPressurePa)||0)*1e-14,a=Number(t.coreTempK)||20,o=a/11604518,s=o>=.5?`${o.toFixed(1)} keV (${(a/1e6).toFixed(1)} MK)`:a>=1e6?`${(a/1e6).toFixed(2)} MK`:`${Math.round(a)} K`;Si.textContent=`${Io(n,1)}× ρ (pk ${Io(r,1)}×) · r₅₀ ${Xe(t.r50M||t.initialRadiusM,2)}`,Ci.textContent=`X-Ray ${(t.xrayDriveFluxWM2||0).toExponential(1)} W/m²`,wi.textContent=`${s} · ${t.stageLabel||`ICF Capsule`}`,Ti.textContent=String(t.emitterCount||0);let c=Number(t.emPeakBT)||0,l=Number(t.emPeakJ)||0;Ei.textContent=t.mhdActive||c>1e-4?`${Io(c,c>=10?1:2)} T · ${Lo(l,`A/m²`)} · D ${(100*(t.meanFD??0)).toFixed(0)}%`:`D ${(100*(t.meanFD??0)).toFixed(1)}% · T ${(100*(t.meanFT??0)).toFixed(2)}% · ³He ${(100*(t.meanFHe3??0)).toFixed(2)}%`,Di.textContent=`Eshkol hits ${Number(t.eshkolReceipt?.hits||0).toLocaleString()}`,Oi.textContent=`${i>=.01?`${Io(i,i>=10?1:2)} Gbar`:`${Io((t.peakPressurePa||0)*1e-11,2)} Mbar`} · ρ ${Math.round(t.peakDensityKgM3||170).toLocaleString()} kg/m³`,ki.textContent=`${Lo(t.fusionPowerW||0,`W`)} · ${Lo(t.totalFusionEnergyJ||0,`J`)} · ${(t.totalNeutronYield||0).toExponential(1)} n`,Ns(e),us?.refresh?.({tel:e});return}let n=e.stellarHydro;if(n&&!(e.bodyCount>0)){if(n.astroRegime===`protoplanetary-disk`){Si.textContent=`${Io(n.totalMassSolar,2)} M☉ Star · ${n.embryoCount||18} Embryos`,Ci.textContent=`${n.activePebbles||0} pebbles · ${n.accretedPebbles||0} accreted`,wi.textContent=`${Math.round(n.coreTempK||200)} K · ${n.stage?.label||`Protoplanetary Disk`}`,Ti.textContent=String(e.contactCount||0),Ei.textContent=`Snow Line ${Io(n.snowLineAu||2.7,2)} AU`,Di.textContent=`Mean R ${Io(n.meanRadiusAu||3,2)} AU`,Oi.textContent=`Rocky ${n.rockyPebbles||0} · Icy ${n.icyPebbles||0}`,ki.textContent=`${Io((n.fusionPowerW||3828e23)/3828e23,2)} L☉`,Ns(e);return}if(n.astroRegime===`galactic-pm`){Si.textContent=`${Lo(n.totalMassSolar||3e11,`M☉`)} · ${n.particleCount||4096} bodies`,Ci.textContent=`Step ${n.stepIndex||0} · SS Multipole`,wi.textContent=n.stage?.label||`Spiral Galaxy (SS + NFW DM)`,Ti.textContent=`0`,Ei.textContent=`NFW DM ${Math.round((n.darkMatterFraction??.85)*100)}%`,Di.textContent=`Halo M ${Math.round(n.darkMatterHaloMass||2800)}`,Oi.textContent=`R ${Xe(n.liveRadiusM||n.boundingRadiusM,2)}`,ki.textContent=`SMBH + H-II Arms`,Ns(e);return}if(n.astroRegime===`cosmology-treepm`){Si.textContent=`a=${Io(n.scaleFactorA||.08,3)} · z=${Io(n.redshiftZ??11.5,2)}`,Ci.textContent=`H/H₀=${Io(n.hOverH0||1,2)} · ${n.particleCount||4096} pts`,wi.textContent=`T_CMB ${Io(n.coreTempK||34,1)} K · ${n.stage?.label||`Cosmic Web`}`,Ti.textContent=String(n.pkModes||0),Ei.textContent=`δ_max=${Io(n.maxOverdensity||1,2)}`,Di.textContent=`σ_δ=${Io(n.sigmaDensity||0,3)}`,Oi.textContent=`${Math.round(n.boxLengthMpc||200)} Mpc FLRW TreePM`,ki.textContent=`P(k) D=${Io(n.linearGrowthRatio||1,2)}×`,Ns(e);return}Si.textContent=`${Io(n.totalMassSolar,2)} M☉ · t_ff ${$t(n.freeFallTimeS)}`,Ci.textContent=`${n.fusingCount||0}/${n.particleCount||0} fusing`;let t=Number(n.coreTempK)||0;wi.textContent=`${t>=1e9?`${(t/1e9).toFixed(2)} GK`:t>=1e6?`${(t/1e6).toFixed(2)} MK`:t>=1e4?`${(t/1e3).toFixed(1)} kK`:`${Math.round(t)} K`} · ${n.stage?.label||`Self-Grav Gas Cloud`}`,Ti.textContent=String(e.contactCount||0),Ei.textContent=`H₂ ${(100*(n.coreFH2??n.meanFH2??0)).toFixed(0)}% · H⁺ ${(100*(n.coreXIonized??n.meanXIonized??0)).toFixed(0)}%`,Di.textContent=`γ_eff ${Io(n.coreGammaEff||1.67,2)}`,Oi.textContent=`ρ_c ${(Number(n.coreRhoKgM3)||0).toExponential(1)} kg/m³`;let r=Number(n.fusionPowerW)||0,i=r/3828e23;ki.textContent=`${r>=1e23?i>=1e4?`${i.toExponential(2)} L☉`:`${i.toFixed(i>=10?1:2)} L☉`:Lo(r,`W`)} · H ${(100*(n.meanXH||0)).toFixed(1)}% He ${(100*(n.meanXHe||0)).toFixed(1)}%`,Ns(e);return}Si.textContent=Lo(e.totalKeJ,`J`),Ci.textContent=`${Io(e.maxOmegaRadS,1)} r/s · ${Io(e.maxSpeedMS,2)} m/s`;let r=Number(e.vaporizedBodyCount)||0,i=Number(e.meltedBodyCount)||0,a=r>0||i>0?` · ${r>0?`${r} vap`:``}${r>0&&i>0?` · `:``}${i>0?`${i} melt`:``}`:``;wi.textContent=`${Math.round(e.maxSolidTempK)} K${a}`,Ti.textContent=String(e.contactCount||0),Ei.textContent=`${Lo(e.emPeakJ,`A/m²`)} · ${Io(e.emPeakBT,2)} T`,Di.textContent=`${Io(e.emLorentzTorqueNm,2)} N·m`;let o=(e.fvmPeakPressurePa||101325)/1e5,s=e.schroederTree,c=s?.outerSpanM||(Array.isArray(e.gridDomainMaxM)&&Array.isArray(e.gridDomainMinM)?e.gridDomainMaxM[0]-e.gridDomainMinM[0]:0),l=s&&s.activeLevelCount>1?` · SS ${s.activeLevelCount}L ${c.toFixed(0)}m (${(s.finestDxM*100).toFixed(0)}cm)`:c>0&&(e.gridExpansionCount||0)>0?` · ${c.toFixed(1)}m`:``;(e.fvmPeakWindMS||0)>25||(e.gridExpansionCount||0)>0||(s?.activeLevelCount||1)>1?Oi.textContent=`${Io(o,o>=10?1:2)} bar · ${Math.round(e.fvmPeakWindMS||0)}m/s${l}`:Oi.textContent=`${Io(o,2)} bar · ${Lo(e.fvmCombustionPowerW,`W`)}`;let u=(e.nucFissionPowerW||0)+(e.fusionPowerW||0),d=Math.max(0,Number(e.totalFissionEnergyJ)||0),f=Math.max(0,Number(e.totalFusionEnergyJ)||0),p=d+f;if(gi)if(U===`simulate`&&p>=1e3){let e=d>=1e3&&f>=1e3?` · Fiss ${Ro(d)} · Fus ${Ro(f)}`:``;gi.textContent=`Yield: ${Ro(p)} (${zo(p)})${e}`,gi.style.display=``}else gi.style.display=`none`;let m=[];d>=1e6&&m.push(`E=${Ro(d)}`),f>=1e3&&m.push(`Efus=${Ro(f)}`);let h=p>=1e3?` (${zo(p)})`:``,g=m.length>0?` · ${m.join(` `)}${h}`:``;ki.textContent=(e.nucPeakKInf||0)>.01?`${Lo(u,`W`)} · k=${Io(e.nucPeakKInf,3)}${g}`:`${Lo(u,`W`)}${g}`,Ns(e),us?.refresh?.({tel:e})}function cc(e){Wi=!!e,c(`telemetry-status`).textContent=U===`simulate`?Wi?`Live`:`Paused`:`Preview`,m.textContent=Wi?`Pause`:`Play`,m.setAttribute(`aria-pressed`,Wi?`true`:`false`)}function lc(){Uo(),Ws({silent:!0}),q&&=(q.dispose(),null),oc()}function uc(){if(lc(),ta){cc(!1),dc(`build`),Q(`WebGPU device lost — reload page to simulate.`);return}if(G.parts.length===0){Q(`Add at least one material primitive before simulating!`),dc(`build`);return}q=rn(a,G,{gridDims:[24,22,24],substepsPerFrame:3,ppfIterations:12}),cc(!0),sc(q.getTelemetry())}function dc(e){let t=e===`simulate`?`simulate`:`build`;nc(),fo?.isNuclearActive?.()&&(fo.deactivate({silent:!0}),Go()),!(t===U&&(t===`build`||q!==null))&&(Uo(),U=t,ga=-1,ee?.setAttribute(`data-mode`,U),Do.setMode(U),he.open=!1,U===`build`&&(c(`telemetry-status`).textContent=`Preview`),d.classList.toggle(`active`,U===`build`),f.classList.toggle(`active`,U===`simulate`),d.setAttribute(`aria-pressed`,U===`build`?`true`:`false`),f.setAttribute(`aria-pressed`,U===`simulate`?`true`:`false`),m.classList.toggle(`hidden`,U!==`simulate`),h.classList.toggle(`hidden`,U!==`simulate`),g.classList.toggle(`hidden`,U!==`simulate`),ye?.classList.toggle(`hidden`,U!==`simulate`),U===`simulate`?uc():(lc(),hs()),$?.syncToolbarUi?.(),Vo(),$o({sim:U===`simulate`}),!ds&&cs&&cs.getStatus().connected&&cs.publishSimControl({mode:U,simPlaying:Wi,simDtSec:Gi,reset:!1}))}function fc(e,{preserveSimParam:t=!1,activeTemplateId:n=void 0}={}){let r=bt(e);if(r.parts.length>384)throw RangeError(`Assembly exceeds 384 primitive limit`);if(Bo(r.parts)>96)throw RangeError(`Assembly exceeds 96 rigid body limit`);if(re(r.parts)>64)throw RangeError(`Assembly exceeds 64 unique material limit`);let i=Be(r);ha=null,Uo();let a=Ui;Ui=!0;try{dc(`build`)}finally{Ui=a}G=r,Ko=!1,P.value=``,F.setAttribute(`aria-pressed`,`false`),F.textContent=`Select multiple`,K=i,Na=ut(r.workingScaleM??(i.scaleChart?.isIdentityChart?1:i.scaleChart.chartScaleM));let o=Number.isFinite(r.simDtSec)&&r.simDtSec>0;o?(Gi=Ee(r.simDtSec,{allowExtended:!0}),Ki=!0):Ki=!1,pa+=1;let c=s.some(e=>e.id===G.id);if(typeof n==`string`&&n.trim()){ya=n.trim(),ba=null,nn(ya);let e=ya;Ta(()=>Dn(e))}else (n===null||c||r.parts.length===0)&&(ya=null,ba=null,De(),Ta(()=>Ne()));c&&(Te.value=G.id),Xr.value=G.environment,vs(),Zn.value=G.name,J=G.parts.length>0?0:-1,Ba=-1,Va=J,Y.clear(),J>=0&&Y.add(J),hs(),Qs(),ic(),ec(),Is(),mo=!0;try{Go()}finally{mo=!1}os({autoAdoptDefault:!o,forceReset:!Ki}),$?.onPartSelectionChanged?.(),fo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),jo(),$o({presetId:c?G.id:null,templateId:ya,empty:G.parts.length===0,sim:t&&U===`simulate`}),!ds&&cs&&cs.getStatus().connected&&cs.publishAssemblyEdit(G,{reason:`load-assembly`})}function pc(e,t,n={}){if(nc(),G.parts.length>=384)return Q(`Reached maximum of 384 primitives.`),-1;if(Bo(G.parts)>=96)return Q(`Reached maximum of 96 rigid bodies.`),-1;let r=J>=0?G.parts[J]:null,i=n.material||it?.value||`Al`,a=n.isotope===void 0?it?.value?ie(i,ot?.value||null):null:ie(i,n.isotope),o=n.polytopeId===void 0?it?.value?se(dt?.value||null):null:se(n.polytopeId);dc(`build`);let s=Na,c=n.alreadyScaled?t:Math.abs(Math.log10(s))>.05&&t?.verts?{...t,verts:t.verts.map(e=>[e[0]*s,e[1]*s,e[2]*s])}:t,l=r&&Math.abs(Math.log10(Math.max(1e-16,r.scale[0],r.scale[1],r.scale[2])/(.14*s)))<=2.5,u=Array.isArray(n.pos)?[...n.pos]:l?[Math.max(-me,Math.min(me,r.pos[0]+r.scale[0]+.24*s)),r.pos[1],r.pos[2]]:[0,.22*s,0],d=et({id:`mesh-${ma++}-${Date.now().toString(36).slice(-4)}`,name:`${a||i} ${e} ${G.parts.length+1}`,shape:`CustomMesh`,customMesh:c,material:i,isotope:a,polytopeId:o,pos:u,rotDeg:Array.isArray(n.rotDeg)?[...n.rotDeg]:[0,0,0]},G.parts.length);return Ba=J,G.parts.push(d),J=G.parts.length-1,Va=J,Y.clear(),Y.add(J),Ps({refreshList:!0,refreshInspector:!0}),Q(`Added editable Wings3D ${e} (${Xe(s,2)} scale).`),J}let $=Ua({viewportEl:t.parentElement||document.body,getParts:()=>G.parts,setParts:e=>{G.parts=e,J>=G.parts.length&&(J=G.parts.length-1),Y.clear(),J>=0&&Y.add(J)},getSelectedIdx:()=>J,getMultiSelectedIndices:()=>[...Y].filter(e=>e>=0&&e<G.parts.length),selectPartIndex:(e,t)=>Bs(e,t),addCustomMeshPart:pc,markAssemblyMutated:e=>{Ps(e),$?.syncToolbarUi?.()},showToast:Q,isBuildMode:()=>U===`build`,signal:i}),mc=null,hc=e=>{!e||!A||(A.classList.remove(`hidden`),j&&(j.textContent=`${e.planetName} · g=${e.gravityMS2.toFixed(1)} · ${Math.round(e.surfaceTempK)}K`))},gc=sn({onPlanetContext:e=>hc(e),onLoadEditAssembly:(e,t)=>{mc=t||null;try{fc(e),Q(`Editing deployed machine "${e.name}"`)}catch(e){Q(`Could not load machine for edit: ${e?.message||e}`)}},signal:i});gc.isEmbeddedFromUniverses&&hc(gc.getPlanetContext()),M?.addEventListener(`click`,()=>{nc();let e=gc.deployAssemblyToWorld(G,{editMachineId:mc});e.ok?Q(`Deployed "${e.assembly.name}" into Universes world!`):Q(`Add at least one part before deploying to world.`)},{signal:i});let _c={origin:[0,-.78,1.85],yaw:0,scale:1},vc=_n({radialItems:[`Body`,`Face`,`Edge`,`Vert`,`Extrude`,`Inset`,`Smooth`,`Sim`],rayLengthM:4.5,initialTurnMode:`snap`}),yc=bn({title:`ULG WORKSHOP VR`,accentHex:`#10b981`,tabs:[{id:`build`,label:`Sculpt & CAD`},{id:`mats`,label:`Materials`},{id:`presets`,label:`Machines`},{id:`sim`,label:`Sim & VR`}],initialOpen:!0,initialDockMode:`floating`,defaultSideOffset:-.5,defaultDistanceM:.98,defaultDropM:.28,defaultWidthM:.54}),bc=null,xc=null,Sc=null,Cc=`normal`,wc=!1,Tc=`move`,Ec=null,Dc=null,Oc=1,kc=0,Ac=``,jc=null,Mc=Lt(a,{onStateChange:e=>{if(!E)return;let t=!!(e.active||e.immersiveVrSupported||e.immersiveArSupported);E.classList.toggle(`hidden`,!t),E.classList.toggle(`active`,e.active),E.setAttribute(`aria-pressed`,e.active?`true`:`false`),E.textContent=e.active?e.mode===`webxr-ar`?`🥽 Exit AR`:e.mode===`webxr-native`?`🥽 Exit VR`:`🥽 Exit SBS`:`🥽 VR/AR`,e.active&&(yc.setOpen(!1),yc.setOpen(!0),vc.setRadialMenuOpen(!0),Q(`WebXR: ${e.statusText}`))}});function Nc(e,t){return e===`x`?{dir:[1,0,0],color:[1,.3,.3,.96]}:e===`y`?{dir:[0,1,0],color:[.24,.96,.44,.96]}:e===`z`?{dir:[0,0,1],color:[.3,.68,1,.96]}:{dir:t||[0,1,0],color:[.24,.96,1,.96]}}function Pc(e){if(!Sc)return;let t=G.parts[Sc.idx];if(!t)return;let n=Math.max(Sc.minVal,Math.min(Sc.maxVal,e)),r=wc&&Sc.snapStep>0?Math.round(n/Sc.snapStep)*Sc.snapStep:n;Sc.currentVal=r;let i=Sc.applyFn(Sc.baseMesh,Sc.baseSel,r,Sc.axisLock);i?.mesh&&(t.customMesh=i.mesh,Array.isArray(i.selection)&&$.setSubSelection(i.selection),Ps({refreshInspector:!1,refreshList:!1})),$.setVrModalVisual?.({active:!0,originWorld:Sc.originWorld,axisDirWorld:Sc.axisDirWorld,axisName:Sc.axisLock,deltaM:Sc.unit===`m`?r:r*.25,color:Sc.axisColor})}function Fc({silent:e=!1}={}){if(!Sc)return!1;let t=Sc.label,n=Sc.currentVal,r=Sc.unit;if(Sc=null,$.setVrModalVisual?.(null),Ps({refreshInspector:!0,refreshList:!0}),!e){let e=r===`m`?`${(n*1e3).toFixed(0)} mm`:n.toFixed(2);Q(`Applied ${t} (${e})`),yc.showBanner?.(`✓ Applied ${t} (${e})`,`success`,2200)}return!0}function Ic(){if(!Sc)return!1;let e=Sc.label,t=G.parts[Sc.idx];return t&&(t.customMesh=ht(Sc.baseMesh),$.setSubSelection(Sc.baseSel)),Sc=null,$.setVrModalVisual?.(null),Ps({refreshInspector:!0,refreshList:!0}),Q(`Cancelled VR modal drag.`),yc.showBanner?.(`Cancelled ${e}`,`warn`,1800),!0}function Lc({label:e,unit:t=`m`,initialVal:n=.06,minVal:r=-.6,maxVal:i=.6,snapStep:a=.005,sensitivity:o=1,axisOverride:s=null,applyFn:c}){Fc({silent:!0}),dc(`build`);let l=J>=0?G.parts[J]:null;if(!l)return!1;let u=$.ensureEditableMesh(l,{silent:!0});if(!u)return!1;let d=$.getSubSelection(),f=d.length>0?[...d]:[0];$.pushUndoSnapshot?.(`VR ${e}`);let p=$.getSubSelectionWorldFrame?.()||{center:[...l.pos],normal:[0,1,0]},m=s||Cc||`normal`,h=Nc(m,p.normal),g=vc.getSnapshot(),_=g?.right?.gripPos?[...g.right.gripPos]:g?.right?.rayOrigin?[...g.right.rayOrigin]:[0,1.3,0];return Sc={idx:J,label:e,unit:t,axisLock:m,axisDirWorld:h.dir,axisColor:h.color,originWorld:[...p.center],startHandPos:_,baseMesh:ht(u),baseSel:f,initialVal:n,currentVal:n,minVal:r,maxVal:i,snapStep:a,sensitivity:o,applyFn:c},Pc(n),vc.pulseHaptic(`right`,.45,20),!0}function Rc(){Ic(),nc(),dc(`build`),$.pushUndoSnapshot?.(`Clear Workbench`),ya=null,De(),G=bt({id:`custom-vr-bench`,name:`Custom VR Assembly`,environment:G.environment||`earth-lab`,parts:[]}),J=-1,Ba=-1,Y.clear(),$.onPartSelectionChanged(),ic(),$o({templateId:null,empty:!0}),Ps({refreshList:!0,refreshInspector:!0}),Q(`Cleared workbench — ready to sculpt!`)}function zc(){let e=yc.getActiveTab(),t=J>=0&&J<G.parts.length?G.parts[J]:null,n=q?q.getTelemetry?.():null,r=$.getSelectionMode(),i=$.getSubSelection().length,a=!!t,o=!!t?.customMesh?.virtualMirrorPlane,c=U===`simulate`?`SIM ${Wi?`LIVE`:`PAUSED`} • ${G.parts.length} parts`:`WINGS3D ${r.toUpperCase()} • ${G.parts.length} parts${i>0?` • ${i} sel`:``}`,l={move:`Free 3D`,move_normal:`Normal`,scale:`Scale`,relax:`Relax`},u={normal:`NORMAL`,x:`X-AXIS`,y:`Y-AXIS`,z:`Z-AXIS`},d=Sc?Sc.unit===`m`?`${Sc.currentVal>=0?`+`:``}${(Sc.currentVal*1e3).toFixed(0)} mm`:`${Sc.currentVal.toFixed(2)}`:``,f=$.getMagnetState?.()||{enabled:!1,radius:.22,profile:`bell`},p=f.enabled?`Mag: ${f.profile.toUpperCase()}`:`Magnet: OFF`,m=f.enabled?`r=${Math.round(f.radius*100)} cm`:`Soft Falloff`,h=[`Fluid/Temp`,`EM/B-Field`,`Neutrons`,`Flux`,`Solid`],g=Number(n?.moltenMassKg||n?.mpmMoltenKg||0),_=Number(n?.totalKeJ??n?.kineticEnergyJ??0),v=Math.round(Number(n?.maxSolidTempK??n?.maxTempK??300)),y=Dc?`BIMANUAL TURNTABLE  •  Scale ${_c.scale.toFixed(2)}×  •  Yaw ${Math.round(_c.yaw*180/Math.PI)}°  •  Spread hands to zoom`:Sc?`MODAL: ${Sc.label}  Δ=${d}  •  ${u[Sc.axisLock]||`NORMAL`}  •  Move Hand, Trigger=Apply, B=Cancel`:U===`simulate`&&n?`Tmax ${v}K • Contacts ${n.contactCount||0}${g>.05?` • Melt ${g.toFixed(1)}kg`:` • KE ${_.toFixed(1)}J`} • ${h[aa]||`Solid`}`:t?`Selected: ${t.name} (${t.isotope||t.material})  •  ${r===`body`?`Snap: ${wc?`25mm`:`Free`}`:`${i} ${r}(s) • ${f.enabled?`Mag:${f.profile.toUpperCase()} ${Math.round(f.radius*100)}cm`:`Tweak:${l[Tc]}`}`}`:`Workbench empty — tap + Box / + Gear / + Sphere to sculpt from first principles`,b=$.getHoverHit?.(),x=Sc?`Live 6-DOF Wings3D Drag active (${d}) — Pull/Push Right Hand, Trigger to Apply, B to Cancel`:b&&r!==`body`?`Hover ${r.toUpperCase()} #${b.faceIdx??b.edgeIdx??b.vertIdx} — Hold Trigger & Move Hand to Direct Tweak (${l[Tc]})`:Ac?`Hovering: ${Ac} — ${r===`body`?`Trigger to 6-DOF Grab`:`Trigger to Pick & Direct Tweak ${r}`}`:``,S=[],C=4;if(e===`build`){let e=Sc?[{id:`modal:apply`,label:`✓ Apply`,sublabel:`${d}`,tone:`primary`,active:!0},{id:`modal:cancel`,label:`✕ Cancel`,sublabel:`Restore Mesh`,tone:`danger`},{id:`axis:cycle`,label:`Axis: ${u[Cc]}`,sublabel:`Constraint`,active:!0},{id:`act:snap`,label:`Snap 5mm`,sublabel:wc?`ON`:`Free`,active:wc}]:[{id:`sel:body`,label:`Body`,sublabel:`Whole Part`,active:r===`body`},{id:`sel:face`,label:`Face`,sublabel:`Polygons`,active:r===`face`},{id:`sel:edge`,label:`Edge`,sublabel:`Loops/Bevel`,active:r===`edge`},{id:`sel:vertex`,label:`Vertex`,sublabel:`Points`,active:r===`vertex`}];S=r===`face`?[...e,{id:`op:extrude`,label:`Extrude`,sublabel:`6-DOF Pull`,tone:`primary`,disabled:!a},{id:`op:inset`,label:`Inset`,sublabel:`6-DOF Ring`,disabled:!a},{id:`op:face-bevel`,label:`Bevel`,sublabel:`6-DOF Chamfer`,disabled:!a},{id:`op:bridge`,label:`Bridge`,sublabel:`Join 2 Faces`,disabled:!a||i<2},{id:`op:bump`,label:`Bump`,sublabel:`6-DOF Pad`,disabled:!a},{id:`op:intrude`,label:`Intrude`,sublabel:`Hollow Shell`,disabled:!a},{id:`axis:cycle`,label:`Axis: ${u[Cc]}`,sublabel:`Pull Dir`,active:Cc!==`normal`},{id:`op:mirror-face`,label:o?`Freeze Sym`:`Mirror Face`,sublabel:o?`Weld Halves`:`Live Sym Plane`,active:o,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[Tc]}`,sublabel:`Hold Trigger`,active:!0},{id:`op:smooth`,label:`Smooth CC`,sublabel:`Subdivide`,disabled:!a},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`}]:r===`edge`?[...e,{id:`op:loop-sel`,label:`Edge Loop`,sublabel:`Select Loop`,tone:`primary`,disabled:!a},{id:`op:ring-sel`,label:`Edge Ring`,sublabel:`Select Ring`,disabled:!a},{id:`op:loop-cut`,label:`Loop Cut`,sublabel:`Split Loop`,disabled:!a},{id:`op:edge-bevel`,label:`Bevel Edge`,sublabel:`Chamfer`,disabled:!a},{id:`op:edge-connect`,label:`Connect`,sublabel:`Split Ring`,disabled:!a},{id:`op:edge-slide`,label:`Slide`,sublabel:`Shift Edge`,disabled:!a},{id:`op:circularise`,label:`Circularise`,sublabel:`Round Loop`,disabled:!a},{id:`op:hard-edge`,label:`Hard Crease`,sublabel:`Sharp Edge`,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[Tc]}`,sublabel:`Hold Trigger`,active:!0},{id:`act:wire`,label:`Wireframe`,sublabel:$.isWireframeEnabled()?`ON`:`OFF`,active:$.isWireframeEnabled()},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`}]:r===`vertex`?[...e,{id:`op:vert-connect`,label:`Connect`,sublabel:`Split Face`,tone:`primary`,disabled:!a},{id:`op:vert-bevel`,label:`Bevel Vert`,sublabel:`Facet Corner`,disabled:!a},{id:`op:vert-weld`,label:`Weld`,sublabel:`Merge Near`,disabled:!a},{id:`op:vert-tighten`,label:`Tighten`,sublabel:`Relax Mesh`,disabled:!a},{id:`op:vert-inflate`,label:`Inflate`,sublabel:`Push Normal`,disabled:!a},{id:`op:vert-dissolve`,label:`Dissolve`,sublabel:`Clean Vert`,tone:`danger`,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[Tc]}`,sublabel:`Hold Trigger`,active:!0},{id:`mag:rad`,label:`Mag R ${Math.round(f.radius*100)}cm`,sublabel:`Cycle Falloff R`,active:f.enabled},{id:`act:wire`,label:`Wireframe`,sublabel:$.isWireframeEnabled()?`ON`:`OFF`,active:$.isWireframeEnabled()},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`},{id:`mode:toggle`,label:U===`simulate`?`To Build`:`Simulate!`,sublabel:`GPU Physics`,tone:`primary`,active:U===`simulate`}]:[...e,{id:`add:Box`,label:`+ Box`,sublabel:`Cube Block`},{id:`add:Cylinder`,label:`+ Cylinder`,sublabel:`Shaft/Wheel`},{id:`add:Sphere`,label:`+ Sphere`,sublabel:`Ball`},{id:`add:Gear`,label:`+ Gear`,sublabel:`12-Tooth`},{id:`add:Tube`,label:`+ Tube`,sublabel:`Hollow Bore`},{id:`add:Blade`,label:`+ Blade`,sublabel:`Turbine`},{id:`op:smooth`,label:`Smooth CC`,sublabel:`Catmull-Clark`,disabled:!a},{id:`op:mirror-x`,label:o?`Freeze Sym`:`Mirror X`,sublabel:o?`Commit Mirror`:`Symmetry`,active:o,disabled:!a},{id:`act:snap`,label:`Grid Snap`,sublabel:wc?`25mm ON`:`Free 6-DOF`,active:wc},{id:`act:dup`,label:`Duplicate`,sublabel:`Clone Part`,disabled:!a},{id:`act:clear`,label:`New Empty`,sublabel:`Clear Bench`,tone:`danger`},{id:`mode:toggle`,label:U===`simulate`?`To Build`:`Simulate!`,sublabel:`Run GPU Physics`,tone:`primary`,active:U===`simulate`}]}else if(e===`mats`){let e=[[`Fe`,`Iron`,`Ferro Steel`],[`Al`,`Aluminum`,`Light Alloy`],[`Cu`,`Copper`,`Conductor`],[`Ti`,`Titanium`,`Aerospace`],[`W`,`Tungsten`,`3695K Armor`],[`Au`,`Gold`,`Noble Metal`],[`SiO2`,`Glass`,`Dielectric`],[`H2O`,`Water/Ice`,`Thermal`],[`Na`,`Sodium`,`Reactive`],[`Li`,`Lithium`,`Fusion/Cell`],[`U`,`Uranium`,`Actinide`],[`NdFeB`,`Neodymium`,`Strong Magnet`]],n=t?t.material:it?.value||`Fe`,r=t?t.isotope||null:ot?.value||null,i=ne(n)||[];if(S=e.map(([e,t,r])=>({id:`mat:${e}`,label:`${e} ${t}`,sublabel:r,active:n===e})),i.length>0){let e=[...i].sort((e,t)=>{let n=e=>{let t=String(e.isotope||``);return t===`U-235`||t===`Pu-239`||t===`Li-6`||t===`Co-60`||t===`H-2`||t===`H-3`?0:t===`U-238`||t===`B-10`||t===`Fe-56`||t===`Cu-63`||e.fissile?1:e.absorber?2:3};return n(e)-n(t)}).slice(0,4).map(e=>{let t=typeof e==`string`?e:e.isotope||e.symbol||String(e),i=typeof e==`object`&&e&&(e.roleHint||e.detail)||`${n} Isotope`;return{id:`iso:${t}`,label:t.slice(0,14),sublabel:r===t?`Active Isotope`:String(i).slice(0,15),tone:`primary`,active:r===t}});for(;e.length<4;){let t=[{id:`mat:U-235`,label:`U-235 Fissile`,sublabel:`Reactor Core`,active:r===`U-235`},{id:`mat:Co-60`,label:`Co-60 Gamma`,sublabel:`Cherenkov`,active:r===`Co-60`},{id:`mat:Li-6`,label:`Li-6 Breeder`,sublabel:`Tritium Fuel`,active:r===`Li-6`},{id:`mat:C`,label:`C Graphite`,sublabel:`Moderator`,active:n===`C`}][e.length];e.push(t)}S.push(...e)}else S.push({id:`mat:U-235`,label:`U-235 Fissile`,sublabel:`Reactor Core`,active:r===`U-235`},{id:`mat:Co-60`,label:`Co-60 Gamma`,sublabel:`Cherenkov`,active:r===`Co-60`},{id:`mat:Li-6`,label:`Li-6 Breeder`,sublabel:`Tritium Fuel`,active:r===`Li-6`},{id:`mat:C`,label:`C Graphite`,sublabel:`Moderator`,active:n===`C`})}else e===`presets`?(C=4,S=s.slice(0,12).map(e=>({id:`preset:${e.id}`,label:e.name.replace(/\s*\(.*\)/,``).slice(0,17),sublabel:`${e.parts.length} parts`,active:G.id===e.id}))):S=[{id:`mode:build`,label:`Build CAD`,sublabel:`Edit Parts`,active:U===`build`},{id:`mode:sim`,label:`Simulate`,sublabel:`Live GPU`,tone:`primary`,active:U===`simulate`},{id:`sim:play`,label:Wi?`Pause Sim`:`Play Sim`,sublabel:Wi?`Running`:`Paused`,active:Wi},{id:`sim:reset`,label:`Reset Sim`,sublabel:`Rebuild State`},{id:`tool:1`,label:`Poke / Pull`,sublabel:`Trigger Force`,active:Oc===1},{id:`tool:2`,label:`Heat Torch`,sublabel:`3000K Melt`,active:Oc===2},{id:`tool:3`,label:`Cryo Freeze`,sublabel:`50K Quench`,active:Oc===3},{id:`ov:cycle`,label:`Field View`,sublabel:[`Fluid/Temp`,`EM/B-Field`,`Neutrons`,`Flux`,`Solid Only`][aa]||`Solid`,active:aa<4},{id:`vr:turn`,label:`Turn: ${vc.getTurnMode()===`snap`?`Snap 30°`:`Smooth`}`,sublabel:`Right Stick X`,active:vc.getTurnMode()===`snap`},{id:`vr:recenter`,label:`Recenter`,sublabel:`Reset Tabletop`},{id:`vr:scale1`,label:`Scale 1:1`,sublabel:`${_c.scale.toFixed(2)}× Scale`},{id:`vr:deploy`,label:`Send to Space`,sublabel:`Universes World`,tone:`primary`}];return{subtitle:c,statusLine:y,hoverHint:x,footerHint:`L-Stick: Walk  •  R-Stick: Turn / Height  •  Grip: Drag Table  •  2×Grip: Scale  •  Y: Menu`,columns:C,buttons:S}}function Bc(e,t){if(e){if(vc.pulseHaptic(`right`,.45,20),e===`__panel_exit__`){Mc.exitXr();return}if(e===`__panel_hide__`){vc.setRadialMenuOpen(!1);return}if(e===`modal:apply`){Fc();return}if(e===`modal:cancel`){Ic();return}if(e===`axis:cycle`){let e=[`normal`,`x`,`y`,`z`];if(Cc=e[(e.indexOf(Cc)+1)%e.length],Sc){let e=$.getSubSelectionWorldFrame?.()||{normal:[0,1,0]},t=Nc(Cc,e.normal);Sc.axisLock=Cc,Sc.axisDirWorld=t.dir,Sc.axisColor=t.color,Pc(Sc.currentVal)}return}if(Sc&&e!==`act:snap`&&Fc({silent:!0}),e.startsWith(`add:`)){Uc(e.slice(4));return}if(e===`sel:grow`){let e=J>=0?G.parts[J]:null;e?.customMesh&&$.setSubSelection(Qt(e.customMesh,$.getSelectionMode(),$.getSubSelection()));return}if(e===`sel:shrink`){let e=J>=0?G.parts[J]:null;e?.customMesh&&$.setSubSelection(Qe(e.customMesh,$.getSelectionMode(),$.getSubSelection()));return}if(e.startsWith(`sel:`)){dc(`build`),$.setSelectionMode(e.slice(4));return}if(e===`op:extrude`){Lc({label:`Extrude`,unit:`m`,initialVal:.08,minVal:-.45,maxVal:.55,snapStep:.005,sensitivity:1.15,applyFn:(e,t,n,r)=>Mn(e,t,n,r)});return}if(e===`op:inset`){Lc({label:`Inset`,unit:`frac`,initialVal:.25,minVal:.04,maxVal:.85,snapStep:.02,sensitivity:1.6,applyFn:(e,t,n)=>An(e,t,n,!0)});return}if(e===`op:face-bevel`){Lc({label:`Face Bevel`,unit:`m`,initialVal:.025,minVal:.004,maxVal:.14,snapStep:.002,sensitivity:.35,applyFn:(e,t,n)=>Vt(e,t,n)});return}if(e===`op:bridge`){dc(`build`),$.runImmediateOp(`VR Bridge`,(e,t)=>St(e,t));return}if(e===`op:bump`){Lc({label:`Bump`,unit:`m`,initialVal:.05,minVal:-.25,maxVal:.35,snapStep:.005,sensitivity:1,applyFn:(e,t,n)=>On(e,t,n)});return}if(e===`op:intrude`){dc(`build`),$.runImmediateOp(`VR Intrude`,(e,t)=>lt(e,t.length?t:[0],.04));return}if(e===`op:face-flatten`){dc(`build`),$.runImmediateOp(`VR Flatten`,(e,t)=>be(e,t.length?t:[0],`normal`));return}if(e===`op:face-dissolve`){dc(`build`),$.runImmediateOp(`VR Face Dissolve`,(e,t)=>Ot(e,t.length?t:[0]));return}if(e===`op:loop-sel`){let e=J>=0?G.parts[J]:null;if(e?.customMesh){let t=$.getSubSelection();$.setSubSelection(Yt(e.customMesh,t))}return}if(e===`op:ring-sel`){let e=J>=0?G.parts[J]:null;if(e?.customMesh){let t=$.getSubSelection();$.setSubSelection(We(e.customMesh,t))}return}if(e===`op:loop-cut`){Lc({label:`Loop Cut`,unit:`frac`,initialVal:.5,minVal:.12,maxVal:.88,snapStep:.05,sensitivity:1.4,applyFn:(e,t,n)=>Nt(e,t,n)});return}if(e===`op:edge-bevel`){Lc({label:`Edge Bevel`,unit:`m`,initialVal:.02,minVal:.003,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>Tt(e,t,Math.max(.003,n))});return}if(e===`op:edge-connect`){dc(`build`),$.runImmediateOp(`VR Edge Connect`,(e,t)=>At(e,t,.5));return}if(e===`op:edge-slide`){Lc({label:`Edge Slide`,unit:`frac`,initialVal:.15,minVal:-.85,maxVal:.85,snapStep:.05,sensitivity:1.8,applyFn:(e,t,n)=>an(e,t,n)});return}if(e===`op:circularise`){dc(`build`),$.runImmediateOp(`VR Circularise`,(e,t)=>dn(e,t,1));return}if(e===`op:hard-edge`){dc(`build`),$.runImmediateOp(`VR Hard Crease`,(e,t)=>pn(e,t,!0));return}if(e===`op:edge-dissolve`){dc(`build`),$.runImmediateOp(`VR Edge Dissolve`,(e,t)=>En(e,t));return}if(e===`op:vert-connect`){dc(`build`),$.runImmediateOp(`VR Vertex Connect`,(e,t)=>Ve(e,t));return}if(e===`op:vert-bevel`){dc(`build`),$.runImmediateOp(`VR Vertex Bevel`,(e,t)=>Pe(e,t.length?t:[0],.025));return}if(e===`op:vert-weld`){dc(`build`),$.runImmediateOp(`VR Vertex Weld`,(e,t)=>je(e,t,.05));return}if(e===`op:vert-tighten`){dc(`build`),$.runImmediateOp(`VR Tighten`,(e,t)=>mt(e,t,.35));return}if(e===`op:vert-inflate`){Lc({label:`Inflate`,unit:`m`,initialVal:.03,minVal:-.15,maxVal:.25,snapStep:.005,sensitivity:.6,applyFn:(e,t,n)=>ve(e,t,n)});return}if(e===`op:vert-dissolve`){dc(`build`),$.runImmediateOp(`VR Vertex Dissolve`,(e,t)=>rt(e,t));return}if(e===`op:smooth`){dc(`build`),$.runImmediateOp(`VR Catmull-Clark`,e=>cn(e,1));return}if(e===`op:mirror-face`){if(dc(`build`),(J>=0?G.parts[J]:null)?.customMesh?.virtualMirrorPlane)$.runImmediateOp(`VR Freeze Mirror`,e=>tt(e)),yc.showBanner?.(`✓ Mirror Frozen into Watertight Solid!`,`success`,2400);else{let e=$.getSubSelection();$.runImmediateOp(`VR Mirror Face`,t=>vn(t,e.length?e[0]:`x`)),yc.showBanner?.(`✓ Live Virtual Mirror Symmetry Plane ON`,`success`,2200)}return}if(e===`op:mirror-x`){dc(`build`),(J>=0?G.parts[J]:null)?.customMesh?.virtualMirrorPlane?($.runImmediateOp(`VR Freeze Mirror`,e=>tt(e)),yc.showBanner?.(`✓ Mirror Frozen into Watertight Solid!`,`success`,2400)):($.runImmediateOp(`VR Virtual Mirror X`,e=>vn(e,`x`)),yc.showBanner?.(`✓ Live X-Symmetry Mirror Plane ON`,`success`,2200));return}if(e===`op:hollow`){Lc({label:`Hollow Shell`,unit:`m`,initialVal:.025,minVal:.008,maxVal:.08,snapStep:.005,sensitivity:.25,applyFn:(e,t,n)=>pe(e,Math.max(.006,n))});return}if(e===`mag:cycle`){let e=$.cycleMagnetMode?.();yc.showBanner?.(e?.enabled?`✓ Magnet Soft-Selection: ${e.profile.toUpperCase()} (r=${Math.round(e.radius*100)} cm)`:`Magnet Soft-Selection OFF`,e?.enabled?`success`:`warn`,2e3);return}if(e===`mag:rad`){let e=$.getMagnetState?.()||{enabled:!1,radius:.22,profile:`dome`},t=[.16,.26,.38,.55],n=t.find(t=>t>e.radius+.02)||t[0];$.setMagnetState?.({enabled:!0,radius:n}),yc.showBanner?.(`✓ Magnet Radius: ${Math.round(n*100)} cm`,`success`,1800);return}if(e===`tweak:cycle`){let e=[`move`,`move_normal`,`scale`,`relax`];Tc=e[(e.indexOf(Tc)+1)%e.length];return}if(e===`act:wire`){$.setWireframeEnabled(!$.isWireframeEnabled());return}if(e===`act:clear`){Rc();return}if(e===`act:snap`){wc=!wc;return}if(e===`act:dup`){Yn?.click();return}if(e===`act:del`){Xn?.click();return}if(e===`act:undo`){$.undo?.(),yc.showBanner?.(`↶ Undo Applied`,`warn`,1600);return}if(e.startsWith(`iso:`)){let t=e.slice(4),n=ie(J>=0&&G.parts[J]?G.parts[J].material:it?.value||t.split(`-`)[0],t);ot&&n&&(ot.value=n),J>=0&&G.parts[J]&&(G.parts[J].isotope=n,Ps({restartIfSim:U===`simulate`,refreshList:!0,refreshInspector:!0})),yc.showBanner?.(`✓ Isotope Assigned: ${n||t}`,`success`,2200);return}if(e.startsWith(`mat:`)){let t=e.slice(4),n=t.includes(`-`),r=n?t.split(`-`)[0]:t;it&&(it.value=r);let i=n?ie(r,t):null;ot&&(ot.value=i||``),J>=0&&G.parts[J]&&(G.parts[J].material=r,G.parts[J].isotope=i,Ps({restartIfSim:U===`simulate`,refreshList:!0,refreshInspector:!0})),yc.showBanner?.(`✓ Material Assigned: ${i||r}`,`success`,2e3);return}if(e.startsWith(`preset:`)){let t=e.slice(7),n=s.find(e=>e.id===t);n&&(Ic(),$.setSelectionMode(`body`),fc(n));return}if(e===`mode:toggle`){dc(U===`simulate`?`build`:`simulate`);return}if(e===`mode:build`){dc(`build`);return}if(e===`mode:sim`){dc(`simulate`);return}if(e===`sim:play`){U!==`simulate`&&dc(`simulate`),cc(!Wi);return}if(e===`sim:reset`){dc(`build`),dc(`simulate`);return}if(e.startsWith(`tool:`)){Oc=Number(e.slice(5))||1;return}if(e===`ov:cycle`){aa=(aa+1)%5,Zr&&(Zr.value=String(aa));return}if(e===`vr:turn`){vc.setTurnMode(vc.getTurnMode()===`snap`?`smooth`:`snap`);return}if(e===`vr:recenter`){_c.origin=[0,-.78,1.85],_c.yaw=0,_c.scale=1,yc.recenter(t,_c.scale,{centered:!1});return}if(e===`vr:scale1`){_c.scale=1;return}e===`vr:deploy`&&(gc.deployAssemblyToWorld(G,{editMachineId:mc})?.ok?yc.showBanner?.(`✓ Deployed "${G.name}" to Space World!`,`success`,2600):yc.showBanner?.(`Add at least 1 part before deploying!`,`danger`,2200))}}function Vc(e,t,n){if(e.left.secondaryPressed){let t=yc.toggleOpen(e.head,_c.scale);vc.setRadialMenuOpen(t)}if(t.hoveredChanged&&vc.pulseHaptic(`right`,.16,8),t.clickedId&&Bc(t.clickedId,e.head),Math.abs(e.left.thumbstick[0])>.06||Math.abs(e.left.thumbstick[1])>.06){let t=1.45*_c.scale*Math.max(.005,Math.min(.05,n)),r=e.head.forwardFlat,i=e.head.rightFlat,a=-e.left.thumbstick[1]*t,o=e.left.thumbstick[0]*t;_c.origin[0]+=r[0]*a+i[0]*o,_c.origin[2]+=r[2]*a+i[2]*o}if(Math.abs(e.turnDeltaYawRad)>1e-5){let t=e.head.pos[0],n=e.head.pos[2],r=_c.origin[0]-t,i=_c.origin[2]-n,a=Math.cos(e.turnDeltaYawRad),o=Math.sin(e.turnDeltaYawRad);_c.origin[0]=t+r*a+i*o,_c.origin[2]=n-r*o+i*a,_c.yaw+=e.turnDeltaYawRad}if(Math.abs(e.right.thumbstick[1])>.08){let t=1.1*_c.scale*Math.max(.005,Math.min(.05,n));_c.origin[1]=Math.max(-2.5,Math.min(2.5,_c.origin[1]-e.right.thumbstick[1]*t))}if(U===`build`&&e.left.primaryPressed&&(Sc?Ic():$.undo?.(),vc.pulseHaptic(`left`,.35,16)),Dc=null,!t.panelCapturedInput&&!xc&&e.worldGrab.active&&(_c.origin[0]+=e.worldGrab.deltaRigOrigin[0],_c.origin[1]=Math.max(-2.5,Math.min(2.5,_c.origin[1]+e.worldGrab.deltaRigOrigin[1])),_c.origin[2]+=e.worldGrab.deltaRigOrigin[2],e.worldGrab.mode===`two-hand`&&(_c.scale=Math.max(.25,Math.min(4,_c.scale/Math.max(.5,Math.min(2,e.worldGrab.scaleRatio)))),_c.yaw+=e.worldGrab.deltaYaw,e.left.gripPos&&e.right.gripPos&&(Dc={leftPos:[...e.left.gripPos],rightPos:[...e.right.gripPos]}))),Ac=``,jc=null,Ec=null,t.panelCapturedInput)return $.setVrTweakVisual?.(null),xc&&!e.right.triggerDown&&(xc=null),{rightHitDist:t.hit?.dist??null,rightHitPos:t.hit?.worldPos??null,rightHitNormal:t.hit?.normal??null};let r=e.right;if(!r.connected||!r.rayOrigin||!r.rayDir)return $.setVrTweakVisual?.(null),{rightHitDist:null,rightHitPos:null,rightHitNormal:null};let i={origin:r.rayOrigin,dir:r.rayDir},a=Pa(i,G.parts);if(a.index>=0&&G.parts[a.index]){let e=G.parts[a.index];Ac=`${e.name} (${e.isotope||e.material})`}if(U===`build`){if(Sc){let e=r.gripPos||r.rayOrigin,t=[e[0]-Sc.startHandPos[0],e[1]-Sc.startHandPos[1],e[2]-Sc.startHandPos[2]],n=Sc.axisDirWorld,i=t[0]*n[0]+t[1]*n[1]+t[2]*n[2],o=Math.abs(i)>1e-4?i:t[1]+t[0]*.5;return Pc(Sc.initialVal+o*Sc.sensitivity),r.triggerPressed?(Fc(),vc.pulseHaptic(`right`,.55,22)):r.secondaryPressed&&(Ic(),vc.pulseHaptic(`right`,.35,16)),{rightHitDist:a.index>=0?a.dist:null,rightHitPos:a.point,rightHitNormal:null}}let e=$.getSelectionMode(),t=.16*_c.scale,n=null;if(e!==`body`&&!xc?(r.gripPos&&(n=$.updateHoverSubElementPoint?.(r.gripPos,t)||null),n?Ec={center:[...r.gripPos],radius:t*.42,active:r.triggerDown}:$.updateHoverSubElement?.(i)):e===`body`&&$.updateHoverSubElement?.(i),r.triggerPressed){if(e!==`body`&&(n&&r.gripPos&&$.pickSubElementByPoint?.(r.gripPos,t,{shiftKey:r.squeezeDown})||$.pickSubElement(i,{shiftKey:r.squeezeDown}))&&J>=0&&G.parts[J]?.customMesh){vc.pulseHaptic(`right`,.42,18),$.pushUndoSnapshot?.(`VR Tweak (${Tc})`);let e=G.parts[J],t=$.getSubSelectionWorldFrame?.()||{center:[...e.pos],normal:[0,1,0],normalLocal:[0,1,0]};xc={kind:`sub`,idx:J,viaProximity:!!n,startPos:[...r.gripPos||r.rayOrigin],startCenterWorld:[...t.center],startNormalWorld:[...t.normal],startNormalLocal:[...t.normalLocal],baseMesh:ht(e.customMesh),baseSel:$.getSubSelection()}}else if(a.index>=0){Bs(a.index,{multi:!1}),$.onPartSelectionChanged(),vc.pulseHaptic(`right`,.45,22);let e=G.parts[a.index];xc={kind:`part`,idx:a.index,startHandPos:[...r.gripPos||r.rayOrigin],startHandQuat:un(r.gripQuat||r.rayQuat||[0,0,0,1]),startPartPos:[...e.pos],startPartQuat:Ae(e.rotDeg)}}}else if(r.triggerDown&&xc){let n=r.gripPos||r.rayOrigin;if(xc.kind===`part`&&G.parts[xc.idx]){let e=G.parts[xc.idx],t=wc?.025:0,i=e=>t>0?Math.round(e/t)*t:e;if(e.pos=[i(Math.max(-12,Math.min(12,xc.startPartPos[0]+(n[0]-xc.startHandPos[0])))),i(Math.max(.02,Math.min(12,xc.startPartPos[1]+(n[1]-xc.startHandPos[1])))),i(Math.max(-12,Math.min(12,xc.startPartPos[2]+(n[2]-xc.startHandPos[2]))))],$.setVrSnapGuides?.({pos:[...e.pos]}),r.gripQuat||r.rayQuat){let t=fn(un(wt(un(wt(un(r.gripQuat||r.rayQuat),Kt(xc.startHandQuat))),xc.startPartQuat)));e.rotDeg=wc?t.map(e=>Math.round(e/15)*15):t.map(e=>Number(e.toFixed(1)))}Ps({refreshInspector:!1})}else if(xc.kind===`sub`&&J===xc.idx&&G.parts[J]?.customMesh){let i=[n[0]-xc.startPos[0],n[1]-xc.startPos[1],n[2]-xc.startPos[2]],a=Math.hypot(i[0],i[1],i[2]);if(xc.viaProximity&&r.gripPos&&(Ec={center:[...r.gripPos],radius:t*.45,active:!0}),a>.002){let t=G.parts[J],n=Ae(t.rotDeg),r=((e,t)=>{let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]})([-n[0],-n[1],-n[2],n[3]],i),o=$.getMagnetState?.()||null,s;if(Tc===`move_normal`){let t=xc.startNormalWorld,n=i[0]*t[0]+i[1]*t[1]+i[2]*t[2],r=wc?Math.round(n/.025)*.025:n;s=R(xc.baseMesh,{mode:e,selection:xc.baseSel,op:`move`,axis:`normal`,amount:r,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:xc.startCenterWorld,curWorld:[xc.startCenterWorld[0]+t[0]*r,xc.startCenterWorld[1]+t[1]*r,xc.startCenterWorld[2]+t[2]*r]})}else if(Tc===`scale`){let t=Math.max(-.85,Math.min(2.5,(i[0]+i[1])*3.2));s=R(xc.baseMesh,{mode:e,selection:xc.baseSel,op:`scale`,axis:`uniform`,amount:t,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:xc.startCenterWorld,curWorld:[xc.startCenterWorld[0]+i[0],xc.startCenterWorld[1]+i[1],xc.startCenterWorld[2]+i[2]]})}else if(Tc===`relax`){let e=Math.max(0,Math.min(1,a*2.5));s=mt(xc.baseMesh,xc.baseSel,e),$.setVrTweakVisual?.({active:!0,startWorld:xc.startCenterWorld,curWorld:[xc.startCenterWorld[0]+i[0],xc.startCenterWorld[1]+i[1],xc.startCenterWorld[2]+i[2]]})}else{let t=wc?r.map(e=>Math.round(e/.025)*.025):r;s=R(xc.baseMesh,{mode:e,selection:xc.baseSel,op:`move`,deltaVec:t,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:xc.startCenterWorld,curWorld:[xc.startCenterWorld[0]+i[0],xc.startCenterWorld[1]+i[1],xc.startCenterWorld[2]+i[2]]})}s?.mesh&&(t.customMesh=s.mesh,Ps({refreshInspector:!1}))}}}else r.triggerReleased?($.setVrTweakVisual?.(null),$.setVrSnapGuides?.(null),xc?.kind===`sub`&&Ps({refreshInspector:!0,refreshList:!1}),xc=null):($.setVrTweakVisual?.(null),$.setVrSnapGuides?.(null));if(r.primaryPressed)if(e===`face`)Lc({label:`Extrude`,unit:`m`,initialVal:.06,minVal:-.45,maxVal:.55,snapStep:.005,sensitivity:1.15,applyFn:(e,t,n,r)=>Mn(e,t,n,r)});else if(e===`edge`){let e=J>=0?G.parts[J]:null,t=$.getSubSelection();e?.customMesh&&t.length===1?($.setSubSelection(Yt(e.customMesh,t)),vc.pulseHaptic(`right`,.45,20)):Lc({label:`Edge Bevel`,unit:`m`,initialVal:.02,minVal:.003,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>Tt(e,t,Math.max(.003,n))})}else e===`vertex`?Lc({label:`Vertex Bevel`,unit:`m`,initialVal:.025,minVal:.004,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>Pe(e,t,Math.max(.004,n))}):($.runImmediateOp(`VR Catmull-Clark`,e=>cn(e,1)),vc.pulseHaptic(`right`,.55,24));else r.secondaryPressed&&(dc(`simulate`),vc.pulseHaptic(`right`,.45,22))}else if(U===`simulate`&&q){r.secondaryPressed&&(dc(`build`),vc.pulseHaptic(`right`,.45,22));let e=a.index>=0?a.dist:1.5*_c.scale,t=a.point||[i.origin[0]+i.dir[0]*e,Math.max(.05,i.origin[1]+i.dir[1]*e),i.origin[2]+i.dir[2]*e];if(r.triggerDown){let e=Oc;jc={code:e,pos:t},q.setInteraction({mode:e,bodyIdx:-2,pos:t,strength:e===2?18e5:e===3?-14e5:75,radius:.48})}else r.triggerReleased&&q.setInteraction(null)}return{rightHitDist:a.index>=0?a.dist:null,rightHitPos:a.point,rightHitNormal:null}}function Hc(e,t,n,r,i,a){if(na||ta)return;let s=performance.now(),c=kc>0?Math.max(1/180,Math.min(1/20,(s-kc)*.001)):1/72;kc=s;let l=t?.[0]?.refSpaceType===`local`||t?.[0]?.refSpaceType===`viewer`?1.55:0,u=[_c.origin[0],_c.origin[1]+l,_c.origin[2]],d=[0,Math.sin(_c.yaw*.5),0,Math.cos(_c.yaw*.5)],f=vc.update(r,i,a,{rigOrigin:u,rigQuat:d,rigScale:_c.scale,headPose:n,dtSec:c,nowMs:s}),p=yc.update({model:zc(),head:f.head,leftHand:f.left,rightHand:f.right,rigOrigin:u,rigQuat:d,rigScale:_c.scale}),m=Vc(f,p,c),h=[_c.origin[0],_c.origin[1]+l,_c.origin[2]],g=[0,Math.sin(_c.yaw*.5),0,Math.cos(_c.yaw*.5)];vc.resyncRig({rigOrigin:h,rigQuat:g,rigScale:_c.scale}),yc.syncWorldPose({rigOrigin:h,rigQuat:g,rigScale:_c.scale,head:f.head,leftHand:f.left});let _=m.rightHitDist,v=m.rightHitPos,y=m.rightHitNormal;if(p.hit){let e=yc.getPose(),t=e?en(e,p.hit.u,p.hit.v):null;t&&f.right.rayOrigin&&(v=t,_=Math.hypot(t[0]-f.right.rayOrigin[0],t[1]-f.right.rayOrigin[1],t[2]-f.right.rayOrigin[2]),y=e.normal)}bc=vc.buildXrOverlayGeometry({rigScale:_c.scale,rightHitDist:_,rightHitPos:v,rightHitNormal:y,proximitySphere:Ec,bimanualRing:Dc,simToolFx:U===`simulate`&&jc&&f.right.rayOrigin?{mode:jc.code,origin:[...f.right.rayOrigin],hitPos:[...jc.pos],timeSec:s*.001}:null,hideRadialWheel:!0});let b=U===`build`?$.buildOverlayGeometry():null,x=cs?cs.buildPeer3dOverlayGeometry(G):null,S=b;if(x&&x.length>0){let e=b?.lines,t=x;e&&e.length>0&&(t=new Float32Array(e.length+x.length),t.set(e,0),t.set(x,e.length)),S={lines:t,tris:b?.tris||null}}let C=-1;if(U===`build`&&J>=0&&(C=K.subPrims.findIndex(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===J),C<0&&Array.isArray(K.selfGravitatingHydroParts))){let e=K.selfGravitatingHydroParts.findIndex(e=>e.origPartIndex===J);e>=0&&(C=K.subPrims.length+e)}let w=qs(),T=U===`build`&&$.getSelectionMode()===`body`?Vs():null;for(let e=0;e<t.length;e+=1){let n=t[e],r=Mt({rigOrigin:h,rigQuat:g,rigScale:_c.scale,xrEyeView:n,reversedZ:!1,nearOverride:.04,farOverride:160});o.render({camera:X,compiled:K,session:U===`simulate`?q:null,selectedSubIdx:C,selectedSubIndices:w,gizmoPos:T,gizmoHoverAxis:-1,toolIndicator:jc,overlayMode:aa,emSensor:oa,emFieldLines:ua,lightTheme:Z(),lightsOut:da,blackbodyLights:fa,wingsOverlay:S,inVolumeScene:fo?.getRenderScene?.()||null,xrOverlay:bc,xrPanel:yc.isOpen()?yc:null,xrEyeView:{...n,eye:r.eye,vp:r.vp,invVp:r.invVp}})}if(U===`simulate`&&q&&Wi&&!Ji&&!$i){let e=q;ra(async()=>{if(na||ta||q!==e)return;let t=!!e.compiled?.activePhysics?.neutronics,n=await e.step(Gi,{readTelemetry:t||Qa++%6==0});n&&q===e&&sc(n)}).catch(()=>{})}}E?.addEventListener(`click`,()=>{Mc.toggleXr(Hc)},{signal:i});function Uc(e){if(nc(),G.parts.length>=384){Q(`Reached maximum of 384 primitives.`);return}if(Bo(G.parts)>=96){Q(`Reached maximum of 96 rigid bodies (weld parts together to add more).`);return}let t=J>=0?G.parts[J]:null,n=it?.value||``,r=n||(e===`Tube`?`Fe`:e===`Torus`?`Cu`:`Al`),i=n?ie(r,ot?.value||null):null,a=n?se(dt?.value||null):null;if(re([...G.parts,{material:r,isotope:i,polytopeId:a}])>64){Q(`Cannot add ${i||r} ${e}: exceeds 64 unique material limit.`);return}let o=U===`simulate`;dc(`build`);let s=Na,c=ae(r,i,a),l=s>=1e6&&c.boilTempK<120;G.parts.length===0&&s>=1e6&&G.environment===`earth_lab`&&(G.environment=`deep_space`,Xr&&(Xr.value=`deep_space`));let u=e===`Tube`?[.16,.14,.16]:e===`Cylinder`?[.09,.24,.09]:e===`Gear`?[.24,.045,.24]:e===`Blade`?[.025,.16,.08]:e===`Sphere`&&l?[.5,.5,.5]:[.14,.14,.14],d=[Math.max(Ue,Math.min(Se,u[0]*s)),Math.max(Ue,Math.min(Se,u[1]*s)),Math.max(Ue,Math.min(Se,u[2]*s))],f=t&&Math.abs(Math.log10(Math.max(1e-16,t.scale[0],t.scale[1],t.scale[2])/Math.max(1e-16,d[0],d[1],d[2])))<=2.5,p=e=>Math.abs(e)>=.001&&Math.abs(e)<1e4?Number(e.toFixed(3)):e,m=f?[Math.max(-me,Math.min(me,p(t.pos[0]+t.scale[0]+d[0]+.04*s))),t.pos[1],t.pos[2]]:s>=1e6?G.parts.length===0?[0,0,0]:[X.target[0]||0,X.target[1]||0,X.target[2]||0]:[0,p(Math.max(d[1]+.02*s,.2*s)),0],h=ma++,g=i&&r!==i.split(`-`)[0]?`${r} (${i})`:i||r,_=et({id:`part-${h}-${Date.now().toString(36).slice(-4)}`,name:`${g}${a?` (${a})`:``} ${e} ${G.parts.length+1}`,shape:e,material:r,isotope:i,polytopeId:a,pos:m,scale:d,tempK:l?12:300},G.parts.length);Ba=J,G.parts.push(_),J=G.parts.length-1,Va=J,Y.clear(),Y.add(J),Ps({refreshList:!0,refreshInspector:!0}),$?.onPartSelectionChanged?.(),jo(),Q(o?`Switched to Build CAD — added ${g} ${e} (${Xe(s,2)})`:`Added ${g} ${e} (${Xe(s,2)} scale)`)}d.addEventListener(`click`,()=>dc(`build`),{signal:i}),f.addEventListener(`click`,()=>dc(`simulate`),{signal:i}),m.addEventListener(`click`,()=>{if(ta){cc(!1),Q(`WebGPU device lost — reload page to simulate.`);return}cc(!Wi),!ds&&cs&&cs.getStatus().connected&&cs.publishSimControl({mode:U,simPlaying:Wi,simDtSec:Gi,reset:!1})},{signal:i}),h.addEventListener(`click`,async()=>{!q||ta||$i||(cc(!1),await ra(async()=>{if(na||ta||$i||!q)return;let e=q,t=await e.step(Gi,{readTelemetry:!0});!na&&!ta&&q===e&&sc(t)}))},{signal:i}),li?.addEventListener(`input`,()=>{ss(rs(li.value),{syncUrl:!1,pin:!0})},{signal:i}),li?.addEventListener(`change`,()=>{ss(rs(li.value),{syncUrl:!0,pin:!0})},{signal:i}),di?.addEventListener(`click`,e=>{let t=e.target?.closest?.(`button[data-dt-s], button[data-dt-ms]`);if(!t)return;let n=t.getAttribute(`data-dt-s`),r=t.getAttribute(`data-dt-ms`),i=n===null?r===null?NaN:Number(r)*.001:Number(n);Number.isFinite(i)&&i>0&&ss(i,{syncUrl:!0,pin:!0})},{signal:i}),fi?.addEventListener(`change`,()=>{let e=$e(fi.value);e===null?(Q(`Enter a time step with units, such as 1 ms.`),fi.value=Xt(Gi)):ss(e,{syncUrl:!0,pin:!0})},{signal:i}),fi?.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),fi.blur())},{signal:i}),g.addEventListener(`click`,()=>{if(!(!q||ta)){if(q.reset(),sc(q.getTelemetry()),Wa){let e=Us(Wa);Wa.smoothVel=[0,0,0],e&&(Wa.lastPos=[...e.pos])}Q(`Reset simulation state`),!ds&&cs&&cs.getStatus().connected&&cs.publishSimControl({mode:U,simPlaying:Wi,simDtSec:Gi,reset:!0})}},{signal:i}),Te.addEventListener(`change`,()=>{Ko=!0,qo(),Jo()},{signal:i}),ke.addEventListener(`click`,()=>{let e=String(Te.value||``);if(e.startsWith(`nuclear:`)&&fo){let t=e.slice(8);fo.activate(`nuclear`,t,{snapScale:!1,syncPart:!1,focusDock:!0});return}let t=s.find(t=>t.id===e)||s[0];fc(t,{activeTemplateId:null}),Q(`Loaded "${t.name}"`)},{signal:i}),qe.addEventListener(`click`,async()=>{let e=(U===`simulate`?ze:Le).href;try{await navigator.clipboard.writeText(e),Q(`Link copied`)}catch{let t=c(`share-fallback`);t.value=e,t.hidden=!1,t.focus(),t.select(),Q(`Copy the selected link`)}},{signal:i}),window.addEventListener(`popstate`,()=>{let e=Oe(window.location.search,window.location.hash,s,`electric-motor-cart`),t=Ui;Ui=!0;try{if(e.startEmpty)fc({id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[]},{activeTemplateId:null});else if(e.hasExplicitTemplate){let t=_a.find(t=>t.id===e.templateId);t&&fc(t,{activeTemplateId:t.id})}else e.resolvedPreset&&e.resolvedPreset.id!==G.id&&fc(e.resolvedPreset,{activeTemplateId:null});e.emSensor?Cs(e.emSensor,{syncUrl:!1,syncWidget:!0}):Cs(Gn(),{syncUrl:!1,syncWidget:!0}),e.autoStartSim&&G.parts.length>0&&U!==`simulate`?dc(`simulate`):!e.autoStartSim&&U===`simulate`&&dc(`build`)}finally{Ui=t}let n=new URLSearchParams(window.location.search),r=n.get(`slab`),i=n.get(`lab`),a=n.get(`facility`);if(r&&String(r).toLowerCase().startsWith(`nuclear:`)&&fo){let e=String(r).slice(8).trim();fo.activate(`nuclear`,e||`iter-q10`,{snapScale:!1,syncPart:!1,focusDock:!0})}else i&&String(i).toLowerCase()===`nuclear`&&fo?fo.activate(`nuclear`,`iter-q10`,{snapScale:!1,syncPart:!1,focusDock:!0}):a&&ur.includes(String(a).toLowerCase())&&fo&&fo.activate(`nuclear`,String(a).toLowerCase(),{snapScale:!1,syncPart:!1,focusDock:!0});Jo()},{signal:i}),Me.addEventListener(`click`,()=>{fc({id:`custom-${Date.now().toString(36)}`,name:`Custom Machine`,description:`Built from scratch out of pure ULG Gate 1–2 material primitives.`,environment:`earth_lab`,parts:[]},{activeTemplateId:null}),Q(`Cleared workbench (0 parts) — add primitives to start building!`)},{signal:i});for(let e of document.querySelectorAll(`[data-add-shape]`))e.addEventListener(`click`,()=>Uc(e.getAttribute(`data-add-shape`)),{signal:i});Pn.addEventListener(`click`,()=>{if(nc(),J<0||Ba<0||Ba===J||Ba>=G.parts.length){Q(`Select a second part after a Tube/reference part to align concentrically.`);return}let e=G.parts[Ba],t=G.parts[J];t.pos=[...e.pos],t.rotDeg=[...e.rotDeg],Ps({restartIfSim:!0,refreshInspector:!0}),Q(`Aligned "${t.name}" concentrically with "${e.name}"`)},{signal:i}),N.addEventListener(`change`,()=>{let e=Je(N.value);Number.isFinite(e)&&e===ut(e)?Qo(e,{focusCamera:!0}):Q(`Enter a positive length from 1 fm to 10²⁵ m.`),N.value=we(Na)},{signal:i}),N.addEventListener(`keydown`,e=>{e.key===`Enter`&&N.blur()},{signal:i}),Wt?.addEventListener(`input`,()=>{let e=Number(Wt.value);Number.isFinite(e)&&Qo(10**e,{focusCamera:!0,syncUrl:!1})},{signal:i}),Wt?.addEventListener(`change`,()=>{let e=Number(Wt.value);Number.isFinite(e)&&Qo(10**e,{focusCamera:!0,syncUrl:!0})},{signal:i}),qt?.addEventListener(`click`,e=>{let t=e.target?.closest?.(`button[data-scale-m]`);if(!t)return;let n=Number(t.getAttribute(`data-scale-m`));Number.isFinite(n)&&n>0&&(Qo(n,{focusCamera:!0,syncUrl:!0}),Q(`Schroeder Scale: ${Xe(Na,2)} (${He(Na)}, L=${Fe(Na)})`))},{signal:i}),ln?.addEventListener(`click`,()=>{Wo(),Q(`Focused camera at ${Xe(Na,2)} scale`)},{signal:i}),gn?.addEventListener(`click`,()=>{U!==`build`&&dc(`build`),$.getSelectionMode()!==`body`&&$.setSelectionMode(`body`),Q(Ls(!Ha)?`Box Marquee Select ON — drag rectangle in 3D viewport (Shift adds, Ctrl toggles)`:`Box Marquee Select OFF (Shift/Ctrl+Drag still draws marquee anytime)`)},{signal:i}),In.addEventListener(`click`,()=>{if(nc(),J<0||Ba<0||Ba===J||Ba>=G.parts.length){Q(`Select a second part after a reference part to snap flush.`);return}let e=G.parts[Ba],t=G.parts[J],n=e.pos[0]+e.scale[0]+t.scale[0];t.pos=[Math.max(-me,Math.min(me,Math.abs(n)>=.001&&Math.abs(n)<1e4?Number(n.toFixed(3)):n)),e.pos[1],e.pos[2]],Ps({restartIfSim:!0,refreshInspector:!0}),Q(`Snapped "${t.name}" flush against "${e.name}" (+X)`)},{signal:i}),Hn.addEventListener(`click`,()=>{nc();let e=[...Y].filter(e=>e>=0&&e<G.parts.length);if(e.length<2){Q(`Multi-select at least 2 parts (Box drag, Shift+Click, or Ctrl+Click) to weld into one rigid body.`);return}let t=`w${ma++}-${Date.now().toString(36).slice(-3)}`,n=wn(e.map(e=>({...G.parts[e],weldGroupId:t})));if(n.groups.length>1){Q(`Cannot weld: ${n.groups.length} disconnected pieces do not physically touch (move together or add a bracket).`,3600);return}for(let n of e)G.parts[n].weldGroupId=t;Ps({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),Q(`Welded ${e.length} touching primitives into solid group "${t}"`)},{signal:i}),Wn.addEventListener(`click`,()=>{nc();let e=[...Y].filter(e=>e>=0&&e<G.parts.length);if(!e.length&&J>=0&&e.push(J),e.length){if(Bo(G.parts.map((t,n)=>e.includes(n)?{...t,weldGroupId:null}:t))>96){Q(`Cannot unweld: exceeds 96 rigid body limit.`);return}for(let t of e)G.parts[t].weldGroupId=null;Ps({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),Q(`Unwelded selected primitive(s)`)}},{signal:i});function Wc(){nc();let e=[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>e-t);if(e.length===0&&J>=0&&J<G.parts.length&&e.push(J),e.length===0)return;if(G.parts.length+e.length>384){Q(`Reached maximum of 384 primitives.`);return}let t=U===`simulate`;dc(`build`),$.pushUndoSnapshot?.(`Duplicate ${e.length} part(s)`);let n=1/0,r=-1/0;for(let t of e){let e=G.parts[t];n=Math.min(n,e.pos[0]-e.scale[0]),r=Math.max(r,e.pos[0]+e.scale[0])}let i=Math.max(Ue,r-n),a=i+Math.max(.04*Na,i*.15),o=new Map,s=`dup${ma++}`,c=[];for(let t of e){let n=G.parts[t],r=null;n.weldGroupId&&e.length>1?(o.has(n.weldGroupId)||o.set(n.weldGroupId,`${s}-${n.weldGroupId}`.slice(0,48)),r=o.get(n.weldGroupId)):n.weldGroupId&&(r=n.weldGroupId);let i=ma++;c.push(et({...n,customMesh:n.customMesh?ht(n.customMesh):null,id:`part-${i}-${Date.now().toString(36).slice(-4)}`,name:`${n.name} Copy`,weldGroupId:r,pos:[Math.max(-me,Math.min(me,n.pos[0]+a)),n.pos[1],n.pos[2]]},G.parts.length+c.length))}if(Bo([...G.parts,...c])>96){Q(`Reached maximum of 96 rigid bodies.`);return}let l=G.parts.length;G.parts.push(...c),Ba=J,Y.clear();for(let e=0;e<c.length;e+=1)Y.add(l+e);J=G.parts.length-1,Va=l,Ps({refreshList:!0,refreshInspector:!0}),Fs(),Q(t?`Switched to Build CAD — duplicated ${c.length} part${c.length===1?``:`s`}`:`Duplicated ${c.length} part${c.length===1?``:`s`}`)}function Gc(){let e=[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>t-e);if(e.length===0&&J>=0&&J<G.parts.length&&e.push(J),e.length===0)return;let t=e.length,n=t===1?G.parts[e[0]].name:`${t} parts`,r=U===`simulate`;ha=null,dc(`build`),$.pushUndoSnapshot?.(`Delete ${n}`);for(let t of e)G.parts.splice(t,1);let i=e[e.length-1];J=Math.min(i,G.parts.length-1),Ba=J>0?J-1:-1,Va=J,Y.clear(),J>=0&&Y.add(J),Ps({refreshList:!0,refreshInspector:!0}),Fs(),Q(r?`Switched to Build CAD — deleted ${n}`:`Deleted ${n}`)}function Kc(){nc();let e=[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>e-t);if(e.length===0&&J>=0&&J<G.parts.length&&e.push(J),e.length===0)return Q(`Select one or more parts to copy.`),{ok:!1,count:0};let t=e.map(e=>G.parts[e]),n=on(t,{workingScaleM:Na,sourceAssemblyId:G.id});Oa=It(n),ka=0;try{window.localStorage?.setItem?.(at,n)}catch{}try{navigator.clipboard?.writeText?.(n)?.catch?.(()=>{})}catch{}return Is(),Q(`Copied ${t.length} part${t.length===1?``:`s`} — press Ctrl+V to paste`),{ok:!0,count:t.length,payload:Oa}}function qc({rawText:e=null}={}){let t=null;if(e!=null){if(t=It(e),t){Oa=t,ka=0;try{window.localStorage?.setItem?.(at,on(t.parts,{workingScaleM:t.workingScaleM,sourceAssemblyId:t.sourceAssemblyId}))}catch{}}}else t=Oa||Da();if(!t||!t.parts?.length)return Q(`Nothing copied yet — select part(s) and click Copy (Ctrl+C).`),{ok:!1,count:0};let n=ka+1,r=Re(G,t,{pasteCount:n,workingScaleM:Na,tagPrefix:`paste${ma++}`});if(!r.ok)return Q(r.error),{ok:!1,count:0,error:r.error};let i=U===`simulate`;fo?.isNuclearActive?.()&&fo.deactivate({silent:!0}),dc(`build`),$.pushUndoSnapshot?.(`Paste ${r.parts.length} part(s)`),G.parts.push(...r.parts),Oa=t,ka=n;let a=r.parts.map((e,t)=>r.firstNewIdx+t);Ba=J,Y.clear();for(let e of a)Y.add(e);return J=a[a.length-1],Va=r.firstNewIdx,Ps({refreshList:!0,refreshInspector:!0}),Fs(),Is(),Q(i?`Switched to Build CAD — pasted ${r.parts.length} part${r.parts.length===1?``:`s`}`:`Pasted ${r.parts.length} part${r.parts.length===1?``:`s`}`),{ok:!0,count:r.parts.length,indices:a}}Kn?.addEventListener(`click`,()=>{Kc()},{signal:i}),Jn?.addEventListener(`click`,()=>{qc()},{signal:i}),Yn.addEventListener(`click`,Wc,{signal:i}),Xn.addEventListener(`click`,Gc,{signal:i});function Jc({material:e=null,isotope:t=void 0,polytopeId:n=void 0}={}){let r=e||it?.value||`C`,i=t===void 0?ie(r,ot?.value||null):ie(r,t),a=se(n===void 0?dt?.value:n)||ce(r),o=pc(a,ft(a,{radiusM:Math.max(Ue,Math.min(Se,.16*Na))}),{material:r,isotope:i,polytopeId:a,alreadyScaled:!0});return o>=0&&($?.onPartSelectionChanged?.(),jo()),o}let Yc=`add`,Xc=L({mode:`modal`,title:`ULG Periodic Table, Compounds & Material Polytope Selector`,allowSpawnPolytopeAction:!0,onSelect:e=>{if(!e||!e.material)return;Ri(it,{includeAuto:!0}),Ri(mr,{includeAuto:!1});let t=(e,t)=>{e&&!Array.from(e.options).some(e=>e.value===t)&&e.appendChild(Fo(`option`,{value:t},t))};if(e.action===`spawn-polytope`){t(it,e.material),it&&(it.value=e.material),Bi(ot,e.material,e.isotope||null),zi(dt,e.material,e.polytopeId||e.effectivePolytopeId||null),$c(),Jc({material:e.material,isotope:e.isotope||null,polytopeId:e.polytopeId||e.effectivePolytopeId||null});return}Yc===`inspector`&&J>=0&&J<G.parts.length?(t(mr,e.material),mr&&(mr.value=e.material),Bi(hr,e.material,e.isotope||null),zi(gr,e.material,e.polytopeId||null),tc(mr,e)&&Q(`Assigned ${e.resolvedMaterial?.name||e.material}`)):(t(it,e.material),it&&(it.value=e.material),Bi(ot,e.material,e.isotope||null),zi(dt,e.material,e.polytopeId||null),$c(),Q(`Selected ${e.resolvedMaterial?.name||e.material} for new primitives`))}});function Zc(e=`add`,t={}){Yc=e===`inspector`?`inspector`:`add`;let n=Yc===`inspector`&&J>=0?G.parts[J]:null,r=n?{material:n.material,isotope:n.isotope||null,polytopeId:n.polytopeId||null}:{material:it?.value||`C`,isotope:ot?.value||null,polytopeId:dt?.value||null};return Xc.open(r,t),Xc}let Qc=de(()=>{if(Ri(it,{includeAuto:!0}),Ri(mr,{includeAuto:!1}),J>=0&&J<G.parts.length){let e=G.parts[J];mr&&Array.from(mr.options).some(t=>t.value===e.material)&&(mr.value=e.material)}$c()});xt?.addEventListener(`click`,()=>Zc(`add`),{signal:i}),_r?.addEventListener(`click`,()=>Zc(`inspector`),{signal:i}),kt?.addEventListener(`click`,()=>Jc(),{signal:i}),vr?.addEventListener(`click`,()=>{if(nc(),J<0||J>=G.parts.length)return;let e=G.parts[J],t=se(gr?.value||e.polytopeId)||ce(e.material),n=ft(t,{radiusM:Math.max(Ue,Math.max(e.scale[0],e.scale[1],e.scale[2]))});G.parts[J]=et({...e,shape:`CustomMesh`,customMesh:n,polytopeId:t},J),Ps({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$?.onPartSelectionChanged?.(),Q(`Applied Ice9 crystal habit mesh (${t}) to ${e.name}`)},{signal:i});function $c(){if(Ao(),Is(),!V)return;let e=String(it?.value||``).trim();if(!e){V.textContent=`Choose a material to preview its properties and use it for new parts.`;return}let t=ae(e,ie(e,ot?.value||null),se(dt?.value||null));V.textContent=`${t.isotope&&t.nuclearClosure?`${t.isotope} (${t.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${t.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV) · `:``}${t.polytope?`Polytope ${t.polytope.id} [${t.polytope.spaceGroupSymbol}] · `:``}ρ=${Math.round(t.rhoSolid)} kg/m³ · Tm=${Math.round(t.meltTempK)} K · σ=${Lo(t.sigmaSPerM,`S/m`)}`+(t.mSatT>.01?` · B_r≤${t.mSatT.toFixed(2)}T`:``)+(t.nuclear.macroSigF2>1e-4?` · Fissile Σf2=${t.nuclear.macroSigF2.toFixed(2)}/m`:``)}it?.addEventListener(`change`,()=>{Bi(ot,it.value,ot?.value||null),zi(dt,it.value,dt?.value||null),$c()},{signal:i}),ot?.addEventListener(`change`,()=>$c(),{signal:i}),dt?.addEventListener(`change`,()=>$c(),{signal:i}),vt?.addEventListener(`click`,()=>{if(J<0||J>=G.parts.length){Q(`Select a part first to match its material into the brush.`);return}let e=G.parts[J];it&&!Array.from(it.options).some(t=>t.value===e.material)&&it.appendChild(Fo(`option`,{value:e.material},e.material)),it&&(it.value=e.material),Bi(ot,e.material,e.isotope||null),zi(dt,e.material,e.polytopeId||null),$c(),Q(`Brush matched ${e.isotope||e.material}`)},{signal:i}),yt?.addEventListener(`click`,()=>{if(J<0||J>=G.parts.length){Q(`Select a part first to apply the brush material.`);return}let e=String(it?.value||``).trim();if(!e){Q(`Pick a specific material in the brush (not Auto) first.`);return}let t=ie(e,ot?.value||null),n=se(dt?.value||null);mr&&!Array.from(mr.options).some(t=>t.value===e)&&mr.appendChild(Fo(`option`,{value:e},e)),mr&&(mr.value=e),Bi(hr,e,t),zi(gr,e,n),tc(mr,{isotope:t,polytopeId:n})&&Q(`Applied ${t||e} to selected part${Y.size>1?`s`:``}`)},{signal:i}),$c();let el=[fr,pr,mr,hr,gr,br,xr,Sr,Cr,wr,Tr,Er,Dr,Or,kr,Ar,jr,Mr,Nr,Pr,...Fr,...Ir,Lr,Rr,zr,Br,Vr].filter(Boolean);for(let[e,t]of[[Fr,Zt],[Ir,Ye]])for(let n of e)n.min=String(-t),n.max=String(t);for(let e of el)e.addEventListener(`input`,()=>{ha=e},{signal:i}),e.matches(`input[type="text"],input[type="number"]`)&&e.addEventListener(`keydown`,t=>{t.key===`Escape`&&(t.preventDefault(),ha=null,ec(),e.blur()),t.key===`Enter`&&e.blur()},{signal:i}),e.addEventListener(`change`,()=>tc(e),{signal:i});_i.addEventListener(`click`,()=>Oo(`em`,{focusClose:!0}),{signal:i}),mi.addEventListener(`click`,()=>Oo(`scale`,{focusClose:!0}),{signal:i}),Ce.addEventListener(`click`,()=>{Oo(`inspector`),fi.focus(),fi.select()},{signal:i});function tl({floorEnabled:e,gravityEnabled:t}={}){nc(),typeof e==`boolean`&&(G.floorEnabled=e),typeof t==`boolean`&&(G.gravityEnabled=t);let n=jt(G);return vs(),K=Be(G),U===`simulate`&&q&&typeof q.setEnvironment==`function`&&q.setEnvironment({floorEnabled:n.floorEnabled,gravityEnabled:n.gravityEnabled,gravityY:n.gravityY}),Ns(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),{environment:n.id,floorEnabled:n.floorEnabled,gravityEnabled:n.gravityEnabled,gravityY:n.gravityY}}Xr.addEventListener(`change`,()=>{nc(),G.environment=Xr.value,delete G.floorEnabled,delete G.gravityEnabled,vs(),Ps({restartIfSim:!0,refreshInspector:!1})},{signal:i}),Qr?.addEventListener(`change`,()=>{tl({floorEnabled:!!Qr.checked})},{signal:i}),$r?.addEventListener(`change`,()=>{tl({gravityEnabled:!!$r.checked})},{signal:i}),Zr.addEventListener(`change`,()=>{aa=Math.max(0,Math.min(4,Math.trunc(Number(Zr.value)||0)))},{signal:i});for(let e of document.querySelectorAll(`[data-tool]`))e.addEventListener(`click`,()=>{Uo(),ia=e.getAttribute(`data-tool`)||`orbit`;for(let t of document.querySelectorAll(`[data-tool]`)){let n=t===e;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}Vo()},{signal:i});function nl(e={}){let t={...G,...e};delete t.workingScaleM,delete t.simDtSec;let n=G.workingScaleM!=null||G.parts.length===0||K?.scaleChart?.isIdentityChart===!1,r=ut(Na);return n&&Math.abs(Math.log10(r))>.05&&(t.workingScaleM=r),Ki&&Number.isFinite(Gi)&&Gi>0&&(t.simDtSec=Gi),t}Zn?.addEventListener(`keydown`,e=>{e.key===`Enter`&&!e.isComposing&&(e.preventDefault(),Qn?.click())},{signal:i}),Qn.addEventListener(`click`,()=>{try{nc();let e=String(Zn.value||``).trim().slice(0,80).trim()||String(G.name||``).trim().slice(0,80).trim()||`Saved Assembly`,t=e.toLowerCase(),n=(ya?_a.find(e=>e.id===ya&&String(e.name||``).trim().slice(0,80).trim().toLowerCase()===t):null)||_a.find(e=>String(e.name||``).trim().slice(0,80).trim().toLowerCase()===t)||null,r=n?n.id:`tpl-${e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).slice(0,32)}-${ma++}-${Date.now().toString(36).slice(-4)}`,i=_a.reduce((e,t)=>Math.max(e,Number(t?.savedAtMs)||0),0),a=nl({id:r,name:e,savedAtMs:Math.max(Date.now(),i+1)}),o=Ht(a);if(!o.ok){Q(`Cannot save "${e}": ${o.error}`,4500);return}let s=zt(a,void 0,_a);if(!s.ok){Q(`Cannot save "${e}": ${s.error}`,4500);return}let c=++Ja;_a=s.templates,Ka=s.persisted,G.id=r,G.name=e,Ko=!1,qo(),G.savedAtMs=s.savedTemplate.savedAtMs,a.workingScaleM==null?delete G.workingScaleM:G.workingScaleM=a.workingScaleM,a.simDtSec==null?delete G.simDtSec:G.simDtSec=a.simDtSec,Zn.value=e,ya=r,ba=null,nn(r),ic(),$o({templateId:r});let l=n?`Updated`:`Saved`,u=s.savedTemplate,d=G.parts.length;Ta(async()=>{try{let t=await Pt(u,void 0,Ka?null:_a);if(await Dn(r),na||c!==Ja)return;if(!t.ok){Q(`Cannot save "${e}": ${t.error}`,4500);return}_a=t.templates,Ka=t.persisted,ic();let n=!t.localPersisted&&t.idbPersisted?` · IndexedDB`:t.partialLocalPersisted?` · IndexedDB+Local`:``;Q(t.persisted?`${l} template "${e}" (${d} parts${n})`:`Saved "${e}" in session only (browser storage unavailable or full)`)}catch(e){na||Q(`Save failed: ${e?.message||e}`,4500)}})}catch(e){Q(`Save failed: ${e?.message||e}`,4500)}},{signal:i}),fo=wo({device:a,canvas:t,existingContext:o.context,existingFormat:o.format,dockMountEl:ii,scaleStripEl:C,viewportBarEl:T,autoCheckboxEl:w,headerBtnEl:x,getScaleM:()=>Na,getCameraTarget:()=>[...X.target],getSelectedPart:()=>J>=0&&J<G.parts.length?G.parts[J]:null,isLightTheme:Z,onSnapScale:e=>{Qo(e,{focusCamera:!0,syncUrl:!0})},onApplyCameraPose:e=>{e&&(X.yaw=e.yaw,X.pitch=e.pitch,X.distance=e.distance,X.target=[...e.target],uo())},onFocusDockTab:()=>Oo(`scale-lab`,{focusClose:!0}),onStateChange:e=>{Ds(e)},showToast:Q,signal:i}),Ds(),us=qa({getFullLawGraph:(e,t)=>ks(e,t),getAssemblyParts:()=>G.parts,signal:i});let rl=(e={})=>{Do.isMobileLayout()&&jo({restoreFocus:!1}),us.open({partIdx:e.partIdx===void 0?-1:e.partIdx,focusNodeId:e.focusNodeId||null})};b?.addEventListener(`click`,()=>rl({partIdx:-1}),{signal:i}),hi?.addEventListener(`click`,()=>rl({partIdx:-1}),{signal:i}),oi?.addEventListener(`click`,()=>rl({partIdx:Os()}),{signal:i});function il(e){if(!(!S||!e))if(S.classList.toggle(`active`,!!e.connected),S.setAttribute(`aria-pressed`,e.connected?`true`:`false`),e.connected){let t=e.workMode===`personal`?`Zone`:`Shared`;c(`mp-label`).textContent=`${e.peerCount+1}P · ${e.poolWorkerCount}W (${t})`}else c(`mp-label`).textContent=`Multiplayer`}function al(e,t={}){if(!(!e||typeof e!=`object`||!Array.isArray(e.parts))){ds=!0;try{let n=bt(e),r=Be(n),i=U===`simulate`;G=n,K=r,pa+=1,J>=G.parts.length&&(J=G.parts.length-1),Y.clear(),J>=0&&Y.add(J),hs(),Qs(),ec(),i&&uc(),t.reason&&t.reason!==`sync-response`&&Q(`Synced bench update (${G.parts.length} parts) from peer`)}catch(e){console.warn(`[ulg-workshop-mp-sync]`,e)}finally{ds=!1}}}cs=co({onRemoteAssemblySync:(e,t)=>al(e,t),onRemoteSimControl:({mode:e,simPlaying:t,simDtSec:n,reset:r})=>{ds=!0;try{Number.isFinite(Number(n))&&Number(n)>0&&ss(Number(n),{syncUrl:!1,pin:!0}),e===`simulate`&&U!==`simulate`?dc(`simulate`):e===`build`&&U!==`build`&&dc(`build`),r&&q&&!ta&&(q.reset(),sc(q.getTelemetry())),typeof t==`boolean`&&U===`simulate`&&cc(t)}finally{ds=!1}},onComputeTaskRequest:async({taskType:e,payload:t})=>{if(na||ta)throw Error(`Peer WebGPU device unavailable`);return ra(async()=>{if(na||ta)throw Error(`Peer WebGPU device disposed`);if(e===`eshkol-distill-sample`){let e=await Ai(a,t.strippedAssembly,{axisName:t.axisName||`temperatureK`,xVal:Number(t.xVal)||300,stepsPerSample:Math.max(1,Math.min(12,Math.trunc(Number(t.stepsPerSample)||6))),dtFrame:Number(t.dtFrame)||1/60,probeTag:`pool-${t.probeTag||`s`}`});return e?{simTimeS:e.simTimeS||0,totalKeJ:e.totalKeJ||0,maxSolidTempK:e.maxSolidTempK||300,emPeakBT:e.emPeakBT||0,emPeakJ:e.emPeakJ||0,emLorentzTorqueNm:e.emLorentzTorqueNm||0,fusionPowerW:e.fusionPowerW||0,nucFissionPowerW:e.nucFissionPowerW||0,fvmPeakPressurePa:e.fvmPeakPressurePa||101325,fvmPeakTempK:e.fvmPeakTempK||300}:null}if(e===`sim-bench-step`){let e=Math.max(1,Math.min(20,Math.trunc(Number(t?.steps)||2))),n=Ee(Number(t?.dt)||1/60,{allowExtended:!0}),r=rn(a,bt(t.assembly),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-pooled-sim`}),i=null;try{for(let t=0;t<e;t+=1)i=await r.step(n,{readTelemetry:t===e-1})}finally{r.dispose()}return i?{simTimeS:i.simTimeS||0,stepCount:i.stepCount||e,totalKeJ:i.totalKeJ||0,maxSolidTempK:i.maxSolidTempK||300,emPeakBT:i.emPeakBT||0,emPeakJ:i.emPeakJ||0,fusionPowerW:i.fusionPowerW||0,nucFissionPowerW:i.nucFissionPowerW||0,fvmPeakPressurePa:i.fvmPeakPressurePa||101325,bodies:Array.isArray(i.bodies)?i.bodies.slice(0,64).map(e=>({pos:e.pos,quat:e.quat,tempK:e.tempK})):[]}:null}throw Error(`Unsupported pooled compute taskType: ${e}`)})},onStateChange:e=>{il(e),ls?.refresh?.(),us?.refresh?.({force:!1})}});function ol(){let e=cs.getStatus();return!e.connected||!e.computePoolEnabled||e.remotePoolWorkerCount<=0?null:async(e,t)=>{let n=e.map(e=>e.payload),r=await cs.executePooledSweep(n,{taskType:`eshkol-distill-sample`,localExecutor:async e=>t({payload:e})}),i=r.filter(e=>e?.remote).length,a=r.length-i;return{results:r.map(e=>({result:e?.result||null,workerId:e?.workerPeerId||cs.selfId,remote:!!e?.remote})),remoteCount:i,localCount:a}}}async function sl({usePool:e=!0,sampleCount:t=5,stepsPerSample:n=6}={}){if(nc(),$i||ta||na||G.parts.length===0)return null;$i=!0,$n.disabled=!0;let r=pa,i=bt(G),o=new AbortController;vo=o;let s=e?ol():null;Q(s?`Running PeerCompute pooled GPU sweep (${cs.getStatus().poolWorkerCount} workers) -> Eshkol distillation...`:`Running first-principles GPU sweep -> Eshkol Chebyshev distillation...`,4e3);let c=null;try{await ra(async()=>{if(na||ta||o.signal.aborted)return;let e=await ji(a,i,{axisName:`temperatureK`,axisUnit:`K`,range:[300,900],sampleCount:t,stepsPerSample:n,degree:Math.min(4,Math.max(2,t-1)),signal:o.signal,pooledExecutor:s});if(c=e,!na&&!ta&&pa===r){G.eshkolClosure=e,hs();let t=(e.maxRelError*100).toFixed(2),n=e.peerComputePool?.usedPool?` [Pool ${e.peerComputePool.remoteCount} remote / ${e.peerComputePool.localCount} local]`:``;Q(e.certifiedWithinTolerance===!0?`Distilled Eshkol closure: ${e.observable}(T) · err ${t}%${n}`:`WARN: Eshkol fit UNCERTIFIED (err ${t}% > 25%) — fail-closed to GPU PDEs`)}else !na&&!ta&&Q(`Assembly changed during distillation — discarded stale closure.`)})}catch(e){!na&&!ta&&e?.name!==`AbortError`&&Q(`Distillation error: ${e?.message||e}`)}finally{vo===o&&(vo=null),$i=!1,$n.disabled=!1}return c}ls=po({mp:cs,getCurrentAssembly:()=>G,onJoinRoom:async({roomId:e,relayUrl:t})=>{cs.setWorkingScaleM(Na);let n=await cs.joinRoom({roomId:e,relayUrl:t,initialAssembly:G});$o({}),Q(`Joined PeerCompute room "${n.roomId}" (${n.transportKind})`)},onLeaveRoom:()=>{cs.leaveRoom(),$o({}),Q(`Left PeerCompute multiplayer room`)},onSwitchSharedBench:()=>{let e=cs.switchToSharedBench();e?.assembly&&al(e.assembly,{benchId:e.benchId,reason:`switch-bench`}),$o({}),Q(`Switched to Shared Main Collaborative Bench`)},onClaimPersonalBench:()=>{cs.setWorkingScaleM(Na);let e=cs.claimPersonalBench(G);$o({}),Q(`Claimed Personal Bench Zone at (${e.origin[0].toFixed(1)}, ${e.origin[2].toFixed(1)}) m`)},onSwitchToBench:e=>{let t=cs.switchToBench(e,{currentAssembly:G});if(!t?.ok){Q(`That personal bench is Solo Locked by its owner.`);return}t.bench?.assembly&&al(t.bench.assembly,{benchId:e,reason:`switch-bench`}),$o({}),Q(`Entered bench "${e}"`)},onCopyBenchToLocal:e=>{let t=cs.getBench(e);t?.assembly&&(fc(t.assembly),Q(`Copied assembly from "${e}" to your active bench`))},onWarpToOrigin:(e,t)=>{Array.isArray(e)&&e.length>=3&&(X.target=[e[0],Math.max(.4,e[1]+.4),e[2]],uo(),kl(),Q(`Camera warped to ${t} (${e[0].toFixed(1)}, ${e[2].toFixed(1)}) m`))},onTogglePersonalCollab:e=>{cs.setPersonalBenchCollab(e),Q(e?`Personal bench unlocked for peer collaboration`:`Personal bench set to Solo Lock`)},onToggleComputePool:e=>{cs.setComputePoolEnabled(e),Q(e?`Local GPU/CPU added to room compute pool`:`Removed local node from room compute pool`)},onDelegateStrongestPeer:()=>{let e=cs.delegateBenchComputeToStrongestPeer();e&&Q(e.isRemote?`Delegated bench compute lease to peer "${e.workerCallsign}"`:`Local node is currently the strongest available GPU worker`)},onDistillEshkolPooled:()=>{sl({usePool:!0})},onCopyInviteUrl:async({roomId:e,relayUrl:t})=>{let n=st(window.location.href,{presetId:s.some(e=>e.id===G.id)?G.id:null,empty:G.parts.length===0,sim:U===`simulate`,dtSec:Gi,scaleM:Na,emSensor:oa,roomId:e,relayUrl:t,benchMode:`shared`});try{navigator.clipboard?.writeText?(await navigator.clipboard.writeText(n),Q(`Copied PeerCompute room invite: ?room=${e}`)):Q(n,4500)}catch{Q(n,4500)}},signal:i}),S?.addEventListener(`click`,()=>ls.toggle(),{signal:i}),$n.addEventListener(`click`,()=>{sl({usePool:!0})},{signal:i}),nr.addEventListener(`click`,()=>{nc(),yo=nr,ar.value=mn(nl()),ar.readOnly=!0,bo.hidden=!0,Co(),xo.href=URL.createObjectURL(new Blob([ar.value],{type:`application/json`})),xo.classList.remove(`hidden`),or?.classList.add(`hidden`),ir?.classList.remove(`hidden`),ar.focus(),ar.select(),ir.scrollIntoView({block:`nearest`})},{signal:i}),rr.addEventListener(`click`,()=>{yo=rr,ar.value=``,ar.readOnly=!1,Co(),bo.hidden=!1,bo.value=``,xo.classList.add(`hidden`),or?.classList.remove(`hidden`),ir?.classList.remove(`hidden`),ar.focus(),ir.scrollIntoView({block:`nearest`})},{signal:i}),or?.addEventListener(`click`,()=>{try{let e=fe(ar.value);fc(e,{activeTemplateId:null}),To({restoreFocus:!0}),Q(`Imported "${e.name}" (${e.parts.length} parts)`)}catch(e){Q(`Import failed: ${e?.message||e}`)}},{signal:i}),cr?.addEventListener(`click`,()=>{To({restoreFocus:!0})},{signal:i});function cl(e){let n=t.getBoundingClientRect();return{ndcX:(e.clientX-n.left)/Math.max(1,n.width)*2-1,ndcY:1-(e.clientY-n.top)/Math.max(1,n.height)*2,aspect:Math.max(.2,n.width/Math.max(1,n.height))}}function ll(e,t,n,r){if(t===1)return 65;let i=e?.compiled?.bodies||[],a=e?.compiled?.materialBank?.materials||[],o=e?.getTelemetry?.()?.bodies||[],s=e=>{if(!e)return 1200;let t=a[e.primaryMatIdx],n=Math.max(120,Number(t?.heatCapacityJKgK)||450),r=Math.max(.05,Number(e.initMass)||Number(e.mass)||1);return Math.max(50,r*n)},c=n>=0&&i[n]?s(i[n]):i[0]?s(i[0]):1200;if(Array.isArray(r))for(let e of o)Math.hypot(e.pos[0]-r[0],e.pos[1]-r[1],e.pos[2]-r[2])<.45&&i[e.bodyIdx]&&(c=Math.min(c,s(i[e.bodyIdx])));return Math.max(45e3,Math.min(8e7,c*(t===2?480:420)))}let ul=new Map,dl=null,fl=0,pl=0,ml=0,hl=1;function gl(e,t){if(!Number.isFinite(e)||!Number.isFinite(t))return;Wa&&(Math.abs(e)>.5||Math.abs(t)>.5)&&Ws({silent:!0}),uo();let n=Math.cos(X.pitch),r=Math.sin(X.pitch),i=Math.sin(X.yaw),a=Math.cos(X.yaw),o=a,s=-i,c=-r*i,l=n,u=-r*a,d=X.distance*.0016;X.target[0]+=(-e*o+t*c)*d,X.target[1]=io()?Math.max(.05,X.target[1]+t*l*d):X.target[1]+t*l*d,X.target[2]+=(-e*s+t*u)*d,uo()}function _l(e,{trackScale:t=!0}={}){!Number.isFinite(e)||e<=0||(Ga=null,uo(),X.distance=jn(X.distance*e,Ct,kn),t&&Zo({syncUrl:!1}))}_?.addEventListener(`click`,()=>_l(1/1.24),{signal:i}),v?.addEventListener(`click`,()=>_l(1.24),{signal:i}),y?.addEventListener(`click`,()=>{if(fo?.isNuclearActive?.()){let e=fo.getNuclearCameraPose?.();e&&(X.yaw=e.yaw,X.pitch=e.pitch,X.distance=e.distance,X.target=[...e.target],uo());return}Go()},{signal:i}),t.addEventListener(`touchstart`,e=>{if(e.touches&&e.touches.length>=2){e.preventDefault(),Uo({releaseCapture:!1});let t=e.touches[0],n=e.touches[1];fl=Math.hypot(t.clientX-n.clientX,t.clientY-n.clientY),pl=.5*(t.clientX+n.clientX),ml=.5*(t.clientY+n.clientY)}},{passive:!1,signal:i}),t.addEventListener(`touchmove`,e=>{if(e.touches&&e.touches.length>=2){if(e.preventDefault(),ul.size<2){let t=e.touches[0],n=e.touches[1],r=Math.hypot(t.clientX-n.clientX,t.clientY-n.clientY),i=.5*(t.clientX+n.clientX),a=.5*(t.clientY+n.clientY);fl>4&&r>4&&(_l(Math.max(.72,Math.min(1.38,fl/r))),gl(i-pl,a-ml)),fl=r,pl=i,ml=a}}else (ul.size>0||W)&&e.preventDefault()},{passive:!1,signal:i});let vl=e=>{(!e.touches||e.touches.length<2)&&(fl=0),(!e.touches||e.touches.length===0)&&(ul.clear(),dl=null,W?.pointerType===`touch`&&Uo({releaseCapture:!1}))};t.addEventListener(`touchend`,vl,{passive:!0,signal:i}),t.addEventListener(`touchcancel`,vl,{passive:!0,signal:i}),t.addEventListener(`gesturestart`,e=>{e.preventDefault(),hl=Number(e.scale)||1},{passive:!1,signal:i}),t.addEventListener(`gesturechange`,e=>{e.preventDefault();let t=Number(e.scale)||1;ul.size<2&&t>.05&&hl>.05&&_l(Math.max(.72,Math.min(1.38,hl/t))),hl=t},{passive:!1,signal:i}),t.addEventListener(`pointerdown`,e=>{if(e.pointerType===`touch`&&(ul.set(e.pointerId,{x:e.clientX,y:e.clientY}),ul.size>=2)){let e=[...ul.values()];Uo({releaseCapture:!1}),dl={lastSpan:Math.max(8,Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)),lastMidX:.5*(e[0].x+e[1].x),lastMidY:.5*(e[0].y+e[1].y)};return}if(W&&W.pointerId!==e.pointerId)return;if(nc(),document.activeElement&&typeof document.activeElement.blur==`function`&&document.activeElement!==document.body&&document.activeElement.blur(),U===`build`&&$.isModalActive()){if(e.pointerType===`touch`){W={pointerId:e.pointerId,pointerType:`touch`,kind:`wings-modal-touch`,startX:e.clientX,startY:e.clientY};return}e.button===0?$.commitModalOp():e.button===2&&$.cancelModalOp();return}if($.hideContextMenu(),e.pointerType!==`touch`)try{t.setPointerCapture(e.pointerId)}catch{}let{ndcX:n,ndcY:r,aspect:i}=cl(e),a=Zi(X,i,n,r);if(U===`build`&&e.button===0&&!e.altKey){if($.getSelectionMode()!==`body`&&$.pickSubElement(a,{shiftKey:e.shiftKey})){$.isTweakEnabled()&&J>=0&&G.parts[J]?.customMesh&&($.pushUndoSnapshot(`Tweak`),W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`tweak`,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY});return}let n=Vs();if(n&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){let{threshold:t,length:r}=oo(),i=ja(a,n,t,r);if(i!==null){let t=[...Y].filter(e=>e>=0&&e<G.parts.length);t.length===0&&J>=0&&t.push(J),$.pushUndoSnapshot(`${$.getGizmoMode()} gizmo`);let r=Ma(a,n,i),o=t.map(e=>{let t=G.parts[e];return{idx:e,pos:[...t.pos],rotDeg:[...t.rotDeg],quat:Ae(t.rotDeg),scale:[...t.scale],customMesh:t.customMesh?ht(t.customMesh):null}});W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`gizmo`,gizmoMode:$.getGizmoMode(),axis:i,partIdx:J,startPos:[...n],startRot:J>=0&&G.parts[J]?[...G.parts[J].rotDeg]:[0,0,0],startScale:J>=0&&G.parts[J]?[...G.parts[J].scale]:[.14,.14,.14],groupStarts:o,startX:e.clientX,startProj:r};return}}let r=Fa(a,G.parts);if(e.shiftKey||e.ctrlKey||e.metaKey||Ha){let n=e.ctrlKey||e.metaKey?`toggle`:e.shiftKey?`add`:`replace`,i=t.getBoundingClientRect();W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`marquee-or-click`,marqueeMode:n,hitIdx:r,movedPx:0,startX:e.clientX,startY:e.clientY,localStartX:e.clientX-i.left,localStartY:e.clientY-i.top,localCurX:e.clientX-i.left,localCurY:e.clientY-i.top},Vo();return}if(r>=0){let t=Y.size>1&&Y.has(r);if(!t){let e=r!==J||Y.size>1;Bs(r,{mode:`replace`}),e&&$.onPartSelectionChanged()}W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`orbit`,wasRmb:!1,clickedPartIdx:t?r:-1,clearOnClick:!1,movedPx:0,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,startYaw:X.yaw,startPitch:X.pitch,startTarget:[...X.target]};return}}if(U===`simulate`&&q&&ia!==`orbit`&&e.button===0){let t=q.getTelemetry(),n=-1,r=1/0,i=q?.scaleChart?.chartScaleM||1;for(let e of t.bodies||[]){let t=q.compiled.bodies[e.bodyIdx],o=Math.max(.18*i,t?.boundRSi||(t?.boundR||.25)*i),s=[a.origin[0]-e.pos[0],a.origin[1]-e.pos[1],a.origin[2]-e.pos[2]],c=s[0]*a.dir[0]+s[1]*a.dir[1]+s[2]*a.dir[2],l=s[0]*s[0]+s[1]*s[1]+s[2]*s[2]-o*o,u=c*c-l;if(u>=0){let t=-c-Math.sqrt(u);t>.05*i&&t<r&&(r=t,n=e.bodyIdx)}}let o=Number.isFinite(r)?r:X.distance,s=[a.origin[0]+a.dir[0]*o,io()?Math.max(.05,a.origin[1]+a.dir[1]*o):a.origin[1]+a.dir[1]*o,a.origin[2]+a.dir[2]*o];if(n<0&&Array.isArray(t.bodies)&&t.bodies.length>0){let e=.72*i;for(let r of t.bodies){let t=Math.hypot(r.pos[0]-s[0],r.pos[1]-s[1],r.pos[2]-s[2]);t<e&&(e=t,n=r.bodyIdx)}}let c=ia===`grab`?1:ia===`heat`?2:3,l=ll(q,c,n,s);q.setInteraction({mode:c,bodyIdx:n,pos:s,strength:l,radius:.42*i}),W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`interact`,bodyIdx:n,distT:o,toolCode:c,strength:l,pos:s,startTs:performance.now(),scM:i},Vo();return}let o=e.button===2||e.button===1||e.altKey||U===`simulate`&&e.shiftKey,s=!!(!o&&e.button===0&&U===`simulate`&&q&&ia===`orbit`);W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:o?`pan`:`orbit`,wasRmb:e.button===2,clearOnClick:!o&&e.button===0&&U===`build`&&$.getSelectionMode()===`body`,simClickNdc:s?{ndcX:n,ndcY:r,aspect:i}:null,clickedPartIdx:-1,movedPx:0,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,startYaw:X.yaw,startPitch:X.pitch,startTarget:[...X.target]},Vo()},{signal:i}),t.addEventListener(`dblclick`,e=>{if(U!==`simulate`||!q||ia!==`orbit`)return;let{ndcX:n,ndcY:r,aspect:i}=cl(e),a=Zi(X,i,n,r),o=t.getBoundingClientRect().height||720,s=Ra(a,{compiled:q.compiled||K,telemetry:q.getTelemetry?.(),parts:G.parts,viewportH:o,minPickPx:22});s&&Gs(s,{frame:!0,toast:!0})},{signal:i}),t.addEventListener(`pointermove`,e=>{if(e.pointerType===`touch`&&ul.has(e.pointerId)&&(ul.set(e.pointerId,{x:e.clientX,y:e.clientY}),ul.size>=2)){let e=[...ul.values()],t=Math.max(8,Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)),n=.5*(e[0].x+e[1].x),r=.5*(e[0].y+e[1].y);dl&&dl.lastSpan>4&&(_l(Math.max(.72,Math.min(1.38,dl.lastSpan/t))),gl(n-dl.lastMidX,r-dl.lastMidY)),dl={lastSpan:t,lastMidX:n,lastMidY:r};return}if(U===`build`&&$.isModalActive()){$.handleModalPointerMove(e.clientX,e.clientY);return}if(!W){let t=U===`build`&&$.getSelectionMode()===`body`?Vs():null;if(t){let{ndcX:n,ndcY:r,aspect:i}=cl(e),a=Zi(X,i,n,r);$.updateHoverSubElement(a);let{threshold:o,length:s}=oo(),c=ja(a,t,o,s),l=c===null?-1:c;l!==ga&&(ga=l,Vo())}else ga!==-1&&(ga=-1,Vo());return}if(e.pointerId===W.pointerId){if(W.movedPx=Math.max(W.movedPx||0,Math.hypot(e.clientX-W.startX,e.clientY-W.startY)),W.kind===`marquee-or-click`){let n=t.getBoundingClientRect();if(W.localCurX=Math.max(0,Math.min(n.width,e.clientX-n.left)),W.localCurY=Math.max(0,Math.min(n.height,e.clientY-n.top)),W.movedPx>=5&&xn){let e=Math.min(W.localStartX,W.localCurX),t=Math.min(W.localStartY,W.localCurY),n=Math.max(2,Math.abs(W.localCurX-W.localStartX)),r=Math.max(2,Math.abs(W.localCurY-W.localStartY));if(xn.style.left=`${e}px`,xn.style.top=`${t}px`,xn.style.width=`${n}px`,xn.style.height=`${r}px`,xn.setAttribute(`data-mode`,W.marqueeMode),xn.classList.remove(`hidden`),Cn){let i=Js({x0:e,y0:t,x1:e+n,y1:t+r}).length;Cn.textContent=`${W.marqueeMode===`add`?`+`:W.marqueeMode===`toggle`?`±`:``}${i} part${i===1?``:`s`}`}}}else if(W.kind===`tweak`){let t=G.parts[J];if(t?.customMesh){let n=.0022*X.distance,r=(e.clientX-W.lastX)*n,i=-(e.clientY-W.lastY)*n;W.lastX=e.clientX,W.lastY=e.clientY;let a=Math.cos(X.yaw),o=Math.sin(X.yaw);t.customMesh=R(t.customMesh,{mode:$.getSelectionMode(),selection:$.getSubSelection(),op:`move`,deltaVec:[r*a,i,-r*o],magnet:$.isMagnetEnabled()?{enabled:!0,radius:.22,profile:`bell`}:null}).mesh,Ps({refreshInspector:!1})}}else if(W.kind===`orbit`){let t=Number.isFinite(W.lastX)?W.lastX:W.startX,n=Number.isFinite(W.lastY)?W.lastY:W.startY,r=e.clientX-t,i=e.clientY-n;if(W.lastX=e.clientX,W.lastY=e.clientY,Number.isFinite(r)&&Number.isFinite(i)){uo();let e=W.pointerType===`touch`?.0068*1.25:.0068,t=io()?.06:-1.48;X.yaw-=r*e,X.pitch=Math.max(t,Math.min(1.48,X.pitch+i*e)),uo()}}else if(W.kind===`pan`){let t=Number.isFinite(W.lastX)?W.lastX:W.startX,n=Number.isFinite(W.lastY)?W.lastY:W.startY,r=e.clientX-t,i=e.clientY-n;W.lastX=e.clientX,W.lastY=e.clientY,gl(r,i)}else if(W.kind===`gizmo`){let{ndcX:t,ndcY:n,aspect:r}=cl(e),i=Ma(Zi(X,r,t,n),W.startPos,W.axis)-W.startProj,a=Array.isArray(W.groupStarts)&&W.groupStarts.length>0?W.groupStarts:[{idx:W.partIdx,pos:W.startPos,rotDeg:W.startRot,quat:Ae(W.startRot),scale:W.startScale,customMesh:null}],o=W.startPos,s=ao(),c=e=>io()?Number(e.toFixed(3)):e,l=W.axis===0?[1,0,0]:W.axis===1?[0,1,0]:[0,0,1];if(W.gizmoMode===`rotate`){let t=(e.clientX-W.startX)*.85;Ft.checked&&(t=Math.round(t/5)*5);let n=t*Math.PI/180*.5,r=[l[0]*Math.sin(n),l[1]*Math.sin(n),l[2]*Math.sin(n),Math.cos(n)];for(let e of a){let n=G.parts[e.idx];if(n)if(a.length===1)n.rotDeg[W.axis]=Math.max(-360,Math.min(360,Number((e.rotDeg[W.axis]+t).toFixed(1))));else{let t=Et(r,[e.pos[0]-o[0],e.pos[1]-o[1],e.pos[2]-o[2]]);n.pos=[Math.max(-me,Math.min(me,c(o[0]+t[0]))),Math.max(-me,Math.min(me,c(o[1]+t[1]))),Math.max(-me,Math.min(me,c(o[2]+t[2])))],n.rotDeg=fn(Jt(yn(r,e.quat)))}}}else if(W.gizmoMode===`scale`){let e=Math.max(Ue,X.distance*.25),t=Math.max(.15,Math.min(4,1+i/e*1.1));for(let e of a){let n=G.parts[e.idx];if(n){if(n.shape===`CustomMesh`&&e.customMesh){let r=W.axis===0?`x`:W.axis===1?`y`:`z`;n.customMesh=R(ht(e.customMesh),{mode:`body`,selection:[0],op:`scale`,axis:r,amount:t-1}).mesh}else n.scale[W.axis]=Math.max(Ue,Math.min(Se,c(e.scale[W.axis]*t)));a.length>1&&(n.pos[W.axis]=Math.max(-me,Math.min(me,c(o[W.axis]+(e.pos[W.axis]-o[W.axis])*t))))}}}else{Ft.checked&&s>0&&(i=Math.round(i/s)*s);for(let e of a){let t=G.parts[e.idx];if(!t)continue;let n=e.pos[W.axis]+i;t.pos[W.axis]=W.axis===1&&io()?Math.max(.02,Math.min(me,c(n))):Math.max(-me,Math.min(me,c(n)))}}Ps({refreshInspector:!0})}else if(W.kind===`interact`&&q){let{ndcX:t,ndcY:n,aspect:r}=cl(e),i=Zi(X,r,t,n),a=q?.scaleChart?.chartScaleM||1,o=[i.origin[0]+i.dir[0]*W.distT,io()?Math.max(.05,i.origin[1]+i.dir[1]*W.distT):i.origin[1]+i.dir[1]*W.distT,i.origin[2]+i.dir[2]*W.distT];W.pos=o,q.setInteraction({mode:W.toolCode,bodyIdx:W.bodyIdx,pos:o,strength:W.strength,radius:.42*a})}}},{signal:i}),t.addEventListener(`pointerleave`,()=>{!W&&ga!==-1&&(ga=-1,Vo())},{signal:i});let yl=e=>{if(e.pointerType===`touch`&&(ul.delete(e.pointerId),ul.size<2&&(dl=null,ul.size===1))){let[e,t]=ul.entries().next().value;W={pointerId:e,pointerType:`touch`,kind:`orbit`,wasRmb:!1,movedPx:10,startX:t.x,startY:t.y,lastX:t.x,lastY:t.y,startYaw:X.yaw,startPitch:X.pitch,startTarget:[...X.target]};return}if(!W||e.pointerId===W.pointerId){let n=W,r=!!(U===`build`&&n?.wasRmb&&(n.movedPx||0)<5);if(Uo(),n?.kind===`marquee-or-click`&&e.type===`pointerup`)(n.movedPx||0)>=5?Ys({x0:n.localStartX,y0:n.localStartY,x1:n.localCurX,y1:n.localCurY},n.marqueeMode):n.hitIdx>=0?(Bs(n.hitIdx,{mode:n.marqueeMode}),$.onPartSelectionChanged()):n.marqueeMode===`replace`&&(Rs(),$.onPartSelectionChanged());else if(n?.kind===`orbit`&&e.type===`pointerup`&&(n.movedPx||0)<5)if(n.simClickNdc&&U===`simulate`&&q&&ia===`orbit`){let e=Zi(X,n.simClickNdc.aspect,n.simClickNdc.ndcX,n.simClickNdc.ndcY),r=t.getBoundingClientRect().height||720,i=Ra(e,{compiled:q.compiled||K,telemetry:q.getTelemetry?.(),parts:G.parts,viewportH:r,minPickPx:22});i?Gs(i,{frame:!1,toast:!0}):Wa&&Ws({silent:!1})}else n.clearOnClick?(Rs(),$.onPartSelectionChanged()):Number.isInteger(n.clickedPartIdx)&&n.clickedPartIdx>=0&&Y.size>1&&(Bs(n.clickedPartIdx,{mode:`replace`}),$.onPartSelectionChanged());r&&$.openContextMenu(e.clientX,e.clientY)}};t.addEventListener(`pointerup`,yl,{signal:i}),t.addEventListener(`pointercancel`,yl,{signal:i}),t.addEventListener(`lostpointercapture`,yl,{signal:i}),window.addEventListener(`blur`,()=>{ul.clear(),dl=null,fl=0,Uo()},{signal:i}),t.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:i});let bl=0,xl=0,Sl=0;t.addEventListener(`wheel`,e=>{e.preventDefault();let t=O(e),n=t>0?1:t<0?-1:0,r=performance.now(),i=Math.max(-2.5,Math.min(2.5,t/120)),a=Math.min(1,Math.abs(i));n!==0&&n===bl&&r-Sl<650?xl+=a:(bl=n,xl=a),Sl=r;let o=X.distance>=.05&&X.distance<=500,s=o?1.085:1.11;if(e.shiftKey)s=3.5;else if(o){if(xl>22){let e=Math.min(1,(xl-22)/26);s=1.085+1.265*e*e}}else if(xl>10){let e=Math.min(1,(xl-10)/22);s=1.11+1.34*e*e}_l(s**+i)},{passive:!1,signal:i}),window.addEventListener(`keydown`,e=>{if(e.defaultPrevented||document.querySelector(`dialog[open]`))return;if(e.key===`Escape`){if(he.open){he.open=!1,he.querySelector(`summary`).focus();return}if(document.activeElement===P&&P.value)return;if(e.target.closest?.(`input,select,textarea`)&&!ir.contains(e.target)){e.target.blur();return}if(W?.kind===`marquee-or-click`){Uo();return}if(ir&&!ir.classList.contains(`hidden`)&&ir.contains(document.activeElement)){To({restoreFocus:!0});return}if(Do.getMobileDrawer()){jo({restoreFocus:!0});return}if(To({restoreFocus:!0}),Ha){Ls(!1);return}if(U===`simulate`&&Wa){Ws({silent:!1});return}U===`build`&&$.getSelectionMode()===`body`&&Y.size>0&&(Rs(),$.onPartSelectionChanged());return}let t=document.activeElement,n=String(t?.tagName||``).toUpperCase(),r=String(t?.getAttribute?.(`role`)||``).toLowerCase(),i=new Set([`button`,`tab`,`checkbox`,`switch`,`link`,`option`,`menuitem`]),a=!!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||n===`BUTTON`||n===`A`||n===`SUMMARY`||i.has(r)),o=!!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`);if((e.ctrlKey||e.metaKey)&&!e.altKey&&!o){let t=String(e.key||``).toLowerCase(),n=!!window.getSelection?.()?.toString?.()?.trim();if(t===`c`&&!n&&$.getSelectionMode()===`body`&&!fo?.isNuclearActive?.()&&(Y.size>0||J>=0&&J<G.parts.length)){e.preventDefault(),Kc();return}if(t===`v`&&!n&&$.getSelectionMode()===`body`&&!fo?.isNuclearActive?.()&&(Oa?.parts?.length||Da()?.parts?.length)){e.preventDefault(),qc();return}if(U===`build`){if(t===`a`&&$.getSelectionMode()===`body`){e.preventDefault(),zs(G.parts.map((e,t)=>t)),Q(`Selected all ${G.parts.length} parts`,1400);return}if(t===`d`){e.preventDefault(),Wc();return}}}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!o){if(e.key===`[`){e.preventDefault(),Do.toggleDockCollapsed(`left`);return}if(e.key===`]`){e.preventDefault(),Do.toggleDockCollapsed(`right`);return}if(a)return;if((e.key===`Delete`||e.key===`Backspace`)&&U===`build`&&$.getSelectionMode()===`body`&&Y.size>0){e.preventDefault(),Gc();return}if(String(e.key||``).toLowerCase()===`q`&&U===`build`&&$.getSelectionMode()===`body`){e.preventDefault(),Ls(!Ha);return}let t=U===`build`&&$.getSelectionMode()!==`body`;if((e.key===`-`||e.key===`_`)&&!t){e.preventDefault(),_l(1.18);return}if((e.key===`=`||e.key===`+`)&&!t){e.preventDefault(),_l(1/1.18);return}let n=String(e.key||``).toLowerCase()===`f`&&(U!==`build`||e.shiftKey);if(e.key===`0`||n){if(e.preventDefault(),fo?.isNuclearActive?.()){let e=fo.getNuclearCameraPose?.();e&&(X.yaw=e.yaw,X.pitch=e.pitch,X.distance=e.distance,X.target=[...e.target],uo());return}Go({smooth:!!(U===`simulate`&&Wa)});return}}if(!(e.code!==`Space`||e.repeat||e.ctrlKey||e.metaKey||e.altKey||a)){if(e.preventDefault(),ta){cc(!1),Q(`WebGPU device lost — reload page to simulate.`);return}U===`build`?dc(`simulate`):cc(!Wi)}},{signal:i});let Cl=new ResizeObserver(()=>{n(),Do.isMobileLayout()||jo({restoreFocus:!1})});Cl.observe(t),n(),Te.value=s.some(e=>e.id===G.id)?G.id:s[0].id,Xr.value=G.environment,vs(),Zn.value=G.name,hs(),Qs(),ec(),ic();let wl=Ja;Ta(async()=>{let[e,t]=await Promise.all([_t(),Ie()]),n=ba;if(xa=!0,ba=null,!(na||!Array.isArray(e))&&(wl===Ja&&JSON.stringify(e)!==JSON.stringify(_a)&&(_a=e,ic()),wl===Ja&&pa===Ea)){let r=n||ya||(!Vi.startEmpty&&!Vi.hasExplicitPreset&&!Vi.hasExplicitTemplate&&t?t:null),i=r?e.find(e=>e.id===r):null;if(i){if(n||!ya||(Number(i.savedAtMs)||0)>Ca||Sa!==null&&JSON.stringify(bt(i))!==Sa)try{fc(i,{activeTemplateId:i.id,preserveSimParam:!!Vi.autoStartSim}),Vi.hasCustomScale&&Qo(Vi.workingScaleM,{focusCamera:!0,syncUrl:!1}),Vi.hasCustomDt&&ss(Vi.simDtSec,{syncUrl:!1,pin:!0}),$o({templateId:i.id,sim:!!(Vi.autoStartSim&&i.parts.length>0)}),Vi.autoStartSim&&i.parts.length>0&&U!==`simulate`&&dc(`simulate`),Q(`Restored template "${i.name}"`)}catch(e){Q(`Cannot restore template "${i.name}": ${e?.message||e}`)}}else n&&($o({}),Vi.autoStartSim&&G.parts.length>0&&U!==`simulate`&&dc(`simulate`))}}),window.addEventListener(`paste`,e=>{if(na)return;let t=document.activeElement,n=String(t?.tagName||``).toUpperCase();if(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||fo?.isNuclearActive?.()||$.getSelectionMode()!==`body`)return;let r=e.clipboardData?.getData?.(`text/plain`)||``;!r||!r.includes(`ulg.workshop.parts-clipboard.v1`)||It(r)&&(e.preventDefault(),qc({rawText:r}))},{signal:i}),window.addEventListener(`storage`,e=>{if(!na){if(e.key===`ulg_workshop_emergent_templates_v1`||e.key===`ulg_workshop_template_tombstones_v1`||e.key===null){let e=Ja;Ta(async()=>{let t=await _t();na||e!==Ja||!Array.isArray(t)||(_a=t,ic())})}(e.key===`ulg_workshop_parts_clipboard_v1`||e.key===null)&&(Oa=Da(),ka=0,Is())}},{signal:i}),mo=!0;try{Go()}finally{mo=!1}fo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),Is(),va.source===`storage`&&ya?$o({templateId:ya,sim:!!Vi.autoStartSim}):Jo();let Tl=new URLSearchParams(window.location.search),El=Tl.get(`slab`),Dl=Tl.get(`lab`),Ol=Tl.get(`facility`);if(El&&fo){let[e,t]=String(El).trim().toLowerCase().split(`:`),n=e===`nuclear`;fo.activate(e,t||null,{snapScale:!n,syncPart:!n,focusDock:!0})}else if(Dl&&fo){let e=String(Dl).trim().toLowerCase(),t=e===`nuclear`?`nuclear`:e===`elements`||e===`materials`?`materials`:e===`organic`?`organic`:e===`life`||e===`bio`?`life`:null;t&&fo.activate(t,null,{snapScale:t!==`nuclear`,syncPart:t!==`nuclear`,focusDock:!0})}else Ol&&ur.includes(String(Ol).trim().toLowerCase())&&fo&&fo.activate(`nuclear`,String(Ol).trim().toLowerCase(),{snapScale:!1,syncPart:!1,focusDock:!0});Vi.mpRoomId&&cs&&(cs.setWorkingScaleM(Na),cs.joinRoom({roomId:Vi.mpRoomId,relayUrl:Vi.mpRelayUrl||``,initialMode:Vi.mpBenchMode||`shared`,initialAssembly:G})),Vi.autoStartSim&&G.parts.length>0&&!ba?dc(`simulate`):setTimeout(()=>{if(!na&&!ta&&!q)try{Ut(a)}catch{}},80);function kl(e=1/60){if(na||ta)return;if(fo?.isNuclearActive?.()){fo.renderNuclearFrame({camera:X,lightMode:Z(),lightsOut:da,emSensor:oa,timeS:performance.now()*.001});return}let n=-1;if(U===`build`&&J>=0){if(n=K.subPrims.findIndex(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===J),n<0&&Array.isArray(K.selfGravitatingHydroParts)){let e=K.selfGravitatingHydroParts.findIndex(e=>e.origPartIndex===J);e>=0&&(n=K.subPrims.length+e)}}else U===`simulate`&&Wa&&Number.isInteger(Wa.subIdx)&&Wa.subIdx>=0&&(n=Wa.subIdx);let r=qs(),i=U===`build`&&$.getSelectionMode()===`body`?Vs():null,a=W?.kind===`gizmo`?W.axis:ga,s=U===`simulate`&&W?.kind===`interact`&&Array.isArray(W.pos)?{pos:W.pos,code:W.toolCode}:null;if(U===`simulate`&&q&&Wa&&W?.kind!==`pan`){let t=Us(Wa);if(t){let n=Math.max(.001,Math.min(.1,Number.isFinite(e)?e:1/60)),r=jt(G).floorEnabled,i=za(X.target,t.pos,n,{prevDesiredTarget:Wa.lastPos,smoothVel:Wa.smoothVel,timeConstantS:.085,velTimeConstantS:.075,minY:io()&&r?.05:null,maxAbsCoord:me});if(X.target=i.target,Wa.lastPos=[...t.pos],Wa.smoothVel=i.smoothVel,Wa.boundRSi=t.boundRSi,Ga!==null&&Number.isFinite(Ga)){let e=1-Math.exp(-n/.11),t=Math.log(Math.max(kn,X.distance)),r=Math.log(Math.max(kn,Ga));X.distance=jn(Math.exp(t+(r-t)*e),Ct,kn),Math.abs(r-t)<.008&&(X.distance=Ga,Ga=null),Zo({syncUrl:!1})}uo()}}else if(U===`simulate`&&Wi&&!W&&q){let e=q.getTelemetry?.();if(!K?.bodies?.some(e=>e.isStatic||e.mass<=0)&&e?.bodies?.length>0){let t=0,n=0,r=0;for(let i=0;i<e.bodies.length;i+=1){let a=e.bodies[i],o=K.bodies[i],s=o&&!o.isStatic&&o.mass||0;s>0&&a.intactFrac>=.05&&(t+=s,n+=a.pos[0]*s,r+=a.pos[2]*s)}t>0&&(n/=t,r/=t,X.target[0]+=(n-X.target[0])*.14,X.target[2]+=(r-X.target[2])*.14)}}let c=U===`build`?$.buildOverlayGeometry():null,l=cs?cs.buildPeer3dOverlayGeometry(G):null,u=c;if(l&&l.length>0){let e=c?.lines,t=l;e&&e.length>0&&(t=new Float32Array(e.length+l.length),t.set(e,0),t.set(l,e.length)),u={lines:t,tris:c?.tris||null}}if(Mc.isStereoPreview){let e=Math.max(2,t.width||800),c=Math.max(2,t.height||600),l=Math.floor(e/2),d=Math.max(.4,X.distance),f=Math.cos(X.pitch),p=Math.sin(X.pitch),m=Math.cos(X.yaw),h=Math.sin(X.yaw),g=[X.target[0]+d*f*h,X.target[1]+d*p,X.target[2]+d*f*m],_=Math.hypot(X.target[0]-g[0],X.target[1]-g[1],X.target[2]-g[2])||1,v=[(X.target[0]-g[0])/_,(X.target[1]-g[1])/_,(X.target[2]-g[2])/_],y=v[1]*0-v[2]*1,b=v[0]*1-v[1]*0,x=Math.hypot(y,b)||1,S=[y/x,0,b/x],C=Tn({eye:g,right:S,up:[S[1]*v[2]-S[2]*v[1],S[2]*v[0]-S[0]*v[2],S[0]*v[1]-S[1]*v[0]],forward:v,fovYRad:.78,aspect:Math.max(.25,l/c),ipdM:.064,near:.05,far:160,reversedZ:!1}),w=t.getContext(`webgpu`).getCurrentTexture().createView();for(let t=0;t<2;t+=1)o.render({camera:X,compiled:K,session:U===`simulate`?q:null,selectedSubIdx:n,selectedSubIndices:r,gizmoPos:i,gizmoHoverAxis:a,toolIndicator:s,overlayMode:aa,emSensor:oa,emFieldLines:ua,lightTheme:Z(),lightsOut:da,blackbodyLights:fa,wingsOverlay:u,inVolumeScene:fo?.getRenderScene?.()||null,xrEyeView:{colorView:w,targetWidth:e,targetHeight:c,viewport:{x:t*l,y:0,width:l,height:c},preserve:t>0,eye:C[t].eye,vp:C[t].vp,invVp:C[t].invVp}});return}let d=U===`simulate`&&q&&Wa&&Array.isArray(Wa.lastPos)?{pos:Wa.lastPos,radiusSi:Wa.boundRSi}:null;o.render({camera:X,compiled:K,session:U===`simulate`?q:null,selectedSubIdx:n,selectedSubIndices:r,gizmoPos:i,gizmoHoverAxis:a,toolIndicator:s,trackedOverlay:d,overlayMode:aa,emSensor:oa,emFieldLines:ua,lightTheme:Z(),lightsOut:da,blackbodyLights:fa,wingsOverlay:u,inVolumeScene:fo?.getRenderScene?.()||null})}let Al=0;function jl(e){if(na||ta){Al=0;return}if(Al=requestAnimationFrame(jl),Mc.isNativeXr)return;let t=Math.max(1,e-Xa);if(Xa=e,Za=Za*.92+1e3/t*.08,kl(t*.001),fo?.isActive?.()&&!ta&&fo.stepFrame(t*.001),U===`simulate`&&q&&Wi&&!Ji&&!$i&&!ta){if(W?.kind===`interact`&&W.toolCode===2){let t=e-(W.startTs||e);if(t>1500){let e=Math.min(0xb5e620f48000,W.strength*10**Math.min(9,(t-1500)/350));q.setInteraction({mode:2,bodyIdx:W.bodyIdx,pos:W.pos,strength:e,radius:.42*(W.scM||1)})}}Qa=(Qa+1)%6;let t=q.getTelemetry?.(),n=!!(Wa||q.compiled?.activePhysics?.neutronics||q.compiled?.activePhysics?.selfGravitatingHydro||q.compiled?.activePhysics?.icfRadiationHydro||q.compiled?.activePhysics?.hasAnyFusionFuelPart||q.compiled?.activePhysics?.plasma||t&&(t.fvmPeakPressurePa>15e4||t.fvmMaxWaveSpeedMS>750||t.nucFissionPowerW>1e6||t.fusionPowerW>1e3))||Qa===0,r=Qa===0,i=q,o=Gi;ra(async()=>{if(na||ta||$i||q!==i)return;let s=await i.step(o,{readTelemetry:n});!n&&!na&&!ta&&await a.queue.onSubmittedWorkDone(),!na&&!ta&&q===i&&n&&(r||s?.gridExpansionCount!==t?.gridExpansionCount)&&(sc(s),cs&&cs.getStatus().connected&&e-ps>=180&&(ps=e,cs.publishBenchLiveState({stepIndex:s?.stepCount||0,simTimeS:s?.simTimeS||0,bodyPoses:Array.isArray(s?.bodies)?s.bodies.slice(0,48).map(e=>({pos:e.pos,quat:e.quat})):[],telemetrySummary:{totalKeJ:s?.totalKeJ||0,maxSolidTempK:s?.maxSolidTempK||300,emPeakBT:s?.emPeakBT||0,fusionPowerW:s?.fusionPowerW||0,nucFissionPowerW:s?.nucFissionPowerW||0}})))}).catch(e=>{console.error(`[ulg-workshop-step-error]`,e)})}if(cs&&cs.getStatus().connected&&e-fs>=350){fs=e;let t=[...Y].filter(e=>e>=0&&e<G.parts.length).map(e=>G.parts[e]?.id).filter(Boolean),n=J>=0&&J<G.parts.length?G.parts[J]:null,r=cs.getActiveBench()?.origin||[0,0,0];cs.publishPresence({selectedPartIds:t,selectedIdx:J,cursorWorld:n?[r[0]+n.pos[0],r[1]+n.pos[1],r[2]+n.pos[2]]:[...X.target],cameraTarget:[...X.target],mode:U,simPlaying:Wi})}let n=Math.abs(Gi-.016666666666666666)>25e-5?` · dt=${Xt(Gi)}`:``,r=q?.scaleChart&&!q.scaleChart.isIdentityChart||q?.selfGravitatingHydro||q?.icfHydro||Gi>.025||Gi<1e-4?$t(q?.simTimeS||0):`${(q?.simTimeS||0).toFixed(Gi<.002?3:2)}s`;vi.textContent=U===`simulate`&&q?`${Za.toFixed(0)} FPS · t=${r}${n}`:`${Za.toFixed(0)} FPS · CAD${n}`}Al=requestAnimationFrame(jl);function Ml(){if(!na){na=!0,cancelAnimationFrame(Al),Cl.disconnect(),_o.disconnect(),vo?.abort(),vo=null,r.abort(),Ya&&clearTimeout(Ya),qi&&clearTimeout(qi),$a?.dispose?.(),$a=null,sa?.dispose?.(),sa=null,eo=null,Pi&&(Pi.textContent=`Default canonical laws active`),lc(),Mc.exitXr(),fo?.dispose?.(),us?.dispose?.(),ls?.dispose?.(),cs?.dispose?.(),Qc(),Xc.destroy(),$.dispose(),gc.dispose(),o.dispose(),e?.dispose?.();try{a.destroy()}catch{}if(window.__ulgWorkshop===Nl)try{delete window.__ulgWorkshop}catch{window.__ulgWorkshop=void 0}}}window.addEventListener(`pagehide`,Ml,{once:!0,signal:i});let Nl={getMode:()=>U,isPlaying:()=>Wi,isLightTheme:()=>Z(),setTheme:go,getAssembly:()=>bt(G),getCompiled:()=>K,getWingsController:()=>$,getXrBridge:()=>Mc,getXrController:()=>vc,getXrPanel:()=>yc,getXrRig:()=>({rigOrigin:[..._c.origin],rigYaw:_c.yaw,rigScale:_c.scale}),deployToWorld:()=>gc.deployAssemblyToWorld(G,{editMachineId:mc}),getCompiledEshkolLaw:()=>eo,getEshkolLawPanel:()=>$a,getTelemetry:()=>q?q.getTelemetry():null,getCamera:()=>({target:[...X.target],distance:X.distance,yaw:X.yaw,pitch:X.pitch}),setCameraDistance:e=>(X.distance=jn(e,Ct,kn),(X.distance>48||X.distance<.45)&&Zo({syncUrl:!1}),X.distance),getSelectedIndices:()=>[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>e-t),getPrimarySelectedIdx:()=>J,getTrackedObject:()=>Wa?{kind:Wa.kind,partIdx:Wa.partIdx,bodyIdx:Wa.bodyIdx,subIdx:Wa.subIdx,label:Wa.label,pos:[...Wa.lastPos||X.target],boundRSi:Wa.boundRSi}:null,trackPartIndex:Ks,frameCamera:(e={})=>Go(e),setCamera:({target:e=null,distance:t=null,yaw:n=null,pitch:r=null}={})=>(Array.isArray(e)&&e.length>=3&&e.every(Number.isFinite)&&(X.target=[e[0],e[1],e[2]]),Number.isFinite(t)&&t>0&&(X.distance=t),Number.isFinite(n)&&(X.yaw=n),Number.isFinite(r)&&(X.pitch=r),uo(),Zo({syncUrl:!1}),kl(),{...X,target:[...X.target]}),clearTrackedObject:()=>Ws({silent:!0}),getEntityLawGraph:(e=null)=>As(e,U===`simulate`&&q?q.getTelemetry():null),getFullLawGraph:(e=-1)=>ks(e,U===`simulate`&&q?q.getTelemetry():null),openLawGraphModal:(e={})=>rl(e),closeLawGraphModal:()=>us?.close?.(),getLawGraphModal:()=>us,activateScaleLab:(e,t=null,n={})=>fo?.activate?.(e,t,n)||null,deactivateScaleLab:()=>fo?.deactivate?.()||null,getScaleLabState:()=>fo?.getState?.()||null,setScaleLabParam:(e,t)=>fo?.setParam?.(e,t)||null,stepScaleLabNow:(e=1/60)=>fo?.stepNow?.(e)||null,getRecommendedLabsForScale:(e=Na)=>So(e,J>=0&&J<G.parts.length?G.parts[J]:null),setAutoScaleLab:e=>fo?.setAutoByScale?.(e)||!1,getMultiplayer:()=>cs,openMultiplayerModal:()=>ls?.open?.(),closeMultiplayerModal:()=>ls?.close?.(),joinMultiplayerRoom:async({roomId:e,relayUrl:t=``,callsign:n=null,initialMode:r=`shared`}={})=>{if(!cs)return null;cs.setWorkingScaleM(Na);let i=await cs.joinRoom({roomId:e,relayUrl:t,callsign:n,initialMode:r,initialAssembly:G});return $o({}),i},leaveMultiplayerRoom:()=>{cs?.leaveRoom?.(),$o({})},claimPersonalBench:()=>{if(!cs)return null;cs.setWorkingScaleM(Na);let e=cs.claimPersonalBench(G);return $o({}),e},switchToSharedBench:()=>{let e=cs?.switchToSharedBench?.();return e?.assembly&&al(e.assembly,{benchId:e.benchId,reason:`switch-bench`}),$o({}),e},setComputePoolEnabled:e=>cs?.setComputePoolEnabled?.(e),distillEshkolPooled:(e={})=>sl({usePool:!0,...e}),setRightDockTab:Oo,getRightDockTab:Do.getRightDockTab,setLeftSection:(e,t)=>Do.setLeftSection(e,t),setDockCollapsed:(e,t)=>Do.setDockCollapsed(e,t),toggleDockCollapsed:e=>Do.toggleDockCollapsed(e),setMobileDrawer:Do.setMobileDrawer,getLayoutState:()=>Do.getLayoutState(),getEmSensorState:()=>({...oa}),setEmSensorWindow:ws,setEmSensorPreset:Ts,getEmFieldLinesState:()=>({...ua}),setEmFieldLinesState:e=>Ss(e,{syncWidget:!0}),getLightsOutState:()=>!!da,setLightsOutState:e=>bs(e,{syncWidget:!0}),getBlackbodyLightsState:()=>!!fa,setBlackbodyLightsState:e=>xs(e,{syncWidget:!0}),getLastBlackbodyLightCount:()=>o?.getLastBlackbodyLightCount?.()||0,getLastEmFieldLineBounds:()=>o?.getLastEmFieldLineBounds?.()||null,getEnvironmentFlags:()=>{let e=jt(G),t=U===`simulate`&&q&&typeof q.getEnvironment==`function`?q.getEnvironment():null;return{environment:e.id,floorEnabled:t?t.floorEnabled:e.floorEnabled,gravityEnabled:t?t.gravityEnabled:e.gravityEnabled,gravityY:e.gravityY}},setEnvironmentFlags:tl,openMaterialSelector:Zc,getMaterialSelector:()=>Xc,addPolytopePart:Jc,getCustomCompounds:()=>I(),selectPartIndices:zs,clearSelection:Rs,applyMarqueeSelection:Ys,setBoxSelectTool:Ls,isBoxSelectToolActive:()=>Ha,getScaleState:()=>({workingScaleM:Na,dyadicLevel:Fe(Na),regime:He(Na),scaleChart:K?.scaleChart||null,scaleAtlas:K?.scaleAtlas||null}),setWorkingScaleM:Qo,focusCameraOnWorkingScale:Wo,loadAssembly:fc,getActiveTemplateId:()=>ya,getSavedTemplates:()=>_a.map(e=>bt(e)),flushTemplateStorage:()=>wa,loadTemplate:e=>{let t=_a.find(t=>t.id===e);return t?(fc(t,{activeTemplateId:t.id}),!0):!1},copySelectedParts:Kc,pasteCopiedParts:qc,getPartsClipboard:()=>Oa?It(Oa):null,getPresetUrl:(e=null,{sim:t=U===`simulate`,dtSec:n=Gi,emSensor:r=oa}={})=>st(window.location.href,{presetId:e||(s.some(e=>e.id===G.id)?G.id:s[0]?.id),empty:!1,sim:t,dtSec:n,emSensor:r}),getSimDt:()=>Gi,getSimDtBounds:()=>ts,setSimDt:e=>ss(e,{syncUrl:!0,pin:!0}),setMode:dc,clearAssembly:Rc,loadPreset:e=>{let t=String(e||``);if(t.startsWith(`nuclear:`)&&fo){let e=t.slice(8);fo.activate(`nuclear`,e,{snapScale:!1,syncPart:!1,focusDock:!0});return}let n=s.find(e=>e.id===t);n&&fc(n,{activeTemplateId:null})},getNuclearLabState:()=>fo?.getState?.()?.nuclear||null,stepOnce:(e=1,t=null)=>{if(na||ta)return Promise.resolve(null);cc(!1);let n=t==null?Gi:Ee(t,{allowExtended:!0});return ra(async()=>{if(na||ta||(q||dc(`simulate`),cc(!1),na||ta||!q))return null;let t=q,r=!!(t.compiled?.activePhysics?.neutronics||t.compiled?.activePhysics?.emDynamicCapable),i=null;for(let a=0;a<e&&!(na||ta||q!==t);a+=1)i=await t.step(n,{readTelemetry:r||a===e-1});return!na&&!ta&&q===t&&i&&(sc(i),kl()),i})},capturePng:()=>(kl(),t.toDataURL(`image/png`)),dispose:Ml};return window.__ulgWorkshop=Nl,Nl}Vo().catch(e=>{console.error(`ULG Workshop boot error:`,e);let t=document.getElementById(`toast-msg`);t&&(t.textContent=`WebGPU Error: ${e?.message||e}`,t.classList.remove(`hidden`))});
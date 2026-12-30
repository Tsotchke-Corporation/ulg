import{I as e,P as t,d as n,k as r,m as i,o as a}from"./peercomputeCore-D4iLzH_C.js";import{d as o,f as s}from"./managedGpuDevice-SEMtv7Gn.js";import{t as c}from"./ClosureRegistry-BI7-KDuu.js";import{n as l,t as u}from"./ulgExoWebTuiBridge-hXqvbaNg.js";import{Pt as d,h as f,jt as p}from"./lawAdapterContract-BD2LSImo.js";import{E as m,Rt as h,Vt as g,ct as _,ft as v,lt as y,zt as b}from"./materialDynamicsBank-DLKCAJ9c.js";import{c as x,m as S,u as C}from"./ulgEngineeringMaterialResolver-BXCtk9Wv.js";import{i as w,n as T,r as E}from"./ulgPeerComputeCapabilities-r5RQifvu.js";import{r as D}from"./eshkolLiveLawPanel-YdOxrhwT.js";import{n as O,r as k,t as A}from"./webgpuCompat-Dy0OYpFG.js";import{t as j}from"./ulgMaterialPbrWgsl-Gm4CTjh5.js";import{L as M,M as ee,N as te,V as N,c as ne,i as re,k as P,l as ie,m as ae,n as oe,t as se,u as ce}from"./workshopMaterialPhysics-B73Xv3E8.js";import{a as F,i as le,o as ue,s as de,t as fe}from"./ulgMaterialPolytopeSelector-DoMHE4ea.js";/* empty css                      */import{N as pe,P as me,c as he,d as ge,g as _e,m as ve,p as ye,s as I}from"./ulgEmSpectrumWgsl-DCvNEvPa.js";import{n as be,r as xe,t as L}from"./unifiedWorldRenderer-CVT3RDum.js";import{C as Se,S as Ce,_ as we,a as R,b as Te,c as Ee,d as De,f as Oe,g as z,h as ke,i as Ae,l as je,m as Me,n as Ne,o as Pe,p as Fe,r as Ie,s as Le,t as Re,u as ze,v as Be,w as Ve,x as He,y as Ue}from"./ulgNuclearInfrastructureRenderer-DjLTiS0R.js";import{$ as We,$t as Ge,A as Ke,An as qe,At as Je,B as Ye,Bt as B,Cn as V,Ct as Xe,D as Ze,Dn as Qe,Dt as $e,E as et,En as tt,Et as nt,F as rt,Fn as it,Ft as H,G as at,Gt as ot,H as st,Ht as ct,I as lt,In as ut,It as dt,J as ft,Jt as pt,K as mt,Kt as ht,L as gt,Ln as _t,Lt as vt,M as yt,Mn as bt,Mt as xt,N as St,Nn as Ct,Nt as wt,O as Tt,On as Et,Ot as Dt,P as Ot,Pn as kt,Pt as At,Q as jt,Qt as Mt,R as Nt,Rn as Pt,Rt as Ft,Sn as It,St as Lt,T as Rt,Tn as zt,Tt as Bt,U as Vt,Ut as Ht,V as Ut,Vt as Wt,W as Gt,Wt as Kt,X as qt,Xt as Jt,Y as Yt,Yt as Xt,Z as Zt,Zt as Qt,_n as $t,_t as en,a as tn,an as nn,at as rn,bn as an,bt as on,c as sn,cn,ct as ln,d as un,dn,dt as fn,en as pn,et as mn,f as hn,fn as gn,ft as _n,g as vn,gn as yn,h as bn,hn as xn,i as Sn,in as Cn,it as wn,j as Tn,jn as En,jt as Dn,k as On,kn,kt as An,l as jn,ln as Mn,lt as Nn,m as Pn,mn as Fn,n as In,nn as Ln,nt as Rn,o as zn,on as Bn,ot as Vn,pn as Hn,pt as Un,q as Wn,qt as Gn,r as Kn,rn as qn,rt as Jn,s as Yn,sn as Xn,st as Zn,tn as Qn,tt as $n,u as er,un as tr,ut as nr,vn as rr,vt as ir,w as ar,wn as or,wt as sr,x as cr,xn as lr,xt as ur,y as dr,yn as fr,yt as pr,z as mr,zt as hr}from"./workshopAstrophysicsBridge-Bwii4De7.js";import{D as gr,K as _r,L as vr,M as yr,N as br,S as xr,U as Sr,V as Cr,_ as wr,a as Tr,c as Er,i as Dr,s as Or,t as kr,v as Ar}from"./organismSdfMorphogenesisGpu-B-OXGYTv.js";import{c as jr,i as Mr,l as Nr,o as Pr,r as Fr}from"./organicMolecularGraphGpu-CoTCrfdr.js";import{c as Ir,f as Lr,i as Rr}from"./orbitalPointCloudWebGpu-BzCgkBBI.js";import{t as zr}from"./spinLatticeMagnetismWebGpu-yNvavgLA.js";var Br=`ulg.workshop.eshkol-distilled-closure.v1`,Vr=`ulg.se3.taylor-surrogate.v1`,Hr=Object.freeze([`temperatureK`,`initialOmegaRadS`]),Ur=`ULG_ERR_ENVELOPE_EXIT`,Wr=Object.freeze([`I1`,`I2`,`J`,`T_norm`,`grad_T_norm`,`p_hydro`,`vonMises`,`v_rel_norm`]),Gr=new Set([`name`,`label`,`material`,`materialName`,`materialLabel`,`scenario`,`id`,`tag`,`tags`,`title`,`description`,`weldGroupId`,`preset`,`presetId`,`category`,`notes`,`metadata`,`author`,`displayName`]),Kr=new ArrayBuffer(8),qr=new Float64Array(Kr),Jr=new BigUint64Array(Kr);function Yr(e){if(!Number.isFinite(e))return e;if(e===0)return Number.MIN_VALUE;qr[0]=e;let t=Jr[0];return t=e>0?t+1n:t-1n,Jr[0]=t,qr[0]}function Xr(e){if(!Number.isFinite(e))return e;if(e===0)return-Number.MIN_VALUE;qr[0]=e;let t=Jr[0];return t=e>0?t-1n:t+1n,Jr[0]=t,qr[0]}function Zr(e,t){if(!Array.isArray(e)||e.length<2||typeof e[0]!=`number`||typeof e[1]!=`number`||!Number.isFinite(e[0])||!Number.isFinite(e[1])||e[0]>e[1])throw RangeError(`${t}: expected finite ordered interval [lo, hi]`)}function Qr(e,t){return Zr(e,`iaAdd`),Zr(t,`iaAdd`),[Xr(e[0]+t[0]),Yr(e[1]+t[1])]}function $r(e,t){Zr(e,`iaMul`),Zr(t,`iaMul`);let n=e[0]*t[0],r=e[0]*t[1],i=e[1]*t[0],a=e[1]*t[1];return[Xr(Math.min(n,r,i,a)),Yr(Math.max(n,r,i,a))]}function ei(e,t){if(Zr(e,`iaDiv`),Zr(t,`iaDiv`),t[0]<=0&&t[1]>=0)throw RangeError(`iaDiv: denominator interval [${t[0]}, ${t[1]}] contains zero`);return $r(e,[Xr(1/t[1]),Yr(1/t[0])])}function ti(e,t){if(Zr(e,`iaIPow`),!Number.isInteger(t)||t<0)throw RangeError(`iaIPow: exponent must be non-negative integer, got ${t}`);if(t===0)return[1,1];if(t===1)return[e[0],e[1]];if(t%2==0&&e[0]<=0&&e[1]>=0){let n=Math.max(Math.abs(e[0]),Math.abs(e[1])),r=[n,n];for(let e=1;e<t;e+=1)r=$r(r,[n,n]);return[0,r[1]]}let n=[e[0],e[1]];for(let r=1;r<t;r+=1)n=$r(n,e);return n}function ni(e){if(typeof e!=`object`||!e)return e;if(Array.isArray(e))return e.map(ni);if(ArrayBuffer.isView(e))return Array.from(e);let t={};for(let n of Object.keys(e))Gr.has(n)||(t[n]=ni(e[n]));return t}function ri(e,t=!0){if(!e)return t?[[1,0,0],[0,1,0],[0,0,1]]:[[0,0,0],[0,0,0],[0,0,0]];if(Array.isArray(e)&&e.length===9&&typeof e[0]==`number`)return[[e[0],e[1],e[2]],[e[3],e[4],e[5]],[e[6],e[7],e[8]]];if(Array.isArray(e)&&e.length===3&&Array.isArray(e[0]))return[[Number(e[0][0]),Number(e[0][1]),Number(e[0][2])],[Number(e[1][0]),Number(e[1][1]),Number(e[1][2])],[Number(e[2][0]),Number(e[2][1]),Number(e[2][2])]];throw RangeError(`Expected 3x3 matrix or flat 9-element array`)}function ii(e,t){let n=[[0,0,0],[0,0,0],[0,0,0]];for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1)n[r][i]=e[r][0]*t[0][i]+e[r][1]*t[1][i]+e[r][2]*t[2][i];return n}function ai(e){return[[e[0][0],e[1][0],e[2][0]],[e[0][1],e[1][1],e[2][1]],[e[0][2],e[1][2],e[2][2]]]}function oi(e){return e[0][0]*(e[1][1]*e[2][2]-e[1][2]*e[2][1])-e[0][1]*(e[1][0]*e[2][2]-e[1][2]*e[2][0])+e[0][2]*(e[1][0]*e[2][1]-e[1][1]*e[2][0])}function si(e){return e[0][0]+e[1][1]+e[2][2]}function ci(e,{tRef:t=300,tScale:n=300}={}){let r=ni(e||{}),i=ri(r.F,!0),a=r.C?ri(r.C,!0):ii(ai(i),i),o=ii(a,a),s=si(a),c=si(o),l=s,u=.5*(s*s-c),d=r.J===void 0?oi(i):Number(r.J),f=((r.T===void 0?r.temperatureK===void 0?t:Number(r.temperatureK):Number(r.T))-t)/n,p=Array.isArray(r.gradT)?r.gradT:[0,0,0],m=Math.hypot(Number(p[0]),Number(p[1]),Number(p[2])),h=0,g=0;if(r.sigma){let e=ri(r.sigma,!1),t=si(e)/3;h=r.pHydro===void 0?-t:Number(r.pHydro);let n=0;for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1){let a=e[r][i]-(r===i?t:0);n+=a*a}g=Math.sqrt(1.5*n)}else{h=r.pHydro===void 0?0:Number(r.pHydro);let e=.5*(s-3)/3,t=0;for(let n=0;n<3;n+=1)for(let r=0;r<3;r+=1){let i=.5*(a[n][r]-+(n===r))-(n===r?e:0);t+=i*i}g=Math.sqrt(1.5*t)}let _=Array.isArray(r.vRel)?r.vRel:[0,0,0],v=Math.hypot(Number(_[0]),Number(_[1]),Number(_[2])),y=[l,u,d,f,m,h,g,v],b=typeof d==`number`&&Number.isFinite(d)&&d>0,x=b&&Number.isFinite(t)&&Number.isFinite(n)&&n>0&&y.every(e=>typeof e==`number`&&Number.isFinite(e));return{I1:l,I2:u,J:d,T_norm:f,grad_T_norm:m,p_hydro:h,vonMises:g,v_rel_norm:v,positiveJacobian:b,vector:y,allFinite:x}}function li(e,t){let n=[],r=Array(e).fill(0);function i(t,a){if(t===e){n.push(r.slice());return}for(let e=0;e<=a;e+=1)r[t]=e,i(t+1,a-e)}return i(0,t),n.sort((e,t)=>e.reduce((e,t)=>e+t,0)-t.reduce((e,t)=>e+t,0)),n}function ui(e,t){let n=1;for(let r=0;r<t.length;r+=1){let i=t[r];i===1?n*=e[r]:i===2?n*=e[r]*e[r]:i>2&&(n*=e[r]**+i)}return n}function di(e,t){let n=t.length,r=e.map((e,n)=>[...e,t[n]]);for(let e=0;e<n;e+=1){let t=e,i=Math.abs(r[e][e]);for(let a=e+1;a<n;a+=1){let n=Math.abs(r[a][e]);n>i&&(i=n,t=a)}if(i<1e-15)throw RangeError(`Singular normal matrix at col ${e}`);if(t!==e){let n=r[e];r[e]=r[t],r[t]=n}let a=r[e][e];for(let t=e;t<=n;t+=1)r[e][t]/=a;for(let t=0;t<n;t+=1){if(t===e)continue;let i=r[t][e];if(i!==0)for(let a=e;a<=n;a+=1)r[t][a]-=i*r[e][a]}}return r.map(e=>e[n])}function fi(e,t,n=1e-8){let r=e.length,i=e[0].length,a=Array.from({length:i},()=>Array(i).fill(0)),o=Array(i).fill(0);for(let n=0;n<r;n+=1){let r=e[n],s=t[n];for(let e=0;e<i;e+=1){let t=r[e];o[e]+=t*s;for(let n=e;n<i;n+=1)a[e][n]+=t*r[n]}}for(let e=0;e<i;e+=1){for(let t=0;t<e;t+=1)a[e][t]=a[t][e];e>0&&(a[e][e]+=n)}return di(a,o)}function pi(e,t,n){let r=0;for(let i=0;i<t.length;i+=1)r+=n[i]*ui(e,t[i]);return r}function mi(e,t){let n=[0,0],r=[-1,1];for(let i=0;i<e.length;i+=1){let a=t[i];if(a===0)continue;let o=[a,a];for(let t=0;t<e[i].length;t+=1)e[i][t]>0&&(o=$r(o,ti(r,e[i][t])));n=Qr(n,o)}return n}function hi(e){if(typeof e!=`number`||!Number.isFinite(e))throw RangeError(`Cannot emit non-finite Eshkol float literal: ${e}`);if(Object.is(e,-0)||e===0)return`0.0`;let t=e.toPrecision(17);return t.includes(`.`)||t.includes(`e`)||t.includes(`E`)?t:`${t}.0`}function gi(e){let t=String(e.lawId||`ulg-se3-surrogate`).replace(/[^a-zA-Z0-9_-]/g,`-`),n=e.activeIndices.map(e=>Wr[e].replace(/_/g,`-`)),[r,i]=e.taylorModel.remainder,a=e=>{let t=[];for(let n=0;n<e.length;n+=1)for(let r=0;r<e[n];r+=1)t.push(`u${n}`);return t.length===0?null:t.length===1?t[0]:`(* ${t.join(` `)})`},o=(e,t)=>{let n=[];for(let r=0;r<e.length;r+=1){if(Math.abs(t[r])<1e-15)continue;let i=a(e[r]),o=hi(Number(t[r]));n.push(i?`(* ${o} ${i})`:o)}return n.length===0?`0.0`:n.length===1?n[0]:`(+ ${n.join(` `)})`},s=[`;; ULG 2.0 Certified SE(3)-Invariant Taylor-Model Surrogate Law`,`;; Remainder Enclosure I_rem = [${hi(r)}, ${hi(i)}]`,`(require core.ad.rigorous_taylor_models)`,`(define (${t} ${n.join(` `)})`,`  (let* (`];for(let t=0;t<e.activeIndices.length;t+=1){let r=n[t],i=Xr(e.domainBox.min[t]),a=Yr(e.domainBox.max[t]),o=e.domainBox.center[t],c=e.domainBox.radius[t];s.push(`         (in-box-${t} (and (>= ${r} ${hi(i)}) (<= ${r} ${hi(a)})))`),s.push(`         (u${t} (/ (- ${r} ${hi(o)}) ${hi(c)}))`)}let c=e.activeIndices.length===1?`in-box-0`:`(and ${e.activeIndices.map((e,t)=>`in-box-${t}`).join(` `)})`,l=o(e.numBasis,e.numCoeffs),u=e.representation===`pade`&&Array.isArray(e.denBasis);u&&s.push(`         (pade-den (+ 1.0 ${o(e.denBasis,e.denCoeffs)}))`);let d=u?`(and ${c} (>= (abs pade-den) 0.05))`:c,f=u?`(/ ${l} pade-den)`:l;return s.push(`        )`),s.push(`    (if (not ${d}) '${Ur} ${f})))`),s.join(`
`)+`
`}function _i(e,t){let n=e.length,r=n>0?e[0].u.length:1,i=2*Math.sqrt(r);if(n<2)return{fillDistance:i,estimatedHessianBound:0};let a=(e,t)=>{let n=0;for(let r=0;r<e.length;r+=1){let i=e[r]-t[r];n+=i*i}return n},o=e.map(e=>t(e.u)-e.y),s=0;for(let t=0;t<n;t+=1){let r=1/0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=a(e[t].u,e[i].u);n<r&&(r=n)}if(Number.isFinite(r)){let e=Math.sqrt(r);e>s&&(s=e)}}let c=Math.min(i,Math.max(.5*s,1e-12)),l=Math.max(1e-6,.5*s),u=Array(n).fill(0);for(let t=0;t<n;t+=1){let r=0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=Math.sqrt(a(e[t].u,e[i].u));if(n<l)continue;let s=Math.abs(o[i]-o[t])/n;s>r&&(r=s)}u[t]=r}let d=0;for(let t=0;t<n;t+=1)for(let r=t+1;r<n;r+=1){let n=Math.sqrt(a(e[t].u,e[r].u));if(n<l)continue;let i=Math.abs(u[r]-u[t])/n;i>d&&(d=i)}return{fillDistance:c,estimatedHessianBound:d}}function vi(e,{lawId:t=`ulg:se3-constitutive-surrogate`,order:n=2,representation:r=`polynomial`,padeDenOrder:i=1,ridgeLambda:a=1e-8,maxRelError:o=.05,holdoutFraction:s=.25,lipschitzHessianBound:c=null,tRef:l=300,tScale:u=300,outputUnit:d=`Pa`,observable:f=`constitutive_response`}={}){if(!Array.isArray(e)||e.length<4)throw RangeError(`distillSe3Surrogate requires at least 4 PDE trajectory samples`);if(typeof o!=`number`||!Number.isFinite(o)||o<0)throw RangeError(`Invalid maxRelError tolerance: ${o}`);if(c!==null&&(typeof c!=`number`||!Number.isFinite(c)||c<0))throw RangeError(`Invalid lipschitzHessianBound: ${c}`);let p=e.map((e,t)=>{let n=Number(e.target??e.y);if(!Number.isFinite(n))throw RangeError(`Non-finite target at sample ${t}`);let r=ci(e.state??e,{tRef:l,tScale:u});if(!r.allFinite)throw RangeError(`Non-finite or invalid SE(3) invariant at sample ${t}`);return{vec:r.vector,y:n}}),m=Array(Wr.length).fill(1/0),h=Array(Wr.length).fill(-1/0);for(let e of p)for(let t=0;t<Wr.length;t+=1)e.vec[t]<m[t]&&(m[t]=e.vec[t]),e.vec[t]>h[t]&&(h[t]=e.vec[t]);let g=[];for(let e=0;e<Wr.length;e+=1)h[e]-m[e]>1e-12&&g.push(e);g.length===0&&g.push(0);let _=g.map(e=>m[e]),v=g.map(e=>h[e]>m[e]+1e-12?h[e]:m[e]+1),y=g.map((e,t)=>.5*(_[t]+v[t])),b=g.map((e,t)=>.5*(v[t]-_[t])),x=e=>g.map((t,n)=>(e[t]-y[n])/b[n]),S=Number.isFinite(s)&&s>0?Math.min(.5,Math.max(.25,s)):.25,C=p.length-2,w=Math.max(1,Math.min(C,Math.floor(p.length*S))),T=new Set;for(let e=0;e<w;e+=1){let t=1+Math.floor((e+.5)*C/w);T.add(Math.min(p.length-2,Math.max(1,t)))}let E=[],D=[];for(let e=0;e<p.length;e+=1){let t={u:x(p[e].vec),y:p[e].y};T.has(e)?D.push(t):E.push(t)}let O=g.length,k=Math.max(1,Math.min(4,Math.trunc(n))),A=li(O,k),j=E.map(e=>A.map(t=>ui(e.u,t))),M=E.map(e=>e.y),ee=`polynomial`,te=fi(j,M,a),N=null,ne=null,re=[1,1];if(r===`pade`&&E.length>A.length+O+2){let e=li(O,Math.max(1,Math.min(2,i))).slice(1),t=E.map(t=>[...A.map(e=>ui(t.u,e)),...e.map(e=>-t.y*ui(t.u,e))]);try{let n=fi(t,M,Math.max(a,1e-6)),r=n.slice(0,A.length),i=n.slice(A.length),o=Qr([1,1],mi(e,i));o[0]>.15&&(ee=`pade`,te=r,N=e,ne=i,re=o)}catch{}}let P=e=>{let t=pi(e,A,te);return ee===`pade`&&N?t/(1+pi(e,N,ne)):t},ie=0,ae=0,oe=1e-6;for(let e of E)ie=Math.max(ie,Math.abs(P(e.u)-e.y)),oe=Math.max(oe,Math.abs(e.y));for(let e of D)ae=Math.max(ae,Math.abs(P(e.u)-e.y)),oe=Math.max(oe,Math.abs(e.y));let se=mi(A,te),ce=ee===`pade`?ei(se,re):se,F=Math.max(ie,ae),{fillDistance:le,estimatedHessianBound:ue}=_i([...E,...D],P),de=c!==null,fe=de?c:ue,pe=de?`analytical-lipschitz-certified`:`empirical-holdout-plus-lipschitz-estimate`,me=Yr(.5*fe*le*le),he=A.length+(N?N.length:0),ge=Math.max(1,E.length-he),_e=1.25+Math.min(2,Math.sqrt(he/ge)*.5),ve=Yr(Math.max(Math.abs(ce[0]),Math.abs(ce[1]),1)*1e-11),ye=Yr(Yr(F*_e)+me+ve),I=[-ye,ye],be=g.map((e,t)=>{let n=Array(k+1).fill(0);for(let e=0;e<A.length;e+=1)A[e].every((e,n)=>n===t||e===0)&&(n[A[e][t]]+=te[e]);return{tag:`rigorous-taylor-model`,axisName:Wr[e],order:k,coeffs:n.map((e,n)=>e/b[t]**+n),center:y[t],radius:b[t],remainder:I}}),xe=ye/oe,L={schema:Vr,lawId:t,observable:f,outputUnit:d,representation:ee,order:k,activeIndices:Object.freeze(g),activeNames:Object.freeze(g.map(e=>Wr[e])),tRef:l,tScale:u,domainBox:Object.freeze({min:Object.freeze(_),max:Object.freeze(v),center:Object.freeze(y),radius:Object.freeze(b)}),numBasis:Object.freeze(A.map(e=>Object.freeze(e))),numCoeffs:Object.freeze(te),denBasis:N?Object.freeze(N.map(e=>Object.freeze(e))):null,denCoeffs:ne?Object.freeze(ne):null,denEnclosure:Object.freeze(re),taylorModel:Object.freeze({tag:`rigorous-taylor-model`,order:k,remainder:Object.freeze(I),epsR:ye,boundKind:pe,analyticalBoundProvided:de,fillDistance:le,hessianLipBound:fe,analyticalRemainderTerm:me,certifiedBoxRange:Object.freeze(Qr(ce,I)),axisModels:Object.freeze(be)}),diagnostics:Object.freeze({trainCount:E.length,holdoutCount:D.length,maxTrainAbsErr:ie,maxHoldoutAbsErr:ae,refScale:oe,fillDistance:le,hessianLipBound:fe,analyticalRemainderTerm:me,boundKind:pe,analyticalBoundProvided:de,maxRelErrorBound:xe,maxAllowedRelError:o}),certifiedWithinTolerance:Number.isFinite(xe)&&xe<=o};return Object.freeze({...L,eshkolSource:gi(L)})}function yi(e,t,n){let r=e.length;if(r===0)return 0;if(r===1)return t[0];let i=0,a=0;for(let o=0;o<r;o+=1){let s=n-e[o];if(Math.abs(s)<1e-12)return t[o];let c=(o===0||o===r-1?.5:1)*(o%2==0?1:-1)/s;i+=c*t[o],a+=c}return a===0?t[0]:i/a}async function bi(e,t,{axisName:n=`temperatureK`,xVal:r=300,stepsPerSample:i=6,dtFrame:a=1/60,probeTag:o=`sample`,signal:s=null}={}){if(s?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}let c=Pn(e,mt({...t,parts:(t.parts||[]).map(e=>n===`temperatureK`?{...e,tempK:r}:e.isStatic?e:{...e,initAngVel:[0,0,r]})}),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-distill-${o}`}),l=null;try{for(let e=0;e<i;e+=1){if(s?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}l=await c.step(a,{readTelemetry:e===i-1})}}finally{c.dispose()}return l}async function xi(e,t,{axisName:n=`temperatureK`,axisUnit:r=`K`,range:i=[300,900],sampleCount:a=5,stepsPerSample:o=8,dtFrame:s=1/60,degree:c=4,observable:l=`auto`,signal:u=null,pooledExecutor:d=null}={}){let p=mt(t);if(!Hr.includes(n))throw RangeError(`Unsupported Eshkol distillation axis "${n}" (supported: ${Hr.join(`, `)})`);let m=()=>{if(u?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}};m();let h=nr(p),g=f(JSON.stringify({environment:h.environment,parts:h.parts}),`ws-geom`),b=ar[p.environment]?.ambientPressurePa??101325,x=Array.isArray(i)?Nt(i[0]):null,S=Array.isArray(i)?Nt(i[1]):null,C=x===null?n===`temperatureK`?300:0:x,w=S===null?n===`temperatureK`?900:12:S,T=Math.min(C,w),E=Math.max(T+.001,Math.max(C,w)),D=Math.max(3,Math.min(9,Math.trunc(Number(a)||5)));async function O(t,r){return m(),bi(e,h,{axisName:n,xVal:t,stepsPerSample:o,dtFrame:s,probeTag:r,signal:u})}let k=[];for(let e=0;e<D;e+=1){let t=Math.PI*(1-e/Math.max(1,D-1));k.push(.5*(T+E)+.5*(E-T)*Math.cos(t))}let A=[T+.31*(E-T),T+.69*(E-T)],j=[],M=[],ee=null;if(typeof d==`function`){let e=[...k.map((e,t)=>({kind:`eshkol-distill-sample`,payload:{strippedAssembly:h,axisName:n,xVal:e,stepsPerSample:o,dtFrame:s,probeTag:`train-${t}`},_isHoldout:!1,_x:e})),...A.map((e,t)=>({kind:`eshkol-distill-sample`,payload:{strippedAssembly:h,axisName:n,xVal:e,stepsPerSample:o,dtFrame:s,probeTag:`holdout-${t}`},_isHoldout:!0,_x:e}))],t=await d(e,async e=>O(e.payload.xVal,e.payload.probeTag));m();let r=Array.isArray(t?.results)?t.results:[];for(let t=0;t<e.length;t+=1){let n={x:e[t]._x,tel:r[t]?.result||null};e[t]._isHoldout?M.push(n):j.push(n)}ee=Object.freeze({usedPool:!0,remoteCount:Number(t?.remoteCount)||0,localCount:Number(t?.localCount)||0,workerIds:Object.freeze([...new Set(r.map(e=>e?.workerId).filter(Boolean))])})}else{for(let e=0;e<k.length;e+=1)j.push({x:k[e],tel:await O(k[e],`train-${e}`)});for(let e=0;e<A.length;e+=1)M.push({x:A[e],tel:await O(A[e],`holdout-${e}`)})}let te=l,N=`W`;if(te===`auto`){let e=Math.max(...j.map(e=>e.tel?.nucFissionPowerW||0)),t=Math.min(...j.map(e=>e.tel?.nucFissionPowerW||0)),n=Math.max(...j.map(e=>e.tel?.fusionPowerW||0)),r=Math.min(...j.map(e=>e.tel?.fusionPowerW||0)),i=Math.max(...j.map(e=>e.tel?.emLorentzTorqueNm||0)),a=Math.max(...j.map(e=>(e.tel?.fvmPeakPressurePa||0)-b));e>10&&t>1?(te=`nucFissionPowerW`,N=`W`):n>10&&r>1?(te=`fusionPowerW`,N=`W`):i>1e-4?(te=`emLorentzTorqueNm`,N=`N*m`):a>1e3?(te=`fvmPeakPressurePa`,N=`Pa`):(te=`totalKeJ`,N=`J`)}else N=te.endsWith(`Pa`)?`Pa`:te.endsWith(`Nm`)?`N*m`:te.endsWith(`J`)?`J`:`W`;let ne=(e,t)=>e.map((e,n)=>{let r=e?.tel?.[te];if(typeof r!=`number`||!Number.isFinite(r))throw RangeError(`Non-finite GPU probe telemetry "${te}" at ${t} sample ${n}: ${r}`);return r}),re=ne(j,`train`),P=ne(M,`holdout`),ie=`workshop-distilled:${g}:${te}`,ae=[...k.map((e,t)=>({x:e,y:re[t]})),...A.map((e,t)=>({x:e,y:P[t]}))],oe=vi(ae.map(e=>({state:n===`temperatureK`?{T:e.x}:{vRel:[0,0,e.x]},target:e.y})),{lawId:ie,order:Math.min(3,Math.max(1,D-2)),maxRelError:.25,outputUnit:N,observable:te}),se=v({id:ie,version:`2.0.0`,inputs:[{name:n,unit:r}],output:{name:te,unit:N},parameters:{geometryFingerprint:g,stepsPerSample:o},envelope:{phase:`emergent-multiphysics`,ranges:{[n]:[T,E]},...n===`temperatureK`?{temperatureRangeK:[T,E]}:{}},fallbackPolicy:_.STRICT,sourceMethod:`gpu-first-principles-se3-taylor-distillation`,eshkolBody:oe.eshkolSource,evaluate(e){return yi(k,re,Number(e[n]))}}),ce=Math.max(2,Math.min(D-1,Math.trunc(Number(c)||D-1))),F=y(se,{representation:`chebyshev`,box:[[T,E]],degrees:[ce],relativeTolerance:.25,heldOutPerAxis:4}),le=0,ue=1e-6;for(let e of ae){let t=F.evaluateHost([e.x]),n=t?.ok?Number(t.value):NaN,r=Number.isFinite(n)?Math.abs(n-e.y):1/0;r>le&&(le=r),Math.abs(e.y)>ue&&(ue=Math.abs(e.y))}let de=le/ue,fe=Yr(le*1.15+Yr(ue*1e-13));return Object.freeze({schema:Br,lawId:ie,sourceHash:F.sourceHash,domainHash:F.domainHash,invalidationKey:F.invalidationKey,geometryFingerprint:g,axisName:n,axisUnit:r,observable:te,outputUnit:N,validityBox:Object.freeze([T,E]),degree:ce,observedSamples:Object.freeze(k.map((e,t)=>Object.freeze({x:e,y:re[t]}))),heldOutSamples:Object.freeze(A.map((e,t)=>Object.freeze({x:e,y:P[t]}))),coefficients:Object.freeze(Array.from(F.responseFunction.coefficients||[])),packedGpuTable:Object.freeze(Array.from(F.packed?.data||[])),taylorRemainder:Object.freeze([-fe,fe]),se3Surrogate:oe,eshkolSource:oe.eshkolSource,maxAbsError:le,maxRelError:de,certifiedWithinTolerance:Number.isFinite(de)&&de<=.25,fallbackPolicy:_.STRICT,scientificValidation:!1,...ee?{peerComputePool:ee}:{},distilledAtIso:new Date().toISOString()})}var Si=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ci=`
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
`,wi=`
${j}
${Ci}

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
`,Ti=`
${j}
${Ci}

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
`,Ei=`
${j}
${Ci}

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
`,Di=`
${j}
${Ci}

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
`,Oi=`
${j}
${Ci}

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
`,ki=`
${j}
${Ci}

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
`,Ai=`
${j}
${Ci}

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
`,ji=`
${j}
${Ci}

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
`,Mi=`
${j}
${Ci}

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
`,Ni=`
${j}
${Ci}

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
`;function Pi(e,t){let n=e.createBuffer({label:`ws-invol-uniforms`,size:256*8,usage:Si.UNIFORM|Si.COPY_DST}),r=new Float32Array(52),i=m(),a=e.createBuffer({label:`ws-invol-pbr-lut`,size:i.byteLength,usage:Si.STORAGE|Si.COPY_DST});e.queue.writeBuffer(a,0,i);let o={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},s={color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},c={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},l={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},u={format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`},d=(n,r,i,a,{blend:o=null,depth:s=l,cullMode:c=`none`,buffers:u=[]}={})=>{let d=e.createShaderModule({label:n,code:r});return e.createRenderPipeline({label:n,layout:`auto`,vertex:{module:d,entryPoint:i,buffers:u},fragment:{module:d,entryPoint:a,targets:[{format:t,...o?{blend:o}:{}}]},primitive:{topology:`triangle-list`,cullMode:c},depthStencil:s})},f=d(`ws-iv-vol`,wi,`vs_iv_vol`,`fs_iv_vol`,{blend:o,depth:u,cullMode:`front`}),p=d(`ws-iv-pts`,Ti,`vs_iv_pts`,`fs_iv_pts`,{blend:s,depth:u}),h=d(`ws-iv-pts-light`,Ti,`vs_iv_pts`,`fs_iv_pts`,{blend:o,depth:u}),g=d(`ws-iv-org-atom`,Ei,`vs_iv_org_atom`,`fs_iv_org_atom`,{depth:l}),_=d(`ws-iv-org-bond`,Di,`vs_iv_org_bond`,`fs_iv_org_bond`,{blend:c,depth:l}),v=d(`ws-iv-md-atom`,Oi,`vs_iv_md`,`fs_iv_md`,{depth:l}),y=d(`ws-iv-spin`,ki,`vs_iv_spin`,`fs_iv_spin`,{depth:l}),b=d(`ws-iv-bio-bead`,Ai,`vs_iv_bio_bead`,`fs_iv_bio_bead`,{depth:l}),x=d(`ws-iv-bio-link`,ji,`vs_iv_bio_link`,`fs_iv_bio_link`,{depth:l}),S=d(`ws-iv-field`,Mi,`vs_iv_field`,`fs_iv_field`,{depth:l}),C=[{arrayStride:48,attributes:[{shaderLocation:0,offset:0,format:`float32x4`},{shaderLocation:1,offset:16,format:`float32x4`},{shaderLocation:2,offset:32,format:`float32x4`}]}],w=d(`ws-iv-spec-solid`,Ni,`vs_iv_spec`,`fs_iv_spec_solid`,{depth:l,buffers:C}),T=d(`ws-iv-spec-glass`,Ni,`vs_iv_spec`,`fs_iv_spec_glass`,{blend:c,depth:u,buffers:C});function E(t,{vp:i,eye:a,right:o,up:s,timeSec:c,xform:l,mode:u=0,aux0:d=0,p0:f=[0,0,0,1],p1:p=[0,0,0,1],tintA:m=[.22,.85,.62,0],tintB:h=[.92,.68,.24,0]}){return r.set(i,0),r[16]=a[0],r[17]=a[1],r[18]=a[2],r[19]=u,r[20]=o[0],r[21]=o[1],r[22]=o[2],r[23]=d,r[24]=s[0],r[25]=s[1],r[26]=s[2],r[27]=c,r[28]=l[0],r[29]=l[1],r[30]=l[2],r[31]=l[3],r[32]=f[0],r[33]=f[1],r[34]=f[2],r[35]=f[3],r[36]=p[0],r[37]=p[1],r[38]=p[2],r[39]=p[3],r[40]=m[0],r[41]=m[1],r[42]=m[2],r[43]=m[3],r[44]=h[0],r[45]=h[1],r[46]=h[2],r[47]=h[3],e.queue.writeBuffer(n,t*256,r),{buffer:n,offset:t*256,size:208}}let D=!1;function O(t,n,{vp:r,eye:i,right:o,up:s,renderOrigin:c,renderScale:l,timeSec:u=0,lightTheme:d=!1}={}){if(D||!n)return;let m=1/Math.max(1e-30,Number(l)||1),C=Array.isArray(n.centerWorldM)?n.centerWorldM:[0,0,0],O=Number.isFinite(n.scaleToWorldM)&&n.scaleToWorldM>0?n.scaleToWorldM:1,k=[(C[0]-(c?.[0]||0))*m,(C[1]-(c?.[1]||0))*m,(C[2]-(c?.[2]||0))*m,O*m];if(!Number.isFinite(k[3])||k[3]<=1e-7||k[3]>=1e7)return;let A=+!!d,j=0;if(n.spatialField?.fieldBuffer){let a=n.spatialField,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[a.fieldMode??0,a.fieldW??128,a.fieldH??128,1],p1:[0,A,0,1],tintA:a.orgTintA||[.22,.85,.62,0],tintB:a.orgTintB||[.92,.68,.24,0]}),l=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.fieldBuffer}}]});t.setPipeline(S),t.setBindGroup(0,l),t.draw(9216*6)}if(n.organicMol?.atomsBuffer&&n.organicMol.atomCount>0){let c=n.organicMol,l=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,mode:c.repStyle??0,aux0:c.espBlend??0,p0:[0,c.atomCount,c.piPointSize??.17,c.sphereScale??1],p1:[0,A,0,1],tintA:[.12,.84,1,0],tintB:[1,.24,.68,0]});if(c.bondsBuffer&&c.bondCount>0){let n=e.createBindGroup({layout:_.getBindGroupLayout(0),entries:[{binding:0,resource:l},{binding:1,resource:{buffer:c.atomsBuffer}},{binding:2,resource:{buffer:c.bondsBuffer}}]});t.setPipeline(_),t.setBindGroup(0,n),t.draw(6,c.bondCount)}let f=e.createBindGroup({layout:g.getBindGroupLayout(0),entries:[{binding:0,resource:l},{binding:1,resource:{buffer:c.atomsBuffer}},{binding:2,resource:{buffer:a}}]});if(t.setPipeline(g),t.setBindGroup(0,f),t.draw(6,c.atomCount),c.piCloudBuffer&&c.piCloudCount>0&&c.showPiMo!==!1){let n=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[0,c.piCloudCount,c.piPointSize??.18,.16],p1:[0,A,0,1],tintA:[.12,.84,1,0],tintB:[1,.24,.68,0]}),a=d?h:p,l=e.createBindGroup({layout:a.getBindGroupLayout(0),entries:[{binding:0,resource:n},{binding:1,resource:{buffer:c.piCloudBuffer}}]});t.setPipeline(a),t.setBindGroup(0,l),t.draw(6,c.piCloudCount)}}if(n.mdAtoms?.positionsBuffer&&n.mdAtoms?.velocitiesBuffer&&n.mdAtoms.atomCount>0){let c=n.mdAtoms,l=c.boxLengthsA||[10,10,10],d=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[c.atomicZ??26,c.radiusLocal??.95,0,1],p1:[c.colorMode??0,A,c.tempScaleK??600,1],tintA:[l[0]*.5,l[1]*.5,l[2]*.5,0],tintB:[l[0],l[1],l[2],0]}),f=e.createBindGroup({layout:v.getBindGroupLayout(0),entries:[{binding:0,resource:d},{binding:1,resource:{buffer:c.positionsBuffer}},{binding:2,resource:{buffer:c.velocitiesBuffer}},{binding:3,resource:{buffer:a}}]});t.setPipeline(v),t.setBindGroup(0,f),t.draw(6,c.atomCount)}if(n.spinLattice?.spinsBuffer&&Array.isArray(n.spinLattice.dims)){let a=n.spinLattice,[c,l,d]=a.dims,f=c*l*d;if(f>0){let n=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[c,l,d,a.spacingLocal??.35],p1:[0,A,0,1]}),p=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:n},{binding:1,resource:{buffer:a.spinsBuffer}}]});t.setPipeline(y),t.setBindGroup(0,p),t.draw(6,f)}}if(n.bioEntities){let a=n.bioEntities,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[0,a.beadCount??0,Number.isFinite(a.clipZ)?a.clipZ:999,a.sphereScale??1],p1:[a.linkMode??0,A,0,1],tintA:a.orgTintA||[.22,.85,.62,0],tintB:a.orgTintB||[.92,.68,.24,1.15]});if(a.solidMeshBuffer&&a.solidMeshVertCount>0){let n=e.createBindGroup({layout:w.getBindGroupLayout(0),entries:[{binding:0,resource:c}]});t.setPipeline(w),t.setBindGroup(0,n),t.setVertexBuffer(0,a.solidMeshBuffer),t.draw(a.solidMeshVertCount)}if(a.beadsBuffer&&a.beadCount>0){if(a.linkCount>0&&a.linkMode>0){let n=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.beadsBuffer}}]});t.setPipeline(x),t.setBindGroup(0,n),t.draw(6,a.linkCount)}let n=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.beadsBuffer}}]});t.setPipeline(b),t.setBindGroup(0,n),t.draw(6,a.beadCount)}if(a.glassMeshBuffer&&a.glassMeshVertCount>0){let n=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:[{binding:0,resource:c}]});t.setPipeline(T),t.setBindGroup(0,n),t.setVertexBuffer(0,a.glassMeshBuffer),t.draw(a.glassMeshVertCount)}}if(n.volume3d?.buffer&&n.volume3d.dim>0){let a=n.volume3d,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[a.dim,a.boxHalfLocal??1,0,1],p1:[0,A,0,a.densityScale??2.2]}),l=e.createBindGroup({layout:f.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.buffer}}]});t.setPipeline(f),t.setBindGroup(0,l),t.draw(36)}if(n.pointCloud?.buffer&&n.pointCloud.count>0){let a=n.pointCloud,c=E(j++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:k,p0:[0,a.count,a.pointSizeLocal??.022,a.opacity??.24],p1:[0,A,0,1],tintA:a.colorA||[.35,.88,1,1],tintB:a.colorB||[.68,.36,1,1]}),l=d?h:p,f=e.createBindGroup({layout:l.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.buffer}}]});t.setPipeline(l),t.setBindGroup(0,f),t.draw(6,a.count)}}function k(){if(!D){D=!0;try{n.destroy()}catch{}try{a.destroy()}catch{}}}return Object.freeze({drawInPass:O,dispose:k})}var Fi=`ulg.workshop.webgpu-renderer.v1`;function Ii(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Li(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Ri(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function zi(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return!Number.isFinite(A)||Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}function Bi(e){let t=Math.max(1e-16,Number.isFinite(e?.distance)?e.distance:2.65),n=Number.isFinite(e?.target?.[0])?e.target[0]:0,r=Number.isFinite(e?.target?.[1])?e.target[1]:.55,i=Number.isFinite(e?.target?.[2])?e.target[2]:0;return t>=.25&&t<=250&&Math.max(Math.abs(n),Math.abs(r),Math.abs(i))<=250?{isFloatingOrigin:!1,renderOrigin:[0,0,0],renderScale:1,distSi:t,targetSi:[n,r,i]}:{isFloatingOrigin:!0,renderOrigin:[n,r,i],renderScale:2**Math.max(-64,Math.min(96,Math.round(Math.log2(t)))),distSi:t,targetSi:[n,r,i]}}function Vi(e,t){let n=Math.max(-1.52,Math.min(1.52,Number.isFinite(e?.pitch)?e.pitch:.42)),r=Number.isFinite(e?.yaw)?e.yaw:.62,{isFloatingOrigin:i,renderOrigin:a,renderScale:o,distSi:s,targetSi:c}=Bi(e),l=Number.isFinite(t)&&t>.05?t:1,u=Math.cos(r),d=Math.sin(r),f=Math.cos(n),p=Math.sin(n),m=[c[0]+s*f*d,c[1]+s*p,c[2]+s*f*u],h=s/o,g=i?0:c[0],_=i?0:c[1],v=i?0:c[2],y=[g+h*f*d,_+h*p,v+h*f*u],b=Ii([g-y[0],_-y[1],v-y[2]]),x=Li(b,[0,1,0]),S=Math.hypot(x[0],x[1],x[2])>1e-5?Ii(x):Ii([u,0,-d]),C=Li(S,b),w=new Float32Array([S[0],C[0],-b[0],0,S[1],C[1],-b[1],0,S[2],C[2],-b[2],0,-Ri(S,y),-Ri(C,y),Ri(b,y),1]),T=Math.max(1e-4,h*.02),E=Math.max(400,i?h*2e3:Math.max(8500,h*2e3)),D=1/Math.tan(.72*.5),O=1/(T-E),k=new Float32Array([D/Math.max(.2,l),0,0,0,0,D,0,0,0,0,E*O,-1,0,0,T*E*O,0]),A=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)A[e*4+t]=k[0+t]*w[e*4+0]+k[4+t]*w[e*4+1]+k[8+t]*w[e*4+2]+k[12+t]*w[e*4+3];return{eye:y,eyeSi:m,vp:A,invVp:zi(A),right:S,up:C,forward:b,renderOrigin:a,renderScale:o,isFloatingOrigin:i}}function Hi(e,t,n,r){let{eyeSi:i,invVp:a}=Vi(e,t),o=e=>{let t=a[0]*n+a[4]*r+a[8]*e+a[12],i=a[1]*n+a[5]*r+a[9]*e+a[13],o=a[2]*n+a[6]*r+a[10]*e+a[14],s=a[3]*n+a[7]*r+a[11]*e+a[15]||1;return[t/s,i/s,o/s]},s=o(0),c=o(1);return{origin:i,dir:Ii([c[0]-s[0],c[1]-s[1],c[2]-s[2]])}}function Ui(e,t,n,r,i,a=null){if(!e||!Array.isArray(e.pos)||!Array.isArray(e.scale))return null;let{vp:o,renderOrigin:s,renderScale:c}=a||Vi(t,n),l=1/c,u=(e.pos[0]-s[0])*l,d=(e.pos[1]-s[1])*l,f=(e.pos[2]-s[2])*l,p=gt(e.rotDeg),m=Math.abs(e.scale[0]||0)*l,h=Math.abs(e.scale[1]||0)*l,g=Math.abs(e.scale[2]||0)*l,_=(e,t,n)=>{let a=o[0]*e+o[4]*t+o[8]*n+o[12],s=o[1]*e+o[5]*t+o[9]*n+o[13],c=o[2]*e+o[6]*t+o[10]*n+o[14],l=o[3]*e+o[7]*t+o[11]*n+o[15];if(!(l>1e-7)||c<-l||c>l*1.0001)return null;let u=a/l,d=s/l;return[(u*.5+.5)*r,(.5-d*.5)*i]},v=1/0,y=1/0,b=-1/0,x=-1/0,S=0,C=_(u,d,f);C&&(v=b=C[0],y=x=C[1],S+=1);for(let e of[-1,1])for(let t of[-1,1])for(let n of[-1,1]){let r=mn(p,[e*m,t*h,n*g]),i=_(u+r[0],d+r[1],f+r[2]);i&&(i[0]<v&&(v=i[0]),i[0]>b&&(b=i[0]),i[1]<y&&(y=i[1]),i[1]>x&&(x=i[1]),S+=1)}return S===0?null:{minX:v,minY:y,maxX:b,maxY:x,centerX:C?C[0]:.5*(v+b),centerY:C?C[1]:.5*(y+x),inFront:!0}}function Wi(e){let t=e instanceof Uint16Array?e:new Uint16Array(e);if(t.length%2!=0){let e=new Uint16Array(t.length+1);return e.set(t),e[t.length]=t[t.length-1]||0,{indices:e,drawCount:t.length}}return{indices:t,drawCount:t.length}}function Gi(){let e=[-1,-1,1,0,0,1,0,0,1,-1,1,0,0,1,0,0,1,1,1,0,0,1,0,0,-1,1,1,0,0,1,0,0,1,-1,-1,0,0,-1,0,0,-1,-1,-1,0,0,-1,0,0,-1,1,-1,0,0,-1,0,0,1,1,-1,0,0,-1,0,0,-1,1,1,0,1,0,0,0,1,1,1,0,1,0,0,0,1,1,-1,0,1,0,0,0,-1,1,-1,0,1,0,0,0,-1,-1,-1,0,-1,0,0,0,1,-1,-1,0,-1,0,0,0,1,-1,1,0,-1,0,0,0,-1,-1,1,0,-1,0,0,0,1,-1,1,1,0,0,0,0,1,-1,-1,1,0,0,0,0,1,1,-1,1,0,0,0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0,0,0,-1,-1,1,-1,0,0,0,0,-1,1,1,-1,0,0,0,0,-1,1,-1,-1,0,0,0,0],t=Wi([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23]);return{vertices:new Float32Array(e),indices:t.indices,drawCount:t.drawCount}}function Ki(e=24){let t=[],n=[];t.push(0,1,0,0,1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/8;t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let a=Wi(n);return{vertices:new Float32Array(t),indices:a.indices,drawCount:a.drawCount}}function qi(e=20,t=14){let n=[],r=[];for(let r=0;r<=t;r+=1){let i=r/t*Math.PI;for(let t=0;t<=e;t+=1){let r=t/e*Math.PI*2,a=-Math.sin(i)*Math.cos(r),o=Math.cos(i),s=Math.sin(i)*Math.sin(r);n.push(a,o,s,a,o,s,0,0)}}let i=e+1;for(let n=0;n<t;n+=1)for(let a=0;a<e;a+=1){let e=n*i+a,o=e+1,s=e+i,c=s+1;n!==0&&r.push(e,c,o),n!==t-1&&r.push(e,s,c)}let a=Wi(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function Ji(e=28){let t=[],n=[];for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=0+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let r=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,-i,0,-a,1,0,i,-1,a,-i,0,-a,1,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+3,e+1,e,e+2,e+3)}let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,0,1,0,0,0,i,1,a,0,1,0,1,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+2,e+3,e,e+3,e+1)}let a=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,-1,a,0,-1,0,0,0,i,-1,a,0,-1,0,1,0)}for(let t=0;t<e;t+=1){let e=a+t*2;n.push(e,e+3,e+2,e,e+1,e+3)}let o=Wi(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function Yi(e=24){let t=[],n=[];t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,(t+1)%e+1,t+1);let r=t.length/8,i=1/Math.sqrt(5),a=2/Math.sqrt(5);for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,o=Math.sin(r),s=Math.cos(r);t.push(0,1,0,o*a,i,s*a,0,0,o,-1,s,o*a,i,s*a,0,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+1,e+3)}let o=Wi(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function U(e=28,t=16){let n=[],r=[];for(let r=0;r<=e;r+=1){let i=r/e*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let e=0;e<=t;e+=1){let r=e/t*Math.PI*2,i=Math.cos(r),s=Math.sin(r);n.push(a,0,o,i*a,s,i*o,0,0)}}let i=t+1;for(let n=0;n<e;n+=1)for(let e=0;e<t;e+=1){let t=n*i+e,a=t+1,o=t+i,s=o+1;r.push(t,o,a,a,o,s)}let a=Wi(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function Xi(e=12){let t=dr(e,1),n=t.length,r=[],i=[];r.push(0,1,0,0,1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],1,t[e][1],0,1,0,0,0);for(let e=0;e<n;e+=1)i.push(0,e+1,(e+1)%n+1);let a=r.length/8;r.push(0,-1,0,0,-1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],-1,t[e][1],0,-1,0,0,0);for(let e=0;e<n;e+=1)i.push(a,a+(e+1)%n+1,a+e+1);for(let e=0;e<n;e+=1){let a=t[e][0],o=t[e][1],s=t[(e+1)%n][0],c=t[(e+1)%n][1],l=s-a,[u,d,f]=Ii([-(c-o),0,l]),p=r.length/8;r.push(a,1,o,u,d,f,0,0),r.push(a,-1,o,u,d,f,0,0),r.push(s,-1,c,u,d,f,0,0),r.push(s,1,c,u,d,f,0,0),i.push(p,p+1,p+2,p,p+2,p+3)}let o=Wi(i);return{vertices:new Float32Array(r),indices:o.indices,drawCount:o.drawCount}}function Zi(){return Gi()}function Qi(){let e=[],t=[],n=(t,n,r,i,a,o,s,c)=>{let l=e.length/8;return e.push(t,n,r,i,a,o,s,c),l},r=(r,i,a,o)=>{let s=.015,c=.315,l=.46,u=.044,d=(e,t,n,r)=>[i[0]*e+(a[0]*n+o[0]*r)*t,i[1]*e+(a[1]*n+o[1]*r)*t,i[2]*e+(a[2]*n+o[2]*r)*t],f=e.length/8;for(let e=0;e<=12;e+=1){let t=e/12*Math.PI*2,i=Math.cos(t),c=Math.sin(t),l=[a[0]*i+o[0]*c,a[1]*i+o[1]*c,a[2]*i+o[2]*c],u=d(.028,s,i,c),f=d(.33,s,i,c);n(u[0],u[1],u[2],l[0],l[1],l[2],r,0),n(f[0],f[1],f[2],l[0],l[1],l[2],r,0)}for(let e=0;e<12;e+=1){let n=f+e*2;t.push(n,n+2,n+3,n,n+3,n+1)}let p=l-c,m=1/Math.hypot(p,u),h=[i[0]*l,i[1]*l,i[2]*l];for(let e=0;e<12;e+=1){let s=e/12*Math.PI*2,l=(e+1)/12*Math.PI*2,f=.5*(s+l),g=Math.cos(s),_=Math.sin(s),v=Math.cos(l),y=Math.sin(l),b=Math.cos(f),x=Math.sin(f),S=d(c,u,g,_),C=d(c,u,v,y),w=[((a[0]*g+o[0]*_)*p+i[0]*u)*m,((a[1]*g+o[1]*_)*p+i[1]*u)*m,((a[2]*g+o[2]*_)*p+i[2]*u)*m],T=[((a[0]*v+o[0]*y)*p+i[0]*u)*m,((a[1]*v+o[1]*y)*p+i[1]*u)*m,((a[2]*v+o[2]*y)*p+i[2]*u)*m],E=[((a[0]*b+o[0]*x)*p+i[0]*u)*m,((a[1]*b+o[1]*x)*p+i[1]*u)*m,((a[2]*b+o[2]*x)*p+i[2]*u)*m],D=n(S[0],S[1],S[2],w[0],w[1],w[2],r,1),O=n(C[0],C[1],C[2],T[0],T[1],T[2],r,1),k=n(h[0],h[1],h[2],E[0],E[1],E[2],r,1);t.push(D,O,k)}let g=n(i[0]*c,i[1]*c,i[2]*c,-i[0],-i[1],-i[2],r,1),_=e.length/8;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=d(c,u,Math.cos(t),Math.sin(t));n(a[0],a[1],a[2],-i[0],-i[1],-i[2],r,1)}for(let e=0;e<12;e+=1)t.push(g,_+(e+1)%12,_+e)};r(0,[1,0,0],[0,1,0],[0,0,1]),r(1,[0,1,0],[0,0,1],[1,0,0]),r(2,[0,0,1],[1,0,0],[0,1,0]);let i=.03,a=Gi(),o=e.length/8;for(let t=0;t<a.vertices.length;t+=8)e.push(a.vertices[t]*i,a.vertices[t+1]*i,a.vertices[t+2]*i,a.vertices[t+3],a.vertices[t+4],a.vertices[t+5],3,0);for(let e=0;e<a.drawCount;e+=1)t.push(o+a.indices[e]);let s=Wi(t);return{vertices:new Float32Array(e),indices:s.indices,drawCount:s.drawCount}}function $i(){let e=[],t=[],n=n=>{let r=.013,i=e.length/8;for(let t=0;t<=24;t+=1){let i=t/24*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let t=0;t<=8;t+=1){let i=t/8*Math.PI*2,s=Math.cos(i),c=Math.sin(i),l=.23+r*s,u=l*a,d=r*c,f=l*o,p=s*a,m=c,h=s*o;n?e.push(u,d,f,p,m,h,0,0):e.push(u,f,d,p,h,m,0,0)}}for(let e=0;e<24;e+=1)for(let n=0;n<8;n+=1){let r=i+e*9+n,a=r+9;t.push(r,a,a+1,r,a+1,r+1)}};n(!0),n(!1);let r=qi(12,8),i=e.length/8,a=.052;for(let t=0;t<r.vertices.length;t+=8)e.push(r.vertices[t]*a,r.vertices[t+1]*a,r.vertices[t+2]*a,r.vertices[t+3],r.vertices[t+4],r.vertices[t+5],1,0);for(let e=0;e<r.drawCount;e+=1)t.push(i+r.indices[e]);let o=Wi(t);return{vertices:new Float32Array(e),indices:o.indices,drawCount:o.drawCount}}var ea=8,ta=640,na=I(`fr.em_sensor`),ra=`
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
`,ia=`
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
`,aa=`
${ra}
${oe}
${j}
${na}
${ia}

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
`,oa=`
${ra}
${j}
${na}
${ia}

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
`,sa=`
${ra}
${j}
${na}
${ia}
${te}
${ee}
${M}
${me}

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
`,ca=`
${ra}
${na}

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
`,la=`
${ra}
${j}
${na}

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
`,ua=`
${ra}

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
`,da=`
${ra}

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
`,fa=8,pa=6,ma=8,ha=528,ga=ha*2,_a=84,va=7,W=`
${me}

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
  let pulse = 0.80 + 0.20 * sin(phase_t * 6.2831853 - fp.dom_span.w * 4.2);
  if (!is_j) {
    let t = clamp((log(max(1.0e-5, mag)) * 0.43429448 + 5.0) / 7.5, 0.0, 1.0);
    let col_dark = mix(vec3<f32>(0.08, 0.78, 0.98), vec3<f32>(1.0, 0.88, 0.36), smoothstep(0.15, 0.92, t));
    let col_light = mix(vec3<f32>(0.02, 0.45, 0.70), vec3<f32>(0.78, 0.36, 0.04), smoothstep(0.15, 0.92, t));
    let rgb = select(col_dark, col_light, is_light) * select(pulse, 0.92 + 0.08 * pulse, is_light);
    let a = clamp((0.36 + 0.54 * smoothstep(0.0, 0.75, t)) * taper, 0.0, 0.95);
    return vec4<f32>(rgb, a);
  }
  let t = clamp((log(max(1.0, mag)) * 0.43429448 - 0.5) / 8.5, 0.0, 1.0);
  let col_dark = mix(vec3<f32>(0.90, 0.28, 0.96), vec3<f32>(1.0, 0.76, 0.22), smoothstep(0.15, 0.92, t));
  let col_light = mix(vec3<f32>(0.68, 0.08, 0.56), vec3<f32>(0.84, 0.30, 0.04), smoothstep(0.15, 0.92, t));
  let rgb = select(col_dark, col_light, is_light) * select(pulse, 0.92 + 0.08 * pulse, is_light);
  let a = clamp((0.36 + 0.54 * smoothstep(0.0, 0.75, t)) * taper, 0.0, 0.95);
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
        select(base_step_len, max(base_step_len, smp0.w * 0.85), use_ss),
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
`;function ya(e,t){let n=t.getContext(`webgpu`),{format:r}=A(n,e,{preferCopySrc:!1}),i=(t,n=`uint16`)=>{let r=e.createBuffer({size:Math.max(32,t.vertices.byteLength),usage:P.VERTEX|P.COPY_DST}),i=e.createBuffer({size:Math.max(16,t.indices.byteLength),usage:P.INDEX|P.COPY_DST});return e.queue.writeBuffer(r,0,t.vertices),e.queue.writeBuffer(i,0,t.indices),{vb:r,ib:i,drawCount:t.drawCount,indexFormat:n}},a=new Map;function o(e){if(!e)return s[0];let t=a.get(e);if(t)return t;let n=H(e),r=n.verts.length/6,o=new Float32Array(r*8);for(let e=0;e<r;e+=1)o[e*8+0]=n.verts[e*6+0],o[e*8+1]=n.verts[e*6+1],o[e*8+2]=n.verts[e*6+2],o[e*8+3]=n.verts[e*6+3],o[e*8+4]=n.verts[e*6+4],o[e*8+5]=n.verts[e*6+5];let c=i({vertices:o,indices:n.indices,drawCount:n.indexCount},`uint32`);if(a.set(e,c),a.size>64){let e=a.keys().next().value,t=a.get(e);a.delete(e);try{t?.vb?.destroy()}catch{}try{t?.ib?.destroy()}catch{}}return c}let s=[i(Gi()),i(Ki()),i(qi()),i(Ji()),i(Yi()),i(U()),i(Xi(12)),i(Zi())],c=new Map([[12,s[6]]]),l=i(Qi()),u=i($i());function d(e){let t=Math.max(6,Math.min(24,Math.round(Number(e)||12))),n=c.get(t);return n||(n=i(Xi(t)),c.set(t,n)),n}let f=e.createShaderModule({label:`ulg-ws-pbr-solid`,code:aa}),p=e.createShaderModule({label:`ulg-ws-bg-floor`,code:oa}),m=e.createShaderModule({label:`ulg-ws-vol`,code:sa}),h=e.createShaderModule({label:`ulg-ws-gizmo`,code:ua}),g=e.createShaderModule({label:`ulg-ws-mpm-solid`,code:xe}),_=e.createShaderModule({label:`ulg-ws-melt-iso`,code:L}),v=e.createBindGroupLayout({label:`ulg-ws-solid-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),y=e.createPipelineLayout({bindGroupLayouts:[v]}),b={module:f,entryPoint:`vs_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},x=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_bg`},fragment:{module:p,entryPoint:`fs_bg`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),S=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_floor`},fragment:{module:p,entryPoint:`fs_floor`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`,depthBias:6,depthBiasSlopeScale:2.5}}),C=e.createRenderPipeline({layout:y,vertex:b,fragment:{module:f,entryPoint:`fs_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),w=e.createRenderPipeline({layout:y,vertex:b,fragment:{module:f,entryPoint:`fs_solid`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),T=e.createRenderPipeline({layout:`auto`,vertex:{module:m,entryPoint:`vs_vol`},fragment:{module:m,entryPoint:`fs_vol`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`}}),E=[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}],D=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_gizmo`,buffers:E},fragment:{module:h,entryPoint:`fs_gizmo`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),O=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_reticle`,buffers:E},fragment:{module:h,entryPoint:`fs_reticle`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),k=e.createRenderPipeline({layout:`auto`,vertex:{module:g,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:g,entryPoint:`fs_mpm_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),j=e.createRenderPipeline({layout:`auto`,vertex:{module:_,entryPoint:`vs_melt_iso`},fragment:{module:_,entryPoint:`fs_melt_iso`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),M=e.createShaderModule({label:`workshop-mpm-melt-droplet-wgsl`,code:be}),ee=e.createRenderPipeline({layout:`auto`,vertex:{module:M,entryPoint:`vs_mpm_melt_droplet`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:M,entryPoint:`fs_mpm_melt_droplet`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`front`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),te=e.createShaderModule({label:`workshop-tracer-wgsl`,code:ca}),N=e.createRenderPipeline({layout:`auto`,vertex:{module:te,entryPoint:`vs_tracer`},fragment:{module:te,entryPoint:`fs_tracer`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),ne=null,re=null,ie=e.createShaderModule({label:`workshop-stellar-hydro-wgsl`,code:la}),ae=e.createRenderPipeline({layout:`auto`,vertex:{module:ie,entryPoint:`vs_stellar_hydro`},fragment:{module:ie,entryPoint:`fs_stellar_hydro`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),oe=e.createBuffer({size:48,usage:P.UNIFORM|P.COPY_DST}),se=e.createBuffer({size:48,usage:P.UNIFORM|P.COPY_DST}),ce=null,F=null,le=e.createBuffer({size:48,usage:P.UNIFORM|P.COPY_DST}),ue=e.createBuffer({size:2048,usage:P.STORAGE|P.COPY_DST}),de=null,fe=null,me=e.createBuffer({size:ta,usage:P.UNIFORM|P.COPY_DST}),he=e.createBuffer({size:256,usage:P.UNIFORM|P.COPY_DST}),ge=e.createBuffer({size:64,usage:P.UNIFORM|P.COPY_DST}),_e=e.createBuffer({size:384*4,usage:P.STORAGE|P.COPY_DST}),ye=new Uint32Array(384),I=e.createBuffer({size:12288,usage:P.STORAGE|P.COPY_DST}),Se=e.createBuffer({size:384*96,usage:P.STORAGE|P.COPY_DST}),Ce=e.createBuffer({size:12288,usage:P.STORAGE|P.COPY_DST}),we=e.createBuffer({label:`ulg-ws-fallback-tree-meta`,size:pe,usage:P.UNIFORM|P.COPY_DST}),R=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),Te=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),Ee=e.createBindGroup({layout:D.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),De=e.createBindGroup({layout:O.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),Oe=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}},{binding:1,resource:{buffer:le}},{binding:2,resource:{buffer:ue}}]}),z=e.createShaderModule({label:`ulg-ws-overlay-wgsl`,code:da}),ke={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},Ae=[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`}]}],je=e.createRenderPipeline({layout:`auto`,vertex:{module:z,entryPoint:`vs_overlay`,buffers:Ae},fragment:{module:z,entryPoint:`fs_overlay`,targets:[{format:r,blend:ke}]},primitive:{topology:`line-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),Me=e.createRenderPipeline({layout:`auto`,vertex:{module:z,entryPoint:`vs_overlay`,buffers:Ae},fragment:{module:z,entryPoint:`fs_overlay`,targets:[{format:r,blend:ke}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),Ne=e.createRenderPipeline({layout:`auto`,vertex:{module:z,entryPoint:`vs_overlay`,buffers:Ae},fragment:{module:z,entryPoint:`fs_overlay`,targets:[{format:r,blend:ke}]},primitive:{topology:`line-list`}}),Pe=e.createRenderPipeline({layout:`auto`,vertex:{module:z,entryPoint:`vs_overlay`,buffers:Ae},fragment:{module:z,entryPoint:`fs_overlay`,targets:[{format:r,blend:ke}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),Fe=e.createBindGroup({layout:je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),Ie=e.createBindGroup({layout:Me.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),Le=e.createBindGroup({layout:Ne.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),Re=e.createBindGroup({layout:Pe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}}]}),ze=null,Be=0,Ve=null,He=0,Ue=null,We=0,Ge=null,Ke=0,qe=e.createShaderModule({label:`ulg-ws-em-field-lines-wgsl`,code:W}),Je=e.createComputePipeline({layout:`auto`,compute:{module:qe,entryPoint:`em_trace_field_lines`}}),Ye=e.createBuffer({label:`ulg-ws-em-field-line-uniforms`,size:96,usage:P.UNIFORM|P.COPY_DST}),B=e.createBuffer({label:`ulg-ws-em-field-line-verts`,size:ga*_a*va*4,usage:P.STORAGE|P.VERTEX}),V=null,Xe=null,Ze=null,Qe=null,$e=0;function et(t,n){if(!n||n.byteLength===0)return null;let r=Math.max(256,Math.ceil(n.byteLength/256)*256);if(t===`wings-line`){if(!ze||Be<r){try{ze?.destroy()}catch{}Be=r*2,ze=e.createBuffer({label:`ulg-ws-overlay-lines`,size:Be,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(ze,0,n),ze}if(t===`wings-face`){if(!Ve||He<r){try{Ve?.destroy()}catch{}He=r*2,Ve=e.createBuffer({label:`ulg-ws-overlay-faces`,size:He,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(Ve,0,n),Ve}if(t===`xr-line`){if(!Ue||We<r){try{Ue?.destroy()}catch{}We=r*2,Ue=e.createBuffer({label:`ulg-ws-xr-overlay-lines`,size:We,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(Ue,0,n),Ue}if(!Ge||Ke<r){try{Ge?.destroy()}catch{}Ke=r*2,Ge=e.createBuffer({label:`ulg-ws-xr-overlay-faces`,size:Ke,usage:P.VERTEX|P.COPY_DST})}return e.queue.writeBuffer(Ge,0,n),Ge}let tt=null,nt=0,rt=0,it=null,at=0,ot=0,st=null,ct=e.createSampler({magFilter:`linear`,minFilter:`linear`}),lt=e.createShaderModule({label:`ulg-ws-xr-blit-wgsl`,code:`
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
    `}),ut=e.createBindGroupLayout({label:`ulg-ws-xr-blit-bgl`,entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),dt=e.createPipelineLayout({bindGroupLayouts:[ut]}),ft=e.createBuffer({size:16,usage:P.UNIFORM|P.COPY_DST}),pt=new Map,mt=sn(e,{colorFormat:r,depthFormat:null,reversedZ:!1,linearOutput:!1});function ht(t){let n=t||r,i=pt.get(n);return i||(i=e.createRenderPipeline({label:`ulg-ws-xr-blit-${n}`,layout:dt,vertex:{module:lt,entryPoint:`vs_main`},fragment:{module:lt,entryPoint:`fs_main`,targets:[{format:n}]},primitive:{topology:`triangle-list`}}),pt.set(n,i)),i}function _t(t,n){if(it&&at===t&&ot===n)return it;try{it?.destroy()}catch{}return at=Math.max(1,t),ot=Math.max(1,n),it=e.createTexture({label:`ulg-ws-xr-eye-color`,size:[at,ot],format:r,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),st=e.createBindGroup({layout:ut,entries:[{binding:0,resource:it.createView()},{binding:1,resource:ct},{binding:2,resource:{buffer:ft}}]}),it}let vt=!1,yt=null,bt=null,xt=null,St=null,Ct=null,wt=null,Tt=null,Et=null,Dt=null;function Ot(t,n){if(tt&&nt===t&&rt===n)return tt;try{tt?.destroy()}catch{}return nt=Math.max(1,t),rt=Math.max(1,n),tt=e.createTexture({size:[nt,rt],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),St=null,xt=null,tt}function kt({camera:i,compiled:a=null,session:c=null,selectedSubIdx:f=-1,selectedSubIndices:p=null,gizmoPos:m=null,gizmoHoverAxis:h=-1,toolIndicator:g=null,trackedOverlay:_=null,overlayMode:y=0,emSensor:b=null,emFieldLines:E=null,inVolumeScene:A=null,lightTheme:M=!1,lightsOut:te=!1,blackbodyLights:P=!0,wingsOverlay:ie=null,xrOverlay:be=null,xrPanel:xe=null,xrEyeView:L=null}){if(vt)return;let z=!!(L&&L.colorView),ke=z&&L.viewport?L.viewport:null,Ae=z&&L.colorFormat||r,ze=!!(z&&(Ae!==r||ke&&(ke.x>0||ke.y>0||L.targetWidth&&ke.width!==L.targetWidth||L.targetHeight&&ke.height!==L.targetHeight))),Be=z?Math.max(1,Math.round(ke?.width||L.targetWidth||t.width||800)):Math.max(1,t.width||800),Ve=z?Math.max(1,Math.round(ke?.height||L.targetHeight||t.height||600)):Math.max(1,t.height||600),He=Ot(ze?Be:z?Math.max(1,L.targetWidth||Be):Be,ze?Ve:z?Math.max(1,L.targetHeight||Ve):Ve),Ue=ze?_t(Be,Ve):null,{eye:We,vp:Ge,invVp:Ke,right:qe,up:tt,renderOrigin:nt,renderScale:rt,isFloatingOrigin:it}=z&&L.vp&&L.invVp&&L.eye?{eye:L.eye,eyeSi:L.eye,vp:L.vp,invVp:L.invVp,right:[1,0,0],up:[0,1,0],renderOrigin:[0,0,0],renderScale:1,isFloatingOrigin:!1}:Vi(i,Be/Ve),H=1/rt,at=c?.compiled||a,ot=c?c.bodiesBuf:I,ct=c?c.subsBuf:Se,lt=c?c.matBuf:Ce,ut=c?.scaleChart||at?.scaleChart||{chartOriginM:[0,0,0],chartScaleM:1,isIdentityChart:!0},dt=ut.chartOriginM||[0,0,0],pt=ut.chartScaleM||1,kt=c?[]:[...Array.isArray(a?.selfGravitatingHydroParts)?a.selfGravitatingHydroParts:[],...Array.isArray(a?.icfHydroParts)?a.icfHydroParts:[]],At=!!(!c&&a&&(!ut.isIdentityChart||it||kt.length>0)),jt=At?new Set:null,Mt=[];if(!c&&a){let t=Math.min(a.materialBank.packed.byteLength,12288);if(t>0&&e.queue.writeBuffer(Ce,0,a.materialBank.packed.buffer,a.materialBank.packed.byteOffset,t),At){let t=Math.min(96,a.bodyCount||0),n=Math.min(384,a.subCount||0),r=Math.min(96,t+kt.length),i=Math.min(384,n+kt.length),o=new Float32Array(Math.max(1,r)*32),s=new Float32Array(Math.max(1,i)*24);a.bodiesPacked.length>0&&o.set(a.bodiesPacked.subarray(0,t*32),0),a.subsPacked.length>0&&s.set(a.subsPacked.subarray(0,n*24),0);let c=a.assembly?.parts||[];for(let e=0;e<t;e+=1){let t=a.bodies[e],n=e*32,r=t.posSi||[dt[0]+t.pos[0]*pt,dt[1]+t.pos[1]*pt,dt[2]+t.pos[2]*pt],i=(r[0]-nt[0])*H,s=(r[1]-nt[1])*H,c=(r[2]-nt[2])*H,l=(t.boundRSi||t.boundR*pt)*H,u=Math.hypot(i,s,c);Number.isFinite(l)&&l>=1e-5&&l<=1e5&&u<=1e5?(o[n+0]=i,o[n+1]=s,o[n+2]=c,o[n+19]=l,o[n+25]=1):o[n+25]=0}let l=pt*H;for(let e=0;e<n;e+=1){let t=a.subPrims[e],n=e*24;if(!a.bodies[t.bodyIdx]||o[t.bodyIdx*32+25]<.5){jt.add(e);continue}let r=Number.isInteger(t.origPartIndex)?c[t.origPartIndex]:null;t.outsideActiveChart&&r?(s[n+0]=0,s[n+1]=0,s[n+2]=0,s[n+8]=r.scale[0]*H,s[n+9]=r.scale[1]*H,s[n+10]=r.scale[2]*H):(s[n+0]=t.localPos[0]*l,s[n+1]=t.localPos[1]*l,s[n+2]=t.localPos[2]*l,s[n+8]=t.scale[0]*l,s[n+9]=t.scale[1]*l,s[n+10]=t.scale[2]*l)}for(let e=0;e<kt.length&&t+e<96&&n+e<384;e+=1){let r=kt[e],i=t+e,a=n+e,c=i*32,l=a*24,u=(r.pos[0]-nt[0])*H,d=(r.pos[1]-nt[1])*H,f=(r.pos[2]-nt[2])*H,p=r.boundRSi*H,m=Math.hypot(u,d,f);if(!(Number.isFinite(p)&&p>=1e-5&&p<=1e5&&m<=1e5))continue;let h=gt(r.rotDeg);o[c+0]=u,o[c+1]=d,o[c+2]=f,o[c+3]=1,o[c+4]=h[0],o[c+5]=h[1],o[c+6]=h[2],o[c+7]=h[3],o[c+19]=p,o[c+20]=a,o[c+21]=1,o[c+22]=r.matIdx,o[c+23]=0,o[c+24]=r.tempK,o[c+25]=1,o[c+26]=1,o[c+27]=0,s[l+0]=0,s[l+1]=0,s[l+2]=0,s[l+3]=r.shapeId,s[l+4]=0,s[l+5]=0,s[l+6]=0,s[l+7]=1,s[l+8]=r.scale[0]*H,s[l+9]=r.scale[1]*H,s[l+10]=r.scale[2]*H,s[l+11]=r.innerRadiusRatio||.68,s[l+12]=i,s[l+13]=r.matIdx,s[l+14]=r.teeth||12,s[l+15]=0,s[l+20]=r.tempK,s[l+21]=r.tempK,Mt.push({si:a,shapeId:r.shapeId,teeth:r.teeth||12,customMesh:r.customMesh||null,matIdx:r.matIdx,forceTranslucent:!0})}o.byteLength>0&&e.queue.writeBuffer(I,0,o),s.byteLength>0&&e.queue.writeBuffer(Se,0,s)}else{let t=Math.min(a.bodiesPacked.byteLength,12288),n=Math.min(a.subsPacked.byteLength,384*96);t>0&&e.queue.writeBuffer(I,0,a.bodiesPacked.buffer,a.bodiesPacked.byteOffset,t),n>0&&e.queue.writeBuffer(Se,0,a.subsPacked.buffer,a.subsPacked.byteOffset,n)}}let Nt=new Map,Pt=new Map,Ft=Math.min(384,at?.subCount||0),It=at?.materialBank?.materials||[],Lt=(e,t,n,r,i,a=!1)=>{let o=Math.max(0,Math.min(8,Math.round(t||0))),c=It[i],l=a||(c?.transmission||0)>.05?Pt:Nt,u,d=null;o===8&&r?(u=`cm:${e}`,d=r):u=o===6?`g:${Math.max(6,Math.min(24,Math.round(n||12)))}`:`s:${Math.min(s.length-1,o)}`;let f=l.get(u);f||(f={sid:o,teeth:n||12,customMesh:d,indices:[]},l.set(u,f)),f.indices.push(e)};for(let e=0;e<Ft;e+=1){if(jt&&jt.has(e))continue;let t=at.subPrims[e];Lt(e,t.shapeId,t.teeth,t.customMesh,t.matIdx,!1)}for(let e of Mt)Lt(e.si,e.shapeId,e.teeth,e.customMesh,e.matIdx,e.forceTranslucent);let Rt=0,zt=At?pt*H:1,Bt=e=>Math.abs(zt-1)<=1e-6?o(e):o({...e,verts:e.verts.map(e=>[e[0]*zt,e[1]*zt,e[2]*zt])}),Vt=[];for(let e of Nt.values()){let t=Rt;for(let t of e.indices)ye[Rt++]=t;let n=e.customMesh?Bt(e.customMesh):e.sid===6?d(e.teeth):s[Math.min(s.length-1,e.sid)];Vt.push({mesh:n,first:t,count:e.indices.length})}let Ht=[];for(let e of Pt.values()){let t=Rt;for(let t of e.indices)ye[Rt++]=t;let n=e.customMesh?Bt(e.customMesh):e.sid===6?d(e.teeth):s[Math.min(s.length-1,e.sid)];Ht.push({mesh:n,first:t,count:e.indices.length})}Rt>0&&e.queue.writeBuffer(_e,0,ye.buffer,0,Rt*4);let Ut=e=>{if(!e||!it||z)return e;let t=new Float32Array(e.length);for(let n=0;n<e.length;n+=7)t[n+0]=(e[n+0]-nt[0])*H,t[n+1]=(e[n+1]-nt[1])*H,t[n+2]=(e[n+2]-nt[2])*H,t[n+3]=e[n+3],t[n+4]=e[n+4],t[n+5]=e[n+5],t[n+6]=e[n+6];return t},Wt=e=>{if(!e||!Array.isArray(e.pos)||e.pos.length<3||z)return null;let t=(e.pos[0]-nt[0])*H,n=(e.pos[1]-nt[1])*H,r=(e.pos[2]-nt[2])*H;if(!Number.isFinite(t)||!Number.isFinite(n)||!Number.isFinite(r))return null;let i=Math.hypot(t-We[0],n-We[1],r-We[2]),a=Math.max(0,Number(e.radiusSi)||0)*H,o=Math.max(a*1.25,i*.044);if(!(o>0)||!Number.isFinite(o))return null;let s=new Float32Array(448),c=M?.05:.24,l=M?.44:.88,u=M?.56:.98,d=M?.92:.88,f=0,p=(e,t,n,r,i,a)=>{s[f++]=e,s[f++]=t,s[f++]=n,s[f++]=c,s[f++]=l,s[f++]=u,s[f++]=d,s[f++]=r,s[f++]=i,s[f++]=a,s[f++]=c,s[f++]=l,s[f++]=u,s[f++]=d};for(let e=0;e<28;e+=1){let i=e/28*Math.PI*2,a=(e+1)/28*Math.PI*2,s=Math.cos(i)*o,c=Math.sin(i)*o,l=Math.cos(a)*o,u=Math.sin(a)*o;p(t+qe[0]*s+tt[0]*c,n+qe[1]*s+tt[1]*c,r+qe[2]*s+tt[2]*c,t+qe[0]*l+tt[0]*u,n+qe[1]*l+tt[1]*u,r+qe[2]*l+tt[2]*u)}let m=o*1.08,h=o*1.38;for(let[e,i]of[[1,0],[-1,0],[0,1],[0,-1]])p(t+(qe[0]*e+tt[0]*i)*m,n+(qe[1]*e+tt[1]*i)*m,r+(qe[2]*e+tt[2]*i)*m,t+(qe[0]*e+tt[0]*i)*h,n+(qe[1]*e+tt[1]*i)*h,r+(qe[2]*e+tt[2]*i)*h);return s},Gt=Ut(ie?.lines||null),Kt=c?Wt(_):null,qt=Gt;Kt&&Kt.length>0&&(Gt&&Gt.length>0?(qt=new Float32Array(Gt.length+Kt.length),qt.set(Gt,0),qt.set(Kt,Gt.length)):qt=Kt);let Jt=Ut(ie?.tris||null),Yt=be?.lines||null,Xt=be?.tris||null,Zt=et(`wings-line`,qt),Qt=et(`wings-face`,Jt),$t=qt?qt.length/7:0,en=Jt?Jt.length/7:0,tn=et(`xr-line`,Yt),nn=et(`xr-face`,Xt),rn=Yt?Yt.length/7:0,an=Xt?Xt.length/7:0,on=new Uint32Array(12);if(f>=0&&f<384&&(on[f>>5]|=1<<(f&31)>>>0),p)for(let e of p){let t=e|0;t>=0&&t<384&&(on[t>>5]|=1<<(t&31)>>>0)}let sn=Math.max(1e-16,Number.isFinite(i?.distance)?i.distance:2.65),cn=sn*H,ln=z?1:cn*.36,un=10**Math.floor(Math.log10(Math.max(1e-16,sn*.45))),dn=un*.2,fn=(0-nt[1])*H,pn=dn*H,hn=un*H,gn=it?Math.max(60,cn*90):2600,_n=(e,t)=>(e%t+t)%t,vn=it?_n(nt[0],un)*H:0,yn=it?_n(nt[2],un)*H:0,bn=it?Math.max(-1e7,Math.min(1e7,-nt[0]*H)):0,xn=it?Math.max(-1e7,Math.min(1e7,-nt[2]*H)):0,Sn=At?[0,0,0,1]:[(dt[0]-nt[0])*H,(dt[1]-nt[1])*H,(dt[2]-nt[2])*H,pt*H],Cn=ve(b),wn=Cn[2]>.5,Tn=c?.world?.grid||{nx:24,ny:18,nz:24,cellCount:10368,domainMinM:[-1.5,0,-1.5],domainMaxM:[2.5,2,1.5]},En=[];if(P&&at){let e=wn?330:760,t=c?.getTelemetry?.()||null,n=Array.isArray(t?.bodies)?t.bodies:null,r=Array.isArray(at.bodies)?at.bodies:[],i=Array.isArray(at.subPrims)?at.subPrims:[],a=at.materialBank?.materials||[];for(let t=0;t<Math.min(384,i.length);t+=1){let o=i[t];if(!o||o.outsideActiveChart)continue;let s=r[o.bodyIdx];if(!s||s.outsideActiveChart)continue;let c=a[o.matIdx],l=Math.max(0,Math.min(1,Number(c?.transmission)||0)),u=Math.max(0,1-l)**3;if(u<=1e-4)continue;let d=n?n[o.bodyIdx]:null;if(n&&(!d||Number.isFinite(d.intactFrac)&&d.intactFrac<.05))continue;let f=d&&Number.isFinite(d.tempK)?d.tempK:Number.isFinite(o.tempK)?o.tempK:Number.isFinite(s.tempK)?s.tempK:300;if(!(f>e))continue;let p=o.localPos||[0,0,0],m=mn(d?.quat||s.quat||[0,0,0,1],[p[0]*pt,p[1]*pt,p[2]*pt]),h=d?.pos||s.posSi||[dt[0]+(s.pos?.[0]||0)*pt,dt[1]+(s.pos?.[1]||0)*pt,dt[2]+(s.pos?.[2]||0)*pt],g=h[0]+m[0],_=h[1]+m[1],v=h[2]+m[2],y=Array.isArray(o.scaleSi)?o.scaleSi:[(o.scale?.[0]||.05)*pt,(o.scale?.[1]||.05)*pt,(o.scale?.[2]||.05)*pt],b=Math.max(1e-6,(Math.abs(y[0])+Math.abs(y[1])+Math.abs(y[2]))/3),x=Math.min(f,25e3),S=x*x,C=u*b*b*S*S;En.push({rx:(g-nt[0])*H,ry:(_-nt[1])*H,rz:(v-nt[2])*H,rRender:Math.max(1e-5,b*H),rSi:b,tempK:f,eps:u,sourceSubIdx:t,score:C})}if(c&&t&&Number(t.fvmPeakTempK)>1200){let e=c.emFieldBounds,n=e&&e.valid?.5*(e.minM[0]+e.maxM[0]):.5*(Tn.domainMinM[0]+Tn.domainMaxM[0]),r=e&&e.valid?.5*(e.minM[1]+e.maxM[1]):.5*(Tn.domainMinM[1]+Tn.domainMaxM[1]),i=e&&e.valid?.5*(e.minM[2]+e.maxM[2]):.5*(Tn.domainMinM[2]+Tn.domainMaxM[2]),a=Math.max(.5,Tn.domainMaxM[0]-Tn.domainMinM[0]),o=Math.max(.25,.12*a)*pt,s=Math.min(4e4,Number(t.fvmPeakTempK)),l=Math.min(s,25e3),u=l*l;En.push({rx:Sn[0]+n*Sn[3],ry:Sn[1]+r*Sn[3],rz:Sn[2]+i*Sn[3],rRender:Math.max(1e-5,o*H),rSi:o,tempK:s,eps:1,sourceSubIdx:-1,score:o*o*u*u})}En.sort((e,t)=>t.score-e.score)}let Dn=Math.min(ea,En.length);$e=Dn;let On=new ArrayBuffer(ta),kn=new Float32Array(On),An=new Uint32Array(On);kn.set(Ge,0),kn.set(Ke,16),kn[32]=We[0],kn[33]=We[1],kn[34]=We[2],kn[35]=c?.simTimeS||0,kn[36]=.58,kn[37]=.78,kn[38]=.42,kn[39]=te?-1:+!!M,An[40]=Tn.nx>>>0,An[41]=Tn.ny>>>0,An[42]=Tn.nz>>>0,An[43]=Tn.cellCount>>>0,kn[44]=Tn.domainMinM[0],kn[45]=Tn.domainMinM[1],kn[46]=Tn.domainMinM[2],kn[47]=c?y:4,kn[48]=Tn.domainMaxM[0],kn[49]=Tn.domainMaxM[1],kn[50]=Tn.domainMaxM[2],kn[51]=f,kn[52]=m?(m[0]-nt[0])*H:0,kn[53]=m?(m[1]-nt[1])*H:0,kn[54]=m?(m[2]-nt[2])*H:0,kn[55]=m?ln:0,kn[56]=z?Math.round(We[0]):it?0:i.target[0]||0,kn[57]=z||it?0:i.target[1]||0,kn[58]=z?Math.round(We[2]):it?0:i.target[2]||0,kn[59]=Number.isInteger(h)?h:-1;let jn=!!(c&&g&&g.code>0&&Array.isArray(g.pos));kn[60]=jn?(g.pos[0]-nt[0])*H:0,kn[61]=jn?(g.pos[1]-nt[1])*H:0,kn[62]=jn?(g.pos[2]-nt[2])*H:0,kn[63]=jn?g.code:0;for(let e=0;e<12;e+=1)An[64+e]=on[e];kn[76]=Sn[0],kn[77]=Sn[1],kn[78]=Sn[2],kn[79]=Sn[3],kn[80]=fn,kn[81]=pn,kn[82]=hn,kn[83]=gn,kn[84]=vn,kn[85]=yn,kn[86]=bn,kn[87]=xn,kn[88]=Cn[0],kn[89]=Cn[1],kn[90]=Cn[2],kn[91]=Cn[3],kn[92]=Dn,kn[93]=+!!P,kn[94]=0,kn[95]=0;for(let e=0;e<Dn;e+=1){let t=En[e],n=96+e*4,r=128+e*4;kn[n+0]=t.rx,kn[n+1]=t.ry,kn[n+2]=t.rz,kn[n+3]=t.rRender,kn[r+0]=t.tempK,kn[r+1]=t.eps,kn[r+2]=t.rSi,kn[r+3]=t.sourceSubIdx}e.queue.writeBuffer(me,0,On),(!bt||yt?.b!==ot||yt?.s!==ct||yt?.m!==lt)&&(yt={b:ot,s:ct,m:lt},bt=e.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:me}},{binding:1,resource:{buffer:ot}},{binding:2,resource:{buffer:ct}},{binding:3,resource:{buffer:lt}},{binding:4,resource:{buffer:_e}}]}));let Mn=ze?Ue.createView():z?L.colorView:n.getCurrentTexture().createView(),Nn=He.createView(),Pn=e.createCommandEncoder({label:z?`ulg-ws-xr-render`:`ulg-ws-render`}),Fn=e=>{!ze&&ke&&(e.setViewport(ke.x,ke.y,ke.width,ke.height,0,1),e.setScissorRect(ke.x,ke.y,ke.width,ke.height))},In=!ze&&z&&L.preserve?`load`:`clear`,Ln=!!(z&&L.transparentBg),Rn=Pn.beginRenderPass({colorAttachments:[{view:Mn,loadOp:In,storeOp:`store`,clearValue:Ln?{r:0,g:0,b:0,a:0}:te?{r:0,g:0,b:0,a:1}:M?{r:.92,g:.91,b:.88,a:1}:{r:.04,g:.05,b:.07,a:1}}],depthStencilAttachment:{view:Nn,depthClearValue:1,depthLoadOp:In,depthStoreOp:`store`}});if(Fn(Rn),Ln||(Rn.setPipeline(x),Rn.setBindGroup(0,R),Rn.draw(3)),!(typeof c?.getEnvironment==`function`?c.getEnvironment().floorEnabled!==!1:at?.environment?.floorEnabled!==!1)||c&&c.selfGravitatingHydro||(Rn.setPipeline(S),Rn.setBindGroup(0,Te),Rn.draw(6)),Vt.length>0){Rn.setPipeline(C),Rn.setBindGroup(0,bt);for(let e of Vt)Rn.setVertexBuffer(0,e.mesh.vb),Rn.setIndexBuffer(e.mesh.ib,e.mesh.indexFormat||`uint16`),Rn.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}let zn=c?.world;if(zn?.hasMpm&&zn.mpmCapacity>0){let t=new Float32Array(64),n=Ge,r=Ke,i=We;if(Math.abs(Sn[3]-1)>1e-6||Math.hypot(Sn[0],Sn[1],Sn[2])>1e-6){let e=Sn[0],t=Sn[1],a=Sn[2],o=Sn[3];n=new Float32Array(16);for(let r=0;r<4;r+=1)n[0+r]=Ge[0+r]*o,n[4+r]=Ge[4+r]*o,n[8+r]=Ge[8+r]*o,n[12+r]=Ge[0+r]*e+Ge[4+r]*t+Ge[8+r]*a+Ge[12+r];r=zi(n);let s=1/Math.max(1e-20,o);i=[(We[0]-e)*s,(We[1]-t)*s,(We[2]-a)*s]}t.set(n,0),t.set(r,16),t[32]=i[0],t[33]=i[1],t[34]=i[2],t[35]=0,t[36]=0,t[37]=0,t[38]=0,t[39]=+!te;let a=te?[0,0,0]:M?[.34,.44,.58]:[.16,.24,.36],o=te?[0,0,0]:M?[.46,.48,.48]:[.08,.11,.16],c=te?[0,0,0]:M?[.16,.16,.15]:[.04,.05,.06];t[40]=a[0],t[41]=a[1],t[42]=a[2],t[43]=0,t[44]=o[0],t[45]=o[1],t[46]=o[2],t[47]=0,t[48]=c[0],t[49]=c[1],t[50]=c[2],t[51]=0,t[56]=Cn[0],t[57]=Cn[1],t[58]=Cn[2],t[59]=Cn[3],e.queue.writeBuffer(he,0,t);let l=zn.mpmMeltGrid,u=new ArrayBuffer(64),d=new Uint32Array(u,0,4),f=new Float32Array(u,16,12);d[0]=l.nx,d[1]=l.ny,d[2]=l.nz,d[3]=l.voxelCount,f[0]=l.domainMinM[0],f[1]=l.domainMinM[1],f[2]=l.domainMinM[2],f[3]=.52,f[4]=l.domainMaxM[0],f[5]=l.domainMaxM[1],f[6]=l.domainMaxM[2],f[7]=0,f[8]=l.dx,f[9]=l.dy,f[10]=l.dz,f[11]=0,e.queue.writeBuffer(ge,0,u),Ct!==zn&&(Ct=zn,wt=e.createBindGroup({layout:k.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:he}},{binding:1,resource:{buffer:zn.materialBuf}},{binding:2,resource:{buffer:zn.mpmParticlesBuf}},{binding:3,resource:{buffer:zn.mpmMetaBuf}},{binding:4,resource:{buffer:zn.mpmGeomBuf}}]}),Tt=e.createBindGroup({layout:ee.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:he}},{binding:1,resource:{buffer:zn.materialBuf}},{binding:2,resource:{buffer:zn.mpmParticlesBuf}},{binding:3,resource:{buffer:zn.mpmMetaBuf}},{binding:4,resource:{buffer:zn.mpmGeomBuf}}]}),Et=e.createBindGroup({layout:j.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:he}},{binding:1,resource:{buffer:ge}},{binding:2,resource:{buffer:zn.materialBuf}},{binding:3,resource:{buffer:zn.mpmMeltFieldBuf}}]})),Rn.setPipeline(k),Rn.setBindGroup(0,wt),Rn.setVertexBuffer(0,s[0].vb),Rn.setIndexBuffer(s[0].ib,`uint16`),Rn.drawIndexed(s[0].drawCount,zn.mpmCapacity,0,0,0),Rn.setPipeline(ee),Rn.setBindGroup(0,Tt),Rn.setVertexBuffer(0,s[0].vb),Rn.setIndexBuffer(s[0].ib,`uint16`),Rn.drawIndexed(s[0].drawCount,zn.mpmCapacity,0,0,0),Rn.setPipeline(j),Rn.setBindGroup(0,Et),Rn.draw(3)}if(Rn.end(),c&&y<4&&(c.compiled?.bodyCount>0||c.compiled?.continuumParts?.length>0)){let t=c.schroederTreeMetaBuf||we;if(!c.schroederTreeMetaBuf){let t=new ArrayBuffer(pe),n=new Uint32Array(t),r=new Float32Array(t);n[0]=Tn.nx>>>0,n[1]=Tn.ny>>>0,n[2]=Tn.nz>>>0,n[3]=Tn.cellCount>>>0,n[4]=1,n[5]=0,n[6]=0,n[7]=(c?.world?.eosMode||0)>>>0,r[8]=101325,r[9]=300,r[10]=1.177,r[11]=717.5;let i=Math.max(1e-4,Tn.domainMaxM[0]-Tn.domainMinM[0]),a=Math.max(1e-4,Tn.domainMaxM[1]-Tn.domainMinM[1]),o=Math.max(1e-4,Tn.domainMaxM[2]-Tn.domainMinM[2]);r[12]=Tn.domainMinM[0],r[13]=Tn.domainMinM[1],r[14]=Tn.domainMinM[2],r[15]=0,r[16]=Tn.domainMaxM[0],r[17]=Tn.domainMaxM[1],r[18]=Tn.domainMaxM[2],r[19]=Math.min(i/Tn.nx,a/Tn.ny,o/Tn.nz),r[20]=1/i,r[21]=1/a,r[22]=1/o,r[23]=0,r[24]=i/Tn.nx,r[25]=a/Tn.ny,r[26]=o/Tn.nz,r[27]=0,r[28]=1e9,r[29]=1e9,r[30]=1e9,r[31]=0,r[32]=-1e9,r[33]=-1e9,r[34]=-1e9,r[35]=0,e.queue.writeBuffer(we,0,t)}(!St||xt?.f!==c.fluidBuf||xt?.e!==c.emBuf||xt?.n!==c.neutronBuf||xt?.d!==He||xt?.t!==t)&&(xt={f:c.fluidBuf,e:c.emBuf,n:c.neutronBuf,d:He,t},St=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}},{binding:1,resource:{buffer:c.fluidBuf}},{binding:2,resource:{buffer:c.emBuf}},{binding:3,resource:{buffer:c.neutronBuf}},{binding:4,resource:Nn},{binding:5,resource:{buffer:t}}]}));let n=Pn.beginRenderPass({colorAttachments:[{view:Mn,loadOp:`load`,storeOp:`store`}]});Fn(n),n.setPipeline(T),n.setBindGroup(0,St),n.draw(3),n.end()}let Bn=c?.selfGravitatingHydro||null,Vn=Bn?Bn.getResidentBuffer():null,Hn=!!(Bn&&Vn&&Bn.count>0),Un=c?.icfHydro||null,Wn=Un?Un.getResidentBuffer():null,Gn=!!(Un&&Wn&&Un.count>0),Kn=!!(c&&c.tracerCount>0&&c.tracerBuf&&y<4),qn=$t>0||en>0,Jn=rn>0||an>0,Yn=!!(xe&&mt.prepareDraw(xe,Ge,{reversedLogDepth:!1,opacity:.96})),Xn=0;if(E?.enabled&&c){let t=E.mode===`b`||E.mode===`j`?E.mode:`both`,n=t===`b`||t===`both`,r=t===`j`||t===`both`,i=!!(Gn&&typeof Un.getHydroGridBuffer==`function`&&Un.getHydroGridBuffer()),a=i?Un.getHydroGridBuffer():c.emBuf||null,o=!i&&c.schroederTreeMetaBuf?c.schroederTreeMetaBuf:we,s=!!(!i&&c.schroederTreeMetaBuf);if(a&&(n||r)){let t=1,l=1,u=1,d=3,f=0,p=1,m=0,h=0,g=0,_=1,v=1,y=1,b=0,x=0,S=0,C=1;if(i){let e=Un.config,n=Un.gridDim||32,r=Un.boxHalfSim||1.65;t=n,l=n,u=n,d=4,f=2,p=3,m=-r,h=-r,g=-r,_=2*r,v=2*r,y=2*r;let i=Math.max(1e-9,e.radiusM||.0012);b=(e.originM[0]-nt[0])*H,x=(e.originM[1]-nt[1])*H,S=(e.originM[2]-nt[2])*H,C=i*H}else{t=Math.max(1,Tn.nx||24),l=Math.max(1,Tn.ny||18),u=Math.max(1,Tn.nz||24),d=3,f=0,p=1;let e=c.schroederFieldTree?.getSummary?.()||null,n=e&&e.activeLevelCount>=2&&e.outerDomainMinM?e.outerDomainMinM:Tn.domainMinM,r=e&&e.activeLevelCount>=2&&e.outerDomainMaxM?e.outerDomainMaxM:Tn.domainMaxM,i=Math.max(1e-4,Tn.domainMaxM[0]-Tn.domainMinM[0]),a=Math.max(1e-4,Tn.domainMaxM[1]-Tn.domainMinM[1]),o=Math.max(1e-4,Tn.domainMaxM[2]-Tn.domainMinM[2]),s=c.getTelemetry?.()||null,w=c.emFieldBounds&&c.emFieldBounds.valid?c.emFieldBounds:s?.emFieldBoundsMinM&&s?.emFieldBoundsMaxM?{valid:!0,minM:s.emFieldBoundsMinM,maxM:s.emFieldBoundsMaxM}:null;if(w&&w.valid&&w.maxM[0]>w.minM[0]&&w.maxM[1]>w.minM[1]&&w.maxM[2]>w.minM[2]){let e=.5*(w.minM[0]+w.maxM[0]),t=.5*(w.minM[1]+w.maxM[1]),s=.5*(w.minM[2]+w.maxM[2]),c=Math.max(.25*i,.56*(w.maxM[0]-w.minM[0])),l=Math.max(.25*a,.56*(w.maxM[1]-w.minM[1])),u=Math.max(.25*o,.56*(w.maxM[2]-w.minM[2])),d=Math.max(n[0],e-c),f=Math.min(r[0],e+c),p=Math.max(n[1],t-l),b=Math.min(r[1],t+l),x=Math.max(n[2],s-u),S=Math.min(r[2],s+u);m=d,h=p,g=x,_=Math.max(1e-4,f-d),v=Math.max(1e-4,b-p),y=Math.max(1e-4,S-x)}else m=n[0],h=n[1],g=n[2],_=Math.max(1e-5,r[0]-n[0]),v=Math.max(1e-5,r[1]-n[1]),y=Math.max(1e-5,r[2]-n[2]);b=(dt[0]-nt[0])*H,x=(dt[1]-nt[1])*H,S=(dt[2]-nt[2])*H,C=pt*H}let w=Math.min(_,v,y),T=Math.max(_,v,y)*.036,E=w*.028;Qe={valid:!0,minM:[m,h,g],maxM:[m+_,h+v,g+y],spanM:[_,v,y]};let D=!!n|(r?2:0)|(f&3)<<2|(p&3)<<4|(s?64:0),O=new ArrayBuffer(96),k=new Uint32Array(O),A=new Float32Array(O);k[0]=t>>>0,k[1]=l>>>0,k[2]=u>>>0,k[3]=d>>>0,k[4]=fa,k[5]=pa,k[6]=ma,k[7]=D>>>0;let j=typeof performance<`u`?performance.now()*.001:0;A[8]=m,A[9]=h,A[10]=g,A[11]=T,A[12]=_,A[13]=v,A[14]=y,A[15]=j,A[16]=b,A[17]=x,A[18]=S,A[19]=C,A[20]=i?.001:1e-6,A[21]=i?1e4:2,A[22]=M&&!te?1:0,A[23]=E,e.queue.writeBuffer(Ye,0,O),(V!==a||Xe!==o)&&(V=a,Xe=o,Ze=e.createBindGroup({layout:Je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:Ye}},{binding:1,resource:{buffer:a}},{binding:2,resource:{buffer:B}},{binding:3,resource:{buffer:o}}]}));let ee=n&&r?ga:ha,N=Pn.beginComputePass();N.setPipeline(Je),N.setBindGroup(0,Ze),N.dispatchWorkgroups(Math.ceil(ee/64)),N.end(),Xn=ee*_a}}let Zn=!!A;if(Ht.length>0||Hn||Gn||Kn||!c&&m||jn||qn||Xn>0||Zn){let t=Pn.beginRenderPass({colorAttachments:[{view:Mn,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:Nn,depthLoadOp:`load`,depthStoreOp:`store`}});if(Fn(t),Hn){let n=Bn.config,r=Bn.getTelemetry(),i=Bn.astroRegime||n.astroRegime||`stellar-hydro`,a=i===`protoplanetary-disk`?1:i===`galactic-pm`?2:i===`cosmology-treepm`?3:0,o=(Number.isFinite(r?.hydroScaleM)&&r.hydroScaleM>0?r.hydroScaleM:n.hydroScaleM)*H,s=Math.log10(Math.max(1200,Math.min(4e4,r?.photosphereTempK||5778))),c=Number.isFinite(r?.r90Sim)&&r.r90Sim>0?r.r90Sim:7.5,l=Math.max(.016,Math.min(1,c/4.2)),u=Math.max(1e-5,o*.42*l),d=.28,f=1,p=0;if(a===1)u=Math.max(1e-5,o*.2),d=.34,f=r?.snowLineAu||2.7;else if(a===2)u=Math.max(1e-5,o*.34),d=.34;else if(a===3){let e=r?.boxLengthMpc||n.boxLengthMpc||200;u=Math.max(1e-5,e/26*o),d=.42,f=r?.scaleFactorA||.08,p=e*.5}let m=new Float32Array([(n.hydroOriginM[0]-nt[0])*H,(n.hydroOriginM[1]-nt[1])*H,(n.hydroOriginM[2]-nt[2])*H,o,u,d,s,Bn.count,a,f,p,0]);if(e.queue.writeBuffer(oe,0,m),fe!==Vn&&(fe=Vn,de=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}},{binding:1,resource:{buffer:oe}},{binding:2,resource:{buffer:Vn}}]})),t.setPipeline(ae),t.setBindGroup(0,de),t.draw(6,Bn.count),a===1&&typeof Bn.getEmbryoRenderSpheres==`function`){let r=Bn.getEmbryoRenderSpheres(1),i=Math.min(64,Array.isArray(r)?r.length:0);if(i>0){let a=new Float32Array(i*8);for(let e=0;e<i;e+=1){let t=r[e],n=e*8;a[n+0]=t.pos?.[0]||0,a[n+1]=t.pos?.[1]||0,a[n+2]=t.pos?.[2]||0,a[n+3]=t.radius||.16,a[n+4]=t.color0?.[0]??1,a[n+5]=t.color0?.[1]??.8,a[n+6]=t.color0?.[2]??.5,a[n+7]=t.kind??1}e.queue.writeBuffer(ue,0,a);let s=new Float32Array([(n.hydroOriginM[0]-nt[0])*H,(n.hydroOriginM[1]-nt[1])*H,(n.hydroOriginM[2]-nt[2])*H,o,Math.max(1e-5,o*.28),.92,3.76,i,4,1,0,0]);e.queue.writeBuffer(le,0,s),t.setBindGroup(0,Oe),t.draw(6,i)}}}if(Gn){let n=Un.config,r=Un.getTelemetry(),i=Math.max(1e-9,n.radiusM||.0012)*H,a=Number.isFinite(r?.r90Sim)&&r.r90Sim>0?r.r90Sim:.97,o=Math.max(1e-5,i*.19*Math.max(.38,Math.min(1.55,a))),s=new Float32Array([(n.originM[0]-nt[0])*H,(n.originM[1]-nt[1])*H,(n.originM[2]-nt[2])*H,i,o,.032,Math.log10(Math.max(20,r?.coreTempK||20)),Un.count,5,1,0,0]);e.queue.writeBuffer(se,0,s),ce!==Wn&&(ce=Wn,F=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}},{binding:1,resource:{buffer:se}},{binding:2,resource:{buffer:Wn}}]})),t.setPipeline(ae),t.setBindGroup(0,F),t.draw(6,Un.count)}if(Kn&&(re!==c.tracerBuf&&(re=c.tracerBuf,ne=e.createBindGroup({layout:N.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:me}},{binding:1,resource:{buffer:c.tracerBuf}}]})),t.setPipeline(N),t.setBindGroup(0,ne),t.draw(c.tracerCount*6)),Ht.length>0){t.setPipeline(w),t.setBindGroup(0,bt);for(let e of Ht)t.setVertexBuffer(0,e.mesh.vb),t.setIndexBuffer(e.mesh.ib,e.mesh.indexFormat||`uint16`),t.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}!c&&m&&(t.setPipeline(D),t.setBindGroup(0,Ee),t.setVertexBuffer(0,l.vb),t.setIndexBuffer(l.ib,`uint16`),t.drawIndexed(l.drawCount)),jn&&(t.setPipeline(O),t.setBindGroup(0,De),t.setVertexBuffer(0,u.vb),t.setIndexBuffer(u.ib,`uint16`),t.drawIndexed(u.drawCount)),Qt&&en>0&&(t.setPipeline(Me),t.setBindGroup(0,Ie),t.setVertexBuffer(0,Qt),t.draw(en)),Zt&&$t>0&&(t.setPipeline(je),t.setBindGroup(0,Fe),t.setVertexBuffer(0,Zt),t.draw($t)),Xn>0&&(t.setPipeline(je),t.setBindGroup(0,Fe),t.setVertexBuffer(0,B),t.draw(Xn)),Zn&&(Dt||=Pi(e,r),Dt.drawInPass(t,A,{vp:Ge,eye:We,right:qe,up:tt,renderOrigin:nt,renderScale:rt,timeSec:(typeof performance<`u`?performance.now():Date.now())*.001,lightTheme:M})),t.end()}if(Yn||Jn){let e=Pn.beginRenderPass({colorAttachments:[{view:Mn,loadOp:`load`,storeOp:`store`}]});Fn(e),Yn&&mt.recordDraw(e),nn&&an>0&&(e.setPipeline(Pe),e.setBindGroup(0,Re),e.setVertexBuffer(0,nn),e.draw(an)),tn&&rn>0&&(e.setPipeline(Ne),e.setBindGroup(0,Le),e.setVertexBuffer(0,tn),e.draw(rn)),e.end()}if(ze&&st){let t=+!!String(Ae).endsWith(`-srgb`);e.queue.writeBuffer(ft,0,new Float32Array([t,0,0,0]));let n=Pn.beginRenderPass({colorAttachments:[{view:L.colorView,loadOp:L.preserve?`load`:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:+!Ln}}]});ke&&(n.setViewport(ke.x,ke.y,ke.width,ke.height,0,1),n.setScissorRect(ke.x,ke.y,ke.width,ke.height)),n.setPipeline(ht(Ae)),n.setBindGroup(0,st),n.draw(3),n.end()}e.queue.submit([Pn.finish()])}function At(){if(vt)return;vt=!0,bt=null,yt=null,St=null,xt=null,Ct=null,wt=null,Tt=null,Et=null,de=null,fe=null;try{tt?.destroy()}catch{}try{it?.destroy()}catch{}try{ft?.destroy()}catch{}try{mt.dispose()}catch{}try{Dt?.dispose()}catch{}Dt=null,tt=null;let e=new Set;for(let t of[...s,...c.values(),...a.values(),l,u])if(!e.has(t)){e.add(t);try{t.vb.destroy()}catch{}try{t.ib.destroy()}catch{}}c.clear(),a.clear();try{ze?.destroy()}catch{}try{Ve?.destroy()}catch{}try{Ue?.destroy()}catch{}try{Ge?.destroy()}catch{}for(let e of[_e,me,we,he,ge,oe,se,le,ue,I,Se,Ce,Ye,B])try{e.destroy()}catch{}}return{schema:Fi,context:n,format:r,render:kt,getLastBlackbodyLightCount:()=>$e,getLastEmFieldLineBounds:()=>Qe?{valid:Qe.valid,minM:[...Qe.minM],maxM:[...Qe.maxM],spanM:[...Qe.spanM]}:null,dispose:At}}function ba(e,t,n=.08,r=.44){if(!t)return null;let i=[{axis:0,dir:[1,0,0]},{axis:1,dir:[0,1,0]},{axis:2,dir:[0,0,1]}],a=null,o=n,s=Math.max(1e-16,Number(r)||.44),c=.05/.44*s;for(let n of i){let r=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],i=Ri(e.dir,n.dir),l=Ri(e.dir,r),u=Ri(n.dir,r),d=1-i*i;if(d<1e-6)continue;let f=Math.max(0,(i*u-l)/d),p=Math.max(c,Math.min(s,(u-i*l)/d)),m=[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f],h=[t[0]+n.dir[0]*p,t[1]+n.dir[1]*p,t[2]+n.dir[2]*p],g=Math.hypot(m[0]-h[0],m[1]-h[1],m[2]-h[2]);g<o&&(o=g,a=n.axis)}return a}function xa(e,t,n){let r=n===0?[1,0,0]:n===1?[0,1,0]:[0,0,1],i=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],a=Ri(e.dir,r),o=Ri(e.dir,i),s=Ri(r,i),c=1-a*a;return Math.abs(c)<1e-6?0:(s-a*o)/c}function Sa(e,t,n,r){let i=.5*(n[0]+n[2]),a=i*Math.max(.15,Math.min(.92,r||.65)),o=n[1],s=Math.max(1e-18,Math.max(i,o)*1e-4),c=1/0,l=n=>{let r=t[0]*t[0]+t[2]*t[2];if(r<1e-10)return;let i=2*(e[0]*t[0]+e[2]*t[2]),a=e[0]*e[0]+e[2]*e[2]-n*n,l=i*i-4*r*a;if(l<0)return;let u=Math.sqrt(l);for(let n of[(-i-u)/(2*r),(-i+u)/(2*r)])if(n>s&&n<c){let r=e[1]+t[1]*n;Math.abs(r)<=o&&(c=n)}};if(l(i),l(a),Math.abs(t[1])>1e-6)for(let n of[-o,o]){let r=(n-e[1])/t[1];if(r>s&&r<c){let n=e[0]+t[0]*r,o=e[2]+t[2]*r,s=Math.hypot(n,o);s>=a&&s<=i&&(c=r)}}return c}function Ca(e,{pos:t,quat:n,scale:r,shape:i,innerRadiusRatio:a=.65,customMesh:o=null}){let s=We(n||[0,0,0,1]),c=[-s[0],-s[1],-s[2],s[3]],l=mn(c,[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]]),u=mn(c,e.dir),d=r||[.1,.1,.1],f=Math.max(Math.abs(d[0]||0),Math.abs(d[1]||0),Math.abs(d[2]||0),1e-16),p=f>=.015;if(i===`CustomMesh`&&o){let e=Wt(o,l,u,`body`);return e&&Number.isFinite(e.t)?e.t:1/0}if(i===`Tube`)return Sa(l,u,d,a);if(i===`Blade`){let e=Math.cos(-.45),t=Math.sin(-.45);l=[l[0]*e-l[2]*t,l[1],l[0]*t+l[2]*e],u=[u[0]*e-u[2]*t,u[1],u[0]*t+u[2]*e]}if(i===`Sphere`){let e=Math.max(p?.015:1e-16,(d[0]+d[1]+d[2])/3),t=Math.max(1e-18,e*1e-4),n=l[0]*u[0]+l[1]*u[1]+l[2]*u[2],r=l[0]*l[0]+l[1]*l[1]+l[2]*l[2]-e*e,i=n*n-r;if(i<0)return 1/0;let a=Math.sqrt(i),o=-n-a;if(o>t)return o;let s=-n+a;return s>t?s:1/0}let m=i===`Torus`?(()=>{let e=.5*(d[0]+d[2]),t=Math.max(p?.02:1e-16,e*.72),n=Math.max(p?.012:1e-16,Math.min(d[1],e*.28));return[t+n,n,t+n]})():i===`Cylinder`||i===`Cone`||i===`Gear`?[.5*(d[0]+d[2]),d[1],.5*(d[0]+d[2])]:d,h=Math.max(1e-18,f*1e-4),g=Math.max(1e6,f*1e8);for(let e=0;e<3;e+=1)if(Math.abs(u[e])<1e-6){if(Math.abs(l[e])>m[e]){h=1/0;break}}else{let t=(-m[e]-l[e])/u[e],n=(m[e]-l[e])/u[e];if(t>n){let e=t;t=n,n=e}h=Math.max(h,t),g=Math.min(g,n)}return h<=g?h:1/0}function wa(e,t=[]){let n=-1,r=1/0;for(let i=0;i<t.length;i+=1){let a=t[i],o=Ca(e,{pos:a.pos,quat:gt(a.rotDeg),scale:a.scale,shape:a.shape,innerRadiusRatio:a.innerRadiusRatio,customMesh:a.customMesh});o<r&&(r=o,n=i)}return n<0||!Number.isFinite(r)?{index:-1,dist:1/0,point:null}:{index:n,dist:r,point:[e.origin[0]+e.dir[0]*r,e.origin[1]+e.dir[1]*r,e.origin[2]+e.dir[2]*r]}}function Ta(e,t=[]){return wa(e,t).index}function Ea(e,t,{chartScaleM:n=1}={}){if(!e||!t||!Array.isArray(t.pos))return null;let r=Number.isFinite(n)&&n>0?n:1,i=e.localPos||[0,0,0],a=[i[0]*r,i[1]*r,i[2]*r],o=We(t.quat||[0,0,0,1]),s=mn(o,a),c=[t.pos[0]+s[0],t.pos[1]+s[1],t.pos[2]+s[2]],l=We(jt(o,e.localQuat||[0,0,0,1])),u=Array.isArray(e.scaleSi)?[...e.scaleSi]:[(e.scale?.[0]||.1)*r,(e.scale?.[1]||.1)*r,(e.scale?.[2]||.1)*r];return{pos:c,quat:l,scale:u,boundRSi:Math.max(1e-16,Math.hypot(u[0],u[1],u[2])),bodyPos:[t.pos[0],t.pos[1],t.pos[2]],intactFrac:Number.isFinite(t.intactFrac)?t.intactFrac:1}}function Da(e,t,n,r,i=0,a=[]){if(!e)return null;let o=Number.isInteger(e.origPartIndex)?e.origPartIndex:t,s=a[o]||e,c=s?.scale||e.scale||[0x38d7ea4c68000,0x38d7ea4c68000,0x38d7ea4c68000],l=Math.max(1e-16,(c[0]+c[1]+c[2])/3),u=Array.isArray(e.initVel)?e.initVel:[0,0,0],d=Number.isFinite(i)?i:0;if(Array.isArray(n)&&n.length===1&&r){let n=Array.isArray(r.liveCorePosSiM)&&r.liveCorePosSiM.length>=3&&Number.isFinite(r.liveCorePosSiM[0])&&Number.isFinite(r.liveCorePosSiM[1])&&Number.isFinite(r.liveCorePosSiM[2]),i=Array.isArray(r.liveComSiM)&&r.liveComSiM.length>=3&&Number.isFinite(r.liveComSiM[0])&&Number.isFinite(r.liveComSiM[1])&&Number.isFinite(r.liveComSiM[2]);return{pos:n?[...r.liveCorePosSiM]:i?[...r.liveComSiM]:[(r.hydroOriginM?.[0]??e.pos?.[0]??0)+(u[0]||0)*d,(r.hydroOriginM?.[1]??e.pos?.[1]??0)+(u[1]||0)*d,(r.hydroOriginM?.[2]??e.pos?.[2]??0)+(u[2]||0)*d],boundRSi:Number.isFinite(r.liveRadiusM)&&r.liveRadiusM>0?Math.max(1e-16,r.liveRadiusM):l,initRSi:l,partIdx:o,name:s?.name||e.name||`Cloud ${t+1}`}}let f=Array.isArray(r?.liveComSiM)&&Array.isArray(r?.hydroOriginM)?[r.liveComSiM[0]-r.hydroOriginM[0]||0,r.liveComSiM[1]-r.hydroOriginM[1]||0,r.liveComSiM[2]-r.hydroOriginM[2]||0]:[0,0,0],p=Array.isArray(e.pos)?e.pos:[0,0,0];return{pos:[p[0]+f[0]+(u[0]||0)*d,p[1]+f[1]+(u[1]||0)*d,p[2]+f[2]+(u[2]||0)*d],boundRSi:l,initRSi:l,partIdx:o,name:s?.name||e.name||`Cloud ${t+1}`}}function Oa(e,{compiled:t,telemetry:n,parts:r=[],viewportH:i=720,minPickPx:a=22}={}){if(!e||!t)return null;let o=Number.isFinite(t.scaleChart?.chartScaleM)&&t.scaleChart.chartScaleM>0?t.scaleChart.chartScaleM:1,s=Array.isArray(n?.bodies)?n.bodies:[],c=Array.isArray(t.subPrims)?t.subPrims:[],l=Math.tan(.72*.5),u=Math.max(160,Number(i)||720),d=Math.max(4,Number(a)||22),f=u*.5/l,p=null,m=1/0,h=null,g=1/0,_=1/0,v=t=>{let n=t.pos[0]-e.origin[0],r=t.pos[1]-e.origin[1],i=t.pos[2]-e.origin[2],a=n*e.dir[0]+r*e.dir[1]+i*e.dir[2];if(!(a>Math.max(1e-18,t.boundRSi*.15)))return;let o=n-e.dir[0]*a,s=r-e.dir[1]*a,c=i-e.dir[2]*a,l=Math.hypot(o,s,c)/a*f;l<=d&&(l<g-1.5||Math.abs(l-g)<=1.5&&a<_)&&(g=l,_=a,h={...t,dist:a,point:[e.origin[0]+e.dir[0]*a,e.origin[1]+e.dir[1]*a,e.origin[2]+e.dir[2]*a]})};for(let t=0;t<c.length;t+=1){let n=c[t],i=s[n.bodyIdx];if(!i||Number.isFinite(i.intactFrac)&&i.intactFrac<.05)continue;let a=Ea(n,i,{chartScaleM:o});if(!a)continue;let l=Number.isInteger(n.origPartIndex)?n.origPartIndex:n.partIndex,u=r[l]||null,d={kind:`sub`,partIdx:l,bodyIdx:n.bodyIdx,subIdx:t,hydroIdx:-1,pos:a.pos,bodyPos:a.bodyPos,boundRSi:a.boundRSi,name:u?.name||n.partId||`Part ${l+1}`},f=Ca(e,{pos:a.pos,quat:a.quat,scale:a.scale,shape:u?.shape||`Box`,innerRadiusRatio:u?.innerRadiusRatio??n.innerRatio??.65,customMesh:u?.customMesh||null});f<m?(m=f,p={...d,dist:f,point:[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f]}):v(d)}let y=Array.isArray(t.selfGravitatingHydroParts)?t.selfGravitatingHydroParts:[],b=n?.stellarHydro||null,x=Number.isFinite(n?.simTimeS)?n.simTimeS:0;for(let t=0;t<y.length;t+=1){let n=y[t],i=Da(n,t,y,b,x,r);if(!i)continue;let a={kind:`hydro`,partIdx:i.partIdx,bodyIdx:-1,subIdx:c.length+t,hydroIdx:t,pos:i.pos,bodyPos:[...i.pos],boundRSi:i.boundRSi,name:i.name},o=[e.origin[0]-i.pos[0],e.origin[1]-i.pos[1],e.origin[2]-i.pos[2]],s=o[0]*e.dir[0]+o[1]*e.dir[1]+o[2]*e.dir[2],l=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-i.boundRSi*i.boundRSi,u=s*s-l,d=Math.max(1e-18,i.boundRSi*1e-4),f=u>=0?-s-Math.sqrt(u):1/0;f>d&&f<m?(m=f,p={...a,dist:f,point:[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f]}):v(a)}let S=Array.isArray(t.icfHydroParts)?t.icfHydroParts:[],C=n?.icfHydro||null;for(let t=0;t<S.length;t+=1){let n=S[t],i=Number.isInteger(n.origPartIndex)?n.origPartIndex:-1,a=S.length===1&&Array.isArray(C?.liveComSiM)?[...C.liveComSiM]:[...n.pos],o=Math.max(1e-6,S.length===1&&Number.isFinite(C?.liveRadiusM)?C.liveRadiusM:n.boundRSi),s=i>=0?r[i]:null,l={kind:`icf`,partIdx:i,bodyIdx:-1,subIdx:c.length+y.length+t,icfIdx:t,pos:a,bodyPos:[...a],boundRSi:o,name:s?.name||n.name||`ICF Target`},u=[e.origin[0]-a[0],e.origin[1]-a[1],e.origin[2]-a[2]],d=u[0]*e.dir[0]+u[1]*e.dir[1]+u[2]*e.dir[2],f=u[0]*u[0]+u[1]*u[1]+u[2]*u[2]-o*o,h=d*d-f,g=Math.max(1e-18,o*1e-4),_=h>=0?-d-Math.sqrt(h):1/0;_>g&&_<m?(m=_,p={...l,dist:_,point:[e.origin[0]+e.dir[0]*_,e.origin[1]+e.dir[1]*_,e.origin[2]+e.dir[2]*_]}):v(l)}return p||h}function ka(e,t,n,{prevDesiredTarget:r=null,smoothVel:i=null,timeConstantS:a=.085,velTimeConstantS:o=.075,minY:s=null,maxAbsCoord:c=1e26}={}){let l=Math.max(.001,Math.min(.1,Number.isFinite(n)?n:1/60)),u=Math.max(.015,Number(a)||.085),d=Math.max(.015,Number(o)||.075),f=1-Math.exp(-l/u),p=1-Math.exp(-l/d),m=[Number.isFinite(e?.[0])?e[0]:0,Number.isFinite(e?.[1])?e[1]:0,Number.isFinite(e?.[2])?e[2]:0],h=[Number.isFinite(t?.[0])?t[0]:m[0],Number.isFinite(t?.[1])?t[1]:m[1],Number.isFinite(t?.[2])?t[2]:m[2]],g=[Number.isFinite(i?.[0])?i[0]:0,Number.isFinite(i?.[1])?i[1]:0,Number.isFinite(i?.[2])?i[2]:0];if(Array.isArray(r)&&r.length>=3)for(let e=0;e<3;e+=1){let t=(h[e]-r[e])/l;Number.isFinite(t)&&(g[e]+=(t-g[e])*p)}else g[0]*=1-p,g[1]*=1-p,g[2]*=1-p;let _=[0,0,0];for(let e=0;e<3;e+=1){let t=m[e]+g[e]*l,n=t+(h[e]-t)*f;Number.isFinite(n)||(n=h[e]),n=Math.max(-c,Math.min(c,n)),_[e]=n}return s!==null&&Number.isFinite(s)&&(_[1]=Math.max(s,_[1])),{target:_,smoothVel:g}}var Aa=50;function ja(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Ma(e){return e.map(e=>({...e,pos:[...e.pos],rotDeg:[...e.rotDeg],scale:[...e.scale],initVel:[...e.initVel],initAngVel:[...e.initAngVel],magnetizationT:[...e.magnetizationT],customMesh:e.customMesh?dt(e.customMesh):null}))}function Na(e,t){let n=mn(gt(e.rotDeg),t);return[e.pos[0]+n[0],e.pos[1]+n[1],e.pos[2]+n[2]]}function Pa(e,t){let n=gt(e.rotDeg),r=Zt(n);return{ro:mn(r,[t.origin[0]-e.pos[0],t.origin[1]-e.pos[1],t.origin[2]-e.pos[2]]),rd:mn(r,t.dir),q:n,invQ:r}}function Fa({viewportEl:e,getParts:t,setParts:n,getSelectedIdx:r,getMultiSelectedIndices:i,selectPartIndex:a,addCustomMeshPart:o,markAssemblyMutated:s,showToast:c,isBuildMode:l,signal:u}){let d=`body`,f=`move`,p=!1,m=!1,h=.22,g=`bell`,_=!1,v=[],y=null,b=null,x=null,S=null,C=null,w=[],T=[],E=ja(`div`,{id:`wings-ctx-menu`,className:`wings-ctx-menu hidden`,role:`menu`,"aria-label":`Wings3D Context Commands`});e.appendChild(E);let D=ja(`div`,{id:`wings-modal-hud`,className:`wings-modal-hud hidden`,role:`status`}),O=ja(`span`,{className:`wings-modal-label`}),k=ja(`span`,{className:`wings-modal-val`}),A=ja(`input`,{id:`wings-modal-num`,className:`wings-modal-num hidden`,type:`number`,step:`0.01`,"aria-label":`Exact numeric parameter`}),j=ja(`span`,{className:`wings-modal-hint`},`LMB confirm · RMB/Esc cancel · Tab exact`),M=ja(`button`,{className:`btn primary wings-mini-btn`,type:`button`},`Apply`),ee=ja(`button`,{className:`btn wings-mini-btn`,type:`button`},`Cancel`);D.append(O,k,A,M,ee,j),e.appendChild(D);let te=document.getElementById(`wings-toolbar`),N=te?Array.from(te.querySelectorAll(`[data-wings-mode]`)):[],ne=te?Array.from(te.querySelectorAll(`[data-wings-gizmo]`)):[],re=document.getElementById(`btn-wings-wire`),P=document.getElementById(`btn-wings-magnet`),ie=document.getElementById(`btn-wings-tweak`),ae=document.getElementById(`btn-wings-undo`),oe=document.getElementById(`btn-wings-redo`),se=document.getElementById(`btn-wings-actions`),ce=document.getElementById(`btn-wings-convert`),F=document.getElementById(`sel-wings-prim`),le=document.getElementById(`btn-add-wings-prim`),ue=document.getElementById(`wings-sel-status`);if(F){F.replaceChildren();for(let e of wt)F.appendChild(ja(`option`,{value:e},e))}function de(){let e=t(),n=r();return n>=0&&n<e.length?e[n]:null}function fe(e=de(),{silent:t=!1}={}){return e?e.shape===`CustomMesh`&&e.customMesh?e.customMesh:(pe(`Convert ${e.shape} to Editable Mesh`),e.customMesh=vt(e),e.shape=`CustomMesh`,s({refreshInspector:!0,refreshList:!0}),t||c(`Converted ${e.name} to editable Wings3D mesh.`),e.customMesh):null}function pe(e=`Edit`){let n=t();w.push({label:e,parts:Ma(n),selectedIdx:r(),selMode:d,subSelection:[...v]}),w.length>Aa&&w.shift(),T.length=0,_e()}function me(e){n(Ma(e.parts)),d=e.selMode||`body`,v=[...e.subSelection||[]],e.selectedIdx>=0&&e.selectedIdx<e.parts.length&&a(e.selectedIdx,{multi:!1}),s({refreshInspector:!0,refreshList:!0}),_e()}function he(){if(C&&Ce(),w.length===0)return c(`Nothing to undo.`),!1;let e=t();T.push({label:`Redo`,parts:Ma(e),selectedIdx:r(),selMode:d,subSelection:[...v]});let n=w.pop();return me(n),c(`Undo: ${n.label}`),!0}function ge(){if(C&&Ce(),T.length===0)return c(`Nothing to redo.`),!1;let e=t();return w.push({label:`Undo`,parts:Ma(e),selectedIdx:r(),selMode:d,subSelection:[...v]}),me(T.pop()),c(`Redo applied.`),!0}function _e(){te&&te.classList.toggle(`hidden`,!l());for(let e of N){let t=e.dataset.wingsMode===d;e.classList.toggle(`active`,t),e.setAttribute(`aria-pressed`,t?`true`:`false`)}for(let e of ne){let t=e.dataset.wingsGizmo===f;e.classList.toggle(`active`,t),e.setAttribute(`aria-pressed`,t?`true`:`false`)}if(re?.classList.toggle(`active`,p),re?.setAttribute(`aria-pressed`,p?`true`:`false`),P?.classList.toggle(`active`,m),P?.setAttribute(`aria-pressed`,m?`true`:`false`),ie?.classList.toggle(`active`,_),ie?.setAttribute(`aria-pressed`,_?`true`:`false`),ae&&(ae.disabled=w.length===0),oe&&(oe.disabled=T.length===0),ue){let e=de();if(!e)ue.textContent=`No part selected · RMB menu`;else if(e.shape===`CustomMesh`&&e.customMesh){let t=At(e.customMesh),n=d===`body`?1:v.length,r=e.customMesh.virtualMirrorPlane?` · Mirror`:``;ue.textContent=`${d.toUpperCase()} (${n}) · V:${t.V} E:${t.E} F:${t.F} χ:${t.eulerChi}${r}`}else ue.textContent=`${e.shape} · Switch to F/E/V to sculpt`}}function ve(e){if(![`body`,`face`,`edge`,`vertex`].includes(e))return;C&&Se();let t=de();if(e!==`body`&&t){let n=fe(t,{silent:!1});n&&(v=Ge(n,d,e,v))}else e===`body`&&(v=t?[0]:[]);d=e,y=null,_e()}function ye(e){[`move`,`rotate`,`scale`].includes(e)&&(f=e,_e())}function I(){E.classList.add(`hidden`),E.replaceChildren()}function be(){if(!C){D.classList.add(`hidden`);return}D.classList.remove(`hidden`),O.textContent=`${C.label}:`,k.textContent=C.unit===`°`?`${(C.currentVal*180/Math.PI).toFixed(1)}°`:C.unit===`x`?`${(1+C.currentVal).toFixed(3)}x`:`${C.currentVal.toFixed(3)} ${C.unit}`,A.classList.toggle(`hidden`,!C.numericOpen)}function xe(e){if(!C)return;let t=de();if(!t||!t.customMesh){Ce();return}C.currentVal=e;let n=C.applyFn(C.baseMesh,C.baseSel,e);n&&n.mesh&&(t.customMesh=n.mesh,v=n.selection?[...n.selection]:[...C.baseSel],n.mode&&(d=n.mode),s({refreshInspector:!0,refreshList:!1})),be(),_e()}function L({label:e,unit:t=`m`,scalePerPx:n=.0025,initialVal:r=.05,clientX:i=0,clientY:a=0,applyFn:o}){let s=de();if(!s)return;let c=fe(s,{silent:!0});if(!c)return;C&&Se(),I();let l=dt(c),u=[...v];pe(e),C={label:e,unit:t,scalePerPx:n,initialVal:r,currentVal:r,baseMesh:l,baseSel:u,applyFn:o,startX:i,startY:a,numericOpen:!1},xe(r)}function Se(){if(!C)return;let e=C.label;C=null,D.classList.add(`hidden`),s({refreshInspector:!0,refreshList:!0}),_e(),c(`Applied ${e}.`)}function Ce(){if(!C)return;let e=de();e&&(e.customMesh=dt(C.baseMesh),v=[...C.baseSel]),w.length>0&&w.pop(),C=null,D.classList.add(`hidden`),s({refreshInspector:!0,refreshList:!0}),_e(),c(`Cancelled operation.`)}function we(){C&&(C.numericOpen=!0,A.value=C.unit===`°`?(C.currentVal*180/Math.PI).toFixed(2):C.currentVal.toFixed(4),be(),A.focus(),A.select())}M.addEventListener(`click`,()=>Se(),{signal:u}),ee.addEventListener(`click`,()=>Ce(),{signal:u}),A.addEventListener(`input`,()=>{if(!C)return;let e=Number(A.value);Number.isFinite(e)&&xe(C.unit===`°`?e*Math.PI/180:e)},{signal:u}),A.addEventListener(`keydown`,e=>{e.key===`Enter`?(e.preventDefault(),Se()):e.key===`Escape`&&(e.preventDefault(),Ce())},{signal:u});function R(e,t){let n=de();if(!n){c(`Select a part first.`);return}let r=fe(n,{silent:!0});if(!r)return;I(),pe(e);let i=t(r,v);i&&i.mesh?(n.customMesh=i.mesh,i.mode&&(d=i.mode),Array.isArray(i.selection)&&(v=[...i.selection]),s({refreshInspector:!0,refreshList:!0}),_e(),c(i.description||e)):w.pop()}function Te(){return m?{enabled:!0,radius:h,profile:g}:null}function Ee(e,t){let n=de(),r=!!(n&&n.shape===`CustomMesh`&&n.customMesh),i=(n,r,i,a,o)=>[{label:`Normal`,run:()=>L({label:`${n} Normal`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`normal`)})},{label:`X Axis`,run:()=>L({label:`${n} X`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`x`)})},{label:`Y Axis`,run:()=>L({label:`${n} Y`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`y`)})},{label:`Z Axis`,run:()=>L({label:`${n} Z`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`z`)})}],a=()=>[{label:`Move ▸`,sub:i(`Move`,`m`,.0025,.04,e=>(t,n,r)=>qe(t,{mode:d,selection:n,op:`move`,axis:e,amount:r,magnet:Te()}))},{label:`Rotate ▸`,sub:i(`Rotate`,`°`,.012,Math.PI/12,e=>(t,n,r)=>qe(t,{mode:d,selection:n,op:`rotate`,axis:e,amount:r,magnet:Te()}))},{label:`Scale ▸`,sub:[{label:`Uniform`,run:()=>L({label:`Scale Uniform`,unit:`x`,scalePerPx:.005,initialVal:.15,clientX:e,clientY:t,applyFn:(e,t,n)=>qe(e,{mode:d,selection:t,op:`scale`,axis:`uniform`,amount:n,magnet:Te()})})},{label:`Radial (Normal)`,run:()=>L({label:`Scale Radial`,unit:`x`,scalePerPx:.005,initialVal:.15,clientX:e,clientY:t,applyFn:(e,t,n)=>qe(e,{mode:d,selection:t,op:`scale_radial`,axis:`normal`,amount:n,magnet:Te()})})},...i(`Scale`,`x`,.005,.15,e=>(t,n,r)=>qe(t,{mode:d,selection:n,op:`scale`,axis:e,amount:r,magnet:Te()}))]}],s=()=>({label:`Select ▸`,sub:[{label:`Grow (+)`,run:()=>{r&&(v=or(n.customMesh,d,v),_e())}},{label:`Shrink (-)`,run:()=>{r&&(v=kn(n.customMesh,d,v),_e())}},{label:`Invert (Ctrl+I)`,run:()=>{r&&(v=zt(n.customMesh,d,v),_e())}},{label:`Similar`,run:()=>{r&&(v=Et(n.customMesh,d,v),_e())}},{sep:!0},{label:`Convert → Vertices (V)`,run:()=>ve(`vertex`)},{label:`Convert → Edges (E)`,run:()=>ve(`edge`)},{label:`Convert → Faces (F)`,run:()=>ve(`face`)},{label:`Convert → Body (B)`,run:()=>ve(`body`)}]});if(!n||d===`body`){let i=wt.map(e=>({label:e,run:()=>{I(),pe(`Add ${e}`),o(e,hr(e,{sx:.16,sy:.16,sz:.16})),_e()}})),s=[{header:n?`BODY: ${n.name}`:`WORKSHOP SCENE`},{label:`Add Wings3D Primitive ▸`,sub:i}];return n&&(r||s.push({label:`Convert to Editable Mesh`,run:()=>{I(),fe(n),_e()}}),s.push({sep:!0},...a(),{sep:!0},{label:`Smooth (Catmull-Clark) (S)`,run:()=>R(`Catmull-Clark Smooth`,e=>Qt(e,1))},{label:`Hollow / Shell`,run:()=>L({label:`Hollow Thickness`,unit:`m`,scalePerPx:5e-4,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>pt(e,Math.max(.005,n))})},{label:`Flip / Mirror ▸`,sub:[`X`,`Y`,`Z`].map(e=>({label:`Mirror ${e}`,run:()=>R(`Mirror ${e}`,t=>ht(t,e))}))},{label:`Freeze Virtual Mirror`,run:()=>R(`Freeze Virtual Mirror`,e=>Gn(e))},{sep:!0},{label:`Combine Multi-Selected`,run:()=>De()},{label:`Separate Disconnected Shells`,run:()=>Oe()},{label:`Auto-Smooth (45°)`,run:()=>R(`Auto-Smooth`,e=>Ht(e,45))},{label:`Put On Ground`,run:()=>z()},{label:`Center Local Origin`,run:()=>ke()})),s}return d===`face`?[{header:`FACE (${v.length} selected)`},{label:`Extrude (X) ▸`,sub:i(`Extrude`,`m`,.0025,.08,e=>(t,n,r)=>yn(t,n,r,e))},{label:`Extrude Region ▸`,sub:i(`Extrude Region`,`m`,.0025,.08,e=>(t,n,r)=>$t(t,n,r,e))},{label:`Inset (I)`,run:()=>L({label:`Inset`,unit:`frac`,scalePerPx:.003,initialVal:.28,clientX:e,clientY:t,applyFn:(e,t,n)=>fr(e,t,n,!0)})},{label:`Inset Region`,run:()=>L({label:`Inset Region`,unit:`frac`,scalePerPx:.003,initialVal:.25,clientX:e,clientY:t,applyFn:(e,t,n)=>fr(e,t,n,!1)})},{label:`Bevel (K)`,run:()=>L({label:`Face Bevel`,unit:`m`,scalePerPx:.001,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>dn(e,t,n)})},{label:`Intrude (Hollow Shell)`,run:()=>L({label:`Intrude Wall`,unit:`m`,scalePerPx:5e-4,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>an(e,t,Math.max(.005,n))})},{label:`Bridge (2 Faces) (J)`,run:()=>R(`Bridge Faces`,(e,t)=>gn(e,t))},{label:`Bump`,run:()=>L({label:`Bump`,unit:`m`,scalePerPx:.002,initialVal:.05,clientX:e,clientY:t,applyFn:(e,t,n)=>Hn(e,t,n)})},{label:`Lift (Hinge)`,run:()=>L({label:`Lift Angle`,unit:`°`,scalePerPx:.012,initialVal:Math.PI/6,clientX:e,clientY:t,applyFn:(e,t,n)=>lr(e,t,null,n)})},{label:`Flatten ▸`,sub:[`Normal`,`X`,`Y`,`Z`].map(e=>({label:e,run:()=>R(`Flatten ${e}`,(t,n)=>rr(t,n,e.toLowerCase()))}))},{sep:!0},...a(),{sep:!0},{label:`Tessellate ▸`,sub:[{label:`Triangulate`,run:()=>R(`Triangulate`,(e,t)=>V(e,t,`tri`))},{label:`Quadrangulate`,run:()=>R(`Quadrangulate`,(e,t)=>V(e,t,`quad`))}]},{label:`Mirror Across Face`,run:()=>R(`Mirror Face`,(e,t)=>It(e,t))},{label:`Virtual Mirror on Face`,run:()=>R(`Virtual Mirror`,(e,t)=>Mt(e,t[0]??0))},{label:`Dissolve`,run:()=>R(`Face Dissolve`,(e,t)=>xn(e,t))},{label:`Collapse`,run:()=>R(`Face Collapse`,(e,t)=>Fn(e,t))},{sep:!0},s()]:d===`edge`?[{header:`EDGE (${v.length} selected)`},...a(),{sep:!0},{label:`Slide`,run:()=>L({label:`Edge Slide`,unit:`frac`,scalePerPx:.004,initialVal:.2,clientX:e,clientY:t,applyFn:(e,t,n)=>Mn(e,t,n)})},{label:`Bevel (K)`,run:()=>L({label:`Edge Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>pn(e,t,Math.max(.003,n))})},{label:`Cut ▸`,sub:[2,3,4,5,6].map(e=>({label:`Cut into ${e}`,run:()=>R(`Edge Cut (${e})`,(t,n)=>Cn(t,n,e))}))},{label:`Connect (C)`,run:()=>R(`Edge Connect`,(e,t)=>qn(e,t,.5))},{label:`Loop Cut`,run:()=>L({label:`Loop Cut`,unit:`frac`,scalePerPx:.003,initialVal:.5,clientX:e,clientY:t,applyFn:(e,t,n)=>Bn(e,t,n)})},{sep:!0},{label:`Edge Loop (L)`,run:()=>{r&&(v=tt(n.customMesh,v),I(),_e())}},{label:`Edge Ring (G)`,run:()=>{r&&(v=Qe(n.customMesh,v),I(),_e())}},{label:`Circularise`,run:()=>R(`Circularise`,(e,t)=>Qn(e,t,1))},{label:`Turn Diagonal`,run:()=>R(`Edge Turn`,(e,t)=>tr(e,t))},{label:`Hardness / Crease ▸`,sub:[{label:`Mark Hard`,run:()=>R(`Hard Edge`,(e,t)=>cn(e,t,!0))},{label:`Mark Soft`,run:()=>R(`Soft Edge`,(e,t)=>cn(e,t,!1))},{label:`Crease 1.0 (Sharp)`,run:()=>R(`Crease 1.0`,(e,t)=>Xn(e,t,1))},{label:`Crease 0.5 (Semi)`,run:()=>R(`Crease 0.5`,(e,t)=>Xn(e,t,.5))},{label:`Clear Crease`,run:()=>R(`Clear Crease`,(e,t)=>Xn(e,t,0))}]},{label:`Dissolve (Backspace)`,run:()=>R(`Edge Dissolve`,(e,t)=>nn(e,t))},{label:`Collapse`,run:()=>R(`Edge Collapse`,(e,t)=>Ln(e,t))},{sep:!0},s()]:[{header:`VERTEX (${v.length} selected)`},...a(),{sep:!0},{label:`Bevel (K)`,run:()=>L({label:`Vertex Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>En(e,t,Math.max(.003,n))})},{label:`Connect (C)`,run:()=>R(`Vertex Connect`,(e,t)=>bt(e,t))},{label:`Weld Selected`,run:()=>R(`Vertex Weld`,(e,t)=>_t(e,t,1/0))},{label:`Inflate`,run:()=>L({label:`Inflate`,unit:`m`,scalePerPx:.001,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>it(e,t,n)})},{label:`Tighten (Smooth)`,run:()=>L({label:`Tighten`,unit:`frac`,scalePerPx:.004,initialVal:.4,clientX:e,clientY:t,applyFn:(e,t,n)=>ut(e,t,n)})},{label:`Flatten ▸`,sub:[`Normal`,`X`,`Y`,`Z`].map(e=>({label:e,run:()=>R(`Flatten ${e}`,(t,n)=>kt(t,n,e.toLowerCase()))}))},{label:`Dissolve (Backspace)`,run:()=>R(`Vertex Dissolve`,(e,t)=>Ct(e,t))},{sep:!0},s()]}function De(){I();let e=t(),n=i();if(n.length<2){c(`Shift-click 2+ parts in the Parts list to Combine.`);return}pe(`Combine Parts`);let r=e[n[0]],o=Zt(gt(r.rotDeg)),l=[];for(let t of n){let n=e[t],i=vt(n),a=gt(n.rotDeg),s=dt(i);s.verts=s.verts.map(e=>{let t=mn(a,e);return mn(o,[n.pos[0]+t[0]-r.pos[0],n.pos[1]+t[1]-r.pos[1],n.pos[2]+t[2]-r.pos[2]])}),l.push(s)}r.shape=`CustomMesh`,r.customMesh=ot(l).mesh;let u=n.slice(1).sort((e,t)=>t-e);for(let t of u)e.splice(t,1);a(Math.min(n[0],e.length-1),{multi:!1}),s({refreshInspector:!0,refreshList:!0}),c(`Combined ${n.length} parts into one CustomMesh.`)}function Oe(){I();let e=de();if(!e||e.shape!==`CustomMesh`||!e.customMesh){c(`Select a CustomMesh with multiple shells.`);return}let t=Jt(e.customMesh);if(t.meshes.length<=1){c(`Mesh is a single connected shell.`);return}pe(`Separate Shells`),e.customMesh=t.meshes[0];for(let n=1;n<t.meshes.length;n+=1)o(`${e.name} Shell ${n+1}`,t.meshes[n],{material:e.material,isotope:e.isotope,pos:[...e.pos],rotDeg:[...e.rotDeg]});s({refreshInspector:!0,refreshList:!0}),c(`Separated into ${t.meshes.length} shells.`)}function z(){I();let e=de();if(e){if(pe(`Put On Ground`),e.shape===`CustomMesh`&&e.customMesh){let t=gt(e.rotDeg),n=1/0;for(let r of e.customMesh.verts){let i=mn(t,r);e.pos[1]+i[1]<n&&(n=e.pos[1]+i[1])}Number.isFinite(n)&&(e.pos[1]=Math.max(.02,Number((e.pos[1]-n).toFixed(4))))}else{let{deltaY:t}=Xt(vt(e));e.pos[1]=Math.max(.02,Number(t.toFixed(4)))}s({refreshInspector:!0,refreshList:!1}),c(`Placed on ground (y = 0).`)}}function ke(){I();let e=de();if(!e)return;let t=fe(e,{silent:!0});if(!t)return;pe(`Center Origin`);let n=Kt(t),r=mn(gt(e.rotDeg),n.offset);e.customMesh=n.mesh,e.pos=[Number((e.pos[0]+r[0]).toFixed(4)),Math.max(.02,Number((e.pos[1]+r[1]).toFixed(4))),Number((e.pos[2]+r[2]).toFixed(4))],s({refreshInspector:!0,refreshList:!1}),c(`Centered mesh origin to exact COM.`)}function Ae(e,t){e.replaceChildren();for(let n of t){if(n.sep){e.appendChild(ja(`div`,{className:`wings-ctx-sep`,role:`separator`}));continue}if(n.header){e.appendChild(ja(`div`,{className:`wings-ctx-hdr`},n.header));continue}if(Array.isArray(n.sub)){let t=ja(`div`,{className:`wings-ctx-subwrap`}),r=ja(`button`,{className:`wings-ctx-item has-sub`,type:`button`,role:`menuitem`},n.label),i=ja(`div`,{className:`wings-ctx-submenu`});Ae(i,n.sub),r.addEventListener(`click`,e=>{e.stopPropagation(),t.classList.toggle(`open`)},{signal:u}),t.append(r,i),e.appendChild(t)}else{let t=ja(`button`,{className:`wings-ctx-item`,type:`button`,role:`menuitem`},n.label);t.addEventListener(`click`,e=>{e.stopPropagation(),I(),n.run?.()},{signal:u}),e.appendChild(t)}}}function je(t,n){if(!l())return;if(C){Ce();return}Ae(E,Ee(t,n)),E.classList.remove(`hidden`);let r=e.getBoundingClientRect(),i=Math.min(220,r.width-16),a=Math.min(380,r.height-16),o=Math.max(8,Math.min(r.width-i-8,t-r.left)),s=Math.max(8,Math.min(r.height-a-8,n-r.top));E.style.left=`${o}px`,E.style.top=`${s}px`}function Me(e,{shiftKey:t=!1}={}){let n=de();if(!n||d===`body`)return!1;let r=n.shape===`CustomMesh`&&n.customMesh?n.customMesh:null;if(!r)return!1;let{ro:i,rd:a}=Pa(n,e),o=Wt(r,i,a,d,.035);if(!o)return t||(v=[]),_e(),!1;let s=d===`face`?o.faceIdx:d===`edge`?o.edgeKey:o.vertIdx;if(t){let e=v.indexOf(s);e>=0?v.splice(e,1):v.push(s)}else v=[s];return _e(),!0}function Ne(e){if(!l()||d===`body`||C)return y=null,null;let t=de();if(!t||t.shape!==`CustomMesh`||!t.customMesh)return y=null,null;let{ro:n,rd:r}=Pa(t,e);return y=Wt(t.customMesh,n,r,d,.048),y}function Pe(e,t=.16){if(!l()||d===`body`||C||!Array.isArray(e))return y=null,null;let n=de();if(!n||n.shape!==`CustomMesh`||!n.customMesh)return y=null,null;let r=mn(Zt(gt(n.rotDeg)),[e[0]-n.pos[0],e[1]-n.pos[1],e[2]-n.pos[2]]);return y=B(n.customMesh,r,d,t),y}function Fe(e,t=.16,{shiftKey:n=!1}={}){let r=Pe(e,t);if(!r)return!1;let i=d===`face`?r.faceIdx:d===`edge`?r.edgeKey:r.vertIdx;if(n){let e=v.indexOf(i);e>=0?v.splice(e,1):v.push(i)}else v.includes(i)||(v=[i]);return _e(),!0}function Ie(){let e=de();if(!e||e.shape!==`CustomMesh`||!e.customMesh)return null;let t=At(e.customMesh),n=gt(e.rotDeg),r=new Set,i=[0,0,0];if(d===`face`)for(let e of v){let n=t.faces[e];if(!n)continue;for(let e of n)r.add(e);let a=t.faceNormals[e];i[0]+=a[0],i[1]+=a[1],i[2]+=a[2]}else if(d===`edge`)for(let e of v){let n=t.edgeMap.get(e);if(n){if(r.add(n.v0),r.add(n.v1),n.f0>=0){let e=t.faceNormals[n.f0];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}if(n.f1>=0){let e=t.faceNormals[n.f1];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}}}else if(d===`vertex`){for(let e of v)if(!(e<0||e>=t.verts.length)){r.add(e);for(let n of t.vertFaces[e]){let e=t.faceNormals[n];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}}}if(r.size===0)return null;let a=0,o=0,s=0;for(let n of r){let r=Na(e,t.verts[n]);a+=r[0],o+=r[1],s+=r[2]}let c=1/r.size,l=Math.hypot(i[0],i[1],i[2]),u=l>1e-6?[i[0]/l,i[1]/l,i[2]/l]:[0,1,0],f=mn(n,u);return{center:[a*c,o*c,s*c],normal:f,normalLocal:u}}function Le(e,t){if(!C||C.numericOpen)return!1;let n=e-C.startX-(t-C.startY)*.35;return xe(C.initialVal+n*C.scalePerPx),!0}function Re(){if(!l())return null;let e=de();if(!e)return null;let t=e.shape===`CustomMesh`&&e.customMesh?e.customMesh:null;if(!t&&!p)return null;let n=[],r=[],i=(e,t,r,i,a,o)=>{n.push(e[0],e[1],e[2],r,i,a,o,t[0],t[1],t[2],r,i,a,o)},a=(e,t,n,i,a,o,s)=>{r.push(e[0],e[1],e[2],i,a,o,s,t[0],t[1],t[2],i,a,o,s,n[0],n[1],n[2],i,a,o,s)};if(t){let n=At(t),r=n.verts.map(t=>Na(e,t)),o=new Set(t.hardEdges||[]);if(p||d!==`body`)for(let e=0;e<n.edges.length;e+=1){let t=n.edges[e],a=o.has(t.key),s=r[t.v0],c=r[t.v1];a?i(s,c,.28,.85,1,.85):i(s,c,.65,.78,.85,.35)}let s=(t,o,s)=>{if(t<0||t>=n.faces.length)return;let c=mn(gt(e.rotDeg),n.faceNormals[t]),l=.0024,u=n.faces[t],d=ct(n.verts,u);for(let[e,t,n]of d)a([r[e][0]+c[0]*l,r[e][1]+c[1]*l,r[e][2]+c[2]*l],[r[t][0]+c[0]*l,r[t][1]+c[1]*l,r[t][2]+c[2]*l],[r[n][0]+c[0]*l,r[n][1]+c[1]*l,r[n][2]+c[2]*l],o[0],o[1],o[2],o[3]);if(s){let e=.0032;for(let t=0;t<u.length;t+=1){let n=r[u[t]],a=r[u[(t+1)%u.length]];i([n[0]+c[0]*e,n[1]+c[1]*e,n[2]+c[2]*e],[a[0]+c[0]*e,a[1]+c[1]*e,a[2]+c[2]*e],s[0],s[1],s[2],s[3])}}};if(d===`face`){for(let e of v)s(e,[1,.56,.1,.56],[1,.88,.28,1]);y&&y.mode===`face`&&!v.includes(y.faceIdx)&&s(y.faceIdx,[.22,.98,.78,.44],[.45,1,.9,1])}let c=(e,t,n,r=.0022)=>{i(e,t,n[0],n[1],n[2],n[3]);for(let a of[[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r]])i([e[0]+a[0],e[1]+a[1],e[2]+a[2]],[t[0]+a[0],t[1]+a[1],t[2]+a[2]],n[0],n[1],n[2],n[3]*.85)};if(d===`edge`){for(let e of v){let t=n.edgeMap.get(e);t&&c(r[t.v0],r[t.v1],[1,.66,.1,1],.0026)}if(y&&y.mode===`edge`&&!v.includes(y.edgeKey)){let e=n.edgeMap.get(y.edgeKey);e&&c(r[e.v0],r[e.v1],[.25,.98,.8,1],.0022)}}if(d===`vertex`){let e=new Set(v),t=(e,t,n,r=0)=>{let o=[e[0]+t,e[1],e[2]],s=[e[0]-t,e[1],e[2]],c=[e[0],e[1]+t,e[2]],l=[e[0],e[1]-t,e[2]],u=[e[0],e[1],e[2]+t],d=[e[0],e[1],e[2]-t];i(s,o,n[0],n[1],n[2],n[3]),i(l,c,n[0],n[1],n[2],n[3]),i(d,u,n[0],n[1],n[2],n[3]),r>.01&&(a(c,o,u,n[0],n[1],n[2],r),a(c,u,s,n[0],n[1],n[2],r),a(c,s,d,n[0],n[1],n[2],r),a(c,d,o,n[0],n[1],n[2],r),a(l,u,o,n[0],n[1],n[2],r),a(l,s,u,n[0],n[1],n[2],r),a(l,d,s,n[0],n[1],n[2],r),a(l,o,d,n[0],n[1],n[2],r))};for(let n=0;n<r.length;n+=1)e.has(n)?t(r[n],.017,[1,.68,.1,1],.82):y&&y.mode===`vertex`&&y.vertIdx===n?t(r[n],.015,[.24,.98,.8,1],.72):t(r[n],.0085,[.85,.92,1,.72],.32)}if(b&&b.active&&b.startWorld&&b.curWorld){let e=b.startWorld,t=b.curWorld;c(e,t,[1,.88,.22,1],.0024);let n=.016;for(let e=0;e<12;e+=1){let r=e/12*Math.PI*2,a=(e+1)/12*Math.PI*2;i([t[0]+Math.cos(r)*n,t[1]+Math.sin(r)*n,t[2]],[t[0]+Math.cos(a)*n,t[1]+Math.sin(a)*n,t[2]],1,.86,.24,.95)}}if(x&&x.active&&x.originWorld&&x.axisDirWorld){let e=x.originWorld,t=x.axisDirWorld,n=x.color||[.24,.96,1,.95],r=.55;c([e[0]-t[0]*r,e[1]-t[1]*r,e[2]-t[2]*r],[e[0]+t[0]*r,e[1]+t[1]*r,e[2]+t[2]*r],n,.002);let a=Math.abs(t[1])<.9?[0,1,0]:[1,0,0],o=[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],s=Math.hypot(o[0],o[1],o[2])||1,l=[o[0]/s,o[1]/s,o[2]/s],u=[t[1]*l[2]-t[2]*l[1],t[2]*l[0]-t[0]*l[2],t[0]*l[1]-t[1]*l[0]];for(let r=-.4;r<=.401;r+=.05){let a=Math.abs(Math.round(r*10)-r*10)<.05,o=a?.016:.008,s=[e[0]+t[0]*r,e[1]+t[1]*r,e[2]+t[2]*r];i([s[0]-l[0]*o,s[1]-l[1]*o,s[2]-l[2]*o],[s[0]+l[0]*o,s[1]+l[1]*o,s[2]+l[2]*o],n[0],n[1],n[2],a?.92:.55)}let d=Number(x.deltaM)||0,f=[e[0]+t[0]*d,e[1]+t[1]*d,e[2]+t[2]*d],p=.022;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,n=(e+1)/12*Math.PI*2;i([f[0]+(l[0]*Math.cos(t)+u[0]*Math.sin(t))*p,f[1]+(l[1]*Math.cos(t)+u[1]*Math.sin(t))*p,f[2]+(l[2]*Math.cos(t)+u[2]*Math.sin(t))*p],[f[0]+(l[0]*Math.cos(n)+u[0]*Math.sin(n))*p,f[1]+(l[1]*Math.cos(n)+u[1]*Math.sin(n))*p,f[2]+(l[2]*Math.cos(n)+u[2]*Math.sin(n))*p],1,.88,.22,1)}}if(t.virtualMirrorPlane){let{normal:r,d:o}=t.virtualMirrorPlane,s=[r[0]*o,r[1]*o,r[2]*o],l=Math.abs(r[1])<.9?[0,1,0]:[1,0,0],u=[l[1]*r[2]-l[2]*r[1],l[2]*r[0]-l[0]*r[2],l[0]*r[1]-l[1]*r[0]],d=Math.hypot(...u)||1;u[0]/=d,u[1]/=d,u[2]/=d;let f=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]],p=.44,m=(t,n)=>Na(e,[s[0]+u[0]*t+f[0]*n,s[1]+u[1]*t+f[1]*n,s[2]+u[2]*t+f[2]*n]),h=[m(-.44,-.44),m(p,-.44),m(p,p),m(-.44,p)];a(h[0],h[1],h[2],.16,.88,1,.2),a(h[0],h[2],h[3],.16,.88,1,.2);for(let e=0;e<4;e+=1)c(h[e],h[(e+1)%4],[.28,.96,1,.96],.0018);for(let e=1;e<6;e+=1){let t=-.44+e/6*(2*p),n=e===3?.65:.34;i(m(t,-.44),m(t,p),.28,.96,1,n),i(m(-.44,t),m(p,t),.28,.96,1,n)}let g=e=>{let t=e[0]*r[0]+e[1]*r[1]+e[2]*r[2]-o;return[e[0]-2*t*r[0],e[1]-2*t*r[1],e[2]-2*t*r[2]]},_=n.verts.map(t=>Na(e,g(t)));for(let e=0;e<n.edges.length;e+=1){let t=n.edges[e];i(_[t.v0],_[t.v1],.24,.94,.96,.58)}}if(m&&d!==`body`&&h>.01){let t=Ie()?.center||(y?.point?Na(e,y.point):e.pos),n=h,r=g===`spike`?[.78,.42,1,.92]:g===`straight`?[.34,.78,1,.9]:g===`dome`?[.22,.62,1,.95]:[.36,.56,1,.95],a=(e,n,r)=>{for(let a=0;a<28;a+=1){let o=a/28*Math.PI*2,s=(a+1)/28*Math.PI*2,c=r=>{let i=Math.cos(r)*e,a=Math.sin(r)*e;return n===0?[t[0]+i,t[1],t[2]+a]:n===1?[t[0]+i,t[1]+a,t[2]]:[t[0],t[1]+i,t[2]+a]};i(c(o),c(s),r[0],r[1],r[2],r[3])}};a(n,0,r),a(n,1,r),a(n,2,r),a(n*.5,0,[r[0],r[1],r[2],.48])}}if(S&&Array.isArray(S.pos)){let e=S.pos;i(e,[e[0],.004,e[2]],.3,.96,.78,.9);let t=.45;i([e[0]-t,.004,e[2]],[e[0]+t,.004,e[2]],1,.42,.36,.72),i([e[0],.004,e[2]-t],[e[0],.004,e[2]+t],.36,.72,1,.72);let n=.04;for(let t=0;t<16;t+=1){let r=t/16*Math.PI*2,a=(t+1)/16*Math.PI*2;i([e[0]+Math.cos(r)*n,.004,e[2]+Math.sin(r)*n],[e[0]+Math.cos(a)*n,.004,e[2]+Math.sin(a)*n],.3,.98,.8,.95)}}if(f===`rotate`||f===`scale`){let t=e.pos,n=.34,r=[[.96,.32,.32,.85],[.28,.92,.56,.85],[.3,.66,.98,.85]];for(let e=0;e<3;e+=1){let a=r[e];for(let r=0;r<28;r+=1){let o=r/28*Math.PI*2,s=(r+1)/28*Math.PI*2,c=r=>{let i=Math.cos(r)*n,a=Math.sin(r)*n;return e===0?[t[0],t[1]+i,t[2]+a]:e===1?[t[0]+i,t[1],t[2]+a]:[t[0]+i,t[1]+a,t[2]]};(f===`rotate`||r%2==0)&&i(c(o),c(s),a[0],a[1],a[2],a[3])}}}return n.length===0&&r.length===0?null:{lines:new Float32Array(n),tris:new Float32Array(r)}}for(let e of N)e.addEventListener(`click`,()=>ve(e.dataset.wingsMode),{signal:u});for(let e of ne)e.addEventListener(`click`,()=>ye(e.dataset.wingsGizmo),{signal:u});return re?.addEventListener(`click`,()=>{p=!p,_e()},{signal:u}),P?.addEventListener(`click`,()=>{m=!m,_e(),c(m?`Magnet soft-selection ON (r=${h.toFixed(2)}m)`:`Magnet soft-selection OFF`)},{signal:u}),ie?.addEventListener(`click`,()=>{_=!_,_e(),c(_?`Tweak mode ON: drag sub-elements directly.`:`Tweak mode OFF.`)},{signal:u}),ae?.addEventListener(`click`,()=>he(),{signal:u}),oe?.addEventListener(`click`,()=>ge(),{signal:u}),ce?.addEventListener(`click`,()=>{let e=de();if(!e){c(`Select a part first.`);return}fe(e),_e()},{signal:u}),le?.addEventListener(`click`,()=>{let e=F?.value||`Cube`;pe(`Add ${e}`),o(e,hr(e,{sx:.16,sy:.16,sz:.16})),_e()},{signal:u}),se?.addEventListener(`click`,e=>{e.stopPropagation();let t=se.getBoundingClientRect();je(t.left,t.bottom+4)},{signal:u}),document.addEventListener(`pointerdown`,e=>{!E.classList.contains(`hidden`)&&!E.contains(e.target)&&e.target!==se&&I()},{signal:u}),window.addEventListener(`keydown`,t=>{if(!l())return;let n=document.activeElement,r=String(n?.tagName||``).toUpperCase();if(r===`INPUT`||r===`TEXTAREA`||r===`SELECT`||n?.isContentEditable)return;let i=t.key.toLowerCase();if((t.ctrlKey||t.metaKey)&&i===`z`&&!t.shiftKey){t.preventDefault(),he();return}if((t.ctrlKey||t.metaKey)&&(i===`y`||i===`z`&&t.shiftKey)){t.preventDefault(),ge();return}if((t.ctrlKey||t.metaKey)&&i===`i`){t.preventDefault();let e=de();e?.shape===`CustomMesh`&&e.customMesh&&(v=zt(e.customMesh,d,v),_e());return}if(C){if(t.key===`Tab`){t.preventDefault(),we();return}if(t.key===`Enter`){t.preventDefault(),Se();return}if(t.key===`Escape`){t.preventDefault(),Ce();return}}if(t.ctrlKey||t.metaKey||t.altKey)return;if(i===`b`){ve(`body`);return}if(i===`f`){ve(`face`);return}if(i===`e`){ve(`edge`);return}if(i===`v`){ve(`vertex`);return}if(i===`w`){p=!p,_e();return}if(i===`m`){m=!m,_e();return}if(i===`t`){_=!_,_e();return}if(t.key===`Escape`){I(),v=[],_e();return}let a=de();if(!a)return;let o=e.getBoundingClientRect(),s=o.left+o.width*.5,c=o.top+o.height*.5;i===`s`&&d===`body`?R(`Catmull-Clark Smooth`,e=>Qt(e,1)):i===`x`&&d===`face`&&v.length>0?L({label:`Extrude Normal`,unit:`m`,scalePerPx:.0025,initialVal:.08,clientX:s,clientY:c,applyFn:(e,t,n)=>yn(e,t,n,`normal`)}):i===`i`&&d===`face`&&v.length>0?L({label:`Inset`,unit:`frac`,scalePerPx:.003,initialVal:.28,clientX:s,clientY:c,applyFn:(e,t,n)=>fr(e,t,n,!0)}):i===`j`&&d===`face`&&v.length===2?R(`Bridge Faces`,(e,t)=>gn(e,t)):i===`k`&&v.length>0?d===`face`?L({label:`Face Bevel`,unit:`m`,scalePerPx:.001,initialVal:.03,clientX:s,clientY:c,applyFn:(e,t,n)=>dn(e,t,n)}):d===`edge`?L({label:`Edge Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.025,clientX:s,clientY:c,applyFn:(e,t,n)=>pn(e,t,Math.max(.003,n))}):d===`vertex`&&L({label:`Vertex Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.03,clientX:s,clientY:c,applyFn:(e,t,n)=>En(e,t,Math.max(.003,n))}):i===`l`&&d===`edge`&&a.customMesh?(v=tt(a.customMesh,v),_e()):i===`g`&&d===`edge`&&a.customMesh?(v=Qe(a.customMesh,v),_e()):i===`c`&&v.length>0?d===`edge`?R(`Edge Connect`,(e,t)=>qn(e,t,.5)):d===`vertex`&&R(`Vertex Connect`,(e,t)=>bt(e,t)):(t.key===`+`||t.key===`=`)&&a.customMesh?(v=or(a.customMesh,d,v),_e()):t.key===`-`&&a.customMesh?(v=kn(a.customMesh,d,v),_e()):t.key===`Backspace`&&v.length>0&&(t.preventDefault(),d===`edge`?R(`Edge Dissolve`,(e,t)=>nn(e,t)):d===`face`?R(`Face Dissolve`,(e,t)=>xn(e,t)):d===`vertex`&&R(`Vertex Dissolve`,(e,t)=>Ct(e,t)))},{signal:u}),_e(),{getSelectionMode:()=>d,getGizmoMode:()=>f,getSubSelection:()=>[...v],setSubSelection:e=>{v=Array.isArray(e)?[...e]:[],_e()},setSelectionMode:ve,setGizmoMode:ye,isModalActive:()=>!!C,isTweakEnabled:()=>_,isWireframeEnabled:()=>p,setWireframeEnabled:e=>{p=!!e,_e()},isMagnetEnabled:()=>m,getMagnetState:()=>({enabled:m,radius:h,profile:g}),setMagnetState:({enabled:e,radius:t,profile:n}={})=>{e!==void 0&&(m=!!e),Number.isFinite(t)&&(h=Math.max(.06,Math.min(1.2,Number(t)))),n&&[`dome`,`bell`,`straight`,`spike`].includes(n)&&(g=n),_e()},cycleMagnetMode:()=>{let e=[null,`dome`,`bell`,`straight`,`spike`],t=m?g:null,n=e[(e.indexOf(t)+1)%e.length];return n?(m=!0,g=n):m=!1,_e(),{enabled:m,radius:h,profile:g}},getUndoDepth:()=>w.length,getRedoDepth:()=>T.length,pushUndoSnapshot:pe,undo:he,redo:ge,openContextMenu:je,hideContextMenu:I,pickSubElement:Me,pickSubElementByPoint:Fe,updateHoverSubElement:Ne,updateHoverSubElementPoint:Pe,getHoverHit:()=>y,getSubSelectionWorldFrame:Ie,setVrTweakVisual:e=>{b=e||null},setVrModalVisual:e=>{x=e||null},setVrSnapGuides:e=>{S=e||null},handleModalPointerMove:Le,commitModalOp:Se,cancelModalOp:Ce,runImmediateOp:R,startModalOp:L,ensureEditableMesh:fe,buildOverlayGeometry:Re,syncToolbarUi:_e,onPartSelectionChanged:()=>{C&&Ce(),v=[],y=null,_e()},dispose:()=>{I(),E.remove(),D.remove()}}}var Ia=`ulg.workshop.full-law-graph-modal.v1`,La=`http://www.w3.org/2000/svg`;function Ra(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function za(e,t={},n=null){let r=document.createElementNS(La,e);for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Ba({getFullLawGraph:e,getAssemblyParts:t,onOpenChange:n=null,signal:r=null}){let i=!1,a=`em-mhd`,o=-1,s=`all`,c=null,l=0,u=Ra(`div`,{id:`ws-law-modal-backdrop`,className:`ws-law-modal-backdrop hidden`,"aria-hidden":`true`}),d=Ra(`div`,{id:`ws-law-modal`,className:`ws-law-modal hidden`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`ws-law-modal-title`}),f=Ra(`div`,{className:`ws-law-modal-head`}),p=Ra(`div`,{className:`ws-law-modal-title-wrap`}),m=Ra(`h2`,{id:`ws-law-modal-title`,className:`ws-law-modal-title`},`ULG UNIVERSAL LAW GRAPH — ALL 19 LAW FAMILIES`),h=Ra(`div`,{id:`ws-law-modal-sub`,className:`ws-law-modal-sub`},`Whole Assembly · 0/19 Active`);p.append(m,h);let g=Ra(`div`,{className:`ws-law-modal-controls`}),_=Ra(`label`,{className:`ws-law-scope-wrap`});_.appendChild(Ra(`span`,{className:`ws-law-ctrl-lbl`},`Scope`));let v=Ra(`select`,{id:`ws-law-scope-sel`,"aria-label":`Law Graph Entity Scope`});_.appendChild(v);let y=Ra(`div`,{className:`ws-law-filter-group`,role:`group`,"aria-label":`Filter Law Families`}),b=[{id:`all`,label:`All 19`},{id:`active`,label:`Active`},{id:`scene`,label:`Scene`},{id:`dormant`,label:`Dormant`}],x=new Map;for(let e of b){let t=Ra(`button`,{type:`button`,className:`btn ws-law-filter-btn${e.id===`all`?` active`:``}`,"data-law-filter":e.id,"aria-pressed":e.id===`all`?`true`:`false`},e.label);t.addEventListener(`click`,()=>{s=e.id;for(let[e,t]of x.entries()){let n=e===s;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}N({force:!0})},r?{signal:r}:void 0),x.set(e.id,t),y.appendChild(t)}let S=Ra(`button`,{id:`ws-law-modal-close`,className:`btn danger`,type:`button`,"aria-label":`Close Universal Law Graph Window`},`✕ Close`);g.append(_,y,S),f.append(p,g);let C=Ra(`div`,{className:`ws-law-modal-legend`}),w=(e,t)=>{let n=Ra(`span`,{className:`ws-law-legend-item`});n.append(Ra(`i`,{className:`lg-dot ${e}`}),document.createTextNode(t)),C.appendChild(n)};w(`active`,`Active (Executing on GPU)`),w(`wake`,`Dynamic Wake (Runtime Triggered)`),w(`scene`,`Scene Active (Coupled Elsewhere)`),w(`armed`,`Armed (0 Passes Until Trigger)`),w(`dormant`,`Dormant (0 GPU Passes)`);let T=Ra(`span`,{id:`ws-law-scale-note`,className:`ws-law-scale-note`},``);C.appendChild(T);let E=Ra(`div`,{className:`ws-law-modal-body`}),D=Ra(`div`,{className:`ws-law-canvas-pane`}),O=za(`svg`,{id:`ws-full-law-graph-svg`,class:`ws-full-law-graph-svg`,viewBox:`0 0 1160 620`,role:`img`,"aria-label":`Full 19-Family ULG Universal Law Graph DAG`});D.appendChild(O);let k=Ra(`aside`,{className:`ws-law-detail-pane`,"aria-label":`Selected Law Family Details`});E.append(D,k),d.append(f,C,E),document.body.append(u,d);let A=``;function j(){let e=typeof t==`function`&&t()||[],n=e.map((e,t)=>`${t}:${e?.id||``}:${e?.name||``}:${e?.material||``}`).join(`|`);if(n===A&&v.options.length>0){v.value=String(o);return}A=n,o>=e.length&&(o=-1),v.replaceChildren(),v.appendChild(Ra(`option`,{value:`-1`},`Whole Assembly (${e.length} parts)`)),e.forEach((e,t)=>{let n=e.isotope||e.material||``;v.appendChild(Ra(`option`,{value:String(t)},`#${t+1} ${e.name||e.shape} (${n})`))}),v.value=String(o)}v.addEventListener(`change`,()=>{let e=Math.trunc(Number(v.value));o=Number.isInteger(e)&&e>=0?e:-1,N({force:!0})},r?{signal:r}:void 0);function M(e){if(k.replaceChildren(),!e?.nodes?.length)return;let t=e.nodes.find(e=>e.id===a)||null;t||(t=e.nodes.find(e=>e.dynamicWake)||e.nodes.find(e=>e.activeForEntity&&e.tier>=1)||e.nodes[0],a=t.id);let n=Ra(`div`,{className:`ws-law-detail-hdr`});n.appendChild(Ra(`div`,{className:`ws-law-detail-title`},t.label));let r=Ra(`div`,{className:`ws-law-detail-pills`}),i=t.status===`active`?`ACTIVE`:t.status===`scene`?`SCENE`:t.armed?`ARMED`:`DORMANT`,o=t.armed?`armed`:t.status;if(r.appendChild(Ra(`span`,{className:`law-status-pill ${o}`},i)),t.dynamicWake&&r.appendChild(Ra(`span`,{className:`law-status-pill wake`},`⚡ DYNAMIC WAKE`)),n.appendChild(r),k.appendChild(n),k.appendChild(Ra(`div`,{className:`ws-law-detail-tier`},t.tierLabel||`Tier ${t.tier}`)),t.operatorId){let e=Ra(`div`,{className:`ws-law-op-row`});e.append(Ra(`span`,{className:`tel-k`},`Canonical GPU Operator`),Ra(`code`,{className:`ws-law-code`},t.operatorId)),k.appendChild(e)}if(t.equation){let e=Ra(`div`,{className:`ws-law-eq-box`});e.append(Ra(`span`,{className:`tel-k`},`Governing Physical Law`),Ra(`div`,{className:`ws-law-eq`},t.equation)),k.appendChild(e)}if(k.appendChild(Ra(`div`,{className:`ws-law-detail-reason`},t.reason||``)),Array.isArray(t.metrics)&&t.metrics.length>0){let e=Ra(`div`,{className:`law-metrics-grid`});for(let n of t.metrics){let t=Ra(`div`,{className:`law-metric-cell`});t.append(Ra(`span`,{className:`tel-k`},n.k),Ra(`span`,{className:`tel-v`,style:`font-size:10.5px;`},n.v)),e.appendChild(t)}k.appendChild(e)}let s=new Map(e.nodes.map(e=>[e.id,e])),c=(e.edges||[]).filter(e=>e.to===t.id).map(e=>s.get(e.from)).filter(Boolean),l=(e.edges||[]).filter(e=>e.from===t.id).map(e=>s.get(e.to)).filter(Boolean),u=(e,t)=>{if(t.length===0)return;let n=Ra(`div`,{className:`ws-law-links-sec`});n.appendChild(Ra(`div`,{className:`tel-k`},e));let r=Ra(`div`,{className:`ws-law-links-wrap`});for(let e of t){let t=Ra(`button`,{type:`button`,className:`btn ws-law-link-chip ${e.status}`},e.shortLabel||e.label);t.addEventListener(`click`,()=>{a=e.id,N({force:!0})}),r.appendChild(t)}n.appendChild(r),k.appendChild(n)};u(`Upstream Physical Drivers`,c),u(`Downstream Coupled Laws`,l)}function ee(e){return s===`all`?!0:s===`active`?e.status===`active`:s===`scene`?e.status===`active`||e.status===`scene`:s===`dormant`?e.status===`dormant`:!0}function te(e){O.replaceChildren();let t=new Map(e.nodes.map(e=>[e.id,e])),n=za(`defs`),r=(e,t)=>{let r=za(`marker`,{id:e,viewBox:`0 0 10 10`,refX:`8.5`,refY:`5`,markerWidth:`6`,markerHeight:`6`,orient:`auto-start-reverse`});r.appendChild(za(`path`,{d:`M 0 1 L 10 5 L 0 9 z`,class:t})),n.appendChild(r)};r(`ws-lg-arr-active`,`ws-lg-arr active`),r(`ws-lg-arr-scene`,`ws-lg-arr scene`),r(`ws-lg-arr-dormant`,`ws-lg-arr dormant`),O.appendChild(n);let i=za(`g`,{class:`ws-lg-tiers`}),o=Array.isArray(e.tiers)?e.tiers:[];for(let e of o){let t=e.y-48,n=e.tier===4?92:108;i.appendChild(za(`rect`,{class:`ws-lg-tier-band tier-${e.tier}`,x:`10`,y:String(t),width:`1140`,height:String(n),rx:`8`})),i.appendChild(za(`text`,{class:`ws-lg-tier-lbl`,x:`20`,y:String(t+14)},e.label))}O.appendChild(i);let s=za(`g`,{class:`ws-lg-edges`});for(let n of e.edges||[]){let e=t.get(n.from),r=t.get(n.to);if(!e||!r)continue;let i=n.from===a||n.to===a,o=Math.abs(e.y-r.y)<1,c=``;if(o){let t=r.x>=e.x?1:-1,n=e.x+198*.5*t,i=r.x-198*.5*t,a=e.y-14;c=`M ${n} ${e.y} Q ${(n+i)*.5} ${a}, ${i} ${r.y}`}else{let t=r.y>e.y,n=e.x,i=e.y+(t?62*.5:-62*.5),a=r.x,o=r.y+(t?-62*.5:62*.5),s=i+(o-i)*.5;c=`M ${n} ${i} C ${n} ${s}, ${a} ${s}, ${a} ${o}`}let l=`ws-lg-edge${n.active?` active`:n.sceneActive?` scene`:``}${i?` focused`:``}`,u=n.active?`url(#ws-lg-arr-active)`:n.sceneActive?`url(#ws-lg-arr-scene)`:`url(#ws-lg-arr-dormant)`;s.appendChild(za(`path`,{class:l,d:c,"marker-end":u}))}O.appendChild(s);let c=za(`g`,{class:`ws-lg-nodes`});for(let t of e.nodes){let e=!ee(t),n=za(`g`,{class:[`ws-lg-node`,t.status,t.armed?`armed`:``,t.dynamicWake?`wake`:``,t.id===a?`selected`:``,e?`dimmed`:``].filter(Boolean).join(` `),"data-full-law-node-id":t.id,"data-law-status":t.status,"data-law-wake":t.dynamicWake?`1`:`0`,tabindex:`0`,role:`button`,"aria-label":`${t.label}: ${t.status}${t.dynamicWake?` (dynamic wake)`:``}`});n.appendChild(za(`rect`,{class:`ws-lg-node-box`,x:t.x-198*.5,y:t.y-62*.5,width:198,height:62,rx:`8`}));let r=t.dynamicWake?`wake`:t.armed?`armed`:t.status;n.appendChild(za(`circle`,{class:`ws-lg-node-dot ${r}`,cx:t.x-198*.5+12,cy:t.y-62*.5+14,r:`4`})),t.dynamicWake?(n.appendChild(za(`rect`,{class:`ws-lg-wake-pill`,x:t.x+198*.5-48,y:t.y-62*.5+5,width:`42`,height:`14`,rx:`4`})),n.appendChild(za(`text`,{class:`ws-lg-wake-txt`,x:t.x+198*.5-27,y:t.y-62*.5+15},`WAKE`))):t.armed&&n.appendChild(za(`text`,{class:`ws-lg-armed-txt`,x:t.x+198*.5-8,y:t.y-62*.5+15},`ARMED`)),n.appendChild(za(`text`,{class:`ws-lg-node-title`,x:t.x-198*.5+22,y:t.y-62*.5+18},String(t.shortLabel||t.label).slice(0,18))),n.appendChild(za(`text`,{class:`ws-lg-node-sub`,x:t.x-198*.5+10,y:t.y+4},String(t.summary||`Dormant`).slice(0,26))),n.appendChild(za(`text`,{class:`ws-lg-node-op`,x:t.x-198*.5+10,y:t.y+20},String(t.operatorId||``).slice(0,28))),n.addEventListener(`click`,()=>{a=t.id,N({force:!0})}),n.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),a=t.id,N({force:!0}))}),c.appendChild(n)}O.appendChild(c)}function N({force:t=!1,tel:n=null}={}){if(!i&&!t)return c;let r=typeof performance<`u`?performance.now():Date.now();if(!t&&r-l<180)return c;l=r,j();let a=typeof e==`function`?e(o,n):null;if(!a)return null;c=a;let s=a.dynamicWakeCount>0?` · ⚡ ${a.dynamicWakeCount} Dynamic Wake`:``;h.textContent=`${a.entityLabel||`Whole Assembly`} · ${a.activeCount}/${a.totalCount} Active (${a.sceneActiveCount} Scene)${s}`,T.textContent=a.scaleRegimeNote||``;let u=a.nodes.filter(e=>e.status===`active`).length,d=a.nodes.filter(e=>e.status===`active`||e.status===`scene`).length,f=a.nodes.filter(e=>e.status===`dormant`).length;return x.has(`all`)&&(x.get(`all`).textContent=`All (${a.totalCount})`),x.has(`active`)&&(x.get(`active`).textContent=`Active (${u})`),x.has(`scene`)&&(x.get(`scene`).textContent=`Scene (${d})`),x.has(`dormant`)&&(x.get(`dormant`).textContent=`Dormant (${f})`),te(a),M(a),a}function ne(e,{focusNodeId:t=null,partIdx:r=void 0}={}){return i=!!e,r!==void 0&&(o=Number.isInteger(r)&&r>=0?r:-1),t&&(a=String(t)),d.classList.toggle(`hidden`,!i),u.classList.toggle(`hidden`,!i),u.setAttribute(`aria-hidden`,i?`false`:`true`),i&&(N({force:!0}),S.focus?.({preventScroll:!0})),typeof n==`function`&&n(i),i}return S.addEventListener(`click`,()=>ne(!1),r?{signal:r}:void 0),u.addEventListener(`click`,()=>ne(!1),r?{signal:r}:void 0),window.addEventListener(`keydown`,e=>{i&&e.key===`Escape`&&(e.preventDefault(),ne(!1))},r?{signal:r}:void 0),Object.freeze({schema:Ia,isOpen:()=>i,open:(e={})=>ne(!0,e),close:()=>ne(!1),toggle:(e={})=>ne(!i,e),selectNode:e=>{a=String(e),i&&N({force:!0})},setScopePartIdx:e=>{o=Number.isInteger(e)&&e>=0?e:-1,i&&N({force:!0})},refresh:N,getLastGraph:()=>c,dispose(){i=!1;try{d.remove()}catch{}try{u.remove()}catch{}}})}var Va=`ulg.workshop.peercompute-multiplayer.v1`,Ha=`bench:shared-main`,Ua=Object.freeze([`./peercompute-relay.json`,`./relay-config.json`,`./net-config.json`]),G=Object.freeze({bootstrapPeers:Object.freeze([`/dns4/secretworkshop.net/tcp/443/wss/p2p/12D3KooWG27Q2pJ8X8v9wA3xF6x4sM3sW7v8M3W9b4N7Q2pJ8X8v`]),pubsubType:`gossipsub`,gossipsub:Object.freeze({allowPublishToZeroTopicPeers:!0,emitSelf:!1}),webrtc:Object.freeze({iceServers:Object.freeze([Object.freeze({urls:`stun:stun.l.google.com:19302`}),Object.freeze({urls:`stun:stun1.l.google.com:19302`})])})}),Wa=Object.freeze({faultTolerance:1}),K=Object.freeze({tickRateHz:15,maxEventsPerTick:48}),q=Object.freeze([Object.freeze([7.5,0,0]),Object.freeze([-7.5,0,0]),Object.freeze([0,0,7.5]),Object.freeze([0,0,-7.5]),Object.freeze([7.5,0,7.5]),Object.freeze([-7.5,0,7.5]),Object.freeze([7.5,0,-7.5]),Object.freeze([-7.5,0,-7.5])]),J=Object.freeze([Object.freeze([.22,.94,.7]),Object.freeze([.24,.8,.98]),Object.freeze([.98,.72,.18]),Object.freeze([.98,.38,.58]),Object.freeze([.74,.52,.98]),Object.freeze([.44,.96,.36])]);function Ga(e,t,n){return Math.max(t,Math.min(n,e))}function Ka(e){let t=String(e||`medium`).toLowerCase();return t===`ultra`||t===`desktop-high`||t===`high`?3:t===`medium`||t===`mid`||t===`balanced`?2:1}function qa(e){let t=String(e||``),n=2166136261;for(let e=0;e<t.length;e+=1)n^=t.charCodeAt(e),n=Math.imul(n,16777619)>>>0;return n}function Y(e){if(e==null)return null;try{return JSON.parse(JSON.stringify(e))}catch{return null}}async function Ja(e=``){if(typeof globalThis.fetch!=`function`)return G;let t=e?[e,...Ua]:Ua;for(let e of t)try{let t=await globalThis.fetch(e,{cache:`no-cache`});if(!t.ok)continue;let n=await t.json();if(n&&typeof n==`object`)return{...G,...n}}catch{}return G}function Ya(e=[]){let t=[],n=new Set;for(let r of e||[]){let e=String(r||``).trim();!e||n.has(e)||(n.add(e),t.push(e))}return t}function Xa(e,t,n,r){if(typeof globalThis.WebSocket!=`function`||!e)return null;let i=null,a=!1,o=!1,s=[];return(()=>{if(!a)try{i=new globalThis.WebSocket(e),i.addEventListener(`open`,()=>{o=!0;try{i.send(JSON.stringify({type:`join`,roomId:t,peerId:n}))}catch{}for(;s.length>0&&o;)try{i.send(s.shift())}catch{break}}),i.addEventListener(`message`,e=>{try{let t=typeof e.data==`string`?JSON.parse(e.data):null;t&&r(t)}catch{}}),i.addEventListener(`close`,()=>{o=!1}),i.addEventListener(`error`,()=>{o=!1})}catch{}})(),{send(e){if(a)return!1;let t=JSON.stringify(e);if(o&&i&&i.readyState===1)try{return i.send(t),!0}catch{return!1}return s.length<32&&s.push(t),!1},isOpen:()=>o,close(){a=!0,o=!1;try{i?.close?.()}catch{}i=null}}}function Za({peerId:c=null,callsign:l=null,colorRgb:u=null,hardwareCaps:d=null,testBus:f=null,enableNodeKernel:p=!0,onRemoteAssemblySync:m=null,onRemoteBenchUpdated:h=null,onRemoteSimControl:g=null,onRemoteBenchLiveState:_=null,onComputeTaskRequest:v=null,onStateChange:y=null}={}){let b=c||`ws-${Math.random().toString(36).slice(2,8)}`,x=qa(b),S=String(l||`Maker-${b.slice(-4).toUpperCase()}`).slice(0,24),C=Array.isArray(u)&&u.length===3?[Ga(Number(u[0])||.22,0,1),Ga(Number(u[1])||.94,0,1),Ga(Number(u[2])||.7,0,1)]:[...J[x%J.length]],w=new r(null,{enablePersistence:!1,disableBroadcast:!0}),T=new n,E=new i({enableGPU:!1,maxWorkers:2}),D=new e({name:`ulg-workshop-compute-pool:${b}`,defaultLeaseMs:18e3,maxEntries:256}),O=new t({name:`ulg-workshop-benches:${b}`,defaultTtlMs:3e4,maxTiles:32}),k=d?{...d}:{hasWebGpu:!!(globalThis.navigator!==void 0&&globalThis.navigator?.gpu),cores:Math.max(1,Number(globalThis.navigator===void 0?4:globalThis.navigator?.hardwareConcurrency)||4),maxStorageMB:128,tier:`medium`,adapterName:`Local WebGPU`};if(!d&&typeof s==`function`)try{let e=s();if(e&&typeof e==`object`){let t=typeof o==`function`?o(e):null;k={hasWebGpu:!!(e.webgpu?.available??k.hasWebGpu),cores:Math.max(1,Number(e.hardwareConcurrency)||k.cores),maxStorageMB:Math.max(32,Math.round((Number(e.webgpu?.limits?.maxStorageBufferBindingSize)||128*1024*1024)/(1024*1024))),tier:String(t?.tier||t||(k.hasWebGpu?`high`:`low`)),adapterName:String(e.webgpu?.adapterInfo?.description||e.webgpu?.adapterInfo?.architecture||k.adapterName)}}}catch{}let A=``,j=``,M=!1,ee=0,te=null,N=null,ne=null,re=null,P=null,ie=null,ae=null,oe=[],se=!1,ce=0,F=`offline`,le=null,ue=null,de=`shared`,fe=Ha,pe=!1,me=!0,he=0,ge=1,_e=1,ve=1,ye=1,I=new Map,be=new Map,xe=new Map,L=new Map,Se=0,Ce=0,we=0,R=0,Te=0,Ee=0,De=0,Oe=0;be.set(Ha,{benchId:Ha,kind:`shared`,ownerPeerId:null,ownerCallsign:`Shared Space`,colorRgb:[.34,.94,.72],origin:[0,0,0],halfExtentM:2.6,editableByAll:!0,revision:0,updatedAtMs:Date.now(),assembly:null,liveBodyPoses:null,simSummary:null,computeOwnerPeerId:b});let z=()=>{if(typeof y==`function`)try{y(Qe())}catch{}};function ke(e){return`bench:peer-${String(e||b)}`}function Ae(e,t=ye){let n=new Set;for(let t of be.values())t.kind===`personal`&&t.ownerPeerId!==e&&Number.isInteger(t.slotIndex)&&n.add(t.slotIndex);let r=qa(e)%q.length;for(let e=0;e<q.length;e+=1){let t=(r+e)%q.length;if(!n.has(t)){r=t;break}}let i=q[r],a=Math.max(1e-6,Number(t)||1);return{slotIndex:r,origin:[i[0]*a,i[1]*a,i[2]*a],halfExtentM:2.2*a}}function je(e,t,n={},r=!1){let i=xe.get(e);if(i&&i.peerId===t){let t=O.renewTile(i,{ttlMs:3e4});if(t?.ok&&t.lease)return xe.set(e,t.lease),t.lease}if(i&&r&&i.peerId!==t){try{O.releaseTile(i,{reason:`handover`})}catch{}xe.delete(e)}let a=O.acquireTile({tileId:e,peerId:String(t),ttlMs:3e4,metadata:n});return a?.ok&&a.lease?(xe.set(e,a.lease),a.lease):i||null}function Me(e,{reliable:t=!0}={}){if(!M||!A)return!1;let n={...e,from:b,roomId:A,sentAtMs:Date.now()},r=!1;if(f)try{f.publish(A,b,n),r=!0}catch{}if(te)try{te.postMessage(n),r=!0}catch{}if(N)try{N.send(n)&&(r=!0)}catch{}if(P)try{P.queueEvent?.(n,{reliable:!!t}),r=!0}catch{}return r&&(Se+=1),r}function Ne(e,t){if(!e||!e.benchId)return null;let n=be.get(e.benchId),r=Number(e.revision)||0;if(n&&r>0&&n.revision>r)return n;let i={benchId:String(e.benchId),kind:e.kind===`personal`?`personal`:`shared`,slotIndex:Number.isInteger(e.slotIndex)?e.slotIndex:n?.slotIndex??null,ownerPeerId:e.ownerPeerId??n?.ownerPeerId??(e.kind===`personal`?t:null),ownerCallsign:e.ownerCallsign||n?.ownerCallsign||(e.kind===`personal`?t:`Shared Space`),colorRgb:Array.isArray(e.colorRgb)?[...e.colorRgb]:n?.colorRgb||[.34,.94,.72],origin:Array.isArray(e.origin)&&e.origin.length>=3?[...e.origin]:n?.origin||[0,0,0],halfExtentM:Number.isFinite(Number(e.halfExtentM))?Number(e.halfExtentM):n?.halfExtentM||2.2,editableByAll:typeof e.editableByAll==`boolean`?e.editableByAll:n?.editableByAll??e.kind!==`personal`,revision:Math.max(r,n?.revision||0),updatedAtMs:Date.now(),assembly:e.assembly===void 0?n?.assembly||null:Y(e.assembly),liveBodyPoses:e.liveBodyPoses===void 0?n?.liveBodyPoses||null:e.liveBodyPoses,simSummary:e.simSummary===void 0?n?.simSummary||null:e.simSummary,computeOwnerPeerId:e.computeOwnerPeerId||n?.computeOwnerPeerId||t||b};be.set(i.benchId,i);try{w.write(`bench:${i.benchId}`,{benchId:i.benchId,revision:i.revision,ownerPeerId:i.ownerPeerId,computeOwnerPeerId:i.computeOwnerPeerId,partCount:i.assembly?.parts?.length||0,updatedAtMs:i.updatedAtMs})}catch{}return i.computeOwnerPeerId&&je(`compute:${i.benchId}`,i.computeOwnerPeerId,{benchId:i.benchId,kind:i.kind},!0),i}function Pe(e){if(!(!e||e===b)){I.delete(e);try{O.evictPeer(e,{reason:`peer-departed`})}catch{}for(let[t,n]of xe.entries())n?.peerId===e&&xe.delete(t);for(let[t,n]of L.entries())n.targetPeerId===e&&(clearTimeout(n.timer),L.delete(t),Ee+=1,n.reject(Error(`Peer ${e} departed during compute task ${t}`)));for(let t of be.values())t.computeOwnerPeerId===e&&(t.computeOwnerPeerId=b,je(`compute:${t.benchId}`,b,{benchId:t.benchId,failover:!0},!0),Ee+=1);z()}}async function Fe(e){let t=String(e.taskId||``),n=String(e.taskType||``);if(!t||!n||e.targetPeerId&&e.targetPeerId!==b)return;if(!me){Me({type:`compute-task-result`,taskId:t,ok:!1,error:`peer-compute-pool-disabled`,workerPeerId:b,epoch:e.epoch});return}let r=Date.now();he+=1,z();try{let i=null;if(typeof v==`function`)i=await v({taskId:t,taskType:n,payload:e.payload,fromPeerId:e.from,epoch:e.epoch});else throw Error(`No workshop compute handler registered for ${n}`);Te+=1,Me({type:`compute-task-result`,taskId:t,ok:!0,result:i,workerPeerId:b,workerCallsign:S,workerTier:k.tier,durationMs:Math.max(0,Date.now()-r),epoch:e.epoch})}catch(n){Me({type:`compute-task-result`,taskId:t,ok:!1,error:String(n?.message||n),workerPeerId:b,durationMs:Math.max(0,Date.now()-r),epoch:e.epoch})}finally{he=Math.max(0,he-1),z()}}function Ie(e){if(!e||typeof e!=`object`||e.from===b||ae&&e.from===ae||A&&e.roomId&&e.roomId!==A)return;Ce+=1;let t=Date.now();if(e.type===`peer-presence`&&e.from){let n=I.get(e.from)||{};I.set(e.from,{...n,peerId:e.from,callsign:String(e.callsign||n.callsign||e.from).slice(0,24),colorRgb:Array.isArray(e.colorRgb)&&e.colorRgb.length===3?[...e.colorRgb]:n.colorRgb||[.3,.85,1],workMode:e.workMode===`personal`?`personal`:`shared`,activeBenchId:String(e.activeBenchId||`bench:shared-main`),selectedPartIds:Array.isArray(e.selectedPartIds)?e.selectedPartIds.slice(0,32):n.selectedPartIds||[],selectedIdx:Number.isInteger(e.selectedIdx)?e.selectedIdx:-1,cursorWorld:Array.isArray(e.cursorWorld)?[...e.cursorWorld]:n.cursorWorld||null,cameraTarget:Array.isArray(e.cameraTarget)?[...e.cameraTarget]:n.cameraTarget||null,mode:e.mode===`simulate`?`simulate`:`build`,simPlaying:!!e.simPlaying,caps:e.caps&&typeof e.caps==`object`?{...e.caps}:n.caps||{hasWebGpu:!0,cores:4,tier:`medium`},computePoolEnabled:typeof e.computePoolEnabled==`boolean`?e.computePoolEnabled:!0,activeJobs:Math.max(0,Number(e.activeJobs)||0),lastSeenMs:t}),e.benchSummary&&e.benchSummary.benchId&&Ne(e.benchSummary,e.from),z();return}if(e.type===`sync-request`&&e.from){Re();for(let e of be.values())e.assembly&&(e.ownerPeerId===b||e.kind===`shared`&&e.revision>0)&&Me({type:`bench-assembly-sync`,bench:{benchId:e.benchId,kind:e.kind,slotIndex:e.slotIndex,ownerPeerId:e.ownerPeerId,ownerCallsign:e.ownerCallsign,colorRgb:e.colorRgb,origin:e.origin,halfExtentM:e.halfExtentM,editableByAll:e.editableByAll,revision:e.revision,computeOwnerPeerId:e.computeOwnerPeerId,assembly:e.assembly},reason:`sync-response`});return}if(e.type===`bench-assembly-sync`&&e.bench&&e.bench.benchId){let t=Ne(e.bench,e.from);t&&(t.benchId===fe&&t.assembly&&typeof m==`function`&&m(Y(t.assembly),{benchId:t.benchId,fromPeerId:e.from,revision:t.revision,reason:e.reason||`edit`}),typeof h==`function`&&h(t,e.from)),z();return}if(e.type===`bench-live-state`&&e.benchId){let n=be.get(e.benchId);if(n){n.liveBodyPoses=Array.isArray(e.bodyPoses)?e.bodyPoses:n.liveBodyPoses,n.simSummary=e.telemetrySummary||n.simSummary,n.updatedAtMs=t;try{w.write(`live:${e.benchId}`,{stepIndex:e.stepIndex||0,simTimeS:e.simTimeS||0,computePeerId:e.from})}catch{}}typeof _==`function`&&_({benchId:e.benchId,fromPeerId:e.from,stepIndex:e.stepIndex||0,simTimeS:e.simTimeS||0,bodyPoses:e.bodyPoses||[],telemetrySummary:e.telemetrySummary||null});return}if(e.type===`sim-control`&&e.benchId){e.benchId===fe&&typeof g==`function`&&g({benchId:e.benchId,fromPeerId:e.from,mode:e.mode,simPlaying:e.simPlaying,simDtSec:e.simDtSec,reset:!!e.reset}),z();return}if(e.type===`bench-compute-claim`&&e.benchId&&e.computeOwnerPeerId){let t=be.get(e.benchId);t&&(t.computeOwnerPeerId=String(e.computeOwnerPeerId),je(`compute:${t.benchId}`,t.computeOwnerPeerId,{benchId:t.benchId},!0)),z();return}if(e.type===`compute-task-request`){Fe(e);return}if(e.type===`compute-task-result`&&e.taskId){let t=L.get(e.taskId);if(!t)return;clearTimeout(t.timer),L.delete(e.taskId);let n=Math.max(0,Date.now()-t.startMs);if(e.ok){we+=1,De+=n,Oe+=1;try{D.complete?.(t.reservationKey,t.leaseId,{status:`done`,workerPeerId:e.workerPeerId})}catch{}try{w.write(`compute:${e.taskId}`,{ok:!0,workerPeerId:e.workerPeerId,durationMs:e.durationMs||n,rttMs:n})}catch{}t.resolve({ok:!0,remote:!0,executedBy:`remote-peer`,workerPeerId:e.workerPeerId||e.from,workerCallsign:e.workerCallsign||e.from,workerTier:e.workerTier||`medium`,durationMs:e.durationMs||n,rttMs:n,result:e.result})}else{try{D.release?.(t.reservationKey,t.leaseId,{reason:e.error||`remote-error`})}catch{}t.reject(Error(e.error||`Remote compute worker failed`))}z();return}(e.type===`peer-leave`||e.type===`peer-disconnect`)&&(e.from||e.peerId)&&Pe(e.from||e.peerId)}let Le={selectedPartIds:[],selectedIdx:-1,cursorWorld:null,cameraTarget:[0,.5,0],mode:`build`,simPlaying:!1};function Re(e=null){if(e&&typeof e==`object`&&(Le={...Le,...e}),!M)return!1;let t=be.get(fe);return Me({type:`peer-presence`,callsign:S,colorRgb:C,workMode:de,activeBenchId:fe,selectedPartIds:Le.selectedPartIds,selectedIdx:Le.selectedIdx,cursorWorld:Le.cursorWorld,cameraTarget:Le.cameraTarget,mode:Le.mode,simPlaying:Le.simPlaying,caps:k,computePoolEnabled:me,activeJobs:he,benchSummary:t?{benchId:t.benchId,kind:t.kind,slotIndex:t.slotIndex,ownerPeerId:t.ownerPeerId,ownerCallsign:t.ownerCallsign,colorRgb:t.colorRgb,origin:t.origin,halfExtentM:t.halfExtentM,editableByAll:t.editableByAll,revision:t.revision,computeOwnerPeerId:t.computeOwnerPeerId}:null},{reliable:!1})}async function ze(e,t,n=``){if(!p||f||globalThis.window===void 0||typeof globalThis.WebSocket!=`function`){F=f?`loopback-bus`:`local-broadcast`,z();return}F=`connecting`,le=null,z();try{let r=await Ja(n);if(e!==ee||!M)return;let i=Ya(r.bootstrapPeers||[]);oe=i.map(e=>{let t=String(e).match(/\/p2p\/([^/]+)$/);return t?t[1]:null}).filter(Boolean);let o=new a({bootstrapPeers:i,enablePersistence:!1,gameId:`ulg-workshop`,roomId:t,maxConnections:12,transportManager:Wa,...r.pubsubType?{pubsubType:String(r.pubsubType).trim().toLowerCase()}:{pubsubType:`gossipsub`},...r.gossipsub&&typeof r.gossipsub==`object`?{gossipsub:{...r.gossipsub}}:{},...r.webrtc&&typeof r.webrtc==`object`?{webrtc:{...r.webrtc}}:{}});if(await o.initialize(),e!==ee||!M){try{await o.stop()}catch{}return}if(await o.start(),e!==ee||!M){try{await o.stop()}catch{}return}let s=o.getNetworkManager(),c=s?.getLibp2pNode?.()||null;re=o,P=s,ie=c,ae=o.getStatus?.()?.network?.peerId||null,s.configureScheduler?.(K),s.addEventHandler?.((t,n)=>{if(e!==ee||!M)return;let r=n?.header?.peerId||t;if(!r||r===ae)return;let i=Array.isArray(n?.payload)?n.payload:[];for(let e of i){let t=e?.payload;!t||typeof t!=`object`||Ie({...t,from:t.from||r})}});let l=()=>{if(!ie)return;let e=ie.getConnections?.()||[],t=Array.isArray(e)?e:Array.from(e.values?.()||[]).flat(),n=!1,r=new Set;for(let e of t){let t=e?.remotePeer?.toString?.()||``;t&&(oe.includes(t)?n=!0:r.add(t))}se=n,ce=r.size,F=ce>0?`p2p-mesh`:se?`relay-online`:`local-broadcast`,z()};c&&(c.addEventListener(`connection:open`,l),c.addEventListener(`connection:close`,l)),l()}catch(e){le=String(e?.message||e),F=`local-broadcast`,z()}}function Be(e,t={}){let n=e&&typeof e==`object`?e:t||{},r=e&&typeof e==`object`?n.roomId:e,{relayUrl:i=``,callsign:a=null,colorRgb:o=null,initialMode:s=null,initialAssembly:c=null}=n;Ve();let l=String(r||`ulg-workshop-public`).trim().slice(0,48)||`ulg-workshop-public`;a&&(S=String(a).trim().slice(0,24)||S),Array.isArray(o)&&o.length===3&&(C=[...o]),A=l,j=String(i||``).trim(),M=!0;let u=++ee;if(f)ne=f.subscribe(l,b,e=>Ie(e)),F=`loopback-bus`;else if(typeof globalThis.BroadcastChannel==`function`)try{te=new globalThis.BroadcastChannel(`ulg-workshop-mp:${l}`),te.onmessage=e=>Ie(e.data)}catch{}if(j&&/^wss?:\/\//i.test(j)&&(N=Xa(j,l,b,e=>Ie(e))),s===`personal`)He(c);else{de=`shared`,fe=Ha;let e=be.get(Ha);e&&c&&(e.assembly=Y(c)),je(`compute:${Ha}`,b,{benchId:Ha,kind:`shared`})}return ze(u,l,/^https?:\/\//i.test(j)?j:``),Re(),Me({type:`sync-request`}),typeof globalThis.setInterval==`function`&&(ue=globalThis.setInterval(()=>{if(!M)return;let e=Date.now();for(let[t,n]of I.entries())e-(n.lastSeenMs||0)>18e3&&Pe(t);for(let[e,t]of xe.entries())if(t?.peerId===b)try{let n=O.renewTile(t,{ttlMs:3e4});n?.ok&&n.lease&&xe.set(e,n.lease)}catch{}Re()},2500),typeof ue?.unref==`function`&&ue.unref()),z(),Qe()}function Ve(){if(M&&Me({type:`peer-leave`,peerId:b}),ee+=1,M=!1,F=`offline`,se=!1,ce=0,ue&&=(clearInterval(ue),null),ne){try{ne()}catch{}ne=null}if(te){try{te.close()}catch{}te=null}if(N){try{N.close()}catch{}N=null}if(re){let e=re;re=null,P=null,ie=null,ae=null;try{e.stop?.()}catch{}}for(let[e,t]of L.entries())clearTimeout(t.timer),t.reject(Error(`Left room during task ${e}`));L.clear();try{O.evictPeer(b,{reason:`self-leave`})}catch{}xe.clear(),I.clear(),z()}function He(e=null){let t=ke(b),n=be.get(t);if(n)e&&(n.assembly=Y(e),n.revision=Math.max(n.revision+1,_e++));else{let r=Ae(b,ye);n={benchId:t,kind:`personal`,slotIndex:r.slotIndex,ownerPeerId:b,ownerCallsign:S,colorRgb:[...C],origin:r.origin,halfExtentM:r.halfExtentM,editableByAll:pe,revision:_e++,updatedAtMs:Date.now(),assembly:e?Y(e):null,liveBodyPoses:null,simSummary:null,computeOwnerPeerId:b},be.set(t,n)}return de=`personal`,fe=t,je(`zone:${t}`,b,{benchId:t,kind:`personal`,origin:n.origin},!0),je(`compute:${t}`,n.computeOwnerPeerId||b,{benchId:t,kind:`personal`},!0),M&&(Me({type:`bench-assembly-sync`,bench:n,reason:`claim-personal-bench`}),Re()),z(),n}function Ue(e,{currentAssembly:t=null}={}){let n=be.get(e);return n?n.kind===`personal`&&n.ownerPeerId!==b&&!n.editableByAll?{ok:!1,reason:`bench-solo-locked`,bench:n}:(de=n.kind===`personal`&&n.ownerPeerId===b?`personal`:`shared`,fe=n.benchId,!n.assembly&&t&&(n.assembly=Y(t)),M&&Re(),z(),{ok:!0,bench:n}):null}function We(){return de=`shared`,fe=Ha,M&&Re(),z(),be.get(Ha)}function Ge(e){pe=!!e;let t=be.get(ke(b));t&&(t.editableByAll=pe,t.revision=Math.max(t.revision+1,_e++),M&&Me({type:`bench-assembly-sync`,bench:t,reason:`collab-policy`})),z()}function Ke(e,{reason:t=`edit`,benchId:n=fe}={}){ve+=1;let r=be.get(n)||be.get(`bench:shared-main`);if(!r||r.kind===`personal`&&r.ownerPeerId!==b&&!r.editableByAll)return null;r.assembly=Y(e),r.revision=Math.max((r.revision||0)+1,_e++),r.updatedAtMs=Date.now();try{w.write(`bench:${r.benchId}`,{benchId:r.benchId,revision:r.revision,partCount:r.assembly?.parts?.length||0,updatedAtMs:r.updatedAtMs})}catch{}return M&&Me({type:`bench-assembly-sync`,bench:{benchId:r.benchId,kind:r.kind,slotIndex:r.slotIndex,ownerPeerId:r.ownerPeerId,ownerCallsign:r.ownerCallsign,colorRgb:r.colorRgb,origin:r.origin,halfExtentM:r.halfExtentM,editableByAll:r.editableByAll,revision:r.revision,computeOwnerPeerId:r.computeOwnerPeerId,assembly:r.assembly},reason:t}),z(),r}function qe({mode:e,simPlaying:t,simDtSec:n,reset:r=!1,benchId:i=fe}={}){return M?Me({type:`sim-control`,benchId:i,mode:e,simPlaying:t,simDtSec:n,reset:!!r}):!1}function Je({benchId:e=fe,stepIndex:t=0,simTimeS:n=0,bodyPoses:r=[],telemetrySummary:i=null}={}){let a=be.get(e);return a&&(a.liveBodyPoses=r,a.simSummary=i,a.updatedAtMs=Date.now()),M?Me({type:`bench-live-state`,benchId:e,stepIndex:t,simTimeS:n,bodyPoses:r,telemetrySummary:i},{reliable:!1}):!1}function Ye(){let e=[];for(let t of I.values())t.computePoolEnabled&&e.push(t);return e.sort((e,t)=>{let n=!!t.caps?.hasWebGpu-+!!e.caps?.hasWebGpu;if(n!==0)return n;let r=Ka(t.caps?.tier)-Ka(e.caps?.tier);if(r!==0)return r;let i=(e.activeJobs||0)-(t.activeJobs||0);return i===0?(t.caps?.cores||1)-(e.caps?.cores||1):i}),e}function B(e=fe){let t=be.get(e);if(!t)return null;let n=Ye(),r=n[0]?n[0].peerId:b;return t.computeOwnerPeerId=r,je(`compute:${t.benchId}`,r,{benchId:t.benchId,delegated:r!==b},!0),M&&Me({type:`bench-compute-claim`,benchId:t.benchId,computeOwnerPeerId:r}),z(),{benchId:t.benchId,computeOwnerPeerId:r,isRemote:r!==b,workerCallsign:r===b?S:I.get(r)?.callsign||r}}async function V(e,t,{preferredWorkerIndex:n=0,timeoutMs:r=15e3,localExecutor:i=null,epoch:a=ve,allowRemote:o=!0}={}){let s=`pc-task-${b.slice(-4)}-${ge++}-${Date.now().toString(36).slice(-3)}`,c=`task:${e}:${s}`,l=M&&me&&o?Ye():[];if(l.length>0){let o=l[Math.abs(n)%l.length],u=D.tryClaim?.(c,o.peerId,{leaseMs:Math.max(5e3,r),metadata:{taskId:s,taskType:e,epoch:a}}),d=u?.leaseId||u?.entry?.leaseId||s;try{let n=await new Promise((n,i)=>{let l=setTimeout(()=>{L.delete(s),Ee+=1;try{D.release?.(c,d,{reason:`timeout`})}catch{}i(Error(`Remote PeerCompute task ${s} timed out after ${r} ms`))},r);typeof l?.unref==`function`&&l.unref(),L.set(s,{resolve:n,reject:i,timer:l,startMs:Date.now(),targetPeerId:o.peerId,reservationKey:c,leaseId:d}),o.activeJobs=(o.activeJobs||0)+1,Me({type:`compute-task-request`,taskId:s,taskType:e,payload:t,targetPeerId:o.peerId,epoch:a})});return o.activeJobs=Math.max(0,(o.activeJobs||1)-1),n}catch(e){if(o.activeJobs=Math.max(0,(o.activeJobs||1)-1),typeof i!=`function`)throw e}}if(typeof i!=`function`)throw Error(`No pooled peer or local executor available for ${e}`);let u=Date.now();he+=1,z();try{let e=await i(t);return R+=1,{ok:!0,remote:!1,executedBy:`local-gpu`,workerPeerId:b,workerCallsign:S,workerTier:k.tier,durationMs:Math.max(0,Date.now()-u),rttMs:0,result:e}}finally{he=Math.max(0,he-1),z()}}async function Xe(e=[],{taskType:t=`eshkol-distill-sample`,localExecutor:n,timeoutMs:r=25e3,epoch:i=ve}={}){let a=M&&me?Ye():[],o=Array(e.length),s=a.length+1;if(a.length===0){for(let a=0;a<e.length;a+=1)o[a]=await V(t,e[a],{localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!1});return o}let c=[],l=[];for(let u=0;u<e.length;u+=1){let d=u%s;d<a.length?c.push(V(t,e[u],{preferredWorkerIndex:d,localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!0}).then(e=>{o[u]=e})):l.push(u)}let u=(async()=>{for(let a of l)o[a]=await V(t,e[a],{localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!1})})();return await Promise.all([...c,u]),o}function Ze(e=null){if(!M&&be.size<=1)return null;let t=[],n=(e,n,r,i,a,o,s,c,l,u)=>{t.push(e,n,r,s,c,l,u,i,a,o,s,c,l,u)},r=(e,t,r,i,a,o,s,c,l,u)=>{let d=e-i,f=e+i,p=t-a,m=t+a,h=r-o,g=r+o;n(d,p,h,f,p,h,s,c,l,u),n(f,p,h,f,p,g,s,c,l,u),n(f,p,g,d,p,g,s,c,l,u),n(d,p,g,d,p,h,s,c,l,u),n(d,m,h,f,m,h,s,c,l,u),n(f,m,h,f,m,g,s,c,l,u),n(f,m,g,d,m,g,s,c,l,u),n(d,m,g,d,m,h,s,c,l,u),n(d,p,h,d,m,h,s,c,l,u),n(f,p,h,f,m,h,s,c,l,u),n(f,p,g,f,m,g,s,c,l,u),n(d,p,g,d,m,g,s,c,l,u)};for(let e of be.values()){let t=e.benchId===fe,[i,a,o]=e.origin||[0,0,0],s=Math.max(.25,Number(e.halfExtentM)||2.2),[c,l,u]=e.colorRgb||[.34,.94,.72],d=t?.92:.68,f=a+.012;n(i-s,f,o-s,i+s,f,o-s,c,l,u,d),n(i+s,f,o-s,i+s,f,o+s,c,l,u,d),n(i+s,f,o+s,i-s,f,o+s,c,l,u,d),n(i-s,f,o+s,i-s,f,o-s,c,l,u,d);let p=s*.14;for(let e of[-s,s])for(let t of[-s,s])n(i+e,f,o+t,i+e,f+p,o+t,c,l,u,d);if(e.benchId!==fe&&e.assembly&&Array.isArray(e.assembly.parts)){let t=e.assembly.parts,n=Array.isArray(e.liveBodyPoses)?e.liveBodyPoses:null;for(let e=0;e<t.length&&e<64;e+=1){let s=t[e];if(!s||!Array.isArray(s.pos)||!Array.isArray(s.scale))continue;let d=n&&n[e]&&Array.isArray(n[e].pos)?n[e].pos:s.pos;r(i+(Number(d[0])||0),a+(Number(d[1])||0),o+(Number(d[2])||0),Math.max(.01,Math.abs(s.scale[0]||.1)),Math.max(.01,Math.abs(s.scale[1]||.1)),Math.max(.01,Math.abs(s.scale[2]||.1)),c,l,u,.78)}}}for(let t of I.values()){let[i,a,o]=t.colorRgb||[.24,.8,.98],s=be.get(t.activeBenchId)?.origin||[0,0,0];if(Array.isArray(t.cursorWorld)&&t.cursorWorld.length>=3){let e=t.cursorWorld[0],r=t.cursorWorld[1],s=t.cursorWorld[2],c=.08*Math.max(1e-4,ye);n(e-c,r,s,e+c,r,s,i,a,o,.96),n(e,r-c,s,e,r+c,s,i,a,o,.96),n(e,r,s-c,e,r,s+c,i,a,o,.96)}if(t.activeBenchId===fe&&e&&Array.isArray(e.parts)&&t.selectedPartIds?.length>0){let n=new Set(t.selectedPartIds);for(let t of e.parts)!n.has(t.id)||!Array.isArray(t.pos)||!Array.isArray(t.scale)||r(s[0]+t.pos[0],s[1]+t.pos[1],s[2]+t.pos[2],Math.abs(t.scale[0]||.1)*1.06,Math.abs(t.scale[1]||.1)*1.06,Math.abs(t.scale[2]||.1)*1.06,i,a,o,.95)}}return t.length>0?new Float32Array(t):null}function Qe(){let e=Array.from(I.values()).map(e=>({...e})),t=Array.from(be.values()).map(e=>({benchId:e.benchId,kind:e.kind,ownerPeerId:e.ownerPeerId,ownerCallsign:e.ownerCallsign,colorRgb:[...e.colorRgb],origin:[...e.origin],halfExtentM:e.halfExtentM,editableByAll:e.editableByAll,revision:e.revision,partCount:e.assembly?.parts?.length||0,computeOwnerPeerId:e.computeOwnerPeerId,hasLiveSim:!!(e.liveBodyPoses&&e.liveBodyPoses.length>0),simSummary:e.simSummary})),n=e.filter(e=>e.computePoolEnabled),r=(me?k.cores:0)+n.reduce((e,t)=>e+(Number(t.caps?.cores)||1),0),i=f?`PeerCompute Loopback Bus`:F===`p2p-mesh`?`PeerCompute WebRTC P2P (${ce} direct)`:F===`relay-online`?`PeerCompute Relay + BroadcastChannel`:N?.isOpen?.()?`Custom WS Relay + BroadcastChannel`:`BroadcastChannel (Local Multi-Tab)`;return{schema:Va,connected:M,roomId:A,relayUrl:j,selfId:b,callsign:S,colorRgb:[...C],selfCaps:{...k},workMode:de,activeBenchId:fe,personalBenchEditableByAll:pe,computePoolEnabled:me,poolWorkerCount:+!!me+n.length,remotePoolWorkerCount:n.length,totalPoolCores:r,activeLeaseCount:xe.size,remoteJobsCompleted:we,localJobsCompleted:R,jobsExecutedForPeers:Te,failovers:Ee,avgRttMs:Oe>0?De/Oe:0,messagesSent:Se,messagesReceived:Ce,peerCount:e.length,peers:e,benches:t,pcStatus:F,pcError:le,transportKind:i,hasOfficialPeerComputeCore:!!(w&&E&&T&&D&&O)}}return Object.freeze({schema:Va,selfId:b,stateManager:w,computeManager:E,gpuHub:T,reservationLedger:D,benchLeaseBroker:O,getStatus:Qe,getBenches:()=>Array.from(be.values()),getBench:e=>be.get(e)||null,getActiveBench:()=>be.get(fe)||be.get(`bench:shared-main`),getRemotePeers:()=>Array.from(I.values()),setIdentity({callsign:e,colorRgb:t}={}){e&&(S=String(e).trim().slice(0,24)||S),Array.isArray(t)&&t.length===3&&(C=[...t]);let n=be.get(ke(b));n&&(n.ownerCallsign=S,n.colorRgb=[...C]),M&&Re(),z()},setWorkingScaleM(e){ye=Math.max(1e-6,Number(e)||1)},setComputePoolEnabled(e){return me=!!e,M&&Re(),z(),me},joinRoom:Be,leaveRoom:Ve,claimPersonalBench:He,switchToBench:Ue,switchToSharedBench:We,setPersonalBenchCollab:Ge,publishPresence:Re,publishAssemblyEdit:Ke,publishSimControl:qe,publishBenchLiveState:Je,delegateBenchComputeToStrongestPeer:B,dispatchPooledTask:V,executePooledSweep:Xe,buildPeer3dOverlayGeometry:Ze,dispose(){Ve();try{E.shutdown?.()}catch{}}})}var Qa=`ulg.workshop.multiplayer-ui.v1`,$a=Object.freeze([Object.freeze({name:`Emerald`,hex:`#38f0b2`,rgb:[.22,.94,.7]}),Object.freeze({name:`Cyan`,hex:`#3dccfa`,rgb:[.24,.8,.98]}),Object.freeze({name:`Amber`,hex:`#fab82e`,rgb:[.98,.72,.18]}),Object.freeze({name:`Rose`,hex:`#fa6194`,rgb:[.98,.38,.58]}),Object.freeze({name:`Violet`,hex:`#bd85fa`,rgb:[.74,.52,.98]}),Object.freeze({name:`Lime`,hex:`#70f55c`,rgb:[.44,.96,.36]})]);function X(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function eo(e){if(!Array.isArray(e)||e.length<3)return`#38f0b2`;let t=e=>Math.max(0,Math.min(255,Math.round(Number(e)*255))).toString(16).padStart(2,`0`);return`#${t(e[0])}${t(e[1])}${t(e[2])}`}function to({mp:e,getCurrentAssembly:t,onJoinRoom:n,onLeaveRoom:r,onSwitchSharedBench:i,onClaimPersonalBench:a,onSwitchToBench:o,onCopyBenchToLocal:s,onWarpToOrigin:c,onTogglePersonalCollab:l,onToggleComputePool:u,onDelegateStrongestPeer:d,onDistillEshkolPooled:f,onCopyInviteUrl:p,onOpenChange:m=null,signal:h=null}){let g=!1,_=h?{signal:h}:void 0,v=X(`div`,{id:`ws-mp-modal-backdrop`,className:`ws-mp-modal-backdrop hidden`,"aria-hidden":`true`}),y=X(`div`,{id:`ws-mp-modal`,className:`ws-mp-modal hidden`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`ws-mp-modal-title`}),b=X(`div`,{className:`ws-mp-modal-head`}),x=X(`div`,{className:`ws-mp-title-wrap`});x.append(X(`h2`,{id:`ws-mp-modal-title`,className:`ws-mp-modal-title`},`PEERCOMPUTE MULTIPLAYER WORKBENCH & COMPUTE POOL`),X(`div`,{id:`ws-mp-status-sub`,className:`ws-mp-status-sub`},`Offline · Ready to join a PeerCompute room`));let S=X(`button`,{id:`ws-mp-close`,className:`btn danger`,type:`button`,"aria-label":`Close Multiplayer Window`},`✕ Close`);b.append(x,S);let C=X(`div`,{className:`ws-mp-modal-body`}),w=X(`div`,{className:`ws-mp-col`}),T=X(`section`,{className:`ws-mp-card`});T.appendChild(X(`h3`,{},`1. Room Connection & Identity`));let E=X(`div`,{className:`grid-2`}),D=X(`div`,{className:`field-row`});D.append(X(`label`,{for:`inp-mp-room`},`Room ID`),X(`input`,{id:`inp-mp-room`,type:`text`,value:`ulg-workshop-lab`,placeholder:`room-name`,"aria-label":`Multiplayer Room ID`}));let O=X(`div`,{className:`field-row`});O.append(X(`label`,{for:`inp-mp-callsign`},`Callsign`),X(`input`,{id:`inp-mp-callsign`,type:`text`,value:e.getStatus().callsign,placeholder:`Maker-1`,"aria-label":`Peer Callsign`})),E.append(D,O);let k=X(`div`,{className:`field-row`});k.append(X(`label`,{for:`inp-mp-relay`},`Optional WS Relay URL (blank = Local Tabs + PeerCompute P2P)`),X(`input`,{id:`inp-mp-relay`,type:`text`,value:``,placeholder:`wss://relay.example/ws (optional)`,"aria-label":`Optional WebSocket Relay URL`}));let A=X(`div`,{className:`ws-mp-swatches`,role:`group`,"aria-label":`Peer Color`});A.appendChild(X(`span`,{className:`note-muted`},`Color:`));let j=[];for(let t of $a){let n=X(`button`,{type:`button`,className:`ws-mp-swatch`,title:t.name,"aria-label":`Peer color ${t.name}`,style:`background:${t.hex};`});n.addEventListener(`click`,()=>{e.setIdentity({colorRgb:t.rgb}),ke()},_),j.push({btn:n,rgb:t.rgb}),A.appendChild(n)}let M=X(`div`,{className:`grid-3`}),ee=X(`button`,{id:`btn-mp-join`,className:`btn primary`,type:`button`},`Join Room`),te=X(`button`,{id:`btn-mp-leave`,className:`btn danger`,type:`button`,disabled:`true`},`Leave`),N=X(`button`,{id:`btn-mp-copy-invite`,className:`btn cyan`,type:`button`},`Copy Invite`);M.append(ee,te,N);let ne=X(`div`,{id:`ws-mp-transport`,className:`ws-mp-mono-note`},`Transport: Idle (PeerCompute Core ready)`);T.append(E,k,A,M,ne);let re=X(`section`,{className:`ws-mp-card`});re.appendChild(X(`h3`,{},`2. Workbench Space Mode`));let P=X(`div`,{className:`note-muted`},`Collaborate live on the shared main assembly OR claim your own non-overlapping spatial workbench zone in the shared 3D space.`),ie=X(`div`,{className:`grid-2`}),ae=X(`button`,{id:`btn-mp-mode-shared`,className:`btn primary active`,type:`button`,"aria-pressed":`true`},`🤝 Shared Main Bench`),oe=X(`button`,{id:`btn-mp-mode-personal`,className:`btn cyan`,type:`button`,"aria-pressed":`false`},`🛠 Claim Personal Bench`);ie.append(ae,oe);let se=X(`label`,{className:`ws-mp-toggle-row`}),ce=X(`input`,{id:`chk-mp-personal-collab`,type:`checkbox`});se.append(ce,X(`span`,{},`Allow other peers to edit my personal bench (unchecked = Solo Lock)`));let F=X(`div`,{id:`ws-mp-active-bench`,className:`ws-mp-mono-note`},`Active Bench: bench:shared-main · Origin (0, 0, 0) m`);re.append(P,ie,se,F);let le=X(`section`,{className:`ws-mp-card`});le.appendChild(X(`h3`,{},`3. PeerCompute Resource Pool (GPU / CPU)`));let ue=X(`label`,{className:`ws-mp-toggle-row`}),de=X(`input`,{id:`chk-mp-pool-enable`,type:`checkbox`,checked:`checked`});ue.append(de,X(`span`,{},`Share my WebGPU / CPU compute with room peers (CAS-sharded sweeps & simulation offload)`));let fe=X(`div`,{id:`ws-mp-pool-stats`,className:`ws-mp-stats-grid`}),pe={};for(let[e,t]of[[`workers`,`Pool Workers`],[`cores`,`Total Cores`],[`leases`,`Tile Leases`],[`remoteJobs`,`Remote Jobs`],[`localJobs`,`Local Jobs`],[`peerJobs`,`Served Peers`],[`failovers`,`Failovers`],[`rtt`,`Mesh RTT`]]){let n=X(`div`,{className:`tel-box`});n.appendChild(X(`span`,{className:`tel-k`},t));let r=X(`span`,{className:`tel-v`,id:`ws-mp-stat-${e}`},`0`);n.appendChild(r),pe[e]=r,fe.appendChild(n)}let me=X(`div`,{className:`grid-2`}),he=X(`button`,{id:`btn-mp-delegate-sim`,className:`btn cyan`,type:`button`},`⚡ Delegate Sim to Strongest Peer`),ge=X(`button`,{id:`btn-mp-pooled-distill`,className:`btn primary`,type:`button`},`⚛ Run Pooled Eshkol Sweep`);me.append(he,ge);let _e=X(`div`,{id:`ws-mp-self-caps`,className:`ws-mp-mono-note`},``);le.append(ue,fe,me,_e),w.append(T,re,le);let ve=X(`div`,{className:`ws-mp-col`}),ye=X(`section`,{className:`ws-mp-card ws-mp-card-grow`}),I=X(`h3`,{}),be=X(`span`,{},`Connected Peers`),xe=X(`span`,{id:`ws-mp-peers-badge`,className:`badge`},`1 online`);I.append(be,xe);let L=X(`div`,{id:`ws-mp-peers-list`,className:`ws-mp-roster-list`});ye.append(I,L);let Se=X(`section`,{className:`ws-mp-card ws-mp-card-grow`}),Ce=X(`h3`,{}),we=X(`span`,{},`3D Spatial Workbenches in Room`),R=X(`span`,{id:`ws-mp-benches-badge`,className:`badge`},`1 bench`);Ce.append(we,R);let Te=X(`div`,{id:`ws-mp-benches-list`,className:`ws-mp-roster-list`});Se.append(Ce,Te),ve.append(ye,Se),C.append(w,ve),y.append(b,C),document.body.append(v,y);let Ee=y.querySelector(`#inp-mp-room`),De=y.querySelector(`#inp-mp-callsign`),Oe=y.querySelector(`#inp-mp-relay`),z=y.querySelector(`#ws-mp-status-sub`);De?.addEventListener(`change`,()=>{e.setIdentity({callsign:De.value}),ke()},_),ee.addEventListener(`click`,async()=>{e.setIdentity({callsign:De?.value||void 0});let t=String(Ee?.value||`ulg-workshop-lab`).trim()||`ulg-workshop-lab`,r=String(Oe?.value||``).trim();typeof n==`function`&&await n({roomId:t,relayUrl:r}),ke()},_),te.addEventListener(`click`,()=>{typeof r==`function`&&r(),ke()},_),N.addEventListener(`click`,()=>{let t=String(Ee?.value||e.getStatus().roomId||`ulg-workshop-lab`).trim(),n=String(Oe?.value||e.getStatus().relayUrl||``).trim();typeof p==`function`&&p({roomId:t,relayUrl:n})},_),ae.addEventListener(`click`,()=>{typeof i==`function`&&i(),ke()},_),oe.addEventListener(`click`,()=>{typeof a==`function`&&a(),ke()},_),ce.addEventListener(`change`,()=>{typeof l==`function`&&l(!!ce.checked),ke()},_),de.addEventListener(`change`,()=>{typeof u==`function`&&u(!!de.checked),ke()},_),he.addEventListener(`click`,()=>{typeof d==`function`&&d(),ke()},_),ge.addEventListener(`click`,()=>{typeof f==`function`&&f()},_),Te.addEventListener(`click`,t=>{let n=t.target?.closest?.(`[data-bench-act]`);if(!n||!Te.contains(n))return;let r=n.getAttribute(`data-bench-act`),i=n.getAttribute(`data-bench-id`),a=e.getBench(i);a&&(r===`warp`&&typeof c==`function`?c(a.origin,a.benchId):r===`switch`&&typeof o==`function`?(o(i),ke()):r===`copy`&&typeof s==`function`&&(s(i),ke()))},_);function ke(){let n=e.getStatus();z&&(z.textContent=n.connected?`Connected · Room "${n.roomId}" · ${n.peerCount+1} peers · ${n.poolWorkerCount} compute worker${n.poolWorkerCount===1?``:`s`}`:`Offline · Join a room to collaborate & pool PeerCompute GPU/CPU resources`),Ee&&document.activeElement!==Ee&&n.roomId&&(Ee.value=n.roomId),De&&document.activeElement!==De&&(De.value=n.callsign),Oe&&document.activeElement!==Oe&&n.relayUrl&&(Oe.value=n.relayUrl),ee.textContent=n.connected?`Reconnect`:`Join Room`,te.disabled=!n.connected;let r=eo(n.colorRgb);for(let e of j)e.btn.classList.toggle(`active`,eo(e.rgb)===r);ne.textContent=`Transport: ${n.connected?n.transportKind:`Offline`} · PeerCompute Core ${n.hasOfficialPeerComputeCore?`ACTIVE`:`N/A`}`;let i=n.workMode===`shared`||n.activeBenchId===`bench:shared-main`;ae.classList.toggle(`active`,i),oe.classList.toggle(`active`,!i),ae.setAttribute(`aria-pressed`,i?`true`:`false`),oe.setAttribute(`aria-pressed`,i?`false`:`true`),ce.checked=!!n.personalBenchEditableByAll,de.checked=!!n.computePoolEnabled;let a=e.getActiveBench(),o=a?.origin||[0,0,0],s=a?.computeOwnerPeerId?a.computeOwnerPeerId===n.selfId?`Compute: Local GPU`:`Compute: Peer ${a.computeOwnerPeerId.slice(-6)}`:`Compute: Local GPU`;F.textContent=`Active: ${n.activeBenchId} · Origin (${o[0].toFixed(1)}, ${o[1].toFixed(1)}, ${o[2].toFixed(1)}) m · ${s}`,pe.workers.textContent=String(n.poolWorkerCount),pe.cores.textContent=String(n.totalPoolCores),pe.leases.textContent=String(n.activeLeaseCount),pe.remoteJobs.textContent=String(n.remoteJobsCompleted),pe.localJobs.textContent=String(n.localJobsCompleted),pe.peerJobs.textContent=String(n.jobsExecutedForPeers),pe.failovers.textContent=String(n.failovers),pe.rtt.textContent=n.avgRttMs>0?`${n.avgRttMs.toFixed(1)} ms`:`—`,_e.textContent=`Local Node (${n.selfId}): ${n.selfCaps.hasWebGpu?`WebGPU`:`CPU`} · ${n.selfCaps.cores} cores · tier=${n.selfCaps.tier} · maxStorage=${n.selfCaps.maxStorageMB} MB`,xe.textContent=`${n.peerCount+1} online`,L.replaceChildren();let c=(e,t)=>{let n=X(`div`,{className:`ws-mp-roster-item${t?` self`:``}`}),r=X(`div`,{className:`ws-mp-roster-top`}),i=X(`div`,{className:`ws-mp-roster-name`});i.append(X(`span`,{className:`ws-mp-dot`,style:`background:${eo(e.colorRgb)};`}),X(`strong`,{},`${e.callsign}${t?` (You)`:``}`));let a=X(`span`,{className:`badge`},e.computePoolEnabled?`Pool: ${e.caps?.hasWebGpu?`GPU`:`CPU`} · ${e.caps?.cores||1}c`:`Pool Off`);r.append(i,a);let o=X(`div`,{className:`ws-mp-roster-sub`},`Bench: ${e.activeBenchId||`bench:shared-main`} · Mode: ${e.workMode||`shared`}${e.simMode?` · SIM`:` · CAD`}`);n.append(r,o),L.appendChild(n)};c({callsign:n.callsign,colorRgb:n.colorRgb,computePoolEnabled:n.computePoolEnabled,caps:n.selfCaps,activeBenchId:n.activeBenchId,workMode:n.workMode,simMode:!1},!0);for(let e of n.peers)c(e,!1);let l=n.benches||[];R.textContent=`${l.length} bench${l.length===1?``:`es`}`,Te.replaceChildren();let u=typeof t==`function`&&t()?.parts?.length||0;for(let e of l){let t=e.benchId===n.activeBenchId,r=e.ownerPeerId===n.selfId,i=e.kind===`shared`||r||e.editableByAll,a=X(`div`,{className:`ws-mp-roster-item${t?` active-bench`:``}`}),o=X(`div`,{className:`ws-mp-roster-top`}),s=X(`div`,{className:`ws-mp-roster-name`});s.append(X(`span`,{className:`ws-mp-dot`,style:`background:${eo(e.colorRgb)};`}),X(`strong`,{},e.kind===`shared`?`Shared Main Bench`:`${e.ownerCallsign}'s Bench`));let c=e.kind===`shared`?`SHARED COLLAB`:e.editableByAll?`OPEN COLLAB`:`SOLO LOCK`;o.append(s,X(`span`,{className:`badge`},c));let l=t?Math.max(e.partCount,u):e.partCount,d=X(`div`,{className:`ws-mp-roster-sub`},`Origin (${e.origin[0].toFixed(1)}, ${e.origin[2].toFixed(1)}) m · ${l} parts · rev ${e.revision}${e.hasLiveSim?` · LIVE SIM`:``}`),f=X(`div`,{className:`ws-mp-roster-acts`});f.appendChild(X(`button`,{className:`btn`,type:`button`,"data-bench-act":`warp`,"data-bench-id":e.benchId},`⌖ Warp`)),!t&&i&&f.appendChild(X(`button`,{className:`btn primary`,type:`button`,"data-bench-act":`switch`,"data-bench-id":e.benchId},`Enter Bench`)),!t&&e.partCount>0&&f.appendChild(X(`button`,{className:`btn cyan`,type:`button`,"data-bench-act":`copy`,"data-bench-id":e.benchId},`Copy Here`)),a.append(o,d,f),Te.appendChild(a)}}function Ae(e){return g=!!e,y.classList.toggle(`hidden`,!g),v.classList.toggle(`hidden`,!g),v.setAttribute(`aria-hidden`,g?`false`:`true`),g&&(ke(),S.focus?.({preventScroll:!0})),typeof m==`function`&&m(g),g}return S.addEventListener(`click`,()=>Ae(!1),_),v.addEventListener(`click`,()=>Ae(!1),_),window.addEventListener(`keydown`,e=>{g&&e.key===`Escape`&&(e.preventDefault(),Ae(!1))},_),ke(),Object.freeze({schema:Qa,isOpen:()=>g,open:()=>Ae(!0),close:()=>Ae(!1),toggle:()=>Ae(!g),refresh:ke,dispose(){g=!1;try{y.remove()}catch{}try{v.remove()}catch{}}})}function no(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function ro({device:e,canvas:t,existingContext:n=null,existingFormat:r=null,isLightTheme:i=()=>!1,onApplyCameraPose:a=null,onStateChange:o=null,showToast:s=()=>{},signal:l=null}={}){let u=!1,d=`tokamak`,f=`iter-q10`,p=!1,m=250,h=!0,g=!0,_=!1,v=`auto`,y=null,b=E(null,`auto`),x=5.3,S=0,C=0,D=!1,O=!1,k=null,A=null,j=null,M=new Float32Array,ee=Promise.resolve(),te=Promise.resolve(),ne=0,re=!1,P=[],ie=[],ae=[],oe=[],se=[],ce=null,F=null,le=null,ue=null,de=null,fe=null,pe=null,me=null,he=null,ge=null,_e=null,ve=null,ye=null,I=null,be=new Map,xe=null;function L(){P.length=0,ie.length=0,ae.length=0,oe.length=0,se.length=0,M=new Float32Array}function We(e){e&&Promise.allSettled([ee,te]).then(()=>{try{e.dispose?.()}catch{}})}function Ge(){return A||D||!e||!t||(A=Re(e,t,{existingContext:n,existingFormat:r})),A}async function Ke(){O||(k||=(async()=>{try{y=await T(),b=E(y,v)}catch{y=null}Ue(N());let e=new Map,t=0;await Be(new c({artifactCache:{async put(n){t+=1;let r=`ulg-workshop-nuclear://closure/${n.closureId||`item`}#${t}`;return e.set(r,n),r},async get(t){return e.get(t)??null},async has(t){return e.has(t)}}})),O=!0})(),await k)}function qe(e){let t=String(e||``).trim();return t&&R.has(t)?R.get(t):t&&Ne.includes(t)?Ae.find(e=>e.facility===t)||Ae[0]:R.get(f)||Ae[0]}function Je(e){let t=z(e);return a?.(t),t}function Ye(t){d=t.facility,f=t.id,t.cutawayDeg!==void 0&&(m=t.cutawayDeg);let n=j;L(),j=Ee(e,t,b.id),We(n),t.autoTriggerAz5&&typeof j.triggerAz5Scram==`function`&&j.triggerAz5Scram(),x=Number(t.toroidalFieldB0T??t.dipoleFieldT??0),Je(t),ce&&et(ce),tt(j.getTelemetry(),{recordHistory:!1}),o?.(st())}function B(t={}){let n=qe(f),r=j?.getStateParams?.()||{},i={...n,...r,...t,facility:d};if(d===`accelerator`&&t.species!==void 0){let e=String(r.species||n.species||``).toLowerCase(),a=String(t.species).toLowerCase(),o=e===Se.ELECTRON,s=a===Se.ELECTRON;if(s!==o){let e=s?{bendingRadiusM:3096.175,dipoleFieldT:.1126,quadGradientTM:4.5,rfVoltageMV:4200}:{bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16};t.bendingRadiusM===void 0&&(i.bendingRadiusM=e.bendingRadiusM),t.dipoleFieldT===void 0&&(i.dipoleFieldT=e.dipoleFieldT),t.quadGradientTM===void 0&&(i.quadGradientTM=e.quadGradientTM),t.rfVoltageMV===void 0&&(i.rfVoltageMV=e.rfVoltageMV)}}let a=j;L(),j=Ee(e,i,b.id),We(a),x=Number(i.toroidalFieldB0T??i.dipoleFieldT??0),ce&&Qe(),tt(j.getTelemetry(),{recordHistory:!1}),o?.(st())}function V(e,t,n,r,i,a,o){let s=no(`div`,{className:`field-row`}),c=no(`div`,{className:`dt-header`});c.appendChild(no(`label`,{},e));let u=no(`span`,{className:`badge`},a(i));c.appendChild(u);let d=no(`input`,{type:`range`,min:String(t),max:String(n),step:String(r),value:String(i),"aria-label":e}),f=()=>{let e=Number(d.value);u.textContent=a(e),o(e),j&&tt(j.getTelemetry(),{recordHistory:!1})};return d.addEventListener(`input`,f,{signal:l}),d.addEventListener(`change`,f,{signal:l}),s.appendChild(c),s.appendChild(d),s}function Xe(e,t,n,r,i=null){let a=no(`div`,{className:`field-row`});a.appendChild(no(`label`,{},e));let o={"aria-label":e};i&&(o.id=i);let s=no(`select`,o);for(let[e,r]of t){let t=no(`option`,{value:e},r);e===n&&(t.selected=!0),s.appendChild(t)}return s.addEventListener(`change`,()=>{r(s.value),j&&tt(j.getTelemetry(),{recordHistory:!1})},{signal:l}),a.appendChild(s),a}function Ze(e,t,n,r=null){let i=no(`label`,{className:`note-muted`,style:`display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;`});i.appendChild(no(`span`,{},e));let a={type:`checkbox`};r&&(a.id=r);let o=no(`input`,a);return o.checked=!!t,o.addEventListener(`change`,()=>{n(!!o.checked),j&&tt(j.getTelemetry(),{recordHistory:!1})},{signal:l}),i.appendChild(o),i}function Qe(){if(!F||!j)return;F.replaceChildren();let e=j.getStateParams();if(d===`tokamak`)F.appendChild(Xe(`Fusion Fuel Channel`,[[Ve.DT,`D + T → ⁴He + n (17.589 MeV)`],[Ve.DD,`D + D → ³He+n / T+p (3.651 MeV)`],[Ve.DHe3,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>j.setRuntimeParams({fuel:e}),`ws-nuc-fuel`)),F.appendChild(V(`Toroidal Field B₀`,0,16,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{x=e,j.setRuntimeParams({toroidalFieldB0T:e})})),F.appendChild(V(`Plasma Current I_p`,0,24,.5,e.plasmaCurrentMA,e=>`${e.toFixed(1)} MA`,e=>j.setRuntimeParams({plasmaCurrentMA:e}))),F.appendChild(V(`Electron Density n_e`,.2,3.5,.05,e.electronDensity1e20,e=>`${e.toFixed(2)}×10²⁰`,e=>j.setRuntimeParams({electronDensity1e20:e}))),F.appendChild(V(`Aux Heating (NBI+ECRH)`,0,150,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>j.setRuntimeParams({auxHeatingMW:e}))),F.appendChild(V(`3D Vessel Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e}));else if(d===`stellarator`)F.appendChild(Xe(`Fusion Fuel Channel`,[[Ve.DT,`D + T → ⁴He + n (17.589 MeV)`],[Ve.DD,`D + D → ³He+n / T+p (3.651 MeV)`],[Ve.DHe3,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>j.setRuntimeParams({fuel:e}),`ws-nuc-fuel`)),F.appendChild(V(`Modular Coil Field B₀`,0,12,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{x=e,j.setRuntimeParams({toroidalFieldB0T:e})})),F.appendChild(V(`Rotational Transform ι`,.35,1.75,.02,e.iotaEdge,e=>e.toFixed(2),e=>j.setRuntimeParams({iotaEdge:e}))),F.appendChild(V(`Helical Ripple ε_eff`,.004,.1,.002,e.effectiveRippleEps,e=>`${(e*100).toFixed(1)}%`,e=>j.setRuntimeParams({effectiveRippleEps:e}))),F.appendChild(V(`Aux ECRH Heating`,0,120,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>j.setRuntimeParams({auxHeatingMW:e}))),F.appendChild(V(`3D Twisted Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e}));else if(d===`accelerator`){let t=String(e.species||``).toLowerCase()===Se.ELECTRON;F.appendChild(Xe(`Beam Particle Species`,[[Se.PROTON,`Protons (p⁺ + p⁺ · 938 MeV)`],[Se.ELECTRON,`Electrons / Positrons (e⁻ + e⁺ · γ⁴)`],[Se.LEAD208,`Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)`]],e.species,e=>B({species:e}),`ws-nuc-species`)),F.appendChild(V(`Dipole Field B`,0,t?.5:14,t?2e-4:.01,e.dipoleFieldT,e=>`${t||e<1?e.toFixed(4):e.toFixed(2)} T`,e=>{x=e,j.setRuntimeParams({dipoleFieldT:e})})),F.appendChild(V(`FODO Quadrupole G`,0,t?15:360,t?.25:5,e.quadGradientTM,e=>`${t||e<20?e.toFixed(1):Math.round(e)} T/m`,e=>j.setRuntimeParams({quadGradientTM:e}))),F.appendChild(V(`Nb RF Cavity Voltage`,0,4500,2,e.rfVoltageMV,e=>`${Math.round(e)} MV`,e=>j.setRuntimeParams({rfVoltageMV:e}))),F.appendChild(V(`Dipole Magnet Quench`,0,100,2,Math.round(e.dipoleQuenchFrac*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({dipoleQuenchFrac:e/100}))),F.appendChild(Ze(`Counter-Rotating Collisions (IP1/IP2)`,e.collidingMode,e=>j.setRuntimeParams({collidingMode:e})))}else if(d===`rbmk`){let t=no(`div`,{className:`grid-2`}),n=no(`button`,{className:`btn`,type:`button`,id:`btn-ws-rbmk-raise`},`▲ Raise RR (−10%)`);n.addEventListener(`click`,()=>{j.nudgeControlRods(-.1),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l});let r=no(`button`,{className:`btn`,type:`button`,id:`btn-ws-rbmk-lower`},`▼ Lower RR (+10%)`);r.addEventListener(`click`,()=>{j.nudgeControlRods(.1),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l}),t.appendChild(n),t.appendChild(r),F.appendChild(t);let i=no(`button`,{className:`btn danger`,type:`button`,id:`btn-ws-rbmk-az5`},`☢ PRESS AZ-5 EMERGENCY SCRAM`);i.addEventListener(`click`,()=>{j.triggerAz5Scram(),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l}),F.appendChild(i),F.appendChild(V(`Manual Rods (RR · Top)`,0,100,1,Math.round((e.rrRodIns??e.rodInsertionFrac)*100),e=>`${Math.round(e)}%`,e=>{j.setRuntimeParams({autoRegulatorEnabled:!1,rodInsertionFrac:e/100})})),F.appendChild(V(`Bottom Short Rods (USP)`,0,100,1,Math.round((e.uspRodIns??.28)*100),e=>`${Math.round(e)}%`,e=>{j.setRuntimeParams({uspInsertionFrac:e/100})})),F.appendChild(Ze(`Auto Power Regulator (LAC-LAR)`,e.autoRegulatorEnabled,e=>j.setRuntimeParams({autoRegulatorEnabled:e}))),F.appendChild(Ze(`1986 Graphite-Tipped Rods`,e.graphiteTippedRods,e=>j.setRuntimeParams({graphiteTippedRods:e}))),F.appendChild(V(`Left Loop MCPs`,0,150,5,Math.round((e.leftPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({leftPumpFlowFrac:e/100}))),F.appendChild(V(`Right Loop MCPs`,0,150,5,Math.round((e.rightPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({rightPumpFlowFrac:e/100}))),F.appendChild(V(`Steam Condenser Temp`,120,540,10,Math.round(e.condenserTempK),e=>`${Math.round(e)} K`,e=>j.setRuntimeParams({condenserTempK:e}))),F.appendChild(V(`3D Facility Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e})),F.appendChild(Ze(`Live 3D Transport Neutrons`,h,e=>{h=e}))}else if(d===`msr`){let t=no(`div`,{className:`grid-2`}),n=no(`button`,{className:e.stationBlackout?`btn`:`btn cyan`,type:`button`,id:`btn-ws-msr-blackout`},e.stationBlackout?`⚡ Restore Power`:`⚡ Blackout`);n.addEventListener(`click`,()=>{j.getStateParams().stationBlackout?j.setRuntimeParams({stationBlackout:!1,freezePlugCoolingOn:!0,pumpFlowFrac:1}):j.triggerStationBlackout(),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l});let r=e.freezePlugCoolingOn!==!1,i=no(`button`,{className:r?`btn danger`:`btn`,type:`button`,id:`btn-ws-msr-drain`},r?`🔥 Melt Freeze Plug`:`❄ Refreeze Plug`);i.addEventListener(`click`,()=>{j.getStateParams().freezePlugCoolingOn===!1?j.setRuntimeParams({freezePlugCoolingOn:!0}):j.triggerFreezePlugDrain(),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l}),t.appendChild(n),t.appendChild(i),F.appendChild(t),F.appendChild(V(`Grid Load Demand (HX)`,50,900,10,Math.round(e.gridLoadDemandMW),e=>`${Math.round(e)} MWth`,e=>j.setRuntimeParams({gridLoadDemandMW:e}))),F.appendChild(V(`FLiBe Salt Pump Flow`,0,150,5,Math.round(e.pumpFlowFrac*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({pumpFlowFrac:e/100}))),F.appendChild(V(`Online He ¹³⁵Xe Sparge`,0,100,5,Math.round(e.xeSpargeRate*100),e=>`${Math.round(e)}%`,e=>j.setRuntimeParams({xeSpargeRate:e/100}))),F.appendChild(V(`3D Vessel Cutaway`,90,360,10,m,e=>`${Math.round(e)}°`,e=>{m=e}))}F.appendChild(Ze(`3D Vessel Stress X-Ray Overlay`,_,e=>{_=e},`chk-ws-nuc-xray`)),F.appendChild(Ze(`Unified Machine Telemetry`,g,e=>{g=e,Qe()}));let t=d===`tokamak`||d===`stellarator`||d===`accelerator`,n=j?.getWorld?.(),r=d===`accelerator`?`${n?.beamParticleCount||0} beam`:t?`${n?.tracerCount||0} α`:`${n?.grid?.cellCount||0} cells`,i=Le(d,j);if(ye&&(ye.textContent=`${t?b.id.toUpperCase():`FIXED GRID`} · ${r} · ${i.elementCount} tri`),t){let e=Te(E(y,`auto`).id);F.appendChild(Xe(`PeerCompute Particle Fidelity`,[[`auto`,`Auto (${e.tracers} α / ${e.beam} Beam)`],[`mobile-compact`,`Mobile Compact (256 α · 1,024 Beam)`],[`balanced`,`Balanced (512 α · 2,048 Beam)`],[`workstation`,`Workstation High (1,024 α · 4,096 Beam)`],[`ultra`,`Ultra Max (2,048 α · 8,192 Beam)`]],v,e=>{v=e,b=E(y,v),Ye(qe(f))},`ws-nuc-fidelity`))}if(g&&we(d)){F.appendChild(V(`Cryo He Magnet Cooling`,0,150,5,Math.round(i.cryoCoolPowerFrac*100),e=>`${Math.round(e)}%`,e=>{j.setRuntimeParams({cryoCoolPowerFrac:e/100})}));let e=no(`div`,{className:`grid-2`}),t=no(`button`,{className:`btn danger`,type:`button`,id:`btn-ws-nuc-quench`},`⚡ Test Coil Quench`);t.addEventListener(`click`,()=>{j.triggerCoilQuench?.(),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l});let n=no(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-cryo`},`❄ Restore Cryo`);n.addEventListener(`click`,()=>{j.restoreCryo?.(),d===`tokamak`||d===`stellarator`?j.setRuntimeParams({toroidalFieldB0T:x}):d===`accelerator`&&j.setRuntimeParams({dipoleFieldT:x,dipoleQuenchFrac:0}),Qe(),tt(j.getTelemetry(),{recordHistory:!1})},{signal:l}),e.appendChild(t),e.appendChild(n),F.appendChild(e)}let a=no(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-bench`},y?.benchmark?.overallScore?`⚡ Re-Benchmark GPU (${Math.round(y.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`);a.addEventListener(`click`,async()=>{a.disabled=!0,a.textContent=`Benchmarking…`;try{y=await w({force:!0}),b=E(y,v),Ye(qe(f))}catch{a.disabled=!1,a.textContent=`⚡ Benchmark GPU`}},{signal:l}),F.appendChild(a)}function $e(e,t){if(e){e.replaceChildren();for(let[n,r]of t||[]){let t=no(`span`,{style:`display:inline-flex;align-items:center;gap:3px;`}),i=no(`i`,{style:`display:inline-block;width:7px;height:7px;border-radius:50%;background:${n};`});t.appendChild(i),t.appendChild(document.createTextNode(r)),e.appendChild(t)}}}function et(e){if(ce=e,!e)return;e.replaceChildren();let t=Ie[d]||Ie.tokamak,n=qe(f),r=no(`div`,{className:`grid-3`,"aria-label":`Nuclear Infrastructure Facilities`});be=new Map;for(let e of Ne){let t=Ie[e],n=no(`button`,{className:`btn${e===d?` primary active`:``}`,type:`button`,"data-ws-nuc-fac":e,style:`font-size:9.5px;padding:4px 4px;min-height:26px;`},`${t.icon} ${t.shortLabel}`);n.addEventListener(`click`,()=>{let t=Ae.find(t=>t.facility===e);t&&Ye(t)},{signal:l}),be.set(e,n),r.appendChild(n)}e.appendChild(r);let i=no(`div`,{className:`field-row`});i.appendChild(no(`label`,{},t.presetsTitle)),xe=no(`select`,{id:`sel-ws-nuc-preset`,"aria-label":`Nuclear Facility Scenario`});for(let e of Ae.filter(e=>e.facility===d)){let t=no(`option`,{value:e.id},`${e.name} [${e.tag}]`);e.id===f&&(t.selected=!0),xe.appendChild(t)}xe.addEventListener(`change`,()=>{Ye(qe(xe.value))},{signal:l}),i.appendChild(xe),e.appendChild(i),ve=no(`div`,{className:`note-muted`},n.summary),e.appendChild(ve);let a=no(`div`,{className:`grid-4`});I=no(`button`,{className:`btn primary`,type:`button`,id:`btn-ws-nuc-play`},p?`▶ Play`:`⏸ Pause`),I.addEventListener(`click`,()=>{p=!p,I.textContent=p?`▶ Play`:`⏸ Pause`,o?.(st())},{signal:l});let s=no(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-step`},`⏭ Step`);s.addEventListener(`click`,async()=>{p=!0,I&&(I.textContent=`▶ Play`),await H(2)},{signal:l});let c=no(`button`,{className:`btn`,type:`button`,id:`btn-ws-nuc-reset`},`↺ Reset`);c.addEventListener(`click`,()=>Ye(qe(f)),{signal:l});let u=no(`button`,{className:`btn cyan`,type:`button`,id:`btn-ws-nuc-cam`,title:`Refit camera to active nuclear facility`},`⌖ Fit`);u.addEventListener(`click`,()=>Je(qe(f)),{signal:l}),a.appendChild(I),a.appendChild(s),a.appendChild(c),a.appendChild(u),e.appendChild(a);let m=no(`div`,{className:`row`,style:`justify-content:space-between;`});le=no(`span`,{className:`badge`,id:`ws-nuc-status`},`INIT`),ye=no(`span`,{className:`muted`,style:`font-size:9px;`},`AUTO`),m.appendChild(le),m.appendChild(ye),e.appendChild(m),ue=no(`div`,{className:`tel-grid`}),e.appendChild(ue),F=no(`div`,{className:`part-form`}),e.appendChild(F),Qe(),de=no(`div`,{className:`tel-grid`}),e.appendChild(de),fe=no(`div`,{className:`note-muted`,style:`font-weight:700;margin-top:4px;`},t.scope1Title),me=no(`canvas`,{className:`ws-scale-lab-plot`,id:`ws-nuc-scope-1`,width:280,height:116}),ge=no(`div`,{className:`row`,style:`font-size:9px;gap:6px;color:var(--muted);font-family:ui-monospace,monospace;`}),$e(ge,t.scope1Legend),pe=no(`div`,{className:`note-muted`,style:`font-weight:700;margin-top:4px;`},t.scope2Title),he=no(`canvas`,{className:`ws-scale-lab-plot`,id:`ws-nuc-scope-2`,width:280,height:116}),_e=no(`div`,{className:`row`,style:`font-size:9px;gap:6px;color:var(--muted);font-family:ui-monospace,monospace;`}),$e(_e,t.scope2Legend),e.appendChild(fe),e.appendChild(me),e.appendChild(ge),e.appendChild(pe),e.appendChild(he),e.appendChild(_e)}function tt(e,{recordHistory:t=!0}={}){if(!e||!u)return;let n=Pe(d,e,j,{simulateMachineMaterials:g});if(le&&(le.textContent=n.statusText,le.dataset.state=n.statusState),n.scope1TitleOverride&&fe&&(fe.textContent=n.scope1TitleOverride),ue){ue.replaceChildren();for(let[e,t]of n.hudChips){let n=no(`div`,{className:`tel-box`});n.appendChild(no(`span`,{className:`tel-k`},e)),n.appendChild(no(`span`,{className:`tel-v`},t)),ue.appendChild(n)}}if(de){de.replaceChildren();for(let[e,t]of n.kvRows){let n=no(`div`,{className:`tel-box`});n.appendChild(no(`span`,{className:`tel-k`},e)),n.appendChild(no(`span`,{className:`tel-v`,style:`font-size:9.5px;`},t)),de.appendChild(n)}}let r=!!i();if(d===`tokamak`)t&&(se.push([e.coreTempKev,e.lawsonTriple]),se.length>60&&se.shift()),ke(me,j?.getEquilibrium?.(),e,M,r),ze(he,e,se,r);else if(d===`stellarator`)t&&(se.push([e.coreTempKev,e.lawsonTriple]),se.length>60&&se.shift()),Me(me,j?.getEquilibrium?.(),e,M,r),ze(he,e,se,r);else if(d===`accelerator`)t&&(P.push((e.beamSurvivalFrac||0)*100),ie.push(Math.min(100,Math.log10(1+(e.syncLossMeVPerTurn||0))*28)),ae.push(Math.min(100,(e.rmsEmittanceNorm||0)*100)),P.length>60&&(P.shift(),ie.shift(),ae.shift())),je(me,e,M,r),De(he,[{values:P,min:0,max:100,color:`#38bdf8`},{values:ie,min:0,max:100,color:`#facc15`},{values:ae,min:0,max:100,color:`#56f0b8`}],`Survival % · Log Sync Rad · Emittance`,null,``,r);else if(d===`rbmk`){let t=j?.getSkalaSnapshot?.();t&&(Fe(me,t,e,r),Oe(he,t,e,r))}else d===`msr`&&(t&&(P.push(e.saltTempK),ie.push(e.thermalPowerMW),ae.push((e.coreSaltFraction||0)*100),oe.push((e.kEff||0)*100),P.length>60&&(P.shift(),ie.shift(),ae.shift(),oe.shift())),De(me,[{values:P,min:550,max:1300,color:`#fb923c`},{values:ie,min:0,max:950,color:`#56f0b8`}],`Salt Temp (K) & Power (MWth)`,(Ce-550)/750,`${Math.round(Ce)} K Melt`,r),De(he,[{values:ae,min:0,max:100,color:`#56f0b8`},{values:ae.map(e=>100-e),min:0,max:100,color:`#facc15`},{values:oe,min:0,max:120,color:`#c084fc`}],`Core Salt % vs Dump % & k_eff`,null,``,r))}async function nt(e=null,t=null){if(D||(t&&(ce=t),u=!0,Ge(),await Ke(),D||!u))return null;let n=qe(e||f);return Ye(n),s(`Loaded ${Ie[n.facility].shortLabel}: ${n.name}`,2e3),st()}function rt(){if(!u&&!j)return;u=!1;let e=j;j=null,L(),We(e),o?.(st())}function it(e=1/60){if(!u||p||!j||D||ne>0)return;ne+=1,C+=1,S+=Math.max(.001,Math.min(.05,Number(e)||1/60));let t=j,n=d,r=C%6==0||!t.getTelemetry().hasGpuTelemetry,i=n===`rbmk`?.024:n===`msr`?.032:.04,a=async()=>{try{if(D||!u||t!==j)return;let e=await He(n,t,{readTelemetry:r,dtMacroS:i});r&&!D&&u&&t===j&&e&&tt(e)}catch(e){!D&&t===j&&console.error(`[workshopNuclearFacilityLab] step error:`,e)}finally{ne=Math.max(0,ne-1)}};if(ee=ee.then(a,a),C%12==0&&!re&&typeof j.readParticleSample==`function`){re=!0;let e=j;te=e.readParticleSample(520).then(t=>{!D&&u&&e===j&&(M=t)}).catch(()=>{}).finally(()=>{re=!1})}}async function H(e=2){if(!u||!j||D)return null;let t=j,n=d;ne+=1;let r=async()=>{try{let r=null;for(let i=0;i<e&&!(D||!u||t!==j);i+=1)r=await He(n,t,{readTelemetry:i===e-1||i%4==3});if(!D&&u&&t===j&&typeof t.readParticleSample==`function`)try{let e=await t.readParticleSample(520);!D&&u&&t===j&&(M=e)}catch{}return t===j?r||t.getTelemetry():null}finally{ne=Math.max(0,ne-1)}},i=ee.then(r,r);ee=i.then(()=>{},()=>{});let a=await i;return a&&!D&&u&&t===j&&tt(a),a}function at({camera:e,lightMode:t=!1,lightsOut:n=!1,emSensor:r=null,timeS:i=null}={}){if(!u||!j||D)return!1;let a=Ge();return a?(a.render({facility:d,session:j,showFeaStressMesh:g&&_,showMachineOverlay:g&&_,showNeutrons:h,camera:e,cutawayDeg:m,lightMode:!!t,mainLights:!n,emSensor:r?.active?r:null,timeS:i??S}),!0):!1}function ot(e){if(!j)return null;e===`az5`&&typeof j.triggerAz5Scram==`function`?j.triggerAz5Scram():e===`raise-rods`&&typeof j.nudgeControlRods==`function`?j.nudgeControlRods(-.15):e===`lower-rods`&&typeof j.nudgeControlRods==`function`?j.nudgeControlRods(.15):e===`blackout`&&typeof j.triggerStationBlackout==`function`?j.triggerStationBlackout():e===`freeze-plug`&&typeof j.triggerFreezePlugDrain==`function`?j.triggerFreezePlugDrain():e===`coil-quench`&&typeof j.triggerCoilQuench==`function`?j.triggerCoilQuench():e===`restore-cryo`&&typeof j.restoreCryo==`function`&&(j.restoreCryo(),d===`tokamak`||d===`stellarator`?j.setRuntimeParams({toroidalFieldB0T:x}):d===`accelerator`&&j.setRuntimeParams({dipoleFieldT:x,dipoleQuenchFrac:0})),ce&&Qe();let t=j.getTelemetry();return tt(t,{recordHistory:!1}),t}function st(){return{active:u,facility:d,presetId:f,paused:p,cutawayDeg:m,showNeutrons:h,showMachineOverlay:_,simulateMachineMaterials:g,hasSession:!!j,telemetry:j?j.getTelemetry():null,params:j?j.getStateParams():null,machineTelemetry:j?Le(d,j):null}}return{activate:nt,deactivate:rt,renderDockInto:e=>{u&&e&&(et(e),j&&tt(j.getTelemetry(),{recordHistory:!1}))},isActive:()=>u,getCameraPose:()=>z(qe(f)),stepFrame:it,stepNow:H,renderFrame:at,triggerAction:ot,syncTheme:()=>{u&&j&&tt(j.getTelemetry(),{recordHistory:!1})},getState:st,dispose(){D=!0,u=!1;let e=j,t=A;j=null,A=null,L(),Promise.allSettled([ee,te]).then(()=>{try{e?.dispose?.()}catch{}try{t?.dispose?.()}catch{}})}}}var io=new Set([`frank-chiral`,`belousov-zhabotinsky`,`prebiotic-raf`]),ao=Object.freeze([Object.freeze({id:`materials`,label:`Materials`,icon:`⚛`,title:`Material Physics (Nuclear · Dirac-KS · Crystal MD · LLG Spin)`,modes:Object.freeze([Object.freeze({id:`nuclear-fission`,label:`Nuclear Fission Saddle (1 fm)`,scaleM:1e-15}),Object.freeze({id:`nuclear-tdse`,label:`Nuclear Alpha TDSE (1 fm)`,scaleM:1e-15}),Object.freeze({id:`atomic-orbital`,label:`Dirac-KS Atomic Orbital (1 Å)`,scaleM:1e-10}),Object.freeze({id:`crystal-md`,label:`WebGPU Crystal MD (1 nm)`,scaleM:1e-9}),Object.freeze({id:`spin-llg`,label:`3D LLG Spin Magnetism (1 nm)`,scaleM:1e-9})])}),Object.freeze({id:`organic`,label:`Organic`,icon:`⬡`,title:`Organic Chemistry (π-MO · Chirality · QEq Reactive MD · RD)`,modes:Object.freeze([Object.freeze({id:`sulflower-bearing`,label:`Sulflower Bearing C₁₆S₈@Calix[11]`,scaleM:1e-9}),Object.freeze({id:`benzene`,label:`Benzene 6π Aromatic (C₆H₆)`,scaleM:1e-10}),Object.freeze({id:`cyclobutadiene`,label:`Cyclobutadiene 4π Antiaromatic`,scaleM:1e-10}),Object.freeze({id:`naphthalene`,label:`Naphthalene 10π (C₁₀H₈)`,scaleM:1e-10}),Object.freeze({id:`butadiene`,label:`1,3-Butadiene Conjugated`,scaleM:1e-10}),Object.freeze({id:`adenine`,label:`Adenine Nucleobase (C₅H₅N₅)`,scaleM:1e-10}),Object.freeze({id:`cyclohexane`,label:`Cyclohexane Chair (C₆H₁₂)`,scaleM:1e-10}),Object.freeze({id:`butane`,label:`n-Butane Dihedral Rotor`,scaleM:1e-10}),Object.freeze({id:`l-alanine`,label:`L-Alanine (S) Chiral AA`,scaleM:1e-10}),Object.freeze({id:`d-alanine`,label:`D-Alanine (R) Enantiomer`,scaleM:1e-10}),Object.freeze({id:`ethanol`,label:`Ethanol Protic (C₂H₆O)`,scaleM:1e-10}),Object.freeze({id:`dimethyl-ether`,label:`Dimethyl Ether Isomer`,scaleM:1e-10}),Object.freeze({id:`ethanol-water-hbond`,label:`Ethanol–Water H-Bonds`,scaleM:1e-9}),Object.freeze({id:`sn2-walden`,label:`SN2 Walden Inversion (Cl⁻+CH₃Br)`,scaleM:1e-9}),Object.freeze({id:`diels-alder`,label:`Diels–Alder [4+2] Cycloaddition`,scaleM:1e-9}),Object.freeze({id:`acetic-acid`,label:`Acetic Acid pKa Titration`,scaleM:1e-10}),Object.freeze({id:`frank-chiral`,label:`Frank Chiral Breaking (128² RD)`,scaleM:1e-6}),Object.freeze({id:`belousov-zhabotinsky`,label:`BZ Chemical Spirals (128² RD)`,scaleM:1e-6}),Object.freeze({id:`prebiotic-raf`,label:`Prebiotic RAF Network (128² RD)`,scaleM:1e-6})])}),Object.freeze({id:`life`,label:`Bio Lab`,icon:`🧬`,title:`Biophysics & Emergent Life (Vivarium · Membranes · Folding · XNA · HH · Turing)`,modes:Object.freeze([Object.freeze({id:`organism-overview`,label:`3D Living Organism Vivarium (1 mm)`,scaleM:.001}),Object.freeze({id:`bio-mol-membrane`,label:`Native Membrane Biomolecule (1 Å)`,scaleM:1e-10}),Object.freeze({id:`amphipathic-helix-bundle`,label:`Protein α-Helix Folding (1 nm)`,scaleM:1e-9}),Object.freeze({id:`globular-hydrophobic-core`,label:`Enzyme Globule Folding (1 nm)`,scaleM:1e-9}),Object.freeze({id:`beta-hairpin-fold`,label:`β-Hairpin Sheet Fold (1 nm)`,scaleM:1e-9}),Object.freeze({id:`protocell-vesicle`,label:`3D Protocell Lipid Vesicle (1 µm)`,scaleM:1e-6}),Object.freeze({id:`lipid-bilayer`,label:`Fluid Lipid Bilayer Patch (1 µm)`,scaleM:1e-6}),Object.freeze({id:`lipid-soup`,label:`Amphiphile Self-Assembly (1 µm)`,scaleM:1e-6}),Object.freeze({id:`quasispecies-evolution`,label:`XNA Quasispecies & Eigen (1 µm)`,scaleM:1e-6}),Object.freeze({id:`excitable-spiral`,label:`Hodgkin–Huxley Spike Spirals (1 µm)`,scaleM:1e-6}),Object.freeze({id:`excitable-pulse`,label:`Metabolic Pacemaker Pulse (1 µm)`,scaleM:1e-6}),Object.freeze({id:`turing-spots`,label:`Turing Spots + 2K Cells (1 mm)`,scaleM:.001}),Object.freeze({id:`turing-labyrinth`,label:`Embryonic Stripes + 2K Cells (1 mm)`,scaleM:.001}),Object.freeze({id:`mitosis-division`,label:`Cellular Mitosis RD (1 mm)`,scaleM:.001})])}),Object.freeze({id:`nuclear`,label:`Nuclear`,icon:`☢`,title:`Nuclear Infrastructure (Tokamak · Stellarator · Collider · RBMK · Thorium MSR)`,modes:Object.freeze(Ae.map(e=>Object.freeze({id:e.id,label:`[${e.facility.toUpperCase()}] ${e.name}`,scaleM:10,facility:e.facility})))})]),oo=new Map(ao.map(e=>[e.id,e]));function so(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Z(e=null){if(!e||typeof e!=`object`)return{Z:26,A:56,symbol:`Fe`,label:`Fe-56`,fromPart:!1};let t=String(e.isotope||``).trim().match(/^([A-Za-z]{1,3})[-\s]?(\d{1,3})$/);if(t){let e=d(t[1]);if(e>=1&&e<=118){let n=Math.max(e,Math.min(310,Math.trunc(Number(t[2]))));return{Z:e,A:n,symbol:p(e),label:`${p(e)}-${n}`,fromPart:!0}}}let n=String(e.material||``).trim(),r=d(n);if(r>=1&&r<=118){let e=g(r);return{Z:r,A:e,symbol:p(r),label:`${p(r)}-${e}`,fromPart:!0}}let i=n.match(/[A-Z][a-z]?/g)||[],a=26,o=!1;for(let e of i){let t=d(e);t>=1&&t<=118&&(!o||t>a)&&(a=t,o=!0)}let s=g(a);return{Z:a,A:s,symbol:p(a),label:o?`${p(a)}-${s} (from ${n})`:`Fe-56`,fromPart:o}}function co(e=1,t=null){let n=Number.isFinite(e)&&e>0?e:1,r=Math.log10(n),i=Z(t),a=Xe(n,2);if(r<=-12.5){let e=i.Z>=90;return{regimeId:`nuclear`,regimeLabel:`Nuclear Scale`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:e?`nuclear-fission`:`nuclear-tdse`},chips:[{domain:`materials`,modeId:`nuclear-fission`,label:`⚛ ${i.symbol}-${i.A} Fission`,primary:e},{domain:`materials`,modeId:`nuclear-tdse`,label:`⚛ ${i.symbol}-${i.A} TDSE`,primary:!e}]}}return r<=-9.5?{regimeId:`atomic`,regimeLabel:`Atomic & Molecular Bonding`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:`atomic-orbital`},chips:[{domain:`materials`,modeId:`atomic-orbital`,label:`⚛ ${i.symbol} Dirac-KS`,primary:!0},{domain:`organic`,modeId:`benzene`,label:`⬡ Benzene 6π`,primary:!1},{domain:`life`,modeId:`bio-mol-membrane`,label:`🧬 Biomolecule`,primary:!1}]}:r<=-7.5?{regimeId:`nano`,regimeLabel:`Nanoscale · Crystal · Organic · Folding`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:`crystal-md`},chips:[{domain:`materials`,modeId:`crystal-md`,label:`⚛ ${i.symbol} Crystal MD`,primary:!0},{domain:`materials`,modeId:`spin-llg`,label:`⚛ 3D Spin LLG`,primary:!1},{domain:`organic`,modeId:`sulflower-bearing`,label:`⬡ Sulflower Bearing`,primary:!1},{domain:`life`,modeId:`amphipathic-helix-bundle`,label:`🧬 Protein Fold`,primary:!1}]}:r<=-4.5?{regimeId:`micro`,regimeLabel:`Microscale · Membranes · XNA · RD`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`life`,modeId:`protocell-vesicle`},chips:[{domain:`life`,modeId:`protocell-vesicle`,label:`🧬 Protocell Vesicle`,primary:!0},{domain:`life`,modeId:`excitable-spiral`,label:`🧬 HH Nerve Spiral`,primary:!1},{domain:`life`,modeId:`quasispecies-evolution`,label:`🧬 XNA Eigen`,primary:!1},{domain:`organic`,modeId:`belousov-zhabotinsky`,label:`⬡ BZ Spirals`,primary:!1}]}:r<=-1.5?{regimeId:`milli`,regimeLabel:`Millimeter · Organisms & Morphogenesis`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`life`,modeId:`organism-overview`},chips:[{domain:`life`,modeId:`organism-overview`,label:`🧬 3D Bio Vivarium`,primary:!0},{domain:`life`,modeId:`turing-spots`,label:`🧬 Turing + 2K Cells`,primary:!1},{domain:`materials`,modeId:`crystal-md`,label:`⚛ ${i.symbol} MD`,primary:!1}]}:{regimeId:r>3.5?`astro`:`macro`,regimeLabel:r>3.5?`Planetary to Cosmic Scale`:`Lab Bench & Industrial Scale`,scaleM:n,scaleLabel:a,autoActivate:!1,primary:null,chips:[{domain:`materials`,modeId:`atomic-orbital`,label:`⚛ ${i.symbol} Materials`,primary:!1},{domain:`organic`,modeId:`sulflower-bearing`,label:`⬡ Organic Lab`,primary:!1},{domain:`life`,modeId:`organism-overview`,label:`🧬 Bio Lab`,primary:!1},{domain:`nuclear`,modeId:`iter-q10`,label:`☢ Nuclear Lab`,primary:!1}]}}function lo(e,{title:t=``,series:n=[],xMin:r=0,xMax:i=1,yMin:a=0,yMax:o=1,vMarker:s=null,light:c=!1}={}){if(!e)return;let l=e.getContext(`2d`);if(!l)return;let u=e.width,d=e.height;l.fillStyle=c?`#f4f0e8`:`#050b14`,l.fillRect(0,0,u,d);let f=Math.max(10,u-26-8),p=Math.max(10,d-16-14),m=Math.max(1e-9,i-r),h=Math.max(1e-9,o-a),g=e=>26+(e-r)/m*f,_=e=>16+p-(e-a)/h*p;l.strokeStyle=c?`rgba(20,40,35,0.14)`:`rgba(140,180,220,0.14)`,l.lineWidth=1;for(let e=0;e<=3;e+=1){let t=16+e/3*p;l.beginPath(),l.moveTo(26,t),l.lineTo(u-8,t),l.stroke()}if(s!=null&&Number.isFinite(s)){let e=g(s);l.save(),l.strokeStyle=c?`#b45309`:`#facc15`,l.setLineDash([3,3]),l.beginPath(),l.moveTo(e,16),l.lineTo(e,16+p),l.stroke(),l.restore()}for(let e of n)if(!(!e.pts||e.pts.length<2)){l.strokeStyle=e.color||(c?`#0c7a57`:`#56f0b8`),l.lineWidth=e.width||1.8,l.beginPath();for(let t=0;t<e.pts.length;t+=1){let n=g(e.pts[t][0]),r=_(Math.max(a,Math.min(o,e.pts[t][1])));t===0?l.moveTo(n,r):l.lineTo(n,r)}l.stroke()}l.fillStyle=c?`#15221e`:`#c8e4dc`,l.font=`bold 9.5px ui-monospace, monospace`,l.fillText(t,6,11)}function uo({device:e,canvas:t=null,existingContext:n=null,existingFormat:r=null,dockMountEl:i=null,scaleStripEl:a=null,viewportBarEl:o=null,autoCheckboxEl:s=null,headerBtnEl:c=null,getScaleM:l=()=>1,getCameraTarget:u=null,getSelectedPart:d=()=>null,isLightTheme:f=()=>!1,onSnapScale:m=null,onApplyCameraPose:_=null,onFocusDockTab:v=null,onStateChange:y=null,showToast:w=()=>{},signal:T=null}={}){let E=e&&t?ro({device:e,canvas:t,existingContext:n,existingFormat:r,isLightTheme:f,onApplyCameraPose:_,onStateChange:()=>{k===`nuclear`&&y?.(Ht())},showToast:w,signal:T}):null,D=null,O=!1,k=null,A=null,j=!0,M=!1,ee=null,te=!1,N=[0,.35,0],ne=1,re=0,P=!1,ie=!1,ae=!1,oe=26,se=56,ce=null,F=null,le=.62,ue=null,de=null,fe=null,pe=null,me=3,he=2,ge=0,_e=0,ve=!0,ye=null,I=null,be=null,xe=300,L=0,Se=null,Ce=null,we=300,R=.5,Te=!1,Ee=1,De=null,Oe=null,z=null,ke=null,Ae=null,je=null,Me=null,Ne=300,Pe=78.4,Fe=7,Ie=!1,Le=!0,Re=0,ze=0,Be=0,Ve=1,He=!0,Ue=.45,We=1.85,Ge=.16,Ke=0,qe=Er(Tr[0]),Je=(qe.species||[]).find(e=>e.kingdom===`fauna`)||qe.species?.[0]||null,Ye=Je?Or(Je,qe):null,B=null,V=`vivarium`,Xe=null,Ze=null,Qe=null,$e=null,et=0,tt=0,nt=0,rt=null,it=1.85,H=300,at=8,ot=`HPPHH+PHHPPHH-PHPPPHHPPHH+PHHPPHH-PP`,st=300,ct=1.95,lt=1.45,ut=.025,dt=4.5,ft=120,pt=.95,mt=1.6,ht=[],gt=[],_t=null,vt=null,yt=null,bt=null,xt=null;function St(e){return e===`organism-overview`?`vivarium`:String(e||``).startsWith(`bio-mol-`)?`molecule`:e===`lipid-soup`||e===`protocell-vesicle`||e===`lipid-bilayer`?`membrane`:e===`amphipathic-helix-bundle`||e===`globular-hydrophobic-core`||e===`beta-hairpin-fold`?`fold`:e===`quasispecies-evolution`?`evo`:e===`excitable-spiral`||e===`excitable-pulse`?`hh`:`morph`}function Ct(){try{fe?.destroy?.()}catch{}fe=null,pe=null;try{I?.destroy?.()}catch{}I=null,be=null;try{Se?.destroy?.()}catch{}Se=null,Ce=null;try{je?.dispose?.()}catch{}je=null;try{Me?.dispose?.()}catch{}if(Me=null,z?.pointsBuffer)try{z.pointsBuffer.destroy()}catch{}z=null;try{B?.dispose?.()}catch{}if(B=null,Xe?.pointsBuffer)try{Xe.pointsBuffer.destroy()}catch{}Xe=null,et=0,tt=0,nt=0}function wt(){e&&(Ze||=e.createBuffer({label:`ws-iv-viv-solid`,size:49152*48,usage:40}),Qe||=e.createBuffer({label:`ws-iv-viv-glass`,size:4096*48,usage:40}),$e||=e.createBuffer({label:`ws-iv-viv-beads`,size:256*48,usage:136}))}function Tt(){if(!B||V!==`vivarium`||!e)return;wt();let t=B.buildFrameBuffers(),n=Math.min(4096,t.glassVertCount||0),r=Math.min(256,t.beadCount||0);if(rt?.vertsF32&&rt.vertCount>0){let n=Math.floor(Math.min(4092,t.envVertCount||0,t.solidVertCount||0)/3)*3,r=Math.floor(Math.min(49152-n,rt.vertCount)/3)*3;n>0&&e.queue.writeBuffer(Ze,0,t.solidF32.subarray(0,n*12)),r>0&&e.queue.writeBuffer(Ze,n*48,rt.vertsF32.subarray(0,r*12)),et=n+r}else{let n=Math.floor(Math.min(49152,t.solidVertCount||0)/3)*3;n>0&&e.queue.writeBuffer(Ze,0,t.solidF32.subarray(0,n*12)),et=n}n>0&&e.queue.writeBuffer(Qe,0,t.glassF32.subarray(0,n*12)),r>0&&e.queue.writeBuffer($e,0,t.beadsF32.subarray(0,r*12)),tt=n,nt=r}function Et(){if(!e)return;he=Math.max(0,Math.min(me-1,he)),ge=Math.max(-he,Math.min(he,ge));let t=F?.atom||null,n=null;if(Array.isArray(t?.orbitalWavefunctions)&&Array.isArray(t?.orbitals)){let e=t.orbitals.findIndex(e=>e.n===me&&e.l===he);e>=0&&t.orbitalWavefunctions[e]&&(n=t.orbitalWavefunctions[e])}ye=Rr(e,{Z:oe,n:me,l:he,m:ge,pointCount:48e3,rGrid:t?.radialGrid?.r||null,orbitalU:n,screeningExchange:!0,relativisticSpinOrbit:ve,colorMode:_e,reuseBuffer:ye?.pointsBuffer||null})}function Dt(){e&&(ue=h(oe,se),de=b(e,{Z:oe,A:se},{beta2:A===`nuclear-fission`?le:0,dim:28,reuseBuffer:de?.buffer||null}))}async function Ot(t,n){let r=await Lr(e,oe,{massNumberA:se,runNuclearGpuVolume:!1,runLiveMd:!1,returnOrbitalWavefunctions:t===`atomic-orbital`});if(n!==re||ae)return;ce=r.bundle,F=r.visualData;let i=ce.nuclear;if(se=i.A,t===`nuclear-fission`)ue=h(oe,se),le=Math.min(1.25,Math.max(.2,ue.saddleBeta||.65)),Dt();else if(t===`nuclear-tdse`)Dt(),fe=Ir(e,F?.nuclear||i),pe=await fe.stepBatch(12);else if(t===`atomic-orbital`){let e=F?.atom?.orbitals,t=(Array.isArray(e)&&e.length>0?e[e.length-1]:null)||ce.electronic?.valenceShell||{n:oe<=2?1:oe<=10?2:oe<=18?3:4,l:oe<=4?0:oe<=20?1:2};me=Math.max(1,Math.min(6,Math.trunc(Number(t.n)||3))),he=Math.max(0,Math.min(me-1,Math.trunc(Number(t.l)||0))),ge=0,Et()}else if(t===`crystal-md`){let t=F?.bulk||{},n=F?.thermo?.potential||{},r=Math.max(1,Number(i.atomicMassU||se||28)),a=Math.max(20,Number(ce.thermodynamic?.meltingPointK||600));xe=Math.round(Math.max(40,Math.min(a*.55,450)));let o=C({crystalStructure:t.crystalStructure||`fcc`,cellsVec:[3,3,3],latticeConstantA:n.mdLatticeConstantA||Math.max(2.5,Number(t.latticeConstantA||3.6)),massU:r,temperatureK:xe}),s=Math.min(Number(n.rcutA)||6,.48*Math.min(...o.boxLengthsA));I=S(e,{...o,potentialModel:n.potentialModel||`lj`,epsilonEv:n.epsilonEv??.15,sigmaOrR0A:n.sigmaOrR0A??o.rNearestNeighborA/1.12246,alphaOrLambda:n.alphaOrLambda??1,rcutA:s,eamAEv:n.eamAEv??0,eamBeta:n.eamBeta??0,swGamma:n.swGamma??0,dtFs:Math.min(2,Math.max(.45,.09*Math.sqrt(r))),targetTemperatureK:xe,thermostatCouplingFs:18,meltingPointK:a,bulkModulusGPa:Math.max(1,Number(t.bulkModulusPa||4e10)/1e9),cohesiveEnergyEv:Math.max(.05,Number(t.cohesiveEnergyEv||2))}),be=await I.stepBatch(8,{readTelemetry:!0,temperatureK:xe})}else t===`spin-llg`&&(Se=zr(e,ce.electromagnetic||{},ce.mechanical||{},{nx:6,ny:6,nz:6,temperatureK:we,fieldBZTesla:R}),Se.stepSync(12,{temperatureK:we,fieldBZTesla:R,collectObsOnLast:!0}),Ce=await Se.readTelemetry())}async function kt(t,n,r=null){if(io.has(t))De=null,Oe=null,ke=null,Ae=null,Me=Cr(e,{width:128,height:128,mode:t,kInhib:We,feedRate:Ge}),await Me.step({dt:.16,substeps:24,readTelemetry:!0});else{if(De=r||Fr(t),Oe=await jr(e,De),n!==re||ae)return;Re=Oe?.piAtomCount>0?Oe.homoIndex??0:0,Le=t!==`sulflower-bearing`&&(Oe?.piAtomCount||0)>0,Oe?.piAtomCount>0&&(z=Mr(e,De,Oe,{moIndex:Re})),ke=Nr(De,{dielectricEr:Pe}),Ae=Sr(De,Fe,Pe),Be=0,je=_r(e,{graph:De,temperatureK:Ne,dielectricEr:Pe}),De.rotorMeta?.kind===`molecular-bearing`&&je.setReactionProgress(Ue),await je.step({dt:.012,substeps:6,readTelemetry:!0})}}async function At(t,n){V=St(t),Ye=Je?Or(Je,qe):null;let r=Ye;if(V===`vivarium`){B=Dr(Je,qe),rt=null,B.step(.02),Tt();let t=Je?.developmentalGenome;t&&kr(e,t,{gridDim:36,turingDim:16,turingSteps:20,maxVerts:36e3,scaleOut:t.kingdom===`flora`?2.1:t.kingdom===`fungi`?1.85:2.15,offset:[0,t.medium===`buoyant`||t.medium===`aerial`||t.medium===`aquatic`?-.45:-1.86,0],formatMode:0}).then(e=>{ae||n!==re||V!==`vivarium`||e?.vertsF32&&e.vertCount>0&&(rt=e,Tt())}).catch(()=>{})}else if(V===`molecule`){let i=r?.molecules?.[t]||r?.molecules?.[`bio-mol-membrane`]||{graph:Fr(`l-alanine`)};B=_r(e,{graph:i.graph,temperatureK:r?.baseTempK??300,dielectricEr:r?.dielectricEr??78.4}),await B.step({dt:.014,substeps:6,readTelemetry:!0});try{let t=await jr(e,i.graph);t?.piAtomCount>=2&&n===re&&!ae&&(Xe=Mr(e,i.graph,t,{moIndex:t.homoIndex??0,pointCount:4096}))}catch{}}else if(V===`membrane`){let n=t===`protocell-vesicle`?`vesicle`:t===`lipid-bilayer`?`bilayer`:`soup`;B=vr(e,{lipidCount:n===`vesicle`?280:240,initMode:n,hydrophobicCoupling:it,temperatureK:H,osmoticPressure:0,solventPolarity:r?.solventPolarity??1,isMonolayer:!!r?.isMonolayer}),await B.step({dt:.015,substeps:8,readTelemetry:!0})}else if(V===`fold`)ot=yr[t]?.sequence||r?.foldSeq||ot,B=br(e,{sequence:ot,temperatureK:st,hydrophobicCoupling:ct,hBondStrength:lt,dielectricEr:r?.dielectricEr??78.4}),await B.step({dt:.014,substeps:12,readTelemetry:!0});else if(V===`evo`)B=gr(e,{populationCount:1024,mutationRateMu:ut,selectionBeta:dt,temperatureK:r?.baseTempK??310}),await B.step({substeps:6,readTelemetry:!0});else if(V===`hh`)B=xr(e,{width:128,height:128,initSpiral:t!==`excitable-pulse`,pacemakerMode:t===`excitable-pulse`,gNa:ft,gK:36,deltaPsiMv:160,deltaPh:1,uncouplerLeak:0}),await B.step({dt:.025,substeps:16,readTelemetry:!0});else{let n=wr[t]?t:`turing-spots`,r=wr[n];B=Ar(e,{width:128,height:128,agentCount:2048,regimeId:n,feedF:r.F,killK:r.k,v0Propel:pt,chemoGain:mt}),B.setDiffusionRatio(2),await B.step({substeps:24,readTelemetry:!0})}}async function jt(t,n=null,{snapScale:r=!1,syncPart:i=!0,focusDock:a=!1,customGraph:o=null}={}){if(ae||!e)return Ht();let s=oo.get(t);if(!s)return Ht();let c=n&&s.modes.some(e=>e.id===n)?n:s.modes[0].id,f=s.modes.find(e=>e.id===c),p=++re;if(i&&t===`materials`){let e=Z(d());e.fromPart&&(oe=e.Z,se=e.A)}if(O=!0,k=t,A=c,P=!0,ht=[],gt=[],Ct(),t!==`nuclear`&&E?.deactivate?.(),r&&t!==`nuclear`&&f?.scaleM&&m){te=!0;try{m(f.scaleM)}finally{te=!1}}ne=Math.max(1e-16,Number(l())||Number(f?.scaleM)||1);let h=typeof u==`function`?u():null;N=Array.isArray(h)&&h.length>=3&&h.every(Number.isFinite)?[h[0],h[1],h[2]]:[0,.38*ne,0],ee=co(l(),d()).regimeId,a&&v&&v(),Lt(),Rt();try{t===`materials`?await Ot(c,p):t===`organic`?await kt(c,p,o):t===`life`?await At(c,p):t===`nuclear`&&(E?await E.activate(n||c,D):w(`Nuclear Infrastructure Lab requires a live WebGPU canvas.`))}catch(e){console.error(`[ws-scale-lab-init-error]`,e),w(`Scale Lab init error: ${e?.message||e}`)}return p!==re||ae?Ht():(P=!1,t!==`nuclear`&&(Lt(),Ft()),Rt(),y?.(Ht()),Ht())}function Mt({silent:e=!1}={}){return O?(++re,P=!1,O=!1,k=null,A=null,ee=co(l(),d()).regimeId,Ct(),E?.deactivate?.(),Lt(),Rt(),y?.(Ht()),e||w(`In-volume Scale Lab cleared`,1400),Ht()):Ht()}async function Nt(t=1/60){if(O&&k===`nuclear`){j&&E?.stepFrame?.(t);return}if(!O||!j||P||ie||ae||!e)return;ie=!0;let n=re;try{if(k===`materials`){if(A===`nuclear-fission`)le=(le+t*.24)%1.28,Dt();else if(A===`nuclear-tdse`&&fe){let e=await fe.stepBatch(8,{nonBlocking:!0});e&&n===re&&(pe=e,e.stepCount>=1200&&fe.resetWavepacket())}else if(A===`crystal-md`&&I){let e=await I.stepBatch(4,{readTelemetry:!0,temperatureK:xe,nonBlocking:!0});e&&n===re&&(be=e,ht.push(Number(e.temperatureK)||xe),gt.push(Number(e.msdA2)||0),ht.length>60&&(ht.shift(),gt.shift()))}else if(A===`spin-llg`&&Se){Te&&(R+=Ee*.08,R>=5&&(R=5,Ee=-1),R<=-5&&(R=-5,Ee=1)),Se.stepSync(6,{temperatureK:we,fieldBZTesla:R,collectObsOnLast:!0});let e=await Se.readTelemetry({nonBlocking:!0});e&&n===re&&(Ce=e,ht.push(Number(e.mz)||0),gt.push(R),ht.length>80&&(ht.shift(),gt.shift()))}}else if(k===`organic`){if(je){let e=je;if((A===`sn2-walden`||A===`diels-alder`)&&He&&(Be+=Ve*.008,Be>=1&&(Be=1,Ve=-1),Be<=0&&(Be=0,Ve=1),e.setReactionProgress(Be)),await e.step({dt:.012,substeps:3,readTelemetry:!0}),n!==re||ae||je!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.instTempK)||Ne),ht.length>60&&ht.shift())}else if(Me){let e=Me;if(await e.step({dt:.16,substeps:6,readTelemetry:!0}),n!==re||ae||Me!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.localChiralPurity)||0),gt.push(Number(t.globalEnantiomericExcess)||0),ht.length>60&&(ht.shift(),gt.shift()))}}else if(k===`life`&&B){let e=B;if(V===`vivarium`){e.step(Math.min(.05,t)),Tt();let n=e.getTelemetry();n&&(ht.push(Number(n.kleiberWatts)||0),ht.length>60&&ht.shift())}else if(V===`molecule`)await e.step({dt:.014,substeps:3,readTelemetry:!0});else if(V===`membrane`){if(await e.step({dt:.015,substeps:4,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.meanTailCoordination)||0),gt.push(Number(t.radialHeadOrder)||0),ht.length>60&&(ht.shift(),gt.shift()))}else if(V===`fold`){if(await e.step({dt:.014,substeps:6,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.radiusOfGyrationA)||0),ht.length>60&&ht.shift())}else if(V===`evo`){if(await e.step({substeps:3,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.meanFitness)||0),ht.length>60&&ht.shift())}else if(V===`hh`){if(await e.step({dt:.025,substeps:6,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.peakVoltageMv)||-65),ht.length>60&&ht.shift())}else{if(await e.step({substeps:6,readTelemetry:!0}),n!==re||ae||B!==e)return;let t=e.getTelemetry();t&&(ht.push(Number(t.patternContrast)||0),ht.length>60&&ht.shift())}}n===re&&!ae&&Ft()}catch(e){n===re&&!ae&&console.error(`[ws-scale-lab-step-error]`,e)}finally{ie=!1}}function Pt(){if(!O||!k||k===`nuclear`)return null;let e=Math.max(1e-16,Number(ne)||Number(l())||1),t=[N[0],Math.max(N[1],.58*e),N[2]];if(k===`materials`){if((A===`nuclear-fission`||A===`nuclear-tdse`)&&de?.buffer)return{centerWorldM:t,scaleToWorldM:.62*e,volume3d:{buffer:de.buffer,dim:de.dim,boxHalfLocal:1,densityScale:2.35}};if(A===`atomic-orbital`&&ye?.pointsBuffer)return{centerWorldM:t,scaleToWorldM:.72*e,pointCloud:{buffer:ye.pointsBuffer,count:ye.pointCount,pointSizeLocal:.013,opacity:.075,colorA:_e===1?[.1,.84,1,1]:[.22,.76,1,1],colorB:_e===1?[1,.24,.64,1]:[.76,.26,.98,1]}};if(A===`crystal-md`&&I?.positionsBuffer){let n=I.boxLengthsA||[10,10,10],r=Math.max(4,n[0],n[1],n[2]);return{centerWorldM:t,scaleToWorldM:1.15*e/r,mdAtoms:{positionsBuffer:I.positionsBuffer,velocitiesBuffer:I.velocitiesBuffer,atomCount:I.atomCount,boxLengthsA:n,atomicZ:oe,radiusLocal:Math.max(.45,(I.rNearestNeighborA||2.6)*.34),colorMode:L,tempScaleK:Math.max(300,Number(ce?.thermodynamic?.meltingPointK||900))}}}if(A===`spin-llg`&&Se){let n=Se.dims||[6,6,6],r=Math.max(2,n[0],n[1],n[2]);return{centerWorldM:t,scaleToWorldM:1.2*e/r,spinLattice:{spinsBuffer:Se.getActiveSpinsBuffer(),dims:n,spacingLocal:.92}}}return null}if(k===`organic`){if(je){let n=A===`sulflower-bearing`?18:8.5;return{centerWorldM:t,scaleToWorldM:1.35*e/n,organicMol:{atomsBuffer:je.getResidentAtomsBuffer(),atomCount:je.atomCount,bondsBuffer:je.getResidentBondsBuffer(),bondCount:je.bondCount,piCloudBuffer:z?.pointsBuffer||null,piCloudCount:z?.pointCount||0,showPiMo:Le,espBlend:Ie?.92:0,repStyle:ze,sphereScale:1,piPointSize:.18}}}if(Me){let t=A===`frank-chiral`?0:A===`belousov-zhabotinsky`?1:2;return{centerWorldM:[N[0],Math.max(N[1]-.14*e,.14*e),N[2]],scaleToWorldM:1.55*e/13,spatialField:{fieldBuffer:Me.getResidentFieldBuffer(),fieldMode:t,fieldW:128,fieldH:128}}}return null}if(k===`life`&&B){let n=Je?.primaryRgb||[.22,.85,.62],r=Je?.secondaryRgb||[.92,.68,.24];if(V===`vivarium`&&Ze&&et>0){let t=B.getTelemetry?.();return{centerWorldM:[N[0],Math.max(N[1],.52*e),N[2]],scaleToWorldM:1.35*e/5.5,bioEntities:{solidMeshBuffer:Ze,solidMeshVertCount:et,glassMeshBuffer:Qe,glassMeshVertCount:tt,beadsBuffer:$e,beadCount:nt,linkMode:0,linkCount:0,sphereScale:.72,orgTintA:[n[0],n[1],n[2],Number(t?.arousal??.2)],orgTintB:[r[0],r[1],r[2],Number(Je?.developmentalGenome?.gaitFreqHz??1.25)]}}}return V===`molecule`?{centerWorldM:t,scaleToWorldM:1.25*e/9,organicMol:{atomsBuffer:B.getResidentAtomsBuffer(),atomCount:B.atomCount,bondsBuffer:B.getResidentBondsBuffer(),bondCount:B.bondCount,piCloudBuffer:Xe?.pointsBuffer||null,piCloudCount:Xe?.pointCount||0,showPiMo:!0,espBlend:0,repStyle:0,sphereScale:1,piPointSize:.17}}:V===`membrane`?{centerWorldM:t,scaleToWorldM:1.4*e/15,bioEntities:{beadsBuffer:B.getResidentBeadsBuffer(),beadCount:B.beadCount,linkMode:2,linkCount:B.lipidCount*2,clipZ:at>=7.8?999:at,sphereScale:1,orgTintA:[n[0],n[1],n[2],.45],orgTintB:[r[0],r[1],r[2],0]}}:V===`fold`?{centerWorldM:t,scaleToWorldM:1.35*e/14,bioEntities:{beadsBuffer:B.getResidentResiduesBuffer(),beadCount:B.residueCount,linkMode:1,linkCount:Math.max(0,B.residueCount-1),clipZ:999,sphereScale:1.12,orgTintA:[n[0],n[1],n[2],.35],orgTintB:[r[0],r[1],r[2],0]}}:V===`evo`?{centerWorldM:t,scaleToWorldM:1.4*e/14,bioEntities:{beadsBuffer:B.getResidentPopulationBuffer(),beadCount:B.populationCount,linkMode:0,linkCount:0,clipZ:999,sphereScale:1.18,orgTintA:[n[0],n[1],n[2],.5],orgTintB:[r[0],r[1],r[2],.33]}}:V===`hh`?{centerWorldM:[N[0],Math.max(N[1]-.14*e,.14*e),N[2]],scaleToWorldM:1.55*e/13,spatialField:{fieldBuffer:B.getResidentFieldBuffer(),fieldMode:3,fieldW:B.width||128,fieldH:B.height||128,orgTintA:[n[0],n[1],n[2],.55],orgTintB:[r[0],r[1],r[2],0]}}:{centerWorldM:[N[0],Math.max(N[1]-.14*e,.14*e),N[2]],scaleToWorldM:1.55*e/16,spatialField:{fieldBuffer:B.getResidentFieldBuffer(),fieldMode:4,fieldW:B.width||128,fieldH:B.height||128,orgTintA:[n[0],n[1],n[2],.72],orgTintB:[r[0],r[1],r[2],0]},bioEntities:{beadsBuffer:B.getResidentAgentsBuffer(),beadCount:B.agentCount,linkMode:0,linkCount:0,clipZ:999,sphereScale:.95,orgTintA:[n[0],n[1],n[2],.72],orgTintB:[r[0],r[1],r[2],0]}}}return null}function Ft(){if(!O)return;let e=f(),t=[];if(k===`materials`){let n=p(oe),r=ce?.nuclear;if(A===`nuclear-fission`&&ue){t.push([`Nuclide`,`${n}-${se} (Z=${oe})`]),t.push([`E_B / A`,`${(r?.bindingPerNucleonMeV??0).toFixed(3)} MeV`]),t.push([`Fissility x`,`${(ue.fissility??0).toFixed(3)}`]),t.push([`Barrier / β₂`,`${(ue.barrierMeV??0).toFixed(2)} MeV · ${le.toFixed(2)}`]);let i=Array.from(ue.betas||[],(e,t)=>[e,ue.deltaEMeV?.[t]??0]),a=i.map(e=>e[1]);lo(_t,{title:`Bohr-Wheeler ΔE(β₂) · ${n}-${se}`,series:[{pts:i,color:e?`#0c7a57`:`#56f0b8`}],xMin:0,xMax:1.35,yMin:Math.min(-25,...a),yMax:Math.max(10,...a)*1.15,vMarker:le,light:e})}else if(A===`nuclear-tdse`){if(t.push([`Nuclide`,`${n}-${se}`]),t.push([`Q_eff`,`${(pe?.qEffMeV??0).toFixed(2)} MeV`]),t.push([`P_inside`,`${((pe?.pInside??1)*100).toFixed(1)}%`]),t.push([`P_tunneled`,`${((pe?.pTunneled??0)*100).toFixed(2)}%`]),pe?.rGridFm){let t=pe.rGridFm,r=pe.potRawMeV,i=pe.prob,a=Math.max(1e-6,...i);lo(_t,{title:`Nuclear TDSE V(r) & |ψ|² · ${n}-${se}`,series:[{pts:Array.from(t,(e,t)=>[e,r[t]]),color:`#f59e0b`},{pts:Array.from(t,(e,t)=>[e,i[t]/a*28]),color:`#38bdf8`}],xMin:0,xMax:t[t.length-1]||30,yMin:-40,yMax:35,light:e})}}else if(A===`atomic-orbital`){let r=[`s`,`p`,`d`,`f`,`g`,`h`][he]||String(he),i=Number(ce?.atomic?.totalEnergyHa);t.push([`Atom / Orbital`,`${n} (Z=${oe}) · ${me}${r} m=${ge}`]),t.push([`Dirac-KS E_tot`,Number.isFinite(i)?`${i.toFixed(1)} Ha`:ce?.atomic?.configurationString||`—`]),t.push([`GPU Points`,`${ye?.pointCount||0}`]),t.push([`Extent / Nodes`,`${(ye?.rExtentBohr??0).toFixed(2)} a₀ · ${ye?.radialNodeCount??0}`]);let a=F?.atom?.radialGrid?.r,o=F?.atom?.radialGrid?.rho;if(a&&o){let t=[],r=1e-4;for(let e=0;e<a.length&&!(a[e]>10);e+=2){let n=a[e]*a[e]*o[e];n>r&&(r=n),t.push([a[e],n])}lo(_t,{title:`Dirac-KS Radial 4πr²ρ(r) · ${n}`,series:[{pts:t,color:`#38bdf8`}],xMin:0,xMax:10,yMin:0,yMax:r*1.15,light:e})}}else A===`crystal-md`?(t.push([`Crystal`,`${n} · ${I?.atomCount||0} atoms`]),t.push([`T_inst / T_m`,`${Math.round(be?.temperatureK??xe)} K / ${Math.round(ce?.thermodynamic?.meltingPointK??600)} K`]),t.push([`Pressure`,`${(be?.pressureGPa??0).toFixed(2)} GPa`]),t.push([`MSD`,`${(be?.msdA2??0).toFixed(3)} Å²`]),lo(_t,{title:`WebGPU MD Temperature T(t) · ${n}`,series:[{pts:ht.map((e,t)=>[t,e]),color:`#f59e0b`}],xMin:0,xMax:Math.max(10,ht.length),yMin:0,yMax:Math.max(400,...ht)*1.15,light:e})):A===`spin-llg`&&(t.push([`Phase`,`${Se?.params?.magneticPhase||`paramagnetic`}`]),t.push([`M_z / |M|`,`${(Ce?.mz??0).toFixed(3)} / ${(Ce?.mMag??0).toFixed(3)}`]),t.push([`T / B_z`,`${Math.round(we)} K · ${R.toFixed(2)} T`]),t.push([`Spins`,`${Se?.spinCount||216} (3D sLLG)`]),lo(_t,{title:`3D sLLG Magnetization M_z(t) · ${n}`,series:[{pts:ht.map((e,t)=>[t,e]),color:`#38bdf8`}],xMin:0,xMax:Math.max(10,ht.length),yMin:-1.1,yMax:1.1,light:e}))}else if(k===`organic`){if(je&&De){let n=je.getTelemetry();t.push([`Molecule`,`${De.formula} (${De.atomCount} atoms)`]),t.push([`HOMO–LUMO`,Oe?.piAtomCount?`${Oe.homoLumoGapEv.toFixed(2)} eV`:`${Math.round(n?.instTempK||Ne)} K`]),t.push([`QEq Dipole`,`${(ke?.dipoleDebye??0).toFixed(2)} D · Q=${(Ae?.netChargeAtPh??0).toFixed(2)}`]),t.push([`Bonds / H-B`,`${n?.activeBondCount||0} cov · ${n?.hBondCount||0} H-b`]);let r=Array.from({length:29},(e,t)=>{let n=t*.5;return[n,Sr(De,n,Pe).netChargeAtPh]});lo(_t,{title:`QEq Titration Q(pH) · ${De.formula}`,series:[{pts:r,color:`#38bdf8`}],xMin:0,xMax:14,yMin:-2.2,yMax:2.2,vMarker:Fe,light:e})}else if(Me){let n=Me.getTelemetry();t.push([`Mode`,A]),t.push([`Chiral Purity`,`${((n?.localChiralPurity??0)*100).toFixed(1)}%`]),t.push([`Global ee`,`${((n?.globalEnantiomericExcess??0)*100).toFixed(1)}%`]),t.push([`k_inhib / Feed`,`${We.toFixed(2)} · ${Ge.toFixed(2)}`]),lo(_t,{title:`128² Autocatalytic Purity & ee(t)`,series:[{pts:ht.map((e,t)=>[t,e]),color:`#38bdf8`},{pts:gt.map((e,t)=>[t,Math.abs(e)]),color:`#f472b6`}],xMin:0,xMax:Math.max(10,ht.length),yMin:0,yMax:1.05,light:e})}}else if(k===`life`&&B){let n=B.getTelemetry?.()||{};t.push([`Organism`,`${Je?.speciesName||`Specimen`}`]),t.push([`World`,`${qe?.worldName||`Earth`} (${qe?.solventFormula||`H2O`})`]),V===`vivarium`?(t.push([`Metabolism`,`${(n.kleiberWatts??0).toFixed(2)} W · ${Math.round(n.chamberTempK??288)} K`]),t.push([`Arousal`,`${((n.arousal??0)*100).toFixed(0)}% · ${Je?.morphClass||``}`])):V===`membrane`?(t.push([`Tail Coord`,`${(n.meanTailCoordination??0).toFixed(2)} nbrs`]),t.push([`Head Order`,`${(n.radialHeadOrder??0).toFixed(3)}`])):V===`fold`?(t.push([`R_g`,`${(n.radiusOfGyrationA??0).toFixed(2)} Å`]),t.push([`k_cat / k_0`,`${(n.catalyticRateBoost??1).toFixed(1)}×`])):V===`evo`?(t.push([`Mean Fitness`,`${(n.meanFitness??0).toFixed(3)}`]),t.push([`Mutation μ`,`${ut.toFixed(3)} (μ_c≈0.112)`])):V===`hh`?(t.push([`Peak V_m`,`${(n.peakVoltageMv??-65).toFixed(1)} mV`]),t.push([`ATP Rate`,`${(n.atpSynthaseRate??0).toFixed(2)}`])):V===`morph`?(t.push([`Contrast`,`${(n.patternContrast??0).toFixed(3)}`]),t.push([`Agents`,`${B.agentCount||2048} cells`])):(t.push([`Atoms`,`${B.atomCount||0}`]),t.push([`Bonds`,`${n.activeBondCount||0} cov`]));let r=ht.length?ht:[0,1];lo(_t,{title:`Live Bio Trajectory (${V})`,series:[{pts:ht.map((e,t)=>[t,e]),color:e?`#0c7a57`:`#34d399`}],xMin:0,xMax:Math.max(10,ht.length),yMin:Math.min(0,...r),yMax:Math.max(1,...r)*1.15,light:e})}if(vt){vt.replaceChildren();for(let[e,n]of t){let t=so(`div`,{className:`tel-box`});t.appendChild(so(`span`,{className:`tel-k`},e)),t.appendChild(so(`span`,{className:`tel-v`},n)),vt.appendChild(t)}}}function It(e,{label:t,min:n,max:r,step:i,value:a,formatVal:o=e=>String(e),onInput:s}){let c=so(`div`,{className:`field-row`}),l=so(`div`,{className:`dt-header`});l.appendChild(so(`label`,{},t));let u=so(`span`,{className:`badge`},o(a));l.appendChild(u);let d=so(`input`,{type:`range`,min:n,max:r,step:i,value:a});return d.addEventListener(`input`,()=>{let e=Number(d.value);u.textContent=o(e),s(e)},{signal:T}),c.appendChild(l),c.appendChild(d),e.appendChild(c),{inp:d,badge:u}}function Lt(){if(!i)return;i.replaceChildren();let e=so(`div`,{className:`ws-slab-dom-row`});for(let t of ao){let n=so(`button`,{className:`btn${O&&k===t.id?` active`:``}`,type:`button`,"data-slab-domain":t.id,title:t.title},`${t.icon} ${t.label}`);n.addEventListener(`click`,()=>{let e=co(l(),d()).chips.find(e=>e.domain===t.id);jt(t.id,e?.modeId||t.modes[0].id,{snapScale:!e&&t.id!==`nuclear`,syncPart:!0})},{signal:T}),e.appendChild(n)}let t=so(`button`,{className:`btn${O?``:` active`}`,type:`button`,"data-slab-domain":`off`,title:`Hide in-volume Scale Lab overlay and view standard Workshop CAD/Multiphysics only`},`✕ Off`);if(t.addEventListener(`click`,()=>Mt(),{signal:T}),e.appendChild(t),i.appendChild(e),!O){D=null;let e=co(l(),d());i.appendChild(so(`div`,{className:`note-muted`},`Pick Materials, Organic, Bio Lab, or Nuclear above — or click a scale-matched chip in the Scale Atlas — to run ULG's full GPU engines directly inside this same 3D Workshop viewport (${e.scaleLabel}).`));return}if(k===`nuclear`){D=so(`div`,{className:`part-form`,id:`ws-nuc-dock-body`}),i.appendChild(D),E?.isActive?.()?E.renderDockInto(D):D.appendChild(so(`div`,{className:`note-muted`},`Initializing Nuclear Infrastructure WebGPU facility…`));return}D=null;let n=oo.get(k),r=so(`div`,{className:`field-row`});r.appendChild(so(`label`,{},`${n.icon} ${n.label} Simulation Mode`)),bt=so(`select`,{id:`sel-ws-scale-lab-mode`,"aria-label":`In-Volume Scale Lab Mode`});for(let e of n.modes){let t=so(`option`,{value:e.id},e.label);e.id===A&&(t.selected=!0),bt.appendChild(t)}bt.addEventListener(`change`,()=>{jt(k,bt.value,{snapScale:!0,syncPart:!1})},{signal:T}),r.appendChild(bt),i.appendChild(r);let a=so(`div`,{className:`grid-3`}),o=so(`button`,{className:`btn primary`,type:`button`},j?`⏸ Pause`:`▶ Play`);o.addEventListener(`click`,()=>{j=!j,o.textContent=j?`⏸ Pause`:`▶ Play`},{signal:T});let s=so(`button`,{className:`btn`,type:`button`},`↺ Reset`);s.addEventListener(`click`,()=>{jt(k,A,{snapScale:!1,syncPart:!1})},{signal:T});let c=so(`button`,{className:`btn cyan`,type:`button`,title:`Sync Z/A from selected Workshop part`},`⟳ Part`);if(c.addEventListener(`click`,()=>{let e=Z(d());oe=e.Z,se=e.A,jt(k,A,{snapScale:!1,syncPart:!0}),w(`Synced ${e.label} into in-volume ${n.label} lab`,1600)},{signal:T}),a.appendChild(o),a.appendChild(s),a.appendChild(c),i.appendChild(a),yt=so(`div`,{className:`part-form`}),k===`materials`){if(It(yt,{label:`Element Z (1..118)`,min:1,max:118,step:1,value:oe,formatVal:e=>`Z=${Math.round(e)} (${p(Math.round(e))})`,onInput:e=>{oe=Math.round(e),se=g(oe),jt(`materials`,A,{snapScale:!1,syncPart:!1})}}),A===`nuclear-fission`)It(yt,{label:`Quadrupole Deformation β₂`,min:0,max:1.32,step:.02,value:le,formatVal:e=>e.toFixed(2),onInput:e=>{le=e,j=!1,Dt(),Ft()}});else if(A===`atomic-orbital`){It(yt,{label:`Principal Quantum n`,min:1,max:6,step:1,value:me,formatVal:e=>`n=${Math.round(e)}`,onInput:e=>{me=Math.round(e),he=Math.min(he,me-1),ge=Math.max(-he,Math.min(he,ge)),Et(),Lt(),Ft()}}),It(yt,{label:`Angular Momentum l`,min:0,max:Math.max(0,me-1),step:1,value:he,formatVal:e=>`l=${Math.round(e)} (${[`s`,`p`,`d`,`f`,`g`,`h`][Math.round(e)]||``})`,onInput:e=>{he=Math.round(e),ge=Math.max(-he,Math.min(he,ge)),Et(),Lt(),Ft()}}),It(yt,{label:`Magnetic Quantum m`,min:-he,max:he,step:1,value:ge,formatVal:e=>`m=${Math.round(e)}`,onInput:e=>{ge=Math.round(e),Et(),Ft()}});let e=so(`div`,{className:`grid-2`}),t=so(`button`,{className:`btn${_e===1?` active`:``}`,type:`button`},_e===1?`±ψ Phase`:`Radial Shells`);t.addEventListener(`click`,()=>{_e^=1,Et(),Lt()},{signal:T});let n=so(`button`,{className:`btn${ve?` active`:``}`,type:`button`},ve?`Dirac Rel: ON`:`Dirac Rel: OFF`);n.addEventListener(`click`,()=>{ve=!ve,Et(),Lt()},{signal:T}),e.appendChild(t),e.appendChild(n),yt.appendChild(e)}else if(A===`crystal-md`){It(yt,{label:`MD Temperature T`,min:20,max:4e3,step:20,value:xe,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{xe=Math.round(e)}});let e=so(`div`,{className:`grid-2`}),t=so(`button`,{className:`btn${L===1?` active`:``}`,type:`button`},L===1?`Color: Thermal`:`Color: PBR`);t.addEventListener(`click`,()=>{L^=1,Lt()},{signal:T});let n=so(`button`,{className:`btn`,type:`button`},`Apply 4% Strain`);n.addEventListener(`click`,()=>{I?.setExperimentMode?.(x.STRAIN),I?.applyStrain?.({strainX:.04,shearXY:0})},{signal:T}),e.appendChild(t),e.appendChild(n),yt.appendChild(e)}else if(A===`spin-llg`){It(yt,{label:`Spin Temp T`,min:10,max:1800,step:10,value:we,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{we=Math.round(e)}}),It(yt,{label:`External Field B_z`,min:-5,max:5,step:.1,value:R,formatVal:e=>`${e.toFixed(1)} T`,onInput:e=>{R=e}});let e=so(`button`,{className:`btn${Te?` active`:``}`,type:`button`},Te?`Hysteresis Sweep: ON`:`Hysteresis Sweep: OFF`);e.addEventListener(`click`,()=>{Te=!Te,Lt()},{signal:T}),yt.appendChild(e)}}else if(k===`organic`)if(io.has(A))It(yt,{label:`Chiral Antagonism k_inhib`,min:0,max:3,step:.05,value:We,formatVal:e=>e.toFixed(2),onInput:e=>{We=e,Me?.setKInhib?.(e)}}),It(yt,{label:`Feedstock Flux`,min:0,max:.45,step:.01,value:Ge,formatVal:e=>e.toFixed(2),onInput:e=>{Ge=e,Me?.setFeedRate?.(e)}});else{It(yt,{label:`Temperature T`,min:40,max:1e3,step:10,value:Ne,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{Ne=e,je?.setTemperatureK?.(e)}}),It(yt,{label:`Solvent Dielectric ε_r`,min:1,max:80,step:.5,value:Pe,formatVal:e=>e.toFixed(1),onInput:e=>{Pe=e,je?.setDielectricEr?.(e),De&&(ke=Nr(De,{dielectricEr:Pe}),Ae=Sr(De,Fe,Pe)),Ft()}}),It(yt,{label:`Solution pH`,min:0,max:14,step:.2,value:Fe,formatVal:e=>e.toFixed(1),onInput:e=>{Fe=e,De&&(Ae=Sr(De,Fe,Pe)),Ft()}}),A===`sulflower-bearing`&&It(yt,{label:`Bearing Torque τ`,min:0,max:1.5,step:.05,value:Ue,formatVal:e=>e.toFixed(2),onInput:e=>{Ue=e,je?.setReactionProgress?.(e)}}),(A===`sn2-walden`||A===`diels-alder`)&&It(yt,{label:`Reaction Drive ξ`,min:0,max:1,step:.02,value:Be,formatVal:e=>e.toFixed(2),onInput:e=>{Be=e,He=!1,je?.setReactionProgress?.(e)}});let e=so(`div`,{className:`grid-3`}),t=so(`button`,{className:`btn${Le?` active`:``}`,type:`button`},`π-MO`);t.addEventListener(`click`,()=>{Le=!Le,Lt()},{signal:T});let n=so(`button`,{className:`btn${Ie?` active`:``}`,type:`button`},`ESP QEq`);n.addEventListener(`click`,()=>{Ie=!Ie,Lt()},{signal:T});let r=so(`button`,{className:`btn`,type:`button`},`🪞 R↔S`);r.addEventListener(`click`,()=>{De&&jt(`organic`,A,{snapScale:!1,syncPart:!1,customGraph:Pr(De)})},{signal:T}),e.appendChild(t),e.appendChild(n),e.appendChild(r),yt.appendChild(e);let i=so(`div`,{className:`grid-3`});[`Ball&Stick`,`CPK vdW`,`Licorice`].forEach((e,t)=>{let n=so(`button`,{className:`btn${ze===t?` active`:``}`,type:`button`},e);n.addEventListener(`click`,()=>{ze=t,Lt()},{signal:T}),i.appendChild(n)}),yt.appendChild(i)}else if(k===`life`){let e=so(`div`,{className:`field-row`});e.appendChild(so(`label`,{},`Xenobiology World Profile`));let t=so(`select`,{"aria-label":`Xenobiology World Preset`});if(Tr.forEach((e,n)=>{let r=so(`option`,{value:String(n)},e.label||e.worldName||e.id||`World ${n+1}`);n===Ke&&(r.selected=!0),t.appendChild(r)}),t.addEventListener(`change`,()=>{Ke=Math.max(0,Math.min(Tr.length-1,Number(t.value)||0)),qe=Er(Tr[Ke]),Je=(qe.species||[]).find(e=>e.kingdom===`fauna`)||qe.species?.[0]||null,jt(`life`,A,{snapScale:!1,syncPart:!1})},{signal:T}),e.appendChild(t),yt.appendChild(e),V===`vivarium`){let e=so(`div`,{className:`grid-4`});for(let[t,n]of[[`probe`,`👉 Probe`],[`heat`,`🔥 Heat`],[`cool`,`❄️ Cool`],[`stim`,`⚡ Stim`]]){let r=so(`button`,{className:`btn`,type:`button`},n);r.addEventListener(`click`,()=>{if(!B)return;let e=[...B.state?.pos||[0,0,0]];B.applyInteraction(t,{id:`head`,center:e,point:e},e),Tt(),Ft()},{signal:T}),e.appendChild(r)}yt.appendChild(e)}else if(V===`membrane`)It(yt,{label:`Hydrophobic ε_hp`,min:0,max:3,step:.05,value:it,formatVal:e=>e.toFixed(2),onInput:e=>{it=e,B?.setHydrophobicCoupling?.(e)}}),It(yt,{label:`3D Cutaway clipZ`,min:-5.5,max:8,step:.25,value:at,formatVal:e=>e>=7.8?`Full`:`${e.toFixed(1)} Å`,onInput:e=>{at=e}}),It(yt,{label:`Temperature T`,min:75,max:750,step:10,value:H,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{H=e,B?.setTemperatureK?.(e)}});else if(V===`fold`)It(yt,{label:`Folding Temp T`,min:100,max:850,step:10,value:st,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{st=e,B?.setTemperatureK?.(e)}}),It(yt,{label:`Hydrophobic ε_hp`,min:0,max:3,step:.05,value:ct,formatVal:e=>e.toFixed(2),onInput:e=>{ct=e,B?.setHydrophobicCoupling?.(e)}}),It(yt,{label:`H-Bond ε_hb`,min:0,max:3,step:.05,value:lt,formatVal:e=>e.toFixed(2),onInput:e=>{lt=e,B?.setHBondStrength?.(e)}});else if(V===`evo`)It(yt,{label:`Mutation Rate μ`,min:0,max:.45,step:.005,value:ut,formatVal:e=>e.toFixed(3),onInput:e=>{ut=e,B?.setMutationRateMu?.(e)}}),It(yt,{label:`Selection β`,min:0,max:10,step:.2,value:dt,formatVal:e=>e.toFixed(1),onInput:e=>{dt=e,B?.setSelectionBeta?.(e)}});else if(V===`hh`){It(yt,{label:`Na⁺ Conductance g_Na`,min:0,max:200,step:5,value:ft,formatVal:e=>`${Math.round(e)} mS`,onInput:e=>{ft=e,B?.setGNa?.(e)}});let e=so(`div`,{className:`grid-2`}),t=so(`button`,{className:`btn primary`,type:`button`},`⚡ Stimulate`);t.addEventListener(`click`,()=>B?.triggerStimulus?.(),{signal:T});let n=so(`button`,{className:`btn danger`,type:`button`},`TTX Block (g_Na=0)`);n.addEventListener(`click`,()=>{ft=0,B?.setGNa?.(0),Lt()},{signal:T}),e.appendChild(t),e.appendChild(n),yt.appendChild(e)}else V===`morph`&&(It(yt,{label:`Active Speed v₀`,min:0,max:2.5,step:.05,value:pt,formatVal:e=>e.toFixed(2),onInput:e=>{pt=e,B?.setV0Propel?.(e)}}),It(yt,{label:`Chemotaxis Gain`,min:0,max:4,step:.1,value:mt,formatVal:e=>e.toFixed(1),onInput:e=>{mt=e,B?.setChemoGain?.(e)}}))}i.appendChild(yt),vt=so(`div`,{className:`tel-grid`}),i.appendChild(vt),_t=so(`canvas`,{className:`ws-scale-lab-plot`,width:280,height:112}),i.appendChild(_t)}function Rt(){let e=co(l(),d());if(c&&(c.classList.toggle(`active`,O),c.setAttribute(`aria-pressed`,O?`true`:`false`)),a){a.replaceChildren();let t=so(`div`,{className:`ws-scale-lab-hdr`});t.appendChild(so(`span`,{className:`ws-scale-lab-title`},`In-Volume Labs · ${e.regimeLabel}`)),xt=so(`span`,{className:`badge`},O?`${k}`:`3D Bench`),t.appendChild(xt),a.appendChild(t);let n=so(`div`,{className:`ws-scale-lab-chips`});for(let t of e.chips){let r=O&&k===t.domain&&A===t.modeId,i=so(`button`,{className:`btn ws-scale-lab-chip${t.primary?` cyan`:``}${r?` active`:``}`,type:`button`,"data-slab-domain":t.domain,"data-slab-mode":t.modeId},t.label);i.addEventListener(`click`,()=>{jt(t.domain,t.modeId,{snapScale:!e.autoActivate,syncPart:!0,focusDock:!0})},{signal:T}),n.appendChild(i)}if(O){let e=so(`button`,{className:`btn ws-scale-lab-chip`,type:`button`,"data-slab-off":`1`},`✕ Clear`);e.addEventListener(`click`,()=>Mt(),{signal:T}),n.appendChild(e)}a.appendChild(n)}if(o){o.replaceChildren();let t=O||M&&e.autoActivate;if(o.classList.toggle(`hidden`,!t),t){o.appendChild(so(`span`,{className:`ws-vlab-label`},`${e.scaleLabel} In-Volume:`));for(let t of e.chips.slice(0,4)){let e=so(`button`,{className:`btn ws-vlab-btn${O&&k===t.domain&&A===t.modeId?` primary active`:t.primary?` cyan`:``}`,type:`button`,"data-slab-domain":t.domain,"data-slab-mode":t.modeId},t.label);e.addEventListener(`click`,()=>{jt(t.domain,t.modeId,{snapScale:!1,syncPart:!0,focusDock:!0})},{signal:T}),o.appendChild(e)}if(O){let e=so(`button`,{className:`btn ws-vlab-btn`,type:`button`,"data-slab-off":`1`,title:`Clear in-volume scale overlay`},`✕`);e.addEventListener(`click`,()=>Mt(),{signal:T}),o.appendChild(e)}}}}function zt({allowAutoActivate:e=!0}={}){if(ae||te)return;let t=co(l(),d());Rt(),!(!e||!M)&&t.regimeId!==ee&&(ee=t.regimeId,t.autoActivate&&t.primary?jt(t.primary.domain,t.primary.modeId,{snapScale:!1,syncPart:!0,focusDock:!0}):!t.autoActivate&&O&&Mt({silent:!0}))}function Bt(e){return M=!!e,s&&(s.checked=M),ee=null,M&&zt({allowAutoActivate:!0}),M}function Vt(e,t){return e===`Z`?(oe=Math.max(1,Math.min(118,Math.round(Number(t)||26))),se=g(oe),jt(`materials`,A||`atomic-orbital`,{snapScale:!1,syncPart:!1})):e===`beta2`?(le=Math.max(0,Math.min(1.35,Number(t)||0)),Dt()):e===`n`?(me=Math.max(1,Math.min(6,Math.round(Number(t)||3))),Et()):e===`l`?(he=Math.max(0,Math.min(me-1,Math.round(Number(t)||0))),Et()):e===`m`?(ge=Math.max(-he,Math.min(he,Math.round(Number(t)||0))),Et()):e===`mdTempK`?xe=Math.max(20,Number(t)||300):e===`spinFieldB`?R=Number(t)||0:e===`orgTempK`?(Ne=Number(t)||300,je?.setTemperatureK?.(Ne)):e===`orgEsp`?Ie=!!t:e===`bioMemClipZ`?at=Number(t)||8:e===`bioMemEps`&&(it=Number(t)||1.85,B?.setHydrophobicCoupling?.(it)),Ft(),Ht()}function Ht(){let e=co(l(),d());return{active:O,ready:O&&!P&&(k===`nuclear`?!!E?.getState?.()?.hasSession:!!Pt()),domain:k,modeId:A,playing:j,autoByScale:M,regimeId:e.regimeId,scaleM:l(),hasRenderScene:k===`nuclear`?!!E?.getState?.()?.hasSession:!!Pt(),nuclear:k===`nuclear`&&E?.getState?.()||null,materials:k===`materials`?{Z:oe,A:se,orbN:me,orbL:he,orbM:ge,fissionBeta2:le,mdAtomCount:I?.atomCount||0,spinCount:Se?.spinCount||0,orbPointCount:ye?.pointCount||0}:null,organic:k===`organic`?{formula:De?.formula||null,atomCount:je?.atomCount||0,isSpatial:io.has(A),esp:Ie,showPi:Le}:null,life:k===`life`?{layer:V,species:Je?.speciesName||null,world:qe?.worldName||null,vivSolidVerts:et,beadCount:B?.beadCount||B?.residueCount||B?.populationCount||B?.agentCount||0}:null}}return s&&(s.checked=M,s.addEventListener(`change`,()=>Bt(!!s.checked),{signal:T})),c?.addEventListener(`click`,()=>{if(O)v?.();else{let e=co(l(),d()),t=e.primary||{domain:`materials`,modeId:`atomic-orbital`};jt(t.domain,t.modeId,{snapScale:!e.autoActivate,syncPart:!0,focusDock:!0})}},{signal:T}),Lt(),Rt(),{activate:jt,deactivate:Mt,isActive:()=>O,isNuclearActive:()=>!!(O&&k===`nuclear`&&E?.isActive?.()),getNuclearCameraPose:()=>E?E.getCameraPose():null,renderNuclearFrame:e=>O&&k===`nuclear`&&E?E.renderFrame(e):!1,triggerNuclearAction:e=>E?E.triggerAction(e):null,stepFrame:Nt,stepNow:async(e=1/60)=>{if(O&&k===`nuclear`&&E)return await E.stepNow(2),Ht();let t=j;j=!0;try{await Nt(e)}finally{j=t}return Ht()},recenterToCamera:()=>{ne=Math.max(1e-16,Number(l())||ne);let e=typeof u==`function`?u():null;Array.isArray(e)&&e.length>=3&&e.every(Number.isFinite)&&(N=[e[0],e[1],e[2]])},getRenderScene:Pt,getState:Ht,setParam:Vt,setAutoByScale:Bt,refreshForScaleAndPart:zt,syncTheme:()=>{O&&(k===`nuclear`?E?.syncTheme?.():Ft())},dispose(){ae=!0,Ct(),E?.dispose?.();try{de?.buffer?.destroy?.()}catch{}try{ye?.pointsBuffer?.destroy?.()}catch{}try{Ze?.destroy?.()}catch{}try{Qe?.destroy?.()}catch{}try{$e?.destroy?.()}catch{}}}}var fo=Object.freeze({id:`paper-light`,label:`Paper Light`,background:[236,234,227],surface:[244,242,236],surfaceStrong:[255,254,250],border:[148,160,152],text:[21,34,30],muted:[75,97,90],accent:[12,122,87],onAccent:[255,255,255],isLight:!0,success:[22,128,72],warning:[180,83,9],danger:[185,28,28]}),po=Object.freeze({id:`section9`,label:`Section 9`,background:[7,13,20],surface:[10,17,28],surfaceStrong:[16,26,42],border:[54,118,102],text:[230,244,240],muted:[143,178,170],accent:[86,240,184],onAccent:[4,16,13],isLight:!1,success:[75,232,154],warning:[245,158,11],danger:[248,113,113]});function mo(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function ho(e,t=2){return Number.isFinite(e)?Number(e).toFixed(t):`0`}function go(e,t){let n=Number(e);if(!Number.isFinite(n))return`0 ${t}`;let r=Math.abs(n);return r>=1e21?`${n.toExponential(2)} ${t}`:r>=0xde0b6b3a7640000?`${(n/0xde0b6b3a7640000).toFixed(2)} E${t}`:r>=0x38d7ea4c68000?`${(n/0x38d7ea4c68000).toFixed(2)} P${t}`:r>=0xe8d4a51000?`${(n/0xe8d4a51000).toFixed(2)} T${t}`:r>=1e9?`${(n/1e9).toFixed(2)} G${t}`:r>=1e6?`${(n/1e6).toFixed(2)} M${t}`:r>=1e3?`${(n/1e3).toFixed(2)} k${t}`:`${n.toFixed(r<10?2:1)} ${t}`}function _o(e){return go(e,`J`)}function vo(e){let t=Number(e);return!Number.isFinite(t)||t<=0?`0 g TNT`:t>=0xedd5369bd8000?`${(t/0xedd5369bd8000).toFixed(t>=0x94a54221670000?1:2)} Mt TNT`:t>=4184e9?`${(t/4184e9).toFixed(t>=4184e11?0:t>=4184e10?1:2)} kt TNT`:t>=4184e6?`${(t/4184e6).toFixed(t>=4184e7?1:2)} t TNT`:t>=4184e3?`${(t/4184e3).toFixed(t>=4184e4?1:2)} kg TNT`:`${(t/4184).toFixed(t>=41840?0:1)} g TNT`}function yo(e){return qt(e).groups.length}async function bo(){let e=l({labId:`workshop`});vn();let t=document.getElementById(`ws-canvas`);if(!t)throw Error(`Missing #ws-canvas`);function n(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(1,Math.round(e.width*n)),i=Math.max(1,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}n();let r=new AbortController,i=r.signal,{device:a}=await k({label:`ulg-workshop`,xrCompatible:!0});a.addEventListener(`uncapturederror`,e=>{console.error(`[ulg-workshop-gpu-error]`,e?.error?.message||e)},{signal:i});let o=ya(a,t),s=On(),c=e=>document.getElementById(e),d=c(`btn-mode-build`),f=c(`btn-mode-sim`),m=c(`btn-sim-play`),h=c(`btn-sim-step`),g=c(`btn-sim-reset`),_=c(`btn-cam-zoom-in`),v=c(`btn-cam-zoom-out`),y=c(`btn-cam-frame`),b=c(`btn-open-law-graph`),x=c(`btn-workshop-labs`),S=c(`btn-workshop-mp`),C=c(`ws-scale-lab-strip`),w=c(`chk-scale-auto-lab`),T=c(`ws-viewport-lab-strip`),E=c(`btn-workshop-xr`),A=c(`embedded-deploy-bar`),j=c(`embedded-planet-chip`),M=c(`btn-deploy-to-world`),ee=c(`btn-theme-toggle`),te=c(`btn-mobile-parts`),N=c(`btn-mobile-insp`),P=c(`btn-close-left`),oe=c(`btn-close-right`),pe=c(`mobile-backdrop`),me=c(`panel-left`),ve=c(`panel-right`),I=c(`sel-preset`),be=c(`btn-load-preset`),xe=c(`btn-empty-canvas`),L=c(`link-preset-direct`),Se=c(`link-preset-sim`),Ce=c(`btn-copy-preset-link`),we=c(`preset-desc`),R=c(`sel-add-mat`),Te=c(`sel-add-isotope`),Ee=c(`sel-add-polytope`),De=c(`btn-open-add-mat-selector`),Oe=c(`btn-add-polytope-mesh`),z=c(`chk-grid-snap`),ke=c(`lbl-grid-snap`),je=c(`rng-working-scale`),Me=c(`scale-level-badge`),Pe=c(`scale-regime-bar`),Fe=c(`scale-atlas-readout`),Ie=c(`btn-scale-focus`),Le=c(`btn-tool-box-select`),Re=c(`ws-marquee-box`),ze=c(`ws-marquee-badge`),Be=c(`inspector-sel-badge`),Ve=c(`btn-snap-concentric`),He=c(`btn-snap-flush`),Ue=c(`parts-list`),Ge=c(`parts-count-badge`),B=c(`btn-weld-selected`),V=c(`btn-unweld-selected`),H=c(`btn-copy-part`),ot=c(`btn-paste-part`),ct=c(`btn-dup-part`),ht=c(`btn-del-part`),wt=c(`inp-tpl-name`),Et=c(`btn-save-tpl`),kt=c(`btn-distill-eshkol`),At=c(`eshkol-status`),It=c(`tpl-list`),zt=c(`btn-export-json`),Ht=c(`btn-import-json`),Wt=c(`json-io-box`),Kt=c(`txt-json-io`),Jt=c(`btn-apply-import`),Xt=c(`btn-close-json`),Zt=c(`no-sel-msg`),$t=c(`part-form`),sn=c(`inp-part-name`),Cn=c(`sel-part-shape`),Fn=c(`sel-part-mat`),Ln=c(`sel-part-isotope`),Xn=c(`sel-part-polytope`),tr=c(`btn-open-part-mat-selector`),nr=c(`btn-apply-polytope-habit`),lr=c(`mat-physics-readout`),dr=c(`chk-part-static`),hr=c(`inp-part-weld`),gr=c(`inp-px`),_r=c(`inp-py`),vr=c(`inp-pz`),yr=c(`inp-sx`),br=c(`inp-sy`),xr=c(`inp-sz`),Sr=c(`inp-rx`),Cr=c(`inp-ry`),wr=c(`inp-rz`),Tr=c(`inp-inner`),Er=c(`inp-teeth`),Dr=c(`inp-temp`),Or=c(`inp-density`),kr=c(`inp-wz`),Ar=c(`inp-mx`),jr=c(`inp-my`),Mr=c(`inp-mz`),Nr=c(`inp-coil`),Pr=c(`sel-cavity`),Fr=c(`row-shape-extras`),Ir=c(`field-inner`),Lr=c(`field-teeth`),Rr=c(`row-em-mag`),zr=c(`row-em-coil-cavity`),Br=c(`field-coil`),Vr=c(`field-cavity`),Hr=c(`sel-env`),Ur=c(`sel-overlay`),Wr=c(`chk-env-floor`),Gr=c(`chk-env-gravity`),Kr=c(`tab-btn-inspector`),qr=c(`tab-btn-law-graph`),Jr=c(`tab-btn-em`),Yr=c(`tab-btn-scale-lab`),Xr=c(`tab-law-count`),Zr=c(`tab-em-badge`),Qr=c(`tab-scale-lab-badge`),$r=c(`em-card-badge`),ei=c(`scale-lab-card-badge`),ti=c(`card-inspector`),ni=c(`card-law-graph`),ri=c(`card-em-sensor`),ii=c(`card-scale-lab`),ai=c(`workshop-em-sensor-mount`),oi=c(`workshop-scale-lab-mount`),si=c(`law-graph-entity-badge`),ci=c(`btn-expand-law-graph`),li=c(`law-graph-svg`),ui=c(`law-graph-detail`),di=c(`rng-sim-dt`),fi=c(`val-sim-dt`),pi=c(`dt-presets`),mi=c(`inp-sim-dt`),hi=c(`hud-mode`),gi=c(`hud-bodies`),_i=c(`hud-scale`),vi=c(`hud-physics`),yi=c(`hud-yield`),Si=c(`hud-em`),Ci=c(`hud-fps`),wi=c(`hud-track`),Ti=c(`hud-track-zoom`),Ei=c(`toast-msg`),Di=c(`tel-ke`),Oi=c(`tel-vel`),ki=c(`tel-temp`),Ai=c(`tel-contacts`),ji=c(`tel-em`),Mi=c(`tel-tau`),Ni=c(`tel-fvm`),Pi=c(`tel-nuc`),Fi=c(`card-eshkol-live-law`),Ii=c(`workshop-eshkol-live-law-mount`),Li=c(`workshop-eshkol-law-readout`);I.replaceChildren();let Ri=mo(`optgroup`,{label:`Lab-Scale Emergent Machines (1–9 · 1 m)`}),zi=mo(`optgroup`,{label:`40-OOM Scale-Ladder & ICF Defaults (10–18 · 6 nm → 200 Mpc)`}),Bi=mo(`optgroup`,{label:`Nuclear Infrastructure Facilities (5 Facilities · 19 Regimes)`});s.forEach((e,t)=>{let n=mo(`option`,{value:e.id},e.name);t<9?Ri.appendChild(n):zi.appendChild(n)});for(let e of Ae)Bi.appendChild(mo(`option`,{value:`nuclear:${e.id}`},`[${e.facility.toUpperCase()}] ${e.name}`));I.appendChild(Ri),zi.childElementCount>0&&I.appendChild(zi),Bi.childElementCount>0&&I.appendChild(Bi);function Wi(e,{includeAuto:t=!1}={}){if(!e)return;let n=e.value;e.replaceChildren(),t&&e.appendChild(mo(`option`,{value:``},`Auto (By Shape)`));let r=new Set,i=le();if(i.length>0){let t=mo(`optgroup`,{label:`Custom User Compounds & Molecules`});for(let e of i)r.add(e.key),t.appendChild(mo(`option`,{value:e.key},`${e.name} (${e.displayFormula})`));e.appendChild(t)}let a=mo(`optgroup`,{label:`Curated Engineering & Physics Materials`});for(let e of se)r.has(e.key)||(r.add(e.key),a.appendChild(mo(`option`,{value:e.key},e.label)));e.appendChild(a);let o=mo(`optgroup`,{label:`All Gate 1 Elements (Z = 1..118)`});for(let e=1;e<=118;e+=1){let t=p(e);!t||r.has(t)||o.appendChild(mo(`option`,{value:t},`Z=${e} · ${t}`))}e.appendChild(o),n&&Array.from(e.options).some(e=>e.value===n)&&(e.value=n)}function Gi(e,t,n=null){if(!e)return;if(e.replaceChildren(),!t){e.appendChild(mo(`option`,{value:``},`Auto (Default Crystal)`)),e.value=``,e.disabled=!0;return}e.disabled=!1;let r=F(t),i=r.suggestedStructureId||`fcc-A1`;if(e.appendChild(mo(`option`,{value:``},`Auto (${i})`)),r.knownPolymorphs.length>0){let t=mo(`optgroup`,{label:`Known Polymorphs (${r.materialKey})`});for(let e of r.knownPolymorphs)t.appendChild(mo(`option`,{value:e.id},`${e.label} [${e.structure.spaceGroup.symbol}]`));e.appendChild(t)}let a=mo(`optgroup`,{label:`All Ice9 Polytopes (What-If)`});for(let e of r.whatIfPolytopes)a.appendChild(mo(`option`,{value:e.id},e.label));e.appendChild(a),e.value=ce(n)||``}function Ki(e,t,n=null){if(!e)return;if(e.replaceChildren(),e.appendChild(mo(`option`,{value:``},`Natural / Standard`)),!t){e.value=``,e.disabled=!0;return}e.disabled=!1;let r=ne(t),i=ie(t,n),a=!1;for(let t of r)t.isotope===i&&(a=!0),e.appendChild(mo(`option`,{value:t.isotope},t.label));i&&!a&&e.appendChild(mo(`option`,{value:i},`${i} (Custom Gate 1)`)),e.value=i||``}Cn.replaceChildren();for(let e of Tt)Cn.appendChild(mo(`option`,{value:e},e));Wi(Fn,{includeAuto:!1}),Wi(R,{includeAuto:!0}),Ki(Te,R?.value||``,null),Gi(Ee,R?.value||``,null),Hr.replaceChildren();for(let e of Object.values(ar))Hr.appendChild(mo(`option`,{value:e.id},e.label));let qi=Je(window.location.search,window.location.hash,s,`electric-motor-cart`),Ji=qi.startEmpty,Yi=!1,U=`build`,Xi=!0,Zi=ur(qi.simDtSec??.016666666666666666,{allowExtended:!0}),Qi=!!qi.hasCustomDt,$i=null,ea=!1,ta=0,na=!1,ra=Promise.resolve(),ia=!1,aa=!1;function oa(e){ta+=1,ea=!0;let t=ra.catch(()=>{}).then(async()=>aa||ia?null:e());return ra=t.catch(()=>{}).finally(()=>{ta=Math.max(0,ta-1),ea=ta>0}),t}let sa=`orbit`,ca=0,la=qi.emSensor?ye(qi.emSensor.log10LambdaMin,qi.emSensor.log10LambdaMax,{active:qi.emSensor.active,preset:qi.emSensor.preset,gain:qi.emSensor.gain}):he(),ua=null,da=typeof window<`u`?new URLSearchParams(window.location?.search||``):null,fa=da?da.get(`emlines`):null,pa={enabled:!!(fa&&fa!==`0`&&fa!==`false`),mode:fa===`b`||fa===`j`||fa===`both`?fa:`both`},ma=!!(da&&(da.get(`lights`)===`off`||da.get(`darkroom`)===`1`)),ha=!(da&&(da.get(`bblights`)===`off`||da.get(`bblights`)===`0`)),ga=1,_a=1,va=!1,W=null,Sa=-1,Ca=Gt(),Aa=Rn({urlOpts:qi,savedTemplates:Ca,storedActiveTemplateId:st()}),ja=Aa.templateId,Ma=Aa.pendingIdbTemplateId,Na=!1,Pa=Aa.template?JSON.stringify(mt(Aa.template)):null,Ia=Number(Aa.template?.savedAtMs)||0,La=Promise.resolve();function Ra(e){let t=La.then(e,e);return La=t.then(()=>void 0,()=>void 0),t}let za=ga;function Va(){try{let e=window.localStorage?.getItem?.(cr);return e?Yt(e):null}catch{return null}}let Ha=Va(),Ua=0,G=Ji?mt({id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[],workingScaleM:qi.hasCustomScale?qi.workingScaleM:null}):Aa.template?mt(Aa.template):mt(qi.resolvedPreset||s[0]);!qi.hasCustomDt&&Aa.template&&Number.isFinite(G.simDtSec)&&G.simDtSec>0&&(Zi=ur(G.simDtSec,{allowExtended:!0}),Qi=!0);let Wa=on(qi.hasCustomScale?qi.workingScaleM:G.workingScaleM??1),K=yt(G),q=null,J=G.parts.length>0?0:-1,Ga=-1,Ka=J,qa=!1,Y=new Set(J>=0?[J]:[]),Ja=null,Ya=null,Xa=!0,Qa=0,$a=null,X=performance.now(),eo=60,no=0,ro=null,io=null,ao=new URL(`./service-assets/eshkol/ulg_mpm_emitter.mjs`,document.baseURI).href,oo=new URL(`./service-assets/eshkol/vm`,document.baseURI).href;function so(){return ro||aa||!Ii||(ro=D(Ii,{emitterUrl:ao,vmBaseUrl:oo,getGpuDevice:()=>aa||ia?null:a,onCompiled(e){if(!e||e.ok!==!0||e.wgslErrors!==0||typeof e.wgsl!=`string`||e.wgsl.trim().length===0||!e.lawHashSha256)return;let t=Number(e.coupling?.bulkModulusFactor),n=Number(e.coupling?.thermalAlphaFactor),r=Number.isFinite(t)&&t>0?Math.min(10,Math.max(.1,t)):1,i=Number.isFinite(n)&&n>0?Math.min(10,Math.max(.1,n)):1,a=Number.isFinite(Number(e.compileMs))?Number(e.compileMs):0,o=Object.freeze({bulkModulusFactor:r,thermalAlphaFactor:i});io=Object.freeze({lawHashSha256:String(e.lawHashSha256),wgslHashSha256:String(e.wgslHashSha256||``),wgslChars:e.wgsl.length,coupling:o,compileMs:a,schemaVersion:String(e.schema||`ulg2.view.eshkol-live-law-panel.v1`)}),Li&&(Li.textContent=`law: ${io.lawHashSha256.slice(0,10)} | k_eff=${r.toFixed(2)}x | alpha=${i.toFixed(2)}x (${a.toFixed(1)} ms)`)}})),ro}Fi&&(Fi.addEventListener(`toggle`,()=>{Fi.open&&so()},{signal:i}),Fi.querySelector(`summary`)?.addEventListener(`click`,()=>{Fi.open||so()},{signal:i}),Fi.open&&so());let Z={yaw:.62,pitch:.42,distance:2.65,target:[0,.55,0]};function lo(){let e=q?.scaleChart||K?.scaleChart;return(!e||e.isIdentityChart!==!1)&&G.floorEnabled!==!1&&Wa>=.02&&Wa<=5e3}function bo(){return Wa>=.25&&Wa<=4?.05:.05*10**Math.round(Math.log10(on(Wa)))}function xo(){let e=Math.max(1e-16,Number.isFinite(Z.distance)?Z.distance:2.65);return{threshold:e*.032,length:e*.168}}function So(){return _n}function Co(){return Un}function wo(){if(Number.isFinite(Z.yaw)||(Z.yaw=.62),Number.isFinite(Z.pitch)||(Z.pitch=.42),Eo?.isNuclearActive?.()){Z.pitch=Math.max(-1.45,Math.min(1.45,Z.pitch)),Z.distance=pr(Number.isFinite(Z.distance)?Z.distance:18,220,.5),!Array.isArray(Z.target)||Z.target.length<3?Z.target=[0,0,0]:(Z.target[0]=Number.isFinite(Z.target[0])?Math.max(-80,Math.min(80,Z.target[0])):0,Z.target[1]=Number.isFinite(Z.target[1])?Math.max(-25,Math.min(25,Z.target[1])):0,Z.target[2]=Number.isFinite(Z.target[2])?Math.max(-80,Math.min(80,Z.target[2])):0);return}let e=lo();Z.pitch=Math.max(e?.06:-1.48,Math.min(1.48,Z.pitch)),Z.distance=pr(Number.isFinite(Z.distance)?Z.distance:2.65*Wa,_n,Un),!Array.isArray(Z.target)||Z.target.length<3?Z.target=[0,.55*Wa,0]:(Number.isFinite(Z.target[0])||(Z.target[0]=0),Number.isFinite(Z.target[1])||(Z.target[1]=.55*Wa),Number.isFinite(Z.target[2])||(Z.target[2]=0),e?Z.target[1]=Math.max(.05,Z.target[1]):(Z.target[0]=Math.max(-et,Math.min(et,Z.target[0])),Z.target[1]=Math.max(-et,Math.min(et,Z.target[1])),Z.target[2]=Math.max(-et,Math.min(et,Z.target[2]))))}function To(){let e=document.documentElement,t=e.getAttribute(`data-ulg-theme`);return t===`paper-light`||t===`paper`||e.getAttribute(`data-ulg-theme-mode`)===`light`}let Eo=null,Do=!1;function Oo(){let e=To();ee.setAttribute(`aria-pressed`,e?`true`:`false`);let t=document.querySelector(`meta[name="theme-color"]`);t&&t.setAttribute(`content`,e?`#eceae3`:`#070d14`),Eo?.syncTheme?.()}let ko=new MutationObserver(()=>Oo());ko.observe(document.documentElement,{attributes:!0,attributeFilter:[`data-ulg-theme`,`data-ulg-theme-mode`]}),Oo();let Ao=null;a.lost.then(e=>{aa||(ia=!0,Ao?.abort(),Ao=null,Qs(!1),$s(),U===`simulate`&&tc(`build`),Ci.textContent=`GPU LOST`,Q(`WebGPU device lost (${e?.reason||`unknown`}). Reload to recover.`,6e3))}).catch(()=>{});function Q(e,t=2400){Ei.textContent=String(e),Ei.classList.remove(`hidden`),$a&&clearTimeout($a),$a=setTimeout(()=>{Ei.classList.add(`hidden`)},t)}let jo=null;function Mo({restoreFocus:e=!0}={}){if(!Wt||Wt.classList.contains(`hidden`))return;let t=Wt.contains(document.activeElement);Wt.classList.add(`hidden`),e&&t&&jo&&typeof jo.focus==`function`&&jo.focus()}function No({restoreFocus:e=!0}={}){let t=me.classList.contains(`mobile-open`),n=ve.classList.contains(`mobile-open`),r=document.activeElement,i=me.contains(r),a=ve.contains(r),o=!r||r===document.body||r===document.documentElement;me.classList.remove(`mobile-open`),ve.classList.remove(`mobile-open`),pe?.classList.add(`hidden`),te.setAttribute(`aria-expanded`,`false`),N.setAttribute(`aria-expanded`,`false`),e&&window.innerWidth<=980&&(t||n)&&(i||a||o)&&((i||t)&&!a?te.focus?.():(a||n)&&N.focus?.())}function Po(){let e=me.classList.contains(`mobile-open`),t=ve.classList.contains(`mobile-open`);pe?.classList.toggle(`hidden`,!e&&!t),te.setAttribute(`aria-expanded`,e?`true`:`false`),N.setAttribute(`aria-expanded`,t?`true`:`false`)}function Fo(){if(W){t.style.cursor=W.kind===`interact`||W.kind===`marquee-or-click`?`crosshair`:`grabbing`;return}U===`simulate`&&sa!==`orbit`||U===`build`&&qa&&$?.getSelectionMode?.()===`body`?t.style.cursor=`crosshair`:U===`build`&&Sa>=0?t.style.cursor=`pointer`:t.style.cursor=`grab`}function Io(){Re?.classList.add(`hidden`)}function Lo({releaseCapture:e=!0}={}){if(e&&W&&W.pointerId!==void 0&&W.pointerType!==`touch`)try{t.hasPointerCapture?.(W.pointerId)&&t.releasePointerCapture(W.pointerId)}catch{}W=null,Io(),q&&q.setInteraction(null),Fo()}function Ro(){Number.isFinite(Z.yaw)||(Z.yaw=.62),Number.isFinite(Z.pitch)||(Z.pitch=.42);let e=Math.log10(on(Wa)),t=G.parts.filter(t=>{let n=Math.max(Ze,t.scale[0],t.scale[1],t.scale[2]);return Math.abs(Math.log10(n/.14)-e)<=1.25});if(t.length>0){let e=1/0,n=-1/0,r=1/0,i=-1/0,a=1/0,o=-1/0;for(let s of t)e=Math.min(e,s.pos[0]-s.scale[0]),n=Math.max(n,s.pos[0]+s.scale[0]),r=Math.min(r,s.pos[1]-s.scale[1]),i=Math.max(i,s.pos[1]+s.scale[1]),a=Math.min(a,s.pos[2]-s.scale[2]),o=Math.max(o,s.pos[2]+s.scale[2]);Z.target=[.5*(e+n),.5*(r+i),.5*(a+o)],Z.distance=Math.max(Wa*.6,Math.hypot(n-e,i-r,o-a))*1.65}else Z.target=Wa>=1e6?[0,0,0]:[0,.55*Wa,0],Z.distance=2.85*Wa;wo()}function zo({smooth:e=!1}={}){if(Number.isFinite(Z.yaw)||(Z.yaw=.62),Number.isFinite(Z.pitch)||(Z.pitch=.42),U===`simulate`&&Ja){let t=Is(Ja);if(t){Ja.lastPos=[...t.pos],Ja.boundRSi=t.boundRSi;let n=pr(Math.max(lo()?.55:t.boundRSi*3.8,t.boundRSi*3.8),_n,Un);e?Ya=n:(Z.target=[...t.pos],Z.distance=n,Ya=null,wo(),Uo({syncUrl:!1}));return}}if(U===`simulate`&&q){let e=q.compiled||K,t=q.getTelemetry?.(),n=Number.isFinite(e?.scaleChart?.chartScaleM)&&e.scaleChart.chartScaleM>0?e.scaleChart.chartScaleM:1,r=1/0,i=-1/0,a=1/0,o=-1/0,s=1/0,c=-1/0,l=0,u=Array.isArray(e?.subPrims)?e.subPrims:[],d=Array.isArray(t?.bodies)?t.bodies:[];for(let e=0;e<u.length;e+=1){let t=u[e],f=d[t.bodyIdx];if(!f||Number.isFinite(f.intactFrac)&&f.intactFrac<.05)continue;let p=Ea(t,f,{chartScaleM:n});if(!p)continue;let m=p.boundRSi;r=Math.min(r,p.pos[0]-m),i=Math.max(i,p.pos[0]+m),a=Math.min(a,p.pos[1]-m),o=Math.max(o,p.pos[1]+m),s=Math.min(s,p.pos[2]-m),c=Math.max(c,p.pos[2]+m),l+=1}let f=Array.isArray(e?.selfGravitatingHydroParts)?e.selfGravitatingHydroParts:[];for(let e=0;e<f.length;e+=1){let n=Da(f[e],e,f,t?.stellarHydro||null,t?.simTimeS||0,G.parts);if(!n)continue;let u=n.boundRSi;r=Math.min(r,n.pos[0]-u),i=Math.max(i,n.pos[0]+u),a=Math.min(a,n.pos[1]-u),o=Math.max(o,n.pos[1]+u),s=Math.min(s,n.pos[2]-u),c=Math.max(c,n.pos[2]+u),l+=1}if(l>0&&Number.isFinite(r)){let e=Math.hypot(i-r,o-a,c-s);lo()?(Z.target=[.5*(r+i),Math.max(.25,.5*(a+o)),.5*(s+c)],Z.distance=pr(Math.max(1.6,Math.min(12,Math.max(.9,e)*1.55)))):(Z.target=[.5*(r+i),.5*(a+o),.5*(s+c)],Z.distance=pr(Math.max(Ze,e)*1.35,So(),Co())),wo(),Uo({syncUrl:!1});return}}if(!G.parts.length){Z.target=[0,.35*Wa,0],Z.distance=2.4*Wa,wo();return}let t=1/0,n=0;for(let e of G.parts){let r=Math.max(Ze,e.scale[0],e.scale[1],e.scale[2]);r<t&&(t=r),r>n&&(n=r)}let r=G.parts,i=K?.scaleChart,a=K?.domainMaxM&&K?.domainMinM?Math.max(K.domainMaxM[0]-K.domainMinM[0],K.domainMaxM[2]-K.domainMinM[2]):0,o=K?.assemblyBoundsMaxM&&K?.assemblyBoundsMinM?Math.max(K.assemblyBoundsMaxM[0]-K.assemblyBoundsMinM[0],K.assemblyBoundsMaxM[2]-K.assemblyBoundsMinM[2]):0;if(n/Math.max(1e-16,t)>1e5){let e=[...Y].map(e=>G.parts[e]).filter(Boolean);if(e.length>0)r=e;else{let e=Math.log10(on(Wa)),t=G.parts.filter(t=>{let n=Math.max(Ze,t.scale[0],t.scale[1],t.scale[2]);return Math.abs(Math.log10(n/.14)-e)<=3});t.length>0&&(r=t)}}else if(i?.isIdentityChart&&a>0&&o>Math.max(30,a*4)){let e=.5*(K.domainMinM[0]+K.domainMaxM[0]),t=.5*(K.domainMinM[2]+K.domainMaxM[2]),n=Math.max(4.5,a*1.4),i=G.parts.filter(r=>Math.hypot(r.pos[0]-e,r.pos[2]-t)<=n);i.length>0&&(r=i)}let s=1/0,c=-1/0,l=1/0,u=-1/0,d=1/0,f=-1/0;for(let e of r)s=Math.min(s,e.pos[0]-e.scale[0]),c=Math.max(c,e.pos[0]+e.scale[0]),l=Math.min(l,e.pos[1]-e.scale[1]),u=Math.max(u,e.pos[1]+e.scale[1]),d=Math.min(d,e.pos[2]-e.scale[2]),f=Math.max(f,e.pos[2]+e.scale[2]);let p=Math.hypot(c-s,u-l,f-d);lo()?(Z.target=[.5*(s+c),Math.max(.25,.5*(l+u)),.5*(d+f)],Z.distance=pr(Math.max(1.6,Math.min(12,Math.max(.9,p)*1.55)))):(Z.target=[.5*(s+c),.5*(l+u),.5*(d+f)],Z.distance=pr(Math.max(Ze,p)*1.65,So(),Co())),wo(),Uo({syncUrl:!1})}function Bo(e=null,t=void 0){let n=t===void 0?ja:t,r=e||(s.some(e=>e.id===I?.value)?I.value:null)||(s.some(e=>e.id===G.id)?G.id:s[0]?.id||`electric-motor-cart`),i=window.location.search;L&&L.setAttribute(`href`,ir({presetId:n?null:r,templateId:n||null,sim:!1,dtSec:Zi,emSensor:la,baseSearch:i})),Se&&Se.setAttribute(`href`,ir({presetId:n?null:r,templateId:n||null,sim:!0,dtSec:Zi,emSensor:la,baseSearch:i}))}function Vo(){let e=Dn(Wa),t=e>0?`+${e}`:String(e),n=Xe(Wa,2),r=xt(Wa),i=K?.scaleChart,a=i?.activeChartCount||1,o=i?.spanOrdersOfMagnitude||0;if(Me&&(Me.textContent=`L=${t} · ${n}`),je&&(je.value=Math.log10(on(Wa)).toFixed(1)),Fe){let e=o>.1?` · ${o.toFixed(1)} OOM (L=${i.minPartLevel}..${i.maxPartLevel})`:` · 0.0 OOM`;Fe.textContent=`${r} · ${a} chart${a===1?``:`s`}${e}`}if(_i&&(_i.textContent=a>1?`SS: L=${t} · ${n} (${a} charts · ${o.toFixed(1)} OOM)`:`SS: L=${t} · ${n}`),ke&&(ke.textContent=`Gizmo Snap ${Xe(bo(),2)}`),Pe){let e=Math.log10(on(Wa)),t=null,n=1/0;for(let r of Pe.querySelectorAll(`button[data-scale-m]`)){let i=Number(r.getAttribute(`data-scale-m`));if(!Number.isFinite(i)||i<=0)continue;let a=Math.abs(Math.log10(i)-e);a<n&&(n=a,t=r)}for(let e of Pe.querySelectorAll(`button[data-scale-m]`)){let r=e===t&&n<=.9;e.classList.toggle(`active`,r),e.setAttribute(`aria-pressed`,r?`true`:`false`)}}Eo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),ks()}function Ho(){$i&&clearTimeout($i),$i=setTimeout(()=>{$i=null,aa||Go({})},240)}function Uo({syncUrl:e=!1}={}){let t=Number.isFinite(Z.distance)&&Z.distance>0?Z.distance:2.65,n=q?.scaleChart||K?.scaleChart,r=!n||n.isIdentityChart!==!1,i=t>=.45&&t<=48&&r?1:on(t/2.65),a=Math.log10(on(Wa)),o=Math.log10(on(i));return Math.abs(o-a)<.015&&i===Wa?Wa:(Wa=i,(G.parts.length===0||!r)&&(Math.abs(o)>.05?G.workingScaleM=Wa:delete G.workingScaleM),Vo(),Qo({autoAdoptDefault:U===`build`}),Do||Eo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),e?Go({}):Ho(),Wa)}function Wo(e,{focusCamera:t=!1,syncUrl:n=!0}={}){return Wa=on(e),Math.abs(Math.log10(Wa))>.05?G.workingScaleM=Wa:delete G.workingScaleM,ss(),t?Ro():wo(),Vo(),Qo({autoAdoptDefault:U===`build`}),Do||Eo?.refreshForScaleAndPart?.({allowAutoActivate:!0}),n&&Go({}),Wa}function Go({presetId:e=void 0,templateId:t=void 0,empty:n=void 0,sim:r=void 0}={}){if(Yi)return;let i=t===void 0?(t===void 0&&e===void 0&&!ja&&Ma&&!Na?Ma:null)||(e==null&&(ja||G.parts.length>0)?ja:null):t,a=n===void 0?!i&&G.parts.length===0:!!n,o=i?null:e===void 0?s.some(e=>e.id===G.id)?G.id:null:e,c=r===void 0?U===`simulate`:!!r,l=es?es.getStatus():null;try{let e=en(window.location.href,{presetId:o,templateId:i,empty:a,sim:c,dtSec:Zi,scaleM:Wa,emSensor:la,roomId:l?.connected?l.roomId:``,relayUrl:l?.connected?l.relayUrl:``,benchMode:l?.connected?l.workMode:`shared`});e!==window.location.href&&window.history.replaceState(null,``,e)}catch{}Bo(o,i)}function Ko(){let e=q?.selfGravitatingHydro?.config||K?.selfGravitatingHydroConfig,t=q?.scaleChart||K?.scaleChart;if(e&&Number.isFinite(e.boundingRadiusM)&&e.boundingRadiusM>0){let n=t&&!t.isIdentityChart&&Number.isFinite(t.chartScaleM)&&t.chartScaleM>0?t.chartScaleM:0;return on(Math.max(e.boundingRadiusM*2,n))}return t&&!t.isIdentityChart&&Number.isFinite(t.chartScaleM)&&t.chartScaleM>0?on(Math.max(Wa,t.chartScaleM)):G.parts.length>0&&t&&t.isIdentityChart?1:on(Wa)}let qo=$e(Ko());!qi.hasCustomDt&&!qo.isLab&&(Zi=qo.defaultS);function Jo(e){let t=Math.log(qo.minS),n=Math.log(qo.maxS),r=Math.max(qo.minS,Math.min(qo.maxS,Number(e)||qo.defaultS));return Math.round((Math.log(r)-t)/Math.max(1e-6,n-t)*1e3)}function Yo(e){let t=Math.log(qo.minS),n=Math.log(qo.maxS),r=Math.max(0,Math.min(1,Number(e)/1e3));return ur(Math.exp(t+r*(n-t)),{allowExtended:!0})}function Xo(){if(!pi)return;let e=Array.from(pi.querySelectorAll(`button`)),t=qo.presets||[];for(let n=0;n<e.length&&n<t.length;n+=1){let r=e[n],i=t[n];r.textContent=i.label,r.title=i.title,r.setAttribute(`data-dt-s`,String(i.dtS)),i.dtMs==null?r.removeAttribute(`data-dt-ms`):r.setAttribute(`data-dt-ms`,String(i.dtMs))}di&&di.setAttribute(`aria-label`,`Simulation Time Step dt (${sr(qo.minS)} to ${sr(qo.maxS)})`)}function Zo(){if(fi&&(fi.textContent=Bt(Zi)),di&&(di.value=String(Jo(Zi))),mi&&document.activeElement!==mi&&(mi.value=nt(Zi)),pi)for(let e of pi.querySelectorAll(`button`)){let t=e.getAttribute(`data-dt-s`),n=e.getAttribute(`data-dt-ms`),r=t===null?n===null?NaN:Number(n)*.001:Number(t),i=Number.isFinite(r)&&r>0&&Math.abs(Math.log(Zi/r))<.08;e.classList.toggle(`active`,i),e.setAttribute(`aria-pressed`,i?`true`:`false`)}}function Qo({autoAdoptDefault:e=!1,forceReset:t=!1}={}){let n=(q?.icfHydro||K?.activePhysics?.icfRadiationHydro)&&!K?.activePhysics?.selfGravitatingHydro?Object.freeze({regimeId:`icf-ns`,isLab:!1,minS:1e-11,maxS:5e-9,defaultS:1e-10,presets:Object.freeze([Object.freeze({label:`50ps`,dtS:5e-11,dtMs:null,title:`50 ps ultra slow-motion (ablation front)`}),Object.freeze({label:`100ps`,dtS:1e-10,dtMs:null,title:`100 ps per step (ICF implosion & bang time)`}),Object.freeze({label:`0.5ns`,dtS:5e-10,dtMs:null,title:`0.5 ns per step`}),Object.freeze({label:`1ns`,dtS:1e-9,dtMs:null,title:`1.0 ns per step (fast post-ignition blast)`})])}):$e(Ko()),r=n.regimeId!==qo.regimeId;qo=n,(r||t)&&(Xo(),(e&&!Qi||t)&&(Zi=n.defaultS)),Zo()}function $o(e,{syncUrl:t=!0,pin:n=!0}={}){let r=ur(e,{allowExtended:!0});return Zi=r,n&&(Qi=!0),(r<qo.minS||r>qo.maxS)&&(qo=Object.freeze({...qo,minS:Math.min(qo.minS,r),maxS:Math.max(qo.maxS,r)})),Zo(),t&&Go({}),Zi}Xo(),Zo();let es=null,ts=null,ns=null,rs=!1,is=0,as=0;function os(e,t=null){if(!e||!vi)return;let n=t?.activePhysicsLive||e.activePhysics||{},r=e.activePhysics||{},i=[];if(n.icfRadiationHydro&&i.push(`X-RAY RAD`,n.icfRadiationHydro&&!r.icfRadiationHydro?`ICF-HYDRO⚡`:`ICF-HYDRO`,`BOSCH-HALE D-D`),n.selfGravitatingHydro){let e=n.astroRegime;e===`protoplanetary-disk`?i.push(`PROTO-DISK`,`SNOW-LINE`,`ACCRETION`):e===`galactic-pm`?i.push(`SS-MULTIPOLE`,`NFW-DM`,`SMBH`):e===`cosmology-treepm`?i.push(`FLRW-TREEPM`,`3D-FFT`,`P(k)`):i.push(`SS-GRAV`,`HYDRO`,`EOS`,`FUSION`)}(e.bodyCount>0||!n.selfGravitatingHydro)&&i.push(`PPF`),e.bodyCount>0&&e.scaleChart&&e.scaleChart.selfGravityGChart>0&&i.push(`GRAV`),n.em&&i.push(r.em?`EM/MHD`:`EM/MHD⚡`),n.neutronics&&i.push(r.neutronics?`NUC-2G`:`NUC-2G⚡`),n.fluid&&i.push(r.fluid?`FVM-FSI`:`FVM-FSI⚡`),n.plasma&&i.push(r.plasma?`BOSCH-HALE`:`BOSCH-HALE⚡`),vi.textContent=`LAWS: ${i.join(` + `)}`}function ss(){K=yt(G);let e=K.disconnectedWeldSplits?.length||0,t=K.selfGravitatingHydroParts?.length||0,n=K.icfHydroParts?.length||0,r=t>0?` · CLOUDS: ${t}`:n>0?` · ICF: ${n}`:``;gi.textContent=e>0?`BODIES: ${K.bodyCount} · PRIMS: ${K.subCount}${r} · ${e} UNTOUCHED SPLIT`:`BODIES: ${K.bodyCount} · PRIMS: ${K.subCount}${r}`;let i=U===`simulate`&&q?q.getTelemetry():null;if(os(K,i),Vo(),Qo({autoAdoptDefault:U===`build`}),we.textContent=G.description||`Pure material primitives — zero role tags, zero abstract joints.`,G.eshkolClosure){let e=G.eshkolClosure,t=(e.maxRelError*100).toFixed(2),n=e.peerComputePool?.usedPool?` · Pool ${e.peerComputePool.remoteCount}R/${e.peerComputePool.localCount}L`:``;At.textContent=e.certifiedWithinTolerance===!0?`Eshkol Tier-1: ${e.observable}(${e.axisName} ∈ [${ho(e.validityBox[0],0)}, ${ho(e.validityBox[1],0)}]) deg ${e.degree}, err ${t}%${n} (sciVal=false)`:`WARN: UNCERTIFIED Eshkol fit — ${e.observable} err ${t}% > 25% (fail-closed to GPU PDEs, sciVal=false)`}else At.textContent=`No distilled Tier-1 closure attached yet (runs full GPU PDEs).`;U===`build`&&Xs(),ds(),Es(i,{force:!0}),ns?.refresh?.({force:!1,tel:i})}let cs=`inspector`,ls=`neutronics-2g`,us=0;function ds(){let e=Jn(G);Hr&&Hr.value!==e.id&&(Hr.value=e.id),Wr&&(Wr.checked=!!e.floorEnabled),Gr&&(Gr.checked=!!e.gravityEnabled)}function fs(){let e=ge(la),t=pa.enabled?pa.mode===`b`?`·B`:pa.mode===`j`?`·J`:`·B+J`:``,n=ma?`·🌙`:``;Zr&&(Zr.textContent=`${e}${t}${n}`),$r&&($r.textContent=`${e}${t}${n}`),Si&&(Si.textContent=pa.enabled?`🌈 EM: ${e} · 🧲 ${pa.mode.toUpperCase()}${n}`:`🌈 EM: ${e}${n}`,Si.classList.toggle(`active`,!!(la.active||pa.enabled||ma)))}function ps(e,{syncWidget:t=!0}={}){return ma=!!e,t&&ua&&typeof ua.setLightsOutState==`function`&&ua.setLightsOutState(ma,{silent:!0}),fs(),vl(),ma}function ms(e,{syncWidget:t=!0}={}){return ha=!!e,t&&ua&&typeof ua.setBlackbodyLightsState==`function`&&ua.setBlackbodyLightsState(ha,{silent:!0}),fs(),vl(),ha}function hs(e,{syncWidget:t=!0}={}){return e?(pa={enabled:e.enabled===void 0?pa.enabled:!!e.enabled,mode:e.mode===`b`||e.mode===`j`||e.mode===`both`?e.mode:pa.mode},t&&ua&&typeof ua.setFieldLinesState==`function`&&ua.setFieldLinesState(pa,{silent:!0}),fs(),vl(),{...pa}):{...pa}}function gs(e,{syncUrl:t=!0,syncWidget:n=!0}={}){return la=ye(e.log10LambdaMin,e.log10LambdaMax,{active:e.active,preset:e.preset,gain:e.gain}),n&&ua&&ua.setState(la,{silent:!0}),fs(),t&&Go({}),vl(),{...la}}function _s(e,t,{active:n=null,preset:r=`custom`,gain:i=la.gain,syncUrl:a=!0}={}){return gs(ye(e,t,{active:n,preset:r,gain:i}),{syncUrl:a,syncWidget:!0})}function vs(e,{gain:t=la.gain,syncUrl:n=!0}={}){let r=_e(e,{gain:t});return r?gs(r,{syncUrl:n,syncWidget:!0}):{...la}}ai&&(ua=Pt(ai,{initialState:la,showGain:!0,idPrefix:`ws-em`,fieldLines:{enabled:pa.enabled,mode:pa.mode,hint:`Live 3D GPU streamlines (Simulate): B (cyan→gold) · J (magenta→amber) with polarity arrows`,onChange:e=>{hs(e,{syncWidget:!1})}},roomLights:{lightsOut:ma,onChange:e=>{ps(e,{syncWidget:!1})}},blackbodyLights:{enabled:ha,onChange:e=>{ms(e,{syncWidget:!1})}},tipText:`Observatory Tip: Switch to 🔥 Thermal IR to see warm solids, friction & plumes; 🔭 JWST IR to pierce smoke & dust clouds; ☢️ X-Ray / γ to radiograph live fission & fusion cores through steel vessels; 📡 21cm Radio for live |J|/|B| coils & neutral H I; 🌌 CMB μW for cosmological T_CMB(z).`,onChange:e=>{gs(e,{syncUrl:!0,syncWidget:!1})}})),fs();function ys(e=null){let t=e||Eo?.getState?.(),n=t?.active?t.domain===`materials`?`MAT`:t.domain===`organic`?`ORG`:t.domain===`nuclear`?`NUC`:`BIO`:`OFF`;Qr&&(Qr.textContent=n),ei&&(ei.textContent=t?.active?`${n} · LIVE`:`OFF`)}function bs(e){cs=e===`laws`?`laws`:e===`em`?`em`:e===`scale-lab`?`scale-lab`:`inspector`;let t=cs===`inspector`,n=cs===`laws`,r=cs===`em`,i=cs===`scale-lab`;Kr?.classList.toggle(`active`,t),qr?.classList.toggle(`active`,n),Jr?.classList.toggle(`active`,r),Yr?.classList.toggle(`active`,i),Kr?.setAttribute(`aria-selected`,t?`true`:`false`),qr?.setAttribute(`aria-selected`,n?`true`:`false`),Jr?.setAttribute(`aria-selected`,r?`true`:`false`),Yr?.setAttribute(`aria-selected`,i?`true`:`false`),ti?.classList.toggle(`hidden`,!t),ni?.classList.toggle(`hidden`,!n),ri?.classList.toggle(`hidden`,!r),ii?.classList.toggle(`hidden`,!i),n&&Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0})}function xs(){return U===`simulate`&&Ja&&Number.isInteger(Ja.partIdx)&&Ja.partIdx>=0&&Ja.partIdx<G.parts.length?Ja.partIdx:Number.isInteger(J)&&J>=0&&J<G.parts.length?J:-1}function Ss(e=-1,t=null){return Ye(U===`simulate`&&q?.compiled?q.compiled:K,Number.isInteger(e)?e:-1,t??(U===`simulate`&&q?q.getTelemetry():null),U===`simulate`&&q&&typeof q.getEnvironment==`function`?{floorEnabled:q.getEnvironment().floorEnabled,gravityEnabled:q.getEnvironment().gravityEnabled}:{floorEnabled:typeof G.floorEnabled==`boolean`?G.floorEnabled:void 0,gravityEnabled:typeof G.gravityEnabled==`boolean`?G.gravityEnabled:void 0},es?es.getStatus():null)}function Cs(e=null,t=null){return mr(U===`simulate`&&q?.compiled?q.compiled:K,Number.isInteger(e)?e:xs(),t??(U===`simulate`&&q?q.getTelemetry():null),U===`simulate`&&q&&typeof q.getEnvironment==`function`?{floorEnabled:q.getEnvironment().floorEnabled,gravityEnabled:q.getEnvironment().gravityEnabled}:{floorEnabled:typeof G.floorEnabled==`boolean`?G.floorEnabled:void 0,gravityEnabled:typeof G.gravityEnabled==`boolean`?G.gravityEnabled:void 0})}function ws(e){if(!ui||!e?.nodes?.length)return;let t=e.nodes.find(e=>e.id===ls)||null;t||(t=e.nodes.find(e=>e.activeForEntity&&e.id!==`gate1-mat`&&e.id!==`ss-atlas`)||e.nodes[0],ls=t.id),ui.replaceChildren();let n=mo(`div`,{class:`law-graph-detail-hdr`});n.appendChild(mo(`span`,{},t.label));let r=t.status===`active`?t.dynamicWake?`⚡ WAKE`:`ACTIVE`:t.status===`scene`?`SCENE`:t.armed?`ARMED`:`DORMANT`;if(n.appendChild(mo(`span`,{class:`law-status-pill ${t.status}${t.armed?` armed`:``}`},r)),ui.appendChild(n),ui.appendChild(mo(`div`,{class:`note-muted`},t.reason)),Array.isArray(t.metrics)&&t.metrics.length>0){let e=mo(`div`,{class:`law-metrics-grid`});for(let n of t.metrics){let t=mo(`div`,{class:`law-metric-cell`});t.appendChild(mo(`span`,{class:`tel-k`},n.k)),t.appendChild(mo(`span`,{class:`tel-v`,style:`font-size:10px;`},n.v)),e.appendChild(t)}ui.appendChild(e)}}function Ts(e,t={},n=null){let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!==null&&(r.textContent=String(n)),r}function Es(e=null,{force:t=!1}={}){let n=performance.now();if(!t&&cs===`laws`&&n-us<220)return;let r=Cs(null,e);if(Xr&&(Xr.textContent=`${r.activeCount}/${r.totalCount}`),si&&(si.textContent=String(r.entityLabel||`Scene`).slice(0,24)),cs!==`laws`||!li)return;if(us=n,!r.nodes.some(e=>e.id===ls)){let e=r.nodes.find(e=>e.activeForEntity&&e.id!==`gate1-mat`&&e.id!==`ss-atlas`)||r.nodes[0];e&&(ls=e.id)}let i=new Map(r.nodes.map(e=>[e.id,e]));li.replaceChildren();let a=Ts(`g`,{class:`lg-edges`});for(let e of r.edges){let t=i.get(e.from),n=i.get(e.to);if(!t||!n)continue;let r=t.x,o=t.y+(n.y>t.y?38*.5:n.y<t.y?-38*.5:0),s=n.x,c=n.y+(n.y>t.y?-38*.5:n.y<t.y?38*.5:0),l=.5*(o+c),u=Math.abs(t.y-n.y)<1?`M ${t.x+(n.x>t.x?82*.5:-82*.5)} ${t.y} L ${n.x+(n.x>t.x?-82*.5:82*.5)} ${n.y}`:`M ${r} ${o} C ${r} ${l}, ${s} ${l}, ${s} ${c}`,d=e.active?`lg-edge active`:e.sceneActive?`lg-edge scene`:`lg-edge`;a.appendChild(Ts(`path`,{class:d,d:u}))}li.appendChild(a);let o=Ts(`g`,{class:`lg-nodes`});for(let e of r.nodes){let t=Ts(`g`,{class:`lg-node ${e.status}${e.armed?` armed`:``}${e.dynamicWake?` wake`:``}${e.id===ls?` selected`:``}`,"data-law-node-id":e.id,"data-law-status":e.status,tabindex:`0`,role:`button`,"aria-label":`${e.label}: ${e.status}`});t.appendChild(Ts(`rect`,{x:e.x-82*.5,y:e.y-38*.5,width:82,height:38})),t.appendChild(Ts(`text`,{class:`lg-title`,x:e.x,y:e.y-3},e.shortLabel)),t.appendChild(Ts(`text`,{class:`lg-sub`,x:e.x,y:e.y+11},String(e.summary||``).slice(0,14))),t.addEventListener(`click`,()=>{ls=e.id,Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0})}),t.addEventListener(`keydown`,t=>{(t.key===`Enter`||t.key===` `)&&(t.preventDefault(),ls=e.id,Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0}))}),o.appendChild(t)}li.appendChild(o),ws(r)}function Ds({restartIfSim:e=!1,refreshList:t=!1,refreshInspector:n=!0}={}){G.eshkolClosure=null,ga+=1,ss(),t&&Ws(),n&&Ks(),e&&U===`simulate`&&ec(),!rs&&es&&es.getStatus().connected&&es.publishAssemblyEdit(G,{reason:`local-edit`})}function Os(){Ge&&(Ge.textContent=Y.size>1?`${Y.size}/${G.parts.length}`:String(G.parts.length)),Be&&(Y.size>1?(Be.textContent=`${Y.size} sel`,Be.classList.remove(`hidden`)):Be.classList.add(`hidden`));let e=c(`wings-sel-status`);e&&U===`build`&&$?.getSelectionMode?.()===`body`&&(Y.size>1?e.textContent=`${Y.size} parts selected · Gizmo moves group`:qa&&(e.textContent=`Box Select · Drag rect (Shift add, Ctrl toggle)`)),Eo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),ks()}function ks(){let e=Y.size>0||J>=0&&J<G.parts.length;H&&(H.disabled=!e),ot&&(ot.disabled=!(Ha&&Array.isArray(Ha.parts)&&Ha.parts.length>0))}function As(e){return qa=!!e,Le&&(Le.classList.toggle(`active`,qa),Le.setAttribute(`aria-pressed`,qa?`true`:`false`)),Fo(),Os(),qa}function js(){Js(),J=-1,Ka=-1,Y.clear(),Ws(),Ks(),Os()}function Ms(e,t=null){Js(),Y.clear();for(let t of e||[]){let e=t|0;e>=0&&e<G.parts.length&&Y.add(e)}Y.size===0?(J=-1,Ka=-1):Number.isInteger(t)&&Y.has(t)?(J=t,Ka=t):(J=[...Y][Y.size-1],Ka=J),Ws(),Ks(),Os()}function Ns(e,{multi:t=!1,mode:n=null}={}){if(e<0||e>=G.parts.length)return;Js();let r=n||(t?`toggle`:`replace`);if(r===`toggle`)Y.has(e)?(Y.delete(e),J===e&&(J=Y.size>0?[...Y][Y.size-1]:-1)):(Y.add(e),J=e),Ka=e;else if(r===`add`)Y.add(e),J=e,Ka<0&&(Ka=e);else if(r===`range`){let t=Ka>=0&&Ka<G.parts.length?Ka:J>=0?J:e,n=Math.min(t,e),r=Math.max(t,e);for(let e=n;e<=r;e+=1)Y.add(e);J=e}else Ga=J,J=e,Ka=e,Y.clear(),Y.add(e);Ws(),Ks(),Os()}function Ps(){let e=[...Y].filter(e=>e>=0&&e<G.parts.length);if(e.length===0)return J>=0&&J<G.parts.length?[...G.parts[J].pos]:null;if(e.length===1)return[...G.parts[e[0]].pos];let t=0,n=0,r=0;for(let i of e)t+=G.parts[i].pos[0],n+=G.parts[i].pos[1],r+=G.parts[i].pos[2];let i=1/e.length;return[t*i,n*i,r*i]}function Fs(){wi&&(U===`simulate`&&Ja?(wi.textContent=`LOCK: ${String(Ja.label||`Part ${(Ja.partIdx??0)+1}`).slice(0,28)} ×`,wi.classList.remove(`hidden`),Ti?.classList.remove(`hidden`)):(wi.textContent=``,wi.classList.add(`hidden`),Ti?.classList.add(`hidden`)))}function Is(e){if(!e||!q)return null;let t=q.compiled||K,n=q.getTelemetry?.();if(!t||!n)return null;if(e.kind===`icf`){let r=Array.isArray(t.icfHydroParts)?t.icfHydroParts:[],i=Number.isInteger(e.icfIdx)&&e.icfIdx>=0&&e.icfIdx<r.length?e.icfIdx:r.findIndex(t=>t.origPartIndex===e.partIdx),a=i>=0?r[i]:null;if(!a)return null;let o=n.icfHydro||null;return{pos:r.length===1&&Array.isArray(o?.liveComSiM)?[...o.liveComSiM]:[...a.pos],boundRSi:Math.max(1e-6,r.length===1&&Number.isFinite(o?.liveRadiusM)?o.liveRadiusM:a.boundRSi),label:a.name||`ICF Target`}}if(e.kind===`hydro`){let r=Array.isArray(t.selfGravitatingHydroParts)?t.selfGravitatingHydroParts:[],i=Number.isInteger(e.hydroIdx)&&e.hydroIdx>=0&&e.hydroIdx<r.length?e.hydroIdx:r.findIndex(t=>t.origPartIndex===e.partIdx),a=i>=0?r[i]:null;if(!a)return null;let o=Da(a,i,r,n.stellarHydro||null,n.simTimeS||0,G.parts);return o?{pos:o.pos,boundRSi:o.boundRSi,intact:!0}:null}let r=Array.isArray(t.subPrims)?t.subPrims:[],i=Number.isInteger(e.subIdx)&&e.subIdx>=0&&e.subIdx<r.length?r[e.subIdx]:r.find(t=>(Number.isInteger(t.origPartIndex)?t.origPartIndex:t.partIndex)===e.partIdx);if(!i)return null;let a=Array.isArray(n.bodies)?n.bodies[i.bodyIdx]:null;if(!a)return null;if(Number.isFinite(a.intactFrac)&&a.intactFrac<.05)return{pos:[...e.lastPos||a.pos],boundRSi:e.boundRSi||.2,intact:!1};let o=Ea(i,a,{chartScaleM:Number.isFinite(t.scaleChart?.chartScaleM)&&t.scaleChart.chartScaleM>0?t.scaleChart.chartScaleM:1});return o?{pos:o.pos,boundRSi:o.boundRSi,intact:!0}:null}function Ls({silent:e=!0}={}){let t=!!Ja;Ja=null,Ya=null,Fs(),Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),t&&!e&&Q(`Camera unlocked`,1400)}function Rs(e,{frame:t=!1,toast:n=!0}={}){if(!e||U!==`simulate`||!q)return null;Number.isInteger(e.partIdx)&&e.partIdx>=0&&e.partIdx<G.parts.length&&Ns(e.partIdx,{mode:`replace`});let r=Array.isArray(e.pos)?[...e.pos]:[...Z.target],i=Math.max(1e-16,Number(e.boundRSi)||.25),a=e.name||G.parts[e.partIdx]?.name||`Part ${(e.partIdx??0)+1}`;return Ja={kind:e.kind||`sub`,partIdx:Number.isInteger(e.partIdx)?e.partIdx:-1,bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,subIdx:Number.isInteger(e.subIdx)?e.subIdx:-1,hydroIdx:Number.isInteger(e.hydroIdx)?e.hydroIdx:-1,label:a,lastPos:r,smoothVel:[0,0,0],boundRSi:i},Ya=t?pr(Math.max(lo()?.55:i*3.6,i*3.6),_n,Un):null,Fs(),Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),n&&Q(`Tracking "${a}" — wheel to zoom, Esc or pan to unlock`,2200),{kind:Ja.kind,partIdx:Ja.partIdx,bodyIdx:Ja.bodyIdx,subIdx:Ja.subIdx,label:Ja.label,pos:[...r]}}function zs(e,{frame:t=!1,toast:n=!0}={}){if(U!==`simulate`||!q||!Number.isInteger(e)||e<0||e>=G.parts.length)return null;let r=q.compiled||K,i=G.parts[e],a=Array.isArray(r?.subPrims)?r.subPrims:[],o=a.findIndex(t=>(Number.isInteger(t.origPartIndex)?t.origPartIndex:t.partIndex)===e);if(o>=0){let r=a[o],s=Is({kind:`sub`,partIdx:e,bodyIdx:r.bodyIdx,subIdx:o,hydroIdx:-1,lastPos:[...i.pos],boundRSi:.25});return s?Rs({kind:`sub`,partIdx:e,bodyIdx:r.bodyIdx,subIdx:o,hydroIdx:-1,pos:s.pos,boundRSi:s.boundRSi,name:i.name},{frame:t,toast:n}):null}let s=(Array.isArray(r?.selfGravitatingHydroParts)?r.selfGravitatingHydroParts:[]).findIndex(t=>t.origPartIndex===e);if(s>=0){let r=Is({kind:`hydro`,partIdx:e,bodyIdx:-1,subIdx:a.length+s,hydroIdx:s,lastPos:[...i.pos],boundRSi:0x38d7ea4c68000});return r?Rs({kind:`hydro`,partIdx:e,bodyIdx:-1,subIdx:a.length+s,hydroIdx:s,pos:r.pos,boundRSi:r.boundRSi,name:i.name},{frame:t,toast:n}):null}return null}wi?.addEventListener(`click`,()=>Ls({silent:!1}),{signal:i}),Ti?.addEventListener(`click`,()=>zo({smooth:!0}),{signal:i});function Bs(){let e=new Set;if(U===`simulate`)return Ja&&Number.isInteger(Ja.subIdx)&&Ja.subIdx>=0&&e.add(Ja.subIdx),e;if(U!==`build`||Y.size===0)return e;let t=K?.subPrims||[];for(let n=0;n<t.length;n+=1){let r=Number.isInteger(t[n].origPartIndex)?t[n].origPartIndex:t[n].partIndex;Y.has(r)&&e.add(n)}let n=K?.selfGravitatingHydroParts||[];for(let r=0;r<n.length;r+=1)Y.has(n[r].origPartIndex)&&e.add(t.length+r);return e}function Vs(e){let n=t.getBoundingClientRect(),r=Math.max(1,n.width),i=Math.max(1,n.height),a=Math.max(.2,r/i),o=Math.min(e.x0,e.x1),s=Math.max(e.x0,e.x1),c=Math.min(e.y0,e.y1),l=Math.max(e.y0,e.y1),u=Vi(Z,a),d=[];for(let e=0;e<G.parts.length;e+=1){let t=Ui(G.parts[e],Z,a,r,i,u);!t||!t.inFront||t.maxX>=o&&t.minX<=s&&t.maxY>=c&&t.minY<=l&&d.push(e)}return d}function Hs(e,t=`replace`){Js();let n=Vs(e);if(t===`replace`){Y.clear();for(let e of n)Y.add(e)}else if(t===`add`)for(let e of n)Y.add(e);else if(t===`toggle`)for(let e of n)Y.has(e)?Y.delete(e):Y.add(e);return Y.size===0?(J=-1,Ka=-1):Y.has(J)||(J=[...Y][Y.size-1],Ka=J),Ws(),Ks(),Os(),$?.onPartSelectionChanged?.(),Y.size>0?Q(`Selected ${Y.size} part${Y.size===1?``:`s`}`,1600):Q(`Selection cleared`,1400),[...Y].sort((e,t)=>e-t)}function Us(e,t,n){let r=n===J,i=Y.has(n),a=`list-item${r?` selected`:i?` multi-selected`:``}`;e.className!==a&&(e.className=a),e.setAttribute(`data-part-idx`,String(n)),e.setAttribute(`aria-selected`,r||i?`true`:`false`);let o=e.firstElementChild,s=o?.nextElementSibling;(!o||!s)&&(e.replaceChildren(),o=mo(`span`),s=mo(`span`,{className:`row`}),e.appendChild(o),e.appendChild(s)),o.textContent!==t.name&&(o.textContent=t.name);let c=s.firstElementChild;c||(c=mo(`span`,{className:`badge`}),s.appendChild(c));let l=t.isotope?t.material===t.isotope.split(`-`)[0]?t.isotope:`${t.material} (${t.isotope})`:t.material;c.textContent!==l&&(c.textContent=l);let u=c.nextElementSibling;if(t.weldGroupId){let e=`W:${t.weldGroupId.slice(0,8)}`;u?u.textContent!==e&&(u.textContent=e):(u=mo(`span`,{className:`badge`},e),s.appendChild(u))}else u&&u.remove()}function Ws(){if(Ge.textContent=Y.size>1?`${Y.size}/${G.parts.length}`:String(G.parts.length),Ue.children.length===G.parts.length){for(let e=0;e<G.parts.length;e+=1)Us(Ue.children[e],G.parts[e],e);return}let e=document.activeElement,t=e&&Ue.contains(e)?e.closest(`[data-part-idx]`):null,n=t?Number(t.getAttribute(`data-part-idx`)):-1;if(Ue.replaceChildren(),G.parts.forEach((e,t)=>{let n=mo(`div`,{className:`list-item`,"data-part-idx":String(t),role:`option`,tabindex:`0`,"aria-selected":`false`});Us(n,e,t),Ue.appendChild(n)}),n>=0&&G.parts.length>0){let e=Math.min(n,G.parts.length-1);Ue.querySelector(`[data-part-idx="${e}"]`)?.focus?.({preventScroll:!0})}}Ue.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Ue.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&(e.ctrlKey||e.metaKey?Ns(n,{mode:`toggle`}):e.shiftKey?Ns(n,{mode:`range`}):(Ns(n,{mode:`replace`}),U===`simulate`&&q&&zs(n,{frame:!1,toast:!0})))},{signal:i}),Ue.addEventListener(`dblclick`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Ue.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));!Number.isInteger(n)||n<0||n>=G.parts.length||(Ns(n,{mode:`replace`}),U===`simulate`&&q?zs(n,{frame:!0,toast:!0}):zo())},{signal:i}),Ue.addEventListener(`keydown`,e=>{if(e.key!==`Enter`&&e.key!==` `)return;let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Ue.contains(t))return;e.preventDefault();let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&(e.ctrlKey||e.metaKey?Ns(n,{mode:`toggle`}):e.shiftKey?Ns(n,{mode:`range`}):(Ns(n,{mode:`replace`}),U===`simulate`&&q&&zs(n,{frame:!1,toast:!0})))},{signal:i});function Gs(){if(J>=0&&Ga>=0&&Ga!==J&&Ga<G.parts.length){let e=G.parts[Ga].name;Ve.title=`Align selected part concentrically with "${e}"`,He.title=`Snap selected part flush against "${e}" (+X face)`}else Ve.title=`Align selected part concentrically inside previous part bore`,He.title=`Snap selected part flush against previous part +X face`}function Ks(){va=!1,Gs();let e=J>=0&&J<G.parts.length?G.parts[J]:null;if(!e){Zt.classList.remove(`hidden`),$t.classList.add(`hidden`),Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0});return}Zt.classList.add(`hidden`),$t.classList.remove(`hidden`),sn.value=e.name,Cn.value=e.shape,Array.from(Fn.options).some(t=>t.value===e.material)||Fn.appendChild(mo(`option`,{value:e.material},e.material)),Fn.value=e.material,Ki(Ln,e.material,e.isotope||null),Gi(Xn,e.material,e.polytopeId||null),dr.checked=!!e.isStatic,hr.value=e.weldGroupId||``,gr.value=Lt(e.pos[0]),_r.value=Lt(e.pos[1]),vr.value=Lt(e.pos[2]),yr.value=Lt(e.scale[0]),br.value=Lt(e.scale[1]),xr.value=Lt(e.scale[2]),Os(),Sr.value=String(Number(e.rotDeg[0].toFixed(1))),Cr.value=String(Number(e.rotDeg[1].toFixed(1))),wr.value=String(Number(e.rotDeg[2].toFixed(1))),Tr.value=String(Number(e.innerRadiusRatio.toFixed(2))),Er.value=String(e.teeth),Dr.value=String(Number(e.tempK.toFixed(1))),Or&&(Or.value=e.densityKgM3!=null&&Number.isFinite(e.densityKgM3)?e.densityKgM3.toExponential(2):``),kr.value=String(Number((e.initAngVel?.[2]||0).toFixed(2))),Ar.value=String(Number((e.magnetizationT?.[0]||0).toFixed(2))),jr.value=String(Number((e.magnetizationT?.[1]||0).toFixed(2))),Mr.value=String(Number((e.magnetizationT?.[2]||0).toFixed(2))),Nr.value=String(Math.round(e.coilCurrentA||0)),Pr.value=e.cavityFill||`none`;let t=ae(e.material,e.isotope||null,e.polytopeId||null),n=t.mSatT>.01,r=Math.hypot(e.magnetizationT?.[0]||0,e.magnetizationT?.[1]||0,e.magnetizationT?.[2]||0)>1e-4;Ar.disabled=!n,jr.disabled=!n,Mr.disabled=!n;let i=e.shape===`Tube`,a=e.shape===`Gear`;Ir?.classList.toggle(`hidden`,!i),Lr?.classList.toggle(`hidden`,!a),Fr?.classList.toggle(`hidden`,!i&&!a),Fr?.classList.toggle(`single-col`,i!==a),Rr?.classList.toggle(`hidden`,!n&&!r);let o=(t.sigmaSPerM>10||t.tcScK>1)&&(e.shape===`Torus`||e.shape===`Tube`||e.shape===`Cylinder`)||Math.abs(e.coilCurrentA||0)>0,s=e.shape===`Tube`||e.shape===`Torus`||e.cavityFill&&e.cavityFill!==`none`;Br?.classList.toggle(`hidden`,!o),Vr?.classList.toggle(`hidden`,!s),zr?.classList.toggle(`hidden`,!o&&!s),zr?.classList.toggle(`single-col`,o!==s);let c=St(e,t,ar[G.environment]||null),l=t.isotope&&t.nuclearClosure?`${t.isotope} (${t.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${t.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV, ${t.nuclearClosure.dominantMode}) · `:``,u=t.polytope?`Polytope ${t.polytope.id} [${t.polytope.spaceGroupSymbol}, ${t.polytope.bondingTopology}] · `:``,d=c.isSelfGravitatingGasCloud?` · Self-Grav Gas Cloud: ρ=${c.densityKgM3.toExponential(2)} kg/m³ · M=${c.massSolar.toFixed(2)} M☉ (M_J=${c.jeansMassSolar.toFixed(2)} M☉, t_ff=${sr(c.freeFallTimeS)})`:``;lr.textContent=l+u+`ρ=${Math.round(t.rhoSolid)} kg/m³ · Tm=${Math.round(t.meltTempK)} K · Tb=${Math.round(t.boilTempK)} K · σ=${go(t.sigmaSPerM,`S/m`)} · E°=${t.stdPotentialV>=0?`+`:``}${t.stdPotentialV.toFixed(2)}V`+(n?` · Ferromagnet B_r≤${t.mSatT.toFixed(2)}T (Tc=${Math.round(t.curieTK)}K)`:``)+(t.isElectrolyte?` · Ionic Electrolyte`:``)+(t.tcScK>1?` · SC Tc=${t.tcScK.toFixed(1)}K`:``)+(t.nuclear.macroSigF2>1e-4?` · Fissile Σf2=${t.nuclear.macroSigF2.toFixed(2)}/m`:t.isotopeZ>=90?` · Fertile (Σf2=0, Σa2=${t.nuclear.macroSigA2.toFixed(1)}/m)`:``)+(t.nuclear.macroSigA2>50?` · Absorber Σa2=${t.nuclear.macroSigA2.toFixed(0)}/m`:``)+d,Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0})}function qs(e=null){if(va=!1,J<0||J>=G.parts.length)return;let t=G.parts[J],n=Fn.value,r=ie(n,Ln?.value||null),i=ce(Xn?.value||null),a=Cn.value,o=a===`CustomMesh`?t.customMesh||vt(t):null,s=Dt(gr.value),c=Dt(_r.value),l=Dt(vr.value),u=Dt(yr.value),d=Dt(br.value),f=Dt(xr.value),p=Or?String(Or.value||``).trim():``,m=p===``?null:Nt(p),h=Wn({...t,name:sn.value.trim()||t.name,shape:a,customMesh:o,material:n,isotope:r,polytopeId:i,isStatic:dr.checked,weldGroupId:hr.value.trim()||null,pos:[s??t.pos[0],c??t.pos[1],l??t.pos[2]],scale:[u!==null&&u>0?u:t.scale[0],d!==null&&d>0?d:t.scale[1],f!==null&&f>0?f:t.scale[2]],rotDeg:[Nt(Sr.value)??t.rotDeg[0],Nt(Cr.value)??t.rotDeg[1],Nt(wr.value)??t.rotDeg[2]],innerRadiusRatio:Nt(Tr.value)??t.innerRadiusRatio,teeth:Nt(Er.value)??t.teeth,tempK:Nt(Dr.value)??t.tempK,densityKgM3:p===``?null:m!==null&&m>0?m:t.densityKgM3,initAngVel:[t.initAngVel?.[0]||0,t.initAngVel?.[1]||0,Nt(kr.value)??(t.initAngVel?.[2]||0)],magnetizationT:[Nt(Ar.value)??(t.magnetizationT?.[0]||0),Nt(jr.value)??(t.magnetizationT?.[1]||0),Nt(Mr.value)??(t.magnetizationT?.[2]||0)],coilCurrentA:Nt(Nr.value)??t.coilCurrentA,cavityFill:Pr.value},J),g=G.parts.slice();if(g[J]=h,Y.size>1){let n=e===Fn||h.material!==t.material,r=e===Ln||h.isotope!==t.isotope,i=e===Xn||(h.polytopeId||null)!==(t.polytopeId||null),a=e===dr||h.isStatic!==t.isStatic,o=e===hr||h.weldGroupId!==t.weldGroupId,s=e===Dr||h.tempK!==t.tempK,c=e===Or||h.densityKgM3!==t.densityKgM3,l=e===kr||h.initAngVel[2]!==t.initAngVel[2],u=e===Ar||e===jr||e===Mr||h.magnetizationT[0]!==t.magnetizationT[0]||h.magnetizationT[1]!==t.magnetizationT[1]||h.magnetizationT[2]!==t.magnetizationT[2],d=e===Nr||h.coilCurrentA!==t.coilCurrentA,f=e===Pr||h.cavityFill!==t.cavityFill;for(let e of Y){if(e===J||e<0||e>=g.length)continue;let t=g[e],p={...t};n?(p.material=h.material,p.isotope=ie(h.material,r?h.isotope:null),p.polytopeId=i&&h.polytopeId||null):(r&&(p.isotope=ie(p.material,h.isotope)),i&&(p.polytopeId=h.polytopeId||null)),a&&(p.isStatic=h.isStatic),o&&(p.weldGroupId=h.weldGroupId),s&&(p.tempK=h.tempK),c&&(p.densityKgM3=h.densityKgM3),l&&(p.initAngVel=[t.initAngVel[0],t.initAngVel[1],h.initAngVel[2]]),u&&(p.magnetizationT=[...h.magnetizationT]),d&&(p.coilCurrentA=h.coilCurrentA),f&&(p.cavityFill=h.cavityFill),g[e]=Wn(p,e)}}if(yo(g)>96){Ks(),Q(`Cannot change weld group: exceeds 96 rigid body limit.`);return}if(re(g)>64){Ks(),Q(`Cannot assign material "${h.material}": exceeds 64 unique material limit.`);return}G.parts=g,Ds({restartIfSim:!0,refreshList:!0,refreshInspector:!0})}function Js(){va&&J>=0&&J<G.parts.length&&qs()}function Ys(){if(It.replaceChildren(),!Ca.length){It.appendChild(mo(`div`,{className:`note-muted`},`No saved templates yet. Build parts and click Save Template.`));return}for(let e of Ca){let t=!!(ja&&e.id===ja),n=mo(`div`,{className:`list-item${t?` selected`:``}`,"data-tpl-id":e.id}),r=mo(`span`,{className:`row`},`${e.name} (${e.parts.length})`);t&&r.appendChild(mo(`span`,{className:`badge`},`ACTIVE`));let i=mo(`span`,{className:`row`});i.appendChild(mo(`button`,{className:`btn`,type:`button`,"data-tpl-act":`load`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Load template ${e.name}`},`Load`)),i.appendChild(mo(`button`,{className:`btn cyan`,type:`button`,"data-tpl-act":`drop`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Drop template ${e.name} into scene`},`+Drop`)),i.appendChild(mo(`button`,{className:`btn danger`,type:`button`,"data-tpl-act":`del`,"data-tpl-id":e.id,style:`padding:2px 5px;min-height:22px;`,"aria-label":`Delete template ${e.name}`},`×`)),n.appendChild(r),n.appendChild(i),It.appendChild(n)}}It.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-tpl-act]`);if(!t||!It.contains(t))return;e.stopPropagation();let n=t.getAttribute(`data-tpl-act`),r=t.getAttribute(`data-tpl-id`),i=Ca.find(e=>e.id===r);if(!(!i&&n!==`del`)){if(n===`load`)try{nc(i,{activeTemplateId:i.id}),Q(`Loaded template "${i.name}"`)}catch(e){Q(`Cannot load template "${i.name}": ${e?.message||e}`)}else if(n===`drop`){if(Js(),!Array.isArray(i.parts)||i.parts.length===0){Q(`Template "${i.name}" has 0 parts — nothing to drop.`);return}if(G.parts.length+i.parts.length>384){Q(`Cannot drop "${i.name}": exceeds 384 primitive limit.`);return}let e=lt(G,i,{offset:[.65*Wa,0,0],tagPrefix:`drop${_a++}`});if(yo(e.parts)>96){Q(`Cannot drop "${i.name}": exceeds 96 rigid body limit.`);return}if(re(e.parts)>64){Q(`Cannot drop "${i.name}": exceeds 64 unique material limit.`);return}tc(`build`),G=e,J=G.parts.length-1,Y.clear(),J>=0&&Y.add(J),Ds({refreshList:!0,refreshInspector:!0}),No(),Q(`Dropped "${i.name}" into scene (+${i.parts.length} parts)`)}else if(n===`del`){let e=++Qa;try{let e=rt(r,void 0,Ca);Ca=e.templates,Xa=e.persisted,ja===r&&(ja=null,Ma=null,Ke(),Go({templateId:null}),Ra(()=>Tn())),Ys()}catch(e){Q(`Delete failed: ${e?.message||e}`,4500);return}Ra(async()=>{try{let{templates:t,persisted:n}=await Ot(r,void 0,Xa?null:Ca);if(aa||e!==Qa)return;Ca=t,Xa=n,Ys(),Q(n?`Deleted saved template`:`Deleted template in session only (browser storage unavailable or full)`)}catch(e){aa||Q(`Delete failed: ${e?.message||e}`,4500)}})}}},{signal:i});function Xs(){let e=ar[G.environment]||ar.earth_lab,t=Number(e.ambientTempK)||300,n=(Number(e.ambientPressurePa)||101325)/1e5,r=G.parts.length>0?0:t;for(let e of G.parts)Number.isFinite(e.tempK)&&e.tempK>r&&(r=e.tempK);r<=0&&(r=t),Di.textContent=`0.00 J`,Oi.textContent=`0.0 r/s · 0.00 m/s`,ki.textContent=`${Math.round(r)} K`,Ai.textContent=`0`,ji.textContent=`0 A/m² · 0.00 T`,Mi.textContent=`0.00 N·m`,Ni.textContent=`${ho(n,2)} bar · 0 W`,Pi.textContent=`0 W`,yi&&(yi.style.display=`none`,yi.textContent=`Yield: 0 J`)}function Zs(e){if(!e)return;os(q?.compiled||K,e);let t=e.icfHydro;if(t){let n=Number(t.compressionRatio)||1,r=Number(t.peakCompressionRatio)||n,i=(Number(t.peakPressurePa)||0)*1e-14,a=Number(t.coreTempK)||20,o=a/11604518,s=o>=.5?`${o.toFixed(1)} keV (${(a/1e6).toFixed(1)} MK)`:a>=1e6?`${(a/1e6).toFixed(2)} MK`:`${Math.round(a)} K`;Di.textContent=`${ho(n,1)}× ρ (pk ${ho(r,1)}×) · r₅₀ ${Xe(t.r50M||t.initialRadiusM,2)}`,Oi.textContent=`X-Ray ${(t.xrayDriveFluxWM2||0).toExponential(1)} W/m²`,ki.textContent=`${s} · ${t.stageLabel||`ICF Capsule`}`,Ai.textContent=String(t.emitterCount||0);let c=Number(t.emPeakBT)||0,l=Number(t.emPeakJ)||0;ji.textContent=t.mhdActive||c>1e-4?`${ho(c,c>=10?1:2)} T · ${go(l,`A/m²`)} · D ${(100*(t.meanFD??0)).toFixed(0)}%`:`D ${(100*(t.meanFD??0)).toFixed(1)}% · T ${(100*(t.meanFT??0)).toFixed(2)}% · ³He ${(100*(t.meanFHe3??0)).toFixed(2)}%`,Mi.textContent=`Eshkol hits ${Number(t.eshkolReceipt?.hits||0).toLocaleString()}`,Ni.textContent=`${i>=.01?`${ho(i,i>=10?1:2)} Gbar`:`${ho((t.peakPressurePa||0)*1e-11,2)} Mbar`} · ρ ${Math.round(t.peakDensityKgM3||170).toLocaleString()} kg/m³`,Pi.textContent=`${go(t.fusionPowerW||0,`W`)} · ${go(t.totalFusionEnergyJ||0,`J`)} · ${(t.totalNeutronYield||0).toExponential(1)} n`,Es(e),ns?.refresh?.({tel:e});return}let n=e.stellarHydro;if(n&&!(e.bodyCount>0)){if(n.astroRegime===`protoplanetary-disk`){Di.textContent=`${ho(n.totalMassSolar,2)} M☉ Star · ${n.embryoCount||18} Embryos`,Oi.textContent=`${n.activePebbles||0} pebbles · ${n.accretedPebbles||0} accreted`,ki.textContent=`${Math.round(n.coreTempK||200)} K · ${n.stage?.label||`Protoplanetary Disk`}`,Ai.textContent=String(e.contactCount||0),ji.textContent=`Snow Line ${ho(n.snowLineAu||2.7,2)} AU`,Mi.textContent=`Mean R ${ho(n.meanRadiusAu||3,2)} AU`,Ni.textContent=`Rocky ${n.rockyPebbles||0} · Icy ${n.icyPebbles||0}`,Pi.textContent=`${ho((n.fusionPowerW||3828e23)/3828e23,2)} L☉`,Es(e);return}if(n.astroRegime===`galactic-pm`){Di.textContent=`${go(n.totalMassSolar||3e11,`M☉`)} · ${n.particleCount||4096} bodies`,Oi.textContent=`Step ${n.stepIndex||0} · SS Multipole`,ki.textContent=n.stage?.label||`Spiral Galaxy (SS + NFW DM)`,Ai.textContent=`0`,ji.textContent=`NFW DM ${Math.round((n.darkMatterFraction??.85)*100)}%`,Mi.textContent=`Halo M ${Math.round(n.darkMatterHaloMass||2800)}`,Ni.textContent=`R ${Xe(n.liveRadiusM||n.boundingRadiusM,2)}`,Pi.textContent=`SMBH + H-II Arms`,Es(e);return}if(n.astroRegime===`cosmology-treepm`){Di.textContent=`a=${ho(n.scaleFactorA||.08,3)} · z=${ho(n.redshiftZ??11.5,2)}`,Oi.textContent=`H/H₀=${ho(n.hOverH0||1,2)} · ${n.particleCount||4096} pts`,ki.textContent=`T_CMB ${ho(n.coreTempK||34,1)} K · ${n.stage?.label||`Cosmic Web`}`,Ai.textContent=String(n.pkModes||0),ji.textContent=`δ_max=${ho(n.maxOverdensity||1,2)}`,Mi.textContent=`σ_δ=${ho(n.sigmaDensity||0,3)}`,Ni.textContent=`${Math.round(n.boxLengthMpc||200)} Mpc FLRW TreePM`,Pi.textContent=`P(k) D=${ho(n.linearGrowthRatio||1,2)}×`,Es(e);return}Di.textContent=`${ho(n.totalMassSolar,2)} M☉ · t_ff ${sr(n.freeFallTimeS)}`,Oi.textContent=`${n.fusingCount||0}/${n.particleCount||0} fusing`;let t=Number(n.coreTempK)||0;ki.textContent=`${t>=1e9?`${(t/1e9).toFixed(2)} GK`:t>=1e6?`${(t/1e6).toFixed(2)} MK`:t>=1e4?`${(t/1e3).toFixed(1)} kK`:`${Math.round(t)} K`} · ${n.stage?.label||`Self-Grav Gas Cloud`}`,Ai.textContent=String(e.contactCount||0),ji.textContent=`H₂ ${(100*(n.coreFH2??n.meanFH2??0)).toFixed(0)}% · H⁺ ${(100*(n.coreXIonized??n.meanXIonized??0)).toFixed(0)}%`,Mi.textContent=`γ_eff ${ho(n.coreGammaEff||1.67,2)}`,Ni.textContent=`ρ_c ${(Number(n.coreRhoKgM3)||0).toExponential(1)} kg/m³`;let r=Number(n.fusionPowerW)||0,i=r/3828e23;Pi.textContent=`${r>=1e23?i>=1e4?`${i.toExponential(2)} L☉`:`${i.toFixed(i>=10?1:2)} L☉`:go(r,`W`)} · H ${(100*(n.meanXH||0)).toFixed(1)}% He ${(100*(n.meanXHe||0)).toFixed(1)}%`,Es(e);return}Di.textContent=go(e.totalKeJ,`J`),Oi.textContent=`${ho(e.maxOmegaRadS,1)} r/s · ${ho(e.maxSpeedMS,2)} m/s`;let r=Number(e.vaporizedBodyCount)||0,i=Number(e.meltedBodyCount)||0,a=r>0||i>0?` · ${r>0?`${r} vap`:``}${r>0&&i>0?` · `:``}${i>0?`${i} melt`:``}`:``;ki.textContent=`${Math.round(e.maxSolidTempK)} K${a}`,Ai.textContent=String(e.contactCount||0),ji.textContent=`${go(e.emPeakJ,`A/m²`)} · ${ho(e.emPeakBT,2)} T`,Mi.textContent=`${ho(e.emLorentzTorqueNm,2)} N·m`;let o=(e.fvmPeakPressurePa||101325)/1e5,s=e.schroederTree,c=s?.outerSpanM||(Array.isArray(e.gridDomainMaxM)&&Array.isArray(e.gridDomainMinM)?e.gridDomainMaxM[0]-e.gridDomainMinM[0]:0),l=s&&s.activeLevelCount>1?` · SS ${s.activeLevelCount}L ${c.toFixed(0)}m (${(s.finestDxM*100).toFixed(0)}cm)`:c>0&&(e.gridExpansionCount||0)>0?` · ${c.toFixed(1)}m`:``;(e.fvmPeakWindMS||0)>25||(e.gridExpansionCount||0)>0||(s?.activeLevelCount||1)>1?Ni.textContent=`${ho(o,o>=10?1:2)} bar · ${Math.round(e.fvmPeakWindMS||0)}m/s${l}`:Ni.textContent=`${ho(o,2)} bar · ${go(e.fvmCombustionPowerW,`W`)}`;let u=(e.nucFissionPowerW||0)+(e.fusionPowerW||0),d=Math.max(0,Number(e.totalFissionEnergyJ)||0),f=Math.max(0,Number(e.totalFusionEnergyJ)||0),p=d+f;if(yi)if(U===`simulate`&&p>=1e3){let e=d>=1e3&&f>=1e3?` · Fiss ${_o(d)} · Fus ${_o(f)}`:``;yi.textContent=`Yield: ${_o(p)} (${vo(p)})${e}`,yi.style.display=``}else yi.style.display=`none`;let m=[];d>=1e6&&m.push(`E=${_o(d)}`),f>=1e3&&m.push(`Efus=${_o(f)}`);let h=p>=1e3?` (${vo(p)})`:``,g=m.length>0?` · ${m.join(` `)}${h}`:``;Pi.textContent=(e.nucPeakKInf||0)>.01?`${go(u,`W`)} · k=${ho(e.nucPeakKInf,3)}${g}`:`${go(u,`W`)}${g}`,Es(e),ns?.refresh?.({tel:e})}function Qs(e){Xi=!!e,m.textContent=Xi?`Pause`:`Play`,m.setAttribute(`aria-pressed`,Xi?`true`:`false`)}function $s(){Lo(),Ls({silent:!0}),q&&=(q.dispose(),null),Xs()}function ec(){if($s(),ia){Qs(!1),tc(`build`),Q(`WebGPU device lost — reload page to simulate.`);return}if(G.parts.length===0){Q(`Add at least one material primitive before simulating!`),tc(`build`);return}q=Pn(a,G,{gridDims:[24,22,24],substepsPerFrame:3,ppfIterations:12}),Qs(!0),Zs(q.getTelemetry())}function tc(e){let t=e===`simulate`?`simulate`:`build`;Js(),Eo?.isNuclearActive?.()&&(Eo.deactivate({silent:!0}),zo()),!(t===U&&(t===`build`||q!==null))&&(Lo(),U=t,Sa=-1,ve?.setAttribute(`data-mode`,U),ve&&(ve.scrollTop=0),d.classList.toggle(`active`,U===`build`),f.classList.toggle(`active`,U===`simulate`),d.setAttribute(`aria-selected`,U===`build`?`true`:`false`),f.setAttribute(`aria-selected`,U===`simulate`?`true`:`false`),m.classList.toggle(`hidden`,U!==`simulate`),h.classList.toggle(`hidden`,U!==`simulate`),g.classList.toggle(`hidden`,U!==`simulate`),hi.textContent=U===`simulate`?`MODE: LIVE GPU MULTIPHYSICS`:`MODE: BUILD CAD`,U===`simulate`?(No({restoreFocus:!1}),ec()):($s(),ss()),$?.syncToolbarUi?.(),Fo(),Go({sim:U===`simulate`}),!rs&&es&&es.getStatus().connected&&es.publishSimControl({mode:U,simPlaying:Xi,simDtSec:Zi,reset:!1}))}function nc(e,{preserveSimParam:t=!1,activeTemplateId:n=void 0}={}){let r=mt(e);if(r.parts.length>384)throw RangeError(`Assembly exceeds 384 primitive limit`);if(yo(r.parts)>96)throw RangeError(`Assembly exceeds 96 rigid body limit`);if(re(r.parts)>64)throw RangeError(`Assembly exceeds 64 unique material limit`);let i=yt(r);va=!1,Lo();let a=Yi;Yi=!0;try{tc(`build`)}finally{Yi=a}G=r,K=i,Wa=on(r.workingScaleM??(i.scaleChart?.isIdentityChart?1:i.scaleChart.chartScaleM));let o=Number.isFinite(r.simDtSec)&&r.simDtSec>0;o?(Zi=ur(r.simDtSec,{allowExtended:!0}),Qi=!0):Qi=!1,ga+=1;let c=s.some(e=>e.id===G.id);if(typeof n==`string`&&n.trim()){ja=n.trim(),Ma=null,wn(ja);let e=ja;Ra(()=>rn(e))}else (n===null||c||r.parts.length===0)&&(ja=null,Ma=null,Ke(),Ra(()=>Tn()));c&&(I.value=G.id),Hr.value=G.environment,ds(),wt.value=G.name,J=G.parts.length>0?0:-1,Ga=-1,Ka=J,Y.clear(),J>=0&&Y.add(J),ss(),Ws(),Ys(),Ks(),ks(),Do=!0;try{zo()}finally{Do=!1}Qo({autoAdoptDefault:!o,forceReset:!Qi}),$?.onPartSelectionChanged?.(),Eo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),No(),Go({presetId:c?G.id:null,templateId:ja,empty:G.parts.length===0,sim:t&&U===`simulate`}),!rs&&es&&es.getStatus().connected&&es.publishAssemblyEdit(G,{reason:`load-assembly`})}function rc(e,t,n={}){if(Js(),G.parts.length>=384)return Q(`Reached maximum of 384 primitives.`),-1;if(yo(G.parts)>=96)return Q(`Reached maximum of 96 rigid bodies.`),-1;let r=J>=0?G.parts[J]:null,i=n.material||R?.value||`Al`,a=n.isotope===void 0?R?.value?ie(i,Te?.value||null):null:ie(i,n.isotope),o=n.polytopeId===void 0?R?.value?ce(Ee?.value||null):null:ce(n.polytopeId);tc(`build`);let s=Wa,c=n.alreadyScaled?t:Math.abs(Math.log10(s))>.05&&t?.verts?{...t,verts:t.verts.map(e=>[e[0]*s,e[1]*s,e[2]*s])}:t,l=r&&Math.abs(Math.log10(Math.max(1e-16,r.scale[0],r.scale[1],r.scale[2])/(.14*s)))<=2.5,u=Array.isArray(n.pos)?[...n.pos]:l?[Math.max(-et,Math.min(et,r.pos[0]+r.scale[0]+.24*s)),r.pos[1],r.pos[2]]:[0,.22*s,0],d=Wn({id:`mesh-${_a++}-${Date.now().toString(36).slice(-4)}`,name:`${a||i} ${e} ${G.parts.length+1}`,shape:`CustomMesh`,customMesh:c,material:i,isotope:a,polytopeId:o,pos:u,rotDeg:Array.isArray(n.rotDeg)?[...n.rotDeg]:[0,0,0]},G.parts.length);return Ga=J,G.parts.push(d),J=G.parts.length-1,Ka=J,Y.clear(),Y.add(J),Ds({refreshList:!0,refreshInspector:!0}),Q(`Added editable Wings3D ${e} (${Xe(s,2)} scale).`),J}let $=Fa({viewportEl:t.parentElement||document.body,getParts:()=>G.parts,setParts:e=>{G.parts=e,J>=G.parts.length&&(J=G.parts.length-1),Y.clear(),J>=0&&Y.add(J)},getSelectedIdx:()=>J,getMultiSelectedIndices:()=>[...Y].filter(e=>e>=0&&e<G.parts.length),selectPartIndex:(e,t)=>Ns(e,t),addCustomMeshPart:rc,markAssemblyMutated:e=>{Ds(e),$?.syncToolbarUi?.()},showToast:Q,isBuildMode:()=>U===`build`,signal:i}),ic=null,ac=e=>{!e||!A||(A.classList.remove(`hidden`),j&&(j.textContent=`${e.planetName} · g=${e.gravityMS2.toFixed(1)} · ${Math.round(e.surfaceTempK)}K`))},oc=In({onPlanetContext:e=>ac(e),onLoadEditAssembly:(e,t)=>{ic=t||null;try{nc(e),Q(`Editing deployed machine "${e.name}"`)}catch(e){Q(`Could not load machine for edit: ${e?.message||e}`)}},signal:i});oc.isEmbeddedFromUniverses&&ac(oc.getPlanetContext()),M?.addEventListener(`click`,()=>{Js();let e=oc.deployAssemblyToWorld(G,{editMachineId:ic});e.ok?Q(`Deployed "${e.assembly.name}" into Universes world!`):Q(`Add at least one part before deploying to world.`)},{signal:i});let sc={origin:[0,-.78,1.85],yaw:0,scale:1},cc=Kn({radialItems:[`Body`,`Face`,`Edge`,`Vert`,`Extrude`,`Inset`,`Smooth`,`Sim`],rayLengthM:4.5,initialTurnMode:`snap`}),lc=Yn({title:`ULG WORKSHOP VR`,accentHex:`#10b981`,tabs:[{id:`build`,label:`Sculpt & CAD`},{id:`mats`,label:`Materials`},{id:`presets`,label:`Machines`},{id:`sim`,label:`Sim & VR`}],initialOpen:!0,initialDockMode:`floating`,defaultSideOffset:-.5,defaultDistanceM:.98,defaultDropM:.28,defaultWidthM:.54}),uc=null,dc=null,fc=null,pc=`normal`,mc=!1,hc=`move`,gc=null,_c=null,vc=1,yc=0,bc=``,xc=null,Sc=hn(a,{onStateChange:e=>{E&&(E.classList.toggle(`active`,e.active),E.setAttribute(`aria-pressed`,e.active?`true`:`false`),E.textContent=e.active?e.mode===`webxr-ar`?`🥽 Exit AR`:e.mode===`webxr-native`?`🥽 Exit VR`:`🥽 Exit SBS`:`🥽 VR/AR`,e.active&&(lc.setOpen(!1),lc.setOpen(!0),cc.setRadialMenuOpen(!0),Q(`WebXR: ${e.statusText}`)))}});function Cc(e,t){return e===`x`?{dir:[1,0,0],color:[1,.3,.3,.96]}:e===`y`?{dir:[0,1,0],color:[.24,.96,.44,.96]}:e===`z`?{dir:[0,0,1],color:[.3,.68,1,.96]}:{dir:t||[0,1,0],color:[.24,.96,1,.96]}}function wc(e){if(!fc)return;let t=G.parts[fc.idx];if(!t)return;let n=Math.max(fc.minVal,Math.min(fc.maxVal,e)),r=mc&&fc.snapStep>0?Math.round(n/fc.snapStep)*fc.snapStep:n;fc.currentVal=r;let i=fc.applyFn(fc.baseMesh,fc.baseSel,r,fc.axisLock);i?.mesh&&(t.customMesh=i.mesh,Array.isArray(i.selection)&&$.setSubSelection(i.selection),Ds({refreshInspector:!1,refreshList:!1})),$.setVrModalVisual?.({active:!0,originWorld:fc.originWorld,axisDirWorld:fc.axisDirWorld,axisName:fc.axisLock,deltaM:fc.unit===`m`?r:r*.25,color:fc.axisColor})}function Tc({silent:e=!1}={}){if(!fc)return!1;let t=fc.label,n=fc.currentVal,r=fc.unit;if(fc=null,$.setVrModalVisual?.(null),Ds({refreshInspector:!0,refreshList:!0}),!e){let e=r===`m`?`${(n*1e3).toFixed(0)} mm`:n.toFixed(2);Q(`Applied ${t} (${e})`),lc.showBanner?.(`✓ Applied ${t} (${e})`,`success`,2200)}return!0}function Ec(){if(!fc)return!1;let e=fc.label,t=G.parts[fc.idx];return t&&(t.customMesh=dt(fc.baseMesh),$.setSubSelection(fc.baseSel)),fc=null,$.setVrModalVisual?.(null),Ds({refreshInspector:!0,refreshList:!0}),Q(`Cancelled VR modal drag.`),lc.showBanner?.(`Cancelled ${e}`,`warn`,1800),!0}function Dc({label:e,unit:t=`m`,initialVal:n=.06,minVal:r=-.6,maxVal:i=.6,snapStep:a=.005,sensitivity:o=1,axisOverride:s=null,applyFn:c}){Tc({silent:!0}),tc(`build`);let l=J>=0?G.parts[J]:null;if(!l)return!1;let u=$.ensureEditableMesh(l,{silent:!0});if(!u)return!1;let d=$.getSubSelection(),f=d.length>0?[...d]:[0];$.pushUndoSnapshot?.(`VR ${e}`);let p=$.getSubSelectionWorldFrame?.()||{center:[...l.pos],normal:[0,1,0]},m=s||pc||`normal`,h=Cc(m,p.normal),g=cc.getSnapshot(),_=g?.right?.gripPos?[...g.right.gripPos]:g?.right?.rayOrigin?[...g.right.rayOrigin]:[0,1.3,0];return fc={idx:J,label:e,unit:t,axisLock:m,axisDirWorld:h.dir,axisColor:h.color,originWorld:[...p.center],startHandPos:_,baseMesh:dt(u),baseSel:f,initialVal:n,currentVal:n,minVal:r,maxVal:i,snapStep:a,sensitivity:o,applyFn:c},wc(n),cc.pulseHaptic(`right`,.45,20),!0}function Oc(){Ec(),Js(),tc(`build`),$.pushUndoSnapshot?.(`Clear Workbench`),ja=null,Ke(),G=mt({id:`custom-vr-bench`,name:`Custom VR Assembly`,environment:G.environment||`earth-lab`,parts:[]}),J=-1,Ga=-1,Y.clear(),$.onPartSelectionChanged(),Ys(),Go({templateId:null,empty:!0}),Ds({refreshList:!0,refreshInspector:!0}),Q(`Cleared workbench — ready to sculpt!`)}function kc(){let e=lc.getActiveTab(),t=J>=0&&J<G.parts.length?G.parts[J]:null,n=q?q.getTelemetry?.():null,r=$.getSelectionMode(),i=$.getSubSelection().length,a=!!t,o=!!t?.customMesh?.virtualMirrorPlane,c=U===`simulate`?`SIM ${Xi?`LIVE`:`PAUSED`} • ${G.parts.length} parts`:`WINGS3D ${r.toUpperCase()} • ${G.parts.length} parts${i>0?` • ${i} sel`:``}`,l={move:`Free 3D`,move_normal:`Normal`,scale:`Scale`,relax:`Relax`},u={normal:`NORMAL`,x:`X-AXIS`,y:`Y-AXIS`,z:`Z-AXIS`},d=fc?fc.unit===`m`?`${fc.currentVal>=0?`+`:``}${(fc.currentVal*1e3).toFixed(0)} mm`:`${fc.currentVal.toFixed(2)}`:``,f=$.getMagnetState?.()||{enabled:!1,radius:.22,profile:`bell`},p=f.enabled?`Mag: ${f.profile.toUpperCase()}`:`Magnet: OFF`,m=f.enabled?`r=${Math.round(f.radius*100)} cm`:`Soft Falloff`,h=[`Fluid/Temp`,`EM/B-Field`,`Neutrons`,`Flux`,`Solid`],g=Number(n?.moltenMassKg||n?.mpmMoltenKg||0),_=Number(n?.totalKeJ??n?.kineticEnergyJ??0),v=Math.round(Number(n?.maxSolidTempK??n?.maxTempK??300)),y=_c?`BIMANUAL TURNTABLE  •  Scale ${sc.scale.toFixed(2)}×  •  Yaw ${Math.round(sc.yaw*180/Math.PI)}°  •  Spread hands to zoom`:fc?`MODAL: ${fc.label}  Δ=${d}  •  ${u[fc.axisLock]||`NORMAL`}  •  Move Hand, Trigger=Apply, B=Cancel`:U===`simulate`&&n?`Tmax ${v}K • Contacts ${n.contactCount||0}${g>.05?` • Melt ${g.toFixed(1)}kg`:` • KE ${_.toFixed(1)}J`} • ${h[ca]||`Solid`}`:t?`Selected: ${t.name} (${t.isotope||t.material})  •  ${r===`body`?`Snap: ${mc?`25mm`:`Free`}`:`${i} ${r}(s) • ${f.enabled?`Mag:${f.profile.toUpperCase()} ${Math.round(f.radius*100)}cm`:`Tweak:${l[hc]}`}`}`:`Workbench empty — tap + Box / + Gear / + Sphere to sculpt from first principles`,b=$.getHoverHit?.(),x=fc?`Live 6-DOF Wings3D Drag active (${d}) — Pull/Push Right Hand, Trigger to Apply, B to Cancel`:b&&r!==`body`?`Hover ${r.toUpperCase()} #${b.faceIdx??b.edgeIdx??b.vertIdx} — Hold Trigger & Move Hand to Direct Tweak (${l[hc]})`:bc?`Hovering: ${bc} — ${r===`body`?`Trigger to 6-DOF Grab`:`Trigger to Pick & Direct Tweak ${r}`}`:``,S=[],C=4;if(e===`build`){let e=fc?[{id:`modal:apply`,label:`✓ Apply`,sublabel:`${d}`,tone:`primary`,active:!0},{id:`modal:cancel`,label:`✕ Cancel`,sublabel:`Restore Mesh`,tone:`danger`},{id:`axis:cycle`,label:`Axis: ${u[pc]}`,sublabel:`Constraint`,active:!0},{id:`act:snap`,label:`Snap 5mm`,sublabel:mc?`ON`:`Free`,active:mc}]:[{id:`sel:body`,label:`Body`,sublabel:`Whole Part`,active:r===`body`},{id:`sel:face`,label:`Face`,sublabel:`Polygons`,active:r===`face`},{id:`sel:edge`,label:`Edge`,sublabel:`Loops/Bevel`,active:r===`edge`},{id:`sel:vertex`,label:`Vertex`,sublabel:`Points`,active:r===`vertex`}];S=r===`face`?[...e,{id:`op:extrude`,label:`Extrude`,sublabel:`6-DOF Pull`,tone:`primary`,disabled:!a},{id:`op:inset`,label:`Inset`,sublabel:`6-DOF Ring`,disabled:!a},{id:`op:face-bevel`,label:`Bevel`,sublabel:`6-DOF Chamfer`,disabled:!a},{id:`op:bridge`,label:`Bridge`,sublabel:`Join 2 Faces`,disabled:!a||i<2},{id:`op:bump`,label:`Bump`,sublabel:`6-DOF Pad`,disabled:!a},{id:`op:intrude`,label:`Intrude`,sublabel:`Hollow Shell`,disabled:!a},{id:`axis:cycle`,label:`Axis: ${u[pc]}`,sublabel:`Pull Dir`,active:pc!==`normal`},{id:`op:mirror-face`,label:o?`Freeze Sym`:`Mirror Face`,sublabel:o?`Weld Halves`:`Live Sym Plane`,active:o,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[hc]}`,sublabel:`Hold Trigger`,active:!0},{id:`op:smooth`,label:`Smooth CC`,sublabel:`Subdivide`,disabled:!a},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`}]:r===`edge`?[...e,{id:`op:loop-sel`,label:`Edge Loop`,sublabel:`Select Loop`,tone:`primary`,disabled:!a},{id:`op:ring-sel`,label:`Edge Ring`,sublabel:`Select Ring`,disabled:!a},{id:`op:loop-cut`,label:`Loop Cut`,sublabel:`Split Loop`,disabled:!a},{id:`op:edge-bevel`,label:`Bevel Edge`,sublabel:`Chamfer`,disabled:!a},{id:`op:edge-connect`,label:`Connect`,sublabel:`Split Ring`,disabled:!a},{id:`op:edge-slide`,label:`Slide`,sublabel:`Shift Edge`,disabled:!a},{id:`op:circularise`,label:`Circularise`,sublabel:`Round Loop`,disabled:!a},{id:`op:hard-edge`,label:`Hard Crease`,sublabel:`Sharp Edge`,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[hc]}`,sublabel:`Hold Trigger`,active:!0},{id:`act:wire`,label:`Wireframe`,sublabel:$.isWireframeEnabled()?`ON`:`OFF`,active:$.isWireframeEnabled()},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`}]:r===`vertex`?[...e,{id:`op:vert-connect`,label:`Connect`,sublabel:`Split Face`,tone:`primary`,disabled:!a},{id:`op:vert-bevel`,label:`Bevel Vert`,sublabel:`Facet Corner`,disabled:!a},{id:`op:vert-weld`,label:`Weld`,sublabel:`Merge Near`,disabled:!a},{id:`op:vert-tighten`,label:`Tighten`,sublabel:`Relax Mesh`,disabled:!a},{id:`op:vert-inflate`,label:`Inflate`,sublabel:`Push Normal`,disabled:!a},{id:`op:vert-dissolve`,label:`Dissolve`,sublabel:`Clean Vert`,tone:`danger`,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[hc]}`,sublabel:`Hold Trigger`,active:!0},{id:`mag:rad`,label:`Mag R ${Math.round(f.radius*100)}cm`,sublabel:`Cycle Falloff R`,active:f.enabled},{id:`act:wire`,label:`Wireframe`,sublabel:$.isWireframeEnabled()?`ON`:`OFF`,active:$.isWireframeEnabled()},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`},{id:`mode:toggle`,label:U===`simulate`?`To Build`:`Simulate!`,sublabel:`GPU Physics`,tone:`primary`,active:U===`simulate`}]:[...e,{id:`add:Box`,label:`+ Box`,sublabel:`Cube Block`},{id:`add:Cylinder`,label:`+ Cylinder`,sublabel:`Shaft/Wheel`},{id:`add:Sphere`,label:`+ Sphere`,sublabel:`Ball`},{id:`add:Gear`,label:`+ Gear`,sublabel:`12-Tooth`},{id:`add:Tube`,label:`+ Tube`,sublabel:`Hollow Bore`},{id:`add:Blade`,label:`+ Blade`,sublabel:`Turbine`},{id:`op:smooth`,label:`Smooth CC`,sublabel:`Catmull-Clark`,disabled:!a},{id:`op:mirror-x`,label:o?`Freeze Sym`:`Mirror X`,sublabel:o?`Commit Mirror`:`Symmetry`,active:o,disabled:!a},{id:`act:snap`,label:`Grid Snap`,sublabel:mc?`25mm ON`:`Free 6-DOF`,active:mc},{id:`act:dup`,label:`Duplicate`,sublabel:`Clone Part`,disabled:!a},{id:`act:clear`,label:`New Empty`,sublabel:`Clear Bench`,tone:`danger`},{id:`mode:toggle`,label:U===`simulate`?`To Build`:`Simulate!`,sublabel:`Run GPU Physics`,tone:`primary`,active:U===`simulate`}]}else if(e===`mats`){let e=[[`Fe`,`Iron`,`Ferro Steel`],[`Al`,`Aluminum`,`Light Alloy`],[`Cu`,`Copper`,`Conductor`],[`Ti`,`Titanium`,`Aerospace`],[`W`,`Tungsten`,`3695K Armor`],[`Au`,`Gold`,`Noble Metal`],[`SiO2`,`Glass`,`Dielectric`],[`H2O`,`Water/Ice`,`Thermal`],[`Na`,`Sodium`,`Reactive`],[`Li`,`Lithium`,`Fusion/Cell`],[`U`,`Uranium`,`Actinide`],[`NdFeB`,`Neodymium`,`Strong Magnet`]],n=t?t.material:R?.value||`Fe`,r=t?t.isotope||null:Te?.value||null,i=ne(n)||[];if(S=e.map(([e,t,r])=>({id:`mat:${e}`,label:`${e} ${t}`,sublabel:r,active:n===e})),i.length>0){let e=[...i].sort((e,t)=>{let n=e=>{let t=String(e.isotope||``);return t===`U-235`||t===`Pu-239`||t===`Li-6`||t===`Co-60`||t===`H-2`||t===`H-3`?0:t===`U-238`||t===`B-10`||t===`Fe-56`||t===`Cu-63`||e.fissile?1:e.absorber?2:3};return n(e)-n(t)}).slice(0,4).map(e=>{let t=typeof e==`string`?e:e.isotope||e.symbol||String(e),i=typeof e==`object`&&e&&(e.roleHint||e.detail)||`${n} Isotope`;return{id:`iso:${t}`,label:t.slice(0,14),sublabel:r===t?`Active Isotope`:String(i).slice(0,15),tone:`primary`,active:r===t}});for(;e.length<4;){let t=[{id:`mat:U-235`,label:`U-235 Fissile`,sublabel:`Reactor Core`,active:r===`U-235`},{id:`mat:Co-60`,label:`Co-60 Gamma`,sublabel:`Cherenkov`,active:r===`Co-60`},{id:`mat:Li-6`,label:`Li-6 Breeder`,sublabel:`Tritium Fuel`,active:r===`Li-6`},{id:`mat:C`,label:`C Graphite`,sublabel:`Moderator`,active:n===`C`}][e.length];e.push(t)}S.push(...e)}else S.push({id:`mat:U-235`,label:`U-235 Fissile`,sublabel:`Reactor Core`,active:r===`U-235`},{id:`mat:Co-60`,label:`Co-60 Gamma`,sublabel:`Cherenkov`,active:r===`Co-60`},{id:`mat:Li-6`,label:`Li-6 Breeder`,sublabel:`Tritium Fuel`,active:r===`Li-6`},{id:`mat:C`,label:`C Graphite`,sublabel:`Moderator`,active:n===`C`})}else e===`presets`?(C=4,S=s.slice(0,12).map(e=>({id:`preset:${e.id}`,label:e.name.replace(/\s*\(.*\)/,``).slice(0,17),sublabel:`${e.parts.length} parts`,active:G.id===e.id}))):S=[{id:`mode:build`,label:`Build CAD`,sublabel:`Edit Parts`,active:U===`build`},{id:`mode:sim`,label:`Simulate`,sublabel:`Live GPU`,tone:`primary`,active:U===`simulate`},{id:`sim:play`,label:Xi?`Pause Sim`:`Play Sim`,sublabel:Xi?`Running`:`Paused`,active:Xi},{id:`sim:reset`,label:`Reset Sim`,sublabel:`Rebuild State`},{id:`tool:1`,label:`Poke / Pull`,sublabel:`Trigger Force`,active:vc===1},{id:`tool:2`,label:`Heat Torch`,sublabel:`3000K Melt`,active:vc===2},{id:`tool:3`,label:`Cryo Freeze`,sublabel:`50K Quench`,active:vc===3},{id:`ov:cycle`,label:`Field View`,sublabel:[`Fluid/Temp`,`EM/B-Field`,`Neutrons`,`Flux`,`Solid Only`][ca]||`Solid`,active:ca<4},{id:`vr:turn`,label:`Turn: ${cc.getTurnMode()===`snap`?`Snap 30°`:`Smooth`}`,sublabel:`Right Stick X`,active:cc.getTurnMode()===`snap`},{id:`vr:recenter`,label:`Recenter`,sublabel:`Reset Tabletop`},{id:`vr:scale1`,label:`Scale 1:1`,sublabel:`${sc.scale.toFixed(2)}× Scale`},{id:`vr:deploy`,label:`Send to Space`,sublabel:`Universes World`,tone:`primary`}];return{subtitle:c,statusLine:y,hoverHint:x,footerHint:`L-Stick: Walk  •  R-Stick: Turn / Height  •  Grip: Drag Table  •  2×Grip: Scale  •  Y: Menu`,columns:C,buttons:S}}function Ac(e,t){if(e){if(cc.pulseHaptic(`right`,.45,20),e===`__panel_exit__`){Sc.exitXr();return}if(e===`__panel_hide__`){cc.setRadialMenuOpen(!1);return}if(e===`modal:apply`){Tc();return}if(e===`modal:cancel`){Ec();return}if(e===`axis:cycle`){let e=[`normal`,`x`,`y`,`z`];if(pc=e[(e.indexOf(pc)+1)%e.length],fc){let e=$.getSubSelectionWorldFrame?.()||{normal:[0,1,0]},t=Cc(pc,e.normal);fc.axisLock=pc,fc.axisDirWorld=t.dir,fc.axisColor=t.color,wc(fc.currentVal)}return}if(fc&&e!==`act:snap`&&Tc({silent:!0}),e.startsWith(`add:`)){Nc(e.slice(4));return}if(e===`sel:grow`){let e=J>=0?G.parts[J]:null;e?.customMesh&&$.setSubSelection(or(e.customMesh,$.getSelectionMode(),$.getSubSelection()));return}if(e===`sel:shrink`){let e=J>=0?G.parts[J]:null;e?.customMesh&&$.setSubSelection(kn(e.customMesh,$.getSelectionMode(),$.getSubSelection()));return}if(e.startsWith(`sel:`)){tc(`build`),$.setSelectionMode(e.slice(4));return}if(e===`op:extrude`){Dc({label:`Extrude`,unit:`m`,initialVal:.08,minVal:-.45,maxVal:.55,snapStep:.005,sensitivity:1.15,applyFn:(e,t,n,r)=>yn(e,t,n,r)});return}if(e===`op:inset`){Dc({label:`Inset`,unit:`frac`,initialVal:.25,minVal:.04,maxVal:.85,snapStep:.02,sensitivity:1.6,applyFn:(e,t,n)=>fr(e,t,n,!0)});return}if(e===`op:face-bevel`){Dc({label:`Face Bevel`,unit:`m`,initialVal:.025,minVal:.004,maxVal:.14,snapStep:.002,sensitivity:.35,applyFn:(e,t,n)=>dn(e,t,n)});return}if(e===`op:bridge`){tc(`build`),$.runImmediateOp(`VR Bridge`,(e,t)=>gn(e,t));return}if(e===`op:bump`){Dc({label:`Bump`,unit:`m`,initialVal:.05,minVal:-.25,maxVal:.35,snapStep:.005,sensitivity:1,applyFn:(e,t,n)=>Hn(e,t,n)});return}if(e===`op:intrude`){tc(`build`),$.runImmediateOp(`VR Intrude`,(e,t)=>an(e,t.length?t:[0],.04));return}if(e===`op:face-flatten`){tc(`build`),$.runImmediateOp(`VR Flatten`,(e,t)=>rr(e,t.length?t:[0],`normal`));return}if(e===`op:face-dissolve`){tc(`build`),$.runImmediateOp(`VR Face Dissolve`,(e,t)=>xn(e,t.length?t:[0]));return}if(e===`op:loop-sel`){let e=J>=0?G.parts[J]:null;if(e?.customMesh){let t=$.getSubSelection();$.setSubSelection(tt(e.customMesh,t))}return}if(e===`op:ring-sel`){let e=J>=0?G.parts[J]:null;if(e?.customMesh){let t=$.getSubSelection();$.setSubSelection(Qe(e.customMesh,t))}return}if(e===`op:loop-cut`){Dc({label:`Loop Cut`,unit:`frac`,initialVal:.5,minVal:.12,maxVal:.88,snapStep:.05,sensitivity:1.4,applyFn:(e,t,n)=>Bn(e,t,n)});return}if(e===`op:edge-bevel`){Dc({label:`Edge Bevel`,unit:`m`,initialVal:.02,minVal:.003,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>pn(e,t,Math.max(.003,n))});return}if(e===`op:edge-connect`){tc(`build`),$.runImmediateOp(`VR Edge Connect`,(e,t)=>qn(e,t,.5));return}if(e===`op:edge-slide`){Dc({label:`Edge Slide`,unit:`frac`,initialVal:.15,minVal:-.85,maxVal:.85,snapStep:.05,sensitivity:1.8,applyFn:(e,t,n)=>Mn(e,t,n)});return}if(e===`op:circularise`){tc(`build`),$.runImmediateOp(`VR Circularise`,(e,t)=>Qn(e,t,1));return}if(e===`op:hard-edge`){tc(`build`),$.runImmediateOp(`VR Hard Crease`,(e,t)=>cn(e,t,!0));return}if(e===`op:edge-dissolve`){tc(`build`),$.runImmediateOp(`VR Edge Dissolve`,(e,t)=>nn(e,t));return}if(e===`op:vert-connect`){tc(`build`),$.runImmediateOp(`VR Vertex Connect`,(e,t)=>bt(e,t));return}if(e===`op:vert-bevel`){tc(`build`),$.runImmediateOp(`VR Vertex Bevel`,(e,t)=>En(e,t.length?t:[0],.025));return}if(e===`op:vert-weld`){tc(`build`),$.runImmediateOp(`VR Vertex Weld`,(e,t)=>_t(e,t,.05));return}if(e===`op:vert-tighten`){tc(`build`),$.runImmediateOp(`VR Tighten`,(e,t)=>ut(e,t,.35));return}if(e===`op:vert-inflate`){Dc({label:`Inflate`,unit:`m`,initialVal:.03,minVal:-.15,maxVal:.25,snapStep:.005,sensitivity:.6,applyFn:(e,t,n)=>it(e,t,n)});return}if(e===`op:vert-dissolve`){tc(`build`),$.runImmediateOp(`VR Vertex Dissolve`,(e,t)=>Ct(e,t));return}if(e===`op:smooth`){tc(`build`),$.runImmediateOp(`VR Catmull-Clark`,e=>Qt(e,1));return}if(e===`op:mirror-face`){if(tc(`build`),(J>=0?G.parts[J]:null)?.customMesh?.virtualMirrorPlane)$.runImmediateOp(`VR Freeze Mirror`,e=>Gn(e)),lc.showBanner?.(`✓ Mirror Frozen into Watertight Solid!`,`success`,2400);else{let e=$.getSubSelection();$.runImmediateOp(`VR Mirror Face`,t=>Mt(t,e.length?e[0]:`x`)),lc.showBanner?.(`✓ Live Virtual Mirror Symmetry Plane ON`,`success`,2200)}return}if(e===`op:mirror-x`){tc(`build`),(J>=0?G.parts[J]:null)?.customMesh?.virtualMirrorPlane?($.runImmediateOp(`VR Freeze Mirror`,e=>Gn(e)),lc.showBanner?.(`✓ Mirror Frozen into Watertight Solid!`,`success`,2400)):($.runImmediateOp(`VR Virtual Mirror X`,e=>Mt(e,`x`)),lc.showBanner?.(`✓ Live X-Symmetry Mirror Plane ON`,`success`,2200));return}if(e===`op:hollow`){Dc({label:`Hollow Shell`,unit:`m`,initialVal:.025,minVal:.008,maxVal:.08,snapStep:.005,sensitivity:.25,applyFn:(e,t,n)=>pt(e,Math.max(.006,n))});return}if(e===`mag:cycle`){let e=$.cycleMagnetMode?.();lc.showBanner?.(e?.enabled?`✓ Magnet Soft-Selection: ${e.profile.toUpperCase()} (r=${Math.round(e.radius*100)} cm)`:`Magnet Soft-Selection OFF`,e?.enabled?`success`:`warn`,2e3);return}if(e===`mag:rad`){let e=$.getMagnetState?.()||{enabled:!1,radius:.22,profile:`dome`},t=[.16,.26,.38,.55],n=t.find(t=>t>e.radius+.02)||t[0];$.setMagnetState?.({enabled:!0,radius:n}),lc.showBanner?.(`✓ Magnet Radius: ${Math.round(n*100)} cm`,`success`,1800);return}if(e===`tweak:cycle`){let e=[`move`,`move_normal`,`scale`,`relax`];hc=e[(e.indexOf(hc)+1)%e.length];return}if(e===`act:wire`){$.setWireframeEnabled(!$.isWireframeEnabled());return}if(e===`act:clear`){Oc();return}if(e===`act:snap`){mc=!mc;return}if(e===`act:dup`){ct?.click();return}if(e===`act:del`){ht?.click();return}if(e===`act:undo`){$.undo?.(),lc.showBanner?.(`↶ Undo Applied`,`warn`,1600);return}if(e.startsWith(`iso:`)){let t=e.slice(4),n=ie(J>=0&&G.parts[J]?G.parts[J].material:R?.value||t.split(`-`)[0],t);Te&&n&&(Te.value=n),J>=0&&G.parts[J]&&(G.parts[J].isotope=n,Ds({restartIfSim:U===`simulate`,refreshList:!0,refreshInspector:!0})),lc.showBanner?.(`✓ Isotope Assigned: ${n||t}`,`success`,2200);return}if(e.startsWith(`mat:`)){let t=e.slice(4),n=t.includes(`-`),r=n?t.split(`-`)[0]:t;R&&(R.value=r);let i=n?ie(r,t):null;Te&&(Te.value=i||``),J>=0&&G.parts[J]&&(G.parts[J].material=r,G.parts[J].isotope=i,Ds({restartIfSim:U===`simulate`,refreshList:!0,refreshInspector:!0})),lc.showBanner?.(`✓ Material Assigned: ${i||r}`,`success`,2e3);return}if(e.startsWith(`preset:`)){let t=e.slice(7),n=s.find(e=>e.id===t);n&&(Ec(),$.setSelectionMode(`body`),nc(n));return}if(e===`mode:toggle`){tc(U===`simulate`?`build`:`simulate`);return}if(e===`mode:build`){tc(`build`);return}if(e===`mode:sim`){tc(`simulate`);return}if(e===`sim:play`){U!==`simulate`&&tc(`simulate`),Qs(!Xi);return}if(e===`sim:reset`){tc(`build`),tc(`simulate`);return}if(e.startsWith(`tool:`)){vc=Number(e.slice(5))||1;return}if(e===`ov:cycle`){ca=(ca+1)%5,Ur&&(Ur.value=String(ca));return}if(e===`vr:turn`){cc.setTurnMode(cc.getTurnMode()===`snap`?`smooth`:`snap`);return}if(e===`vr:recenter`){sc.origin=[0,-.78,1.85],sc.yaw=0,sc.scale=1,lc.recenter(t,sc.scale,{centered:!1});return}if(e===`vr:scale1`){sc.scale=1;return}e===`vr:deploy`&&(oc.deployAssemblyToWorld(G,{editMachineId:ic})?.ok?lc.showBanner?.(`✓ Deployed "${G.name}" to Space World!`,`success`,2600):lc.showBanner?.(`Add at least 1 part before deploying!`,`danger`,2200))}}function jc(e,t,n){if(e.left.secondaryPressed){let t=lc.toggleOpen(e.head,sc.scale);cc.setRadialMenuOpen(t)}if(t.hoveredChanged&&cc.pulseHaptic(`right`,.16,8),t.clickedId&&Ac(t.clickedId,e.head),Math.abs(e.left.thumbstick[0])>.06||Math.abs(e.left.thumbstick[1])>.06){let t=1.45*sc.scale*Math.max(.005,Math.min(.05,n)),r=e.head.forwardFlat,i=e.head.rightFlat,a=-e.left.thumbstick[1]*t,o=e.left.thumbstick[0]*t;sc.origin[0]+=r[0]*a+i[0]*o,sc.origin[2]+=r[2]*a+i[2]*o}if(Math.abs(e.turnDeltaYawRad)>1e-5){let t=e.head.pos[0],n=e.head.pos[2],r=sc.origin[0]-t,i=sc.origin[2]-n,a=Math.cos(e.turnDeltaYawRad),o=Math.sin(e.turnDeltaYawRad);sc.origin[0]=t+r*a+i*o,sc.origin[2]=n-r*o+i*a,sc.yaw+=e.turnDeltaYawRad}if(Math.abs(e.right.thumbstick[1])>.08){let t=1.1*sc.scale*Math.max(.005,Math.min(.05,n));sc.origin[1]=Math.max(-2.5,Math.min(2.5,sc.origin[1]-e.right.thumbstick[1]*t))}if(U===`build`&&e.left.primaryPressed&&(fc?Ec():$.undo?.(),cc.pulseHaptic(`left`,.35,16)),_c=null,!t.panelCapturedInput&&!dc&&e.worldGrab.active&&(sc.origin[0]+=e.worldGrab.deltaRigOrigin[0],sc.origin[1]=Math.max(-2.5,Math.min(2.5,sc.origin[1]+e.worldGrab.deltaRigOrigin[1])),sc.origin[2]+=e.worldGrab.deltaRigOrigin[2],e.worldGrab.mode===`two-hand`&&(sc.scale=Math.max(.25,Math.min(4,sc.scale/Math.max(.5,Math.min(2,e.worldGrab.scaleRatio)))),sc.yaw+=e.worldGrab.deltaYaw,e.left.gripPos&&e.right.gripPos&&(_c={leftPos:[...e.left.gripPos],rightPos:[...e.right.gripPos]}))),bc=``,xc=null,gc=null,t.panelCapturedInput)return $.setVrTweakVisual?.(null),dc&&!e.right.triggerDown&&(dc=null),{rightHitDist:t.hit?.dist??null,rightHitPos:t.hit?.worldPos??null,rightHitNormal:t.hit?.normal??null};let r=e.right;if(!r.connected||!r.rayOrigin||!r.rayDir)return $.setVrTweakVisual?.(null),{rightHitDist:null,rightHitPos:null,rightHitNormal:null};let i={origin:r.rayOrigin,dir:r.rayDir},a=wa(i,G.parts);if(a.index>=0&&G.parts[a.index]){let e=G.parts[a.index];bc=`${e.name} (${e.isotope||e.material})`}if(U===`build`){if(fc){let e=r.gripPos||r.rayOrigin,t=[e[0]-fc.startHandPos[0],e[1]-fc.startHandPos[1],e[2]-fc.startHandPos[2]],n=fc.axisDirWorld,i=t[0]*n[0]+t[1]*n[1]+t[2]*n[2],o=Math.abs(i)>1e-4?i:t[1]+t[0]*.5;return wc(fc.initialVal+o*fc.sensitivity),r.triggerPressed?(Tc(),cc.pulseHaptic(`right`,.55,22)):r.secondaryPressed&&(Ec(),cc.pulseHaptic(`right`,.35,16)),{rightHitDist:a.index>=0?a.dist:null,rightHitPos:a.point,rightHitNormal:null}}let e=$.getSelectionMode(),t=.16*sc.scale,n=null;if(e!==`body`&&!dc?(r.gripPos&&(n=$.updateHoverSubElementPoint?.(r.gripPos,t)||null),n?gc={center:[...r.gripPos],radius:t*.42,active:r.triggerDown}:$.updateHoverSubElement?.(i)):e===`body`&&$.updateHoverSubElement?.(i),r.triggerPressed){if(e!==`body`&&(n&&r.gripPos&&$.pickSubElementByPoint?.(r.gripPos,t,{shiftKey:r.squeezeDown})||$.pickSubElement(i,{shiftKey:r.squeezeDown}))&&J>=0&&G.parts[J]?.customMesh){cc.pulseHaptic(`right`,.42,18),$.pushUndoSnapshot?.(`VR Tweak (${hc})`);let e=G.parts[J],t=$.getSubSelectionWorldFrame?.()||{center:[...e.pos],normal:[0,1,0],normalLocal:[0,1,0]};dc={kind:`sub`,idx:J,viaProximity:!!n,startPos:[...r.gripPos||r.rayOrigin],startCenterWorld:[...t.center],startNormalWorld:[...t.normal],startNormalLocal:[...t.normalLocal],baseMesh:dt(e.customMesh),baseSel:$.getSubSelection()}}else if(a.index>=0){Ns(a.index,{multi:!1}),$.onPartSelectionChanged(),cc.pulseHaptic(`right`,.45,22);let e=G.parts[a.index];dc={kind:`part`,idx:a.index,startHandPos:[...r.gripPos||r.rayOrigin],startHandQuat:zn(r.gripQuat||r.rayQuat||[0,0,0,1]),startPartPos:[...e.pos],startPartQuat:gt(e.rotDeg)}}}else if(r.triggerDown&&dc){let n=r.gripPos||r.rayOrigin;if(dc.kind===`part`&&G.parts[dc.idx]){let e=G.parts[dc.idx],t=mc?.025:0,i=e=>t>0?Math.round(e/t)*t:e;if(e.pos=[i(Math.max(-12,Math.min(12,dc.startPartPos[0]+(n[0]-dc.startHandPos[0])))),i(Math.max(.02,Math.min(12,dc.startPartPos[1]+(n[1]-dc.startHandPos[1])))),i(Math.max(-12,Math.min(12,dc.startPartPos[2]+(n[2]-dc.startHandPos[2]))))],$.setVrSnapGuides?.({pos:[...e.pos]}),r.gripQuat||r.rayQuat){let t=$n(zn(tn(zn(tn(zn(r.gripQuat||r.rayQuat),Sn(dc.startHandQuat))),dc.startPartQuat)));e.rotDeg=mc?t.map(e=>Math.round(e/15)*15):t.map(e=>Number(e.toFixed(1)))}Ds({refreshInspector:!1})}else if(dc.kind===`sub`&&J===dc.idx&&G.parts[J]?.customMesh){let i=[n[0]-dc.startPos[0],n[1]-dc.startPos[1],n[2]-dc.startPos[2]],a=Math.hypot(i[0],i[1],i[2]);if(dc.viaProximity&&r.gripPos&&(gc={center:[...r.gripPos],radius:t*.45,active:!0}),a>.002){let t=G.parts[J],n=gt(t.rotDeg),r=((e,t)=>{let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]})([-n[0],-n[1],-n[2],n[3]],i),o=$.getMagnetState?.()||null,s;if(hc===`move_normal`){let t=dc.startNormalWorld,n=i[0]*t[0]+i[1]*t[1]+i[2]*t[2],r=mc?Math.round(n/.025)*.025:n;s=qe(dc.baseMesh,{mode:e,selection:dc.baseSel,op:`move`,axis:`normal`,amount:r,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:dc.startCenterWorld,curWorld:[dc.startCenterWorld[0]+t[0]*r,dc.startCenterWorld[1]+t[1]*r,dc.startCenterWorld[2]+t[2]*r]})}else if(hc===`scale`){let t=Math.max(-.85,Math.min(2.5,(i[0]+i[1])*3.2));s=qe(dc.baseMesh,{mode:e,selection:dc.baseSel,op:`scale`,axis:`uniform`,amount:t,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:dc.startCenterWorld,curWorld:[dc.startCenterWorld[0]+i[0],dc.startCenterWorld[1]+i[1],dc.startCenterWorld[2]+i[2]]})}else if(hc===`relax`){let e=Math.max(0,Math.min(1,a*2.5));s=ut(dc.baseMesh,dc.baseSel,e),$.setVrTweakVisual?.({active:!0,startWorld:dc.startCenterWorld,curWorld:[dc.startCenterWorld[0]+i[0],dc.startCenterWorld[1]+i[1],dc.startCenterWorld[2]+i[2]]})}else{let t=mc?r.map(e=>Math.round(e/.025)*.025):r;s=qe(dc.baseMesh,{mode:e,selection:dc.baseSel,op:`move`,deltaVec:t,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:dc.startCenterWorld,curWorld:[dc.startCenterWorld[0]+i[0],dc.startCenterWorld[1]+i[1],dc.startCenterWorld[2]+i[2]]})}s?.mesh&&(t.customMesh=s.mesh,Ds({refreshInspector:!1}))}}}else r.triggerReleased?($.setVrTweakVisual?.(null),$.setVrSnapGuides?.(null),dc?.kind===`sub`&&Ds({refreshInspector:!0,refreshList:!1}),dc=null):($.setVrTweakVisual?.(null),$.setVrSnapGuides?.(null));if(r.primaryPressed)if(e===`face`)Dc({label:`Extrude`,unit:`m`,initialVal:.06,minVal:-.45,maxVal:.55,snapStep:.005,sensitivity:1.15,applyFn:(e,t,n,r)=>yn(e,t,n,r)});else if(e===`edge`){let e=J>=0?G.parts[J]:null,t=$.getSubSelection();e?.customMesh&&t.length===1?($.setSubSelection(tt(e.customMesh,t)),cc.pulseHaptic(`right`,.45,20)):Dc({label:`Edge Bevel`,unit:`m`,initialVal:.02,minVal:.003,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>pn(e,t,Math.max(.003,n))})}else e===`vertex`?Dc({label:`Vertex Bevel`,unit:`m`,initialVal:.025,minVal:.004,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>En(e,t,Math.max(.004,n))}):($.runImmediateOp(`VR Catmull-Clark`,e=>Qt(e,1)),cc.pulseHaptic(`right`,.55,24));else r.secondaryPressed&&(tc(`simulate`),cc.pulseHaptic(`right`,.45,22))}else if(U===`simulate`&&q){r.secondaryPressed&&(tc(`build`),cc.pulseHaptic(`right`,.45,22));let e=a.index>=0?a.dist:1.5*sc.scale,t=a.point||[i.origin[0]+i.dir[0]*e,Math.max(.05,i.origin[1]+i.dir[1]*e),i.origin[2]+i.dir[2]*e];if(r.triggerDown){let e=vc;xc={code:e,pos:t},q.setInteraction({mode:e,bodyIdx:-2,pos:t,strength:e===2?18e5:e===3?-14e5:75,radius:.48})}else r.triggerReleased&&q.setInteraction(null)}return{rightHitDist:a.index>=0?a.dist:null,rightHitPos:a.point,rightHitNormal:null}}function Mc(e,t,n,r,i,a){if(aa||ia)return;let s=performance.now(),c=yc>0?Math.max(1/180,Math.min(1/20,(s-yc)*.001)):1/72;yc=s;let l=t?.[0]?.refSpaceType===`local`||t?.[0]?.refSpaceType===`viewer`?1.55:0,u=[sc.origin[0],sc.origin[1]+l,sc.origin[2]],d=[0,Math.sin(sc.yaw*.5),0,Math.cos(sc.yaw*.5)],f=cc.update(r,i,a,{rigOrigin:u,rigQuat:d,rigScale:sc.scale,headPose:n,dtSec:c,nowMs:s}),p=lc.update({model:kc(),head:f.head,leftHand:f.left,rightHand:f.right,rigOrigin:u,rigQuat:d,rigScale:sc.scale}),m=jc(f,p,c),h=[sc.origin[0],sc.origin[1]+l,sc.origin[2]],g=[0,Math.sin(sc.yaw*.5),0,Math.cos(sc.yaw*.5)];cc.resyncRig({rigOrigin:h,rigQuat:g,rigScale:sc.scale}),lc.syncWorldPose({rigOrigin:h,rigQuat:g,rigScale:sc.scale,head:f.head,leftHand:f.left});let _=m.rightHitDist,v=m.rightHitPos,y=m.rightHitNormal;if(p.hit){let e=lc.getPose(),t=e?jn(e,p.hit.u,p.hit.v):null;t&&f.right.rayOrigin&&(v=t,_=Math.hypot(t[0]-f.right.rayOrigin[0],t[1]-f.right.rayOrigin[1],t[2]-f.right.rayOrigin[2]),y=e.normal)}uc=cc.buildXrOverlayGeometry({rigScale:sc.scale,rightHitDist:_,rightHitPos:v,rightHitNormal:y,proximitySphere:gc,bimanualRing:_c,simToolFx:U===`simulate`&&xc&&f.right.rayOrigin?{mode:xc.code,origin:[...f.right.rayOrigin],hitPos:[...xc.pos],timeSec:s*.001}:null,hideRadialWheel:!0});let b=U===`build`?$.buildOverlayGeometry():null,x=es?es.buildPeer3dOverlayGeometry(G):null,S=b;if(x&&x.length>0){let e=b?.lines,t=x;e&&e.length>0&&(t=new Float32Array(e.length+x.length),t.set(e,0),t.set(x,e.length)),S={lines:t,tris:b?.tris||null}}let C=-1;if(U===`build`&&J>=0&&(C=K.subPrims.findIndex(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===J),C<0&&Array.isArray(K.selfGravitatingHydroParts))){let e=K.selfGravitatingHydroParts.findIndex(e=>e.origPartIndex===J);e>=0&&(C=K.subPrims.length+e)}let w=Bs(),T=U===`build`&&$.getSelectionMode()===`body`?Ps():null;for(let e=0;e<t.length;e+=1){let n=t[e],r=un({rigOrigin:h,rigQuat:g,rigScale:sc.scale,xrEyeView:n,reversedZ:!1,nearOverride:.04,farOverride:160});o.render({camera:Z,compiled:K,session:U===`simulate`?q:null,selectedSubIdx:C,selectedSubIndices:w,gizmoPos:T,gizmoHoverAxis:-1,toolIndicator:xc,overlayMode:ca,emSensor:la,emFieldLines:pa,lightTheme:To(),lightsOut:ma,blackbodyLights:ha,wingsOverlay:S,inVolumeScene:Eo?.getRenderScene?.()||null,xrOverlay:uc,xrPanel:lc.isOpen()?lc:null,xrEyeView:{...n,eye:r.eye,vp:r.vp,invVp:r.invVp}})}if(U===`simulate`&&q&&Xi&&!ea&&!na){let e=q;oa(async()=>{if(aa||ia||q!==e)return;let t=!!e.compiled?.activePhysics?.neutronics,n=await e.step(Zi,{readTelemetry:t||no++%6==0});n&&q===e&&Zs(n)}).catch(()=>{})}}E?.addEventListener(`click`,()=>{Sc.toggleXr(Mc)},{signal:i});function Nc(e){if(Js(),G.parts.length>=384){Q(`Reached maximum of 384 primitives.`);return}if(yo(G.parts)>=96){Q(`Reached maximum of 96 rigid bodies (weld parts together to add more).`);return}let t=J>=0?G.parts[J]:null,n=R?.value||``,r=n||(e===`Tube`?`Fe`:e===`Torus`?`Cu`:`Al`),i=n?ie(r,Te?.value||null):null,a=n?ce(Ee?.value||null):null;if(re([...G.parts,{material:r,isotope:i,polytopeId:a}])>64){Q(`Cannot add ${i||r} ${e}: exceeds 64 unique material limit.`);return}let o=U===`simulate`;tc(`build`);let s=Wa,c=ae(r,i,a),l=s>=1e6&&c.boilTempK<120;G.parts.length===0&&s>=1e6&&G.environment===`earth_lab`&&(G.environment=`deep_space`,Hr&&(Hr.value=`deep_space`));let u=e===`Tube`?[.16,.14,.16]:e===`Cylinder`?[.09,.24,.09]:e===`Gear`?[.24,.045,.24]:e===`Blade`?[.025,.16,.08]:e===`Sphere`&&l?[.5,.5,.5]:[.14,.14,.14],d=[Math.max(Ze,Math.min(Rt,u[0]*s)),Math.max(Ze,Math.min(Rt,u[1]*s)),Math.max(Ze,Math.min(Rt,u[2]*s))],f=t&&Math.abs(Math.log10(Math.max(1e-16,t.scale[0],t.scale[1],t.scale[2])/Math.max(1e-16,d[0],d[1],d[2])))<=2.5,p=e=>Math.abs(e)>=.001&&Math.abs(e)<1e4?Number(e.toFixed(3)):e,m=f?[Math.max(-et,Math.min(et,p(t.pos[0]+t.scale[0]+d[0]+.04*s))),t.pos[1],t.pos[2]]:s>=1e6?G.parts.length===0?[0,0,0]:[Z.target[0]||0,Z.target[1]||0,Z.target[2]||0]:[0,p(Math.max(d[1]+.02*s,.2*s)),0],h=_a++,g=i&&r!==i.split(`-`)[0]?`${r} (${i})`:i||r,_=Wn({id:`part-${h}-${Date.now().toString(36).slice(-4)}`,name:`${g}${a?` (${a})`:``} ${e} ${G.parts.length+1}`,shape:e,material:r,isotope:i,polytopeId:a,pos:m,scale:d,tempK:l?12:300},G.parts.length);Ga=J,G.parts.push(_),J=G.parts.length-1,Ka=J,Y.clear(),Y.add(J),Ds({refreshList:!0,refreshInspector:!0}),$?.onPartSelectionChanged?.(),No(),Q(o?`Switched to Build CAD — added ${g} ${e} (${Xe(s,2)})`:`Added ${g} ${e} (${Xe(s,2)} scale)`)}d.addEventListener(`click`,()=>tc(`build`),{signal:i}),f.addEventListener(`click`,()=>tc(`simulate`),{signal:i}),m.addEventListener(`click`,()=>{if(ia){Qs(!1),Q(`WebGPU device lost — reload page to simulate.`);return}Qs(!Xi),!rs&&es&&es.getStatus().connected&&es.publishSimControl({mode:U,simPlaying:Xi,simDtSec:Zi,reset:!1})},{signal:i}),h.addEventListener(`click`,async()=>{!q||ia||na||(Qs(!1),await oa(async()=>{if(aa||ia||na||!q)return;let e=q,t=await e.step(Zi,{readTelemetry:!0});!aa&&!ia&&q===e&&Zs(t)}))},{signal:i}),di?.addEventListener(`input`,()=>{$o(Yo(di.value),{syncUrl:!1,pin:!0})},{signal:i}),di?.addEventListener(`change`,()=>{$o(Yo(di.value),{syncUrl:!0,pin:!0})},{signal:i}),pi?.addEventListener(`click`,e=>{let t=e.target?.closest?.(`button[data-dt-s], button[data-dt-ms]`);if(!t)return;let n=t.getAttribute(`data-dt-s`),r=t.getAttribute(`data-dt-ms`),i=n===null?r===null?NaN:Number(r)*.001:Number(n);Number.isFinite(i)&&i>0&&$o(i,{syncUrl:!0,pin:!0})},{signal:i}),mi?.addEventListener(`change`,()=>{let e=An(mi.value);e===null?Zo():$o(e,{syncUrl:!0,pin:!0})},{signal:i}),mi?.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),mi.blur())},{signal:i}),g.addEventListener(`click`,()=>{if(!(!q||ia)){if(q.reset(),Zs(q.getTelemetry()),Ja){let e=Is(Ja);Ja.smoothVel=[0,0,0],e&&(Ja.lastPos=[...e.pos])}Q(`Reset simulation state`),!rs&&es&&es.getStatus().connected&&es.publishSimControl({mode:U,simPlaying:Xi,simDtSec:Zi,reset:!0})}},{signal:i}),ee.addEventListener(`click`,()=>{u(To()?po:fo),Oo()},{signal:i}),te.addEventListener(`click`,()=>{ve.classList.remove(`mobile-open`);let e=me.classList.toggle(`mobile-open`);Po(),e&&P?.focus?.()},{signal:i}),N.addEventListener(`click`,()=>{me.classList.remove(`mobile-open`);let e=ve.classList.toggle(`mobile-open`);Po(),e&&oe?.focus?.()},{signal:i}),P?.addEventListener(`click`,()=>No({restoreFocus:!0}),{signal:i}),oe?.addEventListener(`click`,()=>No({restoreFocus:!0}),{signal:i}),pe?.addEventListener(`click`,()=>No({restoreFocus:!0}),{signal:i}),I?.addEventListener(`change`,()=>{let e=String(I.value||``);if(e.startsWith(`nuclear:`)){let t=e.slice(8),n=Ae.find(e=>e.id===t);n&&we&&(we.textContent=n.summary||``);return}let t=s.find(t=>t.id===e);t&&(Bo(t.id),we&&(we.textContent=t.description||``))},{signal:i}),be.addEventListener(`click`,()=>{let e=String(I.value||``);if(e.startsWith(`nuclear:`)&&Eo){let t=e.slice(8);Eo.activate(`nuclear`,t,{snapScale:!1,syncPart:!1,focusDock:!0});return}let t=s.find(t=>t.id===e)||s[0];nc(t,{activeTemplateId:null}),Q(`Loaded "${t.name}"`)},{signal:i}),Ce?.addEventListener(`click`,async()=>{let e=!!(ja&&G.id===ja),t=e?null:s.some(e=>e.id===I?.value)?I.value:s.some(e=>e.id===G.id)?G.id:s[0]?.id,n=en(window.location.href,{presetId:t,templateId:e?ja:null,empty:!1,sim:U===`simulate`,dtSec:Zi});try{navigator.clipboard?.writeText?(await navigator.clipboard.writeText(n),Q(e?`Copied link: ?template=${ja}${U===`simulate`?`&sim=true`:``}`:`Copied link: ?preset=${t}${U===`simulate`?`&sim=true`:``}`)):Q(n,4e3)}catch{Q(n,4e3)}},{signal:i}),window.addEventListener(`popstate`,()=>{let e=Je(window.location.search,window.location.hash,s,`electric-motor-cart`),t=Yi;Yi=!0;try{if(e.startEmpty)nc({id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[]},{activeTemplateId:null});else if(e.hasExplicitTemplate){let t=Ca.find(t=>t.id===e.templateId);t&&nc(t,{activeTemplateId:t.id})}else e.resolvedPreset&&e.resolvedPreset.id!==G.id&&nc(e.resolvedPreset,{activeTemplateId:null});e.emSensor?gs(e.emSensor,{syncUrl:!1,syncWidget:!0}):gs(he(),{syncUrl:!1,syncWidget:!0}),e.autoStartSim&&G.parts.length>0&&U!==`simulate`?tc(`simulate`):!e.autoStartSim&&U===`simulate`&&tc(`build`)}finally{Yi=t}let n=new URLSearchParams(window.location.search),r=n.get(`slab`),i=n.get(`lab`),a=n.get(`facility`);if(r&&String(r).toLowerCase().startsWith(`nuclear:`)&&Eo){let e=String(r).slice(8).trim();Eo.activate(`nuclear`,e||`iter-q10`,{snapScale:!1,syncPart:!1,focusDock:!0})}else i&&String(i).toLowerCase()===`nuclear`&&Eo?Eo.activate(`nuclear`,`iter-q10`,{snapScale:!1,syncPart:!1,focusDock:!0}):a&&Ne.includes(String(a).toLowerCase())&&Eo&&Eo.activate(`nuclear`,String(a).toLowerCase(),{snapScale:!1,syncPart:!1,focusDock:!0});Bo()},{signal:i}),xe.addEventListener(`click`,()=>{nc({id:`custom-${Date.now().toString(36)}`,name:`Custom Machine`,description:`Built from scratch out of pure ULG Gate 1–2 material primitives.`,environment:`earth_lab`,parts:[]},{activeTemplateId:null}),Q(`Cleared workbench (0 parts) — add primitives to start building!`)},{signal:i});for(let e of document.querySelectorAll(`[data-add-shape]`))e.addEventListener(`click`,()=>Nc(e.getAttribute(`data-add-shape`)),{signal:i});Ve.addEventListener(`click`,()=>{if(Js(),J<0||Ga<0||Ga===J||Ga>=G.parts.length){Q(`Select a second part after a Tube/reference part to align concentrically.`);return}let e=G.parts[Ga],t=G.parts[J];t.pos=[...e.pos],t.rotDeg=[...e.rotDeg],Ds({restartIfSim:!0,refreshInspector:!0}),Q(`Aligned "${t.name}" concentrically with "${e.name}"`)},{signal:i}),je?.addEventListener(`input`,()=>{let e=Number(je.value);Number.isFinite(e)&&Wo(10**e,{focusCamera:!0,syncUrl:!1})},{signal:i}),je?.addEventListener(`change`,()=>{let e=Number(je.value);Number.isFinite(e)&&Wo(10**e,{focusCamera:!0,syncUrl:!0})},{signal:i}),Pe?.addEventListener(`click`,e=>{let t=e.target?.closest?.(`button[data-scale-m]`);if(!t)return;let n=Number(t.getAttribute(`data-scale-m`));Number.isFinite(n)&&n>0&&(Wo(n,{focusCamera:!0,syncUrl:!0}),Q(`Schroeder Scale: ${Xe(Wa,2)} (${xt(Wa)}, L=${Dn(Wa)})`))},{signal:i}),Ie?.addEventListener(`click`,()=>{Ro(),Q(`Focused camera at ${Xe(Wa,2)} scale`)},{signal:i}),Le?.addEventListener(`click`,()=>{U!==`build`&&tc(`build`),$.getSelectionMode()!==`body`&&$.setSelectionMode(`body`),Q(As(!qa)?`Box Marquee Select ON — drag rectangle in 3D viewport (Shift adds, Ctrl toggles)`:`Box Marquee Select OFF (Shift/Ctrl+Drag still draws marquee anytime)`)},{signal:i}),He.addEventListener(`click`,()=>{if(Js(),J<0||Ga<0||Ga===J||Ga>=G.parts.length){Q(`Select a second part after a reference part to snap flush.`);return}let e=G.parts[Ga],t=G.parts[J],n=e.pos[0]+e.scale[0]+t.scale[0];t.pos=[Math.max(-et,Math.min(et,Math.abs(n)>=.001&&Math.abs(n)<1e4?Number(n.toFixed(3)):n)),e.pos[1],e.pos[2]],Ds({restartIfSim:!0,refreshInspector:!0}),Q(`Snapped "${t.name}" flush against "${e.name}" (+X)`)},{signal:i}),B.addEventListener(`click`,()=>{Js();let e=[...Y].filter(e=>e>=0&&e<G.parts.length);if(e.length<2){Q(`Multi-select at least 2 parts (Box drag, Shift+Click, or Ctrl+Click) to weld into one rigid body.`);return}let t=`w${_a++}-${Date.now().toString(36).slice(-3)}`,n=qt(e.map(e=>({...G.parts[e],weldGroupId:t})));if(n.groups.length>1){Q(`Cannot weld: ${n.groups.length} disconnected pieces do not physically touch (move together or add a bracket).`,3600);return}for(let n of e)G.parts[n].weldGroupId=t;Ds({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),Q(`Welded ${e.length} touching primitives into solid group "${t}"`)},{signal:i}),V.addEventListener(`click`,()=>{Js();let e=[...Y].filter(e=>e>=0&&e<G.parts.length);if(!e.length&&J>=0&&e.push(J),e.length){if(yo(G.parts.map((t,n)=>e.includes(n)?{...t,weldGroupId:null}:t))>96){Q(`Cannot unweld: exceeds 96 rigid body limit.`);return}for(let t of e)G.parts[t].weldGroupId=null;Ds({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),Q(`Unwelded selected primitive(s)`)}},{signal:i});function Pc(){Js();let e=[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>e-t);if(e.length===0&&J>=0&&J<G.parts.length&&e.push(J),e.length===0)return;if(G.parts.length+e.length>384){Q(`Reached maximum of 384 primitives.`);return}let t=U===`simulate`;tc(`build`),$.pushUndoSnapshot?.(`Duplicate ${e.length} part(s)`);let n=1/0,r=-1/0;for(let t of e){let e=G.parts[t];n=Math.min(n,e.pos[0]-e.scale[0]),r=Math.max(r,e.pos[0]+e.scale[0])}let i=Math.max(Ze,r-n),a=i+Math.max(.04*Wa,i*.15),o=new Map,s=`dup${_a++}`,c=[];for(let t of e){let n=G.parts[t],r=null;n.weldGroupId&&e.length>1?(o.has(n.weldGroupId)||o.set(n.weldGroupId,`${s}-${n.weldGroupId}`.slice(0,48)),r=o.get(n.weldGroupId)):n.weldGroupId&&(r=n.weldGroupId);let i=_a++;c.push(Wn({...n,customMesh:n.customMesh?dt(n.customMesh):null,id:`part-${i}-${Date.now().toString(36).slice(-4)}`,name:`${n.name} Copy`,weldGroupId:r,pos:[Math.max(-et,Math.min(et,n.pos[0]+a)),n.pos[1],n.pos[2]]},G.parts.length+c.length))}if(yo([...G.parts,...c])>96){Q(`Reached maximum of 96 rigid bodies.`);return}let l=G.parts.length;G.parts.push(...c),Ga=J,Y.clear();for(let e=0;e<c.length;e+=1)Y.add(l+e);J=G.parts.length-1,Ka=l,Ds({refreshList:!0,refreshInspector:!0}),Os(),Q(t?`Switched to Build CAD — duplicated ${c.length} part${c.length===1?``:`s`}`:`Duplicated ${c.length} part${c.length===1?``:`s`}`)}function Fc(){let e=[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>t-e);if(e.length===0&&J>=0&&J<G.parts.length&&e.push(J),e.length===0)return;let t=e.length,n=t===1?G.parts[e[0]].name:`${t} parts`,r=U===`simulate`;va=!1,tc(`build`),$.pushUndoSnapshot?.(`Delete ${n}`);for(let t of e)G.parts.splice(t,1);let i=e[e.length-1];J=Math.min(i,G.parts.length-1),Ga=J>0?J-1:-1,Ka=J,Y.clear(),J>=0&&Y.add(J),Ds({refreshList:!0,refreshInspector:!0}),Os(),Q(r?`Switched to Build CAD — deleted ${n}`:`Deleted ${n}`)}function Ic(){Js();let e=[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>e-t);if(e.length===0&&J>=0&&J<G.parts.length&&e.push(J),e.length===0)return Q(`Select one or more parts to copy.`),{ok:!1,count:0};let t=e.map(e=>G.parts[e]),n=Nn(t,{workingScaleM:Wa,sourceAssemblyId:G.id});Ha=Yt(n),Ua=0;try{window.localStorage?.setItem?.(cr,n)}catch{}try{navigator.clipboard?.writeText?.(n)?.catch?.(()=>{})}catch{}return ks(),Q(`Copied ${t.length} part${t.length===1?``:`s`} — press Ctrl+V to paste`),{ok:!0,count:t.length,payload:Ha}}function Lc({rawText:e=null}={}){let t=null;if(e!=null){if(t=Yt(e),t){Ha=t,Ua=0;try{window.localStorage?.setItem?.(cr,Nn(t.parts,{workingScaleM:t.workingScaleM,sourceAssemblyId:t.sourceAssemblyId}))}catch{}}}else t=Ha||Va();if(!t||!t.parts?.length)return Q(`Nothing copied yet — select part(s) and click Copy (Ctrl+C).`),{ok:!1,count:0};let n=Ua+1,r=Ut(G,t,{pasteCount:n,workingScaleM:Wa,tagPrefix:`paste${_a++}`});if(!r.ok)return Q(r.error),{ok:!1,count:0,error:r.error};let i=U===`simulate`;Eo?.isNuclearActive?.()&&Eo.deactivate({silent:!0}),tc(`build`),$.pushUndoSnapshot?.(`Paste ${r.parts.length} part(s)`),G.parts.push(...r.parts),Ha=t,Ua=n;let a=r.parts.map((e,t)=>r.firstNewIdx+t);Ga=J,Y.clear();for(let e of a)Y.add(e);return J=a[a.length-1],Ka=r.firstNewIdx,Ds({refreshList:!0,refreshInspector:!0}),Os(),ks(),Q(i?`Switched to Build CAD — pasted ${r.parts.length} part${r.parts.length===1?``:`s`}`:`Pasted ${r.parts.length} part${r.parts.length===1?``:`s`}`),{ok:!0,count:r.parts.length,indices:a}}H?.addEventListener(`click`,()=>{Ic()},{signal:i}),ot?.addEventListener(`click`,()=>{Lc()},{signal:i}),ct.addEventListener(`click`,Pc,{signal:i}),ht.addEventListener(`click`,Fc,{signal:i});function Rc({material:e=null,isotope:t=void 0,polytopeId:n=void 0}={}){let r=e||R?.value||`C`,i=t===void 0?ie(r,Te?.value||null):ie(r,t),a=ce(n===void 0?Ee?.value:n)||de(r),o=rc(a,Ft(a,{radiusM:Math.max(Ze,Math.min(Rt,.16*Wa))}),{material:r,isotope:i,polytopeId:a,alreadyScaled:!0});return o>=0&&($?.onPartSelectionChanged?.(),No()),o}let zc=`add`,Bc=fe({mode:`modal`,title:`ULG Periodic Table, Compounds & Material Polytope Selector`,allowSpawnPolytopeAction:!0,onSelect:e=>{if(!e||!e.material)return;Wi(R,{includeAuto:!0}),Wi(Fn,{includeAuto:!1});let t=(e,t)=>{e&&!Array.from(e.options).some(e=>e.value===t)&&e.appendChild(mo(`option`,{value:t},t))};if(e.action===`spawn-polytope`){t(R,e.material),R&&(R.value=e.material),Ki(Te,e.material,e.isotope||null),Gi(Ee,e.material,e.polytopeId||e.effectivePolytopeId||null),Rc({material:e.material,isotope:e.isotope||null,polytopeId:e.polytopeId||e.effectivePolytopeId||null});return}zc===`inspector`&&J>=0&&J<G.parts.length?(t(Fn,e.material),Fn&&(Fn.value=e.material),Ki(Ln,e.material,e.isotope||null),Gi(Xn,e.material,e.polytopeId||null),qs(Fn),e.polytopeId&&qs(Xn),Q(`Assigned ${e.resolvedMaterial?.name||e.material}`)):(t(R,e.material),R&&(R.value=e.material),Ki(Te,e.material,e.isotope||null),Gi(Ee,e.material,e.polytopeId||null),Q(`Selected ${e.resolvedMaterial?.name||e.material} for new primitives`))}});function Vc(e=`add`,t={}){zc=e===`inspector`?`inspector`:`add`;let n=zc===`inspector`&&J>=0?G.parts[J]:null,r=n?{material:n.material,isotope:n.isotope||null,polytopeId:n.polytopeId||null}:{material:R?.value||`C`,isotope:Te?.value||null,polytopeId:Ee?.value||null};return Bc.open(r,t),Bc}let Hc=ue(()=>{if(Wi(R,{includeAuto:!0}),Wi(Fn,{includeAuto:!1}),J>=0&&J<G.parts.length){let e=G.parts[J];Fn&&Array.from(Fn.options).some(t=>t.value===e.material)&&(Fn.value=e.material)}});De?.addEventListener(`click`,()=>Vc(`add`),{signal:i}),tr?.addEventListener(`click`,()=>Vc(`inspector`),{signal:i}),Oe?.addEventListener(`click`,()=>Rc(),{signal:i}),nr?.addEventListener(`click`,()=>{if(Js(),J<0||J>=G.parts.length)return;let e=G.parts[J],t=ce(Xn?.value||e.polytopeId)||de(e.material),n=Ft(t,{radiusM:Math.max(Ze,Math.max(e.scale[0],e.scale[1],e.scale[2]))});G.parts[J]=Wn({...e,shape:`CustomMesh`,customMesh:n,polytopeId:t},J),Ds({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$?.onPartSelectionChanged?.(),Q(`Applied Ice9 crystal habit mesh (${t}) to ${e.name}`)},{signal:i}),R?.addEventListener(`change`,()=>{Ki(Te,R.value,Te?.value||null),Gi(Ee,R.value,Ee?.value||null)},{signal:i});let Uc=[sn,Cn,Fn,Ln,Xn,dr,hr,gr,_r,vr,yr,br,xr,Sr,Cr,wr,Tr,Er,Dr,Or,kr,Ar,jr,Mr,Nr,Pr].filter(Boolean);for(let e of Uc)e.addEventListener(`input`,()=>{va=!0},{signal:i}),e.addEventListener(`change`,()=>qs(e),{signal:i});Kr?.addEventListener(`click`,()=>bs(`inspector`),{signal:i}),qr?.addEventListener(`click`,()=>bs(`laws`),{signal:i}),Jr?.addEventListener(`click`,()=>bs(`em`),{signal:i}),Yr?.addEventListener(`click`,()=>bs(`scale-lab`),{signal:i}),Si?.addEventListener(`click`,()=>{bs(`em`),window.innerWidth<=900&&setMobileDrawer(`right`)},{signal:i});function Wc({floorEnabled:e,gravityEnabled:t}={}){Js(),typeof e==`boolean`&&(G.floorEnabled=e),typeof t==`boolean`&&(G.gravityEnabled=t);let n=Jn(G);return ds(),K=yt(G),U===`simulate`&&q&&typeof q.setEnvironment==`function`&&q.setEnvironment({floorEnabled:n.floorEnabled,gravityEnabled:n.gravityEnabled,gravityY:n.gravityY}),Es(U===`simulate`&&q?q.getTelemetry():null,{force:!0}),{environment:n.id,floorEnabled:n.floorEnabled,gravityEnabled:n.gravityEnabled,gravityY:n.gravityY}}Hr.addEventListener(`change`,()=>{Js(),G.environment=Hr.value,delete G.floorEnabled,delete G.gravityEnabled,ds(),Ds({restartIfSim:!0,refreshInspector:!1})},{signal:i}),Wr?.addEventListener(`change`,()=>{Wc({floorEnabled:!!Wr.checked})},{signal:i}),Gr?.addEventListener(`change`,()=>{Wc({gravityEnabled:!!Gr.checked})},{signal:i}),Ur.addEventListener(`change`,()=>{ca=Math.max(0,Math.min(4,Math.trunc(Number(Ur.value)||0)))},{signal:i});for(let e of document.querySelectorAll(`[data-tool]`))e.addEventListener(`click`,()=>{Lo(),sa=e.getAttribute(`data-tool`)||`orbit`;for(let t of document.querySelectorAll(`[data-tool]`)){let n=t===e;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}Fo()},{signal:i});function Gc(e={}){let t={...G,...e};delete t.workingScaleM,delete t.simDtSec;let n=G.workingScaleM!=null||G.parts.length===0||K?.scaleChart?.isIdentityChart===!1,r=on(Wa);return n&&Math.abs(Math.log10(r))>.05&&(t.workingScaleM=r),Qi&&Number.isFinite(Zi)&&Zi>0&&(t.simDtSec=Zi),t}wt?.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),Et?.click())},{signal:i}),Et.addEventListener(`click`,()=>{try{Js();let e=String(wt.value||``).trim().slice(0,80).trim()||String(G.name||``).trim().slice(0,80).trim()||`Saved Assembly`,t=e.toLowerCase(),n=(ja?Ca.find(e=>e.id===ja&&String(e.name||``).trim().slice(0,80).trim().toLowerCase()===t):null)||Ca.find(e=>String(e.name||``).trim().slice(0,80).trim().toLowerCase()===t)||null,r=n?n.id:`tpl-${e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).slice(0,32)}-${_a++}-${Date.now().toString(36).slice(-4)}`,i=Ca.reduce((e,t)=>Math.max(e,Number(t?.savedAtMs)||0),0),a=Gc({id:r,name:e,savedAtMs:Math.max(Date.now(),i+1)}),o=fn(a);if(!o.ok){Q(`Cannot save "${e}": ${o.error}`,4500);return}let s=Zn(a,void 0,Ca);if(!s.ok){Q(`Cannot save "${e}": ${s.error}`,4500);return}let c=++Qa;Ca=s.templates,Xa=s.persisted,G.id=r,G.name=e,G.savedAtMs=s.savedTemplate.savedAtMs,a.workingScaleM==null?delete G.workingScaleM:G.workingScaleM=a.workingScaleM,a.simDtSec==null?delete G.simDtSec:G.simDtSec=a.simDtSec,wt.value=e,ja=r,Ma=null,wn(r),Ys(),Go({templateId:r});let l=n?`Updated`:`Saved`,u=s.savedTemplate,d=G.parts.length;Ra(async()=>{try{let t=await Vn(u,void 0,Xa?null:Ca);if(await rn(r),aa||c!==Qa)return;if(!t.ok){Q(`Cannot save "${e}": ${t.error}`,4500);return}Ca=t.templates,Xa=t.persisted,Ys();let n=!t.localPersisted&&t.idbPersisted?` · IndexedDB`:t.partialLocalPersisted?` · IndexedDB+Local`:``;Q(t.persisted?`${l} template "${e}" (${d} parts${n})`:`Saved "${e}" in session only (browser storage unavailable or full)`)}catch(e){aa||Q(`Save failed: ${e?.message||e}`,4500)}})}catch(e){Q(`Save failed: ${e?.message||e}`,4500)}},{signal:i}),Eo=uo({device:a,canvas:t,existingContext:o.context,existingFormat:o.format,dockMountEl:oi,scaleStripEl:C,viewportBarEl:T,autoCheckboxEl:w,headerBtnEl:x,getScaleM:()=>Wa,getCameraTarget:()=>[...Z.target],getSelectedPart:()=>J>=0&&J<G.parts.length?G.parts[J]:null,isLightTheme:To,onSnapScale:e=>{Wo(e,{focusCamera:!0,syncUrl:!0})},onApplyCameraPose:e=>{e&&(Z.yaw=e.yaw,Z.pitch=e.pitch,Z.distance=e.distance,Z.target=[...e.target],wo())},onFocusDockTab:()=>{bs(`scale-lab`),window.innerWidth<=900&&setMobileDrawer(`right`)},onStateChange:e=>{ys(e)},showToast:Q,signal:i}),ys(),ns=Ba({getFullLawGraph:(e,t)=>Ss(e,t),getAssemblyParts:()=>G.parts,signal:i});let Kc=(e={})=>{ns.open({partIdx:e.partIdx===void 0?-1:e.partIdx,focusNodeId:e.focusNodeId||null})};b?.addEventListener(`click`,()=>Kc({partIdx:-1}),{signal:i}),vi?.addEventListener(`click`,()=>Kc({partIdx:-1}),{signal:i}),ci?.addEventListener(`click`,()=>Kc({partIdx:xs()}),{signal:i});function qc(e){if(!(!S||!e))if(S.classList.toggle(`active`,!!e.connected),S.setAttribute(`aria-pressed`,e.connected?`true`:`false`),e.connected){let t=e.workMode===`personal`?`Zone`:`Shared`;S.textContent=`🌐 ${e.peerCount+1}P · ${e.poolWorkerCount}W (${t})`}else S.textContent=`🌐 Multi`}function Jc(e,t={}){if(!(!e||typeof e!=`object`||!Array.isArray(e.parts))){rs=!0;try{let n=mt(e),r=yt(n),i=U===`simulate`;G=n,K=r,ga+=1,J>=G.parts.length&&(J=G.parts.length-1),Y.clear(),J>=0&&Y.add(J),ss(),Ws(),Ks(),i&&ec(),t.reason&&t.reason!==`sync-response`&&Q(`Synced bench update (${G.parts.length} parts) from peer`)}catch(e){console.warn(`[ulg-workshop-mp-sync]`,e)}finally{rs=!1}}}es=Za({onRemoteAssemblySync:(e,t)=>Jc(e,t),onRemoteSimControl:({mode:e,simPlaying:t,simDtSec:n,reset:r})=>{rs=!0;try{Number.isFinite(Number(n))&&Number(n)>0&&$o(Number(n),{syncUrl:!1,pin:!0}),e===`simulate`&&U!==`simulate`?tc(`simulate`):e===`build`&&U!==`build`&&tc(`build`),r&&q&&!ia&&(q.reset(),Zs(q.getTelemetry())),typeof t==`boolean`&&U===`simulate`&&Qs(t)}finally{rs=!1}},onComputeTaskRequest:async({taskType:e,payload:t})=>{if(aa||ia)throw Error(`Peer WebGPU device unavailable`);return oa(async()=>{if(aa||ia)throw Error(`Peer WebGPU device disposed`);if(e===`eshkol-distill-sample`){let e=await bi(a,t.strippedAssembly,{axisName:t.axisName||`temperatureK`,xVal:Number(t.xVal)||300,stepsPerSample:Math.max(1,Math.min(12,Math.trunc(Number(t.stepsPerSample)||6))),dtFrame:Number(t.dtFrame)||1/60,probeTag:`pool-${t.probeTag||`s`}`});return e?{simTimeS:e.simTimeS||0,totalKeJ:e.totalKeJ||0,maxSolidTempK:e.maxSolidTempK||300,emPeakBT:e.emPeakBT||0,emPeakJ:e.emPeakJ||0,emLorentzTorqueNm:e.emLorentzTorqueNm||0,fusionPowerW:e.fusionPowerW||0,nucFissionPowerW:e.nucFissionPowerW||0,fvmPeakPressurePa:e.fvmPeakPressurePa||101325,fvmPeakTempK:e.fvmPeakTempK||300}:null}if(e===`sim-bench-step`){let e=Math.max(1,Math.min(20,Math.trunc(Number(t?.steps)||2))),n=ur(Number(t?.dt)||1/60,{allowExtended:!0}),r=Pn(a,mt(t.assembly),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-pooled-sim`}),i=null;try{for(let t=0;t<e;t+=1)i=await r.step(n,{readTelemetry:t===e-1})}finally{r.dispose()}return i?{simTimeS:i.simTimeS||0,stepCount:i.stepCount||e,totalKeJ:i.totalKeJ||0,maxSolidTempK:i.maxSolidTempK||300,emPeakBT:i.emPeakBT||0,emPeakJ:i.emPeakJ||0,fusionPowerW:i.fusionPowerW||0,nucFissionPowerW:i.nucFissionPowerW||0,fvmPeakPressurePa:i.fvmPeakPressurePa||101325,bodies:Array.isArray(i.bodies)?i.bodies.slice(0,64).map(e=>({pos:e.pos,quat:e.quat,tempK:e.tempK})):[]}:null}throw Error(`Unsupported pooled compute taskType: ${e}`)})},onStateChange:e=>{qc(e),ts?.refresh?.(),ns?.refresh?.({force:!1})}});function Yc(){let e=es.getStatus();return!e.connected||!e.computePoolEnabled||e.remotePoolWorkerCount<=0?null:async(e,t)=>{let n=e.map(e=>e.payload),r=await es.executePooledSweep(n,{taskType:`eshkol-distill-sample`,localExecutor:async e=>t({payload:e})}),i=r.filter(e=>e?.remote).length,a=r.length-i;return{results:r.map(e=>({result:e?.result||null,workerId:e?.workerPeerId||es.selfId,remote:!!e?.remote})),remoteCount:i,localCount:a}}}async function Xc({usePool:e=!0,sampleCount:t=5,stepsPerSample:n=6}={}){if(Js(),na||ia||aa||G.parts.length===0)return null;na=!0,kt.disabled=!0;let r=ga,i=mt(G),o=new AbortController;Ao=o;let s=e?Yc():null;Q(s?`Running PeerCompute pooled GPU sweep (${es.getStatus().poolWorkerCount} workers) -> Eshkol distillation...`:`Running first-principles GPU sweep -> Eshkol Chebyshev distillation...`,4e3);let c=null;try{await oa(async()=>{if(aa||ia||o.signal.aborted)return;let e=await xi(a,i,{axisName:`temperatureK`,axisUnit:`K`,range:[300,900],sampleCount:t,stepsPerSample:n,degree:Math.min(4,Math.max(2,t-1)),signal:o.signal,pooledExecutor:s});if(c=e,!aa&&!ia&&ga===r){G.eshkolClosure=e,ss();let t=(e.maxRelError*100).toFixed(2),n=e.peerComputePool?.usedPool?` [Pool ${e.peerComputePool.remoteCount} remote / ${e.peerComputePool.localCount} local]`:``;Q(e.certifiedWithinTolerance===!0?`Distilled Eshkol closure: ${e.observable}(T) · err ${t}%${n}`:`WARN: Eshkol fit UNCERTIFIED (err ${t}% > 25%) — fail-closed to GPU PDEs`)}else !aa&&!ia&&Q(`Assembly changed during distillation — discarded stale closure.`)})}catch(e){!aa&&!ia&&e?.name!==`AbortError`&&Q(`Distillation error: ${e?.message||e}`)}finally{Ao===o&&(Ao=null),na=!1,kt.disabled=!1}return c}ts=to({mp:es,getCurrentAssembly:()=>G,onJoinRoom:async({roomId:e,relayUrl:t})=>{es.setWorkingScaleM(Wa);let n=await es.joinRoom({roomId:e,relayUrl:t,initialAssembly:G});Go({}),Q(`Joined PeerCompute room "${n.roomId}" (${n.transportKind})`)},onLeaveRoom:()=>{es.leaveRoom(),Go({}),Q(`Left PeerCompute multiplayer room`)},onSwitchSharedBench:()=>{let e=es.switchToSharedBench();e?.assembly&&Jc(e.assembly,{benchId:e.benchId,reason:`switch-bench`}),Go({}),Q(`Switched to Shared Main Collaborative Bench`)},onClaimPersonalBench:()=>{es.setWorkingScaleM(Wa);let e=es.claimPersonalBench(G);Go({}),Q(`Claimed Personal Bench Zone at (${e.origin[0].toFixed(1)}, ${e.origin[2].toFixed(1)}) m`)},onSwitchToBench:e=>{let t=es.switchToBench(e,{currentAssembly:G});if(!t?.ok){Q(`That personal bench is Solo Locked by its owner.`);return}t.bench?.assembly&&Jc(t.bench.assembly,{benchId:e,reason:`switch-bench`}),Go({}),Q(`Entered bench "${e}"`)},onCopyBenchToLocal:e=>{let t=es.getBench(e);t?.assembly&&(nc(t.assembly),Q(`Copied assembly from "${e}" to your active bench`))},onWarpToOrigin:(e,t)=>{Array.isArray(e)&&e.length>=3&&(Z.target=[e[0],Math.max(.4,e[1]+.4),e[2]],wo(),vl(),Q(`Camera warped to ${t} (${e[0].toFixed(1)}, ${e[2].toFixed(1)}) m`))},onTogglePersonalCollab:e=>{es.setPersonalBenchCollab(e),Q(e?`Personal bench unlocked for peer collaboration`:`Personal bench set to Solo Lock`)},onToggleComputePool:e=>{es.setComputePoolEnabled(e),Q(e?`Local GPU/CPU added to room compute pool`:`Removed local node from room compute pool`)},onDelegateStrongestPeer:()=>{let e=es.delegateBenchComputeToStrongestPeer();e&&Q(e.isRemote?`Delegated bench compute lease to peer "${e.workerCallsign}"`:`Local node is currently the strongest available GPU worker`)},onDistillEshkolPooled:()=>{Xc({usePool:!0})},onCopyInviteUrl:async({roomId:e,relayUrl:t})=>{let n=en(window.location.href,{presetId:s.some(e=>e.id===G.id)?G.id:null,empty:G.parts.length===0,sim:U===`simulate`,dtSec:Zi,scaleM:Wa,emSensor:la,roomId:e,relayUrl:t,benchMode:`shared`});try{navigator.clipboard?.writeText?(await navigator.clipboard.writeText(n),Q(`Copied PeerCompute room invite: ?room=${e}`)):Q(n,4500)}catch{Q(n,4500)}},signal:i}),S?.addEventListener(`click`,()=>ts.toggle(),{signal:i}),kt.addEventListener(`click`,()=>{Xc({usePool:!0})},{signal:i}),zt.addEventListener(`click`,()=>{Js(),jo=zt,Kt.value=ln(Gc()),Kt.readOnly=!0,Jt?.classList.add(`hidden`),Wt?.classList.remove(`hidden`),Kt.focus(),Kt.select(),Q(`Exported assembly JSON below`)},{signal:i}),Ht.addEventListener(`click`,()=>{jo=Ht,Kt.value=``,Kt.readOnly=!1,Jt?.classList.remove(`hidden`),Wt?.classList.remove(`hidden`),Kt.focus(),Q(`Paste JSON into box and click Apply Import`)},{signal:i}),Jt?.addEventListener(`click`,()=>{try{let e=ft(Kt.value);nc(e,{activeTemplateId:null}),Mo({restoreFocus:!0}),Q(`Imported "${e.name}" (${e.parts.length} parts)`)}catch(e){Q(`Import failed: ${e?.message||e}`)}},{signal:i}),Xt?.addEventListener(`click`,()=>{Mo({restoreFocus:!0})},{signal:i});function Zc(e){let n=t.getBoundingClientRect();return{ndcX:(e.clientX-n.left)/Math.max(1,n.width)*2-1,ndcY:1-(e.clientY-n.top)/Math.max(1,n.height)*2,aspect:Math.max(.2,n.width/Math.max(1,n.height))}}function Qc(e,t,n,r){if(t===1)return 65;let i=e?.compiled?.bodies||[],a=e?.compiled?.materialBank?.materials||[],o=e?.getTelemetry?.()?.bodies||[],s=e=>{if(!e)return 1200;let t=a[e.primaryMatIdx],n=Math.max(120,Number(t?.heatCapacityJKgK)||450),r=Math.max(.05,Number(e.initMass)||Number(e.mass)||1);return Math.max(50,r*n)},c=n>=0&&i[n]?s(i[n]):i[0]?s(i[0]):1200;if(Array.isArray(r))for(let e of o)Math.hypot(e.pos[0]-r[0],e.pos[1]-r[1],e.pos[2]-r[2])<.45&&i[e.bodyIdx]&&(c=Math.min(c,s(i[e.bodyIdx])));return Math.max(45e3,Math.min(8e7,c*(t===2?480:420)))}let $c=new Map,el=null,tl=0,nl=0,rl=0,il=1;function al(e,t){if(!Number.isFinite(e)||!Number.isFinite(t))return;Ja&&(Math.abs(e)>.5||Math.abs(t)>.5)&&Ls({silent:!0}),wo();let n=Math.cos(Z.pitch),r=Math.sin(Z.pitch),i=Math.sin(Z.yaw),a=Math.cos(Z.yaw),o=a,s=-i,c=-r*i,l=n,u=-r*a,d=Z.distance*.0016;Z.target[0]+=(-e*o+t*c)*d,Z.target[1]=lo()?Math.max(.05,Z.target[1]+t*l*d):Z.target[1]+t*l*d,Z.target[2]+=(-e*s+t*u)*d,wo()}function ol(e,{trackScale:t=!0}={}){!Number.isFinite(e)||e<=0||(Ya=null,wo(),Z.distance=pr(Z.distance*e,_n,Un),t&&Uo({syncUrl:!1}))}_?.addEventListener(`click`,()=>ol(1/1.24),{signal:i}),v?.addEventListener(`click`,()=>ol(1.24),{signal:i}),y?.addEventListener(`click`,()=>{if(Eo?.isNuclearActive?.()){let e=Eo.getNuclearCameraPose?.();e&&(Z.yaw=e.yaw,Z.pitch=e.pitch,Z.distance=e.distance,Z.target=[...e.target],wo());return}zo()},{signal:i}),t.addEventListener(`touchstart`,e=>{if(e.touches&&e.touches.length>=2){e.preventDefault(),Lo({releaseCapture:!1});let t=e.touches[0],n=e.touches[1];tl=Math.hypot(t.clientX-n.clientX,t.clientY-n.clientY),nl=.5*(t.clientX+n.clientX),rl=.5*(t.clientY+n.clientY)}},{passive:!1,signal:i}),t.addEventListener(`touchmove`,e=>{if(e.touches&&e.touches.length>=2){if(e.preventDefault(),$c.size<2){let t=e.touches[0],n=e.touches[1],r=Math.hypot(t.clientX-n.clientX,t.clientY-n.clientY),i=.5*(t.clientX+n.clientX),a=.5*(t.clientY+n.clientY);tl>4&&r>4&&(ol(Math.max(.72,Math.min(1.38,tl/r))),al(i-nl,a-rl)),tl=r,nl=i,rl=a}}else ($c.size>0||W)&&e.preventDefault()},{passive:!1,signal:i});let sl=e=>{(!e.touches||e.touches.length<2)&&(tl=0),(!e.touches||e.touches.length===0)&&($c.clear(),el=null,W?.pointerType===`touch`&&Lo({releaseCapture:!1}))};t.addEventListener(`touchend`,sl,{passive:!0,signal:i}),t.addEventListener(`touchcancel`,sl,{passive:!0,signal:i}),t.addEventListener(`gesturestart`,e=>{e.preventDefault(),il=Number(e.scale)||1},{passive:!1,signal:i}),t.addEventListener(`gesturechange`,e=>{e.preventDefault();let t=Number(e.scale)||1;$c.size<2&&t>.05&&il>.05&&ol(Math.max(.72,Math.min(1.38,il/t))),il=t},{passive:!1,signal:i}),t.addEventListener(`pointerdown`,e=>{if(e.pointerType===`touch`&&($c.set(e.pointerId,{x:e.clientX,y:e.clientY}),$c.size>=2)){let e=[...$c.values()];Lo({releaseCapture:!1}),el={lastSpan:Math.max(8,Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)),lastMidX:.5*(e[0].x+e[1].x),lastMidY:.5*(e[0].y+e[1].y)};return}if(W&&W.pointerId!==e.pointerId)return;if(Js(),document.activeElement&&typeof document.activeElement.blur==`function`&&document.activeElement!==document.body&&document.activeElement.blur(),U===`build`&&$.isModalActive()){e.button===0?$.commitModalOp():e.button===2&&$.cancelModalOp();return}if($.hideContextMenu(),e.pointerType!==`touch`)try{t.setPointerCapture(e.pointerId)}catch{}let{ndcX:n,ndcY:r,aspect:i}=Zc(e),a=Hi(Z,i,n,r);if(U===`build`&&e.button===0&&!e.altKey){if($.getSelectionMode()!==`body`&&$.pickSubElement(a,{shiftKey:e.shiftKey})){$.isTweakEnabled()&&J>=0&&G.parts[J]?.customMesh&&($.pushUndoSnapshot(`Tweak`),W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`tweak`,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY});return}let n=Ps();if(n&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){let{threshold:t,length:r}=xo(),i=ba(a,n,t,r);if(i!==null){let t=[...Y].filter(e=>e>=0&&e<G.parts.length);t.length===0&&J>=0&&t.push(J),$.pushUndoSnapshot(`${$.getGizmoMode()} gizmo`);let r=xa(a,n,i),o=t.map(e=>{let t=G.parts[e];return{idx:e,pos:[...t.pos],rotDeg:[...t.rotDeg],quat:gt(t.rotDeg),scale:[...t.scale],customMesh:t.customMesh?dt(t.customMesh):null}});W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`gizmo`,gizmoMode:$.getGizmoMode(),axis:i,partIdx:J,startPos:[...n],startRot:J>=0&&G.parts[J]?[...G.parts[J].rotDeg]:[0,0,0],startScale:J>=0&&G.parts[J]?[...G.parts[J].scale]:[.14,.14,.14],groupStarts:o,startX:e.clientX,startProj:r};return}}let r=Ta(a,G.parts);if(e.shiftKey||e.ctrlKey||e.metaKey||qa){let n=e.ctrlKey||e.metaKey?`toggle`:e.shiftKey?`add`:`replace`,i=t.getBoundingClientRect();W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`marquee-or-click`,marqueeMode:n,hitIdx:r,movedPx:0,startX:e.clientX,startY:e.clientY,localStartX:e.clientX-i.left,localStartY:e.clientY-i.top,localCurX:e.clientX-i.left,localCurY:e.clientY-i.top},Fo();return}if(r>=0){let t=Y.size>1&&Y.has(r);if(!t){let e=r!==J||Y.size>1;Ns(r,{mode:`replace`}),e&&$.onPartSelectionChanged()}W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`orbit`,wasRmb:!1,clickedPartIdx:t?r:-1,clearOnClick:!1,movedPx:0,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,startYaw:Z.yaw,startPitch:Z.pitch,startTarget:[...Z.target]};return}}if(U===`simulate`&&q&&sa!==`orbit`&&e.button===0){let t=q.getTelemetry(),n=-1,r=1/0,i=q?.scaleChart?.chartScaleM||1;for(let e of t.bodies||[]){let t=q.compiled.bodies[e.bodyIdx],o=Math.max(.18*i,t?.boundRSi||(t?.boundR||.25)*i),s=[a.origin[0]-e.pos[0],a.origin[1]-e.pos[1],a.origin[2]-e.pos[2]],c=s[0]*a.dir[0]+s[1]*a.dir[1]+s[2]*a.dir[2],l=s[0]*s[0]+s[1]*s[1]+s[2]*s[2]-o*o,u=c*c-l;if(u>=0){let t=-c-Math.sqrt(u);t>.05*i&&t<r&&(r=t,n=e.bodyIdx)}}let o=Number.isFinite(r)?r:Z.distance,s=[a.origin[0]+a.dir[0]*o,lo()?Math.max(.05,a.origin[1]+a.dir[1]*o):a.origin[1]+a.dir[1]*o,a.origin[2]+a.dir[2]*o];if(n<0&&Array.isArray(t.bodies)&&t.bodies.length>0){let e=.72*i;for(let r of t.bodies){let t=Math.hypot(r.pos[0]-s[0],r.pos[1]-s[1],r.pos[2]-s[2]);t<e&&(e=t,n=r.bodyIdx)}}let c=sa===`grab`?1:sa===`heat`?2:3,l=Qc(q,c,n,s);q.setInteraction({mode:c,bodyIdx:n,pos:s,strength:l,radius:.42*i}),W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`interact`,bodyIdx:n,distT:o,toolCode:c,strength:l,pos:s,startTs:performance.now(),scM:i},Fo();return}let o=e.button===2||e.button===1||e.altKey||U===`simulate`&&e.shiftKey,s=!!(!o&&e.button===0&&U===`simulate`&&q&&sa===`orbit`);W={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:o?`pan`:`orbit`,wasRmb:e.button===2,clearOnClick:!o&&e.button===0&&U===`build`&&$.getSelectionMode()===`body`,simClickNdc:s?{ndcX:n,ndcY:r,aspect:i}:null,clickedPartIdx:-1,movedPx:0,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,startYaw:Z.yaw,startPitch:Z.pitch,startTarget:[...Z.target]},Fo()},{signal:i}),t.addEventListener(`dblclick`,e=>{if(U!==`simulate`||!q||sa!==`orbit`)return;let{ndcX:n,ndcY:r,aspect:i}=Zc(e),a=Hi(Z,i,n,r),o=t.getBoundingClientRect().height||720,s=Oa(a,{compiled:q.compiled||K,telemetry:q.getTelemetry?.(),parts:G.parts,viewportH:o,minPickPx:22});s&&Rs(s,{frame:!0,toast:!0})},{signal:i}),t.addEventListener(`pointermove`,e=>{if(e.pointerType===`touch`&&$c.has(e.pointerId)&&($c.set(e.pointerId,{x:e.clientX,y:e.clientY}),$c.size>=2)){let e=[...$c.values()],t=Math.max(8,Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)),n=.5*(e[0].x+e[1].x),r=.5*(e[0].y+e[1].y);el&&el.lastSpan>4&&(ol(Math.max(.72,Math.min(1.38,el.lastSpan/t))),al(n-el.lastMidX,r-el.lastMidY)),el={lastSpan:t,lastMidX:n,lastMidY:r};return}if(U===`build`&&$.isModalActive()){$.handleModalPointerMove(e.clientX,e.clientY);return}if(!W){let t=U===`build`&&$.getSelectionMode()===`body`?Ps():null;if(t){let{ndcX:n,ndcY:r,aspect:i}=Zc(e),a=Hi(Z,i,n,r);$.updateHoverSubElement(a);let{threshold:o,length:s}=xo(),c=ba(a,t,o,s),l=c===null?-1:c;l!==Sa&&(Sa=l,Fo())}else Sa!==-1&&(Sa=-1,Fo());return}if(e.pointerId===W.pointerId){if(W.movedPx=Math.max(W.movedPx||0,Math.hypot(e.clientX-W.startX,e.clientY-W.startY)),W.kind===`marquee-or-click`){let n=t.getBoundingClientRect();if(W.localCurX=Math.max(0,Math.min(n.width,e.clientX-n.left)),W.localCurY=Math.max(0,Math.min(n.height,e.clientY-n.top)),W.movedPx>=5&&Re){let e=Math.min(W.localStartX,W.localCurX),t=Math.min(W.localStartY,W.localCurY),n=Math.max(2,Math.abs(W.localCurX-W.localStartX)),r=Math.max(2,Math.abs(W.localCurY-W.localStartY));if(Re.style.left=`${e}px`,Re.style.top=`${t}px`,Re.style.width=`${n}px`,Re.style.height=`${r}px`,Re.setAttribute(`data-mode`,W.marqueeMode),Re.classList.remove(`hidden`),ze){let i=Vs({x0:e,y0:t,x1:e+n,y1:t+r}).length;ze.textContent=`${W.marqueeMode===`add`?`+`:W.marqueeMode===`toggle`?`±`:``}${i} part${i===1?``:`s`}`}}}else if(W.kind===`tweak`){let t=G.parts[J];if(t?.customMesh){let n=.0022*Z.distance,r=(e.clientX-W.lastX)*n,i=-(e.clientY-W.lastY)*n;W.lastX=e.clientX,W.lastY=e.clientY;let a=Math.cos(Z.yaw),o=Math.sin(Z.yaw);t.customMesh=qe(t.customMesh,{mode:$.getSelectionMode(),selection:$.getSubSelection(),op:`move`,deltaVec:[r*a,i,-r*o],magnet:$.isMagnetEnabled()?{enabled:!0,radius:.22,profile:`bell`}:null}).mesh,Ds({refreshInspector:!1})}}else if(W.kind===`orbit`){let t=Number.isFinite(W.lastX)?W.lastX:W.startX,n=Number.isFinite(W.lastY)?W.lastY:W.startY,r=e.clientX-t,i=e.clientY-n;if(W.lastX=e.clientX,W.lastY=e.clientY,Number.isFinite(r)&&Number.isFinite(i)){wo();let e=W.pointerType===`touch`?.0068*1.25:.0068,t=lo()?.06:-1.48;Z.yaw-=r*e,Z.pitch=Math.max(t,Math.min(1.48,Z.pitch+i*e)),wo()}}else if(W.kind===`pan`){let t=Number.isFinite(W.lastX)?W.lastX:W.startX,n=Number.isFinite(W.lastY)?W.lastY:W.startY,r=e.clientX-t,i=e.clientY-n;W.lastX=e.clientX,W.lastY=e.clientY,al(r,i)}else if(W.kind===`gizmo`){let{ndcX:t,ndcY:n,aspect:r}=Zc(e),i=xa(Hi(Z,r,t,n),W.startPos,W.axis)-W.startProj,a=Array.isArray(W.groupStarts)&&W.groupStarts.length>0?W.groupStarts:[{idx:W.partIdx,pos:W.startPos,rotDeg:W.startRot,quat:gt(W.startRot),scale:W.startScale,customMesh:null}],o=W.startPos,s=bo(),c=e=>lo()?Number(e.toFixed(3)):e,l=W.axis===0?[1,0,0]:W.axis===1?[0,1,0]:[0,0,1];if(W.gizmoMode===`rotate`){let t=(e.clientX-W.startX)*.85;z.checked&&(t=Math.round(t/5)*5);let n=t*Math.PI/180*.5,r=[l[0]*Math.sin(n),l[1]*Math.sin(n),l[2]*Math.sin(n),Math.cos(n)];for(let e of a){let n=G.parts[e.idx];if(n)if(a.length===1)n.rotDeg[W.axis]=Math.max(-360,Math.min(360,Number((e.rotDeg[W.axis]+t).toFixed(1))));else{let t=mn(r,[e.pos[0]-o[0],e.pos[1]-o[1],e.pos[2]-o[2]]);n.pos=[Math.max(-et,Math.min(et,c(o[0]+t[0]))),Math.max(-et,Math.min(et,c(o[1]+t[1]))),Math.max(-et,Math.min(et,c(o[2]+t[2])))],n.rotDeg=$n(We(jt(r,e.quat)))}}}else if(W.gizmoMode===`scale`){let e=Math.max(Ze,Z.distance*.25),t=Math.max(.15,Math.min(4,1+i/e*1.1));for(let e of a){let n=G.parts[e.idx];if(n){if(n.shape===`CustomMesh`&&e.customMesh){let r=W.axis===0?`x`:W.axis===1?`y`:`z`;n.customMesh=qe(dt(e.customMesh),{mode:`body`,selection:[0],op:`scale`,axis:r,amount:t-1}).mesh}else n.scale[W.axis]=Math.max(Ze,Math.min(Rt,c(e.scale[W.axis]*t)));a.length>1&&(n.pos[W.axis]=Math.max(-et,Math.min(et,c(o[W.axis]+(e.pos[W.axis]-o[W.axis])*t))))}}}else{z.checked&&s>0&&(i=Math.round(i/s)*s);for(let e of a){let t=G.parts[e.idx];if(!t)continue;let n=e.pos[W.axis]+i;t.pos[W.axis]=W.axis===1&&lo()?Math.max(.02,Math.min(et,c(n))):Math.max(-et,Math.min(et,c(n)))}}Ds({refreshInspector:!0})}else if(W.kind===`interact`&&q){let{ndcX:t,ndcY:n,aspect:r}=Zc(e),i=Hi(Z,r,t,n),a=q?.scaleChart?.chartScaleM||1,o=[i.origin[0]+i.dir[0]*W.distT,lo()?Math.max(.05,i.origin[1]+i.dir[1]*W.distT):i.origin[1]+i.dir[1]*W.distT,i.origin[2]+i.dir[2]*W.distT];W.pos=o,q.setInteraction({mode:W.toolCode,bodyIdx:W.bodyIdx,pos:o,strength:W.strength,radius:.42*a})}}},{signal:i}),t.addEventListener(`pointerleave`,()=>{!W&&Sa!==-1&&(Sa=-1,Fo())},{signal:i});let cl=e=>{if(e.pointerType===`touch`&&($c.delete(e.pointerId),$c.size<2&&(el=null,$c.size===1))){let[e,t]=$c.entries().next().value;W={pointerId:e,pointerType:`touch`,kind:`orbit`,wasRmb:!1,movedPx:10,startX:t.x,startY:t.y,lastX:t.x,lastY:t.y,startYaw:Z.yaw,startPitch:Z.pitch,startTarget:[...Z.target]};return}if(!W||e.pointerId===W.pointerId){let n=W,r=!!(U===`build`&&n?.wasRmb&&(n.movedPx||0)<5);if(Lo(),n?.kind===`marquee-or-click`&&e.type===`pointerup`)(n.movedPx||0)>=5?Hs({x0:n.localStartX,y0:n.localStartY,x1:n.localCurX,y1:n.localCurY},n.marqueeMode):n.hitIdx>=0?(Ns(n.hitIdx,{mode:n.marqueeMode}),$.onPartSelectionChanged()):n.marqueeMode===`replace`&&(js(),$.onPartSelectionChanged());else if(n?.kind===`orbit`&&e.type===`pointerup`&&(n.movedPx||0)<5)if(n.simClickNdc&&U===`simulate`&&q&&sa===`orbit`){let e=Hi(Z,n.simClickNdc.aspect,n.simClickNdc.ndcX,n.simClickNdc.ndcY),r=t.getBoundingClientRect().height||720,i=Oa(e,{compiled:q.compiled||K,telemetry:q.getTelemetry?.(),parts:G.parts,viewportH:r,minPickPx:22});i?Rs(i,{frame:!1,toast:!0}):Ja&&Ls({silent:!1})}else n.clearOnClick?(js(),$.onPartSelectionChanged()):Number.isInteger(n.clickedPartIdx)&&n.clickedPartIdx>=0&&Y.size>1&&(Ns(n.clickedPartIdx,{mode:`replace`}),$.onPartSelectionChanged());r&&$.openContextMenu(e.clientX,e.clientY)}};t.addEventListener(`pointerup`,cl,{signal:i}),t.addEventListener(`pointercancel`,cl,{signal:i}),t.addEventListener(`lostpointercapture`,cl,{signal:i}),window.addEventListener(`blur`,()=>{$c.clear(),el=null,tl=0,Lo()},{signal:i}),t.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:i});let ll=0,ul=0,dl=0;t.addEventListener(`wheel`,e=>{e.preventDefault();let t=O(e),n=t>0?1:t<0?-1:0,r=performance.now(),i=Math.max(-2.5,Math.min(2.5,t/120)),a=Math.min(1,Math.abs(i));n!==0&&n===ll&&r-dl<650?ul+=a:(ll=n,ul=a),dl=r;let o=Z.distance>=.05&&Z.distance<=500,s=o?1.085:1.11;if(e.shiftKey)s=3.5;else if(o){if(ul>22){let e=Math.min(1,(ul-22)/26);s=1.085+1.265*e*e}}else if(ul>10){let e=Math.min(1,(ul-10)/22);s=1.11+1.34*e*e}ol(s**+i)},{passive:!1,signal:i}),window.addEventListener(`keydown`,e=>{if(e.key===`Escape`){if(W?.kind===`marquee-or-click`){Lo();return}if(Wt&&!Wt.classList.contains(`hidden`)&&Wt.contains(document.activeElement)){Mo({restoreFocus:!0});return}if(No({restoreFocus:!0}),Mo({restoreFocus:!0}),qa){As(!1);return}if(U===`simulate`&&Ja){Ls({silent:!1});return}U===`build`&&$.getSelectionMode()===`body`&&Y.size>0&&(js(),$.onPartSelectionChanged());return}let t=document.activeElement,n=String(t?.tagName||``).toUpperCase(),r=String(t?.getAttribute?.(`role`)||``).toLowerCase(),i=new Set([`button`,`tab`,`checkbox`,`switch`,`link`,`option`,`menuitem`]),a=!!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||n===`BUTTON`||n===`A`||n===`SUMMARY`||i.has(r)),o=!!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`);if((e.ctrlKey||e.metaKey)&&!e.altKey&&!o){let t=String(e.key||``).toLowerCase(),n=!!window.getSelection?.()?.toString?.()?.trim();if(t===`c`&&!n&&$.getSelectionMode()===`body`&&!Eo?.isNuclearActive?.()&&(Y.size>0||J>=0&&J<G.parts.length)){e.preventDefault(),Ic();return}if(t===`v`&&!n&&$.getSelectionMode()===`body`&&!Eo?.isNuclearActive?.()&&(Ha?.parts?.length||Va()?.parts?.length)){e.preventDefault(),Lc();return}if(U===`build`){if(t===`a`&&$.getSelectionMode()===`body`){e.preventDefault(),Ms(G.parts.map((e,t)=>t)),Q(`Selected all ${G.parts.length} parts`,1400);return}if(t===`d`){e.preventDefault(),Pc();return}}}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!a){if((e.key===`Delete`||e.key===`Backspace`)&&U===`build`&&$.getSelectionMode()===`body`&&Y.size>0){e.preventDefault(),Fc();return}if(String(e.key||``).toLowerCase()===`q`&&U===`build`&&$.getSelectionMode()===`body`){e.preventDefault(),As(!qa);return}if(e.key===`-`||e.key===`_`){e.preventDefault(),ol(1.18);return}if(e.key===`=`||e.key===`+`){e.preventDefault(),ol(1/1.18);return}if(e.key===`0`||String(e.key||``).toLowerCase()===`f`){if(e.preventDefault(),Eo?.isNuclearActive?.()){let e=Eo.getNuclearCameraPose?.();e&&(Z.yaw=e.yaw,Z.pitch=e.pitch,Z.distance=e.distance,Z.target=[...e.target],wo());return}zo({smooth:!!(U===`simulate`&&Ja)});return}}if(!(e.code!==`Space`||e.repeat||e.ctrlKey||e.metaKey||e.altKey||a)){if(e.preventDefault(),ia){Qs(!1),Q(`WebGPU device lost — reload page to simulate.`);return}U===`build`?tc(`simulate`):Qs(!Xi)}},{signal:i});let fl=new ResizeObserver(()=>{n(),window.innerWidth>980&&No({restoreFocus:!1})});fl.observe(t),n(),I.value=s.some(e=>e.id===G.id)?G.id:s[0].id,Hr.value=G.environment,ds(),wt.value=G.name,ss(),Ws(),Ks(),Ys();let pl=Qa;Ra(async()=>{let[e,t]=await Promise.all([at(),Vt()]),n=Ma;if(Na=!0,Ma=null,!(aa||!Array.isArray(e))&&(pl===Qa&&JSON.stringify(e)!==JSON.stringify(Ca)&&(Ca=e,Ys()),pl===Qa&&ga===za)){let r=n||ja||(!qi.startEmpty&&!qi.hasExplicitPreset&&!qi.hasExplicitTemplate&&t?t:null),i=r?e.find(e=>e.id===r):null;if(i){if(n||!ja||(Number(i.savedAtMs)||0)>Ia||Pa!==null&&JSON.stringify(mt(i))!==Pa)try{nc(i,{activeTemplateId:i.id,preserveSimParam:!!qi.autoStartSim}),qi.hasCustomScale&&Wo(qi.workingScaleM,{focusCamera:!0,syncUrl:!1}),qi.hasCustomDt&&$o(qi.simDtSec,{syncUrl:!1,pin:!0}),Go({templateId:i.id,sim:!!(qi.autoStartSim&&i.parts.length>0)}),qi.autoStartSim&&i.parts.length>0&&U!==`simulate`&&tc(`simulate`),Q(`Restored template "${i.name}"`)}catch(e){Q(`Cannot restore template "${i.name}": ${e?.message||e}`)}}else n&&(Go({}),qi.autoStartSim&&G.parts.length>0&&U!==`simulate`&&tc(`simulate`))}}),window.addEventListener(`paste`,e=>{if(aa)return;let t=document.activeElement,n=String(t?.tagName||``).toUpperCase();if(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||Eo?.isNuclearActive?.()||$.getSelectionMode()!==`body`)return;let r=e.clipboardData?.getData?.(`text/plain`)||``;!r||!r.includes(`ulg.workshop.parts-clipboard.v1`)||Yt(r)&&(e.preventDefault(),Lc({rawText:r}))},{signal:i}),window.addEventListener(`storage`,e=>{if(!aa){if(e.key===`ulg_workshop_emergent_templates_v1`||e.key===`ulg_workshop_template_tombstones_v1`||e.key===null){let e=Qa;Ra(async()=>{let t=await at();aa||e!==Qa||!Array.isArray(t)||(Ca=t,Ys())})}(e.key===`ulg_workshop_parts_clipboard_v1`||e.key===null)&&(Ha=Va(),Ua=0,ks())}},{signal:i}),Do=!0;try{zo()}finally{Do=!1}Eo?.refreshForScaleAndPart?.({allowAutoActivate:!1}),ks(),Aa.source===`storage`&&ja?Go({templateId:ja,sim:!!qi.autoStartSim}):Bo(s.some(e=>e.id===G.id)?G.id:s[0].id,ja);let ml=new URLSearchParams(window.location.search),hl=ml.get(`slab`),gl=ml.get(`lab`),_l=ml.get(`facility`);if(hl&&Eo){let[e,t]=String(hl).trim().toLowerCase().split(`:`),n=e===`nuclear`;Eo.activate(e,t||null,{snapScale:!n,syncPart:!n,focusDock:!0})}else if(gl&&Eo){let e=String(gl).trim().toLowerCase(),t=e===`nuclear`?`nuclear`:e===`elements`||e===`materials`?`materials`:e===`organic`?`organic`:e===`life`||e===`bio`?`life`:null;t&&Eo.activate(t,null,{snapScale:t!==`nuclear`,syncPart:t!==`nuclear`,focusDock:!0})}else _l&&Ne.includes(String(_l).trim().toLowerCase())&&Eo&&Eo.activate(`nuclear`,String(_l).trim().toLowerCase(),{snapScale:!1,syncPart:!1,focusDock:!0});qi.mpRoomId&&es&&(es.setWorkingScaleM(Wa),es.joinRoom({roomId:qi.mpRoomId,relayUrl:qi.mpRelayUrl||``,initialMode:qi.mpBenchMode||`shared`,initialAssembly:G})),qi.autoStartSim&&G.parts.length>0&&!Ma?tc(`simulate`):setTimeout(()=>{if(!aa&&!ia&&!q)try{bn(a)}catch{}},80);function vl(e=1/60){if(aa||ia)return;if(Eo?.isNuclearActive?.()){Eo.renderNuclearFrame({camera:Z,lightMode:To(),lightsOut:ma,emSensor:la,timeS:performance.now()*.001});return}let n=-1;if(U===`build`&&J>=0){if(n=K.subPrims.findIndex(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===J),n<0&&Array.isArray(K.selfGravitatingHydroParts)){let e=K.selfGravitatingHydroParts.findIndex(e=>e.origPartIndex===J);e>=0&&(n=K.subPrims.length+e)}}else U===`simulate`&&Ja&&Number.isInteger(Ja.subIdx)&&Ja.subIdx>=0&&(n=Ja.subIdx);let r=Bs(),i=U===`build`&&$.getSelectionMode()===`body`?Ps():null,a=W?.kind===`gizmo`?W.axis:Sa,s=U===`simulate`&&W?.kind===`interact`&&Array.isArray(W.pos)?{pos:W.pos,code:W.toolCode}:null;if(U===`simulate`&&q&&Ja&&W?.kind!==`pan`){let t=Is(Ja);if(t){let n=Math.max(.001,Math.min(.1,Number.isFinite(e)?e:1/60)),r=Jn(G).floorEnabled,i=ka(Z.target,t.pos,n,{prevDesiredTarget:Ja.lastPos,smoothVel:Ja.smoothVel,timeConstantS:.085,velTimeConstantS:.075,minY:lo()&&r?.05:null,maxAbsCoord:et});if(Z.target=i.target,Ja.lastPos=[...t.pos],Ja.smoothVel=i.smoothVel,Ja.boundRSi=t.boundRSi,Ya!==null&&Number.isFinite(Ya)){let e=1-Math.exp(-n/.11),t=Math.log(Math.max(Un,Z.distance)),r=Math.log(Math.max(Un,Ya));Z.distance=pr(Math.exp(t+(r-t)*e),_n,Un),Math.abs(r-t)<.008&&(Z.distance=Ya,Ya=null),Uo({syncUrl:!1})}wo()}}else if(U===`simulate`&&!W&&q){let e=q.getTelemetry?.();if(!K?.bodies?.some(e=>e.isStatic||e.mass<=0)&&e?.bodies?.length>0){let t=0,n=0,r=0;for(let i=0;i<e.bodies.length;i+=1){let a=e.bodies[i],o=K.bodies[i],s=o&&!o.isStatic&&o.mass||0;s>0&&a.intactFrac>=.05&&(t+=s,n+=a.pos[0]*s,r+=a.pos[2]*s)}t>0&&(n/=t,r/=t,Z.target[0]+=(n-Z.target[0])*.14,Z.target[2]+=(r-Z.target[2])*.14)}}let c=U===`build`?$.buildOverlayGeometry():null,l=es?es.buildPeer3dOverlayGeometry(G):null,u=c;if(l&&l.length>0){let e=c?.lines,t=l;e&&e.length>0&&(t=new Float32Array(e.length+l.length),t.set(e,0),t.set(l,e.length)),u={lines:t,tris:c?.tris||null}}if(Sc.isStereoPreview){let e=Math.max(2,t.width||800),c=Math.max(2,t.height||600),l=Math.floor(e/2),d=Math.max(.4,Z.distance),f=Math.cos(Z.pitch),p=Math.sin(Z.pitch),m=Math.cos(Z.yaw),h=Math.sin(Z.yaw),g=[Z.target[0]+d*f*h,Z.target[1]+d*p,Z.target[2]+d*f*m],_=Math.hypot(Z.target[0]-g[0],Z.target[1]-g[1],Z.target[2]-g[2])||1,v=[(Z.target[0]-g[0])/_,(Z.target[1]-g[1])/_,(Z.target[2]-g[2])/_],y=v[1]*0-v[2]*1,b=v[0]*1-v[1]*0,x=Math.hypot(y,b)||1,S=[y/x,0,b/x],C=er({eye:g,right:S,up:[S[1]*v[2]-S[2]*v[1],S[2]*v[0]-S[0]*v[2],S[0]*v[1]-S[1]*v[0]],forward:v,fovYRad:.78,aspect:Math.max(.25,l/c),ipdM:.064,near:.05,far:160,reversedZ:!1}),w=t.getContext(`webgpu`).getCurrentTexture().createView();for(let t=0;t<2;t+=1)o.render({camera:Z,compiled:K,session:U===`simulate`?q:null,selectedSubIdx:n,selectedSubIndices:r,gizmoPos:i,gizmoHoverAxis:a,toolIndicator:s,overlayMode:ca,emSensor:la,emFieldLines:pa,lightTheme:To(),lightsOut:ma,blackbodyLights:ha,wingsOverlay:u,inVolumeScene:Eo?.getRenderScene?.()||null,xrEyeView:{colorView:w,targetWidth:e,targetHeight:c,viewport:{x:t*l,y:0,width:l,height:c},preserve:t>0,eye:C[t].eye,vp:C[t].vp,invVp:C[t].invVp}});return}let d=U===`simulate`&&q&&Ja&&Array.isArray(Ja.lastPos)?{pos:Ja.lastPos,radiusSi:Ja.boundRSi}:null;o.render({camera:Z,compiled:K,session:U===`simulate`?q:null,selectedSubIdx:n,selectedSubIndices:r,gizmoPos:i,gizmoHoverAxis:a,toolIndicator:s,trackedOverlay:d,overlayMode:ca,emSensor:la,emFieldLines:pa,lightTheme:To(),lightsOut:ma,blackbodyLights:ha,wingsOverlay:u,inVolumeScene:Eo?.getRenderScene?.()||null})}let yl=0;function bl(e){if(aa||ia){yl=0;return}if(yl=requestAnimationFrame(bl),Sc.isNativeXr)return;let t=Math.max(1,e-X);if(X=e,eo=eo*.92+1e3/t*.08,vl(t*.001),Eo?.isActive?.()&&!ia&&Eo.stepFrame(t*.001),U===`simulate`&&q&&Xi&&!ea&&!na&&!ia){if(W?.kind===`interact`&&W.toolCode===2){let t=e-(W.startTs||e);if(t>1500){let e=Math.min(0xb5e620f48000,W.strength*10**Math.min(9,(t-1500)/350));q.setInteraction({mode:2,bodyIdx:W.bodyIdx,pos:W.pos,strength:e,radius:.42*(W.scM||1)})}}no=(no+1)%6;let t=q.getTelemetry?.(),n=!!(Ja||q.compiled?.activePhysics?.neutronics||q.compiled?.activePhysics?.selfGravitatingHydro||q.compiled?.activePhysics?.icfRadiationHydro||q.compiled?.activePhysics?.hasAnyFusionFuelPart||q.compiled?.activePhysics?.plasma||t&&(t.fvmPeakPressurePa>15e4||t.fvmMaxWaveSpeedMS>750||t.nucFissionPowerW>1e6||t.fusionPowerW>1e3))||no===0,r=no===0,i=q,o=Zi;oa(async()=>{if(aa||ia||na||q!==i)return;let s=await i.step(o,{readTelemetry:n});!n&&!aa&&!ia&&await a.queue.onSubmittedWorkDone(),!aa&&!ia&&q===i&&n&&(r||s?.gridExpansionCount!==t?.gridExpansionCount)&&(Zs(s),es&&es.getStatus().connected&&e-as>=180&&(as=e,es.publishBenchLiveState({stepIndex:s?.stepCount||0,simTimeS:s?.simTimeS||0,bodyPoses:Array.isArray(s?.bodies)?s.bodies.slice(0,48).map(e=>({pos:e.pos,quat:e.quat})):[],telemetrySummary:{totalKeJ:s?.totalKeJ||0,maxSolidTempK:s?.maxSolidTempK||300,emPeakBT:s?.emPeakBT||0,fusionPowerW:s?.fusionPowerW||0,nucFissionPowerW:s?.nucFissionPowerW||0}})))}).catch(e=>{console.error(`[ulg-workshop-step-error]`,e)})}if(es&&es.getStatus().connected&&e-is>=350){is=e;let t=[...Y].filter(e=>e>=0&&e<G.parts.length).map(e=>G.parts[e]?.id).filter(Boolean),n=J>=0&&J<G.parts.length?G.parts[J]:null,r=es.getActiveBench()?.origin||[0,0,0];es.publishPresence({selectedPartIds:t,selectedIdx:J,cursorWorld:n?[r[0]+n.pos[0],r[1]+n.pos[1],r[2]+n.pos[2]]:[...Z.target],cameraTarget:[...Z.target],mode:U,simPlaying:Xi})}let n=Math.abs(Zi-.016666666666666666)>25e-5?` · dt=${nt(Zi)}`:``,r=q?.scaleChart&&!q.scaleChart.isIdentityChart||q?.selfGravitatingHydro||q?.icfHydro||Zi>.025||Zi<1e-4?sr(q?.simTimeS||0):`${(q?.simTimeS||0).toFixed(Zi<.002?3:2)}s`;Ci.textContent=U===`simulate`&&q?`${eo.toFixed(0)} FPS · t=${r}${n}`:`${eo.toFixed(0)} FPS · CAD${n}`}yl=requestAnimationFrame(bl);function xl(){if(!aa){aa=!0,cancelAnimationFrame(yl),fl.disconnect(),ko.disconnect(),Ao?.abort(),Ao=null,r.abort(),$a&&clearTimeout($a),$i&&clearTimeout($i),ro?.dispose?.(),ro=null,ua?.dispose?.(),ua=null,io=null,Li&&(Li.textContent=`Default canonical laws active`),$s(),Sc.exitXr(),Eo?.dispose?.(),ns?.dispose?.(),ts?.dispose?.(),es?.dispose?.(),Hc(),Bc.destroy(),$.dispose(),oc.dispose(),o.dispose(),e?.dispose?.();try{a.destroy()}catch{}if(window.__ulgWorkshop===Sl)try{delete window.__ulgWorkshop}catch{window.__ulgWorkshop=void 0}}}window.addEventListener(`pagehide`,xl,{once:!0,signal:i});let Sl={getMode:()=>U,isPlaying:()=>Xi,isLightTheme:()=>To(),getAssembly:()=>mt(G),getCompiled:()=>K,getWingsController:()=>$,getXrBridge:()=>Sc,getXrController:()=>cc,getXrPanel:()=>lc,getXrRig:()=>({rigOrigin:[...sc.origin],rigYaw:sc.yaw,rigScale:sc.scale}),deployToWorld:()=>oc.deployAssemblyToWorld(G,{editMachineId:ic}),getCompiledEshkolLaw:()=>io,getEshkolLawPanel:()=>ro,getTelemetry:()=>q?q.getTelemetry():null,getCamera:()=>({target:[...Z.target],distance:Z.distance,yaw:Z.yaw,pitch:Z.pitch}),setCameraDistance:e=>(Z.distance=pr(e,_n,Un),(Z.distance>48||Z.distance<.45)&&Uo({syncUrl:!1}),Z.distance),getSelectedIndices:()=>[...Y].filter(e=>e>=0&&e<G.parts.length).sort((e,t)=>e-t),getPrimarySelectedIdx:()=>J,getTrackedObject:()=>Ja?{kind:Ja.kind,partIdx:Ja.partIdx,bodyIdx:Ja.bodyIdx,subIdx:Ja.subIdx,label:Ja.label,pos:[...Ja.lastPos||Z.target],boundRSi:Ja.boundRSi}:null,trackPartIndex:zs,frameCamera:(e={})=>zo(e),setCamera:({target:e=null,distance:t=null,yaw:n=null,pitch:r=null}={})=>(Array.isArray(e)&&e.length>=3&&e.every(Number.isFinite)&&(Z.target=[e[0],e[1],e[2]]),Number.isFinite(t)&&t>0&&(Z.distance=t),Number.isFinite(n)&&(Z.yaw=n),Number.isFinite(r)&&(Z.pitch=r),wo(),Uo({syncUrl:!1}),vl(),{...Z,target:[...Z.target]}),clearTrackedObject:()=>Ls({silent:!0}),getEntityLawGraph:(e=null)=>Cs(e,U===`simulate`&&q?q.getTelemetry():null),getFullLawGraph:(e=-1)=>Ss(e,U===`simulate`&&q?q.getTelemetry():null),openLawGraphModal:(e={})=>Kc(e),closeLawGraphModal:()=>ns?.close?.(),getLawGraphModal:()=>ns,activateScaleLab:(e,t=null,n={})=>Eo?.activate?.(e,t,n)||null,deactivateScaleLab:()=>Eo?.deactivate?.()||null,getScaleLabState:()=>Eo?.getState?.()||null,setScaleLabParam:(e,t)=>Eo?.setParam?.(e,t)||null,stepScaleLabNow:(e=1/60)=>Eo?.stepNow?.(e)||null,getRecommendedLabsForScale:(e=Wa)=>co(e,J>=0&&J<G.parts.length?G.parts[J]:null),setAutoScaleLab:e=>Eo?.setAutoByScale?.(e)||!1,getMultiplayer:()=>es,openMultiplayerModal:()=>ts?.open?.(),closeMultiplayerModal:()=>ts?.close?.(),joinMultiplayerRoom:async({roomId:e,relayUrl:t=``,callsign:n=null,initialMode:r=`shared`}={})=>{if(!es)return null;es.setWorkingScaleM(Wa);let i=await es.joinRoom({roomId:e,relayUrl:t,callsign:n,initialMode:r,initialAssembly:G});return Go({}),i},leaveMultiplayerRoom:()=>{es?.leaveRoom?.(),Go({})},claimPersonalBench:()=>{if(!es)return null;es.setWorkingScaleM(Wa);let e=es.claimPersonalBench(G);return Go({}),e},switchToSharedBench:()=>{let e=es?.switchToSharedBench?.();return e?.assembly&&Jc(e.assembly,{benchId:e.benchId,reason:`switch-bench`}),Go({}),e},setComputePoolEnabled:e=>es?.setComputePoolEnabled?.(e),distillEshkolPooled:(e={})=>Xc({usePool:!0,...e}),setRightDockTab:bs,getRightDockTab:()=>cs,getEmSensorState:()=>({...la}),setEmSensorWindow:_s,setEmSensorPreset:vs,getEmFieldLinesState:()=>({...pa}),setEmFieldLinesState:e=>hs(e,{syncWidget:!0}),getLightsOutState:()=>!!ma,setLightsOutState:e=>ps(e,{syncWidget:!0}),getBlackbodyLightsState:()=>!!ha,setBlackbodyLightsState:e=>ms(e,{syncWidget:!0}),getLastBlackbodyLightCount:()=>o?.getLastBlackbodyLightCount?.()||0,getLastEmFieldLineBounds:()=>o?.getLastEmFieldLineBounds?.()||null,getEnvironmentFlags:()=>{let e=Jn(G),t=U===`simulate`&&q&&typeof q.getEnvironment==`function`?q.getEnvironment():null;return{environment:e.id,floorEnabled:t?t.floorEnabled:e.floorEnabled,gravityEnabled:t?t.gravityEnabled:e.gravityEnabled,gravityY:e.gravityY}},setEnvironmentFlags:Wc,openMaterialSelector:Vc,getMaterialSelector:()=>Bc,addPolytopePart:Rc,getCustomCompounds:()=>le(),selectPartIndices:Ms,clearSelection:js,applyMarqueeSelection:Hs,setBoxSelectTool:As,isBoxSelectToolActive:()=>qa,getScaleState:()=>({workingScaleM:Wa,dyadicLevel:Dn(Wa),regime:xt(Wa),scaleChart:K?.scaleChart||null,scaleAtlas:K?.scaleAtlas||null}),setWorkingScaleM:Wo,focusCameraOnWorkingScale:Ro,loadAssembly:nc,getActiveTemplateId:()=>ja,getSavedTemplates:()=>Ca.map(e=>mt(e)),flushTemplateStorage:()=>La,loadTemplate:e=>{let t=Ca.find(t=>t.id===e);return t?(nc(t,{activeTemplateId:t.id}),!0):!1},copySelectedParts:Ic,pasteCopiedParts:Lc,getPartsClipboard:()=>Ha?Yt(Ha):null,getPresetUrl:(e=null,{sim:t=U===`simulate`,dtSec:n=Zi,emSensor:r=la}={})=>en(window.location.href,{presetId:e||(s.some(e=>e.id===G.id)?G.id:s[0]?.id),empty:!1,sim:t,dtSec:n,emSensor:r}),getSimDt:()=>Zi,getSimDtBounds:()=>qo,setSimDt:e=>$o(e,{syncUrl:!0,pin:!0}),setMode:tc,clearAssembly:Oc,loadPreset:e=>{let t=String(e||``);if(t.startsWith(`nuclear:`)&&Eo){let e=t.slice(8);Eo.activate(`nuclear`,e,{snapScale:!1,syncPart:!1,focusDock:!0});return}let n=s.find(e=>e.id===t);n&&nc(n,{activeTemplateId:null})},getNuclearLabState:()=>Eo?.getState?.()?.nuclear||null,stepOnce:(e=1,t=null)=>{if(aa||ia)return Promise.resolve(null);Qs(!1);let n=t==null?Zi:ur(t,{allowExtended:!0});return oa(async()=>{if(aa||ia||(q||tc(`simulate`),Qs(!1),aa||ia||!q))return null;let t=q,r=!!(t.compiled?.activePhysics?.neutronics||t.compiled?.activePhysics?.emDynamicCapable),i=null;for(let a=0;a<e&&!(aa||ia||q!==t);a+=1)i=await t.step(n,{readTelemetry:r||a===e-1});return!aa&&!ia&&q===t&&i&&(Zs(i),vl()),i})},capturePng:()=>(vl(),t.toDataURL(`image/png`)),dispose:xl};return window.__ulgWorkshop=Sl,Sl}bo().catch(e=>{console.error(`ULG Workshop boot error:`,e);let t=document.getElementById(`toast-msg`);t&&(t.textContent=`WebGPU Error: ${e?.message||e}`,t.classList.remove(`hidden`))});
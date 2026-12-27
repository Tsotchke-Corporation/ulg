import{I as e,P as t,d as n,k as r,m as i,o as a}from"./peercomputeCore-D4iLzH_C.js";import{d as o,f as s}from"./managedGpuDevice-SEMtv7Gn.js";import{n as c,t as l}from"./ulgExoWebTuiBridge-hXqvbaNg.js";import{h as u,it as d,st as f}from"./lawAdapterContract-Bnxs6_3s.js";import{E as p,Ot as m,it as h,jt as g,kt as _,rt as v,st as y}from"./materialDynamicsBank-CicaSBAz.js";import{i as b,o as x,u as S}from"./ulgEngineeringMaterialResolver-UzByl14Z.js";import{r as C}from"./eshkolLiveLawPanel-YdOxrhwT.js";import{n as w,r as ee,t as T}from"./webgpuCompat-Dy0OYpFG.js";import{t as E}from"./ulgMaterialPbrWgsl-Gm4CTjh5.js";import{C as te,h as D,v as O,y as k}from"./materialClosureBank-BP4vg5Ee.js";import{c as A,i as ne,l as j,m as M,n as re,t as ie,u as ae}from"./workshopMaterialPhysics-38UEf-o8.js";import{a as oe,i as se,o as ce,s as le,t as ue}from"./ulgMaterialPolytopeSelector-CRPaIJDr.js";/* empty css                      */import{A as de,I as fe,L as pe,P as me,_ as he,j as ge,v as _e,z as ve}from"./unifiedMlsMpmContinuumGpu-CO0JMg98.js";import{$t as ye,A as be,At as xe,B as N,Bt as Se,C as P,Ct as Ce,D as we,Dt as Te,E as Ee,Et as De,F as Oe,Ft as ke,G as F,Gt as Ae,H as I,Ht as je,I as Me,It as Ne,J as Pe,Jt as Fe,K as Ie,Kt as Le,L as Re,Lt as ze,M as Be,Mt as Ve,N as He,Nt as Ue,O as We,Ot as Ge,P as Ke,Pt as L,Qt as qe,R as Je,Rt as Ye,S as Xe,Sn as Ze,St as Qe,T as $e,Tt as et,U as tt,Ut as nt,V as rt,Vt as it,W as R,Wt as at,X as ot,Xt as st,Y as ct,Yt as lt,Z as ut,Zt as dt,_n as ft,_t as pt,a as mt,an as ht,at as gt,bn as _t,bt as vt,c as yt,cn as bt,ct as xt,d as St,dn as Ct,dt as wt,en as Tt,f as Et,fn as Dt,ft as Ot,g as kt,gn as At,gt as jt,h as Mt,hn as Nt,ht as Pt,i as Ft,in as It,it as Lt,j as Rt,jt as zt,k as Bt,kt as Vt,l as Ht,ln as Ut,lt as Wt,m as Gt,mn as Kt,mt as qt,n as Jt,nn as Yt,nt as Xt,o as Zt,on as Qt,ot as $t,pn as en,pt as tn,q as nn,qt as rn,r as an,rn as on,rt as sn,s as cn,sn as ln,st as un,tn as dn,tt as fn,u as pn,un as mn,ut as hn,vn as gn,vt as _n,w as vn,wt as yn,x as bn,xn,xt as Sn,y as Cn,yn as wn,yt as Tn,z as En,zt as Dn}from"./workshopAstrophysicsBridge-CRR00tQy.js";import{D as On,K as kn,L as An,M as jn,N as Mn,S as Nn,U as Pn,V as Fn,_ as In,a as Ln,c as Rn,i as zn,s as Bn,t as Vn,v as Hn}from"./organismSdfMorphogenesisGpu-kEsybozL.js";import{c as Un,i as Wn,l as Gn,o as Kn,r as qn}from"./organicMolecularGraphGpu-DJAZbEeT.js";import{n as Jn,r as Yn,t as Xn}from"./unifiedWorldRenderer-D2ETPD7N.js";import{c as Zn,f as Qn,i as $n}from"./orbitalPointCloudWebGpu-889Kb9dq.js";import{t as er}from"./spinLatticeMagnetismWebGpu-yNvavgLA.js";var tr=`ulg.workshop.eshkol-distilled-closure.v1`,nr=`ulg.se3.taylor-surrogate.v1`,rr=Object.freeze([`temperatureK`,`initialOmegaRadS`]),ir=`ULG_ERR_ENVELOPE_EXIT`,ar=Object.freeze([`I1`,`I2`,`J`,`T_norm`,`grad_T_norm`,`p_hydro`,`vonMises`,`v_rel_norm`]),or=new Set([`name`,`label`,`material`,`materialName`,`materialLabel`,`scenario`,`id`,`tag`,`tags`,`title`,`description`,`weldGroupId`,`preset`,`presetId`,`category`,`notes`,`metadata`,`author`,`displayName`]),sr=new ArrayBuffer(8),cr=new Float64Array(sr),lr=new BigUint64Array(sr);function ur(e){if(!Number.isFinite(e))return e;if(e===0)return Number.MIN_VALUE;cr[0]=e;let t=lr[0];return t=e>0?t+1n:t-1n,lr[0]=t,cr[0]}function dr(e){if(!Number.isFinite(e))return e;if(e===0)return-Number.MIN_VALUE;cr[0]=e;let t=lr[0];return t=e>0?t-1n:t+1n,lr[0]=t,cr[0]}function fr(e,t){if(!Array.isArray(e)||e.length<2||typeof e[0]!=`number`||typeof e[1]!=`number`||!Number.isFinite(e[0])||!Number.isFinite(e[1])||e[0]>e[1])throw RangeError(`${t}: expected finite ordered interval [lo, hi]`)}function pr(e,t){return fr(e,`iaAdd`),fr(t,`iaAdd`),[dr(e[0]+t[0]),ur(e[1]+t[1])]}function mr(e,t){fr(e,`iaMul`),fr(t,`iaMul`);let n=e[0]*t[0],r=e[0]*t[1],i=e[1]*t[0],a=e[1]*t[1];return[dr(Math.min(n,r,i,a)),ur(Math.max(n,r,i,a))]}function hr(e,t){if(fr(e,`iaDiv`),fr(t,`iaDiv`),t[0]<=0&&t[1]>=0)throw RangeError(`iaDiv: denominator interval [${t[0]}, ${t[1]}] contains zero`);return mr(e,[dr(1/t[1]),ur(1/t[0])])}function gr(e,t){if(fr(e,`iaIPow`),!Number.isInteger(t)||t<0)throw RangeError(`iaIPow: exponent must be non-negative integer, got ${t}`);if(t===0)return[1,1];if(t===1)return[e[0],e[1]];if(t%2==0&&e[0]<=0&&e[1]>=0){let n=Math.max(Math.abs(e[0]),Math.abs(e[1])),r=[n,n];for(let e=1;e<t;e+=1)r=mr(r,[n,n]);return[0,r[1]]}let n=[e[0],e[1]];for(let r=1;r<t;r+=1)n=mr(n,e);return n}function _r(e){if(typeof e!=`object`||!e)return e;if(Array.isArray(e))return e.map(_r);if(ArrayBuffer.isView(e))return Array.from(e);let t={};for(let n of Object.keys(e))or.has(n)||(t[n]=_r(e[n]));return t}function vr(e,t=!0){if(!e)return t?[[1,0,0],[0,1,0],[0,0,1]]:[[0,0,0],[0,0,0],[0,0,0]];if(Array.isArray(e)&&e.length===9&&typeof e[0]==`number`)return[[e[0],e[1],e[2]],[e[3],e[4],e[5]],[e[6],e[7],e[8]]];if(Array.isArray(e)&&e.length===3&&Array.isArray(e[0]))return[[Number(e[0][0]),Number(e[0][1]),Number(e[0][2])],[Number(e[1][0]),Number(e[1][1]),Number(e[1][2])],[Number(e[2][0]),Number(e[2][1]),Number(e[2][2])]];throw RangeError(`Expected 3x3 matrix or flat 9-element array`)}function yr(e,t){let n=[[0,0,0],[0,0,0],[0,0,0]];for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1)n[r][i]=e[r][0]*t[0][i]+e[r][1]*t[1][i]+e[r][2]*t[2][i];return n}function br(e){return[[e[0][0],e[1][0],e[2][0]],[e[0][1],e[1][1],e[2][1]],[e[0][2],e[1][2],e[2][2]]]}function xr(e){return e[0][0]*(e[1][1]*e[2][2]-e[1][2]*e[2][1])-e[0][1]*(e[1][0]*e[2][2]-e[1][2]*e[2][0])+e[0][2]*(e[1][0]*e[2][1]-e[1][1]*e[2][0])}function Sr(e){return e[0][0]+e[1][1]+e[2][2]}function Cr(e,{tRef:t=300,tScale:n=300}={}){let r=_r(e||{}),i=vr(r.F,!0),a=r.C?vr(r.C,!0):yr(br(i),i),o=yr(a,a),s=Sr(a),c=Sr(o),l=s,u=.5*(s*s-c),d=r.J===void 0?xr(i):Number(r.J),f=((r.T===void 0?r.temperatureK===void 0?t:Number(r.temperatureK):Number(r.T))-t)/n,p=Array.isArray(r.gradT)?r.gradT:[0,0,0],m=Math.hypot(Number(p[0]),Number(p[1]),Number(p[2])),h=0,g=0;if(r.sigma){let e=vr(r.sigma,!1),t=Sr(e)/3;h=r.pHydro===void 0?-t:Number(r.pHydro);let n=0;for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1){let a=e[r][i]-(r===i?t:0);n+=a*a}g=Math.sqrt(1.5*n)}else{h=r.pHydro===void 0?0:Number(r.pHydro);let e=.5*(s-3)/3,t=0;for(let n=0;n<3;n+=1)for(let r=0;r<3;r+=1){let i=.5*(a[n][r]-+(n===r))-(n===r?e:0);t+=i*i}g=Math.sqrt(1.5*t)}let _=Array.isArray(r.vRel)?r.vRel:[0,0,0],v=Math.hypot(Number(_[0]),Number(_[1]),Number(_[2])),y=[l,u,d,f,m,h,g,v],b=typeof d==`number`&&Number.isFinite(d)&&d>0,x=b&&Number.isFinite(t)&&Number.isFinite(n)&&n>0&&y.every(e=>typeof e==`number`&&Number.isFinite(e));return{I1:l,I2:u,J:d,T_norm:f,grad_T_norm:m,p_hydro:h,vonMises:g,v_rel_norm:v,positiveJacobian:b,vector:y,allFinite:x}}function wr(e,t){let n=[],r=Array(e).fill(0);function i(t,a){if(t===e){n.push(r.slice());return}for(let e=0;e<=a;e+=1)r[t]=e,i(t+1,a-e)}return i(0,t),n.sort((e,t)=>e.reduce((e,t)=>e+t,0)-t.reduce((e,t)=>e+t,0)),n}function Tr(e,t){let n=1;for(let r=0;r<t.length;r+=1){let i=t[r];i===1?n*=e[r]:i===2?n*=e[r]*e[r]:i>2&&(n*=e[r]**+i)}return n}function Er(e,t){let n=t.length,r=e.map((e,n)=>[...e,t[n]]);for(let e=0;e<n;e+=1){let t=e,i=Math.abs(r[e][e]);for(let a=e+1;a<n;a+=1){let n=Math.abs(r[a][e]);n>i&&(i=n,t=a)}if(i<1e-15)throw RangeError(`Singular normal matrix at col ${e}`);if(t!==e){let n=r[e];r[e]=r[t],r[t]=n}let a=r[e][e];for(let t=e;t<=n;t+=1)r[e][t]/=a;for(let t=0;t<n;t+=1){if(t===e)continue;let i=r[t][e];if(i!==0)for(let a=e;a<=n;a+=1)r[t][a]-=i*r[e][a]}}return r.map(e=>e[n])}function Dr(e,t,n=1e-8){let r=e.length,i=e[0].length,a=Array.from({length:i},()=>Array(i).fill(0)),o=Array(i).fill(0);for(let n=0;n<r;n+=1){let r=e[n],s=t[n];for(let e=0;e<i;e+=1){let t=r[e];o[e]+=t*s;for(let n=e;n<i;n+=1)a[e][n]+=t*r[n]}}for(let e=0;e<i;e+=1){for(let t=0;t<e;t+=1)a[e][t]=a[t][e];e>0&&(a[e][e]+=n)}return Er(a,o)}function Or(e,t,n){let r=0;for(let i=0;i<t.length;i+=1)r+=n[i]*Tr(e,t[i]);return r}function kr(e,t){let n=[0,0],r=[-1,1];for(let i=0;i<e.length;i+=1){let a=t[i];if(a===0)continue;let o=[a,a];for(let t=0;t<e[i].length;t+=1)e[i][t]>0&&(o=mr(o,gr(r,e[i][t])));n=pr(n,o)}return n}function Ar(e){if(typeof e!=`number`||!Number.isFinite(e))throw RangeError(`Cannot emit non-finite Eshkol float literal: ${e}`);if(Object.is(e,-0)||e===0)return`0.0`;let t=e.toPrecision(17);return t.includes(`.`)||t.includes(`e`)||t.includes(`E`)?t:`${t}.0`}function jr(e){let t=String(e.lawId||`ulg-se3-surrogate`).replace(/[^a-zA-Z0-9_-]/g,`-`),n=e.activeIndices.map(e=>ar[e].replace(/_/g,`-`)),[r,i]=e.taylorModel.remainder,a=e=>{let t=[];for(let n=0;n<e.length;n+=1)for(let r=0;r<e[n];r+=1)t.push(`u${n}`);return t.length===0?null:t.length===1?t[0]:`(* ${t.join(` `)})`},o=(e,t)=>{let n=[];for(let r=0;r<e.length;r+=1){if(Math.abs(t[r])<1e-15)continue;let i=a(e[r]),o=Ar(Number(t[r]));n.push(i?`(* ${o} ${i})`:o)}return n.length===0?`0.0`:n.length===1?n[0]:`(+ ${n.join(` `)})`},s=[`;; ULG 2.0 Certified SE(3)-Invariant Taylor-Model Surrogate Law`,`;; Remainder Enclosure I_rem = [${Ar(r)}, ${Ar(i)}]`,`(require core.ad.rigorous_taylor_models)`,`(define (${t} ${n.join(` `)})`,`  (let* (`];for(let t=0;t<e.activeIndices.length;t+=1){let r=n[t],i=dr(e.domainBox.min[t]),a=ur(e.domainBox.max[t]),o=e.domainBox.center[t],c=e.domainBox.radius[t];s.push(`         (in-box-${t} (and (>= ${r} ${Ar(i)}) (<= ${r} ${Ar(a)})))`),s.push(`         (u${t} (/ (- ${r} ${Ar(o)}) ${Ar(c)}))`)}let c=e.activeIndices.length===1?`in-box-0`:`(and ${e.activeIndices.map((e,t)=>`in-box-${t}`).join(` `)})`,l=o(e.numBasis,e.numCoeffs),u=e.representation===`pade`&&Array.isArray(e.denBasis);u&&s.push(`         (pade-den (+ 1.0 ${o(e.denBasis,e.denCoeffs)}))`);let d=u?`(and ${c} (>= (abs pade-den) 0.05))`:c,f=u?`(/ ${l} pade-den)`:l;return s.push(`        )`),s.push(`    (if (not ${d}) '${ir} ${f})))`),s.join(`
`)+`
`}function Mr(e,t){let n=e.length,r=n>0?e[0].u.length:1,i=2*Math.sqrt(r);if(n<2)return{fillDistance:i,estimatedHessianBound:0};let a=(e,t)=>{let n=0;for(let r=0;r<e.length;r+=1){let i=e[r]-t[r];n+=i*i}return n},o=e.map(e=>t(e.u)-e.y),s=0;for(let t=0;t<n;t+=1){let r=1/0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=a(e[t].u,e[i].u);n<r&&(r=n)}if(Number.isFinite(r)){let e=Math.sqrt(r);e>s&&(s=e)}}let c=Math.min(i,Math.max(.5*s,1e-12)),l=Math.max(1e-6,.5*s),u=Array(n).fill(0);for(let t=0;t<n;t+=1){let r=0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=Math.sqrt(a(e[t].u,e[i].u));if(n<l)continue;let s=Math.abs(o[i]-o[t])/n;s>r&&(r=s)}u[t]=r}let d=0;for(let t=0;t<n;t+=1)for(let r=t+1;r<n;r+=1){let n=Math.sqrt(a(e[t].u,e[r].u));if(n<l)continue;let i=Math.abs(u[r]-u[t])/n;i>d&&(d=i)}return{fillDistance:c,estimatedHessianBound:d}}function Nr(e,{lawId:t=`ulg:se3-constitutive-surrogate`,order:n=2,representation:r=`polynomial`,padeDenOrder:i=1,ridgeLambda:a=1e-8,maxRelError:o=.05,holdoutFraction:s=.25,lipschitzHessianBound:c=null,tRef:l=300,tScale:u=300,outputUnit:d=`Pa`,observable:f=`constitutive_response`}={}){if(!Array.isArray(e)||e.length<4)throw RangeError(`distillSe3Surrogate requires at least 4 PDE trajectory samples`);if(typeof o!=`number`||!Number.isFinite(o)||o<0)throw RangeError(`Invalid maxRelError tolerance: ${o}`);if(c!==null&&(typeof c!=`number`||!Number.isFinite(c)||c<0))throw RangeError(`Invalid lipschitzHessianBound: ${c}`);let p=e.map((e,t)=>{let n=Number(e.target??e.y);if(!Number.isFinite(n))throw RangeError(`Non-finite target at sample ${t}`);let r=Cr(e.state??e,{tRef:l,tScale:u});if(!r.allFinite)throw RangeError(`Non-finite or invalid SE(3) invariant at sample ${t}`);return{vec:r.vector,y:n}}),m=Array(ar.length).fill(1/0),h=Array(ar.length).fill(-1/0);for(let e of p)for(let t=0;t<ar.length;t+=1)e.vec[t]<m[t]&&(m[t]=e.vec[t]),e.vec[t]>h[t]&&(h[t]=e.vec[t]);let g=[];for(let e=0;e<ar.length;e+=1)h[e]-m[e]>1e-12&&g.push(e);g.length===0&&g.push(0);let _=g.map(e=>m[e]),v=g.map(e=>h[e]>m[e]+1e-12?h[e]:m[e]+1),y=g.map((e,t)=>.5*(_[t]+v[t])),b=g.map((e,t)=>.5*(v[t]-_[t])),x=e=>g.map((t,n)=>(e[t]-y[n])/b[n]),S=Number.isFinite(s)&&s>0?Math.min(.5,Math.max(.25,s)):.25,C=p.length-2,w=Math.max(1,Math.min(C,Math.floor(p.length*S))),ee=new Set;for(let e=0;e<w;e+=1){let t=1+Math.floor((e+.5)*C/w);ee.add(Math.min(p.length-2,Math.max(1,t)))}let T=[],E=[];for(let e=0;e<p.length;e+=1){let t={u:x(p[e].vec),y:p[e].y};ee.has(e)?E.push(t):T.push(t)}let te=g.length,D=Math.max(1,Math.min(4,Math.trunc(n))),O=wr(te,D),k=T.map(e=>O.map(t=>Tr(e.u,t))),A=T.map(e=>e.y),ne=`polynomial`,j=Dr(k,A,a),M=null,re=null,ie=[1,1];if(r===`pade`&&T.length>O.length+te+2){let e=wr(te,Math.max(1,Math.min(2,i))).slice(1),t=T.map(t=>[...O.map(e=>Tr(t.u,e)),...e.map(e=>-t.y*Tr(t.u,e))]);try{let n=Dr(t,A,Math.max(a,1e-6)),r=n.slice(0,O.length),i=n.slice(O.length),o=pr([1,1],kr(e,i));o[0]>.15&&(ne=`pade`,j=r,M=e,re=i,ie=o)}catch{}}let ae=e=>{let t=Or(e,O,j);return ne===`pade`&&M?t/(1+Or(e,M,re)):t},oe=0,se=0,ce=1e-6;for(let e of T)oe=Math.max(oe,Math.abs(ae(e.u)-e.y)),ce=Math.max(ce,Math.abs(e.y));for(let e of E)se=Math.max(se,Math.abs(ae(e.u)-e.y)),ce=Math.max(ce,Math.abs(e.y));let le=kr(O,j),ue=ne===`pade`?hr(le,ie):le,de=Math.max(oe,se),{fillDistance:fe,estimatedHessianBound:pe}=Mr([...T,...E],ae),me=c!==null,he=me?c:pe,ge=me?`analytical-lipschitz-certified`:`empirical-holdout-plus-lipschitz-estimate`,_e=ur(.5*he*fe*fe),ve=O.length+(M?M.length:0),ye=Math.max(1,T.length-ve),be=1.25+Math.min(2,Math.sqrt(ve/ye)*.5),xe=ur(Math.max(Math.abs(ue[0]),Math.abs(ue[1]),1)*1e-11),N=ur(ur(de*be)+_e+xe),Se=[-N,N],P=g.map((e,t)=>{let n=Array(D+1).fill(0);for(let e=0;e<O.length;e+=1)O[e].every((e,n)=>n===t||e===0)&&(n[O[e][t]]+=j[e]);return{tag:`rigorous-taylor-model`,axisName:ar[e],order:D,coeffs:n.map((e,n)=>e/b[t]**+n),center:y[t],radius:b[t],remainder:Se}}),Ce=N/ce,we={schema:nr,lawId:t,observable:f,outputUnit:d,representation:ne,order:D,activeIndices:Object.freeze(g),activeNames:Object.freeze(g.map(e=>ar[e])),tRef:l,tScale:u,domainBox:Object.freeze({min:Object.freeze(_),max:Object.freeze(v),center:Object.freeze(y),radius:Object.freeze(b)}),numBasis:Object.freeze(O.map(e=>Object.freeze(e))),numCoeffs:Object.freeze(j),denBasis:M?Object.freeze(M.map(e=>Object.freeze(e))):null,denCoeffs:re?Object.freeze(re):null,denEnclosure:Object.freeze(ie),taylorModel:Object.freeze({tag:`rigorous-taylor-model`,order:D,remainder:Object.freeze(Se),epsR:N,boundKind:ge,analyticalBoundProvided:me,fillDistance:fe,hessianLipBound:he,analyticalRemainderTerm:_e,certifiedBoxRange:Object.freeze(pr(ue,Se)),axisModels:Object.freeze(P)}),diagnostics:Object.freeze({trainCount:T.length,holdoutCount:E.length,maxTrainAbsErr:oe,maxHoldoutAbsErr:se,refScale:ce,fillDistance:fe,hessianLipBound:he,analyticalRemainderTerm:_e,boundKind:ge,analyticalBoundProvided:me,maxRelErrorBound:Ce,maxAllowedRelError:o}),certifiedWithinTolerance:Number.isFinite(Ce)&&Ce<=o};return Object.freeze({...we,eshkolSource:jr(we)})}function Pr(e,t,n){let r=e.length;if(r===0)return 0;if(r===1)return t[0];let i=0,a=0;for(let o=0;o<r;o+=1){let s=n-e[o];if(Math.abs(s)<1e-12)return t[o];let c=(o===0||o===r-1?.5:1)*(o%2==0?1:-1)/s;i+=c*t[o],a+=c}return a===0?t[0]:i/a}async function Fr(e,t,{axisName:n=`temperatureK`,xVal:r=300,stepsPerSample:i=6,dtFrame:a=1/60,probeTag:o=`sample`,signal:s=null}={}){if(s?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}let c=Gt(e,Re({...t,parts:(t.parts||[]).map(e=>n===`temperatureK`?{...e,tempK:r}:e.isStatic?e:{...e,initAngVel:[0,0,r]})}),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-distill-${o}`}),l=null;try{for(let e=0;e<i;e+=1){if(s?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}l=await c.step(a,{readTelemetry:e===i-1})}}finally{c.dispose()}return l}async function Ir(e,t,{axisName:n=`temperatureK`,axisUnit:r=`K`,range:i=[300,900],sampleCount:a=5,stepsPerSample:o=8,dtFrame:s=1/60,degree:c=4,observable:l=`auto`,signal:d=null,pooledExecutor:f=null}={}){let p=Re(t);if(!rr.includes(n))throw RangeError(`Unsupported Eshkol distillation axis "${n}" (supported: ${rr.join(`, `)})`);let m=()=>{if(d?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}};m();let g=ct(p),_=u(JSON.stringify({environment:g.environment,parts:g.parts}),`ws-geom`),b=bn[p.environment]?.ambientPressurePa??101325,x=Array.isArray(i)?Be(i[0]):null,S=Array.isArray(i)?Be(i[1]):null,C=x===null?n===`temperatureK`?300:0:x,w=S===null?n===`temperatureK`?900:12:S,ee=Math.min(C,w),T=Math.max(ee+.001,Math.max(C,w)),E=Math.max(3,Math.min(9,Math.trunc(Number(a)||5)));async function te(t,r){return m(),Fr(e,g,{axisName:n,xVal:t,stepsPerSample:o,dtFrame:s,probeTag:r,signal:d})}let D=[];for(let e=0;e<E;e+=1){let t=Math.PI*(1-e/Math.max(1,E-1));D.push(.5*(ee+T)+.5*(T-ee)*Math.cos(t))}let O=[ee+.31*(T-ee),ee+.69*(T-ee)],k=[],A=[],ne=null;if(typeof f==`function`){let e=[...D.map((e,t)=>({kind:`eshkol-distill-sample`,payload:{strippedAssembly:g,axisName:n,xVal:e,stepsPerSample:o,dtFrame:s,probeTag:`train-${t}`},_isHoldout:!1,_x:e})),...O.map((e,t)=>({kind:`eshkol-distill-sample`,payload:{strippedAssembly:g,axisName:n,xVal:e,stepsPerSample:o,dtFrame:s,probeTag:`holdout-${t}`},_isHoldout:!0,_x:e}))],t=await f(e,async e=>te(e.payload.xVal,e.payload.probeTag));m();let r=Array.isArray(t?.results)?t.results:[];for(let t=0;t<e.length;t+=1){let n={x:e[t]._x,tel:r[t]?.result||null};e[t]._isHoldout?A.push(n):k.push(n)}ne=Object.freeze({usedPool:!0,remoteCount:Number(t?.remoteCount)||0,localCount:Number(t?.localCount)||0,workerIds:Object.freeze([...new Set(r.map(e=>e?.workerId).filter(Boolean))])})}else{for(let e=0;e<D.length;e+=1)k.push({x:D[e],tel:await te(D[e],`train-${e}`)});for(let e=0;e<O.length;e+=1)A.push({x:O[e],tel:await te(O[e],`holdout-${e}`)})}let j=l,M=`W`;if(j===`auto`){let e=Math.max(...k.map(e=>e.tel?.nucFissionPowerW||0)),t=Math.min(...k.map(e=>e.tel?.nucFissionPowerW||0)),n=Math.max(...k.map(e=>e.tel?.fusionPowerW||0)),r=Math.min(...k.map(e=>e.tel?.fusionPowerW||0)),i=Math.max(...k.map(e=>e.tel?.emLorentzTorqueNm||0)),a=Math.max(...k.map(e=>(e.tel?.fvmPeakPressurePa||0)-b));e>10&&t>1?(j=`nucFissionPowerW`,M=`W`):n>10&&r>1?(j=`fusionPowerW`,M=`W`):i>1e-4?(j=`emLorentzTorqueNm`,M=`N*m`):a>1e3?(j=`fvmPeakPressurePa`,M=`Pa`):(j=`totalKeJ`,M=`J`)}else M=j.endsWith(`Pa`)?`Pa`:j.endsWith(`Nm`)?`N*m`:j.endsWith(`J`)?`J`:`W`;let re=(e,t)=>e.map((e,n)=>{let r=e?.tel?.[j];if(typeof r!=`number`||!Number.isFinite(r))throw RangeError(`Non-finite GPU probe telemetry "${j}" at ${t} sample ${n}: ${r}`);return r}),ie=re(k,`train`),ae=re(A,`holdout`),oe=`workshop-distilled:${_}:${j}`,se=[...D.map((e,t)=>({x:e,y:ie[t]})),...O.map((e,t)=>({x:e,y:ae[t]}))],ce=Nr(se.map(e=>({state:n===`temperatureK`?{T:e.x}:{vRel:[0,0,e.x]},target:e.y})),{lawId:oe,order:Math.min(3,Math.max(1,E-2)),maxRelError:.25,outputUnit:M,observable:j}),le=y({id:oe,version:`2.0.0`,inputs:[{name:n,unit:r}],output:{name:j,unit:M},parameters:{geometryFingerprint:_,stepsPerSample:o},envelope:{phase:`emergent-multiphysics`,ranges:{[n]:[ee,T]},...n===`temperatureK`?{temperatureRangeK:[ee,T]}:{}},fallbackPolicy:v.STRICT,sourceMethod:`gpu-first-principles-se3-taylor-distillation`,eshkolBody:ce.eshkolSource,evaluate(e){return Pr(D,ie,Number(e[n]))}}),ue=Math.max(2,Math.min(E-1,Math.trunc(Number(c)||E-1))),de=h(le,{representation:`chebyshev`,box:[[ee,T]],degrees:[ue],relativeTolerance:.25,heldOutPerAxis:4}),fe=0,pe=1e-6;for(let e of se){let t=de.evaluateHost([e.x]),n=t?.ok?Number(t.value):NaN,r=Number.isFinite(n)?Math.abs(n-e.y):1/0;r>fe&&(fe=r),Math.abs(e.y)>pe&&(pe=Math.abs(e.y))}let me=fe/pe,he=ur(fe*1.15+ur(pe*1e-13));return Object.freeze({schema:tr,lawId:oe,sourceHash:de.sourceHash,domainHash:de.domainHash,invalidationKey:de.invalidationKey,geometryFingerprint:_,axisName:n,axisUnit:r,observable:j,outputUnit:M,validityBox:Object.freeze([ee,T]),degree:ue,observedSamples:Object.freeze(D.map((e,t)=>Object.freeze({x:e,y:ie[t]}))),heldOutSamples:Object.freeze(O.map((e,t)=>Object.freeze({x:e,y:ae[t]}))),coefficients:Object.freeze(Array.from(de.responseFunction.coefficients||[])),packedGpuTable:Object.freeze(Array.from(de.packed?.data||[])),taylorRemainder:Object.freeze([-he,he]),se3Surrogate:ce,eshkolSource:ce.eshkolSource,maxAbsError:fe,maxRelError:me,certifiedWithinTolerance:Number.isFinite(me)&&me<=.25,fallbackPolicy:v.STRICT,scientificValidation:!1,...ne?{peerComputePool:ne}:{},distilledAtIso:new Date().toISOString()})}var Lr=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Rr=`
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
`,zr=`
${E}
${Rr}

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
`,Br=`
${E}
${Rr}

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
`,Vr=`
${E}
${Rr}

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
`,Hr=`
${E}
${Rr}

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
`,Ur=`
${E}
${Rr}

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
`,Wr=`
${E}
${Rr}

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
`,Gr=`
${E}
${Rr}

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
`,Kr=`
${E}
${Rr}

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
`,qr=`
${E}
${Rr}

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
`,Jr=`
${E}
${Rr}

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
`;function Yr(e,t){let n=e.createBuffer({label:`ws-invol-uniforms`,size:256*8,usage:Lr.UNIFORM|Lr.COPY_DST}),r=new Float32Array(52),i=p(),a=e.createBuffer({label:`ws-invol-pbr-lut`,size:i.byteLength,usage:Lr.STORAGE|Lr.COPY_DST});e.queue.writeBuffer(a,0,i);let o={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},s={color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},c={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},l={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},u={format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`},d=(n,r,i,a,{blend:o=null,depth:s=l,cullMode:c=`none`,buffers:u=[]}={})=>{let d=e.createShaderModule({label:n,code:r});return e.createRenderPipeline({label:n,layout:`auto`,vertex:{module:d,entryPoint:i,buffers:u},fragment:{module:d,entryPoint:a,targets:[{format:t,...o?{blend:o}:{}}]},primitive:{topology:`triangle-list`,cullMode:c},depthStencil:s})},f=d(`ws-iv-vol`,zr,`vs_iv_vol`,`fs_iv_vol`,{blend:o,depth:u,cullMode:`front`}),m=d(`ws-iv-pts`,Br,`vs_iv_pts`,`fs_iv_pts`,{blend:s,depth:u}),h=d(`ws-iv-pts-light`,Br,`vs_iv_pts`,`fs_iv_pts`,{blend:o,depth:u}),g=d(`ws-iv-org-atom`,Vr,`vs_iv_org_atom`,`fs_iv_org_atom`,{depth:l}),_=d(`ws-iv-org-bond`,Hr,`vs_iv_org_bond`,`fs_iv_org_bond`,{blend:c,depth:l}),v=d(`ws-iv-md-atom`,Ur,`vs_iv_md`,`fs_iv_md`,{depth:l}),y=d(`ws-iv-spin`,Wr,`vs_iv_spin`,`fs_iv_spin`,{depth:l}),b=d(`ws-iv-bio-bead`,Gr,`vs_iv_bio_bead`,`fs_iv_bio_bead`,{depth:l}),x=d(`ws-iv-bio-link`,Kr,`vs_iv_bio_link`,`fs_iv_bio_link`,{depth:l}),S=d(`ws-iv-field`,qr,`vs_iv_field`,`fs_iv_field`,{depth:l}),C=[{arrayStride:48,attributes:[{shaderLocation:0,offset:0,format:`float32x4`},{shaderLocation:1,offset:16,format:`float32x4`},{shaderLocation:2,offset:32,format:`float32x4`}]}],w=d(`ws-iv-spec-solid`,Jr,`vs_iv_spec`,`fs_iv_spec_solid`,{depth:l,buffers:C}),ee=d(`ws-iv-spec-glass`,Jr,`vs_iv_spec`,`fs_iv_spec_glass`,{blend:c,depth:u,buffers:C});function T(t,{vp:i,eye:a,right:o,up:s,timeSec:c,xform:l,mode:u=0,aux0:d=0,p0:f=[0,0,0,1],p1:p=[0,0,0,1],tintA:m=[.22,.85,.62,0],tintB:h=[.92,.68,.24,0]}){return r.set(i,0),r[16]=a[0],r[17]=a[1],r[18]=a[2],r[19]=u,r[20]=o[0],r[21]=o[1],r[22]=o[2],r[23]=d,r[24]=s[0],r[25]=s[1],r[26]=s[2],r[27]=c,r[28]=l[0],r[29]=l[1],r[30]=l[2],r[31]=l[3],r[32]=f[0],r[33]=f[1],r[34]=f[2],r[35]=f[3],r[36]=p[0],r[37]=p[1],r[38]=p[2],r[39]=p[3],r[40]=m[0],r[41]=m[1],r[42]=m[2],r[43]=m[3],r[44]=h[0],r[45]=h[1],r[46]=h[2],r[47]=h[3],e.queue.writeBuffer(n,t*256,r),{buffer:n,offset:t*256,size:208}}let E=!1;function te(t,n,{vp:r,eye:i,right:o,up:s,renderOrigin:c,renderScale:l,timeSec:u=0,lightTheme:d=!1}={}){if(E||!n)return;let p=1/Math.max(1e-30,Number(l)||1),C=Array.isArray(n.centerWorldM)?n.centerWorldM:[0,0,0],te=Number.isFinite(n.scaleToWorldM)&&n.scaleToWorldM>0?n.scaleToWorldM:1,D=[(C[0]-(c?.[0]||0))*p,(C[1]-(c?.[1]||0))*p,(C[2]-(c?.[2]||0))*p,te*p];if(!Number.isFinite(D[3])||D[3]<=1e-7||D[3]>=1e7)return;let O=+!!d,k=0;if(n.spatialField?.fieldBuffer){let a=n.spatialField,c=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[a.fieldMode??0,a.fieldW??128,a.fieldH??128,1],p1:[0,O,0,1],tintA:a.orgTintA||[.22,.85,.62,0],tintB:a.orgTintB||[.92,.68,.24,0]}),l=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.fieldBuffer}}]});t.setPipeline(S),t.setBindGroup(0,l),t.draw(9216*6)}if(n.organicMol?.atomsBuffer&&n.organicMol.atomCount>0){let c=n.organicMol,l=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,mode:c.repStyle??0,aux0:c.espBlend??0,p0:[0,c.atomCount,c.piPointSize??.17,c.sphereScale??1],p1:[0,O,0,1],tintA:[.12,.84,1,0],tintB:[1,.24,.68,0]});if(c.bondsBuffer&&c.bondCount>0){let n=e.createBindGroup({layout:_.getBindGroupLayout(0),entries:[{binding:0,resource:l},{binding:1,resource:{buffer:c.atomsBuffer}},{binding:2,resource:{buffer:c.bondsBuffer}}]});t.setPipeline(_),t.setBindGroup(0,n),t.draw(6,c.bondCount)}let f=e.createBindGroup({layout:g.getBindGroupLayout(0),entries:[{binding:0,resource:l},{binding:1,resource:{buffer:c.atomsBuffer}},{binding:2,resource:{buffer:a}}]});if(t.setPipeline(g),t.setBindGroup(0,f),t.draw(6,c.atomCount),c.piCloudBuffer&&c.piCloudCount>0&&c.showPiMo!==!1){let n=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[0,c.piCloudCount,c.piPointSize??.18,.16],p1:[0,O,0,1],tintA:[.12,.84,1,0],tintB:[1,.24,.68,0]}),a=d?h:m,l=e.createBindGroup({layout:a.getBindGroupLayout(0),entries:[{binding:0,resource:n},{binding:1,resource:{buffer:c.piCloudBuffer}}]});t.setPipeline(a),t.setBindGroup(0,l),t.draw(6,c.piCloudCount)}}if(n.mdAtoms?.positionsBuffer&&n.mdAtoms?.velocitiesBuffer&&n.mdAtoms.atomCount>0){let c=n.mdAtoms,l=c.boxLengthsA||[10,10,10],d=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[c.atomicZ??26,c.radiusLocal??.95,0,1],p1:[c.colorMode??0,O,c.tempScaleK??600,1],tintA:[l[0]*.5,l[1]*.5,l[2]*.5,0],tintB:[l[0],l[1],l[2],0]}),f=e.createBindGroup({layout:v.getBindGroupLayout(0),entries:[{binding:0,resource:d},{binding:1,resource:{buffer:c.positionsBuffer}},{binding:2,resource:{buffer:c.velocitiesBuffer}},{binding:3,resource:{buffer:a}}]});t.setPipeline(v),t.setBindGroup(0,f),t.draw(6,c.atomCount)}if(n.spinLattice?.spinsBuffer&&Array.isArray(n.spinLattice.dims)){let a=n.spinLattice,[c,l,d]=a.dims,f=c*l*d;if(f>0){let n=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[c,l,d,a.spacingLocal??.35],p1:[0,O,0,1]}),p=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:n},{binding:1,resource:{buffer:a.spinsBuffer}}]});t.setPipeline(y),t.setBindGroup(0,p),t.draw(6,f)}}if(n.bioEntities){let a=n.bioEntities,c=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[0,a.beadCount??0,Number.isFinite(a.clipZ)?a.clipZ:999,a.sphereScale??1],p1:[a.linkMode??0,O,0,1],tintA:a.orgTintA||[.22,.85,.62,0],tintB:a.orgTintB||[.92,.68,.24,1.15]});if(a.solidMeshBuffer&&a.solidMeshVertCount>0){let n=e.createBindGroup({layout:w.getBindGroupLayout(0),entries:[{binding:0,resource:c}]});t.setPipeline(w),t.setBindGroup(0,n),t.setVertexBuffer(0,a.solidMeshBuffer),t.draw(a.solidMeshVertCount)}if(a.beadsBuffer&&a.beadCount>0){if(a.linkCount>0&&a.linkMode>0){let n=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.beadsBuffer}}]});t.setPipeline(x),t.setBindGroup(0,n),t.draw(6,a.linkCount)}let n=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.beadsBuffer}}]});t.setPipeline(b),t.setBindGroup(0,n),t.draw(6,a.beadCount)}if(a.glassMeshBuffer&&a.glassMeshVertCount>0){let n=e.createBindGroup({layout:ee.getBindGroupLayout(0),entries:[{binding:0,resource:c}]});t.setPipeline(ee),t.setBindGroup(0,n),t.setVertexBuffer(0,a.glassMeshBuffer),t.draw(a.glassMeshVertCount)}}if(n.volume3d?.buffer&&n.volume3d.dim>0){let a=n.volume3d,c=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[a.dim,a.boxHalfLocal??1,0,1],p1:[0,O,0,a.densityScale??2.2]}),l=e.createBindGroup({layout:f.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.buffer}}]});t.setPipeline(f),t.setBindGroup(0,l),t.draw(36)}if(n.pointCloud?.buffer&&n.pointCloud.count>0){let a=n.pointCloud,c=T(k++,{vp:r,eye:i,right:o,up:s,timeSec:u,xform:D,p0:[0,a.count,a.pointSizeLocal??.022,a.opacity??.24],p1:[0,O,0,1],tintA:a.colorA||[.35,.88,1,1],tintB:a.colorB||[.68,.36,1,1]}),l=d?h:m,f=e.createBindGroup({layout:l.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:{buffer:a.buffer}}]});t.setPipeline(l),t.setBindGroup(0,f),t.draw(6,a.count)}}function D(){if(!E){E=!0;try{n.destroy()}catch{}try{a.destroy()}catch{}}}return Object.freeze({drawInPass:te,dispose:D})}var Xr=`ulg.workshop.webgpu-renderer.v1`;function Zr(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Qr(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function $r(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function ei(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,ee=u*g-f*m,T=u*_-p*m,E=d*g-f*h,te=d*_-p*h,D=f*_-p*g,O=v*D-y*te+b*E+x*T-S*ee+C*w;return!Number.isFinite(O)||Math.abs(O)<1e-12?t:(O=1/O,t[0]=(s*D-c*te+l*E)*O,t[1]=(i*te-r*D-a*E)*O,t[2]=(h*C-g*S+_*x)*O,t[3]=(f*S-d*C-p*x)*O,t[4]=(c*T-o*D-l*ee)*O,t[5]=(n*D-i*T+a*ee)*O,t[6]=(g*b-m*C-_*y)*O,t[7]=(u*C-f*b+p*y)*O,t[8]=(o*te-s*T+l*w)*O,t[9]=(r*T-n*te-a*w)*O,t[10]=(m*S-h*b+_*v)*O,t[11]=(d*b-u*S-p*v)*O,t[12]=(s*ee-o*E-c*w)*O,t[13]=(n*E-r*ee+i*w)*O,t[14]=(h*y-m*x-g*v)*O,t[15]=(u*x-d*y+f*v)*O,t)}function ti(e){let t=Math.max(1e-16,Number.isFinite(e?.distance)?e.distance:2.65),n=Number.isFinite(e?.target?.[0])?e.target[0]:0,r=Number.isFinite(e?.target?.[1])?e.target[1]:.55,i=Number.isFinite(e?.target?.[2])?e.target[2]:0;return t>=.25&&t<=250&&Math.max(Math.abs(n),Math.abs(r),Math.abs(i))<=250?{isFloatingOrigin:!1,renderOrigin:[0,0,0],renderScale:1,distSi:t,targetSi:[n,r,i]}:{isFloatingOrigin:!0,renderOrigin:[n,r,i],renderScale:2**Math.max(-64,Math.min(96,Math.round(Math.log2(t)))),distSi:t,targetSi:[n,r,i]}}function ni(e,t){let n=Math.max(-1.52,Math.min(1.52,Number.isFinite(e?.pitch)?e.pitch:.42)),r=Number.isFinite(e?.yaw)?e.yaw:.62,{isFloatingOrigin:i,renderOrigin:a,renderScale:o,distSi:s,targetSi:c}=ti(e),l=Number.isFinite(t)&&t>.05?t:1,u=Math.cos(r),d=Math.sin(r),f=Math.cos(n),p=Math.sin(n),m=[c[0]+s*f*d,c[1]+s*p,c[2]+s*f*u],h=s/o,g=i?0:c[0],_=i?0:c[1],v=i?0:c[2],y=[g+h*f*d,_+h*p,v+h*f*u],b=Zr([g-y[0],_-y[1],v-y[2]]),x=Qr(b,[0,1,0]),S=Math.hypot(x[0],x[1],x[2])>1e-5?Zr(x):Zr([u,0,-d]),C=Qr(S,b),w=new Float32Array([S[0],C[0],-b[0],0,S[1],C[1],-b[1],0,S[2],C[2],-b[2],0,-$r(S,y),-$r(C,y),$r(b,y),1]),ee=Math.max(1e-4,h*.0025),T=Math.max(400,i?h*4e3:Math.max(6e3,h*4e3)),E=1/Math.tan(.72*.5),te=1/(ee-T),D=new Float32Array([E/Math.max(.2,l),0,0,0,0,E,0,0,0,0,T*te,-1,0,0,ee*T*te,0]),O=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)O[e*4+t]=D[0+t]*w[e*4+0]+D[4+t]*w[e*4+1]+D[8+t]*w[e*4+2]+D[12+t]*w[e*4+3];return{eye:y,eyeSi:m,vp:O,invVp:ei(O),right:S,up:C,forward:b,renderOrigin:a,renderScale:o,isFloatingOrigin:i}}function ri(e,t,n,r){let{eyeSi:i,invVp:a}=ni(e,t),o=e=>{let t=a[0]*n+a[4]*r+a[8]*e+a[12],i=a[1]*n+a[5]*r+a[9]*e+a[13],o=a[2]*n+a[6]*r+a[10]*e+a[14],s=a[3]*n+a[7]*r+a[11]*e+a[15]||1;return[t/s,i/s,o/s]},s=o(0),c=o(1);return{origin:i,dir:Zr([c[0]-s[0],c[1]-s[1],c[2]-s[2]])}}function ii(e,t,n,r,i,a=null){if(!e||!Array.isArray(e.pos)||!Array.isArray(e.scale))return null;let{vp:o,renderOrigin:s,renderScale:c}=a||ni(t,n),l=1/c,u=(e.pos[0]-s[0])*l,d=(e.pos[1]-s[1])*l,f=(e.pos[2]-s[2])*l,p=Rt(e.rotDeg),m=Math.abs(e.scale[0]||0)*l,h=Math.abs(e.scale[1]||0)*l,g=Math.abs(e.scale[2]||0)*l,_=(e,t,n)=>{let a=o[0]*e+o[4]*t+o[8]*n+o[12],s=o[1]*e+o[5]*t+o[9]*n+o[13],c=o[2]*e+o[6]*t+o[10]*n+o[14],l=o[3]*e+o[7]*t+o[11]*n+o[15];if(!(l>1e-7)||c<-l||c>l*1.0001)return null;let u=a/l,d=s/l;return[(u*.5+.5)*r,(.5-d*.5)*i]},v=1/0,y=1/0,b=-1/0,x=-1/0,S=0,C=_(u,d,f);C&&(v=b=C[0],y=x=C[1],S+=1);for(let e of[-1,1])for(let t of[-1,1])for(let n of[-1,1]){let r=R(p,[e*m,t*h,n*g]),i=_(u+r[0],d+r[1],f+r[2]);i&&(i[0]<v&&(v=i[0]),i[0]>b&&(b=i[0]),i[1]<y&&(y=i[1]),i[1]>x&&(x=i[1]),S+=1)}return S===0?null:{minX:v,minY:y,maxX:b,maxY:x,centerX:C?C[0]:.5*(v+b),centerY:C?C[1]:.5*(y+x),inFront:!0}}function ai(e){let t=e instanceof Uint16Array?e:new Uint16Array(e);if(t.length%2!=0){let e=new Uint16Array(t.length+1);return e.set(t),e[t.length]=t[t.length-1]||0,{indices:e,drawCount:t.length}}return{indices:t,drawCount:t.length}}function oi(){let e=[-1,-1,1,0,0,1,0,0,1,-1,1,0,0,1,0,0,1,1,1,0,0,1,0,0,-1,1,1,0,0,1,0,0,1,-1,-1,0,0,-1,0,0,-1,-1,-1,0,0,-1,0,0,-1,1,-1,0,0,-1,0,0,1,1,-1,0,0,-1,0,0,-1,1,1,0,1,0,0,0,1,1,1,0,1,0,0,0,1,1,-1,0,1,0,0,0,-1,1,-1,0,1,0,0,0,-1,-1,-1,0,-1,0,0,0,1,-1,-1,0,-1,0,0,0,1,-1,1,0,-1,0,0,0,-1,-1,1,0,-1,0,0,0,1,-1,1,1,0,0,0,0,1,-1,-1,1,0,0,0,0,1,1,-1,1,0,0,0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0,0,0,-1,-1,1,-1,0,0,0,0,-1,1,1,-1,0,0,0,0,-1,1,-1,-1,0,0,0,0],t=ai([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23]);return{vertices:new Float32Array(e),indices:t.indices,drawCount:t.drawCount}}function si(e=24){let t=[],n=[];t.push(0,1,0,0,1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/8;t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let a=ai(n);return{vertices:new Float32Array(t),indices:a.indices,drawCount:a.drawCount}}function ci(e=20,t=14){let n=[],r=[];for(let r=0;r<=t;r+=1){let i=r/t*Math.PI;for(let t=0;t<=e;t+=1){let r=t/e*Math.PI*2,a=-Math.sin(i)*Math.cos(r),o=Math.cos(i),s=Math.sin(i)*Math.sin(r);n.push(a,o,s,a,o,s,0,0)}}let i=e+1;for(let n=0;n<t;n+=1)for(let a=0;a<e;a+=1){let e=n*i+a,o=e+1,s=e+i,c=s+1;n!==0&&r.push(e,c,o),n!==t-1&&r.push(e,s,c)}let a=ai(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function li(e=28){let t=[],n=[];for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=0+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let r=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,-i,0,-a,1,0,i,-1,a,-i,0,-a,1,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+3,e+1,e,e+2,e+3)}let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,0,1,0,0,0,i,1,a,0,1,0,1,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+2,e+3,e,e+3,e+1)}let a=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,-1,a,0,-1,0,0,0,i,-1,a,0,-1,0,1,0)}for(let t=0;t<e;t+=1){let e=a+t*2;n.push(e,e+3,e+2,e,e+1,e+3)}let o=ai(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function ui(e=24){let t=[],n=[];t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,(t+1)%e+1,t+1);let r=t.length/8,i=1/Math.sqrt(5),a=2/Math.sqrt(5);for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,o=Math.sin(r),s=Math.cos(r);t.push(0,1,0,o*a,i,s*a,0,0,o,-1,s,o*a,i,s*a,0,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+1,e+3)}let o=ai(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function di(e=28,t=16){let n=[],r=[];for(let r=0;r<=e;r+=1){let i=r/e*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let e=0;e<=t;e+=1){let r=e/t*Math.PI*2,i=Math.cos(r),s=Math.sin(r);n.push(a,0,o,i*a,s,i*o,0,0)}}let i=t+1;for(let n=0;n<e;n+=1)for(let e=0;e<t;e+=1){let t=n*i+e,a=t+1,o=t+i,s=o+1;r.push(t,o,a,a,o,s)}let a=ai(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function fi(e=12){let t=Cn(e,1),n=t.length,r=[],i=[];r.push(0,1,0,0,1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],1,t[e][1],0,1,0,0,0);for(let e=0;e<n;e+=1)i.push(0,e+1,(e+1)%n+1);let a=r.length/8;r.push(0,-1,0,0,-1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],-1,t[e][1],0,-1,0,0,0);for(let e=0;e<n;e+=1)i.push(a,a+(e+1)%n+1,a+e+1);for(let e=0;e<n;e+=1){let a=t[e][0],o=t[e][1],s=t[(e+1)%n][0],c=t[(e+1)%n][1],l=s-a,[u,d,f]=Zr([-(c-o),0,l]),p=r.length/8;r.push(a,1,o,u,d,f,0,0),r.push(a,-1,o,u,d,f,0,0),r.push(s,-1,c,u,d,f,0,0),r.push(s,1,c,u,d,f,0,0),i.push(p,p+1,p+2,p,p+2,p+3)}let o=ai(i);return{vertices:new Float32Array(r),indices:o.indices,drawCount:o.drawCount}}function pi(){return oi()}function mi(){let e=[],t=[],n=(t,n,r,i,a,o,s,c)=>{let l=e.length/8;return e.push(t,n,r,i,a,o,s,c),l},r=(r,i,a,o)=>{let s=.015,c=.315,l=.46,u=.044,d=(e,t,n,r)=>[i[0]*e+(a[0]*n+o[0]*r)*t,i[1]*e+(a[1]*n+o[1]*r)*t,i[2]*e+(a[2]*n+o[2]*r)*t],f=e.length/8;for(let e=0;e<=12;e+=1){let t=e/12*Math.PI*2,i=Math.cos(t),c=Math.sin(t),l=[a[0]*i+o[0]*c,a[1]*i+o[1]*c,a[2]*i+o[2]*c],u=d(.028,s,i,c),f=d(.33,s,i,c);n(u[0],u[1],u[2],l[0],l[1],l[2],r,0),n(f[0],f[1],f[2],l[0],l[1],l[2],r,0)}for(let e=0;e<12;e+=1){let n=f+e*2;t.push(n,n+2,n+3,n,n+3,n+1)}let p=l-c,m=1/Math.hypot(p,u),h=[i[0]*l,i[1]*l,i[2]*l];for(let e=0;e<12;e+=1){let s=e/12*Math.PI*2,l=(e+1)/12*Math.PI*2,f=.5*(s+l),g=Math.cos(s),_=Math.sin(s),v=Math.cos(l),y=Math.sin(l),b=Math.cos(f),x=Math.sin(f),S=d(c,u,g,_),C=d(c,u,v,y),w=[((a[0]*g+o[0]*_)*p+i[0]*u)*m,((a[1]*g+o[1]*_)*p+i[1]*u)*m,((a[2]*g+o[2]*_)*p+i[2]*u)*m],ee=[((a[0]*v+o[0]*y)*p+i[0]*u)*m,((a[1]*v+o[1]*y)*p+i[1]*u)*m,((a[2]*v+o[2]*y)*p+i[2]*u)*m],T=[((a[0]*b+o[0]*x)*p+i[0]*u)*m,((a[1]*b+o[1]*x)*p+i[1]*u)*m,((a[2]*b+o[2]*x)*p+i[2]*u)*m],E=n(S[0],S[1],S[2],w[0],w[1],w[2],r,1),te=n(C[0],C[1],C[2],ee[0],ee[1],ee[2],r,1),D=n(h[0],h[1],h[2],T[0],T[1],T[2],r,1);t.push(E,te,D)}let g=n(i[0]*c,i[1]*c,i[2]*c,-i[0],-i[1],-i[2],r,1),_=e.length/8;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=d(c,u,Math.cos(t),Math.sin(t));n(a[0],a[1],a[2],-i[0],-i[1],-i[2],r,1)}for(let e=0;e<12;e+=1)t.push(g,_+(e+1)%12,_+e)};r(0,[1,0,0],[0,1,0],[0,0,1]),r(1,[0,1,0],[0,0,1],[1,0,0]),r(2,[0,0,1],[1,0,0],[0,1,0]);let i=.03,a=oi(),o=e.length/8;for(let t=0;t<a.vertices.length;t+=8)e.push(a.vertices[t]*i,a.vertices[t+1]*i,a.vertices[t+2]*i,a.vertices[t+3],a.vertices[t+4],a.vertices[t+5],3,0);for(let e=0;e<a.drawCount;e+=1)t.push(o+a.indices[e]);let s=ai(t);return{vertices:new Float32Array(e),indices:s.indices,drawCount:s.drawCount}}function hi(){let e=[],t=[],n=n=>{let r=.013,i=e.length/8;for(let t=0;t<=24;t+=1){let i=t/24*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let t=0;t<=8;t+=1){let i=t/8*Math.PI*2,s=Math.cos(i),c=Math.sin(i),l=.23+r*s,u=l*a,d=r*c,f=l*o,p=s*a,m=c,h=s*o;n?e.push(u,d,f,p,m,h,0,0):e.push(u,f,d,p,h,m,0,0)}}for(let e=0;e<24;e+=1)for(let n=0;n<8;n+=1){let r=i+e*9+n,a=r+9;t.push(r,a,a+1,r,a+1,r+1)}};n(!0),n(!1);let r=ci(12,8),i=e.length/8,a=.052;for(let t=0;t<r.vertices.length;t+=8)e.push(r.vertices[t]*a,r.vertices[t+1]*a,r.vertices[t+2]*a,r.vertices[t+3],r.vertices[t+4],r.vertices[t+5],1,0);for(let e=0;e<r.drawCount;e+=1)t.push(i+r.indices[e]);let o=ai(t);return{vertices:new Float32Array(e),indices:o.indices,drawCount:o.drawCount}}var gi=368,_i=de(`fr.em_sensor`),vi=`
struct FrameUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  eye_time: vec4<f32>,         // xyz = eye (render-chart), w = sim_time
  light_dir: vec4<f32>,        // xyz = sun dir, w = light_theme (0 dark, 1 paper light)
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
};
`,yi=`
${vi}
${re}
${E}
${_i}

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

  var col = direct1 + direct2 + env + thermal_em;
  if (is_trans_diel && fr.em_sensor.z < 0.5) {
    // Physical Fresnel glazing + subtle internal scatter glow on translucent cryogenic/glass solids
    let fres_d = pow(max(0.0, 1.0 - ndv_surf), 2.8);
    let core_tint = albedo_m * vec3<f32>(0.38, 0.72, 1.12);
    col = col + core_tint * (0.08 + 0.58 * fres_d);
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
    col = col * mix(1.0, lam_n, select(0.45, 0.20, is_xray_band));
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
`,bi=`
${vi}
${E}
${_i}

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
  let is_light = fr.light_dir.w > 0.5;
  let rd = normalize(bg_unproj(in.ndc, 1.0) - bg_unproj(in.ndc, 0.0));
  let t = clamp(rd.y * 0.95 + 0.45, 0.0, 1.0);
  let bot = select(vec3<f32>(0.035, 0.045, 0.065), vec3<f32>(0.86, 0.84, 0.80), is_light);
  let top = select(vec3<f32>(0.085, 0.12, 0.19), vec3<f32>(0.96, 0.95, 0.92), is_light);
  var sky = mix(bot, top, t);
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

  let base_lin = select(vec3<f32>(0.008, 0.011, 0.017), vec3<f32>(0.68, 0.66, 0.60), is_light);
  let minor_lin = select(vec3<f32>(0.022, 0.036, 0.058), vec3<f32>(0.48, 0.47, 0.42), is_light);
  let major_lin = select(vec3<f32>(0.065, 0.13, 0.24), vec3<f32>(0.22, 0.27, 0.34), is_light);
  var col_lin = mix(base_lin, minor_lin, line_min * 0.48 * fade);
  col_lin = mix(col_lin, major_lin, line_maj * 0.78 * fade);
  let ax_w0 = g_maj_step * 0.008;
  let ax_w1 = g_maj_step * 0.025;
  let ax_x = 1.0 - smoothstep(ax_w0, ax_w1, abs(p.y - fr.grid_origin.w));
  let ax_z = 1.0 - smoothstep(ax_w0, ax_w1, abs(p.x - fr.grid_origin.z));
  col_lin = mix(col_lin, vec3<f32>(0.45, 0.06, 0.06), ax_x * 0.45 * fade);
  col_lin = mix(col_lin, vec3<f32>(0.06, 0.18, 0.52), ax_z * 0.45 * fade);
  if (fr.em_sensor.z > 0.5) {
    // 300 K laboratory bench baseline under active EM passband: dim dark-indigo/cool baseline so heated parts pop!
    let l_mid_f = 0.5 * (fr.em_sensor.x + fr.em_sensor.y);
    let is_ir_f = l_mid_f > -6.0 && l_mid_f < -3.6;
    let floor_base_scale = select(0.08, 0.035, is_ir_f);
    let floor_em = em_sensor_map_rgb(col_lin * 0.15, 300.0, 0.0, 0.0, 0.0, 0.0) * floor_base_scale;
    let grid_hint = vec3<f32>(0.025, 0.055, 0.095) * ((line_min * 0.25 + line_maj * 0.65) * fade);
    col_lin = floor_em + grid_hint;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col_lin)), 1.0);
}
`,xi=`
${vi}
${E}
${_i}
${k}
${O}
${te}
${_e}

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
    let wall_atten = select(1.0, 0.55, behind_wall);
    let t_amb_v = max(200.0, ss_tree.ambient.y);
    let vol_scale_v = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 1.0) * 0.12);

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
          sigma_v += jf_v * 0.42 * em_vol_scale_v;
        }
        if (b_mag > 0.015) {
          let bf_v = clamp(b_mag * 0.82, 0.0, 1.35);
          rad_v += bf_v;
          sigma_v += bf_v * 0.28 * em_vol_scale_v;
        }
      }
      // 2. Live 3D Fluid Temperature (even invisible warm air/steam plumes > T_amb + 14 K glow in Thermal/JWST IR!)
      if ((mode == 0u || mode == 2u) && w_fl > 0.08) {
        let dt_fl = max(0.0, t_fl - t_amb_v);
        if (dt_fl > 14.0) {
          t_emit_v = max(t_emit_v, t_fl);
          let hot_w = clamp(dt_fl / 240.0, 0.06, 1.85);
          sigma_v += hot_w * 0.55 * w_fl * vol_scale_v;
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
            * select(1.0, 0.03, is_xray_band_v);
          let aer_n_v = smoothstep(0.0006, 0.006, rho_aer);
          let s_sm_v = clamp(aer_n_v * 0.48 + rho_aer * 16.0, 0.0, 2.6) * w_fl * vol_scale_v * mie_vis_atten;
          t_emit_v = max(t_emit_v, max(t_amb_v, t_fl));
          vis_v += vec3<f32>(0.55, 0.52, 0.48) * mie_vis_atten;
          sigma_v += s_sm_v;
        }
        // Compressible blast shockwave front compression heating & synchrotron ionization
        if (eos_mode == 0u && rho_h2o < 10.0 && p_fl > p_amb * 1.25) {
          let vol_scale_sh_v = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 1.0) * 1.80);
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
      gam_v += pf_v * 1.35;
      if (!behind_wall) { rad_v += pf_v * 0.65; }
      sigma_v += pf_v * 0.85 * wall_atten;
    }
    if (behind_wall && (mode == 0u || mode == 2u) && w_fl > 0.08 && t_fl > 8000.0) {
      let xhot = clamp((t_fl - 8000.0) / 18000.0, 0.0, 1.6);
      xr_v += xhot * 1.4;
      sigma_v += xhot * 0.45 * vol_scale_v * wall_atten;
    }
    if (mode == 0u || mode == 3u) {
      let phi_tot = phi1 + phi2;
      let in_water_v = (eos_mode == 0u) && (w_fl > 0.05) && (rho_h2o >= 5.0);
      // Localize prompt Gamma & X-Ray emission tightly to the active high-flux core (water moderator / fuel core
      // phi > 4e15 or prompt open-air core phi > 1e18) with steep power-law HDR falloff so ambient room air stays crystal-clear!
      let phi_thresh = select(1.0e18, 4.0e15, in_water_v || behind_wall);
      if (phi_tot > phi_thresh) {
        let log_n = clamp(log(phi_tot / phi_thresh) / 9.5, 0.0, 1.0);
        let nf_g = pow(log_n, 2.2) * 1.95;
        gam_v += nf_g * 1.75;
        xr_v += nf_g * 1.20;
        if (!behind_wall) {
          if (in_water_v) {
            uv_v += nf_g * 1.45;
          } else if (phi_tot > 2.0e17) {
            uv_v += pow(clamp((phi_tot - 2.0e17) / 4.0e20, 0.0, 1.0), 0.55) * 1.8;
          }
        }
        sigma_v += nf_g * 0.62 * wall_atten;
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
    let eff_sigma = sigma_v * clamp(lum_v * 1.15, 0.04, 1.45);
    return VolSample(mapped_v * eff_sigma, eff_sigma);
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
  let vol_scale = 1.0 / (1.0 + dx_excess * 0.42);
  let vol_scale_sm = 1.0 / (1.0 + dx_excess * 0.55);
  let vol_scale_sh = 1.0 / (1.0 + dx_excess * 1.80);
  if ((mode == 0u || mode == 2u) && w_fl > 0.08) {
    if (t_fl > 680.0) {
      // Incandescent blackbody fireball / hot rising plasma torus
      let tf = clamp((t_fl - 650.0) / 2000.0, 0.0, 2.4);
      let s_fb = clamp(tf * 1.10, 0.04, 2.35) * w_fl * vol_scale;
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
    // Beer-Lambert sun self-shadowing (bright sunlit cream-white mushroom cap tops, sculpted 3D grey folds,
    // deep dark charcoal shadowed undersides & stem), and incandescent fireball core glow!
    if (rho_aer > 0.0006) {
      let aer_n = smoothstep(0.0006, 0.006, rho_aer);
      let s_sm = clamp(aer_n * sqrt(aer_n) * 0.36 + rho_aer * 14.0, 0.0, 2.6) * w_fl * vol_scale_sm;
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
            let ra_s = max(0.0, sfc.aux.y);
            let s_vol = 1.0 / (1.0 + max(0.0, sld.domain_max.w - 1.0) * 0.18);
            let ra_n = smoothstep(0.0006, 0.006, ra_s);
            tau_sun += (ra_n * sqrt(ra_n) * 0.62 + ra_s * 22.0) * s_vol * tap_ds[st];
          }
        }
      }
      let sun_trans = exp(-tau_sun);
      let stem_col = select(vec3<f32>(0.05, 0.05, 0.06), vec3<f32>(0.18, 0.17, 0.17), is_light_bg);
      let cap_col = select(vec3<f32>(0.96, 0.90, 0.82), vec3<f32>(0.84, 0.80, 0.74), is_light_bg);
      let lit_smoke = mix(stem_col, cap_col, clamp(0.05 + 0.95 * sun_trans, 0.0, 1.0));
      // Warm incandescent orange-gold inner glow when heated by the core fireball (440-4600 K) without bleaching to chalk!
      let ember_f = smoothstep(440.0, 2200.0, t_fl);
      let bb_ember = blackbody_plasma_lin(clamp(t_fl, 950.0, 4600.0)) * (1.15 + 0.90 * ember_f);
      let smoke_rad = mix(lit_smoke, bb_ember, ember_f * 0.92);
      emit += smoke_rad * s_sm;
      sigma_t += s_sm;
    }

    // Boiler H2O steam OR adiabatic Wilson condensation cloud in supersonic rarefaction behind shockwave!
    let is_wilson = (eos_mode == 0u) && (rho_h2o < 10.0) && (p_amb > 5.0e4) && (p_fl < p_amb * 0.82) && (t_fl < t_amb - 12.0);
    if (rho_h2o > 0.15 && z_fl > 0.08 && t_fl > 365.0) {
      let sf = clamp(z_fl * 0.75, 0.0, 0.85);
      let s_s = sf * 0.42 * w_fl * vol_scale;
      emit += vec3<f32>(0.74, 0.85, 0.96) * sf * s_s;
      sigma_t += s_s;
    } else if (is_wilson) {
      let wf = clamp((p_amb * 0.82 - p_fl) / (0.28 * p_amb), 0.0, 1.0);
      let s_w = wf * 0.42 * w_fl * vol_scale_sh;
      emit += vec3<f32>(0.90, 0.95, 1.00) * s_w;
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
        let norm_p = clamp((phi_air - 2.0e17) / 4.0e20, 0.0, 1.0);
        let nf_a = pow(norm_p, 0.55) * 1.9;
        let s_ca = nf_a * 0.24;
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

    if (lv + 1u < active_levels && d_edge < 2.0) {
      // Seamless 2-cell cross-fade into parent Schroeder level (ZERO visible level seams!)
      let parent_smp = schroeder_sample_level(p, lv + 1u, mode, behind_wall);
      let w_fine = smoothstep(0.0, 2.0, d_edge);
      smp.emit = mix(parent_smp.emit, smp.emit, w_fine);
      smp.sigma_t = mix(parent_smp.sigma_t, smp.sigma_t, w_fine);
    } else if (lv + 1u == active_levels) {
      // Gentle ellipsoidal + edge outer-shell fade so late-time multi-km clouds never clip into a sharp rectangular box!
      let c_out = 0.5 * (ld.domain_min.xyz + ld.domain_max.xyz);
      let h_out = max(vec3<f32>(1.0e-4), 0.5 * (ld.domain_max.xyz - ld.domain_min.xyz));
      let rel_xz = vec2<f32>((p.x - c_out.x) / h_out.x, (p.z - c_out.z) / h_out.z);
      let rel_y = max(0.0, (p.y - ld.domain_min.y) / max(1.0e-4, ld.domain_max.y - ld.domain_min.y));
      let r_ellip = length(vec3<f32>(rel_xz.x, max(0.0, rel_y - 0.15) * 1.15, rel_xz.y));
      let w_radial = select(1.0, 1.0 - smoothstep(0.68, 0.99, r_ellip), active_levels >= 2u);
      let w_edge = select(1.0, smoothstep(0.0, 1.8, d_edge), d_edge < 1.8);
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
`,Si=`
${vi}
${_i}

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
`,Ci=`
${vi}
${E}
${_i}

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
`,wi=`
${vi}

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
`,Ti=`
${vi}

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
`,Ei=8,Di=6,Oi=8,ki=Ei*Di*Oi,Ai=ki*2,ji=60,Mi=7,Ni=`
${_e}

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
    let d_x = min(p_loc.x - ld.domain_min.x, ld.domain_max.x - p_loc.x) / max(1.0e-4, ld.spacing.x);
    let d_z = min(p_loc.z - ld.domain_min.z, ld.domain_max.z - p_loc.z) / max(1.0e-4, ld.spacing.z);
    let d_y = (ld.domain_max.y - p_loc.y) / max(1.0e-4, ld.spacing.y);
    let d_edge = min(min(d_x, d_z), d_y);
    if (d_edge < 2.0) {
      let ld_p = ss_tree.levels[lv + 1u];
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
  let sx = fp.seeds.x;
  let sy = fp.seeds.y;
  let sz = fp.seeds.z;
  let per_field = sx * sy * sz;
  let flags = fp.seeds.w;
  let do_b = (flags & 1u) != 0u;
  let do_j = (flags & 2u) != 0u;
  let total_streams = select(per_field, per_field * 2u, do_b && do_j);
  let sid = gid.x;
  if (sid >= total_streams) { return; }

  let is_j = select(!do_b, sid >= per_field, do_b && do_j);
  let local_id = select(sid, sid - per_field, do_b && do_j && is_j);
  let iz = local_id / (sx * sy);
  let rem = local_id - iz * (sx * sy);
  let iy = rem / sx;
  let ix = rem - iy * sx;

  let b_off = (flags >> 2u) & 3u;
  let j_off = (flags >> 4u) & 3u;
  let vec_off = select(b_off, j_off, is_j);
  let thresh = select(fp.style.x, fp.style.y, is_j);

  // Subtle spatial offset between B and J seed lattices when both are visible so lines never overlap identically
  let j_jitter = select(vec3<f32>(0.0), vec3<f32>(0.22, 0.22, 0.22), is_j && do_b);
  let u_seed = (vec3<f32>(f32(ix), f32(iy), f32(iz)) + vec3<f32>(0.5) + j_jitter)
    / vec3<f32>(f32(sx), f32(sy), f32(sz));
  let u_clamped = clamp(vec3<f32>(0.07) + u_seed * 0.86, vec3<f32>(0.05), vec3<f32>(0.95));
  let p0 = fp.dom_min.xyz + u_clamped * fp.dom_span.xyz;
  let use_ss = (fp.seeds.w & 64u) != 0u;
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let outer_min = select(fp.dom_min.xyz, ss_tree.levels[active_levels - 1u].domain_min.xyz, use_ss);
  let outer_max = select(fp.dom_min.xyz + fp.dom_span.xyz, ss_tree.levels[active_levels - 1u].domain_max.xyz, use_ss);
  let base_stream_v = sid * 60u;

  let s_seed = em_fl_sample(p0, vec_off);
  let f_seed = s_seed.xyz;
  let m_seed = length(f_seed);
  if (!(m_seed >= thresh)) {
    let zc = vec4<f32>(0.0);
    for (var k = 0u; k < 30u; k = k + 1u) {
      em_fl_write_seg(base_stream_v + k * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zc, zc);
    }
    return;
  }

  let base_step_len = max(1.0e-7, fp.dom_min.w);
  let zero_c = vec4<f32>(0.0);

  // Trace 14 adaptive multi-scale RK2 midpoint segments forward (+F) and 14 backward (-F)
  for (var dir_i = 0u; dir_i < 2u; dir_i = dir_i + 1u) {
    let dir_sign = select(1.0, -1.0, dir_i == 1u);
    var p = p0;
    var alive = true;
    for (var s = 0u; s < 14u; s = s + 1u) {
      let seg_idx = dir_i * 14u + s;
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
      let step_len = select(base_step_len, max(base_step_len, smp0.w * 0.72), use_ss);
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
      let taper0 = 1.0 - f32(s) / 14.5;
      let taper1 = 1.0 - f32(s + 1u) / 14.5;
      let ph0 = dir_sign * f32(s) * 0.16;
      let ph1 = dir_sign * f32(s + 1u) * 0.16;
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
  em_fl_write_seg(base_stream_v + 56u, tip, wing_a, ca, ca);
  em_fl_write_seg(base_stream_v + 58u, tip, wing_b, ca, ca);
}
`;function Pi(e,t){let n=t.getContext(`webgpu`),{format:r}=T(n,e,{preferCopySrc:!1}),i=(t,n=`uint16`)=>{let r=e.createBuffer({size:Math.max(32,t.vertices.byteLength),usage:D.VERTEX|D.COPY_DST}),i=e.createBuffer({size:Math.max(16,t.indices.byteLength),usage:D.INDEX|D.COPY_DST});return e.queue.writeBuffer(r,0,t.vertices),e.queue.writeBuffer(i,0,t.indices),{vb:r,ib:i,drawCount:t.drawCount,indexFormat:n}},a=new Map;function o(e){if(!e)return s[0];let t=a.get(e);if(t)return t;let n=Tn(e),r=n.verts.length/6,o=new Float32Array(r*8);for(let e=0;e<r;e+=1)o[e*8+0]=n.verts[e*6+0],o[e*8+1]=n.verts[e*6+1],o[e*8+2]=n.verts[e*6+2],o[e*8+3]=n.verts[e*6+3],o[e*8+4]=n.verts[e*6+4],o[e*8+5]=n.verts[e*6+5];let c=i({vertices:o,indices:n.indices,drawCount:n.indexCount},`uint32`);if(a.set(e,c),a.size>64){let e=a.keys().next().value,t=a.get(e);a.delete(e);try{t?.vb?.destroy()}catch{}try{t?.ib?.destroy()}catch{}}return c}let s=[i(oi()),i(si()),i(ci()),i(li()),i(ui()),i(di()),i(fi(12)),i(pi())],c=new Map([[12,s[6]]]),l=i(mi()),u=i(hi());function d(e){let t=Math.max(6,Math.min(24,Math.round(Number(e)||12))),n=c.get(t);return n||(n=i(fi(t)),c.set(t,n)),n}let f=e.createShaderModule({label:`ulg-ws-pbr-solid`,code:yi}),p=e.createShaderModule({label:`ulg-ws-bg-floor`,code:bi}),m=e.createShaderModule({label:`ulg-ws-vol`,code:xi}),h=e.createShaderModule({label:`ulg-ws-gizmo`,code:wi}),g=e.createShaderModule({label:`ulg-ws-mpm-solid`,code:Yn}),_=e.createShaderModule({label:`ulg-ws-melt-iso`,code:Xn}),v=e.createBindGroupLayout({label:`ulg-ws-solid-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),y=e.createPipelineLayout({bindGroupLayouts:[v]}),b={module:f,entryPoint:`vs_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},x=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_bg`},fragment:{module:p,entryPoint:`fs_bg`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),S=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_floor`},fragment:{module:p,entryPoint:`fs_floor`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),C=e.createRenderPipeline({layout:y,vertex:b,fragment:{module:f,entryPoint:`fs_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),w=e.createRenderPipeline({layout:y,vertex:b,fragment:{module:f,entryPoint:`fs_solid`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),ee=e.createRenderPipeline({layout:`auto`,vertex:{module:m,entryPoint:`vs_vol`},fragment:{module:m,entryPoint:`fs_vol`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`}}),E=[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}],te=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_gizmo`,buffers:E},fragment:{module:h,entryPoint:`fs_gizmo`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),O=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_reticle`,buffers:E},fragment:{module:h,entryPoint:`fs_reticle`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),k=e.createRenderPipeline({layout:`auto`,vertex:{module:g,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:g,entryPoint:`fs_mpm_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),A=e.createRenderPipeline({layout:`auto`,vertex:{module:_,entryPoint:`vs_melt_iso`},fragment:{module:_,entryPoint:`fs_melt_iso`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ne=e.createShaderModule({label:`workshop-mpm-melt-droplet-wgsl`,code:Jn}),j=e.createRenderPipeline({layout:`auto`,vertex:{module:ne,entryPoint:`vs_mpm_melt_droplet`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:ne,entryPoint:`fs_mpm_melt_droplet`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`front`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),M=e.createShaderModule({label:`workshop-tracer-wgsl`,code:Si}),re=e.createRenderPipeline({layout:`auto`,vertex:{module:M,entryPoint:`vs_tracer`},fragment:{module:M,entryPoint:`fs_tracer`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),ie=null,ae=null,oe=e.createShaderModule({label:`workshop-stellar-hydro-wgsl`,code:Ci}),se=e.createRenderPipeline({layout:`auto`,vertex:{module:oe,entryPoint:`vs_stellar_hydro`},fragment:{module:oe,entryPoint:`fs_stellar_hydro`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),ce=e.createBuffer({size:48,usage:D.UNIFORM|D.COPY_DST}),le=e.createBuffer({size:48,usage:D.UNIFORM|D.COPY_DST}),ue=null,de=null,fe=e.createBuffer({size:48,usage:D.UNIFORM|D.COPY_DST}),me=e.createBuffer({size:2048,usage:D.STORAGE|D.COPY_DST}),ge=null,_e=null,ve=e.createBuffer({size:gi,usage:D.UNIFORM|D.COPY_DST}),ye=e.createBuffer({size:256,usage:D.UNIFORM|D.COPY_DST}),be=e.createBuffer({size:64,usage:D.UNIFORM|D.COPY_DST}),xe=e.createBuffer({size:384*4,usage:D.STORAGE|D.COPY_DST}),N=new Uint32Array(384),Se=e.createBuffer({size:12288,usage:D.STORAGE|D.COPY_DST}),P=e.createBuffer({size:384*96,usage:D.STORAGE|D.COPY_DST}),Ce=e.createBuffer({size:12288,usage:D.STORAGE|D.COPY_DST}),we=e.createBuffer({label:`ulg-ws-fallback-tree-meta`,size:he,usage:D.UNIFORM|D.COPY_DST}),Te=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),Ee=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),De=e.createBindGroup({layout:te.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),Oe=e.createBindGroup({layout:O.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),ke=e.createBindGroup({layout:se.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}},{binding:1,resource:{buffer:fe}},{binding:2,resource:{buffer:me}}]}),F=e.createShaderModule({label:`ulg-ws-overlay-wgsl`,code:Ti}),Ae={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},I=[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`}]}],je=e.createRenderPipeline({layout:`auto`,vertex:{module:F,entryPoint:`vs_overlay`,buffers:I},fragment:{module:F,entryPoint:`fs_overlay`,targets:[{format:r,blend:Ae}]},primitive:{topology:`line-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),Me=e.createRenderPipeline({layout:`auto`,vertex:{module:F,entryPoint:`vs_overlay`,buffers:I},fragment:{module:F,entryPoint:`fs_overlay`,targets:[{format:r,blend:Ae}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less-equal`}}),Ne=e.createRenderPipeline({layout:`auto`,vertex:{module:F,entryPoint:`vs_overlay`,buffers:I},fragment:{module:F,entryPoint:`fs_overlay`,targets:[{format:r,blend:Ae}]},primitive:{topology:`line-list`}}),Pe=e.createRenderPipeline({layout:`auto`,vertex:{module:F,entryPoint:`vs_overlay`,buffers:I},fragment:{module:F,entryPoint:`fs_overlay`,targets:[{format:r,blend:Ae}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),Fe=e.createBindGroup({layout:je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),Ie=e.createBindGroup({layout:Me.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),Le=e.createBindGroup({layout:Ne.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),Re=e.createBindGroup({layout:Pe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}}]}),ze=null,Be=0,Ve=null,He=0,Ue=null,We=0,Ge=null,Ke=0,L=e.createShaderModule({label:`ulg-ws-em-field-lines-wgsl`,code:Ni}),qe=e.createComputePipeline({layout:`auto`,compute:{module:L,entryPoint:`em_trace_field_lines`}}),Je=e.createBuffer({label:`ulg-ws-em-field-line-uniforms`,size:96,usage:D.UNIFORM|D.COPY_DST}),Ye=e.createBuffer({label:`ulg-ws-em-field-line-verts`,size:Ai*ji*Mi*4,usage:D.STORAGE|D.VERTEX}),Xe=null,Ze=null,Qe=null;function $e(t,n){if(!n||n.byteLength===0)return null;let r=Math.max(256,Math.ceil(n.byteLength/256)*256);if(t===`wings-line`){if(!ze||Be<r){try{ze?.destroy()}catch{}Be=r*2,ze=e.createBuffer({label:`ulg-ws-overlay-lines`,size:Be,usage:D.VERTEX|D.COPY_DST})}return e.queue.writeBuffer(ze,0,n),ze}if(t===`wings-face`){if(!Ve||He<r){try{Ve?.destroy()}catch{}He=r*2,Ve=e.createBuffer({label:`ulg-ws-overlay-faces`,size:He,usage:D.VERTEX|D.COPY_DST})}return e.queue.writeBuffer(Ve,0,n),Ve}if(t===`xr-line`){if(!Ue||We<r){try{Ue?.destroy()}catch{}We=r*2,Ue=e.createBuffer({label:`ulg-ws-xr-overlay-lines`,size:We,usage:D.VERTEX|D.COPY_DST})}return e.queue.writeBuffer(Ue,0,n),Ue}if(!Ge||Ke<r){try{Ge?.destroy()}catch{}Ke=r*2,Ge=e.createBuffer({label:`ulg-ws-xr-overlay-faces`,size:Ke,usage:D.VERTEX|D.COPY_DST})}return e.queue.writeBuffer(Ge,0,n),Ge}let et=null,tt=0,nt=0,rt=null,it=0,R=0,at=null,ot=e.createSampler({magFilter:`linear`,minFilter:`linear`}),st=e.createShaderModule({label:`ulg-ws-xr-blit-wgsl`,code:`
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
    `}),ct=e.createBindGroupLayout({label:`ulg-ws-xr-blit-bgl`,entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),lt=e.createPipelineLayout({bindGroupLayouts:[ct]}),ut=e.createBuffer({size:16,usage:D.UNIFORM|D.COPY_DST}),dt=new Map,ft=yt(e,{colorFormat:r,depthFormat:null,reversedZ:!1,linearOutput:!1});function pt(t){let n=t||r,i=dt.get(n);return i||(i=e.createRenderPipeline({label:`ulg-ws-xr-blit-${n}`,layout:lt,vertex:{module:st,entryPoint:`vs_main`},fragment:{module:st,entryPoint:`fs_main`,targets:[{format:n}]},primitive:{topology:`triangle-list`}}),dt.set(n,i)),i}function mt(t,n){if(rt&&it===t&&R===n)return rt;try{rt?.destroy()}catch{}return it=Math.max(1,t),R=Math.max(1,n),rt=e.createTexture({label:`ulg-ws-xr-eye-color`,size:[it,R],format:r,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),at=e.createBindGroup({layout:ct,entries:[{binding:0,resource:rt.createView()},{binding:1,resource:ot},{binding:2,resource:{buffer:ut}}]}),rt}let ht=!1,gt=null,_t=null,vt=null,bt=null,xt=null,St=null,Ct=null,wt=null,Tt=null;function Et(t,n){if(et&&tt===t&&nt===n)return et;try{et?.destroy()}catch{}return tt=Math.max(1,t),nt=Math.max(1,n),et=e.createTexture({size:[tt,nt],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),bt=null,vt=null,et}function Dt({camera:i,compiled:a=null,session:c=null,selectedSubIdx:f=-1,selectedSubIndices:p=null,gizmoPos:m=null,gizmoHoverAxis:h=-1,toolIndicator:g=null,trackedOverlay:_=null,overlayMode:y=0,emSensor:b=null,emFieldLines:T=null,inVolumeScene:E=null,lightTheme:D=!1,wingsOverlay:ne=null,xrOverlay:M=null,xrPanel:oe=null,xrEyeView:F=null}){if(ht)return;let Ae=!!(F&&F.colorView),I=Ae&&F.viewport?F.viewport:null,ze=Ae&&F.colorFormat||r,Be=!!(Ae&&(ze!==r||I&&(I.x>0||I.y>0||F.targetWidth&&I.width!==F.targetWidth||F.targetHeight&&I.height!==F.targetHeight))),Ve=Ae?Math.max(1,Math.round(I?.width||F.targetWidth||t.width||800)):Math.max(1,t.width||800),He=Ae?Math.max(1,Math.round(I?.height||F.targetHeight||t.height||600)):Math.max(1,t.height||600),Ue=Et(Be?Ve:Ae?Math.max(1,F.targetWidth||Ve):Ve,Be?He:Ae?Math.max(1,F.targetHeight||He):He),We=Be?mt(Ve,He):null,{eye:Ge,vp:Ke,invVp:L,right:et,up:tt,renderOrigin:nt,renderScale:rt,isFloatingOrigin:it}=Ae&&F.vp&&F.invVp&&F.eye?{eye:F.eye,eyeSi:F.eye,vp:F.vp,invVp:F.invVp,right:[1,0,0],up:[0,1,0],renderOrigin:[0,0,0],renderScale:1,isFloatingOrigin:!1}:ni(i,Ve/He),R=1/rt,ot=c?.compiled||a,st=c?c.bodiesBuf:Se,ct=c?c.subsBuf:P,lt=c?c.matBuf:Ce,dt=c?.scaleChart||ot?.scaleChart||{chartOriginM:[0,0,0],chartScaleM:1,isIdentityChart:!0},yt=dt.chartOriginM||[0,0,0],Dt=dt.chartScaleM||1,Ot=c?[]:[...Array.isArray(a?.selfGravitatingHydroParts)?a.selfGravitatingHydroParts:[],...Array.isArray(a?.icfHydroParts)?a.icfHydroParts:[]],kt=!!(!c&&a&&(!dt.isIdentityChart||it||Ot.length>0)),At=kt?new Set:null,jt=[];if(!c&&a){let t=Math.min(a.materialBank.packed.byteLength,12288);if(t>0&&e.queue.writeBuffer(Ce,0,a.materialBank.packed.buffer,a.materialBank.packed.byteOffset,t),kt){let t=Math.min(96,a.bodyCount||0),n=Math.min(384,a.subCount||0),r=Math.min(96,t+Ot.length),i=Math.min(384,n+Ot.length),o=new Float32Array(Math.max(1,r)*32),s=new Float32Array(Math.max(1,i)*24);a.bodiesPacked.length>0&&o.set(a.bodiesPacked.subarray(0,t*32),0),a.subsPacked.length>0&&s.set(a.subsPacked.subarray(0,n*24),0);let c=a.assembly?.parts||[];for(let e=0;e<t;e+=1){let t=a.bodies[e],n=e*32,r=t.posSi||[yt[0]+t.pos[0]*Dt,yt[1]+t.pos[1]*Dt,yt[2]+t.pos[2]*Dt],i=(r[0]-nt[0])*R,s=(r[1]-nt[1])*R,c=(r[2]-nt[2])*R,l=(t.boundRSi||t.boundR*Dt)*R,u=Math.hypot(i,s,c);Number.isFinite(l)&&l>=1e-5&&l<=1e5&&u<=1e5?(o[n+0]=i,o[n+1]=s,o[n+2]=c,o[n+19]=l,o[n+25]=1):o[n+25]=0}let l=Dt*R;for(let e=0;e<n;e+=1){let t=a.subPrims[e],n=e*24;if(!a.bodies[t.bodyIdx]||o[t.bodyIdx*32+25]<.5){At.add(e);continue}let r=Number.isInteger(t.origPartIndex)?c[t.origPartIndex]:null;t.outsideActiveChart&&r?(s[n+0]=0,s[n+1]=0,s[n+2]=0,s[n+8]=r.scale[0]*R,s[n+9]=r.scale[1]*R,s[n+10]=r.scale[2]*R):(s[n+0]=t.localPos[0]*l,s[n+1]=t.localPos[1]*l,s[n+2]=t.localPos[2]*l,s[n+8]=t.scale[0]*l,s[n+9]=t.scale[1]*l,s[n+10]=t.scale[2]*l)}for(let e=0;e<Ot.length&&t+e<96&&n+e<384;e+=1){let r=Ot[e],i=t+e,a=n+e,c=i*32,l=a*24,u=(r.pos[0]-nt[0])*R,d=(r.pos[1]-nt[1])*R,f=(r.pos[2]-nt[2])*R,p=r.boundRSi*R,m=Math.hypot(u,d,f);if(!(Number.isFinite(p)&&p>=1e-5&&p<=1e5&&m<=1e5))continue;let h=Rt(r.rotDeg);o[c+0]=u,o[c+1]=d,o[c+2]=f,o[c+3]=1,o[c+4]=h[0],o[c+5]=h[1],o[c+6]=h[2],o[c+7]=h[3],o[c+19]=p,o[c+20]=a,o[c+21]=1,o[c+22]=r.matIdx,o[c+23]=0,o[c+24]=r.tempK,o[c+25]=1,o[c+26]=1,o[c+27]=0,s[l+0]=0,s[l+1]=0,s[l+2]=0,s[l+3]=r.shapeId,s[l+4]=0,s[l+5]=0,s[l+6]=0,s[l+7]=1,s[l+8]=r.scale[0]*R,s[l+9]=r.scale[1]*R,s[l+10]=r.scale[2]*R,s[l+11]=r.innerRadiusRatio||.68,s[l+12]=i,s[l+13]=r.matIdx,s[l+14]=r.teeth||12,s[l+15]=0,s[l+20]=r.tempK,s[l+21]=r.tempK,jt.push({si:a,shapeId:r.shapeId,teeth:r.teeth||12,customMesh:r.customMesh||null,matIdx:r.matIdx,forceTranslucent:!0})}o.byteLength>0&&e.queue.writeBuffer(Se,0,o),s.byteLength>0&&e.queue.writeBuffer(P,0,s)}else{let t=Math.min(a.bodiesPacked.byteLength,12288),n=Math.min(a.subsPacked.byteLength,384*96);t>0&&e.queue.writeBuffer(Se,0,a.bodiesPacked.buffer,a.bodiesPacked.byteOffset,t),n>0&&e.queue.writeBuffer(P,0,a.subsPacked.buffer,a.subsPacked.byteOffset,n)}}let Mt=new Map,Nt=new Map,Pt=Math.min(384,ot?.subCount||0),Ft=ot?.materialBank?.materials||[],It=(e,t,n,r,i,a=!1)=>{let o=Math.max(0,Math.min(8,Math.round(t||0))),c=Ft[i],l=a||(c?.transmission||0)>.05?Nt:Mt,u,d=null;o===8&&r?(u=`cm:${e}`,d=r):u=o===6?`g:${Math.max(6,Math.min(24,Math.round(n||12)))}`:`s:${Math.min(s.length-1,o)}`;let f=l.get(u);f||(f={sid:o,teeth:n||12,customMesh:d,indices:[]},l.set(u,f)),f.indices.push(e)};for(let e=0;e<Pt;e+=1){if(At&&At.has(e))continue;let t=ot.subPrims[e];It(e,t.shapeId,t.teeth,t.customMesh,t.matIdx,!1)}for(let e of jt)It(e.si,e.shapeId,e.teeth,e.customMesh,e.matIdx,e.forceTranslucent);let Lt=0,zt=kt?Dt*R:1,Bt=e=>Math.abs(zt-1)<=1e-6?o(e):o({...e,verts:e.verts.map(e=>[e[0]*zt,e[1]*zt,e[2]*zt])}),Vt=[];for(let e of Mt.values()){let t=Lt;for(let t of e.indices)N[Lt++]=t;let n=e.customMesh?Bt(e.customMesh):e.sid===6?d(e.teeth):s[Math.min(s.length-1,e.sid)];Vt.push({mesh:n,first:t,count:e.indices.length})}let Ht=[];for(let e of Nt.values()){let t=Lt;for(let t of e.indices)N[Lt++]=t;let n=e.customMesh?Bt(e.customMesh):e.sid===6?d(e.teeth):s[Math.min(s.length-1,e.sid)];Ht.push({mesh:n,first:t,count:e.indices.length})}Lt>0&&e.queue.writeBuffer(xe,0,N.buffer,0,Lt*4);let Ut=e=>{if(!e||!it||Ae)return e;let t=new Float32Array(e.length);for(let n=0;n<e.length;n+=7)t[n+0]=(e[n+0]-nt[0])*R,t[n+1]=(e[n+1]-nt[1])*R,t[n+2]=(e[n+2]-nt[2])*R,t[n+3]=e[n+3],t[n+4]=e[n+4],t[n+5]=e[n+5],t[n+6]=e[n+6];return t},Wt=e=>{if(!e||!Array.isArray(e.pos)||e.pos.length<3||Ae)return null;let t=(e.pos[0]-nt[0])*R,n=(e.pos[1]-nt[1])*R,r=(e.pos[2]-nt[2])*R;if(!Number.isFinite(t)||!Number.isFinite(n)||!Number.isFinite(r))return null;let i=Math.hypot(t-Ge[0],n-Ge[1],r-Ge[2]),a=Math.max(0,Number(e.radiusSi)||0)*R,o=Math.max(a*1.25,i*.044);if(!(o>0)||!Number.isFinite(o))return null;let s=new Float32Array(448),c=D?.05:.24,l=D?.44:.88,u=D?.56:.98,d=D?.92:.88,f=0,p=(e,t,n,r,i,a)=>{s[f++]=e,s[f++]=t,s[f++]=n,s[f++]=c,s[f++]=l,s[f++]=u,s[f++]=d,s[f++]=r,s[f++]=i,s[f++]=a,s[f++]=c,s[f++]=l,s[f++]=u,s[f++]=d};for(let e=0;e<28;e+=1){let i=e/28*Math.PI*2,a=(e+1)/28*Math.PI*2,s=Math.cos(i)*o,c=Math.sin(i)*o,l=Math.cos(a)*o,u=Math.sin(a)*o;p(t+et[0]*s+tt[0]*c,n+et[1]*s+tt[1]*c,r+et[2]*s+tt[2]*c,t+et[0]*l+tt[0]*u,n+et[1]*l+tt[1]*u,r+et[2]*l+tt[2]*u)}let m=o*1.08,h=o*1.38;for(let[e,i]of[[1,0],[-1,0],[0,1],[0,-1]])p(t+(et[0]*e+tt[0]*i)*m,n+(et[1]*e+tt[1]*i)*m,r+(et[2]*e+tt[2]*i)*m,t+(et[0]*e+tt[0]*i)*h,n+(et[1]*e+tt[1]*i)*h,r+(et[2]*e+tt[2]*i)*h);return s},Gt=Ut(ne?.lines||null),Kt=c?Wt(_):null,qt=Gt;Kt&&Kt.length>0&&(Gt&&Gt.length>0?(qt=new Float32Array(Gt.length+Kt.length),qt.set(Gt,0),qt.set(Kt,Gt.length)):qt=Kt);let Jt=Ut(ne?.tris||null),Yt=M?.lines||null,Xt=M?.tris||null,Zt=$e(`wings-line`,qt),Qt=$e(`wings-face`,Jt),$t=qt?qt.length/7:0,en=Jt?Jt.length/7:0,tn=$e(`xr-line`,Yt),nn=$e(`xr-face`,Xt),rn=Yt?Yt.length/7:0,an=Xt?Xt.length/7:0,on=new Uint32Array(12);if(f>=0&&f<384&&(on[f>>5]|=1<<(f&31)>>>0),p)for(let e of p){let t=e|0;t>=0&&t<384&&(on[t>>5]|=1<<(t&31)>>>0)}let sn=Math.max(1e-16,Number.isFinite(i?.distance)?i.distance:2.65),cn=sn*R,ln=Ae?1:cn*.36,un=10**Math.floor(Math.log10(Math.max(1e-16,sn*.45))),dn=un*.2,fn=(0-nt[1])*R,pn=dn*R,mn=un*R,hn=it?Math.max(60,cn*90):2600,gn=(e,t)=>(e%t+t)%t,_n=it?gn(nt[0],un)*R:0,vn=it?gn(nt[2],un)*R:0,yn=it?Math.max(-1e7,Math.min(1e7,-nt[0]*R)):0,bn=it?Math.max(-1e7,Math.min(1e7,-nt[2]*R)):0,xn=kt?[0,0,0,1]:[(yt[0]-nt[0])*R,(yt[1]-nt[1])*R,(yt[2]-nt[2])*R,Dt*R],Sn=pe(b),Cn=new ArrayBuffer(gi),wn=new Float32Array(Cn),Tn=new Uint32Array(Cn);wn.set(Ke,0),wn.set(L,16),wn[32]=Ge[0],wn[33]=Ge[1],wn[34]=Ge[2],wn[35]=c?.simTimeS||0,wn[36]=.58,wn[37]=.78,wn[38]=.42,wn[39]=+!!D;let En=c?.world?.grid||{nx:24,ny:18,nz:24,cellCount:10368,domainMinM:[-1.5,0,-1.5],domainMaxM:[2.5,2,1.5]};Tn[40]=En.nx>>>0,Tn[41]=En.ny>>>0,Tn[42]=En.nz>>>0,Tn[43]=En.cellCount>>>0,wn[44]=En.domainMinM[0],wn[45]=En.domainMinM[1],wn[46]=En.domainMinM[2],wn[47]=c?y:4,wn[48]=En.domainMaxM[0],wn[49]=En.domainMaxM[1],wn[50]=En.domainMaxM[2],wn[51]=f,wn[52]=m?(m[0]-nt[0])*R:0,wn[53]=m?(m[1]-nt[1])*R:0,wn[54]=m?(m[2]-nt[2])*R:0,wn[55]=m?ln:0,wn[56]=Ae?Math.round(Ge[0]):it?0:i.target[0]||0,wn[57]=Ae||it?0:i.target[1]||0,wn[58]=Ae?Math.round(Ge[2]):it?0:i.target[2]||0,wn[59]=Number.isInteger(h)?h:-1;let Dn=!!(c&&g&&g.code>0&&Array.isArray(g.pos));wn[60]=Dn?(g.pos[0]-nt[0])*R:0,wn[61]=Dn?(g.pos[1]-nt[1])*R:0,wn[62]=Dn?(g.pos[2]-nt[2])*R:0,wn[63]=Dn?g.code:0;for(let e=0;e<12;e+=1)Tn[64+e]=on[e];wn[76]=xn[0],wn[77]=xn[1],wn[78]=xn[2],wn[79]=xn[3],wn[80]=fn,wn[81]=pn,wn[82]=mn,wn[83]=hn,wn[84]=_n,wn[85]=vn,wn[86]=yn,wn[87]=bn,wn[88]=Sn[0],wn[89]=Sn[1],wn[90]=Sn[2],wn[91]=Sn[3],e.queue.writeBuffer(ve,0,Cn),(!_t||gt?.b!==st||gt?.s!==ct||gt?.m!==lt)&&(gt={b:st,s:ct,m:lt},_t=e.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:ve}},{binding:1,resource:{buffer:st}},{binding:2,resource:{buffer:ct}},{binding:3,resource:{buffer:lt}},{binding:4,resource:{buffer:xe}}]}));let On=Be?We.createView():Ae?F.colorView:n.getCurrentTexture().createView(),kn=Ue.createView(),An=e.createCommandEncoder({label:Ae?`ulg-ws-xr-render`:`ulg-ws-render`}),jn=e=>{!Be&&I&&(e.setViewport(I.x,I.y,I.width,I.height,0,1),e.setScissorRect(I.x,I.y,I.width,I.height))},Mn=!Be&&Ae&&F.preserve?`load`:`clear`,Nn=!!(Ae&&F.transparentBg),Pn=An.beginRenderPass({colorAttachments:[{view:On,loadOp:Mn,storeOp:`store`,clearValue:Nn?{r:0,g:0,b:0,a:0}:D?{r:.92,g:.91,b:.88,a:1}:{r:.04,g:.05,b:.07,a:1}}],depthStencilAttachment:{view:kn,depthClearValue:1,depthLoadOp:Mn,depthStoreOp:`store`}});if(jn(Pn),Nn||(Pn.setPipeline(x),Pn.setBindGroup(0,Te),Pn.draw(3)),!(typeof c?.getEnvironment==`function`?c.getEnvironment().floorEnabled!==!1:ot?.environment?.floorEnabled!==!1)||c&&c.selfGravitatingHydro||(Pn.setPipeline(S),Pn.setBindGroup(0,Ee),Pn.draw(6)),Vt.length>0){Pn.setPipeline(C),Pn.setBindGroup(0,_t);for(let e of Vt)Pn.setVertexBuffer(0,e.mesh.vb),Pn.setIndexBuffer(e.mesh.ib,e.mesh.indexFormat||`uint16`),Pn.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}let Fn=c?.world;if(Fn?.hasMpm&&Fn.mpmCapacity>0){let t=new Float32Array(64),n=Ke,r=L,i=Ge;if(Math.abs(xn[3]-1)>1e-6||Math.hypot(xn[0],xn[1],xn[2])>1e-6){let e=xn[0],t=xn[1],a=xn[2],o=xn[3];n=new Float32Array(16);for(let r=0;r<4;r+=1)n[0+r]=Ke[0+r]*o,n[4+r]=Ke[4+r]*o,n[8+r]=Ke[8+r]*o,n[12+r]=Ke[0+r]*e+Ke[4+r]*t+Ke[8+r]*a+Ke[12+r];r=ei(n);let s=1/Math.max(1e-20,o);i=[(Ge[0]-e)*s,(Ge[1]-t)*s,(Ge[2]-a)*s]}t.set(n,0),t.set(r,16),t[32]=i[0],t[33]=i[1],t[34]=i[2],t[35]=0,t[36]=0,t[37]=0,t[38]=0,t[39]=1;let a=D?[.34,.44,.58]:[.16,.24,.36],o=D?[.46,.48,.48]:[.08,.11,.16],c=D?[.16,.16,.15]:[.04,.05,.06];t[40]=a[0],t[41]=a[1],t[42]=a[2],t[43]=0,t[44]=o[0],t[45]=o[1],t[46]=o[2],t[47]=0,t[48]=c[0],t[49]=c[1],t[50]=c[2],t[51]=0,t[56]=Sn[0],t[57]=Sn[1],t[58]=Sn[2],t[59]=Sn[3],e.queue.writeBuffer(ye,0,t);let l=Fn.mpmMeltGrid,u=new ArrayBuffer(64),d=new Uint32Array(u,0,4),f=new Float32Array(u,16,12);d[0]=l.nx,d[1]=l.ny,d[2]=l.nz,d[3]=l.voxelCount,f[0]=l.domainMinM[0],f[1]=l.domainMinM[1],f[2]=l.domainMinM[2],f[3]=.52,f[4]=l.domainMaxM[0],f[5]=l.domainMaxM[1],f[6]=l.domainMaxM[2],f[7]=0,f[8]=l.dx,f[9]=l.dy,f[10]=l.dz,f[11]=0,e.queue.writeBuffer(be,0,u),xt!==Fn&&(xt=Fn,St=e.createBindGroup({layout:k.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ye}},{binding:1,resource:{buffer:Fn.materialBuf}},{binding:2,resource:{buffer:Fn.mpmParticlesBuf}},{binding:3,resource:{buffer:Fn.mpmMetaBuf}},{binding:4,resource:{buffer:Fn.mpmGeomBuf}}]}),Ct=e.createBindGroup({layout:j.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ye}},{binding:1,resource:{buffer:Fn.materialBuf}},{binding:2,resource:{buffer:Fn.mpmParticlesBuf}},{binding:3,resource:{buffer:Fn.mpmMetaBuf}},{binding:4,resource:{buffer:Fn.mpmGeomBuf}}]}),wt=e.createBindGroup({layout:A.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ye}},{binding:1,resource:{buffer:be}},{binding:2,resource:{buffer:Fn.materialBuf}},{binding:3,resource:{buffer:Fn.mpmMeltFieldBuf}}]})),Pn.setPipeline(k),Pn.setBindGroup(0,St),Pn.setVertexBuffer(0,s[0].vb),Pn.setIndexBuffer(s[0].ib,`uint16`),Pn.drawIndexed(s[0].drawCount,Fn.mpmCapacity,0,0,0),Pn.setPipeline(j),Pn.setBindGroup(0,Ct),Pn.setVertexBuffer(0,s[0].vb),Pn.setIndexBuffer(s[0].ib,`uint16`),Pn.drawIndexed(s[0].drawCount,Fn.mpmCapacity,0,0,0),Pn.setPipeline(A),Pn.setBindGroup(0,wt),Pn.draw(3)}if(Pn.end(),c&&y<4&&(c.compiled?.bodyCount>0||c.compiled?.continuumParts?.length>0)){let t=c.schroederTreeMetaBuf||we;if(!c.schroederTreeMetaBuf){let t=new ArrayBuffer(he),n=new Uint32Array(t),r=new Float32Array(t);n[0]=En.nx>>>0,n[1]=En.ny>>>0,n[2]=En.nz>>>0,n[3]=En.cellCount>>>0,n[4]=1,n[5]=0,n[6]=0,n[7]=(c?.world?.eosMode||0)>>>0,r[8]=101325,r[9]=300,r[10]=1.177,r[11]=717.5;let i=Math.max(1e-4,En.domainMaxM[0]-En.domainMinM[0]),a=Math.max(1e-4,En.domainMaxM[1]-En.domainMinM[1]),o=Math.max(1e-4,En.domainMaxM[2]-En.domainMinM[2]);r[12]=En.domainMinM[0],r[13]=En.domainMinM[1],r[14]=En.domainMinM[2],r[15]=0,r[16]=En.domainMaxM[0],r[17]=En.domainMaxM[1],r[18]=En.domainMaxM[2],r[19]=Math.min(i/En.nx,a/En.ny,o/En.nz),r[20]=1/i,r[21]=1/a,r[22]=1/o,r[23]=0,r[24]=i/En.nx,r[25]=a/En.ny,r[26]=o/En.nz,r[27]=0,r[28]=1e9,r[29]=1e9,r[30]=1e9,r[31]=0,r[32]=-1e9,r[33]=-1e9,r[34]=-1e9,r[35]=0,e.queue.writeBuffer(we,0,t)}(!bt||vt?.f!==c.fluidBuf||vt?.e!==c.emBuf||vt?.n!==c.neutronBuf||vt?.d!==Ue||vt?.t!==t)&&(vt={f:c.fluidBuf,e:c.emBuf,n:c.neutronBuf,d:Ue,t},bt=e.createBindGroup({layout:ee.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}},{binding:1,resource:{buffer:c.fluidBuf}},{binding:2,resource:{buffer:c.emBuf}},{binding:3,resource:{buffer:c.neutronBuf}},{binding:4,resource:kn},{binding:5,resource:{buffer:t}}]}));let n=An.beginRenderPass({colorAttachments:[{view:On,loadOp:`load`,storeOp:`store`}]});jn(n),n.setPipeline(ee),n.setBindGroup(0,bt),n.draw(3),n.end()}let In=c?.selfGravitatingHydro||null,Ln=In?In.getResidentBuffer():null,Rn=!!(In&&Ln&&In.count>0),zn=c?.icfHydro||null,Bn=zn?zn.getResidentBuffer():null,Vn=!!(zn&&Bn&&zn.count>0),Hn=!!(c&&c.tracerCount>0&&c.tracerBuf&&y<4),Un=$t>0||en>0,Wn=rn>0||an>0,Gn=!!(oe&&ft.prepareDraw(oe,Ke,{reversedLogDepth:!1,opacity:.96})),Kn=0;if(T?.enabled&&c){let t=T.mode===`b`||T.mode===`j`?T.mode:`both`,n=t===`b`||t===`both`,r=t===`j`||t===`both`,a=!!(Vn&&typeof zn.getHydroGridBuffer==`function`&&zn.getHydroGridBuffer()),o=a?zn.getHydroGridBuffer():c.emBuf||null,s=!a&&c.schroederTreeMetaBuf?c.schroederTreeMetaBuf:we,l=!!(!a&&c.schroederTreeMetaBuf);if(o&&(n||r)){let t=1,u=1,d=1,f=3,p=0,m=1,h=0,g=0,_=0,v=1,y=1,b=1,x=0,S=0,C=0,w=1;if(a){let e=zn.config,n=zn.gridDim||32,r=zn.boxHalfSim||1.65;t=n,u=n,d=n,f=4,p=2,m=3,h=-r,g=-r,_=-r,v=2*r,y=2*r,b=2*r;let i=Math.max(1e-9,e.radiusM||.0012);x=(e.originM[0]-nt[0])*R,S=(e.originM[1]-nt[1])*R,C=(e.originM[2]-nt[2])*R,w=i*R}else{t=Math.max(1,En.nx||24),u=Math.max(1,En.ny||18),d=Math.max(1,En.nz||24),f=3,p=0,m=1;let e=c.schroederFieldTree?.getSummary?.()||null,n=e&&e.activeLevelCount>=2&&e.outerDomainMinM?e.outerDomainMinM:En.domainMinM,r=e&&e.activeLevelCount>=2&&e.outerDomainMaxM?e.outerDomainMaxM:En.domainMaxM;if(e&&e.activeLevelCount>=2){let e=Math.max(1.5,(Number(i?.dist)||4)/Math.max(1e-9,Dt)),t=Array.isArray(i?.target)?i.target:[0,.5,0],a=(t[0]-yt[0])/Math.max(1e-9,Dt),o=(t[1]-yt[1])/Math.max(1e-9,Dt),s=(t[2]-yt[2])/Math.max(1e-9,Dt),c=Math.max(En.domainMaxM[0]-En.domainMinM[0],En.domainMaxM[2]-En.domainMinM[2]),l=Math.max(r[0]-n[0],r[2]-n[2]),u=Math.min(.5*l,Math.max(.5*c,e*.95)),d=Math.max(n[0],Math.min(En.domainMinM[0],a-u)),f=Math.min(r[0],Math.max(En.domainMaxM[0],a+u)),p=Math.max(n[1],Math.min(En.domainMinM[1],o-u*.65)),m=Math.min(r[1],Math.max(En.domainMaxM[1],o+u*1.15)),x=Math.max(n[2],Math.min(En.domainMinM[2],s-u)),S=Math.min(r[2],Math.max(En.domainMaxM[2],s+u));h=d,g=p,_=x,v=Math.max(1e-4,f-d),y=Math.max(1e-4,m-p),b=Math.max(1e-4,S-x)}else h=En.domainMinM[0],g=En.domainMinM[1],_=En.domainMinM[2],v=Math.max(1e-5,En.domainMaxM[0]-En.domainMinM[0]),y=Math.max(1e-5,En.domainMaxM[1]-En.domainMinM[1]),b=Math.max(1e-5,En.domainMaxM[2]-En.domainMinM[2]);x=(yt[0]-nt[0])*R,S=(yt[1]-nt[1])*R,C=(yt[2]-nt[2])*R,w=Dt*R}let ee=Math.min(v,y,b),T=ee*.032,E=ee*.03,te=!!n|(r?2:0)|(p&3)<<2|(m&3)<<4|(l?64:0),O=new ArrayBuffer(96),k=new Uint32Array(O),A=new Float32Array(O);k[0]=t>>>0,k[1]=u>>>0,k[2]=d>>>0,k[3]=f>>>0,k[4]=Ei,k[5]=Di,k[6]=Oi,k[7]=te>>>0;let ne=typeof performance<`u`?performance.now()*.001:0;A[8]=h,A[9]=g,A[10]=_,A[11]=T,A[12]=v,A[13]=y,A[14]=b,A[15]=ne,A[16]=x,A[17]=S,A[18]=C,A[19]=w,A[20]=a?.001:1e-6,A[21]=a?1e4:2,A[22]=+!!D,A[23]=E,e.queue.writeBuffer(Je,0,O),(Xe!==o||Ze!==s)&&(Xe=o,Ze=s,Qe=e.createBindGroup({layout:qe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:Je}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:Ye}},{binding:3,resource:{buffer:s}}]}));let j=n&&r?Ai:ki,M=An.beginComputePass();M.setPipeline(qe),M.setBindGroup(0,Qe),M.dispatchWorkgroups(Math.ceil(j/64)),M.end(),Kn=j*ji}}let qn=!!E;if(Ht.length>0||Rn||Vn||Hn||!c&&m||Dn||Un||Kn>0||qn){let t=An.beginRenderPass({colorAttachments:[{view:On,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:kn,depthLoadOp:`load`,depthStoreOp:`store`}});if(jn(t),Rn){let n=In.config,r=In.getTelemetry(),i=In.astroRegime||n.astroRegime||`stellar-hydro`,a=i===`protoplanetary-disk`?1:i===`galactic-pm`?2:i===`cosmology-treepm`?3:0,o=(Number.isFinite(r?.hydroScaleM)&&r.hydroScaleM>0?r.hydroScaleM:n.hydroScaleM)*R,s=Math.log10(Math.max(1200,Math.min(4e4,r?.photosphereTempK||5778))),c=Number.isFinite(r?.r90Sim)&&r.r90Sim>0?r.r90Sim:7.5,l=Math.max(.016,Math.min(1,c/4.2)),u=Math.max(1e-5,o*.42*l),d=.28,f=1,p=0;if(a===1)u=Math.max(1e-5,o*.2),d=.34,f=r?.snowLineAu||2.7;else if(a===2)u=Math.max(1e-5,o*.34),d=.34;else if(a===3){let e=r?.boxLengthMpc||n.boxLengthMpc||200;u=Math.max(1e-5,e/26*o),d=.42,f=r?.scaleFactorA||.08,p=e*.5}let m=new Float32Array([(n.hydroOriginM[0]-nt[0])*R,(n.hydroOriginM[1]-nt[1])*R,(n.hydroOriginM[2]-nt[2])*R,o,u,d,s,In.count,a,f,p,0]);if(e.queue.writeBuffer(ce,0,m),_e!==Ln&&(_e=Ln,ge=e.createBindGroup({layout:se.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}},{binding:1,resource:{buffer:ce}},{binding:2,resource:{buffer:Ln}}]})),t.setPipeline(se),t.setBindGroup(0,ge),t.draw(6,In.count),a===1&&typeof In.getEmbryoRenderSpheres==`function`){let r=In.getEmbryoRenderSpheres(1),i=Math.min(64,Array.isArray(r)?r.length:0);if(i>0){let a=new Float32Array(i*8);for(let e=0;e<i;e+=1){let t=r[e],n=e*8;a[n+0]=t.pos?.[0]||0,a[n+1]=t.pos?.[1]||0,a[n+2]=t.pos?.[2]||0,a[n+3]=t.radius||.16,a[n+4]=t.color0?.[0]??1,a[n+5]=t.color0?.[1]??.8,a[n+6]=t.color0?.[2]??.5,a[n+7]=t.kind??1}e.queue.writeBuffer(me,0,a);let s=new Float32Array([(n.hydroOriginM[0]-nt[0])*R,(n.hydroOriginM[1]-nt[1])*R,(n.hydroOriginM[2]-nt[2])*R,o,Math.max(1e-5,o*.28),.92,3.76,i,4,1,0,0]);e.queue.writeBuffer(fe,0,s),t.setBindGroup(0,ke),t.draw(6,i)}}}if(Vn){let n=zn.config,r=zn.getTelemetry(),i=Math.max(1e-9,n.radiusM||.0012)*R,a=Number.isFinite(r?.r90Sim)&&r.r90Sim>0?r.r90Sim:.97,o=Math.max(1e-5,i*.19*Math.max(.38,Math.min(1.55,a))),s=new Float32Array([(n.originM[0]-nt[0])*R,(n.originM[1]-nt[1])*R,(n.originM[2]-nt[2])*R,i,o,.032,Math.log10(Math.max(20,r?.coreTempK||20)),zn.count,5,1,0,0]);e.queue.writeBuffer(le,0,s),ue!==Bn&&(ue=Bn,de=e.createBindGroup({layout:se.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}},{binding:1,resource:{buffer:le}},{binding:2,resource:{buffer:Bn}}]})),t.setPipeline(se),t.setBindGroup(0,de),t.draw(6,zn.count)}if(Hn&&(ae!==c.tracerBuf&&(ae=c.tracerBuf,ie=e.createBindGroup({layout:re.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ve}},{binding:1,resource:{buffer:c.tracerBuf}}]})),t.setPipeline(re),t.setBindGroup(0,ie),t.draw(c.tracerCount*6)),Ht.length>0){t.setPipeline(w),t.setBindGroup(0,_t);for(let e of Ht)t.setVertexBuffer(0,e.mesh.vb),t.setIndexBuffer(e.mesh.ib,e.mesh.indexFormat||`uint16`),t.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}!c&&m&&(t.setPipeline(te),t.setBindGroup(0,De),t.setVertexBuffer(0,l.vb),t.setIndexBuffer(l.ib,`uint16`),t.drawIndexed(l.drawCount)),Dn&&(t.setPipeline(O),t.setBindGroup(0,Oe),t.setVertexBuffer(0,u.vb),t.setIndexBuffer(u.ib,`uint16`),t.drawIndexed(u.drawCount)),Qt&&en>0&&(t.setPipeline(Me),t.setBindGroup(0,Ie),t.setVertexBuffer(0,Qt),t.draw(en)),Zt&&$t>0&&(t.setPipeline(je),t.setBindGroup(0,Fe),t.setVertexBuffer(0,Zt),t.draw($t)),Kn>0&&(t.setPipeline(je),t.setBindGroup(0,Fe),t.setVertexBuffer(0,Ye),t.draw(Kn)),qn&&(Tt||=Yr(e,r),Tt.drawInPass(t,E,{vp:Ke,eye:Ge,right:et,up:tt,renderOrigin:nt,renderScale:rt,timeSec:(typeof performance<`u`?performance.now():Date.now())*.001,lightTheme:D})),t.end()}if(Gn||Wn){let e=An.beginRenderPass({colorAttachments:[{view:On,loadOp:`load`,storeOp:`store`}]});jn(e),Gn&&ft.recordDraw(e),nn&&an>0&&(e.setPipeline(Pe),e.setBindGroup(0,Re),e.setVertexBuffer(0,nn),e.draw(an)),tn&&rn>0&&(e.setPipeline(Ne),e.setBindGroup(0,Le),e.setVertexBuffer(0,tn),e.draw(rn)),e.end()}if(Be&&at){let t=+!!String(ze).endsWith(`-srgb`);e.queue.writeBuffer(ut,0,new Float32Array([t,0,0,0]));let n=An.beginRenderPass({colorAttachments:[{view:F.colorView,loadOp:F.preserve?`load`:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:+!Nn}}]});I&&(n.setViewport(I.x,I.y,I.width,I.height,0,1),n.setScissorRect(I.x,I.y,I.width,I.height)),n.setPipeline(pt(ze)),n.setBindGroup(0,at),n.draw(3),n.end()}e.queue.submit([An.finish()])}function Ot(){if(ht)return;ht=!0,_t=null,gt=null,bt=null,vt=null,xt=null,St=null,Ct=null,wt=null,ge=null,_e=null;try{et?.destroy()}catch{}try{rt?.destroy()}catch{}try{ut?.destroy()}catch{}try{ft.dispose()}catch{}try{Tt?.dispose()}catch{}Tt=null,et=null;let e=new Set;for(let t of[...s,...c.values(),...a.values(),l,u])if(!e.has(t)){e.add(t);try{t.vb.destroy()}catch{}try{t.ib.destroy()}catch{}}c.clear(),a.clear();try{ze?.destroy()}catch{}try{Ve?.destroy()}catch{}try{Ue?.destroy()}catch{}try{Ge?.destroy()}catch{}for(let e of[xe,ve,we,ye,be,ce,le,fe,me,Se,P,Ce,Je,Ye])try{e.destroy()}catch{}}return{schema:Xr,format:r,render:Dt,dispose:Ot}}function Fi(e,t,n=.08,r=.44){if(!t)return null;let i=[{axis:0,dir:[1,0,0]},{axis:1,dir:[0,1,0]},{axis:2,dir:[0,0,1]}],a=null,o=n,s=Math.max(1e-16,Number(r)||.44),c=.05/.44*s;for(let n of i){let r=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],i=$r(e.dir,n.dir),l=$r(e.dir,r),u=$r(n.dir,r),d=1-i*i;if(d<1e-6)continue;let f=Math.max(0,(i*u-l)/d),p=Math.max(c,Math.min(s,(u-i*l)/d)),m=[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f],h=[t[0]+n.dir[0]*p,t[1]+n.dir[1]*p,t[2]+n.dir[2]*p],g=Math.hypot(m[0]-h[0],m[1]-h[1],m[2]-h[2]);g<o&&(o=g,a=n.axis)}return a}function Ii(e,t,n){let r=n===0?[1,0,0]:n===1?[0,1,0]:[0,0,1],i=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],a=$r(e.dir,r),o=$r(e.dir,i),s=$r(r,i),c=1-a*a;return Math.abs(c)<1e-6?0:(s-a*o)/c}function z(e,t,n,r){let i=.5*(n[0]+n[2]),a=i*Math.max(.15,Math.min(.92,r||.65)),o=n[1],s=Math.max(1e-18,Math.max(i,o)*1e-4),c=1/0,l=n=>{let r=t[0]*t[0]+t[2]*t[2];if(r<1e-10)return;let i=2*(e[0]*t[0]+e[2]*t[2]),a=e[0]*e[0]+e[2]*e[2]-n*n,l=i*i-4*r*a;if(l<0)return;let u=Math.sqrt(l);for(let n of[(-i-u)/(2*r),(-i+u)/(2*r)])if(n>s&&n<c){let r=e[1]+t[1]*n;Math.abs(r)<=o&&(c=n)}};if(l(i),l(a),Math.abs(t[1])>1e-6)for(let n of[-o,o]){let r=(n-e[1])/t[1];if(r>s&&r<c){let n=e[0]+t[0]*r,o=e[2]+t[2]*r,s=Math.hypot(n,o);s>=a&&s<=i&&(c=r)}}return c}function Li(e,{pos:t,quat:n,scale:r,shape:i,innerRadiusRatio:a=.65,customMesh:o=null}){let s=tt(n||[0,0,0,1]),c=[-s[0],-s[1],-s[2],s[3]],l=R(c,[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]]),u=R(c,e.dir),d=r||[.1,.1,.1],f=Math.max(Math.abs(d[0]||0),Math.abs(d[1]||0),Math.abs(d[2]||0),1e-16),p=f>=.015;if(i===`CustomMesh`&&o){let e=et(o,l,u,`body`);return e&&Number.isFinite(e.t)?e.t:1/0}if(i===`Tube`)return z(l,u,d,a);if(i===`Blade`){let e=Math.cos(-.45),t=Math.sin(-.45);l=[l[0]*e-l[2]*t,l[1],l[0]*t+l[2]*e],u=[u[0]*e-u[2]*t,u[1],u[0]*t+u[2]*e]}if(i===`Sphere`){let e=Math.max(p?.015:1e-16,(d[0]+d[1]+d[2])/3),t=Math.max(1e-18,e*1e-4),n=l[0]*u[0]+l[1]*u[1]+l[2]*u[2],r=l[0]*l[0]+l[1]*l[1]+l[2]*l[2]-e*e,i=n*n-r;if(i<0)return 1/0;let a=Math.sqrt(i),o=-n-a;if(o>t)return o;let s=-n+a;return s>t?s:1/0}let m=i===`Torus`?(()=>{let e=.5*(d[0]+d[2]),t=Math.max(p?.02:1e-16,e*.72),n=Math.max(p?.012:1e-16,Math.min(d[1],e*.28));return[t+n,n,t+n]})():i===`Cylinder`||i===`Cone`||i===`Gear`?[.5*(d[0]+d[2]),d[1],.5*(d[0]+d[2])]:d,h=Math.max(1e-18,f*1e-4),g=Math.max(1e6,f*1e8);for(let e=0;e<3;e+=1)if(Math.abs(u[e])<1e-6){if(Math.abs(l[e])>m[e]){h=1/0;break}}else{let t=(-m[e]-l[e])/u[e],n=(m[e]-l[e])/u[e];if(t>n){let e=t;t=n,n=e}h=Math.max(h,t),g=Math.min(g,n)}return h<=g?h:1/0}function Ri(e,t=[]){let n=-1,r=1/0;for(let i=0;i<t.length;i+=1){let a=t[i],o=Li(e,{pos:a.pos,quat:Rt(a.rotDeg),scale:a.scale,shape:a.shape,innerRadiusRatio:a.innerRadiusRatio,customMesh:a.customMesh});o<r&&(r=o,n=i)}return n<0||!Number.isFinite(r)?{index:-1,dist:1/0,point:null}:{index:n,dist:r,point:[e.origin[0]+e.dir[0]*r,e.origin[1]+e.dir[1]*r,e.origin[2]+e.dir[2]*r]}}function zi(e,t=[]){return Ri(e,t).index}function Bi(e,t,{chartScaleM:n=1}={}){if(!e||!t||!Array.isArray(t.pos))return null;let r=Number.isFinite(n)&&n>0?n:1,i=e.localPos||[0,0,0],a=[i[0]*r,i[1]*r,i[2]*r],o=tt(t.quat||[0,0,0,1]),s=R(o,a),c=[t.pos[0]+s[0],t.pos[1]+s[1],t.pos[2]+s[2]],l=tt(I(o,e.localQuat||[0,0,0,1])),u=Array.isArray(e.scaleSi)?[...e.scaleSi]:[(e.scale?.[0]||.1)*r,(e.scale?.[1]||.1)*r,(e.scale?.[2]||.1)*r];return{pos:c,quat:l,scale:u,boundRSi:Math.max(1e-16,Math.hypot(u[0],u[1],u[2])),bodyPos:[t.pos[0],t.pos[1],t.pos[2]],intactFrac:Number.isFinite(t.intactFrac)?t.intactFrac:1}}function Vi(e,t,n,r,i=0,a=[]){if(!e)return null;let o=Number.isInteger(e.origPartIndex)?e.origPartIndex:t,s=a[o]||e,c=s?.scale||e.scale||[0x38d7ea4c68000,0x38d7ea4c68000,0x38d7ea4c68000],l=Math.max(1e-16,(c[0]+c[1]+c[2])/3),u=Array.isArray(e.initVel)?e.initVel:[0,0,0],d=Number.isFinite(i)?i:0;if(Array.isArray(n)&&n.length===1&&r){let n=Array.isArray(r.liveCorePosSiM)&&r.liveCorePosSiM.length>=3&&Number.isFinite(r.liveCorePosSiM[0])&&Number.isFinite(r.liveCorePosSiM[1])&&Number.isFinite(r.liveCorePosSiM[2]),i=Array.isArray(r.liveComSiM)&&r.liveComSiM.length>=3&&Number.isFinite(r.liveComSiM[0])&&Number.isFinite(r.liveComSiM[1])&&Number.isFinite(r.liveComSiM[2]);return{pos:n?[...r.liveCorePosSiM]:i?[...r.liveComSiM]:[(r.hydroOriginM?.[0]??e.pos?.[0]??0)+(u[0]||0)*d,(r.hydroOriginM?.[1]??e.pos?.[1]??0)+(u[1]||0)*d,(r.hydroOriginM?.[2]??e.pos?.[2]??0)+(u[2]||0)*d],boundRSi:Number.isFinite(r.liveRadiusM)&&r.liveRadiusM>0?Math.max(1e-16,r.liveRadiusM):l,initRSi:l,partIdx:o,name:s?.name||e.name||`Cloud ${t+1}`}}let f=Array.isArray(r?.liveComSiM)&&Array.isArray(r?.hydroOriginM)?[r.liveComSiM[0]-r.hydroOriginM[0]||0,r.liveComSiM[1]-r.hydroOriginM[1]||0,r.liveComSiM[2]-r.hydroOriginM[2]||0]:[0,0,0],p=Array.isArray(e.pos)?e.pos:[0,0,0];return{pos:[p[0]+f[0]+(u[0]||0)*d,p[1]+f[1]+(u[1]||0)*d,p[2]+f[2]+(u[2]||0)*d],boundRSi:l,initRSi:l,partIdx:o,name:s?.name||e.name||`Cloud ${t+1}`}}function Hi(e,{compiled:t,telemetry:n,parts:r=[],viewportH:i=720,minPickPx:a=22}={}){if(!e||!t)return null;let o=Number.isFinite(t.scaleChart?.chartScaleM)&&t.scaleChart.chartScaleM>0?t.scaleChart.chartScaleM:1,s=Array.isArray(n?.bodies)?n.bodies:[],c=Array.isArray(t.subPrims)?t.subPrims:[],l=Math.tan(.72*.5),u=Math.max(160,Number(i)||720),d=Math.max(4,Number(a)||22),f=u*.5/l,p=null,m=1/0,h=null,g=1/0,_=1/0,v=t=>{let n=t.pos[0]-e.origin[0],r=t.pos[1]-e.origin[1],i=t.pos[2]-e.origin[2],a=n*e.dir[0]+r*e.dir[1]+i*e.dir[2];if(!(a>Math.max(1e-18,t.boundRSi*.15)))return;let o=n-e.dir[0]*a,s=r-e.dir[1]*a,c=i-e.dir[2]*a,l=Math.hypot(o,s,c)/a*f;l<=d&&(l<g-1.5||Math.abs(l-g)<=1.5&&a<_)&&(g=l,_=a,h={...t,dist:a,point:[e.origin[0]+e.dir[0]*a,e.origin[1]+e.dir[1]*a,e.origin[2]+e.dir[2]*a]})};for(let t=0;t<c.length;t+=1){let n=c[t],i=s[n.bodyIdx];if(!i||Number.isFinite(i.intactFrac)&&i.intactFrac<.05)continue;let a=Bi(n,i,{chartScaleM:o});if(!a)continue;let l=Number.isInteger(n.origPartIndex)?n.origPartIndex:n.partIndex,u=r[l]||null,d={kind:`sub`,partIdx:l,bodyIdx:n.bodyIdx,subIdx:t,hydroIdx:-1,pos:a.pos,bodyPos:a.bodyPos,boundRSi:a.boundRSi,name:u?.name||n.partId||`Part ${l+1}`},f=Li(e,{pos:a.pos,quat:a.quat,scale:a.scale,shape:u?.shape||`Box`,innerRadiusRatio:u?.innerRadiusRatio??n.innerRatio??.65,customMesh:u?.customMesh||null});f<m?(m=f,p={...d,dist:f,point:[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f]}):v(d)}let y=Array.isArray(t.selfGravitatingHydroParts)?t.selfGravitatingHydroParts:[],b=n?.stellarHydro||null,x=Number.isFinite(n?.simTimeS)?n.simTimeS:0;for(let t=0;t<y.length;t+=1){let n=y[t],i=Vi(n,t,y,b,x,r);if(!i)continue;let a={kind:`hydro`,partIdx:i.partIdx,bodyIdx:-1,subIdx:c.length+t,hydroIdx:t,pos:i.pos,bodyPos:[...i.pos],boundRSi:i.boundRSi,name:i.name},o=[e.origin[0]-i.pos[0],e.origin[1]-i.pos[1],e.origin[2]-i.pos[2]],s=o[0]*e.dir[0]+o[1]*e.dir[1]+o[2]*e.dir[2],l=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-i.boundRSi*i.boundRSi,u=s*s-l,d=Math.max(1e-18,i.boundRSi*1e-4),f=u>=0?-s-Math.sqrt(u):1/0;f>d&&f<m?(m=f,p={...a,dist:f,point:[e.origin[0]+e.dir[0]*f,e.origin[1]+e.dir[1]*f,e.origin[2]+e.dir[2]*f]}):v(a)}let S=Array.isArray(t.icfHydroParts)?t.icfHydroParts:[],C=n?.icfHydro||null;for(let t=0;t<S.length;t+=1){let n=S[t],i=Number.isInteger(n.origPartIndex)?n.origPartIndex:-1,a=S.length===1&&Array.isArray(C?.liveComSiM)?[...C.liveComSiM]:[...n.pos],o=Math.max(1e-6,S.length===1&&Number.isFinite(C?.liveRadiusM)?C.liveRadiusM:n.boundRSi),s=i>=0?r[i]:null,l={kind:`icf`,partIdx:i,bodyIdx:-1,subIdx:c.length+y.length+t,icfIdx:t,pos:a,bodyPos:[...a],boundRSi:o,name:s?.name||n.name||`ICF Target`},u=[e.origin[0]-a[0],e.origin[1]-a[1],e.origin[2]-a[2]],d=u[0]*e.dir[0]+u[1]*e.dir[1]+u[2]*e.dir[2],f=u[0]*u[0]+u[1]*u[1]+u[2]*u[2]-o*o,h=d*d-f,g=Math.max(1e-18,o*1e-4),_=h>=0?-d-Math.sqrt(h):1/0;_>g&&_<m?(m=_,p={...l,dist:_,point:[e.origin[0]+e.dir[0]*_,e.origin[1]+e.dir[1]*_,e.origin[2]+e.dir[2]*_]}):v(l)}return p||h}function Ui(e,t,n,{prevDesiredTarget:r=null,smoothVel:i=null,timeConstantS:a=.085,velTimeConstantS:o=.075,minY:s=null,maxAbsCoord:c=1e26}={}){let l=Math.max(.001,Math.min(.1,Number.isFinite(n)?n:1/60)),u=Math.max(.015,Number(a)||.085),d=Math.max(.015,Number(o)||.075),f=1-Math.exp(-l/u),p=1-Math.exp(-l/d),m=[Number.isFinite(e?.[0])?e[0]:0,Number.isFinite(e?.[1])?e[1]:0,Number.isFinite(e?.[2])?e[2]:0],h=[Number.isFinite(t?.[0])?t[0]:m[0],Number.isFinite(t?.[1])?t[1]:m[1],Number.isFinite(t?.[2])?t[2]:m[2]],g=[Number.isFinite(i?.[0])?i[0]:0,Number.isFinite(i?.[1])?i[1]:0,Number.isFinite(i?.[2])?i[2]:0];if(Array.isArray(r)&&r.length>=3)for(let e=0;e<3;e+=1){let t=(h[e]-r[e])/l;Number.isFinite(t)&&(g[e]+=(t-g[e])*p)}else g[0]*=1-p,g[1]*=1-p,g[2]*=1-p;let _=[0,0,0];for(let e=0;e<3;e+=1){let t=m[e]+g[e]*l,n=t+(h[e]-t)*f;Number.isFinite(n)||(n=h[e]),n=Math.max(-c,Math.min(c,n)),_[e]=n}return s!==null&&Number.isFinite(s)&&(_[1]=Math.max(s,_[1])),{target:_,smoothVel:g}}var Wi=50;function Gi(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Ki(e){return e.map(e=>({...e,pos:[...e.pos],rotDeg:[...e.rotDeg],scale:[...e.scale],initVel:[...e.initVel],initAngVel:[...e.initAngVel],magnetizationT:[...e.magnetizationT],customMesh:e.customMesh?vt(e.customMesh):null}))}function qi(e,t){let n=R(Rt(e.rotDeg),t);return[e.pos[0]+n[0],e.pos[1]+n[1],e.pos[2]+n[2]]}function Ji(e,t){let n=Rt(e.rotDeg),r=rt(n);return{ro:R(r,[t.origin[0]-e.pos[0],t.origin[1]-e.pos[1],t.origin[2]-e.pos[2]]),rd:R(r,t.dir),q:n,invQ:r}}function Yi({viewportEl:e,getParts:t,setParts:n,getSelectedIdx:r,getMultiSelectedIndices:i,selectPartIndex:a,addCustomMeshPart:o,markAssemblyMutated:s,showToast:c,isBuildMode:l,signal:u}){let d=`body`,f=`move`,p=!1,m=!1,h=.22,g=`bell`,_=!1,v=[],y=null,b=null,x=null,S=null,C=null,w=[],ee=[],T=Gi(`div`,{id:`wings-ctx-menu`,className:`wings-ctx-menu hidden`,role:`menu`,"aria-label":`Wings3D Context Commands`});e.appendChild(T);let E=Gi(`div`,{id:`wings-modal-hud`,className:`wings-modal-hud hidden`,role:`status`}),te=Gi(`span`,{className:`wings-modal-label`}),D=Gi(`span`,{className:`wings-modal-val`}),O=Gi(`input`,{id:`wings-modal-num`,className:`wings-modal-num hidden`,type:`number`,step:`0.01`,"aria-label":`Exact numeric parameter`}),k=Gi(`span`,{className:`wings-modal-hint`},`LMB confirm · RMB/Esc cancel · Tab exact`),A=Gi(`button`,{className:`btn primary wings-mini-btn`,type:`button`},`Apply`),ne=Gi(`button`,{className:`btn wings-mini-btn`,type:`button`},`Cancel`);E.append(te,D,O,A,ne,k),e.appendChild(E);let j=document.getElementById(`wings-toolbar`),M=j?Array.from(j.querySelectorAll(`[data-wings-mode]`)):[],re=j?Array.from(j.querySelectorAll(`[data-wings-gizmo]`)):[],ie=document.getElementById(`btn-wings-wire`),ae=document.getElementById(`btn-wings-magnet`),oe=document.getElementById(`btn-wings-tweak`),se=document.getElementById(`btn-wings-undo`),ce=document.getElementById(`btn-wings-redo`),le=document.getElementById(`btn-wings-actions`),ue=document.getElementById(`btn-wings-convert`),de=document.getElementById(`sel-wings-prim`),fe=document.getElementById(`btn-add-wings-prim`),pe=document.getElementById(`wings-sel-status`);if(de){de.replaceChildren();for(let e of pt)de.appendChild(Gi(`option`,{value:e},e))}function me(){let e=t(),n=r();return n>=0&&n<e.length?e[n]:null}function he(e=me(),{silent:t=!1}={}){return e?e.shape===`CustomMesh`&&e.customMesh?e.customMesh:(ge(`Convert ${e.shape} to Editable Mesh`),e.customMesh=Sn(e),e.shape=`CustomMesh`,s({refreshInspector:!0,refreshList:!0}),t||c(`Converted ${e.name} to editable Wings3D mesh.`),e.customMesh):null}function ge(e=`Edit`){let n=t();w.push({label:e,parts:Ki(n),selectedIdx:r(),selMode:d,subSelection:[...v]}),w.length>Wi&&w.shift(),ee.length=0,N()}function _e(e){n(Ki(e.parts)),d=e.selMode||`body`,v=[...e.subSelection||[]],e.selectedIdx>=0&&e.selectedIdx<e.parts.length&&a(e.selectedIdx,{multi:!1}),s({refreshInspector:!0,refreshList:!0}),N()}function ve(){if(C&&Pe(),w.length===0)return c(`Nothing to undo.`),!1;let e=t();ee.push({label:`Redo`,parts:Ki(e),selectedIdx:r(),selMode:d,subSelection:[...v]});let n=w.pop();return _e(n),c(`Undo: ${n.label}`),!0}function be(){if(C&&Pe(),ee.length===0)return c(`Nothing to redo.`),!1;let e=t();return w.push({label:`Undo`,parts:Ki(e),selectedIdx:r(),selMode:d,subSelection:[...v]}),_e(ee.pop()),c(`Redo applied.`),!0}function N(){j&&j.classList.toggle(`hidden`,!l());for(let e of M){let t=e.dataset.wingsMode===d;e.classList.toggle(`active`,t),e.setAttribute(`aria-pressed`,t?`true`:`false`)}for(let e of re){let t=e.dataset.wingsGizmo===f;e.classList.toggle(`active`,t),e.setAttribute(`aria-pressed`,t?`true`:`false`)}if(ie?.classList.toggle(`active`,p),ie?.setAttribute(`aria-pressed`,p?`true`:`false`),ae?.classList.toggle(`active`,m),ae?.setAttribute(`aria-pressed`,m?`true`:`false`),oe?.classList.toggle(`active`,_),oe?.setAttribute(`aria-pressed`,_?`true`:`false`),se&&(se.disabled=w.length===0),ce&&(ce.disabled=ee.length===0),pe){let e=me();if(!e)pe.textContent=`No part selected · RMB menu`;else if(e.shape===`CustomMesh`&&e.customMesh){let t=_n(e.customMesh),n=d===`body`?1:v.length,r=e.customMesh.virtualMirrorPlane?` · Mirror`:``;pe.textContent=`${d.toUpperCase()} (${n}) · V:${t.V} E:${t.E} F:${t.F} χ:${t.eulerChi}${r}`}else pe.textContent=`${e.shape} · Switch to F/E/V to sculpt`}}function P(e){if(![`body`,`face`,`edge`,`vertex`].includes(e))return;C&&Me();let t=me();if(e!==`body`&&t){let n=he(t,{silent:!1});n&&(v=ze(n,d,e,v))}else e===`body`&&(v=t?[0]:[]);d=e,y=null,N()}function we(e){[`move`,`rotate`,`scale`].includes(e)&&(f=e,N())}function Ee(){T.classList.add(`hidden`),T.replaceChildren()}function Oe(){if(!C){E.classList.add(`hidden`);return}E.classList.remove(`hidden`),te.textContent=`${C.label}:`,D.textContent=C.unit===`°`?`${(C.currentVal*180/Math.PI).toFixed(1)}°`:C.unit===`x`?`${(1+C.currentVal).toFixed(3)}x`:`${C.currentVal.toFixed(3)} ${C.unit}`,O.classList.toggle(`hidden`,!C.numericOpen)}function F(e){if(!C)return;let t=me();if(!t||!t.customMesh){Pe();return}C.currentVal=e;let n=C.applyFn(C.baseMesh,C.baseSel,e);n&&n.mesh&&(t.customMesh=n.mesh,v=n.selection?[...n.selection]:[...C.baseSel],n.mode&&(d=n.mode),s({refreshInspector:!0,refreshList:!1})),Oe(),N()}function I({label:e,unit:t=`m`,scalePerPx:n=.0025,initialVal:r=.05,clientX:i=0,clientY:a=0,applyFn:o}){let s=me();if(!s)return;let c=he(s,{silent:!0});if(!c)return;C&&Me(),Ee();let l=vt(c),u=[...v];ge(e),C={label:e,unit:t,scalePerPx:n,initialVal:r,currentVal:r,baseMesh:l,baseSel:u,applyFn:o,startX:i,startY:a,numericOpen:!1},F(r)}function Me(){if(!C)return;let e=C.label;C=null,E.classList.add(`hidden`),s({refreshInspector:!0,refreshList:!0}),N(),c(`Applied ${e}.`)}function Pe(){if(!C)return;let e=me();e&&(e.customMesh=vt(C.baseMesh),v=[...C.baseSel]),w.length>0&&w.pop(),C=null,E.classList.add(`hidden`),s({refreshInspector:!0,refreshList:!0}),N(),c(`Cancelled operation.`)}function Ie(){C&&(C.numericOpen=!0,O.value=C.unit===`°`?(C.currentVal*180/Math.PI).toFixed(2):C.currentVal.toFixed(4),Oe(),O.focus(),O.select())}A.addEventListener(`click`,()=>Me(),{signal:u}),ne.addEventListener(`click`,()=>Pe(),{signal:u}),O.addEventListener(`input`,()=>{if(!C)return;let e=Number(O.value);Number.isFinite(e)&&F(C.unit===`°`?e*Math.PI/180:e)},{signal:u}),O.addEventListener(`keydown`,e=>{e.key===`Enter`?(e.preventDefault(),Me()):e.key===`Escape`&&(e.preventDefault(),Pe())},{signal:u});function Re(e,t){let n=me();if(!n){c(`Select a part first.`);return}let r=he(n,{silent:!0});if(!r)return;Ee(),ge(e);let i=t(r,v);i&&i.mesh?(n.customMesh=i.mesh,i.mode&&(d=i.mode),Array.isArray(i.selection)&&(v=[...i.selection]),s({refreshInspector:!0,refreshList:!0}),N(),c(i.description||e)):w.pop()}function Be(){return m?{enabled:!0,radius:h,profile:g}:null}function He(e,t){let n=me(),r=!!(n&&n.shape===`CustomMesh`&&n.customMesh),i=(n,r,i,a,o)=>[{label:`Normal`,run:()=>I({label:`${n} Normal`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`normal`)})},{label:`X Axis`,run:()=>I({label:`${n} X`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`x`)})},{label:`Y Axis`,run:()=>I({label:`${n} Y`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`y`)})},{label:`Z Axis`,run:()=>I({label:`${n} Z`,unit:r,scalePerPx:i,initialVal:a,clientX:e,clientY:t,applyFn:o(`z`)})}],a=()=>[{label:`Move ▸`,sub:i(`Move`,`m`,.0025,.04,e=>(t,n,r)=>Kt(t,{mode:d,selection:n,op:`move`,axis:e,amount:r,magnet:Be()}))},{label:`Rotate ▸`,sub:i(`Rotate`,`°`,.012,Math.PI/12,e=>(t,n,r)=>Kt(t,{mode:d,selection:n,op:`rotate`,axis:e,amount:r,magnet:Be()}))},{label:`Scale ▸`,sub:[{label:`Uniform`,run:()=>I({label:`Scale Uniform`,unit:`x`,scalePerPx:.005,initialVal:.15,clientX:e,clientY:t,applyFn:(e,t,n)=>Kt(e,{mode:d,selection:t,op:`scale`,axis:`uniform`,amount:n,magnet:Be()})})},{label:`Radial (Normal)`,run:()=>I({label:`Scale Radial`,unit:`x`,scalePerPx:.005,initialVal:.15,clientX:e,clientY:t,applyFn:(e,t,n)=>Kt(e,{mode:d,selection:t,op:`scale_radial`,axis:`normal`,amount:n,magnet:Be()})})},...i(`Scale`,`x`,.005,.15,e=>(t,n,r)=>Kt(t,{mode:d,selection:n,op:`scale`,axis:e,amount:r,magnet:Be()}))]}],s=()=>({label:`Select ▸`,sub:[{label:`Grow (+)`,run:()=>{r&&(v=bt(n.customMesh,d,v),N())}},{label:`Shrink (-)`,run:()=>{r&&(v=en(n.customMesh,d,v),N())}},{label:`Invert (Ctrl+I)`,run:()=>{r&&(v=Ut(n.customMesh,d,v),N())}},{label:`Similar`,run:()=>{r&&(v=Dt(n.customMesh,d,v),N())}},{sep:!0},{label:`Convert → Vertices (V)`,run:()=>P(`vertex`)},{label:`Convert → Edges (E)`,run:()=>P(`edge`)},{label:`Convert → Faces (F)`,run:()=>P(`face`)},{label:`Convert → Body (B)`,run:()=>P(`body`)}]});if(!n||d===`body`){let i=pt.map(e=>({label:e,run:()=>{Ee(),ge(`Add ${e}`),o(e,Ce(e,{sx:.16,sy:.16,sz:.16})),N()}})),s=[{header:n?`BODY: ${n.name}`:`WORKSHOP SCENE`},{label:`Add Wings3D Primitive ▸`,sub:i}];return n&&(r||s.push({label:`Convert to Editable Mesh`,run:()=>{Ee(),he(n),N()}}),s.push({sep:!0},...a(),{sep:!0},{label:`Smooth (Catmull-Clark) (S)`,run:()=>Re(`Catmull-Clark Smooth`,e=>ke(e,1))},{label:`Hollow / Shell`,run:()=>I({label:`Hollow Thickness`,unit:`m`,scalePerPx:5e-4,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>Ve(e,Math.max(.005,n))})},{label:`Flip / Mirror ▸`,sub:[`X`,`Y`,`Z`].map(e=>({label:`Mirror ${e}`,run:()=>Re(`Mirror ${e}`,t=>xe(t,e))}))},{label:`Freeze Virtual Mirror`,run:()=>Re(`Freeze Virtual Mirror`,e=>zt(e))},{sep:!0},{label:`Combine Multi-Selected`,run:()=>We()},{label:`Separate Disconnected Shells`,run:()=>Ke()},{label:`Auto-Smooth (45°)`,run:()=>Re(`Auto-Smooth`,e=>Te(e,45))},{label:`Put On Ground`,run:()=>Je()},{label:`Center Local Origin`,run:()=>Xe()})),s}return d===`face`?[{header:`FACE (${v.length} selected)`},{label:`Extrude (X) ▸`,sub:i(`Extrude`,`m`,.0025,.08,e=>(t,n,r)=>Tt(t,n,r,e))},{label:`Extrude Region ▸`,sub:i(`Extrude Region`,`m`,.0025,.08,e=>(t,n,r)=>dn(t,n,r,e))},{label:`Inset (I)`,run:()=>I({label:`Inset`,unit:`frac`,scalePerPx:.003,initialVal:.28,clientX:e,clientY:t,applyFn:(e,t,n)=>on(e,t,n,!0)})},{label:`Inset Region`,run:()=>I({label:`Inset Region`,unit:`frac`,scalePerPx:.003,initialVal:.25,clientX:e,clientY:t,applyFn:(e,t,n)=>on(e,t,n,!1)})},{label:`Bevel (K)`,run:()=>I({label:`Face Bevel`,unit:`m`,scalePerPx:.001,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>lt(e,t,n)})},{label:`Intrude (Hollow Shell)`,run:()=>I({label:`Intrude Wall`,unit:`m`,scalePerPx:5e-4,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>It(e,t,Math.max(.005,n))})},{label:`Bridge (2 Faces) (J)`,run:()=>Re(`Bridge Faces`,(e,t)=>st(e,t))},{label:`Bump`,run:()=>I({label:`Bump`,unit:`m`,scalePerPx:.002,initialVal:.05,clientX:e,clientY:t,applyFn:(e,t,n)=>dt(e,t,n)})},{label:`Lift (Hinge)`,run:()=>I({label:`Lift Angle`,unit:`°`,scalePerPx:.012,initialVal:Math.PI/6,clientX:e,clientY:t,applyFn:(e,t,n)=>ht(e,t,null,n)})},{label:`Flatten ▸`,sub:[`Normal`,`X`,`Y`,`Z`].map(e=>({label:e,run:()=>Re(`Flatten ${e}`,(t,n)=>Yt(t,n,e.toLowerCase()))}))},{sep:!0},...a(),{sep:!0},{label:`Tessellate ▸`,sub:[{label:`Triangulate`,run:()=>Re(`Triangulate`,(e,t)=>ln(e,t,`tri`))},{label:`Quadrangulate`,run:()=>Re(`Quadrangulate`,(e,t)=>ln(e,t,`quad`))}]},{label:`Mirror Across Face`,run:()=>Re(`Mirror Face`,(e,t)=>Qt(e,t))},{label:`Virtual Mirror on Face`,run:()=>Re(`Virtual Mirror`,(e,t)=>Ne(e,t[0]??0))},{label:`Dissolve`,run:()=>Re(`Face Dissolve`,(e,t)=>ye(e,t))},{label:`Collapse`,run:()=>Re(`Face Collapse`,(e,t)=>qe(e,t))},{sep:!0},s()]:d===`edge`?[{header:`EDGE (${v.length} selected)`},...a(),{sep:!0},{label:`Slide`,run:()=>I({label:`Edge Slide`,unit:`frac`,scalePerPx:.004,initialVal:.2,clientX:e,clientY:t,applyFn:(e,t,n)=>rn(e,t,n)})},{label:`Bevel (K)`,run:()=>I({label:`Edge Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>Ye(e,t,Math.max(.003,n))})},{label:`Cut ▸`,sub:[2,3,4,5,6].map(e=>({label:`Cut into ${e}`,run:()=>Re(`Edge Cut (${e})`,(t,n)=>je(t,n,e))}))},{label:`Connect (C)`,run:()=>Re(`Edge Connect`,(e,t)=>it(e,t,.5))},{label:`Loop Cut`,run:()=>I({label:`Loop Cut`,unit:`frac`,scalePerPx:.003,initialVal:.5,clientX:e,clientY:t,applyFn:(e,t,n)=>at(e,t,n)})},{sep:!0},{label:`Edge Loop (L)`,run:()=>{r&&(v=mn(n.customMesh,v),Ee(),N())}},{label:`Edge Ring (G)`,run:()=>{r&&(v=Ct(n.customMesh,v),Ee(),N())}},{label:`Circularise`,run:()=>Re(`Circularise`,(e,t)=>Dn(e,t,1))},{label:`Turn Diagonal`,run:()=>Re(`Edge Turn`,(e,t)=>Fe(e,t))},{label:`Hardness / Crease ▸`,sub:[{label:`Mark Hard`,run:()=>Re(`Hard Edge`,(e,t)=>Le(e,t,!0))},{label:`Mark Soft`,run:()=>Re(`Soft Edge`,(e,t)=>Le(e,t,!1))},{label:`Crease 1.0 (Sharp)`,run:()=>Re(`Crease 1.0`,(e,t)=>Ae(e,t,1))},{label:`Crease 0.5 (Semi)`,run:()=>Re(`Crease 0.5`,(e,t)=>Ae(e,t,.5))},{label:`Clear Crease`,run:()=>Re(`Clear Crease`,(e,t)=>Ae(e,t,0))}]},{label:`Dissolve (Backspace)`,run:()=>Re(`Edge Dissolve`,(e,t)=>nt(e,t))},{label:`Collapse`,run:()=>Re(`Edge Collapse`,(e,t)=>Se(e,t))},{sep:!0},s()]:[{header:`VERTEX (${v.length} selected)`},...a(),{sep:!0},{label:`Bevel (K)`,run:()=>I({label:`Vertex Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.03,clientX:e,clientY:t,applyFn:(e,t,n)=>Nt(e,t,Math.max(.003,n))})},{label:`Connect (C)`,run:()=>Re(`Vertex Connect`,(e,t)=>At(e,t))},{label:`Weld Selected`,run:()=>Re(`Vertex Weld`,(e,t)=>xn(e,t,1/0))},{label:`Inflate`,run:()=>I({label:`Inflate`,unit:`m`,scalePerPx:.001,initialVal:.025,clientX:e,clientY:t,applyFn:(e,t,n)=>wn(e,t,n)})},{label:`Tighten (Smooth)`,run:()=>I({label:`Tighten`,unit:`frac`,scalePerPx:.004,initialVal:.4,clientX:e,clientY:t,applyFn:(e,t,n)=>_t(e,t,n)})},{label:`Flatten ▸`,sub:[`Normal`,`X`,`Y`,`Z`].map(e=>({label:e,run:()=>Re(`Flatten ${e}`,(t,n)=>gn(t,n,e.toLowerCase()))}))},{label:`Dissolve (Backspace)`,run:()=>Re(`Vertex Dissolve`,(e,t)=>ft(e,t))},{sep:!0},s()]}function We(){Ee();let e=t(),n=i();if(n.length<2){c(`Shift-click 2+ parts in the Parts list to Combine.`);return}ge(`Combine Parts`);let r=e[n[0]],o=rt(Rt(r.rotDeg)),l=[];for(let t of n){let n=e[t],i=Sn(n),a=Rt(n.rotDeg),s=vt(i);s.verts=s.verts.map(e=>{let t=R(a,e);return R(o,[n.pos[0]+t[0]-r.pos[0],n.pos[1]+t[1]-r.pos[1],n.pos[2]+t[2]-r.pos[2]])}),l.push(s)}r.shape=`CustomMesh`,r.customMesh=Vt(l).mesh;let u=n.slice(1).sort((e,t)=>t-e);for(let t of u)e.splice(t,1);a(Math.min(n[0],e.length-1),{multi:!1}),s({refreshInspector:!0,refreshList:!0}),c(`Combined ${n.length} parts into one CustomMesh.`)}function Ke(){Ee();let e=me();if(!e||e.shape!==`CustomMesh`||!e.customMesh){c(`Select a CustomMesh with multiple shells.`);return}let t=L(e.customMesh);if(t.meshes.length<=1){c(`Mesh is a single connected shell.`);return}ge(`Separate Shells`),e.customMesh=t.meshes[0];for(let n=1;n<t.meshes.length;n+=1)o(`${e.name} Shell ${n+1}`,t.meshes[n],{material:e.material,isotope:e.isotope,pos:[...e.pos],rotDeg:[...e.rotDeg]});s({refreshInspector:!0,refreshList:!0}),c(`Separated into ${t.meshes.length} shells.`)}function Je(){Ee();let e=me();if(e){if(ge(`Put On Ground`),e.shape===`CustomMesh`&&e.customMesh){let t=Rt(e.rotDeg),n=1/0;for(let r of e.customMesh.verts){let i=R(t,r);e.pos[1]+i[1]<n&&(n=e.pos[1]+i[1])}Number.isFinite(n)&&(e.pos[1]=Math.max(.02,Number((e.pos[1]-n).toFixed(4))))}else{let{deltaY:t}=Ue(Sn(e));e.pos[1]=Math.max(.02,Number(t.toFixed(4)))}s({refreshInspector:!0,refreshList:!1}),c(`Placed on ground (y = 0).`)}}function Xe(){Ee();let e=me();if(!e)return;let t=he(e,{silent:!0});if(!t)return;ge(`Center Origin`);let n=Ge(t),r=R(Rt(e.rotDeg),n.offset);e.customMesh=n.mesh,e.pos=[Number((e.pos[0]+r[0]).toFixed(4)),Math.max(.02,Number((e.pos[1]+r[1]).toFixed(4))),Number((e.pos[2]+r[2]).toFixed(4))],s({refreshInspector:!0,refreshList:!1}),c(`Centered mesh origin to exact COM.`)}function Ze(e,t){e.replaceChildren();for(let n of t){if(n.sep){e.appendChild(Gi(`div`,{className:`wings-ctx-sep`,role:`separator`}));continue}if(n.header){e.appendChild(Gi(`div`,{className:`wings-ctx-hdr`},n.header));continue}if(Array.isArray(n.sub)){let t=Gi(`div`,{className:`wings-ctx-subwrap`}),r=Gi(`button`,{className:`wings-ctx-item has-sub`,type:`button`,role:`menuitem`},n.label),i=Gi(`div`,{className:`wings-ctx-submenu`});Ze(i,n.sub),r.addEventListener(`click`,e=>{e.stopPropagation(),t.classList.toggle(`open`)},{signal:u}),t.append(r,i),e.appendChild(t)}else{let t=Gi(`button`,{className:`wings-ctx-item`,type:`button`,role:`menuitem`},n.label);t.addEventListener(`click`,e=>{e.stopPropagation(),Ee(),n.run?.()},{signal:u}),e.appendChild(t)}}}function Qe(t,n){if(!l())return;if(C){Pe();return}Ze(T,He(t,n)),T.classList.remove(`hidden`);let r=e.getBoundingClientRect(),i=Math.min(220,r.width-16),a=Math.min(380,r.height-16),o=Math.max(8,Math.min(r.width-i-8,t-r.left)),s=Math.max(8,Math.min(r.height-a-8,n-r.top));T.style.left=`${o}px`,T.style.top=`${s}px`}function $e(e,{shiftKey:t=!1}={}){let n=me();if(!n||d===`body`)return!1;let r=n.shape===`CustomMesh`&&n.customMesh?n.customMesh:null;if(!r)return!1;let{ro:i,rd:a}=Ji(n,e),o=et(r,i,a,d,.035);if(!o)return t||(v=[]),N(),!1;let s=d===`face`?o.faceIdx:d===`edge`?o.edgeKey:o.vertIdx;if(t){let e=v.indexOf(s);e>=0?v.splice(e,1):v.push(s)}else v=[s];return N(),!0}function tt(e){if(!l()||d===`body`||C)return y=null,null;let t=me();if(!t||t.shape!==`CustomMesh`||!t.customMesh)return y=null,null;let{ro:n,rd:r}=Ji(t,e);return y=et(t.customMesh,n,r,d,.048),y}function ot(e,t=.16){if(!l()||d===`body`||C||!Array.isArray(e))return y=null,null;let n=me();if(!n||n.shape!==`CustomMesh`||!n.customMesh)return y=null,null;let r=R(rt(Rt(n.rotDeg)),[e[0]-n.pos[0],e[1]-n.pos[1],e[2]-n.pos[2]]);return y=yn(n.customMesh,r,d,t),y}function ct(e,t=.16,{shiftKey:n=!1}={}){let r=ot(e,t);if(!r)return!1;let i=d===`face`?r.faceIdx:d===`edge`?r.edgeKey:r.vertIdx;if(n){let e=v.indexOf(i);e>=0?v.splice(e,1):v.push(i)}else v.includes(i)||(v=[i]);return N(),!0}function ut(){let e=me();if(!e||e.shape!==`CustomMesh`||!e.customMesh)return null;let t=_n(e.customMesh),n=Rt(e.rotDeg),r=new Set,i=[0,0,0];if(d===`face`)for(let e of v){let n=t.faces[e];if(!n)continue;for(let e of n)r.add(e);let a=t.faceNormals[e];i[0]+=a[0],i[1]+=a[1],i[2]+=a[2]}else if(d===`edge`)for(let e of v){let n=t.edgeMap.get(e);if(n){if(r.add(n.v0),r.add(n.v1),n.f0>=0){let e=t.faceNormals[n.f0];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}if(n.f1>=0){let e=t.faceNormals[n.f1];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}}}else if(d===`vertex`){for(let e of v)if(!(e<0||e>=t.verts.length)){r.add(e);for(let n of t.vertFaces[e]){let e=t.faceNormals[n];i[0]+=e[0],i[1]+=e[1],i[2]+=e[2]}}}if(r.size===0)return null;let a=0,o=0,s=0;for(let n of r){let r=qi(e,t.verts[n]);a+=r[0],o+=r[1],s+=r[2]}let c=1/r.size,l=Math.hypot(i[0],i[1],i[2]),u=l>1e-6?[i[0]/l,i[1]/l,i[2]/l]:[0,1,0],f=R(n,u);return{center:[a*c,o*c,s*c],normal:f,normalLocal:u}}function mt(e,t){if(!C||C.numericOpen)return!1;let n=e-C.startX-(t-C.startY)*.35;return F(C.initialVal+n*C.scalePerPx),!0}function gt(){if(!l())return null;let e=me();if(!e)return null;let t=e.shape===`CustomMesh`&&e.customMesh?e.customMesh:null;if(!t&&!p)return null;let n=[],r=[],i=(e,t,r,i,a,o)=>{n.push(e[0],e[1],e[2],r,i,a,o,t[0],t[1],t[2],r,i,a,o)},a=(e,t,n,i,a,o,s)=>{r.push(e[0],e[1],e[2],i,a,o,s,t[0],t[1],t[2],i,a,o,s,n[0],n[1],n[2],i,a,o,s)};if(t){let n=_n(t),r=n.verts.map(t=>qi(e,t)),o=new Set(t.hardEdges||[]);if(p||d!==`body`)for(let e=0;e<n.edges.length;e+=1){let t=n.edges[e],a=o.has(t.key),s=r[t.v0],c=r[t.v1];a?i(s,c,.28,.85,1,.85):i(s,c,.65,.78,.85,.35)}let s=(t,o,s)=>{if(t<0||t>=n.faces.length)return;let c=R(Rt(e.rotDeg),n.faceNormals[t]),l=.0024,u=n.faces[t],d=De(n.verts,u);for(let[e,t,n]of d)a([r[e][0]+c[0]*l,r[e][1]+c[1]*l,r[e][2]+c[2]*l],[r[t][0]+c[0]*l,r[t][1]+c[1]*l,r[t][2]+c[2]*l],[r[n][0]+c[0]*l,r[n][1]+c[1]*l,r[n][2]+c[2]*l],o[0],o[1],o[2],o[3]);if(s){let e=.0032;for(let t=0;t<u.length;t+=1){let n=r[u[t]],a=r[u[(t+1)%u.length]];i([n[0]+c[0]*e,n[1]+c[1]*e,n[2]+c[2]*e],[a[0]+c[0]*e,a[1]+c[1]*e,a[2]+c[2]*e],s[0],s[1],s[2],s[3])}}};if(d===`face`){for(let e of v)s(e,[1,.56,.1,.56],[1,.88,.28,1]);y&&y.mode===`face`&&!v.includes(y.faceIdx)&&s(y.faceIdx,[.22,.98,.78,.44],[.45,1,.9,1])}let c=(e,t,n,r=.0022)=>{i(e,t,n[0],n[1],n[2],n[3]);for(let a of[[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r]])i([e[0]+a[0],e[1]+a[1],e[2]+a[2]],[t[0]+a[0],t[1]+a[1],t[2]+a[2]],n[0],n[1],n[2],n[3]*.85)};if(d===`edge`){for(let e of v){let t=n.edgeMap.get(e);t&&c(r[t.v0],r[t.v1],[1,.66,.1,1],.0026)}if(y&&y.mode===`edge`&&!v.includes(y.edgeKey)){let e=n.edgeMap.get(y.edgeKey);e&&c(r[e.v0],r[e.v1],[.25,.98,.8,1],.0022)}}if(d===`vertex`){let e=new Set(v),t=(e,t,n,r=0)=>{let o=[e[0]+t,e[1],e[2]],s=[e[0]-t,e[1],e[2]],c=[e[0],e[1]+t,e[2]],l=[e[0],e[1]-t,e[2]],u=[e[0],e[1],e[2]+t],d=[e[0],e[1],e[2]-t];i(s,o,n[0],n[1],n[2],n[3]),i(l,c,n[0],n[1],n[2],n[3]),i(d,u,n[0],n[1],n[2],n[3]),r>.01&&(a(c,o,u,n[0],n[1],n[2],r),a(c,u,s,n[0],n[1],n[2],r),a(c,s,d,n[0],n[1],n[2],r),a(c,d,o,n[0],n[1],n[2],r),a(l,u,o,n[0],n[1],n[2],r),a(l,s,u,n[0],n[1],n[2],r),a(l,d,s,n[0],n[1],n[2],r),a(l,o,d,n[0],n[1],n[2],r))};for(let n=0;n<r.length;n+=1)e.has(n)?t(r[n],.017,[1,.68,.1,1],.82):y&&y.mode===`vertex`&&y.vertIdx===n?t(r[n],.015,[.24,.98,.8,1],.72):t(r[n],.0085,[.85,.92,1,.72],.32)}if(b&&b.active&&b.startWorld&&b.curWorld){let e=b.startWorld,t=b.curWorld;c(e,t,[1,.88,.22,1],.0024);let n=.016;for(let e=0;e<12;e+=1){let r=e/12*Math.PI*2,a=(e+1)/12*Math.PI*2;i([t[0]+Math.cos(r)*n,t[1]+Math.sin(r)*n,t[2]],[t[0]+Math.cos(a)*n,t[1]+Math.sin(a)*n,t[2]],1,.86,.24,.95)}}if(x&&x.active&&x.originWorld&&x.axisDirWorld){let e=x.originWorld,t=x.axisDirWorld,n=x.color||[.24,.96,1,.95],r=.55;c([e[0]-t[0]*r,e[1]-t[1]*r,e[2]-t[2]*r],[e[0]+t[0]*r,e[1]+t[1]*r,e[2]+t[2]*r],n,.002);let a=Math.abs(t[1])<.9?[0,1,0]:[1,0,0],o=[a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]],s=Math.hypot(o[0],o[1],o[2])||1,l=[o[0]/s,o[1]/s,o[2]/s],u=[t[1]*l[2]-t[2]*l[1],t[2]*l[0]-t[0]*l[2],t[0]*l[1]-t[1]*l[0]];for(let r=-.4;r<=.401;r+=.05){let a=Math.abs(Math.round(r*10)-r*10)<.05,o=a?.016:.008,s=[e[0]+t[0]*r,e[1]+t[1]*r,e[2]+t[2]*r];i([s[0]-l[0]*o,s[1]-l[1]*o,s[2]-l[2]*o],[s[0]+l[0]*o,s[1]+l[1]*o,s[2]+l[2]*o],n[0],n[1],n[2],a?.92:.55)}let d=Number(x.deltaM)||0,f=[e[0]+t[0]*d,e[1]+t[1]*d,e[2]+t[2]*d],p=.022;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,n=(e+1)/12*Math.PI*2;i([f[0]+(l[0]*Math.cos(t)+u[0]*Math.sin(t))*p,f[1]+(l[1]*Math.cos(t)+u[1]*Math.sin(t))*p,f[2]+(l[2]*Math.cos(t)+u[2]*Math.sin(t))*p],[f[0]+(l[0]*Math.cos(n)+u[0]*Math.sin(n))*p,f[1]+(l[1]*Math.cos(n)+u[1]*Math.sin(n))*p,f[2]+(l[2]*Math.cos(n)+u[2]*Math.sin(n))*p],1,.88,.22,1)}}if(t.virtualMirrorPlane){let{normal:r,d:o}=t.virtualMirrorPlane,s=[r[0]*o,r[1]*o,r[2]*o],l=Math.abs(r[1])<.9?[0,1,0]:[1,0,0],u=[l[1]*r[2]-l[2]*r[1],l[2]*r[0]-l[0]*r[2],l[0]*r[1]-l[1]*r[0]],d=Math.hypot(...u)||1;u[0]/=d,u[1]/=d,u[2]/=d;let f=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]],p=.44,m=(t,n)=>qi(e,[s[0]+u[0]*t+f[0]*n,s[1]+u[1]*t+f[1]*n,s[2]+u[2]*t+f[2]*n]),h=[m(-.44,-.44),m(p,-.44),m(p,p),m(-.44,p)];a(h[0],h[1],h[2],.16,.88,1,.2),a(h[0],h[2],h[3],.16,.88,1,.2);for(let e=0;e<4;e+=1)c(h[e],h[(e+1)%4],[.28,.96,1,.96],.0018);for(let e=1;e<6;e+=1){let t=-.44+e/6*(2*p),n=e===3?.65:.34;i(m(t,-.44),m(t,p),.28,.96,1,n),i(m(-.44,t),m(p,t),.28,.96,1,n)}let g=e=>{let t=e[0]*r[0]+e[1]*r[1]+e[2]*r[2]-o;return[e[0]-2*t*r[0],e[1]-2*t*r[1],e[2]-2*t*r[2]]},_=n.verts.map(t=>qi(e,g(t)));for(let e=0;e<n.edges.length;e+=1){let t=n.edges[e];i(_[t.v0],_[t.v1],.24,.94,.96,.58)}}if(m&&d!==`body`&&h>.01){let t=ut()?.center||(y?.point?qi(e,y.point):e.pos),n=h,r=g===`spike`?[.78,.42,1,.92]:g===`straight`?[.34,.78,1,.9]:g===`dome`?[.22,.62,1,.95]:[.36,.56,1,.95],a=(e,n,r)=>{for(let a=0;a<28;a+=1){let o=a/28*Math.PI*2,s=(a+1)/28*Math.PI*2,c=r=>{let i=Math.cos(r)*e,a=Math.sin(r)*e;return n===0?[t[0]+i,t[1],t[2]+a]:n===1?[t[0]+i,t[1]+a,t[2]]:[t[0],t[1]+i,t[2]+a]};i(c(o),c(s),r[0],r[1],r[2],r[3])}};a(n,0,r),a(n,1,r),a(n,2,r),a(n*.5,0,[r[0],r[1],r[2],.48])}}if(S&&Array.isArray(S.pos)){let e=S.pos;i(e,[e[0],.004,e[2]],.3,.96,.78,.9);let t=.45;i([e[0]-t,.004,e[2]],[e[0]+t,.004,e[2]],1,.42,.36,.72),i([e[0],.004,e[2]-t],[e[0],.004,e[2]+t],.36,.72,1,.72);let n=.04;for(let t=0;t<16;t+=1){let r=t/16*Math.PI*2,a=(t+1)/16*Math.PI*2;i([e[0]+Math.cos(r)*n,.004,e[2]+Math.sin(r)*n],[e[0]+Math.cos(a)*n,.004,e[2]+Math.sin(a)*n],.3,.98,.8,.95)}}if(f===`rotate`||f===`scale`){let t=e.pos,n=.34,r=[[.96,.32,.32,.85],[.28,.92,.56,.85],[.3,.66,.98,.85]];for(let e=0;e<3;e+=1){let a=r[e];for(let r=0;r<28;r+=1){let o=r/28*Math.PI*2,s=(r+1)/28*Math.PI*2,c=r=>{let i=Math.cos(r)*n,a=Math.sin(r)*n;return e===0?[t[0],t[1]+i,t[2]+a]:e===1?[t[0]+i,t[1],t[2]+a]:[t[0]+i,t[1]+a,t[2]]};(f===`rotate`||r%2==0)&&i(c(o),c(s),a[0],a[1],a[2],a[3])}}}return n.length===0&&r.length===0?null:{lines:new Float32Array(n),tris:new Float32Array(r)}}for(let e of M)e.addEventListener(`click`,()=>P(e.dataset.wingsMode),{signal:u});for(let e of re)e.addEventListener(`click`,()=>we(e.dataset.wingsGizmo),{signal:u});return ie?.addEventListener(`click`,()=>{p=!p,N()},{signal:u}),ae?.addEventListener(`click`,()=>{m=!m,N(),c(m?`Magnet soft-selection ON (r=${h.toFixed(2)}m)`:`Magnet soft-selection OFF`)},{signal:u}),oe?.addEventListener(`click`,()=>{_=!_,N(),c(_?`Tweak mode ON: drag sub-elements directly.`:`Tweak mode OFF.`)},{signal:u}),se?.addEventListener(`click`,()=>ve(),{signal:u}),ce?.addEventListener(`click`,()=>be(),{signal:u}),ue?.addEventListener(`click`,()=>{let e=me();if(!e){c(`Select a part first.`);return}he(e),N()},{signal:u}),fe?.addEventListener(`click`,()=>{let e=de?.value||`Cube`;ge(`Add ${e}`),o(e,Ce(e,{sx:.16,sy:.16,sz:.16})),N()},{signal:u}),le?.addEventListener(`click`,e=>{e.stopPropagation();let t=le.getBoundingClientRect();Qe(t.left,t.bottom+4)},{signal:u}),document.addEventListener(`pointerdown`,e=>{!T.classList.contains(`hidden`)&&!T.contains(e.target)&&e.target!==le&&Ee()},{signal:u}),window.addEventListener(`keydown`,t=>{if(!l())return;let n=document.activeElement,r=String(n?.tagName||``).toUpperCase();if(r===`INPUT`||r===`TEXTAREA`||r===`SELECT`||n?.isContentEditable)return;let i=t.key.toLowerCase();if((t.ctrlKey||t.metaKey)&&i===`z`&&!t.shiftKey){t.preventDefault(),ve();return}if((t.ctrlKey||t.metaKey)&&(i===`y`||i===`z`&&t.shiftKey)){t.preventDefault(),be();return}if((t.ctrlKey||t.metaKey)&&i===`i`){t.preventDefault();let e=me();e?.shape===`CustomMesh`&&e.customMesh&&(v=Ut(e.customMesh,d,v),N());return}if(C){if(t.key===`Tab`){t.preventDefault(),Ie();return}if(t.key===`Enter`){t.preventDefault(),Me();return}if(t.key===`Escape`){t.preventDefault(),Pe();return}}if(t.ctrlKey||t.metaKey||t.altKey)return;if(i===`b`){P(`body`);return}if(i===`f`){P(`face`);return}if(i===`e`){P(`edge`);return}if(i===`v`){P(`vertex`);return}if(i===`w`){p=!p,N();return}if(i===`m`){m=!m,N();return}if(i===`t`){_=!_,N();return}if(t.key===`Escape`){Ee(),v=[],N();return}let a=me();if(!a)return;let o=e.getBoundingClientRect(),s=o.left+o.width*.5,c=o.top+o.height*.5;i===`s`&&d===`body`?Re(`Catmull-Clark Smooth`,e=>ke(e,1)):i===`x`&&d===`face`&&v.length>0?I({label:`Extrude Normal`,unit:`m`,scalePerPx:.0025,initialVal:.08,clientX:s,clientY:c,applyFn:(e,t,n)=>Tt(e,t,n,`normal`)}):i===`i`&&d===`face`&&v.length>0?I({label:`Inset`,unit:`frac`,scalePerPx:.003,initialVal:.28,clientX:s,clientY:c,applyFn:(e,t,n)=>on(e,t,n,!0)}):i===`j`&&d===`face`&&v.length===2?Re(`Bridge Faces`,(e,t)=>st(e,t)):i===`k`&&v.length>0?d===`face`?I({label:`Face Bevel`,unit:`m`,scalePerPx:.001,initialVal:.03,clientX:s,clientY:c,applyFn:(e,t,n)=>lt(e,t,n)}):d===`edge`?I({label:`Edge Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.025,clientX:s,clientY:c,applyFn:(e,t,n)=>Ye(e,t,Math.max(.003,n))}):d===`vertex`&&I({label:`Vertex Bevel`,unit:`m`,scalePerPx:8e-4,initialVal:.03,clientX:s,clientY:c,applyFn:(e,t,n)=>Nt(e,t,Math.max(.003,n))}):i===`l`&&d===`edge`&&a.customMesh?(v=mn(a.customMesh,v),N()):i===`g`&&d===`edge`&&a.customMesh?(v=Ct(a.customMesh,v),N()):i===`c`&&v.length>0?d===`edge`?Re(`Edge Connect`,(e,t)=>it(e,t,.5)):d===`vertex`&&Re(`Vertex Connect`,(e,t)=>At(e,t)):(t.key===`+`||t.key===`=`)&&a.customMesh?(v=bt(a.customMesh,d,v),N()):t.key===`-`&&a.customMesh?(v=en(a.customMesh,d,v),N()):t.key===`Backspace`&&v.length>0&&(t.preventDefault(),d===`edge`?Re(`Edge Dissolve`,(e,t)=>nt(e,t)):d===`face`?Re(`Face Dissolve`,(e,t)=>ye(e,t)):d===`vertex`&&Re(`Vertex Dissolve`,(e,t)=>ft(e,t)))},{signal:u}),N(),{getSelectionMode:()=>d,getGizmoMode:()=>f,getSubSelection:()=>[...v],setSubSelection:e=>{v=Array.isArray(e)?[...e]:[],N()},setSelectionMode:P,setGizmoMode:we,isModalActive:()=>!!C,isTweakEnabled:()=>_,isWireframeEnabled:()=>p,setWireframeEnabled:e=>{p=!!e,N()},isMagnetEnabled:()=>m,getMagnetState:()=>({enabled:m,radius:h,profile:g}),setMagnetState:({enabled:e,radius:t,profile:n}={})=>{e!==void 0&&(m=!!e),Number.isFinite(t)&&(h=Math.max(.06,Math.min(1.2,Number(t)))),n&&[`dome`,`bell`,`straight`,`spike`].includes(n)&&(g=n),N()},cycleMagnetMode:()=>{let e=[null,`dome`,`bell`,`straight`,`spike`],t=m?g:null,n=e[(e.indexOf(t)+1)%e.length];return n?(m=!0,g=n):m=!1,N(),{enabled:m,radius:h,profile:g}},getUndoDepth:()=>w.length,getRedoDepth:()=>ee.length,pushUndoSnapshot:ge,undo:ve,redo:be,openContextMenu:Qe,hideContextMenu:Ee,pickSubElement:$e,pickSubElementByPoint:ct,updateHoverSubElement:tt,updateHoverSubElementPoint:ot,getHoverHit:()=>y,getSubSelectionWorldFrame:ut,setVrTweakVisual:e=>{b=e||null},setVrModalVisual:e=>{x=e||null},setVrSnapGuides:e=>{S=e||null},handleModalPointerMove:mt,commitModalOp:Me,cancelModalOp:Pe,runImmediateOp:Re,startModalOp:I,ensureEditableMesh:he,buildOverlayGeometry:gt,syncToolbarUi:N,onPartSelectionChanged:()=>{C&&Pe(),v=[],y=null,N()},dispose:()=>{Ee(),T.remove(),E.remove()}}}var Xi=`ulg.workshop.full-law-graph-modal.v1`,Zi=`http://www.w3.org/2000/svg`;function B(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Qi(e,t={},n=null){let r=document.createElementNS(Zi,e);for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function $i({getFullLawGraph:e,getAssemblyParts:t,onOpenChange:n=null,signal:r=null}){let i=!1,a=`em-mhd`,o=-1,s=`all`,c=null,l=0,u=B(`div`,{id:`ws-law-modal-backdrop`,className:`ws-law-modal-backdrop hidden`,"aria-hidden":`true`}),d=B(`div`,{id:`ws-law-modal`,className:`ws-law-modal hidden`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`ws-law-modal-title`}),f=B(`div`,{className:`ws-law-modal-head`}),p=B(`div`,{className:`ws-law-modal-title-wrap`}),m=B(`h2`,{id:`ws-law-modal-title`,className:`ws-law-modal-title`},`ULG UNIVERSAL LAW GRAPH — ALL 19 LAW FAMILIES`),h=B(`div`,{id:`ws-law-modal-sub`,className:`ws-law-modal-sub`},`Whole Assembly · 0/19 Active`);p.append(m,h);let g=B(`div`,{className:`ws-law-modal-controls`}),_=B(`label`,{className:`ws-law-scope-wrap`});_.appendChild(B(`span`,{className:`ws-law-ctrl-lbl`},`Scope`));let v=B(`select`,{id:`ws-law-scope-sel`,"aria-label":`Law Graph Entity Scope`});_.appendChild(v);let y=B(`div`,{className:`ws-law-filter-group`,role:`group`,"aria-label":`Filter Law Families`}),b=[{id:`all`,label:`All 19`},{id:`active`,label:`Active`},{id:`scene`,label:`Scene`},{id:`dormant`,label:`Dormant`}],x=new Map;for(let e of b){let t=B(`button`,{type:`button`,className:`btn ws-law-filter-btn${e.id===`all`?` active`:``}`,"data-law-filter":e.id,"aria-pressed":e.id===`all`?`true`:`false`},e.label);t.addEventListener(`click`,()=>{s=e.id;for(let[e,t]of x.entries()){let n=e===s;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}M({force:!0})},r?{signal:r}:void 0),x.set(e.id,t),y.appendChild(t)}let S=B(`button`,{id:`ws-law-modal-close`,className:`btn danger`,type:`button`,"aria-label":`Close Universal Law Graph Window`},`✕ Close`);g.append(_,y,S),f.append(p,g);let C=B(`div`,{className:`ws-law-modal-legend`}),w=(e,t)=>{let n=B(`span`,{className:`ws-law-legend-item`});n.append(B(`i`,{className:`lg-dot ${e}`}),document.createTextNode(t)),C.appendChild(n)};w(`active`,`Active (Executing on GPU)`),w(`wake`,`Dynamic Wake (Runtime Triggered)`),w(`scene`,`Scene Active (Coupled Elsewhere)`),w(`armed`,`Armed (0 Passes Until Trigger)`),w(`dormant`,`Dormant (0 GPU Passes)`);let ee=B(`span`,{id:`ws-law-scale-note`,className:`ws-law-scale-note`},``);C.appendChild(ee);let T=B(`div`,{className:`ws-law-modal-body`}),E=B(`div`,{className:`ws-law-canvas-pane`}),te=Qi(`svg`,{id:`ws-full-law-graph-svg`,class:`ws-full-law-graph-svg`,viewBox:`0 0 1160 620`,role:`img`,"aria-label":`Full 19-Family ULG Universal Law Graph DAG`});E.appendChild(te);let D=B(`aside`,{className:`ws-law-detail-pane`,"aria-label":`Selected Law Family Details`});T.append(E,D),d.append(f,C,T),document.body.append(u,d);let O=``;function k(){let e=typeof t==`function`&&t()||[],n=e.map((e,t)=>`${t}:${e?.id||``}:${e?.name||``}:${e?.material||``}`).join(`|`);if(n===O&&v.options.length>0){v.value=String(o);return}O=n,o>=e.length&&(o=-1),v.replaceChildren(),v.appendChild(B(`option`,{value:`-1`},`Whole Assembly (${e.length} parts)`)),e.forEach((e,t)=>{let n=e.isotope||e.material||``;v.appendChild(B(`option`,{value:String(t)},`#${t+1} ${e.name||e.shape} (${n})`))}),v.value=String(o)}v.addEventListener(`change`,()=>{let e=Math.trunc(Number(v.value));o=Number.isInteger(e)&&e>=0?e:-1,M({force:!0})},r?{signal:r}:void 0);function A(e){if(D.replaceChildren(),!e?.nodes?.length)return;let t=e.nodes.find(e=>e.id===a)||null;t||(t=e.nodes.find(e=>e.dynamicWake)||e.nodes.find(e=>e.activeForEntity&&e.tier>=1)||e.nodes[0],a=t.id);let n=B(`div`,{className:`ws-law-detail-hdr`});n.appendChild(B(`div`,{className:`ws-law-detail-title`},t.label));let r=B(`div`,{className:`ws-law-detail-pills`}),i=t.status===`active`?`ACTIVE`:t.status===`scene`?`SCENE`:t.armed?`ARMED`:`DORMANT`,o=t.armed?`armed`:t.status;if(r.appendChild(B(`span`,{className:`law-status-pill ${o}`},i)),t.dynamicWake&&r.appendChild(B(`span`,{className:`law-status-pill wake`},`⚡ DYNAMIC WAKE`)),n.appendChild(r),D.appendChild(n),D.appendChild(B(`div`,{className:`ws-law-detail-tier`},t.tierLabel||`Tier ${t.tier}`)),t.operatorId){let e=B(`div`,{className:`ws-law-op-row`});e.append(B(`span`,{className:`tel-k`},`Canonical GPU Operator`),B(`code`,{className:`ws-law-code`},t.operatorId)),D.appendChild(e)}if(t.equation){let e=B(`div`,{className:`ws-law-eq-box`});e.append(B(`span`,{className:`tel-k`},`Governing Physical Law`),B(`div`,{className:`ws-law-eq`},t.equation)),D.appendChild(e)}if(D.appendChild(B(`div`,{className:`ws-law-detail-reason`},t.reason||``)),Array.isArray(t.metrics)&&t.metrics.length>0){let e=B(`div`,{className:`law-metrics-grid`});for(let n of t.metrics){let t=B(`div`,{className:`law-metric-cell`});t.append(B(`span`,{className:`tel-k`},n.k),B(`span`,{className:`tel-v`,style:`font-size:10.5px;`},n.v)),e.appendChild(t)}D.appendChild(e)}let s=new Map(e.nodes.map(e=>[e.id,e])),c=(e.edges||[]).filter(e=>e.to===t.id).map(e=>s.get(e.from)).filter(Boolean),l=(e.edges||[]).filter(e=>e.from===t.id).map(e=>s.get(e.to)).filter(Boolean),u=(e,t)=>{if(t.length===0)return;let n=B(`div`,{className:`ws-law-links-sec`});n.appendChild(B(`div`,{className:`tel-k`},e));let r=B(`div`,{className:`ws-law-links-wrap`});for(let e of t){let t=B(`button`,{type:`button`,className:`btn ws-law-link-chip ${e.status}`},e.shortLabel||e.label);t.addEventListener(`click`,()=>{a=e.id,M({force:!0})}),r.appendChild(t)}n.appendChild(r),D.appendChild(n)};u(`Upstream Physical Drivers`,c),u(`Downstream Coupled Laws`,l)}function ne(e){return s===`all`?!0:s===`active`?e.status===`active`:s===`scene`?e.status===`active`||e.status===`scene`:s===`dormant`?e.status===`dormant`:!0}function j(e){te.replaceChildren();let t=new Map(e.nodes.map(e=>[e.id,e])),n=Qi(`defs`),r=(e,t)=>{let r=Qi(`marker`,{id:e,viewBox:`0 0 10 10`,refX:`8.5`,refY:`5`,markerWidth:`6`,markerHeight:`6`,orient:`auto-start-reverse`});r.appendChild(Qi(`path`,{d:`M 0 1 L 10 5 L 0 9 z`,class:t})),n.appendChild(r)};r(`ws-lg-arr-active`,`ws-lg-arr active`),r(`ws-lg-arr-scene`,`ws-lg-arr scene`),r(`ws-lg-arr-dormant`,`ws-lg-arr dormant`),te.appendChild(n);let i=Qi(`g`,{class:`ws-lg-tiers`}),o=Array.isArray(e.tiers)?e.tiers:[];for(let e of o){let t=e.y-48,n=e.tier===4?92:108;i.appendChild(Qi(`rect`,{class:`ws-lg-tier-band tier-${e.tier}`,x:`10`,y:String(t),width:`1140`,height:String(n),rx:`8`})),i.appendChild(Qi(`text`,{class:`ws-lg-tier-lbl`,x:`20`,y:String(t+14)},e.label))}te.appendChild(i);let s=Qi(`g`,{class:`ws-lg-edges`});for(let n of e.edges||[]){let e=t.get(n.from),r=t.get(n.to);if(!e||!r)continue;let i=n.from===a||n.to===a,o=Math.abs(e.y-r.y)<1,c=``;if(o){let t=r.x>=e.x?1:-1,n=e.x+198*.5*t,i=r.x-198*.5*t,a=e.y-14;c=`M ${n} ${e.y} Q ${(n+i)*.5} ${a}, ${i} ${r.y}`}else{let t=r.y>e.y,n=e.x,i=e.y+(t?62*.5:-62*.5),a=r.x,o=r.y+(t?-62*.5:62*.5),s=i+(o-i)*.5;c=`M ${n} ${i} C ${n} ${s}, ${a} ${s}, ${a} ${o}`}let l=`ws-lg-edge${n.active?` active`:n.sceneActive?` scene`:``}${i?` focused`:``}`,u=n.active?`url(#ws-lg-arr-active)`:n.sceneActive?`url(#ws-lg-arr-scene)`:`url(#ws-lg-arr-dormant)`;s.appendChild(Qi(`path`,{class:l,d:c,"marker-end":u}))}te.appendChild(s);let c=Qi(`g`,{class:`ws-lg-nodes`});for(let t of e.nodes){let e=!ne(t),n=Qi(`g`,{class:[`ws-lg-node`,t.status,t.armed?`armed`:``,t.dynamicWake?`wake`:``,t.id===a?`selected`:``,e?`dimmed`:``].filter(Boolean).join(` `),"data-full-law-node-id":t.id,"data-law-status":t.status,"data-law-wake":t.dynamicWake?`1`:`0`,tabindex:`0`,role:`button`,"aria-label":`${t.label}: ${t.status}${t.dynamicWake?` (dynamic wake)`:``}`});n.appendChild(Qi(`rect`,{class:`ws-lg-node-box`,x:t.x-198*.5,y:t.y-62*.5,width:198,height:62,rx:`8`}));let r=t.dynamicWake?`wake`:t.armed?`armed`:t.status;n.appendChild(Qi(`circle`,{class:`ws-lg-node-dot ${r}`,cx:t.x-198*.5+12,cy:t.y-62*.5+14,r:`4`})),t.dynamicWake?(n.appendChild(Qi(`rect`,{class:`ws-lg-wake-pill`,x:t.x+198*.5-48,y:t.y-62*.5+5,width:`42`,height:`14`,rx:`4`})),n.appendChild(Qi(`text`,{class:`ws-lg-wake-txt`,x:t.x+198*.5-27,y:t.y-62*.5+15},`WAKE`))):t.armed&&n.appendChild(Qi(`text`,{class:`ws-lg-armed-txt`,x:t.x+198*.5-8,y:t.y-62*.5+15},`ARMED`)),n.appendChild(Qi(`text`,{class:`ws-lg-node-title`,x:t.x-198*.5+22,y:t.y-62*.5+18},String(t.shortLabel||t.label).slice(0,18))),n.appendChild(Qi(`text`,{class:`ws-lg-node-sub`,x:t.x-198*.5+10,y:t.y+4},String(t.summary||`Dormant`).slice(0,26))),n.appendChild(Qi(`text`,{class:`ws-lg-node-op`,x:t.x-198*.5+10,y:t.y+20},String(t.operatorId||``).slice(0,28))),n.addEventListener(`click`,()=>{a=t.id,M({force:!0})}),n.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),a=t.id,M({force:!0}))}),c.appendChild(n)}te.appendChild(c)}function M({force:t=!1,tel:n=null}={}){if(!i&&!t)return c;let r=typeof performance<`u`?performance.now():Date.now();if(!t&&r-l<180)return c;l=r,k();let a=typeof e==`function`?e(o,n):null;if(!a)return null;c=a;let s=a.dynamicWakeCount>0?` · ⚡ ${a.dynamicWakeCount} Dynamic Wake`:``;h.textContent=`${a.entityLabel||`Whole Assembly`} · ${a.activeCount}/${a.totalCount} Active (${a.sceneActiveCount} Scene)${s}`,ee.textContent=a.scaleRegimeNote||``;let u=a.nodes.filter(e=>e.status===`active`).length,d=a.nodes.filter(e=>e.status===`active`||e.status===`scene`).length,f=a.nodes.filter(e=>e.status===`dormant`).length;return x.has(`all`)&&(x.get(`all`).textContent=`All (${a.totalCount})`),x.has(`active`)&&(x.get(`active`).textContent=`Active (${u})`),x.has(`scene`)&&(x.get(`scene`).textContent=`Scene (${d})`),x.has(`dormant`)&&(x.get(`dormant`).textContent=`Dormant (${f})`),j(a),A(a),a}function re(e,{focusNodeId:t=null,partIdx:r=void 0}={}){return i=!!e,r!==void 0&&(o=Number.isInteger(r)&&r>=0?r:-1),t&&(a=String(t)),d.classList.toggle(`hidden`,!i),u.classList.toggle(`hidden`,!i),u.setAttribute(`aria-hidden`,i?`false`:`true`),i&&(M({force:!0}),S.focus?.({preventScroll:!0})),typeof n==`function`&&n(i),i}return S.addEventListener(`click`,()=>re(!1),r?{signal:r}:void 0),u.addEventListener(`click`,()=>re(!1),r?{signal:r}:void 0),window.addEventListener(`keydown`,e=>{i&&e.key===`Escape`&&(e.preventDefault(),re(!1))},r?{signal:r}:void 0),Object.freeze({schema:Xi,isOpen:()=>i,open:(e={})=>re(!0,e),close:()=>re(!1),toggle:(e={})=>re(!i,e),selectNode:e=>{a=String(e),i&&M({force:!0})},setScopePartIdx:e=>{o=Number.isInteger(e)&&e>=0?e:-1,i&&M({force:!0})},refresh:M,getLastGraph:()=>c,dispose(){i=!1;try{d.remove()}catch{}try{u.remove()}catch{}}})}var ea=`ulg.workshop.peercompute-multiplayer.v1`,ta=`bench:shared-main`,na=Object.freeze([`./peercompute-relay.json`,`./relay-config.json`,`./net-config.json`]),ra=Object.freeze({bootstrapPeers:Object.freeze([`/dns4/secretworkshop.net/tcp/443/wss/p2p/12D3KooWG27Q2pJ8X8v9wA3xF6x4sM3sW7v8M3W9b4N7Q2pJ8X8v`]),pubsubType:`gossipsub`,gossipsub:Object.freeze({allowPublishToZeroTopicPeers:!0,emitSelf:!1}),webrtc:Object.freeze({iceServers:Object.freeze([Object.freeze({urls:`stun:stun.l.google.com:19302`}),Object.freeze({urls:`stun:stun1.l.google.com:19302`})])})}),ia=Object.freeze({faultTolerance:1}),aa=Object.freeze({tickRateHz:15,maxEventsPerTick:48}),oa=Object.freeze([Object.freeze([7.5,0,0]),Object.freeze([-7.5,0,0]),Object.freeze([0,0,7.5]),Object.freeze([0,0,-7.5]),Object.freeze([7.5,0,7.5]),Object.freeze([-7.5,0,7.5]),Object.freeze([7.5,0,-7.5]),Object.freeze([-7.5,0,-7.5])]),sa=Object.freeze([Object.freeze([.22,.94,.7]),Object.freeze([.24,.8,.98]),Object.freeze([.98,.72,.18]),Object.freeze([.98,.38,.58]),Object.freeze([.74,.52,.98]),Object.freeze([.44,.96,.36])]);function ca(e,t,n){return Math.max(t,Math.min(n,e))}function la(e){let t=String(e||`medium`).toLowerCase();return t===`ultra`||t===`desktop-high`||t===`high`?3:t===`medium`||t===`mid`||t===`balanced`?2:1}function V(e){let t=String(e||``),n=2166136261;for(let e=0;e<t.length;e+=1)n^=t.charCodeAt(e),n=Math.imul(n,16777619)>>>0;return n}function ua(e){if(e==null)return null;try{return JSON.parse(JSON.stringify(e))}catch{return null}}async function H(e=``){if(typeof globalThis.fetch!=`function`)return ra;let t=e?[e,...na]:na;for(let e of t)try{let t=await globalThis.fetch(e,{cache:`no-cache`});if(!t.ok)continue;let n=await t.json();if(n&&typeof n==`object`)return{...ra,...n}}catch{}return ra}function da(e=[]){let t=[],n=new Set;for(let r of e||[]){let e=String(r||``).trim();!e||n.has(e)||(n.add(e),t.push(e))}return t}function U(e,t,n,r){if(typeof globalThis.WebSocket!=`function`||!e)return null;let i=null,a=!1,o=!1,s=[];return(()=>{if(!a)try{i=new globalThis.WebSocket(e),i.addEventListener(`open`,()=>{o=!0;try{i.send(JSON.stringify({type:`join`,roomId:t,peerId:n}))}catch{}for(;s.length>0&&o;)try{i.send(s.shift())}catch{break}}),i.addEventListener(`message`,e=>{try{let t=typeof e.data==`string`?JSON.parse(e.data):null;t&&r(t)}catch{}}),i.addEventListener(`close`,()=>{o=!1}),i.addEventListener(`error`,()=>{o=!1})}catch{}})(),{send(e){if(a)return!1;let t=JSON.stringify(e);if(o&&i&&i.readyState===1)try{return i.send(t),!0}catch{return!1}return s.length<32&&s.push(t),!1},isOpen:()=>o,close(){a=!0,o=!1;try{i?.close?.()}catch{}i=null}}}function fa({peerId:c=null,callsign:l=null,colorRgb:u=null,hardwareCaps:d=null,testBus:f=null,enableNodeKernel:p=!0,onRemoteAssemblySync:m=null,onRemoteBenchUpdated:h=null,onRemoteSimControl:g=null,onRemoteBenchLiveState:_=null,onComputeTaskRequest:v=null,onStateChange:y=null}={}){let b=c||`ws-${Math.random().toString(36).slice(2,8)}`,x=V(b),S=String(l||`Maker-${b.slice(-4).toUpperCase()}`).slice(0,24),C=Array.isArray(u)&&u.length===3?[ca(Number(u[0])||.22,0,1),ca(Number(u[1])||.94,0,1),ca(Number(u[2])||.7,0,1)]:[...sa[x%sa.length]],w=new r(null,{enablePersistence:!1,disableBroadcast:!0}),ee=new n,T=new i({enableGPU:!1,maxWorkers:2}),E=new e({name:`ulg-workshop-compute-pool:${b}`,defaultLeaseMs:18e3,maxEntries:256}),te=new t({name:`ulg-workshop-benches:${b}`,defaultTtlMs:3e4,maxTiles:32}),D=d?{...d}:{hasWebGpu:!!(globalThis.navigator!==void 0&&globalThis.navigator?.gpu),cores:Math.max(1,Number(globalThis.navigator===void 0?4:globalThis.navigator?.hardwareConcurrency)||4),maxStorageMB:128,tier:`medium`,adapterName:`Local WebGPU`};if(!d&&typeof s==`function`)try{let e=s();if(e&&typeof e==`object`){let t=typeof o==`function`?o(e):null;D={hasWebGpu:!!(e.webgpu?.available??D.hasWebGpu),cores:Math.max(1,Number(e.hardwareConcurrency)||D.cores),maxStorageMB:Math.max(32,Math.round((Number(e.webgpu?.limits?.maxStorageBufferBindingSize)||128*1024*1024)/(1024*1024))),tier:String(t?.tier||t||(D.hasWebGpu?`high`:`low`)),adapterName:String(e.webgpu?.adapterInfo?.description||e.webgpu?.adapterInfo?.architecture||D.adapterName)}}}catch{}let O=``,k=``,A=!1,ne=0,j=null,M=null,re=null,ie=null,ae=null,oe=null,se=null,ce=[],le=!1,ue=0,de=`offline`,fe=null,pe=null,me=`shared`,he=ta,ge=!1,_e=!0,ve=0,ye=1,be=1,xe=1,N=1,Se=new Map,P=new Map,Ce=new Map,we=new Map,Te=0,Ee=0,De=0,Oe=0,ke=0,F=0,Ae=0,I=0;P.set(ta,{benchId:ta,kind:`shared`,ownerPeerId:null,ownerCallsign:`Shared Space`,colorRgb:[.34,.94,.72],origin:[0,0,0],halfExtentM:2.6,editableByAll:!0,revision:0,updatedAtMs:Date.now(),assembly:null,liveBodyPoses:null,simSummary:null,computeOwnerPeerId:b});let je=()=>{if(typeof y==`function`)try{y(nt())}catch{}};function Me(e){return`bench:peer-${String(e||b)}`}function Ne(e,t=N){let n=new Set;for(let t of P.values())t.kind===`personal`&&t.ownerPeerId!==e&&Number.isInteger(t.slotIndex)&&n.add(t.slotIndex);let r=V(e)%oa.length;for(let e=0;e<oa.length;e+=1){let t=(r+e)%oa.length;if(!n.has(t)){r=t;break}}let i=oa[r],a=Math.max(1e-6,Number(t)||1);return{slotIndex:r,origin:[i[0]*a,i[1]*a,i[2]*a],halfExtentM:2.2*a}}function Pe(e,t,n={},r=!1){let i=Ce.get(e);if(i&&i.peerId===t){let t=te.renewTile(i,{ttlMs:3e4});if(t?.ok&&t.lease)return Ce.set(e,t.lease),t.lease}if(i&&r&&i.peerId!==t){try{te.releaseTile(i,{reason:`handover`})}catch{}Ce.delete(e)}let a=te.acquireTile({tileId:e,peerId:String(t),ttlMs:3e4,metadata:n});return a?.ok&&a.lease?(Ce.set(e,a.lease),a.lease):i||null}function Fe(e,{reliable:t=!0}={}){if(!A||!O)return!1;let n={...e,from:b,roomId:O,sentAtMs:Date.now()},r=!1;if(f)try{f.publish(O,b,n),r=!0}catch{}if(j)try{j.postMessage(n),r=!0}catch{}if(M)try{M.send(n)&&(r=!0)}catch{}if(ae)try{ae.queueEvent?.(n,{reliable:!!t}),r=!0}catch{}return r&&(Te+=1),r}function Ie(e,t){if(!e||!e.benchId)return null;let n=P.get(e.benchId),r=Number(e.revision)||0;if(n&&r>0&&n.revision>r)return n;let i={benchId:String(e.benchId),kind:e.kind===`personal`?`personal`:`shared`,slotIndex:Number.isInteger(e.slotIndex)?e.slotIndex:n?.slotIndex??null,ownerPeerId:e.ownerPeerId??n?.ownerPeerId??(e.kind===`personal`?t:null),ownerCallsign:e.ownerCallsign||n?.ownerCallsign||(e.kind===`personal`?t:`Shared Space`),colorRgb:Array.isArray(e.colorRgb)?[...e.colorRgb]:n?.colorRgb||[.34,.94,.72],origin:Array.isArray(e.origin)&&e.origin.length>=3?[...e.origin]:n?.origin||[0,0,0],halfExtentM:Number.isFinite(Number(e.halfExtentM))?Number(e.halfExtentM):n?.halfExtentM||2.2,editableByAll:typeof e.editableByAll==`boolean`?e.editableByAll:n?.editableByAll??e.kind!==`personal`,revision:Math.max(r,n?.revision||0),updatedAtMs:Date.now(),assembly:e.assembly===void 0?n?.assembly||null:ua(e.assembly),liveBodyPoses:e.liveBodyPoses===void 0?n?.liveBodyPoses||null:e.liveBodyPoses,simSummary:e.simSummary===void 0?n?.simSummary||null:e.simSummary,computeOwnerPeerId:e.computeOwnerPeerId||n?.computeOwnerPeerId||t||b};P.set(i.benchId,i);try{w.write(`bench:${i.benchId}`,{benchId:i.benchId,revision:i.revision,ownerPeerId:i.ownerPeerId,computeOwnerPeerId:i.computeOwnerPeerId,partCount:i.assembly?.parts?.length||0,updatedAtMs:i.updatedAtMs})}catch{}return i.computeOwnerPeerId&&Pe(`compute:${i.benchId}`,i.computeOwnerPeerId,{benchId:i.benchId,kind:i.kind},!0),i}function Le(e){if(!(!e||e===b)){Se.delete(e);try{te.evictPeer(e,{reason:`peer-departed`})}catch{}for(let[t,n]of Ce.entries())n?.peerId===e&&Ce.delete(t);for(let[t,n]of we.entries())n.targetPeerId===e&&(clearTimeout(n.timer),we.delete(t),F+=1,n.reject(Error(`Peer ${e} departed during compute task ${t}`)));for(let t of P.values())t.computeOwnerPeerId===e&&(t.computeOwnerPeerId=b,Pe(`compute:${t.benchId}`,b,{benchId:t.benchId,failover:!0},!0),F+=1);je()}}async function Re(e){let t=String(e.taskId||``),n=String(e.taskType||``);if(!t||!n||e.targetPeerId&&e.targetPeerId!==b)return;if(!_e){Fe({type:`compute-task-result`,taskId:t,ok:!1,error:`peer-compute-pool-disabled`,workerPeerId:b,epoch:e.epoch});return}let r=Date.now();ve+=1,je();try{let i=null;if(typeof v==`function`)i=await v({taskId:t,taskType:n,payload:e.payload,fromPeerId:e.from,epoch:e.epoch});else throw Error(`No workshop compute handler registered for ${n}`);ke+=1,Fe({type:`compute-task-result`,taskId:t,ok:!0,result:i,workerPeerId:b,workerCallsign:S,workerTier:D.tier,durationMs:Math.max(0,Date.now()-r),epoch:e.epoch})}catch(n){Fe({type:`compute-task-result`,taskId:t,ok:!1,error:String(n?.message||n),workerPeerId:b,durationMs:Math.max(0,Date.now()-r),epoch:e.epoch})}finally{ve=Math.max(0,ve-1),je()}}function ze(e){if(!e||typeof e!=`object`||e.from===b||se&&e.from===se||O&&e.roomId&&e.roomId!==O)return;Ee+=1;let t=Date.now();if(e.type===`peer-presence`&&e.from){let n=Se.get(e.from)||{};Se.set(e.from,{...n,peerId:e.from,callsign:String(e.callsign||n.callsign||e.from).slice(0,24),colorRgb:Array.isArray(e.colorRgb)&&e.colorRgb.length===3?[...e.colorRgb]:n.colorRgb||[.3,.85,1],workMode:e.workMode===`personal`?`personal`:`shared`,activeBenchId:String(e.activeBenchId||`bench:shared-main`),selectedPartIds:Array.isArray(e.selectedPartIds)?e.selectedPartIds.slice(0,32):n.selectedPartIds||[],selectedIdx:Number.isInteger(e.selectedIdx)?e.selectedIdx:-1,cursorWorld:Array.isArray(e.cursorWorld)?[...e.cursorWorld]:n.cursorWorld||null,cameraTarget:Array.isArray(e.cameraTarget)?[...e.cameraTarget]:n.cameraTarget||null,mode:e.mode===`simulate`?`simulate`:`build`,simPlaying:!!e.simPlaying,caps:e.caps&&typeof e.caps==`object`?{...e.caps}:n.caps||{hasWebGpu:!0,cores:4,tier:`medium`},computePoolEnabled:typeof e.computePoolEnabled==`boolean`?e.computePoolEnabled:!0,activeJobs:Math.max(0,Number(e.activeJobs)||0),lastSeenMs:t}),e.benchSummary&&e.benchSummary.benchId&&Ie(e.benchSummary,e.from),je();return}if(e.type===`sync-request`&&e.from){Ve();for(let e of P.values())e.assembly&&(e.ownerPeerId===b||e.kind===`shared`&&e.revision>0)&&Fe({type:`bench-assembly-sync`,bench:{benchId:e.benchId,kind:e.kind,slotIndex:e.slotIndex,ownerPeerId:e.ownerPeerId,ownerCallsign:e.ownerCallsign,colorRgb:e.colorRgb,origin:e.origin,halfExtentM:e.halfExtentM,editableByAll:e.editableByAll,revision:e.revision,computeOwnerPeerId:e.computeOwnerPeerId,assembly:e.assembly},reason:`sync-response`});return}if(e.type===`bench-assembly-sync`&&e.bench&&e.bench.benchId){let t=Ie(e.bench,e.from);t&&(t.benchId===he&&t.assembly&&typeof m==`function`&&m(ua(t.assembly),{benchId:t.benchId,fromPeerId:e.from,revision:t.revision,reason:e.reason||`edit`}),typeof h==`function`&&h(t,e.from)),je();return}if(e.type===`bench-live-state`&&e.benchId){let n=P.get(e.benchId);if(n){n.liveBodyPoses=Array.isArray(e.bodyPoses)?e.bodyPoses:n.liveBodyPoses,n.simSummary=e.telemetrySummary||n.simSummary,n.updatedAtMs=t;try{w.write(`live:${e.benchId}`,{stepIndex:e.stepIndex||0,simTimeS:e.simTimeS||0,computePeerId:e.from})}catch{}}typeof _==`function`&&_({benchId:e.benchId,fromPeerId:e.from,stepIndex:e.stepIndex||0,simTimeS:e.simTimeS||0,bodyPoses:e.bodyPoses||[],telemetrySummary:e.telemetrySummary||null});return}if(e.type===`sim-control`&&e.benchId){e.benchId===he&&typeof g==`function`&&g({benchId:e.benchId,fromPeerId:e.from,mode:e.mode,simPlaying:e.simPlaying,simDtSec:e.simDtSec,reset:!!e.reset}),je();return}if(e.type===`bench-compute-claim`&&e.benchId&&e.computeOwnerPeerId){let t=P.get(e.benchId);t&&(t.computeOwnerPeerId=String(e.computeOwnerPeerId),Pe(`compute:${t.benchId}`,t.computeOwnerPeerId,{benchId:t.benchId},!0)),je();return}if(e.type===`compute-task-request`){Re(e);return}if(e.type===`compute-task-result`&&e.taskId){let t=we.get(e.taskId);if(!t)return;clearTimeout(t.timer),we.delete(e.taskId);let n=Math.max(0,Date.now()-t.startMs);if(e.ok){De+=1,Ae+=n,I+=1;try{E.complete?.(t.reservationKey,t.leaseId,{status:`done`,workerPeerId:e.workerPeerId})}catch{}try{w.write(`compute:${e.taskId}`,{ok:!0,workerPeerId:e.workerPeerId,durationMs:e.durationMs||n,rttMs:n})}catch{}t.resolve({ok:!0,remote:!0,executedBy:`remote-peer`,workerPeerId:e.workerPeerId||e.from,workerCallsign:e.workerCallsign||e.from,workerTier:e.workerTier||`medium`,durationMs:e.durationMs||n,rttMs:n,result:e.result})}else{try{E.release?.(t.reservationKey,t.leaseId,{reason:e.error||`remote-error`})}catch{}t.reject(Error(e.error||`Remote compute worker failed`))}je();return}(e.type===`peer-leave`||e.type===`peer-disconnect`)&&(e.from||e.peerId)&&Le(e.from||e.peerId)}let Be={selectedPartIds:[],selectedIdx:-1,cursorWorld:null,cameraTarget:[0,.5,0],mode:`build`,simPlaying:!1};function Ve(e=null){if(e&&typeof e==`object`&&(Be={...Be,...e}),!A)return!1;let t=P.get(he);return Fe({type:`peer-presence`,callsign:S,colorRgb:C,workMode:me,activeBenchId:he,selectedPartIds:Be.selectedPartIds,selectedIdx:Be.selectedIdx,cursorWorld:Be.cursorWorld,cameraTarget:Be.cameraTarget,mode:Be.mode,simPlaying:Be.simPlaying,caps:D,computePoolEnabled:_e,activeJobs:ve,benchSummary:t?{benchId:t.benchId,kind:t.kind,slotIndex:t.slotIndex,ownerPeerId:t.ownerPeerId,ownerCallsign:t.ownerCallsign,colorRgb:t.colorRgb,origin:t.origin,halfExtentM:t.halfExtentM,editableByAll:t.editableByAll,revision:t.revision,computeOwnerPeerId:t.computeOwnerPeerId}:null},{reliable:!1})}async function He(e,t,n=``){if(!p||f||globalThis.window===void 0||typeof globalThis.WebSocket!=`function`){de=f?`loopback-bus`:`local-broadcast`,je();return}de=`connecting`,fe=null,je();try{let r=await H(n);if(e!==ne||!A)return;let i=da(r.bootstrapPeers||[]);ce=i.map(e=>{let t=String(e).match(/\/p2p\/([^/]+)$/);return t?t[1]:null}).filter(Boolean);let o=new a({bootstrapPeers:i,enablePersistence:!1,gameId:`ulg-workshop`,roomId:t,maxConnections:12,transportManager:ia,...r.pubsubType?{pubsubType:String(r.pubsubType).trim().toLowerCase()}:{pubsubType:`gossipsub`},...r.gossipsub&&typeof r.gossipsub==`object`?{gossipsub:{...r.gossipsub}}:{},...r.webrtc&&typeof r.webrtc==`object`?{webrtc:{...r.webrtc}}:{}});if(await o.initialize(),e!==ne||!A){try{await o.stop()}catch{}return}if(await o.start(),e!==ne||!A){try{await o.stop()}catch{}return}let s=o.getNetworkManager(),c=s?.getLibp2pNode?.()||null;ie=o,ae=s,oe=c,se=o.getStatus?.()?.network?.peerId||null,s.configureScheduler?.(aa),s.addEventHandler?.((t,n)=>{if(e!==ne||!A)return;let r=n?.header?.peerId||t;if(!r||r===se)return;let i=Array.isArray(n?.payload)?n.payload:[];for(let e of i){let t=e?.payload;!t||typeof t!=`object`||ze({...t,from:t.from||r})}});let l=()=>{if(!oe)return;let e=oe.getConnections?.()||[],t=Array.isArray(e)?e:Array.from(e.values?.()||[]).flat(),n=!1,r=new Set;for(let e of t){let t=e?.remotePeer?.toString?.()||``;t&&(ce.includes(t)?n=!0:r.add(t))}le=n,ue=r.size,de=ue>0?`p2p-mesh`:le?`relay-online`:`local-broadcast`,je()};c&&(c.addEventListener(`connection:open`,l),c.addEventListener(`connection:close`,l)),l()}catch(e){fe=String(e?.message||e),de=`local-broadcast`,je()}}function Ue(e,t={}){let n=e&&typeof e==`object`?e:t||{},r=e&&typeof e==`object`?n.roomId:e,{relayUrl:i=``,callsign:a=null,colorRgb:o=null,initialMode:s=null,initialAssembly:c=null}=n;We();let l=String(r||`ulg-workshop-public`).trim().slice(0,48)||`ulg-workshop-public`;a&&(S=String(a).trim().slice(0,24)||S),Array.isArray(o)&&o.length===3&&(C=[...o]),O=l,k=String(i||``).trim(),A=!0;let u=++ne;if(f)re=f.subscribe(l,b,e=>ze(e)),de=`loopback-bus`;else if(typeof globalThis.BroadcastChannel==`function`)try{j=new globalThis.BroadcastChannel(`ulg-workshop-mp:${l}`),j.onmessage=e=>ze(e.data)}catch{}if(k&&/^wss?:\/\//i.test(k)&&(M=U(k,l,b,e=>ze(e))),s===`personal`)Ge(c);else{me=`shared`,he=ta;let e=P.get(ta);e&&c&&(e.assembly=ua(c)),Pe(`compute:${ta}`,b,{benchId:ta,kind:`shared`})}return He(u,l,/^https?:\/\//i.test(k)?k:``),Ve(),Fe({type:`sync-request`}),typeof globalThis.setInterval==`function`&&(pe=globalThis.setInterval(()=>{if(!A)return;let e=Date.now();for(let[t,n]of Se.entries())e-(n.lastSeenMs||0)>18e3&&Le(t);for(let[e,t]of Ce.entries())if(t?.peerId===b)try{let n=te.renewTile(t,{ttlMs:3e4});n?.ok&&n.lease&&Ce.set(e,n.lease)}catch{}Ve()},2500),typeof pe?.unref==`function`&&pe.unref()),je(),nt()}function We(){if(A&&Fe({type:`peer-leave`,peerId:b}),ne+=1,A=!1,de=`offline`,le=!1,ue=0,pe&&=(clearInterval(pe),null),re){try{re()}catch{}re=null}if(j){try{j.close()}catch{}j=null}if(M){try{M.close()}catch{}M=null}if(ie){let e=ie;ie=null,ae=null,oe=null,se=null;try{e.stop?.()}catch{}}for(let[e,t]of we.entries())clearTimeout(t.timer),t.reject(Error(`Left room during task ${e}`));we.clear();try{te.evictPeer(b,{reason:`self-leave`})}catch{}Ce.clear(),Se.clear(),je()}function Ge(e=null){let t=Me(b),n=P.get(t);if(n)e&&(n.assembly=ua(e),n.revision=Math.max(n.revision+1,be++));else{let r=Ne(b,N);n={benchId:t,kind:`personal`,slotIndex:r.slotIndex,ownerPeerId:b,ownerCallsign:S,colorRgb:[...C],origin:r.origin,halfExtentM:r.halfExtentM,editableByAll:ge,revision:be++,updatedAtMs:Date.now(),assembly:e?ua(e):null,liveBodyPoses:null,simSummary:null,computeOwnerPeerId:b},P.set(t,n)}return me=`personal`,he=t,Pe(`zone:${t}`,b,{benchId:t,kind:`personal`,origin:n.origin},!0),Pe(`compute:${t}`,n.computeOwnerPeerId||b,{benchId:t,kind:`personal`},!0),A&&(Fe({type:`bench-assembly-sync`,bench:n,reason:`claim-personal-bench`}),Ve()),je(),n}function Ke(e,{currentAssembly:t=null}={}){let n=P.get(e);return n?n.kind===`personal`&&n.ownerPeerId!==b&&!n.editableByAll?{ok:!1,reason:`bench-solo-locked`,bench:n}:(me=n.kind===`personal`&&n.ownerPeerId===b?`personal`:`shared`,he=n.benchId,!n.assembly&&t&&(n.assembly=ua(t)),A&&Ve(),je(),{ok:!0,bench:n}):null}function L(){return me=`shared`,he=ta,A&&Ve(),je(),P.get(ta)}function qe(e){ge=!!e;let t=P.get(Me(b));t&&(t.editableByAll=ge,t.revision=Math.max(t.revision+1,be++),A&&Fe({type:`bench-assembly-sync`,bench:t,reason:`collab-policy`})),je()}function Je(e,{reason:t=`edit`,benchId:n=he}={}){xe+=1;let r=P.get(n)||P.get(`bench:shared-main`);if(!r||r.kind===`personal`&&r.ownerPeerId!==b&&!r.editableByAll)return null;r.assembly=ua(e),r.revision=Math.max((r.revision||0)+1,be++),r.updatedAtMs=Date.now();try{w.write(`bench:${r.benchId}`,{benchId:r.benchId,revision:r.revision,partCount:r.assembly?.parts?.length||0,updatedAtMs:r.updatedAtMs})}catch{}return A&&Fe({type:`bench-assembly-sync`,bench:{benchId:r.benchId,kind:r.kind,slotIndex:r.slotIndex,ownerPeerId:r.ownerPeerId,ownerCallsign:r.ownerCallsign,colorRgb:r.colorRgb,origin:r.origin,halfExtentM:r.halfExtentM,editableByAll:r.editableByAll,revision:r.revision,computeOwnerPeerId:r.computeOwnerPeerId,assembly:r.assembly},reason:t}),je(),r}function Ye({mode:e,simPlaying:t,simDtSec:n,reset:r=!1,benchId:i=he}={}){return A?Fe({type:`sim-control`,benchId:i,mode:e,simPlaying:t,simDtSec:n,reset:!!r}):!1}function Xe({benchId:e=he,stepIndex:t=0,simTimeS:n=0,bodyPoses:r=[],telemetrySummary:i=null}={}){let a=P.get(e);return a&&(a.liveBodyPoses=r,a.simSummary=i,a.updatedAtMs=Date.now()),A?Fe({type:`bench-live-state`,benchId:e,stepIndex:t,simTimeS:n,bodyPoses:r,telemetrySummary:i},{reliable:!1}):!1}function Ze(){let e=[];for(let t of Se.values())t.computePoolEnabled&&e.push(t);return e.sort((e,t)=>{let n=!!t.caps?.hasWebGpu-+!!e.caps?.hasWebGpu;if(n!==0)return n;let r=la(t.caps?.tier)-la(e.caps?.tier);if(r!==0)return r;let i=(e.activeJobs||0)-(t.activeJobs||0);return i===0?(t.caps?.cores||1)-(e.caps?.cores||1):i}),e}function Qe(e=he){let t=P.get(e);if(!t)return null;let n=Ze(),r=n[0]?n[0].peerId:b;return t.computeOwnerPeerId=r,Pe(`compute:${t.benchId}`,r,{benchId:t.benchId,delegated:r!==b},!0),A&&Fe({type:`bench-compute-claim`,benchId:t.benchId,computeOwnerPeerId:r}),je(),{benchId:t.benchId,computeOwnerPeerId:r,isRemote:r!==b,workerCallsign:r===b?S:Se.get(r)?.callsign||r}}async function $e(e,t,{preferredWorkerIndex:n=0,timeoutMs:r=15e3,localExecutor:i=null,epoch:a=xe,allowRemote:o=!0}={}){let s=`pc-task-${b.slice(-4)}-${ye++}-${Date.now().toString(36).slice(-3)}`,c=`task:${e}:${s}`,l=A&&_e&&o?Ze():[];if(l.length>0){let o=l[Math.abs(n)%l.length],u=E.tryClaim?.(c,o.peerId,{leaseMs:Math.max(5e3,r),metadata:{taskId:s,taskType:e,epoch:a}}),d=u?.leaseId||u?.entry?.leaseId||s;try{let n=await new Promise((n,i)=>{let l=setTimeout(()=>{we.delete(s),F+=1;try{E.release?.(c,d,{reason:`timeout`})}catch{}i(Error(`Remote PeerCompute task ${s} timed out after ${r} ms`))},r);typeof l?.unref==`function`&&l.unref(),we.set(s,{resolve:n,reject:i,timer:l,startMs:Date.now(),targetPeerId:o.peerId,reservationKey:c,leaseId:d}),o.activeJobs=(o.activeJobs||0)+1,Fe({type:`compute-task-request`,taskId:s,taskType:e,payload:t,targetPeerId:o.peerId,epoch:a})});return o.activeJobs=Math.max(0,(o.activeJobs||1)-1),n}catch(e){if(o.activeJobs=Math.max(0,(o.activeJobs||1)-1),typeof i!=`function`)throw e}}if(typeof i!=`function`)throw Error(`No pooled peer or local executor available for ${e}`);let u=Date.now();ve+=1,je();try{let e=await i(t);return Oe+=1,{ok:!0,remote:!1,executedBy:`local-gpu`,workerPeerId:b,workerCallsign:S,workerTier:D.tier,durationMs:Math.max(0,Date.now()-u),rttMs:0,result:e}}finally{ve=Math.max(0,ve-1),je()}}async function et(e=[],{taskType:t=`eshkol-distill-sample`,localExecutor:n,timeoutMs:r=25e3,epoch:i=xe}={}){let a=A&&_e?Ze():[],o=Array(e.length),s=a.length+1;if(a.length===0){for(let a=0;a<e.length;a+=1)o[a]=await $e(t,e[a],{localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!1});return o}let c=[],l=[];for(let u=0;u<e.length;u+=1){let d=u%s;d<a.length?c.push($e(t,e[u],{preferredWorkerIndex:d,localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!0}).then(e=>{o[u]=e})):l.push(u)}let u=(async()=>{for(let a of l)o[a]=await $e(t,e[a],{localExecutor:n,timeoutMs:r,epoch:i,allowRemote:!1})})();return await Promise.all([...c,u]),o}function tt(e=null){if(!A&&P.size<=1)return null;let t=[],n=(e,n,r,i,a,o,s,c,l,u)=>{t.push(e,n,r,s,c,l,u,i,a,o,s,c,l,u)},r=(e,t,r,i,a,o,s,c,l,u)=>{let d=e-i,f=e+i,p=t-a,m=t+a,h=r-o,g=r+o;n(d,p,h,f,p,h,s,c,l,u),n(f,p,h,f,p,g,s,c,l,u),n(f,p,g,d,p,g,s,c,l,u),n(d,p,g,d,p,h,s,c,l,u),n(d,m,h,f,m,h,s,c,l,u),n(f,m,h,f,m,g,s,c,l,u),n(f,m,g,d,m,g,s,c,l,u),n(d,m,g,d,m,h,s,c,l,u),n(d,p,h,d,m,h,s,c,l,u),n(f,p,h,f,m,h,s,c,l,u),n(f,p,g,f,m,g,s,c,l,u),n(d,p,g,d,m,g,s,c,l,u)};for(let e of P.values()){let t=e.benchId===he,[i,a,o]=e.origin||[0,0,0],s=Math.max(.25,Number(e.halfExtentM)||2.2),[c,l,u]=e.colorRgb||[.34,.94,.72],d=t?.92:.68,f=a+.012;n(i-s,f,o-s,i+s,f,o-s,c,l,u,d),n(i+s,f,o-s,i+s,f,o+s,c,l,u,d),n(i+s,f,o+s,i-s,f,o+s,c,l,u,d),n(i-s,f,o+s,i-s,f,o-s,c,l,u,d);let p=s*.14;for(let e of[-s,s])for(let t of[-s,s])n(i+e,f,o+t,i+e,f+p,o+t,c,l,u,d);if(e.benchId!==he&&e.assembly&&Array.isArray(e.assembly.parts)){let t=e.assembly.parts,n=Array.isArray(e.liveBodyPoses)?e.liveBodyPoses:null;for(let e=0;e<t.length&&e<64;e+=1){let s=t[e];if(!s||!Array.isArray(s.pos)||!Array.isArray(s.scale))continue;let d=n&&n[e]&&Array.isArray(n[e].pos)?n[e].pos:s.pos;r(i+(Number(d[0])||0),a+(Number(d[1])||0),o+(Number(d[2])||0),Math.max(.01,Math.abs(s.scale[0]||.1)),Math.max(.01,Math.abs(s.scale[1]||.1)),Math.max(.01,Math.abs(s.scale[2]||.1)),c,l,u,.78)}}}for(let t of Se.values()){let[i,a,o]=t.colorRgb||[.24,.8,.98],s=P.get(t.activeBenchId)?.origin||[0,0,0];if(Array.isArray(t.cursorWorld)&&t.cursorWorld.length>=3){let e=t.cursorWorld[0],r=t.cursorWorld[1],s=t.cursorWorld[2],c=.08*Math.max(1e-4,N);n(e-c,r,s,e+c,r,s,i,a,o,.96),n(e,r-c,s,e,r+c,s,i,a,o,.96),n(e,r,s-c,e,r,s+c,i,a,o,.96)}if(t.activeBenchId===he&&e&&Array.isArray(e.parts)&&t.selectedPartIds?.length>0){let n=new Set(t.selectedPartIds);for(let t of e.parts)!n.has(t.id)||!Array.isArray(t.pos)||!Array.isArray(t.scale)||r(s[0]+t.pos[0],s[1]+t.pos[1],s[2]+t.pos[2],Math.abs(t.scale[0]||.1)*1.06,Math.abs(t.scale[1]||.1)*1.06,Math.abs(t.scale[2]||.1)*1.06,i,a,o,.95)}}return t.length>0?new Float32Array(t):null}function nt(){let e=Array.from(Se.values()).map(e=>({...e})),t=Array.from(P.values()).map(e=>({benchId:e.benchId,kind:e.kind,ownerPeerId:e.ownerPeerId,ownerCallsign:e.ownerCallsign,colorRgb:[...e.colorRgb],origin:[...e.origin],halfExtentM:e.halfExtentM,editableByAll:e.editableByAll,revision:e.revision,partCount:e.assembly?.parts?.length||0,computeOwnerPeerId:e.computeOwnerPeerId,hasLiveSim:!!(e.liveBodyPoses&&e.liveBodyPoses.length>0),simSummary:e.simSummary})),n=e.filter(e=>e.computePoolEnabled),r=(_e?D.cores:0)+n.reduce((e,t)=>e+(Number(t.caps?.cores)||1),0),i=f?`PeerCompute Loopback Bus`:de===`p2p-mesh`?`PeerCompute WebRTC P2P (${ue} direct)`:de===`relay-online`?`PeerCompute Relay + BroadcastChannel`:M?.isOpen?.()?`Custom WS Relay + BroadcastChannel`:`BroadcastChannel (Local Multi-Tab)`;return{schema:ea,connected:A,roomId:O,relayUrl:k,selfId:b,callsign:S,colorRgb:[...C],selfCaps:{...D},workMode:me,activeBenchId:he,personalBenchEditableByAll:ge,computePoolEnabled:_e,poolWorkerCount:+!!_e+n.length,remotePoolWorkerCount:n.length,totalPoolCores:r,activeLeaseCount:Ce.size,remoteJobsCompleted:De,localJobsCompleted:Oe,jobsExecutedForPeers:ke,failovers:F,avgRttMs:I>0?Ae/I:0,messagesSent:Te,messagesReceived:Ee,peerCount:e.length,peers:e,benches:t,pcStatus:de,pcError:fe,transportKind:i,hasOfficialPeerComputeCore:!!(w&&T&&ee&&E&&te)}}return Object.freeze({schema:ea,selfId:b,stateManager:w,computeManager:T,gpuHub:ee,reservationLedger:E,benchLeaseBroker:te,getStatus:nt,getBenches:()=>Array.from(P.values()),getBench:e=>P.get(e)||null,getActiveBench:()=>P.get(he)||P.get(`bench:shared-main`),getRemotePeers:()=>Array.from(Se.values()),setIdentity({callsign:e,colorRgb:t}={}){e&&(S=String(e).trim().slice(0,24)||S),Array.isArray(t)&&t.length===3&&(C=[...t]);let n=P.get(Me(b));n&&(n.ownerCallsign=S,n.colorRgb=[...C]),A&&Ve(),je()},setWorkingScaleM(e){N=Math.max(1e-6,Number(e)||1)},setComputePoolEnabled(e){return _e=!!e,A&&Ve(),je(),_e},joinRoom:Ue,leaveRoom:We,claimPersonalBench:Ge,switchToBench:Ke,switchToSharedBench:L,setPersonalBenchCollab:qe,publishPresence:Ve,publishAssemblyEdit:Je,publishSimControl:Ye,publishBenchLiveState:Xe,delegateBenchComputeToStrongestPeer:Qe,dispatchPooledTask:$e,executePooledSweep:et,buildPeer3dOverlayGeometry:tt,dispose(){We();try{T.shutdown?.()}catch{}}})}var W=`ulg.workshop.multiplayer-ui.v1`,G=Object.freeze([Object.freeze({name:`Emerald`,hex:`#38f0b2`,rgb:[.22,.94,.7]}),Object.freeze({name:`Cyan`,hex:`#3dccfa`,rgb:[.24,.8,.98]}),Object.freeze({name:`Amber`,hex:`#fab82e`,rgb:[.98,.72,.18]}),Object.freeze({name:`Rose`,hex:`#fa6194`,rgb:[.98,.38,.58]}),Object.freeze({name:`Violet`,hex:`#bd85fa`,rgb:[.74,.52,.98]}),Object.freeze({name:`Lime`,hex:`#70f55c`,rgb:[.44,.96,.36]})]);function K(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function pa(e){if(!Array.isArray(e)||e.length<3)return`#38f0b2`;let t=e=>Math.max(0,Math.min(255,Math.round(Number(e)*255))).toString(16).padStart(2,`0`);return`#${t(e[0])}${t(e[1])}${t(e[2])}`}function ma({mp:e,getCurrentAssembly:t,onJoinRoom:n,onLeaveRoom:r,onSwitchSharedBench:i,onClaimPersonalBench:a,onSwitchToBench:o,onCopyBenchToLocal:s,onWarpToOrigin:c,onTogglePersonalCollab:l,onToggleComputePool:u,onDelegateStrongestPeer:d,onDistillEshkolPooled:f,onCopyInviteUrl:p,onOpenChange:m=null,signal:h=null}){let g=!1,_=h?{signal:h}:void 0,v=K(`div`,{id:`ws-mp-modal-backdrop`,className:`ws-mp-modal-backdrop hidden`,"aria-hidden":`true`}),y=K(`div`,{id:`ws-mp-modal`,className:`ws-mp-modal hidden`,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`ws-mp-modal-title`}),b=K(`div`,{className:`ws-mp-modal-head`}),x=K(`div`,{className:`ws-mp-title-wrap`});x.append(K(`h2`,{id:`ws-mp-modal-title`,className:`ws-mp-modal-title`},`PEERCOMPUTE MULTIPLAYER WORKBENCH & COMPUTE POOL`),K(`div`,{id:`ws-mp-status-sub`,className:`ws-mp-status-sub`},`Offline · Ready to join a PeerCompute room`));let S=K(`button`,{id:`ws-mp-close`,className:`btn danger`,type:`button`,"aria-label":`Close Multiplayer Window`},`✕ Close`);b.append(x,S);let C=K(`div`,{className:`ws-mp-modal-body`}),w=K(`div`,{className:`ws-mp-col`}),ee=K(`section`,{className:`ws-mp-card`});ee.appendChild(K(`h3`,{},`1. Room Connection & Identity`));let T=K(`div`,{className:`grid-2`}),E=K(`div`,{className:`field-row`});E.append(K(`label`,{for:`inp-mp-room`},`Room ID`),K(`input`,{id:`inp-mp-room`,type:`text`,value:`ulg-workshop-lab`,placeholder:`room-name`,"aria-label":`Multiplayer Room ID`}));let te=K(`div`,{className:`field-row`});te.append(K(`label`,{for:`inp-mp-callsign`},`Callsign`),K(`input`,{id:`inp-mp-callsign`,type:`text`,value:e.getStatus().callsign,placeholder:`Maker-1`,"aria-label":`Peer Callsign`})),T.append(E,te);let D=K(`div`,{className:`field-row`});D.append(K(`label`,{for:`inp-mp-relay`},`Optional WS Relay URL (blank = Local Tabs + PeerCompute P2P)`),K(`input`,{id:`inp-mp-relay`,type:`text`,value:``,placeholder:`wss://relay.example/ws (optional)`,"aria-label":`Optional WebSocket Relay URL`}));let O=K(`div`,{className:`ws-mp-swatches`,role:`group`,"aria-label":`Peer Color`});O.appendChild(K(`span`,{className:`note-muted`},`Color:`));let k=[];for(let t of G){let n=K(`button`,{type:`button`,className:`ws-mp-swatch`,title:t.name,"aria-label":`Peer color ${t.name}`,style:`background:${t.hex};`});n.addEventListener(`click`,()=>{e.setIdentity({colorRgb:t.rgb}),Me()},_),k.push({btn:n,rgb:t.rgb}),O.appendChild(n)}let A=K(`div`,{className:`grid-3`}),ne=K(`button`,{id:`btn-mp-join`,className:`btn primary`,type:`button`},`Join Room`),j=K(`button`,{id:`btn-mp-leave`,className:`btn danger`,type:`button`,disabled:`true`},`Leave`),M=K(`button`,{id:`btn-mp-copy-invite`,className:`btn cyan`,type:`button`},`Copy Invite`);A.append(ne,j,M);let re=K(`div`,{id:`ws-mp-transport`,className:`ws-mp-mono-note`},`Transport: Idle (PeerCompute Core ready)`);ee.append(T,D,O,A,re);let ie=K(`section`,{className:`ws-mp-card`});ie.appendChild(K(`h3`,{},`2. Workbench Space Mode`));let ae=K(`div`,{className:`note-muted`},`Collaborate live on the shared main assembly OR claim your own non-overlapping spatial workbench zone in the shared 3D space.`),oe=K(`div`,{className:`grid-2`}),se=K(`button`,{id:`btn-mp-mode-shared`,className:`btn primary active`,type:`button`,"aria-pressed":`true`},`🤝 Shared Main Bench`),ce=K(`button`,{id:`btn-mp-mode-personal`,className:`btn cyan`,type:`button`,"aria-pressed":`false`},`🛠 Claim Personal Bench`);oe.append(se,ce);let le=K(`label`,{className:`ws-mp-toggle-row`}),ue=K(`input`,{id:`chk-mp-personal-collab`,type:`checkbox`});le.append(ue,K(`span`,{},`Allow other peers to edit my personal bench (unchecked = Solo Lock)`));let de=K(`div`,{id:`ws-mp-active-bench`,className:`ws-mp-mono-note`},`Active Bench: bench:shared-main · Origin (0, 0, 0) m`);ie.append(ae,oe,le,de);let fe=K(`section`,{className:`ws-mp-card`});fe.appendChild(K(`h3`,{},`3. PeerCompute Resource Pool (GPU / CPU)`));let pe=K(`label`,{className:`ws-mp-toggle-row`}),me=K(`input`,{id:`chk-mp-pool-enable`,type:`checkbox`,checked:`checked`});pe.append(me,K(`span`,{},`Share my WebGPU / CPU compute with room peers (CAS-sharded sweeps & simulation offload)`));let he=K(`div`,{id:`ws-mp-pool-stats`,className:`ws-mp-stats-grid`}),ge={};for(let[e,t]of[[`workers`,`Pool Workers`],[`cores`,`Total Cores`],[`leases`,`Tile Leases`],[`remoteJobs`,`Remote Jobs`],[`localJobs`,`Local Jobs`],[`peerJobs`,`Served Peers`],[`failovers`,`Failovers`],[`rtt`,`Mesh RTT`]]){let n=K(`div`,{className:`tel-box`});n.appendChild(K(`span`,{className:`tel-k`},t));let r=K(`span`,{className:`tel-v`,id:`ws-mp-stat-${e}`},`0`);n.appendChild(r),ge[e]=r,he.appendChild(n)}let _e=K(`div`,{className:`grid-2`}),ve=K(`button`,{id:`btn-mp-delegate-sim`,className:`btn cyan`,type:`button`},`⚡ Delegate Sim to Strongest Peer`),ye=K(`button`,{id:`btn-mp-pooled-distill`,className:`btn primary`,type:`button`},`⚛ Run Pooled Eshkol Sweep`);_e.append(ve,ye);let be=K(`div`,{id:`ws-mp-self-caps`,className:`ws-mp-mono-note`},``);fe.append(pe,he,_e,be),w.append(ee,ie,fe);let xe=K(`div`,{className:`ws-mp-col`}),N=K(`section`,{className:`ws-mp-card ws-mp-card-grow`}),Se=K(`h3`,{}),P=K(`span`,{},`Connected Peers`),Ce=K(`span`,{id:`ws-mp-peers-badge`,className:`badge`},`1 online`);Se.append(P,Ce);let we=K(`div`,{id:`ws-mp-peers-list`,className:`ws-mp-roster-list`});N.append(Se,we);let Te=K(`section`,{className:`ws-mp-card ws-mp-card-grow`}),Ee=K(`h3`,{}),De=K(`span`,{},`3D Spatial Workbenches in Room`),Oe=K(`span`,{id:`ws-mp-benches-badge`,className:`badge`},`1 bench`);Ee.append(De,Oe);let ke=K(`div`,{id:`ws-mp-benches-list`,className:`ws-mp-roster-list`});Te.append(Ee,ke),xe.append(N,Te),C.append(w,xe),y.append(b,C),document.body.append(v,y);let F=y.querySelector(`#inp-mp-room`),Ae=y.querySelector(`#inp-mp-callsign`),I=y.querySelector(`#inp-mp-relay`),je=y.querySelector(`#ws-mp-status-sub`);Ae?.addEventListener(`change`,()=>{e.setIdentity({callsign:Ae.value}),Me()},_),ne.addEventListener(`click`,async()=>{e.setIdentity({callsign:Ae?.value||void 0});let t=String(F?.value||`ulg-workshop-lab`).trim()||`ulg-workshop-lab`,r=String(I?.value||``).trim();typeof n==`function`&&await n({roomId:t,relayUrl:r}),Me()},_),j.addEventListener(`click`,()=>{typeof r==`function`&&r(),Me()},_),M.addEventListener(`click`,()=>{let t=String(F?.value||e.getStatus().roomId||`ulg-workshop-lab`).trim(),n=String(I?.value||e.getStatus().relayUrl||``).trim();typeof p==`function`&&p({roomId:t,relayUrl:n})},_),se.addEventListener(`click`,()=>{typeof i==`function`&&i(),Me()},_),ce.addEventListener(`click`,()=>{typeof a==`function`&&a(),Me()},_),ue.addEventListener(`change`,()=>{typeof l==`function`&&l(!!ue.checked),Me()},_),me.addEventListener(`change`,()=>{typeof u==`function`&&u(!!me.checked),Me()},_),ve.addEventListener(`click`,()=>{typeof d==`function`&&d(),Me()},_),ye.addEventListener(`click`,()=>{typeof f==`function`&&f()},_),ke.addEventListener(`click`,t=>{let n=t.target?.closest?.(`[data-bench-act]`);if(!n||!ke.contains(n))return;let r=n.getAttribute(`data-bench-act`),i=n.getAttribute(`data-bench-id`),a=e.getBench(i);a&&(r===`warp`&&typeof c==`function`?c(a.origin,a.benchId):r===`switch`&&typeof o==`function`?(o(i),Me()):r===`copy`&&typeof s==`function`&&(s(i),Me()))},_);function Me(){let n=e.getStatus();je&&(je.textContent=n.connected?`Connected · Room "${n.roomId}" · ${n.peerCount+1} peers · ${n.poolWorkerCount} compute worker${n.poolWorkerCount===1?``:`s`}`:`Offline · Join a room to collaborate & pool PeerCompute GPU/CPU resources`),F&&document.activeElement!==F&&n.roomId&&(F.value=n.roomId),Ae&&document.activeElement!==Ae&&(Ae.value=n.callsign),I&&document.activeElement!==I&&n.relayUrl&&(I.value=n.relayUrl),ne.textContent=n.connected?`Reconnect`:`Join Room`,j.disabled=!n.connected;let r=pa(n.colorRgb);for(let e of k)e.btn.classList.toggle(`active`,pa(e.rgb)===r);re.textContent=`Transport: ${n.connected?n.transportKind:`Offline`} · PeerCompute Core ${n.hasOfficialPeerComputeCore?`ACTIVE`:`N/A`}`;let i=n.workMode===`shared`||n.activeBenchId===`bench:shared-main`;se.classList.toggle(`active`,i),ce.classList.toggle(`active`,!i),se.setAttribute(`aria-pressed`,i?`true`:`false`),ce.setAttribute(`aria-pressed`,i?`false`:`true`),ue.checked=!!n.personalBenchEditableByAll,me.checked=!!n.computePoolEnabled;let a=e.getActiveBench(),o=a?.origin||[0,0,0],s=a?.computeOwnerPeerId?a.computeOwnerPeerId===n.selfId?`Compute: Local GPU`:`Compute: Peer ${a.computeOwnerPeerId.slice(-6)}`:`Compute: Local GPU`;de.textContent=`Active: ${n.activeBenchId} · Origin (${o[0].toFixed(1)}, ${o[1].toFixed(1)}, ${o[2].toFixed(1)}) m · ${s}`,ge.workers.textContent=String(n.poolWorkerCount),ge.cores.textContent=String(n.totalPoolCores),ge.leases.textContent=String(n.activeLeaseCount),ge.remoteJobs.textContent=String(n.remoteJobsCompleted),ge.localJobs.textContent=String(n.localJobsCompleted),ge.peerJobs.textContent=String(n.jobsExecutedForPeers),ge.failovers.textContent=String(n.failovers),ge.rtt.textContent=n.avgRttMs>0?`${n.avgRttMs.toFixed(1)} ms`:`—`,be.textContent=`Local Node (${n.selfId}): ${n.selfCaps.hasWebGpu?`WebGPU`:`CPU`} · ${n.selfCaps.cores} cores · tier=${n.selfCaps.tier} · maxStorage=${n.selfCaps.maxStorageMB} MB`,Ce.textContent=`${n.peerCount+1} online`,we.replaceChildren();let c=(e,t)=>{let n=K(`div`,{className:`ws-mp-roster-item${t?` self`:``}`}),r=K(`div`,{className:`ws-mp-roster-top`}),i=K(`div`,{className:`ws-mp-roster-name`});i.append(K(`span`,{className:`ws-mp-dot`,style:`background:${pa(e.colorRgb)};`}),K(`strong`,{},`${e.callsign}${t?` (You)`:``}`));let a=K(`span`,{className:`badge`},e.computePoolEnabled?`Pool: ${e.caps?.hasWebGpu?`GPU`:`CPU`} · ${e.caps?.cores||1}c`:`Pool Off`);r.append(i,a);let o=K(`div`,{className:`ws-mp-roster-sub`},`Bench: ${e.activeBenchId||`bench:shared-main`} · Mode: ${e.workMode||`shared`}${e.simMode?` · SIM`:` · CAD`}`);n.append(r,o),we.appendChild(n)};c({callsign:n.callsign,colorRgb:n.colorRgb,computePoolEnabled:n.computePoolEnabled,caps:n.selfCaps,activeBenchId:n.activeBenchId,workMode:n.workMode,simMode:!1},!0);for(let e of n.peers)c(e,!1);let l=n.benches||[];Oe.textContent=`${l.length} bench${l.length===1?``:`es`}`,ke.replaceChildren();let u=typeof t==`function`&&t()?.parts?.length||0;for(let e of l){let t=e.benchId===n.activeBenchId,r=e.ownerPeerId===n.selfId,i=e.kind===`shared`||r||e.editableByAll,a=K(`div`,{className:`ws-mp-roster-item${t?` active-bench`:``}`}),o=K(`div`,{className:`ws-mp-roster-top`}),s=K(`div`,{className:`ws-mp-roster-name`});s.append(K(`span`,{className:`ws-mp-dot`,style:`background:${pa(e.colorRgb)};`}),K(`strong`,{},e.kind===`shared`?`Shared Main Bench`:`${e.ownerCallsign}'s Bench`));let c=e.kind===`shared`?`SHARED COLLAB`:e.editableByAll?`OPEN COLLAB`:`SOLO LOCK`;o.append(s,K(`span`,{className:`badge`},c));let l=t?Math.max(e.partCount,u):e.partCount,d=K(`div`,{className:`ws-mp-roster-sub`},`Origin (${e.origin[0].toFixed(1)}, ${e.origin[2].toFixed(1)}) m · ${l} parts · rev ${e.revision}${e.hasLiveSim?` · LIVE SIM`:``}`),f=K(`div`,{className:`ws-mp-roster-acts`});f.appendChild(K(`button`,{className:`btn`,type:`button`,"data-bench-act":`warp`,"data-bench-id":e.benchId},`⌖ Warp`)),!t&&i&&f.appendChild(K(`button`,{className:`btn primary`,type:`button`,"data-bench-act":`switch`,"data-bench-id":e.benchId},`Enter Bench`)),!t&&e.partCount>0&&f.appendChild(K(`button`,{className:`btn cyan`,type:`button`,"data-bench-act":`copy`,"data-bench-id":e.benchId},`Copy Here`)),a.append(o,d,f),ke.appendChild(a)}}function Ne(e){return g=!!e,y.classList.toggle(`hidden`,!g),v.classList.toggle(`hidden`,!g),v.setAttribute(`aria-hidden`,g?`false`:`true`),g&&(Me(),S.focus?.({preventScroll:!0})),typeof m==`function`&&m(g),g}return S.addEventListener(`click`,()=>Ne(!1),_),v.addEventListener(`click`,()=>Ne(!1),_),window.addEventListener(`keydown`,e=>{g&&e.key===`Escape`&&(e.preventDefault(),Ne(!1))},_),Me(),Object.freeze({schema:W,isOpen:()=>g,open:()=>Ne(!0),close:()=>Ne(!1),toggle:()=>Ne(!g),refresh:Me,dispose(){g=!1;try{y.remove()}catch{}try{v.remove()}catch{}}})}var ha=new Set([`frank-chiral`,`belousov-zhabotinsky`,`prebiotic-raf`]),q=Object.freeze([Object.freeze({id:`materials`,label:`Materials`,icon:`⚛`,title:`Material Physics (Nuclear · Dirac-KS · Crystal MD · LLG Spin)`,modes:Object.freeze([Object.freeze({id:`nuclear-fission`,label:`Nuclear Fission Saddle (1 fm)`,scaleM:1e-15}),Object.freeze({id:`nuclear-tdse`,label:`Nuclear Alpha TDSE (1 fm)`,scaleM:1e-15}),Object.freeze({id:`atomic-orbital`,label:`Dirac-KS Atomic Orbital (1 Å)`,scaleM:1e-10}),Object.freeze({id:`crystal-md`,label:`WebGPU Crystal MD (1 nm)`,scaleM:1e-9}),Object.freeze({id:`spin-llg`,label:`3D LLG Spin Magnetism (1 nm)`,scaleM:1e-9})])}),Object.freeze({id:`organic`,label:`Organic`,icon:`⬡`,title:`Organic Chemistry (π-MO · Chirality · QEq Reactive MD · RD)`,modes:Object.freeze([Object.freeze({id:`sulflower-bearing`,label:`Sulflower Bearing C₁₆S₈@Calix[11]`,scaleM:1e-9}),Object.freeze({id:`benzene`,label:`Benzene 6π Aromatic (C₆H₆)`,scaleM:1e-10}),Object.freeze({id:`cyclobutadiene`,label:`Cyclobutadiene 4π Antiaromatic`,scaleM:1e-10}),Object.freeze({id:`naphthalene`,label:`Naphthalene 10π (C₁₀H₈)`,scaleM:1e-10}),Object.freeze({id:`butadiene`,label:`1,3-Butadiene Conjugated`,scaleM:1e-10}),Object.freeze({id:`adenine`,label:`Adenine Nucleobase (C₅H₅N₅)`,scaleM:1e-10}),Object.freeze({id:`cyclohexane`,label:`Cyclohexane Chair (C₆H₁₂)`,scaleM:1e-10}),Object.freeze({id:`butane`,label:`n-Butane Dihedral Rotor`,scaleM:1e-10}),Object.freeze({id:`l-alanine`,label:`L-Alanine (S) Chiral AA`,scaleM:1e-10}),Object.freeze({id:`d-alanine`,label:`D-Alanine (R) Enantiomer`,scaleM:1e-10}),Object.freeze({id:`ethanol`,label:`Ethanol Protic (C₂H₆O)`,scaleM:1e-10}),Object.freeze({id:`dimethyl-ether`,label:`Dimethyl Ether Isomer`,scaleM:1e-10}),Object.freeze({id:`ethanol-water-hbond`,label:`Ethanol–Water H-Bonds`,scaleM:1e-9}),Object.freeze({id:`sn2-walden`,label:`SN2 Walden Inversion (Cl⁻+CH₃Br)`,scaleM:1e-9}),Object.freeze({id:`diels-alder`,label:`Diels–Alder [4+2] Cycloaddition`,scaleM:1e-9}),Object.freeze({id:`acetic-acid`,label:`Acetic Acid pKa Titration`,scaleM:1e-10}),Object.freeze({id:`frank-chiral`,label:`Frank Chiral Breaking (128² RD)`,scaleM:1e-6}),Object.freeze({id:`belousov-zhabotinsky`,label:`BZ Chemical Spirals (128² RD)`,scaleM:1e-6}),Object.freeze({id:`prebiotic-raf`,label:`Prebiotic RAF Network (128² RD)`,scaleM:1e-6})])}),Object.freeze({id:`life`,label:`Bio Lab`,icon:`🧬`,title:`Biophysics & Emergent Life (Vivarium · Membranes · Folding · XNA · HH · Turing)`,modes:Object.freeze([Object.freeze({id:`organism-overview`,label:`3D Living Organism Vivarium (1 mm)`,scaleM:.001}),Object.freeze({id:`bio-mol-membrane`,label:`Native Membrane Biomolecule (1 Å)`,scaleM:1e-10}),Object.freeze({id:`amphipathic-helix-bundle`,label:`Protein α-Helix Folding (1 nm)`,scaleM:1e-9}),Object.freeze({id:`globular-hydrophobic-core`,label:`Enzyme Globule Folding (1 nm)`,scaleM:1e-9}),Object.freeze({id:`beta-hairpin-fold`,label:`β-Hairpin Sheet Fold (1 nm)`,scaleM:1e-9}),Object.freeze({id:`protocell-vesicle`,label:`3D Protocell Lipid Vesicle (1 µm)`,scaleM:1e-6}),Object.freeze({id:`lipid-bilayer`,label:`Fluid Lipid Bilayer Patch (1 µm)`,scaleM:1e-6}),Object.freeze({id:`lipid-soup`,label:`Amphiphile Self-Assembly (1 µm)`,scaleM:1e-6}),Object.freeze({id:`quasispecies-evolution`,label:`XNA Quasispecies & Eigen (1 µm)`,scaleM:1e-6}),Object.freeze({id:`excitable-spiral`,label:`Hodgkin–Huxley Spike Spirals (1 µm)`,scaleM:1e-6}),Object.freeze({id:`excitable-pulse`,label:`Metabolic Pacemaker Pulse (1 µm)`,scaleM:1e-6}),Object.freeze({id:`turing-spots`,label:`Turing Spots + 2K Cells (1 mm)`,scaleM:.001}),Object.freeze({id:`turing-labyrinth`,label:`Embryonic Stripes + 2K Cells (1 mm)`,scaleM:.001}),Object.freeze({id:`mitosis-division`,label:`Cellular Mitosis RD (1 mm)`,scaleM:.001})])})]),J=new Map(q.map(e=>[e.id,e]));function Y(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function ga(e=null){if(!e||typeof e!=`object`)return{Z:26,A:56,symbol:`Fe`,label:`Fe-56`,fromPart:!1};let t=String(e.isotope||``).trim().match(/^([A-Za-z]{1,3})[-\s]?(\d{1,3})$/);if(t){let e=f(t[1]);if(e>=1&&e<=118){let n=Math.max(e,Math.min(310,Math.trunc(Number(t[2]))));return{Z:e,A:n,symbol:d(e),label:`${d(e)}-${n}`,fromPart:!0}}}let n=String(e.material||``).trim(),r=f(n);if(r>=1&&r<=118){let e=g(r);return{Z:r,A:e,symbol:d(r),label:`${d(r)}-${e}`,fromPart:!0}}let i=n.match(/[A-Z][a-z]?/g)||[],a=26,o=!1;for(let e of i){let t=f(e);t>=1&&t<=118&&(!o||t>a)&&(a=t,o=!0)}let s=g(a);return{Z:a,A:s,symbol:d(a),label:o?`${d(a)}-${s} (from ${n})`:`Fe-56`,fromPart:o}}function _a(e=1,t=null){let n=Number.isFinite(e)&&e>0?e:1,r=Math.log10(n),i=ga(t),a=un(n,2);if(r<=-12.5){let e=i.Z>=90;return{regimeId:`nuclear`,regimeLabel:`Nuclear Scale`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:e?`nuclear-fission`:`nuclear-tdse`},chips:[{domain:`materials`,modeId:`nuclear-fission`,label:`⚛ ${i.symbol}-${i.A} Fission`,primary:e},{domain:`materials`,modeId:`nuclear-tdse`,label:`⚛ ${i.symbol}-${i.A} TDSE`,primary:!e}]}}return r<=-9.5?{regimeId:`atomic`,regimeLabel:`Atomic & Molecular Bonding`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:`atomic-orbital`},chips:[{domain:`materials`,modeId:`atomic-orbital`,label:`⚛ ${i.symbol} Dirac-KS`,primary:!0},{domain:`organic`,modeId:`benzene`,label:`⬡ Benzene 6π`,primary:!1},{domain:`life`,modeId:`bio-mol-membrane`,label:`🧬 Biomolecule`,primary:!1}]}:r<=-7.5?{regimeId:`nano`,regimeLabel:`Nanoscale · Crystal · Organic · Folding`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`materials`,modeId:`crystal-md`},chips:[{domain:`materials`,modeId:`crystal-md`,label:`⚛ ${i.symbol} Crystal MD`,primary:!0},{domain:`materials`,modeId:`spin-llg`,label:`⚛ 3D Spin LLG`,primary:!1},{domain:`organic`,modeId:`sulflower-bearing`,label:`⬡ Sulflower Bearing`,primary:!1},{domain:`life`,modeId:`amphipathic-helix-bundle`,label:`🧬 Protein Fold`,primary:!1}]}:r<=-4.5?{regimeId:`micro`,regimeLabel:`Microscale · Membranes · XNA · RD`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`life`,modeId:`protocell-vesicle`},chips:[{domain:`life`,modeId:`protocell-vesicle`,label:`🧬 Protocell Vesicle`,primary:!0},{domain:`life`,modeId:`excitable-spiral`,label:`🧬 HH Nerve Spiral`,primary:!1},{domain:`life`,modeId:`quasispecies-evolution`,label:`🧬 XNA Eigen`,primary:!1},{domain:`organic`,modeId:`belousov-zhabotinsky`,label:`⬡ BZ Spirals`,primary:!1}]}:r<=-1.5?{regimeId:`milli`,regimeLabel:`Millimeter · Organisms & Morphogenesis`,scaleM:n,scaleLabel:a,autoActivate:!0,primary:{domain:`life`,modeId:`organism-overview`},chips:[{domain:`life`,modeId:`organism-overview`,label:`🧬 3D Bio Vivarium`,primary:!0},{domain:`life`,modeId:`turing-spots`,label:`🧬 Turing + 2K Cells`,primary:!1},{domain:`materials`,modeId:`crystal-md`,label:`⚛ ${i.symbol} MD`,primary:!1}]}:{regimeId:r>3.5?`astro`:`macro`,regimeLabel:r>3.5?`Planetary to Cosmic Scale`:`Lab Bench & Industrial Scale`,scaleM:n,scaleLabel:a,autoActivate:!1,primary:null,chips:[{domain:`materials`,modeId:`atomic-orbital`,label:`⚛ ${i.symbol} Materials`,primary:!1},{domain:`organic`,modeId:`sulflower-bearing`,label:`⬡ Organic Lab`,primary:!1},{domain:`life`,modeId:`organism-overview`,label:`🧬 Bio Lab`,primary:!1}]}}function va(e,{title:t=``,series:n=[],xMin:r=0,xMax:i=1,yMin:a=0,yMax:o=1,vMarker:s=null,light:c=!1}={}){if(!e)return;let l=e.getContext(`2d`);if(!l)return;let u=e.width,d=e.height;l.fillStyle=c?`#f4f0e8`:`#050b14`,l.fillRect(0,0,u,d);let f=Math.max(10,u-26-8),p=Math.max(10,d-16-14),m=Math.max(1e-9,i-r),h=Math.max(1e-9,o-a),g=e=>26+(e-r)/m*f,_=e=>16+p-(e-a)/h*p;l.strokeStyle=c?`rgba(20,40,35,0.14)`:`rgba(140,180,220,0.14)`,l.lineWidth=1;for(let e=0;e<=3;e+=1){let t=16+e/3*p;l.beginPath(),l.moveTo(26,t),l.lineTo(u-8,t),l.stroke()}if(s!=null&&Number.isFinite(s)){let e=g(s);l.save(),l.strokeStyle=c?`#b45309`:`#facc15`,l.setLineDash([3,3]),l.beginPath(),l.moveTo(e,16),l.lineTo(e,16+p),l.stroke(),l.restore()}for(let e of n)if(!(!e.pts||e.pts.length<2)){l.strokeStyle=e.color||(c?`#0c7a57`:`#56f0b8`),l.lineWidth=e.width||1.8,l.beginPath();for(let t=0;t<e.pts.length;t+=1){let n=g(e.pts[t][0]),r=_(Math.max(a,Math.min(o,e.pts[t][1])));t===0?l.moveTo(n,r):l.lineTo(n,r)}l.stroke()}l.fillStyle=c?`#15221e`:`#c8e4dc`,l.font=`bold 9.5px ui-monospace, monospace`,l.fillText(t,6,11)}function ya({device:e,dockMountEl:t=null,scaleStripEl:n=null,viewportBarEl:r=null,autoCheckboxEl:i=null,headerBtnEl:a=null,getScaleM:o=()=>1,getCameraTarget:s=null,getSelectedPart:c=()=>null,isLightTheme:l=()=>!1,onSnapScale:u=null,onFocusDockTab:f=null,onStateChange:p=null,showToast:h=()=>{},signal:v=null}={}){let y=!1,C=null,w=null,ee=!0,T=!1,E=null,te=!1,D=[0,.35,0],O=1,k=0,A=!1,ne=!1,j=!1,M=26,re=56,ie=null,ae=null,oe=.62,se=null,ce=null,le=null,ue=null,de=3,fe=2,pe=0,me=0,he=!0,ge=null,_e=null,ve=null,ye=300,be=0,xe=null,N=null,Se=300,P=.5,Ce=!1,we=1,Te=null,Ee=null,De=null,Oe=null,ke=null,F=null,Ae=null,I=300,je=78.4,Me=7,Ne=!1,Pe=!0,Fe=0,Ie=0,Le=0,Re=1,ze=!0,Be=.45,Ve=1.85,He=.16,Ue=0,We=Rn(Ln[0]),Ge=(We.species||[]).find(e=>e.kingdom===`fauna`)||We.species?.[0]||null,Ke=Ge?Bn(Ge,We):null,L=null,qe=`vivarium`,Je=null,Ye=null,Xe=null,Ze=null,Qe=0,$e=0,et=0,tt=null,nt=1.85,rt=300,it=8,R=`HPPHH+PHHPPHH-PHPPPHHPPHH+PHHPPHH-PP`,at=300,ot=1.95,st=1.45,ct=.025,lt=4.5,ut=120,dt=.95,ft=1.6,pt=[],mt=[],ht=null,gt=null,_t=null,vt=null,yt=null;function bt(e){return e===`organism-overview`?`vivarium`:String(e||``).startsWith(`bio-mol-`)?`molecule`:e===`lipid-soup`||e===`protocell-vesicle`||e===`lipid-bilayer`?`membrane`:e===`amphipathic-helix-bundle`||e===`globular-hydrophobic-core`||e===`beta-hairpin-fold`?`fold`:e===`quasispecies-evolution`?`evo`:e===`excitable-spiral`||e===`excitable-pulse`?`hh`:`morph`}function xt(){try{le?.destroy?.()}catch{}le=null,ue=null;try{_e?.destroy?.()}catch{}_e=null,ve=null;try{xe?.destroy?.()}catch{}xe=null,N=null;try{F?.dispose?.()}catch{}F=null;try{Ae?.dispose?.()}catch{}if(Ae=null,De?.pointsBuffer)try{De.pointsBuffer.destroy()}catch{}De=null;try{L?.dispose?.()}catch{}if(L=null,Je?.pointsBuffer)try{Je.pointsBuffer.destroy()}catch{}Je=null,Qe=0,$e=0,et=0}function St(){e&&(Ye||=e.createBuffer({label:`ws-iv-viv-solid`,size:49152*48,usage:40}),Xe||=e.createBuffer({label:`ws-iv-viv-glass`,size:4096*48,usage:40}),Ze||=e.createBuffer({label:`ws-iv-viv-beads`,size:256*48,usage:136}))}function Ct(){if(!L||qe!==`vivarium`||!e)return;St();let t=L.buildFrameBuffers(),n=Math.min(4096,t.glassVertCount||0),r=Math.min(256,t.beadCount||0);if(tt?.vertsF32&&tt.vertCount>0){let n=Math.floor(Math.min(4092,t.envVertCount||0,t.solidVertCount||0)/3)*3,r=Math.floor(Math.min(49152-n,tt.vertCount)/3)*3;n>0&&e.queue.writeBuffer(Ye,0,t.solidF32.subarray(0,n*12)),r>0&&e.queue.writeBuffer(Ye,n*48,tt.vertsF32.subarray(0,r*12)),Qe=n+r}else{let n=Math.floor(Math.min(49152,t.solidVertCount||0)/3)*3;n>0&&e.queue.writeBuffer(Ye,0,t.solidF32.subarray(0,n*12)),Qe=n}n>0&&e.queue.writeBuffer(Xe,0,t.glassF32.subarray(0,n*12)),r>0&&e.queue.writeBuffer(Ze,0,t.beadsF32.subarray(0,r*12)),$e=n,et=r}function wt(){if(!e)return;fe=Math.max(0,Math.min(de-1,fe)),pe=Math.max(-fe,Math.min(fe,pe));let t=ae?.atom||null,n=null;if(Array.isArray(t?.orbitalWavefunctions)&&Array.isArray(t?.orbitals)){let e=t.orbitals.findIndex(e=>e.n===de&&e.l===fe);e>=0&&t.orbitalWavefunctions[e]&&(n=t.orbitalWavefunctions[e])}ge=$n(e,{Z:M,n:de,l:fe,m:pe,pointCount:48e3,rGrid:t?.radialGrid?.r||null,orbitalU:n,screeningExchange:!0,relativisticSpinOrbit:he,colorMode:me,reuseBuffer:ge?.pointsBuffer||null})}function Tt(){e&&(se=m(M,re),ce=_(e,{Z:M,A:re},{beta2:w===`nuclear-fission`?oe:0,dim:28,reuseBuffer:ce?.buffer||null}))}async function Et(t,n){let r=await Qn(e,M,{massNumberA:re,runNuclearGpuVolume:!1,runLiveMd:!1,returnOrbitalWavefunctions:t===`atomic-orbital`});if(n!==k||j)return;ie=r.bundle,ae=r.visualData;let i=ie.nuclear;if(re=i.A,t===`nuclear-fission`)se=m(M,re),oe=Math.min(1.25,Math.max(.2,se.saddleBeta||.65)),Tt();else if(t===`nuclear-tdse`)Tt(),le=Zn(e,ae?.nuclear||i),ue=await le.stepBatch(12);else if(t===`atomic-orbital`){let e=ae?.atom?.orbitals,t=(Array.isArray(e)&&e.length>0?e[e.length-1]:null)||ie.electronic?.valenceShell||{n:M<=2?1:M<=10?2:M<=18?3:4,l:M<=4?0:M<=20?1:2};de=Math.max(1,Math.min(6,Math.trunc(Number(t.n)||3))),fe=Math.max(0,Math.min(de-1,Math.trunc(Number(t.l)||0))),pe=0,wt()}else if(t===`crystal-md`){let t=ae?.bulk||{},n=ae?.thermo?.potential||{},r=Math.max(1,Number(i.atomicMassU||re||28)),a=Math.max(20,Number(ie.thermodynamic?.meltingPointK||600));ye=Math.round(Math.max(40,Math.min(a*.55,450)));let o=x({crystalStructure:t.crystalStructure||`fcc`,cellsVec:[3,3,3],latticeConstantA:n.mdLatticeConstantA||Math.max(2.5,Number(t.latticeConstantA||3.6)),massU:r,temperatureK:ye}),s=Math.min(Number(n.rcutA)||6,.48*Math.min(...o.boxLengthsA));_e=S(e,{...o,potentialModel:n.potentialModel||`lj`,epsilonEv:n.epsilonEv??.15,sigmaOrR0A:n.sigmaOrR0A??o.rNearestNeighborA/1.12246,alphaOrLambda:n.alphaOrLambda??1,rcutA:s,eamAEv:n.eamAEv??0,eamBeta:n.eamBeta??0,swGamma:n.swGamma??0,dtFs:Math.min(2,Math.max(.45,.09*Math.sqrt(r))),targetTemperatureK:ye,thermostatCouplingFs:18,meltingPointK:a,bulkModulusGPa:Math.max(1,Number(t.bulkModulusPa||4e10)/1e9),cohesiveEnergyEv:Math.max(.05,Number(t.cohesiveEnergyEv||2))}),ve=await _e.stepBatch(8,{readTelemetry:!0,temperatureK:ye})}else t===`spin-llg`&&(xe=er(e,ie.electromagnetic||{},ie.mechanical||{},{nx:6,ny:6,nz:6,temperatureK:Se,fieldBZTesla:P}),xe.stepSync(12,{temperatureK:Se,fieldBZTesla:P,collectObsOnLast:!0}),N=await xe.readTelemetry())}async function Dt(t,n,r=null){if(ha.has(t))Te=null,Ee=null,Oe=null,ke=null,Ae=Fn(e,{width:128,height:128,mode:t,kInhib:Ve,feedRate:He}),await Ae.step({dt:.16,substeps:24,readTelemetry:!0});else{if(Te=r||qn(t),Ee=await Un(e,Te),n!==k||j)return;Fe=Ee?.piAtomCount>0?Ee.homoIndex??0:0,Pe=t!==`sulflower-bearing`&&(Ee?.piAtomCount||0)>0,Ee?.piAtomCount>0&&(De=Wn(e,Te,Ee,{moIndex:Fe})),Oe=Gn(Te,{dielectricEr:je}),ke=Pn(Te,Me,je),Le=0,F=kn(e,{graph:Te,temperatureK:I,dielectricEr:je}),Te.rotorMeta?.kind===`molecular-bearing`&&F.setReactionProgress(Be),await F.step({dt:.012,substeps:6,readTelemetry:!0})}}async function Ot(t,n){qe=bt(t),Ke=Ge?Bn(Ge,We):null;let r=Ke;if(qe===`vivarium`){L=zn(Ge,We),tt=null,L.step(.02),Ct();let t=Ge?.developmentalGenome;t&&Vn(e,t,{gridDim:36,turingDim:16,turingSteps:20,maxVerts:36e3,scaleOut:t.kingdom===`flora`?2.1:t.kingdom===`fungi`?1.85:2.15,offset:[0,t.medium===`buoyant`||t.medium===`aerial`||t.medium===`aquatic`?-.45:-1.86,0],formatMode:0}).then(e=>{j||n!==k||qe!==`vivarium`||e?.vertsF32&&e.vertCount>0&&(tt=e,Ct())}).catch(()=>{})}else if(qe===`molecule`){let i=r?.molecules?.[t]||r?.molecules?.[`bio-mol-membrane`]||{graph:qn(`l-alanine`)};L=kn(e,{graph:i.graph,temperatureK:r?.baseTempK??300,dielectricEr:r?.dielectricEr??78.4}),await L.step({dt:.014,substeps:6,readTelemetry:!0});try{let t=await Un(e,i.graph);t?.piAtomCount>=2&&n===k&&!j&&(Je=Wn(e,i.graph,t,{moIndex:t.homoIndex??0,pointCount:4096}))}catch{}}else if(qe===`membrane`){let n=t===`protocell-vesicle`?`vesicle`:t===`lipid-bilayer`?`bilayer`:`soup`;L=An(e,{lipidCount:n===`vesicle`?280:240,initMode:n,hydrophobicCoupling:nt,temperatureK:rt,osmoticPressure:0,solventPolarity:r?.solventPolarity??1,isMonolayer:!!r?.isMonolayer}),await L.step({dt:.015,substeps:8,readTelemetry:!0})}else if(qe===`fold`)R=jn[t]?.sequence||r?.foldSeq||R,L=Mn(e,{sequence:R,temperatureK:at,hydrophobicCoupling:ot,hBondStrength:st,dielectricEr:r?.dielectricEr??78.4}),await L.step({dt:.014,substeps:12,readTelemetry:!0});else if(qe===`evo`)L=On(e,{populationCount:1024,mutationRateMu:ct,selectionBeta:lt,temperatureK:r?.baseTempK??310}),await L.step({substeps:6,readTelemetry:!0});else if(qe===`hh`)L=Nn(e,{width:128,height:128,initSpiral:t!==`excitable-pulse`,pacemakerMode:t===`excitable-pulse`,gNa:ut,gK:36,deltaPsiMv:160,deltaPh:1,uncouplerLeak:0}),await L.step({dt:.025,substeps:16,readTelemetry:!0});else{let n=In[t]?t:`turing-spots`,r=In[n];L=Hn(e,{width:128,height:128,agentCount:2048,regimeId:n,feedF:r.F,killK:r.k,v0Propel:dt,chemoGain:ft}),L.setDiffusionRatio(2),await L.step({substeps:24,readTelemetry:!0})}}async function kt(t,n=null,{snapScale:r=!1,syncPart:i=!0,focusDock:a=!1,customGraph:l=null}={}){if(j||!e)return Bt();let d=J.get(t);if(!d)return Bt();let m=n&&d.modes.some(e=>e.id===n)?n:d.modes[0].id,g=d.modes.find(e=>e.id===m),_=++k;if(i&&t===`materials`){let e=ga(c());e.fromPart&&(M=e.Z,re=e.A)}if(y=!0,C=t,w=m,A=!0,pt=[],mt=[],xt(),r&&g?.scaleM&&u){te=!0;try{u(g.scaleM)}finally{te=!1}}O=Math.max(1e-16,Number(o())||Number(g?.scaleM)||1);let v=typeof s==`function`?s():null;D=Array.isArray(v)&&v.length>=3&&v.every(Number.isFinite)?[v[0],v[1],v[2]]:[0,.38*O,0],E=_a(o(),c()).regimeId,a&&f&&f(),Ft(),It();try{t===`materials`?await Et(m,_):t===`organic`?await Dt(m,_,l):t===`life`&&await Ot(m,_)}catch(e){console.error(`[ws-scale-lab-init-error]`,e),h(`Scale Lab init error: ${e?.message||e}`)}return _!==k||j?Bt():(A=!1,Ft(),It(),Nt(),p?.(Bt()),Bt())}function At({silent:e=!1}={}){return y?(++k,A=!1,y=!1,C=null,w=null,E=_a(o(),c()).regimeId,xt(),Ft(),It(),p?.(Bt()),e||h(`In-volume Scale Lab cleared`,1400),Bt()):Bt()}async function jt(t=1/60){if(!y||!ee||A||ne||j||!e)return;ne=!0;let n=k;try{if(C===`materials`){if(w===`nuclear-fission`)oe=(oe+t*.24)%1.28,Tt();else if(w===`nuclear-tdse`&&le){let e=await le.stepBatch(8,{nonBlocking:!0});e&&n===k&&(ue=e,e.stepCount>=1200&&le.resetWavepacket())}else if(w===`crystal-md`&&_e){let e=await _e.stepBatch(4,{readTelemetry:!0,temperatureK:ye,nonBlocking:!0});e&&n===k&&(ve=e,pt.push(Number(e.temperatureK)||ye),mt.push(Number(e.msdA2)||0),pt.length>60&&(pt.shift(),mt.shift()))}else if(w===`spin-llg`&&xe){Ce&&(P+=we*.08,P>=5&&(P=5,we=-1),P<=-5&&(P=-5,we=1)),xe.stepSync(6,{temperatureK:Se,fieldBZTesla:P,collectObsOnLast:!0});let e=await xe.readTelemetry({nonBlocking:!0});e&&n===k&&(N=e,pt.push(Number(e.mz)||0),mt.push(P),pt.length>80&&(pt.shift(),mt.shift()))}}else if(C===`organic`){if(F){let e=F;if((w===`sn2-walden`||w===`diels-alder`)&&ze&&(Le+=Re*.008,Le>=1&&(Le=1,Re=-1),Le<=0&&(Le=0,Re=1),e.setReactionProgress(Le)),await e.step({dt:.012,substeps:3,readTelemetry:!0}),n!==k||j||F!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.instTempK)||I),pt.length>60&&pt.shift())}else if(Ae){let e=Ae;if(await e.step({dt:.16,substeps:6,readTelemetry:!0}),n!==k||j||Ae!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.localChiralPurity)||0),mt.push(Number(t.globalEnantiomericExcess)||0),pt.length>60&&(pt.shift(),mt.shift()))}}else if(C===`life`&&L){let e=L;if(qe===`vivarium`){e.step(Math.min(.05,t)),Ct();let n=e.getTelemetry();n&&(pt.push(Number(n.kleiberWatts)||0),pt.length>60&&pt.shift())}else if(qe===`molecule`)await e.step({dt:.014,substeps:3,readTelemetry:!0});else if(qe===`membrane`){if(await e.step({dt:.015,substeps:4,readTelemetry:!0}),n!==k||j||L!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.meanTailCoordination)||0),mt.push(Number(t.radialHeadOrder)||0),pt.length>60&&(pt.shift(),mt.shift()))}else if(qe===`fold`){if(await e.step({dt:.014,substeps:6,readTelemetry:!0}),n!==k||j||L!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.radiusOfGyrationA)||0),pt.length>60&&pt.shift())}else if(qe===`evo`){if(await e.step({substeps:3,readTelemetry:!0}),n!==k||j||L!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.meanFitness)||0),pt.length>60&&pt.shift())}else if(qe===`hh`){if(await e.step({dt:.025,substeps:6,readTelemetry:!0}),n!==k||j||L!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.peakVoltageMv)||-65),pt.length>60&&pt.shift())}else{if(await e.step({substeps:6,readTelemetry:!0}),n!==k||j||L!==e)return;let t=e.getTelemetry();t&&(pt.push(Number(t.patternContrast)||0),pt.length>60&&pt.shift())}}n===k&&!j&&Nt()}catch(e){n===k&&!j&&console.error(`[ws-scale-lab-step-error]`,e)}finally{ne=!1}}function Mt(){if(!y||!C)return null;let e=Math.max(1e-16,Number(O)||Number(o())||1),t=[D[0],Math.max(D[1],.58*e),D[2]];if(C===`materials`){if((w===`nuclear-fission`||w===`nuclear-tdse`)&&ce?.buffer)return{centerWorldM:t,scaleToWorldM:.62*e,volume3d:{buffer:ce.buffer,dim:ce.dim,boxHalfLocal:1,densityScale:2.35}};if(w===`atomic-orbital`&&ge?.pointsBuffer)return{centerWorldM:t,scaleToWorldM:.72*e,pointCloud:{buffer:ge.pointsBuffer,count:ge.pointCount,pointSizeLocal:.013,opacity:.075,colorA:me===1?[.1,.84,1,1]:[.22,.76,1,1],colorB:me===1?[1,.24,.64,1]:[.76,.26,.98,1]}};if(w===`crystal-md`&&_e?.positionsBuffer){let n=_e.boxLengthsA||[10,10,10],r=Math.max(4,n[0],n[1],n[2]);return{centerWorldM:t,scaleToWorldM:1.15*e/r,mdAtoms:{positionsBuffer:_e.positionsBuffer,velocitiesBuffer:_e.velocitiesBuffer,atomCount:_e.atomCount,boxLengthsA:n,atomicZ:M,radiusLocal:Math.max(.45,(_e.rNearestNeighborA||2.6)*.34),colorMode:be,tempScaleK:Math.max(300,Number(ie?.thermodynamic?.meltingPointK||900))}}}if(w===`spin-llg`&&xe){let n=xe.dims||[6,6,6],r=Math.max(2,n[0],n[1],n[2]);return{centerWorldM:t,scaleToWorldM:1.2*e/r,spinLattice:{spinsBuffer:xe.getActiveSpinsBuffer(),dims:n,spacingLocal:.92}}}return null}if(C===`organic`){if(F){let n=w===`sulflower-bearing`?18:8.5;return{centerWorldM:t,scaleToWorldM:1.35*e/n,organicMol:{atomsBuffer:F.getResidentAtomsBuffer(),atomCount:F.atomCount,bondsBuffer:F.getResidentBondsBuffer(),bondCount:F.bondCount,piCloudBuffer:De?.pointsBuffer||null,piCloudCount:De?.pointCount||0,showPiMo:Pe,espBlend:Ne?.92:0,repStyle:Ie,sphereScale:1,piPointSize:.18}}}if(Ae){let t=w===`frank-chiral`?0:w===`belousov-zhabotinsky`?1:2;return{centerWorldM:[D[0],Math.max(D[1]-.14*e,.14*e),D[2]],scaleToWorldM:1.55*e/13,spatialField:{fieldBuffer:Ae.getResidentFieldBuffer(),fieldMode:t,fieldW:128,fieldH:128}}}return null}if(C===`life`&&L){let n=Ge?.primaryRgb||[.22,.85,.62],r=Ge?.secondaryRgb||[.92,.68,.24];if(qe===`vivarium`&&Ye&&Qe>0){let t=L.getTelemetry?.();return{centerWorldM:[D[0],Math.max(D[1],.52*e),D[2]],scaleToWorldM:1.35*e/5.5,bioEntities:{solidMeshBuffer:Ye,solidMeshVertCount:Qe,glassMeshBuffer:Xe,glassMeshVertCount:$e,beadsBuffer:Ze,beadCount:et,linkMode:0,linkCount:0,sphereScale:.72,orgTintA:[n[0],n[1],n[2],Number(t?.arousal??.2)],orgTintB:[r[0],r[1],r[2],Number(Ge?.developmentalGenome?.gaitFreqHz??1.25)]}}}return qe===`molecule`?{centerWorldM:t,scaleToWorldM:1.25*e/9,organicMol:{atomsBuffer:L.getResidentAtomsBuffer(),atomCount:L.atomCount,bondsBuffer:L.getResidentBondsBuffer(),bondCount:L.bondCount,piCloudBuffer:Je?.pointsBuffer||null,piCloudCount:Je?.pointCount||0,showPiMo:!0,espBlend:0,repStyle:0,sphereScale:1,piPointSize:.17}}:qe===`membrane`?{centerWorldM:t,scaleToWorldM:1.4*e/15,bioEntities:{beadsBuffer:L.getResidentBeadsBuffer(),beadCount:L.beadCount,linkMode:2,linkCount:L.lipidCount*2,clipZ:it>=7.8?999:it,sphereScale:1,orgTintA:[n[0],n[1],n[2],.45],orgTintB:[r[0],r[1],r[2],0]}}:qe===`fold`?{centerWorldM:t,scaleToWorldM:1.35*e/14,bioEntities:{beadsBuffer:L.getResidentResiduesBuffer(),beadCount:L.residueCount,linkMode:1,linkCount:Math.max(0,L.residueCount-1),clipZ:999,sphereScale:1.12,orgTintA:[n[0],n[1],n[2],.35],orgTintB:[r[0],r[1],r[2],0]}}:qe===`evo`?{centerWorldM:t,scaleToWorldM:1.4*e/14,bioEntities:{beadsBuffer:L.getResidentPopulationBuffer(),beadCount:L.populationCount,linkMode:0,linkCount:0,clipZ:999,sphereScale:1.18,orgTintA:[n[0],n[1],n[2],.5],orgTintB:[r[0],r[1],r[2],.33]}}:qe===`hh`?{centerWorldM:[D[0],Math.max(D[1]-.14*e,.14*e),D[2]],scaleToWorldM:1.55*e/13,spatialField:{fieldBuffer:L.getResidentFieldBuffer(),fieldMode:3,fieldW:L.width||128,fieldH:L.height||128,orgTintA:[n[0],n[1],n[2],.55],orgTintB:[r[0],r[1],r[2],0]}}:{centerWorldM:[D[0],Math.max(D[1]-.14*e,.14*e),D[2]],scaleToWorldM:1.55*e/16,spatialField:{fieldBuffer:L.getResidentFieldBuffer(),fieldMode:4,fieldW:L.width||128,fieldH:L.height||128,orgTintA:[n[0],n[1],n[2],.72],orgTintB:[r[0],r[1],r[2],0]},bioEntities:{beadsBuffer:L.getResidentAgentsBuffer(),beadCount:L.agentCount,linkMode:0,linkCount:0,clipZ:999,sphereScale:.95,orgTintA:[n[0],n[1],n[2],.72],orgTintB:[r[0],r[1],r[2],0]}}}return null}function Nt(){if(!y)return;let e=l(),t=[];if(C===`materials`){let n=d(M),r=ie?.nuclear;if(w===`nuclear-fission`&&se){t.push([`Nuclide`,`${n}-${re} (Z=${M})`]),t.push([`E_B / A`,`${(r?.bindingPerNucleonMeV??0).toFixed(3)} MeV`]),t.push([`Fissility x`,`${(se.fissility??0).toFixed(3)}`]),t.push([`Barrier / β₂`,`${(se.barrierMeV??0).toFixed(2)} MeV · ${oe.toFixed(2)}`]);let i=Array.from(se.betas||[],(e,t)=>[e,se.deltaEMeV?.[t]??0]),a=i.map(e=>e[1]);va(ht,{title:`Bohr-Wheeler ΔE(β₂) · ${n}-${re}`,series:[{pts:i,color:e?`#0c7a57`:`#56f0b8`}],xMin:0,xMax:1.35,yMin:Math.min(-25,...a),yMax:Math.max(10,...a)*1.15,vMarker:oe,light:e})}else if(w===`nuclear-tdse`){if(t.push([`Nuclide`,`${n}-${re}`]),t.push([`Q_eff`,`${(ue?.qEffMeV??0).toFixed(2)} MeV`]),t.push([`P_inside`,`${((ue?.pInside??1)*100).toFixed(1)}%`]),t.push([`P_tunneled`,`${((ue?.pTunneled??0)*100).toFixed(2)}%`]),ue?.rGridFm){let t=ue.rGridFm,r=ue.potRawMeV,i=ue.prob,a=Math.max(1e-6,...i);va(ht,{title:`Nuclear TDSE V(r) & |ψ|² · ${n}-${re}`,series:[{pts:Array.from(t,(e,t)=>[e,r[t]]),color:`#f59e0b`},{pts:Array.from(t,(e,t)=>[e,i[t]/a*28]),color:`#38bdf8`}],xMin:0,xMax:t[t.length-1]||30,yMin:-40,yMax:35,light:e})}}else if(w===`atomic-orbital`){let r=[`s`,`p`,`d`,`f`,`g`,`h`][fe]||String(fe),i=Number(ie?.atomic?.totalEnergyHa);t.push([`Atom / Orbital`,`${n} (Z=${M}) · ${de}${r} m=${pe}`]),t.push([`Dirac-KS E_tot`,Number.isFinite(i)?`${i.toFixed(1)} Ha`:ie?.atomic?.configurationString||`—`]),t.push([`GPU Points`,`${ge?.pointCount||0}`]),t.push([`Extent / Nodes`,`${(ge?.rExtentBohr??0).toFixed(2)} a₀ · ${ge?.radialNodeCount??0}`]);let a=ae?.atom?.radialGrid?.r,o=ae?.atom?.radialGrid?.rho;if(a&&o){let t=[],r=1e-4;for(let e=0;e<a.length&&!(a[e]>10);e+=2){let n=a[e]*a[e]*o[e];n>r&&(r=n),t.push([a[e],n])}va(ht,{title:`Dirac-KS Radial 4πr²ρ(r) · ${n}`,series:[{pts:t,color:`#38bdf8`}],xMin:0,xMax:10,yMin:0,yMax:r*1.15,light:e})}}else w===`crystal-md`?(t.push([`Crystal`,`${n} · ${_e?.atomCount||0} atoms`]),t.push([`T_inst / T_m`,`${Math.round(ve?.temperatureK??ye)} K / ${Math.round(ie?.thermodynamic?.meltingPointK??600)} K`]),t.push([`Pressure`,`${(ve?.pressureGPa??0).toFixed(2)} GPa`]),t.push([`MSD`,`${(ve?.msdA2??0).toFixed(3)} Å²`]),va(ht,{title:`WebGPU MD Temperature T(t) · ${n}`,series:[{pts:pt.map((e,t)=>[t,e]),color:`#f59e0b`}],xMin:0,xMax:Math.max(10,pt.length),yMin:0,yMax:Math.max(400,...pt)*1.15,light:e})):w===`spin-llg`&&(t.push([`Phase`,`${xe?.params?.magneticPhase||`paramagnetic`}`]),t.push([`M_z / |M|`,`${(N?.mz??0).toFixed(3)} / ${(N?.mMag??0).toFixed(3)}`]),t.push([`T / B_z`,`${Math.round(Se)} K · ${P.toFixed(2)} T`]),t.push([`Spins`,`${xe?.spinCount||216} (3D sLLG)`]),va(ht,{title:`3D sLLG Magnetization M_z(t) · ${n}`,series:[{pts:pt.map((e,t)=>[t,e]),color:`#38bdf8`}],xMin:0,xMax:Math.max(10,pt.length),yMin:-1.1,yMax:1.1,light:e}))}else if(C===`organic`){if(F&&Te){let n=F.getTelemetry();t.push([`Molecule`,`${Te.formula} (${Te.atomCount} atoms)`]),t.push([`HOMO–LUMO`,Ee?.piAtomCount?`${Ee.homoLumoGapEv.toFixed(2)} eV`:`${Math.round(n?.instTempK||I)} K`]),t.push([`QEq Dipole`,`${(Oe?.dipoleDebye??0).toFixed(2)} D · Q=${(ke?.netChargeAtPh??0).toFixed(2)}`]),t.push([`Bonds / H-B`,`${n?.activeBondCount||0} cov · ${n?.hBondCount||0} H-b`]);let r=Array.from({length:29},(e,t)=>{let n=t*.5;return[n,Pn(Te,n,je).netChargeAtPh]});va(ht,{title:`QEq Titration Q(pH) · ${Te.formula}`,series:[{pts:r,color:`#38bdf8`}],xMin:0,xMax:14,yMin:-2.2,yMax:2.2,vMarker:Me,light:e})}else if(Ae){let n=Ae.getTelemetry();t.push([`Mode`,w]),t.push([`Chiral Purity`,`${((n?.localChiralPurity??0)*100).toFixed(1)}%`]),t.push([`Global ee`,`${((n?.globalEnantiomericExcess??0)*100).toFixed(1)}%`]),t.push([`k_inhib / Feed`,`${Ve.toFixed(2)} · ${He.toFixed(2)}`]),va(ht,{title:`128² Autocatalytic Purity & ee(t)`,series:[{pts:pt.map((e,t)=>[t,e]),color:`#38bdf8`},{pts:mt.map((e,t)=>[t,Math.abs(e)]),color:`#f472b6`}],xMin:0,xMax:Math.max(10,pt.length),yMin:0,yMax:1.05,light:e})}}else if(C===`life`&&L){let n=L.getTelemetry?.()||{};t.push([`Organism`,`${Ge?.speciesName||`Specimen`}`]),t.push([`World`,`${We?.worldName||`Earth`} (${We?.solventFormula||`H2O`})`]),qe===`vivarium`?(t.push([`Metabolism`,`${(n.kleiberWatts??0).toFixed(2)} W · ${Math.round(n.chamberTempK??288)} K`]),t.push([`Arousal`,`${((n.arousal??0)*100).toFixed(0)}% · ${Ge?.morphClass||``}`])):qe===`membrane`?(t.push([`Tail Coord`,`${(n.meanTailCoordination??0).toFixed(2)} nbrs`]),t.push([`Head Order`,`${(n.radialHeadOrder??0).toFixed(3)}`])):qe===`fold`?(t.push([`R_g`,`${(n.radiusOfGyrationA??0).toFixed(2)} Å`]),t.push([`k_cat / k_0`,`${(n.catalyticRateBoost??1).toFixed(1)}×`])):qe===`evo`?(t.push([`Mean Fitness`,`${(n.meanFitness??0).toFixed(3)}`]),t.push([`Mutation μ`,`${ct.toFixed(3)} (μ_c≈0.112)`])):qe===`hh`?(t.push([`Peak V_m`,`${(n.peakVoltageMv??-65).toFixed(1)} mV`]),t.push([`ATP Rate`,`${(n.atpSynthaseRate??0).toFixed(2)}`])):qe===`morph`?(t.push([`Contrast`,`${(n.patternContrast??0).toFixed(3)}`]),t.push([`Agents`,`${L.agentCount||2048} cells`])):(t.push([`Atoms`,`${L.atomCount||0}`]),t.push([`Bonds`,`${n.activeBondCount||0} cov`]));let r=pt.length?pt:[0,1];va(ht,{title:`Live Bio Trajectory (${qe})`,series:[{pts:pt.map((e,t)=>[t,e]),color:e?`#0c7a57`:`#34d399`}],xMin:0,xMax:Math.max(10,pt.length),yMin:Math.min(0,...r),yMax:Math.max(1,...r)*1.15,light:e})}if(gt){gt.replaceChildren();for(let[e,n]of t){let t=Y(`div`,{className:`tel-box`});t.appendChild(Y(`span`,{className:`tel-k`},e)),t.appendChild(Y(`span`,{className:`tel-v`},n)),gt.appendChild(t)}}}function Pt(e,{label:t,min:n,max:r,step:i,value:a,formatVal:o=e=>String(e),onInput:s}){let c=Y(`div`,{className:`field-row`}),l=Y(`div`,{className:`dt-header`});l.appendChild(Y(`label`,{},t));let u=Y(`span`,{className:`badge`},o(a));l.appendChild(u);let d=Y(`input`,{type:`range`,min:n,max:r,step:i,value:a});return d.addEventListener(`input`,()=>{let e=Number(d.value);u.textContent=o(e),s(e)},{signal:v}),c.appendChild(l),c.appendChild(d),e.appendChild(c),{inp:d,badge:u}}function Ft(){if(!t)return;t.replaceChildren();let e=Y(`div`,{className:`grid-4 ws-slab-dom-row`});for(let t of q){let n=Y(`button`,{className:`btn${y&&C===t.id?` active`:``}`,type:`button`,"data-slab-domain":t.id,title:t.title},`${t.icon} ${t.label}`);n.addEventListener(`click`,()=>{let e=_a(o(),c()).chips.find(e=>e.domain===t.id);kt(t.id,e?.modeId||t.modes[0].id,{snapScale:!e,syncPart:!0})},{signal:v}),e.appendChild(n)}let n=Y(`button`,{className:`btn${y?``:` active`}`,type:`button`,"data-slab-domain":`off`,title:`Hide in-volume Scale Lab overlay and view standard Workshop CAD/Multiphysics only`},`✕ Off`);if(n.addEventListener(`click`,()=>At(),{signal:v}),e.appendChild(n),t.appendChild(e),!y){let e=_a(o(),c());t.appendChild(Y(`div`,{className:`note-muted`},`Pick Materials, Organic, or Bio Lab above — or click a scale-matched chip in the Scale Atlas — to run ULG's full GPU engines directly inside this same 3D Workshop viewport volume (${e.scaleLabel}).`));return}let r=J.get(C),i=Y(`div`,{className:`field-row`});i.appendChild(Y(`label`,{},`${r.icon} ${r.label} Simulation Mode`)),vt=Y(`select`,{id:`sel-ws-scale-lab-mode`,"aria-label":`In-Volume Scale Lab Mode`});for(let e of r.modes){let t=Y(`option`,{value:e.id},e.label);e.id===w&&(t.selected=!0),vt.appendChild(t)}vt.addEventListener(`change`,()=>{kt(C,vt.value,{snapScale:!0,syncPart:!1})},{signal:v}),i.appendChild(vt),t.appendChild(i);let a=Y(`div`,{className:`grid-3`}),s=Y(`button`,{className:`btn primary`,type:`button`},ee?`⏸ Pause`:`▶ Play`);s.addEventListener(`click`,()=>{ee=!ee,s.textContent=ee?`⏸ Pause`:`▶ Play`},{signal:v});let l=Y(`button`,{className:`btn`,type:`button`},`↺ Reset`);l.addEventListener(`click`,()=>{kt(C,w,{snapScale:!1,syncPart:!1})},{signal:v});let u=Y(`button`,{className:`btn cyan`,type:`button`,title:`Sync Z/A from selected Workshop part`},`⟳ Part`);if(u.addEventListener(`click`,()=>{let e=ga(c());M=e.Z,re=e.A,kt(C,w,{snapScale:!1,syncPart:!0}),h(`Synced ${e.label} into in-volume ${r.label} lab`,1600)},{signal:v}),a.appendChild(s),a.appendChild(l),a.appendChild(u),t.appendChild(a),_t=Y(`div`,{className:`part-form`}),C===`materials`){if(Pt(_t,{label:`Element Z (1..118)`,min:1,max:118,step:1,value:M,formatVal:e=>`Z=${Math.round(e)} (${d(Math.round(e))})`,onInput:e=>{M=Math.round(e),re=g(M),kt(`materials`,w,{snapScale:!1,syncPart:!1})}}),w===`nuclear-fission`)Pt(_t,{label:`Quadrupole Deformation β₂`,min:0,max:1.32,step:.02,value:oe,formatVal:e=>e.toFixed(2),onInput:e=>{oe=e,ee=!1,Tt(),Nt()}});else if(w===`atomic-orbital`){Pt(_t,{label:`Principal Quantum n`,min:1,max:6,step:1,value:de,formatVal:e=>`n=${Math.round(e)}`,onInput:e=>{de=Math.round(e),fe=Math.min(fe,de-1),pe=Math.max(-fe,Math.min(fe,pe)),wt(),Ft(),Nt()}}),Pt(_t,{label:`Angular Momentum l`,min:0,max:Math.max(0,de-1),step:1,value:fe,formatVal:e=>`l=${Math.round(e)} (${[`s`,`p`,`d`,`f`,`g`,`h`][Math.round(e)]||``})`,onInput:e=>{fe=Math.round(e),pe=Math.max(-fe,Math.min(fe,pe)),wt(),Ft(),Nt()}}),Pt(_t,{label:`Magnetic Quantum m`,min:-fe,max:fe,step:1,value:pe,formatVal:e=>`m=${Math.round(e)}`,onInput:e=>{pe=Math.round(e),wt(),Nt()}});let e=Y(`div`,{className:`grid-2`}),t=Y(`button`,{className:`btn${me===1?` active`:``}`,type:`button`},me===1?`±ψ Phase`:`Radial Shells`);t.addEventListener(`click`,()=>{me^=1,wt(),Ft()},{signal:v});let n=Y(`button`,{className:`btn${he?` active`:``}`,type:`button`},he?`Dirac Rel: ON`:`Dirac Rel: OFF`);n.addEventListener(`click`,()=>{he=!he,wt(),Ft()},{signal:v}),e.appendChild(t),e.appendChild(n),_t.appendChild(e)}else if(w===`crystal-md`){Pt(_t,{label:`MD Temperature T`,min:20,max:4e3,step:20,value:ye,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{ye=Math.round(e)}});let e=Y(`div`,{className:`grid-2`}),t=Y(`button`,{className:`btn${be===1?` active`:``}`,type:`button`},be===1?`Color: Thermal`:`Color: PBR`);t.addEventListener(`click`,()=>{be^=1,Ft()},{signal:v});let n=Y(`button`,{className:`btn`,type:`button`},`Apply 4% Strain`);n.addEventListener(`click`,()=>{_e?.setExperimentMode?.(b.STRAIN),_e?.applyStrain?.({strainX:.04,shearXY:0})},{signal:v}),e.appendChild(t),e.appendChild(n),_t.appendChild(e)}else if(w===`spin-llg`){Pt(_t,{label:`Spin Temp T`,min:10,max:1800,step:10,value:Se,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{Se=Math.round(e)}}),Pt(_t,{label:`External Field B_z`,min:-5,max:5,step:.1,value:P,formatVal:e=>`${e.toFixed(1)} T`,onInput:e=>{P=e}});let e=Y(`button`,{className:`btn${Ce?` active`:``}`,type:`button`},Ce?`Hysteresis Sweep: ON`:`Hysteresis Sweep: OFF`);e.addEventListener(`click`,()=>{Ce=!Ce,Ft()},{signal:v}),_t.appendChild(e)}}else if(C===`organic`)if(ha.has(w))Pt(_t,{label:`Chiral Antagonism k_inhib`,min:0,max:3,step:.05,value:Ve,formatVal:e=>e.toFixed(2),onInput:e=>{Ve=e,Ae?.setKInhib?.(e)}}),Pt(_t,{label:`Feedstock Flux`,min:0,max:.45,step:.01,value:He,formatVal:e=>e.toFixed(2),onInput:e=>{He=e,Ae?.setFeedRate?.(e)}});else{Pt(_t,{label:`Temperature T`,min:40,max:1e3,step:10,value:I,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{I=e,F?.setTemperatureK?.(e)}}),Pt(_t,{label:`Solvent Dielectric ε_r`,min:1,max:80,step:.5,value:je,formatVal:e=>e.toFixed(1),onInput:e=>{je=e,F?.setDielectricEr?.(e),Te&&(Oe=Gn(Te,{dielectricEr:je}),ke=Pn(Te,Me,je)),Nt()}}),Pt(_t,{label:`Solution pH`,min:0,max:14,step:.2,value:Me,formatVal:e=>e.toFixed(1),onInput:e=>{Me=e,Te&&(ke=Pn(Te,Me,je)),Nt()}}),w===`sulflower-bearing`&&Pt(_t,{label:`Bearing Torque τ`,min:0,max:1.5,step:.05,value:Be,formatVal:e=>e.toFixed(2),onInput:e=>{Be=e,F?.setReactionProgress?.(e)}}),(w===`sn2-walden`||w===`diels-alder`)&&Pt(_t,{label:`Reaction Drive ξ`,min:0,max:1,step:.02,value:Le,formatVal:e=>e.toFixed(2),onInput:e=>{Le=e,ze=!1,F?.setReactionProgress?.(e)}});let e=Y(`div`,{className:`grid-3`}),t=Y(`button`,{className:`btn${Pe?` active`:``}`,type:`button`},`π-MO`);t.addEventListener(`click`,()=>{Pe=!Pe,Ft()},{signal:v});let n=Y(`button`,{className:`btn${Ne?` active`:``}`,type:`button`},`ESP QEq`);n.addEventListener(`click`,()=>{Ne=!Ne,Ft()},{signal:v});let r=Y(`button`,{className:`btn`,type:`button`},`🪞 R↔S`);r.addEventListener(`click`,()=>{Te&&kt(`organic`,w,{snapScale:!1,syncPart:!1,customGraph:Kn(Te)})},{signal:v}),e.appendChild(t),e.appendChild(n),e.appendChild(r),_t.appendChild(e);let i=Y(`div`,{className:`grid-3`});[`Ball&Stick`,`CPK vdW`,`Licorice`].forEach((e,t)=>{let n=Y(`button`,{className:`btn${Ie===t?` active`:``}`,type:`button`},e);n.addEventListener(`click`,()=>{Ie=t,Ft()},{signal:v}),i.appendChild(n)}),_t.appendChild(i)}else if(C===`life`){let e=Y(`div`,{className:`field-row`});e.appendChild(Y(`label`,{},`Xenobiology World Profile`));let t=Y(`select`,{"aria-label":`Xenobiology World Preset`});if(Ln.forEach((e,n)=>{let r=Y(`option`,{value:String(n)},e.label||e.worldName||e.id||`World ${n+1}`);n===Ue&&(r.selected=!0),t.appendChild(r)}),t.addEventListener(`change`,()=>{Ue=Math.max(0,Math.min(Ln.length-1,Number(t.value)||0)),We=Rn(Ln[Ue]),Ge=(We.species||[]).find(e=>e.kingdom===`fauna`)||We.species?.[0]||null,kt(`life`,w,{snapScale:!1,syncPart:!1})},{signal:v}),e.appendChild(t),_t.appendChild(e),qe===`vivarium`){let e=Y(`div`,{className:`grid-4`});for(let[t,n]of[[`probe`,`👉 Probe`],[`heat`,`🔥 Heat`],[`cool`,`❄️ Cool`],[`stim`,`⚡ Stim`]]){let r=Y(`button`,{className:`btn`,type:`button`},n);r.addEventListener(`click`,()=>{if(!L)return;let e=[...L.state?.pos||[0,0,0]];L.applyInteraction(t,{id:`head`,center:e,point:e},e),Ct(),Nt()},{signal:v}),e.appendChild(r)}_t.appendChild(e)}else if(qe===`membrane`)Pt(_t,{label:`Hydrophobic ε_hp`,min:0,max:3,step:.05,value:nt,formatVal:e=>e.toFixed(2),onInput:e=>{nt=e,L?.setHydrophobicCoupling?.(e)}}),Pt(_t,{label:`3D Cutaway clipZ`,min:-5.5,max:8,step:.25,value:it,formatVal:e=>e>=7.8?`Full`:`${e.toFixed(1)} Å`,onInput:e=>{it=e}}),Pt(_t,{label:`Temperature T`,min:75,max:750,step:10,value:rt,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{rt=e,L?.setTemperatureK?.(e)}});else if(qe===`fold`)Pt(_t,{label:`Folding Temp T`,min:100,max:850,step:10,value:at,formatVal:e=>`${Math.round(e)} K`,onInput:e=>{at=e,L?.setTemperatureK?.(e)}}),Pt(_t,{label:`Hydrophobic ε_hp`,min:0,max:3,step:.05,value:ot,formatVal:e=>e.toFixed(2),onInput:e=>{ot=e,L?.setHydrophobicCoupling?.(e)}}),Pt(_t,{label:`H-Bond ε_hb`,min:0,max:3,step:.05,value:st,formatVal:e=>e.toFixed(2),onInput:e=>{st=e,L?.setHBondStrength?.(e)}});else if(qe===`evo`)Pt(_t,{label:`Mutation Rate μ`,min:0,max:.45,step:.005,value:ct,formatVal:e=>e.toFixed(3),onInput:e=>{ct=e,L?.setMutationRateMu?.(e)}}),Pt(_t,{label:`Selection β`,min:0,max:10,step:.2,value:lt,formatVal:e=>e.toFixed(1),onInput:e=>{lt=e,L?.setSelectionBeta?.(e)}});else if(qe===`hh`){Pt(_t,{label:`Na⁺ Conductance g_Na`,min:0,max:200,step:5,value:ut,formatVal:e=>`${Math.round(e)} mS`,onInput:e=>{ut=e,L?.setGNa?.(e)}});let e=Y(`div`,{className:`grid-2`}),t=Y(`button`,{className:`btn primary`,type:`button`},`⚡ Stimulate`);t.addEventListener(`click`,()=>L?.triggerStimulus?.(),{signal:v});let n=Y(`button`,{className:`btn danger`,type:`button`},`TTX Block (g_Na=0)`);n.addEventListener(`click`,()=>{ut=0,L?.setGNa?.(0),Ft()},{signal:v}),e.appendChild(t),e.appendChild(n),_t.appendChild(e)}else qe===`morph`&&(Pt(_t,{label:`Active Speed v₀`,min:0,max:2.5,step:.05,value:dt,formatVal:e=>e.toFixed(2),onInput:e=>{dt=e,L?.setV0Propel?.(e)}}),Pt(_t,{label:`Chemotaxis Gain`,min:0,max:4,step:.1,value:ft,formatVal:e=>e.toFixed(1),onInput:e=>{ft=e,L?.setChemoGain?.(e)}}))}t.appendChild(_t),gt=Y(`div`,{className:`tel-grid`}),t.appendChild(gt),ht=Y(`canvas`,{className:`ws-scale-lab-plot`,width:280,height:112}),t.appendChild(ht)}function It(){let e=_a(o(),c());if(a&&(a.classList.toggle(`active`,y),a.setAttribute(`aria-pressed`,y?`true`:`false`)),n){n.replaceChildren();let t=Y(`div`,{className:`ws-scale-lab-hdr`});t.appendChild(Y(`span`,{className:`ws-scale-lab-title`},`In-Volume Labs · ${e.regimeLabel}`)),yt=Y(`span`,{className:`badge`},y?`${C}`:`3D Bench`),t.appendChild(yt),n.appendChild(t);let r=Y(`div`,{className:`ws-scale-lab-chips`});for(let t of e.chips){let n=y&&C===t.domain&&w===t.modeId,i=Y(`button`,{className:`btn ws-scale-lab-chip${t.primary?` cyan`:``}${n?` active`:``}`,type:`button`,"data-slab-domain":t.domain,"data-slab-mode":t.modeId},t.label);i.addEventListener(`click`,()=>{kt(t.domain,t.modeId,{snapScale:!e.autoActivate,syncPart:!0,focusDock:!0})},{signal:v}),r.appendChild(i)}if(y){let e=Y(`button`,{className:`btn ws-scale-lab-chip`,type:`button`,"data-slab-off":`1`},`✕ Clear`);e.addEventListener(`click`,()=>At(),{signal:v}),r.appendChild(e)}n.appendChild(r)}if(r){r.replaceChildren();let t=y||T&&e.autoActivate;if(r.classList.toggle(`hidden`,!t),t){r.appendChild(Y(`span`,{className:`ws-vlab-label`},`${e.scaleLabel} In-Volume:`));for(let t of e.chips.slice(0,4)){let e=Y(`button`,{className:`btn ws-vlab-btn${y&&C===t.domain&&w===t.modeId?` primary active`:t.primary?` cyan`:``}`,type:`button`,"data-slab-domain":t.domain,"data-slab-mode":t.modeId},t.label);e.addEventListener(`click`,()=>{kt(t.domain,t.modeId,{snapScale:!1,syncPart:!0,focusDock:!0})},{signal:v}),r.appendChild(e)}if(y){let e=Y(`button`,{className:`btn ws-vlab-btn`,type:`button`,"data-slab-off":`1`,title:`Clear in-volume scale overlay`},`✕`);e.addEventListener(`click`,()=>At(),{signal:v}),r.appendChild(e)}}}}function Lt({allowAutoActivate:e=!0}={}){if(j||te)return;let t=_a(o(),c());It(),!(!e||!T)&&t.regimeId!==E&&(E=t.regimeId,t.autoActivate&&t.primary?kt(t.primary.domain,t.primary.modeId,{snapScale:!1,syncPart:!0,focusDock:!0}):!t.autoActivate&&y&&At({silent:!0}))}function Rt(e){return T=!!e,i&&(i.checked=T),E=null,T&&Lt({allowAutoActivate:!0}),T}function zt(e,t){return e===`Z`?(M=Math.max(1,Math.min(118,Math.round(Number(t)||26))),re=g(M),kt(`materials`,w||`atomic-orbital`,{snapScale:!1,syncPart:!1})):e===`beta2`?(oe=Math.max(0,Math.min(1.35,Number(t)||0)),Tt()):e===`n`?(de=Math.max(1,Math.min(6,Math.round(Number(t)||3))),wt()):e===`l`?(fe=Math.max(0,Math.min(de-1,Math.round(Number(t)||0))),wt()):e===`m`?(pe=Math.max(-fe,Math.min(fe,Math.round(Number(t)||0))),wt()):e===`mdTempK`?ye=Math.max(20,Number(t)||300):e===`spinFieldB`?P=Number(t)||0:e===`orgTempK`?(I=Number(t)||300,F?.setTemperatureK?.(I)):e===`orgEsp`?Ne=!!t:e===`bioMemClipZ`?it=Number(t)||8:e===`bioMemEps`&&(nt=Number(t)||1.85,L?.setHydrophobicCoupling?.(nt)),Nt(),Bt()}function Bt(){let e=_a(o(),c());return{active:y,ready:y&&!A&&!!Mt(),domain:C,modeId:w,playing:ee,autoByScale:T,regimeId:e.regimeId,scaleM:o(),hasRenderScene:!!Mt(),materials:C===`materials`?{Z:M,A:re,orbN:de,orbL:fe,orbM:pe,fissionBeta2:oe,mdAtomCount:_e?.atomCount||0,spinCount:xe?.spinCount||0,orbPointCount:ge?.pointCount||0}:null,organic:C===`organic`?{formula:Te?.formula||null,atomCount:F?.atomCount||0,isSpatial:ha.has(w),esp:Ne,showPi:Pe}:null,life:C===`life`?{layer:qe,species:Ge?.speciesName||null,world:We?.worldName||null,vivSolidVerts:Qe,beadCount:L?.beadCount||L?.residueCount||L?.populationCount||L?.agentCount||0}:null}}return i&&(i.checked=T,i.addEventListener(`change`,()=>Rt(!!i.checked),{signal:v})),a?.addEventListener(`click`,()=>{if(y)f?.();else{let e=_a(o(),c()),t=e.primary||{domain:`materials`,modeId:`atomic-orbital`};kt(t.domain,t.modeId,{snapScale:!e.autoActivate,syncPart:!0,focusDock:!0})}},{signal:v}),Ft(),It(),{activate:kt,deactivate:At,isActive:()=>y,stepFrame:jt,stepNow:async(e=1/60)=>{let t=ee;ee=!0;try{await jt(e)}finally{ee=t}return Bt()},recenterToCamera:()=>{O=Math.max(1e-16,Number(o())||O);let e=typeof s==`function`?s():null;Array.isArray(e)&&e.length>=3&&e.every(Number.isFinite)&&(D=[e[0],e[1],e[2]])},getRenderScene:Mt,getState:Bt,setParam:zt,setAutoByScale:Rt,refreshForScaleAndPart:Lt,syncTheme:()=>{y&&Nt()},dispose(){j=!0,xt();try{ce?.buffer?.destroy?.()}catch{}try{ge?.pointsBuffer?.destroy?.()}catch{}try{Ye?.destroy?.()}catch{}try{Xe?.destroy?.()}catch{}try{Ze?.destroy?.()}catch{}}}}var ba=Object.freeze({id:`paper-light`,label:`Paper Light`,background:[236,234,227],surface:[244,242,236],surfaceStrong:[255,254,250],border:[148,160,152],text:[21,34,30],muted:[75,97,90],accent:[12,122,87],onAccent:[255,255,255],isLight:!0,success:[22,128,72],warning:[180,83,9],danger:[185,28,28]}),xa=Object.freeze({id:`section9`,label:`Section 9`,background:[7,13,20],surface:[10,17,28],surfaceStrong:[16,26,42],border:[54,118,102],text:[230,244,240],muted:[143,178,170],accent:[86,240,184],onAccent:[4,16,13],isLight:!1,success:[75,232,154],warning:[245,158,11],danger:[248,113,113]});function Sa(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Ca(e,t=2){return Number.isFinite(e)?Number(e).toFixed(t):`0`}function wa(e,t){let n=Number(e);if(!Number.isFinite(n))return`0 ${t}`;let r=Math.abs(n);return r>=1e21?`${n.toExponential(2)} ${t}`:r>=0xde0b6b3a7640000?`${(n/0xde0b6b3a7640000).toFixed(2)} E${t}`:r>=0x38d7ea4c68000?`${(n/0x38d7ea4c68000).toFixed(2)} P${t}`:r>=0xe8d4a51000?`${(n/0xe8d4a51000).toFixed(2)} T${t}`:r>=1e9?`${(n/1e9).toFixed(2)} G${t}`:r>=1e6?`${(n/1e6).toFixed(2)} M${t}`:r>=1e3?`${(n/1e3).toFixed(2)} k${t}`:`${n.toFixed(r<10?2:1)} ${t}`}function Ta(e){return N(e).groups.length}async function Ea(){let e=c({labId:`workshop`});kt();let t=document.getElementById(`ws-canvas`);if(!t)throw Error(`Missing #ws-canvas`);function n(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(1,Math.round(e.width*n)),i=Math.max(1,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}n();let r=new AbortController,i=r.signal,{device:a}=await ee({label:`ulg-workshop`,xrCompatible:!0});a.addEventListener(`uncapturederror`,e=>{console.error(`[ulg-workshop-gpu-error]`,e?.error?.message||e)},{signal:i});let o=Pi(a,t),s=Ee(),u=e=>document.getElementById(e),f=u(`btn-mode-build`),p=u(`btn-mode-sim`),m=u(`btn-sim-play`),h=u(`btn-sim-step`),g=u(`btn-sim-reset`),_=u(`btn-cam-zoom-in`),v=u(`btn-cam-zoom-out`),y=u(`btn-cam-frame`),b=u(`btn-open-law-graph`),x=u(`btn-workshop-labs`),S=u(`btn-workshop-mp`),T=u(`ws-scale-lab-strip`),E=u(`chk-scale-auto-lab`),te=u(`ws-viewport-lab-strip`),D=u(`btn-workshop-xr`),O=u(`embedded-deploy-bar`),k=u(`embedded-planet-chip`),re=u(`btn-deploy-to-world`),de=u(`btn-theme-toggle`),pe=u(`btn-mobile-parts`),he=u(`btn-mobile-insp`),_e=u(`btn-close-left`),xe=u(`btn-close-right`),Se=u(`mobile-backdrop`),Ce=u(`panel-left`),Te=u(`panel-right`),De=u(`sel-preset`),Ae=u(`btn-load-preset`),je=u(`btn-empty-canvas`),Fe=u(`link-preset-direct`),ze=u(`link-preset-sim`),Ue=u(`btn-copy-preset-link`),Ge=u(`preset-desc`),L=u(`sel-add-mat`),qe=u(`sel-add-isotope`),et=u(`sel-add-polytope`),rt=u(`btn-open-add-mat-selector`),ct=u(`btn-add-polytope-mesh`),pt=u(`chk-grid-snap`),ht=u(`lbl-grid-snap`),yt=u(`rng-working-scale`),Dt=u(`scale-level-badge`),Vt=u(`scale-regime-bar`),Ut=u(`scale-atlas-readout`),Qt=u(`btn-scale-focus`),ln=u(`btn-tool-box-select`),dn=u(`ws-marquee-box`),gn=u(`ws-marquee-badge`),_n=u(`inspector-sel-badge`),yn=u(`btn-snap-concentric`),Cn=u(`btn-snap-flush`),Tn=u(`parts-list`),On=u(`parts-count-badge`),kn=u(`btn-weld-selected`),An=u(`btn-unweld-selected`),jn=u(`btn-dup-part`),Mn=u(`btn-del-part`),Nn=u(`inp-tpl-name`),Pn=u(`btn-save-tpl`),Fn=u(`btn-distill-eshkol`),In=u(`eshkol-status`),Ln=u(`tpl-list`),Rn=u(`btn-export-json`),zn=u(`btn-import-json`),Bn=u(`json-io-box`),Vn=u(`txt-json-io`),Hn=u(`btn-apply-import`),Un=u(`btn-close-json`),Wn=u(`no-sel-msg`),Gn=u(`part-form`),Kn=u(`inp-part-name`),qn=u(`sel-part-shape`),Jn=u(`sel-part-mat`),Yn=u(`sel-part-isotope`),Xn=u(`sel-part-polytope`),Zn=u(`btn-open-part-mat-selector`),Qn=u(`btn-apply-polytope-habit`),$n=u(`mat-physics-readout`),er=u(`chk-part-static`),tr=u(`inp-part-weld`),nr=u(`inp-px`),rr=u(`inp-py`),ir=u(`inp-pz`),ar=u(`inp-sx`),or=u(`inp-sy`),sr=u(`inp-sz`),cr=u(`inp-rx`),lr=u(`inp-ry`),ur=u(`inp-rz`),dr=u(`inp-inner`),fr=u(`inp-teeth`),pr=u(`inp-temp`),mr=u(`inp-density`),hr=u(`inp-wz`),gr=u(`inp-mx`),_r=u(`inp-my`),vr=u(`inp-mz`),yr=u(`inp-coil`),br=u(`sel-cavity`),xr=u(`row-shape-extras`),Sr=u(`field-inner`),Cr=u(`field-teeth`),wr=u(`row-em-mag`),Tr=u(`row-em-coil-cavity`),Er=u(`field-coil`),Dr=u(`field-cavity`),Or=u(`sel-env`),kr=u(`sel-overlay`),Ar=u(`chk-env-floor`),jr=u(`chk-env-gravity`),Mr=u(`tab-btn-inspector`),Nr=u(`tab-btn-law-graph`),Pr=u(`tab-btn-em`),Lr=u(`tab-btn-scale-lab`),Rr=u(`tab-law-count`),zr=u(`tab-em-badge`),Br=u(`tab-scale-lab-badge`),Vr=u(`em-card-badge`),Hr=u(`scale-lab-card-badge`),Ur=u(`card-inspector`),Wr=u(`card-law-graph`),Gr=u(`card-em-sensor`),Kr=u(`card-scale-lab`),qr=u(`workshop-em-sensor-mount`),Jr=u(`workshop-scale-lab-mount`),Yr=u(`law-graph-entity-badge`),Xr=u(`btn-expand-law-graph`),Zr=u(`law-graph-svg`),Qr=u(`law-graph-detail`),$r=u(`rng-sim-dt`),ei=u(`val-sim-dt`),ti=u(`dt-presets`),ai=u(`inp-sim-dt`),oi=u(`hud-mode`),si=u(`hud-bodies`),ci=u(`hud-scale`),li=u(`hud-physics`),ui=u(`hud-em`),di=u(`hud-fps`),fi=u(`hud-track`),pi=u(`hud-track-zoom`),mi=u(`toast-msg`),hi=u(`tel-ke`),gi=u(`tel-vel`),_i=u(`tel-temp`),vi=u(`tel-contacts`),yi=u(`tel-em`),bi=u(`tel-tau`),xi=u(`tel-fvm`),Si=u(`tel-nuc`),Ci=u(`card-eshkol-live-law`),wi=u(`workshop-eshkol-live-law-mount`),Ti=u(`workshop-eshkol-law-readout`);De.replaceChildren();let Ei=Sa(`optgroup`,{label:`Lab-Scale Emergent Machines (1–9 · 1 m)`}),Di=Sa(`optgroup`,{label:`40-OOM Scale-Ladder & ICF Defaults (10–18 · 6 nm → 200 Mpc)`});s.forEach((e,t)=>{let n=Sa(`option`,{value:e.id},e.name);t<9?Ei.appendChild(n):Di.appendChild(n)}),De.appendChild(Ei),Di.childElementCount>0&&De.appendChild(Di);function Oi(e,{includeAuto:t=!1}={}){if(!e)return;let n=e.value;e.replaceChildren(),t&&e.appendChild(Sa(`option`,{value:``},`Auto (By Shape)`));let r=new Set,i=se();if(i.length>0){let t=Sa(`optgroup`,{label:`Custom User Compounds & Molecules`});for(let e of i)r.add(e.key),t.appendChild(Sa(`option`,{value:e.key},`${e.name} (${e.displayFormula})`));e.appendChild(t)}let a=Sa(`optgroup`,{label:`Curated Engineering & Physics Materials`});for(let e of ie)r.has(e.key)||(r.add(e.key),a.appendChild(Sa(`option`,{value:e.key},e.label)));e.appendChild(a);let o=Sa(`optgroup`,{label:`All Gate 1 Elements (Z = 1..118)`});for(let e=1;e<=118;e+=1){let t=d(e);!t||r.has(t)||o.appendChild(Sa(`option`,{value:t},`Z=${e} · ${t}`))}e.appendChild(o),n&&Array.from(e.options).some(e=>e.value===n)&&(e.value=n)}function ki(e,t,n=null){if(!e)return;if(e.replaceChildren(),!t){e.appendChild(Sa(`option`,{value:``},`Auto (Default Crystal)`)),e.value=``,e.disabled=!0;return}e.disabled=!1;let r=oe(t),i=r.suggestedStructureId||`fcc-A1`;if(e.appendChild(Sa(`option`,{value:``},`Auto (${i})`)),r.knownPolymorphs.length>0){let t=Sa(`optgroup`,{label:`Known Polymorphs (${r.materialKey})`});for(let e of r.knownPolymorphs)t.appendChild(Sa(`option`,{value:e.id},`${e.label} [${e.structure.spaceGroup.symbol}]`));e.appendChild(t)}let a=Sa(`optgroup`,{label:`All Ice9 Polytopes (What-If)`});for(let e of r.whatIfPolytopes)a.appendChild(Sa(`option`,{value:e.id},e.label));e.appendChild(a),e.value=ae(n)||``}function Ai(e,t,n=null){if(!e)return;if(e.replaceChildren(),e.appendChild(Sa(`option`,{value:``},`Natural / Standard`)),!t){e.value=``,e.disabled=!0;return}e.disabled=!1;let r=A(t),i=j(t,n),a=!1;for(let t of r)t.isotope===i&&(a=!0),e.appendChild(Sa(`option`,{value:t.isotope},t.label));i&&!a&&e.appendChild(Sa(`option`,{value:i},`${i} (Custom Gate 1)`)),e.value=i||``}qn.replaceChildren();for(let e of $e)qn.appendChild(Sa(`option`,{value:e},e));Oi(Jn,{includeAuto:!1}),Oi(L,{includeAuto:!0}),Ai(qe,L?.value||``,null),ki(et,L?.value||``,null),Or.replaceChildren();for(let e of Object.values(bn))Or.appendChild(Sa(`option`,{value:e.id},e.label));let ji=qt(window.location.search,window.location.hash,s,`electric-motor-cart`),Mi=ji.startEmpty,Ni=!1,z=`build`,Li=!0,Wi=gt(ji.simDtSec??.016666666666666666,{allowExtended:!0}),Gi=!!ji.hasCustomDt,Ki=null,qi=!1,Ji=0,Xi=!1,Zi=Promise.resolve(),B=!1,Qi=!1;function ea(e){Ji+=1,qi=!0;let t=Zi.catch(()=>{}).then(async()=>Qi||B?null:e());return Zi=t.catch(()=>{}).finally(()=>{Ji=Math.max(0,Ji-1),qi=Ji>0}),t}let ta=`orbit`,na=0,ra=ji.emSensor?fe(ji.emSensor.log10LambdaMin,ji.emSensor.log10LambdaMax,{active:ji.emSensor.active,preset:ji.emSensor.preset,gain:ji.emSensor.gain}):ge(),ia=null,aa=typeof window<`u`?new URLSearchParams(window.location?.search||``).get(`emlines`):null,oa={enabled:!!(aa&&aa!==`0`&&aa!==`false`),mode:aa===`b`||aa===`j`||aa===`both`?aa:`both`},sa=1,ca=1,la=!1,V=null,ua=-1,H=Re(Mi?{id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[],workingScaleM:ji.hasCustomScale?ji.workingScaleM:null}:ji.resolvedPreset||s[0]),da=Lt(ji.hasCustomScale?ji.workingScaleM:H.workingScaleM??1),U=we(H),W=null,G=H.parts.length>0?0:-1,K=-1,pa=G,ha=!1,q=new Set(G>=0?[G]:[]),J=null,Y=null,ga=Oe(),va=!0,Ea=0,Da=null,Oa=performance.now(),ka=60,Aa=0,ja=null,Ma=null,Na=new URL(`./service-assets/eshkol/ulg_mpm_emitter.mjs`,document.baseURI).href,Pa=new URL(`./service-assets/eshkol/vm`,document.baseURI).href;function Fa(){return ja||Qi||!wi||(ja=C(wi,{emitterUrl:Na,vmBaseUrl:Pa,getGpuDevice:()=>Qi||B?null:a,onCompiled(e){if(!e||e.ok!==!0||e.wgslErrors!==0||typeof e.wgsl!=`string`||e.wgsl.trim().length===0||!e.lawHashSha256)return;let t=Number(e.coupling?.bulkModulusFactor),n=Number(e.coupling?.thermalAlphaFactor),r=Number.isFinite(t)&&t>0?Math.min(10,Math.max(.1,t)):1,i=Number.isFinite(n)&&n>0?Math.min(10,Math.max(.1,n)):1,a=Number.isFinite(Number(e.compileMs))?Number(e.compileMs):0,o=Object.freeze({bulkModulusFactor:r,thermalAlphaFactor:i});Ma=Object.freeze({lawHashSha256:String(e.lawHashSha256),wgslHashSha256:String(e.wgslHashSha256||``),wgslChars:e.wgsl.length,coupling:o,compileMs:a,schemaVersion:String(e.schema||`ulg2.view.eshkol-live-law-panel.v1`)}),Ti&&(Ti.textContent=`law: ${Ma.lawHashSha256.slice(0,10)} | k_eff=${r.toFixed(2)}x | alpha=${i.toFixed(2)}x (${a.toFixed(1)} ms)`)}})),ja}Ci&&(Ci.addEventListener(`toggle`,()=>{Ci.open&&Fa()},{signal:i}),Ci.querySelector(`summary`)?.addEventListener(`click`,()=>{Ci.open||Fa()},{signal:i}),Ci.open&&Fa());let X={yaw:.62,pitch:.42,distance:2.65,target:[0,.55,0]};function Ia(){let e=W?.scaleChart||U?.scaleChart;return(!e||e.isIdentityChart!==!1)&&H.floorEnabled!==!1&&da>=.02&&da<=5e3}function La(){return da>=.25&&da<=4?.05:.05*10**Math.round(Math.log10(Lt(da)))}function Ra(){let e=Math.max(1e-16,Number.isFinite(X.distance)?X.distance:2.65);return{threshold:e*.032,length:e*.168}}function za(){return ot}function Ba(){return ut}function Va(){Number.isFinite(X.yaw)||(X.yaw=.62),Number.isFinite(X.pitch)||(X.pitch=.42);let e=Ia();X.pitch=Math.max(e?.06:-1.48,Math.min(1.48,X.pitch)),X.distance=sn(Number.isFinite(X.distance)?X.distance:2.65*da,ot,ut),!Array.isArray(X.target)||X.target.length<3?X.target=[0,.55*da,0]:(Number.isFinite(X.target[0])||(X.target[0]=0),Number.isFinite(X.target[1])||(X.target[1]=.55*da),Number.isFinite(X.target[2])||(X.target[2]=0),e?X.target[1]=Math.max(.05,X.target[1]):(X.target[0]=Math.max(-P,Math.min(P,X.target[0])),X.target[1]=Math.max(-P,Math.min(P,X.target[1])),X.target[2]=Math.max(-P,Math.min(P,X.target[2]))))}function Ha(){let e=document.documentElement,t=e.getAttribute(`data-ulg-theme`);return t===`paper-light`||t===`paper`||e.getAttribute(`data-ulg-theme-mode`)===`light`}let Ua=null,Wa=!1;function Ga(){let e=Ha();de.setAttribute(`aria-pressed`,e?`true`:`false`);let t=document.querySelector(`meta[name="theme-color"]`);t&&t.setAttribute(`content`,e?`#eceae3`:`#070d14`),Ua?.syncTheme?.()}let Ka=new MutationObserver(()=>Ga());Ka.observe(document.documentElement,{attributes:!0,attributeFilter:[`data-ulg-theme`,`data-ulg-theme-mode`]}),Ga();let qa=null;a.lost.then(e=>{Qi||(B=!0,qa?.abort(),qa=null,fs(!1),ps(),z===`simulate`&&hs(`build`),di.textContent=`GPU LOST`,Z(`WebGPU device lost (${e?.reason||`unknown`}). Reload to recover.`,6e3))}).catch(()=>{});function Z(e,t=2400){mi.textContent=String(e),mi.classList.remove(`hidden`),Da&&clearTimeout(Da),Da=setTimeout(()=>{mi.classList.add(`hidden`)},t)}let Ja=null;function Ya({restoreFocus:e=!0}={}){if(!Bn||Bn.classList.contains(`hidden`))return;let t=Bn.contains(document.activeElement);Bn.classList.add(`hidden`),e&&t&&Ja&&typeof Ja.focus==`function`&&Ja.focus()}function Xa({restoreFocus:e=!0}={}){let t=Ce.classList.contains(`mobile-open`),n=Te.classList.contains(`mobile-open`),r=document.activeElement,i=Ce.contains(r),a=Te.contains(r),o=!r||r===document.body||r===document.documentElement;Ce.classList.remove(`mobile-open`),Te.classList.remove(`mobile-open`),Se?.classList.add(`hidden`),pe.setAttribute(`aria-expanded`,`false`),he.setAttribute(`aria-expanded`,`false`),e&&window.innerWidth<=980&&(t||n)&&(i||a||o)&&((i||t)&&!a?pe.focus?.():(a||n)&&he.focus?.())}function Za(){let e=Ce.classList.contains(`mobile-open`),t=Te.classList.contains(`mobile-open`);Se?.classList.toggle(`hidden`,!e&&!t),pe.setAttribute(`aria-expanded`,e?`true`:`false`),he.setAttribute(`aria-expanded`,t?`true`:`false`)}function Qa(){if(V){t.style.cursor=V.kind===`interact`||V.kind===`marquee-or-click`?`crosshair`:`grabbing`;return}z===`simulate`&&ta!==`orbit`||z===`build`&&ha&&$?.getSelectionMode?.()===`body`?t.style.cursor=`crosshair`:z===`build`&&ua>=0?t.style.cursor=`pointer`:t.style.cursor=`grab`}function $a(){dn?.classList.add(`hidden`)}function eo({releaseCapture:e=!0}={}){if(e&&V&&V.pointerId!==void 0&&V.pointerType!==`touch`)try{t.hasPointerCapture?.(V.pointerId)&&t.releasePointerCapture(V.pointerId)}catch{}V=null,$a(),W&&W.setInteraction(null),Qa()}function to(){Number.isFinite(X.yaw)||(X.yaw=.62),Number.isFinite(X.pitch)||(X.pitch=.42);let e=Math.log10(Lt(da)),t=H.parts.filter(t=>{let n=Math.max(vn,t.scale[0],t.scale[1],t.scale[2]);return Math.abs(Math.log10(n/.14)-e)<=1.25});if(t.length>0){let e=1/0,n=-1/0,r=1/0,i=-1/0,a=1/0,o=-1/0;for(let s of t)e=Math.min(e,s.pos[0]-s.scale[0]),n=Math.max(n,s.pos[0]+s.scale[0]),r=Math.min(r,s.pos[1]-s.scale[1]),i=Math.max(i,s.pos[1]+s.scale[1]),a=Math.min(a,s.pos[2]-s.scale[2]),o=Math.max(o,s.pos[2]+s.scale[2]);X.target=[.5*(e+n),.5*(r+i),.5*(a+o)],X.distance=Math.max(da*.6,Math.hypot(n-e,i-r,o-a))*1.65}else X.target=da>=1e6?[0,0,0]:[0,.55*da,0],X.distance=2.85*da;Va()}function no({smooth:e=!1}={}){if(Number.isFinite(X.yaw)||(X.yaw=.62),Number.isFinite(X.pitch)||(X.pitch=.42),z===`simulate`&&J){let t=Xo(J);if(t){J.lastPos=[...t.pos],J.boundRSi=t.boundRSi;let n=sn(Math.max(Ia()?.55:t.boundRSi*3.8,t.boundRSi*3.8),ot,ut);e?Y=n:(X.target=[...t.pos],X.distance=n,Y=null,Va(),oo({syncUrl:!1}));return}}if(z===`simulate`&&W){let e=W.compiled||U,t=W.getTelemetry?.(),n=Number.isFinite(e?.scaleChart?.chartScaleM)&&e.scaleChart.chartScaleM>0?e.scaleChart.chartScaleM:1,r=1/0,i=-1/0,a=1/0,o=-1/0,s=1/0,c=-1/0,l=0,u=Array.isArray(e?.subPrims)?e.subPrims:[],d=Array.isArray(t?.bodies)?t.bodies:[];for(let e=0;e<u.length;e+=1){let t=u[e],f=d[t.bodyIdx];if(!f||Number.isFinite(f.intactFrac)&&f.intactFrac<.05)continue;let p=Bi(t,f,{chartScaleM:n});if(!p)continue;let m=p.boundRSi;r=Math.min(r,p.pos[0]-m),i=Math.max(i,p.pos[0]+m),a=Math.min(a,p.pos[1]-m),o=Math.max(o,p.pos[1]+m),s=Math.min(s,p.pos[2]-m),c=Math.max(c,p.pos[2]+m),l+=1}let f=Array.isArray(e?.selfGravitatingHydroParts)?e.selfGravitatingHydroParts:[];for(let e=0;e<f.length;e+=1){let n=Vi(f[e],e,f,t?.stellarHydro||null,t?.simTimeS||0,H.parts);if(!n)continue;let u=n.boundRSi;r=Math.min(r,n.pos[0]-u),i=Math.max(i,n.pos[0]+u),a=Math.min(a,n.pos[1]-u),o=Math.max(o,n.pos[1]+u),s=Math.min(s,n.pos[2]-u),c=Math.max(c,n.pos[2]+u),l+=1}if(l>0&&Number.isFinite(r)){let e=Math.hypot(i-r,o-a,c-s);Ia()?(X.target=[.5*(r+i),Math.max(.25,.5*(a+o)),.5*(s+c)],X.distance=sn(Math.max(1.6,Math.min(12,Math.max(.9,e)*1.55)))):(X.target=[.5*(r+i),.5*(a+o),.5*(s+c)],X.distance=sn(Math.max(vn,e)*1.35,za(),Ba())),Va(),oo({syncUrl:!1});return}}if(!H.parts.length){X.target=[0,.35*da,0],X.distance=2.4*da,Va();return}let t=1/0,n=0;for(let e of H.parts){let r=Math.max(vn,e.scale[0],e.scale[1],e.scale[2]);r<t&&(t=r),r>n&&(n=r)}let r=H.parts,i=U?.scaleChart,a=U?.domainMaxM&&U?.domainMinM?Math.max(U.domainMaxM[0]-U.domainMinM[0],U.domainMaxM[2]-U.domainMinM[2]):0,o=U?.assemblyBoundsMaxM&&U?.assemblyBoundsMinM?Math.max(U.assemblyBoundsMaxM[0]-U.assemblyBoundsMinM[0],U.assemblyBoundsMaxM[2]-U.assemblyBoundsMinM[2]):0;if(n/Math.max(1e-16,t)>1e5){let e=[...q].map(e=>H.parts[e]).filter(Boolean);if(e.length>0)r=e;else{let e=Math.log10(Lt(da)),t=H.parts.filter(t=>{let n=Math.max(vn,t.scale[0],t.scale[1],t.scale[2]);return Math.abs(Math.log10(n/.14)-e)<=3});t.length>0&&(r=t)}}else if(i?.isIdentityChart&&a>0&&o>Math.max(30,a*4)){let e=.5*(U.domainMinM[0]+U.domainMaxM[0]),t=.5*(U.domainMinM[2]+U.domainMaxM[2]),n=Math.max(4.5,a*1.4),i=H.parts.filter(r=>Math.hypot(r.pos[0]-e,r.pos[2]-t)<=n);i.length>0&&(r=i)}let s=1/0,c=-1/0,l=1/0,u=-1/0,d=1/0,f=-1/0;for(let e of r)s=Math.min(s,e.pos[0]-e.scale[0]),c=Math.max(c,e.pos[0]+e.scale[0]),l=Math.min(l,e.pos[1]-e.scale[1]),u=Math.max(u,e.pos[1]+e.scale[1]),d=Math.min(d,e.pos[2]-e.scale[2]),f=Math.max(f,e.pos[2]+e.scale[2]);let p=Math.hypot(c-s,u-l,f-d);Ia()?(X.target=[.5*(s+c),Math.max(.25,.5*(l+u)),.5*(d+f)],X.distance=sn(Math.max(1.6,Math.min(12,Math.max(.9,p)*1.55)))):(X.target=[.5*(s+c),.5*(l+u),.5*(d+f)],X.distance=sn(Math.max(vn,p)*1.65,za(),Ba())),Va(),oo({syncUrl:!1})}function ro(e=null){let t=e||(s.some(e=>e.id===De?.value)?De.value:null)||(s.some(e=>e.id===H.id)?H.id:s[0]?.id||`electric-motor-cart`),n=window.location.search;Fe&&Fe.setAttribute(`href`,Xt({presetId:t,sim:!1,dtSec:Wi,emSensor:ra,baseSearch:n})),ze&&ze.setAttribute(`href`,Xt({presetId:t,sim:!0,dtSec:Wi,emSensor:ra,baseSearch:n}))}function io(){let e=Pt(da),t=e>0?`+${e}`:String(e),n=un(da,2),r=jt(da),i=U?.scaleChart,a=i?.activeChartCount||1,o=i?.spanOrdersOfMagnitude||0;if(Dt&&(Dt.textContent=`L=${t} · ${n}`),yt&&(yt.value=Math.log10(Lt(da)).toFixed(1)),Ut){let e=o>.1?` · ${o.toFixed(1)} OOM (L=${i.minPartLevel}..${i.maxPartLevel})`:` · 0.0 OOM`;Ut.textContent=`${r} · ${a} chart${a===1?``:`s`}${e}`}if(ci&&(ci.textContent=a>1?`SS: L=${t} · ${n} (${a} charts · ${o.toFixed(1)} OOM)`:`SS: L=${t} · ${n}`),ht&&(ht.textContent=`Gizmo Snap ${un(La(),2)}`),Vt){let e=Math.log10(Lt(da)),t=null,n=1/0;for(let r of Vt.querySelectorAll(`button[data-scale-m]`)){let i=Number(r.getAttribute(`data-scale-m`));if(!Number.isFinite(i)||i<=0)continue;let a=Math.abs(Math.log10(i)-e);a<n&&(n=a,t=r)}for(let e of Vt.querySelectorAll(`button[data-scale-m]`)){let r=e===t&&n<=.9;e.classList.toggle(`active`,r),e.setAttribute(`aria-pressed`,r?`true`:`false`)}}Ua?.refreshForScaleAndPart?.({allowAutoActivate:!1})}function ao(){Ki&&clearTimeout(Ki),Ki=setTimeout(()=>{Ki=null,Qi||co({})},240)}function oo({syncUrl:e=!1}={}){let t=Number.isFinite(X.distance)&&X.distance>0?X.distance:2.65,n=W?.scaleChart||U?.scaleChart,r=!n||n.isIdentityChart!==!1,i=t>=.45&&t<=48&&r?1:Lt(t/2.65),a=Math.log10(Lt(da)),o=Math.log10(Lt(i));return Math.abs(o-a)<.015&&i===da?da:(da=i,(H.parts.length===0||!r)&&(Math.abs(o)>.05?H.workingScaleM=da:delete H.workingScaleM),io(),go({autoAdoptDefault:z===`build`}),Wa||Ua?.refreshForScaleAndPart?.({allowAutoActivate:!1}),e?co({}):ao(),da)}function so(e,{focusCamera:t=!1,syncUrl:n=!0}={}){return da=Lt(e),Math.abs(Math.log10(da))>.05?H.workingScaleM=da:delete H.workingScaleM,wo(),t?to():Va(),io(),go({autoAdoptDefault:z===`build`}),Wa||Ua?.refreshForScaleAndPart?.({allowAutoActivate:!0}),n&&co({}),da}function co({presetId:e=void 0,empty:t=void 0,sim:n=void 0}={}){if(Ni)return;let r=t===void 0?H.parts.length===0:!!t,i=e===void 0?s.some(e=>e.id===H.id)?H.id:null:e,a=n===void 0?z===`simulate`:!!n,o=Q?Q.getStatus():null;try{let e=fn(window.location.href,{presetId:i,empty:r,sim:a,dtSec:Wi,scaleM:da,emSensor:ra,roomId:o?.connected?o.roomId:``,relayUrl:o?.connected?o.relayUrl:``,benchMode:o?.connected?o.workMode:`shared`});e!==window.location.href&&window.history.replaceState(null,``,e)}catch{}ro(i)}function lo(){let e=W?.selfGravitatingHydro?.config||U?.selfGravitatingHydroConfig,t=W?.scaleChart||U?.scaleChart;if(e&&Number.isFinite(e.boundingRadiusM)&&e.boundingRadiusM>0){let n=t&&!t.isIdentityChart&&Number.isFinite(t.chartScaleM)&&t.chartScaleM>0?t.chartScaleM:0;return Lt(Math.max(e.boundingRadiusM*2,n))}return t&&!t.isIdentityChart&&Number.isFinite(t.chartScaleM)&&t.chartScaleM>0?Lt(Math.max(da,t.chartScaleM)):H.parts.length>0&&t&&t.isIdentityChart?1:Lt(da)}let uo=wt(lo());!ji.hasCustomDt&&!uo.isLab&&(Wi=uo.defaultS);function fo(e){let t=Math.log(uo.minS),n=Math.log(uo.maxS),r=Math.max(uo.minS,Math.min(uo.maxS,Number(e)||uo.defaultS));return Math.round((Math.log(r)-t)/Math.max(1e-6,n-t)*1e3)}function po(e){let t=Math.log(uo.minS),n=Math.log(uo.maxS),r=Math.max(0,Math.min(1,Number(e)/1e3));return gt(Math.exp(t+r*(n-t)),{allowExtended:!0})}function mo(){if(!ti)return;let e=Array.from(ti.querySelectorAll(`button`)),t=uo.presets||[];for(let n=0;n<e.length&&n<t.length;n+=1){let r=e[n],i=t[n];r.textContent=i.label,r.title=i.title,r.setAttribute(`data-dt-s`,String(i.dtS)),i.dtMs==null?r.removeAttribute(`data-dt-ms`):r.setAttribute(`data-dt-ms`,String(i.dtMs))}$r&&$r.setAttribute(`aria-label`,`Simulation Time Step dt (${xt(uo.minS)} to ${xt(uo.maxS)})`)}function ho(){if(ei&&(ei.textContent=Wt(Wi)),$r&&($r.value=String(fo(Wi))),ai&&document.activeElement!==ai&&(ai.value=hn(Wi)),ti)for(let e of ti.querySelectorAll(`button`)){let t=e.getAttribute(`data-dt-s`),n=e.getAttribute(`data-dt-ms`),r=t===null?n===null?NaN:Number(n)*.001:Number(t),i=Number.isFinite(r)&&r>0&&Math.abs(Math.log(Wi/r))<.08;e.classList.toggle(`active`,i),e.setAttribute(`aria-pressed`,i?`true`:`false`)}}function go({autoAdoptDefault:e=!1,forceReset:t=!1}={}){let n=(W?.icfHydro||U?.activePhysics?.icfRadiationHydro)&&!U?.activePhysics?.selfGravitatingHydro?Object.freeze({regimeId:`icf-ns`,isLab:!1,minS:1e-11,maxS:5e-9,defaultS:1e-10,presets:Object.freeze([Object.freeze({label:`50ps`,dtS:5e-11,dtMs:null,title:`50 ps ultra slow-motion (ablation front)`}),Object.freeze({label:`100ps`,dtS:1e-10,dtMs:null,title:`100 ps per step (ICF implosion & bang time)`}),Object.freeze({label:`0.5ns`,dtS:5e-10,dtMs:null,title:`0.5 ns per step`}),Object.freeze({label:`1ns`,dtS:1e-9,dtMs:null,title:`1.0 ns per step (fast post-ignition blast)`})])}):wt(lo()),r=n.regimeId!==uo.regimeId;uo=n,(r||t)&&(mo(),(e&&!Gi||t)&&(Wi=n.defaultS)),ho()}function _o(e,{syncUrl:t=!0,pin:n=!0}={}){let r=gt(e,{allowExtended:!0});return Wi=r,n&&(Gi=!0),(r<uo.minS||r>uo.maxS)&&(uo=Object.freeze({...uo,minS:Math.min(uo.minS,r),maxS:Math.max(uo.maxS,r)})),ho(),t&&co({}),Wi}mo(),ho();let Q=null,vo=null,yo=null,bo=!1,xo=0,So=0;function Co(e,t=null){if(!e||!li)return;let n=t?.activePhysicsLive||e.activePhysics||{},r=e.activePhysics||{},i=[];if(n.icfRadiationHydro&&i.push(`X-RAY RAD`,n.icfRadiationHydro&&!r.icfRadiationHydro?`ICF-HYDRO⚡`:`ICF-HYDRO`,`BOSCH-HALE D-D`),n.selfGravitatingHydro){let e=n.astroRegime;e===`protoplanetary-disk`?i.push(`PROTO-DISK`,`SNOW-LINE`,`ACCRETION`):e===`galactic-pm`?i.push(`SS-MULTIPOLE`,`NFW-DM`,`SMBH`):e===`cosmology-treepm`?i.push(`FLRW-TREEPM`,`3D-FFT`,`P(k)`):i.push(`SS-GRAV`,`HYDRO`,`EOS`,`FUSION`)}(e.bodyCount>0||!n.selfGravitatingHydro)&&i.push(`PPF`),e.bodyCount>0&&e.scaleChart&&e.scaleChart.selfGravityGChart>0&&i.push(`GRAV`),n.em&&i.push(r.em?`EM/MHD`:`EM/MHD⚡`),n.neutronics&&i.push(r.neutronics?`NUC-2G`:`NUC-2G⚡`),n.fluid&&i.push(r.fluid?`FVM-FSI`:`FVM-FSI⚡`),n.plasma&&i.push(r.plasma?`BOSCH-HALE`:`BOSCH-HALE⚡`),li.textContent=`LAWS: ${i.join(` + `)}`}function wo(){U=we(H);let e=U.disconnectedWeldSplits?.length||0,t=U.selfGravitatingHydroParts?.length||0,n=U.icfHydroParts?.length||0,r=t>0?` · CLOUDS: ${t}`:n>0?` · ICF: ${n}`:``;si.textContent=e>0?`BODIES: ${U.bodyCount} · PRIMS: ${U.subCount}${r} · ${e} UNTOUCHED SPLIT`:`BODIES: ${U.bodyCount} · PRIMS: ${U.subCount}${r}`;let i=z===`simulate`&&W?W.getTelemetry():null;if(Co(U,i),io(),go({autoAdoptDefault:z===`build`}),Ge.textContent=H.description||`Pure material primitives — zero role tags, zero abstract joints.`,H.eshkolClosure){let e=H.eshkolClosure,t=(e.maxRelError*100).toFixed(2),n=e.peerComputePool?.usedPool?` · Pool ${e.peerComputePool.remoteCount}R/${e.peerComputePool.localCount}L`:``;In.textContent=e.certifiedWithinTolerance===!0?`Eshkol Tier-1: ${e.observable}(${e.axisName} ∈ [${Ca(e.validityBox[0],0)}, ${Ca(e.validityBox[1],0)}]) deg ${e.degree}, err ${t}%${n} (sciVal=false)`:`WARN: UNCERTIFIED Eshkol fit — ${e.observable} err ${t}% > 25% (fail-closed to GPU PDEs, sciVal=false)`}else In.textContent=`No distilled Tier-1 closure attached yet (runs full GPU PDEs).`;z===`build`&&us(),Oo(),Vo(i,{force:!0}),yo?.refresh?.({force:!1,tel:i})}let To=`inspector`,Eo=`neutronics-2g`,Do=0;function Oo(){let e=Ie(H);Or&&Or.value!==e.id&&(Or.value=e.id),Ar&&(Ar.checked=!!e.floorEnabled),jr&&(jr.checked=!!e.gravityEnabled)}function ko(){let e=me(ra),t=oa.enabled?oa.mode===`b`?`·B`:oa.mode===`j`?`·J`:`·B+J`:``;zr&&(zr.textContent=`${e}${t}`),Vr&&(Vr.textContent=`${e}${t}`),ui&&(ui.textContent=oa.enabled?`🌈 EM: ${e} · 🧲 ${oa.mode.toUpperCase()}`:`🌈 EM: ${e}`,ui.classList.toggle(`active`,!!(ra.active||oa.enabled)))}function Ao(e,{syncWidget:t=!0}={}){return e?(oa={enabled:e.enabled===void 0?oa.enabled:!!e.enabled,mode:e.mode===`b`||e.mode===`j`||e.mode===`both`?e.mode:oa.mode},t&&ia&&typeof ia.setFieldLinesState==`function`&&ia.setFieldLinesState(oa,{silent:!0}),ko(),Oc(),{...oa}):{...oa}}function jo(e,{syncUrl:t=!0,syncWidget:n=!0}={}){return ra=fe(e.log10LambdaMin,e.log10LambdaMax,{active:e.active,preset:e.preset,gain:e.gain}),n&&ia&&ia.setState(ra,{silent:!0}),ko(),t&&co({}),Oc(),{...ra}}function Mo(e,t,{active:n=null,preset:r=`custom`,gain:i=ra.gain,syncUrl:a=!0}={}){return jo(fe(e,t,{active:n,preset:r,gain:i}),{syncUrl:a,syncWidget:!0})}function No(e,{gain:t=ra.gain,syncUrl:n=!0}={}){let r=ve(e,{gain:t});return r?jo(r,{syncUrl:n,syncWidget:!0}):{...ra}}qr&&(ia=Ze(qr,{initialState:ra,showGain:!0,idPrefix:`ws-em`,fieldLines:{enabled:oa.enabled,mode:oa.mode,hint:`Live 3D GPU streamlines (Simulate): B (cyan→gold) · J (magenta→amber) with polarity arrows`,onChange:e=>{Ao(e,{syncWidget:!1})}},tipText:`Observatory Tip: Switch to 🔥 Thermal IR to see warm solids, friction & plumes; 🔭 JWST IR to pierce smoke & dust clouds; ☢️ X-Ray / γ to radiograph live fission & fusion cores through steel vessels; 📡 21cm Radio for live |J|/|B| coils & neutral H I; 🌌 CMB μW for cosmological T_CMB(z).`,onChange:e=>{jo(e,{syncUrl:!0,syncWidget:!1})}})),ko();function Po(e=null){let t=e||Ua?.getState?.(),n=t?.active?t.domain===`materials`?`MAT`:t.domain===`organic`?`ORG`:`BIO`:`OFF`;Br&&(Br.textContent=n),Hr&&(Hr.textContent=t?.active?`${n} · LIVE`:`OFF`)}function Fo(e){To=e===`laws`?`laws`:e===`em`?`em`:e===`scale-lab`?`scale-lab`:`inspector`;let t=To===`inspector`,n=To===`laws`,r=To===`em`,i=To===`scale-lab`;Mr?.classList.toggle(`active`,t),Nr?.classList.toggle(`active`,n),Pr?.classList.toggle(`active`,r),Lr?.classList.toggle(`active`,i),Mr?.setAttribute(`aria-selected`,t?`true`:`false`),Nr?.setAttribute(`aria-selected`,n?`true`:`false`),Pr?.setAttribute(`aria-selected`,r?`true`:`false`),Lr?.setAttribute(`aria-selected`,i?`true`:`false`),Ur?.classList.toggle(`hidden`,!t),Wr?.classList.toggle(`hidden`,!n),Gr?.classList.toggle(`hidden`,!r),Kr?.classList.toggle(`hidden`,!i),n&&Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0})}function Io(){return z===`simulate`&&J&&Number.isInteger(J.partIdx)&&J.partIdx>=0&&J.partIdx<H.parts.length?J.partIdx:Number.isInteger(G)&&G>=0&&G<H.parts.length?G:-1}function Lo(e=-1,t=null){return Ke(z===`simulate`&&W?.compiled?W.compiled:U,Number.isInteger(e)?e:-1,t??(z===`simulate`&&W?W.getTelemetry():null),z===`simulate`&&W&&typeof W.getEnvironment==`function`?{floorEnabled:W.getEnvironment().floorEnabled,gravityEnabled:W.getEnvironment().gravityEnabled}:{floorEnabled:typeof H.floorEnabled==`boolean`?H.floorEnabled:void 0,gravityEnabled:typeof H.gravityEnabled==`boolean`?H.gravityEnabled:void 0},Q?Q.getStatus():null)}function Ro(e=null,t=null){return He(z===`simulate`&&W?.compiled?W.compiled:U,Number.isInteger(e)?e:Io(),t??(z===`simulate`&&W?W.getTelemetry():null),z===`simulate`&&W&&typeof W.getEnvironment==`function`?{floorEnabled:W.getEnvironment().floorEnabled,gravityEnabled:W.getEnvironment().gravityEnabled}:{floorEnabled:typeof H.floorEnabled==`boolean`?H.floorEnabled:void 0,gravityEnabled:typeof H.gravityEnabled==`boolean`?H.gravityEnabled:void 0})}function zo(e){if(!Qr||!e?.nodes?.length)return;let t=e.nodes.find(e=>e.id===Eo)||null;t||(t=e.nodes.find(e=>e.activeForEntity&&e.id!==`gate1-mat`&&e.id!==`ss-atlas`)||e.nodes[0],Eo=t.id),Qr.replaceChildren();let n=Sa(`div`,{class:`law-graph-detail-hdr`});n.appendChild(Sa(`span`,{},t.label));let r=t.status===`active`?`ACTIVE`:t.status===`scene`?`SCENE`:`DORMANT`;if(n.appendChild(Sa(`span`,{class:`law-status-pill ${t.status}`},r)),Qr.appendChild(n),Qr.appendChild(Sa(`div`,{class:`note-muted`},t.reason)),Array.isArray(t.metrics)&&t.metrics.length>0){let e=Sa(`div`,{class:`law-metrics-grid`});for(let n of t.metrics){let t=Sa(`div`,{class:`law-metric-cell`});t.appendChild(Sa(`span`,{class:`tel-k`},n.k)),t.appendChild(Sa(`span`,{class:`tel-v`,style:`font-size:10px;`},n.v)),e.appendChild(t)}Qr.appendChild(e)}}function Bo(e,t={},n=null){let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!==null&&(r.textContent=String(n)),r}function Vo(e=null,{force:t=!1}={}){let n=performance.now();if(!t&&To===`laws`&&n-Do<220)return;let r=Ro(null,e);if(Rr&&(Rr.textContent=`${r.activeCount}/${r.totalCount}`),Yr&&(Yr.textContent=String(r.entityLabel||`Scene`).slice(0,24)),To!==`laws`||!Zr)return;if(Do=n,!r.nodes.some(e=>e.id===Eo)){let e=r.nodes.find(e=>e.activeForEntity&&e.id!==`gate1-mat`&&e.id!==`ss-atlas`)||r.nodes[0];e&&(Eo=e.id)}let i=new Map(r.nodes.map(e=>[e.id,e]));Zr.replaceChildren();let a=Bo(`g`,{class:`lg-edges`});for(let e of r.edges){let t=i.get(e.from),n=i.get(e.to);if(!t||!n)continue;let r=t.x,o=t.y+(n.y>t.y?38*.5:n.y<t.y?-38*.5:0),s=n.x,c=n.y+(n.y>t.y?-38*.5:n.y<t.y?38*.5:0),l=.5*(o+c),u=Math.abs(t.y-n.y)<1?`M ${t.x+(n.x>t.x?82*.5:-82*.5)} ${t.y} L ${n.x+(n.x>t.x?-82*.5:82*.5)} ${n.y}`:`M ${r} ${o} C ${r} ${l}, ${s} ${l}, ${s} ${c}`,d=e.active?`lg-edge active`:e.sceneActive?`lg-edge scene`:`lg-edge`;a.appendChild(Bo(`path`,{class:d,d:u}))}Zr.appendChild(a);let o=Bo(`g`,{class:`lg-nodes`});for(let e of r.nodes){let t=Bo(`g`,{class:`lg-node ${e.status}${e.id===Eo?` selected`:``}`,"data-law-node-id":e.id,"data-law-status":e.status,tabindex:`0`,role:`button`,"aria-label":`${e.label}: ${e.status}`});t.appendChild(Bo(`rect`,{x:e.x-82*.5,y:e.y-38*.5,width:82,height:38})),t.appendChild(Bo(`text`,{class:`lg-title`,x:e.x,y:e.y-3},e.shortLabel)),t.appendChild(Bo(`text`,{class:`lg-sub`,x:e.x,y:e.y+11},String(e.summary||``).slice(0,14))),t.addEventListener(`click`,()=>{Eo=e.id,Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0})}),t.addEventListener(`keydown`,t=>{(t.key===`Enter`||t.key===` `)&&(t.preventDefault(),Eo=e.id,Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0}))}),o.appendChild(t)}Zr.appendChild(o),zo(r)}function Ho({restartIfSim:e=!1,refreshList:t=!1,refreshInspector:n=!0}={}){H.eshkolClosure=null,sa+=1,wo(),t&&is(),n&&os(),e&&z===`simulate`&&ms(),!bo&&Q&&Q.getStatus().connected&&Q.publishAssemblyEdit(H,{reason:`local-edit`})}function Uo(){On&&(On.textContent=q.size>1?`${q.size}/${H.parts.length}`:String(H.parts.length)),_n&&(q.size>1?(_n.textContent=`${q.size} sel`,_n.classList.remove(`hidden`)):_n.classList.add(`hidden`));let e=u(`wings-sel-status`);e&&z===`build`&&$?.getSelectionMode?.()===`body`&&(q.size>1?e.textContent=`${q.size} parts selected · Gizmo moves group`:ha&&(e.textContent=`Box Select · Drag rect (Shift add, Ctrl toggle)`)),Ua?.refreshForScaleAndPart?.({allowAutoActivate:!1})}function Wo(e){return ha=!!e,ln&&(ln.classList.toggle(`active`,ha),ln.setAttribute(`aria-pressed`,ha?`true`:`false`)),Qa(),Uo(),ha}function Go(){cs(),G=-1,pa=-1,q.clear(),is(),os(),Uo()}function Ko(e,t=null){cs(),q.clear();for(let t of e||[]){let e=t|0;e>=0&&e<H.parts.length&&q.add(e)}q.size===0?(G=-1,pa=-1):Number.isInteger(t)&&q.has(t)?(G=t,pa=t):(G=[...q][q.size-1],pa=G),is(),os(),Uo()}function qo(e,{multi:t=!1,mode:n=null}={}){if(e<0||e>=H.parts.length)return;cs();let r=n||(t?`toggle`:`replace`);if(r===`toggle`)q.has(e)?(q.delete(e),G===e&&(G=q.size>0?[...q][q.size-1]:-1)):(q.add(e),G=e),pa=e;else if(r===`add`)q.add(e),G=e,pa<0&&(pa=e);else if(r===`range`){let t=pa>=0&&pa<H.parts.length?pa:G>=0?G:e,n=Math.min(t,e),r=Math.max(t,e);for(let e=n;e<=r;e+=1)q.add(e);G=e}else K=G,G=e,pa=e,q.clear(),q.add(e);is(),os(),Uo()}function Jo(){let e=[...q].filter(e=>e>=0&&e<H.parts.length);if(e.length===0)return G>=0&&G<H.parts.length?[...H.parts[G].pos]:null;if(e.length===1)return[...H.parts[e[0]].pos];let t=0,n=0,r=0;for(let i of e)t+=H.parts[i].pos[0],n+=H.parts[i].pos[1],r+=H.parts[i].pos[2];let i=1/e.length;return[t*i,n*i,r*i]}function Yo(){fi&&(z===`simulate`&&J?(fi.textContent=`LOCK: ${String(J.label||`Part ${(J.partIdx??0)+1}`).slice(0,28)} ×`,fi.classList.remove(`hidden`),pi?.classList.remove(`hidden`)):(fi.textContent=``,fi.classList.add(`hidden`),pi?.classList.add(`hidden`)))}function Xo(e){if(!e||!W)return null;let t=W.compiled||U,n=W.getTelemetry?.();if(!t||!n)return null;if(e.kind===`icf`){let r=Array.isArray(t.icfHydroParts)?t.icfHydroParts:[],i=Number.isInteger(e.icfIdx)&&e.icfIdx>=0&&e.icfIdx<r.length?e.icfIdx:r.findIndex(t=>t.origPartIndex===e.partIdx),a=i>=0?r[i]:null;if(!a)return null;let o=n.icfHydro||null;return{pos:r.length===1&&Array.isArray(o?.liveComSiM)?[...o.liveComSiM]:[...a.pos],boundRSi:Math.max(1e-6,r.length===1&&Number.isFinite(o?.liveRadiusM)?o.liveRadiusM:a.boundRSi),label:a.name||`ICF Target`}}if(e.kind===`hydro`){let r=Array.isArray(t.selfGravitatingHydroParts)?t.selfGravitatingHydroParts:[],i=Number.isInteger(e.hydroIdx)&&e.hydroIdx>=0&&e.hydroIdx<r.length?e.hydroIdx:r.findIndex(t=>t.origPartIndex===e.partIdx),a=i>=0?r[i]:null;if(!a)return null;let o=Vi(a,i,r,n.stellarHydro||null,n.simTimeS||0,H.parts);return o?{pos:o.pos,boundRSi:o.boundRSi,intact:!0}:null}let r=Array.isArray(t.subPrims)?t.subPrims:[],i=Number.isInteger(e.subIdx)&&e.subIdx>=0&&e.subIdx<r.length?r[e.subIdx]:r.find(t=>(Number.isInteger(t.origPartIndex)?t.origPartIndex:t.partIndex)===e.partIdx);if(!i)return null;let a=Array.isArray(n.bodies)?n.bodies[i.bodyIdx]:null;if(!a)return null;if(Number.isFinite(a.intactFrac)&&a.intactFrac<.05)return{pos:[...e.lastPos||a.pos],boundRSi:e.boundRSi||.2,intact:!1};let o=Bi(i,a,{chartScaleM:Number.isFinite(t.scaleChart?.chartScaleM)&&t.scaleChart.chartScaleM>0?t.scaleChart.chartScaleM:1});return o?{pos:o.pos,boundRSi:o.boundRSi,intact:!0}:null}function Zo({silent:e=!0}={}){let t=!!J;J=null,Y=null,Yo(),Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0}),t&&!e&&Z(`Camera unlocked`,1400)}function Qo(e,{frame:t=!1,toast:n=!0}={}){if(!e||z!==`simulate`||!W)return null;Number.isInteger(e.partIdx)&&e.partIdx>=0&&e.partIdx<H.parts.length&&qo(e.partIdx,{mode:`replace`});let r=Array.isArray(e.pos)?[...e.pos]:[...X.target],i=Math.max(1e-16,Number(e.boundRSi)||.25),a=e.name||H.parts[e.partIdx]?.name||`Part ${(e.partIdx??0)+1}`;return J={kind:e.kind||`sub`,partIdx:Number.isInteger(e.partIdx)?e.partIdx:-1,bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,subIdx:Number.isInteger(e.subIdx)?e.subIdx:-1,hydroIdx:Number.isInteger(e.hydroIdx)?e.hydroIdx:-1,label:a,lastPos:r,smoothVel:[0,0,0],boundRSi:i},Y=t?sn(Math.max(Ia()?.55:i*3.6,i*3.6),ot,ut):null,Yo(),Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0}),n&&Z(`Tracking "${a}" — wheel to zoom, Esc or pan to unlock`,2200),{kind:J.kind,partIdx:J.partIdx,bodyIdx:J.bodyIdx,subIdx:J.subIdx,label:J.label,pos:[...r]}}function $o(e,{frame:t=!1,toast:n=!0}={}){if(z!==`simulate`||!W||!Number.isInteger(e)||e<0||e>=H.parts.length)return null;let r=W.compiled||U,i=H.parts[e],a=Array.isArray(r?.subPrims)?r.subPrims:[],o=a.findIndex(t=>(Number.isInteger(t.origPartIndex)?t.origPartIndex:t.partIndex)===e);if(o>=0){let r=a[o],s=Xo({kind:`sub`,partIdx:e,bodyIdx:r.bodyIdx,subIdx:o,hydroIdx:-1,lastPos:[...i.pos],boundRSi:.25});return s?Qo({kind:`sub`,partIdx:e,bodyIdx:r.bodyIdx,subIdx:o,hydroIdx:-1,pos:s.pos,boundRSi:s.boundRSi,name:i.name},{frame:t,toast:n}):null}let s=(Array.isArray(r?.selfGravitatingHydroParts)?r.selfGravitatingHydroParts:[]).findIndex(t=>t.origPartIndex===e);if(s>=0){let r=Xo({kind:`hydro`,partIdx:e,bodyIdx:-1,subIdx:a.length+s,hydroIdx:s,lastPos:[...i.pos],boundRSi:0x38d7ea4c68000});return r?Qo({kind:`hydro`,partIdx:e,bodyIdx:-1,subIdx:a.length+s,hydroIdx:s,pos:r.pos,boundRSi:r.boundRSi,name:i.name},{frame:t,toast:n}):null}return null}fi?.addEventListener(`click`,()=>Zo({silent:!1}),{signal:i}),pi?.addEventListener(`click`,()=>no({smooth:!0}),{signal:i});function es(){let e=new Set;if(z===`simulate`)return J&&Number.isInteger(J.subIdx)&&J.subIdx>=0&&e.add(J.subIdx),e;if(z!==`build`||q.size===0)return e;let t=U?.subPrims||[];for(let n=0;n<t.length;n+=1){let r=Number.isInteger(t[n].origPartIndex)?t[n].origPartIndex:t[n].partIndex;q.has(r)&&e.add(n)}let n=U?.selfGravitatingHydroParts||[];for(let r=0;r<n.length;r+=1)q.has(n[r].origPartIndex)&&e.add(t.length+r);return e}function ts(e){let n=t.getBoundingClientRect(),r=Math.max(1,n.width),i=Math.max(1,n.height),a=Math.max(.2,r/i),o=Math.min(e.x0,e.x1),s=Math.max(e.x0,e.x1),c=Math.min(e.y0,e.y1),l=Math.max(e.y0,e.y1),u=ni(X,a),d=[];for(let e=0;e<H.parts.length;e+=1){let t=ii(H.parts[e],X,a,r,i,u);!t||!t.inFront||t.maxX>=o&&t.minX<=s&&t.maxY>=c&&t.minY<=l&&d.push(e)}return d}function ns(e,t=`replace`){cs();let n=ts(e);if(t===`replace`){q.clear();for(let e of n)q.add(e)}else if(t===`add`)for(let e of n)q.add(e);else if(t===`toggle`)for(let e of n)q.has(e)?q.delete(e):q.add(e);return q.size===0?(G=-1,pa=-1):q.has(G)||(G=[...q][q.size-1],pa=G),is(),os(),Uo(),$?.onPartSelectionChanged?.(),q.size>0?Z(`Selected ${q.size} part${q.size===1?``:`s`}`,1600):Z(`Selection cleared`,1400),[...q].sort((e,t)=>e-t)}function rs(e,t,n){let r=n===G,i=q.has(n),a=`list-item${r?` selected`:i?` multi-selected`:``}`;e.className!==a&&(e.className=a),e.setAttribute(`data-part-idx`,String(n)),e.setAttribute(`aria-selected`,r||i?`true`:`false`);let o=e.firstElementChild,s=o?.nextElementSibling;(!o||!s)&&(e.replaceChildren(),o=Sa(`span`),s=Sa(`span`,{className:`row`}),e.appendChild(o),e.appendChild(s)),o.textContent!==t.name&&(o.textContent=t.name);let c=s.firstElementChild;c||(c=Sa(`span`,{className:`badge`}),s.appendChild(c));let l=t.isotope?t.material===t.isotope.split(`-`)[0]?t.isotope:`${t.material} (${t.isotope})`:t.material;c.textContent!==l&&(c.textContent=l);let u=c.nextElementSibling;if(t.weldGroupId){let e=`W:${t.weldGroupId.slice(0,8)}`;u?u.textContent!==e&&(u.textContent=e):(u=Sa(`span`,{className:`badge`},e),s.appendChild(u))}else u&&u.remove()}function is(){if(On.textContent=q.size>1?`${q.size}/${H.parts.length}`:String(H.parts.length),Tn.children.length===H.parts.length){for(let e=0;e<H.parts.length;e+=1)rs(Tn.children[e],H.parts[e],e);return}let e=document.activeElement,t=e&&Tn.contains(e)?e.closest(`[data-part-idx]`):null,n=t?Number(t.getAttribute(`data-part-idx`)):-1;if(Tn.replaceChildren(),H.parts.forEach((e,t)=>{let n=Sa(`div`,{className:`list-item`,"data-part-idx":String(t),role:`option`,tabindex:`0`,"aria-selected":`false`});rs(n,e,t),Tn.appendChild(n)}),n>=0&&H.parts.length>0){let e=Math.min(n,H.parts.length-1);Tn.querySelector(`[data-part-idx="${e}"]`)?.focus?.({preventScroll:!0})}}Tn.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Tn.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&(e.ctrlKey||e.metaKey?qo(n,{mode:`toggle`}):e.shiftKey?qo(n,{mode:`range`}):(qo(n,{mode:`replace`}),z===`simulate`&&W&&$o(n,{frame:!1,toast:!0})))},{signal:i}),Tn.addEventListener(`dblclick`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Tn.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));!Number.isInteger(n)||n<0||n>=H.parts.length||(qo(n,{mode:`replace`}),z===`simulate`&&W?$o(n,{frame:!0,toast:!0}):no())},{signal:i}),Tn.addEventListener(`keydown`,e=>{if(e.key!==`Enter`&&e.key!==` `)return;let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!Tn.contains(t))return;e.preventDefault();let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&(e.ctrlKey||e.metaKey?qo(n,{mode:`toggle`}):e.shiftKey?qo(n,{mode:`range`}):(qo(n,{mode:`replace`}),z===`simulate`&&W&&$o(n,{frame:!1,toast:!0})))},{signal:i});function as(){if(G>=0&&K>=0&&K!==G&&K<H.parts.length){let e=H.parts[K].name;yn.title=`Align selected part concentrically with "${e}"`,Cn.title=`Snap selected part flush against "${e}" (+X face)`}else yn.title=`Align selected part concentrically inside previous part bore`,Cn.title=`Snap selected part flush against previous part +X face`}function os(){la=!1,as();let e=G>=0&&G<H.parts.length?H.parts[G]:null;if(!e){Wn.classList.remove(`hidden`),Gn.classList.add(`hidden`),Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0});return}Wn.classList.add(`hidden`),Gn.classList.remove(`hidden`),Kn.value=e.name,qn.value=e.shape,Array.from(Jn.options).some(t=>t.value===e.material)||Jn.appendChild(Sa(`option`,{value:e.material},e.material)),Jn.value=e.material,Ai(Yn,e.material,e.isotope||null),ki(Xn,e.material,e.polytopeId||null),er.checked=!!e.isStatic,tr.value=e.weldGroupId||``,nr.value=$t(e.pos[0]),rr.value=$t(e.pos[1]),ir.value=$t(e.pos[2]),ar.value=$t(e.scale[0]),or.value=$t(e.scale[1]),sr.value=$t(e.scale[2]),Uo(),cr.value=String(Number(e.rotDeg[0].toFixed(1))),lr.value=String(Number(e.rotDeg[1].toFixed(1))),ur.value=String(Number(e.rotDeg[2].toFixed(1))),dr.value=String(Number(e.innerRadiusRatio.toFixed(2))),fr.value=String(e.teeth),pr.value=String(Number(e.tempK.toFixed(1))),mr&&(mr.value=e.densityKgM3!=null&&Number.isFinite(e.densityKgM3)?e.densityKgM3.toExponential(2):``),hr.value=String(Number((e.initAngVel?.[2]||0).toFixed(2))),gr.value=String(Number((e.magnetizationT?.[0]||0).toFixed(2))),_r.value=String(Number((e.magnetizationT?.[1]||0).toFixed(2))),vr.value=String(Number((e.magnetizationT?.[2]||0).toFixed(2))),yr.value=String(Math.round(e.coilCurrentA||0)),br.value=e.cavityFill||`none`;let t=M(e.material,e.isotope||null,e.polytopeId||null),n=t.mSatT>.01,r=Math.hypot(e.magnetizationT?.[0]||0,e.magnetizationT?.[1]||0,e.magnetizationT?.[2]||0)>1e-4;gr.disabled=!n,_r.disabled=!n,vr.disabled=!n;let i=e.shape===`Tube`,a=e.shape===`Gear`;Sr?.classList.toggle(`hidden`,!i),Cr?.classList.toggle(`hidden`,!a),xr?.classList.toggle(`hidden`,!i&&!a),xr?.classList.toggle(`single-col`,i!==a),wr?.classList.toggle(`hidden`,!n&&!r);let o=(t.sigmaSPerM>10||t.tcScK>1)&&(e.shape===`Torus`||e.shape===`Tube`||e.shape===`Cylinder`)||Math.abs(e.coilCurrentA||0)>0,s=e.shape===`Tube`||e.shape===`Torus`||e.cavityFill&&e.cavityFill!==`none`;Er?.classList.toggle(`hidden`,!o),Dr?.classList.toggle(`hidden`,!s),Tr?.classList.toggle(`hidden`,!o&&!s),Tr?.classList.toggle(`single-col`,o!==s);let c=We(e,t,bn[H.environment]||null),l=t.isotope&&t.nuclearClosure?`${t.isotope} (${t.nuclearClosure.atomicMassU.toFixed(2)} u, B/A=${t.nuclearClosure.bindingPerNucleonMeV.toFixed(2)} MeV, ${t.nuclearClosure.dominantMode}) · `:``,u=t.polytope?`Polytope ${t.polytope.id} [${t.polytope.spaceGroupSymbol}, ${t.polytope.bondingTopology}] · `:``,d=c.isSelfGravitatingGasCloud?` · Self-Grav Gas Cloud: ρ=${c.densityKgM3.toExponential(2)} kg/m³ · M=${c.massSolar.toFixed(2)} M☉ (M_J=${c.jeansMassSolar.toFixed(2)} M☉, t_ff=${xt(c.freeFallTimeS)})`:``;$n.textContent=l+u+`ρ=${Math.round(t.rhoSolid)} kg/m³ · Tm=${Math.round(t.meltTempK)} K · Tb=${Math.round(t.boilTempK)} K · σ=${wa(t.sigmaSPerM,`S/m`)} · E°=${t.stdPotentialV>=0?`+`:``}${t.stdPotentialV.toFixed(2)}V`+(n?` · Ferromagnet B_r≤${t.mSatT.toFixed(2)}T (Tc=${Math.round(t.curieTK)}K)`:``)+(t.isElectrolyte?` · Ionic Electrolyte`:``)+(t.tcScK>1?` · SC Tc=${t.tcScK.toFixed(1)}K`:``)+(t.nuclear.macroSigF2>1e-4?` · Fissile Σf2=${t.nuclear.macroSigF2.toFixed(2)}/m`:t.isotopeZ>=90?` · Fertile (Σf2=0, Σa2=${t.nuclear.macroSigA2.toFixed(1)}/m)`:``)+(t.nuclear.macroSigA2>50?` · Absorber Σa2=${t.nuclear.macroSigA2.toFixed(0)}/m`:``)+d,Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0})}function ss(e=null){if(la=!1,G<0||G>=H.parts.length)return;let t=H.parts[G],n=Jn.value,r=j(n,Yn?.value||null),i=ae(Xn?.value||null),a=qn.value,o=a===`CustomMesh`?t.customMesh||Sn(t):null,s=Ot(nr.value),c=Ot(rr.value),l=Ot(ir.value),u=Ot(ar.value),d=Ot(or.value),f=Ot(sr.value),p=mr?String(mr.value||``).trim():``,m=p===``?null:Be(p),h=Je({...t,name:Kn.value.trim()||t.name,shape:a,customMesh:o,material:n,isotope:r,polytopeId:i,isStatic:er.checked,weldGroupId:tr.value.trim()||null,pos:[s??t.pos[0],c??t.pos[1],l??t.pos[2]],scale:[u!==null&&u>0?u:t.scale[0],d!==null&&d>0?d:t.scale[1],f!==null&&f>0?f:t.scale[2]],rotDeg:[Be(cr.value)??t.rotDeg[0],Be(lr.value)??t.rotDeg[1],Be(ur.value)??t.rotDeg[2]],innerRadiusRatio:Be(dr.value)??t.innerRadiusRatio,teeth:Be(fr.value)??t.teeth,tempK:Be(pr.value)??t.tempK,densityKgM3:p===``?null:m!==null&&m>0?m:t.densityKgM3,initAngVel:[t.initAngVel?.[0]||0,t.initAngVel?.[1]||0,Be(hr.value)??(t.initAngVel?.[2]||0)],magnetizationT:[Be(gr.value)??(t.magnetizationT?.[0]||0),Be(_r.value)??(t.magnetizationT?.[1]||0),Be(vr.value)??(t.magnetizationT?.[2]||0)],coilCurrentA:Be(yr.value)??t.coilCurrentA,cavityFill:br.value},G),g=H.parts.slice();if(g[G]=h,q.size>1){let n=e===Jn||h.material!==t.material,r=e===Yn||h.isotope!==t.isotope,i=e===Xn||(h.polytopeId||null)!==(t.polytopeId||null),a=e===er||h.isStatic!==t.isStatic,o=e===tr||h.weldGroupId!==t.weldGroupId,s=e===pr||h.tempK!==t.tempK,c=e===mr||h.densityKgM3!==t.densityKgM3,l=e===hr||h.initAngVel[2]!==t.initAngVel[2],u=e===gr||e===_r||e===vr||h.magnetizationT[0]!==t.magnetizationT[0]||h.magnetizationT[1]!==t.magnetizationT[1]||h.magnetizationT[2]!==t.magnetizationT[2],d=e===yr||h.coilCurrentA!==t.coilCurrentA,f=e===br||h.cavityFill!==t.cavityFill;for(let e of q){if(e===G||e<0||e>=g.length)continue;let t=g[e],p={...t};n?(p.material=h.material,p.isotope=j(h.material,r?h.isotope:null),p.polytopeId=i&&h.polytopeId||null):(r&&(p.isotope=j(p.material,h.isotope)),i&&(p.polytopeId=h.polytopeId||null)),a&&(p.isStatic=h.isStatic),o&&(p.weldGroupId=h.weldGroupId),s&&(p.tempK=h.tempK),c&&(p.densityKgM3=h.densityKgM3),l&&(p.initAngVel=[t.initAngVel[0],t.initAngVel[1],h.initAngVel[2]]),u&&(p.magnetizationT=[...h.magnetizationT]),d&&(p.coilCurrentA=h.coilCurrentA),f&&(p.cavityFill=h.cavityFill),g[e]=Je(p,e)}}if(Ta(g)>96){os(),Z(`Cannot change weld group: exceeds 96 rigid body limit.`);return}if(ne(g)>64){os(),Z(`Cannot assign material "${h.material}": exceeds 64 unique material limit.`);return}H.parts=g,Ho({restartIfSim:!0,refreshList:!0,refreshInspector:!0})}function cs(){la&&G>=0&&G<H.parts.length&&ss()}function ls(){if(Ln.replaceChildren(),!ga.length){Ln.appendChild(Sa(`div`,{className:`note-muted`},`No saved templates yet. Build parts and click Save Template.`));return}for(let e of ga){let t=Sa(`div`,{className:`list-item`,"data-tpl-id":e.id}),n=Sa(`span`,{},`${e.name} (${e.parts.length})`),r=Sa(`span`,{className:`row`});r.appendChild(Sa(`button`,{className:`btn`,type:`button`,"data-tpl-act":`load`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Load template ${e.name}`},`Load`)),r.appendChild(Sa(`button`,{className:`btn cyan`,type:`button`,"data-tpl-act":`drop`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Drop template ${e.name} into scene`},`+Drop`)),r.appendChild(Sa(`button`,{className:`btn danger`,type:`button`,"data-tpl-act":`del`,"data-tpl-id":e.id,style:`padding:2px 5px;min-height:22px;`,"aria-label":`Delete template ${e.name}`},`×`)),t.appendChild(n),t.appendChild(r),Ln.appendChild(t)}}Ln.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-tpl-act]`);if(!t||!Ln.contains(t))return;e.stopPropagation();let n=t.getAttribute(`data-tpl-act`),r=t.getAttribute(`data-tpl-id`),i=ga.find(e=>e.id===r);if(!(!i&&n!==`del`)){if(n===`load`)try{gs(i),Z(`Loaded template "${i.name}"`)}catch(e){Z(`Cannot load template "${i.name}": ${e?.message||e}`)}else if(n===`drop`){if(cs(),!Array.isArray(i.parts)||i.parts.length===0){Z(`Template "${i.name}" has 0 parts — nothing to drop.`);return}if(H.parts.length+i.parts.length>384){Z(`Cannot drop "${i.name}": exceeds 384 primitive limit.`);return}let e=be(H,i,{offset:[.65*da,0,0],tagPrefix:`drop${ca++}`});if(Ta(e.parts)>96){Z(`Cannot drop "${i.name}": exceeds 96 rigid body limit.`);return}if(ne(e.parts)>64){Z(`Cannot drop "${i.name}": exceeds 64 unique material limit.`);return}hs(`build`),H=e,G=H.parts.length-1,q.clear(),G>=0&&q.add(G),Ho({refreshList:!0,refreshInspector:!0}),Xa(),Z(`Dropped "${i.name}" into scene (+${i.parts.length} parts)`)}else if(n===`del`){let e=++Ea;Bt(r,void 0,va?null:ga).then(({templates:t,persisted:n})=>{Qi||e!==Ea||(ga=t,va=n,ls(),Z(n?`Deleted saved template`:`Deleted template in session only (browser storage unavailable or full)`))})}}},{signal:i});function us(){let e=bn[H.environment]||bn.earth_lab,t=Number(e.ambientTempK)||300,n=(Number(e.ambientPressurePa)||101325)/1e5,r=H.parts.length>0?0:t;for(let e of H.parts)Number.isFinite(e.tempK)&&e.tempK>r&&(r=e.tempK);r<=0&&(r=t),hi.textContent=`0.00 J`,gi.textContent=`0.0 r/s · 0.00 m/s`,_i.textContent=`${Math.round(r)} K`,vi.textContent=`0`,yi.textContent=`0 A/m² · 0.00 T`,bi.textContent=`0.00 N·m`,xi.textContent=`${Ca(n,2)} bar · 0 W`,Si.textContent=`0 W`}function ds(e){if(!e)return;Co(W?.compiled||U,e);let t=e.icfHydro;if(t){let n=Number(t.compressionRatio)||1,r=Number(t.peakCompressionRatio)||n,i=(Number(t.peakPressurePa)||0)*1e-14,a=Number(t.coreTempK)||20,o=a/11604518,s=o>=.5?`${o.toFixed(1)} keV (${(a/1e6).toFixed(1)} MK)`:a>=1e6?`${(a/1e6).toFixed(2)} MK`:`${Math.round(a)} K`;hi.textContent=`${Ca(n,1)}× ρ (pk ${Ca(r,1)}×) · r₅₀ ${un(t.r50M||t.initialRadiusM,2)}`,gi.textContent=`X-Ray ${(t.xrayDriveFluxWM2||0).toExponential(1)} W/m²`,_i.textContent=`${s} · ${t.stageLabel||`ICF Capsule`}`,vi.textContent=String(t.emitterCount||0);let c=Number(t.emPeakBT)||0,l=Number(t.emPeakJ)||0;yi.textContent=t.mhdActive||c>1e-4?`${Ca(c,c>=10?1:2)} T · ${wa(l,`A/m²`)} · D ${(100*(t.meanFD??0)).toFixed(0)}%`:`D ${(100*(t.meanFD??0)).toFixed(1)}% · T ${(100*(t.meanFT??0)).toFixed(2)}% · ³He ${(100*(t.meanFHe3??0)).toFixed(2)}%`,bi.textContent=`Eshkol hits ${Number(t.eshkolReceipt?.hits||0).toLocaleString()}`,xi.textContent=`${i>=.01?`${Ca(i,i>=10?1:2)} Gbar`:`${Ca((t.peakPressurePa||0)*1e-11,2)} Mbar`} · ρ ${Math.round(t.peakDensityKgM3||170).toLocaleString()} kg/m³`,Si.textContent=`${wa(t.fusionPowerW||0,`W`)} · ${wa(t.totalFusionEnergyJ||0,`J`)} · ${(t.totalNeutronYield||0).toExponential(1)} n`,Vo(e),yo?.refresh?.({tel:e});return}let n=e.stellarHydro;if(n&&!(e.bodyCount>0)){if(n.astroRegime===`protoplanetary-disk`){hi.textContent=`${Ca(n.totalMassSolar,2)} M☉ Star · ${n.embryoCount||18} Embryos`,gi.textContent=`${n.activePebbles||0} pebbles · ${n.accretedPebbles||0} accreted`,_i.textContent=`${Math.round(n.coreTempK||200)} K · ${n.stage?.label||`Protoplanetary Disk`}`,vi.textContent=String(e.contactCount||0),yi.textContent=`Snow Line ${Ca(n.snowLineAu||2.7,2)} AU`,bi.textContent=`Mean R ${Ca(n.meanRadiusAu||3,2)} AU`,xi.textContent=`Rocky ${n.rockyPebbles||0} · Icy ${n.icyPebbles||0}`,Si.textContent=`${Ca((n.fusionPowerW||3828e23)/3828e23,2)} L☉`,Vo(e);return}if(n.astroRegime===`galactic-pm`){hi.textContent=`${wa(n.totalMassSolar||3e11,`M☉`)} · ${n.particleCount||4096} bodies`,gi.textContent=`Step ${n.stepIndex||0} · SS Multipole`,_i.textContent=n.stage?.label||`Spiral Galaxy (SS + NFW DM)`,vi.textContent=`0`,yi.textContent=`NFW DM ${Math.round((n.darkMatterFraction??.85)*100)}%`,bi.textContent=`Halo M ${Math.round(n.darkMatterHaloMass||2800)}`,xi.textContent=`R ${un(n.liveRadiusM||n.boundingRadiusM,2)}`,Si.textContent=`SMBH + H-II Arms`,Vo(e);return}if(n.astroRegime===`cosmology-treepm`){hi.textContent=`a=${Ca(n.scaleFactorA||.08,3)} · z=${Ca(n.redshiftZ??11.5,2)}`,gi.textContent=`H/H₀=${Ca(n.hOverH0||1,2)} · ${n.particleCount||4096} pts`,_i.textContent=`T_CMB ${Ca(n.coreTempK||34,1)} K · ${n.stage?.label||`Cosmic Web`}`,vi.textContent=String(n.pkModes||0),yi.textContent=`δ_max=${Ca(n.maxOverdensity||1,2)}`,bi.textContent=`σ_δ=${Ca(n.sigmaDensity||0,3)}`,xi.textContent=`${Math.round(n.boxLengthMpc||200)} Mpc FLRW TreePM`,Si.textContent=`P(k) D=${Ca(n.linearGrowthRatio||1,2)}×`,Vo(e);return}hi.textContent=`${Ca(n.totalMassSolar,2)} M☉ · t_ff ${xt(n.freeFallTimeS)}`,gi.textContent=`${n.fusingCount||0}/${n.particleCount||0} fusing`;let t=Number(n.coreTempK)||0;_i.textContent=`${t>=1e9?`${(t/1e9).toFixed(2)} GK`:t>=1e6?`${(t/1e6).toFixed(2)} MK`:t>=1e4?`${(t/1e3).toFixed(1)} kK`:`${Math.round(t)} K`} · ${n.stage?.label||`Self-Grav Gas Cloud`}`,vi.textContent=String(e.contactCount||0),yi.textContent=`H₂ ${(100*(n.coreFH2??n.meanFH2??0)).toFixed(0)}% · H⁺ ${(100*(n.coreXIonized??n.meanXIonized??0)).toFixed(0)}%`,bi.textContent=`γ_eff ${Ca(n.coreGammaEff||1.67,2)}`,xi.textContent=`ρ_c ${(Number(n.coreRhoKgM3)||0).toExponential(1)} kg/m³`;let r=Number(n.fusionPowerW)||0,i=r/3828e23;Si.textContent=`${r>=1e23?i>=1e4?`${i.toExponential(2)} L☉`:`${i.toFixed(i>=10?1:2)} L☉`:wa(r,`W`)} · H ${(100*(n.meanXH||0)).toFixed(1)}% He ${(100*(n.meanXHe||0)).toFixed(1)}%`,Vo(e);return}hi.textContent=wa(e.totalKeJ,`J`),gi.textContent=`${Ca(e.maxOmegaRadS,1)} r/s · ${Ca(e.maxSpeedMS,2)} m/s`;let r=Number(e.vaporizedBodyCount)||0,i=Number(e.meltedBodyCount)||0,a=r>0||i>0?` · ${r>0?`${r} vap`:``}${r>0&&i>0?` · `:``}${i>0?`${i} melt`:``}`:``;_i.textContent=`${Math.round(e.maxSolidTempK)} K${a}`,vi.textContent=String(e.contactCount||0),yi.textContent=`${wa(e.emPeakJ,`A/m²`)} · ${Ca(e.emPeakBT,2)} T`,bi.textContent=`${Ca(e.emLorentzTorqueNm,2)} N·m`;let o=(e.fvmPeakPressurePa||101325)/1e5,s=e.schroederTree,c=s?.outerSpanM||(Array.isArray(e.gridDomainMaxM)&&Array.isArray(e.gridDomainMinM)?e.gridDomainMaxM[0]-e.gridDomainMinM[0]:0),l=s&&s.activeLevelCount>1?` · SS ${s.activeLevelCount}L ${c.toFixed(0)}m (${(s.finestDxM*100).toFixed(0)}cm)`:c>0&&(e.gridExpansionCount||0)>0?` · ${c.toFixed(1)}m`:``;(e.fvmPeakWindMS||0)>25||(e.gridExpansionCount||0)>0||(s?.activeLevelCount||1)>1?xi.textContent=`${Ca(o,o>=10?1:2)} bar · ${Math.round(e.fvmPeakWindMS||0)}m/s${l}`:xi.textContent=`${Ca(o,2)} bar · ${wa(e.fvmCombustionPowerW,`W`)}`;let u=(e.nucFissionPowerW||0)+(e.fusionPowerW||0),d=Number(e.totalFissionEnergyJ)||0,f=d>=1e6?` · E=${wa(d,`J`)}`:``;Si.textContent=(e.nucPeakKInf||0)>.01?`${wa(u,`W`)} · k=${Ca(e.nucPeakKInf,3)}${f}`:`${wa(u,`W`)}${f}`,Vo(e),yo?.refresh?.({tel:e})}function fs(e){Li=!!e,m.textContent=Li?`Pause`:`Play`,m.setAttribute(`aria-pressed`,Li?`true`:`false`)}function ps(){eo(),Zo({silent:!0}),W&&=(W.dispose(),null),us()}function ms(){if(ps(),B){fs(!1),hs(`build`),Z(`WebGPU device lost — reload page to simulate.`);return}if(H.parts.length===0){Z(`Add at least one material primitive before simulating!`),hs(`build`);return}W=Gt(a,H,{gridDims:[24,22,24],substepsPerFrame:3,ppfIterations:12}),fs(!0),ds(W.getTelemetry())}function hs(e){let t=e===`simulate`?`simulate`:`build`;cs(),!(t===z&&(t===`build`||W!==null))&&(eo(),z=t,ua=-1,Te?.setAttribute(`data-mode`,z),Te&&(Te.scrollTop=0),f.classList.toggle(`active`,z===`build`),p.classList.toggle(`active`,z===`simulate`),f.setAttribute(`aria-selected`,z===`build`?`true`:`false`),p.setAttribute(`aria-selected`,z===`simulate`?`true`:`false`),m.classList.toggle(`hidden`,z!==`simulate`),h.classList.toggle(`hidden`,z!==`simulate`),g.classList.toggle(`hidden`,z!==`simulate`),oi.textContent=z===`simulate`?`MODE: LIVE GPU MULTIPHYSICS`:`MODE: BUILD CAD`,z===`simulate`?(Xa({restoreFocus:!1}),ms()):(ps(),wo()),$?.syncToolbarUi?.(),Qa(),co({sim:z===`simulate`}),!bo&&Q&&Q.getStatus().connected&&Q.publishSimControl({mode:z,simPlaying:Li,simDtSec:Wi,reset:!1}))}function gs(e,{preserveSimParam:t=!1}={}){let n=Re(e);if(n.parts.length>384)throw RangeError(`Assembly exceeds 384 primitive limit`);if(Ta(n.parts)>96)throw RangeError(`Assembly exceeds 96 rigid body limit`);if(ne(n.parts)>64)throw RangeError(`Assembly exceeds 64 unique material limit`);let r=we(n);la=!1,eo();let i=Ni;Ni=!0;try{hs(`build`)}finally{Ni=i}H=n,U=r,da=Lt(n.workingScaleM??(r.scaleChart?.isIdentityChart?1:r.scaleChart.chartScaleM));let a=Number.isFinite(n.simDtSec)&&n.simDtSec>0;a?(Wi=gt(n.simDtSec,{allowExtended:!0}),Gi=!0):Gi=!1,sa+=1;let o=s.some(e=>e.id===H.id);o&&(De.value=H.id),Or.value=H.environment,Oo(),Nn.value=H.name,G=H.parts.length>0?0:-1,K=-1,pa=G,q.clear(),G>=0&&q.add(G),wo(),is(),os(),Wa=!0;try{no()}finally{Wa=!1}go({autoAdoptDefault:!a,forceReset:!Gi}),$?.onPartSelectionChanged?.(),Ua?.refreshForScaleAndPart?.({allowAutoActivate:!1}),Xa(),co({presetId:o?H.id:null,empty:H.parts.length===0,sim:t&&z===`simulate`}),!bo&&Q&&Q.getStatus().connected&&Q.publishAssemblyEdit(H,{reason:`load-assembly`})}function _s(e,t,n={}){if(cs(),H.parts.length>=384)return Z(`Reached maximum of 384 primitives.`),-1;if(Ta(H.parts)>=96)return Z(`Reached maximum of 96 rigid bodies.`),-1;let r=G>=0?H.parts[G]:null,i=n.material||L?.value||`Al`,a=n.isotope===void 0?L?.value?j(i,qe?.value||null):null:j(i,n.isotope),o=n.polytopeId===void 0?L?.value?ae(et?.value||null):null:ae(n.polytopeId);hs(`build`);let s=da,c=n.alreadyScaled?t:Math.abs(Math.log10(s))>.05&&t?.verts?{...t,verts:t.verts.map(e=>[e[0]*s,e[1]*s,e[2]*s])}:t,l=r&&Math.abs(Math.log10(Math.max(1e-16,r.scale[0],r.scale[1],r.scale[2])/(.14*s)))<=2.5,u=Array.isArray(n.pos)?[...n.pos]:l?[Math.max(-P,Math.min(P,r.pos[0]+r.scale[0]+.24*s)),r.pos[1],r.pos[2]]:[0,.22*s,0],d=Je({id:`mesh-${ca++}-${Date.now().toString(36).slice(-4)}`,name:`${a||i} ${e} ${H.parts.length+1}`,shape:`CustomMesh`,customMesh:c,material:i,isotope:a,polytopeId:o,pos:u,rotDeg:Array.isArray(n.rotDeg)?[...n.rotDeg]:[0,0,0]},H.parts.length);return K=G,H.parts.push(d),G=H.parts.length-1,pa=G,q.clear(),q.add(G),Ho({refreshList:!0,refreshInspector:!0}),Z(`Added editable Wings3D ${e} (${un(s,2)} scale).`),G}let $=Yi({viewportEl:t.parentElement||document.body,getParts:()=>H.parts,setParts:e=>{H.parts=e,G>=H.parts.length&&(G=H.parts.length-1),q.clear(),G>=0&&q.add(G)},getSelectedIdx:()=>G,getMultiSelectedIndices:()=>[...q].filter(e=>e>=0&&e<H.parts.length),selectPartIndex:(e,t)=>qo(e,t),addCustomMeshPart:_s,markAssemblyMutated:e=>{Ho(e),$?.syncToolbarUi?.()},showToast:Z,isBuildMode:()=>z===`build`,signal:i}),vs=null,ys=e=>{!e||!O||(O.classList.remove(`hidden`),k&&(k.textContent=`${e.planetName} · g=${e.gravityMS2.toFixed(1)} · ${Math.round(e.surfaceTempK)}K`))},bs=Jt({onPlanetContext:e=>ys(e),onLoadEditAssembly:(e,t)=>{vs=t||null;try{gs(e),Z(`Editing deployed machine "${e.name}"`)}catch(e){Z(`Could not load machine for edit: ${e?.message||e}`)}},signal:i});bs.isEmbeddedFromUniverses&&ys(bs.getPlanetContext()),re?.addEventListener(`click`,()=>{cs();let e=bs.deployAssemblyToWorld(H,{editMachineId:vs});e.ok?Z(`Deployed "${e.assembly.name}" into Universes world!`):Z(`Add at least one part before deploying to world.`)},{signal:i});let xs={origin:[0,-.78,1.85],yaw:0,scale:1},Ss=an({radialItems:[`Body`,`Face`,`Edge`,`Vert`,`Extrude`,`Inset`,`Smooth`,`Sim`],rayLengthM:4.5,initialTurnMode:`snap`}),Cs=cn({title:`ULG WORKSHOP VR`,accentHex:`#10b981`,tabs:[{id:`build`,label:`Sculpt & CAD`},{id:`mats`,label:`Materials`},{id:`presets`,label:`Machines`},{id:`sim`,label:`Sim & VR`}],initialOpen:!0,initialDockMode:`floating`,defaultSideOffset:-.5,defaultDistanceM:.98,defaultDropM:.28,defaultWidthM:.54}),ws=null,Ts=null,Es=null,Ds=`normal`,Os=!1,ks=`move`,As=null,js=null,Ms=1,Ns=0,Ps=``,Fs=null,Is=Et(a,{onStateChange:e=>{D&&(D.classList.toggle(`active`,e.active),D.setAttribute(`aria-pressed`,e.active?`true`:`false`),D.textContent=e.active?e.mode===`webxr-ar`?`🥽 Exit AR`:e.mode===`webxr-native`?`🥽 Exit VR`:`🥽 Exit SBS`:`🥽 VR/AR`,e.active&&(Cs.setOpen(!1),Cs.setOpen(!0),Ss.setRadialMenuOpen(!0),Z(`WebXR: ${e.statusText}`)))}});function Ls(e,t){return e===`x`?{dir:[1,0,0],color:[1,.3,.3,.96]}:e===`y`?{dir:[0,1,0],color:[.24,.96,.44,.96]}:e===`z`?{dir:[0,0,1],color:[.3,.68,1,.96]}:{dir:t||[0,1,0],color:[.24,.96,1,.96]}}function Rs(e){if(!Es)return;let t=H.parts[Es.idx];if(!t)return;let n=Math.max(Es.minVal,Math.min(Es.maxVal,e)),r=Os&&Es.snapStep>0?Math.round(n/Es.snapStep)*Es.snapStep:n;Es.currentVal=r;let i=Es.applyFn(Es.baseMesh,Es.baseSel,r,Es.axisLock);i?.mesh&&(t.customMesh=i.mesh,Array.isArray(i.selection)&&$.setSubSelection(i.selection),Ho({refreshInspector:!1,refreshList:!1})),$.setVrModalVisual?.({active:!0,originWorld:Es.originWorld,axisDirWorld:Es.axisDirWorld,axisName:Es.axisLock,deltaM:Es.unit===`m`?r:r*.25,color:Es.axisColor})}function zs({silent:e=!1}={}){if(!Es)return!1;let t=Es.label,n=Es.currentVal,r=Es.unit;if(Es=null,$.setVrModalVisual?.(null),Ho({refreshInspector:!0,refreshList:!0}),!e){let e=r===`m`?`${(n*1e3).toFixed(0)} mm`:n.toFixed(2);Z(`Applied ${t} (${e})`),Cs.showBanner?.(`✓ Applied ${t} (${e})`,`success`,2200)}return!0}function Bs(){if(!Es)return!1;let e=Es.label,t=H.parts[Es.idx];return t&&(t.customMesh=vt(Es.baseMesh),$.setSubSelection(Es.baseSel)),Es=null,$.setVrModalVisual?.(null),Ho({refreshInspector:!0,refreshList:!0}),Z(`Cancelled VR modal drag.`),Cs.showBanner?.(`Cancelled ${e}`,`warn`,1800),!0}function Vs({label:e,unit:t=`m`,initialVal:n=.06,minVal:r=-.6,maxVal:i=.6,snapStep:a=.005,sensitivity:o=1,axisOverride:s=null,applyFn:c}){zs({silent:!0}),hs(`build`);let l=G>=0?H.parts[G]:null;if(!l)return!1;let u=$.ensureEditableMesh(l,{silent:!0});if(!u)return!1;let d=$.getSubSelection(),f=d.length>0?[...d]:[0];$.pushUndoSnapshot?.(`VR ${e}`);let p=$.getSubSelectionWorldFrame?.()||{center:[...l.pos],normal:[0,1,0]},m=s||Ds||`normal`,h=Ls(m,p.normal),g=Ss.getSnapshot(),_=g?.right?.gripPos?[...g.right.gripPos]:g?.right?.rayOrigin?[...g.right.rayOrigin]:[0,1.3,0];return Es={idx:G,label:e,unit:t,axisLock:m,axisDirWorld:h.dir,axisColor:h.color,originWorld:[...p.center],startHandPos:_,baseMesh:vt(u),baseSel:f,initialVal:n,currentVal:n,minVal:r,maxVal:i,snapStep:a,sensitivity:o,applyFn:c},Rs(n),Ss.pulseHaptic(`right`,.45,20),!0}function Hs(){Bs(),cs(),hs(`build`),$.pushUndoSnapshot?.(`Clear Workbench`),H=Re({id:`custom-vr-bench`,name:`Custom VR Assembly`,environment:H.environment||`earth-lab`,parts:[]}),G=-1,K=-1,q.clear(),$.onPartSelectionChanged(),Ho({refreshList:!0,refreshInspector:!0}),Z(`Cleared workbench — ready to sculpt!`)}function Us(){let e=Cs.getActiveTab(),t=G>=0&&G<H.parts.length?H.parts[G]:null,n=W?W.getTelemetry?.():null,r=$.getSelectionMode(),i=$.getSubSelection().length,a=!!t,o=!!t?.customMesh?.virtualMirrorPlane,c=z===`simulate`?`SIM ${Li?`LIVE`:`PAUSED`} • ${H.parts.length} parts`:`WINGS3D ${r.toUpperCase()} • ${H.parts.length} parts${i>0?` • ${i} sel`:``}`,l={move:`Free 3D`,move_normal:`Normal`,scale:`Scale`,relax:`Relax`},u={normal:`NORMAL`,x:`X-AXIS`,y:`Y-AXIS`,z:`Z-AXIS`},d=Es?Es.unit===`m`?`${Es.currentVal>=0?`+`:``}${(Es.currentVal*1e3).toFixed(0)} mm`:`${Es.currentVal.toFixed(2)}`:``,f=$.getMagnetState?.()||{enabled:!1,radius:.22,profile:`bell`},p=f.enabled?`Mag: ${f.profile.toUpperCase()}`:`Magnet: OFF`,m=f.enabled?`r=${Math.round(f.radius*100)} cm`:`Soft Falloff`,h=[`Fluid/Temp`,`EM/B-Field`,`Neutrons`,`Flux`,`Solid`],g=Number(n?.moltenMassKg||n?.mpmMoltenKg||0),_=Number(n?.totalKeJ??n?.kineticEnergyJ??0),v=Math.round(Number(n?.maxSolidTempK??n?.maxTempK??300)),y=js?`BIMANUAL TURNTABLE  •  Scale ${xs.scale.toFixed(2)}×  •  Yaw ${Math.round(xs.yaw*180/Math.PI)}°  •  Spread hands to zoom`:Es?`MODAL: ${Es.label}  Δ=${d}  •  ${u[Es.axisLock]||`NORMAL`}  •  Move Hand, Trigger=Apply, B=Cancel`:z===`simulate`&&n?`Tmax ${v}K • Contacts ${n.contactCount||0}${g>.05?` • Melt ${g.toFixed(1)}kg`:` • KE ${_.toFixed(1)}J`} • ${h[na]||`Solid`}`:t?`Selected: ${t.name} (${t.isotope||t.material})  •  ${r===`body`?`Snap: ${Os?`25mm`:`Free`}`:`${i} ${r}(s) • ${f.enabled?`Mag:${f.profile.toUpperCase()} ${Math.round(f.radius*100)}cm`:`Tweak:${l[ks]}`}`}`:`Workbench empty — tap + Box / + Gear / + Sphere to sculpt from first principles`,b=$.getHoverHit?.(),x=Es?`Live 6-DOF Wings3D Drag active (${d}) — Pull/Push Right Hand, Trigger to Apply, B to Cancel`:b&&r!==`body`?`Hover ${r.toUpperCase()} #${b.faceIdx??b.edgeIdx??b.vertIdx} — Hold Trigger & Move Hand to Direct Tweak (${l[ks]})`:Ps?`Hovering: ${Ps} — ${r===`body`?`Trigger to 6-DOF Grab`:`Trigger to Pick & Direct Tweak ${r}`}`:``,S=[],C=4;if(e===`build`){let e=Es?[{id:`modal:apply`,label:`✓ Apply`,sublabel:`${d}`,tone:`primary`,active:!0},{id:`modal:cancel`,label:`✕ Cancel`,sublabel:`Restore Mesh`,tone:`danger`},{id:`axis:cycle`,label:`Axis: ${u[Ds]}`,sublabel:`Constraint`,active:!0},{id:`act:snap`,label:`Snap 5mm`,sublabel:Os?`ON`:`Free`,active:Os}]:[{id:`sel:body`,label:`Body`,sublabel:`Whole Part`,active:r===`body`},{id:`sel:face`,label:`Face`,sublabel:`Polygons`,active:r===`face`},{id:`sel:edge`,label:`Edge`,sublabel:`Loops/Bevel`,active:r===`edge`},{id:`sel:vertex`,label:`Vertex`,sublabel:`Points`,active:r===`vertex`}];S=r===`face`?[...e,{id:`op:extrude`,label:`Extrude`,sublabel:`6-DOF Pull`,tone:`primary`,disabled:!a},{id:`op:inset`,label:`Inset`,sublabel:`6-DOF Ring`,disabled:!a},{id:`op:face-bevel`,label:`Bevel`,sublabel:`6-DOF Chamfer`,disabled:!a},{id:`op:bridge`,label:`Bridge`,sublabel:`Join 2 Faces`,disabled:!a||i<2},{id:`op:bump`,label:`Bump`,sublabel:`6-DOF Pad`,disabled:!a},{id:`op:intrude`,label:`Intrude`,sublabel:`Hollow Shell`,disabled:!a},{id:`axis:cycle`,label:`Axis: ${u[Ds]}`,sublabel:`Pull Dir`,active:Ds!==`normal`},{id:`op:mirror-face`,label:o?`Freeze Sym`:`Mirror Face`,sublabel:o?`Weld Halves`:`Live Sym Plane`,active:o,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[ks]}`,sublabel:`Hold Trigger`,active:!0},{id:`op:smooth`,label:`Smooth CC`,sublabel:`Subdivide`,disabled:!a},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`}]:r===`edge`?[...e,{id:`op:loop-sel`,label:`Edge Loop`,sublabel:`Select Loop`,tone:`primary`,disabled:!a},{id:`op:ring-sel`,label:`Edge Ring`,sublabel:`Select Ring`,disabled:!a},{id:`op:loop-cut`,label:`Loop Cut`,sublabel:`Split Loop`,disabled:!a},{id:`op:edge-bevel`,label:`Bevel Edge`,sublabel:`Chamfer`,disabled:!a},{id:`op:edge-connect`,label:`Connect`,sublabel:`Split Ring`,disabled:!a},{id:`op:edge-slide`,label:`Slide`,sublabel:`Shift Edge`,disabled:!a},{id:`op:circularise`,label:`Circularise`,sublabel:`Round Loop`,disabled:!a},{id:`op:hard-edge`,label:`Hard Crease`,sublabel:`Sharp Edge`,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[ks]}`,sublabel:`Hold Trigger`,active:!0},{id:`act:wire`,label:`Wireframe`,sublabel:$.isWireframeEnabled()?`ON`:`OFF`,active:$.isWireframeEnabled()},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`}]:r===`vertex`?[...e,{id:`op:vert-connect`,label:`Connect`,sublabel:`Split Face`,tone:`primary`,disabled:!a},{id:`op:vert-bevel`,label:`Bevel Vert`,sublabel:`Facet Corner`,disabled:!a},{id:`op:vert-weld`,label:`Weld`,sublabel:`Merge Near`,disabled:!a},{id:`op:vert-tighten`,label:`Tighten`,sublabel:`Relax Mesh`,disabled:!a},{id:`op:vert-inflate`,label:`Inflate`,sublabel:`Push Normal`,disabled:!a},{id:`op:vert-dissolve`,label:`Dissolve`,sublabel:`Clean Vert`,tone:`danger`,disabled:!a},{id:`mag:cycle`,label:p,sublabel:m,active:f.enabled},{id:`tweak:cycle`,label:`Tweak: ${l[ks]}`,sublabel:`Hold Trigger`,active:!0},{id:`mag:rad`,label:`Mag R ${Math.round(f.radius*100)}cm`,sublabel:`Cycle Falloff R`,active:f.enabled},{id:`act:wire`,label:`Wireframe`,sublabel:$.isWireframeEnabled()?`ON`:`OFF`,active:$.isWireframeEnabled()},{id:`act:undo`,label:`Undo`,sublabel:`CAD History`},{id:`mode:toggle`,label:z===`simulate`?`To Build`:`Simulate!`,sublabel:`GPU Physics`,tone:`primary`,active:z===`simulate`}]:[...e,{id:`add:Box`,label:`+ Box`,sublabel:`Cube Block`},{id:`add:Cylinder`,label:`+ Cylinder`,sublabel:`Shaft/Wheel`},{id:`add:Sphere`,label:`+ Sphere`,sublabel:`Ball`},{id:`add:Gear`,label:`+ Gear`,sublabel:`12-Tooth`},{id:`add:Tube`,label:`+ Tube`,sublabel:`Hollow Bore`},{id:`add:Blade`,label:`+ Blade`,sublabel:`Turbine`},{id:`op:smooth`,label:`Smooth CC`,sublabel:`Catmull-Clark`,disabled:!a},{id:`op:mirror-x`,label:o?`Freeze Sym`:`Mirror X`,sublabel:o?`Commit Mirror`:`Symmetry`,active:o,disabled:!a},{id:`act:snap`,label:`Grid Snap`,sublabel:Os?`25mm ON`:`Free 6-DOF`,active:Os},{id:`act:dup`,label:`Duplicate`,sublabel:`Clone Part`,disabled:!a},{id:`act:clear`,label:`New Empty`,sublabel:`Clear Bench`,tone:`danger`},{id:`mode:toggle`,label:z===`simulate`?`To Build`:`Simulate!`,sublabel:`Run GPU Physics`,tone:`primary`,active:z===`simulate`}]}else if(e===`mats`){let e=[[`Fe`,`Iron`,`Ferro Steel`],[`Al`,`Aluminum`,`Light Alloy`],[`Cu`,`Copper`,`Conductor`],[`Ti`,`Titanium`,`Aerospace`],[`W`,`Tungsten`,`3695K Armor`],[`Au`,`Gold`,`Noble Metal`],[`SiO2`,`Glass`,`Dielectric`],[`H2O`,`Water/Ice`,`Thermal`],[`Na`,`Sodium`,`Reactive`],[`Li`,`Lithium`,`Fusion/Cell`],[`U`,`Uranium`,`Actinide`],[`NdFeB`,`Neodymium`,`Strong Magnet`]],n=t?t.material:L?.value||`Fe`,r=t?t.isotope||null:qe?.value||null,i=A(n)||[];if(S=e.map(([e,t,r])=>({id:`mat:${e}`,label:`${e} ${t}`,sublabel:r,active:n===e})),i.length>0){let e=[...i].sort((e,t)=>{let n=e=>{let t=String(e.isotope||``);return t===`U-235`||t===`Pu-239`||t===`Li-6`||t===`Co-60`||t===`H-2`||t===`H-3`?0:t===`U-238`||t===`B-10`||t===`Fe-56`||t===`Cu-63`||e.fissile?1:e.absorber?2:3};return n(e)-n(t)}).slice(0,4).map(e=>{let t=typeof e==`string`?e:e.isotope||e.symbol||String(e),i=typeof e==`object`&&e&&(e.roleHint||e.detail)||`${n} Isotope`;return{id:`iso:${t}`,label:t.slice(0,14),sublabel:r===t?`Active Isotope`:String(i).slice(0,15),tone:`primary`,active:r===t}});for(;e.length<4;){let t=[{id:`mat:U-235`,label:`U-235 Fissile`,sublabel:`Reactor Core`,active:r===`U-235`},{id:`mat:Co-60`,label:`Co-60 Gamma`,sublabel:`Cherenkov`,active:r===`Co-60`},{id:`mat:Li-6`,label:`Li-6 Breeder`,sublabel:`Tritium Fuel`,active:r===`Li-6`},{id:`mat:C`,label:`C Graphite`,sublabel:`Moderator`,active:n===`C`}][e.length];e.push(t)}S.push(...e)}else S.push({id:`mat:U-235`,label:`U-235 Fissile`,sublabel:`Reactor Core`,active:r===`U-235`},{id:`mat:Co-60`,label:`Co-60 Gamma`,sublabel:`Cherenkov`,active:r===`Co-60`},{id:`mat:Li-6`,label:`Li-6 Breeder`,sublabel:`Tritium Fuel`,active:r===`Li-6`},{id:`mat:C`,label:`C Graphite`,sublabel:`Moderator`,active:n===`C`})}else e===`presets`?(C=4,S=s.slice(0,12).map(e=>({id:`preset:${e.id}`,label:e.name.replace(/\s*\(.*\)/,``).slice(0,17),sublabel:`${e.parts.length} parts`,active:H.id===e.id}))):S=[{id:`mode:build`,label:`Build CAD`,sublabel:`Edit Parts`,active:z===`build`},{id:`mode:sim`,label:`Simulate`,sublabel:`Live GPU`,tone:`primary`,active:z===`simulate`},{id:`sim:play`,label:Li?`Pause Sim`:`Play Sim`,sublabel:Li?`Running`:`Paused`,active:Li},{id:`sim:reset`,label:`Reset Sim`,sublabel:`Rebuild State`},{id:`tool:1`,label:`Poke / Pull`,sublabel:`Trigger Force`,active:Ms===1},{id:`tool:2`,label:`Heat Torch`,sublabel:`3000K Melt`,active:Ms===2},{id:`tool:3`,label:`Cryo Freeze`,sublabel:`50K Quench`,active:Ms===3},{id:`ov:cycle`,label:`Field View`,sublabel:[`Fluid/Temp`,`EM/B-Field`,`Neutrons`,`Flux`,`Solid Only`][na]||`Solid`,active:na<4},{id:`vr:turn`,label:`Turn: ${Ss.getTurnMode()===`snap`?`Snap 30°`:`Smooth`}`,sublabel:`Right Stick X`,active:Ss.getTurnMode()===`snap`},{id:`vr:recenter`,label:`Recenter`,sublabel:`Reset Tabletop`},{id:`vr:scale1`,label:`Scale 1:1`,sublabel:`${xs.scale.toFixed(2)}× Scale`},{id:`vr:deploy`,label:`Send to Space`,sublabel:`Universes World`,tone:`primary`}];return{subtitle:c,statusLine:y,hoverHint:x,footerHint:`L-Stick: Walk  •  R-Stick: Turn / Height  •  Grip: Drag Table  •  2×Grip: Scale  •  Y: Menu`,columns:C,buttons:S}}function Ws(e,t){if(e){if(Ss.pulseHaptic(`right`,.45,20),e===`__panel_exit__`){Is.exitXr();return}if(e===`__panel_hide__`){Ss.setRadialMenuOpen(!1);return}if(e===`modal:apply`){zs();return}if(e===`modal:cancel`){Bs();return}if(e===`axis:cycle`){let e=[`normal`,`x`,`y`,`z`];if(Ds=e[(e.indexOf(Ds)+1)%e.length],Es){let e=$.getSubSelectionWorldFrame?.()||{normal:[0,1,0]},t=Ls(Ds,e.normal);Es.axisLock=Ds,Es.axisDirWorld=t.dir,Es.axisColor=t.color,Rs(Es.currentVal)}return}if(Es&&e!==`act:snap`&&zs({silent:!0}),e.startsWith(`add:`)){qs(e.slice(4));return}if(e===`sel:grow`){let e=G>=0?H.parts[G]:null;e?.customMesh&&$.setSubSelection(bt(e.customMesh,$.getSelectionMode(),$.getSubSelection()));return}if(e===`sel:shrink`){let e=G>=0?H.parts[G]:null;e?.customMesh&&$.setSubSelection(en(e.customMesh,$.getSelectionMode(),$.getSubSelection()));return}if(e.startsWith(`sel:`)){hs(`build`),$.setSelectionMode(e.slice(4));return}if(e===`op:extrude`){Vs({label:`Extrude`,unit:`m`,initialVal:.08,minVal:-.45,maxVal:.55,snapStep:.005,sensitivity:1.15,applyFn:(e,t,n,r)=>Tt(e,t,n,r)});return}if(e===`op:inset`){Vs({label:`Inset`,unit:`frac`,initialVal:.25,minVal:.04,maxVal:.85,snapStep:.02,sensitivity:1.6,applyFn:(e,t,n)=>on(e,t,n,!0)});return}if(e===`op:face-bevel`){Vs({label:`Face Bevel`,unit:`m`,initialVal:.025,minVal:.004,maxVal:.14,snapStep:.002,sensitivity:.35,applyFn:(e,t,n)=>lt(e,t,n)});return}if(e===`op:bridge`){hs(`build`),$.runImmediateOp(`VR Bridge`,(e,t)=>st(e,t));return}if(e===`op:bump`){Vs({label:`Bump`,unit:`m`,initialVal:.05,minVal:-.25,maxVal:.35,snapStep:.005,sensitivity:1,applyFn:(e,t,n)=>dt(e,t,n)});return}if(e===`op:intrude`){hs(`build`),$.runImmediateOp(`VR Intrude`,(e,t)=>It(e,t.length?t:[0],.04));return}if(e===`op:face-flatten`){hs(`build`),$.runImmediateOp(`VR Flatten`,(e,t)=>Yt(e,t.length?t:[0],`normal`));return}if(e===`op:face-dissolve`){hs(`build`),$.runImmediateOp(`VR Face Dissolve`,(e,t)=>ye(e,t.length?t:[0]));return}if(e===`op:loop-sel`){let e=G>=0?H.parts[G]:null;if(e?.customMesh){let t=$.getSubSelection();$.setSubSelection(mn(e.customMesh,t))}return}if(e===`op:ring-sel`){let e=G>=0?H.parts[G]:null;if(e?.customMesh){let t=$.getSubSelection();$.setSubSelection(Ct(e.customMesh,t))}return}if(e===`op:loop-cut`){Vs({label:`Loop Cut`,unit:`frac`,initialVal:.5,minVal:.12,maxVal:.88,snapStep:.05,sensitivity:1.4,applyFn:(e,t,n)=>at(e,t,n)});return}if(e===`op:edge-bevel`){Vs({label:`Edge Bevel`,unit:`m`,initialVal:.02,minVal:.003,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>Ye(e,t,Math.max(.003,n))});return}if(e===`op:edge-connect`){hs(`build`),$.runImmediateOp(`VR Edge Connect`,(e,t)=>it(e,t,.5));return}if(e===`op:edge-slide`){Vs({label:`Edge Slide`,unit:`frac`,initialVal:.15,minVal:-.85,maxVal:.85,snapStep:.05,sensitivity:1.8,applyFn:(e,t,n)=>rn(e,t,n)});return}if(e===`op:circularise`){hs(`build`),$.runImmediateOp(`VR Circularise`,(e,t)=>Dn(e,t,1));return}if(e===`op:hard-edge`){hs(`build`),$.runImmediateOp(`VR Hard Crease`,(e,t)=>Le(e,t,!0));return}if(e===`op:edge-dissolve`){hs(`build`),$.runImmediateOp(`VR Edge Dissolve`,(e,t)=>nt(e,t));return}if(e===`op:vert-connect`){hs(`build`),$.runImmediateOp(`VR Vertex Connect`,(e,t)=>At(e,t));return}if(e===`op:vert-bevel`){hs(`build`),$.runImmediateOp(`VR Vertex Bevel`,(e,t)=>Nt(e,t.length?t:[0],.025));return}if(e===`op:vert-weld`){hs(`build`),$.runImmediateOp(`VR Vertex Weld`,(e,t)=>xn(e,t,.05));return}if(e===`op:vert-tighten`){hs(`build`),$.runImmediateOp(`VR Tighten`,(e,t)=>_t(e,t,.35));return}if(e===`op:vert-inflate`){Vs({label:`Inflate`,unit:`m`,initialVal:.03,minVal:-.15,maxVal:.25,snapStep:.005,sensitivity:.6,applyFn:(e,t,n)=>wn(e,t,n)});return}if(e===`op:vert-dissolve`){hs(`build`),$.runImmediateOp(`VR Vertex Dissolve`,(e,t)=>ft(e,t));return}if(e===`op:smooth`){hs(`build`),$.runImmediateOp(`VR Catmull-Clark`,e=>ke(e,1));return}if(e===`op:mirror-face`){if(hs(`build`),(G>=0?H.parts[G]:null)?.customMesh?.virtualMirrorPlane)$.runImmediateOp(`VR Freeze Mirror`,e=>zt(e)),Cs.showBanner?.(`✓ Mirror Frozen into Watertight Solid!`,`success`,2400);else{let e=$.getSubSelection();$.runImmediateOp(`VR Mirror Face`,t=>Ne(t,e.length?e[0]:`x`)),Cs.showBanner?.(`✓ Live Virtual Mirror Symmetry Plane ON`,`success`,2200)}return}if(e===`op:mirror-x`){hs(`build`),(G>=0?H.parts[G]:null)?.customMesh?.virtualMirrorPlane?($.runImmediateOp(`VR Freeze Mirror`,e=>zt(e)),Cs.showBanner?.(`✓ Mirror Frozen into Watertight Solid!`,`success`,2400)):($.runImmediateOp(`VR Virtual Mirror X`,e=>Ne(e,`x`)),Cs.showBanner?.(`✓ Live X-Symmetry Mirror Plane ON`,`success`,2200));return}if(e===`op:hollow`){Vs({label:`Hollow Shell`,unit:`m`,initialVal:.025,minVal:.008,maxVal:.08,snapStep:.005,sensitivity:.25,applyFn:(e,t,n)=>Ve(e,Math.max(.006,n))});return}if(e===`mag:cycle`){let e=$.cycleMagnetMode?.();Cs.showBanner?.(e?.enabled?`✓ Magnet Soft-Selection: ${e.profile.toUpperCase()} (r=${Math.round(e.radius*100)} cm)`:`Magnet Soft-Selection OFF`,e?.enabled?`success`:`warn`,2e3);return}if(e===`mag:rad`){let e=$.getMagnetState?.()||{enabled:!1,radius:.22,profile:`dome`},t=[.16,.26,.38,.55],n=t.find(t=>t>e.radius+.02)||t[0];$.setMagnetState?.({enabled:!0,radius:n}),Cs.showBanner?.(`✓ Magnet Radius: ${Math.round(n*100)} cm`,`success`,1800);return}if(e===`tweak:cycle`){let e=[`move`,`move_normal`,`scale`,`relax`];ks=e[(e.indexOf(ks)+1)%e.length];return}if(e===`act:wire`){$.setWireframeEnabled(!$.isWireframeEnabled());return}if(e===`act:clear`){Hs();return}if(e===`act:snap`){Os=!Os;return}if(e===`act:dup`){jn?.click();return}if(e===`act:del`){Mn?.click();return}if(e===`act:undo`){$.undo?.(),Cs.showBanner?.(`↶ Undo Applied`,`warn`,1600);return}if(e.startsWith(`iso:`)){let t=e.slice(4),n=j(G>=0&&H.parts[G]?H.parts[G].material:L?.value||t.split(`-`)[0],t);qe&&n&&(qe.value=n),G>=0&&H.parts[G]&&(H.parts[G].isotope=n,Ho({restartIfSim:z===`simulate`,refreshList:!0,refreshInspector:!0})),Cs.showBanner?.(`✓ Isotope Assigned: ${n||t}`,`success`,2200);return}if(e.startsWith(`mat:`)){let t=e.slice(4),n=t.includes(`-`),r=n?t.split(`-`)[0]:t;L&&(L.value=r);let i=n?j(r,t):null;qe&&(qe.value=i||``),G>=0&&H.parts[G]&&(H.parts[G].material=r,H.parts[G].isotope=i,Ho({restartIfSim:z===`simulate`,refreshList:!0,refreshInspector:!0})),Cs.showBanner?.(`✓ Material Assigned: ${i||r}`,`success`,2e3);return}if(e.startsWith(`preset:`)){let t=e.slice(7),n=s.find(e=>e.id===t);n&&(Bs(),$.setSelectionMode(`body`),gs(n));return}if(e===`mode:toggle`){hs(z===`simulate`?`build`:`simulate`);return}if(e===`mode:build`){hs(`build`);return}if(e===`mode:sim`){hs(`simulate`);return}if(e===`sim:play`){z!==`simulate`&&hs(`simulate`),fs(!Li);return}if(e===`sim:reset`){hs(`build`),hs(`simulate`);return}if(e.startsWith(`tool:`)){Ms=Number(e.slice(5))||1;return}if(e===`ov:cycle`){na=(na+1)%5,kr&&(kr.value=String(na));return}if(e===`vr:turn`){Ss.setTurnMode(Ss.getTurnMode()===`snap`?`smooth`:`snap`);return}if(e===`vr:recenter`){xs.origin=[0,-.78,1.85],xs.yaw=0,xs.scale=1,Cs.recenter(t,xs.scale,{centered:!1});return}if(e===`vr:scale1`){xs.scale=1;return}e===`vr:deploy`&&(bs.deployAssemblyToWorld(H,{editMachineId:vs})?.ok?Cs.showBanner?.(`✓ Deployed "${H.name}" to Space World!`,`success`,2600):Cs.showBanner?.(`Add at least 1 part before deploying!`,`danger`,2200))}}function Gs(e,t,n){if(e.left.secondaryPressed){let t=Cs.toggleOpen(e.head,xs.scale);Ss.setRadialMenuOpen(t)}if(t.hoveredChanged&&Ss.pulseHaptic(`right`,.16,8),t.clickedId&&Ws(t.clickedId,e.head),Math.abs(e.left.thumbstick[0])>.06||Math.abs(e.left.thumbstick[1])>.06){let t=1.45*xs.scale*Math.max(.005,Math.min(.05,n)),r=e.head.forwardFlat,i=e.head.rightFlat,a=-e.left.thumbstick[1]*t,o=e.left.thumbstick[0]*t;xs.origin[0]+=r[0]*a+i[0]*o,xs.origin[2]+=r[2]*a+i[2]*o}if(Math.abs(e.turnDeltaYawRad)>1e-5){let t=e.head.pos[0],n=e.head.pos[2],r=xs.origin[0]-t,i=xs.origin[2]-n,a=Math.cos(e.turnDeltaYawRad),o=Math.sin(e.turnDeltaYawRad);xs.origin[0]=t+r*a+i*o,xs.origin[2]=n-r*o+i*a,xs.yaw+=e.turnDeltaYawRad}if(Math.abs(e.right.thumbstick[1])>.08){let t=1.1*xs.scale*Math.max(.005,Math.min(.05,n));xs.origin[1]=Math.max(-2.5,Math.min(2.5,xs.origin[1]-e.right.thumbstick[1]*t))}if(z===`build`&&e.left.primaryPressed&&(Es?Bs():$.undo?.(),Ss.pulseHaptic(`left`,.35,16)),js=null,!t.panelCapturedInput&&!Ts&&e.worldGrab.active&&(xs.origin[0]+=e.worldGrab.deltaRigOrigin[0],xs.origin[1]=Math.max(-2.5,Math.min(2.5,xs.origin[1]+e.worldGrab.deltaRigOrigin[1])),xs.origin[2]+=e.worldGrab.deltaRigOrigin[2],e.worldGrab.mode===`two-hand`&&(xs.scale=Math.max(.25,Math.min(4,xs.scale/Math.max(.5,Math.min(2,e.worldGrab.scaleRatio)))),xs.yaw+=e.worldGrab.deltaYaw,e.left.gripPos&&e.right.gripPos&&(js={leftPos:[...e.left.gripPos],rightPos:[...e.right.gripPos]}))),Ps=``,Fs=null,As=null,t.panelCapturedInput)return $.setVrTweakVisual?.(null),Ts&&!e.right.triggerDown&&(Ts=null),{rightHitDist:t.hit?.dist??null,rightHitPos:t.hit?.worldPos??null,rightHitNormal:t.hit?.normal??null};let r=e.right;if(!r.connected||!r.rayOrigin||!r.rayDir)return $.setVrTweakVisual?.(null),{rightHitDist:null,rightHitPos:null,rightHitNormal:null};let i={origin:r.rayOrigin,dir:r.rayDir},a=Ri(i,H.parts);if(a.index>=0&&H.parts[a.index]){let e=H.parts[a.index];Ps=`${e.name} (${e.isotope||e.material})`}if(z===`build`){if(Es){let e=r.gripPos||r.rayOrigin,t=[e[0]-Es.startHandPos[0],e[1]-Es.startHandPos[1],e[2]-Es.startHandPos[2]],n=Es.axisDirWorld,i=t[0]*n[0]+t[1]*n[1]+t[2]*n[2],o=Math.abs(i)>1e-4?i:t[1]+t[0]*.5;return Rs(Es.initialVal+o*Es.sensitivity),r.triggerPressed?(zs(),Ss.pulseHaptic(`right`,.55,22)):r.secondaryPressed&&(Bs(),Ss.pulseHaptic(`right`,.35,16)),{rightHitDist:a.index>=0?a.dist:null,rightHitPos:a.point,rightHitNormal:null}}let e=$.getSelectionMode(),t=.16*xs.scale,n=null;if(e!==`body`&&!Ts?(r.gripPos&&(n=$.updateHoverSubElementPoint?.(r.gripPos,t)||null),n?As={center:[...r.gripPos],radius:t*.42,active:r.triggerDown}:$.updateHoverSubElement?.(i)):e===`body`&&$.updateHoverSubElement?.(i),r.triggerPressed){if(e!==`body`&&(n&&r.gripPos&&$.pickSubElementByPoint?.(r.gripPos,t,{shiftKey:r.squeezeDown})||$.pickSubElement(i,{shiftKey:r.squeezeDown}))&&G>=0&&H.parts[G]?.customMesh){Ss.pulseHaptic(`right`,.42,18),$.pushUndoSnapshot?.(`VR Tweak (${ks})`);let e=H.parts[G],t=$.getSubSelectionWorldFrame?.()||{center:[...e.pos],normal:[0,1,0],normalLocal:[0,1,0]};Ts={kind:`sub`,idx:G,viaProximity:!!n,startPos:[...r.gripPos||r.rayOrigin],startCenterWorld:[...t.center],startNormalWorld:[...t.normal],startNormalLocal:[...t.normalLocal],baseMesh:vt(e.customMesh),baseSel:$.getSubSelection()}}else if(a.index>=0){qo(a.index,{multi:!1}),$.onPartSelectionChanged(),Ss.pulseHaptic(`right`,.45,22);let e=H.parts[a.index];Ts={kind:`part`,idx:a.index,startHandPos:[...r.gripPos||r.rayOrigin],startHandQuat:Zt(r.gripQuat||r.rayQuat||[0,0,0,1]),startPartPos:[...e.pos],startPartQuat:Rt(e.rotDeg)}}}else if(r.triggerDown&&Ts){let n=r.gripPos||r.rayOrigin;if(Ts.kind===`part`&&H.parts[Ts.idx]){let e=H.parts[Ts.idx],t=Os?.025:0,i=e=>t>0?Math.round(e/t)*t:e;if(e.pos=[i(Math.max(-12,Math.min(12,Ts.startPartPos[0]+(n[0]-Ts.startHandPos[0])))),i(Math.max(.02,Math.min(12,Ts.startPartPos[1]+(n[1]-Ts.startHandPos[1])))),i(Math.max(-12,Math.min(12,Ts.startPartPos[2]+(n[2]-Ts.startHandPos[2]))))],$.setVrSnapGuides?.({pos:[...e.pos]}),r.gripQuat||r.rayQuat){let t=F(Zt(mt(Zt(mt(Zt(r.gripQuat||r.rayQuat),Ft(Ts.startHandQuat))),Ts.startPartQuat)));e.rotDeg=Os?t.map(e=>Math.round(e/15)*15):t.map(e=>Number(e.toFixed(1)))}Ho({refreshInspector:!1})}else if(Ts.kind===`sub`&&G===Ts.idx&&H.parts[G]?.customMesh){let i=[n[0]-Ts.startPos[0],n[1]-Ts.startPos[1],n[2]-Ts.startPos[2]],a=Math.hypot(i[0],i[1],i[2]);if(Ts.viaProximity&&r.gripPos&&(As={center:[...r.gripPos],radius:t*.45,active:!0}),a>.002){let t=H.parts[G],n=Rt(t.rotDeg),r=((e,t)=>{let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]})([-n[0],-n[1],-n[2],n[3]],i),o=$.getMagnetState?.()||null,s;if(ks===`move_normal`){let t=Ts.startNormalWorld,n=i[0]*t[0]+i[1]*t[1]+i[2]*t[2],r=Os?Math.round(n/.025)*.025:n;s=Kt(Ts.baseMesh,{mode:e,selection:Ts.baseSel,op:`move`,axis:`normal`,amount:r,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:Ts.startCenterWorld,curWorld:[Ts.startCenterWorld[0]+t[0]*r,Ts.startCenterWorld[1]+t[1]*r,Ts.startCenterWorld[2]+t[2]*r]})}else if(ks===`scale`){let t=Math.max(-.85,Math.min(2.5,(i[0]+i[1])*3.2));s=Kt(Ts.baseMesh,{mode:e,selection:Ts.baseSel,op:`scale`,axis:`uniform`,amount:t,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:Ts.startCenterWorld,curWorld:[Ts.startCenterWorld[0]+i[0],Ts.startCenterWorld[1]+i[1],Ts.startCenterWorld[2]+i[2]]})}else if(ks===`relax`){let e=Math.max(0,Math.min(1,a*2.5));s=_t(Ts.baseMesh,Ts.baseSel,e),$.setVrTweakVisual?.({active:!0,startWorld:Ts.startCenterWorld,curWorld:[Ts.startCenterWorld[0]+i[0],Ts.startCenterWorld[1]+i[1],Ts.startCenterWorld[2]+i[2]]})}else{let t=Os?r.map(e=>Math.round(e/.025)*.025):r;s=Kt(Ts.baseMesh,{mode:e,selection:Ts.baseSel,op:`move`,deltaVec:t,magnet:o}),$.setVrTweakVisual?.({active:!0,startWorld:Ts.startCenterWorld,curWorld:[Ts.startCenterWorld[0]+i[0],Ts.startCenterWorld[1]+i[1],Ts.startCenterWorld[2]+i[2]]})}s?.mesh&&(t.customMesh=s.mesh,Ho({refreshInspector:!1}))}}}else r.triggerReleased?($.setVrTweakVisual?.(null),$.setVrSnapGuides?.(null),Ts?.kind===`sub`&&Ho({refreshInspector:!0,refreshList:!1}),Ts=null):($.setVrTweakVisual?.(null),$.setVrSnapGuides?.(null));if(r.primaryPressed)if(e===`face`)Vs({label:`Extrude`,unit:`m`,initialVal:.06,minVal:-.45,maxVal:.55,snapStep:.005,sensitivity:1.15,applyFn:(e,t,n,r)=>Tt(e,t,n,r)});else if(e===`edge`){let e=G>=0?H.parts[G]:null,t=$.getSubSelection();e?.customMesh&&t.length===1?($.setSubSelection(mn(e.customMesh,t)),Ss.pulseHaptic(`right`,.45,20)):Vs({label:`Edge Bevel`,unit:`m`,initialVal:.02,minVal:.003,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>Ye(e,t,Math.max(.003,n))})}else e===`vertex`?Vs({label:`Vertex Bevel`,unit:`m`,initialVal:.025,minVal:.004,maxVal:.12,snapStep:.002,sensitivity:.3,applyFn:(e,t,n)=>Nt(e,t,Math.max(.004,n))}):($.runImmediateOp(`VR Catmull-Clark`,e=>ke(e,1)),Ss.pulseHaptic(`right`,.55,24));else r.secondaryPressed&&(hs(`simulate`),Ss.pulseHaptic(`right`,.45,22))}else if(z===`simulate`&&W){r.secondaryPressed&&(hs(`build`),Ss.pulseHaptic(`right`,.45,22));let e=a.index>=0?a.dist:1.5*xs.scale,t=a.point||[i.origin[0]+i.dir[0]*e,Math.max(.05,i.origin[1]+i.dir[1]*e),i.origin[2]+i.dir[2]*e];if(r.triggerDown){let e=Ms;Fs={code:e,pos:t},W.setInteraction({mode:e,bodyIdx:-2,pos:t,strength:e===2?18e5:e===3?-14e5:75,radius:.48})}else r.triggerReleased&&W.setInteraction(null)}return{rightHitDist:a.index>=0?a.dist:null,rightHitPos:a.point,rightHitNormal:null}}function Ks(e,t,n,r,i,a){if(Qi||B)return;let s=performance.now(),c=Ns>0?Math.max(1/180,Math.min(1/20,(s-Ns)*.001)):1/72;Ns=s;let l=t?.[0]?.refSpaceType===`local`||t?.[0]?.refSpaceType===`viewer`?1.55:0,u=[xs.origin[0],xs.origin[1]+l,xs.origin[2]],d=[0,Math.sin(xs.yaw*.5),0,Math.cos(xs.yaw*.5)],f=Ss.update(r,i,a,{rigOrigin:u,rigQuat:d,rigScale:xs.scale,headPose:n,dtSec:c,nowMs:s}),p=Cs.update({model:Us(),head:f.head,leftHand:f.left,rightHand:f.right,rigOrigin:u,rigQuat:d,rigScale:xs.scale}),m=Gs(f,p,c),h=[xs.origin[0],xs.origin[1]+l,xs.origin[2]],g=[0,Math.sin(xs.yaw*.5),0,Math.cos(xs.yaw*.5)];Ss.resyncRig({rigOrigin:h,rigQuat:g,rigScale:xs.scale}),Cs.syncWorldPose({rigOrigin:h,rigQuat:g,rigScale:xs.scale,head:f.head,leftHand:f.left});let _=m.rightHitDist,v=m.rightHitPos,y=m.rightHitNormal;if(p.hit){let e=Cs.getPose(),t=e?Ht(e,p.hit.u,p.hit.v):null;t&&f.right.rayOrigin&&(v=t,_=Math.hypot(t[0]-f.right.rayOrigin[0],t[1]-f.right.rayOrigin[1],t[2]-f.right.rayOrigin[2]),y=e.normal)}ws=Ss.buildXrOverlayGeometry({rigScale:xs.scale,rightHitDist:_,rightHitPos:v,rightHitNormal:y,proximitySphere:As,bimanualRing:js,simToolFx:z===`simulate`&&Fs&&f.right.rayOrigin?{mode:Fs.code,origin:[...f.right.rayOrigin],hitPos:[...Fs.pos],timeSec:s*.001}:null,hideRadialWheel:!0});let b=z===`build`?$.buildOverlayGeometry():null,x=Q?Q.buildPeer3dOverlayGeometry(H):null,S=b;if(x&&x.length>0){let e=b?.lines,t=x;e&&e.length>0&&(t=new Float32Array(e.length+x.length),t.set(e,0),t.set(x,e.length)),S={lines:t,tris:b?.tris||null}}let C=-1;if(z===`build`&&G>=0&&(C=U.subPrims.findIndex(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===G),C<0&&Array.isArray(U.selfGravitatingHydroParts))){let e=U.selfGravitatingHydroParts.findIndex(e=>e.origPartIndex===G);e>=0&&(C=U.subPrims.length+e)}let w=es(),ee=z===`build`&&$.getSelectionMode()===`body`?Jo():null;for(let e=0;e<t.length;e+=1){let n=t[e],r=St({rigOrigin:h,rigQuat:g,rigScale:xs.scale,xrEyeView:n,reversedZ:!1,nearOverride:.04,farOverride:160});o.render({camera:X,compiled:U,session:z===`simulate`?W:null,selectedSubIdx:C,selectedSubIndices:w,gizmoPos:ee,gizmoHoverAxis:-1,toolIndicator:Fs,overlayMode:na,emSensor:ra,emFieldLines:oa,lightTheme:Ha(),wingsOverlay:S,inVolumeScene:Ua?.getRenderScene?.()||null,xrOverlay:ws,xrPanel:Cs.isOpen()?Cs:null,xrEyeView:{...n,eye:r.eye,vp:r.vp,invVp:r.invVp}})}if(z===`simulate`&&W&&Li&&!qi&&!Xi){let e=W;ea(async()=>{if(Qi||B||W!==e)return;let t=!!e.compiled?.activePhysics?.neutronics,n=await e.step(Wi,{readTelemetry:t||Aa++%6==0});n&&W===e&&ds(n)}).catch(()=>{})}}D?.addEventListener(`click`,()=>{Is.toggleXr(Ks)},{signal:i});function qs(e){if(cs(),H.parts.length>=384){Z(`Reached maximum of 384 primitives.`);return}if(Ta(H.parts)>=96){Z(`Reached maximum of 96 rigid bodies (weld parts together to add more).`);return}let t=G>=0?H.parts[G]:null,n=L?.value||``,r=n||(e===`Tube`?`Fe`:e===`Torus`?`Cu`:`Al`),i=n?j(r,qe?.value||null):null,a=n?ae(et?.value||null):null;if(ne([...H.parts,{material:r,isotope:i,polytopeId:a}])>64){Z(`Cannot add ${i||r} ${e}: exceeds 64 unique material limit.`);return}let o=z===`simulate`;hs(`build`);let s=da,c=M(r,i,a),l=s>=1e6&&c.boilTempK<120;H.parts.length===0&&s>=1e6&&H.environment===`earth_lab`&&(H.environment=`deep_space`,Or&&(Or.value=`deep_space`));let u=e===`Tube`?[.16,.14,.16]:e===`Cylinder`?[.09,.24,.09]:e===`Gear`?[.24,.045,.24]:e===`Blade`?[.025,.16,.08]:e===`Sphere`&&l?[.5,.5,.5]:[.14,.14,.14],d=[Math.max(vn,Math.min(Xe,u[0]*s)),Math.max(vn,Math.min(Xe,u[1]*s)),Math.max(vn,Math.min(Xe,u[2]*s))],f=t&&Math.abs(Math.log10(Math.max(1e-16,t.scale[0],t.scale[1],t.scale[2])/Math.max(1e-16,d[0],d[1],d[2])))<=2.5,p=e=>Math.abs(e)>=.001&&Math.abs(e)<1e4?Number(e.toFixed(3)):e,m=f?[Math.max(-P,Math.min(P,p(t.pos[0]+t.scale[0]+d[0]+.04*s))),t.pos[1],t.pos[2]]:s>=1e6?H.parts.length===0?[0,0,0]:[X.target[0]||0,X.target[1]||0,X.target[2]||0]:[0,p(Math.max(d[1]+.02*s,.2*s)),0],h=ca++,g=i&&r!==i.split(`-`)[0]?`${r} (${i})`:i||r,_=Je({id:`part-${h}-${Date.now().toString(36).slice(-4)}`,name:`${g}${a?` (${a})`:``} ${e} ${H.parts.length+1}`,shape:e,material:r,isotope:i,polytopeId:a,pos:m,scale:d,tempK:l?12:300},H.parts.length);K=G,H.parts.push(_),G=H.parts.length-1,pa=G,q.clear(),q.add(G),Ho({refreshList:!0,refreshInspector:!0}),$?.onPartSelectionChanged?.(),Xa(),Z(o?`Switched to Build CAD — added ${g} ${e} (${un(s,2)})`:`Added ${g} ${e} (${un(s,2)} scale)`)}f.addEventListener(`click`,()=>hs(`build`),{signal:i}),p.addEventListener(`click`,()=>hs(`simulate`),{signal:i}),m.addEventListener(`click`,()=>{if(B){fs(!1),Z(`WebGPU device lost — reload page to simulate.`);return}fs(!Li),!bo&&Q&&Q.getStatus().connected&&Q.publishSimControl({mode:z,simPlaying:Li,simDtSec:Wi,reset:!1})},{signal:i}),h.addEventListener(`click`,async()=>{!W||B||Xi||(fs(!1),await ea(async()=>{if(Qi||B||Xi||!W)return;let e=W,t=await e.step(Wi,{readTelemetry:!0});!Qi&&!B&&W===e&&ds(t)}))},{signal:i}),$r?.addEventListener(`input`,()=>{_o(po($r.value),{syncUrl:!1,pin:!0})},{signal:i}),$r?.addEventListener(`change`,()=>{_o(po($r.value),{syncUrl:!0,pin:!0})},{signal:i}),ti?.addEventListener(`click`,e=>{let t=e.target?.closest?.(`button[data-dt-s], button[data-dt-ms]`);if(!t)return;let n=t.getAttribute(`data-dt-s`),r=t.getAttribute(`data-dt-ms`),i=n===null?r===null?NaN:Number(r)*.001:Number(n);Number.isFinite(i)&&i>0&&_o(i,{syncUrl:!0,pin:!0})},{signal:i}),ai?.addEventListener(`change`,()=>{let e=tn(ai.value);e===null?ho():_o(e,{syncUrl:!0,pin:!0})},{signal:i}),ai?.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),ai.blur())},{signal:i}),g.addEventListener(`click`,()=>{if(!(!W||B)){if(W.reset(),ds(W.getTelemetry()),J){let e=Xo(J);J.smoothVel=[0,0,0],e&&(J.lastPos=[...e.pos])}Z(`Reset simulation state`),!bo&&Q&&Q.getStatus().connected&&Q.publishSimControl({mode:z,simPlaying:Li,simDtSec:Wi,reset:!0})}},{signal:i}),de.addEventListener(`click`,()=>{l(Ha()?xa:ba),Ga()},{signal:i}),pe.addEventListener(`click`,()=>{Te.classList.remove(`mobile-open`);let e=Ce.classList.toggle(`mobile-open`);Za(),e&&_e?.focus?.()},{signal:i}),he.addEventListener(`click`,()=>{Ce.classList.remove(`mobile-open`);let e=Te.classList.toggle(`mobile-open`);Za(),e&&xe?.focus?.()},{signal:i}),_e?.addEventListener(`click`,()=>Xa({restoreFocus:!0}),{signal:i}),xe?.addEventListener(`click`,()=>Xa({restoreFocus:!0}),{signal:i}),Se?.addEventListener(`click`,()=>Xa({restoreFocus:!0}),{signal:i}),De?.addEventListener(`change`,()=>{let e=s.find(e=>e.id===De.value);e&&(ro(e.id),Ge&&(Ge.textContent=e.description||``))},{signal:i}),Ae.addEventListener(`click`,()=>{let e=s.find(e=>e.id===De.value)||s[0];gs(e),Z(`Loaded "${e.name}"`)},{signal:i}),Ue?.addEventListener(`click`,async()=>{let e=s.some(e=>e.id===De?.value)?De.value:s.some(e=>e.id===H.id)?H.id:s[0]?.id,t=fn(window.location.href,{presetId:e,empty:!1,sim:z===`simulate`,dtSec:Wi});try{navigator.clipboard?.writeText?(await navigator.clipboard.writeText(t),Z(`Copied link: ?preset=${e}${z===`simulate`?`&sim=true`:``}`)):Z(t,4e3)}catch{Z(t,4e3)}},{signal:i}),window.addEventListener(`popstate`,()=>{let e=qt(window.location.search,window.location.hash,s,`electric-motor-cart`),t=Ni;Ni=!0;try{e.startEmpty?gs({id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[]}):e.resolvedPreset&&e.resolvedPreset.id!==H.id&&gs(e.resolvedPreset),e.emSensor?jo(e.emSensor,{syncUrl:!1,syncWidget:!0}):jo(ge(),{syncUrl:!1,syncWidget:!0}),e.autoStartSim&&H.parts.length>0&&z!==`simulate`?hs(`simulate`):!e.autoStartSim&&z===`simulate`&&hs(`build`)}finally{Ni=t}ro()},{signal:i}),je.addEventListener(`click`,()=>{gs({id:`custom-${Date.now().toString(36)}`,name:`Custom Machine`,description:`Built from scratch out of pure ULG Gate 1–2 material primitives.`,environment:`earth_lab`,parts:[]}),Z(`Cleared workbench (0 parts) — add primitives to start building!`)},{signal:i});for(let e of document.querySelectorAll(`[data-add-shape]`))e.addEventListener(`click`,()=>qs(e.getAttribute(`data-add-shape`)),{signal:i});yn.addEventListener(`click`,()=>{if(cs(),G<0||K<0||K===G||K>=H.parts.length){Z(`Select a second part after a Tube/reference part to align concentrically.`);return}let e=H.parts[K],t=H.parts[G];t.pos=[...e.pos],t.rotDeg=[...e.rotDeg],Ho({restartIfSim:!0,refreshInspector:!0}),Z(`Aligned "${t.name}" concentrically with "${e.name}"`)},{signal:i}),yt?.addEventListener(`input`,()=>{let e=Number(yt.value);Number.isFinite(e)&&so(10**e,{focusCamera:!0,syncUrl:!1})},{signal:i}),yt?.addEventListener(`change`,()=>{let e=Number(yt.value);Number.isFinite(e)&&so(10**e,{focusCamera:!0,syncUrl:!0})},{signal:i}),Vt?.addEventListener(`click`,e=>{let t=e.target?.closest?.(`button[data-scale-m]`);if(!t)return;let n=Number(t.getAttribute(`data-scale-m`));Number.isFinite(n)&&n>0&&(so(n,{focusCamera:!0,syncUrl:!0}),Z(`Schroeder Scale: ${un(da,2)} (${jt(da)}, L=${Pt(da)})`))},{signal:i}),Qt?.addEventListener(`click`,()=>{to(),Z(`Focused camera at ${un(da,2)} scale`)},{signal:i}),ln?.addEventListener(`click`,()=>{z!==`build`&&hs(`build`),$.getSelectionMode()!==`body`&&$.setSelectionMode(`body`),Z(Wo(!ha)?`Box Marquee Select ON — drag rectangle in 3D viewport (Shift adds, Ctrl toggles)`:`Box Marquee Select OFF (Shift/Ctrl+Drag still draws marquee anytime)`)},{signal:i}),Cn.addEventListener(`click`,()=>{if(cs(),G<0||K<0||K===G||K>=H.parts.length){Z(`Select a second part after a reference part to snap flush.`);return}let e=H.parts[K],t=H.parts[G],n=e.pos[0]+e.scale[0]+t.scale[0];t.pos=[Math.max(-P,Math.min(P,Math.abs(n)>=.001&&Math.abs(n)<1e4?Number(n.toFixed(3)):n)),e.pos[1],e.pos[2]],Ho({restartIfSim:!0,refreshInspector:!0}),Z(`Snapped "${t.name}" flush against "${e.name}" (+X)`)},{signal:i}),kn.addEventListener(`click`,()=>{cs();let e=[...q].filter(e=>e>=0&&e<H.parts.length);if(e.length<2){Z(`Multi-select at least 2 parts (Box drag, Shift+Click, or Ctrl+Click) to weld into one rigid body.`);return}let t=`w${ca++}-${Date.now().toString(36).slice(-3)}`,n=N(e.map(e=>({...H.parts[e],weldGroupId:t})));if(n.groups.length>1){Z(`Cannot weld: ${n.groups.length} disconnected pieces do not physically touch (move together or add a bracket).`,3600);return}for(let n of e)H.parts[n].weldGroupId=t;Ho({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),Z(`Welded ${e.length} touching primitives into solid group "${t}"`)},{signal:i}),An.addEventListener(`click`,()=>{cs();let e=[...q].filter(e=>e>=0&&e<H.parts.length);if(!e.length&&G>=0&&e.push(G),e.length){if(Ta(H.parts.map((t,n)=>e.includes(n)?{...t,weldGroupId:null}:t))>96){Z(`Cannot unweld: exceeds 96 rigid body limit.`);return}for(let t of e)H.parts[t].weldGroupId=null;Ho({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),Z(`Unwelded selected primitive(s)`)}},{signal:i});function Js(){cs();let e=[...q].filter(e=>e>=0&&e<H.parts.length).sort((e,t)=>e-t);if(e.length===0&&G>=0&&G<H.parts.length&&e.push(G),e.length===0)return;if(H.parts.length+e.length>384){Z(`Reached maximum of 384 primitives.`);return}let t=z===`simulate`;hs(`build`),$.pushUndoSnapshot?.(`Duplicate ${e.length} part(s)`);let n=1/0,r=-1/0;for(let t of e){let e=H.parts[t];n=Math.min(n,e.pos[0]-e.scale[0]),r=Math.max(r,e.pos[0]+e.scale[0])}let i=Math.max(vn,r-n),a=i+Math.max(.04*da,i*.15),o=new Map,s=`dup${ca++}`,c=[];for(let t of e){let n=H.parts[t],r=null;n.weldGroupId&&e.length>1?(o.has(n.weldGroupId)||o.set(n.weldGroupId,`${s}-${n.weldGroupId}`.slice(0,48)),r=o.get(n.weldGroupId)):n.weldGroupId&&(r=n.weldGroupId);let i=ca++;c.push(Je({...n,customMesh:n.customMesh?vt(n.customMesh):null,id:`part-${i}-${Date.now().toString(36).slice(-4)}`,name:`${n.name} Copy`,weldGroupId:r,pos:[Math.max(-P,Math.min(P,n.pos[0]+a)),n.pos[1],n.pos[2]]},H.parts.length+c.length))}if(Ta([...H.parts,...c])>96){Z(`Reached maximum of 96 rigid bodies.`);return}let l=H.parts.length;H.parts.push(...c),K=G,q.clear();for(let e=0;e<c.length;e+=1)q.add(l+e);G=H.parts.length-1,pa=l,Ho({refreshList:!0,refreshInspector:!0}),Uo(),Z(t?`Switched to Build CAD — duplicated ${c.length} part${c.length===1?``:`s`}`:`Duplicated ${c.length} part${c.length===1?``:`s`}`)}function Ys(){let e=[...q].filter(e=>e>=0&&e<H.parts.length).sort((e,t)=>t-e);if(e.length===0&&G>=0&&G<H.parts.length&&e.push(G),e.length===0)return;let t=e.length,n=t===1?H.parts[e[0]].name:`${t} parts`,r=z===`simulate`;la=!1,hs(`build`),$.pushUndoSnapshot?.(`Delete ${n}`);for(let t of e)H.parts.splice(t,1);let i=e[e.length-1];G=Math.min(i,H.parts.length-1),K=G>0?G-1:-1,pa=G,q.clear(),G>=0&&q.add(G),Ho({refreshList:!0,refreshInspector:!0}),Uo(),Z(r?`Switched to Build CAD — deleted ${n}`:`Deleted ${n}`)}jn.addEventListener(`click`,Js,{signal:i}),Mn.addEventListener(`click`,Ys,{signal:i});function Xs({material:e=null,isotope:t=void 0,polytopeId:n=void 0}={}){let r=e||L?.value||`C`,i=t===void 0?j(r,qe?.value||null):j(r,t),a=ae(n===void 0?et?.value:n)||le(r),o=_s(a,Qe(a,{radiusM:Math.max(vn,Math.min(Xe,.16*da))}),{material:r,isotope:i,polytopeId:a,alreadyScaled:!0});return o>=0&&($?.onPartSelectionChanged?.(),Xa()),o}let Zs=`add`,Qs=ue({mode:`modal`,title:`ULG Periodic Table, Compounds & Material Polytope Selector`,allowSpawnPolytopeAction:!0,onSelect:e=>{if(!e||!e.material)return;Oi(L,{includeAuto:!0}),Oi(Jn,{includeAuto:!1});let t=(e,t)=>{e&&!Array.from(e.options).some(e=>e.value===t)&&e.appendChild(Sa(`option`,{value:t},t))};if(e.action===`spawn-polytope`){t(L,e.material),L&&(L.value=e.material),Ai(qe,e.material,e.isotope||null),ki(et,e.material,e.polytopeId||e.effectivePolytopeId||null),Xs({material:e.material,isotope:e.isotope||null,polytopeId:e.polytopeId||e.effectivePolytopeId||null});return}Zs===`inspector`&&G>=0&&G<H.parts.length?(t(Jn,e.material),Jn&&(Jn.value=e.material),Ai(Yn,e.material,e.isotope||null),ki(Xn,e.material,e.polytopeId||null),ss(Jn),e.polytopeId&&ss(Xn),Z(`Assigned ${e.resolvedMaterial?.name||e.material}`)):(t(L,e.material),L&&(L.value=e.material),Ai(qe,e.material,e.isotope||null),ki(et,e.material,e.polytopeId||null),Z(`Selected ${e.resolvedMaterial?.name||e.material} for new primitives`))}});function $s(e=`add`,t={}){Zs=e===`inspector`?`inspector`:`add`;let n=Zs===`inspector`&&G>=0?H.parts[G]:null,r=n?{material:n.material,isotope:n.isotope||null,polytopeId:n.polytopeId||null}:{material:L?.value||`C`,isotope:qe?.value||null,polytopeId:et?.value||null};return Qs.open(r,t),Qs}let ec=ce(()=>{if(Oi(L,{includeAuto:!0}),Oi(Jn,{includeAuto:!1}),G>=0&&G<H.parts.length){let e=H.parts[G];Jn&&Array.from(Jn.options).some(t=>t.value===e.material)&&(Jn.value=e.material)}});rt?.addEventListener(`click`,()=>$s(`add`),{signal:i}),Zn?.addEventListener(`click`,()=>$s(`inspector`),{signal:i}),ct?.addEventListener(`click`,()=>Xs(),{signal:i}),Qn?.addEventListener(`click`,()=>{if(cs(),G<0||G>=H.parts.length)return;let e=H.parts[G],t=ae(Xn?.value||e.polytopeId)||le(e.material),n=Qe(t,{radiusM:Math.max(vn,Math.max(e.scale[0],e.scale[1],e.scale[2]))});H.parts[G]=Je({...e,shape:`CustomMesh`,customMesh:n,polytopeId:t},G),Ho({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$?.onPartSelectionChanged?.(),Z(`Applied Ice9 crystal habit mesh (${t}) to ${e.name}`)},{signal:i}),L?.addEventListener(`change`,()=>{Ai(qe,L.value,qe?.value||null),ki(et,L.value,et?.value||null)},{signal:i});let tc=[Kn,qn,Jn,Yn,Xn,er,tr,nr,rr,ir,ar,or,sr,cr,lr,ur,dr,fr,pr,mr,hr,gr,_r,vr,yr,br].filter(Boolean);for(let e of tc)e.addEventListener(`input`,()=>{la=!0},{signal:i}),e.addEventListener(`change`,()=>ss(e),{signal:i});Mr?.addEventListener(`click`,()=>Fo(`inspector`),{signal:i}),Nr?.addEventListener(`click`,()=>Fo(`laws`),{signal:i}),Pr?.addEventListener(`click`,()=>Fo(`em`),{signal:i}),Lr?.addEventListener(`click`,()=>Fo(`scale-lab`),{signal:i}),ui?.addEventListener(`click`,()=>{Fo(`em`),window.innerWidth<=900&&setMobileDrawer(`right`)},{signal:i});function nc({floorEnabled:e,gravityEnabled:t}={}){cs(),typeof e==`boolean`&&(H.floorEnabled=e),typeof t==`boolean`&&(H.gravityEnabled=t);let n=Ie(H);return Oo(),U=we(H),z===`simulate`&&W&&typeof W.setEnvironment==`function`&&W.setEnvironment({floorEnabled:n.floorEnabled,gravityEnabled:n.gravityEnabled,gravityY:n.gravityY}),Vo(z===`simulate`&&W?W.getTelemetry():null,{force:!0}),{environment:n.id,floorEnabled:n.floorEnabled,gravityEnabled:n.gravityEnabled,gravityY:n.gravityY}}Or.addEventListener(`change`,()=>{cs(),H.environment=Or.value,delete H.floorEnabled,delete H.gravityEnabled,Oo(),Ho({restartIfSim:!0,refreshInspector:!1})},{signal:i}),Ar?.addEventListener(`change`,()=>{nc({floorEnabled:!!Ar.checked})},{signal:i}),jr?.addEventListener(`change`,()=>{nc({gravityEnabled:!!jr.checked})},{signal:i}),kr.addEventListener(`change`,()=>{na=Math.max(0,Math.min(4,Math.trunc(Number(kr.value)||0)))},{signal:i});for(let e of document.querySelectorAll(`[data-tool]`))e.addEventListener(`click`,()=>{eo(),ta=e.getAttribute(`data-tool`)||`orbit`;for(let t of document.querySelectorAll(`[data-tool]`)){let n=t===e;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}Qa()},{signal:i});Pn.addEventListener(`click`,async()=>{cs();let e=Nn.value.trim()||H.name||`Saved Assembly`,t=e.toLowerCase(),n=ga.find(e=>String(e.name||``).trim().toLowerCase()===t),r=n?n.id:`tpl-${e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).slice(0,32)}-${ca++}-${Date.now().toString(36).slice(-4)}`,i={...H,id:r,name:e,...Math.abs(Math.log10(Lt(da)))>.05?{workingScaleM:Lt(da)}:{},...Gi&&Number.isFinite(Wi)&&Wi>0?{simDtSec:Wi}:{}},a=++Ea,{templates:o,persisted:s,localPersisted:c,idbPersisted:l}=await nn(i,void 0,va?null:ga);if(Qi||a!==Ea)return;ga=o,va=s,ls();let u=n?`Updated`:`Saved`,d=!c&&l?` · IndexedDB`:``;Z(s?`${u} template "${e}" (${H.parts.length} parts${d})`:`Saved "${e}" in session only (browser storage unavailable or full)`)},{signal:i}),Ua=ya({device:a,dockMountEl:Jr,scaleStripEl:T,viewportBarEl:te,autoCheckboxEl:E,headerBtnEl:x,getScaleM:()=>da,getCameraTarget:()=>[...X.target],getSelectedPart:()=>G>=0&&G<H.parts.length?H.parts[G]:null,isLightTheme:Ha,onSnapScale:e=>{so(e,{focusCamera:!0,syncUrl:!0})},onFocusDockTab:()=>{Fo(`scale-lab`),window.innerWidth<=900&&setMobileDrawer(`right`)},onStateChange:e=>{Po(e)},showToast:Z,signal:i}),Po(),yo=$i({getFullLawGraph:(e,t)=>Lo(e,t),getAssemblyParts:()=>H.parts,signal:i});let rc=(e={})=>{yo.open({partIdx:e.partIdx===void 0?-1:e.partIdx,focusNodeId:e.focusNodeId||null})};b?.addEventListener(`click`,()=>rc({partIdx:-1}),{signal:i}),li?.addEventListener(`click`,()=>rc({partIdx:-1}),{signal:i}),Xr?.addEventListener(`click`,()=>rc({partIdx:Io()}),{signal:i});function ic(e){if(!(!S||!e))if(S.classList.toggle(`active`,!!e.connected),S.setAttribute(`aria-pressed`,e.connected?`true`:`false`),e.connected){let t=e.workMode===`personal`?`Zone`:`Shared`;S.textContent=`🌐 ${e.peerCount+1}P · ${e.poolWorkerCount}W (${t})`}else S.textContent=`🌐 Multi`}function ac(e,t={}){if(!(!e||typeof e!=`object`||!Array.isArray(e.parts))){bo=!0;try{let n=Re(e),r=we(n),i=z===`simulate`;H=n,U=r,sa+=1,G>=H.parts.length&&(G=H.parts.length-1),q.clear(),G>=0&&q.add(G),wo(),is(),os(),i&&ms(),t.reason&&t.reason!==`sync-response`&&Z(`Synced bench update (${H.parts.length} parts) from peer`)}catch(e){console.warn(`[ulg-workshop-mp-sync]`,e)}finally{bo=!1}}}Q=fa({onRemoteAssemblySync:(e,t)=>ac(e,t),onRemoteSimControl:({mode:e,simPlaying:t,simDtSec:n,reset:r})=>{bo=!0;try{Number.isFinite(Number(n))&&Number(n)>0&&_o(Number(n),{syncUrl:!1,pin:!0}),e===`simulate`&&z!==`simulate`?hs(`simulate`):e===`build`&&z!==`build`&&hs(`build`),r&&W&&!B&&(W.reset(),ds(W.getTelemetry())),typeof t==`boolean`&&z===`simulate`&&fs(t)}finally{bo=!1}},onComputeTaskRequest:async({taskType:e,payload:t})=>{if(Qi||B)throw Error(`Peer WebGPU device unavailable`);return ea(async()=>{if(Qi||B)throw Error(`Peer WebGPU device disposed`);if(e===`eshkol-distill-sample`){let e=await Fr(a,t.strippedAssembly,{axisName:t.axisName||`temperatureK`,xVal:Number(t.xVal)||300,stepsPerSample:Math.max(1,Math.min(12,Math.trunc(Number(t.stepsPerSample)||6))),dtFrame:Number(t.dtFrame)||1/60,probeTag:`pool-${t.probeTag||`s`}`});return e?{simTimeS:e.simTimeS||0,totalKeJ:e.totalKeJ||0,maxSolidTempK:e.maxSolidTempK||300,emPeakBT:e.emPeakBT||0,emPeakJ:e.emPeakJ||0,emLorentzTorqueNm:e.emLorentzTorqueNm||0,fusionPowerW:e.fusionPowerW||0,nucFissionPowerW:e.nucFissionPowerW||0,fvmPeakPressurePa:e.fvmPeakPressurePa||101325,fvmPeakTempK:e.fvmPeakTempK||300}:null}if(e===`sim-bench-step`){let e=Math.max(1,Math.min(20,Math.trunc(Number(t?.steps)||2))),n=gt(Number(t?.dt)||1/60,{allowExtended:!0}),r=Gt(a,Re(t.assembly),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-pooled-sim`}),i=null;try{for(let t=0;t<e;t+=1)i=await r.step(n,{readTelemetry:t===e-1})}finally{r.dispose()}return i?{simTimeS:i.simTimeS||0,stepCount:i.stepCount||e,totalKeJ:i.totalKeJ||0,maxSolidTempK:i.maxSolidTempK||300,emPeakBT:i.emPeakBT||0,emPeakJ:i.emPeakJ||0,fusionPowerW:i.fusionPowerW||0,nucFissionPowerW:i.nucFissionPowerW||0,fvmPeakPressurePa:i.fvmPeakPressurePa||101325,bodies:Array.isArray(i.bodies)?i.bodies.slice(0,64).map(e=>({pos:e.pos,quat:e.quat,tempK:e.tempK})):[]}:null}throw Error(`Unsupported pooled compute taskType: ${e}`)})},onStateChange:e=>{ic(e),vo?.refresh?.(),yo?.refresh?.({force:!1})}});function oc(){let e=Q.getStatus();return!e.connected||!e.computePoolEnabled||e.remotePoolWorkerCount<=0?null:async(e,t)=>{let n=e.map(e=>e.payload),r=await Q.executePooledSweep(n,{taskType:`eshkol-distill-sample`,localExecutor:async e=>t({payload:e})}),i=r.filter(e=>e?.remote).length,a=r.length-i;return{results:r.map(e=>({result:e?.result||null,workerId:e?.workerPeerId||Q.selfId,remote:!!e?.remote})),remoteCount:i,localCount:a}}}async function sc({usePool:e=!0,sampleCount:t=5,stepsPerSample:n=6}={}){if(cs(),Xi||B||Qi||H.parts.length===0)return null;Xi=!0,Fn.disabled=!0;let r=sa,i=Re(H),o=new AbortController;qa=o;let s=e?oc():null;Z(s?`Running PeerCompute pooled GPU sweep (${Q.getStatus().poolWorkerCount} workers) -> Eshkol distillation...`:`Running first-principles GPU sweep -> Eshkol Chebyshev distillation...`,4e3);let c=null;try{await ea(async()=>{if(Qi||B||o.signal.aborted)return;let e=await Ir(a,i,{axisName:`temperatureK`,axisUnit:`K`,range:[300,900],sampleCount:t,stepsPerSample:n,degree:Math.min(4,Math.max(2,t-1)),signal:o.signal,pooledExecutor:s});if(c=e,!Qi&&!B&&sa===r){H.eshkolClosure=e,wo();let t=(e.maxRelError*100).toFixed(2),n=e.peerComputePool?.usedPool?` [Pool ${e.peerComputePool.remoteCount} remote / ${e.peerComputePool.localCount} local]`:``;Z(e.certifiedWithinTolerance===!0?`Distilled Eshkol closure: ${e.observable}(T) · err ${t}%${n}`:`WARN: Eshkol fit UNCERTIFIED (err ${t}% > 25%) — fail-closed to GPU PDEs`)}else !Qi&&!B&&Z(`Assembly changed during distillation — discarded stale closure.`)})}catch(e){!Qi&&!B&&e?.name!==`AbortError`&&Z(`Distillation error: ${e?.message||e}`)}finally{qa===o&&(qa=null),Xi=!1,Fn.disabled=!1}return c}vo=ma({mp:Q,getCurrentAssembly:()=>H,onJoinRoom:async({roomId:e,relayUrl:t})=>{Q.setWorkingScaleM(da);let n=await Q.joinRoom({roomId:e,relayUrl:t,initialAssembly:H});co({}),Z(`Joined PeerCompute room "${n.roomId}" (${n.transportKind})`)},onLeaveRoom:()=>{Q.leaveRoom(),co({}),Z(`Left PeerCompute multiplayer room`)},onSwitchSharedBench:()=>{let e=Q.switchToSharedBench();e?.assembly&&ac(e.assembly,{benchId:e.benchId,reason:`switch-bench`}),co({}),Z(`Switched to Shared Main Collaborative Bench`)},onClaimPersonalBench:()=>{Q.setWorkingScaleM(da);let e=Q.claimPersonalBench(H);co({}),Z(`Claimed Personal Bench Zone at (${e.origin[0].toFixed(1)}, ${e.origin[2].toFixed(1)}) m`)},onSwitchToBench:e=>{let t=Q.switchToBench(e,{currentAssembly:H});if(!t?.ok){Z(`That personal bench is Solo Locked by its owner.`);return}t.bench?.assembly&&ac(t.bench.assembly,{benchId:e,reason:`switch-bench`}),co({}),Z(`Entered bench "${e}"`)},onCopyBenchToLocal:e=>{let t=Q.getBench(e);t?.assembly&&(gs(t.assembly),Z(`Copied assembly from "${e}" to your active bench`))},onWarpToOrigin:(e,t)=>{Array.isArray(e)&&e.length>=3&&(X.target=[e[0],Math.max(.4,e[1]+.4),e[2]],Va(),Oc(),Z(`Camera warped to ${t} (${e[0].toFixed(1)}, ${e[2].toFixed(1)}) m`))},onTogglePersonalCollab:e=>{Q.setPersonalBenchCollab(e),Z(e?`Personal bench unlocked for peer collaboration`:`Personal bench set to Solo Lock`)},onToggleComputePool:e=>{Q.setComputePoolEnabled(e),Z(e?`Local GPU/CPU added to room compute pool`:`Removed local node from room compute pool`)},onDelegateStrongestPeer:()=>{let e=Q.delegateBenchComputeToStrongestPeer();e&&Z(e.isRemote?`Delegated bench compute lease to peer "${e.workerCallsign}"`:`Local node is currently the strongest available GPU worker`)},onDistillEshkolPooled:()=>{sc({usePool:!0})},onCopyInviteUrl:async({roomId:e,relayUrl:t})=>{let n=fn(window.location.href,{presetId:s.some(e=>e.id===H.id)?H.id:null,empty:H.parts.length===0,sim:z===`simulate`,dtSec:Wi,scaleM:da,emSensor:ra,roomId:e,relayUrl:t,benchMode:`shared`});try{navigator.clipboard?.writeText?(await navigator.clipboard.writeText(n),Z(`Copied PeerCompute room invite: ?room=${e}`)):Z(n,4500)}catch{Z(n,4500)}},signal:i}),S?.addEventListener(`click`,()=>vo.toggle(),{signal:i}),Fn.addEventListener(`click`,()=>{sc({usePool:!0})},{signal:i}),Rn.addEventListener(`click`,()=>{cs(),Ja=Rn,Vn.value=Pe(H),Vn.readOnly=!0,Hn?.classList.add(`hidden`),Bn?.classList.remove(`hidden`),Vn.focus(),Vn.select(),Z(`Exported assembly JSON below`)},{signal:i}),zn.addEventListener(`click`,()=>{Ja=zn,Vn.value=``,Vn.readOnly=!1,Hn?.classList.remove(`hidden`),Bn?.classList.remove(`hidden`),Vn.focus(),Z(`Paste JSON into box and click Apply Import`)},{signal:i}),Hn?.addEventListener(`click`,()=>{try{let e=En(Vn.value);gs(e),Ya({restoreFocus:!0}),Z(`Imported "${e.name}" (${e.parts.length} parts)`)}catch(e){Z(`Import failed: ${e?.message||e}`)}},{signal:i}),Un?.addEventListener(`click`,()=>{Ya({restoreFocus:!0})},{signal:i});function cc(e){let n=t.getBoundingClientRect();return{ndcX:(e.clientX-n.left)/Math.max(1,n.width)*2-1,ndcY:1-(e.clientY-n.top)/Math.max(1,n.height)*2,aspect:Math.max(.2,n.width/Math.max(1,n.height))}}function lc(e,t,n,r){if(t===1)return 65;let i=e?.compiled?.bodies||[],a=e?.compiled?.materialBank?.materials||[],o=e?.getTelemetry?.()?.bodies||[],s=e=>{if(!e)return 1200;let t=a[e.primaryMatIdx],n=Math.max(120,Number(t?.heatCapacityJKgK)||450),r=Math.max(.05,Number(e.initMass)||Number(e.mass)||1);return Math.max(50,r*n)},c=n>=0&&i[n]?s(i[n]):i[0]?s(i[0]):1200;if(Array.isArray(r))for(let e of o)Math.hypot(e.pos[0]-r[0],e.pos[1]-r[1],e.pos[2]-r[2])<.45&&i[e.bodyIdx]&&(c=Math.min(c,s(i[e.bodyIdx])));return Math.max(45e3,Math.min(8e7,c*(t===2?480:420)))}let uc=new Map,dc=null,fc=0,pc=0,mc=0,hc=1;function gc(e,t){if(!Number.isFinite(e)||!Number.isFinite(t))return;J&&(Math.abs(e)>.5||Math.abs(t)>.5)&&Zo({silent:!0}),Va();let n=Math.cos(X.pitch),r=Math.sin(X.pitch),i=Math.sin(X.yaw),a=Math.cos(X.yaw),o=a,s=-i,c=-r*i,l=n,u=-r*a,d=X.distance*.0016;X.target[0]+=(-e*o+t*c)*d,X.target[1]=Ia()?Math.max(.05,X.target[1]+t*l*d):X.target[1]+t*l*d,X.target[2]+=(-e*s+t*u)*d,Va()}function _c(e,{trackScale:t=!0}={}){!Number.isFinite(e)||e<=0||(Y=null,Va(),X.distance=sn(X.distance*e,ot,ut),t&&oo({syncUrl:!1}))}_?.addEventListener(`click`,()=>_c(1/1.24),{signal:i}),v?.addEventListener(`click`,()=>_c(1.24),{signal:i}),y?.addEventListener(`click`,()=>no(),{signal:i}),t.addEventListener(`touchstart`,e=>{if(e.touches&&e.touches.length>=2){e.preventDefault(),eo({releaseCapture:!1});let t=e.touches[0],n=e.touches[1];fc=Math.hypot(t.clientX-n.clientX,t.clientY-n.clientY),pc=.5*(t.clientX+n.clientX),mc=.5*(t.clientY+n.clientY)}},{passive:!1,signal:i}),t.addEventListener(`touchmove`,e=>{if(e.touches&&e.touches.length>=2){if(e.preventDefault(),uc.size<2){let t=e.touches[0],n=e.touches[1],r=Math.hypot(t.clientX-n.clientX,t.clientY-n.clientY),i=.5*(t.clientX+n.clientX),a=.5*(t.clientY+n.clientY);fc>4&&r>4&&(_c(Math.max(.72,Math.min(1.38,fc/r))),gc(i-pc,a-mc)),fc=r,pc=i,mc=a}}else (uc.size>0||V)&&e.preventDefault()},{passive:!1,signal:i});let vc=e=>{(!e.touches||e.touches.length<2)&&(fc=0),(!e.touches||e.touches.length===0)&&(uc.clear(),dc=null,V?.pointerType===`touch`&&eo({releaseCapture:!1}))};t.addEventListener(`touchend`,vc,{passive:!0,signal:i}),t.addEventListener(`touchcancel`,vc,{passive:!0,signal:i}),t.addEventListener(`gesturestart`,e=>{e.preventDefault(),hc=Number(e.scale)||1},{passive:!1,signal:i}),t.addEventListener(`gesturechange`,e=>{e.preventDefault();let t=Number(e.scale)||1;uc.size<2&&t>.05&&hc>.05&&_c(Math.max(.72,Math.min(1.38,hc/t))),hc=t},{passive:!1,signal:i}),t.addEventListener(`pointerdown`,e=>{if(e.pointerType===`touch`&&(uc.set(e.pointerId,{x:e.clientX,y:e.clientY}),uc.size>=2)){let e=[...uc.values()];eo({releaseCapture:!1}),dc={lastSpan:Math.max(8,Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)),lastMidX:.5*(e[0].x+e[1].x),lastMidY:.5*(e[0].y+e[1].y)};return}if(V&&V.pointerId!==e.pointerId)return;if(cs(),document.activeElement&&typeof document.activeElement.blur==`function`&&document.activeElement!==document.body&&document.activeElement.blur(),z===`build`&&$.isModalActive()){e.button===0?$.commitModalOp():e.button===2&&$.cancelModalOp();return}if($.hideContextMenu(),e.pointerType!==`touch`)try{t.setPointerCapture(e.pointerId)}catch{}let{ndcX:n,ndcY:r,aspect:i}=cc(e),a=ri(X,i,n,r);if(z===`build`&&e.button===0&&!e.altKey){if($.getSelectionMode()!==`body`&&$.pickSubElement(a,{shiftKey:e.shiftKey})){$.isTweakEnabled()&&G>=0&&H.parts[G]?.customMesh&&($.pushUndoSnapshot(`Tweak`),V={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`tweak`,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY});return}let n=Jo();if(n&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){let{threshold:t,length:r}=Ra(),i=Fi(a,n,t,r);if(i!==null){let t=[...q].filter(e=>e>=0&&e<H.parts.length);t.length===0&&G>=0&&t.push(G),$.pushUndoSnapshot(`${$.getGizmoMode()} gizmo`);let r=Ii(a,n,i),o=t.map(e=>{let t=H.parts[e];return{idx:e,pos:[...t.pos],rotDeg:[...t.rotDeg],quat:Rt(t.rotDeg),scale:[...t.scale],customMesh:t.customMesh?vt(t.customMesh):null}});V={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`gizmo`,gizmoMode:$.getGizmoMode(),axis:i,partIdx:G,startPos:[...n],startRot:G>=0&&H.parts[G]?[...H.parts[G].rotDeg]:[0,0,0],startScale:G>=0&&H.parts[G]?[...H.parts[G].scale]:[.14,.14,.14],groupStarts:o,startX:e.clientX,startProj:r};return}}let r=zi(a,H.parts);if(e.shiftKey||e.ctrlKey||e.metaKey||ha){let n=e.ctrlKey||e.metaKey?`toggle`:e.shiftKey?`add`:`replace`,i=t.getBoundingClientRect();V={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`marquee-or-click`,marqueeMode:n,hitIdx:r,movedPx:0,startX:e.clientX,startY:e.clientY,localStartX:e.clientX-i.left,localStartY:e.clientY-i.top,localCurX:e.clientX-i.left,localCurY:e.clientY-i.top},Qa();return}if(r>=0){let t=q.size>1&&q.has(r);if(!t){let e=r!==G||q.size>1;qo(r,{mode:`replace`}),e&&$.onPartSelectionChanged()}V={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`orbit`,wasRmb:!1,clickedPartIdx:t?r:-1,clearOnClick:!1,movedPx:0,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,startYaw:X.yaw,startPitch:X.pitch,startTarget:[...X.target]};return}}if(z===`simulate`&&W&&ta!==`orbit`&&e.button===0){let t=W.getTelemetry(),n=-1,r=1/0,i=W?.scaleChart?.chartScaleM||1;for(let e of t.bodies||[]){let t=W.compiled.bodies[e.bodyIdx],o=Math.max(.18*i,t?.boundRSi||(t?.boundR||.25)*i),s=[a.origin[0]-e.pos[0],a.origin[1]-e.pos[1],a.origin[2]-e.pos[2]],c=s[0]*a.dir[0]+s[1]*a.dir[1]+s[2]*a.dir[2],l=s[0]*s[0]+s[1]*s[1]+s[2]*s[2]-o*o,u=c*c-l;if(u>=0){let t=-c-Math.sqrt(u);t>.05*i&&t<r&&(r=t,n=e.bodyIdx)}}let o=Number.isFinite(r)?r:X.distance,s=[a.origin[0]+a.dir[0]*o,Ia()?Math.max(.05,a.origin[1]+a.dir[1]*o):a.origin[1]+a.dir[1]*o,a.origin[2]+a.dir[2]*o];if(n<0&&Array.isArray(t.bodies)&&t.bodies.length>0){let e=.72*i;for(let r of t.bodies){let t=Math.hypot(r.pos[0]-s[0],r.pos[1]-s[1],r.pos[2]-s[2]);t<e&&(e=t,n=r.bodyIdx)}}let c=ta===`grab`?1:ta===`heat`?2:3,l=lc(W,c,n,s);W.setInteraction({mode:c,bodyIdx:n,pos:s,strength:l,radius:.42*i}),V={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:`interact`,bodyIdx:n,distT:o,toolCode:c,strength:l,pos:s},Qa();return}let o=e.button===2||e.button===1||e.altKey||z===`simulate`&&e.shiftKey,s=!!(!o&&e.button===0&&z===`simulate`&&W&&ta===`orbit`);V={pointerId:e.pointerId,pointerType:e.pointerType||`mouse`,kind:o?`pan`:`orbit`,wasRmb:e.button===2,clearOnClick:!o&&e.button===0&&z===`build`&&$.getSelectionMode()===`body`,simClickNdc:s?{ndcX:n,ndcY:r,aspect:i}:null,clickedPartIdx:-1,movedPx:0,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,startYaw:X.yaw,startPitch:X.pitch,startTarget:[...X.target]},Qa()},{signal:i}),t.addEventListener(`dblclick`,e=>{if(z!==`simulate`||!W||ta!==`orbit`)return;let{ndcX:n,ndcY:r,aspect:i}=cc(e),a=ri(X,i,n,r),o=t.getBoundingClientRect().height||720,s=Hi(a,{compiled:W.compiled||U,telemetry:W.getTelemetry?.(),parts:H.parts,viewportH:o,minPickPx:22});s&&Qo(s,{frame:!0,toast:!0})},{signal:i}),t.addEventListener(`pointermove`,e=>{if(e.pointerType===`touch`&&uc.has(e.pointerId)&&(uc.set(e.pointerId,{x:e.clientX,y:e.clientY}),uc.size>=2)){let e=[...uc.values()],t=Math.max(8,Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)),n=.5*(e[0].x+e[1].x),r=.5*(e[0].y+e[1].y);dc&&dc.lastSpan>4&&(_c(Math.max(.72,Math.min(1.38,dc.lastSpan/t))),gc(n-dc.lastMidX,r-dc.lastMidY)),dc={lastSpan:t,lastMidX:n,lastMidY:r};return}if(z===`build`&&$.isModalActive()){$.handleModalPointerMove(e.clientX,e.clientY);return}if(!V){let t=z===`build`&&$.getSelectionMode()===`body`?Jo():null;if(t){let{ndcX:n,ndcY:r,aspect:i}=cc(e),a=ri(X,i,n,r);$.updateHoverSubElement(a);let{threshold:o,length:s}=Ra(),c=Fi(a,t,o,s),l=c===null?-1:c;l!==ua&&(ua=l,Qa())}else ua!==-1&&(ua=-1,Qa());return}if(e.pointerId===V.pointerId){if(V.movedPx=Math.max(V.movedPx||0,Math.hypot(e.clientX-V.startX,e.clientY-V.startY)),V.kind===`marquee-or-click`){let n=t.getBoundingClientRect();if(V.localCurX=Math.max(0,Math.min(n.width,e.clientX-n.left)),V.localCurY=Math.max(0,Math.min(n.height,e.clientY-n.top)),V.movedPx>=5&&dn){let e=Math.min(V.localStartX,V.localCurX),t=Math.min(V.localStartY,V.localCurY),n=Math.max(2,Math.abs(V.localCurX-V.localStartX)),r=Math.max(2,Math.abs(V.localCurY-V.localStartY));if(dn.style.left=`${e}px`,dn.style.top=`${t}px`,dn.style.width=`${n}px`,dn.style.height=`${r}px`,dn.setAttribute(`data-mode`,V.marqueeMode),dn.classList.remove(`hidden`),gn){let i=ts({x0:e,y0:t,x1:e+n,y1:t+r}).length;gn.textContent=`${V.marqueeMode===`add`?`+`:V.marqueeMode===`toggle`?`±`:``}${i} part${i===1?``:`s`}`}}}else if(V.kind===`tweak`){let t=H.parts[G];if(t?.customMesh){let n=.0022*X.distance,r=(e.clientX-V.lastX)*n,i=-(e.clientY-V.lastY)*n;V.lastX=e.clientX,V.lastY=e.clientY;let a=Math.cos(X.yaw),o=Math.sin(X.yaw);t.customMesh=Kt(t.customMesh,{mode:$.getSelectionMode(),selection:$.getSubSelection(),op:`move`,deltaVec:[r*a,i,-r*o],magnet:$.isMagnetEnabled()?{enabled:!0,radius:.22,profile:`bell`}:null}).mesh,Ho({refreshInspector:!1})}}else if(V.kind===`orbit`){let t=Number.isFinite(V.lastX)?V.lastX:V.startX,n=Number.isFinite(V.lastY)?V.lastY:V.startY,r=e.clientX-t,i=e.clientY-n;if(V.lastX=e.clientX,V.lastY=e.clientY,Number.isFinite(r)&&Number.isFinite(i)){Va();let e=V.pointerType===`touch`?.0068*1.25:.0068,t=Ia()?.06:-1.48;X.yaw-=r*e,X.pitch=Math.max(t,Math.min(1.48,X.pitch+i*e)),Va()}}else if(V.kind===`pan`){let t=Number.isFinite(V.lastX)?V.lastX:V.startX,n=Number.isFinite(V.lastY)?V.lastY:V.startY,r=e.clientX-t,i=e.clientY-n;V.lastX=e.clientX,V.lastY=e.clientY,gc(r,i)}else if(V.kind===`gizmo`){let{ndcX:t,ndcY:n,aspect:r}=cc(e),i=Ii(ri(X,r,t,n),V.startPos,V.axis)-V.startProj,a=Array.isArray(V.groupStarts)&&V.groupStarts.length>0?V.groupStarts:[{idx:V.partIdx,pos:V.startPos,rotDeg:V.startRot,quat:Rt(V.startRot),scale:V.startScale,customMesh:null}],o=V.startPos,s=La(),c=e=>Ia()?Number(e.toFixed(3)):e,l=V.axis===0?[1,0,0]:V.axis===1?[0,1,0]:[0,0,1];if(V.gizmoMode===`rotate`){let t=(e.clientX-V.startX)*.85;pt.checked&&(t=Math.round(t/5)*5);let n=t*Math.PI/180*.5,r=[l[0]*Math.sin(n),l[1]*Math.sin(n),l[2]*Math.sin(n),Math.cos(n)];for(let e of a){let n=H.parts[e.idx];if(n)if(a.length===1)n.rotDeg[V.axis]=Math.max(-360,Math.min(360,Number((e.rotDeg[V.axis]+t).toFixed(1))));else{let t=R(r,[e.pos[0]-o[0],e.pos[1]-o[1],e.pos[2]-o[2]]);n.pos=[Math.max(-P,Math.min(P,c(o[0]+t[0]))),Math.max(-P,Math.min(P,c(o[1]+t[1]))),Math.max(-P,Math.min(P,c(o[2]+t[2])))],n.rotDeg=F(tt(I(r,e.quat)))}}}else if(V.gizmoMode===`scale`){let e=Math.max(vn,X.distance*.25),t=Math.max(.15,Math.min(4,1+i/e*1.1));for(let e of a){let n=H.parts[e.idx];if(n){if(n.shape===`CustomMesh`&&e.customMesh){let r=V.axis===0?`x`:V.axis===1?`y`:`z`;n.customMesh=Kt(vt(e.customMesh),{mode:`body`,selection:[0],op:`scale`,axis:r,amount:t-1}).mesh}else n.scale[V.axis]=Math.max(vn,Math.min(Xe,c(e.scale[V.axis]*t)));a.length>1&&(n.pos[V.axis]=Math.max(-P,Math.min(P,c(o[V.axis]+(e.pos[V.axis]-o[V.axis])*t))))}}}else{pt.checked&&s>0&&(i=Math.round(i/s)*s);for(let e of a){let t=H.parts[e.idx];if(!t)continue;let n=e.pos[V.axis]+i;t.pos[V.axis]=V.axis===1&&Ia()?Math.max(.02,Math.min(P,c(n))):Math.max(-P,Math.min(P,c(n)))}}Ho({refreshInspector:!0})}else if(V.kind===`interact`&&W){let{ndcX:t,ndcY:n,aspect:r}=cc(e),i=ri(X,r,t,n),a=W?.scaleChart?.chartScaleM||1,o=[i.origin[0]+i.dir[0]*V.distT,Ia()?Math.max(.05,i.origin[1]+i.dir[1]*V.distT):i.origin[1]+i.dir[1]*V.distT,i.origin[2]+i.dir[2]*V.distT];V.pos=o,W.setInteraction({mode:V.toolCode,bodyIdx:V.bodyIdx,pos:o,strength:V.strength,radius:.42*a})}}},{signal:i}),t.addEventListener(`pointerleave`,()=>{!V&&ua!==-1&&(ua=-1,Qa())},{signal:i});let yc=e=>{if(e.pointerType===`touch`&&(uc.delete(e.pointerId),uc.size<2&&(dc=null,uc.size===1))){let[e,t]=uc.entries().next().value;V={pointerId:e,pointerType:`touch`,kind:`orbit`,wasRmb:!1,movedPx:10,startX:t.x,startY:t.y,lastX:t.x,lastY:t.y,startYaw:X.yaw,startPitch:X.pitch,startTarget:[...X.target]};return}if(!V||e.pointerId===V.pointerId){let n=V,r=!!(z===`build`&&n?.wasRmb&&(n.movedPx||0)<5);if(eo(),n?.kind===`marquee-or-click`&&e.type===`pointerup`)(n.movedPx||0)>=5?ns({x0:n.localStartX,y0:n.localStartY,x1:n.localCurX,y1:n.localCurY},n.marqueeMode):n.hitIdx>=0?(qo(n.hitIdx,{mode:n.marqueeMode}),$.onPartSelectionChanged()):n.marqueeMode===`replace`&&(Go(),$.onPartSelectionChanged());else if(n?.kind===`orbit`&&e.type===`pointerup`&&(n.movedPx||0)<5)if(n.simClickNdc&&z===`simulate`&&W&&ta===`orbit`){let e=ri(X,n.simClickNdc.aspect,n.simClickNdc.ndcX,n.simClickNdc.ndcY),r=t.getBoundingClientRect().height||720,i=Hi(e,{compiled:W.compiled||U,telemetry:W.getTelemetry?.(),parts:H.parts,viewportH:r,minPickPx:22});i?Qo(i,{frame:!1,toast:!0}):J&&Zo({silent:!1})}else n.clearOnClick?(Go(),$.onPartSelectionChanged()):Number.isInteger(n.clickedPartIdx)&&n.clickedPartIdx>=0&&q.size>1&&(qo(n.clickedPartIdx,{mode:`replace`}),$.onPartSelectionChanged());r&&$.openContextMenu(e.clientX,e.clientY)}};t.addEventListener(`pointerup`,yc,{signal:i}),t.addEventListener(`pointercancel`,yc,{signal:i}),t.addEventListener(`lostpointercapture`,yc,{signal:i}),window.addEventListener(`blur`,()=>{uc.clear(),dc=null,fc=0,eo()},{signal:i}),t.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:i});let bc=0,xc=0,Sc=0;t.addEventListener(`wheel`,e=>{e.preventDefault();let t=w(e),n=t>0?1:t<0?-1:0,r=performance.now(),i=Math.max(-2.5,Math.min(2.5,t/120)),a=Math.min(1,Math.abs(i));n!==0&&n===bc&&r-Sc<650?xc+=a:(bc=n,xc=a),Sc=r;let o=X.distance>=.05&&X.distance<=500,s=o?1.085:1.11;if(e.shiftKey)s=3.5;else if(o){if(xc>22){let e=Math.min(1,(xc-22)/26);s=1.085+1.265*e*e}}else if(xc>10){let e=Math.min(1,(xc-10)/22);s=1.11+1.34*e*e}_c(s**+i)},{passive:!1,signal:i}),window.addEventListener(`keydown`,e=>{if(e.key===`Escape`){if(V?.kind===`marquee-or-click`){eo();return}if(Bn&&!Bn.classList.contains(`hidden`)&&Bn.contains(document.activeElement)){Ya({restoreFocus:!0});return}if(Xa({restoreFocus:!0}),Ya({restoreFocus:!0}),ha){Wo(!1);return}if(z===`simulate`&&J){Zo({silent:!1});return}z===`build`&&$.getSelectionMode()===`body`&&q.size>0&&(Go(),$.onPartSelectionChanged());return}let t=document.activeElement,n=String(t?.tagName||``).toUpperCase(),r=String(t?.getAttribute?.(`role`)||``).toLowerCase(),i=new Set([`button`,`tab`,`checkbox`,`switch`,`link`,`option`,`menuitem`]),a=!!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||n===`BUTTON`||n===`A`||n===`SUMMARY`||i.has(r)),o=!!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`);if((e.ctrlKey||e.metaKey)&&!e.altKey&&!o&&z===`build`){let t=String(e.key||``).toLowerCase();if(t===`a`&&$.getSelectionMode()===`body`){e.preventDefault(),Ko(H.parts.map((e,t)=>t)),Z(`Selected all ${H.parts.length} parts`,1400);return}if(t===`d`){e.preventDefault(),Js();return}}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!a){if((e.key===`Delete`||e.key===`Backspace`)&&z===`build`&&$.getSelectionMode()===`body`&&q.size>0){e.preventDefault(),Ys();return}if(String(e.key||``).toLowerCase()===`q`&&z===`build`&&$.getSelectionMode()===`body`){e.preventDefault(),Wo(!ha);return}if(e.key===`-`||e.key===`_`){e.preventDefault(),_c(1.18);return}if(e.key===`=`||e.key===`+`){e.preventDefault(),_c(1/1.18);return}if(e.key===`0`||String(e.key||``).toLowerCase()===`f`){e.preventDefault(),no({smooth:!!(z===`simulate`&&J)});return}}if(!(e.code!==`Space`||e.repeat||e.ctrlKey||e.metaKey||e.altKey||a)){if(e.preventDefault(),B){fs(!1),Z(`WebGPU device lost — reload page to simulate.`);return}z===`build`?hs(`simulate`):fs(!Li)}},{signal:i});let Cc=new ResizeObserver(()=>{n(),window.innerWidth>980&&Xa({restoreFocus:!1})});Cc.observe(t),n(),De.value=s.some(e=>e.id===H.id)?H.id:s[0].id,Or.value=H.environment,Oo(),Nn.value=H.name,wo(),is(),os(),ls();let wc=Ea;Me().then(e=>{Qi||wc!==Ea||!Array.isArray(e)||(e.length!==ga.length||e.some((e,t)=>e.id!==ga[t]?.id))&&(ga=e,ls())}),window.addEventListener(`storage`,e=>{Qi||(e.key===`ulg_workshop_emergent_templates_v1`||e.key===null)&&(ga=Oe(),ls())},{signal:i}),Wa=!0;try{no()}finally{Wa=!1}Ua?.refreshForScaleAndPart?.({allowAutoActivate:!1}),ro(s.some(e=>e.id===H.id)?H.id:s[0].id);let Tc=new URLSearchParams(window.location.search),Ec=Tc.get(`slab`),Dc=Tc.get(`lab`);if(Ec&&Ua){let[e,t]=String(Ec).trim().toLowerCase().split(`:`);Ua.activate(e,t||null,{snapScale:!0,syncPart:!0,focusDock:!0})}else if(Dc&&Ua){let e=String(Dc).trim().toLowerCase(),t=e===`elements`||e===`materials`||e===`nuclear`?`materials`:e===`organic`?`organic`:e===`life`||e===`bio`?`life`:null;t&&Ua.activate(t,null,{snapScale:!0,syncPart:!0,focusDock:!0})}ji.mpRoomId&&Q&&(Q.setWorkingScaleM(da),Q.joinRoom({roomId:ji.mpRoomId,relayUrl:ji.mpRelayUrl||``,initialMode:ji.mpBenchMode||`shared`,initialAssembly:H})),ji.autoStartSim&&H.parts.length>0?hs(`simulate`):setTimeout(()=>{if(!Qi&&!B&&!W)try{Mt(a)}catch{}},80);function Oc(e=1/60){if(Qi||B)return;let n=-1;if(z===`build`&&G>=0){if(n=U.subPrims.findIndex(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===G),n<0&&Array.isArray(U.selfGravitatingHydroParts)){let e=U.selfGravitatingHydroParts.findIndex(e=>e.origPartIndex===G);e>=0&&(n=U.subPrims.length+e)}}else z===`simulate`&&J&&Number.isInteger(J.subIdx)&&J.subIdx>=0&&(n=J.subIdx);let r=es(),i=z===`build`&&$.getSelectionMode()===`body`?Jo():null,a=V?.kind===`gizmo`?V.axis:ua,s=z===`simulate`&&V?.kind===`interact`&&Array.isArray(V.pos)?{pos:V.pos,code:V.toolCode}:null;if(z===`simulate`&&W&&J&&V?.kind!==`pan`){let t=Xo(J);if(t){let n=Math.max(.001,Math.min(.1,Number.isFinite(e)?e:1/60)),r=Ie(H).floorEnabled,i=Ui(X.target,t.pos,n,{prevDesiredTarget:J.lastPos,smoothVel:J.smoothVel,timeConstantS:.085,velTimeConstantS:.075,minY:Ia()&&r?.05:null,maxAbsCoord:P});if(X.target=i.target,J.lastPos=[...t.pos],J.smoothVel=i.smoothVel,J.boundRSi=t.boundRSi,Y!==null&&Number.isFinite(Y)){let e=1-Math.exp(-n/.11),t=Math.log(Math.max(ut,X.distance)),r=Math.log(Math.max(ut,Y));X.distance=sn(Math.exp(t+(r-t)*e),ot,ut),Math.abs(r-t)<.008&&(X.distance=Y,Y=null),oo({syncUrl:!1})}Va()}}else if(z===`simulate`&&!V&&W){let e=W.getTelemetry?.();if(!U?.bodies?.some(e=>e.isStatic||e.mass<=0)&&e?.bodies?.length>0){let t=0,n=0,r=0;for(let i=0;i<e.bodies.length;i+=1){let a=e.bodies[i],o=U.bodies[i],s=o&&!o.isStatic&&o.mass||0;s>0&&a.intactFrac>=.05&&(t+=s,n+=a.pos[0]*s,r+=a.pos[2]*s)}t>0&&(n/=t,r/=t,X.target[0]+=(n-X.target[0])*.14,X.target[2]+=(r-X.target[2])*.14)}}let c=z===`build`?$.buildOverlayGeometry():null,l=Q?Q.buildPeer3dOverlayGeometry(H):null,u=c;if(l&&l.length>0){let e=c?.lines,t=l;e&&e.length>0&&(t=new Float32Array(e.length+l.length),t.set(e,0),t.set(l,e.length)),u={lines:t,tris:c?.tris||null}}if(Is.isStereoPreview){let e=Math.max(2,t.width||800),c=Math.max(2,t.height||600),l=Math.floor(e/2),d=Math.max(.4,X.distance),f=Math.cos(X.pitch),p=Math.sin(X.pitch),m=Math.cos(X.yaw),h=Math.sin(X.yaw),g=[X.target[0]+d*f*h,X.target[1]+d*p,X.target[2]+d*f*m],_=Math.hypot(X.target[0]-g[0],X.target[1]-g[1],X.target[2]-g[2])||1,v=[(X.target[0]-g[0])/_,(X.target[1]-g[1])/_,(X.target[2]-g[2])/_],y=v[1]*0-v[2]*1,b=v[0]*1-v[1]*0,x=Math.hypot(y,b)||1,S=[y/x,0,b/x],C=pn({eye:g,right:S,up:[S[1]*v[2]-S[2]*v[1],S[2]*v[0]-S[0]*v[2],S[0]*v[1]-S[1]*v[0]],forward:v,fovYRad:.78,aspect:Math.max(.25,l/c),ipdM:.064,near:.05,far:160,reversedZ:!1}),w=t.getContext(`webgpu`).getCurrentTexture().createView();for(let t=0;t<2;t+=1)o.render({camera:X,compiled:U,session:z===`simulate`?W:null,selectedSubIdx:n,selectedSubIndices:r,gizmoPos:i,gizmoHoverAxis:a,toolIndicator:s,overlayMode:na,emSensor:ra,emFieldLines:oa,lightTheme:Ha(),wingsOverlay:u,inVolumeScene:Ua?.getRenderScene?.()||null,xrEyeView:{colorView:w,targetWidth:e,targetHeight:c,viewport:{x:t*l,y:0,width:l,height:c},preserve:t>0,eye:C[t].eye,vp:C[t].vp,invVp:C[t].invVp}});return}let d=z===`simulate`&&W&&J&&Array.isArray(J.lastPos)?{pos:J.lastPos,radiusSi:J.boundRSi}:null;o.render({camera:X,compiled:U,session:z===`simulate`?W:null,selectedSubIdx:n,selectedSubIndices:r,gizmoPos:i,gizmoHoverAxis:a,toolIndicator:s,trackedOverlay:d,overlayMode:na,emSensor:ra,emFieldLines:oa,lightTheme:Ha(),wingsOverlay:u,inVolumeScene:Ua?.getRenderScene?.()||null})}let kc=0;function Ac(e){if(Qi||B){kc=0;return}if(kc=requestAnimationFrame(Ac),Is.isNativeXr)return;let t=Math.max(1,e-Oa);if(Oa=e,ka=ka*.92+1e3/t*.08,Oc(t*.001),Ua?.isActive?.()&&!B&&Ua.stepFrame(t*.001),z===`simulate`&&W&&Li&&!qi&&!Xi&&!B){Aa=(Aa+1)%6;let t=W.getTelemetry?.(),n=!!(J||W.compiled?.activePhysics?.neutronics||W.compiled?.activePhysics?.selfGravitatingHydro||W.compiled?.activePhysics?.icfRadiationHydro||t&&(t.fvmPeakPressurePa>15e4||t.fvmMaxWaveSpeedMS>750||t.nucFissionPowerW>1e6))||Aa===0,r=Aa===0,i=W,o=Wi;ea(async()=>{if(Qi||B||Xi||W!==i)return;let s=await i.step(o,{readTelemetry:n});!n&&!Qi&&!B&&await a.queue.onSubmittedWorkDone(),!Qi&&!B&&W===i&&n&&(r||s?.gridExpansionCount!==t?.gridExpansionCount)&&(ds(s),Q&&Q.getStatus().connected&&e-So>=180&&(So=e,Q.publishBenchLiveState({stepIndex:s?.stepCount||0,simTimeS:s?.simTimeS||0,bodyPoses:Array.isArray(s?.bodies)?s.bodies.slice(0,48).map(e=>({pos:e.pos,quat:e.quat})):[],telemetrySummary:{totalKeJ:s?.totalKeJ||0,maxSolidTempK:s?.maxSolidTempK||300,emPeakBT:s?.emPeakBT||0,fusionPowerW:s?.fusionPowerW||0,nucFissionPowerW:s?.nucFissionPowerW||0}})))}).catch(e=>{console.error(`[ulg-workshop-step-error]`,e)})}if(Q&&Q.getStatus().connected&&e-xo>=350){xo=e;let t=[...q].filter(e=>e>=0&&e<H.parts.length).map(e=>H.parts[e]?.id).filter(Boolean),n=G>=0&&G<H.parts.length?H.parts[G]:null,r=Q.getActiveBench()?.origin||[0,0,0];Q.publishPresence({selectedPartIds:t,selectedIdx:G,cursorWorld:n?[r[0]+n.pos[0],r[1]+n.pos[1],r[2]+n.pos[2]]:[...X.target],cameraTarget:[...X.target],mode:z,simPlaying:Li})}let n=Math.abs(Wi-.016666666666666666)>25e-5?` · dt=${hn(Wi)}`:``,r=W?.scaleChart&&!W.scaleChart.isIdentityChart||W?.selfGravitatingHydro||W?.icfHydro||Wi>.025||Wi<1e-4?xt(W?.simTimeS||0):`${(W?.simTimeS||0).toFixed(Wi<.002?3:2)}s`;di.textContent=z===`simulate`&&W?`${ka.toFixed(0)} FPS · t=${r}${n}`:`${ka.toFixed(0)} FPS · CAD${n}`}kc=requestAnimationFrame(Ac);function jc(){if(!Qi){Qi=!0,cancelAnimationFrame(kc),Cc.disconnect(),Ka.disconnect(),qa?.abort(),qa=null,r.abort(),Da&&clearTimeout(Da),Ki&&clearTimeout(Ki),ja?.dispose?.(),ja=null,ia?.dispose?.(),ia=null,Ma=null,Ti&&(Ti.textContent=`Default canonical laws active`),ps(),Is.exitXr(),Ua?.dispose?.(),yo?.dispose?.(),vo?.dispose?.(),Q?.dispose?.(),ec(),Qs.destroy(),$.dispose(),bs.dispose(),o.dispose(),e?.dispose?.();try{a.destroy()}catch{}if(window.__ulgWorkshop===Mc)try{delete window.__ulgWorkshop}catch{window.__ulgWorkshop=void 0}}}window.addEventListener(`pagehide`,jc,{once:!0,signal:i});let Mc={getMode:()=>z,isPlaying:()=>Li,isLightTheme:()=>Ha(),getAssembly:()=>Re(H),getCompiled:()=>U,getWingsController:()=>$,getXrBridge:()=>Is,getXrController:()=>Ss,getXrPanel:()=>Cs,getXrRig:()=>({rigOrigin:[...xs.origin],rigYaw:xs.yaw,rigScale:xs.scale}),deployToWorld:()=>bs.deployAssemblyToWorld(H,{editMachineId:vs}),getCompiledEshkolLaw:()=>Ma,getEshkolLawPanel:()=>ja,getTelemetry:()=>W?W.getTelemetry():null,getCamera:()=>({target:[...X.target],distance:X.distance,yaw:X.yaw,pitch:X.pitch}),setCameraDistance:e=>(X.distance=sn(e,ot,ut),(X.distance>48||X.distance<.45)&&oo({syncUrl:!1}),X.distance),getSelectedIndices:()=>[...q].filter(e=>e>=0&&e<H.parts.length).sort((e,t)=>e-t),getPrimarySelectedIdx:()=>G,getTrackedObject:()=>J?{kind:J.kind,partIdx:J.partIdx,bodyIdx:J.bodyIdx,subIdx:J.subIdx,label:J.label,pos:[...J.lastPos||X.target],boundRSi:J.boundRSi}:null,trackPartIndex:$o,frameCamera:(e={})=>no(e),setCamera:({target:e=null,distance:t=null,yaw:n=null,pitch:r=null}={})=>(Array.isArray(e)&&e.length>=3&&e.every(Number.isFinite)&&(X.target=[e[0],e[1],e[2]]),Number.isFinite(t)&&t>0&&(X.distance=t),Number.isFinite(n)&&(X.yaw=n),Number.isFinite(r)&&(X.pitch=r),Va(),oo({syncUrl:!1}),Oc(),{...X,target:[...X.target]}),clearTrackedObject:()=>Zo({silent:!0}),getEntityLawGraph:(e=null)=>Ro(e,z===`simulate`&&W?W.getTelemetry():null),getFullLawGraph:(e=-1)=>Lo(e,z===`simulate`&&W?W.getTelemetry():null),openLawGraphModal:(e={})=>rc(e),closeLawGraphModal:()=>yo?.close?.(),getLawGraphModal:()=>yo,activateScaleLab:(e,t=null,n={})=>Ua?.activate?.(e,t,n)||null,deactivateScaleLab:()=>Ua?.deactivate?.()||null,getScaleLabState:()=>Ua?.getState?.()||null,setScaleLabParam:(e,t)=>Ua?.setParam?.(e,t)||null,stepScaleLabNow:(e=1/60)=>Ua?.stepNow?.(e)||null,getRecommendedLabsForScale:(e=da)=>_a(e,G>=0&&G<H.parts.length?H.parts[G]:null),setAutoScaleLab:e=>Ua?.setAutoByScale?.(e)||!1,getMultiplayer:()=>Q,openMultiplayerModal:()=>vo?.open?.(),closeMultiplayerModal:()=>vo?.close?.(),joinMultiplayerRoom:async({roomId:e,relayUrl:t=``,callsign:n=null,initialMode:r=`shared`}={})=>{if(!Q)return null;Q.setWorkingScaleM(da);let i=await Q.joinRoom({roomId:e,relayUrl:t,callsign:n,initialMode:r,initialAssembly:H});return co({}),i},leaveMultiplayerRoom:()=>{Q?.leaveRoom?.(),co({})},claimPersonalBench:()=>{if(!Q)return null;Q.setWorkingScaleM(da);let e=Q.claimPersonalBench(H);return co({}),e},switchToSharedBench:()=>{let e=Q?.switchToSharedBench?.();return e?.assembly&&ac(e.assembly,{benchId:e.benchId,reason:`switch-bench`}),co({}),e},setComputePoolEnabled:e=>Q?.setComputePoolEnabled?.(e),distillEshkolPooled:(e={})=>sc({usePool:!0,...e}),setRightDockTab:Fo,getRightDockTab:()=>To,getEmSensorState:()=>({...ra}),setEmSensorWindow:Mo,setEmSensorPreset:No,getEmFieldLinesState:()=>({...oa}),setEmFieldLinesState:e=>Ao(e,{syncWidget:!0}),getEnvironmentFlags:()=>{let e=Ie(H),t=z===`simulate`&&W&&typeof W.getEnvironment==`function`?W.getEnvironment():null;return{environment:e.id,floorEnabled:t?t.floorEnabled:e.floorEnabled,gravityEnabled:t?t.gravityEnabled:e.gravityEnabled,gravityY:e.gravityY}},setEnvironmentFlags:nc,openMaterialSelector:$s,getMaterialSelector:()=>Qs,addPolytopePart:Xs,getCustomCompounds:()=>se(),selectPartIndices:Ko,clearSelection:Go,applyMarqueeSelection:ns,setBoxSelectTool:Wo,isBoxSelectToolActive:()=>ha,getScaleState:()=>({workingScaleM:da,dyadicLevel:Pt(da),regime:jt(da),scaleChart:U?.scaleChart||null,scaleAtlas:U?.scaleAtlas||null}),setWorkingScaleM:so,focusCameraOnWorkingScale:to,loadAssembly:gs,getPresetUrl:(e=null,{sim:t=z===`simulate`,dtSec:n=Wi,emSensor:r=ra}={})=>fn(window.location.href,{presetId:e||(s.some(e=>e.id===H.id)?H.id:s[0]?.id),empty:!1,sim:t,dtSec:n,emSensor:r}),getSimDt:()=>Wi,getSimDtBounds:()=>uo,setSimDt:e=>_o(e,{syncUrl:!0,pin:!0}),setMode:hs,clearAssembly:Hs,loadPreset:e=>{let t=s.find(t=>t.id===e);t&&gs(t)},stepOnce:(e=1,t=null)=>{if(Qi||B)return Promise.resolve(null);fs(!1);let n=t==null?Wi:gt(t,{allowExtended:!0});return ea(async()=>{if(Qi||B||(W||hs(`simulate`),fs(!1),Qi||B||!W))return null;let t=W,r=!!(t.compiled?.activePhysics?.neutronics||t.compiled?.activePhysics?.emDynamicCapable),i=null;for(let a=0;a<e&&!(Qi||B||W!==t);a+=1)i=await t.step(n,{readTelemetry:r||a===e-1});return!Qi&&!B&&W===t&&i&&(ds(i),Oc()),i})},capturePng:()=>(Oc(),t.toDataURL(`image/png`)),dispose:jc};return window.__ulgWorkshop=Mc,Mc}Ea().catch(e=>{console.error(`ULG Workshop boot error:`,e);let t=document.getElementById(`toast-msg`);t&&(t.textContent=`WebGPU Error: ${e?.message||e}`,t.classList.remove(`hidden`))});
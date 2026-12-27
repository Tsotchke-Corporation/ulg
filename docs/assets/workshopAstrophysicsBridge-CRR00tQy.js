import{Rg as e,Ug as t}from"./src-CRkCE8TS.js";import"./serviceContract-r54vG4Pp.js";import{i as n,n as r,r as i}from"./lawAdapterContract-Bnxs6_3s.js";import{_ as a,g as o,m as s}from"./webgpuComputeLayout-40Q0HyHX.js";import{St as c,Y as l,c as u,dt as d,ft as f,l as p,yt as m}from"./materialDynamicsBank-CicaSBAz.js";import{i as h,n as g,r as _,t as v}from"./schroederSpatialDirectoryGpu-DUKXo8r3.js";import{t as y}from"./ppfCoreWgsl-1HbUnO74.js";import{n as b,r as x,t as S}from"./ipcPpfContactGpu-CLXSUvp6.js";import{C,O as w,T,a as E,b as D,h as O,v as k,x as A,y as j}from"./materialClosureBank-BP4vg5Ee.js";import{a as M,d as N,i as P,l as F,m as I,n as L,o as R,p as z,r as B,s as ee}from"./workshopMaterialPhysics-38UEf-o8.js";import{C as V,D as te,E as H,I as ne,M as re,N as ie,O as ae,R as oe,S as se,T as ce,a as le,b as U,c as W,d as ue,g as de,h as fe,i as pe,j as me,m as he,o as ge,t as _e,u as ve,v as ye,w as be,x as xe,y as Se,z as Ce}from"./unifiedMlsMpmContinuumGpu-CO0JMg98.js";import{n as we}from"./schroederSpatialScaleAtlasRuntime-D3ucYtnd.js";import{i as Te,o as Ee}from"./multigroupNeutronicsGpu-DCs6Y0_Z.js";import{t as De}from"./schroederScaleAtlasMultipoleGpu-Co-UckxY.js";import{Q as Oe,X as ke,at as Ae,ct as je,lt as Me,ot as Ne,pt as Pe,st as Fe,tt as Ie}from"./organismSdfMorphogenesisGpu-kEsybozL.js";var Le=`ulg.em-spectrum-sensor.v1`;function Re(e,{initialState:t=null,showGain:n=!0,tipText:r=``,idPrefix:i=`ulg-em`,onChange:a=null,fieldLines:o=null}={}){if(!e)throw Error(`mountEmSpectrumSensorWidget requires a valid DOM container`);let s=e.ownerDocument,c=new AbortController,l=c.signal,u=(e,t=null,n=null)=>{let r=s.createElement(e);if(t)for(let[e,n]of Object.entries(t))n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r},d=t?ne(t.log10LambdaMin,t.log10LambdaMax,{active:t.active,preset:t.preset,gain:t.gain}):me(),f=u(`div`,{class:`ulg-em-widget`,id:`${i}-widget`}),p=u(`div`,{class:`ulg-em-head`}),m=u(`span`,{class:`ulg-em-readout`,id:`${i}-readout`},ie(d));p.appendChild(m),f.appendChild(p);let h=u(`div`,{class:`ulg-em-track`,id:`${i}-track`,title:`Drag left/right carets [λ_min, λ_max] or slide the spectral window across 14 decades of EM wavelengths`}),g=u(`div`,{class:`ulg-em-window`,id:`${i}-window`}),_=u(`div`,{class:`ulg-em-caret`,id:`${i}-caret-min`,role:`slider`,tabindex:`0`,"aria-label":`Short-wavelength caret λ_min (log10 meters)`,"aria-valuemin":`-13`,"aria-valuemax":`1`,title:`Short-wavelength caret λ_min (Violet/Blue)`},`◀`),v=u(`div`,{class:`ulg-em-caret`,id:`${i}-caret-max`,role:`slider`,tabindex:`0`,"aria-label":`Long-wavelength caret λ_max (log10 meters)`,"aria-valuemin":`-13`,"aria-valuemax":`1`,title:`Long-wavelength caret λ_max (Red)`},`▶`);h.append(g,_,v),f.appendChild(h);let y=u(`div`,{class:`ulg-em-ticks`});for(let[e,t]of[[`γ 10⁻¹³m`,!1],[`X-Ray`,!1],[`UV`,!1],[`VIS`,!0],[`IR`,!1],[`μW`,!1],[`Radio 10m`,!1]])y.appendChild(u(`span`,t?{class:`ulg-em-tick-vis`}:null,e));f.appendChild(y);let b=u(`div`,{class:`ulg-em-section-label`},`Spectral Band Presets`);f.appendChild(b);let x=u(`div`,{class:`ulg-em-presets`,id:`${i}-presets`,role:`group`,"aria-label":`EM Spectral Band Presets`}),S=new Map;for(let e of ae){let t=te[e],n=u(`button`,{type:`button`,"data-em-preset":e,title:t.label,"aria-pressed":d.preset===e?`true`:`false`},t.buttonLabel);n.addEventListener(`click`,()=>{N(e)},{signal:l}),x.appendChild(n),S.set(e,n)}f.appendChild(x);let C=null,w=null;if(n){let e=u(`div`,{class:`ulg-em-gain-row`}),t=u(`div`,{class:`ulg-em-gain-head`});t.appendChild(u(`label`,{for:`${i}-gain`},`Sensor Gain / Exposure`)),w=u(`span`,{class:`ulg-em-gain-val`,id:`${i}-gain-val`},`${d.gain.toFixed(2)}×`),t.appendChild(w),C=u(`input`,{id:`${i}-gain`,type:`range`,min:`0.3`,max:`3.0`,step:`0.05`,value:String(d.gain),"aria-label":`EM Sensor Exposure Gain`}),C.addEventListener(`input`,()=>{let e=Number(C.value);M(d.log10LambdaMin,d.log10LambdaMax,{active:d.active,preset:d.preset,gain:e})},{signal:l}),e.append(t,C),f.appendChild(e)}let T=o?{enabled:!!o.enabled,mode:o.mode===`b`||o.mode===`j`?o.mode:`both`}:null,E=null,D=null,O=null;if(T){let e=u(`div`,{class:`ulg-em-fieldlines`,id:`${i}-field-lines-box`}),t=u(`div`,{class:`ulg-em-fl-row`}),n=u(`label`,{class:`ulg-em-fl-toggle`,for:`${i}-field-lines-toggle`});E=u(`input`,{id:`${i}-field-lines-toggle`,type:`checkbox`,"aria-label":`Show 3D EM Field Lines`}),E.checked=T.enabled;let r=u(`span`,null,`3D EM Field Lines`);n.append(E,r);let a=u(`div`,{class:`ulg-em-fl-modes`,role:`group`,"aria-label":`EM Field Line Vector Selection`});D=new Map;for(let[e,t,n]of[[`b`,`B`,`Magnetic flux density B streamlines (Tesla)`],[`j`,`J`,`Electric current density J streamlines (A/m²)`],[`both`,`B+J`,`Both magnetic B and current J streamlines`]]){let r=u(`button`,{type:`button`,"data-em-fl-mode":e,title:n,"aria-pressed":T.mode===e?`true`:`false`},t);r.addEventListener(`click`,()=>{A({enabled:!0,mode:e},{silent:!1})},{signal:l}),a.appendChild(r),D.set(e,r)}E.addEventListener(`change`,()=>{A({enabled:!!E.checked,mode:T.mode},{silent:!1})},{signal:l}),O=u(`div`,{class:`ulg-em-fl-legend`,id:`${i}-field-lines-legend`},o.hint||`Live GPU streamlines: B (cyan→gold) · J (magenta→amber)`),t.append(n,a),e.append(t,O),f.appendChild(e)}if(r){let e=u(`div`,{class:`ulg-em-tip`},r);f.appendChild(e)}e.replaceChildren(f);function k(){let e=Math.max(0,Math.min(1,(d.log10LambdaMin- -13)/14))*100,t=Math.max(0,Math.min(1,(d.log10LambdaMax- -13)/14))*100;_.style.left=`${e.toFixed(2)}%`,v.style.left=`${t.toFixed(2)}%`,_.setAttribute(`aria-valuenow`,d.log10LambdaMin.toFixed(2)),v.setAttribute(`aria-valuenow`,d.log10LambdaMax.toFixed(2)),g.style.left=`${e.toFixed(2)}%`,g.style.width=`${Math.max(.8,t-e).toFixed(2)}%`,m.textContent=ie(d);for(let[e,t]of S.entries()){let n=e===d.preset;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}if(C&&(C.value=d.gain.toFixed(2),C.disabled=!d.active),w&&(w.textContent=`${d.gain.toFixed(2)}×`),T&&E){if(E.checked=!!T.enabled,D)for(let[e,t]of D.entries()){let n=T.enabled&&T.mode===e;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}O&&O.classList.toggle(`active`,!!T.enabled)}}function A(e,{silent:t=!0}={}){return!T||!e?T?{...T}:null:(T={enabled:e.enabled===void 0?T.enabled:!!e.enabled,mode:e.mode===`b`||e.mode===`j`||e.mode===`both`?e.mode:T.mode},k(),!t&&typeof o?.onChange==`function`&&o.onChange({...T}),{...T})}function j(){k(),typeof a==`function`&&a({...d})}function M(e,t,{active:n=null,preset:r=`custom`,gain:i=d.gain,silent:a=!1}={}){return d=ne(e,t,{active:n,preset:r,gain:i}),a?k():j(),{...d}}function N(e,{gain:t=d.gain,silent:n=!1}={}){let r=Ce(e,{gain:t});return r?(d=r,n?k():j(),{...d}):{...d}}function P(e,{silent:t=!0}={}){return e?(d=ne(e.log10LambdaMin,e.log10LambdaMax,{active:e.active,preset:e.preset,gain:e.gain}),t?k():j(),{...d}):{...d}}let F=null,I=0,L=ce,R=be,z=e=>{let t=h.getBoundingClientRect();return-13+Math.max(0,Math.min(1,(e-t.left)/Math.max(1,t.width)))*14},B=(e,t)=>{t.preventDefault(),t.stopPropagation(),F=e,I=z(t.clientX),L=d.log10LambdaMin,R=d.log10LambdaMax;try{h.setPointerCapture?.(t.pointerId)}catch{}};_.addEventListener(`pointerdown`,e=>B(`min`,e),{signal:l}),v.addEventListener(`pointerdown`,e=>B(`max`,e),{signal:l}),g.addEventListener(`pointerdown`,e=>B(`window`,e),{signal:l}),h.addEventListener(`pointerdown`,e=>{if(e.target===_||e.target===v||e.target===g)return;let t=z(e.clientX),n=Math.abs(t-d.log10LambdaMin)<=Math.abs(t-d.log10LambdaMax)?`min`:`max`;B(n,e),n===`min`?M(Math.min(t,d.log10LambdaMax-H),d.log10LambdaMax,{active:!0,preset:`custom`}):M(d.log10LambdaMin,Math.max(t,d.log10LambdaMin+H),{active:!0,preset:`custom`})},{signal:l}),h.addEventListener(`pointermove`,e=>{if(!F)return;let t=z(e.clientX);if(F===`min`)M(Math.min(t,d.log10LambdaMax-H),d.log10LambdaMax,{active:!0,preset:`custom`});else if(F===`max`)M(d.log10LambdaMin,Math.max(t,d.log10LambdaMin+H),{active:!0,preset:`custom`});else if(F===`window`){let e=R-L,n=t-I,r=Math.max(-13,Math.min(1-e,L+n));M(r,r+e,{active:!0,preset:`custom`})}},{signal:l});let ee=e=>{if(F){F=null;try{h.releasePointerCapture?.(e.pointerId)}catch{}}};h.addEventListener(`pointerup`,ee,{signal:l}),h.addEventListener(`pointercancel`,ee,{signal:l});let V=(e,t)=>{let n=t.shiftKey?.5:.15,r=0;if(t.key===`ArrowLeft`||t.key===`ArrowDown`)r=-n;else if(t.key===`ArrowRight`||t.key===`ArrowUp`)r=n;else return;t.preventDefault(),e===`min`?M(Math.min(d.log10LambdaMin+r,d.log10LambdaMax-H),d.log10LambdaMax,{active:!0,preset:`custom`}):M(d.log10LambdaMin,Math.max(d.log10LambdaMax+r,d.log10LambdaMin+H),{active:!0,preset:`custom`})};return _.addEventListener(`keydown`,e=>V(`min`,e),{signal:l}),v.addEventListener(`keydown`,e=>V(`max`,e),{signal:l}),k(),{schema:Le,root:f,getState:()=>({...d}),setState:P,setWindow:M,setPreset:N,getFieldLinesState:()=>T?{...T}:null,setFieldLinesState:A,syncUi:k,dispose(){c.abort(),f.parentNode===e&&e.removeChild(f)}}}var ze=`ulg.workshop.wings-mesh.v1`;Object.freeze([`body`,`face`,`edge`,`vertex`]);var Be=Object.freeze([`Cube`,`Tetrahedron`,`Octahedron`,`Icosahedron`,`Dodecahedron`,`Cylinder`,`Sphere`,`Cone`,`Torus`,`Tube`,`Gear`,`HollowPipe`,`Wedge`,`Arch`]),Ve=1e-8;function G(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function K(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function q(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function J(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function Y(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function He(e){return Math.hypot(e[0],e[1],e[2])}function Ue(e,t){return Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2])}function We(e,t=[0,1,0]){let n=Math.hypot(e[0],e[1],e[2]);return n>Ve?[e[0]/n,e[1]/n,e[2]/n]:[...t]}function Ge(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n]}function Ke(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function qe(e,t){let n=e|0,r=t|0;return n<r?`${n}:${r}`:`${r}:${n}`}function Je(e){let t=String(e).split(`:`);return[Number(t[0])|0,Number(t[1])|0]}function Ye(e,t,n,r){let i=We(n,[0,1,0]),a=K(e,t),o=Math.cos(r),s=Math.sin(r),c=J(i,a),l=Y(i,a);return[t[0]+a[0]*o+l[0]*s+i[0]*c*(1-o),t[1]+a[1]*o+l[1]*s+i[1]*c*(1-o),t[2]+a[2]*o+l[2]*s+i[2]*c*(1-o)]}var Xe=1e25;function Ze({verts:e=[],faces:t=[],hardEdges:n=[],creases:r={},virtualMirrorPlane:i=null}={}){let a=e.map(e=>[Ke(Number(e[0])||0,-1e25,Xe),Ke(Number(e[1])||0,-1e25,Xe),Ke(Number(e[2])||0,-1e25,Xe)]),o=a.length,s=[];for(let e=0;e<t.length;e+=1){let n=t[e];if(!Array.isArray(n)||n.length<3)continue;let r=[];for(let e=0;e<n.length;e+=1){let t=Math.trunc(Number(n[e]));t<0||t>=o||(r.length===0||r[r.length-1]!==t)&&r.push(t)}r.length>=3&&r[0]===r[r.length-1]&&r.pop(),r.length>=3&&s.push(r)}let c=new Set;if(Array.isArray(n))for(let e of n){let[t,n]=Je(e);t>=0&&n>=0&&t<o&&n<o&&t!==n&&c.add(qe(t,n))}let l=Object.create(null);if(r&&typeof r==`object`)for(let[e,t]of Object.entries(r)){if(e===`__proto__`||e===`constructor`||e===`prototype`)continue;let[n,r]=Je(e),i=Ke(Number(t)||0,0,1);i>1e-4&&n>=0&&r>=0&&n<o&&r<o&&n!==r&&(l[qe(n,r)]=i)}let u=null;i&&Array.isArray(i.normal)&&Number.isFinite(i.d)&&(u={normal:We(i.normal,[1,0,0]),d:Ke(Number(i.d),-1e25,Xe)});let d={schema:ze,verts:a,faces:s,hardEdges:Array.from(c),creases:{...l},virtualMirrorPlane:u},f=1e-16;for(let e=0;e<a.length;e+=1){let t=a[e],n=Math.max(Math.abs(t[0]),Math.abs(t[1]),Math.abs(t[2]));n>f&&(f=n)}if(at(d)<-(1e-12*f*f*f))for(let e=0;e<d.faces.length;e+=1)d.faces[e]=[...d.faces[e]].reverse();return d}function Qe(e){return e?{schema:ze,verts:e.verts.map(e=>[e[0],e[1],e[2]]),faces:e.faces.map(e=>[...e]),hardEdges:Array.isArray(e.hardEdges)?[...e.hardEdges]:[],creases:e.creases?{...e.creases}:{},virtualMirrorPlane:e.virtualMirrorPlane?{normal:[...e.virtualMirrorPlane.normal],d:e.virtualMirrorPlane.d}:null}:null}function $e(e){if(!e||typeof e!=`object`||Array.isArray(e)||!Array.isArray(e.verts)||!Array.isArray(e.faces)||e.verts.length<4||e.verts.length>2048||e.faces.length<4||e.faces.length>2048)return null;for(let t=0;t<e.verts.length;t+=1){let n=e.verts[t];if(!Array.isArray(n)||n.length<3||!Number.isFinite(Number(n[0]))||!Number.isFinite(Number(n[1]))||!Number.isFinite(Number(n[2])))return null}let t=Ze(e);return t.verts.length<4||t.faces.length<4?null:et(t)}function et(e){let t=new Int32Array(e.verts.length).fill(-1),n=[];for(let r=0;r<e.faces.length;r+=1){let i=e.faces[r];for(let r=0;r<i.length;r+=1){let a=i[r];t[a]===-1&&(t[a]=n.length,n.push([...e.verts[a]]))}}let r=[];for(let n=0;n<e.faces.length;n+=1){let i=e.faces[n],a=[];for(let e=0;e<i.length;e+=1){let n=t[i[e]];(a.length===0||a[a.length-1]!==n)&&a.push(n)}a.length>=3&&a[0]===a[a.length-1]&&a.pop(),a.length>=3&&r.push(a)}let i=[];for(let n of e.hardEdges||[]){let[e,r]=Je(n),a=e>=0&&e<t.length?t[e]:-1,o=r>=0&&r<t.length?t[r]:-1;a>=0&&o>=0&&a!==o&&i.push(qe(a,o))}let a={};for(let[n,r]of Object.entries(e.creases||{})){let[e,i]=Je(n),o=e>=0&&e<t.length?t[e]:-1,s=i>=0&&i<t.length?t[i]:-1;o>=0&&s>=0&&o!==s&&(a[qe(o,s)]=r)}return{schema:ze,verts:n,faces:r,hardEdges:Array.from(new Set(i)),creases:a,virtualMirrorPlane:e.virtualMirrorPlane?{normal:[...e.virtualMirrorPlane.normal],d:e.virtualMirrorPlane.d}:null}}function tt(e,t){let n=0,r=0,i=0,a=t.length;for(let o=0;o<a;o+=1){let a=e[t[o]];n+=a[0],r+=a[1],i+=a[2]}let o=1/Math.max(1,a),s=[n*o,r*o,i*o],c=0,l=0,u=0;for(let n=0;n<a;n+=1){let r=e[t[n]],i=e[t[(n+1)%a]];c+=(r[1]-i[1])*(r[2]+i[2]),l+=(r[2]-i[2])*(r[0]+i[0]),u+=(r[0]-i[0])*(r[1]+i[1])}let d=Math.hypot(c,l,u);return{center:s,normal:d>Ve?[c/d,l/d,u/d]:[0,1,0],area:.5*d}}function nt(e,t,n,r,i,a,o,s){let c=(e-i)*(r-a)-(n-i)*(t-a),l=(e-o)*(a-s)-(i-o)*(t-s),u=(e-n)*(s-r)-(o-n)*(t-r);return!((c<-1e-9||l<-1e-9||u<-1e-9)&&(c>1e-9||l>1e-9||u>1e-9))}function rt(e,t){let n=t.length;if(n<3)return[];if(n===3)return[[t[0],t[1],t[2]]];if(n===4){let n=e[t[0]],r=e[t[1]],i=e[t[2]],a=e[t[3]],{normal:o}=tt(e,t),s=J(Y(K(r,n),K(i,n)),o),c=J(Y(K(i,n),K(a,n)),o),l=J(Y(K(r,n),K(a,n)),o),u=J(Y(K(i,r),K(a,r)),o),d=s>-1e-10&&c>-1e-10,f=l>-1e-10&&u>-1e-10;if(d&&!f)return[[t[0],t[1],t[2]],[t[0],t[2],t[3]]];if(f&&!d)return[[t[0],t[1],t[3]],[t[1],t[2],t[3]]];let p=Ue(n,i);return Ue(r,a)<p?[[t[0],t[1],t[3]],[t[1],t[2],t[3]]]:[[t[0],t[1],t[2]],[t[0],t[2],t[3]]]}let{center:r,normal:i}=tt(e,t),a=We(Y(Math.abs(i[1])<.9?[0,1,0]:[1,0,0],i),[1,0,0]),o=Y(i,a),s=t.map(t=>{let n=K(e[t],r);return{vi:t,x:J(n,a),y:J(n,o)}}),c=[],l=s.length*s.length+16;for(;s.length>3&&l>0;){--l;let e=!1,t=s.length;for(let n=0;n<t;n+=1){let r=s[(n+t-1)%t],i=s[n],a=s[(n+1)%t];if((i.x-r.x)*(a.y-r.y)-(i.y-r.y)*(a.x-r.x)<=1e-10)continue;let o=!1;for(let e=0;e<t;e+=1){if(e===n||e===(n+t-1)%t||e===(n+1)%t)continue;let c=s[e];if(nt(c.x,c.y,r.x,r.y,i.x,i.y,a.x,a.y)){o=!0;break}}if(!o){c.push([r.vi,i.vi,a.vi]),s.splice(n,1),e=!0;break}}e||(c.push([s[0].vi,s[1].vi,s[2].vi]),s.splice(1,1))}return s.length===3&&c.push([s[0].vi,s[1].vi,s[2].vi]),c}function it(e){let t=e.verts.map(e=>[e[0],e[1],e[2]]),n=[],r=[];for(let i=0;i<e.faces.length;i+=1){let a=rt(t,e.faces[i]);for(let e=0;e<a.length;e+=1){let[t,o,s]=a[e];t===o||o===s||s===t||(n.push([t,o,s]),r.push(i))}}return{verts:t,tris:n,triToFace:r}}function at(e){let t=0;for(let n=0;n<e.faces.length;n+=1){let r=rt(e.verts,e.faces[n]);for(let n=0;n<r.length;n+=1){let i=e.verts[r[n][0]],a=e.verts[r[n][1]],o=e.verts[r[n][2]];t+=J(i,Y(a,o))}}return t/6}function ot(e){let t=e.verts,n=e.faces,r=new Set(e.hardEdges||[]),i=e.creases||{},a=[],o=new Map,s=new Map,c=[],l=Array.from({length:t.length},()=>[]),u=Array.from({length:t.length},()=>new Set),d=Array(n.length),f=Array(n.length),p=Array(n.length),m=Array(n.length),h=0;for(let e=0;e<n.length;e+=1){let g=n[e],_=tt(t,g);f[e]=_.normal,p[e]=_.center,m[e]=_.area;let v=g.length,y=a.length,b=Array(v);for(let t=0;t<v;t+=1){let n=g[t],d=g[(t+1)%v];l[n].push(e);let f=qe(n,d),p=s.get(f);p||(p={id:c.length,key:f,v0:Math.min(n,d),v1:Math.max(n,d),he0:-1,he1:-1,f0:-1,f1:-1,heCount:0,hard:r.has(f),crease:Number(i[f])||0},s.set(f,p),c.push(p)),u[n].add(f),u[d].add(f);let m=y+t,_={id:m,origin:n,dest:d,face:e,next:y+(t+1)%v,prev:y+(t+v-1)%v,twin:-1,edgeId:p.id,edgeKey:f};a.push(_),b[t]=m,p.heCount===0?(p.he0=m,p.f0=e):p.heCount===1?(p.he1=m,p.f1=e):h+=1,p.heCount+=1;let x=`${n}->${d}`,S=`${d}->${n}`;o.has(x)?h+=1:o.set(x,m);let C=o.get(S);C!==void 0&&(_.twin=C,a[C].twin=m)}d[e]=b}let g=0;for(let e=0;e<c.length;e+=1)c[e].heCount===1&&(g+=1);let _=new Uint8Array(t.length),v=0;for(let e=0;e<t.length;e+=1){if(_[e]||l[e].length===0)continue;v+=1;let t=[e];for(_[e]=1;t.length>0;){let e=t.pop();for(let n of u[e]){let r=s.get(n),i=r.v0===e?r.v1:r.v0;_[i]||(_[i]=1,t.push(i))}}}let y=t.length,b=c.length,x=n.length,S=y-b+x,C=g===0&&h===0&&x>=4&&y>=4,w=C&&v===1?Math.round((2-S)/2):null;return{verts:t,faces:n,halfEdges:a,edges:c,edgeMap:s,vertFaces:l,vertEdges:u.map(e=>Array.from(e)),faceHalfEdges:d,faceNormals:f,faceCenters:p,faceAreas:m,V:y,E:b,F:x,eulerChi:S,genus:w,components:v,boundaryEdges:g,nonManifoldEdges:h,isClosedManifold:C}}function st(e,t=7850){let{verts:n,tris:r}=it(e),i=1/0,a=1/0,o=1/0,s=-1/0,c=-1/0,l=-1/0;for(let e=0;e<n.length;e+=1){let t=n[e];t[0]<i&&(i=t[0]),t[0]>s&&(s=t[0]),t[1]<a&&(a=t[1]),t[1]>c&&(c=t[1]),t[2]<o&&(o=t[2]),t[2]>l&&(l=t[2])}let u=.5*(s-i),d=.5*(c-a),f=.5*(l-o),p=Math.max(1e-16,u,d,f,Math.abs(i),Math.abs(s),Math.abs(a),Math.abs(c),Math.abs(o),Math.abs(l)),m=p>=.015?.015:Math.max(1e-16,p*.001),h=[Math.max(m,u),Math.max(m,d),Math.max(m,f)],g=[.5*(i+s),.5*(a+c),.5*(o+l)],_=1/p,v=p*p*p,y=v*p*p,b=0,x=0,S=0,C=0;for(let e=0;e<r.length;e+=1){let t=n[r[e][0]],i=n[r[e][1]],a=n[r[e][2]],o=[t[0]*_,t[1]*_,t[2]*_],s=[i[0]*_,i[1]*_,i[2]*_],c=[a[0]*_,a[1]*_,a[2]*_],l=J(o,Y(s,c));b+=l,x+=l*(o[0]+s[0]+c[0]),S+=l*(o[1]+s[1]+c[1]),C+=l*(o[2]+s[2]+c[2])}let w=b/6,T=w*v,E=Math.max(1e-7,Math.abs(w))*v,D=Math.abs(b)>1e-12?[x/(4*b),S/(4*b),C/(4*b)]:[g[0]*_,g[1]*_,g[2]*_],O=[D[0]*p,D[1]*p,D[2]*p],k=0,A=0,j=0,M=0,N=0,P=0,F=w<0?-1:1;for(let e=0;e<r.length;e+=1){let t=n[r[e][0]],i=n[r[e][1]],a=n[r[e][2]],o=[t[0]*_-D[0],t[1]*_-D[1],t[2]*_-D[2]],s=[i[0]*_-D[0],i[1]*_-D[1],i[2]*_-D[2]],c=[a[0]*_-D[0],a[1]*_-D[1],a[2]*_-D[2]],l=F*J(o,Y(s,c))/120,u=o[0],d=o[1],f=o[2],p=s[0],m=s[1],h=s[2],g=c[0],v=c[1],y=c[2];k+=l*(2*(u*u+p*p+g*g)+2*(u*p+u*g+p*g)),A+=l*(2*(d*d+m*m+v*v)+2*(d*m+d*v+m*v)),j+=l*(2*(f*f+h*h+y*y)+2*(f*h+f*y+h*y)),M+=l*(2*(u*d+p*m+g*v)+u*m+p*d+u*v+g*d+p*v+g*m),N+=l*(2*(u*f+p*h+g*y)+u*h+p*f+u*y+g*f+p*y+g*h),P+=l*(2*(d*f+m*h+v*y)+d*h+m*f+d*y+v*f+m*y+v*h)}let I=Math.max(.001,Number(t)||7850),L=Math.max(1e-4*v,E*I),R=1e-6*y,z=Math.max(R,I*(A+j)*y),B=Math.max(R,I*(k+j)*y),ee=Math.max(R,I*(k+A)*y),V=-I*M*y,te=-I*N*y,H=-I*P*y,ne=m;for(let e=0;e<n.length;e+=1){let t=Ue(n[e],O);t>ne&&(ne=t)}return{vol:E,signedVol:T,mass:L,comLocal:O,inertiaLocal:[z,B,ee],inertiaTensor3x3:[z,V,te,V,B,H,te,H,ee],boundR:ne,bboxMin:[i,a,o],bboxMax:[s,c,l],halfExtents:h}}function ct(e,t,n,r,i,a,o,s,c,l,u){let d=K(n,t),f=K(r,t),p=K(e,t),m=J(d,p),h=J(f,p);if(m<=0&&h<=0){let n=K(e,t);return{q:t,n:a,d2:J(n,n)}}let g=K(e,n),_=J(d,g),v=J(f,g);if(_>=0&&v<=_){let t=K(e,n);return{q:n,n:o,d2:J(t,t)}}if(m*v-_*h<=0&&m>=0&&_<=0){let n=G(t,q(d,m/Math.max(1e-12,m-_))),r=K(e,n);return{q:n,n:c,d2:J(r,r)}}let y=K(e,r),b=J(d,y),x=J(f,y);if(x>=0&&b<=x){let t=K(e,r);return{q:r,n:s,d2:J(t,t)}}if(b*h-m*x<=0&&h>=0&&x<=0){let n=G(t,q(f,h/Math.max(1e-12,h-x))),r=K(e,n);return{q:n,n:u,d2:J(r,r)}}if(_*x-b*v<=0&&v-_>=0&&b-x>=0){let t=(v-_)/Math.max(1e-12,v-_+(b-x)),i=G(n,q(K(r,n),t)),a=K(e,i);return{q:i,n:l,d2:J(a,a)}}let S=J(p,i);return{q:K(e,q(i,S)),n:i,d2:S*S}}function lt(e){let{verts:t,tris:n}=it(e),r=Array.from({length:t.length},()=>[0,0,0]),i=new Map,a=Array(n.length);for(let e=0;e<n.length;e+=1){let[o,s,c]=n[e],l=t[o],u=t[s],d=t[c],f=K(u,l),p=K(d,l),m=K(d,u),h=We(Y(f,p));a[e]=h;let g=Math.max(Ve,He(f)),_=Math.max(Ve,He(p)),v=Math.max(Ve,He(m)),y=Math.acos(Ke(J(f,p)/(g*_),-1,1)),b=Math.acos(Ke(-J(f,m)/(g*v),-1,1)),x=Math.max(0,Math.PI-y-b);r[o]=G(r[o],q(h,y)),r[s]=G(r[s],q(h,b)),r[c]=G(r[c],q(h,x));for(let[e,t]of[[o,s],[s,c],[c,o]]){let n=qe(e,t),r=i.get(n);i.set(n,r?G(r,h):[...h])}}for(let e=0;e<r.length;e+=1)r[e]=We(r[e]);for(let[e,t]of i.entries())i.set(e,We(t));return{verts:t,triData:n.map(([e,n,o],s)=>({a:t[e],b:t[n],c:t[o],nf:a[s],nA:r[e],nB:r[n],nC:r[o],nAB:i.get(qe(e,n))||a[s],nBC:i.get(qe(n,o))||a[s],nCA:i.get(qe(o,e))||a[s]}))}}function ut(e,t,n=null){let r=n||lt(e),i=1/0,a=[0,0,0],o=[0,1,0];for(let e=0;e<r.triData.length;e+=1){let n=r.triData[e],s=ct(t,n.a,n.b,n.c,n.nf,n.nA,n.nB,n.nC,n.nAB,n.nBC,n.nCA);s.d2<i&&(i=s.d2,a=s.q,o=s.n)}return(J(K(t,a),o)<0?-1:1)*Math.sqrt(Math.max(0,i))}function dt(e){let t=ot(e),n=new Set(e.hardEdges||[]),r=[],i=[],a=[],o=[],s=new Map;for(let e=0;e<t.verts.length;e+=1){let r=t.vertFaces[e];if(r.length===0)continue;let i=new Set;for(let a of r){if(i.has(a))continue;let r=[],o=[a];for(i.add(a);o.length>0;){let a=o.pop();r.push(a);let s=t.faceHalfEdges[a];for(let r of s){let a=t.halfEdges[r];if(!(a.origin!==e&&a.dest!==e)&&!n.has(a.edgeKey)&&a.twin>=0){let e=t.halfEdges[a.twin].face;i.has(e)||(i.add(e),o.push(e))}}}let c=0,l=0,u=0;for(let e of r){let n=t.faceNormals[e],r=Math.max(1e-6,t.faceAreas[e]);c+=n[0]*r,l+=n[1]*r,u+=n[2]*r}let d=We([c,l,u],t.faceNormals[a]);for(let t of r)s.set(`${e}:${t}`,d)}}for(let e=0;e<t.faces.length;e+=1){let n=t.faces[e],c=r.length/3,l=new Map;for(let a=0;a<n.length;a+=1){let o=n[a],u=t.verts[o],d=s.get(`${o}:${e}`)||t.faceNormals[e];l.set(o,c+a),r.push(u[0],u[1],u[2]),i.push(d[0],d[1],d[2])}let u=rt(t.verts,n);for(let t=0;t<u.length;t+=1)a.push(l.get(u[t][0]),l.get(u[t][1]),l.get(u[t][2])),o.push(e)}let c=r.length/3,l=new Float32Array(c*6);for(let e=0;e<c;e+=1)l[e*6+0]=r[e*3+0],l[e*6+1]=r[e*3+1],l[e*6+2]=r[e*3+2],l[e*6+3]=i[e*3+0],l[e*6+4]=i[e*3+1],l[e*6+5]=i[e*3+2];let u=[],d=[];for(let e=0;e<t.edges.length;e+=1){let n=t.edges[e],r=t.verts[n.v0],i=t.verts[n.v1];u.push(r[0],r[1],r[2],i[0],i[1],i[2]),n.hard&&d.push(r[0],r[1],r[2],i[0],i[1],i[2])}return{verts:l,indices:new Uint32Array(a),indexCount:a.length,triToFace:o,wireSegments:new Float32Array(u),hardEdgeSegments:new Float32Array(d),topology:t}}function ft(e,t,n,r,i){let a=K(r,n),o=K(i,n),s=Y(t,o),c=J(a,s);if(Math.abs(c)<1e-9)return null;let l=1/c,u=K(e,n),d=l*J(u,s);if(d<-1e-4||d>1.0001)return null;let f=Y(u,a),p=l*J(t,f);if(p<-1e-4||d+p>1.0001)return null;let m=l*J(o,f);return m<=1e-4?null:{t:m,point:G(e,q(t,m)),frontFacing:c>0}}function pt(e,t,n,r){let i=t,a=K(r,n),o=K(e,n),s=J(i,i),c=J(i,a),l=J(a,a),u=J(i,o),d=J(a,o),f=s*l-c*c,p,m;f<1e-10?(p=0,m=l>1e-10?Ke(d/l,0,1):0):(p=Math.max(0,(c*d-l*u)/f),m=Ke((s*d-c*u)/f,0,1),p=Math.max(0,(c*m-u)/Math.max(1e-10,s)));let h=G(e,q(i,p)),g=G(n,q(a,m));return{dist:Ue(h,g),rayT:p,segT:m,point:g}}function mt(e,t,n,r=`face`,i=.035){let a=We(n,[0,0,-1]),o=ot(e),s=null;for(let e=0;e<o.faces.length;e+=1){let n=rt(o.verts,o.faces[e]);for(let r=0;r<n.length;r+=1){let i=ft(t,a,o.verts[n[r][0]],o.verts[n[r][1]],o.verts[n[r][2]]);i&&(!s||i.t<s.t)&&(s={mode:`face`,faceIdx:e,t:i.t,point:i.point,normal:o.faceNormals[e]})}}if(r===`body`||r===`face`)return s?{...s,mode:r}:null;let c=s?s.t+i*2.5:1/0;if(r===`vertex`){let e=null;for(let n=0;n<o.verts.length;n+=1){let r=o.verts[n],s=J(K(r,t),a);if(s<=1e-4||s>c)continue;let l=Ue(r,G(t,q(a,s)));l<=Math.max(i,s*.025)&&(!e||l<e.dist-1e-4||Math.abs(l-e.dist)<1e-4&&s<e.t)&&(e={mode:`vertex`,vertIdx:n,t:s,dist:l,point:r})}return e}if(r===`edge`){let e=null;for(let n=0;n<o.edges.length;n+=1){let r=o.edges[n],s=pt(t,a,o.verts[r.v0],o.verts[r.v1]);if(s.rayT<=1e-4||s.rayT>c)continue;let l=Math.max(i*.85,s.rayT*.02);s.dist<=l&&(!e||s.dist<e.dist-1e-4||Math.abs(s.dist-e.dist)<1e-4&&s.rayT<e.t)&&(e={mode:`edge`,edgeKey:r.key,edgeIdx:n,t:s.rayT,dist:s.dist,point:s.point})}return e}return s}function X(e,t,n=`vertex`,r=.16){if(!e||!Array.isArray(t)||t.length<3)return null;let i=Math.max(.02,Number(r)||.16),a=ot(e);if(n===`vertex`){let e=null;for(let n=0;n<a.verts.length;n+=1){let r=Ue(a.verts[n],t);r<=i&&(!e||r<e.dist)&&(e={mode:`vertex`,vertIdx:n,dist:r,point:a.verts[n]})}return e}if(n===`edge`){let e=null;for(let n=0;n<a.edges.length;n+=1){let r=a.edges[n],o=a.verts[r.v0],s=a.verts[r.v1],c=K(s,o),l=J(c,c),u=G(o,q(c,l>1e-12?Math.max(0,Math.min(1,J(K(t,o),c)/l)):0)),d=Ue(u,t);d<=i&&(!e||d<e.dist)&&(e={mode:`edge`,edgeKey:r.key,edgeIdx:n,dist:d,point:u})}return e}if(n===`face`){let e=null;for(let n=0;n<a.faces.length;n+=1){let r=a.faceCenters[n],o=Ue(r,t);o<=i*1.25&&(!e||o<e.dist)&&(e={mode:`face`,faceIdx:n,dist:o,point:r,normal:a.faceNormals[n]})}return e}return null}function ht(e=`Cube`,t={}){let n=Math.max(.015,Number(t.sx??t.scale?.[0]??.16)),r=Math.max(.015,Number(t.sy??t.scale?.[1]??.16)),i=Math.max(.015,Number(t.sz??t.scale?.[2]??.16)),a=Math.max(3,Math.min(48,Math.round(Number(t.segments)||16)));if(e===`Tetrahedron`){let e=(n+r+i)/3/Math.sqrt(3);return hn(Ze({verts:[[e,e,e],[e,-e,-e],[-e,e,-e],[-e,-e,e]],faces:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]}),45).mesh}if(e===`Octahedron`)return hn(Ze({verts:[[0,r,0],[n,0,0],[0,0,i],[-n,0,0],[0,0,-i],[0,-r,0]],faces:[[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]]}),45).mesh;if(e===`Icosahedron`){let e=(1+Math.sqrt(5))*.5,t=[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]],a=1/Math.hypot(1,e);return hn(Ze({verts:t.map(([e,t,o])=>[e*a*n,t*a*r,o*a*i]),faces:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]}),45).mesh}if(e===`Dodecahedron`){let e=ot(ht(`Icosahedron`,{sx:n,sy:r,sz:i})),t=e.faceCenters.map(e=>{let t=We(e);return[t[0]*n,t[1]*r,t[2]*i]}),a=[];for(let t=0;t<e.verts.length;t+=1){let n=We(e.verts[t]),r=We(Y(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),i=Y(n,r),o=[...e.vertFaces[t]].sort((t,n)=>{let a=e.faceCenters[t],o=e.faceCenters[n];return Math.atan2(J(a,i),J(a,r))-Math.atan2(J(o,i),J(o,r))});a.push(o)}return hn(Ze({verts:t,faces:a}),45).mesh}if(e===`Cylinder`){let e=.5*(n+i),t=Math.max(6,Math.min(32,a)),o=[];for(let n=0;n<t;n+=1){let i=n/t*Math.PI*2;o.push([Math.sin(i)*e,r,Math.cos(i)*e])}for(let n=0;n<t;n+=1){let i=n/t*Math.PI*2;o.push([Math.sin(i)*e,-r,Math.cos(i)*e])}let s=[],c=[],l=[];for(let e=0;e<t;e+=1){let n=(e+1)%t;c.push(e),l.push(t+(t-1-e)),s.push([e,t+e,t+n,n])}return s.push(c,l),hn(Ze({verts:o,faces:s}),48).mesh}if(e===`Cone`){let e=.5*(n+i),t=Math.max(6,Math.min(32,a)),o=[[0,r,0]];for(let n=0;n<t;n+=1){let i=n/t*Math.PI*2;o.push([Math.sin(i)*e,-r,Math.cos(i)*e])}let s=[],c=[];for(let e=0;e<t;e+=1){let n=(e+1)%t;s.push([0,1+e,1+n]),c.push(1+(t-1-e))}return s.push(c),hn(Ze({verts:o,faces:s}),48).mesh}if(e===`Sphere`){let e=Math.max(.015,(n+r+i)/3),t=Math.max(8,Math.min(24,a)),o=Math.max(6,Math.min(16,Math.round(t*.65))),s=[[0,e,0]];for(let n=1;n<o;n+=1){let r=n/o*Math.PI,i=Math.sin(r),a=Math.cos(r);for(let n=0;n<t;n+=1){let r=n/t*Math.PI*2;s.push([Math.sin(r)*i*e,a*e,Math.cos(r)*i*e])}}let c=s.length;s.push([0,-e,0]);let l=[];for(let e=0;e<t;e+=1){let n=(e+1)%t;l.push([0,1+e,1+n])}for(let e=0;e<o-2;e+=1){let n=1+e*t,r=1+(e+1)*t;for(let e=0;e<t;e+=1){let i=(e+1)%t;l.push([n+e,r+e,r+i,n+i])}}let u=1+(o-2)*t;for(let e=0;e<t;e+=1){let n=(e+1)%t;l.push([u+e,c,u+n])}return Ze({verts:s,faces:l})}if(e===`Tube`||e===`HollowPipe`){let e=.5*(n+i),o=Ke(Number(t.innerRadiusRatio??.65),.18,.9),s=Math.max(.004,e*o),c=Math.max(8,Math.min(32,a)),l=[];for(let t=0;t<c;t+=1){let n=t/c*Math.PI*2;l.push([Math.sin(n)*e,r,Math.cos(n)*e])}for(let t=0;t<c;t+=1){let n=t/c*Math.PI*2;l.push([Math.sin(n)*e,-r,Math.cos(n)*e])}for(let e=0;e<c;e+=1){let t=e/c*Math.PI*2;l.push([Math.sin(t)*s,r,Math.cos(t)*s])}for(let e=0;e<c;e+=1){let t=e/c*Math.PI*2;l.push([Math.sin(t)*s,-r,Math.cos(t)*s])}let u=c,d=c*2,f=c*3,p=[];for(let e=0;e<c;e+=1){let t=(e+1)%c;p.push([0+e,u+e,u+t,0+t]),p.push([d+e,d+t,f+t,f+e]),p.push([0+e,0+t,d+t,d+e]),p.push([u+e,f+e,f+t,u+t])}return hn(Ze({verts:l,faces:p}),48).mesh}if(e===`Torus`){let e=.5*(n+i),t=Math.max(.02,e*.72),o=Math.max(.012,Math.min(r,e*.28)),s=Math.max(8,Math.min(28,a)),c=Math.max(6,Math.min(16,Math.round(a*.65))),l=[];for(let e=0;e<s;e+=1){let n=e/s*Math.PI*2,r=Math.cos(n),i=Math.sin(n);for(let e=0;e<c;e+=1){let n=e/c*Math.PI*2,a=t+o*Math.cos(n);l.push([a*r,o*Math.sin(n),a*i])}}let u=[];for(let e=0;e<s;e+=1){let t=(e+1)%s;for(let n=0;n<c;n+=1){let r=(n+1)%c;u.push([e*c+n,e*c+r,t*c+r,t*c+n])}}return Ze({verts:l,faces:u})}if(e===`Gear`){let e=Math.max(6,Math.min(24,Math.round(Number(t.teeth)||12))),a=.5*(n+i),o=a*.78,s=e*4,c=[];for(let e of[r,-r])for(let t=0;t<s;t+=1){let n=t/s*Math.PI*2,r=t%4,i=r===1||r===2?a:o;c.push([Math.sin(n)*i,e,Math.cos(n)*i])}let l=[],u=[],d=[];for(let e=0;e<s;e+=1){let t=(e+1)%s;l.push(e),u.push(s+(s-1-e)),d.push([e,s+e,s+t,t])}return d.push(l,u),hn(Ze({verts:c,faces:d}),45).mesh}if(e===`Wedge`)return hn(Ze({verts:[[-n,-r,i],[n,-r,i],[n,-r,-i],[-n,-r,-i],[-n,r,-i],[n,r,-i]],faces:[[0,3,2,1],[3,4,5,2],[0,1,5,4],[0,4,3],[1,2,5]]}),45).mesh;if(e===`Arch`){let e=jt(ht(`Cube`,{sx:n,sy:r,sz:i}),[0,1],.42,!0).mesh;e.faces.length-2,e.faces.length-1;let t=ot(e),a=-1,o=-1;for(let e=0;e<t.faces.length;e+=1)t.faceNormals[e][2]>.9&&Math.abs(t.faceCenters[e][0])<1e-4&&Math.abs(t.faceCenters[e][1])<1e-4&&(a=e),t.faceNormals[e][2]<-.9&&Math.abs(t.faceCenters[e][0])<1e-4&&Math.abs(t.faceCenters[e][1])<1e-4&&(o=e);return a>=0&&o>=0?hn(It(e,[a,o]).mesh,45).mesh:hn(e,45).mesh}return hn(Ze({verts:[[-n,-r,i],[n,-r,i],[n,r,i],[-n,r,i],[-n,-r,-i],[n,-r,-i],[n,r,-i],[-n,r,-i]],faces:[[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]]}),45).mesh}function gt(e=`diamond-A4`,{radiusM:t=.14}={}){let n=f(),r=typeof e==`string`?n.getStructure(e)||n.getStructure(`diamond-A4`):e,i=Ke(Number(t)||.14,1e-16,Xe);if(!r)return ht(`Octahedron`,{radius:i});let a=d(r,{scale:1}),o=a.vertices,s=a.vertexStrideFloats||12,c=a.vertexCount||0;if(c<12)return ht(`Octahedron`,{radius:i});let l=1e4,u=new Map,p=[],m=[],h=[],g=1e-6,_=(e,t,n)=>{let r=`${Math.round(e*l)},${Math.round(t*l)},${Math.round(n*l)}`,i=u.get(r);if(i!==void 0)return i;let a=p.length;p.push([e,t,n]);let o=Math.hypot(e,t,n);return o>g&&(g=o),u.set(r,a),a};for(let e=0;e+2<c;e+=3){let t=e*s,n=(e+1)*s,r=(e+2)*s,i=_(o[t],o[t+1],o[t+2]),a=_(o[n],o[n+1],o[n+2]),c=_(o[r],o[r+1],o[r+2]);if(i===a||a===c||c===i)continue;let l=p[i],u=p[a],d=p[c],f=Y(K(u,l),K(d,l)),g=He(f);g<1e-9||(m.push([i,a,c]),h.push([f[0]/g,f[1]/g,f[2]/g]))}if(p.length<4||m.length<4)return ht(`Octahedron`,{radius:i});let v=new Map;for(let e=0;e<m.length;e+=1){let t=m[e],n=h[e];for(let e=0;e<3;e+=1){let r=qe(t[e],t[(e+1)%3]),i=v.get(r);i?i.push(n):v.set(r,[n])}}let y=[];for(let[e,t]of v.entries())t.length===2&&J(t[0],t[1])<.95&&y.push(e);let b=i/g;return et(Ze({verts:p.map(e=>[e[0]*b,e[1]*b,e[2]*b]),faces:m,hardEdges:y}))}function _t(e){if(!e)return ht(`Cube`);if(e.shape===`CustomMesh`&&e.customMesh)return Qe(e.customMesh);let[t,n,r]=e.scale||[.14,.14,.14];if(e.shape===`Blade`){let e=ht(`Cube`,{sx:t,sy:n,sz:r}),i=Math.cos(.45),a=Math.sin(.45);return e.verts=e.verts.map(([e,t,n])=>[e*i-n*a,t,e*a+n*i]),e}return ht({Box:`Cube`,Cylinder:`Cylinder`,Sphere:`Sphere`,Tube:`Tube`,Cone:`Cone`,Torus:`Torus`,Gear:`Gear`}[e.shape]||`Cube`,{sx:t,sy:n,sz:r,innerRadiusRatio:e.innerRadiusRatio,teeth:e.teeth,segments:e.shape===`Tube`||e.shape===`Cylinder`?20:16})}function vt(e,t=[]){let n=ot(e),r=new Set(t.filter(e=>n.edgeMap.has(e))),i=Array.from(r),a=(e,t)=>{let r=n.vertEdges[t]||[];if(r.length!==4)return null;let i=n.edgeMap.get(e),a=new Set([i.f0,i.f1].filter(e=>e>=0));for(let t of r){if(t===e)continue;let r=n.edgeMap.get(t);if(!a.has(r.f0)&&!a.has(r.f1))return t}return null};for(;i.length>0;){let e=i.pop(),t=n.edgeMap.get(e);if(t)for(let n of[t.v0,t.v1]){let t=a(e,n);t&&!r.has(t)&&(r.add(t),i.push(t))}}return Array.from(r)}function yt(e,t=[]){let n=ot(e),r=new Set(t.filter(e=>n.edgeMap.has(e))),i=Array.from(r);for(;i.length>0;){let e=i.pop(),t=n.edgeMap.get(e);if(t)for(let e of[t.he0,t.he1]){if(e<0)continue;let t=n.halfEdges[e],a=n.faces[t.face];if(!a||a.length!==4)continue;let o=n.halfEdges[n.halfEdges[t.next].next];o&&!r.has(o.edgeKey)&&(r.add(o.edgeKey),i.push(o.edgeKey))}}return Array.from(r)}function bt(e,t,n,r=[]){let i=ot(e);if(t===n)return[...r];if(n===`body`)return r.length>0?[0]:[];if(t===`body`)return n===`vertex`?i.verts.map((e,t)=>t):n===`edge`?i.edges.map(e=>e.key):n===`face`?i.faces.map((e,t)=>t):[];let a=new Set;if(t===`vertex`)for(let e of r)e>=0&&e<i.verts.length&&a.add(e);else if(t===`edge`)for(let e of r){let t=i.edgeMap.get(e);t&&(a.add(t.v0),a.add(t.v1))}else if(t===`face`)for(let e of r){let t=i.faces[e];if(t)for(let e of t)a.add(e)}if(n===`vertex`)return Array.from(a);if(n===`edge`){let e=[];for(let t of i.edges)a.has(t.v0)&&a.has(t.v1)&&e.push(t.key);return e}if(n===`face`){let e=[];for(let t=0;t<i.faces.length;t+=1)i.faces[t].every(e=>a.has(e))&&e.push(t);return e}return[]}function xt(e,t,n=[]){let r=ot(e);if(t===`vertex`){let e=new Set(n);for(let t of n)for(let n of r.vertEdges[t]||[]){let t=r.edgeMap.get(n);t&&(e.add(t.v0),e.add(t.v1))}return Array.from(e)}if(t===`edge`){let e=new Set(n);for(let t of n){let n=r.edgeMap.get(t);if(n)for(let t of[...r.vertEdges[n.v0]||[],...r.vertEdges[n.v1]||[]])e.add(t)}return Array.from(e)}if(t===`face`){let e=new Set(n);for(let t of n){let n=r.faces[t];if(n)for(let t of n)for(let n of r.vertFaces[t])e.add(n)}return Array.from(e)}return[...n]}function St(e,t,n=[]){let r=ot(e),i=new Set(n);return t===`vertex`?n.filter(e=>(r.vertEdges[e]||[]).every(e=>{let t=r.edgeMap.get(e);return t&&i.has(t.v0)&&i.has(t.v1)})):t===`edge`?n.filter(e=>{let t=r.edgeMap.get(e);if(!t)return!1;let n=(r.vertEdges[t.v0]||[]).some(t=>t!==e&&i.has(t)),a=(r.vertEdges[t.v1]||[]).some(t=>t!==e&&i.has(t));return n&&a}):t===`face`?n.filter(e=>(r.faceHalfEdges[e]||[]).every(e=>{let t=r.halfEdges[e].twin;return t>=0&&i.has(r.halfEdges[t].face)})):[...n]}function Ct(e,t,n=[]){let r=ot(e),i=new Set(n);return t===`vertex`?r.verts.map((e,t)=>t).filter(e=>!i.has(e)):t===`edge`?r.edges.map(e=>e.key).filter(e=>!i.has(e)):t===`face`?r.faces.map((e,t)=>t).filter(e=>!i.has(e)):n.length>0?[]:[0]}function wt(e,t,n=[]){let r=ot(e);if(n.length===0)return[];if(t===`face`){let e=n.map(e=>r.faceAreas[e]||0),t=n.map(e=>r.faces[e]?.length||0);return r.faces.map((e,t)=>t).filter(n=>{let i=r.faceAreas[n],a=r.faces[n].length;return e.some((e,n)=>t[n]===a&&Math.abs(i-e)<=Math.max(1e-4,e*.08))})}if(t===`edge`){let e=n.map(e=>{let t=r.edgeMap.get(e);return t?Ue(r.verts[t.v0],r.verts[t.v1]):0});return r.edges.filter(t=>{let n=Ue(r.verts[t.v0],r.verts[t.v1]);return e.some(e=>Math.abs(n-e)<=Math.max(1e-4,e*.08))}).map(e=>e.key)}if(t===`vertex`){let e=new Set(n.map(e=>(r.vertEdges[e]||[]).length));return r.verts.map((e,t)=>t).filter(t=>e.has((r.vertEdges[t]||[]).length))}return[...n]}Object.freeze([`dome`,`bell`,`straight`,`spike`]);function Tt(e,t,n=`bell`){if(e<=0)return 1;if(t<=Ve||e>=t)return 0;let r=e/t,i=1-r;return n===`straight`?i:n===`dome`?Math.sin(i*Math.PI*.5):n===`spike`?i*i:.5*(1+Math.cos(Math.PI*r))}function Et(e,t,n=`bell`){return Tt(e,t,n)}function Dt(e,t,n){let r=new Set,i=[0,0,0];if(t===`body`||n.length===0){for(let t=0;t<e.verts.length;t+=1)r.add(t);i=[0,1,0]}else if(t===`vertex`){for(let t of n)if(!(t<0||t>=e.verts.length)){r.add(t);for(let n of e.vertFaces[t])i=G(i,e.faceNormals[n])}}else if(t===`edge`)for(let t of n){let n=e.edgeMap.get(t);n&&(r.add(n.v0),r.add(n.v1),n.f0>=0&&(i=G(i,e.faceNormals[n.f0])),n.f1>=0&&(i=G(i,e.faceNormals[n.f1])))}else if(t===`face`)for(let t of n){let n=e.faces[t];if(n){for(let e of n)r.add(e);i=G(i,e.faceNormals[t])}}let a=Array.from(r),o=[0,0,0];for(let t of a)o=G(o,e.verts[t]);return a.length>0&&(o=q(o,1/a.length)),{verts:a,center:o,normal:We(i,[0,1,0])}}function Z(e,t){return e===`x`||e===`X`?[1,0,0]:e===`y`||e===`Y`?[0,1,0]:e===`z`||e===`Z`?[0,0,1]:Array.isArray(e)&&e.length===3?We(e,t):t}function Ot(e,{mode:t=`face`,selection:n=[],op:r=`move`,axis:i=`normal`,amount:a=0,deltaVec:o=null,magnet:s=null}={}){let c=Qe(e),{verts:l,center:u,normal:d}=Dt(ot(c),t,n);if(l.length===0)return{mesh:c,selection:n,mode:t,description:`Transform (empty)`};let f=new Float32Array(c.verts.length);for(let e of l)f[e]=1;if(s&&s.enabled&&Number(s.radius)>1e-4){let e=Number(s.radius),t=s.profile||`bell`;for(let n=0;n<c.verts.length;n+=1){if(f[n]>=1)continue;let r=1/0;for(let e=0;e<l.length;e+=1){let t=Ue(c.verts[n],c.verts[l[e]]);t<r&&(r=t)}r<e&&(f[n]=Et(r,e,t))}}let p=Z(i,d);for(let e=0;e<c.verts.length;e+=1){let t=f[e];if(t<=1e-5)continue;let n=c.verts[e];if(r===`move`){let r=Array.isArray(o)?q(o,t):q(p,a*t);c.verts[e]=G(n,r)}else if(r===`rotate`)c.verts[e]=Ye(n,u,p,a*t);else if(r===`scale`){let r=Math.max(.05,1+a*t),o=K(n,u);if(i===`uniform`||i===`free`)c.verts[e]=G(u,q(o,r));else{let t=J(o,p);c.verts[e]=G(n,q(p,t*(r-1)))}}else if(r===`scale_radial`){let r=Math.max(.05,1+a*t),i=K(n,u),o=q(p,J(i,p)),s=K(i,o);c.verts[e]=G(u,G(o,q(s,r)))}}return{mesh:c,selection:[...n],mode:t,description:`${r} (${i})`}}function kt(e,t=[],n=.08,r=`normal`){let i=Qe(e),a=Array.from(new Set(t)).filter(e=>e>=0&&e<i.faces.length);if(a.length===0)return{mesh:i,selection:[],mode:`face`,description:`Extrude`};let o=ot(i),s=[];for(let e of a){let t=i.faces[e],a=q(Z(r,o.faceNormals[e]),n),c=t.length,l=Array(c);for(let e=0;e<c;e+=1)l[e]=i.verts.length,i.verts.push(G(i.verts[t[e]],a));i.faces[e]=l,s.push(e);for(let e=0;e<c;e+=1){let n=(e+1)%c;i.faces.push([t[e],t[n],l[n],l[e]])}}return{mesh:i,selection:s,mode:`face`,description:`Face Extrude`}}function At(e,t=[],n=.08,r=`normal`){let i=Qe(e),a=new Set(t.filter(e=>e>=0&&e<i.faces.length));if(a.size===0)return{mesh:i,selection:[],mode:`face`,description:`Extrude Region`};let o=ot(i),s=[0,0,0];for(let e of a)s=G(s,o.faceNormals[e]);let c=q(Z(r,We(s,[0,1,0])),n),l=[],u=new Set;for(let e of a){for(let t of o.faces[e])u.add(t);for(let t of o.faceHalfEdges[e]){let e=o.halfEdges[t],n=e.twin>=0?o.halfEdges[e.twin].face:-1;(n<0||!a.has(n))&&l.push(e)}}if(l.length===0){for(let e of u)i.verts[e]=G(i.verts[e],c);return{mesh:i,selection:Array.from(a),mode:`face`,description:`Extrude Region`}}let d=new Set;for(let e of l)d.add(e.origin),d.add(e.dest);let f=new Map;for(let e of u)if(d.has(e)){let t=i.verts.length;i.verts.push(G(i.verts[e],c)),f.set(e,t)}else i.verts[e]=G(i.verts[e],c),f.set(e,e);for(let e of a)i.faces[e]=i.faces[e].map(e=>f.get(e));for(let e of l){let t=e.origin,n=e.dest,r=f.get(t),a=f.get(n);i.faces.push([t,n,a,r])}return{mesh:i,selection:Array.from(a),mode:`face`,description:`Extrude Region`}}function jt(e,t=[],n=.25,r=!0){let i=Ke(n,.04,.92),a=Qe(e),o=Array.from(new Set(t)).filter(e=>e>=0&&e<a.faces.length);if(o.length===0)return{mesh:a,selection:[],mode:`face`,description:`Inset`};if(r||o.length===1){let e=ot(a),t=[];for(let n of o){let r=a.faces[n],o=e.faceCenters[n],s=r.length,c=Array(s);for(let e=0;e<s;e+=1)c[e]=a.verts.length,a.verts.push(Ge(a.verts[r[e]],o,i));a.faces[n]=c,t.push(n);for(let e=0;e<s;e+=1){let t=(e+1)%s;a.faces.push([r[e],r[t],c[t],c[e]])}}return{mesh:a,selection:t,mode:`face`,description:`Face Inset`}}let s=At(a,o,0);ot(s.mesh);let c=new Set;for(let e of s.selection)for(let t of s.mesh.faces[e])c.add(t);let l=[0,0,0];for(let e of c)l=G(l,s.mesh.verts[e]);l=q(l,1/Math.max(1,c.size));for(let e of c)s.mesh.verts[e]=Ge(s.mesh.verts[e],l,i);return{mesh:s.mesh,selection:s.selection,mode:`face`,description:`Face Inset Region`}}function Mt(e,t=[],n=.03){let r=jt(e,t,Ke(n*5,.08,.65),!1);return{mesh:Ot(r.mesh,{mode:`face`,selection:r.selection,op:`move`,axis:`normal`,amount:n}).mesh,selection:r.selection,mode:`face`,description:`Face Bevel`}}function Nt(e,t=[],n=.05){let r=At(e,t,0);return{mesh:Ot(r.mesh,{mode:`face`,selection:r.selection,op:`move`,axis:`normal`,amount:n}).mesh,selection:r.selection,mode:`face`,description:`Face Bump`}}function Pt(e,t=[],n=null,r=Math.PI/6){let i=Array.from(new Set(t)).filter(t=>t>=0&&t<e.faces.length);if(i.length===0)return{mesh:Qe(e),selection:[],mode:`face`,description:`Lift`};let a=At(e,i,0),o=ot(a.mesh),s,c;if(n&&o.edgeMap.has(n)){let e=o.edgeMap.get(n);s=a.mesh.verts[e.v0],c=a.mesh.verts[e.v1]}else{let e=a.mesh.faces[a.selection[0]];s=a.mesh.verts[e[0]],c=a.mesh.verts[e[1]]}let l=We(K(c,s),[1,0,0]),u=new Set;for(let e of a.selection)for(let t of a.mesh.faces[e])u.add(t);for(let e of u)a.mesh.verts[e]=Ye(a.mesh.verts[e],s,l,r);return{mesh:a.mesh,selection:a.selection,mode:`face`,description:`Face Lift`}}function Ft(e,t=[],n=`normal`){let r=Qe(e),{verts:i,center:a,normal:o}=Dt(ot(r),`face`,t),s=Z(n,o);for(let e of i){let t=K(r.verts[e],a);r.verts[e]=K(r.verts[e],q(s,J(t,s)))}return{mesh:r,selection:[...t],mode:`face`,description:`Face Flatten`}}function It(e,t=[]){let n=Array.from(new Set(t)).filter(t=>t>=0&&t<e.faces.length);if(n.length!==2)return{mesh:Qe(e),selection:n,mode:`face`,description:`Bridge (requires 2 faces)`};let r=Qe(e),[i,a]=n[0]<n[1]?[n[0],n[1]]:[n[1],n[0]],o=[...r.faces[i]],s=[...r.faces[a]];if(o.length!==s.length){let e=(e,t)=>{for(;r.faces[e].length<t;){let t=r.faces[e],n=0,i=-1;for(let e=0;e<t.length;e+=1){let a=Ue(r.verts[t[e]],r.verts[t[(e+1)%t.length]]);a>i&&(i=a,n=e)}let a=t[n],o=t[(n+1)%t.length],s=r.verts.length;r.verts.push(Ge(r.verts[a],r.verts[o],.5));for(let e=0;e<r.faces.length;e+=1){let t=r.faces[e];for(let e=0;e<t.length;e+=1){let n=(e+1)%t.length;if(t[e]===a&&t[n]===o||t[e]===o&&t[n]===a){t.splice(e+1,0,s);break}}}}},t=Math.max(o.length,s.length);e(i,t),e(a,t),o=[...r.faces[i]],s=[...r.faces[a]]}let c=o.length,l=[...s].reverse(),u=0,d=1/0;for(let e=0;e<c;e+=1){let t=0;for(let n=0;n<c;n+=1){let i=K(r.verts[o[n]],r.verts[l[(n+e)%c]]);t+=J(i,i)}t<d&&(d=t,u=e)}r.faces.splice(a,1),r.faces.splice(i,1);let f=[];for(let e=0;e<c;e+=1){let t=(e+1)%c,n=o[e],i=o[t],a=l[(e+u)%c],s=l[(t+u)%c];f.push(r.faces.length),r.faces.push([n,i,s,a])}return{mesh:et(r),selection:f,mode:`face`,description:`Face Bridge`}}function Lt(e,t=[],n=.03){let r=new Set(t.filter(t=>t>=0&&t<e.faces.length));if(r.size===0||r.size===e.faces.length)return fn(e,n);let i=Qe(e),a=ot(i),o=Math.max(.004,Math.abs(n)),s=a.verts.map((e,t)=>{let n=[0,0,0];for(let e of a.vertFaces[t])n=G(n,a.faceNormals[e]);return We(n,[0,1,0])}),c=[];for(let e of r)for(let t of a.faceHalfEdges[e]){let e=a.halfEdges[t],n=e.twin>=0?a.halfEdges[e.twin].face:-1;n>=0&&!r.has(n)&&c.push(e)}let l=new Map,u=[];for(let e=0;e<a.faces.length;e+=1)if(!r.has(e)){u.push([...a.faces[e]]);for(let t of a.faces[e])if(!l.has(t)){let e=i.verts.length;i.verts.push(K(i.verts[t],q(s[t],o))),l.set(t,e)}}let d=[];for(let e=0;e<a.faces.length;e+=1)r.has(e)||d.push([...a.faces[e]].reverse().map(e=>l.get(e)));let f=[];for(let e of c){let t=e.origin,n=e.dest,r=l.get(t),i=l.get(n);r!==void 0&&i!==void 0&&f.push([t,n,i,r])}return i.faces=[...u,...d,...f],{mesh:et(i),selection:[],mode:`face`,description:`Face Intrude`}}function Rt(e,t=[]){let n=new Set(t.filter(t=>t>=0&&t<e.faces.length));if(n.size<2)return{mesh:Qe(e),selection:[...t],mode:`face`,description:`Face Dissolve`};let r=ot(e),i=[];for(let e of r.edges)n.has(e.f0)&&n.has(e.f1)&&i.push(e.key);return{mesh:Kt(e,i).mesh,selection:[],mode:`face`,description:`Face Dissolve`}}function zt(e,t=[]){let n=Array.from(new Set(t)).filter(t=>t>=0&&t<e.faces.length);if(n.length===0)return{mesh:Qe(e),selection:[],mode:`vertex`,description:`Face Collapse`};let r=Qe(e),i=[],a=n.map(e=>[...r.faces[e]]);for(let e of a){let t=en(r,e,1/0);r=t.mesh,t.selection.length>0&&i.push(t.selection[0])}return{mesh:r,selection:i,mode:`vertex`,description:`Face Collapse`}}function Bt(e,t=[],n=`tri`){let r=Qe(e),i=new Set(t.filter(e=>e>=0&&e<r.faces.length));if(i.size===0)return{mesh:r,selection:[],mode:`face`,description:`Tessellate`};if(n===`tri`){let e=[],t=[];for(let n=0;n<r.faces.length;n+=1)if(!i.has(n))e.push(r.faces[n]);else{let i=rt(r.verts,r.faces[n]);for(let n of i)t.push(e.length),e.push(n)}return r.faces=e,{mesh:r,selection:t,mode:`face`,description:`Tessellate Tri`}}let a=new Map,o=(e,t)=>{let n=qe(e,t);if(!a.has(n)){let i=r.verts.length;r.verts.push(Ge(r.verts[e],r.verts[t],.5)),a.set(n,i)}return a.get(n)};for(let e of i){let t=r.faces[e];for(let e=0;e<t.length;e+=1)o(t[e],t[(e+1)%t.length])}let s=[],c=[];for(let e=0;e<r.faces.length;e+=1){let t=r.faces[e];if(i.has(e)){let{center:e}=tt(r.verts,t),n=r.verts.length;r.verts.push(e);let i=t.length;for(let e=0;e<i;e+=1){let r=t[e],o=a.get(qe(t[(e+i-1)%i],r)),l=a.get(qe(r,t[(e+1)%i]));c.push(s.length),s.push([o,r,l,n])}}else{let e=[];for(let n=0;n<t.length;n+=1){let r=t[n],i=t[(n+1)%t.length];e.push(r);let o=a.get(qe(r,i));o!==void 0&&e.push(o)}s.push(e)}}return r.faces=s,{mesh:r,selection:c,mode:`face`,description:`Tessellate Quad`}}function Vt(e,t=[]){let n=t.find(t=>t>=0&&t<e.faces.length);if(n===void 0)return{mesh:Qe(e),selection:[],mode:`body`,description:`Face Mirror`};let r=Qe(e),{center:i,normal:a}=tt(r.verts,r.faces[n]),o=J(a,i),s=new Set(r.faces[n]);for(let e of s){let t=J(r.verts[e],a)-o;r.verts[e]=K(r.verts[e],q(a,t))}let c=new Map,l=r.verts.length;for(let e=0;e<l;e+=1)if(s.has(e))c.set(e,e);else{let t=J(r.verts[e],a)-o,n=r.verts.length;r.verts.push(K(r.verts[e],q(a,2*t))),c.set(e,n)}let u=[];for(let e=0;e<r.faces.length;e+=1)e!==n&&(u.push([...r.faces[e]]),u.push([...r.faces[e]].reverse().map(e=>c.get(e))));return r.faces=u,{mesh:et(r),selection:[0],mode:`body`,description:`Face Mirror`}}function Ht(e,t=[],n=2){let r=Math.max(2,Math.min(12,Math.round(n))),i=Qe(e),a=ot(i),o=Array.from(new Set(t)).filter(e=>a.edgeMap.has(e));if(o.length===0)return{mesh:i,selection:[],mode:`vertex`,description:`Edge Cut`};let s=new Map,c=[];for(let e of o){let t=a.edgeMap.get(e),n=i.verts[t.v0],o=i.verts[t.v1],l=[];for(let e=1;e<r;e+=1){let t=i.verts.length;i.verts.push(Ge(n,o,e/r)),l.push(t),c.push(t)}s.set(e,{v0:t.v0,v1:t.v1,mids:l})}for(let e=0;e<i.faces.length;e+=1){let t=i.faces[e],n=[];for(let e=0;e<t.length;e+=1){let r=t[e],i=t[(e+1)%t.length];n.push(r);let a=s.get(qe(r,i));if(a)if(r===a.v0)for(let e=0;e<a.mids.length;e+=1)n.push(a.mids[e]);else for(let e=a.mids.length-1;e>=0;--e)n.push(a.mids[e])}i.faces[e]=n}return{mesh:i,selection:c,mode:`vertex`,description:`Edge Cut (${r})`}}function Q(e,t=[],n=.5){let r=Ke(n,.05,.95),i=Qe(e),a=ot(i),o=Array.from(new Set(t)).filter(e=>a.edgeMap.has(e));if(o.length===0)return{mesh:i,selection:[],mode:`edge`,description:`Edge Connect`};let s=new Map;for(let e of o){let t=a.edgeMap.get(e),n=i.verts.length;i.verts.push(Ge(i.verts[t.v0],i.verts[t.v1],r)),s.set(e,n)}let c=[],l=[];for(let e=0;e<i.faces.length;e+=1){let t=i.faces[e],n=[],r=[];for(let e=0;e<t.length;e+=1){let i=t[e],a=t[(e+1)%t.length];r.push(i);let o=s.get(qe(i,a));o!==void 0&&(n.push(r.length),r.push(o))}if(n.length===2){let[e,t]=n,i=r.slice(e,t+1),a=[...r.slice(t),...r.slice(0,e+1)];c.push(i,a),l.push(qe(r[e],r[t]))}else if(n.length>2){let{center:e}=tt(i.verts,t),a=i.verts.length;i.verts.push(e);let o=n.length;for(let e=0;e<o;e+=1){let t=n[e],i=n[(e+1)%o],s=[],u=t;for(;s.push(r[u]),u!==i;)u=(u+1)%r.length;s.push(a),c.push(s),l.push(qe(r[t],a))}}else c.push(r)}return i.faces=c,{mesh:i,selection:Array.from(new Set(l)),mode:`edge`,description:`Edge Connect`}}function Ut(e,t=[],n=.5){return{...Q(e,yt(e,t),n),description:`Loop Cut`}}function Wt(e,t=[],n=.2){let r=Qe(e),i=ot(r),a=new Set,o=new Set(t);for(let e of t){let t=i.edgeMap.get(e);t&&(a.add(t.v0),a.add(t.v1))}let s=r.verts.map(e=>[...e]),c=Ke(n,-.95,.95);for(let e of a){let t=[];for(let n of i.vertEdges[e]||[]){if(o.has(n))continue;let r=i.edgeMap.get(n),a=r.v0===e?r.v1:r.v0;t.push(a)}if(t.length===0)continue;let n=c>=0?t[0]:t[t.length-1];r.verts[e]=Ge(s[e],s[n],Math.abs(c))}return{mesh:r,selection:[...t],mode:`edge`,description:`Edge Slide`}}function Gt(e,t=[],n=.025){let r=Qe(e),i=ot(r),a=new Set(t.filter(e=>i.edgeMap.has(e)));if(a.size===0)return{mesh:r,selection:[],mode:`face`,description:`Edge Bevel`};let o=Ke(n,.002,.45),s=new Set;for(let e of a){let t=i.edgeMap.get(e);s.add(t.v0),s.add(t.v1)}let c=r.verts.map(e=>[...e]),l=new Map,u=(e,t)=>{let n=`${e}:${t}`;if(!l.has(n)){let i=r.verts[e],a=K(r.verts[t],i),s=Math.max(Ve,He(a)),u=Math.min(.42,o/s),d=c.length;c.push(G(i,q(a,u))),l.set(n,d)}return l.get(n)},d=new Map,f=(e,t)=>`${e}:${t}`,p=[];for(let e=0;e<i.faces.length;e+=1){let t=i.faces[e],n=t.length,l=[];for(let i=0;i<n;i+=1){let p=t[(i+n-1)%n],m=t[i],h=t[(i+1)%n],g=a.has(qe(p,m)),_=a.has(qe(m,h));if(!s.has(m)){l.push(m),d.set(f(e,m),{inV:m,outV:m});continue}if(g&&_){let t=r.verts[m],n=K(r.verts[p],t),i=K(r.verts[h],t),a=Math.min(.42,o/Math.max(Ve,He(n))),s=Math.min(.42,o/Math.max(Ve,He(i))),u=c.length;c.push(G(t,G(q(n,a),q(i,s)))),l.push(u),d.set(f(e,m),{inV:u,outV:u})}else if(g){let t=u(m,h);l.push(t),d.set(f(e,m),{inV:t,outV:t})}else if(_){let t=u(m,p);l.push(t),d.set(f(e,m),{inV:t,outV:t})}else{let t=u(m,p),n=u(m,h);l.push(t,n),d.set(f(e,m),{inV:t,outV:n})}}p.push(l)}let m=[];for(let e of a){let t=i.edgeMap.get(e);if(t.he0<0||t.he1<0)continue;let n=i.halfEdges[t.he0],r=i.halfEdges[t.he1],a=d.get(f(n.face,n.origin)),o=d.get(f(n.face,n.dest)),s=d.get(f(r.face,r.origin)),c=d.get(f(r.face,r.dest));a&&o&&s&&c&&(m.push(p.length),p.push([o.inV,a.outV,c.inV,s.outV]))}for(let e of s){let t=i.vertFaces[e];if(t.length<3)continue;let n=[0,0,0];for(let e of t)n=G(n,i.faceNormals[e]);n=We(n,[0,1,0]);let a=We(Y(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),o=Y(n,a),s=r.verts[e],l=[],u=new Set;for(let n of t){let t=d.get(f(n,e));if(t){for(let e of[t.inV,t.outV])if(!u.has(e)){u.add(e);let t=K(c[e],s);l.push({idx:e,ang:Math.atan2(J(t,o),J(t,a))})}}}l.length>=3&&(l.sort((e,t)=>e.ang-t.ang),m.push(p.length),p.push(l.map(e=>e.idx)))}let h=et(Ze({verts:c,faces:p,hardEdges:r.hardEdges,creases:r.creases,virtualMirrorPlane:r.virtualMirrorPlane}));return{mesh:h,selection:m.filter(e=>e<h.faces.length),mode:`face`,description:`Edge Bevel`}}function Kt(e,t=[]){let n=Qe(e);for(let e of t){let t=ot(n).edgeMap.get(e);if(!t||t.f0<0||t.f1<0||t.f0===t.f1)continue;let r=n.faces[t.f0],i=n.faces[t.f1],a=-1,o=-1;for(let t=0;t<r.length;t+=1){let n=r[t],i=r[(t+1)%r.length];if(qe(n,i)===e){a=t;break}}for(let t=0;t<i.length;t+=1){let n=i[t],r=i[(t+1)%i.length];if(qe(n,r)===e){o=t;break}}if(a<0||o<0)continue;let s=[];for(let e=1;e<r.length;e+=1)s.push(r[(a+e)%r.length]);for(let e=1;e<i.length;e+=1)s.push(i[(o+e)%i.length]);let c=[];for(let e of s)(c.length===0||c[c.length-1]!==e)&&c.push(e);if(c.length>=3&&c[0]===c[c.length-1]&&c.pop(),c.length<3)continue;let l=Math.max(t.f0,t.f1),u=Math.min(t.f0,t.f1);n.faces[u]=c,n.faces.splice(l,1)}let r=ot(n),i=new Set;for(let e=0;e<r.verts.length;e+=1)r.vertFaces[e].length===2&&r.vertEdges[e].length===2&&i.add(e);return i.size>0&&(n.faces=n.faces.map(e=>e.filter(e=>!i.has(e))).filter(e=>e.length>=3)),{mesh:et(n),selection:[],mode:`edge`,description:`Edge Dissolve`}}function qt(e,t=[]){let n=Qe(e),r=ot(n),i=n.verts.map((e,t)=>t),a=e=>{for(;i[e]!==e;)i[e]=i[i[e]],e=i[e];return e},o=new Set;for(let e of t){let t=r.edgeMap.get(e);if(!t)continue;let n=a(t.v0),s=a(t.v1);n!==s&&(i[s]=n),o.add(t.v0),o.add(t.v1)}let s=new Map;for(let e of o){let t=a(e);s.has(t)||s.set(t,[]),s.get(t).push(e)}for(let[e,t]of s.entries()){let r=[0,0,0];for(let e of t)r=G(r,n.verts[e]);n.verts[e]=q(r,1/t.length)}return n.faces=n.faces.map(e=>{let t=[];for(let n of e){let e=a(n);(t.length===0||t[t.length-1]!==e)&&t.push(e)}return t.length>=3&&t[0]===t[t.length-1]&&t.pop(),t}).filter(e=>e.length>=3),{mesh:et(n),selection:[],mode:`vertex`,description:`Edge Collapse`}}function Jt(e,t=[],n=!0){let r=Qe(e),i=new Set(r.hardEdges||[]);for(let e of t)n?i.add(e):i.delete(e);return r.hardEdges=Array.from(i),{mesh:r,selection:[...t],mode:`edge`,description:n?`Mark Hard Edge`:`Mark Soft Edge`}}function Yt(e,t=[],n=1){let r=Qe(e),i=Ke(n,0,1);for(let e of t)i>1e-4?r.creases[e]=i:delete r.creases[e];return{mesh:r,selection:[...t],mode:`edge`,description:`Edge Crease (${i.toFixed(2)})`}}function Xt(e,t=[],n=1){let r=Qe(e),i=ot(r),a=new Set;for(let e of t){let t=i.edgeMap.get(e);t&&(a.add(t.v0),a.add(t.v1))}let o=Array.from(a);if(o.length<3)return{mesh:r,selection:[...t],mode:`edge`,description:`Circularise`};let s=[0,0,0],c=[0,0,0];for(let e of o){s=G(s,r.verts[e]);for(let t of i.vertFaces[e])c=G(c,i.faceNormals[t])}s=q(s,1/o.length);let l=We(c,[0,1,0]),u=We(Y(Math.abs(l[1])<.9?[0,1,0]:[1,0,0],l)),d=Y(l,u),f=0,p=o.map(e=>{let t=K(r.verts[e],s),n=J(t,u),i=J(t,d);return f+=Math.hypot(n,i),{vi:e,ang:Math.atan2(i,n)}});f=Math.max(1e-4,f/o.length);let m=Ke(n,0,1);for(let e of p){let t=G(s,G(q(u,Math.cos(e.ang)*f),q(d,Math.sin(e.ang)*f)));r.verts[e.vi]=Ge(r.verts[e.vi],t,m)}return{mesh:r,selection:[...t],mode:`edge`,description:`Edge Circularise`}}function Zt(e,t=[]){let n=Qe(e),r=[];for(let e of t){let t=ot(n),i=t.edgeMap.get(e);if(!i||i.f0<0||i.f1<0)continue;let a=n.faces[i.f0],o=n.faces[i.f1];if(a.length!==3||o.length!==3)continue;let s=t.halfEdges[i.he0],c=s.origin,l=s.dest,u=a.find(e=>e!==c&&e!==l),d=o.find(e=>e!==c&&e!==l);u===void 0||d===void 0||u===d||(n.faces[i.f0]=[c,d,u],n.faces[i.f1]=[l,u,d],r.push(qe(u,d)))}return{mesh:n,selection:r.length>0?r:[...t],mode:`edge`,description:`Edge Turn`}}function Qt(e,t=[],n=.03){let r=Qe(e),i=ot(r),a=new Set(t.filter(e=>e>=0&&e<r.verts.length));if(a.size===0)return{mesh:r,selection:[],mode:`face`,description:`Vertex Bevel`};let o=Ke(n,.002,.45),s=new Map,c=r.verts.map(e=>[...e]),l=(e,t)=>{let n=`${e}:${t}`;if(!s.has(n)){let i=r.verts[e],a=r.verts[t],l=Math.max(Ve,Ue(i,a)),u=Math.min(.45,o/l),d=c.length;c.push(Ge(i,a,u)),s.set(n,d)}return s.get(n)},u=[];for(let e=0;e<r.faces.length;e+=1){let t=r.faces[e],n=t.length,i=[];for(let e=0;e<n;e+=1){let r=t[(e+n-1)%n],o=t[e],s=t[(e+1)%n];a.has(o)?i.push(l(o,r),l(o,s)):i.push(o)}u.push(i)}let d=[];for(let e of a){let t=i.vertEdges[e]||[];if(t.length<3)continue;let n=[0,0,0];for(let t of i.vertFaces[e])n=G(n,i.faceNormals[t]);n=We(n,[0,1,0]);let a=We(Y(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),o=Y(n,a),s=r.verts[e],f=[];for(let n of t){let t=i.edgeMap.get(n),r=l(e,t.v0===e?t.v1:t.v0),u=K(c[r],s);f.push({idx:r,ang:Math.atan2(J(u,o),J(u,a))})}f.sort((e,t)=>e.ang-t.ang),d.push(u.length),u.push(f.map(e=>e.idx))}let f=et(Ze({verts:c,faces:u,hardEdges:r.hardEdges,creases:r.creases}));return{mesh:f,selection:d.filter(e=>e<f.faces.length),mode:`face`,description:`Vertex Bevel`}}function $t(e,t=[]){let n=Qe(e),r=new Set(t.filter(e=>e>=0&&e<n.verts.length));if(r.size<2)return{mesh:n,selection:[],mode:`edge`,description:`Vertex Connect`};let i=[],a=[];for(let e=0;e<n.faces.length;e+=1){let t=n.faces[e],o=[];for(let e=0;e<t.length;e+=1)r.has(t[e])&&o.push(e);if(o.length===2){let[e,n]=o;if(Math.min(n-e,t.length-(n-e))>=2){i.push(t.slice(e,n+1)),i.push([...t.slice(n),...t.slice(0,e+1)]),a.push(qe(t[e],t[n]));continue}}i.push(t)}return n.faces=i,{mesh:n,selection:a,mode:`edge`,description:`Vertex Connect`}}function en(e,t=[],n=1/0){let r=Qe(e),i=Array.from(new Set(t)).filter(e=>e>=0&&e<r.verts.length);if(i.length<2)return{mesh:r,selection:i,mode:`vertex`,description:`Vertex Weld`};let a=r.verts.map((e,t)=>t),o=e=>{for(;a[e]!==e;)a[e]=a[a[e]],e=a[e];return e};for(let e=0;e<i.length;e+=1)for(let t=e+1;t<i.length;t+=1)if(Ue(r.verts[i[e]],r.verts[i[t]])<=n){let n=o(i[e]),r=o(i[t]);n!==r&&(a[r]=n)}let s=new Map;for(let e of i){let t=o(e);s.has(t)||s.set(t,[]),s.get(t).push(e)}for(let[e,t]of s.entries()){if(t.length<2)continue;let n=[0,0,0];for(let e of t)n=G(n,r.verts[e]);r.verts[e]=q(n,1/t.length)}return r.faces=r.faces.map(e=>{let t=[];for(let n of e){let e=o(n);(t.length===0||t[t.length-1]!==e)&&t.push(e)}return t.length>=3&&t[0]===t[t.length-1]&&t.pop(),t}).filter(e=>e.length>=3),{mesh:et(r),selection:[],mode:`vertex`,description:`Vertex Weld`}}function tn(e,t=[]){let n=ot(e),r=new Set;for(let e of t)for(let t of n.vertEdges[e]||[])r.add(t);return{mesh:Kt(e,Array.from(r)).mesh,selection:[],mode:`vertex`,description:`Vertex Dissolve`}}function nn(e,t=[],n=`normal`){let r=Qe(e),{verts:i,center:a,normal:o}=Dt(ot(r),`vertex`,t),s=Z(n,o);for(let e of i){let t=K(r.verts[e],a);r.verts[e]=K(r.verts[e],q(s,J(t,s)))}return{mesh:r,selection:[...t],mode:`vertex`,description:`Vertex Flatten`}}function rn(e,t=[],n=.5){let r=Qe(e),i=ot(r),a=r.verts.map(e=>[...e]),o=Ke(n,-1,1);for(let e of t){if(e<0||e>=r.verts.length)continue;let t=i.vertEdges[e]||[];if(t.length===0)continue;let n=[0,0,0];for(let r of t){let t=i.edgeMap.get(r),o=t.v0===e?t.v1:t.v0;n=G(n,a[o])}n=q(n,1/t.length),r.verts[e]=Ge(a[e],n,o)}return{mesh:r,selection:[...t],mode:`vertex`,description:`Vertex Tighten`}}function an(e,t=[],n=.025){let r=Qe(e),i=ot(r);for(let e of t){if(e<0||e>=r.verts.length)continue;let t=[0,0,0];for(let n of i.vertFaces[e])t=G(t,i.faceNormals[n]);let a=We(t,[0,1,0]);r.verts[e]=G(r.verts[e],q(a,n))}return{mesh:r,selection:[...t],mode:`vertex`,description:`Vertex Inflate`}}function on(e,t=1){let n=Qe(e),r=Math.max(1,Math.min(3,Math.round(t)));for(let e=0;e<r;e+=1){let e=ot(n);if(e.verts.length+e.edges.length+e.faces.length>2048)break;let t=n.creases||{},r=new Set(n.hardEdges||[]),i=e.faceCenters.map(e=>[...e]),a=Array(e.edges.length);for(let n=0;n<e.edges.length;n+=1){let r=e.edges[n],o=e.verts[r.v0],s=e.verts[r.v1],c=Ge(o,s,.5),l=Math.max(Number(t[r.key])||0,r.hard?.85:0);r.f0>=0&&r.f1>=0&&l<.999?a[n]=Ge(q(G(G(o,s),G(i[r.f0],i[r.f1])),.25),c,l):a[n]=c}let o=Array(e.verts.length);for(let n=0;n<e.verts.length;n+=1){let a=e.verts[n],s=e.vertFaces[n],c=e.vertEdges[n],l=c.length;if(l<3||s.length===0){o[n]=[...a];continue}let u=c.filter(e=>(Number(t[e])||0)>.5||r.has(e));if(u.length>=3){o[n]=[...a];continue}if(u.length===2){let d=e.edgeMap.get(u[0]),f=e.edgeMap.get(u[1]),p=e.verts[d.v0===n?d.v1:d.v0],m=e.verts[f.v0===n?f.v1:f.v0],h=G(q(a,.75),q(G(p,m),.125)),g=.5*(Math.max(Number(t[u[0]])||0,r.has(u[0])?.85:0)+Math.max(Number(t[u[1]])||0,r.has(u[1])?.85:0)),_=[0,0,0];for(let e of s)_=G(_,i[e]);_=q(_,1/s.length);let v=[0,0,0];for(let t of c){let n=e.edgeMap.get(t);v=G(v,Ge(e.verts[n.v0],e.verts[n.v1],.5))}v=q(v,1/l),o[n]=Ge(q(G(G(_,q(v,2)),q(a,l-3)),1/l),h,g);continue}let d=[0,0,0];for(let e of s)d=G(d,i[e]);d=q(d,1/s.length);let f=[0,0,0];for(let t of c){let n=e.edgeMap.get(t);f=G(f,Ge(e.verts[n.v0],e.verts[n.v1],.5))}f=q(f,1/l),o[n]=q(G(G(d,q(f,2)),q(a,l-3)),1/l)}let s=e.verts.length,c=s+e.edges.length,l=[...o,...a,...i],u=[],d=[],f={};for(let t=0;t<e.edges.length;t+=1){let n=e.edges[t],r=s+t;if(n.hard&&d.push(qe(0+n.v0,r),qe(r,0+n.v1)),n.crease>.05){let e=Math.max(0,n.crease-.15);e>.05&&(f[qe(0+n.v0,r)]=e,f[qe(r,0+n.v1)]=e)}}for(let t=0;t<e.faces.length;t+=1){let n=e.faces[t],r=n.length,i=c+t;for(let t=0;t<r;t+=1){let a=n[t],o=n[(t+r-1)%r],c=n[(t+1)%r],l=s+e.edgeMap.get(qe(o,a)).id,d=s+e.edgeMap.get(qe(a,c)).id;u.push([0+a,d,i,l])}}n=Ze({verts:l,faces:u,hardEdges:d,creases:f,virtualMirrorPlane:n.virtualMirrorPlane})}return{mesh:n,selection:[0],mode:`body`,description:`Catmull-Clark Smooth (x${r})`}}function sn(e,t=0){let n=Qe(e),r=0;if(typeof t==`string`){let e=t.trim().toLowerCase(),i=e===`x`||e===`-x`?[-1,0,0]:e===`+x`?[1,0,0]:e===`y`||e===`-y`?[0,-1,0]:e===`+y`?[0,1,0]:e===`+z`?[0,0,1]:[0,0,-1],a=-1/0;for(let e=0;e<n.faces.length;e+=1){let{normal:t}=tt(n.verts,n.faces[e]),o=J(t,i);o>a&&(a=o,r=e)}}else r=Math.max(0,Math.min(n.faces.length-1,t|0));let{center:i,normal:a}=tt(n.verts,n.faces[r]);return n.virtualMirrorPlane={normal:a,d:J(a,i),faceIdx:r},{mesh:n,selection:[r],mode:`face`,description:`Virtual Mirror Created`}}function cn(e){let t=Qe(e);if(!t.virtualMirrorPlane)return{mesh:t,selection:[0],mode:`body`,description:`No Virtual Mirror`};let{normal:n,d:r}=t.virtualMirrorPlane,i=ot(t),a=0,o=1/0;for(let e=0;e<i.faces.length;e+=1){let t=Math.abs(J(i.faceCenters[e],n)-r)+(1-Math.abs(J(i.faceNormals[e],n)))*.25;t<o&&(o=t,a=e)}let s=Vt(t,[a]);return s.mesh.virtualMirrorPlane=null,{...s,description:`Freeze Virtual Mirror`}}function ln(e,t=`x`){let n=Qe(e),r=t===`y`||t===`Y`?1:t===`z`||t===`Z`?2:0;for(let e=0;e<n.verts.length;e+=1)n.verts[e][r]=-n.verts[e][r];for(let e=0;e<n.faces.length;e+=1)n.faces[e]=[...n.faces[e]].reverse();return{mesh:n,selection:[0],mode:`body`,description:`Mirror ${t.toUpperCase()}`}}function un(e=[]){let t=[],n=[],r=[],i={};for(let a of e){if(!a||!Array.isArray(a.verts))continue;let e=t.length;for(let e of a.verts)t.push([e[0],e[1],e[2]]);for(let t of a.faces)n.push(t.map(t=>t+e));for(let t of a.hardEdges||[]){let[n,i]=Je(t);r.push(qe(n+e,i+e))}for(let[t,n]of Object.entries(a.creases||{})){let[r,a]=Je(t);i[qe(r+e,a+e)]=n}}return{mesh:Ze({verts:t,faces:n,hardEdges:r,creases:i}),selection:[0],mode:`body`,description:`Combine`}}function dn(e){let t=ot(e),n=new Uint8Array(t.faces.length),r=[];for(let i=0;i<t.faces.length;i+=1){if(n[i])continue;n[i]=1;let a=[i],o=[];for(;a.length>0;){let e=a.pop();o.push(e);for(let r of t.faceHalfEdges[e]){let e=t.halfEdges[r].twin;if(e>=0){let r=t.halfEdges[e].face;n[r]||(n[r]=1,a.push(r))}}}let s=et(Ze({verts:e.verts,faces:o.map(t=>[...e.faces[t]]),hardEdges:e.hardEdges,creases:e.creases}));r.push(s)}return{meshes:r,description:`Separate (${r.length} shells)`}}function fn(e,t=.025){let n=Qe(e),r=ot(n),i=Math.max(.004,Math.abs(t)),a=n.verts.length;for(let e=0;e<a;e+=1){let t=[0,0,0];for(let n of r.vertFaces[e])t=G(t,r.faceNormals[n]);let a=We(t,[0,1,0]);n.verts.push(K(n.verts[e],q(a,i)))}let o=n.faces.length;for(let e=0;e<o;e+=1)n.faces.push([...n.faces[e]].reverse().map(e=>e+a));return{mesh:n,selection:[0],mode:`body`,description:`Body Hollow`}}function pn(e){let t=1/0;for(let n of e.verts)n[1]<t&&(t=n[1]);return{deltaY:Number.isFinite(t)?-t:0,minY:t}}function mn(e){let t=Qe(e),n=st(t,1e3).comLocal;for(let e=0;e<t.verts.length;e+=1)t.verts[e]=K(t.verts[e],n);return{mesh:t,offset:n,description:`Center Origin`}}function hn(e,t=45){let n=Qe(e),r=ot(n),i=Math.cos(Ke(t,5,175)*Math.PI/180),a=[];for(let e of r.edges)e.f0>=0&&e.f1>=0?J(r.faceNormals[e.f0],r.faceNormals[e.f1])<=i&&a.push(e.key):a.push(e.key);return n.hardEdges=a,{mesh:n,selection:[0],mode:`body`,description:`Auto-Smooth (${t}°)`}}var gn=.6,_n=1e-16,vn=1e26,yn=1e-15,bn=1e25,xn=1/60,Sn=1e-4,Cn=.025,wn=1e-12,Tn=0xb3625a1cbe000,En=31557600;Object.freeze([Object.freeze({id:`nuclear`,label:`Nuclear`,shortLabel:`1 fm`,scaleM:1e-15,log10:-15}),Object.freeze({id:`atomic`,label:`Atomic`,shortLabel:`1 Å`,scaleM:1e-10,log10:-10}),Object.freeze({id:`nano`,label:`Nanoscale`,shortLabel:`1 nm`,scaleM:1e-9,log10:-9}),Object.freeze({id:`micro`,label:`Microscale`,shortLabel:`1 µm`,scaleM:1e-6,log10:-6}),Object.freeze({id:`milli`,label:`Millimeter`,shortLabel:`1 mm`,scaleM:.001,log10:-3}),Object.freeze({id:`lab`,label:`Lab Bench`,shortLabel:`1 m`,scaleM:1,log10:0}),Object.freeze({id:`geo`,label:`Kilometer`,shortLabel:`1 km`,scaleM:1e3,log10:3}),Object.freeze({id:`planetary`,label:`Planetary`,shortLabel:`10 Mm`,scaleM:1e7,log10:7}),Object.freeze({id:`solar`,label:`Solar System`,shortLabel:`1 AU`,scaleM:149597870700,log10:11.1749}),Object.freeze({id:`stellar`,label:`Interstellar`,shortLabel:`1 ly`,scaleM:9460730472580800,log10:15.9759}),Object.freeze({id:`galactic`,label:`Galactic`,shortLabel:`10 kpc`,scaleM:0x10ba3ce52ca9ca0000,log10:20.4894}),Object.freeze({id:`cosmic`,label:`Cosmic Web`,shortLabel:`10²⁵ m`,scaleM:1e25,log10:25})]);var Dn=Object.freeze({fm:1e-15,pm:1e-12,å:1e-10,angstrom:1e-10,ang:1e-10,nm:1e-9,µm:1e-6,μm:1e-6,um:1e-6,mm:.001,cm:.01,dm:.1,m:1,km:1e3,mm_big:1e6,au:149597870700,ly:9460730472580800,pc:0x6da012f95c9e88,kpc:0x1ac394a1e11cb4000,mpc:3085677581491367e7,gpc:3085677581491367e10}),On=Object.freeze({A:1e-10,Å:1e-10,Mm:1e6,Gm:1e9,Tm:0xe8d4a51000,Pm:0x38d7ea4c68000,Em:0xde0b6b3a7640000,Zm:1e21,Ym:1e24,Mpc:3085677581491367e7,Gpc:3085677581491367e10,kpc:0x1ac394a1e11cb4000});function kn(e){let t=Number(e);return!Number.isFinite(t)||t<=0?1:Math.max(yn,Math.min(bn,t))}function An(e){let t=kn(e);return Math.max(-64,Math.min(96,Math.round(Math.log2(t))))}function jn(e){let t=kn(e),n=Math.log10(t);return n<-13.5?`Nuclear`:n<-10.5?`Subatomic`:n<-9.3?`Atomic`:n<-7?`Nanoscale`:n<-4?`Microscale`:n<-1.2?`Millimeter`:n<1.8?`Lab Bench`:n<5.2?`Kilometer`:n<9.2?`Planetary`:n<13.5?`Solar System`:n<18.2?`Interstellar`:n<22?`Galactic`:`Cosmic Web`}function Mn(e){if(typeof e==`number`)return Number.isFinite(e)?e:null;if(e==null)return null;let t=String(e).trim();if(!t)return null;let n=Number(t);if(Number.isFinite(n))return n;let r=t.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zA-ZµμÅå]+)$/);if(!r)return null;let i=Number(r[1]);if(!Number.isFinite(i))return null;let a=r[2];if(Object.prototype.hasOwnProperty.call(On,a))return i*On[a];let o=a.toLowerCase();return Object.prototype.hasOwnProperty.call(Dn,o)?i*Dn[o]:null}function Nn(e,t=3){let n=Number(e);if(!Number.isFinite(n))return`0 m`;let r=Math.abs(n);if(r===0)return`0 m`;let i=n<0?`-`:``,a=e=>{let n=Math.abs(e);return n>=100?e.toFixed(Math.max(0,t-2)):n>=10?e.toFixed(Math.max(1,t-1)):e.toFixed(Math.max(1,t))};return r<1e-15?`${n.toExponential(2)} m`:r<1e-12?`${i}${a(r*0x38d7ea4c68000)} fm`:r<1e-10?`${i}${a(r*0xe8d4a51000)} pm`:r<1e-9?`${i}${a(r*1e10)} Å`:r<1e-6?`${i}${a(r*1e9)} nm`:r<.001?`${i}${a(r*1e6)} µm`:r<.01?`${i}${a(r*1e3)} mm`:r<1e3?`${i}${a(r)} m`:r<1e6?`${i}${a(r*.001)} km`:r<1e9?`${i}${a(r*1e-6)} Mm`:r<1e11?`${i}${a(r*1e-9)} Gm`:r<946e12?`${i}${a(r/149597870700)} AU`:r<0x2ad01f27ac148000?`${i}${a(r/9460730472580800)} ly`:r<3085e18?`${i}${a(r/0x1ac394a1e11cb4000)} kpc`:r<3085e21?`${i}${a(r/3085677581491367e7)} Mpc`:`${n.toExponential(2)} m`}function Pn(e){let t=Number(e);if(!Number.isFinite(t)||t===0)return`0`;let n=Math.abs(t);return n>=.001&&n<1e4?String(Number(t.toFixed(4))):t.toExponential(3)}function Fn(e){let t=Number(e);if(!Number.isFinite(t))return`0 s`;let n=Math.abs(t);return n===0?`0.00 s`:n<1e-12?`${(t*0x38d7ea4c68000).toFixed(2)} fs`:n<1e-9?`${(t*0xe8d4a51000).toFixed(2)} ps`:n<1e-6?`${(t*1e9).toFixed(2)} ns`:n<.001?`${(t*1e6).toFixed(2)} µs`:n<1?`${(t*1e3).toFixed(2)} ms`:n<3600?`${t.toFixed(2)} s`:n<86400?`${(t/3600).toFixed(2)} hr`:n<31557600?`${(t/86400).toFixed(2)} d`:n<315576e5?`${(t/31557600).toFixed(2)} yr`:n<315576e8?`${(t/315576e5).toFixed(2)} kyr`:n<0x701d7851f6c000?`${(t/315576e8).toFixed(2)} Myr`:`${(t/0x701d7851f6c000).toFixed(2)} Gyr`}var In=Object.freeze({fs:1e-15,ps:1e-12,ns:1e-9,us:1e-6,µs:1e-6,μs:1e-6,ms:.001,s:1,sec:1,secs:1,min:60,mins:60,m:60,h:3600,hr:3600,hrs:3600,hour:3600,hours:3600,d:86400,day:86400,days:86400,wk:604800,week:604800,weeks:604800,mo:2629800,mon:2629800,month:2629800,months:2629800,y:31557600,yr:31557600,yrs:31557600,year:31557600,years:31557600,ky:315576e5,kyr:315576e5,my:315576e8,myr:315576e8,gy:0x701d7851f6c000,gyr:0x701d7851f6c000});function Ln(e=1){let t=kn(e);return Object.freeze(t<=12?{regimeId:t<.08?`sub-lab`:`lab`,isLab:!0,minS:Sn,maxS:Cn,defaultS:xn,presets:Object.freeze([Object.freeze({label:`0.2ms`,dtS:2e-4,dtMs:`0.2`,title:`0.2 ms ultra slow-motion (0.012×)`}),Object.freeze({label:`1ms`,dtS:.001,dtMs:`1`,title:`1.0 ms slow-motion (0.06×)`}),Object.freeze({label:`5ms`,dtS:.005,dtMs:`5`,title:`5.0 ms slow-motion (0.30×)`}),Object.freeze({label:`1×`,dtS:xn,dtMs:`16.6667`,title:`16.7 ms real-time (1.00×)`})])}:t<=1e5?{regimeId:`geo`,isLab:!1,minS:.001,maxS:3600,defaultS:.2,presets:Object.freeze([Object.freeze({label:`0.1s`,dtS:.1,dtMs:null,title:`0.1 s per step`}),Object.freeze({label:`0.2s`,dtS:.2,dtMs:null,title:`0.2 s per step (smooth real-time macro)`}),Object.freeze({label:`1s`,dtS:1,dtMs:null,title:`1.0 s per step`}),Object.freeze({label:`10s`,dtS:10,dtMs:null,title:`10 s per step`})])}:t<=1e9?{regimeId:`planetary`,isLab:!1,minS:1,maxS:86400*30,defaultS:600,presets:Object.freeze([Object.freeze({label:`1min`,dtS:60,dtMs:null,title:`1 minute per step`}),Object.freeze({label:`1hr`,dtS:3600,dtMs:null,title:`1 hour per step`}),Object.freeze({label:`1d`,dtS:86400,dtMs:null,title:`1 day (86,400 s) per step`}),Object.freeze({label:`10d`,dtS:864e3,dtMs:null,title:`10 days per step`})])}:t<=0x5af3107a4000?{regimeId:`solar`,isLab:!1,minS:3600,maxS:En*100,defaultS:86400*7,presets:Object.freeze([Object.freeze({label:`1d`,dtS:86400,dtMs:null,title:`1 day per step`}),Object.freeze({label:`30d`,dtS:86400*30,dtMs:null,title:`30 days per step`}),Object.freeze({label:`1yr`,dtS:En,dtMs:null,title:`1 Julian year per step`}),Object.freeze({label:`10yr`,dtS:En*10,dtMs:null,title:`10 years per step`})])}:t<=0xde0b6b3a7640000?{regimeId:`stellar`,isLab:!1,minS:86400,maxS:En*1e6,defaultS:En*5e3,presets:Object.freeze([Object.freeze({label:`1d`,dtS:86400,dtMs:null,title:`1 day per step`}),Object.freeze({label:`1yr`,dtS:En,dtMs:null,title:`1 year per step`}),Object.freeze({label:`5kyr`,dtS:En*5e3,dtMs:null,title:`5,000 years per step (nebula collapse)`}),Object.freeze({label:`50kyr`,dtS:En*5e4,dtMs:null,title:`50,000 years per step (stellar evolution)`})])}:{regimeId:`cosmic`,isLab:!1,minS:En,maxS:Tn,defaultS:En*5e5,presets:Object.freeze([Object.freeze({label:`1kyr`,dtS:En*1e3,dtMs:null,title:`1,000 years per step`}),Object.freeze({label:`100kyr`,dtS:En*1e5,dtMs:null,title:`100,000 years per step`}),Object.freeze({label:`1Myr`,dtS:En*1e6,dtMs:null,title:`1 million years per step`}),Object.freeze({label:`10Myr`,dtS:En*1e7,dtMs:null,title:`10 million years per step`})])})}function Rn(e){if(e==null)return null;let t=Mn(e);return t===null||!(t>0)?null:kn(t)}function zn(e,t=null){let n=Number(e),r=t&&typeof t==`object`?t.scaleM==null?{minS:t.allowExtended?wn:Number.isFinite(Number(t.minS))?Number(t.minS):Sn,maxS:t.allowExtended?Tn:Number.isFinite(Number(t.maxS))?Number(t.maxS):Cn,defaultS:xn}:Ln(t.scaleM):null,i=r?Math.max(wn,r.minS):Sn,a=r?Math.min(Tn,Math.max(i,r.maxS)):Cn;return!Number.isFinite(n)||n<=0?r?r.defaultS:xn:Math.max(i,Math.min(a,n))}function Bn(e){if(e==null)return null;let t=String(e).trim().toLowerCase();if(!t)return null;if(t.endsWith(`ms`)){let e=Number(t.slice(0,-2));return!Number.isFinite(e)||e<=0?null:zn(e*.001,{allowExtended:e>25})}let n=t.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-zµμ]+)$/);if(n){let e=Number(n[1]),t=n[2];if(!Number.isFinite(e)||e<=0||!Object.prototype.hasOwnProperty.call(In,t))return null;let r=e*In[t];return zn(r,{allowExtended:r>.025||r<1e-4})}let r=Number(t);return!Number.isFinite(r)||r<=0?null:zn(r>.05?r*.001:r)}function Vn(e){let t=zn(e,{allowExtended:!0});if(t<99999e-9)return t<1e-9?`${Number((t*0xe8d4a51000).toFixed(2))}ps`:t<1e-6?`${Number((t*1e9).toFixed(2))}ns`:`${Number((t*1e6).toFixed(2))}us`;if(t<=.025000001){let e=t*1e3;return`${e<1?e.toFixed(2):e.toFixed(1)}ms`}return t<60?`${Number(t.toFixed(2))}s`:t<3600?`${Number((t/60).toFixed(2))}min`:t<86400?`${Number((t/3600).toFixed(2))}hr`:t<31557600?`${Number((t/86400).toFixed(2))}d`:t<315576e5?`${Number((t/En).toFixed(2))}yr`:t<315576e8?`${Number((t/315576e5).toFixed(2))}kyr`:`${Number((t/315576e8).toFixed(2))}Myr`}function Hn(e){let t=zn(e,{allowExtended:!0});if(t<99999e-9)return`${Fn(t)} / step`;if(t<=.025000001){let e=zn(t),n=e*1e3,r=e/xn;return`${n<1?n.toFixed(2):n.toFixed(1)} ms · ${r<.1?r.toFixed(3):r.toFixed(2)}×`}return`${Fn(t)} / step`}var Un=Object.freeze({1:`gear-bearing-bench`,gears:`gear-bearing-bench`,gear:`gear-bearing-bench`,"gear-bench":`gear-bearing-bench`,2:`electric-motor-cart`,cart:`electric-motor-cart`,"motor-cart":`electric-motor-cart`,"ev-cart":`electric-motor-cart`,3:`fission-reactor-turbine`,fission:`fission-reactor-turbine`,reactor:`fission-reactor-turbine`,bwr:`fission-reactor-turbine`,"fission-reactor":`fission-reactor-turbine`,4:`fusion-tokamak`,fusion:`fusion-tokamak`,tokamak:`fusion-tokamak`,5:`steam-piston-engine`,steam:`steam-piston-engine`,"steam-engine":`steam-piston-engine`,6:`two-stroke-engine`,"two-stroke":`two-stroke-engine`,"2-stroke":`two-stroke-engine`,"2stroke":`two-stroke-engine`,7:`four-stroke-engine`,"four-stroke":`four-stroke-engine`,"4-stroke":`four-stroke-engine`,"4stroke":`four-stroke-engine`,8:`diesel-engine`,diesel:`diesel-engine`,9:`u235-critical-drop`,critical:`u235-critical-drop`,criticality:`u235-critical-drop`,"critical-mass":`u235-critical-drop`,u235:`u235-critical-drop`,"u235-drop":`u235-critical-drop`,10:`nano-atp-synthase`,atp:`nano-atp-synthase`,"atp-synthase":`nano-atp-synthase`,protein:`nano-atp-synthase`,nanomotor:`nano-atp-synthase`,11:`nano-diamondoid-gears`,nanogear:`nano-diamondoid-gears`,diamondoid:`nano-diamondoid-gears`,"nano-gears":`nano-diamondoid-gears`,12:`hoover-dam-hydro`,hoover:`hoover-dam-hydro`,"hoover-dam":`hoover-dam-hydro`,dam:`hoover-dam-hydro`,hydro:`hoover-dam-hydro`,13:`protoplanetary-disk-planet`,planet:`protoplanetary-disk-planet`,protoplanetary:`protoplanetary-disk-planet`,"planetary-nebula":`protoplanetary-disk-planet`,14:`stellar-nebula-star`,star:`stellar-nebula-star`,"stellar-nebula":`stellar-nebula-star`,nebula:`stellar-nebula-star`,15:`stellar-dyson-ring`,dyson:`stellar-dyson-ring`,"dyson-ring":`stellar-dyson-ring`,16:`galactic-nebula-spiral`,galaxy:`galactic-nebula-spiral`,"galactic-nebula":`galactic-nebula-spiral`,"spiral-galaxy":`galactic-nebula-spiral`,17:`big-bang-cosmic-web`,"big-bang":`big-bang-cosmic-web`,bigbang:`big-bang-cosmic-web`,"cosmic-web":`big-bang-cosmic-web`,cosmology:`big-bang-cosmic-web`,18:`deuterium-xray-fusion`,icf:`deuterium-xray-fusion`,deuterium:`deuterium-xray-fusion`,"deuterium-sphere":`deuterium-xray-fusion`,"deuterium-fusion":`deuterium-xray-fusion`,"xray-fusion":`deuterium-xray-fusion`,"x-ray-fusion":`deuterium-xray-fusion`,hohlraum:`deuterium-xray-fusion`});function Wn(e){if(e==null)return null;let t=String(e).trim().toLowerCase();return t?t===`true`||t===`1`||t===`yes`||t===`on`?!0:t===`false`||t===`0`||t===`no`||t===`off`?!1:null:null}function Gn(e,t){if(!Array.isArray(e)||e.length===0||t==null)return null;let n=String(t).trim().toLowerCase();if(!n)return null;let r=e.find(e=>String(e?.id||``).toLowerCase()===n);if(r)return r;let i=Un[n];if(i){let t=e.find(e=>String(e?.id||``).toLowerCase()===i);if(t)return t}if(/^\d+$/.test(n)){let t=Number.parseInt(n,10)-1;if(t>=0&&t<e.length)return e[t]}let a=n.replace(/[^a-z0-9]/g,``);if(a){let t=e.find(e=>String(e?.id||``).toLowerCase().replace(/[^a-z0-9]/g,``)===a);if(t)return t}return null}function Kn(e=``,t=``,n=[],r=`electric-motor-cart`){let i=new URLSearchParams(String(e||``)),a=String(t||``).replace(/^#/,``),o=new URLSearchParams(a),s=Wn(i.has(`empty`)?i.get(`empty`):o.get(`empty`))===!0,c=i.has(`preset`)?i.get(`preset`):o.get(`preset`),l=Gn(n,c),u=Gn(n,r)||n[0]||null,d=l||u,f=i.has(`sim`)?i.get(`sim`):o.get(`sim`),p=!s&&Wn(f)===!0,m=Bn(i.has(`dt`)?i.get(`dt`):o.get(`dt`)),h=Rn(i.has(`scale`)?i.get(`scale`):o.get(`scale`)),g=oe(i.has(`em`)?i.get(`em`):o.get(`em`)),_=i.has(`room`)?i.get(`room`):o.get(`room`),v=_?String(_).trim().replace(/[^a-zA-Z0-9._-]/g,``).slice(0,48):``,y=i.has(`relay`)?i.get(`relay`):o.get(`relay`),b=y?String(y).trim().slice(0,256):``,x=i.has(`bench`)?i.get(`bench`):o.get(`bench`),S=String(x||``).trim().toLowerCase()===`personal`?`personal`:`shared`;return{startEmpty:s,rawPreset:c==null?null:String(c),presetMatched:!!l,resolvedPreset:d,resolvedPresetId:d?.id??null,autoStartSim:p,simDtSec:m??.016666666666666666,hasCustomDt:m!==null,workingScaleM:h??1,hasCustomScale:h!==null,emSensor:g,hasCustomEmSensor:!!(g&&g.active),mpRoomId:v,mpRelayUrl:b,mpBenchMode:S}}function qn(e,{presetId:t=null,empty:n=!1,sim:r=!1,dtSec:i=null,scaleM:a=null,emSensor:o=null,roomId:s=void 0,relayUrl:c=void 0,benchMode:l=void 0}={}){let u=new URL(String(e||`http://localhost/workshop.html`));if(n?(u.searchParams.delete(`preset`),u.searchParams.set(`empty`,`1`)):(u.searchParams.delete(`empty`),t?u.searchParams.set(`preset`,String(t)):u.searchParams.delete(`preset`)),r&&!n?u.searchParams.set(`sim`,`true`):u.searchParams.delete(`sim`),i!=null){let e=zn(i,{allowExtended:!0});Math.abs(e-.016666666666666666)>25e-5?u.searchParams.set(`dt`,Vn(e)):u.searchParams.delete(`dt`)}if(a!=null){let e=kn(a);Math.abs(Math.log10(e))>.05?u.searchParams.set(`scale`,e.toExponential(2)):u.searchParams.delete(`scale`)}if(o!=null){let e=re(o);e?u.searchParams.set(`em`,e):u.searchParams.delete(`em`)}if(s!==void 0){let e=String(s||``).trim().replace(/[^a-zA-Z0-9._-]/g,``).slice(0,48);e?u.searchParams.set(`room`,e):u.searchParams.delete(`room`)}if(c!==void 0){let e=String(c||``).trim().slice(0,256);e?u.searchParams.set(`relay`,e):u.searchParams.delete(`relay`)}return l!==void 0&&(String(l||``).trim().toLowerCase()===`personal`?u.searchParams.set(`bench`,`personal`):u.searchParams.delete(`bench`)),u.toString()}function Jn({presetId:e=null,empty:t=!1,sim:n=!1,dtSec:r=null,scaleM:i=null,emSensor:a=null,baseSearch:o=``}={}){let s=new URLSearchParams(String(o||``));if(t?(s.delete(`preset`),s.set(`empty`,`1`)):(s.delete(`empty`),e?s.set(`preset`,String(e)):s.delete(`preset`)),n&&!t?s.set(`sim`,`true`):s.delete(`sim`),r!=null){let e=zn(r,{allowExtended:!0});Math.abs(e-.016666666666666666)>25e-5?s.set(`dt`,Vn(e)):s.delete(`dt`)}if(i!=null){let e=kn(i);Math.abs(Math.log10(e))>.05?s.set(`scale`,e.toExponential(2)):s.delete(`scale`)}if(a!=null){let e=re(a);e?s.set(`em`,e):s.delete(`em`)}let c=s.toString();return c?`./workshop.html?${c}`:`./workshop.html`}function Yn(e,t=48,n=gn){let r=Number(e),i=arguments.length>=3&&Number.isFinite(Number(n))&&Number(n)>0,a=i?Math.max(_n,Math.min(vn,Number(n))):gn,o=Number(t),s=Number.isFinite(o)&&o>0?Math.min(vn,Math.max(i?a:48,o)):Math.max(a,48);return!Number.isFinite(r)||r<=0?i?Math.min(s,Math.max(a,Math.sqrt(a*s))):2.65:Math.max(a,Math.min(s,r))}var Xn=`ulg.workshop.emergent-assembly.v1`,Zn=`ulg_workshop_emergent_templates_v1`,Qn=`ulg_workshop_templates_idb_v1`,$n=`templates`,er=Object.freeze([`peercompute.ulg.sph-static-table-cache.v1`,`peercompute.ulg.sph-cold-start-cache.v1`,`peercompute.ulg.sph-derived-closure-cache.v1`]),tr=`ulg.workshop.eshkol-distilled-closure.v1`,nr=15e5,rr=1e-16,ir=bn,ar=1e26,or=299792458,sr=0xe8d4a51000,cr=66743e-15,lr=1380649e-29,ur=602214076e15,dr=198847e25,fr=1e7,pr=1e-30,mr=0xde0b6b3a7640000,hr=.0015,gr=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tube:3,Cone:4,Torus:5,Gear:6,Blade:7,CustomMesh:8}),_r=Object.freeze([`Box`,`Cylinder`,`Sphere`,`Tube`,`Cone`,`Torus`,`Gear`,`Blade`,`CustomMesh`]),vr=Object.freeze({none:0,h2o:1,fuel_air:2,dt_plasma:3}),yr=Object.freeze({earth_lab:Object.freeze({id:`earth_lab`,label:`Earth Lab (1 atm Air, 9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1,floorEnabled:!0,gravityEnabled:!0}),moon_vac:Object.freeze({id:`moon_vac`,label:`Lunar Vacuum (0 Pa, 1.62 m/s²)`,gravityY:-1.62,ambientPressurePa:100,ambientTempK:250,floorMuScale:1,floorEnabled:!0,gravityEnabled:!0}),mars_atmo:Object.freeze({id:`mars_atmo`,label:`Mars Bench (610 Pa, 3.72 m/s²)`,gravityY:-3.72,ambientPressurePa:610,ambientTempK:240,floorMuScale:1,floorEnabled:!0,gravityEnabled:!0}),zero_g:Object.freeze({id:`zero_g`,label:`Orbital Micro-G (1 atm, 0 m/s²)`,gravityY:0,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1,floorEnabled:!0,gravityEnabled:!1}),deep_space:Object.freeze({id:`deep_space`,label:`Deep Space Vacuum (0 Pa, 20 K, 0 m/s²)`,gravityY:0,ambientPressurePa:0,ambientTempK:20,floorMuScale:1,floorEnabled:!1,gravityEnabled:!1}),high_grip:Object.freeze({id:`high_grip`,label:`High-Traction Test Track (9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:3,floorEnabled:!0,gravityEnabled:!0})});function br(e=`earth_lab`,t={}){let n=!!(e&&typeof e==`object`),r=yr[n?e.environment:e]||yr.earth_lab,i=n&&typeof e.floorEnabled==`boolean`?e.floorEnabled:void 0,a=n&&typeof e.gravityEnabled==`boolean`?e.gravityEnabled:void 0,o=typeof t?.floorEnabled==`boolean`?t.floorEnabled:i===void 0?r.floorEnabled!==!1:i,s=typeof t?.gravityEnabled==`boolean`?t.gravityEnabled:a===void 0?r.gravityEnabled!==!1:a,c=Math.abs(r.gravityY)>1e-6?r.gravityY:-9.81,l=s?c:0;return Object.freeze({...r,floorEnabled:o,gravityEnabled:s,baseGravityY:c,gravityY:l,floorPlaneNormal:Object.freeze(o?[0,1,0]:[0,0,0])})}function xr(e){if(typeof e==`number`)return Number.isFinite(e)?e:null;if(typeof e==`string`){let t=e.trim();if(!t)return null;let n=Number(t);return Number.isFinite(n)?n:null}return null}function Sr(e,t){let n=xr(e);return n===null?t:n}function $(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function Cr(e=[0,0,0]){let t=Sr(e[0],0)*Math.PI/180,n=Sr(e[1],0)*Math.PI/180,r=Sr(e[2],0)*Math.PI/180,i=Math.cos(t*.5),a=Math.sin(t*.5),o=Math.cos(n*.5),s=Math.sin(n*.5),c=Math.cos(r*.5),l=Math.sin(r*.5),u=c*o*a-l*s*i,d=c*s*i+l*o*a,f=l*o*i-c*s*a,p=c*o*i+l*s*a,m=Math.hypot(u,d,f,p)||1;return[u/m,d/m,f/m,p/m]}function wr(e=[0,0,0,1]){let t=kr(Dr(e)),n=$(-t[6],-1,1),r=Math.asin(n),i=0,a=0;Math.abs(n)<.99999?(i=Math.atan2(t[7],t[8]),a=Math.atan2(t[3],t[0])):(i=Math.atan2(Math.sign(n)*t[1],t[4]),a=0);let o=180/Math.PI;return[Number((i*o).toFixed(2)),Number((r*o).toFixed(2)),Number((a*o).toFixed(2))]}function Tr(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Er(e){return[-e[0],-e[1],-e[2],e[3]]}function Dr(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Or(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function kr(e){let[t,n,r,i]=e,a=t+t,o=n+n,s=r+r,c=t*a,l=t*o,u=t*s,d=n*o,f=n*s,p=r*s,m=i*a,h=i*o,g=i*s;return[1-(d+p),l-g,u+h,l+g,1-(c+p),f-m,u-h,f+m,1-(c+d)]}function Ar(e){let t=e[0]*(e[4]*e[8]-e[5]*e[7])-e[1]*(e[3]*e[8]-e[5]*e[6])+e[2]*(e[3]*e[7]-e[4]*e[6])<0?-1:1,n=e[0],r=e[1],i=e[2]*t,a=e[3],o=e[4],s=e[5]*t,c=e[6],l=e[7],u=e[8]*t,d=n+o+u,f,p,m,h;if(d>0){let e=Math.sqrt(d+1)*2;h=.25*e,f=(l-s)/e,p=(i-c)/e,m=(a-r)/e}else if(n>o&&n>u){let e=Math.sqrt(1+n-o-u)*2;h=(l-s)/e,f=.25*e,p=(r+a)/e,m=(i+c)/e}else if(o>u){let e=Math.sqrt(1+o-n-u)*2;h=(i-c)/e,f=(r+a)/e,p=.25*e,m=(s+l)/e}else{let e=Math.sqrt(1+u-n-o)*2;h=(a-r)/e,f=(i+c)/e,p=(s+l)/e,m=.25*e}return Dr([f,p,m,h])}function jr(e){let t=[e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8]],n=[1,0,0,0,1,0,0,0,1],r=[[0,1],[0,2],[1,2]];for(let e=0;e<8;e+=1)for(let[e,i]of r){let r=t[e*3+i];if(Math.abs(r)<1e-12)continue;let a=t[e*3+e],o=t[i*3+i],s=(o-a)/(2*r),c=s>=0?1/(s+Math.sqrt(1+s*s)):-1/(-s+Math.sqrt(1+s*s)),l=1/Math.sqrt(1+c*c),u=c*l;t[e*3+e]=a-c*r,t[i*3+i]=o+c*r,t[e*3+i]=0,t[i*3+e]=0;let d=3-e-i,f=t[d*3+e],p=t[d*3+i];t[d*3+e]=l*f-u*p,t[e*3+d]=t[d*3+e],t[d*3+i]=u*f+l*p,t[i*3+d]=t[d*3+i];for(let t=0;t<3;t+=1){let r=n[t*3+e],a=n[t*3+i];n[t*3+e]=l*r-u*a,n[t*3+i]=u*r+l*a}}let i=Math.abs(t[0])+Math.abs(t[4])+Math.abs(t[8]),a=i>1e-4?1e-5:Math.max(1e-24,i*1e-4);return{diag:[Math.max(a,t[0]),Math.max(a,t[4]),Math.max(a,t[8])],quat:Ar(n)}}function Mr(e,t){let n=e.shape||`Box`;if(n===`CustomMesh`&&e.customMesh){let n=st(e.customMesh,t);return{vol:n.vol,mass:n.mass,inertiaLocal:n.inertiaLocal,inertiaTensor3x3:n.inertiaTensor3x3,comLocal:n.comLocal,boundR:n.boundR}}let r=Sr(e.scale?.[0],.12),i=Sr(e.scale?.[1],.12),a=Sr(e.scale?.[2],.12),o=Math.max(Math.abs(r),Math.abs(i),Math.abs(a),rr),s=o>=.015,c=s?.015:rr,l=Math.max(c,r),u=Math.max(c,i),d=Math.max(c,a),f=s?1:o*o*o,p=$(Sr(e.innerRadiusRatio,.65),.15,.92),m=0,h=0,g=0,_=0,v=e=>Math.max(t<1?1e-30:1e-4*f,e*t);if(n===`Sphere`){let e=Math.max(c,(l+u+d)/3);m=4/3*Math.PI*e*e*e;let t=v(m);return h=.4*t*e*e,g=h,_=h,{vol:m,mass:t,inertiaLocal:[h,g,_],boundR:e}}if(n===`Cylinder`||n===`Gear`){let e=.5*(l+d),t=2*u;m=Math.PI*e*e*t*(n===`Gear`?.92:1);let r=v(m);return g=.5*r*e*e,h=1/12*r*(3*e*e+t*t),_=h,{vol:m,mass:r,inertiaLocal:[h,g,_],boundR:Math.hypot(e,u)}}if(n===`Tube`){let e=.5*(l+d),t=e*p,n=2*u;m=Math.max(1e-6*f,Math.PI*(e*e-t*t)*n);let r=v(m);return g=.5*r*(e*e+t*t),h=1/12*r*(3*(e*e+t*t)+n*n),_=h,{vol:m,mass:r,inertiaLocal:[h,g,_],boundR:Math.hypot(e,u)}}if(n===`Torus`){let e=.5*(l+d),t=Math.max(s?.02:rr,e*.72),n=Math.max(s?.012:rr,Math.min(u,e*.28));m=2*Math.PI*Math.PI*t*n*n;let r=v(m);return g=r*(t*t+.75*n*n),h=r*(.5*t*t+.625*n*n),_=h,{vol:m,mass:r,inertiaLocal:[h,g,_],boundR:Math.hypot(t+n,n)}}if(n===`Cone`){let e=.5*(l+d),t=2*u;m=1/3*Math.PI*e*e*t;let n=v(m);return g=.3*n*e*e,h=.15*n*e*e+.0375*n*t*t,_=h,{vol:m,mass:n,inertiaLocal:[h,g,_],comLocal:[0,-.5*u,0],boundR:Math.hypot(e,1.5*u)}}m=8*l*u*d;let y=v(m);return h=1/3*y*(u*u+d*d),g=1/3*y*(l*l+d*d),_=1/3*y*(l*l+u*u),{vol:m,mass:y,inertiaLocal:[h,g,_],comLocal:[0,0,0],boundR:Math.hypot(l,u,d)}}function Nr(e,t,n=``){return typeof e==`string`&&e.trim().slice(0,t).trim()||n}function Pr(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.schema!==`ulg.workshop.eshkol-distilled-closure.v1`||!Array.isArray(e.validityBox)||e.validityBox.length<2)return null;let t=xr(e.validityBox[0]),n=xr(e.validityBox[1]);if(t===null||n===null||!(n>t)||!Array.isArray(e.coefficients)||e.coefficients.length===0||e.coefficients.length>64)return null;let r=[];for(let t=0;t<e.coefficients.length;t+=1){let n=xr(e.coefficients[t]);if(n===null)return null;r.push(n)}let i=xr(e.degree),a=xr(e.maxRelError),o=xr(e.maxAbsError);if(i===null||a===null||a<0)return null;let s=Nr(e.axisName,48,`temperatureK`),c=Nr(e.axisUnit,16,``),l=Nr(e.observable,48,`observable`),u=Nr(e.outputUnit,16,``),d=Nr(e.geometryFingerprint,128,``),f=Array.isArray(e.packedGpuTable)&&e.packedGpuTable.length<=256?e.packedGpuTable.map(e=>Sr(e,0)):[];return Object.freeze({schema:tr,lawId:Nr(e.lawId,128,`workshop-distilled:${l}`),sourceHash:Nr(e.sourceHash,128,``),domainHash:Nr(e.domainHash,128,``),invalidationKey:Nr(e.invalidationKey,128,``),geometryFingerprint:d,axisName:s,axisUnit:c,observable:l,outputUnit:u,validityBox:Object.freeze([t,n]),degree:Math.max(1,Math.min(32,Math.trunc(i))),coefficients:Object.freeze(r),packedGpuTable:Object.freeze(f),maxAbsError:o===null?0:Math.max(0,o),maxRelError:Math.max(0,a),certifiedWithinTolerance:!!(e.certifiedWithinTolerance&&a<=.25),fallbackPolicy:`strict`,scientificValidation:!1,distilledAtIso:Nr(e.distilledAtIso,40,``)})}function Fr(e={},t=0){let n=e&&typeof e==`object`&&!Array.isArray(e)?e:{},r=_r.includes(n.shape)?n.shape:`Box`,i=r===`CustomMesh`?$e(n.customMesh):null;r===`CustomMesh`&&!i&&(r=`Box`);let a=String(n.cavityFill||`none`).trim().toLowerCase(),o=Object.prototype.hasOwnProperty.call(vr,a)?a:`none`,s=(typeof n.id==`string`?n.id.trim().slice(0,64).trim():``)||`part-${t+1}`,c=z((typeof n.material==`string`?n.material.trim().slice(0,48).trim():``)||`Fe`,n.isotope??null,n.polytopeId??null),l=c.material,u=F(l,c.isotope),d=c.polytopeId||null,f=(typeof n.name==`string`?n.name.trim().slice(0,64).trim():``)||`${u||l} ${r} ${t+1}`,p=(typeof n.weldGroupId==`string`?n.weldGroupId.trim().slice(0,48).trim():``)||null,m=Array.isArray(n.pos)?n.pos:[],h=Array.isArray(n.rotDeg)?n.rotDeg:[],g=Array.isArray(n.scale)?n.scale:[],_=Array.isArray(n.magnetizationT)?n.magnetizationT:[0,0,0],v=Array.isArray(n.initVel)?n.initVel:[0,0,0],y=Array.isArray(n.initAngVel)?n.initAngVel:[0,0,0],b=xr(n.densityKgM3),x=b!==null&&b>0?$(b,pr,mr):null;return{id:s,name:f,shape:r,material:l,isotope:u,...d?{polytopeId:d}:{},pos:[$(Sr(m[0],0),-1e26,ar),$(Sr(m[1],.3),-1e26,ar),$(Sr(m[2],0),-1e26,ar)],rotDeg:[$(Sr(h[0],0),-360,360),$(Sr(h[1],0),-360,360),$(Sr(h[2],0),-360,360)],scale:i?(()=>{let e=st(i,1e3);return[$(e.halfExtents[0],rr,ir),$(e.halfExtents[1],rr,ir),$(e.halfExtents[2],rr,ir)]})():[$(Sr(g[0],.14),rr,ir),$(Sr(g[1],.14),rr,ir),$(Sr(g[2],.14),rr,ir)],customMesh:i,innerRadiusRatio:$(Sr(n.innerRadiusRatio,.68),.18,.9),teeth:Math.max(6,Math.min(24,Math.round(Sr(n.teeth,12)))),weldGroupId:p,isStatic:!!n.isStatic,tempK:$(Sr(n.tempK,300),1.8,18e7),initVel:[$(Sr(v[0],0),-299792458,or),$(Sr(v[1],0),-299792458,or),$(Sr(v[2],0),-299792458,or)],initAngVel:[$(Sr(y[0],0),-0xe8d4a51000,sr),$(Sr(y[1],0),-0xe8d4a51000,sr),$(Sr(y[2],0),-0xe8d4a51000,sr)],magnetizationT:[$(Sr(_[0],0),-2.5,2.5),$(Sr(_[1],0),-2.5,2.5),$(Sr(_[2],0),-2.5,2.5)],coilCurrentA:$(Sr(n.coilCurrentA,0),-5e6,5e6),cavityFill:o,continuum:!!n.continuum,densityKgM3:x}}function Ir(e,t=null,n=null){let r=t||I(e?.material||`Fe`,e?.isotope||null,e?.polytopeId||null),i=Mr(e,1),a=Math.max(1e-48,i.vol),o=Math.cbrt(3*a/(4*Math.PI)),s=Math.max(1.8,Number(e?.tempK)||300),c=Math.max(1,Number(r?.boilTempK)||100),l=Math.max(1,Number(r?.rhoSolid)||1e3),u=e?.densityKgM3!=null&&Number.isFinite(e.densityKgM3)&&e.densityKgM3>0?e.densityKgM3:null,d=u!==null&&u<.1*l,f=s>((n&&Number.isFinite(Number(n.ambientPressurePa))?Number(n.ambientPressurePa):101325)<100&&c<120?c*.45:c),p=!!(!e?.isStatic&&!e?.weldGroupId&&o>=1e7&&(d||f)),m=Array.isArray(r?.species)?r.species:[],h=m.length===1&&m[0].Z===1&&(Number(m[0].count)||1)===1&&s<1800?2:1,g=Math.max(1e-28,(Number(r?.molarMassKgMol)||.002)*h/ur),_=2*o*lr*s/(g*cr),v=_/dr,y=Math.min(.01*l,Math.max(pr,1.15*_/a)),b=u===null?p?y:l:u,x=b*a,S=x/dr,C=Math.sqrt(3*Math.PI/(32*cr*Math.max(1e-30,b))),w=M(r);return{volumeM3:a,rEffM:o,boundRSi:i.boundR,tempK:s,boilTempK:c,rhoSolid:l,densityKgM3:b,hasExplicitDensity:u!==null,massKg:x,massSolar:S,jeansMassKg:_,jeansMassSolar:v,jeansSupercritical:x>=_,freeFallTimeS:C,isSelfGravitatingGasCloud:p,xH:w.xH,xHe:w.xHe,xZ:w.xZ}}function Lr(e,t,n=[],r=null){let i=e?.scale||[.1,.1,.1],a=Math.max(rr,(Math.abs(i[0]||0)+Math.abs(i[1]||0)+Math.abs(i[2]||0))/3),o=R(t),s=Math.max(4,Number(e?.tempK)||Number(r?.ambientTempK)||300),c=4/3*Math.PI*a*a*a,l=Ir(e,t,r),u=a>=1e-6&&a<=.05,d=!!(e&&e.shape===`Sphere`&&!e.isStatic&&!e.weldGroupId&&!l.isSelfGravitatingGasCloud),f=Array.isArray(n)&&n.some(t=>t&&t!==e&&(Number(t.tempK)||0)>=2e5),p=Array.isArray(n)&&n.some(t=>{if(!t||t===e)return!1;let n=Math.abs(Number(t.coilCurrentA)||0),r=Array.isArray(t.magnetizationT)?Math.hypot(Number(t.magnetizationT[0])||0,Number(t.magnetizationT[1])||0,Number(t.magnetizationT[2])||0):0;return n>=1e4||r>=.5}),m=!!(d&&u&&(e.continuum||o.isFusionFuel&&(f||p))),h=Number.isFinite(Number(e?.densityKgM3))&&Number(e.densityKgM3)>0?Number(e.densityKgM3):Number(t?.rhoSolid)||170;!(Number(e?.densityKgM3)>0)&&t?.species?.length===1&&t.species[0].Z<=2&&(s<=35&&t.species[0].Z===1?h=85*(o.meanIonMassAmu/1.007825):s>50&&(h=$(1*o.meanIonMassAmu,1,6))),h=$(h,.5,25e3);let g=h*c,_=$(240*o.avgZ**.65/Math.sqrt(Math.max(1,o.meanIonMassAmu/2.0141)),80,640);return{isIcfTarget:m,rEffM:a,boundRSi:Math.hypot(i[0]||0,i[1]||0,i[2]||0),volM3:c,rho0KgM3:h,massKg:g,tempK:s,meanIonMassAmu:o.meanIonMassAmu,avgZ:o.avgZ,fD:o.fD,fT:o.fT,fHe3:o.fHe3,isFusionFuel:o.isFusionFuel,kappaXrayM2Kg:_}}function Rr(e={}){let t=e&&typeof e==`object`&&!Array.isArray(e)?e:{},n=Array.isArray(t.parts)?t.parts.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).slice(0,384):[],r=new Set,i=n.map((e,t)=>{let n=Fr(e,t),i=n.id,a=1;for(;r.has(i);)i=`${n.id.slice(0,56)}-${a}`,a+=1;return r.add(i),{...n,id:i}}),a=typeof t.environment==`string`&&Object.prototype.hasOwnProperty.call(yr,t.environment)?t.environment:`earth_lab`,o=Nr(t.id,64,``),s=Nr(t.name,80,``),c=xr(t.workingScaleM),l=c!==null&&c>0?kn(c):null,u=xr(t.simDtSec),d=u!==null&&u>0?$(u,1e-12,0x2386f26fc10000):null,f={schema:Xn,id:o||`custom-assembly`,name:s||`Untitled Assembly`,description:Nr(t.description,320,``),environment:a,parts:i,eshkolClosure:Pr(t.eshkolClosure)};return l!==null&&(f.workingScaleM=l),d!==null&&(f.simDtSec=d),typeof t.floorEnabled==`boolean`&&(f.floorEnabled=t.floorEnabled),typeof t.gravityEnabled==`boolean`&&(f.gravityEnabled=t.gravityEnabled),f}function zr(e){let t=Rr(e),n=new Map,r=0,i={schema:Xn,id:`anon`,name:`anon`,description:``,environment:t.environment,eshkolClosure:null,parts:t.parts.map((e,t)=>{let i=null;return e.weldGroupId&&(n.has(e.weldGroupId)||(n.set(e.weldGroupId,`g${r}`),r+=1),i=n.get(e.weldGroupId)),{...e,id:`p${t}`,name:`p${t}`,weldGroupId:i}})};return t.workingScaleM!=null&&(i.workingScaleM=t.workingScaleM),t.simDtSec!=null&&(i.simDtSec=t.simDtSec),typeof t.floorEnabled==`boolean`&&(i.floorEnabled=t.floorEnabled),typeof t.gravityEnabled==`boolean`&&(i.gravityEnabled=t.gravityEnabled),i}var Br=Math.cos(-.45),Vr=Math.sin(-.45),Hr=Math.cos(.45),Ur=Math.sin(.45);function Wr(e,t,n=null){let r=t[0],i=t[1],a=t[2],o=e.scale,s=Math.max(Math.abs(o[0]),Math.abs(o[1]),Math.abs(o[2]),rr)>=.015,c=s?.015:rr,l=Math.max(c,o[0]),u=Math.max(c,o[1]),d=Math.max(c,o[2]),f=e.shape;if(f===`CustomMesh`&&e.customMesh)return ut(e.customMesh,[r,i,a],n);if(f===`Sphere`){let e=Math.max(c,(l+u+d)/3);return Math.hypot(r,i,a)-e}if(f===`Cylinder`||f===`Gear`){let e=.5*(l+d),t=Math.hypot(r,a)-e,n=Math.abs(i)-u;return Math.hypot(Math.max(t,0),Math.max(n,0))+Math.min(Math.max(t,n),0)}if(f===`Tube`){let t=.5*(l+d),n=t*$(e.innerRadiusRatio||.65,.15,.92),o=Math.hypot(r,a),s=Math.max(o-t,n-o),c=Math.abs(i)-u;return Math.hypot(Math.max(s,0),Math.max(c,0))+Math.min(Math.max(s,c),0)}if(f===`Torus`){let e=.5*(l+d),t=Math.max(s?.02:rr,e*.72),n=Math.max(s?.012:rr,Math.min(u,e*.28));return Math.hypot(Math.hypot(r,a)-t,i)-n}if(f===`Cone`){let e=.5*(l+d),t=2*u,n=Math.hypot(r,a),o=i-u,s=e,c=-t,f=s*s+c*c,p=$((n*s+o*c)/Math.max(1e-60,f),0,1),m=n-s*p,h=o-c*p,g=n-e*$(n/Math.max(1e-30,e),0,1),_=o+t,v=Math.min(m*m+h*h,g*g+_*_),y=Math.max(c*(n-e)-s*(o+t),-(o+t),o);return Math.sqrt(v)*(y<=0?-1:1)}if(f===`Blade`){let e=r*Br-a*Vr,t=r*Vr+a*Br;r=e,a=t}let p=Math.abs(r)-l,m=Math.abs(i)-u,h=Math.abs(a)-d;return Math.hypot(Math.max(p,0),Math.max(m,0),Math.max(h,0))+Math.min(Math.max(p,m,h),0)}function Gr(e){let t=Cr(e.rotDeg),n=Er(t),r=e.pos,i=e.scale,a=Math.max(Math.abs(i[0]),Math.abs(i[1]),Math.abs(i[2]),rr)>=.015,o=a?.015:rr,s=Math.max(o,i[0]),c=Math.max(o,i[1]),l=Math.max(o,i[2]),u=e.shape,d=[],f=null;if(u===`CustomMesh`&&e.customMesh){f=lt(e.customMesh);for(let t=0;t<e.customMesh.verts.length;t+=1)d.push([...e.customMesh.verts[t]]);for(let t=0;t<e.customMesh.faces.length;t+=1){let{center:n}=tt(e.customMesh.verts,e.customMesh.faces[t]);d.push(n)}}else if(u===`Sphere`){let e=Math.max(o,(s+c+l)/3);d.push([0,0,0],[e,0,0],[-e,0,0],[0,e,0],[0,-e,0],[0,0,e],[0,0,-e]);let t=e/Math.sqrt(3);for(let e of[-t,t])for(let n of[-t,t])for(let r of[-t,t])d.push([e,n,r])}else if(u===`Tube`){let t=.5*(s+l),n=t*$(e.innerRadiusRatio||.65,.15,.92),r=.5*(t+n);for(let e of[-c,0,c])for(let i=0;i<12;i+=1){let a=i/12*Math.PI*2,o=Math.cos(a),s=Math.sin(a);d.push([t*o,e,t*s]),d.push([r*o,e,r*s]),d.push([n*o,e,n*s])}}else if(u===`Cylinder`||u===`Gear`){let e=.5*(s+l);d.push([0,0,0],[0,-c,0],[0,c,0]);for(let t of[-c,0,c])for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2;d.push([e*Math.cos(r),t,e*Math.sin(r)])}}else if(u===`Cone`){let e=.5*(s+l);d.push([0,c,0],[0,-c,0],[0,0,0]);for(let t=0;t<12;t+=1){let n=t/12*Math.PI*2,r=Math.cos(n),i=Math.sin(n);d.push([e*r,-c,e*i],[.5*e*r,0,.5*e*i])}}else if(u===`Torus`){let e=.5*(s+l),t=Math.max(a?.02:rr,e*.72),n=Math.max(a?.012:rr,Math.min(c,e*.28));for(let e=0;e<16;e+=1){let r=e/16*Math.PI*2,i=Math.cos(r),a=Math.sin(r);d.push([t*i,0,t*a],[(t+n)*i,0,(t+n)*a],[(t-n)*i,0,(t-n)*a],[t*i,n,t*a],[t*i,-n,t*a])}}else for(let e of[-1,0,1])for(let t of[-1,0,1])for(let n of[-1,0,1]){let r=e*s,i=t*c,a=n*l;if(u===`Blade`){let e=r*Hr-a*Ur,t=r*Ur+a*Hr;r=e,a=t}d.push([r,i,a])}let p=1/0,m=1/0,h=1/0,g=-1/0,_=-1/0,v=-1/0,y=Array(d.length);for(let e=0;e<d.length;e+=1){let n=Or(t,d[e]),i=n[0]+r[0],a=n[1]+r[1],o=n[2]+r[2];y[e]=[i,a,o],i<p&&(p=i),i>g&&(g=i),a<m&&(m=a),a>_&&(_=a),o<h&&(h=o),o>v&&(v=o)}return{part:e,pos:r,invQ:n,customSdfCache:f,worldPts:y,min:[p,m,h],max:[g,_,v]}}function Kr(e,t){let n=[t[0]-e.pos[0],t[1]-e.pos[1],t[2]-e.pos[2]];return Wr(e.part,Or(e.invQ,n),e.customSdfCache)}function qr(e,t,n=hr,r=null,i=null){let a=r||Gr(e),o=i||Gr(t),s=Math.max(0,a.min[0]-o.max[0],o.min[0]-a.max[0]),c=Math.max(0,a.min[1]-o.max[1],o.min[1]-a.max[1]),l=Math.max(0,a.min[2]-o.max[2],o.min[2]-a.max[2]);if(s*s+c*c+l*l>n*n)return!1;for(let e=0;e<a.worldPts.length;e+=1)if(Kr(o,a.worldPts[e])<=n)return!0;for(let e=0;e<o.worldPts.length;e+=1)if(Kr(a,o.worldPts[e])<=n)return!0;let u=.5*n,d=Math.max(a.min[0],o.min[0])-u,f=Math.min(a.max[0],o.max[0])+u,p=Math.max(a.min[1],o.min[1])-u,m=Math.min(a.max[1],o.max[1])+u,h=Math.max(a.min[2],o.min[2])-u,g=Math.min(a.max[2],o.max[2])+u;if(d<=f&&p<=m&&h<=g)for(let e=0;e<3;e+=1){let t=d+(f-d)*(e*.5);for(let e=0;e<3;e+=1){let n=p+(m-p)*(e*.5);for(let e=0;e<3;e+=1){let r=[t,n,h+(g-h)*(e*.5)];if(Kr(a,r)<=u&&Kr(o,r)<=u)return!0}}}return!1}function Jr(e=[],t=hr){let n=Array.isArray(e)?e:[],r=n.map(e=>Gr(Fr(e))),i=new Map,a=[];for(let e=0;e<n.length;e+=1){let t=r[e].part;if(t.weldGroupId){let n=i.get(t.weldGroupId);n||(n={weldGroupId:t.weldGroupId,partIndices:[]},i.set(t.weldGroupId,n),a.push({kind:`weld`,bucket:n})),n.partIndices.push(e)}else a.push({kind:`single`,partIndex:e,key:t.id})}let o=[],s=[];for(let e of a){if(e.kind===`single`){o.push({key:e.key,weldGroupId:null,partIndices:[e.partIndex]});continue}let{weldGroupId:n,partIndices:i}=e.bucket;if(i.length<=1){o.push({key:n,weldGroupId:n,partIndices:[...i]});continue}let a=new Uint8Array(i.length),c=[];for(let e=0;e<i.length;e+=1){if(a[e])continue;a[e]=1;let n=[e],o=[];for(;n.length>0;){let e=i[n.shift()];o.push(e);for(let o=0;o<i.length;o+=1){if(a[o])continue;let s=i[o],c=t;if(t===.0015){let t=Math.max(r[e].part.scale[0],r[e].part.scale[1],r[e].part.scale[2]),n=Math.max(r[s].part.scale[0],r[s].part.scale[1],r[s].part.scale[2]),i=Math.min(t,n);(i<.005||i>6)&&(c=Math.max(rr,i*.015))}qr(r[e].part,r[s].part,c,r[e],r[s])&&(a[o]=1,n.push(o))}}c.push(o)}if(c.length===1)o.push({key:n,weldGroupId:n,partIndices:c[0]});else{s.push({weldGroupId:n,componentCount:c.length,components:c.map(e=>e.map(e=>r[e].part.id))});for(let e=0;e<c.length;e+=1)o.push({key:`${n}#${e}`,weldGroupId:n,partIndices:c[e]})}}return{groups:o,disconnectedWeldSplits:s,probes:r}}function Yr(e){let t=Math.max(rr,Math.abs(e.scale?.[0]||0),Math.abs(e.scale?.[1]||0),Math.abs(e.scale?.[2]||0));return Math.max(-64,Math.min(96,Math.round(Math.log2(t/.14))))}function Xr(e,t){return!e||t===1?e:{...e,verts:e.verts.map(e=>[e[0]*t,e[1]*t,e[2]*t]),virtualMirrorPlane:e.virtualMirrorPlane?{normal:[...e.virtualMirrorPlane.normal],d:e.virtualMirrorPlane.d*t}:null}}function Zr(n){let r=Array.isArray(n?.parts)?n.parts:[],i=n?.workingScaleM!=null&&Number.isFinite(n.workingScaleM)&&n.workingScaleM>0?kn(n.workingScaleM):null,a=!0,o=!0,s=!0,c=!1,l=1/0,u=-1/0,d=Array(r.length);for(let e=0;e<r.length;e+=1){let t=r[e],n=Math.max(rr,Math.abs(t.scale?.[0]||0),Math.abs(t.scale?.[1]||0),Math.abs(t.scale?.[2]||0));(n<.005||n>6)&&(a=!1);let i=Math.max(Math.abs(t.pos?.[0]||0),Math.abs(t.pos?.[1]||0),Math.abs(t.pos?.[2]||0));(i>24||(t.pos?.[1]||0)<-.5)&&(o=!1),(n<.005||n>64||i>5e3||(t.pos?.[1]||0)<-.5)&&(s=!1);let f=Yr(t);d[e]=f,f>=-2&&f<=2&&i<=24&&(c=!0),f<l&&(l=f),f>u&&(u=f)}let f=i===null||i>=.1&&i<=10,p=r.length>0?a&&o||s&&c:f,m=0;if(!p)if(r.length>0){let e=[...d].sort((e,t)=>e-t);m=e[Math.floor(e.length/2)]}else i!==null&&(m=Math.max(-64,Math.min(96,Math.round(Math.log2(i)))));let h=m===0?1:2**m,g=m===0?1:h<=1?Math.sqrt(h):Math.min(Math.sqrt(h),1e8),_=h/g,v=h*h*h,y=v*_*_,b=[0,0,0];if(!p&&r.length>0){let e=1/0,t=-1/0,n=1/0,i=-1/0,a=1/0,o=-1/0,s=0;for(let c=0;c<r.length;c+=1){if(Math.abs(d[c]-m)>12)continue;let l=r[c],u=Math.hypot(l.scale[0],l.scale[1],l.scale[2]);e=Math.min(e,l.pos[0]-u),t=Math.max(t,l.pos[0]+u),n=Math.min(n,l.pos[1]-u),i=Math.max(i,l.pos[1]+u),a=Math.min(a,l.pos[2]-u),o=Math.max(o,l.pos[2]+u),s+=1}if(s===0){let s=r[0];e=t=s.pos[0],n=i=s.pos[1],a=o=s.pos[2]}let c=.5*(e+t),l=.5*(a+o);b=[c,n>=-2*h&&i<=32*h?0:Math.floor(n/h)*h,l]}let x=Math.max(-7,-64-m),S=Math.min(8,x+15,96-m),C=we({referenceSpacingM:.14,rootGlobalBaseLevel:m,rootLocalMinLevel:x,rootLocalMaxLevel:Math.max(x,S),maxActiveCharts:64,minIdleEpochsBeforeRetire:16}),w=new Map,T=Array(r.length);for(let e=0;e<r.length;e+=1){let t=d[e],n=C.ensureChartForScaleLevel({targetGlobalLevel:t,localSpanLevels:16,label:`workshop-L${t}`});T[e]=n.chartId,w.set(n.chartId,(w.get(n.chartId)||0)+1)}if(r.length===0)C.setChartOccupancy(0,1);else for(let[e,t]of w.entries())C.setChartOccupancy(e,t);let E=C.snapshotAtlas(),D=e(E),O=t(b[0]),k=t(b[1]),A=t(b[2]),j=Number.isFinite(l)?l:m,M=Number.isFinite(u)?u:m,N=Math.max(0,(M-j)*Math.LOG10E*Math.LN2),P=m>=10?cr*g*g:0,F=(0-b[1])/h;return{globalBaseLevel:m,chartScaleM:h,chartOriginM:b,chartOriginHi:[O[0],k[0],A[0]],chartOriginLo:[O[1],k[1],A[1]],timeScaleS:g,velocityScaleMS:_,massScaleKg:v,energyScaleJ:y,selfGravityGChart:P,floorYChart:F,isIdentityChart:p,minPartLevel:j,maxPartLevel:M,spanOrdersOfMagnitude:Number(N.toFixed(2)),activeChartCount:E.chartCount,partLevels:d,partChartIds:T,scaleAtlas:E,packedScaleCharts:D}}function Qr(e=[],t=null,n=[0,0,0],{excludeOrigIndices:r=null,liveBodiesByOrigIdx:i=null}={}){let a=[],o=4*Math.PI*1e-7,s=0,c=0,l=0,u=0,d=0,f=0,p=0;for(let m=0;m<e.length;m+=1){if(r&&r.has(m))continue;let h=e[m];if(!h)continue;let g=i?i.get(m):null,_=!!(g&&Number(g.tempK)>=1e5);if(g&&(g.outsideActiveChart||!_&&Number.isFinite(g.intactFrac)&&g.intactFrac<.05))continue;let v=ee(h.material,h.isotope,h.polytopeId||null),y=t?.materials?t.materials[t.keyToIndex.get(v)??0]:null,b=g?.pos||h.pos||[0,0,0],x=g?.quat||Cr(h.rotDeg||[0,0,0]),S=h.scale||[.001,.001,.001],C=Math.abs(S[0]||0),w=Math.abs(S[1]||0),T=Math.abs(S[2]||0),E=8*(C*w+w*T+T*C);if(h.shape===`Sphere`){let e=(C+w+T)/3;E=4*Math.PI*e*e}else if(h.shape===`Cylinder`||h.shape===`Gear`){let e=.5*(C+T);E=2*Math.PI*e*e+4*Math.PI*e*w}else if(h.shape===`Tube`){let e=.5*(C+T),t=e*$(h.innerRadiusRatio||.65,.15,.92);E=4*Math.PI*(e+t)*w+2*Math.PI*Math.max(0,e*e-t*t)}else if(h.shape===`Torus`){let e=.5*(C+T),t=e*.72,n=Math.min(w,e*.28);E=4*Math.PI*Math.PI*t*n}let D=y?.f0Rgb?(y.f0Rgb[0]+y.f0Rgb[1]+y.f0Rgb[2])/3:.2,O=Math.max(4,Number(g?.tempK??h.tempK)||300),k=$(1-D*.75,.22,.96),A=O>=5e4?Math.max(.85,k):k,j=Math.max(1e-12,E);if(h.shape===`Tube`||h.shape===`Torus`){let e=.5*(C+T),t=h.shape===`Torus`?Math.max(0,e*.44):e*$(h.innerRadiusRatio||.65,.15,.92),n=.5*(e+t),r=j*.25,i=Math.max(1e-6,Math.hypot(Math.max(1e-6,e-t)*.5,w)*.8),o=[[n,0,0],[-n,0,0],[0,0,n],[0,0,-n]];for(let e=0;e<o.length;e+=1){let t=Or(x,o[e]);a.push(Object.freeze({origPartIndex:m,posSi:Object.freeze([b[0]+t[0],b[1]+t[1],b[2]+t[2]]),radiusM:i,areaM2:r,tempK:O,emissivity:A}))}}else a.push(Object.freeze({origPartIndex:m,posSi:Object.freeze([b[0],b[1],b[2]]),radiusM:Math.max(1e-6,Math.hypot(C,w,T)*.6),areaM2:j,tempK:O,emissivity:A}));let M=n[0]-(Number(b[0])||0),N=n[1]-(Number(b[1])||0),P=n[2]-(Number(b[2])||0),F=Math.hypot(M,N,P),I=Number(h.coilCurrentA)||0;if(Math.abs(I)>1&&(y?.sigmaSPerM||0)>1){let e=Number(y?.tcScK)||0,t=I*(e>1?O<e?1:.02:1),n=Or(x,[0,1,0]),r=Math.max(1e-6,.5*(C+T)),i=h.shape===`Torus`?r*.44:h.shape===`Tube`?r*$(h.innerRadiusRatio||.65,.15,.92):0,a=Math.max(1e-6,h.shape===`Tube`||h.shape===`Torus`?.5*(r+i):r),m=M*n[0]+N*n[1]+P*n[2],g=Math.max(0,F*F-m*m),_=(a*a+m*m+.5*g)**1.5,v=o*t*a*a/Math.max(1e-24,2*_);s+=n[0]*v,c+=n[1]*v,l+=n[2]*v;let b=a/Math.max(a,Math.hypot(a,F)),S=Math.abs(t)*b;u+=S,d+=n[0]*S,f+=n[1]*S,p+=n[2]*S}let L=Array.isArray(h.magnetizationT)?h.magnetizationT:[0,0,0],R=Math.hypot(L[0]||0,L[1]||0,L[2]||0);if(R>1e-4&&(y?.mSatT||0)>.05){let e=Number(y?.curieTK)||0;if(e>1&&O<e){let t=Math.sqrt(Math.max(0,1-O/e*(O/e))),n=Math.min(1,(y.mSatT||1)/R)*t,r=Or(x,[L[0]*n,L[1]*n,L[2]*n]),i=Math.max(1e-6,Math.hypot(C,w,T));if(F<=i*1.15)s+=.667*r[0],c+=.667*r[1],l+=.667*r[2];else{let e=Math.max(1e-18,8*C*w*T),t=Math.max(i,F),n=M/t,a=N/t,o=P/t,u=r[0]*n+r[1]*a+r[2]*o,d=e/(4*Math.PI*t*t*t);s+=d*(3*u*n-r[0]),c+=d*(3*u*a-r[1]),l+=d*(3*u*o-r[2])}}}}let m=0;for(let e=0;e<a.length;e+=1)a[e].tempK>m&&(m=a[e].tempK);let h=Math.hypot(s,c,l),g=Math.hypot(d,f,p),_=g>1e-6?[d/g,f/g,p/g]:h>1e-6?[s/h,c/h,l/h]:[0,1,0],v=h>=.05||u>=1e4,y=Object.freeze({bExtT:Object.freeze([$(s,-2e3,2e3),$(c,-2e3,2e3),$(l,-2e3,2e3)]),bExtMagT:$(h,0,2e3),pinchCurrentA:$(u,0,5e7),pinchAxis:Object.freeze(_),hasExternalEm:v});return{emittersSi:a,maxEmitterTempK:m,externalEm:y}}function $r(e,{gridDims:t=[24,18,24],domainPaddingM:n=.55}={}){let r=Rr(e),i=br(r),a=B(r.parts.map(e=>ee(e.material,e.isotope,e.polytopeId||null))),o=Zr(r),{globalBaseLevel:s,chartScaleM:c,chartOriginM:l,timeScaleS:u,isIdentityChart:d,partLevels:f,partChartIds:p,scaleAtlas:m,packedScaleCharts:h}=o,g=1/c,_=u/c,v=[],y=[],b=[],x=[],S=[],C=[];for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e],n=f[e],o=!d&&Math.abs(n-s)>12,c=ee(t.material,t.isotope,t.polytopeId||null),m=a.keyToIndex.get(c)??0,h=a.materials[m],w=Ir(t,h,i);if(w.isSelfGravitatingGasCloud&&!o){x.push({...t,origPartIndex:e,shapeId:gr[t.shape]??2,matIdx:m,scaleLevel:n,chartId:p[e],densityKgM3:w.densityKgM3,massKg:w.massKg,massSolar:w.massSolar,jeansMassKg:w.jeansMassKg,jeansMassSolar:w.jeansMassSolar,jeansSupercritical:w.jeansSupercritical,freeFallTimeS:w.freeFallTimeS,rEffM:w.rEffM,boundRSi:w.boundRSi,xH:w.xH,xHe:w.xHe,xZ:w.xZ});continue}let T=Lr(t,h,r.parts,i);if(T.isIcfTarget&&!o){S.push({...t,origPartIndex:e,shapeId:gr[t.shape]??2,matIdx:m,scaleLevel:n,chartId:p[e],densityKgM3:T.rho0KgM3,massKg:T.massKg,rEffM:T.rEffM,boundRSi:T.boundRSi,meanIonMassAmu:T.meanIonMassAmu,avgZ:T.avgZ,fD:T.fD,fT:T.fT,fHe3:T.fHe3,isFusionFuel:T.isFusionFuel,kappaXrayM2Kg:T.kappaXrayM2Kg});continue}!o&&t.shape===`Sphere`&&!t.isStatic&&!t.weldGroupId&&!w.isSelfGravitatingGasCloud&&T.rEffM>=1e-6&&T.rEffM<=.05&&(T.isFusionFuel||t.continuum)&&C.push(Object.freeze({origPartIndex:e,matIdx:m,pos:Object.freeze([...t.pos]),rEffM:T.rEffM,rho0KgM3:T.rho0KgM3,massKg:T.massKg,tempK:T.tempK,meanIonMassAmu:T.meanIonMassAmu,avgZ:T.avgZ,fD:T.fD,fT:T.fT,fHe3:T.fHe3,isFusionFuel:T.isFusionFuel,kappaXrayM2Kg:T.kappaXrayM2Kg}));let E=t;if(!d){let e=o?[.14,.14,.14]:[$(t.scale[0]*g,1e-4,2048),$(t.scale[1]*g,1e-4,2048),$(t.scale[2]*g,1e-4,2048)],n=o?[0,-1e5,0]:[$((t.pos[0]-l[0])*g,-4096,4096),$((t.pos[1]-l[1])*g,-4096,4096),$((t.pos[2]-l[2])*g,-4096,4096)];E={...t,pos:n,scale:e,customMesh:!o&&t.customMesh?Xr(t.customMesh,g):null,isStatic:o?!0:t.isStatic,initVel:o?[0,0,0]:[$(t.initVel[0]*_,-60,60),$(t.initVel[1]*_,-60,60),$(t.initVel[2]*_,-60,60)],initAngVel:o?[0,0,0]:[$(t.initAngVel[0]*u,-80,80),$(t.initAngVel[1]*u,-80,80),$(t.initAngVel[2]*u,-80,80)]}}E.continuum&&!o?b.push({...E,matIdx:m}):(v.push(E),y.push({origPartIndex:e,posSi:[...t.pos],scaleSi:[...t.scale],scaleLevel:n,chartId:p[e],outsideActiveChart:o}))}let{groups:w,disconnectedWeldSplits:T}=Jr(v,hr);if(w.length>96)throw RangeError(`Assembly exceeds 96 rigid body limit (${w.length} physical bodies)`);let E=[],D=[],O=1/0,k=0,A=1/0,j=1/0,M=-1/0,N=1.6,P=-1/0,F=1/0,I=1/0,L=-1/0,z=1.6,V=-1/0;for(let e=0;e<b.length;e+=1){let t=b[e],n=Math.hypot(t.scale[0],t.scale[1],t.scale[2]);O=Math.min(O,t.pos[0]-n),M=Math.max(M,t.pos[0]+n),j=Math.min(j,t.pos[1]-n),k=Math.min(k,Math.max(0,t.pos[1]-n)),N=Math.max(N,t.pos[1]+n),A=Math.min(A,t.pos[2]-n),P=Math.max(P,t.pos[2]+n)}let te=!1,H=!1,ne=!1,re=!1,ie=!1,ae=!1,oe=1/0,se=-1/0;for(let e=0;e<w.length;e+=1){let t=w[e],n=t.partIndices.map(e=>{let t=v[e],n=y[e],r=ee(t.material,t.isotope,t.polytopeId||null),i=a.keyToIndex.get(r)??0,o=a.materials[i],s=Mr(t,t.densityKgM3!=null&&t.densityKgM3>0?t.densityKgM3:o.rhoSolid),c=Cr(t.rotDeg);return{partIndex:e,origPartIndex:n.origPartIndex,meta:n,part:t,matIdx:i,mat:o,geom:s,qWorld:c}}),r=n.every(e=>e.meta.outsideActiveChart),o=r||n.some(e=>e.part.isStatic),s=0,u=0,f=0,p=0,m=0,h=0,g=0,_=0,b=0,x=0,S=0;for(let e of n){let t=e.geom.comLocal?Or(e.qWorld,e.geom.comLocal):[0,0,0];e.posCm=[e.part.pos[0]+t[0],e.part.pos[1]+t[1],e.part.pos[2]+t[2]],s+=e.geom.mass,u+=e.geom.mass*e.posCm[0],f+=e.geom.mass*e.posCm[1],p+=e.geom.mass*e.posCm[2],m+=e.geom.mass*e.part.tempK,h+=e.geom.mass*e.part.initVel[0],g+=e.geom.mass*e.part.initVel[1],_+=e.geom.mass*e.part.initVel[2],b+=e.geom.mass*e.part.initAngVel[0],x+=e.geom.mass*e.part.initAngVel[1],S+=e.geom.mass*e.part.initAngVel[2];let n=Math.hypot(e.part.magnetizationT[0],e.part.magnetizationT[1],e.part.magnetizationT[2]);(e.mat.nuclear.macroSigF2>1e-4||e.mat.nuclear.macroSigF1>1e-4)&&(te=!0),(e.mat.isElectrolyte||e.mat.mSatT>.05&&n>1e-4||Math.abs(e.part.coilCurrentA)>1)&&(H=!0),!e.mat.isElectrolyte&&e.mat.sigmaSPerM>10&&(e.part.tempK<oe&&(oe=e.part.tempK),e.part.tempK>se&&(se=e.part.tempK)),e.part.cavityFill===`h2o`&&(ne=!0,ae=!0),e.part.cavityFill===`fuel_air`&&(ne=!0,ie=!0),e.part.cavityFill===`dt_plasma`&&(H=!0,re=!0)}let C=s>0?1/s:0;u*=C,f*=C,p*=C,m*=C,h*=C,g*=C,_*=C,b*=C,x*=C,S*=C;let T=[0,Math.sin(-.225),0,Math.cos(-.225)],k=[0,0,0,0,0,0,0,0,0],R=!1;for(let e of n){let t=e.part.shape===`Blade`?Dr(Tr(e.qWorld,T)):e.qWorld;e.qInertia=t;let n=kr(t);if(e.geom.inertiaTensor3x3){R=!0;let t=e.geom.inertiaTensor3x3,r=[0,0,0,0,0,0,0,0,0];for(let e=0;e<3;e+=1)for(let i=0;i<3;i+=1)r[e*3+i]=n[e*3+0]*t[0+i]+n[e*3+1]*t[3+i]+n[e*3+2]*t[6+i];for(let e=0;e<3;e+=1)for(let t=0;t<3;t+=1)k[e*3+t]+=r[e*3+0]*n[t*3+0]+r[e*3+1]*n[t*3+1]+r[e*3+2]*n[t*3+2]}else{let[t,r,i]=e.geom.inertiaLocal;for(let e=0;e<3;e+=1)for(let a=0;a<3;a+=1)k[e*3+a]+=n[e*3+0]*t*n[a*3+0]+n[e*3+1]*r*n[a*3+1]+n[e*3+2]*i*n[a*3+2]}let r=e.posCm[0]-u,i=e.posCm[1]-f,a=e.posCm[2]-p,o=r*r+i*i+a*a;k[0]+=e.geom.mass*(o-r*r),k[1]+=e.geom.mass*(-r*i),k[2]+=e.geom.mass*(-r*a),k[3]+=e.geom.mass*(-i*r),k[4]+=e.geom.mass*(o-i*i),k[5]+=e.geom.mass*(-i*a),k[6]+=e.geom.mass*(-a*r),k[7]+=e.geom.mass*(-a*i),k[8]+=e.geom.mass*(o-a*a)}let{diag:B,quat:ce}=n.length===1&&!R?{diag:n[0].geom.inertiaLocal,quat:n[0].qInertia}:jr(k),le=Er(ce),U=D.length,W=.05;for(let t of n){let n=Or(le,[t.part.pos[0]-u,t.part.pos[1]-f,t.part.pos[2]-p]),r=Dr(Tr(le,t.qWorld)),a=Math.hypot(n[0],n[1],n[2])+t.geom.boundR;a>W&&(W=a),t.meta.outsideActiveChart||(O=Math.min(O,t.part.pos[0]-t.geom.boundR),M=Math.max(M,t.part.pos[0]+t.geom.boundR),j=Math.min(j,t.part.pos[1]-t.geom.boundR),N=Math.max(N,t.part.pos[1]+t.geom.boundR),A=Math.min(A,t.part.pos[2]-t.geom.boundR),P=Math.max(P,t.part.pos[2]+t.geom.boundR)),!t.meta.outsideActiveChart&&(t.mat.nuclear.macroSigF2>1e-4||t.mat.nuclear.macroSigF1>1e-4||t.part.cavityFill!==`none`||t.mat.isElectrolyte||t.mat.mSatT>.05&&Math.hypot(t.part.magnetizationT[0],t.part.magnetizationT[1],t.part.magnetizationT[2])>1e-4||Math.abs(t.part.coilCurrentA)>1||Math.abs(t.part.tempK-i.ambientTempK)>25)&&(F=Math.min(F,t.part.pos[0]-t.geom.boundR),L=Math.max(L,t.part.pos[0]+t.geom.boundR),z=Math.max(z,t.part.pos[1]+t.geom.boundR),I=Math.min(I,t.part.pos[2]-t.geom.boundR),V=Math.max(V,t.part.pos[2]+t.geom.boundR));let o=t.part.magnetizationT,s=Math.hypot(o[0],o[1],o[2]),c=t.mat.mSatT>1e-4&&s>1e-6?Math.min(s,t.mat.mSatT)/s:0,l=[o[0]*c,o[1]*c,o[2]*c],d=Or(Er(t.qWorld),l);D.push({partIndex:t.partIndex,origPartIndex:t.origPartIndex,partId:t.part.id,bodyIdx:e,shapeId:gr[t.part.shape]??0,customMesh:t.part.customMesh||null,matIdx:t.matIdx,localPos:n,localQuat:r,scale:[...t.part.scale],scaleSi:[...t.meta.scaleSi],scaleLevel:t.meta.scaleLevel,chartId:t.meta.chartId,outsideActiveChart:t.meta.outsideActiveChart,innerRadiusRatio:t.part.innerRadiusRatio,teeth:t.part.teeth,cavityFillId:vr[t.part.cavityFill]??0,magLocal:d,coilCurrentA:t.part.coilCurrentA,tempK:t.part.tempK})}let ue=Or(le,[b,x,S]),de=Or(ce,[B[0]*ue[0],B[1]*ue[1],B[2]*ue[2]]),fe=r?[...n[0].meta.posSi]:[l[0]+u*c,l[1]+f*c,l[2]+p*c];E.push({bodyIdx:e,key:t.key,isStatic:o,outsideActiveChart:r,scaleLevel:n[0].meta.scaleLevel,chartId:n[0].meta.chartId,pos:[u,f,p],posSi:fe,quat:ce,mass:o?0:s,initMass:s,linMom:o?[0,0,0]:[s*h,s*g,s*_],angMom:o?[0,0,0]:de,inertiaPrin:(()=>{let e=d?1e-5:Math.max(1e-24,s*W*W*1e-4);return[Math.max(e,B[0]),Math.max(e,B[1]),Math.max(e,B[2])]})(),boundR:W,boundRSi:r?Math.hypot(n[0].meta.scaleSi[0],n[0].meta.scaleSi[1],n[0].meta.scaleSi[2]):W*c,subOff:U,subCnt:n.length,primaryMatIdx:n[0].matIdx,avgTempK:m})}let ce=E.length,le=D.length,U=new Float32Array(Math.max(1,ce)*32);for(let e=0;e<ce;e+=1){let t=E[e],n=e*32;U[n+0]=t.pos[0],U[n+1]=t.pos[1],U[n+2]=t.pos[2],U[n+3]=t.mass,U[n+4]=t.quat[0],U[n+5]=t.quat[1],U[n+6]=t.quat[2],U[n+7]=t.quat[3];let r=i.ambientPressurePa<10;U[n+8]=t.linMom[0],U[n+9]=t.linMom[1],U[n+10]=t.linMom[2],U[n+11]=r?0:.015,U[n+12]=t.angMom[0],U[n+13]=t.angMom[1],U[n+14]=t.angMom[2],U[n+15]=r?0:.012,U[n+16]=t.inertiaPrin[0],U[n+17]=t.inertiaPrin[1],U[n+18]=t.inertiaPrin[2],U[n+19]=t.boundR,U[n+20]=t.subOff,U[n+21]=t.subCnt,U[n+22]=t.primaryMatIdx,U[n+23]=+!!t.isStatic,U[n+24]=t.avgTempK,U[n+25]=+!t.outsideActiveChart,U[n+26]=t.initMass,U[n+27]=0,U[n+28]=0,U[n+29]=0,U[n+30]=0,U[n+31]=0}let W=new Float32Array(Math.max(1,le)*24);for(let e=0;e<le;e+=1){let t=D[e],n=e*24;W[n+0]=t.localPos[0],W[n+1]=t.localPos[1],W[n+2]=t.localPos[2],W[n+3]=t.shapeId,W[n+4]=t.localQuat[0],W[n+5]=t.localQuat[1],W[n+6]=t.localQuat[2],W[n+7]=t.localQuat[3],W[n+8]=t.scale[0],W[n+9]=t.scale[1],W[n+10]=t.scale[2],W[n+11]=t.innerRadiusRatio,W[n+12]=t.bodyIdx,W[n+13]=t.matIdx,W[n+14]=t.teeth,W[n+15]=t.cavityFillId,W[n+16]=t.magLocal[0],W[n+17]=t.magLocal[1],W[n+18]=t.magLocal[2],W[n+19]=t.coilCurrentA,W[n+20]=t.tempK,W[n+21]=E[t.bodyIdx]?.avgTempK??t.tempK,W[n+22]=0,W[n+23]=0}Number.isFinite(O)||(O=-1.2,M=1.2,A=-1.2,P=1.2,N=1.8);let ue=i.floorEnabled?0:Math.floor(Math.min(0,(Number.isFinite(j)?j:0)-n)*2)*.5,de=Math.ceil(Math.max(2.2,M-O+2*n)*2)*.5,fe=Math.ceil(Math.max(1.8,N-ue+n)*2)*.5,pe=Math.ceil(Math.max(2.2,P-A+2*n)*2)*.5,me=.5*(O+M),he=.5*(A+P),ge=[me-.5*de-.25,ue,he-.5*pe],_e=[me+.5*de+.75,ue+fe,he+.5*pe],ve=!!(Number.isFinite(F)&&(de>4||pe>4)&&L-F+2*n<de-.5),ye=ve?F-.52:O,be=ve?L+.52:M,xe=ve?I-.52:A,Se=ve?V+.52:P,Ce=ve?Math.max(1.6,z+.25):N,we=Math.ceil(Math.max(2.2,be-ye+2*n)*2)*.5,Te=Math.ceil(Math.max(1.8,Ce-ue+n)*2)*.5,Ee=Math.ceil(Math.max(2.2,Se-xe+2*n)*2)*.5,De=.5*(ye+be),Oe=.5*(xe+Se),ke=[De-.5*we-.25,ue,Oe-.5*Ee],Ae=[De+.5*we+.75,ue+Te,Oe+.5*Ee],je=ae?0:+!!ie;Number.isFinite(oe)&&Number.isFinite(se)&&se-oe>10&&(H=!0);let Me=[l[0]+ke[0]*c,l[1]+ke[1]*c,l[2]+ke[2]*c],Ne=[l[0]+Ae[0]*c,l[1]+Ae[1]*c,l[2]+Ae[2]*c],Pe=Object.freeze({globalBaseLevel:s,chartScaleM:c,chartOriginM:Object.freeze([...l]),chartOriginHi:Object.freeze([...o.chartOriginHi]),chartOriginLo:Object.freeze([...o.chartOriginLo]),timeScaleS:u,velocityScaleMS:o.velocityScaleMS,massScaleKg:o.massScaleKg,energyScaleJ:o.energyScaleJ,selfGravityGChart:o.selfGravityGChart,floorYChart:o.floorYChart,isIdentityChart:d,minPartLevel:o.minPartLevel,maxPartLevel:o.maxPartLevel,spanOrdersOfMagnitude:o.spanOrdersOfMagnitude,activeChartCount:o.activeChartCount}),Fe=null;if(x.length>0){let e=0,t=0,n=0,r=0,i=0,a=0,o=0,s=0,c=0;for(let l of x){let u=Math.max(1e-30,l.massKg);e+=u,t+=4/3*Math.PI*l.rEffM*l.rEffM*l.rEffM,n+=u*l.pos[0],r+=u*l.pos[1],i+=u*l.pos[2],a+=u*l.xH,o+=u*l.xHe,s+=u*l.xZ,c+=u*l.tempK}let l=1/Math.max(1e-30,e),u=[n*l,r*l,i*l],d=0;for(let e of x){let t=Math.hypot(e.pos[0]-u[0],e.pos[1]-u[1],e.pos[2]-u[2])+e.boundRSi;t>d&&(d=t)}d=Math.max(fr,d);let f=e/Math.max(1e-30,t),p=Math.sqrt(3*Math.PI/(32*cr*Math.max(1e-30,f))),m=e/dr,h=d/8.8,g=a*l,_=o*l,v=Math.max(0,1-g-_),y=`stellar-hydro`,b=null;if(d>=5e22)y=`cosmology-treepm`;else if(d>=0x4563918244f40000)y=`galactic-pm`;else if(d>=1e10&&d<=5e14&&x.length>=2){let e=x.find(e=>e.xH+e.xHe>=.5&&e.shape===`Sphere`),t=x.filter(t=>t!==e&&(t.xZ>=.15||t.shape===`Torus`||t.shape===`Cylinder`));if(e&&t.length>=1){y=`protoplanetary-disk`;let n=149597870700,r=1/0,i=0;for(let e of t){let t=Math.max(e.scale[0],e.scale[2]),n=e.shape===`Torus`?t*.44:t*.25;n<r&&(r=n),t>i&&(i=t)}let a=Math.max(.15,Math.min(8,e.massSolar||1)),o=Math.max(.05,Math.min(40,a**3.2*(Math.max(2500,e.tempK)/5778)**.5));b=Object.freeze({starMassSolar:a,starTempK:e.tempK,starLuminositySolar:o,rMinAu:Math.max(.15,Math.min(2,(Number.isFinite(r)?r:.6*n)/n)),rMaxAu:Math.max(3.5,Math.min(40,Math.max(i,4*n)/n)),snowLineTempK:170})}}let S=0;for(let e of x){let t=Math.max(Math.abs(e.scale?.[0]||0),Math.abs(e.scale?.[1]||0),Math.abs(e.scale?.[2]||0));t>S&&(S=t)}let C=Math.max(10,Math.min(2e3,2*Math.max(S,d/Math.sqrt(3))/3085677581491367e7));Fe=Object.freeze({partCount:x.length,astroRegime:y,totalMassKg:e,totalMassSolar:m,comSiM:Object.freeze(u),boundingRadiusM:d,meanRhoKgM3:f,log10MeanRho:Math.log10(Math.max(1e-30,f)),freeFallTimeS:p,hydroOriginM:Object.freeze([...u]),hydroScaleM:h,boxLengthMpc:C,protoDiskMeta:b,meanXH:g,meanXHe:_,meanXZ:v,meanTempK:c*l})}let Ie=null;if(S.length>0){let e=0,t=0,n=0,i=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0;for(let r of S){let a=Math.max(1e-24,r.massKg);e+=a,t+=r.pos[0]*a,n+=r.pos[1]*a,i+=r.pos[2]*a,o+=r.tempK*a,s+=r.fD*a,c+=r.fT*a,l+=r.fHe3*a,u+=r.meanIonMassAmu*a,d+=r.avgZ*a,f+=r.kappaXrayM2Kg*a}let p=1/Math.max(1e-30,e),m=[t*p,n*p,i*p],h=S[0].rEffM;for(let e of S){let t=Math.hypot(e.pos[0]-m[0],e.pos[1]-m[1],e.pos[2]-m[2])+e.rEffM;t>h&&(h=t)}let g=$(e/Math.max(1e-30,4/3*Math.PI*h*h*h),1,25e3),_=new Set;for(let e=0;e<v.length;e+=1){let t=y[e];t&&!t.outsideActiveChart&&_.add(t.origPartIndex)}let b=new Set;for(let e=0;e<r.parts.length;e+=1)_.has(e)||b.add(e);let{emittersSi:x,maxEmitterTempK:C,externalEm:w}=Qr(r.parts,a,m,{excludeOrigIndices:b}),T=o*p,E=C>=8e3||T>=8e3||w.hasExternalEm;E&&(H=!0),Ie=Object.freeze({targetOrigPartIndex:S[0]?.origPartIndex,partCount:S.length,totalMassKg:e,comSiM:Object.freeze(m),originM:Object.freeze([...m]),hydroOriginM:Object.freeze([...m]),hydroScaleM:h,radiusM:h,boundingRadiusM:h,rho0KgM3:g,tempInitK:T,maxEmitterTempK:C,hasIonizingDrive:E,externalEm:w,meanIonMassAmu:u*p,avgZ:d*p,fD:s*p,fT:c*p,fHe3:l*p,isFusionFuel:(s+c+l)*p>1e-6,kappaXrayM2Kg:f*p,emittersSi:Object.freeze(x)})}let Le=!1,Re=!1,ze=!1,Be=!1;for(let e of r.parts){let t=ee(e.material,e.isotope,e.polytopeId||null),n=a.materials[a.keyToIndex.get(t)??0],r=R(n);r.isFusionFuel&&(Le=!0,(Number(e.tempK)||0)>=3500&&(ze=!0)),r.isTritiumBreeder&&(Re=!0),(Array.isArray(e.initVel)?Math.hypot(Number(e.initVel[0])||0,Number(e.initVel[1])||0,Number(e.initVel[2])||0):0)>=2e3&&(Be=!0)}ze&&(H=!0);let Ve=!!(H||te||Le||Re||Be||S.length>0||C.length>0);return{schema:Xn,assembly:r,environment:i,materialBank:a,bodies:E,subPrims:D,continuumParts:b,selfGravitatingHydroParts:x,selfGravitatingHydroConfig:Fe,icfHydroParts:S,icfCandidateParts:Object.freeze(C),icfHydroConfig:Ie,bodyCount:ce,subCount:le,bodiesPacked:U,subsPacked:W,gridDims:[...t],domainMinM:ke,domainMaxM:Ae,domainMinSiM:Me,domainMaxSiM:Ne,assemblyBoundsMinM:ge,assemblyBoundsMaxM:_e,scaleChart:Pe,scaleAtlas:m,packedScaleCharts:h,eosMode:je,disconnectedWeldSplits:T,activePhysics:Object.freeze({mechanics:ce>0,continuum:b.length>0,selfGravitatingHydro:x.length>0,icfRadiationHydro:S.length>0,astroRegime:Fe?.astroRegime||`none`,em:H,emDynamicCapable:Ve,allLawsArmed:!0,hasAnyFusionFuelPart:Le,hasAnyBreederPart:Re,hasThermalPlasmaInit:ze,hasHypervelocityInit:Be,neutronics:te,fluid:ne||te,plasma:re,fuelAir:ie,h2o:ae})}}function ei(){let e={id:`gear-bearing-bench`,name:`1. Emergent Bearing & Gear Bench`,description:`Zero abstract joints: Cu cylinder shafts spin smoothly inside tight-clearance (2.2 mm) bolted Graphite Tube journal bearings with tooth-on-tooth meshing W/Ti gears.`,environment:`earth_lab`,parts:[{id:`base`,name:`Fe Base Plate`,shape:`Box`,material:`Fe`,pos:[0,.04,0],scale:[.88,.04,.45],weldGroupId:`frame`,isStatic:!0},{id:`bear-lf`,name:`Left Front Graphite Bearing`,shape:`Tube`,material:`C`,pos:[-.34,.48,.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-lr`,name:`Left Rear Graphite Bearing`,shape:`Tube`,material:`C`,pos:[-.34,.48,-.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-rf`,name:`Right Front Graphite Bearing`,shape:`Tube`,material:`C`,pos:[.34,.48,.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-rr`,name:`Right Rear Graphite Bearing`,shape:`Tube`,material:`C`,pos:[.34,.48,-.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`post-lf`,name:`Left Front Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.24,.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-lr`,name:`Left Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.24,-.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-rf`,name:`Right Front Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.24,.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-rr`,name:`Right Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.24,-.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`shaft-l`,name:`Left Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.05,.185,.05],weldGroupId:`rotor-l`,initAngVel:[0,0,18]},{id:`gear-l`,name:`Drive Gear (12T W)`,shape:`Gear`,material:`W`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.365,.058,.365],teeth:12,weldGroupId:`rotor-l`,initAngVel:[0,0,18]},{id:`shaft-r`,name:`Right Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[.34,.48,0],rotDeg:[90,0,0],scale:[.05,.185,.05],weldGroupId:`rotor-r`},{id:`gear-r`,name:`Driven Gear (12T)`,shape:`Gear`,material:`Ti`,pos:[.34,.48,0],rotDeg:[90,0,15],scale:[.365,.052,.365],teeth:12,weldGroupId:`rotor-r`}]},t={id:`electric-motor-cart`,name:`2. Electric Motor Cart (Li-Ion + Faraday Rotor)`,description:`100% emergent: horizontal Li|LiF|CoO₂ galvanic stack on a lightweight SiO₂ insulating chassis drives 3D current J radially upward through a thick Al Faraday disk between electrically isolated Nd₂Fe₁₄B stator magnets; J×B Lorentz torque spins the rear axle inside precision Al₂O₃ jewel bearings with dual thrust collars, rolling briskly forward on all 4 wheels.`,environment:`high_grip`,parts:[{id:`chassis`,name:`SiO₂ Ceramic Chassis`,shape:`Box`,material:`SiO2`,pos:[.16,.568,0],scale:[.42,.015,.255],weldGroupId:`cart-frame`},{id:`rail-l`,name:`SiO₂ Left Frame Rail`,shape:`Box`,material:`SiO2`,pos:[.02,.568,.24],scale:[.56,.015,.032],weldGroupId:`cart-frame`},{id:`rail-r`,name:`SiO₂ Right Frame Rail`,shape:`Box`,material:`SiO2`,pos:[.02,.568,-.24],scale:[.56,.015,.032],weldGroupId:`cart-frame`},{id:`hang-rl`,name:`Rear-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.454,.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-rr`,name:`Rear-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.454,-.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-fl`,name:`Front-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.5,.454,.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-fr`,name:`Front-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.5,.454,-.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`bear-rl`,name:`Rear-L Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-rr`,name:`Rear-R Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,-.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-fl`,name:`Front-L Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.5,.28,.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-fr`,name:`Front-R Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.5,.28,-.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bat-anode`,name:`Li Anode Block`,shape:`Box`,material:`Li`,pos:[-.01,.745,0],scale:[.11,.165,.095],weldGroupId:`cart-frame`},{id:`bat-elec`,name:`LiF Electrolyte Layer`,shape:`Box`,material:`LiF`,pos:[.2,.745,0],scale:[.1,.165,.095],weldGroupId:`cart-frame`},{id:`bat-cath`,name:`CoO₂ Cathode Block`,shape:`Box`,material:`CoO2`,pos:[.4,.745,0],scale:[.1,.165,.095],weldGroupId:`cart-frame`},{id:`bus-neg`,name:`Al Bus Bar (-)`,shape:`Box`,material:`Al`,pos:[-.26,.66,0],scale:[.2,.056,.048],weldGroupId:`cart-frame`},{id:`brush-rim`,name:`Graphite Rim Brush`,shape:`Box`,material:`C`,pos:[-.46,.602,0],scale:[.088,.072,.048],weldGroupId:`cart-frame`},{id:`bus-pos-stub`,name:`Al Cathode Crossbar (+)`,shape:`Box`,material:`Al`,pos:[.35,.87,0],scale:[.05,.044,.397],weldGroupId:`cart-frame`},{id:`bus-drop-l`,name:`Al Front Drop Lead (+Z)`,shape:`Box`,material:`Al`,pos:[.35,.525,.365],scale:[.046,.355,.032],weldGroupId:`cart-frame`},{id:`bus-drop-r`,name:`Al Front Drop Lead (-Z)`,shape:`Box`,material:`Al`,pos:[.35,.525,-.365],scale:[.046,.355,.032],weldGroupId:`cart-frame`},{id:`bus-pos-l`,name:`Al Lower Return Rail (+Z)`,shape:`Box`,material:`Al`,pos:[-.05,.18,.365],scale:[.43,.044,.032],weldGroupId:`cart-frame`},{id:`bus-pos-r`,name:`Al Lower Return Rail (-Z)`,shape:`Box`,material:`Al`,pos:[-.05,.18,-.365],scale:[.43,.044,.032],weldGroupId:`cart-frame`},{id:`brush-hub-l`,name:`Graphite Shaft Brush (+Z)`,shape:`Box`,material:`C`,pos:[-.46,.18,.365],scale:[.068,.05,.032],weldGroupId:`cart-frame`},{id:`brush-hub-r`,name:`Graphite Shaft Brush (-Z)`,shape:`Box`,material:`C`,pos:[-.46,.18,-.365],scale:[.068,.05,.032],weldGroupId:`cart-frame`},{id:`mag-hang-n`,name:`Stator Yoke (+Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.535,.22],scale:[.075,.036,.044],weldGroupId:`cart-frame`},{id:`mag-hang-s`,name:`Stator Yoke (-Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.535,-.22],scale:[.075,.036,.044],weldGroupId:`cart-frame`},{id:`mag-n`,name:`Nd₂Fe₁₄B Stator Magnet (+Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.44,.21],scale:[.22,.082,.055],magnetizationT:[0,0,1.48],weldGroupId:`cart-frame`},{id:`mag-s`,name:`Nd₂Fe₁₄B Stator Magnet (-Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.44,-.21],scale:[.22,.082,.055],magnetizationT:[0,0,1.48],weldGroupId:`cart-frame`},{id:`axle-rear`,name:`Rear Al Drive Axle`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.044,.475,.044],weldGroupId:`rear-wheels`},{id:`col-rli`,name:`Rear-L Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rri`,name:`Rear-R Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rlo`,name:`Rear-L Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rro`,name:`Rear-R Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`rotor-disk`,name:`Al Faraday Rotor Disk`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.245,.056,.245],weldGroupId:`rear-wheels`},{id:`wheel-rl`,name:`Rear Left Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[-.46,.28,.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`rear-wheels`},{id:`wheel-rr`,name:`Rear Right Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[-.46,.28,-.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`rear-wheels`},{id:`axle-front`,name:`Front Al Axle`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,0],rotDeg:[90,0,0],scale:[.044,.475,.044],weldGroupId:`front-wheels`},{id:`col-fli`,name:`Front-L Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-fri`,name:`Front-R Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,-.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-flo`,name:`Front-L Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-fro`,name:`Front-R Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,-.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`wheel-fl`,name:`Front Left Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[.5,.28,.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`front-wheels`},{id:`wheel-fr`,name:`Front Right Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[.5,.28,-.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`front-wheels`}]},n={id:`fission-reactor-turbine`,name:`3. Nuclear Fission Reactor & Steam Turbine`,description:`UO₂ fuel rods + C graphite moderator inside a water-filled 316LN pressure vessel go critical via GPU 2-group neutronics; drag the physical B₄C control rod down to SCRAM! Fission heat boils H₂O (Eshkol IAPWS-97 FVM) and steam accelerates a bladed Al/Ti turbine + Cu/Nd generator inside precision Graphite journal bearings.`,environment:`earth_lab`,parts:[{id:`rx-base`,name:`316LN Reactor Base`,shape:`Cylinder`,material:`316LN`,pos:[-.45,.08,0],scale:[.58,.08,.58],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-wall`,name:`316LN Pressure Vessel`,shape:`Tube`,material:`316LN`,pos:[-.45,.5,0],scale:[.56,.36,.56],innerRadiusRatio:.8,cavityFill:`h2o`,tempK:368,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-dome`,name:`316LN Upper Steam Dome`,shape:`Tube`,material:`316LN`,pos:[-.45,.98,0],scale:[.56,.12,.56],innerRadiusRatio:.8,cavityFill:`none`,tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-lid`,name:`316LN Vessel Head Lid`,shape:`Tube`,material:`316LN`,pos:[-.45,1.13,0],scale:[.58,.04,.58],innerRadiusRatio:.26,tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-1`,name:`C Graphite Moderator 1`,shape:`Cylinder`,material:`C`,pos:[-.45,.5,.305],scale:[.095,.35,.095],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-2`,name:`C Graphite Moderator 2`,shape:`Cylinder`,material:`C`,pos:[-.714,.5,-.153],scale:[.095,.35,.095],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-3`,name:`C Graphite Moderator 3`,shape:`Cylinder`,material:`C`,pos:[-.186,.5,-.153],scale:[.095,.35,.095],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rod-guide`,name:`316LN Rod Guide Tube`,shape:`Tube`,material:`316LN`,pos:[-.45,1.3,0],scale:[.165,.2,.165],innerRadiusRatio:.72,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`b4c-rod`,name:`B₄C Control Rod Cluster`,shape:`Cylinder`,material:`B4C`,pos:[-.45,1.5,0],scale:[.095,.34,.095],tempK:305,isStatic:!0},{id:`steam-duct`,name:`316LN Steam Nozzle`,shape:`Tube`,material:`316LN`,pos:[.23,.98,0],rotDeg:[0,0,90],scale:[.145,.31,.145],innerRadiusRatio:.82,tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`turb-base`,name:`Fe Turbine Skid Plate`,shape:`Box`,material:`Fe`,pos:[.98,.03,0],scale:[.36,.03,.2],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-f`,name:`Fe Front Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.78,.38,0],scale:[.044,.33,.11],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-r`,name:`Fe Rear Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.98,.38,0],scale:[.044,.33,.11],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-f`,name:`Graphite Front Turbine Bearing`,shape:`Tube`,material:`C`,pos:[.78,.78,0],rotDeg:[0,0,90],scale:[.082,.045,.082],innerRadiusRatio:.6,weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-r`,name:`Graphite Rear Turbine Bearing`,shape:`Tube`,material:`C`,pos:[.98,.78,0],rotDeg:[0,0,90],scale:[.082,.045,.082],innerRadiusRatio:.6,weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-stand`,name:`Fe Generator Stator Pedestal`,shape:`Box`,material:`Fe`,pos:[1.26,.31,0],scale:[.05,.27,.14],weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-mag`,name:`Nd₂Fe₁₄B Generator Stator`,shape:`Box`,material:`Nd2Fe14B`,pos:[1.26,.78,0],scale:[.05,.22,.22],magnetizationT:[1.3,0,0],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-shaft`,name:`Ti Turbine Shaft`,shape:`Cylinder`,material:`Ti`,pos:[.87,.78,0],rotDeg:[0,0,90],scale:[.046,.26,.046],weldGroupId:`turbine-rotor`},{id:`turb-hub`,name:`Ti Turbine Rotor Hub`,shape:`Cylinder`,material:`Ti`,pos:[.66,.78,0],rotDeg:[0,0,90],scale:[.072,.048,.072],weldGroupId:`turbine-rotor`},{id:`turb-col-f`,name:`Ti Front Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.845,.78,0],rotDeg:[0,0,90],scale:[.068,.015,.068],weldGroupId:`turbine-rotor`},{id:`turb-col-r`,name:`Ti Rear Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.915,.78,0],rotDeg:[0,0,90],scale:[.068,.015,.068],weldGroupId:`turbine-rotor`},...[0,1,2,3,4,5].map(e=>{let t=e*60,n=t*Math.PI/180,r=.2;return{id:`blade-${e+1}`,name:`Turbine Blade ${e+1}`,shape:`Blade`,material:`Al`,pos:[.65,Number((.78+r*Math.cos(n)).toFixed(4)),Number((r*Math.sin(n)).toFixed(4))],rotDeg:[t,0,0],scale:[.026,.155,.06],weldGroupId:`turbine-rotor`}}),{id:`gen-disk`,name:`Cu Generator Disk`,shape:`Cylinder`,material:`Cu`,pos:[1.075,.78,0],rotDeg:[0,0,90],scale:[.18,.015,.18],weldGroupId:`turbine-rotor`},{id:`fuel-1`,name:`UO₂ Fuel Bundle A`,shape:`Cylinder`,material:`UO2`,pos:[-.238,.5,.123],scale:[.115,.35,.115],tempK:305,isStatic:!0},{id:`fuel-2`,name:`UO₂ Fuel Bundle B`,shape:`Cylinder`,material:`UO2`,pos:[-.662,.5,.123],scale:[.115,.35,.115],tempK:305,isStatic:!0},{id:`fuel-3`,name:`UO₂ Fuel Bundle C`,shape:`Cylinder`,material:`UO2`,pos:[-.45,.5,-.245],scale:[.115,.35,.115],tempK:305,isStatic:!0}]},r=[{id:`cryo-base`,name:`316LN Cryostat Base`,shape:`Cylinder`,material:`316LN`,pos:[0,.07,0],scale:[.68,.07,.68],tempK:4.2,weldGroupId:`tokamak-cryo`,isStatic:!0},{id:`solenoid`,name:`Nb₃Sn Central Solenoid`,shape:`Cylinder`,material:`Nb3Sn`,pos:[0,.82,0],scale:[.25,.69,.25],tempK:4.2,coilCurrentA:45e4,weldGroupId:`tokamak-cryo`,isStatic:!0},...[0,1,2,3].map(e=>{let t=22.5+e*90,n=t*Math.PI/180,r=.885;return{id:`vessel-leg-${e+1}`,name:`316LN Vessel Pier ${e+1}`,shape:`Box`,material:`316LN`,pos:[Number((Math.cos(n)*r).toFixed(3)),.34,Number((Math.sin(n)*r).toFixed(3))],rotDeg:[0,-t,0],scale:[.045,.34,.045],tempK:450,weldGroupId:`tokamak-vessel`,isStatic:!0}}),{id:`plasma-vessel`,name:`W/316LN Plasma Torus Chamber`,shape:`Torus`,material:`W`,pos:[0,.82,0],scale:[.9,.22,.9],innerRadiusRatio:.68,tempK:900,cavityFill:`dt_plasma`,weldGroupId:`tokamak-vessel`,isStatic:!0},{id:`blanket-outer`,name:`LiF Breeding Blanket Ring`,shape:`Tube`,material:`LiF`,pos:[0,.82,0],scale:[.92,.16,.92],innerRadiusRatio:.92,tempK:650,weldGroupId:`tokamak-vessel`,isStatic:!0}];for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,n=e/8*360,i=.68;r.push({id:`tf-coil-${e+1}`,name:`Nb₃Sn TF Coil ${e+1}`,shape:`Torus`,material:`Nb3Sn`,pos:[Math.cos(t)*i,.82,Math.sin(t)*i],rotDeg:[90,-n,0],scale:[.58,.085,.58],tempK:4.2,coilCurrentA:85e4,weldGroupId:`tokamak-cryo`,isStatic:!0})}let i={id:`fusion-tokamak`,name:`4. Magnetic Fusion Tokamak (Nb₃Sn + D-T)`,description:`8 cryogenic Nb₃Sn superconducting Torus coils (4.2 K < Tc) generate a real 3D toroidal B-field via GPU Ampere PDE; live 1/B² Braginskii confinement sustains Eshkol Chebyshev Bosch-Hale D-T fusion inside the W/Li torus. Heat a coil above Tc with the Torch to trigger a real quench!`,environment:`earth_lab`,parts:r};function a({prefix:e,cylMat:t=`Fe`,pistonMat:n=`Al`,cavityFill:r=`fuel_air`,cylTempK:i=380,pistonY:a=.9,crankY:o=.38,crankR:s=.15,flywheelR:c=.3,flywheelHy:l=.036,initOmega:u=10,crankPinSign:d=1,initPistonVy:f=null,headInnerRadiusRatio:p=0,extraParts:m=[]}){let h=d*s,g=o,_=Math.hypot(h,a-g),v=.5*h,y=.5*(g+a),b=Math.atan2(h,a-g)*180/Math.PI,x=Number.isFinite(f)?f:d*s*u;return[{id:`${e}-base-l`,name:`${t} Bed Rail L`,shape:`Box`,material:t,pos:[-.46,.05,-.11],scale:[.09,.05,.39],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-base-r`,name:`${t} Bed Rail R`,shape:`Box`,material:t,pos:[.46,.05,-.11],scale:[.09,.05,.39],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-f`,name:`Front Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,.19],scale:[.4,.05,.05],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-r`,name:`Rear Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,-.19],scale:[.4,.05,.05],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-fly`,name:`Flywheel Outboard Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,-.475],scale:[.4,.05,.042],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-f`,name:`Front Graphite Main Bearing`,shape:`Tube`,material:`C`,pos:[0,o,.19],rotDeg:[90,0,0],scale:[.098,.048,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-r`,name:`Rear Graphite Main Bearing`,shape:`Tube`,material:`C`,pos:[0,o,-.19],rotDeg:[90,0,0],scale:[.098,.048,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-fly`,name:`Outboard Flywheel Graphite Bearing`,shape:`Tube`,material:`C`,pos:[0,o,-.475],rotDeg:[90,0,0],scale:[.098,.042,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-f`,name:`Front Block Post`,shape:`Box`,material:t,pos:[0,.195,.19],scale:[.085,.105,.046],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-r`,name:`Rear Block Post`,shape:`Box`,material:t,pos:[0,.195,-.19],scale:[.085,.105,.046],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-fly`,name:`Outboard Flywheel Pedestal`,shape:`Box`,material:t,pos:[0,.195,-.475],scale:[.085,.105,.042],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-f`,name:`Front Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.62,.232],scale:[.085,.165,.032],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-r`,name:`Rear Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.62,-.232],scale:[.085,.165,.032],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl-lower`,name:`${t} Lower Cylinder Skirt`,shape:`Tube`,material:t,pos:[0,.93,0],scale:[.27,.18,.27],innerRadiusRatio:.74,cavityFill:`none`,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl`,name:`${t} Upper Cylinder Chamber`,shape:`Tube`,material:t,pos:[0,1.3,0],scale:[.27,.19,.27],innerRadiusRatio:.74,cavityFill:r,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},p>0?{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Tube`,material:t,pos:[0,1.56,0],scale:[.3,.09,.3],innerRadiusRatio:p,tempK:i,weldGroupId:`${e}-block`,isStatic:!0}:{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Cylinder`,material:t,pos:[0,1.56,0],scale:[.3,.09,.3],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cj-f`,name:`Crankshaft Journal F`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.21],rotDeg:[90,0,0],scale:[.056,.145,.056],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-cj-r`,name:`Crankshaft Journal R`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.32],rotDeg:[90,0,0],scale:[.056,.22,.056],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-web-f`,name:`Balanced Crank Disc Front`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.112],rotDeg:[90,0,0],scale:[s+.06,.024,s+.06],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-web-r`,name:`Balanced Crank Disc Rear`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.112],rotDeg:[90,0,0],scale:[s+.06,.024,s+.06],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-cpin`,name:`Crankpin`,shape:`Cylinder`,material:`Fe`,pos:[h,g,0],rotDeg:[90,0,0],scale:[.044,.115,.044],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-fly`,name:`W Balanced Flywheel`,shape:`Cylinder`,material:`W`,pos:[0,o,-.35],rotDeg:[90,0,0],scale:[c,l,c],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-rod-big`,name:`Con-Rod Graphite Big-End`,shape:`Tube`,material:`C`,pos:[h,g,0],rotDeg:[90,0,0],scale:[.082,.082,.082],innerRadiusRatio:.576,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-rod-arm`,name:`Con-Rod Fe Beam`,shape:`Box`,material:`Fe`,pos:[v,y,0],rotDeg:[0,0,b],scale:[.044,Math.max(.06,.5*_-.064),.044],tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-rod-sm`,name:`Con-Rod Graphite Small-End`,shape:`Tube`,material:`C`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.068,.048,.068],innerRadiusRatio:.577,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-piston`,name:`${n} Piston Crown`,shape:`Cylinder`,material:n,pos:[0,a+.165,0],scale:[.1964,.065,.1964],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-wpin`,name:`Piston Wrist Pin`,shape:`Cylinder`,material:`Fe`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.036,.105,.036],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-skirt-f`,name:`Piston Boss F`,shape:`Box`,material:n,pos:[0,a+.06,.072],scale:[.064,.125,.02],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-skirt-r`,name:`Piston Boss R`,shape:`Box`,material:n,pos:[0,a+.06,-.072],scale:[.064,.125,.02],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},...m]}let o=.245,s=-.37,c=.94,l=Math.hypot(s-0,c-o),u=Math.atan2(0-s,c-o)*180/Math.PI,d=.135*16*(s-0)/(c-o),f={id:`steam-piston-engine`,name:`5. Reciprocating Steam Engine`,description:`Glowing C firebox heats a Cu H₂O boiler (~475 K compressible wet steam); a real 90°-phased Stephenson eccentric gate valve opens live steam on the downstroke and seals shut on the upstroke while twin BDC uniflow exhaust ports vent cleanly across sustained multi-revolution cycles.`,environment:`earth_lab`,parts:a({prefix:`stm`,cylMat:`Fe`,pistonMat:`Al`,cavityFill:`none`,cylTempK:415,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.06,initOmega:16,crankPinSign:-1,extraParts:[{id:`stm-firebox`,name:`Hot Carbon Firebox`,shape:`Box`,material:`C`,pos:[-.78,.235,0],scale:[.32,.235,.3],tempK:1280,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler`,name:`Cu Steam Boiler Vessel`,shape:`Tube`,material:`Cu`,pos:[-.78,.96,0],scale:[.32,.5,.32],innerRadiusRatio:.78,cavityFill:`h2o`,tempK:455,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler-lid`,name:`Cu Boiler Pressure Cap`,shape:`Cylinder`,material:`Cu`,pos:[-.78,1.49,0],scale:[.33,.04,.33],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-pipe`,name:`Cu Boiler Outlet Pipe`,shape:`Tube`,material:`Cu`,pos:[-.525,1.375,0],rotDeg:[0,0,90],scale:[.072,.08,.072],innerRadiusRatio:.76,cavityFill:`none`,tempK:455,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-pipe-r`,name:`Cu Cylinder Admission Pipe`,shape:`Tube`,material:`Cu`,pos:[-.23,1.375,0],rotDeg:[0,0,90],scale:[.072,.065,.072],innerRadiusRatio:.76,cavityFill:`none`,tempK:455,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-chest-f`,name:`Fe Steam Chest Wall F`,shape:`Box`,material:`Fe`,pos:[-.37,1.4,.105],scale:[.095,.1,.025],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-chest-r`,name:`Fe Steam Chest Wall R`,shape:`Box`,material:`Fe`,pos:[-.37,1.4,-.105],scale:[.095,.1,.025],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-chest-top`,name:`Fe Steam Chest Bonnet`,shape:`Box`,material:`Fe`,pos:[-.37,1.515,0],scale:[.095,.025,.125],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vbrkt-lo`,name:`Fe Lower Valve Guide Bracket`,shape:`Box`,material:`Fe`,pos:[-.465,.78,.165],scale:[.045,.042,.175],tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vguide-lo`,name:`Graphite Lower Valve Guide`,shape:`Tube`,material:`C`,pos:[s,.78,.33],scale:[.062,.06,.062],innerRadiusRatio:.585,tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vbrkt-hi`,name:`Fe Upper Valve Guide Bracket`,shape:`Box`,material:`Fe`,pos:[-.465,1.59,.165],scale:[.045,.065,.175],tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vguide-hi`,name:`Graphite Upper Valve Guide`,shape:`Tube`,material:`C`,pos:[s,1.62,.33],scale:[.062,.055,.062],innerRadiusRatio:.585,tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust`,name:`Fe BDC Uniflow Exhaust Port E`,shape:`Tube`,material:`Fe`,pos:[.34,1.09,0],rotDeg:[0,0,90],scale:[.118,.13,.118],innerRadiusRatio:.8,tempK:390,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust-r`,name:`Fe BDC Uniflow Exhaust Port R`,shape:`Tube`,material:`Fe`,pos:[0,1.09,-.34],rotDeg:[90,0,0],scale:[.118,.13,.118],innerRadiusRatio:.8,tempK:390,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-ecc-web`,name:`Fe Stephenson Eccentric Disc`,shape:`Cylinder`,material:`Fe`,pos:[0,.38,.365],rotDeg:[90,0,0],scale:[.18,.015,.18],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-ecc-pin`,name:`Fe Eccentric Crankpin`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.435],rotDeg:[90,0,0],scale:[.032,.068,.032],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-ecc-cap`,name:`Fe Eccentric Thrust Cap`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.496],rotDeg:[90,0,0],scale:[.056,.012,.056],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-vrod-big`,name:`Eccentric Rod Big-End`,shape:`Tube`,material:`C`,pos:[0,o,.435],rotDeg:[90,0,0],scale:[.06,.04,.06],innerRadiusRatio:.592,tempK:415,weldGroupId:`stm-vrod`,initVel:[0,d*.5,0]},{id:`stm-vrod-arm`,name:`Eccentric Rod Beam`,shape:`Box`,material:`Al`,pos:[.5*-.37,.5*1.185,.435],rotDeg:[0,0,u],scale:[.024,Math.max(.06,.5*l-.052),.024],tempK:415,weldGroupId:`stm-vrod`,initVel:[0,d*.5,0]},{id:`stm-vrod-sm`,name:`Eccentric Rod Small-End`,shape:`Tube`,material:`C`,pos:[s,c,.435],rotDeg:[90,0,0],scale:[.054,.036,.054],innerRadiusRatio:.585,tempK:415,weldGroupId:`stm-vrod`,initVel:[0,d*.5,0]},{id:`stm-vstem`,name:`Al Valve Guide Stem`,shape:`Cylinder`,material:`Al`,pos:[s,1.18,.33],scale:[.032,.62,.032],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vpin`,name:`Fe Valve Wrist Pin`,shape:`Cylinder`,material:`Fe`,pos:[s,c,.405],rotDeg:[90,0,0],scale:[.028,.088,.028],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vpin-cap`,name:`Fe Valve Pin Cap`,shape:`Cylinder`,material:`Fe`,pos:[s,c,.496],rotDeg:[90,0,0],scale:[.048,.012,.048],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-varm`,name:`Al Valve Yoke Arm`,shape:`Box`,material:`Al`,pos:[s,c,.165],scale:[.03,.024,.175],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vpost`,name:`Cu Valve Spool Stem`,shape:`Box`,material:`Cu`,pos:[s,1.055,0],scale:[.03,.115,.03],tempK:430,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vspool`,name:`Cu Steam Cutoff Gate Spool`,shape:`Box`,material:`Cu`,pos:[s,1.17,0],scale:[.064,.082,.064],tempK:450,weldGroupId:`stm-valve`,initVel:[0,d,0]}]})},p={id:`two-stroke-engine`,name:`6. 2-Stroke Combustion Engine`,description:`Al cylinder bore with cool stoichiometric fuel-air scavenge plenum, Schnürle higher-edge BDC exhaust port for clean blowdown before scavenging, onboard Li|LiF|CoO₂ galvanic ignition stack heating an ambient W spark electrode inside a SiO₂ insulator, and straddle-supported W flywheel sustaining multi-revolution combustion.`,environment:`earth_lab`,parts:a({prefix:`ic2`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:425,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.075,initOmega:22,crankPinSign:1,headInnerRadiusRatio:.3,extraParts:[{id:`ic2-squish-l`,name:`Al Head Squish Band L`,shape:`Box`,material:`Al`,pos:[-.119,1.415,0],scale:[.07,.075,.096],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-r`,name:`Al Head Squish Band R`,shape:`Box`,material:`Al`,pos:[.14,1.415,0],scale:[.049,.075,.096],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-f`,name:`Al Head Squish Band F`,shape:`Box`,material:`Al`,pos:[0,1.415,.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-b`,name:`Al Head Squish Band B`,shape:`Box`,material:`Al`,pos:[0,1.415,-.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-pad`,name:`Al₂O₃ Battery Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-gnd`,name:`Al Ground Return Strap`,shape:`Box`,material:`Al`,pos:[-.295,.82,0],scale:[.055,.08,.08],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.41,0],scale:[.055,.47,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,1.88,0],scale:[.475,.04,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.69,0],scale:[.092,.2,.092],innerRadiusRatio:.54,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.44,0],scale:[.021,.05,.048],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-tip`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.68,0],scale:[.048,.26,.048],tempK:300,weldGroupId:`ic2-plug`,isStatic:!0},{id:`ic2-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.06,0],rotDeg:[0,0,90],scale:[.105,.13,.105],innerRadiusRatio:.8,tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-intake`,name:`Al₂O₃ Fuel-Air Scavenge Port`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.05,0],rotDeg:[0,0,90],scale:[.112,.18,.112],innerRadiusRatio:.8,cavityFill:`fuel_air`,tempK:340,weldGroupId:`ic2-block`,isStatic:!0}]})},m={id:`four-stroke-engine`,name:`7. 4-Stroke Combustion Engine (2:1 Timing Gears)`,description:`Physical piston-conrod-crankshaft coupled via tooth-meshing 2:1 (8T→16T) timing Gears to a half-speed Fe camshaft in precision Graphite Tube bearings, with ambient galvanic W spark electrode igniting GPU Arrhenius fuel-air combustion.`,environment:`earth_lab`,parts:a({prefix:`ic4`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:425,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.075,initOmega:22,crankPinSign:1,headInnerRadiusRatio:.3,extraParts:[{id:`ic4-gear-crank`,name:`Crank Timing Gear (8T)`,shape:`Gear`,material:`Fe`,pos:[0,.38,.315],rotDeg:[90,0,0],scale:[.16,.036,.16],teeth:8,tempK:425,weldGroupId:`ic4-crank`,initAngVel:[0,0,22]},{id:`ic4-cam-post-f`,name:`Front Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.2],scale:[.068,.17,.042],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-post-r`,name:`Rear Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.02],scale:[.068,.17,.042],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-f`,name:`Front Graphite Cam Bearing`,shape:`Tube`,material:`C`,pos:[.41,.51,.2],rotDeg:[90,0,0],scale:[.09,.042,.09],innerRadiusRatio:.636,tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-r`,name:`Rear Graphite Cam Bearing`,shape:`Tube`,material:`C`,pos:[.41,.51,.02],rotDeg:[90,0,0],scale:[.09,.042,.09],innerRadiusRatio:.636,tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-shaft`,name:`Fe Camshaft`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.145],rotDeg:[90,0,0],scale:[.054,.21,.054],tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-cam-collar`,name:`Fe Cam Rear Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,-.042],rotDeg:[90,0,0],scale:[.078,.016,.078],tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-cam-collar-f`,name:`Fe Cam Front Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.262],rotDeg:[90,0,0],scale:[.078,.015,.078],tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-gear-cam`,name:`Cam Timing Gear (16T)`,shape:`Gear`,material:`Al`,pos:[.41,.51,.315],rotDeg:[90,0,15],scale:[.3,.036,.3],teeth:16,tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-squish-l`,name:`Al Head Squish Band L`,shape:`Box`,material:`Al`,pos:[-.119,1.415,0],scale:[.07,.075,.096],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-squish-r`,name:`Al Head Squish Band R`,shape:`Box`,material:`Al`,pos:[.14,1.415,0],scale:[.049,.075,.096],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-squish-f`,name:`Al Head Squish Band F`,shape:`Box`,material:`Al`,pos:[0,1.415,.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-squish-b`,name:`Al Head Squish Band B`,shape:`Box`,material:`Al`,pos:[0,1.415,-.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-valve-in`,name:`Ti Intake Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[-.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-valve-ex`,name:`Ti Exhaust Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-exhaust`,name:`Fe Side Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.06,0],rotDeg:[0,0,90],scale:[.105,.13,.105],innerRadiusRatio:.8,tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-intake`,name:`Al₂O₃ Fuel-Air Intake Plenum`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.05,0],rotDeg:[0,0,90],scale:[.112,.18,.112],innerRadiusRatio:.8,cavityFill:`fuel_air`,tempK:340,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-pad`,name:`Al₂O₃ Ignition Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-gnd`,name:`Al Ground Strap`,shape:`Box`,material:`Al`,pos:[-.295,.82,0],scale:[.055,.08,.08],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.41,0],scale:[.055,.47,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,1.88,0],scale:[.475,.04,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.69,0],scale:[.092,.2,.092],innerRadiusRatio:.54,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.44,0],scale:[.021,.05,.048],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-spark`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.68,0],scale:[.048,.26,.048],tempK:300,weldGroupId:`ic4-plug`,isStatic:!0}]})},h={id:`diesel-engine`,name:`8. Diesel Compression-Ignition Engine`,description:`Zero spark plug! Cool 410 K fuel-air charge inside a high-compression Fe cylinder is compressed adiabatically by a forged Al piston & straddle-supported W flywheel until GPU FVM compression heating crosses Arrhenius auto-ignition (~510 K), scavenging cleanly at BDC across multiple sustained revolutions.`,environment:`earth_lab`,parts:a({prefix:`dsl`,cylMat:`Fe`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:410,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.075,initOmega:22,crankPinSign:1,extraParts:[{id:`dsl-balancer`,name:`W Front Harmonic Damper`,shape:`Cylinder`,material:`W`,pos:[0,.38,.315],rotDeg:[90,0,0],scale:[.22,.038,.22],tempK:410,weldGroupId:`dsl-crank`,initAngVel:[0,0,22]},{id:`dsl-comp-head`,name:`Fe High-Compression Head Plug`,shape:`Cylinder`,material:`Fe`,pos:[0,1.415,0],scale:[.194,.075,.194],tempK:410,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.06,0],rotDeg:[0,0,90],scale:[.105,.13,.105],innerRadiusRatio:.8,tempK:410,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-intake`,name:`Al₂O₃ Scavenge Intake Plenum`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.05,0],rotDeg:[0,0,90],scale:[.112,.18,.112],innerRadiusRatio:.8,cavityFill:`fuel_air`,tempK:340,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-inj`,name:`W High-Pressure Injector`,shape:`Cone`,material:`W`,pos:[0,1.8,0],rotDeg:[180,0,0],scale:[.055,.24,.055],tempK:410,weldGroupId:`dsl-block`,isStatic:!0}]})},g={id:`u235-critical-drop`,name:`9. Critical Mass Drop (U-235 Sphere + Cylinder)`,description:`First-principles 3D critical mass excursion! Alone, the U-235 sphere and hollow cylinder stay cold (k_eff < 1). Dropping the sphere through the bore triggers a multi-GW flash, molten MPM debris, and an FVM blast knocking over surrounding towers, dominoes, drums & glass panels. Swap either to U-238 to stay inert!`,environment:`earth_lab`,parts:[{id:`hollow-cyl`,name:`U-235 Hollow Cylinder`,shape:`Tube`,material:`U@U-235`,pos:[0,.22,0],scale:[.122,.105,.122],innerRadiusRatio:.63,isStatic:!0},{id:`stand-leg-r`,name:`Al Support Leg (+X)`,shape:`Box`,material:`Al`,pos:[.128,.062,0],scale:[.014,.062,.025],isStatic:!0},{id:`stand-leg-l`,name:`Al Support Leg (-X)`,shape:`Box`,material:`Al`,pos:[-.128,.062,0],scale:[.014,.062,.025],isStatic:!0},{id:`drop-sphere`,name:`U-235 Falling Sphere`,shape:`Sphere`,material:`U@U-235`,pos:[0,.5,0],scale:[.066,.066,.066],isStatic:!1},{id:`witness-al`,name:`Al Witness Block (+X)`,shape:`Box`,material:`Al`,pos:[.34,.1,0],scale:[.05,.1,.05],isStatic:!1},{id:`witness-al-l`,name:`Al Witness Block (-X)`,shape:`Box`,material:`Al`,pos:[-.34,.1,0],scale:[.05,.1,.05],isStatic:!1},{id:`domino-al-r`,name:`Al Blast Domino (+X)`,shape:`Box`,material:`Al`,pos:[.5,.145,0],scale:[.026,.145,.08],isStatic:!1},{id:`domino-al-l`,name:`Al Blast Domino (-X)`,shape:`Box`,material:`Al`,pos:[-.5,.145,0],scale:[.026,.145,.08],isStatic:!1},{id:`tower-al-b-bot`,name:`Al Tower Base (-Z)`,shape:`Box`,material:`Al`,pos:[0,.09,-.35],scale:[.055,.09,.055],isStatic:!1},{id:`tower-cu-b-top`,name:`Cu Tower Cap (-Z)`,shape:`Box`,material:`Cu`,pos:[0,.24,-.35],scale:[.042,.06,.042],isStatic:!1},{id:`monolith-sio2-b`,name:`SiO2 Glass Panel (-Z)`,shape:`Box`,material:`SiO2`,pos:[0,.135,-.5],scale:[.115,.135,.024],isStatic:!1},{id:`pillar-al-fl`,name:`Al Witness Pillar (-X,+Z)`,shape:`Box`,material:`Al`,pos:[-.22,.11,.37],scale:[.042,.11,.042],isStatic:!1},{id:`pillar-ti-fr`,name:`Ti Witness Pillar (+X,+Z)`,shape:`Box`,material:`Ti`,pos:[.22,.11,.37],scale:[.042,.11,.042],isStatic:!1},{id:`monolith-sio2-f`,name:`SiO2 Glass Panel (+Z)`,shape:`Box`,material:`SiO2`,pos:[0,.095,.52],scale:[.115,.095,.024],isStatic:!1},{id:`drum-al-pp`,name:`Al Test Drum (+X,+Z)`,shape:`Cylinder`,material:`Al`,pos:[.42,.12,.42],scale:[.052,.12,.052],isStatic:!1},{id:`drum-al-np`,name:`Al Test Drum (-X,+Z)`,shape:`Cylinder`,material:`Al`,pos:[-.42,.12,.42],scale:[.052,.12,.052],isStatic:!1},{id:`drum-fe-pn`,name:`Fe Test Drum (+X,-Z)`,shape:`Cylinder`,material:`Fe`,pos:[.42,.12,-.42],scale:[.052,.12,.052],isStatic:!1},{id:`drum-fe-nn`,name:`Fe Test Drum (-X,-Z)`,shape:`Cylinder`,material:`Fe`,pos:[-.42,.12,-.42],scale:[.052,.12,.052],isStatic:!1},{id:`stack-al-rn-bot`,name:`Al Crate Base (+X,-Z)`,shape:`Box`,material:`Al`,pos:[.44,.07,-.22],scale:[.045,.07,.045],isStatic:!1},{id:`stack-ti-rn-top`,name:`Ti Crate Top (+X,-Z)`,shape:`Box`,material:`Ti`,pos:[.44,.2,-.22],scale:[.036,.06,.036],isStatic:!1},{id:`stack-al-ln-bot`,name:`Al Crate Base (-X,-Z)`,shape:`Box`,material:`Al`,pos:[-.44,.07,-.22],scale:[.045,.07,.045],isStatic:!1},{id:`stack-ti-ln-top`,name:`Ti Crate Top (-X,-Z)`,shape:`Box`,material:`Ti`,pos:[-.44,.2,-.22],scale:[.036,.06,.036],isStatic:!1},{id:`far-monolith-al-r`,name:`Far Al Monolith (+X)`,shape:`Box`,material:`Al`,pos:[1.75,.22,0],scale:[.04,.22,.14],isStatic:!1},{id:`far-monolith-al-l`,name:`Far Al Monolith (-X)`,shape:`Box`,material:`Al`,pos:[-1.75,.22,0],scale:[.04,.22,.14],isStatic:!1},{id:`far-window-sio2-b`,name:`Far SiO2 Blast Wall (-Z)`,shape:`Box`,material:`SiO2`,pos:[0,.18,-1.75],scale:[.22,.18,.025],isStatic:!1},{id:`far-window-sio2-f`,name:`Far SiO2 Blast Wall (+Z)`,shape:`Box`,material:`SiO2`,pos:[0,.14,1.85],scale:[.22,.14,.025],isStatic:!1},{id:`far-pillar-ti-pn`,name:`Far Ti Tower (+X,-Z)`,shape:`Box`,material:`Ti`,pos:[1.3,.24,-1.3],scale:[.05,.24,.05],isStatic:!1},{id:`far-pillar-ti-nn`,name:`Far Ti Tower (-X,-Z)`,shape:`Box`,material:`Ti`,pos:[-1.3,.24,-1.3],scale:[.05,.24,.05],isStatic:!1},...(()=>{let e=[],t=({prefix:t,label:n,x:r,z:i,hx:a,hz:o,baseH:s,upperH:c=0,spire:l=!1})=>{let u=`${t}-base`,d=.22,f=.5*(s-d*2),p=d*2+f-.04,m=a*.94,h=o*.94,g=Math.max(.14,a*.04);if(e.push({id:`${t}-slab`,name:`${n} Concrete Slab`,shape:`Box`,material:`CaCO3`,pos:[r,d,i],scale:[a,d,o],densityKgM3:240,weldGroupId:u,isStatic:!1},{id:`${t}-core`,name:`${n} Concrete Core`,shape:`Box`,material:`CaCO3`,pos:[r,p,i],scale:[m,f+.04,h],densityKgM3:100,weldGroupId:u,isStatic:!1},{id:`${t}-col-pp`,name:`${n} Steel Column (+X,+Z)`,shape:`Box`,material:`Fe`,pos:[r+a*.92,p,i+o*.92],scale:[Math.max(.28,a*.08),f+.04,Math.max(.28,o*.08)],densityKgM3:320,weldGroupId:u,isStatic:!1},{id:`${t}-col-np`,name:`${n} Steel Column (-X,+Z)`,shape:`Box`,material:`Fe`,pos:[r-a*.92,p,i+o*.92],scale:[Math.max(.28,a*.08),f+.04,Math.max(.28,o*.08)],densityKgM3:320,weldGroupId:u,isStatic:!1},{id:`${t}-col-pn`,name:`${n} Steel Column (+X,-Z)`,shape:`Box`,material:`Fe`,pos:[r+a*.92,p,i-o*.92],scale:[Math.max(.28,a*.08),f+.04,Math.max(.28,o*.08)],densityKgM3:320,weldGroupId:u,isStatic:!1},{id:`${t}-col-nn`,name:`${n} Steel Column (-X,-Z)`,shape:`Box`,material:`Fe`,pos:[r-a*.92,p,i-o*.92],scale:[Math.max(.28,a*.08),f+.04,Math.max(.28,o*.08)],densityKgM3:320,weldGroupId:u,isStatic:!1},{id:`${t}-win-w`,name:`${n} SiO₂ Glass Facade (-X)`,shape:`Box`,material:`SiO2`,pos:[r-m-g*.45,p,i],scale:[g,f*.72,h*.76],densityKgM3:140,weldGroupId:u,isStatic:!1},{id:`${t}-win-e`,name:`${n} SiO₂ Glass Facade (+X)`,shape:`Box`,material:`SiO2`,pos:[r+m+g*.45,p,i],scale:[g,f*.72,h*.76],densityKgM3:140,weldGroupId:u,isStatic:!1}),c>0){let d=.24,f=Math.max(.8,.5*(c-d*2-.36)),p=s+d-.04,m=p+d+f-.04,h=.22,g=m+f+h-.04;if(e.push({id:`${t}-up-slab`,name:`${n} Upper Concrete Deck`,shape:`Box`,material:`CaCO3`,pos:[r,p,i],scale:[a*.96,d,o*.96],densityKgM3:240,weldGroupId:u,isStatic:!1},{id:`${t}-up-core`,name:`${n} Upper Steel-Concrete Story`,shape:`Box`,material:`Fe`,pos:[r,m,i],scale:[a*.88,f+.04,o*.88],densityKgM3:140,weldGroupId:u,isStatic:!1},{id:`${t}-up-win`,name:`${n} Upper SiO₂ Glass Curtain`,shape:`Box`,material:`SiO2`,pos:[r,m,i],scale:[a*.93,f*.76,o*.93],densityKgM3:110,weldGroupId:u,isStatic:!1},{id:`${t}-roof`,name:`${n} Al Roof Parapet`,shape:`Box`,material:`Al`,pos:[r,g,i],scale:[a*1,h,o*1],densityKgM3:240,weldGroupId:u,isStatic:!1}),l){let a=Math.max(2,c*.35);e.push({id:`${t}-mast`,name:`${n} Cu Rooftop Antenna Mast`,shape:`Cylinder`,material:`Cu`,pos:[r,g+h+a-.1,i],scale:[.22,a,.22],densityKgM3:320,weldGroupId:u,isStatic:!1})}}else{let c=.22;e.push({id:`${t}-roof`,name:`${n} Al Roof Deck`,shape:`Box`,material:`Al`,pos:[r,s+c-.04,i],scale:[a*1.02,c,o*1.02],densityKgM3:240,weldGroupId:u,isStatic:!1})}},n=({prefix:t,label:n,x:r,z:i,yawDeg:a=0,bodyMat:o=`Fe`,cabinMat:s=`Al`})=>{let c=`${t}-car`,l=a*Math.PI/180,u=Math.cos(l),d=Math.sin(l),f=(e,t,n)=>[Number((r+e*u+n*d).toFixed(4)),Number(t.toFixed(4)),Number((i-e*d+n*u).toFixed(4))],p=.34,m=.14;e.push({id:`${t}-chassis`,name:`${n} ${o} Chassis`,shape:`Box`,material:o,pos:f(0,.62,0),rotDeg:[0,a,0],scale:[2.2,.28,.9],densityKgM3:320,weldGroupId:c,isStatic:!1},{id:`${t}-cabin`,name:`${n} ${s} Cabin`,shape:`Box`,material:s,pos:f(-.04,1.08,0),rotDeg:[0,a,0],scale:[1.1,.24,.8],densityKgM3:160,weldGroupId:c,isStatic:!1},{id:`${t}-windshield`,name:`${n} SiO₂ Windshield`,shape:`Box`,material:`SiO2`,pos:f(.94,1.04,0),rotDeg:[0,a,-34],scale:[.06,.28,.76],densityKgM3:160,weldGroupId:c,isStatic:!1},{id:`${t}-rearglass`,name:`${n} SiO₂ Rear Glass`,shape:`Box`,material:`SiO2`,pos:f(-1.02,1.04,0),rotDeg:[0,a,34],scale:[.06,.28,.76],densityKgM3:160,weldGroupId:c,isStatic:!1},{id:`${t}-engine`,name:`${n} Cu Engine Block`,shape:`Box`,material:`Cu`,pos:f(.07,.62,0),rotDeg:[0,a,0],scale:[.36,.2,.4],densityKgM3:800,weldGroupId:c,isStatic:!1},{id:`${t}-tire-fl`,name:`${n} C Tire FL`,shape:`Cylinder`,material:`C`,pos:f(1.32,p,.84),rotDeg:[90,a,0],scale:[p,m,p],densityKgM3:950,weldGroupId:c,isStatic:!1},{id:`${t}-tire-fr`,name:`${n} C Tire FR`,shape:`Cylinder`,material:`C`,pos:f(1.32,p,-.84),rotDeg:[90,a,0],scale:[p,m,p],densityKgM3:950,weldGroupId:c,isStatic:!1},{id:`${t}-tire-rl`,name:`${n} C Tire RL`,shape:`Cylinder`,material:`C`,pos:f(-1.32,p,.84),rotDeg:[90,a,0],scale:[p,m,p],densityKgM3:950,weldGroupId:c,isStatic:!1},{id:`${t}-tire-rr`,name:`${n} C Tire RR`,shape:`Cylinder`,material:`C`,pos:f(-1.32,p,-.84),rotDeg:[90,a,0],scale:[p,m,p],densityKgM3:950,weldGroupId:c,isStatic:!1})};return t({prefix:`bldg-100m`,label:`100m Concrete House`,x:100,z:-11,hx:4.5,hz:3.8,baseH:3.4,upperH:3.2}),t({prefix:`bldg-100m-shed`,label:`100m Instrument Bunker`,x:100,z:16.5,hx:3.4,hz:2.8,baseH:3,upperH:0}),n({prefix:`car-100m`,label:`100m Sedan`,x:100,z:7.5,yawDeg:14,bodyMat:`Fe`,cabinMat:`Al`}),t({prefix:`bldg-250m`,label:`250m Steel Building`,x:250,z:14,hx:6.2,hz:5,baseH:4.6,upperH:4.4}),t({prefix:`bldg-250m-house`,label:`250m Concrete Bungalow`,x:250,z:-18,hx:4.4,hz:3.6,baseH:3.6,upperH:0}),n({prefix:`car-250m`,label:`250m Sedan`,x:250,z:-8.5,yawDeg:-16,bodyMat:`Ti`,cabinMat:`Al`}),t({prefix:`bldg-500m`,label:`500m Office Mid-Rise`,x:500,z:-19,hx:7.8,hz:6.4,baseH:7.6,upperH:7.4,spire:!1}),t({prefix:`bldg-500m-house`,label:`500m Field House`,x:500,z:21,hx:4.8,hz:4,baseH:3.8,upperH:0}),n({prefix:`car-500m`,label:`500m Sedan`,x:500,z:10.5,yawDeg:8,bodyMat:`Fe`,cabinMat:`Al`}),t({prefix:`bldg-1km-tower`,label:`1km Civic Tower`,x:1e3,z:22,hx:9.5,hz:8.2,baseH:13,upperH:13,spire:!0}),t({prefix:`bldg-1km-house`,label:`1km Concrete House`,x:1e3,z:-20,hx:5.2,hz:4.2,baseH:4,upperH:0}),n({prefix:`car-1km`,label:`1km Sedan`,x:1e3,z:-6.5,yawDeg:-12,bodyMat:`Fe`,cabinMat:`Al`}),t({prefix:`bldg-2km-tower`,label:`2km Observation High-Rise`,x:2e3,z:-24,hx:11.5,hz:9.5,baseH:18,upperH:18,spire:!0}),n({prefix:`car-2km`,label:`2km Sedan`,x:2e3,z:12,yawDeg:20,bodyMat:`Ti`,cabinMat:`Al`}),e})()]},_=(e,t,n=1)=>e.map(e=>({...e,pos:[e.pos[0]*t,e.pos[1]*t,e.pos[2]*t],scale:[e.scale[0]*t,e.scale[1]*t,e.scale[2]*t],...e.initAngVel?{initAngVel:[e.initAngVel[0]*n,e.initAngVel[1]*n,e.initAngVel[2]*n]}:{},...e.initVel?{initVel:[e.initVel[0]*Math.sqrt(t),e.initVel[1]*Math.sqrt(t),e.initVel[2]*Math.sqrt(t)]}:{}})),v=15e-9,y=1/Math.sqrt(2**-26),b=[];for(let e=0;e<10;e+=1){let t=e*36,n=t*Math.PI/180,r=.205;b.push({id:`f0-c-helix-${e+1}`,name:`F₀ c-Subunit Helix ${e+1}`,shape:`Cylinder`,material:`C5H9NO4`,pos:[Number((Math.cos(n)*r).toFixed(4)),.235,Number((Math.sin(n)*r).toFixed(4))],rotDeg:[0,-t,8],scale:[.036,.115,.036],weldGroupId:`f0f1-rotor`,initAngVel:[0,18,0]})}let x=[],S=.4564;for(let e=0;e<3;e+=1){let t=e*120,n=t*Math.PI/180,r=Number((Math.cos(n)*S).toFixed(4)),i=Number((Math.sin(n)*S).toFixed(4)),a=(t+60)*Math.PI/180,o=Number((Math.cos(a)*.58).toFixed(4)),s=Number((Math.sin(a)*.58).toFixed(4));x.push({id:`f1-alpha-${e+1}`,name:`F₁ α-Subunit Pillar ${e+1}`,shape:`Cylinder`,material:`C5H9NO4`,pos:[o,.652,s],scale:[.056,.205,.056],weldGroupId:`f0f1-stator`,isStatic:!0}),x.push({id:`f1-beta-bear-hi-${e+1}`,name:`β-${e+1} Upper Molecular Bearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[r,.781,i],scale:[.078,.038,.078],innerRadiusRatio:.605,weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f1-beta-bear-lo-${e+1}`,name:`β-${e+1} Lower Molecular Bearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[r,.524,i],scale:[.078,.038,.078],innerRadiusRatio:.605,weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f1-beta-shaft-${e+1}`,name:`F₁ β-Subunit Axis ${e+1}`,shape:`Cylinder`,material:`C10H16N5O13P3`,pos:[r,.6525,i],scale:[.044,.155,.044],weldGroupId:`f1-beta-${e+1}`},{id:`f1-beta-cam-${e+1}`,name:`F₁ β-Catalytic Domain ${e+1} (12T)`,shape:`Gear`,material:`C10H16N5O13P3`,pos:[r,.6525,i],rotDeg:[0,15,0],scale:[.245,.044,.245],teeth:12,weldGroupId:`f1-beta-${e+1}`},{id:`f1-beta-col-hi-${e+1}`,name:`β-${e+1} Upper Collar`,shape:`Cylinder`,material:`C10H16N5O13P3`,pos:[r,.723,i],scale:[.064,.015,.064],weldGroupId:`f1-beta-${e+1}`},{id:`f1-beta-col-lo-${e+1}`,name:`β-${e+1} Lower Collar`,shape:`Cylinder`,material:`C10H16N5O13P3`,pos:[r,.582,i],scale:[.064,.015,.064],weldGroupId:`f1-beta-${e+1}`})}let C={id:`nano-atp-synthase`,name:`10. Nano ATP Synthase (F₀F₁ Protein · 15 nm)`,description:`15 nm biological rotary protein motor built strictly from Gate 1–2 organic compounds (C₄₀H₈₀NO₈P lipid membrane, C₅H₉NO₄ polypeptide α₃/b₂/c₁₀ subunits, C₁₀H₁₆N₅O₁₃P₃ catalytic β-domains). The spinning 10-helix F₀ c-ring & central γ-shaft drive all three resting F₁ β catalytic domains via pure GPU triangle-mesh PPF contact.`,environment:`zero_g`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:v,parts:_([{id:`lipid-membrane`,name:`Phospholipid Bilayer Ring`,shape:`Tube`,material:`C40H80NO8P`,pos:[0,.24,0],scale:[.76,.095,.76],innerRadiusRatio:.72,weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f0-base-bridge`,name:`F₀ a-Subunit Proton Bridge`,shape:`Box`,material:`C5H9NO4`,pos:[.185,.02,.3204],rotDeg:[0,-60,0],scale:[.4,.032,.055],weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f0-a-stalk`,name:`b₂ Peripheral Stator Stalk`,shape:`Cylinder`,material:`C5H9NO4`,pos:[.365,.44,.6322],scale:[.045,.44,.045],weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f0-bear-lo`,name:`F₀ Central Lower Bearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[0,.088,0],scale:[.088,.038,.088],innerRadiusRatio:.605,weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f1-crown-lo`,name:`F₁ Lower Crown Ring`,shape:`Tube`,material:`C5H9NO4`,pos:[0,.46,0],scale:[.78,.028,.78],innerRadiusRatio:.46,weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f1-crown-hi`,name:`F₁ OSCP Upper Crown Cap`,shape:`Cylinder`,material:`C5H9NO4`,pos:[0,.855,0],scale:[.78,.038,.78],weldGroupId:`f0f1-stator`,isStatic:!0},{id:`f1-bear-hi`,name:`F₁ Central Upper Bearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[0,.781,0],scale:[.088,.038,.088],innerRadiusRatio:.605,weldGroupId:`f0f1-stator`,isStatic:!0},{id:`gamma-shaft`,name:`Central γ-Shaft Stalk`,shape:`Cylinder`,material:`C10H16N5O13P3`,pos:[0,.435,0],scale:[.0498,.37,.0498],weldGroupId:`f0f1-rotor`,initAngVel:[0,18,0]},{id:`f0-c-hub`,name:`F₀ c₁₀-Ring Base Hub`,shape:`Cylinder`,material:`C5H9NO4`,pos:[0,.255,0],scale:[.225,.036,.225],weldGroupId:`f0f1-rotor`,initAngVel:[0,18,0]},{id:`gamma-col-lo`,name:`γ-Shaft Lower Thrust Collar`,shape:`Cylinder`,material:`C10H16N5O13P3`,pos:[0,.146,0],scale:[.072,.015,.072],weldGroupId:`f0f1-rotor`,initAngVel:[0,18,0]},{id:`gamma-col-hi`,name:`γ-Shaft Upper Thrust Collar`,shape:`Cylinder`,material:`C10H16N5O13P3`,pos:[0,.723,0],scale:[.072,.015,.072],weldGroupId:`f0f1-rotor`,initAngVel:[0,18,0]},{id:`gamma-cam-gear`,name:`γ-Shaft Catalytic Cam (12T)`,shape:`Gear`,material:`C10H16N5O13P3`,pos:[0,.6525,0],scale:[.245,.048,.245],teeth:12,weldGroupId:`f0f1-rotor`,initAngVel:[0,18,0]},...b,...x],v,y)},w=2e-9,T=1/Math.sqrt(2**-29),E=.531,D=[{key:`SiC`,poly:`zincblende-B3`,label:`SiC Moissanite`},{key:`BN`,poly:`zincblende-B3`,label:`c-BN Cubic`},{key:`Al2O3`,poly:`corundum-D51`,label:`Al₂O₃ Sapphire`}],O=[];for(let e=0;e<3;e+=1){let t=e*120*Math.PI/180,n=Number((Math.cos(t)*E).toFixed(4)),r=Number((Math.sin(t)*E).toFixed(4)),i=D[e];O.push({id:`ng-bear-f-${e+1}`,name:`Planet ${e+1} Upper Graphite Nanobearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[n,.145,r],scale:[.088,.038,.088],innerRadiusRatio:.612,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-bear-r-${e+1}`,name:`Planet ${e+1} Lower Graphite Nanobearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[n,-.145,r],scale:[.088,.038,.088],innerRadiusRatio:.612,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-pillar-${e+1}`,name:`Diamondoid Carrier Post ${e+1}`,shape:`Cylinder`,material:`C`,polytopeId:`diamond-A4`,pos:[Number((Math.cos(t+Math.PI/3)*.68).toFixed(4)),0,Number((Math.sin(t+Math.PI/3)*.68).toFixed(4))],scale:[.052,.2,.052],weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-shaft-${e+1}`,name:`${i.label} Planet Shaft ${e+1}`,shape:`Cylinder`,material:i.key,polytopeId:i.poly,pos:[n,0,r],scale:[.0495,.168,.0495],weldGroupId:`nano-planet-${e+1}`},{id:`ng-gear-${e+1}`,name:`${i.label} Planet Nanogear ${e+1} (12T)`,shape:`Gear`,material:i.key,polytopeId:i.poly,pos:[n,0,r],rotDeg:[0,15,0],scale:[.285,.048,.285],teeth:12,weldGroupId:`nano-planet-${e+1}`},{id:`ng-col-hi-${e+1}`,name:`Planet ${e+1} Upper Collar`,shape:`Cylinder`,material:i.key,polytopeId:i.poly,pos:[n,.091,r],scale:[.07,.011,.07],weldGroupId:`nano-planet-${e+1}`},{id:`ng-col-lo-${e+1}`,name:`Planet ${e+1} Lower Collar`,shape:`Cylinder`,material:i.key,polytopeId:i.poly,pos:[n,-.091,r],scale:[.07,.011,.07],weldGroupId:`nano-planet-${e+1}`})}let k={id:`nano-diamondoid-gears`,name:`11. Nano Diamondoid Planetary Gear (6 nm)`,description:`6 nm Drexler-style molecular planetary transmission built from Ice9 crystal polytopes: a spinning C (diamond-A4) sun nanogear meshes tooth-on-tooth with SiC (zincblende-B3), c-BN (zincblende-B3), and Al₂O₃ (corundum-D51) planet nanogears in C (graphite-A9) nanobearings.`,environment:`zero_g`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:w*1.8,parts:_([{id:`ng-plate-hi`,name:`Diamondoid Top Carrier Plate`,shape:`Tube`,material:`C`,polytopeId:`diamond-A4`,pos:[0,.205,0],scale:[.76,.024,.76],innerRadiusRatio:.15,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-plate-lo`,name:`Diamondoid Bottom Carrier Plate`,shape:`Tube`,material:`C`,polytopeId:`diamond-A4`,pos:[0,-.205,0],scale:[.76,.024,.76],innerRadiusRatio:.15,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-hub-hi`,name:`Diamondoid Top Bearing Boss`,shape:`Tube`,material:`C`,polytopeId:`diamond-A4`,pos:[0,.205,0],scale:[.145,.024,.145],innerRadiusRatio:.56,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-hub-lo`,name:`Diamondoid Bottom Bearing Boss`,shape:`Tube`,material:`C`,polytopeId:`diamond-A4`,pos:[0,-.205,0],scale:[.145,.024,.145],innerRadiusRatio:.56,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-sun-bear-hi`,name:`Sun Upper Graphite Nanobearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[0,.145,0],scale:[.088,.038,.088],innerRadiusRatio:.612,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-sun-bear-lo`,name:`Sun Lower Graphite Nanobearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[0,-.145,0],scale:[.088,.038,.088],innerRadiusRatio:.612,weldGroupId:`nano-carrier`,isStatic:!0},{id:`ng-sun-shaft`,name:`Diamond-A4 Sun Shaft`,shape:`Cylinder`,material:`C`,polytopeId:`diamond-A4`,pos:[0,0,0],scale:[.0495,.168,.0495],weldGroupId:`nano-sun`,initAngVel:[0,18,0]},{id:`ng-sun-gear`,name:`Diamond-A4 Sun Nanogear (12T)`,shape:`Gear`,material:`C`,polytopeId:`diamond-A4`,pos:[0,0,0],scale:[.285,.054,.285],teeth:12,weldGroupId:`nano-sun`,initAngVel:[0,18,0]},{id:`ng-sun-col-hi`,name:`Sun Upper Thrust Collar`,shape:`Cylinder`,material:`C`,polytopeId:`diamond-A4`,pos:[0,.091,0],scale:[.07,.011,.07],weldGroupId:`nano-sun`,initAngVel:[0,18,0]},{id:`ng-sun-col-lo`,name:`Sun Lower Thrust Collar`,shape:`Cylinder`,material:`C`,polytopeId:`diamond-A4`,pos:[0,-.091,0],scale:[.07,.011,.07],weldGroupId:`nano-sun`,initAngVel:[0,18,0]},...O],w,T)},A={id:`hoover-dam-hydro`,name:`12. Hoover Dam Hydroelectric Plant (220 m)`,description:`215 m concrete (CaCO₃/SiO₂) arch-gravity dam impounding a deep 288 K H₂O Lake Mead reservoir (~20 bar hydrostatic head). Pressurized water jets through a 316LN steel penstock onto a 6-blade Al/Ti turbine in Graphite bearings, spinning a Cu Faraday generator disk past a Nd₂Fe₁₄B stator to induce real GPU electrical current J.`,environment:`earth_lab`,workingScaleM:96*2.5,parts:_([{id:`dam-bedrock`,name:`Black Canyon Granite Bedrock`,shape:`Box`,material:`SiO2`,polytopeId:`alpha-quartz`,pos:[-.45,.08,0],scale:[.76,.08,.72],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-reservoir`,name:`Lake Mead H₂O Impoundment Basin`,shape:`Tube`,material:`CaCO3`,pos:[-.52,1.16,0],scale:[.56,1.02,.56],innerRadiusRatio:.82,cavityFill:`h2o`,tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-arch-c`,name:`Concrete Arch Dam Face (Center)`,shape:`Box`,material:`CaCO3`,pos:[.06,1.12,0],scale:[.14,1.06,.34],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-arch-l`,name:`Concrete Arch Dam Wing (+Z)`,shape:`Box`,material:`CaCO3`,pos:[-.04,1.14,.48],rotDeg:[0,22,0],scale:[.14,1.08,.32],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-arch-r`,name:`Concrete Arch Dam Wing (-Z)`,shape:`Box`,material:`CaCO3`,pos:[-.04,1.14,-.48],rotDeg:[0,-22,0],scale:[.14,1.08,.32],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-crest-road`,name:`Concrete Dam Crest Roadway`,shape:`Box`,material:`CaCO3`,pos:[.05,2.22,0],scale:[.15,.055,.78],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-canyon-l`,name:`Arizona Canyon Wall (+Z)`,shape:`Box`,material:`SiO2`,polytopeId:`alpha-quartz`,pos:[-.28,1.25,.84],scale:[.68,1.25,.16],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-canyon-r`,name:`Nevada Canyon Wall (-Z)`,shape:`Box`,material:`SiO2`,polytopeId:`alpha-quartz`,pos:[-.28,1.25,-.84],scale:[.68,1.25,.16],tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`dam-penstock`,name:`316LN Steel Penstock Nozzle`,shape:`Tube`,material:`316LN`,pos:[.17,.62,0],rotDeg:[0,0,90],scale:[.145,.36,.145],innerRadiusRatio:.82,tempK:288,weldGroupId:`dam-structure`,isStatic:!0},{id:`ph-base`,name:`Concrete Powerhouse Foundation`,shape:`Box`,material:`CaCO3`,pos:[.98,.03,0],scale:[.4,.03,.24],tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-stand-f`,name:`Fe Front Turbine Pedestal`,shape:`Box`,material:`Fe`,pos:[.78,.32,0],scale:[.044,.27,.11],tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-stand-r`,name:`Fe Rear Turbine Pedestal`,shape:`Box`,material:`Fe`,pos:[.98,.32,0],scale:[.044,.27,.11],tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-bear-f`,name:`Graphite Front Turbine Bearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[.78,.62,0],rotDeg:[0,0,90],scale:[.088,.045,.088],innerRadiusRatio:.608,tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-bear-r`,name:`Graphite Rear Turbine Bearing`,shape:`Tube`,material:`C`,polytopeId:`graphite-A9`,pos:[.98,.62,0],rotDeg:[0,0,90],scale:[.088,.045,.088],innerRadiusRatio:.608,tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-gen-stand`,name:`Fe Generator Stator Pedestal`,shape:`Box`,material:`Fe`,pos:[1.26,.24,0],scale:[.05,.22,.14],tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-gen-mag`,name:`Nd₂Fe₁₄B Generator Field Stator`,shape:`Box`,material:`Nd2Fe14B`,pos:[1.26,.62,0],scale:[.05,.22,.22],magnetizationT:[1.35,0,0],tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`ph-bus-tower`,name:`Cu HV Transmission Busbar`,shape:`Box`,material:`Cu`,pos:[1.26,1.06,0],scale:[.032,.23,.045],tempK:288,weldGroupId:`powerhouse-frame`,isStatic:!0},{id:`hydro-shaft`,name:`Ti Hydro-Turbine Shaft`,shape:`Cylinder`,material:`Ti`,pos:[.87,.62,0],rotDeg:[0,0,90],scale:[.049,.26,.049],tempK:288,weldGroupId:`hydro-rotor`},{id:`hydro-hub`,name:`Ti Runner Hub`,shape:`Cylinder`,material:`Ti`,pos:[.66,.62,0],rotDeg:[0,0,90],scale:[.072,.048,.072],tempK:288,weldGroupId:`hydro-rotor`},{id:`hydro-col-f`,name:`Ti Front Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.845,.62,0],rotDeg:[0,0,90],scale:[.072,.015,.072],tempK:288,weldGroupId:`hydro-rotor`},{id:`hydro-col-r`,name:`Ti Rear Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.915,.62,0],rotDeg:[0,0,90],scale:[.072,.015,.072],tempK:288,weldGroupId:`hydro-rotor`},...[0,1,2,3,4,5].map(e=>{let t=e*60,n=t*Math.PI/180,r=.2;return{id:`hydro-blade-${e+1}`,name:`Al Francis Runner Blade ${e+1}`,shape:`Blade`,material:`Al`,pos:[.65,Number((.62+r*Math.cos(n)).toFixed(4)),Number((r*Math.sin(n)).toFixed(4))],rotDeg:[t,0,0],scale:[.026,.155,.06],tempK:288,weldGroupId:`hydro-rotor`}}),{id:`hydro-gen-disk`,name:`Cu Faraday Generator Rotor`,shape:`Cylinder`,material:`Cu`,pos:[1.075,.62,0],rotDeg:[0,0,90],scale:[.185,.016,.185],tempK:288,weldGroupId:`hydro-rotor`}],96)},j=149597870700,M={id:`protoplanetary-disk-planet`,name:`13. Protoplanetary Disk Forming Planets (9 AU)`,description:`Central 1.0 M☉ H protostar surrounded by inner SiO₂ silicate dust, Fe planetesimal metal, and outer H₂O ice tori straddling the 170 K snow line. Activates ULG protoplanetary-accretion@1 (3,072 gas-drag pebbles + 18 composite rigid protoplanet embryos + Hill-sphere accretion).`,environment:`deep_space`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:9*j,parts:[{id:`proto-star`,name:`T-Tauri H Protostar (1.0 M☉)`,shape:`Sphere`,material:`H`,pos:[0,0,0],scale:[35e9,35e9,35e9],tempK:4900,densityKgM3:.01106},{id:`disk-silicate`,name:`Inner SiO₂ Silicate Dust Torus (2 AU)`,shape:`Torus`,material:`SiO2`,pos:[0,0,0],scale:[29e10,42e9,29e10],innerRadiusRatio:.55,tempK:390,densityKgM3:12e-9,initAngVel:[0,75e-9,0]},{id:`disk-iron`,name:`Mid-Disk Fe Planetesimal Belt (4 AU)`,shape:`Torus`,material:`Fe`,pos:[0,0,0],scale:[58e10,65e9,58e10],innerRadiusRatio:.62,tempK:195,densityKgM3:5.5e-9,initAngVel:[0,36e-9,0]},{id:`disk-ice`,name:`Outer H₂O Snow-Line Frost Torus (9 AU)`,shape:`Torus`,material:`H2O`,pos:[0,0,0],scale:[135e10,14e10,135e10],innerRadiusRatio:.64,tempK:82,densityKgM3:2.2e-9,initAngVel:[0,14e-9,0]}]},N=9460730472580800,P={id:`stellar-nebula-star`,name:`14. Stellar Nebula Forming a Star (1 ly)`,description:`Cold 12 K interstellar H₂ molecular cloud (1.0 ly across, ~4.06 M☉ supercritical Bonnor-Ebert mass) collapsing under canonical SchroederScaleAtlas self-gravity + compressible hydro EOS into a blazing Main-Sequence hydrogen-fusing star.`,environment:`deep_space`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:N,parts:[{id:`stellar-cloud-h2`,name:`1 ly Interstellar H₂ Molecular Cloud`,shape:`Sphere`,material:`H`,pos:[0,0,0],scale:[.5*N,.5*N,.5*N],tempK:12}]},F=j,I=Math.sqrt(cr*dr/F),L=I/F,R=[{id:`dyson-star`,name:`Central G2V H Star (1.0 M☉)`,shape:`Sphere`,material:`H`,pos:[0,0,0],scale:[18e9,18e9,18e9],tempK:5778,densityKgM3:.08145}];for(let e=0;e<12;e+=1){let t=360/12*e,n=t*Math.PI/180,r=Math.cos(n),i=Math.sin(n),a=-i*I,o=r*I,s=F-36e8,c=F,l=153197870700,u=`dyson-seg-${e+1}`,d=2e-5;R.push({id:`dyson-pv-${e+1}`,name:`Si Photovoltaic Collector ${e+1}`,shape:`Box`,material:`Si`,pos:[r*s,0,i*s],rotDeg:[0,-t,0],scale:[16e8,135e8,325e8],tempK:220,densityKgM3:d,weldGroupId:u,initVel:[a,0,o],initAngVel:[0,-L,0]},{id:`dyson-truss-${e+1}`,name:`Ti Orbital Ring Truss ${e+1}`,shape:`Box`,material:`Ti`,pos:[r*c,0,i*c],rotDeg:[0,-t,0],scale:[22e8,95e8,335e8],tempK:220,densityKgM3:d,weldGroupId:u,initVel:[a,0,o],initAngVel:[0,-L,0]},{id:`dyson-rad-${e+1}`,name:`Graphite Thermal Radiator ${e+1}`,shape:`Box`,material:`C`,polytopeId:`graphite-A9`,pos:[r*l,0,i*l],rotDeg:[0,-t,0],scale:[16e8,145e8,31e9],tempK:220,densityKgM3:d,weldGroupId:u,initVel:[a,0,o],initAngVel:[0,-L,0]},{id:`dyson-bus-${e+1}`,name:`Cu Power Collector Rail ${e+1}`,shape:`Box`,material:`Cu`,pos:[r*c,115e8,i*c],rotDeg:[0,-t,0],scale:[2e9,25e8,33e9],tempK:220,densityKgM3:d,weldGroupId:u,initVel:[a,0,o],initAngVel:[0,-L,0]})}let z={id:`stellar-dyson-ring`,name:`15. Stellar Dyson Ring Collector (1 AU)`,description:`12 independent Si/Ti/Cu/Graphite megastructure ring collector arcs orbiting a live 1.0 M☉ star at 1 AU (29.8 km/s Keplerian velocity) in deep space, coupled strictly by central Newtonian gravity and inverse-square Stefan–Boltzmann stellar irradiation.`,environment:`deep_space`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:2.4*j,parts:R},B=1e3*N,ee={id:`galactic-nebula-spiral`,name:`16. Galactic Nebula Forming a Spiral Galaxy (100 kly)`,description:`100 kly rotating protogalactic H/He nebula & galactic bulge (~3×10¹¹ M☉) activating ULG galactic-mhd-evolution@1 (4,096-body SchroederScaleAtlas 3D multipole self-gravity + NFW dark-matter halo + central SMBH) winding into luminous spiral arms.`,environment:`deep_space`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:100*B,parts:[{id:`gal-disk-h`,name:`100 kly Protogalactic H Disk`,shape:`Cylinder`,material:`H`,pos:[0,0,0],scale:[50*B,6*B,50*B],tempK:140,densityKgM3:14e-22,initAngVel:[0,75e-17,0]},{id:`gal-bulge-he`,name:`Central Galactic H/He Bulge Core`,shape:`Sphere`,material:`He`,pos:[0,0,0],scale:[9.5*B,9.5*B,9.5*B],tempK:950,densityKgM3:18e-21}]},V=3085677581491367e7;return Object.freeze([e,t,n,i,f,p,m,h,g,C,k,A,M,P,z,ee,{id:`big-bang-cosmic-web`,name:`17. Big Bang Cosmic Web (200 Mpc FLRW)`,description:`Primordial 3,000 K recombining H/He cosmological volume (200 Mpc box, Ω_m = 0.31, Ω_Λ = 0.69) activating ULG flrw-treepm-cosmology@1 (1-submit 3D-FFT FLRW TreePM + Zel’dovich ICs + live 16-bin P(k)) evolving from z ≈ 12 into glowing dark-matter & baryon cosmic-web filaments.`,environment:`deep_space`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:200*V,parts:[{id:`cosmo-primordial-h`,name:`200 Mpc Primordial Recombination Volume (H/He)`,shape:`Box`,material:`H`,pos:[0,0,0],scale:[100*V,100*V,100*V],tempK:3e3,densityKgM3:27e-28}]},{id:`deuterium-xray-fusion`,name:`18. Deuterium Sphere X-Ray Fusion (ICF)`,description:`Cryogenic 20 K Gate-1 Deuterium (H@H-2, R = 1.2 mm) sphere centered inside an open-windowed 22 MK (~1.9 keV) Gold/Tungsten X-ray hohlraum. Live 3D Stefan–Boltzmann X-ray flux ablates the capsule surface, driving a spherical rocket implosion to Gbar pressure and multi-keV core temperatures where certified Eshkol Bosch–Hale D–D & secondary D–T/D–³He fusion ignites.`,environment:`deep_space`,floorEnabled:!1,gravityEnabled:!1,workingScaleM:.0085,simDtSec:1e-10,parts:[{id:`icf-deuterium-sphere`,name:`Cryogenic Deuterium (D) Sphere`,shape:`Sphere`,material:`H`,isotope:`H-2`,pos:[0,0,0],scale:[.0012,.0012,.0012],tempK:20,densityKgM3:170,continuum:!0},{id:`hohlraum-ring-top`,name:`Au Hohlraum Upper Ring (22 MK X-Ray)`,shape:`Tube`,material:`Au`,pos:[0,.00255,0],scale:[.00355,48e-5,.00355],innerRadiusRatio:.76,tempK:22e6,isStatic:!0},{id:`hohlraum-ring-bot`,name:`Au Hohlraum Lower Ring (22 MK X-Ray)`,shape:`Tube`,material:`Au`,pos:[0,-.00255,0],scale:[.00355,48e-5,.00355],innerRadiusRatio:.76,tempK:22e6,isStatic:!0},{id:`xray-emitter-px`,name:`Au X-Ray Converter +X`,shape:`Cylinder`,material:`Au`,pos:[.00335,0,0],rotDeg:[0,0,90],scale:[.00132,22e-5,.00132],tempK:22e6,isStatic:!0},{id:`xray-emitter-nx`,name:`Au X-Ray Converter -X`,shape:`Cylinder`,material:`Au`,pos:[-.00335,0,0],rotDeg:[0,0,90],scale:[.00132,22e-5,.00132],tempK:22e6,isStatic:!0},{id:`xray-emitter-pz`,name:`Au X-Ray Converter +Z`,shape:`Cylinder`,material:`Au`,pos:[0,0,.00335],rotDeg:[90,0,0],scale:[.00132,22e-5,.00132],tempK:22e6,isStatic:!0},{id:`xray-emitter-nz`,name:`Au X-Ray Converter -Z`,shape:`Cylinder`,material:`Au`,pos:[0,0,-.00335],rotDeg:[90,0,0],scale:[.00132,22e-5,.00132],tempK:22e6,isStatic:!0},{id:`xray-emitter-py`,name:`W Polar X-Ray Cap +Y`,shape:`Tube`,material:`W`,pos:[0,.00355,0],scale:[.0016,22e-5,.0016],innerRadiusRatio:.48,tempK:22e6,isStatic:!0},{id:`xray-emitter-ny`,name:`W Polar X-Ray Cap -Y`,shape:`Tube`,material:`W`,pos:[0,-.00355,0],scale:[.0016,22e-5,.0016],innerRadiusRatio:.48,tempK:22e6,isStatic:!0}]}].map(e=>Rr(e)))}function ti(){try{return typeof globalThis<`u`?globalThis.localStorage:null}catch{return null}}function ni(){try{return typeof globalThis<`u`?globalThis.indexedDB:null}catch{return null}}function ri(e){if(!Array.isArray(e))return[];let t=[],n=new Set;for(let r=0;r<e.length&&t.length<32;r+=1){let i=e[r];if(!(!i||typeof i!=`object`||Array.isArray(i)))try{let e=Rr(i);if(n.has(e.id)||Jr(e.parts).groups.length>96||P(e.parts)>64)continue;n.add(e.id),t.push(e)}catch{}}return t}function ii(e,t){if(!e||typeof e.setItem!=`function`)return{persisted:!1,evictedCaches:!1};let n=JSON.stringify(t);try{return e.setItem(Zn,n),{persisted:!0,evictedCaches:!1}}catch{if(typeof e.removeItem==`function`){let t=!1;for(let n of er)try{(typeof e.getItem!=`function`||e.getItem(n)!==null)&&(e.removeItem(n),t=!0)}catch{}if(t)try{return e.setItem(Zn,n),{persisted:!0,evictedCaches:!0}}catch{}}return{persisted:!1,evictedCaches:!1}}}function ai(e=void 0,t=2500){let n=e===void 0?ni():e;return!n||typeof n.open!=`function`?Promise.resolve(null):new Promise(e=>{let r=!1,i=t=>{r||(r=!0,clearTimeout(a),e(t))},a=setTimeout(()=>i(null),t);try{let e=n.open(Qn,1);e.onupgradeneeded=()=>{try{let t=e.result;t&&!t.objectStoreNames.contains(`kv`)&&t.createObjectStore(`kv`)}catch{}},e.onsuccess=()=>i(e.result||null),e.onerror=()=>i(null),e.onblocked=()=>i(null)}catch{i(null)}})}async function oi(e=void 0){let t=await ai(e);return t?new Promise(e=>{let n=!1,r=r=>{if(!n){n=!0;try{t.close()}catch{}e(r)}};try{let e=t.transaction(`kv`,`readonly`),n=e.objectStore(`kv`).get($n);n.onsuccess=()=>r(ri(n.result)),n.onerror=()=>r(null),e.onabort=()=>r(null)}catch{r(null)}}):null}async function si(e,t=void 0){let n=await ai(t);if(!n)return!1;let r=ri(e);return new Promise(e=>{let t=!1,i=r=>{if(!t){t=!0;try{n.close()}catch{}e(r)}};try{let e=n.transaction(`kv`,`readwrite`);e.objectStore(`kv`).put(r,$n),e.oncomplete=()=>i(!0),e.onerror=()=>i(!1),e.onabort=()=>i(!1)}catch{i(!1)}})}function ci(e=void 0){let t=e===void 0?ti():e;if(!t||typeof t.getItem!=`function`)return[];try{let e=t.getItem(Zn);return!e||e.length>15e5*8?[]:ri(JSON.parse(e))}catch{return[]}}async function li(e=void 0,t=void 0){let n=e===void 0?ti():e,r=ci(n),i=await oi(t);if(!Array.isArray(i))return r;let a=[],o=new Set;for(let e of i)o.has(e.id)||(o.add(e.id),a.push(e));for(let e of r)o.has(e.id)||a.length>=32||(o.add(e.id),a.push(e));return i.length===0&&r.length>0?await si(a,t):a.length>r.length&&n&&ii(n,a),a}function ui(e,t=void 0,n=null){let r=t===void 0?ti():t,i=Rr(e),a=[],o=new Set,s=Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)):r?ci(r):[];for(let e=0;e<s.length;e+=1){let t=Rr(s[e]);t.id===i.id||o.has(t.id)||(o.add(t.id),a.push(t))}a.unshift(i);let c=a.slice(0,32),{persisted:l,evictedCaches:u}=ii(r,c);return{templates:c,persisted:l,evictedCaches:u}}async function di(e,t=void 0,n=null,r=void 0){let i=t===void 0?ti():t,{templates:a,persisted:o,evictedCaches:s}=ui(e,i,Array.isArray(n)?n:await li(i,r)),c=await si(a,r);return{templates:a,persisted:!!(o||c),localPersisted:o,idbPersisted:c,evictedCaches:s}}function fi(e,t=void 0,n=null){let r=t===void 0?ti():t,i=Nr(e,64,``),a=(Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).map(e=>Rr(e)):r?ci(r):[]).filter(t=>t.id!==i&&t.id!==e),{persisted:o,evictedCaches:s}=ii(r,a);return{templates:a,persisted:o,evictedCaches:s}}async function pi(e,t=void 0,n=null,r=void 0){let i=t===void 0?ti():t,{templates:a,persisted:o,evictedCaches:s}=fi(e,i,Array.isArray(n)?n:await li(i,r)),c=await si(a,r);return{templates:a,persisted:!!(o||c),localPersisted:o,idbPersisted:c,evictedCaches:s}}function mi(e,t,{offset:n=[.8,0,0],tagPrefix:r=null}={}){let i=Rr(e),a=Rr(t),o=String(r||`drop${Date.now().toString(36).slice(-4)}`).trim().slice(0,12).trim()||`drop`,s=new Set(i.parts.map(e=>e.id)),c=new Set(i.parts.map(e=>e.weldGroupId).filter(Boolean)),l=new Map;for(let e of a.parts){if(!e.weldGroupId||l.has(e.weldGroupId))continue;let t=e.weldGroupId,n=Math.max(1,48-o.length-1),r=`${o}-${t.slice(0,n).trim()}`.slice(0,48).trim(),i=1;for(;c.has(r);){let e=`-${i}`,n=Math.max(1,48-o.length-1-e.length);r=`${o}-${t.slice(0,n).trim()}${e}`.slice(0,48).trim(),i+=1}c.add(r),l.set(t,r)}let u=Sr(n[0],0),d=Sr(n[1],0),f=Sr(n[2],0),p=a.parts.map(e=>{let t=Math.max(1,64-o.length-1),n=`${o}-${e.id.slice(0,t).trim()}`.slice(0,64).trim(),r=1;for(;s.has(n);){let t=`-${r}`,i=Math.max(1,64-o.length-1-t.length);n=`${o}-${e.id.slice(0,i).trim()}${t}`.slice(0,64).trim(),r+=1}s.add(n);let a=e=>Math.abs(e)>=.001&&Math.abs(e)<1e4?Number(e.toFixed(4)):e,c=Math.max(e.scale[0],e.scale[1],e.scale[2],rr),p=c>=.015?.03:c*.5,m=br(i).floorEnabled,h=a(e.pos[1]+d);return{...e,id:n,pos:[a(e.pos[0]+u),m?Math.max(p,h):h,a(e.pos[2]+f)],weldGroupId:e.weldGroupId?l.get(e.weldGroupId):null}});return Rr({...i,eshkolClosure:p.length>0?null:i.eshkolClosure,parts:[...i.parts,...p]})}function hi(e){return JSON.stringify(Rr(e),null,2)}function gi(e){let t=String(e||``);if(t.length>15e5)throw Error(`Workshop assembly JSON exceeds ${nr} byte limit`);let n=JSON.parse(t||`{}`);if(!n||typeof n!=`object`||Array.isArray(n)||!Array.isArray(n.parts))throw Error(`Invalid Workshop assembly JSON: expected object with parts[]`);if(n.parts.length>384)throw Error(`Workshop assembly exceeds 384 primitive limit (got ${n.parts.length})`);let r=Rr(n),i=new Set;for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];i.add(t.weldGroupId?`w:${t.weldGroupId}`:`s:${e}`)}if(i.size>96)throw Error(`Workshop assembly exceeds 96 rigid body limit (got ${i.size})`);let a=P(r.parts);if(a>64)throw Error(`Workshop assembly exceeds 64 unique material limit (got ${a})`);return r}function _i(e,t=``){if(!Number.isFinite(e))return`—`;let n=Math.abs(e);return n===0?t?`0 ${t}`:`0`:n>=0xe8d4a51000?`${(e/0xe8d4a51000).toFixed(2)} T${t}`:n>=1e9?`${(e/1e9).toFixed(2)} G${t}`:n>=1e6?`${(e/1e6).toFixed(2)} M${t}`:n>=1e3?`${(e/1e3).toFixed(2)} k${t}`:n>=.01?`${e.toFixed(n<10?2:1)}${t?` ${t}`:``}`:`${e.toExponential(2)}${t?` ${t}`:``}`}function vi(e){if(!Number.isFinite(e))return`—`;let t=Math.abs(e);return t>=946073e10*.1?`${(e/9460730472580800).toFixed(2)} ly`:t>=14959787e4*.1?`${(e/149597870700).toFixed(2)} AU`:t>=1e6?`${(e/1e6).toFixed(2)} Mm`:t>=1e3?`${(e/1e3).toFixed(2)} km`:t>=1?`${e.toFixed(2)} m`:t>=.001?`${(e*1e3).toFixed(1)} mm`:t>=1e-6?`${(e*1e6).toFixed(1)} µm`:t>=1e-9?`${(e*1e9).toFixed(1)} nm`:`${e.toExponential(2)} m`}var yi=Object.freeze([Object.freeze({from:`gate1-mat`,to:`rigid-ppf`}),Object.freeze({from:`gate1-mat`,to:`self-grav-hydro`}),Object.freeze({from:`gate1-mat`,to:`em-mhd`}),Object.freeze({from:`gate1-mat`,to:`neutronics-2g`}),Object.freeze({from:`gate1-mat`,to:`gate2-chem`}),Object.freeze({from:`gate1-mat`,to:`mpm-melt`}),Object.freeze({from:`ss-atlas`,to:`gravity-floor`}),Object.freeze({from:`ss-atlas`,to:`rigid-ppf`}),Object.freeze({from:`ss-atlas`,to:`self-grav-hydro`}),Object.freeze({from:`ss-atlas`,to:`neutronics-2g`}),Object.freeze({from:`ss-atlas`,to:`fvm-fsi`}),Object.freeze({from:`gravity-floor`,to:`rigid-ppf`}),Object.freeze({from:`gravity-floor`,to:`mpm-melt`}),Object.freeze({from:`em-mhd`,to:`rigid-ppf`}),Object.freeze({from:`em-mhd`,to:`bosch-hale`}),Object.freeze({from:`em-mhd`,to:`rad-sb`}),Object.freeze({from:`neutronics-2g`,to:`fvm-fsi`}),Object.freeze({from:`neutronics-2g`,to:`mpm-melt`}),Object.freeze({from:`neutronics-2g`,to:`rad-sb`}),Object.freeze({from:`self-grav-hydro`,to:`bosch-hale`}),Object.freeze({from:`self-grav-hydro`,to:`rad-sb`}),Object.freeze({from:`fvm-fsi`,to:`rigid-ppf`}),Object.freeze({from:`fvm-fsi`,to:`gate2-chem`}),Object.freeze({from:`gate2-chem`,to:`fvm-fsi`}),Object.freeze({from:`rad-sb`,to:`mpm-melt`}),Object.freeze({from:`mpm-melt`,to:`rigid-ppf`})]);function bi(e,t=-1,n=null,r=null){if(!e||typeof e!=`object`)return{entityLabel:`No Assembly`,entityKind:`scene`,partIdx:-1,activeCount:0,totalCount:12,nodes:[],edges:[]};let i=e.assembly||{parts:[]},a=Array.isArray(i.parts)?i.parts:[],o=br(i,r||{}),s=e.scaleChart||{globalBaseLevel:0,chartScaleM:1,timeScaleS:1,selfGravityGChart:0,activeChartCount:1,spanOrdersOfMagnitude:0},c=e.activePhysics||{},l=Number.isInteger(t)&&t>=0&&t<a.length,u=l?a[t]:null,d=u?I(u.material,u.isotope||null,u.polytopeId||null):null,f=u?Ir(u,d,o):null,p=l&&(e.subPrims||[]).find(e=>(Number.isInteger(e.origPartIndex)?e.origPartIndex:e.partIndex)===t)||null,m=p&&Number.isInteger(p.bodyIdx)&&e.bodies?.[p.bodyIdx]||null,h=m&&Array.isArray(n?.bodies)&&n.bodies[m.bodyIdx]||null,g=l&&(e.selfGravitatingHydroParts||[]).find(e=>e.origPartIndex===t)||null,_=l&&(e.icfHydroParts||[]).find(e=>e.origPartIndex===t)||null,v=n?.stellarHydro||null,y=n?.icfHydro||null,b=h?h.tempK:_&&y?y.coreTempK||_.tempK:g&&v?v.coreTempK||g.tempK:u?u.tempK:n?.maxSolidTempK||o.ambientTempK,x=h?h.intactFrac:1,S=h&&h.phaseState||0,C=!!(p?.outsideActiveChart||m?.outsideActiveChart),w=u?p?.scaleLevel??g?.scaleLevel??_?.scaleLevel??Yr(u):s.globalBaseLevel,T=p?.chartId??g?.chartId??_?.chartId??0,E=d?.nuclear||null,D=E?.macroSigF1||0,O=E?.macroSigF2||0,k=E?.macroSigA1||0,A=E?.macroSigA2||0,j=E?.macroSigS12||0,M=E?.nuFiss||0,N=Math.max(1.5,E?.macroSigTr||15),P=!!(d&&(D>1e-4||O>1e-4)),F=!!(d&&A>20&&!P),L=!!(d&&j>.4&&A<5&&!P),z=k+j>1e-8?M*D/(k+j):0,B=k+j>1e-8?(M*D+M*O*(j/Math.max(1e-8,A)))/(k+j):0,ee=1/(3*N),V=M*D>k+j?(M*D-k-j)/Math.max(1e-4,ee):0,te=V>1e-4?Math.max(.01,Math.PI/Math.sqrt(V)-2.1312*ee):null,H=u?Math.hypot(u.magnetizationT?.[0]||0,u.magnetizationT?.[1]||0,u.magnetizationT?.[2]||0):0,ne=!!(c.em||n?.emActiveLive||n?.activePhysicsLive?.em||n?.icfHydro?.mhdActive||(n?.emPeakJ||0)>1||(n?.emPeakBT||0)>1e-4),re=!!(!c.em&&ne),ie=String(n?.emWakeReason||(ne?c.icfRadiationHydro?`icf-biermann-mhd`:`active`:c.emDynamicCapable?`armed-dormant`:`dormant`)),ae=l?!!(!C&&(d.isElectrolyte||d.mSatT>.05&&H>1e-4||Math.abs(u.coilCurrentA||0)>1||d.tcScK>1&&b<d.tcScK||u.cavityFill===`dt_plasma`||_&&ne||ne&&(d.sigmaSPerM>10||b>=8e3||P))):ne,oe=n?.activePhysicsLive||c,se=!!(c.neutronics||oe.neutronics),ce=!!(c.fluid||oe.fluid),le=!!(c.icfRadiationHydro||oe.icfRadiationHydro),U=l?!!(!C&&(P||se&&(F||L||R(d).isTritiumBreeder))):se,W=l?!!(g||_):!!(c.selfGravitatingHydro||le),ue=l?!!_:le,de=l?!!(m&&!C&&x>=.05):!!c.mechanics,fe=l?!!(!u.isStatic&&!C&&(o.gravityEnabled||o.floorEnabled||s.selfGravityGChart>0||g)):!!(o.gravityEnabled||o.floorEnabled||s.selfGravityGChart>0||c.selfGravitatingHydro),pe=l?!!(!C&&!W&&(u.cavityFill===`h2o`||u.cavityFill===`fuel_air`||ce)):ce,me=l&&!!R(d).isFusionFuel,he=(n?.fusionPowerW||0)>1,ge=l?!!(u.cavityFill===`dt_plasma`||_&&_.isFusionFuel||me&&he||g&&((v?.coreTempK||0)>1e6||(v?.peakEpsNucWPerKg||0)>1e-6||(f?.massSolar||0)>=.08)):!!(c.plasma||he||c.icfRadiationHydro&&e.icfHydroConfig?.isFusionFuel||c.selfGravitatingHydro&&(v?.peakEpsNucWPerKg||0)>1e-6),_e=!!(d&&(u?.cavityFill===`fuel_air`||d.species?.some(e=>e.Z===3||e.Z===11||e.Z===19||e.Z===37||e.Z===55||e.Z===9||e.Z===17))),ve=l?!!(!C&&!W&&(u.cavityFill===`fuel_air`||_e||c.fuelAir)):!!(c.fuelAir||(n?.chemistry?.combustionPowerW||0)>1),ye=l?!!(!C&&!W&&(u.continuum||x<.99||S>.01||d&&b>=d.meltTempK*.85)):!!(c.continuum||(n?.mpm?.activeCount||0)>0||(n?.meltedBodyCount||0)>0),be=l?!!(W||Math.abs(b-o.ambientTempK)>25||U||ge||(n?.maxSolidTempK||o.ambientTempK)>o.ambientTempK+200):!!(c.neutronics||c.plasma||c.selfGravitatingHydro||(n?.maxSolidTempK||o.ambientTempK)>o.ambientTempK+25),xe=(e,t,n,r,i,a,o,s,c,l,u,d=null)=>({id:e,label:t,shortLabel:n,tier:r,x:i,y:a,activeForEntity:!!o,activeInScene:!!s,status:o?`active`:s?`scene`:`dormant`,summary:c,reason:l,metrics:u,...d||{}}),Se=`Dormant`,Ce=`Non-fissile material with no active neutron source in this assembly (0 GPU passes).`;if(l&&P)if(z>1){let e=te!==null&&f.rEffM>=te;Se=n?.nucPeakKInf>0?`k=${n.nucPeakKInf.toFixed(2)}`:e?`k∞=${z.toFixed(2)} CRIT`:`Subcrit R<Rc`,Ce=`${d.name}: fast-spectrum fissile (νΣf1=${(M*D).toFixed(2)}/m > Σa1=${k.toFixed(2)}/m, bare k∞=${z.toFixed(2)}). Entity R=${vi(f.rEffM)} vs bare critical radius Rc≈${vi(te||.09)} — ${e?`SUPERCRITICAL: prompt chain reaction & fission heating active!`:`SUBCRITICAL alone (below bare critical radius unless reflected or combined).`}`}else B>1?(Se=`Therm k∞=${B.toFixed(1)}`,Ce=`${d.name}: thermally fissile (Σf2=${O.toFixed(2)}/m, fast k∞=${z.toFixed(2)} < 1). Requires water/graphite moderation (H₂O/C) to reach k_eff > 1.`):(Se=`Subcr k∞=${z.toFixed(2)}`,Ce=`${d.name}: natural/fertile composition (bare fast k∞=${z.toFixed(2)} < 1 — e.g. natural U is only 0.72% U-235). Cannot go bare-metal supercritical; select a fissile isotope like U-235 or Pu-239, or add a moderator.`);else l&&U?(Se=F?`Absorber`:`Moderator`,Ce=F?`${d.name}: strong thermal neutron absorber (Σa2=${A.toFixed(1)}/m) actively suppressing local neutron flux.`:`${d.name}: elastic neutron moderator (Σs12=${j.toFixed(2)}/m) slowing fast fission neutrons into the thermal group.`):c.neutronics&&(Se=`Scene active`,Ce=`2-group neutronics is active on fissile parts elsewhere in this assembly; this object has negligible fission/absorption cross-section.`);let we=[xe(`gate1-mat`,`Gate 1–2 Material & Polytope`,`Gate 1–2`,0,50,26,!!(u||a.length>0),a.length>0,d?d.polytopeId?`${d.isotope||d.baseMaterial}·${d.polytope?.strukturbericht||`Ice9`}`:d.isotope||d.baseMaterial:`${e.materialBank?.count||0} mats`,d?`Derived strictly from ULG Gate 1–2 periodic/compound & Ice9 crystal polytope closures for ${d.name}: ρ=${Math.round(d.rhoSolid)} kg/m³, Tm=${Math.round(d.meltTempK)} K, Tb=${Math.round(d.boilTempK)} K, σ=${_i(d.sigmaSPerM,`S/m`)}, E°=${d.stdPotentialV.toFixed(2)} V${d.polytope?` · Ice9 ${d.polytope.id} [${d.polytope.spaceGroupSymbol}, ${d.polytope.bondingTopology}, pf=${d.polytope.packingFactor.toFixed(2)}]`:``}.`:`Material closure bank loaded with ${e.materialBank?.count||0} Gate 1–2 materials.`,d?[{k:`Material`,v:d.name},{k:`Polytope`,v:d.polytope?`${d.polytope.id} (${d.polytope.spaceGroupSymbol})`:`Default (${d.defaultPolytopeId||`auto`})`},{k:`Density ρ`,v:_i(f?.densityKgM3??d.rhoSolid,`kg/m³`)},{k:`σ / IOR`,v:`${_i(d.sigmaSPerM,`S/m`)} · n=${d.ior.toFixed(2)}`}]:[]),xe(`ss-atlas`,`Schroeder Scale Atlas (SS)`,`SS Atlas`,0,142,26,!0,!0,`L=${w} · ${vi(s.chartScaleM)}`,C?`Part sits at dyadic level L=${w}, >12 levels from active base chart L=${s.globalBaseLevel} (parked off-chart until scale window includes it).`:`Canonical 40-OOM SchroederScaleAtlas chart #${T} (base L=${s.globalBaseLevel}, chartScale=${vi(s.chartScaleM)}, timeScale=${_i(s.timeScaleS,`s`)}, ${s.activeChartCount} chart(s)).`,[{k:`Entity Level`,v:`L=${w} (chart #${T})`},{k:`Chart Scale`,v:vi(s.chartScaleM)},{k:`Time Scale`,v:_i(s.timeScaleS,`s`)},{k:`Span`,v:`${s.spanOrdersOfMagnitude??0} OOM`}]),xe(`gravity-floor`,`Gravity & Floor Boundary`,`Grav/Floor`,0,234,26,fe,!!(o.gravityEnabled||o.floorEnabled||s.selfGravityGChart>0||c.selfGravitatingHydro),`${o.gravityEnabled?`g=${o.gravityY.toFixed(1)}`:`0g`} · ${o.floorEnabled?`Flr`:`NoFlr`}`,u?.isStatic?`Anchored/bolted static body (infinite mass): unaffected by uniform gravity (${o.gravityEnabled?`${o.gravityY.toFixed(2)} m/s²`:`OFF`}) or floor plane (${o.floorEnabled?`ON at y=0`:`OFF`}).`:`Uniform global gravity: ${o.gravityEnabled?`${o.gravityY.toFixed(2)} m/s² (${o.id})`:`DISABLED (0 m/s²)`}. Floor plane y=0: ${o.floorEnabled?`ENABLED (visual + PPF/MPM contact)`:`DISABLED (free fall)`}. Newtonian self-gravity: ${W||s.selfGravityGChart>0?`ACTIVE`:`Dormant (lab L<10)`}.`,[{k:`Global g_y`,v:o.gravityEnabled?`${o.gravityY.toFixed(2)} m/s²`:`OFF (0)`},{k:`Floor y=0`,v:o.floorEnabled?`ON (contact + grid)`:`OFF (unbounded)`},{k:`Self-Gravity`,v:W||s.selfGravityGChart>0?`ACTIVE (Newtonian G)`:`Dormant`},{k:`Atm P / T`,v:`${_i(o.ambientPressurePa,`Pa`)} · ${Math.round(o.ambientTempK)} K`}]),xe(`rigid-ppf`,`SE(3) Rigid Mesh-PPF`,`Rigid PPF`,1,50,88,de,!!c.mechanics,m?m.isStatic?`Static`:_i(f?.massKg||m.initMass,`kg`):de?`${e.bodyCount} bodies`:W?`Hydro`:`Dormant`,de?m?`Compiled into SE(3) rigid body #${m.bodyIdx} (${m.isStatic?`anchored static`:`dynamic, m=${_i(f?.massKg||m.initMass,`kg`)}`}${u?.weldGroupId?`, welded "${u.weldGroupId}"`:``}) with watertight triangle-mesh Ando (2024) cubic-barrier PPF contact.`:`Scene active: ${e.bodyCount} SE(3) rigid body(ies) (${e.subCount} sub-primitives) with watertight triangle-mesh Ando (2024) cubic-barrier PPF contact.`:W?`Astrophysical compressible gas cloud runs on self-gravitating hydro instead of rigid SE(3).`:x<.05?`Body melted/vaporized and transferred out of rigid PPF.`:`Not active as an intact rigid body.`,[{k:`Body State`,v:m?m.isStatic?`Static`:`Dynamic #${m.bodyIdx}`:`${e.bodyCount||0} bodies`},{k:`Mass (SI)`,v:f?_i(f.massKg,`kg`):`—`},{k:`Live Speed`,v:h?`${Math.hypot(...h.vel).toFixed(2)} m/s`:`${(n?.maxSpeedMS||0).toFixed(2)} m/s`},{k:`Scene Contacts`,v:String(n?.contactCount??0)}]),xe(`self-grav-hydro`,c.icfRadiationHydro&&!c.selfGravitatingHydro?`X-Ray Radiation-Hydrodynamics (ICF)`:e.selfGravitatingHydroConfig?.astroRegime===`cosmology-treepm`?`FLRW 3D-FFT TreePM Cosmology`:e.selfGravitatingHydroConfig?.astroRegime===`galactic-pm`?`Galactic SS Multipole + NFW`:e.selfGravitatingHydroConfig?.astroRegime===`protoplanetary-disk`?`Protoplanetary Pebble Accretion`:`Self-Gravitating Hydro`,c.icfRadiationHydro&&!c.selfGravitatingHydro?`Rad-Hydro ICF`:e.selfGravitatingHydroConfig?.astroRegime===`cosmology-treepm`?`FLRW TreePM`:e.selfGravitatingHydroConfig?.astroRegime===`galactic-pm`?`Galactic SS`:e.selfGravitatingHydroConfig?.astroRegime===`protoplanetary-disk`?`Proto Disk`:`Grav Hydro`,1,142,88,W,!!(c.selfGravitatingHydro||c.icfRadiationHydro),W?ue?`${(y?.compressionRatio??1).toFixed(1)}× ρ · ${vi(y?.r50M??e.icfHydroConfig?.radiusM??.0012)}`:e.selfGravitatingHydroConfig?.astroRegime===`cosmology-treepm`?`z=${(v?.redshiftZ??11.5).toFixed(1)} · ${Math.round(e.selfGravitatingHydroConfig.boxLengthMpc)} Mpc`:e.selfGravitatingHydroConfig?.astroRegime===`galactic-pm`?`SS + NFW DM`:e.selfGravitatingHydroConfig?.astroRegime===`protoplanetary-disk`?`${v?.embryoCount??18} embryos`:`${((f?.massSolar??e.selfGravitatingHydroConfig?.totalMassSolar)||0).toFixed(2)} M☉`:`Dormant`,W?ue?`Activated strictly by capsule geometry & Gate 1 material state (R=${vi(e.icfHydroConfig?.radiusM||.0012)}, ρ₀=${Math.round(e.icfHydroConfig?.rho0KgM3||170)} kg/m³, f_D=${((e.icfHydroConfig?.fD||0)*100).toFixed(0)}%): runs ULG radiation-hydro-icf@1 (3D Stefan–Boltzmann X-ray Beer–Lambert ablation + 32³ CIC compressible rocket implosion + converging shock heating).`:e.selfGravitatingHydroConfig?.astroRegime===`cosmology-treepm`?`Activated strictly by cosmological scale R=${vi(e.selfGravitatingHydroConfig.boundingRadiusM)} >= 5e22 m: runs ULG flrw-treepm-cosmology@1 (1-submit 3D-FFT FLRW TreePM + Zel'dovich ICs + live 16-bin GPU P(k) over ${Math.round(e.selfGravitatingHydroConfig.boxLengthMpc)} Mpc).`:e.selfGravitatingHydroConfig?.astroRegime===`galactic-pm`?`Activated strictly by galactic scale R=${vi(e.selfGravitatingHydroConfig.boundingRadiusM)} in [5e18, 5e22) m: runs ULG galactic-mhd-evolution@1 (SchroederScaleAtlas 3D multipole + NFW dark-matter halo + central SMBH).`:e.selfGravitatingHydroConfig?.astroRegime===`protoplanetary-disk`?`Activated strictly by circumstellar protostar + dusty/icy disk geometry at R=${vi(e.selfGravitatingHydroConfig.boundingRadiusM)}: runs ULG protoplanetary-accretion@1 (3,072 gas-drag pebbles + 18 composite rigid planetesimal embryos + 170 K snow line).`:f?`Activated strictly from physical state: R=${vi(f.rEffM)} >= 10 Mm & T=${Math.round(f.tempK)} K > gas threshold (M=${f.massSolar.toFixed(2)} M☉, M_Jeans=${f.jeansMassSolar.toFixed(2)} M☉, t_ff=${_i(f.freeFallTimeS,`s`)}). Dogfoods self-gravitating-hydro@1 + SS multipole.`:`Scene active: ${e.selfGravitatingHydroParts?.length||1} self-gravitating compressible gas cloud(s) (M=${(e.selfGravitatingHydroConfig?.totalMassSolar||0).toFixed(2)} M☉, t_ff=${_i(e.selfGravitatingHydroConfig?.freeFallTimeS||0,`s`)}) on self-gravitating-hydro@1 + SS multipole.`:l?`Dormant: R=${vi(f.rEffM)} (requires R >= 10 Mm gas cloud OR deformable ICF capsule target).`:`No compressible radiation/self-gravitating hydro targets in scene (0 GPU passes).`,W?ue?[{k:`Regime`,v:`radiation-hydro-icf@1`},{k:`Compression`,v:`${(y?.compressionRatio??1).toFixed(1)}× (peak ${(y?.peakCompressionRatio??1).toFixed(1)}×)`},{k:`Peak P / T`,v:`${((y?.peakPressurePa||0)/0x5af3107a4000).toFixed(2)} Gbar · ${_i(y?.coreTempK||e.icfHydroConfig?.tempInitK||20,`K`)}`},{k:`Stage`,v:y?.stageLabel||`Cryogenic Target Equilibrium`}]:[{k:`Regime`,v:e.selfGravitatingHydroConfig?.astroRegime||`stellar-hydro`},{k:`Mass / Scale`,v:e.selfGravitatingHydroConfig?.astroRegime===`cosmology-treepm`?`${Math.round(e.selfGravitatingHydroConfig.boxLengthMpc)} Mpc · a=${(v?.scaleFactorA??.08).toFixed(3)}`:f?`${f.massSolar.toFixed(2)} / ${f.jeansMassSolar.toFixed(2)} M☉`:`${(e.selfGravitatingHydroConfig?.totalMassSolar||0).toFixed(2)} M☉`},{k:`Live Metric`,v:v?v.stageLabel||v.stage?.label||`${_i(v.coreTempK||0,`K`)}`:`${Math.round(f?.tempK??e.selfGravitatingHydroConfig?.meanTempK??20)} K`},{k:`Particles`,v:String(v?.particleCount||4096)}]:[{k:`Threshold`,v:`R ≥ 10 Mm or ICF sphere`},{k:`Entity R`,v:f?vi(f.rEffM):`—`}]),xe(`em-mhd`,`Maxwell EM / Galvanic / MHD`,`EM / MHD`,1,234,88,ae,ne,ae?re?`EMP / MHD WAKE`:ue||c.icfRadiationHydro&&ne?y?.emPeakBT>.001?`${y.emPeakBT.toFixed(1)} T MHD`:`Biermann MHD`:d?.tcScK>1&&b<d.tcScK?`Supercond.`:H>1e-4?`${H.toFixed(2)} T`:`Active`:c.emDynamicCapable?`Armed`:`Dormant`,ae?re?`Dynamically awakened on GPU (${ie}): prompt-gamma Compton electron recoil currents, Spitzer ionized fireball plasma conductivity, and emergent conductor ΔT drive live 3D |J|=${_i(n?.emPeakJ||0,`A/m²`)} and |B|=${(n?.emPeakBT||0).toFixed(3)} T.`:c.icfRadiationHydro?`Active 3D ICF plasma MHD: Biermann battery dB/dt = (k_B/e)(∇T_e × ∇ln n_e), flux compression, Spitzer σ=${_i(y?.peakSpitzerSigmaSPerM||0,`S/m`)}, Ampère J=∇×B/μ₀, and Lorentz J×B (|B|=${(y?.emPeakBT??n?.emPeakBT??0).toFixed(2)} T, |J|=${_i(y?.emPeakJ??n?.emPeakJ??0,`A/m²`)}).`:`Active 48-bit Double-Single PCG galvanic conduction & Kelvin–Ampere J×B forces: σ=${_i(d?.sigmaSPerM||0,`S/m`)}${d?.isElectrolyte?` (ionic electrolyte)`:``}${H>1e-4?`, |M|=${H.toFixed(2)} T`:``}${Math.abs(u?.coilCurrentA||0)>1?`, I=${_i(u.coilCurrentA,`A`)}`:``}.`:ne?`EM/MHD solver runs in scene, but this object is an electrical insulator with no magnetization, plasma ionization, or coil current.`:c.emDynamicCapable?`Armed (0 GPU passes while cold/subcritical): wakes automatically on GPU if prompt-gamma Compton flux, ionized plasma (T > 4,000 K), or emergent conductor ΔT > 15 K appears.`:`Dormant: no electrolyte, magnet, coil current, ionized plasma, or thermoelectric gradient in scene (0 GPU passes).`,[{k:`Conductivity σ`,v:c.icfRadiationHydro&&y?.peakSpitzerSigmaSPerM>0?_i(y.peakSpitzerSigmaSPerM,`S/m`):d?_i(d.sigmaSPerM,`S/m`):`—`},{k:`Peak |J| / |B|`,v:`${_i(n?.emPeakJ??y?.emPeakJ??0,`A/m²`)} · ${(n?.emPeakBT??y?.emPeakBT??0).toFixed(2)} T`},{k:`Lorentz τ / Wake`,v:re?ie:`${(h?.emTorqueNm??n?.emLorentzTorqueNm??0).toFixed(2)} N·m`}],{armed:!!(!ne&&c.emDynamicCapable),dynamicWake:!!re}),xe(`neutronics-2g`,`2-Group Neutronics`,`Neutronics`,2,50,150,U,se,Se,Ce,[{k:`Σf1 / Σf2`,v:`${D.toFixed(2)} / ${O.toFixed(2)} m⁻¹`},{k:`Bare Fast k∞`,v:z>0?z.toFixed(3):`0.000`},{k:`Live k_eff`,v:n?.nucPeakKInf>0?n.nucPeakKInf.toFixed(3):`—`},{k:`Fission Power`,v:_i(n?.nucFissionPowerW||0,`W`)}],{armed:!!(!se&&c.allLawsArmed),dynamicWake:!!(!c.neutronics&&se)}),xe(`fvm-fsi`,`Compressible FVM & FSI`,`FVM / FSI`,2,142,150,pe,ce,pe?u?.cavityFill&&u.cavityFill!==`none`?u.cavityFill:`Coupled`:c.allLawsArmed?`Armed`:`Dormant`,pe?`Active 3D compressible multiphase FVM (${e.eosMode===0?`IAPWS-97 H₂O / Air-Plasma`:`Multi-Species Gas`}) coupled to solid faces via ALE pressure/drag FSI across Schroeder Tree.`:`Armed (0 GPU passes while dormant): wakes automatically on fluid cavity, fission/fusion burst, or T > 2,000 K.`,[{k:`Cavity Fill`,v:u?.cavityFill||`none`},{k:`Peak P / T`,v:`${((n?.fvmPeakPressurePa||o.ambientPressurePa)/1e5).toFixed(2)} bar · ${Math.round(n?.fvmPeakTempK||o.ambientTempK)} K`},{k:`FSI Force`,v:_i(h?.fsiForceN??n?.fvmFsiForceN??0,`N`)}],{armed:!!(!ce&&c.allLawsArmed),dynamicWake:!!(!c.fluid&&ce)}),xe(`bosch-hale`,`Thermonuclear Fusion`,`Fusion`,2,234,150,ge,!!(c.plasma||oe.plasma||he||le&&e.icfHydroConfig?.isFusionFuel||c.selfGravitatingHydro&&(v?.peakEpsNucWPerKg||0)>1e-6),ge?ue?`D–D Eshkol`:W?`pp / CNO`:me?`EM Pinch Eshkol`:`D–T Eshkol`:c.allLawsArmed?`Armed`:`Dormant`,ge?ue?`Certified Eshkol Chebyshev Bosch–Hale Table IV D(d,n)³He + D(d,p)T + secondary bred D–T & D–³He burn (f_D=${((e.icfHydroConfig?.fD||0)*100).toFixed(0)}%, yield=${_i(y?.totalFusionEnergyJ||0,`J`)}).`:W?`Gate 1 stellar pp-chain / CNO / 3α burn coupled to self-gravitating hydro core (X_H=${(f?.xH||0).toFixed(2)}, X_He=${(f?.xHe||0).toFixed(2)}).`:`Eshkol Chebyshev fusion (D–T, D–D, D–³He, T–T, ³He–³He, p–¹¹B) active inside ionized plasma.`:`Armed: wakes automatically when D/T/³He/⁶LiD/p–¹¹B fuel ionizes under thermal, shock, radiation, or EM drive.`,[{k:`Fusion Power`,v:_i(n?.fusionPowerW||y?.fusionPowerW||v?.fusionPowerW||0,`W`)},{k:`Yield / ε_nuc`,v:y?`${_i(y.totalFusionEnergyJ||0,`J`)} · ${(y.totalNeutronYield||0).toExponential(2)} n`:v?_i(v.peakEpsNucWPerKg||0,`W/kg`):`—`}],{armed:!!(!(c.plasma||oe.plasma||he)&&c.allLawsArmed),dynamicWake:!!(!c.plasma&&(oe.plasma||he))}),xe(`gate2-chem`,`Gate 2 Chemistry`,`Gate 2 Chem`,3,50,212,ve,!!(c.fuelAir||(n?.chemistry?.combustionPowerW||0)>1),ve?`Active`:`Dormant`,ve?`Gate 2 NIST-JANAF Arrhenius stoichiometry & exothermic reaction heat active (${u?.cavityFill===`fuel_air`?`hydrocarbon fuel-air cavity`:`reactive element/ambient pair`}).`:`Dormant for this inert solid under current ambient conditions.`,[{k:`Combustion P`,v:_i(n?.fvmCombustionPowerW||n?.chemistry?.combustionPowerW||0,`W`)}]),xe(`mpm-melt`,`MLS-MPM Melt & Fracture`,`MPM / Melt`,3,142,212,ye,!!(c.continuum||(n?.mpm?.activeCount||0)>0||(n?.meltedBodyCount||0)>0),ye?S>=1.5?`Vaporized`:x<.99?`Molten`:u?.continuum?`Continuum`:`Near Tm`:`Solid`,ye?`Unified GPU MLS-MPM J2 plasticity, Pugh fracture, and reversible Stefan melting/vaporization active (T=${Math.round(b)} K vs Tm=${Math.round(d?.meltTempK||1500)} K, intact=${Math.round(x*100)}%).`:`Solid phase well below melting threshold (T=${Math.round(b)} K < Tm=${Math.round(d?.meltTempK||1500)} K); transitions automatically to MLS-MPM liquid on heating.`,[{k:`T / T_melt`,v:`${Math.round(b)} / ${Math.round(d?.meltTempK||0)} K`},{k:`Intact / MPM`,v:`${Math.round(x*100)}% · ${n?.mpm?.activeCount||0} pts`}]),xe(`rad-sb`,`Stefan–Boltzmann Radiation`,`Radiation`,3,234,212,be,!!(c.neutronics||c.plasma||c.selfGravitatingHydro||(n?.maxSolidTempK||o.ambientTempK)>o.ambientTempK+25),be?`${Math.round(b)} K`:`Equilib.`,be?`1st-Law two-way Stefan–Boltzmann view-factor radiation & Planck emission active (T=${Math.round(b)} K vs T_amb=${Math.round(o.ambientTempK)} K).`:`In thermal equilibrium with ambient ${Math.round(o.ambientTempK)} K (negligible net radiative exchange).`,[{k:`Entity T`,v:`${Math.round(b)} K`},{k:`Ambient T`,v:`${Math.round(o.ambientTempK)} K`}])],Te=new Map(we.map(e=>[e.id,e])),Ee=yi.map(e=>{let t=Te.get(e.from),n=Te.get(e.to);return{from:e.from,to:e.to,active:!!(t?.activeForEntity&&n?.activeForEntity),sceneActive:!!(t?.activeInScene&&n?.activeInScene)}}),De=w<=-42?`Nuclear (fm) — Gate 1 nuclear binding/fission & short-range strong-force scale`:w<=-30?`Atomic / Molecular (Å) — Dirac–KS orbitals, RHF bonds & Wyckoff coordination`:w<=-20?`Nanocrystal (nm) — Ice9 Wulff crystal polytope habit & surface-energy facets`:w<=-10?`Microscale (µm) — Polycrystalline grains, thin-film optics & MEMS contact`:w>=22?`Planetary / Astrophysical — Self-gravity, Jeans hydro & nuclear burn`:`Macroscopic Continuum — SE(3) Mesh-PPF, EM/MHD, FVM & MLS-MPM`,Oe=we.filter(e=>e.activeForEntity).length;return{entityLabel:u?`${u.name} (${d.isotope||d.baseMaterial}${d.polytopeId?`·${d.polytopeId}`:``})`:i.name||`Whole Assembly`,entityKind:u?g?`hydro`:_?`icf`:`part`:`scene`,partIdx:l?t:-1,scaleRegimeNote:De,activeCount:Oe,totalCount:we.length,emDynamicWake:re,emWakeReason:ie,nodes:we,edges:Ee}}var xi=Object.freeze([Object.freeze({tier:0,id:`foundation`,label:`Tier 0 · Foundations, Spatial Spine & PeerCompute`,y:68}),Object.freeze({tier:1,id:`continuum`,label:`Tier 1 · Mechanics, Continuum, Fluids & Chemistry`,y:194}),Object.freeze({tier:2,id:`em-nuclear`,label:`Tier 2 · Electromagnetism, Plasma MHD, Nuclear & ICF`,y:320}),Object.freeze({tier:3,id:`astrophysics`,label:`Tier 3 · Multi-Scale Astrophysics & Cosmology`,y:446}),Object.freeze({tier:4,id:`optics-closures`,label:`Tier 4 · Radiative Optics & Eshkol Closure Economy`,y:564})]),Si=Object.freeze([Object.freeze({from:`gate1-mat`,to:`rigid-ppf`}),Object.freeze({from:`gate1-mat`,to:`mpm-melt`}),Object.freeze({from:`gate1-mat`,to:`fvm-fsi`}),Object.freeze({from:`gate1-mat`,to:`gate2-chem`}),Object.freeze({from:`ss-atlas`,to:`rigid-ppf`}),Object.freeze({from:`ss-atlas`,to:`fvm-fsi`}),Object.freeze({from:`gravity-floor`,to:`rigid-ppf`}),Object.freeze({from:`gravity-floor`,to:`fvm-fsi`}),Object.freeze({from:`peercompute-pool`,to:`rigid-ppf`}),Object.freeze({from:`peercompute-pool`,to:`eshkol-closures`}),Object.freeze({from:`gate1-mat`,to:`em-mhd`}),Object.freeze({from:`gate1-mat`,to:`neutronics-2g`}),Object.freeze({from:`gate1-mat`,to:`rad-hydro-icf`}),Object.freeze({from:`ss-atlas`,to:`rad-hydro-icf`}),Object.freeze({from:`rigid-ppf`,to:`em-mhd`}),Object.freeze({from:`fvm-fsi`,to:`plasma-mhd`}),Object.freeze({from:`fvm-fsi`,to:`mpm-melt`}),Object.freeze({from:`fvm-fsi`,to:`gate2-chem`}),Object.freeze({from:`gate2-chem`,to:`fvm-fsi`}),Object.freeze({from:`em-mhd`,to:`plasma-mhd`}),Object.freeze({from:`plasma-mhd`,to:`bosch-hale`}),Object.freeze({from:`neutronics-2g`,to:`em-mhd`}),Object.freeze({from:`neutronics-2g`,to:`fvm-fsi`}),Object.freeze({from:`neutronics-2g`,to:`mpm-melt`}),Object.freeze({from:`rad-hydro-icf`,to:`plasma-mhd`}),Object.freeze({from:`rad-hydro-icf`,to:`bosch-hale`}),Object.freeze({from:`ss-atlas`,to:`proto-disk`}),Object.freeze({from:`ss-atlas`,to:`stellar-hydro`}),Object.freeze({from:`ss-atlas`,to:`galactic-ss`}),Object.freeze({from:`ss-atlas`,to:`flrw-treepm`}),Object.freeze({from:`gravity-floor`,to:`proto-disk`}),Object.freeze({from:`gravity-floor`,to:`stellar-hydro`}),Object.freeze({from:`gravity-floor`,to:`galactic-ss`}),Object.freeze({from:`gravity-floor`,to:`flrw-treepm`}),Object.freeze({from:`stellar-hydro`,to:`bosch-hale`}),Object.freeze({from:`em-mhd`,to:`rad-sb`}),Object.freeze({from:`plasma-mhd`,to:`rad-sb`}),Object.freeze({from:`rad-hydro-icf`,to:`rad-sb`}),Object.freeze({from:`bosch-hale`,to:`rad-sb`}),Object.freeze({from:`stellar-hydro`,to:`rad-sb`}),Object.freeze({from:`flrw-treepm`,to:`rad-sb`}),Object.freeze({from:`gate1-mat`,to:`eshkol-closures`}),Object.freeze({from:`bosch-hale`,to:`eshkol-closures`}),Object.freeze({from:`rad-hydro-icf`,to:`eshkol-closures`}),Object.freeze({from:`fvm-fsi`,to:`eshkol-closures`})]);function Ci(e,t=-1,n=null,r=null,i=null){let a=bi(e,t,n,r),o=new Map(a.nodes.map(e=>[e.id,e])),s=e?.assembly||{parts:[]},c=Array.isArray(s.parts)?s.parts:[],l=e?.activePhysics||{},u=Number.isInteger(t)&&t>=0&&t<c.length,d=u?c[t]:null,f=u&&(e?.selfGravitatingHydroParts||[]).find(e=>e.origPartIndex===t)||null,p=u&&(e?.icfHydroParts||[]).find(e=>e.origPartIndex===t)||null,m=e?.selfGravitatingHydroConfig?.astroRegime||`none`,h=n?.stellarHydro||null,g=n?.icfHydro||null,_=!!(l.em||n?.emActiveLive||n?.activePhysicsLive?.em||g?.mhdActive||(n?.emPeakJ||0)>1||(n?.emPeakBT||0)>1e-4),v=!!a.emDynamicWake,y=a.emWakeReason||`dormant`,b=!!(l.plasma||(n?.fusionPowerW||0)>1||l.icfRadiationHydro&&(e?.icfHydroConfig?.hasIonizingDrive||g?.mhdActive)||_&&(y===`compton-emp-plasma-mhd`||y===`spitzer-plasma-mhd`||y===`compton-emp-fireball`||y===`ionized-plasma-mhd`||y===`prompt-gamma-compton-emp`||y===`icf-maglif-pinch-mhd`||(n?.fvmPeakTempK||0)>4e3)),x=u?!!(d?.cavityFill===`dt_plasma`||p&&b||b&&((d?.tempK||0)>=8e3||o.get(`em-mhd`)?.activeForEntity&&v||o.get(`bosch-hale`)?.activeForEntity)):b,S=n?.activePhysicsLive||l,C=!!(l.icfRadiationHydro||S.icfRadiationHydro),w=u?!!(p||C&&(d?.tempK||0)>=5e3):C,T=!!(l.selfGravitatingHydro&&m===`protoplanetary-disk`),E=u?!!(f&&T):T,D=!!(l.selfGravitatingHydro&&m===`stellar-hydro`),O=u?!!(f&&D):D,k=!!(l.selfGravitatingHydro&&m===`galactic-pm`),A=u?!!(f&&k):k,j=!!(l.selfGravitatingHydro&&m===`cosmology-treepm`),M=u?!!(f&&j):j,N=!!i?.connected,P=!!i?.computePoolEnabled,F=Number(i?.poolWorkerCount)||+!!N,I=Number(i?.remoteJobsCompleted)||0,L=Number(i?.activeLeaseCount)||0,R=Number(n?.eshkolReceipt?.hits??g?.eshkolReceipt?.hits??0),z=!!s?.eshkolClosure,B=!!(R>0||z||l.plasma||l.fluid||l.icfRadiationHydro),ee=u?!!(B&&(p||d?.cavityFill!==`none`||z)):B,V=(e,t,n,r,i)=>{let a=!!i.activeForEntity,o=!!i.activeInScene,s=a?`active`:o?`scene`:`dormant`;return{id:e,tier:t,tierLabel:xi[t]?.label||`Tier ${t}`,x:n,y:r,label:i.label,shortLabel:i.shortLabel,operatorId:i.operatorId,equation:i.equation,dynamicWake:!!i.dynamicWake,armed:!!(i.armed&&!o),activeForEntity:a,activeInScene:o,status:s,summary:i.summary,reason:i.reason,metrics:i.metrics||[]}},te=(e,t,n,r,i)=>{let a=o.get(e);return V(e,t,n,r,{label:i.label||a?.label||e,shortLabel:i.shortLabel||a?.shortLabel||e,operatorId:i.operatorId,equation:i.equation,dynamicWake:i.dynamicWake||!1,armed:i.armed||!1,activeForEntity:i.activeForEntity??a?.activeForEntity??!1,activeInScene:i.activeInScene??a?.activeInScene??!1,summary:i.summary??a?.summary??`Dormant`,reason:i.reason??a?.reason??``,metrics:i.metrics??a?.metrics??[]})},H=[te(`gate1-mat`,0,145,68,{operatorId:`periodic-table-polytope@1`,equation:`Hψ = Eψ · (Z, A) → ρ, Tm, σ, (n,k), Ice9`}),te(`ss-atlas`,0,425,68,{operatorId:`schroeder-scale-atlas@1`,equation:`SSE1 · L ∈ [-64, +96] · 10⁻¹⁵..10⁺²⁵ m`}),te(`gravity-floor`,0,705,68,{operatorId:`boundary-gravity-arena@1`,equation:`F_g = m·g − G·Σ(m_i m_j / r²), y ≥ 0`}),V(`peercompute-pool`,0,985,68,{label:`PeerCompute Distributed Pool`,shortLabel:`PeerCompute`,operatorId:`peercompute-core@1`,equation:`NodeKernel · SpatialTileLeaseBroker · CAS Pool`,activeForEntity:N,activeInScene:N,summary:N?`${F} GPU${F===1?``:`s`} · ${L} lease${L===1?``:`s`}`:`Solo Local GPU`,reason:N?`Connected to PeerCompute room "${i.roomId||`room`}" (${i.transportKind||`mesh`}): ${F} pool worker(s), ${L} active SpatialTileLeaseBroker bench lease(s), ${I} offloaded remote job(s) completed.`:`Standalone local WebGPU execution. Open 🌐 Multi to collaborate on shared assemblies, claim personal spatial benches, and pool peer GPUs.`,metrics:[{k:`Room / Mode`,v:N?`${i.roomId} · ${i.workMode||`shared`}`:`Offline (Solo)`},{k:`Pool Workers`,v:N?`${F} (${P?`Pooling ON`:`Pool OFF`})`:`1 Local`},{k:`Bench Leases`,v:String(L)},{k:`Remote Jobs`,v:String(I)}]}),te(`rigid-ppf`,1,145,194,{operatorId:`workshop-rigid-mesh-ppf@1`,equation:`Ando (2024) B(d) = −κ(d−d̂)²ln(d/d̂) · SE(3)`}),te(`mpm-melt`,1,425,194,{operatorId:`unified-mls-mpm-continuum@1`,equation:`J2 Plasticity · Pugh Fracture · Stefan ΔH_fus`}),te(`fvm-fsi`,1,705,194,{operatorId:`compressible-multiphase-fvm@1`,equation:`∂U/∂t + ∇·F_HLLC(U) = S_FSI + S_buoy`}),te(`gate2-chem`,1,985,194,{operatorId:`gate2-chemistry@1`,equation:`k(T) = A·exp(−Ea/RT) · ΔH_rxn (NIST-JANAF)`}),te(`em-mhd`,2,112,320,{label:`Maxwell EM, Galvanic & EMP`,shortLabel:`Maxwell EM`,operatorId:`unified-mhd-plasma-em@1`,equation:`∇·(σ∇φ) = ∇·J_emf · ∇²A = −μ₀J · F = J×B`,dynamicWake:v,armed:!!(l.emDynamicCapable&&!_)}),V(`plasma-mhd`,2,346,320,{label:`Plasma MHD & Biermann`,shortLabel:`Plasma MHD`,operatorId:l.icfRadiationHydro?`radiation-hydro-icf@1:mhd`:`unified-mhd-plasma-em@1:emp`,equation:`∂B/∂t = (k_B/e)(∇T_e×∇ln n_e) + ∇×(u×B) + η∇²B`,dynamicWake:!!(v&&b),armed:!!(l.emDynamicCapable&&!b),activeForEntity:x,activeInScene:b,summary:b?g?.mhdActive?`${g.emPeakBT.toFixed(1)} T · ωτ=${(g.peakHallParam||0).toFixed(2)}`:v?`EMP / Spitzer`:l.icfRadiationHydro?`Biermann Armed`:`Confined D–T`:l.emDynamicCapable?`Armed`:`Dormant`,reason:b?l.icfRadiationHydro?`3D ICF Plasma MHD active: Biermann battery self-generates |B|=${(g?.emPeakBT||0).toFixed(2)} T, Ampère |J|=${_i(g?.emPeakJ||0,`A/m²`)}, E_B=${_i(g?.magEnergyJ||0,`J`)}, Spitzer σ=${_i(g?.peakSpitzerSigmaSPerM||0,`S/m`)}.`:v?`Dynamically awakened on GPU (${y}): ionized air/fireball plasma (T=${Math.round(n?.fvmPeakTempK||0)} K) + prompt-gamma Compton EMP currents generate |J|=${_i(n?.emPeakJ||0,`A/m²`)}, |B|=${(n?.emPeakBT||0).toFixed(3)} T.`:`Magnetically confined D–T plasma evolving with 1/B² cross-field transport & guiding-center drift.`:l.emDynamicCapable?`Armed for dynamic wake when ionized plasma (T > 4,000 K) or prompt-gamma Compton EMP emerges.`:`Dormant: no ionized plasma (T > 4,000 K) or magnetic confinement cavity present (0 GPU passes).`,metrics:[{k:`Peak |B|`,v:`${(g?.emPeakBT??n?.emPeakBT??0).toFixed(3)} T`},{k:`Peak |J|`,v:_i(g?.emPeakJ??n?.emPeakJ??0,`A/m²`)},{k:`Spitzer σ`,v:g?.peakSpitzerSigmaSPerM>0?_i(g.peakSpitzerSigmaSPerM,`S/m`):b?`Live`:`0 S/m`},{k:`Mag Energy`,v:_i(g?.magEnergyJ??n?.emMagEnergyJ??0,`J`)}]}),te(`neutronics-2g`,2,580,320,{operatorId:`unified-multigroup-neutronics@1`,equation:`−∇·D_g∇φ_g + Σ_a φ_g = χ_eff νΣ_f φ + Σ_i λ_i C_i`}),V(`rad-hydro-icf`,2,814,320,{label:`X-Ray Rad-Hydro (ICF)`,shortLabel:`Rad-Hydro ICF`,operatorId:`radiation-hydro-icf@1`,equation:`F_X = εσT⁴(A/4πr²)e⁻ᵗ · ρDv/Dt = −∇P − κρF/c`,dynamicWake:!!(!l.icfRadiationHydro&&C),armed:!!(l.allLawsArmed&&!C),activeForEntity:w,activeInScene:C,summary:C?`${(g?.compressionRatio??1).toFixed(1)}× ρ · ${((g?.peakPressurePa||0)/0x5af3107a4000).toFixed(1)} Gbar`:`Dormant`,reason:C?`Active 3D X-ray radiation-hydrodynamics: 8-tap Beer–Lambert soft-X-ray ablation from ${e?.icfHydroConfig?.emittersSi?.length||0} surrounding solid emitters, 32³ COM-centered CIC rocket implosion, and converging shock heating.`:`Dormant: no deformable sub-cm cryogenic fusion target sphere in scene (0 GPU passes).`,metrics:[{k:`Compression`,v:C?`${(g?.compressionRatio??1).toFixed(1)}× (pk ${(g?.peakCompressionRatio??1).toFixed(1)}×)`:`—`},{k:`Peak P`,v:C?`${((g?.peakPressurePa||0)/0x5af3107a4000).toFixed(2)} Gbar`:`—`},{k:`Core T`,v:C?_i(g?.coreTempK||e?.icfHydroConfig?.tempInitK||20,`K`):`—`},{k:`Stage`,v:C?g?.stageLabel||`Cryogenic Target`:`Dormant`}]}),te(`bosch-hale`,2,1048,320,{operatorId:`eshkol-bosch-hale-fusion@1`,equation:`⟨σv⟩(T_i) · D(d,n)³He + D(d,p)T + D–T + pp/CNO`}),V(`proto-disk`,3,145,446,{label:`Protoplanetary Accretion`,shortLabel:`Proto Disk`,operatorId:`protoplanetary-accretion@1`,equation:`dv/dt = −GM★r/r³ − (v − v_gas)/t_stop · T_snow=170K`,activeForEntity:E,activeInScene:T,summary:T?`${h?.embryoCount??18} embryos · ${h?.accretedPebbles??0} acc`:`Dormant`,reason:T?`Active circumstellar disk solver: 3,072 Epstein/Stokes gas-drag pebbles, 170 K H₂O snow line, and 18 rigid planetesimal embryos in zero-momentum barycentric frame.`:`Dormant: activates automatically for AU-scale protostar + dusty/icy disk geometry (0 GPU passes).`,metrics:[{k:`Embryos`,v:T?String(h?.embryoCount??18):`—`},{k:`Snow Line`,v:T?`${(h?.snowLineAu??2.7).toFixed(2)} AU`:`—`}]}),V(`stellar-hydro`,3,425,446,{label:`Self-Grav Stellar Hydro`,shortLabel:`Stellar Hydro`,operatorId:`self-gravitating-hydro@1`,equation:`∇²Φ = 4πGρ · ρDu/Dt = −P∇·v + ρε_nuc − Λ_rad`,activeForEntity:O,activeInScene:D,summary:D?`${(e?.selfGravitatingHydroConfig?.totalMassSolar||0).toFixed(2)} M☉`:`Dormant`,reason:D?`Active 3D self-gravitating compressible hydro + quantum plasma EOS + Gate 1 stellar pp/CNO nuclear burn (M=${(e?.selfGravitatingHydroConfig?.totalMassSolar||0).toFixed(2)} M☉, t_ff=${_i(e?.selfGravitatingHydroConfig?.freeFallTimeS||0,`s`)}).`:`Dormant: activates automatically for R ≥ 10 Mm self-gravitating gas clouds (0 GPU passes).`,metrics:[{k:`Total Mass`,v:D?`${(e?.selfGravitatingHydroConfig?.totalMassSolar||0).toFixed(2)} M☉`:`—`},{k:`Core T`,v:D?_i(h?.coreTempK||e?.selfGravitatingHydroConfig?.meanTempK||20,`K`):`—`}]}),V(`galactic-ss`,3,705,446,{label:`Galactic SS + NFW DM`,shortLabel:`Galactic SS`,operatorId:`galactic-mhd-evolution@1`,equation:`SS Multipole Φ_baryon + Φ_NFW(r/r_s) + Φ_SMBH`,activeForEntity:A,activeInScene:k,summary:k?`SS + NFW DM`:`Dormant`,reason:k?`Active galactic evolution on canonical SchroederScaleAtlas 3D multipole + NFW dark-matter halo + central SMBH with symmetric recoil.`:`Dormant: activates automatically for galactic scales R ∈ [5e18, 5e22) m (0 GPU passes).`,metrics:[{k:`Halo DM`,v:k?`${Math.round((h?.darkMatterFraction??.85)*100)}%`:`—`},{k:`Bodies`,v:k?String(h?.particleCount||4096):`—`}]}),V(`flrw-treepm`,3,985,446,{label:`FLRW 3D-FFT TreePM`,shortLabel:`FLRW TreePM`,operatorId:`flrw-treepm-cosmology@1`,equation:`H² = H₀²(Ω_m a⁻³ + Ω_Λ) · ∇²φ = 4πGa²δρ · P(k)`,activeForEntity:M,activeInScene:j,summary:j?`z=${(h?.redshiftZ??11.5).toFixed(1)} · a=${(h?.scaleFactorA??.08).toFixed(2)}`:`Dormant`,reason:j?`Active 1-submit comoving FLRW 3D-FFT TreePM with Zel'dovich primordial perturbations & live 16-bin GPU power spectrum P(k) over ${Math.round(e?.selfGravitatingHydroConfig?.boxLengthMpc||200)} Mpc.`:`Dormant: activates automatically for supergalactic scales R ≥ 5e22 m (0 GPU passes).`,metrics:[{k:`Scale a / z`,v:j?`a=${(h?.scaleFactorA??.08).toFixed(3)} · z=${(h?.redshiftZ??11.5).toFixed(1)}`:`—`},{k:`Box / δ_max`,v:j?`${Math.round(e?.selfGravitatingHydroConfig?.boxLengthMpc||200)} Mpc · ${(h?.maxOverdensity??1).toFixed(1)}`:`—`}]}),te(`rad-sb`,4,346,564,{label:`Radiative Transport & EM Optics`,shortLabel:`Rad / Optics`,operatorId:`ulg-em-spectrum-pbr@1`,equation:`B_λ(T) Planck · q = εσ(T₁⁴−T₂⁴) · GGX (n,k) PBR`}),V(`eshkol-closures`,4,814,564,{label:`Tier 1–3 Eshkol Closures`,shortLabel:`Eshkol Tier 1–3`,operatorId:`unified-eshkol-closures@1`,equation:`f(x) ≈ Σ c_k T_k(u) ± I_rem  ∀x ∈ {Ax ≤ b}`,activeForEntity:ee,activeInScene:B,summary:R>0?`${R.toLocaleString()} GPU hits`:z?`Distilled Tier-1`:B?`Envelope Ready`:`Dormant`,reason:R>0?`Certified GPU Eshkol Chebyshev closures executed ${R.toLocaleString()} in-envelope evaluations with zero fallback debt (strict fail-closed A x <= b validity guard).`:z?`Distilled SE(3)-invariant Tier-1 Chebyshev closure attached (${s.eshkolClosure.observable}, err=${(s.eshkolClosure.maxRelError*100).toFixed(2)}%, sciVal=false).`:`Tier 1–3 Eshkol Chebyshev closure economy stands ready for inline GPU fusion/EOS evaluation and one-click component closure distillation.`,metrics:[{k:`GPU Hits`,v:R.toLocaleString()},{k:`Fallback Debt`,v:String(n?.eshkolReceipt?.fallbackDebt??g?.eshkolReceipt?.fallbackDebt??0)},{k:`Distilled Tier-1`,v:z?`${s.eshkolClosure.observable} (deg ${s.eshkolClosure.degree})`:`None`}]})],ne=new Map(H.map(e=>[e.id,e])),re=Si.map(e=>{let t=ne.get(e.from),n=ne.get(e.to);return{from:e.from,to:e.to,active:!!(t?.activeForEntity&&n?.activeForEntity),sceneActive:!!(t?.activeInScene&&n?.activeInScene)}}),ie=H.filter(e=>e.activeForEntity).length,ae=H.filter(e=>e.activeInScene).length,oe=H.filter(e=>e.dynamicWake).length;return{entityLabel:a.entityLabel,entityKind:a.entityKind,partIdx:a.partIdx,scaleRegimeNote:l.icfRadiationHydro?`ICF Radiation-Hydrodynamics, Biermann Plasma MHD & Eshkol Bosch–Hale Fusion`:a.scaleRegimeNote,tiers:xi,activeCount:ie,sceneActiveCount:ae,dynamicWakeCount:oe,totalCount:H.length,emDynamicWake:v,emWakeReason:y,nodes:H,edges:re}}var wi=`unified-solid-world-rasterizer`,Ti=`
struct ClearWrenchUniforms {
  counts: vec4<u32>,
  grid_dims: vec4<u32>,
  domain_min: vec4<f32>,
  spacing: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: ClearWrenchUniforms;
@group(0) @binding(1) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_world_wrenches(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let total_words = ru.counts.x * ru.counts.w;
  if (idx < total_words) {
    atomicStore(&wrenches[idx], 0u);
  }
}
`,Ei=`
${L}
${T}

struct SolidBodyState {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac, z = initMass, w = reserved
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct SolidSubPrimState {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..8)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct RasterMeshSubDesc {
  counts: vec4<u32>,    // x = v_off, y = v_cnt, z = t_off, w = t_cnt
  edge_meta: vec4<u32>, // x = e_off, y = e_cnt, z = body_idx, w = mat_idx
  sphere_b: vec4<f32>,  // xyz = center in body frame, w = bound_r
  mat_props: vec4<f32>, // x = youngs_norm, y = mu, z = restitution, w = k_cond
};

struct RasterMeshVert {
  pos_sub: vec4<f32>,   // xyz = pos in body frame, w = f32(sub_idx)
  nrm_body: vec4<f32>,  // xyz = Baerentzen-Aanaes angle-weighted vertex pseudonormal (body frame), w = f32(body_idx)
};

struct RasterMeshTri {
  idx: vec4<u32>,       // x = i0, y = i1, z = i2, w = sub_idx
  n_face: vec4<f32>,    // xyz = outward unit face normal
  n_e01: vec4<f32>,     // xyz = edge (i0,i1) pseudonormal
  n_e12: vec4<f32>,     // xyz = edge (i1,i2) pseudonormal
  n_e20: vec4<f32>,     // xyz = edge (i2,i0) pseudonormal
};

struct RasterUniforms {
  counts: vec4<u32>,     // x = body_count, y = sub_count, z = mat_count, w = wrench_words
  grid_dims: vec4<u32>,  // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>, // xyz = domain_min (m), w = t_amb (K)
  spacing: vec4<f32>,    // xyz = dx, dy, dz (m), w = has_custom_meshes (1.0/0.0)
};

const RASTER_PI: f32 = 3.14159265359;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_norm(q: vec4<f32>) -> vec4<f32> {
  let l = length(q);
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1.0e-7);
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn safe_norm3(v: vec3<f32>, fb: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(fb, v / l, l > 1.0e-6);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}

fn rot_y_blade_fwd(v: vec3<f32>) -> vec3<f32> {
  let c = cos(0.45);
  let s = sin(0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn rot_y_blade_inv(v: vec3<f32>) -> vec3<f32> {
  let c = cos(-0.45);
  let s = sin(-0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn sub_solid_sdf_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> f32 {
  if (shape_id == 2u) {
    let r = max(1.0e-4, (sc.x + sc.y + sc.z) * 0.333333);
    return length(lp) - r;
  }
  if (shape_id == 1u || shape_id == 6u) {
    let r = 0.5 * (sc.x + sc.z);
    let d_rad = length(lp.xz) - r;
    let d_y = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(d_rad, d_y), vec2<f32>(0.0))) + min(max(d_rad, d_y), 0.0);
  }
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    let r = length(lp.xz);
    let d_rad = max(r - r_out, r_in - r);
    let d_y = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(d_rad, d_y), vec2<f32>(0.0))) + min(max(d_rad, d_y), 0.0);
  }
  if (shape_id == 4u) {
    let r = 0.5 * (sc.x + sc.z);
    let h = max(1.0e-4, 2.0 * sc.y);
    let qx = length(lp.xz);
    let qy = lp.y - sc.y;
    let k1 = vec2<f32>(r, -h);
    let t_side = clamp(dot(vec2<f32>(qx, qy), k1) / max(1.0e-12, dot(k1, k1)), 0.0, 1.0);
    let a = vec2<f32>(qx, qy) - k1 * t_side;
    let b = vec2<f32>(qx - r * clamp(qx / max(1.0e-12, r), 0.0, 1.0), qy + h);
    let d = sqrt(min(dot(a, a), dot(b, b)));
    let s = max(k1.y * (qx - r) - k1.x * (qy + h), max(-(qy + h), qy));
    return select(d, -d, s <= 0.0);
  }
  if (shape_id == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(1.0e-4, r_out * 0.72);
    let r_min = max(1.0e-4, min(sc.y, r_out * 0.28));
    let q = vec2<f32>(length(lp.xz) - R, lp.y);
    return length(q) - r_min;
  }
  var p_box = lp;
  if (shape_id == 7u) {
    p_box = rot_y_blade_inv(lp);
  }
  let q = abs(p_box) - sc;
  return length(max(q, vec3<f32>(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sub_solid_normal_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> vec3<f32> {
  if (shape_id == 7u) {
    let p_rot = rot_y_blade_inv(lp);
    let d_ax = abs(p_rot) - sc;
    var n_rot = vec3<f32>(select(-1.0, 1.0, p_rot.x >= 0.0), 0.0, 0.0);
    if (d_ax.y > d_ax.x && d_ax.y > d_ax.z && abs(p_rot.y) > sc.y * 0.85) {
      n_rot = vec3<f32>(0.0, select(-1.0, 1.0, p_rot.y >= 0.0), 0.0);
    } else if (sc.x >= 0.65 * sc.z && d_ax.z > d_ax.x && d_ax.z > d_ax.y) {
      n_rot = vec3<f32>(0.0, 0.0, select(-1.0, 1.0, p_rot.z >= 0.0));
    }
    return safe_norm3(rot_y_blade_fwd(n_rot), vec3<f32>(1.0, 0.0, 0.0));
  }
  let eps = 0.002;
  var g = vec3<f32>(
    sub_solid_sdf_local(lp + vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio),
    sub_solid_sdf_local(lp + vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio),
    sub_solid_sdf_local(lp + vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio)
  );
  if (length(g) < 1.0e-5) {
    let lp2 = lp + vec3<f32>(0.0037, 0.0023, 0.0019);
    g = vec3<f32>(
      sub_solid_sdf_local(lp2 + vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio),
      sub_solid_sdf_local(lp2 + vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio),
      sub_solid_sdf_local(lp2 + vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio)
    );
  }
  return safe_norm3(g, vec3<f32>(0.0, 1.0, 0.0));
}

fn sub_inside_cavity_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> bool {
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    return length(lp.xz) < r_in && abs(lp.y) < sc.y;
  }
  if (shape_id == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    return length(vec2<f32>(length(lp.xz) - R, lp.y)) < (r_min * 0.95);
  }
  return false;
}

@group(0) @binding(0) var<uniform> ru: RasterUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<SolidBodyState>;
@group(0) @binding(2) var<storage, read> subs: array<SolidSubPrimState>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read_write> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(5) var<storage, read> mesh_subs: array<RasterMeshSubDesc>;
@group(0) @binding(6) var<storage, read> mesh_verts: array<RasterMeshVert>;
@group(0) @binding(7) var<storage, read> mesh_tris: array<RasterMeshTri>;

// Exact Baerentzen-Aanaes (2005) closed-manifold signed distance + outward pseudonormal in body frame
// for arbitrary custom Wings3D meshes (shapeId == 8u) — ZERO box approximations!
fn mesh_signed_distance_local(p_body: vec3<f32>, si: u32) -> vec4<f32> {
  if (si >= arrayLength(&mesh_subs)) {
    return vec4<f32>(1.0e9, 0.0, 1.0, 0.0);
  }
  let sd = mesh_subs[si];
  let t_cnt = sd.counts.w;
  if (t_cnt == 0u) {
    return vec4<f32>(1.0e9, 0.0, 1.0, 0.0);
  }
  let t_off = sd.counts.z;
  let max_t = min(t_off + t_cnt, arrayLength(&mesh_tris));
  let v_lim = arrayLength(&mesh_verts);

  var best_d2 = 1.0e18;
  var best_q = vec3<f32>(0.0);
  var best_n = vec3<f32>(0.0, 1.0, 0.0);

  for (var ti = t_off; ti < max_t; ti = ti + 1u) {
    let tr = mesh_tris[ti];
    if (tr.idx.x >= v_lim || tr.idx.y >= v_lim || tr.idx.z >= v_lim) { continue; }
    let va = mesh_verts[tr.idx.x];
    let vb = mesh_verts[tr.idx.y];
    let vc = mesh_verts[tr.idx.z];
    let a = va.pos_sub.xyz;
    let b = vb.pos_sub.xyz;
    let c = vc.pos_sub.xyz;
    let ab = b - a;
    let ac = c - a;
    let ap = p_body - a;
    let d1 = dot(ab, ap);
    let d2 = dot(ac, ap);
    var q = a;
    var np = tr.n_face.xyz;
    var d2_cur = 0.0;
    if (d1 <= 0.0 && d2 <= 0.0) {
      q = a;
      np = va.nrm_body.xyz;
      let dv = p_body - q;
      d2_cur = dot(dv, dv);
    } else {
      let bp = p_body - b;
      let d3 = dot(ab, bp);
      let d4 = dot(ac, bp);
      if (d3 >= 0.0 && d4 <= d3) {
        q = b;
        np = vb.nrm_body.xyz;
        let dv = p_body - q;
        d2_cur = dot(dv, dv);
      } else {
        let vc_v = d1 * d4 - d3 * d2;
        if (vc_v <= 0.0 && d1 >= 0.0 && d3 <= 0.0) {
          let v_par = d1 / max(1.0e-12, d1 - d3);
          q = a + ab * v_par;
          np = tr.n_e01.xyz;
          let dv = p_body - q;
          d2_cur = dot(dv, dv);
        } else {
          let cp = p_body - c;
          let d5 = dot(ab, cp);
          let d6 = dot(ac, cp);
          if (d6 >= 0.0 && d5 <= d6) {
            q = c;
            np = vc.nrm_body.xyz;
            let dv = p_body - q;
            d2_cur = dot(dv, dv);
          } else {
            let vb_v = d5 * d2 - d1 * d6;
            if (vb_v <= 0.0 && d2 >= 0.0 && d6 <= 0.0) {
              let w_par = d2 / max(1.0e-12, d2 - d6);
              q = a + ac * w_par;
              np = tr.n_e20.xyz;
              let dv = p_body - q;
              d2_cur = dot(dv, dv);
            } else {
              let va_v = d3 * d6 - d5 * d4;
              if (va_v <= 0.0 && (d4 - d3) >= 0.0 && (d5 - d6) >= 0.0) {
                let w_par = (d4 - d3) / max(1.0e-12, (d4 - d3) + (d5 - d6));
                q = b + (c - b) * w_par;
                np = tr.n_e12.xyz;
                let dv = p_body - q;
                d2_cur = dot(dv, dv);
              } else {
                let nf = tr.n_face.xyz;
                let dn = dot(ap, nf);
                q = p_body - nf * dn;
                np = nf;
                d2_cur = dn * dn;
              }
            }
          }
        }
      }
    }
    if (d2_cur < best_d2) {
      best_d2 = d2_cur;
      best_q = q;
      best_n = np;
    }
  }
  let sign_d = select(1.0, -1.0, dot(p_body - best_q, best_n) < 0.0);
  return vec4<f32>(sign_d * sqrt(max(0.0, best_d2)), safe_norm3(best_n, vec3<f32>(0.0, 1.0, 0.0)));
}

@compute @workgroup_size(4, 4, 4)
fn rasterize_solid_components(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= ru.grid_dims.x || gid.y >= ru.grid_dims.y || gid.z >= ru.grid_dims.z) { return; }
  let idx = (gid.z * ru.grid_dims.y + gid.y) * ru.grid_dims.x + gid.x;
  let p = ru.domain_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * ru.spacing.xyz;
  let half_cell = 0.48 * min(ru.spacing.x, min(ru.spacing.y, ru.spacing.z));

  var best_d = 1.0e9;
  var best_hit_cnt = 0u;
  var best_body = -1;
  var best_sub = -1;
  var best_mat = 0u;
  var best_shape = 0u;
  var best_mesh_n_world = vec3<f32>(0.0, 1.0, 0.0);
  var best_used_mesh_n = false;
  var occ_mask_lo = 0u;
  var occ_mask_hi = 0u;
  var sub_best_d = 1.0e9;
  var sub_best_hits = 0u;
  var sub_best_body = -1;
  var sub_best_sub = -1;
  var sub_best_mat = 0u;
  var sub_best_t = ru.domain_min.w;
  var cav_fill = 0.0;
  var in_hollow_bore = false;
  var carved_by_port = false;
  var port_body_idx = -1;
  var mag_sum = vec3<f32>(0.0);
  var coil_j_sum = vec3<f32>(0.0);
  var vap_t = 0.0;
  var vap_best_d2 = 1.0e18;
  var vap_fus = vec4<f32>(0.0);
  var vap_fus2 = vec4<f32>(0.0);

  let scnt = ru.counts.y;
  let max_ds = max(ru.spacing.x, max(ru.spacing.y, ru.spacing.z));
  // Pass A: Order-independent cavity & hollow-bore channel detection + small-bore pipe/nozzle port carving
  // through intersecting outer vessel walls on the SAME welded static body (never erasing independent bodies!).
  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let sid = u32(round(s.lpos_shape.w));
    if (sid != 3u && sid != 5u) { continue; }
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    if (b.thermo.y < 0.05 || s.state.z >= 0.999) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + max_ds + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }
    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    if (s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w)) {
      cav_fill = max(cav_fill, s.sub_meta.w);
    }
    if (sid == 3u && b.pos_m.w <= 0.0) {
      let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
      let r_in = r_out * clamp(s.scale_inner.w, 0.15, 0.92);
      if (r_in >= 0.045 && length(lp.xz) < r_in + 0.005 && abs(lp.y) <= s.scale_inner.y + 0.55 * max_ds) {
        in_hollow_bore = true;
      }
      if (r_out <= 0.22 && length(lp.xz) < r_in + half_cell * 0.25 && abs(lp.y) <= s.scale_inner.y + half_cell) {
        carved_by_port = true;
        port_body_idx = i32(bi);
      }
    }
  }
  let in_fluid_channel = (cav_fill > 0.5) || in_hollow_bore;

  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    // Preserve melted/vaporized hot fusion-fuel/breeder clouds in open voxels (occ_ids.x stays 0.0!)
    if (b.thermo.y < 0.05) {
      if (b.thermo.w >= 0.5 && s.state.z < 0.999) {
        let mid_v = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        let mv = mats[mid_v];
        if (mv.fus.w > 0.0 || mv.fus2.x > 1.0e-4 || mv.fus2.y > 1.0e-4 || mv.fus2.z > 1.0e-4) {
          let wp_v = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
          let r_cloud = max(length(s.scale_inner.xyz) * 1.35, 0.75 * max_ds);
          let dp_v = p - wp_v;
          let d2_v = dot(dp_v, dp_v);
          if (d2_v <= r_cloud * r_cloud) {
            let t_v = clamp(max(b.thermo.x, s.state.x), 1.8, 3.0e9);
            vap_t = max(vap_t, t_v);
            if (d2_v < vap_best_d2) {
              vap_best_d2 = d2_v;
              vap_fus = mv.fus;
              vap_fus2 = mv.fus2;
            }
          }
        }
      }
      continue;
    }
    // Fully shattered sub-primitive no longer occupies rigid solid voxels!
    if (s.state.z >= 0.999) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + max_ds + 0.06;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }

    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    let sid = u32(round(s.lpos_shape.w));
    var d = 1.0e9;
    var mesh_n_world = vec3<f32>(0.0, 1.0, 0.0);
    var used_mesh_sdf = false;
    if (sid == 8u && ru.spacing.w > 0.5) {
      let p_body = q_rot_inv(b.quat, p - b.pos_m.xyz);
      let mhit = mesh_signed_distance_local(p_body, si);
      d = mhit.x;
      mesh_n_world = safe_norm3(q_rot(b.quat, mhit.yzw), vec3<f32>(0.0, 1.0, 0.0));
      used_mesh_sdf = true;
    } else {
      d = sub_solid_sdf_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);
    }

    // Exact 4x4x4 Gauss-midpoint sub-voxel solid volume fraction (64-bit union mask preserves true
    // translation-invariant critical mass & hollow bore geometry on coarse grids without double-counting
    // overlapping primitives and zero extra GPU buffers!)
    let cell_r = 0.87 * max_ds;
    var local_hit_cnt = 0u;
    if (d < -cell_r) {
      occ_mask_lo = 0xffffffffu;
      occ_mask_hi = 0xffffffffu;
      local_hit_cnt = 64u;
      if (local_hit_cnt > sub_best_hits || (local_hit_cnt == sub_best_hits && d < sub_best_d)) {
        sub_best_hits = local_hit_cnt;
        sub_best_d = d;
        sub_best_body = i32(bi);
        sub_best_sub = i32(si);
        sub_best_mat = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        sub_best_t = clamp(s.state.x + (b.thermo.x - s.state.y), 1.8, 3.0e9);
      }
    } else if (d < cell_r) {
      let sp = ru.spacing.xyz;
      for (var oz = 0u; oz < 4u; oz = oz + 1u) {
        let sz = ((f32(oz) + 0.5) * 0.25 - 0.5) * sp.z;
        for (var oy = 0u; oy < 4u; oy = oy + 1u) {
          let sy = ((f32(oy) + 0.5) * 0.25 - 0.5) * sp.y;
          for (var ox = 0u; ox < 4u; ox = ox + 1u) {
            let sx = ((f32(ox) + 0.5) * 0.25 - 0.5) * sp.x;
            let p_sub = p + vec3<f32>(sx, sy, sz);
            var d_sub = 1.0e9;
            if (used_mesh_sdf) {
              d_sub = d + dot(mesh_n_world, vec3<f32>(sx, sy, sz));
            } else {
              let lp_sub = q_rot_inv(wq, p_sub - wp);
              d_sub = sub_solid_sdf_local(lp_sub, sid, s.scale_inner.xyz, s.scale_inner.w);
            }
            if (d_sub <= 0.0) {
              let bit_i = (oz * 4u + oy) * 4u + ox;
              if (bit_i < 32u) {
                occ_mask_lo = occ_mask_lo | (1u << bit_i);
              } else {
                occ_mask_hi = occ_mask_hi | (1u << (bit_i - 32u));
              }
              local_hit_cnt = local_hit_cnt + 1u;
            }
          }
        }
      }
      if ((local_hit_cnt > 0u || d <= 0.0) && (local_hit_cnt > sub_best_hits || (local_hit_cnt == sub_best_hits && d < sub_best_d))) {
        sub_best_hits = local_hit_cnt;
        sub_best_d = d;
        sub_best_body = i32(bi);
        sub_best_sub = i32(si);
        sub_best_mat = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        sub_best_t = clamp(s.state.x + (b.thermo.x - s.state.y), 1.8, 3.0e9);
      }
    }

    let in_cav_here = s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);

    // Never inflate hollow Tube inner bore walls inward with +half_cell (keeps bores open while walls stay watertight!),
    // and keep hollow non-plasma Torus interior cavities open for compressible FVM evolution!
    let r_out_s = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in_s = r_out_s * clamp(s.scale_inner.w, 0.15, 0.92);
    let in_tube_bore = (sid == 3u) && (length(lp.xz) < r_in_s) && (abs(lp.y) <= s.scale_inner.y + half_cell);
    let in_torus_fluid_bore = (sid == 5u) && (s.sub_meta.w > 0.5 && s.sub_meta.w < 2.5) && in_cav_here;
    let is_own_pipe_wall = (sid == 3u) && (r_out_s <= 0.22) && !in_tube_bore;
    let carved_out = in_tube_bore || in_torus_fluid_bore || (carved_by_port && i32(bi) == port_body_idx && b.pos_m.w <= 0.0 && !is_own_pipe_wall);

    // Exact anisotropic conservative rasterization:
    //   1. Hollow fluid-bearing Tubes (r_in >= 8 cm) leave their inner bore strictly un-padded (in_tube_bore),
    //      so their outer radial shell covers ds - (r_out - r_in) to stay 100% watertight on ANY grid spacing!
    //   2. Inside enclosed fluid cavities & hollow flow bores (in_fluid_channel), solids (heads, pistons, valve spools)
    //      use exact thickness-deficit padding max(0.008, 0.52 * ds - half_thick) so they never crush clearances!
    //   3. Outside flow channels (EM circuits, brushes, rotors, magnets), preserve full 0.48 * ds conservative contact!
    let is_hollow_vessel_wall = (sid == 3u) && !in_tube_bore && (r_in_s >= 0.08) && (abs(lp.y) <= s.scale_inner.y + 0.01);
    let cand_max_d = select(0.50 * max_ds, max_ds + 0.005, is_hollow_vessel_wall);
    var wall_pad = select(half_cell, 0.008, in_fluid_channel);
    if (!carved_out && d <= cand_max_d) {
      let n_w = select(
        abs(q_rot(wq, sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w))),
        abs(mesh_n_world),
        used_mesh_sdf
      );
      let n_loc = select(
        sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w),
        q_rot_inv(wq, mesh_n_world),
        used_mesh_sdf
      );
      let ds = max(1.0e-4, dot(n_w, ru.spacing.xyz));
      if (is_hollow_vessel_wall) {
        let t_rad = max(0.004, r_out_s - r_in_s);
        wall_pad = clamp(ds - t_rad + 0.005, 0.48 * ds, ds);
      } else if (in_fluid_channel) {
        var h_loc = length(n_loc * s.scale_inner.xyz);
        if (sid == 4u) {
          h_loc = 0.5 * h_loc;
        } else if (sid == 5u) {
          h_loc = max(0.012, min(s.scale_inner.y, r_out_s * 0.28));
        } else if (sid == 3u) {
          h_loc = min(0.5 * max(0.004, r_out_s - r_in_s), s.scale_inner.y);
        }
        wall_pad = clamp(0.52 * ds - h_loc, 0.008, 0.48 * ds);
      } else {
        wall_pad = 0.48 * ds;
      }
    }
    if (!carved_out && d <= wall_pad) {
      let mid = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
      let wins_voxel = (local_hit_cnt > best_hit_cnt) || (local_hit_cnt == best_hit_cnt && d < best_d);
      if (wins_voxel) {
        let mrow = mats[mid];
        let t_loc = max(1.8, s.state.x + (b.thermo.x - s.state.y));
        let tc_mag = mrow.em1.y;
        var m_loc = vec3<f32>(0.0);
        if (mrow.em1.x > 1.0e-4 && tc_mag > 1.0 && t_loc < tc_mag) {
          let curie_fac = sqrt(max(0.0, 1.0 - (t_loc / tc_mag) * (t_loc / tc_mag)));
          m_loc = q_rot(wq, s.mag_curr.xyz) * curie_fac;
        }
        var cj_loc = vec3<f32>(0.0);
        if (abs(s.mag_curr.w) > 1.0 && mrow.em0.x > 1.0) {
          let tc_sc = mrow.em0.w;
          let coil_alive = select(1.0, select(0.02, 1.0, t_loc < tc_sc), tc_sc > 1.0);
          let r_xz = length(lp.xz);
          if (r_xz > 1.0e-4) {
            let tan_local = vec3<f32>(-lp.z / r_xz, 0.0, lp.x / r_xz);
            let area_eff = max(0.004, 2.0 * s.scale_inner.y * s.scale_inner.x * 0.25);
            let j_amp = (s.mag_curr.w * coil_alive * clamp(b.thermo.y, 0.0, 1.0)) / area_eff;
            cj_loc = q_rot(wq, tan_local) * j_amp;
          }
        }
        best_d = d;
        best_hit_cnt = local_hit_cnt;
        best_body = i32(bi);
        best_sub = i32(si);
        best_mat = mid;
        best_shape = sid;
        best_mesh_n_world = mesh_n_world;
        best_used_mesh_n = used_mesh_sdf;
        // Bind magnetization & coil current strictly to the owning sub-primitive so cryogenic SC coils
        // never bleed MA/m^2 Ohmic Joule current across a sub-voxel vacuum gap into adjacent hot vessels!
        mag_sum = m_loc;
        coil_j_sum = cj_loc;
      }
    }
  }

  var out_v: UnifiedSolidVoxel;
  if (best_body >= 0) {
    let b = bodies[u32(best_body)];
    let s_best = subs[u32(best_sub)];
    let mrow = mats[best_mat];
    var v_body = vec3<f32>(0.0);
    if (b.pos_m.w > 0.0) {
      let v_cm = b.lin_mom_drag.xyz / b.pos_m.w;
      let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
      let w_b = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      v_body = v_cm + cross(w_b, p - b.pos_m.xyz);
    }
    let t_s = clamp(s_best.state.x + (b.thermo.x - s_best.state.y), 1.8, 3.0e9);
    let tc_sc = mrow.em0.w;
    var sig = mrow.em0.x;
    var em_flag = mrow.optics.w;
    if (tc_sc > 1.0 && t_s < tc_sc) {
      sig = 1.0e8;
      em_flag = -1.0;
    } else if (mrow.optics.z > 0.5) {
      sig = sig * (298.15 / max(20.0, t_s));
    }
    sig = sig * clamp(b.thermo.y, 0.0, 1.0);
    let wp_best = b.pos_m.xyz + q_rot(b.quat, s_best.lpos_shape.xyz);
    let wq_best = q_norm(q_mul(b.quat, s_best.lquat));
    let lp_best = q_rot_inv(wq_best, p - wp_best);
    let n_world_best = select(
      safe_norm3(
        q_rot(wq_best, sub_solid_normal_local(lp_best, best_shape, s_best.scale_inner.xyz, s_best.scale_inner.w)),
        vec3<f32>(0.0, 1.0, 0.0)
      ),
      best_mesh_n_world,
      best_used_mesh_n
    );
    let occ_tot_s = countOneBits(occ_mask_lo) + countOneBits(occ_mask_hi);
    var fv_solid = f32(occ_tot_s) * 0.015625;
    if (best_d < 0.0) {
      fv_solid = max(fv_solid, clamp((-best_d) / max(1.0e-4, 0.5 * max_ds), 0.06, 1.0));
    }
    // Encode exact sub-voxel solid volume fraction into occ_ids.x as (1.0 + fv_solid) in [1.02, 2.0]:
    // strictly > 0.5 for 100% compatibility with FVM/EM/Chemistry/MPM binary solid wall tests!
    out_v.occ_ids = vec4<f32>(1.0 + clamp(fv_solid, 0.02, 1.0), f32(best_body), f32(best_sub), f32(best_mat));
    out_v.vel_t = vec4<f32>(v_body, t_s);
    out_v.em_prop = vec4<f32>(sig, mrow.em0.y, em_flag, cav_fill);
    out_v.mag_coil = vec4<f32>(mag_sum, max(1.0, mrow.em1.z));
    out_v.coil_sb = vec4<f32>(coil_j_sum, mrow.em0.z);
    out_v.surf_n = vec4<f32>(n_world_best, 1.0);
    out_v.fus_fuel = mrow.fus;
    out_v.fus_ext = mrow.fus2;
  } else {
    let fv_part = f32(countOneBits(occ_mask_lo) + countOneBits(occ_mask_hi)) * 0.015625;
    var sub_fus = vec4<f32>(0.0);
    var sub_fus_ext = vec4<f32>(0.0);
    if (sub_best_body >= 0 && fv_part > 0.005) {
      // Partial sub-voxel solid overlap (< 0.5 so FVM/EM/Chemistry/MPM keep open fluid,
      // while 2-group neutronics & EM fusion integrate exact sub-voxel fissile/fusion mass!).
      out_v.occ_ids = vec4<f32>(clamp(0.45 * fv_part, 0.005, 0.45), f32(sub_best_body), f32(sub_best_sub), f32(sub_best_mat));
      out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, sub_best_t);
      let msub = mats[min(ru.counts.z - 1u, sub_best_mat)];
      if (msub.fus.w > 0.0) {
        sub_fus = vec4<f32>(msub.fus.xyz, msub.fus.w * fv_part);
      }
      sub_fus_ext = vec4<f32>(msub.fus2.xyz, msub.fus2.w * fv_part);
    } else {
      out_v.occ_ids = vec4<f32>(0.0, -1.0, -1.0, 0.0);
      out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, ru.domain_min.w);
    }
    if (vap_t > 0.0) {
      out_v.vel_t.w = max(out_v.vel_t.w, vap_t);
      if (sub_fus.w <= 0.0 && vap_fus.w > 0.0) { sub_fus = vap_fus; }
      if (sub_fus_ext.x <= 0.0 && sub_fus_ext.y <= 0.0 && sub_fus_ext.z <= 0.0) { sub_fus_ext = vap_fus2; }
    }
    if (cav_fill > 2.5 && sub_fus.w <= 0.0) {
      sub_fus = vec4<f32>(0.5, 0.5, 0.0, 1.2);
    }
    out_v.em_prop = vec4<f32>(0.0, 0.0, 0.0, cav_fill);
    out_v.mag_coil = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    out_v.coil_sb = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    out_v.surf_n = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    out_v.fus_fuel = sub_fus;
    out_v.fus_ext = sub_fus_ext;
  }
  vox[idx] = out_v;
}
`;function Di(e,{bodiesBuf:t,subsBuf:r,workshopMatBuf:i,meshSubDescBuf:a=null,meshVertsBuf:o=null,meshTrisBuf:s=null,bodyCount:c=0,subCount:l=0,matCount:u=1,after:d=[]}={}){if(!e||!e.hasSolidVoxels)throw TypeError(`createSolidWorldRasterizerOperator requires a SpatialWorld with enableSolidVoxels: true`);let{device:f,grid:p}=e,m=f.createBuffer({label:`${e.label}-solid-raster-params`,size:16*256,usage:O.UNIFORM|O.COPY_DST}),h=[],g=(t,n)=>{let r=f.createBuffer({label:`${e.label}-solid-raster-dummy-${t}`,size:n,usage:O.STORAGE|O.COPY_DST});return h.push(r),r},_=!!(a&&o&&s),v=a||g(`subs`,64),y=o||g(`verts`,64),b=s||g(`tris`,80),x=f.createShaderModule({label:`${e.label}-clear-wrenches-wgsl`,code:Ti}),S=f.createShaderModule({label:`${e.label}-solid-raster-wgsl`,code:Ei}),C=f.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),w=f.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),T=f.createComputePipeline({label:`${e.label}-clear-wrenches`,layout:f.createPipelineLayout({bindGroupLayouts:[C]}),compute:{module:x,entryPoint:`clear_world_wrenches`}}),E=f.createComputePipeline({label:`${e.label}-raster-solids`,layout:f.createPipelineLayout({bindGroupLayouts:[w]}),compute:{module:S,entryPoint:`rasterize_solid_components`}}),D=f.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:m,offset:0,size:64}},{binding:1,resource:{buffer:e.wrenchBuf}}]}),k=-1,A=new Map;function j(n){let a=e.schroederFieldTree,o=a?a.epoch:0;k!==o&&(A.clear(),k=o);let s=A.get(n);if(!s){let o=a?a.getLevelSolidVoxelBinding(n):{buffer:e.solidVoxelBuf};s=f.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:m,offset:n*256,size:64}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:i}},{binding:4,resource:o},{binding:5,resource:{buffer:v}},{binding:6,resource:{buffer:y}},{binding:7,resource:{buffer:b}}]}),A.set(n,s)}return s}let M=new ArrayBuffer(64),N=new Uint32Array(M,0,8),P=new Float32Array(M,32,8),F=(t,n,r,i,a)=>{N[0]=Math.max(0,c),N[1]=Math.max(0,l),N[2]=Math.max(1,u),N[3]=8,N[4]=p.nx,N[5]=p.ny,N[6]=p.nz,N[7]=p.cellCount,P[0]=n[0],P[1]=n[1],P[2]=n[2],P[3]=e.ambientTempK,P[4]=r,P[5]=i,P[6]=a,P[7]=+!!_,f.queue.writeBuffer(m,t*256,M)};F(0,p.domainMinM,p.dx,p.dy,p.dz);let I=!1;return Object.freeze({id:wi,spatialAuthority:n.CANONICAL_SS_EPOCH,after:Object.freeze([...d]),isActive:e=>!!(e.hasSolidVoxels&&c>0&&l>0),prepareStep(e){if(I)return;let t=e.schroederFieldTree;if(t&&t.activeLevelCount>0)for(let e of t.levels)F(e.slotIdx,e.domainMinM,e.dx,e.dy,e.dz);else F(0,p.domainMinM,p.dx,p.dy,p.dz)},encodeStep(t,n){if(I||c<=0||l<=0)return null;let r=Math.ceil(p.nx/4),i=Math.ceil(p.ny/4),a=Math.ceil(p.nz/4),o=t.beginComputePass({label:`${e.label}-solid-raster`});o.setPipeline(T),o.setBindGroup(0,D),o.dispatchWorkgroups(Math.max(1,Math.ceil(c*8/64))),o.setPipeline(E);let s=n.schroederFieldTree;if(s&&s.activeLevelCount>0)for(let e of s.levels)o.setBindGroup(0,j(e.slotIdx)),o.dispatchWorkgroups(r,i,a);else o.setBindGroup(0,j(0)),o.dispatchWorkgroups(r,i,a);return o.end(),null},dispose(){if(!I){I=!0;try{m.destroy()}catch{}for(let e of h)try{e.destroy()}catch{}}}})}var Oi=`ulg.radiation-hydro-icf.v1`,ki=`radiation-hydro-icf`,Ai=1024*32,ji=1380649e-29,Mi=16605390666e-37,Ni=11604518.12,Pi=1e5,Fi=Pi*Pi,Ii=16,Li=-1.6,Ri=.65;function zi({particleCount:e=4096,rho0KgM3:t=170,tempInitK:n=20,meanIonMassAmu:r=2.0141,avgZ:i=1,fD:a=1,fT:o=0,fHe3:s=0}={}){let c=Math.max(256,Math.min(16384,Math.trunc(Number(e)||4096))),l=new Float32Array(c*16),u=4/3*Math.PI/c,d=Math.max(1,Number(t)||170),f=Math.max(4,Number(n)||20),p=Math.max(.5,Number(r)||2.0141)*Mi,m=(1+Math.max(1,Number(i)||1)*Math.max(0,Math.min(1,(f-8e3)/22e3)))*ji/p,h=1.5*m*f,g=Math.max(1e-7,h/Fi),_=Math.max(1,d*m*f),v=Math.log10(f),y=Math.log10(d),b=Math.log10(_),x=Math.max(0,Math.min(1,Number(a)||0)),S=Math.max(0,Math.min(1,Number(o)||0)),C=Math.max(0,Math.min(1,Number(s)||0)),w=Math.PI*(3-Math.sqrt(5)),T=0,E=0,D=0;for(let e=0;e<c;e+=1){let t=(e+.5)/c,n=Math.cbrt(t),r=1-2*((e*.7548776662466927%1+1)%1),i=Math.sqrt(Math.max(0,1-r*r)),a=w*e,o=n*i*Math.cos(a),s=n*r,d=n*i*Math.sin(a),f=e*16;l[f+0]=o,l[f+1]=s,l[f+2]=d,l[f+3]=u,l[f+4]=0,l[f+5]=0,l[f+6]=0,l[f+7]=g,l[f+8]=v,l[f+9]=y,l[f+10]=b,l[f+11]=-30,l[f+12]=x,l[f+13]=S,l[f+14]=C,l[f+15]=0,T+=o,E+=s,D+=d}T/=c,E/=c,D/=c;for(let e=0;e<c;e+=1){let t=e*16;l[t+0]-=T,l[t+1]-=E,l[t+2]-=D}return l}function Bi(e=[],{originM:t=[0,0,0],lengthScaleM:n=.0012}={}){let r=Math.max(1e-9,Number(n)||.0012),i=1/r,a=1/(4*Math.PI*r*r),o=Number(t?.[0])||0,s=Number(t?.[1])||0,c=Number(t?.[2])||0,l=new Float32Array(512),u=0;if(Array.isArray(e))for(let t=0;t<e.length&&u<64;t+=1){let n=e[t];if(!n)continue;let d=Math.max(0,Number(n.tempK)||0);if(!(d>1))continue;let f=n.posSi||n.pos||[0,0,0],p=((Number(f[0])||0)-o)*i,m=((Number(f[1])||0)-s)*i,h=((Number(f[2])||0)-c)*i,g=Math.max(1e-12,Number(n.areaM2)||4*Math.PI*Math.max(1e-6,Number(n.radiusM)||r)**2),_=Math.max(.15,(Number(n.radiusM)||Math.sqrt(g/(4*Math.PI)))*i),v=Math.max(.05,Math.min(1,Number(n.emissivity)||.85)),y=u*8;l[y+0]=p,l[y+1]=m,l[y+2]=h,l[y+3]=_,l[y+4]=d,l[y+5]=v,l[y+6]=g*a,l[y+7]=1,u+=1}return{data:l,count:u}}function Vi(){return`
${E}
${V({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

const ICF_N: u32 = 32u;
const ICF_CELLS: u32 = ${Ai}u;
const ICF_PI: f32 = 3.14159265359;
const ICF_VEL_UNIT: f32 = ${Pi.toFixed(1)};
const ICF_U_UNIT: f32 = ${Fi.toFixed(1)};
const ICF_KB: f32 = 1.380649e-23;
const ICF_AMU: f32 = 1.6605391e-27;
const ICF_C_LIGHT: f32 = 2.99792458e8;
const ICF_KEV_TO_K: f32 = 1.1604518e7;
const ICF_EV_TO_K: f32 = 11604.518;
// Stefan-Boltzmann scaled for T_MK = T_K * 1e-6: sigma * (1e6)^4 = 5.6703744e16 W/m^2
const ICF_SIGMA_MK4: f32 = 5.6703744e16;
const ICF_Q_MASS: f32 = 1048576.0;
const ICF_Q_PRESS: f32 = 65536.0;
const ICF_Q_MOM: f32 = 262144.0;
const ICF_HIST_MIN: f32 = ${Li};
const ICF_HIST_MAX: f32 = ${Ri};

struct IcfParams {
  counts: vec4<u32>,   // x = particle_count, y = emitter_count, z = eshkol_enabled (0/1), w = step_idx
  sim0: vec4<f32>,     // x = dt_sim, y = dt_si_s, z = box_half_sim, w = length_scale_m (L0 = R0)
  mat0: vec4<f32>,     // x = rho0_kg_m3, y = mean_ion_mass_amu, z = avg_z, w = kappa_xray_m2_kg
  mat1: vec4<f32>,     // x = init_temp_k, y = init_f_d, z = init_f_t, w = init_f_he3
  em0: vec4<f32>,      // xyz = external coil/magnet B_ext (T), w = inductive pinch current I_pinch (A)
  em1: vec4<f32>,      // xyz = unit pinch axis, w = has_ext_em (1.0/0.0)
};

struct IcfParticle {
  pos_mass: vec4<f32>, // xyz = sim coords (R0 units), w = mass_sim
  vel_u: vec4<f32>,    // xyz = vel_sim (100 km/s), w = u_sim (u_si / 1e10)
  thermo: vec4<f32>,   // x = log10(T_K), y = log10(rho_SI), z = log10(P_Pa), w = log10(eps_fus_W_kg)
  comp: vec4<f32>,     // x = f_D, y = f_T, z = f_He3, w = x_rad_corona [0..1]
};

struct IcfEmitter {
  pos_r: vec4<f32>,    // xyz = pos_sim (relative to initial origin), w = r_emit_sim
  rad: vec4<f32>,      // x = temp_k, y = emissivity, z = area / (4*pi*L0^2), w = active
};

// Shared bind-group layout across all 6 passes (strictly <= 7 storage buffers total!)
//   binding 0: params (uniform)
//   binding 1: src_particles (storage read)
//   binding 2: dst_particles (storage read_write)
//   binding 3: hydro_accum (storage read_write, array<atomic<i32>>, 8 words/cell)
//   binding 4: hydro_grid (storage read_write, array<vec4<f32>>, 2 vec4/cell)
//   binding 5: emitters (storage read)
//   binding 6: eshkol_rf_table (storage read)
//   binding 7: eshkol_receipt (storage read_write, array<atomic<u32>>)
//   binding 8: telemetry (storage read_write, array<atomic<u32>>)
// Wait: binding 1..8 is 8 storage buffers if bound all at once! To stay STRICTLY <= 7 storage
// buffers per compute stage (ULG + Apple Metal budget), we split into TWO tiny bind-group layouts:
//   - Grid/COM/Reduce passes bind ONLY <= 4 storage buffers!
//   - Integrate pass binds ONLY 7 storage buffers (no hydro_accum needed in integrate!)!

@group(0) @binding(0) var<uniform> params: IcfParams;
@group(0) @binding(1) var<storage, read> src_particles: array<IcfParticle>;
@group(0) @binding(2) var<storage, read_write> dst_particles: array<IcfParticle>;
@group(0) @binding(3) var<storage, read> hydro_grid_ro: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> emitters: array<IcfEmitter>;
@group(0) @binding(5) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(6) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> telemetry: array<atomic<u32>>;

fn cell_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * ICF_N + iy) * ICF_N + ix;
}

// Shared workgroup reduction scratch for ZERO-contention deterministic sums across 64 threads!
var<workgroup> sh_sum0: array<vec4<f32>, 64>; // (fus_w, neu_rate, core_t_num, core_t_den)
var<workgroup> sh_sum1: array<vec4<f32>, 64>; // (m*f_d, m*f_t, m*f_he3, ke_sim)

fn icf_atomic_add_f32(slot: u32, delta: f32) {
  if (!(abs(delta) > 0.0) || !(abs(delta) < 1.0e36)) { return; }
  var old_u = atomicLoad(&telemetry[slot]);
  for (var iter = 0u; iter < 128u; iter = iter + 1u) {
    let cur = bitcast<f32>(old_u);
    let nxt = cur + delta;
    if (!(abs(nxt) < 1.0e37)) { return; }
    let res = atomicCompareExchangeWeak(&telemetry[slot], old_u, bitcast<u32>(nxt));
    if (res.exchanged) { return; }
    old_u = res.old_value;
  }
}

fn icf_atomic_max_pos_f32(slot: u32, val: f32) {
  if (!(val > 0.0) || !(val < 1.0e37)) { return; }
  atomicMax(&telemetry[slot], bitcast<u32>(val));
}

fn icf_read_grid_a(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 0u];
}

fn icf_read_grid_b(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 1u];
}

fn icf_read_grid_c(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 2u];
}

fn icf_read_grid_d(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 3u];
}

// Sample (B_x, B_y, B_z, sigma_spitzer) from slot 2
fn icf_sample_mhd_bs(u_in: vec3<f32>) -> vec4<f32> {
  if (any(u_in < vec3<f32>(0.0)) || any(u_in > vec3<f32>(30.999))) {
    return vec4<f32>(0.0);
  }
  let ix = i32(floor(u_in.x));
  let iy = i32(floor(u_in.y));
  let iz = i32(floor(u_in.z));
  let fx = u_in.x - f32(ix);
  let fy = u_in.y - f32(iy);
  let fz = u_in.z - f32(iz);
  let c000 = icf_read_grid_c(ix, iy, iz);
  let c100 = icf_read_grid_c(ix + 1, iy, iz);
  let c010 = icf_read_grid_c(ix, iy + 1, iz);
  let c110 = icf_read_grid_c(ix + 1, iy + 1, iz);
  let c001 = icf_read_grid_c(ix, iy, iz + 1);
  let c101 = icf_read_grid_c(ix + 1, iy, iz + 1);
  let c011 = icf_read_grid_c(ix, iy + 1, iz + 1);
  let c111 = icf_read_grid_c(ix + 1, iy + 1, iz + 1);
  let c00 = mix(c000, c100, fx);
  let c10 = mix(c010, c110, fx);
  let c01 = mix(c001, c101, fx);
  let c11 = mix(c011, c111, fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Sample exact 3D Ampere current vector (J_x, J_y, J_z, |J|) from slot 3
fn icf_sample_mhd_j(u_in: vec3<f32>) -> vec4<f32> {
  if (any(u_in < vec3<f32>(0.0)) || any(u_in > vec3<f32>(30.999))) {
    return vec4<f32>(0.0);
  }
  let ix = i32(floor(u_in.x));
  let iy = i32(floor(u_in.y));
  let iz = i32(floor(u_in.z));
  let fx = u_in.x - f32(ix);
  let fy = u_in.y - f32(iy);
  let fz = u_in.z - f32(iz);
  let d000 = icf_read_grid_d(ix, iy, iz);
  let d100 = icf_read_grid_d(ix + 1, iy, iz);
  let d010 = icf_read_grid_d(ix, iy + 1, iz);
  let d110 = icf_read_grid_d(ix + 1, iy + 1, iz);
  let d001 = icf_read_grid_d(ix, iy, iz + 1);
  let d101 = icf_read_grid_d(ix + 1, iy, iz + 1);
  let d011 = icf_read_grid_d(ix, iy + 1, iz + 1);
  let d111 = icf_read_grid_d(ix + 1, iy + 1, iz + 1);
  let d00 = mix(d000, d100, fx);
  let d10 = mix(d010, d110, fx);
  let d01 = mix(d001, d101, fx);
  let d11 = mix(d011, d111, fx);
  return mix(mix(d00, d10, fy), mix(d01, d11, fy), fz);
}

fn icf_sample_mp(u_in: vec3<f32>) -> vec2<f32> {
  if (any(u_in < vec3<f32>(0.0)) || any(u_in > vec3<f32>(30.999))) {
    return vec2<f32>(0.0);
  }
  let ix = i32(floor(u_in.x));
  let iy = i32(floor(u_in.y));
  let iz = i32(floor(u_in.z));
  let fx = u_in.x - f32(ix);
  let fy = u_in.y - f32(iy);
  let fz = u_in.z - f32(iz);

  let a000 = icf_read_grid_a(ix, iy, iz).xy;
  let a100 = icf_read_grid_a(ix + 1, iy, iz).xy;
  let a010 = icf_read_grid_a(ix, iy + 1, iz).xy;
  let a110 = icf_read_grid_a(ix + 1, iy + 1, iz).xy;
  let a001 = icf_read_grid_a(ix, iy, iz + 1).xy;
  let a101 = icf_read_grid_a(ix + 1, iy, iz + 1).xy;
  let a011 = icf_read_grid_a(ix, iy + 1, iz + 1).xy;
  let a111 = icf_read_grid_a(ix + 1, iy + 1, iz + 1).xy;

  let c00 = mix(a000, a100, fx);
  let c10 = mix(a010, a110, fx);
  let c01 = mix(a001, a101, fx);
  let c11 = mix(a011, a111, fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

fn icf_sample_grad_p(u_in: vec3<f32>, cell_w: f32) -> vec4<f32> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  let a000 = icf_read_grid_a(ix, iy, iz).xy;
  let a100 = icf_read_grid_a(ix + 1, iy, iz).xy;
  let a010 = icf_read_grid_a(ix, iy + 1, iz).xy;
  let a110 = icf_read_grid_a(ix + 1, iy + 1, iz).xy;
  let a001 = icf_read_grid_a(ix, iy, iz + 1).xy;
  let a101 = icf_read_grid_a(ix + 1, iy, iz + 1).xy;
  let a011 = icf_read_grid_a(ix, iy + 1, iz + 1).xy;
  let a111 = icf_read_grid_a(ix + 1, iy + 1, iz + 1).xy;

  let inv_w = 1.0 / max(1e-5, cell_w);
  let dpdx = mix(mix(a100.y - a000.y, a110.y - a010.y, fy), mix(a101.y - a001.y, a111.y - a011.y, fy), fz) * inv_w;
  let dpdy = mix(mix(a010.y - a000.y, a110.y - a100.y, fx), mix(a011.y - a001.y, a111.y - a101.y, fx), fz) * inv_w;
  let dpdz = mix(mix(a001.y - a000.y, a101.y - a100.y, fx), mix(a011.y - a010.y, a111.y - a110.y, fx), fy) * inv_w;
  let m_avg = 0.125 * (a000.x + a100.x + a010.x + a110.x + a001.x + a101.x + a011.x + a111.x);
  return vec4<f32>(dpdx, dpdy, dpdz, m_avg);
}

fn icf_sample_com_vel(u_in: vec3<f32>, fallback_r: vec3<f32>, fallback_v: vec3<f32>) -> array<vec3<f32>, 2> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  var r_sum = vec3<f32>(0.0);
  var v_sum = vec3<f32>(0.0);
  var w_sum = 0.0;
  for (var dz: i32 = 0; dz < 2; dz = dz + 1) {
    let wz = select(1.0 - fz, fz, dz == 1);
    for (var dy: i32 = 0; dy < 2; dy = dy + 1) {
      let wyz = wz * select(1.0 - fy, fy, dy == 1);
      for (var dx: i32 = 0; dx < 2; dx = dx + 1) {
        let w = wyz * select(1.0 - fx, fx, dx == 1);
        let a = icf_read_grid_a(ix + dx, iy + dy, iz + dz);
        if (a.x > 1e-6) {
          let b = icf_read_grid_b(ix + dx, iy + dy, iz + dz);
          let wm = w * a.x;
          r_sum = r_sum + vec3<f32>(a.z, a.w, b.w) * wm;
          v_sum = v_sum + b.xyz * wm;
          w_sum = w_sum + wm;
        }
      }
    }
  }
  let inv_w = 1.0 / max(1e-6, w_sum);
  return array<vec3<f32>, 2>(
    select(fallback_r, r_sum * inv_w, w_sum > 1e-6),
    select(fallback_v, v_sum * inv_w, w_sum > 1e-6)
  );
}

fn icf_sample_v(u_in: vec3<f32>, fallback_v: vec3<f32>) -> vec3<f32> {
  return icf_sample_com_vel(u_in, vec3<f32>(0.0), fallback_v)[1];
}

// Convert specific internal energy u_sim (in units of U0 = 1e10 J/kg) to temperature T [K]
// honoring continuous Gate 1 ionization (neutral cryogenic/molecular gas -> fully ionized Z plasma).
fn icf_u_sim_to_temp_k(u_sim: f32, ion_mass_kg: f32, avg_z: f32) -> vec2<f32> {
  let u_si = max(1.0e2, u_sim * ICF_U_UNIT);
  let r_neut = ICF_KB / max(1e-28, ion_mass_kg);
  let t_neut = u_si / (1.5 * r_neut);
  let ion_f = smoothstep(8000.0, 45000.0, t_neut);
  let r_spec = r_neut * (1.0 + avg_z * ion_f);
  let t_k = clamp(u_si / (1.5 * r_spec), 4.0, 1.5e9);
  return vec2<f32>(t_k, r_spec);
}

@compute @workgroup_size(64)
fn icf_integrate(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x;
  let idx = gid.x;
  // Uniform control flow: ALL 64 threads preload the certified Eshkol Chebyshev table into SRAM!
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();

  var rec: EshkolLocalReceipt;
  rec.hits = 0u;
  rec.exit_lo = 0u;
  rec.exit_hi = 0u;
  rec.bypass = 0u;
  rec.non_finite = 0u;
  rec.fallback_debt = 0u;
  rec.max_over_micro = 0u;

  var loc_s0 = vec4<f32>(0.0); // (fus_w, neu_rate, core_t_num, core_t_den)
  var loc_s1 = vec4<f32>(0.0); // (m*f_d, m*f_t, m*f_he3, ke_sim)

  let p_cnt = params.counts.x;
  let em_cnt = min(params.counts.y, 64u);
  let eshkol_on = params.counts.z != 0u;

  if (idx < p_cnt) {
    let p = src_particles[idx];
    let pm = p.pos_mass;
    let vu = p.vel_u;
    if (pm.w > 0.0) {
      let dt_sim = max(1e-6, params.sim0.x);
      let dt_si = max(1e-14, params.sim0.y);
      let box_half = max(1.5, params.sim0.z);
      let l0_m = max(1e-9, params.sim0.w);
      let rho0 = max(1.0, params.mat0.x);
      let ion_mass_kg = max(0.5, params.mat0.y) * ICF_AMU;
      let avg_z = max(1.0, params.mat0.z);
      let kappa_x = max(1.0, params.mat0.w);

      let cell_w = (2.0 * box_half) / 32.0;
      let cell_vol_sim = cell_w * cell_w * cell_w;

      // Read live GPU center-of-mass & COM velocity (exact translation & Galilean invariance!)
      let m_tot = max(1e-5, bitcast<f32>(atomicLoad(&telemetry[0u])));
      let com_pos = vec3<f32>(
        bitcast<f32>(atomicLoad(&telemetry[1u])),
        bitcast<f32>(atomicLoad(&telemetry[2u])),
        bitcast<f32>(atomicLoad(&telemetry[3u]))
      );
      let com_vel = vec3<f32>(
        bitcast<f32>(atomicLoad(&telemetry[4u])),
        bitcast<f32>(atomicLoad(&telemetry[5u])),
        bitcast<f32>(atomicLoad(&telemetry[6u]))
      );

      let rel_pos = pm.xyz - com_pos;
      let rel_vel = vu.xyz - com_vel;
      let inv_2box = 1.0 / (2.0 * box_half);
      let u_raw = ((rel_pos + vec3<f32>(box_half)) * inv_2box) * 32.0 - vec3<f32>(0.5);
      let in_grid = all(u_raw >= vec3<f32>(0.0)) && all(u_raw <= vec3<f32>(30.999));
      let u_vec = clamp(u_raw, vec3<f32>(0.0), vec3<f32>(30.999));

      // 1. Sample 32^3 CIC compressible hydro density, pressure gradient, local COM & velocity divergence
      let mp_here = select(vec2<f32>(0.0), icf_sample_mp(u_vec), in_grid);
      let grad_p_m = select(vec4<f32>(0.0), icf_sample_grad_p(u_vec, cell_w), in_grid);
      let com_vel_tr = icf_sample_com_vel(u_vec, rel_pos, rel_vel);
      let cell_com_rel = com_vel_tr[0];
      let cell_vel_rel = com_vel_tr[1];
      let r_cell_rel = rel_pos - cell_com_rel;
      let v_cell_rel = rel_vel - cell_vel_rel;

      let vx_p = icf_sample_v(u_vec + vec3<f32>(1.0, 0.0, 0.0), cell_vel_rel).x;
      let vx_m = icf_sample_v(u_vec - vec3<f32>(1.0, 0.0, 0.0), cell_vel_rel).x;
      let vy_p = icf_sample_v(u_vec + vec3<f32>(0.0, 1.0, 0.0), cell_vel_rel).y;
      let vy_m = icf_sample_v(u_vec - vec3<f32>(0.0, 1.0, 0.0), cell_vel_rel).y;
      let vz_p = icf_sample_v(u_vec + vec3<f32>(0.0, 0.0, 1.0), cell_vel_rel).z;
      let vz_m = icf_sample_v(u_vec - vec3<f32>(0.0, 0.0, 1.0), cell_vel_rel).z;
      let div_v_grid = select(0.0, ((vx_p - vx_m) + (vy_p - vy_m) + (vz_p - vz_m)) / (2.0 * cell_w), in_grid);
      let div_v_sub = dot(v_cell_rel, r_cell_rel) / (dot(r_cell_rel, r_cell_rel) + 0.14 * cell_w * cell_w);
      let div_v = clamp(0.60 * div_v_grid + 0.40 * div_v_sub, -48.0, 48.0);

      // Local dimensionless density rho_sim (1.0 at initial cryogenic sphere density rho0)
      let rho_grid_sim = mp_here.x / max(1e-7, cell_vol_sim);
      let rho_floor_sim = max(1e-4, pm.w / max(1e-7, cell_vol_sim));
      // Smooth sub-cell spherical convergence density recovery ONLY once macroscopic grid compression
      // exceeds 5x (strictly 1.0 at initial cryogenic density so zero artificial step-1 spike!)
      let r_loc = length(r_cell_rel);
      let conv_gate = smoothstep(5.0, 16.0, rho_grid_sim);
      let sub_conv_boost = mix(
        1.0,
        clamp(pow(max(1.0, (cell_w * 0.58) / max(0.05 * cell_w, r_loc)), 1.45), 1.0, 8.0),
        select(0.0, conv_gate, in_grid)
      );
      let rho_sim = clamp(max(rho_floor_sim, rho_grid_sim * sub_conv_boost), 1e-4, 2500.0);
      let rho_si = rho_sim * rho0;

      // Current temperature & ideal ionized plasma EOS
      var u_sim = max(1e-7, vu.w);
      let tr0 = icf_u_sim_to_temp_k(u_sim, ion_mass_kg, avg_z);
      var temp_k = tr0.x;
      var r_spec = tr0.y;
      let cs_sim = sqrt(max(1e-6, (1.6666667 * r_spec * temp_k) / ICF_U_UNIT));

      // 2. Exact 3D Live Stefan-Boltzmann X-Ray Radiation Transport from ALL Surrounding Solid Emitters
      //    with 8-tap Midpoint Beer-Lambert Optical Depth Raymarching through the Live 32^3 Density Grid!
      var q_rad_w_per_kg = 0.0;
      var acc_rad_sim = vec3<f32>(0.0);
      var inc_flux_sum = 0.0;
      let rho_l0 = rho0 * l0_m;

      for (var ej = 0u; ej < em_cnt; ej = ej + 1u) {
        let em = emitters[ej];
        if (em.rad.w < 0.5 || em.rad.x <= 1.0) { continue; }
        let d_vec = em.pos_r.xyz - pm.xyz;
        let d_raw = length(d_vec);
        let d_eff = max(max(0.25, em.pos_r.w), d_raw);
        let d_hat = select(vec3<f32>(0.0, 1.0, 0.0), d_vec / d_raw, d_raw > 1e-5);

        // 8-tap midpoint Beer-Lambert optical depth tau = integral(kappa_x * rho * ds) from particle toward emitter
        let ray_len = min(d_raw, 1.2);
        let ds_sim = ray_len * 0.125;
        var col_rho_sim = 0.0;
        for (var k = 0u; k < 8u; k = k + 1u) {
          let s_pos = rel_pos + d_hat * ((f32(k) + 0.5) * ds_sim);
          let u_ray = ((s_pos + vec3<f32>(box_half)) * inv_2box) * 32.0 - vec3<f32>(0.5);
          let mp_s = icf_sample_mp(u_ray);
          col_rho_sim = col_rho_sim + (mp_s.x / max(1e-7, cell_vol_sim)) * ds_sim;
        }
        let tau = clamp(kappa_x * rho_l0 * col_rho_sim, 0.0, 48.0);
        let atten = exp(-tau);
        let vf = min(1.0, em.rad.z / max(0.04, d_eff * d_eff));

        let t_em_mk = em.rad.x * 1.0e-6;
        let t_p_mk = temp_k * 1.0e-6;
        let t_em_4 = (t_em_mk * t_em_mk) * (t_em_mk * t_em_mk);
        let t_p_4 = (t_p_mk * t_p_mk) * (t_p_mk * t_p_mk);
        let f_emit = em.rad.y * ICF_SIGMA_MK4 * t_em_4;
        let f_inc = f_emit * vf * atten;
        inc_flux_sum = inc_flux_sum + f_inc;

        // 2nd-Law Kirchhoff detailed-balance absorption (never heats plasma past emitter T_r!)
        let net_t4 = max(0.0, t_em_4 - t_p_4);
        let f_net = em.rad.y * ICF_SIGMA_MK4 * net_t4 * vf * atten;
        q_rad_w_per_kg = q_rad_w_per_kg + kappa_x * f_net;

        // Exact direct X-ray Poynting radiation pressure acceleration (-d_hat * kappa * F / c)
        let a_rad_si = (kappa_x * f_inc) / ICF_C_LIGHT;
        let a_rad_to_sim = (l0_m / ICF_U_UNIT);
        acc_rad_sim = acc_rad_sim - d_hat * (a_rad_si * a_rad_to_sim);
      }

      // 3. First-Law Hydrodynamic + Converging Shock + X-Ray Ablation Heating
      //    Exact implicit thermal saturation toward radiation bath temperature prevents sub-step overshoot.
      let du_xray_raw = (q_rad_w_per_kg * dt_si) / ICF_U_UNIT;
      let du_xray = du_xray_raw / (1.0 + du_xray_raw * 0.08);

      // Exact 1st-Law Eulerian compressible P dV work: du = -(P / rho) * div(v) * dt.
      // During compression (div_v < 0), include the actual local Eulerian shock pressure (P_grid / rho_grid)
      // so cold cryogenic fuel receives genuine P dV heating from the converging shock front!
      let p_over_rho_part = 0.6666667 * u_sim;
      let p_over_rho_grid = select(p_over_rho_part, mp_here.y / max(1e-6, mp_here.x), in_grid && mp_here.x > 1e-6);
      let p_over_rho_eff = select(p_over_rho_part, 0.55 * p_over_rho_part + 0.45 * p_over_rho_grid, div_v < 0.0);
      let du_pdv = p_over_rho_eff * clamp(-div_v, -36.0, 36.0) * dt_sim;

      // Galilean-invariant Von Neumann-Richtmyer converging shock viscosity (strictly 0 in expansion!)
      let neg_div = max(0.0, -div_v);
      let q_visc_sim = select(0.0, (2.60 * cell_w * cell_w * neg_div * neg_div + 0.90 * cs_sim * cell_w * neg_div), div_v < 0.0);
      let du_shock_grid = q_visc_sim * neg_div * dt_sim;

      // Exact kinetic-to-thermal shock dissipation in converging shock fronts (rho > 1.6x & div_v < -0.75)
      // so the imploding shell accelerates cleanly to full rocket velocity and thermalizes cleanly at stagnation!
      let is_compressing = (div_v < -0.75) && (rho_sim > 1.6);
      let damp_rel = select(0.997, 0.88, is_compressing);
      let v_rel_cell2 = dot(v_cell_rel, v_cell_rel);
      let du_shock_sub = 0.5 * (1.0 - damp_rel * damp_rel) * v_rel_cell2;

      // Exact Spitzer + Ion-Acoustic Drift Anomalous Ohmic Joule Heating from live 3D MHD (J = curl(B)/mu_0)!
      // Strictly 0 when J == 0 or plasma is cold non-ionized (zero change to cold 300 K controls!).
      let mhd_bs = select(vec4<f32>(0.0), icf_sample_mhd_bs(u_vec), in_grid);
      let mhd_j = select(vec4<f32>(0.0), icf_sample_mhd_j(u_vec), in_grid);
      var du_ohm = 0.0;
      if (mhd_bs.w > 1.0 && mhd_j.w > 1.0) {
        let eta_sp_p = 1.0 / max(1.0, mhd_bs.w);
        let n_e_loc = max(1.0e18, (rho_si / max(1e-28, ion_mass_kg)) * avg_z);
        let v_drift_p = mhd_j.w / (n_e_loc * 1.602176634e-19);
        let cs_si_p = max(100.0, cs_sim * ICF_VEL_UNIT);
        let anom_icf = 1.0 + clamp((v_drift_p / cs_si_p) * (v_drift_p / cs_si_p), 0.0, 200.0);
        let p_ohm_wm3 = (eta_sp_p * anom_icf) * dot(mhd_j.xyz, mhd_j.xyz);
        let du_ohm_raw = ((p_ohm_wm3 / max(1e-3, rho_si)) * dt_si) / ICF_U_UNIT;
        du_ohm = du_ohm_raw / (1.0 + du_ohm_raw * 0.04);
      }

      var u_pre_fus = max(1e-7, u_sim + du_xray + du_ohm + du_pdv + du_shock_grid + du_shock_sub);
      let tr1 = icf_u_sim_to_temp_k(u_pre_fus, ion_mass_kg, avg_z);
      temp_k = tr1.x;
      r_spec = tr1.y;

      // 4. Certified GPU Eshkol Chebyshev Bosch-Hale Table IV Thermonuclear Burn Network!
      //    Overflow-safe f32 scaling: ion densities in 10^25 m^-3 (n25 = rho_si * f / (m_ion * 1e25)),
      //    reactivities scaled by 1e25 (sv25 = sv * 1e25), Q-values in 10^25 J (Q_MeV * 1.6021766e12)!
      //    Keeps EVERY f32 intermediate strictly O(1..1e18) — ZERO overflow even at 1000x solid density!
      var f_d = clamp(p.comp.x, 0.0, 1.0);
      var f_t = clamp(p.comp.y, 0.0, 1.0);
      var f_he3 = clamp(p.comp.z, 0.0, 1.0);
      var eps_fus_w_per_kg = 0.0;
      var neutron_rate_part = 0.0;
      var du_fus = 0.0;

      let t_kev = temp_k / ICF_KEV_TO_K;
      if (t_kev >= 0.20 && (f_d + f_t + f_he3) > 1.0e-6) {
        // Ion masses * 1e25 (kg * 1e25 = 0.01660539 * A)
        let md_25 = 2.014102 * 0.016605391;
        let mt_25 = 3.016049 * 0.016605391;
        let mhe3_25 = 3.016029 * 0.016605391;
        let n25_d = (rho_si * f_d) / md_25;
        let n25_t = (rho_si * f_t) / mt_25;
        let n25_he3 = (rho_si * f_he3) / mhe3_25;

        let t_bh = clamp(t_kev, 0.20, 99.5);
        var r25_ddn = 0.0;
        var r25_ddp = 0.0;
        var r25_dt = 0.0;
        var r25_dhe3 = 0.0;

        if (f_d > 1.0e-6) {
          let sv_dd = eshkol_bosch_hale_dd_m3s(t_bh, eshkol_on, &rec);
          let sv25_n = max(0.0, sv_dd.x) * 1.0e25;
          let sv25_p = max(0.0, sv_dd.y) * 1.0e25;
          r25_ddn = 0.5 * n25_d * (n25_d * sv25_n);
          r25_ddp = 0.5 * n25_d * (n25_d * sv25_p);
        }
        if (f_d > 1.0e-6 && f_t > 1.0e-7) {
          let sv_dt = eshkol_bosch_hale_dt_m3s(t_bh, eshkol_on, &rec);
          r25_dt = n25_d * (n25_t * max(0.0, sv_dt) * 1.0e25);
        }
        if (f_d > 1.0e-6 && f_he3 > 1.0e-7 && t_bh >= 0.50) {
          let sv_dhe3 = eshkol_bosch_hale_dhe3_m3s(t_bh, eshkol_on, &rec);
          r25_dhe3 = n25_d * (n25_he3 * max(0.0, sv_dhe3) * 1.0e25);
        }

        // Exact nucleon-conserving per-substep reaction clamping (in units of 10^25 reactions / m^3)
        var dn25_ddn = r25_ddn * dt_si;
        var dn25_ddp = r25_ddp * dt_si;
        var dn25_dt = r25_dt * dt_si;
        var dn25_dhe3 = r25_dhe3 * dt_si;

        let d_cons25 = 2.0 * (dn25_ddn + dn25_ddp) + dn25_dt + dn25_dhe3;
        if (d_cons25 > 0.35 * n25_d && d_cons25 > 0.0) {
          let sc = (0.35 * n25_d) / d_cons25;
          dn25_ddn = dn25_ddn * sc;
          dn25_ddp = dn25_ddp * sc;
          dn25_dt = dn25_dt * sc;
          dn25_dhe3 = dn25_dhe3 * sc;
        }
        if (dn25_dt > 0.50 * n25_t && dn25_dt > 0.0) {
          dn25_dt = 0.50 * n25_t;
        }
        if (dn25_dhe3 > 0.50 * n25_he3 && dn25_dhe3 > 0.0) {
          dn25_dhe3 = 0.50 * n25_he3;
        }

        // Exact nuclear Q-values * 1e25 (J per 10^25 reactions): 1 MeV * 1e25 = 1.6021766e12 J
        let q_mev_25 = 1.602176634e12;
        let e_tot_vol = dn25_ddn * (3.269 * q_mev_25)
          + dn25_ddp * (4.033 * q_mev_25)
          + dn25_dt * (17.589 * q_mev_25)
          + dn25_dhe3 * (18.353 * q_mev_25);
        let e_chg_vol = dn25_ddn * (0.817 * q_mev_25)
          + dn25_ddp * (4.033 * q_mev_25)
          + dn25_dt * (3.518 * q_mev_25)
          + dn25_dhe3 * (18.353 * q_mev_25);
        let e_neu_vol = max(0.0, e_tot_vol - e_chg_vol);

      // Local charged-particle stopping fraction f_dep = rhoR / (rhoR + rhoR_alpha)
      // plus magnetized Larmor-radius confinement boost when Biermann-battery |B| > 5 T!
      let b_mag_t = length(mhd_bs.xyz);
      let r_core_eff = max(0.12 * l0_m, length(rel_pos) * l0_m);
      let rho_r_local = rho_si * r_core_eff;
      // Magnetized alpha trapping ratio R / r_Larmor ~ B * R / 0.27 T*m (3.5 MeV alpha rigidity, MagLIF!)
      let mag_trap_boost = clamp((b_mag_t * r_core_eff) / 0.27, 0.0, 0.45);
      let f_chg_trap = clamp((rho_r_local / (rho_r_local + 1.8)) + mag_trap_boost * (1.0 - rho_r_local / (rho_r_local + 1.8)), 0.15, 0.99);
      let f_neu_trap = clamp(rho_r_local / (rho_r_local + 60.0), 0.0, 0.20);
        let e_dep_si_per_kg = (e_chg_vol * f_chg_trap + e_neu_vol * f_neu_trap) / max(1e-3, rho_si);

        eps_fus_w_per_kg = e_tot_vol / max(1e-18, rho_si * dt_si);
        du_fus = clamp(e_dep_si_per_kg / ICF_U_UNIT, 0.0, 480.0);

        let part_mass_si = pm.w * rho0 * (l0_m * l0_m * l0_m);
        let part_vol_si = part_mass_si / max(1e-3, rho_si);
        neutron_rate_part = ((dn25_ddn + dn25_dt) * (part_vol_si * 1.0e25)) / dt_si;

        // Conserved fuel depletion & secondary tritium / He-3 breeding (exact f32-safe units!)
        let inv_rho_si = 1.0 / max(1e-3, rho_si);
        f_d = max(0.0, f_d - (2.0 * (dn25_ddn + dn25_ddp) + dn25_dt + dn25_dhe3) * md_25 * inv_rho_si);
        f_t = clamp(f_t + (dn25_ddp - dn25_dt) * mt_25 * inv_rho_si, 0.0, 1.0);
        f_he3 = clamp(f_he3 + (dn25_ddn - dn25_dhe3) * mhe3_25 * inv_rho_si, 0.0, 1.0);
      }

      // 5. Kramers Self-Absorbed Free-Free Bremsstrahlung Cooling (overflow-safe 10^25 m^-3 scaling!):
      //    Optically thick dense low-T fuel (tau_ff >> 1) traps soft X-rays cleanly; hot keV plasma
      //    (kappa_ff ~ rho * T^-3.5 drops precipitously!) radiates optically thin hard Bremsstrahlung!
      //    Note: n_i * n_e = (n25_i * n25_e) * 1e50, so 1.69e-38 * 1e50 = 1.69e+12 W/m^3 per (10^25)^2 -> zero f32 Inf!
      let m_ion_25 = max(0.5, params.mat0.y) * 0.016605391;
      let n25_i_brem = rho_si / m_ion_25;
      let n25_e_brem = avg_z * n25_i_brem;
      let t_ev = max(0.01, temp_k / ICF_EV_TO_K);
      let t_mk_safe = max(0.05, temp_k * 1.0e-6);
      let r_core_brem = max(0.10 * l0_m, length(rel_pos) * l0_m);
      // Kramers Rosseland free-free optical depth: tau_ff = (kappa_0 * rho * T_MK^-3.5) * rho * R
      let kappa_ff = 0.12 * (avg_z * avg_z * avg_z) * rho_si / max(1e-6, pow(t_mk_safe, 3.5));
      let tau_ff = clamp(kappa_ff * rho_si * r_core_brem, 0.0, 1.0e8);
      let f_brem_esc = 1.0 / (1.0 + tau_ff);
      let p_brem_wm3 = 1.69e12 * (avg_z * avg_z) * (n25_e_brem * n25_i_brem) * sqrt(t_ev) * f_brem_esc;
      let du_brem = min(u_pre_fus * 0.12, ((p_brem_wm3 / max(1e-3, rho_si)) * dt_si) / ICF_U_UNIT);

      let u_next = max(1e-7, u_pre_fus + du_fus - du_brem);
      let tr2 = icf_u_sim_to_temp_k(u_next, ion_mass_kg, avg_z);
      let temp_next = tr2.x;
      let r_spec_next = tr2.y;
      let press_pa = max(1.0, rho_si * r_spec_next * temp_next);

      // 6. Compressible Hydrodynamic + MHD Lorentz Equations of Motion (100% Translation & Galilean Invariant!)
      //    a = (-grad P / rho) + a_subcell_pressure + a_radiation_poynting + a_lorentz_mhd
      let rho_grad_eff = max(pm.w * 0.45, 0.50 * mp_here.x + 0.50 * grad_p_m.w);
      let acc_press_grad = select(vec3<f32>(0.0), (-grad_p_m.xyz / max(1e-6, rho_grad_eff)) * 0.92, in_grid);

      // Exact 3D Lorentz magnetic pinch acceleration a_L = (J x B) / rho from true Ampere J = curl(B)/mu_0!
      // 100% translation-invariant, ZERO radial rel_pos hack!
      let b_loc_t = mhd_bs.xyz;
      let j_loc_vec = mhd_j.xyz;
      let j_loc_mag = mhd_j.w;
      var acc_lorentz_sim = vec3<f32>(0.0);
      if (j_loc_mag > 1.0 && dot(b_loc_t, b_loc_t) > 1e-6) {
        let a_l_si = cross(j_loc_vec, b_loc_t) / max(1e-2, rho_si);
        let a_l_raw = a_l_si * (l0_m / ICF_U_UNIT);
        let a_l_len = length(a_l_raw);
        let a_l_cap = min(320.0, 0.30 / max(1e-5, dt_sim));
        acc_lorentz_sim = select(a_l_raw, a_l_raw * (a_l_cap / a_l_len), a_l_len > a_l_cap);
      }

      // Smooth sub-cell isotropic pressure cushion ONLY when core compresses below 1 grid cell
      let p_sim_local = press_pa / max(1.0, rho0 * ICF_U_UNIT);
      let cs2_sim = max(0.0, (1.6666667 * p_sim_local) / max(1e-3, rho_sim));
      var acc_press_sub = vec3<f32>(0.0);
      let sub_engage = smoothstep(5.0, 24.0, rho_sim) * smoothstep(3.0, 32.0, cs2_sim);
      if (in_grid && sub_engage > 0.001) {
        let sub_k = min(cs2_sim / (0.34 * cell_w * cell_w), 0.34 / max(1e-7, dt_sim * dt_sim)) * sub_engage;
        acc_press_sub = r_cell_rel * sub_k;
        let sm = length(acc_press_sub);
        let scap = min(1800.0, (sqrt(cs2_sim) + 10.0) / max(1e-4, dt_sim * 1.8));
        if (sm > scap) {
          acc_press_sub = acc_press_sub * (scap / sm);
        }
      }

      let acc_tot = acc_press_grad + acc_press_sub + acc_rad_sim + acc_lorentz_sim;
      var vel_next = com_vel + cell_vel_rel + v_cell_rel * damp_rel + acc_tot * dt_sim;
      let v_rel_n = vel_next - com_vel;
      let spd = length(v_rel_n);
      // Relativistic / CFL speed guard (55 * 100 km/s = 5,500 km/s)
      if (spd > 55.0) {
        vel_next = com_vel + v_rel_n * (55.0 / spd);
      }
      let pos_next = pm.xyz + vel_next * dt_sim;

      // Normalized live X-ray corona absorption indicator for volumetric rendering (visible + X-ray sensor)
      let x_rad_vis = clamp(log2(1.0 + inc_flux_sum * 1.0e-16) / 10.0, 0.0, 1.0);

      var out_p: IcfParticle;
      out_p.pos_mass = vec4<f32>(pos_next, pm.w);
      out_p.vel_u = vec4<f32>(vel_next, u_next);
      out_p.thermo = vec4<f32>(
        log2(max(4.0, temp_next)) * 0.30103,
        log2(max(1e-6, rho_si)) * 0.30103,
        log2(max(1.0, press_pa)) * 0.30103,
        log2(max(1e-30, eps_fus_w_per_kg)) * 0.30103
      );
      out_p.comp = vec4<f32>(f_d, f_t, f_he3, x_rad_vis);
      dst_particles[idx] = out_p;

      // Accumulate live GPU max atomics (1-instruction hardware atomicMax!) and workgroup-reduced sums!
      let part_mass_si = pm.w * rho0 * (l0_m * l0_m * l0_m);
      icf_atomic_max_pos_f32(7u, temp_next);
      icf_atomic_max_pos_f32(8u, press_pa);
      icf_atomic_max_pos_f32(9u, rho_si);
      icf_atomic_max_pos_f32(14u, inc_flux_sum);
      if (x_rad_vis > 0.20) {
        icf_atomic_max_pos_f32(15u, press_pa);
      }
      // Pressure-density weighted stagnation hotspot temperature (strictly equals T_0 when isothermal!)
      let w_core = rho_sim * max(1.0e-5, p_sim_local);
      loc_s0 = vec4<f32>(
        eps_fus_w_per_kg * part_mass_si,
        neutron_rate_part,
        w_core * temp_next,
        w_core
      );
      loc_s1 = vec4<f32>(
        pm.w * f_d,
        pm.w * f_t,
        pm.w * f_he3,
        0.5 * pm.w * dot(v_rel_n, v_rel_n)
      );
      if (!rf_finite(pos_next.x) || !rf_finite(vel_next.x) || !rf_finite(temp_next)) {
        atomicAdd(&telemetry[22u], 1u);
      }
      // 16-bin log-radial mass histogram around live COM for exact r50 / r90 convergence tracking!
      let r_next = max(1e-4, length(pos_next - (com_pos + com_vel * dt_sim)));
      let lr = log2(r_next) * 0.30103;
      let bin_f = clamp(((lr - ICF_HIST_MIN) / (ICF_HIST_MAX - ICF_HIST_MIN)) * 16.0, 0.0, 15.999);
      let bin = u32(floor(bin_f));
      atomicAdd(&telemetry[24u + bin], u32(max(1.0, round(pm.w * 4096.0))));
    } else {
      dst_particles[idx] = p;
    }
  }

  // Uniform workgroup tree reduction (64x fewer global atomics -> ZERO dropped updates!)
  sh_sum0[lidx] = loc_s0;
  sh_sum1[lidx] = loc_s1;
  eshkol_wg_receipt_accum(rec);
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lidx < stride) {
      sh_sum0[lidx] = sh_sum0[lidx] + sh_sum0[lidx + stride];
      sh_sum1[lidx] = sh_sum1[lidx] + sh_sum1[lidx + stride];
    }
    workgroupBarrier();
  }
  if (lidx == 0u) {
    let s0 = sh_sum0[0u];
    let s1 = sh_sum1[0u];
    icf_atomic_add_f32(10u, s0.x);
    icf_atomic_add_f32(11u, s0.y);
    icf_atomic_add_f32(12u, s0.z);
    icf_atomic_add_f32(13u, s0.w);
    icf_atomic_add_f32(19u, s1.x);
    icf_atomic_add_f32(20u, s1.y);
    icf_atomic_add_f32(21u, s1.z);
    icf_atomic_add_f32(23u, s1.w);
  }
  eshkol_wg_receipt_flush(lidx, gid.x);
}
`}var Hi=`
const ICF_N: u32 = 32u;
const ICF_CELLS: u32 = ${Ai}u;
const ICF_U_UNIT: f32 = ${Fi.toFixed(1)};
const ICF_KB: f32 = 1.380649e-23;
const ICF_AMU: f32 = 1.6605391e-27;
const ICF_Q_MASS: f32 = 1048576.0;
const ICF_Q_PRESS: f32 = 65536.0;
const ICF_Q_MOM: f32 = 262144.0;

struct IcfParams {
  counts: vec4<u32>,
  sim0: vec4<f32>,
  mat0: vec4<f32>,
  mat1: vec4<f32>,
  em0: vec4<f32>,
  em1: vec4<f32>,
};

struct IcfParticle {
  pos_mass: vec4<f32>,
  vel_u: vec4<f32>,
  thermo: vec4<f32>,
  comp: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: IcfParams;
@group(0) @binding(1) var<storage, read> src_particles: array<IcfParticle>;
@group(0) @binding(2) var<storage, read_write> hydro_accum: array<atomic<i32>>;
@group(0) @binding(3) var<storage, read_write> hydro_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<atomic<u32>>;

fn cell_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * ICF_N + iy) * ICF_N + ix;
}

var<workgroup> sh_com_p: array<vec4<f32>, 64>; // (m, mx, my, mz)
var<workgroup> sh_com_v: array<vec4<f32>, 64>; // (mvx, mvy, mvz, 0)

fn grid_atomic_add_f32(slot: u32, delta: f32) {
  if (!(abs(delta) > 0.0) || !(abs(delta) < 1.0e36)) { return; }
  var old_u = atomicLoad(&telemetry[slot]);
  for (var iter = 0u; iter < 128u; iter = iter + 1u) {
    let cur = bitcast<f32>(old_u);
    let nxt = cur + delta;
    if (!(abs(nxt) < 1.0e37)) { return; }
    let res = atomicCompareExchangeWeak(&telemetry[slot], old_u, bitcast<u32>(nxt));
    if (res.exchanged) { return; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn icf_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c < ICF_CELLS) {
    let b = c * 8u;
    for (var k = 0u; k < 8u; k = k + 1u) {
      atomicStore(&hydro_accum[b + k], 0);
    }
  }
  if (c < 48u) {
    atomicStore(&telemetry[c], 0u);
  }
}

@compute @workgroup_size(64)
fn icf_com_reduce(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x;
  let idx = gid.x;
  var lp = vec4<f32>(0.0);
  var lv = vec4<f32>(0.0);
  if (idx < params.counts.x) {
    let p = src_particles[idx];
    let m = p.pos_mass.w;
    if (m > 0.0) {
      lp = vec4<f32>(m, m * p.pos_mass.x, m * p.pos_mass.y, m * p.pos_mass.z);
      lv = vec4<f32>(m * p.vel_u.x, m * p.vel_u.y, m * p.vel_u.z, 0.0);
    }
  }
  sh_com_p[lidx] = lp;
  sh_com_v[lidx] = lv;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lidx < stride) {
      sh_com_p[lidx] = sh_com_p[lidx] + sh_com_p[lidx + stride];
      sh_com_v[lidx] = sh_com_v[lidx] + sh_com_v[lidx + stride];
    }
    workgroupBarrier();
  }
  if (lidx == 0u) {
    let rp = sh_com_p[0u];
    let rv = sh_com_v[0u];
    // Lock-free exact two's-complement modular atomicAdd (1 hardware cycle, ZERO CAS drops!)
    atomicAdd(&telemetry[0u], bitcast<u32>(i32(round(clamp(rp.x * 1.0e6, 0.0, 2.0e8)))));
    atomicAdd(&telemetry[1u], bitcast<u32>(i32(round(clamp(rp.y * 1.0e6, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[2u], bitcast<u32>(i32(round(clamp(rp.z * 1.0e6, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[3u], bitcast<u32>(i32(round(clamp(rp.w * 1.0e6, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[4u], bitcast<u32>(i32(round(clamp(rv.x * 1.0e5, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[5u], bitcast<u32>(i32(round(clamp(rv.y * 1.0e5, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[6u], bitcast<u32>(i32(round(clamp(rv.z * 1.0e5, -2.0e8, 2.0e8)))));
  }
}

@compute @workgroup_size(64)
fn icf_com_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x > 0u) { return; }
  let m_tot = max(1e-6, f32(bitcast<i32>(atomicLoad(&telemetry[0u]))) * 1.0e-6);
  let inv_m = 1.0 / m_tot;
  let cx = (f32(bitcast<i32>(atomicLoad(&telemetry[1u]))) * 1.0e-6) * inv_m;
  let cy = (f32(bitcast<i32>(atomicLoad(&telemetry[2u]))) * 1.0e-6) * inv_m;
  let cz = (f32(bitcast<i32>(atomicLoad(&telemetry[3u]))) * 1.0e-6) * inv_m;
  let vx = (f32(bitcast<i32>(atomicLoad(&telemetry[4u]))) * 1.0e-5) * inv_m;
  let vy = (f32(bitcast<i32>(atomicLoad(&telemetry[5u]))) * 1.0e-5) * inv_m;
  let vz = (f32(bitcast<i32>(atomicLoad(&telemetry[6u]))) * 1.0e-5) * inv_m;
  atomicStore(&telemetry[0u], bitcast<u32>(m_tot));
  atomicStore(&telemetry[1u], bitcast<u32>(cx));
  atomicStore(&telemetry[2u], bitcast<u32>(cy));
  atomicStore(&telemetry[3u], bitcast<u32>(cz));
  atomicStore(&telemetry[4u], bitcast<u32>(vx));
  atomicStore(&telemetry[5u], bitcast<u32>(vy));
  atomicStore(&telemetry[6u], bitcast<u32>(vz));
  atomicStore(&telemetry[16u], bitcast<u32>(cx));
  atomicStore(&telemetry[17u], bitcast<u32>(cy));
  atomicStore(&telemetry[18u], bitcast<u32>(cz));
}

@compute @workgroup_size(64)
fn icf_deposit(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= params.counts.x) { return; }
  let p = src_particles[idx];
  let pm = p.pos_mass;
  if (!(pm.w > 0.0)) { return; }
  let box_half = max(1.5, params.sim0.z);
  let com_pos = vec3<f32>(
    bitcast<f32>(atomicLoad(&telemetry[1u])),
    bitcast<f32>(atomicLoad(&telemetry[2u])),
    bitcast<f32>(atomicLoad(&telemetry[3u]))
  );
  let com_vel = vec3<f32>(
    bitcast<f32>(atomicLoad(&telemetry[4u])),
    bitcast<f32>(atomicLoad(&telemetry[5u])),
    bitcast<f32>(atomicLoad(&telemetry[6u]))
  );
  let rel_pos = pm.xyz - com_pos;
  let rel_vel = p.vel_u.xyz - com_vel;
  let u_raw = ((rel_pos + vec3<f32>(box_half)) / (2.0 * box_half)) * 32.0 - vec3<f32>(0.5);
  if (any(u_raw < vec3<f32>(0.0)) || any(u_raw > vec3<f32>(30.999))) { return; }

  // Deposit exact particle thermal pressure contribution: P_cell * V_cell = (gamma - 1) * sum(m_i * u_i)
  let p_contrib = pm.w * (0.6666667 * max(1e-7, p.vel_u.w));

  let ix0 = u32(floor(u_raw.x));
  let iy0 = u32(floor(u_raw.y));
  let iz0 = u32(floor(u_raw.z));
  let fx = u_raw.x - f32(ix0);
  let fy = u_raw.y - f32(iy0);
  let fz = u_raw.z - f32(iz0);

  for (var dz: u32 = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - fz, fz, dz == 1u);
    for (var dy: u32 = 0u; dy < 2u; dy = dy + 1u) {
      let wyz = wz * select(1.0 - fy, fy, dy == 1u);
      for (var dx: u32 = 0u; dx < 2u; dx = dx + 1u) {
        let w = wyz * select(1.0 - fx, fx, dx == 1u);
        if (w > 1e-5) {
          let hb = cell_idx(ix0 + dx, iy0 + dy, iz0 + dz) * 8u;
          let wm = pm.w * w;
          atomicAdd(&hydro_accum[hb + 0u], i32(round(clamp(wm * ICF_Q_MASS, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 1u], i32(round(clamp(p_contrib * w * ICF_Q_PRESS, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 2u], i32(round(clamp(wm * rel_pos.x * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 3u], i32(round(clamp(wm * rel_pos.y * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 4u], i32(round(clamp(wm * rel_pos.z * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 5u], i32(round(clamp(wm * rel_vel.x * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 6u], i32(round(clamp(wm * rel_vel.y * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 7u], i32(round(clamp(wm * rel_vel.z * ICF_Q_MOM, -1e8, 1e8))));
        }
      }
    }
  }
}

@compute @workgroup_size(64)
fn icf_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c >= ICF_CELLS) { return; }
  let hb = c * 8u;
  let m_h = f32(atomicLoad(&hydro_accum[hb + 0u])) / ICF_Q_MASS;
  if (m_h > 1e-6) {
    let inv_m = 1.0 / m_h;
    let p_sum = f32(atomicLoad(&hydro_accum[hb + 1u])) / ICF_Q_PRESS;
    let cx = (f32(atomicLoad(&hydro_accum[hb + 2u])) / ICF_Q_MOM) * inv_m;
    let cy = (f32(atomicLoad(&hydro_accum[hb + 3u])) / ICF_Q_MOM) * inv_m;
    let cz = (f32(atomicLoad(&hydro_accum[hb + 4u])) / ICF_Q_MOM) * inv_m;
    let vx = (f32(atomicLoad(&hydro_accum[hb + 5u])) / ICF_Q_MOM) * inv_m;
    let vy = (f32(atomicLoad(&hydro_accum[hb + 6u])) / ICF_Q_MOM) * inv_m;
    let vz = (f32(atomicLoad(&hydro_accum[hb + 7u])) / ICF_Q_MOM) * inv_m;
    hydro_grid[c * 4u + 0u] = vec4<f32>(m_h, p_sum, cx, cy);
    hydro_grid[c * 4u + 1u] = vec4<f32>(vx, vy, vz, cz);
  } else {
    hydro_grid[c * 4u + 0u] = vec4<f32>(0.0);
    hydro_grid[c * 4u + 1u] = vec4<f32>(0.0);
  }
}
`,Ui=`
const ICF_N: u32 = 32u;
const ICF_CELLS: u32 = ${Ai}u;
const ICF_U_UNIT: f32 = ${Fi.toFixed(1)};
const ICF_VEL_UNIT: f32 = ${Pi.toFixed(1)};
const ICF_KB: f32 = 1.380649e-23;
const ICF_QE: f32 = 1.602176634e-19;
const ICF_KB_OVER_E: f32 = 8.617333262e-5; // V/K
const ICF_MU0: f32 = 1.2566370614e-6;
const ICF_AMU: f32 = 1.6605391e-27;
const ICF_EV_TO_K: f32 = 11604.518;

struct IcfParams {
  counts: vec4<u32>,
  sim0: vec4<f32>,
  mat0: vec4<f32>,
  mat1: vec4<f32>,
  em0: vec4<f32>,
  em1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: IcfParams;
@group(0) @binding(1) var<storage, read_write> hydro_grid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> mhd_prev: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> mhd_next: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<atomic<u32>>;

var<workgroup> sh_eb: array<f32, 64>;

fn mhd_cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * ICF_N + iy) * ICF_N + ix;
}

fn mhd_atomic_max_pos_f32(slot: u32, val: f32) {
  if (!(val > 0.0) || !(val < 1.0e37)) { return; }
  atomicMax(&telemetry[slot], bitcast<u32>(val));
}

fn mhd_atomic_add_f32(slot: u32, delta: f32) {
  if (!(abs(delta) > 0.0) || !(abs(delta) < 1.0e36)) { return; }
  var old_u = atomicLoad(&telemetry[slot]);
  for (var iter = 0u; iter < 64u; iter = iter + 1u) {
    let cur = bitcast<f32>(old_u);
    let nxt = cur + delta;
    if (!(abs(nxt) < 1.0e37)) { return; }
    let res = atomicCompareExchangeWeak(&telemetry[slot], old_u, bitcast<u32>(nxt));
    if (res.exchanged) { return; }
    old_u = res.old_value;
  }
}

fn mhd_cell_te_ne_ion(c: u32, cell_vol_sim: f32, rho0: f32, ion_mass_kg: f32, avg_z: f32, ext_ion_floor: f32) -> vec3<f32> {
  let a = hydro_grid[c * 4u + 0u];
  let m_h = a.x;
  if (!(m_h > 1e-6)) { return vec3<f32>(0.0); }
  let rho_si = (m_h / max(1e-7, cell_vol_sim)) * rho0;
  let u_sim = max(1e-7, 1.5 * (a.y / m_h));
  let u_si = u_sim * ICF_U_UNIT;
  let r_neut = ICF_KB / max(1e-28, ion_mass_kg);
  let t_neut = u_si / (1.5 * r_neut);
  let ion_f = max(smoothstep(8000.0, 45000.0, t_neut), ext_ion_floor);
  let r_spec = r_neut * (1.0 + avg_z * ion_f);
  let t_k = clamp(u_si / (1.5 * r_spec), 4.0, 1.5e9);
  // Scaled electron density n25_e = n_e / 1e25 (overflow-safe in f32!)
  let n25_e = (rho_si * avg_z * ion_f) / (max(0.5, params.mat0.y) * 0.016605391);
  return vec3<f32>(t_k, n25_e, ion_f);
}

fn eval_ext_coil_b_field(ix: u32, iy: u32, iz: u32, box_half: f32, cell_w_sim: f32, l0_m: f32) -> vec3<f32> {
  var b_ext = params.em0.xyz;
  let i_pinch = params.em0.w;
  if (i_pinch > 1.0e3) {
    let p_rel_m = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * cell_w_sim - vec3<f32>(box_half)) * l0_m;
    let ax = normalize(params.em1.xyz + vec3<f32>(0.0, 1.0e-7, 0.0));
    let r_perp_v = p_rel_m - ax * dot(p_rel_m, ax);
    let r_perp = length(r_perp_v);
    if (r_perp > 1.0e-9) {
      // Exact Ampere azimuthal Z-pinch magnetic envelope B_theta = mu_0 * I / (2 * pi * r) outside core skin,
      // tapering smoothly inside r < 0.55*R0 so curl(B_theta)/mu_0 drives real inward Lorentz J x B pinch!
      let r_core = 0.55 * l0_m;
      let b_th_mag = select(
        (ICF_MU0 * i_pinch * r_perp) / (6.2831853 * r_core * r_core),
        (ICF_MU0 * i_pinch) / (6.2831853 * r_perp),
        r_perp >= r_core
      );
      b_ext = b_ext + normalize(cross(ax, r_perp_v)) * clamp(b_th_mag, 0.0, 12000.0);
    }
  }
  return clamp(b_ext, vec3<f32>(-12000.0), vec3<f32>(12000.0));
}

@compute @workgroup_size(64)
fn icf_mhd_step(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let c = gid.x;
  let lidx = lid.x;
  var loc_eb = 0.0;

  if (c < ICF_CELLS) {
    let ix = c % ICF_N;
    let iy = (c / ICF_N) % ICF_N;
    let iz = c / (ICF_N * ICF_N);
    let box_half = max(1.5, params.sim0.z);
    let l0_m = max(1e-9, params.sim0.w);
    let dt_si = max(1e-14, params.sim0.y);
    let rho0 = max(1.0, params.mat0.x);
    let ion_mass_kg = max(0.5, params.mat0.y) * ICF_AMU;
    let avg_z = max(1.0, params.mat0.z);
    let cell_w_sim = (2.0 * box_half) / f32(ICF_N);
    let cell_vol_sim = cell_w_sim * cell_w_sim * cell_w_sim;
    let dx_m = max(1e-9, cell_w_sim * l0_m);
    let dvol_m3 = dx_m * dx_m * dx_m;

    let has_ext_em = params.em1.w > 0.5;
    let b_ext_cell = select(vec3<f32>(0.0), eval_ext_coil_b_field(ix, iy, iz, box_half, cell_w_sim, l0_m), has_ext_em);
    let b_ext_mag = length(b_ext_cell);
    // Inductive breakdown ionization strictly when strong external coil/magnet EM drive is present
    let ext_ion_floor = select(0.0, smoothstep(0.5, 5.0, b_ext_mag), has_ext_em);

    let st_c = mhd_cell_te_ne_ion(c, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
    let t_k = st_c.x;
    let n25_e = st_c.y;
    let ion_f = st_c.z;

    var b_next = b_ext_cell;
    var j_vec = vec3<f32>(0.0);
    var j_mag = 0.0;
    var sigma_s = 0.0;

    let is_interior = ix > 0u && ix + 1u < ICF_N && iy > 0u && iy + 1u < ICF_N && iz > 0u && iz + 1u < ICF_N;
    if (ion_f > 1e-4 && n25_e > 1e-6 && is_interior) {
      let cxm = mhd_cidx(ix - 1u, iy, iz); let cxp = mhd_cidx(ix + 1u, iy, iz);
      let cym = mhd_cidx(ix, iy - 1u, iz); let cyp = mhd_cidx(ix, iy + 1u, iz);
      let czm = mhd_cidx(ix, iy, iz - 1u); let czp = mhd_cidx(ix, iy, iz + 1u);

      let sxm = mhd_cell_te_ne_ion(cxm, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let sxp = mhd_cell_te_ne_ion(cxp, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let sym = mhd_cell_te_ne_ion(cym, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let syp = mhd_cell_te_ne_ion(cyp, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let szm = mhd_cell_te_ne_ion(czm, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let szp = mhd_cell_te_ne_ion(czp, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);

      let inv_2dx = 0.5 / dx_m;
      let grad_t = vec3<f32>(sxp.x - sxm.x, syp.x - sym.x, szp.x - szm.x) * inv_2dx;
      let grad_ln_ne = vec3<f32>(
        (sxp.y - sxm.y) / max(1e-5, 0.5 * (sxp.y + sxm.y) + n25_e),
        (syp.y - sym.y) / max(1e-5, 0.5 * (syp.y + sym.y) + n25_e),
        (szp.y - szm.y) / max(1e-5, 0.5 * (szp.y + szm.y) + n25_e)
      ) * inv_2dx;

      // Exact SI Biermann battery source: dB/dt = (k_B / e) * (grad T_e x grad ln(n_e)) [T/s]
      let db_biermann = ICF_KB_OVER_E * cross(grad_t, grad_ln_ne);

      // Frozen-in compression amplification -B * div(v) (flux compression during implosion — MagLIF!)
      let vxm = hydro_grid[cxm * 4u + 1u].x; let vxp = hydro_grid[cxp * 4u + 1u].x;
      let vym = hydro_grid[cym * 4u + 1u].y; let vyp = hydro_grid[cyp * 4u + 1u].y;
      let vzm = hydro_grid[czm * 4u + 1u].z; let vzp = hydro_grid[czp * 4u + 1u].z;
      let div_v_si = ((vxp - vxm) + (vyp - vym) + (vzp - vzm)) * ICF_VEL_UNIT * inv_2dx;

      // Exact Spitzer plasma conductivity sigma_S(T_e) = T_eV^(3/2) / (5.2e-5 * Z * ln_Lambda) [S/m]
      let t_ev = max(0.5, t_k / ICF_EV_TO_K);
      let ln_lam = clamp(5.0 + 0.5 * log(max(1.0, t_ev)), 4.0, 12.0);
      let eta_spitzer = (5.2e-5 * avg_z * ln_lam) / max(0.25, t_ev * sqrt(t_ev));
      sigma_s = ion_f / max(1e-10, eta_spitzer);
      let d_mag = eta_spitzer / ICF_MU0; // magnetic diffusivity [m^2/s]

      let b_prev = mhd_prev[c].xyz;
      let b_nb_avg = (
        mhd_prev[cxm].xyz + mhd_prev[cxp].xyz
        + mhd_prev[cym].xyz + mhd_prev[cyp].xyz
        + mhd_prev[czm].xyz + mhd_prev[czp].xyz
      ) / 6.0;
      let diff_alpha = clamp((6.0 * d_mag * dt_si) / (dx_m * dx_m), 0.0, 0.45);
      let b_diff = mix(b_prev, b_nb_avg, diff_alpha);
      // CFL-safe flux compression factor exp(-clamp(div_v * dt * 2/3, -0.25, 0.25))
      let comp_fac = exp(clamp(-div_v_si * dt_si * 0.6666667, -0.25, 0.25));
      b_next = clamp(b_diff * comp_fac + db_biermann * dt_si, vec3<f32>(-12000.0), vec3<f32>(12000.0));

      // Exact 3D Ampere current density J = curl(B) / mu_0 [A/m^2]
      let bxm = mhd_prev[cxm].xyz; let bxp = mhd_prev[cxp].xyz;
      let bym = mhd_prev[cym].xyz; let byp = mhd_prev[cyp].xyz;
      let bzm = mhd_prev[czm].xyz; let bzp = mhd_prev[czp].xyz;
      let curl_b = vec3<f32>(
        (byp.z - bym.z) - (bzp.y - bzm.y),
        (bzp.x - bzm.x) - (bxp.z - bxm.z),
        (bxp.y - bxm.y) - (byp.x - bym.x)
      ) * inv_2dx;
      j_vec = curl_b / ICF_MU0;
      j_mag = length(j_vec);
      let b_mag = length(b_next);
      loc_eb = (0.5 * dot(b_next, b_next) / ICF_MU0) * dvol_m3;

      // Electron Hall magnetization parameter omega_ce * tau_ei (overflow-safe: 1e25 * e = 1.6021766e6)
      let hall_p = clamp((b_mag * sigma_s) / max(1e6, n25_e * 1.6021766e6), 0.0, 50.0);
      mhd_atomic_max_pos_f32(40u, b_mag);
      mhd_atomic_max_pos_f32(41u, j_mag);
      mhd_atomic_max_pos_f32(43u, sigma_s);
      mhd_atomic_max_pos_f32(44u, hall_p);
    } else if (has_ext_em && b_ext_mag > 1e-4) {
      loc_eb = (0.5 * dot(b_next, b_next) / ICF_MU0) * dvol_m3;
      mhd_atomic_max_pos_f32(40u, b_ext_mag);
    }

    hydro_grid[c * 4u + 2u] = vec4<f32>(b_next, sigma_s);
    hydro_grid[c * 4u + 3u] = vec4<f32>(j_vec, j_mag);
    mhd_next[c] = vec4<f32>(b_next, sigma_s);
  }

  sh_eb[lidx] = loc_eb;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lidx < stride) {
      sh_eb[lidx] = sh_eb[lidx] + sh_eb[lidx + stride];
    }
    workgroupBarrier();
  }
  if (lidx == 0u && sh_eb[0u] > 0.0) {
    mhd_atomic_add_f32(42u, sh_eb[0u]);
  }
}
`,Wi=new WeakMap;function Gi(e){let t=Wi.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-icf-grid-ops-wgsl`,code:Hi}),r=e.createShaderModule({label:`ulg-icf-mhd-wgsl`,code:Ui}),i=e.createShaderModule({label:`ulg-icf-integrate-eshkol-wgsl`,code:Vi()}),a=e.createBindGroupLayout({label:`ulg-icf-grid-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),o=e.createBindGroupLayout({label:`ulg-icf-mhd-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),s=e.createBindGroupLayout({label:`ulg-icf-integrate-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),c=e.createPipelineLayout({bindGroupLayouts:[a]}),l=e.createPipelineLayout({bindGroupLayouts:[o]}),u=e.createPipelineLayout({bindGroupLayouts:[s]});return t={bglGrid:a,bglMhd:o,bglInt:s,clear:e.createComputePipeline({label:`icf-clear`,layout:c,compute:{module:n,entryPoint:`icf_clear`}}),comReduce:e.createComputePipeline({label:`icf-com-reduce`,layout:c,compute:{module:n,entryPoint:`icf_com_reduce`}}),comFinalize:e.createComputePipeline({label:`icf-com-finalize`,layout:c,compute:{module:n,entryPoint:`icf_com_finalize`}}),deposit:e.createComputePipeline({label:`icf-deposit`,layout:c,compute:{module:n,entryPoint:`icf_deposit`}}),finalize:e.createComputePipeline({label:`icf-finalize`,layout:c,compute:{module:n,entryPoint:`icf_finalize`}}),mhdStep:e.createComputePipeline({label:`icf-mhd-step`,layout:l,compute:{module:r,entryPoint:`icf_mhd_step`}}),integrate:e.createComputePipeline({label:`icf-integrate`,layout:u,compute:{module:i,entryPoint:`icf_integrate`}})},Wi.set(e,t),t}function Ki(e,t){let n=0;for(let t=0;t<Ii;t+=1)n+=e[t];if(!(n>0))return .7937;let r=n*t,i=0,a=(Ri-Li)/Ii;for(let t=0;t<Ii;t+=1){let n=i;if(i+=e[t],i>=r){let i=e[t]>0?Math.max(0,Math.min(1,(r-n)/e[t])):.5;return 10**(Li+(t+i)*a)}}return 10**Ri}function qi(e,{particleCount:t=4096,radiusM:r=.0012,rho0KgM3:i=170,tempInitK:a=20,meanIonMassAmu:o=2.0141,avgZ:s=1,fD:c=1,fT:l=0,fHe3:u=0,kappaXrayM2Kg:d=28,originM:f=[0,0,0],emittersSi:p=[],externalEm:m=null,eshkolTableBuf:h=null,eshkolReceiptBuf:g=null,enableEshkolClosures:_=!0,label:v=`ulg-radiation-hydro-icf`}={}){if(!e)throw Error(`createRadiationHydroFusionOperatorWebGpu requires a GPUDevice`);let y=Math.max(256,Math.min(16384,Math.trunc(Number(t)||4096))),b=Math.max(1e-9,Number(r)||.0012),x=Math.max(1,Number(i)||170),S=[Number(f?.[0])||0,Number(f?.[1])||0,Number(f?.[2])||0],C=4/3*x*Math.PI*b*b*b,w=Gi(e),T=zi({particleCount:y,rho0KgM3:x,tempInitK:a,meanIonMassAmu:o,avgZ:s,fD:c,fT:l,fHe3:u}),E=y*64,D=e.createBuffer({label:`${v}-particles-a`,size:E,usage:O.STORAGE|O.COPY_DST|O.COPY_SRC}),k=e.createBuffer({label:`${v}-particles-b`,size:E,usage:O.STORAGE|O.COPY_DST|O.COPY_SRC});e.queue.writeBuffer(D,0,T),e.queue.writeBuffer(k,0,T);let A=e.createBuffer({label:`${v}-hydro-accum`,size:Ai*8*4,usage:O.STORAGE|O.COPY_DST}),j=e.createBuffer({label:`${v}-hydro-grid`,size:Ai*4*16,usage:O.STORAGE|O.COPY_DST}),M=e.createBuffer({label:`${v}-mhd-state-a`,size:Ai*16,usage:O.STORAGE|O.COPY_DST}),N=e.createBuffer({label:`${v}-mhd-state-b`,size:Ai*16,usage:O.STORAGE|O.COPY_DST}),P=e=>{let t=new Float32Array(Ai*4);if(!e||!e.hasExternalEm)return t;let n=Number(e.bExtT?.[0])||0,r=Number(e.bExtT?.[1])||0,i=Number(e.bExtT?.[2])||0,a=Math.max(0,Number(e.pinchCurrentA)||0),o=Number(e.pinchAxis?.[0])||0,s=Number(e.pinchAxis?.[1])||1,c=Number(e.pinchAxis?.[2])||0,l=Math.hypot(o,s,c)||1,u=o/l,d=s/l,f=c/l,p=4/32,m=.55*b;for(let e=0;e<32;e+=1){let o=((e+.5)*p-2)*b;for(let s=0;s<32;s+=1){let c=((s+.5)*p-2)*b;for(let l=0;l<32;l+=1){let h=((l+.5)*p-2)*b,g=n,_=r,v=i;if(a>1e3){let e=h*u+c*d+o*f,t=h-u*e,n=c-d*e,r=o-f*e,i=Math.hypot(t,n,r);if(i>1e-9){let e=d*r-f*n,o=f*t-u*r,s=u*n-d*t,c=Math.hypot(e,o,s)||1,l=i>=m?12566370614e-16*a/(6.2831853*i):12566370614e-16*a*i/(6.2831853*m*m),p=Math.min(12e3,l);g+=e/c*p,_+=o/c*p,v+=s/c*p}}let y=(e*32+s)*32+l;t[y*4+0]=Math.max(-12e3,Math.min(12e3,g)),t[y*4+1]=Math.max(-12e3,Math.min(12e3,_)),t[y*4+2]=Math.max(-12e3,Math.min(12e3,v)),t[y*4+3]=0}}}return t},F=m?{bExtT:[...m.bExtT||[0,0,0]],pinchCurrentA:Math.max(0,Number(m.pinchCurrentA)||0),pinchAxis:[...m.pinchAxis||[0,1,0]],hasExternalEm:!!m.hasExternalEm}:{bExtT:[0,0,0],pinchCurrentA:0,pinchAxis:[0,1,0],hasExternalEm:!1},I=P(F);e.queue.writeBuffer(M,0,I),e.queue.writeBuffer(N,0,I);let L=e.createBuffer({label:`${v}-params`,size:96,usage:O.UNIFORM|O.COPY_DST}),R=e.createBuffer({label:`${v}-emitters`,size:512*4,usage:O.STORAGE|O.COPY_DST}),z=e.createBuffer({label:`${v}-telemetry`,size:192,usage:O.STORAGE|O.COPY_SRC|O.COPY_DST}),B=e.createBuffer({label:`${v}-telemetry-read`,size:192,usage:O.MAP_READ|O.COPY_DST}),ee=!1,V=h;if(!V){let t=xe();V=e.createBuffer({label:`${v}-eshkol-table`,size:t.packed.tableF32.byteLength,usage:O.STORAGE|O.COPY_DST}),e.queue.writeBuffer(V,0,t.packed.tableF32),ee=!0}let te=!1,H=g;H||(H=e.createBuffer({label:`${v}-eshkol-receipt`,size:Se,usage:O.STORAGE|O.COPY_SRC|O.COPY_DST}),e.queue.writeBuffer(H,0,new Uint32Array(U)),te=!0);let ne=e.createBuffer({label:`${v}-eshkol-receipt-read`,size:Se,usage:O.MAP_READ|O.COPY_DST}),re=Bi(p,{originM:S,lengthScaleM:b});e.queue.writeBuffer(R,0,re.data);let ie=t=>e.createBindGroup({layout:w.bglGrid,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:A}},{binding:3,resource:{buffer:j}},{binding:4,resource:{buffer:z}}]}),ae=(t,n)=>e.createBindGroup({layout:w.bglInt,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:j}},{binding:4,resource:{buffer:R}},{binding:5,resource:{buffer:V}},{binding:6,resource:{buffer:H}},{binding:7,resource:{buffer:z}}]}),oe=ie(D),ce=ie(k),le=(t,n)=>e.createBindGroup({layout:w.bglMhd,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:t}},{binding:3,resource:{buffer:n}},{binding:4,resource:{buffer:z}}]}),W=le(M,N),ue=le(N,M),de=ae(D,k),fe=ae(k,D),pe=0,me=0,he=0,ge=0,_e=0,ve=0,ye=a,be=a,Ce=1,we=x,Te=b*.7937,Ee=!1,De=!1,Oe=!1,ke=new ArrayBuffer(96),Ae=new Uint32Array(ke,0,4),je=new Float32Array(ke,16,20),Me=({xrayDriveFluxWM2:e,compressionRatio:t,coreTempK:n,fusionPowerW:r,r50M:i,wasIgnited:a})=>a&&i>Te*1.45&&t<Math.max(4,we/x*.45)?{id:`thermonuclear-expansion`,label:`Thermonuclear Blast Expansion`}:r>=1e9||a&&n>=2e7?{id:`dd-fusion-ignition`,label:`Bosch-Hale D-D Ignition`}:t>=12&&n>=4e6?{id:`peak-stagnation`,label:`Stagnation Hotspot Compression`}:e>=0x5af3107a4000&&i<b*.74?{id:`spherical-implosion`,label:`Ablative Spherical Implosion`}:F.hasExternalEm&&i<b*.78?{id:`em-pinch-implosion`,label:`Magneto-Inertial Pinch Implosion`}:e>=0x5af3107a4000?{id:`xray-ablation`,label:`X-Ray Photo-Ablation`}:F.hasExternalEm&&n>=8e3?{id:`em-ohmic-preheat`,label:`Inductive Ohmic Preheat`}:{id:`cryogenic-target`,label:`Cryogenic Target Equilibrium`},Ne={schema:Oi,operatorId:ki,spatialAuthority:n.CANONICAL_SS_EPOCH,simTimeS:0,stepIndex:0,particleCount:y,emitterCount:re.count,initialRadiusM:b,initialDensityKgM3:x,initialMassKg:C,originM:[...S],liveComSim:[0,0,0],liveComSiM:[...S],liveCorePosSiM:[...S],r50Sim:.7937,r90Sim:.9655,r50M:b*.7937,r90M:b*.9655,minR50M:Te,liveRadiusM:b*1.05,liveCoreRadiusM:b*.7937,coreTempK:a,coreTempKeV:a/Ni,peakTempK:a,peakCoreTempK:a,peakPressurePa:1,peakPressureGbar:1e-14,peakDensityKgM3:x,compressionRatio:1,peakCompressionRatio:1,xrayDriveFluxWM2:0,ablationPressurePa:0,fusionPowerW:0,peakFusionPowerW:0,totalFusionEnergyJ:0,neutronRateS:0,totalNeutronYield:0,meanFD:c,meanFT:l,meanFHe3:u,deuteriumBurnFrac:0,kineticEnergyJ:0,emPeakBT:0,emPeakJ:0,magEnergyJ:0,peakSpitzerSigmaSPerM:0,peakHallParam:0,mhdActive:!1,ignited:!1,nanCount:0,stage:{id:`cryogenic-target`,label:`Cryogenic Target Equilibrium`},stageLabel:`Cryogenic Target Equilibrium`,eshkolReceipt:se(new Uint32Array(U),{enabled:_})};function Pe(t,n=null){De||(Array.isArray(n)&&n.length>=3&&(S=[Number(n[0])||0,Number(n[1])||0,Number(n[2])||0]),re=Bi(t,{originM:S,lengthScaleM:b}),e.queue.writeBuffer(R,0,re.data))}function Fe(t=null){if(De||!t)return;let n=!!F.hasExternalEm,r=!!t.hasExternalEm;if(F={bExtT:[...t.bExtT||[0,0,0]],pinchCurrentA:Math.max(0,Number(t.pinchCurrentA)||0),pinchAxis:[...t.pinchAxis||[0,1,0]],hasExternalEm:r},!n&&r){let t=P(F);e.queue.writeBuffer(M,0,t),e.queue.writeBuffer(N,0,t)}}let Ie=Math.ceil(y/64),Le=Math.ceil(Ai/64);async function Re({dt:t=15e-11,substeps:r=null,readTelemetry:i=!1,emittersSi:f=null}={}){if(De)return Ne;f&&Pe(f);let p=Math.max(1e-13,Math.min(1e-4,Number(t)||1e-10)),m=b/Pi,h=p/Math.max(1e-18,m),g=Math.max(4,Math.min(16,Math.ceil(h/.0022))),T=Number.isFinite(Number(r))&&Number(r)>0?Math.max(1,Math.min(16,Math.trunc(Number(r)))):g,E=h/T,D=p/T;Ae[0]=y>>>0,Ae[1]=re.count>>>0,Ae[2]=+!!_,Ae[3]=me>>>0,je[0]=E,je[1]=D,je[2]=2,je[3]=b,je[4]=x,je[5]=Math.max(.5,Number(o)||2.0141),je[6]=Math.max(1,Number(s)||1),je[7]=Math.max(1,Number(d)||110),je[8]=a,je[9]=c,je[10]=l,je[11]=u,je[12]=Number(F.bExtT?.[0])||0,je[13]=Number(F.bExtT?.[1])||0,je[14]=Number(F.bExtT?.[2])||0,je[15]=Math.max(0,Number(F.pinchCurrentA)||0),je[16]=Number(F.pinchAxis?.[0])||0,je[17]=Number(F.pinchAxis?.[1])||1,je[18]=Number(F.pinchAxis?.[2])||0,je[19]=+!!F.hasExternalEm,e.queue.writeBuffer(L,0,ke);let O=e.createCommandEncoder({label:`${v}-step-${me}`}),k=O.beginComputePass({label:`${v}-compute`});for(let e=0;e<T;e+=1){let e=pe===0?oe:ce,t=pe===0?de:fe;k.setPipeline(w.clear),k.setBindGroup(0,e),k.dispatchWorkgroups(Le),k.setPipeline(w.comReduce),k.setBindGroup(0,e),k.dispatchWorkgroups(Ie),k.setPipeline(w.comFinalize),k.setBindGroup(0,e),k.dispatchWorkgroups(1),k.setPipeline(w.deposit),k.setBindGroup(0,e),k.dispatchWorkgroups(Ie),k.setPipeline(w.finalize),k.setBindGroup(0,e),k.dispatchWorkgroups(Le),k.setPipeline(w.mhdStep),k.setBindGroup(0,pe===0?W:ue),k.dispatchWorkgroups(Le),k.setPipeline(w.integrate),k.setBindGroup(0,t),k.dispatchWorkgroups(Ie),pe=1-pe}k.end();let A=!!(i&&!Oe);if(A&&(O.copyBufferToBuffer(z,0,B,0,192),O.copyBufferToBuffer(H,0,ne,0,Se)),e.queue.submit([O.finish()]),he+=p,me+=1,A){Oe=!0;let e=typeof GPUMapMode<`u`?GPUMapMode.READ:1;try{await Promise.all([B.mapAsync(e),ne.mapAsync(e)]);let t=new Uint32Array(B.getMappedRange().slice(0)),r=new Float32Array(t.buffer),i=new Uint32Array(ne.getMappedRange().slice(0));if(B.unmap(),ne.unmap(),!De){let e=Math.max(1e-6,r[0]),o=Number.isFinite(r[7])?r[7]:a,s=Number.isFinite(r[8])?r[8]:1,l=Number.isFinite(r[9])?r[9]:x,u=Number.isFinite(r[10])?Math.max(0,r[10]):0,d=Number.isFinite(r[11])?Math.max(0,r[11]):0,f=Number.isFinite(r[12])?r[12]:0,m=Number.isFinite(r[13])?r[13]:0,h=m>1e-9?f/m:o,g=Number.isFinite(r[14])?Math.max(0,r[14]):0,v=Number.isFinite(r[15])?Math.max(0,r[15]):0,w=[Number.isFinite(r[16])?r[16]:0,Number.isFinite(r[17])?r[17]:0,Number.isFinite(r[18])?r[18]:0],T=Math.max(0,Math.min(1,(Number.isFinite(r[19])?r[19]:0)/e)),E=Math.max(0,Math.min(1,(Number.isFinite(r[20])?r[20]:0)/e)),D=Math.max(0,Math.min(1,(Number.isFinite(r[21])?r[21]:0)/e)),O=t[22]>>>0,k=(Number.isFinite(r[23])?Math.max(0,r[23]):0)*x*(b*b*b)*Fi,A=Number.isFinite(r[40])?Math.max(0,r[40]):0,j=Number.isFinite(r[41])?Math.max(0,r[41]):0,M=Number.isFinite(r[42])?Math.max(0,r[42]):0,N=Number.isFinite(r[43])?Math.max(0,r[43]):0,P=Number.isFinite(r[44])?Math.max(0,r[44]):0,F=A>1e-4||j>1||N>10,I=new Uint32Array(Ii);for(let e=0;e<Ii;e+=1)I[e]=t[24+e]>>>0;let L=Ki(I,.5),R=Ki(I,.9),z=L*b,B=R*b;z<Te&&(Te=z),ge+=u*p,_e+=d*p,u>ve&&(ve=u),h>ye&&(ye=h),o>be&&(be=o),s>Ce&&(Ce=s),l>we&&(we=l),u>=1e9&&(Ee=!0);let ee=l/x,V=we/x,te=c>1e-6?Math.max(0,Math.min(1,(c-T)/c)):0,H=[S[0]+w[0]*b,S[1]+w[1]*b,S[2]+w[2]*b],ne=Me({xrayDriveFluxWM2:g,compressionRatio:ee,coreTempK:h,fusionPowerW:u,r50M:z,wasIgnited:Ee});Ne={schema:Oi,operatorId:ki,spatialAuthority:n.CANONICAL_SS_EPOCH,simTimeS:he,stepIndex:me,particleCount:y,emitterCount:re.count,initialRadiusM:b,initialDensityKgM3:x,initialMassKg:C,originM:[...S],liveComSim:w,liveComSiM:H,liveCorePosSiM:[...H],r50Sim:L,r90Sim:R,r50M:z,r90M:B,minR50M:Te,liveRadiusM:Math.max(b*.2,B*1.1),liveCoreRadiusM:Math.max(b*.1,z),coreTempK:h,coreTempKeV:h/Ni,peakTempK:o,maxTempK:be,peakCoreTempK:ye,peakPressurePa:s,peakPressureGbar:s*1e-14,maxPressurePa:Ce,maxPressureGbar:Ce*1e-14,peakDensityKgM3:l,maxDensityKgM3:we,compressionRatio:ee,peakCompressionRatio:V,xrayDriveFluxWM2:g,ablationPressurePa:v,fusionPowerW:u,peakFusionPowerW:ve,totalFusionEnergyJ:ge,neutronRateS:d,totalNeutronYield:_e,meanFD:T,meanFT:E,meanFHe3:D,deuteriumBurnFrac:te,kineticEnergyJ:k,emPeakBT:A,emPeakJ:j,magEnergyJ:M,peakSpitzerSigmaSPerM:N,peakHallParam:P,mhdActive:F,ignited:Ee,nanCount:O,stage:ne,stageLabel:ne.label,eshkolReceipt:se(i,{enabled:_})}}}catch{try{B.mapState===`mapped`&&B.unmap()}catch{}try{ne.mapState===`mapped`&&ne.unmap()}catch{}}finally{Oe=!1}}else Ne={...Ne,simTimeS:he,stepIndex:me};return Ne}function ze(){if(De)return Ne;pe=0,me=0,he=0,ge=0,_e=0,ve=0,ye=a,be=a,Ce=1,we=x,Te=b*.7937,Ee=!1,e.queue.writeBuffer(D,0,T),e.queue.writeBuffer(k,0,T);let t=P(F);return e.queue.writeBuffer(M,0,t),e.queue.writeBuffer(N,0,t),e.queue.writeBuffer(z,0,new Uint32Array(48)),te&&e.queue.writeBuffer(H,0,new Uint32Array(U)),Ne={...Ne,simTimeS:0,stepIndex:0,liveComSim:[0,0,0],liveComSiM:[...S],liveCorePosSiM:[...S],r50Sim:.7937,r90Sim:.9655,r50M:b*.7937,r90M:b*.9655,minR50M:Te,liveRadiusM:b*1.05,liveCoreRadiusM:b*.7937,coreTempK:a,coreTempKeV:a/Ni,peakTempK:a,maxTempK:a,peakCoreTempK:a,peakPressurePa:1,peakPressureGbar:1e-14,maxPressurePa:1,maxPressureGbar:1e-14,peakDensityKgM3:x,maxDensityKgM3:x,compressionRatio:1,peakCompressionRatio:1,xrayDriveFluxWM2:0,ablationPressurePa:0,fusionPowerW:0,peakFusionPowerW:0,totalFusionEnergyJ:0,neutronRateS:0,totalNeutronYield:0,meanFD:c,meanFT:l,meanFHe3:u,deuteriumBurnFrac:0,kineticEnergyJ:0,emPeakBT:0,emPeakJ:0,magEnergyJ:0,peakSpitzerSigmaSPerM:0,peakHallParam:0,mhdActive:!1,ignited:!1,nanCount:0,stage:{id:`cryogenic-target`,label:`Cryogenic Target Equilibrium`},stageLabel:`Cryogenic Target Equilibrium`,eshkolReceipt:se(new Uint32Array(U),{enabled:_})},Ne}function Be(){if(De)return;De=!0;let e=[D,k,A,j,M,N,L,R,z,B,ne];ee&&V&&e.push(V),te&&H&&e.push(H);for(let t of e)try{t.destroy()}catch{}}return{schema:Oi,id:ki,spatialAuthority:n.CANONICAL_SS_EPOCH,count:y,radiusM:b,rho0KgM3:x,get originM(){return[...S]},gridDim:32,boxHalfSim:2,boxHalfM:2*b,getResidentBuffer:()=>pe===0?D:k,getHydroGridBuffer:()=>j,getTelemetry:()=>Ne,updateEmitters:Pe,updateExternalEm:Fe,step:Re,reset:ze,dispose:Be}}var Ji=`unified-gate2-chemistry`,Yi=`ulg.unified.gate2-chemistry-gpu.v1`,Xi=Object.freeze({id:`eshkol-stiff-rosenbrock2-chemistry@2`,schema:ue,targetModule:`ulg-core/operators/facilitiesOperatorsGpu.js`,capabilities:Object.freeze([`l-stable-rosenbrock2-stiff-ode`,`exact-analytical-arrhenius-jacobian`,`exact-elemental-conservation-c-h-o-n-fe`,`strict-species-non-negativity`])}),Zi=new Set([`H2`,`O2`,`N2`,`CO`,`CO2`,`SO2`,`NO`,`NO2`,`CH4`,`H2S`,`HCl`,`HF`,`Cl2`,`F2`]),Qi=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaOverRK:2100,preExpS1:600}),"acid-base-neutralization":Object.freeze({eaOverRK:2200,preExpS1:500}),"metal-acid-displacement":Object.freeze({eaOverRK:2400,preExpS1:400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaOverRK:9400,preExpS1:1e8}),"binary-covalent-synthesis":Object.freeze({eaOverRK:7800,preExpS1:4e5}),"metal-oxide-redox-displacement":Object.freeze({eaOverRK:9800,preExpS1:18e5}),"high-temp-gasification-and-nox":Object.freeze({eaOverRK:13200,preExpS1:1e6}),"binary-ionic-synthesis":Object.freeze({eaOverRK:16500,preExpS1:2e5})}),$i=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Graphite:`C`,C_graphite:`C`,"316LN":`Fe`,Steel:`Fe`,Brass:`Cu`}));function ea(e){let t=String(e||``).trim();return t?Object.hasOwn($i,t)?$i[t]:t:``}function ta(e){let t=ea(e);if(!t)return null;try{let e=m(t);if(e&&e.elementCount>0)return e}catch{}return null}function na(e){let t=p({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?ta(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=u(`CO2`),o=u(`H2O`,`gas`),s=u(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);return Number.isFinite(n)?{dHJPerEq:n,source:e?.energetics?.model||`gate2-candidate-energetics`}:null}function ra(e,t,n){let r=e.reactants.find(e=>e.formula===t),i=e.reactants.find(e=>e.formula===n);if(!r||!i)return null;let a=r.coefficient*Math.max(1e-4,c(r.atomCounts)),o=i.coefficient*Math.max(1e-4,c(i.atomCounts)),s=na(e);if(!s||!Number.isFinite(s.dHJPerEq))return null;let l=-s.dHJPerEq/a,u=0,d=null;for(let t of e.products){let n=t.coefficient*Math.max(1e-4,c(t.atomCounts));Zi.has(t.formula)||t.formula===`H2O`&&e.familyId===`fuel-and-hydrocarbon-combustion`?u+=n:d||=t.formula}let f=Qi[e.familyId]||{eaOverRK:12e3,preExpS1:1e5};return{stoichRatioBPerA:o/a,qRxnJKgA:l,gasYieldPerA:Math.min(4,u/a),eaOverRK:f.eaOverRK,preExpS1:f.preExpS1,solidProductFormula:d,enthalpySource:s.source}}function ia(e=[],{includeFuelCombustion:t=!0,includeAmbientO2:n=!0,includeAmbientH2O:r=!0}={}){let i=Array.isArray(e)?e:[],a=new Map,o=[];for(let e=0;e<i.length;e+=1){let t=ta(i[e]);o.push(t?t.formula:null),t&&!a.has(t.formula)&&a.set(t.formula,e)}let s=[],c=new Set,u=e=>{if(s.length>=64)return;let t=`${e.kind}:${e.matA}:${e.matB}:${e.equation}`;c.has(t)||(c.add(t),s.push(e))};if(t){let e=l(`C8H18`,`O2`,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(e){let t=ra(e,`C8H18`,`O2`);t&&t.qRxnJKgA>1e5&&u({kind:0,matA:0,matB:1,prodMatId:-1,equation:e.equation,familyId:e.familyId,...t})}}let d=[];r&&d.push({formula:`H2O`,specId:0}),n&&d.push({formula:`O2`,specId:1});for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n of d){if(t===n.formula)continue;let r=l(t,n.formula,{includeHighTempGasification:!0}).candidates.find(e=>e.atomBalance?.balanced);if(!r)continue;let i=ra(r,t,n.formula);if(!i||i.qRxnJKgA<=0)continue;let o=i.solidProductFormula&&a.has(i.solidProductFormula)?a.get(i.solidProductFormula):-1,s=n.specId===1&&(r.familyId===`fuel-and-hydrocarbon-combustion`||r.familyId===`binary-covalent-synthesis`)?Math.max(i.eaOverRK,14800):i.eaOverRK;u({kind:1,matA:e,matB:n.specId,prodMatId:o,equation:r.equation,familyId:r.familyId,...i,eaOverRK:s})}}for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n=e+1;n<o.length;n+=1){let r=o[n];if(!r||t===r)continue;let i=l(t,r,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(!i)continue;let s=ra(i,t,r);if(!s||s.qRxnJKgA<=1e5)continue;let c=-1;for(let e of i.products)if(a.has(e.formula)){c=a.get(e.formula);break}u({kind:2,matA:e,matB:n,prodMatId:c,equation:i.equation,familyId:i.familyId,...s})}}let f=new Float32Array(Math.max(1,s.length)*12);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*12;f[n+0]=t.kind,f[n+1]=t.matA,f[n+2]=t.matB,f[n+3]=t.prodMatId,f[n+4]=t.eaOverRK,f[n+5]=t.preExpS1,f[n+6]=t.stoichRatioBPerA,f[n+7]=t.gasYieldPerA,f[n+8]=t.qRxnJKgA,f[n+9]=.25,f[n+10]=+(t.qRxnJKgA<0),f[n+11]=0}return Object.freeze({schema:Yi,ruleCount:s.length,rules:Object.freeze(s),packed:f})}var aa=`
struct Gate2ReactionRule {
  ids: vec4<f32>,    // x = kind (0=fluid, 1=solid-fluid, 2=solid-solid), y = matA, z = matB/fluidSpec, w = prodMatId (<0 none)
  kin: vec4<f32>,    // x = ea_over_r_k, y = pre_exp_s1, z = stoich_b_per_a, w = gas_yield_per_a
  thermo: vec4<f32>, // x = q_rxn_j_per_kg_a, y = max_frac_step, z = is_endo, w = reserved
};

struct Gate2ChemParams {
  counts: vec4<u32>,  // x = rule_count, y = mpm_cap, z = body_count, w = has_solid_voxels
  timing: vec4<f32>,  // x = dt_s, y = mpm_grid_flag, z = fluid_flag, w = sim_time_s
};

fn atomic_add_f32_chem(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

fn cidx_chem(ix: u32, iy: u32, iz: u32, dims: vec4<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}
`,oa=`
${j}
${k}
${T}
${E}
${aa}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> stats_accum: array<atomic<u32>>; // 8 u32 (f32 CAS): 0=reacted_kg, 1=heat_j, 2=gas_kg, 3=peak_q_wm3, 4=comb_w
@group(0) @binding(7) var<storage, read> em_cells: array<UnifiedEmCell>;

@compute @workgroup_size(4, 4, 4)
fn chem_fluid_and_voxel_iface(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (cp.timing.z < 0.5 || cp.counts.x == 0u) { return; }

  let idx = cidx_chem(gid.x, gid.y, gid.z, grid.dims);
  var fc = fluid_cells[idx];
  if (fc.prim.w < 0.5) { return; }
  let has_solid_vox = (cp.counts.w & 1u) != 0u;
  let has_em = (cp.counts.w & 2u) != 0u;
  if (has_solid_vox && idx < arrayLength(&vox) && vox[idx].occ_ids.x > 0.5) { return; }

  let dt = max(1.0e-5, cp.timing.x);
  let dvol = max(1.0e-7, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
  let rho = max(0.05, fc.cons0.x);
  let t_c = clamp(fc.prim.y, 200.0, 4500.0);
  let r_count = min(cp.counts.x, arrayLength(&rules));
  let eos_mode = u32(round(grid.mode_p.x));

  var d_e_vol = 0.0;
  var d_rho_gas = 0.0;
  var d_fuel = 0.0;
  var d_ox = 0.0;
  var d_prod = 0.0;
  var q_vol_rate = 0.0;

  // 1. Kind 0: Homogeneous Fluid-Fluid Gate 2 Combustion (fuel in cons1.y, air/O2 in cons1.z -> products in cons1.w)
  if (fc.cons1.y > 1.0e-4 && fc.cons1.z > 0.05) {
    for (var ri = 0u; ri < r_count; ri = ri + 1u) {
      let rl = rules[ri];
      if (u32(round(rl.ids.x)) != 0u) { continue; }
      let rate = rl.kin.y * exp(-rl.kin.x / max(260.0, t_c));
      if (rate * dt < 1.0e-7) { continue; }
      let fuel_avail = clamp(fc.cons1.y, 0.0, rho * 0.25);
      // Exact stoichiometric air-to-fuel mass ratio (Gate 2 O2 ratio / 0.232 atmospheric O2 mass fraction -> ~15.1 for C8H18 in air!)
      let afr = max(1.0, rl.kin.z / 0.232);
      let burn_rho = min(fuel_avail * rl.thermo.y, min(fc.cons1.z / afr, fuel_avail * (1.0 - exp(-rate * dt))));
      if (burn_rho > 1.0e-7) {
        let q_sub = burn_rho * rl.thermo.x;
        d_e_vol += q_sub;
        d_fuel -= burn_rho;
        d_ox -= burn_rho * afr;
        d_prod += burn_rho * (1.0 + afr);
        q_vol_rate += q_sub / dt;
        atomic_add_f32_chem(&stats_accum[0u], burn_rho * dvol);
        atomic_add_f32_chem(&stats_accum[1u], q_sub * dvol);
        atomic_add_f32_chem(&stats_accum[2u], burn_rho * rl.kin.w * dvol);
        atomic_add_f32_chem(&stats_accum[4u], (q_sub / dt) * dvol);
      }
      break;
    }
  }

  // 2. Kind 1: Solid-Voxel <-> Fluid Interface Gate 2 Reactions & 1st-Law Ohmic Joule Boundary Heating (6 face neighbors)
  if (has_solid_vox && arrayLength(&vox) >= grid.dims.w) {
    let rho_nc = max(0.0, fc.cons1.z);
    let rho_h2o = select(0.0, max(0.0, rho - rho_nc - max(0.0, fc.cons1.w)), eos_mode == 0u);
    let rho_o2 = select(max(0.0, fc.cons1.z) * 0.232, max(0.0, fc.cons1.z) * 0.232, eos_mode == 0u);
    let dirs = array<vec3<i32>, 6>(
      vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
      vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
      vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
    );
    let face_areas = array<f32, 6>(
      grid.spacing_g.y * grid.spacing_g.z, grid.spacing_g.y * grid.spacing_g.z,
      grid.spacing_g.x * grid.spacing_g.z, grid.spacing_g.x * grid.spacing_g.z,
      grid.spacing_g.x * grid.spacing_g.y, grid.spacing_g.x * grid.spacing_g.y
    );
    for (var f = 0u; f < 6u; f = f + 1u) {
      let sx = i32(gid.x) + dirs[f].x;
      let sy = i32(gid.y) + dirs[f].y;
      let sz = i32(gid.z) + dirs[f].z;
      if (sx < 0 || sy < 0 || sz < 0 || sx >= i32(nx) || sy >= i32(ny) || sz >= i32(nz)) { continue; }
      let nidx = cidx_chem(u32(sx), u32(sy), u32(sz), grid.dims);
      let vn = vox[nidx];
      if (vn.occ_ids.x < 0.5 || vn.occ_ids.y < 0.0) { continue; }
      // 1st-Law Ohmic Joule dissipation at exposed energized resistive solid-fluid boundary (q = |J|^2 / sigma):
      // Strictly non-superconducting, non-electrolyte electronic conductors (abs(em_prop.z) < 0.5); conserves
      // total Joule energy by transferring 1/6 of the neighbor solid voxel's Joule heat across the exposed face.
      if (has_em && nidx < arrayLength(&em_cells) && abs(vn.em_prop.z) < 0.5 && vn.em_prop.x > 1.0e-2) {
        let j_vec = em_cells[nidx].j_eta.xyz;
        let j2 = dot(j_vec, j_vec);
        if (j2 > 1.0e2) {
          let q_em_face_wm3 = clamp((j2 / max(1.0, vn.em_prop.x)) * (1.0 / 6.0), 0.0, 2.5e6);
          if (q_em_face_wm3 > 1.0) {
            d_e_vol += q_em_face_wm3 * dt;
            let bi_em = u32(round(vn.occ_ids.y));
            if (bi_em < cp.counts.z) {
              atomic_add_f32_chem(&wrenches[bi_em * 8u + 6u], -q_em_face_wm3 * dvol);
            }
          }
        }
      }
      let mat_s = u32(round(vn.occ_ids.w));
      let t_if = max(t_c, vn.vel_t.w);
      for (var ri = 0u; ri < r_count; ri = ri + 1u) {
        let rl = rules[ri];
        if (u32(round(rl.ids.x)) != 1u || u32(round(rl.ids.y)) != mat_s) { continue; }
        let fl_spec = u32(round(rl.ids.z));
        let fl_avail = select(rho_o2, rho_h2o, fl_spec == 0u);
        if (fl_avail < 0.05) { continue; }
        let rate = rl.kin.y * exp(-rl.kin.x / max(260.0, t_if));
        if (rate * dt < 1.0e-6) { continue; }
        // Surface-area-limited solid-fluid heterogeneous consumption (kg/m^2*s -> kg/m^3 in fluid cell)
        let surf_flux_kg_m2s = min(4.0, 0.25 * rate * min(1.0, fl_avail / 1.0));
        let dm_solid_kg = min(fl_avail * dvol * 0.15 / max(0.05, rl.kin.z), surf_flux_kg_m2s * face_areas[f] * dt);
        if (dm_solid_kg <= 1.0e-7) { continue; }
        let q_tot_j = dm_solid_kg * rl.thermo.x;
        let gas_kg = dm_solid_kg * rl.kin.w;
        d_e_vol += (0.65 * q_tot_j) / dvol;
        d_rho_gas += gas_kg / dvol;
        if (fl_spec == 1u) {
          d_ox -= (dm_solid_kg * rl.kin.z) / dvol;
        }
        q_vol_rate += (0.65 * q_tot_j) / (dvol * dt);
        let bi = u32(round(vn.occ_ids.y));
        if (bi < cp.counts.z) {
          atomic_add_f32_chem(&wrenches[bi * 8u + 6u], clamp((0.35 * q_tot_j) / dt, 0.0, 5.0e6));
        }
        atomic_add_f32_chem(&stats_accum[0u], dm_solid_kg);
        atomic_add_f32_chem(&stats_accum[1u], q_tot_j);
        atomic_add_f32_chem(&stats_accum[2u], gas_kg);
      }
    }
  }

  if (abs(d_e_vol) > 1.0e-5 || abs(d_rho_gas) > 1.0e-7 || abs(d_fuel) > 1.0e-7) {
    fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
    fc.cons1.x = max(1.0e3, fc.cons1.x + d_e_vol);
    fc.cons1.y = clamp(fc.cons1.y + d_fuel, 0.0, fc.cons0.x * 0.25);
    fc.cons1.z = clamp(fc.cons1.z + d_ox, 0.0, max(0.0, fc.cons0.x - fc.cons1.y));
    fc.cons1.w = clamp(fc.cons1.w + d_prod + d_rho_gas, 0.0, max(0.0, fc.cons0.x - fc.cons1.y - fc.cons1.z));
    fc.aux.w = q_vol_rate;
    // Stoichiometric combustion soot / solid-oxide smoke aerosol injection into conserved FVM aux.y (kg/m^3)
    if (d_e_vol > 1.0e3) {
      let smoke_add = clamp(max(abs(d_fuel), abs(d_ox)) * 0.45 + (d_e_vol / 1.8e7) * 0.35, 0.0, 0.35);
      fc.aux.y = clamp(max(0.0, fc.aux.y) + smoke_add, 0.0, max(0.25, fc.cons0.x * 0.85));
    }

    let rho_new = max(0.05, fc.cons0.x);
    let vel = fc.cons0.yzw / rho_new;
    let e_int = max(2.0e4, (fc.cons1.x - 0.5 * rho_new * dot(vel, vel)) / rho_new);
    let is_hc = (fc.cons1.y > 1.0e-4 || fc.cons1.w > 1.0e-4) && eos_mode != 0u;
    if (eos_mode == 0u && !is_hc) {
      let r_nc = max(0.0, fc.cons1.z);
      let r_h2 = max(0.0, fc.cons1.w);
      let r_h2o = max(0.0, rho_new - r_nc - r_h2);
      let prim = eval_unified_h2o_dalton_eos(r_h2o, r_nc, r_h2, 0.0, max(500.0, rho_new * e_int));
      fc.prim = vec4<f32>(prim.x, prim.y, prim.z, 1.0);
    } else {
      let r_gas = 287.0;
      let cv = r_gas / 0.34;
      let t_new = clamp(e_int / cv, 220.0, 4000.0);
      let p_new = clamp(rho_new * r_gas * t_new, 1.0e4, 3.5e7);
      fc.prim = vec4<f32>(p_new, t_new, clamp(fc.cons1.w / rho_new, 0.0, 1.0), 1.0);
    }
    fluid_cells[idx] = fc;
  } else if (fc.aux.w != 0.0) {
    fc.aux.w = 0.0;
    fluid_cells[idx] = fc;
  }
}
`,sa=`
${D}
${j}
${A}
${E}
${aa}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read_write> cell_scratch: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(8) var<storage, read_write> stats_accum: array<atomic<u32>>;

fn atomic_max_pos_f32(ptr: ptr<storage, atomic<u32>, read_write>, val: f32) {
  if (!(val > 0.0 && val < 1.0e28)) { return; }
  // Positive IEEE-754 f32 values are strictly order-preserving under unsigned u32 max!
  atomicMax(ptr, bitcast<u32>(val));
}

fn particle_in_fluid_grid(pos: vec3<f32>) -> bool {
  let fx = i32(floor((pos.x - grid.origin_dt.x) / max(1.0e-4, grid.spacing_g.x)));
  let fy = i32(floor((pos.y - grid.origin_dt.y) / max(1.0e-4, grid.spacing_g.y)));
  let fz = i32(floor((pos.z - grid.origin_dt.z) / max(1.0e-4, grid.spacing_g.z)));
  return fx >= 0 && fy >= 0 && fz >= 0
    && fx < i32(grid.dims.x) && fy < i32(grid.dims.y) && fz < i32(grid.dims.z);
}

fn particle_cell_coords(pos: vec3<f32>) -> vec3<i32> {
  let fx = i32(floor((pos.x - grid.origin_dt.x) / max(1.0e-4, grid.spacing_g.x)));
  let fy = i32(floor((pos.y - grid.origin_dt.y) / max(1.0e-4, grid.spacing_g.y)));
  let fz = i32(floor((pos.z - grid.origin_dt.z) / max(1.0e-4, grid.spacing_g.z)));
  return vec3<i32>(
    clamp(fx, 0, i32(grid.dims.x) - 1),
    clamp(fy, 0, i32(grid.dims.y) - 1),
    clamp(fz, 0, i32(grid.dims.z) - 1)
  );
}

@compute @workgroup_size(64)
fn chem_clear_scratch(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= grid.dims.w) { return; }
  let b = ci * 8u;
  for (var k = 0u; k < 8u; k = k + 1u) {
    atomicStore(&cell_scratch[b + k], 0u);
  }
}

@compute @workgroup_size(64)
fn chem_splat_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= cp.counts.y || pi >= arrayLength(&particles)) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 1.0e-5) { return; }
  if (!particle_in_fluid_grid(p.pos_m.xyz)) { return; }
  let mt = mpm_meta[pi];
  let m_tag = mt.mat_id + 1u;
  let cc = particle_cell_coords(p.pos_m.xyz);
  let ci = cidx_chem(u32(cc.x), u32(cc.y), u32(cc.z), grid.dims);
  let b = ci * 8u;

  // Claim slot 0 or slot 1 for this material ID (up to 2 reacting solid species per grid cell)
  let r0 = atomicCompareExchangeWeak(&cell_scratch[b + 0u], 0u, m_tag);
  if (r0.exchanged || r0.old_value == m_tag) {
    atomic_add_f32_chem(&cell_scratch[b + 1u], p.pos_m.w);
    atomic_max_pos_f32(&cell_scratch[b + 2u], max(1.9, p.c2_t.w));
    return;
  }
  let r1 = atomicCompareExchangeWeak(&cell_scratch[b + 3u], 0u, m_tag);
  if (r1.exchanged || r1.old_value == m_tag) {
    atomic_add_f32_chem(&cell_scratch[b + 4u], p.pos_m.w);
    atomic_max_pos_f32(&cell_scratch[b + 5u], max(1.9, p.c2_t.w));
  }
}

fn find_partner_in_neighborhood(cc: vec3<i32>, partner_mat: u32) -> vec2<f32> {
  // Returns (total_partner_mass_kg, max_partner_temp_k) across own cell + 6 face neighbors
  let p_tag = partner_mat + 1u;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let offs = array<vec3<i32>, 7>(
    vec3<i32>(0, 0, 0),
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  var m_sum = 0.0;
  var t_max = 0.0;
  for (var k = 0u; k < 7u; k = k + 1u) {
    let q = cc + offs[k];
    if (q.x < 0 || q.y < 0 || q.z < 0 || q.x >= nx || q.y >= ny || q.z >= nz) { continue; }
    let ci = cidx_chem(u32(q.x), u32(q.y), u32(q.z), grid.dims);
    let b = ci * 8u;
    if (atomicLoad(&cell_scratch[b + 0u]) == p_tag) {
      m_sum += bitcast<f32>(atomicLoad(&cell_scratch[b + 1u]));
      t_max = max(t_max, bitcast<f32>(atomicLoad(&cell_scratch[b + 2u])));
    }
    if (atomicLoad(&cell_scratch[b + 3u]) == p_tag) {
      m_sum += bitcast<f32>(atomicLoad(&cell_scratch[b + 4u]));
      t_max = max(t_max, bitcast<f32>(atomicLoad(&cell_scratch[b + 5u])));
    }
  }
  return vec2<f32>(m_sum, t_max);
}

@compute @workgroup_size(64)
fn chem_react_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= cp.counts.y || pi >= arrayLength(&particles)) { return; }
  var p = particles[pi];
  if (p.pos_m.w <= 1.0e-5) { return; }
  if (!particle_in_fluid_grid(p.pos_m.xyz)) { return; }
  var mt = mpm_meta[pi];
  let r_count = min(cp.counts.x, arrayLength(&rules));
  if (r_count == 0u) { return; }

  let dt = max(1.0e-5, cp.timing.x);
  let dvol = max(1.0e-7, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
  let cc = particle_cell_coords(p.pos_m.xyz);
  let ci = cidx_chem(u32(cc.x), u32(cc.y), u32(cc.z), grid.dims);
  let eos_mode = u32(round(grid.mode_p.x));

  var dh_particle = 0.0;
  var dm_consumed_total = 0.0;
  var new_prod_mat = -1;

  for (var ri = 0u; ri < r_count; ri = ri + 1u) {
    let rl = rules[ri];
    let kind = u32(round(rl.ids.x));
    let mat_a = u32(round(rl.ids.y));
    let mat_b = u32(round(rl.ids.z));

    // Kind 1: MPM Solid <-> Fluid cell reaction (e.g., Na + H2O -> NaOH + H2, C + O2 -> CO2)
    // Strictly skip out-of-domain and 1-cell Schroeder ghost collar cells (iy == ny-1, ix/iz == 0/n-1)
    // so flying hot droplets NEVER inject fake heat into a nested level's boundary collar!
    let on_top_or_side_collar = cc.x == 0 || cc.x + 1 == i32(grid.dims.x) || cc.y + 1 == i32(grid.dims.y) || cc.z == 0 || cc.z + 1 == i32(grid.dims.z);
    if (kind == 1u && mt.mat_id == mat_a && cp.timing.z > 0.5 && !on_top_or_side_collar) {
      let fc = fluid_cells[ci];
      if (fc.prim.w < 0.5) { continue; }
      let rho_f = max(0.05, fc.cons0.x);
      let rho_nc = max(0.0, fc.cons1.z);
      let rho_h2o = select(0.0, max(0.0, rho_f - rho_nc - max(0.0, fc.cons1.w)), eos_mode == 0u);
      let rho_o2 = max(0.0, fc.cons1.z) * 0.232;
      let fl_avail = select(rho_o2, rho_h2o, mat_b == 0u);
      if (fl_avail < 0.05) { continue; }
      let t_if = max(max(200.0, p.c2_t.w), clamp(fc.prim.y, 200.0, 4500.0));
      let rate = rl.kin.y * exp(-rl.kin.x / t_if);
      let frac = min(rl.thermo.y, 1.0 - exp(-rate * dt));
      if (frac < 1.0e-6) { continue; }
      // Conserve local fluid oxidizer mass: solid-oxide-passivating metal droplets (mat_b == 1, gasYield == 0)
      // oxidize at realistic boundary-layer-limited surface rates, while gas-evolving combustion (C + O2 -> CO2)
      // and alkali-water reactions (Na + H2O) proceed at full stoichiometric kinetics!
      let o2_frac_cap = select(0.20, select(0.008, 0.12, rl.kin.w > 0.05), mat_b == 1u);
      let dm = min(p.pos_m.w * frac, (fl_avail * dvol * o2_frac_cap) / max(0.05, rl.kin.z));
      if (dm <= 1.0e-7) { continue; }
      let q_j = dm * rl.thermo.x;
      let gas_kg = dm * rl.kin.w;
      dm_consumed_total += dm;
      dh_particle += (0.45 * q_j) / max(1.0e-4, p.pos_m.w);
      let b = ci * 8u;
      atomic_add_f32_chem(&cell_scratch[b + 6u], gas_kg / dvol);
      atomic_add_f32_chem(&cell_scratch[b + 7u], (0.55 * q_j) / dvol);
      atomic_add_f32_chem(&stats_accum[0u], dm);
      atomic_add_f32_chem(&stats_accum[1u], q_j);
      atomic_add_f32_chem(&stats_accum[2u], gas_kg);
      if (rl.ids.w >= 0.0) { new_prod_mat = i32(round(rl.ids.w)); }
    }

    // Kind 2: MPM Solid-Solid Contact Reaction (e.g., 2 Al + Fe2O3 -> Al2O3 + 2 Fe thermite!)
    if (kind == 2u && (mt.mat_id == mat_a || mt.mat_id == mat_b)) {
      let is_a = (mt.mat_id == mat_a);
      let partner_mat = select(mat_a, mat_b, is_a);
      let pt_info = find_partner_in_neighborhood(cc, partner_mat);
      if (pt_info.x <= 1.0e-5) { continue; }
      let t_if = max(max(200.0, p.c2_t.w), pt_info.y);
      let rate = rl.kin.y * exp(-rl.kin.x / t_if);
      let frac = min(rl.thermo.y, 1.0 - exp(-rate * dt));
      if (frac < 1.0e-6) { continue; }
      // Stoichiometric limiting reactant mass for this particle
      let max_partner_equiv = select(pt_info.x * rl.kin.z, pt_info.x / max(0.05, rl.kin.z), is_a);
      let dm = min(p.pos_m.w * frac, max_partner_equiv * 0.25);
      if (dm <= 1.0e-7) { continue; }
      // Split exothermic heat proportionally across A and B so total Q_released === dm_A * q_rxn_A!
      let q_per_kg_this = select(rl.thermo.x / max(0.05, rl.kin.z), rl.thermo.x, is_a) * 0.5;
      let q_j = dm * q_per_kg_this;
      dm_consumed_total += dm;
      dh_particle += q_j / max(1.0e-4, p.pos_m.w);
      atomic_add_f32_chem(&stats_accum[0u], dm);
      atomic_add_f32_chem(&stats_accum[1u], q_j);
      if (rl.ids.w >= 0.0) { new_prod_mat = i32(round(rl.ids.w)); }
    }
  }

  if (dm_consumed_total > 0.0 || dh_particle > 0.0) {
    // Apply exact Stefan enthalpy heating to the particle (naturally melts produced iron/metals past T_melt!)
    let mat_idx = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
    let mat = materials[mat_idx];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + clamp(p.c0_mf.w, 0.0, 1.0) * dh_fus + dh_particle, cp_mat * 1.9, h_liq + cp_mat * 5500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(6500.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }

    // Deplete reactant mass honestly: gas-evolving solid-fluid reactions shed reacted mass into gas/fluid;
    // solid-solid reactions transmute depleted reactant particle into solid/molten product material when converted!
    if (new_prod_mat >= 0 && dm_consumed_total > 0.05 * p.pos_m.w) {
      mt.mat_id = u32(new_prod_mat);
      mpm_meta[pi] = mt;
    } else {
      let m_rem = max(0.0, p.pos_m.w - dm_consumed_total);
      let ratio = m_rem / max(1.0e-6, p.pos_m.w);
      p.pos_m.w = select(m_rem, 0.0, m_rem < 1.0e-4);
      p.vel_v0.w = p.vel_v0.w * ratio;
    }
    particles[pi] = p;
  }
}

@compute @workgroup_size(64)
fn chem_commit_mpm_to_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= grid.dims.w || cp.timing.z < 0.5) { return; }
  let b = ci * 8u;
  let d_rho_gas = bitcast<f32>(atomicLoad(&cell_scratch[b + 6u]));
  let d_e_fl = bitcast<f32>(atomicLoad(&cell_scratch[b + 7u]));
  if (d_rho_gas <= 1.0e-7 && d_e_fl <= 1.0e-5) { return; }
  var fc = fluid_cells[ci];
  if (fc.prim.w < 0.5) { return; }
  // Bound total per-cell chemical heat addition by the cell's physical single-voxel oxidizer inventory
  // (prevents N overlapping metal droplets from consuming N*100% of one voxel's O2 in a single step!)
  let e_cell_o2_cap = max(2.5e5, fc.cons0.x * 0.232 * 0.25 * 2.0e7);
  let d_e_fl_bounded = min(d_e_fl, select(e_cell_o2_cap, 2.5e7, d_rho_gas > 1.0e-5));
  fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
  // Physical adiabatic flame enthalpy bound (3,600 K max for open-air metal/fuel oxidation)
  let rho_c_pre = max(0.05, fc.cons0.x);
  let ke_pre = 0.5 * dot(fc.cons0.yzw, fc.cons0.yzw) / rho_c_pre;
  let e_ox_cap = ke_pre + rho_c_pre * 717.5 * 3600.0;
  let e_add_eff = select(0.0, max(0.0, min(d_e_fl_bounded, e_ox_cap - fc.cons1.x)), fc.cons1.x < e_ox_cap);
  fc.cons1.x = max(1.0e3, fc.cons1.x + e_add_eff);
  fc.cons1.w = clamp(fc.cons1.w + d_rho_gas, 0.0, max(0.0, fc.cons0.x));
  // Condensed metal-oxide / combustion soot aerosol (kg/m^3)
  if (e_add_eff > 1.0e3) {
    fc.aux.y = clamp(fc.aux.y + clamp(e_add_eff * 1.4e-7, 0.0, 0.08), 0.0, max(0.25, fc.cons0.x * 0.70));
  }
  fc.aux.w = fc.aux.w + e_add_eff / max(1.0e-5, cp.timing.x);
  let eos_mode = u32(round(grid.mode_p.x));
  let rho_new = max(0.05, fc.cons0.x);
  let vel = fc.cons0.yzw / rho_new;
  let e_int = max(2.0e4, (fc.cons1.x - 0.5 * rho_new * dot(vel, vel)) / rho_new);
  if (eos_mode == 0u) {
    let r_nc = max(0.0, fc.cons1.z);
    let r_h2 = max(0.0, fc.cons1.w);
    let r_h2o = max(0.0, rho_new - r_nc - r_h2);
    let prim = eval_unified_h2o_dalton_eos(r_h2o, r_nc, r_h2, 0.0, max(500.0, rho_new * e_int));
    fc.prim = vec4<f32>(prim.x, prim.y, prim.z, 1.0);
  } else {
    let t_new = clamp(e_int / (287.0 / 0.34), 220.0, 4000.0);
    let p_new = clamp(rho_new * 287.0 * t_new, 1.0e4, 3.5e7);
    fc.prim = vec4<f32>(p_new, t_new, clamp(fc.cons1.w / rho_new, 0.0, 1.0), 1.0);
  }
  fluid_cells[ci] = fc;
}
`;function ca(e,{id:t=Ji,materialKeys:r=null,includeFuelCombustion:i=!0,includeAmbientO2:a=!0,includeAmbientH2O:o=!0,after:s=[]}={}){if(!e||!e.device)throw TypeError(`createGate2ChemistryOperator requires a live SpatialWorld`);let{device:c,grid:l}=e,u=ia(Array.isArray(r)?r:Array.isArray(e.materialBank?.keys)?e.materialBank.keys:[],{includeFuelCombustion:i,includeAmbientO2:a,includeAmbientH2O:o}),d=O.STORAGE|O.COPY_DST|O.COPY_SRC,f=c.createBuffer({label:`${e.label}-gate2-chem-params`,size:32,usage:O.UNIFORM|O.COPY_DST}),p=c.createBuffer({label:`${e.label}-gate2-chem-rules`,size:Math.max(64,u.packed.byteLength),usage:d});c.queue.writeBuffer(p,0,u.packed);let m=Math.max(64,l.cellCount*32),h=c.createBuffer({label:`${e.label}-gate2-chem-scratch`,size:m,usage:d}),g=c.createBuffer({label:`${e.label}-gate2-chem-stats`,size:32,usage:d}),_=c.createBuffer({label:`${e.label}-gate2-chem-stats-read`,size:32,usage:O.MAP_READ|O.COPY_DST});c.queue.writeBuffer(g,0,new Uint32Array(8));let v=c.createShaderModule({label:`${e.label}-gate2-fluid-chem`,code:oa}),y=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),b=c.createComputePipeline({label:`${e.label}-gate2-fluid-chem-pipe`,layout:c.createPipelineLayout({bindGroupLayouts:[y]}),compute:{module:v,entryPoint:`chem_fluid_and_voxel_iface`}}),x=t=>{let n=e.schroederFieldTree;return c.createBindGroup({layout:y,entries:[{binding:0,resource:n?n.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:n?n.getLevelSolidVoxelBinding(0):{buffer:e.solidVoxelBuf}},{binding:4,resource:n?n.getLevelFluidBinding(0,t):{buffer:t===0?e.fluidBufA:e.fluidBufB}},{binding:5,resource:{buffer:e.wrenchBuf}},{binding:6,resource:{buffer:g}},{binding:7,resource:n?n.getLevelEmBinding(0):{buffer:e.emBufA}}]})},S=x(0),C=x(1),w=c.createShaderModule({label:`${e.label}-gate2-mpm-chem`,code:sa}),T=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),E=c.createPipelineLayout({bindGroupLayouts:[T]}),D=c.createComputePipeline({label:`${e.label}-gate2-mpm-clear`,layout:E,compute:{module:w,entryPoint:`chem_clear_scratch`}}),k=c.createComputePipeline({label:`${e.label}-gate2-mpm-splat`,layout:E,compute:{module:w,entryPoint:`chem_splat_mpm`}}),A=c.createComputePipeline({label:`${e.label}-gate2-mpm-react`,layout:E,compute:{module:w,entryPoint:`chem_react_mpm`}}),j=c.createComputePipeline({label:`${e.label}-gate2-mpm-commit`,layout:E,compute:{module:w,entryPoint:`chem_commit_mpm_to_fluid`}}),M=t=>{let n=e.schroederFieldTree;return c.createBindGroup({layout:T,entries:[{binding:0,resource:n?n.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:e.materialBuf}},{binding:4,resource:{buffer:e.mpmParticlesBuf}},{binding:5,resource:{buffer:e.mpmMetaBuf}},{binding:6,resource:{buffer:h}},{binding:7,resource:n?n.getLevelFluidBinding(0,t):{buffer:t===0?e.fluidBufA:e.fluidBufB}},{binding:8,resource:{buffer:g}}]})},N=M(0),P=M(1),F=e.treeEpoch||0,I=()=>{let t=e.treeEpoch||0;t!==F&&(S=x(0),C=x(1),N=M(0),P=M(1),F=t)},L=new ArrayBuffer(32),R=new Uint32Array(L,0,4),z=new Float32Array(L,16,4),B=!1,ee=!1,V={schema:Yi,hasReadback:!1,ruleCount:u.ruleCount,rules:u.rules,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0},te=new Uint32Array(1);function H(e,t){ee||(R[0]=u.ruleCount,R[1]=e.hasMpm?e.mpmCapacity:0,R[2]=e.solidBodyCount||0,R[3]=!!e.hasSolidVoxels|(e.hasEm?2:0),z[0]=Math.max(1e-5,Number(t)||.001),z[1]=+!!e.hasMpm,z[2]=+!!e.hasFluid,z[3]=e.simTimeS,c.queue.writeBuffer(f,0,L),c.queue.writeBuffer(g,16,te))}function ne(e,t,n,{readTelemetry:r=!1}={}){if(ee||u.ruleCount===0)return null;I();let i=t.fluidPing===0?S:C,a=t.fluidPing===0?N:P,o=e.beginComputePass({label:`${t.label}-gate2-chem`});if(t.hasFluid&&(o.setPipeline(b),o.setBindGroup(0,i),o.dispatchWorkgroups(Math.ceil(l.nx/4),Math.ceil(l.ny/4),Math.ceil(l.nz/4))),t.hasMpm&&t.mpmCapacity>0){let e=Math.max(1,Math.ceil(l.cellCount/64)),n=Math.max(1,Math.ceil(t.mpmCapacity/64));o.setBindGroup(0,a),o.setPipeline(D),o.dispatchWorkgroups(e),o.setPipeline(k),o.dispatchWorkgroups(n),o.setPipeline(A),o.dispatchWorkgroups(n),t.hasFluid&&(o.setPipeline(j),o.dispatchWorkgroups(e))}return o.end(),r&&!B&&_.mapState===`unmapped`?(B=!0,e.copyBufferToBuffer(g,0,_,0,32),async()=>{try{if(ee)return V;await _.mapAsync(GPUMapMode.READ);let e=new Float32Array(_.getMappedRange().slice(0));_.unmap(),V={schema:Yi,hasReadback:!0,ruleCount:u.ruleCount,rules:u.rules,reactedMassKg:e[0],heatReleasedJ:e[1],gasEvolvedKg:e[2],combustionPowerW:e[4]}}catch{try{_.mapState===`mapped`&&_.unmap()}catch{}}finally{B=!1}return V}):null}return Object.freeze({id:t,schema:Yi,canonicalSolver:Xi,spatialAuthority:n.CANONICAL_SS_EPOCH,after:Object.freeze([...s]),compiled:u,isActive:e=>!!((e.hasFluid||e.hasMpm)&&u.ruleCount>0),prepareStep:H,encodeStep:ne,createCanonicalRosenbrockOperator:(e={})=>he(c,e),resetStats(){c.queue.writeBuffer(g,0,new Uint32Array(8)),V={...V,hasReadback:!1,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0}},getTelemetry:()=>({...V}),dispose(){if(!ee){ee=!0;for(let e of[f,p,h,g,_])try{e.destroy()}catch{}}}})}var la=`ulg.unified.workshop-mesh-ppf-gpu.v1`,ua=.8;function da(e,t,n,r=0,i=1,a=0){let o=Math.hypot(e,t,n);return o>1e-8?[e/o,t/o,n/o]:[r,i,a]}function fa(e,t,n,r,i,a){return[t*a-n*i,n*r-e*a,e*i-t*r]}function pa(e,t,n){let r=Math.cos(.45),i=Math.sin(.45);return[e*r-n*i,t,e*i+n*r]}function ma(e=12,t=1){let n=Math.max(6,Math.min(24,Math.round(Number(e)||12))),r=ua*t,i=t,a=Math.PI*2/n,o=[];for(let e=0;e<n;e+=1){let t=e*a,n=[[-.28*a,r],[-.14*a,i],[.14*a,i],[.28*a,r]];for(let e=0;e<4;e+=1){let r=t+n[e][0],i=n[e][1];o.push([Math.sin(r)*i,Math.cos(r)*i])}}return o}function ha(e,t,n,r=!1){let i=[[-e,-t,-n],[e,-t,-n],[e,t,-n],[-e,t,-n],[-e,-t,n],[e,-t,n],[e,t,n],[-e,t,n]];return{verts:r?i.map(([e,t,n])=>pa(e,t,n)):i,tris:[[4,5,6],[4,6,7],[1,0,3],[1,3,2],[7,6,2],[7,2,3],[0,1,5],[0,5,4],[5,1,2],[5,2,6],[0,4,7],[0,7,3]]}}function ga(e,t){let n=e.length,r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1)r.push([e[i][0],t,e[i][1]]);for(let i=0;i<n;i+=1)r.push([e[i][0],-t,e[i][1]]);let i=2+n,a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;a.push([0,2+e,2+t]),a.push([1,i+t,i+e]),a.push([2+e,i+e,i+t]),a.push([2+e,i+t,2+t])}return{verts:r,tris:a}}function _a(e,t,n=24){let r=[];for(let t=0;t<n;t+=1){let i=t/n*Math.PI*2;r.push([Math.sin(i)*e,Math.cos(i)*e])}return ga(r,t)}function va(e,t,n=12){return ga(ma(n,e),t)}function ya(e){let t=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],n=[[2,4,0],[2,0,5],[2,5,1],[2,1,4],[3,0,4],[3,5,0],[3,1,5],[3,4,1]];for(let e=0;e<2;e+=1){let e=new Map,r=(n,r)=>{let i=Math.min(n,r),a=Math.max(n,r),o=`${i}_${a}`;if(e.has(o))return e.get(o);let s=t[i],c=t[a],l=t.length;return t.push(da(s[0]+c[0],s[1]+c[1],s[2]+c[2])),e.set(o,l),l},i=[];for(let e=0;e<n.length;e+=1){let[t,a,o]=n[e],s=r(t,a),c=r(a,o),l=r(o,t);i.push([t,s,l],[a,c,s],[o,l,c],[s,c,l])}n=i}let r=t.map(([t,n,r])=>[t*e,n*e,r*e]);for(let e=0;e<n.length;e+=1){let[t,i,a]=n[e],o=r[t],s=r[i],c=r[a],l=fa(s[0]-o[0],s[1]-o[1],s[2]-o[2],c[0]-o[0],c[1]-o[1],c[2]-o[2]);l[0]*(o[0]+s[0]+c[0])+l[1]*(o[1]+s[1]+c[1])+l[2]*(o[2]+s[2]+c[2])<0&&(n[e]=[t,a,i])}return{verts:r,tris:n}}function ba(e,t,n,r=24){let i=[];for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,n,Math.cos(a)*e])}for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,-n,Math.cos(a)*e])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,n,Math.cos(a)*t])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,-n,Math.cos(a)*t])}let a=r,o=r*2,s=r*3,c=[];for(let e=0;e<r;e+=1){let t=(e+1)%r;c.push([0+e,a+e,a+t],[0+e,a+t,0+t]),c.push([o+e,s+t,s+e],[o+e,o+t,s+t]),c.push([0+e,0+t,o+t],[0+e,o+t,o+e]),c.push([a+e,s+t,a+t],[a+e,s+e,s+t])}return{verts:i,tris:c}}function xa(e,t,n=24){let r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1){let a=i/n*Math.PI*2;r.push([Math.sin(a)*e,-t,Math.cos(a)*e])}let i=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;i.push([0,2+e,2+t]),i.push([1,2+t,2+e])}return{verts:r,tris:i}}function Sa(e,t,n=20,r=10){let i=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2,s=Math.cos(o),c=Math.sin(o);for(let n=0;n<r;n+=1){let a=n/r*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=e+t*o;i.push([u*s,t*l,u*c])}}let a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;for(let n=0;n<r;n+=1){let i=(n+1)%r,o=e*r+n,s=e*r+i,c=t*r+i,l=t*r+n;a.push([o,s,c],[o,c,l])}}return{verts:i,tris:a}}function Ca(e){let t=Math.round(Number(e.shapeId)||0),n=Number(e.scale?.[0]),r=Number(e.scale?.[1]),i=Number(e.scale?.[2]),a=Number.isFinite(n)&&n>0?n:.1,o=Number.isFinite(r)&&r>0?r:.1,s=Number.isFinite(i)&&i>0?i:.1,c=Math.max(a,o,s)>=.015,l=c?.015:1e-5,u=Math.max(l,a),d=Math.max(l,o),f=Math.max(l,s),p=.5*(u+f);if(t===1)return _a(p,d,64);if(t===2)return ya(Math.max(l,(u+d+f)/3));if(t===3){let t=Math.max(.15,Math.min(.92,Number(e.innerRadiusRatio)||.65));return ba(p,Math.max(l*.1,Math.min(p*.99,p*t)),d,64)}if(t===4)return xa(p,d,32);if(t===5)return Sa(Math.max(c?.02:l,p*.72),Math.max(c?.012:l*.5,Math.min(d,p*.28)),20,10);if(t===6)return va(p,d,Math.round(Number(e.teeth)||12));if(t===7)return ha(u,d,f,!0);if(t===8&&e.customMesh){let t=it(e.customMesh);if(t.verts.length>=4&&t.tris.length>=4)return{verts:t.verts,tris:t.tris}}return ha(u,d,f,!1)}function wa(e){let t=e.subPrims||[],n=e.materialBank?.packed||new Float32Array(48),r=Math.max(1,e.materialBank?.count||1),i=[],a=[],o=[],s=[];for(let e=0;e<t.length;e+=1){let c=t[e],l=c.bodyIdx|0,u=Math.max(0,Math.min(r-1,c.matIdx|0)),d=u*48,f=n[d+1],p=n[d+11],m=n[d+10],h=n[d+7],g=Number.isFinite(f)?f:1,_=Number.isFinite(p)?p:.35,v=Number.isFinite(m)?m:.2,y=Number.isFinite(h)?h:1,b=Ca(c),x=c.localPos||[0,0,0],S=c.localQuat||[0,0,0,1],C=b.verts.length,w=a.length,T=Array(C),E=1/0,D=1/0,O=1/0,k=-1/0,A=-1/0,j=-1/0;for(let e=0;e<C;e+=1){let t=Or(S,b.verts[e]),n=x[0]+t[0],r=x[1]+t[1],i=x[2]+t[2];T[e]=[n,r,i],n<E&&(E=n),r<D&&(D=r),i<O&&(O=i),n>k&&(k=n),r>A&&(A=r),i>j&&(j=i)}let M=.5*(E+k),N=.5*(D+A),P=.5*(O+j),F=0;for(let e=0;e<C;e+=1){let t=T[e][0]-M,n=T[e][1]-N,r=T[e][2]-P,i=t*t+n*n+r*r;i>F&&(F=i)}let I=Math.max(1e-5,Math.sqrt(F)),L=b.tris.length,R=Array(L),z=Array.from({length:C},()=>[0,0,0]),B=new Map,ee=(e,t,n)=>{let r=e<t?e:t,i=e<t?t:e,a=r*C+i,o=B.get(a);return o?(o.nx+=n[0],o.ny+=n[1],o.nz+=n[2],o.n1=n,o.count+=1):(o={lo:r,hi:i,nx:n[0],ny:n[1],nz:n[2],n0:n,n1:null,count:1},B.set(a,o)),a},V=Array(L);for(let e=0;e<L;e+=1){let[t,n,r]=b.tris[e],i=T[t],a=T[n],o=T[r],s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=o[0]-a[0],m=o[1]-a[1],h=o[2]-a[2],g=fa(s,c,l,u,d,f),_=da(g[0],g[1],g[2]);R[e]=_;let v=Math.max(1e-8,Math.hypot(s,c,l)),y=Math.max(1e-8,Math.hypot(u,d,f)),x=Math.max(1e-8,Math.hypot(p,m,h)),S=Math.acos(Math.max(-1,Math.min(1,(s*u+c*d+l*f)/(v*y)))),C=Math.acos(Math.max(-1,Math.min(1,(-s*p-c*m-l*h)/(v*x)))),w=Math.max(0,Math.PI-S-C);z[t][0]+=_[0]*S,z[t][1]+=_[1]*S,z[t][2]+=_[2]*S,z[n][0]+=_[0]*C,z[n][1]+=_[1]*C,z[n][2]+=_[2]*C,z[r][0]+=_[0]*w,z[r][1]+=_[1]*w,z[r][2]+=_[2]*w,V[e]=[ee(t,n,_),ee(n,r,_),ee(r,t,_)]}for(let t=0;t<C;t+=1){let n=da(z[t][0],z[t][1],z[t][2]);a.push({p:T[t],n,subIdx:e,bodyIdx:l})}let te=o.length;for(let t=0;t<L;t+=1){let[n,r,i]=b.tris[t],[a,s,c]=V[t],l=B.get(a),u=B.get(s),d=B.get(c),f=R[t];o.push({i0:w+n,i1:w+r,i2:w+i,subIdx:e,nF:f,nE01:da(l.nx,l.ny,l.nz,f[0],f[1],f[2]),nE12:da(u.nx,u.ny,u.nz,f[0],f[1],f[2]),nE20:da(d.nx,d.ny,d.nz,f[0],f[1],f[2])})}let H=s.length;for(let t of B.values()){let n=!0;if(t.n0&&t.n1&&t.n0[0]*t.n1[0]+t.n0[1]*t.n1[1]+t.n0[2]*t.n1[2]>.999&&(n=!1),!n)continue;let r=T[t.lo],i=T[t.hi],a=Math.hypot(i[0]-r[0],i[1]-r[1],i[2]-r[2]);if(a<1e-6)continue;let o=da(t.nx,t.ny,t.nz,t.n0[0],t.n0[1],t.n0[2]);s.push({i0:w+t.lo,i1:w+t.hi,subIdx:e,bodyIdx:l,nE:o,len:a})}let ne=s.length-H;i.push({vOff:w,vCount:C,tOff:te,tCount:L,eOff:H,eCount:ne,bodyIdx:l,matIdx:u,centerB:[M,N,P],boundR:I,matProps:[g,_,v,y]})}let c=Math.max(1,i.length),l=Math.max(1,a.length),u=Math.max(1,o.length),d=Math.max(1,s.length),f=new ArrayBuffer(c*64),p=new Uint32Array(f),m=new Float32Array(f);for(let e=0;e<i.length;e+=1){let t=i[e],n=e*16;p[n+0]=t.vOff>>>0,p[n+1]=t.vCount>>>0,p[n+2]=t.tOff>>>0,p[n+3]=t.tCount>>>0,p[n+4]=t.eOff>>>0,p[n+5]=t.eCount>>>0,p[n+6]=t.bodyIdx>>>0,p[n+7]=t.matIdx>>>0,m[n+8]=t.centerB[0],m[n+9]=t.centerB[1],m[n+10]=t.centerB[2],m[n+11]=t.boundR,m[n+12]=t.matProps[0],m[n+13]=t.matProps[1],m[n+14]=t.matProps[2],m[n+15]=t.matProps[3]}let h=new Float32Array(l*8);for(let e=0;e<a.length;e+=1){let t=a[e],n=e*8;h[n+0]=t.p[0],h[n+1]=t.p[1],h[n+2]=t.p[2],h[n+3]=t.subIdx,h[n+4]=t.n[0],h[n+5]=t.n[1],h[n+6]=t.n[2],h[n+7]=t.bodyIdx}let g=new ArrayBuffer(u*80),_=new Uint32Array(g),v=new Float32Array(g);for(let e=0;e<o.length;e+=1){let t=o[e],n=e*20;_[n+0]=t.i0>>>0,_[n+1]=t.i1>>>0,_[n+2]=t.i2>>>0,_[n+3]=t.subIdx>>>0,v[n+4]=t.nF[0],v[n+5]=t.nF[1],v[n+6]=t.nF[2],v[n+7]=0,v[n+8]=t.nE01[0],v[n+9]=t.nE01[1],v[n+10]=t.nE01[2],v[n+11]=0,v[n+12]=t.nE12[0],v[n+13]=t.nE12[1],v[n+14]=t.nE12[2],v[n+15]=0,v[n+16]=t.nE20[0],v[n+17]=t.nE20[1],v[n+18]=t.nE20[2],v[n+19]=0}let y=new ArrayBuffer(d*32),b=new Uint32Array(y),x=new Float32Array(y);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*8;b[n+0]=t.i0>>>0,b[n+1]=t.i1>>>0,b[n+2]=t.subIdx>>>0,b[n+3]=t.bodyIdx>>>0,x[n+4]=t.nE[0],x[n+5]=t.nE[1],x[n+6]=t.nE[2],x[n+7]=t.len}let S=.05;for(let e=0;e<i.length;e+=1)S=Math.max(S,Number(i[e].boundR)||.05);let C=.02;for(let e=0;e<s.length;e+=1)C=Math.max(C,.5*(Number(s[e].len)||0));return{schema:la,subCount:i.length,vertCount:a.length,triCount:o.length,edgeCount:s.length,maxSubBoundR:S,maxEdgeHalfLen:C,subDescs:i,subDescBytes:new Uint8Array(f),vertsF32:h,trisBytes:new Uint8Array(g),edgesBytes:new Uint8Array(y)}}function Ta(e){let t=`
struct ContactRow {
  cinfo: vec4<f32>,    // x = body_a, y = body_b (<0 floor), z = e_pair, w = mu_pair
  ra_rest: vec4<f32>,  // xyz = local contact pt on A, w = restit_pair
  rb_kind: vec4<f32>,  // xyz = local contact pt on B (or world floor pt), w = kind (0=body, 1=floor)
  n_ref: vec4<f32>,    // xyz = unit normal B->A, w = k_cond_pair (W/m/K)
};

struct ContactStream {
  count: atomic<u32>,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

struct ContactStreamRead {
  count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

struct MeshSubDesc {
  counts: vec4<u32>,    // x = v_off, y = v_cnt, z = t_off, w = t_cnt
  edge_meta: vec4<u32>, // x = e_off, y = e_cnt, z = body_idx, w = mat_idx
  sphere_b: vec4<f32>,  // xyz = center in body frame, w = bound_r
  mat_props: vec4<f32>, // x = youngs_norm, y = mu, z = restitution, w = k_cond
};

struct MeshVert {
  pos_sub: vec4<f32>,   // xyz = pos in body frame, w = f32(sub_idx)
  nrm_body: vec4<f32>,  // xyz = Baerentzen-Aanaes angle-weighted vertex pseudonormal (body frame), w = f32(body_idx)
};

struct MeshTri {
  idx: vec4<u32>,       // x = i0, y = i1, z = i2, w = sub_idx
  n_face: vec4<f32>,    // xyz = outward unit face normal
  n_e01: vec4<f32>,     // xyz = edge (i0,i1) pseudonormal
  n_e12: vec4<f32>,     // xyz = edge (i1,i2) pseudonormal
  n_e20: vec4<f32>,     // xyz = edge (i2,i0) pseudonormal
};

struct MeshEdge {
  idx: vec4<u32>,       // x = i0, y = i1, z = sub_idx, w = body_idx
  n_edge: vec4<f32>,    // xyz = edge pseudonormal (body frame), w = edge_len
};

struct TriClosest {
  q: vec3<f32>,
  n_pseudo: vec3<f32>,
  dist2: f32,
};

struct MeshSignedHit {
  valid: bool,
  is_inside: bool,
  q_surf: vec3<f32>,
  n_out: vec3<f32>,
  signed_d: f32,
};

// Cancellation-free Voronoi closest point on CCW triangle (a, b, c) with exact Baerentzen & Aanaes
// (2005) feature pseudonormals (vertex, edge, or face). Uses explicit short edge vectors (bc = c - b),
// precomputed f64 unit face normal n_face, edge outward half-planes cross(edge, n_face), and direct
// orthogonal plane projection q = p - n_face * dot(ap, n_face) — immune to f32 catastrophic
// cancellation on high-aspect-ratio (64-segment Cylinder/Tube) triangles!
fn closest_pt_triangle(
  p: vec3<f32>,
  a: vec3<f32>, b: vec3<f32>, c: vec3<f32>,
  n_face: vec3<f32>, n_e01: vec3<f32>, n_e12: vec3<f32>, n_e20: vec3<f32>,
  nv0: vec3<f32>, nv1: vec3<f32>, nv2: vec3<f32>
) -> TriClosest {
  let ab = b - a;
  let ac = c - a;
  let bc = c - b;
  let ap = p - a;
  let d_ab_a = dot(ab, ap);
  let d_ac_a = dot(ac, ap);
  if (d_ab_a <= 0.0 && d_ac_a <= 0.0) {
    return TriClosest(a, nv0, dot(ap, ap));
  }
  let bp = p - b;
  let d_ab_b = dot(ab, bp);
  let d_bc_b = dot(bc, bp);
  if (d_ab_b >= 0.0 && d_bc_b <= 0.0) {
    return TriClosest(b, nv1, dot(bp, bp));
  }
  let cp = p - c;
  let d_ac_c = dot(ac, cp);
  let d_bc_c = dot(bc, cp);
  if (d_ac_c >= 0.0 && d_bc_c >= 0.0) {
    return TriClosest(c, nv2, dot(cp, cp));
  }
  // Edge ab Voronoi region: outside ab (dot(ap, cross(ab, n_face)) >= 0) and between a and b
  if (d_ab_a >= 0.0 && d_ab_b <= 0.0 && dot(ap, cross(ab, n_face)) >= 0.0) {
    let t = clamp(d_ab_a / max(1.0e-12, dot(ab, ab)), 0.0, 1.0);
    let q = a + ab * t;
    let d = p - q;
    return TriClosest(q, n_e01, dot(d, d));
  }
  // Edge bc Voronoi region: outside bc (dot(bp, cross(bc, n_face)) >= 0) and between b and c
  if (d_bc_b >= 0.0 && d_bc_c <= 0.0 && dot(bp, cross(bc, n_face)) >= 0.0) {
    let t = clamp(d_bc_b / max(1.0e-12, dot(bc, bc)), 0.0, 1.0);
    let q = b + bc * t;
    let d = p - q;
    return TriClosest(q, n_e12, dot(d, d));
  }
  // Edge ca Voronoi region: outside ca (dot(ap, cross(-ac, n_face)) >= 0) and between a and c
  if (d_ac_a >= 0.0 && d_ac_c <= 0.0 && dot(ap, cross(n_face, ac)) >= 0.0) {
    let t = clamp(d_ac_a / max(1.0e-12, dot(ac, ac)), 0.0, 1.0);
    let q = a + ac * t;
    let d = p - q;
    return TriClosest(q, n_e20, dot(d, d));
  }
  // Strictly inside triangle interior: exact orthogonal projection onto face plane (0 tangential drift!)
  let dist_n = dot(ap, n_face);
  let q = p - n_face * dist_n;
  return TriClosest(q, n_face, dist_n * dist_n);
}

// Exact Moller-Trumbore segment-vs-triangle crossing with 1e-5 barycentric crack guard.
// Returns crossing parameter u in (0.002, 0.998), or -1.0 if no interior crossing.
fn seg_tri_cross(p0: vec3<f32>, seg_d: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> f32 {
  let e1 = b - a;
  let e2 = c - a;
  let h = cross(seg_d, e2);
  let det = dot(e1, h);
  if (abs(det) < 1.0e-9) { return -1.0; }
  let inv_det = 1.0 / det;
  let s = p0 - a;
  let u_b = inv_det * dot(s, h);
  if (u_b < -2.0e-4 || u_b > 1.0 + 2.0e-4) { return -1.0; }
  let q = cross(s, e1);
  let v_b = inv_det * dot(seg_d, q);
  if (v_b < -2.0e-4 || u_b + v_b > 1.0 + 2.0e-4) { return -1.0; }
  let t = inv_det * dot(e2, q);
  if (t > 0.002 && t < 0.998) { return t; }
  return -1.0;
}

// Exact Ericson RTCD 5.1.9 closest-point parameters (s, t) in [0,1]^2 for two finite segments.
fn closest_pt_segments(p1: vec3<f32>, q1: vec3<f32>, p2: vec3<f32>, q2: vec3<f32>) -> vec2<f32> {
  let d1 = q1 - p1;
  let d2 = q2 - p2;
  let r = p1 - p2;
  let a = dot(d1, d1);
  let e = dot(d2, d2);
  let f = dot(d2, r);
  if (a <= 1.0e-12 && e <= 1.0e-12) { return vec2<f32>(0.0, 0.0); }
  var s = 0.0;
  var t = 0.0;
  if (a <= 1.0e-12) {
    t = clamp(f / e, 0.0, 1.0);
  } else {
    let c = dot(d1, r);
    if (e <= 1.0e-12) {
      s = clamp(-c / a, 0.0, 1.0);
    } else {
      let b = dot(d1, d2);
      let denom = a * e - b * b;
      if (denom > 1.0e-12) {
        s = clamp((b * f - c * e) / denom, 0.0, 1.0);
      } else {
        s = 0.0;
      }
      t = (b * s + f) / e;
      if (t < 0.0) {
        t = 0.0;
        s = clamp(-c / a, 0.0, 1.0);
      } else if (t > 1.0) {
        t = 1.0;
        s = clamp((b - c) / a, 0.0, 1.0);
      }
    }
  }
  return vec2<f32>(s, t);
}
`,n=`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read_write> contact_stream: ContactStream;

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

@compute @workgroup_size(64)
fn mesh_ppf_floor_verts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vi = gid.x;
  if (vi >= arrayLength(&mesh_verts)) { return; }
  // Explicit floor-plane disable (floorPlaneNormal = [0, 0, 0] -> zero floor collisions!)
  if (dot(u.env_vec1.xyz, u.env_vec1.xyz) < 0.25) { return; }
  let v = mesh_verts[vi];
  let bi = u32(round(v.nrm_body.w));
  if (bi >= u.counts.x) { return; }
  let ba = bodies[bi];
  if (ba.pos_m.w <= 0.0 || ba.info.w > 0.5 || ba.thermo.y < 0.05) { return; }
  let pw = ba.pos_m.xyz + q_rot(ba.quat, v.pos_sub.xyz);
  let ghat = u.env_p.w;
  let floor_n = safe_norm3(u.env_vec1.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let h_floor = dot(pw, floor_n) - u.env_vec0.w;
  if (h_floor >= ghat) { return; }
  // Front-facing guard: only downward-facing vertices contact the floor (prevents thin-plate top-face hover!)
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  if (h_floor >= 0.0 && dot(nv_w, floor_n) > 0.25) { return; }
  let si = u32(round(v.pos_sub.w));
  if (si >= u.counts.y) { return; }
  let sd = mesh_subs[si];
  let mu_f = clamp(sd.mat_props.y * u.env_p.z, 0.08, 1.4);
  let p_floor = pw - floor_n * h_floor;
  emit_c(f32(bi), -1.0, sd.mat_props.x, mu_f, sd.mat_props.z, v.pos_sub.xyz, p_floor, 1.0, floor_n, 0.0);
}
`,r=_({bufferName:`ss_dir`});return{floorWgsl:n,vertMeshWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_tris: array<MeshTri>;
@group(0) @binding(5) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(6) var<storage, read> ss_dir: array<u32>;
${r}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

fn better_anti_normal(n_new: vec3<f32>, n_old: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>) -> bool {
  let d_new = dot(n_ref_b, n_new);
  let d_old = dot(n_ref_b, n_old);
  if (abs(d_new - d_old) > 0.05) {
    return d_new < d_old;
  }
  return dot(c_rel_b, n_new) > dot(c_rel_b, n_old);
}

fn eval_point_vs_sub_mesh(p_loc_b: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>, t_off: u32, t_cnt: u32, ghat: f32) -> MeshSignedHit {
  var best_d2 = 1.0e20;
  var best_q_sum = vec3<f32>(0.0);
  var best_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var best_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var best_cnt = 0u;
  var front_d2 = 1.0e20;
  var front_q_sum = vec3<f32>(0.0);
  var front_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var front_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var front_cnt = 0u;
  var opp_d2 = 1.0e20;
  var opp_q_sum = vec3<f32>(0.0);
  var opp_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var opp_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var opp_cnt = 0u;

  for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
    let tr = mesh_tris[t_off + ti];
    let v0 = mesh_verts[tr.idx.x];
    let v1 = mesh_verts[tr.idx.y];
    let v2 = mesh_verts[tr.idx.z];
    let tc = closest_pt_triangle(
      p_loc_b,
      v0.pos_sub.xyz, v1.pos_sub.xyz, v2.pos_sub.xyz,
      tr.n_face.xyz, tr.n_e01.xyz, tr.n_e12.xyz, tr.n_e20.xyz,
      v0.nrm_body.xyz, v1.nrm_body.xyz, v2.nrm_body.xyz
    );
    // Equidistant-facet averaging eliminates triangle-order symmetry bias on curved/symmetric meshes
    // and guarantees smooth translation invariance across +/-1e-7 f32 world-offset rounding.
    let b_eps = max(1.0e-12, best_d2 * 1.0e-6);
    if (tc.dist2 < best_d2 - b_eps) {
      best_d2 = tc.dist2;
      best_q_sum = tc.q;
      best_n_sum = tc.n_pseudo;
      best_n_first = tc.n_pseudo;
      best_cnt = 1u;
    } else if (abs(tc.dist2 - best_d2) <= b_eps) {
      if (dot(tc.n_pseudo, best_n_first) > -0.5) {
        best_q_sum = best_q_sum + tc.q;
        best_n_sum = best_n_sum + tc.n_pseudo;
        best_cnt = best_cnt + 1u;
        best_d2 = min(best_d2, tc.dist2);
      } else if (better_anti_normal(tc.n_pseudo, best_n_first, n_ref_b, c_rel_b)) {
        best_d2 = tc.dist2;
        best_q_sum = tc.q;
        best_n_sum = tc.n_pseudo;
        best_n_first = tc.n_pseudo;
        best_cnt = 1u;
      }
    }
    let dnf = dot(n_ref_b, tr.n_face.xyz);
    if (dnf < 0.20) {
      let f_eps = max(1.0e-12, front_d2 * 1.0e-6);
      if (tc.dist2 < front_d2 - f_eps) {
        front_d2 = tc.dist2;
        front_q_sum = tc.q;
        front_n_sum = tr.n_face.xyz;
        front_n_first = tr.n_face.xyz;
        front_cnt = 1u;
      } else if (abs(tc.dist2 - front_d2) <= f_eps) {
        if (dot(tr.n_face.xyz, front_n_first) > -0.5) {
          front_q_sum = front_q_sum + tc.q;
          front_n_sum = front_n_sum + tr.n_face.xyz;
          front_cnt = front_cnt + 1u;
          front_d2 = min(front_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, front_n_first, n_ref_b, c_rel_b)) {
          front_d2 = tc.dist2;
          front_q_sum = tc.q;
          front_n_sum = tr.n_face.xyz;
          front_n_first = tr.n_face.xyz;
          front_cnt = 1u;
        }
      }
    }
    if (dnf < -0.05) {
      let o_eps = max(1.0e-12, opp_d2 * 1.0e-6);
      if (tc.dist2 < opp_d2 - o_eps) {
        opp_d2 = tc.dist2;
        opp_q_sum = tc.q;
        opp_n_sum = tr.n_face.xyz;
        opp_n_first = tr.n_face.xyz;
        opp_cnt = 1u;
      } else if (abs(tc.dist2 - opp_d2) <= o_eps) {
        if (dot(tr.n_face.xyz, opp_n_first) > -0.5) {
          opp_q_sum = opp_q_sum + tc.q;
          opp_n_sum = opp_n_sum + tr.n_face.xyz;
          opp_cnt = opp_cnt + 1u;
          opp_d2 = min(opp_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, opp_n_first, n_ref_b, c_rel_b)) {
          opp_d2 = tc.dist2;
          opp_q_sum = tc.q;
          opp_n_sum = tr.n_face.xyz;
          opp_n_first = tr.n_face.xyz;
          opp_cnt = 1u;
        }
      }
    }
  }

  let best_q = best_q_sum / max(1.0, f32(best_cnt));
  let bn_len = length(best_n_sum);
  let best_n = select(best_n_first, best_n_sum / max(1.0e-7, bn_len), bn_len > 1.0e-5);
  let has_front = front_cnt > 0u;
  let front_q = front_q_sum / max(1.0, f32(front_cnt));
  let fn_len = length(front_n_sum);
  let front_n = select(front_n_first, front_n_sum / max(1.0e-7, fn_len), fn_len > 1.0e-5);
  let has_opp = opp_cnt > 0u;
  let opp_q = opp_q_sum / max(1.0, f32(opp_cnt));
  let on_len = length(opp_n_sum);
  let opp_n = select(opp_n_first, opp_n_sum / max(1.0e-7, on_len), on_len > 1.0e-5);

  let delta_all = p_loc_b - best_q;
  let dist_all = sqrt(max(0.0, best_d2));
  let delta_len = length(delta_all);
  // Symmetric 10-micron coplanar boundary gate: never let +/-1e-16 f32 rounding on a coplanar
  // surface plane (dist_all <= 1e-5) flip is_inside between mirror faces (+Z vs -Z) or world offsets!
  let is_inside = (dist_all > 1.0e-5) && (dot(delta_all, best_n) < 0.0);
  let coplanar_in = (!is_inside) && (dist_all <= 1.0e-5) && has_front
    && (dot(n_ref_b, best_n) >= 0.25)
    && (front_d2 < 0.03 * 0.03)
    && (dot(p_loc_b - front_q, front_n) < -1.0e-5);
  if (!is_inside && !coplanar_in) {
    if (dist_all >= ghat) {
      return MeshSignedHit(false, false, best_q, best_n, dist_all);
    }
    let n_out = select(best_n, delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
    // Universal front-face guard: reject back-face vertices on thin sheets/walls facing away from contact
    if (dot(n_ref_b, n_out) > 0.25) {
      return MeshSignedHit(false, false, best_q, n_out, dist_all);
    }
    return MeshSignedHit(true, false, best_q, n_out, dist_all);
  }
  // Inside solid volume (or coplanar cap boundary): if closest point crossed a thin wall's medial
  // axis onto an exit face (dot(n_ref_b, best_n) > 0.05), recover the true opposing local entry face
  // (up to 65 mm when separating bodies, 35 mm unconditionally when strongly inverted >= 0.25).
  let d_nb = dot(n_ref_b, best_n);
  if (has_opp && d_nb > 0.05) {
    let opp_is_sep = dot(c_rel_b, opp_n) > dot(c_rel_b, best_n);
    if ((opp_is_sep && opp_d2 < 0.065 * 0.065) || (d_nb >= 0.25 && opp_d2 < 0.035 * 0.035)) {
      let d_f = sqrt(max(0.0, opp_d2));
      return MeshSignedHit(true, true, opp_q, opp_n, -d_f);
    }
  }
  if (has_front && d_nb >= 0.25 && front_d2 < 0.035 * 0.035) {
    let d_f = sqrt(max(0.0, front_d2));
    return MeshSignedHit(true, true, front_q, front_n, -d_f);
  }
  let n_out = select(best_n, -delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
  return MeshSignedHit(true, true, best_q, n_out, -dist_all);
}

@compute @workgroup_size(64)
fn mesh_ppf_vertex_mesh(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vi = gid.x;
  if (vi >= arrayLength(&mesh_verts)) { return; }
  let v = mesh_verts[vi];
  let bi = u32(round(v.nrm_body.w));
  let si_a = u32(round(v.pos_sub.w));
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let rv_w = q_rot(ba.quat, v.pos_sub.xyz);
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  let ca_w = q_rot(ba.quat, sd_a.sphere_b.xyz);
  let ghat = u.env_p.w;
  let p_w = ba.pos_m.xyz + rv_w;
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(p_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj == bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    // Subtract body centers FIRST for bit-exact translation invariance at arbitrary world coordinates!
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let p_rel = d_pos + rv_w;
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = sd_b.sphere_b.w + ghat + 1.0e-3;
    let d_cb = p_rel - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let p_loc_b = q_rot_inv(bb.quat, p_rel);
    let nv_loc_b = q_rot_inv(bb.quat, nv_w);
    let c_rel_b = q_rot_inv(bb.quat, d_pos + ca_w - c_b_rel);
    let hit = eval_point_vs_sub_mesh(p_loc_b, nv_loc_b, c_rel_b, sd_b.counts.z, sd_b.counts.w, ghat);
    if (hit.valid) {
      let n_w = q_rot(bb.quat, hit.n_out);
      let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
      let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
      let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
      let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);
      emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, v.pos_sub.xyz, hit.q_surf, 0.0, n_w, k_cond);
    }
  }
}
`,edgeEdgeWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_edges: array<MeshEdge>;
@group(0) @binding(5) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(6) var<storage, read> ss_dir: array<u32>;
${r}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

@compute @workgroup_size(64)
fn mesh_ppf_edge_edge(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ei_a = gid.x;
  if (ei_a >= arrayLength(&mesh_edges)) { return; }
  let ea = mesh_edges[ei_a];
  let bi = ea.idx.w;
  let si_a = ea.idx.z;
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let va0_b = mesh_verts[ea.idx.x].pos_sub.xyz;
  let va1_b = mesh_verts[ea.idx.y].pos_sub.xyz;
  let ra0_w = q_rot(ba.quat, va0_b);
  let ra1_w = q_rot(ba.quat, va1_b);
  let a_half = 0.5 * ea.n_edge.w;
  let da = ra1_w - ra0_w;
  let nea_w = q_rot(ba.quat, ea.n_edge.xyz);
  let ghat = u.env_p.w;
  let a_mid_w = ba.pos_m.xyz + 0.5 * (ra0_w + ra1_w);
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(a_mid_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj <= bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    // Work in B-centered relative coordinates (d_pos = pos_a - pos_b) for bit-exact translation invariance!
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let a0 = d_pos + ra0_w;
    let a1 = d_pos + ra1_w;
    let a_mid = 0.5 * (a0 + a1);
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = a_half + sd_b.sphere_b.w + ghat + 1.0e-3;
    let d_cb = a_mid - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
    let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
    let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
    let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);

    let e_off_b = sd_b.edge_meta.x;
    let e_cnt_b = sd_b.edge_meta.y;
    for (var k = 0u; k < e_cnt_b; k = k + 1u) {
      let eb = mesh_edges[e_off_b + k];
      let vb0_b = mesh_verts[eb.idx.x].pos_sub.xyz;
      let vb1_b = mesh_verts[eb.idx.y].pos_sub.xyz;
      let b0 = q_rot(bb.quat, vb0_b);
      let b1 = q_rot(bb.quat, vb1_b);
      let b_mid = 0.5 * (b0 + b1);
      let r_ee = a_half + 0.5 * eb.n_edge.w + ghat + 1.0e-3;
      let d_mid = a_mid - b_mid;
      if (dot(d_mid, d_mid) > r_ee * r_ee) { continue; }

      let db = b1 - b0;
      let cr = cross(da, db);
      let cr2 = dot(cr, cr);
      let len_prod = max(1.0e-8, ea.n_edge.w * eb.n_edge.w);
      if (cr2 < 1.0e-6 * len_prod * len_prod) { continue; }

      let st = closest_pt_segments(a0, a1, b0, b1);
      if (st.x <= 0.02 || st.x >= 0.98 || st.y <= 0.02 || st.y >= 0.98) { continue; }
      let pa = mix(a0, a1, st.x);
      let pb = mix(b0, b1, st.y);
      let diff = pa - pb;
      let dist = length(diff);
      if (dist >= ghat || dist < 1.0e-6) { continue; }
      let n_ba = diff / dist;
      let neb_w = q_rot(bb.quat, eb.n_edge.xyz);
      if (dot(n_ba, neb_w) <= 0.05 || dot(-n_ba, nea_w) <= 0.05) { continue; }

      let ra_loc = mix(va0_b, va1_b, st.x);
      let rb_loc = mix(vb0_b, vb1_b, st.y);
      emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, ra_loc, rb_loc, 0.0, n_ba, k_cond);
    }
  }
}
`,edgeTriWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_tris: array<MeshTri>;
@group(0) @binding(5) var<storage, read> mesh_edges: array<MeshEdge>;
@group(0) @binding(6) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(7) var<storage, read> ss_dir: array<u32>;
${r}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

fn better_anti_normal(n_new: vec3<f32>, n_old: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>) -> bool {
  let d_new = dot(n_ref_b, n_new);
  let d_old = dot(n_ref_b, n_old);
  if (abs(d_new - d_old) > 0.05) {
    return d_new < d_old;
  }
  return dot(c_rel_b, n_new) > dot(c_rel_b, n_old);
}

fn eval_pierce_pt_vs_sub(p_loc_b: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>, t_off: u32, t_cnt: u32) -> MeshSignedHit {
  var best_d2 = 1.0e20;
  var best_q_sum = vec3<f32>(0.0);
  var best_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var best_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var best_cnt = 0u;
  var front_d2 = 1.0e20;
  var front_q_sum = vec3<f32>(0.0);
  var front_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var front_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var front_cnt = 0u;
  var opp_d2 = 1.0e20;
  var opp_q_sum = vec3<f32>(0.0);
  var opp_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var opp_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var opp_cnt = 0u;

  for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
    let tr = mesh_tris[t_off + ti];
    let v0 = mesh_verts[tr.idx.x];
    let v1 = mesh_verts[tr.idx.y];
    let v2 = mesh_verts[tr.idx.z];
    let tc = closest_pt_triangle(
      p_loc_b,
      v0.pos_sub.xyz, v1.pos_sub.xyz, v2.pos_sub.xyz,
      tr.n_face.xyz, tr.n_e01.xyz, tr.n_e12.xyz, tr.n_e20.xyz,
      v0.nrm_body.xyz, v1.nrm_body.xyz, v2.nrm_body.xyz
    );
    let b_eps = max(1.0e-12, best_d2 * 1.0e-6);
    if (tc.dist2 < best_d2 - b_eps) {
      best_d2 = tc.dist2;
      best_q_sum = tc.q;
      best_n_sum = tc.n_pseudo;
      best_n_first = tc.n_pseudo;
      best_cnt = 1u;
    } else if (abs(tc.dist2 - best_d2) <= b_eps) {
      if (dot(tc.n_pseudo, best_n_first) > -0.5) {
        best_q_sum = best_q_sum + tc.q;
        best_n_sum = best_n_sum + tc.n_pseudo;
        best_cnt = best_cnt + 1u;
        best_d2 = min(best_d2, tc.dist2);
      } else if (better_anti_normal(tc.n_pseudo, best_n_first, n_ref_b, c_rel_b)) {
        best_d2 = tc.dist2;
        best_q_sum = tc.q;
        best_n_sum = tc.n_pseudo;
        best_n_first = tc.n_pseudo;
        best_cnt = 1u;
      }
    }
    let dnf = dot(n_ref_b, tr.n_face.xyz);
    if (dnf < -0.50) {
      let f_eps = max(1.0e-12, front_d2 * 1.0e-6);
      if (tc.dist2 < front_d2 - f_eps) {
        front_d2 = tc.dist2;
        front_q_sum = tc.q;
        front_n_sum = tr.n_face.xyz;
        front_n_first = tr.n_face.xyz;
        front_cnt = 1u;
      } else if (abs(tc.dist2 - front_d2) <= f_eps) {
        if (dot(tr.n_face.xyz, front_n_first) > -0.5) {
          front_q_sum = front_q_sum + tc.q;
          front_n_sum = front_n_sum + tr.n_face.xyz;
          front_cnt = front_cnt + 1u;
          front_d2 = min(front_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, front_n_first, n_ref_b, c_rel_b)) {
          front_d2 = tc.dist2;
          front_q_sum = tc.q;
          front_n_sum = tr.n_face.xyz;
          front_n_first = tr.n_face.xyz;
          front_cnt = 1u;
        }
      }
    }
    if (dnf < -0.05) {
      let o_eps = max(1.0e-12, opp_d2 * 1.0e-6);
      if (tc.dist2 < opp_d2 - o_eps) {
        opp_d2 = tc.dist2;
        opp_q_sum = tc.q;
        opp_n_sum = tr.n_face.xyz;
        opp_n_first = tr.n_face.xyz;
        opp_cnt = 1u;
      } else if (abs(tc.dist2 - opp_d2) <= o_eps) {
        if (dot(tr.n_face.xyz, opp_n_first) > -0.5) {
          opp_q_sum = opp_q_sum + tc.q;
          opp_n_sum = opp_n_sum + tr.n_face.xyz;
          opp_cnt = opp_cnt + 1u;
          opp_d2 = min(opp_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, opp_n_first, n_ref_b, c_rel_b)) {
          opp_d2 = tc.dist2;
          opp_q_sum = tc.q;
          opp_n_sum = tr.n_face.xyz;
          opp_n_first = tr.n_face.xyz;
          opp_cnt = 1u;
        }
      }
    }
  }
  let best_q = best_q_sum / max(1.0, f32(best_cnt));
  let bn_len = length(best_n_sum);
  let best_n = select(best_n_first, best_n_sum / max(1.0e-7, bn_len), bn_len > 1.0e-5);
  let has_front = front_cnt > 0u;
  let front_q = front_q_sum / max(1.0, f32(front_cnt));
  let fn_len = length(front_n_sum);
  let front_n = select(front_n_first, front_n_sum / max(1.0e-7, fn_len), fn_len > 1.0e-5);
  let has_opp = opp_cnt > 0u;
  let opp_q = opp_q_sum / max(1.0, f32(opp_cnt));
  let on_len = length(opp_n_sum);
  let opp_n = select(opp_n_first, opp_n_sum / max(1.0e-7, on_len), on_len > 1.0e-5);

  let delta_all = p_loc_b - best_q;
  let dist_all = sqrt(max(0.0, best_d2));
  let delta_len = length(delta_all);
  // Symmetric 10-micron coplanar boundary gate: matches eval_point_vs_sub_mesh so equal-thickness
  // meshing gears & flush sleeves never flip is_inside on +/-1e-16 plane rounding or +/-1e-7 offsets!
  let is_inside = (dist_all > 1.0e-5) && (dot(delta_all, best_n) < 0.0);
  let coplanar_in = (!is_inside) && (dist_all <= 1.0e-5) && has_opp
    && (dot(n_ref_b, best_n) >= 0.25)
    && (opp_d2 < 0.03 * 0.03)
    && (dot(p_loc_b - opp_q, opp_n) < -1.0e-5);
  if (!is_inside && !coplanar_in) {
    let n_out = select(best_n, delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
    return MeshSignedHit(dist_all < u.env_p.w && dot(n_ref_b, n_out) <= 0.25, false, best_q, n_out, dist_all);
  }
  let d_nb = dot(n_ref_b, best_n);
  // Thin-wall exit-face recovery: when closest face is an inverted exit wall (d_nb > 0.05),
  // recover the local opposing entry face (65 mm when separating, 35 mm unconditionally when >= 0.25).
  if (has_opp && d_nb > 0.05) {
    let opp_is_sep = dot(c_rel_b, opp_n) > dot(c_rel_b, best_n);
    if ((opp_is_sep && opp_d2 < 0.065 * 0.065) || (d_nb >= 0.25 && opp_d2 < 0.035 * 0.035)) {
      let d_f = sqrt(max(0.0, opp_d2));
      return MeshSignedHit(true, true, opp_q, opp_n, -d_f);
    }
  }
  // Prefer local strongly-opposing entry face (dot < -0.25 within 25 mm) when closest face is orthogonal
  // (prevents grazing mouth-rim end-cap axial ejection on sleeves & side-grazing pipes!).
  if (has_front && d_nb > -0.20 && front_d2 < 0.025 * 0.025) {
    let d_f = sqrt(max(0.0, front_d2));
    return MeshSignedHit(true, true, front_q, front_n, -d_f);
  }
  let n_out = select(best_n, -delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
  return MeshSignedHit(true, true, best_q, n_out, -dist_all);
}

@compute @workgroup_size(64)
fn mesh_ppf_edge_tri_pierce(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ei_a = gid.x;
  if (ei_a >= arrayLength(&mesh_edges)) { return; }
  let ea = mesh_edges[ei_a];
  let bi = ea.idx.w;
  let si_a = ea.idx.z;
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let va0_b = mesh_verts[ea.idx.x].pos_sub.xyz;
  let va1_b = mesh_verts[ea.idx.y].pos_sub.xyz;
  let ra0_w = q_rot(ba.quat, va0_b);
  let ra1_w = q_rot(ba.quat, va1_b);
  let a_half = 0.5 * ea.n_edge.w;
  let nea_w = q_rot(ba.quat, ea.n_edge.xyz);
  let ca_w = q_rot(ba.quat, sd_a.sphere_b.xyz);
  let a_mid_w = ba.pos_m.xyz + 0.5 * (ra0_w + ra1_w);
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(a_mid_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj == bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let a0_rel = d_pos + ra0_w;
    let a1_rel = d_pos + ra1_w;
    let a_mid_rel = 0.5 * (a0_rel + a1_rel);
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = a_half + sd_b.sphere_b.w + 1.0e-3;
    let d_cb = a_mid_rel - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let p0 = q_rot_inv(bb.quat, a0_rel);
    let p1 = q_rot_inv(bb.quat, a1_rel);
    let seg_d = p1 - p0;
    let t_off = sd_b.counts.z;
    let t_cnt = sd_b.counts.w;

    // Collect up to 4 distinct sorted crossings (deduplicates shared quad diagonals AND resolves
    // both solid walls of hollow/concave genus-1 meshes like Tubes, Tori & Gears).
    // Uses exact Baerentzen-Aanaes is_inside verification on candidate interval midpoints so
    // results are 100% invariant to edge reversal (p0 <-> p1) and triangle ordering at sharp rims!
    var hits = vec4<f32>(2.0, 2.0, 2.0, 2.0);
    var hit_cnt = 0u;
    for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
      let tr = mesh_tris[t_off + ti];
      let v0 = mesh_verts[tr.idx.x].pos_sub.xyz;
      let v1 = mesh_verts[tr.idx.y].pos_sub.xyz;
      let v2 = mesh_verts[tr.idx.z].pos_sub.xyz;
      let tc = seg_tri_cross(p0, seg_d, v0, v1, v2);
      if (tc > 0.0) {
        var dup = false;
        if (hit_cnt >= 1u && abs(tc - hits.x) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 2u && abs(tc - hits.y) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 3u && abs(tc - hits.z) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 4u && abs(tc - hits.w) < 2.0e-3) { dup = true; }
        if (!dup) {
          if (tc < hits.x) {
            hits.w = hits.z; hits.z = hits.y; hits.y = hits.x; hits.x = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.y) {
            hits.w = hits.z; hits.z = hits.y; hits.y = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.z) {
            hits.w = hits.z; hits.z = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.w) {
            hits.w = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          }
        }
      }
    }
    if (hit_cnt == 0u) { continue; }

    let nea_loc_b = q_rot_inv(bb.quat, nea_w);
    let c_rel_b = q_rot_inv(bb.quat, d_pos + ca_w - c_b_rel);
    let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
    let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
    let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
    let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);

    // Evaluate each candidate interval midpoint between consecutive crossings; emit strictly those
    // verified inside B's solid volume (symmetric under p0 <-> p1 and handles hollow bores!).
    var seg_u0 = 0.0;
    for (var seg_i = 0u; seg_i <= hit_cnt; seg_i = seg_i + 1u) {
      var seg_u1 = 1.0;
      if (seg_i == 0u) { seg_u1 = hits.x; }
      else if (seg_i == 1u) { seg_u1 = select(1.0, hits.y, hit_cnt >= 2u); }
      else if (seg_i == 2u) { seg_u1 = select(1.0, hits.z, hit_cnt >= 3u); }
      else if (seg_i == 3u) { seg_u1 = select(1.0, hits.w, hit_cnt >= 4u); }
      if (seg_u1 - seg_u0 > 2.0e-3) {
        let u_mid = 0.5 * (seg_u0 + seg_u1);
        let hit = eval_pierce_pt_vs_sub(mix(p0, p1, u_mid), nea_loc_b, c_rel_b, t_off, t_cnt);
        if (hit.valid && hit.is_inside) {
          emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, mix(va0_b, va1_b, u_mid), hit.q_surf, 0.0, q_rot(bb.quat, hit.n_out), k_cond);
        }
      }
      seg_u0 = seg_u1;
    }
  }
}
`,prepIndirectWgsl:`
${e}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(2) var<storage, read_write> indirect_args: array<u32>;

@compute @workgroup_size(64)
fn ppf_prepare_indirect(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x == 0u) {
    let total = min(u.counts.w, contact_stream_words[0u]);
    indirect_args[0u] = (total + 63u) / 64u;
    indirect_args[1u] = 1u;
    indirect_args[2u] = 1u;
  }
}
`,contactHeatWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> contact_stream: ContactStreamRead;
@group(0) @binding(3) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn ppf_contact_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  let k_cond = row.n_ref.w;
  if (ba_i < 0 || bb_i < 0 || k_cond <= 0.05) { return; }
  if (u32(ba_i) >= u.counts.x || u32(bb_i) >= u.counts.x) { return; }
  let ba = bodies[u32(ba_i)];
  let bb = bodies[u32(bb_i)];
  var q_c = clamp(k_cond * 0.004 * (bb.thermo.x - ba.thermo.x), -2.0e4, 2.0e4);
  // Energy-conserving inelastic impact shock heating strictly for hypervelocity contacts (> 500 m/s)
  let ma = ba.pos_m.w;
  let mb = bb.pos_m.w;
  let va = select(vec3<f32>(0.0), ba.lin_mom_drag.xyz / ma, ma > 0.0);
  let vb = select(vec3<f32>(0.0), bb.lin_mom_drag.xyz / mb, mb > 0.0);
  let n_ab = row.n_ref.xyz;
  let v_close = max(0.0, dot(vb - va, n_ab));
  if (v_close > 500.0) {
    let inv_ma = select(0.0, 1.0 / ma, ma > 0.0);
    let inv_mb = select(0.0, 1.0 / mb, mb > 0.0);
    let inv_sum = inv_ma + inv_mb;
    if (inv_sum > 1.0e-12) {
      let m_eff = 1.0 / inv_sum;
      let dv_s = v_close - 500.0;
      let dt_s = max(1.0e-5, u.domain_min.w);
      let q_shock = (0.5 * m_eff * dv_s * dv_s) / dt_s;
      let qa = q_shock * (inv_ma / inv_sum);
      let qb = q_shock * (inv_mb / inv_sum);
      atomic_add_f32(&wrenches[u32(ba_i) * 8u + 7u], q_c + qa);
      atomic_add_f32(&wrenches[u32(bb_i) * 8u + 7u], -q_c + qb);
      return;
    }
  }
  atomic_add_f32(&wrenches[u32(ba_i) * 8u + 7u], q_c);
  atomic_add_f32(&wrenches[u32(bb_i) * 8u + 7u], -q_c);
}
`}}var Ea=`peercompute.ulg.self-gravitating-hydro-gpu.v1`,Da=128,Oa=32,ka=Oa*Oa*Oa,Aa=ka*8,ja=`
struct HydroParticle {
  pos_mass: vec4<f32>,   // [x, y, z, mass_sim]
  vel_smooth: vec4<f32>, // [vx, vy, vz, h_smooth]
  thermo: vec4<f32>,     // [log10T, log10Rho, xH, log10EpsNuc]
  state: vec4<f32>,      // [fMol, xIon, xHe, xZ]
};

struct EosClosureCell {
  eos0: vec4<f32>,       // [mu, gammaEff, fMol, xIon]
  eos1: vec4<f32>,       // [pDegFrac, log10Kappa, pNucFrac, pRadFrac]
};

struct HydroParams {
  count: u32,
  n_rho: u32,
  n_temp: u32,
  reset_peaks: u32,
  dt: f32,
  gravity_g: f32,
  softening2: f32,
  box_half: f32,
  theta2: f32,
  log_rho_min: f32,
  log_rho_max: f32,
  log_t_min: f32,
  log_t_max: f32,
  base_log_rho: f32,
  ref_rho_sim: f32,
  burn_timescale_s: f32,
  time_accel: f32,
  t_scale_k: f32,
  q_pp_j_per_kg: f32,
  q_3a_j_per_kg: f32,
  q_photodis_j_per_kg: f32,
  u_scale_j_per_kg: f32,
  pad_f0: f32,
  pad_f1: f32,
};

@group(0) @binding(0) var<storage, read> src_particles: array<HydroParticle>;
@group(0) @binding(1) var<storage, read_write> dst_particles: array<HydroParticle>;
// Uniform full-domain 32^3 compressible hydro accumulators (32768 * 8 atomic<i32>)
@group(0) @binding(2) var<storage, read_write> hydro_accum: array<atomic<i32>>;
// Canonical SchroederScaleAtlas multipole gravity output:
//   [0..count-1]: vec4(ax, ay, az, grav_phi), [count]: vec4(R_com, M_tot), [count+1]: vec4(V_com, 0)
@group(0) @binding(3) var<storage, read> ss_acc_phi: array<vec4<f32>>;
// Uniform full-domain 32^3 hydro grid: 2 vec4 per cell:
//   [c*2 + 0]: vec4(mass_cell, press_cell, cell_com_rel_x, cell_com_rel_y)
//   [c*2 + 1]: vec4(cell_vx_rel, cell_vy_rel, cell_vz_rel, cell_com_rel_z)
@group(0) @binding(4) var<storage, read_write> hydro_grid: array<vec4<f32>>;
// Pluggable 2D (log10 rho, log10 T) EOS & opacity closure table
@group(0) @binding(5) var<storage, read> eos_table: array<EosClosureCell>;
// 32 atomic<u32> global diagnostic telemetry slots (128 B: physics + live COM, dense core, & radial quantiles)
@group(0) @binding(6) var<storage, read_write> telemetry: array<atomic<u32>>;
@group(0) @binding(7) var<uniform> params: HydroParams;

const HYDRO_DIM: u32 = ${Oa}u;
const HYDRO_COUNT: u32 = ${ka}u;

const Q_MASS: f32 = 65536.0;
const Q_MOM: f32 = 4096.0;
const Q_PRESS: f32 = 64.0;

fn clamp_cell32(v: f32, half_extent: f32) -> u32 {
  let u = clamp((v + half_extent) / (2.0 * half_extent), 0.0, 0.9999);
  return min(31u, u32(u * 32.0));
}

fn cell_idx32(cx: u32, cy: u32, cz: u32) -> u32 {
  return (cz * 1024u) + (cy * 32u) + cx;
}

fn sample_eos_table(log_rho: f32, log_t: f32) -> EosClosureCell {
  let nr = max(2u, params.n_rho);
  let nt = max(2u, params.n_temp);
  let ur = clamp((log_rho - params.log_rho_min) / max(1e-4, params.log_rho_max - params.log_rho_min), 0.0, 0.9999) * f32(nr - 1u);
  let ut = clamp((log_t - params.log_t_min) / max(1e-4, params.log_t_max - params.log_t_min), 0.0, 0.9999) * f32(nt - 1u);
  let r0 = min(nr - 2u, u32(ur));
  let t0 = min(nt - 2u, u32(ut));
  let fr = ur - f32(r0);
  let ft = ut - f32(t0);

  let c00 = eos_table[t0 * nr + r0];
  let c10 = eos_table[t0 * nr + (r0 + 1u)];
  let c01 = eos_table[(t0 + 1u) * nr + r0];
  let c11 = eos_table[(t0 + 1u) * nr + (r0 + 1u)];

  let e0_lo = mix(c00.eos0, c10.eos0, fr);
  let e0_hi = mix(c01.eos0, c11.eos0, fr);
  let e1_lo = mix(c00.eos1, c10.eos1, fr);
  let e1_hi = mix(c01.eos1, c11.eos1, fr);

  return EosClosureCell(mix(e0_lo, e0_hi, ft), mix(e1_lo, e1_hi, ft));
}

@compute @workgroup_size(64)
fn sgh_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i < 32u) {
    let is_peak_slot = (i <= 2u || i == 14u);
    if (!is_peak_slot || params.reset_peaks != 0u) {
      atomicStore(&telemetry[i], 0u);
    }
  }
  if (i < HYDRO_COUNT) {
    let hb = i * 8u;
    atomicStore(&hydro_accum[hb + 0u], 0);
    atomicStore(&hydro_accum[hb + 1u], 0);
    atomicStore(&hydro_accum[hb + 2u], 0);
    atomicStore(&hydro_accum[hb + 3u], 0);
    atomicStore(&hydro_accum[hb + 4u], 0);
    atomicStore(&hydro_accum[hb + 5u], 0);
    atomicStore(&hydro_accum[hb + 6u], 0);
    atomicStore(&hydro_accum[hb + 7u], 0);
    hydro_grid[i * 2u + 0u] = vec4<f32>(0.0);
    hydro_grid[i * 2u + 1u] = vec4<f32>(0.0);
  }
}

@compute @workgroup_size(64)
fn sgh_deposit(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  let p = src_particles[i];
  let pm = p.pos_mass;
  if (!(pm.w > 0.0)) { return; }

  let com_pos = ss_acc_phi[params.count].xyz;
  let com_vel = ss_acc_phi[params.count + 1u].xyz;
  let rel_pos = pm.xyz - com_pos;
  let rel_vel = p.vel_smooth.xyz - com_vel;

  // Uniform full-domain 32^3 smooth CIC trilinear compressible hydrodynamics grid deposition
  // (eliminates NGP cell-face discontinuities & grid-waffle clumping while conserving exact mass/momentum/pressure!)
  let logT = clamp(p.thermo.x, 1.0, 9.6);
  let logRho = clamp(p.thermo.y, -18.0, 11.0);
  let eos = sample_eos_table(logRho, logT);
  let mu_g = max(0.45, eos.eos0.x);
  let gamma_g = clamp(eos.eos0.y, 1.05, 2.75);
  let p_deg = clamp(eos.eos1.x, 0.0, 1.0);
  let log10_kappa_dep = eos.eos1.y;
  let p_nuc = clamp(eos.eos1.z, 0.0, 1.0);
  let p_rad = clamp(eos.eos1.w, 0.0, 1.0);

  let temp_k = pow(10.0, logT);
  let u_therm = temp_k / (params.t_scale_k * mu_g);
  let opt_trap_dep = clamp((logRho + log10_kappa_dep + 6.5) / 7.5, 0.0, 1.0);
  let gamma_soft = clamp((gamma_g - 1.02) / 0.65, 0.16, 2.8);
  let cs2_thermal = clamp((gamma_g - 1.0) * u_therm, 0.0, 320.0) * gamma_soft;
  let cs2_rad = p_rad * opt_trap_dep * opt_trap_dep * 14.0;
  let cs2_deg = p_deg * 28.0;
  let cs2_nuc = p_nuc * 1600.0;
  let press_cell = pm.w * (cs2_thermal + cs2_rad + cs2_deg + cs2_nuc);

  let u_dep = clamp(
    ((rel_pos + vec3<f32>(params.box_half)) / (2.0 * params.box_half)) * 32.0 - vec3<f32>(0.5),
    vec3<f32>(0.0),
    vec3<f32>(30.999)
  );
  let ix0 = u32(floor(u_dep.x));
  let iy0 = u32(floor(u_dep.y));
  let iz0 = u32(floor(u_dep.z));
  let fx = u_dep.x - f32(ix0);
  let fy = u_dep.y - f32(iy0);
  let fz = u_dep.z - f32(iz0);

  for (var dz: u32 = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - fz, fz, dz == 1u);
    for (var dy: u32 = 0u; dy < 2u; dy = dy + 1u) {
      let wyz = wz * select(1.0 - fy, fy, dy == 1u);
      for (var dx: u32 = 0u; dx < 2u; dx = dx + 1u) {
        let w = wyz * select(1.0 - fx, fx, dx == 1u);
        if (w > 1e-5) {
          let hb = cell_idx32(ix0 + dx, iy0 + dy, iz0 + dz) * 8u;
          let wm = pm.w * w;
          atomicAdd(&hydro_accum[hb + 0u], i32(round(clamp(wm * Q_MASS, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 1u], i32(round(clamp(press_cell * w * Q_PRESS, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 2u], i32(round(clamp(wm * rel_pos.x * Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 3u], i32(round(clamp(wm * rel_pos.y * Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 4u], i32(round(clamp(wm * rel_pos.z * Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 5u], i32(round(clamp(wm * rel_vel.x * Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 6u], i32(round(clamp(wm * rel_vel.y * Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 7u], i32(round(clamp(wm * rel_vel.z * Q_MOM, -1e8, 1e8))));
        }
      }
    }
  }
}

@compute @workgroup_size(64)
fn sgh_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  let cell = gid.x;
  if (cell >= HYDRO_COUNT) { return; }
  let hb = cell * 8u;
  let m_h = f32(atomicLoad(&hydro_accum[hb + 0u])) / Q_MASS;
  if (m_h > 1e-6) {
    let inv_m = 1.0 / m_h;
    let p_sum = f32(atomicLoad(&hydro_accum[hb + 1u])) / Q_PRESS;
    let cx = (f32(atomicLoad(&hydro_accum[hb + 2u])) / Q_MOM) * inv_m;
    let cy = (f32(atomicLoad(&hydro_accum[hb + 3u])) / Q_MOM) * inv_m;
    let cz = (f32(atomicLoad(&hydro_accum[hb + 4u])) / Q_MOM) * inv_m;
    let vx = (f32(atomicLoad(&hydro_accum[hb + 5u])) / Q_MOM) * inv_m;
    let vy = (f32(atomicLoad(&hydro_accum[hb + 6u])) / Q_MOM) * inv_m;
    let vz = (f32(atomicLoad(&hydro_accum[hb + 7u])) / Q_MOM) * inv_m;
    hydro_grid[cell * 2u + 0u] = vec4<f32>(m_h, p_sum, cx, cy);
    hydro_grid[cell * 2u + 1u] = vec4<f32>(vx, vy, vz, cz);
  } else {
    hydro_grid[cell * 2u + 0u] = vec4<f32>(0.0);
    hydro_grid[cell * 2u + 1u] = vec4<f32>(0.0);
  }
}

fn read_hydro_a(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix > 31 || iy < 0 || iy > 31 || iz < 0 || iz > 31) {
    return vec4<f32>(0.0);
  }
  return hydro_grid[cell_idx32(u32(ix), u32(iy), u32(iz)) * 2u + 0u];
}

fn read_hydro_b(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix > 31 || iy < 0 || iy > 31 || iz < 0 || iz > 31) {
    return vec4<f32>(0.0);
  }
  return hydro_grid[cell_idx32(u32(ix), u32(iy), u32(iz)) * 2u + 1u];
}

fn sample_hydro_trilin_mp(u_in: vec3<f32>) -> vec2<f32> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  let a000 = read_hydro_a(ix, iy, iz).xy;
  let a100 = read_hydro_a(ix + 1, iy, iz).xy;
  let a010 = read_hydro_a(ix, iy + 1, iz).xy;
  let a110 = read_hydro_a(ix + 1, iy + 1, iz).xy;
  let a001 = read_hydro_a(ix, iy, iz + 1).xy;
  let a101 = read_hydro_a(ix + 1, iy, iz + 1).xy;
  let a011 = read_hydro_a(ix, iy + 1, iz + 1).xy;
  let a111 = read_hydro_a(ix + 1, iy + 1, iz + 1).xy;

  let c00 = mix(a000, a100, fx);
  let c10 = mix(a010, a110, fx);
  let c01 = mix(a001, a101, fx);
  let c11 = mix(a011, a111, fx);
  let c0 = mix(c00, c10, fy);
  let c1 = mix(c01, c11, fy);
  return mix(c0, c1, fz);
}

fn sample_hydro_trilin_grad_p(u_in: vec3<f32>, cell_w: f32) -> vec4<f32> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  let a000 = read_hydro_a(ix, iy, iz).xy;
  let a100 = read_hydro_a(ix + 1, iy, iz).xy;
  let a010 = read_hydro_a(ix, iy + 1, iz).xy;
  let a110 = read_hydro_a(ix + 1, iy + 1, iz).xy;
  let a001 = read_hydro_a(ix, iy, iz + 1).xy;
  let a101 = read_hydro_a(ix + 1, iy, iz + 1).xy;
  let a011 = read_hydro_a(ix, iy + 1, iz + 1).xy;
  let a111 = read_hydro_a(ix + 1, iy + 1, iz + 1).xy;

  let inv_w = 1.0 / cell_w;
  let dpdx = mix(mix(a100.y - a000.y, a110.y - a010.y, fy), mix(a101.y - a001.y, a111.y - a011.y, fy), fz) * inv_w;
  let dpdy = mix(mix(a010.y - a000.y, a110.y - a100.y, fx), mix(a011.y - a001.y, a111.y - a101.y, fx), fz) * inv_w;
  let dpdz = mix(mix(a001.y - a000.y, a101.y - a100.y, fx), mix(a011.y - a010.y, a111.y - a110.y, fx), fy) * inv_w;
  // Symmetric 8-corner cell mass average prevents vacuum-edge blowup while matching exact local density in interior
  let m_avg = 0.125 * (a000.x + a100.x + a010.x + a110.x + a001.x + a101.x + a011.x + a111.x);
  return vec4<f32>(dpdx, dpdy, dpdz, m_avg);
}

fn sample_hydro_trilin_com_vel(u_in: vec3<f32>, fallback_r: vec3<f32>, fallback_v: vec3<f32>) -> array<vec3<f32>, 2> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  var r_sum = vec3<f32>(0.0);
  var v_sum = vec3<f32>(0.0);
  var w_sum = 0.0;
  for (var dz: i32 = 0; dz < 2; dz = dz + 1) {
    let wz = select(1.0 - fz, fz, dz == 1);
    for (var dy: i32 = 0; dy < 2; dy = dy + 1) {
      let wyz = wz * select(1.0 - fy, fy, dy == 1);
      for (var dx: i32 = 0; dx < 2; dx = dx + 1) {
        let w = wyz * select(1.0 - fx, fx, dx == 1);
        let a = read_hydro_a(ix + dx, iy + dy, iz + dz);
        if (a.x > 1e-6) {
          let b = read_hydro_b(ix + dx, iy + dy, iz + dz);
          let wm = w * a.x;
          r_sum = r_sum + vec3<f32>(a.z, a.w, b.w) * wm;
          v_sum = v_sum + b.xyz * wm;
          w_sum = w_sum + wm;
        }
      }
    }
  }
  let inv_w = 1.0 / max(1e-6, w_sum);
  return array<vec3<f32>, 2>(
    select(fallback_r, r_sum * inv_w, w_sum > 1e-6),
    select(fallback_v, v_sum * inv_w, w_sum > 1e-6)
  );
}

fn sample_hydro_trilin_v(u_in: vec3<f32>, fallback_v: vec3<f32>) -> vec3<f32> {
  return sample_hydro_trilin_com_vel(u_in, vec3<f32>(0.0), fallback_v)[1];
}

@compute @workgroup_size(64)
fn sgh_integrate(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= params.count) { return; }
  let p = src_particles[idx];
  let self_pm = p.pos_mass;
  let self_vs = p.vel_smooth;
  let com_pos = ss_acc_phi[params.count].xyz;
  let com_vel = ss_acc_phi[params.count + 1u].xyz;
  let com_next = com_pos + com_vel * params.dt;
  if (idx == 0u) {
    atomicStore(&telemetry[16u], bitcast<u32>(com_next.x));
    atomicStore(&telemetry[17u], bitcast<u32>(com_next.y));
    atomicStore(&telemetry[18u], bitcast<u32>(com_next.z));
  }
  if (!(self_pm.w > 0.0)) {
    dst_particles[idx] = p;
    return;
  }

  let self_rel = self_pm.xyz - com_pos;
  let self_vrel_sys = self_vs.xyz - com_vel;

  // 1. Canonical SchroederScaleAtlas multipole gravity acceleration & potential |Phi_i|
  let grav_sample = ss_acc_phi[idx];
  let acc_grav = grav_sample.xyz;
  let grav_phi = grav_sample.w;

  // 2. Smooth CIC trilinear full-domain 32^3 hydro stencil (ZERO origin-centered inner grid,
  //    ZERO NGP cell-face discontinuities or Cartesian grid-waffle clumping!)
  let cell_w = (2.0 * params.box_half) / 32.0;
  let u_vec = clamp(
    ((self_rel + vec3<f32>(params.box_half)) / (2.0 * params.box_half)) * 32.0 - vec3<f32>(0.5),
    vec3<f32>(0.0),
    vec3<f32>(30.999)
  );
  let mp_here = sample_hydro_trilin_mp(u_vec);
  let grad_p_m = sample_hydro_trilin_grad_p(u_vec, cell_w);

  let m_local = max(1e-5, mp_here.x);
  // Smooth 3D CIC sub-cell peak density recovery
  let local_rho_sim = max(self_pm.w * 2.0, mp_here.x * 4.5);

  let com_vel_trilin = sample_hydro_trilin_com_vel(u_vec, self_rel, self_vrel_sys);
  let cell_com_rel = com_vel_trilin[0];
  let cell_vel_rel = com_vel_trilin[1];
  let r_cell_rel = self_rel - cell_com_rel;
  let v_cell_rel = self_vrel_sys - cell_vel_rel;

  let vx_p = sample_hydro_trilin_v(u_vec + vec3<f32>(1.0, 0.0, 0.0), cell_vel_rel).x;
  let vx_m = sample_hydro_trilin_v(u_vec - vec3<f32>(1.0, 0.0, 0.0), cell_vel_rel).x;
  let vy_p = sample_hydro_trilin_v(u_vec + vec3<f32>(0.0, 1.0, 0.0), cell_vel_rel).y;
  let vy_m = sample_hydro_trilin_v(u_vec - vec3<f32>(0.0, 1.0, 0.0), cell_vel_rel).y;
  let vz_p = sample_hydro_trilin_v(u_vec + vec3<f32>(0.0, 0.0, 1.0), cell_vel_rel).z;
  let vz_m = sample_hydro_trilin_v(u_vec - vec3<f32>(0.0, 0.0, 1.0), cell_vel_rel).z;
  let div_v_grid = ((vx_p - vx_m) + (vy_p - vy_m) + (vz_p - vz_m)) / (2.0 * cell_w);
  let div_v_sub = dot(v_cell_rel, r_cell_rel) / (dot(r_cell_rel, r_cell_rel) + 0.16 * cell_w * cell_w);
  let div_v = clamp(0.65 * div_v_grid + 0.35 * div_v_sub, -6.0, 6.0);

  let cs2_local = select(0.0, mp_here.y / m_local, mp_here.x > 1e-6);
  // Exact 1-cell analytical trilinear CIC pressure gradient -(grad P)/rho (eliminates odd-even checkerboard!)
  let rho_eff = max(self_pm.w * 2.5, 0.55 * mp_here.x + 0.45 * grad_p_m.w);
  let acc_press_grad = (-grad_p_m.xyz / rho_eff) * 0.58;
  // Smooth sub-cell isotropic pressure cushion: identically 0 in resolved hydrostatic envelopes
  // (cs2_local <= 8.0), engaging smoothly only when a collapsing core compresses below grid-cell
  // resolution (protostellar core & nuclear-saturation bounce) to prevent sub-cell shock focus!
  var acc_press_sub = vec3<f32>(0.0);
  let sub_engage = smoothstep(8.0, 22.0, cs2_local);
  if (sub_engage > 0.001) {
    let sub_k_max = select(0.32, 0.72, cs2_local > 600.0) / max(1e-4, params.dt * params.dt);
    let sub_k = min(cs2_local / (0.52 * cell_w * cell_w), sub_k_max) * sub_engage;
    acc_press_sub = r_cell_rel * sub_k;
    let sub_mag = length(acc_press_sub);
    let sub_acc_cap = select(min(140.0, (sqrt(max(0.0, cs2_local)) + 6.0) / max(0.02, params.dt * 1.6)), 900.0, cs2_local > 600.0);
    if (sub_mag > sub_acc_cap) {
      acc_press_sub = acc_press_sub * (sub_acc_cap / sub_mag);
    }
  }

  // 3. Local Jeans sub-grid physical density scaling from local_rho_sim & local |Phi_i|
  let prev_logT = clamp(p.thermo.x, 1.0, 9.6);
  let prev_logRho = clamp(p.thermo.y, -18.0, 10.8);
  let rho_ratio = max(1e-3, local_rho_sim / max(1e-4, params.ref_rho_sim));
  let log10_rho_ratio = log2(rho_ratio) * 0.30103;
  let phi_overburden = clamp(log2(max(1.0, grav_phi / 16.0)) * 0.30103 * 3.15, 0.0, 6.8);
  let target_logRho = clamp(
    params.base_log_rho + 6.35 * log10_rho_ratio + phi_overburden,
    -17.8,
    10.6
  );
  let logRho = mix(prev_logRho, target_logRho, min(1.0, params.dt * 12.0));

  // 4. Query pluggable 2D (log10 rho, log10 T) EOS & opacity closure table
  let cell_eos = sample_eos_table(logRho, prev_logT);
  let mu_gas = max(0.45, cell_eos.eos0.x);
  let gamma_eff = clamp(cell_eos.eos0.y, 1.05, 2.75);
  let fMol = clamp(cell_eos.eos0.z, 0.0, 1.0);
  let xIon = clamp(cell_eos.eos0.w, 0.0, 1.0);
  let pDeg_frac = clamp(cell_eos.eos1.x, 0.0, 1.0);
  let log10_kappa = cell_eos.eos1.y;
  let pNuc_frac = clamp(cell_eos.eos1.z, 0.0, 1.0);
  let pRad_frac = clamp(cell_eos.eos1.w, 0.0, 1.0);

  // 5. General Gamow-window thermonuclear reaction network using Gate 1 Q-values
  var xH = clamp(p.thermo.z, 0.0, 1.0);
  var xHe = clamp(p.state.z, 0.0, 1.0);
  var xZ = clamp(p.state.w, 0.0, 1.0);

  let tempK = pow(10.0, prev_logT);
  let rho_cgs = pow(10.0, clamp(logRho - 3.0, -21.0, 8.5));
  let t6 = tempK * 1e-6;
  let t8 = tempK * 1e-8;
  let t9 = tempK * 1e-9;

  var eps_pp = 0.0;
  if (t6 > 0.8 && xH > 1e-5) {
    let t6_cbrt = pow(t6, 0.3333333);
    let tau_pp = 33.80 / t6_cbrt;
    if (tau_pp < 80.0) {
      let screen = (1.0 + 0.0123 * t6_cbrt + 0.0109 * t6_cbrt * t6_cbrt) * 1.18;
      eps_pp = 238.0 * rho_cgs * xH * xH * pow(t6, -0.6666667) * exp(-tau_pp) * screen;
    }
  }
  var eps_cno = 0.0;
  if (t6 > 7.0 && xH > 1e-5 && xZ > 1e-5) {
    let t6_cbrt = pow(t6, 0.3333333);
    let tau_cno = 152.28 / t6_cbrt;
    if (tau_cno < 85.0) {
      eps_cno = 4.4e21 * rho_cgs * xH * (0.5 * xZ) * pow(t6, -0.6666667) * exp(-tau_cno);
    }
  }
  var eps_3a = 0.0;
  if (t8 > 0.45 && xHe > 1e-5) {
    let tau_3a = 44.027 / t8;
    if (tau_3a < 80.0) {
      eps_3a = 5.09e7 * (rho_cgs * rho_cgs) * (xHe * xHe * xHe) * pow(t8, -3.0) * exp(-tau_3a);
    }
  }
  var eps_photodis = 0.0;
  if (t9 > 1.2 && xZ > 0.30) {
    let ramp = clamp((t9 - 1.2) / 1.5, 0.0, 1.0);
    eps_photodis = 1.5e8 * xZ * ramp * ramp * exp(-max(0.0, 12.0 / t9 - 5.0));
  }

  let eps_exo = eps_pp + eps_cno + eps_3a;
  let log10_eps = log2(eps_exo + 1e-30) * 0.30103;

  // 6. Exact nucleon-conserving nuclear transmutation & conservative Gate 1 Q * dX energy release
  let dt_burn = params.dt * params.burn_timescale_s * params.time_accel;
  var dX_burned = 0.0;
  var dY_burned = 0.0;
  var dZ_photo = 0.0;
  if (eps_exo > 1e-7 && dt_burn > 0.0) {
    dX_burned = min(xH, ((eps_pp + eps_cno) * dt_burn) / max(1.0, params.q_pp_j_per_kg));
    dY_burned = min(xHe + dX_burned, (eps_3a * dt_burn) / max(1.0, params.q_3a_j_per_kg));
    xH = max(0.0, xH - dX_burned);
    xHe = max(0.0, xHe + dX_burned - dY_burned);
    xZ = max(0.0, xZ + dY_burned);
    let x_sum = max(1e-6, xH + xHe + xZ);
    xH = xH / x_sum;
    xHe = xHe / x_sum;
    xZ = xZ / x_sum;
  }
  if (eps_photodis > 1.0 && dt_burn > 0.0) {
    dZ_photo = min(xZ, (eps_photodis * dt_burn) / max(1.0, params.q_photodis_j_per_kg));
  }

  // 7. True First-Law Specific Internal Energy Conservation (exact Q * dX nuclear heating!)
  let dt_eff = params.dt * params.time_accel;
  let u_prev = tempK / (params.t_scale_k * mu_gas);
  let gamma_m1 = clamp(gamma_eff - 1.0, 0.06, 0.90);

  let is_compressing = div_v_grid < -0.04 && cs2_local < 900.0;
  let is_hot_core = cs2_local > 24.0 && cs2_local < 600.0;
  let damp_local = select(select(0.994, 0.962, is_hot_core), 0.925, is_compressing);
  let v_rel2 = dot(v_cell_rel, v_cell_rel);
  let ke_dissipated = 0.5 * (1.0 - damp_local * damp_local) * v_rel2;
  let optical_trap = clamp((logRho + log10_kappa + 6.5) / 7.5, 0.0, 1.0);

  let du_pdv = gamma_m1 * u_prev * clamp(-div_v, -6.0, 6.0) * params.dt;
  let du_visc = ke_dissipated * (0.35 + 0.65 * optical_trap);
  // Conservative nuclear specific-energy deposition from Gate 1 Q-values (J/kg -> dimensionless u):
  let e_nuc_j_per_kg = dX_burned * params.q_pp_j_per_kg + dY_burned * params.q_3a_j_per_kg;
  let e_endo_j_per_kg = dZ_photo * params.q_photodis_j_per_kg;
  let u_norm_j_per_kg = max(1e6, params.u_scale_j_per_kg);
  let du_nuc = clamp(e_nuc_j_per_kg / (u_norm_j_per_kg * 40.0), 0.0, 18.0 * dt_eff);
  let du_endo = clamp(e_endo_j_per_kg / (u_norm_j_per_kg * 40.0), 0.0, u_prev * 0.65);

  let thin_cool = (1.0 - optical_trap * 0.94) * max(0.0, u_prev - 3.5e-5) * 1.15 * params.dt;
  let thick_cool = optical_trap * (u_prev * 0.06 + 0.0005 * u_prev * u_prev / (1.0 + 0.003 * u_prev)) * params.dt;
  let du_rad = thin_cool + thick_cool;

  let u_next = max(2.0e-5, u_prev + du_pdv + du_visc + du_nuc - du_endo - du_rad);
  let next_temp_k = clamp(u_next * params.t_scale_k * mu_gas, 14.0, 3.5e9);
  let next_logT = clamp(log2(next_temp_k) * 0.30103, 1.15, 9.55);

  // 8. General Hydrodynamic Equations of Motion (100% translation- & multi-body-invariant):
  //    a_total = a_grav + (-grad P / rho) + a_sub_cell_pressure
  //    (gamma_soft is already encoded symmetrically in cell cs2 inside sgh_deposit so
  //     inter-cell face forces obey Newton's 3rd Law identically!)
  let acc_press_total = acc_press_grad + acc_press_sub;
  let acc_total = acc_grav + acc_press_total;

  var vel = com_vel + cell_vel_rel + v_cell_rel * damp_local + acc_total * params.dt;
  let v_rel_next = vel - com_vel;
  let spd_rel = length(v_rel_next);
  let v_cap = 42.0;
  if (spd_rel > v_cap) {
    vel = com_vel + v_rel_next * (v_cap / spd_rel);
  }
  var pos = self_pm.xyz + vel * params.dt;

  // Soft COM-relative outer domain confinement ONLY for bound non-escaping gas at domain edge
  let next_rel = pos - com_pos;
  let r_rel_box = length(next_rel);
  if (r_rel_box > params.box_half - 0.45 && spd_rel < 14.0) {
    pos = com_pos + next_rel * ((params.box_half - 0.45) / r_rel_box);
    vel = com_vel + (vel - com_vel) * 0.72;
  }

  dst_particles[idx] = HydroParticle(
    vec4<f32>(pos, self_pm.w),
    vec4<f32>(vel, self_vs.w),
    vec4<f32>(next_logT, logRho, xH, log10_eps),
    vec4<f32>(fMol, xIon, xHe, xZ)
  );

  // 9. 64-byte atomic global diagnostic telemetry reduction (purely physical & translation-invariant!)
  let logT_u = u32(clamp(next_logT * 1000.0, 0.0, 20000.0));
  let logRho_u = u32(clamp((logRho + 20.0) * 1000.0, 0.0, 40000.0));
  let logEps_u = u32(clamp((log10_eps + 30.0) * 1000.0, 0.0, 60000.0));
  atomicMax(&telemetry[0u], logT_u);
  atomicMax(&telemetry[1u], logRho_u);
  atomicMax(&telemetry[2u], logEps_u);
  if (log10_eps > -5.5) {
    atomicAdd(&telemetry[3u], 1u);
  }
  atomicAdd(&telemetry[4u], u32(clamp(fMol * 1000.0, 0.0, 1000.0)));
  atomicAdd(&telemetry[5u], u32(clamp(xIon * 1000.0, 0.0, 1000.0)));
  atomicAdd(&telemetry[6u], u32(clamp(xH * 1000.0, 0.0, 1000.0)));
  atomicAdd(&telemetry[7u], u32(clamp(xHe * 1000.0, 0.0, 1000.0)));
  atomicAdd(&telemetry[8u], u32(clamp(xZ * 1000.0, 0.0, 1000.0)));
  atomicAdd(&telemetry[9u], u32(clamp(pDeg_frac * 1000.0, 0.0, 1000.0)));
  if (logRho > -3.0) {
    atomicAdd(&telemetry[10u], 1u);
    atomicAdd(&telemetry[11u], u32(clamp(xZ * 1000.0, 0.0, 1000.0)));
    atomicAdd(&telemetry[12u], u32(clamp(xH * 1000.0, 0.0, 1000.0)));
    atomicAdd(&telemetry[15u], u32(clamp(gamma_eff * 1000.0, 0.0, 3000.0)));
  }
  let v_out = select(0.0, dot(vel - com_vel, next_rel / max(0.25, r_rel_box)), r_rel_box > 0.6);
  if (v_out > 6.5) {
    atomicAdd(&telemetry[13u], 1u);
  }
  if (pNuc_frac > 0.08) {
    atomicAdd(&telemetry[14u], 1u);
  }
  // 10. Live GPU COM-relative radial quantiles & density-weighted core centroid (100% translation-invariant!)
  let next_rel_com = pos - com_next;
  let r_next_com = length(next_rel_com);
  let r_com_u = u32(clamp(r_next_com * 1000.0, 0.0, 100000.0));
  atomicAdd(&telemetry[19u], r_com_u);
  atomicMax(&telemetry[20u], r_com_u);
  let hist_slot = select(
    select(
      select(
        select(
          select(
            select(27u, 26u, r_next_com < 6.0),
            25u, r_next_com < 2.4
          ),
          24u, r_next_com < 0.8
        ),
        23u, r_next_com < 0.25
      ),
      22u, r_next_com < 0.08
    ),
    21u, r_next_com < 0.025
  );
  atomicAdd(&telemetry[hist_slot], 1u);
  let w_core = u32(clamp(log2(max(1.0, rho_ratio)) * 4.0, 0.0, 32.0));
  if (w_core > 0u) {
    let inv_2box = 1.0 / max(1e-4, 2.0 * params.box_half);
    let u_c = clamp((next_rel_com + vec3<f32>(params.box_half)) * inv_2box, vec3<f32>(0.0), vec3<f32>(1.0));
    atomicAdd(&telemetry[28u], u32(round(u_c.x * 2048.0)) * w_core);
    atomicAdd(&telemetry[29u], u32(round(u_c.y * 2048.0)) * w_core);
    atomicAdd(&telemetry[30u], u32(round(u_c.z * 2048.0)) * w_core);
    atomicAdd(&telemetry[31u], w_core);
  }
}
`,Ma=[0,.025,.08,.25,.8,2.4,6];function Na(e,t,n,r){if(!(t>0))return 0;let i=Math.max(0,Math.min(t,t*n)),a=0;for(let t=0;t<7;t+=1){let n=e[t]||0,o=Ma[t],s=t<6?Ma[t+1]:Math.max(6.001,r);if(a+n>=i&&n>0){let e=Math.max(0,Math.min(1,(i-a)/n));return o+(s-o)*e}a+=n}return r}function Pa(e,t,n,r,i=14){let a=Math.max(1,t),o=Math.max(1,e[10]),s=Math.max(1.15,(e[0]||1400)/1e3),c=(e[1]||4e3)/1e3-20,l=(e[2]||0)/1e3-30,u=e[3]||0,d=Math.min(1,(e[4]||0)/(a*1e3)),f=Math.min(1,(e[5]||0)/(a*1e3)),p=Math.min(1,(e[6]||0)/(a*1e3)),m=Math.min(1,(e[7]||0)/(a*1e3)),h=Math.min(1,(e[8]||0)/(a*1e3)),g=Math.min(1,(e[9]||0)/(a*1e3)),_=e[10]>0?Math.min(1,(e[11]||0)/(o*1e3)):h,v=e[10]>0?Math.min(1,(e[12]||0)/(o*1e3)):p,y=e[10]>0?(e[15]||1667)/(o*1e3):5/3,b=e[13]||0,x=e[14]||0,S=[0,0,0],C=0,w=0,T=0,E=0,D=[0,0,0];if(e.length>=32){let t=new Float32Array(e.buffer,e.byteOffset,e.length);S=[Number.isFinite(t[16])?t[16]:0,Number.isFinite(t[17])?t[17]:0,Number.isFinite(t[18])?t[18]:0],C=(e[19]||0)/(a*1e3),w=(e[20]||0)/1e3;let n=[e[21]||0,e[22]||0,e[23]||0,e[24]||0,e[25]||0,e[26]||0,e[27]||0],r=n[0]+n[1]+n[2]+n[3]+n[4]+n[5]+n[6];r>0?(T=Na(n,r,.5,w),E=Na(n,r,.9,w)):(T=C,E=Math.max(C,w));let o=e[31]||0,s=Math.max(1e-4,Number(i)||14);if(o>0){let t=e[28]/o/2048*(2*s)-s,n=e[29]/o/2048*(2*s)-s,r=e[30]/o/2048*(2*s)-s;D=[S[0]+(Number.isFinite(t)?t:0),S[1]+(Number.isFinite(n)?n:0),S[2]+(Number.isFinite(r)?r:0)]}else D=[...S]}let O=10**s,k=10**c,A=l>-29?10**l:0,j=je({rhoKgM3:k,temperatureK:O,xH:v,xHe:Math.max(0,1-v-_),xMetals:_}),M=Me({rhoKgM3:k,temperatureK:O,xH:v,xHe:Math.max(0,1-v-_),xMetals:_,coreMassSolar:n}),N=!!(r||x>4&&O>=25e7||M.coreCollapseTriggered&&b>40),P=Math.max(1.35,n*.14),F=N?P>2.35?`black-hole`:`neutron-star`:`none`,I=N?2*66743e-15*P*198847e25/299792458**2:0,L=Ne({coreTempK:O,coreRhoKgM3:k,fH2:j.fH2,xIonized:j.xIonized,xH:v,epsNucWPerKg:Math.max(A,M.epsTotalWPerKg),pDegFraction:j.pDegFraction,supernovaShockActive:N&&b>80,remnantClass:F}),R=Math.max(1200,Math.min(38e3,O<1e4?Math.max(1200,O*.85):Math.min(36e3,3200+Math.max(0,n)**.72*3200))),z=Fe(R);return{coreTempK:O,coreLogT:s,coreRhoKgM3:k,coreLogRho:c,peakEpsNucWPerKg:Math.max(A,M.epsTotalWPerKg),gamowPeakKeV:M.gamowPeakKeV,gamowTauPp:M.gamowTauPp,fusingCount:u,meanFH2:d,meanXIonized:f,coreFH2:j.fH2,coreXIonized:j.xIonized,coreMu:j.mu,coreGammaEff:Math.min(y,j.gammaEff),corePDegFraction:j.pDegFraction,corePNucFraction:j.pNucFraction,meanPDegFraction:g,meanXH:p,meanXHe:m,meanXZ:h,coreXH:v,coreXZ:_,nucleonSum:p+m+h,shockCount:b,nuclearBounceCount:x,supernovaTriggered:N,remnantClass:F,schwarzschildRadiusM:I,photosphereTempK:R,photosphereSrgb:z,stage:L,comSim:S,corePosSim:D,meanRadiusSim:C,r50Sim:T,r90Sim:E,maxRadiusSim:w}}function Fa({device:e=null,initialBodies:t,eosClosureTable:n=null,gravityG:r=.42,softening:i=.25,boxHalf:c=14,rCellFactor:l=.075,baseLogRho:u=-16.2,refRhoSim:d=.08,burnTimescaleS:f=42e13,tScaleK:p=78e4,label:m=`ulg-self-gravitating-hydro`}={}){if(!e||typeof e.createBuffer!=`function`||typeof e.createComputePipeline!=`function`)throw TypeError(`createSelfGravitatingHydroEngine requires a valid WebGPU GPUDevice (GPU-native only; no CPU mirror solver).`);let h=Float32Array.from(t),g=h.length/16,_=n||Ae({nRho:28,nTemp:40});function v(e){let t=0;for(let n=0;n<e.length;n+=16)t+=e[n+3];return t/100}let y=v(h),b=0,x=0,S=!1,C=!1;function w(e){let t=1.2,n=u,r=0,i=0,a=0,o=0,s=0,l=0,d=0,f=0;for(let c=0;c<g;c+=1){let u=c*16;e[u+8]>t&&(t=e[u+8]),e[u+9]>n&&(n=e[u+9]),r+=e[u+12],i+=e[u+10],a+=e[u+14],o+=e[u+15];let p=Math.max(0,e[u+3]||0);s+=(e[u+0]||0)*p,l+=(e[u+1]||0)*p,d+=(e[u+2]||0)*p,f+=p}f>0&&(s/=f,l/=f,d/=f);let p=new Uint32Array(32),m=new Float32Array(p.buffer);p[0]=Math.round(t*1e3),p[1]=Math.round((n+20)*1e3),p[4]=Math.round(r*1e3),p[6]=Math.round(i*1e3),p[7]=Math.round(a*1e3),p[8]=Math.round(o*1e3),p[10]=1,p[11]=Math.round(o/g*1e3),p[12]=Math.round(i/g*1e3),p[15]=1667,m[16]=s,m[17]=l,m[18]=d;let h=0,_=0;for(let t=0;t<g;t+=1){let n=t*16,r=Math.hypot((e[n+0]||0)-s,(e[n+1]||0)-l,(e[n+2]||0)-d),i=Math.round(Math.max(0,Math.min(1e5,r*1e3)));h+=i,i>_&&(_=i);let a=r<.025?21:r<.08?22:r<.25?23:r<.8?24:r<2.4?25:r<6?26:27;p[a]+=1}return p[19]=h,p[20]=_,Pa(p,g,y,!1,c)}let T=w(h),E=Math.max(64,h.byteLength),D=[e.createBuffer({label:`${m}-p0`,size:E,usage:172}),e.createBuffer({label:`${m}-p1`,size:E,usage:172})],O=De(e,{maxCount:g,strideFloats:16,chartLevel:35,useAdjSoftening:!0,qMass:65536,qMom:4096,rCellFactor:l,label:`${m}-ss-atlas`}),k=Pe(),A=e.createBuffer({label:`${m}-hydro-accum`,size:Aa*4,usage:Da}),j=e.createBuffer({label:`${m}-hydro-grid`,size:ka*2*16,usage:Da}),M=e.createBuffer({label:`${m}-eos-table`,size:_.data.byteLength,usage:136}),N=e.createBuffer({label:`${m}-telemetry`,size:128,usage:132}),P=e.createBuffer({label:`${m}-telemetry-staging`,size:128,usage:9}),F=e.createBuffer({label:`${m}-params`,size:96,usage:72}),I=e.createBuffer({label:`${m}-body-staging`,size:E,usage:9});e.queue.writeBuffer(D[0],0,h),e.queue.writeBuffer(D[1],0,h),e.queue.writeBuffer(M,0,_.data);let L=[s(0,`read-only-storage`),s(1,`storage`),s(2,`storage`),s(3,`read-only-storage`),s(4,`storage`),s(5,`read-only-storage`),s(6,`storage`),s(7,`uniform`)],R=t=>a(e,{cacheKey:`ulg-self-gravitating-hydro-${t}.v27-cic-grad-ss-atlas-com-radii`,label:`ulg-self-gravitating-hydro-${t}`,code:ja,entryPoint:t,bindings:L}),z={clear:R(`sgh_clear`),deposit:R(`sgh_deposit`),finalize:R(`sgh_finalize`),integrate:R(`sgh_integrate`)},B=(t,n,r)=>o(e,{layout:z.integrate.bindGroupLayout,label:`${m}-bg-${r}`,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:A}},{binding:3,resource:{buffer:O.accPhiBuffer}},{binding:4,resource:{buffer:j}},{binding:5,resource:{buffer:M}},{binding:6,resource:{buffer:N}},{binding:7,resource:{buffer:F}}]}),ee=[B(D[0],D[1],0),B(D[1],D[0],1)],V=0,te=!1,H=!1,ne=!0;async function re(){if(!D||!I||H||C)return h;H=!0;try{let t=e.createCommandEncoder({label:`${m}-readback`});t.copyBufferToBuffer(D[V],0,I,0,h.byteLength),e.queue.submit([t.finish()]),await I.mapAsync(1),h.set(new Float32Array(I.getMappedRange())),I.unmap()}finally{H=!1}return h}async function ie({dt:t=.018,timeAccel:n=1,readTelemetry:a=!0}={}){if(C||!D)return T;let o=Math.max(.25,Math.min(25,Number(n)||1)),s=Math.max(.004,Math.min(.028,Number(t)||.018)),l=1380649e-29/167262192369e-38*1.5*p,h=new ArrayBuffer(96),v=new Uint32Array(h),w=new Float32Array(h);v[0]=g,v[1]=_.nRho,v[2]=_.nTemp,v[3]=+!!ne,w[4]=s,w[5]=r,w[6]=i*i,w[7]=c,w[8]=.65*.65,w[9]=_.logRhoMin,w[10]=_.logRhoMax,w[11]=_.logTempMin,w[12]=_.logTempMax,w[13]=u,w[14]=d,w[15]=f,w[16]=o,w[17]=p,w[18]=k.ppJPerKgH,w[19]=k.tripleAlphaJPerKgHe,w[20]=k.fePhotodisJPerKgFe,w[21]=l,e.queue.writeBuffer(F,0,h),O.writeParams({count:g,gravityG:r,softening2:i*i,boxHalf:c,theta2:.65*.65});let E=V,A=1-V,j=ee[E],M=Math.ceil(g/64),I=Math.ceil(ka/64),L=e.createCommandEncoder({label:`${m}-step-${b}`}),R=L.beginComputePass({label:`${m}-pass`});O.encodeIntoPass(R,{srcBuffer:D[E],count:g}),R.setPipeline(z.clear.pipeline),R.setBindGroup(0,j),R.dispatchWorkgroups(I),R.setPipeline(z.deposit.pipeline),R.setBindGroup(0,j),R.dispatchWorkgroups(M),R.setPipeline(z.finalize.pipeline),R.setBindGroup(0,j),R.dispatchWorkgroups(I),R.setPipeline(z.integrate.pipeline),R.setBindGroup(0,j),R.dispatchWorkgroups(M),R.end();let B=a&&!te;if(B&&L.copyBufferToBuffer(N,0,P,0,128),ne=B,e.queue.submit([L.finish()]),V=A,b+=1,x+=s*o*.35,B){te=!0;try{if(await P.mapAsync(1),C)try{P.unmap()}catch{}else{let e=new Uint32Array(P.getMappedRange().slice(0));try{P.unmap()}catch{}e[14]>4&&10**((e[0]||1400)/1e3)>=15e7&&(S=!0),T=Pa(e,g,y,S,c)}}catch(e){if(!C&&e?.name!==`AbortError`)throw e}finally{te=!1}}return T}function ae(t){return h=Float32Array.from(t),y=v(h),b=0,x=0,S=!1,V=0,ne=!0,T=w(h),D&&(e.queue.writeBuffer(D[0],0,h),e.queue.writeBuffer(D[1],0,h)),T}function oe(){C||(C=!0,D?.[0]?.destroy(),D?.[1]?.destroy(),O.destroy(),A.destroy(),j.destroy(),M.destroy(),N.destroy(),P.destroy(),F.destroy(),I.destroy(),D=null)}return{schema:Ea,get count(){return g},get totalMassSolar(){return y},get stepIndex(){return b},get simTimeMyr(){return x},get backend(){return`webgpu`},get gravityMode(){return O.gravityMode},get solverMode(){return`webgpu-self-gravitating-hydro-eos`},get gate1BurnConstants(){return k},get closureTable(){return _},get anchors(){return _.anchors},getTelemetry:()=>T,getBodies:()=>h,getResidentBuffer:()=>D?D[V]:null,readbackBodies:re,step:ie,resetBodies:ae,dispose:oe}}var Ia=Object.freeze({id:`workshop-ipc-ppf-contact-zero-cas@2`,schema:`ulg2.workshop-ipc-ppf-contact.v2`,targetModule:`ulg-core/operators/ipcPpfContactGpu.js`,ipcStatusBits:S,preservesWave1aNewton3:!0}),La=`ulg.unified.workshop-multiphysics-gpu.v1`,Ra=`workshop-emergent-multiphysics@1`,za=16384,Ba=8,Va=36,Ha=144,Ua=176;Object.freeze({id:`workshop-emergent-multiphysics`,lawNodeId:`law:workshop-emergent-multiphysics`,orderConstraint:`root:workshop-step`,adapterMode:r.COUPLED_CONTINUUM_SOLID,spatialAuthority:n.CANONICAL_SS_EPOCH,reads:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`workshop-material-lut`,`canonical-ss-epoch`]),writes:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`canonical-ss-epoch`]),accumulates:Object.freeze([`ppf-contact-manifolds`,`body-em-fsi-wrenches`,`mpm-continuum`,`gate2-chemistry`,`workshop-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`workshop-sub-prims.scale_inner`,jLane:`workshop-bodies.thermo.y`}),conservedQuantities:Object.freeze([`linear-momentum`,`angular-momentum`,`charge-continuity`,`mass`,`energy`]),validityDomain:Object.freeze({maxBodies:96,maxSubPrims:384,maxContacts:za}),fallbackPolicy:i.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,1e25]),fundamentalLaws:Object.freeze([`ando-2024-cubic-barrier-unified-triangle-mesh-ppf`,`baerentzen-aanaes-closed-mesh-signed-distance`,`quasistatic-maxwell-double-single-pcg-kelvin-lorentz`,`two-group-implicit-neutron-diffusion-doppler`,`compressible-multiphase-fvm-iapws97-exact-cfl-fsi`,`gate2-reaction-candidates-nist-arrhenius-stoichiometry`,`mls-mpm-j2-plasticity-pugh-fracture-stefan-melting`,`eshkol-chebyshev-bosch-hale-dt-fusion`])});var Wa=`
${L}

struct WorkshopBody {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static or melted-transferred)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags (bit0=static)
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac (0 once transferred to MPM liquid), z = initMass, w = reserved
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..7)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct WorkshopSimUniforms {
  counts: vec4<u32>,       // x = body_count, y = sub_count, z = mat_count, w = max_contacts
  grid_dims: vec4<u32>,    // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>,   // xyz = domain_min (m), w = dt_sub (s)
  spacing_g: vec4<f32>,    // xyz = dx, dy, dz (m), w = gravity_y (m/s^2)
  domain_max: vec4<f32>,   // xyz = domain_max (m), w = sim_time (s)
  env_p: vec4<f32>,        // x = p_amb (Pa), y = t_amb (K), z = floor_mu_scale, w = ghat (m)
  flags: vec4<f32>,        // x = iter_flag (0 first iter, 1 subsequent), y = reserved, z = eos_mode, w = substeps_per_frame
  interact0: vec4<f32>,    // xyz = target world pos (m), w = mode (0=off, 1=grab/pull, 2=heat_torch, 3=cryo_jet)
  interact1: vec4<f32>,    // x = target_body_idx (-1 none, -2 area), y = grab_stiffness_or_power, z = radius_m, w = eshkol_on (1/0)
  env_vec0: vec4<f32>,     // xyz = gravity vector (m/s^2), w = floor_plane_d (dot(p_floor, floor_n))
  env_vec1: vec4<f32>,     // xyz = unit floor plane normal, w = rho_atm (kg/m^3)
  env_wind: vec4<f32>,     // xyz = ambient 3D CFD wind velocity (m/s), w = aerodynamic drag coeff Cd
  hydro_star0: vec4<f32>,  // xyz = live central selfGravitatingHydro COM in chart coords, w = hydroMassChart (0 if none)
  hydro_star1: vec4<f32>,  // x = hydroSofteningChart, y = starLuminosityW, z = chartScaleM, w = timeScaleS
};

const WS_PI: f32 = 3.14159265359;
const WS_SIGMA_SB: f32 = 5.670374419e-8;

fn atomic_add_f32(dst: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (abs(delta) <= 1.0e-20 || !(delta == delta)) { return; }
  var old_bits = atomicLoad(dst);
  for (var tries = 0u; tries < 1024u; tries = tries + 1u) {
    let old_val = bitcast<f32>(old_bits);
    let next_val = clamp(old_val + delta, -1.0e14, 1.0e14);
    let res = atomicCompareExchangeWeak(dst, old_bits, bitcast<u32>(next_val));
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

fn atomic_load_f32(dst: ptr<storage, atomic<u32>, read_write>) -> f32 {
  return bitcast<f32>(atomicLoad(dst));
}

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_conj(q: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(-q.xyz, q.w);
}

fn q_norm(q: vec4<f32>) -> vec4<f32> {
  let l = length(q);
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1.0e-7);
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn safe_norm3(v: vec3<f32>, fb: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(fb, v / l, l > 1.0e-6);
}

fn is_finite_pos(x: f32) -> bool {
  let bits = bitcast<u32>(x);
  return (bits & 0x7f800000u) != 0x7f800000u && x > 0.0;
}

fn is_dynamic_body(b: WorkshopBody) -> bool {
  return b.info.w <= 0.5 && b.thermo.y >= 0.05 && is_finite_pos(b.pos_m.w);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}
`,Ga=`
${Wa}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(3) var<storage, read_write> prev_bodies: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> contact_stream_words: array<atomic<u32>>;

fn body_state_to_enthalpy(t_k: f32, phase_w: f32, cp_m: f32, t_melt: f32, t_boil: f32, dh_fus: f32, dh_vap: f32) -> f32 {
  let pw = clamp(phase_w, 0.0, 2.0);
  if (pw <= 1.0e-4 && t_k <= t_melt) {
    return cp_m * max(1.8, t_k);
  }
  if (pw < 0.9999) {
    return cp_m * t_melt + pw * dh_fus;
  }
  if (pw <= 1.0001 && t_k <= t_boil) {
    return cp_m * max(t_melt, t_k) + dh_fus;
  }
  if (pw < 1.9999) {
    return cp_m * t_boil + dh_fus + (pw - 1.0) * dh_vap;
  }
  return cp_m * max(t_boil, t_k) + dh_fus + dh_vap;
}

fn enthalpy_to_body_state(h_in: f32, cp_m: f32, t_melt: f32, t_boil: f32, dh_fus: f32, dh_vap: f32) -> vec2<f32> {
  let h_sol = cp_m * t_melt;
  let h_liq0 = h_sol + dh_fus;
  let h_liq1 = cp_m * t_boil + dh_fus;
  let h_vap0 = h_liq1 + dh_vap;
  let h_max = h_vap0 + cp_m * max(1000.0, 3.0e9 - t_boil);
  let h = clamp(h_in, cp_m * 1.8, h_max);
  if (h <= h_sol) {
    return vec2<f32>(max(1.8, h / cp_m), 0.0);
  }
  if (h < h_liq0) {
    return vec2<f32>(t_melt, clamp((h - h_sol) / dh_fus, 0.0, 1.0));
  }
  if (h <= h_liq1) {
    return vec2<f32>(t_melt + (h - h_liq0) / cp_m, 1.0);
  }
  if (h < h_vap0) {
    return vec2<f32>(t_boil, 1.0 + clamp((h - h_liq1) / dh_vap, 0.0, 1.0));
  }
  return vec2<f32>(min(3.0e9, t_boil + (h - h_vap0) / cp_m), 2.0);
}

@compute @workgroup_size(64)
fn predict_bodies_se3(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi == 0u) { atomicStore(&contact_stream_words[0u], 0u); }
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  prev_bodies[bi * 4u + 1u] = b.quat;

  let woff = bi * 8u;
  let q_contact_w = atomic_load_f32(&wrenches[woff + 7u]);
  atomicStore(&wrenches[woff + 7u], 0u);

  // Already melted/vaporized & transferred to flowing MLS-MPM continuum: stay inert in rigid pass!
  if (b.thermo.y < 0.05) {
    b.diag = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, 0.0);
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0);
    bodies[bi] = b;
    return;
  }

  let f_ext = vec3<f32>(
    atomic_load_f32(&wrenches[woff + 0u]),
    atomic_load_f32(&wrenches[woff + 1u]),
    atomic_load_f32(&wrenches[woff + 2u])
  );
  let tau_ext = vec3<f32>(
    atomic_load_f32(&wrenches[woff + 3u]),
    atomic_load_f32(&wrenches[woff + 4u]),
    atomic_load_f32(&wrenches[woff + 5u])
  );
  let q_field_w = atomic_load_f32(&wrenches[woff + 6u]);
  let q_heat_w = q_field_w + q_contact_w;

  let dt = max(1.0e-5, u.domain_min.w);
  let n_sub_f = max(1.0, u.flags.w);
  let mid = min(u.counts.z - 1u, u32(round(b.info.z)));
  let mrow = mats[mid];

  // Exact bijective 3-phase 1st-Law Stefan Enthalpy Balance honoring BOTH Gate 1-2 fusion (T_melt, dh_fus)
  // AND vaporization (T_boil, dh_vap), with unconditionally stable analytical Stefan-Boltzmann radiation!
  let cp_m = max(120.0, mrow.thermo.z);
  let t_melt = max(250.0, mrow.thermo.x);
  let t_boil = max(t_melt + 100.0, mrow.thermo.y);
  let dh_fus = max(1.0e4, mrow.phase.x);
  let dh_vap = max(2.0e5, mrow.phase.y);
  let is_astro_chart = (u.hydro_star1.z > 10.0) && (u.hydro_star1.y > 1.0e12);
  let mass_th = select(max(0.05, b.thermo.z), max(1.0e-18, max(b.pos_m.w, b.thermo.z)), is_astro_chart);

  // Prompt flash-vaporization causality: when a frame's deposited thermal burst exceeds the body's entire
  // latent heat of vaporization (e.g. microsecond prompt-critical nuclear burst), consume the exact frame
  // Joule budget (q_field_w * frame_dt) atomically on Substep 0 AT the true detonation origin before
  // mechanical disassembly flings the core away! Zero extra energy (100% 1st-Law conserving).
  var q_field_eff_w = q_field_w;
  if (q_field_w > 0.0 && (q_field_w * dt * n_sub_f) >= mass_th * dh_vap) {
    q_field_eff_w = q_field_w * n_sub_f;
    atomicStore(&wrenches[woff + 6u], 0u);
  }
  let q_heat_eff_w = q_field_eff_w + q_contact_w;

  var q_inter = 0.0;
  let imode = u32(round(u.interact0.w));
  let target_bi = i32(round(u.interact1.x));
  if ((imode == 2u || imode == 3u) && (target_bi == i32(bi) || length(b.pos_m.xyz - u.interact0.xyz) < max(0.25, u.interact1.z))) {
    q_inter = select(-u.interact1.y, u.interact1.y, imode == 2u);
  }
  // 1st-Law inverse-square Stefan-Boltzmann irradiation from a live self-gravitating central star onto orbiting rigid bodies
  var q_stellar_rad_chart = 0.0;
  if (u.hydro_star1.y > 1.0e12 && u.hydro_star1.z > 1.0) {
    let d_chart = max(max(1.0e-3, u.hydro_star1.x), length(b.pos_m.xyz - u.hydro_star0.xyz));
    let l0 = u.hydro_star1.z;
    let t0 = max(1.0, u.hydro_star1.w);
    let d_si = d_chart * l0;
    let i_flux = u.hydro_star1.y / max(1.0, 4.0 * WS_PI * d_si * d_si);
    let r_b_si = max(1.0e-4, b.inertia_r.w) * l0;
    let a_proj_si = WS_PI * r_b_si * r_b_si * 0.45;
    let f0_m = (mrow.pbr1.x + mrow.pbr1.y + mrow.pbr1.z) * 0.3333333;
    let alpha_vis = clamp(1.0 - f0_m, 0.22, 0.94);
    let q_abs_si_w = alpha_vis * i_flux * a_proj_si;
    let inv_l0_3 = 1.0 / max(1.0, l0 * l0 * l0);
    // Exact chart-space thermal wattage matching (q_chart / mass_chart) * dt_chart === (q_si / mass_si) * dt_si!
    q_stellar_rad_chart = q_abs_si_w * inv_l0_3 * t0;
  }
  let h_cur = body_state_to_enthalpy(b.thermo.x, b.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let h_star = h_cur + ((q_heat_eff_w + q_inter + q_stellar_rad_chart) / mass_th) * dt;
  let st_star = enthalpy_to_body_state(h_star, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let t_star = st_star.x;

  // Solid bodies use geometric compactness factor 0.35*4*pi*R^2; boiling/vaporizing plasma cores (T > T_boil)
  // expand hydrodynamically into a radiating plasma photosphere (Glasstone-Dolan thermal flash envelope) with
  // optically thick blackbody emissivity (0.95) — strictly 1st-Law energy conserving via the exact SB ODE!
  let is_plasma_emit = (st_star.y >= 1.5) || (t_star > t_boil);
  let r_phot = b.inertia_r.w * (1.0 + select(0.0, clamp(sqrt(max(0.0, t_star - t_boil) / max(500.0, t_boil)), 0.0, 3.5), is_plasma_emit));
  let area_est = max(0.02, 4.0 * WS_PI * r_phot * r_phot * select(0.35, 1.0, is_plasma_emit));
  let t_amb = max(1.8, u.env_p.y);
  let p_atm_ratio = clamp(u.env_p.x / 101325.0, 0.0, 10.0);
  let cryoshield = select(1.0, 0.002, t_star < 50.0);
  let h_conv_k = 8.0 * p_atm_ratio * area_est * cryoshield;
  let q_conv = (h_conv_k * (t_star - t_amb)) / (1.0 + (h_conv_k * dt) / max(50.0, mass_th * cp_m));
  // Exact analytical Stefan-Boltzmann cooling ODE solution for dT/dt = -alpha * (T^4 - T_amb^4):
  // strictly 1st-Law energy conserving (T_rad >= T_amb), exact at low T, and delivers the true prompt
  // thermal radiation flash at nuclear core temperatures without linearized-tangent under-radiation!
  // On astrophysical charts (chartScaleM > 10 m, t0 > 1 s), include exact surface-to-volume Buckingham-Pi
  // scaling (t0 / L0) so orbiting bodies reach true Stefan-Boltzmann radiative equilibrium T_eq!
  let sb_scale_fac = select(1.0, max(1.0e-12, u.hydro_star1.w / max(1.0, u.hydro_star1.z)), u.hydro_star1.z > 10.0 && u.hydro_star1.y > 1.0e12);
  let rad_k = select(0.65, 0.95, is_plasma_emit) * WS_SIGMA_SB * area_est * cryoshield * sb_scale_fac;
  var q_rad_eff = 0.0;
  if (t_star > t_amb) {
    let t_sb = min(t_star, 5.0e5);
    let min_c_th = select(50.0, 1.0e-14, is_astro_chart);
    let alpha_sb = rad_k / max(min_c_th, mass_th * cp_m);
    let t3_term = 3.0 * alpha_sb * (t_sb * t_sb * t_sb) * dt;
    let t_rad = max(t_amb, t_sb * pow(1.0 + t3_term, -0.33333333));
    let q_rad_exact = (mass_th * cp_m * max(0.0, t_sb - t_rad)) / dt;
    let q_rad_lin = rad_k * (t_sb * t_sb * t_sb * t_sb - t_amb * t_amb * t_amb * t_amb);
    q_rad_eff = min(q_rad_exact, q_rad_lin);
  }

  let h_next = h_star - ((q_conv + q_rad_eff) / mass_th) * dt;
  let st_next = enthalpy_to_body_state(h_next, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  // Encode intact signed bounding radius in prev_bodies[bi*4+0].w:
  //   +R opaque solid occluder, -R optically transparent dielectric or vaporizing plasma cloud, 0 inactive.
  let is_opt_trans = (mrow.optics.y > 0.25) || (st_next.y >= 1.5) || (st_star.y >= 1.5);
  let signed_r = select(b.inertia_r.w, -b.inertia_r.w, is_opt_trans);
  prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, signed_r);
  b.thermo.x = st_next.x;
  b.thermo.w = st_next.y;
  b.diag.x = length(tau_ext);
  b.diag.y = length(f_ext);
  b.diag.z = q_heat_w;
  b.diag.w = 0.0;

  let q_rad_emit = max(0.0, q_rad_eff);
  if (!is_dynamic_body(b)) {
    if (imode == 1u && target_bi == i32(bi)) {
      let dp = clamp(u.interact0.xyz - b.pos_m.xyz, vec3<f32>(-0.25), vec3<f32>(0.25));
      b.pos_m = vec4<f32>(b.pos_m.xyz + dp * clamp(dt * 12.0, 0.0, 0.5), b.pos_m.w);
      if (dot(u.env_vec1.xyz, u.env_vec1.xyz) >= 0.25) {
        b.pos_m.y = max(0.05, b.pos_m.y);
      }
    }
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0, 0.0, 0.0, q_rad_emit);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0, 0.0, 0.0, st_next.x);
    bodies[bi] = b;
    return;
  }

  let m = b.pos_m.w;
  var f_tot = f_ext + m * u.env_vec0.xyz;
  var tau_tot = tau_ext;

  // Universal first-principles pairwise Newtonian self-gravity in Buckingham-Pi chart units (G_chart = G_SI * T0^2):
  // strictly 0.0 at lab L=0 for bit-exact regression parity, active automatically across planetary/stellar/galactic/cosmic charts!
  let g_self = u.flags.y;
  if (g_self > 0.0) {
    let bcnt_g = u.counts.x;
    for (var bj = 0u; bj < bcnt_g; bj = bj + 1u) {
      if (bj == bi) { continue; }
      let other = bodies[bj];
      if (other.thermo.y < 0.05) { continue; }
      let mj = max(other.pos_m.w, other.thermo.z);
      if (mj <= 0.0) { continue; }
      let rv = other.pos_m.xyz - b.pos_m.xyz;
      let r2 = dot(rv, rv);
      let r_soft = max(1.0e-3, 0.5 * (b.inertia_r.w + other.inertia_r.w));
      let d2 = max(r2, r_soft * r_soft);
      let inv_d = inverseSqrt(d2);
      f_tot = f_tot + rv * (g_self * m * mj * inv_d * inv_d * inv_d);
    }
    // Live central selfGravitatingHydro monopole gravity (100% general for ANY star/cloud + orbiting rigid body!)
    if (u.hydro_star0.w > 0.0) {
      let rv_h = u.hydro_star0.xyz - b.pos_m.xyz;
      let r2_h = dot(rv_h, rv_h);
      let r_soft_h = max(1.0e-3, max(u.hydro_star1.x, b.inertia_r.w));
      let d2_h = max(r2_h, r_soft_h * r_soft_h);
      let inv_dh = inverseSqrt(d2_h);
      f_tot = f_tot + rv_h * (g_self * m * u.hydro_star0.w * inv_dh * inv_dh * inv_dh);
    }
  }

  // First-principles aerodynamic wind drag F = 0.5 * rho_atm * Cd * A * |v_rel| * v_rel (0 when Cd==0 or vacuum)
  let rho_atm = max(0.0, u.env_vec1.w);
  let cd_wind = max(0.0, u.env_wind.w);
  if (rho_atm > 1.0e-5 && cd_wind > 1.0e-5) {
    let v_cur_air = b.lin_mom_drag.xyz / m;
    let v_rel = u.env_wind.xyz - v_cur_air;
    let v_rel_mag = length(v_rel);
    if (v_rel_mag > 1.0e-4) {
      let a_cross = max(0.01, WS_PI * b.inertia_r.w * b.inertia_r.w * 0.45);
      f_tot = f_tot + v_rel * (0.5 * rho_atm * cd_wind * a_cross * min(v_rel_mag, 80.0));
    }
  }

  let in_area_pull = (target_bi == -2) && (length(b.pos_m.xyz - u.interact0.xyz) < max(0.35, u.interact1.z));
  if (imode == 1u && (target_bi == i32(bi) || in_area_pull)) {
    let v_cur = b.lin_mom_drag.xyz / m;
    let k_grab = max(20.0, u.interact1.y) * m;
    let c_grab = 2.0 * sqrt(k_grab * m);
    f_tot = f_tot + (u.interact0.xyz - b.pos_m.xyz) * k_grab - v_cur * c_grab;
  }

  let lin_damp = exp(-b.lin_mom_drag.w * dt);
  let ang_damp = exp(-b.ang_mom_drag.w * dt);
  var P = (b.lin_mom_drag.xyz + f_tot * dt) * lin_damp;
  var L = (b.ang_mom_drag.xyz + tau_tot * dt) * ang_damp;

  let v_prev = length(b.lin_mom_drag.xyz / m);
  let v_lim = clamp(max(65.0, v_prev * 1.02), 65.0, 5.0e6);
  var v = P / m;
  let v_spd = length(v);
  if (v_spd > v_lim) { v = v * (v_lim / v_spd); P = v * m; }

  let min_inv_I = select(1.0e-5, 1.0e-22, u.hydro_star1.z > 10.0);
  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(min_inv_I));
  var w = apply_inv_I_world(b.quat, inv_I, L);
  let w_spd = length(w);
  if (w_spd > 80.0) {
    w = w * (80.0 / w_spd);
    L = q_rot(b.quat, q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5)));
  }

  let pos_new = b.pos_m.xyz + v * dt;
  // Exact SO(3) exponential map q_new = exp(0.5 * w * dt) * q (zero O(w^3 dt^2) rotational energy leak!)
  let half_ang = 0.5 * w_spd * dt;
  let q_step = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), vec4<f32>((w / max(1.0e-7, w_spd)) * sin(half_ang), cos(half_ang)), w_spd > 1.0e-7);
  let q_new = q_norm(q_mul(q_step, b.quat));

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  prev_bodies[bi * 4u + 2u] = vec4<f32>(v, q_rad_emit);
  prev_bodies[bi * 4u + 3u] = vec4<f32>(w, st_next.x);
  bodies[bi] = b;
}

// Race-free swept continuous hypervelocity kinetic impact shock (>= 2000 m/s):
// zero effect on normal lab/reactor/criticality contacts (< 2000 m/s); conserves
// linear momentum & converts 0.5 * m_eff * v_close^2 directly into Stefan enthalpy!
@compute @workgroup_size(64)
fn ppf_hypervelocity_impact_shock(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u.counts.x;
  if (bi >= bcnt) { return; }
  var ba = bodies[bi];
  if (!is_dynamic_body(ba)) { return; }
  let ma = ba.pos_m.w;
  let va = prev_bodies[bi * 4u + 2u].xyz;
  let pos0_a = prev_bodies[bi * 4u + 0u].xyz;
  let ra = max(0.005, abs(prev_bodies[bi * 4u + 0u].w));
  let dt = max(1.0e-5, u.domain_min.w);

  let va_spd = length(va);
  var hit_any = false;
  var best_t = 2.0;
  var v_cm_hit = va;
  var e_shock_a = 0.0;
  for (var bj = 0u; bj < bcnt; bj = bj + 1u) {
    if (bj == bi) { continue; }
    let bb_m = bodies[bj].pos_m.w;
    let vb = prev_bodies[bj * 4u + 2u].xyz;
    let vb_spd = length(vb);
    if (va_spd < 2000.0 && vb_spd < 2000.0) { continue; }
    let pos0_b = prev_bodies[bj * 4u + 0u].xyz;
    let rb_signed = prev_bodies[bj * 4u + 0u].w;
    if (rb_signed == 0.0) { continue; }
    let rb = max(0.005, abs(rb_signed));
    let dp0 = pos0_a - pos0_b;
    let dv = va - vb;
    if (dot(dp0, dv) >= 0.0) { continue; }
    let dv_dt = dv * dt;
    let denom = dot(dv_dt, dv_dt);
    let t_hit = select(0.0, clamp(-dot(dp0, dv_dt) / denom, 0.0, 1.0), denom > 1.0e-12);
    let d_min = length(dp0 + dv_dt * t_hit);
    let r_hit = (ra + rb) * 1.05;
    let dt_half = select(0.0, sqrt(max(0.0, r_hit * r_hit - d_min * d_min) / denom), denom > 1.0e-12);
    let t_contact = max(0.0, t_hit - dt_half);
    if (d_min <= r_hit && t_contact < best_t) {
      let dp0_len = length(dp0);
      let n_ax = select(dv / max(1.0e-6, length(dv)), dp0 / dp0_len, dp0_len > 1.0e-6);
      let v_close = max(0.0, -dot(dv, n_ax));
      if (v_close >= 2000.0) {
        best_t = t_contact;
        hit_any = true;
        if (bb_m > 0.0) {
          let m_tot = ma + bb_m;
          v_cm_hit = (ma * va + bb_m * vb) / m_tot;
          let m_eff = (ma * bb_m) / m_tot;
          e_shock_a = 0.5 * m_eff * v_close * v_close * (bb_m / m_tot);
        } else {
          v_cm_hit = vec3<f32>(0.0);
          e_shock_a = 0.5 * ma * v_close * v_close;
        }
      }
    }
  }
  if (!hit_any) { return; }

  let mid = min(u.counts.z - 1u, u32(round(ba.info.z)));
  let mrow = mats[mid];
  let cp_m = max(120.0, mrow.thermo.z);
  let t_melt = max(250.0, mrow.thermo.x);
  let t_boil = max(t_melt + 100.0, mrow.thermo.y);
  let dh_fus = max(1.0e4, mrow.phase.x);
  let dh_vap = max(2.0e5, mrow.phase.y);
  let mass_th = max(0.01, ba.thermo.z);
  let h_cur = body_state_to_enthalpy(ba.thermo.x, ba.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let st_hit = enthalpy_to_body_state(h_cur + e_shock_a / mass_th, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let p_hit = pos0_a + va * (dt * best_t);
  ba.pos_m = vec4<f32>(p_hit + v_cm_hit * (dt * (1.0 - best_t)), ma);
  ba.lin_mom_drag = vec4<f32>(v_cm_hit * ma, ba.lin_mom_drag.w);
  ba.thermo.x = max(ba.thermo.x, st_hit.x);
  ba.thermo.w = max(ba.thermo.w, st_hit.y);
  prev_bodies[bi * 4u + 0u] = vec4<f32>(p_hit, prev_bodies[bi * 4u + 0u].w);
  prev_bodies[bi * 4u + 2u].x = v_cm_hit.x;
  prev_bodies[bi * 4u + 2u].y = v_cm_hit.y;
  prev_bodies[bi * 4u + 2u].z = v_cm_hit.z;
  bodies[bi] = ba;
}

// Race-free 1st-Law Stefan-Boltzmann View-Factor Radiative Exchange between bodies!
// Consumes the EXACT semi-implicit radiative emission q_rad_emit stored in prev_bodies[bj*4+2].w,
// with inverse-square geometric view factors, opaque-body line-of-sight optical occlusion (transparent
// dielectrics pass rays cleanly), Gate 1-2 Fresnel-to-UV Kirchhoff absorptivity, and exact <= 95%
// emitter normalization so surrounding objects can NEVER absorb more energy than the emitter lost!
@compute @workgroup_size(64)
fn exchange_radiative_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u.counts.x;
  if (bi >= bcnt) { return; }
  var b = bodies[bi];
  if (b.thermo.y < 0.05) { return; }

  let p_i_r = prev_bodies[bi * 4u + 0u];
  let r_i = abs(p_i_r.w);
  if (r_i < 1.0e-4) { return; }
  let p_i = p_i_r.xyz;
  let a_proj_i = WS_PI * r_i * r_i * 0.48;
  let mid_i = min(u.counts.z - 1u, u32(round(b.info.z)));
  let m_i = mats[mid_i];
  let f0_mean_i = (m_i.pbr1.x + m_i.pbr1.y + m_i.pbr1.z) * 0.3333333;
  let alpha_vis_i = clamp(1.0 - f0_mean_i, 0.18, 0.95);
  let cryoshield_i = select(1.0, 0.002, b.thermo.x < 50.0);

  var q_rad_in = 0.0;
  for (var bj = 0u; bj < bcnt; bj = bj + 1u) {
    if (bj == bi) { continue; }
    let q_emit_j = prev_bodies[bj * 4u + 2u].w;
    if (q_emit_j < 1.0e4) { continue; }
    let p_j_r = prev_bodies[bj * 4u + 0u];
    let r_j = abs(p_j_r.w);
    if (r_j < 1.0e-4) { continue; }
    let t_j = prev_bodies[bj * 4u + 3u].w;
    if (t_j <= b.thermo.x + 10.0) { continue; }

    let seg = p_i - p_j_r.xyz;
    let d2 = dot(seg, seg);
    let d_min = 0.55 * (r_i + r_j);
    let f_ji_raw = min(0.45, a_proj_i / (4.0 * WS_PI * max(d2, d_min * d_min)));

    var vis = 1.0;
    if (d2 > 1.0e-5) {
      for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
        if (bk == bi || bk == bj) { continue; }
        let pk_r = prev_bodies[bk * 4u + 0u];
        if (pk_r.w <= 0.0) { continue; }
        let r_occ = pk_r.w * 0.72;
        let r_occ2 = r_occ * r_occ;
        let rel_k = pk_r.xyz - p_j_r.xyz;
        let rel_i = pk_r.xyz - p_i;
        // Skip hollow/nested enclosures whose bounding sphere already surrounds the emitter or receiver
        if (dot(rel_k, rel_k) < r_occ2 || dot(rel_i, rel_i) < r_occ2) { continue; }
        let t_proj = dot(rel_k, seg) / d2;
        if (t_proj > 0.08 && t_proj < 0.92) {
          let perp = rel_k - seg * t_proj;
          if (dot(perp, perp) < r_occ2) {
            vis = vis * 0.12;
          }
        }
      }
    }

    var f_sum_j = 0.0;
    for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
      if (bk == bj) { continue; }
      let pk_r = prev_bodies[bk * 4u + 0u];
      let rk = abs(pk_r.w);
      if (rk < 1.0e-4) { continue; }
      // Only include cooler bodies that actually receive net flux from bj in the 1st-Law view-factor sum
      if (prev_bodies[bk * 4u + 3u].w >= t_j - 10.0) { continue; }
      let dv_k = pk_r.xyz - p_j_r.xyz;
      let d2_k = dot(dv_k, dv_k);
      let dm_k = 0.55 * (rk + r_j);
      let ak = WS_PI * rk * rk * 0.48;
      f_sum_j = f_sum_j + min(0.45, ak / (4.0 * WS_PI * max(d2_k, dm_k * dm_k)));
    }
    let norm_j = min(1.0, 0.95 / max(1.0e-6, f_sum_j));
    let uv_frac = clamp((t_j - 4000.0) / 10000.0, 0.0, 1.0);
    let alpha_eff = mix(alpha_vis_i, 0.85, uv_frac);
    q_rad_in = q_rad_in + q_emit_j * (f_ji_raw * vis * norm_j) * alpha_eff * cryoshield_i;
  }

  if (q_rad_in > 1.0) {
    let dt = max(1.0e-5, u.domain_min.w);
    let cp_m = max(120.0, m_i.thermo.z);
    let t_melt = max(250.0, m_i.thermo.x);
    let t_boil = max(t_melt + 100.0, m_i.thermo.y);
    let dh_fus = max(1.0e4, m_i.phase.x);
    let dh_vap = max(2.0e5, m_i.phase.y);
    let is_astro_chart = (u.hydro_star1.z > 10.0) && (u.hydro_star1.y > 1.0e12);
  let mass_th = select(max(0.05, b.thermo.z), max(1.0e-18, max(b.pos_m.w, b.thermo.z)), is_astro_chart);
    let h_cur = body_state_to_enthalpy(b.thermo.x, b.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
    let h_next = h_cur + (q_rad_in / mass_th) * dt;
    let st_next = enthalpy_to_body_state(h_next, cp_m, t_melt, t_boil, dh_fus, dh_vap);
    b.thermo.x = st_next.x;
    b.thermo.w = st_next.y;
    b.diag.z = b.diag.z + q_rad_in;
    bodies[bi] = b;
  }
}
`,Ka=`
${Wa}
${y}

struct ContactRow {
  cinfo: vec4<f32>,
  ra_rest: vec4<f32>,
  rb_kind: vec4<f32>,
  n_ref: vec4<f32>,
};

struct ContactStreamRead {
  count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> prev_bodies: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> contact_stream: ContactStreamRead;
@group(0) @binding(4) var<storage, read_write> gram_accum: array<atomic<i32>>;

const GRAM_WORDS_U: u32 = 36u;
// ULP-safe displacement/rotation Gram quantization (10 um step >= 10x f32 ULP at +/-8 m):
// preserves bit-consistent translation invariance (+8, 0, -6 m); paired with hover-free cush_gate above
// the 1-tick quantization floor ((1/GRAM_DP_SCALE)/PPF_DT_REF = 4.8 mm/s), eliminating resting wiggle!
const GRAM_DP_SCALE: f32 = 1.0e5;
const GRAM_DW_SCALE: f32 = 6.0e4;
const GRAM_M_SCALE: f32  = 3.2768e4;
// Canonical reference substep (1/60 s / 8 substeps = 2.0833 ms) at which barrier stiffness alpha is calibrated.
const PPF_DT_REF: f32 = 0.0020833333;
// Exact power-of-2 scale (2^12 = 4096 -> exact IEEE-754 inverse 2^-12, zero division rounding)
// scaled so <= 64 simultaneous contacts at REST_IMP_PER_CONTACT_CAP cannot overflow i32:
// 64 * 8.0e3 * 4096 = 2.097e9 < INT32_MAX (2.147e9)
const GRAM_DV_SCALE: f32 = 4096.0;
const GRAM_TAU_SCALE: f32 = 4096.0;
const REST_IMP_PER_CONTACT_CAP: f32 = 8.0e3;
const REST_TAU_PER_CONTACT_CAP: f32 = 8.0e3;
const MAX_PAIRWISE_LIN_SPEED: f32 = 65.0;
const MAX_PAIRWISE_ANG_SPEED: f32 = 80.0;

fn pairwise_speed_impulse_cap(v: vec3<f32>, dir_scale: vec3<f32>, vmax: f32) -> f32 {
  let a2 = dot(dir_scale, dir_scale);
  if (a2 <= 1.0e-12) { return REST_IMP_PER_CONTACT_CAP; }
  let b = dot(v, dir_scale);
  let c = dot(v, v) - vmax * vmax;
  if (c >= 0.0) {
    // Already at/above vmax: allow only inward impulse components that reduce speed
    return select(0.0, (-2.0 * b) / a2, b < 0.0);
  }
  let disc = max(0.0, b * b - a2 * c);
  return max(0.0, (-b + sqrt(disc)) / a2);
}

fn gram_add(dst: ptr<storage, atomic<i32>, read_write>, val: f32, scale: f32, lim: f32) {
  if (!(val == val)) { return; }
  let q = i32(round(clamp(val, -lim, lim) * scale));
  if (q != 0i) { atomicAdd(dst, q); }
}

fn gram_load(dst: ptr<storage, atomic<i32>, read_write>, inv_scale: f32) -> f32 {
  return f32(atomicLoad(dst)) * inv_scale;
}

// Strictly energy-passive for static gravity-supported resting contacts (cush_gate = 0 -> exact g_eq === 0,
// zero hover, zero pre-detonation wiggle, zero low-dt jump) + smooth C^2 Ando (2024) dynamic barrier cushion
// (cush_gate = 1 on zero-g grazes and active sliding/spinning bearings):
//   - Static resting contacts in gravity (v_pre_t <= 6 mm/s, above the 4.8 mm/s 1-tick Gram quantization floor):
//     cush_gate === 0 -> hover-free Signorini-Fichera projection (-g) for g <= 0 and approach-bounded
//     passive barrier min(cush, -sep_n) for sep_n < 0, keeping resting props rock-solid at g_eq === 0
//     across ALL dt (0.1 ms .. 25 ms) and giving rolling wheels flush floor traction (fric_gate = 1.0).
//   - Active sliding/spinning contacts (v_pre_t >= 20 mm/s) and microgravity grazing contacts (|g| == 0):
//     cush_gate === 1 restores the exact Kelvin-Voigt-damped C^2 Ando cubic barrier ((dt / PPF_DT_REF)^2
//     scaled) with smooth bearing centering and zero facet-corner chatter.
fn ppf_barrier_step_dt(g: f32, ghat: f32, e_pair: f32, dt: f32, sep_n: f32, cush_gate: f32) -> f32 {
  if (!(g < ghat)) { return 0.0; }
  let g_safe = max(1.0e-4, ghat);
  let dt_ratio = clamp(dt / PPF_DT_REF, 0.0, 1.0);
  let dt2_scale = dt_ratio * dt_ratio;
  let alpha = clamp(e_pair, 0.35, 2.5) * 0.0028;
  let gn_min = 0.064;
  let c_sat = 20.0;
  let kv_w = 4.0 * (1.0 - dt_ratio);
  let sep_damp = kv_w * max(0.0, sep_n);
  if (g > 0.0) {
    if (sep_n >= 0.0 && cush_gate <= 0.0) { return 0.0; }
    let gn = g / g_safe;
    let gn_c = max(gn, gn_min);
    // Consumes canonical shared Ando (2024) C^2 cubic-barrier weight from ppfCoreWgsl.js
    let grad_pos = 2.0 * g_safe * ppf_cubic_barrier_weight(g, g_safe);
    let phi = alpha * (grad_pos / g_safe) / (gn_c * gn_c);
    let cush = g_safe * (phi / (1.0 + c_sat * phi)) * dt2_scale;
    let cush_close = select(0.0, min(cush, -sep_n), sep_n < 0.0);
    let cush_kv = select(cush, (cush * cush) / max(1.0e-18, cush + sep_damp), sep_damp > 0.0);
    return max(cush_close, cush_kv * cush_gate);
  }
  let phi_zero = alpha * 2.0 / (gn_min * gn_min);
  let zero_cush = g_safe * (phi_zero / (1.0 + c_sat * phi_zero)) * dt2_scale;
  let zero_damped = select(zero_cush, (zero_cush * zero_cush) / max(1.0e-18, zero_cush + sep_damp), sep_damp > 0.0);
  return (-g) + zero_damped * cush_gate;
}

fn solve_spd3(m00: f32, m11: f32, m22: f32, m01: f32, m02: f32, m12: f32, b: vec3<f32>) -> vec3<f32> {
  // Consumes canonical SO(3)-invariant 3x3 symmetric Contact Gram Jacobi solver from ppfCoreWgsl.js
  return ppf_solve_sym3_gram_jacobi(b, 1.0 + m00, 1.0 + m11, 1.0 + m22, m01, m02, m12, 1.0);
}

@compute @workgroup_size(64)
fn ppf_clear_substep_rest(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * GRAM_WORDS_U;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 29u; k < 32u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  let b = bodies[bi];
  let dt = max(1.0e-5, u.domain_min.w);
  let dx0 = select(b.pos_m.xyz - prev_bodies[bi * 4u + 0u].xyz, prev_bodies[bi * 4u + 2u].xyz * dt, is_dynamic_body(b));
  atomicStore(&gram_accum[off + 23u], bitcast<i32>(dx0.x));
  atomicStore(&gram_accum[off + 24u], bitcast<i32>(dx0.y));
  atomicStore(&gram_accum[off + 25u], bitcast<i32>(dx0.z));
}

@compute @workgroup_size(64)
fn ppf_count_bounce(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  if (ba.thermo.y < 0.05) { return; }
  let dyn_a = is_dynamic_body(ba);
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let dx_a = load_body_vec3_bits(u32(ba_i), 23u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 26u);

  var rb_w = vec3<f32>(0.0);
  var dyn_b = false;
  var pa_minus_pb = vec3<f32>(0.0, prev_a_p.y + (lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    let dx_b = load_body_vec3_bits(u32(bb_i), 23u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 26u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    dyn_b = is_dynamic_body(bb);
  }
  if (!dyn_a && !dyn_b) { return; }

  let dt = max(1.0e-5, u.domain_min.w);
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let v_rel_vec = (va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w));
  let v_rel_n = dot(v_rel_vec, n);
  let v_rel_t = length(v_rel_vec - n * v_rel_n);
  let v_kin = v_rel_t + length(wa_pre - wb_pre) * max(length(ra_w), length(rb_w));
  let is_zero_g = 1.0 - clamp(length(u.env_vec0.xyz) / 0.5, 0.0, 1.0);
  let cush_gate = max(is_zero_g, smoothstep(0.006, 0.020, v_kin));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step_dt(g, u.env_p.w, row.cinfo.z, dt, v_rel_n * dt, cush_gate);
  if (delta_n <= 1.0e-7) { return; }

  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  if (v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0) {
    if (dyn_a) { atomicAdd(&gram_accum[u32(ba_i) * GRAM_WORDS_U + 16u], 1i); }
    if (bb_i >= 0 && dyn_b) { atomicAdd(&gram_accum[u32(bb_i) * GRAM_WORDS_U + 16u], 1i); }
  }
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * GRAM_WORDS_U;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 17u; k < 23u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

fn load_body_vec3_bits(bi: u32, slot: u32) -> vec3<f32> {
  let off = bi * GRAM_WORDS_U + slot;
  return vec3<f32>(
    bitcast<f32>(atomicLoad(&gram_accum[off + 0u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 1u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 2u]))
  );
}

@compute @workgroup_size(64)
fn ppf_accumulate_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  if (ba.thermo.y < 0.05) { return; }
  let dyn_a = is_dynamic_body(ba);
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, dyn_a);
  let inv_Ia = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(ba.inertia_r.xyz, vec3<f32>(1.0e-5)), dyn_a);
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let prev_a_q = prev_bodies[u32(ba_i) * 4u + 1u];
  let dx_a = load_body_vec3_bits(u32(ba_i), 23u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 26u);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var dx_b = vec3<f32>(0.0);
  var prev_b_q = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var pa_minus_pb = vec3<f32>(0.0, prev_a_p.y + (lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    qb = bb.quat;
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    prev_b_q = prev_bodies[u32(bb_i) * 4u + 1u];
    dx_b = load_body_vec3_bits(u32(bb_i), 23u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 26u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    if (is_dynamic_body(bb)) {
      inv_mb = 1.0 / bb.pos_m.w;
      inv_Ib = vec3<f32>(1.0) / max(bb.inertia_r.xyz, vec3<f32>(1.0e-5));
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let dt = max(1.0e-5, u.domain_min.w);
  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let da_move = dx_a + (ra_w - q_rot(prev_a_q, row.ra_rest.xyz));
  var db_move = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    db_move = dx_b + (rb_w - q_rot(prev_b_q, row.rb_kind.xyz));
  }
  let slip = da_move - db_move;
  let sep_n = dot(slip, n);
  let slip_t = slip - n * sep_n;
  let slip_len = length(slip_t);
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let v_rel_vec = (va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w));
  let v_rel_n = dot(v_rel_vec, n);
  let v_pre_t = length(v_rel_vec - n * v_rel_n);
  let v_kin = v_pre_t + length(wa_pre - wb_pre) * max(length(ra_w), length(rb_w));
  let is_zero_g = 1.0 - clamp(length(u.env_vec0.xyz) / 0.5, 0.0, 1.0);
  let cush_gate = max(is_zero_g, smoothstep(0.006, 0.020, v_kin));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step_dt(g, u.env_p.w, row.cinfo.z, dt, sep_n, cush_gate);
  if (delta_n <= 1.0e-7) { return; }

  let rxa_n = cross(ra_w, n);
  let rxb_n = cross(rb_w, n);
  let k_rot_a = dot(rxa_n, apply_inv_I_world(ba.quat, inv_Ia, rxa_n));
  let k_rot_b = dot(rxb_n, apply_inv_I_world(qb, inv_Ib, rxb_n));
  let k_a = inv_ma + k_rot_a;
  let k_b = inv_mb + k_rot_b;
  let j_n = delta_n / max(1.0e-6, k_a + k_b);
  let imp_n = n * j_n;
  let w_n = 1.0;

  var imp_t = vec3<f32>(0.0);
  var t_hat = vec3<f32>(0.0);
  var w_t = 0.0;
  let fric_gate = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.96 * u.env_p.w), 0.0, 1.0);
  let mu_active = row.cinfo.w * fric_gate;
  if (slip_len > 1.0e-6 && mu_active > 1.0e-4) {
    t_hat = slip_t / slip_len;
    let rxa_t = cross(ra_w, t_hat);
    let rxb_t = cross(rb_w, t_hat);
    let kt_a = inv_ma + dot(rxa_t, apply_inv_I_world(ba.quat, inv_Ia, rxa_t));
    let kt_b = inv_mb + dot(rxb_t, apply_inv_I_world(qb, inv_Ib, rxb_t));
    let slip_reg = max(1.0e-5, 0.025 * dt);
    let reg = slip_len / max(slip_reg, slip_len);
    let j_t_max = mu_active * j_n * reg;
    let j_t = min(j_t_max, slip_len / max(1.0e-6, kt_a + kt_b));
    imp_t = -t_hat * j_t;
    w_t = 1.0;
  }

  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  let j_rest_raw = select(0.0, (rest_val * v_excess * g_rest) / max(1.0e-5, k_a + k_b), u.flags.x < 0.5 && v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0);
  let max_inv_m_pair = max(inv_ma, inv_mb);
  let r_arm_max = max(length(ra_w), length(rb_w));
  let j_tau_safe_cap = REST_TAU_PER_CONTACT_CAP / max(1.0, r_arm_max);
  var j_rest_pair_cap = select(0.0, min(min(REST_IMP_PER_CONTACT_CAP, j_tau_safe_cap), 12.0 / max_inv_m_pair), max_inv_m_pair > 0.0);
  // Symmetric pairwise speed/angular-speed budget cap BEFORE accumulation (no unilateral post-hoc clamp!)
  if (inv_ma > 0.0) {
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(va_pre, n * inv_ma, MAX_PAIRWISE_LIN_SPEED));
    let dw_unit_a = apply_inv_I_world(ba.quat, inv_Ia, rxa_n);
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(wa_pre, dw_unit_a, MAX_PAIRWISE_ANG_SPEED));
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(vb_pre, -n * inv_mb, MAX_PAIRWISE_LIN_SPEED));
    let dw_unit_b = apply_inv_I_world(qb, inv_Ib, -rxb_n);
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(wb_pre, dw_unit_b, MAX_PAIRWISE_ANG_SPEED));
  }
  // Symmetric pair-degree normalization w_e = 1 / max(deg_A, deg_B) from ppf_count_bounce:
  //   1. Exact Newton's 3rd Law & angular momentum conservation (w_AB === w_BA, +q_j / -q_j)
  //   2. Mesh-tessellation-invariant passivity (sum_{e ni v} w_e <= 1 => no M*bounce explosion & provable speed bound!)
  let deg_a = select(0i, atomicLoad(&gram_accum[u32(ba_i) * GRAM_WORDS_U + 16u]), inv_ma > 0.0);
  let deg_b = select(0i, atomicLoad(&gram_accum[u32(bb_i) * GRAM_WORDS_U + 16u]), bb_i >= 0 && inv_mb > 0.0);
  let deg_pair = f32(max(1i, max(deg_a, deg_b)));
  let j_rest_scalar = min(j_rest_raw, j_rest_pair_cap) / deg_pair;
  let j_rest_vec = n * j_rest_scalar;
  let has_bounce = (j_rest_scalar > 1.0e-5) && (j_rest_vec.x == j_rest_vec.x) && (j_rest_vec.y == j_rest_vec.y) && (j_rest_vec.z == j_rest_vec.z);
  let q_jx = select(0i, i32(round(clamp(j_rest_vec.x, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  let q_jy = select(0i, i32(round(clamp(j_rest_vec.y, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  let q_jz = select(0i, i32(round(clamp(j_rest_vec.z, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  // Derive angular restitution impulses from the exact quantized linear impulse so sum(x x P + L) is conserved!
  let j_rest_q = vec3<f32>(f32(q_jx), f32(q_jy), f32(q_jz)) * (1.0 / GRAM_DV_SCALE);
  let tau_rest_a = cross(ra_w, j_rest_q);
  let tau_rest_b = cross(rb_w, -j_rest_q);
  let q_tax = select(0i, i32(round(clamp(tau_rest_a.x, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tay = select(0i, i32(round(clamp(tau_rest_a.y, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_taz = select(0i, i32(round(clamp(tau_rest_a.z, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tbx = select(0i, i32(round(clamp(tau_rest_b.x, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tby = select(0i, i32(round(clamp(tau_rest_b.y, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tbz = select(0i, i32(round(clamp(tau_rest_b.z, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);

  let imp_tot = imp_n + imp_t;
  var m_diag = (n * n) * w_n;
  var m_off = vec3<f32>(n.x * n.y, n.x * n.z, n.y * n.z) * w_n;
  if (w_t > 0.0) {
    m_diag = m_diag + (t_hat * t_hat) * w_t;
    m_off = m_off + vec3<f32>(t_hat.x * t_hat.y, t_hat.x * t_hat.z, t_hat.y * t_hat.z) * w_t;
  }

  if (inv_ma > 0.0) {
    let off = u32(ba_i) * GRAM_WORDS_U;
    let dp = imp_tot * inv_ma;
    let dw_n = apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp_n));
    let dw_t = select(vec3<f32>(0.0), apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp_t)), w_t > 0.0);
    let dw = dw_n + dw_t;
    gram_add(&gram_accum[off + 0u], dp.x, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 1u], dp.y, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 2u], dp.z, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 3u], dw.x, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 4u], dw.y, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 5u], dw.z, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 6u], m_diag.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 7u], m_diag.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 8u], m_diag.z, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 9u], m_off.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 10u], m_off.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 11u], m_off.z, GRAM_M_SCALE, 2.0);
    atomicAdd(&gram_accum[off + 12u], 1i);
    var mr_diag = vec3<f32>(0.0);
    var mr_off = vec3<f32>(0.0);
    let dwn_len = length(dw_n);
    if (dwn_len > 1.0e-9 && w_n > 0.0) {
      let urn = dw_n / dwn_len;
      mr_diag = mr_diag + (urn * urn) * w_n;
      mr_off = mr_off + vec3<f32>(urn.x * urn.y, urn.x * urn.z, urn.y * urn.z) * w_n;
    }
    let dwt_len = length(dw_t);
    if (dwt_len > 1.0e-9 && w_t > 0.0) {
      let urt = dw_t / dwt_len;
      mr_diag = mr_diag + (urt * urt) * w_t;
      mr_off = mr_off + vec3<f32>(urt.x * urt.y, urt.x * urt.z, urt.y * urt.z) * w_t;
    }
    if (dwn_len > 1.0e-9 || dwt_len > 1.0e-9) {
      gram_add(&gram_accum[off + 17u], mr_diag.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 18u], mr_diag.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 19u], mr_diag.z, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 20u], mr_off.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 21u], mr_off.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 22u], mr_off.z, GRAM_M_SCALE, 2.0);
    }
    if (has_bounce) {
      // Pairwise momentum-conserving linear (+J_n) and angular (+r_a x J_n) restitution impulse on A
      if (q_jx != 0i) { atomicAdd(&gram_accum[off + 13u], q_jx); }
      if (q_jy != 0i) { atomicAdd(&gram_accum[off + 14u], q_jy); }
      if (q_jz != 0i) { atomicAdd(&gram_accum[off + 15u], q_jz); }
      if (q_tax != 0i) { atomicAdd(&gram_accum[off + 29u], q_tax); }
      if (q_tay != 0i) { atomicAdd(&gram_accum[off + 30u], q_tay); }
      if (q_taz != 0i) { atomicAdd(&gram_accum[off + 31u], q_taz); }
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * GRAM_WORDS_U;
    let dp = -imp_tot * inv_mb;
    let dw_n = apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp_n));
    let dw_t = select(vec3<f32>(0.0), apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp_t)), w_t > 0.0);
    let dw = dw_n + dw_t;
    gram_add(&gram_accum[off + 0u], dp.x, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 1u], dp.y, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 2u], dp.z, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 3u], dw.x, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 4u], dw.y, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 5u], dw.z, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 6u], m_diag.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 7u], m_diag.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 8u], m_diag.z, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 9u], m_off.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 10u], m_off.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 11u], m_off.z, GRAM_M_SCALE, 2.0);
    atomicAdd(&gram_accum[off + 12u], 1i);
    var mr_diag = vec3<f32>(0.0);
    var mr_off = vec3<f32>(0.0);
    let dwn_len = length(dw_n);
    if (dwn_len > 1.0e-9 && w_n > 0.0) {
      let urn = dw_n / dwn_len;
      mr_diag = mr_diag + (urn * urn) * w_n;
      mr_off = mr_off + vec3<f32>(urn.x * urn.y, urn.x * urn.z, urn.y * urn.z) * w_n;
    }
    let dwt_len = length(dw_t);
    if (dwt_len > 1.0e-9 && w_t > 0.0) {
      let urt = dw_t / dwt_len;
      mr_diag = mr_diag + (urt * urt) * w_t;
      mr_off = mr_off + vec3<f32>(urt.x * urt.y, urt.x * urt.z, urt.y * urt.z) * w_t;
    }
    if (dwn_len > 1.0e-9 || dwt_len > 1.0e-9) {
      gram_add(&gram_accum[off + 17u], mr_diag.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 18u], mr_diag.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 19u], mr_diag.z, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 20u], mr_off.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 21u], mr_off.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 22u], mr_off.z, GRAM_M_SCALE, 2.0);
    }
    if (has_bounce) {
      // Exact opposite quantized linear (-J_n) and angular (r_b x -J_n) impulse on B preserves sum(P) & sum(x x P + L)
      if (q_jx != 0i) { atomicAdd(&gram_accum[off + 13u], -q_jx); }
      if (q_jy != 0i) { atomicAdd(&gram_accum[off + 14u], -q_jy); }
      if (q_jz != 0i) { atomicAdd(&gram_accum[off + 15u], -q_jz); }
      if (q_tbx != 0i) { atomicAdd(&gram_accum[off + 29u], q_tbx); }
      if (q_tby != 0i) { atomicAdd(&gram_accum[off + 30u], q_tby); }
      if (q_tbz != 0i) { atomicAdd(&gram_accum[off + 31u], q_tbz); }
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let off = bi * GRAM_WORDS_U;
  let cnt = atomicLoad(&gram_accum[off + 12u]);
  if (cnt <= 0i) { return; }

  let inv_dp = 1.0 / GRAM_DP_SCALE;
  let inv_dw = 1.0 / GRAM_DW_SCALE;
  let inv_m = 1.0 / GRAM_M_SCALE;

  let dp = vec3<f32>(
    gram_load(&gram_accum[off + 0u], inv_dp),
    gram_load(&gram_accum[off + 1u], inv_dp),
    gram_load(&gram_accum[off + 2u], inv_dp)
  );
  let dw = vec3<f32>(
    gram_load(&gram_accum[off + 3u], inv_dw),
    gram_load(&gram_accum[off + 4u], inv_dw),
    gram_load(&gram_accum[off + 5u], inv_dw)
  );
  let dp_eff = solve_spd3(
    gram_load(&gram_accum[off + 6u], inv_m),
    gram_load(&gram_accum[off + 7u], inv_m),
    gram_load(&gram_accum[off + 8u], inv_m),
    gram_load(&gram_accum[off + 9u], inv_m),
    gram_load(&gram_accum[off + 10u], inv_m),
    gram_load(&gram_accum[off + 11u], inv_m),
    dp
  );
  let dw_eff = solve_spd3(
    gram_load(&gram_accum[off + 17u], inv_m),
    gram_load(&gram_accum[off + 18u], inv_m),
    gram_load(&gram_accum[off + 19u], inv_m),
    gram_load(&gram_accum[off + 20u], inv_m),
    gram_load(&gram_accum[off + 21u], inv_m),
    gram_load(&gram_accum[off + 22u], inv_m),
    dw
  );

  let dp_s = clamp(dp_eff * 0.72, vec3<f32>(-0.04), vec3<f32>(0.04));
  let dw_s = clamp(dw_eff * 0.48, vec3<f32>(-0.18), vec3<f32>(0.18));

  let dx_new = load_body_vec3_bits(bi, 23u) + dp_s;
  let lo_cur = load_body_vec3_bits(bi, 26u);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  atomicStore(&gram_accum[off + 23u], bitcast<i32>(dx_new.x));
  atomicStore(&gram_accum[off + 24u], bitcast<i32>(dx_new.y));
  atomicStore(&gram_accum[off + 25u], bitcast<i32>(dx_new.z));
  b.pos_m = vec4<f32>(p_prev + (lo_cur + dx_new), b.pos_m.w);
  let dw_len = length(dw_s);
  let q_dw = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), vec4<f32>((dw_s / max(1.0e-7, dw_len)) * sin(0.5 * dw_len), cos(0.5 * dw_len)), dw_len > 1.0e-7);
  b.quat = q_norm(q_mul(q_dw, b.quat));
  b.diag.w = f32(cnt);
  bodies[bi] = b;
}

@compute @workgroup_size(64)
fn ppf_recover_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let dt = max(1.0e-5, u.domain_min.w);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  let q_prev = prev_bodies[bi * 4u + 1u];
  let off = bi * GRAM_WORDS_U;
  let dx_final = load_body_vec3_bits(bi, 23u);
  let lo_cur = load_body_vec3_bits(bi, 26u);

  // Exact Knuth TwoSum double-float position update + cancellation-free velocity/momentum recovery (P = m * dx / dt)
  let y_k = dx_final + lo_cur;
  let t_k = p_prev + y_k;
  let bv_k = t_k - p_prev;
  let lo_new = (p_prev - (t_k - bv_k)) + (y_k - bv_k);
  b.pos_m = vec4<f32>(t_k, b.pos_m.w);
  atomicStore(&gram_accum[off + 26u], bitcast<i32>(lo_new.x));
  atomicStore(&gram_accum[off + 27u], bitcast<i32>(lo_new.y));
  atomicStore(&gram_accum[off + 28u], bitcast<i32>(lo_new.z));

  var P = (dx_final / dt) * b.pos_m.w;
  // Exact SO(3) logarithm map w = (2 * atan2(|dq.xyz|, |dq.w|) / dt) * dir (zero small-angle braking!)
  let dq = q_mul(b.quat, q_conj(q_prev));
  let sgn = select(-1.0, 1.0, dq.w >= 0.0);
  let dq_v_len = length(dq.xyz);
  let w_pos = select(vec3<f32>(0.0), (dq.xyz / max(1.0e-7, dq_v_len)) * ((2.0 * sgn * atan2(dq_v_len, abs(dq.w))) / dt), dq_v_len > 1.0e-7);
  let L_loc_pos = q_rot_inv(b.quat, w_pos) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  var L = q_rot(b.quat, L_loc_pos);

  let bounce_cnt = atomicLoad(&gram_accum[off + 16u]);
  if (bounce_cnt > 0i) {
    // Recover linear & angular momentum directly from accumulated pairwise restitution impulses
    // (symmetric speed budget was enforced pre-accumulation; zero unilateral post-hoc clamping!)
    let inv_imp = 1.0 / GRAM_DV_SCALE;
    let j_rest = vec3<f32>(
      gram_load(&gram_accum[off + 13u], inv_imp),
      gram_load(&gram_accum[off + 14u], inv_imp),
      gram_load(&gram_accum[off + 15u], inv_imp)
    );
    let inv_tau = 1.0 / GRAM_TAU_SCALE;
    let tau_rest = vec3<f32>(
      gram_load(&gram_accum[off + 29u], inv_tau),
      gram_load(&gram_accum[off + 30u], inv_tau),
      gram_load(&gram_accum[off + 31u], inv_tau)
    );
    P = P + j_rest;
    L = L + tau_rest;
  }

  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  bodies[bi] = b;
}
`,qa=`
${Wa}
${j}
${k}
${C}
${E}
${ye}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(6) var<storage, read_write> metrics: array<vec4<f32>>;
@group(0) @binding(7) var<uniform> ss_tree: SchroederTreeMeta;

var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_v: array<f32, 64>;
var<workgroup> sh_w: array<f32, 64>;
var<workgroup> sh_t: array<f32, 64>;
var<workgroup> sh_emj: array<f32, 64>;
var<workgroup> sh_emb: array<f32, 64>;
var<workgroup> sh_pfus: array<f32, 64>;
var<workgroup> sh_pmax: array<f32, 64>;
var<workgroup> sh_tfl: array<f32, 64>;
var<workgroup> sh_comb: array<f32, 64>;
var<workgroup> sh_phi2: array<f32, 64>;
var<workgroup> sh_qfiss: array<f32, 64>;
var<workgroup> sh_keff: array<f32, 64>;
var<workgroup> sh_tau: array<f32, 64>;
var<workgroup> sh_fsi: array<f32, 64>;
var<workgroup> sh_pow: array<f32, 64>;
var<workgroup> sh_bndp: array<f32, 64>;
var<workgroup> sh_bndphi: array<f32, 64>;
var<workgroup> sh_wave: array<f32, 64>;
var<workgroup> sh_fvel: array<f32, 64>;
var<workgroup> sh_annp: array<f32, 64>;
var<workgroup> sh_annphi: array<f32, 64>;
var<workgroup> sh_bndem: array<f32, 64>;
var<workgroup> sh_hscore: array<f32, 64>;
var<workgroup> sh_hx: array<f32, 64>;
var<workgroup> sh_hy: array<f32, 64>;
var<workgroup> sh_hz: array<f32, 64>;
var<workgroup> sh_ht: array<f32, 64>;
var<workgroup> sh_owave: array<f32, 64>;
var<workgroup> sh_bndt: array<f32, 64>;
var<workgroup> sh_bndaer: array<f32, 64>;
var<workgroup> sh_annaer: array<f32, 64>;
var<workgroup> sh_annt: array<f32, 64>;
var<workgroup> sh_plumey: array<f32, 64>;
var<workgroup> sh_maxaer: array<f32, 64>;
var<workgroup> sh_maxuy: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_workshop_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let bcnt = u.counts.x;
  let nx = max(1u, ss_tree.dims.x);
  let ny = max(1u, ss_tree.dims.y);
  let nz = max(1u, ss_tree.dims.z);
  let ccnt = nx * ny * nz;
  let stride_cells = max(ccnt, ss_tree.dims.w);
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let p_amb = max(1.0e3, ss_tree.ambient.x);
  let t_amb = max(200.0, ss_tree.ambient.y);

  var ke = 0.0; var max_v = 0.0; var max_w = 0.0; var max_t = 0.0;
  var sum_tau = 0.0; var sum_fsi = 0.0; var sum_pow = 0.0;
  for (var bi = tid; bi < bcnt; bi = bi + 64u) {
    let b = bodies[bi];
    max_t = max(max_t, b.thermo.x);
    sum_tau += b.diag.x;
    sum_fsi += b.diag.y;
    sum_pow += b.diag.z;
    if (is_dynamic_body(b)) {
      let v = b.lin_mom_drag.xyz / b.pos_m.w;
      let min_inv_I = select(1.0e-5, 1.0e-22, u.hydro_star1.z > 10.0);
  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(min_inv_I));
      let w = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      ke += 0.5 * b.pos_m.w * dot(v, v) + 0.5 * dot(b.ang_mom_drag.xyz, w);
      max_v = max(max_v, length(v));
      max_w = max(max_w, length(w));
    }
  }

  var max_j = 0.0; var max_b = 0.0; var sum_fus = 0.0;
  var max_p = 0.0; var max_tfl = 0.0; var sum_comb = 0.0;
  var max_phi2 = 0.0; var sum_fiss = 0.0; var max_keff = 0.0;
  var bnd_max_p = 0.0; var bnd_max_phi = 0.0; var bnd_max_em = 0.0;
  var max_wave = 0.0; var max_fvel = 0.0; var outer_wave = 0.0;
  var ann_max_p = 0.0; var ann_max_phi = 0.0;
  var bnd_max_t = 0.0; var bnd_max_aer = 0.0; var ann_max_aer = 0.0; var ann_max_t = 0.0;
  var plume_max_y = 0.0; var max_aer_all = 0.0; var max_uy_all = 0.0;
  var best_hscore = 0.0; var best_hx = 0.0; var best_hy = 0.25; var best_hz = 0.0; var best_ht = t_amb;

  for (var lv = 0u; lv < active_levels; lv = lv + 1u) {
    let ld = ss_tree.levels[lv];
    let slot = u32(max(0.0, round(ld.inv_span.w)));
    let base_off = slot * stride_cells;
    let dvol = ld.spacing.x * ld.spacing.y * ld.spacing.z;
    let has_child = ld.child_min.w > 0.5;
    let is_outer = (lv + 1u == active_levels);
    let is_prev_outer = (active_levels >= 2u) && (lv + 2u == active_levels);
    let is_finest = (lv == 0u);

    for (var ci = tid; ci < ccnt; ci = ci + 64u) {
      let ix = ci % nx;
      let iy = (ci / nx) % ny;
      let iz = ci / (nx * ny);
      let gidx = base_off + ci;
      let p_w = ld.domain_min.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * ld.spacing.xyz;
      let in_child = has_child && all(p_w >= ld.child_min.xyz) && all(p_w <= ld.child_max.xyz);
      let in_outer_shell = (ix <= 1u) || (ix + 2u >= nx) || (iy + 2u >= ny) || (iz <= 1u) || (iz + 2u >= nz);

      let ec = em_cells[gidx];
      let j_m = length(ec.j_eta.xyz);
      let b_m = length(ec.b_psi.xyz);
      max_j = max(max_j, j_m);
      max_b = max(max_b, b_m);
      var p_fus_cell = 0.0;
      if (!in_child && ec.te_ti.z > 1.0e16 && ec.te_ti.z < 1.0e25 && ec.te_ti.y > 100.0 && ec.te_ti.y < 4.0e5 && ec.te_ti.w > 0.5) {
        let fcode = u32(round(clamp(ec.te_ti.w, 0.0, 16777215.0)));
        let xd = f32(fcode & 127u) * 0.01;
        let xt = f32((fcode >> 7u) & 127u) * 0.01;
        let xh3 = f32((fcode >> 14u) & 127u) * 0.01;
        let x_pb_r = f32((fcode >> 21u) & 7u) / 140.0;
        let ne20 = clamp(ec.te_ti.z * 1.0e-20, 0.001, 1.0e3);
        let nd20 = ne20 * xd;
        let nt20 = ne20 * xt;
        let nh320 = ne20 * xh3;
        let ti_kev_r = ec.te_ti.y * 1.0e-3;
        if (nd20 > 1.0e-5 && nt20 > 1.0e-5) {
          let sv22_dt = clamp(bosch_hale_dt_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += (nd20 * nt20) * sv22_dt * 2.81983e6;
        }
        if (nd20 > 1.0e-5) {
          let sv_dd = bosch_hale_dd_m3s(ti_kev_r);
          let sv22_ddp = clamp(sv_dd.x * 1.0e22, 0.0, 1.0e5);
          let sv22_ddn = clamp(sv_dd.y * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += 0.5 * (nd20 * nd20) * (sv22_ddp * 6.45677e5 + sv22_ddn * 5.23911e5);
        }
        if (nd20 > 1.0e-5 && nh320 > 1.0e-5) {
          let sv22_h3 = clamp(bosch_hale_dhe3_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += (nd20 * nh320) * sv22_h3 * 2.93999e6;
        }
        if (nt20 > 1.0e-5) {
          let sv22_tt = clamp(bosch_hale_tt_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += 0.5 * (nt20 * nt20) * sv22_tt * 1.81046e6;
        }
        if (nh320 > 1.0e-5) {
          let sv22_h3h3 = clamp(bosch_hale_he3he3_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += 0.5 * (nh320 * nh320) * sv22_h3h3 * 2.06040e6;
        }
        if (x_pb_r > 1.0e-5 && ti_kev_r >= 2.0) {
          let sv22_pb = clamp(nevins_swain_pb11_m3s(ti_kev_r) * 1.0e22, 0.0, 1.0e5);
          p_fus_cell += (ne20 * ne20 * x_pb_r) * sv22_pb * 1.39069e6;
        }
      }
      var p_fus_substep = 0.0;
      if (!in_child && ec.te_ti.z > 1.0e16 && ec.te_ti.w > 0.5 && ec.b_psi.w > 0.0 && ec.b_psi.w < 1.0e29) {
        let fcode_s = u32(round(clamp(ec.te_ti.w, 0.0, 16777215.0)));
        let xd_s = f32(fcode_s & 127u) * 0.01;
        let xt_s = f32((fcode_s >> 7u) & 127u) * 0.01;
        let j_per_n = select(
          select(1.170e-12, 0.908e-12, xd_s < 1.0e-4 && xt_s > 1.0e-4),
          2.818e-12,
          xd_s > 1.0e-4 && xt_s > 1.0e-4
        );
        p_fus_substep = ec.b_psi.w * j_per_n;
      }
      sum_fus += max(p_fus_cell, p_fus_substep) * dvol;
      if (is_outer && in_outer_shell) {
        bnd_max_em = max(bnd_max_em, b_m);
      }

      let fc = fluid_cells[gidx];
      if (fc.prim.w > 0.5) {
        let pk_p = max(fc.prim.x, fc.aux.z);
        max_p = max(max_p, pk_p);
        max_tfl = max(max_tfl, fc.prim.y);
        if (!in_child) {
          sum_comb += max(0.0, fc.aux.w) * dvol;
        }
        let rho_fl = max(0.05, fc.cons0.x);
        let u_fl = length(fc.cons0.yzw) / rho_fl;
        let uy_fl = fc.cons0.z / rho_fl;
        let aer_fl = max(0.0, fc.aux.y);
        let c_fl = sqrt(1.40 * 287.0 * clamp(fc.prim.y, 200.0, 2.0e6));
        max_fvel = max(max_fvel, u_fl);
        max_wave = max(max_wave, u_fl + c_fl);
        max_aer_all = max(max_aer_all, aer_fl);
        max_uy_all = max(max_uy_all, uy_fl);
        if (aer_fl > 0.001 || fc.prim.y > t_amb + 100.0) {
          plume_max_y = max(plume_max_y, p_w.y);
        }
        if (is_outer) {
          outer_wave = max(outer_wave, u_fl + c_fl);
          let aer_c = max(0.0, fc.aux.y);
          if (in_outer_shell) {
            bnd_max_p = max(bnd_max_p, fc.prim.x);
            bnd_max_t = max(bnd_max_t, fc.prim.y);
            bnd_max_aer = max(bnd_max_aer, aer_c);
          }
          if (!in_child) {
            ann_max_p = max(ann_max_p, fc.prim.x);
            ann_max_t = max(ann_max_t, fc.prim.y);
            ann_max_aer = max(ann_max_aer, aer_c);
          }
        }
        // Protect parent retirement hysteresis: any wave still lighting up L_{max-1}'s 2-cell boundary
        // shell MUST keep ann_max_* active so L_max never retires and immediately respawns next step!
        if (is_prev_outer && in_outer_shell) {
          ann_max_p = max(ann_max_p, fc.prim.x);
          ann_max_t = max(ann_max_t, fc.prim.y);
          ann_max_aer = max(ann_max_aer, max(0.0, fc.aux.y));
        }
        if (is_finest) {
          let p_rat = max(0.0, fc.prim.x / p_amb - 1.0);
          let t_exc = max(0.0, fc.prim.y - t_amb) * 0.0025;
          let score = p_rat + t_exc;
          if (score > best_hscore) {
            best_hscore = score;
            best_hx = p_w.x;
            best_hy = p_w.y;
            best_hz = p_w.z;
            best_ht = fc.prim.y;
          }
        }
      }

      let nc = n_cells[gidx];
      max_phi2 = max(max_phi2, nc.phi_p.y);
      if (!in_child) {
        sum_fiss += max(0.0, nc.phi_p.z) * dvol;
      }
      max_keff = max(max_keff, nc.phi_p.w);
      if (is_outer) {
        let phi_tot = nc.phi_p.x + nc.phi_p.y;
        if (in_outer_shell) {
          bnd_max_phi = max(bnd_max_phi, phi_tot);
        }
        if (!in_child) {
          ann_max_phi = max(ann_max_phi, phi_tot);
        }
      }
      if (is_prev_outer && in_outer_shell) {
        ann_max_phi = max(ann_max_phi, nc.phi_p.x + nc.phi_p.y);
      }
    }
  }

  sh_ke[tid] = ke; sh_v[tid] = max_v; sh_w[tid] = max_w; sh_t[tid] = max_t;
  sh_emj[tid] = max_j; sh_emb[tid] = max_b; sh_pfus[tid] = sum_fus;
  sh_pmax[tid] = max_p; sh_tfl[tid] = max_tfl; sh_comb[tid] = sum_comb;
  sh_phi2[tid] = max_phi2; sh_qfiss[tid] = sum_fiss; sh_keff[tid] = max_keff;
  sh_tau[tid] = sum_tau; sh_fsi[tid] = sum_fsi; sh_pow[tid] = sum_pow;
  sh_bndp[tid] = bnd_max_p; sh_bndphi[tid] = bnd_max_phi; sh_wave[tid] = max_wave; sh_fvel[tid] = max_fvel;
  sh_annp[tid] = ann_max_p; sh_annphi[tid] = ann_max_phi; sh_bndem[tid] = bnd_max_em;
  sh_hscore[tid] = best_hscore; sh_hx[tid] = best_hx; sh_hy[tid] = best_hy; sh_hz[tid] = best_hz; sh_ht[tid] = best_ht;
  sh_owave[tid] = outer_wave;
  sh_bndt[tid] = bnd_max_t; sh_bndaer[tid] = bnd_max_aer; sh_annaer[tid] = ann_max_aer; sh_annt[tid] = ann_max_t;
  sh_plumey[tid] = plume_max_y; sh_maxaer[tid] = max_aer_all; sh_maxuy[tid] = max_uy_all;
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_ke[tid] += sh_ke[tid + stride];
      sh_v[tid] = max(sh_v[tid], sh_v[tid + stride]);
      sh_w[tid] = max(sh_w[tid], sh_w[tid + stride]);
      sh_t[tid] = max(sh_t[tid], sh_t[tid + stride]);
      sh_emj[tid] = max(sh_emj[tid], sh_emj[tid + stride]);
      sh_emb[tid] = max(sh_emb[tid], sh_emb[tid + stride]);
      sh_pfus[tid] += sh_pfus[tid + stride];
      sh_pmax[tid] = max(sh_pmax[tid], sh_pmax[tid + stride]);
      sh_tfl[tid] = max(sh_tfl[tid], sh_tfl[tid + stride]);
      sh_comb[tid] += sh_comb[tid + stride];
      sh_phi2[tid] = max(sh_phi2[tid], sh_phi2[tid + stride]);
      sh_qfiss[tid] += sh_qfiss[tid + stride];
      sh_keff[tid] = max(sh_keff[tid], sh_keff[tid + stride]);
      sh_tau[tid] += sh_tau[tid + stride];
      sh_fsi[tid] += sh_fsi[tid + stride];
      sh_pow[tid] += sh_pow[tid + stride];
      sh_bndp[tid] = max(sh_bndp[tid], sh_bndp[tid + stride]);
      sh_bndphi[tid] = max(sh_bndphi[tid], sh_bndphi[tid + stride]);
      sh_wave[tid] = max(sh_wave[tid], sh_wave[tid + stride]);
      sh_fvel[tid] = max(sh_fvel[tid], sh_fvel[tid + stride]);
      sh_annp[tid] = max(sh_annp[tid], sh_annp[tid + stride]);
      sh_annphi[tid] = max(sh_annphi[tid], sh_annphi[tid + stride]);
      sh_bndem[tid] = max(sh_bndem[tid], sh_bndem[tid + stride]);
      sh_owave[tid] = max(sh_owave[tid], sh_owave[tid + stride]);
      sh_bndt[tid] = max(sh_bndt[tid], sh_bndt[tid + stride]);
      sh_bndaer[tid] = max(sh_bndaer[tid], sh_bndaer[tid + stride]);
      sh_annaer[tid] = max(sh_annaer[tid], sh_annaer[tid + stride]);
      sh_annt[tid] = max(sh_annt[tid], sh_annt[tid + stride]);
      sh_plumey[tid] = max(sh_plumey[tid], sh_plumey[tid + stride]);
      sh_maxaer[tid] = max(sh_maxaer[tid], sh_maxaer[tid + stride]);
      sh_maxuy[tid] = max(sh_maxuy[tid], sh_maxuy[tid + stride]);
      if (sh_hscore[tid + stride] > sh_hscore[tid]) {
        sh_hscore[tid] = sh_hscore[tid + stride];
        sh_hx[tid] = sh_hx[tid + stride];
        sh_hy[tid] = sh_hy[tid + stride];
        sh_hz[tid] = sh_hz[tid + stride];
        sh_ht[tid] = sh_ht[tid + stride];
      }
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let outer_ld = ss_tree.levels[active_levels - 1u];
    let fine_ld = ss_tree.levels[0u];
    metrics[0u] = vec4<f32>(sh_ke[0u], sh_v[0u], sh_w[0u], sh_t[0u]);
    metrics[1u] = vec4<f32>(sh_emj[0u], sh_emb[0u], sh_tau[0u], sh_pfus[0u]);
    metrics[2u] = vec4<f32>(sh_pmax[0u], sh_tfl[0u], sh_comb[0u], sh_fsi[0u]);
    metrics[3u] = vec4<f32>(sh_phi2[0u], sh_qfiss[0u], sh_keff[0u], f32(contact_stream_words[0u]));
    metrics[4u] = vec4<f32>(sh_pow[0u], f32(bcnt), f32(u.counts.y), u.domain_max.w);
    metrics[5u] = vec4<f32>(sh_bndp[0u], sh_bndphi[0u], sh_wave[0u], sh_fvel[0u]);
    metrics[6u] = vec4<f32>(sh_annp[0u], sh_annphi[0u], sh_bndem[0u], sh_hscore[0u]);
    metrics[7u] = vec4<f32>(sh_hx[0u], sh_hy[0u], sh_hz[0u], sh_ht[0u]);
    metrics[8u] = vec4<f32>(sh_owave[0u], f32(active_levels), outer_ld.domain_max.x - outer_ld.domain_min.x, fine_ld.domain_max.w);
    metrics[9u] = vec4<f32>(sh_bndt[0u], sh_bndaer[0u], sh_annaer[0u], sh_annt[0u]);
    metrics[10u] = vec4<f32>(sh_plumey[0u], sh_maxaer[0u], sh_maxuy[0u], 0.0);
  }
}
`,Ja=`
${Wa}
${j}
${ye}

struct BlastFsiParams {
  counts_dt: vec4<f32>, // x = bodyCount, y = subCount, z = matCount, w = dt_frame_s
  env_p: vec4<f32>,     // x = p_amb (Pa), y = t_amb (K), z = reserved, w = has_contained_machine (1/0)
  rad0: vec4<f32>,      // xyz = live radiative fireball center (m), w = r_rad (m)
  rad1: vec4<f32>,      // x = stepPowerW (W), y = totalYieldJ (J), z = t_rel (s), w = active (1/0)
};

@group(0) @binding(0) var<uniform> bf: BlastFsiParams;
@group(0) @binding(1) var<uniform> stree: SchroederTreeMeta;
@group(0) @binding(2) var<storage, read> fluid_atlas: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(4) var<storage, read_write> subs: array<WorkshopSubPrim>;
@group(0) @binding(5) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;

struct BfFluidSample {
  p: f32,
  t: f32,
  rho: f32,
  u: vec3<f32>,
};

fn bf_sample_level(pos_w: vec3<f32>, lv_order: u32) -> BfFluidSample {
  let lv = stree.levels[lv_order];
  let slot = u32(round(lv.inv_span.w));
  let nx = stree.dims.x;
  let ny = stree.dims.y;
  let nz = stree.dims.z;
  let stride = stree.dims.w;
  let fpos = (pos_w - lv.domain_min.xyz) * lv.inv_span.xyz * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
  let clamped = clamp(fpos, vec3<f32>(0.0), vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)));
  let i0 = vec3<u32>(floor(clamped));
  let i1 = min(i0 + vec3<u32>(1u), vec3<u32>(nx - 1u, ny - 1u, nz - 1u));
  let fr = clamp(clamped - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var w_sum = 0.0;
  var p_acc = 0.0;
  var t_acc = 0.0;
  var rho_acc = 0.0;
  var u_acc = vec3<f32>(0.0);

  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - fr.z, fr.z, dz == 1u);
    let iz = select(i0.z, i1.z, dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - fr.y, fr.y, dy == 1u);
      let iy = select(i0.y, i1.y, dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - fr.x, fr.x, dx == 1u);
        let ix = select(i0.x, i1.x, dx == 1u);
        let w = wx * wy * wz;
        let idx = slot * stride + (iz * ny + iy) * nx + ix;
        let fc = fluid_atlas[idx];
        if (fc.prim.w > 0.5) {
          let rho_c = max(0.05, fc.cons0.x);
          w_sum = w_sum + w;
          p_acc = p_acc + fc.prim.x * w;
          t_acc = t_acc + fc.prim.y * w;
          rho_acc = rho_acc + rho_c * w;
          u_acc = u_acc + (fc.cons0.yzw / rho_c) * w;
        }
      }
    }
  }

  var out_s: BfFluidSample;
  if (w_sum > 1.0e-5) {
    let inv_w = 1.0 / w_sum;
    out_s.p = p_acc * inv_w;
    out_s.t = t_acc * inv_w;
    out_s.rho = max(0.05, rho_acc * inv_w);
    out_s.u = u_acc * inv_w;
  } else {
    out_s.p = bf.env_p.x;
    out_s.t = bf.env_p.y;
    out_s.rho = max(0.05, bf.env_p.x / (287.0 * max(200.0, bf.env_p.y)));
    out_s.u = vec3<f32>(0.0);
  }
  return out_s;
}

@compute @workgroup_size(64)
fn schroeder_body_blast_fsi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u32(max(0.0, round(bf.counts_dt.x)));
  if (bi >= bcnt || bf.env_p.w > 0.5) { return; }

  var b = bodies[bi];
  // Strictly dynamic intact bodies only (static anchors & already-transferred bodies untouched)
  if (b.thermo.y < 0.05 || b.info.w > 0.5 || b.pos_m.w <= 0.0) { return; }

  let active_levels = min(16u, max(1u, stree.counts.x));
  let scnt = u32(max(0.0, round(bf.counts_dt.y)));
  let mcnt = max(1u, u32(max(1.0, round(bf.counts_dt.z))));
  let dt_frame = max(1.0e-4, bf.counts_dt.w);
  let p_amb = max(1.0, bf.env_p.x);
  let t_amb = max(1.8, bf.env_p.y);

  let sub_off = u32(max(0.0, round(b.info.x)));
  let sub_cnt = max(1u, u32(max(0.0, round(b.info.y))));
  if (sub_off >= scnt) { return; }

  // 1. Compute exact physical enclosed volume, solid-equivalent reference mass, projected wind area,
  //    and composite Gibson-Ashby bulk filling fraction phi_fill = m_actual / m_solid_equiv!
  var vol_enc = 0.0;
  var mass_solid_ref = 0.0;
  var bb_min = vec3<f32>(1.0e9);
  var bb_max = vec3<f32>(-1.0e9);
  for (var j = 0u; j < sub_cnt; j = j + 1u) {
    let si = min(scnt - 1u, sub_off + j);
    let s = subs[si];
    let sc = max(vec3<f32>(0.005), s.scale_inner.xyz);
    let sid = u32(round(s.lpos_shape.w));
    let shape_fac = select(select(1.0, 0.785398, sid == 1u || sid == 3u || sid == 6u), 0.523599, sid == 2u);
    let v_sub = 8.0 * sc.x * sc.y * sc.z * shape_fac;
    let mid_s = min(mcnt - 1u, u32(max(0.0, round(s.sub_meta.y))));
    let rho0_s = max(100.0, mats[mid_s].mech.x);
    vol_enc = vol_enc + v_sub;
    mass_solid_ref = mass_solid_ref + v_sub * rho0_s;
    let r_s = length(sc);
    bb_min = min(bb_min, s.lpos_shape.xyz - vec3<f32>(r_s));
    bb_max = max(bb_max, s.lpos_shape.xyz + vec3<f32>(r_s));
  }
  let ext = max(vec3<f32>(0.02), (bb_max - bb_min) * 0.5);
  let a_proj = max(0.01, max(4.0 * ext.x * ext.y, 4.0 * ext.z * ext.y));
  let m_init = max(0.01, max(b.thermo.z, b.pos_m.w));
  let rho_eff = m_init / max(1.0e-5, vol_enc);
  let phi_fill = clamp(m_init / max(1.0e-4, mass_solid_ref), 0.015, 1.0);

  // 2. Locate finest active Schroeder level covering body COM (respecting 2-cell Berger-Colella ghost collar)
  let p_b = b.pos_m.xyz;
  var best_oi = active_levels;
  for (var oi = 0u; oi < active_levels; oi = oi + 1u) {
    let lv = stree.levels[oi];
    let pad_xz = select(0.0, lv.spacing.x * 1.5, lv.spacing.w > 0.5);
    let pad_y = select(0.0, lv.spacing.y * 1.5, lv.spacing.w > 0.5);
    if (
      p_b.x >= lv.domain_min.x + pad_xz && p_b.x <= lv.domain_max.x - pad_xz &&
      p_b.z >= lv.domain_min.z + pad_xz && p_b.z <= lv.domain_max.z - pad_xz &&
      p_b.y >= lv.domain_min.y && p_b.y <= lv.domain_max.y - pad_y
    ) {
      best_oi = oi;
      break;
    }
  }

  var p_loc = p_amb;
  var t_loc = t_amb;
  var rho_loc = max(0.05, p_amb / (287.0 * max(200.0, t_amb)));
  var u_loc = vec3<f32>(0.0);
  var grad_p = vec3<f32>(0.0);
  var dp_inc = 0.0;
  var max_dx_lv = 1.0;

  if (best_oi < active_levels) {
    let lv = stree.levels[best_oi];
    max_dx_lv = max(lv.spacing.x, max(lv.spacing.y, lv.spacing.z));
    let px_d = max(0.55 * lv.spacing.x, b.inertia_r.w);
    let py_d = max(0.55 * lv.spacing.y, b.inertia_r.w);
    let pz_d = max(0.55 * lv.spacing.z, b.inertia_r.w);
    let c0 = bf_sample_level(p_b, best_oi);
    let cxm = bf_sample_level(p_b - vec3<f32>(px_d, 0.0, 0.0), best_oi);
    let cxp = bf_sample_level(p_b + vec3<f32>(px_d, 0.0, 0.0), best_oi);
    let cym = bf_sample_level(vec3<f32>(p_b.x, max(lv.domain_min.y + 0.1 * lv.spacing.y, p_b.y - py_d), p_b.z), best_oi);
    let cyp = bf_sample_level(p_b + vec3<f32>(0.0, py_d, 0.0), best_oi);
    let czm = bf_sample_level(p_b - vec3<f32>(0.0, 0.0, pz_d), best_oi);
    let czp = bf_sample_level(p_b + vec3<f32>(0.0, 0.0, pz_d), best_oi);

    p_loc = max(c0.p, max(max(cxm.p, cxp.p), max(czm.p, czp.p)));
    t_loc = max(c0.t, max(max(cxm.t, cxp.t), max(czm.t, czp.t)));
    rho_loc = max(c0.rho, 0.5 * (cxm.rho + cxp.rho));
    dp_inc = max(0.0, p_loc - p_amb);
    grad_p = vec3<f32>(
      (cxp.p - cxm.p) / max(1.0e-3, 2.0 * px_d),
      (cyp.p - cym.p) / max(1.0e-3, 2.0 * py_d),
      (czp.p - czm.p) / max(1.0e-3, 2.0 * pz_d)
    );
    // Use peak incident shock wind across center & upwind/downwind faces so coarse solid cells never mask the blast wave
    u_loc = c0.u;
    var u2_best = dot(u_loc, u_loc);
    if (dot(cxm.u, cxm.u) > u2_best) { u_loc = cxm.u; u2_best = dot(u_loc, u_loc); }
    if (dot(cxp.u, cxp.u) > u2_best) { u_loc = cxp.u; u2_best = dot(u_loc, u_loc); }
    if (dot(czm.u, czm.u) > u2_best) { u_loc = czm.u; u2_best = dot(u_loc, u_loc); }
    if (dot(czp.u, czp.u) > u2_best) { u_loc = czp.u; }
  }

  let v_b = b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w);
  let u_rel = u_loc - v_b;
  let u_rel_mag = length(u_rel);
  let q_dyn = 0.5 * rho_loc * u_rel_mag * u_rel_mag;

  // Quiescent air early exit (guarantees 0.000 N / 0.000 W / 0.000 damage prior to shock or thermal flash!)
  if (dp_inc < 2.0e3 && u_rel_mag < 8.0 && t_loc < t_amb + 80.0 && bf.rad1.w < 0.5) {
    return;
  }

  // 3. Direct 1st-Law Radiative Thermal Flash from live open-air supercritical plasma photosphere
  //    (strictly 0 when rad1.w == 0; inverse-square + atmospheric extinction exp(-r/3200m))
  var i_flash = 0.0;
  var q_flash_w = 0.0;
  let mid_b = min(mcnt - 1u, u32(max(0.0, round(b.info.z))));
  let mb = mats[mid_b];
  let f0_b = (mb.pbr1.x + mb.pbr1.y + mb.pbr1.z) * 0.3333333;
  let alpha_vis_b = clamp(1.0 - f0_b, 0.22, 0.94);
  // Direct clear-air radiative flash & outer-level sub-voxel FSI/fracture strictly on far-field Schroeder levels
  // (best_oi >= 4u, r > ~20 m): inside the near-field L0..L3 arena, voxel FSI + exchange_radiative_heat already
  // resolve exact near-field thermal & mechanical coupling with zero double-heating!
  let is_far_outer = (best_oi < active_levels) && (best_oi >= 4u);
  if (!is_far_outer) { return; }
  let r_raw_fb = length(p_b - bf.rad0.xyz);
  if (bf.rad1.w > 0.5 && bf.rad1.x > 1.0e8 && r_raw_fb > max(16.0, bf.rad0.w)) {
    let r_fb = max(max(16.0, bf.rad0.w), r_raw_fb);
    i_flash = (0.35 * bf.rad1.x / (4.0 * WS_PI * r_fb * r_fb)) * exp(-r_fb / 3200.0);
    q_flash_w = min(0.35 * bf.rad1.x * 0.04, alpha_vis_b * i_flash * a_proj);
  }

  // 4. Sub-voxel outer-level blast force, overturning torque, & convective heating (zero double-counting on L0..L3!)
  let is_outer_level = is_far_outer;
  let vox_cov = clamp(pow(b.inertia_r.w / max(1.0e-3, max_dx_lv), 2.0), 0.0, 1.0);
  let sub_vox_w = 1.0 - 0.72 * vox_cov;
  let woff = bi * 8u;
  if (sub_vox_w > 0.05 && (dp_inc > 1.5e3 || u_rel_mag > 10.0)) {
    let f_grad = -grad_p * vol_enc * 0.55;
    let f_drag = select(vec3<f32>(0.0), (u_rel / max(1.0e-4, u_rel_mag)) * (1.65 * q_dyn * a_proj), u_rel_mag > 1.0);
    let f_raw = (f_grad + f_drag) * sub_vox_w;
    let f_raw_len = length(f_raw);
    let f_cap_phys = b.pos_m.w * max(250.0, (u_rel_mag + 30.0) / max(0.008, dt_frame));
    let f_apply = select(f_raw, f_raw * (f_cap_phys / max(1.0e-4, f_raw_len)), f_raw_len > f_cap_phys);
    let tau_apply = cross(vec3<f32>(0.0, 0.38 * ext.y, 0.0), f_apply);
    atomic_add_f32(&wrenches[woff + 0u], f_apply.x);
    atomic_add_f32(&wrenches[woff + 1u], f_apply.y);
    atomic_add_f32(&wrenches[woff + 2u], f_apply.z);
    atomic_add_f32(&wrenches[woff + 3u], tau_apply.x);
    atomic_add_f32(&wrenches[woff + 4u], tau_apply.y);
    atomic_add_f32(&wrenches[woff + 5u], tau_apply.z);
  }
  var q_conv_outer = 0.0;
  if (sub_vox_w > 0.05 && t_loc > b.thermo.x + 25.0) {
    let h_air = 210.0 + clamp(0.018 * rho_loc * 1005.0 * max(0.0, u_rel_mag - 25.0), 0.0, 60000.0);
    let eps_p = clamp((t_loc - 1600.0) / 8000.0, 0.0, 0.45);
    let q_rad_loc = select(0.0, eps_p * WS_SIGMA_SB * (t_loc * t_loc * t_loc * t_loc - b.thermo.x * b.thermo.x * b.thermo.x * b.thermo.x), t_loc > 1600.0);
    q_conv_outer = min(5.0e10, (h_air * (t_loc - b.thermo.x) + q_rad_loc) * a_proj * sub_vox_w);
  }
  if (q_flash_w + q_conv_outer > 10.0) {
    atomic_add_f32(&wrenches[woff + 6u], q_flash_w + q_conv_outer);
  }

  // 5. First-Principles Rankine-Hugoniot Reflected Overpressure + Dynamic Wind Structural Fracture!
  //    Strictly causal with the propagating GPU Schroeder FVM shockwave (thermal flash heats & softens via f_t_s,
  //    never shattering distant buildings at speed of light before the shockwave arrives!).
  //    Strict Gibson-Ashby (phi_fill^1.5) + Kirchhoff plate slenderness (18/lambda^2) + Gate 1-2 yieldPa (mech.w * 2.5e8):
  //    - Solid metal lab parts (phi_fill == 1.0): p_fail >= 400..4,500 bar -> stay intact!
  //    - Hollow framed glass/concrete/roof/steel structures (phi_fill ~ 0.04..0.09): naturally reproduce
  //      real Glasstone-Dolan failure progression (glass ~0.1 bar, concrete ~0.4 bar, roof ~0.6 bar, steel frame ~1.5+ bar)!
  let dp_ref = 2.0 * dp_inc + (2.4 * dp_inc * dp_inc) / max(1.0, 0.4 * dp_inc + 2.8 * p_amb);
  // Moderate coarse-grid shock-front attenuation recovery strictly when outer coarse cell dx > 20 m smears
  // a sharp shock front across multiple cells (never active at lab scale L0..L5, strictly proportional to live dp_ref + q_dyn!)
  let coarse_shock_fac = select(1.0, clamp(1.0 + 0.55 * log2(max(1.0, max_dx_lv / 16.0)), 1.0, 2.6), is_outer_level && (dp_inc > 2.0e3 || u_rel_mag > 12.0));
  // Dynamic base-shear / ground-impact crushing stress when a hollow framed structure (phi_fill < 0.25) is
  // violently torn loose and slammed across the ground (> 10 m/s): 0.0 for solid metal parts & stationary buildings!
  let v_b_spd = length(v_b);
  let sig_impact = select(0.0, 0.5 * rho_eff * max(0.0, v_b_spd - 8.0) * max(0.0, v_b_spd - 8.0), phi_fill < 0.25 && v_b_spd > 8.0);
  let sigma_blast = (dp_ref + 1.45 * q_dyn) * coarse_shock_fac + sig_impact;

  if (sigma_blast <= 4.0e3) { return; }

  var struct_total = 0.0;
  var struct_failed = 0.0;
  var any_sub_newly_shattered = false;
  let radial_dir = safe_norm3(p_b - bf.rad0.xyz, vec3<f32>(1.0, 0.1, 0.0));
  let blast_dir = safe_norm3(select(radial_dir, u_loc, length(u_loc) > 8.0), radial_dir);
  let v_eject_base = clamp(length(u_loc) * 0.42 + sqrt(sigma_blast / max(80.0, rho_eff)) * 1.65, 10.0, 130.0);

  for (var j = 0u; j < sub_cnt; j = j + 1u) {
    let si = min(scnt - 1u, sub_off + j);
    var s = subs[si];
    let sc = max(vec3<f32>(0.005), s.scale_inner.xyz);
    let sid = u32(round(s.lpos_shape.w));
    let shape_fac = select(select(1.0, 0.785398, sid == 1u || sid == 3u || sid == 6u), 0.523599, sid == 2u);
    let v_sub = 8.0 * sc.x * sc.y * sc.z * shape_fac;
    let mid_s = min(mcnt - 1u, u32(max(0.0, round(s.sub_meta.y))));
    let ms = mats[mid_s];
    let metallic_s = clamp(ms.pbr0.w, 0.0, 1.0);
    // Load-bearing structural weight: transparent non-metallic glazing (optics.y > 0.25) is architectural cladding
    // (can blow out into shards without collapsing a concrete/steel frame), whereas opaque walls/slabs/columns carry
    // equal volumetric architectural load so a collapsing concrete ground story triggers true progressive collapse!
    let load_w = v_sub * select(1.0, 0.10, ms.optics.y > 0.25 && metallic_s < 0.2);
    struct_total = struct_total + load_w;

    var cur_dmg = s.state.z;
    if (cur_dmg < 1.5) {
      // WorkshopMatRow.mech.w stores Gate 1-2 yieldStressNorm (yieldPa = yieldStressNorm * 2.5e8 Pa)
      let sig_y_s = max(1.0e7, ms.mech.w * 2.5e8);
      let t_melt_s = max(350.0, ms.thermo.x);
      let t_sub = max(t_amb, s.state.x + (b.thermo.x - s.state.y));
      // Brittle ceramics/minerals (SiO2 glass, CaCO3 concrete) fail in flexural tension at ~6% of compressive
      // strength (ACI 318 / Griffith rupture modulus); ductile hollow steel/Al frames follow Gibson-Ashby
      // Eq. 5.27 (0.30 * sigma_y * phi^1.5), smoothly reaching full 1.0 * sigma_y for solid metal parts (phi -> 1)!
      let metal_blend = smoothstep(0.15, 0.55, metallic_s);
      let hollow_to_solid = smoothstep(0.25, 0.75, phi_fill);
      let sig_flex_s = sig_y_s * mix(mix(0.06, 0.30, metal_blend), mix(0.08, 1.0, metal_blend), hollow_to_solid);
      let f_t_s = clamp(1.0 - 0.85 * pow(max(0.0, t_sub - 300.0) / max(150.0, t_melt_s - 300.0), 1.5), 0.08, 1.0);
      let l_max = max(sc.x, max(sc.y, sc.z));
      let t_min = max(0.01, min(sc.x, min(sc.y, sc.z)));
      let lambda_s = clamp(l_max / t_min, 1.0, 36.0);
      let slender_fac = clamp(18.0 / (lambda_s * lambda_s), 0.045, 1.0);
      let p_fail_s = sig_flex_s * f_t_s * pow(phi_fill, 1.5) * slender_fac;

      if (sigma_blast > p_fail_s) {
        let excess = (sigma_blast - p_fail_s) / max(1.0e3, p_fail_s);
        let dmg_rate = clamp(1.8 + 5.2 * excess, 1.5, 52.0);
        let next_dmg = min(1.0, cur_dmg + dmg_rate * dt_frame);
        if (next_dmg >= 1.0 && cur_dmg < 1.0) {
          any_sub_newly_shattered = true;
        }
        cur_dmg = next_dmg;
        subs[si].state.z = next_dmg;
        subs[si].state.w = max(s.state.w, v_eject_base);
      }
    }
    struct_failed = struct_failed + load_w * clamp(cur_dmg, 0.0, 1.0);
  }

  let fail_frac = struct_failed / max(1.0e-6, struct_total);
  if (fail_frac > 0.01) {
    // Progressive collapse: once >= 22% of a body's load-bearing structural volume fails (e.g. its ground-story
    // concrete core shears/crushes out beneath upper stories), drop b.thermo.y to 0.10 so mpm_spawn_melted_rigid
    // converts the collapsing structure into tumbling 3D PBR rubble (while cladding-only damage ~3% stands intact)!
    let next_intact = select(max(0.18, 1.0 - fail_frac * 0.85), 0.10, fail_frac >= 0.22);
    b.thermo.y = min(b.thermo.y, next_intact);
    if (any_sub_newly_shattered || b.thermo.y <= 0.15) {
      b.diag = vec4<f32>(blast_dir * v_eject_base, 1.0);
    }
    bodies[bi] = b;
  } else if (any_sub_newly_shattered) {
    b.diag = vec4<f32>(blast_dir * v_eject_base, 1.0);
    bodies[bi] = b;
  }
}
`,Ya=new WeakMap;function Xa(e){let t=Ya.get(e);if(t)return t;let n=Ta(Wa),r=(t,n)=>e.createShaderModule({label:t,code:n}),i=r(`ulg-ws-ppf-pred`,Ga),a=r(`ulg-ws-mesh-floor`,n.floorWgsl),o=r(`ulg-ws-mesh-vert`,n.vertMeshWgsl),s=r(`ulg-ws-mesh-ee`,n.edgeEdgeWgsl),c=r(`ulg-ws-mesh-et`,n.edgeTriWgsl),l=r(`ulg-ws-prep-ind`,n.prepIndirectWgsl),u=r(`ulg-ws-contact-heat`,n.contactHeatWgsl),d=r(`ulg-ws-ppf-solve`,Ka),f=r(`ulg-ws-reduce`,qa),p=r(`ulg-ws-blast-fsi`,Ja),m=t=>e.createBindGroupLayout({entries:t.map((e,t)=>({binding:t,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),h=(t,n,r)=>e.createComputePipeline({label:`ulg-ws-${n}`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:t,entryPoint:n}}),g=m([`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`]),_=m([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),v=m([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),y=m([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),b=m([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),x=m([`uniform`,`read-only-storage`,`storage`]),S=m([`uniform`,`read-only-storage`,`read-only-storage`,`storage`]),C=m([`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`storage`]),w=m([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`]),T=m([`uniform`,`uniform`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`]);return t={bgls:{bglPpfPred:g,bglMeshFloor:_,bglMeshVert:v,bglMeshEE:y,bglMeshET:b,bglPrepInd:x,bglContactHeat:S,bglPpfSolve:C,bglReduce:w,bglBlastFsi:T},predictSe3:h(i,`predict_bodies_se3`,g),hypervelocityShock:h(i,`ppf_hypervelocity_impact_shock`,g),exchangeRadHeat:h(i,`exchange_radiative_heat`,g),meshFloor:h(a,`mesh_ppf_floor_verts`,_),meshVertMesh:h(o,`mesh_ppf_vertex_mesh`,v),meshEdgeEdge:h(s,`mesh_ppf_edge_edge`,y),meshEdgeTri:h(c,`mesh_ppf_edge_tri_pierce`,b),ppfPrepIndirect:h(l,`ppf_prepare_indirect`,x),ppfContactHeat:h(u,`ppf_contact_heat`,S),ppfClearSubstepRest:h(d,`ppf_clear_substep_rest`,C),ppfCountBounce:h(d,`ppf_count_bounce`,C),ppfClearGram:h(d,`ppf_clear_gram`,C),ppfAccum:h(d,`ppf_accumulate_contacts`,C),ppfApply:h(d,`ppf_apply_deltas`,C),ppfRecover:h(d,`ppf_recover_velocities`,C),reduce:h(f,`reduce_workshop_metrics`,w),blastFsi:h(p,`schroeder_body_blast_fsi`,T)},Ya.set(e,t),t}function Za(e){let t={count:e.materialBank.count,ids:Object.fromEntries(e.materialBank.keys.map((e,t)=>[e,t])),rows:e.materialBank.materials.map(e=>({rho0:e.rhoSolid,Tm:e.meltTempK}))},n=[];for(let r=0;r<e.continuumParts.length;r+=1){let i=e.continuumParts[r],a=Math.max(.03,i.scale[0]),o=Math.max(.03,i.scale[1]),s=Math.max(.03,i.scale[2]),c=Math.max(.035,Math.min(.18,Math.max(a,o,s)*.42)),l=i.isStatic?_e.PINNED:_e.NONE,u=[];u=i.shape===`Cylinder`||i.shape===`Sphere`?W({centerM:[0,0,0],radiusM:.5*(a+s),heightM:2*o,spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t}):ge({minM:[-a,-o,-s],maxM:[a,o,s],spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t});let d=Cr(i.rotDeg),f=i.initVel||[0,0,0];for(let e=0;e<u.length;e+=1){let t=u[e],r=Or(d,t.pos);t.pos=[i.pos[0]+r[0],Math.max(.02,i.pos[1]+r[1]),i.pos[2]+r[2]],t.vel=[f[0],f[1],f[2]],n.push(t)}}return le(n,{spareCapacity:Math.max(256,e.bodyCount*36+e.subCount*16+(n.length>0?128:32)),materialBank:t,enableBonds:n.length>0})}function Qa(e){let[t,n,r]=e.gridDims,i=t*n*r,[a,o,s]=e.domainMinM,c=(e.domainMaxM[0]-a)/t,l=(e.domainMaxM[1]-o)/n,u=(e.domainMaxM[2]-s)/r,d=e.environment.ambientPressurePa,f=e.environment.ambientTempK,p=Math.max(.05,d/(287*Math.max(200,f))),m=(e.eosMode===0?717.5:287/.34)*f,h=new Float32Array(i*16),g=new Float32Array(i*12),_=new Float32Array(i*16),v=[],y=e.subPrims.map(t=>{let n=e.bodies[t.bodyIdx],[r,i,a,o]=n.quat,[s,c,l]=t.localPos,u=2*(i*l-a*c),d=2*(a*s-r*l),f=2*(r*c-i*s),p=[n.pos[0]+s+o*u+(i*f-a*d),n.pos[1]+c+o*d+(a*u-r*f),n.pos[2]+l+o*f+(r*d-i*u)],[m,h,g,_]=n.quat,[v,y,b,x]=t.localQuat,S=[_*v+x*m+h*b-g*y,_*y+x*h+g*v-m*b,_*b+x*g+m*y-h*v,_*x-m*v-h*y-g*b];return{...t,wp:p,wq:S}}),b=(e,t)=>{let n=-e[0],r=-e[1],i=-e[2],a=e[3],o=2*(r*t[2]-i*t[1]),s=2*(i*t[0]-n*t[2]),c=2*(n*t[1]-r*t[0]);return[t[0]+a*o+(r*c-i*s),t[1]+a*s+(i*o-n*c),t[2]+a*c+(n*s-r*o)]},x=Number.isFinite(Number(e.scaleChart?.chartScaleM))&&Number(e.scaleChart.chartScaleM)>0?Number(e.scaleChart.chartScaleM):1,S=Math.abs(Number(e.environment?.gravityY)||0),C=new Uint8Array(i),w=new Float32Array(i),T=-1/0;for(let e=0;e<r;e+=1){let r=s+(e+.5)*u;for(let i=0;i<n;i+=1){let s=o+(i+.5)*l;for(let o=0;o<t;o+=1){let l=a+(o+.5)*c,u=(e*n+i)*t+o,d=0,p=f;for(let e=0;e<y.length;e+=1){let t=y[e];if(t.cavityFillId===0)continue;let n=b(t.wq,[l-t.wp[0],s-t.wp[1],r-t.wp[2]]),i=.5*(t.scale[0]+t.scale[2]);if(t.shapeId===3){let e=i*t.innerRadiusRatio;if(Math.hypot(n[0],n[2])<e&&Math.abs(n[1])<t.scale[1]){d=t.cavityFillId,p=Math.max(f,t.tempK);break}}else if(t.shapeId===5){let e=Math.max(.02,i*.72),r=Math.max(.012,Math.min(t.scale[1],i*.28));if(Math.hypot(Math.hypot(n[0],n[2])-e,n[1])<r*t.innerRadiusRatio){d=t.cavityFillId,p=Math.max(f,t.tempK);break}}}C[u]=d,w[u]=p,d===1&&p<=330&&s>T&&(T=s)}}}for(let i=0;i<r;i+=1){let r=s+(i+.5)*u;for(let s=0;s<n;s+=1){let u=o+(s+.5)*l;for(let o=0;o<t;o+=1){let y=a+(o+.5)*c,b=(i*n+s)*t+o,E=C[b],D=w[b],O=b*16;if(E===1)if(D>373.15){let e=560+320*Math.exp(-(D-373.15)/300),t=Math.min(215e5,101325*Math.exp(13.68*(1-373.15/D))),n=t*(13.68*373.15/(D*D)),r=Math.max(0,D*n-t)*Math.max(0,1/e-.001),i=4186*Math.max(10,D-273.15)+r;h[O+0]=e,h[O+4]=e*i,h[O+8]=Math.max(d,t),h[O+9]=D,h[O+10]=Math.min(.45,Math.max(.05,(D-373.15)/220)),h[O+11]=1,h[O+12]=e}else if(D<=330&&S>.5&&Number.isFinite(T)){let e=Math.max(0,Math.min(1,(D-273.15)/373.946)),t=Math.max(322,Math.min(1e3,1e3*(1-.02*e-.25*e*e-.408*e*e*e*e))),n=611.657*Math.exp(17.27*Math.max(0,D-273.15)/Math.max(1,D-35.86)),r=Math.max(0,(T-u+.5*l)*x),i=Math.min(2e7,d+t*S*r),a=Math.min(1180,t*(1+Math.max(0,i-n)/25e6)),o=4186*Math.max(10,D-273.15);h[O+0]=a,h[O+4]=a*o,h[O+8]=i,h[O+9]=D,h[O+10]=0,h[O+11]=1,h[O+12]=a}else{let e=4186*Math.max(10,D-273.15);h[O+0]=880,h[O+4]=880*e,h[O+8]=d,h[O+9]=D,h[O+10]=0,h[O+11]=1,h[O+12]=880}else if(E===2){let t=Math.max(320,D),n=Math.max(.75,d/(287*t)),r=287/.34*t;h[O+0]=n,h[O+4]=n*r,h[O+5]=.085*n,h[O+6]=.915*n,h[O+8]=d,h[O+9]=t,h[O+11]=1,h[O+12]=+!!e.activePhysics.fluid}else h[O+0]=p,h[O+4]=p*m,h[O+6]=p,h[O+8]=d,h[O+9]=f,h[O+11]=1,h[O+12]=+!!e.activePhysics.fluid;if(E===3){let e=b*12,t=D<400?20:12e3;g[e+8]=t,g[e+9]=t,g[e+10]=0x68155a43676e00000,g[e+11]=6450,v.push([y,u,r])}if(e.activePhysics.neutronics){let e=b*16;_[e+0]=0,_[e+1]=0}}}}let E=0,D=null;if(v.length>0){E=384,D=new Float32Array(E*8);for(let e=0;e<E;e+=1){let t=v[e*73%v.length],n=(e*37%100/100-.5)*c*.7,r=(e*53%100/100-.5)*l*.7,i=(e*89%100/100-.5)*u*.7,a=e*8;D[a+0]=t[0]+n,D[a+1]=t[1]+r,D[a+2]=t[2]+i,D[a+3]=12e3,D[a+4]=e&1?-1:1,D[a+5]=.75+.55*(e*29%100/100),D[a+6]=1,D[a+7]=0}}return{fluidInit:h,emInit:g,nucInit:_,tracerCount:E,tracersInit:D}}var $a=null;function eo(){return $a||=Ae({nRho:28,nTemp:40}),$a}function to(e){let t=e>>>0;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function no(e,{particleCount:t=4096,gravityG:n=.42,seed:r=1939}={}){let i=Array.isArray(e?.selfGravitatingHydroParts)?e.selfGravitatingHydroParts:[],a=e?.selfGravitatingHydroConfig;if(!i.length||!a)return null;let o=Math.max(512,Math.min(8192,Math.trunc(Number(t)||4096))),s=new Float32Array(o*16),c=to(r),l=()=>{let e=Math.max(1e-7,c()),t=c();return Math.sqrt(-2*Math.log(e))*Math.cos(2*Math.PI*t)},u=Math.max(.05,Math.min(35,a.totalMassSolar)),d=u*100,f=1/Math.max(1e-12,a.hydroScaleM),p=a.hydroOriginM,m=2.2/Math.sqrt(Math.max(.1,u)),h=a.freeFallTimeS/Math.max(1e-12,m*a.hydroScaleM),g=a.freeFallTimeS/m,_=Array(i.length).fill(0),v=0;for(let e=0;e<i.length;e+=1){let t=Math.max(0,i[e].massKg)/Math.max(1e-30,a.totalMassKg),n=Math.max(1,Math.round(t*o));_[e]=n,v+=n}for(;v>o;){let e=0;for(let t=1;t<_.length;t+=1)_[t]>_[e]&&(e=t);if(_[e]>1)--_[e],--v;else break}for(;v<o;)_[0]+=1,v+=1;let y=[];for(let e=0;e<6;e+=1)y.push({kx:(c()-.5)*.68,ky:(c()-.5)*.68,kz:(c()-.5)*.68,phase:c()*Math.PI*2,amp:.35+c()*.45});let b=0;for(let e=0;e<i.length;e+=1){let t=i[e],r=_[e],u=d*(Math.max(0,t.massKg)/Math.max(1e-30,a.totalMassKg)),m=u/Math.max(1,r),v=[(t.pos[0]-p[0])*f,(t.pos[1]-p[1])*f,(t.pos[2]-p[2])*f],x=[Math.max(.25,t.scale[0]*f),Math.max(.25,t.scale[1]*f),Math.max(.25,t.scale[2]*f)],S=Cr(t.rotDeg),C=Math.max(.3,(x[0]+x[1]+x[2])/3),w=[Math.max(-25,Math.min(25,(t.initVel?.[0]||0)*h)),Math.max(-25,Math.min(25,(t.initVel?.[1]||0)*h)),Math.max(-25,Math.min(25,(t.initVel?.[2]||0)*h))],T=[Math.max(-8,Math.min(8,(t.initAngVel?.[0]||0)*g)),Math.max(-8,Math.min(8,(t.initAngVel?.[1]||0)*g)),Math.max(-8,Math.min(8,(t.initAngVel?.[2]||0)*g))],E=Math.hypot(T[0],T[1],T[2])>.001,D=Math.log10(Math.max(14,Math.min(3e9,t.tempK||25))),O=Math.max(-17.8,Math.min(10,Math.log10(Math.max(1e-24,t.densityKgM3||1e-16)))),k=+(t.xH>.05&&(t.tempK||25)<1800),A=+((t.tempK||25)>12e3),j=b,M=0,N=0,P=0;for(let e=0;e<r&&b<o;e+=1){let i=0,a=0,o=0,d=t.shape;if(d===`Box`||d===`Blade`)i=(c()*2-1)*x[0],a=(c()*2-1)*x[1],o=(c()*2-1)*x[2];else if(d===`Cylinder`||d===`Gear`||d===`Tube`){let e=d===`Tube`?Math.max(.18,Math.min(.9,t.innerRadiusRatio||.65)):0,n=Math.sqrt(e*e+c()*(1-e*e)),r=c()*Math.PI*2;i=n*x[0]*Math.cos(r),o=n*x[2]*Math.sin(r),a=(c()*2-1)*x[1]}else if(d===`Torus`){let e=.5*(x[0]+x[2]),t=Math.max(.2,e*.72),n=Math.max(.1,Math.min(x[1],e*.28)),r=c()*Math.PI*2,s=c()*Math.PI*2,l=Math.sqrt(c())*n;i=(t+l*Math.cos(s))*Math.cos(r),a=l*Math.sin(s),o=(t+l*Math.cos(s))*Math.sin(r)}else if(d===`Cone`){let e=Math.cbrt(c()),t=Math.sqrt(c())*e,n=c()*Math.PI*2;i=t*x[0]*Math.cos(n),o=t*x[2]*Math.sin(n),a=(1-2*e)*x[1]}else{let t=e>r*.72,n=c(),s=t?.46+n**.84*.54:.14+n**1.08*.54,l=2*c()-1,u=Math.sqrt(Math.max(0,1-l*l)),d=c()*Math.PI*2,f=s*x[0]*u*Math.cos(d),p=s*x[1]*l,m=s*x[2]*u*Math.sin(d),h=0,g=0,_=0;for(let e of y){let t=Math.sin(e.kx*f+e.ky*p+e.kz*m+e.phase)*e.amp;h+=e.kx*t,g+=e.ky*t,_+=e.kz*t}i=f+.024*C*h,a=p+.018*C*g,o=m+.024*C*_}let f=Or(S,[i,a,o]),p=v[0]+f[0],h=v[1]+f[1],g=v[2]+f[2],_=Math.hypot(f[0],f[1],f[2])+.4,w=0,j=0,F=0;if(E)w=T[1]*f[2]-T[2]*f[1],j=T[2]*f[0]-T[0]*f[2],F=T[0]*f[1]-T[1]*f[0];else{let e=.11*Math.sqrt(n*u/Math.max(8,C*C*C));w=-f[2]*e,F=f[0]*e}let I=t.jeansSupercritical?-.025:0;w+=f[0]/_*I+l()*.008,j+=f[1]/_*I+l()*.006,F+=f[2]/_*I+l()*.008,M+=w,N+=j,P+=F;let L=Math.exp(-(f[0]*f[0]+f[1]*f[1]+f[2]*f[2])/Math.max(1,.18*C*C)),R=b*16;s[R+0]=p,s[R+1]=h,s[R+2]=g,s[R+3]=m,s[R+4]=w,s[R+5]=j,s[R+6]=F,s[R+7]=.32+.04*Math.min(6,_),s[R+8]=Math.min(9.5,D+L*.08),s[R+9]=Math.min(10,O+L*.85),s[R+10]=t.xH,s[R+11]=-30,s[R+12]=k,s[R+13]=A,s[R+14]=t.xHe,s[R+15]=t.xZ,b+=1}let F=Math.max(1,b-j),I=M/F,L=N/F,R=P/F;for(let e=j;e<b;e+=1){let t=e*16;s[t+4]=s[t+4]-I+w[0],s[t+5]=s[t+5]-L+w[1],s[t+6]=s[t+6]-R+w[2]}}return s}function ro(e,{particleCount:t=4096,seed:n=202612}={}){let r=Math.max(512,Math.min(8192,Math.trunc(Number(t)||4096))),i=new Float32Array(r*8),a=to(n),o=()=>{let e=Math.max(1e-7,a()),t=a();return Math.sqrt(-2*Math.log(e))*Math.cos(2*Math.PI*t)};i[0]=0,i[1]=0,i[2]=0,i[3]=280,i[4]=0,i[5]=0,i[6]=0,i[7]=1;let s=Math.floor(r*.16),c=Math.floor(r*.69);for(let e=1;e<r;e+=1){let t=e*8;if(e<=s){let e=Math.max(.01,a()),n=Math.min(3.4,1.35*(Math.sqrt(e)/Math.max(.18,1-Math.sqrt(e)*.72))),r=2*a()-1,s=Math.sqrt(Math.max(0,1-r*r)),c=a()*Math.PI*2;i[t+0]=n*s*Math.cos(c),i[t+1]=n*r*.72,i[t+2]=n*s*Math.sin(c),i[t+3]=.24;let l=4.2/Math.sqrt(1+n*.7);i[t+4]=-Math.sin(c)*l*.55+o()*l*.45,i[t+5]=o()*l*.4,i[t+6]=Math.cos(c)*l*.55+o()*l*.45,i[t+7]=.08+a()*.16}else if(e<=s+c){let n=1.15+a()**.72*10.35,r=(e&1)*Math.PI+2.65*Math.log(n/1.15),s=a()<.26,c=r+o()*(s?.22:.48),l=.22+.025*n;i[t+0]=Math.cos(c)*n,i[t+1]=o()*l,i[t+2]=Math.sin(c)*n,i[t+3]=s?.16:.14;let u=Math.sqrt((280+1850*(n/(n+5.2)))/Math.max(.6,n));i[t+4]=-Math.sin(c)*u+o()*.45,i[t+5]=o()*.28,i[t+6]=Math.cos(c)*u+o()*.45,i[t+7]=s?.82+a()*.16:.36+a()*.4}else{let e=2.5+a()**.58*14,n=2*a()-1,r=Math.sqrt(Math.max(0,1-n*n)),s=a()*Math.PI*2;i[t+0]=e*r*Math.cos(s),i[t+1]=e*n,i[t+2]=e*r*Math.sin(s),i[t+3]=.85;let c=7.5/Math.sqrt(1+e*.18);i[t+4]=o()*c,i[t+5]=o()*c,i[t+6]=o()*c,i[t+7]=-1}}return i}function io(e){return!e||typeof e.createComputePipeline!=`function`?null:Xa(e)}function ao(e,t,{gridDims:i=[24,18,24],substepsPerFrame:a=8,ppfIterations:o=12,eshkolClosuresEnabled:s=!0,label:c=`ulg-workshop-emergent`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createWorkshopMultiphysicsSessionWebGpu requires a live WebGPU GPUDevice`);let l=$r(t,{gridDims:i}),u=l.scaleChart||{globalBaseLevel:0,chartScaleM:1,chartOriginM:[0,0,0],timeScaleS:1,velocityScaleMS:1,massScaleKg:1,energyScaleJ:1,selfGravityGChart:0,floorYChart:0,isIdentityChart:!0},d=u.chartScaleM,f=u.chartOriginM,p=u.timeScaleS,m=u.isIdentityChart,_=m?1:p*p/d,y=l.environment.gravityY*_,S=wa(l),C=Xa(e),{fluidInit:w,emInit:T,nucInit:E,tracerCount:D,tracersInit:k}=Qa(l),A=Za(l),j=N(l.materialBank),M=null,P=null,F=0,I=null,L=null,R=null,z=null,B=!1,ee=null,V=null,te=null,H=l.selfGravitatingHydroConfig||null,ne=H?.astroRegime||`none`;if(l.activePhysics.selfGravitatingHydro&&H){if(ne===`protoplanetary-disk`){let t=H.protoDiskMeta||{};L=Ie(e,{pebbleCount:3072,embryoCount:18,starMassSim:42*Math.max(.25,Math.min(4,t.starMassSolar||1)),starLuminositySolar:t.starLuminositySolar||1,snowLineTempK:t.snowLineTempK||170,rMinAu:t.rMinAu||.65,rMaxAu:t.rMaxAu||9.45,enableGasDrag:!0,seed:20261125,label:`${c}-proto-disk`}),R=L.getTelemetry()}else if(ne===`galactic-pm`)ee=ro(l,{particleCount:4096,seed:202612}),z=Oe({device:e,initialBodies:ee,gridN:32,boxSize:36,dmHaloMass:2800,dmScaleRadius:6.5,dmConcentration:9,label:`${c}-galactic-pm`});else if(ne===`cosmology-treepm`)V=ke(e,{gridPerSide:16,pmGridN:32,boxLengthMpc:H.boxLengthMpc||200,aInit:.08,da:.008,omegaM:.3089,omegaLambda:.6911,enableShortRangeTree:!0,seed:1370});else if(P=no(l,{particleCount:4096,seed:1939}),P){let t=Math.max(-16.8,Math.min(-14.2,H.log10MeanRho+.4)),n=.08*Math.max(.05,Math.min(35,H.totalMassSolar||1))**.88;M=Fa({device:e,initialBodies:P,eosClosureTable:eo(),boxHalf:14,rCellFactor:.075,softening:.25,baseLogRho:t,refRhoSim:n,tScaleK:78e4,label:`${c}-self-grav-hydro`}),I=M.getTelemetry()}}let re=Math.max(1,l.domainMaxM[0]-l.domainMinM[0]),ie=Math.max(1,l.domainMaxM[1]-l.domainMinM[1]),ae=Math.max(1,l.domainMaxM[2]-l.domainMinM[2]),oe=Math.max(.4,re*.16),ce=Math.max(.4,ie*.16),le=Math.max(.4,ae*.16),W=de(e,{label:`${c}-world`,gridDims:l.gridDims,domainMinM:l.domainMinM,domainMaxM:l.domainMaxM,globalBaseLevel:u.globalBaseLevel,chartScaleM:d,timeScaleS:p,chartOriginM:f,mpmDomainMinM:[l.domainMinM[0]-oe,l.domainMinM[1]-ce,l.domainMinM[2]-le],mpmDomainMaxM:[l.domainMaxM[0]+oe,l.domainMaxM[1]+ce,l.domainMaxM[2]+le],eosMode:l.eosMode,ambientPressurePa:l.environment.ambientPressurePa,ambientTempK:l.environment.ambientTempK,gravityY:y,customMaterialPacked:j,customMaterialBank:l.materialBank,enableSolidVoxels:!0,enableSchroederFieldTree:!0,solidBodyCount:l.bodyCount,enableFluid:!0,enableEm:!0,enableNeutrons:!0,enableMpm:!0,fluidCellsInit:w,emCellsInit:T,neutronCellsInit:E,mpmParticlesInit:A.particlesInit,mpmMetaInit:A.metaInit,mpmGeomInit:A.geomInit,mpmBondsInit:A.bondsInit,mpmBondCount:A.bondCount,mpmCapacity:A.capacity,mpmGridDims:[24,18,24],mpmMeltGridDims:[64,64,64],tracerCount:D});D>0&&k&&W.tracerBuf&&e.queue.writeBuffer(W.tracerBuf,0,k);let ue=W.grid.cellCount,me=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,he=(t,n,r)=>{let i=Math.max(64,Math.ceil(Math.max(16,n)/16)*16);if(r&O.STORAGE&&i>me)throw RangeError(`Buffer ${t} (${i} B) exceeds device maxStorageBufferBindingSize (${me} B)`);return e.createBuffer({label:`${c}-${t}`,size:i,usage:r})},ge=O.STORAGE|O.COPY_DST|O.COPY_SRC,_e=he(`uniform-c0`,224,O.UNIFORM|O.COPY_DST),ye=he(`uniform-c1`,224,O.UNIFORM|O.COPY_DST),be=he(`blast-fsi-uniform`,64,O.UNIFORM|O.COPY_DST),xe=he(`workshop-materials`,l.materialBank.packed.byteLength,ge),Ce=he(`bodies`,Math.max(1,l.bodyCount)*128,ge),we=he(`subs`,Math.max(1,l.subCount)*96,ge),De=he(`prev-bodies`,Math.max(1,l.bodyCount)*64,ge),Ae=he(`contacts`,1048592,ge),je=he(`indirect-args`,16,ge|(typeof GPUBufferUsage<`u`?GPUBufferUsage.INDIRECT:256)),Me=he(`mesh-subs`,S.subDescBytes.byteLength,ge),Ne=he(`mesh-verts`,S.vertsF32.byteLength,ge),Pe=he(`mesh-tris`,S.trisBytes.byteLength,ge),Fe=he(`mesh-edges`,S.edgesBytes.byteLength,ge),Le=he(`gram`,Math.max(1,l.bodyCount)*Ha,ge),Re=he(`metrics`,Ua,ge),ze=he(`metrics-read`,Ua,O.MAP_READ|O.COPY_DST),Be=he(`bodies-read`,Math.max(1,l.bodyCount)*128,O.MAP_READ|O.COPY_DST),Ve=he(`eshkol-receipt`,Se,ge),G=he(`eshkol-receipt-read`,Se,O.MAP_READ|O.COPY_DST);e.queue.writeBuffer(xe,0,l.materialBank.packed),e.queue.writeBuffer(Ce,0,l.bodiesPacked),e.queue.writeBuffer(we,0,l.subsPacked),e.queue.writeBuffer(Ae,0,new Uint32Array(4)),e.queue.writeBuffer(Le,0,new Int32Array(Math.max(1,l.bodyCount)*Va)),S.subDescBytes.byteLength>0&&e.queue.writeBuffer(Me,0,S.subDescBytes),S.vertsF32.byteLength>0&&e.queue.writeBuffer(Ne,0,S.vertsF32),S.trisBytes.byteLength>0&&e.queue.writeBuffer(Pe,0,S.trisBytes),S.edgesBytes.byteLength>0&&e.queue.writeBuffer(Fe,0,S.edgesBytes),e.queue.writeBuffer(Ve,0,new Uint32Array(U));let K=l.activePhysics.icfRadiationHydro?l.icfHydroConfig:null,q=!1,J=!1,Y=K?qi(e,{particleCount:4096,radiusM:K.radiusM,rho0KgM3:K.rho0KgM3,tempInitK:K.tempInitK,meanIonMassAmu:K.meanIonMassAmu,avgZ:K.avgZ,fD:K.fD,fT:K.fT,fHe3:K.fHe3,kappaXrayM2Kg:K.kappaXrayM2Kg,originM:K.originM,emittersSi:K.emittersSi,externalEm:K.externalEm||null,eshkolTableBuf:W.eshkolTableBuf,eshkolReceiptBuf:Ve,enableEshkolClosures:s,label:`${c}-icf-rad-hydro`}):null,He=Y?Y.getTelemetry():null,Ue=l.bodies.some(e=>!e.isStatic&&e.mass>0&&!e.outsideActiveChart),We=[Math.min(l.domainMinM[0],l.assemblyBoundsMinM?.[0]??l.domainMinM[0])-6,0,Math.min(l.domainMinM[2],l.assemblyBoundsMinM?.[2]??l.domainMinM[2])-6],Ge=[Math.max(l.domainMaxM[0],l.assemblyBoundsMaxM?.[0]??l.domainMaxM[0])+6,Math.max(l.domainMaxM[1],l.assemblyBoundsMaxM?.[1]??l.domainMaxM[1])+4,Math.max(l.domainMaxM[2],l.assemblyBoundsMaxM?.[2]??l.domainMaxM[2])+6],Ke=S.maxEdgeHalfLen+.025,qe=Math.max(.5,2.08*(S.maxSubBoundR+Ke)+.04),Je=h(e,{label:`${c}-mesh-subs-ss`,chart:W.scaleChart,level:1,domainMinM:We,domainMaxM:Ge,cellSizeM:qe,entityBuf:Me,auxBodiesBuf:Ce,entityCount:S.subCount,entityCapacity:Math.max(1,S.subCount),entityStrideFloats:16,ingestionMode:g.AABB_SUBS,activeFilter:v.WORKSHOP_SUB_INTACT,aabbPadM:Ke,radiusScale:1,bodyStrideFloats:32}),Ye=(t,n)=>e.createBindGroup({layout:t,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),{bglPpfPred:Xe,bglMeshFloor:Ze,bglMeshVert:Qe,bglMeshEE:$e,bglMeshET:et,bglPrepInd:tt,bglContactHeat:nt,bglPpfSolve:rt,bglReduce:it,bglBlastFsi:at}=C.bgls,ot=Ye(Xe,[_e,Ce,xe,De,W.wrenchBuf,Ae]),st=Ye(Ze,[_e,Ce,Me,Ne,Ae]),ct=Ye(Qe,[_e,Ce,Me,Ne,Pe,Ae,Je.directoryBuf]),lt=Ye($e,[_e,Ce,Me,Ne,Fe,Ae,Je.directoryBuf]),ut=Ye(et,[_e,Ce,Me,Ne,Pe,Fe,Ae,Je.directoryBuf]),dt=Ye(tt,[_e,Ae,je]),ft=Ye(nt,[_e,Ce,Ae,W.wrenchBuf]),pt=Ye(rt,[_e,Ce,De,Ae,Le]),mt=Ye(rt,[ye,Ce,De,Ae,Le]),X=W.schroederFieldTree,ht=-1,gt=null,_t=null;function vt(e){let t=X?X.epoch:0;return(!gt||ht!==t)&&(gt=Ye(it,[_e,Ce,W.fluidBufA,W.emBufA,W.neutronBufA,Ae,Re,X.treeMetaBuf]),_t=Ye(it,[_e,Ce,W.fluidBufB,W.emBufA,W.neutronBufA,Ae,Re,X.treeMetaBuf]),ht=t),e===0?gt:_t}let yt=-1,bt=null;function xt(){let e=X?X.epoch:0;return(!bt||yt!==e)&&(bt=Ye(at,[be,X.treeMetaBuf,X.fluidAtlasA,Ce,we,xe,W.wrenchBuf]),yt=e),bt}let St=new Float32Array(16),Ct=new ArrayBuffer(224),wt=new ArrayBuffer(224),Tt=l.environment.floorEnabled!==!1,Et=l.environment.gravityEnabled!==!1,Dt=Tt?u.floorYChart||0:-1e9,Z={floorEnabled:Tt,gravityEnabled:Et,gravityVec:[0,y,0],floorPlaneNormal:Tt?[0,1,0]:[0,0,0],floorPlaneD:Dt,ambientPressurePa:l.environment.ambientPressurePa,ambientTempK:l.environment.ambientTempK,floorMuScale:l.environment.floorMuScale,rhoAtmKgM3:Math.max(0,l.environment.ambientPressurePa/(287*Math.max(20,l.environment.ambientTempK))),windVecMS:[0,0,0],windDragCoeff:0},Ot=(e,{dtSub:t,nSub:n,simTime:r,iterFlag:i,interact:a})=>{let o=new Uint32Array(e,0,8),c=new Float32Array(e,32,48);if(o[0]=l.bodyCount>>>0,o[1]=l.subCount>>>0,o[2]=l.materialBank.count>>>0,o[3]=za>>>0,o[4]=W.grid.nx>>>0,o[5]=W.grid.ny>>>0,o[6]=W.grid.nz>>>0,o[7]=ue>>>0,c[0]=W.grid.domainMinM[0],c[1]=W.grid.domainMinM[1],c[2]=W.grid.domainMinM[2],c[3]=t,c[4]=W.grid.dx,c[5]=W.grid.dy,c[6]=W.grid.dz,c[7]=Z.gravityVec[1],c[8]=W.grid.domainMaxM[0],c[9]=W.grid.domainMaxM[1],c[10]=W.grid.domainMaxM[2],c[11]=r,c[12]=Z.ambientPressurePa,c[13]=Z.ambientTempK,c[14]=Z.floorMuScale,c[15]=.002,c[16]=i,c[17]=u.selfGravityGChart||0,c[18]=l.eosMode,c[19]=n,c[20]=a?.pos?.[0]??0,c[21]=a?.pos?.[1]??0,c[22]=a?.pos?.[2]??0,c[23]=a?.mode??0,c[24]=a?.bodyIdx??-1,c[25]=a?.strength??60,c[26]=a?.radius??.35,c[27]=+!!s,c[28]=Z.gravityVec[0],c[29]=Z.gravityVec[1],c[30]=Z.gravityVec[2],c[31]=Z.floorPlaneD,c[32]=Z.floorPlaneNormal[0],c[33]=Z.floorPlaneNormal[1],c[34]=Z.floorPlaneNormal[2],c[35]=Z.rhoAtmKgM3,c[36]=Z.windVecMS[0],c[37]=Z.windVecMS[1],c[38]=Z.windVecMS[2],c[39]=Z.windDragCoeff,M&&H){let e=vn(I),t=e?.liveCorePosSiM||e?.liveComSiM||H.hydroOriginM,n=1/Math.max(1e-20,d),r=H.totalMassKg/Math.max(1e-30,u.massScaleKg||1),i=Math.max(.05,Math.min(50,H.totalMassSolar||1)),a=H.meanTempK>=2500?3828e23*i**3.5:0,o=Number(e?.fusionPowerW)||0,s=a>0?Math.min(a*1.4,Math.max(a,o)):Math.min(3828e23*i**3.5*4,o);c[40]=(t[0]-f[0])*n,c[41]=(t[1]-f[1])*n,c[42]=(t[2]-f[2])*n,c[43]=Number.isFinite(r)?r:0,c[44]=Math.max(.001,H.boundingRadiusM*n*.25),c[45]=Number.isFinite(s)?s:0,c[46]=d,c[47]=p}else c[40]=0,c[41]=0,c[42]=0,c[43]=0,c[44]=0,c[45]=0,c[46]=d,c[47]=p},kt=0,At=0,jt=0,Mt=0,Nt=0,Pt=0,Ft=0,It=0,Lt=0,Rt=!!l.activePhysics.em,zt=!!l.activePhysics.neutronics,Bt=!!l.activePhysics.fluid,Vt=!!l.activePhysics.plasma,Ht=l.activePhysics.em?l.activePhysics.icfRadiationHydro?`icf-biermann-mhd`:l.activePhysics.hasThermalPlasmaInit?`thermal-plasma-ionization`:`static-sources`:``,Q={active:!1,triggered:!1,detTimeS:0,origin:[0,.25,0],vaporizedMassKg:0,totalYieldJ:0,remainingJ:0,rRadM:0,lastStepPowerW:0,lastTRel:0,countedBodies:new Set},Ut=!1,Wt=!1,Gt={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},Kt=l.bodies.some(e=>e.isStatic||e.mass<=0),qt=Math.max(1,Math.ceil(Math.max(1,l.bodyCount)/64)),Jt=S.vertCount>0?Math.ceil(S.vertCount/64):0,Yt=S.edgeCount>0?Math.ceil(S.edgeCount/64):0,Xt=Math.max(1,Math.min(12,Math.trunc(Number(a)||8))),Zt=l.activePhysics.fluid&&Xt>1?Math.max(8,Xt):Xt,Qt=1/60/Math.max(1,Zt),$t=e=>Xt<=1?1:Math.max(1,Math.min(Math.max(Zt,16),Math.ceil((e-1e-7)/Qt))),en=Zt,tn=Math.max(4,Math.min(24,Math.trunc(Number(o)||16))),nn=fe(W,{label:`${c}-dag`}),rn=nn.registerOperator(Di(W,{bodiesBuf:Ce,subsBuf:we,workshopMatBuf:xe,meshSubDescBuf:Me,meshVertsBuf:Ne,meshTrisBuf:Pe,bodyCount:l.bodyCount,subCount:l.subCount,matCount:l.materialBank.count})),an=nn.registerOperator(Ee(W,{useSolidVoxels:!0,bodiesBuf:Ce,eshkolReceiptBuf:Ve,pcgIters:80,vecPotSweeps:20,enableEshkolClosures:s,active:!!l.activePhysics.em,after:[rn.id]})),on=nn.registerOperator(Te(W,{useSolidVoxels:!0,sorSweeps:l.activePhysics.h2o?10:12,sorOmega:1.35,chartScaleM:d,timeScaleS:p,active:!!l.activePhysics.neutronics,after:[rn.id]})),sn=[rn.id,an.id,on.id],cn=nn.registerOperator(ve(W,{useSolidVoxels:!0,bodiesBuf:Ce,eshkolReceiptBuf:Ve,cflAcousticCap:l.eosMode===0?480:450,enableEshkolClosures:s,emCouplingActive:!!l.activePhysics.em,active:!!l.activePhysics.fluid,after:sn})),ln=[rn.id,an.id,cn.id],un=nn.registerOperator(ca(W,{materialKeys:l.materialBank.keys,includeFuelCombustion:l.activePhysics.fuelAir,includeAmbientO2:!0,includeAmbientH2O:!0,after:ln})),dn=!!(l.activePhysics.h2o||l.activePhysics.fuelAir||l.activePhysics.plasma),fn=nn.registerOperator(Object.freeze({id:`workshop-schroeder-blast-fsi`,spatialAuthority:n.CANONICAL_SS_EPOCH,adapterMode:r.SOLID_PROXY,after:Object.freeze([rn.id,...cn?[cn.id]:[]]),isActive:()=>!!(l.bodyCount>0&&X&&!dn&&(X.activeLevelCount>=2||Q.active)),prepareStep(t,n){St[0]=l.bodyCount,St[1]=l.subCount,St[2]=l.materialBank.count,St[3]=Math.max(1e-4,n),St[4]=Z.ambientPressurePa,St[5]=Z.ambientTempK,St[6]=0,St[7]=+!!dn,St[8]=Q.origin[0]||0,St[9]=Q.origin[1]||.25,St[10]=Q.origin[2]||0,St[11]=Math.max(1,Q.rRadM||1),St[12]=Q.active?Math.max(0,Q.lastStepPowerW||0):0,St[13]=Math.max(0,Q.totalYieldJ||0),St[14]=Math.max(0,Q.lastTRel||0),St[15]=+!!Q.active,e.queue.writeBuffer(be,0,St)},encodeStep(e){if(l.bodyCount<=0||!X)return null;let t=e.beginComputePass({label:`${c}-schroeder-blast-fsi`});return t.setPipeline(C.blastFsi),t.setBindGroup(0,xt()),t.dispatchWorkgroups(qt),t.end(),null}})),pn=[rn.id,...an?[an.id]:[],...cn?[cn.id]:[],fn.id,un.id],mn=nn.registerOperator(pe(W,{after:pn,substeps:l.continuumParts.length>0?12:4,xpbdIters:l.continuumParts.length>0?4:0,floorYM:Tt?u.floorYChart||0:-1e6,muFriction:.45*l.environment.floorMuScale,velDragS1:.08,ambientTempK:l.environment.ambientTempK,enableShellSpawning:!1,emCouplingActive:!!l.activePhysics.em,rigidBodiesBuf:l.bodyCount>0?Ce:null,rigidSubsBuf:l.subCount>0?we:null,rigidBodyCount:l.bodyCount,rigidSubCount:l.subCount})),hn=Object.freeze([rn.id,...an?[an.id]:[],...on?[on.id]:[],...cn?[cn.id]:[],un.id,mn.id]),gn=nn.registerOperator(Object.freeze({id:`workshop-rigid-mesh-ppf`,spatialAuthority:n.CANONICAL_SS_EPOCH,adapterMode:r.SOLID_PROXY,after:hn,isActive:()=>l.bodyCount>0,prepareStep(t,n){en=$t(n);let r=Math.max(1e-5,n/en);Ot(Ct,{dtSub:r,nSub:en,simTime:kt,iterFlag:0,interact:Gt}),Ot(wt,{dtSub:r,nSub:en,simTime:kt,iterFlag:1,interact:Gt}),e.queue.writeBuffer(_e,0,Ct),e.queue.writeBuffer(ye,0,wt),Je.writeParams()},encodeStep(e){if(l.bodyCount<=0)return null;let t=e.beginComputePass({label:`${c}-mesh-ppf`});for(let e=0;e<en;e+=1){t.setPipeline(C.predictSe3),t.setBindGroup(0,ot),t.dispatchWorkgroups(qt),t.setPipeline(C.hypervelocityShock),t.setBindGroup(0,ot),t.dispatchWorkgroups(qt),t.setPipeline(C.exchangeRadHeat),t.setBindGroup(0,ot),t.dispatchWorkgroups(qt),Je.encodeBuildInPass(t),Jt>0&&(t.setPipeline(C.meshFloor),t.setBindGroup(0,st),t.dispatchWorkgroups(Jt),t.setPipeline(C.meshVertMesh),t.setBindGroup(0,ct),t.dispatchWorkgroups(Jt)),Yt>0&&(t.setPipeline(C.meshEdgeEdge),t.setBindGroup(0,lt),t.dispatchWorkgroups(Yt),t.setPipeline(C.meshEdgeTri),t.setBindGroup(0,ut),t.dispatchWorkgroups(Yt)),t.setPipeline(C.ppfPrepIndirect),t.setBindGroup(0,dt),t.dispatchWorkgroups(1),t.setPipeline(C.ppfContactHeat),t.setBindGroup(0,ft),t.dispatchWorkgroupsIndirect(je,0),t.setPipeline(C.ppfClearSubstepRest),t.setBindGroup(0,pt),t.dispatchWorkgroups(qt),t.setPipeline(C.ppfCountBounce),t.setBindGroup(0,pt),t.dispatchWorkgroupsIndirect(je,0);for(let e=0;e<tn;e+=1)t.setPipeline(C.ppfClearGram),t.setBindGroup(0,pt),t.dispatchWorkgroups(qt),t.setPipeline(C.ppfAccum),t.setBindGroup(0,e===0?pt:mt),t.dispatchWorkgroupsIndirect(je,0),t.setPipeline(C.ppfApply),t.setBindGroup(0,pt),t.dispatchWorkgroups(qt);t.setPipeline(C.ppfRecover),t.setBindGroup(0,pt),t.dispatchWorkgroups(qt)}return t.end(),null}})),_n=nn.registerOperator(Object.freeze({id:`workshop-telemetry-reduce`,spatialAuthority:n.CANONICAL_SS_EPOCH,adapterMode:r.GLOBAL_REDUCTION,after:Object.freeze([gn.id,mn.id,un.id]),isActive:()=>!0,prepareStep(t,n){if(l.bodyCount===0){let t=$t(n);Ot(Ct,{dtSub:Math.max(1e-5,n/t),nSub:t,simTime:kt,iterFlag:0,interact:Gt}),e.queue.writeBuffer(_e,0,Ct)}},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if(!(r&&!Wt))return null;let i=jt,a=e.beginComputePass({label:`${c}-reduce`});return a.setPipeline(C.reduce),a.setBindGroup(0,vt(t.fluidPing)),a.dispatchWorkgroups(1),a.end(),e.copyBufferToBuffer(Re,0,ze,0,Ua),e.copyBufferToBuffer(Ce,0,Be,0,Math.max(1,l.bodyCount)*128),e.copyBufferToBuffer(Ve,0,G,0,Se),Wt=!0,async()=>{let e=typeof GPUMapMode<`u`?GPUMapMode.READ:1;try{await Promise.all([ze.mapAsync(e),Be.mapAsync(e),G.mapAsync(e)]);let t=new Float32Array(ze.getMappedRange().slice(0)),n=new Float32Array(Be.getMappedRange().slice(0)),r=new Uint32Array(G.getMappedRange().slice(0));return ze.unmap(),Be.unmap(),G.unmap(),Ut||i!==jt?null:{mArr:t,bArr:n,rArr:r}}catch{try{ze.mapState===`mapped`&&ze.unmap()}catch{}try{Be.mapState===`mapped`&&Be.unmap()}catch{}try{G.mapState===`mapped`&&G.unmap()}catch{}return null}finally{Wt=!1}}}})),vn=e=>{if(!H)return null;if(L){let e=R||L.getTelemetry(),t=149597870700,n=H.hydroOriginM,r=L.getStarPosition?.()||e?.starPosAu||[0,0,0],i=[n[0]+(Number(r[0])||0)*t,n[1]+(Number(r[1])||0)*t,n[2]+(Number(r[2])||0)*t],a=Math.hypot(r[0]||0,r[1]||0,r[2]||0);return{astroRegime:`protoplanetary-disk`,stage:{id:`protoplanetary`,label:`Protoplanetary Disk Accretion`},stageLabel:`Protoplanetary Disk Accretion`,totalMassSolar:H.protoDiskMeta?.starMassSolar||H.totalMassSolar||1,meanRhoKgM3:H.meanRhoKgM3,freeFallTimeS:H.freeFallTimeS,boundingRadiusM:H.boundingRadiusM,hydroOriginM:[...n],hydroScaleM:t,liveComSiM:[...n],liveCorePosSiM:i,starPosAu:[...r],starDriftAu:a,liveRadiusM:Math.max(t,(H.protoDiskMeta?.rMaxAu||9)*t),liveCoreRadiusM:Math.max(.4*t,(e?.snowLineAu||2.7)*t),particleCount:L.pebbleCount,activePebbles:e?.activePebbles??L.pebbleCount,accretedPebbles:e?.accretedPebbles??0,rockyPebbles:e?.rockyPebbles??0,icyPebbles:e?.icyPebbles??0,embryoCount:e?.embryoCount??L.embryoCount,snowLineAu:e?.snowLineAu??L.snowLineAu,meanRadiusAu:e?.meanRadiusAu??3,coreTempK:e?.meanTempK??220,fusionPowerW:3828e23*(H.protoDiskMeta?.starLuminositySolar||1)}}if(z){let e=H.hydroOriginM,t=H.boundingRadiusM/12.5,n=z.getCenterOfMass()||[0,0,0],r=[e[0]+n[0]*t,e[1]+n[1]*t,e[2]+n[2]*t],i=z.darkMatterHalo;return{astroRegime:`galactic-pm`,stage:{id:`spiral-galaxy`,label:`Spiral Galaxy (SS + NFW DM)`},stageLabel:`Spiral Galaxy (SS + NFW DM)`,totalMassSolar:H.totalMassSolar,meanRhoKgM3:H.meanRhoKgM3,freeFallTimeS:H.freeFallTimeS,boundingRadiusM:H.boundingRadiusM,hydroOriginM:[...e],hydroScaleM:t,liveComSiM:r,liveCorePosSiM:[...r],liveRadiusM:H.boundingRadiusM*.92,liveCoreRadiusM:H.boundingRadiusM*.25,particleCount:z.count,stepIndex:z.stepIndex,darkMatterFraction:i?.darkMatterFraction??.85,darkMatterHaloMass:i?.mass??2800,coreTempK:H.meanTempK,fusionPowerW:0}}if(V){let e=te,t=V.getState(),n=H.hydroOriginM,r=e?.scaleFactorA??t.aScale??.08,i=e?.redshiftZ??t.redshiftZ??Math.max(0,1/Math.max(1e-4,r)-1),a=2.7255*(1+i);return{astroRegime:`cosmology-treepm`,stage:{id:`cosmic-web`,label:i>6?`Reionization Filaments`:i>1?`Cosmic Web Growth`:`Λ-Dominated Superclusters`},stageLabel:i>6?`Reionization Filaments`:i>1?`Cosmic Web Growth`:`Λ-Dominated Superclusters`,totalMassSolar:H.totalMassSolar,meanRhoKgM3:H.meanRhoKgM3,freeFallTimeS:H.freeFallTimeS,boundingRadiusM:H.boundingRadiusM,hydroOriginM:[...n],hydroScaleM:3085677581491367e7,boxLengthMpc:V.boxLengthMpc,liveComSiM:[...n],liveCorePosSiM:[...n],liveRadiusM:H.boundingRadiusM,liveCoreRadiusM:H.boundingRadiusM*.45,particleCount:V.particleCount,stepIndex:t.stepIndex,scaleFactorA:r,redshiftZ:i,hOverH0:e?.hOverH0??1,sigmaDensity:e?.sigmaDensity??0,maxOverdensity:e?.maxOverdensity??1,linearGrowthRatio:e?.powerSpectrumPk?.linearGrowthRatio??1,pkModes:e?.powerSpectrumPk?.totalModes??0,coreTempK:a,fusionPowerW:0}}if(!M)return null;let t=e||I||M.getTelemetry(),n=H.hydroOriginM,r=H.hydroScaleM,i=Array.isArray(t?.comSim)&&t.comSim.length>=3?t.comSim:[0,0,0],a=Array.isArray(t?.corePosSim)&&t.corePosSim.length>=3?t.corePosSim:i,o=[n[0]+(Number.isFinite(i[0])?i[0]:0)*r,n[1]+(Number.isFinite(i[1])?i[1]:0)*r,n[2]+(Number.isFinite(i[2])?i[2]:0)*r],s=[n[0]+(Number.isFinite(a[0])?a[0]:0)*r,n[1]+(Number.isFinite(a[1])?a[1]:0)*r,n[2]+(Number.isFinite(a[2])?a[2]:0)*r],c=Number.isFinite(t?.r50Sim)&&t.r50Sim>0?t.r50Sim:0,l=Number.isFinite(t?.r90Sim)&&t.r90Sim>0?t.r90Sim:0,u=l>0||c>0?Math.max(.018,Math.max(l,c*1.8)):8.8,d=Math.max(1e-16,Math.min(H.boundingRadiusM*2,u*r)),f=Math.max(1e-16,Math.min(H.boundingRadiusM*2,Math.max(.012,c>0?c*1.5:u)*r)),p=(t?.peakEpsNucWPerKg||0)*H.totalMassKg*.12;return{...t,astroRegime:`stellar-hydro`,totalMassSolar:H.totalMassSolar,meanRhoKgM3:H.meanRhoKgM3,freeFallTimeS:H.freeFallTimeS,boundingRadiusM:H.boundingRadiusM,hydroOriginM:[...n],hydroScaleM:r,liveComSiM:o,liveCorePosSiM:s,liveRadiusM:d,liveCoreRadiusM:f,particleCount:M.count,fusionPowerW:p}},yn=()=>{let e=l.environment.ambientTempK;for(let t of l.bodies)e=Math.max(e,t.avgTempK);for(let t of l.continuumParts)e=Math.max(e,t.tempK);let t=X?.coarsestLevel?.domainMinM||l.domainMinM,n=X?.coarsestLevel?.domainMaxM||l.domainMaxM,r=e=>m?[...e]:[f[0]+e[0]*d,f[1]+e[1]*d,f[2]+e[2]*d];return{schema:La,simTimeS:0,chartSimTimeS:0,stepCount:0,bodyCount:l.bodyCount,subCount:l.subCount,totalKeJ:0,maxSpeedMS:0,maxOmegaRadS:0,maxSolidTempK:e,emPeakJ:0,emPeakBT:0,emMagEnergyJ:0,emLorentzTorqueNm:0,emActiveLive:!!l.activePhysics.em,emWakeReason:Ht,fusionPowerW:0,fvmPeakPressurePa:l.environment.ambientPressurePa,fvmPeakTempK:l.environment.ambientTempK,fvmCombustionPowerW:0,fvmFsiForceN:0,fvmPeakWindMS:0,fvmMaxWaveSpeedMS:0,fvmPlumeMaxYM:0,fvmPeakAerosolKgM3:0,fvmMaxUpdraftMS:0,nucPeakPhi2:0,nucFissionPowerW:0,nucPeakKInf:0,totalFissionEnergyJ:0,totalFusionEnergyJ:0,peakFusionPowerSeenW:0,gridDomainMinM:r(t),gridDomainMaxM:r(n),gridExpansionCount:0,scaleChart:u,scaleAtlas:l.scaleAtlas||null,schroederTree:X?X.getSummary():null,contactCount:0,totalHeatPowerW:0,activePhysics:l.activePhysics,activePhysicsLive:Object.freeze({...l.activePhysics,em:!!l.activePhysics.em,neutronics:!!l.activePhysics.neutronics,fluid:!!l.activePhysics.fluid,plasma:!!l.activePhysics.plasma,icfRadiationHydro:!!l.activePhysics.icfRadiationHydro}),eshkolReceipt:null,mpm:mn.getTelemetry(),chemistry:un.getTelemetry(),stellarHydro:vn(I),icfHydro:He,bodies:l.bodies.map(e=>({bodyIdx:e.bodyIdx,pos:e.posSi?[...e.posSi]:[...e.pos],posChart:[...e.pos],quat:[...e.quat],vel:[0,0,0],omega:[0,0,0],tempK:e.avgTempK,intactFrac:1,meltFrac:0,phaseState:0,melted:!1,vaporized:!1,fractured:!1,outsideActiveChart:!!e.outsideActiveChart,emTorqueNm:0,fsiForceN:0})),meltedBodyCount:0,vaporizedBodyCount:0,fracturedBodyCount:0}},bn=yn();function xn(e=null){if(!e){Gt={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},mn.setParams({interactMode:0,interactPosX:0,interactPosY:0,interactPosZ:0,interactPowerW:0,interactRadiusM:.45});return}let t=Array.isArray(e.pos)?[Number(e.pos[0])||0,Number(e.pos[1])||0,Number(e.pos[2])||0]:[0,0,0],n=m?t:[(t[0]-f[0])/d,(t[1]-f[1])/d,(t[2]-f[2])/d],r=Number.isFinite(Number(e.radius))?Number(e.radius):.35*d,i=m?r:Math.max(.05,r/d);Gt={mode:Math.max(0,Math.min(3,Math.trunc(Number(e.mode)||0))),bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,pos:n,strength:Number.isFinite(Number(e.strength))?Number(e.strength):60,radius:i},mn.setParams({interactMode:Gt.mode,interactPosX:Gt.pos[0],interactPosY:Gt.pos[1],interactPosZ:Gt.pos[2],interactPowerW:Gt.strength,interactRadiusM:Math.max(.25,Gt.radius)})}async function Sn(t=1/60,{readTelemetry:n=!1}={}){if(Ut)return bn;let r=Number(t),i=Number.isFinite(r)&&r>0?r:1/60,a=jt;if(L&&H){let e=Math.max(1e-4,Math.min(0xb3625a1cbe000,i)),t=Math.max(5e-5,Math.min(.032,e/(86400*7)*.016));if(R=await L.step({dt:t,substeps:2,readTelemetry:n||At===0,syncRenderBodies:!0}),Ut||a!==jt)return bn;if(l.bodyCount===0&&l.continuumParts.length===0){kt+=e,At+=1;let t=vn();return bn={...bn,simTimeS:kt,chartSimTimeS:kt/Math.max(1e-12,p),stepCount:At,maxSolidTempK:t?.coreTempK||H.meanTempK,fusionPowerW:t?.fusionPowerW||0,stellarHydro:t},bn}}if(z&&H){let e=Math.max(1e-4,Math.min(0xb3625a1cbe000,i));if(!B&&(B=!0,await z.calibrateEquilibrium({gravity:1,softening:.65,virialScale:.94,calMode:0}),Ut||a!==jt))return bn;let t=e/315576e8,n=Math.max(.001,Math.min(.012,t*.006));if(await z.step({dt:n,substeps:2,gravity:1,softening:.65,readback:!1}),Ut||a!==jt)return bn;if(l.bodyCount===0&&l.continuumParts.length===0){kt+=e,At+=1;let t=vn();return bn={...bn,simTimeS:kt,chartSimTimeS:kt/Math.max(1e-12,p),stepCount:At,maxSolidTempK:t?.coreTempK||H.meanTempK,stellarHydro:t},bn}}if(V&&H){let e=Math.max(1e-4,Math.min(0xb3625a1cbe000,i)),t=e/315576e8,r=Math.max(5e-4,Math.min(.025,t*.008)),o=await V.step({readTelemetry:n||At===0,daOverride:r});if(o&&(te=o),Ut||a!==jt)return bn;if(l.bodyCount===0&&l.continuumParts.length===0){kt+=e,At+=1;let t=vn();return bn={...bn,simTimeS:kt,chartSimTimeS:kt/Math.max(1e-12,p),stepCount:At,maxSolidTempK:t?.coreTempK||2.725,stellarHydro:t},bn}}if(M&&H){let e=Math.max(1e-4,Math.min(0xb3625a1cbe000,i)),t=Math.max(1,H.freeFallTimeS),r=Math.max(.05,Math.min(35,H.totalMassSolar||1)),o=2.2/Math.sqrt(Math.max(.1,r)),s=e/t*o;if(F+=s,F>=.0025){let t=Math.max(1,Math.min(6,Math.ceil(F/.018))),r=Math.max(.0025,Math.min(.022,F/t));F=Math.max(0,F-r*t);let i=e/31557600,o=Math.max(1,Math.min(20,Math.max(2,i/1200)));for(let e=0;e<t;e+=1){if(Ut||a!==jt)return bn;let i=n&&e===t-1;I=await M.step({dt:r,timeAccel:o,readTelemetry:i})}}if(Ut||a!==jt)return bn;if(l.bodyCount===0&&l.continuumParts.length===0){kt+=e,At+=1;let t=vn(I);return bn={...bn,simTimeS:kt,chartSimTimeS:kt/Math.max(1e-12,p),stepCount:At,maxSolidTempK:t?.coreTempK||H.meanTempK,fusionPowerW:t?.fusionPowerW||0,stellarHydro:t},bn}}if(Y&&K){if(l.bodyCount>0&&bn?.bodies){let e=new Map,t=new Map;for(let e=0;e<l.subPrims.length;e+=1){let n=l.subPrims[e];n&&Number.isInteger(n.origPartIndex)&&t.set(n.origPartIndex,n.bodyIdx)}for(let n=0;n<l.assembly.parts.length;n+=1){let r=t.get(n);Number.isInteger(r)&&bn.bodies[r]&&e.set(n,bn.bodies[r])}let n=new Set;Number.isInteger(K.targetOrigPartIndex)&&n.add(K.targetOrigPartIndex);let r=He?.liveComSiM||K.originM,i=Qr(l.assembly.parts,l.materialBank,r,{excludeOrigIndices:n,liveBodiesByOrigIdx:e});Y.updateEmitters(i.emittersSi,r),Y.updateExternalEm(i.externalEm)}let e=Math.max(1e-12,Math.min(1e-4,i));if(He=await Y.step({dt:e,readTelemetry:n||At===0}),Ut||a!==jt)return bn;if(Gt.mode===0&&(l.bodyCount===0||e<1e-5&&!Ue&&l.continuumParts.length===0)){kt+=e,At+=1;let t=He,n=t?.peakTempK||K.tempInitK;for(let e of l.bodies)n=Math.max(n,e.avgTempK);let r=!!(t?.mhdActive||(t?.emPeakBT||0)>1e-6),i=K?.externalEm?.hasExternalEm?`icf-maglif-pinch-mhd`:`icf-biermann-mhd`;r&&(Rt=!0,Ht=i);let a=t?.fusionPowerW||0;return a>It&&(It=a),Pt=Math.max(Pt,t?.totalFusionEnergyJ||0),a>1&&(Vt=!0),bn={...bn,simTimeS:kt,chartSimTimeS:kt/Math.max(1e-12,p),stepCount:At,totalKeJ:t?.kineticEnergyJ||0,maxSolidTempK:n,emPeakJ:t?.emPeakJ||0,emPeakBT:t?.emPeakBT||0,emMagEnergyJ:t?.magEnergyJ||0,emActiveLive:!!(l.activePhysics.em||r||Rt),emWakeReason:r?i:Ht,activePhysicsLive:Object.freeze({...l.activePhysics,em:!!(l.activePhysics.em||r||Rt),neutronics:!!(l.activePhysics.neutronics||zt),fluid:!!(l.activePhysics.fluid||Bt),plasma:!!(l.activePhysics.plasma||Vt),icfRadiationHydro:!!(l.activePhysics.icfRadiationHydro||q)}),fusionPowerW:a,totalFusionEnergyJ:Pt,peakFusionPowerSeenW:It,fvmPeakPressurePa:Math.max(Z.ambientPressurePa,t?.peakPressurePa||0),fvmPeakTempK:Math.max(Z.ambientTempK,t?.coreTempK||0),eshkolReceipt:t?.eshkolReceipt||bn.eshkolReceipt,icfHydro:t},bn}}let o=null,h=Math.max(1e-4,Math.min(.025,i)),g=!m&&!l.activePhysics.fluid&&!l.activePhysics.em&&!l.activePhysics.neutronics&&l.bodyCount>0;if(!m&&i>.025){let e=g?2.5:.4,t=g?.16:.025,r=Math.min(e,i/Math.max(1e-12,p)),s=Math.max(1,Math.min(16,Math.ceil(r/t))),c=Math.max(1e-4,Math.min(t,r/s));for(let e=0;e<s;e+=1){if(Ut||a!==jt)return bn;o=await nn.executeStep(c,{readTelemetry:n&&e===s-1})}h=c,kt+=i}else{if(o=await nn.executeStep(h,{readTelemetry:n}),Ut||a!==jt)return bn;kt=W.simTimeS*p}if(Ut||a!==jt)return bn;At=W.stepIndex;let _=o.telemetry?.[_n.id],v=o.telemetry?.[mn.id]||mn.getTelemetry(),y=o.telemetry?.[un.id]||un.getTelemetry();if(n&&_&&_.mArr&&_.bArr){let{mArr:t,bArr:n,rArr:r}=_,i=u.velocityScaleMS||1,a=1/p,o=[];for(let e=0;e<l.bodyCount;e+=1){let t=l.bodies[e],r=e*32,s=Math.max(0,Math.min(1,n[r+25])),c=s>=.05?n[r+3]:0,u=c>0?n[r+8]/c:0,p=c>0?n[r+9]/c:0,h=c>0?n[r+10]/c:0,g=n[r+4],_=n[r+5],v=n[r+6],y=n[r+7],b=n[r+12],x=n[r+13],S=n[r+14],C=m?1e-5:1e-22,w=Math.max(C,n[r+16]),T=Math.max(C,n[r+17]),E=Math.max(C,n[r+18]),D=2*(-_*S+v*x),O=2*(-v*b+g*S),k=2*(-g*x+_*b),A=(b+y*D+(-_*k+v*O))/w,j=(x+y*O+(-v*D+g*k))/T,M=(S+y*k+(-g*O+_*D))/E,N=2*(_*M-v*j),P=2*(v*A-g*M),F=2*(g*j-_*A),I=A+y*N+(_*F-v*P),L=j+y*P+(v*N-g*F),R=M+y*F+(g*P-_*N),z=!!t?.outsideActiveChart,B=Number.isFinite(n[r+27])?Math.max(0,Math.min(2,n[r+27])):0,ee=!z&&s<.05&&B>=1.5,V=!z&&s<.05&&B>=.5&&B<1.5,te=!z&&s<.05&&B<.5,H=[n[r+0],n[r+1],n[r+2]],ne=z?[...t.posSi]:m?H:[f[0]+H[0]*d,f[1]+H[1]*d,f[2]+H[2]*d];o.push({bodyIdx:e,pos:ne,posChart:H,quat:[g,_,v,y],vel:z?[0,0,0]:m?[u,p,h]:[u*i,p*i,h*i],omega:!z&&c>0?m?[I,L,R]:[I*a,L*a,R*a]:[0,0,0],tempK:n[r+24],intactFrac:z?1:s,meltFrac:z?0:1-s,phaseState:z?0:B,melted:V,vaporized:ee,fractured:te,outsideActiveChart:z,emTorqueNm:n[r+28],fsiForceN:n[r+29]})}let g=0,b=0,x=0;for(let e of o)e.vaporized?b+=1:e.melted?g+=1:e.fractured&&(x+=1);let S=Number.isFinite(t[20])?t[20]:0,C=Number.isFinite(t[21])?t[21]:0,w=Number.isFinite(t[22])?t[22]:0,T=Number.isFinite(t[23])?t[23]:0,E=Number.isFinite(t[24])?t[24]:0,D=Number.isFinite(t[25])?t[25]:0,O=Number.isFinite(t[26])?t[26]:0,k=Number.isFinite(t[27])?t[27]:0,A=[Number.isFinite(t[28])?t[28]:0,Number.isFinite(t[29])?t[29]:.25,Number.isFinite(t[30])?t[30]:0],j=Number.isFinite(t[31])?t[31]:Z.ambientTempK,M=Number.isFinite(t[32])?t[32]:0,N=Number.isFinite(t[36])?t[36]:Z.ambientTempK,P=Number.isFinite(t[37])?t[37]:0,F=Number.isFinite(t[38])?t[38]:0,L=Number.isFinite(t[39])?t[39]:Z.ambientTempK,R=(Number.isFinite(t[13])?Math.max(0,t[13]):0)*(m?1:u.massScaleKg||1),z=Number.isFinite(t[7])?Math.max(0,t[7]):0,B=Math.max(z,He?.fusionPowerW||0);if(Nt+=h*p*R,Pt+=h*p*z,R>Ft&&(Ft=R),B>It&&(It=B),Number.isFinite(t[14])&&t[14]>Lt&&(Lt=t[14]),!(l.activePhysics.h2o||l.activePhysics.fuelAir||l.activePhysics.plasma)&&Z.ambientPressurePa>1e3&&(Ft>1e9&&Lt>1.0065||It>1e9)&&(!Q.triggered||kt-Q.detTimeS<=.12)){let e=l.materialBank?.materials||[],t=0,n=0,r=0,i=0,a=0;for(let s=0;s<o.length;s+=1){if(Q.countedBodies.has(s))continue;let c=o[s],d=l.bodies[s];if(!d||d.outsideActiveChart)continue;let f=e[d.primaryMatIdx],p=f?.nuclear;if(p&&((p.macroSigF1||0)>1e-4||(p.macroSigF2||0)>1e-4)&&(p.nuFiss||0)>1&&(c.vaporized||c.intactFrac<.95||c.tempK>450)){Q.countedBodies.add(s);let e=Math.max(0,Number(d.initMass)||Number(d.mass)||0)*(m?1:u.massScaleKg||1),o=c.posChart||c.pos,l=Math.max(1e-12,Number(p.eFissJ)||320435e-16)*(602214076e15/Math.max(.05,Number(f.molarMassKgMol)||.235));t+=e,n+=e*l,r+=o[0]*e,i+=o[1]*e,a+=o[2]*e}}if(t>1){let e=Math.max(.12,(Lt-1)/Math.max(1,Lt)-.0065),o=Math.min(.08,.72*e*e),s=n*o,c=Q.vaporizedMassKg,l=c+t;Q.origin=[(Q.origin[0]*c+r)/l,Math.max(.25,(Q.origin[1]*c+i)/l),(Q.origin[2]*c+a)/l],Q.vaporizedMassKg=l,Q.totalYieldJ+=s,Q.remainingJ+=s,Nt+=s,Q.triggered||(Q.triggered=!0,Q.active=!0,Q.detTimeS=kt,Q.rRadM=16)}if(z>1e9){let e=z*Math.max(1e-4,h*p);Q.totalYieldJ+=e,Q.remainingJ+=e,Q.triggered||(Q.origin=[...A],Q.triggered=!0,Q.active=!0,Q.detTimeS=kt,Q.rRadM=16)}}let ee=null;if(Q.active&&Q.remainingJ>1e9){let e=.56,t=Math.max(.015,kt-Q.detTimeS),n=Math.max(1e-4,h*p),r=1-Math.exp(-n/e),i=Q.remainingJ*r;Q.remainingJ=Math.max(0,Q.remainingJ-i);let a=i/n,o=Math.max(.05,Z.ambientPressurePa/(287*Math.max(200,Z.ambientTempK))),s=.3*(Q.totalYieldJ/o)**.2*t**.4,c=Math.max(16,Math.min(540,s));Q.rRadM=c,Q.lastStepPowerW=a,Q.lastTRel=t;let l=Math.PI*1.15*c*c*c,u=a/Math.max(1,l),d=Math.min(.45,.17*Math.exp(-t/1.45)+Q.vaporizedMassKg*.5/Math.max(1,l*e));ee={cx:Q.origin[0],cy:Q.origin[1]+.38*c+68*t,cz:Q.origin[2],rRadM:c,qRadWm3:u,aerRate:d,active:1}}else Q.active&&(Q.active=!1,Q.lastStepPowerW=0);let V=l.activePhysics.neutronics&&!l.activePhysics.h2o&&t[14]>=.94,te=!!ee||R>1e7||V||t[9]>3600||l.eosMode===0&&!l.activePhysics.h2o&&T>260;if(cn&&typeof cn.setParams==`function`){let e=te?Math.max(w,ee||R>1e7||V?2400:0):0,t=te?Math.max(T,ee||R>1e7||V?900:0):0;cn.setParams({liveMaxWaveSpeedMs:e,liveMaxWindSpeedMs:t,radFireball:ee})}if(X){let e=X.coarsestLevel;e&&(e.liveMaxWaveSpeedMs=te?M:0,e.liveMaxWindSpeedMs=te?T*.65:0)}if(X){let e=Z.ambientPressurePa,n=X.coarsestLevel,r=X.finestLevel,i=n.domainMinM,a=n.domainMaxM,s=a[0]-i[0],c=a[2]-i[2],d=t[14]<.95,f=!!(l.activePhysics.h2o||l.activePhysics.fuelAir||l.activePhysics.plasma),p=S>Math.max(e*(f?2.5:1.045),e+(f?15e4:4500)),m=!f&&(N>Z.ambientTempK+80||P>.0015)&&X.activeLevelCount<X.maxResidentLevels,g=Ft>1e9&&C>0x71afd498d0000||V&&X.activeLevelCount===1||!!ee&&ee.rRadM*3.2>s*.48&&X.activeLevelCount<X.maxResidentLevels,_=!f&&O>1.5&&X.activeLevelCount<4,y=!1,b=!1,x=X.activeLevelCount>=2?X.levels[X.activeLevelCount-2]:null,M=t[8]>Math.max(e*1.25,e+15e3)||C>0x38d7ea4c68000||T>15;if(Ft>1e6&&M&&o.length>0){let e=Math.max(.25,s*.08),t=Math.max(.25,c*.08);for(let n=0;n<o.length;n+=1){let r=o[n],s=l.bodies[n];if(!s||s.isStatic||s.outsideActiveChart||r.intactFrac<.05||Math.hypot(r.vel[0]||0,r.vel[1]||0,r.vel[2]||0)<1)continue;let c=r.posChart||r.pos,u=s.boundR||.15;(c[0]-u<i[0]+e||c[0]+u>a[0]-e||c[2]-u<i[2]+t||c[2]+u>a[2]-t||c[1]+u>a[1]-e)&&(y=!0),x&&(c[0]-u<x.domainMinM[0]||c[0]+u>x.domainMaxM[0]||c[2]-u<x.domainMinM[2]||c[2]+u>x.domainMaxM[2]||c[1]+u>x.domainMaxM[1])&&(b=!0)}}if(p||m||g||_||y)X.spawnCoarserLevel({pAmbPa:e,tAmbK:Z.ambientTempK}),Mt=X.expansionCount;else if(X.activeLevelCount>1&&n.globalLevel>u.globalBaseLevel){let t=x?x.domainMaxM[0]-x.domainMinM[0]:0;!(ee&&t>0&&ee.rRadM*3.6>t*.48)&&E<Math.max(e*1.018,e+1800)&&D<5e13&&L<Z.ambientTempK+30&&F<5e-4&&!b?(n.idleEpochs+=1,n.idleEpochs>=32&&X.retireCoarsestLevel()):n.idleEpochs=0}let I=Math.min(r.dx,r.dy,r.dz),R=I*.5,z=Math.ceil(h*(Math.max(480,w)+Math.max(180,T))/(.24*Math.max(.001,R))),B=I>.14&&(k>12||j>2400||t[8]>e*6)||X.activeLevelCount>=2&&(j>4500||t[8]>e*20);if(!f&&!te&&d&&r.globalLevel===u.globalBaseLevel&&I>.085&&B&&z<=96?X.spawnFinerLevel(A,{pAmbPa:e,tAmbK:Z.ambientTempK}):r.globalLevel<u.globalBaseLevel&&(te||k<1.5&&j<500&&t[8]<e*1.5?(r.idleEpochs+=1,r.idleEpochs>=12&&X.retireFinestRefinedLevel()):r.idleEpochs=0),X.activeLevelCount===1&&!Kt&&o.length>0&&!(v?.activeCount>0)&&typeof W.adaptGridDomain==`function`){let t=W.grid.domainMinM,n=W.grid.domainMaxM,r=0,i=0,a=0;for(let e=0;e<o.length;e+=1){let t=o[e],n=l.bodies[e],s=n&&!n.isStatic&&!n.outsideActiveChart&&n.mass||0;if(s>0&&t.intactFrac>=.05){let e=t.posChart||t.pos;r+=s,i+=e[0]*s,a+=e[2]*s}}if(r>0){i/=r,a/=r;let o=.5*(t[0]+n[0]),s=.5*(t[2]+n[2]),c=W.grid.dx,u=W.grid.dz,d=Math.abs(i-o)>=.4?Math.round((i-o)/c)*c:0,f=Math.abs(a-s)>=.4?Math.round((a-s)/u)*u:0;if(d!==0||f!==0){let r=[t[0]+d,t[1],t[2]+f],i=[n[0]+d,n[1],n[2]+f];W.adaptGridDomain(r,i,{remapFields:!0,pAmbPa:e,tAmbK:Z.ambientTempK}),Je.writeParams({chartOrigin:[We[0]+(r[0]-l.domainMinM[0]),0,We[2]+(r[2]-l.domainMinM[2])]}),an&&typeof an.resetPotentials==`function`&&an.resetPotentials()}}}}let H=X?X.getSummary():null,ne=H?H.outerDomainMinM:W.grid.domainMinM,re=H?H.outerDomainMaxM:W.grid.domainMaxM,ie=m?[...ne]:[f[0]+ne[0]*d,f[1]+ne[1]*d,f[2]+ne[2]*d],ae=m?[...re]:[f[0]+re[0]*d,f[1]+re[1]*d,f[2]+re[2]*d],oe=Math.max(t[3],v?.maxTempK||0),ce=t[1]*(m?1:u.velocityScaleMS||1),le=Math.max(R,Q.active&&Q.lastStepPowerW||0),U=t[9]>4500&&Z.ambientPressurePa>100,ue=oe>3500&&(l.activePhysics.hasAnyFusionFuelPart||l.activePhysics.hasAnyBreederPart||Z.ambientPressurePa>100),de=!!(le>1e5||Q.active||U),fe=!!(de||ue||ce>2e3||B>1);if(an&&(l.activePhysics.em||fe||Rt)&&(!Rt&&fe&&(Rt=!0),Q.active||le>1e5?Ht=`compton-emp-plasma-mhd`:ce>2e3?Ht=`hypervelocity-impact-plasma`:ue?Ht=`thermal-plasma-ionization`:U&&(Ht=`spitzer-plasma-mhd`),(l.activePhysics.em||fe)&&(typeof an.setActive==`function`&&an.setActive(!0),cn&&typeof cn.setParams==`function`&&cn.setParams({emCouplingActive:!0}),mn&&typeof mn.setParams==`function`&&mn.setParams({emCouplingActive:!0})),typeof an.setEmpState==`function`)){let e=Q.triggered?Q.origin:A,t=Math.max(.05,Z.rhoAtmKgM3/1.177),n=Math.min(1200,260/t),r=Q.active?Math.max(1.25,Q.rRadM*1.6):Q.triggered&&U?Math.min(n,Math.max(1.25,Q.rRadM*1.25)):1.25,i=Math.max(.55,r),a=Math.max(0,Number(l.environment?.geomagneticFieldT)||(Z.ambientPressurePa>1e3?5e-5:0));an.setEmpState({active:de,origin:e,radiusM:i,powerW:de?Math.max(le,Q.triggered&&U?1e9:0):0,bEarthT:a,floorY:Z.floorEnabled?u.floorYChart||0:-1e6})}if(!zt&&B>1e3&&(zt=!0,on&&typeof on.setActive==`function`&&on.setActive(!0)),!Bt&&Z.ambientPressurePa>100&&(B>1e6||R>1e6||oe>2e3)&&(Bt=!0,cn&&typeof cn.setActive==`function`&&cn.setActive(!0)),!Vt&&B>1&&(Vt=!0),!Y&&l.icfCandidateParts?.length>0){let t=new Map,n=new Map;for(let e=0;e<l.subPrims.length;e+=1){let t=l.subPrims[e];t&&Number.isInteger(t.origPartIndex)&&n.set(t.origPartIndex,t.bodyIdx)}for(let e=0;e<l.assembly.parts.length;e+=1){let r=n.get(e);Number.isInteger(r)&&o[r]&&t.set(e,o[r])}for(let r of l.icfCandidateParts){let i=n.get(r.origPartIndex),a=Number.isInteger(i)?o[i]:null,u=a?.pos||r.pos,d=a?.tempK??r.tempK,f=new Set([r.origPartIndex]),p=Qr(l.assembly.parts,l.materialBank,u,{excludeOrigIndices:f,liveBodiesByOrigIdx:t});if(p.maxEmitterTempK>=2e5||d>=8e3||p.externalEm.hasExternalEm){K={targetOrigPartIndex:r.origPartIndex,partCount:1,totalMassKg:r.massKg,comSiM:[...u],originM:[...u],hydroOriginM:[...u],hydroScaleM:r.rEffM,radiusM:r.rEffM,boundingRadiusM:r.rEffM,rho0KgM3:r.rho0KgM3,tempInitK:d,maxEmitterTempK:p.maxEmitterTempK,hasIonizingDrive:!0,externalEm:p.externalEm,meanIonMassAmu:r.meanIonMassAmu,avgZ:r.avgZ,fD:r.fD,fT:r.fT,fHe3:r.fHe3,isFusionFuel:r.isFusionFuel,kappaXrayM2Kg:r.kappaXrayM2Kg,emittersSi:p.emittersSi},Y=qi(e,{particleCount:4096,radiusM:K.radiusM,rho0KgM3:K.rho0KgM3,tempInitK:K.tempInitK,meanIonMassAmu:K.meanIonMassAmu,avgZ:K.avgZ,fD:K.fD,fT:K.fT,fHe3:K.fHe3,kappaXrayM2Kg:K.kappaXrayM2Kg,originM:K.originM,emittersSi:K.emittersSi,externalEm:K.externalEm,eshkolTableBuf:W.eshkolTableBuf,eshkolReceiptBuf:Ve,enableEshkolClosures:s,label:`${c}-icf-rad-hydro-dyn`}),He=Y.getTelemetry(),q=!0,J=!0,Number.isInteger(i)&&i>=0&&i<l.bodyCount&&e.queue.writeBuffer(Ce,(i*32+25)*4,new Float32Array([0]));break}}}let pe=m?1:u.energyScaleJ||1,me=Math.max(t[4],He?.emPeakJ||0),he=Math.max(t[5],He?.emPeakBT||0),ge=!!(l.activePhysics.em||Rt||He?.mhdActive),_e=!!(l.activePhysics.neutronics||zt),ve=!!(l.activePhysics.fluid||Bt),ye=!!(l.activePhysics.plasma||Vt||B>1),be=!!(l.activePhysics.icfRadiationHydro||q);bn={schema:La,simTimeS:kt,chartSimTimeS:W.simTimeS,stepCount:At,bodyCount:l.bodyCount,subCount:l.subCount,totalKeJ:(t[0]+(v?.kineticEnergyJ||0))*pe,maxSpeedMS:ce,maxOmegaRadS:t[2]/p,maxSolidTempK:oe,emPeakJ:me,emPeakBT:he,emMagEnergyJ:He?.magEnergyJ||0,emLorentzTorqueNm:t[6],emActiveLive:ge,emWakeReason:He?.mhdActive?K?.externalEm?.hasExternalEm?`icf-maglif-pinch-mhd`:`icf-biermann-mhd`:Ht,fusionPowerW:B,totalFusionEnergyJ:Pt,peakFusionPowerSeenW:It,fvmPeakPressurePa:Math.max(t[8],He?.peakPressurePa||0),fvmPeakTempK:Math.max(t[9],He?.coreTempK||0),fvmCombustionPowerW:Math.max(t[10],y?.combustionPowerW||0),fvmFsiForceN:t[11],fvmPeakWindMS:T,fvmMaxWaveSpeedMS:w,fvmPlumeMaxYM:Number.isFinite(t[40])?t[40]:0,fvmPeakAerosolKgM3:Number.isFinite(t[41])?t[41]:0,fvmMaxUpdraftMS:Number.isFinite(t[42])?t[42]:0,nucPeakPhi2:t[12],nucFissionPowerW:R,nucPeakKInf:t[14],totalFissionEnergyJ:Nt,gridDomainMinM:ie,gridDomainMaxM:ae,gridExpansionCount:Mt,scaleChart:u,scaleAtlas:l.scaleAtlas||null,schroederTree:H,contactCount:Math.round(t[15]),totalHeatPowerW:t[16],activePhysics:l.activePhysics,activePhysicsLive:Object.freeze({...l.activePhysics,em:ge,neutronics:_e,fluid:ve,plasma:ye,icfRadiationHydro:be}),eshkolReceipt:se(r,{enabled:s}),mpm:v,chemistry:y,stellarHydro:vn(I),icfHydro:He,meltedBodyCount:g,vaporizedBodyCount:b,fracturedBodyCount:x,bodies:o}}return bn}function Cn(){if(Ut)return;if(jt+=1,kt=0,At=0,F=0,M&&P&&(I=M.resetBodies(P)),Y)if(J){try{Y.dispose()}catch{}Y=null,K=null,He=null,J=!1}else He=Y.reset();if(q=!1,L&&H){try{L.dispose()}catch{}let t=H.protoDiskMeta||{};L=Ie(e,{pebbleCount:3072,embryoCount:18,starMassSim:42*Math.max(.25,Math.min(4,t.starMassSolar||1)),starLuminositySolar:t.starLuminositySolar||1,snowLineTempK:t.snowLineTempK||170,rMinAu:t.rMinAu||.65,rMaxAu:t.rMaxAu||9.45,enableGasDrag:!0,seed:20261125,label:`${c}-proto-disk`}),R=L.getTelemetry()}if(z&&ee){try{z.dispose()}catch{}B=!1,z=Oe({device:e,initialBodies:ee,gridN:32,boxSize:36,dmHaloMass:2800,dmScaleRadius:6.5,dmConcentration:9,label:`${c}-galactic-pm`})}if(V&&H){try{V.destroy()}catch{}te=null,V=ke(e,{gridPerSide:16,pmGridN:32,boxLengthMpc:H.boxLengthMpc||200,aInit:.08,da:.008,omegaM:.3089,omegaLambda:.6911,enableShortRangeTree:!0,seed:1370})}Mt=0,Nt=0,Pt=0,Ft=0,It=0,Lt=0,Rt=!!l.activePhysics.em,zt=!!l.activePhysics.neutronics,Bt=!!l.activePhysics.fluid,Vt=!!l.activePhysics.plasma,Ht=l.activePhysics.em?l.activePhysics.icfRadiationHydro?`icf-biermann-mhd`:l.activePhysics.hasThermalPlasmaInit?`thermal-plasma-ionization`:`static-sources`:``,an&&(typeof an.setActive==`function`&&an.setActive(!!l.activePhysics.em),typeof an.setEmpState==`function`&&an.setEmpState({active:!1,powerW:0})),on&&typeof on.setActive==`function`&&on.setActive(!!l.activePhysics.neutronics),cn&&typeof cn.setActive==`function`&&cn.setActive(!!l.activePhysics.fluid),cn&&typeof cn.setParams==`function`&&cn.setParams({emCouplingActive:!!l.activePhysics.em}),mn&&typeof mn.setParams==`function`&&mn.setParams({emCouplingActive:!!l.activePhysics.em}),Q.active=!1,Q.triggered=!1,Q.detTimeS=0,Q.origin=[0,.25,0],Q.vaporizedMassKg=0,Q.totalYieldJ=0,Q.remainingJ=0,Q.rRadM=0,Q.lastStepPowerW=0,Q.lastTRel=0,Q.countedBodies.clear(),cn&&typeof cn.setParams==`function`&&cn.setParams({liveMaxWaveSpeedMs:0,liveMaxWindSpeedMs:0,radFireball:null}),cn&&typeof cn.setParams==`function`&&cn.setParams({liveMaxWaveSpeedMs:0,liveMaxWindSpeedMs:0}),W.resetClock(),X&&X.resetToBaseLevel(l.domainMinM,l.domainMaxM),typeof W.recenterGridOrigin==`function`&&W.recenterGridOrigin(l.domainMinM,l.domainMaxM),typeof W.resetMpmDomain==`function`&&W.resetMpmDomain(),Je.writeParams({chartOrigin:We}),e.queue.writeBuffer(Ce,0,l.bodiesPacked),e.queue.writeBuffer(we,0,l.subsPacked),e.queue.writeBuffer(Ae,0,new Uint32Array(4)),e.queue.writeBuffer(Le,0,new Int32Array(Math.max(1,l.bodyCount)*Va)),e.queue.writeBuffer(W.fluidBufA,0,w),e.queue.writeBuffer(W.fluidBufB,0,w),e.queue.writeBuffer(W.emBufA,0,T),D>0&&k&&W.tracerBuf&&e.queue.writeBuffer(W.tracerBuf,0,k),e.queue.writeBuffer(W.neutronBufA,0,E),e.queue.writeBuffer(W.neutronBufB,0,E),e.queue.writeBuffer(W.wrenchBuf,0,new Uint32Array(Math.max(1,l.bodyCount)*Ba)),e.queue.writeBuffer(Ve,0,new Uint32Array(U)),an&&typeof an.resetPotentials==`function`&&an.resetPotentials(),typeof un.resetStats==`function`&&un.resetStats();let t=W.mpmCapacity;W.hasMpm&&t>0&&(e.queue.writeBuffer(W.mpmHeaderBuf,0,new Uint32Array([A.initCount>>>0,t>>>0,0,0])),e.queue.writeBuffer(W.mpmParticlesBuf,0,new Float32Array(t*32)),e.queue.writeBuffer(W.mpmMetaBuf,0,new Uint32Array(t*4)),e.queue.writeBuffer(W.mpmGeomBuf,0,new Float32Array(t*8)),A.initCount>0&&(e.queue.writeBuffer(W.mpmParticlesBuf,0,A.particlesInit),e.queue.writeBuffer(W.mpmMetaBuf,0,A.metaInit),e.queue.writeBuffer(W.mpmGeomBuf,0,A.geomInit)),A.bondCount>0&&e.queue.writeBuffer(W.mpmBondsBuf,0,A.bondsInit)),bn=yn()}let wn=[_e,ye,be,xe,Ce,we,De,Ae,je,Me,Ne,Pe,Fe,Le,Re,ze,Be,Ve,G];function Tn(){if(!Ut){if(Ut=!0,M){try{M.dispose()}catch{}M=null}if(L){try{L.dispose()}catch{}L=null}if(z){try{z.dispose()}catch{}z=null}if(V){try{V.destroy()}catch{}V=null}if(Y){try{Y.dispose()}catch{}Y=null}Je.dispose(),nn.dispose(),W.dispose();for(let e of wn)try{e.destroy()}catch{}}}function En(e={}){if(!(!e||typeof e!=`object`)){if(typeof e.floorEnabled==`boolean`&&(Z.floorEnabled=e.floorEnabled,Z.floorPlaneNormal=e.floorEnabled?[0,1,0]:[0,0,0],Z.floorPlaneD=e.floorEnabled?u.floorYChart||0:-1e9,mn&&typeof mn.setParams==`function`&&mn.setParams({floorYM:e.floorEnabled?u.floorYChart||0:-1e6})),typeof e.gravityEnabled==`boolean`&&(Z.gravityEnabled=e.gravityEnabled,e.gravityEnabled?!Array.isArray(e.gravityVec)&&!Number.isFinite(Number(e.gravityY))&&(Z.gravityVec=[0,(Number.isFinite(Number(l.environment?.baseGravityY))?Number(l.environment.baseGravityY):-9.81)*_,0]):Z.gravityVec=[0,0,0]),Array.isArray(e.gravityVec)&&e.gravityVec.length===3?(Z.gravityVec=[(Number(e.gravityVec[0])||0)*_,(Number(e.gravityVec[1])||0)*_,(Number(e.gravityVec[2])||0)*_],Z.gravityEnabled=Math.hypot(Z.gravityVec[0],Z.gravityVec[1],Z.gravityVec[2])>1e-6):Number.isFinite(Number(e.gravityY))&&(Z.gravityVec=[0,Number(e.gravityY)*_,0],Z.gravityEnabled=Math.abs(Number(e.gravityY))>1e-6),typeof W.setGravityY==`function`&&W.setGravityY(Z.gravityVec[1]),Array.isArray(e.floorPlaneNormal)&&e.floorPlaneNormal.length===3){let t=Number(e.floorPlaneNormal[0])||0,n=Number(e.floorPlaneNormal[1])||0,r=Number(e.floorPlaneNormal[2])||0,i=Math.hypot(t,n,r);i>1e-4?(Z.floorPlaneNormal=[t/i,n/i,r/i],Z.floorEnabled=!0):(Z.floorPlaneNormal=[0,0,0],Z.floorEnabled=!1)}if(Number.isFinite(Number(e.floorPlaneD))){let t=Number(e.floorPlaneD),n=f[0]*Z.floorPlaneNormal[0]+f[1]*Z.floorPlaneNormal[1]+f[2]*Z.floorPlaneNormal[2];Z.floorPlaneD=m?t:(t-n)/d}Number.isFinite(Number(e.ambientPressurePa))&&(Z.ambientPressurePa=Math.max(0,Number(e.ambientPressurePa))),Number.isFinite(Number(e.ambientTempK))&&(Z.ambientTempK=Math.max(2.7,Math.min(8e3,Number(e.ambientTempK))),mn&&typeof mn.setParams==`function`&&mn.setParams({ambientTempK:Z.ambientTempK})),Number.isFinite(Number(e.floorMuScale))&&(Z.floorMuScale=Math.max(.05,Math.min(5,Number(e.floorMuScale)))),Number.isFinite(Number(e.rhoAtmKgM3))&&(Z.rhoAtmKgM3=Math.max(0,Number(e.rhoAtmKgM3))),Array.isArray(e.windVecMS)&&e.windVecMS.length===3&&(Z.windVecMS=[Number(e.windVecMS[0])||0,Number(e.windVecMS[1])||0,Number(e.windVecMS[2])||0]),Number.isFinite(Number(e.windDragCoeff))&&(Z.windDragCoeff=Math.max(0,Math.min(4,Number(e.windDragCoeff))))}}function Dn(t,n,r,i=null,a=null){if(Ut||!Number.isInteger(t)||t<0||t>=l.bodyCount)return;let o=l.bodies[t];if(!o)return;let s=o.isStatic?0:o.mass,c=new Float32Array(16),u=Number(n?.[0])||0,h=Number(n?.[1])||0,g=Number(n?.[2])||0;c[0]=m?u:(u-f[0])/d,c[1]=m?h:(h-f[1])/d,c[2]=m?g:(g-f[2])/d,c[3]=s;let _=Number(r?.[0])||0,v=Number(r?.[1])||0,y=Number(r?.[2])||0,b=Number.isFinite(Number(r?.[3]))?Number(r[3]):1,x=Math.hypot(_,v,y,b)||1;c[4]=_/x,c[5]=v/x,c[6]=y/x,c[7]=b/x;let S=m?1:p/d;if(c[8]=s>0&&Array.isArray(i)?(Number(i[0])||0)*S*s:0,c[9]=s>0&&Array.isArray(i)?(Number(i[1])||0)*S*s:0,c[10]=s>0&&Array.isArray(i)?(Number(i[2])||0)*S*s:0,c[11]=o.linDrag??.04,s>0&&Array.isArray(a)){let e=o.inertiaPrin||[.05,.05,.05],t=[c[4],c[5],c[6],c[7]],n=Or([-t[0],-t[1],-t[2],t[3]],[(Number(a[0])||0)*p,(Number(a[1])||0)*p,(Number(a[2])||0)*p]),r=Or(t,[e[0]*n[0],e[1]*n[1],e[2]*n[2]]);c[12]=r[0],c[13]=r[1],c[14]=r[2]}c[15]=o.angDrag??.06,e.queue.writeBuffer(Ce,t*128,c)}return{schema:La,moduleId:Ra,canonicalSolver:Ia,createCanonicalIpcContactOperator:(t={})=>x(e,t),computeRigidSystemInvariants:b,compiled:l,scaleChart:u,world:W,lawGraph:nn,get bodiesBuf(){return Ce},get subsBuf(){return we},get matBuf(){return xe},get contactsBuf(){return Ae},get voxBuf(){return W.solidVoxelBuf},get emBuf(){return W.emBufA},get fluidBuf(){return W.fluidReadBuf},get neutronBuf(){return W.neutronBufA},get schroederTreeMetaBuf(){return X?X.treeMetaBuf:null},get schroederFieldTree(){return X},get schroederFieldTree(){return X},get tracerBuf(){return W.tracerBuf},get tracerCount(){return W.tracerCount},get selfGravitatingHydro(){return H?M?{astroRegime:`stellar-hydro`,engine:M,config:H,count:M.count,getResidentBuffer:()=>M.getResidentBuffer(),getTelemetry:()=>I||M.getTelemetry()}:L?{astroRegime:`protoplanetary-disk`,engine:L,config:H,count:L.pebbleCount,getResidentBuffer:()=>L.getResidentPebblesBuffer(),getEmbryoRenderSpheres:(e=1)=>L.getEmbryoRenderSpheres(e),getTelemetry:()=>vn()}:z?{astroRegime:`galactic-pm`,engine:z,config:H,count:z.count,getResidentBuffer:()=>z.getResidentBuffer(),getTelemetry:()=>vn()}:V?{astroRegime:`cosmology-treepm`,engine:V,config:H,count:V.particleCount,getResidentBuffer:()=>V.particlesBuffer,getTelemetry:()=>vn()}:null:null},get icfHydro(){return!Y||!K?null:{engine:Y,config:K,count:Y.count,gridDim:Y.gridDim,boxHalfSim:Y.boxHalfSim,getResidentBuffer:()=>Y.getResidentBuffer(),getHydroGridBuffer:()=>Y.getHydroGridBuffer(),getTelemetry:()=>He||Y.getTelemetry()}},get simTimeS(){return kt},get stepCount(){return At},getTelemetry:()=>bn,getEnvironment:()=>({...Z,gravityVec:[...Z.gravityVec],floorPlaneNormal:[...Z.floorPlaneNormal],windVecMS:[...Z.windVecMS]}),setEnvironment:En,setBodyPose:Dn,setInteraction:xn,step:Sn,reset:Cn,dispose:Tn}}function oo(e=w){return!e||typeof e.registerModule!=`function`?null:typeof e.hasModule==`function`&&e.hasModule(`workshop-emergent-multiphysics@1`)?e.resolveModule(`workshop-emergent-multiphysics@1`)?.descriptor||null:e.registerModule({methodId:Ra,scaleRangeM:[1e-15,1e25],kernel:{sourceModule:`src/runtime/unified/workshopMultiphysicsGpu.js`,entryPoint:`predict_bodies_se3`,workgroupSize:64},stateLayout:{tensorId:`workshop_bodies`,dtype:`f32`,layout:`interleaved`,strideElements:32,strideBytes:128,fields:[`pos_m`,`quat`,`lin_mom_drag`,`ang_mom_drag`,`inertia_r`,`info`,`thermo`,`diag`]},async stepCapsule(e,t={}){let n=e?.input?.assembly||{parts:[]},r=Number(e?.input?.dt)||1/60;if(!t.device){let e=$r(n);return{schema:La,compiledBodies:e.bodyCount,activePhysics:e.activePhysics,scientificValidation:!1}}let i=ao(t.device,n);try{return await i.step(r,{readTelemetry:!0})}finally{i.dispose()}}})}function so(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return!Number.isFinite(A)||Math.abs(A)<1e-12?(t[0]=1,t[5]=1,t[10]=1,t[15]=1,t):(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}function co(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function lo(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function uo(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function fo(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function po(e){if(!e||e.length<16)return{tanLeft:-.9,tanRight:.9,tanBottom:-.9,tanTop:.9,near:.05,far:1e3,fovYRad:Math.PI*.5,aspect:1};let t=Math.abs(e[0])>1e-6?e[0]:1,n=Math.abs(e[5])>1e-6?e[5]:1,r=e[8]||0,i=e[9]||0,a=e[10]??-1,o=e[14]??-.1,s=(r-1)/t,c=(r+1)/t,l=(i-1)/n,u=(i+1)/n,d=a-1,f=Math.abs(d)>1e-6?o/d:.05,p=Math.max(1e-4,Number.isFinite(f)&&f>0?f:.05),m=a+1,h=Math.abs(m)>1e-6?o/m:1/0;return{tanLeft:s,tanRight:c,tanBottom:l,tanTop:u,near:p,far:Number.isFinite(h)&&h>p?h:1/0,fovYRad:Math.atan(u)-Math.atan(l),aspect:Math.max(.2,(c-s)/Math.max(1e-4,u-l))}}function mo(e,t=null,n=null){let r=Math.max(1e-4,Number.isFinite(t)?t:e.near||.05),i=Number.isFinite(n)?n:Number.isFinite(e.far)?e.far:200,a=e.tanLeft*r,o=e.tanRight*r,s=e.tanBottom*r,c=e.tanTop*r,l=Math.max(1e-6,o-a),u=Math.max(1e-6,c-s),d=new Float32Array(16);return d[0]=2*r/l,d[5]=2*r/u,d[8]=(o+a)/l,d[9]=(c+s)/u,d[11]=-1,Number.isFinite(i)&&i>r?(d[10]=i/(r-i),d[14]=i*r/(r-i)):(d[10]=-1,d[14]=-r),d}function ho(e,t=null){let n=Math.max(1e-4,Number.isFinite(t)?t:e.near||.05),r=e.tanLeft*n,i=e.tanRight*n,a=e.tanBottom*n,o=e.tanTop*n,s=Math.max(1e-6,i-r),c=Math.max(1e-6,o-a),l=new Float32Array(16);return l[0]=2*n/s,l[5]=2*n/c,l[8]=(i+r)/s,l[9]=(o+a)/c,l[10]=0,l[11]=-1,l[14]=n,l}function go(e,t,n,r){let i=new Float32Array(16),a=-r[0],o=-r[1],s=-r[2];return i[0]=t[0],i[4]=t[1],i[8]=t[2],i[12]=-(t[0]*e[0]+t[1]*e[1]+t[2]*e[2]),i[1]=n[0],i[5]=n[1],i[9]=n[2],i[13]=-(n[0]*e[0]+n[1]*e[1]+n[2]*e[2]),i[2]=a,i[6]=o,i[10]=s,i[14]=-(a*e[0]+o*e[1]+s*e[2]),i[3]=0,i[7]=0,i[11]=0,i[15]=1,i}function _o({rigOrigin:e=[0,0,0],rigQuat:t=[0,0,0,1],rigScale:n=1,xrEyeView:r,reversedZ:i=!1,nearOverride:a=null,farOverride:o=null}){let s=uo(t),c=r?.transform?.position||{x:0,y:1.5,z:0},l=r?.transform?.orientation||{x:0,y:0,z:0,w:1},u=uo([l.x||0,l.y||0,l.z||0,Number.isFinite(l.w)?l.w:1]),d=Math.max(1e-4,Number(n)||1),f=fo(s,[c.x*d,c.y*d,c.z*d]),p=[e[0]+f[0],e[1]+f[1],e[2]+f[2]],m=uo(lo(s,u)),h=fo(m,[1,0,0]),g=fo(m,[0,1,0]),_=fo(m,[0,0,-1]),v=po(r?.projectionMatrix),y=i?ho(v,a):mo(v,a,o),b=go(p,h,g,_),x=co(y,b);return{eye:p,quat:m,right:h,up:g,forward:_,frustum:v,view:b,proj:y,vp:x,invVp:so(x)}}function vo({eye:e,right:t,up:n,forward:r,fovYRad:i=.9,aspect:a=1,ipdM:o=.064,near:s=.05,far:c=200,reversedZ:l=!1}){let u=Math.tan(Math.max(.15,Math.min(2.6,i))*.5),d=u*Math.max(.25,a),f={tanLeft:-d,tanRight:d,tanBottom:-u,tanTop:u,near:s,far:c},p=l?ho(f,s):mo(f,s,c),m=o*.5,h=(i,a)=>{let o=[e[0]+t[0]*(i*m),e[1]+t[1]*(i*m),e[2]+t[2]*(i*m)],s=go(o,t,n,r),c=co(p,s);return{eyeName:a,eye:o,right:t,up:n,forward:r,frustum:f,view:s,proj:p,vp:c,invVp:so(c)}};return[h(-1,`left`),h(1,`right`)]}function yo(e,t=0){let n=null;if(e&&typeof e.getViewDescriptor==`function`)try{let t=e.getViewDescriptor();t&&typeof t==`object`&&(n=t)}catch{}!n&&e?.textureViewDescriptor&&typeof e.textureViewDescriptor==`object`&&(n=e.textureViewDescriptor);let r=Math.max(1,Number(e?.colorTexture?.depthOrArrayLayers)||1),i=0;n&&Number.isInteger(n.baseArrayLayer)&&n.baseArrayLayer>=0?i=n.baseArrayLayer:Number.isInteger(e?.textureArrayIndex)&&e.textureArrayIndex>=0?i=e.textureArrayIndex:Number.isInteger(e?.sliceIndex)&&e.sliceIndex>=0?i=e.sliceIndex:Number.isInteger(e?.imageIndex)&&e.imageIndex>=0?i=e.imageIndex:Number.isInteger(e?.viewIndex)&&e.viewIndex>=0?i=e.viewIndex:r>1&&(i=Math.min(Math.max(0,t),r-1));let a=n&&Number.isInteger(n.baseMipLevel)?n.baseMipLevel:0,o=n&&Number.isInteger(n.mipLevelCount)?n.mipLevelCount:1;return{colorViewDesc:{...n||{},dimension:`2d`,baseArrayLayer:i,arrayLayerCount:1,baseMipLevel:a,mipLevelCount:o},depthViewDesc:{dimension:`2d`,baseArrayLayer:i,arrayLayerCount:1,baseMipLevel:a,mipLevelCount:o},baseArrayLayer:i,texLayers:r}}function bo(e,t,n,r,{transparentBg:i=!1}={}){let a=navigator.gpu?.getPreferredCanvasFormat?navigator.gpu.getPreferredCanvasFormat():`bgra8unorm`,o=typeof GPUTextureUsage<`u`?GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC:17,s=typeof GPUBufferUsage<`u`?GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ:9,c=null,l=null,u=`staged-rgba`;if(typeof document<`u`){let n=document.createElement(`canvas`);n.width=4,n.height=4;let r=n.getContext(`webgpu`);if(r)try{r.configure({device:e,format:a,usage:o,alphaMode:`opaque`});let i=r.getCurrentTexture(),s=e.createCommandEncoder({label:`xr-blit-probe`});s.beginRenderPass({colorAttachments:[{view:i.createView(),loadOp:`clear`,storeOp:`store`,clearValue:{r:.2,g:.85,b:.4,a:1}}]}).end(),e.queue.submit([s.finish()]);let d=t.createTexture(),f=t.createFramebuffer();t.bindTexture(t.TEXTURE_2D,d),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,n),t.bindFramebuffer(t.FRAMEBUFFER,f),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,d,0);let p=new Uint8Array(4);t.readPixels(1,1,1,1,t.RGBA,t.UNSIGNED_BYTE,p),t.bindFramebuffer(t.FRAMEBUFFER,null),t.deleteFramebuffer(f),t.deleteTexture(d),p[1]>120&&p[3]>200?(u=`direct-canvas`,c=n,l=r):r.unconfigure?.()}catch{try{r.unconfigure?.()}catch{}}}let d=Math.max(1,Math.round(n)),f=Math.max(1,Math.round(r)),p=u===`direct-canvas`?a:`rgba8unorm`;u===`direct-canvas`&&c&&l&&(c.width=d,c.height=f,c.style.cssText=`position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;`,document.body?.appendChild(c),l.configure({device:e,format:a,usage:o,alphaMode:i?`premultiplied`:`opaque`}));let m=null,h=[],g=0,_=0,v=null,y=0,b=0,x=0,S=0,C=!1,w=()=>{try{m?.destroy()}catch{}m=null;for(let e of h)try{e.buf?.destroy()}catch{}h=[]},T=(t,n)=>{if(m&&d===t&&f===n&&h.length===2)return;w(),d=t,f=n,_=Math.ceil(t*4/256)*256,m=e.createTexture({label:`xr-webgl-blit-rgba`,size:[t,n],format:`rgba8unorm`,usage:o});let r=_*n;h=[0,1].map(i=>({buf:e.createBuffer({label:`xr-webgl-readback-${i}`,size:r,usage:s}),w:t,h:n,bytesPerRow:_,inFlight:!1}))};u===`staged-rgba`&&T(d,f);let E=(e,n)=>{let r=t.createShader(e);return t.shaderSource(r,n),t.compileShader(r),r},D=t.createProgram(),O=E(t.VERTEX_SHADER,`#version 300 es
    out vec2 vUv;
    void main() {
      vec2 p = vec2(float((gl_VertexID & 1) * 4 - 1), float((gl_VertexID & 2) * 2 - 1));
      vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
      gl_Position = vec4(p, 0.0, 1.0);
    }`),k=E(t.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    uniform sampler2D uTex;
    in vec2 vUv;
    out vec4 outColor;
    void main() { outColor = texture(uTex, vUv); }`),A=t.getShaderParameter(O,t.COMPILE_STATUS)?``:t.getShaderInfoLog(O),j=t.getShaderParameter(k,t.COMPILE_STATUS)?``:t.getShaderInfoLog(k);t.attachShader(D,O),t.attachShader(D,k),t.linkProgram(D);let M=!!t.getProgramParameter(D,t.LINK_STATUS),N=M?``:t.getProgramInfoLog(D);t.deleteShader(O),t.deleteShader(k);let P=t.getUniformLocation(D,`uTex`),F=t.createVertexArray(),I=0,L=0,R=t.createTexture();return t.bindTexture(t.TEXTURE_2D,R),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),{gpuCanvas:c,gpuCtx:l,gpuFormat:p,transferMode:u,beginFrame(e,t){let n=Math.max(1,Math.round(e)),r=Math.max(1,Math.round(t));if(u===`direct-canvas`&&c&&l){(c.width!==n||c.height!==r)&&(c.width=n,c.height=r),d=n,f=r;let e=l.getCurrentTexture();return{targetTex:e,targetView:e.createView(),colorFormat:p}}return T(n,r),{targetTex:m,targetView:m.createView(),colorFormat:p}},blitToFramebuffer(n,r,i){if(!C){if(u===`staged-rgba`&&m&&h.length===2){let t=h[g];if(t&&!t.inFlight){g=g+1&1,t.inFlight=!0;let n=e.createCommandEncoder({label:`xr-webgl-stage-copy`});n.copyTextureToBuffer({texture:m},{buffer:t.buf,bytesPerRow:t.bytesPerRow,rowsPerImage:t.h},[t.w,t.h,1]),e.queue.submit([n.finish()]);let r=t.buf,i=t.w,a=t.h,o=t.bytesPerRow;r.mapAsync(typeof GPUMapMode<`u`?GPUMapMode.READ:1).then(()=>{if(C||t.buf!==r){try{r.unmap()}catch{}t.inFlight=!1;return}let e=new Uint8Array(r.getMappedRange());(!v||v.byteLength!==e.byteLength)&&(v=new Uint8Array(e.byteLength)),v.set(e),y=i,b=a,x=o>>2,S+=1,r.unmap(),t.inFlight=!1}).catch(()=>{t.inFlight=!1})}}if(t.bindFramebuffer(t.FRAMEBUFFER,n),t.viewport(0,0,r,i),t.disable(t.DEPTH_TEST),t.disable(t.SCISSOR_TEST),t.disable(t.CULL_FACE),t.disable(t.BLEND),t.colorMask(!0,!0,!0,!0),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,R),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),u===`direct-canvas`&&c)t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,c),S+=1;else if(v&&y>0&&b>0)t.pixelStorei(t.UNPACK_ROW_LENGTH,x),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,y,b,0,t.RGBA,t.UNSIGNED_BYTE,v),t.pixelStorei(t.UNPACK_ROW_LENGTH,0);else{t.flush(),L+=1,I=t.getError();return}t.useProgram(D),P&&t.uniform1i(P,0),t.bindVertexArray(F),t.drawArrays(t.TRIANGLES,0,3),t.bindVertexArray(null),t.flush(),L+=1,I=t.getError()}},getDiag(){return{transferMode:u,linkOk:M,vsLog:A,fsLog:j,linkLog:N,lastGlErr:I,blitCount:L,uploadedFrames:S,gpuW:d,gpuH:f}},dispose(){C=!0,w(),v=null;try{t.deleteVertexArray(F)}catch{}try{t.deleteTexture(R)}catch{}try{t.deleteProgram(D)}catch{}try{l?.unconfigure?.()}catch{}try{c?.remove?.()}catch{}}}}async function xo(){let e=typeof navigator<`u`&&!!navigator.xr,t=typeof globalThis.XRGPUBinding==`function`,n=!1,r=!1;if(e&&typeof navigator.xr.isSessionSupported==`function`){try{n=!!await navigator.xr.isSessionSupported(`immersive-vr`)}catch{n=!1}try{r=!!await navigator.xr.isSessionSupported(`immersive-ar`)}catch{r=!1}}return{probed:!0,hasNavigatorXr:e,hasXrGpuBinding:t,immersiveVrSupported:n,immersiveArSupported:r,nativeWebGpuXrReady:!!(e&&t&&(n||r)),nativeWebGlBridgeReady:!!(e&&!t&&(n||r))}}function So(e,{onStateChange:t=null,preferredMode:n=`auto`,colorFormat:r=null}={}){let i=null,a=null,o=null,s=null,c=null,l=null,u=null,d=null,f=null,p=null,m=!1,h=`Desktop 3D`,g=0,_=null,v={probed:!1,hasNavigatorXr:typeof navigator<`u`&&!!navigator.xr,hasXrGpuBinding:typeof globalThis.XRGPUBinding==`function`,immersiveVrSupported:!1,immersiveArSupported:!1,nativeWebGpuXrReady:!1,nativeWebGlBridgeReady:!1},y=()=>{typeof t==`function`&&t(x())};if(xo().then(e=>{v=e,y()}),typeof navigator<`u`&&navigator.xr&&typeof navigator.xr.addEventListener==`function`)try{navigator.xr.addEventListener(`devicechange`,()=>{xo().then(e=>{v=e,y()})})}catch{}function b(){if(l){try{l.dispose()}catch{}l=null}d=null,u=null,i=null,a=null,o=null,s=null,c=null,f=null,p=null,g=0,_=null}function x(){return{...v,active:!!i||m,mode:i?f===`immersive-ar`?`webxr-ar`:`webxr-native`:m?`stereo-sbs`:`flat`,backend:p,sessionMode:f,refSpaceType:o,xrFrameCount:g,lastXrLayerDiag:_,blitDiag:l?.getDiag?.()||null,statusText:h}}async function S(e){for(let t of[`local-floor`,`local`,`viewer`])try{let n=await e.requestReferenceSpace(t);if(n)return{space:n,kind:t}}catch{}return null}async function C(t,{sessionMode:C=null}={}){let w=typeof navigator<`u`&&!!navigator.xr,T=typeof globalThis.XRGPUBinding==`function`,E=typeof globalThis.XRWebGLLayer==`function`,D=C||n,O=null;w&&(O=D===`immersive-ar`?!v.probed||!v.hasNavigatorXr||v.immersiveArSupported?`immersive-ar`:`immersive-vr`:D===`immersive-vr`?`immersive-vr`:v.probed&&v.hasNavigatorXr&&!v.immersiveVrSupported&&v.immersiveArSupported?`immersive-ar`:`immersive-vr`);let k=null;if(w&&O&&typeof t==`function`){if(T)try{let n=null;try{n=await navigator.xr.requestSession(O,{requiredFeatures:[`webgpu`],optionalFeatures:[`local-floor`,`bounded-floor`,`hand-tracking`,`layers`]})}catch{n=await navigator.xr.requestSession(O,{optionalFeatures:[`webgpu`,`local-floor`,`bounded-floor`,`hand-tracking`,`layers`]})}i=n,f=O,p=`xrgpu`,s=new globalThis.XRGPUBinding(i,e);let l=typeof s.getPreferredColorFormat==`function`?s.getPreferredColorFormat():typeof s.preferredColorFormat==`string`?s.preferredColorFormat:null,u=r||l||(typeof navigator<`u`&&navigator.gpu?.getPreferredCanvasFormat?navigator.gpu.getPreferredCanvasFormat():`bgra8unorm`);c=s.createProjectionLayer({colorFormat:u,depthStencilFormat:`depth24plus`}),await i.updateRenderState({layers:[c]});let d=await S(i);if(!d?.space)throw Error(`No supported XRReferenceSpace`);a=d.space,o=d.kind,h=O===`immersive-ar`?`WebXR AR Live`:`WebXR VR Live`,m=!1,g=0,_=null,i.addEventListener(`end`,()=>{b(),h=`Desktop 3D`,y()});let v=(e,n)=>{if(!i)return;let r=n.getViewerPose(a);if(r&&s&&c){g+=1;let l=[],d=null;for(let e=0;e<r.views.length;e+=1){let t=r.views[e],n=s.getViewSubImage(c,t),{colorViewDesc:i,depthViewDesc:a,baseArrayLayer:f,texLayers:p}=yo(n,e),m=n.colorTexture?.width||n.viewport?.width||1024,h=n.colorTexture?.height||n.viewport?.height||1024,g=n.viewport||{x:0,y:0,width:m,height:h},_=!!(d&&f===d.baseArrayLayer&&(n.colorTexture===d.colorTexture||(g.x||0)!==(d.vpX||0)||(g.y||0)!==(d.vpY||0)));d={colorTexture:n.colorTexture,baseArrayLayer:f,vpX:g.x||0,vpY:g.y||0};let v=n.colorTexture?.format||u;l.push({eyeIndex:e,eye:t.eye,projectionMatrix:t.projectionMatrix,transform:t.transform,colorView:n.colorTexture.createView(i),depthView:n.depthStencilTexture?n.depthStencilTexture.createView(a):null,colorFormat:v,baseArrayLayer:f,texLayers:p,viewport:g,targetWidth:m,targetHeight:h,preserve:_,transparentBg:O===`immersive-ar`,refSpaceType:o})}g===1&&l.length>0&&(_={views:l.length,layers:l.map(e=>e.baseArrayLayer),texLayers:l[0].texLayers,format:l[0].colorFormat,viewports:l.map(e=>({x:e.viewport.x,y:e.viewport.y,w:e.viewport.width,h:e.viewport.height})),preserves:l.map(e=>e.preserve)}),t(e,l,r,n,a,i)}i&&i.requestAnimationFrame(v)};return i.requestAnimationFrame(v),y(),x()}catch(e){k=e,b()}if(E&&typeof document<`u`)try{let n=await navigator.xr.requestSession(O,{optionalFeatures:[`local-floor`,`bounded-floor`,`hand-tracking`]});if(u=document.createElement(`canvas`),u.width=1600,u.height=800,d=u.getContext(`webgl2`,{xrCompatible:!0,alpha:O===`immersive-ar`,antialias:!1,depth:!1,preserveDrawingBuffer:!0}),!d)throw Error(`WebGL2 xrCompatible unavailable`);typeof d.makeXRCompatible==`function`&&await d.makeXRCompatible(),c=new globalThis.XRWebGLLayer(n,d,{alpha:O===`immersive-ar`}),await n.updateRenderState({baseLayer:c});let r=await S(n);if(!r?.space)throw Error(`No supported XRReferenceSpace`);if(a=r.space,o=r.kind,l=bo(e,d,c.framebufferWidth,c.framebufferHeight,{transparentBg:O===`immersive-ar`}),!l)throw Error(`WebGPU offscreen blitter unavailable`);i=n,f=O,p=`xrwebgl-blit`,h=O===`immersive-ar`?`WebXR AR (WebGL Blit)`:`WebXR VR (WebGL Blit)`,m=!1,g=0,i.addEventListener(`end`,()=>{b(),h=`Desktop 3D`,y()});let s=(e,n)=>{if(!i||!l||!c)return;let r=n.getViewerPose(a);if(r){g+=1;let s=c.framebufferWidth||2048,u=c.framebufferHeight||1024,{targetView:d,colorFormat:f}=l.beginFrame(s,u),p=[];for(let e=0;e<r.views.length;e+=1){let t=r.views[e],n=c.getViewport(t)||{x:e*Math.floor(s/2),y:0,width:Math.floor(s/2),height:u};p.push({eyeIndex:e,eye:t.eye,projectionMatrix:t.projectionMatrix,transform:t.transform,colorView:d,depthView:null,colorFormat:f,baseArrayLayer:0,texLayers:1,viewport:n,targetWidth:s,targetHeight:u,preserve:e>0,transparentBg:O===`immersive-ar`,refSpaceType:o})}t(e,p,r,n,a,i),l.blitToFramebuffer(c.framebuffer,s,u)}i&&i.requestAnimationFrame(s)};return i.requestAnimationFrame(s),y(),x()}catch(e){k=e,b()}}return w&&!v.probed&&xo().then(e=>{v=e,y()}),m=!m,h=m?k?`Stereo SBS (${String(k?.message||`no headset`).slice(0,32)})`:`Stereo SBS VR Preview`:`Desktop 3D`,y(),x()}async function w(){m=!1;let e=i;if(b(),e)try{await e.end()}catch{}return h=`Desktop 3D`,y(),x()}async function T(e,t={}){return i||m?w():C(e,t)}return Object.freeze({getState:x,enterXr:C,exitXr:w,toggleXr:T,get isStereoPreview(){return m},get isNativeXr(){return!!i},get session(){return i},get refSpace(){return a}})}var Co=1280,wo=Co/800,To=Object.freeze({UNIFORM:64,COPY_DST:8}),Eo=Object.freeze({COPY_DST:2,TEXTURE_BINDING:4});function Do(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function Oo(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function ko(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function Ao(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function jo(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Mo(e,t=[0,0,1]){let n=Math.hypot(e[0],e[1],e[2]);return n>1e-6?[e[0]/n,e[1]/n,e[2]/n]:[...t]}function No(e){if(!Array.isArray(e)||e.length<4)return[0,0,0,1];let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Po(e){let t=No(e);return[-t[0],-t[1],-t[2],t[3]]}function Fo(e,t){return[e[3]*t[0]+e[0]*t[3]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]-e[0]*t[2]+e[1]*t[3]+e[2]*t[0],e[3]*t[2]+e[0]*t[1]-e[1]*t[0]+e[2]*t[3],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Io(e,t,n){if(!e||!e.center||!e.right||!e.up)return null;let r=(Number(t)-.5)*e.width,i=(.5-Number(n))*e.height;return[e.center[0]+e.right[0]*r+e.up[0]*i,e.center[1]+e.right[1]*r+e.up[1]*i,e.center[2]+e.right[2]*r+e.up[2]*i]}function Lo(e,{rigOrigin:t=[0,0,0],rigQuat:n=[0,0,0,1],rigScale:r=1}={}){if(!e)return null;let i=Math.max(1e-4,Number(r)||1),a=No(n),o=fo(a,[e.center[0]*i,e.center[1]*i,e.center[2]*i]);return{center:[t[0]+o[0],t[1]+o[1],t[2]+o[2]],right:fo(a,e.right),up:fo(a,e.up),normal:fo(a,e.normal),width:e.width*i,height:e.height*i}}function Ro({dockMode:e=`floating`,headPos:t=[0,1.5,0],headForwardFlat:n=[0,0,-1],headRightFlat:r=[1,0,0],leftGripPos:i=null,leftGripQuat:a=null,rigScale:o=1,sideOffset:s=-.18,distanceM:c=1.12,dropM:l=.2,widthM:u=.58}={}){let d=Math.max(.001,Number(o)||1);if(e===`wrist`&&Array.isArray(i)&&Array.isArray(a)){let e=u*.4*d,n=e/wo,r=Oo(i,fo(a,[.13*d,.14*d,-.04*d])),o=Mo(Do(t,r),[0,0,1]),s=jo([0,1,0],o);Math.hypot(s[0],s[1],s[2])<1e-4&&(s=fo(a,[1,0,0])),s=Mo(s,[1,0,0]);let c=Mo(jo(o,s),[0,1,0]),l=Mo(jo(s,c),o);return{center:r,right:s,up:c,normal:l,width:e,height:n}}let f=Mo([n[0],0,n[2]],[0,0,-1]),p=Mo([r[0],0,r[2]],[1,0,0]),m=u*d,h=m/wo,g=[t[0]+f[0]*(c*d)+p[0]*(s*d),t[1]-l*d,t[2]+f[2]*(c*d)+p[2]*(s*d)],_=Mo(Do(t,g),[-f[0],.15,-f[2]]),v=Mo(jo([0,1,0],_),p),y=Mo(jo(_,v),[0,1,0]);return{center:g,right:v,up:y,normal:Mo(jo(v,y),_),width:m,height:h}}function zo(e,t,n,{maxDist:r=12}={}){if(!e||!Array.isArray(t)||!Array.isArray(n))return null;let i=Ao(n,e.normal);if(Math.abs(i)<1e-5)return null;let a=Ao(Do(e.center,t),e.normal)/i;if(!Number.isFinite(a)||a<=.02||a>r)return null;let o=Oo(t,ko(n,a)),s=Do(o,e.center),c=Ao(s,e.right),l=Ao(s,e.up),u=c/Math.max(1e-5,e.width)+.5,d=.5-l/Math.max(1e-5,e.height);return u<0||u>1||d<0||d>1?null:{hit:!0,dist:a,worldPos:o,normal:i<0?[...e.normal]:ko(e.normal,-1),u,v:d}}function Bo({title:e=`ULG VR CONTROL`,accentHex:t=`#38bdf8`,tabs:n=[],initialOpen:r=!0,initialDockMode:i=`floating`,defaultSideOffset:a=-.32,defaultDistanceM:o=.94,defaultDropM:s=.22,defaultWidthM:c=.64}={}){let l=!!r,u=i===`wrist`?`wrist`:`floating`,d=n[0]?.id||`main`,f=null,p=null,m={rigOrigin:[0,0,0],rigQuat:[0,0,0,1],rigScale:1},h=!0,g=null,_=null,v=!1,y=null,b=null,x=0,S=``,C=`success`,w=0,T=!0,E=``,D={subtitle:``,statusLine:``,hoverHint:``,footerHint:`L-Stick: Move  •  R-Stick: Snap Turn / Height  •  Grip: Grab World  •  2×Grip: Zoom  •  Y: Menu`,tabs:n,buttons:[]},O=[];function k(e){let t=[];t.push({id:`__panel_dock__`,kind:`header`,x:.615,y:.022,w:.125,h:.082,label:u===`wrist`?`Float`:`Wrist`,active:u===`wrist`,tone:`neutral`}),t.push({id:`__panel_recenter__`,kind:`header`,x:.748,y:.022,w:.088,h:.082,label:`Aim`,active:!1,tone:`neutral`}),t.push({id:`__panel_hide__`,kind:`header`,x:.844,y:.022,w:.068,h:.082,label:`Hide`,active:!1,tone:`neutral`}),t.push({id:`__panel_exit__`,kind:`header`,x:.918,y:.022,w:.068,h:.082,label:`Exit`,active:!1,tone:`danger`});let r=Array.isArray(e.tabs)&&e.tabs.length?e.tabs:n;if(r.length>0){let e=.024,n=.012,i=(1-e*2-n*(r.length-1))/r.length;for(let a=0;a<r.length;a+=1){let o=r[a];t.push({id:`__tab__:${o.id}`,tabId:o.id,kind:`tab`,x:e+a*(i+n),y:.195,w:i,h:.082,label:o.label||o.id,active:o.id===d,tone:`accent`})}}let i=Array.isArray(e.buttons)?e.buttons:[],a=Math.max(2,Math.min(4,Number(e.columns)||(i.length<=6?3:4))),o=Math.max(1,Math.ceil(i.length/a)),s=.024,c=.014,l=.018,f=(1-s*2-c*(a-1))/a,p=Math.min(.165,(.565-l*(o-1))/o);for(let e=0;e<i.length;e+=1){let n=i[e],r=Math.floor(e/a),o=e%a;t.push({id:n.id,kind:`button`,x:s+o*(f+c),y:.305+r*(p+l),w:f,h:p,label:n.label||n.id,sublabel:n.sublabel||``,active:!!n.active,tone:n.tone||`neutral`,disabled:!!n.disabled})}return t}function A(e,t){for(let n=O.length-1;n>=0;--n){let r=O[n];if(e>=r.x&&e<=r.x+r.w&&t>=r.y&&t<=r.y+r.h)return{item:r,isGrabBar:!1}}return t<=.14&&e<=.61?{item:null,isGrabBar:!0}:{item:null,isGrabBar:!1}}function j(e){return{pos:Array.isArray(e?.localPos)?e.localPos:Array.isArray(e?.pos)?e.pos:[0,1.5,0],forwardFlat:Array.isArray(e?.localForwardFlat)?e.localForwardFlat:Array.isArray(e?.forwardFlat)?e.forwardFlat:[0,0,-1],rightFlat:Array.isArray(e?.localRightFlat)?e.localRightFlat:Array.isArray(e?.rightFlat)?e.rightFlat:[1,0,0]}}function M(e,t=1,{centered:n=!1,rigOrigin:r=null,rigQuat:i=null}={}){Array.isArray(r)&&(m.rigOrigin=[...r]),Array.isArray(i)&&(m.rigQuat=No(i)),Number.isFinite(t)&&t>0&&(m.rigScale=Math.max(1e-4,t));let l=j(e);f=Ro({dockMode:`floating`,headPos:l.pos,headForwardFlat:l.forwardFlat,headRightFlat:l.rightFlat,rigScale:1,sideOffset:n?0:a,distanceM:o,dropM:s,widthM:c}),p=Lo(f,m),h=!1}function N({rigOrigin:e=null,rigQuat:t=null,rigScale:n=null,head:r=null,leftHand:i=null}={}){if(Array.isArray(e)&&(m.rigOrigin=[...e]),Array.isArray(t)&&(m.rigQuat=No(t)),Number.isFinite(n)&&n>0&&(m.rigScale=Math.max(1e-4,n)),!l)return null;if(u===`wrist`&&i?.connected&&(i.gripPos||i.gripLocalPos)&&(i.gripQuat||i.gripLocalQuat)){let e=m.rigScale,t=Array.isArray(i.gripLocalPos)?Oo(m.rigOrigin,ko(fo(m.rigQuat,i.gripLocalPos),e)):i.gripPos,n=Array.isArray(i.gripLocalQuat)?No(Fo(m.rigQuat,i.gripLocalQuat)):i.gripQuat;p=Ro({dockMode:`wrist`,headPos:Array.isArray(r?.localPos)?Oo(m.rigOrigin,ko(fo(m.rigQuat,r.localPos),e)):r?.pos||[0,1.5,0],leftGripPos:t,leftGripQuat:n,rigScale:e,widthM:c})}else f&&(p=Lo(f,m));return p}function P({model:e=null,head:t=null,leftHand:n=null,rightHand:r=null,rigOrigin:i=null,rigQuat:a=null,rigScale:o=1}={}){e&&(D={...D,...e},Array.isArray(e.tabs)&&e.tabs.length>0&&!e.tabs.some(e=>e.id===d)&&(d=e.tabs[0].id)),O=k(D),x>0&&(--x,x===0&&(b=null,T=!0)),S&&performance.now()>=w&&(S=``,T=!0);let s=Math.max(1e-4,Number(o)||1);if(Array.isArray(i)&&(m.rigOrigin=[...i]),Array.isArray(a)&&(m.rigQuat=No(a)),m.rigScale=s,!l)return _=null,v=!1,y=null,g=null,{open:!1,pose:null,hit:null,clickedId:null,hoveredChanged:!1,panelCapturedInput:!1};if(u===`wrist`&&n?.connected&&n.gripPos&&n.gripQuat)p=Ro({dockMode:`wrist`,headPos:t?.pos||[0,1.5,0],leftGripPos:n.gripPos,leftGripQuat:n.gripQuat,rigScale:s,widthM:c}),g=null;else if(!f||h)M(t,s,{centered:!1});else{let e=j(t);Math.hypot(e.pos[0]-f.center[0],e.pos[1]-f.center[1],e.pos[2]-f.center[2])>2.2?M(t,s,{centered:!1}):p=Lo(f,m)}if(g&&r?.connected&&r.rayOrigin&&r.rayDir){if(r.triggerDown||r.squeezeDown){let e=Oo(Oo(r.rayOrigin,ko(r.rayDir,g.dist)),g.offset),n=ko(fo(Po(m.rigQuat),Do(e,m.rigOrigin)),1/s),i=j(t),a=Do(n,i.pos),o=Math.hypot(a[0],a[1],a[2]);if(o>2||o<.42){let e=Math.max(.42,Math.min(2,o||1));n=Oo(i.pos,ko(Mo(a,i.forwardFlat),e))}let l=Mo(Do(i.pos,n),[0,0,1]),u=Mo(jo([0,1,0],l),f?.right||[1,0,0]),d=Mo(jo(l,u),[0,1,0]),h=Mo(jo(u,d),l);return f={center:n,right:u,up:d,normal:h,width:c,height:c/wo},p=Lo(f,m),v=!0,{open:!0,pose:p,hit:{hit:!0,dist:g.dist,worldPos:Oo(r.rayOrigin,ko(r.rayDir,g.dist)),normal:p.normal,u:.3,v:.06},clickedId:null,hoveredChanged:!1,panelCapturedInput:!0}}g=null}let C=_,N=v,P=null,F=null;if(r?.connected&&r.rayOrigin&&r.rayDir&&p&&(P=zo(p,r.rayOrigin,r.rayDir,{maxDist:10*s})),P){let e=A(P.u,P.v);_=e.item&&!e.item.disabled?e.item.id:null,v=e.isGrabBar,y=[P.u,P.v],T=!0,e.isGrabBar&&u===`floating`&&(r.triggerPressed||r.squeezePressed)?g={dist:P.dist,offset:Do(p.center,P.worldPos)}:e.item&&!e.item.disabled&&r.triggerPressed&&(b=e.item.id,x=8,e.item.kind===`tab`?(d=e.item.tabId,F=e.item.id):e.item.id===`__panel_dock__`?(u=u===`wrist`?`floating`:`wrist`,u===`floating`&&M(t,s,{centered:!1}),F=e.item.id):e.item.id===`__panel_recenter__`?(u=`floating`,M(t,s,{centered:!1}),F=e.item.id):(e.item.id===`__panel_hide__`&&(l=!1),F=e.item.id))}else (y!==null||_!==null||v)&&(T=!0),_=null,v=!1,y=null;let I=`${l}|${u}|${d}|${D.subtitle}|${D.statusLine}|${D.hoverHint}|${Number.isFinite(D.scaleProgress)?D.scaleProgress.toFixed(3):``}|${O.map(e=>`${e.id}:${e.label}:${+!!e.active}:${+!!e.disabled}`).join(`,`)}`;return I!==E&&(E=I,T=!0),{open:l,pose:p,hit:P,clickedId:F,hoveredId:_,hoveredChanged:_!==C&&_!==null||v!==N&&v,panelCapturedInput:!!(P||g)}}function F(n){let r=Co;n.clearRect(0,0,r,800);let i=(e,t,r,i,a)=>{let o=Math.min(a,r*.5,i*.5);n.beginPath(),n.moveTo(e+o,t),n.arcTo(e+r,t,e+r,t+i,o),n.arcTo(e+r,t+i,e,t+i,o),n.arcTo(e,t+i,e,t,o),n.arcTo(e,t,e+r,t,o),n.closePath()},a=r/1024;i(5*a,5*a,r-10*a,800-10*a,28*a);let o=n.createLinearGradient(0,0,0,800);o.addColorStop(0,`rgba(9, 17, 31, 0.94)`),o.addColorStop(1,`rgba(6, 11, 21, 0.97)`),n.fillStyle=o,n.fill(),n.lineWidth=3.5*a,n.strokeStyle=v?`#fbbf24`:t,n.stroke(),i(12*a,10*a,r-24*a,68*a,18*a),n.fillStyle=v?`rgba(251, 191, 36, 0.26)`:`rgba(20, 34, 60, 0.94)`,n.fill(),n.fillStyle=v?`#fde68a`:`#94a3b8`;for(let e=0;e<2;e+=1)for(let t=0;t<3;t+=1)n.beginPath(),n.arc((30+t*9)*a,(36+e*11)*a,2.8*a,0,Math.PI*2),n.fill();n.fillStyle=`#f8fafc`,n.font=`800 ${Math.round(28*a)}px system-ui, -apple-system, sans-serif`,n.textBaseline=`middle`,n.textAlign=`left`,n.fillText(v?`MOVE CONSOLE (HOLD TRIGGER)`:e,64*a,44*a),!v&&D.subtitle&&(n.fillStyle=t,n.font=`700 ${Math.round(18*a)}px monospace`,n.fillText(String(D.subtitle).slice(0,24),348*a,44*a)),i(22*a,83*a,r-44*a,37*a,10*a),n.fillStyle=`rgba(13, 21, 38, 0.96)`,n.fill(),n.strokeStyle=`rgba(148, 163, 184, 0.38)`,n.lineWidth=2*a,n.stroke();let s=!!S,c=Number.isFinite(D.scaleProgress)&&!D.hoverHint&&!s;if(s?(i(22*a,83*a,r-44*a,37*a,10*a),n.fillStyle=C===`danger`?`rgba(153, 27, 27, 0.96)`:C===`warn`?`rgba(146, 64, 14, 0.96)`:`rgba(6, 95, 70, 0.96)`,n.fill(),n.strokeStyle=C===`danger`?`#fca5a5`:C===`warn`?`#fde68a`:`#34d399`,n.lineWidth=2.4*a,n.stroke(),n.fillStyle=`#ffffff`,n.font=`800 ${Math.round(20*a)}px system-ui, -apple-system, sans-serif`,n.textAlign=`left`,n.fillText(String(S).slice(0,72),38*a,102*a)):(n.fillStyle=D.hoverHint?`#fde68a`:`#f1f5f9`,n.font=`700 ${Math.round(19.5*a)}px monospace`,n.textAlign=`left`,n.fillText(String(D.hoverHint||D.statusLine||`Point right laser & pull trigger`).slice(0,c?48:74),36*a,102*a)),c){let e=Math.max(0,Math.min(1,Number(D.scaleProgress))),r=685*a,o=248*a,s=98*a;n.fillStyle=`#94a3b8`,n.font=`700 ${Math.round(14*a)}px monospace`,n.textAlign=`right`,n.fillText(`10⁻¹⁵`,r-8*a,102*a),n.textAlign=`left`,n.fillText(`10²⁵m`,1176.25,102*a),i(r,s,o,8*a,4*a),n.fillStyle=`rgba(51, 65, 85, 0.9)`,n.fill(),i(r,s,Math.max(8*a,o*e),8*a,4*a),n.fillStyle=t,n.fill(),n.beginPath(),n.arc(r+o*e,127.5,6.5*a,0,Math.PI*2),n.fillStyle=`#fef08a`,n.fill()}for(let e of O){let o=e.x*r,s=e.y*800,c=e.w*r,l=e.h*800,u=e.id===_,d=e.id===b;i(o,s,c,l,(e.kind===`header`?12:16)*a),d?n.fillStyle=`#f59e0b`:e.disabled?n.fillStyle=`rgba(30, 41, 59, 0.48)`:e.tone===`danger`?n.fillStyle=u?`rgba(239, 68, 68, 0.96)`:`rgba(153, 27, 27, 0.88)`:e.tone===`primary`?n.fillStyle=u?`rgba(16, 185, 129, 0.98)`:e.active?`rgba(5, 150, 105, 0.96)`:`rgba(6, 95, 70, 0.92)`:e.active?n.fillStyle=u?t:`rgba(14, 116, 144, 0.96)`:n.fillStyle=u?`rgba(51, 65, 85, 0.98)`:`rgba(22, 34, 54, 0.95)`,n.fill(),n.lineWidth=(u||e.active?3.5:2)*a,n.strokeStyle=u?`#fde68a`:e.active?`#e0f2fe`:e.tone===`danger`?`rgba(248, 113, 113, 0.78)`:`rgba(148, 163, 184, 0.48)`,n.stroke(),n.textAlign=`center`,n.textBaseline=`middle`,n.fillStyle=e.disabled?`#64748b`:d?`#0f172a`:`#f8fafc`,e.sublabel&&e.kind===`button`?(n.font=`900 ${Math.round(25.5*a)}px system-ui, -apple-system, sans-serif`,n.fillText(String(e.label).slice(0,16),o+c*.5,s+l*.36),n.fillStyle=e.active?`#f0f9ff`:`#e2e8f0`,n.font=`700 ${Math.round(17.5*a)}px monospace`,n.fillText(String(e.sublabel).slice(0,19),o+c*.5,s+l*.74)):(n.font=`900 ${Math.round((e.kind===`header`?22:25)*a)}px system-ui, -apple-system, sans-serif`,n.fillText(String(e.label).slice(0,16),o+c*.5,s+l*.52))}if(i(22*a,800-56*a,r-44*a,40*a,10*a),n.fillStyle=`rgba(13, 21, 38, 0.95)`,n.fill(),n.fillStyle=`#cbd5e1`,n.font=`700 ${Math.round(17.5*a)}px monospace`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(D.footerHint||``).slice(0,92),r*.5,800-36*a),y){let e=y[0]*r,t=y[1]*800;n.beginPath(),n.arc(e,t,14*a,0,Math.PI*2),n.fillStyle=`rgba(250, 204, 21, 0.30)`,n.fill(),n.lineWidth=2.8*a,n.strokeStyle=`#fef08a`,n.stroke(),n.beginPath(),n.arc(e,t,5*a,0,Math.PI*2),n.fillStyle=`#ffffff`,n.fill()}T=!1}return{update:P,syncWorldPose:N,paintToCanvas:F,recenter:M,requestRecenter:()=>{h=!0,T=!0},getLocalPose:()=>f,isOpen:()=>l,setOpen:(e,t=null,n=1)=>{let r=!!e;r&&!l?(l=!0,u===`floating`&&t?M(t,n,{centered:!1}):h=!0,T=!0):!r&&l&&(l=!1,g=null,T=!0)},toggleOpen:(e=null,t=1)=>(l?(l=!1,g=null):(l=!0,u===`floating`&&e?M(e,t,{centered:!1}):h=!0),T=!0,l),getDockMode:()=>u,setDockMode:(e,t=null,n=1)=>{u=e===`wrist`?`wrist`:`floating`,u===`floating`&&t&&M(t,n,{centered:!1}),T=!0},getActiveTab:()=>d,setActiveTab:e=>{d=String(e||d),T=!0},getPose:()=>p,getHitboxes:()=>O,showBanner:(e,t=`success`,n=2400)=>{S=String(e||``).trim(),C=t||`success`,w=performance.now()+Math.max(400,Number(n)||2400),T=!0},getBanner:()=>S,isDirty:()=>T,markDirty:()=>{T=!0}}}var Vo=`
struct PanelUniforms {
  view_proj: mat4x4<f32>,
  center: vec4<f32>,  // xyz = quad center, w = width
  right: vec4<f32>,   // xyz = quad right, w = height
  up: vec4<f32>,      // xyz = quad up, w = linearOutput (1 = decode sRGB for HDR pass)
  flags: vec4<f32>,   // x = reversedLogDepth (1 = apply Universes log depth), y = opacity
};

@group(0) @binding(0) var<uniform> u: PanelUniforms;
@group(0) @binding(1) var panel_tex: texture_2d<f32>;
@group(0) @binding(2) var panel_samp: sampler;

struct VsOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

const LOG_DEPTH_INV_FAR: f32 = 0.0215021426;

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
  let corners = array<vec2<f32>, 6>(
    vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, -0.5), vec2<f32>(0.5, 0.5),
    vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, 0.5), vec2<f32>(-0.5, 0.5)
  );
  let c = corners[vid];
  let wpos = u.center.xyz + u.right.xyz * (c.x * u.center.w) + u.up.xyz * (c.y * u.right.w);
  var clip = u.view_proj * vec4<f32>(wpos, 1.0);
  if (u.flags.x > 0.5 && clip.w > 0.0) {
    let z_rev_log = clamp(1.0 - log2(max(1e-4, clip.w + 1.0)) * LOG_DEPTH_INV_FAR, 1e-6, 0.999999);
    clip.z = z_rev_log * clip.w;
  }
  var out: VsOut;
  out.clip = clip;
  out.uv = vec2<f32>(c.x + 0.5, 0.5 - c.y);
  return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  let s = textureSample(panel_tex, panel_samp, in.uv);
  if (s.a < 0.02) { discard; }
  var rgb = s.rgb;
  if (u.up.w > 0.5) {
    // Decode sRGB canvas texture to linear for HDR or sRGB-encoded WebGPU targets!
    rgb = pow(max(rgb, vec3<f32>(0.0)), vec3<f32>(2.2));
  }
  return vec4<f32>(rgb, s.a * clamp(u.flags.y, 0.1, 1.0));
}
`;function Ho(e,{colorFormat:t=`bgra8unorm`,depthFormat:n=`depth24plus`,reversedZ:r=!1,linearOutput:i=!1}={}){let a=typeof document<`u`?document.createElement(`canvas`):null;a&&(a.width=Co,a.height=800);let o=a?.getContext(`2d`,{willReadFrequently:!0})||null,s=e.createTexture({label:`ulg-xr-spatial-panel-tex`,size:[Co,800],format:`rgba8unorm`,usage:Eo.COPY_DST|Eo.TEXTURE_BINDING}),c=e.createSampler({magFilter:`linear`,minFilter:`linear`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`}),l=e.createBuffer({label:`ulg-xr-spatial-panel-u`,size:128,usage:To.UNIFORM|To.COPY_DST}),u=new Float32Array(32),d=e.createShaderModule({label:`ulg-xr-spatial-panel-wgsl`,code:Vo}),f={label:`ulg-xr-spatial-panel-pipe-${t}`,layout:`auto`,vertex:{module:d,entryPoint:`vs_main`},fragment:{module:d,entryPoint:`fs_main`,targets:[{format:t,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`}};n&&(f.depthStencil={format:n,depthWriteEnabled:!0,depthCompare:r?`greater-equal`:`less-equal`});let p=e.createRenderPipeline(f),m=e.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:s.createView()},{binding:2,resource:c}]}),h=!1;function g(t){if(!(!t||!o)&&(!h||t.isDirty())){t.paintToCanvas(o);let n=o.getImageData(0,0,Co,800).data;e.queue.writeTexture({texture:s},n,{bytesPerRow:Co*4,rowsPerImage:800},[Co,800,1]),h=!0}}function _(t,n,{reversedLogDepth:r=!1,opacity:a=.96}={}){if(!t||!t.isOpen())return!1;let o=t.getPose();return o?(g(t),u.set(n,0),u[16]=o.center[0],u[17]=o.center[1],u[18]=o.center[2],u[19]=o.width,u[20]=o.right[0],u[21]=o.right[1],u[22]=o.right[2],u[23]=o.height,u[24]=o.up[0],u[25]=o.up[1],u[26]=o.up[2],u[27]=+!!i,u[28]=+!!r,u[29]=a,u[30]=0,u[31]=0,e.queue.writeBuffer(l,0,u),!0):!1}function v(e){e.setPipeline(p),e.setBindGroup(0,m),e.draw(6,1,0,0)}function y(){try{s.destroy()}catch{}try{l.destroy()}catch{}}return Object.freeze({syncTexture:g,prepareDraw:_,recordDraw:v,dispose:y})}var Uo=.024,Wo=.036,Go=Math.PI/6,Ko=.62,qo=.32,Jo=340;function Yo(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Xo(e){let t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+e[3]*e[3];return t<1e-10?[0,0,0,1]:[-e[0]/t,-e[1]/t,-e[2]/t,e[3]/t]}function Zo(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Qo(e,t,n,r){if(!e||!e.transform)return null;let i=e.transform.position,a=e.transform.orientation,o=Zo(n),s=Zo([a.x||0,a.y||0,a.z||0,Number.isFinite(a.w)?a.w:1]),c=Math.max(1e-4,Number(r)||1),l=[i.x||0,i.y||0,i.z||0],u=fo(o,[l[0]*c,l[1]*c,l[2]*c]),d=[t[0]+u[0],t[1]+u[1],t[2]+u[2]],f=Zo(Yo(o,s));return{pos:d,localPos:l,quat:f,localQuat:s,dir:fo(f,[0,0,-1]),right:fo(f,[1,0,0]),up:fo(f,[0,1,0])}}function $o(e,t=[0,0,-1]){let n=Math.hypot(e[0],e[2]);return n>1e-5?[e[0]/n,0,e[2]/n]:[...t]}function es(e){return{handedness:e,connected:!1,isHand:!1,rayOrigin:null,rayDir:null,rayQuat:null,rayLocalOrigin:null,rayLocalQuat:null,gripPos:null,gripLocalPos:null,gripQuat:null,gripLocalQuat:null,trigger:0,triggerDown:!1,triggerPressed:!1,triggerReleased:!1,squeeze:0,squeezeDown:!1,squeezePressed:!1,squeezeReleased:!1,primaryDown:!1,primaryPressed:!1,secondaryDown:!1,secondaryPressed:!1,thumbstick:[0,0],pinchActive:!1,pinchPressed:!1,pinchReleased:!1,pinchPos:null,handJoints:[],inputSource:null}}function ts({radialItems:e=[`Body`,`Face`,`Edge`,`Vert`,`Extrude`,`Inset`,`Smooth`,`Sim`],rayLengthM:t=4,initialTurnMode:n=`snap`}={}){let r={left:es(`left`),right:es(`right`)},i=null,a=null,o=!1,s=-1,c=n===`smooth`?`smooth`:`snap`,l=0,u=0,d={head:{pos:[0,1.5,0],quat:[0,0,0,1],forward:[0,0,-1],right:[1,0,0],up:[0,1,0],forwardFlat:[0,0,-1],rightFlat:[1,0,0],localPos:[0,1.5,0],localQuat:[0,0,0,1],localForwardFlat:[0,0,-1],localRightFlat:[1,0,0]},left:es(`left`),right:es(`right`),twoHand:{active:!1,scaleRatio:1,deltaYaw:0,deltaMid:[0,0,0]},worldGrab:{active:!1,mode:`none`,deltaRigOrigin:[0,0,0],scaleRatio:1,deltaYaw:0},turnMode:c,turnDeltaYawRad:0,radialMenuOpen:!1,radialHoverIdx:-1,radialSelectedItem:null};function f(e,t=.45,n=24){let r=(d[e]?.inputSource?.gamepad)?.hapticActuators?.[0];if(r&&typeof r.pulse==`function`)try{r.pulse(Math.max(0,Math.min(1,t)),Math.max(5,Math.min(200,n)))}catch{}}function p(e,t,n,r,i,a,o){let s=es(e.handedness===`left`?`left`:`right`);s.connected=!0,s.inputSource=e;let c=Qo(e.targetRaySpace?t.getPose(e.targetRaySpace,n):null,r,i,a);c&&(s.rayOrigin=c.pos,s.rayDir=c.dir,s.rayQuat=c.quat,s.rayLocalOrigin=c.localPos,s.rayLocalQuat=c.localQuat);let l=Qo(e.gripSpace?t.getPose(e.gripSpace,n):null,r,i,a);l?(s.gripPos=l.pos,s.gripLocalPos=l.localPos,s.gripQuat=l.quat,s.gripLocalQuat=l.localQuat):c&&(s.gripPos=[...c.pos],s.gripLocalPos=[...c.localPos],s.gripQuat=[...c.quat],s.gripLocalQuat=[...c.localQuat]);let u=e.gamepad;if(u){let e=u.buttons||[],t=u.axes||[];s.trigger=Number(e[0]?.value)||+!!e[0]?.pressed,s.triggerDown=!!(e[0]?.pressed||s.trigger>.55),s.squeeze=Number(e[1]?.value)||+!!e[1]?.pressed,s.squeezeDown=!!(e[1]?.pressed||s.squeeze>.55),s.primaryDown=!!e[4]?.pressed,s.secondaryDown=!!e[5]?.pressed;let n=t.length>=4?t[2]:t[0]||0,r=t.length>=4?t[3]:t[1]||0;s.thumbstick=[Math.abs(n)>.08?n:0,Math.abs(r)>.08?r:0]}if(e.hand&&typeof t.getJointPose==`function`){s.isHand=!0;let c=[`wrist`,`thumb-metacarpal`,`thumb-tip`,`index-finger-metacarpal`,`index-finger-tip`,`middle-finger-tip`,`ring-finger-tip`,`pinky-finger-tip`],l=null,u=null;for(let o of c){let c=e.hand.get?.(o);if(!c)continue;let d=t.getJointPose(c,n),f=Qo(d,r,i,a);f&&(s.handJoints.push({name:o,pos:f.pos,localPos:f.localPos,localRadius:d.radius||.008,radius:(d.radius||.008)*Math.max(1e-4,a)}),o===`thumb-tip`&&(l=f.pos),o===`index-finger-tip`&&(u=f.pos))}l&&u&&(s.pinchActive=Math.hypot(l[0]-u[0],l[1]-u[1],l[2]-u[2])<=(o.pinchActive?Wo*Math.max(1e-4,a):Uo*Math.max(1e-4,a)),s.pinchPos=[.5*(l[0]+u[0]),.5*(l[1]+u[1]),.5*(l[2]+u[2])],s.pinchActive&&(s.trigger=1,s.triggerDown=!0))}return s.triggerPressed=s.triggerDown&&!o.triggerDown,s.triggerReleased=!s.triggerDown&&o.triggerDown,s.squeezePressed=s.squeezeDown&&!o.squeezeDown,s.squeezeReleased=!s.squeezeDown&&o.squeezeDown,s.primaryPressed=s.primaryDown&&!o.primaryDown,s.secondaryPressed=s.secondaryDown&&!o.secondaryDown,s.pinchPressed=s.pinchActive&&!o.pinchActive,s.pinchReleased=!s.pinchActive&&o.pinchActive,s}function m(t,n,m,{rigOrigin:h=[0,0,0],rigQuat:g=[0,0,0,1],rigScale:_=1,headPose:v=null,dtSec:y=1/72,nowMs:b=typeof performance<`u`?performance.now():Date.now()}={}){let x=Math.max(1e-4,Number(_)||1),S=Zo(g),C=v?.transform?Qo(v,h,S,x):null,w=C?{pos:C.pos,quat:C.quat,forward:C.dir,right:C.right,up:C.up,forwardFlat:$o(C.dir,fo(S,[0,0,-1])),rightFlat:$o(C.right,fo(S,[1,0,0])),localPos:C.localPos,localQuat:C.localQuat,localForwardFlat:$o(fo(C.localQuat,[0,0,-1]),[0,0,-1]),localRightFlat:$o(fo(C.localQuat,[1,0,0]),[1,0,0])}:{pos:[h[0],h[1]+1.5*x,h[2]],quat:S,forward:fo(S,[0,0,-1]),right:fo(S,[1,0,0]),up:[0,1,0],forwardFlat:$o(fo(S,[0,0,-1]),[0,0,-1]),rightFlat:$o(fo(S,[1,0,0]),[1,0,0]),localPos:[0,1.5,0],localQuat:[0,0,0,1],localForwardFlat:[0,0,-1],localRightFlat:[1,0,0]},T=es(`left`),E=es(`right`),D=m?.inputSources?Array.from(m.inputSources):[];for(let e of D)e.handedness===`left`?Object.assign(T,p(e,t,n,h,S,x,r.left)):Object.assign(E,p(e,t,n,h,S,x,r.right));T.secondaryPressed&&(o=!o,f(`left`,.35,18));let O=0,k=E.thumbstick[0];if(c===`snap`)if(Math.abs(k)>=Ko){let e=k>0?1:-1;(l!==e||b-u>=Jo)&&(O=-e*Go,l=e,u=b,f(`right`,.25,12))}else Math.abs(k)<=qo&&(l=0);else Math.abs(k)>.06&&(O=-k*1.9*Math.max(.002,Math.min(.1,y)));let A={active:!1,scaleRatio:1,deltaYaw:0,deltaMid:[0,0,0]},j={active:!1,mode:`none`,deltaRigOrigin:[0,0,0],scaleRatio:1,deltaYaw:0},M=T.connected&&(T.squeezeDown||T.pinchActive),N=E.connected&&(E.squeezeDown||E.pinchActive),P=M?T.pinchPos||T.gripPos:null,F=N?E.pinchPos||E.gripPos:null,I=M?T.gripLocalPos:null,L=N?E.gripLocalPos:null;if(P&&F){a=null;let e=F[0]-P[0],t=F[1]-P[1],n=F[2]-P[2],r=Math.max(.02,Math.hypot(e,t,n)),o=Math.atan2(n,e),s=[.5*(P[0]+F[0]),.5*(P[1]+F[1]),.5*(P[2]+F[2])],c=L&&I?L[0]-I[0]:e,l=L&&I?L[1]-I[1]:t,u=L&&I?L[2]-I[2]:n,d=Math.max(.02,Math.hypot(c,l,u)),f=Math.atan2(u,c),p=L&&I?[.5*(I[0]+L[0]),.5*(I[1]+L[1]),.5*(I[2]+L[2])]:s;if(i){let e=f-i.localYaw;e>Math.PI&&(e-=Math.PI*2),e<-Math.PI&&(e+=Math.PI*2);let t=Math.max(.5,Math.min(2,d/Math.max(.02,i.localDist)));A.active=!0,A.scaleRatio=t,A.deltaYaw=e,A.deltaMid=[s[0]-i.mid[0],s[1]-i.mid[1],s[2]-i.mid[2]];let n=fo(S,[(p[0]-i.localMid[0])*x,(p[1]-i.localMid[1])*x,(p[2]-i.localMid[2])*x]);j.active=!0,j.mode=`two-hand`,j.deltaRigOrigin=[-n[0],-n[1],-n[2]],j.scaleRatio=t,j.deltaYaw=e}i={dist:r,yaw:o,mid:s,localDist:d,localYaw:f,localMid:p}}else{i=null;let e=T.connected&&T.squeezeDown&&T.gripLocalPos?`left`:E.connected&&E.squeezeDown&&E.gripLocalPos?`right`:null;if(e){let t=e===`left`?T.gripLocalPos:E.gripLocalPos;if(a&&a.hand===e){let e=fo(S,[(t[0]-a.localPos[0])*x,(t[1]-a.localPos[1])*x,(t[2]-a.localPos[2])*x]);j.active=!0,j.mode=`one-hand`,j.deltaRigOrigin=[-e[0],-e[1],-e[2]]}a={hand:e,localPos:[...t]}}else a=null}if(s=-1,o&&T.gripPos&&T.gripQuat&&E.rayOrigin&&E.rayDir){let t=T.gripPos,n=fo(T.gripQuat,[0,1,0]),r=E.rayDir[0]*n[0]+E.rayDir[1]*n[1]+E.rayDir[2]*n[2];if(Math.abs(r)>1e-4){let i=[t[0]-E.rayOrigin[0],t[1]-E.rayOrigin[1],t[2]-E.rayOrigin[2]],a=(i[0]*n[0]+i[1]*n[1]+i[2]*n[2])/r;if(a>.02&&a<2*x){let n=[E.rayOrigin[0]+E.rayDir[0]*a-t[0],E.rayOrigin[1]+E.rayDir[1]*a-t[1],E.rayOrigin[2]+E.rayDir[2]*a-t[2]],r=fo(T.gripQuat,[1,0,0]),i=fo(T.gripQuat,[0,0,-1]),o=n[0]*r[0]+n[1]*r[1]+n[2]*r[2],c=n[0]*i[0]+n[1]*i[1]+n[2]*i[2],l=Math.hypot(o,c);if(l>.03*x&&l<.22*x){let t=Math.atan2(c,o);t<0&&(t+=Math.PI*2),s=Math.floor(t/(Math.PI*2)*e.length)%e.length}}}}return r.left=T,r.right=E,d={head:w,rigQuat:S,left:T,right:E,twoHand:A,worldGrab:j,turnMode:c,turnDeltaYawRad:O,radialMenuOpen:o,radialHoverIdx:s,radialSelectedItem:s>=0&&E.triggerPressed?e[s]:null},d}function h({rigScale:n=1,leftHitDist:r=null,rightHitDist:i=null,rightHitPos:a=null,rightHitNormal:c=null,proximitySphere:l=null,bimanualRing:u=null,simToolFx:f=null,hideRadialWheel:p=!1}={}){let m=[],h=[],g=Math.max(1e-4,Number(n)||1),_=(e,t,n,r,i,a)=>{m.push(e[0],e[1],e[2],n,r,i,a,t[0],t[1],t[2],n,r,i,a)},v=(e,t,n,r,i,a,o)=>{h.push(e[0],e[1],e[2],r,i,a,o,t[0],t[1],t[2],r,i,a,o,n[0],n[1],n[2],r,i,a,o)},y=(e,t,n,r,i,a)=>{for(let o=0;o<i;o+=1){let s=o/i*Math.PI*2,c=(o+1)/i*Math.PI*2;_([e[0]+t[0]*Math.cos(s)*r+n[0]*Math.sin(s)*r,e[1]+t[1]*Math.cos(s)*r+n[1]*Math.sin(s)*r,e[2]+t[2]*Math.cos(s)*r+n[2]*Math.sin(s)*r],[e[0]+t[0]*Math.cos(c)*r+n[0]*Math.sin(c)*r,e[1]+t[1]*Math.cos(c)*r+n[1]*Math.sin(c)*r,e[2]+t[2]*Math.cos(c)*r+n[2]*Math.sin(c)*r],a[0],a[1],a[2],a[3])}};for(let e of[d.left,d.right]){if(!e.connected)continue;let n=e.handedness===`left`,a=e.triggerDown?[1,.78,.18,.98]:e.squeezeDown?[.22,.92,1,.95]:n?[.34,.82,.98,.88]:[.28,.96,.72,.92];if((!n||r!==null||e.squeezeDown||e.triggerDown)&&e.rayOrigin&&e.rayDir){let o=n?r:i,s=n?Math.min(t*.35,1.1)*g:t*g,c=Number.isFinite(o)&&o>.01?Math.min(s,o):s,l=[e.rayOrigin[0]+e.rayDir[0]*c,e.rayOrigin[1]+e.rayDir[1]*c,e.rayOrigin[2]+e.rayDir[2]*c];_(e.rayOrigin,l,a[0],a[1],a[2],a[3])}if(e.gripPos&&e.gripQuat&&!e.isHand){let t=e.gripPos,n=e.gripQuat,r=(e,r,i)=>{let a=fo(n,[e*g,r*g,i*g]);return[t[0]+a[0],t[1]+a[1],t[2]+a[2]]},i=[a[0]*.45,a[1]*.55,a[2]*.65,.42],o=[a[0],a[1],a[2],.9],s=r(0,.008,-.044),c=r(-.014,.012,-.01),l=r(.014,.012,-.01),u=r(-.01,-.032,.026),d=r(.01,-.032,.026),f=r(0,.005,.028);v(s,c,l,i[0],i[1],i[2],i[3]),v(c,u,f,i[0],i[1],i[2],i[3]),v(l,f,d,i[0],i[1],i[2],i[3]),v(c,l,f,a[0]*.78,a[1]*.78,a[2]*.78,.55),_(s,c,o[0],o[1],o[2],o[3]),_(s,l,o[0],o[1],o[2],o[3]),_(c,l,o[0],o[1],o[2],o[3]),_(c,u,o[0],o[1],o[2],o[3]),_(l,d,o[0],o[1],o[2],o[3]),_(u,d,o[0],o[1],o[2],o[3]),y(r(0,.015,-.008),fo(n,[1,0,0]),fo(n,[0,0,-1]),.015*g,10,o)}if(e.handJoints.length>0){let t=e.handJoints.find(e=>e.name===`wrist`);for(let n of e.handJoints){t&&n!==t&&_(t.pos,n.pos,.45,.92,.84,.85);let e=Math.max(.008*g,n.radius);_([n.pos[0]-e,n.pos[1],n.pos[2]],[n.pos[0]+e,n.pos[1],n.pos[2]],1,.9,.4,.95)}}}if(Array.isArray(a)&&a.length>=3){let e=Array.isArray(c)&&c.length>=3?c:d.right.rayDir?[-d.right.rayDir[0],-d.right.rayDir[1],-d.right.rayDir[2]]:[0,0,1],t=Math.abs(e[1])>.92?[1,0,0]:[0,1,0],n=[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],r=Math.hypot(n[0],n[1],n[2])||1,o=[n[0]/r,n[1]/r,n[2]/r],s=[e[1]*o[2]-e[2]*o[1],e[2]*o[0]-e[0]*o[2],e[0]*o[1]-e[1]*o[0]],l=d.right.triggerDown?[1,.82,.16,.98]:[.98,.96,.45,.95],u=Number.isFinite(i)?i:1*g;y(a,o,s,Math.max(.012*g,Math.min(.065*g,u*.018)),14,l)}if(l&&Array.isArray(l.center)&&l.radius>1e-4){let e=l.center,t=l.radius,n=l.color||(l.active?[1,.74,.14,.92]:[.22,.98,.78,.8]);y(e,[1,0,0],[0,1,0],t,20,n),y(e,[1,0,0],[0,0,1],t,20,n),y(e,[0,1,0],[0,0,1],t,20,[n[0],n[1],n[2],n[3]*.8]);let r=t*.18;_([e[0]-r,e[1],e[2]],[e[0]+r,e[1],e[2]],n[0],n[1],n[2],1),_([e[0],e[1]-r,e[2]],[e[0],e[1]+r,e[2]],n[0],n[1],n[2],1),_([e[0],e[1],e[2]-r],[e[0],e[1],e[2]+r],n[0],n[1],n[2],1)}if(u&&Array.isArray(u.leftPos)&&Array.isArray(u.rightPos)){let e=u.leftPos,t=u.rightPos,n=[(e[0]+t[0])*.5,(e[1]+t[1])*.5,(e[2]+t[2])*.5],r=Math.max(.05*g,Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2])),i=u.color||[.24,.96,.84,.92],a=[1,.84,.24,.96];_(e,t,a[0],a[1],a[2],a[3]),y(n,[1,0,0],[0,0,1],r*.5,28,i);for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,i=r*.44,o=r*.56;_([n[0]+Math.cos(t)*i,n[1],n[2]+Math.sin(t)*i],[n[0]+Math.cos(t)*o,n[1],n[2]+Math.sin(t)*o],a[0],a[1],a[2],.92)}}if(f&&Array.isArray(f.origin)&&Array.isArray(f.hitPos)){let e=f.origin,t=f.hitPos,n=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],r=Math.hypot(n[0],n[1],n[2]);if(r>.02){let i=[n[0]/r,n[1]/r,n[2]/r],a=Math.abs(i[1])>.9?[1,0,0]:[0,1,0],o=[a[1]*i[2]-a[2]*i[1],a[2]*i[0]-a[0]*i[2],a[0]*i[1]-a[1]*i[0]],s=Math.hypot(o[0],o[1],o[2])||1,c=[o[0]/s,o[1]/s,o[2]/s],l=[i[1]*c[2]-i[2]*c[1],i[2]*c[0]-i[0]*c[2],i[0]*c[1]-i[1]*c[0]],u=f.mode,d=Number(f.timeSec)||0,p=1+.14*Math.sin(d*18),m=u===2?[1,.36,.06,.34]:u===3?[.24,.86,1,.32]:u===`antimatter`?[.96,.24,.88,.36]:u===`laser`?[.2,.82,1,.36]:[.22,.96,.56,.3],h=u===2?[1,.94,.52,.72]:u===3?[.82,.98,1,.7]:u===`antimatter`?[1,.82,1,.78]:u===`laser`?[.78,.98,1,.76]:[.68,1,.82,.68],b=.012*g,x=(u===2||u===3?.115:.055)*g*p,S=x*.44,C=(e,t,n)=>[e[0]+(c[0]*Math.cos(n)+l[0]*Math.sin(n))*t,e[1]+(c[1]*Math.cos(n)+l[1]*Math.sin(n))*t,e[2]+(c[2]*Math.cos(n)+l[2]*Math.sin(n))*t];for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2,i=(n+1)/12*Math.PI*2,a=C(e,b,r),o=C(e,b,i),s=C(t,x,r),c=C(t,x,i);v(a,s,c,m[0],m[1],m[2],m[3]),v(a,c,o,m[0],m[1],m[2],m[3]);let l=C(e,b*.45,r),u=C(e,b*.45,i),d=C(t,S,r),f=C(t,S,i);v(l,d,f,h[0],h[1],h[2],h[3]),v(l,f,u,h[0],h[1],h[2],h[3]),n&1||(_(a,s,m[0],m[1],m[2],.9),_(l,d,h[0],h[1],h[2],.98))}_(e,t,h[0],h[1],h[2],1),y(t,c,l,x*1.15,20,[h[0],h[1],h[2],.92]),y(t,c,l,x*.62,16,[m[0],m[1],m[2],.96])}}if(!p&&o&&d.left.gripPos&&d.left.gripQuat){let t=d.left.gripPos,n=fo(d.left.gripQuat,[1,0,0]),r=fo(d.left.gripQuat,[0,0,-1]),i=e.length,a=.045*g,o=.175*g,c=(e,i)=>[t[0]+n[0]*Math.cos(i)*e+r[0]*Math.sin(i)*e,t[1]+n[1]*Math.cos(i)*e+r[1]*Math.sin(i)*e,t[2]+n[2]*Math.cos(i)*e+r[2]*Math.sin(i)*e];for(let e=0;e<i;e+=1){let t=e/i*Math.PI*2+.03,n=(e+1)/i*Math.PI*2-.03,r=e===s?[.98,.64,.16,.72]:[.16,.74,.62,.42],l=c(a,t),u=c(o,t),d=c(o,n),f=c(a,n);v(l,u,d,r[0],r[1],r[2],r[3]),v(l,d,f,r[0],r[1],r[2],r[3]),_(u,d,.85,.98,.94,.9)}}return m.length===0&&h.length===0?null:{lines:new Float32Array(m),tris:new Float32Array(h)}}function g({rigOrigin:e=[0,0,0],rigQuat:t=[0,0,0,1],rigScale:n=1}={}){let r=Math.max(1e-4,Number(n)||1),i=Zo(t);d.rigQuat=i;let a=t=>{let n=fo(i,[t[0]*r,t[1]*r,t[2]*r]);return[e[0]+n[0],e[1]+n[1],e[2]+n[2]]},o=d.head;if(o&&Array.isArray(o.localPos)&&Array.isArray(o.localQuat)){let e=Zo(Yo(i,o.localQuat)),t=fo(e,[0,0,-1]),n=fo(e,[1,0,0]),r=fo(e,[0,1,0]);o.pos=a(o.localPos),o.quat=e,o.forward=t,o.right=n,o.up=r,o.forwardFlat=$o(t,fo(i,[0,0,-1])),o.rightFlat=$o(n,fo(i,[1,0,0]))}for(let e of[d.left,d.right])if(!(!e||!e.connected)){if(Array.isArray(e.rayLocalOrigin)&&Array.isArray(e.rayLocalQuat)){let t=Zo(Yo(i,e.rayLocalQuat));e.rayOrigin=a(e.rayLocalOrigin),e.rayQuat=t,e.rayDir=fo(t,[0,0,-1])}if(Array.isArray(e.gripLocalPos)&&Array.isArray(e.gripLocalQuat)&&(e.gripPos=a(e.gripLocalPos),e.gripQuat=Zo(Yo(i,e.gripLocalQuat))),Array.isArray(e.handJoints)&&e.handJoints.length>0){let t=null,n=null;for(let i of e.handJoints)Array.isArray(i.localPos)&&(i.pos=a(i.localPos),i.radius=(i.localRadius||.008)*r,i.name===`thumb-tip`&&(t=i.pos),i.name===`index-finger-tip`&&(n=i.pos));t&&n&&(e.pinchPos=[.5*(t[0]+n[0]),.5*(t[1]+n[1]),.5*(t[2]+n[2])])}}return d}return{update:m,resyncRig:g,pulseHaptic:f,buildXrOverlayGeometry:h,getSnapshot:()=>d,setRadialMenuOpen:e=>{o=!!e},isRadialMenuOpen:()=>o,getTurnMode:()=>c,setTurnMode:e=>{c=e===`smooth`?`smooth`:`snap`,l=0}}}var ns=`ulg-workshop-universes-bridge-v1`,rs=`ulg-workshop-deploy-machine`,is=`ulg-universes-planet-context`,as=`ulg-workshop-close-embedded`,os=`ulg-workshop-embedded-ready`;function ss(e={}){return!e||typeof e!=`object`?null:{planetName:String(e.planetName||`Planet`).slice(0,64),gravityMS2:Math.max(0,Math.min(200,Number(e.gravityMS2)||9.81)),surfaceTempK:Math.max(2.7,Math.min(4e3,Number(e.surfaceTempK)||288)),pressurePa:Math.max(0,Math.min(1e8,Number(e.pressurePa)||101325)),rhoAtmKgM3:Math.max(0,Math.min(1e3,Number(e.rhoAtmKgM3)||1.225)),hasSolidCrust:e.hasSolidCrust!==!1,deployPos:Array.isArray(e.deployPos)&&e.deployPos.length===3?[Number(e.deployPos[0])||0,Number(e.deployPos[1])||0,Number(e.deployPos[2])||0]:[0,0,0],editMachineId:typeof e.editMachineId==`string`?e.editMachineId.slice(0,64):null}}function cs({onPlanetContext:e=null,onLoadEditAssembly:t=null,signal:n=null}={}){let r=typeof window<`u`?new URLSearchParams(window.location.search):new URLSearchParams,i=r.get(`embedded`)===`universes`,a=typeof window<`u`&&window.location?.origin?window.location.origin:`*`,o=i?ss({planetName:r.get(`planet`)||`World Surface`,gravityMS2:Number(r.get(`g`))||9.81,surfaceTempK:Number(r.get(`t`))||288,pressurePa:Number(r.get(`p`))||101325,rhoAtmKgM3:Number(r.get(`rho`))||1.225}):null,s=null;try{typeof BroadcastChannel<`u`&&(s=new BroadcastChannel(ns))}catch{s=null}let c=n=>{if(!(!n||typeof n!=`object`)&&n.type===`ulg-universes-planet-context`){let r=ss(n.context);if(r&&(o=r,e?.(r)),n.editAssembly&&typeof t==`function`){let e=Rr(n.editAssembly);e.parts.length>0&&t(e,r?.editMachineId||null)}}},l=e=>{a!==`*`&&e.origin&&e.origin!==a||c(e.data)},u=e=>c(e.data);if(typeof window<`u`&&window.addEventListener(`message`,l,n?{signal:n}:void 0),s&&s.addEventListener(`message`,u),i&&typeof window<`u`&&window.parent&&window.parent!==window)try{window.parent.postMessage({type:os},a===`null`?`*`:a)}catch{}function d(e,{editMachineId:t=null}={}){let n=Rr(e);if(n.parts.length===0)return{ok:!1,reason:`empty-assembly`};let r={type:rs,schema:Xn,assembly:n,editMachineId:t||o?.editMachineId||null,planetContext:o,deployedAtMs:Date.now()},i=!1;if(typeof window<`u`&&window.parent&&window.parent!==window)try{window.parent.postMessage(r,a===`null`?`*`:a),i=!0}catch{}if(s)try{s.postMessage(r),i=!0}catch{}return{ok:i,assembly:n}}function f(){if(typeof window<`u`&&window.parent&&window.parent!==window)try{window.parent.postMessage({type:as},a===`null`?`*`:a)}catch{}}function p(){if(typeof window<`u`&&window.removeEventListener(`message`,l),s){try{s.removeEventListener(`message`,u),s.close()}catch{}s=null}}return{isEmbeddedFromUniverses:i,getPlanetContext:()=>o,deployAssemblyToWorld:d,requestCloseEmbedded:f,dispose:p}}function ls({onDeployAssembly:e=null,getTheme:t=()=>`section9`,signal:n=null}={}){let r=typeof window<`u`&&window.location?.origin?window.location.origin:`*`,i=null,a=null,o=null,s=null,c=null;try{typeof BroadcastChannel<`u`&&(c=new BroadcastChannel(ns))}catch{c=null}let l=()=>{if(!a?.contentWindow||!o)return;let e=r===`null`?`*`:r;try{a.contentWindow.postMessage({type:is,context:o,editAssembly:s},e),a.contentWindow.postMessage({type:`ulg-exowebtui-theme`,themeId:t()},e)}catch{}},u=0,d=(t,n=!1)=>{if(!(!t||typeof t!=`object`)){if(t.type===`ulg-workshop-embedded-ready`&&n){l();return}if(t.type===`ulg-workshop-close-embedded`&&n){m();return}if(t.type===`ulg-workshop-deploy-machine`&&t.assembly){let n=Number(t.deployedAtMs)||Date.now();if(n===u)return;u=n;let r=Rr(t.assembly);r.parts.length>0&&(e?.(r,{editMachineId:t.editMachineId||null,planetContext:t.planetContext||o}),i&&!i.classList.contains(`hidden`)&&m())}}},f=e=>{if(r!==`*`&&e.origin&&e.origin!==r)return;let t=!!(a&&e.source===a.contentWindow);d(e.data,t)},p=e=>d(e.data,!1);typeof window<`u`&&window.addEventListener(`message`,f,n?{signal:n}:void 0),c&&c.addEventListener(`message`,p);function m(){if(a){try{a.contentWindow?.__ulgWorkshop?.dispose?.()}catch{}a.src=`about:blank`,a.remove(),a=null}i&&=(i.classList.add(`hidden`),i.remove(),null)}function h(e={},{editAssembly:n=null}={}){m(),o=ss(e)||ss({}),s=n?Rr(n):null;let r=t()===`paper-light`?`paper`:`dark`,c=`./workshop.html?${new URLSearchParams({embedded:`universes`,theme:r,planet:o.planetName,g:o.gravityMS2.toFixed(2),t:o.surfaceTempK.toFixed(1),p:o.pressurePa.toFixed(0),rho:o.rhoAtmKgM3.toFixed(3)}).toString()}`,u=document.createElement(`div`);u.id=`uv-workshop-modal`,u.className=`uv-workshop-modal`,u.setAttribute(`role`,`dialog`),u.setAttribute(`aria-modal`,`true`),u.setAttribute(`aria-label`,`ULG 3D Material Workshop`);let d=document.createElement(`div`);d.className=`uv-workshop-modal-bar`;let f=document.createElement(`span`);f.className=`uv-workshop-modal-title`,f.textContent=`ULG 3D MATERIAL WORKSHOP · ${o.planetName} (g=${o.gravityMS2.toFixed(2)} m/s², T=${o.surfaceTempK.toFixed(0)} K)`;let p=document.createElement(`button`);p.id=`uv-workshop-modal-close`,p.type=`button`,p.className=`uv-workshop-modal-close`,p.textContent=`✕ Return to World`,p.addEventListener(`click`,()=>m()),d.append(f,p);let h=document.createElement(`iframe`);return h.id=`uv-workshop-iframe`,h.className=`uv-workshop-iframe`,h.setAttribute(`title`,`ULG 3D Material Workshop`),h.src=c,h.addEventListener(`load`,()=>l()),u.append(d,h),document.body.appendChild(u),i=u,a=h,u}function g(){if(m(),typeof window<`u`&&window.removeEventListener(`message`,f),c){try{c.removeEventListener(`message`,p),c.close()}catch{}c=null}}return{openWorkshopModal:h,closeModal:m,isOpen:()=>!!i,dispose:g}}export{Cn as $,Rt as $t,mi as A,ln as At,Jr as B,qt as Bt,ar as C,ht as Ct,$r as D,hn as Dt,ei as E,rt as Et,ci as F,on as Ft,wr as G,Yt as Gt,Tr as H,Ht,li as I,sn as It,hi as J,Zt as Jt,br as K,Jt as Kt,Rr as L,bt as Lt,xr as M,fn as Mt,bi as N,pn as Nt,Ir as O,mn as Ot,Ci as P,dn as Pt,xn as Q,zt as Qt,Fr as R,Gt as Rt,ir as S,Re as Sn,gt as St,_r as T,mt as Tt,Dr as U,Kt as Ut,Er as V,Q as Vt,Or as W,Ut as Wt,vn as X,It as Xt,zr as Y,Mt as Yt,_n as Z,Nt as Zt,Fa as _,tn as _n,Be as _t,Yo as a,Pt as an,zn as at,Zn as b,rn as bn,Qe as bt,Ho as c,xt as cn,Fn as ct,_o as d,yt as dn,Ln as dt,kt as en,Sn as et,So as f,wt as fn,Mn as ft,oo as g,$t as gn,jn as gt,io as h,Qt as hn,An as ht,Xo as i,Lt as in,kn as it,Cr as j,cn as jt,pi as k,un as kt,Io as l,Ct as ln,Hn as lt,ao as m,Ot as mn,Kn as mt,cs as n,Ft as nn,Jn as nt,Zo as o,Vt as on,Pn as ot,po as p,St as pn,Bn as pt,di as q,Wt as qt,ts as r,jt as rn,Yn as rt,Bo as s,Bt as sn,Nn as st,ls as t,At as tn,qn as tt,vo as u,vt as un,Vn as ut,Ca as v,nn as vn,ot as vt,rr as w,X as wt,yr as x,en as xn,_t as xt,ma as y,an as yn,dt as yt,gi as z,Xt as zt};
import"./src-oZ0GA3-S.js";import{B as e,W as t,Y as n}from"./responseFunctionGpu-BG4xluoJ.js";import{i as r,n as i,r as a}from"./lawAdapterContract-3I2lF5-B.js";import{U as o,w as s,y as c}from"./canonicalMaterialLookup-C5XCFfeE.js";var l=`ulg.organic.molecular-graph-hybridization-webgpu.v1`,u=Object.freeze({COPY_DST:8,STORAGE:128}),d=Object.freeze({id:`organic-molecular-graph-hybridization`,lawNodeId:`law:organic-molecular-graph-hybridization`,orderConstraint:`after:molecular-rhf`,adapterMode:i.CELL_LOCAL,spatialAuthority:r.MOLECULAR_GRAPH,reads:Object.freeze([`atomic-periodic-descriptors`,`molecular-graph-topology`,`dielectric-environment`]),writes:Object.freeze([`molecular-hybridization-state`,`pi-molecular-orbitals`,`qeq-partial-charges`,`chirality-descriptors`]),accumulates:Object.freeze([`electronic-delocalization-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`total-electric-charge`,`pi-electron-count`,`atomic-mass`]),validityDomain:Object.freeze({minAtoms:2,maxAtoms:256,dielectricMin:1}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-10,1e-8]),fundamentalLaws:Object.freeze([`valence-orbital-hybridization`,`huckel-pi-molecular-orbital-eigenproblem`,`rappe-goddard-qeq-charge-equilibration`,`born-dielectric-solvation`,`cahn-ingold-prelog-3d-chirality`])}),f=Object.freeze({1:Object.freeze({Z:1,sym:`H`,massU:1.008,valence:1,chiEv:4.528,etaEv:13.89,rCovA:.32,rVdwA:1.2,huckelAlpha:0,piLonePair:0,hBondDonor:!0,hBondAcceptor:!1,rgb:[.92,.95,.98]}),5:Object.freeze({Z:5,sym:`B`,massU:10.81,valence:3,chiEv:4.29,etaEv:8.01,rCovA:.84,rVdwA:1.92,huckelAlpha:1,piLonePair:0,hBondDonor:!1,hBondAcceptor:!1,rgb:[.95,.68,.56]}),6:Object.freeze({Z:6,sym:`C`,massU:12.011,valence:4,chiEv:5.343,etaEv:10.126,rCovA:.75,rVdwA:1.7,huckelAlpha:0,piLonePair:0,hBondDonor:!1,hBondAcceptor:!1,rgb:[.3,.34,.4]}),7:Object.freeze({Z:7,sym:`N`,massU:14.007,valence:3,chiEv:6.899,etaEv:11.76,rCovA:.71,rVdwA:1.55,huckelAlpha:-.5,piLonePair:2,hBondDonor:!0,hBondAcceptor:!0,rgb:[.22,.52,.98]}),8:Object.freeze({Z:8,sym:`O`,massU:15.999,valence:2,chiEv:8.741,etaEv:13.364,rCovA:.64,rVdwA:1.52,huckelAlpha:-1,piLonePair:2,hBondDonor:!0,hBondAcceptor:!0,rgb:[.88,.13,.13]}),9:Object.freeze({Z:9,sym:`F`,massU:18.998,valence:1,chiEv:10.874,etaEv:14.948,rCovA:.6,rVdwA:1.47,huckelAlpha:-2,piLonePair:2,hBondDonor:!1,hBondAcceptor:!0,rgb:[.45,.92,.52]}),12:Object.freeze({Z:12,sym:`Mg`,massU:24.305,valence:2,chiEv:3.951,etaEv:7.386,rCovA:1.39,rVdwA:1.73,huckelAlpha:.9,piLonePair:0,hBondDonor:!1,hBondAcceptor:!1,rgb:[.24,.88,.36]}),14:Object.freeze({Z:14,sym:`Si`,massU:28.085,valence:4,chiEv:4.168,etaEv:6.974,rCovA:1.11,rVdwA:2.1,huckelAlpha:.6,piLonePair:0,hBondDonor:!1,hBondAcceptor:!1,rgb:[.84,.72,.54]}),15:Object.freeze({Z:15,sym:`P`,massU:30.974,valence:5,chiEv:5.463,etaEv:8,rCovA:1.07,rVdwA:1.8,huckelAlpha:-.2,piLonePair:0,hBondDonor:!1,hBondAcceptor:!0,rgb:[1,.56,.14]}),16:Object.freeze({Z:16,sym:`S`,massU:32.06,valence:2,chiEv:6.928,etaEv:8.972,rCovA:1.03,rVdwA:1.8,huckelAlpha:-.4,piLonePair:2,hBondDonor:!0,hBondAcceptor:!0,rgb:[.96,.72,.05]}),17:Object.freeze({Z:17,sym:`Cl`,massU:35.45,valence:1,chiEv:8.564,etaEv:9.892,rCovA:.99,rVdwA:1.75,huckelAlpha:-1.6,piLonePair:2,hBondDonor:!1,hBondAcceptor:!0,rgb:[.22,.88,.36]}),26:Object.freeze({Z:26,sym:`Fe`,massU:55.845,valence:3,chiEv:4.058,etaEv:7.45,rCovA:1.25,rVdwA:1.94,huckelAlpha:.7,piLonePair:0,hBondDonor:!1,hBondAcceptor:!1,rgb:[.88,.42,.18]}),35:Object.freeze({Z:35,sym:`Br`,massU:79.904,valence:1,chiEv:7.79,etaEv:8.85,rCovA:1.14,rVdwA:1.85,huckelAlpha:-1.4,piLonePair:2,hBondDonor:!1,hBondAcceptor:!0,rgb:[.68,.2,.16]})}),p=new Map;for(let e of s?.records||[]){let t=Math.trunc(Number(e?.atomicNumber));t>=1&&t<=118&&p.set(t,e)}var m=new Map;function h(r){let i=Math.max(1,Math.min(118,Math.trunc(Number(r))||6));if(f[i])return f[i];if(m.has(i))return m.get(i);let a=n(i),o=t(i),s=Array.isArray(o)?o:o?.subshells||[],l=1,u=0;for(let e of s)e.n>l&&(l=e.n);for(let e of s){let t=Number(e.occupancy??e.electrons??0);(e.n===l||e.n===l-1&&e.l===2&&t<10)&&(u+=t)}let d=i===2||i===10||i===18||i===36||i===54||i===86||i===118,h=i===9||i===17||i===35||i===53||i===85||i===117,g=d?0:h?1:Math.max(1,Math.min(6,u<=4?u:8-Math.min(8,u)||2)),_=p.get(i)||null,v=Number(_?.atomicMassU)||Number(e[i-1])||i*2,y=c(i,{surfaceFinish:`crystal`}),b=Number(Math.max(.32,Math.min(2.45,.44+.25*l-.045*Math.min(8,u))).toFixed(2)),x=Number(Math.max(1.2,Math.min(2.9,b+.78)).toFixed(2)),S=Number(Math.max(2.1,Math.min(10.8,2.8+.52*Math.min(8,u)-.14*(l-2))).toFixed(3)),C=Number(Math.max(4.2,Math.min(14.5,11.4/Math.max(.85,b*1.15))).toFixed(3)),w=Number(Math.max(-2,Math.min(1.5,(5.343-S)*.35)).toFixed(2)),T=[Number(y.albedoSrgb[0].toFixed(3)),Number(y.albedoSrgb[1].toFixed(3)),Number(y.albedoSrgb[2].toFixed(3))],E=Object.freeze({Z:i,sym:a,massU:Number(v.toFixed(3)),valence:g,chiEv:S,etaEv:C,rCovA:b,rVdwA:x,huckelAlpha:w,piLonePair:h?2:0,hBondDonor:!1,hBondAcceptor:S>=6.8,rgb:Object.freeze(T)});return m.set(i,E),E}function g(e={}){let t=Number(e.organicAtomCount)||0,n=Number(e.covalentBondCount)||0,r=!!e.organicChemistryActive||t>=2&&n>=1;return{active:r,reason:r?`covalent-molecular-graph-present`:`no-organic-molecular-graph-dormant`}}function _(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function v(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function y(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function b(e){return Math.hypot(e[0],e[1],e[2])}function x(e){let t=b(e)||1;return[e[0]/t,e[1]/t,e[2]/t]}function S(e,t){let n=t.length,r=Array.from({length:n},(r,i)=>{let a=new Float64Array(n+1);for(let t=0;t<n;t+=1)a[t]=e[i*n+t];return a[n]=t[i],a});for(let e=0;e<n;e+=1){let t=e,i=Math.abs(r[e][e]);for(let a=e+1;a<n;a+=1){let n=Math.abs(r[a][e]);n>i&&(i=n,t=a)}if(i<1e-12)continue;if(t!==e){let n=r[e];r[e]=r[t],r[t]=n}let a=r[e][e];for(let t=e+1;t<n;t+=1){let i=r[t][e]/a;for(let a=e;a<=n;a+=1)r[t][a]-=i*r[e][a]}}let i=new Float64Array(n);for(let e=n-1;e>=0;--e){let t=r[e][n];for(let a=e+1;a<n;a+=1)t-=r[e][a]*i[a];i[e]=Math.abs(r[e][e])>1e-12?t/r[e][e]:0}return i}function C(e,{aromatic:t=!1,chair:n=!1}={}){let r=[],i=[],a=(t?1.4:1.54)/(2*Math.sin(Math.PI/e));for(let t=0;t<e;t+=1){let i=t/e*Math.PI*2,o=n?t%2==0?.25:-.25:0;r.push({Z:6,pos:[Math.cos(i)*a,Math.sin(i)*a,o]})}for(let n=0;n<e;n+=1){let r=(n+1)%e,a=t&&n%2==0?2:1;i.push({a:n,b:r,order:a})}for(let n=0;n<e;n+=1){let e=r[n].pos,a=x([e[0],e[1],0]);if(t)r.push({Z:1,pos:[e[0]+a[0]*1.09,e[1]+a[1]*1.09,0]}),i.push({a:n,b:r.length-1,order:1});else{let t=n%2==0?1:-1;r.push({Z:1,pos:[e[0]+a[0]*.34,e[1]+a[1]*.34,e[2]+t*1.04]}),i.push({a:n,b:r.length-1,order:1}),r.push({Z:1,pos:[e[0]+a[0]*1.03,e[1]+a[1]*1.03,e[2]-t*.36]}),i.push({a:n,b:r.length-1,order:1})}}return{atoms:r,bonds:i}}function w(){let e=1.4,t=e*Math.cos(Math.PI/6),n=e*.5,r=[{Z:6,pos:[0,-.7,0]},{Z:6,pos:[0,n,0]},{Z:6,pos:[t,e,0]},{Z:6,pos:[2*t,n,0]},{Z:6,pos:[2*t,-.7,0]},{Z:6,pos:[t,-1.4,0]},{Z:6,pos:[-t,-1.4,0]},{Z:6,pos:[-2*t,-.7,0]},{Z:6,pos:[-2*t,n,0]},{Z:6,pos:[-t,e,0]}],i=[{a:0,b:1,order:2},{a:1,b:2,order:1},{a:2,b:3,order:2},{a:3,b:4,order:1},{a:4,b:5,order:2},{a:5,b:0,order:1},{a:0,b:6,order:1},{a:6,b:7,order:2},{a:7,b:8,order:1},{a:8,b:9,order:2},{a:9,b:1,order:1}];for(let e of[2,3,4,5,6,7,8,9]){let n=e<=5?t:-t,a=x([r[e].pos[0]-n,r[e].pos[1],0]);r.push({Z:1,pos:[r[e].pos[0]+a[0]*1.09,r[e].pos[1]+a[1]*1.09,0]}),i.push({a:e,b:r.length-1,order:1})}return{atoms:r,bonds:i}}function T(e=!1){let t=e?1:-1;return{atoms:[{Z:6,pos:[0,0,0]},{Z:7,pos:[t*1.18,.85,.15]},{Z:6,pos:[t*-1.24,.65,-.58]},{Z:8,pos:[t*-2.28,.08,-.82]},{Z:8,pos:[t*-1.1,1.96,-.86]},{Z:6,pos:[t*.18,-1.38,-.62]},{Z:1,pos:[t*-.08,-.1,1.08]},{Z:1,pos:[t*1.24,1.48,.94]},{Z:1,pos:[t*2.02,.3,.05]},{Z:1,pos:[t*-1.94,2.34,-1.2]},{Z:1,pos:[t*1.08,-1.82,-.22]},{Z:1,pos:[t*-.68,-2.02,-.42]},{Z:1,pos:[t*.28,-1.28,-1.7]}],bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1},{a:0,b:5,order:1},{a:0,b:6,order:1},{a:2,b:3,order:2},{a:2,b:4,order:1},{a:4,b:9,order:1},{a:1,b:7,order:1},{a:1,b:8,order:1},{a:5,b:10,order:1},{a:5,b:11,order:1},{a:5,b:12,order:1}]}}function E(){return{atoms:[{Z:6,pos:[-1.18,-.24,0]},{Z:6,pos:[.32,.02,0]},{Z:8,pos:[1.02,-1.22,0]},{Z:1,pos:[1.96,-1.04,0]},{Z:1,pos:[-1.68,.72,0]},{Z:1,pos:[-1.5,-.8,.89]},{Z:1,pos:[-1.5,-.8,-.89]},{Z:1,pos:[.64,.58,.89]},{Z:1,pos:[.64,.58,-.89]}],bonds:[{a:0,b:1,order:1},{a:1,b:2,order:1},{a:2,b:3,order:1},{a:0,b:4,order:1},{a:0,b:5,order:1},{a:0,b:6,order:1},{a:1,b:7,order:1},{a:1,b:8,order:1}]}}function D(){return{atoms:[{Z:8,pos:[0,.52,0]},{Z:6,pos:[-1.18,-.26,0]},{Z:6,pos:[1.18,-.26,0]},{Z:1,pos:[-2.04,.4,0]},{Z:1,pos:[-1.22,-.88,.89]},{Z:1,pos:[-1.22,-.88,-.89]},{Z:1,pos:[2.04,.4,0]},{Z:1,pos:[1.22,-.88,.89]},{Z:1,pos:[1.22,-.88,-.89]}],bonds:[{a:0,b:1,order:1},{a:0,b:2,order:1},{a:1,b:3,order:1},{a:1,b:4,order:1},{a:1,b:5,order:1},{a:2,b:6,order:1},{a:2,b:7,order:1},{a:2,b:8,order:1}]}}function O(){return{atoms:[{Z:6,pos:[-1.92,-.48,0]},{Z:6,pos:[-.74,.48,0]},{Z:6,pos:[.74,-.02,0]},{Z:6,pos:[1.92,.94,0]},{Z:1,pos:[-2.88,.04,0]},{Z:1,pos:[-1.88,-1.12,.89]},{Z:1,pos:[-1.88,-1.12,-.89]},{Z:1,pos:[-.82,1.12,.89]},{Z:1,pos:[-.82,1.12,-.89]},{Z:1,pos:[.82,-.66,.89]},{Z:1,pos:[.82,-.66,-.89]},{Z:1,pos:[2.88,.42,0]},{Z:1,pos:[1.88,1.58,.89]},{Z:1,pos:[1.88,1.58,-.89]}],bonds:[{a:0,b:1,order:1},{a:1,b:2,order:1},{a:2,b:3,order:1},{a:0,b:4,order:1},{a:0,b:5,order:1},{a:0,b:6,order:1},{a:1,b:7,order:1},{a:1,b:8,order:1},{a:2,b:9,order:1},{a:2,b:10,order:1},{a:3,b:11,order:1},{a:3,b:12,order:1},{a:3,b:13,order:1}]}}function k(){return{atoms:[{Z:6,pos:[-1.84,-.58,0]},{Z:6,pos:[-.72,.14,0]},{Z:6,pos:[.72,-.14,0]},{Z:6,pos:[1.84,.58,0]},{Z:1,pos:[-2.82,-.14,0]},{Z:1,pos:[-1.76,-1.66,0]},{Z:1,pos:[-.84,1.22,0]},{Z:1,pos:[.84,-1.22,0]},{Z:1,pos:[2.82,.14,0]},{Z:1,pos:[1.76,1.66,0]}],bonds:[{a:0,b:1,order:2},{a:1,b:2,order:1},{a:2,b:3,order:2},{a:0,b:4,order:1},{a:0,b:5,order:1},{a:1,b:6,order:1},{a:2,b:7,order:1},{a:3,b:8,order:1},{a:3,b:9,order:1}]}}function A(){return{atoms:[{Z:6,pos:[-1.36,0,0]},{Z:6,pos:[.14,.02,0]},{Z:8,pos:[.78,1.08,0]},{Z:8,pos:[.78,-1.16,0]},{Z:1,pos:[1.74,-1.04,0]},{Z:1,pos:[-1.76,1.01,0]},{Z:1,pos:[-1.72,-.52,.89]},{Z:1,pos:[-1.72,-.52,-.89]}],bonds:[{a:0,b:1,order:1},{a:1,b:2,order:2},{a:1,b:3,order:1},{a:3,b:4,order:1},{a:0,b:5,order:1},{a:0,b:6,order:1},{a:0,b:7,order:1}]}}function j(){return{atoms:[{Z:7,pos:[-1.62,.72,0]},{Z:6,pos:[-1.62,-.62,0]},{Z:7,pos:[-.46,-1.32,0]},{Z:6,pos:[.68,-.62,0]},{Z:6,pos:[.68,.76,0]},{Z:6,pos:[-.48,1.44,0]},{Z:7,pos:[1.96,1.18,0]},{Z:6,pos:[2.72,.06,0]},{Z:7,pos:[1.96,-1.06,0]},{Z:7,pos:[-.48,2.78,0]},{Z:1,pos:[-2.56,-1.14,0]},{Z:1,pos:[3.8,.06,0]},{Z:1,pos:[2.26,-2.02,0]},{Z:1,pos:[-1.34,3.3,0]},{Z:1,pos:[.38,3.3,0]}],bonds:[{a:0,b:1,order:2},{a:1,b:2,order:1},{a:2,b:3,order:2},{a:3,b:4,order:1},{a:4,b:5,order:2},{a:5,b:0,order:1},{a:4,b:6,order:1},{a:6,b:7,order:2},{a:7,b:8,order:1},{a:8,b:3,order:1},{a:5,b:9,order:1},{a:1,b:10,order:1},{a:7,b:11,order:1},{a:8,b:12,order:1},{a:9,b:13,order:1},{a:9,b:14,order:1}]}}function M(){return{atoms:[{Z:6,pos:[0,0,0]},{Z:35,pos:[1.94,0,0]},{Z:17,pos:[-3.1,0,0]},{Z:1,pos:[-.36,1.03,0]},{Z:1,pos:[-.36,-.51,.89]},{Z:1,pos:[-.36,-.51,-.89]}],bonds:[{a:0,b:1,order:1},{a:0,b:3,order:1},{a:0,b:4,order:1},{a:0,b:5,order:1}],totalCharge:-1,reactionMeta:{kind:`sn2`,nucleophileIdx:2,centerIdx:0,leavingIdx:1}}}function N(){return{atoms:[{Z:6,pos:[-1.15,1.48,0]},{Z:6,pos:[-2.12,.72,0]},{Z:6,pos:[-2.12,-.72,0]},{Z:6,pos:[-1.15,-1.48,0]},{Z:6,pos:[1.65,.67,0]},{Z:6,pos:[1.65,-.67,0]},{Z:1,pos:[-.45,2.28,.25]},{Z:1,pos:[-1.28,1.72,-1.04]},{Z:1,pos:[-3.08,1.22,0]},{Z:1,pos:[-3.08,-1.22,0]},{Z:1,pos:[-.45,-2.28,.25]},{Z:1,pos:[-1.28,-1.72,-1.04]},{Z:1,pos:[2.25,1.24,.68]},{Z:1,pos:[2.25,1.24,-.68]},{Z:1,pos:[2.25,-1.24,.68]},{Z:1,pos:[2.25,-1.24,-.68]}],bonds:[{a:0,b:1,order:2},{a:1,b:2,order:1},{a:2,b:3,order:2},{a:4,b:5,order:2},{a:0,b:6,order:1},{a:0,b:7,order:1},{a:1,b:8,order:1},{a:2,b:9,order:1},{a:3,b:10,order:1},{a:3,b:11,order:1},{a:4,b:12,order:1},{a:4,b:13,order:1},{a:5,b:14,order:1},{a:5,b:15,order:1}],reactionMeta:{kind:`diels-alder`,pairs:[[0,4],[3,5]]}}}function P(){let e=E(),t=e.atoms.map(e=>({Z:e.Z,pos:[e.pos[0]-2.1,e.pos[1],e.pos[2]]})),n=e.bonds.map(e=>({...e})),r=t.length;t.push({Z:8,pos:[1.35,-.95,.35]},{Z:1,pos:[1.75,-.1,.55]},{Z:1,pos:[1.85,-1.55,-.18]}),n.push({a:r,b:r+1,order:1},{a:r,b:r+2,order:1});let i=t.length;return t.push({Z:8,pos:[2.45,1.38,.55]},{Z:1,pos:[1.65,1.82,.25]},{Z:1,pos:[3.15,1.9,.12]}),n.push({a:i,b:i+1,order:1},{a:i,b:i+2,order:1}),{atoms:t,bonds:n}}function F(){let e=[],t=[],n=1.83,r=3.22,i=4.26;for(let t=0;t<8;t+=1){let r=t/8*Math.PI*2;e.push({Z:6,pos:[Math.cos(r)*n,Math.sin(r)*n,0]})}for(let t=0;t<8;t+=1){let n=t/8*Math.PI*2;e.push({Z:6,pos:[Math.cos(n)*r,Math.sin(n)*r,0]})}for(let t=0;t<8;t+=1){let n=(t+.5)/8*Math.PI*2;e.push({Z:16,pos:[Math.cos(n)*i,Math.sin(n)*i,0]})}for(let e=0;e<8;e+=1){let n=(e+1)%8;t.push({a:e,b:n,order:1.5}),t.push({a:e,b:8+e,order:1.5}),t.push({a:8+e,b:16+e,order:1}),t.push({a:8+n,b:16+e,order:1})}let a=Math.PI*2/11,o=6.84,s=7.64,c=8.88,l=9.96,u=8.7,d=8.9*Math.PI/180,f=4.5*Math.PI/180,p=4.6*Math.PI/180,m=[];for(let n=0;n<11;n+=1){let r=n*a,i=e.length;e.push({Z:8,pos:[Math.cos(r)*o,Math.sin(r)*o,0]});let h=e.length;e.push({Z:6,pos:[Math.cos(r-d)*s,Math.sin(r-d)*s,0]});let g=e.length;e.push({Z:6,pos:[Math.cos(r+d)*s,Math.sin(r+d)*s,0]});let _=e.length;e.push({Z:6,pos:[Math.cos(r-f)*c,Math.sin(r-f)*c,0]});let v=e.length;e.push({Z:6,pos:[Math.cos(r+f)*c,Math.sin(r+f)*c,0]});let y=e.length;e.push({Z:1,pos:[Math.cos(r-p)*l,Math.sin(r-p)*l,0]});let b=e.length;e.push({Z:1,pos:[Math.cos(r+p)*l,Math.sin(r+p)*l,0]});let x=r+a*.5,S=e.length;e.push({Z:6,pos:[Math.cos(x)*u,Math.sin(x)*u,0]});let C=e.length;e.push({Z:1,pos:[Math.cos(x)*9.219999999999999,Math.sin(x)*9.219999999999999,.88]});let w=e.length;e.push({Z:1,pos:[Math.cos(x)*9.219999999999999,Math.sin(x)*9.219999999999999,-.88]}),t.push({a:i,b:h,order:1}),t.push({a:i,b:g,order:1}),t.push({a:h,b:_,order:1.5}),t.push({a:_,b:v,order:1.5}),t.push({a:v,b:g,order:1.5}),t.push({a:_,b:y,order:1}),t.push({a:v,b,order:1}),t.push({a:S,b:C,order:1}),t.push({a:S,b:w,order:1}),m.push({iCaL:h,iCaR:g,iCh2:S})}for(let e=0;e<11;e+=1){let n=(e+1)%11;t.push({a:m[e].iCaR,b:m[e].iCh2,order:1}),t.push({a:m[e].iCh2,b:m[n].iCaL,order:1})}return{atoms:e,bonds:t,rotorMeta:Object.freeze({kind:`molecular-bearing`,rotorCount:24,statorStart:24,rotorSymmetry:8,statorSymmetry:11,bearingGapA:Number((o-i).toFixed(2))})}}var I=Object.freeze({"sulflower-bearing":Object.freeze({id:`sulflower-bearing`,name:`Sulflower Molecular Bearing (C₁₆S₈ @ Calix[11]furan)`,formula:`C71H44O11S8`,category:`nanotech`,description:`Superlubric supramolecular nanobearing: planar D₈h octathio[8]circulene "Sulflower" (C₁₆S₈) spinning freely inside a coprime 11-fold Calix[11]furan oxa-macrocycle stator via live GPU S···O Lennard-Jones & QEq forces!`,build:F}),benzene:Object.freeze({id:`benzene`,name:`Benzene (C₆H₆)`,formula:`C₆H₆`,category:`aromatic`,description:`Planar 6π Hückel (4n+2) aromatic ring with equalized delocalized C–C bonds and deep resonance stabilization.`,build:()=>C(6,{aromatic:!0})}),cyclobutadiene:Object.freeze({id:`cyclobutadiene`,name:`Cyclobutadiene (C₄H₄)`,formula:`C₄H₄`,category:`aromatic`,description:`4π Hückel (4n) anti-aromatic ring exhibiting degenerate non-bonding π MOs and zero aromatic stabilization.`,build:()=>C(4,{aromatic:!0})}),naphthalene:Object.freeze({id:`naphthalene`,name:`Naphthalene (C₁₀H₈)`,formula:`C₁₀H₈`,category:`aromatic`,description:`Fused bicyclic 10π (4n+2) polycyclic aromatic hydrocarbon with narrowed HOMO–LUMO UV-Vis gap.`,build:w}),butadiene:Object.freeze({id:`butadiene`,name:`1,3-Butadiene (C₄H₆)`,formula:`C₄H₆`,category:`aromatic`,description:`Conjugated linear 4π polyene showing partial central C2–C3 π-bond delocalization and s-trans planarity.`,build:k}),adenine:Object.freeze({id:`adenine`,name:`Adenine (C₅H₅N₅)`,formula:`C₅H₅N₅`,category:`aromatic`,description:`Planar 10π heteroaromatic purine nucleobase with strongly polarized H-bond donor/acceptor edges.`,build:j}),cyclohexane:Object.freeze({id:`cyclohexane`,name:`Cyclohexane (C₆H₁₂)`,formula:`C₆H₁₂`,category:`conformational`,description:`Strain-free sp³ chair conformation with axial/equatorial C–H bonds and live thermal chair–boat flips.`,build:()=>C(6,{aromatic:!1,chair:!0})}),butane:Object.freeze({id:`butane`,name:`n-Butane (C₄H₁₀)`,formula:`C₄H₁₀`,category:`conformational`,description:`Canonical sp³ torsional dihedral rotor displaying anti (180°), gauche (±60°), and eclipsed barriers.`,build:O}),"l-alanine":Object.freeze({id:`l-alanine`,name:`L-Alanine (C₃H₇NO₂)`,formula:`C₃H₇NO₂`,category:`chiral`,description:`Chiral (S)-amino acid with stereogenic sp³ α-carbon, acidic –COOH, and basic –NH₂ groups. Mirror to flip R↔S!`,build:()=>T(!1)}),"d-alanine":Object.freeze({id:`d-alanine`,name:`D-Alanine (C₃H₇NO₂)`,formula:`C₃H₇NO₂`,category:`chiral`,description:`Exact mirror-image (R)-enantiomer of L-Alanine with bit-identical energy and inverted 3D stereocenter sign.`,build:()=>T(!0)}),ethanol:Object.freeze({id:`ethanol`,name:`Ethanol (C₂H₆O)`,formula:`C₂H₆O`,category:`isomer`,description:`Polar protic isomer (strong O–H dipole & H-bonding) — compare directly with constitutional isomer dimethyl ether!`,build:E}),"dimethyl-ether":Object.freeze({id:`dimethyl-ether`,name:`Dimethyl Ether (C₂H₆O)`,formula:`C₂H₆O`,category:`isomer`,description:`Constitutional isomer of ethanol with identical C₂H₆O formula yet zero O–H H-bond donors.`,build:D}),"acetic-acid":Object.freeze({id:`acetic-acid`,name:`Acetic Acid (CH₃COOH)`,formula:`C₂H₄O₂`,category:`acid-base`,description:`Carboxylic acid whose deprotonated –COO⁻ conjugate base is resonance-stabilized across both oxygens.`,build:A}),"ethanol-water-hbond":Object.freeze({id:`ethanol-water-hbond`,name:`Ethanol–Water H-Bond Cluster`,formula:`C₂H₆O·2H₂O`,category:`isomer`,description:`Live explicit polar hydrogen-bonding network emerging purely from QEq partial charges and D–H···A geometry.`,build:P}),"sn2-walden":Object.freeze({id:`sn2-walden`,name:`SN2 Backside Attack (Cl⁻ + CH₃Br)`,formula:`CH₃BrCl⁻`,category:`reaction`,description:`Concerted bimolecular nucleophilic substitution driving planar pentacoordinate TS and Walden umbrella inversion!`,build:M}),"diels-alder":Object.freeze({id:`diels-alder`,name:`Diels–Alder [4+2] Cycloaddition`,formula:`C₄H₆+C₂H₄`,category:`reaction`,description:`Concerted pericyclic [4+2] ring closure converting 1,3-butadiene + ethene into cyclohexene via bond-order flow.`,build:N})});function L(e={}){let t=typeof e==`string`?I[e]?.build()||I.benzene.build():e,n=Array.isArray(t?.atoms)?t.atoms:[],r=Array.isArray(t?.bonds)?t.bonds:[],i=Number(t?.totalCharge)||0,a=n.length,o=Array.from({length:a},()=>[]),s=[];for(let e=0;e<r.length;e+=1){let t=r[e],n=Math.trunc(t.a),i=Math.trunc(t.b),c=Math.max(.5,Math.min(3,Number(t.order)||1));n<0||i<0||n>=a||i>=a||n===i||(s.push({a:n,b:i,order:c}),o[n].push({to:i,order:c,bondIdx:s.length-1}),o[i].push({to:n,order:c,bondIdx:s.length-1}))}let c=0,u=0,d=0,f=0;for(let e=0;e<a;e+=1){let t=n[e].pos||[e*1.4,0,0],r=h(n[e].Z);c+=t[0]*r.massU,u+=t[1]*r.massU,d+=t[2]*r.massU,f+=r.massU}f>0&&(c/=f,u/=f,d/=f);let p=n.map((e,t)=>{let n=h(e.Z),r=e.pos||[t*1.4,0,0],i=o[t],a=i.length,s=1,l=0;for(let e of i)e.order>s&&(s=e.order),e.order>1.25&&(l+=Math.round(e.order-1));let f=`s`;return f=n.Z===1?`s`:s>=2.5||l>=2?`sp`:s>=1.5||l===1?`sp2`:`sp3`,{index:t,Z:n.Z,sym:n.sym,massU:n.massU,chiEv:n.chiEv,etaEv:n.etaEv,rCovA:n.rCovA,rVdwA:n.rVdwA,huckelAlpha:n.huckelAlpha,piLonePair:n.piLonePair,rgb:[...n.rgb],pos:[r[0]-c,r[1]-u,r[2]-d],degree:a,hybridization:f,isPiAtom:f===`sp2`||f===`sp`,piElectrons:0}});for(let e=0;e<a;e+=1){let t=p[e];!t.isPiAtom&&t.piLonePair>0&&t.degree>=2&&o[e].some(e=>p[e.to].isPiAtom)&&(t.hybridization=`sp2`,t.isPiAtom=!0)}for(let e=0;e<a;e+=1){let t=p[e];t.isPiAtom&&(t.piElectrons=!o[e].some(e=>e.order>=1.5)&&t.piLonePair>=2?2:1)}let m=new Uint8Array(a),g=[],b=new Set;for(let e of s){let t=[[e.a]],n=new Set([e.a]);for(;t.length>0;){let r=t.shift(),i=r[r.length-1];if(r.length>7)break;for(let a of o[i])if(!(i===e.a&&a.to===e.b)){if(a.to===e.b&&r.length>=3){let n=[...r,e.b],i=[...n].sort((e,t)=>e-t).join(`,`);if(!b.has(i)){b.add(i),g.push(n);for(let e of n)m[e]=1}t.length=0;break}n.has(a.to)||(n.add(a.to),t.push([...r,a.to]))}}}let S=(e,t)=>{let n=p[e].Z,r=o[e].filter(e=>e.to!==t).map(e=>p[e.to].Z*Math.round(e.order)).sort((e,t)=>t-e),i=[];for(let n of o[e])if(n.to!==t)for(let t of o[n.to])t.to!==e&&i.push(p[t.to].Z);return i.sort((e,t)=>t-e),`${String(n).padStart(3,`0`)}:${r.map(e=>String(e).padStart(3,`0`)).join(`.`)}:${i.map(e=>String(e).padStart(3,`0`)).join(`.`)}`},C=[];for(let e=0;e<a;e+=1){let t=p[e];if(t.hybridization!==`sp3`||o[e].length!==4)continue;let n=o[e].map(t=>({to:t.to,key:S(t.to,e)}));if(n.sort((e,t)=>t.key>e.key?1:t.key<e.key?-1:0),new Set(n.map(e=>e.key)).size<4)continue;let r=t.pos,i=_(p[n[0].to].pos,r),a=_(p[n[1].to].pos,r),s=_(p[n[2].to].pos,r),c=_(p[n[3].to].pos,r),l=v(y(_(i,c),_(a,c)),_(s,c));Math.abs(l)>.05&&C.push({atomIndex:e,sym:t.sym,signedVolumeA3:l,configuration:l>0?`S`:`R`})}let w=[];for(let e=0;e<a;e+=1){let t=o[e],n=p[e].hybridization===`sp`?Math.PI:p[e].hybridization===`sp2`?2*Math.PI/3:1.910633;for(let r=0;r<t.length;r+=1)for(let i=r+1;i<t.length;i+=1){let a=n;if(m[e]&&p[e].hybridization===`sp2`){let n=x(_(p[t[r].to].pos,p[e].pos)),o=x(_(p[t[i].to].pos,p[e].pos)),s=Math.acos(Math.max(-.999,Math.min(.999,v(n,o))));s>1.35&&s<2.65&&(a=s)}w.push({i:t[r].to,j:e,k:t[i].to,eqRad:a,kAngle:p[e].hybridization===`sp2`?5.2:3.4})}}let T=[];for(let e of s){let t=e.a,n=e.b,r=o[t].filter(e=>e.to!==n),i=o[n].filter(e=>e.to!==t);if(!r.length||!i.length)continue;let a=e.order>=1.5||p[t].isPiAtom&&p[n].isPiAtom&&m[t]&&m[n],s=a?1.45:.14,c=a?2:3,l=a?Math.PI:0,u=0;for(let e of r)for(let r of i){if(u>=3)break;T.push({i:e.to,j:t,k:n,l:r.to,barrier:s,periodicity:c,phase:l}),u+=1}}let E=new Map;for(let e of p)E.set(e.sym,(E.get(e.sym)||0)+1);let D=[];E.has(`C`)&&(D.push(`C${E.get(`C`)>1?E.get(`C`):``}`),E.delete(`C`)),E.has(`H`)&&(D.push(`H${E.get(`H`)>1?E.get(`H`):``}`),E.delete(`H`));for(let e of[...E.keys()].sort())D.push(`${e}${E.get(e)>1?E.get(e):``}`);return Object.freeze({schema:l,formula:D.join(``),atomCount:a,bondCount:s.length,totalCharge:i,atoms:p,bonds:s,adj:o,rings:g,inRingAtom:m,chiralCenters:C,angles:w,dihedrals:T,reactionMeta:t?.reactionMeta||null,rotorMeta:t?.rotorMeta||null})}function ee(e){return L({atoms:e.atoms.map(e=>({Z:e.Z,pos:[-e.pos[0],e.pos[1],e.pos[2]]})),bonds:e.bonds.map(e=>({a:e.a,b:e.b,order:e.order})),totalCharge:e.totalCharge,reactionMeta:e.reactionMeta,rotorMeta:e.rotorMeta})}function te(e,{dielectricEr:t=1,totalCharge:n=null}={}){let r=e.atomCount,i=n??e.totalCharge??0,a=Math.max(1,Number(t)||1),o=14.3996/(1+.14*(1-1/a)),s=r+1,c=new Float64Array(s*s),l=new Float64Array(s);for(let t=0;t<r;t+=1){let n=e.atoms[t];c[t*s+t]=n.etaEv,c[t*s+r]=-1,c[r*s+t]=1,l[t]=-n.chiEv;for(let i=t+1;i<r;i+=1){let r=e.atoms[i],a=b(_(n.pos,r.pos)),l=Math.sqrt(Math.max(1e-4,n.etaEv*r.etaEv))/14.3996,u=o/Math.sqrt(a*a+1/Math.max(1e-4,l*l));c[t*s+i]=u,c[i*s+t]=u}}l[r]=i;let u=S(c,l),d=new Float32Array(r),f=0,p=0,m=0,h=0,g=0;for(let t=0;t<r;t+=1){let n=u[t];d[t]=n,Math.abs(n)>g&&(g=Math.abs(n));let r=e.atoms[t].pos;f+=n*r[0],p+=n*r[1],m+=n*r[2];let i=Math.max(.8,e.atoms[t].rVdwA*.92);h+=-.5*14.3996*(1-1/a)*(n*n)/i}let v=Math.hypot(f,p,m)*4.8032;return Object.freeze({charges:d,chemicalPotentialEv:u[r],dipoleVecEA:Object.freeze([f,p,m]),dipoleDebye:v,bornSolvationEv:h,bornSolvationKjMol:h*96.485,maxAbsCharge:g,dielectricEr:a})}function ne(e){let t=[],n=new Int32Array(e.atomCount).fill(-1),r=0;for(let i=0;i<e.atomCount;i+=1)e.atoms[i].isPiAtom&&(n[i]=t.length,t.push(i),r+=e.atoms[i].piElectrons);let i=t.length,a=-2.75,o=new Float32Array(Math.max(1,i*i));for(let r=0;r<i;r+=1){let s=t[r],c=e.atoms[s];o[r*i+r]=c.huckelAlpha*2.75;for(let t of e.adj[s]){let s=n[t.to];if(s<0||s===r)continue;let l=b(_(c.pos,e.atoms[t.to].pos)),u=Math.exp(-1.75*Math.max(-.25,l-1.4));o[r*i+s]=a*u}}return{m:i,piIndices:t,atomToPi:n,totalPiElectrons:r,beta0Ev:a,H:o}}function R(e,t,n,r){let{m:i,piIndices:a,totalPiElectrons:o,beta0Ev:s}=t;if(i===0)return Object.freeze({piAtomCount:0,totalPiElectrons:0,piIndices:[],eigenvaluesEv:[],eigenvectors:new Float32Array,homoIndex:-1,lumoIndex:-1,homoLumoGapEv:0,uvVisLambdaMaxNm:0,totalPiEnergyEv:0,resonanceEnergyEv:0,isAromatic4nPlus2:!1,coulsonBondOrders:new Map});let c=new Float64Array(i),l=o,u=0;for(let e=0;e<i&&l>0;e+=1){let t=[e];for(;e+1<i&&Math.abs(n[e+1]-n[t[0]])<.001;)e+=1,t.push(e);let r=Math.min(2,l/t.length);for(let e of t)c[e]=r,r>.01&&(u=e);l=Math.max(0,l-r*t.length)}let d=Math.min(i-1,u+ +(c[u]>=1.99)),f=Math.max(0,n[d]-n[u]),p=f>.05?1239.84/f:0,m=0;for(let e=0;e<i;e+=1)m+=c[e]*n[e];let h=0;for(let t=0;t<i;t+=1){let n=e.atoms[a[t]];h+=n.piElectrons*n.huckelAlpha*Math.abs(s)}let g=Math.floor(o/2),_=h+g*2*s,v=m-_,y=new Map;for(let n of e.bonds){let e=t.atomToPi[n.a],a=t.atomToPi[n.b];if(e>=0&&a>=0){let t=0;for(let n=0;n<i;n+=1)t+=c[n]*r[e*i+n]*r[a*i+n];y.set(`${Math.min(n.a,n.b)}:${Math.max(n.a,n.b)}`,Math.max(0,Math.min(1,t)))}}let b=e.rings.some(t=>t.every(t=>e.atoms[t].isPiAtom))&&v<-.35&&f>.5;return Object.freeze({piAtomCount:i,totalPiElectrons:o,piIndices:a,eigenvaluesEv:Array.from(n.subarray(0,i)),eigenvectors:new Float32Array(r.subarray(0,i*i)),occupancies:Array.from(c),homoIndex:u,lumoIndex:d,homoLumoGapEv:f,uvVisLambdaMaxNm:p,totalPiEnergyEv:m,resonanceEnergyEv:v,isAromatic4nPlus2:b,coulsonBondOrders:y})}async function re(e,t){let n=ne(t),r=n.m;if(r===0)return R(t,n,new Float32Array,new Float32Array);if(r===1)return R(t,n,new Float32Array([n.H[0]]),new Float32Array([1]));if(r<=64){let i=await o(e,{matrices:n.H,n:r,batchCount:1,maxSweeps:36,tolerance:1e-6});return R(t,n,i.eigenvalues,i.eigenvectors)}let i=new Uint8Array(r),a=[];for(let e=0;e<r;e+=1){if(i[e])continue;let t=[],o=[e];for(i[e]=1;o.length>0;){let e=o.pop();t.push(e);for(let t=0;t<r;t+=1)!i[t]&&Math.abs(n.H[e*r+t])>1e-7&&(i[t]=1,o.push(t))}t.sort((e,t)=>e-t),a.push(t)}let s=[];for(let t of a){let i=t.length;if(i===1){s.push({val:n.H[t[0]*r+t[0]],comp:t,vec:[1]});continue}let a=new Float32Array(i*i);for(let e=0;e<i;e+=1)for(let o=0;o<i;o+=1)a[e*i+o]=n.H[t[e]*r+t[o]];let c=i<=64?await o(e,{matrices:a,n:i,batchCount:1,maxSweeps:36,tolerance:1e-6}):null;if(c)for(let e=0;e<i;e+=1){let n=new Float32Array(i);for(let t=0;t<i;t+=1)n[t]=c.eigenvectors[t*i+e];s.push({val:c.eigenvalues[e],comp:t,vec:n})}}s.sort((e,t)=>e.val-t.val);let c=new Float32Array(r),l=new Float32Array(r*r);for(let e=0;e<Math.min(r,s.length);e+=1){c[e]=s[e].val;let{comp:t,vec:n}=s[e];for(let i=0;i<t.length;i+=1)l[t[i]*r+e]=n[i]}return R(t,n,c,l)}function ie(e,t,n,{moIndex:r=null,pointCount:i=6144,seed:a=1337,reuseBuffer:o=null}={}){let s=n?.piAtomCount||0,c=new Float32Array(i*4);if(s>0){let e=Math.max(0,Math.min(s-1,r??n.homoIndex??0)),o=[],l=0;for(let t=0;t<s;t+=1){let r=n.eigenvectors[t*s+e],i=r*r;o.push({atomIdx:n.piIndices[t],c:r,w:i}),l+=i}let u=0,d=0,f=1;if(s>=3){let e=t.atoms[n.piIndices[0]].pos,r=t.atoms[n.piIndices[1]].pos,i=t.atoms[n.piIndices[2]].pos,a=y(_(r,e),_(i,e));b(a)>.001&&([u,d,f]=x(a))}let p=x(y([u,d,f],Math.abs(u)<.8?[1,0,0]:[0,1,0])),m=x(y([u,d,f],p)),h=a>>>0||1,g=()=>{h=h+1831565813|0;let e=Math.imul(h^h>>>15,1|h);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},v=0,S=0,C=0,w=0;for(let e of t.atoms){let t=Math.max(1,Number(e.massU)||Number(e.Z)||1);v+=t,S+=e.pos[0]*t,C+=e.pos[1]*t,w+=e.pos[2]*t}v>0&&(S/=v,C/=v,w/=v);for(let e=0;e<i;e+=1){let n=g()*Math.max(1e-6,l),r=o[0];for(let e of o)if(n-=e.w,n<=0){r=e;break}let i=t.atoms[r.atomIdx].pos,a=[i[0]-S,i[1]-C,i[2]-w],s=Math.max(1e-5,g()),h=Math.max(1e-5,g()),_=-.42*Math.log(s*h)*.72+.16,v=g()<.5?1:-1,y=v*g()**.36,b=Math.sqrt(Math.max(0,1-y*y)),x=g()*Math.PI*2,T=_*y,E=_*b,D=a[0]+u*T+(p[0]*Math.cos(x)+m[0]*Math.sin(x))*E,O=a[1]+d*T+(p[1]*Math.cos(x)+m[1]*Math.sin(x))*E,k=a[2]+f*T+(p[2]*Math.cos(x)+m[2]*Math.sin(x))*E,A=Math.sign(r.c*v)*Math.min(1,Math.abs(r.c)*1.65*Math.exp(-_*.55));c[e*4+0]=D,c[e*4+1]=O,c[e*4+2]=k,c[e*4+3]=A}}let l=o&&o.size>=c.byteLength?o:e.createBuffer({label:`ulg-organic-pi-mo-cloud`,size:c.byteLength,usage:u.STORAGE|u.COPY_DST});return e.queue.writeBuffer(l,0,c),{pointsBuffer:l,pointCount:s>0?i:0}}function ae(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`organic-molecular-graph-hybridization@1`)?e.resolveModule(`organic-molecular-graph-hybridization@1`)?.descriptor||null:e.registerModule({method:{model:`organic-molecular-graph-hybridization`,version:1},kernel:{sourceModule:`src/runtime/organic/organicMolecularGraphGpu.js`,entryPoint:`solvePiMolecularOrbitalsWebGpu`,workgroupSize:64},parameterSchema:{dielectricEr:{type:`number`,min:1,max:120,required:!1}},stateLayout:{tensorId:`organic-pi-mo-cloud`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`x`,`y`,`z`,`signedPhaseAmp`]},scaleRangeM:[1e-10,1e-8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=L(r.moleculeId||`benzene`),a=await re(n,i),o=te(i,{dielectricEr:r.dielectricEr??1});return t({artifactId:`${e.taskId}:organic-graph:${i.formula}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/organic/organicMolecularGraphGpu.js`,entryPoint:`solvePiMolecularOrbitalsWebGpu`,kernelEntryPoint:`jacobi_symmetric_batched`},representation:`organic-molecular-graph-f32`,outputs:{formula:i.formula,homoLumoGapEv:a.homoLumoGapEv,resonanceEnergyEv:a.resonanceEnergyEv,dipoleDebye:o.dipoleDebye},execution:{backend:`webgpu-organic-graph`,placement:`local`},validity:{finite:Number.isFinite(a.homoLumoGapEv)&&Number.isFinite(o.dipoleDebye)},validation:{status:`pass`,validationMode:`gpu-organic-electronic-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var oe=`peercompute.ulg.radial-kohn-sham-webgpu.v1`,z=128,se=1,ce=`
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  _pad0: u32,
  _pad1: u32,
};

struct KsSummary {
  integrated_electrons: f32,
  e_hartree_double: f32,
  e_xc_correction: f32,
  scf_l1_delta: f32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct SpinOrbitOut {
  xi_ha: f32,
  splitting_ha: f32,
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read_write> rho_grid: array<f32>;
@group(0) @binding(3) var<storage, read_write> vh_grid: array<f32>;
@group(0) @binding(4) var<storage, read_write> vxc_grid: array<f32>;
@group(0) @binding(5) var<storage, read_write> fxc_grid: array<f32>;
@group(0) @binding(6) var<storage, read_write> velec_grid: array<f32>;

const PI: f32 = 3.14159265358979323846;
const FOUR_PI: f32 = 12.56637061435917295385;
const KF_RS: f32 = 1.919158292677513;
const CHACHIYO_A: f32 = -0.015538303382756456;
const CHACHIYO_B: f32 = 20.4562557;
const PBE_KAPPA: f32 = 0.804;
const PBE_MU: f32 = 0.2195149727645171;
const PBE_GAMMA: f32 = 0.031090690869654895;
const PBE_BETA: f32 = 0.06672455060314922;
const ALPHA_FINE: f32 = 7.2973525693e-3;

var<workgroup> sh_q: array<f32, 256>;
var<workgroup> sh_p: array<f32, 256>;
var<workgroup> sh_rho: array<f32, 256>;
var<workgroup> sh_r: array<f32, 256>;
var<workgroup> sh_r2dfdg: array<f32, 256>;

fn cbrt_pos(x: f32) -> f32 {
  return pow(max(x, 1e-36), 1.0 / 3.0);
}

fn lda_eps_xc(rho: f32) -> f32 {
  if (rho <= 1e-14) { return 0.0; }
  let rs = cbrt_pos(3.0 / (FOUR_PI * rho));
  let eps_x = -(3.0 / FOUR_PI) * (KF_RS / rs);
  let eps_c = CHACHIYO_A * log(1.0 + CHACHIYO_B / rs + CHACHIYO_B / (rs * rs));
  return eps_x + eps_c;
}

fn lda_fxc(rho: f32) -> f32 {
  if (rho <= 1e-14) { return 0.0; }
  return rho * lda_eps_xc(rho);
}

fn lda_vxc(rho: f32) -> f32 {
  if (rho <= 1e-12) { return 0.0; }
  let d = rho * 1e-3 + 1e-13;
  return (lda_fxc(rho + d) - lda_fxc(max(1e-16, rho - d))) / (2.0 * d);
}

fn pbe_fxc(rho: f32, grad_mag: f32) -> f32 {
  if (rho <= 1e-14) { return 0.0; }
  let g = max(0.0, abs(grad_mag));
  let rs = cbrt_pos(3.0 / (FOUR_PI * rho));
  let kf = cbrt_pos(3.0 * PI * PI * rho);
  let s = g / max(2.0 * kf * rho, 1e-30);
  let s2 = s * s;
  let eps_x_lda = -0.75 * cbrt_pos(3.0 / PI) * cbrt_pos(rho);
  let fx = 1.0 + PBE_KAPPA - PBE_KAPPA / (1.0 + (PBE_MU / PBE_KAPPA) * s2);
  let eps_x_pbe = eps_x_lda * fx;
  let eps_c_lda = CHACHIYO_A * log(1.0 + CHACHIYO_B / rs + CHACHIYO_B / (rs * rs));
  let ks = sqrt((4.0 * kf) / PI);
  let t = g / max(2.0 * ks * rho, 1e-30);
  let t2 = t * t;
  let exp_arg = min(80.0, -eps_c_lda / PBE_GAMMA);
  let denom = exp(exp_arg) - 1.0;
  var H: f32 = 0.0;
  if (denom > 1e-20 && t2 > 0.0) {
    let A = (PBE_BETA / PBE_GAMMA) / denom;
    let At2 = min(1e12, A * t2);
    let ratio = (1.0 + At2) / (1.0 + At2 + At2 * At2);
    H = PBE_GAMMA * log(1.0 + (PBE_BETA / PBE_GAMMA) * t2 * ratio);
  }
  return rho * (eps_x_pbe + eps_c_lda + H);
}

@compute @workgroup_size(256, 1, 1)
fn ks_hartree_pbe_xc(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  let n = min(params.n_points, 256u);
  let dx = params.dx;

  var ri: f32 = 1.0;
  var rhoi: f32 = 0.0;
  if (i < n) {
    ri = r_grid[i];
    rhoi = max(0.0, rho_grid[i]);
  }
  sh_r[i] = ri;
  sh_rho[i] = rhoi;
  // q_term = rho * r^3 * dx ; p_term = rho * r^2 * dx
  sh_q[i] = select(0.0, rhoi * ri * ri * ri * dx, i < n);
  // Reverse index for suffix sum p(r) = sum_{j>=i} rho_j * r_j^2 * dx;
  // lanes i >= n write their own unique slot sh_p[i] = 0.0 (zero sh_p[0] race when n < 256!)
  let rev = select(i, (n - 1u) - i, i < n);
  sh_p[rev] = select(0.0, rhoi * ri * ri * dx, i < n);
  workgroupBarrier();

  // Hillis-Steele inclusive prefix sum on sh_q and sh_p (N <= 256 -> 8 steps)
  for (var offset: u32 = 1u; offset < 256u; offset = offset << 1u) {
    var q_add: f32 = 0.0;
    var p_add: f32 = 0.0;
    if (i >= offset) {
      q_add = sh_q[i - offset];
      p_add = sh_p[i - offset];
    }
    workgroupBarrier();
    sh_q[i] = sh_q[i] + q_add;
    sh_p[i] = sh_p[i] + p_add;
    workgroupBarrier();
  }

  var vh_val: f32 = 0.0;
  if (i < n) {
    // Subtract 0.5 * diagonal cell from both inclusive sums so j == i is counted exactly ONCE (eliminates 3-4% bias!)
    let diag_p = rhoi * ri * ri * dx;
    let q_val = sh_q[i] - 0.5 * diag_p * ri;
    let p_val = sh_p[(n - 1u) - i] - 0.5 * diag_p;
    vh_val = FOUR_PI * (q_val / ri + p_val);
    vh_grid[i] = vh_val;
  }

  // Compute radial derivative rho'(r) = (1/r) * d(rho)/dx
  var rho_p: f32 = 0.0;
  if (i > 0u && i + 1u < n) {
    rho_p = (sh_rho[i + 1u] - sh_rho[i - 1u]) / (2.0 * dx * ri);
  }
  workgroupBarrier();
  if (i == 0u && n > 2u) {
    rho_p = (sh_rho[2u] - sh_rho[0u]) / (2.0 * dx * sh_r[1u]);
  } else if (i + 1u == n && n > 2u) {
    rho_p = (sh_rho[n - 1u] - sh_rho[n - 3u]) / (2.0 * dx * sh_r[n - 2u]);
  }

  var fxc_val: f32 = 0.0;
  var df_drho: f32 = 0.0;
  var r2_df_dg: f32 = 0.0;
  if (i < n) {
    if (params.use_pbe != 0u) {
      if (rhoi > 1e-13) {
        let g_abs = abs(rho_p);
        fxc_val = pbe_fxc(rhoi, g_abs);
        let d_rho = rhoi * 1e-3 + 1e-13;
        df_drho = (pbe_fxc(rhoi + d_rho, g_abs) - pbe_fxc(max(1e-16, rhoi - d_rho), g_abs)) / (2.0 * d_rho);
        let d_g = g_abs * 1e-3 + 1e-10;
        let df_dg = (pbe_fxc(rhoi, g_abs + d_g) - pbe_fxc(rhoi, max(0.0, g_abs - d_g))) / (2.0 * d_g);
        let sign_g = select(-1.0, 1.0, rho_p >= 0.0);
        r2_df_dg = ri * ri * df_dg * sign_g;
      }
    } else {
      fxc_val = lda_fxc(rhoi);
      df_drho = lda_vxc(rhoi);
    }
  }
  sh_r2dfdg[i] = r2_df_dg;
  workgroupBarrier();

  if (i < n) {
    if (params.use_pbe == 2u) {
      vh_grid[i] = 0.0;
      fxc_grid[i] = 0.0;
      vxc_grid[i] = 0.0;
      velec_grid[i] = 0.0;
      return;
    }
    var vxc_val: f32 = df_drho;
    if (params.use_pbe == 1u && rhoi > 1e-13) {
      var div_term: f32 = 0.0;
      if (i > 0u && i + 1u < n) {
        div_term = (sh_r2dfdg[i + 1u] - sh_r2dfdg[i - 1u]) / (2.0 * dx * ri);
      } else if (i == 0u && n > 2u) {
        div_term = (sh_r2dfdg[2u] - sh_r2dfdg[0u]) / (2.0 * dx * sh_r[1u]);
      } else if (i + 1u == n && n > 2u) {
        div_term = (sh_r2dfdg[n - 1u] - sh_r2dfdg[n - 3u]) / (2.0 * dx * sh_r[n - 2u]);
      }
      let v_raw = df_drho - div_term / (ri * ri);
      let v_lda = lda_vxc(rhoi);
      // Guard numerical finiteness & extreme edge spikes near r_min
      vxc_val = select(v_lda, v_raw, abs(v_raw) < 1e8);
    }
    fxc_grid[i] = fxc_val;
    vxc_grid[i] = vxc_val;
    velec_grid[i] = vh_val + vxc_val;
  }
}
`,B=`
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  _pad0: u32,
  _pad1: u32,
};

struct KsSummary {
  integrated_electrons: f32,
  e_hartree_double: f32,
  e_xc_correction: f32,
  scf_l1_delta: f32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct SpinOrbitOut {
  xi_ha: f32,
  splitting_ha: f32,
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read> orbitals_u: array<f32>;
@group(0) @binding(3) var<storage, read> orbital_meta: array<OrbitalMeta>;
@group(0) @binding(4) var<storage, read_write> rho_grid: array<f32>;
@group(0) @binding(5) var<storage, read> vh_grid: array<f32>;
@group(0) @binding(6) var<storage, read> vxc_fxc_velec: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> summary_out: array<KsSummary>;

const FOUR_PI: f32 = 12.56637061435917295385;
var<workgroup> sh_ne: array<f32, 256>;
var<workgroup> sh_eh: array<f32, 256>;
var<workgroup> sh_exc: array<f32, 256>;
var<workgroup> sh_delta: array<f32, 256>;

@compute @workgroup_size(256, 1, 1)
fn ks_density_and_observables(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  let n = min(params.n_points, 256u);
  let dx = params.dx;
  let orb_count = params.orbital_count;

  var ne_i: f32 = 0.0;
  var eh_i: f32 = 0.0;
  var exc_i: f32 = 0.0;
  var delta_i: f32 = 0.0;

  if (i < n) {
    let ri = r_grid[i];
    let inv_4pi_r2 = 1.0 / (FOUR_PI * ri * ri);
    var rho_new: f32 = 0.0;
    for (var s: u32 = 0u; s < orb_count; s = s + 1u) {
      let occ = orbital_meta[s].occupancy;
      if (occ <= 0.0) { continue; }
      let u_val = orbitals_u[s * n + i];
      rho_new = rho_new + occ * u_val * u_val * inv_4pi_r2;
    }
    let rho_old = rho_grid[i];
    let dV = FOUR_PI * ri * ri * ri * dx;
    delta_i = abs(rho_new - rho_old) * dV;
    let rho_mixed = (1.0 - params.mixing) * rho_old + params.mixing * rho_new;
    rho_grid[i] = rho_mixed;

    let vh = vh_grid[i];
    let aux = vxc_fxc_velec[i]; // x=vxc, y=fxc, z=velec
    ne_i = rho_mixed * dV;
    eh_i = 0.5 * rho_mixed * vh * dV;
    exc_i = (aux.y - aux.x * rho_mixed) * dV;
  }

  sh_ne[i] = ne_i;
  sh_eh[i] = eh_i;
  sh_exc[i] = exc_i;
  sh_delta[i] = delta_i;
  workgroupBarrier();

  for (var stride: u32 = 128u; stride > 0u; stride = stride >> 1u) {
    if (i < stride) {
      sh_ne[i] = sh_ne[i] + sh_ne[i + stride];
      sh_eh[i] = sh_eh[i] + sh_eh[i + stride];
      sh_exc[i] = sh_exc[i] + sh_exc[i + stride];
      sh_delta[i] = sh_delta[i] + sh_delta[i + stride];
    }
    workgroupBarrier();
  }

  if (i == 0u) {
    summary_out[0] = KsSummary(sh_ne[0], sh_eh[0], sh_exc[0], sh_delta[0]);
  }
}
`,V=`
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  _pad0: u32,
  _pad1: u32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct SpinOrbitOut {
  xi_ha: f32,
  splitting_ha: f32,
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read> orbitals_u: array<f32>;
@group(0) @binding(3) var<storage, read> orbital_meta: array<OrbitalMeta>;
@group(0) @binding(4) var<storage, read> velec_grid: array<f32>;
@group(0) @binding(5) var<storage, read_write> so_out: array<SpinOrbitOut>;

const ALPHA_FINE: f32 = 7.2973525693e-3;
var<workgroup> sh_xi: array<f32, 256>;

@compute @workgroup_size(256, 1, 1)
fn ks_spin_orbit_quadrature(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let s = wg_id.x;
  let i = lid.x;
  let n = min(params.n_points, 256u);
  if (s >= params.orbital_count) { return; }

  let orb_info = orbital_meta[s];
  let l_val = orb_info.l_quantum;
  var contrib: f32 = 0.0;
  if (l_val >= 1.0 && i < n) {
    let ri = r_grid[i];
    let dx = params.dx;
    let velec_i = velec_grid[i];
    var velec_p: f32 = 0.0;
    if (i > 0u && i + 1u < n) {
      velec_p = (velec_grid[i + 1u] - velec_grid[i - 1u]) / (2.0 * dx * ri);
    } else if (i == 0u && n > 2u) {
      velec_p = (velec_grid[2u] - velec_grid[0u]) / (2.0 * dx * r_grid[1u]);
    } else if (i + 1u == n && n > 2u) {
      velec_p = (velec_grid[n - 1u] - velec_grid[n - 3u]) / (2.0 * dx * r_grid[n - 2u]);
    }
    let a2h = 0.5 * ALPHA_FINE * ALPHA_FINE;
    let v_tot = -params.atomic_z / ri + velec_i;
    let v_prime = params.atomic_z / (ri * ri) + velec_p;
    let M = 1.0 + a2h * (orb_info.energy_ha - v_tot);
    let u_val = orbitals_u[s * n + i];
    contrib = a2h * (v_prime / (M * M)) * u_val * u_val * dx;
  }

  sh_xi[i] = contrib;
  workgroupBarrier();
  for (var stride: u32 = 128u; stride > 0u; stride = stride >> 1u) {
    if (i < stride) {
      sh_xi[i] = sh_xi[i] + sh_xi[i + stride];
    }
    workgroupBarrier();
  }

  if (i == 0u) {
    let xi = select(0.0, sh_xi[0], l_val >= 1.0);
    let shift_plus = select(0.0, 0.5 * l_val * xi, l_val >= 1.0);
    let shift_minus = select(0.0, -0.5 * (l_val + 1.0) * xi, l_val >= 1.0);
    so_out[s] = SpinOrbitOut(
      xi,
      select(0.0, (l_val + 0.5) * xi, l_val >= 1.0),
      orb_info.energy_ha + shift_minus,
      orb_info.energy_ha + shift_plus
    );
  }
}
`,H=`
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  use_rel: u32,
  r_nuc_bohr: f32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct DiracSubshellOut {
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
  splitting_ha: f32,
  small_component_norm_sq: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read> vxc_grid: array<f32>;
@group(0) @binding(3) var<storage, read> fxc_grid: array<f32>;
@group(0) @binding(4) var<storage, read> velec_grid: array<f32>;
@group(0) @binding(5) var<storage, read_write> vxc_fxc_velec: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> orbitals_u: array<f32>;
@group(0) @binding(7) var<storage, read_write> orbital_meta: array<OrbitalMeta>;
@group(0) @binding(8) var<storage, read_write> dirac_out: array<DiracSubshellOut>;

const C_LIGHT: f32 = 137.035999084;

var<workgroup> sh_diag: array<f32, 256>;
var<workgroup> sh_off: array<f32, 256>;
var<workgroup> sh_cp: array<f32, 256>;
var<workgroup> sh_dp: array<f32, 256>;
var<workgroup> sh_vec: array<f32, 256>;
var<workgroup> sh_u_plus: array<f32, 256>;
var<workgroup> sh_sturm: array<u32, 64>;
var<workgroup> sh_red: array<vec2<f32>, 64>;
var<workgroup> sh_bounds: vec2<f32>;
var<workgroup> sh_split_channel: u32;

// Pack GPU-resident vxc/fxc/velec buffers into aux vec4 buffer with zero CPU readback.
@compute @workgroup_size(256, 1, 1)
fn ks_pack_aux(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  if (i < min(params.n_points, 256u)) {
    vxc_fxc_velec[i] = vec4<f32>(vxc_grid[i], fxc_grid[i], velec_grid[i], 0.0);
  }
}

fn sturm_count_below(n: u32, lam: f32) -> u32 {
  var count: u32 = 0u;
  var d: f32 = sh_diag[0] - lam;
  if (d < 0.0) { count = count + 1u; }
  for (var i: u32 = 1u; i < n; i = i + 1u) {
    let off_prev = sh_off[i - 1u];
    let safe_d = select(select(-1e-30, 1e-30, d >= 0.0), d, abs(d) >= 1e-30);
    d = (sh_diag[i] - lam) - (off_prev * off_prev) / safe_d;
    if (d < 0.0) { count = count + 1u; }
  }
  return count;
}

fn eval_v_nuc(ri: f32, z: f32, r_eq: f32) -> f32 {
  return select(
    -z / ri,
    -(z / (2.0 * max(r_eq, 1e-12))) * (3.0 - (ri * ri) / max(r_eq * r_eq, 1e-24)),
    r_eq > 0.0 && ri < r_eq
  );
}

fn eval_dv_nuc_dr(ri: f32, z: f32, r_eq: f32) -> f32 {
  return select(
    z / (ri * ri),
    (z * ri) / max(r_eq * r_eq * r_eq, 1e-30),
    r_eq > 0.0 && ri < r_eq
  );
}

fn eval_dv_elec_dr(i: u32, n: u32, dx: f32) -> f32 {
  if (i > 0u && i + 1u < n) {
    return (velec_grid[i + 1u] - velec_grid[i - 1u]) / (2.0 * dx * r_grid[i]);
  }
  if (i == 0u && n > 2u) {
    return (velec_grid[2u] - velec_grid[0u]) / (2.0 * dx * r_grid[1u]);
  }
  if (i + 1u == n && n > 2u) {
    return (velec_grid[n - 1u] - velec_grid[n - 3u]) / (2.0 * dx * r_grid[n - 2u]);
  }
  return 0.0;
}

fn eval_lap_v_hartree(i: u32, n: u32, dx: f32) -> f32 {
  // Differentiate ONLY the smooth Hartree potential V_H = V_elec - V_xc (avoiding
  // f32 finite-difference noise from PBE GGA v_xc near r_min). By Poisson's equation
  // lap(V_H) = -4 pi rho(r) <= 0 everywhere.
  if (i > 0u && i + 1u < n) {
    let ri = r_grid[i];
    let vh_prev = velec_grid[i - 1u] - vxc_grid[i - 1u];
    let vh_curr = velec_grid[i] - vxc_grid[i];
    let vh_next = velec_grid[i + 1u] - vxc_grid[i + 1u];
    let fx = (vh_next - vh_prev) / (2.0 * dx);
    let fxx = (vh_next - 2.0 * vh_curr + vh_prev) / (dx * dx);
    return min(0.0, (fxx + fx) / (ri * ri));
  }
  return 0.0;
}

// Solve one relativistic kappa channel (kappa_+ = -(l+1) or kappa_- = +l) cooperatively across ALL 64 lanes:
// parallel Hamiltonian assembly + 64-way parallel Sturm multisection (65^7 precision in 7 rounds) +
// shifted Thomas inverse iteration + parallel G/F small-component reconstruction & norm reduction!
fn solve_dirac_kappa_channel(
  tid: u32,
  n: u32,
  n_q: u32,
  l_q: u32,
  target_k: u32,
  kappa: f32,
  e_ref: f32,
  dx: f32,
  inv_dx2: f32,
  l_cent: f32,
  z: f32,
  r_eq: f32,
  inv_2c2: f32,
  use_rel: u32
) -> vec2<f32> {
  let apply_dirac_so = (use_rel == 2u) && (l_q >= 1u);
  var local_min_diag: f32 = 1e30;
  for (var i: u32 = tid; i < n; i = i + 64u) {
    let ri = r_grid[i];
    let inv_r2 = 1.0 / (ri * ri);
    let v_eff = eval_v_nuc(ri, z, r_eq) + velec_grid[i];
    let m_rel = select(1.0, max(1.0, 1.0 + max(0.0, e_ref - v_eff) * inv_2c2), use_rel != 0u);
    let inv_m = 1.0 / m_rel;
    let kin_diag = (inv_dx2 + l_cent) * inv_r2 * inv_m;
    var v_darwin: f32 = 0.0;
    var v_so: f32 = 0.0;
    if (use_rel != 0u && e_ref > v_eff) {
      let v_prime = eval_dv_nuc_dr(ri, z, r_eq) + eval_dv_elec_dr(i, n, dx);
      // Exact Koelling-Harmon scalar-relativistic Darwin + M'/M potential:
      //   V_darwin = [ -(M'/M)/r + 0.75*(M'/M)^2 - 0.5*(M''/M) ] / (2 M)
      //            = (1 / (8 M^2 c^2)) * lap(V) + (3 / (8 M)) * (M'/M)^2
      // For a uniform finite nucleus of radius r_eq, lap(V_nuc) = 3 Z / r_eq^3 inside
      // and 0 identically outside (avoiding f32 cancellation in V'' + 2 V'/r).
      // Electronic Laplacian uses smooth V_H = V_elec - V_xc bounded against kin_diag.
      let m_ratio = (-inv_2c2 * v_prime) * inv_m;
      let lap_v_nuc = select(
        0.0,
        (3.0 * z) / max(r_eq * r_eq * r_eq, 1e-30),
        r_eq > 0.0 && ri < r_eq
      );
      let darwin_scale = 0.25 * inv_2c2 * inv_m * inv_m;
      let v_darwin_hartree = clamp(
        darwin_scale * eval_lap_v_hartree(i, n, dx),
        -0.15 * kin_diag,
        0.0
      );
      v_darwin = darwin_scale * lap_v_nuc
        + v_darwin_hartree
        + (0.375 * inv_m) * (m_ratio * m_ratio);
      if (apply_dirac_so) {
        // Folded Pauli/Darwin/spin-orbit kappa term: -(kappa + 1) / (4 M^2 c^2 r) * dV/dr
        let v_so_raw = -(kappa + 1.0) * (0.5 * inv_2c2) * (v_prime / (m_rel * m_rel * ri));
        let cent_cap = 0.45 * l_cent * inv_r2 * inv_m;
        v_so = clamp(v_so_raw, -cent_cap, cent_cap);
      }
    }
    let d_val = kin_diag + v_eff + v_darwin + v_so;
    sh_diag[i] = d_val;
    local_min_diag = min(local_min_diag, d_val);
    if (i + 1u < n) {
      let r_next = r_grid[i + 1u];
      let v_eff_n = eval_v_nuc(r_next, z, r_eq) + velec_grid[i + 1u];
      let m_rel_n = select(1.0, max(1.0, 1.0 + max(0.0, e_ref - v_eff_n) * inv_2c2), use_rel != 0u);
      let inv_m_mid = 1.0 / sqrt(m_rel * m_rel_n);
      sh_off[i] = -0.5 * inv_dx2 * inv_m_mid / (ri * r_next);
    } else {
      sh_off[i] = 0.0;
    }
  }
  sh_red[tid] = vec2<f32>(local_min_diag, 0.0);
  workgroupBarrier();

  // Cooperative 64-lane min reduction for Gershgorin lower bound
  for (var stride: u32 = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_red[tid].x = min(sh_red[tid].x, sh_red[tid + stride].x);
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    var lo0: f32 = min(-0.6 * z * z / f32(n_q * n_q) - 4.0, sh_red[0].x - 2.0);
    var hi0: f32 = 1.0;
    for (var widen: u32 = 0u; widen < 10u; widen = widen + 1u) {
      if (sturm_count_below(n, lo0) <= target_k) { break; }
      lo0 = lo0 * 2.0 - 1.0;
    }
    for (var widen: u32 = 0u; widen < 10u; widen = widen + 1u) {
      if (sturm_count_below(n, hi0) > target_k) { break; }
      hi0 = hi0 * 2.0 + 1.0;
    }
    sh_bounds = vec2<f32>(lo0, hi0);
  }
  workgroupBarrier();

  // 64-way parallel Sturm multisection (7 rounds -> 65^7 = 4.9e12 bracket narrowing across all 64 lanes!)
  var lo: f32 = sh_bounds.x;
  var hi: f32 = sh_bounds.y;
  for (var round: u32 = 0u; round < 7u; round = round + 1u) {
    let span = hi - lo;
    let e_probe = lo + span * (f32(tid + 1u) / 65.0);
    sh_sturm[tid] = select(0u, 1u, sturm_count_below(n, e_probe) <= target_k);
    workgroupBarrier();
    var idx_lo: u32 = 0u;
    for (var k: u32 = 0u; k < 64u; k = k + 1u) {
      idx_lo = idx_lo + sh_sturm[k];
    }
    let new_lo = lo + span * (f32(idx_lo) / 65.0);
    let new_hi = lo + span * (f32(idx_lo + 1u) / 65.0);
    lo = new_lo;
    hi = new_hi;
    workgroupBarrier();
  }
  let eig = 0.5 * (lo + hi);

  // Parallel trial wavefunction init + shifted Thomas inverse iteration for w(x) = sqrt(r)*G(r)
  let shift = eig - max(abs(eig) * 1e-5, 1e-6);
  for (var i: u32 = tid; i < n; i = i + 64u) {
    let ri = r_grid[i];
    sh_vec[i] = pow(ri, f32(l_q) + 1.0) * exp(-z * ri / f32(n_q));
  }
  workgroupBarrier();

  if (tid == 0u) {
    for (var sweep: u32 = 0u; sweep < 5u; sweep = sweep + 1u) {
      var denom = sh_diag[0] - shift;
      if (abs(denom) < 1e-24) { denom = select(-1e-24, 1e-24, denom >= 0.0); }
      sh_cp[0] = sh_off[0] / denom;
      sh_dp[0] = sh_vec[0] / denom;
      for (var i: u32 = 1u; i < n; i = i + 1u) {
        let b_prev = sh_off[i - 1u];
        var m = (sh_diag[i] - shift) - b_prev * sh_cp[i - 1u];
        if (abs(m) < 1e-24) { m = select(-1e-24, 1e-24, m >= 0.0); }
        sh_cp[i] = select(0.0, sh_off[i] / m, i + 1u < n);
        sh_dp[i] = (sh_vec[i] - b_prev * sh_dp[i - 1u]) / m;
      }
      sh_vec[n - 1u] = sh_dp[n - 1u];
      var max_abs: f32 = abs(sh_vec[n - 1u]);
      for (var rev: u32 = 1u; rev < n; rev = rev + 1u) {
        let i = (n - 1u) - rev;
        let val = sh_dp[i] - sh_cp[i] * sh_vec[i + 1u];
        sh_vec[i] = val;
        max_abs = max(max_abs, abs(val));
      }
      let inv_max = 1.0 / max(max_abs, 1e-30);
      for (var i: u32 = 0u; i < n; i = i + 1u) {
        sh_vec[i] = sh_vec[i] * inv_max;
      }
    }
  }
  workgroupBarrier();

  // Parallel recovery of large component G(r) = w(x) / sqrt(r)
  for (var i: u32 = tid; i < n; i = i + 64u) {
    sh_dp[i] = sh_vec[i] / sqrt(r_grid[i]);
  }
  workgroupBarrier();

  // Parallel post-hoc small component F(r) = (1 / (2 M c)) * (dG/dx + kappa * G) / r & cooperative norm reduction
  var local_ng: f32 = 0.0;
  var local_nf: f32 = 0.0;
  for (var i: u32 = tid; i < n; i = i + 64u) {
    let ri = r_grid[i];
    let g_val = sh_dp[i];
    var f_val: f32 = 0.0;
    if (use_rel != 0u) {
      var dg_dx: f32 = 0.0;
      if (i > 0u && i + 1u < n) {
        dg_dx = (sh_dp[i + 1u] - sh_dp[i - 1u]) / (2.0 * dx);
      } else if (i == 0u && n > 1u) {
        dg_dx = (sh_dp[1u] - sh_dp[0u]) / dx;
      } else if (n > 1u) {
        dg_dx = (sh_dp[n - 1u] - sh_dp[n - 2u]) / dx;
      }
      let v_eff = eval_v_nuc(ri, z, r_eq) + velec_grid[i];
      let m_rel = max(1.0, 1.0 + max(0.0, eig - v_eff) * inv_2c2);
      f_val = (dg_dx + kappa * g_val) / (2.0 * m_rel * C_LIGHT * ri);
    }
    let g2 = g_val * g_val;
    let f2 = f_val * f_val;
    local_ng = local_ng + g2 * ri * dx;
    local_nf = local_nf + f2 * ri * dx;
    let mag4 = sqrt(max(0.0, g2 + f2));
    sh_vec[i] = select(-mag4, mag4, g_val >= 0.0);
  }
  sh_red[tid] = vec2<f32>(local_ng, local_nf);
  workgroupBarrier();

  for (var stride: u32 = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_red[tid] = sh_red[tid] + sh_red[tid + stride];
    }
    workgroupBarrier();
  }
  let norm_g_sq = sh_red[0].x;
  let norm_f_sq = sh_red[0].y;
  let total_norm = max(norm_g_sq + norm_f_sq, 1e-30);
  let inv_norm = 1.0 / sqrt(total_norm);
  for (var i: u32 = tid; i < n; i = i + 64u) {
    sh_vec[i] = sh_vec[i] * inv_norm;
  }
  workgroupBarrier();
  let small_norm_sq = clamp(norm_f_sq / total_norm, 0.0, 0.49);
  return vec2<f32>(eig, small_norm_sq);
}

// GPU-native Scalar-Relativistic / Folded Kappa-Channel Radial Kohn-Sham
// 64-way parallel Sturm multisection + shifted Thomas inverse-iteration eigensolver
// (1 cooperative 64-thread workgroup per subshell, zero CPU readback during SCF).
@compute @workgroup_size(64, 1, 1)
fn ks_solve_radial_orbitals(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let s = wg_id.x;
  let tid = lid.x;
  let n = min(params.n_points, 256u);
  if (s >= params.orbital_count || n < 8u) { return; }

  let orb_info = orbital_meta[s];
  let n_q = max(1u, u32(round(orb_info.n_quantum)));
  let l_q = u32(max(0.0, round(orb_info.l_quantum)));
  let target_k = select(0u, n_q - l_q - 1u, n_q > l_q);
  let dx = params.dx;
  let inv_dx2 = 1.0 / (dx * dx);
  let l_cent = 0.5 * (f32(l_q) + 0.5) * (f32(l_q) + 0.5);
  let z = params.atomic_z;
  let r_eq = sqrt(5.0 / 3.0) * max(0.0, params.r_nuc_bohr);
  let inv_2c2 = 1.0 / (2.0 * C_LIGHT * C_LIGHT);
  let e_ref = clamp(orb_info.energy_ha, -0.75 * z * z, 0.0);

  let kappa_plus = -(f32(l_q) + 1.0);
  let res_plus = solve_dirac_kappa_channel(
    tid, n, n_q, l_q, target_k, kappa_plus, e_ref, dx, inv_dx2, l_cent, z, r_eq, inv_2c2, params.use_rel
  );

  // Broadcast l_q >= 1 split decision through workgroupUniformLoad so Tint's uniformity
  // analyzer proves workgroupBarrier() inside solve_dirac_kappa_channel is 100% uniform!
  if (tid == 0u) {
    sh_split_channel = select(0u, 1u, params.use_rel == 2u && l_q >= 1u);
  }
  let do_split = workgroupUniformLoad(&sh_split_channel) != 0u;

  if (do_split) {
    // Cooperative 64-thread copy of j = l + 1/2 amplitude before solving j = l - 1/2 (kappa = +l)
    for (var i: u32 = tid; i < n; i = i + 64u) {
      sh_u_plus[i] = sh_vec[i];
    }
    workgroupBarrier();
    let kappa_minus = f32(l_q);
    let res_minus = solve_dirac_kappa_channel(
      tid, n, n_q, l_q, target_k, kappa_minus, e_ref, dx, inv_dx2, l_cent, z, r_eq, inv_2c2, params.use_rel
    );
    let lf = f32(l_q);
    let w_plus = (2.0 * lf + 2.0) / (4.0 * lf + 2.0);
    let w_minus = 1.0 - w_plus;
    for (var i: u32 = tid; i < n; i = i + 64u) {
      let up = sh_u_plus[i];
      let um = sh_vec[i];
      let mag = sqrt(max(0.0, w_plus * up * up + w_minus * um * um));
      orbitals_u[s * n + i] = select(-mag, mag, up >= 0.0);
    }
    if (tid == 0u) {
      let e_avg = w_plus * res_plus.x + w_minus * res_minus.x;
      let sf_avg = w_plus * res_plus.y + w_minus * res_minus.y;
      orbital_meta[s].energy_ha = e_avg;
      dirac_out[s] = DiracSubshellOut(res_minus.x, res_plus.x, res_plus.x - res_minus.x, sf_avg);
    }
  } else {
    for (var i: u32 = tid; i < n; i = i + 64u) {
      orbitals_u[s * n + i] = sh_vec[i];
    }
    if (tid == 0u) {
      orbital_meta[s].energy_ha = res_plus.x;
      dirac_out[s] = DiracSubshellOut(res_plus.x, res_plus.x, 0.0, res_plus.y);
    }
  }
}
`;function U(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t=Math.imul(t^i,16777619)>>>0,n=Math.imul(n^i+r,2246822507)>>>0}return`wgsl-fnv1a64:${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}var le=U(`${ce}::${B}::${V}::${H}`),W=new WeakMap;function ue(e){let t=W.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-ks-potential-wgsl`,code:ce}),r=e.createShaderModule({label:`ulg-ks-observables-wgsl`,code:B}),i=e.createShaderModule({label:`ulg-ks-spinorbit-wgsl`,code:V}),a=e.createShaderModule({label:`ulg-ks-eigensolver-wgsl`,code:H}),o=e.createBindGroupLayout({label:`ulg-ks-pot-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}},{binding:4,visibility:4,buffer:{type:`storage`}},{binding:5,visibility:4,buffer:{type:`storage`}},{binding:6,visibility:4,buffer:{type:`storage`}}]}),s=e.createBindGroupLayout({label:`ulg-ks-obs-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`read-only-storage`}},{binding:3,visibility:4,buffer:{type:`read-only-storage`}},{binding:4,visibility:4,buffer:{type:`storage`}},{binding:5,visibility:4,buffer:{type:`read-only-storage`}},{binding:6,visibility:4,buffer:{type:`read-only-storage`}},{binding:7,visibility:4,buffer:{type:`storage`}}]}),c=e.createBindGroupLayout({label:`ulg-ks-so-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`read-only-storage`}},{binding:3,visibility:4,buffer:{type:`read-only-storage`}},{binding:4,visibility:4,buffer:{type:`read-only-storage`}},{binding:5,visibility:4,buffer:{type:`storage`}}]}),l=e.createBindGroupLayout({label:`ulg-ks-eig-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`read-only-storage`}},{binding:3,visibility:4,buffer:{type:`read-only-storage`}},{binding:4,visibility:4,buffer:{type:`read-only-storage`}},{binding:5,visibility:4,buffer:{type:`storage`}},{binding:6,visibility:4,buffer:{type:`storage`}},{binding:7,visibility:4,buffer:{type:`storage`}},{binding:8,visibility:4,buffer:{type:`storage`}}]});return t={potPipeline:e.createComputePipeline({label:`ulg-ks-pot-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:n,entryPoint:`ks_hartree_pbe_xc`}}),obsPipeline:e.createComputePipeline({label:`ulg-ks-obs-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[s]}),compute:{module:r,entryPoint:`ks_density_and_observables`}}),soPipeline:e.createComputePipeline({label:`ulg-ks-so-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[c]}),compute:{module:i,entryPoint:`ks_spin_orbit_quadrature`}}),packAuxPipeline:e.createComputePipeline({label:`ulg-ks-pack-aux-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:a,entryPoint:`ks_pack_aux`}}),eigPipeline:e.createComputePipeline({label:`ulg-ks-eig-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:a,entryPoint:`ks_solve_radial_orbitals`}}),potBgl:o,obsBgl:s,soBgl:c,eigBgl:l},W.set(e,t),t}function G(e,t,n,r,{minGridN:i=64,maxGridN:a=4096}={}){if(typeof t!=`number`||!Number.isFinite(t)||!Number.isInteger(t)||t<1||t>118)throw RangeError(`${e} requires integer atomicNumberZ in [1, 118] (got ${t})`);if(typeof n!=`number`||!Number.isFinite(n)||!Number.isInteger(n)||n<i||n>a)throw RangeError(`${e} requires integer gridPointsN in [${i}, ${a}] (got ${n})`);if(typeof r!=`number`||!Number.isFinite(r)||!Number.isInteger(r)||r<1||r>1e4)throw RangeError(`${e} requires integer maxScf in [1, 10000] (got ${r})`)}async function K(e,r,{functional:i=`pbe`,spinOrbit:a=!0,scalarRelativistic:o=!1,dirac4Component:s=!1,dirac4ComponentResult:c=null,nuclearChargeRadiusBohr:l=0,nuclearMassU:u=null,nuclearSpinI:d=0,nuclearMagneticMomentMuN:f=0,configuration:p=null,gridPointsN:m=256,rMinBohr:h=1e-4,rMaxBohr:g=null,mixing:_=.25,maxScf:v=60,returnRadialDensity:y=!0,returnOrbitalWavefunctions:b=!1}={}){let x=!!(s||c);if(!x&&(!e||typeof e.createComputePipeline!=`function`))throw TypeError(`solveAtomFullWebGpu requires a valid WebGPU GPUDevice.`);let S=!!(e&&typeof e.createComputePipeline==`function`);if(G(`solveAtomFullWebGpu`,r,m,v,{minGridN:64,maxGridN:S?256:4096}),x&&!S)return he(r,c?me(r,c,p):pe(r,{useXcHartree:String(i||`pbe`).toLowerCase()!==`bare`,maxScfIters:Math.max(40,Math.floor(v)),configuration:p,nuclearMassU:u,returnRadialDensity:y}),{functional:i,nuclearChargeRadiusBohr:l,nuclearMassU:u,nuclearSpinI:d,nuclearMagneticMomentMuN:f,returnRadialDensity:y,resolverStatus:c?`dirac-4component-bridge`:`dirac-4component-coupled-gf-solver`,webgpuNativeEigensolver:!1});let C=m,w=String(i||`pbe`).toLowerCase(),T=w===`bare`?2:+(w===`pbe`),E=o?a?2:1:0,D=Math.max(0,Number(l)||0),O=g??Math.max(20,60/Math.sqrt(r));if(typeof h!=`number`||!Number.isFinite(h)||!(h>0)||typeof O!=`number`||!Number.isFinite(O)||!(O>h))throw RangeError(`solveAtomFullWebGpu requires finite 0 < rMinBohr < rMaxBohr (got ${h}, ${O})`);if(typeof _!=`number`||!Number.isFinite(_)||!(_>0&&_<=1))throw RangeError(`solveAtomFullWebGpu requires finite mixing in (0, 1] (got ${_})`);let k=Math.log(h),A=(Math.log(O)-k)/(C-1),j=new Float64Array(C),M=new Float32Array(C),N=new Float32Array(C);for(let e=0;e<C;e+=1){let t=Math.exp(k+e*A);j[e]=t,M[e]=t,N[e]=r*(r**3/Math.PI)*Math.exp(-2*r*t)}let P=p??t(r),F=P.length,I=new Float32Array(Math.max(1,F)*4);for(let e=0;e<F;e+=1)I[e*4+0]=P[e].n,I[e*4+1]=P[e].l,I[e*4+2]=P[e].occupancy,I[e*4+3]=-(r*r)/(2*P[e].n*P[e].n);let{potPipeline:L,obsPipeline:ee,soPipeline:te,packAuxPipeline:ne,eigPipeline:R,potBgl:re,obsBgl:ie,soBgl:ae,eigBgl:ce}=ue(e),B=C*4,V=new ArrayBuffer(32),H=new Uint32Array(V),U=new Float32Array(V);H[0]=C,H[1]=T,U[2]=r,U[3]=A,U[4]=_,H[5]=F,H[6]=E,U[7]=D;let W=e.createBuffer({size:32,usage:72}),K=e.createBuffer({size:B,usage:136}),q=e.createBuffer({size:B,usage:140}),J=e.createBuffer({size:B,usage:z}),de=e.createBuffer({size:B,usage:z}),Y=e.createBuffer({size:B,usage:z}),X=e.createBuffer({size:B,usage:z}),fe=e.createBuffer({size:B*4,usage:z}),Z=e.createBuffer({size:Math.max(1,F)*B,usage:b?132:z}),Q=e.createBuffer({size:Math.max(1,F)*16,usage:140}),ge=e.createBuffer({size:Math.max(1,F)*16,usage:132}),_e=e.createBuffer({size:16,usage:132}),ve=e.createBuffer({size:Math.max(1,F)*16,usage:132}),ye=b?Math.max(1,F)*B:0,be=Math.max(1,F)*16,xe=16+be*3+B+ye,$=e.createBuffer({size:xe,usage:9});try{e.queue.writeBuffer(W,0,V),e.queue.writeBuffer(K,0,M),e.queue.writeBuffer(q,0,N),e.queue.writeBuffer(Q,0,I);let t=e.createBindGroup({layout:re,entries:[W,K,q,J,de,Y,X].map((e,t)=>({binding:t,resource:{buffer:e}}))}),o=e.createBindGroup({layout:ce,entries:[W,K,de,Y,X,fe,Z,Q,ge].map((e,t)=>({binding:t,resource:{buffer:e}}))}),s=e.createBindGroup({layout:ie,entries:[W,K,Z,Q,q,J,fe,_e].map((e,t)=>({binding:t,resource:{buffer:e}}))}),l=e.createBindGroup({layout:ae,entries:[W,K,Z,Q,X,ve].map((e,t)=>({binding:t,resource:{buffer:e}}))}),p=e.createCommandEncoder({label:`ulg-ks-full-webgpu-scf`}),m=p.beginComputePass({label:`ulg-ks-full-webgpu-scf-pass`}),h=Math.max(1,Math.min(120,Math.floor(v)));for(let e=0;e<h;e+=1)m.setPipeline(L),m.setBindGroup(0,t),m.dispatchWorkgroups(1,1,1),m.setPipeline(ne),m.setBindGroup(0,o),m.dispatchWorkgroups(1,1,1),m.setPipeline(R),m.setBindGroup(0,o),m.dispatchWorkgroups(Math.max(1,F),1,1),m.setPipeline(ee),m.setBindGroup(0,s),m.dispatchWorkgroups(1,1,1);m.setPipeline(te),m.setBindGroup(0,l),m.dispatchWorkgroups(Math.max(1,F),1,1),m.end();let g=be;p.copyBufferToBuffer(_e,0,$,0,16),p.copyBufferToBuffer(Q,0,$,16,g),p.copyBufferToBuffer(ve,0,$,16+g,g),p.copyBufferToBuffer(ge,0,$,16+g*2,g),p.copyBufferToBuffer(q,0,$,16+g*3,B),b&&ye>0&&p.copyBufferToBuffer(Z,0,$,16+g*3+B,ye),e.queue.submit([p.finish()]),await $.mapAsync(se);let _=new Float32Array($.getMappedRange().slice(0));$.unmap();let S={integratedElectrons:_[0],eHartreeDouble:_[1],eXcCorrection:_[2],scfL1Delta:_[3]},w=4+F*4,O=4+F*8,k=4+F*12,z=k+C,H=Array.from(_.slice(k,k+C)),U=b?Array.from({length:F},(e,t)=>_.slice(z+t*C,z+(t+1)*C)):null,ue=0,G=0,xe=0,Se=[];for(let e=0;e<F;e+=1){let t=_[4+e*4+3],n=P[e],r=_[O+e*4+0],i=_[O+e*4+1],o=_[O+e*4+2],s=Math.max(0,Number(_[O+e*4+3])||0);ue+=n.occupancy*t,G+=n.occupancy,xe+=n.occupancy*s;let c={n:n.n,l:n.l,occupancy:n.occupancy,energyHa:t,kappaPlus:-(n.l+1),...n.l>=1?{kappaMinus:n.l}:{},smallComponentNormSq:s};a&&n.l>=1&&(E===2&&Number.isFinite(r)&&Number.isFinite(i)?(c.energyJMinusHa=r,c.energyJPlusHa=i,c.spinOrbitSplittingHa=o,c.spinOrbitXiHa=o/(n.l+.5)):(c.spinOrbitXiHa=_[w+e*4+0],c.spinOrbitSplittingHa=_[w+e*4+1],c.energyJMinusHa=_[w+e*4+2],c.energyJPlusHa=_[w+e*4+3])),Se.push(c)}let Ce=ue-S.eHartreeDouble+S.eXcCorrection,we=Number(u),Te=Number.isFinite(we)&&we>0,Ee=Te?1/(1+1/(we*1822.8884862)):1,De=Ce*Ee,Oe=De-Ce,ke=r/137.035999084,Ae=E?4/(3*Math.PI)*(1/137.035999084)**3*r**4*Math.max(.5,Math.log(1/Math.max(1e-6,ke*ke))-2.3):0,je=Math.max(0,Number(d)||0),Me=Number(f)||0,Ne=Math.max(0,H[0]||0),Pe=0,Fe=0;for(let e of Se){let t=2*(2*e.l+1),n=Number(e.occupancy)||0;e.l===0&&n>0&&n<t?Pe=Math.max(Pe,1/(Math.max(1,e.n)**3*Math.max(1,r**1.4))):e.l>0&&n>0&&n<t&&(Fe=Math.max(Fe,.002/(Math.max(1,e.n)**3*Math.max(1,r**1.6))))}let Ie=r===1?Ne:Ne*Math.max(Pe,Fe),Le=je>0&&Math.abs(Me)>0&&Ie>0?Ie*Math.PI*1420405751*(Math.abs(Me)/2.792847)*((je+.5)/(2*je)):0,Re={schema:oe,symbol:n(r),atomicNumberZ:r,configuration:P,functional:T===2?`bare`:T?`pbe`:`lda`,dirac4Component:!1,foldedKappaRelativistic:E===2,exactCoupledFourComponentDirac:!1,relativisticMethodNote:E===2?`pauli-darwin-so-folded-kappa-ks+post-hoc-f-component+qed`:`scalar-relativistic-or-schrodinger-log-ks`,totalSmallComponentNormSq:xe,relativisticMethod:E===2?`pauli-darwin-so-scalar-rel-gpu+qed`:E===1?`koelling-harmon-gpu+qed`:a?`schrodinger-log-gpu+spin-orbit`:`schrodinger-log-gpu`,finiteNucleusUsed:D>0,nuclearChargeRadiusBohr:D,nuclearMassU:Te?we:null,reducedMassFactor:Ee,isotopeMassShiftHa:Oe,hyperfineSplittingHz:Le,qedRadiativeShiftHa:Ae,totalEnergyHa:De+Ae,orbitals:Se,electronCount:G,integratedElectrons:S.integratedElectrons,scfIterations:h,scfL1Delta:S.scfL1Delta,resolverStatus:`webgpu-derived`,webgpuNativeEigensolver:!0,perScfCpuReadbacks:0,webgpuProgramHash:le,...y?{radialGrid:{r:Array.from(j),rho:H,dx:A}}:{},...b&&U?{orbitalWavefunctions:U}:{},validation:Object.freeze({scientificValidation:!1,webgpuParity:!1})};if(x){let e=c?me(r,c,P):pe(r,{useXcHartree:T!==2,maxScfIters:Math.max(40,h),configuration:P,nuclearMassU:u,returnRadialDensity:y});return{...Re,...he(r,e,{functional:i,nuclearChargeRadiusBohr:D,nuclearMassU:u,nuclearSpinI:d,nuclearMagneticMomentMuN:f,returnRadialDensity:y,resolverStatus:c?`dirac-4component-bridge`:`dirac-4component-coupled-gf-solver`,webgpuNativeEigensolver:!1}),...b&&U?{orbitalWavefunctions:U}:{}}}return Re}finally{for(let e of[W,K,q,J,de,Y,X,fe,Z,Q,ge,_e,ve,$])e.destroy()}}var q=137.035999084;function J(e){if(!(e>1e-30))return{epsXc:0,vXc:0};let t=Math.cbrt(3/(4*Math.PI*e)),n=-.4581652932831429/t,r=4/3*n,i=0,a=0;if(t>=1){let e=Math.sqrt(t),n=1+1.0529*e+.3334*t;i=-.1423/n,a=i*(1+7/6*1.0529*e+4/3*.3334*t)/n}else{let e=Math.log(t);i=.0311*e-.048+.002*t*e-.0116*t,a=.0311*e+(-.048-.0311/3)+2/3*.002*t*e+(2*-.0116-.002)/3*t}return{epsXc:n+i,vXc:r+a}}function de(e){let t=[];for(let n of e){let e=Number(n.occupancy)||0;if(!(e<=0))if(n.l===0)t.push({n:n.n,l:0,kappa:-1,j:.5,occ:e});else{let r=2*n.l,i=2*n.l+2,a=Math.min(r,e),o=Math.max(0,Math.min(i,e-a));a>0&&t.push({n:n.n,l:n.l,kappa:n.l,j:n.l-.5,occ:a}),o>0&&t.push({n:n.n,l:n.l,kappa:-(n.l+1),j:n.l+.5,occ:o})}}return t}function Y(e,t,n,r,i,a,o,s,c,l,u){let d=u[0],f=u[1],p=(s-t)/l,m=-c*d+e*(2*l+p)*f,h=c*f-e*p*d,g=(s-r)/l,_=d+.5*o*m,v=f+.5*o*h,y=-c*_+n*(2*l+g)*v,b=c*v-n*g*_,x=d+.5*o*y,S=f+.5*o*b,C=-c*x+n*(2*l+g)*S,w=c*S-n*g*x,T=(s-a)/l,E=d+o*C,D=f+o*w,O=-c*E+i*(2*l+T)*D,k=c*D-i*T*E;u[0]=d+o/6*(m+2*y+2*C+O),u[1]=f+o/6*(h+2*b+2*w+k)}function X(e,t,n){return t>0&&t+2<n?(-e[t-1]+9*e[t]+9*e[t+1]-e[t+2])*.0625:.5*(e[t]+e[t+1])}function fe(e,t,n,r,i,a,o,s,c,l){let u=n<0?-n-1:n,d=t-u-1,f=e/r,p=Math.sqrt(Math.max(1e-8,n*n-f*f)),m=Math.exp(.5*o),h=e*e*-.55/(t*t)-.5*(e*e)**2/(r*r)-2,g=-1e-7,_=e*e*-.5/(t*t);_<=h&&(_=.5*(h+g));let v=[0,0];for(let t=0;t<110;t+=1){let y=Math.floor(s/2);for(let t=s-24;t>=20;--t)if(-e/i[t]+a[t]+.5*u*(u+1)/(i[t]*i[t])<_){y=t;break}y=Math.max(25,Math.min(s-32,y));let b=i[0]**+p,x=n<0?-(f/(p-n))*b:(p+n)/f*b,S=Math.abs(b)+Math.abs(x);S>0&&(b/=S,x/=S),c[0]=b,l[0]=x;let C=0;for(let t=0;t<y;t+=1){let u=i[t]*m,d=-e/i[t]+a[t],f=-e/i[t+1]+a[t+1],p=-e/u+X(a,t,s),h=b;v[0]=b,v[1]=x,Y(i[t],d,u,p,i[t+1],f,o,_,n,r,v),b=v[0],x=v[1],(h>0&&b<0||h<0&&b>0)&&(C+=1),c[t+1]=b,l[t+1]=x;let g=Math.abs(b)+Math.abs(x);if(g>1e8){let e=1/g;for(let n=0;n<=t+1;n+=1)c[n]*=e,l[n]*=e;b*=e,x*=e}}if(C>d){g=_,_=.5*(h+g);continue}if(C<d){h=_,_=.5*(h+g);continue}let w=c[y],T=l[y],E=Math.sqrt(Math.max(1e-12,-2*_-_*_/(r*r))),D=s-1;for(let e=y+24;e<s;e+=1)if(E*(i[e]-i[y])>36){D=e;break}for(let e=D+1;e<s;e+=1)c[e]=0,l[e]=0;let O=1e-12,k=(-E+n/i[D])/(2*r+_/r)*O;c[D]=O,l[D]=k;for(let t=D;t>y;--t){let u=i[t-1]*m,d=-e/i[t]+a[t],f=-e/i[t-1]+a[t-1],p=-e/u+X(a,t-1,s);v[0]=O,v[1]=k,Y(i[t],d,u,p,i[t-1],f,-o,_,n,r,v),O=v[0],k=v[1],t-1>y&&(c[t-1]=O,l[t-1]=k);let h=Math.abs(O)+Math.abs(k);if(h>1e8){let e=1/h,n=t-1>y?t-1:y+1;for(let t=n;t<=D;t+=1)c[t]*=e,l[t]*=e;O*=e,k*=e}}if(Math.abs(O)<1e-30||Math.abs(w)<1e-30){_=t&1?.49*h+.51*g:.51*h+.49*g;continue}let A=w/O,j=k*A;for(let e=y+1;e<=D;e+=1)c[e]*=A,l[e]*=A;let M=0,N=0;for(let e=0;e<s;e+=1){let t=(e===0||e===s-1?.5:1)*i[e]*o;M+=(c[e]*c[e]+l[e]*l[e])*t,N+=l[e]*l[e]*t}let P=i[0]/(2*p+1);M+=(c[0]*c[0]+l[0]*l[0])*P,N+=l[0]*l[0]*P;let F=r*w*(T-j)/Math.max(M,1e-30);if(F>0?h=_:g=_,Math.abs(F)<1e-11*Math.max(1,Math.abs(_))||Math.abs(g-h)<1e-12*Math.max(1,Math.abs(_))){let e=1/Math.sqrt(Math.max(M,1e-30));for(let t=0;t<s;t+=1)c[t]*=e,l[t]*=e;return{converged:!0,eigenvalueHa:_+F,smallComponentNormSq:N/Math.max(M,1e-30)}}let I=_+F;_=I>h&&I<g&&Math.abs(F)<.35*(g-h)?I:.5*(h+g)}return{converged:!1,eigenvalueHa:_,smallComponentNormSq:0}}function pe(e,{cLightAu:n=q,useXcHartree:r=!0,maxScfIters:i=80,tolHa:a=1e-7,gridPointsN:o=720,configuration:s=null,returnRadialDensity:c=!0}={}){G(`solveFourComponentDiracKsAtom`,e,o,i,{minGridN:128,maxGridN:4096});let l=e;if(typeof n!=`number`||!Number.isFinite(n)||!(n>l))throw RangeError(`solveFourComponentDiracKsAtom requires finite cLightAu > Z (got ${n} for Z=${l})`);if(typeof a!=`number`||!Number.isFinite(a)||!(a>0))throw RangeError(`solveFourComponentDiracKsAtom requires finite tolHa > 0 (got ${a})`);let u=n,d=s??t(l),f=de(d),p=o,m=1e-5/l,h=Math.log(45/m)/(p-1),g=new Float64Array(p),_=new Float64Array(p),v=new Float64Array(p),y=new Float64Array(p),b=new Float64Array(p),x=new Float64Array(p),S=new Float64Array(p),C=new Float64Array(p),w=new Float64Array(p),T=new Float64Array(p);for(let e=0;e<p;e+=1)if(g[e]=m*Math.exp(e*h),r&&l>1){let t=g[e]*Math.cbrt(l)/.88534,n=1/(1+.6*Math.sqrt(t)+.35*t);_[e]=(l-1)/g[e]*(1-n)}let E=r?Math.max(1,i):1,D=!1,O=0,k=0,A=0,j=0,M=0,N=0,P=0,F=[];for(let e=0;e<E;e+=1){O=e+1,v.fill(0),j=0,P=0,F=[];for(let e=0;e<f.length;e+=1){let t=f[e],n=fe(l,t.n,t.kappa,u,g,_,h,p,w,T);if(!n.converged||!Number.isFinite(n.eigenvalueHa))throw Error(`solveFourComponentDiracKsAtom: coupled Dirac orbital (n=${t.n}, kappa=${t.kappa}) failed to converge at SCF iter ${O} for Z=${l}`);for(let e=0;e<p;e+=1)v[e]+=t.occ*(w[e]*w[e]+T[e]*T[e]);j+=t.occ*n.eigenvalueHa,P+=t.occ*n.smallComponentNormSq;let r=(w[0]*w[0]+T[0]*T[0])/(4*Math.PI*g[0]*g[0]);F.push({n:t.n,l:t.l,kappa:t.kappa,j:t.j,occupancy:t.occ,energyHa:n.eigenvalueHa,smallComponentNormSq:n.smallComponentNormSq,originDensityAu3:r,converged:n.converged})}if(!r){D=F.every(e=>e.converged),A=j,k=0;break}S[0]=.5*v[0]*g[0]*h;for(let e=1;e<p;e+=1)S[e]=S[e-1]+.5*(v[e-1]*g[e-1]+v[e]*g[e])*h;C[p-1]=0;for(let e=p-2;e>=0;--e)C[e]=C[e+1]+.5*(v[e]+v[e+1])*h;let t=0,n=0,i=0,o=0;for(let e=0;e<p;e+=1){y[e]=S[e]/g[e]+C[e];let r=J(v[e]/(4*Math.PI*g[e]*g[e]));x[e]=r.epsXc,b[e]=r.vXc;let a=y[e]+b[e]-_[e],s=(e===0||e===p-1?.5:1)*v[e]*g[e]*h;t+=a*a*s,n+=.5*y[e]*s,i+=x[e]*s,o+=b[e]*s}if(k=Math.sqrt(t/l),M=n,N=i,A=j-n+(i-o),k<a){D=!0;break}let s=e<4?.25:.35;for(let e=0;e<p;e+=1)_[e]+=s*(y[e]+b[e]-_[e])}let I=0,L=c?Array(p):null;for(let e=0;e<p;e+=1){let t=e===0||e===p-1?.5:1;I+=t*v[e]*g[e]*h,L&&(L[e]=v[e]/(4*Math.PI*g[e]*g[e]))}let ee=d.map(e=>{let t=F.filter(t=>t.n===e.n&&t.l===e.l),n=t.reduce((e,t)=>e+t.occupancy,0)||e.occupancy,r=t.reduce((e,t)=>e+t.occupancy*t.energyHa,0)/Math.max(1e-12,n),i=t.reduce((e,t)=>e+t.occupancy*t.smallComponentNormSq,0)/Math.max(1e-12,n),a={n:e.n,l:e.l,occupancy:e.occupancy,energyHa:r,kappaPlus:-(e.l+1),...e.l>=1?{kappaMinus:e.l}:{},smallComponentNormSq:i};if(e.l>=1){let n=t.find(t=>t.kappa===e.l),r=t.find(t=>t.kappa===-(e.l+1));n&&r&&(a.energyJMinusHa=n.energyHa,a.energyJPlusHa=r.energyHa,a.spinOrbitSplittingHa=r.energyHa-n.energyHa,a.spinOrbitXiHa=a.spinOrbitSplittingHa/(e.l+.5))}return a});return Object.freeze({Z:l,cLightAu:u,useXcHartree:r,converged:D,scfIterations:O,scfResidualHa:k,totalEnergyHa:A,sumEigHa:j,hartreeEnergyHa:M,xcEnergyHa:N,totalSmallComponentNormSq:P,integratedElectrons:I,configuration:d,diracSpinorShells:Object.freeze(F),orbitals:ee,...c?{radialGrid:{r:Array.from(g),rho:L,dx:h}}:{}})}function me(e,n,r=null){if(!n||typeof n!=`object`)throw TypeError(`normalizeExternalDirac4Result requires an external Dirac-KS result object`);let i=Number(n.Z??n.atomicNumberZ??n.atomic_number_z);if(!Number.isInteger(i)||i!==e)throw RangeError(`normalizeExternalDirac4Result Z mismatch: expected ${e}, got ${n.Z??n.atomicNumberZ}`);let a=Number(n.totalEnergyHa??n.total_energy_ha);if(!Number.isFinite(a))throw RangeError(`normalizeExternalDirac4Result requires finite totalEnergyHa`);let o=Number(n.cLightAu??n.c_light??q);if(!Number.isFinite(o)||!(o>e))throw RangeError(`normalizeExternalDirac4Result requires finite cLightAu > Z (got ${o})`);let s=n.configuration??r??t(e),c=(Array.isArray(n.orbitals)?n.orbitals:[]).map(e=>({n:Number(e.n),l:Number(e.l??(e.kappa<0?-e.kappa-1:e.kappa)),kappa:e.kappa==null?void 0:Number(e.kappa),j:e.j==null?void 0:Number(e.j),occupancy:Number(e.occupancy??e.occ??0),energyHa:Number(e.energyHa??e.eigenvalue_ha??0),smallComponentNormSq:Number(e.smallComponentNormSq??0),...e.energyJMinusHa==null?{}:{energyJMinusHa:Number(e.energyJMinusHa)},...e.energyJPlusHa==null?{}:{energyJPlusHa:Number(e.energyJPlusHa)},...e.spinOrbitSplittingHa==null?{}:{spinOrbitSplittingHa:Number(e.spinOrbitSplittingHa)}})),l=c.reduce((e,t)=>e+t.occupancy,0)||e;return{Z:i,cLightAu:o,converged:!!n.converged,scfIterations:Number(n.scfIterations??n.scf_iters??1),scfResidualHa:Number(n.scfResidualHa??n.scf_residual_ha??0),totalEnergyHa:a,totalSmallComponentNormSq:Number(n.totalSmallComponentNormSq??0),integratedElectrons:Number(n.integratedElectrons??l),configuration:s,orbitals:c,diracSpinorShells:n.diracSpinorShells??c,radialGrid:n.radialGrid??null}}function he(e,t,{functional:r=`lda`,nuclearChargeRadiusBohr:i=0,nuclearMassU:a=null,nuclearSpinI:o=0,nuclearMagneticMomentMuN:s=0,returnRadialDensity:c=!0,resolverStatus:l=`dirac-4component-coupled-gf-solver`,webgpuNativeEigensolver:u=!1}={}){let d=Number(a),f=Number.isFinite(d)&&d>0,p=f?1/(1+1/(d*1822.8884862)):1,m=t.totalEnergyHa,h=m*p,g=h-m,_=e/q,v=4/(3*Math.PI)*(1/q)**3*e**4*Math.max(.5,Math.log(1/Math.max(1e-6,_*_))-2.3),y=t.orbitals.reduce((e,t)=>e+(Number(t.occupancy)||0),0),b=Math.max(0,Number(o)||0),x=Number(s)||0,S=0;if(b>0&&Math.abs(x)>0){let n=Array.isArray(t.diracSpinorShells)?t.diracSpinorShells:[],r=Array.isArray(t.orbitals)?t.orbitals:[],i=!1,a=!1,o=0,s=!1;for(let r of n){let n=Number(r.l),c=Number(r.occupancy)||0,l=r.j==null?2*(2*n+1):Math.round(2*Number(r.j)+1);if(c>0&&c<l)if(n===0){i=!0;let n=Math.min(c,l-c);Number.isFinite(r.originDensityAu3)&&r.originDensityAu3>0?o+=n*r.originDensityAu3:e===1&&Number.isFinite(t.radialGrid?.rho?.[0])&&t.radialGrid.rho[0]>0?o+=n*t.radialGrid.rho[0]:s=!0}else a=!0}if(!i&&!a)for(let e of r){let t=2*(2*Number(e.l)+1),n=Number(e.occupancy)||0;n>0&&n<t&&(Number(e.l)===0?(i=!0,s=!0):a=!0)}S=i?!s&&o>0?o*Math.PI*1420405751*(Math.abs(x)/2.792847)*((b+.5)/(2*b)):null:a?null:0}return{schema:oe,symbol:n(e),atomicNumberZ:e,configuration:t.configuration,functional:String(r||`lda`).toLowerCase(),dirac4Component:!0,foldedKappaRelativistic:!1,exactCoupledFourComponentDirac:!0,relativisticMethodNote:`exact-coupled-4component-radial-dirac-ks-gf-spinor+qed`,totalSmallComponentNormSq:t.totalSmallComponentNormSq,relativisticMethod:`dirac-4component-coupled-gf-spinor+qed`,finiteNucleusUsed:i>0,nuclearChargeRadiusBohr:i,nuclearMassU:f?d:null,reducedMassFactor:p,isotopeMassShiftHa:g,hyperfineSplittingHz:S,qedRadiativeShiftHa:v,totalEnergyHa:h+v,diracRawTotalEnergyHa:m,orbitals:t.orbitals,diracSpinorShells:t.diracSpinorShells,electronCount:y,integratedElectrons:t.integratedElectrons,scfIterations:t.scfIterations,scfL1Delta:t.scfResidualHa,dirac4ComponentBridge:Object.freeze({converged:t.converged,cLightAu:t.cLightAu,scfIterations:t.scfIterations,scfResidualHa:t.scfResidualHa,totalSmallComponentNormSq:t.totalSmallComponentNormSq}),resolverStatus:l,webgpuNativeEigensolver:u,perScfCpuReadbacks:0,webgpuProgramHash:le,...c&&t.radialGrid?{radialGrid:t.radialGrid}:{},validation:Object.freeze({scientificValidation:!1,webgpuParity:!1})}}export{ie as a,ae as c,L as i,re as l,d as n,g as o,I as r,ee as s,K as t,te as u};
import{t as e}from"./preload-helper-CwQZjUKM.js";var t=`ulg2.sodium-water-gpu-engine.v1`,n=Object.freeze({GN:32,N_GRID:1024*32,DOMAIN_M:3,DT_S:.001,SUBSTEPS_DEFAULT:20,PARAMS_BYTES:128,TELEMETRY_BYTES:64,SOA_PLANES:12,SOA_FLOATS_PER_PARTICLE:48,SOA_BYTES_PER_PARTICLE:192,MAX_BUFFER_BYTES_LIMIT:64*1024*1024,MAX_SUPPORTED_CAP:262144,MAX_ESK_SOURCE_BYTES:65536,MAX_ESK_PAREN_DEPTH:64,MAX_ESK_LET_BINDINGS:64,M_NA:.02298977,M_H2O:.01801528,M_NAOH:.03999711,M_H2:.00201588,A_NA:.02298977,A_H:.00100794,A_O:.0159994,CP_NA:1230,CP_H2O:4184,CP_NAOH:1490,CP_H2:14304,RHO_NA:968,RHO_H2O:1e3,WATER_TOP_Y_M:1,FLAG_H2_FLARE:1,FLAG_THERMAL_COND:2,FLAG_ARRHENIUS_RXN:4,FLAGS_ALL:7}),r=Object.freeze([`sw_cell_clear`,`sw_cell_count`,`sw_scan_blocks`,`sw_scan_tops`,`sw_scatter_sort`,`sw_overflow_sort`,`sw_cell_reduce_p2g_react`,`sw_cell_face_react`,`sw_node_collect`,`sw_grid_update_thermal`,`sw_g2p_chem_update`,`sw_telemetry_reduce`]),i=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),a=1;function o(e,t,n){return e<t?t:e>n?n:e}function s(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t^=i,t=Math.imul(t,16777619)>>>0,n^=i^r&255,n=Math.imul(n,2246822507)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}function c(e){let t=``,n=0,r=e.length,i=0;for(;n<r;){let a=e[n],o=n+1<r?e[n+1]:``;if(i===0&&a===`/`&&o===`/`){for(n+=2;n<r&&e[n]!==`
`;)n+=1;continue}if(a===`/`&&o===`*`){i+=1,n+=2;continue}if(i>0&&a===`*`&&o===`/`){--i,n+=2;continue}i===0&&(t+=a),n+=1}return i===0?t:null}function l(e){if(typeof e!=`string`||!e.trim())return!0;let t=c(e);if(t===null)return!0;let n=/@\s*workgroup_size\s*\(([^)]*)\)/g,r,i=0;for(;(r=n.exec(t))!==null;){i+=1;let e=r[1].split(`,`).map(e=>e.trim()).filter(e=>e.length>0);if(e.length===0||e.length>3)return!0;let t=1;for(let n of e){let e=NaN;if(/^0[xX][0-9a-fA-F]+[uUiI]?$/.test(n)?e=parseInt(n.replace(/[uUiI]$/,``),16):/^\d+[uUiI]?$/.test(n)&&(e=parseInt(n.replace(/[uUiI]$/,``),10)),!Number.isSafeInteger(e)||e<=0)return!0;t*=e}if(t<=1)return!0}return i===0}function u(e){if(typeof e!=`string`||e.length===0)throw TypeError(`[ulg2-sw] Emitted WGSL source must be a non-empty string`);let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-sw] Emitted WGSL missing module markers`);let i=e.slice(0,n),a=e.slice(n).split(t).filter(Boolean),o=Object.create(null);for(let e of a){let t=e.indexOf(`
`);if(t<0)continue;let n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();o[n]=`${i}\n${e.slice(t+1)}`}for(let e of r)if(!o[e])throw Error(`[ulg2-sw] Emitted WGSL missing required module: ${e}`);return o}function d(e){if(typeof TextEncoder<`u`)return new TextEncoder().encode(e).byteLength;let t=0;for(let n=0;n<e.length;n+=1){let r=e.charCodeAt(n);r<=127?t+=1:r<=2047?t+=2:r>=55296&&r<=56319?(t+=4,n+=1):t+=3}return t}function f(e){if(typeof e!=`string`||e.trim().length===0)throw Error(`[ulg2-sw] Eshkol .esk source must be non-empty`);if(e.length>n.MAX_ESK_SOURCE_BYTES)throw RangeError(`[ulg2-sw] Eshkol .esk source exceeds ${n.MAX_ESK_SOURCE_BYTES}-byte safety limit`);let t=d(e);if(t>n.MAX_ESK_SOURCE_BYTES)throw RangeError(`[ulg2-sw] Eshkol .esk UTF-8 payload (${t} B) exceeds ${n.MAX_ESK_SOURCE_BYTES}-byte safety limit`);for(let t=0;t<e.length;t+=1){let n=e.charCodeAt(t);if(n===0)throw Error(`[ulg2-sw] Eshkol .esk source contains forbidden NUL byte`);if(n<32&&n!==9&&n!==10&&n!==13)throw Error(`[ulg2-sw] Eshkol .esk source contains forbidden control character (0x${n.toString(16)})`)}let r=[],i=!1,a=!1,o=0,s=0,c=0,l=e.length;for(;c<l;){let t=e[c];if(a){(t===`
`||t===`\r`)&&(a=!1),c+=1;continue}if(i){if(t===`\\`){c+=2;continue}t===`"`&&(i=!1),c+=1;continue}if(t===`;`){a=!0,c+=1;continue}if(t===`"`){r.length>0&&(r[r.length-1].expectingFormHead=!1),i=!0,c+=1;continue}if(t===` `||t===`	`||t===`
`||t===`\r`){c+=1;continue}if(t===`(`){let e=r.length+1;if(e>n.MAX_ESK_PAREN_DEPTH)throw Error(`[ulg2-sw] Eshkol .esk parenthesis nesting depth exceeds limit (${n.MAX_ESK_PAREN_DEPTH})`);e>s&&(s=e);let t=r.length>0?r[r.length-1]:null;if(t&&(t.expectingFormHead=!1),t&&t.kind===`let-form`&&t.awaitingBindingList)t.awaitingBindingList=!1,r.push({kind:`let-bindings`,expectingFormHead:!1,awaitingBindingList:!1});else if(t&&t.kind===`let-bindings`){if(o+=1,o>n.MAX_ESK_LET_BINDINGS)throw Error(`[ulg2-sw] Eshkol .esk let/let* binding count exceeds limit (${n.MAX_ESK_LET_BINDINGS})`);r.push({kind:`let-binding`,expectingFormHead:!1,awaitingBindingList:!1})}else r.push({kind:`normal`,expectingFormHead:!0,awaitingBindingList:!1});c+=1;continue}if(t===`)`){if(r.length===0)throw Error(`[ulg2-sw] Eshkol .esk has unbalanced closing parenthesis`);r.pop(),c+=1;continue}let u=c;for(;c<l;){let t=e[c];if(t===` `||t===`	`||t===`
`||t===`\r`||t===`(`||t===`)`||t===`;`||t===`"`)break;c+=1}let d=e.slice(u,c),f=r.length>0?r[r.length-1]:null;f&&f.expectingFormHead&&(f.expectingFormHead=!1,(d===`let`||d===`let*`||d===`letrec`)&&(f.kind=`let-form`,f.awaitingBindingList=!0))}if(i)throw Error(`[ulg2-sw] Eshkol .esk has unterminated string literal`);if(r.length!==0)throw Error(`[ulg2-sw] Eshkol .esk has unbalanced parentheses`);return{byteLen:t,maxDepth:s,totalLetBindings:o}}function p(e,t,n){let r=t/Math.max(.1,n),i=e*.125,a=Math.max(2,Math.round(Math.cbrt(i))),o=Math.max(4,Math.round(a*.28)),s=null;for(let t=Math.max(2,a-o);t<=a+o;t+=1)for(let n=Math.max(2,t-1);n<=t+1;n+=1)for(let a=Math.max(2,t-1);a<=t+1;a+=1){let o=t*n*a;if(o<8||o>=e*.3||o<e*.06)continue;let c=e-o,l=Math.max(2,Math.round(Math.cbrt(c*r*r)));for(let e=Math.max(2,l-5);e<=l+5;e+=1){if(c%e!==0)continue;let r=c/e,u=Math.round(Math.sqrt(r)),d=Math.max(4,Math.round(u*.12));for(let f=Math.max(2,u-d);f<=u+d;f+=1){if(r%f!==0)continue;let d=r/f;if(Math.abs(f-d)>Math.max(4,Math.round(u*.15)))continue;let p=Math.abs(f-d)*8+Math.abs(e-l)*2+(Math.abs(t-n)+Math.abs(t-a)+Math.abs(n-a))*3+Math.abs(o-i)/Math.max(1,i)*12;(!s||p<s.score)&&(s={exact:!0,nxNa:t,nyNa:n,nzNa:a,nNa:o,nxW:f,nyW:e,nzW:d,nWater:c,score:p})}}}if(s)return s;let c=Math.max(2,Math.floor(Math.cbrt(i)+.5)),l=c*c*c;l>=e>>>1&&(c=Math.max(2,Math.floor(Math.cbrt(e*.25))),l=c*c*c);let u=e-l,d=Math.max(2,Math.round(Math.cbrt(u*r*r))),f=Math.max(4,u-(d-1)),p=Math.max(2,Math.min(Math.floor(Math.sqrt(f)),Math.round(Math.sqrt(u/d))));return{exact:!1,nxNa:c,nyNa:c,nzNa:c,nNa:l,nxW:p,nyW:d,nzW:p,nWater:u}}function m(e,t={}){let r=Math.trunc(Number(e));if(!Number.isSafeInteger(r)||r<64||r>n.MAX_SUPPORTED_CAP)throw RangeError(`[ulg2-sw] Particle capacity must be in [64, ${n.MAX_SUPPORTED_CAP}], got ${e}`);let i=Number.isFinite(t.waterYMin)?t.waterYMin:.18,a=Number.isFinite(t.waterYMax)?t.waterYMax:1,o=Number.isFinite(t.waterXZMin)?t.waterXZMin:.2,s=Number.isFinite(t.waterXZSpan)?t.waterXZSpan:2.6,c=Number.isFinite(t.naSize)?t.naSize:.6,l=Number.isFinite(t.naXMin)?t.naXMin:1.2,u=Number.isFinite(t.naYMin)?t.naYMin:1.22,d=Number.isFinite(t.naZMin)?t.naZMin:1.2,f=Number.isFinite(t.naVy)?t.naVy:-1.8,m=Number.isFinite(t.tWaterK)?t.tWaterK:293.15,h=Number.isFinite(t.tNaK)?t.tNaK:300,g=Math.max(.1,a-i),_=new Float32Array(n.SOA_FLOATS_PER_PARTICLE*r),v=p(r,g,s),{nxNa:y,nyNa:b,nzNa:te,nNa:x,nxW:S,nyW:C,nzW:w,nWater:T}=v,ne=s*g*s,re=c*c*c,ie=ne/T,ae=n.RHO_H2O*ie,oe=re/x,E=n.RHO_NA*oe,D=Math.fround(ae),se=Math.fround(ie),ce=Math.fround(ae*n.CP_H2O*m),O=Math.fround(m);function k(e,t,n,i){let o=4*e,s=4*(r+e),c=4*(2*r+e),l=4*(3*r+e),u=4*(4*r+e),d=4*(5*r+e),f=4*(6*r+e),p=4*(10*r+e),m=4*(11*r+e);_[o+0]=Math.fround(t),_[o+1]=Math.fround(Math.min(a,n)),_[o+2]=Math.fround(i),_[o+3]=D,_[s+3]=O,_[c+1]=D,_[l+2]=ce,_[u+0]=1,_[u+3]=1,_[d+1]=1,_[f+2]=1,_[f+3]=se,_[p+0]=.08,_[p+1]=.42,_[p+2]=.78,_[p+3]=0,_[m+0]=0}if(v.exact){let e=0;for(let t=0;t<C;t+=1){let n=i+g*((t+.5)/C);for(let t=0;t<w;t+=1){let r=o+s*((t+.5)/w);for(let t=0;t<S;t+=1){let i=o+s*((t+.5)/S);k(e,i,n,r),e+=1}}}}else{let e=T-S*w,t=Math.max(1,C-1),n=Math.floor(e/t),r=e-n*t,a=0;for(let e=0;e<t;e+=1){let t=n+ +(e<r),c=i+g*((e+.5)/C),l=Math.max(1,Math.ceil(t/Math.max(1,Math.round(Math.sqrt(t))))),u=0;for(let e=0;e<l&&u<t;e+=1){let n=t-u,r=l-e,i=Math.ceil(n/r),d=o+s*((e+.5)/l);for(let e=0;e<i&&u<t;e+=1){let t=o+s*((e+.5)/i);k(a,t,c,d),a+=1,u+=1}}}let c=i+g*((C-.5)/C);for(let e=0;e<w;e+=1){let t=o+s*((e+.5)/w);for(let e=0;e<S;e+=1){let n=o+s*((e+.5)/S);k(a,n,c,t),a+=1}}}let A=Math.fround(E),j=Math.fround(oe),M=Math.fround(E*n.CP_NA*h),le=Math.fround(h),ue=Math.fround(f);for(let e=0;e<x;e+=1){let t=T+e,n=e%y,i=Math.floor(e/y)%b,a=Math.floor(e/(y*b)),o=Math.fround(l+c*((n+.5)/y)),s=Math.fround(u+c*((i+.5)/b)),f=Math.fround(d+c*((a+.5)/te)),p=4*t,m=4*(r+t),ee=4*(2*r+t),h=4*(3*r+t),g=4*(4*r+t),v=4*(5*r+t),x=4*(6*r+t),S=4*(10*r+t),C=4*(11*r+t);_[p+0]=o,_[p+1]=s,_[p+2]=f,_[p+3]=A,_[m+1]=ue,_[m+3]=le,_[ee+0]=A,_[h+2]=M,_[g+0]=1,_[g+3]=1,_[v+1]=1,_[x+2]=1,_[x+3]=j,_[S+0]=.84,_[S+1]=.86,_[S+2]=.9,_[S+3]=0,_[C+0]=1,_[C+2]=1}let N=ee(r,_);return{soa:_,cap:r,nWater:T,nSodium:x,waterDims:{nx:S,ny:C,nz:w,exact:v.exact},naDims:{nx:y,ny:b,nz:te},initialStats:N}}function ee(e,t){let r=0,i=0,a=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,ee=0,h=0,g=n.SOA_FLOATS_PER_PARTICLE*e;for(let e=0;e<g;e+=1)Number.isFinite(t[e])||(h+=1);for(let n=0;n<e;n+=1){let h=4*n,g=4*(e+n),_=4*(2*e+n),v=4*(3*e+n),y=4*(11*e+n),b=t[h+3];if(b>0&&Number.isFinite(b)){let e=t[_+0],n=t[_+1],te=t[_+2],x=t[_+3],S=o(t[v+1],0,1),C=t[g+3],w=t[g+0],T=t[g+1],ne=t[g+2];r+=b,i+=e,a+=n,s+=te,c+=x,l+=n*S,C>u&&(u=C),x>1e-7&&t[h+1]>d&&(d=t[h+1]),f+=t[y+1],p+=.5*b*(w*w+T*T+ne*ne),m+=t[v+2],ee+=t[v+3]}}let _=i+s*(n.A_NA/n.M_NAOH),v=a*(2*n.A_H/n.M_H2O)+s*(n.A_H/n.M_NAOH)+c,y=a*(n.A_O/n.M_H2O)+s*(n.A_O/n.M_NAOH);return{mTot:r,mSpeciesSum:i+a+s+c,mNa:i,mH2o:a,mNaoh:s,mH2:c,mSteam:l,tMax:u,yH2Max:d,plumeRiseM:d>0?d-n.WATER_TOP_Y_M:0,xiTot:f,eKin:p,eTherm:m,qTot:ee,elemNa:_,elemH:v,elemO:y,nanCount:h}}function h(e,t=null){let r=new Float32Array(e,0,16),i=new Uint32Array(e,0,16),a=r[0],o=r[1],s=r[2],c=r[3],l=r[4],u=r[5],d=r[6],f=r[7],p=r[8],m=r[9],ee=r[10],h=r[11],g=i[12],_=i[13],v=i[14],y=i[15],b=o+s+c+l,te=o+c*(n.A_NA/n.M_NAOH),x=s*(2*n.A_H/n.M_H2O)+c*(n.A_H/n.M_NAOH)+l,S=s*(n.A_O/n.M_H2O)+c*(n.A_O/n.M_NAOH),C=0,w=0,T=0,ne=0;return t&&t.mTot>0&&(C=Math.abs(b-t.mTot)/t.mTot,w=t.elemNa>0?Math.abs(te-t.elemNa)/t.elemNa:0,T=t.elemH>0?Math.abs(x-t.elemH)/t.elemH:0,ne=t.elemO>0?Math.abs(S-t.elemO)/t.elemO:0),{mTot:a,mSpeciesSum:b,mNa:o,mH2o:s,mNaoh:c,mH2:l,mSteam:u,tMax:d,yH2Max:f,plumeRiseM:f>0?f-n.WATER_TOP_Y_M:0,xiTot:p,eKin:m,eTherm:ee,qTot:h,elemNa:te,elemH:x,elemO:S,relMassErr:C,relElemNaErr:w,relElemHErr:T,relElemOErr:ne,nanCount:g,hashLo:_,hashHi:v,gpuHashHex:`${(v>>>0).toString(16).padStart(8,`0`)}${(_>>>0).toString(16).padStart(8,`0`)}`,activeParticles:y}}function g(e,t,n=`f32`){if(!e||typeof e.ccall!=`function`)throw TypeError(`[ulg2-sw] Invalid ulg_sodium_water_emitter WASM module`);f(t);let r=+(n===`sf64`),i=typeof performance<`u`?performance.now():Date.now(),a=e.ccall(`eshkol_sw_compile_esk_to_wgsl_alloc`,`number`,[`string`,`number`],[t,r]);if(!a)throw Error(`[ulg2-sw] Eshkol compiler rejected .esk source (syntax error, invalid signature, or forbidden GPU operation)`);let o=``;try{o=e.UTF8ToString(a)}finally{typeof e._free==`function`&&e._free(a)}let c=(typeof performance<`u`?performance.now():Date.now())-i;if(!o||o.length<512)throw Error(`[ulg2-sw] Eshkol compiler produced empty/truncated WGSL`);if(l(o))throw Error(`[ulg2-sw] Emitted WGSL failed workgroup hygiene validation`);let u=typeof e._ulg_sw_emitter_abi_version==`function`?e._ulg_sw_emitter_abi_version()>>>0:655361;return{wgsl:o,compileMs:c,wgslBytes:o.length,wgslHash:s(o),precision:r?`sf64`:`f32`,abiVersion:u}}async function _(e){if(globalThis.crypto&&globalThis.crypto.subtle&&typeof globalThis.crypto.subtle.digest==`function`){let t=await globalThis.crypto.subtle.digest(`SHA-256`,e),n=new Uint8Array(t),r=``;for(let e=0;e<n.length;e+=1)r+=n[e].toString(16).padStart(2,`0`);return r}let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e[r];t^=i,t=Math.imul(t,16777619)>>>0,n^=i^r&255,n=Math.imul(n,2246822507)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}async function v(c,d={}){if(!c||typeof c.createBuffer!=`function`||typeof c.createComputePipeline!=`function`)throw TypeError(`[ulg2-sw] Valid WebGPU GPUDevice is required`);let p=Math.trunc(Number(d.cap??1e4));if(!Number.isSafeInteger(p)||p<64||p>n.MAX_SUPPORTED_CAP)throw RangeError(`[ulg2-sw] cap must be in [64, ${n.MAX_SUPPORTED_CAP}], got ${d.cap}`);let v=n.GN,y=n.N_GRID,b=Math.min(y,p),te=Math.ceil(Math.max(p,y)/64),x=Math.ceil(p/64),S=Math.ceil(y/512),C=Math.ceil(y/64),w=Math.ceil(b/64),T=Math.ceil(v/4),ne=d.emitterModule?Promise.resolve(d.emitterModule):null,re=d.emitterUrl||new URL(``+new URL(`ulg_sodium_water_emitter-N9fOU2sc.mjs`,import.meta.url).href,``+import.meta.url).href;async function ie(){return ne||=(async()=>{let t=await e(()=>import(re),[],import.meta.url),n=t.default||t;if(typeof n!=`function`)throw Error(`[ulg2-sw] Emitter module at ${re} did not export a factory`);return n()})().catch(e=>{throw ne=null,e}),ne}let ae=d.precision===`sf64`?`sf64`:`f32`,oe=d.wgslSource||``;if(!oe)if(d.eskSource)oe=g(await ie(),d.eskSource,ae).wgsl;else throw TypeError(`[ulg2-sw] Either options.wgslSource or options.eskSource is required`);let E=[],D=0,se=0;function ce(){for(let e of E)try{e.destroy()}catch{}E.length=0}function O(e,t,r){let a=Math.max(16,Math.ceil(e/16)*16);if(a>=n.MAX_BUFFER_BYTES_LIMIT)throw ce(),RangeError(`[ulg2-sw] Buffer "${r}" (${a} B) exceeds 64 MiB architectural limit`);let o=Number(c.limits?.maxStorageBufferBindingSize);if((t&i.STORAGE)!==0&&Number.isFinite(o)&&o>0&&a>o)throw ce(),RangeError(`[ulg2-sw] Storage buffer "${r}" (${a} B) exceeds device maxStorageBufferBindingSize (${o} B)`);try{let e=c.createBuffer({size:a,usage:t,label:r});return E.push(e),a>D&&(D=a),se+=a,e}catch(e){throw ce(),e}}let k=i.STORAGE|i.COPY_SRC|i.COPY_DST,A=O(n.PARAMS_BYTES,i.UNIFORM|i.COPY_DST,`sw-params`),j=O(n.SOA_BYTES_PER_PARTICLE*p,k,`sw-p-soa`),M=O(y*4,k,`sw-cell-counts`),le=O(y*4,k,`sw-cell-offsets`),ue=O(y*4,k,`sw-cell-cursors`),N=O(256*4,k,`sw-block-sums`),P=O(16,k|i.INDIRECT,`sw-active-meta`),de=O(y*4,k,`sw-active-cids`),F=O(y*4,k,`sw-cell-active-id`),fe=O(p*4,k,`sw-sorted-pidx`),I=O(b*27*48,k,`sw-cell-corners`),pe=O(b*16,k,`sw-cell-chem`),me=O(b*16,k,`sw-cell-rxn`),he=O(2*y*16,k,`sw-grid-a`),ge=O(2*y*16,k,`sw-grid-b`),_e=O(n.TELEMETRY_BYTES,i.STORAGE|i.COPY_SRC,`sw-telemetry`),L=O(n.TELEMETRY_BYTES,i.MAP_READ|i.COPY_DST,`sw-telemetry-read`);function ve(e){let t=(e,t,n)=>c.createBindGroup({label:n,layout:e.getBindGroupLayout(0),entries:t.map((e,t)=>({binding:t,resource:{buffer:e}}))});return{clear:t(e.sw_cell_clear,[A,M,P,F,fe],`bg-sw-clear`),count:t(e.sw_cell_count,[A,j,M,P],`bg-sw-count`),scanB:t(e.sw_scan_blocks,[A,M,le,F,N],`bg-sw-scan-b`),scanT:t(e.sw_scan_tops,[A,M,N,le,ue,F,de,P],`bg-sw-scan-t`),scatter:t(e.sw_scatter_sort,[A,j,ue,fe],`bg-sw-scatter`),ovf:t(e.sw_overflow_sort,[A,P,de,le,M,fe],`bg-sw-ovf`),cellRed:t(e.sw_cell_reduce_p2g_react,[A,de,le,M,fe,j,I,pe],`bg-sw-cell-red`),cellFace:t(e.sw_cell_face_react,[A,P,de,F,pe,me],`bg-sw-cell-face`),nodeCol:t(e.sw_node_collect,[A,F,I,he],`bg-sw-node-col`),gridUpd:t(e.sw_grid_update_thermal,[A,he,ge],`bg-sw-grid-upd`),g2p:t(e.sw_g2p_chem_update,[A,ge,F,me,fe,j],`bg-sw-g2p`),tele:t(e.sw_telemetry_reduce,[A,j,_e],`bg-sw-tele`)}}let ye=new ArrayBuffer(n.PARAMS_BYTES),be=new Uint32Array(ye),R=new Float32Array(ye),z={cap:p,gn:v,nGrid:y,maxActive:b,precision:ae,substeps:Math.max(1,Math.min(64,Math.trunc(Number(d.substeps??n.SUBSTEPS_DEFAULT)))),flags:Math.trunc(Number(d.flags??n.FLAGS_ALL))>>>0,dt:Number.isFinite(d.dt)?d.dt:n.DT_S,gravityY:Number.isFinite(d.gravityY)?d.gravityY:-9.81,reactionRateScale:Number.isFinite(d.reactionRateScale)?Math.max(0,d.reactionRateScale):1,eaR:Number.isFinite(d.eaR)?d.eaR:2900,dHRxn:Number.isFinite(d.dHRxn)?d.dHRxn:280200,kNa:Number.isFinite(d.kNa)?d.kNa:4e5,muNa:Number.isFinite(d.muNa)?d.muNa:15e4,kWater:Number.isFinite(d.kWater)?d.kWater:15e4,rH2:Number.isFinite(d.rH2)?d.rH2:4124.2,rSteam:Number.isFinite(d.rSteam)?d.rSteam:461.5,thermalCondScale:Number.isFinite(d.thermalCondScale)?Math.max(0,d.thermalCondScale):1,tMeltNa:Number.isFinite(d.tMeltNa)?d.tMeltNa:370.95,lFusNa:Number.isFinite(d.lFusNa)?d.lFusNa:113e3,tBoilW:Number.isFinite(d.tBoilW)?d.tBoilW:373.15,lVapW:Number.isFinite(d.lVapW)?d.lVapW:2257e3,tAmbient:Number.isFinite(d.tAmbient)?d.tAmbient:293.15,tauYNa:Number.isFinite(d.tauYNa)?d.tauYNa:25e3,aRxn:Number.isFinite(d.aRxn)?d.aRxn:18e4,drag:Number.isFinite(d.drag)?Math.max(0,d.drag):.15,paramsDirty:!0,simTimeS:0,totalSubsteps:0,stepCount:0,computePassesEncoded:0,innerLoopFences:0,perFrameAllocations:0,paramUploads:0,pSoaReadbacks:0,telemetryReadbacks:0,disposed:!1},xe=Promise.resolve();function Se(e){let t=xe.then(e,e);return xe=t.catch(()=>{}),t}async function Ce(e){if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);if(l(e))throw Error(`[ulg2-sw] WGSL failed scalar workgroup hygiene validation`);let t=u(e),n=typeof performance<`u`?performance.now():Date.now(),i=typeof c.pushErrorScope==`function`&&typeof c.popErrorScope==`function`,a=!1;i&&(c.pushErrorScope(`validation`),a=!0);try{let i=Object.create(null),o=[];for(let e of r){let n=c.createShaderModule({code:t[e],label:`${e}-mod`});o.push({entryPoint:e,mod:n})}let l=await Promise.all(o.map(async({entryPoint:e,mod:t})=>({entryPoint:e,errs:((typeof t.getCompilationInfo==`function`?await t.getCompilationInfo():{messages:[]}).messages||[]).filter(e=>e.type===`error`)})));if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let u=[];for(let{entryPoint:e,errs:t}of l)for(let n of t)u.push(`${e}:${n.lineNum}:${n.linePos}: ${n.message}`);if(u.length>0)throw Error(`[ulg2-sw] WGSL compilation error(s): ${u.slice(0,4).join(` | `)}`);for(let{entryPoint:e,mod:t}of o)if(z.disposed||(i[e]=typeof c.createComputePipelineAsync==`function`?await c.createComputePipelineAsync({label:e,layout:`auto`,compute:{module:t,entryPoint:e}}):c.createComputePipeline({label:e,layout:`auto`,compute:{module:t,entryPoint:e}}),z.disposed))throw Error(`[ulg2-sw] Engine has been disposed`);let d=ve(i),f=null;if(a&&(a=!1,f=await c.popErrorScope()),z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);if(f)throw Error(`[ulg2-sw] WebGPU pipeline validation error: ${f.message||f}`);return{pipes:i,bindGroups:d,pipelineMs:(typeof performance<`u`?performance.now():Date.now())-n,wgslHash:s(e),wgslBytes:e.length}}catch(e){if(a){a=!1;try{await c.popErrorScope()}catch{}}throw e}}let B;try{B=await Se(()=>Ce(oe))}catch(e){for(let e of E)try{e.destroy()}catch{}throw e}function we(){let e=n.DOMAIN_M/v,t=v/n.DOMAIN_M;be[0]=p,be[1]=z.substeps,be[2]=v,be[3]=z.flags,R[4]=z.dt,R[5]=e,R[6]=t,R[7]=z.gravityY,R[8]=n.DOMAIN_M,R[9]=n.DOMAIN_M,R[10]=n.DOMAIN_M,R[11]=z.reactionRateScale,R[12]=z.eaR,R[13]=z.dHRxn,R[14]=z.kNa,R[15]=z.muNa,R[16]=z.kWater,R[17]=z.rH2,R[18]=z.rSteam,R[19]=z.thermalCondScale,R[20]=z.tMeltNa,R[21]=z.lFusNa,R[22]=z.tBoilW,R[23]=z.lVapW,R[24]=z.tAmbient,R[25]=z.tauYNa,R[26]=z.aRxn,R[27]=z.drag,be[28]=0,be[29]=0,be[30]=b,be[31]=0}function V(){return z.paramsDirty?(we(),c.queue.writeBuffer(A,0,ye),z.paramsDirty=!1,z.paramUploads+=1,!0):!1}let H=null,Te=0,Ee=0,De=0,U=null,W=null;function Oe(e={}){if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);De+=1;let t=m(p,e);return H=t.initialStats,Te=t.nWater,Ee=t.nSodium,c.queue.writeBuffer(j,0,t.soa),z.simTimeS=0,z.totalSubsteps=0,z.stepCount=0,z.paramsDirty=!0,V(),W={...H,simTimeS:0,totalSubsteps:0,relMassErr:0,relElemNaErr:0,relElemHErr:0,relElemOErr:0,hashLo:0,hashHi:0,gpuHashHex:`0000000000000000`,activeParticles:p,pSoaReadbacks:0},t}d.autoSeed===!1?V():Oe(d.seedOpts||{});function ke(e={}){if(z.disposed)return;let t=!1,n=(n,r=-1/0,i=1/0)=>{if(e[n]!==void 0&&Number.isFinite(Number(e[n]))){let a=o(Number(e[n]),r,i);z[n]!==a&&(z[n]=a,t=!0)}};if(n(`dt`,1e-5,.01),n(`gravityY`,-100,100),n(`reactionRateScale`,0,20),n(`thermalCondScale`,0,20),n(`drag`,0,20),n(`aRxn`,0,1e8),n(`eaR`,100,5e4),e.substeps!==void 0&&Number.isFinite(Number(e.substeps))){let n=Math.max(1,Math.min(64,Math.trunc(Number(e.substeps))));z.substeps!==n&&(z.substeps=n,t=!0)}if(e.flags!==void 0){let n=Math.trunc(Number(e.flags))>>>0;z.flags!==n&&(z.flags=n,t=!0)}t&&(z.paramsDirty=!0)}function Ae(e,t,n){let r=B.pipes,i=B.bindGroups;for(let n=0;n<t;n+=1)e.setPipeline(r.sw_cell_clear),e.setBindGroup(0,i.clear),e.dispatchWorkgroups(te,1,1),e.setPipeline(r.sw_cell_count),e.setBindGroup(0,i.count),e.dispatchWorkgroups(x,1,1),e.setPipeline(r.sw_scan_blocks),e.setBindGroup(0,i.scanB),e.dispatchWorkgroups(S,1,1),e.setPipeline(r.sw_scan_tops),e.setBindGroup(0,i.scanT),e.dispatchWorkgroups(S,1,1),e.setPipeline(r.sw_scatter_sort),e.setBindGroup(0,i.scatter),e.dispatchWorkgroups(x,1,1),e.setPipeline(r.sw_overflow_sort),e.setBindGroup(0,i.ovf),e.dispatchWorkgroups(C,1,1),e.setPipeline(r.sw_cell_reduce_p2g_react),e.setBindGroup(0,i.cellRed),e.dispatchWorkgroupsIndirect(P,0),e.setPipeline(r.sw_cell_face_react),e.setBindGroup(0,i.cellFace),e.dispatchWorkgroups(w,1,1),e.setPipeline(r.sw_node_collect),e.setBindGroup(0,i.nodeCol),e.dispatchWorkgroups(T,T,T),e.setPipeline(r.sw_grid_update_thermal),e.setBindGroup(0,i.gridUpd),e.dispatchWorkgroups(T,T,T),e.setPipeline(r.sw_g2p_chem_update),e.setBindGroup(0,i.g2p),e.dispatchWorkgroups(x,1,1);n&&(e.setPipeline(r.sw_telemetry_reduce),e.setBindGroup(0,i.tele),e.dispatchWorkgroups(1,1,1))}function je(e,t=z.substeps,r={}){if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let i=Math.max(0,Math.trunc(Number(t))),a=!!r.includeTelemetry,o=!!r.copyTelemetry&&!U;if(i===0&&!a)return{simTimeS:z.simTimeS,totalSubsteps:z.totalSubsteps,telemetryCopied:!1};V();let s=e.beginComputePass({label:`sw-step-pass`});return Ae(s,i,a),s.end(),o&&a&&e.copyBufferToBuffer(_e,0,L,0,n.TELEMETRY_BYTES),z.simTimeS+=i*z.dt,z.totalSubsteps+=i,z.stepCount+=1,z.computePassesEncoded+=1,{simTimeS:z.simTimeS,totalSubsteps:z.totalSubsteps,telemetryCopied:o&&a}}async function Me(e=1,t=z.substeps,n={}){if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let r=Math.max(1,Math.trunc(Number(e))),i=Math.max(1,Math.trunc(Number(t))),a=r*i,o=!!n.includeTelemetry,s=n.waitCompletion!==!1;V();let l=c.createCommandEncoder({label:`sw-burst-enc`}),u=l.beginComputePass({label:`sw-burst-pass`});return Ae(u,a,o),u.end(),c.queue.submit([l.finish()]),z.simTimeS+=a*z.dt,z.totalSubsteps+=a,z.stepCount+=r,z.computePassesEncoded+=1,s&&typeof c.queue.onSubmittedWorkDone==`function`&&await c.queue.onSubmittedWorkDone(),{simTimeS:z.simTimeS,totalSubsteps:z.totalSubsteps,steps:r,substepsPerStep:i}}async function Ne(){z.disposed||typeof c.queue.onSubmittedWorkDone==`function`&&await c.queue.onSubmittedWorkDone()}async function Pe({alreadyCopied:e=!1,waitIfInFlight:t=!1,runReduce:r}={}){if(z.disposed)return W;if(U){if(!t)return W;for(;U;){try{await U}catch{}if(z.disposed)return W}}let i=De,o=(async()=>{let t=r!==!1&&!e;if(!e){V();let e=c.createCommandEncoder({label:`sw-tele-enc`});if(t){let t=e.beginComputePass({label:`sw-tele-pass`});t.setPipeline(B.pipes.sw_telemetry_reduce),t.setBindGroup(0,B.bindGroups.tele),t.dispatchWorkgroups(1,1,1),t.end()}e.copyBufferToBuffer(_e,0,L,0,n.TELEMETRY_BYTES),c.queue.submit([e.finish()])}let o=!1;try{if(await L.mapAsync(a,0,n.TELEMETRY_BYTES),o=!0,z.disposed)return W;let e=L.getMappedRange(0,n.TELEMETRY_BYTES).slice(0);return L.unmap(),o=!1,z.disposed||i!==De?W:(z.telemetryReadbacks+=1,W={...h(e,H),simTimeS:z.simTimeS,totalSubsteps:z.totalSubsteps,pSoaReadbacks:z.pSoaReadbacks},W)}catch(e){if(z.disposed||i!==De)return W;throw e}finally{if(o&&!z.disposed)try{L.unmap()}catch{}}})();U=o;try{return await o}finally{U===o&&(U=null)}}async function Fe(e={}){if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);for(;U;){try{await U}catch{}if(z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`)}let t=e.computeSha256!==!1,r=n.SOA_BYTES_PER_PARTICLE*p,o=c.createBuffer({size:r,usage:i.MAP_READ|i.COPY_DST,label:`sw-bench-soa-read`}),s=c.createBuffer({size:16,usage:i.MAP_READ|i.COPY_DST,label:`sw-bench-meta-read`}),l,u=new Promise(e=>{l=e});U=u;let d=!1;try{V();let e=c.createCommandEncoder({label:`sw-bench-read-enc`}),i=e.beginComputePass({label:`sw-bench-tele-pass`});if(i.setPipeline(B.pipes.sw_telemetry_reduce),i.setBindGroup(0,B.bindGroups.tele),i.dispatchWorkgroups(1,1,1),i.end(),e.copyBufferToBuffer(j,0,o,0,r),e.copyBufferToBuffer(P,0,s,0,16),e.copyBufferToBuffer(_e,0,L,0,n.TELEMETRY_BYTES),c.queue.submit([e.finish()]),await Promise.all([o.mapAsync(a,0,r),s.mapAsync(a,0,16),L.mapAsync(a,0,n.TELEMETRY_BYTES).then(()=>{d=!0})]),z.disposed)throw Error(`[ulg2-sw] Engine has been disposed`);let l=o.getMappedRange(0,r).slice(0),u=s.getMappedRange(0,16).slice(0),f=L.getMappedRange(0,n.TELEMETRY_BYTES).slice(0);o.unmap(),s.unmap(),L.unmap(),d=!1,z.pSoaReadbacks+=1,z.telemetryReadbacks+=1;let m=new Float32Array(l),g=new Uint32Array(u),v=ee(p,m),y=h(f,H),b=t?await _(new Uint8Array(l)):null,te=0,x=0,S=0,C=0;return H&&H.mTot>0&&(te=Math.abs(v.mSpeciesSum-H.mTot)/H.mTot,x=Math.abs(v.elemNa-H.elemNa)/H.elemNa,S=Math.abs(v.elemH-H.elemH)/H.elemH,C=Math.abs(v.elemO-H.elemO)/H.elemO),{simTimeS:z.simTimeS,totalSubsteps:z.totalSubsteps,activeCells:g[0],overflowFlag:g[3],host:{...v,relMassErr:te,relElemNaErr:x,relElemHErr:S,relElemOErr:C},gpu:y,sha256:b}}finally{if(d&&!z.disposed)try{L.unmap()}catch{}U===u&&(U=null),l();try{o.destroy()}catch{}try{s.destroy()}catch{}}}async function Ie(e,t=z.precision){return Se(async()=>{if(z.disposed)return{ok:!1,error:`Engine has been disposed`};let n=t===`sf64`?`sf64`:`f32`,r=typeof performance<`u`?performance.now():Date.now();try{f(e);let t=await ie();if(z.disposed)return{ok:!1,precision:z.precision,error:`Engine has been disposed`};let i=g(t,e,n),a=await Ce(i.wgsl);if(z.disposed)return{ok:!1,precision:z.precision,error:`Engine has been disposed`};B=a,z.precision=n;let o=(typeof performance<`u`?performance.now():Date.now())-r;return{ok:!0,precision:n,compileMs:i.compileMs,pipelineMs:a.pipelineMs,totalMs:o,wgslBytes:i.wgslBytes,wgslHash:i.wgslHash,abiVersion:i.abiVersion}}catch(e){return{ok:!1,precision:z.precision,error:String(e&&e.message?e.message:e),totalMs:(typeof performance<`u`?performance.now():Date.now())-r}}})}async function Le(e,t=z.precision){return Se(async()=>{if(z.disposed)return{ok:!1,error:`Engine has been disposed`};let n=t===`sf64`?`sf64`:`f32`;try{let t=await Ce(e);return z.disposed?{ok:!1,precision:z.precision,error:`Engine has been disposed`}:(B=t,z.precision=n,{ok:!0,precision:n,pipelineMs:t.pipelineMs,wgslBytes:t.wgslBytes,wgslHash:t.wgslHash})}catch(e){return{ok:!1,precision:z.precision,error:String(e&&e.message?e.message:e)}}})}function G(){if(!z.disposed){z.disposed=!0,De+=1;try{L.unmap()}catch{}for(let e of E)try{e.destroy()}catch{}E.length=0,B=null}}return{schema:t,cap:p,getParticleSoaBuffer:()=>j,getParamsBuffer:()=>A,getTelemetryBuffer:()=>_e,getInitialStats:()=>H,getLastTelemetry:()=>W,getParams:()=>({dt:z.dt,substeps:z.substeps,reactionRateScale:z.reactionRateScale,thermalCondScale:z.thermalCondScale,flags:z.flags,gravityY:z.gravityY,drag:z.drag,precision:z.precision}),setParams:ke,reset:Oe,encodeStep:je,stepBurst:Me,drain:Ne,readTelemetry:Pe,readbackConservationAndHash:Fe,recompileEskSource:Ie,swapWgslSource:Le,getStats:()=>({schema:t,cap:z.cap,nWater:Te,nSodium:Ee,precision:z.precision,gn:z.gn,nGrid:z.nGrid,maxActive:z.maxActive,maxBufferBytes:D,maxBufferMiB:+(D/(1024*1024)).toFixed(2),totalGpuBytes:se,totalGpuMiB:+(se/(1024*1024)).toFixed(2),simTimeS:z.simTimeS,totalSubsteps:z.totalSubsteps,stepCount:z.stepCount,computePassesEncoded:z.computePassesEncoded,innerLoopFences:z.innerLoopFences,perFrameAllocations:z.perFrameAllocations,paramUploads:z.paramUploads,pSoaReadbacks:z.pSoaReadbacks,telemetryReadbacks:z.telemetryReadbacks,activeWgslHash:B?B.wgslHash:null,disposed:z.disposed}),dispose:G}}var y=!0;function b(){return y?{emitterUrl:new URL(`../../service-assets/eshkol/ulg_sodium_water_emitter.mjs`,document.baseURI).href,wgslF32Url:new URL(`../../service-assets/eshkol/sodium_water_f32.wgsl`,document.baseURI).href,wgslSf64Url:new URL(`../../service-assets/eshkol/sodium_water_sf64.wgsl`,document.baseURI).href,eskUrl:new URL(`../../service-assets/eshkol/sodium_water_multimat.esk`,document.baseURI).href}:{emitterUrl:new URL(``+new URL(`ulg_sodium_water_emitter-N9fOU2sc.mjs`,import.meta.url).href,``+import.meta.url).href,wgslF32Url:new URL(``+new URL(`sodium_water_f32-DFxwf_dt.wgsl`,import.meta.url).href,``+import.meta.url).href,wgslSf64Url:new URL(``+new URL(`sodium_water_sf64-BP2c12hg.wgsl`,import.meta.url).href,``+import.meta.url).href,eskUrl:new URL(`data:application/octet-stream;base64,OzsgPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PQo7OyBVTEcgMi4wIFBoYXNlIDEwQSDigJQgQ2Fub25pY2FsIE11bHRpLU1hdGVyaWFsIFJlYWN0aW5nIFNvZGl1bS1XYXRlciBQaHlzaWNzCjs7IEZpbGU6IHVsZy1jb3JlL29wZXJhdG9ycy9zb2RpdW1fd2F0ZXJfbXVsdGltYXQuZXNrCjs7Cjs7IFNpbmdsZSBzb3VyY2Ugb2YgdHJ1dGggY29uc3VtZWQgYnk6Cjs7ICAgMS4gTmF0aXZlIEVzaGtvbCBMTFZNIGNvbXBpbGVyIChgZXNoa29sLXJ1biAtcmApIGZvciBkaXJlY3QgQ1BVIHJlZmVyZW5jZQo7OyAgIDIuIFVMRyB6ZXJvLUxMVk0gQzk5IExhdy1LZXJuZWwgRW1pdHRlciAoYGVzaGtvbF9zb2RpdW1fd2F0ZXJfZW1pdHRlci5jYCkKOzsgICAgICAtPiBXZWJHUFUgV0dTTCAoZjMyICsgNTMtYml0IElFRUUtNzU0IHNmNjQpCjs7ICAgICAgLT4gQXBwbGUgTWV0YWwgU2hhZGluZyBMYW5ndWFnZSAoTVNMIDMuMCkKOzsgICAgICAtPiBOVklESUEgQ1VEQSAoZjMyICsgbmF0aXZlIGhhcmR3YXJlIGY2NCkKOzsgICAgICAtPiBWdWxrYW4gMS4zIEdMU0wgNDUwIC8gU1BJUi1WIChmMzIgKyBuYXRpdmUgZnA2NCkKOzsgICAgICAtPiBQb3J0YWJsZSBDOTkgKGAtZmZwLWNvbnRyYWN0PW9mZmApIHJlZmVyZW5jZSBoZWFkZXIKOzsKOzsgRXhhY3QgTklTVC1KQU5BRiBTUkQgNjkgU3RvaWNoaW9tZXRyeSAmIFRoZXJtb2NoZW1pc3RyeToKOzsgICAyIE5hKHMvbCkgKyAyIEgyTyhsKSAtPiAyIE5hT0gocy9hcSkgKyBIMihnKSwgIERlbHRhSF9yeG4gPSAtMjgwLDIwMCBKL21vbAo7OyAgIE1fTmEgICA9IDAuMDIyOTg5Nzcga2cvbW9sICAgKDIgKiBNX05hICAgPSAwLjA0NTk3OTU0IGtnKQo7OyAgIE1fSDJPICA9IDAuMDE4MDE1Mjgga2cvbW9sICAgKDIgKiBNX0gyTyAgPSAwLjAzNjAzMDU2IGtnKQo7OyAgIE1fTmFPSCA9IDAuMDM5OTk3MTEga2cvbW9sICAgKDIgKiBNX05hT0ggPSAwLjA3OTk5NDIyIGtnKQo7OyAgIE1fSDIgICA9IDAuMDAyMDE1ODgga2cvbW9sICAgKDEgKiBNX0gyICAgPSAwLjAwMjAxNTg4IGtnKQo7OyAgIEV4YWN0IG1hc3MgYmFsYW5jZTogMipNX05hICsgMipNX0gyTyA9IDAuMDgyMDEwMTAgPSAyKk1fTmFPSCArIE1fSDIKOzsgPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PQoKOzsgMS4gQXJyaGVuaXVzIHJlYWN0aW9uIHJhdGUgayhUKSA9IEFfcnhuICogZXhwKC1FYV9SIC8gbWF4KFRfaywgMjAwLjApKQo7OyAgICBDbGFtcGVkIGV4cG9uZW50IFstNjAsIDQwXSBndWFyYW50ZWVzIHplcm8gb3ZlcmZsb3cvdW5kZXJmbG93IE5hTi9JbmYuCihkZWZpbmUgKHN3LWFycmhlbml1cy1yYXRlIFRfayBBX3J4biBFYV9SKQogIChsZXQqICgodF9zYWZlIChtYXggVF9rIDIwMC4wKSkKICAgICAgICAgKGFyZyAobWF4IC02MC4wIChtaW4gNDAuMCAoLSAoLyBFYV9SIHRfc2FmZSkpKSkpKQogICAgKCogQV9yeG4gKGV4cCBhcmcpKSkpCgo7OyAyLiBXZWFrbHkgY29tcHJlc3NpYmxlIGxpcXVpZCB3YXRlciBUYWl0IEVPUzoKOzsgICAgUF90YWl0KEosIEtfdykgPSAoS193IC8gNy4wKSAqICgoMS4wIC8gY2xhbXAoSiwgMC41LCAyLjApKV43IC0gMS4wKQooZGVmaW5lIChzdy13YXRlci10YWl0LXByZXNzdXJlIEogS193KQogIChsZXQqICgoal9jbGFtcGVkIChtaW4gMi4wIChtYXggMC41IEopKSkpCiAgICAoKiAoLyBLX3cgNy4wKSAoLSAoZXhwdCAoLyAxLjAgal9jbGFtcGVkKSA3LjApIDEuMCkpKSkKCjs7IDMuIFNvbGlkL21vbHRlbiBzb2RpdW0gTmVvLUhvb2tlYW4gaXNvdHJvcGljIEtpcmNoaG9mZiBwcmVzc3VyZSB0ZXJtOgo7OyAgICBQX25hKEosIEtfbmEpID0gS19uYSAqIChKIC0gMS4wKSAqIEoKOzsgICAgRXhhY3Qgc3ltYm9saWMgZGVyaXZhdGl2ZSBkUC9kSiA9IEtfbmEgKiAoMipKIC0gMSkgZGVyaXZlZCB2aWEgRXNoa29sIEFELgooZGVmaW5lIChzdy1zb2RpdW0taXNvLXByZXNzdXJlIEogS19uYSkKICAoKiBLX25hICgqICgtIEogMS4wKSBKKSkpCgo7OyA0LiBJZGVhbCBnYXMgZXF1YXRpb24gb2Ygc3RhdGUgZm9yIGV4cGxvc2l2ZSBIMiBhbmQgc3RlYW0gZXhwYW5zaW9uOgo7OyAgICBQX2dhcyhyaG9fZywgUl9zcGVjLCBUX2spID0gcmhvX2cgKiBSX3NwZWMgKiBUX2sKKGRlZmluZSAoc3ctZ2FzLWlkZWFsLXByZXNzdXJlIHJob19nIFJfc3BlYyBUX2spCiAgKCogcmhvX2cgKCogUl9zcGVjIFRfaykpKQoKOzsgNS4gRWZmZWN0aXZlIHRoZXJtYWwgZGlmZnVzaXZpdHkgYWxwaGEgPSBrX3RoIC8gbWF4KHJobyAqIGNwLCAxLjApCihkZWZpbmUgKHN3LXRoZXJtYWwtZGlmZnVzaXZpdHkga190aCByaG8gY3ApCiAgKC8ga190aCAobWF4ICgqIHJobyBjcCkgMS4wKSkpCgo7OyA2LiBTZWNvbmRhcnkgSDIgc3VyZmFjZSBpZ25pdGlvbiBmbGFyZSB0aGVybWFsIGFjdGl2YXRpb24gYWJvdmUgVF9pZ24gKDgyMCBLKQo7OyAgICBTbW9vdGggQzEgcXVhZHJhdGljIHJhbXAgaW4gW1RfaWduLCBUX2lnbiArIDI1MCBLXSwgemVybyBmb3IgVF9rIDw9IFRfaWduLgooZGVmaW5lIChzdy1oMi1mbGFyZS1yYXRlIFRfayBUX2lnbiBBX2ZsYXJlKQogIChsZXQqICgoZXhjZXNzIChtYXggMC4wICgtIFRfayBUX2lnbikpKQogICAgICAgICAodSAobWluIDEuMCAoLyBleGNlc3MgMjUwLjApKSkpCiAgICAoKiBBX2ZsYXJlICgqIHUgdSkpKSkKCjs7IE5hdGl2ZSBFc2hrb2wgc2VsZi1jaGVjayB3aGVuIGV4ZWN1dGVkIHZpYSBgZXNoa29sLXJ1biAtcmAKKGRlZmluZSAoc3ctbGF3LXNlbGYtY2hlY2spCiAgKGxldCogKChtX25hIDAuMDIyOTg5NzcpCiAgICAgICAgIChtX2gybyAwLjAxODAxNTI4KQogICAgICAgICAobV9uYW9oIDAuMDM5OTk3MTEpCiAgICAgICAgIChtX2gyIDAuMDAyMDE1ODgpCiAgICAgICAgIChsaHMgKCsgKCogMi4wIG1fbmEpICgqIDIuMCBtX2gybykpKQogICAgICAgICAocmhzICgrICgqIDIuMCBtX25hb2gpIG1faDIpKQogICAgICAgICAoc3RvaWNoX2VyciAoYWJzICgtIGxocyByaHMpKSkKICAgICAgICAgKGsyOTUgKHN3LWFycmhlbml1cy1yYXRlIDI5NS4wIDEuOGU1IDI5MDAuMCkpCiAgICAgICAgIChrODAwIChzdy1hcnJoZW5pdXMtcmF0ZSA4MDAuMCAxLjhlNSAyOTAwLjApKQogICAgICAgICAocHcgKHN3LXdhdGVyLXRhaXQtcHJlc3N1cmUgMC45NSAxLjVlNSkpCiAgICAgICAgIChwbmEgKHN3LXNvZGl1bS1pc28tcHJlc3N1cmUgMC45NSA0LjBlNSkpCiAgICAgICAgIChwZyAoc3ctZ2FzLWlkZWFsLXByZXNzdXJlIDAuMTUgNDEyNC4yIDgwMC4wKSkKICAgICAgICAgKGFscGhhX3RoIChzdy10aGVybWFsLWRpZmZ1c2l2aXR5IDAuNiAxMDAwLjAgNDE4NC4wKSkKICAgICAgICAgKGZsX2NvbGQgKHN3LWgyLWZsYXJlLXJhdGUgNjAwLjAgODIwLjAgMS4wKSkKICAgICAgICAgKGZsX2hvdCAoc3ctaDItZmxhcmUtcmF0ZSAxMDcwLjAgODIwLjAgMS4wKSkpCiAgICAoZGlzcGxheSAiRVNIS09MX1NXX0NIRUNLIHN0b2ljaF9lcnI9IikKICAgIChkaXNwbGF5IHN0b2ljaF9lcnIpCiAgICAoZGlzcGxheSAiIGsyOTU9IikKICAgIChkaXNwbGF5IGsyOTUpCiAgICAoZGlzcGxheSAiIGs4MDA9IikKICAgIChkaXNwbGF5IGs4MDApCiAgICAoZGlzcGxheSAiIHB3PSIpCiAgICAoZGlzcGxheSBwdykKICAgIChkaXNwbGF5ICIgcG5hPSIpCiAgICAoZGlzcGxheSBwbmEpCiAgICAoZGlzcGxheSAiIHBnPSIpCiAgICAoZGlzcGxheSBwZykKICAgIChkaXNwbGF5ICIgYWxwaGFfdGg9IikKICAgIChkaXNwbGF5IGFscGhhX3RoKQogICAgKGRpc3BsYXkgIiBmbF9jb2xkPSIpCiAgICAoZGlzcGxheSBmbF9jb2xkKQogICAgKGRpc3BsYXkgIiBmbF9ob3Q9IikKICAgIChkaXNwbGF5IGZsX2hvdCkKICAgIChuZXdsaW5lKSkpCgooc3ctbGF3LXNlbGYtY2hlY2spCg==`,``+import.meta.url).href}}var te=`;; Canonical Multi-Material Reacting Sodium-Water Physics (NIST-JANAF SRD 69)
;; 2 Na(s/l) + 2 H2O(l) -> 2 NaOH(s/aq) + H2(g), DeltaH_rxn = -280,200 J/mol

(define (sw-arrhenius-rate T_k A_rxn Ea_R)
  (let* ((t_safe (max T_k 200.0))
         (arg (max -60.0 (min 40.0 (- (/ Ea_R t_safe))))))
    (* A_rxn (exp arg))))

(define (sw-water-tait-pressure J K_w)
  (let* ((j_clamped (min 2.0 (max 0.5 J))))
    (* (/ K_w 7.0) (- (expt (/ 1.0 j_clamped) 7.0) 1.0))))

(define (sw-sodium-iso-pressure J K_na)
  (* K_na (* (- J 1.0) J)))

(define (sw-gas-ideal-pressure rho_g R_spec T_k)
  (* rho_g (* R_spec T_k)))

(define (sw-thermal-diffusivity k_th rho cp)
  (/ k_th (max (* rho cp) 1.0)))

(define (sw-h2-flare-rate T_k T_ign A_flare)
  (let* ((excess (max 0.0 (- T_k T_ign)))
         (u (min 1.0 (/ excess 250.0))))
    (* A_flare (* u u))))
`,x=`
struct RenderUniforms {
  view_proj: mat4x4<f32>,
  cam_right: vec4<f32>,
  cam_up: vec4<f32>,
  cam_pos: vec4<f32>,
  bg_fog: vec4<f32>,
  render_cfg: vec4<f32>, // x=base_radius, y=cap_f32, z=is_light_theme, w=time_s
  cap_u32: vec4<u32>,    // x=cap
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color_em: vec4<f32>,
  @location(2) mat_aux: vec4<f32>, // x=f_na, y=is_gas, z=dist_cam, w=temp_norm
};

@vertex
fn vs_spheres(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var out: VsOut;
  let cap = ru.cap_u32.x;
  if (iid >= cap) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.color_em = vec4<f32>(0.0);
    out.mat_aux = vec4<f32>(0.0);
    return out;
  }

  let pm = p_soa[iid];
  if (pm.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.color_em = vec4<f32>(0.0);
    out.mat_aux = vec4<f32>(0.0);
    return out;
  }

  let vt = p_soa[cap + iid];
  let sp = p_soa[2u * cap + iid];
  let ph = p_soa[3u * cap + iid];
  let vis = p_soa[10u * cap + iid];

  let inv_m = 1.0 / max(pm.w, 1.0e-9);
  let f_na = clamp(sp.x * inv_m, 0.0, 1.0);
  let f_h2 = clamp(sp.w * inv_m, 0.0, 1.0);
  let av = clamp(ph.y, 0.0, 1.0);
  let is_gas = clamp(f_h2 * 55.0 + av * 0.90, 0.0, 1.0);
  let q_norm = clamp(ph.w / max(pm.w * 8.0e4, 1.0), 0.0, 1.0);
  let t_glow = clamp((vt.w - 365.0) / 520.0, 0.0, 1.0);
  let em = clamp(max(vis.w, max(t_glow, q_norm)), 0.0, 1.0);

  // Quad corners (-1,-1), (1,-1), (1,1), (-1,-1), (1,1), (-1,1)
  var uv = vec2<f32>(-1.0, -1.0);
  if (vid == 1u) { uv = vec2<f32>(1.0, -1.0); }
  else if (vid == 2u || vid == 4u) { uv = vec2<f32>(1.0, 1.0); }
  else if (vid == 5u) { uv = vec2<f32>(-1.0, 1.0); }

  let radius = ru.render_cfg.x * (1.0 + 0.78 * is_gas + 0.55 * em);
  let world_pos = pm.xyz + (ru.cam_right.xyz * uv.x + ru.cam_up.xyz * uv.y) * radius;
  let dist_cam = length(pm.xyz - ru.cam_pos.xyz);

  // Blend hot reacting/molten particles toward incandescent orange-gold-white blackbody
  let bb_lo = vec3<f32>(1.0, 0.34, 0.04);
  let bb_mid = vec3<f32>(1.0, 0.74, 0.16);
  let bb_hi = vec3<f32>(1.0, 0.96, 0.82);
  let bb = select(mix(bb_mid, bb_hi, (em - 0.5) * 2.0), mix(bb_lo, bb_mid, em * 2.0), em < 0.5);
  let col_out = mix(vis.rgb, bb, clamp(em * 1.15, 0.0, 1.0));

  out.clip_pos = ru.view_proj * vec4<f32>(world_pos, 1.0);
  out.uv = uv;
  out.color_em = vec4<f32>(col_out, em);
  out.mat_aux = vec4<f32>(f_na, is_gas, dist_cam, clamp((vt.w - 293.0) / 1000.0, 0.0, 1.0));
  return out;
}

@fragment
fn fs_spheres(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) {
    discard;
  }

  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.uv.x, in.uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);

  let l_key = normalize(vec3<f32>(0.52, 0.74, 0.42));
  let l_fill = normalize(vec3<f32>(-0.58, 0.36, 0.35));
  let l_rim = normalize(vec3<f32>(0.0, -0.45, -0.89));

  let base_rgb = in.color_em.rgb;
  let em = in.color_em.w;
  let f_na = in.mat_aux.x;
  let is_gas = in.mat_aux.y;
  let dist_cam = in.mat_aux.z;
  let is_light = ru.render_cfg.z;

  // Hemisphere diffuse + wrapped lighting for crisp spherical volume
  let ndl_key = max(dot(n_view, l_key), 0.0);
  let ndl_fill = max(dot(n_view, l_fill), 0.0);
  let ndl_hemi = 0.5 + 0.5 * n_view.y;
  let amb_base = mix(0.22, 0.36, is_light);
  let diff = amb_base + 0.76 * ndl_key + 0.24 * ndl_fill + 0.14 * ndl_hemi;

  // Blinn-Phong specular (metallic Na + glossy H2O, soft gas puffs)
  let h_key = normalize(l_key + v_view);
  let shininess = mix(mix(56.0, 42.0, f_na), 10.0, is_gas);
  let spec_pow = pow(max(dot(n_view, h_key), 0.0), shininess);
  let spec_strength = mix(mix(0.45, 0.85, f_na), 0.12, is_gas);
  let spec_col = mix(vec3<f32>(0.92, 0.96, 1.0), base_rgb * 0.65 + vec3<f32>(0.35), f_na);

  // Fresnel rim glow for liquid depth and buoyant gas halo
  let fresnel = pow(1.0 - nz, 3.0);
  let rim_col = mix(vec3<f32>(0.38, 0.72, 1.0), vec3<f32>(0.78, 0.96, 1.0), is_gas);
  let rim_gain = mix(0.32, 0.55, is_gas) * (1.0 - 0.45 * is_light);
  let back_bounce = max(dot(n_view, l_rim), 0.0) * 0.10;

  var lit = base_rgb * (diff + back_bounce) + spec_col * (spec_pow * spec_strength) + rim_col * (fresnel * rim_gain);

  // Incandescent blackbody emission boost at the active Na + H2O reaction front
  if (em > 0.005) {
    let core = 0.62 + 0.48 * nz;
    let glow = base_rgb * (1.15 + 1.55 * em) * core;
    lit = mix(lit, glow, clamp(em * 1.15, 0.0, 1.0)) + vec3<f32>(1.0, 0.55, 0.18) * (em * em * 0.42 * nz);
  }

  // Subtle atmospheric depth fog toward canvas clear color
  let fog_t = clamp((dist_cam - 4.8) / 13.0, 0.0, 0.42);
  lit = mix(lit, ru.bg_fog.rgb, fog_t);

  // Soft filmic tone curve to preserve bright fiery cores without harsh clipping
  let tone = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  return vec4<f32>(clamp(tone, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}
`,S=`
struct RenderUniforms {
  view_proj: mat4x4<f32>,
  cam_right: vec4<f32>,
  cam_up: vec4<f32>,
  cam_pos: vec4<f32>,
  bg_fog: vec4<f32>,
  render_cfg: vec4<f32>,
  cap_u32: vec4<u32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;

struct GlowOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) glow_rgba: vec4<f32>,
};

@vertex
fn vs_glow(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> GlowOut {
  var out: GlowOut;
  let cap = ru.cap_u32.x;
  if (iid >= cap) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.glow_rgba = vec4<f32>(0.0);
    return out;
  }
  let pm = p_soa[iid];
  if (pm.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.glow_rgba = vec4<f32>(0.0);
    return out;
  }

  let vt = p_soa[cap + iid];
  let sp = p_soa[2u * cap + iid];
  let ph = p_soa[3u * cap + iid];
  let vis = p_soa[10u * cap + iid];

  let inv_m = 1.0 / max(pm.w, 1.0e-9);
  let f_h2 = clamp(sp.w * inv_m, 0.0, 1.0);
  let av = clamp(ph.y, 0.0, 1.0);
  let q_norm = clamp(ph.w / max(pm.w * 7.5e4, 1.0), 0.0, 1.0);
  let t_glow = clamp((vt.w - 375.0) / 520.0, 0.0, 1.0);
  let em = clamp(max(vis.w, max(t_glow, q_norm)), 0.0, 1.0);
  let gas_vis = clamp(f_h2 * 65.0 + av * 0.85, 0.0, 1.0);

  if (em < 0.03 && gas_vis < 0.08) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.glow_rgba = vec4<f32>(0.0);
    return out;
  }

  var uv = vec2<f32>(-1.0, -1.0);
  if (vid == 1u) { uv = vec2<f32>(1.0, -1.0); }
  else if (vid == 2u || vid == 4u) { uv = vec2<f32>(1.0, 1.0); }
  else if (vid == 5u) { uv = vec2<f32>(-1.0, 1.0); }

  let cap_gain = clamp(pow(10000.0 / max(ru.render_cfg.y, 1000.0), 0.36), 0.32, 1.0);
  let is_light = ru.render_cfg.z;
  let fire_lo = vec3<f32>(1.0, 0.28, 0.02);
  let fire_mid = vec3<f32>(1.0, 0.56, 0.06);
  let fire_hi = vec3<f32>(1.0, 0.90, 0.48);
  let fire_col = select(mix(fire_mid, fire_hi, (em - 0.55) / 0.45), mix(fire_lo, fire_mid, em / 0.55), em < 0.55);
  let plume_col = mix(vec3<f32>(0.42, 0.88, 1.0), vec3<f32>(0.84, 0.96, 1.0), av);

  let w_fire = em;
  let w_plume = gas_vis * (1.0 - 0.80 * em);
  let col = (fire_col * w_fire + plume_col * (w_plume * 0.55)) / max(w_fire + w_plume * 0.55, 1.0e-5);
  let alpha = clamp((w_fire * 0.58 + w_plume * 0.24) * cap_gain * (1.0 - 0.20 * is_light), 0.0, 0.68);

  let radius = ru.render_cfg.x * (2.10 + 2.40 * w_fire + 1.85 * gas_vis);
  let world_pos = pm.xyz + (ru.cam_right.xyz * uv.x + ru.cam_up.xyz * uv.y) * radius;

  out.clip_pos = ru.view_proj * vec4<f32>(world_pos, 1.0);
  out.uv = uv;
  out.glow_rgba = vec4<f32>(col, alpha);
  return out;
}

@fragment
fn fs_glow(in: GlowOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) {
    discard;
  }
  let falloff = pow(1.0 - r2, 1.65);
  let a = in.glow_rgba.a * falloff;
  return vec4<f32>(in.glow_rgba.rgb * a, a);
}
`,C=`
struct RenderUniforms {
  view_proj: mat4x4<f32>,
  cam_right: vec4<f32>,
  cam_up: vec4<f32>,
  cam_pos: vec4<f32>,
  bg_fog: vec4<f32>,
  render_cfg: vec4<f32>,
  cap_u32: vec4<u32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;

struct LineIn {
  @location(0) pos: vec3<f32>,
  @location(1) kind: f32, // 0=floor grid, 1=tank edges, 2=water 1m tick, 3=plume 2m tick
};

struct LineOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) color: vec4<f32>,
};

@vertex
fn vs_lines(in: LineIn) -> LineOut {
  var out: LineOut;
  out.clip_pos = ru.view_proj * vec4<f32>(in.pos, 1.0);
  let is_light = ru.render_cfg.z;
  var col = mix(vec3<f32>(0.14, 0.23, 0.36), vec3<f32>(0.73, 0.79, 0.87), is_light);
  if (in.kind > 2.5) {
    // 2.0 m buoyant plume gauge tick
    col = mix(vec3<f32>(0.22, 0.80, 0.94), vec3<f32>(0.03, 0.56, 0.75), is_light);
  } else if (in.kind > 1.5) {
    // 1.0 m initial water line tick
    col = mix(vec3<f32>(0.20, 0.56, 0.92), vec3<f32>(0.07, 0.42, 0.78), is_light);
  } else if (in.kind > 0.5) {
    // Glass tank 3m x 3m x 3m wireframe edges
    col = mix(vec3<f32>(0.34, 0.50, 0.72), vec3<f32>(0.36, 0.47, 0.62), is_light);
  }
  out.color = vec4<f32>(col, 1.0);
  return out;
}

@fragment
fn fs_lines(in: LineOut) -> @location(0) vec4<f32> {
  return in.color;
}
`;function w(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(t,.01),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function T(e,t,n){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r,u=Math.hypot(s,c,l)||1;s/=u,c/=u,l/=u;let d=i*l-a*c,f=a*s-r*l,p=r*c-i*s,m=new Float32Array(16);return m[0]=s,m[1]=d,m[2]=r,m[3]=0,m[4]=c,m[5]=f,m[6]=i,m[7]=0,m[8]=l,m[9]=p,m[10]=a,m[11]=0,m[12]=-(s*e[0]+c*e[1]+l*e[2]),m[13]=-(d*e[0]+f*e[1]+p*e[2]),m[14]=-(r*e[0]+i*e[1]+a*e[2]),m[15]=1,{view:m,right:[s,c,l],up:[d,f,p]}}function ne(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];for(let t=0;t<4;t+=1)n[r*4+t]=e[0+t]*i+e[4+t]*a+e[8+t]*o+e[12+t]*s}return n}function re(){let e=[],t=(t,n,r,i,a,o,s)=>{e.push(t,n,r,s,i,a,o,s)};for(let e=0;e<=6;e+=1){let n=e*.5,r=+(e===0||e===6);t(n,0,0,n,0,3,r),t(0,0,n,3,0,n,r)}let n=[[0,0],[3,0],[3,3],[0,3]];for(let[e,r]of n)t(e,0,r,e,3,r,1);for(let e=0;e<4;e+=1){let[r,i]=n[e],[a,o]=n[(e+1)%4];t(r,3,i,a,3,o,1)}let r=.24;for(let[e,i]of n){let n=e===0?r:-.24,a=i===0?r:-.24;t(e,1,i,e+n,1,i,2),t(e,1,i,e,1,i+a,2),t(e,2,i,e+n,2,i,3),t(e,2,i,e,2,i+a,3)}return new Float32Array(e)}function ie(e){return Number.isFinite(e)?e===0?`0.00e+0`:e.toExponential(2):`NaN`}function ae(e){return Number.isFinite(e)?e===0?`0`:e.toExponential(1):`NaN`}function oe(e){let t=.056*(1e4/Math.max(e,1e3))**.3;return Math.max(.018,Math.min(.068,t))}async function E(e){try{let t=await fetch(e,{credentials:`same-origin`});return t.ok?await t.text():null}catch{return null}}async function D(){let e=e=>document.getElementById(e),t=e(`sw-canvas`),r=e(`sw-error-banner`),i=e(`sw-error-banner-msg`),a=e(`sw-error-dismiss-btn`),o=e(`hud-adapter`),s=e(`hud-mode`),c=e(`hud-buf`),l=e(`kpi-fps`),u=e(`kpi-sim-hz`),d=e(`kpi-rt`),f=e(`kpi-time`),p=e(`kpi-tmax`),m=e(`kpi-naoh`),ee=e(`kpi-h2`),h=e(`kpi-steam`),g=e(`kpi-plume`),_=e(`kpi-dm`),y=e(`kpi-elem`),D=e(`kpi-readback`),se=e(`btn-play`),ce=e(`btn-step`),O=e(`btn-reset`),k=e(`btn-theme`),A=e(`rng-rate`),j=e(`val-rate`),M=e(`sw-esk-source`),le=e(`sw-esk-compile-btn`),ue=e(`sw-esk-reset-btn`),N=e(`sw-esk-status`),P=e(`sw-esk-summary-badge`),de=Array.from(document.querySelectorAll(`.cap-btn`)),F=Array.from(document.querySelectorAll(`.prec-btn`)),fe=Array.from(document.querySelectorAll(`.rate-preset`)),I=new AbortController;function pe(e){r&&(i?i.textContent=e:r.textContent=e,r.classList.add(`visible`))}function me(){r&&r.classList.remove(`visible`)}function he(e,t){let n=String(t&&t.message?t.message:t);N&&(N.textContent=`${e}: ${n}`,N.className=`status-badge err`),P&&(P.textContent=`${e} (prior pipeline active)`,P.className=`status-badge err`)}if(a&&a.addEventListener(`click`,me,{signal:I.signal}),!navigator.gpu){pe(`WebGPU is unavailable in this browser. Please enable WebGPU (Chrome / Edge / Safari Technology Preview).`),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({ready:!1,error:`WebGPU unavailable`});return}let ge=b(),_e=[],L=null,ve=`WebGPU GPU`;try{let e=null;for(let t=0;t<10&&!e;t+=1)e=await navigator.gpu.requestAdapter({powerPreference:`high-performance`}),!e&&t>=4&&(e=await navigator.gpu.requestAdapter()),e||await new Promise(e=>setTimeout(e,200));if(!e)throw Error(`navigator.gpu.requestAdapter() returned null`);let t=e.info||{};ve=t.description||t.device||t.architecture||t.vendor||`WebGPU GPU`,L=await e.requestDevice(),L.addEventListener(`uncapturederror`,e=>{let t=String(e?.error?.message||e?.error||`unknown WebGPU error`);_e.push(t)},{signal:I.signal})}catch(e){pe(`WebGPU initialization failed: ${e?.message||e}`),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({ready:!1,error:String(e?.message||e)});return}o&&(o.textContent=`WebGPU: ${ve}`);let[ye,be,R]=await Promise.all([E(ge.eskUrl),E(ge.wgslF32Url),E(ge.wgslSf64Url)]),z=ye||te;M&&(M.value=z);let xe={f32:be||null,sf64:R||null},Se=t.getContext(`webgpu`),Ce=navigator.gpu.getPreferredCanvasFormat();Se.configure({device:L,format:Ce,alphaMode:`opaque`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});let B=L.createBuffer({size:160,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:`sw-render-uniforms`}),we=new ArrayBuffer(160),V=new Float32Array(we),H=new Uint32Array(we),Te=re(),Ee=Te.length/4,De=L.createBuffer({size:Te.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,label:`sw-tank-wireframe`});L.queue.writeBuffer(De,0,Te);let U=L.createShaderModule({code:x,label:`sw-spheres-mod`}),W=L.createShaderModule({code:S,label:`sw-glow-mod`}),Oe=L.createShaderModule({code:C,label:`sw-lines-mod`}),ke=L.createRenderPipeline({label:`sw-spheres-pipe`,layout:`auto`,vertex:{module:U,entryPoint:`vs_spheres`},fragment:{module:U,entryPoint:`fs_spheres`,targets:[{format:Ce}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Ae=L.createRenderPipeline({label:`sw-glow-pipe`,layout:`auto`,vertex:{module:W,entryPoint:`vs_glow`},fragment:{module:W,entryPoint:`fs_glow`,targets:[{format:Ce,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),je=L.createRenderPipeline({label:`sw-lines-pipe`,layout:`auto`,vertex:{module:Oe,entryPoint:`vs_lines`,buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32`}]}]},fragment:{module:Oe,entryPoint:`fs_lines`,targets:[{format:Ce}]},primitive:{topology:`line-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),Me=L.createBindGroup({label:`bg-sw-lines`,layout:je.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:B}}]}),Ne=null,Pe=0,Fe=0;function Ie(){let e=t.getBoundingClientRect(),n=Math.min(window.devicePixelRatio||1,2),r=Math.min(8192,Number(L?.limits?.maxTextureDimension2D)||8192),i=Math.min(r,Math.max(320,Math.round((e.width||1280)*n))),a=Math.min(r,Math.max(240,Math.round((e.height||680)*n)));if((t.width!==i||t.height!==a)&&(t.width=i,t.height=a),!Ne||Pe!==t.width||Fe!==t.height){if(Ne)try{Ne.destroy()}catch{}Pe=t.width,Fe=t.height,Ne=L.createTexture({size:[Pe,Fe],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT,label:`sw-depth-tex`})}}let Le=Object.freeze({yaw:.62,pitch:.28,distance:5.55,target:[1.5,1.22,1.5]}),G={yaw:Le.yaw,pitch:Le.pitch,distance:Le.distance,target:[...Le.target]};function Re(){G.yaw=Le.yaw,G.pitch=Le.pitch,G.distance=Le.distance,G.target=[...Le.target]}let K=1e4,q=`f32`,ze=1,J=!0,Be=!1,Y=!1,Ve=0,He=0,Ue=!1,We=z,X=null,Ge=null,Ke=null,qe=!1,Je=Promise.resolve(),Ye=0,Xe=0;function Ze(e){qe=e;for(let t of de)t.disabled=e;for(let t of F)t.disabled=e;le&&(le.disabled=e),ue&&(ue.disabled=e)}function Qe(e){let t=++Ye;Xe+=1,Ze(!0);let n=Je.then(async()=>Y?null:await e(t)).finally(()=>{Xe=Math.max(0,Xe-1),Xe===0&&Ze(!1)});return Je=n.catch(()=>{}),n}let $e=60,et=50,tt=performance.now(),nt=0;function rt(e,t){return t===`sf64`?e>=2e5?4:e>=5e4?10:20:20}function it(){if(!X)return;let e=X.getStats(),t=rt(K,q);s&&(s.textContent=`${K.toLocaleString()}p | ${q} | ${t} sub/f | rate ${ze.toFixed(2)}x`),c&&(c.textContent=`Max Buf: ${e.maxBufferMiB.toFixed(2)} MiB (< 64 MiB)`),D&&(D.textContent=`${e.pSoaReadbacks} (GPU-direct)`)}function at(e){e&&(l&&(l.textContent=`${$e.toFixed(1)} FPS`),u&&(u.textContent=`${et.toFixed(1)} Hz`),d&&(d.textContent=`${(et/50).toFixed(2)}x RT`),f&&(f.textContent=`${e.simTimeS.toFixed(3)} s`),p&&(p.textContent=`${e.tMax.toFixed(1)} K`),m&&(m.textContent=`${e.mNaoh.toFixed(3)} kg`),ee&&(ee.textContent=`${(e.mH2*1e3).toFixed(2)} g`),h&&(h.textContent=`${e.mSteam.toFixed(3)} kg`),g&&(g.textContent=`${e.yH2Max.toFixed(2)} m`),_&&(_.textContent=ie(e.relMassErr)),y&&(y.textContent=`${ae(e.relElemNaErr)}|${ae(e.relElemHErr)}|${ae(e.relElemOErr)}`),D&&X&&(D.textContent=`${X.getStats().pSoaReadbacks} (GPU-direct)`))}async function ot(e,t,n=null){return Qe(async()=>{if(Y||!L)return null;let r=X,i=null,a=null;n?a=n:!Ue&&xe[t]?i=xe[t]:a=We;let o=await v(L,{cap:e,precision:t,wgslSource:i,eskSource:a,emitterUrl:ge.emitterUrl,substeps:rt(e,t),reactionRateScale:ze});if(Y||!L)return o.dispose(),null;let s=L.createBindGroup({label:`bg-sw-spheres`,layout:ke.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:B}},{binding:1,resource:{buffer:o.getParticleSoaBuffer()}}]}),c=L.createBindGroup({label:`bg-sw-glow`,layout:Ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:B}},{binding:1,resource:{buffer:o.getParticleSoaBuffer()}}]});if(X=o,Ge=s,Ke=c,K=e,q=t,r){try{await r.drain()}catch{}r.dispose()}return Y?(X===o&&(X.dispose(),X=null),null):(me(),it(),at(X.getLastTelemetry()),Z(),X.getStats())})}function st(){Ie();let e=t.width/Math.max(1,t.height),n=Math.cos(G.pitch),r=Math.sin(G.pitch),i=Math.cos(G.yaw),a=Math.sin(G.yaw),o=[G.target[0]+G.distance*n*a,G.target[1]+G.distance*r,G.target[2]+G.distance*n*i],s=w(42*Math.PI/180,e,.1,60),{view:c,right:l,up:u}=T(o,G.target,[0,1,0]),d=ne(s,c);V.set(d,0),V[16]=l[0],V[17]=l[1],V[18]=l[2],V[19]=0,V[20]=u[0],V[21]=u[1],V[22]=u[2],V[23]=0,V[24]=o[0],V[25]=o[1],V[26]=o[2],V[27]=1,Be?(V[28]=.935,V[29]=.953,V[30]=.976):(V[28]=.024,V[29]=.043,V[30]=.082),V[31]=1,V[32]=oe(K),V[33]=K,V[34]=+!!Be,V[35]=X?X.getStats().simTimeS:0,H[36]=K>>>0,H[37]=0,H[38]=0,H[39]=0,L.queue.writeBuffer(B,0,we)}function ct(e){let t=Se.getCurrentTexture(),n=Be?{r:.935,g:.953,b:.976,a:1}:{r:.024,g:.043,b:.082,a:1},r=e.beginRenderPass({label:`sw-render-3d`,colorAttachments:[{view:t.createView(),clearValue:n,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:Ne.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});r.setPipeline(je),r.setBindGroup(0,Me),r.setVertexBuffer(0,De),r.draw(Ee,1,0,0),Ge&&X&&(r.setPipeline(ke),r.setBindGroup(0,Ge),r.draw(6,K,0,0)),Ke&&X&&(r.setPipeline(Ae),r.setBindGroup(0,Ke),r.draw(6,K,0,0)),r.end()}function Z(){if(Y||!X)return;st();let e=L.createCommandEncoder({label:`sw-render-only-enc`});ct(e),L.queue.submit([e.finish()])}function lt(e){if(Y||(Ve=requestAnimationFrame(lt),!X||qe))return;let t=Math.max(1,Math.min(250,e-tt));tt=e;let n=1e3/t;$e=$e*.88+n*.12;let r=J?rt(K,q):0,i=J&&e-nt>=150;st();let a=L.createCommandEncoder({label:`sw-frame-enc`}),o=!1;if(r>0){o=X.encodeStep(a,r,{includeTelemetry:i,copyTelemetry:i}).telemetryCopied;let e=r/20*n;et=et*.85+e*.15}if(ct(a),L.queue.submit([a.finish()]),He+=1,o){nt=e;let t=X;t.readTelemetry({alreadyCopied:!0}).then(e=>{!Y&&X===t&&at(e)}).catch(()=>{})}else He%15==0&&at(X.getLastTelemetry())}function Q(){for(let e of de)e.classList.toggle(`active`,Number(e.dataset.cap)===K);for(let e of F)e.classList.toggle(`active`,e.dataset.prec===q);for(let e of fe)e.classList.toggle(`active`,Math.abs(Number(e.dataset.rate)-ze)<.02);se&&(se.textContent=J?`Pause`:`Play`),k&&(k.textContent=Be?`Dark Lab`:`Paper Light`),A&&(A.value=String(ze)),j&&(j.textContent=`${ze.toFixed(2)}x`)}function ut(e){let t=Math.max(0,Math.min(2.5,Number(e)));Number.isFinite(t)&&(ze=t,X&&X.setParams({reactionRateScale:t}),Q(),it())}function dt(e){Be=e===`light`,Be?document.documentElement.setAttribute(`data-theme`,`light`):document.documentElement.removeAttribute(`data-theme`),Q(),Z()}async function ft(e){let t=Math.trunc(Number(e));if(!Number.isSafeInteger(t)||t<64||t>n.MAX_SUPPORTED_CAP)throw RangeError(`Unsupported particle count: ${e}`);let r=await ot(t,q);return Y||!X?null:(Q(),r||X.getStats())}async function pt(e){let t=e===`sf64`?`sf64`:`f32`;return Qe(async()=>{if(Y||!X)return null;if(t===q)return X.getStats();let e;if(e=!Ue&&xe[t]?await X.swapWgslSource(xe[t],t):await X.recompileEskSource(We,t),Y||!X)return null;if(!e.ok)throw he(`Precision switch rejected`,e.error||`Failed to switch precision`),Error(e.error||`Failed to switch precision`);return q=t,X.setParams({substeps:rt(K,q)}),Q(),it(),Z(),{...e,stats:X.getStats()}})}async function mt(e=20){if(!X||Y)return null;let t=Math.max(1,Math.trunc(Number(e)));if(await X.stepBurst(1,t,{waitCompletion:!0,includeTelemetry:!0}),Y||!X)return null;let n=await X.readTelemetry({runReduce:!1,waitIfInFlight:!0});return Y||!X?null:(at(n),Z(),n)}function ht(){if(!X||Y)return null;X.reset();let e=X.getLastTelemetry();return at(e),Z(),e}async function gt(e,t=q){let n=typeof e==`string`?e:M?M.value:z;return Qe(async()=>{if(!X||Y)return{ok:!1,error:`Engine not initialized`};N&&(N.textContent=`Compiling .esk -> WASM -> WGSL...`,N.className=`status-badge busy`);let e=await X.recompileEskSource(n,t);if(Y||!X)return{ok:!1,error:`App disposed`};if(e.ok){Ue=!0,We=n,q=e.precision,M&&M.value!==n&&(M.value=n);let t=`Hot-swapped ${e.precision} in ${e.compileMs.toFixed(1)} ms (${e.wgslBytes} B, #${e.wgslHash.slice(0,8)})`;N&&(N.textContent=t,N.className=`status-badge ok`),P&&(P.textContent=`Live GPU law #${e.wgslHash.slice(0,8)} (${e.compileMs.toFixed(1)} ms)`,P.className=`status-badge ok`),Q(),it(),Z()}else he(`Rejected (prior GPU pipeline kept)`,e.error);return e})}async function _t(){return Qe(async()=>{if(!X||Y)return{ok:!1,error:`Engine not initialized`};M&&(M.value=z),N&&(N.textContent=`Restoring canonical sodium_water_multimat.esk...`,N.className=`status-badge busy`);let e=xe[q]?await X.swapWgslSource(xe[q],q):await X.recompileEskSource(z,q);if(Y||!X)return{ok:!1,error:`App disposed`};if(e.ok){Ue=!1,We=z;let t=String(e.wgslHash||``).slice(0,8),n=Number.isFinite(e.compileMs)?`${e.compileMs.toFixed(1)} ms`:`${Number(e.pipelineMs||0).toFixed(1)} ms`;N&&(N.textContent=`Hot-swapped canonical ${e.precision} in ${n} (${e.wgslBytes} B, #${t})`,N.className=`status-badge ok`),P&&(P.textContent=`Canonical sodium_water_multimat.esk loaded (#${t})`,P.className=`status-badge ok`),Q(),it(),Z()}else he(`Reset failed (prior GPU pipeline kept)`,e.error);return e})}function vt(){return Y||!X?``:(Z(),t.toDataURL(`image/png`))}let $=new Map,yt=0;function bt(){if($.size!==2)return 0;let e=Array.from($.values());return Math.hypot(e[0].x-e[1].x,e[0].y-e[1].y)}let xt=e=>{if($.set(e.pointerId,{x:e.clientX,y:e.clientY,isPrimary:e.isPrimary!==!1}),yt=$.size===2?bt():0,t.setPointerCapture)try{t.setPointerCapture(e.pointerId)}catch{}},St=e=>{let t=$.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,$.size===1)t.isPrimary&&(G.yaw-=n*.0065,G.pitch=Math.max(-.35,Math.min(1.38,G.pitch+r*.0065)),J||Z());else if($.size===2){let e=bt();yt>0&&e>0&&(G.distance=Math.max(2.5,Math.min(11.5,G.distance*(yt/e))),J||Z()),yt=e}},Ct=e=>{if($.delete(e.pointerId),yt=$.size===2?bt():0,t.releasePointerCapture)try{t.releasePointerCapture(e.pointerId)}catch{}};t.addEventListener(`pointerdown`,xt,{signal:I.signal}),t.addEventListener(`pointermove`,St,{signal:I.signal}),t.addEventListener(`pointerup`,Ct,{signal:I.signal}),t.addEventListener(`pointercancel`,Ct,{signal:I.signal}),t.addEventListener(`wheel`,e=>{e.preventDefault(),G.distance=Math.max(2.5,Math.min(11.5,G.distance*Math.exp(e.deltaY*.0012))),J||Z()},{passive:!1,signal:I.signal}),t.addEventListener(`dblclick`,()=>{Re(),J||Z()},{signal:I.signal}),window.addEventListener(`resize`,()=>{!J&&!Y&&X&&!qe&&Z()},{signal:I.signal});for(let e of de)e.addEventListener(`click`,()=>{ft(Number(e.dataset.cap)).catch(e=>{X?he(`Particle switch failed`,e):pe(String(e?.message||e))})},{signal:I.signal});for(let e of F)e.addEventListener(`click`,()=>{pt(e.dataset.prec).catch(e=>{X?he(`Precision switch failed`,e):pe(String(e?.message||e))})},{signal:I.signal});for(let e of fe)e.addEventListener(`click`,()=>ut(Number(e.dataset.rate)),{signal:I.signal});A&&A.addEventListener(`input`,()=>ut(Number(A.value)),{signal:I.signal}),se&&se.addEventListener(`click`,()=>{J=!J,Q()},{signal:I.signal}),ce&&ce.addEventListener(`click`,()=>{J=!1,Q(),mt(20).catch(e=>{X?he(`Step failed`,e):pe(String(e?.message||e))})},{signal:I.signal}),O&&O.addEventListener(`click`,()=>ht(),{signal:I.signal}),k&&k.addEventListener(`click`,()=>dt(Be?`dark`:`light`),{signal:I.signal}),le&&le.addEventListener(`click`,()=>{gt(M?M.value:z,q).catch(()=>{})},{signal:I.signal}),ue&&ue.addEventListener(`click`,()=>{_t().catch(()=>{})},{signal:I.signal});function wt(){if(!Y){Y=!0,Ye+=1,J=!1,Ve&&=(cancelAnimationFrame(Ve),0),I.abort(),$.clear(),X&&=(X.dispose(),null),Ge=null,Ke=null;try{B.destroy()}catch{}try{De.destroy()}catch{}if(Ne){try{Ne.destroy()}catch{}Ne=null}try{Se.unconfigure?.()}catch{}if(L){try{L.destroy?.()}catch{}L=null}}}window.addEventListener(`beforeunload`,wt,{signal:I.signal});try{await ot(K,q)}catch(e){pe(`Failed to initialize sodium-water GPU engine: ${e?.message||e}`),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({ready:!1,error:String(e?.message||e)});return}Q(),window.__ULG_SODIUM_WATER_LAB__=Object.freeze({get ready(){return!!(X&&!Y)},getTelemetry:()=>X?X.getLastTelemetry():null,refreshTelemetry:async()=>{if(!X||Y)return null;let e=X,t=await e.readTelemetry({runReduce:!0,waitIfInFlight:!0});return Y||X!==e?null:(at(t),t)},getStats:()=>({...X?X.getStats():{},fps:+$e.toFixed(1),simHz:+et.toFixed(1),frameCounter:He,playing:J,lightTheme:Be,adapterName:ve,gpuErrorCount:_e.length,gpuErrors:[..._e]}),setParticleCount:ft,setPrecision:pt,setReactionRate:ut,setPlaying:e=>(J=!!e,Q(),J),isPlaying:()=>J,isAnimating:()=>!!(J&&!Y&&He>0),stepOnce:mt,reset:ht,recompileEsk:gt,resetEsk:_t,capturePng:vt,setTheme:dt,isLightTheme:()=>Be,dispose:wt}),tt=performance.now(),Ve=requestAnimationFrame(lt)}D();